"""Download and verify frozen public inputs. This module never opens the answer file."""

from __future__ import annotations

import hashlib
import json
import shutil
import tarfile
import tempfile
from functools import cache
from pathlib import Path, PurePosixPath
from urllib.request import urlopen

META = Path(__file__).resolve().parents[1] / "data/v1"
URL = "https://github.com/FrontisAI/RSI-Rewardbench/releases/download/dataset-v1.0/"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def sha(path):
    with path.open("rb") as src:
        h = hashlib.sha256()
        for block in iter(lambda: src.read(1024 * 1024), b""):
            h.update(block)
        return h.hexdigest()


@cache
def load_catalog():
    spec = json.loads((META / "downloads.json").read_text(encoding="utf-8"))
    if sha(META / "index.jsonl") != spec["index_sha256"]:
        raise ValueError("Unexpected index version")
    rows = [
        json.loads(line) for line in (META / "index.jsonl").read_bytes().splitlines()
    ]
    if len(rows) != 576 or len({r["pair_id"] for r in rows}) != 576:
        raise ValueError("Bad pair index")
    return spec, rows


def selected(args, rows):
    if args.pair:
        requested = set(args.pair)
        rows = [r for r in rows if r["pair_id"] in requested]
        if len(rows) != len(requested):
            raise ValueError("Unknown pair ID")
    if args.mode:
        rows = [r for r in rows if r["mode"] == args.mode]
    if args.bench:
        rows = [r for r in rows if r["bench"] == args.bench]
    if not rows:
        raise ValueError("Empty selection")
    return rows[: args.limit]


def fetch(item, folder, offline=False):
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / item["name"]
    if target.is_symlink():
        raise ValueError("Cache symlink")
    if target.exists():
        if target.stat().st_size == item["bytes"] and sha(target) == item["sha256"]:
            return target
        raise ValueError(f"Bad cached file {target}. Move it aside before retrying.")
    if offline:
        raise ValueError(f"Missing {target}")
    print(f"Downloading {target.name} ({item['bytes']:,} bytes)", flush=True)
    with tempfile.NamedTemporaryFile(dir=folder, delete=False) as dst:
        tmp = Path(dst.name)
    try:
        with urlopen(URL + target.name, timeout=120) as source, tmp.open("wb") as dst:
            shutil.copyfileobj(source, dst, 1024 * 1024)
        if tmp.stat().st_size != item["bytes"] or sha(tmp) != item["sha256"]:
            raise ValueError("Archive checksum mismatch")
        tmp.replace(target)
    finally:
        tmp.unlink(missing_ok=True)
    return target


def check_member(m, ids):
    p = PurePosixPath(m.name)
    parts = p.parts
    if (
        not m.isreg()
        or m.issparse()
        or len(parts) < 4
        or parts[0] != "pairs"
        or parts[1] not in ids
        or parts[2] != "public"
        or ".." in parts
        or "\\" in m.name
        or ":" in m.name
        or str(p) != m.name
    ):
        raise ValueError("Unexpected archive member")
    return parts[1]


def unpack(path, shard, data):
    # Extract regular files to a new private staging directory. Ignore all modes/owners.
    pairs = data / "pairs"
    if pairs.is_symlink():
        raise ValueError("symlink pairs")
    pairs.mkdir(exist_ok=True)
    ids = set(shard["pairs"])
    count = total = 0
    with tempfile.TemporaryDirectory(dir=data) as staging:
        tmp = Path(staging)
        with tarfile.open(path, "r|gz", bufsize=1024**2) as tf:
            for m in tf:
                check_member(m, ids)
                total += m.size
                count += 1
                if total > shard["unpacked"] or count > shard["files"]:
                    raise ValueError("Archive exceeds manifest")
                dest = tmp / m.name
                dest.parent.mkdir(parents=True, exist_ok=True)
                with tf.extractfile(m) as src, dest.open("xb") as out:
                    shutil.copyfileobj(src, out, 1024**2)
        if total != shard["unpacked"] or count != shard["files"]:
            raise ValueError("Short archive")
        for pid in ids:
            dest = pairs / pid
            if dest.is_symlink():
                raise ValueError("symlink pair")
            if not dest.exists():
                (tmp / "pairs" / pid).rename(dest)


def package(data, row):
    from public_adapter import PublicPackage

    pid = row["pair_id"]
    root = data / "pairs" / pid / "public"
    m = root / "manifest.json"
    if any(v.is_symlink() for v in (data / "pairs", root.parent, root, m)):
        raise ValueError("symlink in public path")
    if (
        row["public_root"] != f"pairs/{pid}/public"
        or row["manifest"] != row["public_root"] + "/manifest.json"
    ):
        raise ValueError("unexpected index path")
    if not m.is_file():
        raise ValueError(f"Missing {pid}. Download the inputs first.")
    if sha(m) != load_catalog()[0]["manifest_sha256"][pid]:
        raise ValueError("Manifest checksum mismatch for " + pid)
    pkg = PublicPackage(root)
    sigs = {
        digest(json.dumps(sorted(pkg.hashes.items())).encode()),
        digest(json.dumps(pkg.man["files"], sort_keys=True).encode()),
        sha(m),
    }
    if row["input_sha256"] not in sigs:
        raise ValueError("Incorrect input signature for " + pid)
    if pkg.man.get("mode", row["mode"]) != row["mode"]:
        raise ValueError("Mode mismatch")
    return pkg


def verify(data, rows):
    n = 0
    for i, row in enumerate(rows, 1):
        pkg = package(data, row)
        pkg.initial(row["mode"])
        n += len(pkg.entries)
        del pkg
        if i % 50 == 0:
            print(f"Verified {i}/{len(rows)}", flush=True)
    print(f"Verified {len(rows)} pairs, {n:,} files plus manifests.")


def download(args, spec, rows):
    data = args.data
    data.mkdir(exist_ok=True, parents=True)
    cache = args.cache or data / "archives"
    for name in (
        "index.jsonl",
        "release.json",
        "changes.json",
        "SOURCES.md",
        "THIRD_PARTY_NOTICES.txt",
    ):
        p = data / name
        if p.is_symlink() or (p.exists() and sha(p) != sha(META / name)):
            raise ValueError(f"Incompatible existing {p}")
        if not p.exists():
            shutil.copyfile(META / name, p)
    ids = {r["pair_id"] for r in rows}
    for shard in spec["archives"]:
        if not ids.intersection(shard["pairs"]):
            continue
        if not all(
            (data / "pairs" / p / "public/manifest.json").is_file()
            for p in shard["pairs"]
        ):
            unpack(fetch(shard, cache, args.offline), shard, data)
    verify(data, rows)
