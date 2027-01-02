"""Four coats on the rail. Render externally, never into the live audio bank."""
from functools import lru_cache
import json
import os
from pathlib import Path
import re

import numpy as np
import pyloudnorm as pyln
import scipy.signal as signal
import soundfile as sf

ROOT = Path(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')).expanduser()
OUT = Path(os.environ.get('KOM_RAIL', '~/.t3/king-of-marcos-assets/sound/theme')).expanduser()
SR = 48000
STEMS = ('bed', 'pulse', 'lead', 'power')
TEMPO = dict(theme=[72]*4, victory=[80]*4, defeat=[63]*4, finale=[76, 80, 84, 88, 88, 84, 72])
TARGET = dict(theme=-23, victory=-21, defeat=-25, finale=-19)
METER = pyln.Meter(SR)
CALL = [(0,62,1.5), (1.5,69,.5), (2,70,2), (4,69,.5), (4.5,65,2.5),
        (8,64,1.5), (9.5,57,.5), (10,62,4)]


def frames(t):
    return round(t*SR)


def filt(x, lo, hi):
    return signal.sosfilt(signal.butter(2, (lo, hi), 'bandpass', fs=SR, output='sos'), x, axis=0)


@lru_cache(128)
def mic(path):
    x, rate = sf.read(path, dtype='float32', always_2d=True, frames=44100*8)
    x = x.mean(axis=1)
    return signal.resample_poly(x, SR, rate) if rate != SR else x


@lru_cache
def hall():
    ir = np.column_stack([mic(OUT/'sources'/f'{ch}.wav') for ch in ('M01_S03_FL','M02_S03_FR')])
    # The direct mic is already in the mix. Keep only reflected sound.
    ir = filt(ir[frames(.041):frames(2.4)], 105, 7900)
    ir[:100] *= np.linspace(0, 1, 100)[:, None]
    return ir / np.sqrt(np.sum(ir**2, axis=0))


def room(x, amount):
    y = signal.oaconvolve(x.mean(axis=1)[:, None], hall(), axes=0)[:len(x)]
    return x + y * amount * np.sqrt(np.sum(x*x) / max(1e-9, np.sum(y*y)))


@lru_cache
def index(inst):
    table = json.loads((ROOT/'work/index'/f'{inst}.json').read_text())
    if inst == 'piano':
        for t in table:
            t['v'] = int(re.search(r'vl(\d)', t['p'])[1])
    return table


def choose(inst, pitch, strength, rr):
    library = dict(g='reso', c='celloSolo', p='piano', z='celloSolo', s='celloSolo')[inst]
    velocity = 1 + sum(strength >= x for x in {
        'reso': [.43,.86,.98], 'piano': [.78], 'celloSolo': [.4,.68,.91]}[library])
    pool = [t for t in index(library) if t['v'] == velocity]
    delta = min(abs(round(t['m'])-pitch) for t in pool)
    near = [t for t in pool if abs(round(t['m'])-pitch) == delta]
    t = near[rr % len(near)]
    path = ROOT/'inst'/t['p']
    if inst in 'zs':
        articulation = 'pizzcato' if inst == 'z' else 'staccato'
        name = path.stem.split('_')[:1 if inst == 'z' else 2]
        # Some staccatos use p1, others p_1. Do not assume four takes.
        folder = path.parents[1]/articulation
        prefix = '_'.join(name)
        takes = sorted(f for f in folder.glob(prefix+'*.wav')
                       if re.fullmatch(prefix+r'_?[1-4]',f.stem))
        path = takes[rr % len(takes)]
    return path, (round(t['m']) if inst in 'zs' else t['m'])


def sound(path, step, seconds):
    x = mic(path)
    rate = 2**(step/12)
    pos = np.arange(min(frames(seconds), int((len(x)-1)/rate))) * rate
    i = pos.astype(np.int32)
    return x[i] + (pos-i)*(x[i+1]-x[i])


class Take:
    """Onsets and lengths in quarters. Separate desks can share the same layer."""
    def __init__(self, cue, section):
        self.cue, self.i = cue, section
        self.bpm = TEMPO[cue][section]
        self.q = 60/self.bpm
        self.n = frames(32*self.q)
        self.rng = np.random.default_rng(1900 + 20*list(TEMPO).index(cue) + section)
        self.rr = {}
        self.parts = {k: np.zeros((self.n,2), np.float32) for k in STEMS}

    def add(self, stem, at, x, pan):
        start = max(0, frames(at))
        x = x[:self.n-start]
        self.parts[stem][start:start+len(x)] += x[:,None]*np.sqrt([1-pan,1+pan])

    def play(self, stem, inst, beat, pitch, length, v, pan=None, late=0):
        rng = self.rng
        at = .072 + beat*self.q + late + rng.normal(0, .009 if inst != 'c' else .017)
        rr = self.rr.get((inst,pitch), self.i)
        self.rr[inst,pitch] = rr+1
        v *= rng.uniform(.961, 1.039)
        dur = length*self.q * rng.uniform(.985,1.008)
        pan = dict(g=-.12, c=.18, p=.14, z=.08, s=.16, d=-.04)[inst] if pan is None else pan
        if inst == 'd':
            size, mode = ('L','Hit') if pitch == 0 else ('S' if pitch == 2 else 'L','HitMuted')
            name = f'HDrum{size}_{mode}_v{2+int(v>.7)}_rr{1+rr%2}_Sum.wav'
            path = ROOT/'inst/VCSL/Membranophones/Struck Membranophones/Frame Drum'/name
            raw = pitch
        else:
            path, raw = choose(inst, pitch, v, rr)
        tail = dict(g=.115, c=.26, p=.46, d=.38, s=.1, z=.18)[inst]
        step = pitch - raw + rng.normal(0,.014)
        if inst == 'd':
            step -= [4,1,0][pitch]
        x = sound(path, step, dur+tail)
        x = filt(x, 36 if inst in 'dpc' else 58, (1870+v*3000 if inst == 'g' else 3600+min(v,1)*6600))
        # Preserve the attack-to-decay relationship of a single real take.
        rms = np.mean(x[:frames(.45)]**2)**.5
        if inst == 'c':
            # A quiet bow may take a second to catch. Setting its gain from
            # the attack alone made the next swell up to 14 dB too loud.
            w = min(frames(.45), len(x))
            blocks = x[:len(x)//w*w].reshape(-1,w)
            rms = max(rms, .74*np.sqrt(np.max(np.mean(blocks**2,axis=1))))
        a = dict(g=.078,c=.077,p=.074,d=.059,s=.066,z=.087)[inst]
        x *= a*v/max(rms,.0001)
        t = np.arange(len(x))/SR
        if inst == 'c':
            x *= np.interp(t/dur, [0,.12,.52,.87,1], [.57,.83,1.13,.94,.64])
        x *= np.minimum(t/(.012 if inst == 'c' else .0007),1)
        x *= np.clip((len(x)/SR-t)/min(len(x)/SR*.39,tail),0,1)**1.5
        self.add(stem, at, x, pan)
        if inst == 'g':
            lift = path.with_name(path.name.split('_')[0]+f'_release_rr{1+rr%5}_1.wav')
            y = sound(lift, step, .4)
            y *= .009*v**.6 / max(.03,np.max(abs(y)))
            y[-250:] *= np.linspace(1,0,250)
            self.add(stem, at+dur-.018, y, pan)

    def line(self, stem, inst, notes, scale=1, shift=0, start=0, pan=None):
        for b,p,d,v,*delay in notes:
            self.play(stem, inst, start+b, p+shift, d, v*scale, pan, sum(delay))

    def call(self, inst='g', major=False, start=0, shift=0, scale=1, stem='lead'):
        notes = []
        for (b,p,d), v, late, space in zip(CALL,[.64,.44,.67,.43,.56,.6,.38,.59],
                [.008,-.02,.031,.043,.022,.058,-.018,.039],[.09,.04,.16,.055,.18,.1,.05,.14]):
            notes.append((b,p+int(major and p in (70,65)),d-space,v,late))
        self.line(stem, inst, notes, scale, shift, start)

    def finish(self):
        for key, val in self.parts.items():
            wet = dict(bed=.31,pulse=.24,lead=.33,power=.43)[key]
            x = room(val, wet)
            # Complete the gesture before the cut. No copied tails at the head
            # of a different section when the director shuffles the deck.
            n = frames(.28)
            x[-n:] *= np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
            x[[0,-1]] = 0
            self.parts[key] = x.astype('float32')
        return self.parts


def opening(t):
    t.call()
    t.line('bed','g',[(0,38,3.8,.48,-.062),(2.76,45,2.1,.29),(4.44,43,3.4,.42),
                      (6.55,50,2,.28),(7.94,45,2.8,.26),(10,38,4.3,.45,-.034),
                      (11.5,45,2.3,.26),(12,53,1.6,.27),(13.1,52,1.2,.18)])
    t.line('lead','g',[(15.55,57,.43,.29),(16,62,1.42,.55),(17.5,69,.42,.37),
                       (18,70,2.68,.62,.032),(20.96,72,.42,.36),(21.5,69,2.1,.54),
                       (24.07,65,.95,.39),(25.48,64,.42,.25),(26.02,62,3.75,.42)])
    t.line('bed','g',[(15.94,46,3.6,.4),(17,41,1.9,.27),(19,50,1.8,.26),
                      (20,41,3.75,.41),(22.46,48,1.7,.25),(24,43,1.92,.38),
                      (26,38,3.9,.37),(27.44,45,1.9,.27)])
    t.line('power','c',[(12.45,38,3.1,.24),(16,46,3.7,.42),(20.06,45,3.6,.38),
                        (24,43,1.87,.37),(25.96,38,4.1,.32)])
    t.line('pulse','d',[(15.54,1,.65,.13),(16,0,1.5,.23),(19.47,1,.7,.11),
                        (20,0,1.45,.17),(22.98,2,.6,.09),(25.96,0,1.5,.15)])
    t.line('bed','p',[(18.08,77,3.9,.18),(21.55,76,3.5,.17),(27.55,69,2.7,.15)])


def demo():
    t = Take('theme',0)
    opening(t)
    mix = sum(t.finish().values())
    gain = min(10**((-21-METER.integrated_loudness(mix))/20),.86/abs(mix).max())
    sf.write(OUT/'theme.wav',mix*gain,SR,subtype='PCM_24')


if __name__ == '__main__':
    demo()
