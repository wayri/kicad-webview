/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
const {readFileSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {runInNewContext}=require('node:vm');
const {join,resolve}=require('node:path');
const {parse}=require('../engine/design-diff.js');
const {build}=require('../engine/pcb-renderer.js');

const root=resolve(__dirname,'..');
const [input=join(root,'fixtures/kero-encoder/Encoder.kicad_pcb'),revision='HEAD']=process.argv.slice(2);
if(!/^(HEAD|[a-f\d]{7,40})$/i.test(revision))throw Error('Choose HEAD or an exact commit hash.');
const fixture=readFileSync(input);
const design=build(parse(fixture.toString('utf8')),input);
const file='engine/owned-canvas.js';
const before=execFileSync('git',['show',revision+':'+file],{cwd:root,encoding:'utf8'});
const after=readFileSync(join(root,file),'utf8');

function measure(renderer) {
 let callback,nextFrame=0,rasterPasses=0,bitmapCopies=0;
 const none=()=>{},settings={drawImage(){bitmapCopies++;}};
 const context=new Proxy(settings,{get:(obj,key)=>obj[key]||none});
 const style=()=>({setProperty:none});
 const element=()=>({style:style(),hidden:false,width:800,height:600,getContext:()=>context,
  getBoundingClientRect:()=>({width:800,height:600,left:0,top:0}),setAttribute:none,
  addEventListener:none,removeEventListener:none,remove:none});
 const host={append:none,getBoundingClientRect:element().getBoundingClientRect};
 const world={EventTarget,CustomEvent,document:{createElement:element},devicePixelRatio:1,
  ResizeObserver:class {observe(){} disconnect(){}},
  KiCadMotionWebGL:{MAX_PIXELS:16000000},
  requestAnimationFrame:fn=>(callback=fn,++nextFrame),cancelAnimationFrame:()=>{callback=undefined;}};
 runInNewContext(renderer,world,{filename:file});
 const viewer=world.KiCadOwnedCanvas.mount(host,{pcb:true,dark:true});
 viewer.setDocument(design,input);
 viewer.viewport.camera.zoom=7;
 viewer.viewport.camera.center={x:66.5,y:64.5};
 viewer.draw();
 bitmapCopies=0;
 const draw=viewer.drawGeometry.bind(viewer);
 viewer.drawGeometry=(...args)=>{rasterPasses++;return draw(...args);};
 viewer.wheelMotion=true;
 const frames=[];
 for(let frame=0;frame<24;frame++){
  viewer.viewport.camera.center.x+=0.08;
  const start=performance.now();
  viewer.requestDraw();
  callback();
  frames.push(performance.now()-start);
 }
 const gesture={frames:frames.length,rasterPasses,bitmapCopies,medianMs:percentile(frames,.5),p95Ms:percentile(frames,.95)};
 const start=performance.now();
 viewer.draw();
 const settledRedrawMs=+(performance.now()-start).toFixed(3);
 viewer.dispose();
 return {...gesture,settledRedrawMs};
}

function percentile(raw,fraction){
 const values=raw.slice().sort((a,b)=>a-b);
 return +values[Math.ceil(values.length*fraction)-1].toFixed(3);
}

const samples={baseline:[],candidate:[]};
measure(before);measure(after);
for(let trial=0;trial<5;trial++){
 const order=trial%2?[['candidate',after],['baseline',before]]:[['baseline',before],['candidate',after]];
 for(const [profile,renderer] of order)samples[profile].push(measure(renderer));
}
const summary=Object.fromEntries(Object.entries(samples).map(([key,runs])=>{
 const [first]=runs;
 return [key,{frames:first.frames,rasterPasses:first.rasterPasses,bitmapCopies:first.bitmapCopies,
  medianFrameCpuMs:percentile(runs.map(r=>r.medianMs),.5),medianOfP95CpuMs:percentile(runs.map(r=>r.p95Ms),.5),
  medianSettledCpuMs:percentile(runs.map(r=>r.settledRedrawMs),.5)}];
}));
console.log(JSON.stringify({
 fixture:require('node:path').basename(input),sha256:createHash('sha256').update(fixture).digest('hex'),
 sourceBytes:fixture.byteLength,primitives:design.primitives.length,baseline:revision,iterations:5,
 runtime:process.version,profile:'800x600 DPR 1, 24 small pan steps, Canvas2D stubs; no GPU or pixel timing',summary
},null,2));
