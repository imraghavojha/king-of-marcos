"""Shuffle audition order independently on each pass. Only open the key after listening."""
import argparse
import json
import math
import random

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

from sheet import DEST, SOUND

RATE = 24000


def read(path):
    x, sr = sf.read(path, always_2d=True)
    g = math.gcd(RATE, sr)
    y = resample_poly(x.mean(axis=1), RATE//g, sr//g)
    w = min(len(y), int(.3*RATE))
    power = np.cumsum(np.r_[0, y*y])
    peak = np.sqrt(np.max(power[w:] - power[:-w])/w)
    return y * min(.86/max(1e-9, np.abs(y).max()), .10/max(1e-9, peak))


def reels(paths, out, current, first=0, end=None):
    catalog = {r['key']: r['current'] for r in json.loads((DEST / 'current.json').read_text())}
    groups = {}
    for folder in paths:
        for r in json.loads((folder / 'manifest.json').read_text())['takes']:
            key = r['row']['key']
            if 'seconds' in r and key in catalog:
                groups.setdefault(key, []).append(folder / r['file'])
    if end is not None and len(groups) < end:
        raise ValueError(f'only {len(groups)} complete or partial lines')
    groups = dict(list(groups.items())[first:end])
    assert groups
    out.mkdir(exist_ok=False)
    if current:
        for k in groups:
            groups[k].append(SOUND / 'now/voice' / catalog[k]['file'])
    mapping = {}
    samples = {f: read(f) for names in groups.values() for f in names}
    for i in (1, 2):
        order = list(groups)
        random.SystemRandom().shuffle(order)
        parts, answers, count = [], [], 0
        for key in order:
            random.SystemRandom().shuffle(groups[key])
            for f in groups[key]:
                answers.append(str(f.relative_to(SOUND)))
                parts.extend([samples[f], np.zeros(round(.36*RATE))])
            parts.append(np.zeros(round(.36*RATE)))
            if sum(map(len, parts)) >= RATE*32 or key == order[-1]:
                name = f'{i}-{count:02}'
                mapping[name] = answers
                sf.write(out / (name+'.wav'), np.concatenate(parts), RATE)
                parts, answers, count = [], [], count + 1
    (out / 'key.json').write_text(json.dumps(mapping, indent=2) + '\n')
    print(len(groups), 'lines in', len(mapping), 'reels')


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('out')
    p.add_argument('folders', nargs='+')
    p.add_argument('--current', action='store_true')
    p.add_argument('--first', type=int, default=0)
    p.add_argument('--end', type=int)
    args = p.parse_args()
    reels([DEST / f for f in args.folders], DEST / args.out, args.current, args.first, args.end)
