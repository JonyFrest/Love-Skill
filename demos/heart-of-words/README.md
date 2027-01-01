# Heart of Words — LOVE stages 5.2–5.3
Original offline typographic romantic microsite. Open Heart_of_Words.html in a modern browser. No dependencies, backend, hosted fonts, built-in music or network requests. Controls are in Russian; primary phrase language can be selected independently. Defaults are synthetic. Settings apply in the current page session; export JSON for reuse by replacing content/config.json and running the builder (no source-code changes). There is no automatic translation service. The list supports 1–40 distinct language tags; replace other language versions yourself when editing the meaning of the phrase.

## Generation provenance
Direct canonical /love workflow from installed LOVE v0.1.2, local project scope in an isolated directory. See reports/brief.synthetic.json, route.json and plan.json. Using actual installed scene starter, motion and reveal modules; local custom heart renderer (not bundled with Skill). Native model E2E remains unverified. Bloom and the Skill core are unchanged. Stage 5.3 expands the model to 243 distinct XYZ text billboards, including 126 new side-shell positions, with view-dependent visibility. The frontal silhouette remains; the side-shell uses screen-facing text so letters stay readable at orbital angles. Up to 125 particles, 42 in light mode. In static/light Chrome QA 100 words were drawn frontally and 137 at a 89.4 degree view. Canvas 2D perspective projection, not WebGL. Word glyphs are cached as local sprites; no filled heart graphic.

## Source
- index.html + style.css + main.js
- src/scene.js and config.js
- assets/motion.js and love-components.js (unchanged from installed LOVE)
- content/config.json
- python3 build_preview.py (creates single HTML and dist/index.html)
- node --test tests/scene.test.mjs (Node 18+)
- tests/qa.html is the local browser QA harness, not required for standalone use.

User audio is optional: the input requires a local file and rights checkbox, plays only by explicit action in native audio controls. Music atmosphere selections are metadata, not playable tracks. Exported JSON contains no file bytes. No AI draft generated automatically in the site; the user may add their own letter; LOVE's existing draft approval gate applies during intake. Private inputs are not sent or automatically saved.

## Translation verification
12 languages: Russian base phrase, English, Uzbek, Spanish, French, German, Italian, Brazilian Portuguese, Turkish, Polish, Dutch, Ukrainian. Verbal equivalents of attraction/liking rather than a stronger declaration of love. Cross-checked against:
- https://pollylingu.al/en/de/combine/6291 (en, es, fr, de, it, pt)
- https://kaikki.org/dictionary/English/meaning/I/I%20/I%20like%20you.html (dictionary list: en, ru, es, fr, de, it, pt, tr, pl, nl, uk)
- https://languagesroot.com/how-to-say-i-like-you-in-different-languages/ (uz alternative Sen menga yoqasan)
These web references are not fetched at runtime. No professional translator review.

## Stage 5.4
Root background fixed for opaque rendering in ordinary and white-host iframe previews. See reports/stage54-background.md.
