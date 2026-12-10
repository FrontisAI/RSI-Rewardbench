"""Public task catalog for the 527-pair leaderboard."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path, PurePosixPath
import re
import unittest


DATA = Path(__file__).resolve().parents[1] / "data"


class OfficialCatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw = (DATA / "public-tasks-527.json").read_text()
        cls.catalog = json.loads(cls.raw)
        cls.tasks = cls.catalog["tasks"]

    def test_exact_official_rows(self):
        # Fingerprint of (pair_id, bench, mode) from the frozen public index.jsonl.
        # Its ID set also matches the deduplicated official trajectory index.
        rows = sorted("\t".join((t["pair_id"], t["bench"], t["mode"])) for t in self.tasks)
        digest = sha256(("\n".join(rows) + "\n").encode()).hexdigest()
        self.assertEqual(digest, "cfd702f4ed7963cb77ab8f815d439d92d32236165dbe65ac379508c4d56046a0")
        self.assertEqual(self.catalog["task_count"], 527)
        self.assertEqual(len({t["pair_id"] for t in self.tasks}), len(self.tasks))
        counts = Counter()
        for category in json.loads((DATA / "public-release-510.json").read_text())["categories"]:
            for bench in category["benchmarks"]:
                counts[bench["name"]] += bench["pairs"]
        self.assertEqual(Counter(t["bench"] for t in self.tasks), counts)

    def test_provenance_and_public_fields(self):
        fields = {"pair_id", "title", "bench", "mode", "background", "task", "decision_rule",
                  "candidates", "conditions", "input_files", "input_file_count", "input_files_shown",
                  "input_cue_flag", "provenance", "disclosure"}
        for task in self.tasks:
            with self.subTest(pair=task["pair_id"]):
                self.assertTrue(set(task) <= fields)
                self.assertTrue(task["title"].strip())
                self.assertNotEqual(task["title"], task["pair_id"])
                self.assertTrue(task.get("task", "").strip(), "Missing task description")
                refs = task["provenance"]["source_files"]
                self.assertTrue(refs)
                for ref in refs:
                    p = PurePosixPath(ref["path"])
                    self.assertFalse(p.is_absolute())
                    self.assertNotIn("..", p.parts)
                    self.assertNotIn("organizer", p.parts)
                    self.assertRegex(ref["sha256"], r"^[0-9a-f]{64}$")
        self.assertIsNone(re.search(r"/mnt/|/Users/|/root/|ssh |BEGIN .*PRIVATE KEY", self.raw))

    def test_english_catalog_has_no_untranslated_display_text(self):
        self.assertEqual(self.catalog["language"], "en")
        # Check the strings used in the list and detail dialog. Keep the original
        # spelling of file paths, source identifiers and mathematical notation.
        untranslated = re.compile(
            r"[\u3001\u3002\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff"
            r"\uac00-\ud7a3\uf900-\ufaff\U00020000-\U0002fa1f"
            r"\U00030000-\U0003347f\uff01\uff0c\uff1a\uff1b\uff1f]"
        )
        for task in self.tasks:
            prose = {key: task[key] for key in
                     ("title", "bench", "mode", "background", "task", "question", "decision_rule")
                     if key in task}
            prose.update({f"candidate {side}": body for side, body in task.get("candidates", {}).items()})
            prose.update({f"condition {i}": item for i, item in enumerate(task.get("conditions", []))})
            prose.update({f"file role {i}": item["role"] for i, item in enumerate(task.get("input_files", []))
                          if item.get("role")})
            for field, body in prose.items():
                with self.subTest(pair=task["pair_id"], field=field):
                    self.assertNotRegex(body, untranslated)
