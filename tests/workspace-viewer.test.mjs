import assert from 'node:assert/strict';
import test from 'node:test';
import {WorkspaceViewer,parseSimulationWorkbook,parseSimulationCSV} from '../src/index.mjs';

class Element extends EventTarget {
  constructor(doc) {
    super();
    this.ownerDocument=doc;
    this.children=[];
    this.style={};
    this.dataset={};
    this.attributes={};
    this.textContent='';
  }
  append(...nodes) {
    for(const node of nodes) {
      if(typeof node==='string')continue;
      node.remove();
      node.parent=this;
      this.children.push(node);
    }
  }
  prepend(node){this.append(node);this.children.unshift(this.children.pop());}
  replaceChildren(...nodes){for(const node of [...this.children])node.remove();this.append(...nodes);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(node=>node!==this);this.parent=null;}
  setAttribute(key,value){this.attributes[key]=String(value);}
  toggleAttribute(key,on){if(on)this.setAttribute(key,'');else delete this.attributes[key];}
  getAttribute(key){return this.attributes[key]??null;}
}

test('workspace lazily builds BoM and navigates one drawing with trusted commands',async()=>{
  const doc={baseURI:'https://example.test/',createElement:()=>new Element(doc)};
  const host=new Element(doc);
  const viewer=new WorkspaceViewer(host);
  const saved=[];
  const original=globalThis.KiCadOwnedCanvas.mount;
  globalThis.KiCadOwnedCanvas.mount=()=>Object.assign(new EventTarget(),{
    setDocument(design){this.visibleLayers=new Set(design.layers||[]);},
    setNetHighlight(){},setNetNames(){},draw(){},zoom_to_board(){},dispose(){saved.push(this);},
  });
  const files=[
    {path:'board.kicad_pcb',source:'(kicad_pcb (version 20240108) (generator pcbnew) (general (thickness 1.6)) (paper "A4") (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user)) (gr_rect (start 0 0) (end 40 40) (stroke (width 0.1) (type default)) (fill none) (layer "Edge.Cuts") (uuid "outline")))'},
    {path:'board.kicad_sch',source:'(kicad_sch (version 20250114) (generator eeschema) (uuid "sheet") (paper "A4") (lib_symbols) (wire (pts (xy 10 10) (xy 20 10)) (stroke (width 0) (type default)) (uuid "wire")))'},
  ];
  try {
    assert.equal(await viewer.loadFiles(files),true);
    assert.equal(viewer.tab,'pcb');
    assert.equal(viewer.bom,undefined);
    assert.equal(await viewer.applyViewCommand({type:'tab',tab:'schematic'}),true);
    assert.equal(viewer.path,'board.kicad_sch');
    assert.equal(await viewer.showTab('bom'),true);
    assert.equal(viewer.bom.getBOM().sourceKind,'pcb');
    assert.equal(viewer.stage.hidden,true);
    await viewer.applyViewCommand({type:'theme',theme:'light'});
    assert.equal(viewer.bom.theme,'light');
    assert.equal(await viewer.showTab('pcb'),true);
    assert.equal(viewer.bom.viewer,null);
    assert.equal(viewer.stage.hidden,false);
    await assert.rejects(viewer.applyViewCommand({type:'file',path:'../outside.kicad_pcb'}),/relative/);
    await assert.rejects(viewer.applyViewCommand({type:'run',code:'anything'}),/Unknown/);
  } finally {
    viewer.dispose();
    globalThis.KiCadOwnedCanvas.mount=original;
  }
  assert.equal(host.children.length,0);
  assert.ok(saved.length>=2);
});

test('workbook reads setup metadata and CSV reads numerical samples separately',()=>{
  const workbook=parseSimulationWorkbook(JSON.stringify({version:8,tabs:[{
    analysis:'TRAN',commands:['.tran 1u 1m'],traces:[{signal:'V(out)'}],measurements:[{expr:'MAX V(out)'}],
  }],user_defined_signals:['V(out)-V(in)']}));
  assert.deepEqual(workbook.tabs,[{analysis:'TRAN',commands:['.tran 1u 1m'],signals:['V(out)'],measurements:['MAX V(out)']}]);
  const plot=parseSimulationCSV('\uFEFFtime;"V(out, ref)";I(R1);\r\n0;1,25;-1e-3;\r\n1e-6;2;0;\r\n');
  assert.deepEqual(Array.from(plot.x),[0,1e-6]);
  assert.deepEqual(plot.series.map(trace=>[trace.name,Array.from(trace.values)]),[['V(out, ref)',[1.25,2]],['I(R1)',[-.001,0]]]);
  assert.deepEqual(Array.from(parseSimulationCSV('time,V(out)\n0,1').series[0].values),[1]);
  assert.throws(()=>parseSimulationCSV('time,V(out)\n0,NaN'),/invalid data/);
  assert.throws(()=>parseSimulationCSV('time,V(out)\n0,1,2'),/column count/);
  assert.throws(()=>parseSimulationWorkbook('version 2'),/Legacy/);
});
