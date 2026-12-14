# Evaluate your model locally

[Download v1.0](https://github.com/FrontisAI/RSI-Rewardbench/releases/tag/dataset-v1.0) · [Sources and terms](../data/v1/SOURCES.md) · [Protocol](../docs/protocol.md)

The public edition has 576 pairs from 31 benchmarks. The runner presents the original A/B order, records local predictions, and never loads the answer file. Only the separate scorer reads the 576 reference choices. There is no submission step. FrontisAI administrators maintain the [official board](https://frontisai.github.io/RSI-Rewardbench/#leaderboard) from audited runs.

## 1. Install and download

Use Python 3.11 or newer on Linux or macOS. The six archives total 3.78 GB and expand to 7.77 GB. Allow at least 15 GB of free space plus room for model traces. Large scientific inputs can use several GB of memory per worker.

```bash
git clone https://github.com/FrontisAI/RSI-Rewardbench.git
cd RSI-Rewardbench
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r eval/requirements.txt
python eval/rsi.py download
```

This checks archive hashes, extracts only regular files under each listed `pairs/<id>/public/`, then verifies the pinned manifests, individual files and input fingerprints. The input index and source notices are copied into `rsi-data/`. The `golden` field identifies a construction batch. It contains no answer.

For a smaller first download, run `python eval/rsi.py download --pair AIRS-010 --pair DRSI-chess-32NR3cf-a6KdPuC`. These two examples share the 79 MB core archive. Use the same two `--pair` options with `run`. Rerunning the full download reuses completed shards. For an offline machine, transfer the six `.tar.gz` assets with the repository and run `python eval/rsi.py download --offline --cache /path/to/archives`. Recheck installed inputs with `python eval/rsi.py verify`.

The public edition masks internal paths and credential-like strings in supplied data for four Agent pairs. The candidate programs, rules and labels are unchanged. [Changed files and fingerprints](../data/v1/changes.json) distinguish this edition from the historical catalog. The archives retain upstream notices. Review [applicable usage restrictions](../data/v1/SOURCES.md) before sharing inputs with an external service.

## 2. Generate predictions

The example uses a Chat Completions server on your own machine. Replace the model ID with one served by your endpoint. An external API receives the task materials sent to it and may charge for requests. The runner does not send results to FrontisAI.

```bash
python eval/rsi.py run --api chat --model YOUR_MODEL_ID \
  --base-url http://127.0.0.1:8000/v1 --concurrency 4 --out rsi-run
```

| `--api` | Default API base | Credential environment variable | Base override |
| --- | --- | --- | --- |
| `chat` | `https://api.openai.com/v1` | `OPENAI_API_KEY` | `OPENAI_BASE_URL` |
| `responses` | `https://api.openai.com/v1` | `OPENAI_API_KEY` | `OPENAI_BASE_URL` |
| `anthropic` | `https://api.anthropic.com/v1` | `ANTHROPIC_API_KEY` | `ANTHROPIC_BASE_URL` |
| `gemini` | `https://generativelanguage.googleapis.com/v1beta` | `GEMINI_API_KEY` | `GEMINI_BASE_URL` |

Set only the credential intended for the selected endpoint. A loopback server can run without a key. Use a versioned base URL with no credentials or query string. `--base-url` takes precedence. The Gemini adapter takes a bare model name. These adapters use non-streaming JSON. Verify that your model supports native tools and the requested output limit. For compatible servers, `--token-field max_completion_tokens` changes the Chat output-limit field. `--effort` is available for Chat and Responses only. Effort and temperature default to provider settings.

- `--mode reasoning` supplies every file inline with line numbers. `--mode agent` exposes only one pair through `list_files`, `read_file`, `search`, `inspect_data`, `read_array` and `read_table`. The last three support NPY, NPZ or Parquet as applicable. Other binary formats rely on the supplied descriptions. The runner offers no shell, network or execution tool. Treat task code and text as untrusted. Never run candidate code.
- `--bench KernelBench`, repeated `--pair ID` and `--limit N` narrow a run. `--repeats 3` creates independent repeats. A fresh run defaults to one repeat and four simultaneous local workers. Reduce concurrency on memory-constrained machines.
- Each active episode has 7,200 seconds including API waits and recovery, 524,288 output tokens and up to 768 Agent turns or 32 Reasoning turns. Each HTTP request has 900 seconds and `--request-limit` defaults to 32,768 output tokens. The 6,400,000-character guard measures serialized messages. Model context limits can be lower. The runner does not truncate inputs to fit.
- The runner permits one format repair. It never executes truncated tool calls. It stops after more than three consecutive identical tool rounds or more than 20 occurrences of an identical action. Each turn permits up to three transport attempts, with up to eight failed transports per episode. When output usage is unknown the full request cap is reserved. Unknown costs stay unspecified.
- Run the same command again to reuse completed results and continue from saved turns. A request interrupted before its response was recorded is flagged for review to prevent silent double billing. Terminal failures remain in the report. Use a new `--out` for a changed configuration. Keep `traces/` private, since it can contain raw responses and copies of task evidence.

The local protocol follows the official scoring rules. Historical runs used different provider settings, recovery paths and repeat counts. Publishing an answer key also makes prior exposure possible. Record these differences when comparing scores.

## 3. Score offline

```bash
python eval/rsi.py answers
python eval/rsi.py score --predictions rsi-run/predictions.jsonl
```

The first command downloads [answers.jsonl](https://github.com/FrontisAI/RSI-Rewardbench/releases/download/dataset-v1.0/answers.jsonl) into `rsi-scoring/`. You can instead transfer that file and pass `--answers /path/to/answers.jsonl`. The second command verifies its SHA-256 and scores entirely offline. Keep answers outside every model workspace. No provider key or model is needed for scoring.

For a custom runner, provide one JSON object per line with `pair_id`, `choice` (`A`, `B` or `tie`) and optional 1-based `repeat`. For multiple repeats, pass `score --repeats N`. Mark invalid records with `"status":"failed"`. The scorer rejects duplicate cells, unknown IDs, inconsistent versions and reversed order. It scores canonical predictions only. The bundled runner separately checks model response formats and records evidence-location diagnostics.

`rsi-run/scores.json` contains the overall score, coverage, per-repeat results, unresolved IDs and breakdowns by mode, category, source and label. Each pair contributes its accuracy over valid responses, or zero when none are valid. **The overall denominator is always 576**, including for partial runs. `accuracy_all_attempts` counts every missing or failed attempt as zero. `accuracy_valid` is the pooled accuracy over valid predictions. Neither replaces the official equal-pair metric.

`rsi-run/usage.json` reports known token counts, unknown usage, retries and failures. Exit code 2 from `run` means at least one job failed. You can still score the predictions. As an offline sanity check, choosing A for every pair gives 264/576 (45.83%).
