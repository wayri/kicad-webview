/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
/* Interactive schematic block-diagram minimap with inline multi-instance expansion
 * and level-preserving diagram folding. */

export const BLOCK_DIAGRAM_STYLE = `
.tools-seg{display:inline-flex;padding:2px;border:1px solid var(--line);border-radius:7px;background:var(--bg);gap:2px}
.tools-seg button{border-color:transparent;padding:4px 8px;font-size:12px;font-weight:600}
.tools-seg button[aria-pressed="true"]{background:var(--card);border-color:var(--accent);color:var(--accent)}
.level-pills{display:inline-flex;align-items:center;gap:3px;flex-wrap:wrap}
.level-pill{font-size:11px!important;font-weight:600;padding:3px 7px!important;border-radius:999px!important}
.level-pill[aria-pressed="true"]{border-color:var(--accent)!important;color:var(--accent)!important;background:color-mix(in srgb,var(--accent) 14%,var(--card))!important}
.page-badge{display:inline-block;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:600;background:color-mix(in srgb,var(--accent) 14%,var(--bg));color:var(--accent);border:1px solid color-mix(in srgb,var(--accent) 36%,var(--line));font-variant-numeric:tabular-nums}
.block-stage{position:relative;display:flex;flex-direction:column;gap:28px;padding:12px 12px 24px;min-width:max-content}
.block-links-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:0}
.block-level-row{display:flex;align-items:flex-start;gap:12px;position:relative;z-index:1}
.block-level-rail{flex:0 0 42px;display:flex;flex-direction:column;align-items:center;gap:4px;padding-top:8px}
.block-level-tag{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:22px;padding:0 6px;border-radius:6px;font:700 11px/1 system-ui;letter-spacing:.04em;background:var(--card);border:1px solid var(--line);color:var(--accent)}
.block-level-cards{display:flex;flex-wrap:nowrap;align-items:flex-start;gap:14px}
.block-card{position:relative;display:flex;flex-direction:column;width:232px;border:1.5px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);box-shadow:0 4px 14px rgba(0,0,0,.08);transition:border-color .14s ease,box-shadow .14s ease}
.block-card[data-selected="true"]{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 26%,transparent)}
.block-card[data-multi="true"]{box-shadow:3px 3px 0 var(--bg),4px 4px 0 var(--line)}
.block-card[data-status="missing"],.block-card[data-status="invalid"],.block-card[data-status="error"]{border-color:#bd794f}
.block-card-head{display:flex;align-items:stretch;gap:0}
.block-main-btn{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;text-align:left;padding:9px 10px;border:0!important;background:transparent!important;border-radius:9px 0 0 9px;cursor:pointer}
.block-main-btn:only-child{border-radius:9px}
.block-main-top{display:flex;align-items:center;gap:5px;min-width:0}
.block-main-top strong{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px}
.block-main-file{font-size:11px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.block-actions{display:flex;flex-direction:column;border-left:1px solid var(--line)}
.block-action-btn{flex:1;min-width:30px;padding:3px 6px!important;border:0!important;border-radius:0!important;background:transparent!important;color:var(--muted);font-size:11px!important;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:2px;cursor:pointer}
.block-action-btn:first-child{border-top-right-radius:9px!important}
.block-action-btn:last-child{border-bottom-right-radius:9px!important}
.block-action-btn+.block-action-btn{border-top:1px solid var(--line)!important}
.block-action-btn:hover{background:color-mix(in srgb,var(--accent) 12%,var(--card))!important;color:var(--accent)!important}
.block-occurrences{display:flex;flex-direction:column;gap:3px;padding:6px 8px 8px;border-top:1px solid var(--line);background:color-mix(in srgb,var(--bg) 55%,var(--card));border-radius:0 0 9px 9px}
.block-occ-btn{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;text-align:left;padding:5px 8px!important;font-size:11.5px!important;border:1px solid var(--line)!important;border-radius:6px!important;background:var(--card)!important}
.block-occ-btn[aria-pressed="true"]{border-color:var(--accent)!important;color:var(--accent)!important;font-weight:600}
.block-occ-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.block-folded-summary{display:flex;align-items:center;gap:10px;padding:9px 14px!important;border:1.5px dashed var(--accent)!important;border-radius:10px!important;background:color-mix(in srgb,var(--accent) 8%,var(--card))!important;box-shadow:3px 3px 0 var(--bg),4px 4px 0 var(--line);cursor:pointer;text-align:left}
.block-folded-summary strong{font-size:12.5px;color:var(--ink)}
.block-folded-summary small{display:block;font-size:11px;color:var(--muted)}
.block-connector{width:2px;height:12px;background:var(--line);margin-left:20px}
`;

let nextMarkerScope = 0;

const labelOf = node => String(node.name || node.file || node.path || 'Unnamed sheet').replace(/\s+/g, ' ').slice(0, 160);

/** Group sibling occurrences that instantiate the same schematic file under the same parent. */
export function buildBlockLevels(rows, { foldedAbove = null, foldedBranches = new Set() } = {}) {
  if (!Array.isArray(rows) || !rows.length) return { maxDepth: 0, visibleLevels: [], foldedLevels: [] };

  const maxDepth = Math.max(0, ...rows.map(r => r.depth));
  // Determine which rows have an ancestor whose branch is explicitly folded
  const rowHiddenByBranch = new Set();
  for (const row of rows) {
    if (row.parent !== null) {
      const parentRow = rows[row.parent];
      if (rowHiddenByBranch.has(row.parent) || foldedBranches.has(parentRow.node.id)) {
        rowHiddenByBranch.add(row.index);
      }
    }
  }

  const byDepthAll = new Map();
  for (const row of rows) {
    if (!byDepthAll.has(row.depth)) byDepthAll.set(row.depth, []);
    byDepthAll.get(row.depth).push(row);
  }

  const visibleLevels = [];
  const foldedLevels = [];

  for (let depth = 0; depth <= maxDepth; depth++) {
    const levelRows = byDepthAll.get(depth) || [];
    const depthFolded = foldedAbove !== null && depth > foldedAbove;
    const activeRows = depthFolded ? [] : levelRows.filter(r => !rowHiddenByBranch.has(r.index));
    const hiddenRows = depthFolded ? levelRows : levelRows.filter(r => rowHiddenByBranch.has(r.index));

    if (activeRows.length) {
      // Group multi-instance blocks sharing (parent, path || file)
      const groups = [];
      const groupMap = new Map();
      for (const row of activeRows) {
        const keyFile = row.node.path || row.node.file || row.node.id;
        const groupKey = `${row.parent ?? 'root'}::${keyFile}`;
        let grp = groupMap.get(groupKey);
        if (!grp) {
          grp = {
            key: groupKey,
            depth,
            parentIndex: row.parent,
            path: row.node.path,
            file: row.node.file,
            status: row.node.status,
            occurrences: [],
          };
          groupMap.set(groupKey, grp);
          groups.push(grp);
        }
        grp.occurrences.push(row);
      }
      visibleLevels.push({ depth, groups, hiddenCount: hiddenRows.length });
    } else if (hiddenRows.length) {
      const uniqueFiles = new Set(hiddenRows.map(r => r.node.path || r.node.file || r.node.name)).size;
      foldedLevels.push({
        depth,
        sheetCount: hiddenRows.length,
        fileCount: uniqueFiles,
        sampleNames: [...new Set(hiddenRows.map(r => labelOf(r.node)))].slice(0, 3),
      });
    }
  }

  return { maxDepth, visibleLevels, foldedLevels };
}

export function renderBlockDiagram(tree) {
  const { make, doc } = tree;
  const stage = make('div');
  stage.className = 'block-stage';
  const svgNS = 'http://www.w3.org/2000/svg';
  const mkSvg = tag => doc?.createElementNS ? doc.createElementNS(svgNS, tag) : make(tag);
  const linksSvg = mkSvg('svg');
  linksSvg.setAttribute('class', 'block-links-svg');
  linksSvg.setAttribute('aria-hidden', 'true');
  stage.append(linksSvg);

  const branchColor = (parentKey, dark) => {
    const palette = dark
      ? ['#65d9ff', '#ffbf69', '#c4a3ff', '#6fe0ad', '#ff91b8', '#a6d875']
      : ['#006aa6', '#945400', '#7444b3', '#08794b', '#ae3060', '#517719'];
    let hash = 0;
    for (const ch of String(parentKey || '')) hash = (Math.imul(hash, 31) + ch.codePointAt(0)) >>> 0;
    return palette[hash % palette.length];
  };

  const cardByRowIndex = new Map();
  const renderedGroups = [];

  const { visibleLevels, foldedLevels } = buildBlockLevels(tree.rows, {
    foldedAbove: tree.foldedAbove,
    foldedBranches: tree.foldedBranches,
  });

  for (const level of visibleLevels) {
    const rowEl = make('div');
    rowEl.className = 'block-level-row';
    rowEl.setAttribute('data-level', String(level.depth + 1));

    const rail = make('div');
    rail.className = 'block-level-rail';
    const tag = make('span', `L${level.depth + 1}`);
    tag.className = 'block-level-tag';
    tag.title = `Hierarchy level ${level.depth + 1}`;
    rail.append(tag);
    rowEl.append(rail);

    const cards = make('div');
    cards.className = 'block-level-cards';

    for (const grp of level.groups) {
      const firstRow = grp.occurrences[0];
      const primary = firstRow.node;
      const multi = grp.occurrences.length > 1;
      const isExpanded = tree.expandedGroups.has(grp.key);
      const anySelected = grp.occurrences.some(r => r.node.id === tree.selectedId);
      const hasChildren = grp.occurrences.some(r => r.node.children.length > 0);
      const branchFolded = grp.occurrences.every(r => tree.foldedBranches.has(r.node.id)) ||
        (tree.foldedAbove !== null && level.depth >= tree.foldedAbove);

      const card = make('div');
      card.className = 'block-card';
      card.setAttribute('data-status', grp.status);
      card.setAttribute('data-multi', String(multi));
      card.setAttribute('data-selected', String(anySelected));
      card.setAttribute('data-group-key', grp.key);

      const head = make('div');
      head.className = 'block-card-head';

      const mainBtn = make('button');
      mainBtn.type = 'button';
      mainBtn.className = 'block-main-btn';
      mainBtn.disabled = primary.status !== 'ok' || !primary.path;
      mainBtn.setAttribute('aria-pressed', String(primary.id === tree.selectedId));
      mainBtn.setAttribute('aria-label', multi
        ? `${primary.file || labelOf(primary)} (${grp.occurrences.length} instances)`
        : `Open schematic ${primary.path || primary.file || labelOf(primary)}`);

      const topLine = make('div');
      topLine.className = 'block-main-top';
      const titleText = multi ? (primary.file?.replace(/\.kicad_sch$/i, '') || labelOf(primary)) : labelOf(primary);
      topLine.append(make('strong', titleText));
      const badgeText = multi ? `\u00d7${grp.occurrences.length}` : `p.${firstRow.page}`;
      const badge = make('span', badgeText);
      badge.className = 'page-badge';
      topLine.append(badge);

      const subLine = make('span', multi
        ? `${primary.path || primary.file} \u00b7 p.${firstRow.page}\u2013${grp.occurrences.at(-1).page}`
        : (primary.path || primary.file || 'No saved Sheetfile'));
      subLine.className = 'block-main-file';
      mainBtn.append(topLine, subLine);
      mainBtn.onclick = () => {
        if (multi && !isExpanded) tree.toggleInstanceGroup(grp.key, true);
        else tree.select(primary.id);
      };
      head.append(mainBtn);
      tree.buttons.set(primary.id, mainBtn);

      if (multi) {
        const actions = make('div');
        actions.className = 'block-actions';
        const expBtn = make('button', isExpanded ? '\u25b4' : '\u25be');
        expBtn.type = 'button';
        expBtn.className = 'block-action-btn block-instance-toggle';
        expBtn.title = isExpanded ? 'Hide listed sheet instances' : `Expand ${grp.occurrences.length} sheet instances inline`;
        expBtn.setAttribute('aria-label', expBtn.title);
        expBtn.setAttribute('aria-expanded', String(isExpanded));
        expBtn.onclick = ev => { ev?.stopPropagation?.(); tree.toggleInstanceGroup(grp.key); };
        actions.append(expBtn);
        head.append(actions);
      }

      card.append(head);

      // Inline expanded list of multi-instance sheets right inside the block itself!
      if (multi && isExpanded) {
        const occWrap = make('div');
        occWrap.className = 'block-occurrences';
        grp.occurrences.forEach((occRow, idx) => {
          const occNode = occRow.node;
          const occBtn = make('button');
          occBtn.type = 'button';
          occBtn.className = 'block-occ-btn';
          occBtn.disabled = occNode.status !== 'ok' || !occNode.path;
          occBtn.setAttribute('aria-pressed', String(occNode.id === tree.selectedId));
          occBtn.setAttribute('aria-label', `Open instance ${idx + 1}: ${labelOf(occNode)} (page ${occRow.page})`);
          const nameSpan = make('span', `${idx + 1}. ${labelOf(occNode)}`);
          nameSpan.className = 'block-occ-name';
          const pgSpan = make('span', `p.${occRow.page}`);
          pgSpan.className = 'page-badge';
          occBtn.append(nameSpan, pgSpan);
          occBtn.onclick = ev => { ev?.stopPropagation?.(); tree.select(occNode.id); };
          occWrap.append(occBtn);
          tree.buttons.set(occNode.id, occBtn);
        });
        card.append(occWrap);
      }

      cards.append(card);
      for (const occ of grp.occurrences) cardByRowIndex.set(occ.index, { card, rowEl, key: grp.path || grp.file || grp.key });
      renderedGroups.push({ grp, card, rowEl });
    }

    if (level.hiddenCount > 0) {
      const hiddenBtn = make('button');
      hiddenBtn.type = 'button';
      hiddenBtn.className = 'block-folded-summary';
      hiddenBtn.setAttribute('aria-label', `Unfold ${level.hiddenCount} hidden sheets on level L${level.depth + 1}`);
      const info = make('div');
      info.append(
        make('strong', `+${level.hiddenCount} folded on L${level.depth + 1}`),
        make('small', 'Click to unfold branches on this level')
      );
      hiddenBtn.append(info);
      hiddenBtn.onclick = () => {
        tree.foldedBranches.clear();
        tree._render();
      };
      cards.append(hiddenBtn);
    }

    rowEl.append(cards);
    stage.append(rowEl);
  }

  // Render Folded Level Summary Rows so deeper hierarchy levels ALWAYS remain visible!
  for (const folded of foldedLevels) {
    const rowEl = make('div');
    rowEl.className = 'block-level-row block-level-folded-row';
    rowEl.setAttribute('data-level', String(folded.depth + 1));
    rowEl.setAttribute('data-folded-level', 'true');

    const rail = make('div');
    rail.className = 'block-level-rail';
    const tag = make('span', `L${folded.depth + 1}`);
    tag.className = 'block-level-tag';
    rail.append(tag);
    rowEl.append(rail);

    const summaryBtn = make('button');
    summaryBtn.type = 'button';
    summaryBtn.className = 'block-folded-summary';
    summaryBtn.setAttribute('aria-label', `Unfold level L${folded.depth + 1} (${folded.sheetCount} sheets)`);
    const textWrap = make('div');
    const preview = folded.sampleNames.length ? ` \u00b7 ${folded.sampleNames.join(', ')}${folded.sheetCount > folded.sampleNames.length ? '\u2026' : ''}` : '';
    textWrap.append(
      make('strong', `Level L${folded.depth + 1} folded \u00b7 ${folded.sheetCount} ${folded.sheetCount === 1 ? 'sheet' : 'sheets'} (${folded.fileCount} ${folded.fileCount === 1 ? 'file' : 'files'})`),
      make('small', `Click to unfold level L${folded.depth + 1}${preview}`)
    );
    summaryBtn.append(textWrap);
    summaryBtn.onclick = () => {
      tree.foldedBranches.clear();
      tree.foldToLevel(folded.depth + 1);
    };
    rowEl.append(summaryBtn);
    stage.append(rowEl);
  }

  const markerScope = ++nextMarkerScope;
  const paintInterblockLinks = () => {
    if (!stage.isConnected || !stage.offsetWidth) return;
    const defs = mkSvg('defs');
    const fragments = [defs];
    const dark = tree.theme !== 'light';
    let idx = 0;
    const seenPairs = new Set();
    for (const { grp, card, rowEl } of renderedGroups) {
      if (grp.parentIndex === null || grp.parentIndex === undefined) continue;
      const par = cardByRowIndex.get(grp.parentIndex);
      if (!par || !Number.isFinite(par.card.offsetWidth) || !par.card.offsetWidth) continue;
      const pairKey = `${par.key}=>${grp.key}`;
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);
      const x1 = par.rowEl.offsetLeft + par.card.offsetLeft + par.card.offsetWidth / 2;
      const y1 = par.rowEl.offsetTop + par.card.offsetTop + par.card.offsetHeight;
      const x2 = rowEl.offsetLeft + card.offsetLeft + card.offsetWidth / 2;
      const y2 = rowEl.offsetTop + card.offsetTop;
      if (!(y2 > y1 + 4)) continue;
      const midY = Math.round((y1 + y2) / 2);
      const r = Math.min(10, Math.abs(x2 - x1) / 2, (y2 - y1) / 3);
      const dir = x2 >= x1 ? 1 : -1;
      const d = Math.abs(x2 - x1) < 2
        ? `M ${x1} ${y1} L ${x2} ${y2 - 2}`
        : `M ${x1} ${y1} L ${x1} ${midY - r} Q ${x1} ${midY} ${x1 + dir * r} ${midY} L ${x2 - dir * r} ${midY} Q ${x2} ${midY} ${x2} ${midY + r} L ${x2} ${y2 - 2}`;
      const color = branchColor(par.key, dark);
      const markerId = `wvBlkArr${markerScope}-${++idx}`;
      const marker = mkSvg('marker');
      for (const [k, v] of [['id', markerId], ['viewBox', '0 0 6 6'], ['refX', '5.5'], ['refY', '3'], ['markerWidth', '6.5'], ['markerHeight', '6.5'], ['markerUnits', 'userSpaceOnUse'], ['orient', 'auto']]) marker.setAttribute(k, v);
      const tip = mkSvg('path');
      tip.setAttribute('d', 'M 0 0 L 6 3 L 0 6 Z');
      tip.setAttribute('fill', color);
      marker.append(tip);
      defs.append(marker);
      const line = mkSvg('path');
      line.setAttribute('d', d);
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', '1.75');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('stroke-linejoin', 'round');
      line.setAttribute('marker-end', `url(#${markerId})`);
      fragments.push(line);
    }
    linksSvg.replaceChildren(...fragments);
  };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(paintInterblockLinks);

  return stage;
}
