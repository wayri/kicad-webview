/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
import {buildBOM, analyzeBoard, bomToCSV} from './board-analytics.mjs';
import {viewerOwners} from './viewer-host.mjs';
import {sameSavedSource,viewerSourceValue,savedSourceText} from './saved-source.mjs';
const preview=(text,max=180)=>{const s=String(text??'');return s.length>max?s.slice(0,max)+'…':s;};
const number=(n,digits=3)=>Number.isFinite(n)?Number(n.toFixed(digits)).toString():'Not available';
const STYLE=`.kw-bom{--bg:#14212c;--panel:#1b2d3b;--ink:#edf4f8;--muted:#b8c8d5;--line:#3d5668;--accent:#69dce3;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:12px;font:13px/1.5 system-ui;min-width:0;color-scheme:dark}.kw-bom[data-theme=light]{--bg:#fff;--panel:#eef4f8;--ink:#152534;--muted:#40566a;--line:#aebdca;--accent:#00727d;color-scheme:light}.kw-bom *{box-sizing:border-box}.kw-bom button,.kw-bom input{font:inherit;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:5px;padding:8px;min-height:40px;min-width:0;max-width:100%}.kw-bom button{cursor:pointer}.kw-bom button:disabled{opacity:.5;cursor:default}.kw-bom button[aria-pressed=true],.kw-bom .kw-bom-selected{border-color:var(--accent);box-shadow:inset 3px 0 var(--accent)}.kw-bom :focus-visible{outline:2px solid var(--accent);outline-offset:2px}.kw-bom-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.kw-bom-tools input[type=search]{flex:1 1 180px}.kw-bom label{display:flex;align-items:center;gap:6px}.kw-bom label input{min-height:0}.kw-bom p{overflow-wrap:anywhere;margin:8px 0}.kw-bom-small{color:var(--muted);font-size:12px}.kw-bom-list{display:grid;gap:7px;margin:12px 0;max-height:520px;overflow:auto;overscroll-behavior:contain}.kw-bom-row{padding:10px;border:1px solid var(--line);border-radius:6px;overflow-wrap:anywhere;background:var(--panel)}.kw-bom-row.kw-bom-hover{border-color:#d9902c;box-shadow:inset 3px 0 #d9902c}.kw-bom-row button{width:100%;text-align:left}.kw-bom-members{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.kw-bom-members button{width:auto;max-width:100%}.kw-bom-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.kw-bom-grid>div{padding:10px;background:var(--panel);border:1px solid var(--line);border-radius:6px}.kw-bom [hidden]{display:none!important}.kw-bom details{border-top:1px solid var(--line);padding-top:8px;margin-top:12px}.kw-bom summary{cursor:pointer;min-height:40px}.kw-bom pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:250px;overflow:auto;background:var(--panel);padding:10px}@media(pointer:coarse){.kw-bom button,.kw-bom input,.kw-bom summary{min-height:44px}}`;
/** Read-only native BOM and saved-board data, optionally linked to one exact source viewer. */
export class BOMViewer extends EventTarget {
 constructor(target,{viewer=null,theme='dark'}={}) {
  super();if(!['light','dark'].includes(theme))throw new TypeError('Choose light or dark theme.');
  const host=typeof target==='string'?globalThis.document?.querySelector(target):target;
  if(!host?.ownerDocument)throw new TypeError('Choose a BOM mount element.');if(viewerOwners.has(host))throw new Error('This container already has a viewer.');
  this.host=host;this.doc=host.ownerDocument;this.theme=theme;this.mode='parts';this.query='';this.grouped=true;this.page=0;this.report=null;this.stats=null;this.source=null;this.path=null;this.selectedUUID=null;this.disposed=false;
  this.make=(tag,text)=>{const node=this.doc.createElement(tag);if(text!==undefined)node.textContent=String(text);return node;};
  const m=this.make;this.root=m('section');this.root.className='kw-bom';this.root.dataset.theme=theme;this.root.setAttribute('aria-label','Saved BOM and board data');
  const style=m('style',STYLE),tools=m('div');tools.className='kw-bom-tools';
  this.partsButton=this.button('BOM',()=>this.setMode('parts'));this.boardButton=this.button('Board data',()=>this.setMode('board'));
  this.downloadButton=this.button('Export full BOM CSV',()=>this.downloadCSV());tools.append(m('strong','Saved design data'),this.partsButton,this.boardButton,this.downloadButton);
  this.status=m('p','Load a saved KiCad PCB or schematic.');this.status.setAttribute('role','status');this.summary=m('p');
  this.filters=m('div');this.filters.className='kw-bom-tools';this.search=m('input');this.search.type='search';this.search.maxLength=200;this.search.placeholder='Reference, value or footprint';this.search.setAttribute('aria-label','Find an eligible BOM part');this.search.oninput=()=>this.setQuery(this.search.value);
  const grouped=m('label','Group equal value / footprint / population');this.groupInput=m('input');this.groupInput.type='checkbox';this.groupInput.checked=true;this.groupInput.onchange=()=>this.setGrouped(this.groupInput.checked);grouped.append(this.groupInput);this.filters.append(this.search,grouped);
  this.count=m('p');this.count.className='kw-bom-small';this.list=m('div');this.list.className='kw-bom-list';this.list.setAttribute('aria-label','Saved data rows');
  this.pages=m('div');this.pages.className='kw-bom-tools';this.previous=this.button('Previous rows',()=>{this.page--;this.render();});this.next=this.button('Next rows',()=>{this.page++;this.render();});this.pageText=m('span');this.pages.append(this.previous,this.pageText,this.next);
  const details=m('details'),disclosure=m('summary','Source and interpretation limits');this.limits=m('p');this.warnings=m('pre');details.append(disclosure,this.limits,this.warnings);
  this.root.append(style,tools,this.status,this.summary,this.filters,this.count,this.list,this.pages,details);this.host.append(this.root);viewerOwners.set(host,this);this.attachViewer(viewer);this.render();
 }
 button(text,action){const b=this.make('button',text);b.type='button';b.onclick=()=>{try{action();}catch(error){this.fail(error);}};return b;}
 active(){if(this.disposed)throw new Error('BOM viewer is disposed.');}
 emit(type,detail){this.dispatchEvent(new CustomEvent(type,{detail}));}
 fail(error){if(this.disposed)return;this.status.textContent=error.message;this.emit('error',{message:error.message});}
 sourceReady(){return Boolean(this.viewer&&!this.viewer.disposed&&sameSavedSource(viewerSourceValue(this.viewer),this.source)&&this.viewer.path===this.path);}
 attachViewer(viewer){
  this.active();if(viewer&&(!viewer.addEventListener||!viewer.removeEventListener||typeof viewer.selectPart!=='function'))throw new TypeError('Attach a native KiCad viewer.');this.stopViewer?.();this.selectedUUID=null;this.hoveredUUID=null;this.viewer=viewer;
  if(viewer){const ready=()=>{if(this.disposed)return;this.markDrawingHover(null);try{const source=viewerSourceValue(viewer);if(!source||!['pcb','schematic'].includes(viewer.kind)){this.clear();return;}if(!sameSavedSource(source,this.source)||viewer.path!==this.path)this.loadSource(source,{path:viewer.path});else{this.status.textContent=this.bindingLabel();this.render();}}catch(error){this.fail(error);this.render();}},select=()=>{const selection=this.sourceReady()?viewer.getSelection?.():null;this.selectedUUID=selection?.ownerUuid??selection?.uuid??null;if(this.mode==='parts')this.render();};viewer.addEventListener('ready',ready);viewer.addEventListener('select',select);const stopHover=viewer.subscribePartHover?.(uuid=>this.markDrawingHover(this.sourceReady()?uuid:null));this.stopViewer=()=>{stopHover?.();viewer.hoverBomParts?.([]);viewer.removeEventListener('ready',ready);viewer.removeEventListener('select',select);};if(viewerSourceValue(viewer))ready();}
  else this.stopViewer=null;
  if(this.report){this.status.textContent=this.bindingLabel();this.render();}
 }
 markDrawingHover(uuid){
  if(this.hoveredUUID===uuid)return;
  this.hoveredUUID=uuid;
  for(const [node,ids] of this.visibleRows||[])node.classList.toggle('kw-bom-hover',Boolean(uuid&&ids.has(uuid)));
 }
 hoverParts(parts){
  if(this.sourceReady())this.viewer.hoverBomParts?.(parts.slice(0,50).map(part=>part.uuid).filter(uuid=>uuid&&this.uuidCounts.get(uuid)===1));
 }
 bindingLabel(){return preview(this.path,240)+' · '+(this.sourceReady()?'Linked to the same saved source.':'Independent saved-source summary; selection links disabled.');}
 loadSource(source,{path='drawing.kicad_pcb'}={}){
  this.active();const report=buildBOM(savedSourceText(source),{path});this.source=source;this.path=path;this.report=report;this.stats=null;this.page=0;this.selectedUUID=null;
  const partText=p=>[p.reference,p.properties?.Value,p.properties?.Footprint,p.properties?.['Library ID']].join(' ').toLowerCase();
  this.partRows=report.groups.flatMap(g=>g.parts.map(part=>({group:g,parts:[part],search:partText(part)})));
  this.groupRows=report.groups.map(group=>({group,parts:group.parts,search:group.parts.map(partText).join(' ')}));
  this.uuidCounts=new Map();for(const part of report.parts)if(part.uuid)this.uuidCounts.set(part.uuid,(this.uuidCounts.get(part.uuid)||0)+1);
  if(report.sourceKind!=='pcb')this.mode='parts';this.status.textContent=this.bindingLabel();this.render();this.emit('ready',{path,kind:report.sourceKind,total:report.total,groups:report.groups.length});return true;
 }
 getBOM(){this.active();return this.report;}
 getBoardStatistics(){this.active();if(this.report?.sourceKind!=='pcb')return null;if(!this.stats)this.stats=analyzeBoard(savedSourceText(this.source),{path:this.path});return this.stats;}
 setMode(mode){this.active();if(!['parts','board'].includes(mode))throw new TypeError('Choose parts or board.');if(mode==='board'&&this.report?.sourceKind!=='pcb')return false;this.mode=mode;this.page=0;this.render();return true;}
 setQuery(query){this.active();if(typeof query!=='string'||query.length>200)throw new TypeError('Search text is limited to 200 characters.');this.query=query;this.search.value=query;this.page=0;this.render();}
 setGrouped(value){this.active();if(typeof value!=='boolean')throw new TypeError('Choose true or false for grouped rows.');this.grouped=value;this.groupInput.checked=value;this.page=0;this.render();}
 setTheme(theme){this.active();if(!['light','dark'].includes(theme))throw new TypeError('Choose light or dark theme.');this.theme=theme;this.root.dataset.theme=theme;}
 selectPart(part){this.active();if(!this.sourceReady()||!part.uuid||this.uuidCounts.get(part.uuid)!==1)return false;const selected=this.viewer.selectPart(part.uuid,{locate:true});if(selected)this.emit('select',{uuid:part.uuid,reference:part.reference,path:this.path});return selected;}
 render(){
  if(this.disposed)return;const m=this.make;this.viewer?.hoverBomParts?.([]);this.visibleRows=new Map();this.list.replaceChildren();this.partsButton.setAttribute('aria-pressed',String(this.mode==='parts'));this.boardButton.setAttribute('aria-pressed',String(this.mode==='board'));this.boardButton.disabled=this.report?.sourceKind!=='pcb';this.downloadButton.disabled=!this.report;this.filters.hidden=this.mode!=='parts';this.pages.hidden=this.mode!=='parts'||!this.report;
  if(!this.report){this.summary.textContent='';this.count.textContent='';this.limits.textContent='Read-only saved-source data. No edits, solver runs or manufacturing checks.';this.warnings.textContent='';return;}
  const report=this.report;this.summary.textContent=report.total+' saved parts · '+report.fitted+' fitted · '+report.dnp+' DNP · '+report.excluded+' excluded from BOM';this.limits.textContent=report.limits;this.warnings.textContent=report.warnings.slice(0,24).map(v=>preview(v,500)).join('\n');
  if(this.mode==='board'){try{this.renderBoard(this.getBoardStatistics());}catch(error){this.fail(error);}return;}
  const query=this.query.trim().toLowerCase(),rows=(this.grouped?this.groupRows:this.partRows).filter(row=>!query||row.search.includes(query));const pages=Math.max(1,Math.ceil(rows.length/50));this.page=Math.max(0,Math.min(this.page,pages-1));this.previous.disabled=this.page===0;this.next.disabled=this.page+1>=pages;this.pageText.textContent=(this.page+1)+' / '+pages;
  this.count.textContent=rows.length+' matching '+(this.grouped?'groups':'parts')+' · up to 50 rows per page. Group quantities include the whole matching group. Excluded parts are omitted; CSV exports every eligible saved part, including DNP, regardless of this filter.';
  for(const row of rows.slice(this.page*50,this.page*50+50)){
   const node=m('div');node.className='kw-bom-row';if(this.selectedUUID&&row.parts.some(p=>p.uuid===this.selectedUUID))node.className+=' kw-bom-selected';const group=row.group;
   node.append(m('strong',preview(group.value||'No saved value')+' · '+row.parts.length+' × '+(group.populated?'Fitted':'DNP')),m('p',preview(group.footprint||'No saved footprint',240)));
   const ids=new Set(row.parts.map(part=>part.uuid).filter(uuid=>uuid&&this.uuidCounts.get(uuid)===1));this.visibleRows.set(node,ids);
   if(this.hoveredUUID&&ids.has(this.hoveredUUID))node.className+=' kw-bom-hover';
   node.onpointerenter=event=>{if(event.pointerType!=='touch')this.hoverParts(row.parts);};
   node.onpointerleave=()=>this.hoverParts([]);
   const members=m('div');members.className='kw-bom-members';let page=0;
   const show=()=>{members.replaceChildren();for(const part of row.parts.slice(page*25,page*25+25)){const button=this.button('Select '+preview(part.reference||'unnamed',80),()=>this.selectPart(part));button.disabled=!this.sourceReady()||!part.uuid||this.uuidCounts.get(part.uuid)!==1;button.onpointerenter=event=>{if(event.pointerType!=='touch')this.hoverParts([part]);};button.onpointerleave=()=>this.hoverParts(row.parts);members.append(button);}if(page)members.append(this.button('Previous parts',()=>{page--;show();}));if((page+1)*25<row.parts.length)members.append(this.button('More parts',()=>{page++;show();}));};
   if(row.parts.length>1){const expand=m('details');expand.append(m('summary',preview(row.parts.slice(0,8).map(p=>p.reference||'?').join(', '),160)+(row.parts.length>8?' …':'')+' · select a saved part'),members);expand.ontoggle=()=>{if(expand.open)show();};node.append(expand);}else{show();node.append(members);}this.list.append(node);
  }
  if(!rows.length)this.list.append(m('p','No eligible saved BOM parts match this filter.'));
 }
 renderBoard(stats){
  const m=this.make,grid=m('div');grid.className='kw-bom-grid';for(const [label,value]of [['Footprints',stats.footprints],['Pads',stats.pads],['Drilled pads',stats.drilledPads],['Vias',stats.vias],['Saved track length (mm)',number(stats.totalTrackLengthMm)],['Saved thickness (mm)',number(stats.boardThicknessMm)]]){const card=m('div');card.append(m('small',label),m('p',value));grid.append(card);}this.list.append(grid);this.count.textContent='Saved geometry summary · no DRC, copper union, zone refill or placement certification.';this.limits.textContent=stats.limits;this.warnings.textContent=stats.warnings.slice(0,24).map(v=>preview(v,500)).join('\n');
  const lengths=m('details');lengths.append(m('summary','Track length by saved net · '+stats.netTracks.length+' entries'));let page=0;const rows=m('div');rows.className='kw-bom-members';const show=()=>{const availableNets=this.sourceReady()?this.viewer.getNets():[];rows.replaceChildren();for(const net of stats.netTracks.slice(page*50,page*50+50)){const matches=String(net.code)==='0'||net.code==='name:'?[]:availableNets.filter(n=>n.id===this.path+'/net:'+net.code);const button=this.button(preview(net.name,120)+' · '+number(net.lengthMm)+' mm',()=>{if(this.sourceReady()&&matches.length===1)this.viewer.selectNet(matches[0].id,{locate:true});});button.disabled=matches.length!==1;rows.append(button);}if(page)rows.append(this.button('Previous nets',()=>{page--;show();}));if((page+1)*50<stats.netTracks.length)rows.append(this.button('More nets',()=>{page++;show();}));};lengths.ontoggle=()=>{if(lengths.open)show();};lengths.append(rows);this.list.append(lengths);
  const layers=m('details');layers.append(m('summary','Track length by saved layer · '+stats.layerTracks.length+' entries'));for(const layer of stats.layerTracks.slice(0,256))layers.append(m('p',preview(layer.layer,120)+' · '+number(layer.lengthMm)+' mm'));if(stats.layerTracks.length>256)layers.append(m('p','First 256 layers shown; complete data is available through getBoardStatistics().'));this.list.append(layers);
  const zones=m('details');zones.append(m('summary','Saved zone polygon sums · '+stats.zones.length+' zones'));zones.append(m('p','Polygon sums count overlaps repeatedly and do not subtract holes. Invalid polygons are omitted; these are not copper-union areas.'));for(const zone of stats.zones.slice(0,100))zones.append(m('p',preview(zone.name,120)+' · '+number(zone.fillAreaMm2)+' mm² counted saved fill'+(zone.valid?'':' · incomplete/invalid polygons omitted')));if(stats.zones.length>100)zones.append(m('p','First 100 zones shown; complete data is available through getBoardStatistics().'));this.list.append(zones);
 }
 exportCSV(){this.active();if(!this.report)throw new Error('Load saved BOM data first.');return bomToCSV(this.report);}
 downloadCSV(){const text=this.exportCSV(),url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'})),link=this.make('a');link.href=url;link.download='saved-bom.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),0);}
 clear(){this.active();this.source=null;this.path=null;this.report=this.stats=null;this.groupRows=this.partRows=null;this.uuidCounts?.clear();this.selectedUUID=null;this.status.textContent='No saved BOM loaded.';this.render();}
 dispose(){if(this.disposed)return;this.disposed=true;this.stopViewer?.();this.stopViewer=null;this.visibleRows?.clear();this.list.replaceChildren();this.root.replaceChildren();this.uuidCounts?.clear();this.root.remove();this.source=null;this.report=this.stats=this.groupRows=this.partRows=this.viewer=null;this.search.oninput=this.groupInput.onchange=null;viewerOwners.delete(this.host);}
}
