"""Render the score to stems. Usage: python music/render.py [cue ...]"""
import os, sys, json, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from concurrent.futures import ProcessPoolExecutor
from lib.dsp import *
OUT = os.path.join(WORK, 'music')

def one(a):
    from music import cues
    cue, i = a; t = time.time(); s = cues.CUES[cue][0](i); st_ = s.done(); mix = sum(st_.values())
    for k, v in st_.items(): save(f'{OUT}/{cue}/{i}.{k}.wav', v * .25, subtype='FLOAT')
    q = lambda x: round(float(loudness(x)), 2)
    d = dict(cue=cue, i=i, bpm=s.bpm, beats=s.beats, bars=s.bars, len=s.len, lufs=q(mix), stems={k: q(v) for k, v in st_.items()}, peak=round(truepeak(mix), 2), t=round(time.time() - t, 1))
    json.dump(d, open(f'{OUT}/{cue}/{i}.json', 'w')); return d

if __name__ == '__main__':
    from music import cues
    names = sys.argv[1:] or list(cues.CUES); jobs = [(c, i) for c in names for i in range(cues.CUES[c][1])]; [os.makedirs(f'{OUT}/{c}', exist_ok=True) for c in names]
    with ProcessPoolExecutor(int(os.environ.get('JOBS', 6))) as ex:
        F = {ex.submit(one, j): j for j in jobs}
        from concurrent.futures import as_completed
        for f in as_completed(F):
            try: d = f.result(); print(f"{d['cue']}{d['i']} {d['len']:.1f}s lufs {d['lufs']} {d['stems']} {d['t']}s", flush=True)
            except BaseException as e: print('FAIL', F[f], repr(e), flush=True)
