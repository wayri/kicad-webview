<h1 align="center">KiCad WebView</h1>
<p align="center">Embed interactive KiCad schematics, PCB layouts, 3D boards, and Gerbers anywhere on the web — zero backend required.</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MPL 2.0" src="https://img.shields.io/badge/license-MPL_2.0-42dbca"></a>
  <a href="https://github.com/wayri/kicad-webview/actions/workflows/ci.yml"><img alt="Viewer checks" src="https://github.com/wayri/kicad-webview/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/wayri/kicad-webview/releases/tag/v1.2.7"><img alt="Release 1.2.7" src="https://img.shields.io/badge/version-1.2.7-2563eb"></a>
  <a href="https://www.npmjs.com/package/@wayrisignals/kicad-webview"><img alt="npm" src="https://img.shields.io/npm/v/@wayrisignals/kicad-webview?color=cb3837"></a>
  <a href="https://wayri.github.io/kicad-webview/docs/"><img alt="Documentation" src="https://img.shields.io/badge/docs-online-blue"></a>
  <a href="https://wayri.github.io/kicad-webview/sponsor/"><img alt="Sponsor" src="https://img.shields.io/badge/Sponsor-development-ea4aaa?logo=githubsponsors&amp;logoColor=white"></a>
</p>

<p align="center">
  <a href="https://wayri.github.io/kicad-webview/">Live Demos</a> ·
  <a href="https://wayri.github.io/kicad-webview/docs/quick-start/">Quick Start</a> ·
  <a href="https://wayri.github.io/kicad-webview/docs/api/">API Reference</a> ·
  <a href="https://wayri.github.io/kicad-webview/docs/performance/#layout-comparison">PCB Viewer Benchmarks</a> ·
  <a href="https://github.com/wayri/kicad-webview/releases">Releases</a>
</p>

---

**KiCad WebView** is a client-side JavaScript SDK for embedding read-only **KiCad schematics, PCB layouts, interactive 3D boards, Gerbers, and BoMs** in websites, docs, blogs, and apps. Everything runs in browser memory — no KiCad installation, account, or rendering server needed. **Free to use, including commercially, under MPL-2.0.**

Use KiCad WebView to **embed a KiCad schematic or PCB on a website**, such as a GitHub Pages project, a hardware design guide, or a web app. Open the [live demos](https://wayri.github.io/kicad-webview/) to try the controls before installing the SDK.

For reviewing saved revisions and project files from GitHub or GitLab, see [KiCad Online](https://github.com/wayri/KiCad-Online). The [KiCad viewer guide](https://wayri.github.io/kicad-viewer/) covers both workflows.

## Quick Start (`v1.2.7`)

### npm / ES Module
```sh
npm install @wayrisignals/kicad-webview@1.2.7
```
```js
import { Viewer } from '@wayrisignals/kicad-webview';

const viewer = new Viewer('#board', { theme: 'dark', inspectOnSelect: false });
await viewer.load('/designs/project.zip', { view: '3d' });
```

### Direct CDN (No Build Step)
```html
<div id="board" style="height: 70dvh; min-height: 360px"></div>
<script src="https://cdn.jsdelivr.net/npm/@wayrisignals/kicad-webview@1.2.7/dist/kicad-webview.min.js"></script>
<script>
  const viewer = new KiCadWebView.Viewer('#board', { theme: 'dark' });
  viewer.load('/designs/project.zip', { view: '3d' }).catch(console.error);
  window.addEventListener('pagehide', () => viewer.dispose(), { once: true });
</script>
```

Also available as a self-contained ES module (`dist/kivi-viewer.js`), a code-split lite module (`dist/lite/kicad-webview-lite.js`), a custom element, an iframe entry (`dist/embed.html`), and a single-file portable HTML exporter.

## Capabilities

| Capability | Highlights |
| --- | --- |
| **Schematic & PCB** | 60 FPS pan/zoom, layer focus/presets, component/net/bus/property search, copper net highlights, worksheet previews, PCB outline view |
| **Interactive 3D** | Orbit/pan, translucent stackup (`setAppearance('translucent')`), side-aware part focus, exploded layers, fast photoreal studio preset |
| **Linked Views & Deep Links** | Cross-probe exact saved identities across schematic, PCB, 3D, and hierarchy tree; restore cameras/layers/selections from URLs |
| **Fabrication & BoM** | Gerber & Excellon layer overlay and measurement, grouped BoM inspection & CSV export, hierarchy SVG export |
| **Analysis & Interactive Demos** | Render WayriCAD PI/SI/thermal scalar fields with source-hash binding; add virtual LEDs, OLED/TFT displays, buttons, and knobs |
| **Portable Export** | Bundle a board and viewer into one self-contained offline HTML file for Slack, Notion, email, or archives |

## Showcase

| Photoreal 3D Board | Expanded Stackup & Layer View | Linked Schematic / PCB / Net Focus |
| :---: | :---: | :---: |
| ![Photoreal 3D board view](docs/images/webview-photoreal.jpg) | ![Expanded stackup inspection](docs/images/webview-expanded.jpg) | ![Linked net focus](docs/images/webview-linked-net.jpg) |

## Use Cases

- **Product & Hardware Documentation:** Embed interactive schematics, PCBs, and 3D boards directly in docs sites, datasheets, blogs, and GitHub Pages with a single `<script>` tag.
- **Open-Source Hardware Portfolios & Storefronts:** Let visitors orbit 3D boards, toggle translucent copper stackups, inspect BoMs, and follow nets with zero backend infrastructure.
- **Interactive Tutorials & Virtual Hardware Demos:** Wire virtual LEDs, OLED/TFT displays, buttons, and knobs to a live board view for interactive bring-up guides and classrooms.
- **Portable Offline Sharing (Slack / Notion / Email):** Export a complete board + viewer into one self-contained HTML file, or embed WayriCAD PI/SI/thermal field overlays with source-hash verification.
- **Agentic Workflows & Real-Time Design Previews:** Pair AI coding/hardware agents (Antigravity, Codex, Claude Code, Cursor) with the bundled [KiCad WebView Live Preview Skill](skills/kicad-webview-live-preview/SKILL.md) so agents stream live PCB, schematic, and 3D edits to your browser as they happen and export interactive demos on demand.

## Agentic Workflows Skill (`skills/kicad-webview-live-preview`)

Give AI agents a live browser viewport while they place components, route traces, or edit schematics:

![Live agentic KiCad WebView demo building a 10x10 mm relaxation oscillator PCB](docs/images/agentic-relax-osc-demo.gif)

```sh
node skills/kicad-webview-live-preview/scripts/live_preview.mjs /path/to/kicad-project --view pcb --theme dark
```

- **Real-time SSE reload:** Watches `.kicad_pcb`, `.kicad_sch`, `.kicad_pro`, and Gerber/drill files and pushes live updates to `KiCadWebView.Viewer` on every agent write.
- **Interactive previews & demos:** Switch between **PCB**, **Schematic**, and **3D** in one click, or bundle a portable offline HTML demo for PRs and reviews.
- **Localhost-only & zero-dependency:** Runs on `127.0.0.1` with Node.js 22+ and never uploads private designs. See [skills/kicad-webview-live-preview/SKILL.md](skills/kicad-webview-live-preview/SKILL.md).

## Performance Benchmarks

**45 trials across three boards.** Each board compares the optimized WebView candidate, published WebView 1.2.7, KiCanvas, Huaqiu ECAD Viewer SDK, and the KiCad Prism browser engine. The image and tables report medians of all three rounds per board and build.

[Every recorded trial](docs/benchmarks/webview-layout-trials.md) | [Raw GPU sampling and engine hashes](docs/benchmarks/webview-layout-matrix.json) | [Method and earlier comparisons](docs/RENDERER-COMPARISON.md#complete-layout-matrix)

![Complete five-build PCB Layout comparison on KERO, OLIMEX and Marble](docs/images/benchmark-layout-matrix.svg)

<!-- benchmark tables:start -->

### Load, memory and input response

| Board | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| KERO Encoder | WebView optimized candidate | 207 ms | 10.1 MiB | 800.8 MiB | 23.7 ms | 107 ms | 0.4 ms / 1.1 ms |
| KERO Encoder | WebView 1.2.7 | 191 ms | 10.1 MiB | 827.7 MiB | 16.9 ms | 143 ms | 0.4 ms / 1.1 ms |
| KERO Encoder | KiCanvas | 305 ms | 5.0 MiB | 807.0 MiB | 17.4 ms | 17 ms | — |
| KERO Encoder | Huaqiu ECAD Viewer SDK | 170 ms | 7.2 MiB | 847.2 MiB | 17.3 ms | 11 ms | — |
| KERO Encoder | KiCad Prism browser engine | 267 ms | 9.0 MiB | 901.0 MiB | 17.5 ms | 10 ms | — |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView optimized candidate | 356 ms | 23.9 MiB | 954.4 MiB | 16.9 ms | 105 ms | 3.7 ms / 5.3 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView 1.2.7 | 401 ms | 23.9 MiB | 917.0 MiB | 16.9 ms | 140 ms | 3.1 ms / 4.7 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCanvas | 670 ms | 10.4 MiB | 995.0 MiB | 17.5 ms | 17 ms | — |
| OLIMEX ESP32-P4-DevKit Rev D1 | Huaqiu ECAD Viewer SDK | 449 ms | 11.6 MiB | 952.9 MiB | 17.3 ms | 13 ms | — |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCad Prism browser engine | 483 ms | 20.6 MiB | 967.4 MiB | 16.9 ms | 9 ms | — |
| Berkeley Lab Marble | WebView optimized candidate | 2.38 s | 204.2 MiB | 1590.3 MiB | 16.9 ms | 107 ms | 11.9 ms / 14.5 ms |
| Berkeley Lab Marble | WebView 1.2.7 | 2.06 s | 256.6 MiB | 1699.9 MiB | 17 ms | 294 ms | 12.2 ms / 15.8 ms |
| Berkeley Lab Marble | KiCanvas | 8.06 s | 97.5 MiB | 1787.5 MiB | 18 ms | 12 ms | — |
| Berkeley Lab Marble | Huaqiu ECAD Viewer SDK | 7.22 s | 94.5 MiB | 1737.2 MiB | 17.4 ms | 13 ms | — |
| Berkeley Lab Marble | KiCad Prism browser engine | 2.94 s | 100.2 MiB | 2243.2 MiB | 17.7 ms | 14 ms | — |

### Wheel and pan frame pacing

| Board | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| KERO Encoder | WebView optimized candidate | 120.5 | 8.7 ms / 16.7 ms | 0.00% | 120.5 | 8.7 ms / 16.5 ms | 0.00% |
| KERO Encoder | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.8 ms | 0.00% |
| KERO Encoder | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.8 ms | 0.00% |
| KERO Encoder | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.8 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| KERO Encoder | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.7 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| Berkeley Lab Marble | WebView optimized candidate | 120.5 | 8.7 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| Berkeley Lab Marble | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| Berkeley Lab Marble | KiCanvas | 120.5 | 8.7 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| Berkeley Lab Marble | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| Berkeley Lab Marble | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.8 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |

### GPU draw time

| Board | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| --- | --- | ---: | ---: | ---: |
| KERO Encoder | WebView optimized candidate | 0.53 ms | 0.35 ms | 2.86 ms |
| KERO Encoder | WebView 1.2.7 | 0.74 ms | 0.68 ms | 0.71 ms |
| KERO Encoder | KiCanvas | 0.44 ms | 0.42 ms | 0.39 ms |
| KERO Encoder | Huaqiu ECAD Viewer SDK | 0.93 ms | 0.87 ms | 0.83 ms |
| KERO Encoder | KiCad Prism browser engine | 1.05 ms | 1.02 ms | 0.91 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView optimized candidate | 0.93 ms | 4.19 ms | 3.83 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView 1.2.7 | 0.28 ms | 3.59 ms | 2.41 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCanvas | 3.51 ms | 3.53 ms | 3.42 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | Huaqiu ECAD Viewer SDK | 2.91 ms | 2.77 ms | 2.00 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCad Prism browser engine | 3.45 ms | 2.58 ms | 2.80 ms |
| Berkeley Lab Marble | WebView optimized candidate | 0.38 ms | 9.07 ms | 11.47 ms |
| Berkeley Lab Marble | WebView 1.2.7 | 0.25 ms | 7.27 ms | 12.59 ms |
| Berkeley Lab Marble | KiCanvas | 16.38 ms | 15.98 ms | 13.96 ms |
| Berkeley Lab Marble | Huaqiu ECAD Viewer SDK | 20.47 ms | 21.71 ms | 17.05 ms |
| Berkeley Lab Marble | KiCad Prism browser engine | 34.26 ms | 20.95 ms | 20.91 ms |

<!-- benchmark tables:end -->

**KERO.** Huaqiu opened fastest at 170 ms. KiCanvas retained the least JavaScript heap at 5.0 MiB, and Prism reached the final post-zoom draw in 10 ms. The WebView candidate opened in 207 ms versus 191 ms for 1.2.7, while its final draw improved from 143 ms to 107 ms.

**OLIMEX.** The WebView candidate opened fastest at 356 ms. Its sampled peak RAM was 954.4 MiB versus 917.0 MiB for 1.2.7. KiCanvas retained the least JavaScript heap at 10.4 MiB, and Prism reached the final draw in 9 ms.

**Marble.** WebView 1.2.7 opened fastest at 2.06 s versus 2.38 s for the candidate. The candidate reduced the final draw delay from 294 ms to 107 ms and retained heap from 256.6 MiB to 204.2 MiB. Huaqiu had the lowest retained JavaScript heap at 94.5 MiB, and KiCanvas reached the final draw in 12 ms.

**Ready** covers viewer initialization, local PCB loading, and the first draw plus two animation frames. **Wheel response** is input-to-next-frame latency. **Final draw** is elapsed time from the last wheel input to the last observed drawing call. Frame gaps use browser animation-frame timestamps. FPS is derived from the median frame gap. Heap is read after navigation and input settle, followed by garbage collection. **¹ Peak RAM** is the sampled sum of the Chrome process working sets across load and both gestures. Shared pages can appear in multiple working sets. The browser is reused with back/forward caching disabled. Part selection measures the synchronous WebView footprint UUID API call, excluding paint. Dashes indicate unmeasured values.

The benchmark used three rotated trials on each board and viewer, with identical local files and each viewer’s default layers and fit. Browser frame timing includes scheduling overhead. GPU times use asynchronous WebGL elapsed queries around draw commands. Compositing and physical phone performance were outside this run. [Detailed method and raw trials](docs/RENDERER-COMPARISON.md#complete-layout-matrix) · [Shorter comparison and separate 3D tests](https://wayri.github.io/kicad-webview/docs/performance/) · [Archived 1.2.4 charts](https://wayri.github.io/kicad-webview/#benchmarks-124)

## Feature Comparison

| Capability | KiCad WebView | KiCanvas | Huaqiu ECAD Viewer | KiCad Prism |
| --- | --- | --- | --- | --- |
| Browser integration | JavaScript SDK, CDN, iframe | Web component | Reusable renderer packages | Self-hosted review application |
| Interactive 2D PCB and schematic | PCB and schematics | PCB and schematics | PCB and schematics | PCB and schematics |
| Interactive 3D | Browser-rendered board and stackup | — | Viewer for generated 3D models | 3D and stackup views in the app |
| Gerber viewing | Browser Gerber and Excellon viewer | — | — | Gerber previews in Release Studio |
| Bill of materials | Interactive BoM and CSV export | — | BoM in the app | BoM and design variants in the app |
| Portable delivery | Single-file interactive HTML export | Self-hosted JS module | Renderer packages | Self-hosted deployment |
| License | MPL-2.0 | MIT | MIT | Apache-2.0 |

A dash means the linked documentation does not establish that capability. The performance tests cover the browser PCB engines. The feature table also includes documented features of the complete applications. [WebView API](docs/PUBLIC-API.md) · [KiCanvas embeds](https://kicanvas.org/embedding/) · [Huaqiu ECAD Viewer](https://github.com/Huaqiu-Electronics/ecad-viewer#readme) · [KiCad Prism](https://github.com/krishna-swaroop/KiCAD-Prism#readme)

## Build & Verify Locally

Requires Node.js 22+ for development (visitors need no Node.js):

```sh
npm ci && npm run build:3d && npm run build && npm test && npm run preview
```

## Scope, Docs & License

- **Read-only viewer:** Does not edit KiCad files, run native ERC/DRC/SPICE engines, or certify manufacturing readiness. See [compatibility & limits](docs/KICAD-COMPATIBILITY.md) and [mobile guidance](docs/MOBILE-PERFORMANCE.md).
- **Docs:** [Public API](docs/PUBLIC-API.md) · [Hosting](docs/HOSTING.md) · [Examples](examples/) · [Integrations](integrations/README.md) · [Security](SECURITY.md)
- **License:** **[MPL-2.0](LICENSE)** — free for personal and commercial use, including proprietary host apps (keep notices and covered-file source availability; [details](LICENSING.md) · [third-party notices](THIRD-PARTY-NOTICES.md)). Independent of KiCad.
- **Support:** Voluntary [sponsorship](https://wayri.github.io/kicad-webview/sponsor/) or optional paid integration support at **support.kivi@sigharmonic.com**.
