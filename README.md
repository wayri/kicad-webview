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

![Three-board PCB Layout benchmark for WebView 1.2.7, KiCanvas, Huaqiu ECAD Viewer SDK and KiCad Prism](docs/images/benchmark-1.2.7-pcb-viewers.svg)

On Marble, WebView reached the first drawing in **6.32 s** and made its final observed draw **352 ms** after the last wheel input. WebView had the shortest median startup and the longest post-wheel redraw time on this board.

### Load, memory and input response

| Board | Viewer | Ready | JS heap | Wheel response p95 | Final draw | Part select p50 / p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| KERO Encoder | WebView 1.2.7 | 472 ms | 9.7 MiB | 64.9 ms | 192 ms | 1.4 ms / 3.1 ms |
| KERO Encoder | KiCanvas | 538 ms | 4.8 MiB | 66.9 ms | 59 ms | â€” |
| KERO Encoder | Huaqiu ECAD Viewer SDK | 503 ms | 7.0 MiB | 73 ms | 61 ms | â€” |
| KERO Encoder | KiCad Prism browser engine | 777 ms | 9.0 MiB | 72.5 ms | 61 ms | â€” |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView 1.2.7 | 580 ms | 23.6 MiB | 72.6 ms | 188 ms | 4.4 ms / 6.9 ms |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCanvas | 966 ms | 10.2 MiB | 67.8 ms | 51 ms | â€” |
| OLIMEX ESP32-P4-DevKit Rev D1 | Huaqiu ECAD Viewer SDK | 846 ms | 11.4 MiB | 67.6 ms | 66 ms | â€” |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCad Prism browser engine | 909 ms | 20.6 MiB | 67.9 ms | 65 ms | â€” |
| Berkeley Lab Marble | WebView 1.2.7 | 6.32 s | 256.4 MiB | 66.8 ms | 352 ms | 17.9 ms / 23.6 ms |
| Berkeley Lab Marble | KiCanvas | 19.89 s | 97.3 MiB | 67.2 ms | 60 ms | â€” |
| Berkeley Lab Marble | Huaqiu ECAD Viewer SDK | 19.74 s | 94.4 MiB | 67.2 ms | 66 ms | â€” |
| Berkeley Lab Marble | KiCad Prism browser engine | 7.46 s | 100.2 MiB | 67.6 ms | 61 ms | â€” |

### Wheel and pan frame pacing

| Board | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| KERO Encoder | WebView 1.2.7 | 30.0 | 33.6 ms / 33.7 ms | 92.36% | 30.0 | 33.6 ms / 36.4 ms | 92.42% |
| KERO Encoder | KiCanvas | 30.0 | 33.6 ms / 33.7 ms | 93.71% | 30.0 | 33.6 ms / 34.6 ms | 95.31% |
| KERO Encoder | Huaqiu ECAD Viewer SDK | 30.0 | 33.6 ms / 33.8 ms | 92.36% | 30.0 | 33.6 ms / 33.9 ms | 92.06% |
| KERO Encoder | KiCad Prism browser engine | 30.0 | 33.7 ms / 33.7 ms | 94.41% | 30.0 | 33.7 ms / 33.8 ms | 93.75% |
| OLIMEX ESP32-P4-DevKit Rev D1 | WebView 1.2.7 | 30.0 | 33.7 ms / 33.8 ms | 92.09% | 30.0 | 33.7 ms / 33.8 ms | 90.32% |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCanvas | 30.0 | 33.6 ms / 33.7 ms | 96.48% | 30.0 | 33.7 ms / 33.7 ms | 94.23% |
| OLIMEX ESP32-P4-DevKit Rev D1 | Huaqiu ECAD Viewer SDK | 30.0 | 33.6 ms / 33.7 ms | 94.44% | 30.0 | 33.7 ms / 33.7 ms | 91.53% |
| OLIMEX ESP32-P4-DevKit Rev D1 | KiCad Prism browser engine | 30.0 | 33.6 ms / 33.7 ms | 91.43% | 30.0 | 33.6 ms / 33.7 ms | 94.92% |
| Berkeley Lab Marble | WebView 1.2.7 | 30.0 | 33.6 ms / 33.7 ms | 92.03% | 30.0 | 33.6 ms / 33.8 ms | 95.24% |
| Berkeley Lab Marble | KiCanvas | 30.0 | 33.6 ms / 33.7 ms | 93.75% | 30.0 | 33.6 ms / 33.7 ms | 93.75% |
| Berkeley Lab Marble | Huaqiu ECAD Viewer SDK | 30.0 | 33.6 ms / 33.8 ms | 93.43% | 30.0 | 33.6 ms / 33.9 ms | 95.08% |
| Berkeley Lab Marble | KiCad Prism browser engine | 30.0 | 33.7 ms / 33.7 ms | 91.43% | 30.0 | 33.6 ms / 33.8 ms | 92.19% |

**Ready** covers viewer initialization, local PCB loading, and the first draw plus two animation frames. **Wheel response** is input-to-next-frame latency. **Final draw** is elapsed time from the last wheel input to the last observed drawing call. Frame gaps use browser animation-frame timestamps. FPS is derived from the median frame gap. Heap is one separate post-GC sample per viewer and board after load. It excludes GPU and total process memory. Part selection measures the synchronous WebView footprint UUID API call, excluding paint. Dashes indicate unmeasured values.

The benchmark used three rotated trials on each board and viewer, with identical local files and each viewerâ€™s default layers and fit. In this headless run, median frame cadence clustered around 30 FPS across all four viewers. A typical 33.3 ms gap counts in the >33 ms column. GPU draw time and physical phone performance were outside this run. [Detailed method and raw trials](docs/RENDERER-COMPARISON.md#webview-127-expanded-layout-comparison) Â· [Shorter comparison and separate 3D tests](https://wayri.github.io/kicad-webview/docs/performance/) Â· [Archived 1.2.4 charts](https://wayri.github.io/kicad-webview/#benchmarks-124)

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
