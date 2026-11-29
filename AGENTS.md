# ACTIVE coding-agent instructions

This file is the shared handoff contract for human contributors and compatible coding agents (OpenCode, OpenHands, Goose, Qwen Code, and other tools that read repository instructions).

## Project objective

Build ACTIVE by PRYNCE as a reliable, accessible app-discovery catalogue with a public web/PWA experience and policy-compliant Android and iOS store builds.

## Non-negotiable rules

1. Preserve existing working functionality, approved catalogue records, Supabase data, credentials and deployment configuration.
2. Never delete, rebuild, reset or migrate production data without explicit owner approval and a tested backup/rollback plan.
3. Use free/open-source-capable tooling. Do not introduce paid services, subscriptions, proprietary APIs or usage-billed model dependencies without the owner's explicit approval.
4. Never put secrets, service-role keys, signing keys, passwords, private certificates or user data in source code, logs, commits or pull-request output.
5. Do not install or download third-party APKs from the native Play Store or App Store version. Keep public-web distribution separate from native store builds.
6. Never mark an app submission approved, publish an APK, or expose private storage objects without trusted server-side verification and an authorized admin decision.
7. Never claim a build, deployment, store submission or test passed until the corresponding result has been inspected.
8. Keep user-facing flows simple, mobile-first, accessible and understandable.

## Agent roles

### Lead / architecture agent
- Read this file, README and store release readiness docs before changing code.
- Propose a small, reversible implementation plan.
- Check existing source, workflow and database contracts before editing.
- Coordinate other agents through pull requests; do not overwrite their work.

### Frontend / PWA agent
- Improve catalogue usability, responsive layouts, installability, offline shell and accessibility.
- Preserve the existing visual identity and catalogue content.
- Test install prompts and offline fallback on supported browsers.
- Do not claim native-store functionality from a PWA shortcut.

### Android / iOS release agent
- Preserve Capacitor app ID com.prynce.active.
- Build Android API 36+ and current supported iOS SDK.
- Use owner-managed signing secrets only through protected GitHub Actions secrets.
- Keep store upload steps manual and explicit; internal testing/TestFlight are not public production releases.

### QA / security agent
- Run the production web build and inspect GitHub Actions.
- Run dependency scanning and static analysis.
- Review Supabase RLS, Edge Function JWT validation, private storage and deletion behavior.
- Report findings with file paths, evidence, severity and reproducible steps.
- Never automatically weaken security controls to make a build pass.

## Required completion report

Every task must report:
- Files changed and commit/PR link.
- Tests actually run and exact pass/fail status.
- Security or privacy impact.
- Remaining manual owner actions.
- Rollback approach for risky changes.

## Working style

Prefer small focused commits, pinned and reviewed dependencies, lockfile consistency, and staged delivery. Do not introduce a second backend or hosting platform when the existing GitHub + Supabase architecture already serves the need.
