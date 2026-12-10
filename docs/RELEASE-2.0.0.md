# KiCad WebView 2.0.0

## Workspace and live preview

- One ribbon with Schematic, Layout, 3D and BoM. The full SDK adds `WorkspaceViewer` while the existing viewer entry points and embed API 1.0 remain compatible.
- Dark and light blue-and-gold viewer chrome, compact properties and a single renderer for the active drawing. BoM builds on demand.
- Local preview follows saved edits and preserves the active drawing's camera. A trusted application or local command file can switch drawing views, change cameras, zoom, orbit and toggle properties.
- Inspect modern JSON KiCad simulator workbooks and plot exported real-valued CSV samples. Linked parts, saved results, scripted 3D interactions, drawing worksheets and PCB outline inspection remain accessible through the existing SDK.

## Performance

Marble's median BoM import went from 432.8 to 394.7 ms. Median peak process memory fell from 448.2 to 387.6 MiB across three cold processes per build. The serialized reports matched. These measurements cover BoM import. See the [workspace guide](WORKSPACE.md#bom-import-benchmark) for the method and [renderer comparison](RENDERER-COMPARISON.md#adaptive-wheel-settle) for the separate browser tests.

## Distribution

Download the static SDK ZIP for browser use or open the [workspace demo](https://wayri.github.io/assets/lib/kicad-webview/releases/2.0.0/workspace.html). The npm package includes the local `kicad-webview` command. Check the [distribution status](https://wayri.github.io/kicad-webview/docs/releases/) before using CDN URLs.

The SDK remains free to use under MPL-2.0. Include the supplied notices when redistributing.
