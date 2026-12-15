(() => {
  'use strict';

  const DATA = window.BLOG_DATA;
  if (!DATA) return;

  const { release510, runtime, stats } = DATA;
  const NS = 'http://www.w3.org/2000/svg';

  const C = {
    ink: '#14171a',
    slate: '#3a4148',
    muted: '#6b737c',
    grid: '#ecebe6',
    gridSoft: '#f4f3ef',
    border: '#e3e1da',
    surface: '#f6f5f1',
    cyan: '#0e97a6',
    cyanBright: '#3fb7c3',
    cyanSoft: '#e7f4f5',
    cobalt: '#3f5873',
    cobaltSoft: '#eceff3',
    emerald: '#0a717c',
    emeraldSoft: '#e7f2f3',
    coral: '#c8553d',
    coralSoft: '#f8ebe6',
    amber: '#a87b3d',
    amberSoft: '#f6efe4',
    violet: '#8a94a0',
    violetSoft: '#f0f1f2',
  };

  const FONT_UI = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
  const FONT_DISP = "'Inter Tight', 'Inter', sans-serif";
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
    svg.appendChild(el('text', {
      x, y,
      'font-family': attrs.mono ? FONT_MONO : FONT_UI,
      'font-size': attrs.size || 12.8,
      'font-weight': attrs.weight || 500,
      'text-anchor': attrs.anchor || 'start',
      'dominant-baseline': attrs.baseline || 'auto',
      fill: attrs.fill || C.ink,
      stroke: '#ffffff',
      'stroke-width': attrs.halo || 3.5,
      'stroke-linejoin': 'round',
      'paint-order': 'stroke',
    }, text));
  }

  function txt(svg, x, y, text, attrs = {}) {
    return svg.appendChild(el('text', {
      x, y,
      'font-family': attrs.display ? FONT_DISP : attrs.mono ? FONT_MONO : FONT_UI,
      'font-size': attrs.size || 12.8,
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
    'gpt-6.3-astra:xhigh': 'GPT 6.3 Astra xhigh',
    'gpt-6.2-astra:xhigh': 'GPT 6.2 Astra xhigh',
    'gpt-6.2-sol:xhigh': 'GPT 6.2 Sol xhigh',
    'gpt-6.1-sol:xhigh': 'GPT 6.1 Sol xhigh',
    'gemini-4-argon': 'Gemini 4 Argon',
    'claude-opus-5-5': 'Claude Opus 5.5 high',
    'gpt-6.1-terra': 'GPT 6.1 Terra default',
    'claude-sonnet-5-5': 'Claude Sonnet 5.5',
    'MiniMax-M4:max': 'MiniMax M4 max',
    'kimi-k3.1-pro': 'Kimi K3.1 Pro',
    'hy4': 'hy4',
    'qwen4-max:xhigh': 'Qwen4 Max xhigh',
    'qwen3.8-flash': 'Qwen3.8 Flash',
    'glm-5.3-flash': 'GLM 5.3 Flash',
    'kimi-k2.6': 'Kimi K2.6',
    'deepseek-v4.1-flash-1214': 'DeepSeek v4.1 Flash (1214)',
    'deepseek-v4.1-flash': 'DeepSeek v4.1 Flash (1017)',
  };

  // Closed-source (proprietary) vs. Open-weight classification
  const MODEL_OPENNESS = {
    'gpt-6.3-astra:xhigh': 'closed',
    'gpt-6.2-astra:xhigh': 'closed',
    'gpt-6.2-sol:xhigh': 'closed',
    'gpt-6.1-sol:xhigh': 'closed',
    'gemini-4-argon': 'closed',
    'claude-opus-5-5': 'closed',
    'gpt-6.1-terra': 'closed',
    'claude-sonnet-5-5': 'closed',
    'qwen4-max:xhigh': 'closed',
    'MiniMax-M4:max': 'open',
    'kimi-k3.1-pro': 'open',
    'hy4': 'open',
    'qwen3.8-flash': 'open',
    'glm-5.3-flash': 'open',
    'kimi-k2.6': 'open',
    'deepseek-v4.1-flash-1214': 'open',
    'deepseek-v4.1-flash': 'open',
  };
  const isOpenModel = m => (typeof m === 'string' ? MODEL_OPENNESS[m] : (m.openness || MODEL_OPENNESS[m.id])) === 'open';
  const OPEN_PALETTE = {
    closed: {
      bar: '#6bc0cc',
      barTop: '#2994a3',
      ink: '#0d6e7b',
      dot: '#0d8594',
      pillBg: '#e8f5f7',
      pillStroke: '#b9dfe4',
      label: 'Closed',
      full: 'Closed-source',
    },
    open: {
      bar: '#e7ab58',
      barTop: '#d68b2a',
      ink: '#9a5a12',
      dot: '#d68522',
      pillBg: '#fdf3e4',
      pillStroke: '#eed1a7',
      label: 'Open',
      full: 'Open-weight',
    },
  };
  function drawOpenPill(parent, x, cy, isOpen) {
    const p = isOpen ? OPEN_PALETTE.open : OPEN_PALETTE.closed;
    const w = 40, h = 15;
    parent.appendChild(el('rect', { x, y: cy - h / 2, width: w, height: h, rx: 7.5, fill: p.pillBg, stroke: p.pillStroke, 'stroke-width': 0.9 }));
    txt(parent, x + w / 2, cy + 3.4, p.label, { mono: true, size: 9.6, weight: 600, anchor: 'middle', fill: p.ink });
  }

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
      refText: 'RSI-Rewardbench (~15m)',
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
    grad.appendChild(el('stop', { offset: '0%', 'stop-color': C.coral, 'stop-opacity': '0.10' }));
    grad.appendChild(el('stop', { offset: '100%', 'stop-color': C.coral, 'stop-opacity': '0.01' }));

    const pad = { l: 64, r: 28, t: 38, b: 56 };
    const gx0 = pad.l, gx1 = W - pad.r, gy0 = pad.t, gy1 = H - pad.b;
    const xMin = 2023.22, xMax = 2027.14;
    const xOf = x => gx0 + ((x - xMin) / (xMax - xMin)) * (gx1 - gx0);
    const yOf = y => gy1 - ((Math.max(spec.yMin, Math.min(spec.yMax, y)) - spec.yMin) / (spec.yMax - spec.yMin)) * (gy1 - gy0);

    // Subtle top-right peak annotation (clean editorial typography, no pill chrome)
    txt(svg, gx1, 21, spec.badge, { mono: true, size: 12.3, weight: 600, anchor: 'end', fill: spec.badgeColor });

    // Legend top-left
    svg.appendChild(el('circle', { cx: gx0 + 6, cy: 18, r: 4.5, fill: C.coral }));
    txt(svg, gx0 + 16, 22, 'H100 / H200 / B300 class', { size: 12.8, fill: C.muted });
    svg.appendChild(el('circle', { cx: gx0 + 188, cy: 18, r: 4.5, fill: C.cyan }));
    txt(svg, gx0 + 198, 22, 'CPU / A10 / 4090 / A100 sandbox', { size: 12.8, fill: C.muted });
    svg.appendChild(el('line', { x1: gx0 + 408, y1: 18, x2: gx0 + 428, y2: 18, stroke: C.coral, 'stroke-width': 2.2 }));
    txt(svg, gx0 + 436, 22, 'Exponential J-curve fit', { size: 12.8, fill: C.muted });

    // Y grid
    for (const tv of spec.ticks) {
      const py = yOf(tv);
      svg.appendChild(el('line', { x1: gx0, y1: py, x2: gx1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, gx0 - 10, py + 4, spec.fmt(tv), { mono: true, size: 12.8, anchor: 'end', fill: C.muted });
    }
    // X grid
    for (const yr of [2023.5, 2024, 2024.5, 2025, 2025.5, 2026, 2026.5, 2027]) {
      const px = xOf(yr);
      const isWhole = Number.isInteger(yr);
      svg.appendChild(el('line', { x1: px, y1: gy0, x2: px, y2: gy1, stroke: isWhole ? C.grid : C.gridSoft, 'stroke-width': 1 }));
      if (isWhole) txt(svg, px, gy1 + 22, String(yr), { mono: true, size: 13.2, anchor: 'middle', fill: C.slate });
    }

    // J-curve area + line
    const coords = spec.curvePts.map(([cx, cy]) => [xOf(cx), yOf(cy)]);
    const curveD = smoothPath(coords);
    svg.appendChild(el('path', { class: 'a-fade', style: '--i:6', d: `${curveD} L ${coords[coords.length - 1][0].toFixed(1)} ${gy1} L ${coords[0][0].toFixed(1)} ${gy1} Z`, fill: `url(#tg-${tab})` }));
    svg.appendChild(el('path', { class: 'a-draw', pathLength: 1, d: curveD, fill: 'none', stroke: C.coral, 'stroke-width': 1.7, 'stroke-linecap': 'round', opacity: 0.85 }));

    // RSI-Rewardbench ~15m floor line
    if (spec.refY) {
      const ry = yOf(spec.refY);
      svg.appendChild(el('line', { x1: gx0, y1: ry, x2: gx1, y2: ry, stroke: C.emerald, 'stroke-width': 1.6, 'stroke-dasharray': '5 3' }));
      haloText(svg, xOf(2025.98), ry - 7, spec.refText, { size: 12.8, weight: 600, anchor: 'middle', fill: C.emerald });
    }

    // Axes frame
    svg.appendChild(el('line', { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: '#d8d5cd', 'stroke-width': 1.2 }));
    svg.appendChild(el('line', { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: '#d8d5cd', 'stroke-width': 1.2 }));

    const pts = TREND_DATA.filter(d => d[spec.key] != null).map(d => ({ ...d, y: d[spec.key] }));

    // Leader lines
    for (const p of pts) {
      const cfg = spec.labels[p.id];
      if (!cfg || !cfg.l) continue;
      const cx = xOf(p.x), cy = yOf(p.y);
      const lx = cx + cfg.dx, ly = cy + cfg.dy;
      const tx = cfg.a === 'end' ? lx + 3 : cfg.a === 'start' ? lx - 3 : lx;
      svg.appendChild(el('line', { x1: cx, y1: cy, x2: tx, y2: ly - 4, stroke: '#c5c2ba', 'stroke-width': 0.9, 'stroke-dasharray': '2 2' }));
    }

    // Dots
    for (const p of pts) {
      const cx = xOf(p.x), cy = yOf(p.y);
      const isHero = spec.heroes.has(p.id);
      const col = p.tier === 'h100' ? C.coral : C.cyan;
      const dot = el('g', { class: 'a-pop', style: `--i:${pts.indexOf(p)}` });
      dot.appendChild(el('title', {}, `${p.name}: ${spec.fmt(p.y)}`));
      dot.appendChild(el('circle', { cx, cy, r: isHero ? 5 : 4, fill: isHero ? col : '#ffffff', stroke: col, 'stroke-width': 1.5 }));
      svg.appendChild(dot);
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
        size: isHero ? 12.6 : 11.6,
        weight: isHero ? 600 : 400,
        anchor: cfg.a,
        fill: isHero && p.tier === 'h100' ? '#a3432f' : isHero ? '#0a5f68' : C.muted,
      });
    }

    // Footer note
    txt(svg, gx0, H - 10, 'H100-eq conversion: A10 ≈ 0.15, V100 ≈ 0.12, A100 ≈ 0.35, H200 ≈ 1.2, B300 ≈ 2.5 H100. Linear vertical scales.', { size: 12.1, fill: C.muted });
    mount('svg-trends', svg);
  }

  // =========================================================================
  // 2A. FIG 02 — ANIMATED CURATION PIPELINE (THEME-MATCHED VECTOR SVG)
  // =========================================================================
  function renderPipeline() {
    const host = document.getElementById('svg-pipeline');
    if (!host) return;
    const FONT = { display: FONT_DISP, body: FONT_UI, mono: FONT_MONO };
    const totalPairs = release510.pair_count;
    host.innerHTML = `<svg id="pipeline-svg" viewBox="0 0 1160 354" role="img" aria-label="Curation pipeline from public agent trajectories through Bench, Task, Run, Unit extraction, AI rubric audit, and human expert review to ${totalPairs} Golden Pairs" width="100%" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <marker id="pl-arr-gray" viewBox="0 0 8 8" refX="6.4" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto">
          <path d="M 1.2 1.4 L 6.4 4 L 1.2 6.6" fill="none" stroke="#8b949e" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
        </marker>
        <marker id="pl-arr-teal" viewBox="0 0 8 8" refX="6.4" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto">
          <path d="M 1.2 1.4 L 6.4 4 L 1.2 6.6" fill="none" stroke="#0d7b88" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
        </marker>
      </defs>
      <rect width="1160" height="354" fill="#ffffff" />
      <text x="24" y="38" font-size="21" font-weight="600" fill="#181b1f" letter-spacing="-0.02em" font-family="${FONT.display}">From Public Trajectories to Golden Pairs</text>
      <text x="1136" y="36" text-anchor="end" font-size="11.5" font-weight="600" letter-spacing="0.09em" fill="#7a828c" font-family="${FONT.mono}">RSI-Rewardbench</text>
      <line x1="24" y1="56" x2="1136" y2="56" stroke="#eceae4" stroke-width="1" />

      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path id="pl-tr1" d="M 162 127 C 184 127, 182 183, 202 183" stroke="#9aa3ad" stroke-width="1.25" />
        <path id="pl-tr2" d="M 162 183 L 204 183" stroke="#9aa3ad" stroke-width="1.25" marker-end="url(#pl-arr-gray)" />
        <path id="pl-tr3" d="M 162 239 C 184 239, 182 183, 202 183" stroke="#9aa3ad" stroke-width="1.25" />
        <path id="pl-bt" d="M 296 183 L 319 183" stroke="#8b949e" stroke-width="1.3" marker-end="url(#pl-arr-gray)" />
        <path id="pl-trun1" d="M 396 183 C 412 183, 408 148, 425 148" stroke="#8b949e" stroke-width="1.3" marker-end="url(#pl-arr-gray)" />
        <path id="pl-trun2" d="M 396 183 C 412 183, 408 218, 425 218" stroke="#8b949e" stroke-width="1.3" marker-end="url(#pl-arr-gray)" />
        <path id="pl-ru1" d="M 502 148 L 529 148" stroke="#53a4b1" stroke-width="1.35" marker-end="url(#pl-arr-teal)" />
        <path id="pl-ru2" d="M 502 218 L 529 218" stroke="#d49442" stroke-width="1.35" marker-end="url(#pl-arr-gray)" />
        <path id="pl-ua" d="M 690 148 C 714 148, 708 183, 732 183" stroke="#2c93a2" stroke-width="1.45" />
        <path id="pl-ub" d="M 690 218 C 714 218, 708 183, 732 183" stroke="#d98e32" stroke-width="1.45" />
        <path d="M 720 183 L 733 183" stroke="#0d7b88" stroke-width="1.45" marker-end="url(#pl-arr-teal)" />
        <path id="pl-pe" d="M 860 183 L 896 183" stroke="#8b949e" stroke-width="1.35" marker-end="url(#pl-arr-gray)" />
        <path id="pl-eg" d="M 958 183 L 993 183" stroke="#0d7b88" stroke-width="1.4" marker-end="url(#pl-arr-teal)" />
      </g>

      <g>
        <rect x="24" y="100" width="146" height="166" rx="10" fill="#fbfaf6" stroke="#e3e1da" stroke-width="1" stroke-dasharray="3 3" />
        <text x="97" y="92" text-anchor="middle" font-size="11.8" font-weight="600" fill="#5e6670" font-family="${FONT.body}">Public Traces · 3 Formats</text>
        <g transform="translate(32, 110)">
          <rect width="130" height="34" rx="7" fill="#ffffff" stroke="#dad8d0" stroke-width="1.1" />
          <g transform="translate(12, 10)" stroke="#4f5761" stroke-width="1.25" fill="none">
            <circle cx="6.5" cy="2" r="1.8" fill="#4f5761" />
            <path d="M6.5 4 V8 M6.5 8 L2.5 11.5 M6.5 8 L10.5 11.5" />
            <circle cx="2.5" cy="12.5" r="1.5" />
            <circle cx="10.5" cy="12.5" r="1.5" />
          </g>
          <text x="33" y="21.5" font-size="12.5" font-weight="500" fill="#181b1f" font-family="${FONT.body}">Tree Search</text>
        </g>
        <g transform="translate(32, 166)">
          <rect width="130" height="34" rx="7" fill="#e8f5f7" stroke="#5eb4c0" stroke-width="1.2" />
          <g transform="translate(10, 17)" stroke="#0d7482" stroke-width="1.25" fill="none">
            <circle cx="2" cy="0" r="1.9" fill="#0d7482" />
            <line x1="4" y1="0" x2="7.5" y2="0" />
            <circle cx="9.5" cy="0" r="1.9" />
            <line x1="11.5" y1="0" x2="14.5" y2="0" />
            <rect x="14.5" y="-2.4" width="4.2" height="4.8" rx="1" fill="#0d7482" stroke="none" />
          </g>
          <text x="33" y="21.5" font-size="12.5" font-weight="600" fill="#0c4c56" font-family="${FONT.body}">Agent Session</text>
        </g>
        <g transform="translate(32, 222)">
          <rect width="130" height="34" rx="7" fill="#ffffff" stroke="#dad8d0" stroke-width="1.1" />
          <g transform="translate(12, 17)" stroke="#4f5761" stroke-width="1.3" fill="none">
            <line x1="0" y1="0" x2="13" y2="0" />
            <path d="M9.5 -3 L13 0 L9.5 3" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <text x="33" y="21.5" font-size="12.5" font-weight="500" fill="#181b1f" font-family="${FONT.body}">Single Rollout</text>
        </g>
      </g>

      <g>
        <g transform="translate(208, 165)">
          <rect width="88" height="36" rx="8" fill="#e8f5f7" stroke="#5eb4c0" stroke-width="1.2" />
          <path d="M 13 13.5 h 5 l 1.8 2 h 7.2 v 8.5 h -14 z" fill="none" stroke="#0d7482" stroke-width="1.25" stroke-linejoin="round" />
          <text x="34" y="22.5" font-size="13" font-weight="700" fill="#0c4c56" font-family="${FONT.body}">Bench</text>
        </g>
        <text id="pl-bench-cycle" x="252" y="220" text-anchor="middle" font-size="11.8" fill="#6b737c" font-family="${FONT.mono}">MLE-Bench</text>
        <g transform="translate(322, 165)">
          <rect width="74" height="36" rx="8" fill="#ffffff" stroke="#d5d3cb" stroke-width="1.15" />
          <g transform="translate(12, 11.5)" fill="none" stroke="#5e6670" stroke-width="1.2">
            <rect x="0" y="0" width="10.5" height="13" rx="1.6" />
            <line x1="2.5" y1="4.2" x2="8" y2="4.2" />
            <line x1="2.5" y1="7.4" x2="8" y2="7.4" />
            <line x1="2.5" y1="10.2" x2="6" y2="10.2" />
          </g>
          <text x="30" y="22.5" font-size="13" font-weight="600" fill="#181b1f" font-family="${FONT.body}">Task</text>
        </g>
        <g transform="translate(428, 130)">
          <rect width="74" height="36" rx="8" fill="#ffffff" stroke="#d5d3cb" stroke-width="1.15" />
          <g transform="translate(10, 12)" fill="none" stroke="#5e6670" stroke-width="1.2">
            <rect x="0" y="0" width="13" height="11.5" rx="2" />
            <path d="M3 4 L5.5 6 L3 8 M7 8 H10" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <text x="29" y="22.5" font-size="12.5" font-weight="600" fill="#181b1f" font-family="${FONT.body}">Run 1</text>
        </g>
        <g transform="translate(428, 200)">
          <rect width="74" height="36" rx="8" fill="#ffffff" stroke="#d5d3cb" stroke-width="1.15" />
          <g transform="translate(10, 12)" fill="none" stroke="#5e6670" stroke-width="1.2">
            <rect x="0" y="0" width="13" height="11.5" rx="2" />
            <path d="M3 4 L5.5 6 L3 8 M7 8 H10" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <text x="29" y="22.5" font-size="12.5" font-weight="600" fill="#181b1f" font-family="${FONT.body}">Run 2</text>
        </g>
      </g>

      <g>
        <g transform="translate(532, 128)">
          <rect width="158" height="40" rx="8" fill="#e8f5f7" stroke="#6dbdc8" stroke-width="1.2" />
          <text x="11" y="24.5" font-size="12" font-weight="700" fill="#0d7482" font-family="${FONT.mono}">&lt;/&gt;</text>
          <text x="36" y="24.5" font-size="12.5" font-weight="600" fill="#0c4c56" font-family="${FONT.body}">Code A</text>
          <text x="84" y="24.5" font-size="12" fill="#6b9ca4" font-family="${FONT.body}">+</text>
          <path d="M 96 21 h 3 l 2 -5 l 3 9 l 2 -4 h 3" fill="none" stroke="#0d7482" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
          <text x="114" y="24.5" font-size="12.5" font-weight="600" fill="#0c4c56" font-family="${FONT.body}">Eval A</text>
        </g>
        <g transform="translate(532, 198)">
          <rect width="158" height="40" rx="8" fill="#fdf3e4" stroke="#e4bc82" stroke-width="1.2" />
          <text x="11" y="24.5" font-size="12" font-weight="700" fill="#a86212" font-family="${FONT.mono}">&lt;/&gt;</text>
          <text x="36" y="24.5" font-size="12.5" font-weight="600" fill="#5e3609" font-family="${FONT.body}">Code B</text>
          <text x="84" y="24.5" font-size="12" fill="#b78d56" font-family="${FONT.body}">+</text>
          <path d="M 96 21 h 3 l 2 -5 l 3 9 l 2 -4 h 3" fill="none" stroke="#a86212" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
          <text x="114" y="24.5" font-size="12.5" font-weight="600" fill="#5e3609" font-family="${FONT.body}">Eval B</text>
        </g>
      </g>

      <g>
        <rect x="736" y="114" width="124" height="138" rx="12" fill="#ffffff" stroke="#dad8d0" stroke-width="1.15" />
        <g transform="translate(749, 128)">
          <path d="M 0 5 Q 0 0 5 0 L 33 0 L 45 12 L 45 57 Q 45 62 40 62 L 5 62 Q 0 62 0 57 Z" fill="#e8f5f7" stroke="#53aebc" stroke-width="1.15" />
          <path d="M 33 0 L 33 12 L 45 12" fill="#cde8ec" stroke="#53aebc" stroke-width="1" stroke-linejoin="round" />
          <text x="22.5" y="42" text-anchor="middle" font-size="22" font-weight="700" fill="#0c4c56" font-family="${FONT.display}">A</text>
        </g>
        <g transform="translate(802, 136)">
          <path d="M 0 5 Q 0 0 5 0 L 33 0 L 45 12 L 45 57 Q 45 62 40 62 L 5 62 Q 0 62 0 57 Z" fill="#fdf3e4" stroke="#dfa85a" stroke-width="1.15" />
          <path d="M 33 0 L 33 12 L 45 12" fill="#f4dfc0" stroke="#dfa85a" stroke-width="1" stroke-linejoin="round" />
          <text x="22.5" y="42" text-anchor="middle" font-size="22" font-weight="700" fill="#5e3609" font-family="${FONT.display}">B</text>
        </g>
        <text x="798" y="223" text-anchor="middle" font-size="13" font-weight="600" fill="#181b1f" font-family="${FONT.body}">Candidate Pair</text>
        <text x="798" y="241" text-anchor="middle" font-size="12" fill="#6b737c" font-family="${FONT.body}">Rubric Audit</text>
      </g>

      <g>
        <circle id="pl-expert-ripple" cx="928" cy="183" r="30" fill="none" stroke="#0d8594" stroke-width="1.35" opacity="0.24" />
        <circle cx="928" cy="183" r="28" fill="#ffffff" stroke="#5eb4c0" stroke-width="1.35" />
        <g transform="translate(913, 167)" fill="none" stroke="#0e5b66" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="15" cy="9" r="5.5" fill="#e8f5f7" />
          <path d="M 4.5 28 C 4.5 21.5, 9.5 18.5, 15 18.5 C 20.5 18.5, 25.5 21.5, 25.5 28" />
        </g>
        <circle cx="947" cy="202" r="8.5" fill="#0d7482" stroke="#ffffff" stroke-width="1.8" />
        <path d="M 943.5 202 L 946 204.6 L 950.8 199.4" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        <text x="928" y="230" text-anchor="middle" font-size="11.8" font-weight="600" fill="#0e5b66" font-family="${FONT.body}">Human Experts</text>

        <g transform="translate(996, 126)">
          <path d="M 0 10 Q 0 0 10 0 L 106 0 L 132 26 L 132 104 Q 132 114 122 114 L 10 114 Q 0 114 0 104 Z" fill="#134e59" />
          <path d="M 106 0 L 106 20 Q 106 26 112 26 L 132 26 Z" fill="#4b9aa7" />
          <circle id="pl-gold-ring" cx="28" cy="34" r="12" fill="none" stroke="#8fd0d9" stroke-width="1.5" />
          <path d="M 22.8 34.2 L 26.4 37.8 L 33.4 30.6" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          <text x="16" y="76" font-size="17" font-weight="700" fill="#ffffff" letter-spacing="-0.01em" font-family="${FONT.display}">Golden Pairs</text>
          <text x="16" y="98" font-size="12" fill="#b7dde3" font-family="${FONT.mono}">${totalPairs} · 4 domains</text>
        </g>
      </g>

      <g id="pl-beads"></g>

      <g font-family="${FONT.body}" text-anchor="middle">
        <text x="97" y="298" font-size="14.5" font-weight="700" fill="#181b1f">Public Traces</text>
        <text x="97" y="319" font-size="12" fill="#6b737c">Grouped by 3 run topologies</text>
        <text x="355" y="298" font-size="14.5" font-weight="700" fill="#181b1f">Hierarchy</text>
        <text x="355" y="319" font-size="12" fill="#6b737c">Bench → Task → Run schema</text>
        <text x="611" y="298" font-size="14.5" font-weight="700" fill="#181b1f">Extract Units</text>
        <text x="611" y="319" font-size="12" fill="#6b737c">Algorithm coupled with return</text>
        <text x="798" y="298" font-size="14.5" font-weight="700" fill="#181b1f">AI Rubric Audit</text>
        <text x="798" y="319" font-size="12" fill="#6b737c">Filter &amp; pair comparable A/B</text>
        <text x="1012" y="298" font-size="14.5" font-weight="700" fill="#181b1f">Human Review</text>
        <text x="1012" y="319" font-size="12" fill="#6b737c">Verify evidence into Golden Pairs</text>
      </g>
    </svg>`;

    const beadsLayer = document.getElementById('pl-beads');
    const ripple = document.getElementById('pl-expert-ripple');
    const goldRing = document.getElementById('pl-gold-ring');
    const benchCycle = document.getElementById('pl-bench-cycle');
    if (!beadsLayer || !ripple || !goldRing || !benchCycle) return;

    const benchList = ['MLE-Bench', 'FastKernels', 'nanoGPT', 'PostTrainBench'];
    const tracks = [
      { id: 'pl-tr1', color: '#4fa9b6', r: 2.7, cycles: 2, phase: 0.0 },
      { id: 'pl-tr2', color: '#0d7b88', r: 2.9, cycles: 2, phase: 0.33 },
      { id: 'pl-tr3', color: '#4fa9b6', r: 2.7, cycles: 2, phase: 0.66 },
      { id: 'pl-bt',  color: '#0d7b88', r: 2.9, cycles: 3, phase: 0.1 },
      { id: 'pl-trun1', color: '#2994a3', r: 2.8, cycles: 2, phase: 0.05 },
      { id: 'pl-trun2', color: '#de9537', r: 2.8, cycles: 2, phase: 0.45 },
      { id: 'pl-ru1', color: '#0d7b88', r: 3.0, cycles: 3, phase: 0.2 },
      { id: 'pl-ru2', color: '#cc8120', r: 3.0, cycles: 3, phase: 0.65 },
      { id: 'pl-ua',  color: '#0d7b88', r: 3.1, cycles: 2, phase: 0.0 },
      { id: 'pl-ub',  color: '#cc8120', r: 3.1, cycles: 2, phase: 0.35 },
      { id: 'pl-pe',  color: '#2994a3', r: 3.0, cycles: 3, phase: 0.1 },
      { id: 'pl-eg',  color: '#134e59', r: 3.2, cycles: 3, phase: 0.5 },
    ];

    const beads = tracks.map(tr => {
      const path = document.getElementById(tr.id);
      const dot = el('circle', { r: tr.r, fill: tr.color });
      beadsLayer.appendChild(dot);
      return { path, len: path.getTotalLength(), dot, cycles: tr.cycles, phase: tr.phase };
    });

    function drawFrame(u) {
      for (const b of beads) {
        const t = (b.phase + u * b.cycles) % 1;
        const pt = b.path.getPointAtLength(t * b.len);
        b.dot.setAttribute('cx', pt.x.toFixed(2));
        b.dot.setAttribute('cy', pt.y.toFixed(2));
        const alpha = Math.min(1, t * 5, (1 - t) * 5);
        b.dot.setAttribute('opacity', alpha.toFixed(3));
      }
      const rPhase = (u * 2) % 1;
      ripple.setAttribute('r', (29 + rPhase * 8.5).toFixed(2));
      ripple.setAttribute('opacity', (Math.sin(rPhase * Math.PI) * 0.38).toFixed(3));
      const gOp = 0.65 + 0.35 * (0.5 - 0.5 * Math.cos(u * 4 * Math.PI));
      goldRing.setAttribute('stroke-opacity', gOp.toFixed(3));
      const slot = (u * benchList.length + 0.15) % benchList.length;
      const idx = Math.floor(slot) % benchList.length;
      const frac = slot - Math.floor(slot);
      let bAlpha = 1;
      if (frac < 0.08) bAlpha = frac / 0.08;
      else if (frac > 0.92) bAlpha = (1 - frac) / 0.08;
      benchCycle.textContent = benchList[idx];
      benchCycle.setAttribute('opacity', bAlpha.toFixed(3));
    }

    drawFrame(0.18);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let start = null;
      const period = 4800;
      const step = ts => {
        if (!document.getElementById('pipeline-svg')) return;
        if (start === null) start = ts;
        drawFrame(((ts - start) % period) / period);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }

  // =========================================================================
  // 2B. FIG 03 — BENCHMARK TAXONOMY (527 PAIRS ACROSS 4 DOMAINS)
  // =========================================================================
  function renderTaxonomy() {
    const W = 920, H = 328;
    const totalPairs = release510.pair_count;
    const svg = makeSvg(W, H, `${totalPairs} pairs across 4 research domains and ${release510.benchmark_count} source benchmarks`);
    const cats = release510.categories;
    const palette = [
      { main: C.cyan, soft: C.cyanSoft, label: 'ML Algorithm Optimization' },
      { main: C.cobalt, soft: C.cobaltSoft, label: 'Model Training & Weight Optimization' },
      { main: '#7fb0b8', soft: '#eef5f6', label: 'Operator Implementation & Inference' },
      { main: '#a39f96', soft: '#f3f2ee', label: 'Mathematical Solving & Control' },
    ];

    // Top proportional stacked bar
    const bx = 24, by = 18, bw = W - 48, bh = 38;
    let curX = bx;
    cats.forEach((c, i) => {
      const segW = (c.pairs / totalPairs) * bw;
      const col = palette[i].main;
      svg.appendChild(el('rect', {
        x: curX + (i > 0 ? 2 : 0),
        y: by,
        width: segW - (i > 0 ? 2 : 0),
        height: bh,
        rx: i === 0 || i === 3 ? 6 : 2,
        fill: col,
        class: 'a-x', style: `--i:${i * 2}`,
      }));
      txt(svg, curX + segW / 2, by + 23, `${c.pairs} (${Math.round((c.pairs / totalPairs) * 100)}%)`, {
        mono: true, size: 13.2, weight: 600, anchor: 'middle', fill: '#ffffff',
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
      txt(svg, x + 50, cy + 31, `${c.pairs} pairs`, { mono: true, size: 12.3, weight: 600, anchor: 'middle', fill: pal.main });

      // Title (2-line wrap)
      const words = pal.label.split(' ');
      const mid = Math.ceil(words.length / 2);
      txt(svg, x + 14, cy + 58, words.slice(0, mid).join(' '), { display: true, size: 13.6, weight: 600, fill: C.ink });
      txt(svg, x + 14, cy + 75, words.slice(mid).join(' '), { display: true, size: 13.6, weight: 600, fill: C.ink });

      // Mode split mini bar
      const mbx = x + 14, mby = cy + 90, mbw = cw - 28;
      const agW = (c.modes.agent / c.pairs) * mbw;
      svg.appendChild(el('rect', { x: mbx, y: mby, width: agW, height: 6, rx: 3, fill: pal.main }));
      svg.appendChild(el('rect', { x: mbx + agW + 2, y: mby, width: Math.max(0, mbw - agW - 2), height: 6, rx: 3, fill: '#d8d5cd' }));
      txt(svg, mbx, mby + 19, `Agent ${c.modes.agent} · Reasoning ${c.modes.reasoning}`, { mono: true, size: 11.4, fill: C.muted });

      // Top 4 source benchmarks list
      svg.appendChild(el('line', { x1: mbx, y1: cy + 120, x2: mbx + mbw, y2: cy + 120, stroke: C.grid, 'stroke-width': 1 }));
      c.benchmarks.slice(0, 4).forEach((b, j) => {
        const byy = cy + 139 + j * 20;
        const nm = b.name.replace('Terminal-Bench Science', 'TB-Science');
        txt(svg, mbx, byy, nm, { size: 12.3, fill: C.slate });
        txt(svg, mbx + mbw, byy, String(b.pairs), { mono: true, size: 12.3, weight: 600, anchor: 'end', fill: pal.main });
      });
      if (c.benchmarks.length > 4) {
        txt(svg, mbx, cy + 217, `+${c.benchmarks.length - 4} more source benchmarks`, { size: 11.4, fill: C.muted });
      }
    });

    mount('svg-taxonomy', svg);
  }

  // =========================================================================
  // 4. FIG 04 — OVERALL LEADERBOARD + AGENT VS REASONING SPLIT (OR DIFFICULTY)
  // =========================================================================
  function renderLeaderboard(tab = 'board') {
    if (tab === 'difficulty' && stats.difficulty_k) {
      const dk = stats.difficulty_k;
      const counts = dk.counts; // length 17: k = 0..16
      const maxK = counts.length - 1;
      const W = 920, H = 376;
      const svg = makeSvg(W, H, `Difficulty distribution of all 576 pairs by number of models solving each pair (k = 0 to ${maxK})`);
      const x0 = 62, x1 = W - 26, y0 = 60, y1 = 296;
      const yOf = v => y1 - (v / 80) * (y1 - y0);
      const bandW = (x1 - x0) / counts.length;

      txt(svg, x0, 26, `576-pair difficulty distribution (number of configurations solving each pair, k = 0–${maxK})`, { display: true, size: 13.6, weight: 600, fill: C.ink });
      // Legend
      svg.appendChild(el('rect', { x: x0, y: 38, width: 11, height: 9, rx: 2, fill: C.coral }));
      txt(svg, x0 + 16, 46, `Unsolved k = 0 (${dk.k0_count} pairs, ${(dk.k0_count / 5.76).toFixed(1)}%)`, { size: 11.6, fill: C.slate });
      svg.appendChild(el('rect', { x: x0 + 228, y: 38, width: 11, height: 9, rx: 2, fill: OPEN_PALETTE.closed.barTop }));
      txt(svg, x0 + 244, 46, `Solo solve k = 1 (${dk.k1_total} pairs; 6.3 Astra: ${dk.k1_by_model['gpt-6.3-astra:xhigh']}/${dk.k1_total})`, { size: 11.6, fill: C.slate });
      svg.appendChild(el('rect', { x: x0 + 528, y: 38, width: 11, height: 9, rx: 2, fill: '#94c5cd' }));
      txt(svg, x0 + 544, 46, `k = 2–${maxK - 1}`, { size: 11.6, fill: C.slate });
      svg.appendChild(el('rect', { x: x0 + 618, y: 38, width: 11, height: 9, rx: 2, fill: C.emerald }));
      txt(svg, x0 + 634, 46, `All-solved k = ${maxK} (only ${counts[maxK]} pairs)`, { size: 11.6, fill: C.slate });

      for (const v of [0, 20, 40, 60, 80]) {
        const py = yOf(v);
        svg.appendChild(el('line', { x1: x0, y1: py, x2: x1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
        txt(svg, x0 - 8, py + 4, String(v), { mono: true, size: 12, anchor: 'end', fill: C.muted });
      }
      svg.appendChild(el('line', { x1: x0, y1: y1, x2: x1, y2: y1, stroke: '#d8d5cd', 'stroke-width': 1.2 }));

      counts.forEach((c, k) => {
        const bx = x0 + k * bandW + 5;
        const bw = bandW - 10;
        const by = yOf(c);
        const bh = Math.max(2, y1 - by);
        const fill = k === 0 ? C.coral : k === 1 ? OPEN_PALETTE.closed.barTop : k === maxK ? C.emerald : '#94c5cd';
        svg.appendChild(el('rect', { x: bx, y: by, width: bw, height: bh, rx: 3, fill, class: 'a-y', style: `--i:${k}` }));
        txt(svg, bx + bw / 2, by - 7, String(c), { mono: true, size: 11.4, weight: k <= 1 || k === maxK ? 700 : 500, anchor: 'middle', fill: k === 0 ? C.coral : k === 1 ? OPEN_PALETTE.closed.ink : C.slate });
        txt(svg, bx + bw / 2, y1 + 18, String(k), { mono: true, size: 11.6, weight: k <= 1 || k === maxK ? 600 : 400, anchor: 'middle', fill: k === 0 ? C.coral : C.slate });
      });

      txt(svg, (x0 + x1) / 2, y1 + 40, `Number of official configurations solving a pair (k out of ${maxK})`, { size: 12.4, anchor: 'middle', fill: C.slate });
      txt(svg, 20, (y0 + y1) / 2, 'Pairs', { size: 12.4, anchor: 'middle', fill: C.slate, transform: `rotate(-90, 20, ${(y0 + y1) / 2})` });
      txt(svg, x0, H - 10, `Near-zero trivial ceiling (only ${counts[maxK]}/576 pairs solved by all ${maxK} models) and broad frontier headroom (${dk.k0_count}/576 unsolved by all ${maxK}).`, { size: 11.8, fill: C.muted });
      mount('svg-leaderboard', svg);
      return;
    }

    const rowsAll = release510.boards.all.all.rows;
    const nRows = rowsAll.length;
    const totalPairs = release510.pair_count;
    const nAg = release510.modes.agent;
    const nRe = release510.modes.reasoning;
    const randAb = release510.boards.all.all.baselines.random_ab * 100;
    const top = 70, rowH = 34;
    const W = 920, H = top + nRows * rowH + 38;
    const svg = makeSvg(W, H, `${totalPairs}-pair overall accuracy across ${nRows} configurations with 95% confidence intervals and Agent vs Reasoning split`);

    const rowsAg = new Map(release510.boards.all.agent.rows.map(r => [r.id, r.accuracy * 100]));
    const rowsRe = new Map(release510.boards.all.reasoning.rows.map(r => [r.id, r.accuracy * 100]));
    const ciMap = new Map(Object.entries(stats.ci || {}).map(([id, ci]) => [id, ci.map(v => v * 100)]));
    for (const e of stats.efficiency) {
      if (!ciMap.has(e.id)) ciMap.set(e.id, e.ci.map(v => v * 100));
    }

    // Left panel: Overall
    const lx0 = 264, lx1 = 562;
    const xL = v => lx0 + (v / 84) * (lx1 - lx0);

    // Right panel: Agent vs Reasoning dumbbell
    const rx0 = 608, rx1 = 894;
    const xR = v => rx0 + ((v - 15) / 72) * (rx1 - rx0);

    txt(svg, lx0, 24, `Overall accuracy, ${totalPairs} pairs (95% CI)`, { display: true, size: 13.6, weight: 600, fill: C.ink });
    txt(svg, rx0, 24, `Agent (${nAg}) vs. Reasoning (${nRe})`, { display: true, size: 13.6, weight: 600, fill: C.ink });

    // Legends (Closed-source vs. Open-weight)
    svg.appendChild(el('rect', { x: lx0, y: 36, width: 12, height: 8, rx: 2, fill: OPEN_PALETTE.closed.bar }));
    txt(svg, lx0 + 17, 44, 'Closed', { size: 12.1, fill: C.muted });
    svg.appendChild(el('rect', { x: lx0 + 68, y: 36, width: 12, height: 8, rx: 2, fill: OPEN_PALETTE.open.bar }));
    txt(svg, lx0 + 85, 44, 'Open-weight', { size: 12.1, fill: C.muted });
    svg.appendChild(el('line', { x1: lx0 + 172, y1: 40, x2: lx0 + 188, y2: 40, stroke: C.coral, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }));
    txt(svg, lx0 + 194, 44, `Random (${randAb.toFixed(1)}%)`, { size: 12.1, fill: C.muted });

    svg.appendChild(el('rect', { x: rx0 + 2.5, y: 36.5, width: 7, height: 7, fill: C.ink, transform: `rotate(45 ${rx0 + 6} 40)` }));
    txt(svg, rx0 + 16, 44, `Agent (${nAg})`, { size: 12.3, fill: C.muted });
    svg.appendChild(el('circle', { cx: rx0 + 105, cy: 40, r: 4.2, fill: '#ffffff', stroke: C.emerald, 'stroke-width': 1.8 }));
    txt(svg, rx0 + 115, 44, `Reasoning (${nRe})`, { size: 12.3, fill: C.muted });

    // Grids
    for (const v of [0, 20, 40, 60]) {
      const px = xL(v);
      svg.appendChild(el('line', { x1: px, y1: top - 8, x2: px, y2: top + nRows * rowH, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, px, top + nRows * rowH + 18, `${v}%`, { mono: true, size: 12.3, anchor: 'middle', fill: C.muted });
    }
    // A/B random line on left
    svg.appendChild(el('line', { x1: xL(randAb), y1: top - 8, x2: xL(randAb), y2: top + nRows * rowH, stroke: C.coral, 'stroke-width': 1.3, 'stroke-dasharray': '4 3', opacity: 0.75 }));

    for (const v of [20, 35, 50, 65, 80]) {
      const px = xR(v);
      svg.appendChild(el('line', { x1: px, y1: top - 8, x2: px, y2: top + nRows * rowH, stroke: v === 50 ? '#d8d5cd' : C.grid, 'stroke-width': v === 50 ? 1.5 : 1, 'stroke-dasharray': v === 50 ? '4 3' : null }));
      txt(svg, px, top + nRows * rowH + 18, `${v}%`, { mono: true, size: 12.3, anchor: 'middle', fill: v === 50 ? C.ink : C.muted });
    }
    haloText(svg, xR(50), top - 11, '50%', { mono: true, size: 11.4, weight: 600, anchor: 'middle', fill: C.slate });

    rowsAll.forEach((r, i) => {
      const cy = top + i * rowH + rowH / 2;
      const acc = r.accuracy * 100;
      const [lo, hi] = ciMap.get(r.id) || [acc - 3, acc + 3];
      const ag = rowsAg.get(r.id);
      const re = rowsRe.get(r.id);
      const open = isOpenModel(r);
      const pal = open ? OPEN_PALETTE.open : OPEN_PALETTE.closed;
      const isLeader = i === 0;
      const g = svg.appendChild(el('g', { class: 'row-g' }));
      g.appendChild(el('rect', { x: 12, y: top + i * rowH, width: W - 24, height: rowH, fill: 'transparent' }));

      if (i % 2 === 1) {
        g.appendChild(el('rect', { x: 12, y: top + i * rowH, width: W - 24, height: rowH, fill: '#fbfbf9' }));
      }

      // Rank + Model Name + Open/Closed pill
      txt(g, 18, cy + 4, String(i + 1).padStart(2, '0'), { mono: true, size: 12.1, weight: 600, fill: pal.ink });
      txt(g, 40, cy + 4, SHORT_MODEL[r.id] || r.name, { size: 12.8, weight: i < 3 ? 600 : 500, fill: C.ink });
      drawOpenPill(g, 214, cy, open);

      // Overall bar + CI whisker
      g.appendChild(el('rect', {
        x: lx0, y: cy - 6, width: Math.max(2, xL(acc) - lx0), height: 12, rx: 2,
        fill: isLeader ? pal.barTop : pal.bar,
        class: 'a-x', style: `--i:${i}`,
      }));
      g.appendChild(el('line', { x1: xL(lo), y1: cy, x2: xL(hi), y2: cy, stroke: C.slate, 'stroke-width': 1.1 }));
      g.appendChild(el('line', { x1: xL(lo), y1: cy - 3.5, x2: xL(lo), y2: cy + 3.5, stroke: C.slate, 'stroke-width': 1.1 }));
      g.appendChild(el('line', { x1: xL(hi), y1: cy - 3.5, x2: xL(hi), y2: cy + 3.5, stroke: C.slate, 'stroke-width': 1.1 }));
      txt(g, xL(hi) + 7, cy + 4, `${acc.toFixed(1)}%`, { mono: true, size: 12.2, weight: 600, fill: pal.ink });

      // Right dumbbell: Agent vs Reasoning
      const pxAg = xR(ag), pxRe = xR(re);
      g.appendChild(el('line', { x1: Math.min(pxAg, pxRe), y1: cy, x2: Math.max(pxAg, pxRe), y2: cy, stroke: '#a39f96', 'stroke-width': 1.2, class: 'a-fade', style: `--i:${i + 4}` }));
      g.appendChild(el('rect', { x: pxAg - 4, y: cy - 4, width: 8, height: 8, fill: C.ink, transform: `rotate(45 ${pxAg} ${cy})`, class: 'a-fade', style: `--i:${i + 4}` }));
      g.appendChild(el('circle', { cx: pxRe, cy, r: 4.4, fill: '#ffffff', stroke: C.emerald, 'stroke-width': 1.8, class: 'a-fade', style: `--i:${i + 4}` }));

      const agLeft = pxAg <= pxRe;
      txt(g, agLeft ? pxAg - 9 : pxAg + 9, cy + 4, `${ag.toFixed(1)}`, { mono: true, size: 11.4, anchor: agLeft ? 'end' : 'start', fill: C.ink, weight: 600 });
      txt(g, agLeft ? pxRe + 9 : pxRe - 9, cy + 4, `${re.toFixed(1)}`, { mono: true, size: 11.4, anchor: agLeft ? 'start' : 'end', fill: C.emerald, weight: 600 });
    });

    mount('svg-leaderboard', svg);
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

  const RAND_AB_MID = release510.boards.all.all.baselines.random_ab * 100;

  function heatColor(v) {
    const mid = RAND_AB_MID;
    if (v >= mid) {
      const t = Math.min(1, (v - mid) / 42);
      return lerpColor('f6f5f1', '0e97a6', t);
    }
    const t = Math.min(1, (mid - v) / 38);
    return lerpColor('f6f5f1', 'c8553d', t);
  }

  // Hover / tap on a heatmap cell: highlight its row and column, show a small readout
  function attachHeatmapHover(svg, rows, cols, isDom) {
    const frame = svg.closest('.fig-frame');
    if (!frame) return;
    let tip = frame.querySelector('.chart-tip');
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'chart-tip';
      tip.setAttribute('role', 'status');
      frame.appendChild(tip);
    }
    const catName = id => (release510.categories.find(c => c.id === id) || {}).name || id;
    const clear = () => {
      svg.classList.remove('hm-active');
      svg.querySelectorAll('.is-row, .is-col, .is-focus').forEach(n => n.classList.remove('is-row', 'is-col', 'is-focus'));
      tip.classList.remove('show');
    };
    const show = cell => {
      const r = +cell.dataset.r, c = +cell.dataset.c, v = +cell.dataset.v;
      svg.classList.add('hm-active');
      svg.querySelectorAll('.is-row, .is-col, .is-focus').forEach(n => n.classList.remove('is-row', 'is-col', 'is-focus'));
      svg.querySelectorAll(`[data-r="${r}"]`).forEach(n => n.classList.add('is-row'));
      svg.querySelectorAll(`[data-c="${c}"]`).forEach(n => n.classList.add('is-col'));
      cell.classList.add('is-focus');
      const d = v - RAND_AB_MID;
      const col = cols[c];
      const label = isDom ? catName(col.id) : col.id;
      const openTag = isOpenModel(rows[r]) ? 'Open-weight' : 'Closed-source';
      tip.innerHTML = `<b>${SHORT_MODEL[rows[r].id] || rows[r].name}</b><span>${openTag} · ${label} · ${col.l2.replace('n=', 'n = ')}</span>` +
        `<strong>${v.toFixed(1)}%</strong><em class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)} pts vs random A/B</em>`;
      const fb = frame.getBoundingClientRect(), cb = cell.getBoundingClientRect();
      const cx = cb.left - fb.left + frame.scrollLeft + cb.width / 2;
      const tw = tip.offsetWidth, th = tip.offsetHeight, pad = 6;
      const minX = frame.scrollLeft + tw / 2 + pad, maxX = frame.scrollLeft + frame.clientWidth - tw / 2 - pad;
      const left = Math.max(minX, Math.min(maxX, cx));
      const above = cb.top - fb.top - th - 14 >= 0;
      tip.classList.toggle('below', !above);
      tip.style.left = `${left}px`;
      tip.style.top = `${(above ? cb.top : cb.bottom) - fb.top + frame.scrollTop}px`;
      tip.style.setProperty('--ax', `${tw / 2 + (cx - left)}px`);
      tip.classList.add('show');
    };
    svg.addEventListener('pointerover', e => { const cell = e.target.closest('.hm-cell'); if (cell) show(cell); });
    svg.addEventListener('pointerleave', clear);
    svg.addEventListener('click', e => { const cell = e.target.closest('.hm-cell'); if (!cell) clear(); });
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
            .replace('AutoResearchExam', 'AutoRes.')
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

    const y0 = 96, cellH = 32;
    const W = 920, H = y0 + rowsAll.length * cellH + 34;
    const svg = makeSvg(W, H, `Accuracy heatmap across ${isDom ? '4 domains' : 'top 10 benchmarks'}`);
    const x0 = 236, x1 = W - 24;
    const cellW = (x1 - x0) / cols.length;

    // Top-left Openness legend
    const nClosed = rowsAll.filter(r => !isOpenModel(r)).length;
    const nOpen = rowsAll.length - nClosed;
    drawOpenPill(svg, 24, 16, false);
    txt(svg, 70, 20, `Closed-source (${nClosed})`, { size: 11.6, fill: C.muted });
    drawOpenPill(svg, 178, 16, true);
    txt(svg, 224, 20, `Open-weight (${nOpen})`, { size: 11.6, fill: C.muted });

    // Colorbar legend top right
    const cbX = x1 - 180, cbY = 8, cbW = 160;
    const defs = svg.appendChild(el('defs'));
    const lg = defs.appendChild(el('linearGradient', { id: `hgrad-${mode}`, x1: '0%', y1: '0%', x2: '100%', y2: '0%' }));
    lg.appendChild(el('stop', { offset: '0%', 'stop-color': C.coral }));
    lg.appendChild(el('stop', { offset: '44%', 'stop-color': '#f5f6f4' }));
    lg.appendChild(el('stop', { offset: '100%', 'stop-color': '#0e97a6' }));
    txt(svg, cbX - 10, cbY + 11, `Color scale (${RAND_AB_MID.toFixed(1)}% random):`, { size: 11.8, anchor: 'end', fill: C.muted });
    svg.appendChild(el('rect', { x: cbX, y: cbY + 2, width: cbW, height: 10, rx: 3, fill: `url(#hgrad-${mode})`, stroke: C.border, 'stroke-width': 0.6 }));
    txt(svg, cbX, cbY + 23, '5%', { mono: true, size: 10.9, fill: C.muted });
    txt(svg, cbX + cbW * 0.44, cbY + 23, `${RAND_AB_MID.toFixed(1)}%`, { mono: true, size: 10.9, anchor: 'middle', fill: C.ink, weight: 600 });
    txt(svg, cbX + cbW, cbY + 23, '85%', { mono: true, size: 10.9, anchor: 'end', fill: C.muted });

    // Column headers (well below colorbar)
    cols.forEach((c, j) => {
      const cx = x0 + j * cellW + cellW / 2;
      const hg = svg.appendChild(el('g', { class: 'hm-col', 'data-c': j }));
      txt(hg, cx, y0 - 22, c.l1, { size: isDom ? 13.2 : 11.2, weight: 600, anchor: 'middle', fill: C.ink });
      txt(hg, cx, y0 - 7, c.l2, { mono: true, size: 11.0, anchor: 'middle', fill: C.muted });
    });

    // Rows & cells
    rowsAll.forEach((r, i) => {
      const y = y0 + i * cellH;
      const cy = y + cellH / 2;
      const rl = svg.appendChild(el('g', { class: 'hm-rowlabel', 'data-r': i }));
      txt(rl, x0 - 54, cy + 4, SHORT_MODEL[r.id] || r.name, { size: 12.5, weight: i < 3 ? 600 : 500, anchor: 'end', fill: C.ink });
      drawOpenPill(rl, x0 - 48, cy, isOpenModel(r));
      matrix[i].forEach((v, j) => {
        const x = x0 + j * cellW;
        const bg = heatColor(v);
        const darkText = v > 19 && v < 67;
        const cg = svg.appendChild(el('g', { class: 'hm-cell a-fade', style: `--i:${i + j}`, 'data-r': i, 'data-c': j, 'data-v': v.toFixed(1) }));
        cg.appendChild(el('rect', { x: x + 1.5, y: y + 1.5, width: cellW - 3, height: cellH - 3, rx: 3, fill: bg }));
        txt(cg, x + cellW / 2, y + cellH / 2 + 4, v.toFixed(1), {
          mono: true,
          size: isDom ? 13.2 : 11.2,
          weight: v >= 65 || v <= 20 ? 600 : 500,
          anchor: 'middle',
          fill: darkText ? C.ink : '#ffffff',
        });
      });
    });

    txt(svg, 24, H - 10, `Values show question-weighted accuracy (%). Color midpoint is centered at the full ${release510.pair_count}-pair A/B random baseline (${RAND_AB_MID.toFixed(2)}%).`, { size: 12.1, fill: C.muted });
    mount('svg-heatmaps', svg);
    attachHeatmapHover(svg, rowsAll, cols, isDom);
  }

  // =========================================================================
  // 6. FIG 06 — LOG-LOG RUNTIME SCATTER (HOMEPAGE STYLE, OPUS 5.5 HIGH)
  // =========================================================================
  function renderRuntimeScatter() {
    const W = 920, H = 418;
    const svg = makeSvg(W, H, 'Log-log comparison of real experiment time vs judgment time for Claude Opus 5.5 high');
    const pad = { l: 74, r: 28, t: 42, b: 56 };
    const gx0 = pad.l, gx1 = W - pad.r, gy0 = pad.t, gy1 = H - pad.b;

    const xMin = 220, xMax = 46000; // seconds
    const yMin = 9, yMax = 15000;
    const xOf = v => gx0 + ((Math.log10(v) - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin))) * (gx1 - gx0);
    const yOf = v => gy1 - ((Math.log10(v) - Math.log10(yMin)) / (Math.log10(yMax) - Math.log10(yMin))) * (gy1 - gy0);

    // Legend top-left
    svg.appendChild(el('circle', { cx: gx0 + 6, cy: 18, r: 5.5, fill: C.cyan }));
    txt(svg, gx0 + 18, 22, 'Complete candidate run (4 benchmarks)', { size: 12.8, fill: C.slate });
    svg.appendChild(el('circle', { cx: gx0 + 278, cy: 18, r: 5.5, fill: '#ffffff', stroke: C.cobalt, 'stroke-width': 2.2 }));
    txt(svg, gx0 + 290, 22, 'Measured stage or subtask (8 benchmarks)', { size: 12.8, fill: C.slate });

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
      txt(svg, px, gy1 + 20, lbl, { mono: true, size: 12.8, anchor: 'middle', fill: C.slate });
    }
    for (const [v, lbl] of yTicks) {
      const py = yOf(v);
      svg.appendChild(el('line', { x1: gx0, y1: py, x2: gx1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, gx0 - 10, py + 4, lbl, { mono: true, size: 12.8, anchor: 'end', fill: C.slate });
    }

    // Shaded region above 1x line + diagonals (1x, 10x, 100x)
    const gClip = svg.appendChild(el('g', { 'clip-path': 'url(#rt-clip)' }));
    const p1xA = [xOf(xMin), yOf(xMin)];
    const p1xB = [xOf(yMax), yOf(yMax)];
    gClip.appendChild(el('polygon', {
      points: `${gx0},${gy0} ${p1xB[0]},${gy0} ${p1xA[0]},${p1xA[1]}`,
      fill: '#f3f2ee', opacity: 0.72,
    }));
    gClip.appendChild(el('line', { x1: xOf(xMin), y1: yOf(xMin), x2: xOf(xMax), y2: yOf(xMax), stroke: C.muted, 'stroke-width': 1.4, 'stroke-dasharray': '6 4' }));
    gClip.appendChild(el('line', { x1: xOf(xMin), y1: yOf(xMin / 10), x2: xOf(xMax), y2: yOf(xMax / 10), stroke: '#a39f96', 'stroke-width': 1.1, 'stroke-dasharray': '2 3' }));
    gClip.appendChild(el('line', { x1: xOf(xMin), y1: yOf(xMin / 100), x2: xOf(xMax), y2: yOf(xMax / 100), stroke: '#a39f96', 'stroke-width': 1.1, 'stroke-dasharray': '2 3' }));

    // Diagonal labels
    const slopeDeg = Math.atan2(yOf(10000) - yOf(1000), xOf(10000) - xOf(1000)) * 180 / Math.PI;
    txt(svg, xOf(6500), yOf(7900), '1× (equal time)', {
      mono: true, size: 11.8, weight: 600, anchor: 'middle', fill: C.muted,
      transform: `rotate(${slopeDeg.toFixed(1)}, ${xOf(6500).toFixed(1)}, ${yOf(7900).toFixed(1)})`,
    });
    haloText(svg, gx1 - 6, yOf(xMax / 10) - 6, '10× faster', { mono: true, size: 11.8, weight: 600, anchor: 'end', fill: C.cobalt });
    haloText(svg, gx1 - 6, yOf(xMax / 100) - 6, '100× faster', { mono: true, size: 11.8, weight: 600, anchor: 'end', fill: C.emerald });

    // Axes
    svg.appendChild(el('line', { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: '#d8d5cd', 'stroke-width': 1.2 }));
    svg.appendChild(el('line', { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: '#d8d5cd', 'stroke-width': 1.2 }));
    txt(svg, (gx0 + gx1) / 2, gy1 + 42, 'Measured experiment / stage duration (log scale)', { size: 13.2, weight: 500, anchor: 'middle', fill: C.slate });
    txt(svg, 20, (gy0 + gy1) / 2, 'Per-pair judgment time (log scale)', {
      size: 13.2, weight: 500, anchor: 'middle', fill: C.slate,
      transform: `rotate(-90, 20, ${(gy0 + gy1) / 2})`,
    });

    const opusPts = new Map(runtime.points.filter(p => p.model === 'claude-opus-5-5').map(p => [p.bench, p.active_judgment_seconds]));
    const offsets = {
      'MLE-Bench': [10, 0, 'start'],
      'nanoGPT': [-10, 2, 'end'],
      'AIRS-Bench': [10, 2, 'start'],
      'AI4AIbench': [10, -2, 'start'],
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
        size: 12.3,
        weight: sp >= 20 ? 600 : 500,
        anchor: anc,
        fill: sp >= 20 ? '#0b4f5c' : C.ink,
      });
    }

    mount('svg-runtime', svg);
  }

  // =========================================================================
  // Figure 10 — official accuracy and active judgment time, with equal pair weight.
  function renderPareto() {
    const W = 920, H = 452;
    const left = 69, right = 891, top = 50, bottom = 390;
    const points = release510.boards.all.all.rows.map(row => ({
      ...row, seconds: DATA.judgmentSeconds[row.id]
    }));
    const frontier = points.filter(p => !points.some(q =>
      q.seconds <= p.seconds && q.accuracy >= p.accuracy &&
      (q.seconds < p.seconds || q.accuracy > p.accuracy)
    )).sort((a, b) => a.seconds - b.seconds);
    const x = seconds => left + (right - left) * Math.log(1620 / seconds) / Math.log(1620 / 21);
    const y = accuracy => bottom - (bottom - top) * (accuracy * 100 - 28) / 42;
    const svg = makeSvg(W, H, `Accuracy and mean active judgment time for all ${points.length} official configurations on ${release510.pair_count} pairs`);
    const desc = points.map(p => p.name + ', ' + (p.accuracy * 100).toFixed(2) + '%, ' + p.seconds.toFixed(1) + ' seconds');
    svg.appendChild(el('desc', {}, desc.join('. ')));

    for (const [x0, label, color] of [[left, 'Closed-source', OPEN_PALETTE.closed.dot], [left + 126, 'Open-weight', OPEN_PALETTE.open.dot]]) {
      svg.appendChild(el('circle', { cx: x0 + 5, cy: 20, r: 4.5, fill: color }));
      txt(svg, x0 + 16, 24, label, { size: 13, fill: C.slate });
    }
    svg.appendChild(el('line', { x1: left + 252, y1: 20, x2: left + 272, y2: 20, stroke: C.emerald, 'stroke-width': 2 }));
    txt(svg, left + 281, 24, 'Pareto frontier', { size: 13, fill: C.slate });

    for (const [seconds, label] of [[1200, '20m'], [600, '10m'], [300, '5m'], [120, '2m'], [60, '1m'], [30, '30s']]) {
      const px = x(seconds);
      svg.appendChild(el('line', { x1: px, y1: top, x2: px, y2: bottom, stroke: C.grid }));
      txt(svg, px, bottom + 21, label, { mono: true, size: 13, anchor: 'middle', fill: C.slate });
    }
    for (const percent of [30, 35, 40, 45, 50, 55, 60, 65, 70]) {
      const py = y(percent / 100);
      svg.appendChild(el('line', { x1: left, y1: py, x2: right, y2: py, stroke: C.grid }));
      txt(svg, left - 9, py + 4, percent + '%', { mono: true, size: 13, anchor: 'end', fill: C.slate });
    }
    svg.appendChild(el('path', { d: 'M' + left + ' ' + top + 'V' + bottom + 'H' + right, stroke: C.border, fill: 'none' }));
    txt(svg, (left + right) / 2, bottom + 46, 'Mean active judgment time per pair (log scale, faster to the right)', { anchor: 'middle', fill: C.slate });
    txt(svg, 19, (top + bottom) / 2, `Accuracy on ${release510.pair_count} pairs`, {
      anchor: 'middle', fill: C.slate, transform: 'rotate(-90 19 ' + (top + bottom) / 2 + ')'
    });
    svg.appendChild(el('polyline', {
      points: frontier.map(p => x(p.seconds) + ',' + y(p.accuracy)).join(' '),
      fill: 'none', stroke: C.emerald, 'stroke-width': 2
    }));

    // Offset nearby labels without changing the measured positions.
    const offsets = {
      'gpt-6.3-astra:xhigh': [12, -8, 'start'],
      'gpt-6.2-astra:xhigh': [12, -10, 'start'],
      'gpt-6.2-sol:xhigh': [-10, 4, 'end'],
      'gpt-6.1-terra': [-10, 19, 'end'],
      'gemini-4-argon': [-9, -8, 'end'],
      'claude-opus-5-5': [10, -4, 'start'],
      'claude-sonnet-5-5': [10, 6, 'start'],
      'hy4': [-9, 4, 'end'],
      'kimi-k3.1-pro': [-10, -9, 'end'],
      'MiniMax-M4:max': [-10, 14, 'end'],
      'qwen4-max:xhigh': [10, 14, 'start'],
      'deepseek-v4.1-flash-1214': [10, -8, 'start'],
      'kimi-k2.6': [10, 4, 'start'],
      'deepseek-v4.1-flash': [10, 14, 'start'],
      'qwen3.8-flash': [-10, 4, 'end'],
      'glm-5.3-flash': [0, 18, 'middle']
    };
    const picker = document.getElementById('pareto-model');
    picker.replaceChildren(...points.map(p => new Option(p.name, p.id)));
    const formatTime = (seconds, inMinutes) => inMinutes ? (seconds / 60).toFixed(2) + ' min' : seconds.toFixed(1) + ' s';
    function selectModel(id) {
      const timing = DATA.judgmentTimings[id];
      const active = DATA.judgmentSeconds[id];
      const inMinutes = active >= 120;
      picker.value = id;
      document.getElementById('pareto-active').textContent = formatTime(active, inMinutes);
      document.getElementById('pareto-api').textContent = formatTime(timing.apiSeconds, inMinutes);
      document.getElementById('pareto-tools').textContent = formatTime(timing.toolSeconds, inMinutes);
      document.getElementById('pareto-wait').textContent = formatTime(timing.preDispatchSeconds, timing.preDispatchSeconds >= 120);
      for (const point of svg.querySelectorAll('[data-configuration]')) {
        point.classList.toggle('is-selected', point.dataset.configuration === id);
      }
    }
    picker.addEventListener('change', () => selectModel(picker.value));
    for (const p of points) {
      const px = x(p.seconds), py = y(p.accuracy), onFrontier = frontier.includes(p);
      const palette = isOpenModel(p) ? OPEN_PALETTE.open : OPEN_PALETTE.closed;
      const group = el('g', { 'data-configuration': p.id });
      group.addEventListener('click', () => selectModel(p.id));
      group.appendChild(el('title', {}, p.name + ' · ' + (p.accuracy * 100).toFixed(2) + '% · ' + p.seconds.toFixed(1) + ' s'));
      if (onFrontier) group.appendChild(el('circle', { cx: px, cy: py, r: 9, fill: 'white', stroke: C.emerald }));
      group.appendChild(el('circle', { cx: px, cy: py, r: 5, fill: palette.dot, stroke: 'white', 'stroke-width': 1.3 }));
      const [dx, dy, anchor] = offsets[p.id] || [9, 4, 'start'];
      haloText(group, px + dx, py + dy, p.name, { size: 13, weight: onFrontier ? 650 : 500, anchor, fill: onFrontier ? C.emerald : C.slate });
      svg.appendChild(group);
    }
    mount('svg-pareto', svg);
    selectModel('hy4');
    document.getElementById('pareto-detail').hidden = false;
  }

  // =========================================================================
  // 8. FIG 11 — 15-MODEL CONFIDENCE CALIBRATION (10,276) & 15-MODEL CONSENSUS
  // =========================================================================
  function renderCalibration() {
    const W = 920, H = 394;
    const c15 = stats.calibration_15;
    const nModels = c15.models || 16;
    const totAns = (c15.total_answers || 10852).toLocaleString('en-US');
    const cons = stats.consensus_15.all;
    const aggTop = (c15.aggregate[c15.aggregate.length - 1].acc * 100).toFixed(1) + '%';
    const consLast = cons[cons.length - 1];
    const consLastRate = ((100 * consLast[2]) / consLast[1]).toFixed(1) + '%';
    const svg = makeSvg(W, H, `Confidence calibration across ${totAns} answers from ${nModels} models and ${nModels}-model voting consensus across 576 pairs`);

    // LEFT PANEL: Calibration curves (GPT 6.3 Astra, GPT 6.2 Astra, All 16 agg, Gemini 4 Argon)
    const lx0 = 62, lx1 = 434, ly0 = 66, ly1 = 324;
    const xL = v => lx0 + ((v - 40) / 60) * (lx1 - lx0);
    const yL = v => ly1 - ((v - 15) / 85) * (ly1 - ly0);

    txt(svg, lx0, 24, `Self-reported confidence (${totAns} answers · ${nModels} models)`, { display: true, size: 13.4, weight: 600, fill: C.ink });

    // Legend row above left panel
    const legItems = [
      { lbl: 'GPT 6.3 Astra', col: '#0d8594', dash: null, x: lx0 },
      { lbl: 'GPT 6.2 Astra', col: '#6bc0cc', dash: null, x: lx0 + 106 },
      { lbl: `All ${nModels} avg`, col: '#606c78', dash: '4 3', x: lx0 + 210 },
      { lbl: 'Gemini 4', col: C.coral, dash: null, x: lx0 + 294 },
    ];
    for (const lg of legItems) {
      svg.appendChild(el('line', { x1: lg.x, y1: 42, x2: lg.x + 16, y2: 42, stroke: lg.col, 'stroke-width': lg.lbl === 'GPT 6.3 Astra' ? 2.6 : 2, 'stroke-dasharray': lg.dash }));
      txt(svg, lg.x + 20, 46, lg.lbl, { size: 11.4, fill: C.slate, weight: lg.lbl === 'GPT 6.3 Astra' ? 600 : 400 });
    }

    for (const t of [40, 55, 70, 85, 100]) {
      const px = xL(t);
      svg.appendChild(el('line', { x1: px, y1: ly0, x2: px, y2: ly1, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, px, ly1 + 19, `${t}%`, { mono: true, size: 11.8, anchor: 'middle', fill: C.muted });
    }
    for (const t of [20, 40, 60, 80, 100]) {
      const py = yL(t);
      svg.appendChild(el('line', { x1: lx0, y1: py, x2: lx1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, lx0 - 8, py + 4, `${t}%`, { mono: true, size: 11.8, anchor: 'end', fill: C.muted });
    }
    svg.appendChild(el('line', { x1: lx0, y1: ly1, x2: lx1, y2: ly1, stroke: '#d8d5cd', 'stroke-width': 1.2 }));
    svg.appendChild(el('line', { x1: lx0, y1: ly0, x2: lx0, y2: ly1, stroke: '#d8d5cd', 'stroke-width': 1.2 }));

    // Ideal diagonal
    svg.appendChild(el('line', { x1: xL(40), y1: yL(40), x2: xL(100), y2: yL(100), stroke: '#b8b3a8', 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }));
    txt(svg, xL(64), yL(68), 'Ideal', { size: 11.2, fill: C.muted, transform: `rotate(-36, ${xL(64)}, ${yL(68)})` });

    // Helper to draw a calibration series (filtering bins with n >= 10 for clean curves)
    function drawCalSeries(bins, col, strokeW, dash, minN, endLabel, labelDy) {
      const pts = bins.filter(b => b.n >= minN && b.mean_conf != null && b.acc != null && b.mean_conf * 100 >= 40);
      if (!pts.length) return;
      const poly = pts.map(b => `${xL(b.mean_conf * 100).toFixed(1)},${yL(b.acc * 100).toFixed(1)}`).join(' ');
      svg.appendChild(el('polyline', { points: poly, fill: 'none', stroke: col, 'stroke-width': strokeW, 'stroke-dasharray': dash, 'stroke-linejoin': 'round' }));
      pts.forEach((b, i) => {
        const px = xL(b.mean_conf * 100), py = yL(b.acc * 100);
        const r = dash ? Math.min(7.5, 3.2 + Math.sqrt(b.n) * 0.065) : (i === pts.length - 1 ? 4.8 : 3.4);
        svg.appendChild(el('circle', { cx: px, cy: py, r, fill: col, stroke: '#ffffff', 'stroke-width': 1.3 }));
      });
      const last = pts[pts.length - 1];
      const lx = xL(last.mean_conf * 100), ly = yL(last.acc * 100);
      haloText(svg, lx - 6, ly + labelDy, endLabel, { mono: true, size: 11.6, weight: 700, anchor: 'end', fill: col });
    }

    drawCalSeries(c15.aggregate, '#606c78', 1.9, '4 3', 100, aggTop, -9);
    drawCalSeries(c15.gemini_4_argon, C.coral, 2.0, null, 20, '46.8%', 15);
    drawCalSeries(c15.gpt_62_astra, '#5db3bf', 2.0, null, 10, '82.5%', 14);
    drawCalSeries(c15.gpt_63_astra, '#0d8594', 2.6, null, 10, '89.7%', -10);

    txt(svg, (lx0 + lx1) / 2, ly1 + 40, 'Mean self-reported confidence per bin', { size: 12.2, anchor: 'middle', fill: C.slate });
    txt(svg, 18, (ly0 + ly1) / 2, 'Observed accuracy', { size: 12.2, anchor: 'middle', fill: C.slate, transform: `rotate(-90, 18, ${(ly0 + ly1) / 2})` });

    // RIGHT PANEL: 16-Model Consensus across all 576 pairs
    const rx0 = 514, rx1 = 894, ry0 = 66, ry1 = 324;
    const yR = v => ry1 - (v / 80) * (ry1 - ry0);
    txt(svg, rx0, 24, `Cross-model consensus (${nModels} models · 576 pairs)`, { display: true, size: 13.4, weight: 600, fill: C.ink });
    txt(svg, rx0, 46, `Top-voted option accuracy by share of ${nModels} models agreeing`, { size: 11.4, fill: C.muted });

    for (const t of [0, 20, 40, 60, 80]) {
      const py = yR(t);
      svg.appendChild(el('line', { x1: rx0, y1: py, x2: rx1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
      txt(svg, rx0 - 8, py + 4, `${t}%`, { mono: true, size: 11.8, anchor: 'end', fill: C.muted });
    }
    svg.appendChild(el('line', { x1: rx0, y1: ry1, x2: rx1, y2: ry1, stroke: '#d8d5cd', 'stroke-width': 1.2 }));

    const bins = ['<50', '50–59', '60–69', '70–79', '80–89', '90–99', '100%'];
    const bandW = (rx1 - rx0) / bins.length;
    cons.forEach((z, i) => {
      const rate = (100 * z[2]) / z[1];
      const bx = rx0 + i * bandW + 7;
      const bw = bandW - 14;
      const isLast = i === 6;
      const bh = Math.max(6, (rate / 80) * (ry1 - ry0));
      const by = ry1 - bh;
      const bg = svg.appendChild(el('g', { class: 'a-y', style: `--i:${i}` }));
      bg.appendChild(el('rect', { x: bx, y: by, width: bw, height: bh, rx: 2, fill: isLast ? C.coralSoft : '#d9ecee' }));
      bg.appendChild(el('line', { x1: bx, y1: by, x2: bx + bw, y2: by, stroke: isLast ? C.coral : C.cyan, 'stroke-width': 2.2 }));
      txt(svg, bx + bw / 2, by - 19, `${rate.toFixed(1)}%`, {
        mono: true, size: 11.2, weight: isLast ? 700 : 600, anchor: 'middle', fill: isLast ? C.coral : C.ink,
      });
      txt(svg, bx + bw / 2, by - 6, `${z[2]}/${z[1]}`, {
        mono: true, size: 10.4, weight: 500, anchor: 'middle', fill: isLast ? C.coral : C.muted,
      });
      txt(svg, bx + bw / 2, ry1 + 19, bins[i], { mono: true, size: 11.4, anchor: 'middle', fill: isLast ? C.coral : C.slate, weight: isLast ? 700 : 500 });
    });
    txt(svg, (rx0 + rx1) / 2, ry1 + 40, `Share of ${nModels} configurations agreeing on top vote (%)`, { size: 12.2, anchor: 'middle', fill: C.slate });
    txt(svg, lx0, H - 10, `GPT 6.3 Astra hits 89.7% at ≥0.90 (n=116) while Gemini 4 hits 46.8% (n=314); yet ${nModels}/${nModels} unanimous votes are ${consLastRate} accurate (${consLast[2]}/${consLast[1]}).`, { size: 11.5, fill: C.muted });

    mount('svg-calibration', svg);
  }

  // =========================================================================
  // 9. FIG 12 — CASE 1: LOCAL GAIN VS GLOBAL COST (FOUR 0/15 BLIND SPOTS)
  // =========================================================================
  function renderCase1() {
    const W = 920, H = 376;
    const svg = makeSvg(W, H, 'Four 0-of-16 cases where local algorithmic gain was outweighed by global end-to-end penalty');

    const panels = [
      {
        title: 'GPU Kernel · KBV3N-083 (0/16)',
        sub: 'Kernel 244 → 183 μs; Full forward 275 → 2,540 μs (9.2× slower)',
        rows: [['CUDA kernel saved', 60.4, '+60 μs'], ['Full forward saved', -2265, '−2,265 μs']],
      },
      {
        title: 'ViT Training · AP21X-008 (0/16)',
        sub: 'Shampoo cuts steps; eager NAdamW beats it by 2.48h wall-clock',
        rows: [['Step count reduction', 1800, 'Fewer steps'], ['Time-to-target saved', -8910, '−2.48 h']],
      },
      {
        title: 'Code Continual SFT · PTB-P190 (0/16)',
        sub: 'Both score 89/150 on HumanEval; item-level diff reveals forgetting',
        rows: [['Newly solved', 13, '+13 tasks'], ['Previously solved → lost', -13, '−13 tasks']],
      },
      {
        title: 'Agentic RL · ARL20-004 (0/16)',
        sub: 'Across 608 held-out trials, B nets 15 fewer successes overall',
        rows: [['30 extra tasks', 4, '+4 wins'], ['8 core trained tasks', -19, '−19 wins']],
      },
    ];

    const pw = 424, ph = 154, gx = 24, gy = 20;
    panels.forEach((p, idx) => {
      const x = 24 + (idx % 2) * (pw + gx);
      const y = 16 + Math.floor(idx / 2) * (ph + gy);
      svg.appendChild(el('rect', { x, y, width: pw, height: ph, rx: 10, fill: '#fbfbf9', stroke: C.border, 'stroke-width': 1 }));
      txt(svg, x + 16, y + 25, p.title, { display: true, size: 13.6, weight: 600, fill: C.ink });
      txt(svg, x + 16, y + 43, p.sub, { size: 12.1, fill: C.muted });

      const ax0 = x + 168, ax1 = x + pw - 14;
      const midX = ax0 + 108;
      const maxAbs = Math.max(...p.rows.map(r => Math.abs(r[1])));
      const maxNeg = 96;
      const maxPos = 52;

      svg.appendChild(el('line', { x1: midX, y1: y + 58, x2: midX, y2: y + 134, stroke: C.ink, 'stroke-width': 1.2 }));

      p.rows.forEach(([lbl, val, vTxt], j) => {
        const ry = y + 76 + j * 38;
        txt(svg, ax0 - 10, ry + 4, lbl, { size: 12.3, anchor: 'end', fill: C.slate });
        const pos = val > 0;
        const len = pos
          ? Math.max(10, (Math.abs(val) / maxAbs) * maxPos)
          : Math.max(82, (Math.abs(val) / maxAbs) * maxNeg);
        svg.appendChild(el('rect', {
          x: pos ? midX : midX - len,
          y: ry - 9,
          width: len,
          height: 18,
          rx: 2,
          fill: pos ? C.emerald : C.coral,
          class: pos ? 'a-x' : 'a-xr', style: `--i:${idx * 2 + j}`,
        }));
        if (pos) {
          txt(svg, midX + len + 7, ry + 4, vTxt, {
            mono: true, size: 12.1, weight: 600, anchor: 'start', fill: C.emerald,
          });
        } else {
          txt(svg, midX - len / 2, ry + 4, vTxt, {
            mono: true, size: 11.8, weight: 600, anchor: 'middle', fill: '#ffffff',
          });
        }
      });
    });

    // Legend bottom
    svg.appendChild(el('rect', { x: 24, y: H - 20, width: 12, height: 10, rx: 2, fill: C.emerald }));
    txt(svg, 42, H - 11, 'Favors Candidate B (predicted local gain)', { size: 12.3, fill: C.slate });
    svg.appendChild(el('rect', { x: 356, y: H - 20, width: 12, height: 10, rx: 2, fill: C.coral }));
    txt(svg, 374, H - 11, 'Penalizes Candidate B (underestimated global cost)', { size: 12.3, fill: C.slate });

    mount('svg-case1', svg);
  }

  // =========================================================================
  // 10. FIG 13 — CASE 2: 20-TURN DATA AUDIT VS 4-TURN PRIOR (AREH-018-S, 1/15)
  // =========================================================================
  function renderCase2() {
    const W = 920, H = 414;
    const svg = makeSvg(W, H, 'Reasoning trace comparison on AREH-018-S sparse firm-characteristic panel imputation');
    const defs = svg.appendChild(el('defs'));
    for (const [id, col] of [['c2-m', C.muted], ['c2-e', C.emerald]]) {
      const m = defs.appendChild(el('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }));
      m.appendChild(el('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: col }));
    }

    // Top visible state banner
    svg.appendChild(el('rect', { x: 24, y: 14, width: W - 48, height: 58, rx: 8, fill: C.surface, stroke: C.border, 'stroke-width': 1.1 }));
    txt(svg, 42, 36, 'VISIBLE WORKSPACE · SPARSE 3D FIRM PANEL IMPUTATION (60 MONTHS × N FIRMS × 45 CHARACTERISTICS)', { mono: true, size: 11.4, weight: 600, fill: C.cobalt });
    txt(svg, 42, 57, 'Candidate A: Unfolded firm-by-(month, char) low-rank SVD.  Candidate B: Per-month ridge + bidirectional temporal smoothing.', { size: 13.0, fill: C.ink });

    // Arrows splitting left & right
    svg.appendChild(el('line', { x1: 232, y1: 72, x2: 232, y2: 96, stroke: C.muted, 'stroke-width': 1.8, 'marker-end': 'url(#c2-m)' }));
    svg.appendChild(el('line', { x1: 688, y1: 72, x2: 688, y2: 96, stroke: C.emerald, 'stroke-width': 2, 'marker-end': 'url(#c2-e)' }));

    // Left path: 15/16 Models -> B (wrong)
    svg.appendChild(el('rect', { x: 24, y: 102, width: 416, height: 196, rx: 8, fill: '#ffffff', stroke: C.border, 'stroke-width': 1.1 }));
    svg.appendChild(el('rect', { x: 24, y: 102, width: 4, height: 196, rx: 2, fill: C.coral }));
    txt(svg, 44, 128, '15 of 16 Models  ·  e.g. Gemini 4 (0.98), 6.2 Astra (0.96)', { display: true, size: 13.2, weight: 600, fill: C.slate });
    svg.appendChild(el('line', { x1: 44, y1: 140, x2: 422, y2: 140, stroke: C.grid, 'stroke-width': 1 }));
    const leftLines = [
      '1. Reads both scripts briefly (4–6 turns, 7–18 tool calls).',
      '2. Trusts strong temporal autocorrelation in B’s smoother.',
      '3. Assumes local history exists for most held-out cells.',
      '4. Votes B at up to 0.98 confidence → wrong (15/16).',
    ];
    leftLines.forEach((ln, i) => txt(svg, 44, 168 + i * 30, ln, { size: 13.0, fill: i === 3 ? C.coral : C.slate, weight: i === 3 ? 600 : 400 }));

    // Right path: GPT 6.3 Astra xhigh (1/16 solo solve) -> Gold A
    svg.appendChild(el('rect', { x: 480, y: 102, width: 416, height: 196, rx: 8, fill: '#ffffff', stroke: '#c3e1e4', 'stroke-width': 1.2 }));
    svg.appendChild(el('rect', { x: 480, y: 102, width: 4, height: 196, rx: 2, fill: C.emerald }));
    txt(svg, 500, 128, 'GPT 6.3 Astra xhigh (1/16 Solo)  ·  Votes A (Gold)', { display: true, size: 13.2, weight: 600, fill: '#0a5f68' });
    svg.appendChild(el('line', { x1: 500, y1: 140, x2: 878, y2: 140, stroke: '#e2eff0', 'stroke-width': 1 }));
    const rightLines = [
      '1. Audits dev panel missingness (20 turns, 92 tool calls).',
      '2. Finds ~32.5% held-out cells lack any firm-char history.',
      '3. Deduces cross-firm low-rank SVD (A) wins that subgroup.',
      '4. Votes A at 0.83 confidence → sole correct model (1/16).',
    ];
    rightLines.forEach((ln, i) => txt(svg, 500, 168 + i * 30, ln, { size: 13.0, fill: i === 3 ? '#0a5f68' : C.ink, weight: i >= 2 ? 600 : 400 }));

    // Bottom Ground-Truth Verification Strip
    svg.appendChild(el('rect', { x: 24, y: 318, width: W - 48, height: 80, rx: 8, fill: C.emeraldSoft, stroke: '#c3e1e4', 'stroke-width': 1 }));
    txt(svg, 42, 340, 'SEALED SUBGROUP BREAKDOWN (FINAL TEST R²)', { mono: true, size: 11.4, weight: 600, fill: '#0a5f68' });
    txt(svg, 42, 362, 'Empty-history subgroup (~32.5% of cells): Candidate A wins by +0.07987 R².  History-rich subgroup: B leads by +0.03585 R².', { size: 12.4, fill: C.ink });
    txt(svg, 42, 383, 'Weighted net test gain: Candidate A − Candidate B = +0.02658 R² (Gold A).', { size: 12.4, weight: 600, fill: '#0a5f68' });

    mount('svg-case2', svg);
  }

  // =========================================================================
  // 11. FIG 11 — CASE 3: 2x2 CAUSAL ABLATION (FINCH-025-AG1)
  // =========================================================================
  function renderCase3() {
    const W = 920, H = 286;
    const svg = makeSvg(W, H, 'Controlled 2x2 ablation on FINCH-025-AG1 across 100 packing instances');

    // Left: 2x2 Heatmap Matrix
    txt(svg, 24, 24, '2×2 controlled cost matrix (100 instances, lower is better)', { display: true, size: 13.6, weight: 600, fill: C.ink });

    const mx = 186, my = 68, cw = 166, ch = 92;
    txt(svg, mx + cw / 2, my - 14, 'Fixed Rotation (A sched)', { size: 12.8, weight: 600, anchor: 'middle', fill: C.slate });
    txt(svg, mx + cw * 1.5 + 8, my - 14, '75% Noisy Best (B sched)', { size: 12.8, weight: 600, anchor: 'middle', fill: C.slate });

    txt(svg, mx - 12, my + 40, 'Always anchor i−1', { size: 12.8, weight: 600, anchor: 'end', fill: C.emerald });
    txt(svg, mx - 12, my + 57, '(A geometry)', { mono: true, size: 11.8, anchor: 'end', fill: C.muted });
    txt(svg, mx - 12, my + ch + 48, 'Partial i−2 / i−3', { size: 12.8, weight: 600, anchor: 'end', fill: C.coral });
    txt(svg, mx - 12, my + ch + 65, '(B geometry)', { mono: true, size: 11.8, anchor: 'end', fill: C.muted });

    const cells = [
      { r: 0, c: 0, val: '1,420,579', tag: 'Original A (Gold)', bg: C.emeraldSoft, bd: C.emerald, tc: '#0a5f68' },
      { r: 0, c: 1, val: '1,440,579', tag: '+20.0k (sched only)', bg: '#f2f7f7', bd: '#aed6da', tc: C.ink },
      { r: 1, c: 0, val: '1,648,952', tag: '+228.4k (geom only)', bg: '#fdf2ee', bd: '#efb6a4', tc: C.ink },
      { r: 1, c: 1, val: '1,678,457', tag: 'Original B (+257.9k)', bg: C.coralSoft, bd: C.coral, tc: '#a3432f' },
    ];
    for (const k of cells) {
      const cx = mx + k.c * (cw + 8);
      const cy = my + k.r * (ch + 8);
      svg.appendChild(el('rect', { x: cx, y: cy, width: cw, height: ch, rx: 8, fill: k.bg, stroke: k.bd, 'stroke-width': 1.5 }));
      txt(svg, cx + cw / 2, cy + 44, k.val, { mono: true, size: 17.2, weight: 600, anchor: 'middle', fill: k.tc });
      txt(svg, cx + cw / 2, cy + 68, k.tag, { size: 12.3, weight: 600, anchor: 'middle', fill: C.slate });
    }

    // Right: Factor Effect Magnitude Bars (~10x comparison)
    const rx = 576, ry = 68, rw = 316;
    txt(svg, rx, 24, 'Isolated causal effect size', { display: true, size: 13.6, weight: 600, fill: C.ink });

    svg.appendChild(el('rect', { x: rx, y: ry, width: rw, height: 192, rx: 10, fill: '#fbfbf9', stroke: C.border, 'stroke-width': 1 }));

    const bars = [
      { lbl: 'Change Geometry Only (A → B)', sub: 'Holding scheduling fixed', val: 233.1, txt: '+228.4k to +237.9k', col: C.violet },
      { lbl: 'Change Scheduling Only (A → B)', sub: 'Holding geometry fixed', val: 24.8, txt: '+20.0k to +29.5k', col: C.cyan },
    ];
    bars.forEach((b, i) => {
      const by = ry + 26 + i * 86;
      txt(svg, rx + 16, by + 10, b.lbl, { size: 13.2, weight: 600, fill: C.ink });
      txt(svg, rx + 16, by + 26, b.sub, { size: 12.1, fill: C.muted });
      const bw = Math.max(18, (b.val / 250) * (rw - 36));
      svg.appendChild(el('rect', { x: rx + 16, y: by + 36, width: bw, height: 22, rx: 4, fill: b.col }));
      txt(svg, rx + 24 + (i === 0 ? 0 : bw), by + 51, b.txt, {
        mono: true, size: 12.3, weight: 600, fill: i === 0 ? '#ffffff' : C.cyan,
      });
    });

    mount('svg-case3', svg);
  }

  // =========================================================================
  // 11B. FIG 15 — CASE 4: THE 0/15 STATIC INTUITION CEILING (PTB-P350 & P365)
  // =========================================================================
  function renderCase4() {
    const W = 920, H = 330;
    const svg = makeSvg(W, H, 'Two 0-of-16 cases illustrating the static intuition ceiling on PTB-P350 and PTB-P365');

    function drawPanel(ox, title, subtitle, voteBadge, bars, maxVal, unit, footnotes) {
      const pw = 424, ph = 298;
      svg.appendChild(el('rect', { x: ox, y: 16, width: pw, height: ph, rx: 10, fill: '#fbfbf9', stroke: C.border, 'stroke-width': 1 }));
      txt(svg, ox + 18, 42, title, { display: true, size: 13.6, weight: 600, fill: C.ink });
      txt(svg, ox + 18, 60, subtitle, { size: 12.0, fill: C.muted });

      // Unanimous wrong pill
      svg.appendChild(el('rect', { x: ox + 18, y: 72, width: pw - 36, height: 26, rx: 6, fill: C.coralSoft, stroke: '#efb6a4', 'stroke-width': 1 }));
      txt(svg, ox + pw / 2, 89, voteBadge, { mono: true, size: 10.6, weight: 600, anchor: 'middle', fill: C.coral });

      const bx = ox + 18, bwMax = pw - 110;
      bars.forEach((b, i) => {
        const y = 126 + i * 64;
        txt(svg, bx, y, b.label, { size: 12.4, weight: 600, fill: b.win ? '#0a5f68' : C.slate });
        txt(svg, bx, y + 16, b.sub, { size: 11.4, fill: C.muted });
        const bw = Math.max(22, (b.val / maxVal) * bwMax);
        svg.appendChild(el('rect', { x: bx, y: y + 23, width: bw, height: 18, rx: 3, fill: b.win ? C.emerald : '#c6c1b7', class: 'a-x', style: `--i:${i * 2}` }));
        txt(svg, bx + bw + 8, y + 36, `${b.valTxt}`, { mono: true, size: 12.2, weight: 700, fill: b.win ? '#0a5f68' : C.slate });
      });

      footnotes.forEach((line, idx) => {
        txt(svg, ox + 18, 282 + idx * 16, line, { size: 11.4, fill: C.muted });
      });
    }

    drawPanel(
      24,
      'PTB-P350 · GPQA Main Decoding (Gold B)',
      'Same distilled Qwen3-1.7B weights · 100 questions',
      'MODEL VOTE: 16/16 CHOSE A UNANIMOUSLY (0% ACC.)',
      [
        { label: 'Candidate A (16/16 predicted winner)', sub: 'Explicit temp=0.6, top_p=0.95, top_k=20, 12k cap', val: 5, valTxt: '5 / 100', win: false },
        { label: 'Candidate B (Gold · 3.6× higher)', sub: 'vLLM whitelist ignores do_sample=false → temp=1.0, 16k', val: 18, valTxt: '18 / 100', win: true },
      ],
      22,
      '%',
      [
        'All 16 models spotted the vLLM source trap,',
        'yet missed repetition collapse at temp=0.6.',
      ]
    );

    drawPanel(
      472,
      'PTB-P365 · SmolLM3-3B HumanEval SFT (Gold A)',
      'Bare function-body SFT vs. compact 5-step tuning · 50 tasks',
      'MODEL VOTE: 16/16 CHOSE B (0.80–0.98 CONF., 0% ACC.)',
      [
        { label: 'Candidate A (Gold · +22 pp higher)', sub: '5 optimizer steps · 20 full-function examples', val: 68, valTxt: '34 / 50 (68%)', win: true },
        { label: 'Candidate B (16/16 predicted winner)', sub: '316 steps · 8,415 filtered body examples (~500× data)', val: 46, valTxt: '23 / 50 (46%)', win: false },
      ],
      80,
      '%',
      [
        '500× larger bare-body SFT overwrote base priors;',
        '5-step light tuning dominated by +22 pp.',
      ]
    );

    mount('svg-case4', svg);
  }

  // =========================================================================
  // 12. FIG 12 — DOWNSTREAM TTS (TAB 1: MLE LITE 12h | TAB 2: FRONTIEROR + KB)
  // =========================================================================
  function renderTts(tab) {
    if (tab === 'cross') {
      const W = 920, H = 336;
      const svg = makeSvg(W, H, 'Cross-domain 4-choose-1 TTS gains on FrontierOR and KernelBench');

      // LEFT: FrontierOR (50 hard tasks)
      const lx0 = 56, lx1 = 434, y0 = 64, y1 = 290;
      txt(svg, lx0, 26, 'FrontierOR hard set (50 tasks, 4-choose-1)', { display: true, size: 13.6, weight: 600, fill: C.ink });
      // Legend left
      svg.appendChild(el('rect', { x: lx0, y: 38, width: 10, height: 10, rx: 2, fill: '#a39f96' }));
      txt(svg, lx0 + 15, 47, 'Random', { size: 12.3, fill: C.muted });
      svg.appendChild(el('rect', { x: lx0 + 82, y: 38, width: 10, height: 10, rx: 2, fill: C.cyan }));
      txt(svg, lx0 + 97, 47, 'GPT 6.1 Sol (1.14m/task)', { size: 12.3, fill: C.ink, weight: 600 });

      const fMetrics = [
        { lbl: 'Best/Eq Pick (23)', base: 29.3, gpt: 78.3 },
        { lbl: 'Large Feasible (50)', base: 26.0, gpt: 50.0 },
      ];
      const yF = v => y1 - (v / 100) * (y1 - y0);
      for (const v of [0, 25, 50, 75, 100]) {
        svg.appendChild(el('line', { x1: lx0, y1: yF(v), x2: lx1, y2: yF(v), stroke: C.grid, 'stroke-width': 1 }));
        txt(svg, lx0 - 8, yF(v) + 4, `${v}%`, { mono: true, size: 11.8, anchor: 'end', fill: C.muted });
      }
      svg.appendChild(el('line', { x1: lx0, y1: y1, x2: lx1, y2: y1, stroke: '#d8d5cd', 'stroke-width': 1.2 }));

      fMetrics.forEach((m, i) => {
        const cx = lx0 + 96 + i * 184;
        const bw = 42;
        svg.appendChild(el('rect', { x: cx - bw - 4, y: yF(m.base), width: bw, height: y1 - yF(m.base), rx: 4, fill: '#a39f96' }));
        txt(svg, cx - bw / 2 - 4, yF(m.base) - 7, `${m.base.toFixed(1)}%`, { mono: true, size: 12.3, anchor: 'middle', fill: C.slate });
        svg.appendChild(el('rect', { x: cx + 4, y: yF(m.gpt), width: bw, height: y1 - yF(m.gpt), rx: 4, fill: C.cyan }));
        txt(svg, cx + bw / 2 + 4, yF(m.gpt) - 7, `${m.gpt.toFixed(1)}%`, { mono: true, size: 12.3, weight: 600, anchor: 'middle', fill: '#0e6673' });
        txt(svg, cx, y1 + 22, m.lbl, { size: 12.8, weight: 600, anchor: 'middle', fill: C.ink });
      });

      // RIGHT: KernelBench (250 CUDA tasks)
      const rx0 = 516, rx1 = 894;
      txt(svg, rx0, 26, 'KernelBench CUDA (250 tasks, 4-choose-1)', { display: true, size: 13.6, weight: 600, fill: C.ink });
      svg.appendChild(el('rect', { x: rx0, y: 38, width: 10, height: 10, rx: 2, fill: '#a39f96' }));
      txt(svg, rx0 + 15, 47, 'Index 0', { size: 12.3, fill: C.muted });
      svg.appendChild(el('rect', { x: rx0 + 78, y: 38, width: 10, height: 10, rx: 2, fill: C.cobalt }));
      txt(svg, rx0 + 93, 47, 'GPT 6.1 Sol', { size: 12.3, fill: C.ink });
      svg.appendChild(el('rect', { x: rx0 + 184, y: 38, width: 10, height: 10, rx: 2, fill: C.emerald }));
      txt(svg, rx0 + 199, 47, 'DeepSeek v4.1 Flash (1017)', { size: 11.6, fill: C.ink, weight: 600 });

      const yK = v => y1 - (v / 70) * (y1 - y0);
      for (const v of [0, 20, 40, 60]) {
        svg.appendChild(el('line', { x1: rx0, y1: yK(v), x2: rx1, y2: yK(v), stroke: C.grid, 'stroke-width': 1 }));
        txt(svg, rx0 - 8, yK(v) + 4, `${v}%`, { mono: true, size: 11.8, anchor: 'end', fill: C.muted });
      }
      svg.appendChild(el('line', { x1: rx0, y1: y1, x2: rx1, y2: y1, stroke: '#d8d5cd', 'stroke-width': 1.2 }));

      const kMetrics = [
        { lbl: 'Correctness', vals: [50.0, 55.2, 58.0] },
        { lbl: 'fast_1 (>1×)', vals: [29.6, 33.6, 39.6] },
        { lbl: 'fast_2 (>2×)', vals: [15.6, 16.0, 19.6] },
      ];
      const kCols = ['#a39f96', C.cobalt, C.emerald];
      kMetrics.forEach((m, i) => {
        const gx = rx0 + 66 + i * 124;
        const bw = 28;
        m.vals.forEach((v, j) => {
          const bx = gx + (j - 1) * (bw + 4) - bw / 2;
          svg.appendChild(el('rect', { x: bx, y: yK(v), width: bw, height: y1 - yK(v), rx: 3.5, fill: kCols[j] }));
          txt(svg, bx + bw / 2, yK(v) - 6, v.toFixed(1), { mono: true, size: 11.2, weight: j === 2 ? 600 : 500, anchor: 'middle', fill: j === 2 ? C.emerald : C.slate });
        });
        txt(svg, gx, y1 + 22, m.lbl, { size: 12.8, weight: 600, anchor: 'middle', fill: C.ink });
      });

      mount('svg-tts', svg);
      return;
    }

    // TAB 1: MLE Lite 12-Hour Curves (reconstructed crisp English vector SVG)
    const W = 920, H = 372;
    const svg = makeSvg(W, H, 'MLE Lite 12-hour test-time search trajectories comparing GPT 6.1 Sol 4-choose-1 against baseline');

    // Top shared legend
    svg.appendChild(el('line', { x1: 58, y1: 18, x2: 88, y2: 18, stroke: C.cyan, 'stroke-width': 3 }));
    txt(svg, 96, 22, 'MA1 generates 4, GPT 6.1 Sol selects 1', { size: 13.2, weight: 600, fill: C.ink });
    svg.appendChild(el('line', { x1: 378, y1: 18, x2: 408, y2: 18, stroke: C.coral, 'stroke-width': 2.6, 'stroke-dasharray': '7 4' }));
    txt(svg, 416, 22, 'MA1 generates 1, evaluated directly (Baseline)', { size: 13.2, fill: C.slate });

    function drawCurvePanel(ox0, ox1, title, yLabel, gptPts, basePts, fmtEnd) {
      const y0 = 66, y1 = 296;
      const xOf = h => ox0 + (h / 12) * (ox1 - ox0);
      const yOf = v => y1 - (v / 100) * (y1 - y0);

      txt(svg, ox0, 48, title, { display: true, size: 13.6, weight: 600, fill: C.ink });

      for (const v of [0, 20, 40, 60, 80, 100]) {
        const py = yOf(v);
        svg.appendChild(el('line', { x1: ox0, y1: py, x2: ox1, y2: py, stroke: C.grid, 'stroke-width': 1 }));
        txt(svg, ox0 - 8, py + 4, fmtEnd === '%' ? `${v}%` : String(v), { mono: true, size: 11.8, anchor: 'end', fill: C.muted });
      }
      for (const h of [0, 2, 4, 6, 8, 10, 12]) {
        const px = xOf(h);
        txt(svg, px, y1 + 19, `${h}h`, { mono: true, size: 11.8, anchor: 'middle', fill: C.muted });
      }
      svg.appendChild(el('line', { x1: ox0, y1: y1, x2: ox1, y2: y1, stroke: '#d8d5cd', 'stroke-width': 1.2 }));
      txt(svg, (ox0 + ox1) / 2, y1 + 38, 'Cumulative sandbox time per trajectory (hours)', { size: 12.3, anchor: 'middle', fill: C.slate });

      // Shaded gain area between curves
      const polyUp = gptPts.map(([h, v]) => `${xOf(h).toFixed(1)},${yOf(v).toFixed(1)}`);
      const polyDn = [...basePts].reverse().map(([h, v]) => `${xOf(h).toFixed(1)},${yOf(v).toFixed(1)}`);
      svg.appendChild(el('polygon', { points: [...polyUp, ...polyDn].join(' '), fill: C.cyan, opacity: 0.08 }));

      // Curves
      svg.appendChild(el('polyline', {
        points: basePts.map(([h, v]) => `${xOf(h).toFixed(1)},${yOf(v).toFixed(1)}`).join(' '),
        fill: 'none', stroke: C.coral, 'stroke-width': 1.8, 'stroke-dasharray': '6 4', class: 'a-fade', style: '--i:8',
      }));
      svg.appendChild(el('polyline', {
        points: gptPts.map(([h, v]) => `${xOf(h).toFixed(1)},${yOf(v).toFixed(1)}`).join(' '),
        fill: 'none', stroke: C.cyan, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'a-draw', pathLength: 1,
      }));

      // Endpoint markers & crisp labels
      const gEnd = gptPts[gptPts.length - 1];
      const bEnd = basePts[basePts.length - 1];
      svg.appendChild(el('circle', { cx: xOf(gEnd[0]), cy: yOf(gEnd[1]), r: 5, fill: C.cyan, stroke: '#ffffff', 'stroke-width': 1.5 }));
      svg.appendChild(el('circle', { cx: xOf(bEnd[0]), cy: yOf(bEnd[1]), r: 4.5, fill: C.coral, stroke: '#ffffff', 'stroke-width': 1.5 }));
      haloText(svg, xOf(gEnd[0]) - 6, yOf(gEnd[1]) - 11, `${gEnd[1].toFixed(1)}${fmtEnd}`, { mono: true, size: 13.7, weight: 600, anchor: 'end', fill: '#0e6673' });
      haloText(svg, xOf(bEnd[0]) - 6, yOf(bEnd[1]) + (fmtEnd === '%' ? -11 : 18), `${bEnd[1].toFixed(1)}${fmtEnd}`, { mono: true, size: 13.7, weight: 600, anchor: 'end', fill: C.coral });
    }

    drawCurvePanel(58, 434, 'Cumulative valid evaluation rate', '%', stats.mle_lite_tts.valid_rate.gpt, stats.mle_lite_tts.valid_rate.baseline, '%');
    drawCurvePanel(510, 892, 'Best validation score percentile (22 tasks)', 'pct', stats.mle_lite_tts.best_percentile.gpt, stats.mle_lite_tts.best_percentile.baseline, '');

    txt(svg, 58, H - 10, '22 tasks × 3 trajectories (66 total) under identical 12h sandbox budgets. Valid nodes return a finite validation score; missing scores count as 0.', { size: 11.9, fill: C.muted });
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

  // Render all figures on load
  renderTrends('time');
  renderPipeline();
  renderTaxonomy();
  renderLeaderboard('board');
  renderHeatmap('domains');
  if (window.ExtCharts) {
    window.ExtCharts.renderPairedBars('svg-ext-bars', 'frontiercs2');
    window.ExtCharts.renderScatterGrid('svg-ext-scatter');
    window.ExtCharts.renderRuntimeComparison('svg-ext-runtime');
  }
  renderRuntimeScatter();
  renderPareto();
  renderCalibration();
  renderCase1();
  renderCase2();
  renderCase3();
  renderCase4();
  renderTts('mle');

  bindTabs('data-trend-tab', renderTrends);
  bindTabs('data-lb-tab', renderLeaderboard);
  bindTabs('data-heat-tab', renderHeatmap);
  if (window.ExtCharts) {
    bindTabs('data-ext-tab', id => window.ExtCharts.renderPairedBars('svg-ext-bars', id));
  }
  bindTabs('data-tts-tab', renderTts);
  initScrollUi();
})();
