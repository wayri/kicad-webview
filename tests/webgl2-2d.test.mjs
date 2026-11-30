import test from 'node:test';
import assert from 'node:assert/strict';
import { WebGL2Scene, KiCadWebGL2 } from '../src/webgl2-2d.mjs';
const { parseRGBA } = KiCadWebGL2;

function createMockWebGL2() {
  const calls = { texSub: [], draws: [], buffers: [] };
  let contextLost = false;
  const gl = {
    VERTEX_SHADER: 0x8b31, FRAGMENT_SHADER: 0x8b30, COMPILE_STATUS: 0x8b81, LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892, STATIC_DRAW: 0x88e4, DYNAMIC_DRAW: 0x88e8, FLOAT: 0x1406,
    UNSIGNED_BYTE: 0x1401, UNSIGNED_SHORT: 0x1403, TEXTURE_2D: 0x0de1, TEXTURE0: 0x84c0,
    TEXTURE_MIN_FILTER: 0x2801, TEXTURE_MAG_FILTER: 0x2800, TEXTURE_WRAP_S: 0x2802, TEXTURE_WRAP_T: 0x2803,
    NEAREST: 0x2600, CLAMP_TO_EDGE: 0x812f, UNPACK_ALIGNMENT: 0x0cf5, R8: 0x8229, RED: 0x1903,
    COLOR_BUFFER_BIT: 0x4000, STENCIL_BUFFER_BIT: 0x0400, STENCIL_TEST: 0x0b90, BLEND: 0x0be2,
    SRC_ALPHA: 0x0302, ONE_MINUS_SRC_ALPHA: 0x0303, ONE: 1, FRONT: 0x0404, BACK: 0x0405,
    ALWAYS: 0x0207, NOTEQUAL: 0x0205, KEEP: 0x1e00, ZERO: 0, INCR_WRAP: 0x8507, DECR_WRAP: 0x8508,
    TRIANGLE_STRIP: 0x0005, TRIANGLES: 0x0004,
    createShader: () => ({}),
    shaderSource() {},
    compileShader() {},
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    deleteShader() {},
    createProgram: () => ({}),
    attachShader() {},
    linkProgram() {},
    getProgramParameter: () => true,
    getProgramInfoLog: () => '',
    deleteProgram() {},
    getUniformLocation: (_p, name) => ({ name }),
    createBuffer: () => ({}),
    bindBuffer() {},
    bufferData: (_t, data) => calls.buffers.push(data.byteLength ?? data),
    deleteBuffer() {},
    createVertexArray: () => ({}),
    bindVertexArray() {},
    deleteVertexArray() {},
    enableVertexAttribArray() {},
    vertexAttribPointer() {},
    vertexAttribIPointer() {},
    vertexAttribDivisor() {},
    createTexture: () => ({}),
    bindTexture() {},
    texParameteri() {},
    activeTexture() {},
    pixelStorei() {},
    texImage2D() {},
    texSubImage2D: (_t, _l, _x, y, w, h, _f, _ty, src, offset) => {
      calls.texSub.push({ y, w, h, slice: Array.from(src.slice(offset, offset + 8)) });
    },
    deleteTexture() {},
    isContextLost: () => contextLost,
    viewport() {},
    disable() {},
    enable() {},
    colorMask() {},
    clearColor() {},
    clearStencil() {},
    clear() {},
    blendFuncSeparate() {},
    useProgram() {},
    uniform4f() {},
    uniform3f() {},
    uniform2f() {},
    uniform1f() {},
    uniform1i() {},
    uniform1ui() {},
    uniform4fv() {},
    stencilFunc() {},
    stencilOpSeparate() {},
    stencilOp() {},
    drawArraysInstanced: (_m, _f, _c, primCount) => calls.draws.push({ instanced: primCount }),
    drawArrays: (_m, first, count) => calls.draws.push({ arrays: [first, count] }),
    setLost(v) { contextLost = v; },
  };
  return { gl, calls };
}

function createMockHost(gl) {
  const listeners = new Map();
  const canvas = {
    style: {},
    width: 0,
    height: 0,
    setAttribute() {},
    addEventListener: (k, fn) => listeners.set(k, fn),
    removeEventListener: k => listeners.delete(k),
    getContext: type => (type === 'webgl2' ? gl : null),
    remove() { this.removed = true; },
  };
  const host = {
    firstChild: null,
    style: {},
    ownerDocument: { createElement: () => canvas },
    insertBefore(node) { this.child = node; },
    append(node) { this.child = node; },
  };
  return { host, canvas, listeners };
}

test('parseRGBA parses hex and rgba strings with alpha multiplier', () => {
  assert.deepEqual(parseRGBA('#fa6f68', 1), [250, 111, 104, 255]);
  assert.deepEqual(parseRGBA('#fff', 0.5), [255, 255, 255, 128]);
  assert.deepEqual(parseRGBA('rgba(40, 204, 217, 0.4)', 1), [40, 204, 217, 102]);
});

test('WebGL2Scene compiles instanced tracks, SDF pads/vias/drills, stencil zones, and O(K) selection mask updates', () => {
  const { gl, calls } = createMockWebGL2();
  const { host, listeners } = createMockHost(gl);
  let lostCount = 0;
  const scene = new WebGL2Scene(host, () => lostCount++);

  const track = { type: 'line', kind: 'track', layer: 'F.Cu', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }], width: 0.25, color: '#c83434' };
  const pad = { type: 'pad', kind: 'pad', layer: 'F.Cu', padCenter: { x: 10, y: 0 }, padWidth: 1.6, padHeight: 0.9, padShape: 'roundrect', padAngle: 90, fill: true, color: '#c83434' };
  const via = { type: 'circle', kind: 'via', layer: 'F.Cu', x: 5, y: 5, r: 0.4, fill: true, color: '#c5aa6c' };
  const drill = { type: 'circle', kind: 'drill', layer: 'F.Cu', x: 5, y: 5, r: 0.2, fill: true, hole: true };
  const zone = { type: 'polygon', kind: 'zone', layer: 'B.Cu', fill: true, stroke: false, opacity: 0.22, zoneCoordinates: new Float64Array([0, 0, 20, 0, 20, 20, 0, 20]) };
  const label = { type: 'text', kind: 'text', layer: 'F.SilkS', text: 'U1', x: 2, y: 2, size: 1 };

  const viewport = {
    pcb: true,
    dark: true,
    paperVisible: false,
    showPinOneMarkers: true,
    primitives: [zone, track, via, pad, drill, label],
    visibleLayers: new Set(['F.Cu', 'B.Cu', 'F.SilkS']),
    netPrimitives: new Set(),
    netHighlight: null,
    highlightMode: 'dim',
    selectionColor: 'accent',
    background: () => '#0d1117',
    paperColor: () => '#131720',
    viewport: {
      camera: {
        center: { x: 10, y: 10 }, zoom: 10, width: 800, height: 600,
        flipped: false, rotationCos: 1, rotationSin: 0,
        bbox: { x: -30, y: -20, w: 80, h: 60 },
      },
    },
  };
  const helpers = {
    layerColors: { reviewColorFor: () => '#fa6f68' },
    pinOneColor: '#c477ff',
    schematicColor: c => c,
    objectCategory: p => (p.kind === 'via' ? 'vias' : p.kind === 'pad' ? 'pads' : p.kind === 'track' ? 'tracks' : p.kind === 'zone' ? 'fills' : 'texts'),
    points: p => p.points || [],
  };

  assert.equal(scene.render(viewport, helpers, false, 1), true);
  assert.equal(scene.segCount, 1);
  assert.equal(scene.shapeCount, 2);
  assert.equal(scene.drillCount, 1);
  assert.equal(scene.bgPolys.length, 1);
  assert.equal(scene.overlays.length, 1);
  assert.equal(calls.texSub.length, 0);

  // Highlighting track + via updates only row 0 of selection mask: 255 for accent track, 128 for via
  viewport.netHighlight = { primitives: [track, via] };
  viewport.netPrimitives = new Set([track, via]);
  calls.draws.length = 0;
  assert.equal(scene.render(viewport, helpers, false, 1), true);
  assert.equal(calls.texSub.length, 1);
  assert.equal(calls.texSub[0].y, 0);
  assert.equal(calls.texSub[0].h, 1);
  assert.equal(calls.texSub[0].slice[1], 255); // track at index 1 -> accent
  assert.equal(calls.texSub[0].slice[2], 128); // via at index 2 -> keeps gold

  // Context loss fails closed cleanly
  listeners.get('webglcontextlost')?.({ preventDefault() {} });
  assert.equal(lostCount, 1);
  assert.equal(scene.render(viewport, helpers, false, 1), false);
  scene.dispose();
});
