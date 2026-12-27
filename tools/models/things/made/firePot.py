import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """A clay pot full of pitch, a rag in its neck, rope round it to swing it by."""
    wob = lambda a, y: .018 * math.sin(2 * a + y * 9) + .012 * math.sin(5 * a - y * 21)
    clay = np.array((.44, .33, .36))
    t.turned('card', [(0, -.139), (.06, -.14), (.078, -.137), (.105, -.112), (.128, -.066), (.1405, -.012), (.139, .03), (.122, .07), (.09, .098), (.066, .11), (.057, .118), (.056, .126), (.064, .134), (.066, .139), (.06, .1425), (.047, .138), (.044, .11)], clay, n=22, dent=wob, sharp=.5,
             tints=[.7, .7, .75, .85, .95, 1, 1, .92, .75, .6, .5, .45, .42, .4, .35, .25, .2])
    # Where the potter's fingers went round, and pitch that ran over.
    for y, r in ((-.05, .1335), (.012, .1408)):
        t.turned('card', [(r, y - .003), (r + .0022, y), (r, y + .003)], clay * .8, n=22, dent=wob, sharp=-1)
    for a, long, w in ((.3, .1, .018), (1.5, .06, .013), (2.9, .13, .02), (4.4, .07, .015), (5.5, .1, .013)):
        way = [(math.sin(a) * r, y, math.cos(a) * r, d) for r, y, d in ((.06, .125, w), (.074, .108, w), (.108, .086, w), (.131, .056, w * .9), (.141, .08 - long, w * 1.25), (.1405, .066 - long, w * .3))]
        t.taper('vinyl', way, (.035, .028, .024), 6, gloss=.35, flat=(1, .5) if abs(math.cos(a)) > .7 else (.6, 1))
    roping(t, (0, .097, 0), .073, 2, .0125, HEMP * .8)
    t.tube('cloth', [(.07, .108, .02), (.105, .125, .03), (.128, .09, .034), (.146, .03, .036), (.143, -.01, .04)], .011, HEMP * .75, 5, steps=2)
    # The rag, burnt at its ends.
    for a, k in ((.2, 1.), (1.9, .8), (3.4, 1.1), (4.9, .9)):
        x, z = math.sin(a), math.cos(a)
        rows = [[(x * r + z * s * w, y, z * r - x * s * w) for s in (-1, 0, 1)] for r, y, w in ((.01, .12, .02), (.028, .15, .026), (.05, .158 * (.9 + .1 * k), .03), (.074, .142, .032 * k), (.086, .115, .02))]
        for i, row in enumerate(rows):
            rows[i] = [(p[0], p[1] + (.008 if j == 1 else 0) + .005 * math.sin(7 * i + j + a), p[2]) for j, p in enumerate(row)]
        t.sheet('cloth', rows, np.array((.3, .255, .2)) * k * (.45 if a > 3 else 1), thick=.002)
    t.sack('cloth', (0, .143, 0), (.08, .05, .078), (.16, .13, .11), None, n=(5, 4, 5), square=2.2, shape=lambda p, h: p * (1 + .16 * math.sin(p[0] * 130 + p[2] * 90)))
