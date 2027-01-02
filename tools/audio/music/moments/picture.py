"""Rebuild the short review cuts. Use lab films with their original film.json.
The mix is music only, on the event clock of each particular playthrough.
It models the spot gains, without game-bus ducking, asset or output latency.
"""
import json
import subprocess as sp
import sys

import numpy as np
import soundfile as sf

from players import ROOT, RATE, METER, db

# (source clip, cue origin in that clip, time to hand back control of music,
#  spot levels: bed/pulse/lead/power, impact picture time and evidence)
OFF = -100
CUTS = {
    'trestle': ('trestle',1.37,11.97,
        [(0,0,-2,OFF,OFF),(3.4,-3,0,0,OFF),(7.8,-5,OFF,-6,OFF)],
        [(4.77,'trestle gives','The lane rolls away and chains whip up beside the cab. Editorial match to the abrupt pitch of the road.')]),
    'stageFall-mock': ('death',7.17,10.67,[(0,0,OFF,OFF,-4)],
        [(10.37,'last step','He plants his foot against the light. Music cuts before the blade, with the whole fall in silence.')]),
    'stageFall': ('mast',3.135,22.91,[(0,0,-5,OFF,0)],
        [(6.33,'mast head','Fire leaps up behind the shield. The shield hides the foot of the mast.')]),
    'cables': ('cables',3.48,23.08,
        [(0,-3,OFF,OFF,OFF),(4.6,-3,OFF,OFF,-2),(9,-9,OFF,OFF,-4),(15,-6,-3,0,OFF)],
        [(13.17,'drum catches','The hook throws smoke and the view jerks up.'),
         (20.53,'brake','The load begins braking above the street. The camera pitches forward.')]),
    'outGlass': ('ride',3.11,20.21,
        [(0,0,0,-3,OFF),(7.8,-2,0,0,-2),(10.8,0,-2,OFF,-2),(13.6,0,OFF,OFF,OFF)],
        [(17.70,'water','A white splash comes up on the right of the mount.'),
         (18.73,'glass','The leading horse breaks the far pane beyond the pool.')]),
    'sunRun': ('ride',20.21,24.81,[(0,0,OFF,0,OFF),(2.6,-3,0,0,OFF)],
        [(20.57,'sunlight','First clear exterior frame beyond the window.')]),
    'kerb': ('garage',3.182,20.749,
        [(0,0,0,OFF,-3),(12.10,-4,OFF,OFF,-6)],
        [(8.18,'second storey','The second ramp gives way to the next lane. The camera pivots round the truck bed.')]),
    'flight': ('garage',20.749,26.081,[(0,0,OFF,0,OFF)],
        [(25.47,'landing','First sparks at the right rear, and lowest camera height before rebound at 6.50.')]),
    'airPocket': ('airPocket',3.010,31.15,
        [(0,-3,OFF,0,OFF),(6.72,-2,-3,-5,OFF),(13.13,0,OFF,-5,-3),(24.14,OFF,OFF,-5,-5)],
        [(12.61,'barge','Room meets the moored boat. STRIKES is 9.6 after gives. The moving roof obscures contact.')]),
    'backwash': ('backwash',3.495,27.25,
        [(0,0,-5,OFF,OFF),(.28,0,0,-5,-3),(10.33,-5,OFF,0,OFF)],
        [(13.50,'wave over the wall','First foreground debris covers the shields. The camera goes under immediately afterwards.')]),
    'eightBelow': ('eightBelow',3.447,21.31,[(0,-2,0,-2,-4)],
        [(7.25,'last tilt','Last jolt of the tipping floor, 11.1 minus 7.3 seconds after slides. Camera looking down the gap.')]),
    'nearEnd': ('nearEnd',2.903,35.34,
        [(0,0,OFF,OFF,OFF),(4.63,-2,0,-2,-3),(30.03,-3,OFF,OFF,OFF)],
        [(4.80,'ram','Keep reaches the roof parapet 1.9 s after rams. The foreground gun flashes too.')]),
    'breach': ('breach',3.585,14.31,[(0,0,-3,OFF,OFF),(4.39,0,0,-3,0)],
        [(7.98,'crush','Front ranks bunch up at the rubble. First frame of crush, not a single weapon collision.')]),
    'turns': ('turns',2.309,9.71,[(0,0,0,0,0)],
        [(9.57,'tower lands','First contact of the burning top with the road, before it breaks apart.')]),
}


def command(*args):
    return sp.check_output(list(map(str, args)))


def mix(cue, length, origin, cut, levels, old=False):
    n = round(length*RATE)
    y = np.zeros((n,2), 'float32')
    meta = json.loads((ROOT/'music'/cue/'0.json').read_text())
    start = round(origin*RATE)
    t = np.arange(n-start) / RATE
    for i, part in enumerate(('bed','pulse','lead','power')):
        src = ROOT/'music'/cue/f'0.{part}.wav'
        if old:
            src = ROOT.parent/'now'/'music'/f'{cue}.0.{part}.wav'
        if not src.exists():
            if old or part not in meta['stems']:
                continue
            raise FileNotFoundError(src)
        x, rate = sf.read(src, frames=len(t), dtype='float32', always_2d=True)
        assert rate == RATE
        dt, gains = [0], [db(levels[0][i+1])]
        for change in levels[1:]:
            dt.extend([change[0], change[0]+.09])
            gains.extend([gains[-1], db(change[i+1])])
        scale = 1 if old else 4
        y[start:start+len(x)] += (x * scale) * np.interp(t[:len(x)],dt,gains)[:,None]
    y[start:] *= np.clip((cut-origin+.075-t)/.075,0,1)[:,None]
    return y, meta


# Use a short preroll on both halves of a continuous action.
WINDOW = {'kerb':(0,21.4), 'flight':(19,30.5), 'outGlass':(0,20.7), 'sunRun':(18.5,25.65)}


def render(cue):
    clip, origin, cut, steps, hits = CUTS[cue]
    source = ROOT/'source'/f'{clip}.mp4'
    out = ROOT/'films'/f'{cue}.mp4'
    out.parent.mkdir(exist_ok=True)
    length = float(command('ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',source))
    start, end = WINDOW.get(cue,(0,length))
    if not 0 <= start < origin < cut <= end <= length + .01:
        raise ValueError((cue, start, origin, cut, end, length))
    score = cue.split('-')[0]
    y, meta = mix(score,length,origin,cut,steps)
    y = y[round(start*RATE):round(end*RATE)]
    video = ['-c:v','copy'] if cue not in WINDOW else ['-c:v','libx264','-threads','2','-preset','veryfast','-crf','20']
    # Compare AAC redecoded from this very film with the visible event. An
    # attack must be found in the sum. MIDI timestamps do not certify sync.
    sp.run(['ffmpeg','-y','-v','error','-ss',str(start),'-t',str(end-start),'-i',str(source),'-f','f32le','-ar',str(RATE),'-ac','2',
            '-i','pipe:0','-map','0:v:0','-map','1:a:0',*video,'-c:a','aac','-b:a','192k',
            '-movflags','+faststart',str(out)], input=y.tobytes(), check=True)
    pcm = np.frombuffer(command('ffmpeg','-v','error','-i',out,'-map','0:a:0','-ar',RATE,'-ac',2,
                                '-f','f32le','-'),dtype='<f4').reshape(-1,2)
    # Largest energy increase in a 600 ms search window, 5 ms hops.
    energy = np.mean(pcm[:len(pcm)//240*240].reshape(-1,480)**2,axis=1)
    rms = np.sqrt(np.convolve(energy,[.5,.5],mode='same'))
    flux = rms[3:] - rms[:-3]
    measured = []
    for t, label, what in hits:
        t -= start
        f = round(t*30)
        lo, hi = round((t-.30)*200),round((t+.30)*200)
        j = lo + int(np.argmax(flux[lo:hi]))
        onset = (j+2)/200
        delta = round(onset-f/30,4)
        measured.append(dict(event=label,picture=what,frame30=f,picture_s=round(f/30,4),
                             score_s=onset,delta_s=delta,level_change=round(float(flux[j]),5)))
    info = json.loads(source.with_suffix('.json').read_text())
    result = dict(cue=score,film=str(out.relative_to(ROOT)),source=info['report'],build=info['build'],
                  trim_s=info['offset']+start,start_s=round(origin-start,4),cut_s=round(cut-start,4),length_s=end-start,
                  measured=measured,film_lufs=round(float(METER.integrated_loudness(pcm)),2))
    out.with_suffix('.json').write_text(json.dumps(result,indent=2)+'\n')
    print(cue, result['film_lufs'], [(x['event'],x['delta_s'],x['level_change']) for x in measured], flush=True)


if __name__ == '__main__':
    for cue in sys.argv[1:] or CUTS:
        render(cue)
