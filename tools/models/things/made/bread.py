import math
import numpy as np
from kit import *

FLIES = True


def draw(t):
    """A country loaf: dark crust that burst along three cuts, flour in the folds, a flat pale underside."""
    crust, crumb = np.array((.44, .19, .062)), np.array((.78, .47, .2))
    def shape(p, half):
        q = p / half
        # Flat below, and never quite round.
        y = p[1] if p[1] > 0 else p[1] * (1 - .12 * (1 - min(1, q[0] ** 2 + q[2] ** 2)))
        k = 1 + .025 * math.sin(p[0] * 31 + 1) + .022 * math.sin(p[2] * 47 + p[0] * 30) + .012 * math.sin(p[0] * 90 + p[2] * 70)
        return np.array((p[0] * k, y, p[2] * k))
    k = len(t.p); t.sack('vinyl', (0, 0, 0), (.24, .125, .17), crust, None, n=(16, 9, 13), square=2.35, shape=shape, gloss=1.45)
    for i in range(k, len(t.p)):
        x, y, z = t.p[i]; up = max(0, y / .0625); side = min(1, math.hypot(x / .12, z / .085))
        # Darkest on the shoulders, floured on top, pale where it stood.
        f = max(0, math.sin(x * 47 + 2 * math.sin(z * 39)) * math.sin(z * 61 + x * 23)) * up
        c = crust * (1 - .42 * math.exp(-((up - .55) / .3) ** 2)) * (1.25 - .3 * side)
        t.c[i] = c * (1 - min(.8, .95 * f)) + np.array((1.1, .98, .8)) * min(.8, .95 * f) if y > -.045 else crust * 1.25
    # The cuts: burst open, pale and rough inside, the crust beside them dark. They lie in the skin and follow it.
    top = lambda x, z: .0625 * max(.001, 1 - abs(x / .12) ** 2.35 - abs(z / .085) ** 2.35) ** (1 / 2.35)
    for s in (-1, 0, 1):
        rows, m, e = [], (13, 6, 3)[t.level], ((-1, -.8, -.35, .1, .5, .82, 1), (-1, -.4, .4, 1), (-1, 1))[t.level]
        for i in range(m):
            f = 2 * i / (m - 1) - 1; w = (.0135 + .0015 * math.sin(i * 2.3 + s)) * (1 - f ** 4) ** .8 + .0006; cx, cz = s * .058 + f * .026, f * (.056 - .006 * abs(s))
            rows.append([(cx + q * w, top(cx + q * w, cz - q * w * .4) + .0009 + (.0014 if .6 < q < .95 else .0005 * math.sin(i * 1.9 + q * 5) if abs(q) < .9 else -.0016), cz - q * w * .4) for q in e])
        k = len(t.p); t.sheet('vinyl', rows, crumb, both=False, thick=.0006, gloss=1.6); w = len(e)
        for j in range(k, len(t.p)):
            q = abs(e[(j - k) % w]); t.c[j] = crumb * (1.12 if q < .3 else .92 if q < .6 else .62) if q < .95 else crust * .75
