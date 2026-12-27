import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """Another one, flatter and longer. The stage takes this or `rock` for a stone, by the name of the place where it lies."""
    hewn(t, (.01, -.005, 0), (.66, .49, .57), 31, faces=9, marks=5, R=turn(x=.3, z=-.2))
