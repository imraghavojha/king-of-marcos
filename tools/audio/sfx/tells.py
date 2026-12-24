"""What one has to hear to have a chance against a boss: the Archivist's key chain, the captain's horse on a wooden floor, the Herald's quill. src/client/audio/tells.ts says when.
Noise, struck bodies and computed throats. No recording is used, so there is nothing to credit. Runs alone, on any machine.
python sfx/tells.py [archivist rider herald all]     then pack.py sfx"""
from scenes import *
def put_(id, xs, L=-15, bal=None, win=.05): save_('tell.' + id, xs, L, bank='boss', bal=bal, win=win)
def echo(y, room='library', wet=.5, tail=1.4): x = np.concatenate([y, np.zeros(int(tail * SR))]); return fade(unit(x) + wet * unit(mono(conv(x, space_ir(room)))[:len(x)]), .0005, .3)
def glide(f, d, seed, edge=.05):
    """A whistle: nearly one tone, and the breath that makes it."""
    t = k(d); w = np.interp(t, *zip(*f)) * (1 + .004 * np.sin(2 * np.pi * 6.5 * t)); ph = np.cumsum(w) / SR; x = np.sin(2 * np.pi * ph) + .09 * np.sin(4 * np.pi * ph); n = noise(len(t), seed); b = lp(n, 160, 1); return unit(x + .8 * unit(b) * np.sin(2 * np.pi * ph) * .35) * np.minimum(1, t / edge) * np.minimum(1, (d - t) / edge)
def archivist():
    # Thirty keys on an iron chain, one step of an old man, and the stick that comes before it.
    def chain(i): r = R(i); return at_([(knock([1180, 1930, 2870, 4300, 6100], .22, i * 19 + q, .035), .08 + float(abs(r.normal(.05, .06))), float(r.uniform(.25, 1))) for q in range(8)] + [(knock([2300, 3700, 5900], .3, i * 23 + q, .05), .16 + float(r.uniform(0, .16)), float(r.uniform(.15, .5))) for q in range(5)] + [(lay((knock([190, 410, 820], .14, i, .025), 0)), 0, .55), (cloth(.35, i), .02, .25)], .62)
    put_('chain', [chain(i) for i in range(5)], -18, (-26, -13, -8, -3, -5))
    # A folio of twelve pounds from the top shelf.
    def book(i): return echo(lay((thump(120, 52, .3, .07), 0), (nz(.09, .02, 260, 3600, i), 0), (knock([140, 320, 610], .25, i, .05), -3), (bp(noise(int(.5 * SR), i), 1400, 7000, 1) * bell(k(.5), .16, .07), -13), (thump(95, 60, .14, .03), -9, .21), (nz(.05, .012, 300, 2600, i + 4), -9, .21)), 'library', .7)
    put_('book', [book(i) for i in range(2)], -11)
    # He stops, and draws air through his nose. Somebody: and the stick comes down.
    sniff = lambda i, d: unit(bp(noise(int(d * SR), i), 1100, 5600, 1) * np.interp(k(d), (0, d * .75, d), (0, 1, 0)) ** 1.5 + .25 * n_(d, i + 1, 300, 900) * np.interp(k(d), (0, d * .75, d), (0, 1, 0)))
    put_('hears.thing', [lay((sniff(i, .34), 0), (chain(i + 30)[:int(.2 * SR)], -10)) for i in range(3)], -20)
    put_('hears.somebody', [echo(lay((sniff(i + 9, .2), -2), (sniff(i + 19, .26), 1, .21), (knock([170, 390, 760, 1500], .2, i, .035), 2, .0), (knock([1180, 1930, 2870], .3, i, .05), -7, .01)), 'library', .3, .6) for i in range(3)], -14)
    # Two thirds of a second in which the stick goes up, and then the floor tells him who stands on it.
    put_('raises', [lay((groan(.66, i, 26, [240, 510, 990], [.03, .02, .012]) * np.interp(k(.66), (0, .66), (.35, 1)), 0), (cloth(.6, i), -8), (sniff(i + 40, .5), -7, .12), (chain(i + 50)[:int(.3 * SR)], -12, .05)) for i in range(3)], -18)
    put_('tap', [echo(lay((knock([205, 470, 930, 1720], .3, i, .05), 0), (nz(.02, .003, 900, 7000, i), -3), (thump(150, 82, .2, .04), -2), (modal([2380, 3560], [.35, .25], [1, .6], .8, i), -19)), 'cathedral', .55, 1.8) for i in range(3)], -10)
    def old(vs, f, d, s, e=.12): return shaped(throat(vs, d, f, e, s), .05, .1)
    # Is somebody there? He has no words left for it.
    put_('asks', [echo(lay((old(['u', 'e'], [104, 98, 112], .42, i), 0), (old(['i', 'a'], [118, 126, 158 + 9 * i], .62, i + 5), 1, .5)), 'library', .35, .8) for i in range(3)], -21); put_('answers', [echo(lay((old(['a', 'o', 'u'], [122, 104, 88], .9, i + 11), 0), (n_(.7, i, 400, 1800) * bell(k(.7), .2, .12), -10, .7)), 'library', .3, .6) for i in range(2)], -22)
    put_('flinches', [lay((unit(n_(.24, i, 700, 4200)) * bell(k(.24), .14, .05), 0), (old(['a'], [170, 205], .16, i + 20, .4), -3, .12), (chain(i + 60), -4, .1)) for i in range(2)], -15); put_('grumbles', [lay((old(['u', 'o'], [92, 84], .5, i + 30), 0), (old(['o'], [88, 74], .4, i + 33), -2, .55)) for i in range(2)], -23)
    # Hands over his ears, and a stick that rolls away from him.
    put_('deaf', [lay((old(['a', 'a'], [150, 172, 140], .8, i + 40, .5), 0), (knock([205, 470, 930], .2, i, .03), -3, .1), (unit(rub(.7, i, 22, [205, 470, 930], [.02, .015, .01])) * env(.7, (0, 1), (.7, 0)), -9, .2), (chain(i + 70), -6, .05)) for i in range(2)], -14)
def rider():
    # Iron on boards over a hollow: two beats, and the whole house is the drum.
    def hoof(i, wood=1.): return lay((thump(105, 46, .3, .07), 0), (knock([92, 181, 320, 640], .3, i, .05), 1 * wood), (knock([1450, 2600, 4100], .08, i, .012), -8), (nz(.03, .006, 700, 5200, i), -8))
    def house(i): r = R(i); return echo(at_([(hoof(i * 4), 0, 1), (hoof(i * 4 + 1), .09 + float(r.uniform(0, .02)), .7), (hoof(i * 4 + 2), .25 + float(r.uniform(-.01, .02)), .95), (hoof(i * 4 + 3), .34 + float(r.uniform(0, .02)), .65), (mail(i), .1, .12)], .8), 'garage', .55, .7)
    put_('hooves', [house(i) for i in range(6)], -10, (-6, -3.2, -7, -10, -16))
    # She goes from standing to a gallop in one second, and every beat is nearer to the next.
    def earth(i): return lay((thump(88, 38, .26, .07), 0), (nz(.09, .025, 160, 1700, i), -4), (unit(grains(.16, 500, 900, 5000, .004, i) * ex(.16, .05)), -12, .02))
    def go(i): ts = [0, .27, .49, .66, .79, .89, .97, 1.05, 1.13, 1.21]; return lay((snort(i), -6), *[(earth(i * 12 + q), -7 + .75 * q, .1 + t) for q, t in enumerate(ts)], (cloth(.5, i), -14, .05))
    put_('pass', [go(i) for i in range(3)], -11)
    # The line is drawn: he leans down to it, and steel sings.
    put_('line', [lay((modal(np.array([2140, 3480, 5210, 7300]) * R(i).uniform(.96, 1.04), [.5, .4, .3, .2], [1, .8, .6, .4], .75, i) * np.minimum(1, k(.75) / .05), 0), (unit(rub(.2, i, 300, [2140, 3480, 5210], [.01, .008, .005])), -3), (leather(i, .3), -9)) for i in range(3)], -14)
    put_('sabre', [lay((bp(noise(int(.5 * SR), i), 500, 4800, 1) * bell(k(.5), .3, .1), -4), (modal([2480, 3960, 6100], [.3, .2, .15], [1, .7, .4], .5, i) * np.minimum(1, k(.5) / .08), -2), (leather(i + 5, .4), -6)) for i in range(3)], -15)
    # Two fingers, up and up again. She is to hear it over a field.
    put_('whistle', [echo(lay((glide([(0, 1750), (.12, 2350), (.5, 2300)], .5, i), 0), (glide([(0, 1900), (.2, 2900), (.55, 3050), (.8, 2550)], .8, i + 3), 1, .62)), 'open', .22, .7) for i in range(2)], -12)
    put_('stamps', [lay((earth(i + 80), 0), (earth(i + 81), -2, .16), (earth(i + 82), -1, .52), (leather(i, .4), -10, .1), (at_([(knock([2900, 4300], .08, q + i, .012), q * .07, 1) for q in range(7)], .6), -15, .05)) for i in range(3)], -13)
def herald():
    # A nib as large as a finger, and a hall that hears every stroke. One line: the lamp. Three short ones: the army. Two that cross, and a full stop: the duel.
    def stroke(d, i, up=0): x = n_(d, i, 1100 + 500 * up, 6800) * np.sin(np.pi * k(d) / d) ** .4; return unit(x * (1 + .7 * np.sign(np.sin(2 * np.pi * (170 + 60 * up) * k(d)))) + .35 * lp(x, 900, 1))
    stop = lambda i: lay((knock([310, 740, 1500], .12, i, .02), 0), (nz(.02, .004, 900, 7000, i), -4))
    hall = lambda y: echo(y, 'hall', .3, 1.2)
    put_('writes.light', [hall(lay((stroke(.85, i), 0), (stop(i), -2, .9))) for i in range(2)], -14); put_('writes.army', [hall(lay(*[(stroke(.17, i * 5 + q, q % 2), 0, .24 * q) for q in range(3)], (stop(i), 0, .78))) for i in range(2)], -14); put_('writes.duel', [hall(lay((stroke(.32, i), 0), (stroke(.32, i + 7, 1), 0, .42), (stop(i), 3, .86), (stop(i + 3), 1, 1.02))) for i in range(2)], -13)
    # The lamp burns brighter for one second. Whoever still stands in it when it stops has been seen.
    d = 1.05; t = k(d); put_('still', [unit((np.sin(2 * np.pi * 120 * t) + .5 * np.sin(2 * np.pi * 240 * t) + .5 * np.sin(2 * np.pi * np.cumsum(np.interp(t, (0, d), (900, 1900))) / SR)) * np.interp(t, (0, d - .02, d), (.08, 1, 0)) ** 1.4 + .15 * n_(d, 1, 2000, 9000) * np.interp(t, (0, d - .02, d), (.1, 1, 0)))], -15)
    def yawn(i): r = R(i); d = float(r.uniform(1.1, 1.7)); b = float(r.uniform(95, 150)); return shaped(throat(['a', 'a', 'o', 'u'], d, [b * 1.1, b * 1.45, b * 1.1, b * .72], .22, i), .25, .4)
    put_('yawns', [hall(at_([(lp(yawn(i * 20 + q), 2600, 1), float(abs(R(i * 9 + q).normal(.2, .5))), float(R(q + i).uniform(.3, 1))) for q in range(11)], 3.6)) for i in range(2)], -17, win=.3); put_('knows', [lay((stop(i), 0), (stroke(.12, i, 1), 1, .08), (nz(.12, .03, 1400, 8000, i + 5), -2, .24)) for i in range(3)], -14)
def all_():
    # Breath goes out of a heavy man in iron: now.
    put_('open', [lay((n_(.8, i, 300, 2000) * np.interp(k(.8), (0, .07, .8), (0, 1, 0)) ** 1.4, 0), (shaped(throat(['a', 'o'], .4, [128, 92], .35, i), .02, .2), -4), (mail(i), -10, .06), (at_([(knock([640, 1190, 2050], .2, i + q, .03), .09 * q, 1 - .2 * q) for q in range(3)], .6), -11, .15)) for i in range(4)], -16)
    put_('wound', [lay((shaped(throat(['a', 'e', 'o'], .55, [210, 240, 130], .85, i + 60), .01, .2), 0), (at_([(modal(np.array([420, 910, 1730, 2900]) * R(q + i).uniform(.8, 1.2), [.3, .2, .15, .1], [1, .7, .5, .3], .5, q), .05 + .13 * q, 1 - .15 * q) for q in range(4)], 1.1), -5), (thump(110, 48, .3, .08), -3)) for i in range(3)], -10)
    # Something heavy is pulled back as far as it goes.
    put_('heavy', [lay((bp(noise(int(.55 * SR), i), 120, 900, 1) * np.interp(k(.55), (0, .5, .55), (.05, 1, 0)), 0), (leather(i + 20, .5), -5), (n_(.3, i, 500, 3000) * bell(k(.3), .18, .06), -8, .1), (mail(i + 4), -12)) for i in range(4)], -16); put_('held', [lay((unit(n_(.3, i, 800, 4500)) * np.interp(k(.3), (0, .24, .3), (0, 1, 0)), 0), (cloth(.25, i), -12, .1)) for i in range(3)], -25)
if __name__ == '__main__':
    A = dict(archivist=archivist, rider=rider, herald=herald, all=all_)
    for n in sys.argv[1:] or A: A[n]()
