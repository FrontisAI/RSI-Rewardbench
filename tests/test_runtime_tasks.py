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
        cls.catalog = {t['pair_id']: t for t in json.loads((DATA / 'public-tasks-576.json').read_text())['tasks']}

    def test_official_judgment_times_match_task_traces_and_frontier(self):
        with (DATA / 'public-judgment-times-576.csv').open(newline='') as source:
            records = list(csv.DictReader(source))
        by_model = defaultdict(lambda: defaultdict(dict))
        for row in records:
            repeats = by_model[row['configuration_id']][row['pair_id']]
            repeat = int(row['repeat'])
            self.assertNotIn(repeat, repeats)
            self.assertGreater(float(row['successful_request_seconds']), 0)
            self.assertGreaterEqual(float(row['tool_seconds']), 0)
            repeats[repeat] = float(row['successful_request_seconds']) + float(row['tool_seconds'])
        release = json.loads((DATA / 'public-release-510.json').read_text())
        board = {r['id']: r for r in release['boards']['all']['all']['rows']}
        self.assertEqual(set(by_model), set(board))
        times = {}
        for model, pairs in by_model.items():
            expected_ids = set(self.catalog) - ({'PTB-P356'} if model == 'qwen3.8-flash' else set())
            self.assertEqual(set(pairs), expected_ids)
            self.assertEqual(sum(map(len, pairs.values())), board[model]['valid'])
            times[model] = mean(mean(repeats.values()) for repeats in pairs.values())
        self.assertEqual(set(by_model['claude-sonnet-5-5']['AAB15-P016']), {1, 3})
        for pair_id, task in self.tasks.items():
            for run in task['runs']:
                model = 'gpt-6.2-astra:xhigh' if run['model'] == 'gpt-6.2-astra' else run['model']
                if model in board:
                    self.assertAlmostEqual(by_model[model][pair_id][run['repeat']],
                                           run['active_judgment_seconds'], places=5)
        frontier = {m for m in board if not any(
            times[n] <= times[m] and board[n]['accuracy'] >= board[m]['accuracy']
            and (times[n] < times[m] or board[n]['accuracy'] > board[m]['accuracy'])
            for n in board)}
        self.assertEqual({m: round(times[m], 1) for m in frontier},
                         {'gpt-6.3-astra:xhigh': 233.6, 'gpt-6.2-astra:xhigh': 88.9, 'gpt-6.1-terra': 28.2})

    def test_hy4_pre_dispatch_wait_is_separate_from_active_time(self):
        with (DATA / 'public-judgment-times-576.csv').open(newline='') as source:
            pairs = defaultdict(list)
            for row in csv.DictReader(source):
                request = float(row['successful_request_seconds'])
                first_response = float(row['dispatch_to_first_recorded_response_seconds'])
                wait = float(row['pre_dispatch_wait_seconds'])
                self.assertGreaterEqual(wait, 0)
                self.assertTrue(0 <= first_response <= request)
                if row['configuration_id'] == 'hy4':
                    pairs[row['pair_id']].append((request, float(row['tool_seconds']), wait))
        self.assertEqual(len(pairs), 576)
        minutes = [mean(mean(run[i] for run in repeats) for repeats in pairs.values()) / 60
                   for i in range(3)]
        self.assertEqual([round(value, 2) for value in minutes], [10.72, 1.25, 20.42])
        self.assertAlmostEqual(sum(minutes[:2]), 11.97, places=2)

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
