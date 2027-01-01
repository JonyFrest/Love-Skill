# Status — v0.1.2 repository snapshot (2 January 2027)

Canonical Skill and portable installer retained from local commit 129328b. Five external scene examples are implemented. Repository packaging, instructions, build/test orchestration and verified standalone HTML outputs are separate from the canonical package. Core bytes and version unchanged. This snapshot is prepared for the public source repository, not a tagged GitHub Release. No license selected.

| Item | Status |
|---|---|
| Constructor, schema, registry, shared resources | Implemented, deterministic tests |
| Codex and Claude Code install paths | Implemented; clean project-scope checks |
| Five external demo source projects | Implemented, editable and offline |
| Native Codex discovery | Reconfirmed during packaging: enabled=true, repo scope, native skills/list; model turn previously blocked before execution |
| Native Codex AI E2E | NOT verified |
| Native Claude Code AI E2E | NOT verified; Claude CLI unavailable in current environment |
| Windows and macOS actual runs | NOT run locally; matrix CI configured, not executed |
| Live GitHub release update | NOT run; mocked unit tests only |
| Physical mobile/cross-browser/full accessibility/security audits | NOT verified |
| Real music generation | Deferred; no tracks included |
| Repository source and licensing | Owner-authorized public source; no tagged release, no license selected |

Original stages 4 and 5.5 remain conditional. Historical QA: Bloom visual Chrome, Words depth/fixed background, Pieces assembly, Universe scatter/gather, Endless orbit/replay/letter verified in Chrome. The Heart of Words embedded ChatGPT preview was separately visually checked after the opaque-background fix; other embedded views were not independently verified (white-host iframe checks are historical). The final packaging regression does not imply new visual tests. Profile readiness in v0.1.2 remains unchanged; all five example renderers live outside the Skill package. See the current `reports/repository-verification.json` for measured packaging results. 
