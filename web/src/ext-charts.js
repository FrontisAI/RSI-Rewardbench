(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const FONT = {
    display: "'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif",
    body: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  };
  const C = {
    ink: '#181b1f',
    slate: '#4f5761',
    muted: '#6b737c',
    grid: '#eceae4',
    border: '#e3e1da',
    closed: '#2c93a2',
    closedTop: '#167483',
    closedInk: '#0d6e7b',
    closedBg: '#e8f5f7',
    closedStroke: '#b9dfe4',
    open: '#de9537',
    openInk: '#9a5a12',
    openBg: '#fdf3e4',
    openStroke: '#eed1a7',
  };

  function el(tag, attrs = {}, text = null) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) node.setAttribute(k, String(v));
    }
    if (text !== null) node.textContent = text;
    return node;
  }

  function makeSvg(w, h, ariaLabel) {
    return el('svg', {
      viewBox: `0 0 ${w} ${h}`,
      role: 'img',
      'aria-label': ariaLabel || 'Chart',
      width: '100%',
    });
  }

  function txt(parent, x, y, str, opts = {}) {
    return parent.appendChild(el('text', {
      x, y,
      fill: opts.fill || C.ink,
      'font-size': opts.size || 12,
      'font-weight': opts.weight || 400,
      'font-family': opts.mono ? FONT.mono : (opts.display ? FONT.display : FONT.body),
      'text-anchor': opts.anchor || 'start',
      'dominant-baseline': opts.baseline || 'auto',
      'letter-spacing': opts.ls || null,
      transform: opts.transform || null,
    }, str));
  }

  function haloText(parent, x, y, str, opts = {}) {
    const base = {
      x, y,
      'font-size': opts.size || 11.5,
      'font-weight': opts.weight || 500,
      'font-family': opts.mono ? FONT.mono : (opts.display ? FONT.display : FONT.body),
      'text-anchor': opts.anchor || 'start',
      'dominant-baseline': opts.baseline || 'auto',
    };
    parent.appendChild(el('text', {
      ...base, fill: '#ffffff', stroke: '#ffffff', 'stroke-width': 3.5, 'stroke-linejoin': 'round', 'paint-order': 'stroke',
    }, str));
    return parent.appendChild(el('text', { ...base, fill: opts.fill || C.ink }, str));
  }

  function getExtData() {
    const stats = window.BLOG_DATA?.stats || window.BENCHMARK?.blogStats;
    return stats?.external_benchmarks || null;
  }

  function mount(id, node) {
    const box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = '';
    box.appendChild(node);
  }

  // =========================================================================
  // 1. PAIRED HORIZONTAL BAR CHART ("Models on both boards")
  // =========================================================================
  function renderPairedBars(containerId, benchId) {
    const ext = getExtData();
    if (!ext) return;
    const b = ext.benchmarks.find(x => x.id === benchId) || ext.benchmarks[0];
    const rows = b.models;
    const n = rows.length;
    const top = 74;
    const rowH = n >= 9 ? 31 : 35;
    const W = 920;
    const H = top + n * rowH + 46;
    const svg = makeSvg(W, H, `Models on both boards: RSI-Rewardbench vs ${b.name} (${n} overlapping models)`);

    // Header: benchmark title + correlation pill
    txt(svg, 20, 26, `${b.name}  (n = ${n} overlapping models)`, { display: true, size: 14.2, weight: 600, fill: C.ink });

    // Legend middle-left
    svg.appendChild(el('rect', { x: 20, y: 38, width: 12, height: 8, rx: 2, fill: C.closed }));
    txt(svg, 37, 46, 'Closed-source', { size: 11.8, fill: C.muted });
    svg.appendChild(el('rect', { x: 132, y: 38, width: 12, height: 8, rx: 2, fill: C.open }));
    txt(svg, 149, 46, 'Open-weight', { size: 11.8, fill: C.muted });
    txt(svg, 240, 46, 'Teal #rank = exact match', { size: 11.5, fill: C.closedInk });

    // Correlation badge top-right
    const statStr = `Spearman ρ = ${b.spearman.toFixed(3)} · Pearson r = ${b.pearson.toFixed(3)} · Kendall τ = ${b.kendall.toFixed(2)}`;
    const pillW = 418, pillH = 24, pillX = W - 20 - pillW, pillY = 10;
    svg.appendChild(el('rect', { x: pillX, y: pillY, width: pillW, height: pillH, rx: 6, fill: C.closedBg, stroke: C.closedStroke, 'stroke-width': 1 }));
    txt(svg, pillX + pillW / 2, pillY + 15.8, statStr, { mono: true, size: 10.6, weight: 600, anchor: 'middle', fill: C.closedInk });

    // Column geometry
    const lx0 = 196, lx1 = 516;
    const rx0 = 574, rx1 = 894;
    const xL = v => lx0 + (v / 74) * (lx1 - lx0);
    const xR = v => rx0 + (v / b.xlim) * (rx1 - rx0);

    txt(svg, lx0, 64, 'RSI-Rewardbench (576 pairs, %)', { display: true, size: 12.6, weight: 600, fill: C.ink });
    txt(svg, rx0, 64, b.axis_label, { display: true, size: 12.6, weight: 600, fill: C.ink });

    // Vertical gridlines
    for (const t of [0, 20, 40, 60]) {
      const px = xL(t);
      svg.appendChild(el('line', { x1: px, y1: top - 2, x2: px, y2: top + n * rowH, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, px, top + n * rowH + 17, `${t}%`, { mono: true, size: 11.5, anchor: 'middle', fill: C.muted });
    }
    svg.appendChild(el('line', { x1: lx0, y1: top + n * rowH, x2: lx1, y2: top + n * rowH, stroke: '#d8d5cd', 'stroke-width': 1.1 }));

    for (const t of b.xticks) {
      const px = xR(t);
      svg.appendChild(el('line', { x1: px, y1: top - 2, x2: px, y2: top + n * rowH, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, px, top + n * rowH + 17, String(t), { mono: true, size: 11.5, anchor: 'middle', fill: C.muted });
    }
    svg.appendChild(el('line', { x1: rx0, y1: top + n * rowH, x2: rx1, y2: top + n * rowH, stroke: '#d8d5cd', 'stroke-width': 1.1 }));

    // Rows
    const barH = n >= 9 ? 18 : 20;
    rows.forEach((m, i) => {
      const cy = top + i * rowH + rowH / 2;
      const isOpen = m.openness === 'open';
      const fill = isOpen ? C.open : (i === 0 ? C.closedTop : C.closed);
      const g = svg.appendChild(el('g', { class: 'row-g' }));
      g.appendChild(el('rect', { x: 12, y: top + i * rowH, width: W - 24, height: rowH, fill: 'transparent' }));
      if (i % 2 === 1) {
        g.appendChild(el('rect', { x: 12, y: top + i * rowH, width: W - 24, height: rowH, fill: '#fbfbf9' }));
      }

      // Model label
      txt(g, lx0 - 14, cy + 4, m.name, { size: 12.8, weight: i === 0 ? 600 : 500, anchor: 'end', fill: C.ink });

      // Left bar (RSI-Rewardbench)
      const lw = Math.max(4, xL(m.rb) - lx0);
      g.appendChild(el('rect', { x: lx0, y: cy - barH / 2, width: lw, height: barH, rx: 2.5, fill, class: 'a-x', style: `--i:${i}` }));
      txt(g, lx0 + lw - 7, cy + 4, m.rb.toFixed(1), { mono: true, size: 11.4, weight: 600, anchor: 'end', fill: '#ffffff' });
      txt(g, lx0 + lw + 7, cy + 4, `#${m.rb_rank}`, { mono: true, size: 11.6, weight: 600, anchor: 'start', fill: C.ink });

      // Right bar (External Benchmark)
      const rw = Math.max(4, xR(m.score) - rx0);
      const exactMatch = m.rank === m.rb_rank;
      g.appendChild(el('rect', { x: rx0, y: cy - barH / 2, width: rw, height: barH, rx: 2.5, fill, class: 'a-x', style: `--i:${i}` }));
      if (rw >= 46) {
        txt(g, rx0 + rw - 7, cy + 4, m.score.toFixed(1), { mono: true, size: 11.4, weight: 600, anchor: 'end', fill: '#ffffff' });
        txt(g, rx0 + rw + 7, cy + 4, `#${m.rank}`, { mono: true, size: 11.6, weight: 600, anchor: 'start', fill: exactMatch ? C.closedInk : C.muted });
      } else {
        txt(g, rx0 + rw + 7, cy + 4, `${m.score.toFixed(1)}  #${m.rank}`, { mono: true, size: 11.4, weight: 600, anchor: 'start', fill: exactMatch ? C.closedInk : C.muted });
      }
    });

    txt(svg, 20, H - 8, `Source: ${b.source} (${b.source_note}, snapshot ${ext.snapshot_date}). Ranks computed strictly within the ${n} overlapping models.`, { size: 11.4, fill: C.muted });
    mount(containerId, svg);
  }

  // =========================================================================
  // 2. 2x2 SCORE CORRELATION SCATTER & OLS REGRESSION GRID
  // =========================================================================
  const SHORT_LBL = {
    'gpt-6.2-astra:xhigh': '6.2 Astra',
    'gpt-6.2-sol:xhigh': '6.2 Sol',
    'gemini-4-argon': 'Gemini Argon',
    'claude-opus-5-5': 'Opus 5.5',
    'gpt-6.1-terra': '6.1 Terra',
    'claude-sonnet-5-5': 'Sonnet 5.5',
    'MiniMax-M4:max': 'MiniMax M4',
    'kimi-k3.1-pro': 'Kimi K3.1',
    'hy4': 'Hy4',
    'qwen4-max:xhigh': 'Qwen4 Max',
    'glm-5.3-flash': 'GLM 5.3 F',
    'deepseek-v4.1-flash': 'DS 4.1F (1017)',
  };

  const SCATTER_OFFSETS = {
    frontiercs2: {
      'gpt-6.2-astra:xhigh': [-8, 12, 'end'],
      'gpt-6.2-sol:xhigh':   [8, -11, 'start'],
      'gemini-4-argon':      [8, 12, 'start'],
      'claude-opus-5-5':     [-8, 10, 'end'],
      'gpt-6.1-terra':       [9, 2, 'start'],
      'claude-sonnet-5-5':   [-2, -15, 'middle'],
      'MiniMax-M4:max':      [-8, 10, 'end'],
      'kimi-k3.1-pro':       [9, 2, 'start'],
      'qwen4-max:xhigh':     [-8, -12, 'end'],
      'glm-5.3-flash':       [9, 10, 'start'],
      'deepseek-v4.1-flash': [9, -11, 'start'],
    },
    tbscience: {
      'gpt-6.2-astra:xhigh': [-6, -14, 'end'],
      'gpt-6.2-sol:xhigh':   [-8, 10, 'end'],
      'claude-opus-5-5':     [-8, 9, 'end'],
      'gpt-6.1-terra':       [9, -8, 'start'],
      'claude-sonnet-5-5':   [-8, 8, 'end'],
      'MiniMax-M4:max':      [-8, 8, 'end'],
      'kimi-k3.1-pro':       [9, 4, 'start'],
      'hy4':                 [9, -3, 'start'],
      'qwen4-max:xhigh':     [-6, 9, 'end'],
    },
    frontierrsi: {
      'gpt-6.2-astra:xhigh': [-7, 10, 'end'],
      'gpt-6.2-sol:xhigh':   [6, -13, 'start'],
      'gemini-4-argon':      [9, 4, 'start'],
      'claude-opus-5-5':     [-8, 8, 'end'],
      'MiniMax-M4:max':      [9, 6, 'start'],
      'kimi-k3.1-pro':       [9, -10, 'start'],
    },
    posttrainbench: {
      'gpt-6.2-astra:xhigh': [-10, 4, 'end'],
      'gemini-4-argon':      [9, -9, 'start'],
      'claude-opus-5-5':     [-8, 8, 'end'],
      'qwen4-max:xhigh':     [9, -10, 'start'],
      'glm-5.3-flash':       [9, 8, 'start'],
    },
  };

  function renderScatterGrid(containerId) {
    const ext = getExtData();
    if (!ext) return;
    const W = 920, H = 610;
    const svg = makeSvg(W, H, 'Score correlation scatter plots with OLS regression lines across four live AI4AI benchmarks');

    // Top legend
    svg.appendChild(el('circle', { cx: 24, cy: 18, r: 4.5, fill: C.closed }));
    txt(svg, 34, 22, 'Closed-source', { size: 12.0, fill: C.muted });
    svg.appendChild(el('circle', { cx: 138, cy: 18, r: 4.5, fill: C.open }));
    txt(svg, 148, 22, 'Open-weight', { size: 12.0, fill: C.muted });
    svg.appendChild(el('line', { x1: 244, y1: 18, x2: 266, y2: 18, stroke: '#8f98a2', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }));
    txt(svg, 272, 22, 'OLS linear fit', { size: 12.0, fill: C.muted });
    txt(svg, W - 20, 22, 'X-axis: RSI-Rewardbench (576 pairs, %)', { size: 11.8, anchor: 'end', fill: C.muted });

    const panels = [
      { bx: 18,  by: 38, bw: 432, bh: 268 },
      { bx: 470, by: 38, bw: 432, bh: 268 },
      { bx: 18,  by: 324, bw: 432, bh: 268 },
      { bx: 470, by: 324, bw: 432, bh: 268 },
    ];

    ext.benchmarks.forEach((b, idx) => {
      const { bx, by, bw, bh } = panels[idx];
      svg.appendChild(el('rect', { x: bx, y: by, width: bw, height: bh, rx: 8, fill: '#ffffff', stroke: C.border, 'stroke-width': 1 }));

      txt(svg, bx + 16, by + 23, `${b.name}  (n = ${b.n})`, { display: true, size: 13.0, weight: 600, fill: C.ink });

      const gx0 = bx + 54, gx1 = bx + bw - 20;
      const gy0 = by + 40, gy1 = by + bh - 38;

      const xs = b.models.map(m => m.rb);
      const ys = b.models.map(m => m.score);
      const xMin = Math.floor((Math.min(...xs) - 4) / 5) * 5;
      const xMax = Math.ceil((Math.max(...xs) + 4) / 5) * 5;
      const yRange = Math.max(8, Math.max(...ys) - Math.min(...ys));
      const yMin = Math.max(0, Math.floor((Math.min(...ys) - yRange * 0.22) / 5) * 5);
      const yMax = Math.ceil((Math.max(...ys) + yRange * 0.22) / 5) * 5;

      const xOf = v => gx0 + ((v - xMin) / (xMax - xMin)) * (gx1 - gx0);
      const yOf = v => gy1 - ((v - yMin) / (yMax - yMin)) * (gy1 - gy0);

      // Grid
      const xStep = (xMax - xMin) > 28 ? 10 : 5;
      for (let v = xMin; v <= xMax + 0.1; v += xStep) {
        const px = xOf(v);
        svg.appendChild(el('line', { x1: px, y1: gy0, x2: px, y2: gy1, stroke: C.grid, 'stroke-width': 1 }));
        const isOrigin = v === xMin;
        txt(svg, isOrigin ? px + 3 : px, gy1 + 16, `${v}%`, { mono: true, size: 10.6, anchor: isOrigin ? 'start' : 'middle', fill: C.muted });
      }
      const yStep = (yMax - yMin) > 50 ? 20 : (yMax - yMin) > 20 ? 10 : 5;
      for (let v = yMin; v <= yMax + 0.1; v += yStep) {
        const py = yOf(v);
        svg.appendChild(el('line', { x1: gx0, y1: py, x2: gx1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
        txt(svg, gx0 - 7, py + 3.5, String(v), { mono: true, size: 10.6, anchor: 'end', fill: C.muted });
      }
      svg.appendChild(el('line', { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: '#d8d5cd', 'stroke-width': 1 }));
      svg.appendChild(el('line', { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: '#d8d5cd', 'stroke-width': 1 }));
      txt(svg, (gx0 + gx1) / 2, gy1 + 31, 'RSI-Rewardbench (%)', { size: 10.8, anchor: 'middle', fill: C.muted });
      txt(svg, bx + 15, (gy0 + gy1) / 2, b.metric, { size: 10.8, anchor: 'middle', fill: C.muted, transform: `rotate(-90, ${bx + 15}, ${(gy0 + gy1) / 2})` });

      // Regression line clamped inside plot box
      const lxA = Math.min(...xs) - 1.5, lxB = Math.max(...xs) + 1.5;
      const lyA = Math.max(yMin, Math.min(yMax, b.slope * lxA + b.intercept));
      const lyB = Math.max(yMin, Math.min(yMax, b.slope * lxB + b.intercept));
      svg.appendChild(el('line', {
        x1: xOf(lxA), y1: yOf(lyA), x2: xOf(lxB), y2: yOf(lyB),
        stroke: '#8f98a2', 'stroke-width': 1.4, 'stroke-dasharray': '5 3',
      }));

      // Stats box bottom-right inside plot
      const sbW = 88, sbH = 44, sbX = gx1 - sbW - 5, sbY = gy1 - sbH - 5;
      svg.appendChild(el('rect', { x: sbX, y: sbY, width: sbW, height: sbH, rx: 5, fill: C.closedBg, stroke: C.closedStroke, 'stroke-width': 0.9 }));
      txt(svg, sbX + sbW - 7, sbY + 13, `ρ = ${b.spearman.toFixed(3)}`, { mono: true, size: 10.5, weight: 600, anchor: 'end', fill: C.closedInk });
      txt(svg, sbX + sbW - 7, sbY + 26, `r = ${b.pearson.toFixed(3)}`, { mono: true, size: 10.5, weight: 600, anchor: 'end', fill: C.closedInk });
      txt(svg, sbX + sbW - 7, sbY + 39, `τ = ${b.kendall.toFixed(2)}`, { mono: true, size: 10.5, weight: 600, anchor: 'end', fill: C.closedInk });

      // Labels first, dots strictly on top so no dot is ever covered!
      const offs = SCATTER_OFFSETS[b.id] || {};
      b.models.forEach(m => {
        const px = xOf(m.rb), py = yOf(m.score);
        const [dx, dy, anc] = offs[m.id] || [7, -7, 'start'];
        const lx = Math.max(gx0 + 4, Math.min(gx1 - 4, px + dx));
        const ly = Math.max(gy0 + 10, Math.min(gy1 - 6, py - dy));
        haloText(svg, lx, ly, SHORT_LBL[m.id] || m.name, { size: 10.2, weight: 500, anchor: anc, fill: C.ink });
      });

      b.models.forEach((m, mi) => {
        const px = xOf(m.rb), py = yOf(m.score);
        const col = m.openness === 'open' ? C.open : C.closed;
        const g = svg.appendChild(el('g', { class: 'a-pop', style: `--i:${mi}` }));
        g.appendChild(el('title', {}, `${m.name}: RSI-Rewardbench ${m.rb.toFixed(1)}% vs ${b.name} ${m.score.toFixed(1)}`));
        g.appendChild(el('circle', { cx: px, cy: py, r: 5, fill: col, stroke: '#ffffff', 'stroke-width': 1.5 }));
      });
    });

    mount(containerId, svg);
  }

  // =========================================================================
  // 3. RUNTIME COMPARISON: RSI-Rewardbench VS. 4 EXTERNAL BENCHMARKS
  // =========================================================================
  function renderRuntimeComparison(containerId) {
    const ext = getExtData();
    if (!ext) return;
    const rbH = ext.rewardbench_runtime.median_hours; // 0.2983h (17.9m)
    const rbP3 = ext.rewardbench_runtime.pareto3_minutes; // 15.4m

    const items = [
      {
        name: 'RSI-Rewardbench',
        sub: `Median 17.9m (Pareto-3: ${rbP3.toFixed(1)}m) · 0 GPU-h`,
        hours: rbH,
        type: 'rb',
        ratio: '1× baseline',
        detail: 'Execution-free (CPU / API)',
      },
      {
        name: 'FrontierRSI (1 trial)',
        sub: 'Measured 2.71h/trial · 425 GPU-h',
        hours: 2.71,
        type: 'measured',
        ratio: `${(2.71 / rbH).toFixed(1)}×`,
        detail: '4,105 agent-h / 1,512 trials',
      },
      {
        name: 'FrontierCS 2',
        sub: 'Official 5.0h default limit × 48 tasks',
        hours: 5.0,
        type: 'budget',
        ratio: `${(5.0 / rbH).toFixed(1)}×`,
        detail: '240h max budget / model',
      },
      {
        name: 'Terminal-Bench Science 0.1',
        sub: 'Official 8.0h Harbor timeout × 70 tasks',
        hours: 8.0,
        type: 'budget',
        ratio: `${(8.0 / rbH).toFixed(1)}×`,
        detail: '28,800s agent timeout / task',
      },
      {
        name: 'PostTrainBench v1.2',
        sub: 'Measured 8.45h all-model (9.12h overlap) · 1× H100',
        hours: 8.45,
        type: 'measured',
        ratio: `${(8.45 / rbH).toFixed(1)}×`,
        detail: '~203–219 H100 GPU-h / pass',
      },
    ];

    const W = 920, top = 66, rowH = 54, H = top + items.length * rowH + 46;
    const svg = makeSvg(W, H, 'Per-task wall-clock runtime comparison between RSI-Rewardbench and four major AI4AI execution benchmarks');

    // Title & legend
    txt(svg, 20, 24, 'Per-task wall-clock time: RSI-Rewardbench vs. live AI4AI execution benchmarks', { display: true, size: 13.8, weight: 600, fill: C.ink });

    svg.appendChild(el('rect', { x: 20, y: 36, width: 14, height: 8, rx: 2, fill: C.closedTop }));
    txt(svg, 40, 44, 'RSI-Rewardbench (0 GPU-h)', { size: 11.8, fill: C.muted });
    svg.appendChild(el('rect', { x: 224, y: 36, width: 14, height: 8, rx: 2, fill: '#c8553d' }));
    txt(svg, 244, 44, 'Measured mean runtime', { size: 11.8, fill: C.muted });
    svg.appendChild(el('rect', { x: 396, y: 36, width: 14, height: 8, rx: 2, fill: '#f7e4de', stroke: '#c8553d', 'stroke-width': 1.2, 'stroke-dasharray': '3 2' }));
    txt(svg, 416, 44, 'Official per-task time limit', { size: 11.8, fill: C.muted });

    const x0 = 290, x1 = 758;
    const maxH = 10.0;
    const xOf = h => x0 + (h / maxH) * (x1 - x0);

    // Vertical grids
    for (const h of [0, 2, 4, 6, 8, 10]) {
      const px = xOf(h);
      svg.appendChild(el('line', { x1: px, y1: top - 6, x2: px, y2: top + items.length * rowH - 6, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, px, top + items.length * rowH + 14, `${h}h`, { mono: true, size: 11.8, anchor: 'middle', fill: C.muted });
    }
    svg.appendChild(el('line', { x1: x0, y1: top + items.length * rowH - 6, x2: x1, y2: top + items.length * rowH - 6, stroke: '#d8d5cd', 'stroke-width': 1.1 }));

    // Column header for speedup ratio
    txt(svg, W - 22, top - 14, 'TIME RATIO', { mono: true, size: 10.5, weight: 600, anchor: 'end', fill: C.muted, ls: '0.08em' });

    items.forEach((it, i) => {
      const y = top + i * rowH;
      const cy = y + 22;
      const isRb = it.type === 'rb';
      const g = svg.appendChild(el('g', { class: 'row-g' }));
      g.appendChild(el('rect', { x: 12, y: y - 2, width: W - 24, height: rowH - 2, rx: 6, fill: isRb ? '#f2fafb' : 'transparent' }));

      // Name + sublabel
      txt(g, x0 - 16, cy - 2, it.name, { size: 13.0, weight: 600, anchor: 'end', fill: isRb ? C.closedInk : C.ink });
      txt(g, x0 - 16, cy + 14, it.sub, { size: 10.8, anchor: 'end', fill: C.muted });

      // Bar
      const bw = Math.max(12, xOf(it.hours) - x0);
      if (it.type === 'budget') {
        g.appendChild(el('rect', {
          x: x0, y: cy - 9, width: bw, height: 18, rx: 3,
          fill: '#f7e4de', stroke: '#c8553d', 'stroke-width': 1.3, 'stroke-dasharray': '4 2.5',
          class: 'a-x', style: `--i:${i}`,
        }));
      } else {
        g.appendChild(el('rect', {
          x: x0, y: cy - 9, width: bw, height: 18, rx: 3,
          fill: isRb ? C.closedTop : '#c8553d',
          class: 'a-x', style: `--i:${i}`,
        }));
      }

      // Value right next to bar
      const valStr = isRb ? '0.30 h (17.9m)' : `${it.hours.toFixed(2).replace(/\.00$/, '.0')} h`;
      txt(g, x0 + bw + 9, cy + 4, valStr, {
        mono: true, size: 12.0, weight: 600,
        fill: isRb ? C.closedInk : '#a3432f',
      });

      // Right-hand speedup pill
      const pillW = 86, pillH = 22, pillX = W - 20 - pillW;
      g.appendChild(el('rect', {
        x: pillX, y: cy - pillH / 2, width: pillW, height: pillH, rx: 11,
        fill: isRb ? C.closedBg : '#fdf3e4',
        stroke: isRb ? C.closedStroke : '#eed1a7',
        'stroke-width': 0.9,
      }));
      txt(g, pillX + pillW / 2, cy + 4, it.ratio, {
        mono: true, size: 11.4, weight: 600, anchor: 'middle',
        fill: isRb ? C.closedInk : C.openInk,
      });
    });

    txt(svg, 20, H - 8, 'Ratios compare per-task time (measured mean or official limit) vs. RSI-Rewardbench\'s 17.9m median (15.4m Pareto-3 yields 10.5×–32.8×).', { size: 10.9, fill: C.muted });
    mount(containerId, svg);
  }

  window.ExtCharts = { renderPairedBars, renderScatterGrid, renderRuntimeComparison };
})();
