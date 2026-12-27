import math
import numpy as np
from kit import *


def draw(t):
    """A school bag, half full, that has been dragged along a street. Pocket to -z, the straps to +z."""
    blue, dark, black = np.array((.075, .115, .15)) / .5, np.array((.05, .078, .09)) / .5, BLACK * 1.1

    def slump(p, half):
        p = p.copy(); f = p[1] / half[1]
        p[2] *= 1 + .1 * (1 - f) - .26 * max(0, f) ** 2
        p[0] *= 1 - .1 * max(0, f) ** 2 + .03 * (1 - f) / 2
        p[2] += .007 * math.sin(p[1] * 34 + 2.2 * math.sin(p[0] * 17)) * (1 - f * f) + .006 * math.sin(p[0] * 23 + p[1] * 19)
        p[1] -= .012 * max(0, f) * (1 + math.sin(p[0] * 14))
        p[0] += .005 * math.sin(p[1] * 41 + p[2] * 20)
        return p
    t.sack('cloth', (0, .211, .0), (.342, .42, .208), blue, n=(11, 13, 8), square=4.6, shape=slump)
    pocket = lambda p, half: np.array((p[0] * (1 - .06 * max(0, p[1] / half[1])) + .004 * math.sin(p[1] * 50), p[1] - .008 * math.cos(p[0] * 16) * max(0, p[1] / half[1]), p[2] * (1 + .22 * (-p[1] / half[1])) + .005 * math.sin(p[0] * 31 + p[1] * 37)))
    t.sack('cloth', (0, .145, -.112), (.296, .232, .1), dark, n=(9, 8, 5), square=5., shape=pocket, skip='+z')
    # Zips: over the top of the bag and round the pocket.
    arch = [(.158 * math.cos(a) if abs(math.cos(a)) < .93 else .158 * np.sign(math.cos(a)) * .97, .235 + .178 * math.sin(a) ** .7, -.035 - .0 * math.sin(a)) for a in np.linspace(.04, PI - .04, 13)]
    t.tube('webbing', arch, .016, black, 5, steps=1, flat=.45, up=(0, .4, -1))
    t.tube('steel', [(x, y + .003, z - .004) for x, y, z in arch], .0042, IRON * 2, 4, steps=1)
    way = [(.143 * c, .2 + .052 * s, -.151 + .012 * s) for a in np.linspace(.0, PI, 9) for c, s in ((math.cos(a), math.sin(a)),)]
    t.tube('webbing', way, .011, black, 4, steps=1, flat=.5, up=(0, .3, -1))
    t.box('steel', (.088, .21, -.166), (.006, .026, .0025), IRON * 2.5, turn(z=.25), bevel=.0008)
    t.tube('webbing', [(.088, .198, -.167), (.093, .176, -.172), (.09, .16, -.171)], .005, (.5, .1, .08), 4, steps=1)
    # The patch, and the diamond of pigskin nobody knows the use of.
    t.print('patch', (-.052, .108, -.1722), (.094, .057), turn(y=PI, x=-.09), n=(3, 2), bow=lambda x, y: .0015 * math.sin(x * 60))
    with t.at((0, .318, -.0985), turn(x=.12, z=PI / 4)):
        t.box('vinyl', (0, 0, 0), (.046, .046, .003), (.42, .24, .12), bevel=.001)
        for s in (-1, 1):
            t.box('vinyl', (s * .008, 0, -.0017), (.0035, .02, .001), BLACK * .5, turn(z=.0), bevel=None)
    # Padded straps and their tails.
    for s in (-1, 1):
        wide = [(s * .07, .4, .062), (s * .09, .392, .118), (s * .104, .33, .163), (s * .113, .24, .176), (s * .118, .16, .163), (s * .122, .1, .138)]
        t.tube('cloth', wide, .058, blue * .8, 8, steps=2, flat=.26, up=(0, .35, 1))
        t.tube('webbing', [(s * .122, .108, .143), (s * .13, .07, .136), (s * .136, .036, .108), (s * .138, .026, .07)], .024, black, 4, steps=2, flat=.16, up=(0, -.2, 1))
        t.tube('webbing', [(s * .124, .1, .148), (s * .127, .06, .176), (s * .12, .014, .19), (s * .1, .004, .215)], .022, black, 4, steps=2, flat=.14, up=(0, -.2, 1))
        t.box('vinyl', (s * .122, .104, .145), (.034, .024, .01), black, turn(x=.35), bevel=.002, gloss=.8)
    t.tube('webbing', [(-.05, .392, .04), (-.043, .452, .046), (-.018, .482, .048), (.018, .482, .048), (.043, .452, .046), (.05, .392, .04)], .019, black, 5, steps=2, flat=.3, up=(0, .2, 1))
