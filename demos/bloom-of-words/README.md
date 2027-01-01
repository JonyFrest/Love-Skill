# Bloom of Words
Private, offline demonstration generated using LOVE Skill. Original perspective-projected 3D petal surfaces, typographic phrases and luminous particles on Canvas 2D; no WebGL, CDN, media, audio, server or personal records.

Open standalone Bloom_of_Words.html directly in a browser. For source, run `python -m http.server 8000 --bind 127.0.0.1` in this folder, then open http://127.0.0.1:8000. No dependencies/install needed. Use settings to edit text, phrases, names, palette, speed, particle count; export/import JSON. Editing content/config.json and running build_preview.py rebuilds both index config and standalone HTML. Changes in settings are local until export, not uploaded or persisted.

Drag/touch to orbit, pinch/wheel/plus/minus to zoom, arrow keys when scene focused. Pause/replay, quality modes; reduced-motion preference wins. The readable letter is independent of Canvas. Auto quality chooses low on narrow or low-core devices. Synthetic phrases do not refer to real memories. Keep the site private until explicitly approved.

QA: `node --test tests/site.test.mjs`. When serving the source at localhost, open `/tests/qa.html` for measured CSS viewports and local render metrics. Full results in reports/browser-results.json and quality-report.json. The native Codex model turn remains unverified; the direct canonical Skill path was used.
