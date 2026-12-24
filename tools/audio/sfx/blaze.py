"""The fire in the library of mission 12: a flame that runs along a line of drying pages, floors that let go one after another, a banner that unrolls, shelves that empty themselves over an edge, the breath of the fire, and the bell that falls through the whole house.
Noise, struck bodies and computed bells. No recording is used, so there is nothing to credit. Runs alone, on any machine.
python sfx/blaze.py [flame floors bell]     then pack.py sfx"""
from signals import *
def put_(id, xs, L=-15, bal=None, win=.05, **q): save_('sig.' + id, xs, L, bank='world', bal=bal, win=win, **q)
def flutter(i, d, a, b, lo=300, hi=2600):
    """Burning paper in moving air: noise that beats, slower or faster."""
    t = k(d); ph = np.cumsum(np.linspace(a, b, len(t))) / SR; return unit(unit(bp(noise(len(t), i), lo, hi, 1)) * (.35 + .65 * np.abs(np.sin(np.pi * ph + 1.2 * np.sin(2 * np.pi * 1.7 * t))) ** 1.6))
def crackle(i, n, d, late=0.): r = R(i); return unit(at_([(nz(.02, float(r.uniform(.001, .004)), 900, 9000, i * 90 + q), float(r.beta(1.2 + late, 1.2)) * (d - .05), float(r.uniform(.15, 1)) ** 2) for q in range(n)], d))
def books(i, n, d, early=1.4): r = R(i); return unit(at_([(lay((thump(float(r.uniform(90, 190)), 55, .16, .035), 0), (nz(.09, .018, 260, 3200, i * 70 + q), -3), (nz(.2, .05, 1800, 7000, i * 71 + q), -15, .02)), float(r.beta(1.3, early + .6)) * (d - .3), float(r.uniform(.25, 1))) for q in range(n)], d))
def flame():
    def runs(i): d = 5.2; t = k(d); near = np.interp(t, (0, .5, 3.9, 4.6, d), (.05, .2, 1, .75, .2)); return lay((flutter(i, d, 7, 15) * near, 0), (unit(lp(noise(len(t), i + 1), 260, 2)) * near, -5), (crackle(i + 2, 150, d, .5), -7), (flutter(i + 3, .7, 20, 9, 700, 5000) * ex(.7, .2), -6))
    put_('fire.runs', [runs(i) for i in range(2)], -14, win=.3)
    def breathes(i): d = 4.4; t = k(d); a = np.interp(t, (0, 1.5, 1.75, 2.1, d), (.02, .55, .1, 1, 0)); return lay((unit(lp(noise(len(t), i + 9), 330, 2)) * a, 0), (unit(bp(noise(len(t), i + 10), 300, 1500, 1)) * a ** 1.5, -7), (np.concatenate([np.zeros(int(1.9 * SR)), flutter(i + 11, 2.4, 13, 7) * ex(2.4, .9)]), -5), (crackle(i + 12, 60, d, 2), -12))
    put_('fire.breathes', [breathes(i) for i in range(2)], -12, win=.3)
def floors():
    # Beams that give, the slab, everything that stood on it, and dust. One floor each; the table lets three of them follow.
    def floor(i): d = 2.8; r = R(i); return ship(lay((groan(.7, i, 30, [90, 210, 480, 960], [.05, .04, .03, .02]), -5), *[(lay((nz(.05, .006, 300, 5200, i * 9 + q), 0), (knock([140, 330, 760], .3, i * 9 + q, .06), -2)), -4, .25 + q * .13 + float(r.uniform(0, .06))) for q in range(4)], (thump(70, 30, 1., .24), 3, .85), (thump(48, 26, 1.4, .4), 1, 1.0), (books(i + 40, 70, 1.8), -2, .85), (unit(lp(noise(int(1.9 * SR), i + 5), 900, 1)) * ex(1.9, .5), -7, .9)), 'hall', .35, 1.6)
    put_('floor.goes', [floor(i) for i in range(3)], -9, win=.2)
    def cloth(i): d = 1.9; t = k(d); snaps = at_([(nz(.05, .007, 700, 8000, i * 20 + q), .05 + .11 * q, 1 - .1 * q) for q in range(5)], d); return lay((snaps, -2), (flutter(i + 60, d, 9, 24, 180, 2400) * np.interp(t, (0, .4, 1.25, 1.4, d), (0, .4, 1, .3, 0)), 0), (lay((thump(120, 50, .3, .06), 0), (nz(.12, .02, 200, 3000, i), -1)), 2, 1.32))
    put_('banner.unrolls', [cloth(i) for i in range(2)], -12, win=.15)
    def slide(i): d = 4.6; return ship(lay((books(i + 80, 210, d, 1.), 0), *[(lay((thump(82, 40, .5, .13), 0), (knock([170, 390, 820], .35, i * 8 + q, .07), -3)), 1, .5 + q * .95) for q in range(4)], (flutter(i + 81, d, 14, 9, 900, 6000), -13)), 'hall', .3, 1.2)
    put_('books.slide', [slide(i) for i in range(2)], -10, win=.25)
def bell_():
    # A second and a half of iron that holds, then nothing holds it. It rings at every edge on its way, each time further down, and the last one is the floor of the cellar.
    def falls(i):
        t0, y = 1.55, [(groan(1.6, i, 34, [110, 260, 590, 1240], [.09, .07, .05, .03]), -4), (groan(.8, i + 1, 21, [180, 420, 990], [.06, .05, .03]), -6, .75), (lay((nz(.05, .006, 800, 9000, i), 0), (modal([410, 990, 1870, 3100], [.5, .35, .2, .12], [1, .7, .5, .3], .9, i), 0)), 0, 1.5)]
        for q, (at, g, f) in enumerate(((.42, -5, 1.), (.83, -3, 1.004), (1.18, -3, .997), (1.5, 3, 1.))): y += [(cast(131 * f, 5.5 if q == 3 else 1.6, i * 10 + q, 1.2) * (1 if q == 3 else ex(1.6, .5)), g, t0 + at), (lay((thump(78, 34, .7, .16), 0), (nz(.1, .012, 250, 6000, i * 10 + q), -2)), g - 1, t0 + at)]
        return ship(lay(*y, (unit(lp(noise(int(2.5 * SR), i + 7), 500, 1)) * ex(2.5, .7), -5, t0 + 1.5), (at_([(knock([300, 720, 1500], .2, i * 50 + q, .04), float(R(i + q).uniform(0, 1.6)), .4) for q in range(14)], 2.), -9, t0 + 1.55)), 'hall', .45, 2.)
    put_('bell.falls', [falls(i) for i in range(2)], -7, win=.3)
if __name__ == '__main__':
    A = dict(flame=flame, floors=floors, bell=bell_)
    for n in sys.argv[1:] or A: A[n]()
