import math
import numpy as np
from kit import *


def draw(t):
    """From a cafeteria: steel tube, its paint gone where shoes stood, oxblood vinyl with a split and the piping round it. Looks to -z."""
    tube, red = np.array((.24, .235, .225)), np.array((.15, .036, .027)) / .5
    for s in (-1, 1):
        x = s * .2245
        t.tube('paint', [(x * 1.06, .012, .206), (x * 1.02, .24, .19), (x, .43, .192), (x, .6, .205), (x, .8, .228), (x * .97, .874, .238), (x * .86, .902, .2435), (x * .5, .908, .245), (0, .908, .245)], .0235, tube, 8, steps=2, gloss=.75)
        t.tube('paint', [(x * 1.06, .012, -.208), (x * 1.02, .22, -.194), (x, .395, -.186), (x * .99, .42, -.165), (x * .99, .426, -.1), (x * .99, .426, .188)], .0235, tube, 8, steps=2, gloss=.75)
        t.rod('paint', (x * 1.025, .2, -.194), (x * 1.025, .2, .192), .0145, tube, 7, caps=False, gloss=.8)
        for z in (-.208, .206):
            t.turned('vinyl', [(0, 0), (.0135, 0), (.0155, .003), (.0148, .032), (.0122, .034)], BLACK, (x * 1.063, .0, z), None, 9)
        for z in (-.12, .13):
            t.turned('steel', [(.0085, 0), (.006, .004), (0, .005)], (.7, .7, .68), (s * .218, .413, z), turn(z=-s * PI / 2), 7)
    t.rod('paint', (-.225, .2, .19), (.225, .2, .19), .0145, tube, 7, caps=False, gloss=.8)
    t.rod('paint', (-.222, .418, -.14), (.222, .418, -.14), .013, tube, 6, caps=False)

    def sat(p, half):
        p = p.copy(); u, v = p[0] / half[0], p[2] / half[2]
        p[1] -= .012 * math.exp(-(u * u + (v - .1) ** 2) * 2.2) * max(0, p[1] / half[1])
        p[1] += .0025 * math.sin(p[0] * 40 + 2 * math.sin(p[2] * 25)) * max(0, 1 - u ** 4) * max(0, 1 - v ** 4)
        p[0] *= 1 - .07 * max(0, v)
        return p
    t.sack('vinyl', (0, .4555, -.006), (.508, .058, .448), red, n=(10, 4, 9), square=7., shape=sat, gloss=.85)
    # The piping, and the plywood the seat is screwed to.
    pipe = lambda X, Z, y, k=7.: [((abs(c) ** (2 / k)) * np.sign(c) * X * (1 - .07 * max(0, abs(s) ** (2 / k) * np.sign(s))), y, (abs(s) ** (2 / k)) * np.sign(s) * Z - .006) for a in np.arange(24) * PI / 12 + .13 for c, s in ((math.cos(a), math.sin(a)),)]
    for y in (.4405, .472) if t.level == 0 else ():
        t.tube('vinyl', pipe(.2525, .2225, y), .0062, red * .75, 3, closed=True, steps=1)
    t.box('pine', (0, .431, -.004), (.42, .012, .38), OLD * .6, bevel=None, skip='+y')
    lean = turn(x=.13)
    with t.at((0, .803, .226), lean):
        curve = lambda p, half: np.array((p[0], p[1] + .0, p[2] + .022 * (p[0] / half[0]) ** 2 * -1 + .012 + .0015 * math.sin(p[0] * 45 + p[1] * 30)))
        t.sack('vinyl', (0, 0, -.004), (.516, .214, .044), red, n=(10, 5, 3), square=6., shape=curve, gloss=.85)
        for s in (-1, 1):
            for x in (-.19, .19):
                t.turned('steel', [(.0075, 0), (.0055, .003), (0, .004)], (.8, .78, .74), (x, .0, .024), turn(x=PI / 2), 7) if s > 0 else None
    # The split in the seat, with what comes out of it.
    with t.at((.09, .477, -.15), turn(y=.5)):
        t.box('cloth', (0, .0002, 0), (.075, .003, .009), (1.05, .88, .5), bevel=None, skip='-y', gloss=1.1)
        t.box('vinyl', (.0, .0008, .0058), (.082, .0035, .0035), red * .5, bevel=None, skip='-y'); t.box('vinyl', (.0, .0008, -.0058), (.082, .0035, .0035), red * .5, bevel=None, skip='-y')
