# KiCad WebView 1.2.7

- Dense 3D net inspection keeps highlighted traces and gold vias visible during zoom, pan and orbit. It loads a small motion mesh on demand and restores exact saved geometry when movement settles.
- The default dense net view uses direct rendering and releases inactive post-processing targets. Clearing the selection restores the selected quality pipeline. Photoreal Fast and Presentation keep their explicit presets.
- Layout avoids redundant first paints and defers pad and net labels. Dense layouts reuse a bounded GPU frame during pan and zoom, then redraw exact geometry. Software WebGL falls back to Canvas2D.
- Portable HTML reviews support project-wide comments and location links to the saved schematic, PCB or 3D view. The host controls whether the review can be edited.

See the [renderer benchmarks](RENDERER-COMPARISON.md) for the desktop and emulated-touch results and their measurement limits.
