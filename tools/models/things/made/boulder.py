import math
import numpy as np
from kit import *

FILE = 'ordnance'
FLIES = True


def draw(t):
    """What a siege engine throws: roughly hewn limestone, still with the marks of the chisel."""
    hewn(t, (0, 0, 0), (1.24, 1.08, 1.24), 12, n=(14, 13, 14), faces=15, marks=9, mud=.35)
