"""Additional players for the last statement of each original theme.

No mastered audio in this module. These are short, dry parts that can be
placed both under a passage in the suite and inside individual game stems.
"""
import functools
import json
from pathlib import Path

import numpy as np
import soundfile as sf

from lib.dsp import CACHE, SR, add, fade, pan

ROOT = Path(CACHE)
TAU = 2 * np.pi


@functools.lru_cache(None)
def index(name):
    return json.loads((ROOT / 'work' / 'index' / (name + '.json')).read_text())


@functools.lru_cache(96)
def source(path):
    x, rate = sf.read(ROOT / 'inst' / path, always_2d=True, dtype='float32')
    return x.mean(1), rate


_last_take = {}

def strike(bus, at, name, m, seconds, gain, seat=0., seed=0, swell=False):
    # No loops or synthetic vibrato. Leave each player's own pitch drift.
    pool = index(name)
    if name == 'choir':
        pool = [a for a in pool if a['s'].startswith('m') and a['dev'] < .32
                and a['d'] > seconds and a['vow'] in 'ao']
    if name in ('horn', 'vcS', 'reso'):
        pool = [a for a in pool if a['v'] == 2] or pool
    pool = [r for r in pool if r['p'] != _last_take.get(name)] or pool
    options = sorted(pool, key=lambda r: abs(r['m'] - m))
    near = [r for r in options if abs(r['m'] - m) <= abs(options[0]['m'] - m) + .55]
    take = near[seed % len(near)]
    _last_take[name] = take['p']
    rng = np.random.default_rng(seed + int(100 * m + at * 1000))
    at += rng.uniform(.005, .018)
    gain *= rng.uniform(.95, 1.05)
    mono, rate = source(take['p'])
    start = max(0, int((take['on'] - .004) * rate))
    end = min(len(mono), start + int(rate * (seconds + .25) * 2 ** ((m - take['m']) / 12)))
    clip = mono[start:end]
    step = rate / SR * 2 ** ((m - take['m']) / 12)
    y = np.interp(np.arange(0, len(clip) - 1, step), np.arange(len(clip)), clip)
    attack = .09 if swell else .003
    y = fade(y, attack, min(.24, len(y) / SR / 3))
    if swell:
        y *= np.interp(np.arange(len(y)) / len(y), [0, .65, 1], [.33, 1, .55])
    add(bus, pan(y, seat), at * SR, gain / max(.0001, np.max(np.abs(y))))


def low_skin(bus, at, m, size, length=.54):
    """A low head bending down into the note, and its amp in parallel."""
    t = np.arange(round(SR * length)) / SR
    f = 440 * 2 ** ((m - 69) / 12)
    phase = TAU * f * (t + .017 * (1 - np.exp(-t / .017)))
    conical = np.sin(phase) + .34 * np.sin(phase * 2.01) + .17 * np.sin(phase * 3.03)
    env = (1 - np.exp(-t / .002)) * np.exp(-3.5 * t / length)
    v = fade(np.tanh(conical * 1.7) * env, .001, .05)
    add(bus, v[:, None], at * SR, size)


def all_four(pulse, lead, power):
    """Eight bars in D, 120. In the last four the crowd sings the response."""
    for b, m in enumerate((34, 36, 38, 38, 38, 36, 31, 38)):
        t = 2 * b
        low_skin(power, t, m, .18 if b in (0, 4, 7) else .114, .85)
        if b < 7:
            low_skin(power, t + .75, m, .10, .32)
            low_skin(power, t + (1.375 if b % 2 else 1.5), m, .072, .32)
        # Three hands. They gather into a tighter, louder unison.
        for i, offset in enumerate((-.014, .003, .022)):
            hit, rate = source('VCSL/Idiophones/Struck Idiophones/Claps/Clap_rr%d.wav' % (1 + (b + i) % 6))
            q = np.interp(np.arange(0, len(hit) - 1, rate / SR), np.arange(len(hit)), hit)
            q = pan(q / np.max(np.abs(q)), (i - 1) * .70)
            for beat in ((.5,) if b == 7 else (.5, 1.5)):
                add(pulse, q, (t + beat + offset) * SR, .033 + b * .004)
    # A breath between each group. The same contour that opened on the guitar.
    for i, (beat, m, dur) in enumerate(((.5, 57, .42), (1, 62, .65), (1.75, 67, .24), (2, 65, 1.35),
                                       (4, 64, .42), (4.5, 62, .23), (4.75, 57, 1.15),
                                       (8, 62, .67), (8.75, 65, .24), (9, 67, 1.38),
                                       (10.5, 65, .45), (11, 64, .4), (11.5, 60, .42),
                                       (12, 57, .46), (12.5, 62, 2.32))):
        for k in range(3):
            strike(lead, 8 + beat * .5 + k * .011, 'choir', m - 12 + (k - 1) * .055,
                   dur * .5, .078, (k - 1) * .48, seed=i * 3 + k)
    strike(power, 14.25, 'organP', 26, 1.45, .135, swell=True)


def siege(pulse, lead, power):
    """Last four bars at 84. A second call crosses the choir, then goes quiet."""
    beat = 60 / 84
    for i, (at, m, dur) in enumerate(((0, 51, 1), (1, 50, 1.5), (2.5, 45, 1.5),
                                       (5, 45, 1), (6, 48, 2), (8, 51, 1), (9, 50, 1.5),
                                       (10.5, 45, 1.5), (12, 46, 2), (14, 45, 1))):
        strike(power, at * beat, 'organP', m - 12, dur * beat, .12, .05, seed=i, swell=True)
        if at in (0, 2.5, 6, 8, 10.5, 12):
            low_skin(pulse, at * beat, m - 12, .12, .8)
    for at, m, dur in ((1, 57, 3), (5, 60, 1), (6, 58, 2), (8, 57, 4), (12, 55, 2), (14, 57, 1)):
        strike(lead, at * beat, 'horn', m, dur * beat, .105, -.32, swell=True)


def porch(lead):
    """Lightly touch the octave node above the last town answer."""
    for i, (beat, m) in enumerate(((0, 74), (1.25, 69), (2.25, 76), (4.25, 74))):
        strike(lead, beat, 'reso', m, 1.9, .065 if i == 0 else .045, .18, seed=i)


def next_room(lead):
    """Town in 4 at 60. A low player learns the friends' answer from behind
    the wall. Let the second question hang when nobody comes back."""
    # Leave the first eight beats unaccompanied. A bow takes over the
    # decay of the pluck, then plays the friends' opening in slow time.
    for i, (t, m, length, size) in enumerate((
        (9.26, 38, 2.6, .047), (12.15, 45, 1.32, .049),
        (13.57, 50, 1.32, .059), (15.03, 55, .55, .040),
        (15.54, 53, 2.25, .055), (18.22, 48, 2.05, .063),
        (20.15, 50, 2.73, .052), (24.4, 45, 2.2, .043),
        (27.77, 38, 3.68, .056),
    )):
        strike(lead, t, 'celloSolo', m, length, size, -.30, seed=i, swell=True)
    # Carry D into the enemy's E-flat before the men step down.
    strike(lead, 30.5, 'organP', 38, 3.6, .055, .16, swell=True)


def advance(army):
    """The Siege, bars 3–12. Move from single steps to pairs, then
    silence. In bar nine the whole column takes the same long step."""
    beat = 60 / 84
    t = np.arange(len(army)) / (SR * beat)
    army *= np.interp(t, [0, 7, 13, 16, 25, 29.6, 30.25, 31.89, 32, 40, 48],
                      [.92, .8, .93, .78, .84, .92, .14, .08, 1, 1.05, 1])[:, None]
    # Cello answers the falling minor second, then pulls the upper note up.
    for i, (pos, m, beats) in enumerate((
        (9, 45, 2.1), (11.5, 50, 1.2), (13, 51, 1.2), (14.5, 50, 1.4),
        (16, 48, 2.8), (19, 53, 1), (20, 55, 2.8), (23, 51, 1),
        (24, 50, 1.4), (25.5, 57, 1.3), (27, 58, .85), (28, 57, 2.15),
    )):
        strike(army, pos * beat, 'vc', m, beats * beat, .076 + .006 * i,
               .28, seed=i, swell=True)
    # The bass changes feet against the high bows. Leave the last two
    # beats of bar eight for the real drum's decay.
    for bar, root in enumerate((38, 34, 29, 36, 38, 38, 38, 33, 38, 38), 2):
        offsets = ((0, 2.5), (0, 2), (0, 1.5, 2.5), (0, 1.5, 2.5, 3.5),
                   (0, .75, 1.5, 2.5, 3.25), (0, .75, 1.5), (0, 2.5),
                   (1, 2, 3.5), (0, 1, 2.5), (0, 2))[bar - 2]
        size = min(.16, .055 + (bar - 2) * .018)
        for i, offset in enumerate(offsets):
            at = (bar * 4 + offset) * beat
            weight = size if not i else size * .64
            strike(army, at, 'cbS', root, .45, weight, -.15, seed=bar + i)
            strike(army, at + .012, 'vcS', root + 12, .32, weight * .83, .35, seed=bar + i)
            if bar < 8 and not i:
                low_skin(army, at, root, weight * .8, .72)
    for i, (at, m) in enumerate(((32, 38), (34.5, 33), (40, 38), (44, 34), (46, 33))):
        strike(army, at * beat, 'tbn2', m, 1.05, .14, -.22, seed=i, swell=True)
