"""Speak every mission line and player callout with Kokoro on the CPU. Quick, and calm enough for short lines. finish.py uses these until generate.py has a better take.
python voice/plain.py [FILE with ids] [--part 0/4]: with --part every fourth line, so that four of these can run side by side."""
import os, sys, warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf, librosa
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
try: from kokoro import KPipeline
except ImportError: from calm import KPipeline
from script import SLOW, called, cast, lines, spelled
from lines import PLAYER
OUT = os.path.expanduser(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')) + '/voice/plain/'; os.makedirs(OUT, exist_ok=True); pipe = {}; n = 0; SHOUTED = called()
args = sys.argv[1:]; part, parts = map(int, args.pop(args.index('--part') + 1).split('/')) if '--part' in args else (0, 1); args = [a for a in args if a != '--part']
if args: pick = {l.strip() for l in open(args[0])}
# These people have their voice from an Italian or a Spaniard, but what they say is English and is read by English rules.
EAR = lambda v: 'b' if v[0] in 'bipef' else v[0]
todo = {**lines(), **{f'player.{w}.{k}.{i}': (w, t) for w in ('raghav', 'aadin', 'dhruv', 'mohit') for k, ts in PLAYER.items() for i, t in enumerate(ts)}}
for id, (who, text) in list(todo.items())[part::parts]:
    if os.path.exists(OUT + id + '.wav') or (args and id not in pick): continue
    v, k, _ = cast(id, who); p = pipe.get(EAR(v)) or pipe.setdefault(EAR(v), KPipeline(lang_code=EAR(v), repo_id='hexgrad/Kokoro-82M', device='cpu'))
    x = np.concatenate([np.asarray(a) for _, _, a in p(spelled(text), voice=v, speed=SLOW.get(who) or (1.15 if id in SHOUTED else 1.06 if id.startswith('line') else 1.22))]).astype(np.float32); sf.write(OUT + id + '.wav', librosa.effects.pitch_shift(x, sr=24000, n_steps=k) if k else x, 24000); n += 1
print(n, 'spoken')
