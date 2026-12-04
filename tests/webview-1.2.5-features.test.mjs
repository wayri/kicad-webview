import test from 'node:test';
import assert from 'node:assert/strict';
import { KiCadViewer } from '../src/kicad-viewer.mjs';
import { AdvancedKiCadViewer } from '../src/project-viewer.mjs';
import { ProjectTree } from '../src/project-tree.mjs';
import { linkViewers } from '../src/linked-viewers.mjs';
import { extractPowerTree, powerTreeToSVG } from '../src/power-tree.mjs';
import { findDifferentialPair, parseBusSpecification } from '../src/inspector-extras.mjs';
import { isAltiumPath, parsePrjPcb, convertSchDoc, convertPcbDoc } from '../src/altium-importer.mjs';

class Element extends EventTarget {
  constructor(doc, tag = 'div') {
    super();
    this.ownerDocument = doc;
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.style = {};
    this.attributes = {};
    this.textContent = '';
    this.scrollLeft = 0;
    this.scrollTop = 0;
  }
  append(...nodes) {
    for (const node of nodes) {
      if (node && typeof node === 'object') {
        node.remove?.();
        node.parentNode = this;
        this.children.push(node);
      }
    }
  }
  replaceChildren(...nodes) {
    for (const c of this.children) c.parentNode = null;
    this.children = [];
    this.append(...nodes);
  }
  remove() {
    if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(n => n !== this);
    this.parentNode = null;
  }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k] ?? null; }
  focus() {}
}

function makeDoc() {
  const doc = {
    baseURI: 'https://example.test/',
    createElement: tag => new Element(doc, tag),
    createElementNS: (_ns, tag) => new Element(doc, tag),
  };
  return doc;
}

function findAll(root, pred, out = []) {
  if (!root || typeof root !== 'object') return out;
  if (pred(root)) out.push(root);
  for (const child of root.children || []) findAll(child, pred, out);
  return out;
}

const originalMount = globalThis.KiCadOwnedCanvas.mount;
globalThis.KiCadOwnedCanvas.mount = (host, options) => {
  const camera = {
    center: { x: 20, y: 20 },
    zoom: 4,
    quarterTurns: 0,
    flipped: false,
    width: 800,
    height: 600,
    bbox: { x: 0, y: 0, w: 40, h: 40 },
    world_to_screen: pt => ({ x: pt.x * 4, y: pt.y * 4 }),
  };
  return Object.assign(new EventTarget(), {
    options,
    viewport: { camera },
    setDocument(design, path) {
      this.design = design;
      this.path = path;
      this.visibleLayers = new Set(design.layers || []);
    },
    setNetHighlight(net, style) {
      this.lastHighlight = net;
      this.lastHighlightStyle = style;
    },
    setNetHighlights(nets, style) {
      this.lastHighlights = nets;
      this.lastHighlightStyle = style;
    },
    setNetNames() {},
    select(hit) {
      this.selected = hit;
      this.dispatchEvent(new CustomEvent('kicad:select', { detail: { item: hit ? hit.context : null } }));
    },
    draw() { this.drawn = (this.drawn || 0) + 1; },
    zoom_to_board() { camera.zoom = 4; },
    dispose() { this.disposed = true; },
  });
};

test.after(() => {
  globalThis.KiCadOwnedCanvas.mount = originalMount;
});

test('cross-selection links nets and multi-instance subsheet footprints across Schematic and PCB Layout', async () => {
  const rootSch = `(kicad_sch (version 20250114) (generator eeschema) (uuid "root-uuid") (paper "A4")
    (lib_symbols)
    (sheet (at 20 20) (size 20 15) (uuid "sheet-ch1")
      (property "Sheetname" "Channel1" (at 20 19 0))
      (property "Sheetfile" "channel.kicad_sch" (at 20 36 0)))
    (sheet (at 60 20) (size 20 15) (uuid "sheet-ch2")
      (property "Sheetname" "Channel2" (at 60 19 0))
      (property "Sheetfile" "channel.kicad_sch" (at 60 36 0)))
    (wire (pts (xy 10 10) (xy 30 10)) (stroke (width 0) (type default)) (uuid "w-usb-p"))
    (global_label "USB_D+" (shape bidirectional) (at 10 10 0) (uuid "lbl-usb-p"))
  )`;
  const childSch = `(kicad_sch (version 20250114) (generator eeschema) (uuid "child-uuid") (paper "A4")
    (lib_symbols
      (symbol "Device:R" (in_bom yes) (on_board yes)
        (symbol "R_0_1" (rectangle (start -1 -2) (end 1 2) (stroke (width 0.2)) (fill (type none))))
        (symbol "R_1_1"
          (pin passive line (at 0 3 270) (length 1) (name "~") (number "1"))
          (pin passive line (at 0 -3 90) (length 1) (name "~") (number "2")))))
    (symbol (lib_id "Device:R") (at 30 30 0) (unit 1) (in_bom yes) (on_board yes) (uuid "sym-r-shared")
      (property "Reference" "R1" (at 32 29 0))
      (property "Value" "10k" (at 32 31 0))
      (instances (project "demo"
        (path "/root-uuid/sheet-ch1" (reference "R101") (unit 1))
        (path "/root-uuid/sheet-ch2" (reference "R201") (unit 1)))))
  )`;
  const pcb = `(kicad_pcb (version 20240108) (generator pcbnew)
    (general (thickness 1.6)) (paper "A4")
    (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user))
    (net 1 "USB_D+")
    (net 2 "USB_D-")
    (footprint "Resistor_SMD:R_0603" (layer "F.Cu") (uuid "fp-r101") (at 15 15)
      (property "Reference" "R101") (property "Value" "10k")
      (path "/sheet-ch1/sym-r-shared")
      (pad "1" smd rect (at -0.8 0) (size 0.8 0.8) (layers "F.Cu") (net 1 "USB_D+") (uuid "pad-101")))
    (footprint "Resistor_SMD:R_0603" (layer "F.Cu") (uuid "fp-r201") (at 25 15)
      (property "Reference" "R201") (property "Value" "10k")
      (path "/sheet-ch2/sym-r-shared")
      (pad "1" smd rect (at -0.8 0) (size 0.8 0.8) (layers "F.Cu") (net 2 "USB_D-") (uuid "pad-201")))
    (segment (start 14.2 15) (end 20 15) (width 0.25) (layer "F.Cu") (net 1) (uuid "seg-p"))
    (segment (start 24.2 15) (end 30 15) (width 0.25) (layer "F.Cu") (net 2) (uuid "seg-n"))
  )`;

  const doc = makeDoc();
  const project = new AdvancedKiCadViewer(new Element(doc, 'div'));
  try {
    await project.loadFiles([
      { path: 'demo.kicad_pcb', source: pcb },
      { path: 'main.kicad_sch', source: rootSch },
      { path: 'channel.kicad_sch', source: childSch },
    ]);
    assert.equal(project.viewers[0].kind, 'pcb');
    assert.equal(project.viewers[1].kind, 'schematic');
    assert.equal(project.viewers[1].path, 'main.kicad_sch');

    // 1. Schematic -> PCB net cross-selection
    assert.equal(project.viewers[1].selectNet('USB_D+'), true);
    assert.equal(project.viewers[0].getSelection()?.netName, 'USB_D+');

    // 2. Clicking subsheet footprint R201 on PCB switches schematic pane to channel.kicad_sch (/sheet-ch2) and selects sym-r-shared!
    assert.equal(project.viewers[0].selectPart('fp-r201'), true);
    await new Promise(r => setTimeout(r, 25));
    assert.equal(project.viewers[1].path, 'channel.kicad_sch');
    assert.equal(project.viewers[1].textInstancePath, '/sheet-ch2');
    assert.equal(project.viewers[1].getSelection()?.uuid, 'sym-r-shared');

    // The sheet file stays the same while the saved occurrence changes.
    assert.equal(project.viewers[0].selectPart('fp-r101'), true);
    await new Promise(resolve => setTimeout(resolve, 25));
    assert.equal(project.viewers[1].path, 'channel.kicad_sch');
    assert.equal(project.viewers[1].textInstancePath, '/sheet-ch1');
    assert.equal(project.viewers[1].getSelection()?.uuid, 'sym-r-shared');

    // Clearing the selection cancels a pending automatic occurrence switch.
    const load = project.loadPaneFromProject.bind(project);
    let complete;
    project.loadPaneFromProject = (...args) => new Promise(resolve => {
      complete = () => resolve(load(...args));
    });
    assert.equal(project.viewers[0].selectPart('fp-r201'), true);
    assert.equal(typeof complete, 'function');
    project.viewers[0].clearSelection();
    await complete();
    await new Promise(resolve => setTimeout(resolve, 25));
    assert.equal(project.viewers[1].textInstancePath, '/sheet-ch1');
    assert.equal(project.viewers[1].getSelection(), null);
  } finally {
    project.dispose();
  }
});

test('differential pair detection, Highlight DP, copper hover tooltip, and top-bar camera controls work cleanly', async () => {
  const pcb = `(kicad_pcb (version 20240108) (generator pcbnew)
    (general (thickness 1.6)) (paper "A4")
    (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user))
    (net 1 "/HS/USB_DP0")
    (net 2 "/HS/USB_DM0")
    (footprint "Conn:USB" (layer "F.Cu") (uuid "fp-j1") (at 10 10)
      (property "Reference" "J1") (property "Value" "USB_C")
      (pad "A6" smd rect (at 0 0) (size 0.5 1.2) (layers "F.Cu") (net 1 "/HS/USB_DP0") (pinfunction "D+") (uuid "pad-dp"))
      (pad "A7" smd rect (at 1 0) (size 0.5 1.2) (layers "F.Cu") (net 2 "/HS/USB_DM0") (pinfunction "D-") (uuid "pad-dm")))
    (segment (start 10 10) (end 25 10) (width 0.2) (layer "F.Cu") (net 1) (uuid "seg-dp"))
    (segment (start 11 10) (end 25 11) (width 0.2) (layer "F.Cu") (net 2) (uuid "seg-dm"))
  )`;
  const doc = makeDoc();
  const viewer = new KiCadViewer(new Element(doc, 'div'), { theme: 'dark' });
  try {
    await viewer.loadSource(pcb, { path: 'usb.kicad_pcb' });
    const nets = viewer.getNets();
    const dpInfo = findDifferentialPair('/HS/USB_DP0', nets);
    assert.ok(dpInfo);
    assert.equal(dpInfo.positive.name, '/HS/USB_DP0');
    assert.equal(dpInfo.negative.name, '/HS/USB_DM0');

    // Selecting one net renders the "Highlight DP" button in Inspector
    assert.equal(viewer.selectNet('/HS/USB_DP0'), true);
    const dpButtons = findAll(viewer.inspector.properties, n => n.getAttribute?.('aria-label') === 'Highlight DP');
    assert.equal(dpButtons.length, 1);

    // Highlight DP selects both positive and negative nets together
    assert.equal(viewer.selectDifferentialPair('/HS/USB_DP0'), true);
    const sel = viewer.getSelection();
    assert.equal(sel.kind, 'diffpair');
    assert.equal(sel.netName, '/HS/USB_DP0');
    assert.equal(sel.partnerNetName, '/HS/USB_DM0');
    assert.equal(viewer.renderer.lastHighlights.length, 2);

    // Copper hover bubble displays full net name and pad metadata
    const padPrim = viewer.design.primitives.find(p => p.uuid === 'pad-dp');
    assert.ok(padPrim);
    viewer.renderer.dispatchEvent(new CustomEvent('kicad:copperhover', {
      detail: { primitive: padPrim, x: 120, y: 90, width: 800, height: 600 }
    }));
    assert.equal(viewer.chrome.netBubble.hidden, false);
    assert.equal(viewer.chrome.netBubble.children[0].textContent, '/HS/USB_DP0');
    assert.match(viewer.chrome.netBubble.children[1].textContent, /J1/);

    viewer.renderer.dispatchEvent(new CustomEvent('kicad:copperhover', {
      detail: { primitive: null, x: 120, y: 90, width: 800, height: 600 }
    }));
    assert.equal(viewer.chrome.netBubble.hidden, true);

    // Unified top-bar camera methods
    const z0 = viewer.getCamera().zoom;
    assert.equal(viewer.zoomBy(1.25), true);
    assert.ok(viewer.getCamera().zoom > z0);
    assert.equal(viewer.rotateView('clockwise'), true);
    assert.equal(viewer.renderer.viewport.camera.quarterTurns, 1);
    assert.equal(viewer.flipView(), true);
    assert.equal(viewer.getCamera().flipped, true);
  } finally {
    viewer.dispose();
  }
});

test('schematic buses unfold member signals and automatically highlight parent bus when a member net is selected', async () => {
  assert.deepEqual(parseBusSpecification('DATA[0..3]')?.members, ['DATA0', 'DATA1', 'DATA2', 'DATA3']);
  assert.ok(parseBusSpecification('{SDA,SCL}')?.members.includes('SDA'));

  const sch = `(kicad_sch (version 20250114) (generator eeschema) (uuid "bus-sheet") (paper "A4")
    (lib_symbols)
    (bus (pts (xy 20 10) (xy 20 40)) (stroke (width 0.5) (type default)) (uuid "bus-seg-1"))
    (label "DATA[0..3]" (at 20 15 0) (uuid "bus-lbl-1"))
    (bus_entry (at 20 25) (size 2.54 2.54) (stroke (width 0) (type default)) (uuid "be-1"))
    (wire (pts (xy 22.54 27.54) (xy 40 27.54)) (stroke (width 0) (type default)) (uuid "wire-d2"))
    (label "DATA2" (at 30 27.54 0) (uuid "lbl-d2"))
  )`;
  const doc = makeDoc();
  const viewer = new KiCadViewer(new Element(doc, 'div'));
  try {
    await viewer.loadSource(sch, { path: 'bus.kicad_sch' });
    const buses = viewer.getBuses();
    assert.equal(buses.length, 1);
    assert.equal(buses[0].name, 'DATA[0..3]');
    assert.equal(buses[0].members.length, 4);
    assert.equal(buses[0].members.find(m => m.name === 'DATA2')?.wired, true);

    // Selecting member net DATA2 automatically includes bus primitives in net highlight!
    const netOnlyCount = viewer.getNets().find(n => n.name === 'DATA2').count;
    assert.equal(viewer.selectNet('DATA2'), true);
    assert.ok(viewer.renderer.lastHighlight.primitives.length > netOnlyCount);

    // Unfolding bus selects bus and lists unfolded signal buttons
    assert.equal(viewer.selectBus('DATA[0..3]'), true);
    assert.equal(viewer.getSelection()?.kind, 'bus');
    const signalBtns = findAll(viewer.inspector.properties, n => n.tagName === 'BUTTON' && /DATA2/.test(n.textContent || ''));
    assert.ok(signalBtns.length >= 1);
  } finally {
    viewer.dispose();
  }
});

test('automatic Power Tree extraction identifies rails, regulator stages, and renders clean SVG', async () => {
  const pwrSch = `(kicad_sch (version 20250114) (generator eeschema) (uuid "pwr-sheet") (paper "A4")
    (lib_symbols
      (symbol "Regulator_Linear:AMS1117-3.3" (in_bom yes) (on_board yes)
        (symbol "AMS1117_1_1"
          (pin power_in line (at 0 -5.08 90) (length 2.54) (name "GND") (number "1"))
          (pin power_out line (at 7.62 0 180) (length 2.54) (name "VO") (number "2"))
          (pin power_in line (at -7.62 0 0) (length 2.54) (name "VI") (number "3"))))
      (symbol "MCU:STM32" (in_bom yes) (on_board yes)
        (symbol "STM32_1_1"
          (pin power_in line (at -5.08 0 0) (length 2.54) (name "VDD") (number "1"))
          (pin power_in line (at 0 -5.08 90) (length 2.54) (name "VSS") (number "2")))))
    (symbol (lib_id "Regulator_Linear:AMS1117-3.3") (at 50 50 0) (unit 1) (in_bom yes) (on_board yes) (uuid "u-reg")
      (property "Reference" "U1") (property "Value" "AMS1117-3.3"))
    (symbol (lib_id "MCU:STM32") (at 90 50 0) (unit 1) (in_bom yes) (on_board yes) (uuid "u-mcu")
      (property "Reference" "U2") (property "Value" "STM32G4"))
    (wire (pts (xy 35 50) (xy 42.38 50)) (uuid "w-vin"))
    (global_label "+5V" (shape input) (at 35 50 0) (uuid "l-5v"))
    (wire (pts (xy 57.62 50) (xy 84.92 50)) (uuid "w-3v3"))
    (global_label "+3V3" (shape output) (at 70 50 0) (uuid "l-3v3"))
    (wire (pts (xy 50 55.08) (xy 90 55.08)) (uuid "w-gnd"))
    (global_label "GND" (shape passive) (at 70 55.08 0) (uuid "l-gnd"))
  )`;
  const doc = makeDoc();
  const viewer = new KiCadViewer(new Element(doc, 'div'));
  try {
    await viewer.loadSource(pwrSch, { path: 'power.kicad_sch' });
    const tree = await viewer.getPowerTree();
    assert.ok(tree.rails.some(r => r.name === '+5V'));
    assert.ok(tree.rails.some(r => r.name === '+3V3'));
    assert.ok(tree.edges.some(c => c.reference === 'U1'));
    const svg = powerTreeToSVG(tree, { theme: 'dark' });
    assert.match(svg, /<svg /);
    assert.match(svg, /\+3V3/);
    assert.match(svg, /U1/);
  } finally {
    viewer.dispose();
  }
});

test('ProjectTree blocks mode supports inline multi-instance expansion, level-preserving folding, and right-click drag pan', async () => {
  const sheet = (name, file, id) => `(sheet (uuid "${id}") (property "Sheetname" "${name}") (property "Sheetfile" "${file}"))`;
  const sch = (sheets = '') => `(kicad_sch (version 20250114) (uuid "s") ${sheets})`;
  const files = [
    { path: 'root.kicad_sch', source: sch(sheet('Amp Ch1', 'amp.kicad_sch', 'u-ch1') + sheet('Amp Ch2', 'amp.kicad_sch', 'u-ch2') + sheet('Power', 'pwr.kicad_sch', 'u-pwr')) },
    { path: 'amp.kicad_sch', source: sch(sheet('Stage', 'stage.kicad_sch', 'u-stg')) },
    { path: 'pwr.kicad_sch', source: sch() },
    { path: 'stage.kicad_sch', source: sch(sheet('Leaf', 'leaf.kicad_sch', 'u-leaf')) },
    { path: 'leaf.kicad_sch', source: sch() },
  ];

  const doc = makeDoc();
  const selected = [];
  const tree = new ProjectTree(new Element(doc, 'div'), { viewMode: 'blocks', onSelect: n => selected.push(n) });
  try {
    await tree._ensureBlocks();
    tree.setFiles(files, { root: 'root.kicad_sch' });

    // Page numbers are present in SVG and block cards
    const svg = tree.toSVG();
    assert.match(svg, /p\.1/);
    assert.match(svg, /p\.2/);

    // Multi-instance card starts collapsed (no .block-occurrences drawer yet) and has expand arrow button
    assert.equal(findAll(tree.content, n => n.className === 'block-occurrences').length, 0);
    const expandBtns = findAll(tree.content, n => /\bblock-instance-toggle\b/.test(n.className || ''));
    assert.equal(expandBtns.length, 1);
    assert.equal(expandBtns[0].getAttribute('aria-expanded'), 'false');

    // Clicking the inline arrow expands the occurrences directly inside the card without opening a separate view
    expandBtns[0].onclick({ stopPropagation() {} });
    const drawers = findAll(tree.content, n => n.className === 'block-occurrences');
    assert.equal(drawers.length, 1);
    const occBtns = findAll(drawers[0], n => n.className === 'block-occ-btn');
    assert.equal(occBtns.length, 2);
    occBtns[1].onclick({ stopPropagation() {} });
    assert.equal(selected.at(-1)?.name, 'Amp Ch2');
    assert.equal(typeof selected.at(-1)?.page, 'number');

    // Folding to L2 collapses deeper blocks into level-preserving Folded Level Summary Cards (L3 & L4 remain visible!)
    tree.foldToLevel(2);
    const foldedSummaries = findAll(tree.content, n => /\bblock-level-folded-row\b/.test(n.className || ''));
    assert.equal(foldedSummaries.length, 2);
    assert.match(findAll(foldedSummaries[0], x => Boolean(x.textContent)).map(x => x.textContent).join(' '), /L3/);
    assert.match(findAll(foldedSummaries[1], x => Boolean(x.textContent)).map(x => x.textContent).join(' '), /L4/);

    // Unfolding restores full block cards
    tree.unfoldAllLevels();
    assert.equal(findAll(tree.content, n => /\bblock-level-folded-row\b/.test(n.className || '')).length, 0);

    // Right-click drag pans the minimap and suppresses contextmenu
    tree.setCamera({ zoom: 1, x: 60, y: 40 });
    const down = new Event('pointerdown', { cancelable: true });
    Object.assign(down, { pointerId: 7, pointerType: 'mouse', button: 2, clientX: 100, clientY: 100 });
    tree.diagram.dispatchEvent(down);
    assert.equal(down.defaultPrevented, true);
    const move = new Event('pointermove', { cancelable: true });
    Object.assign(move, { pointerId: 7, pointerType: 'mouse', button: 2, clientX: 70, clientY: 80 });
    tree.diagram.dispatchEvent(move);
    const ctx = new Event('contextmenu', { cancelable: true });
    tree.diagram.dispatchEvent(ctx);
    assert.equal(ctx.defaultPrevented, true);
    const up = new Event('pointerup', { cancelable: true });
    Object.assign(up, { pointerId: 7, pointerType: 'mouse', button: 2 });
    tree.diagram.dispatchEvent(up);
    assert.deepEqual(tree.getCamera(), { zoom: 1, x: 90, y: 60 });
  } finally {
    tree.dispose();
  }
});

test('experimental Altium .PrjPcb, .SchDoc, and .PcbDoc load with badge and cross-selection', async () => {
  assert.equal(isAltiumPath('Hardware/Controller.PrjPcb'), true);
  assert.equal(isAltiumPath('Hardware/Main.SchDoc'), true);
  assert.equal(isAltiumPath('Hardware/Main.PcbDoc'), true);

  const prjText = `[Design]\nVersion=1.0\n[Document1]\nDocumentPath=Main.SchDoc\n[Document2]\nDocumentPath=Main.PcbDoc\n`;
  const parsedPrj = parsePrjPcb(prjText, 'Demo.PrjPcb');
  assert.deepEqual(parsedPrj.schematics, ['Main.SchDoc']);
  assert.deepEqual(parsedPrj.boards, ['Main.PcbDoc']);

  const asciiSch = [
    '|HEADER=Protel for Windows - Schematic Capture Ascii File Version 5.0|',
    '|RECORD=31|SHEETSTYLE=4|',
    '|RECORD=1|LIBREFERENCE=R_0603|DESIGNITEMID=R_0603|LOCATION.X=100|LOCATION.Y=100|CURRENTPARTID=1|UNIQUEID=U_R1|',
    '|RECORD=34|OWNERINDEX=1|NAME=Designator|TEXT=R1|LOCATION.X=100|LOCATION.Y=115|',
    '|RECORD=41|OWNERINDEX=1|NAME=Comment|TEXT=4k7|LOCATION.X=100|LOCATION.Y=85|',
    '|RECORD=2|OWNERINDEX=1|NAME=1|DESIGNATOR=1|LOCATION.X=90|LOCATION.Y=100|PINLENGTH=10|ELECTRICAL=4|',
    '|RECORD=2|OWNERINDEX=1|NAME=2|DESIGNATOR=2|LOCATION.X=110|LOCATION.Y=100|PINLENGTH=10|ELECTRICAL=4|',
    '|RECORD=27|LOCATIONCOUNT=2|X1=60|Y1=100|X2=80|Y2=100|',
    '|RECORD=25|TEXT=VCC_3V3|LOCATION.X=65|LOCATION.Y=100|',
  ].join('\n');

  const asciiPcb = [
    '|RECORD=Board|VX0=0mil|VY0=0mil|VX1=2000mil|VY1=0mil|VX2=2000mil|VY2=1500mil|VX3=0mil|VY3=1500mil|',
    '|RECORD=Net|ID=0|NAME=VCC_3V3|',
    '|RECORD=Component|ID=0|DESIGNATOR=R1|COMMENT=4k7|PATTERN=R_0603|LAYER=TOP|X=500mil|Y=500mil|ROTATION=0|',
    '|RECORD=Pad|COMPONENT=0|NAME=1|NET=0|LAYER=TOP|X=470mil|Y=500mil|XSIZE=30mil|YSIZE=35mil|SHAPE=RECTANGLE|HOLESIZE=0mil|',
    '|RECORD=Pad|COMPONENT=0|NAME=2|NET=0|LAYER=TOP|X=530mil|Y=500mil|XSIZE=30mil|YSIZE=35mil|SHAPE=RECTANGLE|HOLESIZE=0mil|',
    '|RECORD=Track|NET=0|LAYER=TOP|X1=300mil|Y1=500mil|X2=470mil|Y2=500mil|WIDTH=10mil|',
  ].join('\n');

  const doc = makeDoc();
  const project = new AdvancedKiCadViewer(new Element(doc, 'div'));
  try {
    await project.loadFiles([
      { path: 'Demo.PrjPcb', source: prjText },
      { path: 'Main.PcbDoc', source: asciiPcb },
      { path: 'Main.SchDoc', source: asciiSch },
    ]);
    assert.equal(project.viewers[0].kind, 'pcb');
    assert.equal(project.viewers[1].kind, 'schematic');
    assert.equal(project.viewers[0].chrome.altiumBadge.hidden, false);
    assert.equal(project.viewers[1].chrome.altiumBadge.hidden, false);

    // Cross-selecting R1 on converted Altium PCB highlights R1 on converted Altium Schematic!
    const pcbR1 = project.viewers[0].getParts().find(p => p.reference === 'R1');
    assert.ok(pcbR1);
    assert.equal(project.viewers[0].selectPart(pcbR1.id), true);
    const schR1 = project.viewers[1].getParts().find(p => p.reference === 'R1');
    assert.ok(schR1);
    assert.equal(project.viewers[1].getSelection()?.uuid, schR1.uuid);
  } finally {
    project.dispose();
  }
});
