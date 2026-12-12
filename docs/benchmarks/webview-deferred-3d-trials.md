# PCB Layout benchmark trials

Every trial in the complete matrix is listed in execution order. Each board ran three rounds with the five builds in rotated order. Round numbers start at 1.

Selection timings use the WebView footprint API and are available for both WebView builds. A dash indicates an unmeasured case. Peak RAM is the sampled sum of Chrome process working sets, which can count shared pages more than once.

[README medians](../../README.md#performance-benchmarks) | [Method](../RENDERER-COMPARISON.md#deferred-3d-and-exact-wheel-redraw) | [Raw GPU samples, timing data and hashes](webview-deferred-3d-matrix.json)

## KERO Encoder

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 285 ms | 8.5 MiB | 830.4 MiB | 32.5 ms | 157 ms | 0.3 ms / 0.8 ms |
| 1 | WebView deferred 3D source build | 155 ms | 8.8 MiB | 829.2 MiB | 33.4 ms | 19 ms | 0.4 ms / 0.7 ms |
| 1 | KiCanvas | 219 ms | 4.9 MiB | 875.1 MiB | 33 ms | 24 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 157 ms | 7.1 MiB | 895.7 MiB | 33.2 ms | 32 ms | — |
| 1 | KiCad Prism browser engine | 236 ms | 9.0 MiB | 981.8 MiB | 33.1 ms | 21 ms | — |
| 2 | WebView deferred 3D source build | 163 ms | 8.9 MiB | 772.4 MiB | 33.7 ms | 23 ms | 0.4 ms / 1 ms |
| 2 | KiCanvas | 181 ms | 5.0 MiB | 784.4 MiB | 33 ms | 21 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 157 ms | 7.1 MiB | 799.5 MiB | 32.4 ms | 24 ms | — |
| 2 | KiCad Prism browser engine | 247 ms | 9.0 MiB | 883.3 MiB | 33.2 ms | 21 ms | — |
| 2 | WebView 1.2.7 | 202 ms | 10.1 MiB | 792.2 MiB | 32.9 ms | 157 ms | 0.3 ms / 1 ms |
| 3 | KiCanvas | 183 ms | 5.0 MiB | 769.8 MiB | 32.2 ms | 27 ms | — |
| 3 | Huaqiu ECAD Viewer SDK | 160 ms | 7.1 MiB | 771.3 MiB | 32.7 ms | 32 ms | — |
| 3 | KiCad Prism browser engine | 282 ms | 9.1 MiB | 850.1 MiB | 32.8 ms | 20 ms | — |
| 3 | WebView 1.2.7 | 173 ms | 10.1 MiB | 762.5 MiB | 31.9 ms | 157 ms | 0.4 ms / 0.9 ms |
| 3 | WebView deferred 3D source build | 146 ms | 8.9 MiB | 723.5 MiB | 33.6 ms | 25 ms | 0.4 ms / 0.7 ms |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 1 | WebView deferred 3D source build | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 1 | KiCanvas | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 1 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 2 | WebView deferred 3D source build | 59.9 | 16.7 ms / 16.8 ms | 0.00% | 59.9 | 16.7 ms / 16.9 ms | 0.00% |
| 2 | KiCanvas | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 2 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 17 ms | 0.00% |
| 2 | WebView 1.2.7 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 3 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 17 ms | 0.00% |
| 3 | WebView 1.2.7 | 59.9 | 16.8 ms / 16.8 ms | 0.56% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | WebView deferred 3D source build | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 0.84 ms | 1.25 ms | 0.40 ms |
| 1 | WebView deferred 3D source build | 1.51 ms | 1.10 ms | 0.50 ms |
| 1 | KiCanvas | 1.36 ms | 1.14 ms | 1.52 ms |
| 1 | Huaqiu ECAD Viewer SDK | 1.44 ms | 1.68 ms | 0.55 ms |
| 1 | KiCad Prism browser engine | 2.19 ms | 2.31 ms | 1.60 ms |
| 2 | WebView deferred 3D source build | 1.19 ms | 1.45 ms | 0.98 ms |
| 2 | KiCanvas | 1.51 ms | 1.48 ms | 0.93 ms |
| 2 | Huaqiu ECAD Viewer SDK | 1.61 ms | 2.30 ms | 2.06 ms |
| 2 | KiCad Prism browser engine | 1.93 ms | 1.76 ms | 0.58 ms |
| 2 | WebView 1.2.7 | 3.67 ms | 2.70 ms | 0.78 ms |
| 3 | KiCanvas | 1.22 ms | 0.76 ms | 0.32 ms |
| 3 | Huaqiu ECAD Viewer SDK | 1.53 ms | 1.85 ms | 1.40 ms |
| 3 | KiCad Prism browser engine | 1.43 ms | 2.77 ms | 0.58 ms |
| 3 | WebView 1.2.7 | 1.09 ms | 1.28 ms | 0.30 ms |
| 3 | WebView deferred 3D source build | 1.08 ms | 1.39 ms | 0.29 ms |

## OLIMEX ESP32-P4-DevKit Rev D1

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 372 ms | 23.8 MiB | 890.4 MiB | 32.5 ms | 157 ms | 3.3 ms / 4.3 ms |
| 1 | WebView deferred 3D source build | 272 ms | 21.0 MiB | 963.8 MiB | 35 ms | 34 ms | 3 ms / 3.7 ms |
| 1 | KiCanvas | 464 ms | 10.3 MiB | 1086.2 MiB | 32.7 ms | 19 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 356 ms | 11.5 MiB | 1056.4 MiB | 33.2 ms | 28 ms | — |
| 1 | KiCad Prism browser engine | 362 ms | 20.6 MiB | 1072.6 MiB | 33 ms | 21 ms | — |
| 2 | WebView deferred 3D source build | 224 ms | 21.1 MiB | 881.5 MiB | 34.1 ms | 30 ms | 2.2 ms / 3.2 ms |
| 2 | KiCanvas | 418 ms | 10.4 MiB | 951.9 MiB | 33 ms | 20 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 299 ms | 11.6 MiB | 926.7 MiB | 32.7 ms | 25 ms | — |
| 2 | KiCad Prism browser engine | 343 ms | 20.6 MiB | 947.0 MiB | 33.1 ms | 19 ms | — |
| 2 | WebView 1.2.7 | 219 ms | 23.9 MiB | 858.8 MiB | 33 ms | 155 ms | 2.1 ms / 3.2 ms |
| 3 | KiCanvas | 436 ms | 10.4 MiB | 1006.5 MiB | 32.5 ms | 31 ms | — |
| 3 | Huaqiu ECAD Viewer SDK | 295 ms | 11.6 MiB | 981.3 MiB | 32.4 ms | 23 ms | — |
| 3 | KiCad Prism browser engine | 357 ms | 20.6 MiB | 1001.0 MiB | 33.2 ms | 27 ms | — |
| 3 | WebView 1.2.7 | 231 ms | 23.9 MiB | 921.0 MiB | 33.1 ms | 156 ms | 2 ms / 2.9 ms |
| 3 | WebView deferred 3D source build | 234 ms | 21.1 MiB | 933.8 MiB | 34.7 ms | 19 ms | 2.1 ms / 3.4 ms |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.7 ms / 16.8 ms | 0.00% |
| 1 | WebView deferred 3D source build | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 17 ms | 0.00% |
| 1 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 1 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 2 | WebView deferred 3D source build | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 2 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 2 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 2 | WebView 1.2.7 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 3 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | WebView 1.2.7 | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 3 | WebView deferred 3D source build | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.7 ms / 16.8 ms | 0.00% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 0.22 ms | 1.69 ms | 2.78 ms |
| 1 | WebView deferred 3D source build | 4.15 ms | 2.04 ms | 4.03 ms |
| 1 | KiCanvas | 2.56 ms | 5.85 ms | 1.64 ms |
| 1 | Huaqiu ECAD Viewer SDK | 4.25 ms | 3.43 ms | 1.99 ms |
| 1 | KiCad Prism browser engine | 4.74 ms | 4.56 ms | 3.90 ms |
| 2 | WebView deferred 3D source build | 4.73 ms | 2.33 ms | 6.33 ms |
| 2 | KiCanvas | 2.99 ms | 4.07 ms | 2.68 ms |
| 2 | Huaqiu ECAD Viewer SDK | 4.93 ms | 4.24 ms | 1.99 ms |
| 2 | KiCad Prism browser engine | 3.35 ms | 5.13 ms | 2.09 ms |
| 2 | WebView 1.2.7 | 0.33 ms | 1.47 ms | 3.08 ms |
| 3 | KiCanvas | 2.68 ms | 3.63 ms | 2.68 ms |
| 3 | Huaqiu ECAD Viewer SDK | 2.95 ms | 4.09 ms | 1.98 ms |
| 3 | KiCad Prism browser engine | 3.33 ms | 3.14 ms | 3.35 ms |
| 3 | WebView 1.2.7 | 0.20 ms | 2.14 ms | 2.24 ms |
| 3 | WebView deferred 3D source build | 2.88 ms | 1.25 ms | 2.14 ms |

## Berkeley Lab Marble

### Load, memory and input response

| Round | Viewer | Ready | JS heap | Peak RAM¹ | Wheel response p95 | Final draw | Part select p50 / p95 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 1.46 s | 256.5 MiB | 1392.6 MiB | 32 ms | 317 ms | 6.2 ms / 7.4 ms |
| 1 | WebView deferred 3D source build | 1.36 s | 82.3 MiB | 1584.4 MiB | 35.9 ms | 25 ms | 5.5 ms / 8.1 ms |
| 1 | KiCanvas | 4.79 s | 97.4 MiB | 2096.0 MiB | 33.2 ms | 29 ms | — |
| 1 | Huaqiu ECAD Viewer SDK | 4.20 s | 94.5 MiB | 1896.2 MiB | 32.6 ms | 21 ms | — |
| 1 | KiCad Prism browser engine | 1.82 s | 100.2 MiB | 2241.8 MiB | 33.1 ms | 22 ms | — |
| 2 | WebView deferred 3D source build | 1.36 s | 82.4 MiB | 1751.4 MiB | 35.5 ms | 32 ms | 5.7 ms / 6.9 ms |
| 2 | KiCanvas | 4.75 s | 97.5 MiB | 1721.8 MiB | 32.6 ms | 21 ms | — |
| 2 | Huaqiu ECAD Viewer SDK | 4.23 s | 94.5 MiB | 1735.0 MiB | 33.3 ms | 20 ms | — |
| 2 | KiCad Prism browser engine | 1.74 s | 100.2 MiB | 2186.3 MiB | 32.9 ms | 22 ms | — |
| 2 | WebView 1.2.7 | 1.27 s | 256.6 MiB | 1709.5 MiB | 32.9 ms | 313 ms | 5.6 ms / 7.3 ms |
| 3 | KiCanvas | 4.72 s | 97.5 MiB | 1804.8 MiB | 32.8 ms | 33 ms | — |
| 3 | Huaqiu ECAD Viewer SDK | 4.20 s | 94.5 MiB | 1868.3 MiB | 32.1 ms | 20 ms | — |
| 3 | KiCad Prism browser engine | 1.90 s | 100.2 MiB | 2378.6 MiB | 32.7 ms | 32 ms | — |
| 3 | WebView 1.2.7 | 1.33 s | 256.6 MiB | 1778.7 MiB | 32.3 ms | 311 ms | 6.9 ms / 8.8 ms |
| 3 | WebView deferred 3D source build | 1.37 s | 82.4 MiB | 1588.9 MiB | 38.1 ms | 33 ms | 6.5 ms / 8.9 ms |

### Wheel and pan frame pacing

| Round | Viewer | Wheel FPS | Wheel p95 / p99 | Wheel >33 ms | Pan FPS | Pan p95 / p99 | Pan >33 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 1 | WebView deferred 3D source build | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 17 ms | 0.00% |
| 1 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 1 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 34.6 ms | 1.18% |
| 1 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 2 | WebView deferred 3D source build | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 2 | KiCanvas | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 2 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 2 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 2 | WebView 1.2.7 | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 3 | KiCanvas | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | Huaqiu ECAD Viewer SDK | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.8 ms | 0.00% |
| 3 | KiCad Prism browser engine | 59.9 | 16.8 ms / 16.8 ms | 0.00% | 59.9 | 16.8 ms / 34.4 ms | 1.15% |
| 3 | WebView 1.2.7 | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |
| 3 | WebView deferred 3D source build | 59.9 | 16.8 ms / 16.9 ms | 0.00% | 59.9 | 16.8 ms / 16.9 ms | 0.00% |

### GPU draw time

| Round | Viewer | Wheel GPU p95 | Pan GPU p95 | Final GPU draw |
| ---: | --- | ---: | ---: | ---: |
| 1 | WebView 1.2.7 | 0.66 ms | 5.19 ms | 5.77 ms |
| 1 | WebView deferred 3D source build | 5.79 ms | 4.10 ms | 4.17 ms |
| 1 | KiCanvas | 12.16 ms | 13.76 ms | 10.92 ms |
| 1 | Huaqiu ECAD Viewer SDK | 21.17 ms | 19.80 ms | 14.84 ms |
| 1 | KiCad Prism browser engine | 11.30 ms | 12.61 ms | 9.20 ms |
| 2 | WebView deferred 3D source build | 5.61 ms | 4.06 ms | 4.91 ms |
| 2 | KiCanvas | 11.65 ms | 11.51 ms | 10.80 ms |
| 2 | Huaqiu ECAD Viewer SDK | 20.23 ms | 19.05 ms | 14.20 ms |
| 2 | KiCad Prism browser engine | 14.78 ms | 12.35 ms | 10.17 ms |
| 2 | WebView 1.2.7 | 0.95 ms | 5.39 ms | 4.14 ms |
| 3 | KiCanvas | 12.91 ms | 11.46 ms | 10.94 ms |
| 3 | Huaqiu ECAD Viewer SDK | 23.47 ms | 18.29 ms | 22.01 ms |
| 3 | KiCad Prism browser engine | 19.12 ms | 15.42 ms | 13.22 ms |
| 3 | WebView 1.2.7 | 2.36 ms | 4.09 ms | 5.07 ms |
| 3 | WebView deferred 3D source build | 8.04 ms | 3.92 ms | 5.04 ms |
