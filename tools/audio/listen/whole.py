"""The real pack of assets/built/audio together with what the scripts that need no recordings have made on this machine (standin.py says how to run them),
so that both can be heard in one mix before the Mac packs them. Cues that lie in the music folder of the same cache replace the packed ones. python tools/audio/listen/whole.py [OUT, default reports/whole-audio]     then pass --pack OUT"""
import json, os, shutil, sys
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else R + '/reports/whole-audio'); os.environ.setdefault('KOM_AUDIO_CACHE', R + '/reports/audio-work')
sys.path.insert(0, R + '/tools/audio'); REAL = R + '/assets/built/audio'
from concurrent.futures import ThreadPoolExecutor
import pack
from pack import enc, SFX, WORK, PADL, SR, load, mono, tidy
shutil.copytree(REAL, OUT, dirs_exist_ok=True); man = json.load(open(REAL + '/sounds.json')); made = json.load(open(WORK + '/catalog.json')); parts = [open(REAL + '/sfx.bin', 'rb').read()]; at = len(parts[0])
def one(t):
    id, e, f = t; x = load(f'{SFX}/{f}', mono=not e['stereo']); x = x if e['stereo'] else mono(x); x = x if e['loop'] else tidy(x, e['bank'] != 'scene'); return id, e, enc(x, (88 if e['stereo'] else 56) if e['loop'] or len(x) > 3 * SR else 104 if e['stereo'] else 72), len(x) / SR
new = {}
with ThreadPoolExecutor(3) as ex:
    for id, e, data, d in ex.map(one, [(id, e, f) for id, e in sorted(made.items()) for f, _ in e['files']]): new.setdefault(id, dict(loop=PADL if e['loop'] else 0, v=[]))['v'].append([at, len(data), round(d, 3)]); parts.append(data); at += len(data)
print(len(man['sfx']), 'packed,', len(new), 'made here,', sum(k in man['sfx'] for k in new), 'of them already packed'); man['sfx'].update(new); 
if os.path.isdir(WORK + '/music'): pack.OUT = OUT; man['music'].update(pack.music())
open(OUT + '/sfx.bin', 'wb').write(b''.join(parts)); json.dump(man, open(OUT + '/sounds.json', 'w'))
