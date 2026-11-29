# Install ACTIVE on your device

ACTIVE is available worldwide as a responsive website. Open **https://prynceonline.github.io/Prynce/** in a modern browser on a phone, tablet, laptop, desktop or supported smart display. Browsing the catalogue does not require an app-store account.

## Android phones and tablets
Open ACTIVE in Chrome. Use the browser menu and select **Install app** or **Add to Home screen** when offered. Confirm the prompt. Other Android browsers may create a shortcut rather than a fully packaged WebAPK. A native Android APK is a separate distribution channel and must be signed, security-checked and tested before public release.

## iPhone and iPad
Open ACTIVE in Safari (or a supported iOS browser), tap **Share**, choose **Add to Home Screen**, enable **Open as Web App** if shown, then tap **Add**. This installs the web app experience. A native iOS app requires Apple signing, App Store Connect and Apple's review/approval.

## Windows
Open ACTIVE in Microsoft Edge or Google Chrome. Select the install icon in the address bar or open the browser menu and choose **Apps → Install this site as an app** (wording varies). Confirm the installation. Firefox can open and bookmark the site but does not currently offer the same manifest-based desktop PWA installation flow.

## macOS
In Safari 17 or later, choose **File → Add to Dock**. Alternatively, in Chrome or Edge, use the browser's Install option. Native macOS installers require platform-specific signing and notarization.

## Linux
Open ACTIVE in Chromium or another modern browser. If an Install option is offered, select it. Otherwise bookmark the site and use it directly. Dedicated Linux packages such as AppImage, Flatpak or DEB would be separate deliverables and must be built for supported CPU architectures.

## Smart TVs, consoles and other connected devices
Use the device's supported browser to open the ACTIVE website. Some TV browsers have limited JavaScript, storage, input or PWA support; on those devices ACTIVE remains a website where the browser is compatible. A native TV or console app requires a separate platform-specific build and approval process.

## What “universal” means
- The public website is the broadest compatibility layer: users can open it wherever a modern browser is available.
- A PWA can be installed only where the browser and operating system support the relevant installation experience.
- Native Android, iOS, Windows, macOS and Linux packages are different builds, signatures and release channels. One binary cannot run on every operating system or CPU architecture.
- Store approval, device policy, parental controls, administrator policy, hardware support and security protections cannot be bypassed or guaranteed away.
- ACTIVE will show only verified packages and honest compatibility information. It will never describe a browser shortcut as a native APK or claim that an untested package works on every device.

## Current release gates
- Public website/PWA: available.
- Android debug APK: test artifact only; not an approved public production installer.
- Signed Android candidate: requires protected signing secrets and exact-artifact physical-phone QA.
- iOS native distribution: requires Apple signing and review.
- Windows/macOS/Linux native installers: not yet published; platform-specific builds, signing and testing remain separate work.
- Smart TV and console native apps: not yet published.

Official platform references:
- MDN PWA installation: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_Installable
- Capacitor supported targets and setup: https://capacitorjs.com/docs/getting-started/environment-setup
- Tauri desktop/mobile distribution: https://tauri.app/distribute/
