import math
import numpy as np
from kit import *


def draw(t):
    """The ledger, shut: the same boards, corners and ribbon as in ledger.py, so that both can lie on one shelf."""
    cloth_, r = np.array((.195, .045, .032)), t.r
    for y in (-.0185, .0525):
        t.box('vinyl', (.167, y, 0), (.342, .0056, .438), cloth_, bevel=.0018, wear=.6, gloss=1.2, cuts=2, bend=lambda p, e=1 if y > 0 else 0: p + np.array((0, e * .003 * (p[0] / .17) ** 3 * math.cos(p[2] * 5), 0)))
        for s in (-1, 1):
            t.box('vinyl', (.32, y + (.0034 if y > 0 else -.0008), s * .202), (.037, .0032, .037), (.36, .2, .11), bevel=None, gloss=1.1)
            t.box('steel', (.333, y + (.0022 if y > 0 else 0), s * .2135), (.012, .0062, .012), BRASS * .6, bevel=.001)
    # The back: rounded, with raised bands, dull where a hand pulls it off the shelf.
    t.turned('vinyl', [(.0365, -.217), (.0372, -.1), (.0365, 0), (.0372, .1), (.0365, .217)], cloth_ * 1.05, (.013, .017, 0), turn(x=PI / 2), 14, start=PI * 1.02, span=PI * .96, gloss=1.1)
    for z in (-.16, -.055, .055, .16):
        t.turned('vinyl', [(.0372, -.0045), (.0394, -.002), (.0394, .002), (.0372, .0045)], cloth_ * 1.35, (.013, .017, z), turn(x=PI / 2), 14, start=PI * 1.02, span=PI * .96, gloss=.95)
    # The pages, a finger's breadth inside the boards, not all of one length.
    for i, (y0, y1, e) in enumerate(((-.0157, .009, 0), (.009, .031, .0016), (.031, .0499, .0004))):
        t.box('pages', (.166 + e / 2, (y0 + y1) / 2, 0), (.31 + e, y1 - y0, .412 + 2 * e), np.array((1.04, 1., .94)) * r.uniform(.93, 1.04), bevel=None, grain='z', skip='-x -y +y', gloss=1.)
    t.print('record', (.176, .0567, 0), (.14, .0665), turn(x=-PI / 2), n=(2, 2), bow=lambda x, y: .0006, gloss=1.2)
    t.tube('webbing', [(.29, .046, .205), (.293, .034, .2115), (.297, .01, .214), (.305, -.0125, .222), (.31, -.0155, .2265)], .008, (.5, .07, .05), 4, steps=1, flat=.12, up=(0, 1, .3))
