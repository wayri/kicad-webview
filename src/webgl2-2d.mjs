/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
/* Instanced Analytic-SDF + Stencil Non-Zero Winding WebGL2 2D Renderer. */

const CAT_IDS = Object.freeze({
  arcs: 0, pads: 1, vias: 2, tracks: 3, texts: 4, fills: 5,
  polygons: 6, regions: 7, graphics: 8, bodies: 9, dimensions: 10, rooms: 11,
});

const MAX_POLYGON_BATCH = 32;

// Four distinct, consistently turning vertices describe a simple convex quad.
// Check the uploaded coordinates so rounded or degenerate pads keep winding fill.
function convexPadQuad(coords) {
  let winding = 0;
  for (let vertex = 0; vertex < 4; vertex++) {
    const a = vertex * 2, b = ((vertex + 1) & 3) * 2, c = ((vertex + 2) & 3) * 2;
    const dx = coords[b] - coords[a], dy = coords[b + 1] - coords[a + 1];
    const ex = coords[c] - coords[b], ey = coords[c + 1] - coords[b + 1];
    const turn = Math.sign(dx * ey - dy * ex);
    if (!turn || (winding && turn !== winding)) return false;
    winding = turn;
  }
  return true;
}

// Stencil accumulation and clearing commute only for disjoint coverage.
// Use the uploaded Float32 bounds and preserve the original polygon order.
function batchPolygons(polygons) {
  for (let start = 0; start < polygons.length;) {
    const first = polygons[start];
    let end = start + 1, fanCount = first.fanCount;
    let {minX, minY, maxX, maxY} = first;
    for (; end < polygons.length && end - start < MAX_POLYGON_BATCH; end++) {
      const next = polygons[end];
      if (next.layerId !== first.layerId || next.rgba !== first.rgba || next.flags !== first.flags ||
          next.direct !== first.direct || next.fanStart !== first.fanStart + fanCount ||
          next.quadStart !== first.quadStart + (end - start) * 6) break;
      let disjoint = true;
      for (let i = start; !first.direct && i < end; i++) {
        const prior = polygons[i];
        if (!(Math.fround(next.minX) > Math.fround(prior.maxX) ||
              Math.fround(next.maxX) < Math.fround(prior.minX) ||
              Math.fround(next.minY) > Math.fround(prior.maxY) ||
              Math.fround(next.maxY) < Math.fround(prior.minY))) {
          disjoint = false;
          break;
        }
      }
      if (!disjoint) break;
      fanCount += next.fanCount;
      minX = Math.min(minX, next.minX); minY = Math.min(minY, next.minY);
      maxX = Math.max(maxX, next.maxX); maxY = Math.max(maxY, next.maxY);
    }
    if (end > start + 1) {
      first.batch = {end, fanCount, quadCount: (end - start) * 6, minX, minY, maxX, maxY};
    }
    start = end;
  }
}

const colorCache = new Map();
function parseRGBA(str, alphaMul = 1) {
  const key = str + '|' + alphaMul;
  const hit = colorCache.get(key);
  if (hit) return hit;
  let r = 129, g = 155, b = 170, a = 1;
  const s = String(str || '').trim();
  if (s.startsWith('#')) {
    if (s.length === 4 || s.length === 5) {
      r = parseInt(s[1] + s[1], 16);
      g = parseInt(s[2] + s[2], 16);
      b = parseInt(s[3] + s[3], 16);
      if (s.length === 5) a = parseInt(s[4] + s[4], 16) / 255;
    } else if (s.length === 7 || s.length === 9) {
      r = parseInt(s.slice(1, 3), 16);
      g = parseInt(s.slice(3, 5), 16);
      b = parseInt(s.slice(5, 7), 16);
      if (s.length === 9) a = parseInt(s.slice(7, 9), 16) / 255;
    }
  } else if (s.startsWith('rgb')) {
    const m = s.match(/[-+]?(?:\d+\.?\d*|\.\d+)/g);
    if (m && m.length >= 3) {
      r = Number(m[0]); g = Number(m[1]); b = Number(m[2]);
      if (m.length >= 4) a = Number(m[3]);
    }
  }
  const out = [
    Math.max(0, Math.min(255, Math.round(r))),
    Math.max(0, Math.min(255, Math.round(g))),
    Math.max(0, Math.min(255, Math.round(b))),
    Math.max(0, Math.min(255, Math.round(a * alphaMul * 255))),
  ];
  if (colorCache.size >= 4096) colorCache.clear();
  colorCache.set(key, out);
  return out;
}

const COMMON_GLSL = `
uniform vec4 u_cam;
uniform vec2 u_rot;
uniform vec2 u_view;
uniform vec4 u_layerAlpha[32];
uniform uint u_catMask;
uniform uint u_sideMask;
uniform uint u_zoneMask;
uniform int u_pass;
uniform int u_highlightState;
uniform float u_dimAlpha;
uniform vec3 u_baseGray;
uniform vec4 u_accentColor;
uniform vec4 u_holeColor;
uniform highp sampler2D u_selTex;

vec4 screenToClip(vec2 w) {
  vec2 d = (w - u_cam.xy) * u_cam.z;
  d.x *= u_cam.w;
  vec2 r = vec2(d.x * u_rot.x - d.y * u_rot.y, d.x * u_rot.y + d.y * u_rot.x);
  vec2 s = u_view * 0.5 + r;
  vec2 ndc = (s / u_view) * 2.0 - 1.0;
  return vec4(ndc.x, -ndc.y, 0.0, 1.0);
}

bool resolveStyle(uvec4 meta, vec4 baseColor, out vec4 outColor, out bool matched) {
  uint layerId = min(meta.x, 127u);
  uint flags = meta.y;
  uint catIdx = flags & 15u;
  uint sideBits = (flags >> 4u) & 3u;
  bool isEdge = (flags & 64u) != 0u;
  bool isHole = (flags & 128u) != 0u;
  bool isZone = (flags & 256u) != 0u;
  bool isZoneOutline = (flags & 512u) != 0u;
  bool isFrame = (flags & 1024u) != 0u;

  if (isFrame) {
    if ((u_zoneMask & 4u) == 0u || u_pass != 0) return false;
    outColor = baseColor;
    matched = false;
    return true;
  }
  if (catIdx < 15u && (u_catMask & (1u << catIdx)) == 0u) return false;
  if (sideBits != 0u && (u_sideMask & sideBits) == 0u) return false;
  if (isZone && (u_zoneMask & 1u) == 0u) return false;
  if (isZoneOutline && (u_zoneMask & 2u) == 0u) return false;

  float lAlpha = u_layerAlpha[layerId >> 2u][layerId & 3u];
  if (lAlpha <= 0.0) return false;

  if (u_pass == 2) {
    if (!isHole) return false;
    outColor = u_holeColor;
    matched = false;
    return true;
  }
  if (isHole) return false;

  uint primIdx = uint(meta.z) | (uint(meta.w) << 16u);
  float sel = texelFetch(u_selTex, ivec2(int(primIdx & 1023u), int(primIdx >> 10u)), 0).r;
  matched = sel > 0.25;

  if (u_pass == 1) {
    if (!matched) return false;
    vec3 rgb = sel > 0.75 ? u_accentColor.rgb : baseColor.rgb;
    outColor = vec4(rgb, 1.0);
    return true;
  }

  if (matched) {
    if (u_highlightState >= 1) return false;
    vec3 rgb = sel > 0.75 ? u_accentColor.rgb : baseColor.rgb;
    outColor = vec4(rgb, 1.0);
    return true;
  }

  if (u_highlightState == 3 && !isEdge) return false;
  if (u_highlightState == 2) {
    vec3 ctxRgb = isEdge ? baseColor.rgb : mix(u_baseGray, baseColor.rgb, 0.08);
    float a = isEdge ? min(1.0, lAlpha) : min(u_dimAlpha, lAlpha) * baseColor.a;
    outColor = vec4(ctxRgb, a);
    return true;
  }
  outColor = vec4(baseColor.rgb, baseColor.a * lAlpha);
  return true;
}
`;

const SEG_VERT = `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec2 a_quad;
layout(location = 1) in vec4 a_seg;
layout(location = 2) in float a_halfW;
layout(location = 3) in vec4 a_color;
layout(location = 4) in uvec4 a_meta;
${COMMON_GLSL}
out vec4 v_seg;
out vec4 v_color;
out float v_aa;
void main() {
  vec4 col;
  bool matched;
  if (!resolveStyle(a_meta, a_color, col, matched)) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  float extraPx = (u_pass == 1 && matched) ? 0.75 / u_cam.z : 0.0;
  float hw = max(a_halfW, 0.325 / u_cam.z) + extraPx;
  float aa = 0.8 / u_cam.z;
  float pad = hw + aa;
  vec2 d = a_seg.zw - a_seg.xy;
  float len = length(d);
  vec2 dir = len > 1e-6 ? d / len : vec2(1.0, 0.0);
  vec2 nrm = vec2(-dir.y, dir.x);
  float lx = a_quad.x < 0.0 ? -pad : len + pad;
  float ly = a_quad.y * pad;
  vec2 worldPos = a_seg.xy + dir * lx + nrm * ly;
  gl_Position = screenToClip(worldPos);
  v_seg = vec4(lx, ly, len, hw);
  v_color = col;
  v_aa = aa;
}`;

const SEG_FRAG = `#version 300 es
precision highp float;
in vec4 v_seg;
in vec4 v_color;
in float v_aa;
out vec4 fragColor;
void main() {
  float cx = clamp(v_seg.x, 0.0, v_seg.z);
  float dist = length(vec2(v_seg.x - cx, v_seg.y)) - v_seg.w;
  float cov = 1.0 - smoothstep(-v_aa, v_aa, dist);
  if (cov <= 0.004) discard;
  fragColor = vec4(v_color.rgb, v_color.a * cov);
}`;

const SHAPE_VERT = `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec2 a_quad;
layout(location = 1) in vec4 a_box;
layout(location = 2) in vec3 a_shape;
layout(location = 3) in vec4 a_color;
layout(location = 4) in uvec4 a_meta;
${COMMON_GLSL}
out vec2 v_local;
out vec2 v_half;
out vec3 v_params;
out vec4 v_color;
void main() {
  float maxPx = max(a_box.z, a_box.w) * u_cam.z;
  bool isHole = (a_meta.y & 128u) != 0u;
  if (u_pass != 1 && maxPx < (isHole ? 0.42 : 0.28)) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec4 col;
  bool matched;
  if (!resolveStyle(a_meta, a_color, col, matched)) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  float strokeHalf = a_shape.z >= 0.0 ? max(a_shape.z, 0.325 / u_cam.z) + (u_pass == 1 ? 0.75 / u_cam.z : 0.0) : -1.0;
  float aa = 0.8 / u_cam.z;
  float inflate = (strokeHalf > 0.0 ? strokeHalf : 0.0) + aa;
  vec2 ext = a_box.zw + vec2(inflate);
  vec2 local = a_quad * ext;
  float ca = cos(a_shape.y), sa = sin(a_shape.y);
  vec2 worldPos = a_box.xy + vec2(local.x * ca - local.y * sa, local.x * sa + local.y * ca);
  gl_Position = screenToClip(worldPos);
  v_local = local;
  v_half = a_box.zw;
  v_params = vec3(min(a_shape.x, min(a_box.z, a_box.w)), strokeHalf, aa);
  v_color = col;
}`;

const SHAPE_FRAG = `#version 300 es
precision highp float;
in vec2 v_local;
in vec2 v_half;
in vec3 v_params;
in vec4 v_color;
out vec4 fragColor;
void main() {
  vec2 q = abs(v_local) - (v_half - v_params.x);
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - v_params.x;
  if (v_params.y >= 0.0) dist = abs(dist) - v_params.y;
  float cov = 1.0 - smoothstep(-v_params.z, v_params.z, dist);
  if (cov <= 0.004) discard;
  fragColor = vec4(v_color.rgb, v_color.a * cov);
}`;

const POLY_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_pos;
uniform vec4 u_cam;
uniform vec2 u_rot;
uniform vec2 u_view;
void main() {
  vec2 d = (a_pos - u_cam.xy) * u_cam.z;
  d.x *= u_cam.w;
  vec2 r = vec2(d.x * u_rot.x - d.y * u_rot.y, d.x * u_rot.y + d.y * u_rot.x);
  vec2 s = u_view * 0.5 + r;
  vec2 ndc = (s / u_view) * 2.0 - 1.0;
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
}`;

const POLY_FRAG = `#version 300 es
precision highp float;
uniform vec4 u_polyColor;
out vec4 fragColor;
void main() {
  fragColor = u_polyColor;
}`;

function compileProgram(gl, vsSrc, fsSrc) {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vs, vsSrc);
  gl.compileShader(vs);
  if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(vs);
    gl.deleteShader(vs);
    throw new Error('WebGL2 VS compile failed: ' + info);
  }
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fs, fsSrc);
  gl.compileShader(fs);
  if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(fs);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error('WebGL2 FS compile failed: ' + info);
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error('WebGL2 link failed: ' + info);
  }
  return prog;
}

function getUniforms(gl, prog, names) {
  const out = {};
  for (const name of names) out[name] = gl.getUniformLocation(prog, name);
  return out;
}

const INST_UNIFORMS = [
  'u_cam', 'u_rot', 'u_view', 'u_layerAlpha', 'u_catMask', 'u_sideMask',
  'u_zoneMask', 'u_pass', 'u_highlightState', 'u_dimAlpha', 'u_baseGray',
  'u_accentColor', 'u_holeColor', 'u_selTex',
];

export class WebGL2Scene {
  constructor(host, onLost) {
    this.host = host;
    this.onLost = onLost;
    this.failed = false;
    this.canvas = host.ownerDocument.createElement('canvas');
    this.canvas.className = 'owned-webgl2';
    this.canvas.setAttribute('aria-hidden', 'true');
    Object.assign(this.canvas.style, {
      position: 'absolute', inset: '0', pointerEvents: 'none', zIndex: '0', display: 'none',
    });
    const gl = this.canvas.getContext('webgl2', {
      alpha: false, antialias: false, depth: false, stencil: true,
      preserveDrawingBuffer: false, powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL2 is unavailable.');
    // Instanced batches and stencil passes are expensive on software-only WebGL.
    // Keep the normal WebGL path when the browser hides renderer details.
    const debug = gl.getExtension?.('WEBGL_debug_renderer_info');
    const renderer = debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
    if (typeof renderer === 'string' && /swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render driver/i.test(renderer)) {
      gl.getExtension?.('WEBGL_lose_context')?.loseContext?.();
      throw new Error('Canvas2D is preferred for software WebGL2.');
    }
    this.gl = gl;
    try {
      this.segProg = compileProgram(gl, SEG_VERT, SEG_FRAG);
      this.shapeProg = compileProgram(gl, SHAPE_VERT, SHAPE_FRAG);
      this.polyProg = compileProgram(gl, POLY_VERT, POLY_FRAG);
      this.segU = getUniforms(gl, this.segProg, INST_UNIFORMS);
      this.shapeU = getUniforms(gl, this.shapeProg, INST_UNIFORMS);
      this.polyU = getUniforms(gl, this.polyProg, ['u_cam', 'u_rot', 'u_view', 'u_polyColor']);

      this.quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      this.segBuf = gl.createBuffer();
      this.shapeBuf = gl.createBuffer();
      this.drillBuf = gl.createBuffer();
      this.paperBuf = gl.createBuffer();
      this.polyBuf = gl.createBuffer();

      this.segVAO = this._createSegVAO(this.segBuf);
      this.shapeVAO = this._createShapeVAO(this.shapeBuf);
      this.drillVAO = this._createShapeVAO(this.drillBuf);
      this.paperVAO = this._createShapeVAO(this.paperBuf);

      this.polyVAO = gl.createVertexArray();
      gl.bindVertexArray(this.polyVAO);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.polyBuf);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
      gl.bindVertexArray(null);

      this.selTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.selTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      this.layerAlphaVec = new Float32Array(128);
      this.compiledKey = null;
      this.selBytes = null;
      this.selRows = 0;
      this.activeSelIndices = [];
      this.lastSelSig = '';
      this.primIndex = new WeakMap();

      this.lostHandler = e => {
        e.preventDefault();
        this.failed = true;
        this.hide();
        this.onLost?.();
      };
      this.canvas.addEventListener('webglcontextlost', this.lostHandler);
      if (host.firstChild) host.insertBefore(this.canvas, host.firstChild);
      else host.append(this.canvas);
    } catch (err) {
      this.dispose();
      throw err;
    }
  }

  releasePreview() {
    const preview = this.preview;
    if (!preview) return;
    this.gl.deleteFramebuffer(preview.framebuffer);
    this.gl.deleteRenderbuffer(preview.color);
    this.preview = null;
  }

  savePreview(camera, w, h) {
    const gl = this.gl;
    if (!this.preview || this.preview.w !== w || this.preview.h !== h) {
      this.releasePreview();
      const framebuffer = gl.createFramebuffer(), color = gl.createRenderbuffer();
      this.preview = { framebuffer, color, w, h };
      gl.bindRenderbuffer(gl.RENDERBUFFER, color);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, framebuffer);
      gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
      const complete = gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindRenderbuffer(gl.RENDERBUFFER, null);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      if (!complete) {
        this.releasePreview();
        this.previewFailed = true;
        return;
      }
    }
    const preview = this.preview;
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, preview.framebuffer);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    preview.camera = { x: camera.center.x, y: camera.center.y, zoom: camera.zoom };
  }

  drawPreview(camera, w, h, background) {
    const preview = this.preview, saved = preview?.camera;
    if (!saved || preview.w !== w || preview.h !== h) return false;
    const scale = camera.zoom / saved.zoom;
    if (scale < .88 || scale > 2.05) return false;
    const center = camera.world_to_screen(saved);
    const x = w * (center.x / camera.width - scale / 2);
    const y = h * (1 - center.y / camera.height - scale / 2);
    const right = x + w * scale, top = y + h * scale;
    // Refresh geometry when uncovered edges grow beyond a narrow margin.
    if (x > w * .12 || right < w * .88 || y > h * .12 || top < h * .88) return false;
    const gl = this.gl;
    const [r,g,b] = parseRGBA(background);
    gl.clearColor(r / 255, g / 255, b / 255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, preview.framebuffer);
    gl.blitFramebuffer(0, 0, w, h, Math.round(x), Math.round(y), Math.round(right), Math.round(top), gl.COLOR_BUFFER_BIT, gl.LINEAR);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    return true;
  }

  _createSegVAO(instBuf) {
    const gl = this.gl, vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 16);
    gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 32, 20);
    gl.vertexAttribDivisor(3, 1);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_SHORT, 32, 24);
    gl.vertexAttribDivisor(4, 1);
    gl.bindVertexArray(null);
    return vao;
  }

  _createShapeVAO(instBuf) {
    const gl = this.gl, vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 40, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 40, 16);
    gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 40, 28);
    gl.vertexAttribDivisor(3, 1);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_SHORT, 40, 32);
    gl.vertexAttribDivisor(4, 1);
    gl.bindVertexArray(null);
    return vao;
  }

  compile(viewport, helpers) {
    const primitives = viewport.primitives || [];
    const netColorRef = viewport.netClassColors || null;
    const key = {
      primitives,
      length: primitives.length,
      dark: Boolean(viewport.dark),
      pcb: Boolean(viewport.pcb),
      pinOne: Boolean(viewport.showPinOneMarkers),
      netColorRef,
    };
    if (
      this.compiledKey &&
      this.compiledKey.primitives === key.primitives &&
      this.compiledKey.length === key.length &&
      this.compiledKey.dark === key.dark &&
      this.compiledKey.pcb === key.pcb &&
      this.compiledKey.pinOne === key.pinOne &&
      this.compiledKey.netColorRef === key.netColorRef
    ) {
      return;
    }
    this.compiledKey = key;

    const layerMap = new Map();
    const getLayerId = layer => {
      const k = layer || '';
      let id = layerMap.get(k);
      if (id === undefined) {
        id = Math.min(127, layerMap.size);
        layerMap.set(k, id);
      }
      return id;
    };
    this.layerMap = layerMap;

    const upload = (buffer, chunks, tail, byteLength) => {
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      if (!chunks.length) {
        gl.bufferData(gl.ARRAY_BUFFER, tail, gl.STATIC_DRAW);
        return;
      }
      gl.bufferData(gl.ARRAY_BUFFER, byteLength, gl.STATIC_DRAW);
      let offset = 0;
      for (const chunk of chunks) {
        gl.bufferSubData(gl.ARRAY_BUFFER, offset, chunk);
        offset += chunk.byteLength;
      }
      if (tail.byteLength) gl.bufferSubData(gl.ARRAY_BUFFER, offset, tail);
    };
    const segChunks = [];
    let segCap = Math.min(Math.max(256, primitives.length), 65536), segCount = 0;
    let segAB = new ArrayBuffer(segCap * 32), segF32 = new Float32Array(segAB), segU8 = new Uint8Array(segAB), segU16 = new Uint16Array(segAB), segLocal = 0;
    const pushSeg = (x0, y0, x1, y1, hw, rgba, layerId, flags, primIdx) => {
      if (segLocal === segCap) {
        segChunks.push(new Uint8Array(segAB));
        segCap = Math.min(segCap * 2, 131072);
        segAB = new ArrayBuffer(segCap * 32);
        segF32 = new Float32Array(segAB); segU8 = new Uint8Array(segAB); segU16 = new Uint16Array(segAB);
        segLocal = 0;
      }
      const f = segLocal * 8, b = segLocal * 32, u = segLocal * 16;
      segF32[f] = x0; segF32[f + 1] = y0; segF32[f + 2] = x1; segF32[f + 3] = y1; segF32[f + 4] = hw;
      segU8[b + 20] = rgba[0]; segU8[b + 21] = rgba[1]; segU8[b + 22] = rgba[2]; segU8[b + 23] = rgba[3];
      segU16[u + 12] = layerId; segU16[u + 13] = flags; segU16[u + 14] = primIdx & 0xffff; segU16[u + 15] = (primIdx >>> 16) & 0xffff;
      segLocal++; segCount++;
    };

    const makeShapeAccumulator = initCap => {
      const chunks = [];
      let cap = initCap, count = 0, local = 0;
      let ab = new ArrayBuffer(cap * 40), f32 = new Float32Array(ab), u8 = new Uint8Array(ab), u16 = new Uint16Array(ab);
      return {
        push(cx, cy, hw, hh, cr, ang, sw, rgba, layerId, flags, primIdx) {
          if (local === cap) {
            chunks.push(new Uint8Array(ab));
            cap = Math.min(cap * 2, 131072);
            ab = new ArrayBuffer(cap * 40);
            f32 = new Float32Array(ab); u8 = new Uint8Array(ab); u16 = new Uint16Array(ab);
            local = 0;
          }
          const f = local * 10, b = local * 40, u = local * 20;
          f32[f] = cx; f32[f + 1] = cy; f32[f + 2] = hw; f32[f + 3] = hh;
          f32[f + 4] = cr; f32[f + 5] = ang; f32[f + 6] = sw;
          u8[b + 28] = rgba[0]; u8[b + 29] = rgba[1]; u8[b + 30] = rgba[2]; u8[b + 31] = rgba[3];
          u16[u + 16] = layerId; u16[u + 17] = flags; u16[u + 18] = primIdx & 0xffff; u16[u + 19] = (primIdx >>> 16) & 0xffff;
          local++; count++;
        },
        uploadTo(buffer) {
          upload(buffer, chunks, new Uint8Array(ab, 0, local * 40), count * 40);
          return count;
        },
      };
    };

    const shapesAcc = makeShapeAccumulator(Math.min(Math.max(256, primitives.length >>> 1), 65536));
    const drillsAcc = makeShapeAccumulator(1024);

    const bgPolys = [], fgPolys = [], drillPolys = [];
    const polyInputs = [];
    let polyFanVertices = 0;
    const addPolyCoords = (coords, nPts, rgba, layerId, flags, primIdx, bucket, direct = false) => {
      if (nPts < 3) return;
      const fanVerts = (nPts - 2) * 3;
      let minX = coords[0], minY = coords[1], maxX = minX, maxY = minY;
      for (let i = 2; i < nPts * 2; i += 2) {
        const x = coords[i], y = coords[i + 1];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
      const fanStart = polyFanVertices;
      polyFanVertices += fanVerts;
      const polygon = {
        fanStart, fanCount: fanVerts, quadStart: 0,
        minX, minY, maxX, maxY, rgba, layerId, flags, primIdx, direct,
      };
      polyInputs.push({coords, nPts, polygon});
      bucket.push(polygon);
    };
    const addPolyPoints = (pts, rgba, layerId, flags, primIdx, bucket, pad = false) => {
      const n = pts.length;
      if (n < 3) return;
      const coords = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { coords[i * 2] = pts[i].x; coords[i * 2 + 1] = pts[i].y; }
      addPolyCoords(coords, n, rgba, layerId, flags, primIdx, bucket, pad && n === 4 && convexPadQuad(coords));
    };

    const overlays = [];
    const primIndex = new WeakMap();
    const layerColors = helpers.layerColors;
    const pinOneHex = helpers.pinOneColor || '#c477ff';
    const schemColor = helpers.schematicColor;
    const objectCat = helpers.objectCategory;
    const getPts = p => (viewport.primitivePoints ? viewport.primitivePoints(p) : helpers.points(p));

    for (let i = 0; i < primitives.length; i++) {
      const p = primitives[i];
      if (!p || p.hidden || p.kind === 'footprint-hit') continue;
      primIndex.set(p, i);

      if (
        p.type === 'text' || p.type === 'image' || p.lineStyle ||
        p.kind === 'pin-number' ||
        (p.fill && ['hatch', 'reverse_hatch', 'cross_hatch'].includes(p.fill)) ||
        (p.type === 'bezier' && p.fill)
      ) {
        overlays.push(p);
        continue;
      }

      const layer = p.layer || '';
      const layerId = getLayerId(layer);
      const cat = p.frame ? null : objectCat(p);
      const catIdx = cat && CAT_IDS[cat] !== undefined ? CAT_IDS[cat] : 15;
      let flags = catIdx;
      if (layer.startsWith('F.')) flags |= 16;
      else if (layer.startsWith('B.')) flags |= 32;
      if (layer === 'Edge.Cuts') flags |= 64;
      if (p.hole) flags |= 128;
      if (p.kind === 'zone') flags |= 256;
      else if (p.kind === 'zone-outline') flags |= 512;
      if (p.frame) flags |= 1024;

      const pinOne = viewport.pcb && viewport.showPinOneMarkers && p.pinOne && !p.hole ? pinOneHex : null;
      const netCol = netColorRef?.get(p) || null;
      let strokeStr;
      if (p.hole) strokeStr = '#000000';
      else if (p.kind === 'via') strokeStr = '#c5aa6c';
      else if (pinOne || netCol) strokeStr = pinOne || netCol;
      else if (p.sourceColor) strokeStr = p.sourceColor;
      else if (viewport.pcb) strokeStr = layerColors?.reviewColorFor?.(layer, viewport.dark) || p.color || '#819baa';
      else strokeStr = schemColor ? schemColor(p.color || '#819baa', viewport.dark) : (p.color || '#819baa');

      const op = Number.isFinite(p.opacity) ? p.opacity : 1;
      const strokeRGBA = parseRGBA(strokeStr, op);
      const fillStr = !pinOne && !netCol && p.fill === 'color' && p.fillColor ? p.fillColor
        : !pinOne && !netCol && p.fill === 'background' ? (viewport.dark ? '#32322a' : '#ffffc2')
        : strokeStr;
      const fillRGBA = fillStr === strokeStr ? strokeRGBA : parseRGBA(fillStr, op);

      if (p.hole) {
        if ((p.type === 'circle' || (p.type === 'pad' && p.r)) && p.r > 0) {
          drillsAcc.push(p.x, p.y, p.r, p.r, p.r, 0, -1, strokeRGBA, layerId, flags, i);
        } else {
          const pts = getPts(p);
          if (pts.length >= 3) addPolyPoints(pts, strokeRGBA, layerId, flags, i, drillPolys);
        }
        continue;
      }

      if ((p.type === 'circle' || (p.type === 'pad' && p.r)) && p.r > 0) {
        if (p.fill) {
          const extra = p.stroke !== false && p.width ? p.width * 0.5 : 0;
          const rad = p.r + extra;
          shapesAcc.push(p.x, p.y, rad, rad, rad, 0, -1, fillRGBA, layerId, flags, i);
          if (fillRGBA !== strokeRGBA && p.stroke !== false) {
            shapesAcc.push(p.x, p.y, p.r, p.r, p.r, 0, (p.width || 0.15) * 0.5, strokeRGBA, layerId, flags, i);
          }
        } else if (p.stroke !== false) {
          shapesAcc.push(p.x, p.y, p.r, p.r, p.r, 0, (p.width || 0.15) * 0.5, strokeRGBA, layerId, flags, i);
        }
        continue;
      }

      if (
        p.type === 'pad' && p.padCenter && p.padWidth > 0 && p.padHeight > 0 &&
        (p.padShape === 'rect' || p.padShape === 'roundrect' || p.padShape === 'oval')
      ) {
        const hw = p.padWidth * 0.5, hh = p.padHeight * 0.5;
        let cr = 0;
        if (p.padShape === 'oval') cr = Math.min(hw, hh);
        else if (p.padShape === 'roundrect') {
          if (Array.isArray(p.points) && p.points.length >= 4) {
            const dx = p.points[0].x - p.padCenter.x, dy = p.points[0].y - p.padCenter.y;
            cr = Math.max(0, Math.min(hw, hh, hw - Math.sqrt(Math.max(0, dx * dx + dy * dy - hh * hh))));
          } else cr = Math.min(hw, hh) * 0.5;
        }
        const ang = (p.padAngle || 0) * Math.PI / 180;
        shapesAcc.push(p.padCenter.x, p.padCenter.y, hw, hh, cr, ang, -1, fillRGBA, layerId, flags, i);
        continue;
      }

      if (p.zoneCoordinates && p.zoneCoordinates.length >= 6) {
        addPolyCoords(p.zoneCoordinates, p.zoneCoordinates.length >>> 1, fillRGBA, layerId, flags, i, bgPolys);
        continue;
      }

      const pts = getPts(p);
      if (p.fill && pts.length >= 3) {
        addPolyPoints(pts, fillRGBA, layerId, flags, i, (p.kind === 'zone' || !viewport.pcb) ? bgPolys : fgPolys, p.kind === 'pad');
      }
      if (p.stroke !== false && pts.length >= 2) {
        const hw = (p.width || 0.15) * 0.5;
        for (let k = 1; k < pts.length; k++) {
          pushSeg(pts[k - 1].x, pts[k - 1].y, pts[k].x, pts[k].y, hw, strokeRGBA, layerId, flags, i);
        }
        if ((p.type === 'polygon' || p.type === 'pad') && pts.length > 2) {
          const last = pts[pts.length - 1];
          if (last.x !== pts[0].x || last.y !== pts[0].y) {
            pushSeg(last.x, last.y, pts[0].x, pts[0].y, hw, strokeRGBA, layerId, flags, i);
          }
        }
      }
    }

    const gl = this.gl;
    upload(this.segBuf, segChunks, new Uint8Array(segAB, 0, segLocal * 32), segCount * 32);
    this.segCount = segCount;
    this.shapeCount = shapesAcc.uploadTo(this.shapeBuf);
    this.drillCount = drillsAcc.uploadTo(this.drillBuf);

    if (polyFanVertices > 0) {
      const polyVertTotal = polyFanVertices + polyInputs.length * 6;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.polyBuf);
      gl.bufferData(gl.ARRAY_BUFFER, polyVertTotal * 8, gl.STATIC_DRAW);
      // Keep both streams in draw order so disjoint runs can share a stencil pass.
      const staging = new Float32Array(Math.min(polyVertTotal * 2, 32766));
      let offset = 0, used = 0;
      const flush = () => {
        if (!used) return;
        gl.bufferSubData(gl.ARRAY_BUFFER, offset, staging, 0, used);
        offset += used * 4;
        used = 0;
      };
      const triangle = (ax, ay, bx, by, cx, cy) => {
        if (used + 6 > staging.length) flush();
        staging[used++] = ax; staging[used++] = ay;
        staging[used++] = bx; staging[used++] = by;
        staging[used++] = cx; staging[used++] = cy;
      };
      for (const {coords, nPts} of polyInputs) {
        const x = coords[0], y = coords[1];
        for (let i = 2; i < (nPts - 1) * 2; i += 2) {
          triangle(x, y, coords[i], coords[i + 1], coords[i + 2], coords[i + 3]);
        }
      }
      let quadStart = polyFanVertices;
      for (const {polygon} of polyInputs) {
        const {minX,minY,maxX,maxY} = polygon;
        polygon.quadStart = quadStart;
        quadStart += 6;
        triangle(minX, minY, maxX, minY, maxX, maxY);
        triangle(minX, minY, maxX, maxY, minX, maxY);
      }
      flush();
      batchPolygons(bgPolys);
      batchPolygons(fgPolys);
      batchPolygons(drillPolys);
    }
    this.bgPolys = bgPolys;
    this.fgPolys = fgPolys;
    this.drillPolys = drillPolys;
    this.overlays = overlays;
    this.primIndex = primIndex;

    const rows = Math.max(1, Math.ceil(Math.max(1, primitives.length) / 1024));
    this.selRows = rows;
    this.selBytes = new Uint8Array(1024 * rows);
    this.activeSelIndices = [];
    this.lastSelSig = '';
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.selTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1024, rows, 0, gl.RED, gl.UNSIGNED_BYTE, this.selBytes);
  }

  syncSelection(viewport) {
    if (!this.selBytes) return { hasSelected: false, highlightState: 0 };
    const picked = viewport.selected?.kind === 'footprint-hit'
      ? (viewport.ownedGeometry?.get(viewport.selected.ownerUuid || viewport.selected.uuid) || [])
      : viewport.selected ? [viewport.selected] : [];
    const hasNetH = Boolean(viewport.netHighlight);
    const selColor = viewport.selectionColor || 'accent';
    const useOwnColor = selColor === 'source' || (selColor === 'layer' && viewport.pcb);
    const defaultByte = useOwnColor ? 128 : 255;

    for (let i = 0; i < this.activeSelIndices.length; i++) {
      this.selBytes[this.activeSelIndices[i]] = 0;
    }
    let minRow = this.selRows, maxRow = -1;
    for (let i = 0; i < this.activeSelIndices.length; i++) {
      const r = this.activeSelIndices[i] >>> 10;
      if (r < minRow) minRow = r;
      if (r > maxRow) maxRow = r;
    }
    this.activeSelIndices.length = 0;

    const mark = p => {
      if (!p || p.hole || p.frame) return;
      const idx = this.primIndex.get(p);
      if (idx === undefined || this.selBytes[idx] !== 0) return;
      this.selBytes[idx] = p.kind === 'via' ? 128 : defaultByte;
      this.activeSelIndices.push(idx);
      const r = idx >>> 10;
      if (r < minRow) minRow = r;
      if (r > maxRow) maxRow = r;
    };

    if (viewport.netPrimitives?.size) {
      for (const p of viewport.netPrimitives) mark(p);
    }
    if (!hasNetH && picked.length) {
      for (const p of picked) mark(p);
    }

    if (maxRow >= minRow) {
      const gl = this.gl;
      const countRows = maxRow - minRow + 1;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.selTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(
        gl.TEXTURE_2D, 0, 0, minRow, 1024, countRows,
        gl.RED, gl.UNSIGNED_BYTE, this.selBytes, minRow * 1024
      );
    }

    const mode = viewport.highlightMode || (viewport.isolateNet ? 'isolate' : 'dim');
    const highlightState = !hasNetH ? 0 : mode === 'bright' ? 1 : mode === 'isolate' ? 3 : 2;
    return { hasSelected: this.activeSelIndices.length > 0, highlightState };
  }

  render(viewport, helpers, moving = false, dpr = 1) {
    if (this.failed) return false;
    const gl = this.gl;
    if (gl.isContextLost()) { this.failed = true; this.hide(); return false; }

    const c = viewport.viewport.camera;
    const w = Math.max(1, Math.round(c.width * dpr)), h = Math.max(1, Math.round(c.height * dpr));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    const cssW = c.width + 'px', cssH = c.height + 'px';
    if (this.canvas.style.width !== cssW) this.canvas.style.width = cssW;
    if (this.canvas.style.height !== cssH) this.canvas.style.height = cssH;
    if (this.canvas.style.display !== 'block') this.canvas.style.display = 'block';

    // Motion reuses a bounded GPU color surface. Settled frames always use
    // native geometry, including selected copper, drills, fills and holes.
    const cacheable = !this.previewFailed && viewport.pcb && viewport.primitives.length >= 12000
      && !c.flipped && !c.quarterTurns && w * h <= 2000000;
    if (!cacheable || !moving) this.releasePreview();
    else if (this.drawPreview(c, w, h, viewport.background())) return true;

    this.compile(viewport, helpers);
    const { hasSelected, highlightState } = this.syncSelection(viewport);

    const alphaVec = this.layerAlphaVec;
    alphaVec.fill(0);
    const visLayers = viewport.visibleLayers;
    const focusLayer = viewport.focusedLayer;
    const focusIsolate = viewport.layerFocusMode === 'isolate';
    for (const [layer, id] of this.layerMap) {
      if (id >= 128) continue;
      if (!layer) { alphaVec[id] = 1; continue; }
      if (!visLayers.has(layer)) { alphaVec[id] = 0; continue; }
      if (focusLayer && layer !== focusLayer) {
        alphaVec[id] = layer === 'Edge.Cuts' ? 1 : focusIsolate ? 0 : 0.18;
      } else {
        alphaVec[id] = 1;
      }
    }

    let catMask = 0xffff;
    const hiddenTypes = viewport.objectVisibility?.hiddenTypes;
    if (hiddenTypes) {
      for (const [name, bit] of Object.entries(CAT_IDS)) {
        if (hiddenTypes.has?.(name) || (Array.isArray(hiddenTypes) && hiddenTypes.includes(name))) {
          catMask &= ~(1 << bit);
        }
      }
    }
    const side = viewport.objectVisibility?.side || 'all';
    const sideMask = side === 'top' ? 1 : side === 'bottom' ? 2 : 3;
    const zoneMask = (viewport.showFilledCopper !== false ? 1 : 0) |
      (viewport.showZoneOutlines !== false ? 2 : 0) |
      (viewport.paperVisible ? 4 : 0);

    const bgRGBA = parseRGBA(viewport.background(), 1);
    const paperRGBA = parseRGBA(viewport.paperColor(), 1);
    const holeRGBA = viewport.paperVisible ? paperRGBA : bgRGBA;
    const accentHex = viewport.pcb ? '#ffe18b' : viewport.dark ? '#78d5ff' : '#006ca8';
    const accentRGBA = parseRGBA(accentHex, 1);
    const baseGray = viewport.dark ? [135 / 255, 145 / 255, 155 / 255] : [115 / 255, 123 / 255, 131 / 255];
    const dimAlpha = viewport.pcb ? 0.045 : 0.38;

    gl.viewport(0, 0, w, h);
    gl.disable(gl.STENCIL_TEST);
    gl.colorMask(true, true, true, true);
    gl.clearColor(bgRGBA[0] / 255, bgRGBA[1] / 255, bgRGBA[2] / 255, 1);
    gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.selTex);

    const flipSign = c.flipped ? -1 : 1;
    const rotCos = c.rotationCos ?? 1, rotSin = c.rotationSin ?? 0;

    const bindCommon = (prog, u, pass) => {
      gl.useProgram(prog);
      gl.uniform4f(u.u_cam, c.center.x, c.center.y, c.zoom, flipSign);
      gl.uniform2f(u.u_rot, rotCos, rotSin);
      gl.uniform2f(u.u_view, c.width, c.height);
      gl.uniform4fv(u.u_layerAlpha, alphaVec);
      gl.uniform1ui(u.u_catMask, catMask >>> 0);
      gl.uniform1ui(u.u_sideMask, sideMask >>> 0);
      gl.uniform1ui(u.u_zoneMask, zoneMask >>> 0);
      gl.uniform1i(u.u_pass, pass);
      gl.uniform1i(u.u_highlightState, highlightState);
      gl.uniform1f(u.u_dimAlpha, dimAlpha);
      gl.uniform3f(u.u_baseGray, baseGray[0], baseGray[1], baseGray[2]);
      gl.uniform4f(u.u_accentColor, accentRGBA[0] / 255, accentRGBA[1] / 255, accentRGBA[2] / 255, 1);
      gl.uniform4f(u.u_holeColor, holeRGBA[0] / 255, holeRGBA[1] / 255, holeRGBA[2] / 255, 1);
      gl.uniform1i(u.u_selTex, 0);
    };

    if (viewport.paperVisible) {
      const page = viewport.design?.page || { width: 297, height: 210 };
      const pAB = new ArrayBuffer(40), pf = new Float32Array(pAB), pu8 = new Uint8Array(pAB), pu16 = new Uint16Array(pAB);
      pf[0] = page.width * 0.5; pf[1] = page.height * 0.5; pf[2] = page.width * 0.5; pf[3] = page.height * 0.5;
      pf[4] = 0; pf[5] = 0; pf[6] = -1;
      pu8[28] = paperRGBA[0]; pu8[29] = paperRGBA[1]; pu8[30] = paperRGBA[2]; pu8[31] = 255;
      pu16[16] = 0; pu16[17] = 1024; pu16[18] = 0; pu16[19] = 0;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.paperBuf);
      gl.bufferData(gl.ARRAY_BUFFER, pu8, gl.DYNAMIC_DRAW);
      bindCommon(this.shapeProg, this.shapeU, 0);
      gl.bindVertexArray(this.paperVAO);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
    }

    const viewBox = c.bbox;
    const margin = 3 / c.zoom;
    const vx0 = viewBox.x - margin, vy0 = viewBox.y - margin, vx1 = viewBox.x + viewBox.w + margin, vy1 = viewBox.y + viewBox.h + margin;

    const drawPolys = (list, pass) => {
      if (!list.length) return;
      let bound = false, stencil = false;
      for (let i = 0; i < list.length; i++) {
        const poly = list[i];
        const batch = hasSelected ? null : poly.batch;
        const bounds = batch || poly;
        if (batch) i = batch.end - 1;
        if (bounds.maxX < vx0 || bounds.minX > vx1 || bounds.maxY < vy0 || bounds.minY > vy1) continue;
        const flags = poly.flags;
        const catIdx = flags & 15;
        if (catIdx < 15 && (catMask & (1 << catIdx)) === 0) continue;
        const sideBits = (flags >> 4) & 3;
        if (sideBits !== 0 && (sideMask & sideBits) === 0) continue;
        if ((flags & 256) !== 0 && (zoneMask & 1) === 0) continue;
        const lAlpha = alphaVec[poly.layerId];
        if (lAlpha <= 0) continue;

        let cr, cg, cb, ca;
        if (pass === 2) {
          cr = holeRGBA[0] / 255; cg = holeRGBA[1] / 255; cb = holeRGBA[2] / 255; ca = 1;
        } else {
          const selByte = this.selBytes[poly.primIdx];
          const matched = selByte > 64;
          if (pass === 1) {
            if (!matched) continue;
            if (selByte > 192) { cr = accentRGBA[0] / 255; cg = accentRGBA[1] / 255; cb = accentRGBA[2] / 255; }
            else { cr = poly.rgba[0] / 255; cg = poly.rgba[1] / 255; cb = poly.rgba[2] / 255; }
            ca = Math.max(poly.rgba[3] / 255, (flags & 256) ? 0.42 : 1);
          } else {
            if (matched && highlightState >= 1) continue;
            if (matched) {
              if (selByte > 192) { cr = accentRGBA[0] / 255; cg = accentRGBA[1] / 255; cb = accentRGBA[2] / 255; }
              else { cr = poly.rgba[0] / 255; cg = poly.rgba[1] / 255; cb = poly.rgba[2] / 255; }
              ca = Math.max(poly.rgba[3] / 255, 0.42);
            } else {
              const isEdge = (flags & 64) !== 0;
              if (highlightState === 3 && !isEdge) continue;
              if (highlightState === 2 && !isEdge) {
                cr = baseGray[0] * 0.92 + (poly.rgba[0] / 255) * 0.08;
                cg = baseGray[1] * 0.92 + (poly.rgba[1] / 255) * 0.08;
                cb = baseGray[2] * 0.92 + (poly.rgba[2] / 255) * 0.08;
                ca = Math.min(dimAlpha, lAlpha) * (poly.rgba[3] / 255);
              } else {
                cr = poly.rgba[0] / 255; cg = poly.rgba[1] / 255; cb = poly.rgba[2] / 255;
                ca = (poly.rgba[3] / 255) * lAlpha;
              }
            }
          }
        }
        if (ca <= 0.002) continue;
        if (!bound) {
          bound = true;
          gl.useProgram(this.polyProg);
          gl.uniform4f(this.polyU.u_cam, c.center.x, c.center.y, c.zoom, flipSign);
          gl.uniform2f(this.polyU.u_rot, rotCos, rotSin);
          gl.uniform2f(this.polyU.u_view, c.width, c.height);
          gl.bindVertexArray(this.polyVAO);
        }
        if (!hasSelected && poly.direct) {
          if (stencil) {
            gl.disable(gl.STENCIL_TEST);
            stencil = false;
          }
          gl.uniform4f(this.polyU.u_polyColor, cr, cg, cb, ca);
          gl.drawArrays(gl.TRIANGLES, poly.fanStart, batch?.fanCount ?? poly.fanCount);
          continue;
        }
        if (!stencil) {
          gl.enable(gl.STENCIL_TEST);
          stencil = true;
        }
        gl.colorMask(false, false, false, false);
        gl.stencilFunc(gl.ALWAYS, 0, 0xff);
        gl.stencilOpSeparate(gl.FRONT, gl.KEEP, gl.KEEP, gl.INCR_WRAP);
        gl.stencilOpSeparate(gl.BACK, gl.KEEP, gl.KEEP, gl.DECR_WRAP);
        gl.drawArrays(gl.TRIANGLES, poly.fanStart, batch?.fanCount ?? poly.fanCount);

        gl.colorMask(true, true, true, true);
        gl.stencilFunc(gl.NOTEQUAL, 0, 0xff);
        gl.stencilOp(gl.ZERO, gl.ZERO, gl.ZERO);
        gl.uniform4f(this.polyU.u_polyColor, cr, cg, cb, ca);
        gl.drawArrays(gl.TRIANGLES, poly.quadStart, batch?.quadCount ?? 6);
      }
      if (stencil) gl.disable(gl.STENCIL_TEST);
    };

    drawPolys(this.bgPolys, 0);
    if (this.segCount > 0) {
      bindCommon(this.segProg, this.segU, 0);
      gl.bindVertexArray(this.segVAO);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.segCount);
    }
    if (this.shapeCount > 0) {
      bindCommon(this.shapeProg, this.shapeU, 0);
      gl.bindVertexArray(this.shapeVAO);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.shapeCount);
    }
    drawPolys(this.fgPolys, 0);

    if (hasSelected && highlightState >= 1) {
      drawPolys(this.bgPolys, 1);
      if (this.segCount > 0) {
        bindCommon(this.segProg, this.segU, 1);
        gl.bindVertexArray(this.segVAO);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.segCount);
      }
      if (this.shapeCount > 0) {
        bindCommon(this.shapeProg, this.shapeU, 1);
        gl.bindVertexArray(this.shapeVAO);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.shapeCount);
      }
      drawPolys(this.fgPolys, 1);
    }

    if (this.drillCount > 0) {
      bindCommon(this.shapeProg, this.shapeU, 2);
      gl.bindVertexArray(this.drillVAO);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.drillCount);
    }
    drawPolys(this.drillPolys, 2);

    gl.bindVertexArray(null);
    if (cacheable && moving) this.savePreview(c, w, h);
    return true;
  }

  hide() {
    if (this.preview) this.preview.camera = null;
    if (this.canvas && this.canvas.style.display !== 'none') this.canvas.style.display = 'none';
  }

  dispose() {
    this.hide();
    if (this.lostHandler && this.canvas) this.canvas.removeEventListener('webglcontextlost', this.lostHandler);
    const gl = this.gl;
    if (gl) {
      this.releasePreview();
      for (const b of [this.quadBuf, this.segBuf, this.shapeBuf, this.drillBuf, this.paperBuf, this.polyBuf]) {
        if (b) gl.deleteBuffer(b);
      }
      for (const v of [this.segVAO, this.shapeVAO, this.drillVAO, this.paperVAO, this.polyVAO]) {
        if (v) gl.deleteVertexArray(v);
      }
      if (this.selTex) gl.deleteTexture(this.selTex);
      for (const p of [this.segProg, this.shapeProg, this.polyProg]) {
        if (p) gl.deleteProgram(p);
      }
    }
    this.canvas?.remove();
    this.gl = null;
  }
}

export const KiCadWebGL2 = Object.freeze({ WebGL2Scene, parseRGBA });
if (typeof globalThis === 'object') globalThis.KiCadWebGL2 = KiCadWebGL2;
