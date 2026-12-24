"""The siege tower of mission 13: four oak wheels on wet asphalt, forty men who push, and fourteen tonnes that go over. The list with seconds and levels is in src/client/audio/README.md.
Noise, struck bodies and computed throats. No recording is used, so there is nothing to credit. Runs alone, on any machine.
python sfx/siege.py [rolls dock falls]     then pack.py sfx"""
from signals import *
from ranks import distance, ho, men, pool, shout
def put_(id, xs, L=-15, bal=None, win=.1, **q): save_('siege.' + id, xs, L, bank='world', bal=bal, win=win, **q)
SPLINTER = lambda i: lay((nz(.05, .007, 500, 9000, i), 0), (knock([152, 301, 610, 1190], .3, i, .06), 1), (unit(grains(.6, 900, 900, 7000, .002, i, np.exp(-k(.6) / .14))), -8, .02))
BEAM = lambda i: lay((knock([62, 104, 181, 330, 590], .9, i, .17), 0), (boom(.9, 42, .18, i), 0), (SPLINTER(i + 70), -7))
chain_ = lambda i: knock([720, 1210, 1980, 3050], .22, i, .035)
def crowd_(n, d, i, late=.04, cut=(1100, 3400)):
    p = pool('ho', ho, 70); r = R(i); y = np.zeros(int(d * SR)); [add(y, lp(pitch(p[r.integers(len(p))], r.uniform(-4, 1)), r.uniform(*cut), 1), int(max(0, r.normal(late * 1.6, late)) * SR), db(r.uniform(-10, 0))) for _ in range(n)]; return y
def rolls():
    # One turn of a wheel 2 m high at the pace of forty men takes 9 s. The flat place of each wheel comes round, the axle screams once, and on every third second they breathe out and push.
    D = 9.
    def roll(i):
        d = D + 1; t = k(d); flat = sum(.5 * np.exp(-.5 * ((((t - q) % 2.25) - .3) / .07) ** 2) for q in (0, .9)); ground = unit(lp(noise(len(t), i), 120, 2)) * (.55 + .45 * wander(d, 3, i)) * (.7 + flat)
        grit = unit(grains(d, 420, 300, 2800, .006, i)) * wander(d, 4, i + 2, .3, 1); wet = unit(n_(d, i, 1400, 6000)) * wander(d, 6, i + 4, .3, 1) ** 2; jolts = at_([(knock([54, 93, 170, 320], .6, i * 9 + q, .1), float(u), float(g)) for q, (u, g) in enumerate(zip(np.sort(R(i).uniform(0, d - .7, 13)), R(i + 1).uniform(.3, 1, 13)))], d)
        axle = np.zeros(len(t)); add(axle, unit(rub(1.5, i, 74, [390, 810, 1370, 2240], [.05, .04, .03, .02], .5)) * np.sin(np.pi * k(1.5) / 1.5) ** .8, int(3.1 * SR), .32); add(axle, unit(rub(.9, i + 5, 51, [310, 640, 1190], [.05, .04, .03], .5)) * np.sin(np.pi * k(.9) / .9), int(7.2 * SR), .2)
        push = np.zeros(len(t)); [add(push, crowd_(26, 1.2, i * 20 + q, .05, (700, 2200)), int((q * 3 + .9) * SR), .5) for q in range(3)]; feet = men([lp(knock([92, 170, 330], .16, q, .03) + .6 * unit(nz(.16, .02, 300, 2600, q)), 1800, 1) for q in range(10)], d, 26, i, (-20, -9))
        return unit(ground) + .22 * grit + .06 * wet + .5 * unit(jolts) + axle + .34 * unit(push) + .2 * unit(feet)
    put_('rolls', [make_loop(roll(i), D + .8, .8) for i in range(2)], -14, (-5, -4, -6, -9, -17), .4, loop=True)
    def heave(i):
        s = pool('shout', shout, 50); return ship(lay((lp(s[(i * 7) % 50], 3800, 1), -2), (unit(crowd_(40, 1.6, 300 + i)), 0, .75), (groan(2.6, i, 15, [84, 171, 330, 610], [.11, .09, .06, .04]), 0, .95)), 'street', .35, .8)
    put_('heave', [heave(i) for i in range(4)], -13, win=.2)
    # Hides drink the rain. Duller than tin, and the loose edges slap.
    def hides(i):
        d = 9.; r = R(i); taps = lp(grains(d, 520, 110, 1100, .009, i), 1200, 1); slap = at_([(lay((thump(130, 70, .16, .035), 0), (cloth(.22, i * 7 + q), -5)), float(u), float(r.uniform(.3, 1))) for q, u in enumerate(np.sort(r.uniform(0, d - .3, 9)))], d); return unit(taps) + .55 * unit(slap) + .12 * n_(d, i, 200, 1500) * wander(d, 1.2, i)
    put_('hides', [make_loop(hides(i), 8., .8) for i in range(2)], -26, win=.4, loop=True)
    # Four drums that have never quite agreed. A bar of four seconds, and one of two and a half when the bridge is down.
    def beat(i): f = 52 + 7 * (i % 4); return lay((modal(f * np.array([1, 1.59, 2.14, 2.65, 2.92]), [.7, .4, .3, .2, .16], [1, .7, .5, .35, .25], 1.8, i), 0), (thump(f * 2.2, f, .5, .15), 0), (nz(.04, .008, 500, 2600, i), -13))
    def drums(bar, i): d = bar * 2 + 1.; p = [(beat(q), max(0., b * bar / 2 + float(abs(R(i * 50 + b * 4 + q).normal(0, .028)))), .5 + .5 * (b % 2 == 0)) for b in range(5) for q in range(4) if b * bar / 2 < d - .3]; return distance(at_(p, d), 1500, .6)
    put_('drums', [make_loop(drums(4., 1), 8.5, .5)], -16, win=.3, loop=True); put_('drums.fast', [make_loop(drums(2.5, 2), 5.4, .4)], -14, win=.3, loop=True)
def dock():
    def chains(i):
        links = lambda s: at_([(chain_(i * 90 + s + q), .034 * q * (1 - .0045 * q), .4 + .6 * float(R(i + q + s).uniform())) for q in range(46)], 2.); return ship(lay((links(0), 0), (links(400), -2, .06), (rub(1.5, i, 46, [120, 260, 540], [.05, .04, .03], .3), -5), (lay((at_([(chain_(i * 5 + q + 700), .008 * q, 1) for q in range(7)], .4), 0), (BEAM(i), -2)), 3, 1.5)), 'street', .3, .8)
    put_('chains', [chains(i) for i in range(2)], -11, win=.1)
    def bites(i):
        r = R(i); fall = at_([(knock(np.array([420, 830, 1500, 2600]) * r.uniform(.7, 1.4), .12, i * 30 + q, .02), float(1.2 + abs(r.normal(.6, .5))), float(r.uniform(.05, .4))) for q in range(26)], 3.6)
        return ship(lay((boom(2.4, 27, .7, i), 3), (BEAM(i), 2), (at_([(knock([330, 710, 1480, 2700], .4, i * 8 + q, .07), .012 * q, 1) for q in range(4)], .6), 0), (nz(.4, .1, 200, 5200, i), 0, .02), (unit(debris(2.6, i, 1900, 200, 4800, .6, 60)), -5, .06), (fall, -9), (distance(unit(men(pool('shout', shout, 50), 3.2, 60, 500 + i, (-10, 0), (-4, 2), (900, 2600), lambda u: min(1, u / .15) * np.exp(-u * 1.6))), 1900, .6), -5, .4)), 'street', .3, 1.2)
    put_('bites', [bites(i) for i in range(2)], -5, (-4.5, -4, -6, -9, -15), .1)
    # A steel cable takes the weight: the note climbs until single wires let go.
    def cable(i):
        d = 2.8; t = k(d); f = np.interp(t, (0, 1.9, d), (62, 148, 156)) * (1 + .004 * np.sin(2 * np.pi * 5.5 * t)); ph = np.cumsum(f) / SR; hum = sum(np.sin(2 * np.pi * h * 1.003 ** h * ph + h) / h ** .8 for h in range(1, 14)) * np.interp(t, (0, .4, 1.9, d), (0, .5, 1, .5))
        ping = lambda q: lay((modal([1900, 3170, 4720, 6900], [.16, .12, .08, .05], [1, .8, .6, .4], .5, q), 0), (nz(.01, .002, 1500, 11000, q), 1)); return ship(lay((np.tanh(1.4 * unit(hum)), 0), (unit(rub(d, i, 88, [240, 520, 1100, 2100], [.03, .025, .02, .015], .3)) * np.interp(t, (0, 1.9, d), (.2, 1, .4)), -7), *[(ping(i * 9 + q), -4 - q, u) for q, u in enumerate((1.45, 1.92, 2.05, 2.5))]), 'street', .3, .8)
    put_('cable', [cable(i) for i in range(2)], -13, win=.2)
def falls():
    # Pegs as thick as an arm, one after another, deep inside. Nobody shouts any more.
    put_('gives', [ship(at_([(lay((knock([118, 243, 487, 960], .4, i * 20 + q, .07), 0), (thump(100, 50, .25, .06), 0), (nz(.03, .005, 400, 5000, q + i), -4)), u, g) for q, (u, g) in enumerate(((0, .7), (.34, .5), (.8, .85), (1.02, .6), (1.6, 1.), (1.78, .7)))], 2.4), 'street', .25, .9) for i in range(2)], -11)
    put_('slips', [ship(lay((unit(rub(.9, i, 130, [410, 860, 1500, 2600], [.03, .025, .02, .015], .5)) * env(.9, (0, 0), (.08, 1), (.75, .8), (.9, 0)), 0), (unit(debris(1.4, i, 900, 400, 5200, .5, 30)), -6, .1), (BEAM(i + 5), 2, .82), (knock([330, 710, 1480], .4, i, .07), -2, .82)), 'street', .25, .9) for i in range(2)], -9)
    def tears(i): r = R(i); return ship(lay((at_([(SPLINTER(i * 40 + q), float(u), float(r.uniform(.5, 1))) for q, u in enumerate(np.sort(r.uniform(0, .9, 14)))], 1.8), 0), (BEAM(i), 3, .1), (nz(.6, .16, 180, 5000, i), 0, .3), (unit(debris(2., i, 1700, 220, 5000, .5, 50)), -4, .35), (at_([(chain_(i * 60 + q), .02 * q, 1 - .025 * q) for q in range(26)], .8), -5, .5), (bp(noise(int(.5 * SR), i), 500, 5000, 1) * bell(k(.5), .3, .07), -4, .75)), 'street', .3, 1.2)
    put_('tears', [tears(i) for i in range(2)], -6)
    # Three and a half seconds in which it only goes faster.
    def goes(i):
        d = 3.6; t = k(d); up = (t / d) ** 1.6; wood = unit(rub(d, i, 24, [92, 188, 370, 690], [.09, .07, .05, .03], .3)) * (.4 + .6 * up); hi = unit(rub(d, i + 3, 96, [430, 890, 1610, 2700], [.04, .03, .02, .015], .3)) * up; wind = unit(n_(d, i, 160, 1400)) * up ** 1.4
        cry = men(pool('shout', shout, 50), d, 16, 700 + i, (-9, 0), (-1, 5), (1500, 4600), lambda u: .3 + .7 * u); flap = at_([(cloth(.2, i * 3 + q), float(u), .4 + .6 * float(u) / d) for q, u in enumerate(np.cumsum(np.linspace(.3, .07, 19))) if u < d - .25], d); return (wood + .7 * hi + .8 * wind + .55 * unit(cry) + .3 * unit(flap)) * np.interp(t, (0, .25, d - .02, d), (.3, .5, 1, .9))
    put_('goes', [goes(i) for i in range(2)], -8, win=.3)
    def lands(i):
        r = R(i); planks = at_([(BEAM(i * 60 + q) if q % 3 else SPLINTER(i * 60 + q), float(.08 + abs(r.normal(.5, .5))), float(r.uniform(.12, .6))) for q in range(34)], 3.2); hoop = np.cumsum(.42 * .86 ** np.arange(17)); wheel = at_([(knock([88, 176, 350, 700], .3, i + q, .05), float(u), .8 - .035 * q) for q, u in enumerate(hoop)] + [(BEAM(i + 90), float(hoop[-1] + .06), .9)], 5.)
        return ship(lay((boom(4., 23, 1.1, i), 5), (nz(1.1, .3, 120, 4600, i), 1), (BEAM(i), 3), (BEAM(i + 1), 2, .05), (splash(1.8, i, 200, 5200), -3, .05), (planks, 0), (unit(debris(3.4, i, 2400, 200, 4600, .8, 90)), -4, .1), (wheel, -9, 1.6)), 'street', .35, 1.5)
    put_('lands', [lands(i) for i in range(2)], -2, (-3, -4.5, -8, -12, -18), .2)
    # Then it rains, as it did before.
    def after(i):
        d = 9.; t = k(d); rain = unit(n_(d, i, 700, 7000)) * wander(d, 2, i, .8, 1) + .5 * unit(grains(d, 900, 900, 7000, .003, i)); drain = unit(sum(np.pad(drop(i * 20 + q, 350, 900), (int((.17 * q + float(R(q).uniform(0, .1))) * SR), int(d * SR)))[:len(t)] for q in range(48)))
        name = lambda s: distance(shaped(throat(['a', 'e'], .85, [150, 168, 128], .8, s), .04, .3), 1300, .9); y = unit(rain) + .5 * drain; add(y, name(1), int(2.4 * SR), .34); add(y, name(2), int(6. * SR), .26); return y * env(d, (0, 0), (.8, 1), (7.2, 1), (d, 0))
    put_('after', [after(3)], -33, win=.4)
if __name__ == '__main__':
    A = dict(rolls=rolls, dock=dock, falls=falls)
    for n in sys.argv[1:] or A: A[n]()
