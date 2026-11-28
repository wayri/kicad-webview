---
name: kicad-webview-live-preview
description: Stream real-time KiCad schematic, PCB, and 3D design changes to a browser preview and generate interactive demos using KiCad WebView while an agent edits a board. Use when designing, routing, or reviewing KiCad projects so the user can watch live PCB updates, inspect nets/layers, and share standalone HTML previews.
---

# KiCad WebView Live Preview & Agentic Demos

Give the user a live, interactive browser view of `.kicad_pcb` and `.kicad_sch` edits as they happen — without needing KiCad open or a rendering backend.

## When to Use

- **Real-time PCB & schematic design sessions:** Let the user watch placement, routing, zone, and schematic changes live in 2D/3D as the agent modifies KiCad files.
- **Interactive design reviews & demos:** Spin up a local preview or export a portable single-file HTML demo to share in PRs, Slack, Notion, or documentation.
- **Cross-probing & verification:** Inspect nets, copper layers, buses, and 3D assemblies in the browser alongside automated DRC/ERC or WayriCAD checks.

## Quick Start (Live Watch Server)

Run the bundled zero-dependency Node.js 22+ preview server against any KiCad project folder:

```sh
node skills/kicad-webview-live-preview/scripts/live_preview.mjs /path/to/kicad-project --port 4178 --view pcb --theme dark
```

Options:
- `--port <number>` — Localhost port (default: `4178`, bound to `127.0.0.1` only).
- `--entry <file>` — Explicit `.kicad_pcb` or `.kicad_sch` entry file (auto-detected if omitted).
- `--view <pcb|schematic|3d>` — Initial view mode (default: `pcb`).
- `--theme <dark|light>` — Viewer theme (default: `dark`).
- `--sdk <path-or-url>` — Local `kicad-webview.min.js` path (auto-detects `dist/kicad-webview.min.js` if present, otherwise uses version-pinned jsDelivr `@1.2.2`).

## How Real-Time Updates Work

1. The server watches `.kicad_pcb`, `.kicad_sch`, `.kicad_pro`, and `.gbr`/`.drl` files in the target project directory with `fs.watch` (debounced at `250 ms`).
2. Whenever the agent writes an updated board or schematic, the server pushes a Server-Sent Events (`SSE`) `reload` notification on `/events`.
3. The browser page reloads the updated file into `KiCadWebView.Viewer` automatically while displaying a live status badge (last updated filename + timestamp) and preserving the selected view mode.

## Generating a Portable Demo HTML

To hand the user a self-contained offline preview or demo they can open anywhere:

- Use KiCad WebView's built-in `dist/standalone-html.mjs` exporter or open `https://wayri.github.io/assets/demos/export.html` to bundle the project + viewer into one HTML file.
- For documentation or blog embeds, point directly at the version-pinned CDN:
  `https://cdn.jsdelivr.net/npm/@wayrisignals/kicad-webview@1.2.2/dist/kicad-webview.min.js`

## Safety & Boundaries

- Binds strictly to `127.0.0.1` (loopback only) and serves only files inside the requested project directory (path-traversal guarded).
- Read-only viewer: never mutates KiCad source files, never runs native KiCad DRC/ERC sign-off, and never uploads private designs to external servers.
