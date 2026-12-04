/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
import {analysisSourceHash} from './analysis-results.mjs';
import {markerKey, markerPosition, parseReview, severities, states} from './review-data.mjs';

const owners=new WeakMap();
const viewNames={pcb:'PCB Layout',schematic:'Schematic','3d':'3D'};
const STYLE=`
.wv-review-panel,.wv-review-toggle,.wv-review-markers{font:12px/1.4 system-ui;color:var(--viewer-ink,#eaedf1)}
.wv-review-panel[hidden],.wv-review-toggle[hidden],.wv-review-markers [hidden]{display:none}
.wv-review-panel{position:absolute;right:6px;bottom:25px;z-index:20;width:min(330px,calc(100% - 12px));max-height:calc(100% - 75px);display:flex;flex-direction:column;gap:5px;padding:7px;border:1px solid var(--viewer-border,#424850);border-radius:8px;background:var(--viewer-bar,#202327);box-shadow:0 5px 20px #0004;box-sizing:border-box}
.wv-review-panel[data-pinned=true]{position:relative;right:auto;bottom:auto;width:auto;margin:0 6px 5px;max-height:min(36%,250px);flex-shrink:0}
.wv-review-panel button,.wv-review-panel select,.wv-review-panel input,.wv-review-panel textarea,.wv-review-toggle,.wv-review-markers button{font:inherit;color:inherit;background:var(--viewer-bg,#181a1d);border:1px solid var(--viewer-border,#424850);border-radius:5px;padding:4px 6px;min-height:28px}
.wv-review-panel button,.wv-review-toggle,.wv-review-markers button{cursor:pointer}
.wv-review-panel button:hover,.wv-review-toggle:hover,.wv-review-markers button:hover{border-color:var(--viewer-accent,#79d7c0)}
.wv-review-panel button:focus-visible,.wv-review-toggle:focus-visible,.wv-review-markers button:focus-visible{outline:2px solid var(--viewer-accent,#79d7c0)}
.wv-review-title,.wv-review-filters,.wv-review-compose{display:flex;align-items:center;gap:4px;min-width:0}
.wv-review-title{flex-wrap:wrap}.wv-review-title strong{flex:1}
.wv-review-filters input,.wv-review-compose textarea{min-width:0;flex:1}
.wv-review-compose textarea{resize:vertical;max-height:92px}
.wv-review-list{min-height:25px;overflow:auto;overscroll-behavior:contain}
.wv-review-row{padding:5px 1px;border-top:1px solid var(--viewer-border,#424850)}
.wv-review-row p{margin:3px 0;white-space:pre-wrap;overflow-wrap:anywhere}
.wv-review-meta,.wv-review-status{color:var(--viewer-muted,#a4adb7);font-size:11px;overflow-wrap:anywhere;margin:0}
.wv-review-location{max-width:100%;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wv-review-row img{display:block;width:auto;height:auto;max-width:112px;max-height:76px;border-radius:4px;object-fit:contain}
.wv-review-toggle{position:absolute;top:6px;right:6px;z-index:11}
.wv-review-markers{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:10}
.wv-review-markers button{position:absolute;translate:-50% -50%;pointer-events:auto;background:var(--viewer-accent,#79d7c0);color:#10231f;white-space:nowrap;min-width:27px}
.wv-review-markers button[data-shape=area]{border:2px dashed #10231f}
@container(max-width:540px){.wv-review-panel:not([data-pinned=true]){max-height:min(48%,340px)}}
@media(pointer:coarse){.wv-review-panel button,.wv-review-panel select,.wv-review-toggle,.wv-review-markers button{min-height:32px}}
`;

function possible(viewer,anchor) {
  if (!anchor||!markerKey(anchor)) return false;
  if (viewer.path!==anchor.path&&!viewer.project?.files?.some(file=>file.path===anchor.path)) return false;
  const project=viewer.project,revision=project?.revision;
  if (anchor.repository&&typeof project?.repository==='string'&&project.repository!==anchor.repository) return false;
  const immutable=value=>/^[a-f0-9]{40}$/i.test(value);
  if(revision&&anchor.revision&&revision!==anchor.revision&&
    (!anchor.sha256||immutable(revision)&&immutable(anchor.revision)))return false;
  return true;
}

function inView(viewer,anchor) {
  return viewer.path===anchor.path&&viewer.view===anchor.view&&
    (!anchor.instancePath||anchor.instancePath===viewer.textInstancePath);
}

async function locate(viewer,anchor,signal,hashSource) {
  const check=()=>!signal.aborted&&!viewer.disposed;
  if (!possible(viewer,anchor)) return false;
  const differentFile=viewer.path!==anchor.path;
  const differentOccurrence=Boolean(anchor.instancePath&&anchor.instancePath!==viewer.textInstancePath);
  const saved= differentFile ? viewer.project?.files?.find(file=>file.path===anchor.path)?.source : viewer.source;
  const checkedSource=typeof saved==='string'?saved:null;
  if(anchor.sha256&&checkedSource) {
    const generation=viewer.generation;
    if(await hashSource(checkedSource)!==anchor.sha256||!check()||viewer.generation!==generation)return false;
  }
  if (differentFile||differentOccurrence) {
    const opened=await viewer.openFile(anchor.path,{signal,instancePath:anchor.instancePath});
    if (!opened||!check()||viewer.path!==anchor.path||anchor.instancePath&&viewer.textInstancePath!==anchor.instancePath) return false;
  }
  if(anchor.sha256&&viewer.source!==checkedSource) {
    const generation=viewer.generation;
    if(await hashSource(viewer.source)!==anchor.sha256||!check()||viewer.generation!==generation) return false;
  }
  if (!check()) return false;
  if(viewer.view!==anchor.view&&!(await viewer.setView(anchor.view,{signal})))return false;
  if(!check()||!inView(viewer,anchor))return false;

  const position=markerPosition(anchor);
  let focused=false;
  if(anchor.uuid)focused=viewer.selectObject(anchor.uuid,{locate:!position,pinNumber:anchor.pinNumber});
  else if(anchor.reference&&!position) {
    const parts=viewer.getParts().filter(part=>part.reference===anchor.reference);
    if(parts.length===1)focused=viewer.selectPart(parts[0].id,{locate:true});
  } else if(anchor.netName)focused=viewer.selectNet(anchor.netName,{locate:!position});

  if(viewer.view==='3d') {
    const selection=focused&&anchor.uuid?viewer.getSelection?.():null;
    const target=position||selection?.kind&&selection.kind!=='part'&&viewer.getSelectionPosition?.();
    return Boolean(target&&viewer.renderer?.focusReviewPoint?.(target,anchor.side)||focused);
  }
  if(position) {
    const camera=viewer.getCamera();
    if(camera){viewer.setCamera({...camera,center:position});return true;}
  }
  return focused;
}

/** Mount review next to a full WebView. Sending is delegated only to an explicit host adapter. */
export function attachReviewPanel(viewer,{review=[],send,open=false}={}) {
  if(!viewer?.stage||viewer.disposed||owners.has(viewer)||typeof viewer.openFile!=='function')throw new TypeError('Choose a full viewer without a review panel.');
  if(send!==undefined&&typeof send!=='function')throw new TypeError('Choose a host review sender.');
  let document=parseReview(review);
  let dead=false,pinned=false,scope=null,pending=null,sending=false,markerTicket=0,frameStop,hashEntry;
  const doc=viewer.host.ownerDocument, surface=viewer.surface;
  const make=(tag,className,text)=>{const node=doc.createElement(tag);if(className)node.className=className;if(text)node.textContent=text;return node;};
  const button=(text,action,className)=>{const node=make('button',className,text);node.type='button';node.onclick=action;return node;};
  const label=(node,text)=>node.setAttribute('aria-label',text);
  const style=make('style','',STYLE),panel=make('section','wv-review-panel');
  label(panel,'Review comments');
  const markers=make('div','wv-review-markers'),toggle=button('Comments',()=>show(panel.hidden), 'wv-review-toggle');
  toggle.setAttribute('aria-expanded',String(Boolean(open)));
  panel.hidden=!open;
  const title=make('header','wv-review-title'),heading=make('strong','','Comments');
  const all=button('See all comments',()=>{scope=null;query.value='';state.value='';render();query.focus();});
  const pin=button('Pin',()=>{pinned=!pinned;panel.dataset.pinned=String(pinned);pin.setAttribute('aria-pressed',String(pinned));pin.textContent=pinned?'Unpin':'Pin';});
  pin.setAttribute('aria-pressed','false');
  title.append(heading,all,pin,button('Close',()=>show(false)));
  const filters=make('div','wv-review-filters'),query=make('input'),state=make('select');
  query.type='search';query.placeholder='Search comments';label(query,'Search comments');label(state,'Comment state');
  for(const [value,text] of [['','All states'],...states.map(name=>[name,name.replace('-',' ')])]){
    const option=make('option','',text);option.value=value;state.append(option);
  }
  query.oninput=state.onchange=render;
  filters.append(query,state);
  const list=make('div','wv-review-list'),status=make('p','wv-review-status');
  status.setAttribute('role','status');
  panel.append(title,filters,list,status);
  const draft=send?make('textarea'):null;
  if(draft) {
    const composer=make('form','wv-review-compose'),level=make('select');
    draft.rows=2;draft.maxLength=4000;draft.placeholder='Write a comment';label(draft,'Comment text');label(level,'Severity');
    for(const value of severities){ const option=make('option','',value);option.value=value;level.append(option); }
    level.value='info';
    const submit=make('button','','\u27a4');submit.type='submit';label(submit,'Send comment');submit.title='Send comment';
    composer.onsubmit=async event=>{
      event.preventDefault();
      const original=draft.value,text=original.trim();
      if(!text||sending||dead)return;
      sending=true;submit.disabled=true;
      const anchor=scope?currentGroups.get(scope)?.anchor:null;
      try{
        const result=await send({text,severity:level.value,anchor});
        if(dead)return;
        const next=parseReview([...document.comments,result]);
        update(next,false);
        if(draft.value===original)draft.value='';
        status.textContent='Comment sent.';
      }catch(error){if(!dead)status.textContent=error?.message||'Comment could not be sent.';}
      finally{sending=false;submit.disabled=false;}
    };
    composer.append(draft,level,submit);panel.append(composer);
  }

  let currentGroups=new Map(),notes=[],visibleMarkers=[];
  const hashSource=source=>{
    if(!hashEntry||hashEntry.source!==source)hashEntry={source,value:analysisSourceHash(source)};
    return hashEntry.value;
  };

  function show(openPanel) {
    panel.hidden=!openPanel;toggle.setAttribute('aria-expanded',String(openPanel));
    if(openPanel){render();query.focus();}else toggle.focus();
  }
  function describe(group) {
    const a=group.anchor;
    return (a.area?'Area ':'Pin ')+group.number+' · '+viewNames[a.view]+' · '+a.path;
  }
  function showMarker(key) {
    scope=key;query.value='';state.value='';status.textContent='';show(true);
  }
  async function jump(group) {
    pending?.abort();
    const controller=new AbortController();
    pending=controller;
    status.textContent='Opening saved location…';
    try {
      const ok=await locate(viewer,group.anchor,controller.signal,hashSource);
      if(!dead&&!controller.signal.aborted)status.textContent=ok?'Saved location opened.':'Location unavailable in this saved drawing.';
    }catch{if(!dead&&!controller.signal.aborted)status.textContent='Location unavailable in this saved drawing.';}
    finally{if(pending===controller)pending=null;}
  }
  function render() {
    if(dead||panel.hidden)return;
    all.hidden=!scope;
    const group=currentGroups.get(scope);
    heading.textContent=group?(group.anchor.area?'Area ':'Pin ')+group.number:'Comments';
    if(draft)draft.placeholder=group?'Reply to this location':'Write a project comment';
    const needle=query.value.trim().toLowerCase();
    const rows=[];
    for(const {comment,key} of notes){
      if(scope&&key!==scope||state.value&&comment.state!==state.value)continue;
      const group=currentGroups.get(key);
      if(needle&&![comment.text,comment.author,comment.anchor?.path,comment.anchor?.reference].some(s=>s?.toLowerCase().includes(needle)))continue;
      const row=make('article','wv-review-row');
      if(group&&possible(viewer,group.anchor)){
        const text=describe(group),go=button((group.anchor.area?'▧ ':'⌖ ')+text,()=>jump(group),'wv-review-location');
        go.title=text+(group.anchor.revision?' · '+group.anchor.revision:'');row.append(go);
      } else row.append(make('p','wv-review-meta',comment.anchor||comment.unavailable?'Location unavailable':'Unplaced comment'));
      row.append(make('p','',comment.text),make('p','wv-review-meta',[comment.author,comment.severity,comment.state].filter(Boolean).join(' · ')));
      if(comment.capture){const img=make('img');img.alt='Saved comment preview';img.loading='lazy';img.src=comment.capture.dataUrl;row.append(img);}
      rows.push(row);
    }
    list.replaceChildren(...(rows.length?rows:[make('p','wv-review-meta','No matching comments.')]));
  }
  function positionMarkers() {
    if(dead||!visibleMarkers.length)return;
    const rect=markers.getBoundingClientRect(),camera=viewer.renderer?.viewport?.camera;
    for(const {anchor,node} of visibleMarkers) {
      const position=markerPosition(anchor);
      const projected=viewer.view==='3d'?viewer.renderer?.projectAnchor?.({position,side:anchor.side}):camera?.world_to_screen?.(position);
      const x=projected?.x-(viewer.view==='3d'?rect.left:0),y=projected?.y-(viewer.view==='3d'?rect.top:0);
      node.hidden=!(x>=0&&y>=0&&x<=rect.width&&y<=rect.height);
      if(!node.hidden){node.style.left=x+'px';node.style.top=y+'px';}
    }
  }
  async function syncMarkers() {
    const ticket=++markerTicket;
    frameStop?.();frameStop=null;
    visibleMarkers=[];markers.replaceChildren();
    if(dead||!viewer.source)return;
    // A successful view replacement recreates the canvas mount.
    if(markers.parentNode!==viewer.stage)viewer.stage.append(markers,toggle);
    const groups=[...currentGroups.values()].filter(({anchor})=>inView(viewer,anchor)&&possible(viewer,anchor)&&markerPosition(anchor));
    let digest;
    if(groups.some(({anchor})=>anchor.sha256))try{digest=await hashSource(viewer.source);}catch{}
    if(dead||ticket!==markerTicket)return;
    visibleMarkers=groups.filter(({anchor})=>!anchor.sha256||anchor.sha256===digest).map(group=>{
      const {key,anchor,number}=group;
      const node=button(String(number),()=>showMarker(key));label(node,describe(group));node.title=describe(group);
      node.dataset.shape=anchor.area?'area':'pin';
      return {anchor,node};
    });
    markers.append(...visibleMarkers.map(({node})=>node));
    if(visibleMarkers.length)frameStop=viewer.renderer?.subscribeReviewFrame?.(positionMarkers);
    positionMarkers();render();
  }
  function update(parsed,reset=true) {
    document=parsed;currentGroups=new Map();
    notes=document.comments.map(comment=>{
      const key=markerKey(comment.anchor);
      if(key&&!currentGroups.has(key))currentGroups.set(key,{key,anchor:comment.anchor,number:currentGroups.size+1});
      return {comment,key};
    });
    if(reset||scope&&!currentGroups.has(scope))scope=null;
    render();void syncMarkers();
  }
  function dispose() {
    if(dead)return;
    dead=true;++markerTicket;pending?.abort();frameStop?.();
    for(const [type,callback] of listeners)viewer.removeEventListener(type,callback);
    for(const node of [panel,toggle,markers,style])node.remove();
    owners.delete(viewer);hashEntry=null;visibleMarkers=[];notes=[];currentGroups.clear();
  }
  const listeners=[['ready',syncMarkers],['camerachange',positionMarkers],['dispose',dispose]];
  for(const [type,callback] of listeners)viewer.addEventListener(type,callback);
  surface.append(style,panel);viewer.stage.append(markers,toggle);
  owners.set(viewer,dispose);
  update(document);
  return {
    setReview(input){
      if(dead)throw new Error('Review panel was disposed.');
      const parsed=parseReview(input);
      pending?.abort();update(parsed);
    },
    show,dispose
  };
}
