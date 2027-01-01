"""Offline tests run with the casting environment. No speech models required."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import numpy as np
import soundfile as sf

from audition import overlap, reels, SR
from casting import audition, references
from perform import finish, jobs, read_sheet, save
from recognize import compare


class PerformanceTest(unittest.TestCase):
    def test_sheet(self):
        with TemporaryDirectory() as root:
            sheet = Path(root) / 'sheet.json'
            row = dict(audition()[0], key='player:raghav.behind.0', mission='01')
            save(sheet, [row])
            self.assertEqual(read_sheet(sheet), [row])
            for invalid in ([row, row], [dict(row, distance=True)], [dict(row, pace='fast')],
                            [None], [dict(row, alternatives=['quick'])]):
                save(sheet, invalid)
                with self.assertRaises(ValueError):
                    read_sheet(sheet)

    def test_take_ids(self):
        rows = audition()
        batch = list(jobs(rows, 'vox', {}, 3, ''))
        self.assertEqual(len({t['file'] for t in batch}), 39)
        self.assertEqual(batch, list(jobs(rows, 'vox', {}, 3, '')))
        self.assertNotEqual(batch[0]['file'], next(jobs(rows, 'vox', {}, 3, 'retry'))['file'])
        self.assertEqual(len(list(references(['raghav']))), 5)
        self.assertIn('deferred', next(jobs([dict(rows[0], text='')], 'vox', {}, 3, '')))
        self.assertIn('deferred', next(jobs(rows, 'vox', {'aadin': {}}, 1, '')))

    def test_directed_alternatives(self):
        row = dict(audition()[0], alternatives=[dict(direction='Still laughing.', pace='quick')])
        first, second = list(jobs([row], 'vox', {}, 2, ''))
        self.assertIn('Still laughing.', second['prompt'])
        self.assertNotIn('Still laughing.', first['prompt'])
        self.assertEqual(first['row'], second['row'])

    def test_compare(self):
        t = dict(row=dict(text="Let’s go"))
        compare(t, "Let's go", str.lower)
        self.assertFalse(t['review_words'])
        compare(t, "Let go", str.lower)
        self.assertTrue(t['review_words'])

    def test_trim_and_overlap(self):
        tone = np.sin(np.arange(SR) * 2 * np.pi * 220 / SR)
        x, m = finish(np.pad(tone, SR), SR)
        self.assertAlmostEqual(m['seconds'], 1.175, places=3)
        self.assertLessEqual(np.max(np.abs(x)), .89)
        self.assertEqual(len(overlap(x, x)), 2 * len(x) - round(SR * .38))
        with self.assertRaises(ValueError):
            finish(np.zeros(SR), SR)

    def test_blind_reels(self):
        with TemporaryDirectory() as root:
            root = Path(root)
            for folder in ('a', 'b'):
                directory = root / folder
                directory.mkdir()
                takes = list(jobs(audition()[-2:], 'vox', {}, 1, ''))
                for t in takes:
                    sf.write(directory / t['file'], np.zeros(SR), SR)
                    t['seconds'] = 1
                save(directory / 'manifest.json', dict(takes=takes))
            reels([root / 'a', root / 'b'], root / 'blind')
            mapping = json.loads((root / 'blind' / 'answers.json').read_text())
            self.assertEqual({Path(p[0]).parent.name for p in mapping['12']}, {'a', 'b'})
            self.assertEqual(sf.info(root / 'blind' / '12.wav').frames, round(SR * 4.14))


if __name__ == '__main__':
    unittest.main()
