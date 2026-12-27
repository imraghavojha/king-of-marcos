import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """A crossbow bolt: thick, short, a four-edged iron point and two vanes of leather."""
    t.taper('pine', [(0, -.442, 0, .012), (0, -.436, 0, .0138), (0, -.25, 0, .0148), (0, -.004, 0, .0135)], (.75, .66, .56), 8, gloss=.8)
    t.turned('steel', [(.0074, -.04), (.0086, -.038), (.0082, -.008), (.0055, 0)], IRON * 1.4, n=8, sharp=-1)
    t.taper('steel', [(0, -.004, 0, .010), (0, .004, 0, .0155), (0, .012, 0, .0145), (0, .0335, 0, .0008)], (.55, .53, .5), 4, gloss=.9)
    for s in (-1, 1):
        rows = [[(s * .0065, y, 0), (s * w, y - d, 0)] for y, w, d in ((-.425, .02, .006), (-.39, .0215, .003), (-.33, .015, 0), (-.29, .0075, 0))]
        t.sheet('vinyl', rows, (.36, .19, .1), thick=.0018)
    for y in (-.29, -.43):
        t.turned('cloth', [(.0072, -.006), (.0085, -.0045), (.0085, .0045), (.0072, .006)], (.5, .42, .3), (0, y, 0), None, 7, sharp=-1)
