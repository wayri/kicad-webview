/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
import {buildProjectHierarchy} from './project-hierarchy.mjs';
import {loadProjectHierarchy} from './hierarchy-loader.mjs';
import {safeRelativePath} from './source-types.mjs';
import {viewerOwners} from './viewer-host.mjs';
export {buildProjectHierarchy,loadProjectHierarchy};
const statuses=new Set(['ok','missing','invalid','cycle','truncated','error']);
function hierarchyRows(model){
 if(model?.schema!=='kicad-webview.hierarchy/v1'||!Array.isArray(model.roots)||model.roots.length>4096||!Array.isArray(model.warnings)||model.warnings.length>1024||model.warnings.some(w=>typeof w!=='string'||w.length>8192)||!Array.isArray(model.files)||model.files.length>256)throw new TypeError('Choose a generated project hierarchy.');
 const paths=new Set(model.files.map(file=>file.path));if(paths.size!==model.files.length||model.rootPath!==null&&!paths.has(model.rootPath))throw new TypeError('Hierarchy paths must be unique and root must be listed.');for(const path of paths)if(!safeRelativePath(path)||!/\.kicad_sch$/i.test(path))throw new TypeError('Hierarchy files need safe schematic paths.');
 const rows=[],seen=new Set(),ids=new Set(),stack=model.roots.map(node=>({node,depth:0,parent:null})).reverse();
 while(stack.length){const row=stack.pop(),node=row.node;if(rows.length>=4096||row.depth>33||!node||seen.has(node)||typeof node.id!=='string'||node.id.length>2048||ids.has(node.id)||!statuses.has(node.status)||!Array.isArray(node.children)||rows.length+stack.length+node.children.length+1>4096||node.path!==null&&!paths.has(node.path))throw new TypeError('Hierarchy contains invalid, recursive or excessive nodes.');
  if(node.instancePath!==undefined&&node.instancePath!==null&&(typeof node.instancePath!=='string'||node.instancePath.length>8192||!/^\/[^\x00-\x1f\x7f]+$/.test(node.instancePath)))throw new TypeError('Invalid saved sheet instance path.');
  for(const field of ['name','file'])if(typeof node[field]!=='string'||node[field].length>8192)throw new TypeError('Hierarchy labels exceed their limit.');
  seen.add(node);ids.add(node.id);row.page=rows.length+1;row.index=rows.length;rows.push(row);for(let i=node.children.length-1;i>=0;i--)stack.push({node:node.children[i],depth:row.depth+1,parent:row.index});
 }
 return rows;
}
const label=node=>String(node.name||node.file||node.path||'Unnamed sheet').replace(/\s+/g,' ').slice(0,160);
const escape=text=>String(text).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
/** Portable, script-free SVG. The export explicitly discloses its size cap. */
export function hierarchyToSVG(model,{theme='dark'}={}){
 if(!['light','dark'].includes(theme))throw new TypeError('Choose light or dark theme.');
 const all=hierarchyRows(model),rows=all.slice(0,512),maxDepth=Math.max(0,...rows.map(row=>row.depth)),width=Math.max(440,Math.min(1600,maxDepth*28+410)),height=72+rows.length*64+(all.length>rows.length?32:0),dark=theme==='dark',bg=dark?'#101b28':'#f5f8fc',ink=dark?'#e8f1fa':'#203347',muted=dark?'#9fb5ca':'#52697e',border=dark?'#3c566d':'#b8cad9',accent=dark?'#7de3d4':'#126d70';
 const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Project schematic hierarchy"><rect width="100%" height="100%" fill="'+bg+'"/><g font-family="system-ui,sans-serif"><text x="20" y="30" font-size="18" font-weight="700" fill="'+ink+'">Project schematic hierarchy</text>'];
 for(const row of rows){const x=20+row.depth*28,y=48+row.index*64,w=Math.min(350,width-x-20),node=row.node;if(row.parent!==null){const parent=rows[row.parent],px=20+parent.depth*28+10,py=48+parent.index*64+48;svg.push('<path d="M '+px+' '+py+' V '+(y+23)+' H '+x+'" fill="none" stroke="'+border+'"/>');}
  svg.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="48" rx="7" fill="'+(dark?'#192a3a':'#fff')+'" stroke="'+(node.status==='ok'?border:'#bd794f')+'"/><text x="'+(x+10)+'" y="'+(y+20)+'" font-size="13" font-weight="600" fill="'+ink+'">'+escape(label(node).slice(0,42))+'</text><text x="'+(x+10)+'" y="'+(y+37)+'" font-size="10" fill="'+(node.status==='ok'?muted:accent)+'">p.'+row.page+' · '+escape((node.path||node.file||'No saved Sheetfile').slice(0,44))+' · '+escape(node.status)+'</text>');
 }
 if(all.length>rows.length)svg.push('<text x="20" y="'+(height-14)+'" font-size="12" fill="'+ink+'">Export limited to512 of '+all.length+' sheet instances. Use the interactive tree for the full hierarchy.</text>');
 return svg.join('')+'</g></svg>';
}
const STYLE=':host{display:flex;flex-direction:column;min-height:0;height:100%;font:13px/1.4 system-ui;--bg:#f4f5f7;--card:#ffffff;--ink:#1b222c;--muted:#5a6573;--line:#d4dae2;--accent:#2a7b68;color:var(--ink);background:var(--bg)}:host([data-theme="dark"]){--bg:#181a1d;--card:#202327;--ink:#eaedf1;--muted:#9da5b0;--line:#363b42;--accent:#79d7c0;color-scheme:dark}*{box-sizing:border-box}[hidden]{display:none!important}.tools{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:10px 12px;border-bottom:1px solid var(--line)}.tools strong{margin-right:auto}button{font:inherit;color:inherit;border:1px solid transparent;background:none;border-radius:6px;cursor:pointer}.tools button{height:26px;padding:0 8px;font-size:12px;background:var(--card);border-color:var(--line)}button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}button:hover{border-color:var(--accent)}button:disabled{cursor:default;opacity:.48}.status{margin:0;padding:8px 14px;color:var(--muted);font-size:12px;overflow-wrap:anywhere}.diagram{overflow:auto;flex:1;min-height:0;padding:8px 16px 24px}.tree-content{display:inline-block;min-width:100%;vertical-align:top}.diagram[data-panning="true"]{cursor:grabbing;user-select:none}.tree-list{list-style:none;margin:0;padding:0}[data-mode=tree]{display:block;width:100%;min-width:0}input{width:100%;min-width:0;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:6px;padding:5px 8px}.tree-list li{padding:1px 0}.node-row{display:flex;align-items:center;gap:3px}.branch-toggle,.branch-spacer{flex:0 0 20px;padding:3px 0}.node-button{display:flex;align-items:center;gap:6px;min-width:0;text-align:left;flex:1;padding:4px 6px}.node-button strong{min-width:0;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.node-button[aria-pressed="true"]{border-color:var(--accent);background:var(--card)}.node-button small{flex:none;color:var(--muted)}.warnings{padding:8px 14px;border-top:1px solid var(--line);color:var(--muted);font-size:12px;max-height:120px;overflow:auto;white-space:pre-line}';
let cachedBlockModule = null;
/** Independent read-only diagram. Selecting a node emits data; the host owns navigation. */
export class ProjectTree extends EventTarget{
 constructor(target,{theme='dark',onSelect,viewMode='tree'}={}){
  super();const host=typeof target==='string'?document.querySelector(target):target;if(!host?.ownerDocument||!host.append)throw new TypeError('Choose a tree container.');if(viewerOwners.has(host))throw new Error('This container already has a viewer.');if(onSelect!==undefined&&typeof onSelect!=='function')throw new TypeError('onSelect must be a function.');if(!['tree','blocks'].includes(viewMode))throw new TypeError('Choose tree or blocks viewMode.');
  this.host=host;this.doc=host.ownerDocument;this.onSelect=onSelect;this.viewMode=viewMode;this.disposed=false;this.ticket=0;this.model=null;this.expanded=new Set();this.expandedGroups=new Set();this.foldedBranches=new Set();this.foldedAbove=null;this.buttons=new Map();this.branches=new Map();this.levelButtons=[];this.listeners=[];this.root=this.doc.createElement('div');this.root.style.cssText='height:100%;min-height:0;display:flex;flex-direction:column';this.surface=this.root.attachShadow?this.root.attachShadow({mode:'open'}):this.root;
  const make=(tag,text)=>{const n=this.doc.createElement(tag);if(text)n.textContent=text;return n;};this.make=make;const style=make('style');style.textContent=STYLE;this.styleEl=style;this.tools=make('div');this.tools.className='tools';this.tools.append(make('strong','Project sheets'));this.toolButtons=[];
  const modeSeg=make('div');modeSeg.className='tools-seg';
  this.blocksModeBtn=make('button','Blocks');this.blocksModeBtn.type='button';this.blocksModeBtn.title='Block diagram view';this.blocksModeBtn.onclick=()=>this.setViewMode('blocks');
  this.treeModeBtn=make('button','Tree');this.treeModeBtn.type='button';this.treeModeBtn.title='Indented sheet tree';this.treeModeBtn.onclick=()=>this.setViewMode('tree');
  modeSeg.append(this.blocksModeBtn,this.treeModeBtn);this.tools.append(modeSeg);this.toolButtons.push(this.blocksModeBtn,this.treeModeBtn);
  this.levelBar=make('div');this.levelBar.className='level-pills';this.tools.append(this.levelBar);
  for(const [text,action]of [['Expand all',()=>this.expandAll()],['Collapse all',()=>this.collapseAll()]]){const button=make('button',text);button.type='button';button.onclick=action;this.tools.append(button);this.toolButtons.push(button);}
  for(const [text,action]of [['Zoom out',()=>this.zoomBy(1/1.25)],['Zoom in',()=>this.zoomBy(1.25)],['Fit',()=>this.fit()],['Reset view',()=>this.resetView()]]){const button=make('button',text);button.type='button';button.onclick=action;this.tools.append(button);this.toolButtons.push(button);}
  this.findSheet=make('input');this.findSheet.type='search';this.findSheet.placeholder='Find a sheet';this.findSheet.setAttribute('aria-label','Find a sheet');this.findSheet.value='';this.findSheet.oninput=()=>{if(this.model)this._render();};this.tools.append(this.findSheet);
  this.camera={zoom:1,x:0,y:0};this.drag=null;this.rightPanMoved=false;
  this.status=make('p','Load a project to see its saved schematic hierarchy.');this.status.className='status';this.status.setAttribute('role','status');this.diagram=make('nav');this.diagram.className='diagram';this.diagram.setAttribute('aria-label','Project schematic hierarchy');this.diagram.tabIndex=0;this.content=make('div');this.content.className='tree-content';this.diagram.append(this.content);this._installNavigation();this.warnings=make('div');this.warnings.className='warnings';this.warnings.hidden=true;this.surface.append(style,this.tools,this.status,this.diagram,this.warnings);this.setTheme(theme);this._syncModeButtons();host.append(this.root);viewerOwners.set(host,this);
  if(viewMode==='blocks')this._ensureBlocks();
 }
 assertActive(){if(this.disposed)throw new Error('The project tree has been disposed.');}
 setTheme(theme){this.assertActive();if(!['light','dark'].includes(theme))throw new TypeError('Choose light or dark theme.');this.theme=theme;this.root.setAttribute('data-theme',theme);}
 _syncModeButtons(){this.blocksModeBtn.setAttribute('aria-pressed',String(this.viewMode==='blocks'));this.treeModeBtn.setAttribute('aria-pressed',String(this.viewMode==='tree'));this.levelBar.hidden=this.viewMode!=='blocks';this.findSheet.hidden=this.viewMode!=='tree';this.content.setAttribute('data-mode',this.viewMode);}
 _ensureBlocks(){
  if(cachedBlockModule){if(!this.blockStyleAdded){this.styleEl.textContent=STYLE+cachedBlockModule.BLOCK_DIAGRAM_STYLE;this.blockStyleAdded=true;}return Promise.resolve(cachedBlockModule);}
  return import('./hierarchy-block-diagram.mjs').then(mod=>{cachedBlockModule=mod;if(!this.disposed){if(!this.blockStyleAdded){this.styleEl.textContent=STYLE+mod.BLOCK_DIAGRAM_STYLE;this.blockStyleAdded=true;}if(this.viewMode==='blocks'&&this.model)this._render();}return mod;});
 }
 setViewMode(mode){this.assertActive();if(!['tree','blocks'].includes(mode))throw new TypeError('Choose tree or blocks viewMode.');if(this.viewMode===mode)return this;this.viewMode=mode;this._syncModeButtons();if(mode==='blocks')this._ensureBlocks();if(this.model)this._render();return this;}
 toggleInstanceGroup(groupKey,force){this.assertActive();const next=force!==undefined?Boolean(force):!this.expandedGroups.has(groupKey);if(next)this.expandedGroups.add(groupKey);else this.expandedGroups.delete(groupKey);if(this.model)this._render();return next;}
 foldToLevel(maxLevel){this.assertActive();if(maxLevel===null||maxLevel===undefined){this.foldedAbove=null;this.foldedBranches.clear();}else{const n=Number(maxLevel);if(!Number.isInteger(n)||n<1||n>33)throw new TypeError('Choose a hierarchy level from 1 to 33.');const maxDepth=this.rows?.length?Math.max(0,...this.rows.map(r=>r.depth)):0;this.foldedAbove=n-1>=maxDepth?null:n-1;}if(this.model)this._render();return this;}
 unfoldAllLevels(){return this.foldToLevel(null);}
 _installNavigation(){
  const down=event=>{
   if(this.disposed||event.pointerType==='touch')return;
   const isRight=event.button===2;
   if(event.button!==0&&!isRight)return;
   if(!isRight&&((!event.altKey&&event.target!==this.diagram&&event.target!==this.content&&event.target?.tagName!=='UL'&&event.target?.tagName!=='LI')||event.composedPath?.().some(node=>node?.tagName==='BUTTON')))return;
   this.rightPanMoved=false;
   this.drag={id:event.pointerId,button:event.button,x:event.clientX,y:event.clientY,left:this.diagram.scrollLeft||0,top:this.diagram.scrollTop||0};
   try{this.diagram.setPointerCapture?.(event.pointerId);}catch{}
   this.diagram.setAttribute('data-panning','true');event.preventDefault();
  };
  const move=event=>{if(!this.drag||event.pointerId!==this.drag.id)return;const dx=event.clientX-this.drag.x,dy=event.clientY-this.drag.y;if(this.drag.button===2&&(Math.abs(dx)>2||Math.abs(dy)>2))this.rightPanMoved=true;this.diagram.scrollLeft=this.drag.left-dx;this.diagram.scrollTop=this.drag.top-dy;this._rememberScroll();event.preventDefault();};
  const up=event=>{if(!this.drag||event.pointerId!==this.drag.id)return;try{this.diagram.releasePointerCapture?.(event.pointerId);}catch{}this.drag=null;this.diagram.setAttribute('data-panning','false');};
  const ctx=event=>{if(this.rightPanMoved||this.drag?.button===2){this.rightPanMoved=false;event.preventDefault();}};
  const scroll=()=>this._rememberScroll();
  for(const [name,fn] of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['contextmenu',ctx],['scroll',scroll]]){this.diagram.addEventListener(name,fn);this.listeners.push([name,fn]);}
 }
 _rememberScroll(){if(!this.disposed&&this.model){this.camera.x=Math.max(0,Math.min(1000000,this.diagram.scrollLeft||0));this.camera.y=Math.max(0,Math.min(1000000,this.diagram.scrollTop||0));}}
 _applyCamera(){this.content.style.zoom=String(this.camera.zoom);this.diagram.scrollLeft=this.camera.x;this.diagram.scrollTop=this.camera.y;}
 getCamera(){this.assertActive();this._rememberScroll();return {...this.camera};}
 setCamera(camera){this.assertActive();if(!camera||![camera.zoom,camera.x,camera.y].every(Number.isFinite)||camera.zoom<.35||camera.zoom>2||camera.x<0||camera.x>1000000||camera.y<0||camera.y>1000000)throw new TypeError('Camera needs zoom 0.35–2 and scroll offsets 0–1000000.');this.camera={zoom:camera.zoom,x:camera.x,y:camera.y};this._applyCamera();return this.getCamera();}
 zoomBy(factor){this.assertActive();if(!Number.isFinite(factor)||factor<=0)throw new TypeError('Zoom factor must be positive.');const camera=this.getCamera(),zoom=Math.max(.35,Math.min(2,camera.zoom*factor));return this.setCamera({...camera,zoom});}
 fit(){this.assertActive();const w=this.diagram.clientWidth,h=this.diagram.clientHeight,cw=this.content.offsetWidth,ch=this.content.offsetHeight;if(!this.model||![w,h,cw,ch].every(n=>Number.isFinite(n)&&n>0))return false;this.setCamera({zoom:Math.max(.35,Math.min(2,w/cw,h/ch)),x:0,y:0});return true;}
 resetView(){this.assertActive();return this.setCamera({zoom:1,x:0,y:0});}
 _error(error){if(this.disposed)return;this.status.textContent=error.message||String(error);this.dispatchEvent(new CustomEvent('error',{detail:{error}}));}
 async load(input,options={}){
  this.assertActive();this.pending?.abort();const controller=new AbortController(),ticket=++this.ticket;this.pending=controller;const abort=()=>controller.abort();options.signal?.addEventListener('abort',abort,{once:true});if(options.signal?.aborted)abort();this.status.textContent='Reading saved sheet links…';
  try{const model=await loadProjectHierarchy(input,{...options,signal:controller.signal});if(this.disposed||ticket!==this.ticket||controller.signal.aborted)return false;this._setHierarchy(model);this.dispatchEvent(new CustomEvent('ready',{detail:{hierarchy:this.getHierarchy()}}));return true;}
  catch(error){if(this.disposed||ticket!==this.ticket||controller.signal.aborted&&!options.signal?.aborted)return false;this._error(error);throw error;}
  finally{options.signal?.removeEventListener('abort',abort);if(ticket===this.ticket)this.pending=null;}
 }
 loadFiles(files,options={}){return this.load(files,options);}
 loadArchive(bytes,options={}){return this.load(bytes,options);}
 setHierarchy(model){this.assertActive();hierarchyRows(model);this.pending?.abort();this.pending=null;++this.ticket;this._setHierarchy(model);return this;}
 setFiles(files,options={}){return this.setHierarchy(buildProjectHierarchy(files,options));}
 _setHierarchy(model){const rows=hierarchyRows(model);this.model=structuredClone(model);this.rows=hierarchyRows(this.model);this.expanded=new Set(rows.filter(row=>row.depth===0).map(row=>row.node.id));this.findSheet.value='';this.expandedGroups.clear();this.foldedBranches.clear();this.foldedAbove=null;this.selectedId=null;this._render();this.status.textContent=this.model.files.length+' schematic files · '+this.rows.length+' sheet instances · '+(this.model.rootPath?'Root: '+this.model.rootPath:'Multiple roots / no unambiguous root');this.warnings.textContent=(this.model.warnings||[]).slice(0,256).map(String).join('\n');this.warnings.hidden=!this.warnings.textContent;}
 _renderLevelPills(){
  for(const b of this.levelButtons)b.onclick=null;this.levelButtons=[];this.levelBar.replaceChildren();
  if(this.viewMode!=='blocks'||!this.rows?.length){this.levelBar.hidden=true;return;}
  const maxDepth=Math.max(0,...this.rows.map(r=>r.depth));
  if(maxDepth<1){this.levelBar.hidden=true;return;}
  this.levelBar.hidden=false;
  const allBtn=this.make('button','All');allBtn.type='button';allBtn.className='level-pill';allBtn.setAttribute('aria-pressed',String(this.foldedAbove===null&&this.foldedBranches.size===0));allBtn.onclick=()=>this.unfoldAllLevels();this.levelBar.append(allBtn);this.levelButtons.push(allBtn);
  for(let d=0;d<=Math.min(maxDepth,5);d++){
   const pill=this.make('button','L'+(d+1));pill.type='button';pill.className='level-pill';pill.title='Fold diagram below level L'+(d+1)+' (keeping deeper level summaries visible)';
   const active=d===maxDepth?(this.foldedAbove===null&&this.foldedBranches.size===0):this.foldedAbove===d;
   pill.setAttribute('aria-pressed',String(active));
   pill.onclick=()=>this.foldToLevel(d+1);
   this.levelBar.append(pill);this.levelButtons.push(pill);
  }
 }
 _render(){
  if(this.content.children.length)this._rememberScroll();
  for(const button of this.buttons.values())button.onclick=null;for(const branch of this.branches.values())branch.toggle.onclick=null;this.buttons.clear();this.branches.clear();
  this._renderLevelPills();
  if(this.viewMode==='blocks'&&cachedBlockModule&&this.rows?.length){
   this.content.replaceChildren(cachedBlockModule.renderBlockDiagram(this));
   this._applyCamera();
   return;
  }
  const root=this.make('ul');root.className='tree-list';const lists=new Map([[null,root]]);
  const query=this.viewMode==='tree'?this.findSheet.value.trim().toLowerCase():'';
  const rows=query?this.rows.filter(({node})=>[node.name,node.file,node.path].some(value=>value?.toLowerCase().includes(query))):this.rows;
  for(const row of rows){const node=row.node,li=this.make('li'),line=this.make('div');line.className='node-row';line.style.paddingInlineStart=query?'0':Math.min(row.depth,4)*5+'px';let children;
   if(!query&&node.children.length){const toggle=this.make('button',this.expanded.has(node.id)?'\u25be':'\u25b8');toggle.type='button';toggle.className='branch-toggle';toggle.setAttribute('aria-label','Toggle subsheets of '+label(node));toggle.setAttribute('aria-expanded',String(this.expanded.has(node.id)));children=this.make('ul');children.className='tree-list';children.hidden=!this.expanded.has(node.id);toggle.onclick=()=>{if(this.expanded.has(node.id))this.expanded.delete(node.id);else this.expanded.add(node.id);children.hidden=!this.expanded.has(node.id);toggle.textContent=children.hidden?'\u25b8':'\u25be';toggle.setAttribute('aria-expanded',String(!children.hidden));};line.append(toggle);this.branches.set(node.id,{toggle,children});lists.set(row.index,children);}else{const spacer=this.make('span');spacer.className='branch-spacer';line.append(spacer);}
   const button=this.make('button');button.type='button';button.className='node-button';button.setAttribute('aria-pressed',String(node.id===this.selectedId));
   button.title=[node.name,node.path||node.file,node.status==='ok'?'':node.status].filter(Boolean).join(' \u00b7 ');
   button.setAttribute('aria-label','Open schematic '+button.title+' (page '+row.page+')');
   button.disabled=node.status!=='ok'||!node.path;button.append(this.make('strong',label(node)),this.make('small','p.'+row.page));
   button.onclick=()=>this.select(node.id);line.append(button);li.append(line);if(children)li.append(children);lists.get(query?null:row.parent).append(li);this.buttons.set(node.id,button);
  }
  if(query&&!rows.length)root.append(this.make('li','No matching sheets.'));
  this.content.replaceChildren(root);this._applyCamera();
 }
 expandAll(){this.assertActive();if(this.viewMode==='blocks'){this.foldedAbove=null;this.foldedBranches.clear();if(this.rows)for(const r of this.rows){const key=`${r.parent??'root'}::${r.node.path||r.node.file||r.node.id}`;this.expandedGroups.add(key);}if(this.model)this._render();return;}for(const row of this.rows||[])if(row.node.children.length)this.expanded.add(row.node.id);for(const branch of this.branches.values()){branch.children.hidden=false;branch.toggle.textContent='\u25be';branch.toggle.setAttribute('aria-expanded','true');}}
 collapseAll(){this.assertActive();if(this.viewMode==='blocks'){this.expandedGroups.clear();this.foldToLevel(1);return;}this.expanded.clear();for(const branch of this.branches.values()){branch.children.hidden=true;branch.toggle.textContent='\u25b8';branch.toggle.setAttribute('aria-expanded','false');}}
 select(id){this.assertActive();const row=this.rows?.find(r=>r.node.id===id),node=row?.node;if(!node||node.status!=='ok'||!node.path)return false;this.selectedId=id;if(this.viewMode==='blocks'&&this.model)this._render();else for(const [key,button]of this.buttons)button.setAttribute('aria-pressed',String(key===id));const selected={id:node.id,page:row.page,path:node.path,file:node.file,name:node.name,uuid:node.uuid,status:node.status,...(node.instancePath?{instancePath:node.instancePath}:{})};this.dispatchEvent(new CustomEvent('select',{detail:{node:{...selected}}}));const ticket=this.ticket;try{Promise.resolve(this.onSelect?.({...selected})).catch(error=>{if(ticket===this.ticket)this._error(error);});}catch(error){this._error(error);}return true;}
 clear(){this.assertActive();this._rememberScroll();this.pending?.abort();this.pending=null;++this.ticket;for(const b of this.levelButtons)b.onclick=null;this.levelButtons=[];this.levelBar.replaceChildren();for(const button of this.buttons.values())button.onclick=null;for(const branch of this.branches.values())branch.toggle.onclick=null;this.buttons.clear();this.branches.clear();this.model=null;this.rows=[];this.selectedId=null;this.findSheet.value='';this.expanded.clear();this.expandedGroups.clear();this.foldedBranches.clear();this.foldedAbove=null;this.content.replaceChildren();this.status.textContent='Load a project to see its saved schematic hierarchy.';this.warnings.textContent='';this.warnings.hidden=true;return this;}
 getHierarchy(){this.assertActive();return this.model?structuredClone(this.model):null;}
 toSVG(options={}){this.assertActive();if(!this.model)throw new Error('Load a hierarchy before exporting.');return hierarchyToSVG(this.model,{theme:this.theme,...options});}
 dispose(){if(this.disposed)return;this.disposed=true;++this.ticket;this.pending?.abort();this.pending=null;for(const [name,fn] of this.listeners)this.diagram.removeEventListener(name,fn);this.listeners=[];if(this.drag){try{this.diagram.releasePointerCapture?.(this.drag.id);}catch{}}this.drag=null;for(const b of this.levelButtons)b.onclick=null;this.levelButtons=[];for(const button of this.toolButtons)button.onclick=null;for(const button of this.buttons.values())button.onclick=null;for(const branch of this.branches.values())branch.toggle.onclick=null;this.buttons.clear();this.branches.clear();this.root.remove();if(viewerOwners.get(this.host)===this)viewerOwners.delete(this.host);this.model=null;this.rows=[];this.findSheet.oninput=null;this.onSelect=null;}
}
