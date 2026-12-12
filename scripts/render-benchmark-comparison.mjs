/* Copyright (c) 2026 wayri. SPDX-License-Identifier: MPL-2.0 */
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';

const file = path => new URL(path, import.meta.url);
const dataset = JSON.parse(readFileSync(file('../docs/benchmarks/webview-2.0.4-layout-matrix.json'), 'utf8'));
const readme = file('../README.md');
const report = file('../docs/benchmarks/webview-2.0.4-layout-trials.md');
const chart = file('../docs/images/benchmark-webview-2.0.4.svg');
const start = '<!-- benchmark tables:start -->';
const end = '<!-- benchmark tables:end -->';
const dash = '\u2014';
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const ms = value => `${value} ms`;
const gpu = value => `${value.toFixed(2)} ms`;
const mib = value => `${value.toFixed(1)} MiB`;
const fixed = value => value.toFixed(1);
const pct = value => `${value.toFixed(2)}%`;
const time = value => value >= 1000 ? `${(value / 1000).toFixed(2)} s` : ms(value);

function middle(runs, key) {
  const values = runs.map(run => key.split('.').reduce((object, property) => object[property], run));
  if (values.every(value => value == null)) return null;
  assert.ok(values.every(Number.isFinite), key);
  return values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
}

const column = (name, key, format) => [name, runs => {
  const value = middle(runs, key);
  return value == null ? dash : format(value);
}];
const pair = (name, first, second) => [name, runs => {
  const a = middle(runs, first);
  const b = middle(runs, second);
  assert.equal(a == null, b == null);
  return a == null ? dash : `${ms(a)} / ${ms(b)}`;
}];
const sections = [
  ['Load, memory and input response', [
    column('Ready', 'readyMs', time),
    column('JS heap', 'jsHeapPostGcMiB', mib),
    column('Peak RAM\u00b9', 'peakBrowserWorkingSetMiB', mib),
    column('Wheel response p95', 'nextFrameP95Ms', ms),
    column('Final draw', 'finalDrawMs', ms),
    pair('Part select p50 / p95', 'selectionP50Ms', 'selectionP95Ms'),
  ]],
  ['Wheel and pan frame pacing', [
    column('Wheel FPS', 'wheel.medianFps', fixed),
    pair('Wheel p95 / p99', 'wheel.p95Ms', 'wheel.p99Ms'),
    column('Wheel >33 ms', 'wheel.over33MsPct', pct),
    column('Pan FPS', 'pan.medianFps', fixed),
    pair('Pan p95 / p99', 'pan.p95Ms', 'pan.p99Ms'),
    column('Pan >33 ms', 'pan.over33MsPct', pct),
  ]],
  ['GPU draw time', [
    column('Wheel GPU p95', 'gpuWheelP95Ms', gpu),
    column('Pan GPU p95', 'gpuPanP95Ms', gpu),
    column('Final GPU draw', 'gpuFinalMs', gpu),
  ]],
];
const boards = Object.entries(dataset.fixtures).map(([boardId, board]) => ({
  name: board.name,
  rows: Object.entries(dataset.engines).map(([engineId, engine]) => {
    const runs = dataset.trials.filter(trial => trial.fixture === boardId && trial.name === engineId);
    assert.deepEqual(runs.map(run => run.trial).sort(), [0, 1, 2], `${boardId}/${engineId}`);
    return {label: engine.name, runs};
  }),
}));
assert.equal(boards.flatMap(board => board.rows).length * 3, dataset.trials.length);
const tables = sections.map(([title, fields]) => ({
  title,
  headings: ['Board', 'Viewer', ...fields.map(([name]) => name)],
  groups: boards.map(board => ({
    name: board.name,
    rows: board.rows.map(({label, runs}) => [board.name, label, ...fields.map(([, get]) => get(runs))]),
  })),
}));

const markdownRow = cells => `| ${cells.join(' | ')} |`;
const markdown = tables.map(({title, headings, groups}) => [
  `### ${title}`, '', markdownRow(headings),
  markdownRow(['---', '---', ...headings.slice(2).map(() => '---:')]),
  ...groups.flatMap(group => group.rows.map(markdownRow)),
].join('\n')).join('\n\n');

function renderChart() {
  const width = 1120;
  const lines = [];
  let y = 88;
  for (const {title, headings, groups} of tables) {
    const columnWidth = (width - 294) / (headings.length - 2);
    const locations = headings.slice(2).map((_, index) => Math.round(278 + (index + 0.5) * columnWidth));
    lines.push(`  <text class="section" x="24" y="${y}">${escape(title)}</text>`);
    y += 16;
    for (const group of groups) {
      const height = 66 + group.rows.length * 26;
      lines.push(`  <rect class="card" x="20" y="${y}" width="${width - 40}" height="${height}" rx="8"/>`);
      lines.push(`  <text class="board" x="34" y="${y + 23}">${escape(group.name)}</text>`);
      const columnLabels = [headings[1], ...headings.slice(2)];
      const positions = [34, ...locations];
      lines.push(...columnLabels.map((label, index) => `  <text class="header" x="${positions[index]}" y="${y + 46}" text-anchor="${index ? 'middle' : 'start'}">${escape(label)}</text>`));
      group.rows.forEach((cells, rowIndex) => {
        lines.push('  <g>');
        lines.push(...cells.slice(1).map((cell, index) => `    <text x="${positions[index]}" y="${y + 68 + rowIndex * 26}" text-anchor="${index ? 'middle' : 'start'}">${escape(cell)}</text>`));
        lines.push('  </g>');
      });
      y += height + 11;
    }
    y += 25;
  }
  const height = y + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
  <title id="title">KiCad WebView PCB Layout benchmark comparison</title>
  <desc id="desc">The same measurements, rows and columns as the README benchmark tables. Peak RAM is the sampled sum of Chrome process working sets.</desc>
  <style>
    text { font: 14px system-ui, sans-serif; fill: #e9f1f5; }
    .title { font-size: 24px; font-weight: 700; }
    .section { font-size: 18px; font-weight: 700; }
    .board { font-size: 15px; font-weight: 650; }
    .header, .caption { font-size: 13px; fill: #bacdd7; }
    .card { fill: #1d262e; stroke: #44535e; }
  </style>
  <rect width="100%" height="100%" rx="12" fill="#13191e"/>
  <text class="title" x="24" y="33">Published KiCad WebView 2.0.4 PCB Layout benchmark</text>
  <text class="caption" x="24" y="57">${escape(dataset.environment.browser)} / ${escape(dataset.environment.gpu)} / three trials per viewer and board</text>
${lines.join('\n')}
</svg>
`;
}

const individualTrials = Object.entries(dataset.fixtures).map(([boardId, board]) => ({
  name: board.name,
  groups: sections.map(([title, fields]) => ({
    title,
    headings: ['Round', 'Viewer', ...fields.map(([name]) => name)],
    rows: dataset.trials.filter(trial => trial.fixture === boardId)
      .map(trial => [trial.trial + 1, dataset.engines[trial.name].name, ...fields.map(([, get]) => get([trial]))]),
  })),
}));

function renderTrialReport() {
  const intro = [
    '# PCB Layout benchmark trials', '',
    'Every trial in the complete matrix is listed in execution order. Each board ran three rounds with the four builds in rotated order. Round numbers start at 1.', '',
    'Selection timings use the WebView footprint API and are available for WebView 2.0.4. A dash indicates an unmeasured case. Peak RAM is the sampled sum of Chrome process working sets, which can count shared pages more than once.', '',
    '[README medians](../../README.md#performance-benchmarks) | [Method](../RENDERER-COMPARISON.md#published-webview-204) | [Raw GPU samples, timing data and hashes](webview-2.0.4-layout-matrix.json)', '',
  ];
  for (const board of individualTrials) {
    intro.push(`## ${board.name}`, '');
    for (const {title, headings, rows} of board.groups) {
      intro.push(`### ${title}`, '', markdownRow(headings),
        markdownRow(['---:', '---', ...headings.slice(2).map(() => '---:')]),
        ...rows.map(markdownRow), '');
    }
  }
  return intro.join('\n');
}

if (process.argv.includes('--site-data')) {
  const summaries = tables.map(({title, headings, groups}) => ({
    title, headings: headings.slice(1), groups: groups.map(group => ({
      name: group.name, rows: group.rows.map(row => row.slice(1)),
    })),
  }));
  console.log(JSON.stringify({environment: dataset.environment, trials: dataset.trials.length, sections: summaries, individualTrials}));
  process.exit(0);
}

const source = readFileSync(readme, 'utf8');
const newline = source.includes('\r\n') ? '\r\n' : '\n';
const normalized = source.replaceAll('\r\n', '\n');
assert.ok(normalized.includes(start) && normalized.includes(end));
const rendered = normalized.replace(
  new RegExp(`${start}[\\s\\S]*?${end}`),
  () => `${start}\n\n${markdown}\n\n${end}`,
);
if (process.argv.includes('--check')) {
  assert.equal(normalized, rendered, 'README benchmark tables differ from the trial data');
  assert.equal(readFileSync(chart, 'utf8').replaceAll('\r\n', '\n'), renderChart(), 'Benchmark SVG differs from the trial data');
  assert.equal(readFileSync(report, 'utf8').replaceAll('\r\n', '\n'), renderTrialReport(), 'Trial report differs from the data');
} else {
  writeFileSync(readme, rendered.replaceAll('\n', newline), 'utf8');
  writeFileSync(chart, renderChart(), 'utf8');
  writeFileSync(report, renderTrialReport(), 'utf8');
}
