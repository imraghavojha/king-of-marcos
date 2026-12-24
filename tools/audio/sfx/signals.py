"""What missions 5, 6 and 7 announce by name (content/missions/SIGNALS.md): bells in the fog, a hall that slides into a lake, rows of seats that shut, a wedge that jumps out of a dam. src/client/audio/signals.ts says which goes where.
Noise, struck bodies and computed throats. No recording is used, so there is nothing to credit. Runs alone, on any machine.
python sfx/signals.py [bells lake court seats river wave]     then pack.py sfx"""
from tells import *
def put_(id, xs, L=-15, bal=None, win=.05, **q): save_('sig.' + id, xs, L, bank='world', bal=bal, win=win, **q)
def cast(f, d, i, warm=1., n=9):
    """A cast bell: hum, prime, tierce, quint, nominal, each of them two that beat against each other."""
    r = R(i); p = np.array([.5, 1, 1.19, 1.5, 2, 2.51, 3.01, 4.1, 5.3][:n]); t = np.array([1.5, .9, .62, .4, .45, .24, .2, .13, .09][:n]) * d * .34; g = np.array([.7, 1, .75, .35, .9, .5, .4, .3, .2][:n]) ** warm
    w = np.minimum(1, (d - k(d)) / (.45 * d)) ** 2; return lay((modal(f * p, t, g, d, i) * w, 0), (modal(f * p * (1 + r.uniform(.0012, .004, len(p))), t, g, d, i + 9) * w, -3), (nz(.05, .008, 800, 6000, i), -14), (thump(f * .9, f * .5, .2, .05), -9))
def splash(d, i, lo=220, hi=5200): return unit(n_(d, i, lo, hi) * np.interp(k(d), (0, .04, .25 * d, d), (0, 1, .5, 0)) ** 1.5 + .5 * unit(grains(d, 260, 700, 5000, .004, i)) * np.interp(k(d), (0, .15 * d, d), (0, 1, 0)))
def rumble(d, i, cut=150): return unit(lp(noise(int(d * SR), i), cut, 2) * wander(d, 5, i, .5, 1))
def gulp(d, i, a, b): t = k(d); f = np.interp(t, (0, d), (a, b)) * (1 + .1 * wander(d, 14, i, -1, 1)); return unit(np.sin(2 * np.pi * np.cumsum(f) / SR) * (.3 + .7 * np.abs(np.sin(2 * np.pi * np.interp(t, (0, d), (7, 13)) * t))) * np.sin(np.pi * t / d) ** .5)
def ship(y, room='open', wet=.4, tail=1.2): return echo(y, room, wet, tail)
def bells():
    put_('bell.hall', [ship(cast(98, 6.5, i), 'hall', .4, 1) for i in range(2)], -12, win=.2)
    # Three over the water, each with its own note, a fourth and a fifth apart. The fourth sits in somebody's coat.
    for q, f in enumerate((294, 392, 247)): put_(f'bell.{q}', [ship(cast(f, 4.2, 20 + q * 5 + i, 1.1), 'open', .35, .6) for i in range(2)], -14, win=.1)
    put_('bell.coat', [ship(cast(523, 3.2, 41 + i, .9), 'open', .3, .5) for i in range(2)], -14, win=.1); put_('bell.wool', [lay((lp(cast(523, .5, 50 + i, 1.4)[:int(.22 * SR)] * ex(.22, .035), 900, 1), 0), (thump(160, 90, .12, .03), -3), (cloth(.2, i), -14)) for i in range(4)], -22)
    put_('bell.held', [lay((cast(294, 1., 60 + i)[:int(.13 * SR)] * ex(.13, .04), 0), (nz(.06, .015, 300, 2200, i), -2, .05), (thump(150, 90, .1, .03), -6, .05)) for i in range(3)], -20)
    # A small one, shaken: both sides of the clapper, never even.
    def hand(i): r = R(i); return at_([(cast(1480 * (1 + .003 * q), .7, 70 + q % 3, .8, 6), .083 * q + float(r.uniform(0, .02)), .6 + .4 * (q % 2)) for q in range(7)], 1.2)
    put_('bell.hand', [hand(i) for i in range(5)], -16); put_('rope.pull', [lay((groan(.9, i, 42, [260, 540, 1100], [.02, .014, .01]), 0), (knock([210, 460], .2, i, .04), -5, .7)) for i in range(3)], -20)
def lake():
    # The roof of the ballroom: one sheet gives, then all of them, and it rains glass for three seconds.
    def pane(i, s=1.): return modal(np.array([1800, 2900, 4300, 6700, 9100]) * R(i).uniform(.7, 1.5) * s, [.12, .1, .08, .05, .03], [1, .9, .8, .6, .4], .5, i)
    def glass(i): r = R(i); y = [(lay((nz(.25, .06, 700, 11000, i), 0), (thump(130, 60, .4, .1), -2), (knock([310, 620, 1190], .4, i, .07), -5)), 0, 1.4), (nz(.5, .14, 900, 10000, i + 1), .07, .9)]; return ship(at_(y + [(pane(i * 200 + q), float(.05 + abs(r.normal(.5, .75))), float(r.uniform(.08, .5))) for q in range(150)], 4.2), 'hall', .35, 1)
    put_('glass.roof', [glass(i) for i in range(2)], -9)
    # Floor and walls come apart along a line, and then a hundred tons of ballroom are moving.
    def tears(i):
        d = 5.5; r = R(i); y = at_([(lay((nz(.08, .014, 300, 6000, i * 50 + q), 0), (knock([95, 210, 480, 910], .4, i * 50 + q, .07), 1), (thump(90, 40, .3, .08), -2)), float(t), float(r.uniform(.4, 1))) for q, t in enumerate(np.sort(r.uniform(0, 3.4, 22)))], d)
        return ship(unit(y) + .9 * unit(rub(d, i, 17, [58, 121, 236, 470], [.12, .09, .06, .04], .5)) * env(d, (0, 0), (.6, 1), (4, .8), (d, 0)) + .6 * rumble(d, i, 90) * env(d, (0, 0), (1, 1), (d, 0)), 'hall', .3, .8)
    put_('hall.tears', [tears(i) for i in range(2)], -9, (-6, -4, -5.5, -9, -15), .2); put_('water.windows', [ship(lay((boom(2, 34, .5, i), 0), (splash(3.4, i, 160, 6000), 0, .05), (splash(2.6, i + 5, 300, 7000), -4, .5), (nz(.5, .12, 1200, 9000, i), -7, .16)), 'hall', .35, 1) for i in range(2)], -9, win=.2)
    def drains(i): d = 3.6; return lay((splash(d, i, 200, 3600), 0), (unit(sum(np.pad(drop(i * 20 + q, 500, 1500), (int(.11 * q * SR), int(4 * SR)))[:int(d * SR)] for q in range(26))), -5), (rumble(d, i, 200) * env(d, (0, 1), (d, 0)), -7))
    put_('water.drains', [drains(i) for i in range(2)], -15, win=.2)
    # Longer than the roof, and alive. You feel the lake lift before you hear it.
    def swell(i, d=5.): t = k(d); w = np.sin(np.pi * t / d) ** 2; return unit(np.sin(2 * np.pi * np.cumsum(np.interp(t, (0, d / 2, d), (34, 46, 31))) / SR) * w + .8 * rumble(d, i, 85) * w + .16 * n_(d, i, 200, 1500) * np.roll(w, int(.5 * SR)) * wander(d, 5, i))
    put_('deep.swell', [swell(i) for i in range(2)], -13, (-1.8, -5.5, -15, -24, -36), .3)
    # A boat goes down as if on a rope: the hull cries, the water closes, one last bubble.
    def takes(i): return ship(lay((groan(1.1, i, 28, [140, 310, 560, 980], [.06, .05, .03, .02]), 0), (knock([88, 190, 410], .5, i, .08), 2, .05), (splash(1.5, i, 180, 4200), 1, .5), (gulp(1.6, i, 170, 62), 0, .9), (swell(i + 3, 3.4), 2, .5), (gulp(.4, i + 4, 90, 210), -3, 3.1), (gulp(.25, i + 5, 140, 330), -7, 3.8)), 'open', .3, .8)
    put_('deep.takes', [takes(i) for i in range(2)], -11, win=.2); put_('hull.bump', [lay((knock([72, 151, 298, 560], .6, i, .09), 0), (thump(85, 34, .5, .12), 1), (splash(.7, i, 300, 3800), -8, .12), (groan(.8, i, 24, [150, 320, 610], [.05, .04, .02]), -8, .1)) for i in range(3)], -12)
    put_('lamps.out', [ship(at_([(lay((nz(.05, .012, 500, 4500, 500 + q), 0), (n_(.3, 540 + q, 1200, 6000) * ex(.3, .08), -10, .02)), .012 * q, .6) for q in range(14)], .7), 'open', .4, .8)], -20)
    put_('light.under', [unit(sum(np.sin(2 * np.pi * f * k(5.) + f) * wander(5., .9, int(f), .3, 1) for f in (131, 196, 262, 393, 524)) + .3 * n_(5., 1, 300, 900)) * np.sin(np.pi * k(5.) / 5) ** 1.3], -24, win=.3)
def court():
    # He reads as one walks over stones. No word of any language, over a tin loudspeaker that hates him.
    def pa(y, i): x = bp(np.concatenate([np.zeros(int(.12 * SR)), y, np.zeros(int(.3 * SR))]), 420, 3100, 2); return echo(lay((np.tanh(3.2 * unit(x)) + .05 * unit(hp(noise(len(x), i), 1500)), 0), (nz(.02, .004, 600, 4000, i), -6), (nz(.02, .004, 600, 4000, i + 1), -8, len(x) / SR - .05)), 'gym', .6, 1.3)
    def name(i):
        r = R(i); y = []; b = float(r.uniform(112, 124))
        for q in range(int(r.integers(3, 6))): d = float(r.uniform(.13, .3)); y += [shaped(throat([str(r.choice(list('aeiou')))], d, [b * 1.02, b * (.96 if q else 1.08)], .3, i * 9 + q), .015, .04), np.zeros(int(float(r.choice([.02, .05, .34], p=[.45, .3, .25])) * SR))]
        return np.concatenate(y)
    put_('pa.name', [pa(name(i), i) for i in range(8)], -17, win=.2); put_('pa.on', [echo(lay((nz(.03, .006, 300, 4000, 1), 0), (bp(grains(.9, 90, 500, 3600, .004, 2), 420, 3400, 1), -6, .05), (np.sin(2 * np.pi * 120 * k(1.1)), -17), (lp(shaped(throat(['a'], .2, [120, 112], .3, 3), .02, .08), 2600, 1), -9, .62)), 'gym', .5, 1)], -18)
    # A chain runs out through timber, and a gate falls flat into straw.
    def gate(i): links = [(knock([980, 1670, 2510, 3900], .16, i * 40 + q, .02), .045 * q * (1 - .012 * q), .5 + .4 * float(R(i + q).uniform())) for q in range(15)]; return echo(lay((at_(links, 1.1), -4), (knock([1400, 2600], .1, i, .02), 0, .62), (groan(.5, i, 33, [180, 390, 800], [.04, .03, .02]), -5, .66), (lay((thump(105, 44, .4, .1), 0), (knock([90, 200, 420], .4, i, .06), 0), (nz(.3, .08, 700, 7000, i), -7, .02), (unit(grains(.7, 700, 1300, 7800, .003, i)) * ex(.7, .2), -9, .03)), 3, 1.16)), 'gym', .3, 1)
    put_('pen.opens', [gate(i) for i in range(4)], -12)
    put_('claws', [at_([(lay((knock([2100, 3600, 5400], .05, i * 60 + q, .006), 0), (knock([240, 520], .08, i * 60 + q, .015), -9)), .075 * q + float(R(q + i).uniform(0, .025)), float(R(i * 3 + q).uniform(.4, 1)) * (1 - .3 * q / 30)) for q in range(30)], 2.4) for i in range(3)], -19)
    put_('door.dark', [echo(lay((groan(.8, i, 19, [310, 640, 1210, 2050], [.05, .04, .03, .02]), 0), (knock([96, 210, 430], .4, i, .06), -4, .85)), 'gym', .5, 1.2) for i in range(3)], -15)
    put_('door.chained', [echo(at_([(lay((knock([84, 178, 390], .3, i + q, .05), 0), (at_([(knock([1130, 1890, 2740, 4100], .18, i * 17 + q * 5 + z, .03), .02 * z, .5) for z in range(5)], .4), -6, .03)), t, g) for q, (t, g) in enumerate(((0, 1), (.38, .9), (.72, 1), (1.35, .7)))], 2), 'hall', .35, .8) for i in range(2)], -13)
    # A long low horn, a long way off, and the ground under two hundred men.
    def west(i): d = 3.6; t = k(d); f = 73 * (1 - .05 * np.exp(-t / .12)) * (1 + .003 * np.sin(2 * np.pi * 4 * t)); a = env(d, (0, 0), (.3, .8), (2.9, 1), (3.3, .5), (d, 0)); ph = np.cumsum(f) / SR; y = sum(np.sin(2 * np.pi * h * ph + h) * a ** (.6 + .2 * h) / h ** .7 for h in range(1, 12)); return ship(lp(np.tanh(1.5 * unit(y)), 1300, 1), 'open', .8, 1.8)
    put_('horn.west', [west(i) for i in range(1)], -13, win=.3)
    put_('lamps.hum', [lay((knock([210, 540, 1300], .4, 1, .04), 0), (thump(90, 50, .3, .06), 0), (unit(sum(np.sin(2 * np.pi * 120 * h * k(4.)) / h for h in (1, 2, 3, 5))) * env(4., (0, 0), (.15, 1), (1.2, .55), (4., 0)), -9, .03))], -15)
def seats():
    # Steel rows on rollers, forty metres of them, and a stop that does not care who sits there.
    def run(i, d): t = k(d); teeth = at_([(knock([190, 420, 870, 1650], .16, i * 70 + q, .025), float(u), .6 + .4 * (q % 2)) for q, u in enumerate(np.cumsum(np.linspace(.13, .05, 40))) if u < d - .1], d); return unit(teeth) + .8 * unit(rub(d, i, 64, [130, 290, 610, 1240], [.05, .04, .03, .02], .3)) * np.minimum(1, t / .2) + .7 * rumble(d, i, 110) * np.minimum(1, t / .3)
    stop = lambda i: lay((boom(1.4, 38, .3, i), 0), (knock([120, 260, 540, 1100, 2300], .8, i, .12), 0), (unit(debris(1, i, 500, 400, 4800, .3, 14)), -13, .05))
    put_('seats.shut', [echo(lay((groan(.5, i, 21, [160, 330, 700, 1400], [.05, .04, .03, .02]), -5), (run(i, 1.5), -1, .35), (stop(i), 3, 1.85)), 'gym', .3, 1.2) for i in range(2)], -8, win=.1); put_('seats.out', [echo(lay((knock([1900, 2700], .1, i, .02), -8), (run(i + 4, 1.5), -1, .1), (stop(i + 4), 4, 1.6)), 'gym', .3, 1.2) for i in range(2)], -8, win=.1)
    # Nine tons of scoreboard, let go by its brake.
    scream = lambda d, i: unit(rub(d, i, 210, [820, 1640, 2700, 4100], [.03, .025, .02, .015], .5)) * env(d, (0, 0), (.1, 1), (d, .6))
    put_('board.brake', [echo(lay((knock([240, 610, 1400, 2900], .5, i, .07), 2), (scream(2.6, i), -3, .1), (rumble(2.6, i, 120), -2, .1)), 'gym', .45, 1.4) for i in range(2)], -11, win=.1)
    def whip(i): d = .5; t = k(d); return lay((modal([330, 660, 1010, 1690], [.4, .3, .25, .2], [1, .7, .6, .4], 1., i), 0), (nz(.02, .003, 900, 9000, i), 2), (bp(noise(int(d * SR), i), 400, 6000, 1) * bell(t, .24, .05), 0, .1), (knock([680, 1500, 3100], .4, i, .06), 0, .42))
    put_('board.cable', [echo(whip(i), 'gym', .45, 1.4) for i in range(2)], -10); put_('board.runs', [echo(lay((whip(i + 5), -2), (scream(2.4, i + 9), 0, .1), (rumble(2.4, i, 100) * env(2.4, (0, .3), (2.4, 1)), 0, .1)), 'gym', .4, .8) for i in range(2)], -11, win=.1)
    put_('board.jerk', [echo(lay((rumble(.9, i, 130) * env(.9, (0, 0), (.9, 1)), -2), (boom(1.8, 34, .4, i), 2, .85), (whip(i + 9), -4, .87), (knock([95, 230, 510, 1200], .8, i, .14), 0, .86)), 'gym', .4, 1.4) for i in range(2)], -9, win=.1)
    put_('board.hits', [echo(lay((boom(3, 29, .8, i), 2), (knock([70, 150, 330, 690, 1500], 1.4, i, .2), 0), (nz(.6, .16, 700, 9000, i), -5, .03), (unit(debris(3.2, i, 1500, 300, 5600, .8, 90)), -7, .1), (scream(1.3, i + 20), -9, .15), (at_([(pane_(i * 90 + q), float(abs(R(q + i).normal(.5, .5))), .3) for q in range(40)], 2.6), -9, .1)), 'gym', .4, 1.6) for i in range(2)], -6, win=.1)
def pane_(i): return modal(np.array([1800, 2900, 4300, 6700]) * R(i).uniform(.7, 1.5), [.12, .1, .08, .05], [1, .9, .8, .6], .5, i)
def river():
    # Oak that was driven in to stay. It jumps like a cork, and a second later it lies in the mud.
    mud = lambda i: lay((thump(120, 55, .22, .05), 0), (nz(.16, .04, 160, 1500, i), -2), (gulp(.2, i, 210, 120), -8, .05))
    put_('wedge.out', [lay((groan(.35, i, 60, [240, 520, 1010], [.03, .02, .014]), -6), (knock([205, 455, 930, 1700], .35, i, .06), 2, .33), (nz(.03, .005, 700, 7000, i), 0, .33), (n_(1.3, i, 500, 6500) * env(1.3, (0, 0), (.05, 1), (1.3, .25)), -6, .36), (mud(i), -2, 1.15)) for i in range(2)], -10)
    put_('jet', [make_loop(n_(6.6, i, 380, 6800) * wander(6.6, 9, i, .6, 1) + .7 * unit(bp(noise(int(6.6 * SR), i + 3), 90, 420, 1)) * wander(6.6, 5, i, .5, 1), 6, .5) for i in range(1)], -21, loop=True)
    put_('jet.bursts', [lay((knock([110, 240, 530], .5, i, .08), 0), (n_(2.2, i, 260, 6000) * env(2.2, (0, 0), (.05, 1), (.5, .6), (2.2, 0)), 1), (rumble(2, i, 160) * env(2, (0, 1), (2, 0)), -3)) for i in range(2)], -11, win=.1)
    ham = lambda i: lay((modal(np.array([1.0, 2.71, 4.16]) * 610 * R(i).uniform(.94, 1.06), [.12, .09, .06], [1, .6, .4], .4, i), -9), (knock([165, 372, 760], .3, i, .055), 0), (thump(170, 80, .16, .04), -2), (nz(.015, .003, 900, 6000, i), -5))
    # Three hammers on one wedge, nine seconds. The note climbs as it goes in: one hears how much time is left.
    def drive(i):
        r = R(i); y = []; t = 0.; q = 0
        while t < 8.7: y.append((rate(ham(i * 40 + q), 1 + .055 * t), t, float(r.uniform(.6, 1)))); t += (.46, .3, .36)[q % 3] * float(r.uniform(.94, 1.06)); q += 1
        return ship(at_(y, 9.2), 'open', .25, .4)
    put_('wedge.drive', [drive(i) for i in range(2)], -12); put_('wedge.in', [lay((ham(i), 0), (ham(i + 1), 1, .4), (n_(.9, i, 500, 5000) * env(.9, (0, 1), (.45, .35), (.9, 0)), -9), (gulp(.35, i, 260, 90), -9, .55)) for i in range(2)], -12)
    # Two men out of cover, and what they lift: 1.2 s.
    put_('step.out', [lay((boot(i), 0), (boot(i + 9), -1, .14), (boot(i + 3), -1, .34), (boot(i + 12), -2, .45), (mail(i), -9, .1), (knock([260, 560, 1150], .16, i, .025), -1, .62), (knock([1700, 2900, 4300], .1, i, .015), -3, .64), (knock([250, 540, 1100], .16, i + 1, .025), -2, .76), (sniff_(i), -8, .8)) for i in range(3)], -13)
    # The post that holds the middle.
    put_('pin.out', [ship(lay((groan(.9, i, 24, [86, 180, 360, 720], [.08, .06, .04, .03]), -1), (gulp(.5, i, 95, 260), 0, .75), (knock([92, 205, 430], .7, i, .1), 2, 1.12), (thump(110, 40, .4, .1), 1, 1.12)), 'open', .3, .5) for i in range(2)], -10, win=.1)
    def tick(i): return at_([(knock([240, 560, 1200], .2, i * 9 + q, .03), float(t), float(R(q + i).uniform(.3, 1))) for q, t in enumerate(np.sort(R(i).uniform(0, 1.3, 7)))], 1.5)
    put_('pin.bare', [lay((tick(i), 0), (groan(1.4, i, 12, [86, 180, 360], [.08, .06, .04]), -2), (n_(1.4, i, 600, 5000) * .3, -14)) for i in range(2)], -17)
    feet = [lay((knock([120, 260, 560], .2, i, .04), 0), (nz(.04, .01, 400, 3000, i), -7)) for i in range(12)]
    put_('crew.runs', [men(feet, 3.6, 30, i, (-12, 0), (-3, 2), (1800, 5000), lambda u: (1 - u) ** .7 + .02) + .5 * unit(men([shout(i * 10 + q) for q in range(10)], 3.6, 3, i + 5, (-10, 0), shape=lambda u: 1 - .8 * u)) for i in range(2)], -14, win=.2)
def sniff_(i): return unit(n_(.3, i, 900, 4200) * np.interp(k(.3), (0, .22, .3), (0, 1, 0)))
def wave():
    sc, sh = pool('scream', scream, 36), pool('shout', shout, 50)
    hump = lambda u: .06 + 4.2 * u * u if u < .46 else max(.02, .95 * (1 - (u - .46) / .5))
    # Three hundred men look up at a wall, and one row after the other begins to run.
    put_('bed.turns', [distance(men(sh, 5.2, 34, 200 + i, (-12, 0), (-3, 3), (1500, 5200), hump) + men(sc, 5.2, 12, 210 + i, (-12, -3), (-3, 2), (1500, 5000), lambda u: hump(u) ** 1.4) + .7 * men([mud_(q) for q in range(12)], 5.2, 60, 220 + i, (-14, -4), shape=hump), 4200, .35) for i in range(2)], -12, win=.3, bal=(-16, -6, -3.6, -5, -14))
    def front(i): d = 7.5; u = np.interp(k(d), (0, 2.6, d - 2.2, d), (.16, .8, 1, 0)) ** 1.5; return unit(rumble(d, i, 95) * u * 1.1 + unit(bp(noise(int(d * SR), i), 90, 700, 1)) * u * wander(d, 6, i, .6, 1) + .7 * n_(d, i + 1, 700, 5200) * u ** 1.6 * wander(d, 12, i, .5, 1) + .4 * unit(men([knock([130, 280, 610], .3, q, .05) for q in range(12)], d, 9, i, (-10, 0), shape=lambda v: .05 + v)) * u)
    put_('wave.front', [front(i) for i in range(2)], -9, (-3.5, -4, -6.5, -9, -16), .3)
    put_('wave.hits', [ship(lay((boom(2.4, 31, .6, i), 2), (splash(3.6, i, 140, 6000), 1, .02), (men(sc, 2.2, 24, 240 + i, (-10, 0), (-3, 2), (1500, 5000), lambda u: (1 - u) ** 2 + .01), -7, .05), (unit(debris(1.6, i, 500, 200, 3600, .4, 40)), -9, .1)), 'open', .25, .8) for i in range(2)], -7, win=.2)
    # It has you. Everything is brown and close, and the world is on the other side of it.
    def under(i): d = 4.6; return unit(lp(noise(int(d * SR), i), 320, 2) * wander(d, 6, i, .4, 1) + .5 * unit(sum(np.pad(gulp(.5, i * 20 + q, 90 + 30 * (q % 5), 240 + 40 * (q % 4)), (int(.24 * q * SR), int(6 * SR)))[:int(d * SR)] for q in range(17)))) * env(d, (0, 0), (.08, 1), (3.4, .9), (d, 0))
    put_('wave.takes', [lay((splash(.9, i, 200, 5200), 2), (under(i), 0, .12), (lp(knock([90, 200, 420], .5, i, .08), 700, 1), 1, 1.3), (lp(knock([80, 170, 390], .5, i + 1, .08), 700, 1), 0, 2.7)) for i in range(2)], -9, win=.2)
    # A mast with a cloth as large as a house: wood, rope, a long breath, and mud.
    put_('mast.falls', [ship(lay((nz(.1, .02, 300, 5000, i), 1), (knock([88, 190, 410, 860], .6, i, .09), 2), (groan(1.9, i, 18, [92, 196, 410, 830], [.09, .07, .05, .03]), 0, .1), (at_([(banner(i * 5 + q, 1.), .5 * q, .5 + .2 * q) for q in range(4)], 2.6), -5, .3), (boom(2, 36, .4, i), 3, 2.15), (mud_(i), 2, 2.15), (banner(i + 60, 1.1), -3, 2.2)), 'open', .3, .8) for i in range(2)], -9, win=.1)
    def crack(i): return lay((nz(.05, .009, 400, 7000, i), 0), (knock([105, 240, 520, 1100], .5, i, .08), 1), (thump(90, 45, .3, .07), -2))
    put_('bridge.struck', [ship(lay((boom(2.4, 33, .5, i), 2), (crack(i), 1), (splash(1.8, i, 180, 5000), 0, .06), (crack(i + 5), -2, .31), (groan(1.6, i, 15, [78, 164, 340, 700], [.1, .08, .05, .03]), -3, .4)), 'open', .3, .8) for i in range(2)], -8, win=.1)
    put_('bridge.breaks', [ship(at_([(lay((crack(i * 20 + q), 0), (splash(.7, i * 20 + q, 300, 4600), -8, .35)), float(t), .55 + .09 * q) for q, t in enumerate((0, .5, .93, 1.3, 1.62, 1.9))], 3.6), 'open', .25, .7) for i in range(2)], -9, win=.1)
    put_('hand.wrist', [lay((nz(.05, .012, 500, 4200, i), 0), (thump(180, 110, .1, .025), -2), (leather(i, .4), -7, .06), (shaped(throat(['e', 'a'], .4, [140, 176], .5, i + 90), .03, .1), -5, .12)) for i in range(2)], -14)
def mud_(i): return lay((thump(110, 52, .2, .045), 0), (nz(.13, .035, 180, 1700, i), -2))
if __name__ == '__main__':
    A = dict(bells=bells, lake=lake, court=court, seats=seats, river=river, wave=wave)
    for n in sys.argv[1:] or A: A[n]()
