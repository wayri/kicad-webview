/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
import {WorkspaceViewer} from '/src/index.mjs';

const viewer=new WorkspaceViewer('#viewer');
const eventSource=new EventSource('/events');
const pending=new Set();
let processing=false;
let lastCommand=null;
let manifestSignature=null;

async function refresh(changes) {
  const response=await fetch('/manifest.json');
  if (!response.ok) throw new Error(await response.text());
  const manifest=await response.json();
  const signature=JSON.stringify(manifest);
  const onlyInactive=changes.every(file=>/\.kicad_(sch|pcb)$/i.test(file)&&file!==viewer.path);
  if (signature===manifestSignature&&onlyInactive) return;
  if (await viewer.refreshProject(manifest)) manifestSignature=signature;
}

async function applyCommand() {
  const response=await fetch('/command.json');
  if (!response.ok) return;
  const text=await response.text();
  if (text===lastCommand) return;
  const command=JSON.parse(text);
  await viewer.applyViewCommand(command);
  lastCommand=text;
}

async function processUpdates() {
  if(processing)return;
  processing=true;
  try {
    while(pending.size) {
      const current=[...pending];
      pending.clear();
      try {
        const files=current.filter(file=>file!=='.webview-view.json');
        if(files.length) await refresh(files);
        if(current.includes('.webview-view.json')) await applyCommand();
      } catch(error) {
        if (!viewer.disposed) viewer.chrome.setStatus(error.message,true);
      }
    }
  } finally {processing=false;}
}
eventSource.onmessage=event=>{
  for(const path of JSON.parse(event.data))pending.add(path);
  void processUpdates();
};
eventSource.onopen=()=>{
  pending.add('project');
  void processUpdates();
};
window.addEventListener('pagehide',()=>{
  eventSource.close();
  pending.clear();
  viewer.dispose();
},{once:true});
