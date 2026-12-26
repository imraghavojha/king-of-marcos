import math
import numpy as np
from kit import *


def draw(t):
    """A barn lantern: tank, burner, two air tubes, a hood with holes, wire round where the flame stands. The flame is the game's (0.18 above the foot)."""
    blue = np.array((.055, .1, .13)) / .55
    t.turned('paint', [(0, .006), (.088, .006), (.092, .002), (.101, .003), (.1065, .01), (.108, .03), (.1065, .05), (.101, .058), (.082, .066), (.05, .073), (.046, .078)], blue, n=24, sharp=.7, gloss=.9, dent=lambda a, y: -.05 * math.exp(-((a - 1.1) ** 2 / .06 + (y - .03) ** 2 / .0004)))
    t.turned('steel', [(.02, 0), (.022, .002), (.022, .012), (.016, .016), (0, .017)], BRASS * .7, (.062, .064, .045), turn(x=.2, z=-.25), 10)
    t.turned('steel', [(.047, .076), (.047, .084), (.064, .086), (.066, .09), (.063, .095), (.03, .097), (.029, .112), (.034, .118), (.028, .134), (.012, .14), (.0115, .15), (.006, .15)], BRASS * .62, n=18, sharp=.5, gloss=1.15)
    # The wick and what is burnt on it.
    t.box('webbing', (0, .149, 0), (.014, .012, .004), BLACK, bevel=None)
    t.turned('steel', [(.004, 0), (.009, .001), (.009, .006), (.004, .007)], BRASS * .7, (.064, .108, 0), turn(z=-PI / 2), 10)
    t.rod('steel', (.028, .108, 0), (.066, .108, 0), .0035, BRASS * .6, 5)
    for s in (-1, 1):
        t.tube('paint', [(s * .1, .044, 0), (s * .113, .06, 0), (s * .1145, .1, 0), (s * .1115, .19, 0), (s * .1095, .27, 0), (s * .1, .312, 0), (s * .076, .325, 0), (s * .05, .324, 0)], .0155, blue * .95, 8, steps=2, gloss=.9)
    # The globe is gone, as from most of them. Its wire basket is left.
    hoop = lambda R, y: [(R * math.cos(a), y, R * math.sin(a)) for a in np.arange(10) * PI / 5]
    for R, y in ((.0615, .103), (.0705, .185)):
        t.tube('steel', hoop(R, y), .0034, IRON * 2, 3, closed=True, steps=2)
    for k in range(6):
        a = PI / 6 + k * PI / 3
        q = lambda R, y: (R * math.cos(a), y, R * math.sin(a))
        t.tube('steel', [q(.0615, .098), q(.0715, .145), q(.0705, .195), q(.052, .278)], .003, IRON * 2, 3, steps=2)
    t.turned('paint', [(.05, .27), (.058, .272), (.0585, .28), (.05, .284), (.046, .3), (.0455, .334), (.062, .34), (.0635, .346), (.05, .362), (.042, .383), (.03, .392), (0, .3945)], blue * 1.05, n=20, sharp=.55, gloss=.9)
    t.turned('steel', [(.05, .27), (.043, .3), (.02, .3), (0, .301)], BLACK, n=14, flip=True, metal=0., gloss=1.5)
    for k in range(10):
        a = k * PI / 5
        t.box('steel', (.0462 * math.sin(a), .318, .0462 * math.cos(a)), (.009, .017, .0014), BLACK * .5, turn(y=a), bevel=None, metal=0., gloss=2., skip='-z')
    # The bail: down on both sides to the tubes, high enough for a hand or a nail.
    w = .1235
    t.tube('steel', [(-.113, .29, 0), (-w, .3, 0), (-w - .002, .35, .003), (-.104, .43, .006), (-.055, .475, .008), (0, .4845, .008), (.055, .475, .008), (.104, .43, .006), (w + .002, .35, .003), (w, .3, 0), (.113, .29, 0)], .0044, IRON * 2.1, 6, steps=2)
    t.tube('pine', [(-.03, .482, .008), (0, .4845, .008), (.03, .482, .008)], .012, OLD * .6, 7, steps=1)
