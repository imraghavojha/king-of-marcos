import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """What holds the boards of a pavise together: the ridge, the boss, the prop behind it and two straps for the arm."""
    dark = np.array((.5, .4, .32))
    board(t, (0, .928, .052), (.092, 1.808, .06), None, .55, cuts=5, bow=.002, gloss=.9)
    with t.at((0, .99, .075), turn(x=PI / 2)):
        t.turned('steel', [(.132, 0), (.13, .006), (.108, .009), (.1, .012), (.094, .034), (.076, .056), (.05, .072), (.022, .081), (.016, .092), (0, .098)], BRASS * .8, n=24, sharp=.45, metal=.9, gloss=.95, dent=lambda a, y: -.05 * math.exp(-((a - 2) ** 2 / .1 + (y - .05) ** 2 / .0006)))
        for k in range(8):
            a = k * PI / 4 + .2
            t.turned('steel', [(.008, .006), (.006, .012), (0, .014)], IRON * 1.7, (.119 * math.sin(a), 0, .119 * math.cos(a)), None, 7)
    for y in (.16, .5, 1.36, 1.7):
        t.nail((0, y, .0825), turn(x=PI / 2), .02, IRON * 1.5)
    t.rod('pine', (0, 1.41, -.007 + .06), (0, .03, -.52), .05, OLD * .62, 9, d2=.042)
    t.turned('steel', [(.022, -.05), (.024, -.045), (.022, .01), (.004, .07)], IRON * 1.3, (0, .06, -.51), turn(x=PI + .39), 9)
    for y in (.8, 1.18):
        t.tube('vinyl', [(-.2, y, .0), (-.13, y + .01, -.05), (0, y + .015, -.075), (.13, y + .01, -.05), (.2, y, .0)], .045, (.27, .14, .075), 6, steps=2, flat=.14, up=(0, 0, 1), gloss=1.1)
