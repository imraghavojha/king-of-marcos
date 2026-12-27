import math
import numpy as np
from kit import *

FILE = 'ordnance'


def draw(t):
    """A longneck somebody left on the kerb. It has rain and dirt on it."""
    glass = np.array((.045, .12, .035))
    out = [(.036, .004), (.041, .0), (.0435, .006), (.0438, .16), (.0425, .176), (.036, .197), (.026, .217), (.0195, .236), (.0165, .262), (.0152, .3), (.0172, .302), (.018, .306), (.0172, .311), (.0158, .313), (.0165, .3165), (.016, .3255), (.0125, .3275), (.0112, .322), (.0105, .29), (0, .286)]
    t.grain = .03
    t.turned('vinyl', out, glass, n=20, gloss=.2, sharp=.55, tints=[1, 1, 1, 1.05, 1.3, 1.5, 1.35, 1.2, 1.1, 1.2, 1.4, 1.4, 1.3, 1.1, 1.4, 1.5, 1.2, .5, .3, .2])
    t.grain = 1.
    t.turned(None, [(.0441, .062), (.0441, .142)], n=20, start=-1.5, span=3., print_='beer', gloss=.75)
    t.turned('cloth', [(.0443, .068), (.0443, .136)], (.72, .68, .58), n=16, start=1.75, span=2.8)
    # What is left of the foil round the neck.
    t.turned('steel', [(.0168, .268), (.0163, .296)], (1.15, .86, .4), n=12, start=.4, span=4.4, metal=.8, gloss=1.1)
