# RSI-Rewardbench public data

The [leaderboard export](https://frontisai.github.io/RSI-Rewardbench/public-release-576.json) covers 15 model configurations on 576 pairs from 31 benchmarks. Each pair has equal weight. [Evaluation protocol](../docs/protocol.md)

The `boards` object groups results by category and input mode. Each board gives the number of pairs, ranked model accuracies, baseline accuracies and source-benchmark breakdowns. Accuracies are ratios between 0 and 1.

## Inputs and local scoring

[Dataset v1.0](https://github.com/FrontisAI/RSI-Rewardbench/releases/tag/dataset-v1.0) provides six verified archives, a separate `answers.jsonl` file and checksum lists. [Run the evaluator](../eval/README.md). The [public index](v1/index.jsonl) records the source, mode, relative path and fingerprint for every pair. [Privacy edits](v1/changes.json) explain changes from four historical catalog hashes. The [31-source inventory](v1/SOURCES.md) and [notices](v1/THIRD_PARTY_NOTICES.txt) accompany the inputs.

## Tasks and case studies

- [Task catalog](public-tasks-576.json) contains the English question, decision rule and source-file fingerprints for every official pair. [Catalog verification](../docs/task-catalog.md)
- [Homepage case studies](public-explorer-576.json) contain the saved Repeat 1 responses, tool inspection traces, and source evidence for the three official 576-pair examples (`AAB15-P016`, `AREH-018-S`, `KBV3N-083`) across the top five configurations (`GPT 6.3 Astra`, `GPT 6.2 Astra`, `GPT 6.2 Sol`, `Gemini 4 Argon`, `Claude Opus 5.5`). Archived Golden2 3-repeat cases remain in [public-cases.json](public-cases.json). [Case provenance](../docs/case-provenance.md)
- [Blog case data](public-cases-576.json) contains one scored response per official model configuration (all 15 models) for each of the four blog cases (`KBV3N-083`, `AREH-018-S`, `FINCH-025-AG1`, `PTB-P350`), with the selected response file’s SHA-256.

## Leaderboard timing data

Figure 10 uses [per-judgment timing records](public-judgment-times-576.csv) for all 10,276 scored answers. Each row identifies an official configuration, pair and repeat, with separate durations for successful API requests, retained tools, and pre-dispatch waits on those successful calls. The pre-dispatch column is excluded from active time. Tool elapsed time includes I/O and thread scheduling. The first-recorded-response column measures time from dispatch to the first recorded response marker. Some adapters record that marker after receiving the entire response. The model clock starts at client dispatch and ends on receipt of the successful response. Network transit and provider-side waiting are included in that interval. Recoveries are traced to the scored response, excluding discarded turns, failed transports, local queueing, backoff and timeout waits. The build averages valid judgment times within each pair and then averages the timed pair means for each configuration (576 pairs for 14 models, and 575 valid pairs for `qwen3.8-flash` where `PTB-P356` remained unresolved). Accuracy comes from the same official leaderboard rows.

## Runtime study

`public-runtime.json` and `public-runtime.csv` describe the clocks for five model configurations, including archived Terra. The four historical models each contributed 112 judgments across 44 pairs. GPT 6.2 Astra contributed 39 judgments, one for each pair also included in the official 527-pair release. For a partial benchmark, the point’s pair IDs and candidate-time median override the full historical sample for both axes. The benchmark median must reach five minutes of measured candidate time. The public data also identifies AP20-009, a single WMT translation pair included in AlgoPerf. The homepage uses active judgment time, which sums the successful model calls and the tools used for the scored answer. The download includes that total, its two components and the archived job clock. [Per-judgment timing records](public-runtime-request-times.csv)

The Astra audit breaks each of the 39 judgments into successful API calls, failed calls, measured local waits and other job time. [Per-pair audit](public-runtime-astra-audit.csv) · [Timing definitions and sample sizes](../docs/runtime.md)

The [individual task data](public-runtime-tasks.json) covers 250 official pairs from 19 sources. Each entry includes its candidate timings, their source fingerprints, the measured stage and per-run judgment components. Each model cell is the median of those runs. MLE-Bench contributes 89 pairs with comparable worker timestamps. Terminal-Bench Science contributes all 30 official pairs with measured final-verifier intervals.
