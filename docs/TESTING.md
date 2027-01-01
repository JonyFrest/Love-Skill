# Testing and engineering acceptance

## Native Claude Code attempt (2 January 2027)

Windows, Claude Code 2.1.325: the project installation made with the standard installer reports `installed 0.1.2 (integrity verified)`. A fresh native session invoked with `claude -p /love --output-format json` exited with code 1 before model execution. Authentication status reported `loggedIn: false`, `authMethod: none`. The native result reported `terminal_reason: api_error`, zero input/output tokens and this exact error:

> Failed to authenticate: this login reached its time limit and cannot be renewed. Run `claude auth login` to sign in again, or use `claude setup-token` and set CLAUDE_CODE_OAUTH_TOKEN for unattended jobs

Native discovery, the five-profile choice flow, personalization, music and optional letter, synthetic site generation and browser testing of that generated site remain unverified. No manual Skill reading was substituted for native activation. Resume this acceptance check after the account owner signs in with `claude auth login`; do not treat installer integrity or deterministic demo tests as native E2E evidence.

## Automated verification
Run `python tools/repo.py verify` from the root. It requires Python 3.10+, Node 18+ (CI Node 22); on Windows use `py -3` or `python`. No packages or service credentials are required. This is an offline operation apart from loopback HTTP.

Use `python tools/repo.py verify --report dist/verification.json` to save evidence from the current run. The JSON records the operating system, Python version, UTC timestamps, duration and completed verification stages. A failed or interrupted run preserves partial evidence and returns the original failure; it replaces any previous success at that destination. Tests may have platform-specific skips, so a passed test-suite stage means the suite succeeded, not that every test executed. Review console output for skips. Browser checks, native model E2E and full audits remain explicitly not run. The checked-in repository verification report is a historical snapshot and is not overwritten automatically.

1. Heuristic scan of source files for private names in demo fixtures, common credential patterns, disallowed media/binaries and absolute machine paths. Must still review content before committing.
2. Build Skill release from manifest hashes; clean project-scoped Codex (source) and Claude Code (digest-pinned archive) installs and verified status.
3. Validate constructor brief and plan and route all five examples on both installed copies, checking exact profile, ready-for-plan, technical starter and no assertion of AI generation (10 routes).
4. For each profile independently copy the existing source into a fresh temp project without output HTML, verify motion/reveal module parity against installed Skill, then rebuild. Compare autonomous HTML bytes against included demo and its dist/index.html; check bundled JS syntax using Node, run installed static smoke, and serve/read index over loopback HTTP. This is deterministic demo reproduction, not native AI generation or browser rendering.
5. Uninstall test installations. Execute all Python core/installer/adapter tests and Node shared component and five scene test suites. The original 0.1.2 suite uses synthetic update/rollback and mocked GitHub transport. No live release download. `python tools/repo.py test` runs unit tests only.
6. Optional native discovery (no model): `python -B tests/native_codex_probe.py`, requires compatible Codex CLI and Git. Native model E2E is a separate manual acceptance gate: in Claude Code or Codex use actual host invocation, have the agent select a profile, follow the validated brief and approval process, build a site outside the repo, test and record evidence. A successful skills/list is not a model invocation.

Historical Chrome QA is in demo reports. The source candidate does not rerun visual QA in all browsers. For release acceptance use actual browsers including Firefox/WebKit as available, real mobile, accessibility, contrast, reduced-motion, keyboard, pause/replay, performance and no private transmissions. Test a long phrase and optional letter. Do not claim stable target FPS from a cloud sample. See [STATUS](STATUS.md).
