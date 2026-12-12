# Browser renderer comparison

Measured using one headless Chrome tab, SwiftShader, and identical public KiCad PCB bytes served over loopback. The desktop viewport was 1280 × 760 at DPR 1. The narrow run used a 390 × 760 emulated viewport and the same wheel input. The board inputs were the bundled KERO Encoder PCB and the 44,059,775-byte Berkeley Lab Marble PCB at `a426777d92c0f22a546d4740b419a3937e0c1f90`.

Each row is one exploratory pass. Ready includes the browser module, local board load and first rendered frames. The wheel column measures trusted wheel event to the next animation frame, including event scheduling. Last draw measures the last observable main-thread draw after the final wheel event in the observation window. GPU completion is outside this instrumentation. Heap is a single post-gesture JavaScript heap sample from a reused tab. It can include retained data from an earlier navigation. Peak process and GPU memory require separate measurements. Each engine used its own default layer set and fit policy.

## KERO desktop comparison

| Renderer | Ready | Wheel p95 | Last observed draw |
| --- | ---: | ---: | ---: |
| WebView 1.2.6 | 507 ms | 480 ms | 169 ms |
| WebView candidate before software-backend selection | 280 ms | 458 ms | 413 ms |
| WebView candidate with automatic Canvas2D | 526 ms | 133 ms | 138 ms |
| KiCanvas | 779 ms | 245 ms | 15 ms |
| Huaqiu ECAD Renderer 0.2.6 | 499 ms | 15 ms | 15 ms |
| Prism ECAD engine | 641 ms | 265 ms | 18 ms |

On the 390 px KERO viewport, WebView selected Canvas2D and measured 118 ms p95 with the last observed draw at 126 ms. The three comparison engines reported p95 values of 183 ms for KiCanvas, 16 ms for Huaqiu, and 413 ms for Prism. Huaqiu was rerun with a viewport-size canvas so the trusted wheel events reached the drawing.

## Marble desktop comparison

| Renderer | Ready | Wheel p95 | Last observed draw |
| --- | ---: | ---: | ---: |
| WebView candidate, software WebGL | 2.87 s | 12,894 ms | 4,724 ms |
| WebView candidate, Canvas2D experiment | 2.02 s | 107 ms | 295 ms |
| WebView candidate with automatic Canvas2D | 2.04 s | 103 ms | 300 ms |
| KiCanvas | 16.98 s | 2,915 ms | 658 ms |
| Huaqiu ECAD Renderer 0.2.6 | 10.64 s | 547 ms | 515 ms |
| Prism ECAD engine | 4.02 s | 2,451 ms | 379 ms |

The automatic fallback on the 390 px Marble viewport opened in 2.18 seconds and measured 111 ms p95 with the last observed draw at 298 ms. The post-gesture JavaScript heap sample was 331 MiB. Desktop sampled 341 MiB with the automatic fallback and 528 MiB with software WebGL in the exploratory run. These are sampled heap figures.

The Marble result drove software-backend selection. Known software renderers now use the Canvas2D path before allocating the 2D WebGL buffers. Hardware GPUs and contexts with undisclosed renderer identity continue through the existing WebGL selection. The 2D fallback and its bitmap lifecycle adapt the motion work from KiCad Online, and the 3D renderer now filters plated via walls by the saved copper depths currently visible. This has no bearing on 3D renderer speed. The comparative CPU fallback replay on the 726,156-byte KERO PCB recorded one geometry pass per 24 small pan steps after the port, down from 24, with one cached bitmap copy. That isolated Node workload uses stub canvas calls and measures execution work independently of browser or GPU timing.

## Hardware viewport follow-up

The follow-up used headless Chrome 158 on Intel Arc 140T with ANGLE D3D11. Its inputs were the same three public boards used in KiCad Online's comparison. The pinned source revisions were CM5 Minima Rev2 at `e9dbac2df2d8a7606cb91eae80b1b3b740250910`, IcePi SBC at `45037f8522e6b95649ab43772b08fe223cb87f01`, and Jumperless V5 at `743e2af7b3ee332aaa7ebcf9ba2af20f62c32568`. The baseline was the preceding local WebView bundle with software backend selection already in place.

The driver used one isolated browser profile, disabled HTTP caching and alternated the baseline and candidate over three rounds at 1100 × 750 and DPR 1. Ready includes the local viewer module and board fetch, initialization, and two animation frames. Gesture results are the median of each round's p95 animation-frame gap across 20 trusted inputs spaced 30 ms apart. The last settled draw records JavaScript wall time for the exact draw call. It excludes the gesture debounce and GPU completion.

### Desktop Layout

| Board | Ready baseline → candidate | Candidate zoom / pan p95 | Candidate settled zoom / pan draw |
| --- | ---: | ---: | ---: |
| CM5 Minima Rev2 | 273 → 216 ms | 16.8 / 16.8 ms | 0.8 / 0.7 ms |
| IcePi SBC | 324 → 372 ms | 16.8 / 16.8 ms | 1.2 / 0.9 ms |
| Jumperless V5 | 1,105 → 1,035 ms | 16.8 / 16.8 ms | 2.1 / 1.8 ms |

The candidate removed two redundant exact paints in each Layout trial. Idle mounting defers the pad and net label index until labels are enabled. On IcePi and Jumperless, 37 of 40 motion frames reused the previous GPU color surface instead of resubmitting the saved geometry. The preview is limited to dense front-side views and at most 8 MB of GPU color storage. It refreshes when the camera moves far enough to expose more than 12% of an edge, then releases the surface and redraws the original geometry at settle. Median desktop frame gaps stayed near the 60 Hz frame interval in both builds.

A single additional replay at 390 × 844 and DPR 2 verified zoom and pan on all three boards. Jumperless reached its first view in 1.25 s, up from 1.06 s for the baseline. Its observed settled zoom and pan draw calls took 6.4 and 1.9 ms, down from 14.3 and 3.3 ms. These results describe an emulated viewport with the same desktop GPU and mouse inputs. Physical mobile GPU and touch performance need separate measurements.

Earlier same-machine KiCad Online runs recorded Prism at 431, 592 and 2,184 ms ready for CM5, IcePi and Jumperless and KiCanvas at 771, 4,773 and 3,411 ms. Their respective zoom p95 values were 16.9/33.3/33.3 ms and 16.8/16.8/16.8 ms. Those runs used each engine's default presentation and took place in a separate benchmark window. The WebView baseline in the table controls for changes already present in the local candidate before this follow-up.

A separate Jumperless CPU sampling replay showed time in geometry compilation, buffer uploads, garbage collection and text measurement. This was one profiled pair. Ready and gesture timings above use the unprofiled runs.

### 3D with GND selected

| Board | Ready | Zoom p95 | Pan p95 | Orbit p95 |
| --- | ---: | ---: | ---: | ---: |
| CM5 Minima Rev2 | 1.08 s | 16.8 ms | 16.8 ms | 16.8 ms |
| IcePi SBC | 1.43 s | 16.8 ms | 16.7 ms | 16.8 ms |
| Jumperless V5 | 3.46 s | 101.7 ms | 83.3 ms | 83.4 ms |

All selected 3D trials accepted the inputs and changed the camera. The candidate's changes target Layout. Jumperless showed substantial timing variance across trials on the same 3D engine, so the measurements establish a remaining selected-3D bottleneck without attributing the differences to the Layout changes.

### Jumperless selected-net motion preview

The 3D follow-up used the same Jumperless V5 source and selected its saved GND net. The assembled, dim-highlight view on dense boards now keeps the selected traces, pads and gold vias visible while the camera moves. It temporarily omits dimmed copper and displays expensive selected zone fills as outlines where an outline is available. Its lazily generated motion substrate keeps the saved board outline and mechanical cutouts while deferring fine drill geometry. Modes that cast a substrate shadow keep the full substrate. Settling restores the full geometry and display resolution. The motion framebuffer is capped at 300,000 pixels. The 3D viewer also skips demo-control raycasting when the host has created no demo surfaces.

Desktop at 1100 × 750, DPR 1, three paired GND-selected trials on Intel Arc 140T. The table gives the median p95 frame gap across each variant's three runs. One baseline run had gaps above one second, and one candidate orbit run had a 344 ms p95 gap.

| Desktop gesture | Baseline | Motion preview |
| --- | ---: | ---: |
| Zoom | 153 ms | 67 ms |
| Pan | 168 ms | 17 ms |
| Orbit | 170 ms | 17 ms |

The 390 × 844, DPR 2 run used emulated touch on the same desktop GPU. Three paired trials verified that pinch changed camera distance, one-finger pan moved the target, and one-finger orbit rotated around the target. GND stayed selected, and the viewer returned to its full drawing-buffer size after movement.

| Touch gesture | Baseline | Motion preview |
| --- | ---: | ---: |
| Pinch zoom | 142 ms | 79 ms |
| Pan | 100 ms | 17 ms |
| Orbit | 83 ms | 17 ms |

The preview added 5,184 bytes to tracked geometry on this board. Measured post-GC JavaScript heap changed from about 235 MiB to 233 MiB, and tracked textures were about 32 MiB in both builds. These measurements cover the browser's reported JavaScript heap and viewer-tracked buffers. Peak process memory and total GPU allocations were outside the measurement.

#### WebView 1.2.7 follow-up

Dense dimmed net inspection in the default quality presets now uses the direct render path before and during input. Clearing the selection rebuilds the chosen post-processing pipeline. During a wheel or pinch dolly, the temporary framebuffer caps at 160,000 pixels until the gesture settles. Offscreen rigid glow meshes use their saved geometry bounds for culling. The selected net, camera motion and full-resolution settled drawing buffer all passed the paired checks.

These are three paired repeats against the previous local motion-preview candidate on the same Intel Arc GPU. Values are median p95 browser frame gaps in milliseconds, and gesture scripts also checked camera distance, target travel and orbit independently.

| Mode | Zoom baseline → 1.2.7 | Pan baseline → 1.2.7 | Orbit baseline → 1.2.7 |
| --- | ---: | ---: | ---: |
| Desktop wheel and mouse | 33.3 → 38.4 | 16.8 → 16.8 | 16.8 → 23.4 |
| 390 px emulated touch | 48.3 → 33.3 | 16.7 → 16.8 | 16.7 → 16.8 |

The slowest desktop zoom trial's p95 improved from 86.6 to 52.4 ms. Desktop median performance varied between runs. The post-GC JavaScript heap remained near 232 MiB, and tracked geometry and textures remained near 20 and 32 MiB respectively. Physical phone performance needs separate measurement.

## Scope and reproduction

- KiCanvas used the published browser module with SHA-256 `ca910f25276c3efb9aacb3a5d6341d4d9af4736d4c875fb0440d2cc856865ab7`. The embedded reader supports schematic and board interaction. [KiCanvas embed documentation](https://kicanvas.org/embedding/)
- Huaqiu used the official interactive PCB SDK at `@huaqiu/ecad-renderer@0.2.6/pcb` and the `@huaqiu/kicad-sexpr-parser@0.1.1` parser. The hosted conversion and model services were outside this run. [ECAD Viewer sources](https://github.com/Huaqiu-Electronics/ecad-viewer) · [ECAD Renderer package](https://www.npmjs.com/package/@huaqiu/ecad-renderer)
- Prism used the raw-PCB path of its checked-in ECAD browser runtime from commit `d262236964c3f754d17494213ddfc7f04654c45d`. Prism's hosted native design bundles have separate preparation, cache, and load costs. [Pinned Prism build manifest](https://github.com/krishna-swaroop/KiCAD-Prism/blob/d262236964c3f754d17494213ddfc7f04654c45d/frontend/public/ecad-viewer.manifest.json) · [Prism releases](https://github.com/krishna-swaroop/KiCAD-Prism/releases)
- InteractiveHtmlBom is an assembly and component-search reference. Native KiCad remains the rendering and electrical-rule reference. Neither is included in the wheel timing table. [InteractiveHtmlBom](https://github.com/openscopeproject/InteractiveHtmlBom) · [KiCad CLI](https://docs.kicad.org/10.0/en/cli/cli.html)

The [browser driver](../scripts/benchmark-browser-viewers.mjs) reads staged public JS assets from `WEBVIEW_BENCH_STAGE` or `.benchmark-tmp`. Use `webview-1.2.6.js` for the baseline, `kicanvas.js` for the KiCanvas module, `huaqiu.js` and `huaqiu-parser.js` for the bundled Huaqiu ESM modules, and `prism.js`, `parser.worker.js`, `ecad-renderer.js`, and `prism-kicad-analytic.wasm` for the pinned Prism sources. Use `WEBVIEW_BENCH_MARBLE` for the retained public Marble PCB and `WEBVIEW_BENCH_CHROME` to override the Chrome executable. Rebuild `dist` before comparing a new candidate. The local server serves only the staged runtime assets and the public fixture paths.

~~~text
node scripts/benchmark-browser-viewers.mjs kero baseline,candidate,kicanvas,huaqiu,prism 1280 1
node scripts/benchmark-browser-viewers.mjs marble candidate 390 1
node scripts/benchmark-motion-fallback.cjs
~~~

## WebView 1.2.7 expanded Layout comparison

The WebView 1.2.7 run adds OLIMEX and separate wheel and pan measurements to the hardware PCB comparison. One Chrome 158.0.8127.107 headless tab on Intel Arc 140T (ANGLE D3D11) ran at 1280 × 760 and DPR 1. Each browser engine used the same exact local KiCad PCB within each board group, its own default layers and fit, and disabled HTTP caching. The four engines ran in rotated order over three trials per board. The [36 individual trials and input hashes](benchmarks/webview-1.2.7-layout.json) identify the exact release and engine assets.

- **Workload.** 48 alternating ±32 px wheel inputs at the same viewport anchor per run, then 32 pan move events across an 80 px out-and-back drag using each engine's pan button. The driver waited 28 ms between input submissions, in addition to dispatch time. Draw activity was checked in both phases.
- **Ready and response.** Ready starts before the engine import and ends after the first drawing and two animation frames. Wheel response uses the trusted event timestamp to the next animation-frame callback. The final draw observer keys off drawing calls on a connected drawing surface, within 750 ms after wheel submissions stop. It includes any settle delay.
- **Frame pacing.** p95, p99 and the share of frame gaps greater than 33 ms use successive animation-frame timestamps during input. Table entries are medians of the three per-run values. FPS is the reciprocal of the median frame gap. These are callback timings and cover browser scheduling. GPU completion, presentation rate and draw fidelity require separate measurements. A 33.3 ms frame interval counts above the 33 ms threshold, so the percentage depends on browser callback cadence as well as renderer workload.
- **Memory and selection.** The reused timing tab retained heap across navigations. The heap column uses a separate replay with the browser back/forward cache disabled and a blank-page navigation between viewers. Each board/viewer pair has one CDP JavaScript heap sample after its first draw settled and a forced garbage collection. Selection times cover synchronous WebView `selectPart(uuid, {locate:false})` calls on up to 20 saved footprints per run after the heap sample. Paint and time to cross-probe another view are outside the selection measurement. The other engines have no selection timing in this run.

The workload covers browser-only PCB Layout. It uses the Huaqiu PCB SDK and the Prism raw-PCB runtime. The complete applications' server conversion and prepared-bundle load paths have separate timings. The original shorter comparison uses fewer input events and a different workload. [Shorter paired comparison and separate 3D measurements](https://wayri.github.io/kicad-webview/docs/performance/)

## Marble memory and zoom follow-up

The optimized candidate releases the large PCB parse snapshot after opening a view. The inspector keeps its PCB geometry and saved identities, while a subsequent 3D mount can reparse the exact saved source on demand. WebGL uploads polygon fans without a second board-wide staging array. Hardware WebGL restores the exact drawing after 84 ms without a wheel event. The Canvas2D fallback retains its existing timing and the final renderer preserves fills, traces, and drills.

The [39 paired timing trials with GPU and memory samples](benchmarks/webview-marble-render-benchmark.json) use the same three PCB inputs, 48 wheel events and 32 pan moves, and the same engine builds as the expanded comparison. Marble includes the published WebView 1.2.7 bundle as a baseline. Candidate rows use the optimized local build, identified by bundle hash in the data. Browser HTTP caching and the back/forward cache are disabled. The driver navigates to a blank page and collects garbage between trials and rotates the engines' order within each board group.

- **CPU-observed settle.** Final draw measures elapsed time from the last wheel input to the final observed drawing call. It includes the settle timer and scheduling. Browser frame gap and wheel/pan input metrics keep the definitions above.
- **GPU draw.** WebGL elapsed timer queries bracket drawing commands issued in one JavaScript task per context, including WebGL2 motion blits. They resolve asynchronously outside the active gesture. Disjoint queries are discarded. Wheel and pan columns are medians of per-run p95 query durations. Final GPU draw is the last measured wheel draw, using a separate settled query where the engine submitted one. Timers cover the instrumented WebGL commands. Canvas2D overlays, compositing, presentation, and browser input wait are outside this metric.
- **Peak RAM.** Every 250 ms, the driver takes Chromium's process list for the benchmark browser and sums those Windows process working sets. Each trial reports its largest observed sum across board load, zoom and pan. The sum can count shared pages more than once and sampling can miss a short peak. The browser is reused within a board group, so process caches can carry between trials. The JavaScript heap column is a separate CDP post-GC sample taken after both gestures.

These timings describe the browser PCB engines. Server conversion and prepared-cache loading in the complete Huaqiu and Prism applications are outside this run.

## Complete Layout matrix

The [complete matrix](benchmarks/webview-layout-trials.md) adds published WebView 1.2.7 on KERO and OLIMEX. All five builds ran again on all three boards with the same wheel, pan, GPU-query and RAM-sampling protocol above. The optimized candidate uses the bundle built from the renderer changes in [`3f3003f`](https://github.com/wayri/kicad-webview/commit/3f3003f). The engine and PCB hashes match the Marble follow-up. Each board ran in one browser instance, with a blank navigation and garbage collection between trials and the five-engine order rotated across the three rounds.

The [fixed-delay chart and tables](https://github.com/wayri/kicad-webview/blob/d80c5bfa501d03a7e62e8e8e5f8986bd894a7f54/README.md#performance-benchmarks) summarize those 45 trials. The trial report includes every measurement in execution order. [Raw per-trial data](benchmarks/webview-layout-matrix.json) retains the GPU samples and the number of samples collected. Selection timings are available for the two WebView builds through their shared saved-footprint API.

Use the published 1.2.7 row on each board for a baseline from this same matrix. The [earlier 1.2.7 expanded comparison](#webview-127-expanded-layout-comparison) and [39-trial GPU and RAM follow-up](benchmarks/webview-marble-render-benchmark.json) remain available as separate runs. The earlier expanded comparison often reported an approximately 30 FPS browser callback cadence, so its greater-than-33-ms column counted many callbacks near 33.3 ms. That threshold alone cannot attribute the delay to a renderer. The browser-only timings also leave hosted conversion, GPU presentation, visual fidelity, and native mobile performance outside the comparison.


## Adaptive wheel settle

The [adaptive candidate](https://github.com/wayri/kicad-webview/commit/c3e3b7f5ab05ec1e8928f84adb35e9d083022fcd) uses a 48 ms quiet period after the first wheel event. Within a burst it uses the observed input gap plus 16 ms, bounded from 48 to 124 ms. The wheel timer restarts as input arrives. When the gesture settles, WebView draws the exact saved PCB geometry at the final camera, using the existing WebGL path. Canvas2D and pointer-pinch timing keep their existing policies.

The [complete adaptive-zoom matrix](benchmarks/webview-adaptive-zoom-trials.md) reruns all 45 trials with the same fixtures, viewport, gestures, GPU timing and working-set sampling. The published 1.2.7 bundle and three comparison engines retain the same checksums. The [previous 84 ms matrix](benchmarks/webview-layout-trials.md) is a separate run. The [raw data](benchmarks/webview-adaptive-zoom-matrix.json) identifies the candidate and previous source builds.

The targeted Marble replays ran the fixed and adaptive candidates in rotated order. The fixed candidate took 91 to 104 ms to reach the final observed draw in the desktop fast and variable wheel bursts. The adaptive candidate took 54 to 71 ms. All tested bursts kept one exact draw after input. The adaptive candidate also finished one exact draw after an emulated two-finger pinch at 390 CSS pixels. Each test checked the final camera and compared the WebGL and text draw command sequence with a fresh exact redraw at that camera. This checks the preview-to-exact handoff on the tested input sequences. The gesture results are in the raw data separately from the 45-trial matrix.

## Deferred 3D and exact wheel redraw

The [full trial report](benchmarks/webview-deferred-3d-trials.md) and [raw data](benchmarks/webview-deferred-3d-matrix.json) cover 45 completed runs. Each of KERO, OLIMEX and Marble ran three rotated rounds with five viewers using the same local PCB bytes and their default layers and fit. KERO uses the first complete run. OLIMEX and Marble use full reruns following an interrupted attempt. The environment was headless Chrome 159.0.8154.58 on Intel Arc 140T via ANGLE Direct3D11, 1280 × 760 at DPR 1. The raw data pins the PCB revisions and every renderer module. The WebView build adds measured exact wheel redraw, packed spatial indexing, bounded upload chunks and deferred initialization of the bundled 3D engine, with a 5 ms direct-draw budget.

The driver dispatched 48 trusted wheel events and 32 pan moves with 28 ms pauses between inputs. Ready ends after the first draw and two animation frames. Wheel response is input to the next animation frame, and final draw is elapsed time from the last wheel event to the last observed drawing call. GPU p95 uses WebGL elapsed queries per trial. Final GPU time uses the last settled query, or the last wheel query when no later draw occurs. JS heap is sampled after garbage collection. Peak RAM samples sum browser process working sets every 250 ms and can count shared pages more than once. Part selection times the synchronous WebView footprint API. Small differences can reflect trial variance.

Separate gesture checks compared the exact final camera and draw command sequence with a forced redraw on all three desktop boards and a 390 px emulated Marble pinch. The later stencil-batching candidate also had pixel-matching checks on desktop OLIMEX and Marble and the emulated Marble pinch. The 45-trial performance figures apply to the deferred-3D build recorded in the dataset. [Earlier adaptive run](benchmarks/webview-adaptive-zoom-trials.md) | [Earlier fixed-delay run](benchmarks/webview-layout-trials.md)

## Published WebView 2.0.4

The [36-trial comparison](benchmarks/webview-2.0.4-layout-trials.md) uses the exact ES module from the npm 2.0.4 tarball. The [raw matrix](benchmarks/webview-2.0.4-layout-matrix.json) identifies every module and fixture by SHA-256. Each of KERO, OLIMEX and Marble ran three rotated rounds with four viewers on Chrome 159.0.8154.58 at 1280 × 760 and DPR 1. The Intel Arc 140T used ANGLE Direct3D11. The viewer comparison used the same pinned KiCanvas, Huaqiu and Prism engines as the earlier source-build test.

The wheel and pan sequences, frame timing, WebGL timer queries, heap readings and 250 ms sampled browser working sets follow the method above. Browser process working sets can count shared pages more than once. This measures desktop PCB Layout on identical local files. The [previous deferred-3D matrix](benchmarks/webview-deferred-3d-trials.md) remains available as a separate historical comparison.
