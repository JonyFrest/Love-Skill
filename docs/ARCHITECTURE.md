# Architecture

```mermaid
flowchart TD
  H[Claude Code / Codex / compatible agent] --> S[Canonical SKILL.md]
  S --> B[Private constructor brief]
  B --> V[Schema validator and router]
  V -->|Approval pending| B
  V -->|ready-for-plan| P[Plan and dynamic registry]
  P --> M[Neutral technical starter and reusable components]
  P --> D[Optional matching example from demos]
  M --> G[Agent builds original private project]
  D --> G
  G --> Q[Build, automated tests, static and browser QA]
  Q --> R[Private editable site and report]
```

The separate installer/distribution plane reads reviewed `release-manifest.json` + `skills/love`, checks exact file set/hashes, or reads a digest-pinned `love.zip`. It installs to a supported host discovery location, tracks managed versions, supports explicit update/rollback/uninstall. It does not execute model calls. The GitHub release download path is opt-in and digest pinned; no remote release exists by implication.

## Layers
- `skills/love/SKILL.md` is the single source of behavioral instructions. References loaded as needed. Agent Skills frontmatter.
- `schemas/`: five v1 contracts (brief, constructor, plan, module, result); constructor is profile/intake specific.
- `assets/profiles.json` defines five creative profiles. Technical profile static/app/scene is separate. Four `planned` entries refer to lack of built-in renderers, not absence of real demonstration source in this repository.
- `assets/registry` manifests describe kinds, dependencies, resources, compatibility, fallback. Validated by registry.py. `assets/templates` neutral starters, `assets/components`, `assets/animations`.
- `scripts/constructor.py` deterministic routing/optional CLI intake; never renders. `validate.py` contracts, `registry.py` discovery, `check-output.py` static smoke.
- `adapters` and root host instructions: activation/discovery only. Managed skill copies are ignored, not committed.
- `demos`: five independent real source projects. Each holds local config data, geometry renderer, shared module snapshots, tests and built offline HTML; no dependency on installed skill at display time. The repository verifier enforces shared asset parity.
- `tools/repo.py`: unified developer tool; clean verification reproduces the existing five demos from editable source. Not an AI and not a replacement for /love. New generation requires host creative planning.
- `installer/build_release.py`: deterministic archive from verified manifest by default even without .git. Developer-only refresh explicitly checks Git tracked paths.
- `tests` core/adapter/installer plus demo tests. CI checks across platforms when run on GitHub.

Personal content belongs in separate ignored/private locations, preferably a separate private project not a Git checkout. No automatic upload. See [privacy](privacy.md).
