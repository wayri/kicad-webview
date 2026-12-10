/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
const CAP = 8 * 1024 * 1024;
const MAX_SAMPLES = 250_000;
const MAX_COLUMNS = 32;
const number = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
function bounded(text) {
  if (typeof text!=='string' || text.length>CAP) throw new RangeError('Simulation input is limited to 8 Mi characters.');
  return text.replace(/^\uFEFF/,'');
}
function strings(values) {
  if (!Array.isArray(values)) return [];
  return values.slice(0,256).filter(value=>typeof value==='string').map(value=>value.slice(0,8192));
}

/** Modern KiCad JSON simulator workbook. SPICE inputs are displayed as text. */
export function parseSimulationWorkbook(text) {
  let input;
  try { input = JSON.parse(bounded(text)); }
  catch (error) {
    if (error instanceof RangeError) throw error;
    throw new Error('Open a JSON-format KiCad simulation workbook. Legacy text workbooks need to be resaved in KiCad.');
  }
  if (!Number.isSafeInteger(input?.version) || input.version<1 || !Array.isArray(input.tabs) || input.tabs.length>128)
    throw new TypeError('The workbook needs a version and up to 128 saved analysis tabs.');
  const tabs = input.tabs.map(tab=>{
    if (!tab || typeof tab!=='object' || Array.isArray(tab)) throw new TypeError('Invalid workbook analysis tab.');
    return {
      analysis: typeof tab.analysis==='string' ? tab.analysis.slice(0,120) : 'Saved analysis',
      commands: strings(tab.commands),
      signals: strings(Array.isArray(tab.traces) ? tab.traces.slice(0,256).map(trace=>trace?.signal) : []),
      measurements: strings(Array.isArray(tab.measurements) ? tab.measurements.slice(0,256).map(item=>item?.expr) : []),
    };
  });
  return {version:input.version,tabs,userDefinedSignals:strings(input.user_defined_signals)};
}

function fields(line, delimiter) {
  const row = [];
  let start = 0;
  let quote = false;
  for (let i=0;i<=line.length;i++) {
    if (line[i]==='"') {
      if (quote && line[i+1]==='"') i++;
      else quote=!quote;
    }
    if (i===line.length || (!quote && line[i]===delimiter)) {
      const value=line.slice(start,i).trim();
      row.push(value.startsWith('"')&&value.endsWith('"') ? value.slice(1,-1).replaceAll('""','"') : value);
      start=i+1;
      if (row.length>MAX_COLUMNS+1) throw new RangeError('Plot CSV supports up to 32 columns.');
    }
  }
  if (quote) throw new TypeError('Plot CSV contains an unclosed quote.');
  return row;
}

/** Parse a saved real-valued plot table with one shared X column and one or more Y traces. */
export function parseSimulationCSV(text) {
  text = bounded(text).trim();
  const lines = () => text.matchAll(/[^\r\n]+/g);
  let rowCount = 0;
  for (const [line] of lines()) if (line.trim()) rowCount++;
  if (rowCount<2 || rowCount>MAX_SAMPLES+1) throw new RangeError('Plot CSV requires 1 to 250,000 data rows.');
  const iter=lines();
  const header=iter.next().value[0];
  const delimiter=[';', '\t', ','].find(separator=>fields(header,separator).length>1);
  if (!delimiter) throw new TypeError('Plot CSV requires a header with one X column and at least one trace.');
  const names=fields(header,delimiter);
  // Some KiCad exports use a trailing separator on every line.
  const trailing=names.at(-1)==='';
  if (trailing) names.pop();
  if (names.length<2 || names.length>MAX_COLUMNS || names.some(name=>!name||name.length>256)) throw new TypeError('Invalid plot column names.');
  if ((rowCount-1)*names.length>1_000_000) throw new RangeError('Plot CSV is limited to one million numbers.');
  const values=names.map(()=>new Float64Array(rowCount-1));
  let index=0;
  for (const [line] of iter) {
    if (!line.trim()) continue;
    const row=fields(line,delimiter);
    if (trailing && row.at(-1)==='') row.pop();
    if (row.length!==names.length) throw new TypeError('Plot row '+(index+2)+' has an unexpected column count.');
    for (let column=0;column<row.length;column++) {
      const raw=delimiter===';' ? row[column].replace(',','.') : row[column];
      const value=Number(raw);
      if (!number.test(raw)||!Number.isFinite(value)) throw new TypeError('Plot row '+(index+2)+' contains nonfinite or invalid data.');
      values[column][index]=value;
    }
    index++;
  }
  return {xLabel:names[0],x:values[0],series:names.slice(1).map((name,i)=>({name,values:values[i+1]}))};
}

export function mountSimulationResults(mount, {workbook, plot}={}) {
  if (workbook===undefined && plot===undefined) throw new TypeError('Provide a workbook or simulation CSV.');
  const setup=workbook===undefined ? null : parseSimulationWorkbook(workbook);
  const data=plot===undefined ? null : parseSimulationCSV(plot);
  const doc=mount.ownerDocument;
  const make=(tag,text)=>{const node=doc.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
  const panel=make('section');
  panel.className='workspace-simulation';
  if (setup) {
    const details=make('details');
    details.open=!data;
    details.append(make('summary','Simulation setup · workbook v'+setup.version));
    for (const tab of setup.tabs) {
      details.append(make('h3',tab.analysis),make('pre',[...tab.commands,...tab.signals,...tab.measurements].join('\n')));
    }
    if (setup.userDefinedSignals.length) details.append(make('h3','User-defined signals'),make('pre',setup.userDefinedSignals.join('\n')));
    panel.append(details);
  }
  if (data) {
    const label=make('label','Trace ');
    const select=make('select'), summary=make('p');
    for (const {name} of data.series) select.append(make('option',name));
    label.append(select);
    const ns='http://www.w3.org/2000/svg';
    const svg=doc.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 800 300');
    svg.setAttribute('role','img');
    const curve=doc.createElementNS(ns,'path');
    curve.setAttribute('fill','none');
    curve.setAttribute('stroke','currentColor');
    curve.setAttribute('stroke-width','1.5');
    svg.append(curve);
    const draw=()=>{
      const trace=data.series[select.selectedIndex];
      const {x}=data, y=trace.values;
      let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;
      for(let i=0;i<x.length;i++){
        loX=Math.min(loX,x[i]);hiX=Math.max(hiX,x[i]);
        loY=Math.min(loY,y[i]);hiY=Math.max(hiY,y[i]);
      }
      const project=(value,lo,hi)=>lo===hi ? .5 : ((value/2)-(lo/2))/((hi/2)-(lo/2) || Number.MIN_VALUE);
      const points=[];
      const step=Math.ceil(x.length/760);
      const put=i=>points.push((10+780*project(x[i],loX,hiX)).toFixed(2)+' '+(290-280*project(y[i],loY,hiY)).toFixed(2));
      for(let first=0;first<x.length;first+=step){
        const end=Math.min(x.length,first+step);
        let low=first, high=first;
        for(let i=first+1;i<end;i++){
          if(y[i]<y[low])low=i;
          if(y[i]>y[high])high=i;
        }
        put(first);
        if(low!==high){put(Math.min(low,high));put(Math.max(low,high));}
        if(end>first+1)put(end-1);
      }
      curve.setAttribute('d',points.length===1?'M'+points[0]+' h1':'M'+points.join(' L'));
      svg.setAttribute('aria-label',trace.name+' versus '+data.xLabel);
      summary.textContent=data.xLabel+': '+loX+' to '+hiX+' · '+trace.name+': '+loY+' to '+hiY+' · '+x.length+' saved samples';
    };
    select.onchange=draw;
    draw();
    panel.append(label,svg,summary);
  }
  mount.replaceChildren(panel);
}
