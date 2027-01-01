# Codex instructions for LOVE

Read [skills/love/SKILL.md](skills/love/SKILL.md) first. The canonical Skill defines workflow; this file only provides repository integration. Read [CLAUDE.md](CLAUDE.md) for the shared generation and development rules, except use Codex invocation below.

- Install in this project with `python love_skill.py install codex --scope project --project .`. Use `$love` or the host skill picker; `/love` may only be an intent alias. Explicit canonical manual activation is the fallback, not native E2E. Discovery may need a new session.
- Use the installed constructor; validate, route, review the matching external reference demo, create the new site privately. Never replace the selected creative profile or generate in bypass of LOVE. Respect approval and rights gates.
- Canonical package is `skills/love/`. Source demos are `demos/<profile-id>/`. Build/test entrypoint: `python tools/repo.py verify`. Keep private data and generated sites outside the repo. Do not push/publish or add licenses on behalf of the owner.
- See [STATUS](docs/STATUS.md) for known limitations and [CONTRIBUTING](docs/CONTRIBUTING.md) for module/release process. Report actual evidence, not assumed native activation.
