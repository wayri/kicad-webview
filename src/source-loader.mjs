/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
/* Public, browser-only source resolution. No service credentials or filesystem access. */
import { isDrawingPath, isAltiumPath, isManufacturingPath, isArchivePath, isWorksheetPath } from './source-types.mjs';
import { detectManufacturing } from './manufacturing/index.mjs';
import {retainDownloadedBoard} from './saved-source.mjs';
import { MAX_SOURCE_BYTES } from './project-bounds.mjs';
const MAX_SOURCE = MAX_SOURCE_BYTES;
const MAX_METADATA = 8 * 1024 * 1024;
const MAX_ASSET = 8 * 1024 * 1024;
const MAX_FILES = 256;
const drawing = isDrawingPath;
const supported = path => drawing(path) || /\.(wrl|glb)$/i.test(path);
const sha = value => typeof value === 'string' && /^[a-f\d]{40}$/i.test(value);

export function httpURL(input, base) {
  if (!(input instanceof URL) && (typeof input !== 'string' || !input || input.length > 8192))
    throw new TypeError('Supply a non-empty design URL.');
  const url = new URL(input, base);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
    throw new TypeError('Use an HTTP(S) design URL without embedded credentials.');
  return url;
}

function credentialMode(value) {
  if (!['omit', 'same-origin'].includes(value)) throw new TypeError('Credentials must be omit or same-origin.');
  return value;
}

async function cancelBody(response) {
  try { await response.body?.cancel(); } catch { /* Preserve the original request/limit failure. */ }
}

async function readResponse(url, { signal, credentials = 'omit', limit = MAX_SOURCE, retainBoardBytes = false } = {}, binary = false) {
  credentialMode(credentials);
  if (!Number.isSafeInteger(limit) || limit <= 0 || limit > MAX_SOURCE) throw new TypeError('Invalid download limit.');
  signal?.throwIfAborted();
  const response = await fetch(httpURL(url), { signal, credentials, referrerPolicy: 'no-referrer' });
  if (signal?.aborted) { await cancelBody(response); signal.throwIfAborted(); }
  if (!response.ok) {
    await cancelBody(response);
    throw new Error(`Design request failed (${response.status}).`);
  }
  const tooLarge = () => new Error(`Design exceeds the ${limit === MAX_SOURCE ? '256 MiB' : limit + ' byte'} download limit.`);
  const advertised = Number(response.headers.get('content-length'));
  if (advertised > limit) {
    await cancelBody(response);
    throw tooLarge();
  }
  if (!response.body?.getReader) throw new Error('Streaming downloads are unavailable; use loadSource.');
  const reader = response.body.getReader(), decoder = new TextDecoder();
  const type = response.headers.get('content-type') || '';
  const encoding = response.headers.get('content-encoding');
  const reserveBoard = retainBoardBytes && !binary && Number.isSafeInteger(advertised)
    && advertised > MAX_METADATA && (!encoding || encoding === 'identity')
    && !/\bapplication\/(?:[a-z\d.+-]+\+)?json\b/i.test(type);
  let boardBytes = reserveBoard ? new Uint8Array(advertised) : null;
  let chunks = binary ? [] : null;
  let size = 0, source = '';
  try {
    for (;;) {
      signal?.throwIfAborted();
      const { done, value } = await reader.read();
      signal?.throwIfAborted();
      if (done) break;
      size += value.byteLength;
      if (size > limit) throw tooLarge();
      if (boardBytes && size <= boardBytes.length) {
        boardBytes.set(value, size-value.byteLength);
      } else if (boardBytes) {
        // An inaccurate length header falls back to bounded streaming decode.
        source = decoder.decode(boardBytes.subarray(0,size-value.byteLength),{stream:true});
        boardBytes = null;
        source += decoder.decode(value,{stream:true});
      } else if (binary) chunks.push(value.slice());
      else source += decoder.decode(value, { stream: true });
    }
    if (!binary && !boardBytes) source += decoder.decode();
  } finally { try { await reader.cancel(); } catch { /* Cleanup must not mask cancellation or size errors. */ } }
  let bytes;
  if (binary) {
    bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  }
  const sourcePayload = boardBytes ? retainDownloadedBoard(size === boardBytes.length ? boardBytes : boardBytes.slice(0, size)) : undefined;
  if (sourcePayload) source = sourcePayload.text();
  return { source, sourcePayload, bytes, size, type, url: response.url || String(url) };
}

export async function fetchBytes(url, options = {}) { return (await readResponse(url, options, true)).bytes; }

export async function fetchText(url, options = {}) {
  return (await readResponse(url, options)).source;
}

/** A renderer-compatible linked-model response, preserving the downloaded bytes. */
export async function fetchAsset(url, { signal, credentials = 'omit' } = {}) {
  const { bytes } = await readResponse(url, { signal, credentials, limit: MAX_ASSET }, true);
  let binary = '';
  // Keep each call's argument count bounded on all supported browser engines.
  for (let offset = 0; offset < bytes.length; offset += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  return { base64: btoa(binary) };
}

function safePath(path) {
  return typeof path === 'string' && path.length > 0 && path.length <= 1000 &&
    !/[\\\x00-\x1f\x7f%?#:]/.test(path) &&
    path.split('/').every(part => part && part !== '.' && part !== '..');
}

function parseJSON(text) {
  try { return JSON.parse(text); }
  catch { throw new Error('Expected a valid project manifest or repository JSON response.'); }
}

function normalizeManifest(manifest, baseURL) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest) ||
      !Array.isArray(manifest.files) || !manifest.files.length || manifest.files.length > MAX_FILES)
    throw new TypeError('A project manifest needs between 1 and 256 files.');
  const seen = new Set();
  const files = manifest.files.map(item => {
    if (!item || !safePath(item.path) || !supported(item.path) || typeof item.url !== 'string' || !item.url)
      throw new TypeError('Each manifest file needs a safe relative drawing/model path and HTTP(S) URL.');
    if (seen.has(item.path)) throw new TypeError('Project file paths must be unique.');
    seen.add(item.path);
    return Object.freeze({ path: item.path, url: httpURL(item.url, baseURL).href });
  });
  if (!files.some(item => drawing(item.path))) throw new TypeError('A project must contain a supported KiCad, manufacturing or ZIP drawing.');
  if (manifest.entry !== undefined && (!safePath(manifest.entry) || !files.some(item => item.path === manifest.entry && drawing(item.path))))
    throw new TypeError('The project entry must name a listed supported drawing.');
  if (manifest.worksheet !== undefined && !files.some(item=>item.path===manifest.worksheet&&isWorksheetPath(item.path)))
    throw new TypeError('The manifest worksheet must name a listed .kicad_wks file.');
  return { files: Object.freeze(files), ...(manifest.worksheet!==undefined?{worksheet:manifest.worksheet}:{}), ...(manifest.entry !== undefined ? { entry: manifest.entry } : {}) };
}

const isPCB = path => /\.kicad_pcb$/i.test(path);

async function loadProject(project, options) {
  const requested = options.file || project.entry;
  const entry = requested ? project.files.find(item => item.path === requested && drawing(item.path))
    : [...project.files].filter(item => drawing(item.path)).sort((a, b) => {
      const pcbFirst = Number(/\.(?:kicad_pcb|pcbdoc)$/i.test(b.path)) - Number(/\.(?:kicad_pcb|pcbdoc)$/i.test(a.path));
      const nonPrj = Number(/\.prjpcb$/i.test(a.path)) - Number(/\.prjpcb$/i.test(b.path));
      return pcbFirst || nonPrj || Number(isWorksheetPath(a.path))-Number(isWorksheetPath(b.path)) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
    })[0];
  if (!entry) throw new Error('The requested project drawing is not listed.');
  const retained = Object.freeze({ ...project, entry: entry.path });
  if (isArchivePath(entry.path)) return { archive: await fetchBytes(entry.url, options), path: entry.path, project: retained };
  if (options.metadataOnly) return {path:entry.path,project:retained};
  if (project.files.some(item => isAltiumPath(item.path)) && (isAltiumPath(entry.path) || !requested)) {
    const { convertAltiumFileSet } = await import('./altium-importer.mjs');
    const fetched = [];
    let total = 0;
    for (const item of project.files.filter(f => isAltiumPath(f.path))) {
      const bytes = await fetchBytes(item.url, { ...options, limit: 64 * 1024 * 1024 });
      total += bytes.byteLength;
      if (total > 128 * 1024 * 1024) throw new Error('Altium project exceeds 128 MiB.');
      fetched.push({ path: item.path, bytes });
    }
    const converted = convertAltiumFileSet(fetched);
    const chosen = requested ? converted.files.find(f => f.originalAltiumPath === requested || f.path === requested) : null;
    return { altiumFiles: converted.files, altiumWarnings: converted.warnings, path: chosen?.path || converted.files[0]?.path || entry.path, project: retained };
  }
  if (isManufacturingPath(entry.path)) {
    const files=[]; let total=0;
    for(const item of project.files.filter(item=>isManufacturingPath(item.path))) {
      const source=await fetchText(item.url,{...options,limit:32*1024*1024}); total+=new TextEncoder().encode(source).byteLength;
      if(total>128*1024*1024)throw new Error('Manufacturing project exceeds 128 MiB.');
      if(!item.path.toLowerCase().endsWith('.txt')||detectManufacturing(source,item.path))files.push({path:item.path,source});
    }
    const chosen=files.find(file=>file.path===entry.path)||(!requested?files[0]:null);
    if(!chosen)throw new Error('The requested manufacturing entry was not recognized as Gerber or Excellon.');
    const recognized=new Set(files.map(file=>file.path));
    return {files,path:chosen.path,project:Object.freeze({...retained,entry:chosen.path,files:Object.freeze(project.files.filter(file=>!file.path.toLowerCase().endsWith('.txt')||recognized.has(file.path)))})};
  }
  const {source,sourcePayload} = await readResponse(entry.url,{...options,retainBoardBytes:isPCB(entry.path),...(isWorksheetPath(entry.path)?{limit:2*1024*1024}:{})});
  return { source, ...(sourcePayload && {sourcePayload}), path: entry.path, project: retained };
}

function githubLocation(url, explicitRef) {
  let parts;
  try { parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent); }
  catch { throw new TypeError('Invalid encoded GitHub path.'); }
  if (parts.length < 2 || parts.slice(0, 2).some(part => !/^[A-Za-z0-9_.-]+$/.test(part) || ['.', '..'].includes(part)))
    throw new TypeError('Use a GitHub repository, tree or file link.');
  const [owner, repo] = parts;
  const repository = `${owner}/${repo.replace(/\.git$/i, '')}`;
  if (!repository.split('/')[1]) throw new TypeError('Invalid GitHub repository.');
  if (parts.length === 2) return { repository, ref: explicitRef, path: '', type: 'repo' };
  const type = parts[2];
  if (!['blob', 'tree'].includes(type)) throw new TypeError('Use a GitHub repository, tree or blob link.');
  const tail = parts.slice(3).join('/');
  const ref = explicitRef || parts[3];
  if (typeof ref !== 'string' || !ref || ref.length > 500 || !/^[A-Za-z0-9_./-]+$/.test(ref) ||
      ref.split('/').some(part => !part || part === '.' || part === '..'))
    throw new TypeError('Invalid GitHub revision. Use the ref option for branches containing slashes.');
  if (!(tail === ref || tail.startsWith(ref + '/')))
    throw new TypeError('The explicit ref must match the GitHub URL.');
  const path = tail.slice(ref.length).replace(/^\//, '');
  if (path && !safePath(path) || type === 'blob' && !path) throw new TypeError('Invalid GitHub design path.');
  return { repository, ref, path, type };
}

function rawURL(repository, revision, path) {
  return `https://raw.githubusercontent.com/${repository}/${revision}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

async function loadGithub(url, options) {
  const location = githubLocation(url, options.ref);
  const api = `https://api.github.com/repos/${location.repository}`;
  let remaining = MAX_METADATA;
  const json = async address => {
    const result = await readResponse(address, { ...options, credentials: 'omit', limit: remaining });
    remaining -= result.size;
    if (remaining <= 0) throw new Error('GitHub metadata exceeds the 8 MiB budget.');
    const data = parseJSON(result.source);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid GitHub response.');
    return data;
  };
  if (!location.ref) {
    const metadata = await json(api);
    location.ref = metadata.default_branch;
  }
  if (typeof location.ref !== 'string' || !location.ref || location.ref.length > 500 || /[\x00-\x1f\x7f]/.test(location.ref))
    throw new Error('GitHub did not provide a valid default revision.');
  const commit = await json(`${api}/commits/${encodeURIComponent(location.ref)}`);
  if (!sha(commit.sha) || !sha(commit.commit?.tree?.sha)) throw new Error('GitHub did not provide an immutable commit/tree revision.');
  const revision = commit.sha;
  if (location.type === 'blob' && /\.json$/i.test(location.path)) {
    const address = rawURL(location.repository, revision, location.path);
    const result = await readResponse(address, { ...options, limit: MAX_METADATA });
    const project = normalizeManifest(parseJSON(result.source), result.url);
    // Relative manifest URLs already inherit this immutable raw-file base. An
    // explicit external URL stays external, so do not label the whole manifest pinned.
    return loadProject(project, options);
  }
  if (location.type === 'blob' && drawing(location.path) && !/\.prjpcb$/i.test(location.path) && !options.file) {
    const address=rawURL(location.repository, revision, location.path);
    if(isArchivePath(location.path)) return {archive:await fetchBytes(address,options),path:location.path,project:null};
    if(options.metadataOnly) return {path:location.path,project:{entry:location.path,files:[{path:location.path,url:address}]}};
    if(isAltiumPath(location.path)) return {altiumBytes:await fetchBytes(address,options),path:location.path,project:null};
    return { source: await fetchText(address, isWorksheetPath(location.path)?{...options,limit:2*1024*1024}:options), path: location.path, project: null };
  }
  const tree = await json(`${api}/git/trees/${commit.commit.tree.sha}?recursive=1`);
  if (tree.truncated === true) throw new Error('GitHub returned a truncated tree. Use a hosted project manifest for this repository.');
  if (tree.truncated !== false || !Array.isArray(tree.tree)) throw new Error('Invalid GitHub file listing.');
  let directory = location.path;
  if (location.type === 'blob') {
    if (!/\.(?:kicad_pro|prjpcb)$/i.test(location.path)) throw new TypeError('Choose a KiCad or Altium project, schematic or PCB link.');
    directory = location.path.split('/').slice(0, -1).join('/');
    if (!tree.tree.some(item => item.path === location.path && item.type === 'blob' && !['120000', '160000'].includes(item.mode)))
      throw new Error('The requested project is not present at this revision.');
  }
  const files = [];
  for (const item of tree.tree) {
    if (item.type !== 'blob' || !['100644', '100755'].includes(item.mode) || !safePath(item.path) || !supported(item.path)) continue;
    if (directory && !item.path.startsWith(directory + '/')) continue;
    files.push(Object.freeze({ path: item.path, url: rawURL(location.repository, revision, item.path) }));
    if (files.length > MAX_FILES) throw new Error('The project exceeds 256 supported files. Use a smaller project manifest.');
  }
  if (!files.some(item => drawing(item.path))) throw new Error('No supported KiCad, Altium or manufacturing drawings were found in this project.');
  let entry;
  if (location.type === 'blob') {
    const stem = location.path.replace(/\.(?:kicad_pro|prjpcb)$/i, '');
    entry = [stem + '.kicad_pcb', stem + '.kicad_sch', stem + '.PcbDoc', stem + '.SchDoc'].find(path => files.some(item => item.path.toLowerCase() === path.toLowerCase()))?.replace(/.*/, m => files.find(i => i.path.toLowerCase() === m.toLowerCase()).path);
  }
  return loadProject({ files: Object.freeze(files), entry, revision, repository: location.repository }, options);
}

async function loadGitlab(url, options) {
  let parts;
  try { parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent); }
  catch { throw new TypeError('Invalid encoded GitLab path.'); }
  const dashIdx = parts.indexOf('-');
  const groupRepo = dashIdx > 0 ? parts.slice(0, dashIdx) : parts;
  if (groupRepo.length < 2 || groupRepo.some(p => !/^[A-Za-z0-9_.-]+$/.test(p) || ['.', '..'].includes(p)))
    throw new TypeError('Use a GitLab project, tree or file link.');
  const projectPath = groupRepo.join('/').replace(/\.git$/i, '');
  const kind = dashIdx > 0 ? parts[dashIdx + 1] : 'repo';
  if (kind === 'blob' && parts.length >= dashIdx + 4) {
    const ref = options.ref || parts[dashIdx + 2];
    const filePath = parts.slice(dashIdx + 3).join('/');
    if (drawing(filePath) && !/\.prjpcb$/i.test(filePath) && !options.file) {
      const raw = `https://gitlab.com/${projectPath}/-/raw/${encodeURIComponent(ref)}/${filePath.split('/').map(encodeURIComponent).join('/')}`;
      if (isArchivePath(filePath)) return { archive: await fetchBytes(raw, options), path: filePath, project: null };
      if (options.metadataOnly) return { path: filePath, project: { entry: filePath, files: [{ path: filePath, url: raw }] } };
      if (isAltiumPath(filePath)) return { altiumBytes: await fetchBytes(raw, options), path: filePath, project: null };
      return { source: await fetchText(raw, isWorksheetPath(filePath) ? { ...options, limit: 2 * 1024 * 1024 } : options), path: filePath, project: null };
    }
  }
  const apiBase = `https://gitlab.com/api/v4/projects/${encodeURIComponent(projectPath)}`;
  let ref = options.ref || (dashIdx > 0 && ['tree', 'blob'].includes(kind) ? parts[dashIdx + 2] : '');
  if (!ref) {
    const projRes = await readResponse(apiBase, { ...options, credentials: 'omit', limit: MAX_METADATA });
    ref = parseJSON(projRes.source)?.default_branch || 'main';
  }
  const subPath = dashIdx > 0 && ['tree', 'blob'].includes(kind) ? parts.slice(dashIdx + 3).join('/') : '';
  const directory = kind === 'blob' ? subPath.split('/').slice(0, -1).join('/') : subPath;
  const treeUrl = `${apiBase}/repository/tree?recursive=true&per_page=100&ref=${encodeURIComponent(ref)}${directory ? '&path=' + encodeURIComponent(directory) : ''}`;
  const treeRes = await readResponse(treeUrl, { ...options, credentials: 'omit', limit: MAX_METADATA });
  const listing = parseJSON(treeRes.source);
  if (!Array.isArray(listing)) throw new Error('Invalid GitLab file listing.');
  const files = [];
  for (const item of listing) {
    if (item?.type !== 'blob' || !safePath(item.path) || !supported(item.path)) continue;
    const raw = `https://gitlab.com/${projectPath}/-/raw/${encodeURIComponent(ref)}/${item.path.split('/').map(encodeURIComponent).join('/')}`;
    files.push(Object.freeze({ path: item.path, url: raw }));
    if (files.length > MAX_FILES) break;
  }
  if (!files.some(item => drawing(item.path))) throw new Error('No supported KiCad, Altium or manufacturing drawings were found in this GitLab project.');
  return loadProject({ files: Object.freeze(files), revision: ref, repository: projectPath }, options);
}

/** Resolve one selected drawing while retaining project file URLs for navigation/assets. */
export async function resolveSource(input, { baseURL, signal, ref, file, credentials = 'omit', metadataOnly = false } = {}) {
  const options = { signal, ref, file, credentials: credentialMode(credentials), metadataOnly:metadataOnly === true };
  if (input && typeof input === 'object' && !(input instanceof URL))
    return loadProject(normalizeManifest(input, baseURL), options);
  let url = httpURL(input, baseURL);
  if (url.hostname === 'github.com' && !url.port && url.protocol === 'https:') return loadGithub(url, options);
  if (url.hostname === 'gitlab.com' && !url.port && url.protocol === 'https:' && !url.pathname.includes('/-/raw/')) return loadGitlab(url, options);
  if (/\.kicad_pro$/i.test(url.pathname))
    throw new TypeError('A hosted .kicad_pro needs a project manifest listing its schematic and PCB URLs.');
  if(isArchivePath(url.pathname)) return {archive:await fetchBytes(url,options),path:decodeURIComponent(url.pathname.split('/').at(-1)),project:null};
  if(options.metadataOnly && drawing(url.pathname)) {
    let path;try{path=decodeURIComponent(url.pathname.split('/').at(-1));}catch{throw new TypeError('Invalid encoded design filename.');}
    const project=normalizeManifest({entry:path,files:[{path,url:url.href}]},url.href);
    return {path,project};
  }
  if (isAltiumPath(url.pathname)) {
    let path;try{path=decodeURIComponent(url.pathname.split('/').at(-1));}catch{throw new TypeError('Invalid encoded design filename.');}
    return { altiumBytes: await fetchBytes(url, options), path, project: null };
  }
  const result = await readResponse(url, { ...options, retainBoardBytes:isPCB(url.pathname), limit: /\.json$/i.test(url.pathname) ? MAX_METADATA : isWorksheetPath(url.pathname) ? 2*1024*1024 : MAX_SOURCE });
  if (/\.json$/i.test(url.pathname) || /\bapplication\/(?:[a-z\d.+-]+\+)?json\b/i.test(result.type)) {
    if (result.size > MAX_METADATA) throw new Error('Project manifest exceeds 8 MiB.');
    return loadProject(normalizeManifest(parseJSON(result.source), result.url), options);
  }
  let path;
  try { path = decodeURIComponent(url.pathname.split('/').at(-1)); }
  catch { throw new TypeError('Invalid encoded design filename.'); }
  return { source: result.source, ...(result.sourcePayload && { sourcePayload: result.sourcePayload }), path: path || 'drawing.kicad_pcb', project: null };
}
