import math
import numpy as np
from kit import *


def draw(t):
    """Brown paper round something that is not quite a box, tied up crosswise by somebody who saves string."""
    W, H, D = .404, .166, .312
    brown = np.array((.86, .87, .86))
    lump = lambda p, half: p * (1 + .012 * math.sin(p[0] * 21 + p[2] * 17) + .014 * math.sin(p[1] * 29 + p[0] * 9)) - np.array((0, .0055 * math.exp(-(p[0] / .02) ** 2) + .0055 * math.exp(-(p[2] / .02) ** 2), 0)) * (p[1] > half[1] * .8)
    with t.at((0, H / 2 + .0015, 0)):
        t.sack('card', (0, 0, 0), (W, H, D), brown, n=(18, 8, 14), square=22., shape=lump)
        t.blotch(0, (.13, .15, .17), .05)
        # The flap where the sheet ends, and the folded triangles at both ends, held by tape that has gone yellow.
        if t.level < 2:
            rows = [[(x, -.02 + .003 * math.sin(x * 40), D / 2 + .0032 + .0012 * math.sin(x * 23)), (x, H / 2 - .006, D / 2 + .0008)] for x in np.linspace(-W / 2 + .008, W / 2 - .008, 9 if t.level == 0 else 4)]
            t.sheet('card', rows, brown * .93, both=False, thick=.001)
            for s in (-1, 1):
                x = s * (W / 2 + .0028)
                for k, (a, b, c) in enumerate((((-D / 2 + .022, H / 2 - .014), (D / 2 - .022, H / 2 - .014), (0, -.018)), ((-D / 2 + .022, -H / 2 + .014), (D / 2 - .022, -H / 2 + .014), (0, .012)))):
                    P = [(x + s * .0016 * (1 - k), y, z) for z, y in (a, b, c)]
                    t.next(); U, V, _ = t.spot('card', .05)
                    t.put(P, [(s, .12 - .24 * k, 0)] * 3, [(U + q[2], V + .02 + q[1] * .2) for q in P], brown * (.9, .84)[k], [(0, 1, 2)] if (s > 0) == (k == 0) else [(0, 2, 1)], 0., 1., 0., 'card')
                t.box('vinyl', (x + s * .0022, -.003, .004), (.0006, .062, .036), (1.05, .84, .46), turn(x=.08), bevel=None, gloss=.55, skip='-x' if s > 0 else '+x')
    # The label, stuck on by hand.
    over = lambda x, z: H / 2 + .0015 + H / 2 * (1 + .012 * math.sin(x * 21 + z * 17) + .014 * math.sin(H / 2 * 29 + x * 9))
    t.print('address', (-.098, 0, .076), (.178, .071), turn(y=.06) @ turn(x=-PI / 2), n=(6, 3), bow=lambda x, y: over(x - .098, .076 - y) + .0009 + .0018 * (abs(x) / .089) ** 6, tint=(1.05, 1.02, .98))
    # String: twice round each way, laid in the dents it has pulled.
    hemp = HEMP * .92
    for ax, e in ((0, .0032), (0, -.0036), (1, .003), (1, -.0034)):
        L = (D if ax == 0 else W) / 2 + .0032; y1, y0 = H - .0022, .0035
        way = [(-L + .012, y1), (0, y1 - .001), (L - .012, y1), (L - .002, y1 - .009), (L, H * .5), (L - .002, y0 + .008), (L - .012, y0), (-L + .012, y0), (-L + .002, y0 + .008), (-L, H * .5), (-L + .002, y1 - .009)]
        if e < 0 and t.level:
            continue
        w = e + .002 * math.sin(e * 900)
        t.tube('webbing', [(w, y, z) if ax == 0 else (z, y, w) for z, y in way], .0052, hemp, 4, steps=1, closed=True)
    # Knot and bow.
    y = H + .004
    t.sack('webbing', (0, y, 0), (.019, .012, .016), hemp * .85, n=(4, 3, 4), square=2.4)
    for s in (-1, 1):
        t.tube('webbing', [(s * .004, y + .002, 0), (s * .026, y + .017, -.013), (s * .055, y + .019, -.02), (s * .067, y + .0085, -.008), (s * .05, y + .004, .009), (s * .022, y + .006, .008), (s * .003, y + .003, .003)], .0048, hemp * 1.05, 5, steps=2)
        t.tube('webbing', [(s * .003, y, .004), (s * .017, y + .006, .026), (s * .031, y + .001, .046), (s * .034 + .012, y - .0005, .066 + .012 * s)], .0048, hemp, 5, steps=2)
