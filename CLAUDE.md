# Claude Code instructions for LOVE

You are extending/authoring a portable Agent Skill, not implementing a single fixed romantic site. Canonical source: [skills/love/SKILL.md](skills/love/SKILL.md). Read it first, then follow referenced constructor, workflow, personalization, design, development, media, quality and registry documents. Do not copy the full workflow into the adapter.

## Activation
From the repository root run `python love_skill.py install claude-code --scope project --project .` if not already installed; inspect status before changing an existing installation. Reopen session, use `/love`. If native discovery is unavailable, follow explicit manual canonical activation and report that distinction. Do not claim a successful model turn based on files alone.

## First response to a bare /love
Present the five creative profiles (Heart of Words, Heart of Pieces, Bloom of Words, Love Universe, Endless Love) with distinct descriptions. Collect missing choices in concise steps: phrase and languages, optional names/palette, optional letter (none, own text or AI draft with exact approval), then music preference (silent or three original romantic moods, or authorized local audio). Never require a letter or music. Do not start rendering until the brief passes the canonical constructor gate. If the user supplies all necessary choices, skip redundant questions.

## When creating sites
- Treat user's profile choice as binding. Review [profiles.json](skills/love/assets/profiles.json) and [demos/README.md](demos/README.md). All five examples exist here; core `planned` is NOT an absence of external examples and `sceneGenerated: false` is accurate routing metadata.
- Read [constructor instructions](skills/love/references/constructor.md); collect only missing information. Validate and route private brief with installed scripts. Stop if status is not `ready-for-plan` (especially AI letter draft/approval). Do not generate in bypass of the Skill or substitute Bloom for another profile.
- Read matching demo's architecture/source only as helpful creative reference. Use appropriate modules from the registry; independently design new scenes. Reuse tested motion/reveal/config patterns, not unrelated layouts. Keep user output outside this repository and installed Skill. Do not modify these synthetic demos unless asked.
- Use no protected music, external tracks, unauthorized media, telemetry or automatic publication. No personal material in Git. Original audio is future work; mood choice is metadata.
- Maintain editable configs, keyboard, pause/replay, low quality, reduced motion, opaque root, semantic fallback, mobile layout. Run build, tests, installed static checker and actual browser QA. Report not-run checks honestly.

## When developing the repository
Read [architecture](docs/ARCHITECTURE.md), [contribution guide](docs/CONTRIBUTING.md) and [status](docs/STATUS.md). Work in a clean branch if Git exists, avoid duplicated core, keep semantic versioning and update manifests only after reviewing/staging exact files. Run `python tools/repo.py verify` before delivery. Never push or publish without owner authorization. Native Claude E2E is still unverified; run it only when an appropriate authorized runtime exists. Do not equate unit tests, discovery or reproduction of demos with model E2E.
