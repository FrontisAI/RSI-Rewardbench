(() => {
  'use strict';
  const { cases: caseData, tasks: taskData, caseTasks, caseModels } = window.BENCHMARK;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const percent = value => (value * 100).toFixed(2);
  const number = value => value == null ? '—' : value.toLocaleString('en-US');
  const paragraphs = value => String(value ?? '').split(/\n\s*\n/).filter(Boolean).map(text => `<p>${escape(text)}</p>`).join('');
  const tasks = new Map(taskData.tasks.map(task => [task.pair_id, task]));

  const state = {
    mode: 'all',
    category: 'all',
    openness: 'all',
    asc: false,
    expandedModel: null,
    caseId: caseData.cases[0]?.id,
    detail: 'trace',
    model: caseData.models?.[0] || 'gpt-6.3-astra:xhigh',
    repeat: 1,
    layer: 'all',
    page: 1
  };

  const modelShortLabel = model => {
    const row = caseModels.find(r => r.model === model);
    const map = {
      'gpt-6.3-astra:xhigh': 'GPT 6.3 Astra',
      'gpt-6.2-astra:xhigh': 'GPT 6.2 Astra',
      'gpt-6.2-sol:xhigh': 'GPT 6.2 Sol',
      'gpt-6.1-sol': 'Sol',
      'gpt-6.1-terra': 'Terra',
      'claude-opus-5-5': 'Opus 5.5',
      'gemini-4-argon': 'Gemini 4 Argon',
      'claude-sonnet-5-5': 'Sonnet 5.5'
    };
    const base = row?.label || map[model] || model;
    const cfg = row?.config_label;
    return cfg && cfg !== 'default' ? `${escape(base)} <span class="pill-sub">${escape(cfg)}</span>` : escape(base);
  };
  const modelLabel = model => {
    const row = caseModels.find(r => r.model === model);
    return `${row?.label || model} · ${row?.config_label || 'default'}`;
  };

  /* Scroll progress hairline */
  const progressBar = $('#scroll-progress');
  let scrollTick = false;
  function updateScrollProgress() {
    scrollTick = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (progressBar) progressBar.style.width = `${(ratio * 100).toFixed(2)}%`;
  }
  window.addEventListener('scroll', () => {
    if (!scrollTick) {
      scrollTick = true;
      requestAnimationFrame(updateScrollProgress);
    }
  }, { passive: true });
  updateScrollProgress();

  /* Active section navigation highlight */
  const navLinks = $$('header nav a[data-nav]');
  if ('IntersectionObserver' in window && navLinks.length) {
    const sections = navLinks.map(a => document.getElementById(a.dataset.nav)).filter(Boolean);
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          navLinks.forEach(link => link.classList.toggle('is-active', link.dataset.nav === entry.target.id));
        }
      });
    }, { rootMargin: '-25% 0px -60% 0px' });
    sections.forEach(sec => observer.observe(sec));
  }

  /* Loop the comparison while the figure is on screen. */
  const decision = $('#decision-figure');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let decisionInView = !('IntersectionObserver' in window);
  let decisionTimer;

  function playDecision() {
    decision.dataset.phase = 'compare';
    decisionTimer = setTimeout(() => {
      decision.dataset.phase = 'predict';
      decisionTimer = setTimeout(() => {
        delete decision.dataset.phase;
        decisionTimer = setTimeout(playDecision, 3600);
      }, 1650);
    }, 1300);
  }

  function updateDecisionPlayback() {
    clearTimeout(decisionTimer);
    if (decisionInView && !document.hidden && !reducedMotion.matches) {
      playDecision();
    } else {
      delete decision.dataset.phase;
    }
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      decisionInView = entries[entries.length - 1].isIntersecting;
      updateDecisionPlayback();
    });
    observer.observe(decision);
  }
  reducedMotion.addEventListener('change', updateDecisionPlayback);
  document.addEventListener('visibilitychange', updateDecisionPlayback);
  updateDecisionPlayback();

  /* Leaderboard */
  const release = window.BENCHMARK.release510;
  const categories = [{ id: 'all', name: 'Overall', pairs: release.pair_count }, ...release.categories];
  const boardForSelection = () => release.boards[state.category][state.mode];
  const categoryName = () => categories.find(category => category.id === state.category).name;
  const modeLabel = { all: 'Both modes', agent: 'Agent', reasoning: 'Reasoning' };
  const baselineLabels = { uniform: 'Uniform A/B/tie', random_ab: 'Random A/B', always_a: 'Always A' };
  const categoryControls = $('#board-categories');
  categoryControls.innerHTML = categories.map(category =>
    `<button type="button" data-category="${escape(category.id)}" aria-pressed="false"><span>${escape(category.name)}</span><b>${category.pairs}</b></button>`
  ).join('');

  function boardRows() {
    const filtered = boardForSelection().rows.filter(r => state.openness === 'all' || r.openness === state.openness);
    const sorted = [...filtered].sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
    return state.asc ? sorted.reverse() : sorted;
  }

  function renderBenchDrawer(row) {
    const items = row.benchmarks.map(bench =>
      `<div class="drawer-bench-item"><div class="drawer-bench-top"><span class="drawer-bench-name" title="${escape(bench.name)}">${escape(bench.name)}</span><span class="drawer-bench-val">${percent(bench.accuracy)}%</span></div><div class="drawer-mini-track" aria-hidden="true"><i style="width:${percent(bench.accuracy)}%"></i></div><small>${bench.pairs} ${bench.pairs === 1 ? 'pair' : 'pairs'}</small></div>`
    ).join('');
    return `<tr class="detail-row"><td colspan="4"><div class="bench-drawer"><div class="bench-drawer-head"><strong>${escape(row.name)} · Source scores</strong><span>${escape(categoryName())} · ${modeLabel[state.mode]} · ${row.benchmarks.length} benchmarks</span></div><div class="drawer-bench-grid">${items}</div></div></td></tr>`;
  }

  function renderLeaderboard() {
    const board = boardForSelection();
    const baseline = board.baselines;
    const rows = boardRows();
    const bestAcc = rows.length ? Math.max(...rows.map(row => row.accuracy)) : 0;
    const leaders = rows.filter(row => row.accuracy === bestAcc);
    const strongest = Object.keys(baselineLabels).reduce((best, key) => baseline[key] > baseline[best] ? key : best, 'uniform');
    $('#kpi-leader').textContent = leaders.map(row => row.name).join(' / ') || '—';
    $('#kpi-top-score').textContent = leaders.length ? `${percent(leaders[0].accuracy)}%` : '—';
    $('#kpi-baseline').textContent = `${baselineLabels[strongest]} · ${percent(baseline[strongest])}%`;
    const totalValid = rows.reduce((sum, row) => sum + row.valid, 0);
    const totalPlanned = rows.reduce((sum, row) => sum + row.planned, 0);
    $('#kpi-cells').textContent = `${number(totalValid)} / ${number(totalPlanned)}`;

    $('#leaderboard-body').innerHTML = rows.map(row => {
      const expanded = state.expandedModel === row.id;
      const isOpen = row.openness === 'open';
      const openCls = isOpen ? 'is-open' : 'is-closed';
      const openLabel = isOpen ? 'Open-weight' : 'Closed';
      const mainRow = `<tr class="board-row ${row.rank === 1 ? 'top-ranked' : ''} ${openCls} ${expanded ? 'is-expanded' : ''}" data-expand-model="${escape(row.id)}">` +
        `<td class="rank-cell">${String(row.rank).padStart(2, '0')}</td>` +
        `<td><div class="model-cell"><span class="model-name">${escape(row.name)}</span><span class="openness-badge ${openCls}">${openLabel}</span></div></td>` +
        `<td class="score-cell"><div class="score-content"><div class="score-bar" aria-hidden="true"><i class="score-fill ${openCls}" style="width:${percent(row.accuracy)}%"></i><span class="ref-tick tick-u" style="left:${percent(baseline.uniform)}%"></span><span class="ref-tick tick-ab" style="left:${percent(baseline.random_ab)}%"></span><span class="ref-tick tick-a" style="left:${percent(baseline.always_a)}%"></span></div><span class="score-value">${percent(row.accuracy)}<small>%</small></span></div></td>` +
        `<td class="expand-col"><button type="button" class="row-expand-btn" aria-expanded="${expanded}" aria-label="Source scores for ${escape(row.name)}"><span aria-hidden="true">+</span></button></td></tr>`;
      return expanded ? mainRow + renderBenchDrawer(row) : mainRow;
    }).join('');

    const openScope = state.openness === 'closed' ? ' · Closed-source only' : state.openness === 'open' ? ' · Open-weight only' : '';
    $('#board-context').textContent = `${categoryName()} · ${modeLabel[state.mode]} · ${board.pairs} pairs${openScope} · Question-weighted accuracy`;
    categoryControls.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.category === state.category));
    });
    $$('[data-board]').forEach(button => {
      const mode = button.dataset.board;
      const active = mode === state.mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
      button.querySelector('span').textContent = release.boards[state.category][mode].pairs;
    });
    $$('[data-openness]').forEach(button => {
      const val = button.dataset.openness;
      const active = val === state.openness;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $('#sort-score').innerHTML = `ACCURACY <span>${state.asc ? '↑' : '↓'}</span>`;
    $('#sort-score').setAttribute('aria-label', `Sort accuracy ${state.asc ? 'descending' : 'ascending'}`);
    $('.score-heading').setAttribute('aria-sort', state.asc ? 'ascending' : 'descending');
    $('#baseline-uniform').innerHTML = `${percent(baseline.uniform)}<span>%</span>`;
    $('#baseline-ab').innerHTML = `${percent(baseline.random_ab)}<span>%</span>`;
    $('#baseline-fixed').innerHTML = `${percent(baseline.always_a)}<span>%</span>`;
  }

  categoryControls.addEventListener('click', event => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    state.category = button.dataset.category;
    state.expandedModel = null;
    state.asc = false;
    renderLeaderboard();
  });
  $$('[data-board]').forEach(button => button.addEventListener('click', () => {
    state.mode = button.dataset.board;
    state.expandedModel = null;
    state.asc = false;
    renderLeaderboard();
  }));
  $$('[data-openness]').forEach(button => button.addEventListener('click', () => {
    state.openness = button.dataset.openness;
    state.expandedModel = null;
    renderLeaderboard();
  }));
  $('#leaderboard-body').addEventListener('click', event => {
    const tr = event.target.closest('[data-expand-model]');
    if (!tr) return;
    const id = tr.dataset.expandModel;
    const focusButton = event.target.closest('.row-expand-btn') !== null;
    state.expandedModel = state.expandedModel === id ? null : id;
    renderLeaderboard();
    if (focusButton) $('#leaderboard-body').querySelector(`[data-expand-model="${CSS.escape(id)}"] button`).focus({ preventScroll: true });
  });
  $('#sort-score').addEventListener('click', () => {
    state.asc = !state.asc;
    renderLeaderboard();
  });

  function download(name, contents, mime) {
    const url = URL.createObjectURL(new Blob([contents], { type: mime }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('#toast').textContent = `Downloaded ${name}`;
    $('#toast').classList.add('visible');
    setTimeout(() => $('#toast').classList.remove('visible'), 2400);
  }

  $('#download-scores').addEventListener('click', () => {
    const header = ['rank', 'configuration_id', 'configuration', 'openness', 'category', 'mode', 'pairs', 'question_equal_weight_accuracy', 'valid_repeats', 'planned_repeats'];
    const rows = boardRows().map(row => [
      row.rank, row.id, row.name, row.openness || 'closed', categoryName(), state.mode, boardForSelection().pairs, row.accuracy, row.valid, row.planned
    ]);
    const csv = [header, ...rows].map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    download(`RSI-Rewardbench-${release.pair_count}-${state.category}-${state.mode}.csv`, csv, 'text/csv;charset=utf-8');
  });

  /* Section 04: the scored collection grouped by technical category. */
  const collection = window.BENCHMARK.release510;
  $('#collection-intro').textContent = `Explore ${collection.pair_count} pairs from ${collection.benchmark_count} benchmarks. Select a category to see its sources.`;
  $('#collection-choices').innerHTML = collection.categories.map((category, index) => `
    <label class="collection-choice">
      <input type="radio" name="collection-category" value="${escape(category.id)}" aria-controls="collection-breakdown"${index === 0 ? ' checked' : ''}>
      <span class="collection-choice-copy">
        <span class="collection-choice-title">${escape(category.name)}</span>
        <span class="collection-choice-count">${category.pairs} pairs · ${percent(category.pairs / collection.pair_count)}% of collection</span>
      </span>
    </label>`).join('');

  function showCollectionCategory(category) {
    $('#collection-name').textContent = category.name;
    $('#collection-summary').textContent = `${category.pairs} pairs · ${category.benchmarks.length} source benchmarks · ${category.modes.agent} Agent / ${category.modes.reasoning} Reasoning`;
    const sources = [...category.benchmarks].sort((a, b) => b.pairs - a.pairs || a.name.localeCompare(b.name));
    $('#collection-benchmarks').innerHTML = sources.map(source => {
      const share = percent(source.pairs / category.pairs);
      return `<tr>
        <th scope="row">${escape(source.name)}</th>
        <td>${source.pairs}</td>
        <td><span class="collection-share"><span class="collection-track" aria-hidden="true"><i style="width:${share}%"></i></span>${share}%</span></td>
      </tr>`;
    }).join('');
  }

  $('#collection-choices').addEventListener('change', event => {
    const category = collection.categories.find(item => item.id === event.target.value);
    if (category) showCollectionCategory(category);
  });
  showCollectionCategory(collection.categories[0]);

  const catalogBenches = new Map();
  for (const task of tasks.values()) {
    catalogBenches.set(task.bench, (catalogBenches.get(task.bench) || 0) + 1);
  }
  for (const [bench, count] of [...catalogBenches].sort(([a], [b]) => a.localeCompare(b))) {
    $('#bench-filter').add(new Option(`${bench} (${count})`, bench));
  }
  $('#catalog-total').textContent = tasks.size;

  /* Explorer Tabs & Catalog */
  function explorer(view) {
    $$('[data-explorer]').forEach(button => {
      const active = button.dataset.explorer === view;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $('#cases-view').hidden = view !== 'cases';
    $('#catalog-view').hidden = view !== 'catalog';
    if (view === 'catalog') renderCatalog();
  }

  $$('[data-explorer]').forEach(button => button.addEventListener('click', () => explorer(button.dataset.explorer)));
  function renderCatalog() {
    const search = $('#task-search').value.trim().toLowerCase();
    const mode = $('#mode-filter').value;
    const bench = $('#bench-filter').value;
    const isFiltered = Boolean(search || mode !== 'all' || bench !== 'all');
    const clearBtn = $('#clear-filters');
    if (clearBtn) clearBtn.hidden = !isFiltered;

    const filtered = taskData.tasks.filter(pair =>
      (mode === 'all' || pair.mode === mode) &&
      (bench === 'all' || pair.bench === bench) &&
      [pair.pair_id, pair.title, pair.bench].join(' ').toLowerCase().includes(search)
    );
    const pages = Math.max(1, Math.ceil(filtered.length / 10));
    state.page = Math.min(state.page, pages);
    $('#catalog-count').textContent = `${filtered.length} of ${tasks.size} pairs`;
    $('#catalog-list').innerHTML = filtered.slice((state.page - 1) * 10, state.page * 10).map(pair =>
      `<button type="button" class="catalog-item" data-task="${escape(pair.pair_id)}" aria-haspopup="dialog">` +
      `<span class="catalog-id">${escape(pair.pair_id)}</span>` +
      `<span class="catalog-title">${escape(pair.title)} <span class="catalog-open" aria-hidden="true">↗</span>${pair.input_cue_flag ? '<br><span class="catalog-cue">Source retains a performance self-report</span>' : ''}</span>` +
      `<span class="catalog-bench">${escape(pair.bench)}</span>` +
      `<span class="catalog-mode ${pair.mode === 'reasoning' ? 'is-reasoning' : ''}">${pair.mode === 'agent' ? 'Agent' : 'Reasoning'}</span>` +
      `</button>`
    ).join('') || '<p class="empty-state">No matching tasks. Try another keyword or reset the filters.</p>';
    $('#page-number').textContent = `PAGE ${state.page} / ${pages}`;
    $('#prev-page').disabled = state.page === 1;
    $('#next-page').disabled = state.page === pages;
    $$('[data-task]').forEach(button => button.addEventListener('click', () => openTask(tasks.get(button.dataset.task))));
  }

  ['task-search', 'mode-filter', 'bench-filter'].forEach(id =>
    $('#' + id).addEventListener(id === 'task-search' ? 'input' : 'change', () => {
      state.page = 1;
      renderCatalog();
    })
  );
  $('#clear-filters')?.addEventListener('click', () => {
    $('#task-search').value = '';
    $('#mode-filter').value = 'all';
    $('#bench-filter').value = 'all';
    state.page = 1;
    renderCatalog();
  });
  $('#prev-page').addEventListener('click', () => { state.page--; renderCatalog(); });
  $('#next-page').addEventListener('click', () => { state.page++; renderCatalog(); });

  /* Task Detail Modal */
  function openTask(task) {
    if (!task) return;
    const files = task.input_files || [];
    const sources = task.provenance?.source_files || [];
    $('#task-dialog-kicker').textContent = `RSI-Rewardbench / ${task.pair_id} · ${task.bench.toUpperCase()}`;
    $('#task-dialog-content').innerHTML =
      `<div class="task-title"><span class="mode-badge">${escape(task.mode).toUpperCase()} / ${escape(task.bench)}</span><p class="task-id">${escape(task.pair_id)}</p><h2 id="task-dialog-title">${escape(task.title)}</h2></div>` +
      (task.task || task.question ? `<div class="task-section task-question"><h3>The question</h3>${paragraphs(task.task || task.question)}</div>` : '') +
      (task.background ? `<div class="task-section"><h3>Background</h3>${paragraphs(task.background)}</div>` : '') +
      (task.candidates?.A && task.candidates?.B ? `<div class="task-candidates"><div><span class="tiny-label">CANDIDATE A</span>${paragraphs(task.candidates.A)}</div><div><span class="tiny-label">CANDIDATE B</span>${paragraphs(task.candidates.B)}</div></div>` : '') +
      (task.decision_rule ? `<div class="task-section"><h3>How to decide</h3>${paragraphs(task.decision_rule)}</div>` : '') +
      (task.conditions?.length ? `<div class="task-section"><h3>Conditions &amp; constraints</h3><ul>${task.conditions.map(condition => `<li>${escape(condition)}</li>`).join('')}</ul></div>` : '') +
      (files.length ? `<details class="task-files"><summary>Public input inventory <span>${files.length} of ${task.input_file_count || files.length} files +</span></summary><div class="task-file-list">${files.map(file => `<div><span>${escape(file.path)}</span><span>${escape(file.role || '')}</span></div>`).join('')}</div></details>` : '') +
      (!files.length && sources.length ? `<details class="task-files"><summary>Public sources <span>${sources.length} files +</span></summary><div class="task-file-list">${sources.map(file => `<div><span>${escape(file.path)}</span><span title="${escape(file.sha256)}">SHA-256 · ${escape(file.sha256.slice(0, 12))}</span></div>`).join('')}</div></details>` : '');
    $('#task-dialog').showModal();
    $('#task-dialog').scrollTop = 0;
    document.body.classList.add('dialog-open');
  }

  $('#close-task').addEventListener('click', () => $('#task-dialog').close());
  $('#task-dialog').addEventListener('close', () => document.body.classList.remove('dialog-open'));
  $('#task-dialog').addEventListener('click', event => {
    if (event.target === $('#task-dialog')) {
      const r = event.target.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) event.target.close();
    }
  });

  /* Case Studies */
  $('#case-count').textContent = caseData.cases.length;

  function renderCase() {
    const current = caseData.cases.find(item => item.id === state.caseId);
    if (!current) return;
    $('#case-picker').innerHTML = caseData.cases.map(item =>
      `<button type="button" class="case-pick ${item.id === current.id ? 'active' : ''}" data-case="${escape(item.id)}" aria-pressed="${item.id === current.id}">` +
      `<span class="case-kicker"><span>${escape(item.mode.toUpperCase())}</span><span>${escape(item.bench)}</span></span>` +
      `<strong>${escape(item.display_title || item.title)}</strong>` +
      `<span class="case-id">${escape(item.pair_id)} ↗</span>` +
      `</button>`
    ).join('');

    $('#case-detail').innerHTML =
      `<div class="case-top">` +
        `<div class="case-sidebar">` +
          `<span class="mode-badge">${escape(current.mode.toUpperCase())} / ${escape(current.pair_id)}</span>` +
          `<h3>${escape(current.display_title || current.title)}</h3>` +
          `<p>${escape(current.task_summary)}</p>` +
          `<div class="case-rule"><span class="tiny-label">DECISION RULE</span><p>${escape(current.decision_rule)}</p></div>` +
          `<div class="case-conditions">${(current.conditions || []).map(item => `<span>${escape(item)}</span>`).join('')}</div>` +
          `<button type="button" class="button outline-dark small-btn case-task-link" data-open-case-task="${escape(current.pair_id)}"><span>Open full task details</span><span aria-hidden="true">↗</span></button>` +
        `</div>` +
        `<div>` +
          `<div class="candidate-comparison">` +
            `<div class="candidate-block"><div class="candidate-block-head"><b>A</b><span class="tiny-label">CANDIDATE APPROACH</span></div><p>${escape(current.candidates.A)}</p></div>` +
            `<div class="candidate-block"><div class="candidate-block-head"><b>B</b><span class="tiny-label">CANDIDATE APPROACH</span></div><p>${escape(current.candidates.B)}</p></div>` +
          `</div>` +
          `<div class="case-evidence">` +
            `<div class="detail-tabs" role="group" aria-label="Case detail">` +
              `<button type="button" data-detail="trace" class="${state.detail === 'trace' ? 'active' : ''}" aria-pressed="${state.detail === 'trace'}">Decision &amp; explanation</button>` +
              `<button type="button" data-detail="evidence" class="${state.detail === 'evidence' ? 'active' : ''}" aria-pressed="${state.detail === 'evidence'}">Source evidence (${current.evidence.length})</button>` +
            `</div>` +
            `<div id="detail-content"></div>` +
          `</div>` +
        `</div>` +
      `</div>` +
      (current.show_limitations !== false && current.limitations?.length ? `<p class="case-disclosure">${escape(current.limitations.join(' '))}</p>` : '');

    $$('[data-case]').forEach(button => button.addEventListener('click', () => {
      state.caseId = button.dataset.case;
      state.layer = 'all';
      renderCase();
    }));
    $$('[data-detail]').forEach(button => button.addEventListener('click', () => {
      state.detail = button.dataset.detail;
      renderCase();
    }));
    $('[data-open-case-task]').addEventListener('click', () => openTask(caseTasks.find(task => task.pair_id === current.pair_id)));

    if (state.detail === 'evidence') {
      $('#detail-content').innerHTML = current.evidence.map(item =>
        `<div class="evidence-row"><span class="evidence-source">${escape(item.source)} · source lines ${item.line_start}–${item.line_end}</span><h4>${escape(item.label || 'Source evidence')}</h4><p>${escape(item.summary || item.text)}</p></div>`
      ).join('');
    } else {
      renderTrace(current);
    }
  }

  function renderFinalResponse(trace) {
    const final = trace.final_response;
    if (!final || final.availability !== 'available') {
      return `<div class="rationale-panel"><div class="rationale-heading"><span class="tiny-label">MODEL EXPLANATION</span><span class="prediction-chip">REFUSAL / NO CHOICE</span></div><p>${final?.availability === 'refusal' ? 'This run ended in refusal. No explanation or accepted choice was returned.' : 'No readable final explanation is available in this exported record. The observed actions and outcome are preserved below.'}</p></div>`;
    }
    const evidence = final.evidence || [];
    return `<div class="rationale-panel">` +
      `<div class="rationale-heading"><span class="tiny-label">MODEL’S FINAL EXPLANATION</span><span class="prediction-chip">CHOICE ${escape(final.choice || trace.answer)}${final.confidence != null ? ` · CONFIDENCE ${escape(final.confidence)}` : ''}</span></div>` +
      `<div class="rationale-text">${paragraphs(final.reason)}</div>` +
      (evidence.length ? `<details class="rationale-evidence"><summary>Cited evidence <span>${evidence.length} references +</span></summary>${evidence.map(item => `<div><span>${escape(item.file || item.path || 'Source')}${item.line_start ? ` · L${item.line_start}${item.line_end ? `–${item.line_end}` : ''}` : ''}</span><p>${escape(item.claim || item.reason || item.text || '')}</p></div>`).join('')}</details>` : '') +
      (final.uncertainties?.length ? `<details class="rationale-evidence"><summary>Uncertainties acknowledged by the model <span>+</span></summary><ul>${final.uncertainties.map(item => `<li>${escape(item)}</li>`).join('')}</ul></details>` : '') +
      `<p class="rationale-source">${final.kind === 'model_final_response' ? 'Recorded final response' : 'Curated explanation from the saved response'} · ${escape(final.source?.file || 'accepted response')} · This is the model’s rationale, not a verified reference answer.</p>` +
      `</div>`;
  }

  function renderTrace(current, keepInteractionOpen = false) {
    const models = [...new Set(current.traces.map(trace => trace.model))];
    if (!models.includes(state.model)) state.model = models[0];
    const modelTraces = current.traces.filter(trace => trace.model === state.model).sort((a, b) => a.repeat - b.repeat);
    const repeats = modelTraces.map(t => t.repeat);
    if (!repeats.includes(state.repeat)) state.repeat = repeats[0];
    const trace = modelTraces.find(t => t.repeat === state.repeat);
    const layers = trace.layers || [];
    if (state.layer !== 'all' && !layers.some(layer => layer.id === state.layer)) state.layer = 'all';
    const activeLayer = layers.find(layer => layer.id === state.layer);
    const events = trace.events.filter(event => state.layer === 'all' || event.layer === state.layer);

    $('#detail-content').innerHTML =
      `<div class="trace-selectors">` +
        `<div class="selector-row"><span class="selector-label">Model</span><div class="pill-group" role="group" aria-label="Select model">${models.map(m => `<button type="button" class="pill-btn ${m === state.model ? 'active' : ''}" data-trace-model="${escape(m)}" aria-pressed="${m === state.model}">${modelShortLabel(m)}</button>`).join('')}</div></div>` +
        `<div class="selector-row"><span class="selector-label">Repeat</span><div class="pill-group" role="group" aria-label="Select repeat">${modelTraces.map(t => `<button type="button" class="pill-btn ${t.repeat === state.repeat ? 'active' : ''} ${t.status !== 'valid' ? 'is-refusal' : ''}" data-trace-repeat="${t.repeat}" aria-pressed="${t.repeat === state.repeat}">Repeat ${t.repeat}${t.status !== 'valid' ? ' <span class="pill-sub">refusal</span>' : t.answer ? ` <span class="pill-sub">${escape(t.answer)}</span>` : ''}</button>`).join('')}</div></div>` +
      `</div>` +
      `<div class="trace-info"><span>${escape(trace.run_label || modelLabel(trace.model))}</span><span>STATUS · ${escape(trace.status).toUpperCase()}</span><span>${trace.accepted_turn ? `ACCEPTED TURN · ${trace.accepted_turn}` : 'NO ACCEPTED ANSWER'}</span></div>` +
      renderFinalResponse(trace) +
      `<details class="interaction-details"${keepInteractionOpen ? ' open' : ''}>` +
        `<summary>${current.mode === 'agent' ? 'Follow the inspection steps' : 'See the response record'} <span>${trace.events.length} recorded events +</span></summary>` +
        (trace.analysis_summary?.text ? `<p class="analysis-disclosure"><span class="tiny-label">EDITORIAL SUMMARY</span>${escape(trace.analysis_summary.text)}</p>` : '') +
        (layers.length > 1
          ? `<div class="trace-layer-bar" role="group" aria-label="Filter run layer">` +
            `<span class="selector-label">Layer</span>` +
            `<button type="button" class="pill-btn ${state.layer === 'all' ? 'active' : ''}" data-trace-layer="all">All (${layers.length})</button>` +
            layers.map(layer => `<button type="button" class="pill-btn ${layer.id === state.layer ? 'active' : ''}" data-trace-layer="${escape(layer.id)}">${escape(layer.label)}</button>`).join('') +
            `</div>`
          : '') +
        (activeLayer ? `<div class="trace-info"><span>LAYER · ${escape(activeLayer.raw_status).toUpperCase()}</span><span>${activeLayer.selected ? 'SELECTED' : 'NOT SELECTED'}</span></div>` : '') +
        `<div class="trace-events">${events.map((event, index) =>
          `<div class="trace-event"><span class="trace-index">${event.turn ?? String(index + 1).padStart(2, '0')}</span><div>` +
          `<h4>${escape(event.title)}</h4>` +
          `<span class="event-layer">${escape(layers.find(layer => layer.id === event.layer)?.label || event.layer || '')}</span>` +
          `<p>${escape(event.detail)}</p>` +
          (event.analysis?.text ? `<div class="event-analysis"><span class="tiny-label">${event.analysis.kind === 'missing' ? 'ANALYSIS AVAILABILITY' : event.analysis.kind === 'model_summary' ? 'RETURNED MODEL SUMMARY' : event.analysis.kind === 'model_message_excerpt' ? 'RETURNED MODEL MESSAGE' : event.analysis.kind === 'model_final_reason' ? 'MODEL’S FINAL REASON' : 'OBSERVATION FROM THE RECORD'}</span><p>${escape(event.analysis.text)}</p>${event.analysis.basis ? `<span class="analysis-basis">${escape(event.analysis.basis)}</span>` : ''}</div>` : '') +
          (event.final_evidence_links?.length ? `<details class="linked-claims"><summary>How these passages appear in the final explanation <span>${event.final_evidence_links.length} claims +</span></summary><p class="link-timing-note">These are later claims from the final response, not thoughts recorded at this step.</p>${event.final_evidence_links.map(item => `<div><span>${escape(item.file)} · L${item.line_start}–${item.line_end}</span><p>${escape(item.claim)}</p></div>`).join('')}</details>` : '') +
          (event.tools?.length ? `<details class="tool-details"><summary>Inspect ${event.tools.length} tool call${event.tools.length === 1 ? '' : 's'} +</summary><pre>${escape(event.tools.map(tool => `${tool.name}(${JSON.stringify(tool.arguments)})${tool.error ? ' · tool error' : ''}${tool.returned_range ? `\n  → returned lines ${tool.returned_range.start}–${tool.returned_range.end} (${tool.returned_range.count} lines)` : tool.returned_file_count != null ? `\n  → returned ${tool.returned_file_count} files` : ''}`).join('\n'))}</pre></details>` : '') +
          `</div></div>`
        ).join('')}</div>` +
        `<p class="trace-caption">Recorded model explanations and editorial observations are labeled separately. Empty or encrypted intermediate reasoning is not reconstructed. Turn numbers and original/recovery layer distinctions are preserved.</p>` +
      `</details>`;

    $$('[data-trace-model]').forEach(btn => btn.addEventListener('click', () => {
      state.model = btn.dataset.traceModel;
      state.layer = 'all';
      renderTrace(current);
    }));
    $$('[data-trace-repeat]').forEach(btn => btn.addEventListener('click', () => {
      state.repeat = Number(btn.dataset.traceRepeat);
      state.layer = 'all';
      renderTrace(current);
    }));
    $$('[data-trace-layer]').forEach(btn => btn.addEventListener('click', () => {
      state.layer = btn.dataset.traceLayer;
      renderTrace(current, true);
    }));
  }

  renderLeaderboard();
  renderCatalog();
  renderCase();
})();
