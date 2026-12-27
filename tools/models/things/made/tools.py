import math
import numpy as np
from kit import *


def draw(t):
    """The red box out of the back of a truck, and the spanner that never goes back into it."""
    red = np.array((.33, .036, .026)) / .6
    W, H, D = .545, .288, .285
    t.box('paint', (0, .1, 0), (W, .196, D - .012), red, bevel=.006, wear=.35, gloss=.9)
    for s in (-1, 1):
        t.box('paint', (0, .03, s * (D / 2 - .004)), (W - .03, .012, .006), red * .9, bevel=.0025, wear=.25)
        t.box('paint', (s * (W / 2 + .0005), .1, 0), (.004, .13, D - .07), red * .92, bevel=.002, wear=.4)
    # The lid laps over, its shoulders are sloped.
    t.box('paint', (0, .2145, 0), (W + .005, .04, D), red * 1.06, bevel=.004, wear=.28, gloss=.85)
    slope = lambda p: np.array((p[0] * (1 - .05 * (p[1] > 0)), p[1], p[2] * (1 - .3 * (p[1] > 0))))
    t.box('paint', (0, .261, 0), (W, .053, D - .006), red * 1.02, bevel=.005, wear=.35, gloss=.85, bend=slope, skip='-y')
    for s in (-1, 1):
        x = s * .18
        t.box('steel', (x, .222, .146), (.044, .052, .006), (.8, .78, .74), bevel=.002)
        t.box('steel', (x, .176, .1445), (.036, .034, .007), (.7, .68, .64), bevel=.002)
        t.tube('steel', [(x - .014, .182, .15), (x - .014, .215, .153), (x, .222, .154), (x + .014, .215, .153), (x + .014, .182, .15)], .0045, (.85, .83, .8), 5, steps=2)
        t.box('steel', (x * 1.1, .222, -.144), (.05, .05, .005), IRON * 2, bevel=.0015)
        t.box('steel', (s * .098, .292, 0), (.03, .01, .034), (.7, .68, .64), bevel=.002)
    t.tube('steel', [(-.1, .292, 0), (-.099, .33, 0), (-.088, .366, 0), (-.06, .378, 0), (.06, .378, 0), (.088, .366, 0), (.099, .33, 0), (.1, .292, 0)], .0085, (.75, .73, .7), 7, steps=2)
    t.tube('vinyl', [(-.055, .378, 0), (0, .3785, 0), (.055, .378, 0)], .027, BLACK * 1.2, 9, steps=1)
    t.print('badge', (0, .125, D / 2 - .0052), (.14, .053))
    # A combination spanner across the lid.
    with t.at((-.05, .2935, .075), turn(y=.12)):
        chrome = (1.05, 1.03, 1.)
        t.box('steel', (0, 0, 0), (.24, .006, .015), chrome, bevel=.0025, gloss=.6, wear=.1)
        t.turned('steel', [(.0215, -.0055), (.0215, .0055), (.013, .0055), (.013, -.0055)], chrome, (.132, 0, 0), None, 12, gloss=.6)
        for s in (-1, 1):
            t.box('steel', (-.14, 0, s * .0135), (.036, .009, .0115), chrome, turn(y=.24 - s * .1), bevel=.0025, gloss=.6)
        t.box('steel', (-.122, 0, 0), (.015, .009, .03), chrome, turn(y=.24), bevel=.0025, gloss=.6)
