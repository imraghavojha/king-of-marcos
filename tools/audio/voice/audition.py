"""Shuffle the same side across models and takes. Keep the answer key off the reels."""
import argparse
import json
from pathlib import Path
import secrets

import numpy as np
from scipy.signal import resample_poly
import soundfile as sf

from perform import save

SR = 24000


def read(file):
    audio, sr = sf.read(file)
    return resample_poly(audio, SR, sr) if sr != SR else audio


def overlap(a, b):
    start = max(0, len(a) - round(.38 * SR))
    y = np.zeros(max(len(a), start + len(b)))
    y[:len(a)] += a
    y[start:start + len(b)] += b
    return y / max(1, np.max(np.abs(y)) / .9)


def reels(folders, output):
    sets = {}
    expected = None
    for folder in folders:
        rows = json.loads((folder / 'manifest.json').read_text())['takes']
        by_id = {(t['row']['key'], t['take']): t for t in rows if 'seconds' in t}
        if expected is None:
            expected = set(by_id)
        if not expected or set(by_id) != expected or len(by_id) != len(rows):
            raise ValueError(f'{folder}: different or incomplete sides')
        for (key, n), t in by_id.items():
            if key == '12b':
                continue
            files = [folder / t['file']]
            if key == '12a':
                key = '12'
                files.append(folder / by_id['12b', n]['file'])
            sets.setdefault(key, []).append(files)
    output.mkdir(parents=True, exist_ok=False)
    mapping = {}
    for key, candidates in sets.items():
        secrets.SystemRandom().shuffle(candidates)
        mapping[key] = [[str(p.resolve().relative_to(output.parent.resolve())) for p in pair]
                        for pair in candidates]
        parts = []
        for pair in candidates:
            clip = read(pair[0]) if len(pair) == 1 else overlap(*map(read, pair))
            parts.extend([clip, np.zeros(round(.45 * SR))])
        sf.write(output / f'{key}.wav', np.concatenate(parts), SR)
    save(output / 'answers.json', mapping)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('out', type=Path)
    p.add_argument('folders', type=Path, nargs='+')
    args = p.parse_args()
    reels(args.folders, args.out)
