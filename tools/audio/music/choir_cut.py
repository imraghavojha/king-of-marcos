"""Cut steady sung tones out of VocalSet (CC-BY 4.0) into a choir sample set: singer, vowel, pitch."""
import os, sys, glob, json, re
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from concurrent.futures import ProcessPoolExecutor
from lib.dsp import *
SRC = os.path.join(CACHE, 'voice/vocalset'); OUT = os.path.join(CACHE, 'inst/choir')

def cut(p):
    import librosa
    b = os.path.basename(p)[:-4]; singer, ex, tech, stem = b.split('__', 3); vow = stem.split('_')[-1]
    if vow not in 'aeiou' or tech not in ('straight', 'vibrato', 'pp', 'forte', 'slow_forte'): return []
    x = load(p, mono=True); y = S.resample_poly(x, 1, 3); hop = 256
    f = librosa.yin(y, fmin=65, fmax=1050, sr=16000, frame_length=1536, hop_length=hop); m = 69 + 12 * np.log2(f / 440)
    e = np.interp(np.arange(len(m)) * hop, np.arange(0, len(y) - 512, 512), np.sqrt(np.convolve(y ** 2, np.ones(1024) / 1024, 'same')[:len(y) - 512:512] + 1e-12))
    out = []; i = 0; fr = 16000 / hop; thr = e.max() * .12
    sm = S.medfilt(m, 25)  # spans a vibrato cycle
    while i < len(m):
        j = i; c = sm[i]
        while j < len(m) and abs(sm[j] - c) < .45 and e[j] > thr: c = c + (sm[j] - c) * .05; j += 1
        if j - i > fr * .75:
            a, z = i / fr + .06, j / fr - .03; seg = x[int(a * SR):int(min(z, a + 7) * SR)]; note = float(np.median(m[i:j])); dev = float(np.std(m[i:j]))
            if dev < .8 and rms(seg) > .004:
                n = f"{singer}_{vow}_{tech.replace('_', '')}_{note:.2f}_{len(out)}.wav"; save(os.path.join(OUT, n), fade(norm(seg, -3), .03, .05))
                out.append(dict(p='choir/' + n, m=note, on=.005, lv=rms(norm(seg, -3)), v=0, s=singer, vow=vow, loud=tech in ('forte', 'slowforte', 'slow_forte'), d=len(seg) / SR, dev=dev))
        i = max(j, i + 1)
    return out
if __name__ == '__main__':
    fs = sorted(glob.glob(SRC + '/*.wav')); os.makedirs(OUT, exist_ok=True)
    with ProcessPoolExecutor(6) as ex: R = [s for r in ex.map(cut, fs, chunksize=8) for s in r]
    json.dump(R, open(os.path.join(CACHE, 'work/index/choir.json'), 'w'))
    import collections; print(len(R), collections.Counter(s['vow'] for s in R)); print(sorted(collections.Counter((s['s'][0], int(s['m']) // 6 * 6) for s in R).items()))
