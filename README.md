<p align="center">
  <img src="web/static/og-image.png" alt="RSI-Rewardbench — Can a model judge AI research before it runs?" width="100%">
</p>

# RSI-Rewardbench

**Can a model judge AI research before it runs?**

**RSI-Rewardbench** evaluates whether frontier AI models can predict which of two candidate solutions to a real AI research task will perform better—**strictly without executing code or seeing sandbox outcomes**. Every preference pair is drawn from real agent runs across 31 public AI-for-AI benchmarks and scored against the measured experimental result.

[**Homepage**](https://frontisai.github.io/RSI-Rewardbench/) · [**Research Blog**](https://frontisai.github.io/RSI-Rewardbench/blog/) · [**Interactive Leaderboard**](https://frontisai.github.io/RSI-Rewardbench/#leaderboard) · [**Case Explorer & 527-Pair Catalog**](https://frontisai.github.io/RSI-Rewardbench/#explorer) · [**Evaluation Protocol**](docs/protocol.md) · [**Data Notes**](data/README.md)

---

## Release at a Glance

| Metric | Value |
| :--- | :--- |
| **Preference Pairs** | **527** expert-verified pairs (`348` Agent · `179` Reasoning) |
| **Source Benchmarks** | **31** public AI-for-AI benchmarks across 4 technical domains |
| **Evaluated Models** | **14** frontier configurations (`7` Closed-source · `7` Open-weight) |
| **Scored Answers** | **9,015** valid judgments (`9,016` scheduled) |
| **Primary Metric** | Equal-pair-weight accuracy: $\text{Acc} = \frac{1}{N}\sum_{q=1}^{N} \frac{c_q}{r_q}$ |

### How a Pair Is Built

1. **Real Agent Runs** — Candidates are harvested from actual agent trajectories across 31 public AI-for-AI benchmarks, normalized into a `Bench → Task → Run → Unit` hierarchy linked to measured sandbox returns.
2. **Judged Without Execution** — Conditioned on the task specification, resource budget, comparison rule, and pre-execution research state, the judge compares candidates A and B without running code. On **179 Reasoning** pairs all public materials are provided inline; on **348 Agent** pairs the model inspects realistic multi-file repositories through six read-only manifest tools.
3. **Scored Against Sealed Results** — Measured experimental outcomes remain withheld until the model submits `A`, `B`, or `tie`. All 527 pairs passed automated rubric audits and manual verification by human domain experts.

---

## Official 527-Pair Leaderboard

Every pair carries equal weight in overall accuracy (`Overall`, `Agent`, and `Reasoning`). Active judgment time is the audited mean across all 527 pair means (`successful_request_seconds + tool_seconds`), excluding pre-dispatch queues, failed requests, retry backoff, and timeout waits. Full category, mode, and per-benchmark breakdowns are interactive on the [homepage leaderboard](https://frontisai.github.io/RSI-Rewardbench/#leaderboard).

| Rank | Model Configuration | Type | Overall (527) | Agent (348) | Reasoning (179) | Active Time / Pair |
| ---: | :--- | :--- | ---: | ---: | ---: | ---: |
| **01** | **GPT 6.2 Astra xhigh** | Closed | **60.53%** | **54.31%** | **72.63%** | 1.51 min |
| **02** | **GPT 6.2 Sol xhigh** | Closed | **55.03%** | **50.57%** | 63.69% | 1.72 min |
| **03** | **Gemini 4 Argon** | Closed | **51.30%** | 46.07% | 61.45% | 10.14 min |
| **04** | Claude Opus 5.5 high | Closed | 49.46% | 42.43% | 63.13% | 6.80 min |
| **05** | GPT 6.1 Terra default | Closed | 48.96% | 44.83% | 56.98% | **0.47 min** |
| **06** | Claude Sonnet 5.5 | Closed | 44.40% | 40.04% | 52.89% | 7.18 min |
| **07** | **Kimi K3.1 Pro** *(Top Open)* | Open-weight | **41.18%** | 37.93% | 47.49% | 7.45 min |
| **08** | hy4 | Open-weight | 40.92% | 39.75% | 43.20% | 12.24 min |
| **09** | MiniMax M4 max | Open-weight | 40.42% | 39.37% | 42.46% | 7.22 min |
| **10** | Qwen4 Max xhigh | Closed | 38.52% | 35.34% | 44.69% | 4.58 min |
| **11** | Qwen3.8 Flash | Open-weight | 34.66% | 35.92% | 32.22% | 13.09 min |
| **12** | Kimi K2.6 | Open-weight | 33.02% | 34.10% | 30.91% | 10.77 min |
| **13** | GLM 5.3 Flash | Open-weight | 32.95% | 30.56% | 37.62% | 19.25 min |
| **14** | DeepSeek v4.1 Flash | Open-weight | 30.74% | 30.17% | 31.84% | 10.78 min |

> **Reference Baselines (527 pairs):** Uniform A / B / tie **33.33%** · Random A / B **43.93%** · Always choose A **45.92%**.

### Key Findings

- **High ceiling in Agent workspaces:** Only `GPT 6.2 Astra xhigh` (54.31%) and `GPT 6.2 Sol xhigh` (50.57%) clear 50% on multi-file Agent repositories; 12 of 14 configurations sit below half, and even the #1 model drops 18.3 points from inline Reasoning (72.63%) to Agent mode (54.31%).
- **Closed vs. open-weight gap & domain specialization:** The top six overall configurations are closed-source, while `Kimi K3.1 Pro` (41.18%), `hy4` (40.92%), and `MiniMax M4 max` (40.42%) lead open-weight models. No single model sweeps every track—`Gemini 4 Argon` leads Machine Learning Algorithm Optimization at **59.00%**, while `GPT 6.2 Astra xhigh` leads Training (**55.22%**), Systems (**65.59%**), and Mathematical Solving (**71.26%**).
- **Two-model accuracy–speed Pareto frontier:** Across all 527 pairs, `GPT 6.1 Terra default` is the fastest (**28.2 s/pair** at 48.96%) and `GPT 6.2 Astra xhigh` is the most accurate (**60.53%** at **90.5 s/pair**); every other configuration takes longer and scores lower.
- **Downstream Test-Time Search impact:** Plugging preference models into live 4-choose-1 search yields end-to-end gains across MLE Lite (12h sandbox validity `51.0% → 83.0%`, best-score percentile `75.9 → 82.2`), FrontierOR hard tasks (mean score `0.7894 → 1.3860`, large-instance feasibility `26% → 50%`), and KernelBench (CUDA correctness `50.0% → 58.0%`). See the [Research Blog](https://frontisai.github.io/RSI-Rewardbench/blog/#tts) for full traces and ablations.

---

## Collection & Coverage

The 527 official pairs span four core domains of autonomous AI research ([browse all 31 sources on the homepage](https://frontisai.github.io/RSI-Rewardbench/#dataset)):

| Technical Category | Pairs | Agent / Reasoning | Representative Source Benchmarks | Category Leader |
| :--- | ---: | :---: | :--- | :--- |
| **Machine Learning Algorithm Optimization** | 213 | 133 / 80 | MLE-Bench, MLAgentBench, MLGym, NatureBench, MLSBench, TB-Science | Gemini 4 Argon (`59.00%`) |
| **Model Training & Weight Optimization** | 134 | 119 / 15 | AI4AIbench, PostTrainBench, nanoGPT, AgenticRL-Bench, MLSBench, AlgoPerf | GPT 6.2 Astra xhigh (`55.22%`) |
| **Operator Implementation & Inference Execution** | 93 | 32 / 61 | KernelBench, FastKernels, FlashInfer-Bench, PostTrainBench, RSI-Exam | GPT 6.2 Astra xhigh (`65.59%`) |
| **Mathematical Solving & Decision Control** | 87 | 64 / 23 | EoH, Terminal-Bench Science, RSI-Exam, Finch, AlgoTune, CodeClash | GPT 6.2 Astra xhigh (`71.26%`) |

---

## Alignment with Live AI4AI Execution Benchmarks

Comparing our execution-free 527-pair leaderboard against four live December 2026 AI4AI execution benchmarks strictly on their overlapping models shows strong rank and score agreement at a fraction of the compute cost ([interactive paired charts & scatter plots in the blog](https://frontisai.github.io/RSI-Rewardbench/blog/#finding-ext)):

| External Benchmark | Overlapping Models ($n$) | Spearman $\rho$ | Pearson $r$ | Kendall $\tau$ | External Per-Task Time |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Terminal-Bench Science 0.1** | 9 | **0.917** | **0.890** | 0.833 | 8.0 h (Harbor timeout) |
| **FrontierCS 2** *(pass rate)* | 11 | **0.860** | **0.835** | 0.711 | 5.0 h (official limit) |
| **PostTrainBench v1.2** | 5 | 0.600 | **0.877** | 0.400 | 8.45 h measured (1× H100) |
| **FrontierRSI** *(avg@4)* | 6 | 0.543 | 0.650 | 0.333 | 2.71 h / trial (425 GPU-h / model) |

---

## Experiment Time vs. Active Judgment Time

Across 12 selected typical benchmarks (44 matched pairs; 39 in the official release for GPT 6.2 Astra), active judgment time consistently falls orders of magnitude below running a single candidate experiment. On the AlgoPerf WMT translation pair **AP20-009**, candidates averaged **12.34 hours** to reach the validation target, whereas active judgment took **2 min 56 s** for `GPT 6.2 Astra xhigh` (**252×**), **3 min 3 s** for `Sol xhigh`, **14 min 20 s** for `Claude Opus 5.5 high`, and **20 min 29 s** for `Gemini 4 Argon`.

[Switch models interactively on the homepage](https://frontisai.github.io/RSI-Rewardbench/#runtime) · [Timing methodology](docs/runtime.md) · [Benchmark medians (CSV)](data/public-runtime.csv) · [Individual task data (250 pairs)](data/public-runtime-tasks.json)

![GPT 6.2 Astra xhigh: measured experiment time vs. active judgment time across twelve selected typical benchmarks](docs/assets/runtime/gpt-6.2-astra.png)

<details>
<summary>View timing charts for Gemini 4 Argon, Claude Opus 5.5 high, and Sol xhigh</summary>

#### Gemini 4 Argon
![Gemini 4 Argon: measured time on twelve selected typical benchmarks](docs/assets/runtime/gemini-4-argon.png)

#### Claude Opus 5.5 · high
![Opus 5.5 high: measured time on twelve selected typical benchmarks](docs/assets/runtime/claude-opus-5-5.png)

#### Sol · xhigh
![Sol xhigh: measured time on twelve selected typical benchmarks](docs/assets/runtime/gpt-6.1-sol.png)

</details>

---

## Public Data & Documentation

| Resource | Description | Link |
| :--- | :--- | :--- |
| **Official Leaderboard Export** | All 14 configurations across 527 pairs, 4 categories, 2 modes, and 31 source benchmarks | [`public-release-527.json`](https://frontisai.github.io/RSI-Rewardbench/public-release-527.json) |
| **527-Pair Task Catalog** | English question, candidates, decision rule, and source-file SHA-256 fingerprints | [`data/public-tasks-527.json`](data/public-tasks-527.json) · [Docs](docs/task-catalog.md) |
| **527-Pair Judgment Timings** | Audited per-judgment active request, tool, and pre-dispatch wait times across all 9,015 answers | [`data/public-judgment-times-527.csv`](data/public-judgment-times-527.csv) |
| **Runtime Study Exports** | 12-benchmark medians, per-judgment request timings, Astra audit, and 250-pair individual task clocks | [`data/public-runtime-tasks.json`](data/public-runtime-tasks.json) · [Docs](docs/runtime.md) |
| **Case Studies & Provenance** | Saved responses, citations, and SHA-256 provenance for the interactive case explorer | [`data/public-cases.json`](data/public-cases.json) · [`data/public-cases-527.json`](data/public-cases-527.json) · [Docs](docs/case-provenance.md) |
| **Evaluation Protocol & Data Notes** | Formal metric definition, input-mode isolation rules, and schema documentation | [`docs/protocol.md`](docs/protocol.md) · [`data/README.md`](data/README.md) |

---

## Run Locally & Publish

**Requirements:** Node.js `>= 20.11`, npm, and Python 3. Zero external npm dependencies (`npm install` is not required).

```bash
npm test       # Run all 50 Python data/provenance/timing tests + JS syntax checks
npm run build  # Build self-contained dist/index.html, dist/blog/index.html, and static exports
npm run dev    # Serve dist/ locally (default http://127.0.0.1:4173; override with PORT=...)
```

Every push to `main` automatically runs verification, builds `dist/`, and publishes **https://frontisai.github.io/RSI-Rewardbench/** via [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

---

## License and Release Scope

Code and data licensing have not yet been selected. No open-source or dataset license is granted by this repository. The availability of metadata, source references, or an upstream manifest does not confer redistribution rights over candidate code, datasets, models, or calibration assets. See [NOTICE](NOTICE). Full input and trajectory releases remain separate decisions.
