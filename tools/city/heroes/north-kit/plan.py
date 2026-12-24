"""Which points of a grid lie in an outline, without another package."""
import numpy as np


def within(x, y, ring):
    odd = np.zeros(x.shape, bool)
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        if b != d: odd ^= ((b > y) != (d > y)) & (x < (c - a) * (y - b) / (d - b) + a)
    return odd
