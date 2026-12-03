# Real experiment time vs. judgment time

Each point compares the time it took to run one candidate with the time a model spent judging a pair of candidates on the same tasks. Switch between Gemini 4 Argon, GPT 6.1 Terra default, Claude Opus 5.5 high and GPT 6.1 Sol xhigh to see how the judgment times change. A point below the dashed diagonal means the model finished sooner. [Interactive chart](https://fuyu12345.github.io/ai4ai-rewardbench-v2/#runtime)

The twelve benchmark points cover **44 pairs and 448 judgments**. The original six points use 31 pairs from the 135-pair release. The six additions use 13 pairs from the 510-pair release. Every model uses the same pairs. AP20-009 appears separately as a single-pair example and already counts toward AlgoPerf. [Public timing data](../data/public-runtime.json) · [CSV](../data/public-runtime.csv)

The README figures can be regenerated from the public JSON with `python3 scripts/render_runtime.py` in an environment with Matplotlib installed.

## What the experiment clock measures

The first six rows give the original release figures. The next six give the newly matched measurements. The threshold for a plotted benchmark median is five minutes of measured candidate execution or of the specified stage. The selection favors tasks with recoverable clocks. Hardware and serving conditions vary across batches.

| Benchmark | Timed pairs | Median for one candidate | Measured interval |
| --- | ---: | ---: | --- |
| AABench | 15 | 12.07 min | Candidate training or construction, plus evaluation on one L20X |
| MLE-Bench | 6 | 7.22 min | Candidate pipeline and grading worker, including any search or worker retries in those runs |
| MLSBench | 1 | 335.64 min | One published environment and seed per run, using the median of 18 environment–seed measurements |
| NatureBench | 1 | 17.00 min | Training/prediction command and grading call, including dispatch overhead |
| PostTrainBench | 3 | 52.67 min | Training stage, excluding loading, export and final evaluation |
| nanoGPT | 5 | 9.53 min | Prescribed single-seed startup, training and validation on eight L20X GPUs |
| MLAgentBench | 5 of 53 | 20.91 min | Candidate training as recorded by Trainer or by summing completed Keras training epochs, including any in-epoch validation |
| AIRS-Bench | 1 of 3 | 11.15 min | AIRS-014 Yelp task, from training start through the first scheduled evaluation at the matched number of training examples |
| AlgoPerf | 3 of 3 | 129.20 min | From run start to the first logged validation meeting the target, taking the median of five observed studies per candidate |
| HPO-RL-Bench | 1 of 1 | 29.39 min | Training start through the last scheduled policy evaluation, averaging three seed runs per candidate |
| AgenticRL-Bench | 2 of 2 | 81.42 min | Final held-out verification of each exported candidate across 38 tasks and 16 trials per task |
| Parameter Golf | 1 of 1 | 75.72 min | Time accumulated by the training timer through 100,000 steps, excluding the separate final sliding-window evaluation |

Coverage fractions for the six additions use the number of pairs from each source in the 510-pair release. For example, the 5 MLAgentBench pairs had matching training clocks for A and B, and AIRS-014 had a comparable first-evaluation timestamp on each side. In the original release, complete clocks were available for 5 of 8 nanoGPT pairs and 1 of 2 NatureBench pairs.

## How the chart aggregates time

- **Experiment time.** For each pair, average the recorded execution times of candidates A and B. Take the median of those pair averages within the benchmark. MLSBench uses the published environment–seed measurements described above.
- **Judgment time.** Pool the recorded durations of individual judgments from the same pairs and take their median. Each model has 93 judgments on the original 31 pairs. The 13 additions contribute 19 more per model, from three Golden2 pairs with three repeats each and ten Golden3 pairs with one repeat each.
- **Retries and queues.** A judgment clock counts the durations of its original and recovery attempts once each. This includes waiting within the job, transport, backoff, model responses and tool interactions. The gap between evaluation batches is excluded.
- **Time ratio.** Divide the plotted experiment median by the plotted judgment median. Above 1×, judging the pair took less time than running one candidate through the named stage. The ratio describes time under the observed hardware and service conditions. Agreement with the benchmark labels is measured in the leaderboard.

MLAgentBench contains both repeat schedules. With repeats pooled, training time divided by judgment time is 8.39× for Gemini, 116.05× for Terra, 23.39× for Opus and 13.68× for Sol. If each pair receives equal weight by first taking its own median judgment time, the corresponding ratios are 4.47×, 39.23×, 4.08× and 11.49×.

## A single pair from AlgoPerf

On **AP20-009**, a WMT translation task, candidate A took 11.26 hours and candidate B took 13.42 hours to first meet the validation target. Their mean was **12.34 hours**. All four judgments finished sooner. Across all three AlgoPerf pairs, Terra's median judgment took 204.78 minutes and the median experiment took 129.20 minutes, so this WMT example gives a different result from the benchmark aggregate.

| Model | Judgment on AP20-009 | Experiment / judgment |
| --- | ---: | ---: |
| Gemini 4 Argon | 29.40 min | 25.18× |
| GPT 6.1 Terra default | 204.42 min | 3.62× |
| Claude Opus 5.5 high | 21.07 min | 35.14× |
| GPT 6.1 Sol xhigh | 54.65 min | 13.55× |
