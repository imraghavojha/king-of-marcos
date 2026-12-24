"""What combat and falling buildings announce, down to a magazine on the asphalt (src/client/audio/touch.ts): a wall that cracks, loses its skin and hardly stands, the heavy pieces one by one, a gun that comes up into the hands.
Noise and struck bodies. No recording is used, so there is nothing to credit. Runs alone, on any machine.
python sfx/touch.py [wall falls hands]     then pack.py sfx"""
from signals import *
def put_(id, xs, L=-15, win=.05): save_(id, xs, L, bank='world', win=win)
def patter(d, i, n, lo, hi, last=.5): r = R(i); return at_([(nz(.05, float(r.uniform(.004, .014)), lo, hi, i * 90 + q), float(d * r.beta(1.1, 2.6)), float(r.uniform(.1, 1)) ** 2) for q in range(n)], d + last)
def wall():
    # One dry crack, and two smaller ones that run on from it.
    put_('wall.crack', [lay((nz(.05, .006, 900, 9000, i), 2), (knock([310, 780, 1650, 3100], .16, i, .018), 0), (thump(170, 90, .12, .03), -4), (nz(.04, .004, 1400, 9000, i + 5), -7, .07 + .02 * i), (nz(.03, .003, 1800, 9500, i + 9), -11, .13 + .03 * i)) for i in range(4)], -14)
    # Plaster and render let go and patter down for a second and a half.
    put_('wall.skin', [lay((nz(.1, .02, 300, 5200, i), 0), (thump(130, 70, .2, .05), -3), (patter(1.5, i, 90, 500, 6500), -3, .05), (unit(n_(1.4, i, 1600, 8000)) * ex(1.4, .35), -17, .05)) for i in range(3)], -15, .1)
    # It still stands, and one does not know why: a groan, and sand that runs.
    put_('wall.leans', [lay((groan(1.8, i, 13, [85, 190, 420, 900], [.06, .05, .035, .02]), 0), (unit(grains(2.4, 700, 1800, 9000, .0012, i)) * env(2.4, (0, .1), (.5, 1), (2.4, 0)), -13, .2), (patter(1.6, i + 5, 24, 500, 4200), -9, .3), (knock([140, 330, 720], .25, i, .04), -4, .1)) for i in range(3)], -14, .15)
def falls():
    # A plank claps, bricks clack against each other, plaster thuds, glass rings and settles. Each 0.3 to 0.8 s, because five may come at once.
    def two(f, i, t1, g): return at_([(f(i), 0, 1), (f(i + 50), t1, g)], .6)
    put_('fall.wood', [two(lambda q: lay((knock([190, 430, 870, 1500], .25, q, .035), 0), (nz(.04, .007, 700, 5200, q), -2), (thump(120, 70, .12, .03), -5)), i, .11 + .03 * i, .45) for i in range(4)], -14)
    put_('fall.stone', [lay((thump(96, 42, .35, .08), 0), (nz(.12, .022, 200, 3000, i), 0), (knock([260, 610, 1300], .16, i, .02), -5), (patter(.4, i, 14, 700, 5000, .1), -13, .06)) for i in range(4)], -13)
    put_('fall.brick', [at_([(lay((knock([1150, 1900, 2950, 4100], .1, i * 9 + q, .011), 0), (nz(.03, .006, 500, 5000, i * 9 + q), -2), (thump(210, 130, .06, .014), -6)), t + .015 * i, g) for q, (t, g) in enumerate(((0, 1), (.08, .7), (.19, .45), (.27, .25)))], .55) for i in range(4)], -15)
    put_('fall.plaster', [lay((thump(120, 60, .2, .045), 0), (nz(.16, .035, 180, 2200, i), 0), (patter(.4, i, 18, 900, 6000, .1), -12, .04)) for i in range(4)], -15)
    put_('fall.glass', [lay((nz(.05, .008, 2500, 12000, i), -3), (at_([(pane_(i * 70 + q), float(abs(R(i * 70 + q).normal(.02, .16))), float(R(q + i).uniform(.2, 1))) for q in range(14)], .9), 0)) for i in range(4)], -16)
    put_('fall.metal', [lay((modal(np.array([210, 540, 930, 1610, 2700]) * float(R(i).uniform(.8, 1.25)), [.3, .22, .16, .1, .06], [1, .9, .7, .5, .3], .8, i), 0), (nz(.03, .005, 900, 8000, i), -2), (thump(140, 80, .1, .025), -4), (knock([700, 1500, 2900], .2, i, .03), -9, .13)) for i in range(4)], -15)
def hands():
    # Sheet metal on asphalt, and once more. On grass a dull thing that has gone.
    def tin(i): return lay((knock([780, 1620, 2650, 4300], .16, i, .024), 0), (nz(.02, .004, 1200, 9000, i), -2), (thump(230, 150, .05, .012), -7))
    put_('mag.hard', [at_([(tin(i), 0, 1), (tin(i + 20), .13 + .02 * i, .42), (tin(i + 40), .21 + .02 * i, .15)], .45) for i in range(4)], -18); put_('mag.soft', [lay((thump(140, 80, .1, .025), 0), (nz(.09, .02, 300, 2600, i), -3), (knock([780, 1620], .08, i, .008), -12)) for i in range(3)], -21)
    # Sling, cloth, and a rattle that fits its weight: one hand, two hands, both arms.
    def up(i, d, heavy, ring): return lay((cloth(d, i), -3), (at_([(knock(ring, .1, i * 30 + q, .012 + .012 * heavy), float(R(i * 30 + q).uniform(.05, d * .7)), float(R(q).uniform(.2, .6))) for q in range(3 + int(4 * heavy))], d + .1), -6), (lay((thump(150 - 50 * heavy, 80 - 30 * heavy, .1, .02 + .03 * heavy), 0), (knock(ring, .12, i, .016 + .014 * heavy), 0), (nz(.03, .006, 300, 3000, i), -4)), 0, d * .78))
    put_('draw.light', [up(i, .24, .1, [1900, 3100, 4600]) for i in range(3)], -21); put_('draw.long', [up(i, .36, .5, [980, 1900, 3200]) for i in range(3)], -19); put_('draw.heavy', [up(i, .55, 1., [420, 980, 1900, 3000]) for i in range(3)], -17)
if __name__ == '__main__':
    A = dict(wall=wall, falls=falls, hands=hands)
    for n in sys.argv[1:] or A: A[n]()
