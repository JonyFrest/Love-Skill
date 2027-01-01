# Development
Profiles:
- static: semantic HTML/CSS/vanilla JS for letters, simple galleries, timers, reveals; no mandatory dependencies.
- app: existing stack or Vite/React/TypeScript for complex state and navigation, only when justified. The bundled app starter uses vanilla JS modules, not a bundled React runtime; adapt to the user's stack.
- scene: Canvas 2D/WebGL as required; accessible HTML message, no always-on animation, resize and DPR handling, reduced motion, pause and fallback. The supplied scene starter is generic and has no Bloom of Words implementation.
Select with `python scripts/registry.py profile --complexity simple|complex --spatial` as appropriate; agent may override with rationale. If no runtime/dependencies, fall back to static.
Create an isolated user-controlled directory with README, index.html or build entry, editable content, assets, source, and quality-report.json. Avoid storing raw brief or secrets in distributable files. Resolve paths before writing. Avoid unsafe DOM HTML interpolation; use textContent. Avoid external requests by default. Do not write personal projects inside LOVE source or installation. Use no backend unless required and separately planned. Build and run only necessary commands with permissions; explain how to preview (e.g. python -m http.server 8000 bound to localhost).

Canvas helper: drawScene(canvas, draw, {maxDpr, maxFps, paused}) returns a callable disposer with pause(), resume(), render(), setQuality({maxDpr,maxFps}) and paused status. The draw callback receives elapsed active time in milliseconds (not wall-clock time). Pause/hidden/reduced-motion never require a continuous render. Trigger render() on deliberate user interaction. Use low-power mode and measure actual frame rates; fall back to semantic HTML.
