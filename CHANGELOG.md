# Changelog

## 0.1.3 (2 January 2027)
- Fixed Windows staging ACL inheritance in the shared installer for both adapters. Ordinary Windows directory creation inherits destination policy; POSIX staging remains private.
- Preserved same-filesystem activation, verified integrity, locking, backup recovery and rollback. New installs and updates receive inherited destination permissions; prior backups retain their original ACLs.
- Added both-host lifecycle, interrupted-update recovery and Windows DACL regression checks. No additional permissions are granted and no sandbox protections are disabled.

## 0.1.2 — repository source snapshot (2 January 2027)
- Consolidated five previously created demos, their source, synthetic fixtures, tests and reproducible HTMLs.
- Added host onboarding (CLAUDE.md, AGENTS.md), documentation and unified repository verifier.
- Made release builder consume the checked-in integrity manifest without needing a Git checkout; explicit developer refresh uses Git allowlist.
- Corrected installer path assertions to compare canonical paths (including Windows 8.3 aliases and macOS symlinked temporary directories), preserve the generic-root symlink rejection test; CI now reports all platforms independently.
- Canonical Skill and portable installer unchanged from 0.1.2. No new creative scenes, license, native model E2E claim or tagged release.

## 0.1.2 — constructor
- Five-profile intake, strict private brief, deterministic routing and optional terminal intake.
- Exact AI draft approval gate; music preference metadata. Router does not render.
- Later external examples: Heart of Words, Heart of Pieces, Love Universe, Endless Love.

## 0.1.1
- Scene scheduler lifecycle, pause/resume/render, quality caps, elapsed clock, resize observation and tests.
- Bloom of Words external demo; native model invocation unconfirmed.

## 0.1.0
- Canonical LOVE Skill, portable instructions, schemas, registry, neutral starters and installer.
- Native Codex discovery only; no confirmed model invocation.
