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

# Verify the APK before it reaches a phone. Prefer an explicitly supplied tool,
# then PATH, then the newest installed Android SDK Build-Tools version.
SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
APKSIGNER="${APKSIGNER:-$(command -v apksigner || true)}"
AAPT="${AAPT:-$(command -v aapt || true)}"
if [[ -z "$APKSIGNER" && -n "$SDK_ROOT" && -d "$SDK_ROOT/build-tools" ]]; then
  APKSIGNER="$(find "$SDK_ROOT/build-tools" -maxdepth 2 -type f -name apksigner -print | sort -V | tail -n 1)"
fi
if [[ -z "$AAPT" && -n "$SDK_ROOT" && -d "$SDK_ROOT/build-tools" ]]; then
  AAPT="$(find "$SDK_ROOT/build-tools" -maxdepth 2 -type f -name aapt -print | sort -V | tail -n 1)"
fi
if [[ -z "$APKSIGNER" || ! -x "$APKSIGNER" ]]; then
  echo "Android apksigner is required. Install Android SDK Build-Tools or set APKSIGNER." >&2
  exit 2
fi
if [[ -z "$AAPT" || ! -x "$AAPT" ]]; then
  echo "Android aapt is required. Install Android SDK Build-Tools or set AAPT." >&2
  exit 2
fi

"$APKSIGNER" verify --verbose --print-certs "$APK_PATH" > "$OUT_DIR/apk-signature-verification.txt"
SIGNER_SHA256="$(sed -n 's/.*Signer #1 certificate SHA-256 digest: //p' "$OUT_DIR/apk-signature-verification.txt" | head -n 1 | tr -d ':' | tr '[:lower:]' '[:upper:]')"
if [[ ! "$SIGNER_SHA256" =~ ^[A-F0-9]{64}$ ]]; then
  echo "APK signature verification did not produce a valid signer SHA-256 fingerprint." >&2
  cat "$OUT_DIR/apk-signature-verification.txt" >&2
  exit 7
fi

BADGING="$("$AAPT" dump badging "$APK_PATH")"
APK_PACKAGE="$(printf '%s\n' "$BADGING" | sed -n "s/^package: name='\\([^']*\\)'.*/\\1/p" | head -n 1)"
APK_VERSION_CODE="$(printf '%s\n' "$BADGING" | sed -n "s/^package:.*versionCode='\\([^']*\\)'.*/\\1/p" | head -n 1)"
APK_VERSION_NAME="$(printf '%s\n' "$BADGING" | sed -n "s/^package:.*versionName='\\([^']*\\)'.*/\\1/p" | head -n 1)"
if [[ "$APK_PACKAGE" != "$PACKAGE_ID" || -z "$APK_VERSION_CODE" || -z "$APK_VERSION_NAME" ]]; then
  echo "APK package identity or version metadata is invalid (expected $PACKAGE_ID)." >&2
  exit 8
fi
{
  printf 'Package ID: %s\nVersion code: %s\nVersion name: %s\n' "$APK_PACKAGE" "$APK_VERSION_CODE" "$APK_VERSION_NAME"
  printf 'Signing certificate SHA-256: %s\n' "$SIGNER_SHA256"
} | tee "$OUT_DIR/apk-metadata.txt"

ADB=(adb)
if [[ -n "$SERIAL" ]]; then ADB+=( -s "$SERIAL" ); fi
DEVICE_STATE="$("${ADB[@]}" get-state 2>/dev/null || true)"
if [[ "$DEVICE_STATE" != "device" ]]; then
  echo "No authorized Android device. Enable Developer options and USB debugging, then accept the RSA prompt." >&2
  "${ADB[@]}" devices -l || true
  exit 3
fi
DEVICE_MODEL="$("${ADB[@]}" shell getprop ro.product.manufacturer | tr -d '\r') $(" ${ADB[@]}" shell getprop ro.product.model | tr -d '\r')"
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
Verified package: $APK_PACKAGE ($APK_VERSION_NAME / $APK_VERSION_CODE)
Signing certificate SHA-256: $SIGNER_SHA256
Evidence saved in: $OUT_DIR
This is a smoke test, not full compatibility certification. Manually verify sign-in, search, app details,
save/favourite, navigation, network loss/recovery, permissions, back button and accessibility.
EOF
