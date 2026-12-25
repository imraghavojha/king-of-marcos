"""Generate the host's voices with Chatterbox Multilingual (MIT) from synthetic Kokoro (Apache 2.0) reference speakers.
No real person's voice is copied. Run with the voice environment: python voice/generate.py [lines [FILE with ids]|again id ...]"""
import os, sys, time, zlib, json, warnings
warnings.filterwarnings('ignore'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf, librosa, torch, torchaudio
from lines import ARMY, ENGLISH, SPECIAL, PLAYER
import script
C = os.path.expanduser(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')); REF = C + '/voice/ref/'; OUT = C + '/voice/raw/'; os.makedirs(OUT, exist_ok=True)
SPK = {'pilgrims': [('im_nicola', 0), ('pm_alex', 1.5), ('bm_lewis', -1), ('em_alex', 2.5)], 'boar': [('am_onyx', -2), ('am_fenrir', 0), ('bm_george', -1.5), ('am_adam', -1)],
 'orsola': [('bm_daniel', 0), ('em_santa', 1), ('am_liam', 1), ('pm_santa', .5)], 'guild': [('im_nicola', -2.5), ('pm_santa', -1.5), ('am_echo', -1), ('em_alex', 0)], 'household': [('bm_george', 0), ('bm_fable', -1), ('am_michael', -1.5)]}
PLAY = {'raghav': ('am_michael', .5), 'aadin': ('am_puck', 0), 'dhruv': ('am_liam', -.5), 'mohit': ('am_eric', 0)}
def ref(v, k):
    f = f'{REF}{v}_{k}.wav'
    if not os.path.exists(f): x, r = sf.read(REF + v + '.wav'); sf.write(f, librosa.effects.pitch_shift(x.astype(np.float32), sr=r, n_steps=k) if k else x, r)
    return f
jobs = []
for c, (lang, d) in ARMY.items():
    for kind, (ts, _) in d.items():
        for i, t in enumerate(ts):
            for j in range(1 if kind in ('pray', 'work', 'order', 'rally', 'calm', 'wait', 'heard', 'taunt') else 2): jobs.append((f'{c}.{kind}.{i}{j}', 'en' if kind in ENGLISH else lang, t, SPK[c][(i + j * 2 + len(kind)) % len(SPK[c])], {'pray': .45, 'calm': .4, 'wait': .55, 'heard': .5}.get(kind, .95)))
for k, (lang, ts, _) in SPECIAL.items(): jobs += [(f'{k}.{i}', lang, t, (('im_nicola', -1) if 'whisper' in k or 'surgeon' in k else ('am_onyx', 0) if 'looter' in k else ('bm_daniel', -1)), .35 if 'whisper' in k or 'surgeon' in k else .9) for i, t in enumerate(ts)]
pl = [(f'player.{p}.{k}.{i}', 'en', t, s, .75) for p, s in PLAY.items() for k, ts in PLAYER.items() for i, t in enumerate(ts)]
CALLED = script.called()
spoken = [(id, 'en', script.spelled(t), ('late', 0) if w == 'phone' and id not in script.OTHER else script.cast(id, w)[:2], .75 if id in CALLED else script.cast(id, w)[2]) for id, (w, t) in script.lines().items()]
if __name__ == '__main__':
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    dev = 'mps' if torch.backends.mps.is_available() else 'cuda' if torch.cuda.is_available() else 'cpu'; _l = torch.load; torch.load = lambda *a, **k: _l(*a, **{**k, 'map_location': 'cpu'})
    m = ChatterboxMultilingualTTS.from_pretrained(device=torch.device(dev)); torch.load = _l; m.t3.to(dev)
    # one take of every army line first, then the players, then second takes; mixed so that every group has something early
    late = lambda j: .4 if j[0] in CALLED or j[0].startswith('line.phone.') else .5 if j[0].startswith('line.') else 1 if j[0].startswith('player') and j[0].endswith('.0') else 3 if j[0].startswith('player') else 2 if j[0].count('.') == 2 and j[0][-1] == '1' and j[0].split('.')[0] in ARMY else 0
    if sys.argv[1:2] == ['lines']: pick = {l.strip() for l in open(sys.argv[2])} if sys.argv[2:] else None; jobs, pl = [j for j in spoken if pick is None or j[0] in pick], []
    elif sys.argv[1:2] != ['again']: jobs = jobs + spoken
    # 'again' makes a fresh take of clips that check.py threw out
    if sys.argv[1:2] == ['again']: jobs, pl = [j for j in jobs + pl + spoken if j[0] in sys.argv[2:]], []; [os.path.exists(OUT + j[0] + '.wav') and os.remove(OUT + j[0] + '.wav') for j in jobs]
    salt = 0 if sys.argv[1:2] != ['again'] else int.from_bytes(os.urandom(2), 'big')
    todo = [j for j in jobs + pl if not os.path.exists(OUT + j[0] + '.wav')]; todo.sort(key=lambda j: (late(j), zlib.crc32(j[0].encode()))); print(len(todo), flush=True); n = 0
    for id, lang, t, (v, k), ex in todo:
        try:
            torch.manual_seed(zlib.crc32(id.encode()) + salt); at = time.time(); w = m.generate(t, language_id=lang, audio_prompt_path=ref(v, k), exaggeration=ex, cfg_weight=.35 if ex > .6 else .5, temperature=.8); torchaudio.save(OUT + id + '.wav', w.cpu(), m.sr); n += 1; print(f'{n}/{len(todo)}', id, round(w.shape[-1] / m.sr, 2), f's, made in {time.time() - at:.0f}', flush=True)
        except Exception as e: print('FAIL', id, repr(e)[:200], flush=True)
