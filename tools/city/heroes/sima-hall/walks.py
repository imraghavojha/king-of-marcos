"""Routes for quad-kit/walk.ts, from the same numbers as the stairs: writes walks.json."""
import json
import math

from plan import HERE, LOW, Z, land
from shell import NORTH_CORE, OPEN, SCAFFOLD, SOUTH_CORE


def climb(F, k, z1=None, wide=1.5, slope=34.0):
    """Up one floor of a switchback: foot, half landing twice, head."""
    a, b = Z[k], z1 or Z[k + 1]; run = (b - a) / 2 / math.tan(math.radians(slope)); m = (a + b) / 2; off = wide / 2 + 0.06
    return [[*F(-off, -0.8), a], [*F(-off, run + 0.8), m], [*F(off, run + 0.8), m], [*F(off, -0.8), b]]


def tower(F, k0, k1, last=None): return [p for k in range(k0, k1) for p in climb(F, k, last if last and k == k1 - 1 else None, slope=25.0 if last and k == k1 - 1 else 34.0)]


def scaffold():
    x0, x1, y0, y1 = SCAFFOLD; a, b = y1 + 0.5, y0 - 0.5; stops = Z[3:8] + [LOW]; out = [[-31, -21, land(-31, -21)], [-27.6, b, land(-27.6, b)], [x1 - 0.6, b, stops[0]], [x1 - 0.6, a, stops[0]]]
    for p, q in zip(stops, stops[1:]): out += [[x0 + 0.6, a, (p + q) / 2], [x0 + 0.6, b, (p + q) / 2], [x1 - 0.6, b, q], [x1 - 0.6, a, q]]
    return out


g = lambda x, y: [x, y, land(x, y)]
W = {
    "street to the hall floor": [g(17, 36), g(17.6, 30), g(29.6, 24), g(29.6, 19.6), g(26.6, 18.4), [21.8, 16, -3.4], [16.2, 13.2, -3.4]],
    "hall to the gallery up the ramp": [[27, 10.2, -3.4], [25.2, 10.2, -3.4], [10.2, 10.2, 1.0], [10.2, 14, 1.0]],
    "north core, plant room to the roof": tower(NORTH_CORE, 0, 8, LOW) + [[-31.6, -4.8, LOW], [-28.9, -4.7, LOW], [-26, -4.7, LOW]],
    "north core doors": [p for k in range(1, 8) for p in climb(NORTH_CORE, k - 1)[-1:]][:1] + [[-29.4, -4.0, Z[1]], [-26.4, -4.0, Z[1]]],
    "south core, plant room to the roof": tower(SOUTH_CORE, 0, 8) + [[21.15, -18.0, Z[8]], [21.15, -15, Z[8]]],
    "south core to the lifts": [[21.2, -18.2, Z[5]], [20.4, -17.7, Z[5]], [18.2, -17.7, Z[5]], [17.6, -16, Z[5]], [15.7, -16, Z[5]]],
    "open stair, hall floor to the seventh": tower(OPEN, 1, 7),
    "barrow ramp to the terrace": [g(30, -29), [30, -26, land(30, -26.6)], [30, -11, Z[3]], [28.6, 0, Z[3]], [28.4, 10.4, Z[3]], [2, 20, Z[3]], [-24, 10.4, Z[3]]],
    "scaffold to the lower roof": scaffold() + [[-21.8, -14, LOW]],
    "west sill": [g(-10.1, -23), [-10.1, -14, 1.0]],
    "south sill": [g(25.4, -19.5), [25.4, -11, 1.0]],
    "north sill": [g(-31, 14.8), [-25.6, 10.7, 1.0]],
    "down to the plant room": [[27, 2.5, -3.4], [25.5, 2.5, -3.4], [18.6, 2.5, -7.6], [18.0, -1, -7.6]],
}
(HERE / "walks.json").write_text(json.dumps({k: [[round(v, 2) for v in p] for p in row] for k, row in W.items()}, indent=0) + "\n")
