# ACTIVE mobile store release checklist

## Current packaging direction

- Shared application: React + Vite.
- Native bridge: Capacitor 8.6.2 (stable).
- Android build: generated in CI with Android Gradle tooling.
- iOS build: generated in CI and compiled for the iOS Simulator with Xcode.
- Source of truth: this repository and its reviewed release history.

## CI checks versus store releases

The mobile build workflow produces an Android **debug APK** and an unsigned iOS **Simulator app**. These are engineering smoke-test artifacts only. They are not signed store releases and must not be uploaded to either store.

## Store-policy functionality gate

ACTIVE must offer a useful, stable and distinctive app experience—not just a thin website wrapper. Before submission, add and test meaningful app-specific features such as native-feeling search and navigation, verified publisher/release details, device compatibility, saved library, release/update history, secure link handling, accessibility and clear offline/error states. Keep the app catalogue accurate and populated with real, permission-cleared apps. Do not submit placeholder listings or pretend in-development projects are downloadable.

Google Play disallows apps with limited functionality and certain website-only webviews. Apple App Review Guideline 4.2 requires an app experience beyond a repackaged website; guideline 4.2.2 has a specific catalog exception, but the app still needs real utility, quality and completeness. Review the current policies before submission.

## Google Play release gate

Before a Play Store release:

1. Confirm the final app name, package ID `com.prynce.active`, publisher identity and support contact.
2. Create and securely back up the Android upload keystore. Never commit it to Git.
3. Configure GitHub Actions secrets for the keystore, keystore password, key alias and key password.
4. Build a signed Android App Bundle (AAB), not a debug APK.
5. Verify target API level, permissions, privacy disclosures, Data safety form, content rating, screenshots, feature graphic and store listing.
6. Test the release on real Android devices and complete any required Play Console closed-testing period.
7. Submit through Play Console and wait for Google's review.

Google Play full distribution currently requires a US$25 one-time developer registration fee. Account verification and testing requirements may apply.

## Apple App Store release gate

Before an App Store release:

1. Confirm the legal seller name, bundle ID, privacy policy, support URL and app metadata.
2. Enrol in the Apple Developer Program.
3. Configure App Store Connect app record and signing credentials securely.
4. Add the required Apple signing certificate, provisioning profile and App Store Connect API key as protected CI secrets.
5. Build and archive a signed iOS device app; a Simulator build is not uploadable.
6. Test on physical iPhone/iPad devices, complete privacy nutrition labels, age rating, screenshots and review notes.
7. Upload through the supported Apple distribution workflow and submit for App Review.

Apple Developer Program membership is generally US$99 per year.

## Security and release rules

- Never put Supabase service-role keys, signing keys, certificates or API private keys in frontend code or Git history.
- Keep APK uploads private until file verification, malware scanning, ownership checks and administrator approval are complete.
- Do not distribute third-party applications without permission.
- Do not make an app download/install another app inside a store-distributed ACTIVE client. The web catalogue may link to separately approved releases.
- Preserve the existing PWA and GitHub Pages deployment while native builds are validated.
