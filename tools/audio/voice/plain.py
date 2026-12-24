"""Speak every mission line and player callout with Kokoro on the CPU. Quick, and calm enough for short lines. finish.py uses these until generate.py has a better take."""
import os, sys, warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf, librosa
from kokoro import KPipeline
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from script import SLOW, called, cast, lines, spelled
from lines import PLAYER
OUT = os.path.expanduser(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')) + '/voice/plain/'; os.makedirs(OUT, exist_ok=True); pipe = {}; n = 0; SHOUTED = called()
if sys.argv[1:]: pick = {l.strip() for l in open(sys.argv[1])}
todo = {**lines(), **{f'player.{w}.{k}.{i}': (w, t) for w in ('raghav', 'aadin', 'dhruv', 'mohit') for k, ts in PLAYER.items() for i, t in enumerate(ts)}}
for id, (who, text) in todo.items():
    if os.path.exists(OUT + id + '.wav') or (sys.argv[1:] and id not in pick): continue
    v, k, _ = cast(id, who); p = pipe.get(v[0]) or pipe.setdefault(v[0], KPipeline(lang_code=v[0], repo_id='hexgrad/Kokoro-82M', device='cpu'))
    x = np.concatenate([np.asarray(a) for _, _, a in p(spelled(text), voice=v, speed=SLOW.get(who) or (1.15 if id in SHOUTED else 1.06 if id.startswith('line') else 1.22))]).astype(np.float32); sf.write(OUT + id + '.wav', librosa.effects.pitch_shift(x, sr=24000, n_steps=k) if k else x, 24000); n += 1
print(n, 'spoken')
