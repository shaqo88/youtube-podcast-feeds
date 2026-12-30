package com.torahpod.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import android.webkit.JsPromptResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONObject;

import java.util.Locale;

public class MainActivity extends Activity {
    private OnBackInvokedCallback backCallback;
    private boolean handlingBack;
    private static final String START_URL = BuildConfig.TRUSTED_ORIGIN + "/";
    private static final int PULL_REFRESH_THRESHOLD_DP = 92;
    // A cold WebView startup or first uncached Pages response can take longer
    // than a normal navigation. Keep offline feedback, without false failures.
    private static final long PAGE_LOAD_TIMEOUT_MS = 30000L;
    private WebView webView;
    private NativeAccountAuth accountAuth;
    private int authPageGeneration = 0;
    private TextView refreshIndicator;
    private FrameLayout startupOverlay;
    private TextView startupMessage;
    private TextView startupHeading;
    private TextView startupVersion;
    private Button retryButton;
    private ProgressBar startupProgress;
    private String retryUrl = START_URL;
    private float pullStartX = 0f;
    private float pullStartY = 0f;
    private boolean pullTracking = false;
    private int pullGesture = 0;
    private boolean pullReady = false;
    private boolean pullRefreshing = false;
    private boolean mainFrameLoadFailed = false;
    private boolean pageInteractive = false;
    private final Handler loadHandler = new Handler(Looper.getMainLooper());
    private final Runnable loadTimeout = () -> {
        if (pageInteractive || mainFrameLoadFailed) return;
        finishPullRefresh();
        showStartupRetry(localizedText(
            "הטעינה נמשכת זמן רב מהרגיל. אפשר לנסות לטעון מחדש.",
            "Torah Pod is taking longer to open. You can try reloading."
        ));
    };
    private boolean nativeAudioReceiverRegistered = false;
    private final BroadcastReceiver nativeAudioReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null) return;
            if (NativeAudioService.ACTION_PROGRESS.equals(intent.getAction())) {
                forwardNativeProgress(intent);
            } else if (NativeAudioService.ACTION_CONTROL.equals(intent.getAction())) {
                forwardNativeControl(intent);
            }
        }
    };

    @Override
    @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle savedInstanceState) {
        setTheme(isDeviceDark() ? R.style.AppThemeDark : R.style.AppTheme);
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);

        webView = new WebView(this);
        WebView.setWebContentsDebuggingEnabled(false);
        webView.setBackgroundColor(isDeviceDark() ? Color.rgb(23, 30, 28) : Color.rgb(247, 248, 245));
        webView.setScrollBarStyle(View.SCROLLBARS_INSIDE_OVERLAY);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUserAgentString(settings.getUserAgentString() + " TorahPodAndroid/1 TorahPodVersion/" + installedVersionName() + " TorahPodTheme/" + deviceTheme());
        if (Build.VERSION.SDK_INT >= 33) settings.setAlgorithmicDarkeningAllowed(false);

        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSaveFormData(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(true);
        }
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, JsPromptResult result) {
                if (defaultValue == null || defaultValue.length() > 8192) { result.cancel(); return true; }
                if ("torahpod-native".equals(message) && isTrustedPage(url) && isTrustedPage(view.getUrl())) {
                    try {
                        JSONObject envelope = new JSONObject(defaultValue);
                        if (envelope.optInt("version",0) == 1 && "authCapabilities".equals(envelope.optString("command"))) {
                            result.confirm(new JSONObject().put("version",1).put("googleSignIn",accountAuth != null && accountAuth.available())
                                .put("environment",BuildConfig.ACCOUNT_ENVIRONMENT).toString());
                            return true;
                        }
                        if (handleAccountPrompt(envelope,url)) { result.confirm(""); return true; }
                    } catch (Exception ignored) { }
                }
                if (!"torahpod-native".equals(message) || !isTrustedPage(url) || !handleNativePrompt(defaultValue)) {
                    result.cancel();
                    return true;
                }
                result.confirm("");
                return true;
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                authPageGeneration++;
                mainFrameLoadFailed = false;
                pageInteractive = false;
                if (isTrustedPage(url)) retryUrl = url;
                loadHandler.removeCallbacks(loadTimeout);
                loadHandler.postDelayed(loadTimeout, PAGE_LOAD_TIMEOUT_MS);
                showStartupIndicator();
                if (pullRefreshing) {
                    showRefreshIndicator(localizedText("מרענן...", "Refreshing..."), true);
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                publishSystemTheme();
                // Keep the readiness timeout active if the page script has not started.
                if (!mainFrameLoadFailed && pageInteractive) hideStartupIndicator();
                finishPullRefresh();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request != null && request.isForMainFrame()) {
                    showLoadError();
                }
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request != null && request.isForMainFrame() && response != null && response.getStatusCode() >= 500) {
                    showLoadError();
                }
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                loadHandler.removeCallbacks(loadTimeout);
                if (view != null) {
                    if (view.getParent() instanceof ViewGroup) {
                        ((ViewGroup) view.getParent()).removeView(view);
                    }
                    view.destroy();
                }
                webView = null;
                recreate();
                return true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!request.isForMainFrame()) return false;
                if (isTrustedPage(uri.toString())) return false;
                if ("https".equalsIgnoreCase(uri.getScheme()) || "mailto".equalsIgnoreCase(uri.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {
                    }
                }
                return true;
            }
        });
        setupPullToRefresh();

        FrameLayout root = new FrameLayout(this);
        // Keep WebView controls clear of status/navigation bars on edge-to-edge Android.
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets.inset(bars.left, bars.top, bars.right, bars.bottom);
            } else {
                view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            }
            return insets;
        });
        root.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));
        refreshIndicator = createRefreshIndicator();
        root.addView(refreshIndicator);
        startupOverlay = createStartupOverlay();
        applyStartupColors();
        root.addView(startupOverlay);
        setContentView(root);
        root.requestApplyInsets();
        if (Build.VERSION.SDK_INT >= 33) {
            backCallback = this::handleAppBack;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
        }
        accountAuth = new NativeAccountAuth(this, this::publishAuthState);
        registerNativeAudioReceiver();
        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(START_URL);
        } else if (isTrustedPage(webView.getUrl())) {
            retryUrl = webView.getUrl();
        }
    }

    private FrameLayout createStartupOverlay() {
        FrameLayout overlay = new FrameLayout(this);
        overlay.setClickable(true);
        overlay.setFocusable(true);
        overlay.setVisibility(View.VISIBLE);
        overlay.setAlpha(1f);
        overlay.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER_VERTICAL);
        card.setLayoutDirection(View.LAYOUT_DIRECTION_LOCALE);
        card.setPadding(dp(28), dp(24), dp(28), dp(24));

        TextView heading = new TextView(this);
        heading.setText("Torah Pod");
        startupHeading = heading;
        heading.setTextSize(26);
        heading.setTypeface(null, android.graphics.Typeface.BOLD);
        card.addView(heading, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ));

        TextView versionLabel = new TextView(this);
        versionLabel.setText(localizedText("גרסה ", "Version ") + installedVersionLabel());
        startupVersion = versionLabel;
        versionLabel.setTextSize(13);
        versionLabel.setPadding(0, dp(4), 0, 0);
        card.addView(versionLabel, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ));

        startupProgress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        startupProgress.setIndeterminate(true);
        LinearLayout.LayoutParams loadingBarParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, dp(4)
        );
        loadingBarParams.topMargin = dp(14);
        card.addView(startupProgress, loadingBarParams);

        startupMessage = new TextView(this);
        startupMessage.setText(localizedText("טוען פודקאסטים...", "Loading podcasts..."));
        startupMessage.setTextSize(15);
        startupMessage.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        startupMessage.setPadding(0, dp(12), 0, 0);
        card.addView(startupMessage, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ));

        retryButton = new Button(this);
        retryButton.setText(localizedText("נסו שוב", "Try again"));
        retryButton.setAllCaps(false);
        retryButton.setTextSize(15);
        retryButton.setGravity(Gravity.CENTER);
        retryButton.setTypeface(null, android.graphics.Typeface.BOLD);
        retryButton.setMinHeight(dp(48));
        retryButton.setPadding(dp(16), 0, dp(16), 0);
        retryButton.setVisibility(View.GONE);
        retryButton.setOnClickListener(v -> {
            if (webView != null) {
                webView.stopLoading();
                mainFrameLoadFailed = false;
                showStartupIndicator();
                if (retryUrl.equals(webView.getUrl())) webView.reload();
                else webView.loadUrl(retryUrl);
            }
        });
        LinearLayout.LayoutParams retryParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        retryParams.topMargin = dp(8);
        card.addView(retryButton, retryParams);

        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        );
        scroll.addView(card, new ScrollView.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT
        ));
        overlay.addView(scroll, params);
        return overlay;
    }

    private boolean isDeviceDark() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    private String deviceTheme() { return isDeviceDark() ? "dark" : "light"; }

    private void publishSystemTheme() {
        if (webView == null || !isTrustedPage(webView.getUrl())) return;
        webView.setBackgroundColor(isDeviceDark() ? Color.rgb(23, 30, 28) : Color.rgb(247, 248, 245));
        webView.evaluateJavascript("document.documentElement.dataset.nativeTheme='" + deviceTheme() + "';document.dispatchEvent(new CustomEvent('torahpod:systemtheme'));", null);
    }

    @Override
    public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        setTheme(isDeviceDark() ? R.style.AppThemeDark : R.style.AppTheme);
        publishSystemTheme();
        applyStartupColors();
    }

    private void applyStartupColors() {
        if (startupOverlay == null) return;
        boolean dark = isDeviceDark();
        int background = dark ? Color.rgb(23, 30, 28) : Color.rgb(247, 248, 245);
        int text = dark ? Color.rgb(237, 242, 236) : Color.rgb(37, 51, 45);
        int muted = dark ? Color.rgb(173, 188, 177) : Color.rgb(89, 103, 95);
        int accent = dark ? Color.rgb(154, 199, 180) : Color.rgb(36, 104, 93);
        startupOverlay.setBackgroundColor(background);
        startupHeading.setTextColor(text);
        startupMessage.setTextColor(text);
        startupVersion.setTextColor(muted);
        startupProgress.setIndeterminateTintList(ColorStateList.valueOf(accent));
        retryButton.setTextColor(dark ? background : Color.WHITE);
        retryButton.setBackgroundTintList(ColorStateList.valueOf(accent));
    }

    private void showStartupIndicator() {
        if (startupOverlay == null) return;
        startupOverlay.animate().cancel();
        webView.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        startupProgress.setVisibility(View.VISIBLE);
        if (startupMessage != null) {
            startupMessage.setText(localizedText("טוען פודקאסטים...", "Loading podcasts..."));
        }
        if (retryButton != null) {
            retryButton.setText(localizedText("נסו שוב", "Try again"));
            retryButton.setVisibility(View.GONE);
        }
        startupOverlay.setAlpha(1f);
        startupOverlay.setVisibility(View.VISIBLE);
    }

    private void showLoadError() {
        mainFrameLoadFailed = true;
        loadHandler.removeCallbacks(loadTimeout);
        finishPullRefresh();
        showStartupRetry(isNetworkAvailable()
            ? localizedText("לא הצלחנו לפתוח את Torah Pod. נסו שוב.", "Torah Pod could not open. Try again.")
            : localizedText("אין חיבור לאינטרנט. התחברו לרשת ונסו שוב.", "You’re offline. Connect to the internet and try again."));
    }

    private void showStartupRetry(String message) {
        if (startupOverlay == null) return;
        startupOverlay.animate().cancel();
        webView.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        startupProgress.setVisibility(View.INVISIBLE);
        startupMessage.setText(message);
        retryButton.setVisibility(View.VISIBLE);
        startupOverlay.setAlpha(1f);
        startupOverlay.setVisibility(View.VISIBLE);
    }

    private void hideStartupIndicator() {
        if (startupOverlay == null || startupOverlay.getVisibility() != View.VISIBLE) return;
        startupOverlay.animate()
            .alpha(0f)
            .setDuration(180)
            .withEndAction(() -> {
                if (startupOverlay != null) {
                    startupOverlay.setVisibility(View.GONE);
                    if (webView != null) webView.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
                }
            })
            .start();
    }

    private TextView createRefreshIndicator() {
        TextView view = new TextView(this);
        view.setText(localizedText("משכו לרענון", "Pull to refresh"));
        view.setTextColor(Color.rgb(18, 40, 77));
        view.setTextSize(14);
        view.setGravity(Gravity.CENTER);
        view.setTypeface(null, android.graphics.Typeface.BOLD);
        int horizontal = dp(18);
        int vertical = dp(9);
        view.setPadding(horizontal, vertical, horizontal, vertical);

        GradientDrawable background = new GradientDrawable();
        background.setColor(Color.rgb(255, 250, 240));
        background.setStroke(dp(1), Color.argb(46, 18, 40, 77));
        background.setCornerRadius(dp(22));
        view.setBackground(background);
        view.setElevation(dp(8));
        view.setVisibility(View.INVISIBLE);
        view.setAlpha(0f);
        view.setTranslationY(-dp(56));

        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.TOP | Gravity.CENTER_HORIZONTAL
        );
        params.topMargin = dp(14);
        view.setLayoutParams(params);
        return view;
    }

    private void setupPullToRefresh() {
        webView.setOnTouchListener((view, event) -> {
            if (webView == null) return false;
            switch (event.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    pullStartX = event.getRawX();
                    pullStartY = event.getRawY();
                    pullTracking = false;
                    pullReady = false;
                    int gesture = ++pullGesture;
                    if (pageInteractive && webView.getScrollY() == 0 && webView.getWidth() > 0 && webView.getHeight() > 0) {
                        double x = event.getX() / webView.getWidth();
                        double y = event.getY() / webView.getHeight();
                        // The player owns scrolling and dismissal gestures, including while the page is at its top.
                        webView.evaluateJavascript(
                            "!document.querySelector('[data-player].is-expanded') && "
                                + "!document.elementFromPoint(innerWidth*" + x + ",innerHeight*" + y + ")?.closest('[data-player]')",
                            value -> {
                                if (gesture == pullGesture && "true".equals(value)) pullTracking = true;
                            }
                        );
                    }
                    break;
                case MotionEvent.ACTION_MOVE:
                    handlePullMove(event.getRawX(), event.getRawY());
                    break;
                case MotionEvent.ACTION_UP:
                    pullGesture++;
                    handlePullRelease();
                    break;
                case MotionEvent.ACTION_CANCEL:
                case MotionEvent.ACTION_POINTER_DOWN:
                    pullGesture++;
                    pullTracking = false;
                    pullReady = false;
                    hideRefreshIndicator();
                    break;
                default:
                    break;
            }
            return false;
        });
    }

    private void handlePullMove(float currentX, float currentY) {
        if (pullRefreshing || !pullTracking) return;
        float drag = currentY - pullStartY;
        float horizontalDrag = Math.abs(currentX - pullStartX);
        if (webView.getScrollY() > 0 || drag < -dp(8) || (horizontalDrag > dp(12) && horizontalDrag > drag)) {
            pullTracking = false;
            hideRefreshIndicator();
            pullReady = false;
            return;
        }

        if (drag <= dp(8)) {
            hideRefreshIndicator();
            pullReady = false;
            return;
        }

        pullReady = drag >= dp(PULL_REFRESH_THRESHOLD_DP);
        int offset = Math.min(dp(72), Math.round(drag * 0.42f));
        showRefreshIndicator(
            pullReady
                ? localizedText("שחררו לרענון", "Release to refresh")
                : localizedText("משכו לרענון", "Pull to refresh"),
            false
        );
        refreshIndicator.setTranslationY(-dp(48) + offset);
        refreshIndicator.setAlpha(Math.min(1f, drag / dp(PULL_REFRESH_THRESHOLD_DP)));
    }

    private void handlePullRelease() {
        if (pullTracking && pullReady && !pullRefreshing) {
            triggerPullRefresh();
        } else if (!pullRefreshing) {
            hideRefreshIndicator();
        }
        pullTracking = false;
        pullReady = false;
    }

    private void triggerPullRefresh() {
        pullRefreshing = true;
        showRefreshIndicator(localizedText("מרענן...", "Refreshing..."), true);
        if (webView != null) {
            webView.reload();
        }
    }

    private void showRefreshIndicator(String text, boolean pinned) {
        if (refreshIndicator == null) return;
        refreshIndicator.setText(text);
        refreshIndicator.setVisibility(View.VISIBLE);
        refreshIndicator.animate().cancel();
        refreshIndicator.setAlpha(1f);
        if (pinned) {
            refreshIndicator.setTranslationY(dp(12));
        }
    }

    private void hideRefreshIndicator() {
        if (refreshIndicator == null || pullRefreshing) return;
        refreshIndicator.animate()
            .alpha(0f)
            .translationY(-dp(56))
            .setDuration(160)
            .withEndAction(() -> {
                if (refreshIndicator != null && !pullRefreshing) {
                    refreshIndicator.setVisibility(View.INVISIBLE);
                }
            })
            .start();
    }

    private void finishPullRefresh() {
        if (!pullRefreshing) return;
        pullRefreshing = false;
        hideRefreshIndicator();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private String localizedText(String hebrew, String english) {
        String language = getSharedPreferences("torahpod", MODE_PRIVATE).getString("language", "he");
        String[] messages = switch (english) {
            case "Loading podcasts..." -> new String[]{"Загрузка подкастов...", "Chargement des podcasts...", "Cargando podcasts..."};
            case "Try again" -> new String[]{"Повторить", "Réessayer", "Reintentar"};
            case "You’re offline. Connect to the internet and try again." -> new String[]{"Нет сети. Подключитесь и повторите.", "Hors ligne. Connectez-vous et réessayez.", "Sin conexión. Conéctate y reintenta."};
            case "Torah Pod could not open. Try again." -> new String[]{"Не удалось открыть Torah Pod. Повторите.", "Impossible d’ouvrir Torah Pod. Réessayez.", "No se pudo abrir Torah Pod. Reintenta."};
            case "Pull to refresh" -> new String[]{"Потяните для обновления", "Tirer pour actualiser", "Desliza para actualizar"};
            case "Release to refresh" -> new String[]{"Отпустите для обновления", "Relâcher pour actualiser", "Suelta para actualizar"};
            case "Refreshing..." -> new String[]{"Обновление...", "Actualisation...", "Actualizando..."};
            default -> new String[]{english, english, english};
        };
        return switch (language) {
            case "he" -> hebrew;
            case "ru" -> messages[0];
            case "fr" -> messages[1];
            case "es" -> messages[2];
            default -> english;
        };
    }

    private void registerNativeAudioReceiver() {
        if (nativeAudioReceiverRegistered) return;
        IntentFilter filter = new IntentFilter(NativeAudioService.ACTION_PROGRESS);
        filter.addAction(NativeAudioService.ACTION_CONTROL);
        if (Build.VERSION.SDK_INT >= 33) {
            registerReceiver(nativeAudioReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(nativeAudioReceiver, filter);
        }
        nativeAudioReceiverRegistered = true;
    }

    private void unregisterNativeAudioReceiver() {
        if (!nativeAudioReceiverRegistered) return;
        try {
            unregisterReceiver(nativeAudioReceiver);
        } catch (IllegalArgumentException ignored) {
        }
        nativeAudioReceiverRegistered = false;
    }

    private void forwardNativeProgress(Intent intent) {
        if (webView == null) return;
        try {
            JSONObject payload = new JSONObject();
            payload.put("position", intent.getIntExtra(NativeAudioService.EXTRA_POSITION, 0));
            payload.put("duration", intent.getIntExtra(NativeAudioService.EXTRA_DURATION, 0));
            payload.put("playing", intent.getBooleanExtra(NativeAudioService.EXTRA_PLAYING, false));
            String script = "window.TorahPodNativeProgress && window.TorahPodNativeProgress(" + payload.toString() + ");";
            webView.post(() -> {
                if (webView != null) {
                    webView.evaluateJavascript(script, null);
                }
            });
        } catch (Exception ignored) {
        }
    }

    private void forwardNativeControl(Intent intent) {
        if (webView == null) return;
        try {
            JSONObject payload = new JSONObject();
            payload.put("command", intent.getStringExtra(NativeAudioService.EXTRA_COMMAND));
            payload.put("seconds", intent.getIntExtra(NativeAudioService.EXTRA_SECONDS, 0));
            String script = "window.TorahPodNativeControl && window.TorahPodNativeControl(" + payload.toString() + ");";
            webView.post(() -> {
                if (webView != null) {
                    webView.evaluateJavascript(script, null);
                }
            });
        } catch (Exception ignored) {
        }
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1001);
        }
    }

    private String installedVersionName() {
        try {
            String version = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            return version == null || version.trim().isEmpty() ? "unknown" : version;
        } catch (PackageManager.NameNotFoundException ignored) {
            return "unknown";
        }
    }

    @SuppressWarnings("deprecation")
    private String installedVersionLabel() {
        try {
            PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
            long code = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
            String name = info.versionName == null || info.versionName.trim().isEmpty()
                ? "unknown"
                : info.versionName;
            return name + " (" + code + ")";
        } catch (PackageManager.NameNotFoundException ignored) {
            return "unknown";
        }
    }

    private boolean isNetworkAvailable() {
        ConnectivityManager manager = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        if (manager == null) return false;
        Network network = manager.getActiveNetwork();
        if (network == null) return false;
        NetworkCapabilities capabilities = manager.getNetworkCapabilities(network);
        return capabilities != null && capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }

    private void startPlaybackService(Intent intent) {
        requestNotificationPermission();
        if (Build.VERSION.SDK_INT >= 26) {
            startForegroundService(intent);
        } else {
            startService(intent);
        }
    }

    private boolean isTrustedPage(String value) {
        return NativeBridgePolicy.isTrustedPage(value, BuildConfig.TRUSTED_ORIGIN);
    }

    private boolean isHttpsUrl(String value, boolean required) {
        return NativeBridgePolicy.isHttpsUrl(value, required);
    }

    private boolean validText(JSONObject payload, String key) {
        return NativeBridgePolicy.isBoundedText(payload.optString(key, ""));
    }

    private void publishAuthState(JSONObject value) {
        if (webView == null || !isTrustedPage(webView.getUrl())) return;
        webView.evaluateJavascript("window.TorahPodAuthResult && window.TorahPodAuthResult(" + value.toString() + ");", null);
    }

    private boolean handleAccountPrompt(JSONObject envelope, String caller) {
        String command = envelope.optString("command", "");
        if (!command.equals("authState") && !command.equals("authSignIn") && !command.equals("authSignOut") && !command.equals("authToken")) return false;
        JSONObject payload = envelope.optJSONObject("payload");
        if (payload == null || accountAuth == null) return false;
        String requestId = payload.optString("requestId", "");
        if (!requestId.matches("[a-zA-Z0-9-]{1,128}")) return false;
        final int generation = authPageGeneration;
        if (!NativeBridgePolicy.canReturnAuth(caller,webView.getUrl(),BuildConfig.TRUSTED_ORIGIN,generation,authPageGeneration)) return false;
        accountAuth.command(command,payload,value -> {
            // A callback from an older page must never return a token to the
            // next document, even when that document uses a trusted origin.
            if (webView == null || !NativeBridgePolicy.canReturnAuth(caller,webView.getUrl(),BuildConfig.TRUSTED_ORIGIN,generation,authPageGeneration)) return;
            try { value.put("requestId",requestId); } catch (Exception ignored) { return; }
            publishAuthState(value);
        });
        return true;
    }

    private boolean handleNativePrompt(String raw) {
        try {
            JSONObject envelope = new JSONObject(raw);
            if (envelope.optInt("version", 0) != 1) return false;
            String command = envelope.optString("command", "");
            JSONObject payload = envelope.optJSONObject("payload");
            if (payload == null) payload = new JSONObject();
            Intent intent = new Intent(MainActivity.this, NativeAudioService.class);
            if ("language".equals(command)) {
                String language = payload.optString("language", "");
                if (!java.util.Arrays.asList("he", "en", "ru", "fr", "es").contains(language)) return false;
                getSharedPreferences("torahpod", MODE_PRIVATE).edit().putString("language", language).apply();
                return true;
            }
            if ("play".equals(command)) {
                if (!isHttpsUrl(payload.optString("src"), true) || !isHttpsUrl(payload.optString("artwork"), false) || !validText(payload, "title") || !validText(payload, "show")) return false;
                int startPosition = payload.optInt("position", 0);
                if (startPosition < 0 || startPosition > 86400) return false;
                intent.setAction(NativeAudioService.ACTION_PLAY);
                intent.putExtra(NativeAudioService.EXTRA_URL, payload.optString("src"));
                intent.putExtra(NativeAudioService.EXTRA_TITLE, payload.optString("title"));
                intent.putExtra(NativeAudioService.EXTRA_SHOW, payload.optString("show"));
                intent.putExtra(NativeAudioService.EXTRA_ARTWORK, payload.optString("artwork"));
                intent.putExtra(NativeAudioService.EXTRA_POSITION, startPosition);
                startPlaybackService(intent);
            } else if ("toggle".equals(command) || "stop".equals(command) || "htmlStop".equals(command)) {
                intent.setAction("toggle".equals(command) ? NativeAudioService.ACTION_TOGGLE : "stop".equals(command) ? NativeAudioService.ACTION_STOP : NativeAudioService.ACTION_HTML_STOP);
                startService(intent);
            } else if ("seekBy".equals(command)) {
                int seconds = payload.optInt("seconds", 99999);
                if (seconds < -3600 || seconds > 3600) return false;
                intent.setAction(NativeAudioService.ACTION_SEEK_BY);
                intent.putExtra(NativeAudioService.EXTRA_SECONDS, seconds);
                startService(intent);
            } else if ("seekTo".equals(command)) {
                int position = payload.optInt("seconds", -1);
                if (position < 0 || position > 86400) return false;
                intent.setAction(NativeAudioService.ACTION_SEEK_TO);
                intent.putExtra(NativeAudioService.EXTRA_POSITION, position);
                startService(intent);
            } else if ("htmlPlayback".equals(command)) {
                int position = payload.optInt("position", -1), duration = payload.optInt("duration", -1);
                if (!isHttpsUrl(payload.optString("src"), true) || !validText(payload, "title") || !validText(payload, "show") || position < 0 || duration < 0 || position > 86400 || duration > 86400) return false;
                intent.setAction(NativeAudioService.ACTION_HTML_STATE);
                intent.putExtra(NativeAudioService.EXTRA_URL, payload.optString("src"));
                intent.putExtra(NativeAudioService.EXTRA_TITLE, payload.optString("title"));
                intent.putExtra(NativeAudioService.EXTRA_SHOW, payload.optString("show"));
                intent.putExtra(NativeAudioService.EXTRA_POSITION, position);
                intent.putExtra(NativeAudioService.EXTRA_DURATION, duration);
                intent.putExtra(NativeAudioService.EXTRA_PLAYING, payload.optBoolean("playing", false));
                startPlaybackService(intent);
            } else if ("ready".equals(command)) {
                pageInteractive = true;
                loadHandler.removeCallbacks(loadTimeout);
                hideStartupIndicator();
            } else return false;
            return true;
        } catch (Exception ignored) { return false; }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    public void onBackPressed() {
        handleAppBack();
    }

    private void handleAppBack() {
        if (handlingBack || isFinishing()) return;
        if (webView == null) {
            moveTaskToBack(true);
            return;
        }
        handlingBack = true;
        webView.evaluateJavascript(
            "(window.TorahPodHandleBack && window.TorahPodHandleBack()) === true",
            value -> {
                handlingBack = false;
                if (isFinishing() || isDestroyed()) return;
                if ("true".equals(value)) return;
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                    return;
                }
                moveTaskToBack(true);
            }
        );
    }

    @Override
    protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backCallback != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
        }
        loadHandler.removeCallbacks(loadTimeout);
        if (accountAuth != null) accountAuth.close();
        unregisterNativeAudioReceiver();
        // Browser audio belongs to this WebView. If it is going away, remove
        // only its mirrored notification; native background playback remains.
        startService(new Intent(this, NativeAudioService.class)
            .setAction(NativeAudioService.ACTION_ACTIVITY_DISMISSED));
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
