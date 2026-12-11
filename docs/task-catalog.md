# Task catalog

The catalog covers 527 algorithm comparisons across 31 benchmarks. The `task` field gives the English question about the two submitted candidates. The `decision_rule` field explains how the experiment scores that comparison. The homepage displays both fields from the same record. [Download the catalog](../data/public-tasks-527.json)

## Official question sources

For each pair, `provenance.question_source` identifies the public task statement. The release contains 478 files named `TASK.md` and 49 named `description.md`. Where the statement delegates the objective to a decision rule, workload definition or candidate configuration, the question reflects that material as well. For example, the two KernelBench series use different rules for failed implementations. The 22 KBP750 pairs compare pass/fail outcomes. In the KBV3N series, each pair specifies correctness or correctness-constrained latency, and two invalid implementations require review.

Each catalog entry records its official index row’s `pair_id` and `input_sha256`, the latter under `provenance.public_input_sha256`. A separate SHA-256 digest identifies each public statement and manifest. With the frozen dataset available, run the following check to verify the index, all 527 package bindings, the cited files and the inventory entries.

```bash
python3 scripts/audit_catalog527.py /path/to/golden_pairs_v1
python3 -m unittest discover -s tests -p 'test_catalog527.py'
```
