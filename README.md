# ACTIVE — PRYNCE App Discovery & Distribution

ACTIVE is Prynce's public app-discovery platform. It helps people discover approved apps, open official web experiences, and download releases when available.

- **Live website:** https://prynceonline.github.io/Prynce/
- **Source repository:** https://github.com/prynceonline/Prynce
- **Public releases:** https://github.com/prynceonline/Prynce/releases
- **Android release status:** No customer-facing APK is currently approved for download. The previous debug APK is a test artifact, not a supported public release.

## What is live

- Responsive public catalogue with search, categories, device filters and saved-app preferences.
- Supabase PostgreSQL full-text ranked search when the backend is configured, with local catalogue fallback.
- Installable Progressive Web App (PWA), including manifest, service worker, app icon and install shortcuts.
- Developer submission and administrator review interfaces.
- Protected approval workflow that publishes approved submissions into the public catalogue.
- Public catalogue reads restricted to approved records by database policies.
- Sitemap and crawler rules for search-engine discovery.
- Public GitHub Release containing an Android debug APK and its SHA-256 checksum.

**Android download status:** No customer-facing APK is approved for download yet. The earlier debug APK is not a supported release and must not be promoted as a phone installer. The automatic debug-build workflow now retains short-lived CI test artifacts only. The historical Active.1.0 debug release has been converted to a draft so its unverified APK is no longer listed as a public release. The signed-release workflow can create a private signed candidate; it will publish a public APK only when the user explicitly confirms that the exact candidate passed installation and core-flow checks on representative physical Android phones. A build or emulator pass alone is not proof of real-device compatibility or store approval.

## Prynce ecosystem directory
**Published Wix directory:** https://headless-qrwposqgpag-prynceonline-140c.wix-site-host.com/ — a public directory with 35 searchable project cards, category filters and verified project destinations. **Full ACTIVE app on Wix:** https://headless-qrwposqgpag-prynceonline-140c.wix-site-host.com/Prynce/index.html — the production React PWA with its existing Supabase-backed catalogue, saved apps and developer flows. Wix site dashboard: https://manage.wix.com/dashboard/be9fbce4-77d2-4fcc-8d65-866cbf228398. The root directory source is preserved under `wix-directory/`; the full app has a repeatable Wix build workflow at `.github/workflows/active-wix-full-app-build.yml`.


The production Wix PWA uses a dedicated root-scoped `active-pwa-sw.js` worker for its `/Prynce/` install scope. The dependency lockfile also pins the patched `tar` 8.2.2 override; the remediation workflow verified `npm ci`, the production build and **zero npm audit vulnerabilities** before committing the update.

The ACTIVE homepage includes a searchable, device-aware directory of **35 Prynce apps, platforms and project profiles**. Each entry has a distinct lightweight project mark, category, short description and honest availability state. Publisher-supplied artwork can take priority when a verified image URL is available; the built-in lettermarks are original directory identities, not claims that they are official third-party logos.

Projects currently represented:

- PRYNCE ONLINE, PRYNCE ORIGINAL TV, PRYNCE CINEMA, PRYNCE SPORT, PRYNCE NEWS 24, PRYNCE CREATIVE
- SM FOOD, FOOD CONNECT GLOBAL, PRYNCE CHOW
- PRYNCEX, PRYNCE MARKETPLACE, TRUST BUY CENTRAL, PRYNCE E-SHOP, STEP IN JEWELRIES, ACTIVE GLOBAL MARKETPLACE
- ACTIVE HOMEWORK, CHRIST BETHEL SCHOOL MANAGEMENT, GCLA LEARNING APP, PRYNCE ACADEMY / PRYNCE KIDS, PRYNCE BIBLE
- SHOCKER AI, PRYNCE TECHNOLOGY, PRYNCE INTELLIGENCE, PRYNCELAB, GAMEPLUG AI
- RIDERS CONNECT, SAND US DELIVERY, PRYNCE SECURITY, PRYNCE BUSINESS
- ACTIVE MEDIA GHANA, ICGC CONNECT, THE PRYNCE DIARY, WEIJA JUSTICE PORTAL, PRYNCE NEWS SOCIAL HUB, ACTIVE VENOM

Only confirmed website destinations are clickable as live project websites. Other entries remain clearly labelled as project profiles or in-development projects; they do not receive invented website links, ratings, download counts or APK buttons. The static directory is separate from the Supabase approved-app catalogue and does not approve or publish database records.

## Install ACTIVE on a phone now

ACTIVE can be opened and installed as a web app without waiting for Google Play or Apple's App Store:

1. Open https://prynceonline.github.io/Prynce/ in a supported browser.
2. On Android Chrome, open the browser menu and choose **Install app** or **Add to Home screen** when offered.
3. Confirm the install, then open ACTIVE from the phone's home screen.

The wording varies by browser and device. This installs the web app experience; it does not install the Android APK.

## Free/open-source architecture

- **Frontend:** React + Vite.
- **Source control and version history:** GitHub.
- **Build, test and deployment automation:** GitHub Actions.
- **Backend:** Supabase PostgreSQL, Auth and Row Level Security, using the free tier subject to current limits.
- **Search:** PostgreSQL full-text search through a least-privilege RPC; no service-role key in the browser.
- **Android packaging:** Capacitor with Android Studio / Gradle.
- **Quality and security:** Playwright responsive and accessibility checks, Chromium/Firefox/WebKit interaction checks, Android Emulator install/launch/rotation checks across API 26/29/33/36, CodeQL, Gitleaks and dependency scanning.

No paid marketplace builder is required. Hosting, bandwidth, storage and free-tier limits still apply.

## Backend and publishing controls

The Supabase project contains the catalogue, developer submission and review foundations. The ranked search function returns approved catalogue rows. The submission approval function uses SECURITY INVOKER, validates an active administrator, locks the submission row, requires a public summary, writes the approved listing and records an audit event.

Only trusted server-side review operations should approve submissions or publish releases. Never put Supabase service-role credentials, Android signing keys or passwords in frontend code, source files, issues or chat messages.

The latest verified database snapshot had zero approved app listings, zero published database release records and zero submissions. These are backend operational counts, separate from the static project catalogue and the GitHub-hosted ACTIVE debug APK. Do not create fake apps, reviews, downloads or database release records to make the catalogue look populated.

## Android release pipeline

A protected GitHub Actions workflow can build and publish a signed Android APK/AAB after signing material is configured. The repository requires these GitHub Actions secrets:

- ACTIVE_ANDROID_KEYSTORE_BASE64
- ACTIVE_ANDROID_KEYSTORE_PASSWORD
- ACTIVE_ANDROID_KEY_ALIAS
- ACTIVE_ANDROID_KEY_PASSWORD

Add them privately in **Repository → Settings → Secrets and variables → Actions**. Never paste the keystore or passwords into a public issue, commit, or chat message. After configuration, run the signed Android release workflow manually with confirm_release=true and confirm_real_device_qa=false to create a private signed candidate artifact. Install and test that exact candidate on representative physical phones, including supported Android versions, screen sizes, network conditions and core app flows. Only then run the workflow with confirm_real_device_qa=true to permit public release publication. Never share signing keys or passwords in chat.

Debug APKs and iOS simulator builds are test outputs only. They are not customer-facing Android production releases or iOS App Store packages. Do not publish or distribute a candidate APK until it has passed security checks, emulator coverage, signature verification and representative physical-device testing.

## Database migrations

Select the intended Supabase project before applying migrations. For local development:

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push --remote --yes
```

Review migration contents and database targets before applying changes. Keep schema changes in version-controlled migration files.

## Local development

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev
npm run build
npm run test:browser
```

For native Android packaging:

```bash
npm run android:sync
```

## Release checklist

1. Confirm ownership and permission to distribute each app.
2. Review the app submission and public metadata.
3. Build the Android package from source using the protected signing workflow.
4. Scan and test the package; record package ID, version, minimum Android version and SHA-256.
5. Publish the binary as a versioned GitHub Release asset.
6. Submit release metadata for review and publish only after approval.
7. Verify the public listing, download link, checksum and installation on a supported device.

## Project principles

- Keep the public experience simple, fast and mobile-first.
- Preserve existing working features and approved records.
- Never fabricate apps, ratings, reviews, download counts or release assets.
- Keep all credentials private and use least-privilege access.
- Prefer free and open-source tools; do not add paid services without explicit approval.
