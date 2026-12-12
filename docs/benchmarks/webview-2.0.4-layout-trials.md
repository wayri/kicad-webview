# PCB Layout benchmark trials

Every trial in the complete matrix is listed in execution order. Each board ran three rounds with the four builds in rotated order. Round numbers start at 1.

Selection timings use the WebView footprint API and are available for WebView 2.0.4. A dash indicates an unmeasured case. Peak RAM is the sampled sum of Chrome process working sets, which can count shared pages more than once.

[README medians](../../README.md#performance-benchmarks) | [Method](../RENDERER-COMPARISON.md#published-webview-204) | [Raw GPU samples, timing data and hashes](webview-2.0.4-layout-matrix.json)

## KERO Encoder

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | KiCad WebView 2.0.4 | 641 ms | 7.4 MiB | 820.0 MiB | 33.1 ms | 19 ms | 0.8 ms / 1.8 ms |
| 1 | KiCanvas | 354 ms | 4.9 MiB | 895.8 MiB | 33.1 ms | 22 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 215 ms | 7.1 MiB | 891.9 MiB | 33.3 ms | 21 ms | — |
| 1 | KiCad Prism browser engine | 269 ms | 9.0 MiB | 997.0 MiB | 32.2 ms | 21 ms | — |
| 2 | KiCanvas | 197 ms | 5.0 MiB | 921.0 MiB | 33 ms | 29 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 218 ms | 7.1 MiB | 788.4 MiB | 33.2 ms | 33 ms | — |
| 2 | KiCad Prism browser engine | 277 ms | 9.0 MiB | 887.0 MiB | 32.7 ms | 23 ms | — |
| 2 | KiCad WebView 2.0.4 | 206 ms | 9.0 MiB | 803.3 MiB | 33.7 ms | 24 ms | 0.4 ms / 1.1 ms |
| 3 | Huaqiu ECAD Viewer SDK | 191 ms | 7.2 MiB | 840.3 MiB | 32.9 ms | 29 ms | — |
| 3 | KiCad Prism browser engine | 277 ms | 9.0 MiB | 915.3 MiB | 32.5 ms | 29 ms | — |
| 3 | KiCad WebView 2.0.4 | 163 ms | 9.0 MiB | 815.9 MiB | 33.8 ms | 28 ms | 0.4 ms / 1.4 ms |
| 3 | KiCanvas | 213 ms | 5.0 MiB | 810.2 MiB | 32.4 ms | 22 ms | — |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | KiCad WebView 2.0.4 | 59.9 | 16.7 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 1 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.7 ms / 16.8 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.7 ms / 16.8 ms | 0.00% |
| 1 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.7 ms / 16.8 ms | 0.00% |
| 2 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 2 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 2 | KiCad WebView 2.0.4 | 59.9 | 16.8 ms / 16.8 ms | 0.56% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.7 ms / 16.8 ms | 0.00% |
| 3 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | KiCad WebView 2.0.4 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.7 ms / 16.8 ms | 0.00% |
| 3 | KiCanvas | 59.9 | 16.7 ms / 16.8 ms | 0.00% | 59.9 | 16.7 ms / 16.8 ms | 0.00% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | KiCad WebView 2.0.4 | 0.56 ms | 0.33 ms | 0.32 ms |
| 1 | KiCanvas | 4.83 ms | 5.82 ms | 0.37 ms |
| 1 | Huaqiu ECAD Viewer SDK | 5.87 ms | 6.01 ms | 0.60 ms |
| 1 | KiCad Prism browser engine | 6.45 ms | 6.27 ms | 4.16 ms |
| 2 | KiCanvas | 5.91 ms | 6.19 ms | 0.38 ms |
| 2 | Huaqiu ECAD Viewer SDK | 6.03 ms | 6.03 ms | 0.53 ms |
| 2 | KiCad Prism browser engine | 6.26 ms | 6.35 ms | 6.31 ms |
| 2 | KiCad WebView 2.0.4 | 5.74 ms | 6.17 ms | 0.32 ms |
| 3 | Huaqiu ECAD Viewer SDK | 7.82 ms | 7.46 ms | 4.82 ms |
| 3 | KiCad Prism browser engine | 7.11 ms | 6.71 ms | 0.70 ms |
| 3 | KiCad WebView 2.0.4 | 6.40 ms | 7.16 ms | 0.42 ms |
| 3 | KiCanvas | 6.61 ms | 6.69 ms | 0.47 ms |

## OLIMEX ESP32-P4-DevKit Rev D1

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | KiCad WebView 2.0.4 | 943 ms | 21.1 MiB | 888.7 MiB | 34.6 ms | 24 ms | 4.8 ms / 6.2 ms |
| 1 | KiCanvas | 695 ms | 10.3 MiB | 1133.6 MiB | 32.8 ms | 21 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 382 ms | 11.5 MiB | 1103.6 MiB | 32.8 ms | 23 ms | — |
| 1 | KiCad Prism browser engine | 447 ms | 20.6 MiB | 1129.6 MiB | 32.3 ms | 28 ms | — |
| 2 | KiCanvas | 611 ms | 10.4 MiB | 1154.7 MiB | 32.6 ms | 25 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 428 ms | 11.6 MiB | 1013.6 MiB | 32.2 ms | 19 ms | — |
| 2 | KiCad Prism browser engine | 444 ms | 20.6 MiB | 1041.2 MiB | 33.1 ms | 29 ms | — |
| 2 | KiCad WebView 2.0.4 | 565 ms | 21.2 MiB | 955.2 MiB | 34.7 ms | 25 ms | 2.9 ms / 4.4 ms |
| 3 | Huaqiu ECAD Viewer SDK | 455 ms | 11.6 MiB | 1006.3 MiB | 32.3 ms | 22 ms | — |
| 3 | KiCad Prism browser engine | 480 ms | 20.6 MiB | 1010.5 MiB | 32.9 ms | 22 ms | — |
| 3 | KiCad WebView 2.0.4 | 260 ms | 21.2 MiB | 921.0 MiB | 35 ms | 19 ms | 3.5 ms / 5.4 ms |
| 3 | KiCanvas | 685 ms | 10.4 MiB | 966.3 MiB | 32.2 ms | 32 ms | — |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | KiCad WebView 2.0.4 | 59.9 | 16.8 ms / 16.8 ms | 0.54% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 1 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 1 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 33.8 ms | 1.11% |
| 2 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 2 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.7 ms / 16.8 ms | 0.00% |
| 2 | KiCad WebView 2.0.4 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.56% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 3 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 3 | KiCad WebView 2.0.4 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 3 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 34.3 ms | 1.15% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | KiCad WebView 2.0.4 | 5.56 ms | 1.39 ms | 2.19 ms |
| 1 | KiCanvas | 7.32 ms | 8.01 ms | 5.01 ms |
| 1 | Huaqiu ECAD Viewer SDK | 8.16 ms | 10.97 ms | 7.62 ms |
| 1 | KiCad Prism browser engine | 12.91 ms | 12.00 ms | 11.66 ms |
| 2 | KiCanvas | 11.42 ms | 12.59 ms | 8.87 ms |
| 2 | Huaqiu ECAD Viewer SDK | 12.64 ms | 12.45 ms | 11.98 ms |
| 2 | KiCad Prism browser engine | 11.97 ms | 13.47 ms | 8.14 ms |
| 2 | KiCad WebView 2.0.4 | 9.43 ms | 4.11 ms | 4.30 ms |
| 3 | Huaqiu ECAD Viewer SDK | 14.07 ms | 13.47 ms | 13.11 ms |
| 3 | KiCad Prism browser engine | 12.71 ms | 12.29 ms | 11.73 ms |
| 3 | KiCad WebView 2.0.4 | 8.34 ms | 4.68 ms | 4.97 ms |
| 3 | KiCanvas | 13.30 ms | 6.07 ms | 1.04 ms |

## Berkeley Lab Marble

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | KiCad WebView 2.0.4 | 3.02 s | 82.3 MiB | 1395.6 MiB | 35.4 ms | 18 ms | 11.5 ms / 20.8 ms |
| 1 | KiCanvas | 10.35 s | 97.4 MiB | 2009.6 MiB | 32.9 ms | 30 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 9.19 s | 94.5 MiB | 1752.0 MiB | 32.3 ms | 21 ms | — |
| 1 | KiCad Prism browser engine | 3.83 s | 100.2 MiB | 2237.1 MiB | 32.8 ms | 27 ms | — |
| 2 | KiCanvas | 9.51 s | 97.5 MiB | 1864.3 MiB | 32 ms | 27 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 6.22 s | 94.5 MiB | 1843.8 MiB | 33.4 ms | 29 ms | — |
| 2 | KiCad Prism browser engine | 4.03 s | 100.5 MiB | 2204.1 MiB | 33.1 ms | 31 ms | — |
| 2 | KiCad WebView 2.0.4 | 3.06 s | 82.5 MiB | 1731.1 MiB | 35.9 ms | 32 ms | 10.6 ms / 12.9 ms |
| 3 | Huaqiu ECAD Viewer SDK | 8.38 s | 94.5 MiB | 1675.5 MiB | 33.5 ms | 21 ms | — |
| 3 | KiCad Prism browser engine | 2.41 s | 100.2 MiB | 2251.4 MiB | 31.5 ms | 18 ms | — |
| 3 | KiCad WebView 2.0.4 | 1.85 s | 82.5 MiB | 1760.4 MiB | 36.4 ms | 30 ms | 9.1 ms / 10.7 ms |
| 3 | KiCanvas | 7.22 s | 97.5 MiB | 1775.4 MiB | 32.9 ms | 24 ms | — |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | KiCad WebView 2.0.4 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 1 | KiCanvas | 59.9 | 16.8 ms / 33.4 ms | 2.83% | 59.9 | 16.7 ms / 16.8 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 66.6 ms / 66.7 ms | 17.11% |
| 1 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 49.9 ms / 116.7 ms | 8.16% |
| 2 | KiCanvas | 59.9 | 16.8 ms / 33.4 ms | 1.58% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.9 ms | 0.55% | 59.9 | 50 ms / 66.6 ms | 25.97% |
| 2 | KiCad Prism browser engine | 59.9 | 16.8 ms / 33.4 ms | 1.69% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 2 | KiCad WebView 2.0.4 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 34.6 ms | 1.67% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | KiCad Prism browser engine | 59.9 | 16.8 ms / 33.4 ms | 3.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | KiCad WebView 2.0.4 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | KiCanvas | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | KiCad WebView 2.0.4 | 10.63 ms | 5.81 ms | 3.68 ms |
| 1 | KiCanvas | 36.82 ms | 33.75 ms | 34.97 ms |
| 1 | Huaqiu ECAD Viewer SDK | 60.22 ms | 82.89 ms | 63.23 ms |
| 1 | KiCad Prism browser engine | 96.48 ms | 90.16 ms | 86.36 ms |
| 2 | KiCanvas | 25.15 ms | 28.90 ms | 23.77 ms |
| 2 | Huaqiu ECAD Viewer SDK | 75.76 ms | 66.54 ms | 55.52 ms |
| 2 | KiCad Prism browser engine | 54.28 ms | 50.75 ms | 29.30 ms |
| 2 | KiCad WebView 2.0.4 | 15.68 ms | 13.04 ms | 12.37 ms |
| 3 | Huaqiu ECAD Viewer SDK | 33.62 ms | 40.46 ms | 27.13 ms |
| 3 | KiCad Prism browser engine | 83.83 ms | 32.75 ms | 37.90 ms |
| 3 | KiCad WebView 2.0.4 | 32.96 ms | 6.09 ms | 42.63 ms |
| 3 | KiCanvas | 30.14 ms | 27.70 ms | 19.22 ms |
