#!/usr/bin/env python3
"""Does the index of a sound pack fit its files? soundpack.py <.../assets/built/audio> [...]
Every piece must begin with OggS at its offset, lie inside its file, and the last one must end at the file's end. Exit 1 if not."""
import collections, json, os, sys
red = 0
for root in sys.argv[1:]:
    m = json.load(open(f'{root}/sounds.json')); files = collections.defaultdict(list)
    for tier, fold in (('full', 'medium-high'), ('low', 'low')):
        for cue, secs in m['music'].items():
            for i, s in enumerate(secs):
                for stem, (at, n) in s.get(tier, {}).items(): files[f'{fold}/{cue}.bin'].append((at, n, f'{cue} {i} {stem}'))
    for name, x in m['sfx'].items():
        for i, v in enumerate(x['v']): files['sfx.bin'].append((v[0], v[1], f'{name} {i}'))
    for name, x in m.get('voice', {}).items(): files['voice.bin'].append((x['v'][0], x['v'][1], name))
    total = bad = 0; lines = []
    for file, parts in sorted(files.items()):
        p = f'{root}/{file}'
        if not os.path.exists(p): lines.append(f'  NO FILE {file}'); bad += len(parts); continue
        size = os.path.getsize(p); wrong = []
        with open(p, 'rb') as f:
            for at, n, what in parts:
                total += 1; f.seek(at)
                if f.read(4) != b'OggS' or at + n > size: wrong.append(what)
        end = max(a + n for a, n, _ in parts); bad += len(wrong)
        if wrong or end != size: lines.append(f'  {file}: {len(wrong)} of {len(parts)} wrong, index ends at {end}, file has {size}  {wrong[:3]}')
    print(('RED  ' if bad or lines else 'GREEN'), root, f'{total} pieces, {bad} wrong'); print('\n'.join(lines)) if lines else None
    red |= bool(bad or lines)
sys.exit(red)
