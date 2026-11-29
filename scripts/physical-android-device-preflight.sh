#!/usr/bin/env bash
# Physical Android smoke test for an exact ACTIVE APK.
# Usage: bash scripts/physical-android-device-preflight.sh /absolute/path/to/ACTIVE.apk [device-serial]
set -euo pipefail
APK_PATH="${1:-}"
SERIAL="${2:-}"
PACKAGE_ID="com.prynce.active"
OUT_DIR="${ACTIVE_QA_OUT:-artifacts/physical-android}"
if [[ -z "$APK_PATH" || ! -s "$APK_PATH" ]]; then echo "Usage: $0 /path/to/ACTIVE.apk [device-serial]" >&2; exit 2; fi
command -v adb >/dev/null || { echo "adb is required (Android SDK Platform-Tools)." >&2; exit 2; }
mkdir -p "$OUT_DIR"
ADB=(adb)
if [[ -n "$SERIAL" ]]; then ADB+=( -s "$SERIAL" ); fi
DEVICE_STATE="$("${ADB[@]}" get-state 2>/dev/null || true)"
if [[ "$DEVICE_STATE" != "device" ]]; then
  echo "No authorized Android device. Enable Developer options and USB debugging, then accept the RSA prompt." >&2
  "${ADB[@]}" devices -l || true
  exit 3
fi
DEVICE_MODEL="$("${ADB[@]}" shell getprop ro.product.manufacturer | tr -d '\r') $("${ADB[@]}" shell getprop ro.product.model | tr -d '\r')"
ANDROID_RELEASE="$("${ADB[@]}" shell getprop ro.build.version.release | tr -d '\r')"
API_LEVEL="$("${ADB[@]}" shell getprop ro.build.version.sdk | tr -d '\r')"
ABI="$("${ADB[@]}" shell getprop ro.product.cpu.abi | tr -d '\r')"
RESOLUTION="$("${ADB[@]}" shell wm size | tr -d '\r')"
DENSITY="$("${ADB[@]}" shell wm density | tr -d '\r')"
printf 'Device: %s\nAndroid: %s (API %s)\nABI: %s\nDisplay: %s; %s\nAPK: %s\n' "$DEVICE_MODEL" "$ANDROID_RELEASE" "$API_LEVEL" "$ABI" "$RESOLUTION" "$DENSITY" "$(basename "$APK_PATH")" | tee "$OUT_DIR/device-info.txt"
sha256sum "$APK_PATH" | tee "$OUT_DIR/apk-sha256.txt"
# Install/update the exact candidate. -r preserves app data.
"${ADB[@]}" install -r "$APK_PATH" | tee "$OUT_DIR/install.txt"
"${ADB[@]}" shell pm path "$PACKAGE_ID" | tee "$OUT_DIR/package-path.txt"
"${ADB[@]}" logcat -c
"${ADB[@]}" shell am force-stop "$PACKAGE_ID" || true
"${ADB[@]}" shell monkey -p "$PACKAGE_ID" 1
sleep 15
"${ADB[@]}" shell dumpsys activity activities > "$OUT_DIR/activities.txt"
if ! grep -q "$PACKAGE_ID" "$OUT_DIR/activities.txt"; then echo "ACTIVE did not appear in the activity stack." >&2; exit 4; fi
"${ADB[@]}" shell uiautomator dump /sdcard/active-window.xml >/dev/null
"${ADB[@]}" pull /sdcard/active-window.xml "$OUT_DIR/ui-hierarchy.xml" >/dev/null
if ! grep -qi 'ACTIVE' "$OUT_DIR/ui-hierarchy.xml"; then echo "ACTIVE text missing from accessibility hierarchy; inspect screenshot and hierarchy." >&2; exit 5; fi
"${ADB[@]}" shell settings put system accelerometer_rotation 0
"${ADB[@]}" shell settings put system user_rotation 1
sleep 4
"${ADB[@]}" shell dumpsys activity activities > "$OUT_DIR/activities-landscape.txt"
grep -q "$PACKAGE_ID" "$OUT_DIR/activities-landscape.txt"
"${ADB[@]}" shell settings put system user_rotation 0
sleep 3
"${ADB[@]}" exec-out screencap -p > "$OUT_DIR/active-home.png"
"${ADB[@]}" logcat -d -t 20000 > "$OUT_DIR/logcat.txt"
if grep -E 'FATAL EXCEPTION|Fatal signal [0-9]+|Process: com\.prynce\.active' "$OUT_DIR/logcat.txt"; then echo "Fatal crash signature detected. Do not approve this candidate." >&2; exit 6; fi
cat <<EOF
Physical-device smoke test completed for $DEVICE_MODEL, Android $ANDROID_RELEASE (API $API_LEVEL).
Evidence saved in: $OUT_DIR
This is a smoke test, not full compatibility certification. Manually verify sign-in, search, app details,
save/favourite, navigation, network loss/recovery, permissions, back button and accessibility.
EOF
