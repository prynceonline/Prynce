# ACTIVE physical Android device QA

This stage is separate from emulator QA. A passing emulator matrix does **not** count as physical-phone testing.

## Current release gate

- Public web/PWA: deployed.
- Android emulator matrix: automated in GitHub Actions.
- Physical Android phones: **not yet verified** until the exact signed candidate has been installed and exercised on representative real devices.
- Public signed APK: blocked until physical-device evidence and explicit release approval are complete.

## CI workflow safety check

Changes under `.github/workflows/` now trigger the pinned open-source `rhysd/actionlint` 1.7.12 container. It checks GitHub Actions workflow syntax, expressions, and embedded shell commands. A successful commit is not itself proof that this new check passed; confirm the corresponding GitHub Actions run before treating the workflow set as validated.

## Free / open-source test stack

1. **Android SDK Platform-Tools (adb)** — install, launch, inspect and collect logs from a USB-connected Android phone.
2. **Android Emulator** — repeatable API-level coverage in CI; useful but not a substitute for physical devices.
3. **Appium 4.0.2 + UiAutomator2 driver 10.4.1** — open-source native Android automation. Both were released 2026-11-27. UiAutomator2 10.x requires Appium 4. Appium server requires Node.js ^22.22.2 or ^24.15.0 or >=26.0.0 and npm >=10. Run Appium Doctor before testing.
4. **Appium Inspector** — inspect the actual device accessibility tree and identify stable UI selectors.
5. **Playwright** — keep the existing Chromium, Firefox and WebKit web interaction suite for browser/PWA coverage.

Official references:
- Appium releases: https://github.com/appium/appium/releases
- Appium system requirements: https://appium.io/docs/en/latest/quickstart/requirements/
- Appium tools / Inspector: https://appium.io/docs/en/latest/ecosystem/tools/
- Android Device Streaming: https://developer.android.com/studio/run/android-device-streaming

## Prepare a real phone

1. Use a personal test phone with a known manufacturer/model and Android version. Start with one lower/mid-range Android phone and one newer phone from a different manufacturer.
2. Enable Developer options, then USB debugging. Connect by USB and accept the phone's RSA authorization prompt.
3. Install Android SDK Platform-Tools and confirm 'adb devices -l' shows the phone as 'device', not 'unauthorized'.
4. Download the **private signed candidate artifact** from the GitHub Actions run. Do not use the historical debug APK or a guessed/public download URL.
5. Run the smoke test below against that exact APK.

## Run the reproducible physical-device smoke test

From the repository root:

    bash scripts/physical-android-device-preflight.sh /absolute/path/to/ACTIVE-release.apk

For multiple connected devices, select the intended serial:

    adb devices -l
    bash scripts/physical-android-device-preflight.sh /absolute/path/to/ACTIVE-release.apk DEVICE_SERIAL

The script records device manufacturer/model, Android release/API, CPU ABI, screen size/density, install result, activity stack, UI hierarchy, screenshot and logcat. It installs with 'adb install -r' so existing app data is not intentionally cleared. It does not upload evidence or publish the APK.

## Required manual checks on each phone

- Install, first launch, close and relaunch.
- Main catalogue loads and remains readable at the phone's actual display size.
- Search and category filters return the expected results.
- Open app details and use the save/favourite interaction.
- Navigation, Android back button and orientation changes.
- Wi-Fi/mobile-data switch, temporary offline state and recovery.
- Permission prompts and denial/retry behaviour where applicable.
- No blank WebView, clipped controls, unreadable text, crash, or unexpected battery/network behaviour.
- Capture device model, Android version, APK SHA-256 and signing-certificate fingerprint with the evidence.

A candidate should pass on at least two real phones from different manufacturers where available, including the oldest Android version the project intends to support. Record failures; do not waive them merely to publish.

## Appium setup for deeper UI automation (optional)

On a workstation with a real phone connected:

    node --version
    npm --version
    npm install --global appium@4.0.2
    appium driver install uiautomator2@10.4.1
    appium driver doctor uiautomator2
    appium

Use Appium Inspector to inspect the real app and build selectors from stable accessibility labels. Add repeatable flows for search, app detail, favourites and back navigation only after confirming the actual rendered UI hierarchy. Do not assume web labels are exposed as native accessibility nodes.


## Exact-artifact candidate-to-public-release sequence

The signed candidate workflow and public publishing workflow are intentionally separate so the APK tested on a real phone is the exact same binary later released. Do not rebuild between testing and publication.

1. In GitHub Actions, run **ACTIVE signed Android candidate build** with `confirm_release=true` and `confirm_real_device_qa=false`. This creates a private signed APK artifact. The four Android signing secrets must already exist in repository Actions secrets.
2. Record that workflow run ID, download its `ACTIVE-android-<label>` artifact, and note the APK SHA-256 from `SHA256SUMS.txt`.
3. Install and test that exact APK on the real phones. Keep device details and screenshots/logs with the candidate hash.
4. In GitHub Actions, run **ACTIVE publish physically tested Android candidate**. Supply the original candidate run ID, the same release label, the tested APK SHA-256, and set `confirm_physical_device_qa=true`.
5. The publisher downloads the artifact from the original run, independently verifies the hash, package ID and Android signature, then publishes that same APK. If the hash differs, it fails closed.

The publisher never rebuilds or re-signs the APK. Never set the physical-device confirmation merely to bypass testing.

## Release decision

Only after the exact signed APK has passed the physical checks:

1. Keep the evidence with the candidate's SHA-256 and signing-certificate fingerprint.
2. Run the signed release workflow on the same source commit.
3. Set 'confirm_release=true' to create a signed candidate.
4. Set 'confirm_real_device_qa=true' only when that exact candidate (same APK hash) has passed real-phone testing and the owner explicitly approves publication.
5. If the signed APK changes, repeat physical testing on the new APK.

Never place keystore files, passwords, signing keys, or private certificates in GitHub source, issue comments, artifacts, or chat messages.
