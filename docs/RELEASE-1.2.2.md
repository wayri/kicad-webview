# KiCad WebView 1.2.2

Released 2026-11-29.

## Highlights
- **Obsidian / Cobalt Dark UI:** Updated `viewer-chrome.mjs`, `project-viewer.mjs`, and `owned-canvas.js` dark surfaces (`#0d1117` canvas, `#090c10` topbar, `#131720` elevated paper/panels, `#232a36` hairline borders, `#2563eb` cobalt active states with `#ffffff` ink).
- **Zero-Stall 2D Gesture Caching:** Prioritized GPU-composited `bitmapMotionFrame()` across a wider `0.22×–4.5×` pan/zoom window in `engine/owned-canvas.js`, avoiding mid-gesture synchronous redraw stalls on medium and large boards.

## Verification
- Built `dist/kivi-viewer.js`, `dist/kicad-webview.min.js`, and `dist/lite/kicad-webview-lite.js` with pinned `esbuild@0.25.12` and `three@0.171.0` (zero external JS imports).
- `node --test tests/viewer.test.mjs tests/inspector.test.mjs tests/owned-canvas.test.mjs tests/project-viewer.test.mjs tests/viewer-navigation.test.mjs`: **55/55 passed**.
