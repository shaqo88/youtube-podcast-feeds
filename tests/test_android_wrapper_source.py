import unittest
import json
import re
from pathlib import Path


class AndroidWrapperSourceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = Path(
            "android-wrapper/src/com/torahpod/app/MainActivity.java"
        ).read_text(encoding="utf-8")

    def test_startup_exposes_release_identity_and_accessible_status(self):
        self.assertIn('versionLabel.setText(localizedText(R.string.version_label) + " " + installedVersionLabel())', self.source)
        self.assertIn('getSharedPreferences("torahpod", MODE_PRIVATE)', self.source)
        self.assertIn('if ("language".equals(command))', self.source)
        self.assertIn("getLongVersionCode()", self.source)
        self.assertIn("ACCESSIBILITY_LIVE_REGION_POLITE", self.source)
        self.assertIn("retryButton = new Button(this)", self.source)

    def test_connectivity_requires_an_internet_capable_network(self):
        self.assertIn("getNetworkCapabilities(network)", self.source)
        self.assertIn("NetworkCapabilities.NET_CAPABILITY_INTERNET", self.source)

    def test_renderer_failure_is_owned_and_recovered(self):
        self.assertIn("onRenderProcessGone", self.source)
        self.assertIn("view.getParent() instanceof ViewGroup", self.source)
        self.assertIn("((ViewGroup) view.getParent()).removeView(view)", self.source)
        self.assertIn("webView = null", self.source)
        self.assertIn("recreate()", self.source)

    def test_build_uses_clean_pinned_gradle_wrapper(self):
        script = Path("android-wrapper/build-apk.ps1").read_text(encoding="utf-8")
        self.assertIn('"clean", "assemble$Flavor$Type"', script)
        self.assertIn('"gradlew.bat"', script)
        self.assertIn("Gradle wrapper checksum mismatch", script)
        properties = Path("android-wrapper/gradle/wrapper/gradle-wrapper.properties").read_text()
        self.assertIn("gradle-8.14.3-bin.zip", properties)
        self.assertIn("distributionSha256Sum=bd711022", properties)

    def test_build_accepts_standard_ci_toolchain_locations(self):
        build_script = Path("android-wrapper/build-apk.ps1").read_text(encoding="utf-8")
        self.assertIn("$env:ANDROID_HOME", build_script)
        self.assertIn("$env:JAVA_HOME", build_script)
        self.assertIn("$env:ANDROID_BUILD_TOOLS_VERSION", build_script)
        self.assertIn('$TargetApi = 36', build_script)
        self.assertIn('"36.0.0"', build_script)
        self.assertIn("dump badging $Apk", build_script)
        self.assertIn("targetSdkVersion:'$TargetApi'", build_script)

    def test_release_candidate_identity_is_locked(self):
        version = json.loads(
            Path("android-wrapper/release-version.json").read_text(encoding="utf-8")
        )
        self.assertEqual(set(version), {"versionName", "versionCode"})
        self.assertRegex(version["versionName"], r"^\d+\.\d+\.\d+$")
        self.assertIsInstance(version["versionCode"], int)
        self.assertGreater(version["versionCode"], 0)
        build_script = Path("android-wrapper/build-apk.ps1").read_text(
            encoding="utf-8"
        )
        self.assertIn('Join-Path $Root "release-version.json"', build_script)
        self.assertIn("Release version must match", build_script)
        workflow = Path(".github/workflows/android.yml").read_text(encoding="utf-8")
        self.assertIn("set-release-version.ps1 -Check", workflow)
        self.assertIn("build-apk.ps1 -Configuration debug", workflow)
        self.assertIn('"platforms;android-36" "build-tools;36.0.0"', workflow)
        self.assertNotIn('-VersionCode 14 -VersionName "0.3.8"', workflow)
        # Keep each action at an immutable, reviewed revision. The second SHA
        # is the proposed Dependabot update; CI still builds both debug APKs.
        reviewed_actions = {
            "actions/setup-java": {
                "03ad4de0992f5dab5e18fcb136590ce7c4a0ac95",  # v5.6.0
                "de7274f081f381c8f8158605e0321c36c376e2e6",  # v6.0.1
                "b843ebf9b913146b38da2eaa7aeddf76074ae1ad",  # v6.1.0
            },
            "android-actions/setup-android": {
                "40fd30fb8d7440372e1316f5d1809ec01dcd3699",  # v4.0.1
                "be39fa834029ff78f1a44aa3bb0819b8fc2bd8fd",  # v4.0.4
            },
        }
        for workflow_name in ("android.yml", "android_release.yml", "android_play.yml"):
            android_workflow = Path(f".github/workflows/{workflow_name}").read_text(
                encoding="utf-8"
            )
            for action, allowed in reviewed_actions.items():
                pins = re.findall(
                    rf"uses: {re.escape(action)}@([^\s#]+)", android_workflow
                )
                self.assertTrue(pins, f"{action} missing from {workflow_name}")
                for pin in pins:
                    self.assertRegex(pin, r"^[0-9a-f]{40}$")
                    self.assertIn(pin, allowed, f"unreviewed {action} revision")
            self.assertIn("distribution: temurin", android_workflow)
            self.assertIn("java-version: '21'", android_workflow)
        readme = Path("android-wrapper/README.md").read_text(encoding="utf-8")
        self.assertIn("set-release-version.ps1 -Bump patch", readme)

    def test_release_workflow_is_approval_gated_and_does_not_publish(self):
        workflow = Path(".github/workflows/android_release.yml").read_text(
            encoding="utf-8"
        )
        self.assertIn("environment: google-play-release", workflow)
        self.assertIn("ANDROID_RELEASE_KEYSTORE_BASE64", workflow)
        self.assertIn("bundletool checksum mismatch", workflow)
        self.assertIn("release-metadata.json", workflow)
        self.assertIn("Remove-Item -LiteralPath $keystore", workflow)
        self.assertNotIn("androidpublisher", workflow)
        self.assertNotIn("service-account", workflow)

    def test_play_publish_requires_an_intentional_release_version_bump(self):
        workflow = Path(".github/workflows/android_play.yml").read_text(
            encoding="utf-8"
        )
        self.assertIn("'android-wrapper/release-version.json'", workflow)
        self.assertNotIn("'android-wrapper/**'", workflow)
        self.assertNotIn("'podcast_feeds/site.py'", workflow)
        self.assertNotIn("'public/assets/**'", workflow)
        self.assertNotIn("'.github/workflows/android_play.yml'", workflow)

    def test_release_bump_is_monotonic_and_source_controlled(self):
        script = Path("android-wrapper/set-release-version.ps1").read_text(
            encoding="utf-8"
        )
        self.assertIn("$CurrentCode + 1", script)
        self.assertIn("VersionName must be greater", script)
        self.assertIn("VersionCode must be greater", script)
        self.assertIn("SupportsShouldProcess", script)

    def test_listener_data_and_webview_debug_surfaces_are_hardened(self):
        manifest = Path("android-wrapper/AndroidManifest.xml").read_text(
            encoding="utf-8"
        )
        self.assertIn('android:allowBackup="false"', manifest)
        self.assertIn('android:fullBackupContent="false"', manifest)
        self.assertIn("WebView.setWebContentsDebuggingEnabled(false)", self.source)
        self.assertIn("settings.setSafeBrowsingEnabled(true)", self.source)
        self.assertIn("settings.setAllowFileAccess(false)", self.source)
        self.assertIn("settings.setAllowContentAccess(false)", self.source)

    def test_notification_permission_is_requested_with_playback_context(self):
        self.assertIn("private void startPlaybackService(Intent intent) {\n        requestNotificationPermission();", self.source)
        self.assertNotIn("registerNativeAudioReceiver();\n        requestNotificationPermission();", self.source)

    def test_android_back_dispatches_to_the_webview_before_backgrounding(self):
        manifest = Path("android-wrapper/AndroidManifest.xml").read_text(encoding="utf-8")
        self.assertIn('android:enableOnBackInvokedCallback="true"', manifest)
        self.assertIn("registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback)", self.source)
        self.assertIn("unregisterOnBackInvokedCallback(backCallback)", self.source)
        self.assertIn("public void onBackPressed() {\n        handleAppBack();", self.source)
        self.assertIn("window.TorahPodHandleBack()", self.source)
        self.assertIn("moveTaskToBack(true)", self.source)

    def test_destroyed_webview_clears_only_the_mirrored_notification(self):
        service = Path(
            "android-wrapper/src/com/torahpod/app/NativeAudioService.java"
        ).read_text(encoding="utf-8")
        self.assertIn("ACTION_ACTIVITY_DISMISSED", self.source)
        self.assertIn("ACTION_ACTIVITY_DISMISSED", service)
        self.assertIn(
            "ACTION_ACTIVITY_DISMISSED.equals(action)",
            service,
        )
        self.assertIn("else if (player == null)", service)

    def test_native_playback_obeys_audio_focus_and_noisy_route_changes(self):
        service = Path(
            "android-wrapper/src/com/torahpod/app/NativeAudioService.java"
        ).read_text(encoding="utf-8")
        self.assertIn("new AudioFocusRequest.Builder", service)
        self.assertIn("setWillPauseWhenDucked(true)", service)
        self.assertIn("requestAudioFocus()", service)
        self.assertIn("abandonAudioFocus()", service)
        self.assertIn("AudioManager.ACTION_AUDIO_BECOMING_NOISY", service)
        self.assertIn("registerNoisyReceiver()", service)
        self.assertIn("unregisterNoisyReceiver()", service)
        self.assertIn("pauseForAudioFocusLoss(true)", service)
        self.assertIn('sendHtmlControl("ended")', service)
        self.assertIn('sendHtmlControl("seekBy", deltaSeconds)', service)
        self.assertIn(".addAction(rewindAction)", service)
        self.assertIn(".addAction(forwardAction)", service)
        self.assertIn('payload.put("seconds", intent.getIntExtra(NativeAudioService.EXTRA_SECONDS, 0))', self.source)


if __name__ == "__main__":
    unittest.main()
