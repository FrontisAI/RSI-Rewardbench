(() => {
  'use strict';

  const data = window.BENCHMARK.runtime;
  const host = document.querySelector('#runtime-chart-host');
  if (!host || !data) return;

  const $ = selector => document.querySelector(selector);
  const svgNode = (tag, attrs = {}, text) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    if (text != null) node.textContent = text;
    return node;
  };
  const html = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };

  function duration(seconds) {
    if (seconds < 1) return (seconds * 1000).toFixed(1) + ' ms';
    if (seconds < 60) return seconds.toFixed(1) + 's';
    const total = Math.round(seconds >= 3600 ? seconds / 60 : seconds);
    const major = Math.floor(total / 60), minor = total % 60;
    if (seconds >= 3600) return major + 'h' + (minor ? ' ' + minor + 'm' : '');
    return major + 'm' + (minor ? ' ' + minor + 's' : '');
  }

  function speed(experiment, judgment) {
    const faster = experiment > judgment;
    const ratio = (faster ? experiment / judgment : judgment / experiment).toFixed(1);
    if (ratio === '1.0') return '≈ equal time';
    return ratio + '× ' + (faster ? 'faster' : 'slower');
  }

  const modelButtons = [...document.querySelectorAll('[data-runtime-model]')];
  const visibleModels = modelButtons.map(button => data.models.find(m => m.id === button.dataset.runtimeModel));
  const readout = $('#runtime-readout');
  const benchmarks = new Map(data.benchmarks.map(b => [b.name, b]));
  const points = new Map(data.points.map(point => {
    const bench = benchmarks.get(point.bench);
    return [point.model + '/' + point.bench, {
      ...point,
      experiment_seconds: point.experiment_seconds ?? bench.experiment_seconds,
      pairs: (point.pair_ids ?? bench.pair_ids).length
    }];
  }));
  let model = visibleModels[0];
  let pinned = data.benchmarks.find(b => b.name === 'MLAgentBench') || data.benchmarks[0];
  let preview = null;
  let frame;

  const svg = svgNode('svg', {class: 'runtime-svg', role: 'group'});
  const axes = svgNode('g', {'aria-hidden': 'true'});
  const cross = svgNode('path', {class: 'rt-crosshair', 'aria-hidden': 'true'});
  const layer = svgNode('g');
  svg.append(axes, cross, layer);
  host.append(svg);

  const benchKeys = new Map();
  for (const [id, cohort] of Object.entries(data.selection.cohorts)) {
    const group = html('div', 'runtime-key-group');
    const heading = html('h3', '', cohort.label);
    heading.id = 'runtime-key-' + id;
    const list = html('div', 'runtime-key-list');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-labelledby', heading.id);
    group.append(heading, list);
    $('#runtime-benchmark-key').append(group);
    for (const [index, bench] of data.benchmarks.entries()) {
      if (bench.cohort !== id) continue;
      const button = html('button');
      button.type = 'button';
      button.dataset.runtimeBench = bench.name;
      button.append(html('span', 'rt-key-number', String(index + 1)), html('span', '', bench.name));
      list.append(button);
      benchKeys.set(bench.name, button);
    }
  }

  const chartNodes = data.benchmarks.map((bench, index) => {
    const key = benchKeys.get(bench.name);
    const g = svgNode('g', {class: 'rt-point-group', role: 'button', tabindex: 0, 'data-bench': bench.name});
    const leader = svgNode('line', {class: 'rt-label-leader', x1: 0, y1: 0});
    const hit = svgNode('circle', {class: 'rt-point-hit', r: 13});
    const ring = svgNode('circle', {class: 'rt-point-ring', r: 10});
    const dot = svgNode('circle', {class: bench.scope === 'complete' ? 'rt-dot-solid' : 'rt-dot-open', r: 5});
    const label = svgNode('text', {class: 'rt-point-label', 'text-anchor': 'middle', 'dominant-baseline': 'central'});
    const title = svgNode('title');
    g.append(title, leader, hit, ring, dot, label);
    layer.append(g);

    function inspect() { preview = bench; showSelection(); }
    function restore() { if (preview === bench) { preview = null; showSelection(); } }
    function select() { pinned = bench; preview = null; showSelection(); }
    for (const control of [g, key]) {
      control.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') inspect(); });
      control.addEventListener('pointerleave', restore);
      control.addEventListener('focus', inspect);
      control.addEventListener('blur', restore);
      control.addEventListener('click', select);
    }
    g.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); }
    });
    return {bench, index, g, key, dot, label, leader, title};
  });

  function showSelection() {
    if (!frame) return;
    const bench = preview || pinned;
    const point = points.get(model.id + '/' + bench.name);
    for (const n of chartNodes) {
      n.g.classList.toggle('is-selected', n.bench === bench);
      n.key.classList.toggle('is-inspected', n.bench === bench);
      for (const button of [n.g, n.key]) button.setAttribute('aria-pressed', String(n.bench === pinned));
    }
    const x = frame.x(point.experiment_seconds), y = frame.y(point.active_judgment_seconds);
    cross.setAttribute('d', 'M ' + frame.left + ' ' + y + ' H ' + x + ' V ' + frame.bottom);
    const title = html('div', 'rt-readout-title');
    title.append(html('strong', '', bench.name), html('span', '', model.label));
    const metrics = html('div', 'rt-readout-metrics');
    const values = [['Experiment', point.experiment_seconds], ['Judgment', point.active_judgment_seconds]];
    for (const [label, seconds] of values) {
      const metric = html('span');
      metric.append(label + ' ', html('b', '', duration(seconds)));
      metrics.append(metric);
    }
    metrics.append(html('b', 'readout-speedup', speed(point.experiment_seconds, point.active_judgment_seconds)));
    const coverage = point.pairs + (point.pairs === 1 ? ' matched pair' : ' matched pairs');
    const sample = coverage + ' · ' + point.judgments + (point.judgments === 1 ? ' judgment' : ' judgments');
    readout.replaceChildren(title, metrics, html('p', 'rt-readout-scope', bench.scope_label), html('p', 'rt-readout-sample', sample));
  }

  // Try label positions near the measured point, reserving space for every marker.
  function placeLabels(nodes, blocked, compact) {
    const {left, right, top, bottom} = frame;
    for (const n of nodes) {
      n.label.textContent = compact ? n.index + 1 : n.bench.name;
      const halfW = n.label.getComputedTextLength() / 2 + 3, halfH = 9;
      let best, low = Infinity;
      for (const gap of [8, 17, 30, 48, 72]) {
        for (const [dx, dy] of [[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]]) {
          const lx = Math.max(left + halfW, Math.min(right - halfW, n.x + dx * (halfW + gap)));
          const ly = Math.max(top + halfH, Math.min(bottom - halfH, n.y + dy * (halfH + gap)));
          const rect = [lx-halfW, ly-halfH, lx+halfW, ly+halfH];
          const overlaps = blocked.filter(r => rect[0] < r[2] && rect[2] > r[0] && rect[1] < r[3] && rect[3] > r[1]).length;
          const cost = overlaps * 1000 + gap;
          if (cost < low) { low = cost; best = {lx, ly, rect}; }
          if (!overlaps) break;
        }
        if (low < 1000) break;
      }
      const {lx, ly, rect} = best;
      blocked.push(rect);
      n.label.setAttribute('x', lx-n.x);
      n.label.setAttribute('y', ly-n.y);
      const endX = Math.max(lx-halfW, Math.min(lx+halfW, n.x));
      const endY = Math.max(ly-halfH, Math.min(ly+halfH, n.y));
      n.leader.setAttribute('x2', endX - n.x);
      n.leader.setAttribute('y2', endY - n.y);
    }
  }

  function draw() {
    const width = Math.max(250, host.clientWidth);
    const compact = width < 720;
    const height = compact ? 352 : 445;
    const left = compact ? 47 : 65, right = width - (compact ? 10 : 24), top = 19, bottom = height - 56;
    const xMin = 230, xMax = 32000, yMin = 10, yMax = 2400;
    const x = sec => left + Math.log(sec/xMin) / Math.log(xMax/xMin) * (right-left);
    const y = sec => bottom - Math.log(sec/yMin) / Math.log(yMax/yMin) * (bottom-top);
    frame = {x, y, left, right, top, bottom};
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('aria-label', model.label + ', median judgment times for ' + data.benchmarks.length + ' benchmarks');
    axes.replaceChildren();
    const line = (cls,x1,y1,x2,y2) => axes.append(svgNode('line',{class:cls,x1,y1,x2,y2}));
    const txt = (cls,cx,cy,anchor,str) => {
      const t = svgNode('text',{class:cls,x:cx,y:cy,'text-anchor':anchor},str); axes.append(t); return t;
    };
    const xTicks = compact ? [[300,'5m'],[1800,'30m'],[10800,'3h'],[21600,'6h']] :
      [[300,'5m'],[600,'10m'],[1800,'30m'],[3600,'1h'],[10800,'3h'],[21600,'6h']];
    for (const [s,t] of xTicks) {
      line('rt-grid',x(s),top,x(s),bottom);
      txt('rt-tick-text',x(s),bottom+20,'middle',t);
    }
    for (const [s,t] of [[15,'15s'],[60,'1m'],[180,'3m'],[600,'10m'],[1800,'30m']]) {
      line('rt-grid',left,y(s),right,y(s));
      txt('rt-tick-text',left-7,y(s)+4,'end',t);
    }
    line('rt-axis',left,top,left,bottom);
    line('rt-axis',left,bottom,right,bottom);
    txt('rt-axis-title',(left+right)/2,height-10,'middle','Measured experiment / stage time');
    const axisX = compact ? 11 : 15, axisY = (top+bottom)/2;
    txt('rt-axis-title',axisX,axisY,'middle','Judgment time per pair').setAttribute('transform','rotate(-90 '+axisX+' '+axisY+')');

    const blocked = [];
    for (const f of [1,10,100]) {
      const start = Math.max(xMin, yMin*f), end = Math.min(xMax,yMax*f);
      line(f===1?'rt-ref-equal':'rt-ref-fast',x(start),y(start/f),x(end),y(end/f));
      const tag = txt('rt-ref-label',x(end)-3,y(end/f)+13,'end',f===1 ? 'Equal time' : f+'×');
      const box = tag.getBBox();
      blocked.push([box.x-2,box.y-2,box.x+box.width+2,box.y+box.height+2]);
    }
    for (const n of chartNodes) {
      const p = points.get(model.id + '/' + n.bench.name);
      n.x = x(p.experiment_seconds); n.y = y(p.active_judgment_seconds);
      blocked.push([n.x-6,n.y-6,n.x+6,n.y+6]);
      n.g.style.transform = 'translate('+n.x+'px,'+n.y+'px)';
      const description = n.bench.name + ', experiment ' + duration(p.experiment_seconds) + ', ' + model.label + ' judgment ' + duration(p.active_judgment_seconds);
      n.g.setAttribute('aria-label', description);
      n.key.setAttribute('aria-label', description);
      n.title.textContent = description;
    }
    placeLabels(chartNodes, blocked, compact);
    showSelection();
  }

  const spotlight = data.spotlight;
  const spotlightExtra = window.BENCHMARK.spotlightExtra || [];
  const exampleModels = new Map();
  if (spotlight) {
    $('#runtime-example-time').textContent = duration(spotlight.experiment_seconds);
    for (const extra of spotlightExtra) {
      const seconds = extra.active_judgment_seconds;
      const item = html('div');
      const value = html('dd');
      value.append(html('strong', '', duration(seconds)), html('span', '', speed(spotlight.experiment_seconds, seconds)));
      item.append(html('dt', '', extra.label), value);
      $('#runtime-example-models').append(item);
      exampleModels.set(extra.id, item);
    }
    for (const m of visibleModels) {
      const point = spotlight.points.find(row => row.model === m.id);
      const seconds = point.active_judgment_seconds;
      const item = html('div');
      const value = html('dd');
      value.append(html('strong', '', duration(seconds)), html('span', '', speed(spotlight.experiment_seconds, seconds)));
      item.append(html('dt', '', m.label), value);
      $('#runtime-example-models').append(item);
      exampleModels.set(m.id, item);
    }
    $('#runtime-spotlight').hidden = false;
  }

  function selectModel(id) {
    model = visibleModels.find(m => m.id === id);
    preview = null;
    modelButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.runtimeModel === id)));
    $('#runtime-current').textContent = model.label;
    exampleModels.forEach((item, key) => item.classList.toggle('is-current', key === id));
    draw();
  }
  modelButtons.forEach(b => b.addEventListener('click', () => selectModel(b.dataset.runtimeModel)));
  selectModel(model.id);
  let lastWidth = host.clientWidth;
  new ResizeObserver(() => {
    if (host.clientWidth !== lastWidth) { lastWidth = host.clientWidth; draw(); }
  }).observe(host);
  if (document.fonts) document.fonts.ready.then(draw);
})();
