"""How places and corner numbers lie in the files: each as the step from the one before, first all low bytes, then all high ones. Steps back are the odd numbers.
A tenth smaller than the numbers as they are. src/client/stage/small.ts reads it."""
import numpy as np


def steps(a):
    d = np.diff(np.asarray(a).astype('<i4').ravel(), prepend=0).astype('<i2').astype('<i4')
    z = ((d << 1) ^ (d >> 31)).astype('<u2')
    return np.frombuffer(z.tobytes(), 'u1').reshape(-1, 2).T.copy()


def values(raw, at, n, kind):
    b = np.frombuffer(raw, 'u1', 2 * n, at).reshape(2, -1).astype('<i4'); z = b[0] | b[1] << 8
    return np.cumsum((z >> 1) ^ -(z & 1)).astype(kind)
