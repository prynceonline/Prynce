# ACTIVE dependency security status

Last reviewed: 2026-12-09

## Confirmed findings

The OSV-Scanner run on the earlier pull-request snapshot reported 23 advisories across two npm packages:

- `minimatch 11.0.9`: one low-severity advisory, fixed in 11.0.10.
- `tar 7.5.24`: 22 advisories, with fixes in the 8.0.x line (one requires 8.0.2).

The current development-branch lockfile has `minimatch 11.0.12`. A fresh OSV scan of the current pull-request snapshot no longer reports minimatch; that finding is cleared for this lockfile snapshot.

## Remaining tar dependency

The current lockfile resolves `tar 7.5.24` through `@capacitor/cli 8.6.2`. The fresh OSV scan reports 22 known vulnerabilities (21 high, one medium) in this single package. Capacitor's published 8.6.3 package metadata still declares `tar: ^7.5.3`. The tar 8.x major changes its API, so forcing it through npm overrides would bypass the upstream compatibility range and risks breaking Capacitor template extraction and packaging.

Capacitor upstream issue [#8762](https://github.com/ionic-team/capacitor/issues/8762) independently reports the same tar 7.x dependency problem, including on the 9.1.1 CLI line. The current Capacitor upstream main-branch CLI manifest has moved to `tar: ^8.0.2` and requires Node.js 24 or newer. The versioned 8.6.3 package manifest still uses tar 7.x, and the 9.1.1 tag's manifest inspected during this review also still declares tar 7.x. Therefore, do not assume the newer main-branch manifest is available in a tagged, published release; do not pin to an untagged source snapshot or silently override the dependency.

## Applied compatibility fix

A separate experiment branch, `experiment/active-capacitor-tar8-compat`, tested a narrowly scoped npm override:

```json
{
  "overrides": {
    "@capacitor/cli": {
      "tar": "^8.1.5"
    }
  }
}
```

The experiment passed on the existing Capacitor 8.6.2 toolchain using Node 22.14.0:

- npm dependency resolution and clean `npm ci`
- confirmed the resolved CLI tar package is 8.1.5 (8.x, not 7.x)
- unit tests and production Vite build
- `npx cap add android` template extraction
- `npx cap sync android`

The experiment lockfile changed only the `tar` package and its obsolete 7.x-only transitive dependencies; the Capacitor CLI and app runtime versions remained unchanged. The scoped override and exact tested lockfile are now applied to the ACTIVE development branch. This is a compatibility test result, not yet proof that the current branch's OSV scan is clean; the fresh OSV scan must confirm the advisory set is cleared.

If a later Capacitor release adopts tar 8 natively, remove the override after verifying the published release and regenerating the lockfile.

## CI approval note

Some pull-request workflow runs were created by `github-actions[bot]` and finished with GitHub's `action_required` conclusion. This is an approval gate, not a successful or failed test result. A repository maintainer must approve the pending workflow runs in the PR before their results can be trusted. Do not treat these runs as passed.

## Scope

These are development dependencies used by the Capacitor CLI. The scan identifies vulnerable packages in the repository's dependency tree; it does not by itself establish that a production user's browser session or deployed web app is remotely exploitable.
