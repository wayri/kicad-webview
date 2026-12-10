# Workspace viewer

The Workspace Viewer is included in KiCad WebView 2.0.0. It uses one drawing renderer and one top ribbon for **Schematic**, **Layout**, **3D** and **BoM**. The file chooser also opens worksheets and manufacturing drawings. Properties reuse the compact bottom-right panel, or the bottom panel in a narrow embed. Blue and gold chrome is available in both dark and light modes.

## Open a local project

From the WebView checkout with Node.js 22 or later:

```sh
node scripts/workspace-preview.mjs /path/to/my-kicad-project
```

Open the localhost URL printed by the command. The preview serves project drawings and linked WRL/GLB files from the chosen directory. It follows saved changes and keeps the active camera on a refreshed drawing. A save to an inactive, already-listed schematic or board does not rebuild the visible renderer. The 2.0.0 npm artifact provides the CLI as `kicad-webview`. See the [release status](https://wayri.github.io/kicad-webview/docs/releases/) for registry availability.

## Embed a workspace

Give the mount a height and import the source entry or a matching SDK build.

```js
import {WorkspaceViewer} from './kivi-viewer.js';

const viewer = new WorkspaceViewer('#design', {theme:'dark'});
if (await viewer.loadProject('./project.json')) {
  await viewer.showTab('schematic');
}
```

Use `showTab('pcb' | 'schematic' | '3d' | 'bom')` and optionally supply a listed path and exact schematic `instancePath`. Use the native drawing picker for other listed files. BoM loads on demand. The board is preferred for project BoM, with a schematic fallback for projects without a board. A schematic-only BoM covers the active saved sheet. Existing [3D interaction controls](INTERACTIVE-DEMO.md), [saved board overlays](ANALYSIS.md), [WayriCAD results](WAYRICAD-RESULTS.md), and [worksheet and outline APIs](PUBLIC-API.md#worksheets-and-pcb-outlines) work with the same underlying viewer. Interactive parts require host-supplied demo bindings.

## Project inputs

| Input | How to open |
| --- | --- |
| KiCad schematic and PCB | Open a project manifest or select the saved drawing files. Include subsheets at their original relative paths for hierarchy navigation. |
| KiCad project settings | Include the matching `.kicad_pro` in a local file set or ZIP so the viewer can read saved variables and worksheet references. For hosted projects, list drawings and model files in a manifest. |
| Worksheet `.kicad_wks` | Open in the drawing picker, or associate it with a drawing through the project manifest or saved project settings. |
| Gerber and Excellon | Open the selected manufacturing files together or as a ZIP to inspect layers. |
| Linked component models | Include supported WRL/GLB assets in the hosted project. See the [file compatibility guide](KICAD-COMPATIBILITY.md) for embedded models, limits, legacy formats and diagnostics. |
| Simulation setup and results | Open a JSON workbook, a plot CSV, or both from More. |

## Workbooks and simulation data

Use **More → open local files** to select a modern KiCad JSON workbook (`.wbk` or `.kicad_wbk`), a plot CSV, or both. Workbooks display saved analysis types, commands, signals and measurement expressions as text. The plot shows one selectable trace at a time, using the first numeric column as its shared X axis. Comma, semicolon and tab separators are supported. Large plots retain sample extrema when drawing the reduced curve. Use `await viewer.showSimulation({workbook, plot})` to supply text directly.

KiCad stores the workbook setup separately from results. Export numerical samples using **Simulation → File → Export Current Plot as CSV** in the native simulator. Resave legacy text workbooks in a recent KiCad first. Plots use linear axes and require real-valued rectangular samples on a common X column. Complex data and independent X axes per trace need a conversion first. Viewer input does not run SPICE. [KiCad simulator documentation](https://docs.kicad.org/master/en/eeschema/eeschema.html)

## Follow saved updates and drive the view

An LLM or editor working locally saves the normal KiCad files. To request a view change, write a single command object to `.webview-view.json` inside the previewed directory while the preview is open. Replace the file atomically when possible. Add a unique string `id` when sending the same action again, such as consecutive zoom steps. The viewer reads the latest command after its project refresh and applies only display actions.

```json
{"type":"tab","tab":"3d"}
```

Use the same schema directly in a trusted host integration. Await a tab switch before sending a camera command.

```js
await viewer.applyViewCommand({type:'tab', tab:'3d'});
await viewer.applyViewCommand({type:'camera3d', camera:'isometric'});
await viewer.applyViewCommand({type:'orbit', direction:'left', degrees:20});
await viewer.applyViewCommand({type:'zoom', factor:1.2});
```

The API also accepts a full 2D or 3D camera, `file`, `fit`, `theme`, and `properties` commands. Hosted embeds can call `refreshProject(manifest)` when their own save notification arrives, followed by `applyViewCommand`. Only the localhost CLI watches a folder. Commands are limited to the loaded project and typed display operations. The local preview accepts HTTP reads at its loopback address and never writes back to the design. Keep the server local and close it when the review ends. Call `dispose()` when unmounting a hosted viewer.

## BoM import benchmark

Three alternating runs for each build in fresh Node.js 24.14.0 processes on Windows. Identical saved source text was read before measuring `buildBOM()`. Peak RSS is the process high-water mark including the loaded source and runtime. It excludes browser/GPU allocations. Each report matched the baseline byte-for-byte after JSON serialization.

| Saved board | Parts | Baseline median BoM | Candidate median BoM | Baseline median peak RSS | Candidate median peak RSS |
| --- | ---: | ---: | ---: | ---: | ---: |
| KERO Encoder | 79 | 29.4 ms | 26.2 ms | 60.0 MiB | 57.3 MiB |
| Berkeley Lab Marble | 1,006 | 432.8 ms | 394.7 ms | 448.2 MiB | 387.6 MiB |

Baseline is `da04dc1`. Marble PCB SHA-256 is `482850dbaaef9157e2e98af765a3c0d4d9c9f800daae224a54bf10e0621f52b0`. The measured change reuses packed zone coordinates during parsing and preserves the existing input-size checks. The existing [matched browser Layout comparison](RENDERER-COMPARISON.md#adaptive-wheel-settle) covers competitor engines. Its retained browser results and these BoM import measurements use different workloads.


Local checks exercised KERO at 1180 px desktop and 390 px mobile emulation. They covered all four view switches, toolbar and menu fit, the properties panel in light mode, workbook and CSV rendering, and command-driven 3D orbit and zoom. Software WebGL was used for this compatibility check.
