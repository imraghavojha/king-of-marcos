"""The two or three sounds each mission is remembered by, and what a big moment hits and leaves behind. src/client/audio/picture.ts says where they belong.
Noise, struck bodies and computed throats. No recording is used, so there is nothing to credit. Runs alone, on any machine.
python sfx/places.py [water wood steel air halls moments]     then pack.py sfx"""
from ranks import *
ex = lambda d, t: np.exp(-k(d) / t)
def far_(y, cut, wet=.6, room='street'): x = lp(np.concatenate([y, np.zeros(int(.8 * SR))]), cut, 1); return fade(unit(x) + wet * unit(mono(conv(x, space_ir(room)))[:len(x)]), .001, .3)
def drop(i, lo, hi, t=.05):
    """A drop closes a bubble: a sine that climbs while it dies, after the smallest of clicks."""
    r = R(i); d = .35; f = r.uniform(lo, hi); return lay((np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.minimum(1, k(d) / .06))) / SR) * ex(d, t) * np.minimum(1, k(d) / .002), 0, .012), (nz(.02, .003, 1800, 9000, i), -9))
def at_(parts, D):
    """(sound, second, gain) in D seconds."""
    y = np.zeros(int(D * SR)); [add(y, x, int(t * SR), g) for x, t, g in parts]; return y
def groan(d, i, f0, body, ring, lo=0., hi=1.): return unit(rub(d, i, f0, body, ring, .55) * wander(d, 1.6, i + 3, lo, hi) ** 1.5 * np.sin(np.pi * k(d) / d) ** .6)
def water():
    save_('drop.gutter', [lay((drop(i, 620, 1300), 0), (drop(i + 40, 900, 1900, .03), -8, float(R(i).uniform(.09, .2)))) for i in range(6)], -24, bank='world')
    save_('drop.well', [far_(lay((drop(i + 60, 380, 820, .09), 0), (drop(i + 80, 700, 1200, .05), -12, .16)), 3200, 1.1, 'cathedral') for i in range(6)], -24, bank='world')
    save_('oar.far', [far_(lay((groan(.6, i, 31, [260, 520, 840], [.02, .015, .01]), -8), (bp(noise(int(.7 * SR), i), 300, 1900, 1) * np.sin(np.pi * k(.7) / .7) ** 2, -1, .42), *[(drop(i * 9 + q, 700, 1500), -11 - q, 1.05 + .13 * q) for q in range(5)]), 2100, .5, 'open') for i in range(4)], -25, bank='world')
    def growl(i): d = 9.; x = lp(noise(int(d * SR), i), 90, 2) * wander(d, 1.1, i, .4, 1); return unit(x) + .5 * unit(bp(noise(int(d * SR), i + 5), 90, 420, 1) * wander(d, 2.6, i + 1, .3, 1)) + .12 * unit(bp(noise(int(d * SR), i + 9), 420, 2400, 1) * wander(d, 4, i + 2))
    save_('flood.growl', [make_loop(growl(i), 8, .9) for i in range(2)], -22, loop=True, bank='world', bal=(-4, -4, -9, -16, -26))
    save_('pool.lap', [make_loop(mono(conv(sum(np.roll(bp(noise(int(9 * SR), i + q), 240 + 60 * q, 1500, 1) * wander(9, 1.7, i + 7 * q) ** 4, 0) for q in range(3)), space_ir('gym')))[:int(9 * SR)], 8, .9) for i in range(2)], -30, loop=True, bank='world')
def wood():
    save_('trunk.knock', [far_(lay((knock([112, 246, 415, 730], .5, i, .11), 0), (thump(120, 58, .3, .08), -2), (knock([150, 300, 520], .4, i + 9, .08), -7, float(R(i).uniform(.18, .5)))), 1700, .5) for i in range(5)], -19, bank='world')
    save_('hull.creak', [groan(1.7, i, 17, [190, 385, 610, 980], [.035, .025, .018, .012]) for i in range(4)], -26, bank='world', bal=(-30, -8, -3, -7, -18))
    save_('axle', [far_(lay((groan(2.8, i, 58, [420, 870, 1330, 2100], [.05, .04, .025, .014]), 0), (groan(2.8, i + 20, 9, [84, 170, 290], [.06, .05, .03]), -2)), 2600, .5) for i in range(4)], -18, bank='world', win=.3, bal=(-16, -6, -4, -5, -16))
    save_('fly.rope', [far_(lay((groan(1.2, i, 44, [540, 900, 1480], [.018, .012, .008]), 0), (knock([190, 420, 800], .2, i, .04), -4, 1.0)), 4200, .4, 'hall') for i in range(4)], -25, bank='world')
    save_('spoon', [lay((modal(np.array([1720, 3310, 4870, 7400]) * R(i).uniform(.8, 1.2), [.09, .06, .04, .02], [1, .6, .5, .2], .3, i), 0), (nz(.03, .008, 1500, 7000, i), -8), (bp(noise(int(.12 * SR), i), 1800, 6000, 1) * bell(k(.12), .06, .02), -16, .09)) for i in range(7)], -28, bank='world')
def steel():
    save_('chain.sway', [unit(at_([(knock([1130, 1890, 2740, 4100], .18, i * 17 + q, .03), float(R(i * 7 + q).uniform(0, 1.3)), float(R(i + q).uniform(.2, 1))) for q in range(9)], 1.6)) for i in range(4)], -27, bank='world')
    save_('mast.creak', [far_(groan(2.4, i, 23, [146, 392, 733, 1210, 1960], [.3, .22, .15, .1, .06]), 2600, .7, 'stadium') for i in range(4)], -22, bank='world', win=.3, bal=(-22, -8, -3, -6, -15))
    save_('tower.groan', [far_(lay((groan(3.6, i, 7.5, [47, 94, 163, 288, 512], [.5, .4, .3, .2, .1]), 0), (groan(3.6, i + 9, 15, [310, 640, 1180], [.2, .15, .08]), -9)), 1900, .8, 'garage') for i in range(4)], -16, bank='world', win=.3, bal=(-7, -4, -5, -10, -20))
    save_('halyard', [far_(at_([(knock([2210, 3480, 5120], .35, i + q, .07), t, g) for q, (t, g) in enumerate(((0, 1), (float(R(i).uniform(.2, .34)), .5), (float(R(i + 5).uniform(.6, .9)), .7)))], 1.75), 5200, .4, 'open') for i in range(4)], -27, bank='world')
    save_('roof.tick', [far_(lay((knock([860, 1720, 2950], .2, i, .03), 0), (knock([240, 510], .3, i, .06), -5)), 3800, 1, 'hall') for i in range(5)], -28, bank='world')
    save_('forge.hammer', [far_(lay((modal(np.array([1.0, 2.71, 4.16, 5.43, 6.8]) * 905 * R(i).uniform(.94, 1.06), [.34, .26, .2, .12, .08], [1, .8, .6, .4, .25], 1.1, i), 0), (nz(.02, .004, 1200, 9000, i), -3), (thump(180, 85, .15, .04), -5)), 5600, .5, 'garage') for i in range(6)], -18, bank='world', bal=(-24, -12, -6, -3, -6))
    save_('engine.tick', [knock([2380, 4120, 6300], .09, i, .012) for i in range(6)], -31, bank='world')
    save_('hazard.tick', [make_loop(np.tile(lay((knock([1450, 2600], .05, 1, .006), 0), (knock([1150, 2100], .05, 2, .006), -4, .36), n=int(.72 * SR)), 12), 8, .3)], -34, loop=True, bank='world')
def air():
    def howl(i):
        d = 11.; n = int(d * SR); x = noise(n, i); y = np.zeros(n); f = wander(d, .55, i, 210, 520); g = wander(d, .8, i + 1) ** 1.6; ph = np.cumsum(f) / SR
        for h, a in ((1, 1), (1.49, .55), (2.02, .35)): q = lp(x, 14, 2); y += a * unit(q * np.sin(2 * np.pi * ph * h) + lp(np.roll(x, 7001), 14, 2) * np.cos(2 * np.pi * ph * h))
        return y * g + .35 * unit(bp(x, 160, 1400, 1)) * wander(d, .6, i + 4, .2, .8)
    save_('wind.howl', [make_loop(howl(i), 10, 1) for i in range(2)], -27, loop=True, bank='world', bal=(-22, -5, -3, -13, -26))
    save_('torch.flutter', [make_loop(lp(noise(int(7 * SR), i), 240, 1) * wander(7, 11, i) ** 2 * 3 + .1 * unit(grains(7, 26, 900, 6000, .003, i)), 6, .6) for i in range(2)], -31, loop=True, bank='world', bal=(-9, -4, -5, -11, -18))
    save_('grass.wind', [make_loop(bp(noise(int(11 * SR), i), 1400, 7800, 1) * wander(11, .8, i, .15, 1) ** 1.7 + .4 * bp(noise(int(11 * SR), i + 3), 250, 900, 1) * wander(11, .8, i, .15, 1), 10, 1) for i in range(2)], -33, loop=True, bank='world')
    save_('flag.flap', [unit(at_([(nz(.09, .022, 180, 2600, i * 9 + q), float(t), float(R(i + q).uniform(.4, 1))) for q, t in enumerate(np.cumsum(R(i).uniform(.05, .14, 9)))], 1.4)) for i in range(5)], -23, bank='world', bal=(-15, -5, -4, -7, -14))
    save_('paper.flutter', [unit(grains(1.3, 5200, 1500, 8000, .002, i) * wander(1.3, 13, i) ** 2 * np.sin(np.pi * k(1.3) / 1.3)) for i in range(5)], -29, bank='world')
    # They march where you cannot see them. More in the floor than in the ear.
    def under(i): d = 9.6; y = men([lp(thump(74, 41, .24, .07), 160, 1) for _ in range(4)], d + 1, 34, i, (-10, 0), (-3, 2), (90, 210)); t = k(len(y) / SR)[:len(y)]; return y * (.35 + .65 * np.exp(-((t % .6) / .13) ** 2)) + .06 * unit(men([unit(knock([1900, 2700, 4100], .1, q, .015)) for q in range(6)], d + 1, 9, i, (-16, -4), (-3, 3), (1200, 2400)))
    save_('host.under', [make_loop(under(i), 9.6, .6) for i in range(2)], -25, loop=True, bank='world', bal=(-3, -4, -14, -22, -34))
def halls():
    # Men who sing for themselves, a long way inside. A fifth, and one line that goes three steps up and comes home.
    def chant(i):
        T = 12.; y = np.zeros(int((T + 2) * SR)); line = [0, 2, 3, 2, 0, -2, 0]; ts = [0, 2.2, 3.7, 5.1, 6.6, 8.7, 9.8]; ds = [2.5, 1.8, 1.7, 1.8, 2.4, 1.4, 2.9]
        for m in range(9):
            r = R(i * 50 + m); base = 98 * 2 ** (r.normal(0, .06) / 12) * (1.5 if m % 3 == 2 else 1)
            for s, t, d in zip(line, ts, ds): f = base * 2 ** (s / 12); add(y, shaped(throat([str(r.choice(['o', 'u', 'a'])), str(r.choice(['o', 'e', 'a']))], d, [f * .985, f, f * 1.003, f * .995], .16, i * 100 + m * 9 + int(t * 7)), .25, .5), int((t + abs(r.normal(.03, .05))) * SR), db(r.uniform(-7, 0)))
        return mono(conv(lp(y, 1500, 1), space_ir('cathedral')))[:len(y)]
    save_('chant.far', [make_loop(chant(i), 13, 1.2) for i in range(2)], -31, loop=True, bank='world', bal=(-34, -4.5, -2.8, -13, -30))
    # Somebody else's evening, through a metre of concrete.
    save_('stomp.above', [far_(at_([(lp(lay((thump(92, 44, .4, .1), 0), (dec(lp(noise(int(.4 * SR), i + q), 200, 1), .06), -8)), 170, 1), t, g) for q, (t, g) in enumerate(((0, 1), (.42, .85), (.84, 1.1)))], 2.4), 240, .5, 'garage') for i in range(3)], -17, bank='world', win=.1)
    hum = lambda f, d, i: sum(np.sin(2 * np.pi * f * h * k(d) + h) / h ** 1.1 for h in (1, 2, 3, 5, 7)) * wander(d, 3, i, .85, 1)
    save_('lamp.hum', [make_loop(hum(120, 6.5, 1) + .05 * noise(int(6.5 * SR), 1), 6, .4)], -36, loop=True, bank='world'); save_('lab.hum', [make_loop(unit(hum(60, 8.5, 2)) + .5 * unit(bp(noise(int(8.5 * SR), 2), 220, 1300, 1)) * wander(8.5, .5, 2, .8, 1), 8, .4)], -33, loop=True, bank='world')
    def ball(i):
        y = np.zeros(int(4.2 * SR)); t, gap, a = 0., .56 + .04 * i, 1.
        while gap > .035 and t < 3: add(y, unit(lay((thump(190, 118, .12, .03), 0), (nz(.02, .005, 600, 3000, int(t * 99)), -7), (knock([97, 340], .16, i, .04), -5))) * a, int(t * SR)); t += gap; gap *= .77; a *= .8
        return far_(y, 3000, 1.2, 'hall')
    save_('ball.far', [ball(i) for i in range(3)], -22, bank='world')
    save_('chalk', [unit(lay(*[(bp(noise(int(d * SR), i * 9 + q), 1700, 7000, 1) * np.sin(np.pi * k(d) / d) ** .4 * (1 + .6 * np.sign(np.sin(2 * np.pi * 140 * k(d)))), -float(R(i + q).uniform(0, 7)), float(t)) for q, (t, d) in enumerate(((0, .12), (.2, .22), (.55, .09), (.72, .3)))], (knock([1900, 3300], .05, i, .006), -2, 1.12))) for i in range(4)], -30, bank='world')
    save_('bell.school', [far_(at_([(modal(np.array([1, 2.4, 3.9, 5.2]) * 1480, [.4, .3, .2, .1], [1, .7, .5, .3], .5, 3), q * .047, 1) for q in range(52)], 3.1), 5200, .5, 'hall')], -20, bank='world', win=.3)
def moments():
    # The blow you feel first: floor, then the thing itself, then what falls from the ceiling. Three sizes in one recording set; the code says how big.
    def hit(i): return lay((boom(2.4, 34 + 2 * i, .55, i), 0), (knock([61, 104, 178, 300], .9, i, .2), -2), (dec(bp(noise(int(1.6 * SR), i), 90, 2600, 1), .16, .004), -3, .012), (unit(debris(2.2, i, 900, 400, 5200, .5, 40)), -14, .16))
    save_('moment.hit', [hit(i) for i in range(4)], -11, bank='world', win=.1, bal=(-4, -4, -7, -10, -15))
    def finish(i):
        r = R(i); d = 6.5; y = lay((boom(3.4, 28, 1.1, i), 0), (lp(noise(int(d * SR), i), 420, 1) * np.minimum(1, k(d) / .05) * ex(d, 1.5) * wander(d, 9, i, .5, 1), -1), (bp(noise(int(d * SR), i + 3), 300, 3400, 1) * np.minimum(1, k(d) / .2) * ex(d, .9), -9), (unit(debris(d, i, 2200, 260, 5600, 1.4, 160)), -10, .3)); [add(y, boom(1.6, 40 + 9 * q, .3, i * 7 + q) * float(r.uniform(.4, .8)), int((.35 + .37 * q + r.uniform(0, .2)) * SR)) for q in range(6)]; return y[:int(d * SR)]
    save_('moment.finish', [finish(i) for i in range(2)], -8, bank='world', win=.2, bal=(-4, -4, -7, -10, -15))
    # Afterwards. Dust has a sound: it settles, a stone finds its place, water runs somewhere.
    def after(i): d = 10.; y = .3 * unit(bp(noise(int(d * SR), i), 2400, 8000, 1) * wander(d, 1.2, i, .3, 1)) + .25 * unit(grains(d, 34, 700, 5200, .003, i)) + .16 * unit(lp(noise(int(d * SR), i + 1), 160, 1)); r = R(i); [add(y, knock([r.uniform(240, 700), r.uniform(900, 2000)], .14, q, .02) * float(r.uniform(.1, .5)), int(r.uniform(.2, 9) * SR)) for q in range(9)]; return y[:int(d * SR)]
    save_('after.air', [make_loop(after(i), 9, .9) for i in range(2)], -34, loop=True, bank='world')
if __name__ == '__main__':
    A = dict(water=water, wood=wood, steel=steel, air=air, halls=halls, moments=moments)
    for n in sys.argv[1:] or A: A[n]()
