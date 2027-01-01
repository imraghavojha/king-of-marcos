"""Same minute, three methods. Do not apply the title mix to the listening key."""
import json
import random
import sys

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

from rail import OUT, SR, METER, frames, room, filt

REV = '19671f406d603126926c1b7e2adc169acbcade22'
MODEL = 'ACE-Music/Ace-Step1.5'
PROMPT = ('Instrumental, sparse cinematic Texas folk, cold bright December sunrise over a deserted '
          'college town under military occupation. Intimate fingerpicked steel string acoustic guitar '
          'alone, expressive eight note minor melody with a rising fifth and a tense half step, '
          'audible fret and finger noises, long pauses. A single bowed cello answers, distant '
          'marching frame drum, isolated upright piano notes. Natural room ambience, acoustic quartet, '
          'unsettling, restrained, human dynamics, ending exposed on solo guitar.')


def download():
    from abstractmusic.runtimes.acestep15.contract import REQUIRED_FILES
    from huggingface_hub import snapshot_download
    snapshot_download(MODEL, revision=REV, allow_patterns=list(REQUIRED_FILES), max_workers=2)


def model():
    from abstractmusic import MusicManager
    from abstractmusic.backends import AceStep15Backend, AceStep15BackendConfig
    from huggingface_hub import snapshot_download
    from abstractmusic.runtimes.acestep15.contract import REQUIRED_FILES
    # Match the download filter. A full-repo check would demand the unused
    # lyrics planner and auxiliary files, even with every inference file here.
    snapshot = snapshot_download(MODEL, revision=REV, local_files_only=True,
                                 allow_patterns=list(REQUIRED_FILES))
    config = AceStep15BackendConfig(model_id=snapshot, local_files_only=True, device='mps',
                                    progress=lambda *args: print(args, flush=True))
    music = MusicManager(backend=AceStep15Backend(config=config))
    a = music.generate_audio(PROMPT, instrumental=True, duration_s=60, seed=2612, bpm=72,
                             keyscale='D minor', timesignature='4')
    (OUT/'model.wav').write_bytes(a.data)
    print(a.metadata)


def collage():
    mix = np.zeros((frames(60),2), np.float32)

    def cut(k, at, begin, end, semitones, gain, pan, fade_in=.014, fade_out=.26, flip=False):
        x, rate = sf.read(OUT/'sources'/f'{k}.mp3', always_2d=True)
        x = x[round(begin*rate):round(end*rate)].mean(axis=1)
        if flip:
            x = x[::-1]
        x = resample_poly(x, 1000, round(1000*rate/SR*2**(semitones/12)))
        a = frames(at)
        x = x[:len(mix)-a]
        t = np.arange(len(x))/SR
        x *= gain * np.minimum(np.clip(t/fade_in, 0, 1),np.clip((t[-1]-t)/fade_out, 0, 1))
        mix[a:a+len(x)] += x[:,None]*np.sqrt([1-pan,1+pan])

    # The Yamaha is about 40 cents sharp. Keep the player's lopsided time.
    cut(97769,.08,0,14.5,-9.39,1,-.18,fade_out=2)
    cut(415378,5.5,9.95,13.3,-13.2,.22,.34,.84,1)
    cut(429671,13.5,0,4.73,-19,.09,.29,.26,1.2)
    cut(367533,21.5,0,2,-10,.35,.13)
    cut(97769,25.25,5.08,14.2,-2.4,.91,-.14,fade_out=1.2)
    cut(415378,28.38,3.4,6.3,-12,.17,.26,.2,.9)
    cut(429671,33.36,0,4.72,-7,.102,.19,.18,.84)
    cut(97769,37.1,0,5.09,-9.39,.82,-.22,fade_out=.8)
    cut(415378,39.8,8,13.4,-13.25,.19,.33,1.2,.74,True)
    cut(367533,45.38,0,2,-10,.27,.13)
    cut(97769,46.8,5.05,15.5,-9.39,.74,-.2,fade_out=2.55)
    cut(429671,49.25,0,1.79,-19,.081,.25,.4,1.2)
    cut(367533,55.1,0,.92,-22,.26,.07,fade_out=1.5)
    mix = room(filt(mix,39,10500), .36)
    mix[-frames(1):] *= np.linspace(1,0,frames(1))[:,None]
    sf.write(OUT/'cut.wav', mix, SR, subtype='PCM_24')


def western():
    # The finder's CC0 transfer, checked against found/pages/dreams.html.
    source = OUT.parent/'found/originals/dreams.mp3'
    mix = np.zeros((frames(60),2))
    x,rate = sf.read(source,always_2d=True)
    for at,begin,end,shift,v,attack,decay in [
            (0,0,10.05,-4,.8,.08,1.35),
            (16.4,99,108.54,-4,.65,.73,1.2),
            (28.6,6.31,10.1,-16,.39,.56,.93),
            (39.4,0,5.29,-4,.67,.32,.67),
            (46.34,99.12,109.73,-4,.74,.81,2.45)]:
        clip = x[round(begin*rate):round(end*rate)]
        y = resample_poly(clip,1000,round(1000*rate/SR*2**(shift/12)),axis=0)
        i = frames(at)
        y = y[:len(mix)-i]
        t = np.arange(len(y))/SR
        gain = v*np.clip(np.minimum(t/attack,(t[-1]-t)/decay),0,1)
        mix[i:i+len(y)] += y*gain[:,None]
    # Let the distant instrument interrupt twice. Keep the first guitar alone.
    other = sf.read(OUT/'cut.wav')[0]
    level = np.interp(np.arange(len(mix))/SR,[0,8,11,17,22,25,29,36,42,45,48,60],
                      [0,0,.73,.76,0,0,.77,1.04,.42,.65,0,0])
    mix += other*level[:,None]
    sf.write(OUT/'western.wav',mix*.79,SR,subtype='PCM_24')


def blind():
    names = ['written','model','cut']
    if (OUT.parent/'found/originals/dreams.mp3').exists():
        western()
        names.append('western')
    random.SystemRandom().shuffle(names)
    levels = {}
    for i,name in enumerate(names,1):
        x,r = sf.read(OUT/f'{name}.wav',always_2d=True)
        assert r == SR and len(x) == frames(60)
        levels[i] = (name, METER.integrated_loudness(x), abs(x).max())
    target = min([-21]+[l-20*np.log10(pk/.88) for _,l,pk in levels.values()])
    for i,(name,l,_) in levels.items():
        x,r = sf.read(OUT/f'{name}.wav',always_2d=True)
        sf.write(OUT/f'take{i}.wav', x*10**((target-l)/20), r, subtype='PCM_24')
    (OUT/'key.json').write_text(json.dumps(dict(target=target,order=levels),indent=2))


if __name__ == '__main__':
    {'download':download,'model':model,'collage':collage,'blind':blind}[sys.argv[1]]()
