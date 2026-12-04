# PCB Layout benchmark trials

Every trial in the complete matrix is listed in execution order. Each board ran three rounds with the five builds in rotated order. Round numbers start at 1.

Selection timings use the WebView footprint API and are available for both WebView builds. A dash indicates an unmeasured case. Peak RAM is the sampled sum of Chrome process working sets, which can count shared pages more than once.

[README medians](../../README.md#performance-benchmarks) | [Method](../RENDERER-COMPARISON.md#complete-layout-matrix) | [Raw GPU samples, timing data and hashes](webview-layout-matrix.json)

## KERO Encoder

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 368 ms | 8.5 MiB | 863.5 MiB | 16.7 ms | 143 ms | 0.6 ms / 1.1 ms |
| 1 | WebView optimized candidate | 207 ms | 9.9 MiB | 851.5 MiB | 26.1 ms | 96 ms | 0.4 ms / 1.1 ms |
| 1 | KiCanvas | 305 ms | 5.0 MiB | 895.7 MiB | 23.8 ms | 12 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 333 ms | 7.1 MiB | 906.4 MiB | 25.6 ms | 16 ms | — |
| 1 | KiCad Prism browser engine | 515 ms | 9.1 MiB | 1002.9 MiB | 24.8 ms | 10 ms | — |
| 2 | WebView optimized candidate | 365 ms | 10.1 MiB | 800.8 MiB | 23.7 ms | 107 ms | 0.8 ms / 2.2 ms |
| 2 | KiCanvas | 398 ms | 5.0 MiB | 800.6 MiB | 17 ms | 17 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 166 ms | 7.2 MiB | 847.2 MiB | 17.3 ms | 11 ms | — |
| 2 | KiCad Prism browser engine | 263 ms | 9.0 MiB | 901.0 MiB | 17.5 ms | 10 ms | — |
| 2 | WebView 1.2.7 | 191 ms | 10.1 MiB | 827.7 MiB | 16.9 ms | 142 ms | 0.4 ms / 1.6 ms |
| 3 | KiCanvas | 186 ms | 5.0 MiB | 807.0 MiB | 17.4 ms | 17 ms | — |
| 3 | Huaqiu ECAD Viewer SDK | 170 ms | 7.2 MiB | 814.6 MiB | 17.1 ms | 9 ms | — |
| 3 | KiCad Prism browser engine | 267 ms | 9.0 MiB | 865.5 MiB | 17.1 ms | 10 ms | — |
| 3 | WebView 1.2.7 | 160 ms | 10.1 MiB | 789.3 MiB | 17.3 ms | 143 ms | 0.4 ms / 1.1 ms |
| 3 | WebView optimized candidate | 162 ms | 10.1 MiB | 768.4 MiB | 17.1 ms | 107 ms | 0.4 ms / 0.9 ms |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 16.4 ms | 0.00% |
| 1 | WebView optimized candidate | 120.5 | 16.3 ms / 16.7 ms | 0.00% | 120.5 | 8.7 ms / 16.5 ms | 0.00% |
| 1 | KiCanvas | 120.5 | 8.8 ms / 16.7 ms | 0.00% | 119.0 | 16.3 ms / 16.6 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 120.5 | 8.7 ms / 16.4 ms | 0.00% | 120.5 | 8.7 ms / 16.4 ms | 0.00% |
| 1 | KiCad Prism browser engine | 120.5 | 9 ms / 16.6 ms | 0.00% | 120.5 | 8.6 ms / 15.5 ms | 0.00% |
| 2 | WebView optimized candidate | 120.5 | 8.7 ms / 16.7 ms | 0.00% | 120.5 | 8.7 ms / 16.7 ms | 0.00% |
| 2 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.8 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 120.5 | 8.5 ms / 8.6 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.6 ms | 0.00% |
| 3 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.8 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.7 ms | 0.00% |
| 3 | WebView 1.2.7 | 120.5 | 8.7 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.8 ms | 0.00% |
| 3 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.6 ms | 0.00% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 0.53 ms | 0.60 ms | 3.23 ms |
| 1 | WebView optimized candidate | 0.53 ms | 0.66 ms | 3.27 ms |
| 1 | KiCanvas | 0.43 ms | 0.42 ms | 0.43 ms |
| 1 | Huaqiu ECAD Viewer SDK | 0.93 ms | 0.87 ms | 0.86 ms |
| 1 | KiCad Prism browser engine | 1.05 ms | 1.02 ms | 1.02 ms |
| 2 | WebView optimized candidate | 0.39 ms | 0.35 ms | 2.86 ms |
| 2 | KiCanvas | 1.03 ms | 0.40 ms | 0.31 ms |
| 2 | Huaqiu ECAD Viewer SDK | 0.83 ms | 1.17 ms | 0.73 ms |
| 2 | KiCad Prism browser engine | 1.02 ms | 1.20 ms | 0.91 ms |
| 2 | WebView 1.2.7 | 0.84 ms | 0.68 ms | 0.71 ms |
| 3 | KiCanvas | 0.44 ms | 0.44 ms | 0.39 ms |
| 3 | Huaqiu ECAD Viewer SDK | 1.73 ms | 0.80 ms | 0.83 ms |
| 3 | KiCad Prism browser engine | 1.21 ms | 0.97 ms | 0.77 ms |
| 3 | WebView 1.2.7 | 0.74 ms | 0.73 ms | 0.29 ms |
| 3 | WebView optimized candidate | 0.58 ms | 0.33 ms | 0.30 ms |

## OLIMEX ESP32-P4-DevKit Rev D1

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 1.08 s | 23.8 MiB | 949.2 MiB | 16.5 ms | 138 ms | 5 ms / 6.6 ms |
| 1 | WebView optimized candidate | 457 ms | 23.8 MiB | 989.2 MiB | 16.4 ms | 108 ms | 3.4 ms / 5.5 ms |
| 1 | KiCanvas | 679 ms | 10.3 MiB | 1093.0 MiB | 17.5 ms | 17 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 488 ms | 11.5 MiB | 1064.1 MiB | 16.9 ms | 13 ms | — |
| 1 | KiCad Prism browser engine | 480 ms | 20.6 MiB | 1111.3 MiB | 16.9 ms | 9 ms | — |
| 2 | WebView optimized candidate | 296 ms | 23.9 MiB | 919.5 MiB | 16.9 ms | 102 ms | 3.7 ms / 5.2 ms |
| 2 | KiCanvas | 670 ms | 10.4 MiB | 971.6 MiB | 17.2 ms | 17 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 364 ms | 11.6 MiB | 950.5 MiB | 17.8 ms | 14 ms | — |
| 2 | KiCad Prism browser engine | 483 ms | 20.6 MiB | 967.4 MiB | 17.3 ms | 12 ms | — |
| 2 | WebView 1.2.7 | 401 ms | 23.9 MiB | 917.0 MiB | 16.9 ms | 140 ms | 2.5 ms / 4.3 ms |
| 3 | KiCanvas | 571 ms | 10.4 MiB | 995.0 MiB | 17.7 ms | 10 ms | — |
| 3 | Huaqiu ECAD Viewer SDK | 449 ms | 11.6 MiB | 952.9 MiB | 17.3 ms | 12 ms | — |
| 3 | KiCad Prism browser engine | 659 ms | 20.6 MiB | 931.3 MiB | 16.9 ms | 9 ms | — |
| 3 | WebView 1.2.7 | 283 ms | 23.9 MiB | 854.4 MiB | 16.9 ms | 141 ms | 3.1 ms / 4.7 ms |
| 3 | WebView optimized candidate | 356 ms | 23.9 MiB | 954.4 MiB | 17.2 ms | 105 ms | 4.4 ms / 5.3 ms |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 120.5 | 8.4 ms / 8.6 ms | 0.36% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.8 ms | 0.00% |
| 1 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.8 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.7 ms | 0.00% |
| 1 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.8 ms | 0.00% | 120.5 | 8.7 ms / 8.7 ms | 0.00% |
| 2 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.6 ms | 0.00% |
| 3 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.4 ms / 8.6 ms | 0.00% |
| 3 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 0.22 ms | 4.47 ms | 2.41 ms |
| 1 | WebView optimized candidate | 0.93 ms | 5.38 ms | 3.41 ms |
| 1 | KiCanvas | 4.91 ms | 3.53 ms | 2.77 ms |
| 1 | Huaqiu ECAD Viewer SDK | 2.14 ms | 2.26 ms | 1.39 ms |
| 1 | KiCad Prism browser engine | 2.96 ms | 2.58 ms | 2.17 ms |
| 2 | WebView optimized candidate | 0.28 ms | 3.62 ms | 4.23 ms |
| 2 | KiCanvas | 3.49 ms | 2.70 ms | 3.42 ms |
| 2 | Huaqiu ECAD Viewer SDK | 3.59 ms | 4.13 ms | 3.59 ms |
| 2 | KiCad Prism browser engine | 5.51 ms | 3.42 ms | 3.61 ms |
| 2 | WebView 1.2.7 | 0.41 ms | 2.77 ms | 2.34 ms |
| 3 | KiCanvas | 3.51 ms | 3.83 ms | 3.44 ms |
| 3 | Huaqiu ECAD Viewer SDK | 2.91 ms | 2.77 ms | 2.00 ms |
| 3 | KiCad Prism browser engine | 3.45 ms | 2.52 ms | 2.80 ms |
| 3 | WebView 1.2.7 | 0.28 ms | 3.59 ms | 2.80 ms |
| 3 | WebView optimized candidate | 1.59 ms | 4.19 ms | 3.83 ms |

## Berkeley Lab Marble

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 3.50 s | 256.5 MiB | 1359.1 MiB | 17.4 ms | 299 ms | 12.2 ms / 15.8 ms |
| 1 | WebView optimized candidate | 2.38 s | 204.1 MiB | 1552.6 MiB | 16.9 ms | 101 ms | 11.9 ms / 14.5 ms |
| 1 | KiCanvas | 9.00 s | 97.5 MiB | 1961.2 MiB | 83.6 ms | 10 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 8.06 s | 94.5 MiB | 1765.8 MiB | 17.4 ms | 13 ms | — |
| 1 | KiCad Prism browser engine | 2.58 s | 100.2 MiB | 2267.4 MiB | 16.9 ms | 17 ms | — |
| 2 | WebView optimized candidate | 2.24 s | 204.2 MiB | 1762.4 MiB | 16.9 ms | 109 ms | 10 ms / 13 ms |
| 2 | KiCanvas | 7.00 s | 97.5 MiB | 1782.6 MiB | 17.8 ms | 12 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 7.22 s | 94.5 MiB | 1737.2 MiB | 17.4 ms | 10 ms | — |
| 2 | KiCad Prism browser engine | 2.94 s | 100.2 MiB | 2243.2 MiB | 17.7 ms | 10 ms | — |
| 2 | WebView 1.2.7 | 1.79 s | 256.6 MiB | 1750.8 MiB | 17 ms | 291 ms | 8.8 ms / 12.1 ms |
| 3 | KiCanvas | 8.06 s | 97.5 MiB | 1787.5 MiB | 18 ms | 15 ms | — |
| 3 | Huaqiu ECAD Viewer SDK | 6.22 s | 94.5 MiB | 1694.0 MiB | 16.9 ms | 16 ms | — |
| 3 | KiCad Prism browser engine | 3.08 s | 100.2 MiB | 2185.2 MiB | 17.7 ms | 14 ms | — |
| 3 | WebView 1.2.7 | 2.06 s | 256.6 MiB | 1699.9 MiB | 16.8 ms | 294 ms | 12.8 ms / 20.8 ms |
| 3 | WebView optimized candidate | 2.59 s | 204.2 MiB | 1590.3 MiB | 28.5 ms | 107 ms | 16 ms / 23.3 ms |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | KiCanvas | 120.5 | 8.7 ms / 100.3 ms | 2.72% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.6 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | KiCad Prism browser engine | 120.5 | 8.7 ms / 8.8 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | WebView optimized candidate | 120.5 | 8.7 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.6 ms | 0.00% |
| 2 | KiCanvas | 120.5 | 8.7 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 119.0 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | KiCad Prism browser engine | 120.5 | 8.6 ms / 24.6 ms | 0.73% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 16.7 ms | 0.00% |
| 3 | WebView optimized candidate | 120.5 | 16.4 ms / 16.7 ms | 0.00% | 120.5 | 8.7 ms / 33.4 ms | 1.84% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 0.25 ms | 7.27 ms | 8.47 ms |
| 1 | WebView optimized candidate | 0.38 ms | 9.78 ms | 11.47 ms |
| 1 | KiCanvas | 102.12 ms | 16.80 ms | 22.99 ms |
| 1 | Huaqiu ECAD Viewer SDK | 17.88 ms | 18.17 ms | 13.68 ms |
| 1 | KiCad Prism browser engine | 26.01 ms | 24.40 ms | 26.68 ms |
| 2 | WebView optimized candidate | 0.39 ms | 7.83 ms | 8.88 ms |
| 2 | KiCanvas | 16.38 ms | 15.98 ms | 13.96 ms |
| 2 | Huaqiu ECAD Viewer SDK | 22.31 ms | 21.71 ms | 19.86 ms |
| 2 | KiCad Prism browser engine | 59.62 ms | 10.81 ms | 13.68 ms |
| 2 | WebView 1.2.7 | 0.24 ms | 6.79 ms | 13.87 ms |
| 3 | KiCanvas | 10.47 ms | 11.55 ms | 9.65 ms |
| 3 | Huaqiu ECAD Viewer SDK | 20.47 ms | 23.18 ms | 17.05 ms |
| 3 | KiCad Prism browser engine | 34.26 ms | 20.95 ms | 20.91 ms |
| 3 | WebView 1.2.7 | 1.39 ms | 13.66 ms | 12.59 ms |
| 3 | WebView optimized candidate | 0.31 ms | 9.07 ms | 16.74 ms |
