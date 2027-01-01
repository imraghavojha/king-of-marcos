"""Check stereo WAVs, sync and the inventory. Keep review notes with their takes."""
import json
import os
import shutil
import struct
from pathlib import Path

ROOT = Path(os.environ.get('MOMENTS', '~/.t3/king-of-marcos-assets/sound/moments')).expanduser()
HERE = Path(__file__).parent
CREDITS = [
    dict(instrument='Shinyguitar, acoustic microphone, lifts and body taps', author='D. Smolken, Karoryfer Samples',
         url='https://github.com/sfzinstruments/karoryfer.shinyguitar', licence='CC0 1.0', copy='licences/Shinyguitar'),
    dict(instrument='Karoryfer x bigcat cello, bowed, short bows and pizzicato', author='Kamila Borowiak, Karoryfer Lecolds and bigcat instruments',
         url='https://github.com/sfzinstruments/karoryfer-bigcat.cello', licence='CC0 1.0', copy='licences/Cello'),
    dict(instrument='Knight upright and frame drums, Versilian Community Sample Library', author='Versilian Studios LLC',
         url='https://github.com/sgossner/VCSL', licence='CC0 1.0', copy='licences/VCSL.md'),
    dict(instrument="MAIR, St Paul's Hall, Huddersfield, Main ORTF S03, FL and FR. Time aligned, direct path attenuated, filtered, shortened and convolved with the instruments.",
         author='Hyunkook Lee and Connor Millns', licence='CC BY 4.0', copy='licences/MAIR',
         terms='https://creativecommons.org/licenses/by/4.0/',
         url='https://github.com/APL-Huddersfield/MAIR-Library-and-Renderer/tree/ef37a42552e6b17d94611856cbd3404e308e10f5/MainArrays/2ch_ORTF')
]
METHOD = ('Original variations of Four coats on the rail, D minor and D major, 72 bpm. '
          'Single recorded takes with separate bow direction, plucks, release samples, hand-timed taps and a real stereo room. '
          'Music only, no generated voices or borrowed tracks. See tools/audio/music/moments for part writing and rendering.')
LIMIT = ('Developer audition. MP4s show music only at the spot levels, with no voices, effects, adaptive ducking or buffer latency. '
         'Each cut uses a particular playthrough. Frame times inferred from a step or obscured contact are identified. '
         'Player-controlled timing in the installed game has not been tested. Independent listening remains open.')


def wave(path, expected, fmt):
    with path.open('rb') as f:
        head = f.read(12)
        assert head[:4] == b'RIFF' and head[8:] == b'WAVE', path
        align = 0
        while True:
            key, size = struct.unpack('<4sI', f.read(8))
            if key == b'data':
                assert align and size == expected*align and f.tell()+size <= path.stat().st_size, path
                return
            if key == b'fmt ':
                code, ch, rate, _, align, bits = struct.unpack('<HHIIHH',f.read(16))
                assert (code,ch,rate,bits) == (fmt,2,48000,24 if fmt==1 else 32), path
                size -= 16
            f.seek(size + size%2,1)


def build():
    plan = (HERE/'PLAN.md').read_text()
    notes = json.loads((HERE/'listening.json').read_text())
    items, files = [], []
    assert len(notes)==13
    for section in plan.split('\n## ')[1:]:
        header, content = section.split('\n\n',1)
        mission, cue, signal = header.split(' · ')
        music = ROOT/'music'/cue
        info = json.loads((music/'0.json').read_text())
        assert info['cue']==cue and info['peak']<0
        plan_text, old = content.strip().split('\n\nOld take — ')
        films = []
        for name in ([cue, cue+'-mock'] if cue=='stageFall' else [cue]):
            film = json.loads((ROOT/'films'/(name+'.json')).read_text())
            assert film['cue']==cue and (ROOT/film['film']).stat().st_size>10000
            for event in film['measured']:
                assert abs(event['delta_s']) <= .1 and event['level_change']>.0001, (cue, event)
            films.append(film)
        rejected = [{'take':f'now/music/{cue}.0.all.wav','reason':old}]
        if cue in ('airPocket','backwash','eightBelow'):
            rejected.append(dict(take='first orchestration', reason='The bowed layer masked the quieter line. Preferred the 5 dB reduction in a shuffled audition.'))
        if cue=='outGlass':
            rejected.append(dict(take='open stroke before the pool',reason='It spent the loud palm behind the doorway, with nothing to answer the spray.'))
        if cue=='sunRun':
            rejected.append(dict(take='no breath before the exit',reason='The first note arrived inside and the piano came too late for the change of light.'))
        if cue=='flight':
            rejected.append(dict(take='first landing drum',reason='At the game gain the decoded sums peaked at 1.011 on low and 1.026 on full. Reduced weight and softened the first 9 ms.'))
            rejected.append(dict(take='paper timing',reason='The first sparks were about 0.6 seconds later than the predicted wheel contact.'))
        data = dict(key=cue,mission=mission,cue=cue,trigger=signal,plan=plan_text,heard=notes[cue],
                    rejected=rejected,how=METHOD,section=info,films=films)
        bank = ROOT/'check/audio'/(cue+'.json')
        if bank.exists():
            data['bank_check']=json.loads(bank.read_text())
            assert all(tier['peak']<1 for tier in data['bank_check'].values()), (cue, data['bank_check'])
        items.append(data)
        for part in [*info['stems'],'all']:
            path = music/f'0.{part}.wav'
            wave(path,round(48000*(info['len']+3.5)),1 if part=='all' else 3)
            files.append(dict(key=f'{cue}.0.{part}',cue=cue,path=str(path.relative_to(ROOT)),
                              use='listening' if part=='all' else 'pack',details=cue))
        files.append(dict(key=f'{cue}.0',cue=cue,path=f'music/{cue}/0.json',use='pack metadata',details=cue))
        for film in films:
            files.append(dict(key=Path(film['film']).stem+'.film',cue=cue,path=film['film'],use='review',details=cue))
            files.append(dict(key=Path(film['film']).stem+'.sync',cue=cue,path=film['film'][:-3]+'json',use='measurements',details=cue))
    assert set(notes)=={x['cue'] for x in items}
    assert len(items)==13 and sum(len(item['films']) for item in items)==14
    for credit in CREDITS:
        assert (ROOT/credit['copy']).is_file()
    for path in files:
        assert (ROOT/path['path']).is_file()
    assert len(files)==len({x['key'] for x in files})
    manifest = dict(date='2027-01-01',status='Developer tested. Independent listening pending.',palette='PALETTE.md',title='Four coats on the rail — mission moments',limits=LIMIT,
                    credits=CREDITS,method=METHOD,files=files,cues=items,
                    timing='30 fps, frame numbers start at zero. Largest 15 ms energy rise at 5 ms hops in decoded AAC within 300 ms either side of the spotted frame. Positive delta means late.',
                    packing='Use music/<cue>/0.json and only its named stem WAVs with pack.py. Float stereo stems carry the normal quarter gain. 0.all.wav is a 24-bit audition only. Each stem includes the 3.5 s tail.')
    shutil.copyfile(HERE/'PLAN.md',ROOT/'PLAN.md')
    (ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
    print(len(items),'cues',len(files),'files. Largest offset',
          max(abs(e['delta_s']) for item in items for f in item['films'] for e in f['measured']))


if __name__=='__main__':
    build()
