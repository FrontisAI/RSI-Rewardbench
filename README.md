# RSI-Rewardbench

RSI-Rewardbench evaluates whether a model can judge competing algorithmic solutions under a task's conditions, resource constraints, and comparison rule.

[Homepage](https://frontisai.github.io/RSI-Rewardbench/) · [Repository](https://github.com/FrontisAI/RSI-Rewardbench) · [Evaluation protocol](docs/protocol.md) · [Data notes](data/README.md)

The leaderboard compares 14 model configurations on **527 pairs from 31 benchmarks**. Each pair has a reference label from a recorded experiment. The [task catalog](data/public-tasks-527.json) gives the question, candidates and decision rule for every pair.

| Category | Pairs |
| --- | ---: |
| Machine Learning Algorithm Optimization | 213 |
| Model Training and Weight Optimization | 134 |
| Operator Implementation and Inference Execution | 93 |
| Mathematical Solving and Decision Control | 87 |

The collection includes 348 Agent pairs and 179 Reasoning pairs. Every pair has equal weight in the overall accuracy. The [leaderboard data](https://frontisai.github.io/RSI-Rewardbench/public-release-527.json) includes results by category, input mode and source benchmark.

## Time cost on selected typical benchmarks

The chart compares the recorded duration of one candidate’s experiment or evaluation stage with the active time to judge its pair. Across 12 benchmarks, the timing study covers 44 pairs. GPT 6.2 Astra covers the 39 in the official leaderboard. For each model, the two axes use the same pairs. The judgment time sums successful model calls and the tool execution used for the scored answer, excluding local queues, failed requests and timeout waits.

On the WMT translation task AP20-009, candidates averaged 12.34 hours to reach the validation target. Active judgment time was 2 min 56 s for Astra, 3 min 3 s for Sol, 14 min 20 s for Opus and 20 min 29 s for Gemini. The individual-task download covers 250 pairs from 19 benchmarks. [Individual task data](data/public-runtime-tasks.json)

[Switch models on the homepage](https://frontisai.github.io/RSI-Rewardbench/#runtime) · [Sample sizes, clock definitions and single-pair results](docs/runtime.md) · [Download the benchmark medians](data/public-runtime.csv) · [Per-judgment timing records](data/public-runtime-request-times.csv)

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

The primary homepage is **https://frontisai.github.io/RSI-Rewardbench/**. Every push to `main` runs the checks, builds `dist/`, and publishes that directory through [the Pages workflow](.github/workflows/pages.yml). The workflow can also be started manually from the repository's Actions tab. GitHub Pages uses **GitHub Actions** as its publishing source; no generated files need to be committed.

Page links and downloads use relative paths under `/RSI-Rewardbench/`.

## Explore the benchmark

- [Task catalog](docs/task-catalog.md) explains how each English question is linked to its source files and how to verify all 527 entries.
- [Case studies](https://frontisai.github.io/RSI-Rewardbench/#explorer) show how five models judged examples from AI4AIbench, KernelBench and nanoGPT. [Case provenance](docs/case-provenance.md) links the displayed evidence and explanations to the saved responses.
- [Data notes](data/README.md) describe the leaderboard export and timing records.

## License and release scope

Code and data licensing have not yet been selected. No open-source or dataset license is granted by this repository. The availability of metadata, source references, or an upstream manifest does not confer redistribution rights over candidate code, datasets, models, or calibration assets. See [NOTICE](NOTICE). Full input and trajectory releases remain separate decisions.
