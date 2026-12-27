"""Sample player: multi-layer instruments with measured pitch, looping, glides, vibrato and swells."""
import os, re, json, glob, functools
import numpy as np, scipy.signal as S
from concurrent.futures import ProcessPoolExecutor
from lib.dsp import *

I = os.path.join(CACHE, 'inst')
N = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}
def midi(s):
    m = re.fullmatch(r'([A-Ga-g])([#b]?)(-?\d)', s); return N[m[1].lower()] + {'': 0, '#': 1, 'b': -1}[m[2]] + 12 * (int(m[3]) + 1)

V = 'VSCO-2-CE/'; C = 'VCSL/'; K = 'karoryfer.'
# name: glob, layer order (regex), note range used in scores is up to the arranger
LIB = {
 'horn': (V + 'Brass/F Horn/sus/*.wav', r'_v(\d)'), 'hornS': (V + 'Brass/F Horn/stac/*.wav', r'_v(\d)'),
 'tbn': (V + 'Brass/Tenor Trombone/sus/*.wav', r'_v(\d)'), 'tbnS': (V + 'Brass/Tenor Trombone/stac/*.wav', r'_v(\d)'),
 'tbn2': (V + 'Brass/OldTrombone/Sustain/*.wav', r'_v(\d)'),
 'tuba': (V + 'Brass/Tuba/sus/*.wav', r'_v(\d)'), 'tubaS': (V + 'Brass/Tuba/stac/*.wav', r'_v(\d)'),
 'tpt': (V + 'Brass/Trumpet/sus/*.wav', r'_v(\d)'), 'tptS': (V + 'Brass/Trumpet/stac/*.wav', r'_v(\d)'),
 'vln': (V + 'Strings/Violin Section/susVib/*.wav', r'_v(\d)'), 'vlnS': (V + 'Strings/Violin Section/Spic/*.wav', r'_v(\d)'), 'vlnT': (V + 'Strings/Violin Section/Trem/*.wav', r'_v(\d)'),
 'vla': (V + 'Strings/Viola Section/susvib/*.wav', r'_v(\d)'), 'vlaS': (V + 'Strings/Viola Section/spic/*.wav', r'_v(\d)'), 'vlaT': (V + 'Strings/Viola Section/trem/*.wav', r'_v(\d)'),
 'vc': (V + 'Strings/Cello Section/susvib/*.wav', r'_v(\d)'), 'vcS': (V + 'Strings/Cello Section/spic/*.wav', r'_v(\d)'), 'vcT': (V + 'Strings/Cello Section/trem/*.wav', r'_v(\d)'),
 'cb': (V + 'Strings/Solo Contrabass/SusVib/*.wav', r'_v(\d)'), 'cbS': (V + 'Strings/Solo Contrabass/Spic/*.wav', r'_v(\d)'), 'cbP': (V + 'Strings/Solo Contrabass/Pizz/*.wav', r'_v(\d)'),
 'fiddle': (V + 'Strings/Solo Violin/Arco Vib/*.wav', r'_([pf])\.'), 'fiddleS': (V + 'Strings/Solo Violin/spic/*.wav', r'_(p|f)_|_v(\d)'),
 'bsn': (V + 'Woodwinds/Bassoon/sus/*.wav', r'_v(\d)'), 'ob': (V + 'Woodwinds/Oboe/Sus/*.wav', r'_v(\d)'),
 'organ': (C + 'Aerophones/Edge-blown Aerophones/Pipe Organ/Loud/*.wav', None), 'organQ': (C + 'Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/*.wav', None), 'organP': (C + 'Aerophones/Edge-blown Aerophones/Pipe Organ/Loud Pedal/*.wav', None),
 'portative': (C + "Aerophones/Edge-blown Aerophones/Renaissance Organ/8'/*.wav", None), 'recorder': (C + 'Aerophones/Edge-blown Aerophones/Baroque Bass Recorder/SusVib/*.wav', None),
 'recorderT': (C + 'Aerophones/Edge-blown Aerophones/Baroque Tenor Recorder/SusVib/*.wav', None),
 'chimes': (C + 'Idiophones/Struck Idiophones/Tubular Bells 1/*.wav', r'_(pp|p|mf|f|ff)_'), 'psaltery': (C + 'Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow/*.wav', None),
 'timp': (C + 'Membranophones/Struck Membranophones/Timpani 1/Hit/*.wav', r'_(pp|p|mp|mf|f|ff)_'),
 'piano': (C + 'Chordophones/Zithers/Upright Piano, Knight/Sustains/*.wav', r'_v(\d)|_(pp|p|mf|f|ff)_'),
 'harmonica': (C + 'Aerophones/Free Aerophones/Harmonica-Hohner-Super64/Sustains/Normal/*.wav', None),
 'erhu': ('aliexpress-erhu/Samples/sus/*.wav', None), 'erhuS': ('aliexpress-erhu/Samples/stac/*.wav', None),
 'cithara': ('cithara-barbarica/Samples/finger/*.wav', None), 'citharaN': ('cithara-barbarica/Samples/nail/*.wav', None),
 'horsepulse': ('Karoryfer.HorsePulse/Samples/[fm]*/[a-g]*.wav', r'_(p|mp|f)_'),
 'reso': (K + 'shinyguitar/Samples/acoustic/[a-g]*_vl*_1.wav', r'_vl(\d)'), 'elec': (K + 'shinyguitar/Samples/electric/[a-g]*_vl*.wav', r'_vl(\d)'),
 'emily': (K + 'emilyguitar/notes/*.wav', r'_(mp|mf|f)_'), 'arco': (K + 'meatbass/Samples/arco/*.wav', r'_vl(\d)'),
 'wartuba': (K + 'war-tuba/Samples/*_s_*cnd.wav', r'_vl(\d)'), 'celloSolo': ('karoryfer-bigcat.cello/Samples/sus/*.wav', r'_(p|mp|mf|f)_'),
 'bagpipe': ('bagpipe/**/*.wav', None),
}
ORD = {k: i for i, k in enumerate(['pp', 'p', 'mp', 'mf', 'f', 'ff'])}

def _measure(a):
    path, note = a
    import librosa
    x = load(path, mono=True, sr=22050, dur=4); m = np.abs(x); pk = m.max() + 1e-9
    on = int(np.argmax(m > pk * .06)); b = x[on + 1100:on + 1100 + 22050]
    if len(b) < 3000: b = x[on:on + 22050]
    b = np.pad(b, (0, max(0, 4096 - len(b)))); best = None
    fmin = max(25, 440 * 2 ** ((note - 24 - 69) / 12) * .94); fmax = min(4000, 440 * 2 ** ((note + 24 - 69) / 12) * 1.06)
    try:
        f = librosa.yin(b, fmin=fmin, fmax=fmax, sr=22050, frame_length=4096); f = float(np.median(f)); best = 69 + 12 * np.log2(f / 440)
    except Exception: best = note
    return [path, note, best, on / 22050, float(np.sqrt((x[on:on + 44100] ** 2).mean()))]

def index(name):
    f = os.path.join(CACHE, 'work/index', name + '.json')
    if os.path.exists(f): return json.load(open(f))
    pat, lay = LIB[name]; jobs = []
    for p in sorted(glob.glob(os.path.join(I, pat), recursive=True)):
        m = re.findall(r'(?<![A-Za-z])([A-Ga-g][#b]?-?\d)(?![0-9A-Za-z])', os.path.basename(p))
        if m: jobs.append((p, midi(m[0])))
    if not jobs: raise SystemExit('no samples: ' + name)
    with ProcessPoolExecutor(6) as ex: R = list(ex.map(_measure, jobs, chunksize=8))
    octs = [round((r[2] - r[1]) / 12) for r in R if abs((r[2] - r[1] + 6) % 12 - 6) < .8]; o = int(np.bincount(np.array(octs) + 5).argmax() - 5) * 12 if octs else 0
    out = []
    for p, n, b, on, lv in R:
        c = (b - n + 6) % 12 - 6; c = c if abs(c) < .7 else 0.0
        g = re.search(lay, os.path.basename(p)) if lay else None; k = next((q for q in g.groups() if q), '0') if g else '0'
        out.append(dict(p=os.path.relpath(p, I), m=n + o + c, on=on, lv=lv, v=ORD.get(k, int(k) if k.isdigit() else 0)))
    os.makedirs(os.path.dirname(f), exist_ok=True); json.dump(out, open(f, 'w')); print('indexed', name, len(out), 'octave', o // 12, flush=True)
    return out

@functools.lru_cache(400)
def sample(rel, on):
    x = load(os.path.join(I, rel)); s = max(0, int(on * SR) - 240); x = x[s:s + 14 * SR]
    return np.asarray(st(x), np.float64)

@functools.lru_cache(400)
def loop(rel, on, lo=.35, hi=.8):
    """Longest smooth loop in the steady part: period-aligned by cross correlation, then crossfaded."""
    x = sample(rel, on); m = x.mean(1); e = follow(m, .02, .1); live = np.nonzero(e > e.max() * .25)[0]; end = live[-1]
    a, b = int(end * lo), int(end * hi); w = min(int(.12 * SR), (b - a) // 4)
    if w < 500: return x, None
    ref = m[a:a + w]; seg = m[b - w * 2:b + w]; cc = S.correlate(seg, ref, 'valid') / np.sqrt(S.oaconvolve(seg ** 2, np.ones(w), 'valid') * (ref ** 2).sum() + 1e-9)
    b = b - w * 2 + int(np.argmax(cc)); ga = rms(x[a:a + w]); gb = rms(x[b:b + w]); y = x.copy(); t = np.linspace(0, np.pi / 2, w)[:, None]
    y[b:b + w] = x[b:b + w] * np.cos(t) + x[a:a + w] * np.sin(t) * gb / max(ga, 1e-9)
    return y[:b + w], (a + w, b + w, gb / max(ga, 1e-9))

@functools.lru_cache(None)
def table(name):
    d = index(name); vs = sorted({s['v'] for s in d}); lv = [float(np.median([s['lv'] for s in d if s['v'] == v])) for v in vs]
    order = [vs[i] for i in np.argsort(lv)]; return d, order

_rr = {}
def note(name, m, dur, vel=.7, env=None, bend=None, vib=0, vibr=5.2, rel=.25, att=0.0, seed=0, off=0, looped=True):
    """One note as stereo audio. vel 0..1 picks and blends dynamic layers. bend: [(time, semitones)] breakpoints.
    env: [(time 0..1, level 0..1)] swell that also moves between layers."""
    d, order = table(name); rng = np.random.default_rng(seed + int(m * 7)); n = int((dur + rel) * SR); t = np.arange(n) / SR
    bendc = np.interp(t, *zip(*bend)) if bend else np.zeros(n)
    if vib: bendc = bendc + vib * np.sin(2 * np.pi * (vibr * t + rng.random()) + .4 * np.sin(2 * np.pi * .7 * t)) * np.clip((t - .25) / .5, 0, 1)
    dyn = np.full(n, float(vel)) if env is None else np.interp(t / dur, *zip(*env)) * vel
    if dur > .65:
        dyn *= np.interp(t / dur, [0, rng.uniform(.34, .62), 1], [.89, 1.04, .78])
    L = len(order); q = np.clip(dyn, 0, 1) * (L - 1); out = np.zeros((n, 2))
    for li in range(L):
        w = np.clip(1 - np.abs(q - li), 0, 1)
        if w.max() < .02: continue
        c = [s for s in d if s['v'] == order[li]]; best = min(abs(s['m'] + off - m) for s in c)
        # A single recorded pitch often has just one bow per dynamic.
        # Use the nearest other recording for the next bow of that desk.
        key = ('last', name, li, off)
        other = [take for take in c if take['p'] != _rr.get(key)] or c
        best = min(abs(take['m'] + off - m) for take in other)
        close = [take for take in other if abs(take['m'] + off - m) < best + .6]
        k = (name, li, round(close[0]['m']))
        _rr[k] = _rr.get(k, seed) + 1
        s = close[_rr[k] % len(close)]
        _rr[key] = s['p']
        long = dur > .5 and looped
        x, lp_ = loop(s['p'], s['on']) if long else (sample(s['p'], s['on']), None)
        r = 2 ** ((m - s['m'] + bendc) / 12); pos = np.cumsum(r) + 1
        g = np.ones(n)
        if lp_:
            a, b, gl = lp_; over = pos >= b; k2 = np.floor((pos - a) / (b - a)); pos = np.where(over, a + (pos - a) % (b - a), pos); 
        y = np.stack([varispeed(np.ascontiguousarray(x[:, ch]), pos) for ch in (0, 1)], 1) / max(s['lv'], 1e-4)
        out += y * (np.sqrt(w) * g)[:, None]
    amp = (.12 + .88 * np.clip(dyn, 0, 1.2) ** 1.6) * .1
    out *= amp[:, None]
    return fade(out, att, min(rel, dur + rel))

def section(name, m, dur, vel, players=4, spread=.5, center=0, seed=0, detune=.06, time=.02, **kw):
    """Several players on one line, each with its own source sample, tuning, timing and seat."""
    out = np.zeros((int((dur + kw.get('rel', .25) + .1) * SR), 2)); rng = np.random.default_rng(seed + int(m * 31))
    for i in range(players):
        y = note(name, m + rng.normal(0, detune), dur, np.clip(vel * rng.uniform(.88, 1.08), 0, 1), seed=seed + i * 17, off=[0, 2, -2, 1, -1, 3][i % 6], **kw)
        add(out, pan(y, center + spread * ((i + .5) / players * 2 - 1)), int(abs(rng.normal(0, time)) * SR))
    return out / np.sqrt(players)
