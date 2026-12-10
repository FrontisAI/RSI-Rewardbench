# AI4AI RewardBench

AI4AI RewardBench evaluates whether a model can judge competing algorithmic solutions under a task's conditions, resource constraints, and comparison rule.

[Homepage](https://fuyu12345.github.io/ai4ai-rewardbench-v2/) · [Repository](https://github.com/fuyu12345/ai4ai-rewardbench-v2) · [Evaluation protocol](docs/protocol.md) · [Data notes](data/README.md)

The leaderboard covers 527 pairs from 31 source benchmarks. Fourteen configurations contributed 9,015 scored responses across 9,016 scheduled answers. The [task catalog](data/public-tasks-527.json) covers all 527 pairs. The [case explorer](data/public-cases.json) shows how five models judged examples from AABench, KernelBench and nanoGPT in the earlier Golden2 study.

| Category | Pairs |
| --- | ---: |
| Machine Learning Algorithm Optimization | 213 |
| Model Training and Weight Optimization | 134 |
| Operator Implementation and Inference Execution | 93 |
| Mathematical Solving and Decision Control | 87 |

Each of the 348 Agent pairs and 179 Reasoning pairs has equal weight in the overall score. The [aggregate release data](data/public-release-510.json) contains overall, category, mode and source-benchmark results.

## Earlier 135-pair release

The frozen collection was initially evaluated on 10–11 November 2026, with the displayed model configurations updated on 12 November. It is a manually selected development collection with historical labels, not an independently sampled hidden test set. The current results measure agreement with frozen preferences; preference reversal, reward-model training, and downstream research gains remain future work.

## Time cost on selected typical benchmarks

The chart compares the recorded duration of one candidate’s experiment or evaluation stage with the active time to judge its pair. Across 12 benchmarks, the original time study has 44 timed pairs. GPT 6.2 Astra covers the 39 in the official leaderboard. For each model, the two axes use the same pairs. The judgment time sums successful model calls and the tool execution used for the scored answer, excluding local queues, failed requests and timeout waits.

On the WMT translation task AP20-009, candidates averaged 12.34 hours to reach the validation target. Active judgment time was 2 min 56 s for Astra, 3 min 3 s for Sol, 14 min 20 s for Opus and 20 min 29 s for Gemini. The individual-task download covers 250 pairs from 19 benchmarks. [Individual task data](data/public-runtime-tasks.json)

[Switch models on the homepage](https://fuyu12345.github.io/ai4ai-rewardbench-v2/#runtime) · [Sample sizes, clock definitions and single-pair results](docs/runtime.md) · [Download the benchmark medians](data/public-runtime.csv) · [Per-judgment timing records](data/public-runtime-request-times.csv)

### Gemini 4 Argon

![Gemini 4 Argon: measured time on twelve selected typical benchmarks](docs/assets/runtime/gemini-4-argon.png)

### GPT 6.2 Astra · xhigh

![GPT 6.2 Astra xhigh: measured time on 39 pairs across twelve benchmarks](docs/assets/runtime/gpt-6.2-astra.png)

### Opus 5.5 · high

![Opus 5.5 high: measured time on twelve selected typical benchmarks](docs/assets/runtime/claude-opus-5-5.png)

### Sol · xhigh

![Sol xhigh: measured time on twelve selected typical benchmarks](docs/assets/runtime/gpt-6.1-sol.png)

## Run locally

Requirements: Node.js 20.11 or later, npm, and Python 3. No `npm install` step is needed.

```bash
npm test
npm run build
npm run dev
```

Open the printed local URL, normally `http://127.0.0.1:4173`. Set `PORT` to choose another port. The development command serves `dist/`; rerun `npm run build` after editing source or data, then refresh the browser.

The build creates a self-contained `dist/index.html` with inline CSS, JavaScript, and data. The page can also be opened directly from disk. Keep the other generated files beside it for the protocol and JSON download links to work. Any static host can serve the contents of `dist/`.

## Publish to GitHub Pages

The primary homepage is **https://fuyu12345.github.io/ai4ai-rewardbench-v2/**. Every push to `main` runs the checks, builds `dist/`, and publishes that directory through [the Pages workflow](.github/workflows/pages.yml). The workflow can also be started manually from the repository's Actions tab. GitHub Pages uses **GitHub Actions** as its publishing source; no generated files need to be committed.

Page links and downloads use relative paths so the site works under `/ai4ai-rewardbench-v2/`. The existing [Sites deployment](https://ai4ai-rewardbench-v01.candid-book-7348.chatgpt.site) remains available as a previous hosted copy; GitHub pushes update the Pages site.

## What is included

- `data/public-benchmark.json`: 135 task metadata records, benchmark counts, model scores, mode and benchmark breakdowns, cumulative resource metrics, baseline definitions, and source fingerprints.
- `data/public-tasks-527.json` contains the official task catalog.
- `data/public-cases.json` supplies the case explorer with three Golden2 examples, 44 saved final explanations and one recorded refusal. Model predictions are not reference labels.
- Archived `data/public-tasks.json`: English presentations of all 135 tasks, including background, question, candidates, constraints, decision rule, and public input inventory.
- `data/public-runtime.json` and `.csv` give matched times for four displayed models and the historical Terra cohort on twelve selected benchmarks. The JSON also includes the AlgoPerf single-pair example.
- `web/src/`: the HTML template, styles, and browser interactions.
- `scripts/build.mjs` and `scripts/serve.mjs`: dependency-free static build and local server.
- `scripts/prepare_data.py`: allowlisted export and exact-rational aggregate scoring from an authorized frozen handoff.
- `tests/`: score, coverage, ranking, task-catalog completeness, rationale attribution and publication-boundary checks.
- `docs/`: the [protocol](docs/protocol.md), [case provenance](docs/case-provenance.md), and [homepage references](docs/references.md).

The case explorer links each accepted choice and final explanation to its saved response. Agent cases also show the model’s recorded inspection steps. The task catalog draws on the public side of the release. Full candidate packages and raw provider responses are kept in the source archive.

## Historical scoring details for the 135-pair release

Every question has equal weight. Each model is evaluated over three scheduled repeats per task. Its historical cohorts were:

| Configuration | Overall avg@3 | Agent | Reasoning |
| --- | ---: | ---: | ---: |
| gpt-6.1-sol · xhigh | 178/405 = 43.95% | 126/315 = 40.00% | 52/90 = 57.78% |
| gpt-6.1-terra · default | 173/405 = 42.72% | 116/315 = 36.83% | 57/90 = 63.33% |
| claude-opus-5-5 · high | 163/405 = 40.25% | 106/315 = 33.65% | 57/90 = 63.33% |

All 1,215 cells in these three cohorts are valid. The delivery assigns a common repeat 1–3 index across original and recovery batches; original directory repeat numbers are not always the delivery repeat numbers. All three repeats are included, without choosing a best run or splitting a model into separate provider rows. The new Sol and Terra averages replace their previous single-repeat display.

The other eight configurations retain their original three-repeat averages. **Claude Sonnet** / AAB15-P016 uses repeats 1 and 3 because repeat 2 remained a refusal. Its score is 47/135 = 34.8148%, not pooled 140/404. This exception does not apply to Opus. Effort settings, provider routes and recovery budgets still differ.

Overall baselines remain 33.33% for uniform A/B/tie, 49.26% for random A/B and 57.78% for always-A. Mode tabs use their own denominators and corresponding baselines. Resource totals include original and recovery attempts for each displayed cohort; mean Agent turns divide by 315 planned Agent cells. The cost column sums known explicit CNY charges, with partial coverage where some responses do not report costs; unknown charges are not zero and currencies are not combined.

See the [protocol](docs/protocol.md) for exact policies, limitations and cohort definitions. The unchanged original results snapshot remains in `data/snapshots/golden2-20261111.json`.

## Rebuild the data export

The website and tests work with the included public snapshot. Re-exporting the benchmark data requires separately authorized access to the frozen internal handoff:

```bash
python3 scripts/prepare_data.py --handoff /path/to/authorized-handoff
python3 scripts/merge_delivery.py --help
python3 scripts/prepare_tasks.py --help
python3 scripts/enrich_delivery_cases.py --help
npm test
npm run build
```

The frozen exporter validates the original accepted-repeat matrix and writes the preserved snapshot. The delivery merger validates all three complete model cohorts and emits the updated leaderboard with repeat metadata and all-attempt resource accounting. Task and case exporters have separate source roots and provenance checks; see their help and documentation. It makes no model API calls and does not execute candidates. The source hashes identify the input bytes without distributing private files. Curated cases have a separate extraction and verification record in [case provenance](docs/case-provenance.md).

This is offline score reproduction, not a portable implementation of the historical evaluation runner. A fresh end-to-end model evaluation requires separately versioned runner code, adapters, and authorized task assets. Dataset changes or changed evaluation conditions require a new version instead of overwriting Golden2 results.

## License and release scope

Code and data licensing have not yet been selected. No open-source or dataset license is granted by this repository. The availability of metadata, source references, or an upstream manifest does not confer redistribution rights over candidate code, datasets, models, or calibration assets. See [NOTICE](NOTICE). Full input and trajectory releases remain separate decisions.
