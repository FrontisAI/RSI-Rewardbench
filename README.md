<p align="center">
  <img src="web/static/og-image.png" alt="RSI-Rewardbench — Can a model judge AI research before it runs?" width="100%">
</p>

# RSI-Rewardbench

**Can a model judge AI research before it runs?**

**RSI-Rewardbench** evaluates whether frontier AI models can predict which of two candidate solutions to a real AI research task will perform better, **strictly without executing code or seeing sandbox outcomes**. Every preference pair is drawn from real agent runs across 31 public AI-for-AI benchmarks and scored against the measured experimental result.

[**Homepage**](https://frontisai.github.io/RSI-Rewardbench/) · [**Research Blog**](https://frontisai.github.io/RSI-Rewardbench/blog/) · [**Interactive Leaderboard**](https://frontisai.github.io/RSI-Rewardbench/#leaderboard) · [**Hugging Face Dataset**](https://huggingface.co/datasets/Rich740804/RSI-Rewardbench) · [**Case Explorer & 576-Pair Catalog**](https://frontisai.github.io/RSI-Rewardbench/#explorer) · [**Evaluation Protocol**](docs/protocol.md) · [**Data Notes**](data/README.md)

---

## Evaluate your own model

[**Download 576 pairs**](https://github.com/FrontisAI/RSI-Rewardbench/releases/tag/dataset-v1.0) · [**Local evaluation guide**](eval/README.md) · [**Sources and attribution**](data/v1/SOURCES.md)

The commands below use the GitHub release. For inputs from Hugging Face, follow the [download and evaluation instructions](https://huggingface.co/datasets/Rich740804/RSI-Rewardbench#download-and-evaluate-locally) to verify the matching input hashes.

Use Python 3.11+ on Linux or macOS. From a clone of this repository, with your virtual environment active, run the following commands. The example connects to a local Chat Completions server. Replace `YOUR_MODEL_ID` with the model it serves.

```bash
python -m pip install -r eval/requirements.txt
python eval/rsi.py download
python eval/rsi.py run --model YOUR_MODEL_ID --base-url http://127.0.0.1:8000/v1
python eval/rsi.py answers
python eval/rsi.py score
```

The six input archives total 3.78 GB. Reference choices are a separate download for offline scoring. Find your results in `rsi-run/scores.json`. The runner never submits a score. FrontisAI administrators update the official leaderboard from audited evaluations. See the [guide](eval/README.md) for a two-pair example, hosted APIs, costs and recovery.

## Release at a Glance

| Metric | Value |
| :--- | :--- |
| **Preference Pairs** | **576** expert-verified pairs (`387` Agent · `189` Reasoning) |
| **Source Benchmarks** | **31** public AI-for-AI benchmarks across 4 technical domains |
| **Evaluated Models** | **16** frontier configurations (`8` Closed-source · `8` Open-weight) |
| **Scored Answers** | **10,852** valid judgments (`10,854` scheduled) |
| **Primary Metric** | Equal-pair-weight accuracy: $\text{Acc} = \frac{1}{N}\sum_{q=1}^{N} \frac{c_q}{r_q}$ |

### How a Pair Is Built

1. **Real Agent Runs** — Candidates are harvested from actual agent trajectories across 31 public AI-for-AI benchmarks, normalized into a `Bench → Task → Run → Unit` hierarchy linked to measured sandbox returns.
2. **Judged Without Execution** — Conditioned on an identical, verified pre-execution research state (task specification, datasets, environment, compute configuration, and task-specific rubric), the judge compares two distinct candidate implementations without running code. On **189 Reasoning** pairs all public materials are provided inline; on **387 Agent** pairs the model inspects realistic multi-file repositories through six read-only manifest tools.
3. **Scored Offline** — The runner keeps the reference choices outside the judge’s workspace. A separate scorer compares each prediction with the measured result. All 576 pairs passed automated rubric audits and manual verification by human domain experts.

---

## Official 576-Pair Leaderboard

<p align="center">
  <img src="docs/assets/leaderboard-576.png" alt="RSI-Rewardbench Official 576-Pair Leaderboard across 16 configurations" width="100%">
</p>

Every pair carries equal weight in overall accuracy (`Overall`, `Agent`, and `Reasoning`), with unresolved single-repeat pairs scored 0 end-to-end. Active judgment time is the audited mean across valid pair means (`successful_request_seconds + tool_seconds`), excluding pre-dispatch queues, failed requests, retry backoff, and timeout waits. Full category, mode, and per-benchmark breakdowns are interactive on the [homepage leaderboard](https://frontisai.github.io/RSI-Rewardbench/#leaderboard).

| Rank | Model Configuration | Type | Overall (576) | Agent (387) | Reasoning (189) | Active Time / Pair |
| ---: | :--- | :--- | ---: | ---: | ---: | ---: |
| **01** | **GPT 6.3 Astra xhigh** | Closed | **66.32%** | **60.72%** | **77.78%** | 3.89 min |
| **02** | **GPT 6.2 Astra xhigh** | Closed | **57.47%** | **51.68%** | 69.31% | 1.48 min |
| **03** | **GPT 6.2 Sol xhigh** | Closed | **52.95%** | 49.35% | 60.32% | 1.71 min |
| **04** | **Gemini 4 Argon** | Closed | **49.19%** | 44.27% | 59.26% | 9.48 min |
| **05** | Claude Opus 5.5 high | Closed | 47.51% | 41.52% | 59.79% | 6.84 min |
| **06** | GPT 6.1 Terra default | Closed | 46.88% | 43.15% | 54.50% | **0.47 min** |
| **07** | Claude Sonnet 5.5 | Closed | 43.40% | 39.62% | 51.15% | 6.95 min |
| **08** | **DeepSeek v4.1 Flash (1214)** *(Top Open)* | Open-weight | **40.28%** | 37.98% | 44.97% | 3.30 min |
| **09** | Kimi K3.1 Pro | Open-weight | 39.58% | 36.69% | 45.50% | 7.31 min |
| **10** | hy4 | Open-weight | 39.53% | 38.33% | 41.98% | 11.97 min |
| **11** | MiniMax M4 max | Open-weight | 38.19% | 37.21% | 40.21% | 7.20 min |
| **12** | Qwen4 Max xhigh | Closed | 38.02% | 35.66% | 42.86% | 4.57 min |
| **13** | Qwen3.8 Flash | Open-weight | 33.80% | 34.88% | 31.57% | 12.43 min |
| **14** | Kimi K2.6 | Open-weight | 32.64% | 33.76% | 30.34% | 10.36 min |
| **15** | GLM 5.3 Flash | Open-weight | 31.89% | 30.06% | 35.63% | 18.78 min |
| **16** | DeepSeek v4.1 Flash (1017) | Open-weight | 30.03% | 29.72% | 30.69% | 10.27 min |

> **Reference Baselines (576 pairs):** Uniform A / B / tie **33.33%** · Random A / B **44.10%** · Always choose A **45.83%**.

### Key Findings

- **GPT 6.3 Astra breaks 60% in Agent workspaces, while 14 of 16 models remain below 50%:** `GPT 6.3 Astra xhigh` reaches **66.32%** overall and **60.72%** in multi-file Agent mode (+9.04 pts over `GPT 6.2 Astra xhigh` at 51.68%), yet still drops 17.1 points from inline Reasoning (77.78%) to Agent repositories.
- **Closed vs. open-weight gap & DeepSeek 1214 leap:** The top seven configurations are closed-source, while `DeepSeek v4.1 Flash (1214)` (**40.28%**, **3.30 min/pair**) jumps **+10.25 points** and **3.1× faster** over its `1017` release (30.03%), edging past `Kimi K3.1 Pro` (39.58%) and `hy4` (39.53%) as the first open-weight model above 40%. `GPT 6.3 Astra xhigh` leads all four research domains, including breaking 50% in Training (**50.90%**) and reaching **82.02%** in Mathematical Solving, yet specialist reversals persist on individual benchmarks (e.g., `Gemini 4 Argon` at **78.0%** on MLAgentBench, `GPT 6.2 Astra` at **61.5%** on AgenticRL-Bench).
- **Three-model accuracy–speed Pareto frontier:** Across all 576 pairs, `GPT 6.1 Terra default` (**28.2 s/pair**, 46.88%), `GPT 6.2 Astra xhigh` (**88.9 s/pair**, 57.47%), and `GPT 6.3 Astra xhigh` (**233.6 s/pair**, 66.32%) form the accuracy–speed Pareto frontier; every other configuration takes longer and scores lower.
- **Calibration breakthrough vs. unanimous anti-signal:** Across all 10,852 valid answers, `GPT 6.3 Astra xhigh` reaches **89.7% accuracy** (104/116) at `≥0.90` confidence (and 84.3% across the 44.1% of pairs at `≥0.80`), unlocking selective execution-free screening. Yet whenever all 16 configurations agree 100%, accuracy plunges to **4.3% (2/47)** due to shared textbook blind spots.
- **Downstream Test-Time Search impact:** Plugging preference models into live 4-choose-1 search yields end-to-end gains across MLE Lite (12h sandbox validity `51.0% → 83.0%`, best-score percentile `75.9 → 82.2`), FrontierOR hard tasks (mean score `0.7894 → 1.3860`, large-instance feasibility `26% → 50%`), and KernelBench (CUDA correctness `50.0% → 58.0%`). See the [Research Blog](https://frontisai.github.io/RSI-Rewardbench/blog/#tts) for full traces, ablations, and discussion of immediate vs. long-horizon research value.

---

## Collection & Coverage

The 576 official pairs span four core domains of autonomous AI research ([browse all 31 sources on the homepage](https://frontisai.github.io/RSI-Rewardbench/#dataset)):

| Technical Category | Pairs | Agent / Reasoning | Representative Source Benchmarks | Category Leader |
| :--- | ---: | :---: | :--- | :--- |
| **Machine Learning Algorithm Optimization** | 225 | 145 / 80 | MLE-Bench, MLAgentBench, MLGym, AutoResearchExam, MLSBench, TB-Science | GPT 6.3 Astra xhigh (`67.11%`) |
| **Model Training & Weight Optimization** | 167 | 142 / 25 | AI4AIbench, PostTrainBench, nanoGPT, AgenticRL-Bench, MLSBench, AlgoPerf | GPT 6.3 Astra xhigh (`50.90%`) |
| **Operator Implementation & Inference Execution** | 95 | 34 / 61 | KernelBench, FastKernels, FlashInfer-Bench, PostTrainBench, RSI-Exam | GPT 6.3 Astra xhigh (`76.84%`) |
| **Mathematical Solving & Decision Control** | 89 | 66 / 23 | EoH, Terminal-Bench Science, RSI-Exam, Finch, AlgoTune, CodeClash | GPT 6.3 Astra xhigh (`82.02%`) |

---

## Alignment with Live AI4AI Execution Benchmarks

Comparing our execution-free 576-pair leaderboard against four live December 2026 AI4AI execution benchmarks strictly on their overlapping models shows strong rank and score agreement at a fraction of the compute cost ([interactive paired charts & scatter plots in the blog](https://frontisai.github.io/RSI-Rewardbench/blog/#finding-ext)):

| External Benchmark | Overlapping Models ($n$) | Spearman $\rho$ | Pearson $r$ | Kendall $\tau$ | External Per-Task Time |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Terminal-Bench Science 0.1** | 9 | **0.917** | **0.884** | 0.833 | 8.0 h (Harbor timeout) |
| **FrontierCS 2** *(pass rate)* | 11 | **0.860** | **0.839** | 0.711 | 5.0 h (official limit) |
| **PostTrainBench v1.2** | 5 | 0.600 | **0.871** | 0.400 | 8.45 h measured (1× H100) |
| **FrontierRSI** *(avg@4)* | 6 | 0.543 | 0.649 | 0.333 | 2.71 h / trial (425 GPU-h / model) |

---

## Experiment Time vs. Active Judgment Time

Across 12 selected typical benchmarks (44 matched pairs; 39 in the official release for GPT 6.2 Astra), active judgment time consistently falls orders of magnitude below running a single candidate experiment. On the AlgoPerf WMT translation pair **AP20-009**, candidates averaged **12.34 hours** to reach the validation target, whereas active judgment took **6 min 58 s** for `GPT 6.3 Astra xhigh` (**106×**, choosing the winning candidate A), **2 min 56 s** for `GPT 6.2 Astra xhigh` (**252×**), **3 min 3 s** for `Sol xhigh`, **14 min 20 s** for `Claude Opus 5.5 high`, and **20 min 29 s** for `Gemini 4 Argon`.

[Switch models interactively on the homepage](https://frontisai.github.io/RSI-Rewardbench/#runtime) · [Timing methodology](docs/runtime.md) · [Benchmark medians (CSV)](data/public-runtime.csv) · [Individual task data (250 pairs)](data/public-runtime-tasks.json)

![GPT 6.3 Astra xhigh: measured experiment time vs. active judgment time across twelve selected typical benchmarks](docs/assets/runtime/gpt-6.3-astra.png)

<details>
<summary>View timing charts for GPT 6.2 Astra xhigh, Gemini 4 Argon, Claude Opus 5.5 high, and Sol xhigh</summary>

#### GPT 6.2 Astra · xhigh
![GPT 6.2 Astra xhigh: measured experiment time vs. active judgment time across twelve selected typical benchmarks](docs/assets/runtime/gpt-6.2-astra.png)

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
| **Official Leaderboard Export** | All 16 configurations across 576 pairs, 4 categories, 2 modes, and 31 source benchmarks | [`public-release-576.json`](https://frontisai.github.io/RSI-Rewardbench/public-release-576.json) |
| **576-Pair Task Catalog** | English question, candidates, decision rule, and source-file SHA-256 fingerprints | [`data/public-tasks-576.json`](data/public-tasks-576.json) · [Docs](docs/task-catalog.md) |
| **576-Pair Judgment Timings** | Audited per-judgment active request, tool, and pre-dispatch wait times across all 10,852 answers | [`data/public-judgment-times-576.csv`](data/public-judgment-times-576.csv) |
| **Runtime Study Exports** | 12-benchmark medians, per-judgment request timings, Astra audit, and 250-pair individual task clocks | [`data/public-runtime-tasks.json`](data/public-runtime-tasks.json) · [Docs](docs/runtime.md) |
| **Case Studies & Provenance** | Saved responses, citations, and SHA-256 provenance for the homepage explorer (576-pair top-5 models) and 4 blog deep cases (all 16 models) | [`data/public-explorer-576.json`](data/public-explorer-576.json) · [`data/public-cases-576.json`](data/public-cases-576.json) · [Docs](docs/case-provenance.md) |
| **Evaluation Protocol & Data Notes** | Formal metric definition, input-mode isolation rules, and schema documentation | [`docs/protocol.md`](docs/protocol.md) · [`data/README.md`](data/README.md) |

---

## Run Locally & Publish

**Requirements:** Node.js `>= 20.11`, npm, and Python 3. Zero external npm dependencies (`npm install` is not required).

```bash
npm test       # Run the Python data/provenance/timing tests + JS syntax checks
npm run build  # Build self-contained dist/index.html, dist/blog/index.html, and static exports
npm run dev    # Serve dist/ locally (default http://127.0.0.1:4173; override with PORT=...)
```

Every push to `main` automatically runs verification, builds `dist/`, and publishes **https://frontisai.github.io/RSI-Rewardbench/** via [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

---

## License and Release Scope

FrontisAI releases its original code under [Apache-2.0](LICENSE) and its database compilation under [ODC-By 1.0](https://opendatacommons.org/licenses/by/1-0/). Individual upstream works retain their own terms, including noncommercial restrictions on some components. See [NOTICE](NOTICE), the [31-source inventory](data/v1/SOURCES.md) and [third-party notices](data/v1/THIRD_PARTY_NOTICES.txt).

For attribution, cite **FrontisAI, RSI-Rewardbench v1.0 (2026)**, link the [dataset release](https://github.com/FrontisAI/RSI-Rewardbench/releases/tag/dataset-v1.0) and credit the upstream benchmarks relevant to your work. The public release includes four [privacy edits](data/v1/changes.json) to input data. Official evaluation evidence, infrastructure paths and full judging traces remain private.
