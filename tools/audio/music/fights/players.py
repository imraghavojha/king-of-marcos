"""Close mics and a shared ORTF pair. All timing except sample offsets is in quarters."""
from functools import lru_cache
from pathlib import Path
import os
import re
import numpy as np
from lib.dsp import SR, add, conv, db, fade, hp, load, pan, peak, st
from music.arr import I, kit, midi, table

ROOT = Path.home() / '.t3/king-of-marcos-assets/sound/fights'
STEMS = ('bed', 'pulse', 'lead', 'power')
BEAT = 60 / 72
BAR = BEAT * 4
TAIL = 3
CELLO = Path(I) / 'karoryfer-bigcat.cello/Samples'


@lru_cache(None)
def room():
    # St Paul's, S03. Remove the direct path and keep the first reflections.
    raw = np.stack([load(p, mono=True) for p in sorted((ROOT / 'room').glob('M0*_S03_*.wav'))], 1)
    direct = np.argmax(abs(raw).max(1))
    raw[:direct+240] = 0
    raw = hp(raw, 125)
    return (raw / np.sqrt((raw ** 2).sum(0))).astype('float32')


@lru_cache(100)
def source(path):
    x = st(load(path, dur=5))
    start = np.argmax(abs(x).max(1) > abs(x).max() * .026)
    return x[max(0, start-360):]


@lru_cache(None)
def takes(inst):
    if inst in ('short', 'pluck'):
        directory = CELLO / ('staccato' if inst == 'short' else 'pizzcato')
        result = []
        for p in sorted(directory.glob('*.wav')):
            m = re.match(r'([A-G][b#]?\d)_(?:(p|mp|mf|f)_)?\d', p.name)
            if m:
                result.append((str(p), midi(m[1]) + 12, ('p','mp','mf','f').index(m[2])/3 if m[2] else .5))
        return result
    samples, order = table(inst)
    return [(str(Path(I) / s['p']), s['m'], order.index(s['v']) / max(1,len(order)-1)) for s in samples]


def stretch(x, length, semitones, scoop=0):
    # Follow a fretting finger into the note. Never repeat a slice of a bow.
    step = 2 ** (semitones / 12)
    t = np.arange(min(length, int((len(x)-2)/step))) * step
    if scoop:
        t += SR * .085 * (2 ** (scoop/12)-1) * (1-np.exp(-t/(SR*.085)))
    i = t.astype(int)
    k = i < len(x)-1
    t, i = t[k], i[k]
    return x[i] + (x[i+1]-x[i]) * (t-i)[:, None]


def trim_gain(x):
    n = min(2400, len(x))
    blocks = x[:len(x)//n*n].reshape(-1,n*2)
    return 1 / max(1e-6, np.sqrt((blocks**2).mean(1).max()), abs(x).max() * .175)


# Transposition, peak dB at the desk, position, ring time. Small drums off-centre.
SKINS = {
    'K': ('kick', 0, -9, 0, .38), 'D': ('tom2', 3, -11, -.09, .53),
    'O': ('frame', -3, -13, .19, .65), 'M': ('frameM', -1, -17, .18, .23),
    'T': ('tom', 4, -15, -.25, .43), 'S': ('snare', 1, -16, -.22, .52),
    'R': ('snareT', 0, -15, -.21, .38), 'W': ('rim', -9, -23, .26, .2),
    'H': ('frameS', -3, -16, .26, .4), 'G': ('gran', 0, -10, 0, 1.5),
    'C': ('clap', -5, -20, .3, .3), 'B': ('brake', -14, -25, -.28, .7),
    'A': ('tamb', -1, -29, .36, .22),
}


@lru_cache(None)
def roll(i):
    # Two drags, one long press roll and two bass attacks. Use only the
    # unaccompanied percussion breaks in the field recording.
    start, length, beats = ((74.49,.83,1.19),(75.39,1.13,1.9),(78.09,.87,1.46),
                            (138.13,.45,.65),(138.69,.45,.65))[i]
    take = load(ROOT.parent/'found/originals/gifts.ogg',start=start,dur=length)
    x = stretch(st(take),int(SR*beats*BEAT),12*np.log2(length/(beats*BEAT)))
    return fade(x,.003,.122)


class Desk:
    def __init__(self, cue, section, bars):
        self.cue, self.section, self.bars = cue, section, bars
        self.rng = np.random.default_rng(101 * sum(map(ord,cue)) + section)
        self.last = {}
        self.players = {s: set() for s in STEMS}
        self.n = round(SR * (BAR*bars + TAIL))
        self.channels = {s: np.zeros((self.n,2),'float32') for s in STEMS}

    def hit(self, bus, beat, skin, vel, lag=0):
        name, tune, gain, side, ring = SKINS[skin]
        self.players[bus].add(name)
        pool = kit(name)
        i = min((j for j in range(len(pool)) if j != self.last.get(name) or len(pool)==1),
                key=lambda j: abs(j-vel*(len(pool)-1))+self.rng.uniform(0,1.5))
        self.last[name] = i
        x = stretch(pool[i], int(ring*SR), tune + self.rng.normal(0,.21))
        x = fade(x, .0007, min(.12, len(x)/SR*.33))
        t = max(.002, beat*BEAT + lag + self.rng.normal(.003,.005))
        add(self.channels[bus], pan(x,side), t*SR, db(gain+3)*vel**1.35)

    def field(self, beat, which, gain):
        if os.environ.get('FIGHTS_OMIT_FIELD')=='1':
            return
        self.players['power'].add('field')
        x = roll(which)
        add(self.channels['power'],pan(x,-.25),max(0,beat*BEAT-.044)*SR,trim_gain(x)*db(gain))

    def play(self, bus, inst, beat, note, duration, strength=.72, side=0, scoop=0, gain=0):
        if beat >= 4*self.bars:
            return
        # Prefer a different finger, string or dynamic on a repeated pitch.
        pitch = midi(note) if isinstance(note,str) else note
        self.players[bus].add(inst)
        candidates = takes(inst)
        v = np.clip((strength-.35)*1.5,0,1)
        rank = lambda s: (abs(s[1]-pitch) + abs(s[2]-v)*2 + (s[0]==self.last.get(inst))*.86)
        best = min(map(rank,candidates))
        choices = [s for s in candidates if rank(s)<best+.37]
        path, base, _ = choices[self.rng.integers(len(choices))]
        self.last[inst] = path
        sec = duration * BEAT
        guitar = inst in ('reso','elec')
        pluck = guitar or inst in ('piano','short','pluck','cbP')
        tail = min(.24,sec*.33) if pluck else .18
        x = stretch(source(path), int((sec+tail)*SR), pitch-base+self.rng.normal(0,.027), scoop)
        n = len(x)
        if not pluck:
            # Hold back the first inch of bow or breath and release the pressure.
            x *= np.interp(np.arange(n)/n, [0,.16,self.rng.uniform(.4,.75),1],[.53,.88,1,.48])[:,None]
        x = fade(x, .001 if pluck else min(.064,sec*.16), min(tail,.41*n/SR))
        level = trim_gain(x)*db(-23+gain)*strength*self.rng.uniform(.94,1.04)
        when = max(.002,beat*BEAT+self.rng.normal(.006 if pluck else -.019,.009))
        add(self.channels[bus],pan(x,side),when*SR,level)
        if guitar:
            # Matched release samples include the actual finger leaving the fret.
            rel = sorted(Path(path).parent.glob(Path(path).name.split('_')[0]+'_release*.wav'))
            if rel:
                lift = source(str(rel[self.rng.integers(len(rel))]))[:int(.16*SR)]
                add(self.channels[bus],pan(fade(lift,.001,.05),side), (when+sec)*SR,
                    trim_gain(lift)*db(-48+gain)*strength)

    def mix(self, bus):
        x = self.channels[bus]
        wet = {'pulse':.19,'bed':.23,'lead':.35,'power':.39}[bus]
        if self.cue in ('stadium','king','herald'):
            wet *= 1.35
        y = conv(hp(x,100).astype('float32'), room())[:self.n]
        direct = hp(x + wet*y, 30)
        # Preserve the pick above the consonant band, clear the space between.
        direct = peak(peak(direct, 1450,-6,.87),2900,-6,.85)
        return fade(direct,.001,.55).astype('float32')
