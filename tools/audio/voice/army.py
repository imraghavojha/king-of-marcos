"""Men who give up, and men who quarrel: `<contingent>.beg` and `.argue` of lines.py, with Kokoro on the CPU like plain.py. An acted take of generate.py goes before a .beg made here.
python voice/army.py [ids ...]     with ids: those once more, a little slower"""
import os, sys, zlib, warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf, librosa, scipy.signal as S
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
try: from kokoro import KPipeline
except ImportError: from calm import KPipeline
from lines import ARGUE, BEG, shorts
OUT = os.path.expanduser(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')) + '/voice/plain/'; os.makedirs(OUT, exist_ok=True); SR = 24000; pipe = {}
# Nobody here grew up with English. Kokoro has no German and no Frenchman, so the Red Boar are deep and the hunters and the household are not.
WHO = {'pilgrims': [('im_nicola', 0), ('em_alex', 1), ('pm_alex', 0)], 'boar': [('hm_omega', -2.5), ('bm_lewis', -3), ('pm_alex', -3)], 'orsola': [('pm_santa', .5), ('bm_daniel', 0), ('em_santa', 1)],
 'guild': [('im_nicola', -2.5), ('em_alex', -1), ('pm_santa', -1.5)], 'household': [('bm_fable', -1), ('bm_george', 0), ('bm_daniel', -1.5)]}
# Where the recogniser understood somebody else better.
OWN = {'pilgrims.beg.20': ('im_nicola', 0), 'boar.beg.00': ('bm_george', -3), 'boar.beg.20': ('hm_psi', -2), 'orsola.beg.00': ('em_santa', 1), 'orsola.beg.20': ('bm_lewis', 1), 'household.beg.00': ('bm_george', 0)}
def bp(x, a, b): return S.sosfiltfilt(S.butter(2, (a, b), 'bandpass', fs=SR, output='sos'), x)
def say(t, v, k, pace):
    e = 'b' if v[0] in 'bipefh' else v[0]; p = pipe.get(e) or pipe.setdefault(e, KPipeline(lang_code=e, repo_id='hexgrad/Kokoro-82M', device='cpu'))
    x = np.concatenate([np.asarray(a) for _, _, a in p(t, voice=v, speed=pace)]).astype(np.float32); x = librosa.effects.pitch_shift(x, sr=SR, n_steps=k) if k else x
    on = np.nonzero(librosa.feature.rms(y=x, frame_length=480, hop_length=120)[0] > .03 * np.sqrt(np.mean(x ** 2)) + .004)[0] * 120; x = x[max(0, on[0] - 240):on[-1] + 720]; n = 240; x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x / np.abs(x).max()
def puff(r, d, low, high):
    """Air through a mouth: in is high and thin, out is low and falls."""
    n = int(d * SR); u = np.linspace(0, 1, n); y = bp(r.standard_normal(n + 4000), low, high)[2000:2000 + n] + .5 * bp(r.standard_normal(n + 4000), low * 2.2, high * 1.6)[2000:2000 + n]; return y / np.abs(y).max() * np.sin(np.pi * u ** .6) ** 1.5
def beg(t, v, k, pace, r, air=.12):
    # Fear is a tone and a half higher and does not hold still, and there is air in every word.
    x = say(t, v, k + 1.5, 1.22 * pace); n = len(x); q = np.arange(n) / SR; x = x * (1 - .11 * (1 + np.sin(2 * np.pi * (6.3 + r.random()) * q + r.random() * 6)) / 2)
    env = S.sosfiltfilt(S.butter(1, 18, fs=SR, output='sos'), np.abs(x)); x = x + air * env * bp(r.standard_normal(n), 1400, 6500) / .5
    left = max(0, 1.42 - n / SR); inn, out = min(.24, left * .5), min(.3, left * .5)
    return np.concatenate([.2 * puff(r, inn, 900, 3600) if inn > .08 else [], x, .24 * puff(r, out, 450, 2200) if out > .08 else []])
def argue(parts, c, i, pace):
    # The second one does not wait until the first has finished breathing.
    out = np.zeros(0)
    for j, (w, t) in enumerate(parts): x = say(t, *WHO[c][(i + w) % 3], (1.02 if j else .96) * pace) * (1 if w else .85); out = np.concatenate([out, np.zeros(int((.16 if j == 1 else .1) * SR)) if j else [], x])
    return out
def main(again, n=0):
  for id in again or shorts():
    if os.path.exists(OUT + id + '.wav') and not again: continue
    c, kind, i = id.split('.'); i = int(i[:-1]); pace = .88 if again else 1; r = np.random.default_rng(zlib.crc32(id.encode()))
    x = beg(BEG[c][i], *OWN.get(id, WHO[c][i % 3]), pace, r) if kind == 'beg' else argue(ARGUE[c][i], c, i, pace); sf.write(OUT + id + '.wav', x * .9 / np.abs(x).max(), SR); n += 1; print(id, round(len(x) / SR, 2), flush=True)
  print(n, 'spoken')
if __name__ == '__main__': main(sys.argv[1:])
