"""The classmate on the phone in the first scene. Kokoro says each line whole, and the word that is cut off is cut inside the word.
Runs with the voice environment, before sfx/film.py. python voice/call.py"""
import json, os, warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf
from kokoro import KPipeline
OUT = os.path.expanduser(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')) + '/voice/call/'; os.makedirs(OUT, exist_ok=True); SR = 24000
# what is said, how long the scene gives it, and where it stops: the last word heard and how much of it
LINES = [("Hey. You up? Don't take thirty-five, it's stopped.", 2.0, None, 1), ("There's people walking on it. Like, hundreds of them.", 1.45, 'of', .92), ("Why are there horses on the interstate?", 1.35, 'interstate', .56)]
p = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M', device='cpu')
for i, (text, room, last, share) in enumerate(LINES):
    best = None
    for speed in np.arange(1.0, 1.75, .05):
        x, words, at = [], [], 0.0
        for r in p(text, voice='af_nova', speed=float(speed)):
            a = np.asarray(r.audio); words += [(t.text.strip().lower(), at + t.start_ts, at + t.end_ts) for t in r.tokens if t.start_ts is not None]; x.append(a); at += len(a) / SR
        x = np.concatenate(x); m = np.abs(x); start = max(0, int(np.argmax(m > m.max() * .05)) - 240)
        if last: w = [w for w in words if w[0] == last][-1]; end = int((w[1] + (w[2] - w[1]) * share) * SR)
        else: end = len(x) - int(np.argmax(m[::-1] > m.max() * .04)) + 480
        best = (x[start:end], speed)
        if end - start <= room * SR: break
    y, speed = best; sf.write(f'{OUT}{i + 1}.wav', y, SR); print(i + 1, f'{len(y) / SR:.2f} s of {room}, speed {speed:.2f}', [(w[0], round(w[1], 2), round(w[2], 2)) for w in words][-3:])
