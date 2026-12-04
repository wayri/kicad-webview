# PCB Layout benchmark trials

Every trial in the complete matrix is listed in execution order. Each board ran three rounds with the five builds in rotated order. Round numbers start at 1.

Selection timings use the WebView footprint API and are available for both WebView builds. A dash indicates an unmeasured case. Peak RAM is the sampled sum of Chrome process working sets, which can count shared pages more than once.

[README medians](../../README.md#performance-benchmarks) | [Method](../RENDERER-COMPARISON.md#adaptive-wheel-settle) | [Raw GPU samples, timing data and hashes](webview-adaptive-zoom-matrix.json)

## KERO Encoder

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 353 ms | 8.5 MiB | 831.2 MiB | 17.1 ms | 150 ms | 0.4 ms / 1.5 ms |
| 1 | WebView optimized candidate | 161 ms | 9.9 MiB | 845.2 MiB | 17.3 ms | 76 ms | 0.3 ms / 0.7 ms |
| 1 | KiCanvas | 182 ms | 4.9 MiB | 899.4 MiB | 17.2 ms | 12 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 169 ms | 7.1 MiB | 924.3 MiB | 17 ms | 17 ms | — |
| 1 | KiCad Prism browser engine | 304 ms | 9.0 MiB | 1012.8 MiB | 17.2 ms | 15 ms | — |
| 2 | WebView optimized candidate | 226 ms | 10.1 MiB | 900.4 MiB | 17.7 ms | 76 ms | 0.4 ms / 1 ms |
| 2 | KiCanvas | 188 ms | 5.0 MiB | 813.0 MiB | 16.9 ms | 10 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 170 ms | 7.2 MiB | 838.1 MiB | 17.2 ms | 17 ms | — |
| 2 | KiCad Prism browser engine | 253 ms | 9.0 MiB | 891.7 MiB | 17.1 ms | 12 ms | — |
| 2 | WebView 1.2.7 | 161 ms | 10.1 MiB | 825.1 MiB | 17.1 ms | 143 ms | 0.4 ms / 1 ms |
| 3 | KiCanvas | 185 ms | 5.0 MiB | 806.8 MiB | 17.3 ms | 10 ms | — |
| 3 | Huaqiu ECAD Viewer SDK | 167 ms | 7.2 MiB | 820.1 MiB | 17.3 ms | 10 ms | — |
| 3 | KiCad Prism browser engine | 247 ms | 9.0 MiB | 869.5 MiB | 17.8 ms | 10 ms | — |
| 3 | WebView 1.2.7 | 163 ms | 10.1 MiB | 786.2 MiB | 16.4 ms | 138 ms | 0.3 ms / 0.6 ms |
| 3 | WebView optimized candidate | 155 ms | 10.1 MiB | 769.0 MiB | 16.8 ms | 75 ms | 0.5 ms / 0.9 ms |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.7 ms | 0.00% |
| 2 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.7 ms | 0.00% |
| 3 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 0.55 ms | 0.57 ms | 0.21 ms |
| 1 | WebView optimized candidate | 0.59 ms | 0.50 ms | 0.30 ms |
| 1 | KiCanvas | 0.42 ms | 0.43 ms | 0.29 ms |
| 1 | Huaqiu ECAD Viewer SDK | 0.85 ms | 0.72 ms | 0.38 ms |
| 1 | KiCad Prism browser engine | 1.14 ms | 0.61 ms | 0.48 ms |
| 2 | WebView optimized candidate | 0.56 ms | 0.41 ms | 0.17 ms |
| 2 | KiCanvas | 0.48 ms | 0.89 ms | 0.31 ms |
| 2 | Huaqiu ECAD Viewer SDK | 0.85 ms | 0.86 ms | 0.94 ms |
| 2 | KiCad Prism browser engine | 1.07 ms | 1.06 ms | 0.61 ms |
| 2 | WebView 1.2.7 | 0.38 ms | 0.41 ms | 0.20 ms |
| 3 | KiCanvas | 0.80 ms | 0.46 ms | 0.29 ms |
| 3 | Huaqiu ECAD Viewer SDK | 0.90 ms | 0.82 ms | 0.76 ms |
| 3 | KiCad Prism browser engine | 1.52 ms | 1.00 ms | 0.52 ms |
| 3 | WebView 1.2.7 | 0.51 ms | 0.59 ms | 0.16 ms |
| 3 | WebView optimized candidate | 0.51 ms | 0.59 ms | 0.18 ms |

## OLIMEX ESP32-P4-DevKit Rev D1

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 468 ms | 23.8 MiB | 917.7 MiB | 17.6 ms | 149 ms | 3 ms / 4 ms |
| 1 | WebView optimized candidate | 285 ms | 23.8 MiB | 977.0 MiB | 17.3 ms | 78 ms | 2.5 ms / 4.5 ms |
| 1 | KiCanvas | 511 ms | 10.3 MiB | 1059.6 MiB | 17 ms | 11 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 347 ms | 11.5 MiB | 1045.9 MiB | 17.5 ms | 11 ms | — |
| 1 | KiCad Prism browser engine | 439 ms | 20.6 MiB | 1081.7 MiB | 17.5 ms | 13 ms | — |
| 2 | WebView optimized candidate | 271 ms | 23.9 MiB | 891.3 MiB | 17.1 ms | 82 ms | 3.1 ms / 4.5 ms |
| 2 | KiCanvas | 506 ms | 10.4 MiB | 996.1 MiB | 17.6 ms | 17 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 346 ms | 11.6 MiB | 973.3 MiB | 28.6 ms | 18 ms | — |
| 2 | KiCad Prism browser engine | 525 ms | 20.6 MiB | 987.7 MiB | 24.7 ms | 24 ms | — |
| 2 | WebView 1.2.7 | 311 ms | 23.9 MiB | 903.8 MiB | 21 ms | 146 ms | 5.8 ms / 8.3 ms |
| 3 | KiCanvas | 763 ms | 10.4 MiB | 991.0 MiB | 21.8 ms | 13 ms | — |
| 3 | Huaqiu ECAD Viewer SDK | 477 ms | 11.6 MiB | 944.9 MiB | 24.9 ms | 15 ms | — |
| 3 | KiCad Prism browser engine | 638 ms | 20.6 MiB | 947.0 MiB | 23.5 ms | 15 ms | — |
| 3 | WebView 1.2.7 | 332 ms | 23.9 MiB | 870.4 MiB | 23.9 ms | 140 ms | 3.8 ms / 6.2 ms |
| 3 | WebView optimized candidate | 278 ms | 23.9 MiB | 920.6 MiB | 17 ms | 76 ms | 2.8 ms / 5.6 ms |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.8 ms | 0.00% |
| 1 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.6 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.4 ms / 8.6 ms | 0.00% |
| 2 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.7 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 16.7 ms | 0.00% | 120.5 | 16.5 ms / 16.8 ms | 0.00% |
| 2 | KiCad Prism browser engine | 119.0 | 16.6 ms / 16.8 ms | 0.00% | 120.5 | 8.6 ms / 16.6 ms | 0.00% |
| 2 | WebView 1.2.7 | 120.5 | 8.7 ms / 16.4 ms | 0.00% | 119.0 | 16.4 ms / 16.7 ms | 0.00% |
| 3 | KiCanvas | 120.5 | 16.4 ms / 16.7 ms | 0.00% | 120.5 | 8.7 ms / 16.7 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 120.5 | 16.4 ms / 16.7 ms | 0.00% | 119.0 | 16.5 ms / 16.7 ms | 0.00% |
| 3 | KiCad Prism browser engine | 120.5 | 16.3 ms / 16.7 ms | 0.00% | 120.5 | 8.7 ms / 16.7 ms | 0.00% |
| 3 | WebView 1.2.7 | 120.5 | 8.7 ms / 16.7 ms | 0.00% | 119.0 | 16.4 ms / 16.6 ms | 0.00% |
| 3 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 0.52 ms | 2.20 ms | 1.97 ms |
| 1 | WebView optimized candidate | 0.86 ms | 2.05 ms | 2.80 ms |
| 1 | KiCanvas | 1.62 ms | 2.89 ms | 1.25 ms |
| 1 | Huaqiu ECAD Viewer SDK | 2.28 ms | 1.98 ms | 0.92 ms |
| 1 | KiCad Prism browser engine | 2.35 ms | 2.65 ms | 0.98 ms |
| 2 | WebView optimized candidate | 0.79 ms | 2.87 ms | 3.27 ms |
| 2 | KiCanvas | 2.08 ms | 1.77 ms | 1.40 ms |
| 2 | Huaqiu ECAD Viewer SDK | 2.85 ms | 4.02 ms | 2.08 ms |
| 2 | KiCad Prism browser engine | 3.17 ms | 4.76 ms | 1.65 ms |
| 2 | WebView 1.2.7 | 1.90 ms | 5.48 ms | 6.06 ms |
| 3 | KiCanvas | 2.03 ms | 1.92 ms | 1.49 ms |
| 3 | Huaqiu ECAD Viewer SDK | 2.52 ms | 3.35 ms | 1.33 ms |
| 3 | KiCad Prism browser engine | 3.62 ms | 3.75 ms | 0.92 ms |
| 3 | WebView 1.2.7 | 0.39 ms | 2.72 ms | 3.33 ms |
| 3 | WebView optimized candidate | 1.03 ms | 3.10 ms | 4.27 ms |

## Berkeley Lab Marble

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 1.75 s | 256.5 MiB | 1405.9 MiB | 16.7 ms | 295 ms | 7.8 ms / 12.3 ms |
| 1 | WebView optimized candidate | 1.55 s | 204.1 MiB | 1622.9 MiB | 17.1 ms | 89 ms | 6.3 ms / 11.2 ms |
| 1 | KiCanvas | 5.71 s | 97.5 MiB | 1915.6 MiB | 17.5 ms | 15 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 4.91 s | 94.5 MiB | 1902.4 MiB | 17.3 ms | 12 ms | — |
| 1 | KiCad Prism browser engine | 1.92 s | 100.2 MiB | 2191.5 MiB | 17.6 ms | 11 ms | — |
| 2 | WebView optimized candidate | 1.56 s | 204.1 MiB | 1759.0 MiB | 17 ms | 90 ms | 6.9 ms / 10.6 ms |
| 2 | KiCanvas | 5.81 s | 97.5 MiB | 1845.9 MiB | 17.4 ms | 10 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 4.72 s | 94.5 MiB | 1804.9 MiB | 17.2 ms | 11 ms | — |
| 2 | KiCad Prism browser engine | 1.94 s | 100.2 MiB | 2212.4 MiB | 17.3 ms | 9 ms | — |
| 2 | WebView 1.2.7 | 1.45 s | 256.6 MiB | 1821.0 MiB | 17.7 ms | 300 ms | 7 ms / 9.9 ms |
| 3 | KiCanvas | 5.54 s | 97.5 MiB | 1733.2 MiB | 17.6 ms | 10 ms | — |
| 3 | Huaqiu ECAD Viewer SDK | 4.87 s | 94.5 MiB | 1711.3 MiB | 17.2 ms | 17 ms | — |
| 3 | KiCad Prism browser engine | 1.94 s | 100.2 MiB | 2103.3 MiB | 17.7 ms | 10 ms | — |
| 3 | WebView 1.2.7 | 1.56 s | 256.6 MiB | 1770.3 MiB | 17.4 ms | 307 ms | 6.8 ms / 9.6 ms |
| 3 | WebView optimized candidate | 1.51 s | 204.2 MiB | 1495.6 MiB | 17 ms | 77 ms | 7.3 ms / 9.9 ms |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | WebView optimized candidate | 120.5 | 8.7 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.6 ms | 0.00% |
| 1 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 1 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | KiCad Prism browser engine | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 2 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | KiCanvas | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | KiCad Prism browser engine | 120.5 | 8.7 ms / 8.7 ms | 0.00% | 120.5 | 8.7 ms / 8.7 ms | 0.00% |
| 3 | WebView 1.2.7 | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.7 ms | 0.00% |
| 3 | WebView optimized candidate | 120.5 | 8.6 ms / 8.7 ms | 0.00% | 120.5 | 8.6 ms / 8.8 ms | 0.00% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 0.37 ms | 4.98 ms | 5.47 ms |
| 1 | WebView optimized candidate | 0.35 ms | 5.32 ms | 4.90 ms |
| 1 | KiCanvas | 10.48 ms | 11.83 ms | 11.04 ms |
| 1 | Huaqiu ECAD Viewer SDK | 17.00 ms | 14.31 ms | 13.95 ms |
| 1 | KiCad Prism browser engine | 10.14 ms | 11.29 ms | 9.23 ms |
| 2 | WebView optimized candidate | 0.38 ms | 4.74 ms | 4.61 ms |
| 2 | KiCanvas | 9.65 ms | 11.55 ms | 7.95 ms |
| 2 | Huaqiu ECAD Viewer SDK | 17.31 ms | 14.44 ms | 12.95 ms |
| 2 | KiCad Prism browser engine | 13.57 ms | 10.00 ms | 12.47 ms |
| 2 | WebView 1.2.7 | 0.36 ms | 4.71 ms | 5.77 ms |
| 3 | KiCanvas | 8.18 ms | 10.21 ms | 7.49 ms |
| 3 | Huaqiu ECAD Viewer SDK | 17.27 ms | 14.55 ms | 13.74 ms |
| 3 | KiCad Prism browser engine | 10.58 ms | 9.82 ms | 8.63 ms |
| 3 | WebView 1.2.7 | 0.27 ms | 7.26 ms | 8.53 ms |
| 3 | WebView optimized candidate | 0.35 ms | 8.27 ms | 8.34 ms |
