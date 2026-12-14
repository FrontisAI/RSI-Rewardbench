"""Offline scoring, always on the full frozen index."""

import json
from collections import Counter
from fractions import Fraction

from dataset import sha
from public_adapter import unique


def answers(path, spec):
    if sha(path) != spec["answers"]["sha256"]:
        raise ValueError("Answer file checksum mismatch")
    rows = [
        json.loads(x, object_pairs_hook=unique) for x in path.read_bytes().splitlines()
    ]
    if not all(
        set(r) == {"pair_id", "gold"} and r["gold"] in ("A", "B", "tie") for r in rows
    ):
        raise ValueError("Unexpected answer record")
    return {r["pair_id"]: r["gold"] for r in rows}


def evaluate(rows, labels, predictions, repeats=1):
    index = {r["pair_id"]: r for r in rows}
    if set(index) != set(labels) or len(index) != len(rows):
        raise ValueError("Unmatched answer set")
    if type(repeats) != int or repeats < 1:
        raise ValueError("Bad repeat count")
    got = {}
    for p in predictions:
        pid = p["pair_id"]
        repeat = p.get("repeat", 1)
        if pid not in index or type(repeat) != int or not 1 <= repeat <= repeats:
            raise ValueError("Unexpected prediction ID or repeat")
        if (pid, repeat) in got:
            raise ValueError(f"Duplicate prediction for {pid} repeat {repeat}")
        if (
            p.get("input_sha256", index[pid]["input_sha256"])
            != index[pid]["input_sha256"]
        ):
            raise ValueError(f"Input version mismatch for {pid}")
        if p.get("orientation", "AB") != "AB":
            raise ValueError("Expected original AB order")
        got[pid, repeat] = p

    def summary(ids, rep_range):
        n = len(ids) * len(rep_range)
        valid = correct = 0
        errors = Counter()
        points = Fraction()
        resolved = 0
        for pid in ids:
            hits = accepted = 0
            for rep in rep_range:
                p = got.get((pid, rep))
                if not p:
                    errors["missing"] += 1
                    continue
                if p.get("status", "valid") != "valid" or p.get("choice") not in (
                    "A",
                    "B",
                    "tie",
                ):
                    errors[p.get("error_type") or "invalid"] += 1
                    continue
                valid += 1
                accepted += 1
                hits += p["choice"] == labels[pid]
            if accepted:
                points += Fraction(hits, accepted)
                resolved += 1
            correct += hits
        return dict(
            pairs=len(ids),
            planned=n,
            valid=valid,
            correct=correct,
            coverage=valid / n,
            accuracy=float(points / len(ids)),
            resolved_pairs=resolved,
            accuracy_all_attempts=correct / n,
            accuracy_valid=correct / valid if valid else None,
            errors=dict(errors),
        )

    rr = range(1, repeats + 1)
    result = summary(index, rr)
    result["per_repeat"] = [summary(index, [r]) for r in rr]
    for field in ["bench", "category", "mode", "gold"]:
        values = {
            p: (labels[p] if field == "gold" else row[field])
            for p, row in index.items()
        }
        result[field] = {
            v: summary([p for p, k in values.items() if v == k], rr)
            for v in sorted(set(values.values()))
        }
    result["unresolved"] = [
        {"pair_id": pid, "repeat": i}
        for pid in index
        for i in rr
        if (p := got.get((pid, i), {})).get("status", "valid") != "valid"
        or p.get("choice") not in ("A", "B", "tie")
    ]
    return result


def score(args, spec, rows):
    labels = answers(args.answers, spec)
    predictions = [
        json.loads(line, object_pairs_hook=unique)
        for line in args.predictions.read_bytes().splitlines()
        if line.strip()
    ]
    runs = {p.get("config_sha256") for p in predictions}
    if len(runs) > 1:
        raise ValueError("Mixed run configurations")
    repeats = {p["planned_repeats"] for p in predictions if "planned_repeats" in p}
    if args.repeats is not None:
        repeats.add(args.repeats)
    if len(repeats) > 1:
        raise ValueError("Inconsistent repeat counts")
    result = evaluate(rows, labels, predictions, next(iter(repeats), 1))
    path = args.output or args.predictions.with_name("scores.json")
    if path.resolve() in [args.predictions.resolve(), args.answers.resolve()]:
        raise ValueError("Choose a different output file")
    path.write_text(
        json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    for name, value in [("Overall", result), *result["mode"].items()]:
        print(
            f"{name:10} {value['accuracy']:7.2%}   {value['resolved_pairs']}/{value['pairs']} pairs resolved   {value['valid']}/{value['planned']} attempts valid"
        )
    print("Local report:", path)
