"""The second look at the missions: a saw that stops when somebody listens, keys on a belt, two rows of people who clap, the wheel of a cable that has not turned for years, a lift that comes down by hand's breadths.
src/client/audio/detail.ts says which goes where. Noise, struck bodies and computed throats. No recording is used, so there is nothing to credit. Runs alone, on any machine.
python sfx/detail.py [work keys house stage lake lift small]     then pack.py sfx"""
from signals import *
def ha(i, f, n, pace=.19, v='a', e=.35):
    """One person who laughs: n short breaths with a voice in them, falling and getting shorter of air."""
    r = R(i); return at_([(shaped(throat([v], .13, [f * 1.12 * (1 - .035 * q), f * (1 - .04 * q)], e, i * 40 + q), .012, .06) + .22 * unit(n_(.13, i * 40 + q, 900, 5200)) * bell(k(.13), .02, .03), q * pace * float(r.uniform(.92, 1.08)), .94 ** q) for q in range(n)], n * pace + .5)
def crowd_(n, D, make, seed, spread, room='hall', wet=.4, tail=1.4):
    """Many of one thing, each at its own distance: far ones later, duller and softer."""
    r = R(seed); y = np.zeros(int((D + tail) * SR))
    for q in range(n):
        far = float(r.uniform(0, 1)); x = lp(make(seed * 1000 + q), 9000 - 6200 * far, 1); add(y, x, int((max(0., float(spread(r))) + .05 * far) * SR), 1 - .72 * far)
    return ship(unit(y[:int(D * SR)]), room, wet, tail)
def clap(i): r = R(i); f = float(r.uniform(820, 1750)); return lay((nz(.06, .008, f * .6, f * 2.4, i), 0), (nz(.05, .012, 2400, 8000, i + 1), -8))
def shake(i, n, D, lo=1700): r = R(i); return at_([(knock([lo, lo * 1.62, lo * 2.43, lo * 3.3], .16, i * 31 + q, .028), float(t), float(r.uniform(.25, 1))) for q, t in enumerate(np.sort(r.uniform(0, D - .2, n)))], D)
def work():
    # Two men and a saw as long as both of them: a push, a pull, never the same, and the oak answers underneath. 0.86 s a stroke.
    def stroke(i, up): d = .7; t = k(d); teeth = .55 + .45 * np.abs(np.sin(2 * np.pi * np.interp(t, (0, .2, .5, d), (20, 62, 66, 24)) * t)); return (unit(n_(d, i, 420 if up else 340, 5200 if up else 3900)) * teeth + .45 * unit(rub(d, i, 58, [210, 430, 890, 1500], [.03, .025, .02, .012], .4))) * np.sin(np.pi * t / d) ** .7
    def saw(i): return lay(*[(stroke(i * 60 + q, q % 2), -1.5 * (q % 2) + float(R(i * 60 + q).uniform(-1, 1)), .03 + q * .86 + float(R(i * 61 + q).uniform(0, .03))) for q in range(10)], n=int(9.2 * SR))
    put_('saw', [make_loop(saw(i), 9.2, .6) for i in range(2)], -17, win=.4, loop=True)
    put_('windlass', [lay(*[(lay((knock([210, 470, 980, 2100], .22, i * 20 + q, .035), 0), (thump(120, 70, .12, .03), -4)), 0, q * .21 + float(R(i + q).uniform(0, .02))) for q in range(9)], (groan(2.1, i, 24, [180, 390, 760], [.03, .02, .014]), -5)) for i in range(2)], -16)
    # Four fingers of iron over a rail: a bolt goes home, and one that comes back.
    put_('bolt', [lay((unit(rub(.26, i, 90, [420, 930, 1800, 3100], [.02, .015, .012, .01], .3)), -5), (knock([260, 590, 1240, 2700], .4, i, .06), 0, .25), (thump(130, 70, .16, .04), -2, .25)) for i in range(3)], -16)
def keys():
    # A ring of keys at every step, thrown, and four of them tried in a lock.
    put_('keys.rattle', [at_([(shake(i * 9 + q, 6, .3), .52 * q, .8 + .2 * (q % 2)) for q in range(4)], 2.2) for i in range(3)], -20)
    put_('keys.thrown', [lay((shake(i, 9, .35), -8), (knock([1500, 2300, 3700, 5100], .4, i, .05), 0, .55), (shake(i + 5, 12, .4), -2, .56), (rub(.4, i, 70, [1500, 2600, 4100], [.02, .015, .01], .4), -11, .68)) for i in range(2)], -15)
    put_('keys.tries', [lay(*[(lay((shake(i * 12 + q, 4, .28), -7), (rub(.2, i * 12 + q, 95, [700, 1600, 2900], [.012, .01, .008], .3), -6, .25), (knock([480, 1100, 2300], .18, i * 12 + q, .025), -1, .46)), 0, .74 * q) for q in range(4)]) for i in range(2)], -21)
def house():
    # Two hundred people who clap as one claps for somebody's children, and what a full house does when it laughs.
    def claps(i, n=70, D=3.4):
        r = R(i); y = np.zeros(int(D * SR))
        for q in range(n):
            p = float(r.uniform(.21, .3)); t = float(abs(r.normal(.1, .25))); end = float(r.uniform(1.8, D - .2)); far = float(r.uniform(0, 1))
            c = lp(clap(i * 1000 + q), 9500 - 6000 * far, 1)
            while t < end: add(y, c, int(t * SR), (1 - .7 * far) * float(r.uniform(.6, 1))); t += p * float(r.uniform(.94, 1.06))
        return ship(unit(y) * env(D, (0, .4), (.4, 1), (2., .8), (D, 0)), 'hall', .4, 1.2)
    put_('claps', [claps(i) for i in range(2)], -15, win=.3)
    def laugh(i, n, D): r = R(i); return crowd_(n, D, lambda s: ha(s, float(R(s).choice([112, 128, 150, 205, 235, 262])) * float(R(s + 1).uniform(.9, 1.1)), int(R(s).integers(3, 9)), float(R(s).uniform(.15, .23)), ['a', 'e', 'o'][s % 3]), i, lambda q: abs(q.normal(.12, .5)), 'hall', .45, 1.3)
    put_('laugh.house', [laugh(i, 60, 3.2) for i in range(2)], -13, win=.3); put_('laugh.few', [ship(laugh(i + 7, 5, 1.9), 'room', .2, .3) for i in range(2)], -18, win=.2)
    put_('laugh.one', [ha(i + 3, 118 + 14 * i, 4, .2, ['e', 'a'][i % 2], .2) for i in range(3)], -22)
    # Feet that have found one another: a hall that beats time.
    put_('feet.beat', [ship(at_([(at_([(lay((thump(95, 50, .16, .04), 0), (knock([170, 360, 690], .16, i * 300 + b * 40 + q, .03), -4)), float(abs(R(i * 300 + b * 40 + q).normal(.02, .016))), float(R(q).uniform(.3, 1))) for q in range(34)], .5), b * .48, 1) for b in range(7)], 3.8), 'hall', .4, 1.2) for i in range(2)], -12, win=.1)
def stage():
    # A sheet of iron, two metres by one, shaken by somebody who is afraid of it, and then by somebody who is not.
    def sheet(i, d, hard): t = k(d); w = np.interp(t, (0, .12 * d, .7 * d, d), (0, 1, .8, 0)); y = sum(unit(bp(noise(len(t), i * 9 + q), f * .8, f * 1.25, 1)) * g * (.45 + .55 * np.abs(np.sin(2 * np.pi * (5.4 + .4 * q) * t + q))) for q, (f, g) in enumerate(((62, 1), (118, .9), (230, .6), (470, .4 * hard), (1100, .28 * hard), (2700, .16 * hard)))); return unit(y) * w
    put_('sheet.tries', [ship(sheet(i, .9, .6), 'hall', .4, 1) for i in range(2)], -18); put_('sheet.rolls', [ship(sheet(i + 4, 3.6, 1.2), 'hall', .5, 1.6) for i in range(2)], -9, win=.2)
    # The blade that hangs from a rod: it creaks, waits, and then nine metres of air.
    put_('blade.creaks', [ship(lay((groan(1.1, i, 17, [140, 300, 640, 1350], [.05, .04, .03, .02]), 0), (chain_(i), -12, .5)), 'hall', .35, .8) for i in range(2)], -14)
    def swing(i): d = 2.1; t = k(d); b = bell(t, 1.05, .34); return lay((unit(np.sum([bp(noise(len(t), i + q), f, f * 1.7, 1) * bell(t, 1.05 + .06 * q, .3 - .05 * q) for q, f in enumerate((130, 320, 800, 2100))], 0)) * b ** .5, 0), (unit(np.sin(2 * np.pi * np.cumsum(np.interp(t, (0, 1.05, d), (88, 132, 80))) / SR)) * b, -7), (groan(1.9, i, 15, [140, 300, 640], [.05, .04, .03]), -11, .1))
    put_('blade.swing', [ship(swing(i), 'hall', .3, .8) for i in range(2)], -9, win=.15)
def chain_(i): return shake(i + 90, 8, .6, 900)
def lake():
    # A head comes up in a tin box: water runs off it, and he takes the breath of his life. The tin answers.
    def gasp(i): d = .62; return unit(unit(bp(noise(int(d * SR), i), 700, 4600, 1)) * np.interp(k(d), (0, .42, .52, d), (.1, 1, .5, 0)) ** 1.2 + .5 * shaped(throat(['a'], d, [190, 260, 240], .3, i), .1, .1))
    tin = lambda y: lay((y, 0), (peak(y, 420, 9, 3), -9, .021), (peak(y, 640, 9, 3), -14, .047), (peak(y, 420, 9, 3), -19, .081))
    put_('air', [tin(lay((splash(.5, i), -5), (gasp(i), 0, .16), (gasp(i + 9)[::-1].copy(), -9, .85), (gasp(i + 5), -7, 1.35))) for i in range(3)], -14)
    put_('breath.in', [gasp(i + 20) for i in range(3)], -17)
    # Oars, fast, eight to a side, and they come nearer.
    def oars(i): return lay(*[(lay((splash(.34, i * 30 + q), -3), (knock([170, 380, 720], .2, i * 30 + q, .04), 0, .02), (groan(.35, i * 30 + q, 36, [260, 540, 1100], [.02, .014, .01]), -10, .05)), 1.3 * q - 8, .43 * q) for q in range(8)])
    put_('oars.fast', [oars(i) for i in range(2)], -15, win=.2)
    # A wheel as tall as a man and a rope as thick as a wrist: the brake, one groan, and it turns.
    def wheel(d, i, a, b): t = k(d); ph = np.cumsum(np.linspace(a, b, len(t))) / SR; return unit(unit(rub(d, i, 31, [95, 210, 470, 1020, 2200], [.06, .05, .035, .025, .015], .4)) * (.55 + .45 * np.sin(2 * np.pi * ph)) + .5 * rumble(d, i, 140))
    put_('wheel.goes', [ship(lay((knock([180, 410, 950, 2300], .5, i, .08), 0), (groan(1.2, i, 13, [110, 250, 540, 1200], [.06, .05, .03, .02]), 1, .15), (wheel(4., i, .3, 1.3) * env(4., (0, 0), (1.2, 1), (3.2, 1), (4., 0)), -2, .9)), 'open', .25, .7) for i in range(2)], -12, win=.2)
    put_('wheel', [make_loop(wheel(8.6, i, 1.28205, 1.28205), 8.4, .6) for i in range(2)], -19, win=.4, loop=True)
    put_('cable.slips', [ship(lay((unit(rub(.7, i, 170, [620, 1330, 2500, 4300], [.03, .025, .02, .015], .5)), 0), (boom(1.1, 44, .25, i), 2, .68), (modal([92, 185, 279, 410], [.9, .7, .5, .4], [1, .7, .5, .3], 1.6, i), 0, .69), (groan(1.4, i, 11, [130, 290, 640], [.06, .05, .03]), -6, 1.)), 'open', .3, .9) for i in range(2)], -9, win=.1)
    # The trident off a stage: long iron that does not want to leave the boards.
    put_('trident', [lay((unit(rub(.5, i, 48, [240, 610, 1300], [.03, .02, .015], .4)), -5), (modal([317, 742, 1290, 2110], [.9, .6, .4, .25], [1, .6, .4, .3], 1.3, i), -1, .45)) for i in range(2)], -16)
    # Whatever hung there was no curtain: weed and mud and something long that moves all of itself.
    put_('wakes', [ship(lay((rumble(5., i, 90) * np.sin(np.pi * k(5.) / 5.) ** .7, 0), (gulp(3.4, i, 58, 31), -2, .5), (unit(n_(4.4, i, 160, 1500)) * np.sin(np.pi * k(4.4) / 4.4) * wander(4.4, 1.3, i, .2, 1), -5, .3)), 'open', .4, 1.2) for i in range(2)], -10, win=.3)
def lift():
    # Down by a hand's breadth at a time: a pawl, a drum, a car against its rails.
    def step(i): return lay((knock([230, 520, 1120, 2600], .35, i, .05), 0), (thump(105, 48, .3, .07), 0, .01), (groan(.3, i, 26, [160, 340, 760], [.04, .03, .02]), -8, .04), (shake(i, 4, .3, 1100), -15, .03))
    put_('lift.gate', [ship(lay((unit(at_([(knock([880, 1700, 2900, 4400], .12, i * 50 + q, .02), .034 * q, .5 + .5 * (q % 2)) for q in range(22)], 1.)), -2), (knock([240, 560, 1300, 2700], .5, i, .08), 2, .8)), 'stair', .35, .9) for i in range(2)], -14)
    put_('lift.steps', [ship(lay(*[(step(i * 20 + q), -.6 * q, .62 * q + float(R(i + q).uniform(0, .05))) for q in range(6)]), 'stair', .35, .9) for i in range(2)], -14, win=.1)
    def fall(i): d = 2.9; t = k(d); return unit(rub(d, i, 120, [190, 420, 980, 2300], [.05, .04, .03, .02], .5)) * np.interp(t, (0, .3, d), (.1, .4, 1)) + .8 * unit(np.sum([bp(noise(len(t), i + q), f, f * 1.8, 1) for q, f in enumerate((110, 340, 1100))], 0)) * np.interp(t, (0, d), (.05, 1))
    put_('lift.drops', [ship(lay((nz(.1, .02, 400, 7000, i), 0), (fall(i), -1, .1), (boom(2.4, 32, .6, i), 5, 3.), (knock([85, 190, 420, 910, 1900], 1.2, i, .17), 4, 3.), (unit(debris(1.8, i, 800, 400, 5600, .5, 50)), -4, 3.05)), 'stair', .4, 1.5) for i in range(2)], -7, win=.1)
    put_('lift.jams', [ship(lay((unit(rub(.6, i, 230, [900, 1900, 3300, 5200], [.02, .016, .012, .01], .5)), 0), (boom(1., 46, .2, i), 1, .5), (knock([210, 480, 1100, 2500], .6, i, .1), 0, .5), (groan(1.3, i, 9, [150, 330, 700], [.05, .04, .03]), -6, .8)), 'stair', .35, 1.) for i in range(2)], -10)
def small():
    # Two short puffs out of a small tin, and one long breath.
    def puff(i): return unit(n_(.22, i, 2300, 9500)) * env(.22, (0, 1), (.12, .8), (.22, 0))
    put_('inhaler', [lay((puff(i), 0), (puff(i + 1), -1, .75), (unit(bp(noise(int(1.3 * SR), i), 500, 3000, 1)) * np.sin(np.pi * k(1.3) / 1.3), -8, 1.05)) for i in range(2)], -22)
    # A kettle that has been asking for a while. It rises first.
    def kettle(i): d = 4.2; t = k(d); f = np.interp(t, (0, 1.1, 3.6, d), (1500, 2350, 2410, 1700)) * (1 + .012 * np.sin(2 * np.pi * 7 * t)); ph = 2 * np.pi * np.cumsum(f) / SR; return unit((np.sin(ph) + .35 * np.sin(1.502 * ph)) * (.8 + .2 * wander(d, 22, i)) + .3 * unit(n_(d, i, 1800, 8000))) * env(d, (0, 0), (1.1, 1), (3.6, 1), (d, 0))
    put_('kettle', [kettle(i) for i in range(2)], -18, win=.2)
    put_('cans', [at_([(modal(np.array([890, 1740, 2950, 4300]) * float(R(i * 40 + q).uniform(.8, 1.25)), [.09, .07, .05, .03], [1, .8, .6, .4], .3, i * 40 + q), float(t), float(R(q).uniform(.3, 1))) for q, t in enumerate(np.sort(R(i).beta(1.2, 2.4, 26) * 1.5))], 2.) for i in range(3)], -17)
    # A generator nobody has asked for anything in years. It turns over, it dies; later it runs.
    def fire(d, i, rate, miss=.0): n = int(np.sum(rate) / SR); ph = np.cumsum(rate) / SR; r = R(i); return at_([(lay((thump(86, 44, .1, .025), 0), (nz(.07, .014, 160, 2400, i * 200 + q), -4)), float(np.searchsorted(ph, q) / SR), float(r.uniform(.6, 1))) for q in range(1, n) if r.uniform() > miss], d)
    ramp = lambda d, *p: np.interp(k(d), *zip(*p))
    put_('motor.coughs', [lay((fire(1.8, i, ramp(1.8, (0, 7), (.9, 11), (1.8, 4)), .25), 0), (nz(.4, .08, 120, 1900, i), 1, 1.2), (unit(n_(.7, i, 900, 5000)) * ex(.7, .2), -11, 1.3)) for i in range(2)], -12)
    put_('motor.runs', [lay((fire(4.4, i, ramp(4.4, (0, 6), (1.1, 11), (1.5, 9), (2.6, 21), (4.4, 23)), .06), 0), (shake(i, 60, 4.2, 700), -15, .2)) for i in range(2)], -12, win=.2); put_('motor.stops', [lay((fire(2.6, i, ramp(2.6, (0, 22), (1.2, 12), (2.2, 4), (2.6, 2)), .15), 0), (nz(.3, .07, 120, 1700, i), 0, 2.2)) for i in range(2)], -13)
    put_('beeps', [at_([(shaped(np.sin(2 * np.pi * 2050 * k(.16)) + .2 * np.sin(2 * np.pi * 4100 * k(.16)), .004, .01), .42 * q, 1) for q in range(3)], 1.2)], -21)
    # The arm runs into the last groove, and the room hears itself.
    put_('record.ends', [lay((unit(lp(noise(int(2.8 * SR), i), 3400, 1)) * .3 + unit(grains(2.8, 40, 900, 5000, .002, i)), -8), (lay((thump(140, 80, .1, .02), 0), (nz(.02, .004, 700, 5000, i), -2)), 0, .5), (lay((thump(140, 80, .1, .02), 0), (nz(.02, .004, 700, 5000, i + 1), -2)), -1, 1.83), (knock([310, 720, 1500], .3, i, .05), 3, 2.6)) for i in range(2)], -20)
    # Tape off a roll, bitten through, and the splice takes.
    put_('tape', [lay((unit(rub(.8, i, 240, [1300, 2600, 4400], [.006, .005, .004], .5)) * env(.8, (0, .3), (.7, 1), (.8, 0)), 0), (nz(.05, .008, 900, 7000, i), 0, .95), (unit(grains(.3, 90, 2000, 11000, .0015, i)), 2, 1.5)) for i in range(2)], -18)
    # The works of a big clock: one relay, and a second later again.
    put_('clock', [lay((knock([420, 960, 2150, 4200], .2, i, .022), 0), (thump(170, 110, .06, .015), -4)) for i in range(3)], -18)
    # Sixty basketballs down twenty rows of steel in the dark.
    def ball(i): return modal(np.array([92, 172, 255, 410, 790]) * float(R(i).uniform(.92, 1.1)), [.09, .07, .05, .03, .02], [1, .8, .6, .4, .3], .3, i)
    def balls(i):
        r = R(i); y = []
        for q in range(46):
            t = float(abs(r.normal(0, .55))); gap = float(r.uniform(.24, .34))
            for h in range(9): y.append((ball(i * 900 + q * 11 + h), t, float(r.uniform(.35, 1)))); t += gap * float(r.uniform(.85, 1.1))
        return ship(at_(y, 5.2) * env(5.2, (0, .5), (1, 1), (5.2, .1)), 'gym', .4, 1.4)
    put_('balls', [balls(i) for i in range(2)], -9, win=.2)
    # Nylon brushes as tall as a car, and the belt under it.
    put_('brushes', [make_loop(unit(unit(n_(8.3, i, 300, 4200)) * (.4 + .6 * wander(8.3, 7, i)) + .7 * unit(np.abs(np.sin(2 * np.pi * 1.6 * k(8.3))) * n_(8.3, i + 1, 180, 1400)) + .35 * rumble(8.3, i, 160)), 8.1, .6) for i in range(2)], -16, win=.4, loop=True)
if __name__ == '__main__':
    A = dict(work=work, keys=keys, house=house, stage=stage, lake=lake, lift=lift, small=small)
    for n in sys.argv[1:] or A: A[n]()
