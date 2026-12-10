"""Publication and matched-subset invariants for the timing figures."""
import csv
from hashlib import sha256
import json
from pathlib import Path
import re
from statistics import median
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
        self.assertEqual(len(models), 5)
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
        self.assertEqual(len(data['points']), 60)
        for model in models:
            points = [p for p in data['points'] if p['model'] == model]
            self.assertEqual({p['bench'] for p in points}, set(benches))
            astra = model == 'gpt-6.2-astra'
            self.assertEqual(sum(p['judgments'] for p in points), 39 if astra else 112)
            for point in points:
                bench = benches[point['bench']]
                # The 135-pair archive records three repeats. New timed pairs
                # from Golden3 have one run, the rest still have three.
                ids = point.get('pair_ids', bench['pair_ids'])
                self.assertEqual(len(ids), len(set(ids)))
                self.assertTrue(set(ids) <= set(bench['pair_ids']))
                if 'pair_ids' in point:
                    self.assertGreater(point['experiment_seconds'], 0)
                repeats = len(ids) if astra else sum(3 if q in self.legacy_pairs else 1 for q in ids)
                self.assertEqual(point['judgments'], repeats)
                self.assertGreater(point['judgment_seconds'], 0)

    def test_astra_uses_the_same_subset_on_both_axes(self):
        expected = {
            'AABench': (14, 938.7),
            'PostTrainBench': (2, 3402.9),
            'nanoGPT': (2, 570.3),
        }
        subset = {p['bench']: p for p in self.data['points']
                  if p['model'] == 'gpt-6.2-astra' and 'pair_ids' in p}
        self.assertEqual(set(subset), set(expected))
        for name, (pairs, seconds) in expected.items():
            self.assertEqual(len(subset[name]['pair_ids']), pairs)
            self.assertAlmostEqual(subset[name]['experiment_seconds'], seconds, delta=.1)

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
            self.assertEqual(float(row['successful_request_seconds']), point['successful_request_seconds'])
            self.assertEqual(float(row['active_judgment_seconds']), point['active_judgment_seconds'])
            bench = benches[row['benchmark']]
            self.assertEqual(float(row['experiment_seconds']), point.get('experiment_seconds', bench['experiment_seconds']))
            self.assertEqual(int(row['pairs']), len(point.get('pair_ids', bench['pair_ids'])))
            self.assertEqual(row['timing_scope'], scopes[row['benchmark']])
            self.assertEqual(int(row['judgments']), point['judgments'])
            self.assertEqual(row['cohort'], benches[row['benchmark']]['cohort'])
            self.assertEqual(int(row['cohort_bench_pairs']), benches[row['benchmark']]['cohort_pairs'])

    def test_astra_time_components_match_the_scored_runs(self):
        data = self.data
        source = ROOT / 'data' / data['provenance']['astra_pair_audit_file']
        self.assertEqual(sha256(source.read_bytes()).hexdigest(), data['provenance']['astra_pair_audit_sha256'])
        with source.open(newline='') as f:
            rows = list(csv.DictReader(f))
        by_id = {row['pair_id']: row for row in rows}
        self.assertEqual(len(rows), 39)
        self.assertEqual(len(by_id), len(rows))
        expected_counts = {'attempts': 105, 'successful_requests': 228, 'failed_requests': 91}
        for field, expected in expected_counts.items():
            self.assertEqual(sum(int(row[field]) for row in rows), expected)
        for row in rows:
            self.assertGreaterEqual(int(row['attempts']), 1)
            self.assertGreaterEqual(int(row['successful_requests']), 1)
            time_fields = ('successful_request_seconds', 'failed_request_seconds',
                           'local_gate_wait_seconds', 'other_job_seconds')
            parts = [float(row[field]) for field in time_fields]
            self.assertTrue(all(part >= 0 for part in parts))
            self.assertAlmostEqual(sum(parts), float(row['total_job_seconds']), places=5)
            self.assertEqual(int(row['failed_requests']) == 0, parts[1] == 0)
            for detail in ('timeout_tail_seconds', 'tool_seconds'):
                self.assertGreaterEqual(float(row[detail]), 0)
                self.assertLessEqual(float(row[detail]), float(row['other_job_seconds']))

        with (ROOT / 'data' / data['provenance']['request_times_file']).open(newline='') as f:
            runs = [r for r in csv.DictReader(f) if r['model'] == 'gpt-6.2-astra']
        self.assertEqual({r['pair_id'] for r in runs}, set(by_id))
        for run in runs:
            row = by_id[run['pair_id']]
            self.assertEqual(run['benchmark'], row['benchmark'])
            self.assertEqual(run['successful_requests'], row['successful_requests'])
            self.assertEqual(run['successful_request_seconds'], row['successful_request_seconds'])
            self.assertEqual(run['recorded_job_seconds'], row['total_job_seconds'])
            self.assertEqual(float(run['tool_seconds']), float(row['tool_seconds']))
        timeouts = [r for r in rows if float(r['timeout_tail_seconds']) > 0]
        self.assertEqual(len(timeouts), 25)
        self.assertTrue(all(float(r['timeout_tail_seconds']) > 89 * 60 for r in timeouts))
        self.assertEqual(sum(float(r['total_job_seconds']) > 1800 for r in rows), 25)
        self.assertEqual(sum(float(r['successful_request_seconds']) > 1800 for r in rows), 0)
        self.assertAlmostEqual(median(float(r['successful_request_seconds']) for r in rows), 91.801, places=3)
        self.assertAlmostEqual(max(float(r['successful_request_seconds']) for r in rows), 311.323, places=3)
        spotlight = data['spotlight']
        pair = by_id[spotlight['pair_id']]
        self.assertAlmostEqual(float(pair['successful_request_seconds']), 169.075, places=3)
        self.assertAlmostEqual(float(pair['tool_seconds']), 7.137, places=3)

    def test_per_run_clocks_reproduce_all_benchmarks_and_spotlights(self):
        data = self.data
        source = ROOT / 'data' / data['provenance']['request_times_file']
        self.assertEqual(sha256(source.read_bytes()).hexdigest(), data['provenance']['request_times_sha256'])
        with source.open(newline='') as f:
            runs = list(csv.DictReader(f))
        self.assertEqual(len(runs), 487)
        keys = {(r['model'], r['pair_id'], int(r['repeat'])) for r in runs}
        self.assertEqual(len(keys), len(runs))
        request_counts = Counter()
        tool_counts = Counter()
        benchmarks = {b['name']: b for b in data['benchmarks']}
        for run in runs:
            self.assertGreater(int(run['successful_requests']), 0)
            self.assertGreater(float(run['successful_request_seconds']), 0)
            self.assertLessEqual(float(run['successful_request_seconds']), float(run['recorded_job_seconds']) + .001)
            request_counts[run['model']] += int(run['successful_requests'])
            tool_calls = int(run['retained_tool_calls'])
            tool_seconds = float(run['tool_seconds'])
            self.assertGreaterEqual(tool_calls, 0)
            self.assertGreaterEqual(tool_seconds, 0)
            if not tool_calls:
                self.assertEqual(tool_seconds, 0)
            self.assertAlmostEqual(float(run['active_judgment_seconds']),
                                   float(run['successful_request_seconds']) + tool_seconds)
            tool_counts[run['model']] += tool_calls
        self.assertEqual(request_counts['gpt-6.2-astra'], 228)
        self.assertEqual(sum(request_counts.values()), 2971)
        self.assertEqual(tool_counts, {
            'claude-opus-5-5': 1126, 'gemini-4-argon': 2064, 'gpt-6.1-sol': 3742,
            'gpt-6.1-terra': 1911, 'gpt-6.2-astra': 794,
        })

        for point in data['points']:
            board = [r for r in runs if r['benchmark'] == point['bench'] and r['model'] == point['model']]
            pair_ids = point.get('pair_ids', benchmarks[point['bench']]['pair_ids'])
            expected_runs = {(q, rep) for q in pair_ids for rep in
                             (range(1, 4) if q in self.legacy_pairs and point['model'] != 'gpt-6.2-astra' else (1,))}
            self.assertEqual({(r['pair_id'], int(r['repeat'])) for r in board}, expected_runs)
            self.assertEqual(len(board), point['judgments'])
            self.assertAlmostEqual(point['successful_request_seconds'],
                                   median(float(r['successful_request_seconds']) for r in board), places=5)
            self.assertAlmostEqual(point['active_judgment_seconds'],
                                   median(float(r['active_judgment_seconds']) for r in board), places=5)
            self.assertAlmostEqual(point['judgment_seconds'],
                                   median(float(r['recorded_job_seconds']) for r in board), delta=.00001)
        example = data['spotlight']
        for point in example['points']:
            (run,) = [r for r in runs if r['pair_id'] == example['pair_id'] and r['model'] == point['model']]
            self.assertAlmostEqual(point['successful_request_seconds'], float(run['successful_request_seconds']))
            self.assertAlmostEqual(point['judgment_seconds'], float(run['recorded_job_seconds']), delta=.00001)
            self.assertAlmostEqual(point['active_judgment_seconds'], float(run['active_judgment_seconds']))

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
                            'claude-opus-5-5': 21.1, 'gpt-6.1-sol': 54.6,
                            'gpt-6.2-astra': 130.34}
        expected_active = {'gemini-4-argon': 1228.56, 'gpt-6.1-terra': 29.87,
                           'claude-opus-5-5': 860.20, 'gpt-6.1-sol': 182.79,
                           'gpt-6.2-astra': 176.21}
        for model, seconds in expected_active.items():
            self.assertAlmostEqual(judgments[model]['active_judgment_seconds'], seconds, delta=.01)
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
