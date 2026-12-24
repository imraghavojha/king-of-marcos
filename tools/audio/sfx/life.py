"""The small situations of missions 1, 4, 12, 13, 14, 15 and 16: four people who snore, a chest that two men carry, music out of something very small, a wedge under a gun, a pipe
somebody knocks on, a dryer with a shoe in it. src/client/audio/detail.ts and cover.ts say which goes where. Noise, struck bodies and computed throats, and one tune, written for this.
No recording is used, so there is nothing to credit. Runs alone, on any machine.
python sfx/life.py [snores chest phones wedge gym town home]     then pack.py sfx"""
from detail import *
def snore(i, d, inn, f, body, wet=.0, whistle=0., puff=.5):
    """A breath in over a palate that flaps, `f` times a second, a stop, and a breath out through the lips. d: the whole breath, inn: how much of it goes in."""
    n = int(d * SR); t = k(d); a = np.where(t < inn, np.sin(np.pi * np.clip(t / inn, 0, 1)) ** .7 * np.interp(t, (0, inn), (.55, 1)), 0); r = R(i)
    w = np.interp(t, (0, .3 * inn, inn), (f * .8, f, f * 1.18)) * (1 + .07 * wander(d, 13, i, -1, 1)); ph = np.cumsum(w) / SR % 1; flap = np.exp(-ph * 6) * (1 - np.exp(-ph * 90)); src = flap * (1 + .5 * noise(n, i)) + .1 * noise(n, i + 1) * flap ** .3
    x = unit(sum(bp(src, q * .86, q * 1.16, 1) * g for q, g in zip(body, (1, .8, .55, .32)))) * a
    q = t - inn - .22; L = d - inn - .3; b = np.where((q > 0) & (q < L), np.sin(np.pi * np.clip(q / L, 0, 1) ** .55) ** 1.4, 0); lips = .7 + .3 * np.sin(2 * np.pi * np.cumsum(np.interp(t, (0, d), (21, 15))) / SR)
    y = x + puff * unit(bp(noise(n, i + 2), 320, 1900, 1)) * b * lips + whistle * np.sin(2 * np.pi * np.cumsum(np.interp(q, (0, L), (1180, 940)) * (1 + .004 * np.sin(2 * np.pi * 5 * t))) / SR) * b ** 2 + wet * unit(grains(d, 70, 500, 2600, .004, i + 3)) * a
    return fade(unit(y), .01, .05)
def snores():
    # The novice at the window: three breaths are eight seconds, and the host counts them (cover.ts). Loud enough to walk under.
    put_('snore.sleeper', [ship(snore(i, 2.52, 1.25 + .05 * i, 31 - i, (190, 420, 980, 2100), .1, 0, .5), 'library', .25, .1) for i in range(3)], -13, win=.3)
    # Three beds: one saws, one whistles when he breathes out, and one stops, for so long that one counts, and starts again with a snort.
    put_('snore.0', [ship(lay(*[(snore(i * 9 + q, 3.1, 1.5, 24, (130, 310, 760, 1500), .15, 0, .45), -q, 3.2 * q) for q in range(2)]), 'room', .2, .2) for i in range(2)], -15, win=.3)
    put_('snore.1', [ship(lay(*[(snore(i * 9 + 40 + q, 2.7, 1.0, 44, (330, 720, 1500, 2600), 0, .5, .35), -1.5 * q, 2.8 * q) for q in range(2)]), 'room', .2, .2) for i in range(2)], -17, win=.3)
    put_('snore.2', [ship(lay((snore(i * 9 + 70, 2., 1.5, 29, (170, 390, 860, 1900), .2, 0, .1), -3), (unit(snore(i * 9 + 71, 1.3, .55, 52, (240, 560, 1250, 2500), .5, 0, .2)), 0, 4.1), (snore(i * 9 + 72, 2.8, 1.4, 28, (170, 390, 860, 1900), .1, 0, .5), -4, 5.2)), 'room', .2, .2) for i in range(2)], -15, win=.3)
    put_('sleeper.shifts', [lay((cloth(.8, i), 0), (groan(.5, i, 21, [230, 520, 1080], [.03, .02, .014]), -5, .1), (shaped(throat(['u', 'o'], .5, [105, 96], .1, i), .1, .2), -4, .45)) for i in range(2)], -19)
def chest():
    # Forty books in oak between two men: a short step each, 1.9 a second, the lid that works, straps, and air through teeth. It covers whoever walks beside it.
    def goes(i):
        D = 8.6; r = R(i); y = [(lay((thump(105, 52, .2, .05), 0), (knock([150, 330, 690], .16, i * 90 + q, .035), -4), (nz(.12, .04, 400, 3200, i * 90 + q), -11)), .53 * q + float(r.uniform(0, .05)), .75 + .25 * (q % 2)) for q in range(16)]
        y += [(groan(.42, i * 77 + q, float(r.uniform(24, 40)), [190, 430, 880, 1500], [.04, .03, .02, .012]), .53 * q + .2, float(r.uniform(.3, .75))) for q in range(16)] + [(unit(bp(noise(int(.4 * SR), i * 31 + q), 600, 3400, 1)) * bell(k(.4), .16, .08), 1.06 * q + .3, .22) for q in range(8)]
        return lay((unit(at_(y, D)), 0), (unit(rub(D, i, 13, [96, 210, 470], [.05, .04, .02])), -9), n=int(D * SR))
    put_('chest.goes', [make_loop(goes(i), 8.5, .3) for i in range(2)], -17, win=.4, loop=True)
    put_('chest.up', [lay((shaped(throat(['e', 'u'], .55, [118, 132, 108], .35, i), .03, .15), -5), (groan(.7, i, 30, [170, 380, 820, 1500], [.05, .04, .03, .02]), 0, .15), (cloth(.3, i), -12)) for i in range(2)], -15)
    put_('chest.down', [lay((thump(88, 40, .4, .09), 0), (knock([110, 240, 520, 1100], .4, i, .06), 0), (knock([130, 290, 600], .3, i + 5, .05), -4, .13), (debris(.4, i, 60, 300, 2400, .1, 3), -16, .1)) for i in range(2)], -13)
    # The strap goes, and then forty volumes on a stone floor, and a lid that follows.
    def crash(i):
        r = R(i); b = [(lay((thump(float(r.uniform(100, 150)), 55, .25, .05), 0), (nz(.1, .02, 260, 4600, i * 80 + q), 0), (knock([150, 340, 640], .2, i * 80 + q, .04), -4)), .28 + float(r.beta(1.2, 3.2)) * 2.1, float(r.uniform(.35, 1))) for q in range(40)]
        return ship(lay((nz(.08, .012, 500, 7000, i), -2), (at_(b, 3.), 0), (thump(80, 34, .6, .13), 1, .26), (knock([92, 205, 440, 900], .5, i, .08), 1, .26), (debris(1.6, i, 140, 700, 6000, .5, 4), -14, .7)), 'library', .55, 1.8)
    put_('books.crash', [crash(i) for i in range(2)], -8, win=.15)
def tune(notes, beat, f0, seed, wave):
    """Notes in half steps from f0, each with its length in beats. None is a rest."""
    t = 0; y = []
    for q, (s, L) in enumerate(notes):
        if s is not None: y.append((wave(f0 * 2 ** (s / 12), L * beat, seed + q), t * beat, 1))
        t += L
    return at_(y, t * beat + .3)
# Written for this, in D, on two feet: eight bars that never quite get to the end.
JIG = [(0, .5), (4, .5), (7, .5), (12, 1), (11, .5), (9, 1), (7, .5), (4, 1), (5, .5), (7, 1), (2, .5), (4, 1.5), (0, .5), (4, .5), (7, .5), (14, 1), (12, .5), (11, 1), (9, .5), (7, 1), (9, .5), (5, .5), (4, .5), (2, .5), (0, 1.5), (7, .5), (9, .5), (11, .5), (12, 1), (16, .5), (14, 1)]
def phones():
    # A hall of drums, two fiddles and a bass, and all of it comes out of a membrane as big as a coin.
    def fiddle(f, d, s): t = k(d * .96); w = f * (1 + .006 * np.sin(2 * np.pi * 5.6 * t)); p = np.cumsum(w) / SR; return shaped(unit(sum(np.sin(2 * np.pi * h * p) / h ** .9 for h in range(1, 12))), .02, .05)
    def music(i):
        b = .272; x = tune(JIG, b, 587.3, i, fiddle); y = tune([(n - 12 if n is not None else n, L) for n, L in JIG], b, 587.3 * 1.002, i + 9, fiddle); D = 9.
        d = at_([(lay((thump(170, 80, .12, .03), 0), (nz(.05, .01, 900, 6000, 5), -4)) if q % 3 == 0 else nz(.04, .012, 2500, 9000, q % 4), q * b * .5, 1 if q % 3 == 0 else .4) for q in range(int(D / (b * .5)))], D); n = int(D * SR)
        z = lay((unit(x), 0), (unit(y), -5), (unit(d), -1), n=n); z = bp(np.tanh(2.6 * unit(z)), 780, 6200, 2); return fade(unit(peak(peak(z, 2300, 8, 2), 3900, 5, 3)), .002, .004)
    put_('phones.loud', [music(3)], -14, win=.4)
    # He hums along, two bars, and one of the notes is never the right one.
    def hum(f, d, s): return shaped(throat(['u'], d * .97, [f * .98, f, f * .99], .12, s), .04, .07)
    put_('phones.hums', [lp(tune([(s + (1 if q == 4 + i else 0) if s is not None else s, L) for q, (s, L) in enumerate(JIG[:11 + i])], .33, 146.8, i * 20, hum), 1500, 1) for i in range(2)], -23, win=.2)
    # Three plates of metal in a box on the wall, and what is left when somebody shoots the box.
    def bars(ns, i): return ship(at_([(modal(np.array([f, f * 2.756, f * 5.4]), [1.1, .35, .12], [1, .28, .08], 2.2, i + q), .42 * q, 1) for q, f in enumerate(ns)], 3.), 'library', .4, .8)
    pa = lambda x: bp(np.tanh(1.6 * unit(x)), 330, 5200, 1)
    put_('chime', [pa(bars((783.99, 659.26, 523.25), 0))], -14, win=.3)
    put_('voice.dead', [lay((nz(.03, .006, 300, 6000, 1), 0), (unit(np.sin(2 * np.pi * np.cumsum(np.interp(k(.7), (0, .7), (610, 70))) / SR)) * ex(.7, .2), -7, .02), (bp(grains(.9, 120, 800, 5000, .003, 2), 500, 4800, 1) * ex(.9, .25), -6, .05))], -15)
def wedge():
    # Oak under three tons of bronze: it comes out with a cry, or it splits. Then the platform goes round by itself until it cannot.
    put_('wedge.out', [ship(lay((groan(.9, i, 34, [240, 520, 1100, 2100], [.05, .04, .03, .02]), 0), (knock([190, 420, 900, 1900], .3, i, .05), 1, .9), (nz(.05, .01, 500, 6000, i), -3, .9), (thump(90, 40, .5, .1), 0, 1.02)), 'open', .3, .6) for i in range(2)], -11)
    def rolls(i): D = 9.2; return lay((unit(groan(D, i, 11, [88, 190, 410, 860], [.12, .09, .06, .04])) * (.55 + .45 * wander(D, 1.3, i)), 0), (unit(groan(D, i + 7, 19, [150, 330, 720, 1500], [.07, .05, .04, .025])) * wander(D, .9, i + 3) ** 2, -2), (rumble(D, i, 120), -5), (unit(grains(D, 90, 260, 2200, .004, i)), -13))
    put_('wedge.rolls', [make_loop(rolls(i), 9., .7) for i in range(2)], -15, (-10, -4, -4, -9, -18), .5, loop=True)
    put_('wedge.rests', [ship(lay((boom(1.2, 38, .25, i), 0), (knock([72, 160, 340, 700], .9, i, .13), 1), (groan(1.5, i, 14, [96, 210, 450], [.1, .07, .05]) * ex(1.5, .6), -4, .1), (debris(1., i, 90, 260, 2600, .3, 6), -14, .15)), 'open', .4, 1.) for i in range(2)], -10)
    # An office stamp: a spring, a rubber plate, and the table under it.
    put_('stamp', [lay((knock([1250, 2350, 4100], .08, i, .012), -12), (lay((thump(135, 62, .22, .045), 0), (knock([180, 390, 820, 1700], .2, i, .035), -1), (nz(.03, .006, 900, 7000, i), -7)), 0, .07), (knock([1100, 2150, 3800], .12, i + 4, .02), -14, .19)) for i in range(3)], -13)
    put_('plane', [lay((unit(n_(.9, i, 900, 6500)) * bell(k(.9), .12, .06), 0), (unit(n_(.9, i + 2, 600, 3200)) * bell(k(.9), .3, .2) * (.6 + .4 * np.sin(2 * np.pi * 27 * k(.9))), -9)) for i in range(2)], -27, win=.1)
def gym():
    # Two short and one long, on a pipe that runs through two rooms. A spoon does it. From the other end of it the high partials are gone, and it hums.
    def pipe(i, far): tap = lambda q, h: lay((modal(np.array([412, 968, 1730, 2790, 4120]) * (1 + .004 * R(i).uniform(-1, 1)), np.array([.5, .32, .2, .12, .07]) * h, [1, .8, .7, .45, .3], .9 * h + .2, i * 9 + q), 0), (nz(.012, .003, 1500, 9000, i + q), -8)); y = at_([(tap(0, .4), 0, .8), (tap(1, .4), .23, .75), (tap(2, 1.5), .52, 1), (nz(.32, .1, 700, 3000, i) , .52, .08)], 2.2); return ship(lp(y, 1150, 2) if far else y, 'room', .5 if far else .25, .5)
    put_('pipe.knock', [pipe(i, False) for i in range(2)], -16); put_('pipe.answer', [pipe(i + 5, True) for i in range(2)], -20)
    # A shoe in a drum of sheet metal, once round in 1.1 seconds, and the motor under it.
    def dryer(i): D = 8.9; m = unit(sum(np.sin(2 * np.pi * 59.7 * h * k(D) + h) / h ** 1.1 for h in (1, 2, 3, 4, 6))) + .5 * unit(n_(D, i, 160, 900)); return lay((m, -10), (at_([(lay((thump(120, 58, .3, .07), 0), (knock([118, 260, 590, 1240], .4, i * 20 + q, .07), -2), (thump(100, 60, .18, .04), -7, .19)), 1.1 * q + float(R(i * 20 + q).uniform(0, .05)), float(R(q).uniform(.7, 1))) for q in range(8)], D), 0), n=int(D * SR))
    put_('dryer', [make_loop(dryer(0), 8.8 + .0, .1)], -17, win=.4, loop=True)
    # A treadmill, and one who has walked to Rome on it. Then the button.
    def belt(i): D = 2.6; s = np.interp(k(D), (0, .1, 2.1, D), (1, 1, .04, 0)); p = np.cumsum(s) / SR; return lay((unit(sum(np.sin(2 * np.pi * h * 118 * p) / h for h in (1, 2, 3, 5, 8)) + .35 * np.sin(2 * np.pi * 1130 * p)) * s ** .6, 0), (unit(n_(D, i, 300, 3800)) * s ** 1.2 * (.6 + .4 * np.sin(2 * np.pi * 7 * p)), -3), (knock([140, 320, 760], .3, i, .05), -3, 2.15), (lay((np.sin(2 * np.pi * 1760 * k(.12)) * bell(k(.12), .06, .04), 0)), -9, 0))
    put_('belt.stops', [belt(i) for i in range(2)], -16, win=.2)
    # A mare with colic. And then she is well, and there is only one sound that says so. It goes on for as long as she likes.
    def ill(i): d = 2.; return ship(lay((shaped(throat(['o', 'u', 'o'], d, [92, 118, 104, 72], .3, i), .3, .7), 0), (unit(bp(noise(int(d * SR), i), 180, 900, 1)) * np.sin(np.pi * k(d) / d) ** 2, -6), (snort(i), -8, 1.7)), 'open', .25, .4)
    put_('mare.ill', [ill(i) for i in range(2)], -15, win=.2)
    def well(i):
        d = 2.9 + .4 * i; t = k(d); f = np.interp(t, (0, .25, 1.1, 1.7, 2.3, d), (46, 74, 58, 83, 52, 27)) * (1 + .13 * wander(d, 17, i, -1, 1)); p = np.cumsum(f) / SR % 1; s = np.exp(-p * 5.5) * (1 - np.exp(-p * 60)) * (1 + .35 * noise(len(t), i)); a = np.interp(t, (0, .06, .5, 1.3, 1.42, 1.6, 2.4, d), (0, 1, .85, .9, .3, 1, .6, 0))
        return ship(lay((unit(sum(bp(s, q * .8, q * 1.25, 1) * g for q, g in ((170, 1), (360, .9), (820, .5), (1700, .2)))) * a, 0), (unit(lp(s, 130, 1)) * a, -3), (snort(i + 3), -5, d + .15)), 'open', .3, .5)
    put_('mare.well', [well(i) for i in range(2)], -12, win=.2)
def town():
    # A horn with a loose wire: two reeds a third apart, and a contact that spits. It does not stop, so it is a loop.
    def horn(i): D = 6.4; t = k(D); a = np.where(wander(D, 9, i) > .1, 1., .25); a = lp(a, 60, 1); return unit(np.tanh(1.7 * (sum(np.sin(2 * np.pi * 415 * h * t) / h ** .8 for h in range(1, 9)) + sum(np.sin(2 * np.pi * 349 * h * t) / h ** .8 for h in range(1, 9))))) * a * (1 + .03 * np.sin(2 * np.pi * 3.1 * t)) + .12 * unit(grains(D, 40, 1200, 8000, .002, i)) * (1 - a)
    put_('horn.stuck', [make_loop(lp(horn(1), 5200, 1), 6.2, .2)], -13, win=.3, loop=True)
    # A counter in a hand: a click down, a smaller one up. And the wheel that takes it back to nought.
    def click(i): return lay((knock([1650, 3100, 5200], .06, i, .008), 0), (nz(.01, .002, 2500, 11000, i), -3), (knock([1400, 2700, 4600], .05, i + 3, .006), -8, .085))
    put_('clicker', [click(i) for i in range(4)], -17); put_('clicker.back', [at_([(knock([1900, 3500, 5600], .04, i * 20 + q, .005), .034 * q, .5 + .5 * (q == 13)) for q in range(14)], .7) for i in range(2)], -19)
    # A car that knows its key, twice.
    put_('car.chirp', [ship(at_([(np.sin(2 * np.pi * np.cumsum(np.interp(k(.075), (0, .075), (2350, 2950 - 200 * q))) / SR) * bell(k(.075), .037, .02), .17 * q, 1) for q in range(2)], .4), 'street', .35, .5)], -14)
def home():
    # New Year's Day. A dog's tail on boards, five gulls who have seen bread, an iron on a wet shirt, and eight telephones from eight different years: every tune written for this.
    put_('tail', [at_([(lay((thump(170, 90, .09, .025), 0), (knock([210, 470, 980], .08, i * 20 + q, .016), -4)), .19 * q + float(R(i * 20 + q).uniform(0, .03)), float(R(i * 9 + q).uniform(.55, 1))) for q in range(8)], 1.7) for i in range(3)], -20)
    def gull(i, f, n): r = R(i); return at_([(shaped(unit(sum(np.sin(2 * np.pi * h * np.cumsum(np.interp(k(.3), (0, .07, .3), (f * .74, f, f * .66)) * (1 + .02 * np.sin(2 * np.pi * 31 * k(.3)))) / SR) / h ** .7 for h in range(1, 7)) * (1 + .3 * noise(int(.3 * SR), i + q))), .02, .1), .34 * q, .9 ** q * float(r.uniform(.7, 1))) for q in range(n)], .34 * n + .1)
    put_('gulls', [ship(lay(*[(gull(i * 10 + q, float(R(i * 10 + q).uniform(900, 1350)), 2 + (q + i) % 3), -2.5 * q, .31 * q) for q in range(5)]), 'open', .3, .5) for i in range(3)], -17)
    put_('iron', [lay((unit(n_(1.3, i, 1700, 9500)) * env(1.3, (0, 0), (.05, 1), (.5, .4), (1.3, 0)), 0), (thump(120, 60, .16, .04), -8), (cloth(.9, i), -12, .1)) for i in range(2)], -20, win=.1)
    sq = lambda f, d, s: shaped(np.sign(np.sin(2 * np.pi * f * k(d))) * .6, .002, .01); fm = lambda f, d, s: np.sin(2 * np.pi * f * k(d) + 2.2 * np.exp(-k(d) / .09) * np.sin(2 * np.pi * 3 * f * k(d))) * np.exp(-k(d) / .28)
    bells_ = lambda f, d, s: modal(np.array([f, f * 1.52, f * 2.7]), [.09, .06, .03], [1, .7, .4], d, s)
    ring = [tune([(q % 2 * 3, .5) for q in range(24)], .08, 1480, 0, bells_), tune([(0, .5), (7, .5), (12, .5), (7, .5), (3, 1), (None, .5), (0, .5), (7, .5), (15, .5), (12, 1)], .22, 740, 1, sq), tune([(12, .5), (11, .5), (7, .5), (4, 1.5), (12, .5), (14, .5), (9, 1.5)], .2, 659, 2, sq), tune([(0, .25), (0, .25), (12, .5), (None, .5)] * 3, .3, 988, 3, sq),
            tune([(0, 1), (4, .5), (9, 1.5), (7, .5), (2, 1.5)], .24, 880, 4, fm), tune([(16, .25), (12, .25), (7, .25), (12, .25)] * 4, .3, 587, 5, fm), tune([(0, .5), (2, .5), (5, .5), (9, 1), (5, .5), (10, 1.5)], .21, 698, 6, fm), tune([(0, 1.6), (None, .8), (0, 1.6)], .5, 440, 7, lambda f, d, s: shaped(unit(np.sin(2 * np.pi * f * k(d)) + np.sin(2 * np.pi * 480 * k(d))), .01, .02))]
    for q, y in enumerate(ring): put_(f'ring.{q}', [bp(unit(y), 420, 7000, 1)], -18, win=.2)
if __name__ == '__main__':
    A = dict(snores=snores, chest=chest, phones=phones, wedge=wedge, gym=gym, town=town, home=home)
    for n in sys.argv[1:] or A: A[n]()
