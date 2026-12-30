// Shared device-local language preferences. Library synchronization never uses these keys.
(() => {
  const languages = ["he", "en", "ru", "fr", "es"];
  const validLanguage = (language) => languages.includes(language);
  const normalize = (value, fallback) => {
    const selected = Array.isArray(value) ? languages.filter((language) => value.includes(language)) : [];
    return selected.length ? selected : [validLanguage(fallback) ? fallback : "he"];
  };
  function createPreferences(storage) {
    const read = (key) => { try { return storage.getItem(key); } catch { return null; } };
    const write = (key, value) => { try { storage.setItem(key, value); } catch { /* Memory remains authoritative. */ } };
    let language = read("torahpod-language");
    if (!validLanguage(language)) language = "he";
    let selection;
    try { selection = normalize(JSON.parse(read("torahpod-discovery-languages")), language); }
    catch { selection = [language]; }
    return {
      get language() { return language; },
      get selection() { return [...selection]; },
      setLanguage(next) {
        if (!validLanguage(next) || next === language) return false;
        language = next;
        selection = [next];
        write("torahpod-language", next);
        write("torahpod-discovery-languages", JSON.stringify(selection));
        return true;
      },
      select(next) {
        selection = normalize(next, language);
        write("torahpod-discovery-languages", JSON.stringify(selection));
      },
      matches(showLanguage) { return selection.includes(showLanguage || "he"); },
    };
  }
  globalThis.TorahPodDiscovery = { languages, validLanguage, normalize, createPreferences };
})();

(() => {
  const appScript = document.currentScript || document.querySelector("script[data-torah-pod-labels]");
  let labels = window.TorahPodMessages || JSON.parse(appScript?.dataset.torahPodLabels || "{}");
  const preferences = TorahPodDiscovery.createPreferences({getItem: (key) => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value)});
  const runtimeLabels = {
    he: {
      skip_to_content: "דילוג לתוכן הראשי",
      player_details: "פתיחת פרטי הניגון",
      network_offline: "אין חיבור. דפים שמורים עשויים לעבוד; השמע דורש חיבור לרשת.",
      network_online: "החיבור חזר",
      navigation_loading: "העמוד נטען",
      navigation_failed: "לא ניתן לפתוח את העמוד. בדקו את החיבור ונסו שוב.",
      navigation_retry: "נסו שוב",
      playback_failed: "לא ניתן לנגן את הפרק. בדקו את החיבור ונסו שוב.",
      playback_offline: "אין חיבור לרשת. הפרק וההתקדמות נשמרו; נסו שוב כשהחיבור יחזור.",
      playback_stalled: "טעינת הפרק נמשכת זמן רב מהרגיל. אפשר לנסות שוב בלי לאבד את ההתקדמות.",
      playback_retry: "ניסיון נוסף",
      player_stop: "עצירת הניגון",
      diagnostics_title: "פתרון תקלות",
      diagnostics_text: "אם ההאזנה לא עובדת כמצופה, העתיקו פרטי אבחון בטוחים ושלחו אותם אלינו.",
      copy_diagnostics: "העתקת פרטי אבחון",
      diagnostics_copied: "פרטי האבחון הועתקו.",
      diagnostics_failed: "לא ניתן להעתיק את פרטי האבחון כרגע.",
      search_start: "הקלידו לפחות שני תווים כדי לחפש בכל הפרקים.",
      search_loading: "טוען את מאגר החיפוש…",
      search_failed: "לא ניתן לטעון את החיפוש כרגע. בדקו את החיבור ונסו שוב.",
      new_episodes: "פרקים חדשים",
      no_queue_preview: "התור שלכם ריק. הוסיפו פרק כדי להמשיך להאזין ברצף.",
      update_ready: "גרסה חדשה מוכנה.",
      update_now: "רענון עכשיו",
      reorder_queue: "גרירה לשינוי סדר",
      queue_position: "מיקום בתור",
      queue_removed: "הוסר מהתור",
      queue_cleared: "התור נוקה",
      queue_up_next: "הבאים בתור",
      queue_play_all: "ניגון התור",
      queue_added: "נוסף לתור",
      queue_play_next: "ינוגן הבא בתור",
      queue_no_upcoming: "אין פרקים נוספים בתור.",
      queue_find_episodes: "חיפוש פרקים",
      copy_feed: "העתקת קישור RSS",
      feed_copied: "קישור ה-RSS הועתק.",
      copy_feed_failed: "לא ניתן להעתיק את הקישור. אפשר לפתוח את RSS ולהעתיק משם.",
    },
    en: {
      skip_to_content: "Skip to main content",
      player_details: "Open playback details",
      network_offline: "You are offline. Saved pages may still work; audio needs a connection.",
      network_online: "Back online",
      navigation_loading: "Loading page",
      navigation_failed: "Could not open the page. Check your connection and try again.",
      navigation_retry: "Try again",
      playback_failed: "Could not play this episode. Check your connection and try again.",
      playback_offline: "You are offline. The episode and progress are preserved; try again when your connection returns.",
      playback_stalled: "This episode is taking longer than usual to start. You can retry without losing progress.",
      playback_retry: "Retry playback",
      player_stop: "Stop playback",
      diagnostics_title: "Troubleshooting",
      diagnostics_text: "If playback is not working as expected, copy safe diagnostics and send them to us.",
      copy_diagnostics: "Copy diagnostics",
      diagnostics_copied: "Diagnostics copied.",
      diagnostics_failed: "Could not copy diagnostics right now.",
      search_start: "Enter at least two characters to search every episode.",
      search_loading: "Loading the search catalog…",
      search_failed: "Search could not be loaded. Check your connection and try again.",
      new_episodes: "new episodes",
      no_queue_preview: "Your queue is empty. Add an episode to keep listening continuously.",
      update_ready: "A new version is ready.",
      update_now: "Refresh now",
      reorder_queue: "Drag to reorder",
      queue_position: "Queue position",
      queue_removed: "Removed from queue",
      queue_cleared: "Queue cleared",
      queue_up_next: "Up next",
      queue_play_all: "Play queue",
      queue_added: "Added to queue",
      queue_play_next: "Episode will play next",
      queue_no_upcoming: "No more episodes in the queue.",
      queue_find_episodes: "Find episodes",
      copy_feed: "Copy RSS Link",
      feed_copied: "RSS link copied.",
      copy_feed_failed: "Could not copy the link. Open RSS to copy it instead.",
    },
  };
  const html = document.documentElement;
  const basePath = new URL(appScript?.dataset.torahPodBase || "./", location.href).href;
  function updateVersionBadges() {
    const match = navigator.userAgent.match(/TorahPodVersion\/([0-9][0-9A-Za-z._-]*)/);
    document.querySelectorAll("[data-app-version]").forEach((badge) => {
      const siteBuild = badge.dataset.siteBuild || "unknown";
      badge.textContent = match ? `Site ${siteBuild} · App ${match[1]}` : `Site ${siteBuild} · Web`;
    });
  }
  function nativePrompt(command, payload = {}) {
    if (!navigator.userAgent.includes("TorahPodAndroid/1") || typeof window.prompt !== "function") return false;
    try {
      window.prompt("torahpod-native", JSON.stringify({ version: 1, command, payload }));
      return true;
    } catch {
      return false;
    }
  }
  // Older released Android builds expose a native object directly. Keep using it
  // until the prompt-protocol build is installed; otherwise Android would show
  // the JSON prompt as a browser dialog.
  if (navigator.userAgent.includes("TorahPodAndroid/1") && !window.TorahPodNative) {
    window.TorahPodNative = {
      play: (json) => nativePrompt("play", JSON.parse(json || "{}")),
      toggle: () => nativePrompt("toggle"),
      stop: () => nativePrompt("stop"),
      seekBy: (seconds) => nativePrompt("seekBy", { seconds }),
      seekTo: (seconds) => nativePrompt("seekTo", { seconds }),
      htmlPlayback: (json) => nativePrompt("htmlPlayback", JSON.parse(json || "{}")),
      htmlStop: () => nativePrompt("htmlStop"),
    };
  }
  const progressPrefix = "torahpod-progress:";
  const lastKey = "torahpod-last-episode";
  const followsKey = "torahpod:v1:follows";
  const savedKey = "torahpod:v1:saved-episodes";
  const queueKey = "torahpod:v1:queue";
  const episodeStateKey = "torahpod:v1:episode-state";
  const speedKey = "torahpod:v1:playback-rate";
  const playbackDebugKey = "torahpod:v1:playback-debug";
  const showVisitsKey = "torahpod:v1:show-visits";
  const uxMigrationKey = "torahpod:v1:ux-0.4.0-migrated";
  const playbackRates = [1, 1.25, 1.5, 1.75, 2];
  const player = document.querySelector("[data-player]");
  const playerToggle = document.querySelector("[data-player-toggle]");
  const playerTitle = document.querySelector("[data-player-title]");
  const playerShow = document.querySelector("[data-player-show]");
  const playerEpisodeLink = document.querySelector("[data-player-episode-link]");
  const playerShowLink = document.querySelector("[data-player-show-link]");
  const playerArtwork = document.querySelector("[data-player-artwork]");
  const playerDescription = document.querySelector("[data-player-description]");
  const playerTime = document.querySelector("[data-player-time]");
  let playerElapsed = document.querySelector("[data-player-elapsed]");
  let playerRemaining = document.querySelector("[data-player-remaining]");
  const playerSeek = document.querySelector("[data-player-seek]");
  const playerMiniProgress = document.querySelector("[data-player-mini-progress]");
  const playerPrev = document.querySelector("[data-player-prev]");
  const playerNext = document.querySelector("[data-player-next]");
  const playerSpeed = document.querySelector("[data-player-speed]");
  const playerMute = document.querySelector("[data-player-mute]");
  let playerVolume = null;
  const playerMinimize = document.querySelector("[data-player-minimize]");
  const playerClose = document.querySelector("[data-player-close]");
  let playerMiniClose = document.querySelector("[data-player-mini-close]");
  let playerDetails = document.querySelector("[data-player-details]");
  let appStatus = document.querySelector("[data-app-status]");
  const resume = document.querySelector("[data-resume]");
  const resumeTitle = document.querySelector("[data-resume-title]");
  const resumeShow = document.querySelector("[data-resume-show]");
  const resumeButton = document.querySelector("[data-resume-play]");
  const resumeClose = document.querySelector("[data-resume-close]");
  const parser = new DOMParser();
  const navigationTimeoutMs = 30000;
  const playbackStartupTimeoutMs = 30000;
  let navigationController = null;
  let navigationRequestId = 0;
  const audioDock = document.createElement("div");
  let activeAudio = null;
  let activeEpisode = null;
  let activeState = null;
  let activeNativeState = null;
  let activeNativePlaying = false;
  let nativeFallbackTimer = 0;
  let nativePlaybackRequestId = 0;
  let nativeNotificationLastSentAt = 0;
  let renderedActiveQueueId = "";
  const queueHistory = [];
  let historyReplayId = "";
  let finishedQueueId = "";
  let renderedPlaybackStatus = "";
  let queueHistoryIdentity = window.TorahPodStorage?.identity();
  let closingAudio = null;
  let playerClosed = false;
  let seeking = false;
  let resumeDismissedAt = Number(safeGet("torahpod-resume-dismissed-at") || 0);
  let resumeDismissedId = String(safeGet("torahpod-resume-dismissed-id") || "");
  let resumeShownId = "";
  let resumeVisibleForId = "";
  let appStatusTimer = 0;
  let playbackAttemptId = 0;
  let playbackStartupTimer = 0;

  const playerIconPaths = {
    play: '<path d="m9 7 9 5-9 5Z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M9 7v10M15 7v10"/>',
    loading: '<circle class="player-spinner" cx="12" cy="12" r="7"/>',
    stop: '<rect x="8" y="8" width="8" height="8" rx="1" fill="currentColor" stroke="none"/>',
    close: '<path d="m7 7 10 10M17 7 7 17"/>',
  };

  function playerIcon(name) {
    return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${playerIconPaths[name]}</svg>`;
  }

  function setPlayerToggle(playing = false, buffering = false) {
    if (!playerToggle) return;
    playerToggle.innerHTML = playerIcon(buffering ? "loading" : playing ? "pause" : "play");
    playerToggle.setAttribute("aria-label", playing ? t("pause") : t("listen"));
    playerToggle.setAttribute("aria-busy", String(buffering));
    const status = `${activeState?.id || ""}:${playing}:${buffering}`;
    if (renderedPlaybackStatus !== status) {
      renderedPlaybackStatus = status;
      updateCurrentPlaybackButtons();
    }
  }

  function updateMiniProgress(position = 0, duration = 0) {
    if (!playerMiniProgress) return;
    playerMiniProgress.max = Math.max(1, Number(duration) || 1);
    playerMiniProgress.value = Math.max(0, Math.min(Number(position) || 0, Number(duration) || 0));
  }

  function updatePlayerTime(position = 0, duration = 0) {
    const elapsed = formatTime(Math.max(0, Number(position) || 0));
    const remaining = Number(duration) > 0
      ? `-${formatTime(Math.max(0, Number(duration) - Number(position || 0)))}`
      : "--";
    if (playerElapsed && playerRemaining) {
      playerElapsed.textContent = elapsed;
      playerRemaining.textContent = remaining;
    } else if (playerTime) {
      playerTime.textContent = `${elapsed} / ${remaining}`;
    }
  }

  function setupPolishedPlayerShell() {
    if (!player) return;
    const topbar = player.querySelector(".player-topbar");
    const secondary = player.querySelector(".player-secondary-controls");
    if (topbar && playerClose?.parentElement === topbar && secondary) {
      const spacer = document.createElement("span");
      spacer.className = "player-topbar-spacer";
      spacer.setAttribute("aria-hidden", "true");
      topbar.replaceChild(spacer, playerClose);
      secondary.appendChild(playerClose);
    }
    if (playerClose) {
      playerClose.dataset.i18nAria = "player_stop";
      playerClose.setAttribute("aria-label", t("player_stop"));
      playerClose.innerHTML = `${playerIcon("stop")}<span data-i18n="player_stop">${t("player_stop")}</span>`;
    }
    if (playerTime && (!playerElapsed || !playerRemaining)) {
      playerTime.replaceChildren();
      playerElapsed = document.createElement("span");
      playerElapsed.dataset.playerElapsed = "";
      playerRemaining = document.createElement("span");
      playerRemaining.dataset.playerRemaining = "";
      playerTime.append(playerElapsed, playerRemaining);
      updatePlayerTime(0, 0);
    }
  }
  let searchIndexPromise = null;
  let lastDrawerTrigger = null;
  let listBindingsAbortController = null;
  let playerExpandedTrigger = null;

  try {
    resumeShownId = sessionStorage.getItem("torahpod-resume-shown-id") || "";
  } catch {
    resumeShownId = "";
  }

  audioDock.hidden = true;
  audioDock.dataset.audioDock = "";
  document.body.append(audioDock);

  function t(key) {
    const lang = TorahPodDiscovery.validLanguage(html.lang) ? html.lang : "he";
    return (labels[lang] && labels[lang][key]) || runtimeLabels[lang]?.[key] ||
      (labels.he && labels.he[key]) || runtimeLabels.he[key] || key;
  }

  function setupMobileLayout() {
    // CSSOM keeps measured numeric lengths in the existing same-origin sheet;
    // no inline style attributes or CSP exceptions are needed.
    const sheet = Array.from(document.styleSheets).find((candidate) => {
      if (!candidate.href) return false;
      const url = new URL(candidate.href);
      return url.origin === location.origin && url.pathname.endsWith("/assets/site.css");
    });
    if (!sheet) return;
    let ruleIndex;
    try {
      ruleIndex = sheet.cssRules.length;
      sheet.insertRule(":root {}", ruleIndex);
    } catch {
      return; // A failed stylesheet must not prevent playback initialization.
    }
    let previous = "";
    let pending = false;
    let compactHeight = 0;
    let anchors;
    const place = (node, reference) => {
      if (!node || reference === node) return;
      const parent = reference.parentNode;
      if (typeof parent.moveBefore === "function") parent.moveBefore(node, reference);
      else {
        const focus = document.activeElement;
        parent.insertBefore(node, reference);
        if (node.contains(focus)) focus.focus({ preventScroll: true });
      }
    };
    const measure = () => {
      pending = false;
      const height = (node) => Math.max(0, Math.ceil(node?.getBoundingClientRect().height || 0));
      const navHeight = height(document.querySelector(".app-bottom-nav"));
      const headerHeight = height(document.querySelector(".site-header"));
      const playerHeight = player && !player.hidden && !player.classList.contains("is-expanded") ? height(player) : 0;
      if (!player || player.hidden) compactHeight = 0;
      else if (!player.classList.contains("is-expanded")) compactHeight = playerHeight;
      // On a short screen, fixed chrome must not consume the whole viewport.
      // Move the same controls into document order; retain the window scroller,
      // media nodes and focus, and restore their original positions when it fits.
      const root = document.documentElement;
      if (root) {
        const links = Array.from(document.querySelector(".app-bottom-nav")?.children || []);
        const wrapped = window.innerWidth <= 900 && links.length > 1
          && Math.abs(links[0].getBoundingClientRect().top - links.at(-1).getBoundingClientRect().top) > 1;
        root.classList.toggle("mobile-nav-wrapped", wrapped);
      }
      const flow = window.innerWidth <= 900 && window.innerHeight - headerHeight - navHeight - compactHeight < 96;
      if (root && root.classList.contains("mobile-chrome-flow") !== flow) {
        const nav = document.querySelector(".app-bottom-nav");
        const main = document.querySelector("main");
        if (nav && player && main) {
          if (!anchors) {
            anchors = [document.createComment("mobile navigation position"), document.createComment("player position")];
            nav.before(anchors[0]); player.before(anchors[1]);
          }
          root.classList.toggle("mobile-chrome-flow", flow);
          if (flow) { place(nav, main); place(player, main); }
          else { place(nav, anchors[0].nextSibling); place(player, anchors[1].nextSibling); }
        }
      }
      const rule = `:root { --mobile-nav-height: ${navHeight}px; --mobile-header-height: ${headerHeight}px; --mobile-player-height: ${playerHeight}px; }`;
      if (rule === previous) return;
      sheet.deleteRule(ruleIndex);
      sheet.insertRule(rule, ruleIndex);
      previous = rule;
    };
    const schedule = () => {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(measure);
    };
    if (typeof ResizeObserver === "function") {
      const observer = new ResizeObserver(schedule);
      [document.querySelector(".site-header"), document.querySelector(".app-bottom-nav"), player]
        .filter(Boolean).forEach((node) => observer.observe(node, { box: "border-box" }));
    }
    if (player) new MutationObserver(schedule).observe(player, { attributes: true, attributeFilter: ["hidden", "class"] });
    window.addEventListener("resize", schedule);
    document.addEventListener("torahpod:languagechange", schedule);
    document.addEventListener("torahpod:navigation", schedule);
    document.addEventListener("focusin", (event) => {
      const node = event.target;
      if (!node.matches?.('a[href], button, input, select, textarea, summary, [role="button"]')
          || !node.closest("main, .footer") || node.closest(".episode-more-menu")) return;
      window.requestAnimationFrame(() => {
        if (window.innerWidth > 900 || document.activeElement !== node) return;
        // Native focus scrolling can leave controls behind fixed chrome after
        // content-visibility reveals a taller episode. Keep the window scroller.
        const flow = html.classList.contains("mobile-chrome-flow");
        const top = flow ? 8 : Math.max(0, document.querySelector(".site-header")?.getBoundingClientRect().bottom || 0) + 8;
        const navHeight = document.querySelector(".app-bottom-nav")?.getBoundingClientRect().height || 0;
        const playerHeight = player && !player.hidden && !player.classList.contains("is-expanded") ? player.getBoundingClientRect().height : 0;
        const bottom = flow ? window.innerHeight - 8 : window.innerHeight - navHeight - playerHeight - 24;
        const rect = node.getBoundingClientRect();
        const delta = rect.top < top || rect.height > bottom - top ? rect.top - top : rect.bottom > bottom ? rect.bottom - bottom : 0;
        if (delta) window.scrollBy({ top: delta, behavior: "instant" });
      });
    });
    document.fonts?.ready.then(schedule);
    schedule();
  }

  function setupAccessibility() {
    document.querySelectorAll("[data-show-card] .show-art").forEach((link) => {
      link.setAttribute("aria-label", link.closest("[data-show-card]").dataset.showTitle);
    });
    if (!document.querySelector("[data-queue-status]")) {
      const status = document.createElement("div");
      status.dataset.queueStatus = "";
      status.className = "sr-only";
      status.setAttribute("role", "status");
      status.setAttribute("aria-atomic", "true");
      document.body.appendChild(status);
    }
    [
      [document.querySelector(".nav"), "primary_navigation"],
      [document.querySelector(".app-bottom-nav"), "app_navigation"],
      [player, "audio_player"],
    ].forEach(([landmark, label]) => {
      if (!landmark) return;
      landmark.dataset.i18nAria = label;
      landmark.setAttribute("aria-label", t(label));
    });
    if (!document.querySelector(".skip-link")) {
      const skip = document.createElement("a");
      skip.className = "skip-link";
      skip.href = "#main-content";
      skip.dataset.i18n = "skip_to_content";
      skip.textContent = t("skip_to_content");
      document.body.prepend(skip);
    }
    const main = document.querySelector("main");
    if (main) {
      main.id = "main-content";
      main.tabIndex = -1;
    }
    const libraryDrawer = document.querySelector("[data-library-drawer]");
    const queueDrawer = document.querySelector("[data-queue-drawer]");
    [
      [libraryDrawer, "library-drawer", "[data-library-open]"],
      [queueDrawer, "queue-drawer", "[data-queue-open]"],
    ].forEach(([drawer, id, triggerSelector]) => {
      if (!drawer) return;
      drawer.id = id;
      drawer.setAttribute("role", "dialog");
      drawer.setAttribute("aria-modal", "true");
      drawer.tabIndex = -1;
      document.querySelectorAll(triggerSelector).forEach((trigger) => {
        trigger.setAttribute("aria-controls", id);
        trigger.setAttribute("aria-expanded", "false");
      });
    });
    if (playerDetails?.classList.contains("player-main")) {
      const legacyMain = playerDetails;
      const detailsButton = document.createElement("button");
      detailsButton.className = "player-details";
      detailsButton.type = "button";
      detailsButton.dataset.playerDetails = "";
      detailsButton.dataset.i18nAria = "player_details";
      detailsButton.setAttribute("aria-label", t("player_details"));
      detailsButton.setAttribute("aria-expanded", legacyMain.getAttribute("aria-expanded") || "false");
      [playerArtwork, playerTitle, playerShow].forEach((node) => {
        if (node) detailsButton.appendChild(node);
      });
      legacyMain.removeAttribute("role");
      legacyMain.removeAttribute("tabindex");
      legacyMain.removeAttribute("data-player-details");
      legacyMain.insertBefore(detailsButton, playerSeek || legacyMain.firstChild);
      playerDetails = detailsButton;
    }
    if (!appStatus) {
      appStatus = document.createElement("div");
      appStatus.className = "app-status";
      appStatus.dataset.appStatus = "";
      appStatus.setAttribute("role", "status");
      appStatus.setAttribute("aria-live", "polite");
      appStatus.setAttribute("aria-atomic", "true");
      appStatus.hidden = true;
      document.body.appendChild(appStatus);
    }
    setupFeedCopyButtons();
    setupHomeNavButton();
    setupDiagnostics();
  }

  function setupHomeNavButton() {
    const actions = document.querySelector(".nav-actions");
    if (!actions || actions.querySelector("[data-nav-home]")) return;
    const link = document.createElement("a");
    link.className = "nav-home-button";
    link.href = `${basePath}index.html`;
    link.dataset.appRoute = "/";
    link.dataset.navHome = "";
    link.dataset.i18n = "home";
    link.textContent = t("home");
    actions.prepend(link);
  }

  function setupFeedCopyButtons() {
    document.querySelectorAll(".show-actions a[data-i18n='feed']").forEach((feedLink) => {
      if (feedLink.parentElement?.querySelector("[data-copy-feed]")) return;
      const copyButton = document.createElement("button");
      copyButton.className = "button secondary copy-feed-button";
      copyButton.type = "button";
      copyButton.dataset.copyFeed = "";
      copyButton.dataset.i18n = "copy_feed";
      copyButton.textContent = t("copy_feed");
      copyButton.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(new URL(feedLink.href, location.href).href);
          announceAppStatus(t("feed_copied"));
        } catch {
          announceAppStatus(t("copy_feed_failed"), 4200);
        }
      });
      feedLink.insertAdjacentElement("afterend", copyButton);
    });
  }

  function announceAppStatus(message, timeout = 2600) {
    if (!appStatus) return;
    window.clearTimeout(appStatusTimer);
    delete appStatus.dataset.statusKind;
    appStatus.textContent = message;
    appStatus.hidden = false;
    if (timeout > 0) {
      appStatusTimer = window.setTimeout(() => { appStatus.hidden = true; }, timeout);
    }
  }

  function clearPlaybackStatus() {
    if (!appStatus || appStatus.dataset.statusKind !== "playback") return;
    window.clearTimeout(appStatusTimer);
    appStatus.replaceChildren();
    appStatus.hidden = true;
    delete appStatus.dataset.statusKind;
  }

  function showPlaybackStatus(messageKey, retry) {
    if (!appStatus) return;
    window.clearTimeout(appStatusTimer);
    appStatus.replaceChildren();
    appStatus.dataset.statusKind = "playback";
    const text = document.createElement("span");
    text.dataset.i18n = messageKey;
    text.textContent = t(messageKey);
    const button = document.createElement("button");
    button.className = "button secondary";
    button.type = "button";
    button.dataset.i18n = "playback_retry";
    button.textContent = t("playback_retry");
    button.addEventListener("click", () => {
      clearPlaybackStatus();
      retry();
    }, { once: true });
    appStatus.append(text, button);
    appStatus.hidden = false;
  }

  function showUpdateNotice() {
    if (!appStatus) return;
    window.clearTimeout(appStatusTimer);
    appStatus.replaceChildren();
    appStatus.hidden = true;
  }

  function showNavigationFailure(url, push, replace = false) {
    if (!appStatus) return;
    window.clearTimeout(appStatusTimer);
    appStatus.replaceChildren();
    const message = document.createElement("span");
    message.textContent = t("navigation_failed");
    const retry = document.createElement("button");
    retry.className = "button secondary";
    retry.type = "button";
    retry.textContent = t("navigation_retry");
    retry.addEventListener("click", () => navigateTo(url, { push, replace }));
    appStatus.append(message, retry);
    appStatus.hidden = false;
  }

  function formatTime(value) {
    const total = Math.max(0, Math.floor(Number(value) || 0));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    if (hours) return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }

  function playbackRate() {
    const saved = Number(safeGet(speedKey) || 1);
    return playbackRates.includes(saved) ? saved : 1;
  }

  function playbackVolume() {
    return window.TorahPodListening.storedVolume(safeGet("torahpod-volume"));
  }

  function updateVolumeControl(volume = playbackVolume()) {
    const normalized = Math.min(1, Math.max(0, Number(volume) || 0));
    const deviceVolume = Boolean(activeNativeState);
    if (playerVolume) {
      playerVolume.value = String(normalized);
      playerVolume.setAttribute("aria-valuetext", `${Math.round(normalized * 100)}%`);
      playerVolume.closest(".player-volume-setting")?.toggleAttribute("hidden", deviceVolume);
    }
    document.querySelector("[data-player-volume-hint]")?.toggleAttribute("hidden", !deviceVolume);
    if (playerMute) {
      playerMute.hidden = deviceVolume;
      playerMute.setAttribute("aria-pressed", String(normalized === 0));
      playerMute.setAttribute("aria-label", t(normalized === 0 ? "unmute" : "mute"));
      playerMute.title = t(normalized === 0 ? "unmute" : "mute");
      playerMute.innerHTML = `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4 6 8H3v8h3l5 4Z"/>${normalized === 0 ? '<path d="m16 9 6 6m0-6-6 6"/>' : '<path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>'}</svg>${normalized === 0 ? `<span class="player-mute-label">${t("muted")}</span>` : ""}`;
    }
  }

  function setPlaybackVolume(value) {
    const volume = window.TorahPodListening.storedVolume(value);
    safeSet("torahpod-volume", volume);
    if (volume > 0) safeSet("torahpod:last-audible-volume", volume);
    if (activeAudio) { activeAudio.muted = volume === 0; activeAudio.volume = volume; }
    updateVolumeControl(volume);
  }

  function applyPlaybackVolume(audio) {
    const volume = playbackVolume();
    if (audio) { audio.volume = volume; audio.muted = volume === 0; }
    updateVolumeControl(volume);
  }

  function formatRate(rate) {
    return `${Number(rate).toString()}x`;
  }

  function applyPlaybackRate(audio = activeAudio) {
    const rate = playbackRate();
    if (audio) audio.playbackRate = rate;
    if (playerSpeed) {
      const label = `${t("playback_speed")} ${formatRate(rate)}`;
      playerSpeed.textContent = formatRate(rate);
      playerSpeed.setAttribute("aria-label", label);
      playerSpeed.setAttribute("title", label);
    }
  }

  function cyclePlaybackRate() {
    const current = playbackRate();
    const index = playbackRates.indexOf(current);
    const next = playbackRates[(index + 1) % playbackRates.length];
    safeSet(speedKey, next);
    applyPlaybackRate();
  }

  function escapeHtml(value) {
    return window.TorahPodListening.escapeMarkup(value);
  }

  // Search should not depend on whether a Hebrew title was entered with ניקוד,
  // a maqaf, or typographic punctuation. Keep the same normalization for both
  // the query and the generated search text.
  function normalizeSearchText(value) {
    return String(value || "")
      .normalize("NFKD")
      .replace(/[\u0591-\u05C7]/g, "")
      .replace(/[\u05BE\u2010-\u2015'\"׳״.,:;!?()[\]{}\\/\\|_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function recordPlaybackEvent(name, details = {}) {
    const event = {
      at: new Date().toISOString(),
      name,
      page: location.pathname,
      id: details.id || activeState?.id || "",
      title: details.title || activeState?.title || "",
      position: Math.max(0, Math.floor(Number(details.position || activeAudio?.currentTime || 0))),
      native: Boolean(window.TorahPodNative),
    };
    try {
      const events = safeArray(playbackDebugKey);
      events.push(event);
      safeSet(playbackDebugKey, events.slice(-80));
    } catch {
      // Diagnostics must never affect playback.
    }
  }

  window.TorahPodPlaybackDebug = () => safeArray(playbackDebugKey);

  function diagnosticsReport() {
    const appMatch = navigator.userAgent.match(/TorahPodVersion\/([0-9][0-9A-Za-z._-]*)/);
    const siteVersion = document.querySelector("[data-site-build]")?.dataset.siteBuild || "unknown";
    const events = safeArray(playbackDebugKey).slice(-20).map((event) => {
      const parsedAt = Date.parse(String(event?.at || ""));
      const rawName = String(event?.name || "unknown");
      const rawPosition = Number(event?.position || 0);
      return {
        at: Number.isFinite(parsedAt) ? new Date(parsedAt).toISOString() : "unknown",
        type: /^[a-z0-9-]{1,64}$/.test(rawName) ? rawName : "unknown",
        position: Number.isFinite(rawPosition) ? Math.max(0, Math.floor(rawPosition)) : 0,
        native: event?.native === true,
      };
    });
    return JSON.stringify({
      appVersion: appMatch ? appMatch[1] : "web",
      siteVersion,
      online: navigator.onLine !== false,
      page: location.pathname,
      language: html.lang === "en" ? "en" : "he",
      events,
    }, null, 2);
  }

  async function copyDiagnostics() {
    const report = diagnosticsReport();
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(report);
      return;
    }
    const field = document.createElement("textarea");
    field.value = report;
    field.readOnly = true;
    field.className = "diagnostics-copy-field";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    if (!copied) throw new Error("Copy unavailable");
  }

  function setupDiagnostics() {
    document.querySelectorAll("[data-copy-diagnostics]").forEach((button) => {
      if (button.dataset.bound === "true") return;
      button.dataset.bound = "true";
      button.addEventListener("click", async () => {
        try {
          await copyDiagnostics();
          announceAppStatus(t("diagnostics_copied"));
        } catch {
          announceAppStatus(t("diagnostics_failed"), 4000);
        }
      });
    });
  }

  window.TorahPodDiagnostics = diagnosticsReport;

  function clearPlaybackStartupTimer() {
    if (!playbackStartupTimer) return;
    window.clearTimeout(playbackStartupTimer);
    playbackStartupTimer = 0;
  }

  function isCurrentPlaybackAttempt(audio, attemptId) {
    return Boolean(
      audio &&
      activeAudio === audio &&
      !playerClosed &&
      Number(audio.dataset.playbackAttempt || 0) === attemptId &&
      playbackAttemptId === attemptId
    );
  }

  function beginPlaybackAttempt(audio, state, article, retry) {
    clearPlaybackStartupTimer();
    clearPlaybackStatus();
    playbackAttemptId += 1;
    const attemptId = playbackAttemptId;
    audio.dataset.playbackAttempt = String(attemptId);
    delete audio.dataset.playbackFailed;
    playbackStartupTimer = window.setTimeout(() => {
      failPlaybackAttempt(audio, state, article, retry, "stalled", attemptId);
    }, playbackStartupTimeoutMs);
    return attemptId;
  }

  function completePlaybackAttempt(audio) {
    const attemptId = Number(audio?.dataset.playbackAttempt || 0);
    if (!isCurrentPlaybackAttempt(audio, attemptId)) return false;
    clearPlaybackStartupTimer();
    clearPlaybackStatus();
    delete audio.dataset.playbackFailed;
    delete audio.dataset.playbackFailure;
    delete audio.dataset.playbackError;
    delete audio.dataset.playbackMediaError;
    return true;
  }

  function recoverDecodeError(audio, retry) {
    return window.TorahPodListening.retryDecoderOnce(audio, audio === activeAudio && !playerClosed, retry);
  }

  function failPlaybackAttempt(audio, state, article, retry, reason, attemptId = Number(audio?.dataset.playbackAttempt || 0)) {
    if (!isCurrentPlaybackAttempt(audio, attemptId)) return;
    clearPlaybackStartupTimer();
    playbackAttemptId += 1;
    recordPlaybackEvent(`audio-${reason}`, {
      id: state?.id,
      title: state?.title,
      position: audio.currentTime,
    });
    if (article) saveCurrentProgress(audio, article);
    else if (state) saveCurrentStateProgress(audio, state);
    audio.dataset.playbackFailed = "true";
    audio.dataset.playbackFailure = reason;
    audio.dataset.playbackMediaError = String(audio.error?.code || 0);
    closingAudio = audio;
    try { audio.pause(); } catch { /* Playback failure cleanup is best-effort. */ }
    if (!article && audio.parentElement === audioDock) audio.remove();
    if (activeAudio === audio) activeAudio = null;
    activeEpisode = article || null;
    activeState = state || activeState;
    player?.classList.remove("is-buffering");
    setPlayerToggle(false);
    stopNativeNotification();
    const messageKey = navigator.onLine === false
      ? "playback_offline"
      : reason === "stalled" ? "playback_stalled" : "playback_failed";
    showPlaybackStatus(messageKey, () => {
      recordPlaybackEvent("audio-retry", { id: state?.id, title: state?.title });
      retry();
    });
  }

  function invalidatePlaybackAttempt() {
    clearPlaybackStartupTimer();
    playbackAttemptId += 1;
  }

  function resumeHtmlPlayback() {
    const audio = activeAudio;
    const state = activeState;
    const article = activeEpisode;
    if (!audio || !state) return;
    if (audio.paused && window.TorahPodStorage?.progressHeld(state.id)) {
      audio.storageIdentity = window.TorahPodStorage.identity();
      state.storageIdentity = audio.storageIdentity;
      audio.currentTime = playbackStartPosition(state);
      window.TorahPodStorage.beginPlayback(state.id);
    }
    const retry = article ? () => playEpisode(article) : () => playHtmlState(state);
    player?.classList.add("is-buffering");
    const attemptId = beginPlaybackAttempt(audio, state, article, retry);
    audio.play().then(() => {
      if (!isCurrentPlaybackAttempt(audio, attemptId)) return;
      completePlaybackAttempt(audio);
    }).catch((error) => {
      audio.dataset.playbackError = error?.name || "Error";
      failPlaybackAttempt(audio, state, article, retry, "play-failed", attemptId);
    });
  }

  function nativeAudioBridge() {
    let nativeAudioEnabled = false;
    try {
      nativeAudioEnabled = localStorage.getItem("torahpod-native-audio-enabled") === "true";
    } catch {
      nativeAudioEnabled = false;
    }
    if (!nativeAudioEnabled) return null;
    return window.TorahPodNative && typeof window.TorahPodNative.play === "function"
      ? window.TorahPodNative
      : null;
  }

  function nativeNotificationBridge() {
    return window.TorahPodNative && typeof window.TorahPodNative.htmlPlayback === "function"
      ? window.TorahPodNative
      : null;
  }

  function syncNativeNotification(audio, state, playing, options = {}) {
    const bridge = nativeNotificationBridge();
    if (!bridge || !state?.src || !audio) return;
    const now = Date.now();
    if (!options.force && now - nativeNotificationLastSentAt < 2000) return;
    nativeNotificationLastSentAt = now;
    const duration = Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.duration
      : Number(state.duration || 0);
    const payload = {
      ...state,
      position: Math.max(0, Math.floor(audio.currentTime || 0)),
      duration: Math.max(0, Math.floor(duration || 0)),
      playing: playing === true,
    };
    try {
      bridge.htmlPlayback(JSON.stringify(payload));
      if (options.force) recordPlaybackEvent("notification-sync", { id: state.id, title: state.title, position: payload.position });
    } catch {
      // Native notification mirroring is best-effort.
    }
  }

  function stopNativeNotification() {
    nativeNotificationLastSentAt = 0;
    try {
      nativeNotificationBridge()?.htmlStop();
    } catch {
      // Native notification mirroring is best-effort.
    }
  }

  window.TorahPodNativeControl = (payload = {}) => {
    const command = payload?.command || "";
    if (command === "toggle") {
      if (activeAudio) {
        if (activeAudio.paused) resumeHtmlPlayback();
        else activeAudio.pause();
      } else if (activeState?.src) {
        playHtmlState(activeState);
      }
    } else if (command === "play") {
      if (activeAudio) resumeHtmlPlayback();
      else if (activeState?.src) playHtmlState(activeState);
    } else if (command === "pause") {
      if (activeAudio) activeAudio.pause();
    } else if (command === "seekBy") {
      const seconds = Math.floor(Number(payload?.seconds) || 0);
      if (activeAudio && seconds) {
        const duration = Number.isFinite(activeAudio.duration) ? activeAudio.duration : 0;
        activeAudio.currentTime = Math.max(0, duration > 0
          ? Math.min(duration, activeAudio.currentTime + seconds)
          : activeAudio.currentTime + seconds);
      }
    } else if (command === "stop") {
      if (activeAudio) activeAudio.pause();
      stopNativeNotification();
    } else if (command === "ended") {
      if (!activeNativeState?.id) return;
      const state = activeNativeState;
      const payload = { ...state, position: 0, completed: true, updatedAt: Date.now() };
      safeSet(progressKey(state.id), payload, state.storageIdentity);
      safeSet(lastKey, payload, state.storageIdentity);
      window.TorahPodStorage?.forceProgress();
      activeNativeState = null;
      activeNativePlaying = false;
      setPlayerToggle(false);
      playNextQueuedAfter(state.id);
    }
  };

  function nativeSeekBy(seconds) {
    const bridge = nativeAudioBridge();
    if (!bridge || typeof bridge.seekBy !== "function") return;
    try {
      bridge.seekBy(Math.floor(Number(seconds) || 0));
    } catch {
      // Native seek is best-effort.
    }
  }

  function nativeSeekTo(seconds) {
    const bridge = nativeAudioBridge();
    if (!bridge || typeof bridge.seekTo !== "function") return;
    try {
      bridge.seekTo(Math.max(0, Math.floor(Number(seconds) || 0)));
    } catch {
      // Native seek is best-effort.
    }
  }

  function progressKey(id) {
    return `${progressPrefix}${id}`;
  }

  function safeGet(key) {
    if (window.TorahPodStorage) return window.TorahPodStorage.get(key);
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      return null;
    }
  }

  function safeSet(key, value, identity) {
    if (window.TorahPodStorage) return window.TorahPodStorage.set(key, value, identity);
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be unavailable in private modes.
    }
  }

  function safeRemove(key, identity) {
    if (window.TorahPodStorage) return window.TorahPodStorage.remove(key, identity);
    try {
      localStorage.removeItem(key);
    } catch {
      // Storage can be unavailable in private modes.
    }
  }

  function safeArray(key) {
    const value = safeGet(key);
    return Array.isArray(value) ? value : [];
  }

  function safeObject(key) {
    const value = safeGet(key);
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }

  function episodeDates(card) {
    try {
      const dates = JSON.parse(card?.dataset.showEpisodeDates || "[]");
      return Array.isArray(dates) ? dates.filter((value) => /^\d{8}$/.test(value)) : [];
    } catch {
      return [];
    }
  }

  function migrateShowVisits() {
    if (safeGet(uxMigrationKey)) return;
    const now = Date.now();
    const visits = safeObject(showVisitsKey);
    followedShows().forEach((show) => {
      if (!visits[show.slug]) visits[show.slug] = now;
    });
    safeSet(showVisitsKey, visits);
    safeSet(uxMigrationKey, { migratedAt: now });
  }

  function publicationTime(value) {
    if (!/^\d{8}$/.test(String(value || ""))) return 0;
    const text = String(value);
    return Date.UTC(Number(text.slice(0, 4)), Number(text.slice(4, 6)) - 1, Number(text.slice(6, 8)));
  }

  function newEpisodeCount(card) {
    const slug = card?.dataset.showSlug || "";
    const visitedAt = Number(safeObject(showVisitsKey)[slug] || Date.now());
    return episodeDates(card).filter((value) => publicationTime(value) > visitedAt).length;
  }

  function markCurrentShowVisited() {
    const show = document.querySelector("[data-show-page]");
    const slug = show?.dataset.showSlug || "";
    if (!slug) return;
    const visits = safeObject(showVisitsKey);
    visits[slug] = Date.now();
    safeSet(showVisitsKey, visits);
  }

  function showState(card) {
    if (!card) return null;
    const slug = card.dataset.showSlug || "";
    if (!slug) return null;
    return {
      slug,
      title: card.dataset.showTitle || slug,
      author: card.dataset.showAuthor || "",
      artwork: card.dataset.showArtwork ? new URL(card.dataset.showArtwork, location.href).href : "",
      url: card.dataset.showUrl ? new URL(card.dataset.showUrl, location.href).href : `${basePath}${slug}/index.html`,
    };
  }

  function episodeState(article) {
    if (!article) return null;
    const artwork = article.dataset.episodeArtwork || "";
    const href = new URL(article.dataset.episodeHref || `${location.href.split("#")[0]}#${article.id}`, location.href).href;
    // Detached rows keep receiving media events after navigation. Resolve their
    // relative links once, while they still belong to the originating page.
    article.dataset.episodeHref = href;
    if (artwork) article.dataset.episodeArtwork = new URL(artwork, location.href).href;
    return {
      id: article.dataset.episodeId || "",
      title: article.dataset.episodeTitle || "",
      show: article.dataset.episodeShow || "",
      showSlug: article.dataset.episodeShowSlug || "",
      artwork: artwork ? new URL(artwork, location.href).href : "",
      src: article.dataset.episodeSrc || "",
      description: article.dataset.episodeDescription || "",
      duration: Number(article.dataset.episodeDuration || 0),
      href,
    };
  }

  function followedShows() {
    return safeArray(followsKey).filter((item) => item && item.slug);
  }

  function saveFollowedShows(items) {
    const unique = [];
    const seen = new Set();
    items.forEach((item) => {
      if (!item?.slug || seen.has(item.slug)) return;
      seen.add(item.slug);
      unique.push(item);
    });
    safeSet(followsKey, unique);
    updateFollowButtons();
    renderLibrary();
    renderSubscriptions();
    homeLimit = 20;
    void renderHomeEpisodes();
    document.dispatchEvent(new CustomEvent("torahpod:librarychange"));
  }

  function isFollowing(slug) {
    return followedShows().some((item) => item.slug === slug);
  }

  function toggleFollow(card) {
    const state = showState(card);
    if (!state) return;
    const items = followedShows();
    if (items.some((item) => item.slug === state.slug)) {
      saveFollowedShows(items.filter((item) => item.slug !== state.slug));
    } else {
      const visits = safeObject(showVisitsKey);
      visits[state.slug] = Date.now();
      safeSet(showVisitsKey, visits);
      saveFollowedShows([...items, state]);
    }
  }

  function updateFollowButtons() {
    document.querySelectorAll("[data-show-card]").forEach((card) => {
      const state = showState(card);
      const button = card.querySelector("[data-follow-show]");
      if (!state || !button) return;
      const following = isFollowing(state.slug);
      button.dataset.following = String(following);
      button.setAttribute("aria-pressed", String(following));
      button.textContent = following ? t("following") : t("follow");
    });
  }

  function queueEntries() {
    return safeArray(queueKey).filter((item) => item && item.id);
  }

  function saveQueue(entries) {
    const unique = [];
    const seen = new Set();
    entries.forEach((item) => {
      if (!item?.id || seen.has(item.id)) return;
      seen.add(item.id);
      unique.push(item);
    });
    safeSet(queueKey, unique);
    updateQueueUi();
  }

  function isQueued(id) {
    return queueEntries().some((item) => item.id === id);
  }

  function currentQueueId() {
    return activeState?.id === finishedQueueId ? "" : activeState?.id || "";
  }

  function upcomingQueueEntries() {
    return queueEntries().filter((item) => item.id !== currentQueueId());
  }

  function isCurrentPlaying(id) {
    return activeState?.id === id && (activeNativeState ? activeNativePlaying : Boolean(activeAudio && !activeAudio.paused && !activeAudio.ended));
  }

  function updateCurrentPlaybackButtons() {
    document.querySelectorAll("[data-episode-play], [data-queue-play]").forEach((button) => {
      const id = button.dataset.queuePlay || button.closest("[data-episode-id]")?.dataset.episodeId;
      const playing = isCurrentPlaying(id);
      const label = t(playing ? "pause" : "listen");
      if (button.matches("[data-queue-play]")) {
        button.innerHTML = playerIcon(playing ? "pause" : "play");
        button.title = label;
      } else {
        button.textContent = label;
      }
      button.setAttribute("aria-label", label);
    });
  }

  function toggleCurrentEpisode(id) {
    if (activeState?.id !== id || (!activeAudio && !activeNativeState)) return false;
    if (activeNativeState) {
      if (!activeNativePlaying && window.TorahPodStorage?.progressHeld(id)) playNativeState(activeNativeState);
      else {
        try {
          nativeAudioBridge()?.toggle();
          activeNativePlaying = !activeNativePlaying;
          setPlayerToggle(activeNativePlaying);
        } catch { return false; }
      }
    } else if (activeAudio.paused) {
      if (activeAudio.ended) {
        includePlaybackEntry(activeState);
        window.TorahPodStorage?.beginPlayback(id);
        updateQueueUi();
      }
      resumeHtmlPlayback();
    } else {
      activeAudio.pause();
    }
    return true;
  }

  function toggleQueued(article) {
    const state = episodeState(article);
    if (!state?.id) return;
    const entries = queueEntries();
    if (entries.some((item) => item.id === state.id)) {
      saveQueue(entries.filter((item) => item.id !== state.id));
      announceQueueStatus(`${t("queue_removed")}: ${state.title}`);
    } else {
      saveQueue([...entries, state]);
      announceQueueStatus(`${t("queue_added")}: ${state.title}`);
    }
  }

  function includePlaybackEntry(state) {
    if (!state?.id) return;
    const entries = queueEntries();
    if (activeState?.id && activeState.id !== state.id) {
      if (historyReplayId !== state.id && activeState.storageIdentity === state.storageIdentity) {
        queueHistory.push(activeState);
        if (queueHistory.length > 50) queueHistory.shift();
      }
      historyReplayId = "";
    }
    finishedQueueId = "";
    if (entries[0]?.id === state.id) return;
    const { storageIdentity, ...entry } = state;
    saveQueue([entry, ...entries.filter((item) => item.id !== state.id)]);
  }

  function queueNext(article) {
    const state = episodeState(article);
    if (!state?.id) return;
    if (currentQueueId() === state.id) return;
    const current = queueEntries().find((item) => item.id === currentQueueId());
    const entries = upcomingQueueEntries().filter((item) => item.id !== state.id);
    saveQueue(current ? [current, state, ...entries] : [state, ...entries]);
    announceQueueStatus(`${t("queue_play_next")}: ${state.title}`);
  }

  function episodeStateMap() {
    return safeObject(episodeStateKey);
  }

  function isPlayed(article) {
    const state = episodeState(article);
    if (!state?.id) return false;
    const saved = safeGet(progressKey(state.id));
    if (saved?.completed) return true;
    return Boolean(episodeStateMap()[state.id]?.played);
  }

  function setPlayed(article, played, identity = window.TorahPodStorage?.identity()) {
    if (window.TorahPodStorage && identity !== window.TorahPodStorage.identity()) return;
    const state = episodeState(article);
    if (!state?.id) return;
    if (!played) {
      const progress = safeGet(progressKey(state.id));
      if (progress?.completed) safeRemove(progressKey(state.id));
      const last = safeGet(lastKey);
      if (last?.id === state.id && last.completed) safeRemove(lastKey);
    }
    const states = episodeStateMap();
    states[state.id] = { played, updatedAt: Date.now() };
    safeSet(episodeStateKey, states);
    updateEpisodeActions(article);
    updateEpisodeProgress(article);
    updateResume();
  }

  function updateEpisodeActions(article) {
    const saveButton = article?.querySelector("[data-save-episode]");
    if (saveButton) {
      const isSaved = safeArray(savedKey).some((item) => item.id === article.dataset.episodeId);
      saveButton.textContent = t(isSaved ? "unsave_episode" : "save_episode");
      saveButton.setAttribute("aria-pressed", String(isSaved));
    }
    const state = episodeState(article);
    if (!state?.id) return;
    const queueButton = article.querySelector("[data-queue-add]");
    const playButton = article.querySelector("[data-episode-play]");
    const nextButton = article.querySelector("[data-queue-next]");
    const playedButton = article.querySelector("[data-toggle-played]");
    const queued = isQueued(state.id);
    const played = isPlayed(article);
    article.dataset.played = String(played);
    if (playButton) {
      const label = t(isCurrentPlaying(state.id) ? "pause" : "listen");
      playButton.textContent = label;
      playButton.setAttribute("aria-label", label);
    }
    if (nextButton) nextButton.disabled = state.id === currentQueueId();
    if (queueButton) {
      queueButton.textContent = queued ? t("remove_from_queue") : t("add_to_queue");
      queueButton.setAttribute("aria-pressed", String(queued));
    }
    if (playedButton) {
      playedButton.textContent = played ? t("mark_unplayed") : t("mark_played");
      playedButton.setAttribute("aria-pressed", String(played));
    }
  }

  function updateAllEpisodeActions() {
    document.querySelectorAll("[data-episode-id]").forEach(updateEpisodeActions);
  }

  function ensureEpisodeShareButtons() {
    document.querySelectorAll("[data-episode-id]").forEach((article) => {
      const actions = article.querySelector(".episode-actions");
      if (!actions || actions.querySelector("[data-share-episode]")) return;
      const button = document.createElement("button");
      button.className = "button secondary episode-share";
      button.type = "button";
      button.dataset.shareEpisode = "";
      button.dataset.i18n = "share";
      button.textContent = t("share");
      actions.insertBefore(button, actions.querySelector("[data-toggle-played]") || null);
    });
  }

  function hashTarget(hash = location.hash) {
    let fragment = "";
    try {
      fragment = decodeURIComponent(hash.slice(1));
    } catch {
      return null;
    }
    return fragment ? document.getElementById(fragment) : null;
  }

  function highlightSharedEpisode() {
    const article = hashTarget();
    if (!article?.matches("[data-episode-id]")) return;
    article.classList.add("is-deep-linked");
    window.setTimeout(() => article.classList.remove("is-deep-linked"), 5000);
  }

  function episodeShareUrl(article) {
    const slug = article?.dataset.episodeShowSlug || "";
    const anchor = (article?.id || "").replace(/-library-recent$/, "");
    const fragment = anchor ? `#${anchor}` : "";
    if (!slug) return new URL(fragment || location.href, location.href).href;
    return new URL(`${siteRootPath()}${slug}/${fragment}`, location.origin).href;
  }

  async function shareEpisode(article) {
    const state = episodeState(article);
    if (!state) return;
    const url = episodeShareUrl(article);
    const payload = { title: state.title, text: state.show || BRAND, url };
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(payload);
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      announceAppStatus(t("share_copied"));
    } catch {
      announceAppStatus(t("share_failed"), 4200);
    }
  }

  function isVisibleEpisode(article) {
    return Boolean(article && !article.hidden && !article.closest("[hidden]"));
  }

  function updateVisibleEpisodeActions() {
    document.querySelectorAll("[data-episode-id]").forEach((article) => {
      if (isVisibleEpisode(article)) updateEpisodeActions(article);
    });
  }

  function drawerItemImage(src, alt) {
    if (!src) return "";
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}">`;
  }

  function renderLibrary() {
    const list = document.querySelector("[data-library-list]");
    const empty = document.querySelector("[data-library-empty]");
    if (!list) return;
    const items = followedShows();
    list.innerHTML = items.map((item) => `
      <article class="drawer-item library-tile">
        <a class="library-tile-art" href="${escapeHtml(item.url)}">${drawerItemImage(item.artwork || "", item.title || "")}</a>
        <div class="library-tile-copy">
          <h3><a href="${escapeHtml(item.url)}">${escapeHtml(item.title)}</a></h3>
          <p>${escapeHtml(item.author || "")}</p>
        </div>
        <button class="button secondary" type="button" data-library-remove="${escapeHtml(item.slug)}">${t("remove_from_library")}</button>
      </article>
    `).join("");
    if (empty) empty.hidden = items.length > 0;
  }

  function renderSubscriptionPage() {
    const page = document.querySelector("[data-subscriptions-page]");
    if (!page) return;
    const followed = new Set(followedShows().map((item) => item.slug));
    const term = normalizeSearchText(page.querySelector("[data-subscription-filter]")?.value || "");
    const sort = page.querySelector("[data-subscription-sort][aria-pressed=true]")?.dataset.subscriptionSort || "recent";
    const grid = page.querySelector("[data-subscriptions-grid]");
    const cards = Array.from(grid?.querySelectorAll("[data-show-card]") || []);
    cards.sort((left, right) => {
      if (sort === "alpha") return (left.dataset.showTitle || "").localeCompare(right.dataset.showTitle || "", html.lang);
      return (right.dataset.showLatest || "").localeCompare(left.dataset.showLatest || "");
    }).forEach((card) => {
      const matches = followed.has(card.dataset.showSlug || "") && (!term || normalizeSearchText(card.dataset.searchItem).includes(term));
      card.hidden = !matches;
      if (matches) grid?.appendChild(card);
      let badge = card.querySelector("[data-new-count]");
      const count = newEpisodeCount(card);
      if (!badge && count > 0) {
        badge = document.createElement("span");
        badge.className = "new-count";
        badge.dataset.newCount = "";
        card.querySelector(".show-card-topline")?.appendChild(badge);
      }
      if (badge) {
        badge.textContent = count > 99 ? "99+" : String(count);
        badge.setAttribute("aria-label", `${count} ${t("new_episodes")}`);
        badge.hidden = count === 0;
      }
    });
    const visible = cards.filter((card) => !card.hidden).length;
    page.querySelector("[data-subscriptions-page-empty]")?.toggleAttribute("hidden", followed.size > 0);
    page.querySelector("[data-subscriptions-page-none]")?.toggleAttribute("hidden", visible > 0 || !followed.size);
    updateFollowButtons();
  }

  function renderSubscriptions() {
    const section = document.querySelector("[data-subscriptions-section]");
    if (!section) return;
    const empty = section.querySelector("[data-subscriptions-empty]");
    const active = section.querySelector("[data-subscriptions-active]");
    const none = section.querySelector("[data-subscriptions-none]");
    const followedItems = followedShows();
    const followed = new Set(followedItems.map((item) => item.slug));
    const hasSubscriptions = followedItems.length > 0;
    const term = normalizeSearchText(document.querySelector("[data-global-search]")?.value);
    if (empty) empty.hidden = hasSubscriptions;
    if (active) active.hidden = !hasSubscriptions;
    if (!hasSubscriptions) {
      const emptyCard = empty?.querySelector(".empty-library-card");
      if (emptyCard) emptyCard.hidden = Boolean(term);
      const suggestionGroup = empty?.querySelector(".subscription-suggestions")?.parentElement;
      let suggestionVisible = 0;
      empty?.querySelectorAll("[data-show-card]").forEach((card) => {
        const matches = !term || normalizeSearchText(card.dataset.searchItem).includes(term);
        card.hidden = !matches;
        if (matches) suggestionVisible += 1;
      });
      if (suggestionGroup) suggestionGroup.hidden = suggestionVisible === 0;
      return;
    }

    let visible = 0;
    let recentVisible = 0;
    section.querySelectorAll("[data-library-recent-episode]").forEach((item) => {
      const matches = followed.has(item.dataset.episodeShowSlug || "")
        && (!term || normalizeSearchText(item.dataset.searchItem).includes(term));
      item.hidden = !matches;
      if (matches) {
        recentVisible += 1;
        updateEpisodeProgress(item);
        updateEpisodeActions(item);
      }
    });
    section.querySelectorAll("[data-subscription-show]").forEach((block) => {
      const card = block.querySelector("[data-show-card]");
      const matches = followed.has(block.dataset.showSlug || "")
        && (!term || normalizeSearchText(card?.dataset.searchItem).includes(term));
      block.hidden = !matches;
      if (matches) visible += 1;
    });
    if (none) none.hidden = visible > 0;
    section.querySelector("[data-library-recent-block]")?.toggleAttribute("hidden", recentVisible === 0);
    updateFollowButtons();
    updateVisibleEpisodeActions();
    updateVisibleEpisodeProgress();
  }

  function renderQueue() {
    const list = document.querySelector("[data-queue-list]");
    const empty = document.querySelector("[data-queue-empty]");
    const clear = document.querySelector("[data-queue-clear]");
    const start = document.querySelector("[data-queue-start]");
    const browse = document.querySelector("[data-queue-browse]");
    const currentSection = document.querySelector("[data-queue-current-section]");
    const currentList = currentSection?.querySelector("[data-queue-current-list]");
    const focused = document.activeElement;
    const focusedRow = focused?.closest("[data-queue-id]");
    const previousRows = Array.from(list?.querySelectorAll("[data-queue-id]") || []);
    const restoreFocus = Boolean(list?.contains(focused) || currentList?.contains(focused) || focused === clear || focused === start);
    const action = ["data-queue-move", "data-queue-remove", "data-queue-play"].find((name) => focused?.hasAttribute(name));
    const delta = focused?.getAttribute("data-queue-delta");
    const current = currentQueueId() ? activeState : null;
    const items = upcomingQueueEntries();
    const renderItem = (item, index, isCurrent = false) => {
      const duration = item.duration ? formatTime(item.duration) : "";
      const saved = safeGet(progressKey(item.id));
      const progress = saved?.position && !saved.completed ? formatTime(saved.position) : "";
      return `
      <article class="drawer-item queue-item${isCurrent ? " is-current" : ""}" ${isCurrent ? "" : `data-queue-id="${escapeHtml(item.id)}"`}>
        ${drawerItemImage(item.artwork || "", "")}
        <div>
          <h3 id="queue-title-${isCurrent ? "current" : index}"><a href="${escapeHtml(item.href || "#")}">${escapeHtml(item.title)}</a></h3>
          <p class="queue-meta">${escapeHtml(item.show || "")}${duration ? ` · ${escapeHtml(duration)}` : ""}</p>
          ${progress && !isCurrent ? `<p class="queue-progress">${t("saved_progress")}: ${escapeHtml(progress)}</p>` : ""}
        </div>
        <div class="drawer-actions" role="group" aria-labelledby="queue-title-${isCurrent ? "current" : index}">
          <button class="button primary icon-button queue-play-button" type="button" data-queue-play="${escapeHtml(item.id)}" aria-label="${t("listen")}" title="${t("listen")}">${playerIcon("play")}</button>
          ${isCurrent ? "" : `
          <span class="queue-drag-handle" data-queue-drag-handle aria-hidden="true" title="${t("reorder_queue")}">⋮⋮</span>
          <button class="button secondary icon-button" type="button" data-queue-move="${escapeHtml(item.id)}" data-queue-delta="-1" aria-label="${t("move_up")}" title="${t("move_up")}" ${index === 0 ? "disabled" : ""}><span aria-hidden="true">↑</span><span class="sr-only">${t("move_up")}</span></button>
          <button class="button secondary icon-button" type="button" data-queue-move="${escapeHtml(item.id)}" data-queue-delta="1" aria-label="${t("move_down")}" title="${t("move_down")}" ${index === items.length - 1 ? "disabled" : ""}><span aria-hidden="true">↓</span><span class="sr-only">${t("move_down")}</span></button>
          <button class="button secondary icon-button" type="button" data-queue-remove="${escapeHtml(item.id)}" aria-label="${t("remove_from_queue")}" title="${t("remove_from_queue")}"><span aria-hidden="true">×</span><span class="sr-only">${t("remove_from_queue")}</span></button>`}
        </div>
      </article>
    `;
    };
    if (currentSection && currentList) {
      currentSection.hidden = !current;
      currentList.innerHTML = current ? renderItem(current, 0, true) : "";
    }
    if (list) {
      list.innerHTML = items.map((item, index) => renderItem(item, index)).join("");
      bindQueueDrag(list);
    }
    if (empty) {
      empty.hidden = items.length > 0;
      empty.textContent = t(current ? "queue_no_upcoming" : "queue_empty");
    }
    if (clear) clear.hidden = items.length === 0;
    if (start) start.hidden = Boolean(current) || items.length === 0;
    if (browse) browse.hidden = Boolean(current) || items.length > 0;
    // A rerender must not send keyboard users back to the document body.
    if (restoreFocus && list) {
      const rows = Array.from(list.querySelectorAll("[data-queue-id]"));
      const row = rows.find((node) => node.dataset.queueId === focusedRow?.dataset.queueId)
        || rows[Math.min(previousRows.indexOf(focusedRow), rows.length - 1)];
      const selector = action ? `[${action}]${delta ? `[data-queue-delta="${delta}"]` : ""}:not([disabled])` : "a[href]";
      const currentFocused = focused?.dataset.queuePlay === current?.id || focused === start;
      const target = focused === clear && !clear.hidden ? clear
        : (currentFocused && currentList?.querySelector("[data-queue-play]")) || row?.querySelector(selector) || row?.querySelector("button:not([disabled])") || empty;
      if (target) {
        if (target === empty) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
    }
    document.querySelectorAll("[data-queue-count]").forEach((node) => {
      node.textContent = String(items.length);
      node.hidden = items.length === 0;
    });
    document.querySelectorAll("[data-queue-preview]").forEach((preview) => {
      preview.innerHTML = items.slice(0, 3).map((item) => `
        <article class="queue-preview-item">
          ${drawerItemImage(item.artwork || "", "")}
          <div><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.show || "")}</span></div>
          <button class="button primary icon-button" type="button" data-queue-play="${escapeHtml(item.id)}" aria-label="${t("listen")}">▶</button>
        </article>
      `).join("");
    });
    document.querySelectorAll("[data-queue-preview-empty]").forEach((node) => {
      node.hidden = items.length > 0;
    });
    updateCurrentPlaybackButtons();
  }

  function updateQueueUi() {
    renderQueue();
    updateVisibleEpisodeActions();
    updateQueueNavButtons();
  }

  function updateLibraryAndQueueUi() {
    updateFollowButtons();
    renderLibrary();
    renderSubscriptions();
    renderSubscriptionPage();
    void renderHomeEpisodes();
    renderListeningLibrary();
    updateQueueUi();
  }

  async function playQueuedEntry(entry, previousAudio = null) {
    if (!entry?.id) return;
    if (nativeAudioBridge() && entry.src && playNativeState(entry)) return;
    // Queue entries carry the audio URL; start playback without a page fetch.
    if (entry.src) {
      playHtmlState(entry, { reuseAudio: previousAudio });
      return;
    }
    const previousId = previousAudio ? activeState?.id : null;
    let article = Array.from(document.querySelectorAll("[data-episode-id]"))
      .find((candidate) => candidate.dataset.episodeId === entry.id);
    if (!article && entry.href) {
      await navigateTo(entry.href);
      article = Array.from(document.querySelectorAll("[data-episode-id]"))
        .find((candidate) => candidate.dataset.episodeId === entry.id);
    }
    if (!article) return;
    if (!previousAudio) {
      playEpisode(article);
    } else if (activeAudio === previousAudio && activeState?.id === previousId && previousAudio.ended && !playerClosed) {
      playHtmlState(episodeState(article), { reuseAudio: previousAudio });
    }
  }

  function removeFromQueue(id) {
    const item = queueEntries().find((entry) => entry.id === id);
    saveQueue(queueEntries().filter((item) => item.id !== id));
    if (item) announceQueueStatus(`${t("queue_removed")}: ${item.title}`);
  }

  function clearQueue() {
    saveQueue(queueEntries().filter((item) => item.id === currentQueueId()));
    announceQueueStatus(t("queue_cleared"));
  }

  function moveQueueItem(id, delta) {
    const current = queueEntries().find((item) => item.id === currentQueueId());
    const entries = upcomingQueueEntries();
    const index = entries.findIndex((item) => item.id === id);
    const nextIndex = index + delta;
    if (index < 0 || nextIndex < 0 || nextIndex >= entries.length) return;
    const [item] = entries.splice(index, 1);
    entries.splice(nextIndex, 0, item);
    saveQueue(current ? [current, ...entries] : entries);
    announceQueueStatus(`${item.title}. ${t("queue_position")}: ${nextIndex + 1} / ${entries.length}`);
  }

  function announceQueueStatus(message) {
    // Keep playback errors/retry controls intact and avoid announcements on
    // ordinary rerenders, sync updates or playback ticks.
    const status = document.querySelector("[data-queue-status]");
    if (status) status.textContent = message;
  }

  function bindQueueDrag(list) {
    if (!list || list.dataset.queueDragBound) return;
    list.dataset.queueDragBound = "true";
    let drag = null;
    const finish = (event, save) => {
      if (!drag || (event && event.pointerId !== drag.pointerId)) return;
      drag.source.classList.remove("is-dragging");
      try { list.releasePointerCapture(drag.pointerId); } catch {}
      const moved = drag.moved;
      drag = null;
      if (save && moved) {
        const entries = queueEntries();
        const current = entries.find((item) => item.id === currentQueueId());
        const ordered = Array.from(list.querySelectorAll("[data-queue-id]"))
          .map((node) => entries.find((item) => item.id === node.dataset.queueId))
          .filter(Boolean);
        saveQueue(current ? [current, ...ordered] : ordered);
      } else if (moved) renderQueue();
    };
    list.addEventListener("pointerdown", (event) => {
      const handle = event.target.closest?.("[data-queue-drag-handle]");
      const source = handle?.closest("[data-queue-id]");
      if (!source || event.button > 0) return;
      drag = { pointerId: event.pointerId, source, moved: false };
      source.classList.add("is-dragging");
      list.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    list.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest?.("[data-queue-id]");
      if (!target || target === drag.source || !list.contains(target)) return;
      const rect = target.getBoundingClientRect();
      if (event.clientY < rect.top + rect.height / 2) list.insertBefore(drag.source, target);
      else list.insertBefore(drag.source, target.nextSibling);
      drag.moved = true;
      event.preventDefault();
    });
    list.addEventListener("pointerup", (event) => finish(event, true));
    list.addEventListener("pointercancel", (event) => finish(event, false));
    list.addEventListener("lostpointercapture", (event) => finish(event, false));
  }

  function playNextQueuedAfter(currentId, previousAudio = null) {
    finishedQueueId = currentId || "";
    const remaining = queueEntries().filter((item) => item.id !== currentId);
    saveQueue(remaining);
    const next = remaining[0];
    if (next) playQueuedEntry(next, previousAudio);
  }

  function updateQueueNavButtons() {
    if (playerPrev) playerPrev.disabled = queueHistory.length === 0;
    if (playerNext) playerNext.disabled = upcomingQueueEntries().length === 0;
  }

  function playAdjacentQueued(delta) {
    if (delta < 0 && queueHistory.length) {
      const previous = queueHistory.pop();
      historyReplayId = previous.id;
      playQueuedEntry(previous);
      updateQueueNavButtons();
    }
    if (delta > 0 && upcomingQueueEntries().length) playNextQueuedAfter(currentQueueId());
  }

  function setPlayerExpanded(expanded) {
    if (!player || player.classList.contains("is-expanded") === expanded) return;
    const titleButton = player.querySelector("[data-player-open]");
    if (expanded) {
      playerExpandedTrigger = player.contains(document.activeElement) ? document.activeElement : titleButton || playerDetails;
    }
    player.classList.toggle("is-expanded", expanded);
    document.body.classList.toggle("has-expanded-player", expanded);
    document.querySelectorAll(".skip-link, .site-header, main, .footer, .app-bottom-nav").forEach((element) => {
      element.inert = expanded;
    });
    for (const trigger of [playerDetails, titleButton]) {
      if (!trigger) continue;
      trigger.setAttribute("aria-expanded", String(expanded));
      trigger.disabled = expanded;
    }
    if (expanded) {
      player.setAttribute("role", "dialog");
      player.setAttribute("aria-modal", "true");
      player.setAttribute("aria-label", t("full_player"));
      player.scrollTop = 0;
      playerMinimize?.focus({ preventScroll: true });
    } else {
      player.removeAttribute("role");
      player.removeAttribute("aria-modal");
      player.setAttribute("aria-label", t("audio_player"));
      if (!player.hidden && playerExpandedTrigger?.isConnected) playerExpandedTrigger.focus({ preventScroll: true });
      else document.querySelector("main")?.focus({ preventScroll: true });
      playerExpandedTrigger = null;
    }
  }

  function updatePlayerLinks(state) {
    updateVolumeControl();
    if (playerEpisodeLink) {
      playerEpisodeLink.href = state?.href || "#";
    }
    if (playerShowLink) {
      playerShowLink.textContent = state?.show || "";
      playerShowLink.href = state?.showSlug ? `${siteRootPath()}${state.showSlug}/` : "#";
      playerShowLink.hidden = !state?.showSlug;
    }
  }

  function setDrawerActiveState(drawer) {
    const libraryActive = Boolean(drawer?.matches("[data-library-drawer]"));
    const queueActive = Boolean(drawer?.matches("[data-queue-drawer]"));
    document.body.classList.toggle("app-drawer-open", libraryActive || queueActive);
    document.querySelectorAll("[data-library-open]").forEach((node) => {
      node.setAttribute("aria-pressed", String(libraryActive));
      node.setAttribute("aria-expanded", String(libraryActive));
    });
    document.querySelectorAll("[data-queue-open]").forEach((node) => {
      node.setAttribute("aria-pressed", String(queueActive));
      node.setAttribute("aria-expanded", String(queueActive));
    });
  }

  function openDrawer(drawer, trigger = null) {
    if (!drawer) return;
    lastDrawerTrigger = trigger || document.activeElement;
    setPlayerExpanded(false);
    document.querySelectorAll("[data-library-drawer], [data-queue-drawer]").forEach((node) => {
      node.hidden = node !== drawer;
    });
    drawer.hidden = false;
    setDrawerActiveState(drawer);
    drawer.querySelector("[data-drawer-close]")?.focus();
  }

  function closeDrawers({ restoreFocus = true } = {}) {
    document.querySelectorAll("[data-library-drawer], [data-queue-drawer]").forEach((node) => {
      node.hidden = true;
    });
    setDrawerActiveState(null);
    if (restoreFocus && lastDrawerTrigger?.isConnected) lastDrawerTrigger.focus();
    lastDrawerTrigger = null;
  }

  function handleAppBack({ navigate = true } = {}) {
    if (document.querySelector("[data-account-delete-dialog][open]")) {
      document.dispatchEvent(new CustomEvent("torahpod:cancelaccountdelete"));
      return true;
    }
    if (document.querySelector("[data-account-menu]:not([hidden])")) {
      document.dispatchEvent(new CustomEvent("torahpod:closeaccountmenu"));
      return true;
    }
    const menu = document.querySelector(".nav-overflow[data-menu-open=true]");
    if (menu) {
      menu.removeAttribute("data-menu-open");
      menu.querySelector("[data-nav-menu-toggle]")?.setAttribute("aria-expanded", "false");
      menu.querySelector("[data-nav-menu-toggle]")?.focus();
      return true;
    }
    const openDrawer = document.querySelector("[data-library-drawer]:not([hidden]), [data-queue-drawer]:not([hidden])");
    if (openDrawer) {
      closeDrawers();
      return true;
    }
    if (player?.classList.contains("is-expanded")) {
      setPlayerExpanded(false);
      return true;
    }
    const episodeMenu = document.activeElement?.closest(".episode-more[open]")
      || document.querySelector('.episode-more[open]:not([data-wide="true"])');
    if (episodeMenu && !wideEpisodeMenus.matches) {
      episodeMenu.open = false;
      episodeMenu.querySelector("summary")?.focus();
      return true;
    }
    if (navigate && history.length > 1) {
      history.back();
      return true;
    }
    if (navigate) {
      const home = new URL(siteRootPath(), location.href);
      if (!isSamePageUrl(home)) {
        void navigateTo(home.href, { push: false, replace: true });
        return true;
      }
    }
    return false;
  }

  window.TorahPodHandleBack = handleAppBack;

  function loadAudio(audio) {
    if (!audio.src && audio.dataset.audioSrc) {
      audio.src = audio.dataset.audioSrc;
      audio.preload = "none";
    }
    applyPlaybackRate(audio);
    applyPlaybackVolume(audio);
  }

  function audioForEpisode(article) {
    if (!article) return null;
    if (activeAudio && activeState?.id === article.dataset.episodeId) return activeAudio;
    let audio = article.querySelector("audio[data-audio-src]");
    if (audio) return audio;
    const state = episodeState(article);
    if (!state?.src) return null;
    audio = document.createElement("audio");
    audio.storageIdentity = state.storageIdentity;
    audio.hidden = true;
    audio.setAttribute("aria-hidden", "true");
    audio.preload = "none";
    audio.dataset.audioSrc = state.src;
    article.append(audio);
    return audio;
  }

  function savedProgress(article) {
    const state = episodeState(article);
    return state?.id ? safeGet(progressKey(state.id)) : null;
  }

  function updateEpisodeProgress(article) {
    const marker = article?.querySelector("[data-episode-progress]");
    const saved = savedProgress(article);
    if (!marker || !saved || saved.position < 10 || (saved.duration && saved.duration - saved.position < 20)) {
      if (marker) marker.hidden = true;
      return;
    }
    marker.textContent = `${t("saved_progress")}: ${formatTime(saved.position)}`;
    marker.hidden = false;
  }

  function updateAllEpisodeProgress() {
    document.querySelectorAll("[data-episode-id]").forEach(updateEpisodeProgress);
  }

  function updateVisibleEpisodeProgress() {
    document.querySelectorAll("[data-episode-id]").forEach((article) => {
      if (isVisibleEpisode(article)) updateEpisodeProgress(article);
    });
  }

  function saveCurrentProgress(audio, article) {
    const state = episodeState(article);
    if (!state?.id || !audio || !Number.isFinite(audio.currentTime)) return null;
    if (!audio.ended && !audio.currentTime && audio.readyState === 0) return savedProgress(article);
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : state.duration;
    const payload = {
      ...state,
      position: audio.currentTime,
      duration,
      updatedAt: Date.now(),
    };
    if (audio.ended) {
      payload.position = 0;
      payload.completed = true;
    }
    safeSet(progressKey(state.id), payload, audio.storageIdentity);
    if (!activeState || activeState.id === state.id) safeSet(lastKey, payload, audio.storageIdentity);
    updateEpisodeProgress(article);
    updateEpisodeActions(article);
    updateResume();
    if (audio.paused || audio.ended) window.TorahPodStorage?.forceProgress();
    return payload;
  }

  function saveCurrentStateProgress(audio, state) {
    if (!state?.id || !audio || !Number.isFinite(audio.currentTime)) return null;
    if (!audio.ended && !audio.currentTime && audio.readyState === 0) return safeGet(progressKey(state.id));
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : state.duration;
    const payload = {
      ...state,
      position: audio.currentTime,
      duration,
      updatedAt: Date.now(),
    };
    if (audio.ended) {
      payload.position = 0;
      payload.completed = true;
    }
    safeSet(progressKey(state.id), payload, audio.storageIdentity);
    if (!activeState || activeState.id === state.id) safeSet(lastKey, payload, audio.storageIdentity);
    updateResume();
    if (audio.paused || audio.ended) window.TorahPodStorage?.forceProgress();
    return payload;
  }

  function rememberCurrentEpisode(audio, article) {
    if (window.TorahPodStorage && audio?.storageIdentity !== window.TorahPodStorage.identity()) return null;
    const state = episodeState(article);
    if (!state?.id) return null;
    const saved = safeGet(progressKey(state.id));
    const duration = Number.isFinite(audio?.duration) && audio.duration > 0
      ? audio.duration
      : Number(article?.dataset.episodeDuration || saved?.duration || 0);
    const position = Number.isFinite(audio?.currentTime)
      ? audio.currentTime
      : Number(saved?.position || 0);
    const payload = {
      ...state,
      position,
      duration,
      completed: false,
      updatedAt: Date.now(),
    };
    safeSet(lastKey, payload);
    resumeDismissedId = "";
    resumeShownId = "";
    resumeVisibleForId = "";
    safeRemove("torahpod-resume-dismissed-id");
    safeRemove("torahpod-resume-dismissed-at");
    try {
      sessionStorage.removeItem("torahpod-resume-shown-id");
    } catch {
      // Ignore unavailable storage.
    }
    updateResume();
    return payload;
  }

  function dismissResumeFor(saved) {
    const id = saved?.id || resumeVisibleForId || resumeShownId;
    if (!id) {
      resumeVisibleForId = "";
      if (resume) resume.hidden = true;
      return;
    }
    resumeDismissedId = id;
    resumeDismissedAt = Number(saved?.updatedAt || Date.now());
    resumeVisibleForId = "";
    resumeShownId = id;
    safeSet("torahpod-resume-dismissed-id", resumeDismissedId);
    safeSet("torahpod-resume-dismissed-at", resumeDismissedAt);
    safeRemove(lastKey);
    try {
      sessionStorage.setItem("torahpod-resume-shown-id", resumeShownId);
    } catch {
      // Ignore unavailable storage.
    }
    if (resume) resume.hidden = true;
  }

  function updateMediaSession(audio, state) {
    if (!("mediaSession" in navigator) || !state) return;
    const artwork = state.artwork
      ? [{ src: state.artwork, sizes: "512x512", type: "image/png" }]
      : [];
    navigator.mediaSession.metadata = new MediaMetadata({
      title: state.title,
      artist: state.show || "Torah Pod",
      album: "Torah Pod",
      artwork,
    });
    navigator.mediaSession.playbackState = audio.paused ? "paused" : "playing";
    const handlers = {
      play: () => audio.play(),
      pause: () => audio.pause(),
      seekbackward: () => {
        audio.currentTime = Math.max(0, audio.currentTime - 15);
      },
      seekforward: () => {
        audio.currentTime = Math.min(audio.duration || audio.currentTime + 30, audio.currentTime + 30);
      },
      previoustrack: () => playAdjacentQueued(-1),
      nexttrack: () => playAdjacentQueued(1),
    };
    Object.entries(handlers).forEach(([name, handler]) => {
      try {
        navigator.mediaSession.setActionHandler(name, handler);
      } catch {
        // Some browsers expose Media Session partially.
      }
    });
    if (navigator.mediaSession.setPositionState && Number.isFinite(audio.duration) && audio.duration > 0) {
      try {
        navigator.mediaSession.setPositionState({
          duration: audio.duration,
          playbackRate: audio.playbackRate || 1,
          position: Math.min(audio.currentTime, audio.duration),
        });
      } catch {
        // Position state is best-effort.
      }
    }
  }

  function setPlayerState(audio, article) {
    if (playerClosed) return;
    if (audio === closingAudio) return;
    activeNativeState = null;
    activeNativePlaying = false;
    activeAudio = audio;
    activeEpisode = article;
    activeState = { ...episodeState(article), storageIdentity: audio.storageIdentity };
    if (!player || !activeState) return;
    document.body.classList.add("has-player");
    playerTitle.textContent = activeState.title;
    playerShow.textContent = activeState.show;
    updatePlayerLinks(activeState);
    if (playerArtwork) {
      playerArtwork.src = activeState.artwork || "";
      playerArtwork.hidden = !activeState.artwork;
    }
    if (playerDescription) {
      playerDescription.textContent = activeState.description || "";
      playerDescription.hidden = !activeState.description;
    }
    player.hidden = false;
    player.classList.remove("is-buffering");
    playerDetails?.setAttribute("aria-expanded", player.classList.contains("is-expanded") ? "true" : "false");
    setPlayerToggle(!audio.paused);
    if (playerSeek) playerSeek.disabled = false;
    if (playerVolume) playerVolume.disabled = false;
    applyPlaybackVolume(audio);
    applyPlaybackRate(audio);
    updatePlayerProgress();
    updateMediaSession(audio, activeState);
    updateQueueNavButtons();
    if (renderedActiveQueueId !== activeState.id) {
      renderedActiveQueueId = activeState.id;
      updateQueueUi();
    }
    updateResume();
  }

  function setPlayerStateForState(audio, state) {
    if (playerClosed) return;
    if (audio === closingAudio) return;
    activeNativeState = null;
    activeNativePlaying = false;
    activeAudio = audio;
    activeEpisode = null;
    activeState = state;
    if (!player || !activeState) return;
    document.body.classList.add("has-player");
    playerTitle.textContent = activeState.title;
    playerShow.textContent = activeState.show;
    updatePlayerLinks(activeState);
    if (playerArtwork) {
      playerArtwork.src = activeState.artwork || "";
      playerArtwork.hidden = !activeState.artwork;
    }
    if (playerDescription) {
      playerDescription.textContent = activeState.description || "";
      playerDescription.hidden = !activeState.description;
    }
    player.hidden = false;
    player.classList.remove("is-buffering");
    playerDetails?.setAttribute("aria-expanded", player.classList.contains("is-expanded") ? "true" : "false");
    setPlayerToggle(!audio.paused);
    if (playerSeek) playerSeek.disabled = false;
    if (playerVolume) playerVolume.disabled = false;
    applyPlaybackVolume(audio);
    applyPlaybackRate(audio);
    updatePlayerProgress();
    updateMediaSession(audio, activeState);
    updateQueueNavButtons();
    if (renderedActiveQueueId !== activeState.id) {
      renderedActiveQueueId = activeState.id;
      updateQueueUi();
    }
    updateResume();
  }

  function setNativePlayerState(state) {
    if (!player || !state?.src) return;
    activeNativeState = state;
    activeNativePlaying = false;
    activeAudio = null;
    activeEpisode = null;
    activeState = state;
    document.body.classList.add("has-player");
    playerTitle.textContent = state.title || "";
    playerShow.textContent = state.show || "";
    updatePlayerLinks(state);
    if (playerArtwork) {
      playerArtwork.src = state.artwork || "";
      playerArtwork.hidden = !state.artwork;
    }
    if (playerDescription) {
      playerDescription.textContent = state.description || "";
      playerDescription.hidden = !state.description;
    }
    player.hidden = false;
    player.classList.add("is-buffering");
    setPlayerToggle(false, true);
    updatePlayerTime(0, 0);
    updateMiniProgress(0, 0);
    if (playerSeek) {
      playerSeek.max = "1";
      playerSeek.value = "0";
      playerSeek.disabled = true;
    }
    if (playerVolume) playerVolume.disabled = true;
    updateQueueNavButtons();
    if (renderedActiveQueueId !== state.id) {
      renderedActiveQueueId = state.id;
      updateQueueUi();
    }
    updateResume();
  }

  function setPendingHtmlPlayerState(audio, state, article = null) {
    if (playerClosed || !player || !state?.src) return;
    activeNativeState = null;
    activeNativePlaying = false;
    activeAudio = audio;
    activeEpisode = article;
    activeState = state;
    document.body.classList.add("has-player");
    playerTitle.textContent = state.title || "";
    playerShow.textContent = state.show || "";
    updatePlayerLinks(state);
    if (playerArtwork) {
      playerArtwork.src = state.artwork || "";
      playerArtwork.hidden = !state.artwork;
    }
    if (playerDescription) {
      playerDescription.textContent = state.description || "";
      playerDescription.hidden = !state.description;
    }
    player.hidden = false;
    player.classList.add("is-buffering");
    playerDetails?.setAttribute("aria-expanded", player.classList.contains("is-expanded") ? "true" : "false");
    setPlayerToggle(false, true);
    updatePlayerTime(0, state.duration || 0);
    updateMiniProgress(0, state.duration || 0);
    if (playerSeek) {
      playerSeek.max = String(Math.max(1, Math.floor(state.duration || 1)));
      playerSeek.value = "0";
      playerSeek.disabled = true;
    }
    updateQueueNavButtons();
    if (renderedActiveQueueId !== state.id) {
      renderedActiveQueueId = state.id;
      updateQueueUi();
    }
    updateResume();
  }

  function saveNativeProgress(position, duration) {
    if (!activeNativeState?.id) return;
    const now = Date.now();
    if (activeNativeState.lastSavedAt && now - activeNativeState.lastSavedAt < 4000 && activeNativePlaying) return;
    activeNativeState.lastSavedAt = now;
    const payload = {
      ...activeNativeState,
      position,
      duration,
      completed: false,
      updatedAt: now,
    };
    if (duration && duration - position < 20) {
      payload.position = 0;
      payload.completed = true;
    }
    safeSet(progressKey(activeNativeState.id), payload, activeNativeState.storageIdentity);
    safeSet(lastKey, payload, activeNativeState.storageIdentity);
    updateResume();
    if (!activeNativePlaying || payload.completed) window.TorahPodStorage?.forceProgress();
  }

  function updateNativeProgress(payload = {}) {
    if (!activeNativeState || !player) return;
    const duration = Math.max(0, Number(payload.duration || activeNativeState.duration || 0));
    const position = Math.max(0, Number(payload.position || 0));
    activeNativeState.duration = duration || activeNativeState.duration || 0;
    activeNativePlaying = payload.playing === true;
    if (activeNativePlaying || position > 0 || duration > 0) clearNativeFallback();
    player.classList.toggle("is-buffering", !activeNativePlaying && position === 0 && duration === 0);
    setPlayerToggle(activeNativePlaying);
    updatePlayerTime(position, duration);
    updateMiniProgress(position, duration);
    if (playerSeek) {
      playerSeek.disabled = duration <= 0;
      playerSeek.max = String(Math.max(1, Math.floor(duration || 1)));
      if (!seeking) playerSeek.value = String(Math.floor(Math.min(position, duration || position)));
      playerSeek.setAttribute("aria-valuetext", `${formatTime(position)} / ${duration ? formatTime(duration) : "--"}`);
    }
    saveNativeProgress(position, duration);
  }

  window.TorahPodNativeProgress = updateNativeProgress;

  function clearNativeFallback() {
    if (!nativeFallbackTimer) return;
    clearTimeout(nativeFallbackTimer);
    nativeFallbackTimer = 0;
  }

  function scheduleNativeFallback(state, requestId) {
    clearNativeFallback();
    nativeFallbackTimer = window.setTimeout(() => {
      nativeFallbackTimer = 0;
      if (requestId !== nativePlaybackRequestId) return;
      if (!activeNativeState || activeNativeState.id !== state.id) return;
      try {
        nativeAudioBridge()?.stop();
      } catch {
        // Native stop is best-effort before falling back to HTML audio.
      }
      activeNativeState = null;
      activeNativePlaying = false;
      player?.classList.remove("is-buffering");
      playHtmlState(state);
    }, 3200);
  }

  function updatePlayerProgress() {
    if (!player || !activeAudio) return;
    const duration = Number.isFinite(activeAudio.duration) && activeAudio.duration > 0
      ? activeAudio.duration
      : Number(activeEpisode?.dataset.episodeDuration || activeState?.duration || 0);
    const position = activeAudio.currentTime || 0;
    updatePlayerTime(position, duration);
    updateMiniProgress(position, duration);
    if (playerSeek && !seeking) {
      playerSeek.disabled = duration <= 0;
      playerSeek.max = String(Math.max(1, Math.floor(duration || 1)));
      playerSeek.value = String(Math.floor(position));
      playerSeek.setAttribute("aria-valuetext", `${formatTime(position)} / ${formatTime(duration)}`);
    }
    if (activeState) updateMediaSession(activeAudio, activeState);
  }

  function rememberCurrentState(state) {
    if (window.TorahPodStorage && state?.storageIdentity !== window.TorahPodStorage.identity()) return null;
    if (!state?.id) return null;
    const saved = safeGet(progressKey(state.id));
    const payload = {
      ...state,
      position: Number(saved?.position || 0),
      duration: Number(state.duration || saved?.duration || 0),
      completed: false,
      updatedAt: Date.now(),
    };
    safeSet(lastKey, payload);
    resumeDismissedId = "";
    resumeShownId = "";
    resumeVisibleForId = "";
    safeRemove("torahpod-resume-dismissed-id");
    safeRemove("torahpod-resume-dismissed-at");
    try {
      sessionStorage.removeItem("torahpod-resume-shown-id");
    } catch {
      // Ignore unavailable storage.
    }
    updateResume();
    return payload;
  }

  function playNativeState(state) {
    state = { ...state, storageIdentity: window.TorahPodStorage?.identity() };
    const bridge = nativeAudioBridge();
    if (!bridge || !state?.src) return false;
    stopOtherAudio(null);
    state.position = playbackStartPosition(state);
    window.TorahPodStorage?.beginPlayback(state.id);
    recordPlaybackEvent("native-play-request", { id: state.id, title: state.title });
    const requestId = ++nativePlaybackRequestId;
    invalidatePlaybackAttempt();
    clearPlaybackStatus();
    closingAudio = null;
    playerClosed = false;
    includePlaybackEntry(state);
    rememberCurrentState(state);
    setNativePlayerState(state);
    try {
      bridge.play(JSON.stringify(state));
      scheduleNativeFallback(state, requestId);
      return true;
    } catch {
      clearNativeFallback();
      activeNativeState = null;
      activeNativePlaying = false;
      return false;
    }
  }

  function playNativeEpisode(article) {
    const state = episodeState(article);
    if (!state?.src) return false;
    return playNativeState(state);
  }

  function resetAudioListeners(audio) {
    audio.playbackListeners?.abort();
    audio.playbackListeners = new AbortController();
    return { signal: audio.playbackListeners.signal };
  }

  function playHtmlState(state, { decoderRetry = false, reuseAudio = null } = {}) {
    if (!state?.src) return false;
    state = { ...state, storageIdentity: window.TorahPodStorage?.identity() };
    stopOtherAudio(reuseAudio);
    const startPosition = playbackStartPosition(state);
    window.TorahPodStorage?.beginPlayback(state.id);
    recordPlaybackEvent("html-state-play-request", { id: state.id, title: state.title });
    clearNativeFallback();
    nativePlaybackRequestId += 1;
    if (activeNativeState) {
      try {
        nativeAudioBridge()?.stop();
      } catch {
        // Native stop is best-effort before falling back to HTML audio.
      }
      activeNativeState = null;
      activeNativePlaying = false;
    }
    closingAudio = null;
    playerClosed = false;
    // Browsers can grant autoplay permission to the individual media element.
    const audio = reuseAudio || document.createElement("audio");
    const listeners = resetAudioListeners(audio);
    delete audio.dataset.bound;
    delete audio.dataset.lastSavedAt;
    delete audio.dataset.progressRestored;
    audio.storageIdentity = state.storageIdentity;
    audio.addEventListener("loadedmetadata", () => {
      if (window.TorahPodStorage && audio.storageIdentity !== window.TorahPodStorage.identity()) return;
      if (startPosition > 0) audio.currentTime = Math.min(startPosition, Number.isFinite(audio.duration) ? audio.duration : startPosition);
    }, { ...listeners, once: true });
    audio.hidden = true;
    audio.setAttribute("aria-hidden", "true");
    audio.preload = "none";
    audio.dataset.audioSrc = state.src;
    audio.dataset.decodeRetried = String(decoderRetry);
    if (audio.parentElement !== audioDock) audioDock.append(audio);
    if (reuseAudio) audio.src = state.src;
    loadAudio(audio);
    rememberCurrentState(state);
    includePlaybackEntry(state);
    setPendingHtmlPlayerState(audio, state);
    recordPlaybackEvent("pending-player-shown", { id: state.id, title: state.title });
    const retry = () => playHtmlState(state);
    const attemptId = beginPlaybackAttempt(audio, state, null, retry);
    audio.addEventListener("playing", () => {
      if (!completePlaybackAttempt(audio)) return;
      recordPlaybackEvent("audio-play", { id: state.id, title: state.title });
      stopOtherAudio(audio);
      rememberCurrentState(state);
      setPlayerStateForState(audio, state);
      syncNativeNotification(audio, state, true, { force: true });
    }, listeners);
    audio.addEventListener("pause", () => {
      if (audio !== activeAudio || closingAudio === audio) return;
      recordPlaybackEvent("audio-pause", { id: state.id, title: state.title, position: audio.currentTime });
      saveCurrentStateProgress(audio, state);
      if (audio === activeAudio) {
        setPlayerStateForState(audio, state);
        if (closingAudio !== audio) syncNativeNotification(audio, state, false, { force: true });
      }
    }, listeners);
    audio.addEventListener("timeupdate", () => {
      if (audio !== activeAudio) return;
      setPlayerStateForState(audio, state);
      syncNativeNotification(audio, state, !audio.paused);
      if (!audio.dataset.lastSavedAt || Date.now() - Number(audio.dataset.lastSavedAt) > 4000) {
        audio.dataset.lastSavedAt = String(Date.now());
        saveCurrentStateProgress(audio, state);
      }
    }, listeners);
    audio.addEventListener("seeked", () => {
      saveCurrentStateProgress(audio, state);
      window.TorahPodStorage?.forceProgress();
    }, listeners);
    audio.addEventListener("ended", () => {
      if (!audio.ended || audio !== activeAudio || closingAudio === audio) return;
      recordPlaybackEvent("audio-ended", { id: state.id, title: state.title });
      saveCurrentStateProgress(audio, state);
      updateVisibleEpisodeActions();
      updateVisibleEpisodeProgress();
      setPlayerStateForState(audio, state);
      stopNativeNotification();
      playNextQueuedAfter(state.id || "", audio);
    }, listeners);
    audio.addEventListener("error", () => {
      // A queued error from a prior load may arrive after recovery.
      if (!audio.error) return;
      if (recoverDecodeError(audio, () => playHtmlState(state, { decoderRetry: true }))) return;
      failPlaybackAttempt(audio, state, null, retry, "media-error");
    }, listeners);
    audio.play().then(() => {
      if (!isCurrentPlaybackAttempt(audio, attemptId)) return;
      completePlaybackAttempt(audio);
      setPlayerStateForState(audio, state);
    }).catch(() => failPlaybackAttempt(audio, state, null, retry, "play-failed", attemptId));
    return true;
  }

  function dockActiveAudio() {
    if (activeAudio && activeAudio.parentElement !== audioDock) {
      audioDock.append(activeAudio);
    }
  }

  function stopOtherAudio(nextAudio) {
    document.querySelectorAll("audio").forEach((candidate) => {
      if (candidate === nextAudio || candidate.paused) return;
      if (candidate === activeAudio) closingAudio = candidate;
      candidate.pause();
    });
    if (activeAudio && activeAudio !== nextAudio) {
      closingAudio = activeAudio;
      activeAudio.pause();
      if (activeEpisode) {
        saveCurrentProgress(activeAudio, activeEpisode);
      } else if (activeState) {
        saveCurrentStateProgress(activeAudio, activeState);
      }
      if (activeAudio.parentElement === audioDock) activeAudio.remove();
    }
  }

  function restoreProgress(audio, article) {
    if (window.TorahPodStorage && audio.storageIdentity && audio.storageIdentity !== window.TorahPodStorage.identity()) return;
    if (audio.dataset.progressRestored === "true") return;
    const saved = savedProgress(article);
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : Number(article.dataset.episodeDuration || 0);
    if (saved && !saved.completed && saved.position > 0 && (!duration || saved.position < duration)) {
      try {
        audio.currentTime = saved.position;
      } catch {
        return;
      }
    }
    audio.dataset.progressRestored = "true";
  }

  function playbackStartPosition(state) {
    const saved = safeGet(progressKey(state.id));
    const position = Number(saved?.position || 0), duration = Number(state.duration || saved?.duration || 0);
    if (!Number.isFinite(position)) return 0;
    return saved?.completed || position <= 0 || (duration && position >= duration) ? 0 : Math.min(position, 86400);
  }

  function playEpisode(article) {
    const requestedState = episodeState(article);
    if (requestedState) recordPlaybackEvent("episode-play-tap", { id: requestedState.id, title: requestedState.title });
    if (playNativeEpisode(article)) return;
    const audio = audioForEpisode(article);
    if (!audio) return;
    stopOtherAudio(audio);
    closingAudio = null;
    playerClosed = false;
    if (activeNativeState) {
      try {
        nativeAudioBridge()?.stop();
      } catch {
        // Native stop is best-effort before falling back to HTML audio.
      }
      activeNativeState = null;
      activeNativePlaying = false;
    }
    if (audio.parentElement !== audioDock) audioDock.append(audio);
    if (audio.paused) {
      audio.storageIdentity = window.TorahPodStorage?.identity();
      window.TorahPodStorage?.beginPlayback(article.dataset.episodeId);
      delete audio.dataset.progressRestored;
    }
    bindEpisodeAudio(audio, article);
    if (audio.dataset.playbackFailed === "true") {
      delete audio.dataset.progressRestored;
      try { audio.load(); } catch { /* Retry can continue through play(). */ }
    }
    loadAudio(audio);
    restoreProgress(audio, article);
    rememberCurrentEpisode(audio, article);
    const state = { ...(requestedState || episodeState(article)), storageIdentity: audio.storageIdentity };
    includePlaybackEntry(state);
    setPendingHtmlPlayerState(audio, state, article);
    recordPlaybackEvent("pending-player-shown", { id: state.id, title: state.title });
    const retry = () => playEpisode(article);
    const attemptId = beginPlaybackAttempt(audio, state, article, retry);
    audio.play().then(() => {
      if (!isCurrentPlaybackAttempt(audio, attemptId)) return;
      completePlaybackAttempt(audio);
      setPlayerState(audio, article);
    }).catch(() => failPlaybackAttempt(audio, state, article, retry, "play-failed", attemptId));
  }

  function resumableEpisode() {
    if (window.TorahPodStorage?.ready() === false) return null;
    const saved = safeGet(lastKey);
    if (!saved?.id || saved.completed || Number(saved.position) <= 10) return null;
    if (saved.duration && saved.duration - saved.position <= 20) return null;
    if (episodeStateMap()[saved.id]?.played) return null;
    const recent = Number(saved.updatedAt) > Date.now() - 7 * 24 * 60 * 60 * 1000;
    return recent || isQueued(saved.id) ? saved : null;
  }

  function updateResume() {
    const saved = resumableEpisode();
    const valid = Boolean(saved);
    const dismissed = saved && resumeDismissedId === saved.id;
    const alreadyShown = saved && resumeShownId === saved.id && resumeVisibleForId !== saved.id;
    const playerActive = Boolean(activeState) || (player && !player.hidden);
    const homeResume = document.querySelector("[data-home-resume]");
    if (homeResume) {
      const showHomeResume = Boolean(valid && !dismissed && !playerActive);
      homeResume.hidden = !showHomeResume;
      if (showHomeResume) {
        const title = homeResume.querySelector("[data-home-resume-title]");
        const show = homeResume.querySelector("[data-home-resume-show]");
        const artwork = homeResume.querySelector("[data-home-resume-artwork]");
        if (artwork) { artwork.src = saved.artwork || ""; artwork.hidden = !saved.artwork; }
        if (title) title.textContent = saved.title || "";
        if (show) show.textContent = `${saved.show || ""} · ${formatTime(saved.position)}`;
      }
    }
    if (!resume) return;
    if (homeResume) {
      resume.hidden = true;
      return;
    }
    if (!valid || dismissed || alreadyShown || playerActive) {
      resumeVisibleForId = "";
      resume.hidden = true;
      return;
    }
    resumeTitle.textContent = saved.title || "";
    resumeShow.textContent = `${saved.show || ""} · ${formatTime(saved.position)}`;
    resumeVisibleForId = saved.id;
    resumeShownId = saved.id;
    try {
      sessionStorage.setItem("torahpod-resume-shown-id", resumeShownId);
    } catch {
      // Ignore unavailable storage.
    }
    resume.hidden = false;
  }

  function resumeLast() {
    const saved = resumableEpisode();
    if (!saved?.id) return;
    if (saved.src) {
      if (!toggleCurrentEpisode(saved.id)) playQueuedEntry(saved);
      return;
    }
    const article = Array.from(document.querySelectorAll("[data-episode-id]"))
      .find((candidate) => candidate.dataset.episodeId === saved.id);
    if (article) {
      article.scrollIntoView({ behavior: "smooth", block: "center" });
      playEpisode(article);
    } else if (saved.href) {
      navigateTo(saved.href).then(() => {
        const nextArticle = Array.from(document.querySelectorAll("[data-episode-id]"))
          .find((candidate) => candidate.dataset.episodeId === saved.id);
        if (nextArticle) playEpisode(nextArticle);
      });
    }
  }

  function setupEpisodes() {
    updateEpisodeMenus();
    ensureEpisodeShareButtons();
    highlightSharedEpisode();
    document.querySelectorAll("[data-episode-id]").forEach((article) => {
      if (!isVisibleEpisode(article)) return;
      updateEpisodeProgress(article);
      updateEpisodeActions(article);
    });
  }

  function bindEpisodeAudio(audio, article) {
    if (!audio || audio.dataset.bound === "true") return;
    const listeners = resetAudioListeners(audio);
    audio.dataset.bound = "true";
    audio.addEventListener("loadedmetadata", () => restoreProgress(audio, article), listeners);
    audio.addEventListener("playing", () => {
      if (!completePlaybackAttempt(audio)) return;
      const state = episodeState(article);
      recordPlaybackEvent("audio-play", { id: state?.id, title: state?.title });
      closingAudio = null;
      playerClosed = false;
      stopOtherAudio(audio);
      restoreProgress(audio, article);
      rememberCurrentEpisode(audio, article);
      setPlayerState(audio, article);
      syncNativeNotification(audio, episodeState(article), true, { force: true });
    }, listeners);
    audio.addEventListener("error", () => {
      // A queued error from a prior load may arrive after recovery.
      if (!audio.error) return;
      if (recoverDecodeError(audio, () => playEpisode(article))) return;
      const state = episodeState(article);
      failPlaybackAttempt(
        audio,
        state,
        article,
        () => playEpisode(article),
        "media-error"
      );
    }, listeners);
    audio.addEventListener("pause", () => {
      const state = episodeState(article);
      recordPlaybackEvent("audio-pause", { id: state?.id, title: state?.title, position: audio.currentTime });
      if (audio !== activeAudio || closingAudio === audio) return;
      saveCurrentProgress(audio, article);
      if (audio === activeAudio) {
        setPlayerState(audio, article);
        syncNativeNotification(audio, episodeState(article), false, { force: true });
      }
    }, listeners);
    audio.addEventListener("timeupdate", () => {
      if (playerClosed) return;
      if (closingAudio === audio) return;
      if (audio !== activeAudio) return;
      setPlayerState(audio, article);
      syncNativeNotification(audio, episodeState(article), !audio.paused);
      if (!audio.dataset.lastSavedAt || Date.now() - Number(audio.dataset.lastSavedAt) > 4000) {
        audio.dataset.lastSavedAt = String(Date.now());
        saveCurrentProgress(audio, article);
      }
    }, listeners);
    audio.addEventListener("seeked", () => {
      saveCurrentProgress(audio, article);
      window.TorahPodStorage?.forceProgress();
    }, listeners);
    audio.addEventListener("ended", () => {
      if (!audio.ended || audio !== activeAudio || playerClosed || closingAudio === audio) return;
      const state = episodeState(article);
      recordPlaybackEvent("audio-ended", { id: state?.id, title: state?.title });
      saveCurrentProgress(audio, article);
      // Account completion is saved with progress in one revision-aware record.
      // A second state write could undo a cloud resume choice made in another tab.
      if (!window.TorahPodStorage || audio.storageIdentity === 'guest') setPlayed(article, true, audio.storageIdentity);
      updatePlayerProgress();
      stopNativeNotification();
      playNextQueuedAfter(article.dataset.episodeId || "", audio);
    }, listeners);
  }

  function scrollPlayerTitle(event) {
    const node = event.currentTarget;
    if (node.scrollHeight <= node.clientHeight) return;
    const line = parseFloat(getComputedStyle(node).lineHeight) || 32;
    const delta = {
      ArrowDown: line, ArrowUp: -line,
      PageDown: node.clientHeight, PageUp: -node.clientHeight,
      Home: -node.scrollTop, End: node.scrollHeight,
    }[event.key];
    if (!Number.isFinite(delta)) return;
    event.preventDefault();
    node.scrollTop = Math.max(0, Math.min(node.scrollHeight - node.clientHeight, node.scrollTop + delta));
  }

  function setupPlayerControls() {
    if (player && !playerMiniClose) {
      playerMiniClose = document.createElement("button");
      playerMiniClose.className = "player-mini-close";
      playerMiniClose.type = "button";
      playerMiniClose.dataset.playerMiniClose = "";
      playerMiniClose.dataset.i18nAria = "player_close";
      playerMiniClose.setAttribute("aria-label", t("player_close"));
      playerMiniClose.innerHTML = playerIcon("close");
      player.appendChild(playerMiniClose);
    }
    document.querySelector("[data-player-open]")?.addEventListener("keydown", scrollPlayerTitle);
    if (player && !playerVolume) {
      playerVolume = document.createElement("input");
      playerVolume.className = "player-volume";
      playerVolume.type = "range";
      playerVolume.min = "0";
      playerVolume.max = "1";
      playerVolume.step = "0.05";
      playerVolume.value = String(playbackVolume());
      playerVolume.setAttribute("aria-label", t("volume"));
      updateVolumeControl();
      playerVolume.addEventListener("input", () => {
        const volume = Math.min(1, Math.max(0, Number(playerVolume.value || 1)));
        setPlaybackVolume(volume);
      });
      const setting = document.createElement("label");
      setting.className = "player-volume-setting";
      const label = document.createElement("span");
      label.dataset.i18n = "volume";
      label.textContent = t("volume");
      setting.append(label, playerVolume);
      (player.querySelector(".player-secondary-controls") || player).appendChild(setting);
      updateVolumeControl();
    }
    const closePlayer = () => {
      const audio = activeAudio;
      const article = activeEpisode;
      const state = activeState;
      const nativeState = activeNativeState;
      if (player) player.hidden = true;
      setPlayerExpanded(false);
      if (player?.contains(document.activeElement)) document.querySelector("main")?.focus({ preventScroll: true });
      invalidatePlaybackAttempt();
      clearPlaybackStatus();
      playerClosed = true;
      activeAudio = null;
      activeState = null;
      activeEpisode = null;
      activeNativeState = null;
      activeNativePlaying = false;
      renderedActiveQueueId = "";
      document.body.classList.remove("has-player");
      updateQueueUi();
      updateQueueNavButtons();
      if (audio) {
        closingAudio = audio;
        audio.pause();
        if (article) saveCurrentProgress(audio, article);
        else if (state) saveCurrentStateProgress(audio, state);
        if (audio.parentElement === audioDock) audio.remove();
        stopNativeNotification();
      }
      if (nativeState) {
        try {
          nativeAudioBridge()?.stop();
        } catch {
          // Native stop is best-effort.
        }
      }
      player?.classList.remove("is-buffering");
      updateResume();
    };

    const closeResume = () => {
      if (resume) resume.hidden = true;
      const saved = safeGet(lastKey);
      dismissResumeFor(saved);
    };

    const bindClosePress = (button, handler) => {
      if (!button) return;
      let lastPressAt = 0;
      const run = (event) => {
        const now = Date.now();
        event.preventDefault();
        event.stopPropagation();
        if (now - lastPressAt < 700) return;
        lastPressAt = now;
        handler();
      };
      ["touchstart", "pointerdown", "mousedown", "click"].forEach((type) => {
        button.addEventListener(type, run, { capture: true, passive: false });
      });
    };

    playerToggle?.addEventListener("click", () => {
      if (!activeState || toggleCurrentEpisode(activeState.id)) return;
      playQueuedEntry(activeState);
    });
    playerPrev?.addEventListener("click", () => playAdjacentQueued(-1));
    playerNext?.addEventListener("click", () => playAdjacentQueued(1));
    playerSpeed?.addEventListener("click", cyclePlaybackRate);
    playerMute?.addEventListener("click", () => {
      const volume = playbackVolume();
      if (volume > 0) { safeSet("torahpod:last-audible-volume", volume); setPlaybackVolume(0); }
      else setPlaybackVolume(window.TorahPodListening.storedVolume(safeGet("torahpod:last-audible-volume")) || 1);
    });
    playerMinimize?.addEventListener("click", () => setPlayerExpanded(false));
    document.querySelectorAll("[data-player-skip]").forEach((button) => {
      button.addEventListener("click", () => {
        const delta = Number(button.dataset.playerSkip || 0);
        if (activeNativeState) {
          nativeSeekBy(delta);
          return;
        }
        if (!activeAudio) return;
        activeAudio.currentTime = Math.max(0, Math.min(activeAudio.duration || activeAudio.currentTime + delta, activeAudio.currentTime + delta));
      });
    });
    playerSeek?.addEventListener("input", () => {
      seeking = true;
      if (activeNativeState) {
        nativeSeekTo(Number(playerSeek.value || 0));
        seeking = false;
        return;
      }
      if (activeAudio) activeAudio.currentTime = Number(playerSeek.value || 0);
      seeking = false;
    });
    bindClosePress(playerClose, closePlayer);
    playerMiniClose?.addEventListener("click", closePlayer);
    playerDetails?.addEventListener("click", () => {
      if (!player) return;
      if (player.classList.contains("is-expanded")) return;
      setPlayerExpanded(true);
    });
    document.querySelector("[data-player-open]")?.addEventListener("click", () => setPlayerExpanded(true));
    player?.addEventListener("click", (event) => {
      if (!player.classList.contains("is-expanded") && !event.target.closest("button, a, input, select")) setPlayerExpanded(true);
    });
    let playerTouchStart = null;
    player?.addEventListener("touchstart", (event) => {
      const expanded = player.classList.contains("is-expanded");
      const canSwipe = expanded ? event.target.closest(".player-topbar") : !event.target.closest("input, [data-player-toggle], [data-player-skip], [data-player-mute], [data-player-mini-close]");
      const title = event.target.closest("[data-player-open]");
      playerTouchStart = canSwipe && event.touches.length === 1 ? {
        touch: event.touches[0],
        expanded,
        scrollableTitle: Boolean(title && title.scrollHeight > title.clientHeight + 1),
      } : null;
    }, { passive: true });
    player?.addEventListener("touchend", (event) => {
      const start = playerTouchStart;
      playerTouchStart = null;
      if (!start || event.changedTouches.length !== 1) return;
      const end = event.changedTouches[0];
      const deltaX = end.clientX - start.touch.clientX;
      const deltaY = end.clientY - start.touch.clientY;
      const vertical = Math.abs(deltaY) > Math.abs(deltaX);
      if (!start.expanded && !vertical && Math.abs(deltaX) > 65) {
        event.preventDefault();
        closePlayer();
      } else if (vertical && !start.scrollableTitle && !start.expanded && deltaY > 65) {
        event.preventDefault();
        closePlayer();
      } else if (vertical && !start.scrollableTitle && !start.expanded && deltaY < -60) {
        event.preventDefault();
        setPlayerExpanded(true);
      } else if (vertical && start.expanded && deltaY > 80) {
        event.preventDefault();
        setPlayerExpanded(false);
      }
    }, { passive: false });
    player?.addEventListener("touchcancel", () => { playerTouchStart = null; }, { passive: true });
    resumeButton?.addEventListener("click", resumeLast);
    bindClosePress(resumeClose, closeResume);
  }

  function setupLists() {
    listBindingsAbortController?.abort();
    listBindingsAbortController = new AbortController();
    const listBindingSignal = listBindingsAbortController.signal;
    document.querySelector("[data-global-search]")?.addEventListener("input", () => renderSubscriptions());
    document.querySelectorAll("[data-list]").forEach((list) => {
      const pageSize = Number(list.dataset.pageSize || "24");
      let visibleLimit = pageSize;
      const controls = document.querySelector(`[data-list-controls="${list.id}"]`);
      const search = document.querySelector(`[data-search-target="${list.id}"]`) || document.querySelector("[data-global-search]");
      const filterToggle = document.querySelector(`[data-filter-toggle="${list.id}"]`);
      const libraryToggle = document.querySelector(`[data-library-filter-toggle="${list.id}"]`);
      const more = document.querySelector(`[data-load-more="${list.id}"]`);
      const items = Array.from(list.querySelectorAll("[data-list-item]"));
      const resultStatus = document.createElement("p");
      resultStatus.className = "list-result-status";
      resultStatus.setAttribute("role", "status");
      resultStatus.setAttribute("aria-live", "polite");
      controls?.appendChild(resultStatus);
      const emptyState = document.createElement("p");
      emptyState.className = "list-empty-state";
      emptyState.setAttribute("role", "status");
      emptyState.hidden = true;
      list.appendChild(emptyState);
      if (!items.length) {
        controls?.setAttribute("hidden", "");
        if (more) more.hidden = true;
        return;
      }
      function matches(item) {
        const term = normalizeSearchText(search?.value);
        const hostedOnly = filterToggle?.getAttribute("aria-pressed") === "true";
        const libraryOnly = libraryToggle?.getAttribute("aria-pressed") === "true";
        const itemFilter = item.dataset.filterValue || "";
        const showSlug = item.dataset.showSlug || item.dataset.episodeShowSlug || "";
        const matchesTerm = !term || normalizeSearchText(item.dataset.searchItem).includes(term);
        const matchesFilter = !hostedOnly || itemFilter === "hosted_by_torahpod" || itemFilter === "mixed_sources";
        const matchesLibrary = !libraryOnly || isFollowing(showSlug);
        return matchesTerm && matchesFilter && matchesLibrary;
      }
      function render() {
        const matched = items.filter(matches);
        items.forEach((item) => {
          item.hidden = true;
        });
        matched.slice(0, visibleLimit).forEach((item) => {
          item.hidden = false;
          if (item.matches("[data-episode-id]")) {
            updateEpisodeProgress(item);
            updateEpisodeActions(item);
          }
        });
        if (more) more.hidden = matched.length <= visibleLimit;
        emptyState.hidden = matched.length > 0;
        emptyState.textContent = t("no_search_results");
        if (html.lang === "he") {
          resultStatus.textContent = matched.length === items.length
            ? `${matched.length} פריטים`
            : `${matched.length} תוצאות`;
        } else {
          resultStatus.textContent = matched.length === items.length
            ? `${matched.length} items`
            : `${matched.length} matching items`;
        }
      }
      search?.addEventListener("input", () => {
        visibleLimit = pageSize;
        render();
      });
      filterToggle?.addEventListener("click", () => {
        const nextPressed = filterToggle.getAttribute("aria-pressed") !== "true";
        filterToggle.setAttribute("aria-pressed", String(nextPressed));
        visibleLimit = pageSize;
        render();
      });
      libraryToggle?.addEventListener("click", () => {
        const nextPressed = libraryToggle.getAttribute("aria-pressed") !== "true";
        libraryToggle.setAttribute("aria-pressed", String(nextPressed));
        visibleLimit = pageSize;
        render();
      });
      document.addEventListener("torahpod:librarychange", () => {
        visibleLimit = pageSize;
        render();
      }, { signal: listBindingSignal });
      document.addEventListener("torahpod:languagechange", render, { signal: listBindingSignal });
      more?.addEventListener("click", () => {
        visibleLimit += pageSize;
        render();
      });
      render();
    });
  }

  function searchScore(query, title, show, author) {
    const tokens = query.split(" ").filter(Boolean);
    return preparedSearchScore(query, tokens, prepareSearchText(title, show, author));
  }

  function prepareSearchText(title, show, author) {
    const normalizedTitle = normalizeSearchText(title);
    const normalizedShow = normalizeSearchText(show);
    const normalizedAuthor = normalizeSearchText(author);
    return { title: normalizedTitle, show: normalizedShow, author: normalizedAuthor,
      all: `${normalizedTitle} ${normalizedShow} ${normalizedAuthor}` };
  }

  function preparedSearchScore(query, tokens, text) {
    if (!tokens.every((token) => text.all.includes(token))) return 0;
    if (text.title === query) return 500;
    if (text.title.startsWith(query)) return 400;
    if (tokens.every((token) => text.title.includes(token))) return 300;
    if (text.show.includes(query)) return 200;
    if (text.author.includes(query)) return 150;
    return 100;
  }

  function rankPreparedEpisodes(query, episodes) {
    const tokens = query.split(" ").filter(Boolean);
    const matches = [];
    for (const { item, text } of episodes) {
      const score = preparedSearchScore(query, tokens, text);
      if (score > 0) matches.push({ item, score });
    }
    matches.sort((left, right) => right.score - left.score || String(right.item.published).localeCompare(String(left.item.published)));
    return matches.map(({ item }) => item);
  }

  function loadSearchIndex() {
    if (searchIndexPromise) return searchIndexPromise;
    const url = new URL(`${basePath}search-index.json`, location.href);
    searchIndexPromise = fetch(url.href)
      .then((response) => {
        if (!response.ok) throw new Error(`Search index failed: ${response.status}`);
        return response.json();
      })
      .then((payload) => {
        if (payload?.schema_version !== 1 || !Array.isArray(payload.episodes)) throw new Error("Invalid search index");
        return payload.episodes;
      })
      .catch((error) => {
        searchIndexPromise = null;
        throw error;
      });
    return searchIndexPromise;
  }

  function searchEpisodeMarkup(item, show) {
    const pageUrl = new URL(item.page_url, basePath).href;
    const showUrl = new URL(`${basePath}${item.show_slug}/`, location.href).href;
    const artwork = show?.dataset.showArtwork ? new URL(show.dataset.showArtwork, location.href).href : new URL(`${basePath}${item.show_slug}/assets/podcast-cover.png`).href;
    const stateId = escapeHtml(item.id || "");
    const publication = /^\d{8}$/.test(String(item.published || "")) ? `${item.published.slice(0, 4)}-${item.published.slice(4, 6)}-${item.published.slice(6, 8)}` : "";
    const date = publication ? new Intl.DateTimeFormat(html.lang, { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${publication}T12:00:00`)) : "";
    return `
      <article id="list-${stateId.replace(/[^a-zA-Z0-9_-]/g, "-")}" class="episode search-episode" data-episode-id="${stateId}" data-episode-title="${escapeHtml(item.title || "")}" data-episode-show="${escapeHtml(show?.dataset.showTitle || "")}" data-episode-show-slug="${escapeHtml(item.show_slug || "")}" data-episode-artwork="${escapeHtml(artwork)}" data-episode-duration="${Number(item.duration || 0)}" data-episode-src="${escapeHtml(item.audio_url || "")}" data-episode-href="${escapeHtml(pageUrl)}" data-episode-description="" data-search-item="${escapeHtml(item.title || "")}">
        <img class="episode-artwork" src="${escapeHtml(artwork.replace(/\/podcast-cover\.png$/, '/podcast-cover.webp'))}" alt="" loading="lazy" width="384" height="384">
        <div class="episode-head"><div><h3><a href="${escapeHtml(pageUrl)}">${escapeHtml(item.title || "")}</a></h3><p class="muted episode-show-link"><a href="${escapeHtml(showUrl)}">${escapeHtml(show?.dataset.showTitle || "")}</a></p></div><p class="episode-meta">${escapeHtml(date)}${item.duration ? ` · ${formatTime(item.duration)}` : ""}</p></div>
        <audio preload="none" data-audio-src="${escapeHtml(item.audio_url || "")}" hidden aria-hidden="true"></audio>
        <p class="episode-progress" data-episode-progress hidden></p>
        <div class="episode-actions"><button class="button episode-play" type="button" data-episode-play data-i18n="listen">${t("listen")}</button><button class="button secondary episode-queue" type="button" data-queue-add data-i18n="add_to_queue">${t("add_to_queue")}</button><details class="episode-more"><summary aria-label="${escapeHtml(t("nav_menu"))}"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg></summary><div class="episode-more-menu"><button class="button secondary" type="button" data-save-episode>${t("save_episode")}</button><button class="button secondary" type="button" data-queue-next>${t("play_next")}</button><button class="button secondary" type="button" data-share-episode>${t("share")}</button><button class="button secondary" type="button" data-toggle-played>${t("mark_played")}</button></div></details></div>
      </article>`;
  }

  // These functions are assembled inside the player closure by the Python build.
  let latestPromise = null;
  let latestMetadata = null;
  let homeGeneration = 0;
  let homeLimit = 20;
  const homeExtraEpisodes = new Map();
  const homePages = new Map();
  const episodeListRenders = new WeakMap();

  async function episodeMetadata(path) {
    const response = await fetch(new URL(`metadata/v1/${path}`, basePath));
    if (!response.ok) throw new Error("Episode metadata unavailable");
    const payload = await response.json();
    if (payload?.schema_version !== 1) throw new Error("Unsupported episode metadata");
    return payload;
  }

  function loadLatestMetadata() {
    if (!latestPromise) latestPromise = episodeMetadata("latest.json").then((payload) => {
      if (!Array.isArray(payload.shows)) throw new Error("Invalid latest episodes");
      latestMetadata = payload;
      return payload;
    }).catch((error) => { latestPromise = null; throw error; });
    return latestPromise;
  }

  function showForMetadata(show) {
    return { dataset: { showTitle: show.title, showAuthor: show.author,
      showArtwork: new URL(`${show.slug}/assets/podcast-cover.png`, basePath).href } };
  }

  function replaceEpisodeList(list, markup) {
    const previous = episodeListRenders.get(list);
    const rows = Array.from(list.children);
    // Sync and progress updates must preserve unchanged rows, focus and menus.
    if (!previous || previous.markup !== markup || rows.length !== previous.rows.length
        || rows.some((row, index) => row !== previous.rows[index])) {
      if (activeAudio && list.contains(activeAudio)) dockActiveAudio();
      list.innerHTML = markup;
      episodeListRenders.set(list, { markup, rows: Array.from(list.children) });
      setupEpisodes();
    }
    updateVisibleEpisodeActions();
    updateVisibleEpisodeProgress();
  }

  function renderHomeSuggestions() {
    const grid = document.querySelector("[data-home-suggestions]");
    if (!grid) return;
    let count = 0;
    grid.querySelectorAll("[data-show-card]").forEach((card) => {
      const match = preferences.matches(card.dataset.showLanguage);
      card.hidden = !match || count >= 3;
      if (match) count++;
    });
    updateFollowButtons();
  }

  function resetDiscovery() {
    ++homeGeneration;
    homeLimit = 20;
    homeExtraEpisodes.clear();
    homePages.clear();
    renderHomeSuggestions();
    void renderHomeEpisodes();
  }
  document.addEventListener("torahpod:discoverychange", resetDiscovery);
  document.addEventListener("torahpod:languagechange", resetDiscovery);

  async function renderHomeEpisodes() {
    const list = document.querySelector("[data-home-recent-list]");
    if (!list) return;
    const generation = ++homeGeneration;
    const status = document.querySelector("[data-home-recent-status]");
    try {
      const payload = await loadLatestMetadata();
      if (generation !== homeGeneration || !list.isConnected) return;
      const followed = followedShows().map((show) => show.slug);
      const selection = followed.length ? followed : null;
      const selectedShows = payload.shows.filter((show) => selection ? selection.includes(show.slug) : preferences.matches(show.language));
      const episodes = selectedShows.flatMap((show) => [...show.latest, ...(homeExtraEpisodes.get(show.slug) || [])]);
      const recent = window.TorahPodListening.recentEpisodes(episodes, selection, homeLimit);
      const map = new Map(selectedShows.map((show) => [show.slug, showForMetadata(show)]));
      replaceEpisodeList(list, recent.map((episode) => searchEpisodeMarkup(episode, map.get(episode.show_slug))).join(""));
      const title = document.querySelector("[data-home-recent-title]");
      if (title) { title.dataset.i18n = followed.length ? "new_from_subscriptions" : "recent_catalog"; title.textContent = t(title.dataset.i18n); }
      if (status) status.textContent = recent.length ? "" : t("no_search_results");
      const more = document.querySelector("[data-home-more]");
      if (more) more.hidden = selectedShows.reduce((sum, show) => sum + show.total, 0) <= recent.length;
    } catch {
      // Existing server-rendered playable episodes remain visible on failure.
      if (list.isConnected && generation === homeGeneration && status) status.textContent = t("episodes_failed");
    }
  }

  async function moreHomeEpisodes(button) {
    const list = document.querySelector("[data-home-recent-list]");
    const status = document.querySelector("[data-home-recent-status]");
    const generation = homeGeneration;
    button.disabled = true;
    try {
      const payload = await loadLatestMetadata();
      const followed = followedShows().map((show) => show.slug);
      const selected = payload.shows.filter((show) => followed.length ? followed.includes(show.slug) : preferences.matches(show.language));
      // Fetch each selected show's next page before merging and applying a limit.
      const pages = await Promise.all(selected.map(async (show) => {
        const page = homePages.get(show.slug) || 2;
        if (page > show.pages) return null;
        const result = await episodeMetadata(`shows/${encodeURIComponent(show.slug)}/${page}.json`);
        if (result.show_slug !== show.slug || !Array.isArray(result.episodes)) throw new Error("Invalid episode page");
        return { slug: show.slug, page, episodes: result.episodes };
      }));
      // Commit pages together so a failed show cannot advance the other cursors.
      if (!list?.isConnected || generation !== homeGeneration) return;
      pages.filter(Boolean).forEach(({ slug, page, episodes }) => {
        homeExtraEpisodes.set(slug, [...(homeExtraEpisodes.get(slug) || []), ...episodes]);
        homePages.set(slug, page + 1);
      });
      homeLimit += 20;
      await renderHomeEpisodes();
    } catch { if (status?.isConnected && generation === homeGeneration) status.textContent = t("episodes_failed"); }
    finally { button.disabled = false; }
  }

  function toggleSavedEpisode(article) {
    const state = episodeState(article);
    if (!state?.id) return;
    const items = safeArray(savedKey);
    const exists = items.some((item) => item.id === state.id);
    safeSet(savedKey, exists ? items.filter((item) => item.id !== state.id) : [...items, { ...state, savedAt: Date.now() }]);
    updateVisibleEpisodeActions();
    renderListeningLibrary();
  }

  function listeningHistory() {
    const entries = (window.TorahPodStorage?.listProgress() || [])
      .filter((entry) => entry?.id && entry?.src && entry.position > 0);
    return entries.sort((left, right) => Number(right.updatedAt || 0) - Number(left.updatedAt || 0));
  }

  function renderListeningLibrary() {
    const list = document.querySelector("[data-library-episode-list]");
    if (!list) return;
    const tab = document.querySelector("[data-library-tab][aria-pressed=true]")?.dataset.libraryTab || "followed";
    const section = document.querySelector("[data-library-episodes]");
    const followedSection = document.querySelector("[data-subscriptions-page]");
    if (section) section.hidden = tab === "followed";
    if (followedSection) followedSection.hidden = tab !== "followed";
    if (tab === "followed") return;
    const items = tab === "saved" ? safeArray(savedKey).slice().reverse() : listeningHistory();
    replaceEpisodeList(list, items.map((state) => searchEpisodeMarkup({ id: state.id, title: state.title,
      show_slug: state.showSlug || "", page_url: state.href, audio_url: state.src, duration: state.duration || 0, published: "" },
    { dataset: { showTitle: state.show, showArtwork: state.artwork } })).join(""));
    document.querySelector("[data-library-episodes-empty]")?.toggleAttribute("hidden", items.length > 0);
  }

  function refreshListeningHistory() {
    if (document.querySelector('[data-library-tab="history"][aria-pressed=true]')) renderListeningLibrary();
  }

  function setupListeningPages() {
    setupExplorePage();
    renderHomeSuggestions();
    const homeMore = document.querySelector("[data-home-more]");
    if (homeMore && !homeMore.dataset.bound) {
      homeMore.dataset.bound = "true";
      homeMore.addEventListener("click", () => { void moreHomeEpisodes(homeMore); });
    }
    document.querySelectorAll("[data-library-tab]").forEach((button) => {
      if (button.dataset.bound) return;
      button.dataset.bound = "true";
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-library-tab]").forEach((tab) => tab.setAttribute("aria-pressed", String(tab === button)));
        renderListeningLibrary();
      });
    });
    const latest = document.querySelector("[data-play-latest]");
    if (latest && !latest.dataset.bound) {
      latest.dataset.bound = "true";
      latest.addEventListener("click", () => {
        const article = Array.from(document.querySelectorAll("[data-episode-id]")).find((row) => row.dataset.episodeId === latest.dataset.playLatest);
        if (article) playEpisode(article);
      });
    }
    const list = document.querySelector("[data-paginated-show]");
    if (!list || list.dataset.bound) return;
    list.dataset.bound = "true";
    const slug = list.dataset.paginatedShow;
    const more = document.querySelector("[data-show-more]");
    const status = document.querySelector("[data-show-load-status]");
    const input = document.querySelector("[data-show-search]");
    let searchGeneration = 0;
    const show = document.querySelector("[data-show-page]");
    const originalNextPage = list.dataset.nextPage;
    const original = Array.from(list.children).map((node) => node.outerHTML).join("");
    const appendPage = async () => {
      if (!list.dataset.nextPage || list.dataset.nextPage === "0") return;
      const generation = searchGeneration;
      more.disabled = true;
      if (status) status.textContent = t("loading_episodes");
      try {
        const payload = await episodeMetadata(`shows/${encodeURIComponent(slug)}/${list.dataset.nextPage}.json`);
        if (!Array.isArray(payload.episodes) || payload.show_slug !== slug) throw new Error("Invalid episode page");
        if (!list.isConnected || generation !== searchGeneration) return;
        list.insertAdjacentHTML("beforeend", payload.episodes.map((item) => searchEpisodeMarkup(item, show)).join(""));
        list.dataset.nextPage = String(payload.next_page || 0);
        more.hidden = !payload.next_page;
        setupEpisodes(); updateVisibleEpisodeActions(); updateVisibleEpisodeProgress();
        if (status) status.textContent = "";
      } catch { if (status?.isConnected && generation === searchGeneration) status.textContent = t("episodes_failed"); }
      finally { more.disabled = false; }
    };
    more?.addEventListener("click", () => { void appendPage(); });
    input?.addEventListener("input", async () => {
      const generation = ++searchGeneration;
      const query = normalizeSearchText(input.value);
      more.hidden = Boolean(query) || list.dataset.nextPage === "0";
      if (!query) {
        replaceEpisodeList(list, original);
        list.dataset.nextPage = originalNextPage;
        more.hidden = originalNextPage === "0";
        if (status) status.textContent = "";
        return;
      }
      try {
        const index = await loadSearchIndex();
        if (generation !== searchGeneration || !list.isConnected) return;
        const matches = index.filter((item) => item.show_slug === slug && searchScore(query, item.title, "", "") > 0);
        replaceEpisodeList(list, matches.map((item) => searchEpisodeMarkup(item, show)).join(""));
        if (status) status.textContent = matches.length ? "" : t("no_search_results");
      } catch { if (generation === searchGeneration && status) status.textContent = t("search_failed"); }
    });
  }

  function setupExplorePage() {
    const page = document.querySelector("[data-explore-page]");
    if (!page || page.dataset.bound) return;
    page.dataset.bound = "true";
    const grid = page.querySelector("[data-explore-grid]");
    const cards = Array.from(grid.querySelectorAll("[data-show-card]"));
    const filter = page.querySelector("[data-explore-filter]");
    const sort = page.querySelector("[data-explore-sort]");
    const render = () => {
      syncChoices();
      const query = normalizeSearchText(filter.value);
      const ordered = [...cards].sort((a, b) => sort.value === "alpha"
        ? a.dataset.showTitle.localeCompare(b.dataset.showTitle, html.lang)
        : String(b.dataset.showLatest).localeCompare(String(a.dataset.showLatest)));
      let visible = 0;
      ordered.forEach((card) => {
        card.hidden = !preferences.matches(card.dataset.showLanguage) || !normalizeSearchText(`${card.dataset.showTitle} ${card.dataset.showAuthor}`).includes(query);
        if (!card.hidden) visible++;
        grid.appendChild(card);
      });
      page.querySelector("[data-explore-status]").textContent = `${visible} ${t("podcast_results")}`;
      page.querySelector("[data-explore-empty]").hidden = visible > 0;
    };
    const choices = [...page.querySelectorAll("[data-discovery-choice]")];
    const all = page.querySelector("[data-discovery-all]");
    const syncChoices = () => {
      choices.forEach((choice) => { choice.checked = preferences.selection.includes(choice.value); });
      if (all) { all.checked = preferences.selection.length === TorahPodDiscovery.languages.length; all.indeterminate = !all.checked && preferences.selection.length > 1; }
    };
    choices.forEach((choice) => choice.addEventListener("change", () => {
      const selected = choices.filter((item) => item.checked).map((item) => item.value);
      if (selected.length) { preferences.select(selected); document.dispatchEvent(new Event("torahpod:discoverychange")); }
      syncChoices(); render();
    }));
    all?.addEventListener("change", () => {
      preferences.select(TorahPodDiscovery.languages); syncChoices();
      document.dispatchEvent(new Event("torahpod:discoverychange")); render();
    });
    page.querySelector("[data-discovery-widen]")?.addEventListener("click", () => {
      preferences.select(TorahPodDiscovery.languages); syncChoices();
      document.dispatchEvent(new Event("torahpod:discoverychange")); render();
    });
    syncChoices();
    filter.addEventListener("input", render);
    sort.addEventListener("change", render);
    document.addEventListener("torahpod:languagechange", render, { signal: listBindingsAbortController?.signal });
    render();
  }


  function setupCatalogSearch() {
    const page = document.querySelector("[data-search-page]");
    if (!page || page.dataset.bound === "true") return;
    page.dataset.bound = "true";
    const input = page.querySelector("[data-catalog-search]");
    const clear = page.querySelector("[data-search-clear]");
    const retry = page.querySelector("[data-search-retry]");
    const showAll = page.querySelector("[data-search-show-all]");
    const podcastGrid = page.querySelector("[data-search-podcast-catalog]");
    const episodeList = page.querySelector("[data-search-episode-results]");
    const heading = page.querySelector("[data-search-episode-heading]");
    const status = page.querySelector("[data-search-status]");
    const more = page.querySelector("[data-search-more]");
    if (!input || !podcastGrid || !episodeList || !heading || !status || !more) return;

    const pageSize = 20;
    const previewSize = showAll ? 6 : Infinity;
    const podcastSection = podcastGrid.closest("section");
    const episodeSection = episodeList.closest("section");
    const originalRecent = episodeList.innerHTML;
    const podcastCards = Array.from(podcastGrid.querySelectorAll("[data-show-card]"));
    const showMap = new Map(podcastCards.map((card) => [card.dataset.showSlug, card]));
    let episodeLimit = pageSize;
    let resultToken = 0;
    let searchTimer;
    let currentMatches = [];
    let searchableEpisodes = null;
    let showingAll = false;

    const renderEpisodes = (from = 0) => {
      const markup = currentMatches.slice(from, episodeLimit)
        .map((item) => searchEpisodeMarkup(item, showMap.get(item.show_slug))).join("");
      if (from) episodeList.insertAdjacentHTML("beforeend", markup);
      else replaceEpisodeList(episodeList, markup);
      if (episodeSection) episodeSection.hidden = !currentMatches.length;
      page.classList.toggle("has-episodes", Boolean(currentMatches.length));
      more.hidden = currentMatches.length <= episodeLimit;
      setupEpisodes();
      updateVisibleEpisodeActions();
      updateVisibleEpisodeProgress();
    };

    const renderPodcasts = (query) => {
      const ranked = podcastCards
        .map((card) => ({ card, score: query ? searchScore(query, card.dataset.showTitle, "", card.dataset.showAuthor) : 1 }))
        .filter(({ score }) => score > 0)
        .sort((left, right) => right.score - left.score || (right.card.dataset.showLatest || "").localeCompare(left.card.dataset.showLatest || ""));
      podcastCards.forEach((card) => { card.hidden = true; });
      const visible = ranked.slice(0, query || showingAll ? Infinity : previewSize);
      visible.forEach(({ card }) => {
        card.hidden = false;
        podcastGrid.appendChild(card);
      });
      if (podcastSection) podcastSection.hidden = !ranked.length;
      page.classList.toggle("has-podcasts", Boolean(ranked.length));
      if (showAll) showAll.hidden = Boolean(query) || showingAll || ranked.length <= previewSize;
      return ranked.length;
    };

    const render = () => {
      window.clearTimeout(searchTimer);
      const token = ++resultToken;
      const query = normalizeSearchText(input.value);
      const searchingEpisodes = query.length >= 2;
      if (clear) clear.hidden = !input.value;
      if (retry) retry.hidden = true;
      more.hidden = true;
      episodeLimit = pageSize;
      heading.dataset.i18n = searchingEpisodes ? "episode_results" : "recent_catalog";
      heading.textContent = t(heading.dataset.i18n);
      const podcastCount = renderPodcasts(query);
      if (!searchingEpisodes) {
        if (episodeSection) episodeSection.hidden = false;
        page.classList.add("has-episodes");
        replaceEpisodeList(episodeList, originalRecent);
        status.textContent = query ? t("search_start") : "";
        loadLatestMetadata().then((latest) => {
          if (token !== resultToken || !page.isConnected) return;
          currentMatches = window.TorahPodListening.recentEpisodes(latest.shows.flatMap((show) => show.latest), null, pageSize);
          if (currentMatches.length) renderEpisodes();
        }).catch(() => {
          if (token !== resultToken || !page.isConnected || originalRecent.trim()) return;
          status.textContent = t("episodes_failed");
          if (retry) retry.hidden = false;
        });
        return;
      }

      replaceEpisodeList(episodeList, "");
      if (episodeSection) episodeSection.hidden = true;
      page.classList.remove("has-episodes");
      status.textContent = t("search_loading");
      searchTimer = window.setTimeout(async () => {
        try {
          const episodes = await loadSearchIndex();
          if (token !== resultToken || !page.isConnected) return;
          if (!searchableEpisodes) searchableEpisodes = episodes.map((item) => {
            const show = showMap.get(item.show_slug);
            return { item, text: prepareSearchText(item.title, show?.dataset.showTitle, show?.dataset.showAuthor) };
          });
          currentMatches = rankPreparedEpisodes(query, searchableEpisodes);
          const count = podcastCount + currentMatches.length;
          status.textContent = count
            ? t(count === 1 ? "search_one_result" : "search_result_count").replace("{count}", count.toLocaleString(html.lang))
            : t("no_search_results");
          renderEpisodes();
        } catch {
          if (token !== resultToken || !page.isConnected) return;
          status.textContent = t("search_failed");
          if (retry) retry.hidden = false;
        }
      }, 180);
    };

    const updateQuery = () => {
      const url = new URL(location.href);
      const value = input.value.trim();
      if (value) url.searchParams.set("q", value);
      else url.searchParams.delete("q");
      if (url.href !== location.href) history.replaceState(history.state, "", url.href);
      render();
    };
    input.value = new URLSearchParams(location.search).get("q") || "";
    input.addEventListener("input", updateQuery);
    clear?.addEventListener("click", () => {
      input.value = "";
      input.focus();
      updateQuery();
    });
    retry?.addEventListener("click", () => {
      input.focus();
      render();
    });
    showAll?.addEventListener("click", () => {
      showingAll = true;
      renderPodcasts("");
      podcastGrid.children[previewSize]?.querySelector("h3 a")?.focus();
    });
    more.addEventListener("click", () => {
      const firstNewIndex = episodeLimit;
      episodeLimit += pageSize;
      renderEpisodes(firstNewIndex);
      episodeList.children[firstNewIndex]?.querySelector("h3 a")?.focus();
    });
    document.addEventListener("torahpod:languagechange", render, { signal: listBindingsAbortController?.signal });
    render();
  }

  function setupHeaderMenu() {
    if (setupHeaderMenu.bound) return;
    setupHeaderMenu.bound = true;
    const close = () => {
      const menu = document.querySelector(".nav-overflow");
      menu?.removeAttribute("data-menu-open");
      menu?.querySelector("[data-nav-menu-toggle]")?.setAttribute("aria-expanded", "false");
    };
    document.addEventListener("click", (event) => {
      const toggle = event.target.closest("[data-nav-menu-toggle]");
      const menu = document.querySelector(".nav-overflow");
      if (toggle && menu) {
        const open = menu.dataset.menuOpen !== "true";
        menu.dataset.menuOpen = String(open);
        toggle.setAttribute("aria-expanded", String(open));
        return;
      }
      if (menu && (!menu.contains(event.target) || event.target.closest("a, [data-language-toggle]"))) close();
    });
    document.addEventListener("torahpod:navigation", close);
  }

  const wideEpisodeMenus = window.matchMedia("(min-width: 1100px)");
  function updateEpisodeMenus() {
    document.querySelectorAll(".episode-more").forEach((menu) => {
      if (menu.dataset.wide === String(wideEpisodeMenus.matches)) return;
      menu.dataset.wide = String(wideEpisodeMenus.matches);
      menu.open = wideEpisodeMenus.matches;
    });
  }
  wideEpisodeMenus.addEventListener("change", updateEpisodeMenus);

  function setupSubscriptionPage() {
    const page = document.querySelector("[data-subscriptions-page]");
    if (!page || page.dataset.bound === "true") return;
    page.dataset.bound = "true";
    page.querySelector("[data-subscription-filter]")?.addEventListener("input", renderSubscriptionPage);
    page.querySelectorAll("[data-subscription-sort]").forEach((button) => {
      button.addEventListener("click", () => {
        page.querySelectorAll("[data-subscription-sort]").forEach((candidate) => candidate.setAttribute("aria-pressed", String(candidate === button)));
        renderSubscriptionPage();
      });
    });
    renderSubscriptionPage();
  }

  function setupLibraryQueueControls() {
    document.addEventListener("click", (event) => {
      const episodeAction = event.target.closest?.("[data-episode-play], [data-queue-add], [data-queue-next], [data-share-episode], [data-toggle-played], [data-save-episode]");
      if (episodeAction) {
        const article = episodeAction.closest("[data-episode-id]");
        if (!article) return;
        event.preventDefault();
        if (episodeAction.matches("[data-episode-play]")) {
          if (!toggleCurrentEpisode(article.dataset.episodeId)) playEpisode(article);
        } else if (episodeAction.matches("[data-queue-add]")) {
          toggleQueued(article);
        } else if (episodeAction.matches("[data-queue-next]")) {
          queueNext(article);
        } else if (episodeAction.matches("[data-share-episode]")) {
          void shareEpisode(article);
        } else if (episodeAction.matches("[data-save-episode]")) {
          toggleSavedEpisode(article);
        } else if (episodeAction.matches("[data-toggle-played]")) {
          setPlayed(article, !isPlayed(article));
        }
        return;
      }

      const follow = event.target.closest?.("[data-follow-show]");
      if (follow) {
        event.preventDefault();
        toggleFollow(follow.closest("[data-show-card]"));
        return;
      }

      const homeResumePlay = event.target.closest?.("[data-home-resume-play]");
      if (homeResumePlay) {
        event.preventDefault();
        resumeLast();
        return;
      }

      const libraryOpen = event.target.closest?.("[data-library-open]");
      if (libraryOpen) {
        event.preventDefault();
        renderLibrary();
        openDrawer(document.querySelector("[data-library-drawer]"), libraryOpen);
        return;
      }

      const browsePodcasts = event.target.closest?.("[data-browse-podcasts]");
      if (browsePodcasts) {
        closeDrawers();
        return;
      }

      const queueOpen = event.target.closest?.("[data-queue-open]");
      if (queueOpen) {
        event.preventDefault();
        renderQueue();
        openDrawer(document.querySelector("[data-queue-drawer]"), queueOpen);
        return;
      }

      const close = event.target.closest?.("[data-drawer-close]");
      if (close) {
        event.preventDefault();
        closeDrawers();
        return;
      }

      const removeLibrary = event.target.closest?.("[data-library-remove]");
      if (removeLibrary) {
        event.preventDefault();
        const slug = removeLibrary.dataset.libraryRemove;
        saveFollowedShows(followedShows().filter((item) => item.slug !== slug));
        return;
      }

      const removeQueue = event.target.closest?.("[data-queue-remove]");
      if (removeQueue) {
        event.preventDefault();
        removeFromQueue(removeQueue.dataset.queueRemove);
        return;
      }

      const moveQueue = event.target.closest?.("[data-queue-move]");
      if (moveQueue) {
        event.preventDefault();
        moveQueueItem(moveQueue.dataset.queueMove, Number(moveQueue.dataset.queueDelta || 0));
        return;
      }

      const clearQueueButton = event.target.closest?.("[data-queue-clear]");
      if (clearQueueButton) {
        event.preventDefault();
        if (!window.confirm(t("confirm_clear_queue"))) return;
        clearQueue();
        return;
      }

      const playQueue = event.target.closest?.("[data-queue-play]");
      if (playQueue) {
        event.preventDefault();
        const id = playQueue.dataset.queuePlay;
        const entry = id === currentQueueId() ? activeState : queueEntries().find((item) => item.id === id);
        if (entry) {
          closeDrawers();
          if (!toggleCurrentEpisode(entry.id)) playQueuedEntry(entry);
        }
        return;
      }
      if (event.target.closest?.("[data-queue-start]")) {
        const entry = upcomingQueueEntries()[0];
        if (entry) playQueuedEntry(entry);
      }
    });
    document.addEventListener("keydown", (event) => {
      const openDrawer = document.querySelector("[data-library-drawer]:not([hidden]), [data-queue-drawer]:not([hidden])");
      const focusRoot = player?.classList.contains("is-expanded") ? player : openDrawer;
      if (event.key === "Tab" && focusRoot) {
        const focusable = Array.from(focusRoot.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )).filter((node) => !node.hidden && node.getClientRects().length > 0);
        if (focusable.length) {
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
        return;
      }
      if (event.key !== "Escape") return;
      if (handleAppBack({ navigate: false })) event.preventDefault();
    });
  }

  function setupLanguage(options = {}) {
    const toggle = document.querySelector("[data-language-select]");
    function setLanguage(lang, refreshUi = true) {
      if (!TorahPodDiscovery.validLanguage(lang)) lang = "he";
      const changed = preferences.setLanguage(lang);
      nativePrompt("language", { language: lang });
      const next = labels[lang] || labels.he;
      html.lang = lang;
      html.dir = lang === "he" ? "rtl" : "ltr";
      if (toggle) toggle.value = lang;
      document.querySelectorAll("[data-i18n]").forEach((node) => {
        const value = next[node.dataset.i18n] || runtimeLabels[lang]?.[node.dataset.i18n];
        if (value) node.innerHTML = value;
      });
      document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
        const value = next[node.dataset.i18nPlaceholder] || runtimeLabels[lang]?.[node.dataset.i18nPlaceholder];
        if (value) node.setAttribute("placeholder", value);
      });
      document.querySelectorAll("[data-i18n-aria]").forEach((node) => {
        const value = next[node.dataset.i18nAria] || runtimeLabels[lang]?.[node.dataset.i18nAria];
        if (value) node.setAttribute("aria-label", value);
      });
      playerSeek?.setAttribute("aria-label", t("player_progress"));
      if (playerVolume) playerVolume.setAttribute("aria-label", t("volume"));
      updateVolumeControl();
      applyPlaybackRate();
      try {
        localStorage.setItem("torahpod-language", lang);
      } catch {
        // Ignore unavailable storage.
      }
      document.dispatchEvent(new CustomEvent("torahpod:languagechange"));
      if (refreshUi) {
        updateVisibleEpisodeProgress();
        updateLibraryAndQueueUi();
      }
      setupOnboardingForms(lang);
      if (refreshUi) updateResume();
    }
    if (toggle && toggle.dataset.languageBound !== "true") {
      toggle.dataset.languageBound = "true";
      toggle.addEventListener("change", () => setLanguage(toggle.value));
    }
    setLanguage(preferences.language, options.refreshUi !== false);
  }

  function setupOnboardingForms(language = html.lang === "en" ? "en" : "he") {
    const form = document.querySelector("#onboarding-form");
    if (!form) return;

    const status = form.querySelector("#status");
    const submitButton = form.querySelector("#submit-button");
    const successPanel = document.querySelector("#onboarding-success");
    const anotherRequestButton = document.querySelector("[data-onboarding-another]");
    const languageToggle = document.querySelector("[data-language-select]");
    const sourceInputs = Array.from(form.querySelectorAll('input[name="source"]'));
    const sourceYoutube = form.querySelector("#source-youtube");
    const youtubeUrl = form.querySelector("#youtube-url");
    const driveUrl = form.querySelector("#drive-url");
    const feedUrl = form.querySelector("#feed-url");
    const approvalInput = form.querySelector("#approval");
    const fields = {
      title: form.querySelector("#title"),
      slug: form.querySelector("#slug"),
      speaker: form.querySelector("#speaker"),
      startDate: form.querySelector("#start-date"),
      description: form.querySelector("#description"),
      artwork: form.querySelector("#artwork"),
      contact: form.querySelector("#contact"),
      notes: form.querySelector("#notes"),
      companyWebsite: form.querySelector("#company-website"),
    };
    const groups = {
      youtube: form.querySelector("#youtube-fields"),
      drive: form.querySelector("#drive-fields"),
      feed: form.querySelector("#feed-fields"),
      title: form.querySelector("#title-fields"),
      speaker: form.querySelector("#speaker-fields"),
      slug: form.querySelector("#slug-fields"),
      startDate: form.querySelector("#start-date-fields"),
      description: form.querySelector("#description-fields"),
      artwork: form.querySelector("#artwork-fields"),
      contact: form.querySelector("#contact-fields"),
      notes: form.querySelector("#notes-fields"),
      approval: form.querySelector("#approval-fields"),
    };
    const text = {
      he: {
        toggle: "English",
        heading: "צירוף פודקאסט",
        intro: "מלאו פרטים בסיסיים. Torah Pod יבדוק ויאשר לפני פרסום.",
        stepOne: "בחרו מאיפה השיעורים מגיעים.",
        stepTwo: "מלאו פרטי רב, קישור ותאריך התחלה.",
        stepThree: "אחרי אישור, Torah Pod יוצר RSS פתוח להאזנה.",
        sourceLegend: "איפה נמצאים השיעורים?",
        youtubeChoice: "יוטיוב",
        driveChoice: "תיקיית Google Drive",
        feedChoice: "פיד פודקאסט קיים",
        sourceHint: "בחרו מקור אחד כדי להמשיך. אחר כך יוצגו רק השדות הרלוונטיים.",
        sourceRequired: "בחרו מקור אחד.",
        titleLabel: "שם הפודקאסט (לא חובה)",
        titleHint: "אם נשאר ריק, נשתמש בשם הרב.",
        speakerLabel: "שם הרב / מוסר השיעור",
        slugLabel: "שם קצר לקישור באנגלית",
        slugHint: "אותיות באנגלית, מספרים ומקפים בלבד. זה יהיה חלק מקישור הפיד.",
        startDateLabel: "תאריך התחלה",
        startDateHint: "רק שיעורים מהתאריך הזה והלאה ייכנסו לפודקאסט.",
        youtubeUrlLabel: "קישור ליוטיוב",
        youtubeUrlHint: "אפשר להדביק ערוץ או פלייליסט.",
        driveUrlLabel: "קישור לתיקיית Google Drive",
        feedUrlLabel: "קישור לפיד פודקאסט קיים",
        feedUrlHint: "אפשר להדביק RSS או Atom. Torah Pod ייקח מהפיד את שם הפודקאסט, הקישור, התיאור, הרב/מחבר, התמונה והפרקים.",
        shareFolder: "שתפו את התיקייה עם החשבון הזה כ-Viewer:",
        fileNameHint: "קובץ מוכן לפרסום: YYYY-MM-DD - Episode Title.ext",
        descriptionLabel: "תיאור (לא חובה)",
        descriptionHint: "ביוטיוב אפשר להשאיר ריק, ו-Torah Pod יוכל להשתמש בתיאור הערוץ.",
        artworkLabel: "קישור לתמונת הפודקאסט (לא חובה)",
        contactLabel: "כתובת אימייל שלכם (לא חובה)",
        notesLabel: "הערות נוספות (לא חובה)",
        approvalLabel: "אני מאשר/ת שאני בעל/ת הזכויות בתוכן או מוסמך/ת לאשר ל-Torah Pod לאחסן ולהפיץ אותו, ומבין/ה שנדרש אישור לפני פרסום.",
        terms: "תנאים וזכויות",
        submitButton: "שלחו בקשה",
        sending: "שולח בקשה...",
        success: "הבקשה נשלחה ל-Torah Pod.",
        successTitle: "הבקשה נשלחה",
        successDetail: "קיבלנו את פרטי הפודקאסט. נבדוק אותם לפני כל פרסום, וניצור קשר אם נצטרך פרטים נוספים.",
        anotherRequest: "שליחת בקשה נוספת",
        verificationRequired: "יש להשלים את אימות האבטחה לפני השליחה.",
        notConfigured: "הטופס עדיין לא חובר לשירות השליחה. פנו ל-Torah Pod.",
        failure: "לא הצלחנו לשלוח את הבקשה. נסו שוב מאוחר יותר.",
      },
      en: {
        toggle: "עברית",
        heading: "Podcast Onboarding",
        intro: "Send the basic details. Torah Pod reviews and approves before anything is published.",
        stepOne: "Choose where the lessons come from.",
        stepTwo: "Add the speaker, source link, and start date.",
        stepThree: "After approval, Torah Pod creates an open RSS feed.",
        sourceLegend: "Where are the lessons?",
        youtubeChoice: "YouTube",
        driveChoice: "Google Drive folder",
        feedChoice: "Existing podcast feed",
        sourceHint: "Choose one source to continue. Only relevant fields will appear.",
        sourceRequired: "Choose one source.",
        titleLabel: "Podcast name (optional)",
        titleHint: "If this is blank, the rabbi/speaker name will be used.",
        speakerLabel: "Rabbi / speaker name",
        slugLabel: "Short English URL name",
        slugHint: "Use lowercase English letters, numbers, and hyphens. This becomes part of the feed URL.",
        startDateLabel: "Start date",
        startDateHint: "Only lessons from this date and later will be included.",
        youtubeUrlLabel: "YouTube URL",
        youtubeUrlHint: "Paste a channel or playlist URL.",
        driveUrlLabel: "Google Drive folder URL",
        feedUrlLabel: "Existing podcast feed URL",
        feedUrlHint: "Paste an RSS or Atom feed. Torah Pod will use the feed title, link, description, author, artwork, and episodes.",
        shareFolder: "Share the folder with this account as Viewer:",
        fileNameHint: "Published files should be named: YYYY-MM-DD - Episode Title.ext",
        descriptionLabel: "Description (optional)",
        descriptionHint: "For YouTube, this can be blank and Torah Pod can use the channel description.",
        artworkLabel: "Artwork image URL (optional)",
        contactLabel: "Your email (optional)",
        notesLabel: "Additional notes (optional)",
        approvalLabel: "I confirm that I own the content or am authorized to let Torah Pod host and distribute it, and understand that approval is required before publication.",
        terms: "Terms & Rights",
        submitButton: "Submit Request",
        sending: "Submitting request...",
        success: "The request was sent to Torah Pod.",
        successTitle: "Request sent",
        successDetail: "We received the podcast details. We will review them before publishing and contact you if we need anything else.",
        anotherRequest: "Submit another request",
        verificationRequired: "Complete the security verification before submitting.",
        notConfigured: "This form is not connected to the submission service yet. Contact Torah Pod.",
        failure: "Could not submit the request. Try again later.",
      },
    };
    for (const code of ["ru", "fr", "es"]) text[code] = { ...text.en, ...window.TorahPodMessages?.[code] };
    let currentLanguage = TorahPodDiscovery.validLanguage(language) ? language : "he";
    let turnstileWidgetId = null;
    let turnstileLoaded = null;

    function setupTurnstile() {
      const key = (form.dataset.turnstileSiteKey || "").trim();
      const container = form.querySelector("[data-turnstile-container]");
      if (!key || !container || turnstileWidgetId !== null) return;
      container.hidden = false;
      turnstileLoaded ||= new Promise((resolve, reject) => {
        if (window.turnstile) return resolve(window.turnstile);
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.onload = () => resolve(window.turnstile);
        script.onerror = reject;
        document.head.append(script);
      });
      turnstileLoaded.then((turnstile) => {
        if (!turnstile || !document.contains(container)) return;
        turnstileWidgetId = turnstile.render(container, {
          sitekey: key,
          action: "onboarding",
          callback: (token) => { form.dataset.turnstileToken = token; },
          "expired-callback": () => { delete form.dataset.turnstileToken; },
          "error-callback": () => { delete form.dataset.turnstileToken; },
        });
      }).catch(() => { delete form.dataset.turnstileToken; });
    }

    function selectedSource() {
      return form.querySelector('input[name="source"]:checked')?.value || "";
    }
    function value(field) {
      return field?.value.trim() || "";
    }
    function sourceUrl() {
      const source = selectedSource();
      if (source === "drive") return value(driveUrl);
      if (source === "feed") return value(feedUrl);
      if (source === "youtube") return value(youtubeUrl);
      return "";
    }
    function updateSourceFields() {
      const source = selectedSource();
      const needsDrive = source === "drive";
      const needsYouTube = source === "youtube";
      const needsFeed = source === "feed";
      const sourceSelected = needsDrive || needsYouTube || needsFeed;
      groups.drive?.classList.toggle("hidden", !needsDrive);
      groups.youtube?.classList.toggle("hidden", !needsYouTube);
      groups.feed?.classList.toggle("hidden", !needsFeed);
      ["title", "speaker", "slug", "startDate", "description", "artwork", "contact", "notes"].forEach((key) => {
        groups[key]?.classList.toggle("hidden", !sourceSelected || needsFeed);
      });
      groups.approval?.classList.toggle("hidden", !sourceSelected);
      submitButton?.classList.toggle("hidden", !sourceSelected);
      if (driveUrl) driveUrl.required = needsDrive;
      if (youtubeUrl) youtubeUrl.required = needsYouTube;
      if (feedUrl) feedUrl.required = needsFeed;
      if (fields.speaker) fields.speaker.required = sourceSelected && !needsFeed;
      if (fields.slug) fields.slug.required = sourceSelected && !needsFeed;
      if (fields.startDate) fields.startDate.required = sourceSelected && !needsFeed;
      if (approvalInput) approvalInput.required = sourceSelected;
      sourceYoutube?.setCustomValidity(sourceSelected ? "" : text[currentLanguage].sourceRequired);
    }
    function applyOnboardingLanguage(language) {
      currentLanguage = TorahPodDiscovery.validLanguage(language) ? language : "he";
      const labels = { ...text[currentLanguage], ...(window.TorahPodMessages?.[language] || {}) };
      if (languageToggle) languageToggle.value = language;
      form.closest("main")?.querySelectorAll("[data-i18n]").forEach((element) => {
        const nextText = labels[element.dataset.i18n];
        if (nextText) element.textContent = nextText;
      });
      if (status) {
        status.textContent = "";
        status.classList.remove("error", "success");
      }
      updateSourceFields();
    }
    function endpoint() {
      const value = (form.dataset.workerEndpoint || "").trim();
      return !value || value.startsWith("__") ? "" : value.replace(/\/$/, "");
    }
    function payload() {
      const source = selectedSource();
      const useFeedMetadata = source === "feed";
      return {
        source,
        showLanguage: form.querySelector("[data-show-language-input]")?.value || "",
        sourceUrl: sourceUrl(),
        youtubeUrl: value(youtubeUrl),
        driveUrl: value(driveUrl),
        feedUrl: value(feedUrl),
        title: useFeedMetadata ? "" : value(fields.title),
        slug: useFeedMetadata ? "" : value(fields.slug).toLowerCase(),
        speaker: useFeedMetadata ? "" : value(fields.speaker),
        startDate: useFeedMetadata ? "" : value(fields.startDate),
        description: useFeedMetadata ? "" : value(fields.description),
        artwork: useFeedMetadata ? "" : value(fields.artwork),
        contact: useFeedMetadata ? "" : value(fields.contact),
        notes: useFeedMetadata ? "" : value(fields.notes),
        authorizationConfirmed: Boolean(approvalInput?.checked),
        companyWebsite: value(fields.companyWebsite),
        turnstileToken: form.dataset.turnstileToken || "",
      };
    }
    function showStatus(message, kind) {
      if (!status) return;
      status.textContent = message;
      status.classList.toggle("error", kind === "error");
      status.classList.toggle("success", kind === "success");
    }

    if (form.dataset.onboardingBound !== "true") {
      form.dataset.onboardingBound = "true";
      form.addEventListener("change", updateSourceFields);
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        updateSourceFields();
        if (!form.reportValidity()) return;
        if (!form.dataset.turnstileToken) {
          showStatus(text[currentLanguage].verificationRequired, "error");
          return;
        }
        const target = endpoint();
        if (!target) {
          showStatus(text[currentLanguage].notConfigured, "error");
          return;
        }
        if (submitButton) submitButton.disabled = true;
        showStatus(text[currentLanguage].sending, "");
        try {
          const response = await fetch(`${target}/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload()),
          });
          const body = await response.json().catch(() => ({}));
          if (!response.ok || !body.ok) {
            showStatus(body.error || text[currentLanguage].failure, "error");
            return;
          }
          showStatus(text[currentLanguage].success, "success");
          form.reset();
          delete form.dataset.turnstileToken;
          if (turnstileWidgetId !== null && window.turnstile) window.turnstile.reset(turnstileWidgetId);
          updateSourceFields();
          form.hidden = true;
          if (successPanel) {
            successPanel.hidden = false;
            successPanel.focus();
          }
        } catch {
          showStatus(text[currentLanguage].failure, "error");
        } finally {
          if (submitButton) submitButton.disabled = false;
        }
      });
    }

    anotherRequestButton?.addEventListener("click", () => {
      if (successPanel) successPanel.hidden = true;
      form.hidden = false;
      showStatus("", "");
      updateSourceFields();
      sourceInputs[0]?.focus();
    });

    applyOnboardingLanguage(currentLanguage);
    setupTurnstile();
  }

  function setupContactForms() {
    document.querySelectorAll("[data-contact-form]").forEach((form) => {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const email = form.dataset.contactEmail;
        const subject = html.lang === "en" ? "Torah Pod contact" : "פנייה ל-Torah Pod";
        const lines = [
          `Name: ${data.get("name") || ""}`,
          `Email: ${data.get("email") || ""}`,
          "",
          `${data.get("message") || ""}`,
        ];
        window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
      });
    });
  }

  function normalizePagePath(pathname) {
    let path = pathname.replace(/\/+$/, "");
    path = path.replace(/\/index\.html$/i, "");
    return path || "/";
  }

  function updateDestinationNavigation() {
    const current = normalizePagePath(location.pathname);
    document.querySelectorAll("[data-nav-route]").forEach((link) => {
      const target = normalizePagePath(new URL(link.href, location.href).pathname);
      const active = current === target;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function siteRootPath() {
    const first = location.pathname.split("/").filter(Boolean)[0] || "";
    return first === "youtube-podcast-feeds" ? "/youtube-podcast-feeds/" : "/";
  }

  function routeFromLink(link) {
    if (link.dataset.appRoute) return link.dataset.appRoute;
    if (link.hasAttribute("data-browse-podcasts")) return "/#podcasts";
    if (!link.closest(".site-header, .footer")) return "";
    const routes = {
      home: "/",
      onboard: "/onboard/",
      about: "/about/",
      contact: "/about/#contact",
      donate: "/donate/",
      terms: "/terms/",
    };
    return routes[link.dataset.i18n] || "";
  }

  function appLinkUrl(link) {
    const route = routeFromLink(link);
    if (!route) return new URL(link.href, location.href);
    const root = siteRootPath();
    const path = route.replace(/^\/+/, "");
    return new URL(`${root}${path}`, location.origin);
  }

  function isSamePageUrl(url) {
    return (
      url.origin === location.origin &&
      url.search === location.search &&
      normalizePagePath(url.pathname) === normalizePagePath(location.pathname)
    );
  }

  function shouldHandleNavigation(event, link, url) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      link.target ||
      link.hasAttribute("download")
    ) {
      return false;
    }
    if (url.origin !== location.origin) return false;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return false;
    if (url.pathname.endsWith(".xml") || url.pathname.endsWith(".json") || url.pathname.endsWith(".png")) return false;
    const lastSegment = url.pathname.split("/").filter(Boolean).pop() || "";
    return url.pathname.endsWith("/") || url.pathname.endsWith(".html") || !lastSegment.includes(".");
  }

  let currentNavigationKey = history.state?.torahpodNavigationKey || String(Date.now());
  const navigationScroll = new Map();
  history.replaceState({ ...history.state, torahpodNavigationKey: currentNavigationKey }, "");
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  async function navigateTo(target, { push = true, restoreScroll = false, replace = false } = {}) {
    navigationScroll.set(currentNavigationKey, window.scrollY);
    const url = new URL(target, location.href);
    const requestId = ++navigationRequestId;
    navigationController?.abort();
    const controller = new AbortController();
    let navigationTimedOut = false;
    const navigationTimeout = window.setTimeout(() => {
      navigationTimedOut = true;
      controller.abort();
    }, navigationTimeoutMs);
    navigationController = controller;
    document.body.classList.add("app-loading");
    document.body.setAttribute("aria-busy", "true");
    announceAppStatus(t("navigation_loading"), 0);
    if (player?.classList.contains("is-expanded")) setPlayerExpanded(false);
    try {
      const response = await fetch(url.href, {
        headers: { "X-Torah-Pod-Navigation": "1" },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Navigation failed: ${response.status}`);
      const contentType = (response.headers.get("content-type") || "").toLowerCase();
      if (!contentType.includes("text/html")) throw new Error(`Unexpected navigation content type: ${contentType || "missing"}`);
      const responseText = await response.text();
      if (controller.signal.aborted || requestId !== navigationRequestId) return false;
      const nextDocument = parser.parseFromString(responseText, "text/html");
      const nextHeader = nextDocument.querySelector(".site-header");
      const nextMain = nextDocument.querySelector("main");
      const nextFooter = nextDocument.querySelector(".footer");
      const nextBottomNav = nextDocument.querySelector(".app-bottom-nav");
      if (!nextMain) throw new Error("Navigation response had no main content");
      const nextLabels = nextDocument.querySelector("script[data-torah-pod-labels]")?.dataset.torahPodLabels;
      if (nextLabels) labels = JSON.parse(nextLabels);

      dockActiveAudio();
      closeDrawers({ restoreFocus: false });
      document.title = nextDocument.title || document.title;
      document.querySelectorAll("head [data-site-search-meta]").forEach((node) => node.remove());
      nextDocument.querySelectorAll("head [data-site-search-meta]").forEach((node) => document.head.append(node.cloneNode(true)));
      if (nextHeader) document.querySelector(".site-header")?.replaceWith(nextHeader);
      document.querySelector("main")?.replaceWith(nextMain);
      if (nextFooter) document.querySelector(".footer")?.replaceWith(nextFooter);
      if (nextBottomNav) document.querySelector(".app-bottom-nav")?.replaceWith(nextBottomNav);
      if (push) {
        currentNavigationKey = `${Date.now()}-${requestId}`;
        history.pushState({ torahpodNavigationKey: currentNavigationKey }, "", url.href);
      } else if (replace) {
        currentNavigationKey = `${Date.now()}-${requestId}`;
        history.replaceState({ torahpodNavigationKey: currentNavigationKey }, "", url.href);
      } else currentNavigationKey = history.state?.torahpodNavigationKey || currentNavigationKey;
      setupAccessibility();
      setupLanguage({ refreshUi: false });
      updateVersionBadges();
      setupLists();
      setupEpisodes();
      setupContactForms();
      setupOnboardingForms();
      setupCatalogSearch();
      setupSubscriptionPage();
      setupListeningPages();
      document.dispatchEvent(new CustomEvent("torahpod:navigation"));
      markCurrentShowVisited();
      updateDestinationNavigation();
      updateLibraryAndQueueUi();
      updateResume();
      const hashElement = hashTarget(url.hash);
      const focusTarget = hashElement || document.querySelector("main");
      if (focusTarget) {
        if (!focusTarget.hasAttribute("tabindex")) focusTarget.setAttribute("tabindex", "-1");
        focusTarget.focus({ preventScroll: true });
      }
      if (hashElement) hashElement.scrollIntoView({ block: "center" });
      else window.scrollTo(0, restoreScroll ? (navigationScroll.get(currentNavigationKey) || 0) : 0);
      if (appStatus) appStatus.hidden = true;
      return true;
    } catch (error) {
      if (requestId !== navigationRequestId) return false;
      if (error?.name === "AbortError" && !navigationTimedOut) return false;
      showNavigationFailure(url.href, push, replace);
      return false;
    } finally {
      window.clearTimeout(navigationTimeout);
      if (requestId === navigationRequestId) {
        navigationController = null;
        document.body.classList.remove("app-loading");
        document.body.removeAttribute("aria-busy");
      }
    }
  }

  function setupAppNavigation() {
    document.addEventListener("click", (event) => {
      const link = event.target.closest?.("a[href]");
      if (!link) return;
      const url = appLinkUrl(link);
      if (isSamePageUrl(url) && !url.hash) {
        event.preventDefault();
        closeDrawers();
        setPlayerExpanded(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
        document.querySelector("main")?.focus({ preventScroll: true });
        return;
      }
      if (!shouldHandleNavigation(event, link, url)) return;
      event.preventDefault();
      navigateTo(url.href);
    });
    window.addEventListener("popstate", () => {
      navigateTo(location.href, { push: false, restoreScroll: true });
    });
  }

  function setupServiceWorker() {
    if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadController) showUpdateNotice();
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(`${basePath}sw.js`).catch(() => {});
    });
  }

  function setupNetworkStatus() {
    const notice = document.createElement("div");
    notice.className = "network-status";
    notice.setAttribute("role", "status");
    notice.hidden = true;
    document.body.appendChild(notice);
    const update = () => {
      if (navigator.onLine) {
        if (!notice.hidden) {
          notice.textContent = t("network_online");
          window.setTimeout(() => { notice.hidden = true; }, 1800);
        }
      } else {
        notice.textContent = t("network_offline");
        notice.hidden = false;
      }
    };
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    update();
  }

  document.addEventListener("torahpod:storagechange", () => {
    const identity = window.TorahPodStorage?.identity();
    if (queueHistoryIdentity !== identity) {
      queueHistoryIdentity = identity;
      queueHistory.length = 0;
      historyReplayId = "";
    }
    updateFollowButtons();
    updateLibraryAndQueueUi();
    updateVisibleEpisodeActions();
    updateVisibleEpisodeProgress();
    updateResume();
  });
  document.addEventListener("torahpod:progresschange", refreshListeningHistory);
  const persistLifecycleProgress = () => {
    if (activeAudio && activeEpisode) saveCurrentProgress(activeAudio, activeEpisode);
    else if (activeAudio && activeState) saveCurrentStateProgress(activeAudio, activeState);
    window.TorahPodStorage?.forceProgress();
  };
  window.addEventListener("pagehide", persistLifecycleProgress);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") persistLifecycleProgress(); });

  setupPolishedPlayerShell();
  setupMobileLayout();
  setupAccessibility();
  migrateShowVisits();
  markCurrentShowVisited();
  setupLanguage({ refreshUi: false });
  setupEpisodes();
  setupPlayerControls();
  setupHeaderMenu();
  setupAppNavigation();
  setupNetworkStatus();
  updateVersionBadges();
  updateDestinationNavigation();
  setupListeningPages();
  setupLibraryQueueControls();
  nativePrompt("ready");
  window.setTimeout(() => {
    setupLists();
    setupContactForms();
    setupOnboardingForms();
    setupCatalogSearch();
    setupSubscriptionPage();
    setupListeningPages();
    setupServiceWorker();
    updateLibraryAndQueueUi();
    updateResume();
  }, 0);
})();
