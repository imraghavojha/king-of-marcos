import math
import numpy as np
from kit import *


def draw(t):
    """A tin cup: rolled rim, a seam, a handle of folded sheet with its two rivets, dents, and the ring that coffee leaves."""
    tin = np.array((.78, .76, .71))
    def dent(a, y):
        return -.05 * math.exp(-((a - 2.2) ** 2 / .12 + (y - .05) ** 2 / .0002)) - .035 * math.exp(-((a - 4.6) ** 2 / .05 + (y - .022) ** 2 / .0001))
    t.turned('steel', [(0, .0025), (.041, .0025), (.043, 0), (.0462, .0006), (.0475, .004), (.0488, .02), (.0512, .045), (.0535, .072), (.0545, .0785), (.0562, .0795), (.0563, .0812), (.0548, .082), (.0532, .0808), (.0525, .072), (.05, .045), (.047, .02), (.0445, .0065), (0, .006)],
             tin, n=26, sharp=.6, dent=dent, gloss=1.15, metal=.4, tints=[.6, .6, .5, .75, .8, .95, 1, 1, .95, 1.15, 1.25, 1.2, .9, .75, .6, .45, .3, .28])
    # Dregs, dried on.
    t.turned('vinyl', [(.0452, .0095), (.03, .0088), (0, .0085)], (.055, .032, .018), n=16, gloss=.7)
    t.tube('steel', [(.0508, .068, 0), (.066, .072, 0), (.0795, .066, 0), (.083, .05, 0), (.0785, .032, 0), (.066, .023, 0), (.0492, .024, 0)], .0135, tin * .95, 6, steps=3, flat=.24, gloss=1.1, metal=.4, up=(0, 0, 1))
    for y, x in ((.0682, .0556), (.0242, .0516)):
        t.turned('steel', [(.0036, 0), (.003, .0014), (0, .002)], tin * 1.2, (x - .0008, y, 0), turn(z=-PI / 2), 7)
    # The seam under the handle.
    if t.level == 0:
        t.tube('steel', [(.0486, .008, 0), (.0515, .045, 0), (.054, .074, 0)], .0022, tin * .7, 4, steps=1)
