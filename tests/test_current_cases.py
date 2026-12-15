"""Verify the blog case export contains one attributed final answer per board model."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class CurrentCasesTests(unittest.TestCase):
    def test_blog_cases_cover_the_displayed_configurations(self):
        release = json.loads((ROOT / 'data/public-release-510.json').read_text())
        data = json.loads((ROOT / 'data/public-cases-576.json').read_text())
        model_ids = [r['id'] for r in release['boards']['all']['all']['rows']]
        self.assertEqual([r['id'] for r in data['models']], model_ids)
        expected_modes = {
            'KBV3N-083': 'reasoning',
            'AREH-018-S': 'agent',
            'FINCH-025-AG1': 'agent',
            'PTB-P350': 'agent',
        }
        self.assertEqual({c['pair_id']: c['mode'] for c in data['cases']}, expected_modes)
        self.assertEqual(len(data['cases']), len(expected_modes))
        for case in data['cases']:
            with self.subTest(pair=case['pair_id']):
                self.assertEqual([t['model'] for t in case['traces']], model_ids)
                for answer in case['traces']:
                    self.assertIn(answer['choice'], ['A', 'B', 'tie'])
                    self.assertTrue(answer['summary'] and answer['final_reason'])
                    self.assertLessEqual(0, answer['confidence'])
                    self.assertLessEqual(answer['confidence'], 1)
                    source = answer['source']
                    self.assertEqual((source['repeat'], source['orientation']), (1, 'AB'))
                    self.assertRegex(source['file'], r'^(?:turn-\d+-transport-\d+\.response|\d+-\d+)\.json$')
                    self.assertRegex(source['sha256'], r'^[0-9a-f]{64}$')
                    public_tools = {'list_files', 'read_file', 'search', 'inspect_data', 'read_array', 'read_table'}
                    steps = answer['steps']
                    turns = [step['turn'] for step in steps]
                    self.assertEqual(turns, sorted(set(turns)))
                    self.assertTrue(all(0 < turn < source['turn'] for turn in turns))
                    calls = [tool for step in steps for tool in step['tools']]
                    self.assertEqual(answer['tool_call_count'], sum(tool['count'] for tool in calls))
                    for tool in calls:
                        self.assertEqual(set(tool), {'name', 'count'})
                        self.assertIn(tool['name'], public_tools)
                        self.assertGreater(tool['count'], 0)
