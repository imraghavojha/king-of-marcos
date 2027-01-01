"""Print exact whole bars and aligned stems for both the packer and auditions."""
import json
import sys

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import resample_poly

from rail import OUT, TEMPO, TARGET, METER, SR, STEMS, Take, frames
import rail_score

# Dynamic arcs relative to the loudness of the entire cue.
ARC = dict(theme=[0,-1,.8,-.5], victory=[0,-.6,1.7,-1.7], defeat=[0,-2,1,-2],
           finale=[-3,-1,0,1.4,2,1,-4])


def render(cue, i, audition=False):
    t = Take(cue,i)
    getattr(rail_score,cue)(t)
    parts = t.finish()
    mix = sum(parts.values())
    loud = METER.integrated_loudness(mix)
    gain = 10**((TARGET[cue]+ARC[cue][i]-loud)/20)
    # Keep one gain across all four tracks. Catch hard picks with a linked
    # peak envelope, also heard when the low bank folds to two tracks.
    peak = np.max(abs(mix),axis=1)
    top = maximum_filter1d(peak*gain, frames(.012))
    control = uniform_filter1d(np.minimum(1,.79/np.maximum(top,.01)),frames(.01))
    for k in parts:
        parts[k] *= (gain*control)[:,None]
    mix = sum(parts.values())
    assert all(np.isfinite(v).all() and v.any() and np.max(abs(v[[0,-1]]))==0 for v in parts.values())
    loud = METER.integrated_loudness(mix)
    if audition:
        return mix
    peak_db = 20*np.log10(abs(resample_poly(mix,4,1,axis=0)).max())
    out = OUT/'music'/cue
    out.mkdir(parents=True,exist_ok=True)
    d = dict(cue=cue, i=i, bpm=t.bpm, beats=4, bars=8, len=t.q*32, lufs=round(float(loud),3),
             stems={k:round(float(METER.integrated_loudness(v)),3) for k,v in parts.items()},
             peak=round(float(peak_db),3))
    for k,v in parts.items():
        # pack.py expects render.py's -12.04 dB storage pad, removed at encode.
        sf.write(out/f'{i}.{k}.wav',v*.25,SR,subtype='FLOAT')
    (out/f'{i}.json').write_text(json.dumps(d,indent=2,allow_nan=False))
    sf.write(out/f'{i}.all.wav',mix,SR,subtype='PCM_24')
    print(cue,i,d['lufs'],d['peak'],d['stems'],flush=True)
    return mix


def trials():
    x = np.concatenate([render('theme',i,audition=True) for i in range(3)])[:frames(60)]
    x[-frames(1):] *= np.linspace(1,0,frames(1))[:,None]
    sf.write(OUT/'written.wav',x,SR,subtype='PCM_24')


def check(cue):
    pages = []
    for i,bpm in enumerate(TEMPO[cue]):
        base = OUT/'music'/cue
        mix = sf.read(base/f'{i}.all.wav')[0]
        assert len(mix) == frames(1920/bpm)
        parts = [sf.read(base/f'{i}.{k}.wav')[0]*4 for k in STEMS]
        assert np.max(np.abs(sum(parts)-mix)) < 4e-7
        assert max(abs(v).max() for v in parts+[parts[0]+parts[2],parts[1]+parts[3]]) < .96
        assert np.isfinite(mix).all()
        pages.append(mix)
    edges, nexts = [], []
    for i,x in enumerate(pages):
        for j,y in enumerate(pages):
            assert not (x[-1]-y[0]).any()
            if i==j:
                edges.append(np.concatenate((x[-frames(4):],y[:frames(4)])))
            if j==(i+1)%len(pages):
                nexts.append(np.concatenate((x[-frames(3):],y[:frames(3)])))
    for k,segments in [('seams',edges),('next',nexts)]:
        sf.write(OUT/f'{cue}.{k}.wav',np.concatenate(segments),SR)
    sf.write(OUT/f'{cue}.full.wav',np.concatenate(pages),SR,subtype='PCM_24')
    if cue == 'theme':
        sf.write(OUT/'theme.wav',pages[0],SR,subtype='PCM_24')


if __name__ == '__main__':
    for name in sys.argv[1:]:
        if name=='trial':
            trials()
        elif name=='check':
            for cue in TEMPO:
                check(cue)
        else:
            for i in range(len(TEMPO[name])):
                render(name,i)
            check(name)
