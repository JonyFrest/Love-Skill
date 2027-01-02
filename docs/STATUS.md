# Status: v0.1.3 Windows installer fix (2 January 2027)

The shared installer now inherits destination ACLs when staging Windows installations and rollbacks. Version 0.1.3 changes installer behavior and release metadata only; canonical Skill bytes and component versions are unchanged. Local Windows verification passes, including destination DACL comparisons for both adapters across install, update and rollback, plus failed-update recovery. Fresh isolated native Codex activation reads installed references successfully and presents all five profiles and personalization choices. Claude authentication has not been changed. The following snapshot is historical v0.1.2 evidence, not a claim about current native testing.

The isolated Codex session generated an original synthetic Love Universe site after validation and routing. Independent Chromium QA passed at desktop and mobile viewport sizes, including language switching, messages, keyboard, pause and reduced motion. The CLI hit its usage limit after file generation; browser results were obtained independently. See [testing evidence](TESTING.md) for the scope and remaining audits.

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
