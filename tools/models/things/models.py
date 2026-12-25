"""The ten. Same names, size and origin as in src/client/stage/props.ts, so whoever puts, throws, carries or tips one over need not know."""
import math

import numpy as np

from kit import V, spline, turned

PI = math.pi
SIDES = (-1, 1)
ALL = {}  # name -> how it is made, in the order of the file; src/client/stage/real.ts has the same names in REAL


def thing(make):
    ALL[make.__name__] = make
    return make


def mud(high, dark=.5):
    """The foot of a thing that stands outside is darker."""
    return lambda pos: 1 - dark * np.clip(1 - pos[:, :, 1] / high, 0, 1) ** 1.6
