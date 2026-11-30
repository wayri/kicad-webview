# KiCad WebView 1.2.4

Released 2026-11-30.

## Highlights
- **Instanced Analytic-SDF + Stencil WebGL2 2D Engine (`KiCadWebGL2`):** `#version 300 es` instanced round-cap capsules for copper tracks/wires/arcs, analytic signed-distance-field (`SDF`) shaders for pads/vias/drills/circles/ovals, two-pass `INCR_WRAP`/`DECR_WRAP` stencil non-zero winding polygons directly from `Float64Array` `packedZones`, and an `R8` GPU selection/dimming mask (`0.5–3.0 ms` GPU draw, `60–120 FPS`). Automatic lossless fallback to `Canvas2D` for custom overlays and exports while keeping `dist/lite` under `350 KB` raw (`349,228` bytes raw / `121,397` bytes gzip).
- **`O(1)` Cross-Selection & Linked Viewer Fast-Paths:** Indexed part/UUID/net/schematic-UUID lookups (`0.27 ms` on `KERO`, `1.73 ms` on `ESP32-P4-DevKit`, `5.10 ms` on `205,702`-primitive `Marble`).
- **Neutral-Graphite / Mineral-Sage Chrome & Proportional `--ui-scale` Sizing:** Calm neutral-graphite Dark (`#181a1d` / `#202327` / `#79d7c0`) and clean Light (`#f4f5f7` / `#ffffff` / `#2a7b68`) standalone chrome, crisp `1.75px` monochrome stroke icons, proportional `--ui-scale` `em` sizing, fluid `clamp()` picker & inspector widths, and symmetric A4 worksheet framing.

## Verification
- Built `dist/kivi-viewer.js`, `dist/kicad-webview.min.js`, and `dist/lite/kicad-webview-lite.js` (`349,228` rawBytes) with pinned `esbuild@0.25.12` and `three@0.171.0` (zero external JS imports).
- `npm test`: **753/753 passed**.
