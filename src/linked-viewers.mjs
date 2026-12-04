/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
// Cross-selection follows saved identities; 3D peers frame parts independently.
const active=viewer=>!viewer.disposed&&typeof viewer.source==='string'&&viewer.source.length>0;
const sameDrawing=(a,b)=>active(a)&&active(b)&&a.kind===b.kind&&a.path===b.path&&a.source===b.source;
const sameProject=(a,b)=>active(a)&&active(b)&&Boolean(a.project&&b.project&&(a.project===b.project||(a.project.files&&b.project.files&&a.project.files===b.project.files)));
const leafNet=name=>{const raw=String(name||'').trim();if(!raw||/^Unnamed network\b/i.test(raw))return '';const s=raw.replace(/^\/+/,'');const i=s.lastIndexOf('/');return i>=0?s.slice(i+1):s;};

/** Find the saved board part named by a selection without copying the part list. */
export function selectedPart(viewer,selected){
 if(!selected)return null;
 const ids=[selected.ownerUuid,selected.parent?.uuid,selected.uuid,selected.id].filter(value=>typeof value==='string'&&value);
 if(!ids.length)return null;
 const fast=!Object.hasOwn(viewer,'getParts')&&viewer.inspector?.fastLookup;
 const matches=fast?fast.partByIds(ids):viewer.getParts().filter(part=>ids.includes(part.uuid));
 return matches.length===1?matches[0]:null;
}

const instanceSymbol=(instance,uuid)=>instance.replace(/\/$/,'')+'/'+uuid;

/** An exact saved symbol UUID relationship, with sheet occurrence disambiguation. */
export function linkedPart(source,target,selected){
 const part=selectedPart(source,selected);
 if(!part)return null;
 const fast=!Object.hasOwn(target,'getParts')&&target.inspector?.fastLookup;
 const byUuid=id=>fast?fast.partByIds([id]):target.getParts().filter(candidate=>candidate.uuid===id);
 let related;
 if(source.kind==='pcb'&&target.kind==='schematic'&&part.schematicUuid){
  if(target.textInstancePath&&part.schematicPath&&part.schematicPath!==instanceSymbol(target.textInstancePath,part.schematicUuid))return null;
  related=byUuid(part.schematicUuid);
 }else if(source.kind==='schematic'&&target.kind==='pcb'&&part.uuid){
  const parts=fast?null:target.getParts();
  if(source.textInstancePath){
   const path=instanceSymbol(source.textInstancePath,part.uuid);
   const exact=fast?.partsBySchematicPath?fast.partsBySchematicPath(path):(parts||target.getParts()).filter(candidate=>candidate.schematicPath===path);
   if(exact.length)return exact.length===1?exact[0]:null;
  }
  related=fast?fast.partsBySchematicUuid(part.uuid):parts.filter(candidate=>candidate.schematicUuid===part.uuid);
  if(source.textInstancePath&&related.some(candidate=>candidate.schematicPath))return null;
 }else if(sameDrawing(source,target)&&part.uuid){
  related=byUuid(part.uuid);
 }else return null;
 return related.length===1?related[0]:null;
}

function matchCrossDomainNet(sourceNetName,targetNets){
 if(typeof sourceNetName!=='string'||!sourceNetName||/^Unnamed network\b/i.test(sourceNetName))return null;
 const exact=targetNets.filter(n=>n.name===sourceNetName);
 if(exact.length===1)return exact[0];
 const stripped=sourceNetName.startsWith('/')?sourceNetName.slice(1):'/'+sourceNetName;
 const rootEquiv=targetNets.filter(n=>n.name===stripped);
 if(rootEquiv.length===1)return rootEquiv[0];
 const leaf=leafNet(sourceNetName);
 if(!leaf)return null;
 const byLeaf=targetNets.filter(n=>leafNet(n.name)===leaf);
 return byLeaf.length===1?byLeaf[0]:null;
}

function linkedNet(source,target,selected,options={}){
 const same=sameDrawing(source,target);
 const cross=!same&&source.kind!==target.kind&&['pcb','schematic'].includes(source.kind)&&['pcb','schematic'].includes(target.kind)&&(sameProject(source,target)||Boolean(options?.crossDomainNets));
 if(!same&&!cross)return null;
 const name=selected.netName||selected.net;
 const sFast=!Object.hasOwn(source,'getNets')&&source.inspector?.fastLookup,tFast=!Object.hasOwn(target,'getNets')&&target.inspector?.fastLookup;
 if(sFast&&tFast){
  const byId=(selected.kind==='net'||selected.type==='net')&&typeof selected.id==='string'&&selected.id?sFast.netById(selected.id):null;
  const byName=!byId&&typeof name==='string'?sFast.netsByName(name):[];
  const sourceNet=byId||(byName.length===1?byName[0]:null);
  if(!sourceNet)return null;
  if(same&&typeof sourceNet.id==='string'&&sourceNet.id){const exact=tFast.netById(sourceNet.id);if(exact)return exact;}
  const names=tFast.netsByName(sourceNet.name);
  if(names.length===1)return names[0];
  return cross?matchCrossDomainNet(sourceNet.name,target.getNets()):null;
 }
 const sourceNets=source.getNets(),targetNets=target.getNets();
 const byId=(selected.kind==='net'||selected.type==='net')&&typeof selected.id==='string'&&selected.id?sourceNets.filter(net=>net.id===selected.id):[];
 const byName=typeof name==='string'?sourceNets.filter(net=>net.name===name):[];
 const sourceNet=byId.length===1?byId[0]:byName.length===1?byName[0]:null;
 if(!sourceNet)return null;
 if(same){
  const matches=typeof sourceNet.id==='string'&&sourceNet.id?targetNets.filter(net=>net.id===sourceNet.id):[];
  if(matches.length===1)return matches[0];
 }
 const names=targetNets.filter(net=>net.name===sourceNet.name);
 if(names.length===1)return names[0];
 return cross?matchCrossDomainNet(sourceNet.name,targetNets):null;
}

/** Apply one saved selection to a loaded peer; returns object/part/net/clear or null. */
export function linkSelection(source,target,item,options={}){
 if(source===target||!active(source)||!active(target))return null;
 if(item===null){target.clearSelection();return 'clear';}
 if(!item||typeof item!=='object')return null;
 const objectKind=String(item.kind||item.type||'').toLowerCase();
 if(sameDrawing(source,target)&&typeof target.selectObject==='function'&&['pad','pin','segment','track','arc','via','zone'].includes(objectKind)){
  const id=objectKind==='pin'?(item.pinNumber!==undefined?item.ownerUuid:undefined):item.uuid;
  if(typeof id==='string'&&id&&target.selectObject(id,{locate:target.view==='3d'&&['pad','pin'].includes(objectKind),...(item.pinNumber!==undefined?{pinNumber:item.pinNumber}:{})}))return 'object';
 }
 const netSelection=item.kind==='net'||item.type==='net';
 const part=netSelection?null:linkedPart(source,target,item);
 if(part)return target.selectPart(part.id,{locate:target.view==='3d'})?'part':null;
 const net=linkedNet(source,target,item,options);
 return net&&target.selectNet(net.id||net.name,{locate:false})?'net':null;
}

/** Link 2–8 explicitly supplied KiCadViewer instances. Owns only listeners. */
export function linkViewers(viewers,{enabled=true,crossDomainNets=false}={}){
 if(!Array.isArray(viewers)||viewers.length<2||viewers.length>8||new Set(viewers).size!==viewers.length)throw new TypeError('Link 2 to 8 distinct viewer instances.');
 const methods=['addEventListener','removeEventListener','getParts','getNets','selectPart','selectNet','clearSelection'];
 if(viewers.some(viewer=>!viewer||viewer.disposed||methods.some(name=>typeof viewer[name]!=='function')))throw new TypeError('Choose active KiCadViewer instances.');
 const members=[...viewers],group=new EventTarget();let disposed=false,guard=false,linked=Boolean(enabled);
 const stops=[];
 const emit=(type,detail)=>group.dispatchEvent(new CustomEvent(type,{detail}));
 const select=(source,event)=>{
  if(disposed||guard||!linked||!active(source))return;
  const detail=event.detail;
  if(!detail||!Object.hasOwn(detail,'item')||detail.path!==undefined&&detail.path!==source.path||detail.view!==undefined&&detail.view!==source.view)return;
  const item=detail.item===null?null:source.getSelection?.()||detail.item;
  guard=true;
  try{
   for(const target of members){
    if(disposed||!linked)break;
    if(target===source||!active(target))continue;
    try{
     const kind=linkSelection(source,target,item,{crossDomainNets});
     if(kind&&!disposed&&linked)emit('link',{source,target,kind});
    }catch(error){if(!target.disposed)emit('linkerror',{source,target,error});}
   }
  }finally{guard=false;}
 };
 for(const viewer of members){const listener=event=>select(viewer,event);viewer.addEventListener('select',listener);stops.push(()=>viewer.removeEventListener('select',listener));}
 Object.defineProperty(group,'enabled',{get:()=>linked&&!disposed});
 group.setEnabled=value=>{if(disposed)throw new Error('Linked viewers have been disposed.');linked=Boolean(value);};
 group.dispose=()=>{if(disposed)return;disposed=true;linked=false;for(const stop of stops)stop();stops.length=0;members.length=0;};
 return group;
}
