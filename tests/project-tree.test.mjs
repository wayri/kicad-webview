import test from 'node:test';import assert from 'node:assert/strict';
import {ProjectTree,buildProjectHierarchy,loadProjectHierarchy,hierarchyToSVG} from '../src/project-tree.mjs';
const sheet=(name,file,id)=>'(sheet (uuid "'+id+'") (property "Sheetname" "'+name+'") (property "Sheetfile" "'+file+'"))';
const sch=(sheets='')=>'(kicad_sch (version 20250114) (uuid "root") '+sheets+')';
const files=[{path:'main.kicad_sch',source:sch(sheet('Power <stage>','power.kicad_sch','power-uuid')+sheet('Absent','absent.kicad_sch','absent-uuid'))},{path:'power.kicad_sch',source:sch()}];
class Node extends EventTarget{constructor(doc,tag){super();this.ownerDocument=doc;this.tagName=tag?.toUpperCase();this.children=[];this.attributes={};this.style={};this.textContent='';}append(...nodes){for(const n of nodes){n.remove?.();n.parentNode=this;this.children.push(n);}}replaceChildren(...nodes){for(const n of this.children)n.parentNode=null;this.children=[];this.append(...nodes);}remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(n=>n!==this);this.parentNode=null;}setAttribute(k,v){this.attributes[k]=String(v);}getAttribute(k){return this.attributes[k]??null;}}
function fixture(options){const doc={createElement:tag=>new Node(doc,tag)},host=new Node(doc,'div');return {host,tree:new ProjectTree(host,options)};}
test('independent tree renders saved branches, selects exact sheet instances and releases its container',()=>{
 const selected=[],{host,tree}=fixture({onSelect:n=>selected.push(n)});tree.setFiles(files,{root:'main.kicad_sch'});const model=tree.getHierarchy(),root=model.roots[0];assert.equal(root.children[0].name,'Power <stage>');assert.ok(tree.branches.size);tree.collapseAll();assert.ok([...tree.branches.values()].every(b=>b.children.hidden));tree.expandAll();assert.ok([...tree.branches.values()].every(b=>!b.children.hidden));assert.equal(tree.select(root.children[0].id),true);assert.equal(selected[0].path,'power.kicad_sch');assert.equal(tree.select(root.children[1].id),false);model.roots[0].name='changed copy';assert.notEqual(tree.getHierarchy().roots[0].name,'changed copy');assert.throws(()=>new ProjectTree(host),/already/);const button=tree.buttons.get(root.id);tree.dispose();tree.dispose();assert.equal(button.onclick,null);assert.equal(host.children.length,0);new ProjectTree(host).dispose();
});
test('portable SVG escapes source labels and rejects excessive or recursive caller models before replacing a tree',()=>{
 const model=buildProjectHierarchy(files,{root:'main.kicad_sch'}),svg=hierarchyToSVG(model);assert.match(svg,/Power &lt;stage&gt;/);assert.ok(!svg.includes('<stage>'));assert.ok(!/foreignObject|<script|https?:\/\/(?!www\.w3\.org)/.test(svg));assert.match(svg,/absent\.kicad_sch/);
 const f=fixture();f.tree.setHierarchy(model);const bad=structuredClone(model);bad.roots[0].children.push(bad.roots[0]);assert.throws(()=>f.tree.setHierarchy(bad));assert.equal(f.tree.getHierarchy().rootPath,'main.kicad_sch');const oversized={...model,roots:Array(4097).fill(model.roots[0])};assert.throws(()=>hierarchyToSVG(oversized));f.tree.dispose();
});
test('local text/bytes load without network and a rejected replacement preserves the saved diagram',async()=>{
 const original=globalThis.fetch;globalThis.fetch=()=>{throw Error('Network forbidden for local files');};const f=fixture();try{await f.tree.loadFiles(files);assert.equal(f.tree.getHierarchy().rootPath,'main.kicad_sch');await assert.rejects(f.tree.loadFiles([{path:'../escape.kicad_sch',source:sch()}]));assert.equal(f.tree.getHierarchy().rootPath,'main.kicad_sch');const model=await loadProjectHierarchy([{path:'bytes.kicad_sch',bytes:new TextEncoder().encode(sch())}]);assert.equal(model.rootPath,'bytes.kicad_sch');const c=new AbortController();c.abort();await assert.rejects(f.tree.loadFiles(files,{signal:c.signal}),{name:'AbortError'});}finally{globalThis.fetch=original;f.tree.dispose();}
});
test('hosted tree fetches listed schematics only and marks unavailable listed files without following Sheetfile URLs',async()=>{
 const original=globalThis.fetch,requested=[];globalThis.fetch=async input=>{const url=String(input);requested.push(url);if(url.endsWith('/project.json'))return new Response(JSON.stringify({entry:'main.kicad_sch',files:[{path:'main.kicad_sch',url:'main.kicad_sch'},{path:'power.kicad_sch',url:'power.kicad_sch'}]}),{headers:{'content-type':'application/json'}});if(url.endsWith('/main.kicad_sch'))return new Response(sch(sheet('remote','https://unlisted.invalid/sheet.kicad_sch','external')+sheet('Power','power.kicad_sch','power')));return new Response('',{status:404});};
 try{const tree=await loadProjectHierarchy('https://example.test/project.json');assert.equal(tree.roots[0].children[1].status,'error');assert.equal(tree.roots[0].children[0].status,'invalid');assert.ok(requested.every(url=>url.startsWith('https://example.test/')));assert.equal(requested.length,3);}finally{globalThis.fetch=original;}
});
test('superseded and disposed hierarchy loads cannot replace newer local data',async()=>{
 const original=globalThis.fetch;let complete,started;let fetching=new Promise(resolve=>{started=resolve;});globalThis.fetch=()=>new Promise(resolve=>{complete=resolve;started();});const f=fixture();
 try{const old=f.tree.load('https://example.test/old.kicad_sch');await fetching;await f.tree.loadFiles(files);complete(new Response(sch()));assert.equal(await old,false);assert.equal(f.tree.getHierarchy().rootPath,'main.kicad_sch');fetching=new Promise(resolve=>{started=resolve;});const late=f.tree.load('https://example.test/late.kicad_sch');await fetching;f.tree.dispose();complete(new Response(sch()));assert.equal(await late,false);assert.equal(f.host.children.length,0);}finally{globalThis.fetch=original;f.tree.dispose();}
});

test('hierarchy metadata resolution skips PCB downloads and retains failed root schematics',async()=>{
 const original=globalThis.fetch,requested=[];globalThis.fetch=async input=>{const url=String(input);requested.push(url);if(url.endsWith('/main.kicad_sch'))return new Response('',{status:404});if(url.endsWith('/power.kicad_sch'))return new Response(sch());throw Error('Unexpected drawing fetch '+url);};
 try{const model=await loadProjectHierarchy({entry:'main.kicad_pcb',files:[{path:'main.kicad_pcb',url:'https://example.test/main.kicad_pcb'},{path:'main.kicad_sch',url:'https://example.test/main.kicad_sch'},{path:'power.kicad_sch',url:'https://example.test/power.kicad_sch'}]});assert.equal(model.rootPath,'main.kicad_sch');assert.equal(model.roots[0].status,'error');assert.equal(model.files.length,2);assert.equal(requested.length,2);assert.ok(!requested.some(url=>url.endsWith('.kicad_pcb')));}finally{globalThis.fetch=original;}
});
test('direct hierarchy schematics enforce the 256 MiB download budget',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>new Response('',{headers:{'content-length':String(256*1024*1024+1)}});
 try{const model=await loadProjectHierarchy('https://example.test/main.kicad_sch');assert.equal(model.roots[0].status,'error');assert.match(model.files[0].error,/256 MiB/);}finally{globalThis.fetch=original;}
});

test('remote hierarchy reads at most three listed files concurrently and preserves listing order',async()=>{const original=globalThis.fetch;let active=0,peak=0;globalThis.fetch=async()=>{active++;peak=Math.max(active,peak);await new Promise(r=>setTimeout(r,8));active--;return new Response(sch());};try{const files=Array.from({length:8},(_,i)=>({path:'sheet'+i+'.kicad_sch',url:'https://example.test/sheet'+i+'.kicad_sch'}));const model=await loadProjectHierarchy({files,entry:files[0].path});assert.equal(peak,3);assert.deepEqual(model.files.map(f=>f.path),files.map(f=>f.path));}finally{globalThis.fetch=original;}});

test('search finds deeply nested collapsed sheets and preserves expansion and instance selection',()=>{
 const {tree}=fixture();
 const chain=Array.from({length:12},(_,i)=>({
  path:'sheet-'+i+'.kicad_sch',
  source:sch(i<11?'(sheet (uuid "child-'+i+'") (property "Sheetname" "Very long channel name '+(i+1)+'") (property "Sheetfile" "sheet-'+(i+1)+'.kicad_sch"))':'')
 }));
 tree.setFiles(chain,{root:'sheet-0.kicad_sch'});
 const branch=[...tree.branches.values()][1];
 assert.equal(branch.children.hidden,true);
 const before=[...tree.expanded];
 tree.findSheet.value='sheet-11.kicad_sch';
 tree.findSheet.oninput();
 assert.equal(tree.buttons.size,1);
 const [id,button]=[...tree.buttons][0];
 assert.match(button.title,/Very long channel name 11.*sheet-11.kicad_sch/);
 button.onclick();
 assert.equal(tree.selectedId,id);
 assert.deepEqual([...tree.expanded],before);
 tree.findSheet.value='';
 tree.findSheet.oninput();
 assert.equal(tree.buttons.get(id).getAttribute('aria-pressed'),'true');
 assert.equal([...tree.branches.values()][1].children.hidden,true);
 tree.dispose();
});
