# RSI-Rewardbench evaluation protocol

The leaderboard compares 15 model configurations on 576 pairs from 31 source benchmarks. For each pair, the judge receives a task, its resource constraints, a comparison rule and evidence about candidates A and B. It predicts which candidate performed better, or whether the candidates tied. The recorded experimental outcome supplies the reference label.

## What the judge sees

| Input mode | Pairs | Evidence available to the judge |
| --- | ---: | --- |
| Agent | 387 | A task description and a manifest of files that the judge can inspect with read-only tools. |
| Reasoning | 189 | The public task materials supplied directly in the prompt. |

Both modes use the pair’s decision rule to interpret the objective, resource limits and tie conditions. The judge makes its decision without running the candidates or seeing the organizer’s reference label.

## Scoring

For each model, a pair’s score is the fraction of its scored answers that match the reference label (unresolved single-repeat pairs score 0 end-to-end). Overall accuracy is the mean of the 576 pair scores. Each pair therefore has equal weight, regardless of how many scored answers it has.

Category, mode and source-benchmark results use the same calculation within the selected group. Baselines use that group’s reference-label distribution. The uniform baseline chooses A, B or tie with equal probability. The random A/B baseline chooses between A and B with equal probability. The always-A baseline chooses A for every pair. [Leaderboard data](https://frontisai.github.io/RSI-Rewardbench/public-release-576.json)

## Interpreting the results

Accuracy measures agreement with recorded outcomes on this curated collection. Each [task catalog entry](https://github.com/FrontisAI/RSI-Rewardbench/blob/main/docs/task-catalog.md) identifies the question and comparison rule for a pair. The [case studies](https://github.com/FrontisAI/RSI-Rewardbench/blob/main/docs/case-provenance.md) show examples of model decisions and the supporting evidence they cited. The [runtime study](https://github.com/FrontisAI/RSI-Rewardbench/blob/main/docs/runtime.md) describes how candidate execution time and active judgment time are measured.
