#!/usr/bin/env node
/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
import {createServer} from 'node:http';
import {createReadStream,watch} from 'node:fs';
import {readdir,realpath,stat,readFile} from 'node:fs/promises';
import {resolve,relative,isAbsolute,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDrawingPath,safeRelativePath} from '../src/source-types.mjs';

const [folder='.', portArg='4178'] = process.argv.slice(2);
if (folder==='--help') {
  console.log('Usage: kicad-webview [project-directory] [port]');
  process.exit(0);
}
const port=Number(portArg);
if (!Number.isInteger(port)||port<0||port>65535) throw new RangeError('Choose a valid localhost port.');
const project=await realpath(folder);
const sdk=await realpath(fileURLToPath(new URL('..',import.meta.url)));
const commandFile='.webview-view.json';
const clients=new Set();
const changed=new Set();
const MAX_FILES=256;
const MAX_LISTING=4096;
const model=path=>/\.(?:wrl|glb)$/i.test(path);
const previewFile=path=>isDrawingPath(path)||model(path);
const relevant=path=>previewFile(path)||/\.kicad_pro$/i.test(path)||path===commandFile;
const encode=path=>path.split('/').map(encodeURIComponent).join('/');
const isInside=(root,path)=>{
  const rel=relative(root,path);
  return rel!==''&&!isAbsolute(rel)&&!rel.startsWith('..'+sep)&&rel!=='..'&&resolve(root,rel)===path;
};

async function manifest() {
  const files=[];
  let visited=0;
  async function walk(dir,prefix='',depth=0) {
    if (depth>12) return;
    for (const entry of await readdir(dir,{withFileTypes:true})) {
      if (++visited>MAX_LISTING) throw new RangeError('Too many entries. Choose the KiCad project directory.');
      if (entry.name.startsWith('.')) continue;
      const path=prefix+entry.name;
      if (!safeRelativePath(path)) continue;
      if (entry.isDirectory()) await walk(resolve(dir,entry.name),path+'/',depth+1);
      if (!entry.isFile()||!previewFile(path)) continue;
      files.push({path,url:'/files/'+encode(path)});
      if (files.length>MAX_FILES) throw new RangeError('Project preview is limited to 256 drawing and model files.');
    }
  }
  await walk(project);
  files.sort((a,b)=>a.path.localeCompare(b.path));
  const entry=files.find(file=>/\.kicad_pcb$/i.test(file.path))||files.find(file=>isDrawingPath(file.path));
  if (!entry) throw new Error('No saved drawing was found.');
  const worksheet=files.find(file=>file.path===entry.path.replace(/\.kicad_(sch|pcb)$/i,'.kicad_wks'));
  return {entry:entry.path,files,...(worksheet?.path.endsWith('.kicad_wks')?{worksheet:worksheet.path}:{})};
}

const send=(res,status,body,type='text/plain; charset=utf-8')=>{
  res.writeHead(status,{'Content-Type':type});
  res.end(body);
};
const flush=()=>{
  const message='data: '+JSON.stringify([...changed])+'\n\n';
  changed.clear();
  for (const client of clients) if (!client.write(message)) client.destroy();
};
let debounce;
const watcher=watch(project,{recursive:true},(_,name)=>{
  const path=name?.replaceAll('\\','/');
  if (!safeRelativePath(path)||!relevant(path)) return;
  changed.add(path);
  if (!debounce) debounce=setTimeout(()=>{debounce=null;flush();},180);
});
watcher.on('error',error=>console.error('Project watcher:',error.message));

async function regularFile(root,path,limit) {
  if (!safeRelativePath(path)) return null;
  const actual=await realpath(resolve(root,path)).catch(()=>null);
  if (!actual||!isInside(root,actual)) return null;
  const info=await stat(actual).catch(()=>null);
  return info?.isFile()&&info.size<=limit ? actual : null;
}

const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KiCad WebView</title><style>html,body,#viewer{height:100%;margin:0}body{background:#14243e}</style><main id="viewer"></main><script type="module" src="/client.mjs"></script></html>';
const server=createServer(async (req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  if (req.headers.host!=='127.0.0.1:'+server.address().port||req.headers['sec-fetch-site']==='cross-site') return send(res,403,'Local preview only.');
  if (req.method!=='GET') return send(res,405,'GET only.');
  try {
    const url=new URL(req.url,'http://127.0.0.1');
    const path=decodeURIComponent(url.pathname);
    if (path==='/') return send(res,200,html,'text/html; charset=utf-8');
    if (path==='/manifest.json') return send(res,200,JSON.stringify(await manifest()),'application/json');
    if (path==='/events') {
      if (clients.size>=12) return send(res,503,'Too many preview tabs.');
      res.writeHead(200,{'Content-Type':'text/event-stream'});
      res.write(': connected\n\n');
      clients.add(res);
      res.on('close',()=>clients.delete(res));
      return;
    }
    if (path==='/command.json') {
      const file=await regularFile(project,commandFile,8192);
      return file ? send(res,200,await readFile(file),'application/json') : send(res,404,'No view command.');
    }
    const sdkPath=path==='/client.mjs'?'scripts/workspace-client.mjs':path.slice(1);
    const isModule=path==='/client.mjs'||/^\/(?:src|engine)\/.*\.(?:js|mjs)$/.test(path);
    const projectPath=path.startsWith('/files/')?path.slice(7):'';
    const file= isModule ? await regularFile(sdk,sdkPath,32*1024*1024)
      : previewFile(projectPath) ? await regularFile(project,projectPath,256*1024*1024) : null;
    if (!file) return send(res,404,'File unavailable.');
    const ext=extname(file).toLowerCase();
    res.setHeader('Content-Type',isModule?'application/javascript; charset=utf-8'
      : ext==='.glb'?'model/gltf-binary':ext==='.zip'?'application/zip':'text/plain; charset=utf-8');
    const stream=createReadStream(file);
    res.on('close',()=>stream.destroy());
    stream.on('error',()=>res.destroy());
    stream.pipe(res);
  } catch (error) {
    if (!res.headersSent) send(res,400,error instanceof URIError?'Invalid URL.':error.message);
    else res.destroy();
  }
});
server.on('close',()=>watcher.close());
server.listen(port,'127.0.0.1',()=>console.log('KiCad WebView: http://127.0.0.1:'+server.address().port+'/'));
