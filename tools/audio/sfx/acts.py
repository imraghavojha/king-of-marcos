"""Hands, blades, doors and big pieces that come down, all made from noise and struck bodies: no recording is used, so there is nothing to credit.
Runs alone, on any machine. python sfx/acts.py [hands blades doors carried pieces]     then pack.py sfx"""
from kitbag import *
R = np.random.default_rng; k = lambda d: np.arange(int(d * SR)) / SR
strike = lambda x, y: S.fftconvolve(x, y)
unit = lambda x: x / (np.abs(x).max() + 1e-9)
bell = lambda t, at, w: np.exp(-.5 * ((t - at) / w) ** 2)
def wander(d, hz, seed, lo=0., hi=1.):
    """A slow random curve between lo and hi."""
    n = int(d * hz) + 4; return np.interp(k(d) * hz, np.arange(n), R(seed).uniform(lo, hi, n))
def grains(d, rate, lo, hi, t, seed, shape=None):
    """Grit: very many tiny clicks, each a decaying burst. `rate` a second."""
    r = R(seed); n = int(d * SR); x = np.zeros(n); m = max(1, int(rate * d)); at = r.integers(0, n, m); x[at] = r.standard_normal(m) * r.uniform(.15, 1, m) ** 2
    if shape is not None: x = x * shape
    q = np.exp(-k(t * 6) / t); return bp(strike(x, q)[:n], lo, hi, 1)
def cloth(d, seed, shape=None):
    """Jacket and straps: soft noise in small rushes."""
    x = bp(noise(int(d * SR), seed), 700, 5200, 1) * wander(d, 26, seed + 1) ** 2; return unit(x * (np.sin(np.pi * k(d) / d) ** .7 if shape is None else shape))
def rub(d, seed, rate, body, ring, drift=.35):
    """Stick and slip: a surface that lets go again and again, and the body it shakes. The sound of every creak."""
    r = R(seed); n = int(d * SR); x = np.zeros(n); t = .0; f = np.interp(np.linspace(0, 1, 9), np.linspace(0, 1, 9), r.uniform(1 - drift, 1 + drift, 9))
    while t < d - .01: x[int(t * SR)] = r.uniform(.5, 1); t += 1 / (rate * np.interp(t / d, np.linspace(0, 1, 9), f)) * r.uniform(.88, 1.12)
    q = modal(np.array(body) * r.uniform(.95, 1.05), ring, 1 / np.sqrt(np.arange(1, len(body) + 1)), max(ring) * 5, seed); return strike(x, q)[:n]
WOODY, STEELY, STONY = [213, 341, 566, 905, 1430, 2210], [137, 223, 389, 641, 1012, 1590, 2480, 3710], [58, 97, 161, 270, 430]
def knock(f, d, seed, t=.05): return modal(np.array(f) * R(seed).uniform(.92, 1.08), t * np.linspace(1, .35, len(f)), np.linspace(1, .4, len(f)), d, seed)
def boom(d, lo, t, seed): y = thump(lo * 2.6, lo, d, t) + .5 * dec(lp(noise(int(d * SR), seed), lo * 3, 2) * 6, t * 1.2, .006); return sat(unit(y), 1.6)
def debris(d, seed, rate, lo=300, hi=5200, fall=.35, stones=22):
    """What rattles down afterwards: grit that thins out, and single lumps that bounce."""
    t = k(d); r = R(seed); y = unit(grains(d, rate, lo, hi, .0025, seed, np.exp(-t / fall))) * .6
    for i in range(stones): a = r.uniform(0, 1) ** 1.7 * (d - .15); add(y, knock([r.uniform(260, 900), r.uniform(1000, 2400)], .1, seed + i, .016) * r.uniform(.15, .8) * np.exp(-a / (fall * 2)), int(a * SR))
    return y

def hands():
    # A glove closes: the slap of the palm, the thing it closes on, and the coat that follows the arm.
    on = dict(stone=lambda i: lay((nz(.05, .009, 500, 5200, i), 0), (grains(.16, 900, 900, 7000, .002, i, np.exp(-k(.16) / .04)), 1)), metal=lambda i: lay((knock([310, 742, 1380, 2590], .3, i, .1), -4), (nz(.03, .006, 700, 6000, i), 0)), wood=lambda i: lay((knock([190, 420, 830], .16, i, .035), 0), (nz(.04, .007, 400, 4200, i), -2)))
    for m, f in on.items():
        save_('grab.' + m, [lay((unit(f(i)), 0), (thump(170, 80, .12, .03), -3), (cloth(.32, i), -9, .02)) for i in range(5)], -19, bank='hit', bal=(-22, -8, -4.5, -5, -11))
        save_('climb.' + m, [lay((unit(f(i + 20)), -2), (thump(210, 110, .07, .018), -7), (cloth(.26, i + 30), -7, .03)) for i in range(8)], -23, bank='hit', bal=(-28, -11, -5, -4, -10))
    # Weight on two arms. Cloth that is stretched, leather that slips by a hair, breath held and let go.
    def strain(i):
        d = 7.4; b = np.zeros(int(d * SR))
        for n, t in enumerate(np.arange(.3, d - 1.2, 1.55)): w = bp(noise(int(.9 * SR), n + 50 * i), 500 if n % 2 else 800, 2600, 1) * np.sin(np.pi * k(.9) / .9) ** 2; add(b, unit(w), int((t + R(n).uniform(-.12, .12)) * SR), .5 if n % 2 else .32)
        return b + .3 * unit(rub(d, i, 23, [380, 640, 1130], [.012, .009, .006]) * wander(d, 1.6, i) ** 4) + .22 * cloth(d, i + 9, wander(d, 2.2, i + 3) ** 2)
    save_('hang.strain', [make_loop(strain(1), 7, .5)], -27, loop=True, bank='hit', bal=(-40, -16, -6, -3, -8))
    # One hand finds another: two palms, a clap without any room in it, two coats.
    save_('hand.clasp', [lay((nz(.06, .012, 500, 3800, i), 0), (nz(.03, .006, 900, 6000, i + 5), -4, .012), (thump(190, 92, .13, .035), 1), (cloth(.4, i + 60), -8, .03), (cloth(.4, i + 70), -10, .11)) for i in range(3)], -17, bank='hit', bal=(-20, -6, -4, -6, -12))
    save_('hand.slip', [lay((cloth(.42, i + 80, np.exp(-k(.42) / .13) * np.minimum(1, k(.42) / .02)), 0), (unit(grains(.35, 700, 1200, 6500, .002, i, np.exp(-k(.35) / .1))), -5, .03), (thump(150, 80, .1, .03), -8, .3)) for i in range(3)], -20, bank='hit')
    # Up over the lip: a push, the chest over stone, a knee, and he is on his feet.
    save_('haul', [lay((cloth(.75, i + 90), 0), (unit(grains(.5, 1300, 700, 5200, .003, i, np.sin(np.pi * k(.5) / .5) ** 2)), -5, .12), (thump(130, 62, .16, .045), -4, .48), (nz(.05, .012, 400, 3500, i), -7, .5), (cloth(.25, i + 95), -5, .55)) for i in range(4)], -20, bank='hit', bal=(-24, -9, -5, -4, -9))
    save_('leap', [unit(bp(noise(int(.42 * SR), i), 300, 2400, 1) * bell(k(.42), .15, .07) + .4 * cloth(.42, i + 100)) for i in range(4)], -22, bank='hit')
def blades():
    # Loudest at 0.16 s, always: steel.ts puts that moment on the frame the blade arrives. The start is never quite silent, or packing would cut it off.
    def swing(i, lo, hi, w, d=.4, edge=.12):
        t = k(d); e = bell(t, .16, w) * (t < .16) + bell(t, .16, w * .62) * (t >= .16); x = noise(len(t), i); y = np.zeros(len(t)); r = R(i)
        for f, g in ((lo, 1), ((lo * hi) ** .5, .9), (hi, .55)): y += g * bp(x, f * .72, f * 1.38, 1) * bell(t, .16, w * (1.3 - .5 * (f == hi)))
        s = np.sin(2 * np.pi * np.cumsum((hi * r.uniform(.8, 1.1)) * (.75 + .25 * e)) / SR) * e ** 2 * wander(d, 40, i, .5, 1); y = unit(y) + edge * s; return y / np.abs(y).max() * np.maximum(e, 0) ** .3 + .05 * unit(bp(x, 300, 1500, 1)) * (t < .16)
    def at(x, a=.16):
        # Whatever the noise did, the loudest 10 ms stand where they should.
        e = np.convolve(x ** 2, np.ones(480) / 480, 'same'); q = int(np.argmax(e)) - int(a * SR); return np.roll(x, -q) if abs(q) < 2400 else x
    save_('sword.swing', [at(swing(i, 420, 2300 + 130 * (i % 5), .042)) for i in range(10)], -17, bank='hit', win=.02)
    save_('sword.thrust', [at(swing(i + 40, 640, 2900, .028, .34, .06)) for i in range(6)], -19, bank='hit', win=.02)
    rip = lambda i, d=.17: unit(grains(d, 5200, 900, 7000, .0012, i, np.exp(-k(d) / .05)))
    save_('sword.bite', [lay((thump(170, 74, .2, .05), 1), (nz(.05, .012, 250, 2600, i), 0), (rip(i), -5, .006), (knock([1730, 2840, 4210], .16, i, .035), -13), (cloth(.3, i + 200), -10, .03)) for i in range(7)], -13, bank='hit', bal=(-13, -4, -4, -7, -12))
    save_('sword.stab', [lay((thump(230, 105, .12, .03), 1), (nz(.03, .006, 400, 3600, i), 0), (rip(i + 30, .12), -7, .004), (cloth(.25, i + 210), -11, .03)) for i in range(5)], -13, bank='hit', bal=(-16, -5, -3.6, -6.5, -12))
    save_('sword.stone', [lay((knock([1480, 2670, 3920, 5610], .5, i, .11), 0), (nz(.02, .003, 1500, 12000, i), 0), (unit(grains(.3, 1500, 1200, 8000, .002, i, np.exp(-k(.3) / .06))), -8, .01)) for i in range(6)], -17, bank='hit', bal=(-40, -20, -7, -2.6, -6))
    save_('kick.swing', [unit(bp(noise(int(.3 * SR), i + 9), 180, 1500, 1) * bell(k(.3), .11, .045) + .5 * cloth(.3, i + 220)) for i in range(4)], -21, bank='hit')
def doors():
    panel = [92, 143, 236, 351, 588]
    # An axe or a pommel on a door that still holds: the whole leaf speaks, and the lock rattles in its plate.
    def blow(i): return lay((knock(panel, .4, i, .085), 0), (thump(150, 66, .22, .06), 0), (nz(.03, .005, 500, 5200, i), -2), (knock([2100, 3350], .08, i, .02), -14, .03), (knock([2230, 3480], .06, i + 1, .02), -18, .07), (unit(grains(.2, 500, 1500, 7000, .003, i, np.exp(-k(.2) / .05))), -9, .01))
    save_('door.blow', [blow(i) for i in range(7)], -14, bank='hit', bal=(-12, -4, -4.5, -8, -14))
    snap = lambda i: lay((nz(.03, .003, 700, 9000, i), 0), (knock([410, 870, 1510], .09, i, .02), -2))
    def broken(i): r = R(i + 70); return lay((blow(i + 20), 2), *[(snap(i * 9 + n), -float(r.uniform(1, 7)), float(t)) for n, t in enumerate(sorted(r.uniform(.0, .3, 7)))], (knock([88, 131, 205, 330], .5, i, .1), -1, .52), (nz(.09, .03, 200, 2500, i), -4, .52), (unit(debris(1., i, 900, 500, 6000, .25, 14)), -8, .1), (knock([88, 131, 205], .4, i + 3, .08), -8, .74), (knock([1240, 2360, 3570], .5, i, .14), -15, .6))
    save_('door.break', [broken(i) for i in range(4)], -11, bank='hit', bal=(-11, -4.5, -4.5, -7.5, -12))
    def shards(i):
        r = R(i + 300); y = np.zeros(int(1.1 * SR))
        for n in range(46): a = r.exponential(.13) if n > 6 else r.uniform(0, .03); f = r.uniform(1900, 7600); add(y, modal(np.array([f, f * 1.57, f * 2.31]), [.05, .035, .02], [1, .6, .3], .2, n) * r.uniform(.1, 1) ** 1.5, int(min(a, .85) * SR))
        return y + .3 * unit(grains(1.1, 1600, 3000, 14000, .001, i, np.exp(-k(1.1) / .16))) * np.abs(y).max()
    save_('glass.fall', [shards(i) for i in range(6)], -19, bank='hit', bal=(-60, -36, -14, -2.8, -4))
def carried():
    # A gap that is too narrow: cloth and buckles along a wall.
    save_('squeeze', [make_loop(unit(grains(6.6, 2600, 700, 4800, .002, 5, wander(6.6, 7, 5) ** 2)) + .8 * cloth(6.6, 6, wander(6.6, 9, 6)), 6, .5)], -25, loop=True, bank='hit', bal=(-40, -17, -7, -2.8, -7))
    # Down a slope of concrete on your back, or of earth.
    save_('skid.hard', [make_loop(unit(grains(6.6, 5200, 400, 6500, .003, 11, wander(6.6, 13, 11, .4))) + .5 * unit(lp(noise(int(6.6 * SR), 12), 320, 2) * wander(6.6, 17, 12)), 6, .5)], -21, loop=True, bank='hit', bal=(-22, -9, -5, -4, -8))
    save_('skid.soft', [make_loop(unit(grains(6.6, 3200, 250, 3000, .005, 21, wander(6.6, 11, 21, .3))) + .5 * unit(lp(noise(int(6.6 * SR), 22), 260, 2) * wander(6.6, 12, 22)), 6, .5)], -22, loop=True, bank='hit', bal=(-17, -6, -4, -7, -14))
    def rush(d, i):
        # Water at the ears: a low roar, and gulps that open and close.
        t = k(d); y = unit(lp(noise(len(t), i), 480, 2)) + .55 * unit(bp(noise(len(t), i + 1), 500, 3800, 1) * wander(d, 9, i) ** 2)
        for n, a in enumerate(R(i).uniform(0, d - .3, int(d * 7))): f = R(n + i).uniform(240, 760); q = k(.12); add(y, np.sin(2 * np.pi * np.cumsum(f * (1 + 1.1 * q / .12)) / SR) * np.sin(np.pi * q / .12) ** 2, int(a * SR), .32)
        return y
    save_('swept.water', [make_loop(rush(7.6, 31), 7, .5)], -17, loop=True, bank='hit', bal=(-11, -4, -4, -8, -14))
    save_('swept.wind', [make_loop(unit(bp(noise(int(7.6 * SR), 41), 160, 900, 2) * wander(7.6, 3, 41, .3)) + .4 * unit(bp(noise(int(7.6 * SR), 42), 1200, 4200, 1) * wander(7.6, 14, 42) ** 2), 7, .5)], -19, loop=True, bank='hit', bal=(-15, -5, -3.6, -8, -13))
    # On your feet again, and it all runs out of your clothes.
    def rise(i):
        d = 1.5; t = k(d); y = unit(bp(noise(len(t), i), 600, 6000, 1) * np.exp(-t / .22) * np.minimum(1, t / .05)); r = R(i)
        for n in range(40): a = r.uniform(.05, 1) ** .8 * 1.3; f = r.uniform(700, 2400); q = k(.035); add(y, np.sin(2 * np.pi * np.cumsum(f * (1 + 1.4 * q / .035)) / SR) * np.exp(-q / .009), int(a * SR), r.uniform(.05, .35))
        return y
    save_('water.rise', [rise(i) for i in range(3)], -20, bank='hit', bal=(-40, -17, -7, -3, -6))
def pieces():
    # Under strain: threatening because it is slow. It starts, stops, and starts again.
    slow = lambda d, i: np.clip(wander(d, 2.4, i) * 1.7 - .45, 0, 1) * np.minimum(1, k(d) / .15) * np.minimum(1, (d - k(d)) / .4)
    creak = dict(wood=lambda d, i: rub(d, i, 46, WOODY, [.03, .025, .018, .012, .008, .005], .6) * slow(d, i), metal=lambda d, i: rub(d, i, 31, STEELY, [.5, .42, .34, .26, .18, .12, .08, .05], .5) * slow(d, i) + .15 * rub(d, i + 5, 88, [690, 1170, 1830], [.2, .14, .09], .3) * slow(d, i + 6), stone=lambda d, i: rub(d, i, 17, STONY, [.09, .07, .05, .03, .02], .7) * slow(d, i) * 1.4 + 1.2 * unit(grains(d, 1500, 300, 3800, .004, i, slow(d, i + 2))) * .25)
    bal = dict(wood=(-24, -6, -3, -7, -16), metal=(-17, -5, -3.6, -6.5, -14), stone=(-7, -3.2, -6, -9, -16))
    for m, f in creak.items():
        save_('heave.creak.' + m, [f(2.6, 11 * i + len(m)) for i in range(4)], -16, bank='hit', win=.25, bal=bal[m])
        def go(d, i): return unit(f(d, i)) * .7 + unit(f(d, i + 1)) * .5 + .25 * unit(lp(noise(int(d * SR), i), 90, 2) * wander(d, 3, i))
        save_('heave.strain.' + m, [make_loop(go(9.8, 71), 9, .8)], -22, loop=True, bank='hit', bal=bal[m])
    # Something gives.
    crack = dict(wood=lambda i: lay((nz(.05, .006, 500, 9000, i), 0), (knock([176, 348, 690, 1310], .22, i, .05), 1), (nz(.04, .005, 900, 9000, i + 3), -5, .045 + .02 * (i % 3)), (unit(grains(.5, 900, 900, 7000, .002, i, np.exp(-k(.5) / .12))), -9, .03)),
     metal=lambda i: lay((nz(.02, .003, 900, 12000, i), 0), (modal(np.array([223, 418, 791, 1370, 2240, 3480]) * R(i).uniform(.85, 1.15), [.7, .6, .45, .3, .2, .1], [1, 1, .8, .6, .4, .3], 1.6, i), 0), (thump(140, 60, .2, .06), 0)),
     stone=lambda i: lay((nz(.04, .005, 300, 7000, i), 1), (thump(190, 58, .3, .07), 1), (nz(.06, .012, 400, 4500, i + 4), -4, .05 + .03 * (i % 2)), (unit(debris(.9, i, 1400, 400, 6000, .2, 14)), -7, .04)))
    hit = dict(wood=lambda i: lay((knock([71, 118, 204, 366, 640], .7, i, .14), 1), (crack['wood'](i + 9), -2), (crack['wood'](i + 14), -7, .12), (boom(.7, 52, .14, i), 0), (unit(debris(1.6, i, 1000, 300, 5000, .4, 30)), -8, .05)),
     metal=lambda i: lay((modal(np.array([96, 163, 287, 474, 803, 1322, 2150]) * R(i).uniform(.9, 1.1), [1.5, 1.3, 1, .7, .5, .3, .2], [1, 1, .9, .8, .6, .4, .3], 3., i), 1), (boom(.8, 46, .16, i), 1), (nz(.06, .012, 300, 8000, i), 0), (unit(rub(1.4, i, 60, STEELY, [.2, .18, .15, .12, .08, .06, .04, .03], .5) * np.exp(-k(1.4) / .5)), -9, .12)),
     stone=lambda i: lay((boom(1., 42, .2, i), 2), (nz(.1, .03, 120, 2600, i), 1), (crack['stone'](i + 20), -1, .01), (crack['stone'](i + 27), -5, .09), (unit(debris(2.2, i, 2300, 200, 4800, .5, 60)), -5, .06)))
    for m in crack:
        save_('heave.crack.' + m, [crack[m](i) for i in range(6)], -13, bank='hit', bal=dict(wood=(-15, -5, -4, -6, -12), metal=(-14, -5, -4, -6, -11), stone=(-9, -4, -5, -8, -13))[m])
        save_('heave.hit.' + m, [hit[m](i) for i in range(5)], -10, bank='hit', bal=dict(wood=(-6, -4, -6, -9, -14), metal=(-7, -4, -5.5, -8, -12), stone=(-5, -4, -6.5, -10, -15))[m])
        def fall(i): r = R(i + 400); ts = sorted(r.uniform(.18, 1.9, 6)); return lay((hit[m](i + 40), 2), *[(crack[m](i * 7 + n), -2 - 2.2 * t, float(t)) for n, t in enumerate(ts)], (boom(1.2, 38, .3, i), 0, .3), (unit(debris(3.4, i, 2600, 180, 5200, .9, 110)), -3, .1))
        save_('heave.break.' + m, [fall(i) for i in range(3)], -10, bank='hit', win=.1, bal=dict(wood=(-8, -5, -5, -7, -12), metal=(-7, -4.5, -5, -7, -11), stone=(-5, -4, -6, -9, -14))[m])
    # What you feel in the floor. Nothing in it above 120 Hz.
    save_('heave.boom', [lp(boom(1.7, 31 + 3 * i, .42, i), 120, 2) for i in range(3)], -9, bank='hit', win=.1)
if __name__ == '__main__':
    A = dict(hands=hands, blades=blades, doors=doors, carried=carried, pieces=pieces)
    for n in sys.argv[1:] or A: A[n]()
