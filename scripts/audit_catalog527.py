"""Verify the published catalog against the frozen public pair packages."""
import argparse
from hashlib import sha256
import json
from pathlib import Path


def digest(path):
    with path.open("rb") as stream:
        checksum = sha256()
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            checksum.update(block)
    return checksum.hexdigest()


def verify(actual, expected, location):
    if actual != expected:
        raise ValueError(f"{location}: expected {expected!r}, found {actual!r}")


def public_path(root, name):
    path = (root / name).resolve()
    if Path(name).is_absolute() or not path.is_relative_to(root):
        raise ValueError(f"Path outside the public package: {name!r}")
    return path


def audit(catalog, root):
    index_file = root / "index.jsonl"
    verify(digest(index_file), catalog["source_index_sha256"], "official index")
    rows = [json.loads(line) for line in index_file.read_text().splitlines()]
    index = {row["pair_id"]: row for row in rows}
    tasks = catalog["tasks"]
    verify(len(rows), len(index), "unique index IDs")
    verify(len(tasks), len(index), "catalog length")
    verify({task["pair_id"] for task in tasks}, set(index), "catalog IDs")
    for task in tasks:
        pair = task["pair_id"]
        row = index[pair]
        for key in ("bench", "mode"):
            verify(task[key], row[key], f"{pair} {key}")
        provenance = task["provenance"]
        verify(provenance["public_input_sha256"], row["input_sha256"], f"{pair} public input")
        package = public_path(root, row["public_root"])
        manifest_file = public_path(package, "manifest.json")
        verify(manifest_file, public_path(root, row["manifest"]), f"{pair} manifest path")
        files = {entry["path"]: entry for entry in json.loads(manifest_file.read_bytes())["files"]}
        sources = {entry["path"]: entry["sha256"] for entry in provenance["source_files"]}
        statement, = (name for name in ("TASK.md", "description.md") if name in files)
        verify(provenance["question_source"], statement, f"{pair} task statement")
        if statement not in sources or "manifest.json" not in sources:
            raise ValueError(f"{pair}: missing statement or manifest in source references")
        for name in files:
            if name.lower() == "decision_rule.json" and name not in sources:
                raise ValueError(f"{pair}: decision rule missing from source references")
        for name, expected in sources.items():
            if name != "manifest.json":
                verify(files[name]["sha256"], expected, f"{pair} manifest entry for {name}")
            verify(digest(public_path(package, name)), expected, f"{pair} {name}")
        for entry in task.get("input_files", []):
            name = entry["path"]
            verify(entry["sha256"], files[name]["sha256"], f"{pair} inventory entry for {name}")
            if "bytes" in entry:
                verify(entry["bytes"], files[name]["bytes"], f"{pair} inventory size for {name}")
        for side, description in task.get("candidates", {}).items():
            candidate = f"{side}/CANDIDATE.json"
            if candidate in sources:
                source = json.loads(public_path(package, candidate).read_bytes())
                verify(description, source["name"], f"{pair} candidate {side}")
    return len(tasks)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("public_root", type=Path, help="Dataset root containing the official index.jsonl")
    parser.add_argument("--catalog", type=Path,
                        default=Path(__file__).resolve().parents[1] / "data/public-tasks-527.json")
    args = parser.parse_args()
    print(f"Verified {audit(json.loads(args.catalog.read_bytes()), args.public_root.resolve())} public packages.")
