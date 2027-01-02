"""Prepare audition batches and assess them without revealing the winning paths in advance."""
import argparse
from pathlib import Path
import json

from sheet import DEST, SOUND, build

ORDER = 'behind down arrows grenade collapse revive reload roof horse empty'.split()


def pressed(row):
    if row['how'] != 'shouting':
        return row
    return row | dict(how='urgent', direction='Call out in a pressed voice over gunfire. ' + row['direction'])


def batch(kind):
    rows = build()
    if kind == 'round1':
        calls = [pressed(r) for r in rows if r['key'].startswith('player:')]
        primary = sorted(calls, key=lambda r: (int(r['key'].split('.')[-1]), ORDER.index(r['key'].split('.')[1])))
        # The casting tool moves friends before other parts. The phone has to wait until then.
        return primary + batch('phone')
    if kind == 'crew':
        return [pressed(r) for r in rows if r['key'].startswith('line.') and r['speaker'] != 'phone']
    if kind == 'phone':
        return [r for r in rows if r['speaker'] == 'phone']
    if kind == 'field':
        # Prioritize the hissing pleas, the broken orders and the bad tails.
        failures = {r['key'] for r in json.loads((DEST / 'current.json').read_text())
                    if r['current']['decision'] == 'reject'}
        review = json.loads((SOUND / 'judge/fight-results.json').read_text())
        accepted = {r['key'] for r in review if r['selected']}
        retake = {r['key']: r['reason'].split('. ')[-1] for r in review if not r['selected']}
        rows = [r for r in rows if r['key'].startswith(('v:', 'calm:')) and r['key'] not in accepted
                and r['speaker'] not in ('champion', 'archivist') and 'parent' not in r]
        def priority(row):
            key = row['key']
            return (0 if '.beg.' in key else 1 if key in failures else 2,
                    int(key.split('.')[-1]), key.split('.')[1])
        for row in rows:
            language = dict(de='German', fr='French', en='English', it='Italian')[row['language']]
            if row['key'] in retake:
                row['direction'] = retake[row['key']]
            row['direction'] = 'Speak in ' + language + '. ' + row['direction']
            if '.beg.' in row['key']:
                row['direction'] = 'Spoken in English, terrified and barely breathing. A fast, helpless plea at gunpoint.'
            row['alternatives'] = [dict(pace='rushed', direction='Speak in ' + language + '. ' + row['direction'])]
        return sorted(rows, key=priority)
    raise ValueError(kind)


def write(name, obj):
    tmp = DEST / (name + '.tmp')
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + '\n')
    tmp.replace(DEST / (name + '.json'))


def ballots(folder):
    """Numbers count recordings within a group, from one. Zero rejects all versions."""
    mapping = json.loads((DEST / folder / 'key.json').read_text())
    by_path = {}
    for f in DEST.glob('*/manifest.json'):
        for r in json.loads(f.read_text()).get('takes', []):
            if 'seconds' in r:
                by_path[str((f.parent / r['file']).relative_to(SOUND))] = r['row']['key']
    for r in json.loads((DEST / 'current.json').read_text()):
        by_path['now/voice/' + r['current']['file']] = r['key']
    groups = {}
    for reel, paths in mapping.items():
        current = []
        for name in paths:
            k = by_path[name]
            if not current or by_path[current[-1][0]] != k:
                current.append([])
            current[-1].append(name)
        groups[reel] = current
    return groups, by_path


def reveal(folder):
    groups, by_path = ballots(folder)
    votes = json.loads((DEST / folder / 'votes.json').read_text())
    result = {}
    for reel, lines in groups.items():
        if reel not in votes:
            continue
        if len(lines) != len(votes[reel]):
            raise ValueError((reel, len(lines), votes[reel]))
        for paths, vote in zip(lines, votes[reel]):
            key = by_path[paths[0]]
            chosen = paths[vote-1] if vote else None
            result.setdefault(key, []).append(chosen)
    for k, choices in sorted(result.items()):
        print(k, *['-' if x is None else 'old' if x.startswith('now') else Path(x).stem[:6] for x in choices])
    return result


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('name')
    p.add_argument('--reveal', action='store_true')
    args = p.parse_args()
    if args.reveal:
        write(args.name + '/revealed', reveal(args.name))
    else:
        write(args.name, batch(args.name))
