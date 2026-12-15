/* Copyright (c) 2026 wayri contributors. SPDX-License-Identifier: MPL-2.0 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import {padSourceDetails} from '../engine/spike/padGeometry.mjs';
import {roundPadBore,platedPadWalls,drillWallGeometry,copperStrokeBatches} from '../engine/spike/copperGeometry.mjs';
import {createExplodeView} from '../engine/spike/explodeView.mjs';
const require=createRequire(import.meta.url);
const THREE=process.env.KICAD_WEB_BUILD_DEPS?require(path.join(process.env.KICAD_WEB_BUILD_DEPS,'three')):require('three');
const [meta]=padSourceDetails(['kicad_pcb',['footprint','Test',['pad','1','thru_hole','circle',['drill',.8],['uuid','pin']]]]).values();
const pin={...meta,shape:'circle',width:1.3,height:1.3,at:[0,0],drill:.8};
const layers=[{name:'F.Cu',z:.78},{name:'In1.Cu',z:0},{name:'B.Cu',z:-.78}];
test('parsed plated pad clips trace stub and leaves annular copper contact',()=>{
 const bore=roundPadBore(pin);
 assert.equal(bore.drill,.8);
 const holes=[{x:0,y:0,drillRadius:bore.drill/2,outerRadius:bore.diameter/2}];
 const input=[{width:.1,start:[0,-.44],end:[0,.012]},{width:.1,start:[0,-1.8],end:[0,-.44]}];
 const {batches}=copperStrokeBatches(THREE,input,{world:x=>x,z:0,thickness:.035,holes});
 const core=batches.find(b=>b.part==='core');
 assert.deepEqual(core.records,[input[1]]);
 const o=new THREE.Object3D();core.place(o,input[1],0);
 const end=-o.position.y-o.scale.x/2;
 assert.ok(end>.4&&end<.65);
 assert.ok(!batches.some(b=>b.part.startsWith('end')));
});
test('pad bore follows stack expansion, leaves center open and excludes unplated drills',()=>{
 const unplated={...pin,padType:'np_thru_hole'},slot={...pin,drillShape:'oval',drillWidth:1.2,drillOffset:[.01,0]};
 for(const p of [unplated,slot,{...pin,padType:'smd'},{...pin,drillOffset:[.1,0]}])assert.equal(roundPadBore(p),null);
 const walls=platedPadWalls([pin,unplated,slot],layers);
 assert.equal(walls.size,2);
 const [{loop,span,pads}]=walls.values();assert.deepEqual(pads,[pin]);
 assert.equal(platedPadWalls([pin],layers.slice(1)).size,0);
 const geo=drillWallGeometry(THREE,loop,span.zMax-span.zMin);
 const pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++)assert.ok(Math.abs(Math.hypot(pos.getX(i),pos.getY(i))-.4)<1e-6);
 const mesh=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial(),1);
 mesh.setMatrixAt(0,new THREE.Matrix4().makeTranslation(0,0,span.zMin));
 const explode=createExplodeView(THREE,{layers});
 for(const amount of [0,50,100,0]){
  explode.set(amount);explode.barrels(mesh,span);
  assert.ok(Math.abs(mesh.boundingBox.min.z-(span.zMin+explode.offset('B.Cu')))<1e-5);
  assert.ok(Math.abs(mesh.boundingBox.max.z-(span.zMax+explode.offset('F.Cu')))<1e-5);
 }
});
