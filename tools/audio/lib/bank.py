"""Where finished sounds go before packing: one float WAV per variant plus a catalogue entry."""
import json, os, fcntl
import scipy.fft as FF
from lib.dsp import *
SFX = os.path.join(WORK, 'sfx')

def put(id, variants, bank='core', loop=False, db_=0.0, src=(), stereo=False, tier=None, max_=None):
    """Save variants of sound `id`. db_: loudness trim relative to the category level, applied at runtime.
    loop: files carry .12 s of extra audio on both sides of the loop region. src: source ids for the credits."""
    os.makedirs(SFX, exist_ok=True); fs = []
    for f in os.listdir(SFX):
        if f.rsplit('~', 1)[0] == id: os.remove(os.path.join(SFX, f))
    for i, x in enumerate(variants):
        x = np.asarray(x, np.float64); x = st(x) if stereo else mono(x); f = f'{id}~{i}.wav'; save(os.path.join(SFX, f), x, subtype='FLOAT'); fs.append([f, round(len(x) / SR, 4)])
    e = dict(bank=bank, files=fs, loop=loop, db=round(float(db_), 2), stereo=stereo, src=sorted(set(src)))
    with open(os.path.join(WORK, 'catalog.lock'), 'w') as l:
        fcntl.flock(l, fcntl.LOCK_EX); p = os.path.join(WORK, 'catalog.json'); c = json.load(open(p)) if os.path.exists(p) else {}; c[id] = e; json.dump(c, open(p, 'w'), indent=0, sort_keys=True)
    return e

PADL = .12
def make_loop(x, dur=None, xf=.6):
    """Seamless loop with padding on both sides so codec edges never land on the seam."""
    n = min(len(x), int((dur or 1e9) * SR)); q = int(min(xf, n / SR / 3) * SR); x = x[:n]; t = np.linspace(0, np.pi / 2, q); t = t[:, None] if x.ndim == 2 else t
    y = x[:n - q].copy(); y[:q] = x[:q] * np.sin(t) + x[n - q:] * np.cos(t); p = int(PADL * SR); return np.concatenate([y[-p:], y, y[:p]])

def level_to(x, target, win=.05):
    """Scale so the loudest `win` seconds reach `target` dBFS RMS: a fair match for short sounds."""
    m = mono(x); w = max(1, int(win * SR)); p = np.convolve(np.pad(m, (0, w)) ** 2, np.ones(w) / w, 'same') if len(m) < 200000 else S.oaconvolve(m ** 2, np.ones(w) / w, 'same')
    return x * db(target) / np.sqrt(max(p.max(), 1e-12))
def soft(x, ceil=.95):
    """Round off peaks above the ceiling without touching the rest."""
    k = .7 * ceil; a = np.abs(x); return np.where(a <= k, x, np.sign(x) * (k + (ceil - k) * np.tanh((a - k) / (ceil - k))))

def events(x, thr=.25, gap=.18, pre=.004, maxd=1.2, mind=.05, fall=-42):
    """Split a recording into separate hits."""
    m = mono(x); e = follow(m, .001, .06); pk = e.max(); out = []; k = 0; n = len(m)
    while k < n:
        j = np.argmax(e[k:] > pk * thr)
        if e[k + j] <= pk * thr: break
        a = k + j; b = a + int(gap * SR); loc = e[a:b].max() if b > a else pk
        while b < n and b - a < maxd * SR and e[b] > loc * db(fall) and not (e[b] > pk * thr and e[b] > 3 * e[max(a, b - int(.03 * SR))]): b += 240
        if b - a > mind * SR: out.append(fade(x[max(0, a - int(pre * SR)):b], .001, min(.08, (b - a) / SR / 3)))
        k = b
    return out

EDGES = [20, 80, 250, 1000, 4000, 12000]
def bands(x):
    f, p = S.welch(mono(x), SR, nperseg=min(4096, len(x))); t = p[(f >= 20) & (f < 12000)].sum() + 1e-20
    return np.array([10 * np.log10(p[(f >= a) & (f < b)].sum() / t + 1e-9) for a, b in zip(EDGES, EDGES[1:])])
def shape(x, target, limit=16):
    """Smooth EQ that moves the energy split over five bands (sub, low, low-mid, mid, high) toward `target` dB."""
    for _ in range(3):
        g = np.clip(np.array(target) - bands(x), -limit, limit); c = [np.sqrt(a * b) for a, b in zip(EDGES, EDGES[1:])]; n = 2 ** int(np.ceil(np.log2(len(x) * 2 + 32768)))
        f = np.fft.rfftfreq(n, 1 / SR); G = db(np.interp(np.log(np.maximum(f, 10)), np.log(c), g))
        X = np.fft.rfft(x, n, axis=0); P = _mp(G); x = np.fft.irfft(X * (P if X.ndim == 1 else P[:, None]), n, axis=0)[:len(x)]; limit *= .6
    return x
def _mp(G):
    """Minimum-phase spectrum for a magnitude curve, so transients stay sharp and never pre-ring."""
    n = (len(G) - 1) * 2; m = np.log(np.maximum(G, 1e-4)); c = np.fft.irfft(m, n); w = np.zeros(n); w[0] = 1; w[1:n // 2] = 2; w[n // 2] = 1; return np.exp(np.fft.rfft(c * w, n))
def fin(x, target, win=.05): return soft(level_to(soft(level_to(x, target, win)), target, win), .9)
def tidy(x, lead=True):
    """Cut dead air before the first sound and after the last."""
    m = np.abs(mono(x)); e = follow(m, .001, .03); pk = e.max() + 1e-9; on = np.nonzero(e > pk * .012)[0]; a = max(0, on[0] - 96) if lead else 0; live = np.nonzero(e > pk * .0014)[0][-1]; return fade(x[a:min(len(x), live + int(.03 * SR))], 0 if a == 0 else .001, .02)
