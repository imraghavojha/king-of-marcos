import math
import numpy as np
from kit import *

FILE = 'ordnance'


def draw(t):
    """A whole one and half of another."""
    brick(t, (0, .04, 0), (.25, .08, .12), turn(y=.4))
    with t.at((.09, .035, .19), turn(y=-.7)):
        brick(t, (0, 0, 0), (.14, .07, .115), None, .82)
        t.sack('card', (.071, 0, 0), (.012, .06, .1), (.58, .34, .36), None, n=(3, 5, 6), square=2.4, shape=lambda p, h: p * (1 + .12 * math.sin(p[1] * 190 + p[2] * 150)))
