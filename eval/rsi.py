"""RSI-Rewardbench self-evaluation CLI. Python 3.11+."""

import argparse
import asyncio
import os
import sys
from pathlib import Path

import dataset


def positive(value):
    n = int(value)
    if n < 1:
        raise argparse.ArgumentTypeError("Use a positive integer")
    return n


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    cmd = parser.add_subparsers(dest="action", required=True)
    for name in ["download", "verify", "run"]:
        p = cmd.add_parser(name)
        p.add_argument("--data", type=Path, default=Path("rsi-data"))
        p.add_argument("--pair", action="append", help="Repeat for each requested pair")
        p.add_argument("--mode", choices=["reasoning", "agent"])
        p.add_argument("--bench")
        p.add_argument("--limit", type=positive)
        if name == "download":
            p.add_argument(
                "--cache", type=Path, help="Directory containing release archives"
            )
            p.add_argument("--offline", action="store_true")
        if name == "run":
            p.add_argument("--model", required=True)
            p.add_argument(
                "--api",
                choices=["chat", "responses", "anthropic", "gemini"],
                default="chat",
            )
            p.add_argument("--out", type=Path, default=Path("rsi-run"))
            p.add_argument(
                "--base-url", help="Versioned base, e.g. http://localhost:8000/v1"
            )
            p.add_argument("--concurrency", type=positive, default=4)
            p.add_argument("--repeats", type=positive, default=1)
            p.add_argument("--request-limit", type=positive, default=32768)
            p.add_argument(
                "--token-field",
                choices=["max_tokens", "max_completion_tokens"],
                default="max_tokens",
            )
            p.add_argument("--effort")
    p = cmd.add_parser(
        "answers", help="Fetch the separate answer file for offline scoring"
    )
    p.add_argument("--dir", type=Path, default=Path("rsi-scoring"))
    p = cmd.add_parser("score", help="Offline, fixed 576-pair denominator")
    p.add_argument(
        "--predictions", type=Path, default=Path("rsi-run/predictions.jsonl")
    )
    p.add_argument("--answers", type=Path, default=Path("rsi-scoring/answers.jsonl"))
    p.add_argument("--repeats", type=positive)
    p.add_argument("--output", type=Path)
    args = parser.parse_args()
    spec, rows = dataset.load_catalog()
    if args.action == "answers":
        print(dataset.fetch(spec["answers"], args.dir))
    elif args.action == "score":
        import score

        score.score(args, spec, rows)
    else:
        rows = dataset.selected(args, rows)
        if args.action == "download":
            dataset.download(args, spec, rows)
        elif args.action == "verify":
            dataset.verify(args.data, rows)
        else:
            import runner

            if args.request_limit > 32768:
                parser.error("request-limit cannot exceed 32768")
            asyncio.run(runner.run(args, rows))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, ImportError) as exc:
        sys.exit(f"Error: {exc}")
