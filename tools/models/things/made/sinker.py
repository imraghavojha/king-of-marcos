import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """The weight at the edge of a casting net: lead, poured in sand, on a loop of cord."""
    t.turned('zinc', [(0, -.07), (.025, -.068), (.043, -.05), (.051, -.02), (.048, .012), (.032, .038), (.016, .05), (.009, .054)], (.34, .34, .36), n=12, sharp=-1, metal=.6, gloss=1.3, dent=lambda a, y: .03 * math.sin(3 * a + y * 60))
    t.tube('cloth', [(-.008, .048, 0), (-.012, .062, 0), (0, .074, 0), (.012, .062, 0), (.008, .048, 0)], .007, HEMP * .7, 5, steps=2)
