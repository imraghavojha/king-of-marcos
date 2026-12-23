"""Encode everything to Opus and pack it. Output in assets/built/audio:
  sounds.json   what exists: banks, offsets, loop points, gains, subtitles, music structure
  sfx.bin, voice.bin   Ogg Opus files back to back, same for every tier
  medium-high/<cue>.bin   four stems per section, low/<cue>.bin   two merged stems. The folder names tell the packer which tier gets them.
Run: python pack.py [sfx] [voice] [music] ; no argument does all. Encoded files are cached by content."""
import os, sys, json, glob, hashlib, subprocess, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from concurrent.futures import ThreadPoolExecutor
from lib.bank import *
OUT = os.path.join(BUILT, 'audio') if not BUILT.endswith('audio') else BUILT; OPUS = os.path.join(WORK, 'opus'); os.makedirs(OUT, exist_ok=True); os.makedirs(OPUS, exist_ok=True)
JOBS = int(os.environ.get('JOBS', 3))
def enc(x, kbps, app='audio'):
    """Ogg Opus bytes for a float array."""
    x = np.asarray(x, np.float32); ch = 1 if x.ndim == 1 else 2; raw = x.tobytes(); f = f"{OPUS}/{hashlib.sha1(raw).hexdigest()[:20]}.{kbps}.opus"
    if not os.path.exists(f):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libopus', '-b:a', f'{kbps}k', '-vbr', 'on', '-application', app, '-map_metadata', '-1', '-fflags', '+bitexact', '-f', 'ogg', f + '.tmp'], input=raw, check=True); os.replace(f + '.tmp', f)
    return open(f, 'rb').read()
def tidy(x, lead=True):
    """Cut dead air before the first sound and after the last."""
    m = np.abs(mono(x)); e = follow(m, .001, .03); pk = e.max() + 1e-9; on = np.nonzero(e > pk * .012)[0]; a = max(0, on[0] - 96) if lead else 0; live = np.nonzero(e > pk * .0014)[0][-1]; return fade(x[a:min(len(x), live + int(.03 * SR))], 0 if a == 0 else .001, .02)
class Bin:
    def __init__(s, name): s.name = name; s.parts = []; s.at = 0
    def add(s, b): o = s.at; s.parts.append(b); s.at += len(b); return [o, len(b)]
    def write(s): p = os.path.join(OUT, s.name); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(b''.join(s.parts)); print(f'{s.name:22} {s.at / 1e6:6.2f} MB', flush=True)
def sfx():
    c = json.load(open(WORK + '/catalog.json')); items = []; out = {}; b = Bin('sfx.bin')
    for id, e in sorted(c.items()):
        if id.startswith('v.'): continue
        for f, d in e['files']: items.append((id, e, f))
    def one(t):
        id, e, f = t; x = load(f'{SFX}/{f}', mono=not e['stereo']); x = mono(x) if not e['stereo'] else x
        if not e['loop']: x = tidy(x, not id.startswith(('gun.', 'tail.')))
        long = e['loop'] or len(x) > 3 * SR; kb = (88 if long else 104) if e['stereo'] else (56 if long else 72); return id, e, enc(x, kb), len(x) / SR
    with ThreadPoolExecutor(JOBS) as ex:
        for id, e, data, d in ex.map(one, items): out.setdefault(id, dict(loop=PADL if e['loop'] else 0, v=[]))['v'].append(b.add(data) + [round(d, 3)])
    b.write(); return out
def voice():
    p = WORK + '/voices.json'
    if not os.path.exists(p): return {}
    c = json.load(open(p)); b = Bin('voice.bin'); out = {}
    def one(kv): x = mono(load(f'{WORK}/voice/{kv[0]}.wav')); return kv, enc(x, 36, 'voip'), len(x) / SR
    with ThreadPoolExecutor(JOBS) as ex:
        for (id, e), data, d in ex.map(one, sorted(c.items())): out[id] = dict(v=b.add(data) + [round(d, 3)], text=e.get('text', ''), group=e['group'], lang=e.get('lang', 'en'))
    b.write(); return out
def music():
    from music.cues import CUES
    M = os.path.join(WORK, 'music'); out = {}; tot = dict(full=0, low=0)
    for cue, (_, n, target) in CUES.items():
        if cue == 'hits': continue
        secs = [json.load(open(f'{M}/{cue}/{i}.json')) for i in range(n) if os.path.exists(f'{M}/{cue}/{i}.json')]
        if not secs: print('missing cue', cue); continue
        # one gain for the whole cue, so sections keep their dynamics; measured with every stem open
        g = target - 10 * np.log10(np.mean([10 ** (s['lufs'] / 10) for s in secs])) + 12.04; full = Bin(f'medium-high/{cue}.bin'); low_ = Bin(f'low/{cue}.bin'); L = []
        for s in secs:
            st_ = {k: load(f"{M}/{cue}/{s['i']}.{k}.wav") for k in s['stems']}; st_ = {k: v * db(g) for k, v in st_.items()}
            pk = max(np.abs(v).max() for v in st_.values())
            if pk > .98: st_ = {k: limit(v, .97) if np.abs(v).max() > .97 else v for k, v in st_.items()}
            z = lambda ks: sum(st_[k] for k in ks if k in st_); merged = {'bed': z(['bed', 'lead']), 'power': z(['pulse', 'power'])}; merged = {k: v for k, v in merged.items() if not np.isscalar(v)}
            kb = dict(bed=52, pulse=76, lead=76, power=68)
            with ThreadPoolExecutor(JOBS) as ex: F = list(ex.map(lambda kv: (kv[0], enc(kv[1], kb[kv[0]])), st_.items())); W = list(ex.map(lambda kv: (kv[0], enc(limit(kv[1], .97) if np.abs(kv[1]).max() > .97 else kv[1], 52)), merged.items()))
            L.append(dict(len=round(s['len'], 6), bar=round(s['len'] / s['bars'], 6), full={k: full.add(d) for k, d in F}, low={k: low_.add(d) for k, d in W}))
        full.write(); low_.write(); tot['full'] += full.at; tot['low'] += low_.at; out[cue] = L
    print({k: round(v / 1e6, 1) for k, v in tot.items()}, 'MB music'); return out
if __name__ == '__main__':
    todo = sys.argv[1:] or ['sfx', 'voice', 'music']; p = os.path.join(OUT, 'sounds.json'); man = json.load(open(p)) if os.path.exists(p) else {}
    for k in todo: man[k] = dict(sfx=sfx, voice=voice, music=music)[k]()
    json.dump(man, open(p, 'w'), separators=(',', ':'), sort_keys=True); print('manifest', os.path.getsize(p) // 1024, 'KB')
