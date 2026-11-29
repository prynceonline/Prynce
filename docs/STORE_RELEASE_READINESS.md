# ACTIVE — Store release readiness

Last reviewed: 2026-11-29

## Release channels

ACTIVE has two distinct distribution channels:

1. **Google Play / Apple App Store native apps:** curated app discovery, publisher information, safe website links, search, saved listings, and developer-facing account features. These builds must not download or install third-party APKs or executable app packages.
2. **ACTIVE public website:** the broader web catalogue and private developer submission pipeline. Any future public APK distribution remains separate from the store-distributed native apps and must use verified, moderated releases with clear publisher identity and provenance.

Google Play policy prohibits apps that let users install other apps on devices and restricts executable-code downloads from outside Google Play. Apps that provide access to other apps or software without installation are still subject to Google Play policies and may receive additional review. All catalogue entries, publisher links, descriptions, screenshots and user-submitted content must be moderated. See:
- https://support.google.com/googleplay/android-developer/answer/16559646
- https://support.google.com/googleplay/android-developer/answer/10146128

Apple's review rules require meaningful app functionality, not merely a repackaged website. Guideline 4.2.2 expressly treats catalogs differently from ordinary link aggregators, but approval is not guaranteed; ACTIVE must deliver a useful, native-feeling discovery experience and comply with privacy, content-rights and safety rules. See:
- https://developer.apple.com/app-store/review/guidelines/

## Current repository and native build setup

- Repository: https://github.com/prynceonline/Prynce
- Public web catalogue: https://prynceonline.github.io/Prynce/
- Capacitor app ID: `com.prynce.active`
- Display name: `ACTIVE by PRYNCE`
- Capacitor major version: 8
- Android target SDK toolchain in CI: Android 16 / API 36
- iOS simulator CI: macOS 26 runner with Xcode 26+
- Existing website and debug APK pipelines remain separate from store-release workflows.

## Store build workflows

### Android signed App Bundle

Workflow: `.github/workflows/android-store-release.yml`

Manual workflow only. Requires these GitHub Actions repository secrets:
- `ACTIVE_ANDROID_KEYSTORE_BASE64`
- `ACTIVE_ANDROID_KEYSTORE_PASSWORD`
- `ACTIVE_ANDROID_KEY_ALIAS`
- `ACTIVE_ANDROID_KEY_PASSWORD`
- `ACTIVE_PLAY_SERVICE_ACCOUNT_JSON` (only when enabling internal testing upload)

The workflow builds a signed `.aab`, calculates SHA-256 and stores the artifact. It can optionally upload the bundle to Google Play's internal testing track using the open-source Fastlane Supply tool. Enabling that option requires the `ACTIVE_PLAY_SERVICE_ACCOUNT_JSON` secret and a Play Console service account with release permissions. It targets the internal testing track only; it does not publish a production release. The keystore must be backed up securely by the owner. Never commit the keystore or passwords. Do not rotate or replace the upload key without a planned Play Console key-management process.

### iOS simulator validation

Workflow: `.github/workflows/ios-store-readiness.yml`

Builds the Capacitor iOS target on macOS/Xcode without signing. This validates compilation only.

### iOS signed App Store IPA

Workflow: `.github/workflows/ios-store-release.yml`

Manual workflow only. Requires these protected GitHub Actions secrets:
- `ACTIVE_IOS_CERTIFICATE_BASE64` — Apple Distribution `.p12` encoded as base64
- `ACTIVE_IOS_CERTIFICATE_PASSWORD` — password protecting the `.p12`
- `ACTIVE_IOS_PROVISIONING_PROFILE_BASE64` — App Store distribution provisioning profile encoded as base64
- `ACTIVE_APPLE_TEAM_ID` — the owner's Apple Developer Team ID

It creates a signed IPA and SHA-256 checksum artifact. It can optionally upload that IPA to TestFlight using the open-source Fastlane Pilot tool. Enabling that option requires `ACTIVE_APP_STORE_CONNECT_KEY_ID`, `ACTIVE_APP_STORE_CONNECT_ISSUER_ID`, and `ACTIVE_APP_STORE_CONNECT_PRIVATE_KEY_BASE64`. The owner must create the app record and authorize the API key. Signing material is installed temporarily on the hosted macOS runner and removed at the end. TestFlight is a beta-testing channel, not the public App Store release.

## Current platform requirements checked 2026-11-29

### Google Play

- New apps and updates submitted from 2026-08-31 must target Android 16 / API 36 or higher (subject to Google's stated exceptions).
- New apps are published as Android App Bundles (`.aab`).
- New personal developer accounts created after 2023-11-13 must complete a closed test with at least 12 testers opted in continuously for 14 days before applying for production access.
- Current listed registration fee: US$25 one time.
- Developer identity and contact verification are required.
- Store listing, privacy policy, Data safety, app access, content rating, target audience, ads declaration and app review details must be completed accurately.

Official sources:
- https://support.google.com/googleplay/android-developer/answer/11926878
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://support.google.com/googleplay/android-developer/answer/6112435

### Apple App Store

- Capacitor iOS builds require macOS and Xcode; Capacitor 8 requires Xcode 26 or later.
- Since 2026-04-28, App Store Connect uploads must use Xcode 26 or later with the iOS 26 SDK or later.
- App Store distribution requires Apple Developer Program membership, currently US$99 per year.
- A complete privacy disclosure, age rating, product page, app review notes, working backend and demo access where login is required are necessary.
- App Review can reject apps that are incomplete, unstable, thin website wrappers, or primarily link aggregators. The catalog exception does not guarantee approval.

Official sources:
- https://capacitorjs.com/docs/getting-started/environment-setup
- https://developer.apple.com/news/upcoming-requirements/
- https://developer.apple.com/programs/
- https://developer.apple.com/app-store/review/guidelines/

## Remaining release gates

1. Confirm the iOS simulator workflow succeeds on the current commit.
2. Confirm Android app targetSdkVersion is 36 in the generated native project and validate the AAB workflow after owner configures signing secrets.
3. Configure the Apple signing secrets and validate the signed IPA workflow on the owner's Apple Developer account.
3. Create and secure the Android upload keystore; save a protected offline backup.
4. Complete native store UX and policy review; ensure APK download controls are web-only.
5. Complete server-side APK verification, malware scanning strategy, moderation and audit trail for the separate website distribution channel.
6. Verify the in-app account deletion flow and external web deletion page with a disposable developer account; complete and publish the privacy policy, terms and monitored support contact.
7. Prepare icons, screenshots, feature graphic, app descriptions, content rating, Data safety / privacy disclosures and reviewer instructions.
8. Test on physical Android and Apple devices; fix accessibility, performance, offline/network and account flows.
9. Owner completes Google Play and Apple developer registrations and submits builds for review.

## Account deletion work added 2026-11-29

- In-app deletion control is available in the signed-in Developer Hub and requires the user to type `DELETE`.
- External deletion page: `https://prynceonline.github.io/Prynce/delete-account.html` (must be verified on the latest Pages deployment and tested with a disposable account).
- Server-side `active-delete-account` Edge Function verifies the caller's JWT, removes private APK objects associated with the authenticated developer, and deletes that developer's Supabase Auth account; linked profile, submission and upload metadata rows cascade on user deletion.
- Moderation audit records retain a pseudonymous actor snapshot while the live user reference is detached.
- Public privacy page is a draft until the owner supplies a monitored contact address and confirms the publisher legal identity.

## Do not claim yet

- ACTIVE is not published on Google Play or the Apple App Store.
- The Android debug APK is not a production release.
- The signed AAB workflow cannot run until protected signing secrets are configured.
- The iOS simulator build is not a signed IPA and cannot be submitted to App Store Connect.
- Store approval is controlled by Google and Apple and cannot be guaranteed.
