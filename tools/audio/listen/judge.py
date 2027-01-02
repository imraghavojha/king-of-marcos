"""Offline audition copies only. Run from project root with numpy, soundfile and scipy.

Use a new subdirectory for each listener, e.g. judge.py controls player2.
For a custom draw, put a JSON array in the run folder as <tag>-input.json.
Each row has key, text, team and paths relative to the shared sound folder.
Run 'draw player2 <tag>', hear the numbered files, then write <tag>-calls.txt
with one letter and reason per row ('- reason' for no winner). Run
'decide player2 <tag>' to reveal only this round. Never replace a live ledger.
"""
import csv
import json
from pathlib import Path
import random
import sys

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

ROOT = Path.home() / '.t3/king-of-marcos-assets/sound'
NOW = ROOT / 'now'
OUT = ROOT / 'judge'
RATE = 24000


def table(name):
    with (NOW / (name + '.tsv')).open() as f:
        return list(csv.DictReader(f, delimiter='\t'))


def save(name, data):
    (OUT / name).write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')


def read(path):
    x, rate = sf.read(path, always_2d=True)
    return resample_poly(x.mean(axis=1), RATE, rate)


def render(name, clips, gap=.55):
    parts = [np.zeros(RATE // 8)]
    for x in clips:
        parts.extend([x, np.zeros(round(RATE * gap))])
    y = np.concatenate(parts)
    sf.write(OUT / (name + '.wav'), y / max(1., np.max(abs(y)) * 1.05), RATE)


def controls():
    if (OUT / 'key.json').exists():
        raise ValueError('This listener already has a control draw')
    rng = random.SystemRandom()
    boys = ['aadin', 'mohit', 'dhruv', 'raghav']
    def word(who, what):
        x = read(NOW / 'voice' / f'line.{who}.{what}.ogg')
        return x * (.48 / max(abs(x)))
    def sequence(*items):
        return np.concatenate([np.r_[x, np.zeros(3300)] for x in items])

    truth = {}
    for test in ('end', 'seam', 'speaker', 'word', 'same', 'gain', 'alias', 'stress'):
        order = [False, True] * 3
        rng.shuffle(order)
        truth[test] = order
        clips = []
        for i, bad in enumerate(order):
            j = i % 3
            who = boys[j]
            a, b, c = [word(who, w) for w in ('three', 'five', 'nope')]
            if test == 'end':
                x = word(who, 'five')
                end = np.where(abs(x) > .012)[0][-1]
                if bad:
                    x = x[:end - (1800, 2700, 3600)[j]]
            elif test == 'seam':
                x = read(NOW / 'music' / 'candle.0.all.wav')[RATE*j:RATE*(j+1)]
                x = x * (.35 / max(abs(x)))
                x[:500] *= np.linspace(0, 1, 500)
                x[-500:] *= np.linspace(1, 0, 500)
                x = np.tile(x, 2)
                if bad:
                    x[RATE:RATE+6] += (.24, .5, .8)[j]
            elif test == 'speaker':
                x = sequence(a, word(boys[j+1], 'five') if bad else b, c)
            elif test == 'word':
                x = sequence(a, c if bad else b, c)
            elif test == 'same':
                x = sequence(a, a if bad else word(boys[j+1], 'three'))
            elif test == 'gain':
                x = sequence(b, b * (10**.15 if bad else 1))
            elif test == 'alias':
                x = sequence(a, b, c)
                if bad:
                    step = (4, 5, 6)[j]
                    x = np.repeat(x[::step], step)
            else:
                # Model misplaced contrastive emphasis with a level accent.
                # Prompt "Three, five, yes?" Correction should land on NOPE.
                x = sequence(a, b * (1.8 if bad else .45), c * (.45 if bad else 1.8))
            clips.append(x)
        render(test, clips)
    save('key.json', truth)


def baseline():
    rng = random.Random(20270101)
    voices = table('voice')
    def normalized(s):
        return s.replace('’', "'").replace("\\'", "'").replace('…', '...')
    groups = {}
    for mission in sorted(Path('content/missions').glob('[0-9]*')):
        src = normalized('\n'.join(f.read_text() for f in mission.glob('*.ts')))
        groups[mission.name] = [r for r in voices if r['key'].startswith('line.')
                                and len(r['text']) >= 10 and normalized(r['text']) in src]
    seen = set()
    sample = []
    for group, pool in list(groups.items()) + [
        ('ambient', [r for r in voices if r['key'].startswith('calm:')]),
        ('calls', [r for r in voices if r['key'].startswith(('player:', 'v:')) and r['text']]),
        ('other', [r for r in voices if r['key'].startswith('line.') and
                   not any(r in g for g in groups.values())])]:
        n = {'ambient': 5, 'calls': 5, 'other': 12}.get(group, 8)
        bucket = {}
        for r in pool:
            if r['key'] not in seen:
                who = r['key'].split('.')[1] if r['key'].startswith('line.') else r['key'].split('.')[0]
                bucket.setdefault(who, []).append(r)
        for _ in range(n):
            who = rng.choice(sorted(bucket))
            line = rng.choice(bucket[who])
            bucket[who].remove(line)
            if not bucket[who]:
                del bucket[who]
            seen.add(line['key'])
            sample.append(dict(line, group=group, speaker=who))
    assert len(seen) == 150
    save('sample.json', sample)
    for i in range(15):
        render(f'v{i+1}', [read(NOW / 'voice' / r['file']) for r in sample[i*10:i*10+10]])
    for i, r in enumerate(table('music')):
        stem = f"{r['cue']}.{r['section']}"
        render(f'm{i+1}', [read(NOW / 'music' / (stem + '.all.wav'))], 0)


def measurements(x):
    """Measure the audition signal before matching. Include a 50 ms energy trace."""
    def db(n):
        return round(float(20 * np.log10(max(n, 1e-9))), 2)
    power = np.square(x)
    trace = [db(np.sqrt(power[i:i+1200].mean())) for i in range(0, len(x), 1200)]
    return dict(seconds=len(x)/RATE, peak_dbfs=db(max(abs(x))),
                rms_dbfs=db(np.sqrt(power.mean())), frame_dbfs=trace)


def audition(tag, groups):
    """Use a fresh tag. Each group has a key, text and a list of paths under sound/."""
    if (OUT / (tag + '-map.json')).exists():
        raise ValueError('tag used')
    rng = random.SystemRandom()
    rng.shuffle(groups)
    guide = []
    for number, group in enumerate(groups, 1):
        rng.shuffle(group['paths'])
        xs = [read(ROOT / path) for path in group['paths']]
        group['levels'] = [measurements(x) for x in xs]
        group['identical'] = [[i, j] for i, a in enumerate(xs)
                              for j, b in enumerate(xs[:i]) if np.array_equal(a, b)]
        # Apply one constant gain per file. Do not compress the performance.
        matched = [x * 10**((-22-level['rms_dbfs'])/20)
                   for x, level in zip(xs, group['levels'])]
        render(f'{tag}{number}', matched, .4)
        guide.append((number, len(xs), group['text']))
    save(tag + '-map.json', groups)
    save(tag + '-guide.json', guide)


def retained(tag):
    inventory = {r['key']:r for r in table('voice')}
    seen = {path for p in OUT.glob('keep*-map.json') for g in json.loads(p.read_text())
            for path in g['paths']}
    groups = []
    for manifest in sorted((ROOT / 'directors').glob('m*/manifest.json')):
        for row in json.loads(manifest.read_text())['lines']:
            if row.get('status') == 'deferred' or (row.get('current') or {}).get('decision') != 'keep':
                continue
            item = inventory.get(row['key'])
            if item is None:
                continue
            path = 'now/voice/' + item['file']
            if path in seen:
                continue
            seen.add(path)
            groups.append(dict(key=row['key'], team=manifest.parent.name, text=item['text'],
                               paths=[path]))
    if groups:
        audition(tag, groups)
    print(len(groups))


def draw(tag):
    audition(tag, json.loads((OUT / (tag + '-input.json')).read_text()))


def decide(tag):
    """Reveal a saved vote without modifying the main review files."""
    rows = json.loads((OUT / (tag + '-map.json')).read_text())
    calls = (OUT / (tag + '-calls.txt')).read_text().splitlines()
    if len(rows) != len(calls):
        raise ValueError('Expected a vote for every group')
    results = []
    for row, call in zip(rows, calls):
        choice, why = call.split(' ', 1)
        if choice not in ['-'] + list('ABCDEFGHIJKLMNOPQRSTUVWXYZ'[:len(row['paths'])]) or not why.strip():
            raise ValueError('Expected an available letter or - followed by a reason')
        results.append(dict(key=row['key'], team=row['team'], text=row['text'],
                            paths=row['paths'], selected=None if choice == '-' else
                            row['paths'][ord(choice)-65], reason=why))
    save(tag + '-results.json', results)
    print(sum(r['selected'] is not None for r in results), 'winners in', len(results), 'groups')


if __name__ == '__main__':
    from argparse import ArgumentParser

    actions = {'controls': controls, 'baseline': baseline, 'draw': draw,
               'retained': retained, 'decide': decide}
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=actions)
    parser.add_argument('listener')
    parser.add_argument('tag', nargs='?')
    args = parser.parse_args()
    if bool(args.tag) != (args.action in ('draw', 'retained', 'decide')):
        parser.error('Only draw, retained and decide require a tag')
    if not all(name.replace('-', '').isalnum() for name in (args.listener, args.tag or 'x')):
        parser.error('Use letters, numbers and hyphens for run names')
    OUT = OUT / args.listener
    OUT.mkdir(exist_ok=True, parents=True)
    actions[args.action](*([args.tag] if args.tag else []))
