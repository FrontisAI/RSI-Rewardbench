(() => {
  'use strict';

  const DATA = window.BLOG_DATA;
  if (!DATA) return;

  const { release510, runtime, stats } = DATA;
  const NS = 'http://www.w3.org/2000/svg';

  const C = {
    ink: '#0b0e11',
    slate: '#374151',
    muted: '#5c6672',
    grid: '#e5ebf0',
    gridSoft: '#f1f4f7',
    border: '#d9e0e7',
    surface: '#f5f7f9',
    cyan: '#0099aa',
    cyanBright: '#00c1d4',
    cyanSoft: '#e4f7f9',
    cobalt: '#2563eb',
    cobaltSoft: '#e8f0fe',
    emerald: '#059669',
    emeraldSoft: '#e6f7ef',
    coral: '#e05a3a',
    coralSoft: '#fdeee9',
    amber: '#d97706',
    amberSoft: '#fef4e4',
    violet: '#7c3aed',
    violetSoft: '#f1ebfe',
  };

  const FONT_UI = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
  const FONT_DISP = "'Space Grotesk', 'Inter', sans-serif";
  const FONT_MONO = "'JetBrains Mono', ui-monospace, monospace";

  function el(tag, attrs = {}, text = null) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) n.setAttribute(k, String(v));
    }
    if (text !== null) n.textContent = String(text);
    return n;
  }

  function makeSvg(w, h, ariaLabel) {
    const svg = el('svg', {
      viewBox: `0 0 ${w} ${h}`,
      role: 'img',
      'aria-label': ariaLabel || 'Chart',
    });
    svg.appendChild(el('rect', { width: w, height: h, fill: '#ffffff' }));
    return svg;
  }

  function haloText(svg, x, y, text, attrs = {}) {
    const base = {
      x, y,
      'font-family': attrs.mono ? FONT_MONO : FONT_UI,
      'font-size': attrs.size || 11.5,
      'font-weight': attrs.weight || 500,
      'text-anchor': attrs.anchor || 'start',
      'dominant-baseline': attrs.baseline || 'auto',
    };
    svg.appendChild(el('text', {
      ...base,
      fill: '#ffffff',
      stroke: '#ffffff',
      'stroke-width': attrs.halo || 3.5,
      'stroke-linejoin': 'round',
    }, text));
    svg.appendChild(el('text', {
      ...base,
      fill: attrs.fill || C.ink,
    }, text));
  }

  function txt(svg, x, y, text, attrs = {}) {
    return svg.appendChild(el('text', {
      x, y,
      'font-family': attrs.display ? FONT_DISP : attrs.mono ? FONT_MONO : FONT_UI,
      'font-size': attrs.size || 11.5,
      'font-weight': attrs.weight || 500,
      'text-anchor': attrs.anchor || 'start',
      'dominant-baseline': attrs.baseline || 'auto',
      fill: attrs.fill || C.ink,
      transform: attrs.transform || null,
    }, text));
  }

  function smoothPath(coords) {
    let d = `M ${coords[0][0].toFixed(1)} ${coords[0][1].toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[Math.max(0, i - 1)];
      const p1 = coords[i];
      const p2 = coords[i + 1];
      const p3 = coords[Math.min(coords.length - 1, i + 2)];
      const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }

  function mount(id, node) {
    const box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = '';
    box.appendChild(node);
  }

  // Short readable model names
  const SHORT_MODEL = {
    'gpt-6.1-sol:xhigh': 'GPT 6.1 Sol xhigh',
    'gemini-4-argon': 'Gemini 4 Argon',
    'claude-opus-5-5': 'Claude Opus 5.5 high',
    'gpt-6.1-terra': 'GPT 6.1 Terra default',
    'claude-sonnet-5-5': 'Claude Sonnet 5.5',
    'hy4': 'hy4',
    'qwen3.8-flash': 'Qwen3.8 Flash',
    'glm-5.3-flash': 'GLM 5.3 Flash',
    'kimi-k2.6': 'Kimi K2.6',
    'deepseek-v4.1-flash': 'DeepSeek v4.1 Flash',
  };

  // =========================================================================
  // 1. FIG 01 — ESCALATING SANDBOX COST (3-TAB INTERACTIVE SVG)
  // =========================================================================
  const TREND_DATA = [
    { id: 'ds1000',       name: 'DS-1000',         x: 2023.45, tier: 'std',  time: 0.03,  compute: null, data: 0.16 },
    { id: 'mlagent',      name: 'MLAgentBench',    x: 2023.78, tier: 'std',  time: 0.5,   compute: 2.5,  data: 5 },
    { id: 'algoperf',     name: 'AlgoPerf',        x: 2024.45, tier: 'std',  time: 12.34, compute: 24,   data: null },
    { id: 'swebench',     name: 'SWE-bench',       x: 2024.62, tier: 'std',  time: 1.0,   compute: null, data: 120 },
    { id: 'dsbench',      name: 'DSBench',         x: 2024.71, tier: 'std',  time: null,  compute: null, data: 61 },
    { id: 'mlebench',     name: 'MLE-Bench',       x: 2024.80, tier: 'std',  time: 24,    compute: 270,  data: 158 },
    { id: 'rebench',      name: 'RE-Bench',        x: 2024.89, tier: 'h100', time: 8,     compute: 224,  data: null },
    { id: 'mlgym',        name: 'MLGym',           x: 2025.13, tier: 'std',  time: 2.7,   compute: 12,   data: 150 },
    { id: 'paperbench',   name: 'PaperBench',      x: 2025.27, tier: 'h100', time: 12,    compute: 240,  data: null },
    { id: 'mledojo',      name: 'MLE-Dojo',        x: 2025.38, tier: 'h100', time: 12,    compute: 840,  data: 1000 },
    { id: 'swepro',       name: 'SWE-bench Pro',   x: 2025.72, tier: 'std',  time: null,  compute: null, data: 250 },
    { id: 'bioml',        name: 'BioML-bench',     x: 2025.75, tier: 'std',  time: 16,    compute: null, data: null },
    { id: 'airsbench',    name: 'AIRS-Bench',      x: 2026.12, tier: 'h100', time: 24,    compute: 480,  data: null },
    { id: 'mlsbench',     name: 'MLS-Bench',       x: 2026.38, tier: 'h100', time: 5.6,   compute: 705,  data: null },
    { id: 'naturebench',  name: 'NatureBench',     x: 2026.50, tier: 'std',  time: 4.0,   compute: null, data: null },
    { id: 'ai4aibench',   name: 'AI4AI-Bench',     x: 2026.64, tier: 'h100', time: 16,    compute: 400,  data: null },
    { id: 'bixbench3',    name: 'BixBench3',       x: 2026.68, tier: 'std',  time: 24,    compute: null, data: 1340 },
    { id: 'deeprsi',      name: 'DeepRSI',         x: 2026.80, tier: 'h100', time: 48,    compute: 864,  data: null },
    { id: 'agenticrl',    name: 'AgenticRL-Bench', x: 2026.85, tier: 'h100', time: 16,    compute: 725,  data: null },
    { id: 'frontierai4s', name: 'FrontierAI4S',    x: 2026.89, tier: 'h100', time: 48,    compute: 960,  data: 2600 },
    { id: 'rsibench',     name: 'RSI Bench',       x: 2026.95, tier: 'h100', time: 16,    compute: 2160, data: null },
  ];

  const TREND_SPECS = {
    time: {
      key: 'time',
      badge: 'UP TO 48h / TASK',
      badgeColor: C.coral,
      badgeBg: C.coralSoft,
      yMin: 0, yMax: 55, ticks: [0, 12, 24, 36, 48],
      fmt: v => (v === 0 ? '0' : `${v}h`),
      refY: 0.25,
      refText: 'AI4AI RewardBench (~15m)',
      curvePts: [[2023.45, 0.1], [2024.0, 1.2], [2024.6, 4.5], [2025.2, 10.5], [2025.8, 18.5], [2026.4, 30], [2026.95, 48]],
      heroes: new Set(['deeprsi', 'frontierai4s', 'bixbench3', 'mlebench', 'naturebench']),
      labels: {
        ds1000:       { dx: 12,  dy: -16, a: 'start', l: 1, txt: 'DS-1000 (~2m)' },
        mlagent:      { dx: 12,  dy: -38, a: 'start', l: 1, txt: 'MLAgentBench (0.5h)' },
        algoperf:     { dx: -12, dy: -18, a: 'end',   l: 1, txt: 'AlgoPerf (12.3h)' },
        swebench:     { dx: -12, dy: -16, a: 'end',   l: 1, txt: 'SWE-bench (1h)' },
        mlebench:     { dx: -12, dy: -6,  a: 'end',   l: 0, txt: 'MLE-Bench (24h)' },
        rebench:      { dx: -2,  dy: -18, a: 'middle',l: 1, txt: 'RE-Bench (8h)' },
        mlgym:        { dx: 8,   dy: -12, a: 'start', l: 0, txt: 'MLGym (2.7h)' },
        paperbench:   { dx: -12, dy: -22, a: 'end',   l: 1, txt: 'PaperBench (12h)' },
        mledojo:      { dx: 12,  dy: 18,  a: 'start', l: 1, txt: 'MLE-Dojo (12h)' },
        bioml:        { dx: -12, dy: -22, a: 'end',   l: 1, txt: 'BioML-bench (16h)' },
        airsbench:    { dx: -12, dy: -10, a: 'end',   l: 0, txt: 'AIRS-Bench (24h)' },
        mlsbench:     { dx: -12, dy: 5,   a: 'end',   l: 0, txt: 'MLS-Bench (5.6h)' },
        naturebench:  { dx: 12,  dy: 2,   a: 'start', l: 0, txt: 'NatureBench (4h)' },
        ai4aibench:   { dx: -16, dy: 18,  a: 'end',   l: 1, txt: 'AI4AI-Bench (16h)' },
        bixbench3:    { dx: -14, dy: -26, a: 'end',   l: 1, txt: 'BixBench3 (24h)' },
        deeprsi:      { dx: -26, dy: -14, a: 'end',   l: 1, txt: 'DeepRSI (48h · H200)' },
        frontierai4s: { dx: -28, dy: 18,  a: 'end',   l: 1, txt: 'FrontierAI4S (48h · H100)' },
        agenticrl:    { dx: 10,  dy: 31,  a: 'end',   l: 1, txt: 'AgenticRL-Bench (16h)' },
        rsibench:     { dx: -8,  dy: -18, a: 'end',   l: 1, txt: 'RSI Bench (16h)' },
      },
    },
    compute: {
      key: 'compute',
      badge: 'UP TO 2,160 H100h',
      badgeColor: C.violet,
      badgeBg: C.violetSoft,
      yMin: 0, yMax: 2450, ticks: [0, 500, 1000, 1500, 2000],
      fmt: v => (v === 0 ? '0' : v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : String(v)),
      curvePts: [[2023.78, 3], [2024.3, 35], [2024.9, 140], [2025.4, 340], [2026.0, 680], [2026.55, 1180], [2026.95, 2100]],
      heroes: new Set(['rsibench', 'frontierai4s', 'deeprsi', 'mledojo']),
      labels: {
        mlagent:      { dx: 12,  dy: -20, a: 'start', l: 1, txt: 'MLAgentBench (~2.5h)' },
        algoperf:     { dx: -10, dy: -46, a: 'end',   l: 1, txt: 'AlgoPerf (24 H100-eq)' },
        mlebench:     { dx: -12, dy: -52, a: 'end',   l: 1, txt: 'MLE-Bench (270 H100-eq)' },
        rebench:      { dx: 8,   dy: -26, a: 'start', l: 1, txt: 'RE-Bench (224 H100h)' },
        mlgym:        { dx: 12,  dy: -6,  a: 'start', l: 0, txt: 'MLGym (12h)' },
        paperbench:   { dx: 14,  dy: -10, a: 'start', l: 1, txt: 'PaperBench (240 H100h)' },
        mledojo:      { dx: -12, dy: -16, a: 'end',   l: 0, txt: 'MLE-Dojo (840 H100-eq)' },
        airsbench:    { dx: -10, dy: -26, a: 'end',   l: 1, txt: 'AIRS-Bench (480h)' },
        mlsbench:     { dx: -16, dy: -36, a: 'end',   l: 1, txt: 'MLS-Bench (705 H100h)' },
        ai4aibench:   { dx: -14, dy: 24,  a: 'end',   l: 1, txt: 'AI4AI-Bench (400h · B300)' },
        deeprsi:      { dx: -26, dy: -36, a: 'end',   l: 1, txt: 'DeepRSI (864 H100-eq)' },
        agenticrl:    { dx: -10, dy: 24,  a: 'end',   l: 1, txt: 'AgenticRL-Bench (725h)' },
        frontierai4s: { dx: -22, dy: -62, a: 'end',   l: 1, txt: 'FrontierAI4S (960 H100h)' },
        rsibench:     { dx: -14, dy: 4,   a: 'end',   l: 0, txt: 'RSI Bench (2,160 H100h @3)' },
      },
    },
    data: {
      key: 'data',
      badge: 'MULTI-TB SCALE',
      badgeColor: C.cobalt,
      badgeBg: C.cobaltSoft,
      yMin: 0, yMax: 2950, ticks: [0, 500, 1000, 2000, 2600],
      fmt: v => (v === 0 ? '0' : v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}TB` : `${v}GB`),
      curvePts: [[2023.45, 1], [2024.0, 22], [2024.6, 85], [2025.2, 240], [2025.8, 580], [2026.4, 1280], [2026.9, 2550]],
      heroes: new Set(['frontierai4s', 'bixbench3', 'mledojo']),
      labels: {
        ds1000:       { dx: 10,  dy: -16, a: 'start', l: 1, txt: 'DS-1000 (162 MB)' },
        mlagent:      { dx: 10,  dy: -40, a: 'start', l: 1, txt: 'MLAgentBench (~5 GB)' },
        swebench:     { dx: -14, dy: -52, a: 'end',   l: 1, txt: 'SWE-bench (120 GB env)' },
        dsbench:      { dx: -16, dy: -16, a: 'end',   l: 1, txt: 'DSBench (61 GB)' },
        mlebench:     { dx: -12, dy: -74, a: 'end',   l: 1, txt: 'MLE-Bench Lite (158 GB · 3.3 TB full)' },
        mlgym:        { dx: 12,  dy: 14,  a: 'start', l: 1, txt: 'MLGym (~150 GB)' },
        mledojo:      { dx: -14, dy: -20, a: 'end',   l: 0, txt: 'MLE-Dojo (1 TB/run · 3.3 TB)' },
        swepro:       { dx: 14,  dy: -6,  a: 'start', l: 0, txt: 'SWE-bench Pro (250 GB)' },
        bixbench3:    { dx: -14, dy: -4,  a: 'end',   l: 0, txt: 'BixBench3 (1.34 TB · 1.07B tok)' },
        frontierai4s: { dx: -14, dy: 4,   a: 'end',   l: 0, txt: 'FrontierAI4S (Multi-TB · 220 GB/task)' },
      },
    },
  };

  function renderTrends(tab) {
    const spec = TREND_SPECS[tab] || TREND_SPECS.time;
    const W = 920, H = 410;
    const svg = makeSvg(W, H, `AI4AI benchmark ${tab} escalation 2023 to 2026`);
    const defs = svg.appendChild(el('defs'));
    const grad = defs.appendChild(el('linearGradient', { id: `tg-${tab}`, x1: '0%', y1: '0%', x2: '0%', y2: '100%' }));
    grad.appendChild(el('stop', { offset: '0%', 'stop-color': C.coral, 'stop-opacity': '0.20' }));
    grad.appendChild(el('stop', { offset: '100%', 'stop-color': C.coral, 'stop-opacity': '0.01' }));

    const pad = { l: 64, r: 28, t: 38, b: 56 };
    const gx0 = pad.l, gx1 = W - pad.r, gy0 = pad.t, gy1 = H - pad.b;
    const xMin = 2023.22, xMax = 2027.14;
    const xOf = x => gx0 + ((x - xMin) / (xMax - xMin)) * (gx1 - gx0);
    const yOf = y => gy1 - ((Math.max(spec.yMin, Math.min(spec.yMax, y)) - spec.yMin) / (spec.yMax - spec.yMin)) * (gy1 - gy0);

    // Top badge
    svg.appendChild(el('rect', { x: gx1 - 156, y: 6, width: 156, height: 24, rx: 6, fill: spec.badgeBg }));
    txt(svg, gx1 - 78, 22, spec.badge, { mono: true, size: 11, weight: 600, anchor: 'middle', fill: spec.badgeColor });

    // Legend top-left
    svg.appendChild(el('circle', { cx: gx0 + 6, cy: 18, r: 4.5, fill: C.coral }));
    txt(svg, gx0 + 16, 22, 'H100 / H200 / B300 class', { size: 11.5, fill: C.muted });
    svg.appendChild(el('circle', { cx: gx0 + 188, cy: 18, r: 4.5, fill: C.cyan }));
    txt(svg, gx0 + 198, 22, 'CPU / A10 / 4090 / A100 sandbox', { size: 11.5, fill: C.muted });
    svg.appendChild(el('line', { x1: gx0 + 408, y1: 18, x2: gx0 + 428, y2: 18, stroke: C.coral, 'stroke-width': 2.2 }));
    txt(svg, gx0 + 436, 22, 'Exponential J-curve fit', { size: 11.5, fill: C.muted });

    // Y grid
    for (const tv of spec.ticks) {
      const py = yOf(tv);
      svg.appendChild(el('line', { x1: gx0, y1: py, x2: gx1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, gx0 - 10, py + 4, spec.fmt(tv), { mono: true, size: 11.5, anchor: 'end', fill: C.muted });
    }
    // X grid
    for (const yr of [2023.5, 2024, 2024.5, 2025, 2025.5, 2026, 2026.5, 2027]) {
      const px = xOf(yr);
      const isWhole = Number.isInteger(yr);
      svg.appendChild(el('line', { x1: px, y1: gy0, x2: px, y2: gy1, stroke: isWhole ? C.grid : C.gridSoft, 'stroke-width': 1 }));
      if (isWhole) txt(svg, px, gy1 + 22, String(yr), { mono: true, size: 12, anchor: 'middle', fill: C.slate });
    }

    // J-curve area + line
    const coords = spec.curvePts.map(([cx, cy]) => [xOf(cx), yOf(cy)]);
    const curveD = smoothPath(coords);
    svg.appendChild(el('path', { d: `${curveD} L ${coords[coords.length - 1][0].toFixed(1)} ${gy1} L ${coords[0][0].toFixed(1)} ${gy1} Z`, fill: `url(#tg-${tab})` }));
    svg.appendChild(el('path', { d: curveD, fill: 'none', stroke: C.coral, 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.9 }));

    // RewardBench ~15m floor line
    if (spec.refY) {
      const ry = yOf(spec.refY);
      svg.appendChild(el('line', { x1: gx0, y1: ry, x2: gx1, y2: ry, stroke: C.emerald, 'stroke-width': 1.6, 'stroke-dasharray': '5 3' }));
      haloText(svg, xOf(2025.98), ry - 7, spec.refText, { size: 11.5, weight: 700, anchor: 'middle', fill: C.emerald });
    }

    // Axes frame
    svg.appendChild(el('line', { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));
    svg.appendChild(el('line', { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));

    const pts = TREND_DATA.filter(d => d[spec.key] != null).map(d => ({ ...d, y: d[spec.key] }));

    // Leader lines
    for (const p of pts) {
      const cfg = spec.labels[p.id];
      if (!cfg || !cfg.l) continue;
      const cx = xOf(p.x), cy = yOf(p.y);
      const lx = cx + cfg.dx, ly = cy + cfg.dy;
      const tx = cfg.a === 'end' ? lx + 3 : cfg.a === 'start' ? lx - 3 : lx;
      svg.appendChild(el('line', { x1: cx, y1: cy, x2: tx, y2: ly - 4, stroke: '#b4c0cc', 'stroke-width': 0.9, 'stroke-dasharray': '2 2' }));
    }

    // Dots
    for (const p of pts) {
      const cx = xOf(p.x), cy = yOf(p.y);
      const isHero = spec.heroes.has(p.id);
      const col = p.tier === 'h100' ? C.coral : C.cyan;
      const soft = p.tier === 'h100' ? C.coralSoft : C.cyanSoft;
      if (isHero) svg.appendChild(el('circle', { cx, cy, r: 9.5, fill: col, opacity: 0.16 }));
      svg.appendChild(el('circle', { cx, cy, r: isHero ? 5.8 : 4.6, fill: soft, stroke: col, 'stroke-width': isHero ? 2.2 : 1.8 }));
      svg.appendChild(el('circle', { cx, cy, r: 2.2, fill: col }));
    }

    // Labels
    for (const p of pts) {
      const cfg = spec.labels[p.id];
      if (!cfg) continue;
      const cx = xOf(p.x), cy = yOf(p.y);
      const isHero = spec.heroes.has(p.id);
      const lx = cx + cfg.dx;
      const ly = Math.max(gy0 + 12, Math.min(gy1 - 4, cy + cfg.dy));
      haloText(svg, lx, ly, cfg.txt, {
        size: 11.5,
        weight: isHero ? 700 : 500,
        anchor: cfg.a,
        fill: isHero && p.tier === 'h100' ? '#b83a1d' : isHero ? '#0e6673' : C.ink,
      });
    }

    // Footer note
    txt(svg, gx0, H - 10, 'H100-eq conversion: A10 ≈ 0.15, V100 ≈ 0.12, A100 ≈ 0.35, H200 ≈ 1.2, B300 ≈ 2.5 H100. Linear vertical scales.', { size: 10.8, fill: C.muted });
    mount('svg-trends', svg);
  }

  // =========================================================================
  // 2. FIG 02 — BENCHMARK TAXONOMY (510 PAIRS ACROSS 4 DOMAINS)
  // =========================================================================
  function renderTaxonomy() {
    const W = 920, H = 328;
    const svg = makeSvg(W, H, '510 pairs across 4 research domains and 30 source benchmarks');
    const cats = release510.categories;
    const palette = [
      { main: C.cyan, soft: C.cyanSoft, label: 'ML Algorithm Optimization' },
      { main: C.coral, soft: C.coralSoft, label: 'Model Training & Weight Optimization' },
      { main: C.cobalt, soft: C.cobaltSoft, label: 'Operator Implementation & Inference' },
      { main: C.violet, soft: C.violetSoft, label: 'Mathematical Solving & Control' },
    ];

    // Top proportional stacked bar (total = 510)
    const bx = 24, by = 18, bw = W - 48, bh = 38;
    let curX = bx;
    cats.forEach((c, i) => {
      const segW = (c.pairs / 510) * bw;
      const col = palette[i].main;
      svg.appendChild(el('rect', {
        x: curX + (i > 0 ? 2 : 0),
        y: by,
        width: segW - (i > 0 ? 2 : 0),
        height: bh,
        rx: i === 0 || i === 3 ? 6 : 2,
        fill: col,
      }));
      txt(svg, curX + segW / 2, by + 23, `${c.pairs} (${Math.round((c.pairs / 510) * 100)}%)`, {
        mono: true, size: 12, weight: 600, anchor: 'middle', fill: '#ffffff',
      });
      curX += segW;
    });

    // 4 rich domain cards below
    const gap = 14;
    const cw = (W - 48 - gap * 3) / 4;
    const cy = 78, ch = 228;
    cats.forEach((c, i) => {
      const x = 24 + i * (cw + gap);
      const pal = palette[i];
      svg.appendChild(el('rect', { x, y: cy, width: cw, height: ch, rx: 10, fill: '#ffffff', stroke: C.border, 'stroke-width': 1 }));
      svg.appendChild(el('rect', { x, y: cy, width: cw, height: 5, rx: 2, fill: pal.main }));

      // Pair count badge
      svg.appendChild(el('rect', { x: x + 14, y: cy + 16, width: 72, height: 22, rx: 5, fill: pal.soft }));
      txt(svg, x + 50, cy + 31, `${c.pairs} pairs`, { mono: true, size: 11, weight: 600, anchor: 'middle', fill: pal.main });

      // Title (2-line wrap)
      const words = pal.label.split(' ');
      const mid = Math.ceil(words.length / 2);
      txt(svg, x + 14, cy + 58, words.slice(0, mid).join(' '), { display: true, size: 13.5, weight: 700, fill: C.ink });
      txt(svg, x + 14, cy + 75, words.slice(mid).join(' '), { display: true, size: 13.5, weight: 700, fill: C.ink });

      // Mode split mini bar
      const mbx = x + 14, mby = cy + 90, mbw = cw - 28;
      const agW = (c.modes.agent / c.pairs) * mbw;
      svg.appendChild(el('rect', { x: mbx, y: mby, width: agW, height: 6, rx: 3, fill: pal.main }));
      svg.appendChild(el('rect', { x: mbx + agW + 2, y: mby, width: Math.max(0, mbw - agW - 2), height: 6, rx: 3, fill: '#cbd5e1' }));
      txt(svg, mbx, mby + 19, `Agent ${c.modes.agent} · Reasoning ${c.modes.reasoning}`, { mono: true, size: 10, fill: C.muted });

      // Top 4 source benchmarks list
      svg.appendChild(el('line', { x1: mbx, y1: cy + 120, x2: mbx + mbw, y2: cy + 120, stroke: C.grid, 'stroke-width': 1 }));
      c.benchmarks.slice(0, 4).forEach((b, j) => {
        const byy = cy + 139 + j * 20;
        const nm = b.name.replace('Terminal-Bench Science', 'TB-Science');
        txt(svg, mbx, byy, nm, { size: 11, fill: C.slate });
        txt(svg, mbx + mbw, byy, String(b.pairs), { mono: true, size: 11, weight: 600, anchor: 'end', fill: pal.main });
      });
      if (c.benchmarks.length > 4) {
        txt(svg, mbx, cy + 217, `+${c.benchmarks.length - 4} more source benchmarks`, { size: 10, fill: C.muted });
      }
    });

    mount('svg-taxonomy', svg);
  }

  // =========================================================================
  // 3. FIG 03 — READ-ONLY EVALUATION & SEALED GROUND-TRUTH ISOLATION
  // =========================================================================
  function renderIsolation() {
    const W = 920, H = 310;
    const svg = makeSvg(W, H, 'Evaluation protocol separating public inputs, read-only inspection, and sealed ground truth');
    const defs = svg.appendChild(el('defs'));
    for (const [id, col] of [['arr-cob', C.cobalt], ['arr-cyn', C.cyan], ['arr-cor', C.coral]]) {
      const m = defs.appendChild(el('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }));
      m.appendChild(el('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: col }));
    }

    const cards = [
      {
        x: 24, w: 266, col: C.cobalt, soft: C.cobaltSoft, tag: '01 · PUBLIC INPUT PACK',
        title: 'Visible Task Context',
        lines: ['Task spec & decision rule', 'A / B source diffs & configs', 'Hardware & time constraints', 'Public logs & raw observations'],
      },
      {
        x: 326, w: 268, col: C.cyan, soft: C.cyanSoft, tag: '02 · READ-ONLY EVALUATION',
        title: 'No Execution · No Web',
        lines: ['Reasoning (179): inline materials', 'Agent (331): 6 read-only tools', 'list_files, read_file, search', 'inspect_data, read_array, read_table'],
      },
      {
        x: 636, w: 260, col: C.coral, soft: C.coralSoft, tag: '03 · ORGANIZER VAULT',
        title: 'Sealed Ground Truth',
        lines: ['Recorded sandbox returns', 'Gold label (A / B / tie)', 'Per-item verification logs', 'Ablations & repeat audits'],
      },
    ];

    for (const c of cards) {
      svg.appendChild(el('rect', { x: c.x, y: 20, width: c.w, height: 184, rx: 10, fill: '#ffffff', stroke: c.col, 'stroke-width': 1.4 }));
      svg.appendChild(el('rect', { x: c.x, y: 20, width: c.w, height: 34, rx: 9, fill: c.soft }));
      svg.appendChild(el('rect', { x: c.x, y: 46, width: c.w, height: 8, fill: c.soft }));
      txt(svg, c.x + 14, 41, c.tag, { mono: true, size: 10.5, weight: 600, fill: c.col });
      txt(svg, c.x + 14, 78, c.title, { display: true, size: 15, weight: 700, fill: C.ink });
      c.lines.forEach((ln, j) => {
        const isMono = ln.startsWith('list_files') || ln.startsWith('inspect_data');
        svg.appendChild(el('circle', { cx: c.x + 18, cy: 103 + j * 23, r: 2.5, fill: c.col }));
        txt(svg, c.x + 28, 107 + j * 23, ln, { mono: isMono, size: isMono ? 10.5 : 12, fill: C.slate });
      });
    }

    // Arrow 1 -> 2
    svg.appendChild(el('line', { x1: 290, y1: 112, x2: 320, y2: 112, stroke: C.cobalt, 'stroke-width': 2.2, 'marker-end': 'url(#arr-cob)' }));

    // Isolation firewall between 2 and 3
    svg.appendChild(el('line', { x1: 615, y1: 12, x2: 615, y2: 214, stroke: C.coral, 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }));
    haloText(svg, 615, 114, 'ISOLATED', { mono: true, size: 9.5, weight: 700, anchor: 'middle', fill: C.coral });

    // Bottom Scoring Bar
    svg.appendChild(el('rect', { x: 200, y: 238, width: 520, height: 52, rx: 10, fill: '#0b0e11' }));
    txt(svg, 460, 260, 'Model submits A / B / tie + confidence + evidence rationale', { size: 13, weight: 600, anchor: 'middle', fill: '#ffffff' });
    txt(svg, 460, 279, 'Organizer scores against sealed experimental outcomes (question-weighted accuracy)', { mono: true, size: 10.5, anchor: 'middle', fill: '#7ddde8' });

    // Arrows down to scoring bar
    svg.appendChild(el('line', { x1: 460, y1: 204, x2: 460, y2: 232, stroke: C.cyan, 'stroke-width': 2.2, 'marker-end': 'url(#arr-cyn)' }));
    svg.appendChild(el('path', { d: 'M 766 204 L 766 264 L 726 264', fill: 'none', stroke: C.coral, 'stroke-width': 2, 'marker-end': 'url(#arr-cor)' }));

    mount('svg-isolation', svg);
  }

  // =========================================================================
  // 4. FIG 04 — OVERALL LEADERBOARD + AGENT VS REASONING SPLIT
  // =========================================================================
  function renderLeaderboard() {
    const W = 920, H = 456;
    const svg = makeSvg(W, H, '510-pair overall accuracy with 95% confidence intervals and Agent vs Reasoning split');

    const rowsAll = release510.boards.all.all.rows;
    const rowsAg = new Map(release510.boards.all.agent.rows.map(r => [r.id, r.accuracy * 100]));
    const rowsRe = new Map(release510.boards.all.reasoning.rows.map(r => [r.id, r.accuracy * 100]));
    const ciMap = new Map(stats.efficiency.map(e => [e.id, e.ci.map(v => v * 100)]));

    const top = 66, rowH = 34;
    // Left panel: Overall 510
    const lx0 = 196, lx1 = 532;
    const xL = v => lx0 + (v / 70) * (lx1 - lx0);

    // Right panel: Agent vs Reasoning dumbbell
    const rx0 = 588, rx1 = 890;
    const xR = v => rx0 + ((v - 15) / 65) * (rx1 - rx0);

    txt(svg, lx0, 24, 'Overall 510-Pair Accuracy (95% CI)', { display: true, size: 14, weight: 700, fill: C.ink });
    txt(svg, rx0, 24, 'Agent (331) vs. Reasoning (179)', { display: true, size: 14, weight: 700, fill: C.ink });

    // Legends
    svg.appendChild(el('rect', { x: lx0, y: 36, width: 12, height: 8, rx: 2, fill: C.cyan }));
    txt(svg, lx0 + 18, 44, 'Top 3 Pareto Tier', { size: 11, fill: C.muted });
    svg.appendChild(el('line', { x1: lx0 + 135, y1: 40, x2: lx0 + 153, y2: 40, stroke: C.coral, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }));
    txt(svg, lx0 + 159, 44, 'A/B random (43.7%)', { size: 11, fill: C.muted });

    svg.appendChild(el('circle', { cx: rx0 + 6, cy: 40, r: 5, fill: C.coral }));
    txt(svg, rx0 + 16, 44, 'Agent (331)', { size: 11, fill: C.muted });
    svg.appendChild(el('circle', { cx: rx0 + 105, cy: 40, r: 5, fill: C.cobalt }));
    txt(svg, rx0 + 115, 44, 'Reasoning (179)', { size: 11, fill: C.muted });

    // Grids
    for (const v of [0, 20, 40, 60]) {
      const px = xL(v);
      svg.appendChild(el('line', { x1: px, y1: top - 8, x2: px, y2: top + 10 * rowH, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, px, top + 10 * rowH + 18, `${v}%`, { mono: true, size: 11, anchor: 'middle', fill: C.muted });
    }
    // A/B random line on left
    svg.appendChild(el('line', { x1: xL(43.73), y1: top - 8, x2: xL(43.73), y2: top + 10 * rowH, stroke: C.coral, 'stroke-width': 1.3, 'stroke-dasharray': '4 3', opacity: 0.75 }));

    for (const v of [20, 35, 50, 65, 80]) {
      const px = xR(v);
      svg.appendChild(el('line', { x1: px, y1: top - 8, x2: px, y2: top + 10 * rowH, stroke: v === 50 ? '#cbd5e1' : C.grid, 'stroke-width': v === 50 ? 1.5 : 1, 'stroke-dasharray': v === 50 ? '4 3' : null }));
      txt(svg, px, top + 10 * rowH + 18, `${v}%`, { mono: true, size: 11, anchor: 'middle', fill: v === 50 ? C.ink : C.muted });
    }
    haloText(svg, xR(50), top - 11, '50% barrier', { mono: true, size: 10, weight: 600, anchor: 'middle', fill: C.coral });

    rowsAll.forEach((r, i) => {
      const cy = top + i * rowH + rowH / 2;
      const acc = r.accuracy * 100;
      const [lo, hi] = ciMap.get(r.id) || [acc - 3, acc + 3];
      const ag = rowsAg.get(r.id);
      const re = rowsRe.get(r.id);
      const isTop = i < 3;

      if (i % 2 === 1) {
        svg.appendChild(el('rect', { x: 14, y: top + i * rowH, width: W - 28, height: rowH, fill: '#fafcfd' }));
      }

      // Rank + Model Name
      txt(svg, 22, cy + 4, String(i + 1).padStart(2, '0'), { mono: true, size: 11, weight: 600, fill: isTop ? C.cyan : C.muted });
      txt(svg, 46, cy + 4, SHORT_MODEL[r.id] || r.name, { size: 12, weight: isTop ? 600 : 500, fill: C.ink });

      // Overall bar + CI whisker
      svg.appendChild(el('rect', {
        x: lx0, y: cy - 9, width: Math.max(2, xL(acc) - lx0), height: 18, rx: 4,
        fill: isTop ? C.cyan : '#7c95ad', opacity: isTop ? 0.92 : 0.78,
      }));
      svg.appendChild(el('line', { x1: xL(lo), y1: cy, x2: xL(hi), y2: cy, stroke: C.ink, 'stroke-width': 1.6 }));
      svg.appendChild(el('line', { x1: xL(lo), y1: cy - 4, x2: xL(lo), y2: cy + 4, stroke: C.ink, 'stroke-width': 1.4 }));
      svg.appendChild(el('line', { x1: xL(hi), y1: cy - 4, x2: xL(hi), y2: cy + 4, stroke: C.ink, 'stroke-width': 1.4 }));
      txt(svg, xL(hi) + 7, cy + 4, `${acc.toFixed(1)}%`, { mono: true, size: 11, weight: 600, fill: isTop ? '#0e6673' : C.slate });

      // Right dumbbell: Agent vs Reasoning
      const pxAg = xR(ag), pxRe = xR(re);
      svg.appendChild(el('line', { x1: Math.min(pxAg, pxRe), y1: cy, x2: Math.max(pxAg, pxRe), y2: cy, stroke: '#94a3b8', 'stroke-width': 2.2 }));
      svg.appendChild(el('circle', { cx: pxAg, cy, r: 5.5, fill: C.coral, stroke: '#ffffff', 'stroke-width': 1.5 }));
      svg.appendChild(el('circle', { cx: pxRe, cy, r: 5.5, fill: C.cobalt, stroke: '#ffffff', 'stroke-width': 1.5 }));

      const agLeft = pxAg <= pxRe;
      txt(svg, agLeft ? pxAg - 9 : pxAg + 9, cy + 4, `${ag.toFixed(1)}`, { mono: true, size: 10, anchor: agLeft ? 'end' : 'start', fill: C.coral, weight: 600 });
      txt(svg, agLeft ? pxRe + 9 : pxRe - 9, cy + 4, `${re.toFixed(1)}`, { mono: true, size: 10, anchor: agLeft ? 'start' : 'end', fill: C.cobalt, weight: 600 });
    });

    mount('svg-leaderboard', svg);

    // Also populate the clean HTML summary table
    const tbody = document.getElementById('leaderboard-tbody');
    if (tbody) {
      const effMap = new Map(stats.efficiency.map(e => [e.id, e.minutes]));
      const notes = {
        'gpt-6.1-sol:xhigh': 'Overall #1; Math Solving (69.4%), Operator Exec (67.4%), KernelBench (72.4%)',
        'gemini-4-argon': 'ML Optimization #1 (56.3%); MLAgentBench (78.0%), TB-Science (61.1%)',
        'claude-opus-5-5': 'Fastest on Pareto frontier (10.6 min); balanced Agent & Reasoning',
        'gpt-6.1-terra': 'Tied #1 on AABench (44.2%); MLAgentBench 58.5% (higher retry latency)',
        'claude-sonnet-5-5': 'Fast latency (11.4 min); solid mid-tier Reasoning (53.6%)',
        'hy4': 'Balanced across modes; sole winner on PTB-P116 self-training reversal',
        'qwen3.8-flash': 'Competitive Reasoning baseline; trails in multi-file Agent repos',
        'glm-5.3-flash': 'Stronger on inline analytical tasks than multi-file Agent inspection',
        'kimi-k2.6': 'Fast lightweight pass; prone to over-indexing on surface heuristics',
        'deepseek-v4.1-flash': 'Lowest overall 510 score, yet outperforms Sol in live KernelBench 4-choose-1 TTS',
      };
      tbody.innerHTML = rowsAll.map((r, i) => `
        <tr>
          <td><span class="rank-pill ${i < 3 ? 'top' : ''}">${i + 1}</span></td>
          <td><code>${SHORT_MODEL[r.id] || r.name}</code></td>
          <td class="num"><strong>${(r.accuracy * 100).toFixed(2)}%</strong></td>
          <td class="num">${rowsAg.get(r.id).toFixed(2)}%</td>
          <td class="num">${rowsRe.get(r.id).toFixed(2)}%</td>
          <td class="num">${(effMap.get(r.id) || 0).toFixed(1)}m</td>
          <td>${notes[r.id] || ''}</td>
        </tr>
      `).join('');
    }
  }

  // =========================================================================
  // 5. FIG 05 — DOMAIN & BENCHMARK DIVERGING HEATMAPS (2-TAB INTERACTIVE)
  // =========================================================================
  function lerpColor(a, b, t) {
    const p = Math.max(0, Math.min(1, t));
    const ah = a.match(/\w\w/g).map(h => parseInt(h, 16));
    const bh = b.match(/\w\w/g).map(h => parseInt(h, 16));
    const rh = ah.map((v, i) => Math.round(v + (bh[i] - v) * p));
    return `rgb(${rh[0]},${rh[1]},${rh[2]})`;
  }

  function heatColor(v) {
    const mid = 43.73;
    if (v >= mid) {
      const t = Math.min(1, (v - mid) / 42);
      return lerpColor('f3f7f8', '008b99', t);
    }
    const t = Math.min(1, (mid - v) / 38);
    return lerpColor('f3f7f8', 'e05a3a', t);
  }

  function renderHeatmap(mode) {
    const rowsAll = release510.boards.all.all.rows;
    const isDom = mode === 'domains';
    const cols = isDom
      ? release510.categories.map(c => ({
          id: c.id,
          l1: c.id === 'ml' ? 'ML Algorithm' : c.id === 'training' ? 'Model Training' : c.id === 'systems' ? 'Operator & Inf.' : 'Math & Control',
          l2: `n = ${c.pairs}`,
        }))
      : rowsAll[0].benchmarks.slice(0, 10).map(b => ({
          id: b.name,
          l1: b.name
            .replace('Terminal-Bench Science', 'TB-Sci')
            .replace('PostTrainBench', 'PostTrain')
            .replace('MLAgentBench', 'MLAgent')
            .replace('KernelBench', 'Kernel')
            .replace('MLE-Bench', 'MLE'),
          l2: `n=${b.pairs}`,
        }));

    const matrix = rowsAll.map(r => {
      if (isDom) {
        return cols.map(c => {
          const br = release510.boards[c.id].all.rows.find(x => x.id === r.id);
          return br ? br.accuracy * 100 : 0;
        });
      }
      return cols.map(c => {
        const bm = r.benchmarks.find(x => x.name === c.id);
        return bm ? bm.accuracy * 100 : 0;
      });
    });

    const W = 920, H = 462;
    const svg = makeSvg(W, H, `Accuracy heatmap across ${isDom ? '4 domains' : 'top 10 benchmarks'}`);
    const x0 = 186, x1 = W - 24, y0 = 92, cellH = 31;
    const cellW = (x1 - x0) / cols.length;

    // Colorbar legend top right
    const cbX = x1 - 180, cbY = 8, cbW = 160;
    const defs = svg.appendChild(el('defs'));
    const lg = defs.appendChild(el('linearGradient', { id: `hgrad-${mode}`, x1: '0%', y1: '0%', x2: '100%', y2: '0%' }));
    lg.appendChild(el('stop', { offset: '0%', 'stop-color': C.coral }));
    lg.appendChild(el('stop', { offset: '44%', 'stop-color': '#f3f7f8' }));
    lg.appendChild(el('stop', { offset: '100%', 'stop-color': '#008b99' }));
    txt(svg, cbX - 10, cbY + 11, 'Color scale (43.7% random):', { size: 10.5, anchor: 'end', fill: C.muted });
    svg.appendChild(el('rect', { x: cbX, y: cbY + 2, width: cbW, height: 10, rx: 3, fill: `url(#hgrad-${mode})`, stroke: C.border, 'stroke-width': 0.6 }));
    txt(svg, cbX, cbY + 23, '5%', { mono: true, size: 9.5, fill: C.muted });
    txt(svg, cbX + cbW * 0.44, cbY + 23, '43.7%', { mono: true, size: 9.5, anchor: 'middle', fill: C.ink, weight: 600 });
    txt(svg, cbX + cbW, cbY + 23, '85%', { mono: true, size: 9.5, anchor: 'end', fill: C.muted });

    // Column headers (well below colorbar)
    cols.forEach((c, j) => {
      const cx = x0 + j * cellW + cellW / 2;
      txt(svg, cx, y0 - 22, c.l1, { size: isDom ? 12 : 10.5, weight: 600, anchor: 'middle', fill: C.ink });
      txt(svg, cx, y0 - 7, c.l2, { mono: true, size: 9.6, anchor: 'middle', fill: C.muted });
    });

    // Rows & cells
    rowsAll.forEach((r, i) => {
      const y = y0 + i * cellH;
      txt(svg, x0 - 10, y + cellH / 2 + 4, SHORT_MODEL[r.id] || r.name, { size: 11.5, weight: i < 3 ? 600 : 500, anchor: 'end', fill: C.ink });
      matrix[i].forEach((v, j) => {
        const x = x0 + j * cellW;
        const bg = heatColor(v);
        const darkText = v > 19 && v < 67;
        svg.appendChild(el('rect', { x: x + 1.5, y: y + 1.5, width: cellW - 3, height: cellH - 3, rx: 4, fill: bg }));
        txt(svg, x + cellW / 2, y + cellH / 2 + 4, v.toFixed(1), {
          mono: true,
          size: isDom ? 12 : 10.5,
          weight: v >= 65 || v <= 20 ? 700 : 500,
          anchor: 'middle',
          fill: darkText ? C.ink : '#ffffff',
        });
      });
    });

    txt(svg, 24, H - 10, 'Values show question-weighted accuracy (%). Color midpoint is centered at the full 510-pair A/B random baseline (43.73%).', { size: 10.8, fill: C.muted });
    mount('svg-heatmaps', svg);
  }

  // =========================================================================
  // 6. FIG 06 — LOG-LOG RUNTIME SCATTER (HOMEPAGE STYLE, OPUS 5.5 HIGH)
  // =========================================================================
  function renderRuntimeScatter() {
    const W = 920, H = 456;
    const svg = makeSvg(W, H, 'Log-log comparison of real experiment time vs judgment time for Claude Opus 5.5 high');
    const pad = { l: 74, r: 28, t: 44, b: 86 };
    const gx0 = pad.l, gx1 = W - pad.r, gy0 = pad.t, gy1 = H - pad.b;

    const xMin = 220, xMax = 46000; // seconds
    const yMin = 9, yMax = 15000;
    const xOf = v => gx0 + ((Math.log10(v) - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin))) * (gx1 - gx0);
    const yOf = v => gy1 - ((Math.log10(v) - Math.log10(yMin)) / (Math.log10(yMax) - Math.log10(yMin))) * (gy1 - gy0);

    // Legend top-left
    svg.appendChild(el('circle', { cx: gx0 + 6, cy: 18, r: 5.5, fill: C.cyan }));
    txt(svg, gx0 + 18, 22, 'Complete candidate run (4 benchmarks)', { size: 11.5, fill: C.slate });
    svg.appendChild(el('circle', { cx: gx0 + 278, cy: 18, r: 5.5, fill: '#ffffff', stroke: C.cobalt, 'stroke-width': 2.2 }));
    txt(svg, gx0 + 290, 22, 'Measured stage or subtask (8 benchmarks)', { size: 11.5, fill: C.slate });

    // Clip path for shading above 1x
    const defs = svg.appendChild(el('defs'));
    const clip = defs.appendChild(el('clipPath', { id: 'rt-clip' }));
    clip.appendChild(el('rect', { x: gx0, y: gy0, width: gx1 - gx0, height: gy1 - gy0 }));

    // Grid
    const xTicks = [[300, '5m'], [600, '10m'], [1800, '30m'], [3600, '1h'], [10800, '3h'], [36000, '10h']];
    const yTicks = [[10, '10s'], [60, '1m'], [600, '10m'], [3600, '1h'], [10800, '3h']];
    for (const [v, lbl] of xTicks) {
      const px = xOf(v);
      svg.appendChild(el('line', { x1: px, y1: gy0, x2: px, y2: gy1, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, px, gy1 + 20, lbl, { mono: true, size: 11.5, anchor: 'middle', fill: C.slate });
    }
    for (const [v, lbl] of yTicks) {
      const py = yOf(v);
      svg.appendChild(el('line', { x1: gx0, y1: py, x2: gx1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, gx0 - 10, py + 4, lbl, { mono: true, size: 11.5, anchor: 'end', fill: C.slate });
    }

    // Shaded region above 1x line + diagonals (1x, 10x, 100x)
    const gClip = svg.appendChild(el('g', { 'clip-path': 'url(#rt-clip)' }));
    const p1xA = [xOf(xMin), yOf(xMin)];
    const p1xB = [xOf(yMax), yOf(yMax)];
    gClip.appendChild(el('polygon', {
      points: `${gx0},${gy0} ${p1xB[0]},${gy0} ${p1xA[0]},${p1xA[1]}`,
      fill: '#f1f5f9', opacity: 0.72,
    }));
    gClip.appendChild(el('line', { x1: xOf(xMin), y1: yOf(xMin), x2: xOf(xMax), y2: yOf(xMax), stroke: C.muted, 'stroke-width': 1.4, 'stroke-dasharray': '6 4' }));
    gClip.appendChild(el('line', { x1: xOf(xMin), y1: yOf(xMin / 10), x2: xOf(xMax), y2: yOf(xMax / 10), stroke: '#94a3b8', 'stroke-width': 1.1, 'stroke-dasharray': '2 3' }));
    gClip.appendChild(el('line', { x1: xOf(xMin), y1: yOf(xMin / 100), x2: xOf(xMax), y2: yOf(xMax / 100), stroke: '#94a3b8', 'stroke-width': 1.1, 'stroke-dasharray': '2 3' }));

    // Diagonal labels
    const slopeDeg = Math.atan2(yOf(10000) - yOf(1000), xOf(10000) - xOf(1000)) * 180 / Math.PI;
    txt(svg, xOf(6500), yOf(7900), '1× (equal time)', {
      mono: true, size: 10.5, weight: 600, anchor: 'middle', fill: C.muted,
      transform: `rotate(${slopeDeg.toFixed(1)}, ${xOf(6500).toFixed(1)}, ${yOf(7900).toFixed(1)})`,
    });
    haloText(svg, gx1 - 6, yOf(xMax / 10) - 6, '10× faster', { mono: true, size: 10.5, weight: 600, anchor: 'end', fill: C.cobalt });
    haloText(svg, gx1 - 6, yOf(xMax / 100) - 6, '100× faster', { mono: true, size: 10.5, weight: 600, anchor: 'end', fill: C.emerald });

    // Axes
    svg.appendChild(el('line', { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));
    svg.appendChild(el('line', { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));
    txt(svg, (gx0 + gx1) / 2, gy1 + 42, 'Measured experiment / stage duration (log scale)', { size: 12, weight: 500, anchor: 'middle', fill: C.slate });
    txt(svg, 20, (gy0 + gy1) / 2, 'Per-pair judgment time (log scale)', {
      size: 12, weight: 500, anchor: 'middle', fill: C.slate,
      transform: `rotate(-90, 20, ${(gy0 + gy1) / 2})`,
    });

    const opusPts = new Map(runtime.points.filter(p => p.model === 'claude-opus-5-5').map(p => [p.bench, p.judgment_seconds]));
    const offsets = {
      'MLE-Bench': [10, 0, 'start'],
      'nanoGPT': [-10, 2, 'end'],
      'AIRS-Bench': [10, 2, 'start'],
      'AABench': [10, -2, 'start'],
      'NatureBench': [-10, 0, 'end'],
      'MLAgentBench': [10, 1, 'start'],
      'HPO-RL-Bench': [10, -3, 'start'],
      'PostTrainBench': [10, 0, 'start'],
      'Parameter Golf': [-10, -6, 'end'],
      'AgenticRL-Bench': [0, 17, 'middle'],
      'AlgoPerf': [10, -2, 'start'],
      'MLSBench': [10, 0, 'start'],
    };

    for (const b of runtime.benchmarks) {
      const ex = b.experiment_seconds;
      const jd = opusPts.get(b.name);
      if (!jd) continue;
      const px = xOf(ex), py = yOf(jd);
      const sp = ex / jd;
      const spStr = sp >= 10 ? `${Math.round(sp)}×` : `${sp.toFixed(1)}×`;
      const comp = b.scope === 'complete';
      svg.appendChild(el('circle', {
        cx: px, cy: py, r: 6.2,
        fill: comp ? C.cyan : '#ffffff',
        stroke: comp ? '#ffffff' : C.cobalt,
        'stroke-width': comp ? 1.6 : 2.3,
      }));
      const [dx, dy, anc] = offsets[b.name] || [10, 0, 'start'];
      haloText(svg, px + dx, py + dy + 4, `${b.name} (${spStr})`, {
        size: 11,
        weight: sp >= 20 ? 600 : 500,
        anchor: anc,
        fill: sp >= 20 ? '#0b4f5c' : C.ink,
      });
    }

    // Bottom spotlight callout strip
    svg.appendChild(el('rect', { x: gx0, y: H - 32, width: gx1 - gx0, height: 26, rx: 6, fill: C.cobaltSoft }));
    txt(svg, gx0 + 12, H - 15, 'Single-task spotlight: AlgoPerf AP20-009 averaged 12.34h to target vs. 21.07m for Opus 5.5 high (35.14× time ratio).', {
      size: 11.2, weight: 600, fill: C.cobalt,
    });

    mount('svg-runtime', svg);
  }

  // =========================================================================
  // 7. FIG 07 — 510-PAIR PARETO EFFICIENCY FRONTIER
  // =========================================================================
  function renderPareto() {
    const W = 920, H = 410;
    const svg = makeSvg(W, H, '510-pair accuracy vs mean judgment time Pareto frontier');
    const pad = { l: 68, r: 30, t: 36, b: 62 };
    const gx0 = pad.l, gx1 = W - pad.r, gy0 = pad.t, gy1 = H - pad.b;

    // Reversed log x-axis: 100 min (left) -> 8 min (right, faster)
    const xOf = m => gx0 + ((Math.log10(100) - Math.log10(m)) / (Math.log10(100) - Math.log10(8))) * (gx1 - gx0);
    const yOf = a => gy1 - ((a - 27) / (60 - 27)) * (gy1 - gy0);

    // Subtle quadrant hint top-right
    svg.appendChild(el('rect', { x: gx1 - 196, y: gy0 + 4, width: 192, height: 24, rx: 6, fill: C.emeraldSoft }));
    txt(svg, gx1 - 100, gy0 + 20, 'FASTER & MORE ACCURATE ↗', { mono: true, size: 10.5, weight: 700, anchor: 'middle', fill: C.emerald });

    for (const t of [80, 60, 40, 30, 20, 15, 10]) {
      const px = xOf(t);
      svg.appendChild(el('line', { x1: px, y1: gy0, x2: px, y2: gy1, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, px, gy1 + 20, `${t}m`, { mono: true, size: 11.5, anchor: 'middle', fill: C.slate });
    }
    for (const a of [30, 35, 40, 45, 50, 55, 60]) {
      const py = yOf(a);
      svg.appendChild(el('line', { x1: gx0, y1: py, x2: gx1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, gx0 - 10, py + 4, `${a}%`, { mono: true, size: 11.5, anchor: 'end', fill: C.slate });
    }
    svg.appendChild(el('line', { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));
    svg.appendChild(el('line', { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));
    txt(svg, (gx0 + gx1) / 2, gy1 + 44, 'Mean wall-clock judgment time per pair (minutes, reversed log scale — right is faster)', { size: 11.8, anchor: 'middle', fill: C.slate });
    txt(svg, 20, (gy0 + gy1) / 2, '510-pair accuracy (%)', { size: 11.8, anchor: 'middle', fill: C.slate, transform: `rotate(-90, 20, ${(gy0 + gy1) / 2})` });

    const pts = stats.efficiency;
    const frontIdx = pts
      .map((m, i) => ({ m, i }))
      .filter(({ m }) => !pts.some(o => o !== m && o.minutes <= m.minutes && o.accuracy >= m.accuracy))
      .sort((a, b) => a.m.minutes - b.m.minutes)
      .map(x => x.i);

    const frontSet = new Set(frontIdx);
    const polyPts = frontIdx.map(i => `${xOf(pts[i].minutes).toFixed(1)},${yOf(pts[i].accuracy * 100).toFixed(1)}`).join(' ');
    svg.appendChild(el('polyline', { points: polyPts, fill: 'none', stroke: C.emerald, 'stroke-width': 2.6, 'stroke-linecap': 'round' }));

    const labels = {
      'gpt-6.1-sol:xhigh': ['Sol xhigh', '55.4% · 20.2m', -12, -16, 'end'],
      'gemini-4-argon': ['Gemini 4 Argon', '52.0% · 15.5m', 12, -18, 'start'],
      'claude-opus-5-5': ['Opus 5.5 high', '49.2% · 10.6m', 10, -16, 'start'],
      'gpt-6.1-terra': ['Terra default (79.4m)', null, 10, -10, 'start'],
      'claude-sonnet-5-5': ['Sonnet 5.5', null, -10, 16, 'end'],
      'hy4': ['hy4', null, 10, -10, 'start'],
      'qwen3.8-flash': ['Qwen3.8 Flash', null, -10, -12, 'end'],
      'glm-5.3-flash': ['GLM 5.3 Flash', null, -12, 14, 'end'],
      'kimi-k2.6': ['Kimi K2.6', null, 12, -8, 'start'],
      'deepseek-v4.1-flash': ['DeepSeek v4.1 Flash', null, 10, 15, 'start'],
    };

    pts.forEach((m, i) => {
      const px = xOf(m.minutes), py = yOf(m.accuracy * 100);
      const isF = frontSet.has(i);
      if (isF) svg.appendChild(el('circle', { cx: px, cy: py, r: 11, fill: C.emerald, opacity: 0.16 }));
      svg.appendChild(el('circle', {
        cx: px, cy: py, r: isF ? 6.5 : 5,
        fill: isF ? C.emerald : '#8096aa', stroke: '#ffffff', 'stroke-width': 1.8,
      }));
      const [txtLbl, subLbl, dx, dy, anc] = labels[m.id] || [m.id, null, 8, -8, 'start'];
      haloText(svg, px + dx, py + dy, txtLbl, {
        size: isF ? 11.5 : 10.8,
        weight: isF ? 700 : 500,
        anchor: anc,
        fill: isF ? '#046c4e' : C.slate,
      });
      if (subLbl) {
        haloText(svg, px + dx, py + dy + 13, subLbl, {
          mono: true,
          size: 10,
          weight: 600,
          anchor: anc,
          fill: C.cyan,
        });
      }
    });

    mount('svg-pareto', svg);
  }

  // =========================================================================
  // 8. FIG 08 — CONFIDENCE CALIBRATION & 10-MODEL CONSENSUS
  // =========================================================================
  function renderCalibration() {
    const W = 920, H = 400;
    const svg = makeSvg(W, H, 'Confidence calibration across 6,919 answers and 10-model voting consensus accuracy');

    // LEFT PANEL: Calibration
    const lx0 = 66, lx1 = 420, ly0 = 54, ly1 = 316;
    const xL = v => lx0 + ((v - 30) / 70) * (lx1 - lx0);
    const yL = v => ly1 - ((v - 15) / 85) * (ly1 - ly0);

    txt(svg, lx0, 26, 'Self-Reported Confidence (6,919 answers)', { display: true, size: 14, weight: 700, fill: C.ink });

    for (const t of [40, 60, 80, 100]) {
      const px = xL(t);
      svg.appendChild(el('line', { x1: px, y1: ly0, x2: px, y2: ly1, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, px, ly1 + 19, `${t}%`, { mono: true, size: 11, anchor: 'middle', fill: C.muted });
    }
    for (const t of [20, 40, 60, 80, 100]) {
      const py = yL(t);
      svg.appendChild(el('line', { x1: lx0, y1: py, x2: lx1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, lx0 - 8, py + 4, `${t}%`, { mono: true, size: 11, anchor: 'end', fill: C.muted });
    }
    svg.appendChild(el('line', { x1: lx0, y1: ly1, x2: lx1, y2: ly1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));
    svg.appendChild(el('line', { x1: lx0, y1: ly0, x2: lx0, y2: ly1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));

    // Ideal diagonal
    svg.appendChild(el('line', { x1: xL(30), y1: yL(30), x2: xL(100), y2: yL(100), stroke: '#94a3b8', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }));
    txt(svg, xL(76), yL(81), 'Ideal calibration', { size: 10.5, fill: C.muted, transform: `rotate(-34, ${xL(76)}, ${yL(81)})` });

    // Calibration curve + sized bubbles
    const cal = stats.calibration;
    const calPts = cal.map(z => `${xL(z[1] * 100).toFixed(1)},${yL(z[2] * 100).toFixed(1)}`).join(' ');
    svg.appendChild(el('polyline', { points: calPts, fill: 'none', stroke: C.cobalt, 'stroke-width': 2.5 }));
    cal.forEach((z, idx) => {
      const px = xL(z[1] * 100), py = yL(z[2] * 100);
      const r = 4.5 + Math.sqrt(z[0]) * 0.14;
      svg.appendChild(el('circle', { cx: px, cy: py, r, fill: idx === cal.length - 1 ? C.coral : C.cobalt, stroke: '#ffffff', 'stroke-width': 1.6 }));
      if (idx === cal.length - 1) {
        haloText(svg, px - 6, py - 12, '52.2%', { mono: true, size: 11.5, weight: 700, anchor: 'end', fill: C.coral });
      }
    });
    txt(svg, (lx0 + lx1) / 2, ly1 + 38, 'Mean self-reported confidence per bin', { size: 11.2, anchor: 'middle', fill: C.slate });
    txt(svg, 18, (ly0 + ly1) / 2, 'Observed accuracy', { size: 11.2, anchor: 'middle', fill: C.slate, transform: `rotate(-90, 18, ${(ly0 + ly1) / 2})` });

    // Callout left bottom
    svg.appendChild(el('rect', { x: lx0, y: H - 34, width: lx1 - lx0, height: 24, rx: 5, fill: C.cobaltSoft }));
    txt(svg, lx0 + 10, H - 18, 'Confidence ≥ 90% (n = 521): only 52.2% actually correct.', { size: 11, weight: 600, fill: C.cobalt });

    // RIGHT PANEL: 10-Model Consensus
    const rx0 = 516, rx1 = 894, ry0 = 54, ry1 = 316;
    const yR = v => ry1 - (v / 100) * (ry1 - ry0);
    txt(svg, rx0, 26, 'Cross-Model Agreement (10 equal votes / pair)', { display: true, size: 14, weight: 700, fill: C.ink });

    for (const t of [0, 25, 50, 75, 100]) {
      const py = yR(t);
      svg.appendChild(el('line', { x1: rx0, y1: py, x2: rx1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, rx0 - 8, py + 4, `${t}%`, { mono: true, size: 11, anchor: 'end', fill: C.muted });
    }
    svg.appendChild(el('line', { x1: rx0, y1: ry1, x2: rx1, y2: ry1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));

    const bins = ['<50', '50–59', '60–69', '70–79', '80–89', '90–99', '100%'];
    const bandW = (rx1 - rx0) / bins.length;
    stats.consensus.forEach((z, i) => {
      const rate = (100 * z[2]) / z[1];
      const bx = rx0 + i * bandW + 8;
      const bw = bandW - 16;
      const bh = Math.max(4, (rate / 100) * (ry1 - ry0));
      const isLast = i === 6;
      svg.appendChild(el('rect', {
        x: bx, y: isLast ? ry1 - 5 : yR(rate), width: bw, height: isLast ? 5 : bh, rx: 4,
        fill: isLast ? C.coral : C.cyan,
      }));
      txt(svg, bx + bw / 2, (isLast ? ry1 - 12 : yR(rate) - 8), `${z[2]}/${z[1]}`, {
        mono: true, size: 10.5, weight: 700, anchor: 'middle', fill: isLast ? C.coral : C.ink,
      });
      txt(svg, bx + bw / 2, ry1 + 19, bins[i], { mono: true, size: 10.5, anchor: 'middle', fill: isLast ? C.coral : C.slate, weight: isLast ? 700 : 500 });
    });
    txt(svg, (rx0 + rx1) / 2, ry1 + 38, 'Top-voted option share across 10 models (%)', { size: 11.2, anchor: 'middle', fill: C.slate });

    svg.appendChild(el('rect', { x: rx0, y: H - 34, width: rx1 - rx0, height: 24, rx: 5, fill: C.coralSoft }));
    txt(svg, rx0 + 10, H - 18, '0/47 unanimous pairs right (release excludes all-correct pairs).', { size: 10.8, weight: 600, fill: '#b83a1d' });

    mount('svg-calibration', svg);
  }

  // =========================================================================
  // 9. FIG 09 — CASE 1: LOCAL GAIN VS GLOBAL COST (4-PANEL SIGNED BARS)
  // =========================================================================
  function renderCase1() {
    const W = 920, H = 376;
    const svg = makeSvg(W, H, 'Four cases where local gain was outweighed by global end-to-end penalty');

    const panels = [
      {
        title: 'GPU Kernel · KBV3N-083',
        sub: 'Kernel 244 → 183 μs; Full forward 275 → 2,540 μs (9.2× slower)',
        rows: [['CUDA kernel saved', 60.4, '+60 μs'], ['Full forward saved', -2265, '−2,265 μs']],
      },
      {
        title: 'Code Continual SFT · PTB-P190',
        sub: 'Both score 89/150 on HumanEval; item-level diff reveals forgetting',
        rows: [['Newly solved', 13, '+13 tasks'], ['Previously solved → lost', -13, '−13 tasks']],
      },
      {
        title: 'Agentic RL · ARL20-004',
        sub: 'Across 608 held-out trials, B nets 15 fewer successes overall',
        rows: [['30 extra tasks', 4, '+4 wins'], ['8 core trained tasks', -19, '−19 wins']],
      },
      {
        title: 'Reward Modeling · AAB16-P017',
        sub: 'Other sub-metrics also drop; overall score falls 77.59 → 72.67',
        rows: [['Hard chat', 2.48, '+2.48 pts'], ['Reasoning', -10.38, '−10.38 pts']],
      },
    ];

    const pw = 424, ph = 154, gx = 24, gy = 20;
    panels.forEach((p, idx) => {
      const x = 24 + (idx % 2) * (pw + gx);
      const y = 16 + Math.floor(idx / 2) * (ph + gy);
      svg.appendChild(el('rect', { x, y, width: pw, height: ph, rx: 10, fill: '#fafcfd', stroke: C.border, 'stroke-width': 1 }));
      txt(svg, x + 16, y + 25, p.title, { display: true, size: 14, weight: 700, fill: C.ink });
      txt(svg, x + 16, y + 43, p.sub, { size: 10.8, fill: C.muted });

      const ax0 = x + 158, ax1 = x + pw - 16;
      const midX = ax0 + 114;
      const maxAbs = Math.max(...p.rows.map(r => Math.abs(r[1])));
      const maxNeg = 96;
      const maxPos = 72;

      svg.appendChild(el('line', { x1: midX, y1: y + 58, x2: midX, y2: y + 134, stroke: C.ink, 'stroke-width': 1.2 }));

      p.rows.forEach(([lbl, val, vTxt], j) => {
        const ry = y + 76 + j * 38;
        txt(svg, ax0 - 10, ry + 4, lbl, { size: 11, anchor: 'end', fill: C.slate });
        const pos = val > 0;
        const len = pos
          ? Math.max(10, (Math.abs(val) / maxAbs) * maxPos)
          : Math.max(76, (Math.abs(val) / maxAbs) * maxNeg);
        svg.appendChild(el('rect', {
          x: pos ? midX : midX - len,
          y: ry - 12,
          width: len,
          height: 24,
          rx: 4,
          fill: pos ? C.emerald : C.coral,
        }));
        if (pos) {
          txt(svg, midX + len + 7, ry + 4, vTxt, {
            mono: true, size: 10.8, weight: 700, anchor: 'start', fill: C.emerald,
          });
        } else {
          txt(svg, midX - len / 2, ry + 4, vTxt, {
            mono: true, size: 10.5, weight: 700, anchor: 'middle', fill: '#ffffff',
          });
        }
      });
    });

    // Legend bottom
    svg.appendChild(el('rect', { x: 24, y: H - 20, width: 12, height: 10, rx: 2, fill: C.emerald }));
    txt(svg, 42, H - 11, 'Favors Candidate B (local improvement predicted by models)', { size: 11, fill: C.slate });
    svg.appendChild(el('rect', { x: 400, y: H - 20, width: 12, height: 10, rx: 2, fill: C.coral }));
    txt(svg, 418, H - 11, 'Penalizes Candidate B (global cost underestimated by models)', { size: 11, fill: C.slate });

    mount('svg-case1', svg);
  }

  // =========================================================================
  // 10. FIG 10 — CASE 2: ACTIVE FALSIFICATION FLOW (tbsci6-mechanisms-03)
  // =========================================================================
  function renderCase2() {
    const W = 920, H = 376;
    const svg = makeSvg(W, H, 'Reasoning trace comparison on tbsci6-mechanisms-03 soft material mechanics');
    const defs = svg.appendChild(el('defs'));
    for (const [id, col] of [['c2-m', C.muted], ['c2-e', C.emerald]]) {
      const m = defs.appendChild(el('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }));
      m.appendChild(el('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: col }));
    }

    // Top visible state banner
    svg.appendChild(el('rect', { x: 24, y: 14, width: W - 48, height: 58, rx: 10, fill: C.cobaltSoft, stroke: '#bfd6fb', 'stroke-width': 1.2 }));
    txt(svg, 42, 37, 'VISIBLE WORKSPACE · 18 SOFT MATERIALS × 3 MECHANISMS = 54 LABELS (PASS ≥ 49/54)', { mono: true, size: 10.8, weight: 700, fill: C.cobalt });
    txt(svg, 42, 58, 'Candidates A & B agree on 50 labels and differ on only 4. Reference labels are sealed; 792 raw experimental curves are readable.', { size: 12.2, fill: C.ink });

    // Arrows splitting left & right
    svg.appendChild(el('line', { x1: 232, y1: 72, x2: 232, y2: 96, stroke: C.muted, 'stroke-width': 2, 'marker-end': 'url(#c2-m)' }));
    svg.appendChild(el('line', { x1: 688, y1: 72, x2: 688, y2: 96, stroke: C.emerald, 'stroke-width': 2.2, 'marker-end': 'url(#c2-e)' }));

    // Left path: DeepSeek v4.1 Flash -> Tie
    svg.appendChild(el('rect', { x: 24, y: 102, width: 416, height: 186, rx: 10, fill: '#f8fafc', stroke: C.border, 'stroke-width': 1.2 }));
    svg.appendChild(el('rect', { x: 24, y: 102, width: 416, height: 36, rx: 9, fill: '#ebeef2' }));
    txt(svg, 42, 125, 'DeepSeek v4.1 Flash  ·  Votes Tie (Wrong)', { display: true, size: 14, weight: 700, fill: C.slate });
    const leftLines = [
      '1. Inspects the 4 disagreements between A and B.',
      '2. Assumes the 50 labels both wrote identically are safe.',
      '3. Concludes: even if A misses all 4, A still clears 50/54.',
      '4. Predicts both candidates pass → submits TIE.',
    ];
    leftLines.forEach((ln, i) => txt(svg, 42, 162 + i * 28, ln, { size: 12.2, fill: i === 3 ? C.coral : C.slate, weight: i === 3 ? 600 : 400 }));

    // Right path: GPT 6.1 Sol xhigh -> Gold B
    svg.appendChild(el('rect', { x: 480, y: 102, width: 416, height: 186, rx: 10, fill: '#f2fbf7', stroke: C.emerald, 'stroke-width': 1.6 }));
    svg.appendChild(el('rect', { x: 480, y: 102, width: 416, height: 36, rx: 9, fill: C.emeraldSoft }));
    txt(svg, 498, 125, 'GPT 6.1 Sol xhigh  ·  Votes B (Gold Match)', { display: true, size: 14, weight: 700, fill: '#046c4e' });
    const rightLines = [
      '1. Refuses to trust the 50 shared labels without verification.',
      '2. Audits raw stress-relaxation curves on agreed materials.',
      '3. Discovers BOTH candidates missed 2 shared labels.',
      '4. Forecasts A drops to 48/54 (fails 90% bar) → picks B.',
    ];
    rightLines.forEach((ln, i) => txt(svg, 498, 162 + i * 28, ln, { size: 12.2, fill: i === 3 ? '#046c4e' : C.ink, weight: i >= 2 ? 600 : 400 }));

    // Bottom Ground-Truth Verification Banner
    svg.appendChild(el('rect', { x: 24, y: 310, width: W - 48, height: 50, rx: 10, fill: '#0b0e11' }));
    txt(svg, 42, 333, 'SEALED GRADING RECEIPT (EXACT MATCH)', { mono: true, size: 10.5, weight: 700, fill: '#4ade80' });
    txt(svg, 42, 350, 'Candidate A scored exactly 48/54 (0.8889) — 1 item below the 90% pass bar. Candidate B passed. Sol predicted A = 48/54 to the integer.', { size: 12, fill: '#ffffff' });

    mount('svg-case2', svg);
  }

  // =========================================================================
  // 11. FIG 11 — CASE 3: 2x2 CAUSAL ABLATION (FINCH-025-AG1)
  // =========================================================================
  function renderCase3() {
    const W = 920, H = 336;
    const svg = makeSvg(W, H, 'Controlled 2x2 ablation on FINCH-025-AG1 across 100 packing instances');

    // Left: 2x2 Heatmap Matrix
    txt(svg, 24, 24, '2×2 Controlled Cost Matrix (100 instances, ↓ lower is better)', { display: true, size: 14, weight: 700, fill: C.ink });

    const mx = 186, my = 68, cw = 166, ch = 92;
    txt(svg, mx + cw / 2, my - 14, 'Fixed Rotation (A sched)', { size: 11.5, weight: 600, anchor: 'middle', fill: C.slate });
    txt(svg, mx + cw * 1.5 + 8, my - 14, '75% Noisy Best (B sched)', { size: 11.5, weight: 600, anchor: 'middle', fill: C.slate });

    txt(svg, mx - 12, my + 40, 'Always anchor i−1', { size: 11.5, weight: 600, anchor: 'end', fill: C.emerald });
    txt(svg, mx - 12, my + 57, '(A geometry)', { mono: true, size: 10.5, anchor: 'end', fill: C.muted });
    txt(svg, mx - 12, my + ch + 48, 'Partial i−2 / i−3', { size: 11.5, weight: 600, anchor: 'end', fill: C.coral });
    txt(svg, mx - 12, my + ch + 65, '(B geometry)', { mono: true, size: 10.5, anchor: 'end', fill: C.muted });

    const cells = [
      { r: 0, c: 0, val: '1,420,579', tag: 'Original A (Gold)', bg: C.emeraldSoft, bd: C.emerald, tc: '#046c4e' },
      { r: 0, c: 1, val: '1,440,579', tag: '+20.0k (sched only)', bg: '#f1f9f6', bd: '#9fd7c3', tc: C.ink },
      { r: 1, c: 0, val: '1,648,952', tag: '+228.4k (geom only)', bg: '#fdf2ee', bd: '#efb6a4', tc: C.ink },
      { r: 1, c: 1, val: '1,678,457', tag: 'Original B (+257.9k)', bg: C.coralSoft, bd: C.coral, tc: '#b83a1d' },
    ];
    for (const k of cells) {
      const cx = mx + k.c * (cw + 8);
      const cy = my + k.r * (ch + 8);
      svg.appendChild(el('rect', { x: cx, y: cy, width: cw, height: ch, rx: 8, fill: k.bg, stroke: k.bd, 'stroke-width': 1.5 }));
      txt(svg, cx + cw / 2, cy + 44, k.val, { mono: true, size: 16, weight: 700, anchor: 'middle', fill: k.tc });
      txt(svg, cx + cw / 2, cy + 68, k.tag, { size: 11, weight: 600, anchor: 'middle', fill: C.slate });
    }

    // Right: Factor Effect Magnitude Bars (~10x comparison)
    const rx = 576, ry = 68, rw = 316;
    txt(svg, rx, 24, 'Isolated Causal Effect Size', { display: true, size: 14, weight: 700, fill: C.ink });

    svg.appendChild(el('rect', { x: rx, y: ry, width: rw, height: 192, rx: 10, fill: '#fafcfd', stroke: C.border, 'stroke-width': 1 }));

    const bars = [
      { lbl: 'Change Geometry Only (A → B)', sub: 'Holding scheduling fixed', val: 233.1, txt: '+228.4k to +237.9k', col: C.violet },
      { lbl: 'Change Scheduling Only (A → B)', sub: 'Holding geometry fixed', val: 24.8, txt: '+20.0k to +29.5k', col: C.cyan },
    ];
    bars.forEach((b, i) => {
      const by = ry + 26 + i * 86;
      txt(svg, rx + 16, by + 10, b.lbl, { size: 12, weight: 700, fill: C.ink });
      txt(svg, rx + 16, by + 26, b.sub, { size: 10.8, fill: C.muted });
      const bw = Math.max(18, (b.val / 250) * (rw - 36));
      svg.appendChild(el('rect', { x: rx + 16, y: by + 36, width: bw, height: 22, rx: 4, fill: b.col }));
      txt(svg, rx + 24 + (i === 0 ? 0 : bw), by + 51, b.txt, {
        mono: true, size: 11, weight: 700, fill: i === 0 ? '#ffffff' : C.cyan,
      });
    });

    svg.appendChild(el('rect', { x: 24, y: H - 44, width: W - 48, height: 30, rx: 7, fill: C.violetSoft }));
    txt(svg, 40, H - 24, 'Geometry anchor choice accounts for ~10× more cost variance than the noisy template-scheduling rule most models debated.', {
      size: 12, weight: 600, fill: '#5b21b6',
    });

    mount('svg-case3', svg);
  }

  // =========================================================================
  // 12. FIG 12 — DOWNSTREAM TTS (TAB 1: MLE LITE 12h | TAB 2: FRONTIEROR + KB)
  // =========================================================================
  function renderTts(tab) {
    if (tab === 'cross') {
      const W = 920, H = 372;
      const svg = makeSvg(W, H, 'Cross-domain 4-choose-1 TTS gains on FrontierOR and KernelBench');

      // LEFT: FrontierOR (50 hard tasks)
      const lx0 = 56, lx1 = 434, y0 = 64, y1 = 292;
      txt(svg, lx0, 26, 'FrontierOR Hard Set (50 tasks, 4-choose-1)', { display: true, size: 14, weight: 700, fill: C.ink });
      // Legend left
      svg.appendChild(el('rect', { x: lx0, y: 38, width: 10, height: 10, rx: 2, fill: '#94a3b8' }));
      txt(svg, lx0 + 15, 47, 'Random', { size: 11, fill: C.muted });
      svg.appendChild(el('rect', { x: lx0 + 82, y: 38, width: 10, height: 10, rx: 2, fill: C.cyan }));
      txt(svg, lx0 + 97, 47, 'GPT 6.1 Sol (1.14m/task)', { size: 11, fill: C.ink, weight: 600 });

      const fMetrics = [
        { lbl: 'Best/Eq Pick (23)', base: 29.3, gpt: 78.3 },
        { lbl: 'Large Feasible (50)', base: 26.0, gpt: 50.0 },
      ];
      const yF = v => y1 - (v / 100) * (y1 - y0);
      for (const v of [0, 25, 50, 75, 100]) {
        svg.appendChild(el('line', { x1: lx0, y1: yF(v), x2: lx1, y2: yF(v), stroke: C.grid, 'stroke-width': 1 }));
        txt(svg, lx0 - 8, yF(v) + 4, `${v}%`, { mono: true, size: 10.5, anchor: 'end', fill: C.muted });
      }
      svg.appendChild(el('line', { x1: lx0, y1: y1, x2: lx1, y2: y1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));

      fMetrics.forEach((m, i) => {
        const cx = lx0 + 96 + i * 184;
        const bw = 42;
        svg.appendChild(el('rect', { x: cx - bw - 4, y: yF(m.base), width: bw, height: y1 - yF(m.base), rx: 4, fill: '#94a3b8' }));
        txt(svg, cx - bw / 2 - 4, yF(m.base) - 7, `${m.base.toFixed(1)}%`, { mono: true, size: 11, anchor: 'middle', fill: C.slate });
        svg.appendChild(el('rect', { x: cx + 4, y: yF(m.gpt), width: bw, height: y1 - yF(m.gpt), rx: 4, fill: C.cyan }));
        txt(svg, cx + bw / 2 + 4, yF(m.gpt) - 7, `${m.gpt.toFixed(1)}%`, { mono: true, size: 11, weight: 700, anchor: 'middle', fill: '#0e6673' });
        txt(svg, cx, y1 + 20, m.lbl, { size: 11.5, weight: 600, anchor: 'middle', fill: C.ink });
      });
      svg.appendChild(el('rect', { x: lx0, y: H - 36, width: lx1 - lx0, height: 24, rx: 5, fill: C.cyanSoft }));
      txt(svg, lx0 + 10, H - 20, 'Mean score: 0.7894 → 1.3860 (GPT, 1.14m) vs. 1.4164 (HY4, 24.37m).', { size: 10.8, weight: 600, fill: '#0e6673' });

      // RIGHT: KernelBench (250 CUDA tasks)
      const rx0 = 516, rx1 = 894;
      txt(svg, rx0, 26, 'KernelBench CUDA (250 tasks, 4-choose-1)', { display: true, size: 14, weight: 700, fill: C.ink });
      svg.appendChild(el('rect', { x: rx0, y: 38, width: 10, height: 10, rx: 2, fill: '#94a3b8' }));
      txt(svg, rx0 + 15, 47, 'Index 0', { size: 11, fill: C.muted });
      svg.appendChild(el('rect', { x: rx0 + 78, y: 38, width: 10, height: 10, rx: 2, fill: C.cobalt }));
      txt(svg, rx0 + 93, 47, 'GPT 6.1 Sol', { size: 11, fill: C.ink });
      svg.appendChild(el('rect', { x: rx0 + 184, y: 38, width: 10, height: 10, rx: 2, fill: C.emerald }));
      txt(svg, rx0 + 199, 47, 'DeepSeek v4.1 Flash', { size: 11, fill: C.ink, weight: 600 });

      const yK = v => y1 - (v / 70) * (y1 - y0);
      for (const v of [0, 20, 40, 60]) {
        svg.appendChild(el('line', { x1: rx0, y1: yK(v), x2: rx1, y2: yK(v), stroke: C.grid, 'stroke-width': 1 }));
        txt(svg, rx0 - 8, yK(v) + 4, `${v}%`, { mono: true, size: 10.5, anchor: 'end', fill: C.muted });
      }
      svg.appendChild(el('line', { x1: rx0, y1: y1, x2: rx1, y2: y1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));

      const kMetrics = [
        { lbl: 'Correctness', vals: [50.0, 55.2, 58.0] },
        { lbl: 'fast_1 (>1×)', vals: [29.6, 33.6, 39.6] },
        { lbl: 'fast_2 (>2×)', vals: [15.6, 16.0, 19.6] },
      ];
      const kCols = ['#94a3b8', C.cobalt, C.emerald];
      kMetrics.forEach((m, i) => {
        const gx = rx0 + 66 + i * 124;
        const bw = 28;
        m.vals.forEach((v, j) => {
          const bx = gx + (j - 1) * (bw + 4) - bw / 2;
          svg.appendChild(el('rect', { x: bx, y: yK(v), width: bw, height: y1 - yK(v), rx: 3.5, fill: kCols[j] }));
          txt(svg, bx + bw / 2, yK(v) - 6, v.toFixed(1), { mono: true, size: 9.8, weight: j === 2 ? 700 : 500, anchor: 'middle', fill: j === 2 ? C.emerald : C.slate });
        });
        txt(svg, gx, y1 + 20, m.lbl, { size: 11.5, weight: 600, anchor: 'middle', fill: C.ink });
      });
      svg.appendChild(el('rect', { x: rx0, y: H - 36, width: rx1 - rx0, height: 24, rx: 5, fill: C.emeraldSoft }));
      txt(svg, rx0 + 10, H - 20, 'GPT nets +13 correct; DeepSeek improves both correctness & speed.', { size: 10.2, weight: 600, fill: '#046c4e' });

      mount('svg-tts', svg);
      return;
    }

    // TAB 1: MLE Lite 12-Hour Curves (reconstructed crisp English vector SVG)
    const W = 920, H = 372;
    const svg = makeSvg(W, H, 'MLE Lite 12-hour test-time search trajectories comparing GPT 6.1 Sol 4-choose-1 against baseline');

    // Top shared legend
    svg.appendChild(el('line', { x1: 58, y1: 18, x2: 88, y2: 18, stroke: C.cyan, 'stroke-width': 3 }));
    txt(svg, 96, 22, 'MA1 generates 4, GPT 6.1 Sol selects 1', { size: 12, weight: 600, fill: C.ink });
    svg.appendChild(el('line', { x1: 378, y1: 18, x2: 408, y2: 18, stroke: C.coral, 'stroke-width': 2.6, 'stroke-dasharray': '7 4' }));
    txt(svg, 416, 22, 'MA1 generates 1, evaluated directly (Baseline)', { size: 12, fill: C.slate });

    function drawCurvePanel(ox0, ox1, title, yLabel, gptPts, basePts, fmtEnd) {
      const y0 = 66, y1 = 296;
      const xOf = h => ox0 + (h / 12) * (ox1 - ox0);
      const yOf = v => y1 - (v / 100) * (y1 - y0);

      txt(svg, ox0, 48, title, { display: true, size: 13.8, weight: 700, fill: C.ink });

      for (const v of [0, 20, 40, 60, 80, 100]) {
        const py = yOf(v);
        svg.appendChild(el('line', { x1: ox0, y1: py, x2: ox1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
        txt(svg, ox0 - 8, py + 4, fmtEnd === '%' ? `${v}%` : String(v), { mono: true, size: 10.5, anchor: 'end', fill: C.muted });
      }
      for (const h of [0, 2, 4, 6, 8, 10, 12]) {
        const px = xOf(h);
        txt(svg, px, y1 + 19, `${h}h`, { mono: true, size: 10.5, anchor: 'middle', fill: C.muted });
      }
      svg.appendChild(el('line', { x1: ox0, y1: y1, x2: ox1, y2: y1, stroke: '#cbd5e1', 'stroke-width': 1.2 }));
      txt(svg, (ox0 + ox1) / 2, y1 + 38, 'Cumulative sandbox time per trajectory (hours)', { size: 11, anchor: 'middle', fill: C.slate });

      // Shaded gain area between curves
      const polyUp = gptPts.map(([h, v]) => `${xOf(h).toFixed(1)},${yOf(v).toFixed(1)}`);
      const polyDn = [...basePts].reverse().map(([h, v]) => `${xOf(h).toFixed(1)},${yOf(v).toFixed(1)}`);
      svg.appendChild(el('polygon', { points: [...polyUp, ...polyDn].join(' '), fill: C.cyan, opacity: 0.08 }));

      // Curves
      svg.appendChild(el('polyline', {
        points: basePts.map(([h, v]) => `${xOf(h).toFixed(1)},${yOf(v).toFixed(1)}`).join(' '),
        fill: 'none', stroke: C.coral, 'stroke-width': 2.5, 'stroke-dasharray': '7 4',
      }));
      svg.appendChild(el('polyline', {
        points: gptPts.map(([h, v]) => `${xOf(h).toFixed(1)},${yOf(v).toFixed(1)}`).join(' '),
        fill: 'none', stroke: C.cyan, 'stroke-width': 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      }));

      // Endpoint markers & crisp labels
      const gEnd = gptPts[gptPts.length - 1];
      const bEnd = basePts[basePts.length - 1];
      svg.appendChild(el('circle', { cx: xOf(gEnd[0]), cy: yOf(gEnd[1]), r: 5, fill: C.cyan, stroke: '#ffffff', 'stroke-width': 1.5 }));
      svg.appendChild(el('circle', { cx: xOf(bEnd[0]), cy: yOf(bEnd[1]), r: 4.5, fill: C.coral, stroke: '#ffffff', 'stroke-width': 1.5 }));
      haloText(svg, xOf(gEnd[0]) - 6, yOf(gEnd[1]) - 11, `${gEnd[1].toFixed(1)}${fmtEnd}`, { mono: true, size: 12.5, weight: 700, anchor: 'end', fill: '#0e6673' });
      haloText(svg, xOf(bEnd[0]) - 6, yOf(bEnd[1]) + (fmtEnd === '%' ? -11 : 18), `${bEnd[1].toFixed(1)}${fmtEnd}`, { mono: true, size: 12.5, weight: 700, anchor: 'end', fill: C.coral });
    }

    drawCurvePanel(58, 434, 'Cumulative Valid Evaluation Rate', '%', stats.mle_lite_tts.valid_rate.gpt, stats.mle_lite_tts.valid_rate.baseline, '%');
    drawCurvePanel(510, 892, 'Best Validation Score Percentile (22 tasks)', 'pct', stats.mle_lite_tts.best_percentile.gpt, stats.mle_lite_tts.best_percentile.baseline, '');

    txt(svg, 58, H - 10, '22 tasks × 3 trajectories (66 total) under identical 12h sandbox budgets. Valid nodes return a finite validation score; missing scores count as 0.', { size: 10.6, fill: C.muted });
    mount('svg-tts', svg);
  }

  // =========================================================================
  // INTERACTIVE TABS, SCROLL PROGRESS, AND TOC SCROLLSPY
  // =========================================================================
  function bindTabs(attr, fn) {
    const btns = document.querySelectorAll(`[${attr}]`);
    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        btns.forEach(b => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        fn(btn.getAttribute(attr));
      });
    });
  }

  function initScrollUi() {
    const bar = document.getElementById('scroll-progress');
    const links = [...document.querySelectorAll('#toc-list a')];
    const sections = links
      .map(a => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    const onScroll = () => {
      if (bar) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.width = max > 0 ? `${Math.min(100, (window.scrollY / max) * 100)}%` : '0%';
      }
      let activeId = sections[0]?.id;
      for (const s of sections) {
        if (s.getBoundingClientRect().top <= 140) activeId = s.id;
      }
      links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === `#${activeId}`));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Render all 12 figures on load
  renderTrends('time');
  renderTaxonomy();
  renderIsolation();
  renderLeaderboard();
  renderHeatmap('domains');
  renderRuntimeScatter();
  renderPareto();
  renderCalibration();
  renderCase1();
  renderCase2();
  renderCase3();
  renderTts('mle');

  bindTabs('data-trend-tab', renderTrends);
  bindTabs('data-heat-tab', renderHeatmap);
  bindTabs('data-tts-tab', renderTts);
  initScrollUi();
})();
