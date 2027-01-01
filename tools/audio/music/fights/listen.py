"""Listen to decoded assets in the order used on the field.

One reel per cue with all full-bank fader subsets and the three low-bank
subsets, another with joins, another with the same crowd and shots. These
last overlays test masking only. For the director itself use recording.mjs.
"""
from io import BytesIO
import json
from pathlib import Path
import subprocess
import sys
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from .render import MUSIC, CHECK, PACK, TIERS, LONG, ROOTS, SR, BAR

DRY = Path('reports/fights/dry')
WINDOW = int(2.5*SR)
MASKS = [1,2,4,8,3,5,9,6,10,12,7,11,13,14,15]


def decode(blob, entry):
    start, size = entry
    x, rate = sf.read(BytesIO(blob[start:start+size]), dtype='float32',always_2d=True)
    assert rate==SR and x.shape[1]==2 and np.isfinite(x).all()
    return x


def excerpt(x):
    # Short edge fades on the reel edits only. Leave the joins intact.
    copy = x.copy()
    ramp = np.linspace(0,1,int(.014*SR))[:,None]
    copy[:len(ramp)] *= ramp
    copy[-len(ramp):] *= ramp[::-1]
    return copy


def save(name, parts):
    x = np.concatenate(parts)
    assert abs(x).max()<1, (name,abs(x).max())
    sf.write(CHECK/f'{name}.wav',resample_poly(x,1,2,axis=0),SR//2)


def scene(name, start):
    y, rate = sf.read(DRY/f'{name}.wav', start=int(start*SR),frames=6*SR,dtype='float32')
    assert rate==SR and len(y)==6*rate
    return y


def fields():
    marks = json.loads((DRY/'01-quiet-hours.json').read_text())['log']
    shots = [v[1] for v in marks if v[0]=='play' and v[1]>=0 and v[2].startswith('gun.')]
    assert shots,'Need a recording with shots'
    duration = sf.info(DRY/'01-quiet-hours.wav').duration
    at = min(duration-6,max(0,max(shots,key=lambda t:sum(t<=s<t+4 for s in shots))-.6))
    print('Shots from',at,'s',flush=True)
    return [scene('04-new-year',9.8),scene('01-quiet-hours',at)]


def reel(cue, backgrounds):
    rows = json.loads((MUSIC/cue/'bank.json').read_text())
    joins, masks, plays, levels = [], [], [], []
    for tier, size in zip(TIERS, ('full','low')):
        blob = (PACK/tier/f'{cue}.bin').read_bytes()
        starts, ends = [], []
        for n, row in enumerate(rows):
            parts = [decode(blob,v) for v in row[size].values()]
            y = sum(parts)
            end = round(row['len']*SR)
            assert end%round(BAR*SR)==0 and len(y)>end
            starts.append(y[:2*SR])
            ends.append(y[end-2*SR:end+2*SR])
            # Measure every subset on every piece. For listening choose a
            # window containing an actual onset in every selected layer.
            for mask in (MASKS if size=='full' else [1,2,3]):
                selected = [v for j,v in enumerate(parts) if mask & (1<<j)]
                mix = sum(selected)
                peak = float(abs(mix).max())
                assert 0 < peak < 1, (cue,n,tier,mask,peak)
                levels.append([tier,n,mask,round(peak,4)])
                if n==0:
                    blocks = end//WINDOW
                    activity = np.zeros(blocks)
                    for stem in selected:
                        rms = np.sqrt((stem[:blocks*WINDOW].reshape(blocks,-1)**2).mean(1))
                        activity += np.sqrt(rms/(rms.max()+1e-8))
                    at = activity.argmax()*WINDOW
                    masks.append(excerpt(mix[at:at+WINDOW]))
            if n==0 and size=='full':
                plays += [excerpt((bg+.53*y[offset:offset+6*SR])*.69)
                          for bg,offset in zip(backgrounds,[0,4*SR])]
        for i, tail in enumerate(ends):
            # Ordered banks always go forward. Three-part banks can open
            # in either direction. Include a same-section wrap as well.
            for j in ([1] if cue in LONG else [1,-1,0]):
                cut = np.zeros((4*SR,2),'float32')
                cut[:len(tail)] += tail
                cut[2*SR:] += starts[(i+j)%len(rows)]
                joins.append(excerpt(cut*.84))
    save(f'{cue}.joins',joins)
    save(f'{cue}.masks',masks)
    if plays:
        save(f'{cue}.field',plays)
    (CHECK/f'{cue}.levels.json').write_text(json.dumps(levels)+'\n')
    print(cue,len(joins),'joins',len(masks),'subsets heard on reel,',len(levels),'metered',flush=True)


def replay():
    """If a muted music engine has been prepared, make the dry and private tapes."""
    if not (DRY/'client/engine.ts').exists():
        return
    cmd = ['node','--experimental-strip-types','tools/audio/listen/recording.mjs']
    # Reuse the confirmed three rifle shots at 156–158 s. Keep fingerprint
    # checks on, and use the same frame range in the dry and live versions.
    film = CHECK.parent.parent/'film-with-sound/tapes/01-quiet-hours'
    if (film/'recording.json').exists():
        armed = ['--report',film,'--at','150','--seconds','24']
        subprocess.run(cmd + armed + ['--old',DRY,'--out',DRY],check=True)
    else:
        subprocess.run(cmd + ['--mission','01','--seed','1','--act','armed','--at','0',
                              '--seconds','32','--old',DRY,'--out',DRY],check=True)
        armed = ['--report',DRY/'tapes/01-quiet-hours','--at','0','--seconds','32']
    bowl = ['--report',DRY/'tapes/04-new-year','--at','0','--seconds','32']
    for window in (armed,bowl):
        subprocess.run(cmd + window + ['--pack',PACK,'--out',DRY.parent/'live'],check=True)


if __name__ == '__main__':
    CHECK.mkdir(exist_ok=True)
    errors = []
    if len(sys.argv)==1:
        try:
            replay()
        except subprocess.CalledProcessError as error:
            errors.append(str(error))
    backgrounds = []
    if (DRY/'01-quiet-hours.wav').exists():
        try:
            backgrounds = fields()
        except AssertionError as error:
            errors.append(str(error))
    for cue in sys.argv[1:] or ROOTS:
        try:
            reel(cue,backgrounds)
        except AssertionError as error:
            errors.append(f'{cue} {error}')
    if len(sys.argv)==1 and (CHECK.parent/'notes.json').exists() and all(
            (CHECK/f'{cue}.levels.json').exists() for cue in ROOTS):
        from .manifest import manifest
        notes = json.loads((CHECK.parent/'notes.json').read_text())
        if errors:
            notes['state'] += ' Replay errors: ' + ' '.join(errors)
        manifest(notes)
    if errors:
        raise SystemExit('\n'.join(errors))
