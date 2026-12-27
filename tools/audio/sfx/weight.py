"""Original Foley for stressed structures, falling metal and small room sounds.
Build with python3 tools/audio/sfx/weight.py DIR. Writes only offset-relative SFX parts.
Requires NumPy, SciPy and ffmpeg. No recordings or internet access.
"""
from pathlib import Path
import json
import subprocess
import sys

import numpy as np
from scipy.signal import butter, sosfilt

from drips import drip, RATE


def time(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def unit(x):
    return x / (np.max(np.abs(x)) + 1e-9)


def add(out, part, at=0., level=1.):
    i = round(at * RATE)
    n = min(len(out) - i, len(part))
    if n > 0:
        out[i:i+n] += part[:n] * level


class Foley:
    def __init__(self, seed):
        self.rng = np.random.default_rng(377 + seed)

    def spray(self, duration, low, high, decay, attack=.0004):
        t = time(duration)
        noise = self.rng.standard_normal(len(t))
        band = butter(2, [low, high], btype='bandpass', fs=RATE, output='sos')
        return unit(sosfilt(band, noise) * np.minimum(t / attack, 1) * np.exp(-t / decay))

    def frame(self, duration, scale, decay):
        # Each joint of a flexing frame has several inharmonic modes. They damp at different rates.
        t = time(duration)
        out = np.zeros_like(t)
        for f in (76, 118, 166, 244, 315, 474, 613, 890, 1110, 1920, 2580, 4400):
            pitch = f * scale * self.rng.uniform(.90, 1.12)
            tail = decay * self.rng.uniform(.56, 1.25) / (1 + f / 780)
            out += np.sin(2 * np.pi * pitch * t + self.rng.uniform(0, 6.28)) * np.exp(-t / tail)
        return unit(out * np.minimum(t / .001, 1))

    def load(self, duration, weight):
        # A brief drop in pitch as the force transfers into the floor. Keep a second band for small speakers.
        t = time(duration)
        f = self.rng.uniform(38, 47) + 54 * np.exp(-t / .06)
        phase = np.cumsum(f) * (2 * np.pi / RATE)
        bed = (np.sin(phase) + .32 * np.sin(phase * 2.09)) * np.exp(-t / (.16 * weight)) * np.minimum(t / .008, 1)
        add(bed, self.spray(duration, 35, 108, .29 * weight, .027), .007, .73)
        add(bed, self.spray(duration, 92, 310, .14 * weight, .013), .011, .44)
        return unit(bed)

    def debris(self, out, start, seconds, count, level):
        # Successive shards lose energy. Late ones are small and far apart.
        for _ in range(count):
            age = self.rng.random() ** 1.8
            f = self.rng.uniform(340, 2700) * (1 + age)
            at = start + seconds * age
            g = level * self.rng.uniform(.12, 1) * (1 - .7 * age)
            add(out, self.spray(.065, f, min(12000, 3.2*f), self.rng.uniform(.002, .019)), at, g)
            if self.rng.random() < .3:
                add(out, self.frame(.09, self.rng.uniform(1.7, 4), .025), at, g * .7)

    def crush(self, large):
        length = 4.5 if large else 1.9
        out = self.load(length, 1.65 if large else 1)
        add(out, self.spray(.32, 430, 5100, .038), .018, .48)
        # The floor, the trusses and then the rest of the load, off the beat.
        for i, at in enumerate((.02, .081, .17, .32, .52, .88) if large else (.02, .12, .29)):
            off = at * self.rng.uniform(.81, 1.14)
            add(out, self.spray(1.1, 72, 540, .18, .009), off, .78 * .84**i)
            add(out, self.spray(.46, 420, 3800, .1, .006), off, .29 * .9**i)
            add(out, self.frame(.65, .8, .15), off, .23 * .88**i)
        self.debris(out, .14, length - .21, 122 if large else 42, .21)
        add(out, self.spray(length, 180, 2600, length / 5.8, .23), .04, .16)
        return out

    def flex(self, continuous=False):
        # A bolted joint sticks, slips in tiny jumps, then finds purchase.
        # Excite the steel with friction rather than sustaining a single pitch.
        r = self.rng
        t = time(8.44 if continuous else 2.6)
        out = np.zeros_like(t)
        if continuous:
            add(out, self.spray(8.44, 52, 180, 14, .09), level=.12)
            points = [.02, .95, 1.64, 2.07, 3.34, 4.61, 5.06, 6.29, 7.52]
        else:
            points = [.006, r.uniform(.45, .82), r.uniform(1.22, 1.55)]
        for i, at in enumerate(points):
            size = (r.uniform(.35, .76) if continuous else (1., .58, .28)[i])
            span = r.uniform(.45, 1.12) if continuous else r.uniform(.34, .74)
            local = time(span)
            pressure = np.sin(np.pi * local / span) ** .74
            # Several broad resonances rub against one another as the plate bends.
            rasp = np.zeros_like(local)
            for f, gain in [(103, .84), (228, .64), (365, .33), (721, .18), (1560, .10)]:
                centre = f * r.uniform(.77, 1.23)
                band = butter(2, [centre * .88, centre * 1.12], btype='bandpass', fs=RATE, output='sos')
                rasp += gain * unit(sosfilt(band, r.standard_normal(len(local))))
            chatter = np.interp(local, np.linspace(0, span, 41), r.uniform(.15, 1, 41))
            add(out, rasp * pressure * chatter, at, size)
            pos = .008
            while pos < span:
                j = min(len(pressure)-1, round(pos*RATE))
                weight = size * pressure[j] * r.uniform(.12, .52)
                add(out, self.frame(.09, r.uniform(.67, 1.09), .031), at + pos, weight)
                add(out, self.spray(.054, 420, 3100, .008), at + pos, .24 * weight)
                pos += r.uniform(.008, .047) * (.66 + pos / span)
            # The fastener seats with a small double knock. Keep headroom for an actual break.
            for dt, g in [(0, .38), (r.uniform(.022, .078), .19)]:
                add(out, self.frame(.26, r.uniform(.66, .83), .082), at + dt, size * g)
                add(out, self.spray(.27, 64, 380, .062), at + dt, size * g)
        return out

    def metal(self, crack):
        out = np.zeros_like(time(.73 if crack else 1.5))
        add(out, self.spray(.28, 240, 3600, .023), level=.83)
        add(out, self.spray(.17, 2300, 11800, .012), .004, .49)
        add(out, self.frame(.66, 1.4 if crack else .83, .11 if crack else .25), .005, .68)
        add(out, self.load(.61, .55), .012, .32 if crack else .88)
        for i in range(4):
            t = self.rng.uniform(.02, .18)
            add(out, self.frame(.4, self.rng.uniform(.8, 1.65), .074), t, .19)
            add(out, self.spray(.14, 720, 5600, .016), t, .15)
        self.debris(out, .025, .52, 15, .11)
        return out

    def board(self, kind):
        if kind == 'hits':
            out = self.crush(True)
            add(out, self.metal(False), .042, .86)
            add(out, self.metal(True), .29, .45)
            self.debris(out, .12, 2.24, 90, .28)
            return out
        length = {'brake': 3.7, 'cable': 2.1, 'jerk': 2.7, 'runs': 2.4}[kind]
        out = np.zeros_like(time(length))
        if kind == 'cable':
            # Strands part in quick succession before the free end whips back.
            for t in (0, .008, .031, .039, .053):
                add(out, self.spray(.13, 1400, 9800, .014), t, .69)
            add(out, self.frame(.62, 2.24, .164), .04, .6)
            add(out, self.spray(.49, 235, 3300, .082, .042), .089, .64)
            add(out, self.metal(False), .31, .46)
        else:
            # The brake grinds unevenly. During the slide the catches accelerate along the guide.
            fast = kind == 'runs'
            tail = length * (.94 if fast else .73)
            add(out, self.spray(length, 105, 630, tail / 2, .095), level=.45)
            add(out, self.spray(length, 610, 5900, tail / 2.6, .051), level=.24)
            for t in np.linspace(0, 1, 16 if fast else 10):
                at = tail * ((1 - (1 - t)**1.48) if fast else t**1.42)
                g = (.22 + .53*t if fast else .6 - .38*t) * self.rng.uniform(.62, 1)
                add(out, self.frame(.37, .92 + .52*t, .086), at, g)
                add(out, self.spray(.23, 370, 2800, .051), at, .68*g)
            if kind == 'jerk':
                add(out, self.load(1, .9), 0, 1)
                add(out, self.metal(True), .018, .54)
                add(out, self.spray(.9, 120, 850, .21, .26), .047, .54)
            if fast:
                # Leave the impact to the simulation's contact event.
                out *= np.clip((length - time(length)) / .58, 0, 1)
        return out

    def wash(self, seconds, loop=False):
        # Intermittent sheets of air, low turbulence and splashes, no rising sine sweeps.
        r = self.rng
        t = time(seconds)
        out = np.zeros_like(t)
        for lo, hi, step, amp in [(35, 145, .42, .48), (140, 910, .22, .8), (850, 3800, .076, .5), (3900, 9200, .041, .18)]:
            freq = np.arange(0, seconds + step, step)
            env = np.interp(t, freq, r.uniform(.18, 1, len(freq)))
            add(out, self.spray(seconds, lo, hi, seconds*9) * env, level=amp)
        for _ in range(int(seconds * 19)):
            lo = r.uniform(300, 3200)
            add(out, self.spray(.08, lo, lo * r.uniform(1.4, 3), r.uniform(.003, .03), .002),
                r.uniform(0, seconds), r.uniform(.03, .26))
        if not loop:
            return out * np.minimum(1, t/.029) * np.exp(-t/(seconds*.21))
        # Overlap the wrap once, then supply the mixer's 120 ms codec handles.
        n = int(.41 * RATE)
        fade = np.linspace(0, np.pi/2, n)
        out[:n] = out[:n]*np.sin(fade) + out[-n:]*np.cos(fade)
        p = int(.12 * RATE)
        return np.r_[out[-n-p:-n], out[:-n], out[:p]]

    def fragments(self, material, broken):
        # No tuned chirps. Wood splits along the grain, stone scatters grit, metal buckles.
        r = self.rng
        seconds = 2.1 if broken else 1.18
        wood = material == 'wood'
        out = self.load(seconds, .47 if wood else .79)
        add(out, self.spray(.27, 220 if wood else 120, 1900, .049), .004, .9)
        if material == 'metal':
            add(out, self.metal(True), .013, .86)
        for _ in range(24 if broken else 10):
            at = r.uniform(0, 1)**2 * (.7 if broken else .3)
            lo = r.uniform(520, 1560) if wood else r.uniform(165, 1100)
            level = r.uniform(.08, .65) * np.exp(-at * 3)
            add(out, self.spray(.13, lo, lo * 4, r.uniform(.003, .024)), at, level)
            if wood:
                add(out, self.frame(.11, r.uniform(.6, 1.8), .034), at, level * .57)
        if not wood:
            add(out, self.spray(seconds, 220, 4600, .4 if broken else .17, .05), .06, .33)
        self.debris(out, .07, seconds - .13, 60 if broken else 18, .22 if broken else .12)
        return out

    def hammer(self):
        out = self.frame(.57, 2.6, .25)
        add(out, self.spray(.15, 440, 4500, .042), level=.84)
        add(out, self.spray(.08, 1900, 9400, .012), .002, .43)
        add(out, self.frame(.18, 1.08, .04), .033, .37)
        return out

    def spoon(self):
        out = self.spray(.26, 1200, 5900, .026, .004)
        add(out, self.frame(.24, self.rng.uniform(3.3, 5.1), .045), .004, .69)
        if self.rng.random() < .48:
            add(out, self.spray(.085, 1500, 6300, .009), self.rng.uniform(.05, .14), .31)
        return out

    def relay(self):
        out = np.zeros_like(time(8.24))
        for i in range(20):
            at = .19 + .4*i
            add(out, self.spray(.07, 500, 4800, .004), at, .7 if i % 2 else 1)
            add(out, self.frame(.082, 1.9 if i % 2 else 2.6, .01), at + .004, .7)
            add(out, self.spray(.045, 1400, 6500, .003), at + .012, .3)
        return out


def encode(samples):
    return subprocess.check_output(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(RATE),
        '-i', '-', '-c:a', 'libopus', '-b:a', '72k', '-fflags', '+bitexact', '-f', 'ogg', '-'], input=np.asarray(samples, '<f4').tobytes())


def build(folder, only_flex=False):
    folder.mkdir(parents=True, exist_ok=True)
    entries, parts = {}, bytearray()
    def store(key, count, make, level, loop=0):
        if only_flex and key not in ('heave.creak.metal', 'heave.strain.metal'):
            return
        variants = []
        for i in range(count):
            x = np.asarray(make(i))
            # Match a short window, with headroom even for several layers hitting in one tick.
            w = RATE // 20
            p = np.cumsum(np.r_[0, x*x])
            peak = np.sqrt(np.max(p[w:] - p[:-w]) / w)
            x *= min(.71 / np.max(np.abs(x)), 10**(level / 20) / peak)
            x[-240:] *= np.linspace(1, 0, 240)
            data = encode(x)
            variants.append([len(parts), len(data), round(len(x) / RATE, 3)])
            parts.extend(data)
        entries[key] = dict(loop=loop, v=variants)
    store('drop.gutter', 9, lambda i: np.array(drip(i), dtype=float), -28)
    store('spoon', 10, lambda i: Foley(i).spoon(), -30)
    store('hazard.tick', 1, lambda i: Foley(i).relay(), -32, .12)
    for n, kind in enumerate(('brake', 'cable', 'jerk', 'runs', 'hits')):
        store('sig.board.'+kind, 2, lambda i: Foley(i + 12*n).board(kind), (-21, -17, -17, -19, -16)[n])
    store('heave.hit.metal', 5, lambda i: Foley(130+i).metal(False), -16)
    store('heave.crack.metal', 6, lambda i: Foley(160+i).metal(True), -18)
    store('moment.hit', 4, lambda i: Foley(180+i).crush(False), -15)
    store('moment.finish', 3, lambda i: Foley(220+i).crush(True), -14)
    store('swept.water', 1, lambda i: Foley(301).wash(7.2, True), -23, .12)
    store('water.rise', 3, lambda i: Foley(310+i).wash(1.25), -25)
    store('sig.water.drains', 3, lambda i: Foley(320+i).wash(3.2), -23)
    store('forge.hammer', 7, lambda i: Foley(330+i).hammer(), -22)
    for j, material in enumerate(('wood','stone','metal')):
        if material != 'metal':
            store('heave.hit.' + material, 5, lambda i: Foley(350+10*j+i).fragments(material, False), -16)
        store('heave.break.' + material, 3, lambda i: Foley(390+10*j+i).fragments(material, True), -15)
    store('heave.creak.metal', 4, lambda i: Foley(430+i).flex(), -21)
    store('heave.strain.metal', 1, lambda i: Foley(450).flex(True), -24, .12)
    (folder/'sfx.bin').write_bytes(parts)
    (folder/'parts.json').write_text(json.dumps(entries, separators=(',', ':')))
    print(len(entries), 'effects', len(parts), 'bytes')


if __name__ == '__main__':
    build(Path(sys.argv[1]), '--only-flex' in sys.argv[2:])
