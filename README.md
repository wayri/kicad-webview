<h1 align="center">KiCad WebView</h1>
<p align="center">Embed interactive KiCad schematics, PCB layouts, 3D boards, and Gerbers anywhere on the web — zero backend required.</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MPL 2.0" src="https://img.shields.io/badge/license-MPL_2.0-42dbca"></a>
  <a href="https://github.com/wayri/kicad-webview/actions/workflows/ci.yml"><img alt="Viewer checks" src="https://github.com/wayri/kicad-webview/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/wayri/kicad-webview/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/wayri/kicad-webview?color=2563eb"></a>
  <a href="https://www.npmjs.com/package/@wayrisignals/kicad-webview"><img alt="npm" src="https://img.shields.io/npm/v/@wayrisignals/kicad-webview?color=cb3837"></a>
  <a href="https://wayri.github.io/kicad-webview/docs/"><img alt="Documentation" src="https://img.shields.io/badge/docs-online-blue"></a>
  <a href="https://wayri.github.io/kicad-webview/sponsor/"><img alt="Sponsor" src="https://img.shields.io/badge/Sponsor-development-ea4aaa?logo=githubsponsors&amp;logoColor=white"></a>
</p>

<p align="center">
  <a href="https://wayri.github.io/kicad-webview/">Live Demos</a> ·
  <a href="https://wayri.github.io/kicad-webview/docs/quick-start/">Quick Start</a> ·
  <a href="https://wayri.github.io/kicad-webview/docs/api/">API Reference</a> ·
  <a href="https://wayri.github.io/kicad-viewer/">Viewer Guide</a> ·
  <a href="https://wayri.github.io/kicad-webview/docs/performance/#layout-comparison">PCB Viewer Benchmarks</a> ·
  <a href="https://wayri.github.io/llms.txt">LLM Index</a> ·
  <a href="https://github.com/wayri/kicad-webview/releases">Releases</a>
</p>

---

**KiCad WebView** is a client-side JavaScript SDK for embedding read-only **KiCad schematics, PCB layouts, interactive 3D boards, Gerbers, and BoMs** in websites, docs, blogs, and apps. Everything runs in browser memory — no KiCad installation, account, or rendering server needed. **Free to use, including commercially, under MPL-2.0.**

Use KiCad WebView to **embed a KiCad schematic or PCB on a website**, such as a GitHub Pages project, a hardware design guide, or a web app. [Embed a KiCad PCB on GitHub Pages](https://wayri.github.io/embed-kicad-on-github-pages/) with the downloadable layout and 3D example, or open the [live demos](https://wayri.github.io/kicad-webview/) to try the full viewer.

For reviewing saved revisions and project files from GitHub or GitLab, see [KiCad Online](https://github.com/wayri/KiCad-Online). The [KiCad viewer guide](https://wayri.github.io/kicad-viewer/) covers both workflows.

**Embed controls** keep More and Layers above the drawing. The project selector stays visible on narrow embeds and opens saved schematic subsheets. [Try the KERO workspace](https://wayri.github.io/assets/lib/kicad-webview/releases/2.0.2/workspace.html).

**WebView 2.0.1** reduces PCB rendering work and defers 3D initialization in self-contained viewers. See the [2.0.1 release notes](docs/RELEASE-2.0.1.md).

**WebView 2.0.0** adds a [single-ribbon workspace and local live preview](docs/WORKSPACE.md) for schematic, PCB, 3D, BoM and simulation results. [Release notes](docs/RELEASE-2.0.0.md) · [Try the workspace](https://wayri.github.io/assets/lib/kicad-webview/releases/2.0.2/workspace.html).

## Quick start

### Workspace on a website

```html
<div id="workspace" style="height:70dvh;min-height:360px"></div>
<script type="module">
  import { WorkspaceViewer } from 'https://wayri.github.io/assets/lib/kicad-webview/releases/2.0.2/kivi-viewer.js';
  const viewer = new WorkspaceViewer('#workspace');
  await viewer.loadProject('/designs/project.json');
</script>
```

Use the [GitHub SDK ZIP](https://github.com/wayri/kicad-webview/releases/tag/v2.0.2) for self-hosting. The npm command installs the current package. The browser examples pin the 2.0.2 SDK. [Live quick start](https://wayri.github.io/kicad-webview/docs/quick-start/).

### npm / ES Module
```sh
npm install @wayrisignals/kicad-webview
```
```js
import { Viewer } from '@wayrisignals/kicad-webview';

const viewer = new Viewer('#board', { theme: 'dark', inspectOnSelect: false });
await viewer.load('/designs/project.zip', { view: '3d' });
```

### Direct CDN (No Build Step)
```html
<div id="board" style="height: 70dvh; min-height: 360px"></div>
<script src="https://cdn.jsdelivr.net/npm/@wayrisignals/kicad-webview@2.0.2/dist/kicad-webview.min.js"></script>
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
| **Schematic & PCB** | Accelerated pan/zoom, layer focus/presets, component/net/bus/property search, copper net highlights, worksheet previews, PCB outline view |
| **Interactive 3D** | Orbit/pan, translucent stackup (`setAppearance('translucent')`), side-aware part focus, exploded layers, fast photoreal studio preset |
| **Linked Views & Deep Links** | Cross-probe exact saved identities across schematic, PCB, 3D, and hierarchy tree; restore cameras/layers/selections from URLs |
| **Fabrication & BoM** | Gerber & Excellon layer overlay and measurement, grouped BoM inspection & CSV export, hierarchy SVG export |
| **Analysis & Interactive Demos** | Render WayriCAD PI/SI/thermal scalar fields with source-hash binding; add virtual LEDs, OLED/TFT displays, buttons, and knobs |
| **Workspace & Simulation** | One ribbon, saved-edit preview, command-driven camera and tabs, JSON workbook inspection and CSV plots |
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
node scripts/workspace-preview.mjs /path/to/kicad-project
```

- **Live saved-edit preview:** Watches the project folder and coalesces save notifications. A local command file can change the active tab, zoom and orbit. [Command examples](docs/WORKSPACE.md#follow-saved-updates-and-drive-the-view).
- **Interactive previews & demos:** Switch between **PCB**, **Schematic**, and **3D** in one click, or bundle a portable offline HTML demo for PRs and reviews.
- **Localhost-only & zero-dependency:** Runs on `127.0.0.1` with Node.js 22+ and never uploads private designs. See [skills/kicad-webview-live-preview/SKILL.md](skills/kicad-webview-live-preview/SKILL.md).

## Performance Benchmarks

**2.0.0 Marble BoM import** went from 432.8 to 394.7 ms median, with peak process memory falling from 448.2 to 387.6 MiB and identical reports. These are cold-process BoM measurements. [KERO, Marble and test method](docs/WORKSPACE.md#bom-import-benchmark).

**45 trials across three boards.** Each board compares the optimized WebView candidate, published WebView 1.2.7, KiCanvas, Huaqiu ECAD Viewer SDK, and the KiCad Prism browser engine. The image and tables report medians of all three rounds per board and build.

[Every recorded trial](docs/benchmarks/webview-adaptive-zoom-trials.md) | [Raw GPU sampling and engine hashes](docs/benchmarks/webview-adaptive-zoom-matrix.json) | [Method and earlier comparisons](docs/RENDERER-COMPARISON.md#adaptive-wheel-settle)

![Complete five-build PCB Layout comparison on KERO, OLIMEX and Marble](docs/images/benchmark-adaptive-zoom.svg)

<!-- benchmark tables:start -->

### Load, memory and input response

| Board | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| KERO Encoder | WebView optimized candidate | 161 ms | 10.1 MiB | 845.2 MiB | 17.3 ms | 76 ms | 0.4 ms / 0.9 ms |
| KERO Encoder | WebView 1.2.7 | 163 ms | 10.1 MiB | 825.1 MiB | 17.1 ms | 143 ms | 0.4 ms / 1 ms |
| KERO Encoder | KiCanvas | 185 ms | 5.0 MiB | 813.0 MiB | 17.2 ms | 10 ms | — |
| KERO Encoder | Huaqiu ECAD Viewer SDK | 169 ms | 7.2 MiB | 838.1 MiB | 17.2 ms | 17 ms | — |
| KERO Encoder | KiCad Prism browser engine | 253 ms | 9.0 MiB | 891.7 MiB | 17.2 ms | 12 ms | — |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView optimized candidate | 278 ms | 23.9 MiB | 920.6 MiB | 17.1 ms | 78 ms | 2.8 ms / 4.5 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView 1.2.7 | 332 ms | 23.9 MiB | 903.8 MiB | 21 ms | 146 ms | 3.8 ms / 6.2 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCanvas | 511 ms | 10.4 MiB | 996.1 MiB | 17.6 ms | 13 ms | — |
| OLIMEX ESP32-P4-DevKit Rev D1 | Huaqiu ECAD Viewer SDK | 347 ms | 11.6 MiB | 973.3 MiB | 24.9 ms | 15 ms | — |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCad Prism browser engine | 525 ms | 20.6 MiB | 987.7 MiB | 23.5 ms | 15 ms | — |
| Berkeley Lab Marble | WebView optimized candidate | 1.55 s | 204.1 MiB | 1622.9 MiB | 17 ms | 89 ms | 6.9 ms / 10.6 ms |
| Berkeley Lab Marble | WebView 1.2.7 | 1.56 s | 256.6 MiB | 1770.3 MiB | 17.4 ms | 300 ms | 7 ms / 9.9 ms |
| Berkeley Lab Marble | KiCanvas | 5.71 s | 97.5 MiB | 1845.9 MiB | 17.5 ms | 10 ms | — |
| Berkeley Lab Marble | Huaqiu ECAD Viewer SDK | 4.87 s | 94.5 MiB | 1804.9 MiB | 17.2 ms | 12 ms | — |
| Berkeley Lab Marble | KiCad Prism browser engine | 1.94 s | 100.2 MiB | 2191.5 MiB | 17.6 ms | 10 ms | — |

### Wheel and pan frame pacing

| Board | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| KERO Encoder | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| KERO Encoder | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| KERO Encoder | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| KERO Encoder | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| KERO Encoder | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView 1.2.7 | 120.5 | 8.7 ms / 16.4 ms | 0.00% | 119.0 | 16.4 ms / 16.6 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.7 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 16.7 ms | 0.00% | 120.5 | 16.5 ms / 16.7 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCad Prism browser engine | 120.5 | 16.3 ms / 16.7 ms | 0.00% | 120.5 | 8.6 ms / 16.6 ms | 0.00% |
| Berkeley Lab Marble | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| Berkeley Lab Marble | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| Berkeley Lab Marble | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| Berkeley Lab Marble | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| Berkeley Lab Marble | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |

### GPU draw time

| Board | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| --- | --- | ---: | ---: | ---: |
| KERO Encoder | WebView optimized candidate | 0.56 ms | 0.50 ms | 0.18 ms |
| KERO Encoder | WebView 1.2.7 | 0.51 ms | 0.57 ms | 0.20 ms |
| KERO Encoder | KiCanvas | 0.48 ms | 0.46 ms | 0.29 ms |
| KERO Encoder | Huaqiu ECAD Viewer SDK | 0.85 ms | 0.82 ms | 0.76 ms |
| KERO Encoder | KiCad Prism browser engine | 1.14 ms | 1.00 ms | 0.52 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView optimized candidate | 0.86 ms | 2.87 ms | 3.27 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView 1.2.7 | 0.52 ms | 2.72 ms | 3.33 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCanvas | 2.03 ms | 1.92 ms | 1.40 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | Huaqiu ECAD Viewer SDK | 2.52 ms | 3.35 ms | 1.33 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCad Prism browser engine | 3.17 ms | 3.75 ms | 0.98 ms |
| Berkeley Lab Marble | WebView optimized candidate | 0.35 ms | 5.32 ms | 4.90 ms |
| Berkeley Lab Marble | WebView 1.2.7 | 0.36 ms | 4.98 ms | 5.77 ms |
| Berkeley Lab Marble | KiCanvas | 9.65 ms | 11.55 ms | 7.95 ms |
| Berkeley Lab Marble | Huaqiu ECAD Viewer SDK | 17.27 ms | 14.44 ms | 13.74 ms |
| Berkeley Lab Marble | KiCad Prism browser engine | 10.58 ms | 10.00 ms | 9.23 ms |

<!-- benchmark tables:end -->

**Zoom settle.** With cadence-based timing, the candidate's median final draw on Marble was 89 ms. The preceding fixed-delay matrix recorded 107 ms, and published WebView 1.2.7 recorded 300 ms in the new matrix. KiCanvas and Prism reached the final draw in 10 ms. Huaqiu used the least retained JavaScript heap on Marble at 94.5 MiB.

**KERO and OLIMEX.** The candidate reached the final draw in 76 ms and 78 ms, respectively. KiCanvas reached it in 10 ms and 13 ms. The candidate's sampled peak RAM was higher than 1.2.7 on both boards and lower on Marble.

**Ready** covers viewer initialization, local PCB loading, and the first draw plus two animation frames. **Wheel response** is input-to-next-frame latency. **Final draw** is elapsed time from the last wheel input to the last observed drawing call. Frame gaps use browser animation-frame timestamps. FPS is derived from the median frame gap. Heap is read after navigation and input settle, followed by garbage collection. **¹ Peak RAM** is the sampled sum of the Chrome process working sets across load and both gestures. Shared pages can appear in multiple working sets. The browser is reused with back/forward caching disabled. Part selection measures the synchronous WebView footprint UUID API call, excluding paint. Dashes indicate unmeasured values.

The benchmark used three rotated trials on each board and viewer, with identical local files and each viewer’s default layers and fit. Browser frame timing includes scheduling overhead. GPU times use asynchronous WebGL elapsed queries around draw commands. Compositing and physical phone performance were outside this run. [Detailed method and raw trials](docs/RENDERER-COMPARISON.md#adaptive-wheel-settle) · [Shorter comparison and separate 3D tests](https://wayri.github.io/kicad-webview/docs/performance/) · [Archived 1.2.4 charts](https://wayri.github.io/kicad-webview/#benchmarks-124)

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

## Frequently Asked Questions (FAQ)

- **How do I embed an interactive KiCad PCB or schematic in HTML, GitHub Pages, Docusaurus, MkDocs, or a web app?**
  Install `@wayrisignals/kicad-webview` from npm (`import { Viewer } from '@wayrisignals/kicad-webview'`), load the single CDN script (`kicad-webview.min.js`) with zero build step, or drop in `embed.html` as an `<iframe>`. Everything renders client-side in WebGL2 with no backend server.
- **When should I choose KiCad WebView vs. KiCad Online vs. KiCanvas vs. InteractiveHtmlBom?**
  Choose **KiCad WebView** (`MPL-2.0`) to embed interactive 2D schematics, PCB layouts, 3D boards, Gerbers/Excellon, BoMs, or saved analysis overlays into your own website or app, or to export a single-file offline HTML viewer. Choose **[KiCad Online](https://github.com/wayri/KiCad-Online)** to inspect, diff, and comment on KiCad repositories directly in Chrome, Firefox, VS Code, or Android. Choose **KiCanvas** (`MIT`) for a minimal 2D-only custom element, or **InteractiveHtmlBom** (`MIT`) for dedicated manual bench assembly sheets.
- **Is KiCad WebView free for commercial and proprietary websites or applications?**
  Yes. KiCad WebView is licensed under **MPL-2.0**, permitting personal, open-source, and commercial/proprietary integration without royalties (preserve notices and file-level source availability on covered MPL files).
- **How can I share an interactive KiCad board offline in Slack, email, or an archive?**
  Use the browser-only [HTML exporter](https://wayri.github.io/assets/demos/export.html) (or `standalone-html.mjs`) to bundle your `.kicad_sch`, `.kicad_pcb`, or `.zip` project and the viewer into one self-contained `.html` file.

## Build & Verify Locally

Requires Node.js 22+ for development (visitors need no Node.js):

```sh
npm ci && npm run build:3d && npm run build && npm test && npm run preview
```

## Scope, Docs & License

- **Read-only viewer:** Does not edit KiCad files, run native ERC/DRC/SPICE engines, or certify manufacturing readiness. See [compatibility & limits](docs/KICAD-COMPATIBILITY.md) and [mobile guidance](docs/MOBILE-PERFORMANCE.md).
- **Docs:** [Public API](docs/PUBLIC-API.md) · [API stability and upgrades](docs/API-STABILITY.md) · [Hosting](docs/HOSTING.md) · [Examples](examples/) · [Integrations](integrations/README.md) · [Security](SECURITY.md) · [AI/LLM Reference (`llms-full.txt`)](https://wayri.github.io/llms-full.txt)
- **License:** **[MPL-2.0](LICENSE)** — free for personal and commercial use, including proprietary host apps (keep notices and covered-file source availability; [details](LICENSING.md) · [third-party notices](THIRD-PARTY-NOTICES.md)). Independent of KiCad.
- **Support:** Voluntary [sponsorship](https://wayri.github.io/kicad-webview/sponsor/) or optional paid integration support at **support.kivi@sigharmonic.com**.
