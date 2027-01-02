"""Collect independent shuffle passes and explicit direction notes into the handoff.
Votes are one-based within a comparison, zero for no keep. For each audition,
a short note or explicit override may be recorded after unblinding.
"""
import json

from batches import DEST, SOUND, reveal, write


def read(path):
    return json.loads((DEST / path).read_text())


def decide():
    notes = read('decisions.json')
    results = []
    for batch in notes:
        name = batch['folder']
        decisions = {}
        evidence = {}
        for folder in batch['blind']:
            latest = reveal(folder)
            decisions.update(latest)
            evidence.update({k: folder + '/votes.json' for k in latest})
        for t in read(name + '/manifest.json')['takes']:
            if 'seconds' not in t:
                continue
            r = t['row']
            key = r['key']
            if key not in decisions:
                continue  # incomplete reel or still recording
            votes = decisions[key]
            assert len(votes) == 2, (key, votes)
            file = name + '/' + t['file']
            soundpath = str((DEST / file).relative_to(SOUND))
            selected = sum(v == soundpath for v in votes)
            verdict = batch['choices'].get(key)
            keep = verdict and verdict['take'] == t['take']
            if keep:
                assert selected, (key, selected)
                note = verdict['note']
            else:
                note = batch.get('reject', {}).get(key, {}).get(str(t['take']))
                if not note:
                    if selected == 1:
                        note = 'Only one pass preferred this reading. Did not hold up on repetition.'
                    elif verdict:
                        note = 'Less convincing than the chosen read. ' + verdict['note']
                    elif selected == 2:
                        note = 'Cleaner than the alternatives, but the delivery did not survive the context check.'
                    else:
                        note = batch['fallback'][r['how']]
            results.append(dict(key=key, text=r['text'], file=file, seconds=t['seconds'], take=t['take'],
                                decision='candidate' if keep else 'reject', heard=note, method=t['model'],
                                reference=t['reference'], seed=t['seed'], delivery='dry', prompt=t['prompt'],
                                blindPreferences=selected, evidence=evidence[key]))
    write('casting-decisions', results)


if __name__ == '__main__':
    decide()
