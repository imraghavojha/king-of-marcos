"""Render one score sketch to a file, without opening an audio device.

Example from the project root:
    tools/heavy.sh python tools/audio/music/audition.py friends A reports/auditions
"""
import argparse
import json
import os
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
from lib.dsp import SR, db, loudness, save, truepeak
from music.marcos import SKETCHES


def audition(theme, take, directory):
    section = SKETCHES[theme](int(take == 'B'))
    stems = section.done()
    mix = sum(stems.values())
    if not 30 <= len(mix) / SR <= 60 or not np.isfinite(mix).all():
        raise ValueError('Bad length or invalid samples')
    if any(np.max(np.abs(stem)) < 1.e-7 for stem in stems.values()):
        raise ValueError('Empty part')
    # Preserve the crest of the drum, even on the louder of the two takes.
    # Compare the two arrangements at matched loudness where headroom allows.
    before, peak = loudness(mix), truepeak(mix)
    if not np.isfinite(before) or not np.isfinite(peak):
        raise ValueError('Bad level')
    gain = min(-21 - before, -2 - peak)
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / f'{theme}-{take}'
    temp = path.with_suffix('.tmp.wav')
    save(str(temp), mix * db(gain), subtype='PCM_24')
    os.replace(temp, path.with_suffix('.wav'))
    report = dict(theme=theme, take=take, bpm=section.bpm, bars=section.bars,
                  seconds=round(len(mix) / SR, 3), lufs=round(before + gain, 2),
                  dBTP=round(peak + gain, 2), layers=list(stems))
    path.with_suffix('.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report), flush=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('theme', choices=SKETCHES)
    cli.add_argument('take', choices=('A', 'B'))
    cli.add_argument('directory', type=Path)
    args = cli.parse_args()
    audition(args.theme, args.take, args.directory)
