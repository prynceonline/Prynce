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

1. Deploy the `active-create-apk-verification-url` and `active-record-apk-verification` Edge Functions and apply the verification evidence migration.
2. Set the same high-entropy random `ACTIVE_VERIFICATION_WEBHOOK_SECRET` in Supabase Edge Function secrets and GitHub Actions repository secrets.
3. Open **Actions → ACTIVE private APK verification → Run workflow** and enter the exact private upload row UUID.
4. Optionally supply the expected package ID from the reviewed developer submission and the expected signer certificate SHA-256 from the previous trusted release. Either mismatch rejects the candidate.
5. The URL broker looks up the upload row, confirms it is pending and that its storage path belongs to the developer, then generates a 10-minute signed URL for that exact private object. The workflow downloads it and checks the downloaded byte count against the database row.
6. Inspect the job result and download the `active-apk-verification-report` artifact.

No permanent signed URL is stored in GitHub secrets. The short-lived URL is masked in workflow logs and passed only between steps in the same job.

## Interpretation and limitations

A passing result means the archive is readable, Android signature verification succeeds, package metadata is readable, the expected package ID (if supplied) matches, and ClamAV reports no detection using its current signatures. The report includes SHA-256 and the signer certificate fingerprint for later comparison.

This is **not** a guarantee that an app is safe. ClamAV can miss malware; APK static analysis, permission review, dependency review, dynamic sandbox testing, and human approval are still required. Supply the previous trusted signer fingerprint on updates to enforce signing-key continuity; if omitted, the workflow records the fingerprint but cannot compare it to an earlier release.

The workflow intentionally does not update Supabase rows or make a release public. Publication remains a separate, authenticated server-side action after verification and review.


## Recording evidence in Supabase

The repository now includes a migration, `20261209090000_active_apk_verification_evidence.sql`, and the Edge Function `active-record-apk-verification`. Apply the migration to the ACTIVE Supabase project and deploy that function before expecting reports to appear in the admin dashboard.

Configure the same high-entropy random secret in both places:
- GitHub repository Actions secret: `ACTIVE_VERIFICATION_WEBHOOK_SECRET`
- Supabase Edge Function secret: `ACTIVE_VERIFICATION_WEBHOOK_SECRET`

Also configure GitHub Actions secret `ACTIVE_APK_SIGNED_URL` with a short-lived signed URL for the private APK. Then run the workflow manually with the exact upload row UUID, expected package ID, and (for updates) previous trusted signer fingerprint.

The URL broker and evidence endpoint are protected by the shared webhook secret. The broker binds the private object to the upload UUID and developer folder. The evidence endpoint validates the upload UUID, registered file size, and registered checksum when present, then writes an append-only verification-run record. It does not change the upload's existing approval status, does not change developer submissions, and cannot publish a download. The Admin Review panel displays recorded evidence separately from approval status.

**Important operational check:** the signed URL and upload UUID must refer to the same APK. The current manual workflow accepts them as separate operator-supplied values; confirm the private object path and upload row before starting a run. A future signed-URL broker should generate the URL from the upload UUID server-side to eliminate this operator-matching step.


## Release publication gate

The repository now tracks `supabase/functions/active-release-publish/index.ts`. The publisher requires the **latest** verification attempt for the exact upload to be `passed_checks`, with archive integrity, Android signature verification, ClamAV result, signer fingerprint, and a SHA-256 that matches both the developer upload record and the bytes re-downloaded by the publisher. If the approved submission contains a package ID, the APK package ID must match it. A later failed verification attempt overrides an earlier passing attempt.

The manual workflow now requires an independently confirmed signer certificate SHA-256. Obtain that fingerprint from the app developer or a previously trusted release through a separate trusted channel before running the scan. Do not treat a certificate fingerprint merely extracted from an untrusted APK as proof of developer identity.

The migration that creates `active_app_upload_verification_runs` must be applied before deploying the URL broker, evidence recorder, or gated publisher. Deploy the Edge Functions and configure the shared webhook secret only after the schema is present. Existing uploads without a registered checksum must be re-uploaded through the updated Developer Hub before entering the new verification flow.
