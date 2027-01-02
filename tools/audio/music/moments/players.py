"""Single players for the big moments. Times in seconds from the cue's game signal.

Run with the audio venv (soundfile, numpy, scipy, pyloudnorm). The instrument
indices are read-only outputs of music/index.py. No writes to the game cache.
"""
import json
import math
import os
import re
from functools import lru_cache
from pathlib import Path

import numpy as np
import pyloudnorm
import soundfile as sf
from scipy import signal

ROOT = Path(os.environ.get('MOMENTS', '~/.t3/king-of-marcos-assets/sound/moments')).expanduser()
CACHE = Path(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')).expanduser()
INST = CACHE / 'inst'
RATE = 48000
METER = pyloudnorm.Meter(RATE)
Q = 60 / 72
KIT = 'VCSL/Membranophones/Struck Membranophones/Frame Drum/'
GUITAR = 'karoryfer.shinyguitar/Samples/acoustic/'
SEATS = dict(g=-.18, c=.14, s=.14, p=.14, k=.26, h=-.04, x=-.2, r=-.18)
# Attack and release in seconds. Keep a recording's own tail up to the release.
TOUCH = dict(g=(.0007, .085), c=(.032, .17), p=(.001, .099), s=(.002, .107),
             k=(.001, .47), h=(.0004, .095), x=(.0004, .054), r=(.001, .038))


def db(n):
    return 10 ** (n / 20)


@lru_cache(maxsize=3)
def index(name):
    return json.loads((CACHE / 'work/index' / (name + '.json')).read_text())


@lru_cache(maxsize=72)
def read(path):
    x, rate = sf.read(path, dtype='float32', always_2d=True)
    return x.mean(axis=1), rate


@lru_cache(maxsize=1)
def hall():
    # MAIR, front stereo pair, common time origin. Lose the direct path once,
    # keep the difference in time between the two microphones.
    stereo = []
    for name in ('M01_S03_FL', 'M02_S03_FR'):
        x, rate = read(ROOT / 'room' / (name + '.wav'))
        stereo.append(signal.resample_poly(x, RATE, rate))
    h = np.column_stack(stereo)
    direct = np.unravel_index(np.abs(h).argmax(), h.shape)[0]
    h = h[direct:direct + RATE*2].copy()
    h[:480] *= np.linspace(0, 1, 480)[:, None]**3
    h[-12000:] *= np.linspace(1, 0, 12000)[:, None]
    h = signal.sosfilt(signal.butter(2, (115, 7600), 'bandpass', fs=RATE, output='sos'), h, axis=0)
    return (h / np.sqrt((h**2).sum() / 2)).astype('float32')


def take(kind, pitch, strength, rr):
    if kind == 'h':
        size, stroke = {'o':('L','Hit'), 'd':('L','HitMuted'), 't':('S','HitMuted'), 'e':('S','Hit')}[pitch]
        layer = 2 + int(strength > .59)
        return KIT + f'HDrum{size}_{stroke}_v{layer}_rr{rr%2+1}_Sum.wav', 0.
    if kind == 'x':
        return GUITAR + f'perc_{pitch}_rr{rr%4+1}_1.wav', 0.
    table = index({'g':'reso', 'c':'celloSolo', 's':'celloSolo', 'p':'celloSolo', 'k':'piano'}[kind])
    layer = min(4, max(1, round(strength * 4)))
    if kind == 'k':
        table = [r for r in table if f"vl{1+int(strength>.73)}_" in r['p']]
    else:
        table = [r for r in table if r['v'] == layer]
    root = min(table, key=lambda r: abs(r['m'] - pitch))
    same = [r for r in table if round(r['m']) == round(root['m'])]
    row = same[rr % len(same)]
    path, measured = row['p'], row['m']
    if kind in ('p', 's'):
        base, name = path.split('sus/')
        note, dynamic, _ = name.split('_')
        if kind == 's':
            path = f'{base}staccato/{note}_{dynamic}_{rr%4+1}.wav'
            if not (INST / path).exists():
                path = path.replace(dynamic + '_', dynamic)
        else:
            path = f'{base}pizzcato/{note}_{rr%4+1}.wav'
        measured = round(measured)
    return path, pitch - measured


class Score:
    def __init__(self, name, bars, target, wet, *, beats=4):
        self.name, self.bars, self.target, self.wet, self.beats = name, bars, target, wet, beats
        self.seconds = bars * beats * Q
        self.n = round((self.seconds + 3.5) * RATE)
        self.parts, self.used, self.hits = {}, {}, {}
        self.rr = {}
        self.seed = sum((i+1)*ord(c) for i, c in enumerate(name))

    def play(self, part, kind, at, pitch, length, weight, glide=0., *, hit='', attack=None, release=None):
        """A single hand-timed gesture. weight is a relative linear level.
        Negative glide approaches from underneath, in semitones."""
        k = (kind, pitch)
        rr = self.rr[k] = self.rr.get(k, self.seed % 4) + 1
        path, transpose = take(kind, pitch, weight, rr)
        self.voice(part, kind, at, path, transpose, length, weight, glide, attack, release, hit)
        if kind == 'g' and length < 2.3:
            lift = re.sub(r'vl\d_rr\d', f'release_rr{rr%5+1}', path)
            if (INST / lift).exists():
                self.voice(part, 'r', at+length, lift, transpose, .095, weight*.056, 0., None, None, '')

    def voice(self, part, kind, at, path, transpose, length, weight, glide, attack, release, hit):
        raw, rate = read(INST / path)
        attack = TOUCH[kind][0] if attack is None else attack
        release = TOUCH[kind][1] if release is None else release
        # Retain a little finger/bow before the sounding onset.
        onset = np.argmax(np.abs(raw) > np.max(np.abs(raw)) * (.09 if hit else .031))
        start = max(0, onset-round(.004*rate))
        t = np.arange(round((length + release) * RATE)) / RATE
        pos = start + np.cumsum(rate/RATE * 2**((transpose + glide*np.maximum(0, 1-t/.105)**2)/12))
        x = np.interp(pos, np.arange(len(raw)), raw, right=0)
        x *= np.minimum(1, t/max(.0001, attack)) * np.cos(np.maximum(0, t-length) / release * (np.pi/2))**2
        if kind == 'c':
            x *= np.interp(t/length, [0, .25, .6, 1], [.72, 1, .89, .57])
        # 45 ms energy keeps the bite of a pick and a soft bow comparable.
        block = 2160
        rms = np.sqrt(np.max(np.mean(np.pad(x*x, (0, -len(x)%block)).reshape(-1,block), axis=1)))
        x *= weight / max(rms, .00002)
        seat = (SEATS[kind]+1)*math.pi/4
        a = round(at*RATE)
        if a < 0 or a+len(x) > self.n:
            raise ValueError((self.name, kind, at, length, self.seconds))
        if part not in self.parts:
            self.parts[part] = np.zeros((self.n, 2), 'float32')
        self.parts[part][a:a+len(x)] += x[:,None] * [math.cos(seat), math.sin(seat)]
        self.used[path] = self.used.get(path, 0)+1
        if hit:
            self.hits[hit] = dict(part=part, time=at, source=path)

    def line(self, part, kind, notes, **kwargs):
        for note in notes:
            self.play(part, kind, *note, **kwargs)

    def hand(self, start, beats, part='pulse', step=Q/4):
        """o open, d damped, t fingertip, e edge. Each stroke has its own time and pressure."""
        for offset, touch, weight in beats:
            self.play(part, 'h', start + offset*step, touch, .47 if touch=='o' else .19, weight)

    def finish(self):
        folder = ROOT / 'music' / self.name
        folder.mkdir(parents=True, exist_ok=True)
        for part, dry in self.parts.items():
            if part == "power" and self.name in ("backwash", "airPocket", "eightBelow"):
                dry *= db(-5)
            # Keep the near image. Let each player excite the same real room.
            mono = dry.mean(axis=1)
            room = signal.oaconvolve(mono[:,None], hall(), axes=0)[:self.n]
            blend = self.wet * (.66 if part=='pulse' else 1.)
            room *= blend * np.linalg.norm(dry) / max(1e-6, np.linalg.norm(room))
            dry += room
            dry[:] = signal.sosfilt(signal.butter(2, 37, 'highpass', fs=RATE, output='sos'), dry, axis=0)
            dry[-RATE:] *= np.linspace(1, 0, RATE)[:,None]
        mix = sum(self.parts.values())
        gain = min(db(self.target-METER.integrated_loudness(mix)), .84 / np.abs(mix).max())
        mix *= gain
        sf.write(folder / '0.all.wav', mix, RATE, 'PCM_24')
        levels = {}
        for part, y in self.parts.items():
            y *= gain
            levels[part] = float(METER.integrated_loudness(y))
            sf.write(folder / f'0.{part}.wav', y * .25, RATE, 'FLOAT')
        meta = dict(cue=self.name, i=0, bpm=72, beats=self.beats, bars=self.bars, len=self.seconds,
                    lufs=float(METER.integrated_loudness(mix)), stems=levels,
                    peak=float(20*np.log10(np.abs(signal.resample_poly(mix, 4, 1, axis=0)).max())),
                    hits=self.hits, sources=self.used)
        (folder/'0.json').write_text(json.dumps(meta, indent=2)+'\n')
        print(self.name, round(meta['lufs'], 1), round(meta['peak'], 1), list(self.parts), flush=True)
