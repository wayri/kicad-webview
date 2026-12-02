/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
/* Differential-pair partner detection and schematic bus unfolding + auto-highlight. */

const atom = item => item && typeof item === 'object' && !Array.isArray(item) ? item.quoted : item;
const kind = node => Array.isArray(node) ? String(atom(node[0]) || '') : '';
const children = (node, name) => Array.isArray(node) ? node.filter(c => kind(c) === name) : [];
const child = (node, name) => Array.isArray(node) ? node.find(c => kind(c) === name) : undefined;

const DIFF_RULES = [
  [/^(.*)\+$/, '$1-', '+/-'],
  [/^(.*)-$/, '$1+', '+/-'],
  [/^(.*)_P$/i, '$1_N', 'P/N'],
  [/^(.*)_N$/i, '$1_P', 'P/N'],
  [/^(.*)\.P$/i, '$1.N', 'P/N'],
  [/^(.*)\.N$/i, '$1.P', 'P/N'],
  [/^(.*)-P$/i, '$1-N', 'P/N'],
  [/^(.*)-N$/i, '$1-P', 'P/N'],
  [/^(.*)(?:_|^)DP(\d*)$/i, null, 'DP/DM'],
  [/^(.*)(?:_|^)DM(\d*)$/i, null, 'DP/DM'],
  [/^(.*)(?:_|^)DN(\d*)$/i, null, 'DP/DN'],
  [/^(.*?)TXP(\d*)$/i, '$1TXN$2', 'TXP/TXN'],
  [/^(.*?)TXN(\d*)$/i, '$1TXP$2', 'TXP/TXN'],
  [/^(.*?)RXP(\d*)$/i, '$1RXN$2', 'RXP/RXN'],
  [/^(.*?)RXN(\d*)$/i, '$1RXP$2', 'RXP/RXN'],
  [/^(.*?)CLKP(\d*)$/i, '$1CLKN$2', 'CLKP/CLKN'],
  [/^(.*?)CLKN(\d*)$/i, '$1CLKP$2', 'CLKP/CLKN'],
  [/^(.*?)CANH(\d*)$/i, '$1CANL$2', 'CANH/CANL'],
  [/^(.*?)CANL(\d*)$/i, '$1CANH$2', 'CANH/CANL'],
  [/^(.*?)_POS$/i, '$1_NEG', 'POS/NEG'],
  [/^(.*?)_NEG$/i, '$1_POS', 'POS/NEG'],
  [/^(.*?)_H$/i, '$1_L', 'H/L'],
  [/^(.*?)_L$/i, '$1_H', 'H/L'],
];

function matchCase(sourceSuffix, targetUpper) {
  return sourceSuffix === sourceSuffix.toLowerCase() ? targetUpper.toLowerCase() : targetUpper;
}

function candidatePartners(name) {
  const raw = String(name || '').trim();
  if (!raw) return [];
  const out = [];
  const add = (cand, base) => { if (cand && cand !== raw && !out.some(x => x.partner === cand)) out.push({ partner: cand, base }); };

  if (raw.endsWith('+')) add(raw.slice(0, -1) + '-', raw.slice(0, -1));
  if (raw.endsWith('-')) add(raw.slice(0, -1) + '+', raw.slice(0, -1));

  let m;
  if ((m = /^(.*?)([._-])([pPnN])(\d*)$/.exec(raw))) {
    const flip = m[3].toUpperCase() === 'P' ? matchCase(m[3], 'N') : matchCase(m[3], 'P');
    add(`${m[1]}${m[2]}${flip}${m[4]}`, `${m[1]}${m[4]}`);
  }
  if ((m = /^(.*?)(DP|DM|DN)(\d*)$/i.exec(raw))) {
    const tag = m[2].toUpperCase();
    if (tag === 'DP') {
      add(`${m[1]}${matchCase(m[2], 'DM')}${m[3]}`, `${m[1]}D${m[3]}`);
      add(`${m[1]}${matchCase(m[2], 'DN')}${m[3]}`, `${m[1]}D${m[3]}`);
    } else {
      add(`${m[1]}${matchCase(m[2], 'DP')}${m[3]}`, `${m[1]}D${m[3]}`);
    }
  }
  for (const [a, b] of [['TXP', 'TXN'], ['RXP', 'RXN'], ['CLKP', 'CLKN'], ['CANH', 'CANL'], ['POS', 'NEG']]) {
    const reA = new RegExp(`^(.*?)(${a})(\\d*)$`, 'i');
    const reB = new RegExp(`^(.*?)(${b})(\\d*)$`, 'i');
    if ((m = reA.exec(raw))) add(`${m[1]}${matchCase(m[2], b)}${m[3]}`, `${m[1]}${m[3]}`);
    else if ((m = reB.exec(raw))) add(`${m[1]}${matchCase(m[2], a)}${m[3]}`, `${m[1]}${m[3]}`);
  }
  if ((m = /^(.*?)([._-])([hHlL])(\d*)$/.exec(raw))) {
    const flip = m[3].toUpperCase() === 'H' ? matchCase(m[3], 'L') : matchCase(m[3], 'H');
    add(`${m[1]}${m[2]}${flip}${m[4]}`, `${m[1]}${m[4]}`);
  }
  return out;
}

/** Resolve an unambiguous differential-pair partner net from saved model nets. */
export function findDifferentialPair(netName, nets = []) {
  if (typeof netName !== 'string' || !netName || !Array.isArray(nets) || !nets.length) return null;
  const byName = new Map(), byLower = new Map();
  for (const net of nets) {
    if (!net?.name) continue;
    byName.set(net.name, byName.has(net.name) ? null : net);
    const low = net.name.toLowerCase();
    byLower.set(low, byLower.has(low) ? null : net);
  }
  const primary = byName.get(netName) || byLower.get(netName.toLowerCase());
  if (!primary) return null;
  for (const { partner, base } of candidatePartners(primary.name)) {
    const match = byName.get(partner) ?? byLower.get(partner.toLowerCase());
    const hasGeometry = match?.primitives ? match.primitives.length > 0 : (match?.count ?? 1) > 0;
    if (match && match !== primary && hasGeometry) {
      const isPos = /(?:\+|[._-]p\d*|dp\d*|txp\d*|rxp\d*|clkp\d*|canh\d*|pos|[._-]h\d*)$/i.test(primary.name);
      return {
        baseName: base.replace(/[._/-]+$/, '') || primary.name,
        primary,
        partner: match,
        positive: isPos ? primary : match,
        negative: isPos ? match : primary,
        nets: isPos ? [primary, match] : [match, primary],
      };
    }
  }
  return null;
}

/** Parse KiCad bus label syntax: DATA[0..7], ADDR[15:0], {SDA,SCL}, I2C{SDA,SCL}. */
export function parseBusSpecification(rawLabel) {
  const text = String(rawLabel || '').trim();
  if (!text || text.length > 512) return null;
  const slashIdx = text.lastIndexOf('/');
  const scopePrefix = slashIdx >= 0 ? text.slice(0, slashIdx + 1) : '';
  const local = slashIdx >= 0 ? text.slice(slashIdx + 1) : text;

  const groupMatch = /^([A-Za-z0-9_.-]*)\{([^}]+)\}$/.exec(local);
  if (groupMatch) {
    const groupPrefix = groupMatch[1] || '';
    const tokens = groupMatch[2].split(',').map(s => s.trim()).filter(Boolean).slice(0, 256);
    const expanded = [];
    for (const token of tokens) {
      const sub = parseBusSpecification(scopePrefix + token);
      if (sub) expanded.push(...sub.members);
      else {
        expanded.push(scopePrefix + token);
        if (groupPrefix && !token.startsWith(groupPrefix)) expanded.push(`${scopePrefix}${groupPrefix}_${token}`, `${scopePrefix}${groupPrefix}.${token}`);
      }
    }
    const members = [...new Set(expanded)].slice(0, 256);
    return members.length ? { label: text, kind: 'group', prefix: groupPrefix, members } : null;
  }

  const rangeMatch = /^(.+?)\[(\d{1,4})(?:\.\.|:)(\d{1,4})\]$/.exec(local);
  if (rangeMatch) {
    const stem = rangeMatch[1];
    const a = Number(rangeMatch[2]), b = Number(rangeMatch[3]);
    if (!Number.isInteger(a) || !Number.isInteger(b) || Math.abs(b - a) > 255) return null;
    const step = a <= b ? 1 : -1;
    const members = [];
    for (let i = a; step > 0 ? i <= b : i >= b; i += step) {
      members.push(`${scopePrefix}${stem}${i}`);
    }
    return { label: text, kind: 'vector', prefix: stem, from: a, to: b, members };
  }
  return null;
}

function leafName(name) {
  const s = String(name || '').trim().replace(/^\/+/, '');
  const idx = s.lastIndexOf('/');
  return idx >= 0 ? s.slice(idx + 1) : s;
}

function pointKey(x, y) {
  return `${Math.round(x * 100)},${Math.round(y * 100)}`;
}

function segmentTouch(px, py, ax, ay, bx, by, tol = 0.05) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy)) <= tol;
}

/** Extract schematic bus networks, connected bus_entry stubs, and unfolded member nets. */
export function buildSchematicBusIndex(ast, design, nets = []) {
  const empty = { buses: [], byId: new Map(), forNet: () => [], forPrimitive: () => null };
  if (!Array.isArray(ast) || kind(ast) !== 'kicad_sch') return empty;

  const primByUuid = new Map();
  for (const p of design?.primitives || []) {
    if (!p || p.frame || !p.uuid) continue;
    let list = primByUuid.get(p.uuid);
    if (!list) { list = []; primByUuid.set(p.uuid, list); }
    list.push(p);
  }

  const busSegments = [];
  const busEntries = [];
  const busLabels = [];

  for (const node of ast) {
    const k = kind(node);
    if (k === 'bus') {
      const uid = String(atom(child(node, 'uuid')?.[1] ?? child(node, 'tstamp')?.[1]) || '');
      const pts = children(child(node, 'pts') || [], 'xy')
        .map(xy => ({ x: Number(atom(xy[1])), y: Number(atom(xy[2])) }))
        .filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
      if (pts.length >= 2) busSegments.push({ uid, pts, primitives: primByUuid.get(uid) || [] });
    } else if (k === 'bus_entry') {
      const uid = String(atom(child(node, 'uuid')?.[1] ?? child(node, 'tstamp')?.[1]) || '');
      const at = child(node, 'at'), sz = child(node, 'size');
      const x = Number(atom(at?.[1])), y = Number(atom(at?.[2]));
      const dx = Number(atom(sz?.[1]) || 0), dy = Number(atom(sz?.[2]) || 0);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        busEntries.push({ uid, a: { x, y }, b: { x: x + dx, y: y + dy }, primitives: primByUuid.get(uid) || [] });
      }
    } else if (k === 'label' || k === 'global_label' || k === 'hierarchical_label') {
      const txt = String(atom(node[1]) || '').trim();
      const spec = parseBusSpecification(txt);
      if (!spec) continue;
      const uid = String(atom(child(node, 'uuid')?.[1] ?? child(node, 'tstamp')?.[1]) || '');
      const at = child(node, 'at');
      const x = Number(atom(at?.[1])), y = Number(atom(at?.[2]));
      if (Number.isFinite(x) && Number.isFinite(y)) {
        busLabels.push({ uid, text: txt, spec, x, y, primitives: primByUuid.get(uid) || [] });
      }
    }
  }

  if (!busSegments.length && !busLabels.length) return empty;

  // Group connected bus segments with Union-Find
  const parent = busSegments.map((_, i) => i);
  const find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const unite = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[rb] = ra; };

  const vertexOwner = new Map();
  busSegments.forEach((seg, idx) => {
    for (const pt of seg.pts) {
      const key = pointKey(pt.x, pt.y);
      if (vertexOwner.has(key)) unite(idx, vertexOwner.get(key));
      else vertexOwner.set(key, idx);
    }
  });
  // Also check T-junctions where an endpoint touches the interior of another bus segment
  for (let i = 0; i < busSegments.length; i++) {
    for (const pt of [busSegments[i].pts[0], busSegments[i].pts.at(-1)]) {
      for (let j = 0; j < busSegments.length; j++) {
        if (find(i) === find(j)) continue;
        const pts = busSegments[j].pts;
        for (let s = 0; s + 1 < pts.length; s++) {
          if (segmentTouch(pt.x, pt.y, pts[s].x, pts[s].y, pts[s + 1].x, pts[s + 1].y)) {
            unite(i, j);
            break;
          }
        }
      }
    }
  }

  const groups = new Map();
  busSegments.forEach((seg, idx) => {
    const root = find(idx);
    if (!groups.has(root)) groups.set(root, { segments: [], entries: [], labels: [] });
    groups.get(root).segments.push(seg);
  });

  const touchesGroup = (grp, px, py) => grp.segments.some(seg => {
    for (let s = 0; s + 1 < seg.pts.length; s++) {
      if (segmentTouch(px, py, seg.pts[s].x, seg.pts[s].y, seg.pts[s + 1].x, seg.pts[s + 1].y, 0.08)) return true;
    }
    return false;
  });

  for (const entry of busEntries) {
    for (const grp of groups.values()) {
      if (touchesGroup(grp, entry.a.x, entry.a.y) || touchesGroup(grp, entry.b.x, entry.b.y)) {
        grp.entries.push(entry);
      }
    }
  }

  const assignedLabels = new Set();
  for (const lbl of busLabels) {
    for (const grp of groups.values()) {
      if (touchesGroup(grp, lbl.x, lbl.y)) {
        grp.labels.push(lbl);
        assignedLabels.add(lbl);
      }
    }
  }
  // Standalone bus labels (if placed without bus wire or slightly offset)
  for (const lbl of busLabels) {
    if (!assignedLabels.has(lbl)) {
      groups.set(`lbl-${lbl.uid}`, { segments: [], entries: [], labels: [lbl] });
    }
  }

  // Index nets by exact name and leaf name for member resolution
  const netByExact = new Map(), netByLeaf = new Map();
  for (const net of nets) {
    if (!net?.name) continue;
    if (!netByExact.has(net.name)) netByExact.set(net.name, net);
    const lf = leafName(net.name).toLowerCase();
    if (lf && !netByLeaf.has(lf)) netByLeaf.set(lf, net);
  }

  const resolveMemberNet = memberName => {
    if (netByExact.has(memberName)) return netByExact.get(memberName);
    const lf = leafName(memberName).toLowerCase();
    if (netByLeaf.has(lf)) return netByLeaf.get(lf);
    // Also check underscore variant, e.g. DATA0 <-> DATA_0
    const m = /^([A-Za-z]+)(\d+)$/.exec(leafName(memberName));
    if (m) {
      const alt = `${m[1]}_${m[2]}`.toLowerCase();
      if (netByLeaf.has(alt)) return netByLeaf.get(alt);
    }
    return null;
  };

  const buses = [];
  const byId = new Map();
  const byPrimitive = new Map();
  const byNetName = new Map();

  let ordinal = 1;
  for (const grp of groups.values()) {
    const specs = grp.labels.map(l => l.spec);
    const label = grp.labels[0]?.text || `Bus ${ordinal}`;
    const rawMembers = [...new Set(specs.flatMap(s => s.members))];
    // If an unlabeled bus has bus_entries touching named nets, infer those connected nets!
    if (!rawMembers.length && grp.entries.length) {
      for (const net of nets) {
        if (!net?.name || /^Unnamed network\b/i.test(net.name)) continue;
        for (const p of net.primitives || []) {
          const pts = p.points || (Number.isFinite(p.x) && Number.isFinite(p.y) ? [{ x: p.x, y: p.y }] : []);
          if (pts.some(pt => grp.entries.some(e => Math.hypot(pt.x - e.a.x, pt.y - e.a.y) < 0.08 || Math.hypot(pt.x - e.b.x, pt.y - e.b.y) < 0.08))) {
            rawMembers.push(net.name);
            break;
          }
        }
      }
    }
    const members = rawMembers.slice(0, 256).map(name => ({ name, net: resolveMemberNet(name) }));
    const primitives = [
      ...grp.segments.flatMap(s => s.primitives),
      ...grp.entries.flatMap(e => e.primitives),
      ...grp.labels.flatMap(l => l.primitives),
    ];
    if (!primitives.length && !members.length) continue;
    const id = `bus:${grp.segments[0]?.uid || grp.labels[0]?.uid || ordinal}`;
    ordinal++;
    const record = {
      id,
      type: 'bus',
      name: label,
      reference: label,
      members,
      wiredCount: members.filter(m => Boolean(m.net)).length,
      primitives,
    };
    buses.push(record);
    byId.set(id, record);
    for (const p of primitives) byPrimitive.set(p, record);
    for (const m of members) {
      const keys = new Set([m.name.toLowerCase(), leafName(m.name).toLowerCase()]);
      if (m.net?.name) {
        keys.add(m.net.name.toLowerCase());
        keys.add(leafName(m.net.name).toLowerCase());
      }
      for (const k of keys) {
        if (!k) continue;
        let arr = byNetName.get(k);
        if (!arr) { arr = []; byNetName.set(k, arr); }
        if (!arr.includes(record)) arr.push(record);
      }
    }
  }

  return {
    buses,
    byId,
    forPrimitive: p => byPrimitive.get(p) || null,
    forNet(netName) {
      if (!netName) return [];
      const exact = byNetName.get(String(netName).toLowerCase()) || [];
      if (exact.length) return exact;
      return byNetName.get(leafName(netName).toLowerCase()) || [];
    },
  };
}

export function buildDiffPairSelection(netName, nets, path) {
  const dp = findDifferentialPair(netName, nets);
  if (!dp) return null;
  const primitives = [...new Set([...dp.positive.primitives, ...dp.negative.primitives])];
  const layers = [...new Set([...(dp.positive.layers || []), ...(dp.negative.layers || [])].filter(Boolean))];
  return {
    type: 'diffpair',
    id: `dp:${dp.positive.id}:${dp.negative.id}`,
    name: `${dp.positive.name} / ${dp.negative.name}`,
    positive: dp.positive,
    negative: dp.negative,
    primitives,
    layers,
    path,
  };
}

export function renderExtraSelection(selected, { properties, make, section, button, selectNet, refreshLayers }) {
  if (selected.type === 'bus') {
    properties.append(make('p', 'inspector-help', `Bus unfolded · ${selected.members.length} signals (${selected.wiredCount} wired on this sheet)`));
    if (selected.members.length) {
      section(`Bus signals · ${selected.members.length}`);
      const sigs = make('div', 'inspector-pad-list');
      for (const m of selected.members.slice(0, 128)) {
        const btn = button(m.net ? m.name : `${m.name} (unwired)`, () => m.net && selectNet(m.net.id, { locate: true }));
        btn.disabled = !m.net?.primitives?.length;
        sigs.append(btn);
      }
      properties.append(sigs);
    }
    return true;
  }
  if (selected.type === 'diffpair') {
    properties.append(make('p', 'inspector-help', `Differential pair highlighted · ${selected.positive.name} & ${selected.negative.name} · ${selected.primitives.length} primitives`));
    const pairWrap = make('div', 'inspector-pad-list');
    pairWrap.append(
      button(`Select + (${selected.positive.name})`, () => selectNet(selected.positive.id, { locate: true })),
      button(`Select − (${selected.negative.name})`, () => selectNet(selected.negative.id, { locate: true }))
    );
    properties.append(pairWrap);
    refreshLayers();
    return true;
  }
  return false;
}

export function renderExtraNetControls({ dpCandidateName, nets, memberBuses, properties, make, section, button, selectDifferentialPair, selectBus, selectNet }) {
  const dp = dpCandidateName ? findDifferentialPair(dpCandidateName, nets) : null;
  if (dp) {
    const dpBtn = button('Highlight DP', () => selectDifferentialPair(dp.primary.id, { locate: false }));
    dpBtn.title = `Highlight differential pair: ${dp.positive.name} & ${dp.negative.name}`;
    dpBtn.setAttribute('aria-label', 'Highlight DP');
    properties.append(dpBtn);
  }
  if (memberBuses?.length) {
    for (const bus of memberBuses.slice(0, 4)) {
      section(`Bus · ${bus.name} (${bus.members.length})`);
      properties.append(button(`Unfold bus ${bus.name}`, () => selectBus(bus)));
      const sigs = make('div', 'inspector-pad-list');
      for (const m of bus.members.slice(0, 32)) {
        const b = button(m.name, () => m.net && selectNet(m.net.id, { locate: true }));
        b.disabled = !m.net?.primitives?.length;
        sigs.append(b);
      }
      properties.append(sigs);
    }
  }
}
