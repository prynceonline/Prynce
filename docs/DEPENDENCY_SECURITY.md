# ACTIVE dependency security status

Last reviewed: 2026-12-09

## Confirmed findings

The OSV-Scanner run on the earlier pull-request snapshot reported 23 advisories across two npm packages:

- `minimatch 11.0.9`: one low-severity advisory, fixed in 11.0.10.
- `tar 7.5.24`: 22 advisories, with fixes in the 8.0.x line (one requires 8.0.2).

The current development-branch lockfile has `minimatch 11.0.12`, which is beyond the reported fixed version. This is a source-level remediation candidate, not a verified clean scan: rerun OSV-Scanner on the current branch before closing the finding.

## Remaining tar dependency

The current lockfile resolves `tar 7.5.24` through `@capacitor/cli 8.6.2`, whose published 8.6.3 package metadata still declares `tar: ^7.5.3`. The tar 8.x major changes its API, so forcing it through npm overrides would bypass the upstream compatibility range and risks breaking Capacitor template extraction and packaging.

The Capacitor upstream main-branch CLI manifest has moved to `tar: ^8.0.2` and requires Node.js 24 or newer. However, an unreleased/default-branch manifest is not sufficient proof that a tagged, published Capacitor release has adopted that dependency. Do not pin to an untagged source snapshot or silently override the dependency.

## Safe remediation path

1. Keep the existing Capacitor 8.6.x dependency set intact for now.
2. Verify the current lockfile's `minimatch` finding with a fresh OSV scan.
3. Track a published Capacitor release whose CLI officially supports `tar 8.0.2+` and the project's supported Node version.
4. Upgrade the Capacitor toolchain as a coordinated, tested change (CLI, core, Android/iOS packages, Node and Android build environment), then run web, PWA, Android, and emulator checks.
5. Do not merge or deploy while the tar advisory remains unresolved unless the owner explicitly accepts the documented residual risk.

## CI approval note

Some pull-request workflow runs were created by `github-actions[bot]` and finished with GitHub's `action_required` conclusion. This is an approval gate, not a successful or failed test result. A repository maintainer must approve the pending workflow runs in the PR before their results can be trusted. Do not treat these runs as passed.

## Scope

These are development dependencies used by the Capacitor CLI. The scan identifies vulnerable packages in the repository's dependency tree; it does not by itself establish that a production user's browser session or deployed web app is remotely exploitable.
