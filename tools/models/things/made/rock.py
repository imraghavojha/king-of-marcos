import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """A stone as people throw it and engines do: struck roughly round, never quite."""
    hewn(t, (.01, -.005, 0), (.64, .5, .58), 5)
