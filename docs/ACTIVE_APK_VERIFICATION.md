# ACTIVE private APK verification

This is a quarantine-stage verification workflow. It does not approve, publish, or expose an APK.

## Tools used

- Android SDK Build Tools `apksigner`: verifies the APK's Android signing structure and reports the signer certificate SHA-256.
- Android SDK Build Tools `aapt`: reads the package ID and version metadata.
- `unzip`: checks archive integrity.
- ClamAV: scans the APK against the runner's updated malware signatures.
- `sha256sum`: calculates the release artifact checksum.
- GitHub Actions: runs the checks on an ephemeral hosted runner and stores the report as a short-retention artifact.

## Run the verification

1. In Supabase Storage, create a **short-lived signed download URL** for the private object in the `active-app-releases` bucket. Do not make the bucket public.
2. In the GitHub repository settings, add or update the Actions repository secret named `ACTIVE_APK_SIGNED_URL` with that URL. Never paste the URL into workflow inputs, source code, issues, or logs.
3. Open **Actions → ACTIVE private APK verification → Run workflow**.
4. Optionally supply the expected package ID from the approved developer submission and the expected signer certificate SHA-256 from the previous trusted release. Either mismatch rejects the candidate.
5. Inspect the job result and download the `active-apk-verification-report` artifact.

The signed URL must remain valid long enough for the hosted runner to start and download the file. Remove or replace the repository secret after the run.

## Interpretation and limitations

A passing result means the archive is readable, Android signature verification succeeds, package metadata is readable, the expected package ID (if supplied) matches, and ClamAV reports no detection using its current signatures. The report includes SHA-256 and the signer certificate fingerprint for later comparison.

This is **not** a guarantee that an app is safe. ClamAV can miss malware; APK static analysis, permission review, dependency review, dynamic sandbox testing, and human approval are still required. Supply the previous trusted signer fingerprint on updates to enforce signing-key continuity; if omitted, the workflow records the fingerprint but cannot compare it to an earlier release.

The workflow intentionally does not update Supabase rows or make a release public. Publication remains a separate, authenticated server-side action after verification and review.
