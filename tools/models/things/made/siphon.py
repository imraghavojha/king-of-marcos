import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """Greek fire: a copper boiler in iron hoops on the back of a man, a pump rod, a hose of greased leather and a bronze spout."""
    copper = np.array((1.25, .66, .42))
    with t.at((0, 0, -.37)):
        t.turned('steel', [(0, -.342), (.15, -.342), (.166, -.33), (.17, -.31), (.17, .29), (.164, .325), (.14, .362), (.1, .39), (.05, .408), (.03, .414), (.028, .46), (.036, .465), (.038, .48), (.032, .488), (.03, .515), (0, .522)], copper * .8, n=26, sharp=.5, gloss=1.1, dent=lambda a, y: -.04 * math.exp(-((a - 1) ** 2 / .12 + (y - .1) ** 2 / .006)) + .004 * math.sin(4 * a + y * 14), tints=[.5, .5, .6, .7, 1, .9, .8, .7, .8, .9, 1, 1, 1, 1, 1, 1])
        for y in (-.266, 0, .248):
            t.turned('steel', [(.171, y - .024), (.1755, y - .022), (.1755, y + .022), (.171, y + .024)], IRON * 1.2, n=26, sharp=.3, gloss=1.2)
            for k in range(6):
                a = k * PI / 3 + .3
                t.turned('steel', [(.007, 0), (.005, .004), (0, .005)], IRON * 1.9, (.1755 * math.sin(a), y, .1755 * math.cos(a)), along((0, 0, 0), (math.sin(a), 0, math.cos(a))), 6)
        t.box('steel', (.0, .02, .1715), (.03, .56, .004), copper * .6, bevel=.001)
        for s in (-1, 1):
            t.tube('vinyl', [(s * .09, .22, -.15), (s * .11, .29, -.24), (s * .12, .05, -.3), (s * .11, -.2, -.22), (s * .1, -.24, -.15)], .046, (.25, .13, .07), 5, steps=2, flat=.16, up=(0, 0, 1))
    way = [(.02, .4, -.37), (.11, .43, -.36), (.24, .33, -.27), (.31, .125, -.18), (.3, -.02, -.05), (.19, -.075, .125), (.07, -.04, .26), (0, 0, .33)]
    t.tube('vinyl', way, .046, (.13, .08, .05), 9, steps=4, gloss=.9)
    for k in range(1, len(way) - 1):
        a, b = np.array(way[k]), np.array(way[k + 1])
        t.turned('cloth', [(.0235, -.008), (.0265, -.005), (.0265, .005), (.0235, .008)], HEMP * .55, a, along(a, b), 9, sharp=-1)
    with t.at((0, 0, .3), turn(x=PI / 2)):
        t.turned('steel', [(.024, 0), (.034, .004), (.034, .03), (.027, .036), (.024, .1), (.031, .104), (.031, .118), (.022, .122), (.019, .15), (.027, .17), (.024, .172), (.014, .15)], BRASS * .75, n=14, sharp=.45, metal=.9, tints=[1, 1, 1, .9, .8, .9, .9, .7, .5, .3, .2, .1])
    t.taper('steel', [(0, .025, .39, .012), (0, .06, .4, .01), (0, .075, .43, .014), (0, .07, .455, .006)], BRASS * .8, 6)
