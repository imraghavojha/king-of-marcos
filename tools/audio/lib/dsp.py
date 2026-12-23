"""Shared DSP. Arrays are float32/64, (n,) mono or (n, 2) stereo, 48 kHz."""
import os, functools
import numpy as np, scipy.signal as S, soundfile as sf
from numba import njit

SR = 48000
CACHE = os.environ.get('KOM_AUDIO_CACHE', os.path.expanduser('~/.cache/kingofmarcos-audio'))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
BUILT = os.path.join(ROOT, 'assets/built/audio')
WORK = os.path.join(CACHE, 'work')

def db(x): return 10 ** (np.asarray(x) / 20)
def todb(x): return 20 * np.log10(np.maximum(x, 1e-9))

def load(path, mono=False, sr=SR, start=0.0, dur=None):
    info = sf.info(path)
    x, r = sf.read(path, start=int(start * info.samplerate), frames=-1 if dur is None else int(dur * info.samplerate), dtype='float32', always_2d=True)
    if x.shape[1] > 2: x = x[:, :2]
    if mono or x.shape[1] == 1: x = x.mean(1)
    if r != sr:
        g = np.gcd(r, sr); x = S.resample_poly(x, sr // g, r // g, axis=0).astype(np.float32)
    return x

def save(path, x, sr=SR, subtype='PCM_16'):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if subtype == 'PCM_16':
        x = np.asarray(x) + (np.random.default_rng(1).random(np.shape(x)) - np.random.default_rng(2).random(np.shape(x))) / 32768
    sf.write(path, np.clip(x, -1, 1), sr, subtype=subtype)

def filt(x, kind, f, order=2, sr=SR):
    f = np.clip(np.asarray(f, float), 5, sr / 2 * .98)
    return S.sosfilt(S.butter(order, f, kind, fs=sr, output='sos'), x, axis=0)
def lp(x, f, o=2): return filt(x, 'lowpass', f, o)
def hp(x, f, o=2): return filt(x, 'highpass', f, o)
def bp(x, a, b, o=2): return filt(x, 'bandpass', (a, b), o)

def shelf(x, f, gain, high=True, sr=SR):
    A = 10 ** (gain / 40); w = 2 * np.pi * f / sr; c, s = np.cos(w), np.sin(w); a = s / 2 * np.sqrt(2); q = 2 * np.sqrt(A) * a; k = 1 if high else -1
    b = [A * ((A + 1) + k * (A - 1) * c + q), -2 * k * A * ((A - 1) + k * (A + 1) * c), A * ((A + 1) + k * (A - 1) * c - q)]
    d = [(A + 1) - k * (A - 1) * c + q, 2 * k * ((A - 1) - k * (A + 1) * c), (A + 1) - k * (A - 1) * c - q]
    return S.lfilter(np.array(b) / d[0], np.array(d) / d[0], x, axis=0)

def peak(x, f, gain, Q=1.0, sr=SR):
    A = 10 ** (gain / 40); w = 2 * np.pi * f / sr; a = np.sin(w) / (2 * Q); c = np.cos(w)
    b = np.array([1 + a * A, -2 * c, 1 - a * A]); d = np.array([1 + a / A, -2 * c, 1 - a / A])
    return S.lfilter(b / d[0], d / d[0], x, axis=0)

def st(x):
    x = np.asarray(x); return x if x.ndim == 2 else np.stack([x, x], 1)
def mono(x): return x if x.ndim == 1 else x.mean(1)
def pan(x, p):
    """Equal-power pan, p in -1..1. Stereo input keeps its image, narrowed toward p."""
    t = (np.clip(p, -1, 1) + 1) * np.pi / 4; g = np.array([np.cos(t), np.sin(t)]) * np.sqrt(2)
    if x.ndim == 1: return x[:, None] * g / np.sqrt(2)
    m = x.mean(1, keepdims=True); w = 1 - .6 * abs(p); return (m + (x - m) * w) * g

def add(buf, x, at, gain=1.0):
    """Mix x into buf at sample index `at`, clipped to the buffer."""
    at = int(at); a = max(0, at); b = min(len(buf), at + len(x))
    if b > a: buf[a:b] += x[a - at:b - at] * gain
    return buf

def fade(x, i=0.0, o=0.0):
    x = np.array(x, dtype=np.float64); a, b = int(i * SR), int(o * SR)
    sh = (-1,) + (1,) * (x.ndim - 1)
    if a: a = min(a, len(x)); x[:a] *= (np.sin(np.linspace(0, np.pi / 2, a)) ** 2).reshape(sh)
    if b: b = min(b, len(x)); x[-b:] *= (np.cos(np.linspace(0, np.pi / 2, b)) ** 2).reshape(sh)
    return x

def norm(x, peak_db=-1.0):
    m = np.abs(x).max(); return x * (db(peak_db) / m) if m > 0 else x

def rms(x): return float(np.sqrt(np.mean(np.square(x)) + 1e-20))

def trim(x, thr=-50, pre=.002, post=.05):
    m = np.abs(x if x.ndim == 1 else x.max(1)); t = m.max() * db(thr); i = np.nonzero(m > t)[0]
    if not len(i): return x
    return x[max(0, i[0] - int(pre * SR)):i[-1] + int(post * SR)]

@njit(cache=True)
def varispeed(x, pos):
    """Read x at fractional positions with 4-point Hermite interpolation."""
    n = len(x); y = np.zeros(len(pos), np.float64)
    for i in range(len(pos)):
        p = pos[i]; k = int(p); f = p - k
        if k < 1 or k + 2 >= n: continue
        a, b, c, d = x[k - 1], x[k], x[k + 1], x[k + 2]
        c1 = .5 * (c - a); c2 = a - 2.5 * b + 2 * c - .5 * d; c3 = .5 * (d - a) + 1.5 * (b - c)
        y[i] = ((c3 * f + c2) * f + c1) * f + b
    return y

def pitch(x, semis):
    r = 2 ** (semis / 12); pos = np.arange(1, (len(x) - 3) / r) * r
    y = lp(x, SR / 2 / r * .95, 4) if r > 1.02 else x
    return varispeed(np.ascontiguousarray(y, np.float64), pos) if x.ndim == 1 else np.stack([varispeed(np.ascontiguousarray(y[:, c], np.float64), pos) for c in (0, 1)], 1)

@njit(cache=True)
def _env(x, a, r):
    y = np.empty_like(x); e = 0.
    for i in range(len(x)):
        v = x[i]; k = a if v > e else r; e = v + (e - v) * k; y[i] = e
    return y
def follow(x, att=.005, rel=.1):
    m = np.abs(x) if x.ndim == 1 else np.abs(x).max(1)
    return _env(m.astype(np.float64), np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR)))

def comp(x, thr=-18, ratio=3, att=.005, rel=.12, makeup=0, key=None):
    e = todb(follow(key if key is not None else x, att, rel)); g = db(-np.maximum(0, e - thr) * (1 - 1 / ratio) + makeup)
    return x * (g if x.ndim == 1 else g[:, None])

def limit(x, ceil=-1.0, rel=.08, look=.004):
    """Look-ahead limiter that works on 4x oversampled peaks, so the ceiling holds as a true peak."""
    c = db(ceil - .15); up = S.resample_poly(x, 4, 1, axis=0); m = np.abs(up) if up.ndim == 1 else np.abs(up).max(1)
    m = m[:len(x) * 4].reshape(-1, 4).max(1); n = int(look * SR)
    import scipy.ndimage as N
    g = np.minimum(1, c / np.maximum(N.maximum_filter1d(m, 2 * n + 1), 1e-9))
    g = 1 - _env(1 - g, 0.0, np.exp(-1 / (rel * SR))); g = np.minimum(N.uniform_filter1d(g, n), g if n < 2 else N.uniform_filter1d(g, n))
    return x * (g if x.ndim == 1 else g[:, None])

def sat(x, drive=1.0, bias=0.0): return (np.tanh(x * drive + bias) - np.tanh(bias)) / np.tanh(drive)

def noise(n, seed=0, ch=None): return np.random.default_rng(seed).standard_normal(n if ch is None else (n, ch))

def conv(x, ir):
    x = st(x); ir = st(ir)
    return np.stack([S.oaconvolve(x[:, c], ir[:, c]) for c in (0, 1)], 1)

@functools.lru_cache(None)
def space_ir(name):
    """Synthetic stereo impulse responses: seconds of decay per band, early taps, predelay."""
    P = {  # rt low, mid, high; predelay ms; early density; size in m; brightness
        'hall': (2.9, 2.3, 1.1, 24, 26, 22, 5200), 'cathedral': (6.2, 5.2, 1.9, 38, 22, 42, 4200),
        'room': (.45, .34, .22, 3, 22, 4.5, 7500), 'stair': (1.5, 1.7, 1.0, 5, 34, 6, 8500),
        'street': (.9, .8, .4, 28, 16, 26, 5200), 'stadium': (3.4, 2.6, .8, 95, 20, 95, 3000),
        'open': (2.2, 1.3, .4, 130, 16, 170, 1900), 'gym': (2.8, 2.4, 1.2, 14, 24, 24, 5200),
        'garage': (3.2, 2.5, 1.0, 9, 28, 13, 3800), 'library': (1.1, .8, .45, 8, 24, 11, 5200),
    }[name]
    lo, mid, hi, pre, taps, size, bright = P
    rng = np.random.default_rng(sum(map(ord, name))); n = int((max(lo, mid) * 1.15 + pre / 1000) * SR); t = np.arange(n) / SR
    out = np.zeros((n, 2)); edges = [(20, 180, lo), (180, 700, (lo + mid) / 2), (700, 2400, mid), (2400, 6000, (mid + hi) / 2), (6000, 16000, hi)]
    build = 1 - np.exp(-t / max(.004, size / 700))
    for c in (0, 1):
        for a, b, rt in edges: out[:, c] += bp(rng.standard_normal(n), a, b) * np.exp(-6.91 * t / rt) * build
    out = lp(out, bright, 1); out *= 1 / np.sqrt((out ** 2).sum(0).mean())
    early = np.zeros((n, 2))
    for i in range(taps):
        d = (size / 343) * rng.uniform(.25, 2.4); k = int(d * SR); g = (size / 343 / (d + size / 343)) * rng.choice([-1, 1]) * .5; p = rng.uniform(-.9, .9)
        q = int((.0006 + min(size, 60) / 60 * .05) * SR); b = rng.standard_normal(q) * np.hanning(q + 2)[1:-1]; b *= g / np.sqrt((b ** 2).sum())  # rough surfaces smear each reflection
        early[k:k + q] += (b[:, None] * np.array([np.sqrt((1 - p) / 2), np.sqrt((1 + p) / 2)]))[:n - k]
    early = lp(early, bright * 1.6, 1); early *= .6 / np.sqrt((early ** 2).sum(0).mean() + 1e-9)
    y = np.zeros((n + int(pre / 1000 * SR), 2)); y[-n:] = out + early
    return fade(y, 0, .08)

def loudness(x):
    import pyloudnorm as pl
    return pl.Meter(SR).integrated_loudness(st(x))
def truepeak(x): return float(todb(np.abs(S.resample_poly(x, 4, 1, axis=0)).max()))
