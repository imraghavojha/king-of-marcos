"""A stand-in for the packed sounds, for machines that do not have them (assets/built/audio never goes into git).
Every id the engine or the recipes in sfx/ name, with a believable length, level, number of takes and colour, in the real format:
Opus in sfx.bin, voice.bin and one file per cue. It costs what the real pack costs. It says nothing about how a recording sounds.
What sfx/acts.py and the others that need no recordings have made here is taken as it is. Run them first: this file says how.
python tools/audio/listen/standin.py [OUT, default reports/standin-audio]     then pass --pack OUT to the tools in this folder"""
import glob, hashlib, json, os, re, subprocess, sys
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
from concurrent.futures import ProcessPoolExecutor
import numpy as np, scipy.signal as S
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); sys.path.insert(0, R + '/tools/audio/voice')
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else R + '/reports/standin-audio'); SR = 48000; PAD = .12; CACHE = OUT + '/cache'; os.makedirs(CACHE, exist_ok=True)
# KOM_AUDIO_CACHE=reports/audio-work python tools/audio/sfx/acts.py
os.environ.setdefault('KOM_AUDIO_CACHE', R + '/reports/audio-work'); sys.path.insert(0, R + '/tools/audio'); MADE = os.environ['KOM_AUDIO_CACHE'] + '/work'
REAL = json.load(open(MADE + '/catalog.json')) if os.path.exists(MADE + '/catalog.json') else {}
HOUSES = ['pilgrims', 'boar', 'orsola', 'guild', 'lantern', 'household']
GUNS = ['pistol', 'revolver', 'pumpShotgun', 'doubleBarrel', 'autoShotgun', 'huntingRifle', 'leverAction', 'carbine', 'battleRifle', 'fiftyCal', 'beltFed']
TAILS = ['room', 'stair', 'garage', 'gym', 'library', 'street', 'open', 'stadium']

def names():
    src = ''.join(open(f).read() for f in glob.glob(R + '/src/client/audio/*.ts')); cues = open(R + '/src/client/audio/cues.ts').read()
    made = ''.join(open(f).read() for f in glob.glob(R + '/tools/audio/sfx/*.py'))
    out = set(re.findall(r"save_\('([a-zA-Z.]+)'", made)) | set(re.findall(r"looped\('([a-zA-Z.]+)'", made)); out = {n for n in out if not n.endswith('.')}
    out |= {n for n in re.findall(r"['\"]([a-z]+(?:\.[a-zA-Z0-9]+)+)['\"]", src) if not n.endswith(('.ts', '.json', '.bin')) and not n.startswith(('any.', 'audio.', 'household.order'))}
    out |= set(re.findall(r"\['([a-zA-Z.]+)'(?:,|\])", cues[cues.index('const RULES'):cues.index('const CHANGES')]))
    for g in GUNS: out |= {f'gun.{g}.{k}' for k in ('close', 'mid', 'far')} | {f'mech.{g}.{k}' for k in ('rack', 'magIn', 'magOut')}
    out |= {f'tail.{k}.{t}' for k in ('small', 'rifle', 'shotgun', 'big') for t in TAILS} | {f'gun.suppressed.{k}' for k in ('close', 'far')}
    out |= {f'engine.{k}.{i}' for k in ('v8', 'i4', 'bike', 'diesel', 'marine') for i in range(4)} | {f'move.{h}.{k}' for h in HOUSES for k in ('few', 'many')} | {f'drum.{h}' for h in HOUSES if h != 'lantern'}
    out |= {f'horn.{h}' for h in HOUSES if h != 'lantern'} | {f'mass.chant.{h}' for h in HOUSES} | {f'mass.feet.{k}' for k in ('hard', 'soft', 'wet', 'snow', 'boards')} | {f'special.{k}' for k in ('horn', 'dogs', 'falcon', 'drum', 'bell', 'fuse', 'mob')}
    out |= {f'imp.{k}' for k in 'asphalt concrete limestone brick stucco drywall wood metal glass plate mail flesh cloth grass dirt mud water snow tile carpet foliage'.split()} | {f'foot.{k}' for k in 'concrete wood metal tile mud carpet grass dirt water snow gravel'.split()}
    return sorted(n for n in out if n not in ('v.', 'line') and '..' not in n)

LOOPS = ('engine.v8', 'engine.i4', 'engine.bike', 'engine.diesel', 'engine.marine', 'engine.cart', 'move.', 'drum.', 'crowd.fight', 'crowd.murmur', 'crowd.stadium', 'mass.wait', 'mass.stir', 'mass.rage', 'mass.gear', 'mass.feet', 'mass.chant', 'mass.flee', 'rain.', 'wind.high', 'wind.light', 'wind.gap', 'tone.', 'birds.', 'night.', 'river', 'lake', 'torrent', 'neon', 'tire.', 'horse.walk', 'horse.gallop', 'horse.charge', 'horse.herd', 'heart', 'player.breath', 'lights.stadium', 'snow.air', 'drag.loop', 'rope.strain', 'fire.small', 'fire.large', 'scriptorium', 'climb.loop', 'squeeze.loop', 'slide.loop', 'swept.loop', 'hang.', 'mass.far', 'mass.hush', 'mass.panic')
WIDE = ('rain.', 'wind.', 'tone.', 'birds.', 'night.', 'snow.air', 'tail.', 'crowd.stadium', 'thunder.')
# prefix: seconds, takes, loudest 50 ms in dB, lowest and highest frequency, how it dies (seconds to -60 dB, 0 stays)
KIND = [('gun.', .9, 4, -10, 60, 9000, .35), ('tail.', 1.8, 2, -20, 80, 3500, 1.6), ('mech.', .35, 4, -20, 700, 9000, .15), ('shell.', .5, 8, -26, 2000, 12000, .3), ('blast.', 3, 3, -9, 30, 5000, 1.6), ('collapse.', 5, 2, -11, 30, 4000, 4), ('firework.', 1.6, 3, -13, 80, 8000, 1.2),
 ('hit.', .5, 12, -13, 150, 9000, .25), ('imp.', .4, 8, -17, 200, 9000, .2), ('foot.', .3, 16, -22, 100, 6000, .16), ('break.', 1.3, 5, -13, 100, 9000, .8), ('drop.', .7, 6, -19, 200, 8000, .4), ('mass.groan', 2.6, 5, -15, 150, 3000, 3), ('mass.break', 4.4, 3, -13, 150, 5000, 6), ('kick', .5, 7, -14, 60, 4000, .25),
 ('horn.', 3, 2, -13, 180, 2500, 0), ('special.', 2.6, 2, -12, 150, 5000, 0), ('warn.', 1.2, 3, -18, 200, 6000, .9), ('boss.', 2.2, 2, -15, 100, 5000, 2.5), ('film.', 1.5, 2, -20, 200, 6000, 1.5), ('volley.', 1.6, 3, -15, 300, 8000, 1.2), ('crowd.', 3, 2, -15, 150, 5000, 3), ('thunder.', 5, 3, -14, 30, 1500, 3.5), ('body.', .6, 8, -18, 50, 3000, .3), ('dam.', 5, 1, -10, 30, 5000, 5), ('special', 2, 2, -13, 150, 5000, 0),
 ('rain.', 10, 1, -28, 300, 12000, 0), ('wind.', 10, 1, -30, 80, 1500, 0), ('tone.', 10, 1, -36, 60, 800, 0), ('birds.', 12, 1, -34, 2000, 8000, 0), ('night.', 10, 1, -36, 3000, 6000, 0), ('mass.chant', 8, 2, -17, 120, 4000, 0), ('mass.', 10, 2, -21, 120, 5000, 0), ('engine.', 5, 1, -18, 40, 3000, 0), ('move.', 6, 1, -22, 200, 7000, 0), ('drum.', 5, 1, -16, 50, 1200, 0), ('', 1, 4, -19, 150, 7000, .6)]
rng = lambda s: np.random.default_rng(int(hashlib.sha1(s.encode()).hexdigest()[:8], 16))
def band(x, a, b): return S.sosfilt(S.butter(1, [a, min(b, 20000)], 'bandpass', fs=SR, output='sos'), x, axis=0)
def level(x, db):
    m = x if x.ndim == 1 else x.mean(1); w = 2400; p = np.sqrt(np.maximum(S.fftconvolve(m ** 2, np.ones(w) / w, 'same'), 0).max() + 1e-12); y = x * 10 ** (db / 20) / p; return np.tanh(y / .95) * .95
def sound(id, take):
    r = rng(f'{id}~{take}'); loop = id.startswith(LOOPS); k = next(q for q in KIND if id.startswith(q[0])); _, d, _, db, lo, hi, rt = k
    if loop: d, rt = max(d, 4), 0
    d *= r.uniform(.85, 1.15); n = int(d * SR); wide = id.startswith(WIDE); x = band(r.standard_normal((n, 2) if wide else n), lo, hi); t = np.arange(n) / SR; e = np.exp(-6.9 * t / rt) if rt else np.ones(n)
    if id.startswith(('mass.', 'crowd.', 'move.')): e = e * (.55 + .45 * np.abs(np.interp(t, np.arange(0, d + .2, .11), r.uniform(-1, 1, len(np.arange(0, d + .2, .11))))))
    if id.startswith(('drum.', 'mass.chant')): e = e * (.15 + np.exp(-(t % (.8 if id.startswith('drum') else .92)) * 7))
    if not loop: e[:96] *= np.linspace(0, 1, 96); e[-960:] *= np.linspace(1, 0, 960)
    x = x * (e[:, None] if wide else e)
    if loop: q = int(.4 * SR); w = np.linspace(0, np.pi / 2, q); w = w[:, None] if wide else w; y = x[:n - q].copy(); y[:q] = x[:q] * np.sin(w) + x[n - q:] * np.cos(w); p = int(PAD * SR); x = np.concatenate([y[-p:], y, y[:p]])
    return level(x, db)
def speech(id, d):
    r = rng(id); n = int(d * SR); t = np.arange(n) / SR; f0 = r.uniform(95, 150) * (1 + .12 * np.interp(t, np.linspace(0, d, 9), r.uniform(-1, 1, 9))); x = S.sawtooth(2 * np.pi * np.cumsum(f0) / SR); y = sum(band(x, f * .85, f * 1.15) * g for f, g in ((600, 1), (1400, .7), (2600, .5))) + .15 * band(r.standard_normal(n), 3000, 7000)
    return level(y * np.clip(np.interp(t, np.arange(0, d + .3, .09), r.uniform(-.4, 1, len(np.arange(0, d + .3, .09)))), .02, 1), -18 if id.startswith('line') else -19)
def stem(cue, i, s, bars, bar):
    r = rng(cue + s); d = bar * bars; n = int((d + 1.2) * SR); t = np.arange(n) / SR; y = np.zeros((n, 2)); root = 73.4 * 2 ** (r.integers(-3, 4) / 12)
    for b in range(bars):
        f = root * 2 ** ([0, -4, 3, -2][(b + i) % 4] / 12) * dict(bed=1, pulse=1, lead=4, power=2)[s]; a = int(b * bar * SR); m = min(n - a, int(bar * 1.2 * SR)); q = np.arange(m) / SR; g = np.minimum(1, q / .3) * np.minimum(1, (bar * 1.2 - q) / .3) if s in ('bed', 'lead') else np.exp(-(q % (bar / (8 if s == 'pulse' else 2))) * 12)
        for h in range(1, 7): y[a:a + m] += (np.sin(2 * np.pi * f * h * q[:, None] * np.array([1, 1.003])) / h) * g[:, None]
        if s == 'pulse': y[a:a + m] += band(r.standard_normal((m, 2)), 100, 5000) * g[:, None] * .6
    return level(y, dict(bed=-24, pulse=-20, lead=-22, power=-20)[s] - (12 if cue in ('dread', 'library', 'water') else 0))
def real(f, loop, stamp):
    from lib.bank import load, tidy
    x = load(f'{MADE}/sfx/{f}', mono=True); return x if loop else tidy(x)
MAKE = dict(real=lambda *a: real(*a), sound=lambda *a: sound(*a), speech=lambda *a: speech(*a), stem=lambda *a: stem(*a), pair=lambda cue, i, q, bars, bar: stem(cue, i, q[0], bars, bar) + stem(cue, i, q[1], bars, bar))
# Raise this when what is made changes. Everything is then made again, in about three minutes.
VERSION = '2570c9d4'
def enc(job):
    key, kind, args, kb, app = job; f = f'{CACHE}/{hashlib.sha1((key + str(kb) + VERSION).encode()).hexdigest()[:20]}.opus'
    if not os.path.exists(f):
        x = MAKE[kind](*args).astype(np.float32); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', str(x.ndim), '-i', '-', '-c:a', 'libopus', '-b:a', f'{kb}k', '-application', app, '-fflags', '+bitexact', '-f', 'ogg', f + '.tmp'], input=x.tobytes(), check=True)
        json.dump(len(x) / SR, open(f + '.len', 'w')); os.replace(f + '.tmp', f)
    return open(f, 'rb').read(), json.load(open(f + '.len'))
class Bin:
    def __init__(s): s.parts, s.at = [], 0
    def add(s, b): o = s.at; s.parts.append(b); s.at += len(b); return [o, len(b)]
    def write(s, name): p = f'{OUT}/{name}'; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(b''.join(s.parts)); print(f'{name:28}{s.at / 1e6:7.1f} MB')
if __name__ == '__main__':
    import lines, script
    with ProcessPoolExecutor(os.cpu_count()) as ex:
        run = lambda jobs: ex.map(enc, jobs, chunksize=1 if len(jobs) < 9 else 8)
        man = dict(sfx={}, voice={}, music={}); b = Bin(); N = [n for n in names() if n not in REAL]; job = [(n, i) for n in N for i in range(next(q for q in KIND if n.startswith(q[0]))[2] if not n.startswith(LOOPS) or n.startswith('mass') else 1)]
        for (n, i), (data, d) in zip(job, run([(f'{n}~{i}', 'sound', (n, i), 104 if n.startswith(WIDE) else 56 if n.startswith(LOOPS) else 72, 'audio') for n, i in job])): man['sfx'].setdefault(n, dict(loop=PAD if n.startswith(LOOPS) else 0, v=[]))['v'].append(b.add(data) + [round(d, 3)])
        own = [(n, e, f) for n, e in sorted(REAL.items()) for f, _ in e['files']]; stamp = lambda f: hashlib.sha1(open(f'{MADE}/sfx/{f}', 'rb').read()).hexdigest()[:12]
        for (n, e, f), (data, d) in zip(own, run([(f + (q := stamp(f)), 'real', (f, e['loop'], q), 56 if e['loop'] else 72, 'audio') for n, e, f in own])): man['sfx'].setdefault(n, dict(loop=PAD if e['loop'] else 0, v=[]))['v'].append(b.add(data) + [round(d, 3)])
        b.write('sfx.bin'); b = Bin(); V = {}
        for h, (_, kinds) in lines.ARMY.items():
            for kind, (texts, sub) in kinds.items():
                for q, text in enumerate(texts):
                    for w in range(3): V[f"{'calm' if kind in ('calm', 'wait', 'heard') else 'v'}:{h}.{kind}.{q}{w}"] = (text, f'{h}.{kind}', 'x', .055 * len(text) + .3)
        for kind, m in (('pain', 24), ('cry', 24)):
            for q in range(m): V[f'v:any.{kind}.{q}'] = ('', f'any.{kind}', 'x', .5 + .05 * q)
        for who in ('raghav', 'aadin', 'dhruv', 'mohit'):
            for kind, texts in lines.PLAYER.items():
                for q, text in enumerate(texts): V[f'player:{who}.{kind}.{q}'] = (text, f'player.{who}.{kind}', 'en', .06 * len(text) + .3)
        for id, (who, text) in script.lines().items(): V[id] = (text, 'line', 'en', .06 * len(text) + .35)
        for (id, (text, group, lang, _)), (data, d) in zip(V.items(), run([(id, 'speech', (id, v[3]), 36, 'voip') for id, v in V.items()])): man['voice'][id] = dict(v=b.add(data) + [round(d, 3)], text=text, group=group, lang=lang)
        b.write('voice.bin')
        for cue, m in re.findall(r"'(\w+)': \(\w+, (\d+), -", open(R + '/tools/audio/music/cues.py').read()):
            if cue == 'hits': continue
            bar = 60 / dict(dread=56, approach=92, library=60, water=56, theme=80, victory=90, defeat=60).get(cue, 138) * 4; bars = 8; full, low = Bin(), Bin(); man['music'][cue] = []
            for i in range(min(4, int(m))):
                F, P = dict(bed=52, pulse=76, lead=76, power=68), dict(bed=('bed', 'lead'), power=('pulse', 'power')); got = [d for d, _ in run([(f'{cue}{i}{s}', 'stem', (cue, i, s, bars, bar), k, 'audio') for s, k in F.items()] + [(f'{cue}{i}{k}low', 'pair', (cue, i, q, bars, bar), 44, 'audio') for k, q in P.items()])]; parts, two = dict(zip(F, got)), dict(zip(P, got[4:]))
                man['music'][cue].append(dict(len=bar * bars, bar=bar, full={k: full.add(v) for k, v in parts.items()}, low={k: low.add(v) for k, v in two.items()}))
            full.write(f'medium-high/{cue}.bin'); low.write(f'low/{cue}.bin')
        json.dump(man, open(OUT + '/sounds.json', 'w'), separators=(',', ':')); print(len(man['sfx']), 'sounds,', len(man['voice']), 'voices')
