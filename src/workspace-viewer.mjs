/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
import {KiCadViewer} from './kicad-viewer.mjs';
import {safeRelativePath} from './source-types.mjs';

const isWorkbook = name => /\.(?:wbk|kicad_wbk)$/i.test(name);

const TABS = {schematic:'Schematic', pcb:'Layout', '3d':'3D', bom:'BoM'};
const STYLE = `
:host([data-workspace]){--workspace-blue:#14243e;--workspace-panel:#1c3050;--workspace-ink:#edf4ff;--workspace-gold:#ffd270}
:host([data-workspace][data-theme=light]){--workspace-blue:#eaf2fd;--workspace-panel:#fff;--workspace-ink:#162c4c;--workspace-gold:#845701}
[data-workspace-ribbon]{background:var(--workspace-blue);color:var(--workspace-ink);--viewer-accent:var(--workspace-gold);grid-template-columns:auto minmax(0,1fr) auto;display:grid;gap:4px;min-width:0;overflow:visible;padding:4px 6px}
[data-workspace-ribbon] .viewer-picker{min-width:0;max-width:none;justify-self:stretch}
[data-workspace-ribbon] .viewer-picker .viewer-icon{display:none}
[data-workspace-ribbon] .viewer-picker :is(select,.viewer-name){width:100%;min-width:0}
[data-workspace-ribbon] .viewer-tabs{display:flex;gap:2px;white-space:nowrap}
[data-workspace-ribbon] .viewer-tabs button{padding-inline:6px}
[data-workspace-ribbon] .viewer-tabs button[aria-pressed=true]{background:var(--workspace-panel);color:var(--workspace-gold);border-color:var(--workspace-gold)}
[data-workspace-ribbon] .viewer-actions{margin:0;flex-wrap:nowrap}
[data-workspace-ribbon] .viewer-more-panel{background:var(--workspace-panel);color:var(--workspace-ink);z-index:24}
[data-workspace-ribbon] .viewer-more-panel .viewer-layer-list{position:static;max-height:180px;min-width:0;width:100%;margin-top:4px}
[data-workspace-ribbon] :is(.viewer-display-group,.viewer-expand-control,.viewer-cam-cluster){display:none}
[data-workspace-ribbon] .viewer-more-panel :is(.viewer-display-group,.viewer-expand-control,.viewer-cam-cluster):not([hidden]){display:flex;max-width:100%;flex-wrap:wrap}
[data-workspace-ribbon] .workspace-local-open{display:flex;align-items:center;gap:6px;font-weight:600;padding:6px 3px}
[data-workspace-ribbon] .workspace-local-open input{width:100%;min-width:0;font:inherit}
:host([data-workspace]) .viewer-inspector{--viewer-accent:var(--workspace-gold);--viewer-bar:var(--workspace-panel);--viewer-ink:var(--workspace-ink);top:auto;right:7px;bottom:7px;max-height:min(300px,calc(100% - var(--viewer-toolbar-height,44px) - 14px));width:min(300px,calc(100% - 14px))}
:host([data-workspace]) .viewer-navigation{display:none!important}
:is([data-document-panel] .viewer-layer-list,[data-document-panel] .viewer-layers,[data-document-panel] .viewer-cam-cluster,[data-document-panel] .viewer-display-group,[data-document-panel] .viewer-expand-control,[data-document-panel] .workspace-3d-tools){display:none!important}
.workspace-3d-tools:not([hidden]){display:flex;flex-wrap:wrap;align-items:center;gap:3px}
:host([data-workspace]) .viewer-stage-bom{position:relative;flex:1;min-height:0;overflow:auto;background:var(--workspace-blue)}
.workspace-simulation{background:var(--workspace-panel);color:var(--workspace-ink);padding:12px;font:13px/1.4 system-ui}.workspace-simulation svg{display:block;width:100%;max-height:420px;margin-top:8px;background:var(--workspace-blue);color:var(--workspace-gold)}.workspace-simulation pre{white-space:pre-wrap;overflow-wrap:anywhere}
@container(max-width:420px){[data-workspace-ribbon]{grid-template-columns:auto minmax(0,1fr) auto}[data-workspace-ribbon] .viewer-tabs button{font-size:11px;padding-inline:5px;min-width:0}[data-workspace-ribbon] .viewer-picker select{padding-right:15px;font-size:12px}[data-workspace-ribbon] .viewer-btn-label{display:none}[data-workspace-ribbon] .viewer-more>summary{font-size:11px;padding-inline:4px}}
`;

export class WorkspaceViewer extends KiCadViewer {
  constructor(target, {theme='dark', ...options}={}) {
    super(target, {theme, ...options});
    this.root.setAttribute('data-workspace', '');
    this.toolbar.setAttribute('data-workspace-ribbon', '');
    const doc = this.host.ownerDocument;
    const style = doc.createElement('style');
    style.textContent = STYLE;
    const tabs = doc.createElement('div');
    tabs.className = 'viewer-tabs';
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Project views');
    this.tabs = new Map();
    for (const [tab,label] of Object.entries(TABS)) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = () => this.showTab(tab).catch(error => this.chrome.setStatus(error.message,true));
      tabs.append(button);
      this.tabs.set(tab,button);
    }
    const {views, morePanel, layersMenu, displayGroup, expandControl, camCluster, notesButton} = this.chrome;
    const toggleNotes=notesButton.onclick;
    notesButton.onclick=()=>{
      this.chrome.moreMenu.open=false;
      toggleNotes();
    };
    views.remove();
    this.toolbar.prepend(tabs);
    this.chrome.fileSelect.onchange=()=>this.applyViewCommand({type:'file',path:this.chrome.fileSelect.value})
      .catch(error=>this.chrome.setStatus(error.message,true));
    for (const group of [camCluster, displayGroup, expandControl, layersMenu]) morePanel.append(group);
    const fileInput = doc.createElement('input');
    fileInput.type = 'file';
    fileInput.multiple = true;
    fileInput.setAttribute('aria-label','Open local project files or ZIP');
    fileInput.onchange = async () => {
      try {
        const files = [...fileInput.files];
        if (files.length && files.every(file=>isWorkbook(file.name)||/\.csv$/i.test(file.name))) {
          if (files.length>2||files.length===2&&isWorkbook(files[0].name)===isWorkbook(files[1].name)||files.some(file=>file.size>8*1024*1024)) throw new RangeError('Choose one workbook and one plot CSV, each up to 8 MiB.');
          const workbook=files.find(file=>isWorkbook(file.name));
          const plot=files.find(file=>/\.csv$/i.test(file.name));
          await this.showSimulation({workbook:await workbook?.text(),plot:await plot?.text()});
        } else if (files.length === 1 && /\.zip$/i.test(files[0].name)) await this.loadArchive(await files[0].arrayBuffer());
        else if (files.length) await this.loadFiles(files);
      } catch (error) { this.chrome.setStatus(error.message,true); }
      finally { fileInput.value = ''; }
    };
    const label = doc.createElement('label');
    label.className = 'workspace-local-open';
    label.append(fileInput);
    morePanel.append(label);
    this.threeTools = doc.createElement('div');
    this.threeTools.className = 'workspace-3d-tools';
    this.threeTools.hidden = true;
    morePanel.append(this.threeTools);
    this.bomMount = doc.createElement('div');
    this.bomMount.className = 'viewer-stage-bom';
    this.bomMount.hidden = true;
    this.simulationMount = doc.createElement('div');
    this.simulationMount.className = 'viewer-stage-bom';
    this.simulationMount.hidden = true;
    this.surface.append(style, this.bomMount, this.simulationMount);
    this.lastDrawing = new Map();
    this.addEventListener('ready', () => {
      this.syncThreeTools();
      if (/\.kicad_(sch|pcb)$/i.test(this.path)) this.lastDrawing.set(this.kind,this.path);
      if (!this.tabOperation && !['bom','simulation'].includes(this.tab)) this.present(this.view);
      else this.updateTabs();
    });
    this.updateTabs();
  }

  syncThreeTools() {
    const bar = this.renderer?.host?.shadowRoot?.querySelector('.bar');
    const is3D = this.view==='3d' && bar;
    this.threeTools.hidden = !is3D;
    this.threeTools.replaceChildren();
    if (!is3D) return;
    bar.style.display = 'none';
    const doc = this.host.ownerDocument;
    const select = doc.createElement('select');
    select.setAttribute('aria-label','3D camera view');
    for (const preset of ['','top','bottom','front','back','left','right','isometric']) {
      const option=doc.createElement('option');
      option.value=preset;
      option.textContent=preset||'3D camera';
      select.append(option);
    }
    select.onchange=()=>{
      if (select.value) this.setCamera3D(select.value);
      select.value='';
    };
    this.threeTools.append(select);
    for (const name of ['Pan','Measure','Display']) {
      const original=[...bar.querySelectorAll('button')].find(node=>node.textContent.trim()===name);
      if (!original) continue;
      const button=doc.createElement('button');
      button.type='button';
      button.textContent=name;
      button.onclick=()=>{
        original.click();
        this.chrome.moreMenu.open=false;
      };
      this.threeTools.append(button);
    }
  }

  paths() {
    const listed = this.getFiles().map(file=>file.path);
    return listed.length ? listed : this.path ? [this.path] : [];
  }

  updateTabs() {
    const paths = this.paths();
    const schematic = paths.some(path=>/\.kicad_sch$/i.test(path));
    const board = paths.some(path=>/\.kicad_pcb$/i.test(path));
    for (const [name,button] of this.tabs) {
      button.disabled = !(name==='schematic' ? schematic : name==='bom' ? schematic||board : board);
      button.setAttribute('aria-pressed',String(name===this.tab));
    }
  }

  present(tab) {
    this.tab = tab;
    const showingBOM = tab==='bom';
    const showingSimulation=tab==='simulation';
    this.stage.hidden = showingBOM||showingSimulation;
    this.simulationMount.hidden=!showingSimulation;
    this.bomMount.hidden = !showingBOM;
    this.chrome.toolbar.toggleAttribute('data-document-panel',showingBOM||showingSimulation);
    if (showingBOM||showingSimulation) {
      this.setInspectorOpen(false);
      this.chrome.moreMenu.open = false;
    }
    this.chrome.inspectorButton.disabled = showingBOM||showingSimulation;
    this.updateTabs();
    this.emit('tabchange',{tab,path:this.path});
  }

  async showTab(tab, {path, instancePath}={}) {
    this.assertActive();
    if (!Object.hasOwn(TABS,tab)) throw new TypeError('Choose schematic, pcb, 3d or bom.');
    const paths = this.paths();
    const schematic = tab==='schematic' || tab==='bom'&&(path?/\.kicad_sch$/i.test(path):!paths.some(file=>/\.kicad_pcb$/i.test(file)));
    const kind = schematic?'schematic':'pcb';
    const suffix = schematic?/\.kicad_sch$/i:/\.kicad_pcb$/i;
    const candidates = paths.filter(file=>suffix.test(file));
    const paired = this.path?.replace(/\.kicad_(sch|pcb)$/i,schematic?'.kicad_sch':'.kicad_pcb');
    const target = path ?? [paired,this.lastDrawing.get(kind),this.project?.entry,candidates[0]].find(file=>candidates.includes(file));
    if (!candidates.includes(target)) throw new Error('This project has no matching drawing.');
    if (tab!=='bom') this.bom?.attachViewer(null);
    this.tabOperation?.abort();
    const operation = new AbortController();
    this.tabOperation = operation;
    try {
      if (tab!=='bom' || target!==this.path) this.stage.hidden=false;
      const view = tab==='bom' ? schematic?'schematic':'pcb' : tab;
      if (target!==this.path || instancePath!==undefined) {
        if (!await this.openFile(target,{view,instancePath,signal:operation.signal})) return false;
      } else if (tab!=='bom' && view!==this.view) {
        if (!await this.setView(view,{signal:operation.signal})) return false;
      }
      if (tab==='bom' && !this.bom) {
        const {BOMViewer} = await import('./bom-viewer.mjs');
        if (operation.signal.aborted) return false;
        this.bom = new BOMViewer(this.bomMount,{theme:this.theme});
        this.bom.addEventListener('select',()=>{
          this.bom.attachViewer(null);
          this.present(this.view);
        });
      }
      if (operation.signal.aborted) return false;
      // Bind only on demand so ordinary drawing changes never parse a second BoM tree.
      if (tab==='bom') {
        if (this.bom.viewer!==this) this.bom.attachViewer(this);
      }
      this.present(tab);
      return true;
    } catch (error) {
      if (operation.signal.aborted) return false;
      this.stage.hidden=['bom','simulation'].includes(this.tab);
      throw error;
    } finally {
      if (this.tabOperation===operation) this.tabOperation=null;
    }
  }

  async showSimulation(input) {
    this.assertActive();
    const {mountSimulationResults}=await import('./simulation-results.mjs');
    this.assertActive();
    mountSimulationResults(this.simulationMount,input);
    const close=this.host.ownerDocument.createElement('button');
    close.type='button';
    close.textContent='Return to drawing';
    close.onclick=()=>this.present(this.view);
    this.simulationMount.prepend(close);
    this.present('simulation');
  }

  setTheme(theme) {
    super.setTheme(theme);
    this.bom?.setTheme(theme);
  }

  async refreshProject(project, options={}) {
    this.assertActive();
    const {path,view,tab}=this;
    const camera=this.getCamera();
    const camera3D=this.getCamera3D();
    const keep=project.files.some(file=>file.path===path);
    const hasPanel=tab==='simulation'||tab==='bom';
    if(hasPanel)this.stage.hidden=false;
    let loaded;
    try {
      loaded=await this.loadProject(project,{...options,...(keep?{file:path,view,instancePath:this.textInstancePath}:{})});
      if (!loaded) return false;
      if (keep&&camera&&this.getCamera()) this.setCamera(camera);
      if (keep&&camera3D&&this.getCamera3D()) this.setCamera3D(camera3D);
      if (tab==='bom') await this.showTab('bom');
      return true;
    } finally {
      this.stage.hidden=this.tab==='simulation'||this.tab==='bom';
    }
  }

  /** Apply a command from the host's trusted adapter. Commands never change design bytes. */
  async applyViewCommand(command) {
    this.assertActive();
    if (!command || typeof command!=='object' || Array.isArray(command)) throw new TypeError('A view command object is required.');
    switch (command.type) {
      case 'tab': return this.showTab(command.tab,{path:command.path,instancePath:command.instancePath});
      case 'file':
        if (!safeRelativePath(command.path)) throw new TypeError('Choose a relative project drawing.');
        if (/\.kicad_sch$/i.test(command.path)) return this.showTab('schematic',command);
        if (/\.kicad_pcb$/i.test(command.path)) return this.showTab('pcb',command);
        this.stage.hidden=false;
        try {
          if (!await this.openFile(command.path,{instancePath:command.instancePath})) return false;
          this.present(this.view);
          return true;
        } finally {
          this.stage.hidden=this.tab==='bom'||this.tab==='simulation';
        }
      case 'camera': return this.setCamera(command.camera);
      case 'camera3d': return this.setCamera3D(command.camera);
      case 'zoom': return this.zoomBy(command.factor);
      case 'orbit': return this.rotate3D(command.direction,command.degrees);
      case 'fit': return this.fit();
      case 'theme': return this.setTheme(command.theme);
      case 'properties':
        if (typeof command.open!=='boolean') throw new TypeError('Provide a boolean open value.');
        return this.setInspectorOpen(command.open);
      default: throw new TypeError('Unknown view command.');
    }
  }

  dispose() {
    this.tabOperation?.abort();
    if (this.bom) {
      this.bom.dispose();
      this.bom = null;
    }
    super.dispose();
  }
}
