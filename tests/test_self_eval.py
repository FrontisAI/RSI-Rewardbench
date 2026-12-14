"""Offline regression tests for public self-evaluation. No model or answer file required."""

import json
import sys
import tarfile
import tempfile
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "eval"))
import dataset
import score
from public_adapter import PublicPackage, digest, parse_object


class SelfEvalTests(unittest.TestCase):
    def test_frozen_scope(self):
        spec, rows = dataset.load_catalog()
        ids = [r["pair_id"] for r in rows]
        self.assertCountEqual(
            ids, [pid for s in spec["archives"] for pid in s["pairs"]]
        )
        self.assertCountEqual(ids, spec["manifest_sha256"].keys())
        self.assertEqual(sum(s["files"] for s in spec["archives"]), 104014)
        terms = (dataset.META / "SOURCES.md").read_text()
        release = json.loads((dataset.META / "release.json").read_bytes())
        self.assertEqual(Counter(r["bench"] for r in rows), release["benches"])
        self.assertEqual(
            Counter(r["mode"] for r in rows), {"agent": 387, "reasoning": 189}
        )
        for source, count in release["benches"].items():
            self.assertIn(f"| [{source}](", terms)
        changes = {
            c["pair_id"]: c
            for c in json.loads((dataset.META / "changes.json").read_bytes())
        }
        official = json.loads((ROOT / "data/public-tasks-576.json").read_bytes())
        frozen = {
            t["pair_id"]: t["provenance"]["public_input_sha256"]
            for t in official["tasks"]
        }
        self.assertEqual(len(changes), 4)
        for r in rows:
            pid = r["pair_id"]
            self.assertNotIn("gold", r)
            if pid in changes:
                self.assertTrue(
                    all(p.startswith("data/") for p in changes[pid]["changed_files"])
                )
                self.assertEqual(changes[pid]["original"], frozen[pid])
                self.assertEqual(changes[pid]["public"], r["input_sha256"])
            else:
                self.assertEqual(r["input_sha256"], frozen[pid])

    def test_archive_escape(self):
        for path in [
            "../x",
            "/x",
            "pairs/p/public/../x",
            "pairs/p/private/a",
            "pairs/q/public/a",
            "pairs/p/public/a\\b",
        ]:
            with self.assertRaises(ValueError):
                dataset.check_member(tarfile.TarInfo(path), {"p"})
        member = tarfile.TarInfo("pairs/p/public/a")
        member.type = tarfile.SYMTYPE
        with self.assertRaises(ValueError):
            dataset.check_member(member, {"p"})

    def test_read_only(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)
            text = ("X" * 40000 + "\nsecond line\n").encode()
            (path / "TASK.md").write_bytes(text)
            (path / "private").write_text("hidden")
            manifest = dict(
                files=[dict(path="TASK.md", sha256=digest(text), bytes=len(text))]
            )
            (path / "manifest.json").write_text(json.dumps(manifest))
            pkg = PublicPackage(path)
            for n in (
                "../private",
                "private",
                "/etc/passwd",
                "./TASK.md",
                "TASK.md/../TASK.md",
            ):
                with self.assertRaises(ValueError):
                    pkg.tool("read_file", {"path": n})
            with self.assertRaises(ValueError):
                pkg.tool("shell", {})
            with self.assertRaises(ValueError):
                pkg.tool("read_file", {"path": "TASK.md", "extra": "x"})
            self.assertEqual(
                json.loads(pkg.tool("search", {"query": "hidden"}))["total"], 0
            )
            page = json.loads(pkg.tool("read_file", {"path": "TASK.md"}))
            self.assertEqual((page["next_line"], page["next_char_offset"]), (1, 32000))
            self.assertIn("2: second line", pkg.initial("reasoning")[1]["content"])
            (path / "TASK.md").unlink()
            (path / "TASK.md").symlink_to(path / "private")
            with self.assertRaises(ValueError):
                pkg.tool("read_file", {"path": "TASK.md"})
            with self.assertRaises(ValueError):
                PublicPackage(path)

    def test_answer_parser(self):
        self.assertEqual(parse_object('{"choice":"A"}')["choice"], "A")
        for s in [
            '{"choice":"B","choice":"A"}',
            '{"choice":"A"}{}',
            '{"choice":NaN}',
            "A",
            "reasoning only",
        ]:
            with self.assertRaises(ValueError):
                parse_object(s)

    def test_weighting(self):
        rows = [
            dict(pair_id=p, bench="x", mode="agent", category="test", input_sha256="h")
            for p in "abc"
        ]
        gold = dict(a="A", b="B", c="tie")
        preds = [
            dict(pair_id="a", choice="A"),
            dict(pair_id="a", repeat=2, status="failed"),
            dict(pair_id="b", choice="A"),
            dict(pair_id="b", repeat=2, choice="B"),
        ]
        result = score.evaluate(rows, gold, preds, 2)
        self.assertEqual(result["accuracy"], 0.5)
        self.assertEqual(result["accuracy_all_attempts"], 2 / 6)
        self.assertEqual(result["errors"], dict(missing=2, invalid=1))
        for bad in [
            preds[0],
            dict(pair_id="x", choice="tie"),
            dict(pair_id="c", orientation="BA", choice="B"),
            dict(pair_id="c", input_sha256="wrong"),
        ]:
            with self.assertRaises(ValueError):
                score.evaluate(rows, gold, preds + [bad], 2)

    def test_denominator(self):
        _, rows = dataset.load_catalog()
        gold = {r["pair_id"]: "tie" for r in rows}
        pred = dict(pair_id=rows[0]["pair_id"], choice="tie")
        self.assertEqual(score.evaluate(rows, gold, [pred])["accuracy"], 1 / 576)
