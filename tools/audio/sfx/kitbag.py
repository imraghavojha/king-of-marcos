"""Raw material access for the sound builders: FSD50K clips by id, sidekick blades, sampled instruments."""
import os, sys, json, functools
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..')); from lib.bank import *
FSD = os.path.join(CACHE, 'fsd/clips'); SK = os.path.join(CACHE, 'guns/sidekick'); INS = os.path.join(CACHE, 'inst'); USED = set()
@functools.lru_cache(200)
def _f(i): return load(f'{FSD}/{i}.wav')
def F(i, cut=40, a=0, b=None, m=True):
    """FSD50K clip, normalised, optional window in seconds."""
    USED.add('fsd:' + str(i)); x = _f(str(i)); x = x[int(a * SR):None if b is None else int(b * SR)]; x = mono(x) if m else st(x); x = hp(x, cut); return x / (np.abs(x).max() + 1e-9)
def rustle(i, d=.3):
    """A short piece of cloth and leather moving, another one for every i."""
    x = F(396429, 130); n = int(d * SR); a = int((i * .37 * SR) % max(1, len(x) - n)); y = fade(x[a:a + n], .004, min(.06, d / 3)); return y / (np.abs(y).max() + 1e-9)
def K(p): USED.add('medieval-library'); x = load(os.path.join(SK, p + '.flac'), mono=True); return hp(x / np.abs(x).max(), 50)
def N(p, lib='vcsl'): USED.add(lib); x = load(os.path.join(INS, p), mono=True); return x / np.abs(x).max()
def used(): s = sorted(USED); USED.clear(); return s
def ev(i, n=6, cut=60, **k):
    """Best n separate hits inside a clip, trimmed and normalised, loudest first."""
    e = events(F(i, cut), **k); e.sort(key=lambda x: -np.abs(x).max() * min(len(x), SR // 4)); return [x / np.abs(x).max() for x in e[:n]]
def lay(*parts, n=None):
    """Mix (sound, gain dB, delay s) parts."""
    p = [(q[0], db(q[1]) if len(q) > 1 else 1, int((q[2] if len(q) > 2 else 0) * SR)) for q in parts]; L = n or max(len(x) + d for x, g, d in p); y = np.zeros(L)
    for x, g, d in p: add(y, mono(x), d, g)
    return y
def dec(x, t, a=.0004): k = np.arange(len(x)) / SR; return x * np.minimum(1, k / a) * np.exp(-k / t)
def nz(d, t, lo, hi, seed=0, a=.0004): return dec(bp(noise(int(d * SR), seed), lo, hi, 1), t, a)
def thump(hi, lo, d, t): k = np.arange(int(d * SR)) / SR; return dec(np.sin(2 * np.pi * np.cumsum(lo + (hi - lo) * np.exp(-k / (t * .4))) / SR), t, .001)
def modal(fs, ts, gs, d, seed=0, strike=.0006):
    """Struck metal or wood as a set of decaying partials."""
    k = np.arange(int(d * SR)) / SR; r = np.random.default_rng(seed); return sum(g * np.exp(-k / t) * np.sin(2 * np.pi * f * k + r.uniform(0, 6)) for f, t, g in zip(fs, ts, gs)) * np.minimum(1, k / strike)
def rate(x, r): return pitch(x, 12 * np.log2(r)) if abs(r - 1) > .003 else x
def cloud(src, dur, per_s, seed=0, gain=(-14, 0), p=(-2, 2), width=1.0, far=None, shape=None, stereo=True):
    """Scatter many copies of short sounds: rubble, volleys, crowds, marching. per_s may be a function of time 0..1."""
    r = np.random.default_rng(seed); out = np.zeros((int(dur * SR), 2)); t = 0
    while t < dur:
        d = per_s(t / dur) if callable(per_s) else per_s; t += r.exponential(1 / max(d, .01))
        if t >= dur: break
        x = src[r.integers(len(src))]; x = pitch(x, r.uniform(*p)); g = db(r.uniform(*gain))
        if far: x = lp(x, r.uniform(*far), 1)
        add(out, pan(x, r.uniform(-width, width)), t * SR, g * (shape(t / dur) if shape else 1))
    return out if stereo else mono(out)
def fadeloop(x, dur=None, xf=.8): return make_loop(x, dur, xf)
def save_(id, vs, L=-14, loop=False, bank='core', win=.05, bal=None, stereo=False, **k):
    """Level, balance and store. L is the loudest-50 ms RMS for hits, or the average for loops."""
    out = []
    for x in vs:
        x = np.asarray(x, float); x = x - x.mean(0)
        if bal is not None: x = shape(x, bal, 10)
        out.append(soft(x * db(L) / rms(x), .92) if loop else fin(fade(x, .0003, min(.03, len(x) / SR / 4)), L, win))
    e = put(id, out, bank, loop, src=used(), stereo=stereo, **k); print(f"{id:26} {len(out)}x {np.mean([f[1] for f in e['files']]):.2f}s", flush=True)
