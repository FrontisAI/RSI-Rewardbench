# Real experiment time vs. judgment time

Each benchmark point compares one candidate’s measured experiment time with the active time to judge the same pairs. For Gemini 4 Argon, GPT 6.2 Astra xhigh, Opus 5.5 high and GPT 6.1 Sol xhigh, the judgment clock adds the successful model calls and the tools used along the path to the scored response. [Interactive chart](https://fuyu12345.github.io/ai4ai-rewardbench-v2/#runtime)

The benchmark medians cover 12 sources, 44 distinct pairs and 375 judgments across the four displayed models. Gemini, Opus and Sol each have 112 judgments on 44 pairs. Astra has one judgment on each of 39 overlapping pairs. The downloadable data also includes the historical Terra cohort. The individual-task download includes additional matched candidate runs. [Benchmark medians](../data/public-runtime.csv) · [Individual task data](../data/public-runtime-tasks.json)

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
- **Judgment time.** Start each model call at the runner’s dispatch event, after it obtains a local concurrency permit, and stop at receipt of the successful response. Sum those intervals over the path to the scored answer, including any earlier turns retained on recovery. Add actual execution of the tools used on that path, counting each invocation once. First compute the active time for each scored run, then take the median of the runs on the matched pairs for each benchmark. [Per-judgment timing records](../data/public-runtime-request-times.csv)
- **Excluded time.** The active clock omits failed transport attempts, local API queues, backoff, idle gaps, timeout waits and discarded branches. The client measures successful calls end to end. It cannot isolate network transit or provider-internal queueing across all four configurations. The tool clock measures execution as observed by the runner.
- **Sample sizes.** Each historical model contributes 93 judgments on the original timing set and 19 on the additional 13 pairs. Astra contributes one judgment per matched pair. The two axes use the same pairs for each model.
- **Ratio.** Divide the median measured experiment time by the median active judgment time. A ratio above 1 means judging was faster on these measurements. Sample sizes, execution stages and serving environments vary across benchmarks.

## GPT 6.2 Astra coverage

The official 527-pair index matches 39 of the 44 timing-study IDs to valid Astra responses. Both axes use the same IDs. AABench covers 14 of the historical 15 pairs, PostTrainBench covers 2 of 3, and nanoGPT covers 2 of 5. The matched candidate-time medians for these points are 938.7 s, 3,402.9 s and 570.3 s, respectively. The other nine benchmarks have full coverage.

The 39 scored trajectories contain 228 successful calls. Adding retained tool execution gives a median judgment time of **1 min 44 s**, with the longest taking **5 min 29 s**. For reproduction, the archived job-time fields in the downloads include failed attempts, queueing and waits. Twenty-five Astra judgments included an attempt that reached the two-hour timeout. [Astra timing audit](../data/public-runtime-astra-audit.csv)

## Individual timed tasks

We checked all 31 official sources for paired candidate timings. The individual-task download covers **250 official pairs across 19 benchmarks**, with 1,286 timed judgments from the four displayed configurations. For the other 12 sources, the available records covered shared matches, individual operations, development progress or incomplete candidate runs. The download includes seven sources beyond the original benchmark plot, covering MLGym, RSI-Exam, Terminal-Bench Science, AutoResearchExam, Finch, ALE EvoTrace and EoH. The original 12-point scatterplot continues to use its matched timing-study sample. For example, its MLE-Bench point covers six pairs, while the download includes 89 MLE-Bench pairs with measured scoring-worker runs. [Candidate clocks, source hashes and judgment timings](../data/public-runtime-tasks.json)

Each pair record gives the measured stage, the candidate time and each model’s median judgment time. Divide the candidate time by the judgment time to recover the ratio. Both candidate times must be observed. MLS15-002 uses its published pooled median across 18 environment-and-seed runs. The other records average the two candidate clocks. For ALE EvoTrace and Finch the measured stage covers the sequential inputs processed by the candidate. For Terminal-Bench Science the stage is final verification. Reported computation budgets and sums of concurrent workers’ elapsed times do not provide a candidate wall clock.

ARE-108 and ARL25-002 have timing records for Gemini, Astra and Opus. Every other pair in the download has timing records for all four models.

## A single pair from AlgoPerf

On **AP20-009**, a WMT translation task, candidate A took 11.26 hours and candidate B took 13.42 hours to reach the validation target. Their mean was **12.34 hours**. Astra’s ten successful calls took 2 min 49 s and its 24 tool calls took another 7 s.

| Model | Active judgment time |
| --- | ---: |
| Gemini 4 Argon | 20 min 29 s |
| GPT 6.2 Astra xhigh | 2 min 56 s |
| Claude Opus 5.5 high | 14 min 20 s |
| GPT 6.1 Sol xhigh | 3 min 3 s |
