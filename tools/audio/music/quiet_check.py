"""Make file-only listening tests. Never touches built assets or the shared cache.

    tools/heavy.sh python tools/audio/music/quiet_check.py [cue ...]
"""
import argparse
import csv
import json
import random
import sys
from pathlib import Path

import numpy as np
from scipy import signal
import soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from music.quiet import ROOT, SCORE, SR, WORK, add, db, fade, load, loudness, rms, todb
from music.cues import CUES

NOW = ROOT.parent / 'now'
SFX = Path(WORK) / 'sfx'
TEST = ROOT / 'listening'
NAMES = ('bed', 'pulse', 'lead', 'power')

# Representative entrances, in seconds from the first attacked section.
# These are audition fader moves. Only spotting.ts decides in play.
GATES = {
    'stair': [(0, 0,-60,-60,-60), (5, 0,-60,-60,-2), (10, -4,0,-4,-7)],
    'handhold': [(0, 0,0,-2,-60), (5, -60,-4,-6,-3), (8, -60,-60,-60,0)],
    'away': [(0, 0,-60,-60,-2)],
    'awayEnd': [(0, -3,0,0,0), (7.55, -7,-2,-4,-60)],
    'keepPlace': [(0, -60,-60,-4,-60), (5, -5,-60,-6,-60)],
    'candle': [(0, -60,-60,-5,-60)],
    'list': [(0, 0,-60,-60,-3), (4.8, -3,-60,0,-7), (7.7, -3,-3,0,-8), (18, -3,-60,-60,-60)],
    'homeSide': [(0, -3,0,-60,-60), (11.4, 0,0,0,-8), (12.6, 0,0,0,0)],
    'understudy': [(0, -3,0,0,-60)],
    'spoon': [(0, 0,-60,-2,-60)],
    'trade': [(0, -2,0,0,-3)],
    'stand': [(0, 0,0,0,-3)],
}


def audition(cue, parts):
    if cue not in GATES:
        return sum(parts.values())
    y = np.zeros_like(next(iter(parts.values())))
    t = np.arange(len(y)) / SR
    for k, x in parts.items():
        marks, values = [], []
        for at, *levels in GATES[cue]:
            if at:
                marks.append(at)
                values.append(values[-1])
            marks.append(at + (.9 if at else 0))
            values.append(db(levels[NAMES.index(k)]))
        y += x * np.interp(t, marks, values)[:, None]
    return y


def whisper():
    # Model a whispered delivery for a masking test by replacing voiced
    # excitation with filtered breath. This proxy never enters a music file.
    voice = load(str(NOW / 'voice/line.raghav.nobody-move-nobody-breathe.ogg'), mono=True)
    breath = np.random.default_rng(34).normal(size=voice.shape)
    y = np.zeros_like(voice)
    edges = np.geomspace(190, 11200, 34)
    for a, b in zip(edges, edges[1:]):
        bp = signal.butter(3, (a, b), 'bandpass', fs=SR, output='sos')
        filt = lambda x: signal.sosfilt(bp, x)
        env = signal.sosfiltfilt(signal.butter(2, 46, fs=SR, output='sos'), abs(filt(voice)))
        carrier = filt(breath)
        y += env * carrier / rms(carrier) * min(1, a / 1000)
    return fade(y, .01, .04)


def world():
    rain = load(str(SFX / 'rain.open~0.wav'), mono=True, dur=6)
    y = rain * db(-36 - float(todb(rms(rain))))
    for i, t in enumerate((.18, .75, 1.37, 2.08, 2.76, 3.36, 4.18, 4.87, 5.53)):
        step = load(str(SFX / f'foot.wet~{i % 4}.wav'), mono=True)
        add(y, step, round(t * SR), db(-15 - float(todb(max(abs(step))))))
    voice = whisper()
    add(y, voice, round(1.81 * SR), db(-22 - loudness(voice)))
    return y[:, None]


def listen_file(path, x, gain=0):
    x = x * db(gain)
    sf.write(path, x / max(1., np.max(abs(x)) / .94), SR, subtype='PCM_24')


def read(cue, i):
    src = ROOT / 'music' / cue
    info = json.loads((src / f'{i}.json').read_text())
    parts = {k: 4 * load(str(src / f'{i}.{k}.wav')) for k in info['stems']}
    return info, parts


def inspect(cue, i, reference, field):
    info, parts = read(cue, i)
    key = f'{cue}.{i}'
    mix = sum(parts.values())
    n = round(info['len'] * SR)
    assert set(parts) == set(reference['layers'].split())
    assert abs(info['len'] - float(reference['seconds'])) < .006
    assert abs(info['len'] / info['bars'] - float(reference['bar'])) < .0006
    assert all(x.shape == (n + round(3.5 * SR), 2) and np.isfinite(x).all()
               and np.any(x) and not np.any(x[[0, -1]]) for x in parts.values())
    # Same scheduling as the client. No stretch or trim of the release.
    seam = np.zeros((8 * SR, 2))
    add(seam, mix, 4 * SR - n)
    add(seam, mix, 4 * SR)
    delta = np.max(abs(seam[4 * SR] - seam[4 * SR - 1]))
    assert delta < .03, (key, delta)
    pk = max(float(np.max(abs(x))) for x in [mix, *parts.values(),
             sum(x for k, x in parts.items() if k in ('bed', 'lead')),
             sum((x for k, x in parts.items() if k in ('pulse', 'power')), start=0.)])
    assert pk < 1, (key, pk)
    listen_file(TEST / f'{key}.seam.wav', fade(seam, .018, .02), -20 - info['lufs'])
    preview = ROOT / 'music' / cue / f'{i}.all.wav'
    sf.write(preview, mix, SR, subtype='PCM_16')
    link = TEST / f'{key}.all.wav'
    link.unlink(missing_ok=True)
    link.hardlink_to(preview)
    # Challenge the line against a busy passage, not an empty bar.
    scene = audition(cue, parts)
    span = SR // 4
    energy = np.mean(scene[:n // span * span].reshape(-1, span, 2) ** 2, axis=(1, 2))
    center = int(np.argmax(np.convolve(energy, np.ones(8), mode='valid')) + 4)
    offset = max(0, min(n - len(field), center * span - 3 * SR))
    if cue == 'spoon':
        offset = 0
    t = np.arange(len(field)) / SR
    duck = np.interp(t, [0, 1.72, 1.89, 4.03, 4.5], [0, 0, -2, -2, 0])
    band = scene[offset:offset + len(field)] * .75 * db(duck[:, None])
    listen_file(TEST / f'{key}.field.wav', fade(field + band, .04, .08))
    return dict(key=key, seamStep=round(float(delta), 6), fullOrFoldedPeak=round(float(todb(pk)), 3),
                fieldStart=offset / SR, loopFrames=n, layers=list(parts))


def blind(cues):
    answers = {}
    for cue in cues:
        info, parts = read(cue, 0)
        old = load(str(NOW / 'music' / f'{cue}.0.all.wav'))
        new = sum(parts.values())
        takes = [('now', old), ('desk', new)]
        random.SystemRandom().shuffle(takes)
        answers[cue] = [name for name, _ in takes]
        for letter, (_, x) in zip('ab', takes):
            x = x[:round(min(info['len'], 9) * SR)]
            listen_file(TEST / f'{cue}.0.{letter}.wav', x, -22 - loudness(x))
    (TEST / 'key.json').write_text(json.dumps(answers, indent=2) + '\n')


def check(cues):
    TEST.mkdir(exist_ok=True)
    with open(NOW / 'music.tsv') as f:
        refs = {(r['cue'], int(r['section'])): r for r in csv.DictReader(f, delimiter='\t')}
    field = world()
    for cue in cues:
        checks = [inspect(cue, i, refs[cue, i], field) for i in range(CUES[cue][1])]
        (TEST / f'{cue}.json').write_text(json.dumps(checks, indent=2) + '\n')
        print(cue, len(checks), 'passed', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cues', nargs='*')
    parser.add_argument('--blind', action='store_true')
    args = parser.parse_args()
    TEST.mkdir(exist_ok=True)
    cues = args.cues or list(SCORE)
    if args.blind:
        blind(cues)
    else:
        check(cues)
