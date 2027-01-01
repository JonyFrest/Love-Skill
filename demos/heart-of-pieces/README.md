# Heart of Pieces — LOVE stage 5.3
Open Heart_of_Pieces.html offline in a modern browser. This is an original sculpture of 47 individual irregular closed 3D meshes, created by clipping Voronoi cells to a heart outline and extruding them through three depth layers. Face lighting and depth sorting use Canvas 2D perspective projection, not WebGL. Fragments assemble from scattered independent positions. The light mode skips selected interior fragments and uses fewer particles and bounded DPR/FPS. The scene covers the viewport, with unobtrusive controls and editable content. Use Settings to change phrase, language, recipient/sender, palette, and letter; choose a music atmosphere (metadata only), no sound, or a local authorized audio file. No audio generated, no external requests. Changes in the form apply to the current page session; export JSON for reuse via content/config.json and rebuild.

## Provenance
LOVE 0.1.2 installed to an isolated temporary project. Validated constructor brief and plan using installed validator; routed to heart-of-pieces ("ready-for-plan", scene). Copied installed scene starter and unmodified motion/reveal modules. Custom renderer implemented locally. Shared controller, config validator and offline builder reused from Heart of Words. Native AI model E2E was not run. No core or Bloom changes, no public publication.

## Build/test
python3 build_preview.py
node --test tests/scene.test.mjs
