"""Preflight all sample paths before taking a long rendering slot.

    python tools/audio/music/quiet_test.py
"""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from music import quiet


class QuietTest(unittest.TestCase):
    def test_sources(self):
        def read(path, *_):
            self.assertTrue(path.is_file(), path)
            return np.ones(90)

        def same(x, *_):
            return x

        with (patch.object(quiet, 'read_note', read), patch.object(quiet, 'fade', same),
              patch.object(quiet, 'weight', same), patch.object(quiet, 'shelf', same),
              patch.object(quiet.Desk, 'put', lambda *_: None)):
            for name in quiet.SCORE:
                for i in range(quiet.CUES[name][1]):
                    with self.subTest(cue=name, section=i):
                        desk = quiet.make_desk(name, i)
                        quiet.write(desk)
                        kinds = {'cello' if k in ('cut', 'pizz', 'bow') else k for k in desk.used}
                        self.assertIn(len(kinds), (1, 2))

    def test_headroom_when_mono_and_folded(self):
        # Cancellation in the full mix can hide an overload on the low tier.
        a = np.zeros((quiet.SR, 2), dtype=np.float32)
        a[0, 0], a[quiet.SR // 2, 1], a[-1] = .7, -.8, .91
        parts = dict(bed=a.copy(), lead=a.copy(), pulse=-a.copy(), power=-a.copy())
        self.assertGreater(quiet.protect(parts), 0)
        self.assertLess(np.max(abs(parts['bed'] + parts['lead'])), .8)
        self.assertLess(np.max(abs(parts['power'] + parts['pulse'])), .8)
        np.testing.assert_array_equal(sum(parts.values()), np.zeros_like(a))


if __name__ == '__main__':
    unittest.main()
