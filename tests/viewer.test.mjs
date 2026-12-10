import test from 'node:test';
import assert from 'node:assert/strict';
import { KiCadViewer } from '../src/kicad-viewer.mjs';
import '../engine/pcb-renderer.js';

const board = `(kicad_pcb (version 20240108) (generator pcbnew)
  (general (thickness 1.6)) (paper "A4")
  (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user))
  (gr_rect (start 10 20) (end 40 50) (stroke (width 0.1) (type default)) (fill none) (layer "Edge.Cuts") (uuid "edge")))`;
const schematic = `(kicad_sch (version 20250114) (generator eeschema)
  (uuid "sheet") (paper "A4") (lib_symbols)
  (wire (pts (xy 10 20) (xy 30 20)) (stroke (width 0) (type default)) (uuid "wire")))`;

function element(doc) {
  return { ownerDocument: doc, style: {}, children: [], textContent: '', attributes: {},
    append(...items) { this.children.push(...items); },
    replaceChildren(...items) { this.children = items; },
    setAttribute(name, value) { this.attributes[name] = String(value); },
    getAttribute(name) { return this.attributes[name] ?? null; }, remove() { this.removed = true; } };
}
function fixture(Viewer = KiCadViewer) {
  const doc = { baseURI: 'https://example.test/blog/', createElement() { return element(doc); } };
  const host = element(doc);
  const viewer = new Viewer(host);
  return { doc, host, viewer };
}

// Exercise the public API with real bounded parsers and geometry extraction.
// Only the graphics surface is stubbed here; browser/WebGL coverage is separate.
const originalMount = globalThis.KiCadOwnedCanvas.mount;
globalThis.KiCadOwnedCanvas.mount = (host, options) => Object.assign(new EventTarget(), {
  options, disposed: false, setDocument(design, path, inheritedFonts) { this.inheritedFonts = inheritedFonts; this.design = design; this.path = path; this.visibleLayers = new Set(design.layers || []); },
  draw() {}, zoom_to_board() { this.fitted = true; }, dispose() { this.disposed = true; },
});
test.after(() => { globalThis.KiCadOwnedCanvas.mount = originalMount; delete globalThis.SpikeBoard3D; });

test('PCB source retains geometry, layer control, theme, selection and teardown', async () => {
  const { viewer, host } = fixture();
  const events = [];
  viewer.addEventListener('select', e => events.push(e.detail));
  assert.equal(await viewer.loadSource(board, { path: 'board.kicad_pcb' }), true);
  assert.equal(viewer.view, 'pcb');
  const edge = viewer.design.primitives.find(p => p.uuid === 'edge');
  assert.deepEqual(edge.points[0], { x: 10, y: 20 });
  assert.ok(viewer.getLayers().includes('F.Cu'));
  viewer.setLayers(['Edge.Cuts']);
  assert.deepEqual([...viewer.renderer.visibleLayers], ['Edge.Cuts']);
  assert.throws(() => viewer.setLayers(['Invented']), /saved PCB layer/);
  viewer.setTheme('dark'); assert.equal(viewer.renderer.dark, true);
  viewer.fit(); assert.equal(viewer.renderer.fitted, true);
  viewer.renderer.dispatchEvent(new CustomEvent('kicad:select', { detail: { item: { uuid: 'edge' } } }));
  assert.equal(events[0].item.uuid, 'edge');
  assert.equal(events[0].path, 'board.kicad_pcb');
  assert.throws(() => new KiCadViewer(host), /already/);
  const renderer = viewer.renderer;
  viewer.dispose(); viewer.dispose();
  assert.equal(renderer.disposed, true);
  assert.equal(viewer.source, null);
  assert.throws(() => viewer.fit(), /disposed/);
  new KiCadViewer(host).dispose();
});

test('schematic input and rejected replacements preserve the current drawing', async () => {
  const { viewer } = fixture();
  await viewer.loadSource(schematic);
  assert.equal(viewer.view, 'schematic');
  assert.ok(viewer.design.primitives.some(p => p.uuid === 'wire'));
  const renderer = viewer.renderer;
  await assert.rejects(viewer.setView('3d'), /Use schematic/);
  await assert.rejects(viewer.loadSource('(not_a_design)'), /Expected/);
  await assert.rejects(viewer.loadSource('('.repeat(1000)), /deep/);
  assert.equal(viewer.renderer, renderer);
  assert.equal(renderer.disposed, false);
  viewer.dispose();
});

test('independent instances and 3D switches dispose the previous renderer', async () => {
  const a = fixture().viewer, b = fixture().viewer;
  const calls = [];
  globalThis.SpikeBoard3D = { mountBoard3D(host, source, options) {
    calls.push({ source, options });
    return { fit() {}, setTheme(dark) { this.dark = dark; }, dispose() { this.disposed = true; } };
  } };
  await a.loadSource(board); await b.loadSource(schematic);
  const previous = a.renderer;
  await a.setView('3d');
  assert.equal(previous.disposed, true);
  assert.equal(calls[0].source, board);
  assert.equal(b.view, 'schematic');
  a.setTheme('dark'); assert.equal(a.renderer.dark, true);
  const three = a.renderer;
  await a.setView('pcb'); assert.equal(three.disposed, true);
  a.dispose(); b.dispose();
});

test('URL loads omit credentials and reject oversized or unsafe sources', async () => {
  const original = globalThis.fetch;
  const { viewer } = fixture();
  try {
    globalThis.fetch = async (url, options) => {
      assert.equal(url.href, 'https://example.test/blog/board.kicad_pcb');
      assert.equal(options.credentials, 'omit');
      return new Response(board);
    };
    assert.equal(await viewer.load('board.kicad_pcb'), true);
    await assert.rejects(viewer.load('file:///private.kicad_pcb'), /HTTP/);
    await assert.rejects(viewer.load('https://user:password@example.test/board'), /credentials/);
    globalThis.fetch = async () => new Response(board, { headers: { 'content-length': String(257 * 1024 * 1024) } });
    await assert.rejects(viewer.load('board.kicad_pcb'), /256 MiB/);
    globalThis.fetch = async () => new Response('', { status: 404 });
    await assert.rejects(viewer.load('board.kicad_pcb'), /404/);
  } finally { globalThis.fetch = original; viewer.dispose(); }
});

test('late network results cannot overwrite newer source or remount after disposal', async () => {
  const original = globalThis.fetch;
  const { viewer } = fixture();
  try {
    let finish;
    globalThis.fetch = () => new Promise(resolve => { finish = resolve; });
    const pending = viewer.load('old.kicad_pcb');
    await viewer.loadSource(schematic);
    finish(new Response(board));
    assert.equal(await pending, false);
    assert.equal(viewer.kind, 'schematic');
    const next = viewer.load('another.kicad_pcb');
    viewer.dispose(); finish(new Response(board));
    assert.equal(await next, false);
    assert.equal(viewer.renderer, null);
  } finally { globalThis.fetch = original; viewer.dispose(); }
});

test('streamed size is bounded even when the server omits content-length', async () => {
  const original = globalThis.fetch;
  const { viewer } = fixture();
  let cancelled = false;
  try {
    globalThis.fetch = async () => ({ ok: true, headers: new Headers(), body: { getReader: () => ({
      read: async () => ({ done: false, value: { byteLength: 257 * 1024 * 1024 } }),
      cancel: async () => { cancelled = true; },
    }) } });
    await assert.rejects(viewer.load('oversized.kicad_pcb'), /256 MiB/);
    assert.equal(cancelled, true);
    assert.equal(viewer.source, null);
  } finally { globalThis.fetch = original; viewer.dispose(); }
});

test('caller cancellation aborts the download and leaves the current drawing', async () => {
  const original = globalThis.fetch;
  const { viewer } = fixture();
  try {
    await viewer.loadSource(schematic);
    globalThis.fetch = (url, { signal }) => new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')), { once: true });
    });
    const controller = new AbortController();
    const pending = viewer.load('board.kicad_pcb', { signal: controller.signal });
    controller.abort();
    await assert.rejects(pending, { name: 'AbortError' });
    assert.equal(viewer.kind, 'schematic');
  } finally { globalThis.fetch = original; viewer.dispose(); }
});

test('hosted projects expose drawings and compact controls can switch files and themes', async () => {
  const original = globalThis.fetch;
  const { viewer } = fixture();
  try {
    globalThis.fetch = async url => new Response(String(url).endsWith('.kicad_sch') ? schematic : board);
    const project = { files: [
      { path: 'board.kicad_pcb', url: 'https://example.test/board.kicad_pcb' },
      { path: 'power.kicad_sch', url: 'https://example.test/power.kicad_sch' },
    ] };
    await viewer.loadProject(project);
    assert.equal(viewer.getFiles().length, 2);
    assert.equal(viewer.fileSelect.hidden, false);
    assert.equal(viewer.threeButton.hidden, false);
    assert.equal(viewer.fitButton.disabled, false);
    assert.equal(viewer.layerList.children.length, viewer.getLayers().length);
    await viewer.openFile('power.kicad_sch');
    assert.equal(viewer.view, 'schematic');
    assert.equal(viewer.fileSelect.value, 'power.kicad_sch');
    assert.equal(viewer.threeButton.hidden, true);
    assert.equal(viewer.layersMenu.hidden, true);
    viewer.themeButton.onclick();
    await Promise.resolve(); await Promise.resolve();
    assert.equal(viewer.theme, 'dark');
    assert.equal(viewer.themeButton.getAttribute('aria-label'), 'Switch to light theme');
    await assert.rejects(viewer.openFile('not-listed.kicad_sch'), /loaded project/);
    await viewer.loadSource(board);
    assert.equal(viewer.fileSelect.hidden, true);
  } finally { globalThis.fetch = original; viewer.dispose(); }
});

test('3D project model loading is confined to listed assets and stops on view changes', async () => {
  const original = globalThis.fetch;
  const { viewer } = fixture();
  let options, modelSignal;
  try {
    globalThis.SpikeBoard3D = { mountBoard3D(host, source, value) { options = value; return { dispose() {} }; } };
    globalThis.fetch = async (url, value) => {
      if (String(url).endsWith('.glb')) { modelSignal = value.signal; return new Response(new Uint8Array([0, 128, 255])); }
      return new Response(board);
    };
    await viewer.loadProject({ files: [
      { path: 'board.kicad_pcb', url: 'https://example.test/board.kicad_pcb' },
      { path: 'models/part.glb', url: 'https://example.test/part.glb' },
    ] });
    await viewer.setView('3d');
    assert.deepEqual(options.assetPaths, ['models/part.glb']);
    assert.equal(options.loadAsset('unlisted.glb'), undefined);
    assert.equal((await options.loadAsset('models/part.glb')).base64, 'AID/');
    assert.equal(modelSignal.aborted, false);
    await viewer.setView('pcb');
    assert.equal(modelSignal.aborted, true);
    await assert.rejects(viewer.openFile('models/part.glb'), /loaded project/);
  } finally { globalThis.fetch = original; viewer.dispose(); }
});


test('icon controls have accessible names, active states and expandable rendering notes', async () => {
  const { viewer } = fixture();
  let diagnostics;
  globalThis.SpikeBoard3D = { mountBoard3D(host, source, options) {
    assert.equal(options.embedded, true);
    diagnostics = options.onDiagnostics;
    diagnostics(['Linked component models: 0/1', 'One footprint uses an approximate stand-in.']);
    return { dispose() {}, setTheme() {} };
  } };
  await viewer.loadSource(board, { path: 'board.kicad_pcb' });
  for (const control of [viewer.layoutButton, viewer.threeButton, viewer.fitButton, viewer.themeButton, viewer.notesButton]) {
    assert.ok(control.getAttribute('aria-label'));
    assert.ok(control.title);
    assert.match(control.children[0].innerHTML, /<svg/);
  }
  assert.equal(viewer.layoutButton.getAttribute('aria-pressed'), 'true');
  assert.equal(viewer.threeButton.getAttribute('aria-pressed'), 'false');
  await viewer.setView('3d');
  assert.equal(viewer.threeButton.getAttribute('aria-pressed'), 'true');
  assert.equal(viewer.status.hidden, true);
  assert.equal(viewer.notesButton.title, 'Rendering notes (' + (2 + viewer.design.warnings.length) + ')');
  viewer.notesButton.onclick();
  await Promise.resolve(); await Promise.resolve();
  assert.equal(viewer.status.hidden, false);
  assert.equal(viewer.notesButton.getAttribute('aria-expanded'), 'true');
  assert.match(viewer.status.textContent, /approximate stand-in/);
  viewer.notesButton.onclick();
  await Promise.resolve(); await Promise.resolve();
  assert.equal(viewer.status.hidden, true);
  await viewer.setView('pcb');
  const currentNotes = viewer.status.textContent;
  diagnostics(['Stale model load must not overwrite this drawing.']);
  assert.equal(viewer.status.textContent, currentNotes);
  viewer.dispose();
  assert.equal(viewer.notesButton.onclick, null);
});

test('download failures expose readable notes and a layer checkbox keeps its focusable node', async () => {
  const { viewer } = fixture();
  await viewer.loadSource(board);
  const checkbox = viewer.layerList.children[0].children[0].children[0];
  checkbox.checked = false; checkbox.onchange();
  assert.equal(viewer.layerList.children[0].children[0].children[0], checkbox);
  assert.equal(checkbox.checked, false);
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response('', { status: 404 });
    await assert.rejects(viewer.load('missing.kicad_pcb'), /404/);
    assert.equal(viewer.status.hidden, false);
    assert.equal(viewer.notesButton.getAttribute('aria-expanded'), 'true');
    assert.match(viewer.status.textContent, /404/);
  } finally { globalThis.fetch = original; viewer.dispose(); }
});

test('named sources parse once across geometry, nets and 3D switches; snapshots stay scoped', async () => {
  const {readFileSync}=await import('node:fs');
  const {runInNewContext}=await import('node:vm');
  let parses=0;
  const context={TextEncoder,Map,Set,WeakMap,countParse(){parses++;}};
  runInNewContext(readFileSync(new URL('../engine/design-diff.js',import.meta.url),'utf8').replace(/function parse\(source(?:, options = \{\})?\) \{/, '$& countParse();'),context);
  runInNewContext(readFileSync(new URL('../engine/net-model.js',import.meta.url),'utf8'),context);
  const previous=globalThis.KiCadDesignDiff,previousNets=globalThis.KiCadNetModel;
  globalThis.KiCadDesignDiff=context.KiCadDesignDiff;globalThis.KiCadNetModel=context.KiCadNetModel;
  const FreshViewer=(await import('../src/kicad-viewer.mjs?prepared-parser-check')).KiCadViewer;
  const a=fixture(FreshViewer).viewer,b=fixture(FreshViewer).viewer;
  const preparedBoard=board.replace('(gr_rect','(net 1 \"GND\") (segment (start 12 22) (end 14 24) (width 0.3) (layer \"F.Cu\") (net 1) (uuid \"track\")) (gr_rect');
  const received=[];
  globalThis.SpikeBoard3D={mountBoard3D(host,source,options){
    received.push(options.sourceParser.preparedFile(options.sourceSnapshot,options.sourceKey,source));
    return {fit(){},dispose(){}};
  }};
  try {
    await a.loadSource(preparedBoard,{path:'board.kicad_pcb'});
    assert.equal(parses,1,'geometry and connectivity must consume the same parse');
    assert.equal(a.getNets()[0].name,'GND');assert.ok(a.getNets()[0].count>0);assert.ok(!a.inspector.getWarnings().some(w=>w.includes('unavailable')));
    // A lazily bundled 3D engine may install its own parser global.
    globalThis.KiCadDesignDiff=previous;globalThis.KiCadNetModel=previousNets;
    await a.setView('3d');await a.setView('pcb');await a.setView('3d');
    globalThis.KiCadDesignDiff=context.KiCadDesignDiff;
    assert.equal(parses,1,'switching back to 3D must reuse the source snapshot');
    assert.equal(received[0],received[1]);
    await b.loadSource(preparedBoard.replaceAll('GND','VCC'),{path:'board.kicad_pcb'});
    assert.equal(b.getNets()[0].name,'VCC');assert.ok(!b.inspector.getWarnings().some(w=>w.includes('unavailable')));assert.equal(parses,2);assert.notEqual(a.sourceSnapshot,b.sourceSnapshot);
    const snapshot=a.sourceSnapshot;
    assert.throws(()=>context.KiCadDesignDiff.preparedFile(snapshot,'board.kicad_pcb',preparedBoard+' '),/differs/);
    await assert.rejects(a.loadSource('(broken)',{path:'bad.kicad_pcb'}));
    assert.equal(a.sourceSnapshot,snapshot,'failed replacements preserve the current snapshot');
    await a.loadSource(schematic);
    assert.equal(a.sourceSnapshot,null,'unnamed replacements cannot retain a previous snapshot');
    a.dispose();assert.equal(a.sourceSnapshot,null);
  } finally {a.dispose();b.dispose();globalThis.KiCadDesignDiff=previous;globalThis.KiCadNetModel=previousNets;delete globalThis.SpikeBoard3D;}
});

test('large board views release the prepared tree and reuse the exact saved source for later 3D', async () => {
  const { viewer } = fixture();
  const original = globalThis.SpikeBoard3D;
  const source = '; saved unicode é Ω 🧪\n' + board + ' '.repeat(8 * 1024 * 1024);
  let mounts = 0;
  globalThis.SpikeBoard3D = { mountBoard3D(_host, received, options) {
    assert.equal(received, source);
    assert.equal(options.sourceParser.preparedFile(options.sourceSnapshot, options.sourceKey, received)[0], 'kicad_pcb');
    mounts++;
    return { fit() {}, dispose() {} };
  } };
  try {
    await viewer.loadSource(source, {path:'large.kicad_pcb'});
    assert.equal(viewer.sourceSnapshot, null);
    assert.equal(typeof viewer.sourcePayload,'object');
    assert.equal(viewer.source,source);
    await viewer.setView('3d');
    assert.equal(mounts, 1);
    assert.equal(viewer.sourceSnapshot, null);
  } finally {
    viewer.dispose();
    globalThis.SpikeBoard3D = original;
  }
});

test('zone coordinates remain deferred until 2D and are released only when 3D replaces it', async () => {
  const { viewer } = fixture();
  const source = board.replace('(gr_rect', `(net 1 "GND")
    (zone (uuid "plane") (net 1) (layer "F.Cu")
      (filled_polygon (layer "F.Cu") (pts (xy 10 20) (xy 20 20) (xy 10 30))))
    (gr_rect`);
  const pcbRenderer = globalThis.KiCadPCBRenderer;
  const build = pcbRenderer.build;
  let design, ast, failMount = false, supersede = false, newerView, selection;
  pcbRenderer.build = (...args) => { design = build(...args); return design; };
  globalThis.SpikeBoard3D = { mountBoard3D(host, content, { sourceSnapshot, sourceParser, sourceKey }) {
    const prepared = sourceParser.preparedFile(sourceSnapshot, sourceKey, content);
    if (!ast) assert.deepEqual(design.zonePointStats(), { contours: 0, vertices: 0 });
    ast ??= prepared;
    assert.equal(prepared, ast);
    if (failMount) throw new Error('3D unavailable');
    if (supersede) newerView = viewer.setView('pcb');
    return { dispose() {}, setSelection(value) { selection = value; }, getRenderStats() { return { gpuTextures: 2 }; } };
  } };
  try {
    assert.equal(await viewer.loadSource(source, { path: 'board.kicad_pcb', view: '3d' }), true);
    assert.deepEqual(viewer.getRenderStats(), { gpuTextures: 2, zonePointCache: { contours: 0, vertices: 0 } });
    const zone = design.primitives.find(p => p.uuid === 'plane');
    const net = viewer.getNets().find(entry => entry.name === 'GND');
    assert.equal(net.count, 1);
    assert.equal(viewer.selectNet(net.id), true);
    assert.deepEqual(selection.netNames, ['GND']);
    assert.deepEqual(design.zonePointStats(), { contours: 0, vertices: 0 });

    await viewer.setView('pcb');
    const originalPoints = zone.points;
    const previous = viewer.renderer;
    const dispose = previous.dispose.bind(previous);
    previous.dispose = () => { assert.equal(zone.points, originalPoints); dispose(); };
    failMount = true;
    await assert.rejects(viewer.setView('3d'), /3D unavailable/);
    assert.equal(viewer.renderer, previous);
    assert.equal(previous.disposed, false);
    assert.equal(zone.points, originalPoints);
    failMount = false;

    supersede = true;
    assert.equal(await viewer.setView('3d'), false);
    assert.equal(await newerView, true);
    assert.equal(viewer.view, 'pcb');
    assert.equal(zone.points, originalPoints);
    supersede = false;

    const active2d = viewer.renderer;
    assert.equal(await viewer.setView('3d'), true);
    assert.equal(active2d.disposed, true);
    assert.deepEqual(design.zonePointStats(), { contours: 0, vertices: 0 });
    assert.deepEqual(viewer.getNets().find(entry => entry.name === 'GND'), net);
    await viewer.setView('pcb');
    assert.equal(design.primitives.find(p => p.uuid === 'plane'), zone);
    assert.deepEqual(zone.points, originalPoints);
    assert.notEqual(zone.points, originalPoints);
  } finally {
    viewer.dispose();
    pcbRenderer.build = build;
    delete globalThis.SpikeBoard3D;
  }
});

test('worksheet loads standalone and follows saved project settings across drawings', async () => {
  const {viewer} = fixture();
  const template = '(kicad_wks (version 20231118) (setup (left_margin 7) (bottom_margin 9)) (line (start 2 3 lbcorner) (end 6 3 lbcorner)) (tbtext "${TITLE}" (pos 10 5 ltcorner)))';
  const other = '(page_layout (tbtext "Schematic %T" (pos 10 5 ltcorner)))';
  const pcb = board.replace('(paper "A4")','(paper "A4") (title_block (title "PCB title"))');
  const sch = schematic.replace('(paper "A4")','(paper "A4") (title_block (title "Sheet title"))');
  const project = JSON.stringify({pcbnew:{page_layout_descr_file:'pcb.kicad_wks'},schematic:{page_layout_descr_file:'sch.kicad_wks'}});
  try {
    await viewer.loadFiles([{path:'design.kicad_pcb',source:pcb},{path:'design.kicad_sch',source:sch},
      {path:'design.kicad_pro',source:project},{path:'pcb.kicad_wks',source:template},{path:'sch.kicad_wks',source:other}]);
    const frame = viewer.design.primitives.filter(p=>p.kind==='custom-worksheet');
    assert.deepEqual(frame[0].points,[{x:9,y:198},{x:13,y:198}]);
    assert.equal(frame[1].text,'PCB title');
    assert.equal(viewer.design.primitives.find(p=>p.uuid==='edge').layer,'Edge.Cuts');
    await viewer.openFile('design.kicad_sch');
    assert.equal(viewer.design.primitives.find(p=>p.kind==='custom-worksheet').text,'Schematic Sheet title');
    await viewer.openFile('pcb.kicad_wks');
    assert.equal(viewer.view,'schematic');
    assert.equal(viewer.design.primitives.find(p=>p.kind==='custom-worksheet').points[0].x,9);
    await assert.rejects(viewer.loadSource('(garbage)',{path:'invalid.kicad_wks'}),/worksheet template/);
    assert.equal(viewer.path,'pcb.kicad_wks');
  } finally { viewer.dispose(); }
});

test('native rule-area metadata reaches the inspector and class selection preserves the drawing', async () => {
  const {readFile} = await import('node:fs/promises');
  const source = await readFile(new URL('./fixtures/schematic-rule-areas.kicad_sch', import.meta.url), 'utf8');
  const {viewer} = fixture();
  await viewer.loadSource(source, {path:'schematic-rule-areas.kicad_sch'});
  const area=viewer.design.primitives.find(p=>p.kind==='rule_area');
  assert.equal(viewer.inspector.partIdentity(area),null);
  assert.deepEqual(viewer.getNets().find(net=>net.name==='SIGNAL').classAssignments.map(entry=>entry.name).sort(),['Direct','Plane']);
  assert.deepEqual(viewer.getParts().find(part=>part.uuid==='44fb66e2-b53b-4167-ad16-c88035a566af').classAssignments.map(entry=>entry.name),['Drive']);
  let highlighted;
  viewer.renderer.setNetHighlight = value => {highlighted=value;};
  assert.equal(viewer.selectClass('net','Plane'),true);
  assert.ok(highlighted.primitives.some(primitive=>primitive.kind==='wire'));
  assert.equal(viewer.selectClass('component','Drive'),true);
  assert.ok(highlighted.primitives.length);
  assert.equal(viewer.selectClass('component','Unknown'),false);
  viewer.dispose();
});

test('nested drawings inherit only the proven loaded root font metadata', async () => {
  const {viewer} = fixture();
  const parent='(kicad_sch (uuid "root") (sheet (uuid "sheet-link") (at 20 25) (size 20 20) (property "Sheetname" "Child") (property "Sheetfile" "sub.kicad_sch")) (embedded_files (file (name "Review.ttf") (type font) (data |QUJD|) (checksum "test"))))';
  const nested='(kicad_sch (uuid "sub") (text "Inherited" (at 10 12 0) (effects (font (face "Review Sans") (size 1 1)))))';
  await viewer.loadFiles([{path:'root.kicad_sch',source:parent},{path:'sub.kicad_sch',source:nested}],{file:'sub.kicad_sch'});
  assert.deepEqual(viewer.renderer.inheritedFonts,[{name:'Review.ttf',base64:'QUJD',checksum:'test'}]);
  await viewer.loadSource(nested,{path:'standalone.kicad_sch'});
  assert.equal(viewer.renderer.inheritedFonts,undefined);
  viewer.dispose();
});
