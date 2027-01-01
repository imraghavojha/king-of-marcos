"""Compare the same raised call at equal level, with and without extra edge.
Render distance in mix.mjs, never bake it or a fake breath into a candidate.
"""
import json
from random import SystemRandom
import sys

import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf

from sheet import DEST


def project(x, sr):
    # Preserve consonants and the actual effort in the dry voice. Saturate the
    # chest component on loud vowels and return a band of its upper harmonics.
    def band(x, low, high):
        return sosfilt(butter(2, [low, high], btype='bandpass', fs=sr, output='sos'), x)
    x = x / np.max(np.abs(x))
    chest = band(x, 140, 1100)
    grit = np.tanh(4 * chest) - 4 * chest
    return x + .38 * band(grit, 1150, 3600) + .5 * band(x, 1500, 4300)


def make(folder, names):
    tests = []
    parts = []
    for t in json.loads((DEST / folder / 'manifest.json').read_text())['takes']:
        if 'seconds' not in t:
            continue
        key = t['row']['key']
        if names.get(key) != t['take']:
            continue
        x, sr = sf.read(DEST / folder / t['file'])
        pair = []
        for mode, y in [('dry', x), ('edge', project(x, sr))]:
            y = np.tanh(1.6*y/np.max(np.abs(y)))
            w = int(.3 * sr)
            sums = np.cumsum(np.r_[0, y*y, np.zeros(w)])
            rms = np.sqrt(np.max(sums[w:] - sums[:-w]) / w)
            y *= 10 ** ((-17 if key.startswith('player:') else -15)/20) / rms
            y = np.where(abs(y) <= .65, y, np.sign(y)*(.65+.28*np.tanh((abs(y)-.65)/.28)))
            file = DEST / 'mix' / (mode + '-' + t['file'])
            file.parent.mkdir(exist_ok=True)
            sf.write(file, y, sr, subtype='PCM_24')
            order = '.order.' in key or '.work.' in key
            pair.append((dict(key=key, distance=12, file=str(file), order=order), y))
        SystemRandom().shuffle(pair)
        for info, y in pair:
            tests.append(info)
            parts.extend([y, np.zeros(round(sr*.36))])
        parts.append(np.zeros(round(sr*.5)))
    sf.write(DEST / (folder+'-pair.wav'), np.concatenate(parts), sr)
    (DEST / (folder+'-projection.json')).write_text(json.dumps(tests, indent=2))


if __name__ == '__main__':
    make(sys.argv[1], json.loads(sys.argv[2]))
