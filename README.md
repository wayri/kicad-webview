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

The [KiCad Online 0.68.20 comparison on Marble and KERO](https://github.com/wayri/KiCad-Online/blob/main/docs/BENCHMARKS.md) is a separate study with its own WebView baseline and trial conditions. The matrix below measures the deferred 3D WebView source build.

**2.0.0 Marble BoM import** went from 432.8 to 394.7 ms median, with peak process memory falling from 448.2 to 387.6 MiB and identical reports. These are cold-process BoM measurements. [KERO, Marble and test method](docs/WORKSPACE.md#bom-import-benchmark).

**45 trials across three boards.** Each board compares the WebView deferred 3D source build, published WebView 1.2.7, KiCanvas, Huaqiu ECAD Viewer SDK, and the KiCad Prism browser engine. The image and tables report medians of all three rounds per board and build.

[Every recorded trial](docs/benchmarks/webview-deferred-3d-trials.md) | [Raw GPU sampling and engine hashes](docs/benchmarks/webview-deferred-3d-matrix.json) | [Method and earlier comparisons](docs/RENDERER-COMPARISON.md#deferred-3d-and-exact-wheel-redraw)

![Complete five-build PCB Layout comparison on KERO, OLIMEX and Marble](docs/images/benchmark-deferred-3d.svg)

<!-- benchmark tables:start -->

### Load, memory and input response

| Board | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| KERO Encoder | WebView deferred 3D source build | 155 ms | 8.9 MiB | 772.4 MiB | 33.6 ms | 23 ms | 0.4 ms / 0.7 ms |
| KERO Encoder | WebView 1.2.7 | 202 ms | 10.1 MiB | 792.2 MiB | 32.5 ms | 157 ms | 0.3 ms / 0.9 ms |
| KERO Encoder | KiCanvas | 183 ms | 5.0 MiB | 784.4 MiB | 33 ms | 24 ms | — |
| KERO Encoder | Huaqiu ECAD Viewer SDK | 157 ms | 7.1 MiB | 799.5 MiB | 32.7 ms | 32 ms | — |
| KERO Encoder | KiCad Prism browser engine | 247 ms | 9.0 MiB | 883.3 MiB | 33.1 ms | 21 ms | — |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView deferred 3D source build | 234 ms | 21.1 MiB | 933.8 MiB | 34.7 ms | 30 ms | 2.2 ms / 3.4 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView 1.2.7 | 231 ms | 23.9 MiB | 890.4 MiB | 33 ms | 156 ms | 2.1 ms / 3.2 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCanvas | 436 ms | 10.4 MiB | 1006.5 MiB | 32.7 ms | 20 ms | — |
| OLIMEX ESP32-P4-DevKit Rev D1 | Huaqiu ECAD Viewer SDK | 299 ms | 11.6 MiB | 981.3 MiB | 32.7 ms | 25 ms | — |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCad Prism browser engine | 357 ms | 20.6 MiB | 1001.0 MiB | 33.1 ms | 21 ms | — |
| Berkeley Lab Marble | WebView deferred 3D source build | 1.36 s | 82.4 MiB | 1588.9 MiB | 35.9 ms | 32 ms | 5.7 ms / 8.1 ms |
| Berkeley Lab Marble | WebView 1.2.7 | 1.33 s | 256.6 MiB | 1709.5 MiB | 32.3 ms | 313 ms | 6.2 ms / 7.4 ms |
| Berkeley Lab Marble | KiCanvas | 4.75 s | 97.5 MiB | 1804.8 MiB | 32.8 ms | 29 ms | — |
| Berkeley Lab Marble | Huaqiu ECAD Viewer SDK | 4.20 s | 94.5 MiB | 1868.3 MiB | 32.6 ms | 20 ms | — |
| Berkeley Lab Marble | KiCad Prism browser engine | 1.82 s | 100.2 MiB | 2241.8 MiB | 32.9 ms | 22 ms | — |

### Wheel and pan frame pacing

| Board | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| KERO Encoder | WebView deferred 3D source build | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| KERO Encoder | WebView 1.2.7 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| KERO Encoder | KiCanvas | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| KERO Encoder | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| KERO Encoder | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 17 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView deferred 3D source build | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView 1.2.7 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| Berkeley Lab Marble | WebView deferred 3D source build | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| Berkeley Lab Marble | WebView 1.2.7 | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| Berkeley Lab Marble | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| Berkeley Lab Marble | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| Berkeley Lab Marble | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |

### GPU draw time

| Board | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| --- | --- | ---: | ---: | ---: |
| KERO Encoder | WebView deferred 3D source build | 1.19 ms | 1.39 ms | 0.50 ms |
| KERO Encoder | WebView 1.2.7 | 1.09 ms | 1.28 ms | 0.40 ms |
| KERO Encoder | KiCanvas | 1.36 ms | 1.14 ms | 0.93 ms |
| KERO Encoder | Huaqiu ECAD Viewer SDK | 1.53 ms | 1.85 ms | 1.40 ms |
| KERO Encoder | KiCad Prism browser engine | 1.93 ms | 2.31 ms | 0.58 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView deferred 3D source build | 4.15 ms | 2.04 ms | 4.03 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView 1.2.7 | 0.22 ms | 1.69 ms | 2.78 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCanvas | 2.68 ms | 4.07 ms | 2.68 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | Huaqiu ECAD Viewer SDK | 4.25 ms | 4.09 ms | 1.99 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCad Prism browser engine | 3.35 ms | 4.56 ms | 3.35 ms |
| Berkeley Lab Marble | WebView deferred 3D source build | 5.79 ms | 4.06 ms | 4.91 ms |
| Berkeley Lab Marble | WebView 1.2.7 | 0.95 ms | 5.19 ms | 5.07 ms |
| Berkeley Lab Marble | KiCanvas | 12.16 ms | 11.51 ms | 10.92 ms |
| Berkeley Lab Marble | Huaqiu ECAD Viewer SDK | 21.17 ms | 19.05 ms | 14.84 ms |
| Berkeley Lab Marble | KiCad Prism browser engine | 14.78 ms | 12.61 ms | 10.17 ms |

<!-- benchmark tables:end -->

**Marble.** The WebView source build cut final draw from 313 ms to 32 ms and post-GC JavaScript heap from 256.6 MiB to 82.4 MiB against WebView 1.2.7. It used the lowest sampled browser RAM and retained JavaScript heap in this Marble run. Huaqiu reached the final draw in 20 ms, and the source build had the highest wheel-response p95 at 35.9 ms.

**KERO and OLIMEX.** Final draw fell from 157 to 23 ms on KERO and 156 to 30 ms on OLIMEX against 1.2.7. Prism reached 21 ms on KERO and KiCanvas reached 20 ms on OLIMEX. KiCanvas retained the smallest JavaScript heap on both. The source build had the lowest sampled peak browser RAM on KERO, while WebView 1.2.7 used the least on OLIMEX.

These measurements describe the identified source build. See the methodology for the exact bundle hash and separate desktop and emulated-touch fidelity checks.

**Ready** covers viewer initialization, local PCB loading, and the first draw plus two animation frames. **Wheel response** is input-to-next-frame latency. **Final draw** is elapsed time from the last wheel input to the last observed drawing call. Frame gaps use browser animation-frame timestamps. FPS is derived from the median frame gap. Heap is read after navigation and input settle, followed by garbage collection. **¹ Peak RAM** is the sampled sum of the Chrome process working sets across load and both gestures. Shared pages can appear in multiple working sets. The browser is reused with back/forward caching disabled. Part selection measures the synchronous WebView footprint UUID API call, excluding paint. Dashes indicate unmeasured values.

The benchmark used three rotated trials on each board and viewer, with identical local files and each viewer’s default layers and fit. Browser frame timing includes scheduling overhead. GPU times use asynchronous WebGL elapsed queries around draw commands. Compositing and physical phone performance were outside this run. [Detailed method and raw trials](docs/RENDERER-COMPARISON.md#deferred-3d-and-exact-wheel-redraw) · [Shorter comparison and separate 3D tests](https://wayri.github.io/kicad-webview/docs/performance/) · [Archived 1.2.4 charts](https://wayri.github.io/kicad-webview/#benchmarks-124)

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
