# KiCad WebView 2.0.1

This is the first 2.x npm distribution. It includes the [2.0.0 workspace and live preview APIs](RELEASE-2.0.0.md) alongside the rendering and loading updates below.

- Self-contained browser bundles initialize the 3D engine on the first 3D view. The engine stays in the bundle for offline use.
- PCB Layout groups disjoint polygon fills that share paint settings. Convex pad outlines can draw directly, while other outlines retain winding fill.
- Large PCB imports retain compatible UTF-8 downloads as bytes and stage geometry uploads in bounded chunks. The picking grid uses packed storage.
- Wheel zoom chooses between a direct exact draw and an animation-frame draw using the cost of recent frames.

The full comparative benchmark for 2.0.1 is pending. This release makes no comparative performance claim.

Use `npm install @wayrisignals/kicad-webview@2.0.1` or the versioned [jsDelivr bundle](https://cdn.jsdelivr.net/npm/@wayrisignals/kicad-webview@2.0.1/dist/kicad-webview.min.js) in a plain HTML page. KiCad WebView is free to use under MPL 2.0, and paid help is optional.
