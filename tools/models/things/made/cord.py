import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """One metre long and one thick: the game makes it as long and as thin as it needs. Three strands, laid."""
    n, m, round_ = (12, 6, 5)[t.level], (22, 12, 1)[t.level], (8 / 3, 7 / 3, 0)[t.level]
    P, N, U, tri = [], [], [], []
    for i in range(m + 1):
        for j in range(n + 1):
            a, b = 2 * PI * j / n, 2 * PI * round_ * i / m
            lobe = .5 * (.85 + .15 * math.cos(3 * a)) if t.level < 2 else .46
            e = .45 * math.sin(3 * a) / (.85 + .15 * math.cos(3 * a)) if t.level < 2 else 0
            P.append((lobe * math.sin(a + b), i / m - .5, lobe * math.cos(a + b))); N.append((math.sin(a + b + e), 0, math.cos(a + b + e)))
            U.append((i / m * .5, .92 + .1 * abs(2 * j / n - 1)))
    for i in range(m):
        for j in range(n):
            a, b = i * (n + 1) + j, (i + 1) * (n + 1) + j
            tri += [(a, b, b + 1), (a, b + 1, a + 1)]
    t.put(P, N, U, HEMP * .8, tri, 0., 1.1, 0., 'cloth')
