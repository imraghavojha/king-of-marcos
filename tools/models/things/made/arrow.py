import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def blade(t, way, thick, tint, gloss=.8):
    """A forged leaf with a ridge down the middle: (half width, y) from the bottom up."""
    for s in (-1, 1):
        for e in (-1, 1):
            P, N, T, tri = [], [], [], []
            for i, (w, y) in enumerate(way):
                P += [(0, y, s * thick / 2 * (1 if i < len(way) - 1 else .1)), (e * w, y, 0)]; N += [(e * .35, 0, s)] * 2; T += [(y, .64), (y, .66)]
            for i in range(len(way) - 1):
                a = 2 * i; tri += [(a, a + 1, a + 3), (a, a + 3, a + 2)]
            t.put(P, N, T, tint, tri, .9, gloss, 0., 'steel')


def feather(t, turn_, y0, y1, out, tint, r=.004, tall=5):
    """One vane, its back edge cut high and its front edge running out low."""
    with t.at((0, 0, 0), turn(y=turn_)):
        rows = []
        n = (tall, 3, 2)[t.level]
        for i in range(n + 1):
            f = i / n; h = out * min(1, .22 + 1.5 * (1 - f) ** .8) * (1 if f > .05 else .72)
            rows.append([(0, y0 + (y1 - y0) * f - (.007 if j and f < .05 else 0), r + h * j) for j in (0, 1)])
        t.sheet('pages', rows, tint, slant=.8)


def draw(t):
    """A war arrow of ash: iron leaf, three goose feathers bound with waxed thread, a horned nock."""
    t.taper('pine', [(0, -.79, 0, .0074), (0, -.78, 0, .0088), (0, -.4, 0, .009), (0, .004, 0, .008)], (1.0, .98, .9), 7, gloss=.75)
    for s in (-1, 1):
        t.box('vinyl', (s * .0032, -.7925, 0), (.0022, .011, .0075), (.1, .08, .06), bevel=None)
    t.turned('steel', [(.0052, -.03), (.0062, -.028), (.0058, .004), (.003, .016)], IRON * 1.5, n=7, sharp=-1)
    blade(t, [(.003, .004), (.0135, -.002), (.0125, .014), (.0075, .036), (.0004, .0585)], .0052, np.array((.62, .6, .57)))
    for k in range(3):
        feather(t, k * 2.0944, -.757, -.632, .0165, (.4, .1, .07) if k == 0 else (.5, .48, .44))
    for y in (-.762, -.633, -.7, -.036):
        t.turned('cloth', [(.0046, -.0055), (.0055, -.004), (.0055, .004), (.0046, .0055)], (.5, .09, .06) if y > -.77 and y != -.7 else (.55, .45, .3), (0, y, 0), None, 6, sharp=-1)
