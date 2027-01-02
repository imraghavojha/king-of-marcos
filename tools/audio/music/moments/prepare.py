"""Extract actual film windows for picture.py. Reports stay outside git."""
import json
import os
import subprocess as sp
import sys
from pathlib import Path
from players import ROOT

# Source build and time ranges are deliberately fixed. A different run needs
# a new spotting pass. R is the original game's reports, W its worktree home.
REPORTS = Path(os.environ.get('R','~/.t3/projects/kingofmarcos/reports')).expanduser()
WORKTREES = Path(os.environ.get('W','~/.t3/worktrees/kingofmarcos')).expanduser()
SOURCE = ROOT/'source'
ARCHIVE = REPORTS/'cloud/films-tonight'
LAB = {
    'airPocket':('05','20261225-135119',14,35),
    'backwash':('07','20261224-193051',20,30),
    'death':('08','20261225-014859',19,18),
    'eightBelow':('09','20261225-063918',14,25),
    'garage':('11','20270101-220524',20,31),
    'nearEnd':('13','20261224-195236',17,37),
    'cables':('14','20261225-215327',18,29),
    'ride':('15','20261231-042619',19,26),
    'breach':('16','20261225-140859',30,17),
    'turns':('16','20261225-140859',74,15),
}


def prepare(name):
    SOURCE.mkdir(parents=True,exist_ok=True)
    if name == 'trestle':
        first = 'm02-bridge-breaks-493a6982-10s.mp4'
        second = 'm02-steep-deck-493a6982-10s.mp4'
        # These adjacent ten-second cuts come from the same recorded game.
        playlist = SOURCE/'bridge.ffconcat'
        playlist.write_text(''.join(f"file '{ARCHIVE/f}'\n" for f in (first,second)))
        source = ['-f','concat','-safe','0','-i',str(playlist)]
        info = dict(mission='02-toll-road',report=f'{first} + {second}',build='493a6982')
        start, duration = 0, 14
    elif name == 'mast':
        film = 'm08-matched-9e7bad29.mp4'
        start, duration = 4, 25
        source = ['-ss',str(start),'-i',str(ARCHIVE/film)]
        info = dict(mission='08-command-performance',report=film,build='9e7bad29')
    else:
        mission, stamp, start, duration = LAB[name]
        mask = f'films/{mission}-*/{stamp}/film.json'
        candidates = [*Path('reports').glob(mask), *REPORTS.glob(mask), *WORKTREES.glob('*/reports/'+mask)]
        if not candidates:
            raise FileNotFoundError(mask)
        path = candidates[0]
        lab = json.loads(path.read_text())
        info = {k:lab.get(k,[]) for k in ('mission','report','build','steps')}
        source = ['-ss',str(start),'-i',str(path.with_name('film.mp4'))]
    hw = ['-hwaccel','videotoolbox'] if sys.platform=='darwin' else []
    sp.run(['ffmpeg','-loglevel','error','-y',*hw,*source,'-t',str(duration),
            '-vf','fps=30,scale=576:324','-an','-threads','2','-c:v','libx264','-preset',
            'veryfast','-crf','22',str(SOURCE/(name+'.mp4'))],check=True)
    (SOURCE/(name+'.json')).write_text(json.dumps(dict(info,offset=start),indent=2)+'\n')
    print(name,flush=True)


if __name__ == '__main__':
    for name in sys.argv[1:] or [*LAB,'trestle','mast']:
        prepare(name)
