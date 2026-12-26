import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """The front door of a sedan, torn off at the hinges: skin outside (+z), its lining and arm rest inside, a frame without glass."""
    blue = np.array((.075, .17, .21))

    def body(p, half):
        # Bulges outward, with a crease under the window, and is dented.
        y = p[1] / half[1]
        p = p.copy(); p[2] += .028 * (1 - y * y) * (1 if p[2] > 0 else .3) - (.045 * math.exp(-((p[0] - .2) ** 2 / .02 + (p[1] + .05) ** 2 / .012)) if p[2] > 0 else 0)
        p[0] += .05 * max(0, -y) ** 2 * (1 if p[0] > 0 else 0)
        return p
    t.sack('paint', (0, -.215, 0), (1.15, .636, .1), blue, None, n=(13, 8, 2), square=14., shape=body, gloss=.75, metal=.25)
    t.box('vinyl', (0, -.09, .078), (1.12, .03, .012), (.05, .05, .055), bevel=.004)
    t.box('steel', (0, .092, .012), (1.16, .02, .085), (.06, .06, .065), bevel=.006, metal=.2)
    # Handle in its cup.
    t.sack('vinyl', (-.41, -.02, .066), (.21, .055, .012), (.03, .035, .04), None, n=(6, 4, 2), square=4.)
    t.sack('paint', (-.41, -.015, .083), (.19, .026, .024), blue * 1.1, None, n=(7, 4, 4), square=4., gloss=.7, metal=.25)
    t.turned('steel', [(.011, 0), (.01, .004), (0, .004)], (1, 1, 1), (-.29, -.018, .072), turn(x=PI / 2), 10)
    # Frame of the window with its rubber, and teeth of glass still in it.
    way = [(-.545, .09, 0), (-.548, .4, -.012), (-.53, .585, -.024), (-.46, .628, -.028), (0, .632, -.03), (.2, .6, -.028), (.3, .52, -.022), (.56, .1, 0)]
    t.tube('paint', way, .05, blue, 8, steps=2, flat=.75, up=(0, 0, 1), metal=.25, gloss=.75)
    t.tube('vinyl', [(x * .955, .1 + (y - .1) * .955, z + .002) for x, y, z in way], .024, (.03, .03, .032), 5, steps=2)
    t.grain = .04
    for row in (((-.53, .19), (-.5, .13), (-.44, .115), (-.43, .1)), ((-.2, .1), (-.16, .125), (-.12, .118), (-.07, .16), (-.05, .1)), ((.17, .1), (.25, .12), (.3, .17), (.34, .3), (.42, .245), (.47, .1))):
        t.sheet('vinyl', [[(x, .098, .006), (x, y, .006 - y * .02)] for x, y in row], (.16, .22, .2), gloss=.12, thick=.004)
    t.grain = 1.
    # Mirror.
    t.taper('vinyl', [(.52, .125, .04, .05), (.57, .135, .09, .04)], (.05, .05, .055), 7)
    t.sack('paint', (.6, .15, .125), (.2, .125, .1), blue, None, n=(5, 4, 3), square=3.4, gloss=.7, metal=.25)
    t.box('steel', (.6, .15, .073), (.165, .092, .004), (1.2, 1.25, 1.3), bevel=.001, scale=.05, gloss=.25)
    # Inside.
    t.sack('vinyl', (-.01, -.2, -.052), (1.06, .55, .03), (.17, .165, .16), None, n=(6, 5, 2), square=9.)
    t.sack('cloth', (-.02, -.13, -.075), (.66, .16, .03), (.23, .22, .21), None, n=(5, 3, 2), square=5.)
    t.sack('vinyl', (-.08, -.215, -.105), (.52, .055, .09), (.1, .1, .1), None, n=(6, 3, 3), square=4.)
    t.sack('vinyl', (.05, -.43, -.075), (.62, .11, .055), (.13, .125, .12), None, n=(5, 3, 3), square=6.)
    t.turned('vinyl', [(.075, 0), (.073, .006), (0, .009)], (.04, .04, .04), (.4, -.41, -.066), turn(x=-PI / 2), 16)
    # The hinges, bent, and the wire that hung on.
    for y in (-.02, -.4):
        t.box('steel', (.6, y, -.01), (.09, .05, .012), IRON * 1.6, turn(y=.5, z=.2), bevel=.002)
    t.tube('vinyl', [(.56, -.2, 0), (.63, -.22, .01), (.68, -.3, -.02), (.66, -.38, .02)], .014, (.03, .03, .03), 6, steps=3)
