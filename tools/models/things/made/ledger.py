import math
import numpy as np
from kit import *


def draw(t):
    """The book of whoever writes names down. It lies open at its left edge: x runs from the spine."""
    cloth_, paper = np.array((.195, .045, .032)), (1.04, 1., .94)
    t.box('vinyl', (.167, -.0085, 0), (.34, .005, .438), cloth_, bevel=.0018, wear=.6, gloss=1.2)
    for s in (-1, 1):
        t.box('vinyl', (.32, -.0055, s * .202), (.036, .0025, .036), (.36, .2, .11), bevel=None, gloss=1.1)
        t.box('steel', (.333, -.0065, s * .214), (.012, .0065, .012), BRASS * .6, bevel=.001)
    t.turned('vinyl', [(.0125, -.216), (.0125, .216)], cloth_ * .8, (.0085, .006, 0), turn(x=PI / 2), 10, start=PI, span=PI * .95)
    # The block of pages: wavy from damp, a little fanned at the edge.
    W, D, n = .316, .408, (7, 6)
    top = lambda x, z: .047 + .0062 * math.sin(min(1, (x + .004) / .07) * PI / 2) - .0045 * (x / W) ** 2 + .0014 * math.sin(z * 34 + x * 9) * (x / W)
    P, N, T = [], [], []
    for sx, sz in ((1, 0), (0, 1), (0, -1)):
        k = n[0] if sz else n[1]
        P, tri, T = [], [], []
        for i in range(k + 1):
            f = i / k
            x, z = (W + .006, (f - .5) * D) if sx else (f * W + .006, sz * D / 2)
            h = top(x - .006, z)
            for y, off in ((-.006, 0), (h * .5, .002 + .002 * math.sin(i * 2.3)), (h, 0)):
                P.append((x + sx * off, y, z + sz * off)); T.append(((z if sx else x) + 1.1, 1376 / 1024 + .004 + (.047 - y) * .7))
        m = 3
        for i in range(k):
            for j in range(2):
                q = [i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1]
                a = np.cross(np.subtract(P[q[1]], P[q[0]]), np.subtract(P[q[2]], P[q[0]])) @ (sx, 0, sz) > 0
                q = q if a else q[::-1]
                tri += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
        t.put(P, [(sx, 0, sz)] * len(P), T, paper, tri)
    t.print('page', (.006 + W / 2, 0, 0), (W, D), turn(x=-PI / 2), n=(9, 7), bow=lambda x, y: top(x + W / 2, -y), tint=(1, .98, .94))
    # One leaf that stands up, and the ribbon.
    if t.level < 2:
        t.print('page', (.01 + W * .485, .0012, .004), (W * .97, D * .98), turn(x=-PI / 2) @ turn(z=-.012), n=(9, 7), bow=lambda x, y: top(x + W * .485, -y) + .0032 + .022 * max(0, (x / W + .1)) ** 2 * (1 + 2.2 * y), tint=(1.02, .99, .94), both=True)
    t.tube('webbing', [(.29, .0545, .16), (.293, .0535, .2), (.296, .035, .212), (.3, -.002, .216), (.306, -.0095, .2185)], .008, (.5, .07, .05), 4, steps=1, flat=.12, up=(0, 1, .3))
