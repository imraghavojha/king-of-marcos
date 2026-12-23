"""Rest poses of the animals. They use the soldiers' 40-bone layout, so one shader poses everything; only the meanings differ.

Each entry is index: (name, parent index, x, y, z). Left legs are given; right legs mirror them.
Bones 28, 29 and 31 to 39 have no motion of their own.
"""
import numpy as np


def _skeleton(rows, fallback):
    names, parents, rest = [], [], []
    for i in range(40):
        n, p, x, y, z = rows.get(i, (f"spare{i}", 0, *fallback)); names.append(n); parents.append(p); rest.append((x, y, z))
    assert all(p < i for i, p in enumerate(parents)), "parents come first"
    return dict(names=names, parents=parents, rest=np.array(rest, float))


def _mirrored(rows):
    for l, r in ((7, 14), (8, 15), (9, 16), (10, 17), (20, 24), (21, 25), (22, 26), (23, 27)):
        n, p, x, y, z = rows[l]; q = p if p < 6 else p + (7 if p < 11 else 4); rows[r] = (n[:-1] + "R", q, -x, y, z)
    return rows


HORSE = _skeleton(_mirrored({
    0: ("croup", -1, 0, 1.33, 0.52), 1: ("loin", 0, 0, 1.36, 0.2), 2: ("withers", 1, 0, 1.36, -0.32), 3: ("neckLow", 2, 0, 1.34, -0.74), 4: ("neckHigh", 3, 0, 1.6, -1.05), 5: ("head", 4, 0, 1.8, -1.32), 6: ("jaw", 5, 0, 1.66, -1.33),
    7: ("shoulderL", 2, -0.2, 1.16, -0.52), 8: ("forearmL", 7, -0.25, 0.9, -0.37), 9: ("foreCannonL", 8, -0.277, 0.5, -0.41), 10: ("foreHoofL", 9, -0.277, 0.2, -0.365), 11: ("tail1", 0, 0, 1.47, 0.84), 12: ("tail2", 11, 0, 1.12, 0.98), 13: ("tail3", 12, 0, 0.72, 0.95),
    18: ("earL", 5, -0.07, 1.86, -1.33), 19: ("earR", 5, 0.07, 1.86, -1.33),
    20: ("thighL", 0, -0.17, 1.2, 0.48), 21: ("gaskinL", 20, -0.215, 0.93, 0.36), 22: ("hindCannonL", 21, -0.2, 0.6, 0.655), 23: ("hindHoofL", 22, -0.195, 0.21, 0.52),
    30: ("saddle", 1, 0, 1.6, -0.04), 31: ("bit", 5, 0, 1.52, -1.58), 28: ("eyeL", 5, -0.09, 1.7, -1.45), 29: ("eyeR", 5, 0.09, 1.7, -1.45),
}), (0, 1.33, 0.52))

# Shoulder height 0.78 m: a heavy mastiff cross, not a pet.
DOG = _skeleton(_mirrored({
    0: ("croup", -1, 0, 0.62, 0.3), 1: ("loin", 0, 0, 0.63, 0.12), 2: ("withers", 1, 0, 0.62, -0.12), 3: ("neckLow", 2, 0, 0.64, -0.2), 4: ("neckHigh", 3, 0, 0.74, -0.235), 5: ("head", 4, 0, 0.85, -0.275), 6: ("jaw", 5, 0, 0.79, -0.33),
    7: ("shoulderL", 2, -0.08, 0.55, -0.27), 8: ("forearmL", 7, -0.09, 0.41, -0.19), 9: ("foreCannonL", 8, -0.09, 0.17, -0.21), 10: ("foreHoofL", 9, -0.09, 0.06, -0.22), 11: ("tail1", 0, 0, 0.62, 0.42), 12: ("tail2", 11, 0, 0.5, 0.52), 13: ("tail3", 12, 0, 0.36, 0.57),
    18: ("earL", 5, -0.045, 0.92, -0.27), 19: ("earR", 5, 0.045, 0.92, -0.27),
    20: ("thighL", 0, -0.08, 0.56, 0.3), 21: ("gaskinL", 20, -0.09, 0.38, 0.22), 22: ("hindCannonL", 21, -0.09, 0.2, 0.38), 23: ("hindHoofL", 22, -0.09, 0.06, 0.35),
}), (0, 0.62, 0.3))
