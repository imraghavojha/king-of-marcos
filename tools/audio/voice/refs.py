"""Speak a neutral paragraph with Kokoro (Apache 2.0) voices. These synthetic speakers are the references for every other voice."""
import os, sys
import numpy as np, soundfile as sf
from kokoro import KPipeline
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from script import CAST, OTHER
REF = os.path.expanduser(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')) + '/voice/ref/'
os.makedirs(REF, exist_ok=True)
TEXT = 'The road was empty when we came down from the hill, and nobody said a word. I kept my hand on the rail and counted the lamps. There were four of them, and then there were three.'
for v in sorted({c[0] for c in [*CAST.values(), *OTHER.values()]}):
    if os.path.exists(REF + v + '.wav'): continue
    x = np.concatenate([np.asarray(a) for _, _, a in KPipeline(lang_code=v[0], repo_id='hexgrad/Kokoro-82M')(TEXT, voice=v)]); sf.write(REF + v + '.wav', x, 24000); print(v, len(x) / 24000)
# The friend on the phone has a reference of their own. The voice takes over how it was said, not only who said it.
LATE = "Yeah. No, I'm here. I'm still here. I'm sitting on the kitchen floor with the lights off, and I'm not going anywhere. You don't have to say anything. Just leave it on."
if not os.path.exists(REF + 'late.wav'):
    v, _, _ = CAST['phone']; x = np.concatenate([np.asarray(a) for _, _, a in KPipeline(lang_code=v[0], repo_id='hexgrad/Kokoro-82M')(LATE, voice=v, speed=.88)]); sf.write(REF + 'late.wav', x, 24000); print('late', len(x) / 24000)
