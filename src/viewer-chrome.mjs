/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
import {viewerSourceValue} from './saved-source.mjs';
import {createLayerControls,createHighlightControls,INSPECTION_STYLE} from './inspection-controls.mjs';
import {createViewerNavigation,NAVIGATION_STYLE} from './viewer-navigation.mjs';
/* Compact, shadow-scoped chrome shared by every embedded drawing instance. */
const icons = {
  drawing: 'M5.5 3h13A1.5 1.5 0 0 1 20 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-15A1.5 1.5 0 0 1 5.5 3z M9 8v8l7-4z M6.5 10H9 M6.5 14H9 M16 12h1.8',
  layout: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M8 7.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z M16 13.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z M9.5 9h3l2.5 2.5v2 M7.5 16h3.5l2-2',
  cube: 'M12 2.5 20.5 7.2v9.6L12 21.5 3.5 16.8V7.2z M3.5 7.2 12 12l8.5-4.8 M12 12v9.5',
  fit: 'M4 8V5a1 1 0 0 1 1-1h3 M16 4h3a1 1 0 0 1 1 1v3 M4 16v3a1 1 0 0 0 1 1h3 M20 16v3a1 1 0 0 1-1 1h-3 M9 9h6v6H9z',
  page: 'M14 2.5H6A1.5 1.5 0 0 0 4.5 4v16A1.5 1.5 0 0 0 6 21.5h12a1.5 1.5 0 0 0 1.5-1.5V8z M14 2.5V8h5.5 M8 12.5h8 M8 16.5h5',
  zoomIn: 'M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M15.6 15.6 20.5 20.5 M10.5 7.5v6 M7.5 10.5h6',
  zoomOut: 'M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M15.6 15.6 20.5 20.5 M7.5 10.5h6',
  rotateCcw: 'M3 12a9 9 0 1 0 2.64-6.36L3 8 M3 3v5h5',
  rotateCw: 'M21 12a9 9 0 1 1-2.64-6.36L21 8 M21 3v5h-5',
  flip: 'M12 3v18 M4 7.5 9 12l-5 4.5z M20 7.5 15 12l5 4.5z',
  moon: 'M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z',
  sun: 'M12 3V1.5M12 22.5V21M3 12H1.5M22.5 12H21M5.6 5.6 4.5 4.5M19.5 19.5l-1.1-1.1M5.6 18.4l-1.1 1.1M19.5 4.5l-1.1 1.1M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  highlight: 'M6 6a1.6 1.6 0 1 0 0 3.2A1.6 1.6 0 0 0 6 6z M6 14.8a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z M7.6 7.6h3.2l2.6 2.4H20 M7.6 16.4h3.2l2.6-2.4H20',
  layers: 'M12 3 2.5 8 12 13l9.5-5z M2.5 12.5 12 17.5l9.5-5 M2.5 17 12 22l9.5-5',
  inspect: 'M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4.5 M16 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z M18.6 10.1 21 12.5 M8 12.5h4 M8 16h7',
  ruler: 'M21.3 8.7 8.7 21.3a1 1 0 0 1-1.4 0l-4.6-4.6a1 1 0 0 1 0-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4z M14.5 5.5l2 2 M11.5 8.5l2.5 2.5 M8.5 11.5l2 2 M5.5 14.5l2.5 2.5',
  notes: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 11v5.5 M12 7.5h.01',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M12 3v12 M7.5 10.5 12 15l4.5-4.5',
};
const STYLE=`:host{--viewer-bg:#f4f5f7;--viewer-bar:#ffffff;--viewer-raised:#eceff3;--viewer-ink:#1b222c;--viewer-muted:#5a6573;--viewer-border:#d4dae2;--viewer-hover:#e3e7ed;--viewer-accent:#2a7b68;--viewer-active:#e3f0ec;--viewer-active-ink:#163a31;--viewer-shadow:0 12px 32px rgba(24,28,34,.11);display:flex;position:relative;flex-direction:column;font:calc(12px * var(--ui-scale,1))/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums}:host([data-theme="dark"]){--viewer-bg:#181a1d;--viewer-bar:#202327;--viewer-raised:#282c31;--viewer-ink:#eaedf1;--viewer-muted:#9da5b0;--viewer-border:#363b42;--viewer-hover:#2e3339;--viewer-accent:#79d7c0;--viewer-active:#283634;--viewer-active-ink:#eaedf1;--viewer-shadow:0 16px 38px rgba(0,0,0,.48)}*{box-sizing:border-box;scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--viewer-muted) 38%,transparent) transparent}*::-webkit-scrollbar{width:6px;height:6px}*::-webkit-scrollbar-track{background:transparent}*::-webkit-scrollbar-thumb{background:color-mix(in srgb,var(--viewer-muted) 38%,transparent);border-radius:999px}*::-webkit-scrollbar-thumb:hover{background:color-mix(in srgb,var(--viewer-muted) 58%,transparent)}[hidden]{display:none!important}select option{background:var(--viewer-bar);color:var(--viewer-ink)}select option:disabled{color:var(--viewer-muted)}select{color-scheme:light;appearance:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%235a6573' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 7px center;padding-right:22px}:host([data-theme="dark"]) select{color-scheme:dark}.viewer-toolbar{display:flex;align-items:center;gap:8px;flex:0 0 auto;min-height:3.35em;padding:5px 10px;background:var(--viewer-bar);color:var(--viewer-ink);border-bottom:1px solid var(--viewer-border);z-index:10;min-width:0}.viewer-picker{display:inline-flex;align-items:center;gap:7px;min-width:0;flex:0 1 auto;max-width:clamp(180px,34cqw,340px);padding:2px 9px;min-height:2.5em;border:1px solid var(--viewer-border);border-radius:7px;background:var(--viewer-raised);color:var(--viewer-muted)}.viewer-picker>.viewer-icon{flex:0 0 auto;color:var(--viewer-muted)}.viewer-picker select{width:100%;min-width:0;max-width:100%;padding:4px 22px 4px 2px;border:0;background-color:transparent;color:var(--viewer-ink);font:600 1em/1.3 system-ui;overflow:hidden;text-overflow:ellipsis;cursor:pointer}.viewer-picker select option{background:#fff;color:#1b222c}:host([data-theme="dark"]) .viewer-picker select option{background:#202327;color:#eaedf1}.viewer-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--viewer-ink);font-weight:600}.viewer-views{display:flex;align-items:center;gap:2px;flex:0 0 auto;padding:2px;border:1px solid var(--viewer-border);border-radius:8px;background:var(--viewer-raised)}.viewer-toolbar :is(button,summary){display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:2.5em;min-height:2.35em;padding:5px 8px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--viewer-muted);font:600 .92em/1 system-ui;cursor:pointer;list-style:none;white-space:nowrap;transition:background-color .12s ease,color .12s ease,border-color .12s ease}.viewer-toolbar :is(button,summary):hover{color:var(--viewer-ink);background:var(--viewer-hover)}.viewer-toolbar button:disabled{opacity:.38;cursor:default}.viewer-toolbar button[aria-pressed="true"],.viewer-toolbar button[aria-expanded="true"]{color:var(--viewer-active-ink);background:var(--viewer-active);border-color:color-mix(in srgb,var(--viewer-accent) 48%,var(--viewer-border))}.viewer-views button{padding:5px 9px;min-height:2.2em}.viewer-actions{display:flex;align-items:center;gap:5px;flex:0 0 auto;margin-left:auto}.viewer-cluster{display:inline-flex;align-items:center;gap:2px;padding:2px;border:1px solid var(--viewer-border);border-radius:8px;background:var(--viewer-raised)}:is(.viewer-toolbar button,.viewer-toolbar select,.viewer-toolbar summary,.viewer-notes):focus-visible{outline:none;box-shadow:0 0 0 2px color-mix(in srgb,var(--viewer-accent) 32%,transparent);border-color:var(--viewer-accent)}.viewer-icon{display:inline-flex;width:1.35em;height:1.35em;align-items:center;justify-content:center;pointer-events:none}.viewer-icon svg{width:100%;height:100%;display:block}.viewer-layers{position:relative}.viewer-layers summary::-webkit-details-marker{display:none}.viewer-layers[open]>summary{color:var(--viewer-active-ink);background:var(--viewer-active);border-color:color-mix(in srgb,var(--viewer-accent) 48%,var(--viewer-border))}.viewer-layer-list{position:absolute;right:0;top:calc(100% + 8px);min-width:210px;max-height:min(320px,65vh);overflow:auto;padding:10px;border:1px solid var(--viewer-border);border-radius:10px;background:var(--viewer-bar);color:var(--viewer-ink);box-shadow:var(--viewer-shadow)}.viewer-layer-list label{display:flex;align-items:center;gap:8px;min-height:30px;white-space:nowrap;cursor:pointer}.viewer-layer-list input{width:15px;height:15px;margin:0;accent-color:var(--viewer-accent)}.viewer-notes{position:absolute;right:10px;top:52px;z-index:11;width:min(420px,calc(100% - 20px));max-height:calc(100% - 66px);overflow:auto;margin:0;padding:14px;border:1px solid var(--viewer-border);border-radius:10px;background:var(--viewer-bar);color:var(--viewer-ink);box-shadow:var(--viewer-shadow);font:1em/1.65 system-ui;white-space:pre-line;overflow-wrap:anywhere}.viewer-notes[data-error="true"]{border-color:#d9534f}.viewer-note-count{display:inline-flex;align-items:center;justify-content:center;min-width:15px;height:15px;padding:0 3px;border-radius:5px;background:var(--viewer-raised);border:1px solid var(--viewer-border);color:var(--viewer-muted);font-size:9px;font-variant-numeric:tabular-nums}@container (max-width:540px){.viewer-toolbar{flex-wrap:wrap;align-content:center;gap:4px 6px;padding:6px}.viewer-picker{flex:1 0 100%;max-width:none;min-height:32px}.viewer-views .viewer-icon{display:none}.viewer-picker select{font-size:16px;min-height:36px}.viewer-views button{padding-inline:7px;min-height:36px}.viewer-actions{flex:1 1 160px;flex-wrap:wrap;justify-content:flex-end;gap:4px}.viewer-toolbar :is(button,summary){min-width:36px;min-height:36px}.viewer-notes{top:calc(var(--viewer-toolbar-height,96px) + 8px);max-height:calc(100% - var(--viewer-toolbar-height,96px) - 16px)}.viewer-layers{position:static}.viewer-layer-list{position:absolute;left:8px;right:8px;top:calc(var(--viewer-toolbar-height,96px) + 6px);min-width:0;max-height:calc(100% - var(--viewer-toolbar-height,96px) - 14px);overscroll-behavior:contain}.viewer-layer-list label{min-height:44px;white-space:normal;overflow-wrap:anywhere}.viewer-layer-list input{width:20px;height:20px;flex-shrink:0}.viewer-layer-list input[type=search]{width:100%;font-size:16px!important}}@container (max-width:360px){.viewer-toolbar{gap:3px;padding-inline:5px}.viewer-toolbar :is(button,summary){min-width:29px;padding:5px}.viewer-picker{flex-basis:45px}.viewer-views{padding:2px}.viewer-views button{padding-inline:6px}.viewer-note-count{min-width:12px;padding:0 2px}}@container (max-width:240px){.viewer-toolbar{flex-wrap:wrap}.viewer-picker{flex:1 1 28px}}@media(pointer:coarse){.viewer-toolbar{min-height:52px}.viewer-notes{top:60px}.viewer-toolbar :is(button,summary){min-width:44px;min-height:44px}.viewer-views button,.viewer-layer-list label{min-height:44px}.viewer-picker select{font-size:16px;min-height:44px}}`;

const COMPACT_STYLE=`.viewer-toolbar{flex-wrap:wrap;overflow:visible;align-content:center;gap:5px 8px;min-height:3.3em;height:auto;padding:4px 8px}.viewer-picker{flex:1 1 140px;max-width:min(300px,100%);min-height:2.5em;overflow:hidden;gap:6px}.viewer-picker select{font:600 .96em/1.2 system-ui;min-height:2.3em;padding:2px 22px 2px 2px;max-width:100%}.viewer-name{font-size:1em}.viewer-views,.viewer-display-group{display:inline-flex;align-items:center;padding:2px;gap:2px;border:1px solid var(--viewer-border);border-radius:8px;background:var(--viewer-raised)}.viewer-views button,.viewer-display-group button,.viewer-toolbar button,.viewer-toolbar summary{box-sizing:border-box;min-width:2.35em;min-height:2.2em;height:2.2em;padding:4px 8px;font:600 .92em/1 system-ui}.viewer-views .viewer-icon{display:inline-flex}.viewer-actions{display:flex;align-items:center;justify-content:flex-end;flex:1 1 auto;min-width:0;flex-wrap:wrap;gap:5px;margin-left:auto}.viewer-actions>.viewer-cluster,.viewer-actions>.viewer-display-group{max-width:100%;flex-wrap:wrap}.viewer-expand-control{display:inline-flex;align-items:center;gap:6px;padding:0 8px;min-height:2.5em;border:1px solid var(--viewer-border);border-radius:8px;background:var(--viewer-raised);color:var(--viewer-muted);font:600 .92em/1 system-ui;white-space:nowrap}.viewer-expand-control input[type="range"]{width:68px;height:4px;margin:0;accent-color:var(--viewer-accent);cursor:pointer}.viewer-cluster>.viewer-layers{position:static}.viewer-cluster>.viewer-layers>summary{display:inline-flex;align-items:center;gap:5px}.viewer-cluster>.viewer-layers>summary::after{content:"Layers"}.viewer-cluster>.viewer-layers .viewer-layer-list{left:auto;right:8px;z-index:20}.viewer-more{position:static}.viewer-more>summary{gap:2px}.viewer-more>summary::-webkit-details-marker{display:none}.viewer-more[open]>summary{color:var(--viewer-active-ink);background:var(--viewer-active);border-color:color-mix(in srgb,var(--viewer-accent) 48%,var(--viewer-border))}.viewer-more-panel{position:absolute;z-index:12;right:8px;top:calc(var(--viewer-toolbar-height,40px) + 5px);display:grid;gap:3px;width:min(252px,calc(100cqw - 16px));max-height:calc(100% - var(--viewer-toolbar-height,40px) - 12px);overflow:auto;overscroll-behavior:contain;padding:6px;border:1px solid var(--viewer-border);border-radius:10px;background:var(--viewer-bar);color:var(--viewer-ink);box-shadow:var(--viewer-shadow)}.viewer-more-panel .viewer-layer-list{position:static;width:100%;max-height:none;margin-top:4px;box-shadow:none}.viewer-more-panel>button,.viewer-more-panel>.viewer-layers>summary{justify-content:flex-start;width:100%;min-height:30px;height:auto}.viewer-more-panel>button::after,.viewer-more-panel>.viewer-layers>summary::after{content:attr(aria-label);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}:host([data-inset="true"]) .viewer-picker:not([data-project-picker="true"]),:host([data-inset="true"]) .viewer-fit{display:none!important}@container (max-width:640px){.viewer-cluster>.viewer-layers>summary::after,.viewer-btn-label,.viewer-expand-control span{display:none}.viewer-expand-control input[type="range"]{width:52px}}@container (max-width:540px){.viewer-toolbar{flex-wrap:wrap;overflow-x:visible}.viewer-actions{flex-wrap:wrap}}@container (max-width:360px){.viewer-views button span:not(.viewer-icon){display:none}.viewer-views button{min-width:28px;padding:4px}.viewer-views .viewer-icon{display:inline-flex}}@media(pointer:coarse){.viewer-toolbar{min-height:42px;height:auto}.viewer-toolbar button,.viewer-toolbar summary,.viewer-views button,.viewer-picker select{min-width:32px;min-height:32px;height:32px;font-size:11px}}`;

/** Internal DOM module; the viewer keeps source/rendering state authoritative. */
export function createViewerChrome(viewer) {
  const doc = viewer.host.ownerDocument;
  const make = (tag, className) => { const node = doc.createElement(tag); if (className) node.className = className; return node; };
  const icon = name => {
    const node = make('span', 'viewer-icon');
    node.setAttribute('aria-hidden', 'true');
    // Constant owner-authored paths only; no design/user strings enter HTML.
    node.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="' + icons[name] + '"/></svg>';
    return node;
  };
  const style = make('style'); style.textContent = STYLE+NAVIGATION_STYLE+INSPECTION_STYLE+COMPACT_STYLE+`.viewer-altium-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font:700 .78em/1.4 system-ui;letter-spacing:.03em;color:#f5b971;background:rgba(245,185,113,.13);border:1px solid rgba(245,185,113,.42);white-space:nowrap}:host(:not([data-theme="dark"])) .viewer-altium-badge{color:#9a5406;background:rgba(196,112,14,.11);border-color:rgba(196,112,14,.38)}.viewer-net-bubble{position:absolute;z-index:8;left:0;top:0;max-width:min(440px,calc(100% - 16px));padding:5px 9px;border-radius:7px;border:1px solid var(--viewer-accent);background:var(--viewer-bar);color:var(--viewer-ink);box-shadow:var(--viewer-shadow);pointer-events:none;font:600 .92em/1.35 system-ui;white-space:normal;overflow-wrap:anywhere}.viewer-net-bubble small{display:block;font-weight:500;font-size:.86em;color:var(--viewer-muted)}:host([data-inset="true"]) .viewer-cam-cluster{display:none!important}@container (max-width:720px){.viewer-cam-cluster .viewer-cam-extra{display:none}}`;
  const toolbar = make('div', 'viewer-toolbar');
  toolbar.setAttribute('role', 'toolbar'); toolbar.setAttribute('aria-label', 'Drawing viewer controls');
  const picker = make('div', 'viewer-picker'), fileSelect = make('select'), fileName = make('span', 'viewer-name');
  fileSelect.setAttribute('aria-label', 'Project drawing'); fileSelect.title = 'Choose a project drawing';
  picker.append(icon('drawing'), fileSelect, fileName);
  const altiumBadge = make('span', 'viewer-altium-badge'); altiumBadge.textContent = 'Experimental · Altium'; altiumBadge.title = 'Converted in-browser from Altium Designer source (experimental)'; altiumBadge.hidden = true;
  const views = make('div', 'viewer-views');
  views.setAttribute('role', 'group'); views.setAttribute('aria-label', 'Drawing view');
  const actions = make('div', 'viewer-actions');
  const fail = error => setStatus(error.message, true);
  const button = (name, label, action, caption = '') => {
    const node = make('button'); node.type = 'button'; node.title = label; node.setAttribute('aria-label', label);
    node.append(icon(name));
    if (caption) { const text = make('span'); text.textContent = caption; node.append(text); }
    node.onclick = () => { Promise.resolve().then(action).catch(fail); };
    return node;
  };
  const layoutButton = button('layout', 'PCB layout', () => viewer.setView('pcb'), 'Layout');
  const threeButton = button('cube', '3D view', () => viewer.setView('3d'), '3D');
  views.append(layoutButton, threeButton);
  const zoomOutButton = button('zoomOut', 'Zoom out', () => viewer.zoomBy(1 / 1.25));
  const zoomInButton = button('zoomIn', 'Zoom in', () => viewer.zoomBy(1.25));
  const rotateCcwButton = button('rotateCcw', 'Rotate counterclockwise', () => viewer.rotateView('counterclockwise')); rotateCcwButton.className = 'viewer-cam-extra';
  const rotateCwButton = button('rotateCw', 'Rotate clockwise', () => viewer.rotateView('clockwise')); rotateCwButton.className = 'viewer-cam-extra';
  const flipButton = button('flip', 'Flip board side', () => viewer.flipView()); flipButton.className = 'viewer-cam-extra';
  const fitButton = button('fit', 'Fit drawing', () => viewer.fit()); fitButton.className='viewer-fit';
  const fitPageButton = button('page','Fit page',()=>{moreMenu.open=false;viewer.fitPage();});
  const themeButton = button('moon', 'Switch to dark theme', () => viewer.setTheme(viewer.theme === 'light' ? 'dark' : 'light'));
  const layerControls=createLayerControls(viewer,make,icon,fail),highlightControls=createHighlightControls(viewer,make,icon,fail);
  const layersMenu=layerControls.menu,layerList=layerControls.list,layerFilter=layerControls.filter;
  const notesButton = button('notes', 'Rendering notes', () => toggleNotes());
  const noteCount = make('span', 'viewer-note-count'); noteCount.hidden = true; notesButton.append(noteCount);
  notesButton.setAttribute('aria-expanded', 'false');
  const measureButton=button('ruler','Measure distance',()=>viewer.setMeasuring(!viewer.renderer?.measuring));
  const inspectorButton = button('inspect', 'Inspect properties and parts', () => { moreMenu.open=false; layersMenu.open=false; highlightControls.menu.open=false; toggleNotes(false); viewer.setInspectorOpen(!viewer.inspector.isOpen()); });
  const inspectLabel = make('span', 'viewer-btn-label'); inspectLabel.textContent = 'Properties'; inspectorButton.append(inspectLabel);
  inspectorButton.setAttribute('aria-expanded', 'false');
  const downloadButton = button('download', 'Download current file', () => viewer.downloadCurrentFile());
  const downloadLabel = make('span', 'viewer-btn-label'); downloadLabel.textContent = 'Download'; downloadButton.append(downloadLabel);
  downloadButton.className = 'viewer-download'; downloadButton.hidden = true;
  const displayGroup = make('div', 'viewer-display-group'); displayGroup.setAttribute('role', 'group'); displayGroup.setAttribute('aria-label', '3D display options'); displayGroup.hidden = true;
  const displayButtons = [['realistic', 'Realistic'], ['layers', 'Layers'], ['translucent', 'Translucent']].map(([mode, text]) => {
    const btn = make('button'); btn.type = 'button'; btn.textContent = text; btn.title = '3D display: ' + text; btn.setAttribute('aria-label', '3D display: ' + text); btn.setAttribute('aria-pressed', 'false');
    btn.onclick = () => { Promise.resolve().then(() => viewer.setAppearance(mode)).catch(fail); };
    displayGroup.append(btn);
    return [mode, btn];
  });
  const expandControl = make('label', 'viewer-expand-control'); expandControl.hidden = true;
  const expandCaption = make('span'); expandCaption.textContent = 'Expand';
  const expandSlider = make('input'); expandSlider.type = 'range'; expandSlider.min = '0'; expandSlider.max = '100'; expandSlider.step = '1'; expandSlider.value = '0';
  expandSlider.title = 'Expand 3D layers'; expandSlider.setAttribute('aria-label', 'Expand 3D layers');
  expandSlider.oninput = () => { Promise.resolve().then(() => viewer.setExpand(Number(expandSlider.value), { animate: false })).catch(fail); };
  expandControl.append(expandCaption, expandSlider);
  const fitLabel = make('span', 'viewer-btn-label'); fitLabel.textContent = 'Fit'; fitButton.append(fitLabel);
  const camCluster = make('div', 'viewer-cluster viewer-cam-cluster');
  camCluster.setAttribute('role', 'group'); camCluster.setAttribute('aria-label', 'Zoom, rotate and fit controls');
  camCluster.append(zoomOutButton, zoomInButton, rotateCcwButton, rotateCwButton, flipButton, fitButton);
  const moreMenu=make('details','viewer-more'),moreSummary=make('summary'),morePanel=make('div','viewer-more-panel');
  moreSummary.textContent='More';moreSummary.title='More viewer tools';moreSummary.setAttribute('aria-label','More viewer tools');
  morePanel.append(fitPageButton,measureButton,themeButton,highlightControls.menu,notesButton);moreMenu.append(moreSummary,morePanel);
  const inspectCluster = make('div', 'viewer-cluster');
  inspectCluster.append(layersMenu, inspectorButton, downloadButton, moreMenu);
  actions.append(displayGroup,expandControl,camCluster,inspectCluster);
  toolbar.append(picker, altiumBadge, views, actions);
  const netBubble = make('div', 'viewer-net-bubble'); netBubble.hidden = true; netBubble.setAttribute('aria-hidden', 'true');
  const netBubbleName = make('div'), netBubbleMeta = make('small'); netBubble.append(netBubbleName, netBubbleMeta);
  function showNetBubble(info) {
    if (!info?.netName || viewer.view !== 'pcb') { netBubble.hidden = true; return; }
    if (netBubble.parentNode !== viewer.stage) viewer.stage.append(netBubble);
    netBubbleName.textContent = info.netName;
    const meta = [info.padLabel, info.layer].filter(Boolean).join(' · ');
    netBubbleMeta.textContent = meta;
    netBubbleMeta.hidden = !meta;
    netBubble.hidden = false;
    const maxW = Math.max(120, (info.width || 600) - 180), maxH = Math.max(48, (info.height || 400) - 48);
    const left = Math.max(8, Math.min(maxW, Math.round((info.x || 0) + 14)));
    const top = Math.max(8, Math.min(maxH, Math.round((info.y || 0) + 14)));
    netBubble.style.left = left + 'px';
    netBubble.style.top = top + 'px';
  }
  function hideNetBubble() { netBubble.hidden = true; }
  const ToolbarObserver=doc.defaultView?.ResizeObserver||globalThis.ResizeObserver;
  const toolbarObserver=ToolbarObserver?new ToolbarObserver(()=>{const height=toolbar.getBoundingClientRect().height;viewer.root.style.setProperty('--viewer-toolbar-height',height+'px');}):null;
  toolbarObserver?.observe(toolbar);
  const navigation=createViewerNavigation(viewer,fail);
  const status = viewer.status;
  status.className = 'viewer-notes'; status.hidden = true; status.tabIndex = 0;
  status.setAttribute('aria-label', 'Rendering notes');
  let messages = [], notesOpen = false, layerSignature = null;
  let displayedTheme = null, displayedProject, displayedFiles = [];
  function toggleNotes(open = !notesOpen) {
    notesOpen = Boolean(open); status.hidden = !notesOpen;
    if(notesOpen){moreMenu.open=false;layersMenu.open=false;highlightControls.menu.open=false;}
    if (notesOpen) viewer.inspector?.toggle(false);
    notesButton.setAttribute('aria-expanded', String(notesOpen));
  }
  function setStatus(value, error = false) {
    messages = (Array.isArray(value) ? value : value ? [value] : []).map(String).filter(Boolean);
    status.textContent = messages.length ? messages.join('\n\n') : 'No rendering notes for this drawing.';
    status.setAttribute('data-error', String(error));
    noteCount.textContent = String(messages.length); noteCount.hidden = !messages.length;
    notesButton.title = messages.length ? 'Rendering notes (' + messages.length + ')' : 'Rendering notes';
    if (error) toggleNotes(true);
  }
  function setTheme(theme) {
    if (theme === displayedTheme) return;
    displayedTheme = theme;
    viewer.root.setAttribute('data-theme', theme);
    themeButton.replaceChildren(icon(theme === 'dark' ? 'sun' : 'moon'));
    themeButton.title = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    themeButton.setAttribute('aria-label', themeButton.title);
  }
  function update() {
    navigation.update();
    const hasProject = Boolean(viewer.project);
    picker.setAttribute('data-project-picker', String(hasProject));
    fileSelect.hidden = !hasProject; fileName.hidden = hasProject;
    fileName.textContent = viewer.path?.split('/').at(-1) || 'KiCad viewer'; fileName.title = viewer.path || 'Read-only KiCad viewer';
    const files = viewer.getFiles().filter(file => !/\.(wrl|glb)$/i.test(file.path)).map(file => file.path);
    if (displayedProject !== viewer.project || files.length !== displayedFiles.length || files.some((path, index) => path !== displayedFiles[index])) {
      displayedProject = viewer.project; displayedFiles = files;
      fileSelect.replaceChildren(...files.map(path => {
        const option = make('option'); option.value = path; option.textContent = path; return option;
      }));
    }
    fileSelect.value = viewer.path || '';
    layoutButton.hidden = threeButton.hidden = views.hidden = viewer.kind !== 'pcb';
    layoutButton.setAttribute('aria-pressed', String(viewer.view === 'pcb'));
    threeButton.setAttribute('aria-pressed', String(viewer.view === '3d'));
    const is3d = viewer.view === '3d' && Boolean(viewer.renderer);
    displayGroup.hidden = !is3d || typeof viewer.renderer?.setAppearance !== 'function';
    const activeAppearance = is3d ? (viewer.renderer?.getAppearance?.() || viewer.modelOptions?.appearance || 'realistic') : null;
    for (const [mode, btn] of displayButtons) btn.setAttribute('aria-pressed', String(mode === activeAppearance));
    expandControl.hidden = !is3d || !(viewer.renderer?.setExpand || viewer.renderer?.setExplode);
    if (!expandControl.hidden) {
      const amount = Math.round(Number(viewer.renderer?.getExpand?.() ?? viewer.renderer?.getExplode?.() ?? 0) || 0);
      expandSlider.value = String(Math.max(0, Math.min(100, amount)));
    }
    downloadButton.hidden = !viewer.allowDownload || !viewerSourceValue(viewer);
    altiumBadge.hidden = !viewer.altiumExperimental;
    const hasRenderer = Boolean(viewer.renderer);
    fitButton.disabled = zoomInButton.disabled = zoomOutButton.disabled = !hasRenderer;
    rotateCcwButton.disabled = rotateCwButton.disabled = !hasRenderer || viewer.view === 'manufacturing';
    flipButton.hidden = viewer.kind !== 'pcb';
    flipButton.disabled = !hasRenderer;
    flipButton.setAttribute('aria-pressed', String(Boolean(viewer.view === 'pcb' && viewer.renderer?.viewport?.camera?.flipped)));
    if (viewer.view !== 'pcb') hideNetBubble();
    fitPageButton.hidden = !viewer.renderer || !['pcb','schematic'].includes(viewer.view);
    measureButton.hidden=viewer.view!=='manufacturing';measureButton.setAttribute('aria-pressed',String(Boolean(viewer.renderer?.measuring)));
    layerControls.update();highlightControls.update();
    setTheme(viewer.theme);
  }
  const onExpandChange = event => {
    const amount = Math.round(Number(event?.detail?.amount ?? 0) || 0);
    expandSlider.value = String(Math.max(0, Math.min(100, amount)));
  };
  viewer.addEventListener?.('expandchange', onExpandChange);
  layerControls.menu.ontoggle=()=>{if(layersMenu.open){moreMenu.open=false;highlightControls.menu.open=false;toggleNotes(false);viewer.inspector.toggle(false);}};
  moreMenu.ontoggle=()=>{
    if (moreMenu.open) { layersMenu.open=false; toggleNotes(false); viewer.inspector.toggle(false); }
    else highlightControls.menu.open=false;
  };
  highlightControls.menu.ontoggle=()=>{if(highlightControls.menu.open){layerControls.menu.open=false;toggleNotes(false);viewer.inspector.toggle(false);}};
  fileSelect.onchange = () => viewer.openFile(fileSelect.value).catch(fail);
  const menus = [highlightControls.menu, layersMenu, moreMenu];
  const dismissOutside = event => {
    const path = event.composedPath();
    for (const menu of menus) if (menu.open && !path.includes(menu)) menu.open = false;
  };
  const escape = event => {
    if (event.key !== 'Escape') return;
    const open = menus.find(menu => menu.open);
    if (open) {
      open.open = false;
      open.firstElementChild?.focus();
    } else toggleNotes(false);
  };
  viewer.surface.addEventListener?.('pointerdown', dismissOutside);
  viewer.surface.addEventListener?.('keydown', escape);
  return {
    style, toolbar, views, morePanel, camCluster, fileSelect, altiumBadge, layoutButton, threeButton, zoomInButton, zoomOutButton, rotateCcwButton, rotateCwButton, flipButton, fitButton, moreMenu, themeButton, layersMenu, layerList, notesButton, measureButton, inspectorButton, layerFilter, downloadButton, displayGroup, expandControl, expandSlider, navigation, netBubble,
    update, setTheme, setStatus, toggleNotes, showNetBubble, hideNetBubble,
    dispose() {
      navigation.dispose();
      netBubble.remove();
      viewer.removeEventListener?.('expandchange', onExpandChange);
      moreMenu.ontoggle=layerControls.menu.ontoggle=highlightControls.menu.ontoggle=null;layerControls.dispose();highlightControls.dispose();
      toolbarObserver?.disconnect();
      viewer.surface.removeEventListener?.('keydown', escape);
      viewer.surface.removeEventListener?.('pointerdown', dismissOutside);
      for (const node of [layoutButton, threeButton, zoomOutButton, zoomInButton, rotateCcwButton, rotateCwButton, flipButton, fitButton, fitPageButton, themeButton, notesButton, measureButton, inspectorButton, downloadButton, ...displayButtons.map(([,b]) => b)]) node.onclick = null;
      fileSelect.onchange = layerFilter.oninput = expandSlider.oninput = null;
    },
  };
}
