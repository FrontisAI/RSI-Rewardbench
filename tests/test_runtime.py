"""Publication and matched-subset invariants for the timing figures."""
import csv
import json
from pathlib import Path
import re
import unittest
from collections import Counter

ROOT = Path(__file__).resolve().parents[1]


class RuntimeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((ROOT / 'data/public-runtime.json').read_text())
        legacy = json.loads((ROOT / 'data/public-benchmark.json').read_text())
        cls.legacy_pairs = {p['pair_id']: p for p in legacy['pairs']}
        release = json.loads((ROOT / 'data/public-release-510.json').read_text())
        cls.release_counts = Counter()
        for category in release['categories']:
            for bench in category['benchmarks']:
                cls.release_counts[bench['name']] += bench['pairs']

    def test_matched_coverage_and_selection(self):
        data = self.data
        models = {m['id'] for m in data['models']}
        self.assertEqual(len(models), 4)
        benches = {b['name']: b for b in data['benchmarks']}
        self.assertEqual(len(benches), 12)
        pairs = []
        cohort_pairs = Counter()
        legacy_counts = Counter(p['bench'] for p in self.legacy_pairs.values())
        for name, bench in benches.items():
            ids = bench['pair_ids']
            pairs.extend(ids)
            cohort = bench['cohort']
            cohort_pairs[cohort] += len(ids)
            self.assertEqual(bench['pairs'], len(ids))
            self.assertEqual(sum(bench['mode_counts'].values()), len(ids))
            self.assertEqual(bench['golden_counts']['golden2'], sum(q in self.legacy_pairs for q in ids))
            self.assertEqual(sum(bench['golden_counts'].values()), len(ids))
            self.assertGreaterEqual(bench['experiment_seconds'], data['selection']['min_benchmark_median_seconds'])
            self.assertTrue(bench['scope_label'])
            if cohort == 'golden2':
                self.assertEqual(bench['cohort_pairs'], legacy_counts[name])
                self.assertTrue(all(self.legacy_pairs[p]['bench'] == name for p in ids))
                for mode, count in bench['mode_counts'].items():
                    self.assertEqual(sum(self.legacy_pairs[p]['mode'] == mode for p in ids), count)
            else:
                self.assertEqual(bench['cohort_pairs'], self.release_counts[name])
        self.assertEqual(cohort_pairs, {'golden2': 31, 'release510': 13})
        self.assertEqual(len(set(pairs)), 44)
        self.assertEqual(data['selection']['timed_pairs'], 44)
        self.assertEqual(data['selection']['benchmark_count'], 12)
        self.assertEqual(len(data['points']), 48)
        for model in models:
            points = [p for p in data['points'] if p['model'] == model]
            self.assertEqual({p['bench'] for p in points}, set(benches))
            self.assertEqual(sum(p['judgments'] for p in points), 112)
            for point in points:
                bench = benches[point['bench']]
                # The 135-pair archive records three repeats. New timed pairs
                # from Golden3 have one run, the rest still have three.
                repeats = sum(3 if q in self.legacy_pairs else 1 for q in bench['pair_ids'])
                self.assertEqual(point['judgments'], repeats)
                self.assertGreater(point['judgment_seconds'], 0)

    def test_partial_clocks_and_csv_are_explicit(self):
        benches = {b['name']: b for b in self.data['benchmarks']}
        scopes = {name: b['scope'] for name, b in benches.items()}
        self.assertEqual(scopes['PostTrainBench'], 'training_only')
        self.assertEqual(scopes['MLAgentBench'], 'training_only')
        self.assertEqual(scopes['Parameter Golf'], 'training_only')
        self.assertEqual(scopes['MLSBench'], 'published_subtask')
        self.assertEqual(scopes['AgenticRL-Bench'], 'held_out_verification')
        points = {(p['model'], p['bench']): p for p in self.data['points']}
        with (ROOT / 'data/public-runtime.csv').open() as source:
            rows = list(csv.DictReader(source))
        self.assertEqual(len(rows), len(points))
        self.assertEqual({(r['model'], r['benchmark']) for r in rows}, set(points))
        for row in rows:
            point = points[row['model'], row['benchmark']]
            self.assertEqual(float(row['judgment_seconds']), point['judgment_seconds'])
            self.assertEqual(float(row['experiment_seconds']), benches[row['benchmark']]['experiment_seconds'])
            self.assertEqual(row['timing_scope'], scopes[row['benchmark']])
            self.assertEqual(int(row['judgments']), point['judgments'])
            self.assertEqual(row['cohort'], benches[row['benchmark']]['cohort'])
            self.assertEqual(int(row['cohort_bench_pairs']), benches[row['benchmark']]['cohort_pairs'])

    def test_wmt_example_is_separate_from_algoperf_median(self):
        s = self.data['spotlight']
        self.assertEqual((s['bench'], s['pair_id']), ('AlgoPerf', 'AP20-009'))
        parent = next(b for b in self.data['benchmarks'] if b['name'] == s['bench'])
        self.assertIn(s['pair_id'], parent['pair_ids'])
        self.assertEqual(parent['pairs'], 3)
        self.assertAlmostEqual(parent['experiment_seconds'], 7751.932, places=2)
        self.assertAlmostEqual(s['experiment_seconds'], 44420.462, places=2)
        judgments = {p['model']: p for p in s['points']}
        self.assertEqual(set(judgments), {m['id'] for m in self.data['models']})
        expected_minutes = {'gemini-4-argon': 29.4, 'gpt-6.1-terra': 204.4,
                            'claude-opus-5-5': 21.1, 'gpt-6.1-sol': 54.6}
        for model, minutes in expected_minutes.items():
            self.assertEqual(judgments[model]['judgments'], 1)
            self.assertAlmostEqual(judgments[model]['judgment_seconds'] / 60, minutes, delta=.05)

    def test_publication_boundary_and_chart_coverage(self):
        raw = (ROOT / 'data/public-runtime.json').read_text()
        for forbidden in ['/Users/', '/mnt/', 'original_path', '"correct"', 'gold_label', 'api_key']:
            self.assertNotIn(forbidden, raw)
        for model in self.data['models']:
            path = ROOT / 'docs/assets/runtime' / (model['asset'] + '.svg')
            svg = path.read_text()
            self.assertEqual(len(set(re.findall(r'id="bench-(\d+)"', svg))), 12)
            self.assertIn('Selected typical benchmarks', svg)
            self.assertNotIn('/Users/', svg)
            self.assertTrue(path.with_suffix('.png').is_file())


if __name__ == '__main__':
    unittest.main()
