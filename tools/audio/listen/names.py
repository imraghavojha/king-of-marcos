"""Does every sound the engine names exist, and which mission signals are silent? python tools/audio/listen/names.py"""
import glob, json, os, re
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); src = ''.join(open(f).read() for f in glob.glob(R + '/src/client/audio/*.ts')); man = json.load(open(R + '/assets/built/audio/sounds.json'))
have = set(man['sfx']); voice = man.get('voice', {}); cues = open(R + '/src/client/audio/cues.ts').read()
C = ['pilgrims', 'boar', 'orsola', 'guild', 'lantern', 'household']; named = set(re.findall(r"['\"]([a-z]+(?:\.[a-zA-Z0-9]+)+)['\"]", src))
for q in re.findall(r"`([a-z]+\.[^`]*\$\{n\}[^`]*)`", src): named |= {q.replace('${n}', c) for c in C}
named |= set(re.findall(r"\['([a-zA-Z.]+)'(?:,|\])", cues[cues.index('const RULES'):cues.index('const CHANGES')]))
print('missing sounds:', sorted(n for n in named if n not in have and not n.startswith(('drum.lantern',)) and '.' in n or n in named and '.' not in n and n not in have and n in cues))
rules = [re.compile(x) for x in re.findall(r"\[/(.+?)/, \[", cues)]; md = open(R + '/content/missions/SIGNALS.md').read(); sig = [m for m in re.findall(r'^\| ([a-zA-Z0-9/\-]+) \|', md, re.M)]
quiet = [s for s in sig if not any(r.search(s) for r in rules)]; print(len(sig), 'signals,', len(quiet), 'without a sound of their own:'); print(' '.join(quiet))
import sys; sys.path.insert(0, R + '/tools/audio/voice'); import script
L = script.lines(); print(len(L), 'spoken lines,', sum(k in voice for k in L), 'recorded')
