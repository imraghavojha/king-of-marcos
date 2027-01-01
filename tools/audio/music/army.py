"""Original, positional army calls. python army.py <folder with sources/samples.json and its WAVs>
Mono by design. The listener moves around each emitter, including the answering horn.
Requires numpy, scipy, soundfile. Nothing plays through the sound card.
"""
from pathlib import Path
import hashlib
import json
import sys

import numpy as np
import scipy.signal as signal
import soundfile as sf

ROOT = Path(sys.argv[1])
SR = 48000
SOURCES = json.loads((ROOT / 'sources/samples.json').read_text())
rng = np.random.default_rng(1531)
pieces = []
used = set()
dry = np.zeros(SR * 22)


def strike(name, at, volume, rate=1., length=None, attack=.002, release=.075, bend=0., offset=0.):
    """Keep the pickup. A breath may bend into the note and lose pressure on release."""
    path = ROOT / 'sources' / (name + '.wav')
    if path.name not in used:
        assert hashlib.sha256(path.read_bytes()).hexdigest() == SOURCES[path.name]['sha256']
        used.add(path.name)
    data, sr = sf.read(path, always_2d=True)
    x = data.mean(axis=1)
    start = max(0, np.argmax(abs(x) > .035 * abs(x).max()) - int(.025 * sr)) + int(offset * sr)
    n = min(int((len(x) - start) * SR / (sr * rate)), int((length or 8) * SR))
    t = np.arange(n) / SR
    end = n / SR - t
    ratio = rate * (1 - bend * (np.exp(-t / .043) + .38 * np.exp(-end / .09)))
    y = np.interp(start + np.cumsum(ratio * sr / SR), np.arange(len(x)), x)
    y /= max(1e-6, abs(y).max())
    if length:
        y *= .89 + .11 * np.sin(np.pi * t / length)
    y *= np.sin(np.minimum(1, np.minimum(t / attack, end / release)) * np.pi / 2) ** 2
    i = round(at * SR)
    dry[i:i+n] += y * volume


def finish(key, place, cue, seconds, room='open', cutoff=9500):
    # Early returns from one bank or a hard wall, then a diffuse, darker tail.
    delay, rt, wet = {'open': (.094, .61, .13), 'river': (.179, 1.25, .19),
                      'stone': (.037, 2.86, .55), 'stand': (.066, 1.4, .33)}[room]
    t = np.arange(int(rt * SR)) / SR
    ir = rng.normal(size=len(t)) * np.exp(-6.91 * t / rt) * np.minimum(t / .035, 1)
    ir /= np.linalg.norm(ir)
    for d, gain in [(0, .6), (.021, -.31), (.084, .35), (.152, .17)]:
        ir[int(d * SR)] += gain
    n, lead = round(seconds * SR), round(delay * SR)
    x = dry[:n].copy()
    x[lead:] += wet * signal.fftconvolve(x, signal.sosfilt(
        signal.butter(2, 3600, fs=SR, output='sos'), ir))[:n-lead]
    x = signal.sosfilt(signal.butter(2, [40, cutoff], fs=SR, btype='bandpass', output='sos'), x)
    x[-4800:] *= np.linspace(1, 0, 4800)
    x *= min(.72 / abs(x).max(), .095 / np.sqrt(np.mean(x*x)))
    sf.write(ROOT / (key + '.wav'), x, SR, subtype='PCM_24')
    sf.write(ROOT / (key + '.ogg'), x, SR, subtype='VORBIS')
    pieces.append(dict(key=key, place=place, cue=cue, seconds=seconds, space=room, sources=sorted(used),
                       files=[key + '.wav', key + '.ogg']))
    dry.fill(0)
    used.clear()


def drum(at, level, hand, muted=False, rope=False):
    v, r = (3 if level > .72 else 2), 1 + hand % 2
    name = f'RopeSnare_low_ns_Main_vl{v}_rr{r}' if rope else f'HDrumL_Hit{"Muted" if muted else ""}_v{v}_rr{r}_Sum'
    strike(name, at, level, rng.uniform(.975, 1.025), attack=.0001)


# One moving source. The right hand is late on the weak foot. The column checks its pace once.
for i, step in enumerate([.04, .626, 1.179, 1.772, 2.30, 2.873, 3.417, 3.978, 4.517,
                          5.094, 5.677, 6.284, 6.932, 7.529, 8.109, 8.676, 9.217]):
    drum(step, [.99, .38, .68, .48][i % 4] * rng.uniform(.88, 1), i, i % 2)
    if i in [2, 6, 7, 11, 15]:
        drum(step + (.29 if i != 11 else .41), .24, i+1, True)
    if i in [0, 4, 12, 16]:
        drum(step + .032, .42, i//4, rope=True)
finish('crossing', '01 drive • road/column', 'Follow the front rank across the lane. Fade with the last file.', 10.6)

for i, level in enumerate([1, .36, .54, .18, .95, .41, .72, .43, 1, .35, .56, .2, .88, .38, .63, .43]):
    drum(.012 + .425*i + (i % 4 != 0)*rng.uniform(-.014, .015), level, i, i % 2, i % 4 == 0)
    if i in [3, 10, 14]:
        drum(.37 + .425*i, .28, i+1, True)
finish('river-step', '07 bed • wagon drummer', 'Four 51-tick drum/beat intervals. Start once on the first beat. Stop on the turn.', 6.8, 'river')

for i, t in enumerate([.01, .104, .203, .434, .915, 1.019, 1.193, 1.69]):
    drum(t, [.55, .48, .7, .99, .49, .43, .64, 1][i], i, i in [1, 4], i in [3, 7])
finish('about-face', '07 drum • drum/turns', 'Answer the player at the big drum. The files turn back up the river.', 3.1, 'river')

for i, t in enumerate([.015, .09, .32, .51, .602, .94, 1.101, 1.229, 1.326, 1.397, 1.51, 1.79]):
    drum(t, [.9, .4, .73, .29, .43, .58, .29, .4, .55, .62, .77, 1][i], i, False, i % 3 != 1)
    if i in (0, 2, 11):
        strike(f'Clap_rr{1+i%3}', t+.063, .26)
finish('bowl', '04 The bowl • bed/drum/ring', 'From the drummers in the stand after a hit. Let the roll finish before retriggering.', 3.2, 'stand')


def horn(notes):
    for time, note, layer, length, gain, rate in notes:
        strike(f'MOHorn_sus_{note}_v{layer}_1', time, gain, rate, length, .014, min(.19, length*.32), .045)


horn([(.03, 'D2', 3, .49, .84, 1), (.51, 'A2', 3, 1.48, 1, .999),
      (2.31, 'A2', 2, .34, .74, 1.007), (2.63, 'D2', 3, 1.06, .89, .998)])
finish('east-watch', '07 bed • hut on the east bank', 'Call when the sentry sees movement. Leave space for an answer from the west.', 4.78, 'river')
horn([(.049, 'A2', 2, .66, .91, .989), (.76, 'D2', 2, .37, .67, .994),
      (1.153, 'D2', 3, 1.67, .97, .991)])
finish('west-watch', '07 bed • opposite bank near the landing', 'Start 4.38 s after east-watch if the second watch is present. Place at the far sentry.', 4.1, 'river', 3400)
horn([(.04, 'G1', 3, 1.22, .95, 1), (1.13, 'D2', 3, .416, .71, 1.01),
      (1.591, 'D2', 3, 2.19, 1, 1)])
finish('first-stone', '01 home • moment/horn', 'From the host outside the lot. One long warning before the horse bolts and the stone comes in.', 5.1, 'stand')


def pipe(notes):
    for i, (at, name, length, gain) in enumerate(notes):
        strike(f'TenRecorder_SusVib_{name}3_rr1_Main', at, gain, rng.uniform(.995, 1.004),
               length, min(.036, length*.2), min(length*.34, .13), .023, .038 if i % 3 else 0)


pipe([(.08, 'D', .96, .58), (.983, 'E', .175, .42), (1.104, 'G', .69, .66),
      (1.74, 'A', 1.03, .84), (2.713, 'G', .312, .59), (2.99, 'E', .63, .55),
      (3.56, 'D', 1.037, .52), (5.088, 'A', .74, .73), (5.793, 'B', .198, .47),
      (5.953, 'A', .334, .65), (6.26, 'G', .851, .55), (7.039, 'E', .683, .53),
      (7.68, 'C', .353, .48), (7.997, 'D', 1.61, .57)])
finish('embers', '02 line • fires', 'One piper at the cookfire during the wait. Cut the breath short when the camp notices the players.', 10.3)
pipe([(.034, 'E', .45, .46), (.459, 'G', .19, .58), (.613, 'A', .61, .74),
      (1.202, 'G', .245, .41), (1.436, 'E', .446, .6), (1.842, 'D', .7, .57),
      (2.978, 'C', .51, .42), (3.411, 'D', .29, .59), (3.674, 'E', .55, .7),
      (4.195, 'D', .215, .41), (4.39, 'C', 1.31, .42)])
for i, t in enumerate([.083, .703, 1.441, 2.083, 3.005, 3.692, 4.438]):
    drum(t, .27 if i % 2 else .44, i, True)
finish('coal-dance', '04 Below • campfire outside the bowl', 'A second piper and a hand on a skin beyond the shutters. Stop when the relay closes.', 6.62)

for i, t in enumerate([.01, .388, .771, 1.609, 1.97, 2.259, 2.56, 2.854]):
    strike('HB_1', t, .72 + .18*(i % 2), .398 + rng.uniform(-.002, .002), attack=.0001)
    strike('HB_3', t+.012, .44, .338, attack=.0001)
finish('summons', '14 forge • bell/rung', 'Bellmen at the forge call the carts. Only after they reach the bell.', 6.5, 'stand')


def sing(man, vowel, t, semitones, length, gain, lift=0.):
    base = {1: 128, 4: 131, 8: 130, 10: 129}[man]
    strike(f'm{man}_long_straight_{vowel}', t, gain, 130.81/base * 2**(semitones/12),
           length, min(.108, length*.22), min(.2, length*.33), .042, lift)


# Four men. Let the cantor set the pitch, then hold one note underneath his moving line.
for t, p, l, v in [(.04, 2, 1.38, 'u'), (1.3, 4, .63, 'o'), (1.81, 5, 1.66, 'a'),
                   (3.34, 4, .83, 'o'), (4.05, 2, 1.86, 'u'), (6.45, 0, .79, 'o'),
                   (7.11, 2, 1.25, 'a'), (8.25, 0, 1.8, 'o')]:
    sing(1, v, t, p, l, .66)
for man, entry, weight in [(8, 1.94, .66), (10, 2.09, .48), (4, 2.18, .43)]:
    for dt, v, p, length in [(0, 'o', 0, 1.63), (1.58, 'u', 0, 1.69),
                             (4.39, 'o', 0, .81), (5.09, 'a', 2 if man != 8 else 0, 1.28), (6.26, 'o', 0, 1.74)]:
        sing(man, v, entry+dt, p, length, weight, rng.uniform(0, .075))
finish('four-candles', '15 stable • chapel', 'Four voices in the chapel. Silence when the stragglers leave. No accompaniment.', 13, 'stone', 3200)

# The lead calls before the lift, the others answer on the effort, 72 ticks apart.
for i, t in enumerate([.02, 2.42, 4.82, 7.22]):
    if i != 2:
        sing(8, 'o' if i != 1 else 'u', t, [2, 0, 0, 2][i], [.34, .54, 0, .46][i], .45, .067*i)
        sing(8, 'a', t+[.258, .451, 0, .36][i], [5, 2, 0, 0][i], [.56, .38, 0, .55][i], .46, .073*i)
    else:
        sing(1, 'a', t+.085, 5, .86, .51)
    for man in [4, 8, 10]:
        sing(man, 'o' if man != 4 else 'a', t+1.113+rng.uniform(-.068, .06),
             -2 if i == 3 else 0, rng.uniform(.29, .49), .41, .051*i)
    strike(f'LogDrumLo_MedM_v{2+i%2}_rr1_Sum', t+1.274, 1.24, rng.uniform(.87, .92))
    strike(f'Clap_rr{1+i%3}', t+1.282, .56, .69)
    drum(t+1.318, .71, i, True)
    drum(t+1.89+rng.uniform(-.045, .03), .36, i+1, True)
finish('haul', '14 site • working forge', 'The foreman calls and three men pull. Align the first wooden knock with forge/hammer, 1.294 s in. Stop when forging stops.', 10, 'stand')


heard = {
    'crossing': 'Deep first foot, hollow answering skin. The little catches in tempo carry the stride.',
    'river-step': 'Darker and more regular. A faint slap comes back across the water between the strokes.',
    'about-face': 'Two short flurries and a very definite low stop. Keep separate from the marching pattern.',
    'bowl': 'Several hands converge after the first blow. A harder crack than the road drummer.',
    'east-watch': 'Climbs, leaves a breath, drops. A bright lip edge on the high note.',
    'west-watch': 'Rounder attack and a lower, longer finish. The answer is audible without the first horn underneath.',
    'first-stone': 'The low note growls at the start. Broad held final note with a short return off the buildings.',
    'embers': 'Soft, reedy, a catch on the higher turn. Space to inhale in the middle.',
    'coal-dance': 'More pointed than the lone pipe, with dull knocks under it and a low falling end.',
    'summons': 'A close bright clang with beating partials that hang on after the faster strokes.',
    'four-candles': 'One rounded voice up front, a rougher cluster joins, drops out and comes back. Long tail.',
    'haul': 'A lead and a short group effort on the wood. The vowels are still very clean for outdoor workers.'
}
rejected = {
    'four-candles': 'The high E vowel stuck out from the solo opening. Chose the darker U to O take blind.',
    'haul': 'Repeated identical lead rhythm, hardly any knock. Chose the staggered version with a wood accent blind.'
}
for piece in pieces:
    key = piece['key']
    piece.update(heard=heard[key], rejected=[rejected[key]] if key in rejected else [])
    for name in piece['files']:
        info = sf.info(ROOT / name)
        assert info.samplerate == SR and info.channels == 1 and info.frames == round(piece['seconds'] * SR)
manifest = dict(
    format='Mono 48000 Hz, PCM 24-bit WAV and Vorbis Ogg. World emitters, one-shots unless cued again.',
    made='Original phrases, struck skins, bell, tenor recorder, horn and sung vowels. Individual attacks, pitch bends, staggered entries and simulated reflections. Studio samples, not field recordings.',
    render='tools/audio/music/army.py', status='Designs only. Proposed triggers, not installed. WAV and Ogg auditioned silently. Independent review pending.',
    sources='sources/samples.json lists individual recording URLs and SHA-256. Accessed 2027-01-01.',
    credits=[
        'Versilian Studios LLC, Versilian Community Sample Library. https://github.com/sgossner/VCSL CC0 1.0. See sources/VCSL.txt.',
        'Versilian Studios and Ivy Audio, VSCO 2 Community Edition. https://github.com/sgossner/VSCO-2-CE CC0 1.0. See sources/VSCO-2-CE.txt.',
        'Wilkins, J., Seetharaman, P., Wahl, A., & Pardo, B. (2018). VocalSet: A Singing Voice Dataset. ISMIR 2018. https://zenodo.org/records/1442513 via https://github.com/mblackman/vocalset-vowel-voicebanks. CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ (sources/CC-BY-4.0.txt). Long vowels cut, repitched, layered and reverberated in four-candles and haul. Retain credit with the game.'
    ], pieces=pieces)
(ROOT / 'manifest.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
