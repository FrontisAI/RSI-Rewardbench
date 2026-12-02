(() => {
  'use strict';
  const data = window.BENCHMARK.runtime;
  const $ = selector => document.querySelector(selector);
  const host = $('#runtime-chart-host');
  const readout = $('#runtime-readout');
  const buttons = [...document.querySelectorAll('[data-runtime-model]')];
  if (!host || !data) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const W = 1000;
  const H = 436;
  const M = { left: 94, right: 42, top: 34, bottom: 78 };
  const PW = W - M.left - M.right;
  const PH = H - M.top - M.bottom;

  const X_MIN = 230;
  const X_MAX = 54000;
  const Y_MIN = 8;
  const Y_MAX = 1600;

  const logX = sec => M.left + (Math.log(sec / X_MIN) / Math.log(X_MAX / X_MIN)) * PW;
  const logY = sec => M.top + PH - (Math.log(sec / Y_MIN) / Math.log(Y_MAX / Y_MIN)) * PH;

  const X_TICKS = [
    { sec: 300, label: '5m' },
    { sec: 600, label: '10m' },
    { sec: 1800, label: '30m' },
    { sec: 3600, label: '1h' },
    { sec: 10800, label: '3h' },
    { sec: 36000, label: '10h' }
  ];
  const Y_TICKS = [
    { sec: 10, label: '10s' },
    { sec: 60, label: '1m' },
    { sec: 600, label: '10m' }
  ];

  const SCOPE_SUFFIX = {
    PostTrainBench: '*',
    MLSBench: '†'
  };
  const SCOPE_NOTE = {
    complete: 'complete candidate execution',
    training_only: 'training stage only (*)',
    published_subtask: 'one published environment × seed (†)'
  };

  /* Hand-tuned label offsets per model for zero text collisions */
  const LABEL_OFFSETS = {
    'gemini-4-argon': {
      'MLE-Bench': { dx: 0, dy: 24, anchor: 'middle' },
      'nanoGPT': { dx: 13, dy: 5, anchor: 'start' },
      'AABench': { dx: 13, dy: 5, anchor: 'start' },
      'NatureBench': { dx: 13, dy: 6, anchor: 'start' },
      'PostTrainBench': { dx: 13, dy: -12, anchor: 'start' },
      'MLSBench': { dx: -13, dy: -12, anchor: 'end' }
    },
    'gpt-6.1-terra': {
      'MLE-Bench': { dx: -12, dy: -12, anchor: 'end' },
      'nanoGPT': { dx: 0, dy: 24, anchor: 'middle' },
      'AABench': { dx: 13, dy: 5, anchor: 'start' },
      'NatureBench': { dx: 13, dy: 5, anchor: 'start' },
      'PostTrainBench': { dx: 13, dy: -12, anchor: 'start' },
      'MLSBench': { dx: -13, dy: -12, anchor: 'end' }
    },
    'claude-opus-5-5': {
      'MLE-Bench': { dx: -12, dy: -10, anchor: 'end' },
      'nanoGPT': { dx: 13, dy: 5, anchor: 'start' },
      'AABench': { dx: 13, dy: 5, anchor: 'start' },
      'NatureBench': { dx: 13, dy: 5, anchor: 'start' },
      'PostTrainBench': { dx: 13, dy: -12, anchor: 'start' },
      'MLSBench': { dx: -13, dy: -12, anchor: 'end' }
    },
    'gpt-6.1-sol': {
      'MLE-Bench': { dx: 0, dy: 24, anchor: 'middle' },
      'nanoGPT': { dx: 13, dy: 5, anchor: 'start' },
      'AABench': { dx: 13, dy: 5, anchor: 'start' },
      'NatureBench': { dx: 13, dy: 5, anchor: 'start' },
      'PostTrainBench': { dx: 13, dy: -12, anchor: 'start' },
      'MLSBench': { dx: -13, dy: -12, anchor: 'end' }
    }
  };

  function formatDuration(sec) {
    if (sec >= 3600) {
      const h = Math.floor(sec / 3600);
      const m = Math.round((sec % 3600) / 60);
      return m ? `${h}h ${m}m` : `${h}h`;
    }
    if (sec >= 60) {
      const m = Math.floor(sec / 60);
      const s = Math.round(sec % 60);
      return s ? `${m}m ${String(s).padStart(2, '0')}s` : `${m}m`;
    }
    return `${sec.toFixed(1)}s`;
  }

  function el(tag, attrs = {}, text) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text != null) node.textContent = text;
    return node;
  }

  const svg = el('svg', {
    class: 'runtime-svg',
    viewBox: `0 0 ${W} ${H}`,
    role: 'img',
    'aria-label': 'Real experiment time vs. Judgment time for six selected typical benchmarks'
  });

  const defs = el('defs');
  const clip = el('clipPath', { id: 'rt-plot-clip' });
  clip.appendChild(el('rect', { x: M.left, y: M.top, width: PW, height: PH }));
  defs.appendChild(clip);
  svg.appendChild(defs);

  /* Gridlines & axis ticks */
  const gridGroup = el('g', { 'aria-hidden': 'true' });
  X_TICKS.forEach(t => {
    const x = logX(t.sec);
    gridGroup.appendChild(el('line', { class: 'rt-grid', x1: x, y1: M.top, x2: x, y2: M.top + PH }));
    gridGroup.appendChild(el('line', { class: 'rt-axis', x1: x, y1: M.top + PH, x2: x, y2: M.top + PH + 6 }));
    gridGroup.appendChild(el('text', { class: 'rt-tick-text', x, y: M.top + PH + 24, 'text-anchor': 'middle' }, t.label));
  });
  Y_TICKS.forEach(t => {
    const y = logY(t.sec);
    gridGroup.appendChild(el('line', { class: 'rt-grid', x1: M.left, y1: y, x2: M.left + PW, y2: y }));
    gridGroup.appendChild(el('line', { class: 'rt-axis', x1: M.left - 6, y1: y, x2: M.left, y2: y }));
    gridGroup.appendChild(el('text', { class: 'rt-tick-text', x: M.left - 14, y: y + 4, 'text-anchor': 'end' }, t.label));
  });
  svg.appendChild(gridGroup);

  /* Reference diagonals (1x equal time, 10x faster, 100x faster) */
  const refGroup = el('g', { 'clip-path': 'url(#rt-plot-clip)', 'aria-hidden': 'true' });
  const drawDiagonal = (factor, cls, labelText, labelXSec) => {
    const x1 = X_MIN;
    const y1 = x1 / factor;
    const x2 = X_MAX;
    const y2 = x2 / factor;
    refGroup.appendChild(el('line', {
      class: cls,
      x1: logX(x1),
      y1: logY(y1),
      x2: logX(x2),
      y2: logY(y2)
    }));
    const lx = logX(labelXSec);
    const ly = logY(labelXSec / factor);
    const isEqual = factor === 1;
    refGroup.appendChild(el('text', {
      class: isEqual ? 'rt-ref-label rt-ref-label-equal' : 'rt-ref-label',
      x: lx,
      y: ly - 8,
      'text-anchor': isEqual ? 'end' : 'start'
    }, labelText));
  };
  drawDiagonal(1, 'rt-ref-equal', 'Equal time (1×)', 760);
  drawDiagonal(10, 'rt-ref-fast', '10× faster', 2350);
  drawDiagonal(100, 'rt-ref-fast', '100× faster', 11200);
  svg.appendChild(refGroup);

  /* Main axis lines & titles */
  svg.appendChild(el('line', { class: 'rt-axis', x1: M.left, y1: M.top, x2: M.left, y2: M.top + PH }));
  svg.appendChild(el('line', { class: 'rt-axis', x1: M.left, y1: M.top + PH, x2: M.left + PW, y2: M.top + PH }));
  svg.appendChild(el('text', {
    class: 'rt-axis-title',
    x: M.left + PW / 2,
    y: H - 18,
    'text-anchor': 'middle'
  }, 'Measured experiment / stage time'));
  const yTitle = el('text', {
    class: 'rt-axis-title',
    x: 24,
    y: M.top + PH / 2,
    'text-anchor': 'middle',
    transform: `rotate(-90 24 ${M.top + PH / 2})`
  }, 'Reward judgment · one pair');
  svg.appendChild(yTitle);

  /* Interactive crosshairs */
  const crossX = el('line', { class: 'rt-crosshair', x1: M.left, y1: M.top, x2: M.left, y2: M.top + PH });
  const crossY = el('line', { class: 'rt-crosshair', x1: M.left, y1: M.top, x2: M.left + PW, y2: M.top });
  svg.appendChild(crossX);
  svg.appendChild(crossY);

  /* Create 6 persistent benchmark point groups so switching models animates smoothly */
  const benchNodes = new Map();
  const pointsLayer = el('g');
  let activeModelId = data.models[0].id;
  let selectedBench = null;

  function showReadout(bench, point, model) {
    if (!readout) return;
    const ratio = bench.experiment_seconds / point.judgment_seconds;
    const ratioText = ratio >= 1 ? `${ratio >= 10 ? ratio.toFixed(0) : ratio.toFixed(1)}× faster` : `${(1 / ratio).toFixed(1)}× slower`;
    const suffix = SCOPE_SUFFIX[bench.name] || '';
    const scope = SCOPE_NOTE[bench.scope] || bench.scope;
    readout.innerHTML =
      `<span class="readout-label">${bench.name}${suffix} · ${model.label}</span>` +
      `<span class="readout-value">` +
        `<span>Experiment: <b>${formatDuration(bench.experiment_seconds)}</b></span>` +
        `<span>Judgment: <b>${formatDuration(point.judgment_seconds)}</b></span>` +
        `<span class="readout-speedup">${ratioText}</span>` +
        `<span>Scope: ${scope}</span>` +
      `</span>`;
  }

  function resetReadout(model) {
    if (!readout) return;
    readout.innerHTML =
      `<span class="readout-label">${model.label} · 6 TYPICAL BENCHMARKS</span>` +
      `<span class="readout-value">Hover or select any point to inspect exact median experiment time, judgment time, and speedup ratio</span>`;
  }

  function setCrosshair(x, y, visible) {
    if (visible) {
      crossX.setAttribute('x1', x);
      crossX.setAttribute('x2', x);
      crossX.setAttribute('y1', y);
      crossX.setAttribute('y2', M.top + PH);
      crossY.setAttribute('x1', M.left);
      crossY.setAttribute('x2', x);
      crossY.setAttribute('y1', y);
      crossY.setAttribute('y2', y);
    }
    crossX.classList.toggle('visible', visible);
    crossY.classList.toggle('visible', visible);
  }

  data.benchmarks.forEach(bench => {
    const g = el('g', {
      class: 'rt-point-group',
      tabindex: '0',
      role: 'button',
      'aria-label': `${bench.name} timing point`
    });
    const isPartial = bench.scope !== 'complete';
    const hit = el('circle', { class: 'rt-point-hit', cx: 0, cy: 0, r: 18 });
    const ring = el('circle', { class: 'rt-point-ring', cx: 0, cy: 0, r: 13 });
    const dot = el('circle', { class: isPartial ? 'rt-dot-open' : 'rt-dot-solid', cx: 0, cy: 0, r: 8 });
    const label = el('text', { class: 'rt-point-label', x: 13, y: 5 }, `${bench.name}${SCOPE_SUFFIX[bench.name] || ''}`);
    g.append(hit, ring, dot, label);
    pointsLayer.appendChild(g);
    benchNodes.set(bench.name, { g, dot, label, bench });

    const activate = () => {
      selectedBench = bench.name;
      const model = data.models.find(m => m.id === activeModelId);
      const pt = data.points.find(p => p.model === activeModelId && p.bench === bench.name);
      if (!pt || !model) return;
      const px = logX(bench.experiment_seconds);
      const py = logY(pt.judgment_seconds);
      setCrosshair(px, py, true);
      benchNodes.forEach((n, name) => n.g.classList.toggle('is-selected', name === bench.name));
      showReadout(bench, pt, model);
    };

    const deactivate = () => {
      if (selectedBench === bench.name) {
        selectedBench = null;
        setCrosshair(0, 0, false);
        benchNodes.forEach(n => n.g.classList.remove('is-selected'));
        const model = data.models.find(m => m.id === activeModelId);
        if (model) resetReadout(model);
      }
    };

    g.addEventListener('mouseenter', activate);
    g.addEventListener('focus', activate);
    g.addEventListener('click', activate);
    g.addEventListener('mouseleave', deactivate);
    g.addEventListener('blur', deactivate);
  });

  svg.appendChild(pointsLayer);
  host.innerHTML = '';
  host.appendChild(svg);

  function selectModel(id) {
    const model = data.models.find(item => item.id === id);
    if (!model) return;
    activeModelId = id;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.runtimeModel === id)));
    const currentEl = $('#runtime-current');
    if (currentEl) currentEl.textContent = model.label;
    svg.setAttribute('aria-label', `${model.label}: real experiment and judgment times for six selected typical benchmarks`);

    const offsets = LABEL_OFFSETS[id] || LABEL_OFFSETS['gemini-4-argon'];
    data.benchmarks.forEach(bench => {
      const pt = data.points.find(p => p.model === id && p.bench === bench.name);
      const node = benchNodes.get(bench.name);
      if (!pt || !node) return;
      const x = logX(bench.experiment_seconds);
      const y = logY(pt.judgment_seconds);
      node.g.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      const off = offsets[bench.name] || { dx: 13, dy: 5, anchor: 'start' };
      node.label.setAttribute('x', off.dx);
      node.label.setAttribute('y', off.dy);
      node.label.setAttribute('text-anchor', off.anchor);
      node.g.setAttribute('aria-label', `${bench.name}: experiment median ${formatDuration(bench.experiment_seconds)}, ${model.label} judgment median ${formatDuration(pt.judgment_seconds)}`);
    });

    if (selectedBench) {
      const bench = data.benchmarks.find(b => b.name === selectedBench);
      const pt = data.points.find(p => p.model === id && p.bench === selectedBench);
      if (bench && pt) {
        setCrosshair(logX(bench.experiment_seconds), logY(pt.judgment_seconds), true);
        showReadout(bench, pt, model);
        return;
      }
    }
    resetReadout(model);
  }

  buttons.forEach(button => button.addEventListener('click', () => selectModel(button.dataset.runtimeModel)));
  selectModel(data.models[0].id);
})();
