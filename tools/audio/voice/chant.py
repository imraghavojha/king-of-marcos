"""What each contingent shouts together. Every word is spoken by all the synthetic voices we have, once for each man; sfx/mass.py makes a crowd of them.
Runs with the voice environment. python voice/chant.py"""
import os, warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf
from kokoro import KPipeline
OUT = os.path.expanduser(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')) + '/voice/chant/'; os.makedirs(OUT, exist_ok=True)
WORDS = {'pilgrims': ['Deus vult!', 'Deus vult!'], 'boar': ['Hu!', 'Ho!'], 'orsola': ['Orsola!', 'Orsola!'], 'guild': ['Oh! Issa!', 'Oh! Issa!'], 'household': ['Mongiuà!', 'Mongiuà!']}
VOICES = [('i', 'im_nicola'), ('e', 'em_alex'), ('e', 'em_santa'), ('p', 'pm_alex'), ('p', 'pm_santa')]; pipe = {}
for c, ws in WORDS.items():
    for w, t in enumerate(ws):
        for l, v in VOICES:
            for k, speed in enumerate((.78, .9)):
                p = pipe.get(l) or pipe.setdefault(l, KPipeline(lang_code=l, repo_id='hexgrad/Kokoro-82M', device='cpu')); x = np.concatenate([np.asarray(r.audio) for r in p(t, voice=v, speed=speed * (1 + .05 * w))]); m = np.abs(x); a = int(np.argmax(m > m.max() * .06)); b = len(x) - int(np.argmax(m[::-1] > m.max() * .05)); sf.write(f'{OUT}{c}.{w}.{v}.{k}.wav', x[max(0, a - 120):b + 600], 24000)
print(len(os.listdir(OUT)), 'takes')
