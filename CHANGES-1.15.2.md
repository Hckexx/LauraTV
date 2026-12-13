# LauraTV 1.15.2 · Startup reliability and UI polish

- Added a 5-second fail-open watchdog to the mandatory-update gate. If the release-policy check stalls after the JavaScript app has started, LauraTV opens instead of remaining on its custom “Checking for updates” screen. A confirmed cached mandatory update remains enforced, and a late valid network response can still present a required update.
- Added theme-change subscriptions so the floating tab bar refreshes its active accent immediately when a profile theme is selected.
- Kept the existing profile layout, appearance presets, warning modal and maintenance-screen visual redesign while tightening startup behavior.
- Clarified standalone build instructions: debug builds require Metro; use a release APK for installation and testing without Metro.
- Bumped app version to 1.15.2 and Android versionCode to 19.

## Important distinction
If the **native Android splash image** stays visible because the app is a debug build without a reachable Metro server, JavaScript has not started, so a React-level timeout cannot dismiss it. Build/install a release APK for standalone use. If the app reaches LauraTV’s custom “Checking for updates…” screen and remains there, the new watchdog addresses that case.
