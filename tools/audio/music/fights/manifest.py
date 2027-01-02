"""Write the handoff using actual file metadata and the listener's notes."""
import json
from pathlib import Path
from .render import ROOT, MUSIC, PACK, CHECK, ROOTS, LONG, STEMS, SR, BAR, TIERS


def read(path):
    return json.loads(path.read_text())


def manifest(notes):
    records = []
    cues = {}
    credits = read(Path(__file__).with_name('credits.json'))
    for entry in credits:
        assert (ROOT/entry['copy']).exists()
    for cue, scores in ROOTS.items():
        rows = read(MUSIC/cue/'bank.json')
        count = 2 if cue in LONG else 1
        assert len(rows)==len(scores)*count
        checks = read(CHECK/f'{cue}.levels.json')
        assert len(checks)==len(rows)*18
        cues[cue] = {**notes[cue], 'sections':len(scores), 'seconds':round(sum(x['len'] for x in rows),4),
                     'bank':f'music/{cue}/bank.json', 'levels':f'listen/{cue}.levels.json',
                     'maxDecodedSubsetPeak':max(r[3] for r in checks)}
        if cue in LONG:
            assert cues[cue]['seconds']>=300 and all(x['ordered'] for x in rows)
        for number,row in enumerate(rows):
            meta = read(MUSIC/cue/f'{number}.json')
            assert meta['bars']*round(BAR*SR)==round(row['len']*SR)
            for stem in STEMS:
                path = MUSIC/cue/f'{number}.{stem}.wav'
                assert path.stat().st_size>0
                records.append(dict(key=f'{cue}.{number}.{stem}',cue=cue,file=str(path.relative_to(ROOT)),
                    section=number//count,part=number%count,stem=stem,lufs=meta['stems'][stem],
                    bar=row['bar'],seconds=row['len'],players=meta['sectionPlayers'][stem],
                    method='score.py, hands.py and players.py, rendered by render.py',
                    heard=notes[cue]['heard'],rejected=notes[cue]['rejected']))
        for tier in TIERS:
            path = PACK/tier/f'{cue}.bin'
            assert not path.is_symlink() and path.stat().st_size>0
            records.append(dict(key=f'{cue}.{tier}',cue=cue,file=str(path.relative_to(ROOT)),
                                method='Opus, offsets in '+cues[cue]['bank'],
                                heard=notes[cue]['heard'],rejected=notes[cue]['rejected']))
    out = dict(date='2027-01-01',creditDate='2027-01-01',composer='King of Marcos sound team',
               build=notes['build'],state=notes['state'],evidence=notes['evidence'],
               method='Original D minor score, 72 BPM, 4/4. Shared phrase in PALETTE.md. Sampled instruments with MAIR ORTF room.',
               install='Use bank.json for each cue, both corresponding .bin files only. Preserve ordered on combat and chase. WAV masters are at quarter scale. Do not copy private links.',
               credits=credits,cues=cues,files=records)
    (ROOT/'manifest.json').write_text(json.dumps(out,indent=2,ensure_ascii=False,allow_nan=False)+'\n')


if __name__=='__main__':
    manifest(read(ROOT/'notes.json'))
