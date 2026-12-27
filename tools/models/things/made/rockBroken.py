import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """One that did not survive the ground: two halves, the fresh faces towards each other, and what splintered off."""
    hewn(t, (-.14, -.03, .01), (.4, .46, .52), 5, n=(8, 8, 8), marks=4, split=((1, .1, .15), .55), R=turn(z=.25))
    hewn(t, (.19, -.06, -.02), (.34, .4, .5), 17, n=(8, 7, 8), marks=4, split=((-1, .25, .1), .55), R=turn(y=.5, z=-.45))
    for j, (x, z, q) in enumerate(((.02, .2, .1), (.07, .27, .065), (-.01, -.24, .08), (.33, .2, .07), (.12, .13, .05))):
        if j < (5, 3, 0)[t.level]:
            hewn(t, (x, -.215 + q * .33, z), (q, q * .7, q * .85), 40 + j, n=(3, 3, 3), faces=6, marks=0, tint=LIME * 1.15, mud=.3)
