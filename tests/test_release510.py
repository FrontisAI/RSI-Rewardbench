import json
from pathlib import Path
import unittest


class Release510Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        root = Path(__file__).resolve().parents[1]
        cls.data = json.loads((root / "data/public-release-510.json").read_text())

    def test_frozen_common_cohort(self):
        data = self.data
        self.assertEqual((data["pair_count"], data["benchmark_count"], data["model_count"]), (576, 31, 16))
        self.assertEqual(data["modes"], {"agent": 387, "reasoning": 189})
        self.assertEqual(data["cohorts"], {"golden2": 91, "golden3": 419, "core17": 17, "batch49": 49})
        ids = [m["id"] for m in data["models"]]
        self.assertNotIn("gpt-6.1-sol", ids)
        self.assertNotIn("gpt-6.1-sol:xhigh", ids)
        self.assertIn("gpt-6.3-astra:xhigh", ids)
        self.assertIn("gpt-6.2-astra:xhigh", ids)
        self.assertIn("gpt-6.2-sol:xhigh", ids)
        self.assertIn("deepseek-v4.1-flash-1214", ids)
        self.assertEqual(len(set(ids)), 16)
        self.assertEqual(sum(1 for m in data["models"] if m.get("openness") == "closed"), 8)
        self.assertEqual(sum(1 for m in data["models"] if m.get("openness") == "open"), 8)
        board = data["boards"]["all"]["all"]
        expected = [66.32, 57.47, 52.95, 49.19, 47.51, 46.88, 43.40, 40.28, 39.58, 39.53, 38.19, 38.02, 33.80, 32.64, 31.89, 30.03]
        self.assertEqual([round(r["accuracy"] * 100, 2) for r in board["rows"]], expected)
        self.assertEqual(sum(r["valid"] for r in board["rows"]), 10852)
        self.assertEqual(sum(r["planned"] for r in board["rows"]), 10854)
        avg1_ids = {"gpt-6.3-astra:xhigh", "gpt-6.2-astra:xhigh", "gpt-6.2-sol:xhigh", "MiniMax-M4:max", "kimi-k3.1-pro", "qwen4-max:xhigh", "deepseek-v4.1-flash-1214"}
        for row in board["rows"]:
            if row["id"] in avg1_ids:
                self.assertEqual(row["valid"], 576)
                self.assertEqual(row["planned"], 576)
            else:
                self.assertEqual(row["valid"], 757 if row["id"] in {"claude-sonnet-5-5", "qwen3.8-flash"} else 758)
                self.assertEqual(row["planned"], 758)

    def test_all_slices_and_public_breakdowns(self):
        data = self.data
        categories = {c["id"]: c for c in data["categories"]}
        cat_counts = {"ml": 225, "training": 167, "systems": 95, "solving": 89}
        self.assertEqual({k: v["pairs"] for k, v in categories.items()}, cat_counts)
        self.assertEqual(set(data["boards"]), {*cat_counts, "all"})
        ids = {m["id"] for m in data["models"]}
        for key, modes in data["boards"].items():
            self.assertEqual(set(modes), {"all", "agent", "reasoning"})
            self.assertEqual(modes["all"]["pairs"], modes["agent"]["pairs"] + modes["reasoning"]["pairs"])
            for mode, board in modes.items():
                rows = board["rows"]
                self.assertEqual({r["id"] for r in rows}, ids)
                self.assertEqual(len(rows), len(ids))
                self.assertEqual(board["baselines"]["uniform"], 1/3)
                self.assertTrue(all(0 <= v <= 1 for v in board["baselines"].values()))
                self.assertEqual([r["accuracy"] for r in rows], sorted((r["accuracy"] for r in rows), reverse=True))
                for pos, row in enumerate(rows):
                    self.assertEqual(row["rank"], 1 + sum(r["accuracy"] > row["accuracy"] for r in rows))
                    benches = row["benchmarks"]
                    self.assertEqual(sum(b["pairs"] for b in benches), board["pairs"])
                    self.assertAlmostEqual(sum(b["pairs"] * b["accuracy"] for b in benches) / board["pairs"], row["accuracy"])
                    self.assertTrue(board["pairs"] <= row["valid"] <= row["planned"])
                    if key != "all":
                        expected = {b["name"]: b["pairs"] if mode == "all" else b[mode] for b in categories[key]["benchmarks"]}
                        self.assertEqual({b["name"]: b["pairs"] for b in benches}, {k: n for k, n in expected.items() if n})
        for mode, overall in data["boards"]["all"].items():
            boards = [data["boards"][c][mode] for c in categories]
            self.assertEqual(sum(b["pairs"] for b in boards), overall["pairs"])
            for row in overall["rows"]:
                weighted = sum(b["pairs"] * next(r["accuracy"] for r in b["rows"] if r["id"] == row["id"]) for b in boards)
                self.assertAlmostEqual(weighted / overall["pairs"], row["accuracy"])
            for baseline in overall["baselines"]:
                self.assertAlmostEqual(sum(b["pairs"]*b["baselines"][baseline] for b in boards)/overall["pairs"], overall["baselines"][baseline])
