/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
import {safeRelativePath} from './source-types.mjs';

const MAX_INPUT = 4 * 1024 * 1024;
const MAX_COMMENTS = 256;
export const severities = ['info', 'minor', 'major', 'critical'];
export const states = ['open', 'resolved', 'skipped', 'wont-fix'];
const sha256 = /^[a-f0-9]{64}$/;
const nativePath = value => safeRelativePath(value) && /\.kicad_(sch|pcb)$/i.test(value);
const string = (value, limit) => typeof value === 'string' && value.length > 0 &&
  value.length <= limit && !/[\x00-\x1f\x7f]/.test(value) ? value : undefined;
const finitePosition = value => value && [value.x, value.y].every(n => Number.isFinite(n) && Math.abs(n) <= 1e6);

function normalizeAnchor(value, sources, scope) {
  if (!value || typeof value !== 'object') return null;
  const path = value.path ?? value.file;
  if (!nativePath(path)) return null;
  const nativeView = /\.kicad_sch$/i.test(path) ? 'schematic' : 'pcb';
  const view = value.view === 'layout' ? 'pcb' : value.view ?? nativeView;
  if (view !== nativeView && !(nativeView === 'pcb' && view === '3d')) return null;
  const digest = value.sha256 ?? sources.get(path);
  if (digest !== undefined && (typeof digest !== 'string' || !sha256.test(digest))) return null;
  if (sources.has(path) && digest !== sources.get(path)) return null;
  const revision = string(value.revision ?? value.ref ?? scope?.ref, 200);
  const repository = string(value.repository ?? scope?.repository, 300);
  if (scope?.repository && repository !== scope.repository || scope?.ref && revision !== scope.ref) return null;
  const instancePath = string(value.instancePath, 8192);
  if (value.instancePath != null && (view !== 'schematic' || !instancePath?.startsWith('/'))) return null;
  const uuid = string(value.uuid ?? value.objectId, 200);
  const pinNumber = value.pinNumber == null ? undefined : string(String(value.pinNumber), 80);
  const netName = string(value.netName, 500);
  const reference = string(value.reference, 100);
  const point = finitePosition(value.position) ? {x:value.position.x,y:value.position.y} : undefined;
  const area = value.area;
  const box = finitePosition(area) && [area.width,area.height].every(n=>Number.isFinite(n)&&n>0&&n<=1e6) &&
    finitePosition({x:area.x+area.width,y:area.y+area.height}) ?
    {x:area.x,y:area.y,width:area.width,height:area.height} : undefined;
  return {path,view,sha256:digest,revision,repository,instancePath,uuid,pinNumber,netName,reference,position:point,area:box,
    side:value.side==='back'?'back':undefined};
}

/** Read a WebView document, a KiCad Online v1 comments export or a v1 review handoff. */
export function parseReview(input) {
  if (typeof input==='string') {
    if (input.length>MAX_INPUT||new TextEncoder().encode(input).length>MAX_INPUT) throw new RangeError('Review exceeds 4 MiB.');
    input=JSON.parse(input);
  }
  const raw=Array.isArray(input)?{comments:input}:input?.schemaVersion===1&&Array.isArray(input.annotations)?{comments:input.annotations}:input;
  if (!raw || !Array.isArray(raw.comments) || raw.comments.length>MAX_COMMENTS ||
      raw.format!==undefined&&(!['pocket-kiview-review-handoff','kicad-visual-review-comments','kicad-webview-review'].includes(raw.format)||raw.version!==1))
    throw new TypeError('Choose a supported review document with up to 256 comments.');
  const sources=new Map();
  if (raw.sources!==undefined) {
    if (!Array.isArray(raw.sources)||raw.sources.length>256) throw new TypeError('Invalid review source list.');
    for (const source of raw.sources) {
      if (!nativePath(source?.path)||typeof source.sha256!=='string'||!sha256.test(source.sha256)||sources.has(source.path))
        throw new TypeError('Invalid or duplicate review source.');
      sources.set(source.path,source.sha256);
    }
  }
  let size=0;
  const ids=new Set();
  const comments=raw.comments.map(note=>{
    const id=string(note?.id,100);
    if(!id||typeof note.text!=='string'||!note.text.trim()||note.text.length>4000) throw new TypeError('Invalid review comment.');
    const anchor=normalizeAnchor(note.anchor,sources,raw.scope);
    const identity=JSON.stringify([anchor?.repository,anchor?.revision,anchor?.path,id]);
    if(ids.has(identity))throw new TypeError('Duplicate review comment.');
    ids.add(identity);
    const capture=note.capture;
    const preview=capture?.mime==='image/png'&&typeof capture.dataUrl==='string'&&capture.dataUrl.length<=262144&&
      /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(capture.dataUrl)?capture.dataUrl:undefined;
    size+=note.text.length*3+(preview?.length||0);
    if(size>MAX_INPUT)throw new RangeError('Review exceeds 4 MiB.');
    return {id,text:note.text,author:string(note.author,100),createdAt:string(note.createdAt,40),
      severity:severities.includes(note.severity)?note.severity:'info',state:states.includes(note.state)?note.state:'open',
      anchor,unavailable:Boolean(note.anchor&&!anchor||note.unavailable),...(preview?{capture:{mime:'image/png',dataUrl:preview}}:{})};
  });
  const parsed={format:'kicad-webview-review',version:1,comments};
  if(new TextEncoder().encode(JSON.stringify(parsed)).length>MAX_INPUT)throw new RangeError('Review exceeds 4 MiB.');
  return parsed;
}

export function markerKey(anchor) {
  if(!anchor)return null;
  const location=anchor.area?['area',anchor.area]:anchor.position?['point',anchor.position]:
    anchor.uuid?['object',anchor.uuid,anchor.pinNumber]:anchor.netName?['net',anchor.netName]:anchor.reference?['reference',anchor.reference]:null;
  return location&&JSON.stringify([anchor.path,anchor.view,anchor.instancePath,anchor.sha256,anchor.revision,anchor.repository,anchor.side,location]);
}

export function markerPosition(anchor) {
  const box=anchor?.area;
  return box?{x:box.x+box.width/2,y:box.y+box.height/2}:anchor?.position;
}
