"""Index a complete quiet-score delivery. Keep listening decisions separate
from the renderer so a fresh recording cannot inherit an automatic pass.
"""
import argparse
import csv
import json
from pathlib import Path

if __package__:
    from .quiet_score import SCORE
else:
    from quiet_score import SCORE

ROOT = Path.home() / '.t3/king-of-marcos-assets/sound/quiet'
CREDIT = ('MAIR, St Paul’s Hall, Huddersfield, ORTF S03 by Hyunkook Lee and Connor Millns, '
          'Applied Psychoacoustics Lab, University of Huddersfield. CC BY 4.0, supplied without warranty. '
          'Resampled, trimmed, filtered and convolved with the players.')
SOURCES = [
    ('D. Smolken, Karoryfer Shinyguitar, acoustic microphone and finger lifts', 'CC0 1.0',
     'https://github.com/sfzinstruments/karoryfer.shinyguitar/tree/57243cca85277dbcc120ce17c6178032f93c80f3', 'Shinyguitar.txt'),
    ('Kamila Borowiak, Karoryfer x bigcat cello, sustained, staccato and pizzicato', 'CC0 1.0',
     'https://github.com/sfzinstruments/karoryfer-bigcat.cello/tree/6fd75fbfc1dbb3109bf26220ba1adea46188a18b', 'Cello.txt'),
    ('Versilian Studios, VCSL Knight upright and frame drum', 'CC0 1.0',
     'https://github.com/sgossner/VCSL/tree/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e', 'VCSL.md'),
    (CREDIT, 'CC BY 4.0 https://creativecommons.org/licenses/by/4.0/',
     'https://github.com/APL-Huddersfield/MAIR-Library-and-Renderer/tree/ef37a42552e6b17d94611856cbd3404e308e10f5/MainArrays/2ch_ORTF',
     'MAIR.txt'),
]


def make_manifest(partial=False):
    notes = json.loads((ROOT / 'notes.json').read_text())
    files = []
    sections = []
    pending = []
    with open(ROOT.parent / 'now/music.tsv') as f:
        wanted = [r for r in csv.DictReader(f, delimiter='\t') if r['cue'] in SCORE]
    for row in wanted:
        cue, i = row['cue'], int(row['section'])
        if partial and cue not in notes:
            continue
        key = f'{cue}.{i}'
        prefix = f'music/{cue}/{i}'
        rec = json.loads((ROOT / f'{prefix}.json').read_text())
        check = json.loads((ROOT / 'listening' / f'{cue}.json').read_text())[i]
        assert check['key'] == key
        section = dict(**rec, key=key, check=check, bar=rec['len'] / rec['bars'])
        sections.append(section)
        decision = notes[cue]
        if decision.get('pending'):
            pending.append(key)
        for stem in [*rec['stems'], 'all', 'field', 'seam']:
            if stem in ('field', 'seam'):
                name = f'listening/{key}.{stem}.wav'
                how = 'Six seconds with wet footsteps, open rain and a vocoded dialogue proxy' if stem == 'field' else 'Four seconds either side of a sample-timed restart with the release overlapping'
            else:
                name = f'{prefix}.{stem}.wav'
                how = 'All stems open at listening level' if stem == 'all' else 'Float stem at pack.py input level'
            assert (ROOT / name).is_file(), name
            files.append(dict(key=f'{key}.{stem}', cue=cue, section=i, file=name, layer=stem,
                              how=how + '. ' + decision['made'], heard=decision['heard'],
                              rejected=decision['rejected'], recommendation=decision['recommendation']))
    return dict(
        date='2027-01-01', source='948060b03', score='Four coats on the rail, shared team theme. Original variations.',
        pendingListening=pending,
        status=('Work in progress. ' if partial or pending else '') + 'Developer auditions only. Independent listener decides. No changes to the game banks.',
        credit=CREDIT,
        sources=[dict(author=a, license=b, url=c, copy='licences/' + d, accessed='2027-01-01') for a, b, c, d in SOURCES],
        format='48 kHz stereo. music/<cue>/<i>.json and matching float WAV stems at quarter level as in render.py. pack.py restores 12.04 dB. Never play the stems as mastered audio. The all.wav files are 16-bit listening mixes. Schedule at len, overlap the extra 3.5 s. Exclude all listening files when packing.',
        tests='Seams overlap the release and a replay at len. Field files approximate the first-pass gates and use a noise-vocoded version of the existing Raghav line “Nobody move. Nobody breathe.”, rain.open and foot.wet. No recorded gameplay, no speaker playback. Heard and rejected describe the combined section, not individual stems.',
        tools=['tools/audio/music/quiet.py', 'tools/audio/music/quiet_score.py', 'tools/audio/music/quiet_check.py', 'tools/audio/music/quiet_manifest.py'],
        auditions=json.loads((ROOT / 'auditions.json').read_text()) if (ROOT / 'auditions.json').exists() else [],
        decisions=notes, sections=sections, files=files)


def save_manifest(partial=False):
    manifest = make_manifest(partial)
    temp = ROOT / 'manifest.json.tmp'
    temp.write_text(json.dumps(manifest, ensure_ascii=False, allow_nan=False, indent=2) + '\n')
    temp.replace(ROOT / 'manifest.json')
    print(len(manifest['sections']), 'sections,', len(manifest['files']), 'audio files', flush=True)


def record_render(cue):
    """Mark replacements as pending, never carry a verdict across a render."""
    if not (ROOT / 'pending.json').exists() or not (ROOT / 'notes.json').exists():
        return
    notes = json.loads((ROOT / 'notes.json').read_text())
    pending = json.loads((ROOT / 'pending.json').read_text())
    if cue not in pending:
        return
    notes[cue] = dict(pending[cue], pending=True)
    temp = ROOT / 'notes.json.tmp'
    temp.write_text(json.dumps(notes, ensure_ascii=False, indent=2) + '\n')
    temp.replace(ROOT / 'notes.json')
    save_manifest(partial=set(notes) != set(SCORE))


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--partial', action='store_true')
    save_manifest(cli.parse_args().partial)
