"""Check a handover against actual keys, transcripts and licence evidence. Run after handoff.py."""
import csv
from collections import Counter
import json
from wave import open as wav

from sheet import DEST, SOUND, build, script


def check():
    sheet = json.loads((DEST / 'sheet.json').read_text())
    assert sheet == build()
    handoff = json.loads((DEST / 'manifest.json').read_text())
    with (SOUND / 'now/voice.tsv').open(encoding='utf8') as f:
        pack = {r['key']: r for r in csv.DictReader(f, delimiter='\t')}
    active = {r.get('parent', r['key']) for r in sheet}
    reviewed = {r['key'] for r in handoff['lines']}
    assert active <= reviewed <= pack.keys()
    assert {k for k in pack if k.startswith(('player:', 'calm:', 'v:'))} <= reviewed
    assert {k for k in pack if k.startswith(('player:', 'calm:', 'v:')) and not k.startswith('v:any.')} <= active
    assert script.called() <= active
    for file in DEST.parent.glob('m*/sheet.json'):
        overlap = active.intersection(r['key'] for r in json.loads(file.read_text()))
        assert not overlap, (file.parent.name, overlap)
    for r in sheet:
        k = r['key']
        if k.startswith(('line.', 'player:')):
            assert r['text'] == pack[k]['text'], k
        assert len({a['direction'] for a in [r, *r['alternatives']]}) == 3
        assert len({a['pace'] for a in [r, *r['alternatives']]}) > 1
        assert r['distance'] >= 0 and r['wants'] and r['situation']
    heard = {r['file'] for r in handoff['auditions'] if 'file' in r}
    for folder in ('round1', 'crew', 'field', 'close', 'begA', 'begB', 'orders2'):
        path = DEST / folder / 'manifest.json'
        if path.exists():
            raw = json.loads(path.read_text())['takes']
            pending = [t['file'] for t in raw if 'seconds' in t and folder + '/' + t['file'] not in heard]
            if pending:
                print(folder, len(pending), 'auditions awaiting decisions')
    selected = handoff['selected']
    assert selected == [r for r in handoff['auditions'] if r['decision'] == 'candidate']
    assert len({r['key'] for r in selected}) == len(selected)
    for r in selected:
        k = r['key']
        if k.startswith('v:any.'):
            assert k not in pack and not r['text']
            source = json.loads((DEST / r['evidence']).read_text())
            assert source['license'].endswith('/zero/1.0/') and source['uploader'] == r['credit']
            assert (DEST / 'licences/CC0-1.0.txt').stat().st_size > 1000
        else:
            assert k in active
            assert r['text'] == next(item['text'] for item in handoff['lines'] if item['key'] == k)
        path = (DEST / r['file']).resolve()
        assert path.is_relative_to(DEST)
        with wav(str(path)) as f:
            assert f.getnchannels() == 1 and abs(f.getnframes()/f.getframerate() - r['seconds']) < .001
    print(len(active), 'shared keys,', len(reviewed), 'listened,', len(selected), 'candidates')
    print(Counter(r['delivery'] for r in selected))


if __name__ == '__main__':
    check()
