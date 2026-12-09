#!/usr/bin/env bash
set -euo pipefail

: "${APK_PATH:?Set APK_PATH to the downloaded APK}"
: "${REPORT_PATH:=apk-verification-report.txt}"
: "${EXPECTED_PACKAGE_ID:=}"
: "${EXPECTED_SIGNER_SHA256:?Set EXPECTED_SIGNER_SHA256 to the independently confirmed signing certificate fingerprint}"

report_dir=$(dirname "$REPORT_PATH")
mkdir -p "$report_dir"
fail() { printf 'RESULT=REJECTED\nREASON=%s\n' "$1" | tee "$REPORT_PATH"; exit 1; }

[[ -f "$APK_PATH" ]] || fail "APK file is missing"
size=$(stat -c '%s' "$APK_PATH")
(( size > 0 && size <= 104857600 )) || fail "APK must be between 1 byte and 100 MiB"

unzip -tqq "$APK_PATH" || fail "APK archive integrity check failed"
apksigner verify --verbose --print-certs "$APK_PATH" > "$report_dir/signer-verification.txt" 2>&1 || fail "Android APK signature verification failed"
aapt dump badging "$APK_PATH" > "$report_dir/apk-badging.txt" 2>&1 || fail "Android package metadata could not be read"

package_id=$(sed -n "s/^package: name='\\([^']*\\)'.*/\\1/p" "$report_dir/apk-badging.txt" | head -n 1)
version_code=$(sed -n "s/^package:.* versionCode='\\([^']*\\)'.*/\\1/p" "$report_dir/apk-badging.txt" | head -n 1)
version_name=$(sed -n "s/^package:.* versionName='\\([^']*\\)'.*/\\1/p" "$report_dir/apk-badging.txt" | head -n 1)
[[ -n "$package_id" ]] || fail "Android package ID is missing"
if [[ -n "$EXPECTED_PACKAGE_ID" && "$package_id" != "$EXPECTED_PACKAGE_ID" ]]; then
  fail "Package ID does not match the developer submission"
fi

clamscan --no-summary --infected "$APK_PATH" > "$report_dir/clamav-scan.txt" 2>&1 || {
  scan_status=$?
  if (( scan_status == 1 )); then fail "ClamAV detected a malware signature"; fi
  fail "ClamAV scan could not complete"
}

sha256=$(sha256sum "$APK_PATH" | awk '{print $1}')
signer_sha256=$(sed -n 's/^Signer #1 certificate SHA-256 digest: //p' "$report_dir/signer-verification.txt" | head -n 1 | tr -d ':' | tr '[:upper:]' '[:lower:]')
[[ "$signer_sha256" =~ ^[a-f0-9]{64}$ ]] || fail "APK signer certificate fingerprint is unavailable or malformed"
actual_signer="$signer_sha256"
expected_signer=$(printf '%s' "$EXPECTED_SIGNER_SHA256" | tr -d ':' | tr '[:upper:]' '[:lower:]')
[[ "$expected_signer" =~ ^[a-f0-9]{64}$ ]] || fail "Expected signer fingerprint must be a 64-character SHA-256 hex value"
[[ "$actual_signer" == "$expected_signer" ]] || fail "APK signing certificate does not match the expected signing key"

{
  printf 'RESULT=PASSED_PRELIMINARY\n'
  printf 'PACKAGE_ID=%s\n' "$package_id"
  printf 'VERSION_CODE=%s\n' "${version_code:-unknown}"
  printf 'VERSION_NAME=%s\n' "${version_name:-unknown}"
  printf 'FILE_SIZE_BYTES=%s\n' "$size"
  printf 'SHA256=%s\n' "$sha256"
  printf 'SIGNER_CERTIFICATE_SHA256=%s\n' "$signer_sha256"
  printf 'ARCHIVE_INTEGRITY=passed\n'
  printf 'ANDROID_SIGNATURE=cryptographically_valid\n'
  printf 'CLAMAV_SCAN=clean_at_scan_time\n'
  printf 'NOTE=Automated checks only; not a security guarantee or release approval.\n'
} | tee "$REPORT_PATH"
