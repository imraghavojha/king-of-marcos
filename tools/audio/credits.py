"""Write tools/audio/CREDITS.md: every outside recording in the game's sound, with its licence. Run after the sound builders."""
import json, os, sys, html
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sfx'))
from lib.bank import WORK, CACHE
from fsd import info, free
L = {'http://creativecommons.org/publicdomain/zero/1.0/': 'CC0 1.0', 'http://creativecommons.org/licenses/by/3.0/': 'CC BY 3.0', 'http://creativecommons.org/licenses/by/4.0/': 'CC BY 4.0'}
LIBS = [('Free Firearm Sound Effects Library', 'Ben Jaszczak and Brian Nelson', 'CC0 1.0', 'github.com/buddingmonkey/FreeFirearmsSFXLibrary', 'every gun'),
 ('Sidekick sounds, medieval library', 'blkpanfa', 'CC0 1.0', 'github.com/blkpanfa/sidekick-sounds', 'blades and shields'),
 ('VSCO 2 Community Edition', 'Versilian Studios (Sam Gossner) and Ivy Audio (Simon Dalzell)', 'CC0 1.0', 'github.com/sgossner/VSCO-2-CE', 'orchestra'),
 ('Versilian Community Sample Library', 'Versilian Studios', 'CC0 1.0', 'github.com/sgossner/VCSL', 'organ, recorders, bells, drums, piano'),
 ('Shinyguitar, Emilyguitar, Meatbass, War Tuba, Horse Pulse, Cithara Barbarica, Aliexpress Erhu, bigcat cello', 'Karoryfer Samples', 'CC0 1.0', 'github.com/sfzinstruments', 'guitars, basses, low brass'),
 ('Bagpipe, World percussion', 'FreePats project', 'CC0 1.0', 'github.com/freepats', 'drones and frame drums'),
 ('VocalSet 1.0', 'Julia Wilkins, Prem Seetharaman, Alison Wahl, Bryan Pardo', 'CC BY 4.0', 'zenodo.org/records/1193957', 'the wordless choir, cut and layered'),
 ('Chatterbox Multilingual', 'Resemble AI', 'MIT', 'github.com/resemble-ai/chatterbox', 'the voices of the host and the players'),
 ('Kokoro 82M', 'hexgrad', 'Apache 2.0', 'huggingface.co/hexgrad/Kokoro-82M', 'synthetic reference speakers, and the calm voice of every line; no real person was copied'),
 ('kokoro-onnx', 'thewh1teagle', 'MIT', 'github.com/thewh1teagle/kokoro-onnx', 'the same model for machines without a graphics chip'),
 ('Whisper small.en', 'OpenAI, converted by k2-fsa (sherpa-onnx, Apache 2.0)', 'MIT', 'github.com/k2-fsa/sherpa-onnx', 'listens to the voices and throws out what it does not understand; nothing of it is in the game')]
c = json.load(open(WORK + '/catalog.json')); use = {}
for k, v in c.items():
    for s in v['src']:
        # Builders note an id before they open it, so an id with no file was tried and never used.
        if s.startswith('fsd:') and os.path.exists(f'{CACHE}/fsd/clips/{s[4:]}.wav'): use.setdefault(s[4:], []).append(k)
for k, v in json.load(open(WORK + '/cries/src.json')).items():
    for x in v: use.setdefault(x[4:], []).append('cry of ' + k.split('.')[0] if k.startswith('pain') else 'battle cry')
use = {i: sorted(set(v)) for i, v in use.items()}
bad = [i for i in use if not free(i) or info[i]['license'] not in L]
out = ['# Sound and music credits', '', 'The score was written and rendered for this game. Effects without an entry here are synthesised.', '', '## Libraries and tools', '', '| Name | By | Licence | Where | Used for |', '|---|---|---|---|---|'] + ['| ' + ' | '.join(x) + ' |' for x in LIBS]
out += ['', '## Made here', '', 'Made by our own scripts from noise and struck bodies, with no recording in them, CC0 1.0: everything in `sfx/acts.py` (hands, blades, doors, slides, water, and the big pieces that come down), `sfx/places.py` (what each mission is remembered by, and the blows of a big moment), `sfx/calls.py` (whistles, a hand bell and a horn that goes away), `sfx/scenes.py` (the film scenes), `sfx/tells.py` (what the bosses announce), `sfx/signals.py` (bells, the hall and the lake, the scoreboard, dam, wave and bridge), `sfx/detail.py` (saws, keys, seats, telephones, oars, a lift and other small things), `sfx/life.py` (snores, a chest that is carried, a small tune, a wedge, a pipe, a dryer, telephones; every tune in it was written for this game), `sfx/under.py` (one's own body under water: arms, bubbles, a chest that asks, and the first breath afterwards), `sfx/blaze.py` (a library that burns, and the bell that falls through it), `sfx/touch.py` (cracking walls, rubble, magazines, drawn guns), `sfx/siege.py` (the siege tower) and `sfx/ranks.py` (the far crowd, the ranks and their drum; the voices are computed, nobody was recorded or copied).']
out += ['', '## Single recordings', '', 'From FSD50K (Fonseca et al.), a collection of clips from freesound.org. All were edited.', '', '| Recording | By | Licence | Used in |', '|---|---|---|---|']
for i in sorted(use, key=int): v = info[i]; out.append(f"| [{html.unescape(v['title']).replace('|', '/').replace('[', '(').replace(']', ')')[:70]}](https://freesound.org/s/{i}/) | {v['uploader']} | {L.get(v['license'], '?')} | {', '.join(sorted(use[i])[:4])}{' and more' if len(use[i]) > 4 else ''} |")
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'CREDITS.md'), 'w').write('\n'.join(out) + '\n'); print(len(use), 'recordings;', 'NOT FREE: ' + str(bad) if bad else 'all licences allow use')
