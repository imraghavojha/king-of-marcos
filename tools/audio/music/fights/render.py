"""PYTHONPATH=tools/audio python -m music.fights.render [cue ...]

Deliver float WAVs at quarter scale, like music/render.py. Also build private
Opus banks for listening. The installed game and sample cache are read-only.
"""
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from lib.dsp import SR, bp, db, loudness, todb
from .players import BAR, ROOT, STEMS
from .score import ROOTS, score

MUSIC = ROOT / 'music'
PACK = ROOT / 'pack'
CHECK = ROOT / 'listen'
TARGET = dict(approach=-26, combat=-19, chase=-19, captains=-20, champion=-19,
              herald=-21, archivist=-25, king=-19, stadium=-20)
LONG = ('combat','chase')
KBPS = dict(bed=52, pulse=76, lead=76, power=68)
TIERS = ('medium-high','low')


def master(channels, target):
    # A single gain envelope on all four faders preserves the attack when opened together.
    mix = sum(channels.values())
    gain = db(target-loudness(mix))
    peaks = abs(mix).max(axis=1)
    for x in channels.values():
        peaks = np.maximum(peaks,abs(x).max(axis=1))
    ceiling = .78/np.maximum(maximum_filter1d(peaks,2401),1e-6)
    gain = uniform_filter1d(np.minimum(gain,ceiling),1601)[:,None]
    for x in channels.values():
        x *= gain


def pieces(x, count):
    if count == 1:
        return [x]
    # Complementary 18 ms fades over the same recording. The second part
    # begins on the bar line. Do not double the room at the internal splice.
    n = round(10*BAR*SR)
    w = round(.018*SR)
    first, second = x[:n+w].copy(), x[n:].copy()
    fade = np.linspace(0,1,w)[:,None]
    first[-w:] *= 1-fade
    second[:w] *= fade
    return [first,second]


def meter(x):
    return round(float(loudness(x)),3)


def measure(stems):
    y = sum(stems.values())
    return dict(lufs=meter(y), peak=round(float(todb(abs(y).max())),3),
                speechBandDb=round(float(todb(np.sqrt(np.mean(bp(y,1000,4000,4)**2)/np.mean(y**2)))),2),
                stems={k:meter(v) for k,v in stems.items()})


def opus(x, rate):
    cmd = ['ffmpeg','-nostdin','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
           '-c:a','libopus','-b:a',f'{rate}k','-map_metadata','-1','-fflags','+bitexact','-f','ogg','-']
    return subprocess.run(cmd,input=x.astype('<f4',copy=False).tobytes(),capture_output=True,check=True).stdout


def merged(stems):
    return {'bed':stems['bed']+stems['lead'], 'power':stems['pulse']+stems['power']}


def write_piece(cue, index, stems, bars, banks, players):
    duration = bars*BAR
    stats = dict(cue=cue,i=index,bpm=72,beats=4,bars=bars,len=duration,**measure(stems))
    stats['sectionPlayers'] = {k:sorted(v) for k,v in players.items()}
    row = dict(len=round(duration,6),bar=round(BAR,6),full={},low={})
    if cue in LONG:
        row['ordered'] = stats['ordered'] = True
    folder = MUSIC / cue
    folder.mkdir(parents=True,exist_ok=True)
    for layer, x in stems.items():
        sf.write(folder/f'{index}.{layer}.wav',x*.25,SR,subtype='FLOAT')
    (folder/f'{index}.json').write_text(json.dumps(stats,indent=2,allow_nan=False)+'\n')
    for tier, parts, key in zip(TIERS, (stems,merged(stems)), ('full','low')):
        for stem, x in parts.items():
            data = opus(x,KBPS[stem] if key=='full' else 44)
            row[key][stem] = [len(banks[tier]),len(data)]
            banks[tier].extend(data)
    print(cue,index,stats['lufs'],stats['peak'],stats['speechBandDb'],flush=True)
    return row


def render(cue):
    banks = {k:bytearray() for k in TIERS}
    rows = []
    count = 2 if cue in LONG else 1
    for section in range(len(ROOTS[cue])):
        desk = score(cue,section)
        stems = {k:desk.mix(k) for k in STEMS}
        master(stems,TARGET[cue])
        cuts = [pieces(x,count) for x in stems.values()]
        for j, chunk in enumerate(zip(*cuts)):
            rows.append(write_piece(cue,section*count+j,dict(zip(STEMS,chunk)),desk.bars//count,banks,desk.players))
        del desk, stems, chunk, cuts
    for tier, blob in banks.items():
        (PACK/tier).mkdir(parents=True,exist_ok=True)
        path = PACK/tier/f'{cue}.bin'
        tmp = path.with_suffix('.part')
        tmp.write_bytes(blob)
        tmp.replace(path)
    (MUSIC/cue/'bank.json').write_text(json.dumps(rows,indent=2)+'\n')


def install_private():
    # Link untouched files from the build, never the other way round.
    source = Path('assets/built/audio').resolve()
    manifest = json.loads((source/'sounds.json').read_text())
    for p in MUSIC.glob('*/bank.json'):
        manifest['music'][p.parent.name] = json.loads(p.read_text())
    for p in source.glob('**/*.bin'):
        path = PACK / p.relative_to(source)
        if not path.exists():
            path.parent.mkdir(parents=True,exist_ok=True)
            path.symlink_to(p)
    tmp = PACK/'sounds.part'
    tmp.write_text(json.dumps(manifest,separators=(',',':')))
    tmp.replace(PACK/'sounds.json')


if __name__ == '__main__':
    for cue in sys.argv[1:] or ROOTS:
        render(cue)
    install_private()
