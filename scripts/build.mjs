import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { Script } from 'node:vm';

const root = resolve(import.meta.dirname, '..');
const read = p => readFileSync(resolve(root, p), 'utf8');
const dataset = JSON.parse(read('data/public-benchmark.json'));
const release510 = JSON.parse(read('data/public-release-510.json'));
const cases = JSON.parse(read('data/public-explorer-576.json'));
const tasks = JSON.parse(read('data/public-tasks-576.json'));
const archivedTasks = JSON.parse(read('data/public-tasks.json'));
const runtime = JSON.parse(read('data/public-runtime.json'));
const blogStats = JSON.parse(read('data/blog-stats.json'));

const taskById = new Map(archivedTasks.tasks.map(task => [task.pair_id, task]));
if (taskById.size !== dataset.pair_count || dataset.pairs.some(pair => !taskById.has(pair.pair_id))) {
  throw new Error('Task detail coverage does not match the benchmark catalog');
}
for (const pair of dataset.pairs) pair.title = taskById.get(pair.pair_id).title;

const catalog = new Map(tasks.tasks.map(task => [task.pair_id, task]));
if (catalog.size !== tasks.tasks.length || catalog.size !== release510.pair_count) {
  throw new Error('Task catalog must contain one entry per official pair');
}
const caseTasks = cases.cases.map(study => {
  const task = catalog.get(study.pair_id);
  if (!task || task.bench !== study.bench || task.mode !== study.mode) {
    throw new Error(`Missing 576-pair task details for case ${study.pair_id}`);
  }
  return task;
});
const caseModels = (cases.model_meta || []).map(({ id, label, config_label }) => ({
  model: id, label, config_label
}));

// Extract GPT 6.3 Astra's audited AP20-009 active timing from the 576-pair timing CSV for the spotlight card.
const ap20Row63 = read('data/public-judgment-times-576.csv').trimEnd().split(/\r?\n/)
  .find(line => line.startsWith('gpt-6.3-astra:xhigh,AP20-009,'));
const spotlightExtra = (() => {
  if (!ap20Row63) return [];
  const [, , , , , api, tool] = ap20Row63.split(',');
  return [{
    id: 'gpt-6.3-astra:xhigh',
    label: 'GPT 6.3 Astra xhigh',
    active_judgment_seconds: Number(api) + Number(tool),
  }];
})();

// Apply the public display name when embedding data in the two pages.
function inlineData(data) {
  return JSON.stringify(data, (key, value) =>
    (key === 'name' || key === 'bench') && value === 'AABench' ? 'AI4AIbench' : value
  ).replaceAll('<', '\\u003c');
}

const json = inlineData({
  release510, cases, tasks, runtime, caseTasks, caseModels, spotlightExtra
});
const html = read('web/src/index.html')
  .replace('/* INLINE_STYLES */', () => [read('web/src/styles.css'), read('web/src/runtime.css'), read('web/src/theme.css')].join('\n'))
  .replace('/* INLINE_DATA */', () => `window.BENCHMARK = ${json};`)
  .replace('/* INLINE_APP */', () => [read('web/src/app.js'), read('web/src/runtime.js'), read('web/src/nav.js')].join('\n'));

for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(script);

mkdirSync(resolve(root, 'dist'), { recursive: true });
writeFileSync(resolve(root, 'dist/index.html'), html);

function leadFigure(release, compact = false) {
  const all = release.boards.all;
  const rows = all.all.rows;
  const byMode = mode => new Map(all[mode].rows.map(r => [r.id, r.accuracy]));
  const agent = byMode('agent'), reasoning = byMode('reasoning');
  const base = all.all.baselines.random_ab;
  const W = compact ? 400 : 720, L = compact ? 168 : 216, R = compact ? 42 : 56, top = 34, rowH = compact ? 24 : 26, H = top + rows.length * rowH + 30;
  const x = v => L + (v / 0.85) * (W - L - R);
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  let g = '';
  for (const t of compact ? [0, 0.2, 0.4, 0.6, 0.8] : [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) {
    g += `<line class="lf-grid" x1="${x(t)}" y1="${top - 8}" x2="${x(t)}" y2="${H - 26}"/><text class="lf-tick" x="${x(t)}" y="${H - 10}">${Math.round(t * 100)}%</text>`;
  }
  rows.forEach((r, i) => {
    const y = top + i * rowH + rowH / 2;
    const isOpen = r.openness === 'open';
    const openCls = isOpen ? ' lf-open' : ' lf-closed';
    const cls = (i === 0 ? ' lf-top' : '') + openCls;
    let row = `<rect class="lf-hit" x="0" y="${y - rowH / 2}" width="${W}" height="${rowH}"/>`;
    row += `<text class="lf-name${cls}" x="${L - (compact ? 16 : 20)}" y="${y + 4}">${esc(r.name)}</text>`;
    row += `<circle class="lf-dot${openCls}" cx="${L - (compact ? 9 : 11)}" cy="${y}" r="${compact ? 2.6 : 3.2}"><title>${isOpen ? 'Open-weight' : 'Closed-source'}</title></circle>`;
    row += `<rect class="lf-bar${cls} a-x" style="--i:${i}" x="${L}" y="${y - 6}" width="${x(r.accuracy) - L}" height="12" rx="2"/>`;
    const a = agent.get(r.id), s = reasoning.get(r.id);
    const d = `style="--i:${i + 5}"`;
    if (a != null && s != null) row += `<line class="lf-span a-fade" ${d} x1="${x(a)}" y1="${y}" x2="${x(s)}" y2="${y}"/>`;
    if (a != null) row += `<rect class="lf-agent a-fade" ${d} x="${x(a) - 3.5}" y="${y - 3.5}" width="7" height="7" transform="rotate(45 ${x(a)} ${y})"><title>Agent ${(a * 100).toFixed(1)}%</title></rect>`;
    if (s != null) row += `<circle class="lf-reason a-fade" ${d} cx="${x(s)}" cy="${y}" r="3.6"><title>Reasoning ${(s * 100).toFixed(1)}%</title></circle>`;
    row += `<text class="lf-val${cls}" x="${W - 4}" y="${y + 4}">${(r.accuracy * 100).toFixed(1)}%</text>`;
    g += `<g class="lf-row">${row}</g>`;
  });
  g += `<line class="lf-base" x1="${x(base)}" y1="${top - 14}" x2="${x(base)}" y2="${H - 26}"/><text class="lf-base-label" x="${x(base) + 6}" y="${top - 16}">Random A/B ${(base * 100).toFixed(1)}%</text>`;
  return `<svg class="lead-svg${compact ? ' lead-compact' : ' lead-wide'}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Accuracy of ${rows.length} model configurations on ${release.pair_count} pairs, with Agent-mode and Reasoning-mode accuracy marked for each" xmlns="http://www.w3.org/2000/svg">${g}</svg>`;
}

// Figure 10 uses the same pair weights as the leaderboard, including repeated judgments.
function meanJudgmentTimings() {
  const boards = release510.boards.all.all.rows;
  const timings = new Map(boards.map(model => [model.id, new Map()]));
  const [header, ...lines] = read('data/public-judgment-times-576.csv').trimEnd().split(/\r?\n/);
  if (header !== 'configuration_id,pair_id,repeat,successful_requests,retained_tool_calls,successful_request_seconds,tool_seconds,pre_dispatch_wait_seconds,dispatch_to_first_recorded_response_seconds') {
    throw new Error('Unexpected judgment timing columns');
  }
  for (const line of lines) {
    const [model, pair, repeat, calls, , api, tool, wait, first] = line.split(',');
    const pairs = timings.get(model);
    const timing = {
      apiSeconds: Number(api), toolSeconds: Number(tool), preDispatchSeconds: Number(wait),
      firstResponseSeconds: Number(first), calls: Number(calls)
    };
    if (!pairs || !catalog.has(pair) || Object.values(timing).some(v => !Number.isFinite(v) || v < 0)
        || timing.apiSeconds <= 0 || timing.firstResponseSeconds > timing.apiSeconds || timing.calls < 1) {
      throw new Error(`Invalid judgment timing for ${model} / ${pair}`);
    }
    if (!pairs.has(pair)) pairs.set(pair, new Map());
    const repeats = pairs.get(pair);
    if (repeats.has(repeat)) throw new Error(`Duplicate timing for ${model} / ${pair} / ${repeat}`);
    repeats.set(repeat, timing);
  }
  const mean = values => values.reduce((total, value) => total + value, 0) / values.length;
  return Object.fromEntries(boards.map(model => {
    const pairs = [...timings.get(model.id).values()];
    const expectedPairs = model.id === 'qwen3.8-flash' ? catalog.size - 1 : catalog.size;
    if (pairs.length !== expectedPairs || pairs.reduce((sum, repeats) => sum + repeats.size, 0) !== model.valid) {
      throw new Error(`Timing coverage differs from the leaderboard for ${model.name}`);
    }
    const average = field => mean(pairs.map(repeats => mean([...repeats.values()].map(r => r[field]))));
    return [model.id, {
      apiSeconds: average('apiSeconds'), toolSeconds: average('toolSeconds'),
      preDispatchSeconds: average('preDispatchSeconds'), firstResponseSeconds: average('firstResponseSeconds'),
      calls: average('calls')
    }];
  }));
}

const judgmentTimings = meanJudgmentTimings();
const judgmentSeconds = Object.fromEntries(Object.entries(judgmentTimings).map(([id, t]) => [id, t.apiSeconds + t.toolSeconds]));
const blogJson = inlineData({ release510, runtime, stats: blogStats, judgmentSeconds, judgmentTimings });
const blogHtml = read('web/src/blog.html')
  .replace('/* INLINE_STYLES */', () => [read('web/src/styles.css'), read('web/src/blog.css'), read('web/src/theme.css'), read('web/src/blog-theme.css')].join('\n'))
  .replace('<!-- LEAD_FIGURE -->', () => leadFigure(release510) + leadFigure(release510, true))
  .replace('/* INLINE_BLOG_DATA */', () => `window.BLOG_DATA = ${blogJson};`)
  .replace('/* INLINE_BLOG_APP */', () => [read('web/src/ext-charts.js'), read('web/src/blog.js'), read('web/src/nav.js')].join('\n'));

for (const [, script] of blogHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(script);

mkdirSync(resolve(root, 'dist/blog'), { recursive: true });
writeFileSync(resolve(root, 'dist/blog/index.html'), blogHtml);
const timingSummary = ['configuration_id,official_pairs,valid_judgments,mean_active_minutes_per_pair,mean_successful_request_minutes_per_pair,mean_tool_elapsed_minutes_per_pair,mean_excluded_pre_dispatch_minutes_on_successful_calls_per_pair,mean_dispatch_to_first_recorded_response_minutes_per_pair,mean_first_recorded_response_to_completion_minutes_per_pair,mean_successful_calls_per_pair'];
for (const model of release510.boards.all.all.rows) {
  const t = judgmentTimings[model.id];
  const minutes = [judgmentSeconds[model.id], t.apiSeconds, t.toolSeconds, t.preDispatchSeconds,
    t.firstResponseSeconds, t.apiSeconds - t.firstResponseSeconds].map(s => (s / 60).toFixed(4));
  timingSummary.push([model.id, catalog.size, model.valid, ...minutes, t.calls.toFixed(4)].join(','));
}
writeFileSync(resolve(root, 'dist/model-timing-audit-576.csv'), timingSummary.join('\n') + '\n');
writeFileSync(resolve(root, 'dist/public-benchmark.json'), JSON.stringify(dataset, null, 2) + '\n');
for (const name of ['public-release-510.json', 'public-cases.json', 'public-explorer-576.json', 'public-tasks.json', 'public-cases-576.json', 'public-tasks-576.json', 'public-runtime.json', 'public-runtime.csv', 'public-runtime-astra-audit.csv', 'public-runtime-request-times.csv', 'public-runtime-tasks.json', 'public-judgment-times-576.csv']) {
  copyFileSync(resolve(root, 'data', name), resolve(root, 'dist', name));
}
copyFileSync(resolve(root, 'data', 'public-release-510.json'), resolve(root, 'dist', 'public-release-576.json'));
mkdirSync(resolve(root, 'dist/assets/runtime'), { recursive: true });
for (const model of runtime.models) {
  for (const ext of ['svg', 'png']) {
    const filename = `${model.asset}.${ext}`;
    copyFileSync(resolve(root, 'docs/assets/runtime', filename), resolve(root, 'dist/assets/runtime', filename));
  }
}
for (const name of readdirSync(resolve(root, 'web/static'))) copyFileSync(resolve(root, 'web/static', name), resolve(root, 'dist', name));
copyFileSync(resolve(root, 'docs/protocol.md'), resolve(root, 'dist/protocol.md'));
mkdirSync(resolve(root, 'dist/snapshots'), { recursive: true });
copyFileSync(resolve(root, 'data', dataset.original_snapshot.path), resolve(root, 'dist', dataset.original_snapshot.path));

console.log(`Built dist/index.html (${Math.round(Buffer.byteLength(html) / 1024)} KB) and dist/blog/index.html (${Math.round(Buffer.byteLength(blogHtml) / 1024)} KB), with inline styles, scripts and data.`);
