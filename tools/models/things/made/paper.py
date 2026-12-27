import math
import numpy as np
from kit import *

FLIES = True


def draw(t):
    """An open letter on parchment between two sticks: it never lies flat, and the seal hangs heavy at its corner."""
    W, H = .488, .35
    # It was rolled up: near the sticks it still wants to go back, and its lower edge lifts.
    curl = lambda x, y: .017 * (abs(x) / .244) ** 5 - .009 * math.cos(x * 6.4) * (.55 + y * 1.1) + .0035 * math.sin(x * 21 + y * 13) + .007 * max(0, -y - .06) / .115 * math.sin(x * 9 + 1) + .0065
    t.print('letter', (0, 0, 0), (W, H), n=(18, 8), bow=curl, tint=(1.1, 1.08, 1.04))
    # Its back is bare skin.
    m, n = ((18, 8), (9, 4), (2, 1))[t.level]
    rows = [[(x, y, curl(x, y) - .0012) for x in np.linspace(-W / 2, W / 2, m + 1)] for y in np.linspace(-H / 2, H / 2, n + 1)]
    t.next(); r = np.array(rows); nor = np.cross(np.gradient(r, axis=1), np.gradient(r, axis=0)); nor /= -np.linalg.norm(nor, axis=2, keepdims=True); U, V, _ = t.spot('cloth', .1)
    tri = [q for i in range(n) for j in range(m) for a in [i * (m + 1) + j] for q in ((a, a + 1, a + m + 2), (a, a + m + 2, a + m + 1))]
    t.put(r.reshape(-1, 3), nor.reshape(-1, 3), [(1.45 + .34 * p[0], 1.163 + .11 * (p[1] / H + .5)) for p in r.reshape(-1, 3)], (1.02, .9, .66), tri, 0., 1.6, 0., 'vinyl')
    # The sticks: turned ash, a few turns of skin round each.
    for s in (-1, 1):
        x = s * .251
        t.turned('cloth', [(.0125, -.172), (.0128, .0), (.0122, .173)], (.7, .56, .38), (x, 0, .012), None, 9)
        for e in (-1, 1):
            t.turned('pine', [(.0085, .165), (.0085, .178), (.0145, .18), (.017, .188), (.0145, .197), (.007, .2025), (0, .203)], OLD * (.5, .42, .36), (x, 0, .012), turn(z=0 if e > 0 else PI), 10, gloss=.7, sharp=.3)
    # Wax, pressed down while it was soft, so it stands up round the stamp.
    sx, sy = .174, -.137; sz = curl(sx, sy) + .0006
    n = (18, 10, 7)[t.level]; wob = lambda a: 1 + .09 * math.sin(3 * a + 1) + .06 * math.sin(5 * a) + .03 * math.sin(9 * a + 2)
    with t.at((sx, sy, sz), turn(x=PI / 2)):
        t.grain = .3
        t.turned('vinyl', [(.0305, 0), (.0312, .003), (.028, .0068), (.0236, .0074), (.0212, .0042), (.0205, .0032), (.0, .0032)], (.36, .016, .014), n=n, gloss=.55, dent=lambda a, y: wob(a) - 1 if y < .0071 else .5 * (wob(a) - 1), sharp=.2)
        if t.level == 0:
            for k in range(4):
                a = 2 * PI * k / 4 + .2; t.box('vinyl', (.0088 * math.sin(a), .0042, .0088 * math.cos(a)), (.0066, .0026, .009), (.42, .02, .017), turn(y=a), bevel=.0009, gloss=.5)
            t.turned('vinyl', [(.005, .003), (.0042, .0062), (0, .0068)], (.42, .02, .017), n=8, gloss=.5)
        t.grain = 1.
    # The strip the seal was pressed on through a slit.
    t.sheet('cloth', [[(sx - .012 + .001 * k, sy - .02 - .012 * k, sz - .001 + .0015 * math.sin(k * 1.4)), (sx + .004 + .0015 * k, sy - .02 - .012 * k, sz - .0005 + .0015 * math.sin(k * 1.4 + .5))] for k in range(4)], (1.05, .92, .68))
