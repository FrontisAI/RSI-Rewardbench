"""The individual comparisons use the candidate clocks and scored runs for that task."""
import csv
import json
import unittest
from collections import Counter, defaultdict
from pathlib import Path
from statistics import mean, median


DATA = Path(__file__).resolve().parents[1] / 'data'
MODELS = {'gemini-4-argon', 'gpt-6.2-astra', 'claude-opus-5-5', 'gpt-6.1-sol'}


class RuntimeTaskTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        rows = json.loads((DATA / 'public-runtime-tasks.json').read_text())['tasks']
        cls.tasks = {r['pair_id']: r for r in rows}
        assert len(cls.tasks) == len(rows)
        cls.catalog = {t['pair_id']: t for t in json.loads((DATA / 'public-tasks-527.json').read_text())['tasks']}

    def test_candidate_inputs_and_measured_stages(self):
        for pair_id, row in self.tasks.items():
            with self.subTest(pair_id=pair_id):
                task = self.catalog[pair_id]
                self.assertEqual((row['bench'], row['title']), (task['bench'], task['title']))
                self.assertTrue(row['stage'].strip())
                self.assertEqual(set(row['candidates']), {'A', 'B'})
                sides = list(row['candidates'].values())
                for side in sides:
                    self.assertGreater(side['seconds'], 0)
                    self.assertTrue(side['source_sha256'])
                    for digest in side['source_sha256']:
                        self.assertRegex(digest, r'^[0-9a-f]{64}$')
                if pair_id == 'MLS15-002':
                    raw = [s for side in sides for s in side['measurements_seconds']]
                    self.assertEqual(len(raw), 18)
                    expected = median(raw)
                else:
                    expected = mean(s['seconds'] for s in sides)
                self.assertAlmostEqual(row['experiment_seconds'], expected, places=5)

    def test_run_identity_and_aggregation(self):
        with (DATA / 'public-runtime-request-times.csv').open(newline='') as f:
            original = {(r['pair_id'], r['model'], int(r['repeat'])): r for r in csv.DictReader(f)}
        for pair_id, row in self.tasks.items():
            with self.subTest(pair_id=pair_id):
                by_model = defaultdict(list)
                seen = set()
                for run in row['runs']:
                    model, repeat = run['model'], run['repeat']
                    self.assertIn(model, MODELS)
                    self.assertNotIn((model, repeat), seen)
                    seen.add((model, repeat))
                    total = run['successful_request_seconds'] + run['tool_seconds']
                    self.assertGreaterEqual(run['tool_seconds'], 0)
                    self.assertGreater(run['successful_request_seconds'], 0)
                    self.assertAlmostEqual(run['active_judgment_seconds'], total, places=5)
                    archived = original.get((pair_id, model, repeat))
                    if archived:
                        self.assertEqual(total, float(archived['active_judgment_seconds']))
                    else:
                        self.assertRegex(run['selected_response_sha256'], r'^[0-9a-f]{64}$')
                    by_model[model].append(total)
                self.assertCountEqual([p['model'] for p in row['points']], by_model.keys())
                for point in row['points']:
                    times = by_model[point['model']]
                    self.assertEqual(point['judgments'], len(times))
                    self.assertEqual(point['active_judgment_seconds'], median(times))

    def test_additional_source_coverage_and_missing_configuration(self):
        counts = Counter(t['bench'] for t in self.tasks.values())
        for bench in ['MLGym', 'RSI-Exam', 'Terminal-Bench Science', 'AutoResearchExam', 'ALE EvoTrace', 'Finch', 'EoH']:
            self.assertIn(bench, counts)
        for bench in ['Finch', 'Terminal-Bench Science', 'ALE EvoTrace']:
            self.assertEqual(counts[bench], sum(t['bench'] == bench for t in self.catalog.values()))
        mle_official = {t['pair_id'] for t in self.catalog.values() if t['bench'] == 'MLE-Bench'}
        mle_timed = {t['pair_id'] for t in self.tasks.values() if t['bench'] == 'MLE-Bench'}
        self.assertEqual(mle_official - mle_timed, {'mle5-212'})
        self.assertEqual({key for key, task in self.tasks.items() if len(task['points']) < len(MODELS)},
                         {'ARE-108', 'ARL25-002'})
        for pair_id in ['ARE-108', 'ARL25-002']:
            self.assertEqual({p['model'] for p in self.tasks[pair_id]['points']}, MODELS - {'gpt-6.1-sol'})
        wmt = self.tasks['AP20-009']
        self.assertEqual(len(wmt['points']), 4)
        self.assertEqual(next(round(p['active_judgment_seconds']) for p in wmt['points']
                              if p['model'] == 'gpt-6.2-astra'), 176)
