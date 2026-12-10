const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const core=require('../engine/owned-canvas.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≈ ${b}`);
test('camera round-trips mm and preserves coordinates with back-side flip',()=>{
  const c=new core.Camera(800,600);c.bbox={x:10,y:20,w:100,h:80};
  for(const flip of [false,true]){c.flipped=flip;const p={x:42,y:71};const result=c.screen_to_world(c.world_to_screen(p));near(result.x,p.x);near(result.y,p.y);}
});

test('2D buffers retain phone detail and bound high-DPI tablet allocations',()=>{
 assert.deepEqual(core.canvasViewport(390,844,3),{ratio:3,width:1170,height:2532});
 for(const [w,h,dpr]of [[2560,1600,3],[1600,2560,3],[12000,100,4],[100,12000,4]]){const plan=core.canvasViewport(w,h,dpr);assert.ok(plan.width*plan.height<=8000000);assert.ok(plan.width<=8192&&plan.height<=8192);assert.ok(plan.ratio<=dpr);}
 assert.equal(core.canvasViewport(800,600,Infinity).ratio,1);
});

test('saved text mirror and back-side viewing combine once around the text origin',()=>{
 for(const mirrored of [false,true])for(const flipped of [false,true]){const {canvas,operations}=runtime();canvas.viewport.camera.flipped=flipped;operations.length=0;canvas.paint({type:'text',x:10,y:20,text:'R2',mirrored,angle:30});const scales=operations.filter(op=>op[0]==='scale'&&op[1]===-1);assert.equal(scales.length,mirrored!==flipped?1:0);assert.ok(operations.findIndex(op=>op[0]==='translate')<operations.findIndex(op=>op[0]==='fillText'));}
});

test('mirrored left and right anchored text stays visible at viewport edges on either board view',()=>{
 for(const flipped of [false,true])for(const align of ['left','right']){
  const {canvas}=runtime();canvas.viewport.camera.zoom=10;canvas.viewport.camera.flipped=flipped;
  canvas.ctx.measureText=()=>({actualBoundingBoxLeft:align==='left'?0:80,actualBoundingBoxRight:align==='left'?80:0,actualBoundingBoxAscent:5,actualBoundingBoxDescent:5});
  const text={type:'text',x:align==='left'?15:-5,y:5,text:'R27',align,mirrored:true},view={x:0,y:0,w:10,h:10};
  assert.equal(canvas.inView(text,view),true,'mirrored glyphs cross the view even when the anchor is outside');
  const plain={...text,mirrored:false};assert.equal(canvas.inView(plain,view),false,'the unmirrored glyphs extend away from the view');
  const box=canvas.textBounds(text);assert.ok(align==='left'?box.x<10:box.x+box.w>0);canvas.dispose();
 }
});

test('unchanged resize avoids canvas reallocation and disposal releases geometry and backing pixels',()=>{
 const {canvas,element}=runtime(3);let writes=0,width=element.width,height=element.height;
 Object.defineProperty(element,'width',{get:()=>width,set:value=>{writes++;width=value;},configurable:true});Object.defineProperty(element,'height',{get:()=>height,set:value=>{writes++;height=value;},configurable:true});
 canvas.resize();canvas.resize();assert.equal(writes,0);
 const p={type:'circle',x:0,y:0,r:1,uuid:'pad',ownerUuid:'owner'};canvas.setDocument({primitives:[p],layers:[]},'board.kicad_pcb');canvas.setNetNames([{name:'GND',primitives:[p]}]);canvas.dispose();
 assert.equal(element.width*element.height,1);assert.equal(canvas.primitives.length,0);assert.equal(canvas.design,null);assert.equal(canvas.ownedGeometry.size,0);assert.equal(canvas.netNames.size,0);assert.equal(canvas.handlers.length,0);const count=writes;canvas.dispose();canvas.resize();assert.equal(writes,count);
});
test('three-point arc chooses the sweep that contains its middle point',()=>{
  const a=core.arcThrough({x:1,y:0},{x:0,y:1},{x:-1,y:0});near(a.x,0);near(a.y,0);near(a.r,1);assert.equal(a.ccw,false);
  assert.equal(core.arcThrough({x:0,y:0},{x:1,y:1},{x:2,y:2}),null);
  const p={type:'arc',start:{x:1,y:0},mid:{x:0,y:1},end:{x:-1,y:0},width:.2};
  assert.equal(core.hitPrimitive(p,{x:0,y:1},.01),true);assert.equal(core.hitPrimitive(p,{x:0,y:-1},.01),false);
});
test('picking uses shape geometry, tolerances and excludes frame and drill holes',()=>{
  const pad={type:'pad',points:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],fill:true};
  assert.equal(core.hitPrimitive(pad,{x:1,y:1},0),true);assert.equal(core.hitPrimitive(pad,{x:3,y:1},.1),false);
  assert.equal(core.hitPrimitive({...pad,frame:true},{x:1,y:1},0),false);assert.equal(core.hitPrimitive({...pad,hole:true},{x:1,y:1},0),false);
  assert.equal(core.hitPrimitive({type:'line',points:[{x:0,y:0},{x:10,y:0}],width:1},{x:5,y:.6},.2),true);
});
test('fit bounds exclude worksheet and include physical track width',()=>{
 const b=core.bounds([{type:'line',points:[{x:10,y:20},{x:30,y:20}],width:2},{type:'line',points:[{x:0,y:0},{x:297,y:210}],frame:true}]);assert.deepEqual(b,{x:9,y:19,w:22,h:2});
});
test('text culling uses rendered metrics, keeps crossing and rotated labels, and caches measurements by zoom and flip',()=>{
 const {canvas}=runtime();let measurements=0;
 canvas.ctx.measureText=()=>{measurements++;return {actualBoundingBoxLeft:80,actualBoundingBoxRight:80,actualBoundingBoxAscent:10,actualBoundingBoxDescent:10};};
 canvas.viewport.camera.zoom=10;
 const view={x:0,y:0,w:10,h:10},outside={type:'text',x:100,y:100,text:'outside'},crossing={type:'text',x:15,y:5,text:'crossing'},rotated={type:'text',x:5,y:15,text:'rotated',angle:90};
 assert.equal(canvas.inView(outside,view),false);assert.equal(canvas.inView(crossing,view),true);assert.equal(canvas.inView(rotated,view),true);
 canvas.inView(outside,view);assert.equal(measurements,3);
 canvas.viewport.camera.zoom=20;assert.equal(canvas.inView(crossing,view),false);assert.equal(measurements,4);
 canvas.viewport.camera.flipped=true;canvas.inView(crossing,view);assert.equal(measurements,5);
 assert.equal(crossing.text,'crossing');canvas.dispose();
});
test('multiline text and minimum pixel font remain visible, with safe fallback for missing metrics',()=>{
 const {canvas}=runtime();canvas.viewport.camera.zoom=1;
 canvas.ctx.measureText=()=>({actualBoundingBoxLeft:100,actualBoundingBoxRight:0,actualBoundingBoxAscent:8,actualBoundingBoxDescent:8});
 const p={type:'text',x:80,y:20,text:'A\nB',size:20,minPixelSize:40,fontWidth:40};
 assert.equal(canvas.inView(p,{x:0,y:0,w:10,h:10}),true);
 canvas.primitives=[p];canvas.ctx.measureText=()=>({width:10});assert.equal(canvas.inView(p,{x:1000,y:1000,w:1,h:1}),true);
 canvas.dispose();
});
test('measured label culling reduces paint work without changing layer, net, source or picking state',()=>{
 const {canvas}=runtime();canvas.ctx.measureText=()=>({actualBoundingBoxLeft:20,actualBoundingBoxRight:20,actualBoundingBoxAscent:10,actualBoundingBoxDescent:10});
 const visible={type:'text',x:5,y:5,text:'R1',size:1.27,layer:'F.Cu',uuid:'r1'},outside={...visible,x:1000,uuid:'outside'},hiddenLayer={...visible,layer:'B.Cu',uuid:'back'};
 const before=JSON.stringify([visible,outside,hiddenLayer]);canvas.primitives=[visible,outside,hiddenLayer];canvas.visibleLayers=new Set(['F.Cu']);canvas.viewport.camera.bbox={x:0,y:0,w:10,h:10};
 const painted=[];canvas.paint=(p,style)=>painted.push({p,style});canvas.setNetHighlight({primitives:[visible]});canvas.drawGeometry();
 assert.deepEqual(painted.map(x=>x.p),[visible]);assert.equal(painted[0].style.opacity,1);assert.ok(painted[0].style.color);
 assert.equal(canvas.query({x:5,y:5})[0],visible);assert.equal(JSON.stringify([visible,outside,hiddenLayer]),before);
 canvas.viewport.camera.flipped=true;painted.length=0;canvas.drawGeometry();assert.deepEqual(painted.map(x=>x.p),[visible]);canvas.dispose();
});
function runtime(dpr=1,extra={}){
  const operations=[],listeners=new Map(),ctx=new Proxy({},{get:(obj,key)=>obj[key]||((...args)=>operations.push([key,...args])),set:(obj,key,value)=>{obj[key]=value;return true;}});
  const element={style:{},setAttribute(){},addEventListener:(key,fn)=>listeners.set(key,fn),removeEventListener(){},getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:800,height:600}),remove(){},setPointerCapture(){},hasPointerCapture:()=>false};
  const host={append(){},getBoundingClientRect:element.getBoundingClientRect};
  let created=false;const env={EventTarget,CustomEvent,document:{createElement:()=>{if(!created){created=true;return element;}return {...element,style:{}};}},devicePixelRatio:dpr,ResizeObserver:class{observe(){}disconnect(){}},module:{exports:{}},...extra};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../engine/owned-canvas.js'),'utf8'),env);
  const canvas=env.KiCadOwnedCanvas.mount(host,{pcb:true,dark:true});return{canvas,element,operations,listeners};
}

test('object categories distinguish copper, graphics, text and drill ownership',()=>{
 for(const [primitive,category]of [
  [{kind:'pad',type:'polygon',fill:true},'pads'],[{kind:'drill',objectCategory:'pads'},'pads'],
  [{kind:'via',type:'circle',fill:true},'vias'],[{kind:'drill',objectCategory:'vias'},'vias'],
  [{kind:'track',type:'line'},'tracks'],[{kind:'arc',type:'arc'},'arcs'],
  [{kind:'fp_text',type:'text'},'texts'],[{kind:'zone',type:'polygon',fill:true},'fills'],
  [{kind:'zone-outline',type:'polygon'},'polygons'],[{kind:'gr_poly',fill:true},'regions'],
  [{kind:'gr_poly',fill:false},'polygons'],[{kind:'gr_rect',fill:true},'fills'],
  [{kind:'fp_line',type:'line'},'graphics'],[{kind:'worksheet',frame:true},null]
 ])assert.equal(core.objectCategory(primitive),category);
});
test('object filters compose with source hiding, layer flags, picking and neutral geometry without changing the camera',()=>{
 const {canvas}=runtime(),pad={type:'pad',kind:'pad',ownerUuid:'fp',uuid:'pad',layer:'F.Cu',fill:true,points:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}]},hole={...pad,kind:'drill',hole:true,objectCategory:'pads'},hit={...pad,kind:'footprint-hit',uuid:'fp',fill:false,opacity:0};
 const back={type:'text',kind:'fp_text',layer:'B.SilkS',uuid:'back',x:5,y:5,text:'back'},edge={type:'line',kind:'gr_line',layer:'Edge.Cuts',uuid:'edge',points:[{x:10,y:10},{x:20,y:10}]},sourceHidden={...pad,uuid:'hidden',hidden:true};
 const primitives=[pad,hole,hit,back,edge,sourceHidden],source=JSON.stringify(primitives);canvas.setDocument({primitives,layers:['F.Cu','B.SilkS','Edge.Cuts']},'board');
 const camera=canvas.cameraState(),painted=[];canvas.paint=p=>painted.push(p);canvas.setObjectVisibility({hiddenTypes:['pads'],side:'top'});
 assert.ok(!painted.includes(pad));assert.ok(!painted.includes(hole));assert.ok(!painted.includes(back));assert.ok(painted.includes(edge));assert.equal(canvas.query({x:1,y:1}).length,0);assert.equal(canvas.geometryVisible(sourceHidden),false);assert.equal(canvas.geometryVisible(hit),false);assert.deepEqual(canvas.cameraState(),camera);
 canvas.setObjectVisibility({side:'bottom'});assert.equal(canvas.geometryVisible(pad),false);assert.equal(canvas.geometryVisible(back),true);assert.equal(canvas.geometryVisible(edge),true);
 canvas.setObjectVisibility();assert.equal(canvas.query({x:1,y:1})[0],pad);canvas.visibleLayers.delete('F.Cu');assert.equal(canvas.query({x:1,y:1}).length,0);assert.equal(JSON.stringify(primitives),source);canvas.dispose();
});

test('zone fill and outline toggles independently control drawing and picking without changing source',()=>{
 const {canvas}=runtime();
 const polygon={type:'polygon',points:[{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}],layer:'F.Cu',uuid:'z'};
 const fill={...polygon,kind:'zone',fill:true},outline={...polygon,kind:'zone-outline',fill:false,width:.15};
 const edge={type:'line',points:[{x:20,y:20},{x:30,y:20}],layer:'Edge.Cuts',uuid:'edge'};
 canvas.setDocument({primitives:[fill,outline,edge],layers:['F.Cu','Edge.Cuts']},'board');
 canvas.viewport.camera.bbox={x:-2,y:-2,w:40,h:40};
 const painted=[];canvas.paint=p=>painted.push(p);canvas.setZoneVisibility({filled:false});
 assert.ok(!painted.includes(fill));assert.ok(painted.includes(outline));assert.ok(painted.includes(edge));
 assert.ok(!canvas.query({x:5,y:5}).includes(fill));assert.ok(canvas.query({x:0,y:5}).includes(outline));
 painted.length=0;canvas.setZoneVisibility({filled:true,outlines:false});
 assert.ok(painted.includes(fill));assert.ok(!painted.includes(outline));assert.ok(canvas.query({x:5,y:5}).includes(fill));
 assert.ok(!canvas.query({x:0,y:5}).includes(outline));assert.equal(fill.fill,true);assert.equal(outline.fill,false);
 painted.length=0;canvas.setZoneVisibility({filled:false,outlines:false});assert.ok(painted.includes(edge));assert.ok(!painted.includes(fill)&&!painted.includes(outline));
 canvas.dispose();
});
test('gesture snapshots are coalesced, capped, reused and released',()=>{
 let frame,timer,painted=0,created=0,scheduled=0,disposed=0;const snapshots=[],{transform}=require('../engine/motion-webgl.js');
 class Motion{constructor(){created++;this.gl={MAX_TEXTURE_SIZE:1,getParameter:()=>4096};}upload(snapshot,saved){snapshots.push(snapshot);this.saved=saved;}show(current){return Boolean(transform(this.saved,current));}hide(){}dispose(){disposed++;}}
 const {canvas,listeners,element}=runtime(3,{KiCadMotionWebGL:{Motion,MAX_PIXELS:16000000},requestAnimationFrame:fn=>(frame=fn,++scheduled),cancelAnimationFrame:()=>{frame=null;},setTimeout:fn=>(timer=fn,1),clearTimeout:()=>{timer=null;}});
 const primitives=Array.from({length:5000},(_,i)=>({type:'circle',x:i%100,y:Math.floor(i/100),r:.2,layer:'F.Cu'}));
 canvas.paint=()=>painted++;canvas.setDocument({primitives,layers:['F.Cu']},'large.kicad_pcb');painted=0;
 const down={button:2,clientX:400,clientY:300,pointerId:1,preventDefault(){}};
 const move=(x,y)=>listeners.get('pointermove')({clientX:x,clientY:y,pointerId:1});
 listeners.get('pointerdown')(down);assert.equal(painted,0);assert.equal(created,0);assert.equal(scheduled,0);
 let frames=0;canvas.addEventListener('kicad:viewframe',()=>frames++);
 for(let i=1;i<=20;i++)move(400+i,310);
 assert.equal(scheduled,1);assert.equal(painted,0);assert.equal(created,0);frame();
 const [snapshot]=snapshots;
 assert.equal(created,1);assert.ok(snapshot.width*snapshot.height<=4000000);assert.ok(snapshot.width*snapshot.height>3900000);assert.ok(painted>0);
 assert.equal(canvas.motionActive,true);assert.equal(element.style.opacity,'0');assert.equal(frames,1);
 painted=0;move(430,310);frame();assert.equal(painted,0);assert.equal(snapshots.length,1);
 const camera=canvas.cameraState();listeners.get('pointerup')({pointerId:1});assert.equal(painted,0);frame();
 assert.equal(canvas.motionActive,false);assert.equal(element.style.opacity,'');assert.ok(painted>0);assert.deepEqual(canvas.cameraState(),camera);
 let resized=0;
 for(const key of ['width','height']){let value=snapshot[key];Object.defineProperty(snapshot,key,{get:()=>value,set:next=>{resized++;value=next;}});}
 painted=0;listeners.get('wheel')({clientX:400,clientY:300,deltaY:-10,preventDefault(){}});assert.equal(painted,0);frame();
 assert.equal(canvas.motionActive,true);assert.equal(snapshots.length,2);assert.equal(snapshots[1],snapshot);assert.equal(resized,0);
 timer();assert.equal(canvas.motionActive,true);frame();assert.equal(canvas.motionActive,false);
 canvas.dispose();assert.equal(disposed,1);assert.equal(snapshot.width*snapshot.height,1);assert.equal(canvas.motionSnapshot,null);assert.equal(canvas.motionTimer,null);
});

test('WebGL wheel bursts coalesce on animation frames and draw exact geometry immediately',()=>{
 let frame,timers=0,scheduled=0;
 const {canvas,listeners}=runtime(1,{
   requestAnimationFrame:fn=>(frame=fn,++scheduled),cancelAnimationFrame:()=>{frame=null;},
   setTimeout:()=>{timers++;return 1;},
 });
 const painted=[];
 canvas.webgl={dispose(){}};
 canvas.drawWebGL=moving=>{painted.push({moving,camera:canvas.cameraState()});return true;};
 const wheel=deltaY=>listeners.get('wheel')({clientX:400,clientY:300,deltaY,preventDefault(){}});
 wheel(-15);wheel(-30);
 assert.equal(scheduled,1);
 const first=canvas.cameraState();
 frame();
 assert.deepEqual(painted,[{moving:false,camera:first}]);
 wheel(15);
 const final=canvas.cameraState();
 frame();
 assert.deepEqual(painted.at(-1),{moving:false,camera:final});
 assert.equal(timers,0);
 assert.equal(canvas.wheelMotion,false);
 canvas.dispose();
});

test('small WebGL layouts paint the leading wheel event and coalesce the rest at the latest camera',()=>{
 let frame,now=0,scheduled=0;
 const {canvas,listeners}=runtime(1,{
   performance:{now:()=>now},requestAnimationFrame:fn=>(frame=fn,++scheduled),
   cancelAnimationFrame:()=>{frame=null;},
 });
 canvas.setDocument({primitives:[{type:'circle',x:0,y:0,r:1,layer:'F.Cu'}],layers:['F.Cu']},'small.kicad_pcb');
 const painted=[];
 canvas.webgl={dispose(){}};
 canvas.drawWebGL=moving=>{painted.push({moving,camera:canvas.cameraState()});return true;};
 const wheel=()=>listeners.get('wheel')({clientX:400,clientY:300,deltaY:-10,preventDefault(){}});
 wheel();
 assert.deepEqual(painted,[{moving:false,camera:canvas.cameraState()}]);
 assert.equal(scheduled,0);
 now=4;wheel();
 now=7;wheel();
 assert.equal(scheduled,1);
 now=16;frame();
 assert.equal(painted.length,2);
 assert.deepEqual(painted.at(-1),{moving:false,camera:canvas.cameraState()});
 now=17;wheel();
 assert.equal(scheduled,2,'Coalesce a wheel event immediately after a frame paint');
 assert.equal(painted.length,2);
 canvas.dispose();
});

test('large WebGL layouts use measured draw cost to choose the wheel path',()=>{
 let frame,now=0,cost=3,paints=0;
 const {canvas,listeners}=runtime(1,{
   performance:{now:()=>now},requestAnimationFrame:fn=>(frame=fn,1),cancelAnimationFrame:()=>{frame=null;},
 });
 canvas.primitives=new Array(6000).fill({type:'circle',x:0,y:0,r:1,layer:'F.Cu'});
 canvas.webgl={dispose(){}};
 canvas.drawWebGL=moving=>{assert.equal(moving,false);paints++;now+=cost;return true;};
 const wheel=()=>listeners.get('wheel')({clientX:400,clientY:300,deltaY:-10,preventDefault(){}});
 wheel();
 assert.equal(paints,0,'An unmeasured large board starts on animation frames');
 frame();
 now=20;
 cost=15;
 wheel();
 assert.equal(paints,2,'The fast measured frame enables direct redraw');
 now=40;
 wheel();
 assert.equal(paints,2,'An expensive draw sends subsequent work back to animation frames');
 frame();
 assert.equal(paints,3);
 canvas.dispose();
});

test('dense motion previews bound context painting while preserving saved picks and selected detail',()=>{
 let frame,timer,created=0,scheduled=0,labels=0;
 class Motion{constructor(){created++;}}
 const {canvas,listeners,element}=runtime(3,{KiCadMotionWebGL:{Motion,MAX_PIXELS:16000000},requestAnimationFrame:fn=>(frame=fn,++scheduled),
   cancelAnimationFrame:()=>{frame=null;},setTimeout:fn=>(timer=fn,1),clearTimeout:()=>{timer=null;}});
 const copper=Array.from({length:20000},(_,i)=>({type:'circle',x:i%200/3,y:Math.floor(i/200)/3,r:.1,layer:'F.Cu',uuid:`pad-${i}`,kind:'pad',fill:true}));
 const highlight=copper[1],pick=copper[18];
 const owner='selected-part',selection={...copper[3],kind:'footprint-hit',uuid:owner,ownerUuid:owner},child={...copper[3],uuid:'part-pad',ownerUuid:owner};
 const outline={type:'line',points:[{x:0,y:0},{x:67,y:0}],layer:'Edge.Cuts'};
 const text={type:'text',text:'Saved legend',x:10,y:10,layer:'F.Cu'};
 const zone={type:'polygon',kind:'zone',fill:true,points:[{x:1,y:1},{x:4,y:1},{x:4,y:4}],layer:'F.Cu'};
 const primitives=[...copper,selection,child,outline,text,zone],painted=[];
 canvas.paint=p=>painted.push(p);canvas.drawNetNames=()=>labels++;
 canvas.setDocument({primitives,layers:['F.Cu','Edge.Cuts']},'dense.kicad_pcb');
 canvas.viewport.camera.bbox={x:-10,y:-10,w:90,h:60};canvas.selected=selection;canvas.setNetHighlight({primitives:[highlight]});
 painted.length=0;labels=0;
 listeners.get('pointerdown')({button:2,clientX:400,clientY:300,pointerId:1,preventDefault(){}});
 for(let i=1;i<=20;i++)listeners.get('pointermove')({clientX:400+i,clientY:300,pointerId:1});
 assert.equal(scheduled,1);assert.equal(painted.length,0);frame();
 assert.equal(element.style.opacity,'');assert.equal(created,0);assert.equal(canvas.motionSnapshot,null);
 assert.ok(painted.filter(p=>p.uuid?.startsWith('pad-')&&p!==highlight).length<=2800);assert.ok(painted.includes(highlight));
 assert.ok(painted.includes(selection));assert.ok(painted.includes(child));assert.ok(painted.includes(outline));
 assert.ok(!painted.includes(text));assert.ok(!painted.includes(zone));assert.equal(labels,0);
 const hits=canvas.query(pick,1);assert.equal(hits[0],pick);
 painted.length=0;listeners.get('pointerup')({pointerId:1});assert.equal(painted.length,0);frame();
 assert.equal(painted.length,primitives.length);assert.ok(painted.includes(text));assert.ok(painted.includes(zone));assert.equal(labels,1);
 assert.deepEqual(canvas.query(pick,1),hits);
 painted.length=0;listeners.get('wheel')({clientX:400,clientY:300,deltaY:-10,preventDefault(){}});assert.equal(painted.length,0);frame();
 assert.equal(created,0);assert.equal(labels,1);assert.ok(painted.length<=2804);timer();frame();assert.equal(labels,2);
 canvas.dispose();
});

test('WebGL initialization failure restores a visible CPU drawing',()=>{
 let frame;class Motion{constructor(){throw Error('GPU disabled');}}
 const {canvas,listeners,element}=runtime(1,{KiCadMotionWebGL:{Motion,MAX_PIXELS:16000000},requestAnimationFrame:fn=>(frame=fn,1),cancelAnimationFrame(){}});
 canvas.setDocument({primitives:Array.from({length:4096},()=>({type:'circle',x:0,y:0,r:1,layer:'F.Cu'})),layers:['F.Cu']},'board.kicad_pcb');
 listeners.get('pointerdown')({button:2,clientX:400,clientY:300,pointerId:1,preventDefault(){}});listeners.get('pointermove')({clientX:410,clientY:300,pointerId:1});frame();
 assert.equal(canvas.motionFailed,true);assert.equal(canvas.motionActive,false);assert.equal(element.style.opacity,'');canvas.dispose();
});

test('lost gesture context releases its snapshot and schedules a visible CPU frame',()=>{
 let frame,painted=0,disposed=0;
 class Motion{constructor(){this.gl={MAX_TEXTURE_SIZE:1,getParameter:()=>4096};}upload(snapshot,saved){this.saved=saved;}show(){return true;}hide(){}dispose(){disposed++;}}
 const {canvas,listeners,element}=runtime(1,{KiCadMotionWebGL:{Motion,MAX_PIXELS:16000000},requestAnimationFrame:fn=>(frame=fn,1),cancelAnimationFrame(){}});
 canvas.paint=()=>painted++;
 canvas.setDocument({primitives:Array.from({length:4096},()=>({type:'circle',x:0,y:0,r:1,layer:'F.Cu'})),layers:['F.Cu']},'board.kicad_pcb');
 listeners.get('pointerdown')({button:2,clientX:400,clientY:300,pointerId:1,preventDefault(){}});listeners.get('pointermove')({clientX:410,clientY:300,pointerId:1});frame();
 const {motionSnapshot:snapshot,motion}=canvas;assert.equal(canvas.motionActive,true);
 painted=0;motion.onLost();assert.equal(painted,0);assert.equal(disposed,1);assert.equal(snapshot.width*snapshot.height,1);
 assert.equal(canvas.motionFailed,true);assert.equal(canvas.motion,null);assert.equal(element.style.opacity,'');frame();assert.ok(painted>0);
 canvas.dispose();assert.equal(disposed,1);
});

test('large-board indexing preserves paint and pick results while narrowing local searches',()=>{
 const {canvas}=runtime(),primitives=[];
 for(let y=0;y<100;y++)for(let x=0;x<100;x++)primitives.push({type:'circle',x:x*10,y:y*10,r:1,width:.2,fill:true,uuid:`pad-${x}-${y}`,kind:'pad',layer:x%2?'B.Cu':'F.Cu'});
 primitives.splice(300,0,{type:'line',points:[{x:-100,y:25},{x:1100,y:25}],width:1,uuid:'crossing',layer:'F.Cu'});
 primitives.push({type:'text',text:'Unbounded label',x:2000,y:2000,uuid:'label'}, {type:'arc',start:{x:30,y:20},mid:{x:20,y:30},end:{x:10,y:20},width:.2,uuid:'arc',layer:'F.Cu'});
 canvas.setDocument({layers:['F.Cu','B.Cu'],primitives},'large.kicad_pcb');
 const view={x:10,y:10,w:40,h:40};canvas.viewport.camera.bbox=view;
 const candidates=canvas.candidates(view);assert.ok(candidates.length<100,`local search returned ${candidates.length} of ${primitives.length}`);
 assert.ok(canvas.spatialIndex.references<=1000000);
 const painted=[];canvas.paint=p=>painted.push(p);
 for(const focused of [null,'F.Cu']){
  canvas.focusedLayer=focused;canvas.layerFocusMode='isolate';painted.length=0;canvas.draw();
  const expected=primitives.filter(p=>!p.hidden&&canvas.inView(p,canvas.viewport.camera.bbox)&&(!p.layer||canvas.visibleLayers.has(p.layer))&&(!focused||p.layer===focused||p.hole||p.layer==='Edge.Cuts'));
  assert.deepEqual(painted,expected);
  for(const at of [{x:20,y:20},{x:25,y:25},{x:20,y:30},{x:2000,y:2000}]){
   const indexed=canvas.query(at);const search=canvas.candidates;canvas.candidates=()=>primitives;
   const linear=canvas.query(at);canvas.candidates=search;assert.deepEqual(Array.from(indexed),Array.from(linear));
  }
 }
});

test('primitive replacement and append rebuild the index; visibility toggles do not lose geometry',()=>{
 const {canvas}=runtime(),primitives=Array.from({length:600},(_,i)=>({type:'circle',x:i*10,y:0,r:1,fill:true,uuid:`p${i}`,hidden:i===0,layer:'F.Cu'}));
 canvas.setDocument({layers:['F.Cu'],primitives},'board.kicad_pcb');canvas.candidates({x:0,y:0,w:5,h:5});primitives[0].hidden=false;
 assert.equal(canvas.query({x:0,y:0})[0],primitives[0]);
 const added={type:'circle',x:-100,y:0,r:1,fill:true,uuid:'added',layer:'F.Cu'};primitives.push(added);assert.equal(canvas.query({x:-100,y:0})[0],added);
 canvas.primitives=primitives.map(p=>({...p,x:p.x+100}));assert.equal(canvas.query({x:0,y:0})[0].uuid,'added');
});
test('owned redraw clears the full physical buffer at fractional browser scaling',()=>{
  for(const dpr of [.5,.75,1,1.25,2]){const view=runtime(dpr);view.canvas.draw();assert.deepEqual(view.operations[0],['setTransform',1,0,0,1,0,0]);assert.deepEqual(view.operations[1],['fillRect',0,0,Math.round(800*dpr),Math.round(600*dpr)]);assert.deepEqual(view.operations[2],['setTransform',dpr,0,0,dpr,0,0]);}
});

test('multiple highlights form a union; isolate retains board outline and bright mode preserves context opacity',()=>{
 const {canvas}=runtime(),a={type:'circle',x:1,y:1,r:1,layer:'F.Cu'},b={type:'circle',x:5,y:5,r:1,layer:'F.Cu'},other={type:'circle',x:9,y:9,r:1,layer:'F.Cu'},edge={type:'line',points:[{x:0,y:0},{x:10,y:0}],layer:'Edge.Cuts'};
 canvas.setDocument({layers:['F.Cu','Edge.Cuts'],primitives:[a,b,other,edge]},'board.kicad_pcb');const painted=[];canvas.paint=(p,style)=>painted.push({p,style});
 canvas.viewport.camera.bbox={x:-3,y:-3,w:16,h:16};
 canvas.viewport.camera.bbox={x:-3,y:-3,w:16,h:16};
 canvas.setNetHighlights([{primitives:[a]},{primitives:[b]}],{mode:'isolate'});canvas.draw();assert.deepEqual(painted.map(x=>x.p),[edge,a,b]);assert.equal(canvas.netPrimitives.size,2);
 painted.length=0;canvas.setNetHighlights([{primitives:[a,b]}],{mode:'bright'});canvas.draw();assert.equal(painted.find(x=>x.p===other).style.opacity,1);assert.ok(painted.find(x=>x.p===a).style.color);
 canvas.setNetHighlights([]);assert.equal(canvas.netHighlight,null);assert.equal(canvas.netPrimitives.size,0);
});
test('viewport culling skips offscreen copper but keeps crossing geometry and text',()=>{
 const {canvas}=runtime(),inside={type:'circle',x:10,y:10,r:1,layer:'F.Cu'},outside={...inside,x:1000},crossing={type:'line',points:[{x:-100,y:10},{x:100,y:10}],layer:'F.Cu'},text={type:'text',text:'Wide label',x:1000,y:10};
 canvas.setDocument({layers:['F.Cu'],primitives:[inside,outside,crossing,text]},'board.kicad_pcb');canvas.viewport.camera.bbox={x:0,y:0,w:20,h:20};const painted=[];canvas.paint=p=>painted.push(p);canvas.draw();assert.deepEqual(painted,[inside,crossing,text]);assert.equal(canvas.inView(inside,canvas.viewport.camera.bbox),true);
});
test('viewport culling skips offscreen copper but keeps crossing geometry and text',()=>{
 const {canvas}=runtime(),inside={type:'circle',x:10,y:10,r:1,layer:'F.Cu'},outside={...inside,x:1000},crossing={type:'line',points:[{x:-100,y:10},{x:100,y:10}],layer:'F.Cu'},text={type:'text',text:'Wide label',x:1000,y:10};
 canvas.setDocument({layers:['F.Cu'],primitives:[inside,outside,crossing,text]},'board.kicad_pcb');canvas.viewport.camera.bbox={x:0,y:0,w:20,h:20};const painted=[];canvas.paint=p=>painted.push(p);canvas.draw();assert.deepEqual(painted,[inside,crossing,text]);assert.equal(canvas.inView(inside,canvas.viewport.camera.bbox),true);
});
test('pointer zoom preserves the mm point under the cursor and hidden layers cannot be picked',()=>{
  const {canvas,listeners}=runtime();canvas.setDocument({page:{width:297,height:210},layers:['F.Cu'],primitives:[{type:'circle',x:25,y:30,r:2,fill:true,uuid:'part',layer:'F.Cu'}]},'board.kicad_pcb');
  const c=canvas.viewport.camera,p={x:170,y:220},before=c.screen_to_world(p);listeners.get('wheel')({clientX:p.x,clientY:p.y,deltaY:-80,preventDefault(){}});const after=c.screen_to_world(p);near(after.x,before.x);near(after.y,before.y);
  assert.equal(canvas.query({x:25,y:30}).length,1);canvas.visibleLayers.delete('F.Cu');assert.equal(canvas.query({x:25,y:30}).length,0);
});
test('selection emits owned object identity and disposal releases observer/canvas listeners',()=>{
  const {canvas}=runtime();let item;canvas.addEventListener('kicad:select',e=>item=e.detail.item);
  canvas.select({primitive:{type:'circle',x:1,y:2,r:1},context:{uuid:'pad-1',parent:{uuid:'footprint-1'}}});assert.equal(item.uuid,'pad-1');assert.equal(item.parent.uuid,'footprint-1');canvas.dispose();
});

test('board fitting and full-sheet fitting switch the paper without fitting hidden geometry',()=>{
 const {canvas}=runtime(),edge={type:'line',points:[{x:10,y:20},{x:40,y:20}],layer:'Edge.Cuts'},frame={type:'line',points:[{x:0,y:0},{x:297,y:210}],frame:true},hidden={type:'circle',x:900,y:900,r:5,hidden:true,uuid:'hidden'};
 canvas.setDocument({page:{width:297,height:210},layers:['Edge.Cuts'],primitives:[edge,frame,hidden]},'board.kicad_pcb');
 assert.equal(canvas.paperVisible,false);assert.equal(canvas.query({x:900,y:900}).length,0);assert.ok(canvas.viewport.camera.center.x<100);
 canvas.zoom_to_page();assert.equal(canvas.paperVisible,true);near(canvas.viewport.camera.center.x,148.5);near(canvas.viewport.camera.center.y,105);
 canvas.zoom_to_board();assert.equal(canvas.paperVisible,false);near(canvas.viewport.camera.center.x,25);
});
test('net highlight respects layer visibility, dims unrelated copper and preserves drill holes',()=>{
 const {canvas}=runtime(),pad={type:'circle',x:20,y:30,r:1,uuid:'pad',layer:'F.Cu'},other={...pad,uuid:'other',x:30},back={...pad,uuid:'back',layer:'B.Cu'},hole={...pad,uuid:'hole',hole:true},hidden={...pad,uuid:'hidden',hidden:true};
 canvas.setDocument({layers:['F.Cu','B.Cu'],primitives:[pad,other,back,hole,hidden]},'board.kicad_pcb');canvas.visibleLayers.delete('B.Cu');
 const painted=[];canvas.paint=(p,style)=>painted.push({p,style});canvas.setNetHighlight({primitives:[pad,back]});canvas.draw();
 assert.deepEqual(painted.map(item=>item.p.uuid),['other','pad','hole']);assert.equal(painted[1].style.color,'#ffe18b');assert.equal(painted[0].style.opacity,.045);assert.equal(painted[0].style.color,'#87919d');assert.equal(painted[2].style.opacity,1);
 painted.length=0;canvas.setNetHighlight({primitives:[pad]},{isolate:true});canvas.draw();assert.deepEqual(painted.map(item=>item.p.uuid),['pad','hole']);
 canvas.setNetHighlight(null);painted.length=0;canvas.draw();assert.equal(painted.find(item=>item.p===other).style.opacity,1);
});

test('schematic net highlight contrasts with white paper and retains readable surrounding geometry',()=>{
 const {canvas}=runtime();canvas.pcb=false;canvas.dark=false;const pin={type:'line',points:[{x:1,y:1},{x:4,y:1}],uuid:'pin'},wire={...pin,uuid:'wire'};canvas.primitives=[pin,wire];
 const painted=[];canvas.paint=(p,style)=>painted.push(style);canvas.setNetHighlight({primitives:[pin]});canvas.draw();assert.equal(painted[0].color,'#006ca8');assert.equal(painted[1].opacity,.38);assert.equal(painted[1].color,'#8b919a');
});

 test('layer focus dims context, prioritizes focused picking and isolate excludes other copper',()=>{
 const {canvas}=runtime();const f={type:'circle',x:10,y:10,r:2,fill:true,uuid:'front',layer:'F.Cu'},b={...f,uuid:'back',layer:'B.Cu'},edge={type:'line',points:[{x:0,y:0},{x:30,y:0}],layer:'Edge.Cuts'},hole={...f,uuid:'hole',hole:true};
 canvas.setDocument({layers:['F.Cu','B.Cu','Edge.Cuts'],primitives:[f,b,edge,hole]},'board.kicad_pcb');const before=[...canvas.visibleLayers];
 assert.equal(canvas.focusLayer('B.Cu'),true);assert.equal(canvas.query({x:10,y:10})[0].uuid,'back');const painted=[];canvas.paint=(p,style)=>painted.push({p,style});canvas.draw();assert.equal(painted.find(x=>x.p===f).style.opacity,.18);assert.equal(painted.find(x=>x.p===b).style.opacity,1);
 canvas.focusLayer('B.Cu','isolate');painted.length=0;canvas.draw();assert.deepEqual(painted.map(x=>x.p.uuid).filter(Boolean),['back','hole']);assert.deepEqual(canvas.query({x:10,y:10}).map(x=>x.uuid),['back']);canvas.restoreLayers();assert.deepEqual([...canvas.visibleLayers],before);assert.equal(canvas.focusedLayer,null);
 });
 test('layer presets restore the original view across consecutive focus and preset changes',()=>{const {canvas}=runtime();canvas.setDocument({layers:['F.Cu','In1.Cu','B.Cu','F.SilkS','B.SilkS','Edge.Cuts'],primitives:[]},'board.kicad_pcb');const initial=[...canvas.visibleLayers];canvas.layerPreset('copper');assert.deepEqual([...canvas.visibleLayers],['F.Cu','In1.Cu','B.Cu','Edge.Cuts']);canvas.focusLayer('F.SilkS');canvas.layerPreset('back');assert.deepEqual([...canvas.visibleLayers],['B.Cu','B.SilkS','Edge.Cuts']);canvas.restoreLayers();assert.deepEqual([...canvas.visibleLayers],initial);assert.equal(canvas.layerPreset('unknown'),false);assert.equal(canvas.focusLayer('unknown'),false);canvas.layerPreset('none');assert.equal(canvas.visibleLayers.size,0);canvas.restoreLayers();assert.deepEqual([...canvas.visibleLayers],initial);});
 test('fit layer uses only its drawable geometry and ignores worksheet, hidden and other layers',()=>{const {canvas}=runtime();canvas.setDocument({layers:['F.Cu','B.Cu'],primitives:[{type:'circle',x:20,y:30,r:1,layer:'F.Cu'},{type:'circle',x:900,y:900,r:2,layer:'B.Cu'},{type:'circle',x:800,y:800,r:2,layer:'F.Cu',hidden:true}]},'board.kicad_pcb');canvas.focusLayer('F.Cu');assert.equal(canvas.fitLayer(),true);near(canvas.viewport.camera.center.x,20);near(canvas.viewport.camera.center.y,30);assert.equal(canvas.paperVisible,false);canvas.focusLayer('B.Cu');canvas.primitives=[];assert.equal(canvas.fitLayer(),false);canvas.setDocument({layers:['F.Cu'],primitives:[]},'next.kicad_pcb');assert.equal(canvas.focusedLayer,null);assert.equal(canvas.layerSnapshot,null);});

 test('ruler grid spacing coarsens at low zoom and rejects unsafe pitch values',()=>{const {canvas,operations}=runtime();canvas.grid=true;canvas.gridPitch=.25;canvas.viewport.camera.zoom=40;canvas.draw();const dots=operations.filter(op=>op[0]==='fillRect'&&op[3]===1&&op[4]===1);assert.ok(dots.length>0);assert.ok(dots.length<=20000);for(const pitch of [-1,0,Infinity,NaN]){canvas.gridPitch=pitch;assert.doesNotThrow(()=>canvas.draw());}});

test('canvas click forwards Ctrl, Shift and Command additive-selection intent',()=>{
 const {canvas,listeners}=runtime();canvas.setDocument({primitives:[],layers:['F.Cu']},'board.kicad_pcb');let detail;canvas.addEventListener('kicad:select',event=>detail=event.detail);
 for(const modifier of ['ctrlKey','shiftKey','metaKey']){listeners.get('click')({clientX:10,clientY:20,[modifier]:true});assert.equal(detail.multi,true);}
 listeners.get('click')({clientX:10,clientY:20});assert.equal(detail.multi,false);
});

test('net-class draw colors leave source primitives unchanged and yield to selection highlighting',()=>{
 const {canvas}=runtime(),p={type:'circle',x:10,y:10,r:1,layer:'F.Cu',kind:'pad',color:'#ff0000'},painted=[];canvas.setDocument({layers:['F.Cu'],primitives:[p]},'board.kicad_pcb');canvas.paint=(primitive,style)=>painted.push(style.color);canvas.netClassColors=new Map([[p,'rgba(0,150,220,1)']]);canvas.draw();assert.equal(painted.at(-1),'rgba(0,150,220,1)');assert.equal(p.color,'#ff0000');
 canvas.setNetHighlight({primitives:[p]});canvas.draw();assert.equal(painted.at(-1),'#ffe18b');canvas.setNetHighlight(null);canvas.netClassColors=new Map();canvas.draw();assert.equal(painted.at(-1),null);
});


test('touch picking radius expands in screen pixels and respects hidden and isolated layers',()=>{
 const {canvas}=runtime();const front={type:'line',kind:'track',uuid:'front',layer:'F.Cu',points:[{x:0,y:0},{x:20,y:0}],width:.1},back={...front,uuid:'back',layer:'B.Cu',points:[{x:0,y:1},{x:20,y:1}]};
 canvas.setDocument({layers:['F.Cu','B.Cu'],primitives:[front,back]},'board.kicad_pcb');canvas.viewport.camera.zoom=10;
 assert.equal(canvas.query({x:10,y:1.3}).length,1);assert.equal(canvas.query({x:10,y:1.3},14).length,2);
 canvas.visibleLayers.delete('B.Cu');assert.deepEqual(canvas.query({x:10,y:1.3},14).map(p=>p.uuid),['front']);canvas.visibleLayers.add('B.Cu');canvas.focusedLayer='B.Cu';canvas.layerFocusMode='isolate';assert.deepEqual(canvas.query({x:10,y:1.3},14).map(p=>p.uuid),['back']);canvas.dispose();
});

test('net label overlay follows hidden layers, zone visibility and isolated net selection',()=>{
 const {canvas,operations}=runtime();
 const front={kind:'track',type:'line',layer:'F.Cu',width:1,points:[{x:-10,y:0},{x:10,y:0}]};
 const back={...front,layer:'B.Cu',points:[{x:-10,y:4},{x:10,y:4}]};
 canvas.setDocument({primitives:[front,back],layers:['F.Cu','B.Cu']},'board');canvas.viewport.camera.center.set(0,0);canvas.viewport.camera.zoom=30;
 canvas.setNetNames([{name:'FRONT',primitives:[front]},{name:'BACK',primitives:[back]}]);canvas.showNetNames=true;
 const drawn=()=>operations.filter(o=>o[0]==='fillText').map(o=>o[1]);
 operations.length=0;canvas.drawNetNames();assert.deepEqual(drawn(),['FRONT','BACK']);
 operations.length=0;canvas.visibleLayers.delete('B.Cu');canvas.drawNetNames();assert.deepEqual(drawn(),['FRONT']);
 operations.length=0;canvas.visibleLayers.add('B.Cu');canvas.setNetHighlights([{primitives:[back]}],{mode:'isolate'});canvas.drawNetNames();assert.deepEqual(drawn(),['BACK']);
 operations.length=0;canvas.showNetNames=false;canvas.drawNetNames();assert.deepEqual(drawn(),[]);canvas.dispose();
});

test('close-zoom pad labels retain terminal identity and bounded readable scaling',()=>{
 const camera=new core.Camera(1200,800);camera.center={x:0,y:0};camera.zoom=50;
 const pad={kind:'pad',type:'pad',uuid:'p1',ownerUuid:'u1',layer:'F.Cu',name:'1',pinNumber:'1',pinName:'OUT',padCenter:{x:0,y:0},padWidth:2,padHeight:1,r:.5,x:0,y:0};
 const before=JSON.stringify(pad),labels=core.netLabels([[pad,'VCC'],[{...pad,layer:'B.Cu'},'VCC']],camera);
 assert.equal(labels.length,1);assert.equal(labels[0].text,'1 OUT\nVCC');assert.ok(labels[0].size>=9&&labels[0].size<=18);assert.equal(JSON.stringify(pad),before);
 camera.zoom=5;assert.equal(core.netLabels([[pad,'VCC']],camera).length,0);
 camera.zoom=1000;assert.equal(core.netLabels([[pad,'VCC']],camera)[0].size,18);
});

test('terminal-only canvas picking excludes bodies, traces and text without terminal identity',()=>{
 const {canvas}=runtime();canvas.viewport.camera.zoom=20;canvas.visibleLayers=new Set(['F.Cu']);
 const body={type:'polygon',kind:'footprint',uuid:'u1',fill:true,layer:'F.Cu',points:[{x:0,y:0},{x:3,y:0},{x:3,y:3},{x:0,y:3}]};
 const pad={type:'pad',kind:'pad',uuid:'p1',ownerUuid:'u1',name:'1',pinNumber:'1',layer:'F.Cu',x:1,y:1,r:.3,fill:true};canvas.primitives=[body,pad];
 canvas.setSelectionMode('pin');assert.deepEqual(canvas.query({x:1,y:1}),[pad]);assert.deepEqual(canvas.query({x:2,y:2}),[]);
 canvas.setSelectionMode('all');assert.equal(canvas.query({x:2,y:2})[0],body);canvas.dispose();
});

test('label traversal stops at the cap and leaves saved pad geometry untouched',()=>{
 const camera=new core.Camera(20000,20000);camera.center={x:0,y:0};camera.zoom=20;
 let visited=0;const pads=Array.from({length:500},(_,i)=>({kind:'pad',type:'pad',uuid:String(i),ownerUuid:'owner',layer:'F.Cu',pinNumber:'1',padCenter:{x:(i%25)*5-60,y:Math.floor(i/25)*5-40},padWidth:2,padHeight:2,points:[{x:0,y:0},{x:1,y:0},{x:1,y:1}]}));
 const source=JSON.stringify(pads);function* entries(){for(const p of pads){visited++;yield [p,''];}}
 const labels=core.netLabels(entries(),camera,300);assert.equal(labels.length,300);assert.ok(visited<=301);assert.equal(JSON.stringify(pads),source);
 const fallback={...pads[0],uuid:'fallback',padCenter:undefined,padWidth:undefined,padHeight:undefined,points:[{x:-1,y:-1},{x:1,y:-1},{x:1,y:1},{x:-1,y:1}]};
 assert.equal(core.netLabels([[fallback,'']],camera).length,1);
});
test('highlight union honors live mutable members and the 200-net cap',()=>{
 const {canvas}=runtime(),a={},b={},c={};const members=[a],nets=[{primitives:members},...Array.from({length:199},()=>({primitives:[]})),{primitives:[c]}];
 canvas.setNetHighlights(nets);assert.equal(canvas.highlightCount,200);assert.equal(canvas.netPrimitives.has(a),true);assert.equal(canvas.netPrimitives.has(c),false);
 members.push(b);canvas.setNetHighlights(nets);assert.equal(canvas.netPrimitives.has(b),true);members.shift();canvas.setNetHighlights(nets);assert.equal(canvas.netPrimitives.has(a),false);canvas.dispose();
});

test('selected PCB net repaints copper with accent and dims other copper while retaining source geometry',()=>{
 const {canvas}=runtime();canvas.pcb=true;
 const a={type:'polyline',points:[{x:0,y:0},{x:5,y:0}],width:.4,uuid:'a',kind:'track',layer:'F.Cu'},b={...a,uuid:'b',points:[{x:0,y:2},{x:5,y:2}]};
 canvas.setDocument({primitives:[a,b],layers:['F.Cu']},'board');const painted=[];canvas.paint=(p,style)=>painted.push({p,style});
 canvas.setNetHighlight({name:'VCC',primitives:[a]},{mode:'dim'});canvas.draw();
 assert.equal(painted.find(e=>e.p===a).style.color,'#ffe18b');assert.equal(painted.find(e=>e.p===a).style.opacity,1);assert.ok(painted.find(e=>e.p===b).style.opacity<1);
 assert.equal(a.width,.4);assert.equal(canvas.query({x:2,y:0})[0],a);canvas.dispose();
});


test('isolated highlights exclude unrelated overlapping copper from picking and clear restores it',()=>{
 const {canvas}=runtime();const a={type:'polyline',points:[{x:0,y:0},{x:5,y:0}],width:.4,uuid:'a',kind:'track',layer:'F.Cu'},b={...a,uuid:'b'};
 canvas.setDocument({layers:['F.Cu'],primitives:[a,b]},'board.kicad_pcb');canvas.setNetHighlight({primitives:[a]},{mode:'isolate'});assert.deepEqual(canvas.query({x:2,y:0}).map(p=>p.uuid),['a']);canvas.setNetHighlight(null);assert.deepEqual(canvas.query({x:2,y:0}).map(p=>p.uuid),['a','b']);canvas.dispose();
});

test('outline rectangles do not capture their interior while filled pads and component bodies remain selectable',()=>{
 const outline={type:'polygon',kind:'rectangle',uuid:'outline',points:[{x:0,y:0},{x:20,y:0},{x:20,y:20},{x:0,y:20}],width:.15};
 assert.equal(core.hitPrimitive(outline,{x:10,y:10},.1),false);assert.equal(core.hitPrimitive(outline,{x:0,y:10},.1),true);
 assert.equal(core.hitPrimitive({...outline,kind:'symbol'},{x:10,y:10},.1),true);
 const {canvas}=runtime();canvas.primitives=[outline,{type:'circle',kind:'via',uuid:'via',x:10,y:10,r:.4,fill:true}];canvas.viewport.camera.zoom=20;
 assert.deepEqual(Array.from(canvas.query({x:10,y:10}),p=>p.uuid),['via']);canvas.dispose();
});
test('filled background drawings remain behind enclosed wires when picking',()=>{
 const {canvas}=runtime(),background={type:'polygon',kind:'rectangle',fill:true,uuid:'background',points:[{x:0,y:0},{x:20,y:0},{x:20,y:20},{x:0,y:20}]},wire={type:'line',kind:'wire',uuid:'wire',points:[{x:5,y:10},{x:15,y:10}],width:.15};canvas.pcb=false;canvas.primitives=[background,wire];canvas.viewport.camera.zoom=20;assert.equal(canvas.query({x:10,y:10})[0],wire);canvas.dispose();
});

test('screen-space proximity breaks same-category ties while PCB priority is preserved',()=>{
 const {canvas}=runtime(),near={type:'circle',kind:'pad',uuid:'near',x:.1,y:0,r:.1,fill:true},far={...near,uuid:'far',x:.4};canvas.viewport.camera.zoom=10;canvas.primitives=[far,near];assert.equal(canvas.query({x:0,y:0})[0],near);assert.ok(canvas.pickDistance(far,{x:0,y:0})>canvas.pickDistance(near,{x:0,y:0}));canvas.dispose();
});

test('saved RGBA bypasses theme remapping, background fills use the body color and dash state resets',()=>{
 const {canvas,operations}=runtime(),ctx=canvas.ctx;canvas.pcb=false;const p={type:'polygon',points:[{x:0,y:0},{x:5,y:0},{x:5,y:5}],width:.2,color:'rgba(132,0,0,0.5)',sourceColor:'rgba(132,0,0,0.5)',fill:'color',fillColor:'rgba(20,80,240,0.25)',lineStyle:'dash_dot'};
 for(const dark of [false,true]){canvas.dark=dark;canvas.paint(p);assert.equal(ctx.strokeStyle,p.sourceColor);assert.equal(ctx.fillStyle,p.fillColor);assert.ok(operations.some(row=>row[0]==='setLineDash'&&row[1].length===4));}
 canvas.dark=false;canvas.paint({...p,sourceColor:undefined,color:'#840000',fill:'background',lineStyle:undefined});assert.equal(ctx.strokeStyle,core.schematicColor('#840000',false));assert.equal(ctx.fillStyle,'#ffffc2');assert.equal(operations.findLast(row=>row[0]==='setLineDash')[1].length,0);canvas.paint(p,{color:'#00ffff'});assert.equal(ctx.fillStyle,'#00ffff');canvas.dispose();
});

test('embedded PNGs decode once, use saved world geometry and release pending loads on source replacement',()=>{
 const decoded=[];class Image{constructor(){decoded.push(this);}set src(value){this.source=value;}get src(){return this.source;}}
 const {canvas,operations}=runtime(1,{Image}),png={type:'image',uuid:'png',pixelWidth:2,pixelHeight:1,dataUrl:'data:image/png;base64,iVBORw0KGgoAAA==',points:[{x:400,y:10},{x:420,y:10},{x:420,y:20},{x:400,y:20}]};
 canvas.primitives=[png];canvas.viewport.camera.bbox={x:395,y:5,w:30,h:20};canvas.draw();assert.equal(decoded.length,1);assert.equal(decoded[0].decoding,'async');decoded[0].naturalWidth=2;decoded[0].naturalHeight=1;decoded[0].onload();operations.length=0;canvas.draw();assert.ok(operations.some(row=>row[0]==='drawImage'));assert.equal(decoded.length,1);assert.equal(canvas.query({x:410,y:15})[0],png);
 const unsafe={...png,dataUrl:'https://example.com/private.png'};canvas.imageResource(unsafe);assert.equal(decoded.length,1);canvas.primitives=[];assert.equal(decoded[0].onload,null);assert.equal(decoded[0].src,'');canvas.dispose();
});


test('Overview excludes inner/fabrication clutter and retains explicit identity across equal visible sets',()=>{
 const {canvas}=runtime(),outer=['F.Cu','B.Cu','F.SilkS','B.SilkS','Edge.Cuts'],layers=[...outer,'In1.Cu','F.Fab','B.CrtYd'];
 canvas.setDocument({layers,primitives:[]},'board.kicad_pcb');canvas.visibleLayers=new Set(['In1.Cu','Edge.Cuts']);
 for(let i=0;i<3;i++){canvas.layerPreset('all');assert.equal(canvas.layerPresetName,'all');canvas.layerPreset('overview');assert.equal(canvas.layerPresetName,'overview');assert.deepEqual([...canvas.visibleLayers],outer);}
 canvas.restoreLayers();assert.equal(canvas.layerPresetName,null);assert.deepEqual([...canvas.visibleLayers],['In1.Cu','Edge.Cuts']);
 canvas.layerPreset('overview');canvas.focusLayer('F.Cu');assert.equal(canvas.layerPresetName,null);
 canvas.setDocument({layers:outer,primitives:[]},'next.kicad_pcb');assert.equal(canvas.layerPresetName,null);assert.equal(canvas.layerSnapshot,null);
 canvas.layerPreset('all');const all=[...canvas.visibleLayers];canvas.layerPreset('overview');assert.deepEqual([...canvas.visibleLayers],all);assert.equal(canvas.layerPresetName,'overview');canvas.dispose();
});

test('Dim PCB net paints faint gray vias before selected copper and drills last without changing Bright or saved order',()=>{
 for(const dark of [true,false]){
  const {canvas}=runtime();canvas.dark=dark;
  const shape=(uuid,kind='track',layer='F.Cu')=>({uuid,kind,layer,type:'circle',x:10,y:10,r:1});
  const selected=shape('selected'),context=shape('context-via','via'),hole={...shape('hole','drill'),hole:true},selectedVia=shape('selected-via','via'),hidden=shape('hidden','track','B.Cu');
  const source=[selected,hole,context,selectedVia,hidden],original=JSON.stringify(source),painted=[];
  canvas.setDocument({layers:['F.Cu','B.Cu'],primitives:source},'board.kicad_pcb');canvas.visibleLayers.delete('B.Cu');canvas.paint=(p,style)=>painted.push({p,style});
  const members=[selected,selectedVia,hidden];canvas.setNetHighlights([{primitives:members}],{mode:'dim',selectionColor:'source'});canvas.draw();
  assert.deepEqual(painted.map(x=>x.p.uuid),['context-via','selected','selected-via','hole']);assert.equal(painted[0].style.opacity,.045);assert.equal(painted[0].style.color,dark?'#87919d':'#8b919a');assert.equal(painted[2].style.color,'#c5aa6c');
  painted.length=0;canvas.setNetHighlight({primitives:members},{mode:'bright',selectionColor:'source'});canvas.draw();assert.deepEqual(painted.map(x=>x.p.uuid),['selected','hole','context-via','selected-via']);assert.equal(painted.find(x=>x.p===context).style.opacity,1);assert.equal(painted.find(x=>x.p===context).style.color,'#c5aa6c');
  painted.length=0;canvas.setNetHighlight({primitives:members},{mode:'isolate',selectionColor:'source'});canvas.draw();assert.deepEqual(painted.map(x=>x.p.uuid),['selected','selected-via','hole']);
  canvas.focusLayer('B.Cu','isolate');painted.length=0;canvas.visibleLayers.delete('B.Cu');canvas.draw();assert.deepEqual(painted.map(x=>x.p.uuid),['hole']);
  canvas.restoreLayers();canvas.setNetHighlight(null);painted.length=0;canvas.draw();assert.deepEqual(painted.map(x=>x.p.uuid),['selected','hole','context-via','selected-via']);assert.equal(JSON.stringify(source),original);assert.equal(canvas.netPrimitives.size,0);canvas.dispose();
 }
});

test('outline preset keeps saved board edges and cutouts apart from copper', () => {
 const {canvas}=runtime();
 const edge={type:'line',points:[{x:10,y:10},{x:20,y:10}],layer:'Edge.Cuts'};
 const cutout={type:'circle',x:15,y:15,r:2,layer:'Edge.Cuts'};
 const track={...edge,layer:'F.Cu'};
 canvas.setDocument({primitives:[edge,cutout,track],layers:['Edge.Cuts','F.Cu']},'outline.kicad_pcb');
 canvas.layerPreset('outline');
 const painted=[];canvas.paint=p=>painted.push(p);canvas.draw();
 assert.deepEqual(painted,[edge,cutout]);
 canvas.dispose();
});

test('consecutive straight copper strokes share paths and picks still use saved tracks', () => {
 const {canvas,operations}=runtime();
 const tracks=Array.from({length:512},(_,i)=>({type:'line',kind:'track',layer:'F.Cu',width:.2,
   points:[{x:0,y:i/10},{x:5,y:i/10}],uuid:'track-'+i}));
 canvas.setDocument({primitives:tracks,layers:['F.Cu']},'tracks.kicad_pcb');
 operations.length=0;canvas.draw();
 assert.equal(operations.filter(op=>op[0]==='stroke').length,2);
 assert.equal(operations.filter(op=>op[0]==='lineTo').length,512);
 assert.ok(canvas.query({x:2,y:2}).includes(tracks[20]));
 canvas.dispose();
});

test('bitmap motion reuses one bounded frame while the camera moves, then paints exact geometry',()=>{
 let frame;
 const {canvas,listeners,element}=runtime(3,{requestAnimationFrame:fn=>(frame=fn,1),cancelAnimationFrame(){}});
 const primitives=Array.from({length:500},(_,i)=>({type:'circle',x:i%50,y:Math.floor(i/50),r:.3,layer:'F.Cu'}));
 canvas.setDocument({primitives,layers:['F.Cu']},'motion.kicad_pcb');
 const paint=canvas.drawGeometry.bind(canvas),frames=[];
 canvas.drawGeometry=(...args)=>{frames.push(args[0]===true);paint(...args);};
 listeners.get('pointerdown')({button:2,clientX:400,clientY:300,pointerId:1,preventDefault(){}});
 for(const x of [408,416,424]){
  listeners.get('pointermove')({clientX:x,clientY:300,pointerId:1});
  frame();
 }
 assert.deepEqual(frames,[]);
 near(Number(canvas.bitmapMotion.style.transform.split('(')[1].split('px')[0]),24);
 assert.equal(element.style.opacity,'0');
 assert(canvas.bitmapMotion.width*canvas.bitmapMotion.height<=1600000);
 listeners.get('pointermove')({clientX:640,clientY:300,pointerId:1});frame();
 assert.deepEqual(frames,[true]);
 const camera=canvas.cameraState();
 listeners.get('pointerup')({pointerId:1});frame();
 assert.deepEqual(frames,[true,false]);
 assert.equal(canvas.bitmapMotion.width*canvas.bitmapMotion.height,1);
 assert.equal(element.style.opacity,'');
 assert.deepEqual(canvas.cameraState(),camera);
 canvas.dispose();
});

test('dense PCB motion can reuse Canvas2D when the GPU motion module is present',()=>{
 const callbacks=[];
 const {canvas}=runtime(1,{KiCadMotionWebGL:{},requestAnimationFrame:fn=>(callbacks.push(fn),callbacks.length),cancelAnimationFrame(){}});
 canvas.primitives=Array(21000).fill({});
 canvas.paintedCamera=canvas.cameraState();
 canvas.wheelMotion=true;
 let snapshots=0,exact=0;
 canvas.motionFrame=()=>false;
 canvas.drawGeometry=()=>{exact++;};
 canvas.bitmapMotionFrame=()=>{snapshots++;return true;};
 canvas.requestDraw();callbacks.shift()();
 assert.equal(snapshots,1);
 assert.equal(exact,0);
 canvas.dispose();
});

test('a WebGL foreground cannot be recorded as a Canvas2D fallback snapshot',()=>{
 const {canvas}=runtime();
 canvas.drawWebGL=()=>true;
 canvas.draw();
 assert.equal(canvas.paintedCamera,null);
 canvas.dispose();
});
