import assert from 'node:assert/strict';
import test from 'node:test';
import {attachReviewPanel} from '../src/review-panel.mjs';
import {markerKey,parseReview} from '../src/review-data.mjs';
import {analysisSourceHash} from '../src/analysis-results.mjs';
import {createStandaloneHTML} from '../src/standalone-html.mjs';

const board='board.kicad_pcb', sheet='child.kicad_sch';
const notes=[
 {id:'1',text:'First pad comment',anchor:{file:board,position:{x:10,y:10}}},
 {id:'2',text:'Second pad comment',anchor:{file:board,position:{x:10,y:10}},state:'resolved'},
 {id:'3',text:'Look at clearance',anchor:{path:sheet,view:'schematic',instancePath:'/sheet2',area:{x:20,y:20,width:4,height:6}}},
 {id:'4',text:'Look at assembly',anchor:{path:board,view:'3d',position:{x:30,y:20}}},
 {id:'5',text:'General project context'},
 {id:'6',text:'Missing drawing',anchor:{file:'absent.kicad_sch',position:{x:1,y:1}}}
];

class Node {
 constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.value='';this.textContent='';}
 setAttribute(key,value){this.attrs[key]=value;}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(n=>n!==this);this.parentNode=null;}
 append(...items){for(const node of items){node.remove();node.parentNode=this;this.children.push(node);}}
 replaceChildren(...items){for(const child of this.children)child.parentNode=null;this.children=[];this.append(...items);}
 getBoundingClientRect(){return {left:0,top:0,width:600,height:600};}
 focus(){this.focused=true;}
}
function find(node, match){
 if(match(node))return node;
 for(const child of node.children){const found=find(child,match);if(found)return found;}
}
const next=()=>new Promise(resolve=>setImmediate(resolve));
const byClass=(node,className)=>find(node,n=>n.className===className);
const byText=(node,text)=>find(node,n=>n.textContent===text);

function fakeViewer() {
 const surface=new Node('surface'),stage=new Node('stage');
 surface.append(stage);
 const sources=[{path:board,source:'saved PCB'},{path:sheet,source:'saved schematic'}];
 const viewer=Object.assign(new EventTarget(),{
  surface,stage,host:{ownerDocument:{createElement:tag=>new Node(tag)}},
  disposed:false,path:board,view:'pcb',source:sources[0].source,project:{files:sources},generation:1,
  camera:{center:{x:1,y:2},zoom:4,flipped:false},moves:[],selected:[],
  renderer:{viewport:{camera:{world_to_screen:p=>p}},projectAnchor:({position})=>position,
    focusReviewPoint(p){viewer.moves.push(p);return true;}},
  async openFile(path,{instancePath,signal}){
   if(signal.aborted)return false;
   this.generation++;this.path=path;this.source=sources.find(s=>s.path===path).source;this.view=path===board?'pcb':'schematic';
   this.textInstancePath=instancePath;this.stage.replaceChildren();this.dispatchEvent(new Event('ready'));return true;
  },
  async setView(view,{signal}){if(signal.aborted)return false;this.generation++;this.view=view;this.dispatchEvent(new Event('ready'));return true;},
  getCamera(){return this.camera;},setCamera(state){this.camera=state;this.moves.push(state.center);},
  selectObject(uuid){this.selected.push(uuid);return true;},getParts(){return [];},selectNet(){return false;}
 });
 return viewer;
}

test('review imports legacy comments and hash-bound handoffs, and marks invalid locations unavailable',async()=>{
 const digest=await analysisSourceHash('saved PCB');
 const parsed=parseReview({format:'pocket-kiview-review-handoff',version:1,
  scope:{ref:'main',repository:'owner/project'},sources:[{path:board,sha256:digest}],
  comments:[{...notes[0],anchor:{...notes[0].anchor,ref:'main',repository:'owner/project'}},
   {...notes[2],anchor:{...notes[2].anchor,path:'https://third-party.invalid/a.kicad_sch'}}]});
 assert.equal(parsed.comments[0].anchor.sha256,digest);
 assert.equal(parsed.comments[0].anchor.view,'pcb');
 assert.equal(parsed.comments[1].unavailable,true);
 assert.deepEqual(parseReview(parsed),parsed);
 assert.equal(parseReview({schemaVersion:1,annotations:notes}).comments.length,notes.length);
 assert.equal(markerKey(parseReview(notes).comments[0].anchor),markerKey(parseReview(notes).comments[1].anchor));
});

test('marker scope clears without altering camera or draft and review links switch among the three views',async()=>{
 const viewer=fakeViewer();
 const sent=[];
 const review=attachReviewPanel(viewer,{review:notes,open:true,send:message=>{sent.push(message);return {id:'7',...message};}});
 const panel=byClass(viewer.surface,'wv-review-panel'),markers=byClass(viewer.stage,'wv-review-markers');
 assert.equal(markers.children.length,1);
 const draft=find(panel,n=>n.tagName==='textarea');
 draft.value='Draft survives';
 const initial=viewer.camera;
 markers.children[0].onclick();
 assert.ok(byText(panel,'First pad comment'));
 assert.ok(byText(panel,'Second pad comment'));
 assert.equal(byText(panel,'General project context'),undefined);
 byText(panel,'See all comments').onclick();
 assert.equal(viewer.camera,initial);
 assert.equal(draft.value,'Draft survives');
 assert.ok(byText(panel,'General project context'));
 assert.ok(byText(panel,'Location unavailable'));
 const go=label=>find(panel,n=>n.className==='wv-review-location'&&n.textContent.includes(label)).onclick();
 go('Schematic');await next();
 assert.equal(viewer.path,sheet);assert.equal(viewer.textInstancePath,'/sheet2');
 assert.deepEqual(viewer.camera.center,{x:22,y:23});
 go('3D');await next();
 assert.equal(viewer.view,'3d');assert.deepEqual(viewer.moves.at(-1),{x:30,y:20});
 go('PCB Layout');await next();
 assert.equal(viewer.view,'pcb');assert.deepEqual(viewer.camera.center,{x:10,y:10});
 const form=find(panel,n=>n.tagName==='form');
 await form.onsubmit({preventDefault(){}});
 assert.deepEqual(sent,[{text:'Draft survives',severity:'info',anchor:null}]);
 assert.equal(draft.value,'');
 assert.ok(byText(panel,'Draft survives'));
 review.dispose();
 assert.equal(byClass(viewer.surface,'wv-review-panel'),undefined);
});

test('wrong source hash blocks focus and read-only review renders without a composer',async()=>{
 const viewer=fakeViewer();
 attachReviewPanel(viewer,{review:[{...notes[0],anchor:{...notes[0].anchor,sha256:'f'.repeat(64)}}],open:true});
 const panel=byClass(viewer.surface,'wv-review-panel');
 assert.equal(find(panel,n=>n.tagName==='form'),undefined);
 byClass(panel,'wv-review-location').onclick();
 await next();
 for(let i=0;i<8&&!byText(panel,'Location unavailable in this saved drawing.');i++)await next();
 assert.equal(viewer.moves.length,0);
 assert.ok(byText(panel,'Location unavailable in this saved drawing.'));
 viewer.dispatchEvent(new Event('dispose'));
});

test('standalone review ships escaped data and preserves its offline network policy',()=>{
 const html=createStandaloneHTML({viewerScript:'/* full viewer */',licenseText:'MPL-2.0',
  files:[{path:board,bytes:new Uint8Array([65])}],review:[{id:'a',text:'</script><script>alert(1)</script>'}]});
 assert.match(html,/attachReviewPanel/);
 assert.match(html,/reviewPanel\.setReview/);
 assert.match(html,/connect-src 'none'/);
 assert.ok(!html.includes('</script><script>alert'));
});

test('a superseded location stops before it focuses a new drawing',async()=>{
 const viewer=fakeViewer(), originalOpen=viewer.openFile;
 let queued;
 viewer.openFile=async function(path,options){
  await new Promise(resolve=>{queued=resolve;});
  return originalOpen.call(this,path,options);
 };
 attachReviewPanel(viewer,{review:notes,open:true});
 const panel=byClass(viewer.surface,'wv-review-panel');
 const click=view=>find(panel,n=>n.className==='wv-review-location'&&n.textContent.includes(view)).onclick();
 click('Schematic');
 assert.equal(typeof queued,'function');
 click('PCB Layout');
 queued();
 await next();
 assert.equal(viewer.path,board);
 assert.deepEqual(viewer.moves,[{x:10,y:10}]);
});

test('the Comments toggle opens and closes a read-only panel',()=>{
 const viewer=fakeViewer();
 attachReviewPanel(viewer,{review:notes});
 const panel=byClass(viewer.surface,'wv-review-panel'),toggle=byClass(viewer.stage,'wv-review-toggle');
 assert.equal(panel.hidden,true);
 toggle.onclick();
 assert.equal(panel.hidden,false);
 assert.ok(byText(panel,'General project context'));
 toggle.onclick();
 assert.equal(panel.hidden,true);
});
