"""Arranging toolbox. A Section collects parts into stems; every part is set to a declared loudness."""
import json, re, zlib
from music.sampler import *
from music.sampler import _rr

TAIL = 3.5
STEMS = ('bed', 'pulse', 'lead', 'power')
Q = {'': (0, 4, 7), 'm': (0, 3, 7), '5': (0, 7), 'sus': (0, 5, 7), 'sus2': (0, 2, 7), 'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), '7': (0, 4, 7, 10), 'add9': (0, 4, 7, 14), 'madd9': (0, 3, 7, 14), 'dim': (0, 3, 6)}

def chord(s):
    s, _, bass = s.partition('/'); m = re.fullmatch(r'([A-G][#b]?)(.*)', s); r = midi(m[1] + '0') % 12
    return r, [(r + i) % 12 for i in Q[m[2]]], (midi(bass + '0') % 12 if bass else r)
def near(pc, m): d = (pc - m) % 12; return m + (d - 12 if d > 6 else d)
def low(pc, floor): return floor + (pc - floor) % 12
def voic(s, center, n):
    """n chord tones packed around `center`, spread wider as they go down."""
    _, pcs, _ = chord(s); c = sorted({m for m in range(int(center) - 17, int(center) + 16) if m % 12 in pcs}, key=lambda m: abs(m - center)); return sorted(c[:n])
def line(s):
    """'A4:1.5 -:.5 (D5):1' -> [(midi or None, beats, soft)]"""
    out = []
    for t in s.replace('|', ' ').split():
        n, _, b = t.partition(':'); soft = n.startswith('('); n = n.strip('()'); out.append((None if n == '-' else midi(n), float(b or 1), soft))
    return out
def transpose(l, k): return [(m if m is None else m + k, b, s) for m, b, s in l]

_K = (S.butter(2, 60, 'highpass', fs=SR, output='sos'))
def level(x):
    """Loudness of the busy moments: 90th percentile of 400 ms K-weighted power, in LUFS-like dB."""
    y = shelf(S.sosfilt(_K, st(x), axis=0), 1700, 4.0); p = (y ** 2).sum(1); w = int(.4 * SR); k = len(p) // w
    if k < 1: return -70
    q = np.sort(p[:k * w].reshape(k, w).mean(1)); q = q[q > q[-1] * .03]  # ignore the silence between sparse notes
    return float(10 * np.log10(q[int(len(q) * .8) if len(q) > 3 else -1] + 1e-12)) - .7

VC = C + 'Membranophones/Struck Membranophones/'; VP = V + 'VSCO 1 Percussion/'; ID = C + 'Idiophones/Struck Idiophones/'
# drum: (glob, transpose, softest-to-loudest regex)
KIT = {
 'rim': [(VC + 'Tom 1/TomH_rimS_v*', 0)],
 'taiko': [(VP + 'drums/other/ethnic/giant/mallet/*hit*', -5), (VP + 'drums/bass/bdrum_[mf]*', -2)], 'giant': [(VP + 'drums/other/ethnic/giant/hand/*hit*', -3)],
 'stick': [(VP + 'drums/other/ethnic/giant/sticks/*hit*', 0)], 'gran': [(VC + 'Bass Drum 2/bassdrum_hit*', -3)], 'frame': [(VC + 'Frame Drum/HDrumL_Hit_*', 0), (VC + 'Frame Drum/HDrumL_Hand*', 0)],
 'frameM': [(VC + 'Frame Drum/HDrumL_HitMuted*', 0)], 'frameS': [(VC + 'Frame Drum/HDrumS_Hit_*', 0)], 'frameSM': [(VC + 'Frame Drum/HDrumS_HitMuted*', 0)],
 'tom': [(VC + 'Tom 1/Mallet/*HitM*', -4)], 'tom2': [(VC + 'Tom 2/Mallet/*HitM*', -7)], 'dar': [(VC + 'Darbuka/Darbuka_1*', 0)], 'dark': [(VC + 'Darbuka/Darbuka_3*', 0)],
 'snare': [(VC + 'Snare Drum, Rope Tension/Low/*_sn_*', -3)], 'snareT': [(VC + 'Snare Drum, Rope Tension/Low/*_ns_*', -4)], 'march': [(VC + 'Legacy Snares/drum3_marching/*', 0)],
 'timpD': [(VC + 'Timpani 1/Hit/Timpani2_*', 0)], 'timpA': [(VC + 'Timpani 1/Hit/Timpani1_*', 0)],
 'anvil': [(ID + 'Anvil/Anvil_Hit1*', -5)], 'brake': [(ID + 'Brake Drum/BrakeDrum1_Hammer*', -4)], 'tamb': [(ID + 'Tambourine 1/Tamb1_Hit*', 0), (ID + 'Tambourine 1/Tamb1_Shake*', 0)],
 'clash': [(ID + 'Clash Cymbals 1/*', 0)], 'cym': [(ID + 'Suspended Cymbal 1/susCymb1_hit_[fm]*', 0)], 'gong': [(ID + 'Gong 1/gong_[fm]*', 0)],
 'clap': [(ID + 'Claps/*', 0)], 'cajL': [(K + 'gogodze-phu-vol-i/Samples/cajon/dyn/cajon_l*', 0)], 'kick': [(K + 'gogodze-phu-vol-ii/Samples/kick_mic/ks_*', 0)],
}
DY = ['ppp', 'pp', '_p_', 'mp', 'mf', '_f', '_ff', 'fff']
@functools.lru_cache(None)
def kit(name):
    fs = []
    for g, k in KIT[name]:
        for p in sorted(glob.glob(os.path.join(I, g) + ('' if g.endswith('.wav') else '.wav'))):
            if re.search('roll|cresc|_rel|rub|scrape', p, re.I): continue
            x = trim(load(p)[:SR * 6], -48, .001, .1); fs.append((fade(pitch(st(x), k) if k else st(x), .0005, .05)))
    if not fs: raise SystemExit('empty kit ' + name)
    fs.sort(key=lambda x: np.abs(x).max()); return [x / np.abs(x).max() for x in fs]
def hit(name, v, rng):
    fs = kit(name)
    centre = np.clip(v * len(fs) - .5, 0, len(fs) - 1)
    key = ('hand', name)
    choices = [i for i in range(len(fs)) if i != _rr.get(key)] or [0]
    i = min(choices, key=lambda j: abs(j - centre) + rng.uniform(0, 1.75))
    _rr[key] = i
    return fs[i] * (.08 + .92 * v ** 1.8) * rng.uniform(.94, 1.04)

@functools.lru_cache(None)
def choir_index(): return json.load(open(os.path.join(CACHE, 'work/index/choir.json')))

def choir_note(m, dur, vel=.6, vow='a', sex='m', n=8, seed=0, env=None, rel=.5, att=.12, spread=.8, slide=0):
    rng = np.random.default_rng(seed + int(m) * 13); c = [s for s in choir_index() if s['s'][0] == sex and s['vow'] in vow and s['dev'] < .55]
    c.sort(key=lambda s: abs(s['m'] - m) + rng.uniform(0, 1.6) + (0 if s['d'] > 1.4 else 1.2)); pick, seen = [], {}
    # Avoid repeating the preceding take when the same vowel comes round.
    recent = _rr.get(('voices', sex, vow), set())
    c.sort(key=lambda sample: sample['p'] in recent)
    for s in c:
        if seen.get(s['s'], 0) < 2: pick.append(s); seen[s['s']] = seen.get(s['s'], 0) + 1
        if len(pick) == n: break
    _rr[('voices', sex, vow)] = {item['p'] for item in pick}
    N_ = int((dur + rel) * SR); out = np.zeros((N_ + SR // 4, 2)); t = np.arange(N_) / SR
    for i, s in enumerate(pick):
        x, lp_ = loop(s['p'], s['on'], .2, .9); bend = m - s['m'] + rng.normal(0, .07) + .05 * np.sin(2 * np.pi * rng.uniform(.15, .4) * t + rng.uniform(0, 6)) + (slide * np.exp(-t / .07))
        pos = np.cumsum(2 ** (bend / 12)) + 1 + rng.integers(0, 800)
        if lp_: a, b, _ = lp_; pos = np.where(pos >= b, a + (pos - a) % (b - a), pos)
        y = varispeed(np.ascontiguousarray(x[:, 0]), pos) / s['lv']; e = np.interp(t / dur, *zip(*env)) if env else 1.0
        # Overlap each change of vowel independently across the row.
        breath = np.interp(t / dur, [0, rng.uniform(.32, .67), 1], [.82, 1, rng.uniform(.57, .84)])
        y = fade(y * e * breath * rng.uniform(.92, 1.07), att * rng.uniform(.65, 1.4), rel * rng.uniform(.7, 1.12))
        delay = .012 * (i % 5) + rng.uniform(.005, .020)
        add(out, pan(y, spread * ((i + .5) / n * 2 - 1)), int(delay * SR))
    # soft singing loses highs, loud singing gains presence
    out = lp(out, 1400 + 7000 * vel ** 1.3, 1); return peak(out, 2700, 5 * vel - 2, .9) * .1 * (.3 + vel) / np.sqrt(n)

class Section:
    def __init__(s, id, bpm, beats, bars, prog, seed=0, hall='hall', wet=1.0):
        _rr.clear()  # A worker may have rendered another cue before this one.
        s.id, s.bpm, s.beats, s.bars, s.hall, s.wet = id, bpm, beats, bars, hall, wet; s.spb = 60 / bpm; s.len = bars * beats * s.spb
        p = prog.split(); s.prog = [p[i % len(p)] for i in range(bars)]; s.seed = zlib.crc32(id.encode()) % 100000 + seed; s.rng = np.random.default_rng(s.seed)
        s.n = int((s.len + TAIL) * SR); s.stem = {}; s.send = {}
    def buf(s): return np.zeros((s.n, 2))
    def at(s, bar, beat=0): return (bar * s.beats + beat) * s.spb
    def put(s, stem, x, db_, send=-10, pre=0, eq=None, swell=None):
        """Set the part to `db_`, then add it dry and to the hall."""
        if swell is not None:
            t = np.arange(len(x)) / SR / s.len; x = x * db(np.interp(t, *zip(*swell)))[:, None]
        for k in eq or []: x = {'lp': lambda x, f: lp(x, f, 1), 'hp': lambda x, f: hp(x, f, 2), 'pk': lambda x, f, g, q=1: peak(x, f, g, q), 'hs': lambda x, f, g: shelf(x, f, g), 'ls': lambda x, f, g: shelf(x, f, g, False)}[k[0]](x, *k[1:])
        g = db(db_ - level(x)); s.stem.setdefault(stem, s.buf()); s.send.setdefault(stem, s.buf()); s.stem[stem] += x[:s.n] * g; s.send[stem] += x[:s.n] * g * db(send)
    def done(s):
        out = {}
        for k in s.stem:
            w = conv(hp(s.send[k], 90), space_ir(s.hall))[:s.n]; y = s.stem[k] + w * s.wet * .55; y[-int(SR * 1.2):] *= np.linspace(1, 0, int(SR * 1.2))[:, None] ** 2; out[k] = hp(y, 24)
        return out

    # ---- harmony ----
    def pad(s, inst, center, n=3, vel=.4, players=3, env=((0, .6), (.4, 1), (1, .7)), hold=1, spread=.6, pan_=0, only=None, **kw):
        x = s.buf(); b = 0
        while b < s.bars:
            k = 1
            if only is not None and b not in only: b += 1; continue
            while b + k < s.bars and k < hold and s.prog[b + k] == s.prog[b] and (only is None or b + k in only): k += 1
            for m in voic(s.prog[b], center, n): add(x, section(inst, m, k * s.beats * s.spb, vel, players, spread, pan_, s.seed + b * 7, env=env, rel=.5, att=.12, **kw), s.at(b) * SR)
            b += k
        return x
    def bass(s, inst, floor, vel=.5, rhythm=((0, None),), players=2, oct=False, **kw):
        x = s.buf()
        for b, c in enumerate(s.prog):
            m = low(chord(c)[2], floor)
            for r in rhythm:
                d = (r[1] or s.beats - r[0]) * s.spb
                add(x, section(inst, m + (r[2] if len(r) > 2 else 0), d, vel * (r[3] if len(r) > 3 else 1), players, .25, 0, s.seed + b, **kw), s.at(b, r[0]) * SR)
        return x
    def choir(s, center, n=3, vel=.4, vow='u', sex='m', singers=6, env=((0, .5), (.45, 1), (1, .6)), hold=2):
        x = s.buf(); b = 0
        while b < s.bars:
            k = 1
            while b + k < s.bars and k < hold and s.prog[b + k] == s.prog[b]: k += 1
            for m in voic(s.prog[b], center, n): add(x, choir_note(m, k * s.beats * s.spb, vel, vow, sex, singers, s.seed + b, env=env, rel=.9, att=.35), s.at(b) * SR)
            b += k
        return x
    # ---- rhythm ----
    def ost(s, inst, floor, pat, div=4, vel=.6, players=3, pan_=0, dur=.9, octs=(0,), center=None, swing=0.0, accent=4, only=None, bow=False, **kw):
        """pat: per step, digits index chord tones above the bass, '.' rests, '^' before a digit raises an octave."""
        x = s.buf(); steps = re.findall(r'\^?\d|\.', pat); st_ = s.spb / div; tot = int(s.bars * s.beats * div); rng = np.random.default_rng(s.seed + int(floor))
        upbow = False
        for i in range(tot):
            k = steps[i % len(steps)]
            if k == '.': continue
            b = int(i / div / s.beats + 1e-6)
            if only is not None and b not in only: continue
            r, pcs, bs = chord(s.prog[b]); up = k[0] == '^'; d = int(k[-1]); base = low(bs, floor); tones = [base] + [low(p, base + 1) for p in sorted(pcs, key=lambda p: (p - bs) % 12) if p != bs] + [base + 12]
            m = tones[d % len(tones)] + 12 * (d // len(tones)) + 12 * up; v = vel * (1.12 if i % accent == 0 else .8) * rng.uniform(.9, 1.06)
            length, stroke = st_ * dur, dict(rel=.14, looped=False, time=.008)
            if bow:
                # Short up-bow, longer down-bow. Follow the sequence of
                # played notes rather than the position on the grid.
                length *= rng.uniform(.53, .72) if upbow else rng.uniform(.95, 1.13)
                stroke.update(rel=.07 if upbow else .16, att=.007 if upbow else .018)
                v *= rng.uniform(.81, .94) if upbow else rng.uniform(.96, 1.04)
                upbow = not upbow
            stroke.update(kw)
            for o in octs:
                y = section(inst, m + o, length, min(v, 1), players, .4, pan_, s.seed + i, **stroke)
                onset = i * st_ + (swing * st_ if i % 2 else 0) + rng.choice((-1, 1)) * rng.uniform(.005, .016)
                add(x, y, onset * SR)
        return x
    def perc(s, grid, div=4, human=.004, wide=.5, vel=1.0, build=None):
        """grid: {drum: pattern}. '.' rest, 1-9 velocity, 'r' three-stroke ruff. Patterns loop."""
        x = s.buf(); rng = np.random.default_rng(s.seed + 5); st_ = s.spb / div; tot = int(s.bars * s.beats * div)
        for di, (d, pat) in enumerate(grid.items()):
            pat = pat.replace(' ', ''); p = 0 if d in ('taiko', 'gran', 'kick', 'timpD', 'timpA', 'giant') else wide * (-1) ** di * (.4 + .15 * di)
            for i in range(tot):
                ch = pat[i % len(pat)]
                if ch == '.': continue
                g = np.interp(i / tot, *zip(*build)) if build else 1
                for j, (o, vv) in enumerate([(0, .75), (.33, .5), (.66, .6)] if ch == 'r' else [(0, int(ch) / 9)]):
                    y = hit(d, np.clip(vv * vel * g * rng.uniform(.88, 1.06), 0, 1), rng); add(x, pan(y, p), (max(0, i * st_ + o * st_ + rng.choice((-1, 1)) * rng.uniform(.005, min(.020, max(.006, 3 * human))))) * SR, KG.get(d, 1))
        return x
    # ---- melody ----
    def tune(s, inst, l, start=0, vel=.6, players=1, tr=0, glide=.0, vib=.12, att=.03, rel=.22, over=.06, pan_=0, spread=.4, legato=True, shape=((0, .75), (.35, 1), (1, .8)), human=.012, **kw):
        x = s.buf(); t = start * s.spb; prev = None; rng = np.random.default_rng(s.seed + 11)
        for m, b, soft in (line(l) if isinstance(l, str) else l):
            if m is not None and t < s.len + 1:
                m += tr; bend = None
                if glide and prev is not None and prev != m: bend = [(0, np.clip(prev - m, -5, 5)), (glide, 0)]
                elif glide: bend = [(0, -1.2), (glide * .8, 0)]
                d = b * s.spb * (1 if legato else .8) + over; v = vel * (.72 if soft else 1) * rng.uniform(.93, 1.05)
                y = note(inst, m, d, v, env=shape, bend=bend, vib=vib, rel=rel, att=att, seed=s.seed, **kw) if players == 1 else section(inst, m, d, v, players, spread, 0, s.seed, env=shape, bend=bend, vib=vib * .6, rel=rel, att=att, **kw)
                add(x, pan(y, pan_), max(0, t + rng.choice((-1, 1)) * rng.uniform(.005, min(.020, max(.006, 1.5 * human)))) * SR); prev = m
            else: prev = None
            t += b * s.spb
        return x
    def sing(s, l, vel=.7, vow='a', sex='m', singers=10, tr=0, start=0, fifth=False, att=.06, vowels=None):
        x = s.buf(); t = start * s.spb; i = 0
        for m, b, soft in (line(l) if isinstance(l, str) else l):
            if m is not None:
                vv = (vowels or vow)[i % len(vowels or vow)]; i += 1
                for k in ((0, 7) if fifth else (0,)): add(x, choir_note(m + tr + k, b * s.spb * .97, vel * (.75 if soft else 1), vv, sex, singers, s.seed + i, env=((0, .8), (.25, 1), (1, .75)), rel=.3, att=att, slide=-.5), max(0, t - .03) * SR)
            t += b * s.spb
        return x
    # ---- characters ----
    def bows(s, i, low, high, plan, arc, db_, lead=(1, 0)):
        """Strings that do not do one thing for eight bars. plan, one letter a bar: s the bow bounces, l long strokes on the string, t it trembles, p plucked.
        arc: how hard they play in each bar, 0 to 1. low, high: patterns for the cellos and the violas."""
        t = [(0, 20 * np.log10(arc[0]))] + [((b + .55) / s.bars, 20 * np.log10(v)) for b, v in enumerate(arc)] + [(1.2, 20 * np.log10(arc[-1]))]
        for k in 'sltp':
            bars = {b for b in range(s.bars) if plan[b % len(plan)] == k}
            if not bars: continue
            hard = float(np.mean([arc[b] for b in bars])); kw = dict(only=bars)
            if k == 's': s.put('pulse', s.ost('vcS', 38, low, 4, .35 + .5 * hard, 4, -.3, **kw), db_, -9, swell=t); s.put('pulse', s.ost('vlaS', 50, high, 4, .3 + .45 * hard, 3, .35, **kw), db_ - 3, -8, swell=t)
            if k == 'l': s.put('pulse', s.ost('vc', 38, '01211021', 2, .3 + .5 * hard, 4, -.3, 1.05, rel=.12, att=.03, looped=True, **kw), db_ - 1, -8, swell=t); s.put('pulse', s.ost('vla', 50, '2.1.0.1.', 2, .3 + .45 * hard, 3, .35, 1.9, rel=.2, att=.05, looped=True, **kw), db_ - 4, -7, swell=t)
            if k == 't': s.put('pulse', s.pad('vcT', 48, 2, .25 + .55 * hard, 4, env=((0, .45), (1, 1)), pan_=-.2, **kw), db_ - 2, -7, swell=t); s.put('pulse', s.pad('vlaT', 58, 2, .2 + .5 * hard, 3, env=((0, .4), (1, 1)), pan_=.3, **kw), db_ - 5, -6, swell=t)
            if k == 'p': s.put('pulse', s.ost('cbP', 38, '0..1..0...2.0...', 4, .4 + .4 * hard, 2, -.1, **kw), db_ - 2, -9, swell=t)
    def alone(s, inst, l, vel=.3, shake=.6, pan_=0):
        """One string, and a hand that is not calm: the bow trembles, never at one speed, and the note thins out before it ends."""
        x = s.tune(inst, l, 0, vel, 1, 0, glide=.0, vib=.06, att=.35, rel=1.1, over=.1, shape=((0, .35), (.3, 1), (.7, .7), (1, .25))); t = np.arange(len(x)) / SR; r = s.rng
        f = 6.1 + 1.1 * np.sin(2 * np.pi * .13 * t + r.uniform(0, 6)) + .7 * np.sin(2 * np.pi * .41 * t + r.uniform(0, 6)); k = .5 + .5 * np.sin(2 * np.pi * np.cumsum(f) / SR); d = shake * (.55 + .45 * np.sin(2 * np.pi * .09 * t + r.uniform(0, 6)))
        return pan(x.mean(1) * (1 - d * k ** 1.5), pan_)
    def slide(s, l, start=0, vel=.55, tr=0, pan_=0, drive=1.1):
        """Bottleneck on a resonator guitar: portamento, wide late vibrato, sustain from a small amp."""
        x = s.tune('reso', l, start, vel, 1, tr, glide=.13, vib=.32, vibr=4.6, att=.004, rel=.5, over=.25, shape=((0, .9), (1, .9)))
        x = comp(x / (np.abs(x).max() + 1e-9), -26, 5, .01, .35, 8); a = sat(bp(x, 140, 4200, 1), drive); return pan(peak(a, 900, 3, .8) * .6 + x * .5, pan_)
    def bari(s, l, start=0, vel=.7, tr=0, drive=3.0, trem=0, pan_=0, dbl=True):
        """Baritone electric: an electric guitar tuned down, through a driven amp with spring splash."""
        x = s._down(l, start, vel, tr); m = x.mean(1); m = m / (np.abs(m).max() + 1e-9); a = sat(hp(m, 70), drive); a = lp(peak(peak(a, 2300, 5, 1), 420, -3, 1), 4600, 3)
        if trem: a = a * (1 - trem * (.5 + .5 * np.sin(2 * np.pi * 4 / s.spb / 2 * np.arange(len(a)) / SR)))
        d = int(.017 * SR); w = np.stack([a, np.concatenate([np.zeros(d), a[:-d]])], 1) if dbl else st(a); return pan(w, pan_)
    def _down(s, l, start, vel, tr):
        x = s.buf(); t = start * s.spb
        for m, b, soft in line(l):
            if m is not None: add(x, note('elec', m + tr, b * s.spb, vel * (.75 if soft else 1), rel=.08, seed=s.seed, looped=False), max(0, t + s.rng.choice((-1, 1)) * s.rng.uniform(.005, .016)) * SR)
            t += b * s.spb
        return x
    def gurdy(s, root, vel=.6, dogs=None, melody=None, div=4, tr=0):
        """Hurdy-gurdy built from bowed strings: drones, a constant wheel, and the buzzing 'dog' on wrist accents."""
        x = s.buf(); D = s.len
        for m, g in ((root, 1), (root + 7, .7), (root + 12, .8)): add(x, note('celloSolo' if m > 44 else 'arco', m, D, vel, seed=s.seed, rel=.4, att=.3), 0, g)
        if melody: x += s.tune('erhu', melody, 0, .7, 1, tr, glide=.03, vib=.0, att=.015, rel=.06, over=.02, shape=((0, 1), (1, 1))) * 1.3
        w = noise(len(x), s.seed) * (1 + .5 * np.sin(2 * np.pi * 2.1 * np.arange(len(x)) / SR)); x = x + (bp(w, 1500, 5200, 1) * .004)[:, None]
        if dogs:
            g = np.zeros(len(x)); st_ = s.spb / div
            for i in range(int(s.bars * s.beats * div)):
                c = dogs.replace(' ', '')[i % len(dogs.replace(' ', ''))]
                if c != '.': k = int(i * st_ * SR); q = int(.11 * SR); add(g, np.exp(-np.arange(q) / (.035 * SR)) * int(c) / 9, k)
            b = np.tanh(hp(x.mean(1), 200) * 60) * g; x = x + bp(b, 900, 6000, 1)[:, None] * .09
        return peak(peak(sat(x * 3, 1.6), 1100, 4, 1), 260, -3, 1)
    def sub(s, floor=26, move=.5, bright=300, pulse=None, div=4):
        """Low analogue-style synth: detuned saws under a slow filter, optional gated pulse."""
        n = s.n; t = np.arange(n) / SR; f = np.concatenate([np.full(int(s.beats * s.spb * SR) + 1, low(chord(c)[2], floor)) for c in s.prog] + [np.full(int(TAIL * SR) + 9, low(chord(s.prog[-1])[2], floor))])[:n].astype(float); f = 440 * 2 ** ((f - 69) / 12)
        k = int(.03 * SR); f = np.convolve(np.pad(f, k, 'edge'), np.ones(2 * k + 1) / (2 * k + 1), 'same')[k:-k]; y = np.zeros((n, 2))
        for i, d in enumerate((-.09, -.03, .04, .1)): ph = np.cumsum(f * 2 ** (d / 12)) / SR + s.rng.random(); y += pan(2 * (ph % 1) - 1, (i - 1.5) * .3)
        ph = np.cumsum(f) / SR; L = 1 + move * np.sin(2 * np.pi * t / (s.len / 2) + 1); a = lp(y, bright * .6, 3); b = lp(y, bright * 1.9, 3); m = np.clip(L / 2, 0, 1)[:, None]; y = a * (1 - m) + b * m + (np.sin(2 * np.pi * ph) * 1.4)[:, None]
        if pulse:
            g = np.zeros(n); st_ = s.spb / div; p = pulse.replace(' ', '')
            for i in range(int(s.bars * s.beats * div)):
                if p[i % len(p)] != '.': q = int(st_ * 1.4 * SR); add(g, np.minimum(1, np.arange(q) / 150) * np.exp(-np.arange(q) / (st_ * .55 * SR)) * int(p[i % len(p)]) / 9, int(i * st_ * SR))
            y *= g[:, None]
        e = np.ones(n); q = int(s.len * SR); e[q:] = np.linspace(1, 0, n - q) ** 2; e[:4000] = np.linspace(0, 1, 4000); return y * e[:, None]
    def braam(s, bar, m, dur=3.0, vel=.95, beat=0, short=False):
        """Massed low brass over a sub drop."""
        x = np.zeros((int((dur + 1.2) * SR), 2))
        for inst, k, p, g in (('tuba', 0, 3, 1), ('wartuba', 0, 2, .9), ('tbn2', 12, 6, 1.1), ('tbn', 19, 3, .7), ('horn', 24, 5, .8), ('cb', 0, 3, .5)): add(x, section(inst, m + k, dur, vel, p, .7, 0, s.seed + bar, env=((0, 1), (.15, .8), (.6, .95), (1, .55)), rel=.8, att=.01, detune=.1), 0, g)
        t = np.arange(len(x)) / SR; f = 440 * 2 ** ((m - 69) / 12); x += (np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.exp(-t * 14))) / SR) * np.exp(-t / (dur * .6)) * .1)[:, None]
        y = s.buf(); add(y, sat(x * 4, 1.8), s.at(bar, beat) * SR); return y
    def riser(s, bar, beats, kind='cym'):
        """Cymbal swell that arrives on the beat after `beats`."""
        p = glob.glob(os.path.join(I, ID, 'Suspended Cymbal 1/susCymb1_cresc_4s.wav'))[0]; x = st(load(p)); e = int(np.argmax(follow(x, .02, .05))); q = int(beats * s.spb * SR); x = x[max(0, e - q):e + SR * 2]; y = s.buf(); add(y, fade(x, .3, 1.2), (s.at(bar) * SR) + q - min(e, q)); return y
    def one(s, drum, bar, beat=0, v=1.0): y = s.buf(); add(y, hit(drum, v, s.rng), s.at(bar, beat) * SR); return y
    def bells(s, l, start=0, vel=.7, tr=0, inst='chimes', drop=0):
        x = s.buf(); t = start * s.spb
        for m, b, soft in line(l):
            if m is not None: add(x, note(inst, m + tr, 6, vel, rel=1.5, seed=s.seed, looped=False), t * SR)
            t += b * s.spb
        return x
KG = {'taiko': 1.3, 'gran': 1.2, 'giant': .8, 'frame': .8, 'tamb': .3, 'snare': .55, 'snareT': .5, 'march': .5, 'anvil': .3, 'brake': .3, 'clash': .6, 'cym': .5, 'gong': .6, 'dar': .6, 'dark': .5, 'frameM': .7, 'frameS': .6, 'frameSM': .5, 'stick': .5, 'clap': .35, 'kick': 1.0}
