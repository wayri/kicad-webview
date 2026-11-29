#!/usr/bin/env node
/**
 * Zero-dependency localhost live-preview server for KiCad WebView agentic workflows.
 * Watches a KiCad project folder and pushes SSE reload events on .kicad_pcb/.kicad_sch edits.
 *
 * Usage:
 *   node live_preview.mjs <project-dir> [--port 4178] [--entry board.kicad_pcb] [--view pcb|schematic|3d] [--theme dark|light]
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);

function flag(name, fallback) {
  const idx = args.indexOf(`--${name}`);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
}

const projectDir = path.resolve(args.find((a) => !a.startsWith('--')) || process.cwd());
const port = Number(flag('port', '4178')) || 4178;
const initialView = flag('view', 'pcb');
const theme = flag('theme', 'dark');
const explicitEntry = flag('entry', '');
const localSdkCandidate = path.resolve(__dirname, '../../../dist/kicad-webview.min.js');
const sdkOverride = flag('sdk', '');
const useLocalSdk = !sdkOverride && fs.existsSync(localSdkCandidate);
const sdkUrl = sdkOverride || (useLocalSdk ? '/__sdk/kicad-webview.min.js' : 'https://cdn.jsdelivr.net/npm/@wayrisignals/kicad-webview@1.2.2/dist/kicad-webview.min.js');

if (!fs.existsSync(projectDir) || !fs.statSync(projectDir).isDirectory()) {
  console.error(`Project directory not found: ${projectDir}`);
  process.exit(1);
}

function detectEntry(dir) {
  if (explicitEntry) return explicitEntry;
  const files = fs.readdirSync(dir);
  const pcb = files.find((f) => f.endsWith('.kicad_pcb'));
  const sch = files.find((f) => f.endsWith('.kicad_sch'));
  return initialView === 'schematic' ? (sch || pcb || '') : (pcb || sch || '');
}

const entryFile = detectEntry(projectDir);
if (!entryFile) {
  console.error(`No .kicad_pcb or .kicad_sch file found in ${projectDir}`);
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.wrl': 'model/vrml',
  '.glb': 'model/gltf-binary',
  '.kicad_pcb': 'text/plain; charset=utf-8',
  '.kicad_sch': 'text/plain; charset=utf-8',
  '.kicad_pro': 'application/json; charset=utf-8',
};

const clients = new Set();
let debounceTimer = null;

fs.watch(projectDir, { recursive: true }, (_eventType, filename) => {
  if (!filename || !/\.(kicad_pcb|kicad_sch|kicad_pro|gbr|drl)$/i.test(filename)) return;
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    const payload = JSON.stringify({ file: filename.replace(/\\/g, '/'), ts: Date.now() });
    for (const res of clients) {
      res.write(`event: reload\ndata: ${payload}\n\n`);
    }
  }, 250);
});

function buildHtml() {
  const safeEntry = JSON.stringify(`/files/${encodeURIComponent(entryFile)}`);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>KiCad WebView Live Preview — ${entryFile}</title>
  <style>
    html,body{margin:0;height:100%;background:#0d1117;color:#e6edf3;font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:flex;flex-direction:column}
    header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 14px;background:#090c10;border-bottom:1px solid #232a36}
    .badge{display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;background:#131720;border:1px solid #232a36;font-size:12px}
    .dot{width:8px;height:8px;border-radius:50%;background:#10b981}
    .controls{display:flex;gap:6px}
    button{background:#161b22;color:#e6edf3;border:1px solid #232a36;border-radius:6px;padding:4px 10px;cursor:pointer;font-size:12px}
    button.active{background:#2563eb;border-color:#2563eb;color:#fff}
    #board{flex:1;min-height:0}
  </style>
  <script src="${sdkUrl}"></script>
</head>
<body>
  <header>
    <div><strong>KiCad WebView Live</strong> · <span>${entryFile}</span></div>
    <div class="controls">
      <button data-view="pcb" class="${initialView === 'pcb' ? 'active' : ''}">PCB</button>
      <button data-view="schematic" class="${initialView === 'schematic' ? 'active' : ''}">Schematic</button>
      <button data-view="3d" class="${initialView === '3d' ? 'active' : ''}">3D</button>
    </div>
    <span class="badge"><span class="dot"></span><span id="status">Watching for agent edits…</span></span>
  </header>
  <div id="board"></div>
  <script>
    const statusEl = document.getElementById('status');
    let currentView = ${JSON.stringify(initialView)};
    const viewer = new KiCadWebView.Viewer('#board', { theme: ${JSON.stringify(theme)}, allowDownload: true });
    async function loadDesign(reason) {
      statusEl.textContent = reason || 'Loading…';
      await viewer.load(${safeEntry} + '?t=' + Date.now(), { view: currentView });
      statusEl.textContent = 'Live · ' + new Date().toLocaleTimeString();
    }
    document.querySelectorAll('button[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentView = btn.dataset.view;
        document.querySelectorAll('button[data-view]').forEach((b) => b.classList.toggle('active', b === btn));
        loadDesign('Switching to ' + currentView + '…').catch((e) => { statusEl.textContent = e.message; });
      });
    });
    const sse = new EventSource('/events');
    sse.addEventListener('reload', (ev) => {
      const info = JSON.parse(ev.data);
      loadDesign('Updated: ' + info.file).catch((e) => { statusEl.textContent = e.message; });
    });
    loadDesign('Initial load…').catch((e) => { statusEl.textContent = e.message; });
    window.addEventListener('pagehide', () => { sse.close(); viewer.dispose(); }, { once: true });
  </script>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  if (url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(buildHtml());
    return;
  }
  if (url.pathname === '/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(':\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (url.pathname === '/__sdk/kicad-webview.min.js' && useLocalSdk) {
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
    fs.createReadStream(localSdkCandidate).pipe(res);
    return;
  }
  if (url.pathname.startsWith('/files/')) {
    const rel = decodeURIComponent(url.pathname.slice('/files/'.length));
    const resolved = path.resolve(projectDir, rel);
    if (!resolved.startsWith(projectDir + path.sep) && resolved !== projectDir) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(resolved).pipe(res);
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(port, '127.0.0.1', () => {
  console.log(`KiCad WebView Live Preview: http://127.0.0.1:${port}/`);
  console.log(`Watching: ${projectDir} (entry: ${entryFile})`);
});
