# ACTIVE — free distribution and AI-agent roadmap

Updated: 2026-11-29

## Fastest route to real users without store membership

1. Keep the GitHub Pages web app as the canonical public catalogue.
2. Maintain the Progressive Web App (PWA) manifest and service worker, test install and offline fallback on Android and iOS, and make install instructions visible.
3. Publish signed Android test/release APKs through GitHub Releases only after owner-managed signing is configured. Publish checksums and release notes. Do not imply that GitHub Releases is Google Play.
4. Consider F-Droid only if the owner explicitly chooses to publish ACTIVE's native app source under an accepted free-software licence and the project passes its inclusion policy. F-Droid requires a public source repository, a recognised FOSS licence, compatible dependencies and a source-buildable app. A website wrapper alone is not sufficient.
5. Keep the iPhone PWA route available. Public App Store distribution and TestFlight require Apple Developer Program membership. Apple's free developer account permits development/testing capabilities but not public App Store distribution.
6. Revisit Google Play when the owner is ready for its one-time registration fee, identity verification and any applicable testing gates.

## AI coding agents — open-source options

These are tools the owner or a developer can run; they are not hosted agents that this repository can summon for free without compute/model access.

- OpenHands (MIT): multi-step software engineering agent and self-hostable environment.
- OpenCode (MIT): terminal coding agent with support for local model providers.
- Goose (Apache-2.0): general-purpose developer agent with tool integrations.
- Qwen Code (Apache-2.0): coding agent from the Qwen ecosystem.
- Ollama: local model runtime. Pair with a model whose licence and hardware requirements have been checked.

The agent software may be free while model inference still costs money. A local model avoids per-token API charges but requires sufficient computer memory, storage and compute; do not promise high-end coding performance on low-powered phones.

## Recommended ACTIVE agent team

- Architecture / lead: plan changes and preserve project boundaries.
- Frontend / PWA: responsive UX, installability and offline behavior.
- Android / iOS: Capacitor, SDK, signing and store pipelines.
- QA / security: tests, OSV dependency scans, CodeQL and Supabase policy checks.

The repository's AGENTS.md is the shared instruction contract for compatible agents. It does not by itself install or run those agents.

## Owner decisions still needed

- Whether ACTIVE's own native source may be publicly licensed under an OSI-approved FOSS licence (required for F-Droid main-repository consideration).
- Verified privacy/support email and publisher legal identity.
- Whether and when to fund Google Play and Apple Developer Program memberships.
- Android upload keystore and Apple distribution certificate/profile, stored only as protected repository secrets.
