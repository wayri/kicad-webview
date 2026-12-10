/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
import {ViewMemory} from './view-memory.mjs';
import {retainBoardSource,savedSourceText,viewerSourceValue} from './saved-source.mjs';
import {createLoadingSurface,paintLoading} from './viewer-loading.mjs';
import * as inspection from './inspection-api.mjs';
import {rotatedCamera3D} from './viewer-navigation.mjs';
/* Public browser entry point; shared renderer sources remain authoritative. */
import '../engine/design-diff.js';
import '../engine/net-model.js';
import '../engine/worksheet.js';
import '../engine/layer-colors.js';
import '../engine/owned-canvas.js';
import '../engine/touch-canvas.js';
import { viewerOwners as owners } from './viewer-host.mjs';
import { resolveSource, fetchAsset, fetchText } from './source-loader.mjs';
import { readZip } from './archive/zip.mjs';
import { normalizeFiles, localSource } from './manufacturing-input.mjs';
import { isKiCadPath, isAltiumPath, isDrawingPath, isManufacturingPath, isWorksheetPath } from './source-types.mjs';
import { detectManufacturing } from './manufacturing/index.mjs';
import { createViewerChrome } from './viewer-chrome.mjs';
import { buildInspectionModel, createInspector } from './inspector.mjs';

// Prepared snapshots and connectivity must share the parser that owns their WeakMap.
const viewerSourceParser=globalThis.KiCadDesignDiff,viewerNetModel=globalThis.KiCadNetModel;
const MAX_RETAINED_PCB_SOURCE_CHARS = 8 * 1024 * 1024;

function loadThree() {
  if (globalThis.SpikeBoard3D) return Promise.resolve(globalThis.SpikeBoard3D);
  return import('./three-runtime.mjs').then(runtime => runtime.loadThree());
}

// Cancellation stops this operation, not the shared optional-runtime import.
function awaitOperation(promise, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => reject(new DOMException('The operation was aborted.', 'AbortError'));
    if (signal.aborted) { abort(); return; }
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve(promise).then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

/** Read-only, independently mounted schematic / PCB / 3D viewer. */
export class KiCadViewer extends EventTarget {
  #sourceValue = null;
  get sourcePayload() { return this.#sourceValue; }
  get source() { return savedSourceText(this.#sourceValue); }
  set source(value) { this.#sourceValue = value; }

  constructor(target, { theme = 'light', loadAsset, assetPaths = [], inspectOnSelect = true, appearance = 'realistic', highlightStyle = 'dim', highlightColor = 'source', allowDownload = false } = {}) {
    super();
    const host = typeof target === 'string' ? document.querySelector(target) : target;
    if (!host?.append || !host?.ownerDocument) throw new TypeError('Choose a viewer container element.');
    if (owners.has(host)) throw new Error('This container already has a viewer.');
    if (!['light', 'dark'].includes(theme)) throw new TypeError('Theme must be light or dark.');
    if (typeof inspectOnSelect !== 'boolean') throw new TypeError('inspectOnSelect must be a boolean.');
    if (typeof allowDownload !== 'boolean') throw new TypeError('allowDownload must be a boolean.');
    if (!['realistic', 'layers', 'translucent'].includes(appearance)) throw new TypeError('Choose realistic, layers or translucent appearance.');
    const highlight=inspection.highlightSettings(highlightStyle,highlightColor);
    this.highlightMode=highlight.mode;this.highlightColor=highlight.color;
    this.inspectOnSelect = inspectOnSelect;
    this.allowDownload = allowDownload;
    this.host = host;
    this.theme = theme;
    this.modelOptions = { loadAsset, assetPaths, appearance };this.viewMemory=new ViewMemory();
    this.root = host.ownerDocument.createElement('div');
    this.root.style.cssText = 'display:flex;flex-direction:column;width:100%;height:100%;min-height:0;overflow:hidden;position:relative;container-type:inline-size';
    this.stage = host.ownerDocument.createElement('div');
    this.stage.style.cssText = 'position:relative;flex:1;min-height:0;overflow:hidden;isolation:isolate';
    this.status = host.ownerDocument.createElement('div');
    this.status.setAttribute('role', 'status');
    this.status.style.cssText = '';
    this.surface = this.root.attachShadow ? this.root.attachShadow({ mode: 'open' }) : this.root;
    this.inspector = createInspector(this);
    this.createControls();
    this.surface.append(this.chrome.style, this.inspector.style, this.toolbar, this.stage, this.status, this.inspector.panel);
    this.loading=createLoadingSurface(this);
    host.append(this.root);
    owners.set(host, this);
    this.generation = 0;
    this.analysisTicket = 0;
    this.analysis = null;
    this.disposed = false;
    this.source = null;
    this.renderer = null;
    this.project = null;
    this.renderingNotes = [];
    this.setTheme(theme);
    this.updateControls();
  }

  assertActive() { if (this.disposed) throw new Error('Viewer has been disposed.'); }
  emit(name, detail) { this.dispatchEvent(new CustomEvent(name, { detail })); }

  /** Load a hosted drawing, project manifest, or supported repository link. */
  load(input, options = {}) { return this.loadInput(input, options); }
  loadProject(input, options = {}) { return this.load(input, options); }

  // Public operations own their error event; internal preparation/mounting never emits it.
  async runOperation(signal, action) {
    this.assertActive();
    const ticket = ++this.generation;
    this.pending?.abort();
    const controller = new AbortController(); this.pending = controller;
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) abort();
    const operation = { signal: controller.signal, current: () => !this.disposed && ticket === this.generation,
      check() { if (controller.signal.aborted) throw new DOMException('The operation was aborted.', 'AbortError'); } };
    this.loading.show(ticket,()=>controller.abort());
    operation.stage=text=>this.loading.stage(ticket,text);
    try { operation.check(); if(typeof requestAnimationFrame==='function')await paintLoading(controller.signal); operation.check(); return await action(operation); }
    catch (error) {
      if (!operation.current()) return false;
      this.chrome.setStatus(error.message, true); this.emit('error', error); throw error;
    } finally {
      signal?.removeEventListener('abort', abort);
      if (this.pending === controller) this.pending = null;
      this.loading.hide(ticket);
    }
  }

  loadInput(input, { view, signal, ...options } = {}, preservedProject = null) {
    return this.runOperation(signal, async operation => {
      operation.stage('Fetching designâ€¦');
      const result = await resolveSource(input, { ...options, baseURL: options.baseURL || this.host.ownerDocument.baseURI, signal: operation.signal });
      if (!operation.current()) return false; operation.check();
      if (result.archive) {
        const files = await readZip(result.archive, { signal: operation.signal });
        if (!operation.current()) return false; operation.check();
        return this.showFileSet(files, { ...options, view }, operation);
      }
      if (result.altiumFiles) {
        return this.showFileSet(result.altiumFiles, { ...options, view, file: result.path, altiumExperimental: true, extraNotes: result.altiumWarnings }, operation);
      }
      if (result.altiumBytes) {
        return this.showSource(result.altiumBytes, { path: result.path, view, project: preservedProject || result.project, credentials: options.credentials, textVariables: options.textVariables, instancePath: options.instancePath, worksheetSource: options.worksheetSource }, operation);
      }
      if (result.files) return this.showManufacturing(result.files, { ...options, view, path: result.path, project: preservedProject || result.project }, operation);
      if (detectManufacturing(result.source, result.path)) return this.showManufacturing([{ source: result.source, path: result.path }], { ...options, view, path: result.path, project: preservedProject || result.project }, operation);
      return this.showSource(result.source, { sourcePayload:result.sourcePayload, path: result.path, view, project: preservedProject || result.project, credentials: options.credentials, textVariables: options.textVariables, instancePath:options.instancePath, worksheetSource:options.worksheetSource }, operation);
    });
  }

  /** Open browser Files or explicit {path, source|bytes} entries without uploading. */
  loadFiles(files, options={}) { return this.loadCollection(signal=>normalizeFiles(files,{signal,lazyBoards:true}),options); }
  /** Open a stored/deflated ZIP in memory. No extraction to disk or network. */
  loadArchive(bytes, options={}) { return this.loadCollection(signal=>readZip(bytes,{signal}),options); }
  loadCollection(read, {signal,...options}={}) {
    return this.runOperation(signal, async operation => {
      const files = await read(operation.signal);
      if (!operation.current()) return false; operation.check();
      return this.showFileSet(files, options, operation);
    });
  }
  async showFileSet(files, options={}, operation) {
    let inputFiles = files;
    let altiumFlag = Boolean(options.altiumExperimental || files.some(f => f?.altiumExperimental));
    const altiumNotes = [...(options.extraNotes || [])];
    if (files.some(f => isAltiumPath(f.path) && !f.altiumExperimental)) {
      const { convertAltiumFileSet } = await awaitOperation(import('./altium-importer.mjs'), operation.signal);
      operation.check();
      const converted = convertAltiumFileSet(files);
      inputFiles = converted.files;
      altiumFlag = altiumFlag || converted.experimental;
      altiumNotes.push(...converted.warnings);
      if (options.file && isAltiumPath(options.file)) {
        const mapped = converted.files.find(f => f.originalAltiumPath === options.file);
        if (mapped) options = { ...options, file: mapped.path };
      }
    }
    const drawings=[],ignored=[],settings=[...(options.projectSettings||[])];
    for(const file of inputFiles){
      if(/\.kicad_pro$/i.test(file.path)){
        const source=file.source??new TextDecoder('utf-8',{fatal:true}).decode(file.bytes);
        if(source.length>8*1024*1024)throw new Error('Project settings exceed the 8 MiB metadata limit.');
        const saved=JSON.parse(source);settings.push({path:file.path,textVariables:saved?.text_variables,pcb:saved?.pcbnew?.page_layout_descr_file,sch:saved?.schematic?.page_layout_descr_file});continue;
      }
      if(!isDrawingPath(file.path)&&!file.path.toLowerCase().endsWith('.txt')){ignored.push(file.path);continue;}
      if(/\.kicad_pcb$/i.test(file.path)){drawings.push(file);continue;}
      const source=file.source??new TextDecoder('utf-8',{fatal:true}).decode(file.bytes);
      if(isKiCadPath(file.path)||isWorksheetPath(file.path)||detectManufacturing(source,file.path))drawings.push({path:file.path,source,...(file.altiumExperimental?{altiumExperimental:true,originalAltiumPath:file.originalAltiumPath}:{})});else ignored.push(file.path);
    }
    if(!drawings.length)throw new Error('No supported KiCad, Altium, Gerber or Excellon drawings were found.');
    const entry=options.file?drawings.find(file=>file.path===options.file):drawings.find(file=>/\.kicad_pcb$/i.test(file.path))||drawings.find(file=>!isWorksheetPath(file.path))||drawings[0];
    if(!entry)throw new Error('The requested drawing is not in the file set.');
    const notes = [...altiumNotes];
    if (altiumFlag) notes.unshift('Experimental Altium conversion: verify critical geometry and connectivity in native CAD.');
    if (ignored.length) notes.push('Ignored '+ignored.length+' unsupported bundle entries: '+ignored.slice(0,12).join(', '));
    const project={files:drawings,entry:entry.path,memory:true,altiumExperimental:altiumFlag,settings,textVariables:settings.length===1?settings[0].textVariables||{}:{},notes};
    if(settings.length>1)project.notes.push('Multiple project settings files supplied; text variables require an explicit textVariables option.');
    if (settings.length && isKiCadPath(entry.path)) {
      const {applySavedWorksheet} = await awaitOperation(import('./custom-worksheet.mjs'), operation.signal);
      applySavedWorksheet(settings, entry.path, project);
    }
    if(!isKiCadPath(entry.path)&&!isWorksheetPath(entry.path))return this.showManufacturing(drawings.filter(file=>isManufacturingPath(file.path)),{...options,path:entry.path,project},operation);
    const source=await localSource(entry,{signal:operation.signal});operation.check();
    return this.showSource(source,{...options,path:entry.path,altiumExperimental:altiumFlag||Boolean(entry.altiumExperimental),project},operation);
  }
  async showManufacturing(files,{path=files[0]?.path||'Manufacturing layers',project=null,...options}={},operation) {
    this.assertActive();
    if (options.view && options.view !== 'manufacturing') throw new TypeError('Manufacturing layers support the manufacturing view only.');
    const {manufacturingDesign} = await awaitOperation(import('./manufacturing-canvas.mjs'), operation.signal);
    operation.check();
    const design = manufacturingDesign(files, options);
    return this.mountView('manufacturing', { source: 'manufacturing', path, kind: 'manufacturing', design, project,
      credentials: options.credentials || 'omit', sheetLinks: [], inspectionModel: buildInspectionModel(null, { kind: 'manufacturing', path, design }) }, operation);
  }

  /** Accept already-loaded source without network or a rendering server. */
  loadSource(source, { signal, ...options } = {}) {
    return this.runOperation(signal, operation => {
      if (typeof source === 'string' && (options.format || detectManufacturing(source, options.path))) return this.showManufacturing([{ source, path: options.path || 'manufacturing' }], options, operation);
      return this.showSource(source, options, operation);
    });
  }

  async showSource(source, { path = '', view, project = null, credentials = 'omit', textVariables = project?.textVariables || {}, instancePath, worksheetSource, sourcePayload, altiumExperimental = false } = {}, operation) {
    this.assertActive();
    let altiumFlag = Boolean(altiumExperimental || project?.altiumExperimental);
    let altiumWarnings = [];
    if (isAltiumPath(path) || source instanceof Uint8Array || source instanceof ArrayBuffer) {
      const { isAltiumSchematic, isAltiumBoard, convertSchDoc, convertPcbDoc } = await awaitOperation(import('./altium-importer.mjs'), operation.signal);
      operation.check();
      if (isAltiumSchematic(path)) {
        const res = convertSchDoc(source, path);
        source = res.content; path = res.path; altiumFlag = true; altiumWarnings = res.warnings || [];
      } else if (isAltiumBoard(path) || source instanceof Uint8Array || source instanceof ArrayBuffer) {
        const res = convertPcbDoc(source, path || 'board.PcbDoc');
        source = res.content; path = res.path; altiumFlag = true; altiumWarnings = res.warnings || [];
      } else {
        throw new TypeError('Supply a .SchDoc or .PcbDoc file, or pass a .PrjPcb bundle to loadFiles.');
      }
    }
    if (typeof source === 'string' && detectManufacturing(source,path)) return this.showManufacturing([{source,path}],{path,view,project,credentials},operation);
    const standaloneWorksheet = isWorksheetPath(path);
    const originalSource = source;
    const explicitWorksheet = worksheetSource;
    if (standaloneWorksheet) {
      worksheetSource = source;
      source = '(kicad_sch (version 20250114) (generator eeschema) (paper "A4") (lib_symbols))';
    } else if (worksheetSource === undefined && isKiCadPath(path)) {
      const listed = project?.files?.filter(item=>isWorksheetPath(item.path)) || [];
      const worksheet = project?.worksheet ? listed.find(item=>item.path===project.worksheet) :
        listed.find(item=>item.path.replace(/\.kicad_wks$/i,'')===path.replace(/\.kicad_(pcb|sch)$/i,''));
      if (worksheet) worksheetSource = worksheet.url
        ? await fetchText(worksheet.url,{signal:operation.signal,credentials,limit:2*1024*1024})
        : await localSource(worksheet,{signal:operation.signal});
    }
    let worksheet;
    if (worksheetSource !== undefined) {
      const {parseWorksheet} = await awaitOperation(import('./custom-worksheet.mjs'), operation.signal);
      operation.check();
      worksheet = parseWorksheet(worksheetSource,viewerSourceParser);
    }
    operation.stage?.('Preparing drawing geometryâ€¦');
    if (!textVariables || typeof textVariables!=='object' || Array.isArray(textVariables) || Object.keys(textVariables).length>256 || Object.entries(textVariables).some(([key,value])=>key.length>200 || typeof value!=='string' || value.length>8192)) throw new TypeError('Supply at most 256 text variables with string values (8192 characters each).');
    textVariables=Object.freeze({...textVariables});
    // Share one bounded parse across geometry and connectivity. Small boards also reuse it in 3D.
    // Unnamed sources retain their existing inferred-path behavior.
    const sourceParser = viewerSourceParser;
    if (!globalThis.KiCadLegacy && (
      /^\s*EESchema Schematic File Version [24]\b/.test(source) ||
      project?.files?.some(f => typeof f.source === 'string' && /^\s*EESchema Schematic File Version [24]\b/.test(f.source))
    )) {
      await awaitOperation(import('../engine/legacy-kicad.js'), operation.signal);
      operation.check();
    }
    const sourceKey = path;
    const sourceSnapshot = /\.kicad_(?:pcb|sch)$/i.test(path)
      ? sourceParser.prepareProject([{path, content: source}],{forConnectivity:true,compactCopper:true}) : null;
    const ast = sourceSnapshot ? sourceParser.preparedFile(sourceSnapshot, sourceKey, source)
      : sourceParser.parse(source);
    const kind = ast[0] === 'kicad_pcb' ? 'pcb' : ast[0] === 'kicad_sch' ? 'schematic' : null;
    if (!kind) throw new TypeError('Expected a .kicad_sch or .kicad_pcb design.');
    view ||= kind; this.validateView(view, kind);
    if (!globalThis.KiCadFileCompatibility) {
      await awaitOperation(import('../engine/file-compatibility.js'), operation.signal);
      operation.check();
    }
    if (!this.inspector.hasExtras()) {
      await awaitOperation(this.inspector.ensureExtras(), operation.signal);
      operation.check();
    }
    const loadedSheets=kind==='schematic'&&project?.memory ? project.files.filter(file=>/\.kicad_sch$/i.test(file.path)).map(file=>({path:file.path,content:file.source,...(file.path===path?{ast}:{})})) : [{path,ast}];
    const textContext=kind==='schematic' ? globalThis.KiCadFileCompatibility.textContext(loadedSheets,path,{instancePath,parse:source=>sourceParser.parseMetadata(source)}) : {};
    if (kind === 'schematic') {
      await awaitOperation(import('../engine/schematic-renderer.js'), operation.signal);
      operation.check();
    } else if (!globalThis.KiCadPCBRenderer) {
      await awaitOperation(import('../engine/pcb-renderer.js'), operation.signal);
      operation.check();
    }
    const design = kind === 'pcb' ? globalThis.KiCadPCBRenderer.build(ast, path, {textVariables,worksheet,deferZonePoints:true})
      : globalThis.KiCadSchematicRenderer.build(ast, path, {...textContext,textVariables,worksheet});
    let inheritedFonts;
    if(textContext.rootPath && textContext.rootPath!==path && design.primitives.some(primitive=>primitive.fontFace)){
      const rootSource=loadedSheets.find(file=>file.path===textContext.rootPath)?.content;
      if(rootSource){
        try {
          const rootMetadata=sourceParser.parseMetadata(rootSource,{includeEmbeddedFonts:true});
          inheritedFonts=globalThis.KiCadFileCompatibility.embeddedFonts(rootMetadata);
        } catch {
          design.warnings.push('Embedded fonts from the loaded root sheet could not be read.');
        }
      }
    }
    if (altiumFlag && !project?.altiumExperimental) {
      design.warnings.unshift('Experimental Altium conversion: verify critical geometry and connectivity in native CAD.', ...altiumWarnings);
    }
    if (!globalThis.KiCadEmbeddedModels && (design.embeddedFonts?.length || inheritedFonts?.length)) {
      await awaitOperation(import('../engine/embedded-models.js'), operation.signal);
      operation.check();
    }
    let connectivity = { nets: [], warnings: [] };
    try { if(!standaloneWorksheet) connectivity = viewerNetModel.build([{ path: path || ('drawing.kicad_' + (kind === 'pcb' ? 'pcb' : 'sch')), content: source }], new Map([[path || ('drawing.kicad_' + (kind === 'pcb' ? 'pcb' : 'sch')), design]]), sourceSnapshot); }
    catch (error) { connectivity.warnings.push('Net selection unavailable: ' + error.message); }
    if (kind === 'schematic' && !standaloneWorksheet) connectivity.warnings.push('Schematic nets use per-file saved wires, labels and terminals; buses, implicit hidden power pins and repeated-sheet instance connectivity are not a KiCad netlist.');
    const inspectionModel = buildInspectionModel(ast, { kind, path, design, connectivity });
    const atom = item => item && typeof item === 'object' && !Array.isArray(item) ? item.quoted : item;
    const sheetLinks = kind === 'schematic' ? ast.filter(form => Array.isArray(form) && atom(form[0]) === 'sheet').slice(0, 256).map(form => {
      const property = name => String(atom(form.find(item => Array.isArray(item) && atom(item[0]) === 'property' && String(atom(item[1])).replaceAll(' ', '').toLowerCase() === name.toLowerCase())?.[2]) || '').slice(0, 1000);
      return { uuid: String(atom(form.find(item => Array.isArray(item) && atom(item[0]) === 'uuid')?.[1]) || '').slice(0, 1000), name: property('Sheetname'), file: property('Sheetfile') };
    }) : [];
    const largePCB = kind==='pcb' && source.length>MAX_RETAINED_PCB_SOURCE_CHARS;
    const retained = largePCB
      ? sourcePayload ?? retainBoardSource(source, MAX_RETAINED_PCB_SOURCE_CHARS)
      : originalSource instanceof Uint8Array || originalSource instanceof ArrayBuffer ? source : originalSource;
    return this.mountView(view, { source:retained, path, kind, design, project, credentials, sheetLinks, inspectionModel, inheritedFonts, sourceSnapshot:largePCB&&view!=='3d'?null:sourceSnapshot, sourceKey, sourceParser, textVariables, worksheetSource:explicitWorksheet, textInstancePath:instancePath, altiumExperimental: altiumFlag,
      deferUpload:largePCB&&view==='pcb', discardSnapshot:largePCB }, operation);
  }

  /** Display imported scalar results; the viewer never runs an engineering solver. */
  async setAnalysis(input) {
    this.assertActive();
    if (this.kind !== 'pcb') throw new Error('Analysis results require a saved PCB design.');
    const ticket = ++this.analysisTicket, payload = viewerSourceValue(this), source = savedSourceText(payload), design = this.design;
    const current = () => !this.disposed && ticket === this.analysisTicket && payload === viewerSourceValue(this) && design === this.design;
    const { parseAnalysis, analysisSourceHash } = await import('./analysis-results.mjs');
    if (!current()) return false;
    const data = parseAnalysis(input);
    if (data.fields.some(field => field.layer && !this.getLayers().includes(field.layer))) throw new TypeError('Analysis refers to a layer absent from the saved PCB.');
    const hash = await analysisSourceHash(source);
    if (!current()) return false;
    if (hash !== data.board.sha256) throw new Error('Analysis SHA-256 does not match the loaded saved PCB source.');
    const { createAnalysisLayer } = await import('./analysis-layer.mjs');
    if (!current()) return false;
    this.analysis?.dispose();
    this.analysis = createAnalysisLayer(this, data);
    this.emit('analysis', { fields: data.fields.map(({ id, name, unit }) => ({ id, name, unit })), provenance: data.provenance });
    return true;
  }
  clearAnalysis() { this.assertActive(); ++this.analysisTicket; this.analysis?.dispose(); this.analysis = null; }
  setAnalysisField(id) { this.assertActive(); if (!this.analysis) throw new Error('Load analysis results first.'); this.analysis.setField(id); }
  getAnalysis() { this.assertActive(); return this.analysis?.data || null; }

  getFiles() { this.assertActive(); return (this.project?.files || []).map(({ path, url }) => ({ path, url })); }

  /** Saved child-sheet links; navigation is confined to the loaded project list. */
  getSheets() {
    this.assertActive();
    return (this.kind === 'schematic' ? this.sheetLinks || [] : []).map(sheet => {
      const parts = (this.path || '').split('/').slice(0, -1); let valid = Boolean(sheet.file) && !/[\\\x00-\x1f\x7f%?#:]/.test(sheet.file) && !sheet.file.startsWith('/');
      for (const part of sheet.file.split('/')) { if (part === '..') { if (!parts.length) valid = false; else parts.pop(); } else if (part && part !== '.') parts.push(part); }
      const path = parts.join('/');
      return { ...sheet, path: valid && this.project?.files.some(file => file.path === path && /\.kicad_sch$/i.test(path)) ? path : null };
    });
  }

  openFile(path, options = {}) {
    this.assertActive();
    if (!this.project?.memory && !isDrawingPath(path) || !this.project?.files.some(file => file.path === path)) return Promise.reject(new Error('Choose a file from the loaded project.'));
    if(this.project.memory)return this.runOperation(options.signal,operation=>this.showFileSet(this.project.files,{textVariables:this.textVariables,worksheetSource:this.worksheetSource,projectSettings:this.project.settings,...options,file:path},operation));
    return this.loadInput({ files: this.project.files, entry: path, worksheet:this.project.worksheet }, { credentials: this.credentials, textVariables:this.textVariables, worksheetSource:this.worksheetSource, ...options }, this.project);
  }

  createControls() {
    this.chrome = createViewerChrome(this);
    for (const name of ['toolbar', 'fileSelect', 'layoutButton', 'threeButton', 'fitButton', 'themeButton', 'layersMenu', 'layerList', 'notesButton', 'measureButton', 'inspectorButton'])
      this[name] = this.chrome[name];
  }

  updateControls() { this.chrome.update(); this.inspector?.refreshLayers(); this.analysis?.sync(); }

  setInspectOnSelect(enabled) { this.assertActive(); if(typeof enabled!=='boolean')throw new TypeError('inspectOnSelect must be a boolean.');this.inspectOnSelect=enabled;if(this.inspector?.autoInspect)this.inspector.autoInspect.checked=enabled; }
  setInspectorOpen(open) { this.assertActive(); this.inspector.toggle(open); }
  getSelection() { this.assertActive(); return this.inspector.getSelection(); }
  getSelectionPosition() { this.assertActive(); return this.inspector.getSelectionPosition(); }
  selectObject(id, options) { this.assertActive(); return this.inspector.selectObject(id, options); }
  getParts() { this.assertActive(); return this.inspector.getParts(); }
  selectPart(id, options) { this.assertActive(); return this.inspector.selectPart(id, options); }
  selectClass(type, name) { this.assertActive(); if (!['net', 'component'].includes(type) || typeof name !== 'string') throw new TypeError('Choose a saved net or component class.'); return this.inspector.selectClass(type,name); }
  subscribePartHover(listener) {
    this.partHoverListeners ??= new Set();
    this.partHoverListeners.add(listener);
    if(this.renderer) this.renderer.partHoverEnabled=true;
    return () => {
      this.partHoverListeners.delete(listener);
      if(this.renderer) this.renderer.partHoverEnabled=this.partHoverListeners.size>0;
    };
  }
  hoverBomParts(uuids) {
    this.renderer?.setPartHover?.(uuids.slice(0,50).flatMap(uuid=>this.inspector.partGeometry(uuid)));
  }
  getNets() { this.assertActive(); return this.inspector.getNets(); }
  getBuses() { this.assertActive(); return this.inspector.getBuses(); }
  selectNet(id, options) { this.assertActive(); return this.inspector.selectNet(id, options); }
  selectBus(id) { this.assertActive(); return this.inspector.selectBus(id); }
  selectDifferentialPair(id, options) { this.assertActive(); return this.inspector.selectDifferentialPair(id, options); }
  async getPowerTree() {
    this.assertActive();
    if (!viewerSourceValue(this)) throw new Error('Load a design first.');
    const { extractPowerTree } = await import('./power-tree.mjs');
    const files = this.project?.memory
      ? this.project.files.filter(f => /\.(?:kicad_(?:sch|pcb)|schdoc|pcbdoc)$/i.test(f.path) && typeof f.source === 'string').map(f => ({ path: f.path, content: f.source }))
      : [{ path: this.path || ('drawing.kicad_' + (this.kind === 'pcb' ? 'pcb' : 'sch')), content: this.source }];
    return extractPowerTree({ files });
  }
  handleSelection(detail, view = this.view) {
    if (this.disposed) return;
    this.inspector.select(detail.item);
    const selection = this.inspector.getSelection();
    this.emit('select', { ...detail, item: detail.item && selection ? { ...detail.item, ...selection } : detail.item, path: this.path, view });
  }
  clearSelection() {
    this.assertActive();
    if (this.view !== '3d' && this.view !== 'manufacturing' && this.renderer?.select) this.renderer.select(null);
    else { this.renderer?.clearSelection?.(); this.renderer?.setSelection?.({}); this.handleSelection({ item: null }); }
  }

  updateStatus() {
    const notes = [...(this.design?.warnings || []), ...(this.project?.notes||[]), ...this.renderingNotes];
    if (this.view === '3d' && !this.renderingNotes.length)
      notes.push('3D material preview; unresolved component models may use approximate stand-ins.');
    this.chrome.setStatus([...new Set([...notes, ...this.inspector.getWarnings()])]);
  }

  validateView(view, kind = this.kind) {
    if(kind==='manufacturing'){if(view!=='manufacturing')throw new TypeError('Manufacturing layers support the manufacturing view only.');return;}
    if (!['schematic', 'pcb', '3d'].includes(view) || (kind === 'schematic' ? view !== 'schematic' : view === 'schematic'))
      throw new TypeError('Use schematic for a schematic file, or pcb / 3d for a board file.');
  }

  setView(view, {signal} = {}) {
    return this.runOperation(signal, operation => {
      if (!viewerSourceValue(this)) throw new Error('Load a design first.');
      this.validateView(view);
      return this.mountView(view, null, operation);
    });
  }

  async mountView(view, candidate, operation) {
    operation.stage?.(view==='3d'?'Preparing 3D viewâ€¦':'Preparing drawing viewâ€¦');
    // Let the completed parser/loader frames unwind before allocating GPU buffers.
    if(candidate?.deferUpload && typeof requestAnimationFrame==='function') await paintLoading(operation.signal);
    const engine = view === '3d' ? await awaitOperation(loadThree(), operation.signal) : null;
    const manufacturing = view === 'manufacturing' ? await awaitOperation(import('./manufacturing-canvas.mjs'), operation.signal) : null;
    if (!operation.current()) return false; operation.check();
    const state = candidate || this, token = Symbol('mounted renderer');
    const assetController = new AbortController();
    const mount = this.host.ownerDocument.createElement('div');
    mount.style.cssText = 'position:absolute;inset:0;min-height:0;overflow:hidden;visibility:hidden';
    this.stage.append(mount);
    let renderer, notes = [];
    const mounted = () => !this.disposed && this.rendererToken === token;
    try {
      if (engine) {
        const assets = new Map((state.project?.files || []).filter(file => /\.(wrl|glb)$/i.test(file.path)).map(file => [file.path, file.url]));
        const signal = assetController.signal, credentials = state.credentials;
        const projectModels = assets.size ? { assetPaths: [...assets.keys()], loadAsset: path => assets.has(path) ? fetchAsset(assets.get(path), { signal, credentials }) : undefined } : {};
        const source = savedSourceText(state.source);
        const sourceSnapshot = state.sourceSnapshot ?? (state.sourceKey
          ? state.sourceParser.prepareProject([{path:state.sourceKey, content:source}], {forConnectivity:true, compactCopper:true}) : null);
        renderer = engine.mountBoard3D(mount, source, {
          ...this.modelOptions, ...projectModels,
          ...(this.modelOptions.loadAsset ? { loadAsset: this.modelOptions.loadAsset } : {}),
          sourceSnapshot, sourceKey: state.sourceKey, sourceParser: state.sourceParser,
          boardPath: state.path, dark: this.theme === 'dark', embedded: true, externalInspector: true,
          onAppearanceChange: value => { if (mounted()) {this.modelOptions.appearance = value;this.updateControls();} },
          onExplodeChange: amount => {if(mounted())this.emit('expandchange',{amount,path:this.path,view:'3d'});},
          onLayersChange: () => {if(mounted()){this.updateControls();this.emit('layerschange',this.getLayerState());}},
          onDiagnostics: value => { notes = value; if (mounted()) { this.renderingNotes = notes; this.updateStatus(); } },
          onSelect: item => { if (mounted()) this.handleSelection({ item }, '3d'); },
          onAnalysisProbe: probe => { if (mounted()) this.emit('analysisprobe', {probe,path:this.path,view:'3d'}); },
        });
      } else if (view === 'manufacturing') {
        renderer = manufacturing.mountManufacturing(mount, { dark: this.theme === 'dark' }); renderer.setDocument(state.design);
        renderer.addEventListener('kicad:select', event => { if (mounted()) this.handleSelection(event.detail, view); });
        renderer.addEventListener('measure', event => { if (mounted()) this.emit('measure', event.detail); });
      } else {
        if (!globalThis.KiCadWebGL2 && typeof WebGL2RenderingContext === 'function') {
          await import('./webgl2-2d.mjs').catch(() => null);
        }
        renderer = globalThis.KiCadOwnedCanvas.mount(mount, { pcb: view === 'pcb', dark: this.theme === 'dark',
          loadFontDecoder: () => import('../engine/vendor/fzstd/fzstd.js').then(module=>module.default.decompress),
          onFontWarning: () => { if (mounted()) this.updateStatus(); },
        });
        renderer.setDocument(state.design, state.path, state.inheritedFonts);
        renderer.partHoverEnabled=Boolean(this.partHoverListeners?.size);
        renderer.copperHoverEnabled=(view==='pcb');
        renderer.addEventListener('kicad:parthover', event => {
          if(!mounted())return;
          const uuid=this.inspector.partIdentity(event.detail);
          for(const listener of this.partHoverListeners || [])listener(uuid);
        });
        renderer.addEventListener('kicad:copperhover', event => {
          if(!mounted())return;
          const detail=event.detail;
          if(!detail?.primitive){this.chrome.hideNetBubble?.();return;}
          const info=this.inspector.hoverCopperInfo?.(detail.primitive);
          if(info)this.chrome.showNetBubble?.({...info,x:detail.x,y:detail.y,width:detail.width,height:detail.height});
          else this.chrome.hideNetBubble?.();
        });
        renderer.addEventListener('kicad:select', event => { if (mounted()) this.handleSelection(event.detail, view); });
      }
      if (!operation.current()) { renderer.dispose(); assetController.abort(); mount.remove(); return false; }
      operation.check();
    } catch (error) { renderer?.dispose(); assetController.abort(); mount.remove(); throw error; }
    // Only a fully prepared current operation replaces the visible drawing and its callbacks.
    if(viewerSourceValue(this)&&this.renderer)this.viewMemory.remember(this);
    this.rendererToken = token;
    this.assetController?.abort(); this.stopCamera?.(); this.renderer?.dispose();
    if (candidate) {
      this.clearAnalysis();
      const { inspectionModel, deferUpload, discardSnapshot, ...saved } = candidate;
      if(discardSnapshot)saved.sourceSnapshot = null;
      Object.assign(this, saved);
      this.inspector.setModel(inspectionModel);
    }
    this.assetController = assetController; this.renderer = renderer; this.view = view; this.renderingNotes = notes;
    mount.style.visibility = ''; this.stage.replaceChildren(mount);
    this.analysis?.attach(); this.viewMemory.restore(this); this.inspector.syncRenderer(); this.bindCamera(); this.updateControls(); this.updateStatus();
    if (view === '3d') this.design.releaseZonePoints?.();
    this.emit('ready', { view, path: this.path, revision: this.project?.revision || null, warnings: [...(this.design.warnings || [])] });
    this.emit('viewchange', { view, path: this.path }); this.reportCamera();
    return true;
  }

  /** Explicit opt-in; presentation quality is never the embedded default. */
  setRenderQuality(quality) {
    this.assertActive();
    if (!['low','balanced','high','presentation','photoreal-fast'].includes(quality)) throw new TypeError('Choose low, balanced, high, presentation or photoreal-fast rendering.');
    if (this.view !== '3d' || typeof this.renderer?.setQuality !== 'function') throw new Error('Rendering quality requires a loaded 3D view.');
    return this.renderer.setQuality(quality);
  }

  setExpand(value,{animate=true}={}){this.assertActive();if(!Number.isFinite(value)||value<0||value>100)throw new TypeError('Expand must be a number from 0 to 100.');if(typeof animate!=='boolean')throw new TypeError('animate must be a boolean.');if(this.view!=='3d'||!(this.renderer?.setExpand||this.renderer?.setExplode))throw new Error('Expand requires a loaded 3D board.');if(!animate){if(typeof this.renderer.restoreExpand!=='function')throw new Error('This renderer cannot restore expansion immediately.');return this.renderer.restoreExpand(value);}return (this.renderer.setExpand||this.renderer.setExplode).call(this.renderer,value);}
  getExpand(){this.assertActive();return this.view==='3d'?(this.renderer?.getExpand?.()??this.renderer?.getExplode?.()??0):0;}
  /** Compatibility aliases; use setExpand/getExpand in new integrations. */
  setExplode(value){return KiCadViewer.prototype.setExpand.call(this,value);}
  getExplode(){return KiCadViewer.prototype.getExpand.call(this);}

  setAppearance(appearance) {
    this.assertActive();
    if (!['realistic', 'layers', 'translucent'].includes(appearance)) throw new TypeError('Choose realistic, layers or translucent appearance.');
    if (this.view !== '3d' || typeof this.renderer?.setAppearance !== 'function') throw new Error('Appearance requires a loaded 3D view.');
    return this.modelOptions.appearance = this.renderer.setAppearance(appearance);
  }

  getAppearance() { this.assertActive(); return this.view === '3d' ? this.renderer?.getAppearance?.() ?? null : null; }
  setAllowDownload(enabled) {
    this.assertActive();
    if (typeof enabled !== 'boolean') throw new TypeError('allowDownload must be a boolean.');
    this.allowDownload = enabled;
    this.updateControls();
    return this.allowDownload;
  }
  downloadCurrentFile() {
    this.assertActive();
    if (!this.allowDownload) throw new Error('File download is disabled for this viewer.');
    const source = this.source;
    if (!source || typeof source !== 'string') throw new Error('No downloadable KiCad drawing is loaded.');
    const doc = this.host.ownerDocument, filename = (this.path?.split('/').pop() || (this.kind === 'schematic' ? 'schematic.kicad_sch' : 'board.kicad_pcb')).replace(/[\\/:*?"<>|]+/g, '_');
    const blob = new Blob([source], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = doc.createElement('a');
    link.href = url; link.download = filename; link.rel = 'noopener';
    doc.body?.append?.(link);
    link.click?.();
    link.remove?.();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.emit('download', { filename, path: this.path, bytes: blob.size });
    return { filename, bytes: blob.size };
  }

  getRenderStats() {
    this.assertActive();
    const stats = this.view === '3d' ? this.renderer?.getRenderStats?.() : null;
    if (stats == null) return null;
    const result = structuredClone(stats);
    if (this.design?.zonePointStats) result.zonePointCache = this.design.zonePointStats();
    return result;
  }

  /** Fit one named 3D presentation camera without replacing source or selection. */
  setCamera3D(preset) {
    this.assertActive();
    if (this.view !== '3d') throw new Error('Named 3D cameras require the 3D view.');
    if (preset && typeof preset === 'object') { if(typeof this.renderer?.setCameraState!=='function')throw new Error('3D camera restoration is unavailable.');return this.renderer.setCameraState(preset); }
    if (!['top', 'bottom', 'front', 'back', 'left', 'right', 'isometric'].includes(preset)) throw new TypeError('Choose a named 3D camera preset.');
    if (typeof this.renderer?.setView !== 'function') throw new Error('Named 3D cameras are unavailable in this renderer.');
    return this.renderer.setView(preset);
  }

  pickDemoFace(options={}) { this.assertActive();if(this.view!=='3d'||typeof this.renderer?.pickDemoFace!=='function')return Promise.reject(new Error('Choose the 3D view before selecting a demo face.'));return this.renderer.pickDemoFace(options); }

  rotate3D(direction,degrees=15) {this.assertActive();const state=this.getCamera3D();if(!state)throw new Error('Rotation requires a loaded 3D view.');return this.setCamera3D(rotatedCamera3D(state,direction,degrees));}

  getCamera3D() { this.assertActive(); return this.view==='3d' ? this.renderer?.getCameraState?.() || null : null; }

  /** Copied saved-world 2D camera state; 3D uses getCamera3D/setCamera3D. */
  getCamera() {
    this.assertActive();
    const camera = this.renderer?.viewport?.camera;
    if (!['pcb', 'schematic'].includes(this.view) || !camera || ![camera.center?.x, camera.center?.y, camera.zoom].every(Number.isFinite)) return null;
    return { center: { x: camera.center.x, y: camera.center.y }, zoom: camera.zoom, flipped: Boolean(camera.flipped) };
  }
  setCamera(state) {
    this.assertActive();
    if (!this.getCamera()) throw new Error('Programmable camera requires the PCB or schematic 2D view.');
    if (!state || ![state.center?.x, state.center?.y, state.zoom].every(value => typeof value === 'number' && Number.isFinite(value)) || Math.abs(state.center.x) > 1e6 || Math.abs(state.center.y) > 1e6 || state.zoom < .001 || state.zoom > 10000 || typeof state.flipped !== 'boolean') throw new TypeError('Choose finite camera coordinates, a zoom from .001 to 10000 and a boolean flipped state.');
    const camera = this.renderer.viewport.camera;
    camera.center.x = state.center.x; camera.center.y = state.center.y; camera.zoom = state.zoom; camera.flipped = state.flipped;
    this.renderer.draw(); this.reportCamera();
  }
  reportCamera() {
    if (this.disposed) return;
    const camera = this.getCamera(); if (!camera) return;
    const signature = JSON.stringify([this.path, this.view, camera]); if (signature === this.cameraSignature) return;
    this.cameraSignature = signature; this.emit('camerachange', { view: this.view, path: this.path, camera });
  }
  bindCamera() {
    this.stopCamera?.(); this.cameraSignature = null;
    const renderer = this.renderer, onFrame = () => { if (!this.disposed && renderer === this.renderer) this.reportCamera(); };
    renderer?.addEventListener?.('kicad:viewframe', onFrame);
    this.stopCamera = () => renderer?.removeEventListener?.('kicad:viewframe', onFrame);
  }

  fit() {
    this.assertActive();
    if (this.view === '3d') this.renderer?.fit();
    else { this.renderer?.zoom_to_board(); this.renderer?.draw(); }
  }

  zoomBy(factor) {
    this.assertActive();
    if (!Number.isFinite(factor) || factor <= 0) throw new TypeError('Zoom factor must be positive.');
    if (!this.renderer) return false;
    if (this.view === '3d') { this.renderer.zoom?.(factor); return true; }
    const cam = this.renderer.viewport?.camera;
    if (!cam) return false;
    cam.zoom = Math.max(.001, Math.min(10000, cam.zoom * factor));
    this.renderer.draw?.(); this.reportCamera();
    return true;
  }

  rotateView(direction = 'clockwise') {
    this.assertActive();
    if (!['clockwise', 'counterclockwise', 'left', 'right', 'up', 'down'].includes(direction)) throw new TypeError('Choose clockwise or counterclockwise rotation.');
    if (!this.renderer) return false;
    if (this.view === '3d') { this.rotate3D(direction, 90); return true; }
    const cam = this.renderer.viewport?.camera;
    if (!cam || cam.quarterTurns === undefined) return false;
    cam.quarterTurns = ((cam.quarterTurns || 0) + (direction === 'counterclockwise' || direction === 'left' ? 3 : 1)) % 4;
    this.renderer.draw?.(); this.reportCamera();
    return true;
  }

  flipView() {
    this.assertActive();
    if (!this.renderer || this.kind !== 'pcb') return false;
    if (this.view === '3d') {
      const state = this.getCamera3D();
      const fromTop = !state || state.position[2] >= state.target[2];
      this.setCamera3D(fromTop ? 'bottom' : 'top');
      return true;
    }
    const cam = this.renderer.viewport?.camera;
    if (!cam) return false;
    cam.flipped = !cam.flipped;
    this.renderer.draw?.(); this.updateControls(); this.reportCamera();
    return cam.flipped;
  }

  fitPage() {
    this.assertActive();
    if (!this.renderer?.zoom_to_page || !['pcb','schematic'].includes(this.view)) return false;
    this.renderer.zoom_to_page();
    this.renderer.draw();
    this.reportCamera();
    return true;
  }

  setTheme(theme) {
    this.assertActive();
    if (!['light', 'dark'].includes(theme)) throw new TypeError('Theme must be light or dark.');
    this.theme = theme;
    this.root.style.background = theme === 'dark' ? '#181a1d' : '#f4f5f7';
    this.root.style.color = theme === 'dark' ? '#eaedf1' : '#1b222c';
    this.root.style.colorScheme = theme;
    if (this.view === '3d') this.renderer?.setTheme(theme === 'dark');
    else if (this.renderer) { this.renderer.dark = theme === 'dark'; this.renderer.draw(); }
    this.chrome.setTheme(theme);
    this.emit('themechange', {theme});
  }

  setMeasuring(enabled) {this.assertActive();if(this.view!=='manufacturing')throw new Error('Measurement requires manufacturing view.');this.renderer.setMeasuring(enabled);this.updateControls();}

  getLayers() { this.assertActive(); return [...(this.design?.layers || [])]; }
  setLayers(layers) { return inspection.setLayers(this,layers); }
  getLayerState() { return inspection.getLayerState(this); }
  setLayerPreset(preset) { return inspection.setLayerPreset(this,preset); }
  focusLayer(layer,options) { return inspection.focusLayer(this,layer,options); }
  clearLayerFocus() { return inspection.clearLayerFocus(this); }
  restoreLayerView() { return inspection.restoreLayerView(this); }
  fitFocusedLayer() { return inspection.fitFocusedLayer(this); }
  setHighlightStyle(mode,options) { return inspection.setHighlightStyle(this,mode,options); }
  getHighlightStyle() { this.assertActive();return {mode:this.highlightMode,color:this.highlightColor}; }

  /** Inspector dimensions are local to this instance and never refit the drawing. */
  setInspectorWidth(width) { this.assertActive(); return this.inspector.sizing.setWidth(width); }
  getPanelState() { this.assertActive(); return this.inspector.sizing.getState(); }

  /** Open a bounded contextual view of an explicitly supplied, already loaded drawing. */
  async openInset({sourceViewer = this, view, selection, target} = {}) {
    this.assertActive();
    const floatingRequest = !target;
    const request = floatingRequest ? this.floatingInsetRequest = (this.floatingInsetRequest || 0) + 1 : null;
    if (floatingRequest) this.pendingFloatingInset?.dispose();
    const {ViewerInset} = await import('./viewer-inset.mjs');
    this.assertActive();
    if (floatingRequest && request !== this.floatingInsetRequest) return null;
    let floating = null, inset = null;
    if (floatingRequest) {
      floating = this.host.ownerDocument.createElement('div');
      floating.style.cssText = 'position:absolute;z-index:8;left:8px;bottom:8px;width:min(360px,calc(100% - 16px));height:min(420px,calc(100% - var(--viewer-toolbar-height,48px) - 16px));min-height:0';
      // Keep a usable viewport while preparing, without covering the accepted preview.
      floating.style.visibility = 'hidden';
      target = floating; this.surface.append(floating);
    }
    try {
      inset = new ViewerInset(target, {parent:this, sourceViewer, view, selection});
      if (floating) this.pendingFloatingInset = inset;
      inset.addEventListener('dispose', () => {
        floating?.remove();
        if (this.pendingFloatingInset === inset) this.pendingFloatingInset = null;
        if (this.floatingInset === inset) {
          this.floatingInset = null;
          if (this.pendingFloatingInset) {
            ++this.floatingInsetRequest;
            this.pendingFloatingInset.dispose();
          }
        }
      }, {once:true});
      const ready = await inset.ready;
      if (!ready || floating && request !== this.floatingInsetRequest) { inset.dispose(); return null; }
      if (floating) {
        this.pendingFloatingInset = null;
        this.floatingInset?.dispose();
        this.floatingInset = inset;
        floating.style.visibility = '';
        this.setInspectorOpen(false);
      }
      return inset;
    } catch(error) {
      inset?.dispose(); floating?.remove();
      if (floating && request !== this.floatingInsetRequest) return null;
      throw error;
    } finally {
      if (this.pendingFloatingInset === inset) this.pendingFloatingInset = null;
    }
  }

  dispose() {
    if (this.disposed) return;
    this.clearAnalysis();
    this.stopCamera?.(); this.stopCamera = null;
    this.disposed = true;
    this.emit('dispose', null);
    this.loading.dispose();
    ++this.generation;
    this.pending?.abort();
    this.assetController?.abort();
    this.renderer?.dispose();
    this.sourceSnapshot = this.sourceKey = this.sourceParser = null;
    this.partHoverListeners?.clear();
    this.inheritedFonts = undefined;
    this.worksheetSource = undefined;
    this.viewMemory.clear();this.renderer = this.source = this.design = this.pending = this.project = null;
    this.inspector.dispose();
    this.chrome.dispose();
    this.root.remove();
    owners.delete(this.host);
  }
}

// Optional HTML integration; importing the library alone does not register tags.
export function registerKiCadViewer(tag = 'kicad-viewer') {
  if (customElements.get(tag)) return;
  customElements.define(tag, class extends HTMLElement {
    connectedCallback() {
      if (this.viewer) return;
      this.viewer = new KiCadViewer(this, { theme: this.getAttribute('theme') || 'light', inspectOnSelect:this.getAttribute('inspect-on-select')!=='false', highlightStyle:this.getAttribute('highlight-style')||'dim', highlightColor:this.getAttribute('highlight-color')||'source', appearance:this.getAttribute('appearance')||'realistic', allowDownload:this.hasAttribute('allow-download') && this.getAttribute('allow-download')!=='false' });
      for (const name of ['ready', 'select', 'measure', 'analysis', 'error', 'viewchange', 'camerachange']) this.viewer.addEventListener(name,
        event => this.dispatchEvent(new CustomEvent(`kicad:${name}`, { detail: event.detail })));
      if (this.getAttribute('src')) this.viewer.load(this.getAttribute('src'), {
        view: this.getAttribute('view') || undefined,
        file: this.getAttribute('file') || undefined,
        ref: this.getAttribute('ref') || undefined,
      }).catch(() => {});
    }
    disconnectedCallback() { this.viewer?.dispose(); this.viewer = null; }
  });
}
