"""Weight, distance and life for the mix: the body of a gun, what a place answers after a burst, hooves one at a time, harness, a horse's breath,
one's own breath, coughs, a soft ringing. Runs after guns.py (it needs the recordings of the firearm library and of FSD50K).
python sfx/distance.py [body roll hooves tack horse breath after]"""
from guns import takes
from kitbag import *
R = np.random.default_rng; k = lambda n: np.arange(int(n)) / SR
unit = lambda x: x / (np.abs(x).max() + 1e-9)

# ---------------------------------------------------------------- guns
# name: recordings, semitones, thump Hz from and to, seconds until it has gone, band
BODY = {'small': ('Walther PPQ', -5, (190, 96), .055, (85, 260)), 'rifle': ('AK-47', -6, (165, 78), .085, (75, 240)), 'shotgun': ('Model 12', -7, (140, 62), .12, (60, 220)), 'big': ('Mosin Nagant', -9, (110, 40), .19, (45, 200))}
def body():
    """What presses on the chest: 80 to 250 Hz, a few milliseconds behind the crack. From the real recordings, an octave lower than a microphone at the muzzle hears them."""
    for c, (gun, semi, (hi, lo), tau, (a, b)) in BODY.items():
        src = takes(gun, 'behind')[:4] + takes(gun, 'mid dist')[:4]; out = []
        for i in range(10):
            r = R(i * 17 + len(c)); z = mono(pitch(src[i % len(src)], semi + r.uniform(-1.2, 1.2)))[:int(.5 * SR)]; z = unit(z); t = k(len(z)); f = r.uniform(.92, 1.08)
            y = unit(bp(z, a, b * 1.6, 2)) * np.exp(-t / (tau * r.uniform(.85, 1.2))); y = y + unit(thump(hi * f, lo * f, len(z) / SR, tau * r.uniform(.8, 1.15)))[:len(z)] * .8
            # A wall of air is not a sine: a little roughness, that dies first.
            y = y + unit(bp(noise(len(z), i + 3), 110, 520, 1)) * np.exp(-t / (tau * .4)) * .28
            n = int(min(.5, tau * 5) * SR); out.append(sat(unit(y[:n]) * 1.1, 1.3))
        USED.add('firearm-library'); save_(f'gun.body.{c}', out, -12, bank='guns')

# place: seconds, gain, one-pole ceiling Hz, slaps (seconds after the last shot, gain, Hz)
ROLL = {'street': (1.9, -15, 3400, [(.0, .9, 3000), (.085, .7, 2300), (.17, .55, 1700), (.31, .34, 1200), (.52, .2, 900)]), 'open': (3.0, -18, 1500, [(.12, .5, 1300), (.46, .42, 900), (.92, .3, 650), (1.45, .18, 480)]),
        'stadium': (3.4, -16, 2400, [(.1, .6, 2200), (.29, .55, 1900), (.5, .4, 1400), (.78, .26, 1000)]), 'garage': (2.6, -14, 3200, [(.0, .9, 3000), (.05, .7, 2600)]), 'gym': (2.4, -15, 3600, [(.0, .8, 3000), (.08, .6, 2600)]),
        'library': (2.2, -17, 2800, [(.0, .7, 2600), (.1, .5, 1900)]), 'stair': (1.6, -14, 4200, [(.0, .9, 4000), (.03, .7, 3600)]), 'room': (.6, -18, 4200, [(.0, .9, 4000)])}
def roll():
    """What comes back when a gun that fires by itself stops: all its shots at once, from every wall, and further away each time."""
    far = [mono(x) for g in ('AK-47', 'SKS') for x in takes(g, 'far dist')[:4]]
    for p, (d, g, top, slaps) in ROLL.items():
        ir = space_ir(p); out = []
        for i in range(3):
            r = R(i * 7 + len(p)); y = np.zeros((int(d * SR), 2))
            for dl, gain, cut in slaps:
                for j in range(4):
                    z = unit(pitch(far[r.integers(len(far))], r.uniform(-4, -1)))[:int(.35 * SR)]; z = fade(lp(z, cut * r.uniform(.8, 1.15), 2), .004, .2); add(y, pan(unit(z), r.uniform(-.9, .9)), (dl * r.uniform(.9, 1.12) + .1 * j * r.uniform(.7, 1.2) * (dl > 0) + .012 * j) * SR, gain * (.8 ** j))
            w = np.zeros_like(y); add(w, conv(st(y[:int(.7 * SR)]), ir), 0); y = unit(y) * .55 + unit(w) * .8; t = k(len(y)); y = lp(hp(y, 45), top, 1) * np.exp(-t / (d * .3))[:, None]
            out.append(fade(y, .012, d * .4))
        USED.add('firearm-library'); save_(f'roll.{p}', out, g, bank='guns', stereo=True, win=.2)

# ---------------------------------------------------------------- horses
def hooves():
    """One hoof at a time. ride.ts sets them down in the order of the gait. Half a ton lands on each: iron rings on the road, on grass it is a drum under a blanket."""
    # Single beats of real horses: a carriage on a street, a gallop on a hard track, one on earth.
    road = ev(388391, 7, 90, thr=.22, gap=.05, maxd=.22) + ev(182504, 9, 70, thr=.25, gap=.09, maxd=.24) + ev(197212, 10, 90, thr=.2, gap=.05, maxd=.14); earth = ev(322522, 12, 45, thr=.2, gap=.06, maxd=.16) + ev(41180, 8, 45, thr=.25, gap=.08, maxd=.2)
    def shoe(i, lo, hi, t): r = R(i + 50); f = r.uniform(lo, hi); return modal([f, f * 1.51, f * 2.34, f * 3.6], [t, t * .7, t * .5, t * .3], [1, .6, .5, .3], .16, i)
    def on(kind, i):
        r = R(i * 13 + len(kind)); f = r.uniform(.9, 1.12); c = unit(pitch(road[(i * 5) % len(road)], r.uniform(-2.5, .5)))[:int(.22 * SR)]; e = unit(pitch(earth[(i * 3) % len(earth)], r.uniform(-3, .5)))[:int(.2 * SR)]
        if kind == 'road': return lay((lp(pitch(c, -2.5), 2400, 1), -5), (thump(112 * f, 48 * f, .3, .06), 0), (unit(bp(noise(int(.12 * SR), i), 60, 190, 1)) * np.exp(-k(.12 * SR) / .035), -5), (shoe(i, 1500, 2100, .012), -25, .001), (nz(.05, .009, 1400, 5200, i), -22))
        if kind == 'stone': return lay((lp(c, 4200, 1), -3), (thump(120 * f, 55 * f, .26, .048), 0), (shoe(i, 2300, 3300, .025), -19, .001), (nz(.04, .006, 2500, 9000, i), -20))
        if kind == 'wood': return lay((lp(c, 2600, 1), -4), (thump(128 * f, 88 * f, .34, .075), 0), (modal([196 * f, 318 * f, 505 * f], [.07, .05, .03], [1, .7, .4], .3, i), -4), (nz(.08, .02, 300, 1500, i), -14))
        return lay((e, -3), (thump(98 * f, 46 * f, .26, .05), 0), (nz(.16, .035, 260, 2400, i), -13, .004), (nz(.12, .05, 1500, 5200, i + 40), -25, .03))
    for kind, L, bal in (('road', -15, (-6, -2.5, -8, -11, -18)), ('stone', -15.5, (-9, -4, -6, -7, -13)), ('wood', -14.5, (-7, -2.5, -7, -14, -23)), ('grass', -15.5, (-6, -2.5, -8, -13, -21))): save_(f'hoof.{kind}', [on(kind, i) for i in range(12)], L, bank='army', bal=bal)
def tack():
    """Leather, a buckle, a bit between teeth. One for each stride."""
    ring = ev(145032, 4, 300, thr=.2, gap=.05, maxd=.3) + ev(433673, 6, 500, thr=.2, gap=.06, maxd=.2)
    def one(i): r = R(i); return lay((rustle(i, .24), -4), (lp(unit(pitch(ring[i % len(ring)], r.uniform(-7, -3))), 5200, 1), -9, r.uniform(.01, .05)), (unit(bp(noise(int(.13 * SR), i), 260, 1100, 1) * np.sin(np.pi * k(.13 * SR) / .13) ** 2), -9, r.uniform(0, .08)), (pitch(unit(ring[(i + 3) % len(ring)]), r.uniform(-9, -5)), -15, r.uniform(.09, .15)))
    save_('tack', [one(i) for i in range(12)], -25, bank='army')

# ---------------------------------------------------------------- breath
def air(x, d, up, seed, voice=0.0):
    """Breath is noise through a throat. This takes the throat of a recording, moment by moment, and blows new noise through it: as long, as high and as often as one likes, and never the same air twice."""
    n, h = 1024, 256; w = np.hanning(n); x = np.pad(x, n); M = np.array([np.abs(np.fft.rfft(x[a:a + n] * w)) for a in range(0, len(x) - n, h)])
    c = np.fft.irfft(np.log(M + 1e-6), axis=1); c[:, 26:-25] = 0; M = np.exp(np.fft.rfft(c, axis=1).real); m = max(4, int(d * SR / h) + 4)
    q = np.linspace(0, len(M) - 1, m); a = q.astype(int); f = (q - a)[:, None]; M = M[a] * (1 - f) + M[np.minimum(a + 1, len(M) - 1)] * f
    b = np.arange(n // 2 + 1); M = np.array([np.interp(b / up, b, r) for r in M]); s = noise(m * h + n, seed); y = np.zeros(m * h + n)
    for i in range(m): y[i * h:i * h + n] += np.fft.irfft(np.fft.rfft(s[i * h:i * h + n] * w) * M[i]) * w
    return unit(fade(y, .015, .05))
def cut(i, spans, lo=120): x = F(i, lo); return [x[int(max(0, a - .04) * SR):int((a + d + .06) * SR)] for a, d in spans]
def breath():
    """Three efforts, in and out by themselves, fourteen of each. Nobody hears the same one twice: body.ts chooses, and mixes them anew."""
    OUT = cut(434548, [(.39, .18), (.88, .43), (1.5, .36), (2.29, .23), (4.18, .24), (6.26, .18), (7.25, .24)]) + cut(398944, [(.3, .98)]) + cut(202271, [(.63, .66), (2.17, .46), (3.9, .44)]); IN = cut(434548, [(2.55, .17), (3.05, .21), (4.82, .23), (7.59, .25), (6.96, .19)]) + cut(394732, [(.34, 1.46)]) + cut(409743, [(.31, .24), (.91, .24), (1.49, .23)])
    #       in s, out s, brightness, level
    for e, (di, do, up, L) in {'light': (.62, .78, .92, -31), 'mid': (.46, .52, 1.0, -25), 'hard': (.33, .37, 1.08, -20)}.items():
        ins, outs = [], []
        for j in range(14):
            r = R(j * 31 + len(e)); a = IN[j % len(IN)]; b = OUT[(j * 3) % len(OUT)]
            x = air(a, di * r.uniform(.82, 1.22), up * r.uniform(.94, 1.12), j * 7 + 1); y = air(b, do * r.uniform(.8, 1.25), up * r.uniform(.88, 1.06), j * 7 + 2)
            if e == 'hard':
                # The chest pushes, and now and then the voice slips in under it.
                t = k(len(y)); y = y * (1 + .5 * np.exp(-t / .05)); f0 = r.uniform(92, 118)
                if j % 4 == 1: v = np.sin(np.cumsum(2 * np.pi * f0 * (1.12 - .25 * t / t[-1]) * (1 + .01 * lp(noise(len(t), j), 12, 1) / .02)) / SR); y = unit(y) + unit(bp(sat(v, 2.5), 180, 1500, 1) * np.exp(-t / .11) * np.minimum(1, t / .02)) * .22
            ins.append(shelf(x, 3500, r.uniform(-3, 1.5))); outs.append(shelf(y, 2500, r.uniform(-4, 0)))
        save_(f'breath.in.{e}', ins, L - 2.5, bank='core', win=.15); save_(f'breath.out.{e}', outs, L, bank='core', win=.15)
def horse():
    """At a gallop a horse breathes once with every stride, because the weight of its own gut pushes the air out. ride.ts sets it there."""
    G = cut(275388, [(.53, .46), (1.2, .44), (1.87, .43), (2.58, .39), (3.26, .59)], 90); out = []
    for i in range(12):
        r = R(i + 5); d = r.uniform(.24, .34); y = air(G[i % len(G)], d, r.uniform(.78, .92), i + 90); t = k(len(y)); flap = 1 + .45 * np.sin(2 * np.pi * r.uniform(24, 33) * t) * np.exp(-t / .12); out.append(y * flap * np.exp(-t / .16) * np.minimum(1, t / .012))
    save_('horse.breath', out, -21, bank='army', bal=(-18, -7, -4, -5.5, -11), win=.08)

# ---------------------------------------------------------------- after something enormous
def after():
    """Two ears that have had enough, and people who have dust in their throats."""
    c = cut(432377, [(1.24, .34), (3.1, .45), (4.8, .58), (7.16, .45), (8.03, .3), (12.85, .58), (15.99, .58)], 110) + cut(432380, [(2.51, .52), (3.12, .4), (5.22, .9)], 110)
    def fit(i): r = R(i + 9); q = [c[(i + j * 3) % len(c)] for j in range(1 + i % 3)]; t = 0; y = np.zeros(int(2.6 * SR)); s = r.uniform(-3.2, 1.2); [add(y, unit(pitch(x, s)), (.05 + j * .52 * r.uniform(.85, 1.2)) * SR, .85 ** j) for j, x in enumerate(q)]; return trim(y, -46, .005, .1)
    save_('cough.dust', [fit(i) for i in range(10)], -19, bank='world', win=.1)
    # Not a tone: a cluster of them that beat against each other, high and very soft, and each goes at its own time.
    n = int(8 * SR); t = k(n); y = np.zeros((n, 2)); r = R(4)
    for j, f in enumerate((3120, 3410, 3985, 4620, 5230, 6080)): p = 2 * np.pi * np.cumsum(f * (1 + .0012 * np.sin(2 * np.pi * r.uniform(.1, .5) * t))) / SR; y += pan(np.sin(p) * (1 + .3 * np.sin(2 * np.pi * r.uniform(.7, 2.3) * t + j)) * np.exp(-t / r.uniform(1.6, 2.7)), r.uniform(-.8, .8)) * (.8 ** j)
    y += pan(bp(noise(n, 8), 2600, 6500, 1) * np.exp(-t / 1.4), 0) * .25; save_('ring.after', [fade(y, .25, 1.5)], -31, bank='core', stereo=True, win=.4)
ALL = dict(body=body, roll=roll, hooves=hooves, tack=tack, horse=horse, breath=breath, after=after)
if __name__ == '__main__':
    for n in sys.argv[1:] or ALL: ALL[n]()
