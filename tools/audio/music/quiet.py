"""A desk for the quiet score. See docs/audit/sound-quiet.md for sources.

From the project root, with the audio venv and measured sample indexes:
    tools/heavy.sh python tools/audio/music/quiet.py [cue ...]
Writes only to the delivery folder. One fader moves a part of a performance,
so the pulse may be the thumb of the same hand that plays the lead.
"""
import argparse
import functools
import json
from pathlib import Path
import sys
import zlib

import numpy as np
import soundfile as sf
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lib.dsp import (SR, WORK, add, conv, db, fade, hp, load, loudness, lp,
                     peak, rms, shelf, todb, truepeak, varispeed)
from music.cues import CUES
from music.sampler import I, midi
from music.quiet_score import SCORE, write

ROOT = Path.home() / '.t3/king-of-marcos-assets/sound/quiet'
GUITAR = Path(I) / 'karoryfer.shinyguitar/Samples/acoustic'
CELLO = Path(I) / 'karoryfer-bigcat.cello/Samples'
SKIN = Path(I) / 'VCSL/Membranophones/Struck Membranophones/Frame Drum'


@functools.cache
def index(player):
    # The existing index contains the measured pitch, including the cello's
    # octave convention. A missing index must never trigger a cache write.
    with open(Path(WORK) / 'index' / f'{player}.json') as f:
        return json.load(f)


@functools.lru_cache(96)
def recorded(path):
    return load(str(path), mono=True, dur=8)


@functools.cache
def room():
    pair = np.stack([load(str(ROOT / 'room' / f'M0{i}_S03_F{side}.wav'))
                     for i, side in enumerate('LR', 1)], axis=1)
    # Discard the direct sound, retain the difference in arrival times.
    pair = pair[np.argmax(abs(pair[:, 0])) + int(.004 * SR):]
    pair = fade(lp(hp(pair, 112), 6800), .002, .25)
    return pair / np.sqrt(np.sum(pair ** 2, axis=0))


def read_note(path, duration, shift=0, scoop=0):
    x = recorded(path)
    n = min(round(duration * SR), round((len(x) - 4) / 2 ** (shift / 12)))
    if scoop:
        t = np.arange(n) / SR
        shift += scoop * np.exp(-t * 19)
    rate = 2 ** (shift / 12)
    pos = np.cumsum(rate) if scoop else np.arange(n) * rate
    return varispeed(x, pos + 1)


def weight(x, seconds):
    # A short bow and a sustained one should have a comparable body.
    # Keep the attack even on a muted note, but bound sharp finger noises.
    energy = rms(x[:round(seconds * SR)])
    return x / max(1e-6, energy, np.max(abs(x)) / 9)


class Desk:
    def __init__(self, cue, section, bpm, bars, beats=4, wet=-13):
        self.cue, self.i, self.bpm, self.bars, self.beats = cue, section, bpm, bars, beats
        self.wet = wet
        self.spb = 60 / bpm
        self.length = bars * beats * self.spb
        self.n = round(SR * (self.length + 3.5))
        self.rng = np.random.default_rng(zlib.crc32(f'{cue}/{section}'.encode()))
        self.last = {}
        self.tracks = {}
        self.used = set()
        self.events = []
        self.strokes = set()

    def choice(self, key, options):
        options = list(options)
        if not options:
            raise ValueError(f"No recorded takes for {key} in {self.cue}/{self.i}")
        pool = [p for p in options if p != self.last.get(key)] or options
        self.last[key] = pool[self.rng.integers(len(pool))]
        return self.last[key]

    def put(self, stem, t, x, level, seat):
        if stem not in self.tracks:
            self.tracks[stem] = np.zeros((self.n, 2), np.float32)
        pos = round(max(0, t) * SR)
        pan = np.sqrt([1 - seat, 1 + seat])
        for ch in range(2):
            add(self.tracks[stem][:, ch], x, pos, level * pan[ch])

    def play(self, stem, player, beat, note, length, v, slide=False):
        """v is hand pressure on a 1–100 scale. Length is in quarter notes."""
        assert 0 <= beat < self.bars * self.beats and 0 < v <= 100, (self.cue, beat, v)
        self.used.add(player)
        self.events.append((stem, player, beat, note, length, v))
        rng = self.rng
        t = max(.007, beat * self.spb + rng.normal(0, .008))
        sec = length * self.spb
        vel = v / 100
        level = .13 * vel ** 1.4 * rng.uniform(.96, 1.04)
        bow = player in ('bow', 'cut')
        seat = {'piano': .08, 'guitar': -.14, 'drum': -.08}.get(player, .15)
        if player == 'drum':
            # The hands sometimes meet. Let the weight arrive just behind
            # the fingers, with enough time to hear a flam.
            if beat in self.strokes:
                t += rng.uniform(.027, .041)
            self.strokes.add(beat)
            # Finger, palm, open and choked strokes on one frame.
            kind = {'f': 'Hand', 'p': 'HitMuted', 'o': 'Hit', 'x': 'HitMuted'}[note]
            layer = '' if note == 'f' else f'_v{2 if v < 75 else 3}'
            path = self.choice(note, sorted(SKIN.glob(f'HDrumL_{kind}{layer}_rr*.wav')))
            shift = {'f': .5, 'p': -1.2, 'o': -1.8, 'x': 1.3}[note] + rng.uniform(-.45, .45)
            if self.cue in ('stair', 'seven', 'stand', 'awayEnd'):
                shift -= 4.2 if note in ('p', 'o') else 2
                level *= .85 if note in ('p', 'o') else .58
            x = read_note(path, {'f': .22, 'p': .45, 'o': 1.7, 'x': .14}[note], shift)
            x = fade(weight(x, .18), .0003, .08)
            # The lone Hand sample is a bright skin scrape. Tuck it
            # behind the palm, especially in the scoreboard's empty gym.
            if note == 'f':
                x = lp(x, 3350)
                level *= .49
            self.put(stem, t, x, level * .86, seat)
            return

        pitch = midi(note) if isinstance(note, str) else note
        name = {'guitar': 'reso', 'piano': 'piano'}.get(player, 'celloSolo')
        data = index(name)
        layer = 1 + int(v >= 51) + int(v >= 72) + int(v >= 90)
        if player == 'piano':
            data = [s for s in data if f'vl{1 if v < 62 else 2}_' in s['p']]
        else:
            data = [s for s in data if s['v'] == layer]
        nearest = min(abs(pitch - round(s['m'])) for s in data)
        s = self.choice((player, pitch), (s for s in data if abs(pitch - round(s['m'])) == nearest))
        path = Path(I) / s['p']
        shift = pitch - s['m']
        if player in ('cut', 'pizz'):
            root, dynamic, _ = path.stem.split('_')
            # The soft Eb and Gb takes omit the underscore before the
            # round-robin number (Eb2_mp1 versus Eb2_mf_1).
            prefix = f'staccato/{root}_{dynamic}' if player == 'cut' else f'pizzcato/{root}_'
            path = self.choice(prefix, sorted(CELLO.glob(prefix + '*.wav')))
            shift = pitch - round(s['m'])
        if player != 'piano':
            shift += rng.normal(0, .019 if bow else .009)
        rel = {'guitar': .16, 'piano': .46, 'bow': .21, 'cut': .1, 'pizz': .22}[player]
        hushed = self.cue in ('library', 'water', 'dread')
        if hushed and player == 'bow':
            rel = .48
        x = read_note(path, sec + rel, shift, -.48 if slide else 0)
        x = weight(x, .48 if player == 'bow' else .28)
        if player == 'bow':
            # Articulate the first inch of bow, lean, lift the pressure,
            # keep the recorded changes in grain and pitch through the note.
            x *= np.interp(np.arange(len(x)) / len(x), [0, .13, rng.uniform(.34, .64), .88, 1],
                           [.66, .85, 1.12, .74, .42])
            if hushed:
                # Back away from the bridge. Keep the recorded bow onset
                # and let pressure fall well before the hand changes string.
                x = shelf(x, 1250, -3.5)
                x *= np.interp(np.arange(len(x)) / len(x), [0, .16, .57, .86, 1],
                               [.38, .78, .93, .42, .12])
                level *= .54 if self.cue == 'library' else .66
            t -= .042
        if player == 'guitar':
            root = path.stem.split('_')[0]
            finger = self.choice(root, sorted(GUITAR.glob(f'{root}_release_rr*_1.wav')))
            sound = fade(weight(read_note(finger, .29, shift), .08), .001, .08)
            touch = rng.uniform(.045, .115)
            if self.cue not in ('candle', 'spoon'):
                touch *= .34 if sec > 1.1 else .55
            self.put(stem, t + sec, sound, level * touch, seat)
            x = shelf(x, 2650, -5 + vel * 4)
        if player == 'piano':
            x = shelf(x, 1900, -3)
        x = fade(x, .016 if player == 'bow' else .00045, min(len(x) / SR * .54, rel))
        self.put(stem, t, x, level * (.79 if bow else 1), seat)

    def line(self, stem, player, notes, start=0, rate=1, transpose=0):
        """beat:pitch:length:pressure. Prefix a pitch with ~ for a scooped attack."""
        for token in notes.split():
            b, pitch, d, v = token.split(':')
            self.play(stem, player, start + float(b) * rate, midi(pitch.lstrip('~')) + transpose,
                      float(d) * rate, int(v), pitch.startswith('~'))

    def drum(self, stem, start, pattern, step=.25, gain=1):
        for i, stroke in enumerate(pattern):
            if stroke == '.':
                continue
            v = {'p': 61, 'x': 44, 'f': 32, 'o': 70}[stroke.lower()]
            self.play(stem, 'drum', start + i * step, stroke.lower(), 1,
                      min(100, round((v + 19 * stroke.isupper()) * gain)), False)

    def finish(self, room_db=None):
        out = {}
        for stem, x in self.tracks.items():
            dry = peak(hp(x, 38), 2450, -1.7, .85)
            reflections = conv(dry, room())[:self.n]
            wet = db(self.wet if room_db is None else room_db)
            # Calibrate to the played material. No independent normalisation
            # of stems. Ambient tails pass over the bar line in Music.begin.
            y = dry + reflections * wet * rms(dry) / max(rms(reflections), 1e-8)
            out[stem] = fade(y, .003, .7).astype(np.float32)
        return out


def protect(parts):
    """Link the faders for brief peak control, including both low-bank folds."""
    pitched = parts.get('bed', 0) + parts.get('lead', 0)
    rhythm = parts.get('pulse', 0) + parts.get('power', 0)
    peak_track = np.max(abs(pitched + rhythm), axis=1)
    for x in (*parts.values(), pitched, rhythm):
        if not np.isscalar(x):
            np.maximum(peak_track, np.max(abs(x), axis=1), out=peak_track)
    if np.max(peak_track) < .79:
        return 0
    # Advance by 4 ms and recover over 80 ms, with 2 ms round shoulders.
    left, right = round(.006 * SR), round(.082 * SR)
    window = ndimage.maximum_filter1d(peak_track, left + right + 1, origin=(right - left) // 2)
    level = ndimage.uniform_filter1d(.79 / np.maximum(.79, window), round(.004 * SR))
    for x in parts.values():
        x *= level[:, None]
    return round(float(-todb(np.min(level))), 3)


def make_desk(cue, i):
    bpm, bars, beats, wet = SCORE[cue]
    if cue == 'seven' and i == 2:
        bars = 16
    return Desk(cue, i, bpm, bars, beats, wet)


def render(cue, out):
    count, target = CUES[cue][1:]
    folder = out / cue
    folder.mkdir(parents=True, exist_ok=True)
    sections = []
    for i in range(count):
        desk = make_desk(cue, i)
        write(desk)
        stems = desk.finish()
        mix = sum(stems.values())
        assert np.isfinite(mix).all()
        rec = dict(cue=cue, i=i, bpm=desk.bpm, beats=desk.beats, bars=desk.bars,
                   len=desk.length, lufs=float(loudness(mix)), peak=truepeak(mix),
                   stems={k: float(loudness(x)) for k, x in stems.items()},
                   players=sorted(desk.used), notes=len(desk.events))
        for stem, x in stems.items():
            sf.write(folder / f'{i}.{stem}.wav', x, SR, subtype='FLOAT')
        sections.append(rec)
    # Use one gain for the cue and preserve the differences between sections.
    gain = target - float(todb(np.sqrt(np.mean([db(s['lufs']) ** 2 for s in sections]))))
    for rec in sections:
        i = rec['i']
        parts = {k: load(str(folder / f'{i}.{k}.wav')) * db(gain) for k in rec['stems']}
        rec['reduction'] = protect(parts)
        for k, x in parts.items():
            # Match render.py. Pack.py restores 12.04 dB after cue matching.
            sf.write(folder / f'{i}.{k}.wav', x * .25, SR, subtype='FLOAT')
            rec['stems'][k] = round(float(loudness(x)), 3) if rec['reduction'] else round(rec['stems'][k] + gain, 3)
        if rec['reduction']:
            rec['lufs'] = round(float(loudness(sum(parts.values()))), 3)
            rec['peak'] = round(truepeak(sum(parts.values())), 3)
        else:
            for k in ('lufs', 'peak'):
                rec[k] = round(rec[k] + gain, 3)
        (folder / f'{i}.json').write_text(json.dumps(rec, indent=2, allow_nan=False) + '\n')
        print(cue, i, rec['lufs'], rec['peak'], rec['stems'], flush=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('cues', nargs='*')
    cli.add_argument('--out', type=Path, default=ROOT / 'music')
    args = cli.parse_args()
    for name in args.cues or SCORE:
        render(name, args.out)
        if args.out == ROOT / 'music':
            from music.quiet_check import check
            check([name])
            from music.quiet_manifest import record_render
            record_render(name)
