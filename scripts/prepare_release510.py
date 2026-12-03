"""Build public aggregate scores from the organizer's frozen release directory.

Usage: python3 scripts/prepare_release510.py /path/to/golden1-3-release-583
Only the aggregate output goes into the public data directory.
"""
import argparse
from collections import Counter
from fractions import Fraction
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = {
    "ml": ("Machine Learning Algorithm Optimization", "机器学习算法优化"),
    "training": ("Model Training & Weight Optimization", "模型训练与权重优化"),
    "systems": ("Operator Implementation & Inference Execution", "算子实现与推理执行"),
    "solving": ("Mathematical Solving & Decision Control", "数学求解与决策控制"),
}
MODELS = {
    "gpt-6.1-sol:xhigh": "GPT 6.1 Sol xhigh",
    "gemini-4-argon": "Gemini 4 Argon",
    "claude-opus-5-5": "Claude Opus 5.5 high",
    "gpt-6.1-terra": "GPT 6.1 Terra default",
    "claude-sonnet-5-5": "Claude Sonnet 5.5",
    "hy4": "hy4",
    "qwen3.8-flash": "Qwen3.8 Flash",
    "glm-5.3-flash": "GLM 5.3 Flash",
    "kimi-k2.6": "Kimi K2.6",
    "deepseek-v4.1-flash": "DeepSeek v4.1 Flash",
}
MODES = ("agent", "reasoning")


def load_index(path):
    result = {}
    for line in path.read_text().splitlines():
        item = json.loads(line)
        key = (item["golden"], item["pair_id"])
        if key in result:
            raise ValueError(f"Duplicate pair in {path.name}: {key}")
        result[key] = item
    return result


def category_index(path):
    by_label = {label: key for key, (_, label) in CATEGORIES.items()}
    mapping = {}
    category = None
    for line in path.read_text().splitlines():
        if line.startswith("## "):
            category = by_label[line[3:].strip()]
        elif category and (match := re.match(r"^\| ([^|]+?) \| Golden([23]) \| ([^|]+?) \|", line)):
            pair, cohort, bench = match.groups()
            key = (int(cohort), pair)
            if key in mapping:
                raise ValueError(f"Pair has multiple category assignments: {key}")
            mapping[key] = (category, bench)
    return mapping


def selected_pairs(directory):
    assignments = category_index(directory / "510题四类分布与逐题映射.md")
    manifest = load_index(directory / "583题发布清单.jsonl")
    results = load_index(directory / "逐题计分.jsonl")
    # The frozen cohort was selected with eleven configurations. Removing a
    # displayed model must never expand its denominator.
    expected_models = set(MODELS) | {"gpt-6.1-sol"}
    if manifest.keys() != results.keys() or len(results) != 583:
        raise ValueError("Manifest and results must identify the same 583 pairs.")
    selected = []
    for key, item in results.items():
        models = item["models"]
        cohort = key[0]
        common = all(cell["valid"] > 0 for cell in models.values())
        if set(models) != expected_models or common != item["common_to_all"] or common != (key in assignments):
            raise ValueError(f"Inconsistent common-pair scope: {key}")
        if not common:
            continue
        cat, bench = assignments[key]
        meta = manifest[key]
        mode, gold = meta["mode"], item["gold"]
        if mode not in MODES or bench != item["bench"] or bench != meta["bench"] or gold != meta["gold"]:
            raise ValueError(f"Inconsistent metadata: {key}")
        if gold not in ("A", "B", "tie"):
            raise ValueError(f"Invalid gold label: {key}")
        scores = {}
        for model in MODELS:
            cell = models[model]
            planned = 3 if cohort == 2 else 1
            runs = cell["runs"]
            answers = [run["choice"] for run in runs if run["choice"] is not None]
            valid, correct = len(answers), answers.count(gold)
            if sorted(run["repeat"] for run in runs) != list(range(1, planned + 1)):
                raise ValueError(f"Invalid repeat IDs: {key}, {model}")
            if valid != cell["valid"] or correct != cell["correct"] or cell["status"] != "scored":
                raise ValueError(f"Inconsistent repeat counts: {key}, {model}")
            fraction = Fraction(correct, valid)
            if fraction != Fraction(cell["question_score"]):
                raise ValueError(f"Inconsistent question score: {key}, {model}")
            scores[model] = (fraction, valid, planned)
        selected.append(dict(category=cat, cohort=cohort, bench=bench, mode=mode, gold=gold, scores=scores))
    if len(selected) != len(assignments) or len(selected) != 510:
        raise ValueError("Expected exactly the 510 classified common pairs.")
    return selected


def grouped(pairs, field):
    groups = {}
    for pair in pairs:
        groups.setdefault(pair[field], []).append(pair)
    return groups


def mode_counts(pairs):
    counts = Counter(p["mode"] for p in pairs)
    return {mode: counts[mode] for mode in MODES}


def leaderboard(pairs):
    n = len(pairs)
    labels = Counter(pair["gold"] for pair in pairs)
    benches = sorted(grouped(pairs, "bench").items(), key=lambda kv: (-len(kv[1]), kv[0]))
    scored = []
    for model, name in MODELS.items():
        fraction_sum, valid, planned = map(sum, zip(*(p["scores"][model] for p in pairs)))
        accuracy = fraction_sum / n
        breakdown = [
            dict(name=bench, pairs=len(group), accuracy=float(sum(p["scores"][model][0] for p in group) / len(group)))
            for bench, group in benches
        ]
        scored.append((accuracy, dict(id=model, name=name, accuracy=float(accuracy),
                                      valid=valid, planned=planned, benchmarks=breakdown)))
    rows = []
    previous = None
    for position, (accuracy, row) in enumerate(sorted(scored, key=lambda entry: -entry[0]), 1):
        rank = position if accuracy != previous else rows[-1]["rank"]
        rows.append(dict(row, rank=rank))
        previous = accuracy
    # Uniform refers specifically to A/B/tie; unresolved is never a gold label.
    return dict(pairs=n, rows=rows, baselines={
        "uniform": 1/3, "random_ab": (labels["A"] + labels["B"]) / (2*n), "always_a": labels["A"]/n,
    })


def generate(directory):
    pairs = selected_pairs(directory)
    by_category = grouped(pairs, "category")
    categories = []
    boards = {}
    for key in ("all", *CATEGORIES):
        group = pairs if key == "all" else by_category[key]
        by_mode = grouped(group, "mode")
        boards[key] = {"all": leaderboard(group), **{mode: leaderboard(by_mode[mode]) for mode in MODES}}
        if key in CATEGORIES:
            name, zh = CATEGORIES[key]
            benches = sorted(grouped(group, "bench").items(), key=lambda kv: (-len(kv[1]), kv[0]))
            categories.append(dict(id=key, name=name, name_zh=zh, pairs=len(group), modes=mode_counts(group),
                                   benchmarks=[dict(name=b, pairs=len(ps), **mode_counts(ps)) for b, ps in benches]))
    return dict(schema_version=1, pair_count=len(pairs), benchmark_count=len(grouped(pairs, "bench")),
                model_count=len(MODELS), modes=mode_counts(pairs), categories=categories,
                cohorts={f"golden{n}": len(ps) for n, ps in sorted(grouped(pairs, "cohort").items())},
                models=[dict(id=m, name=name) for m, name in MODELS.items()], boards=boards)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("release_directory", type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / "data/public-release-510.json")
    args = parser.parse_args()
    args.output.write_text(json.dumps(generate(args.release_directory), ensure_ascii=False, separators=(",", ":"))+"\n")
