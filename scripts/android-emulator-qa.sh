#!/bin/sh
set -eu

API_LEVEL="${1:?Android API level is required}"

# Resolve the generated APK without assuming a Gradle output root.
APK="$(find "$GITHUB_WORKSPACE" -type f -path "*/build/outputs/apk/debug/*.apk" -name "*.apk" -print -quit)"
if [ -z "$APK" ] || [ ! -s "$APK" ]; then
  echo "::error::No non-empty debug APK was found under the workspace."
  find "$GITHUB_WORKSPACE" -type f -path "*/build/outputs/apk/*" -print || true
  exit 1
fi

echo "Installing QA APK: $APK"
adb install -r "$APK"
adb shell monkey -p com.prynce.active 1
sleep 12

# Confirm the installed package remains the foreground app.
adb shell dumpsys activity activities > /tmp/active-activities.txt
grep -E 'mResumedActivity|topResumedActivity' /tmp/active-activities.txt | grep -q 'com.prynce.active'

# Check that the WebView exposed the ACTIVE interface to Android accessibility.
adb shell uiautomator dump /sdcard/active-window.xml >/dev/null
adb pull /sdcard/active-window.xml /tmp/active-window.xml >/dev/null
grep -qi 'ACTIVE' /tmp/active-window.xml

# Rotate to landscape and verify the app remains foreground and alive.
adb shell settings put system accelerometer_rotation 0
adb shell settings put system user_rotation 1
sleep 4
adb shell dumpsys activity activities > /tmp/active-landscape-activities.txt
grep -E 'mResumedActivity|topResumedActivity' /tmp/active-landscape-activities.txt | grep -q 'com.prynce.active'

# Return to portrait and capture evidence for this Android API level.
adb shell settings put system user_rotation 0
sleep 3
mkdir -p artifacts/android-emulator
adb exec-out screencap -p > "artifacts/android-emulator/active-api-${API_LEVEL}.png"

# Fail on a fatal native or WebView process crash during this test.
adb logcat -d -t 12000 > "artifacts/android-emulator/logcat-api-${API_LEVEL}.txt"
if grep -E 'FATAL EXCEPTION|Fatal signal [0-9]+|Process: com\.prynce\.active' "artifacts/android-emulator/logcat-api-${API_LEVEL}.txt"; then
  echo "::error::ACTIVE crashed on Android API ${API_LEVEL}"
  exit 1
fi

echo "ACTIVE Android API ${API_LEVEL} emulator QA completed."
