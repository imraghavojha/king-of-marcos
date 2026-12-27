import math
import numpy as np
from kit import *


def draw(t):
    """A cedar post that has stood outside for years: grey, split from the top, an iron band that keeps the split from going on, and a cap board."""
    r, grey = t.r, GREY * OLD
    a = .0525
    # The post in lengths, so that the damp at its foot and the weather at its head can have a colour of their own. Not quite straight.
    cuts = (0, .05, .16, .42, .8, 1.16, 1.31)
    tone = (.36, .5, .74, .86, .9, .95, .8)
    b = 0 if t.level else .007
    ring = [(-a + b, a), (a - b, a), (a, a - b), (a, -a + b), (a - b, -a), (-a + b, -a), (-a, -a + b), (-a, a - b)] if b else [(-a, a), (a, a), (a, -a), (-a, -a)]
    k = len(ring); bend = lambda y: (.0022 * math.sin(y * 2.6), .0018 * math.sin(y * 3.7 + 1))
    for i in range(k):
        (x0, z0), (x1, z1) = ring[i], ring[(i + 1) % k]
        wide = math.hypot(x1 - x0, z1 - z0); n = (z0 - z1, x1 - x0); n = (-n[0], n[1]) if n[0] * (x0 + x1) + n[1] * (z0 + z1) < 0 else n
        n = np.array((x0 + x1, 0, z0 + z1)); n /= np.linalg.norm(n)
        t.next(); U, V, q = t.spot('pine', wide)
        P, T, C = [], [], []
        for y, c in zip(cuts, tone):
            dx, dz = bend(y)
            P += [(x0 + dx, y, z0 + dz), (x1 + dx, y, z1 + dz)]; T += [(U + y, V), (U + y, V + wide)]; C += [c - 1 + (.25 if wide < .02 else 0)] * 2
        tri = [q for j in range(len(cuts) - 1) for q in ((2 * j, 2 * j + 1, 2 * j + 3), (2 * j, 2 * j + 3, 2 * j + 2))]
        t.put(P, [n] * len(P), T, grey, tri, 0., 1.05, np.array(C), 'pine')
    # Splits: long and black, from the band down.
    if t.level == 0:
        for side, x, y0, y1, w in ((0, .012, 1.19, .74, .0042), (1, -.018, 1.18, .9, .003), (2, .02, .72, .31, .0035), (0, -.027, .55, .2, .0026), (3, .005, 1.18, .62, .0045)):
            with t.at((0, 0, 0), turn(y=side * PI / 2)):
                m = 7; P = []
                for j in range(m):
                    f = j / (m - 1); y = y0 + (y1 - y0) * f; dx = x + .0035 * math.sin(f * 9 + side) + .002 * math.sin(f * 23); h = w * (1 - f) ** .6 * (.75 + .25 * math.sin(f * 17)) + .0003
                    P += [(dx - h / 2, y, a + .0026), (dx + h / 2, y, a + .0026)]
                t.put(P, [(0, 0, 1)] * len(P), [(.3 + p[0], .02 + .1 * p[1]) for p in P], (.05, .042, .036), [q for j in range(m - 1) for q in ((2 * j, 2 * j + 1, 2 * j + 3), (2 * j, 2 * j + 3, 2 * j + 2))], 0., 1.2, 0., 'pine')
    # The band, its ends lapped and nailed.
    dx, dz = bend(1.245)
    for s in range(4):
        R = turn(y=s * PI / 2)
        rusty(t, np.array((dx, 1.245, dz)) + R @ (0, 0, a + .0022), (2 * a + .0088, .042, .0044), R)
        for x in (-.032, .034) if t.level == 0 else ():
            t.turned('paint', [(.0062, 0), (.005, .0022), (0, .0032)], (.3, .17, .11), np.array((dx, 1.245 + r.uniform(-.006, .006), dz)) + R @ (x, 0, a + .0044), R @ turn(x=PI / 2), 7, gloss=1.7, metal=0.)
        # What rain has washed out of it: narrow at first, gone after two hands.
        if t.level == 0:
            for q in range(3):
                w, x, lo = r.uniform(.006, .017), r.uniform(-.04, .04), r.uniform(.08, .24)
                with t.at((dx, 0, dz), R):
                    t.next(); U, V, _ = t.spot('pine', w); P, T, C, m = [], [], [], 5
                    for j in range(m):
                        f = j / (m - 1); y = 1.225 - lo * f; h = w * (1 - .7 * f)
                        P += [(x - h / 2, y, a + .0021), (x + h / 2, y, a + .0021)]; T += [(U + y, V), (U + y, V + h)]; C += [(np.array((.5, .33, .22)) * (1 - f) + np.array((.86, .86, .86)) * f)] * 2
                    t.put(P, [(0, 0, 1)] * len(P), T, grey, [v for j in range(m - 1) for v in ((2 * j, 2 * j + 1, 2 * j + 3), (2 * j, 2 * j + 3, 2 * j + 2))], 0., 1.05, 0., 'pine')
                    for j in range(2 * m):
                        t.c[j - 2 * m] = grey * C[j]
    # A bent nail somebody hung things on.
    if t.level < 2:
        t.tube('paint', [(.01, .985, a - .004), (.01, .984, a + .012), (.011, .99, a + .024), (.0115, 1.003, a + .028)], .0055, (.3, .17, .1), 5, steps=2, gloss=1.6, metal=0.)
    # The cap: two boards side by side, cupped by the sun.
    for s in (-1, 1):
        board(t, (0, 1.33, s * .0682), (.27, .04, .1335), turn(x=s * .012), tone=.86 + .06 * s, cuts=3, bow=.0012, old=GREY, grain='x')
        for x in (-.03, .032):
            t.nail((x, 1.3515, s * .034), d=.011, tint=(.3, .17, .11))
