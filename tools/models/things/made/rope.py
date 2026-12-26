import math
import numpy as np
from kit import *

FLIES = True


def draw(t):
    """A length of hemp as thick as a thumb and a half. The stage hangs several one below the other: each is whipped with
    tarred line and ends in a tuft. No loop at its end: with coils above it that was a noose, whatever it was meant for."""
    hemp = HEMP * np.array((.8, .84, .92))
    way = [(.02 * math.exp(-((y - 1.1) / .5) ** 2) + .0016 * math.sin(y * 11), y, .0016 * math.cos(y * 9)) for y in (*np.linspace(1.96, .1, 14), -.05, -.2, -.217)]
    k = len(t.p); laid(t, way, .042, hemp, 12); t.blotch(k, (.12, .14, .17), .07)
    tar = np.array((.2, .15, .11))
    # Two whippings: one where the next length is tied on, one above the tuft.
    for y, n in ((-.03, 7), (-.21, 6)):
        if t.level < 2:
            roping(t, (0, y, 0), .0222, n, .0052, tar)
    # The tuft: yarns that have opened and gone pale.
    r = t.r; m = (19, 8, 4)[t.level]
    for j in range(m):
        a = j * 2.4; q = .4 + .6 * (j % 3) / 2; x, z = math.sin(a) * 1.5, math.cos(a) * 1.5; low = r.uniform(.084, .11) if j else .11; w = (.0068, .011, .017)[t.level]
        t.taper('cloth', [(x * .009 * q, -.208, z * .009 * q, w), (x * .017 * q, -.24, z * .017 * q, w), (x * .024 * q + .004 * math.sin(j), -.215 - low * .7, z * .024 * q, w * .7), (x * .027 * q, -.222 - low, z * .029 * q, .0015)], hemp * r.uniform(.95, 1.3), 4)
