import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """Cast iron, 80 cm, worn bright where tyres run over it."""
    iron = IRON * 1.25
    t.turned('zinc', [(0, -.0355), (.37, -.0355), (.385, -.03), (.4, .012), (.402, .03), (.398, .0355), (.374, .036), (.371, .029)], iron, n=40, sharp=.5, metal=.75, gloss=1.2)
    t.open = .8
    for b in range(5):
        # The plate in lanes, or its picture would run together in the middle.
        z = [-.381 + .1524 * (b + f) for f in np.linspace(0, 1, 5)]
        t.sheet('zinc', [[(s * math.sqrt(max(1e-5, .381 ** 2 - q * q)) * k, .029, q) for q in z] for s, k in ((1, 1), (1, .5), (1, 0), (-1, .5), (-1, 1))], iron, both=False, metal=.75, gloss=1.2, plan=True)
    t.open = 0.
    n = 9
    for i in range(n):
        for j in range(n):
            x, z = (i - (n - 1) / 2) * .072, (j - (n - 1) / 2) * .072
            if .1 < math.hypot(x, z) < .335:
                t.box('steel', (x, .0315, z), (.05, .015, .02), np.array((.3, .27, .235)) * t.r.uniform(.8, 1.15), turn(y=(i + j) % 2 * PI / 2), bevel=.004, metal=.7, gloss=1.15, wear=.9, skip='-y')
    t.turned('steel', [(.082, .029), (.08, .037), (.066, .037), (.064, .031), (0, .031)], np.array((.26, .235, .2)), n=20, metal=.7)
    for k in range(5):
        a = k * 2 * PI / 5
        t.box('steel', (.03 * math.sin(a), .0325, .03 * math.cos(a)), (.012, .009, .05), np.array((.34, .31, .27)), turn(y=a), bevel=.002, metal=.7, wear=.8, skip='-y')
    for s in (-1, 1):
        t.box('vinyl', (s * .35, .0305, 0), (.018, .004, .05), (.02, .02, .02), bevel=None)
    # Ribs below: it turns in the air.
    for k in range(4):
        t.box('zinc', (0, -.045, 0), (.7, .022, .018), iron * .8, turn(y=k * PI / 4), bevel=.003, metal=.7, gloss=1.3)
