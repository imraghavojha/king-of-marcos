import math
import numpy as np
from kit import *

FLIES = True


def draw(t):
    """A goose feather cut to a pen: the barbs stripped off where the fingers are, the point black with old ink."""
    y = np.array((.17, .29, 0)); long = np.linalg.norm(y); y = y / long; x = np.array((y[1], -y[0], 0))
    n = (17, 8, 4)[t.level]
    way = lambda f: y * long * f + x * (.012 * math.sin(f * PI) - .004 * f) + np.array((0, 0, .007 * f * f))
    horn = np.array((1.28, 1.12, .78))
    # The shaft, square to the light and thinner to the top.
    t.grain = .25
    t.taper('vinyl', [(*way(f), d) for f, d in ((.1, .0062), (.16, .0068), (.3, .0064), (.5, .005), (.75, .0032), (1., .0008))], horn, 7, gloss=.6)
    # The cut: a scoop, two shoulders, a nib with ink on it.
    for a, b, d, e, c in ((.052, .1, .0045, .0062, horn * .92), (.018, .052, .0024, .0045, (.12, .1, .1)), (0, .018, .0008, .0024, (.035, .032, .04))):
        t.taper('vinyl', [(*way(a), d), (*way((a + b) / 2), (d + e) / 2), (*way(b), e)], c, 6, gloss=.5, flat=(1., .55))
    t.grain = 1.
    # The vane: one side broad, one narrow, both turned up a little, torn where fingers and weather have parted the barbs.
    r = t.r; tears = {1: (.66,), -1: (.47,)}
    for s, wide in ((1, .029), (-1, .0165)):
        edges = sorted([.265, 1.] + [q for q in tears[s] if t.level == 0])
        for a, b in zip(edges[:-1], edges[1:]):
            m = max(4, int(n * (b - a) / .7) + 2); P, T, tri = [], [], []; q = (0, .5, 1) if t.level == 0 else (0, 1)
            for i, f in enumerate(np.linspace(a + .0012, b - .0015, m)):
                g = (f - .26) / .74; w = wide * min(1, 5.5 * g + .12) ** .6 * (1 - max(0, g - .55) / .45 * .62) * (1 + .012 * math.sin(f * 31 + s))
                # At a tear the barbs on both sides hang to different ends.
                w *= 1 - .1 * math.exp(-((b - f) / .012) ** 2) * (b < 1)
                o = way(f); tip = y * (.026 + .012 * (1 - g)) * (w / wide)
                # The leaves of a block of paper are as fine as barbs, and as white. Each row of corners is one barb.
                v = (1376 + 5 + 38 * abs((i * .27 + s) % 2 - 1)) / 1024
                for k in q:
                    P.append(o + (x * s * w + tip) * k + np.array((0, 0, .0075 * k * k + .0012 * math.sin(f * 27) * k))); T.append((.4 + f + .5 * w * k, v))
            j = len(q); tri = [c for i in range(m - 1) for k in range(j - 1) for e in [i * j + k] for c in ((e, e + j, e + j + 1), (e, e + j + 1, e + 1))]
            P = np.array(P); nor = np.array((-.25 * s * x[0], -.25 * s * x[1], 1.)); c = np.array((1.16, 1.24, 1.44)) * (.96 if s < 0 else 1.)
            shade_ = np.tile([-.12, 0, .04] if j == 3 else [-.08, .03], m)
            for e in (1, -1):
                t.put(P + (0, 0, e * .0004), [nor * e] * len(P), T, c, tri, 0., .85, shade_, 'pages')
    # Down at the foot of the vane.
    if t.level == 0:
        for k in range(8):
            f = .25 + .0035 * k; s = (-1) ** k; o = way(f); w = .005 + .0016 * k
            t.tube('pages', [o, o + x * s * w * .6 + y * .007 + (0, 0, .003), o + x * s * w + y * (.009 - .0014 * k) + (0, 0, .006)], .0034, (1.2, 1.25, 1.4), 3, steps=1, flat=.35)
