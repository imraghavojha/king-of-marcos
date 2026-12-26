import math
import numpy as np
from kit import *


def draw(t):
    """A candle in half a bottle: green glass with a cut edge, a stump that has run, and the stains of the ones before it."""
    glass, wax = np.array((.075, .11, .045)), np.array((1.22, 1.08, .78))
    t.grain = .3
    # The bottle broke where it broke.
    edge = lambda a: .0035 * math.sin(3 * a + 1) + .0025 * math.sin(7 * a) + .0045 * max(0, math.sin(a * 1.5)) ** 6
    ring = [(0, .004), (.026, .0045), (.03, .0005), (.0375, .0012), (.041, .006), (.0418, .02), (.0418, .034), (.0412, .037), (.0385, .037), (.037, .032), (.0365, .02)]
    k = len(t.p); t.turned('vinyl', ring, glass, n=26, sharp=.6, gloss=.16, tints=[.5, .5, .6, .7, .9, 1, 1.3, 2.1, 2.4, 1.2, .6])
    for i in range(k, len(t.p)):
        x, y, z = t.p[i]
        if y > .03: t.p[i] = np.array((x, y + edge(math.atan2(x, z)), z))
    t.grain = 1.
    t.turned('vinyl', [(.0368, .024), (.031, .028), (.025, .031), (.021, .036)], wax * .8, n=18, gloss=.8, tints=[.6, .8, .95, 1])
    # The stump: leaning a little, its lip melted down on one side. The top lets light through.
    R = turn(x=.05, z=-.06)
    t.turned('vinyl', [(.0215, .02), (.0208, .045), (.02, .07), (.0195, .083), (.018, .0882), (.0145, .0873), (.008, .0838), (0, .083)], wax, (0, 0, 0), R, 18, gloss=.62, sharp=.7, tints=[.7, .85, 1.0, 1.15, 1.25, 1.15, .95, .85])
    for a, lo, w in ((.4, .038, .0095), (1.7, .058, .007), (2.6, .034, .0105), (4.1, .06, .0075), (5.2, .042, .009)):
        x, z = math.sin(a), math.cos(a)
        t.taper('vinyl', [(*(R @ (x * r, y, z * r)), d) for r, y, d in ((.017, .0882, w * .7), (.0198, .083, w), (.0208, (lo + .083) / 2, w * .8), (.0215, lo + .004, w * 1.25), (.021, lo, w * .3))], wax * 1.08, 5, gloss=.55)
    t.tube('webbing', [R @ (0, .082, 0), R @ (.0005, .09, 0), R @ (.003, .0965, .0005)], .0022, (.05, .04, .035), 4, steps=2)
