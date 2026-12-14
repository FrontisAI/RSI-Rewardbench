"""Verify the unified 576-pair homepage case explorer export and privacy boundaries."""
import json
import unittest
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]


class Explorer576Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw = (ROOT / 'data/public-explorer-576.json').read_text()
        cls.data = json.loads(cls.raw)
        cls.tasks = {
            t['pair_id']: t
            for t in json.loads((ROOT / 'data/public-tasks-576.json').read_text())['tasks']
        }

    def assert_public_relative_path(self, value):
        path = PurePosixPath(value)
        self.assertFalse(path.is_absolute())
        self.assertNotIn('..', path.parts)
        self.assertNotIn('organizer', path.parts)
        self.assertNotIn('\\', value)

    def test_three_official_576_cases_and_top_five_models(self):
        expected_models = [
            'gpt-6.3-astra:xhigh',
            'gpt-6.2-astra:xhigh',
            'gpt-6.2-sol:xhigh',
            'gemini-4-argon',
            'claude-opus-5-5',
        ]
        expected_cases = {
            'AAB15-P016': ('AABench', 'agent'),
            'AREH-018-S': ('AutoResearchExam', 'agent'),
            'KBV3N-083': ('KernelBench', 'reasoning'),
        }
        self.assertEqual(self.data['release_pairs'], 576)
        self.assertEqual(self.data['models'], expected_models)
        self.assertEqual(len(self.data['cases']), 3)
        self.assertEqual(
            {c['pair_id']: (c['bench'], c['mode']) for c in self.data['cases']},
            expected_cases,
        )

        for case in self.data['cases']:
            pair_id = case['pair_id']
            self.assertIn(pair_id, self.tasks)
            self.assertEqual(self.tasks[pair_id]['bench'], case['bench'])
            self.assertEqual(self.tasks[pair_id]['mode'], case['mode'])
            self.assertEqual(set(case['candidates']), {'A', 'B'})
            self.assertRegex(case['provenance']['input_sha256'], r'^[0-9a-f]{64}$')
            self.assertEqual([t['model'] for t in case['traces']], expected_models)
            for trace in case['traces']:
                with self.subTest(pair=pair_id, model=trace['model']):
                    self.assertEqual(trace['status'], 'valid')
                    self.assertTrue(trace['scoring_included'])
                    self.assertEqual(trace['mode'], case['mode'])
                    self.assertIn(trace['answer'], {'A', 'B', 'tie'})
                    final = trace['final_response']
                    self.assertEqual(final['availability'], 'available')
                    self.assertEqual(final['choice'], trace['answer'])
                    self.assertGreater(len(final['reason']), 40)
                    self.assertRegex(final['source']['sha256'], r'^[0-9a-f]{64}$')
                    self.assert_public_relative_path(final['source']['file'])
                    answers = [e for e in trace['events'] if e['kind'] == 'answer']
                    self.assertEqual(len(answers), 1)
                    self.assertEqual(answers[0]['turn'], trace['accepted_turn'])
                    if case['mode'] == 'reasoning':
                        self.assertFalse(any(e['kind'] == 'tool' for e in trace['events']))
                    else:
                        self.assertGreater(trace['tool_call_count'], 0)

    def test_no_sensitive_paths_or_private_labels(self):
        self.assertNotRegex(self.raw, r'/mnt/|/Users/|/home/|/root/|\b(?:\d{1,3}\.){3}\d{1,3}\b')
        self.assertNotRegex(self.raw, r'(?i)Bearer\s+[A-Za-z0-9]|sk-[A-Za-z0-9]{16}|BEGIN .*PRIVATE KEY|api[_-]?key\s*[:=]')
        forbidden_keys = {'gold', 'correct', 'private_label', 'reasoning_content',
                          'thoughtSignature', 'api_key', 'authorization', 'response_body'}

        def walk(node):
            if isinstance(node, dict):
                self.assertFalse(forbidden_keys.intersection(node))
                for child in node.values():
                    walk(child)
            elif isinstance(node, list):
                for child in node:
                    walk(child)

        walk(self.data)


if __name__ == '__main__':
    unittest.main()
