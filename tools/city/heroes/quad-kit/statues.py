"""Sculpture and living shapes from lofted tubes: horses, people, the bobcat."""

import math

from kit import add, cross, mul, sub, unit

BRONZE, STALLION, MANE = "steel#3e3228@0.35", "paint#33312a@0.35", "paint#26241f@0.35"


SMOOTH = 3


def curve(points, radii, squash):
    """Rounds a line of control points, with their radii, into a smooth one."""
    rows = [(*p, r, q) for p, r, q in zip(points, radii, squash)]; out = []
    for i in range(len(rows) - 1):
        a, b, c, d = rows[max(i - 1, 0)], rows[i], rows[i + 1], rows[min(i + 2, len(rows) - 1)]
        for k in range(SMOOTH):
            t = k / SMOOTH; out.append(tuple(0.5 * (2 * w1 + (w2 - w0) * t + (2 * w0 - 5 * w1 + 4 * w2 - w3) * t * t + (3 * w1 - w0 - 3 * w2 + w3) * t ** 3) for w0, w1, w2, w3 in zip(a, b, c, d)))
    out.append(rows[-1])
    return [v[:3] for v in out], [max(v[3], 0.004) for v in out], [v[4] for v in out]


def loft(m, points, radii, material, sides=8, squash=None, cap=True):
    """A tube through points with a radius at each. `squash` narrows it across, for heads and hooves."""
    if len(points) > 2 and SMOOTH > 1: points, radii, squash = curve(points, radii, squash or [1.0] * len(points))
    n = len(points); rows = []; side = None
    for i, p in enumerate(points):
        d = unit(sub(points[min(i + 1, n - 1)], points[max(i - 1, 0)]))
        if side is None:
            side = cross(d, (0.0, 0.0, 1.0))
            if math.sqrt(sum(v * v for v in side)) < 0.2: side = (0.0, 1.0, 0.0) if abs(d[1]) < 0.9 else (1.0, 0.0, 0.0)
        side = unit(sub(side, mul(d, sum(a * b for a, b in zip(side, d)))))  # carried along, so the tube never twists
        top = unit(cross(side, d)); r = radii[i]; q = squash[i] if squash else 1.0
        rows.append([add(p, add(mul(side, r * q * math.cos(2 * math.pi * k / sides)), mul(top, r * math.sin(2 * math.pi * k / sides)))) for k in range(sides + 1)])
    for a, b, p, q in zip(rows, rows[1:], points, points[1:]):
        d = unit(sub(q, p))
        for k in range(sides):
            pts = [a[k], a[k + 1], b[k + 1], b[k]]; ns = [unit(sub(v, p)) for v in pts[:2]] + [unit(sub(v, q)) for v in pts[2:]]
            m.face(pts, material, add(sub(a[k], p), sub(a[k + 1], p)), ns)
    if cap:
        m.face(rows[0][:-1], material, mul(unit(sub(points[1], points[0])), -1)); m.face(rows[-1][:-1], material, unit(sub(points[-1], points[-2])))


class Pose:
    """Moves points from the figure's own space (x forward, y left, z up) into a mesh."""

    def __init__(self, at=(0, 0, 0), turn=0.0, size=1.0, mirror=False):
        self.at, self.c, self.s, self.size, self.k = at, math.cos(turn), math.sin(turn), size, -1 if mirror else 1

    def __call__(self, x, y, z):
        x, y, z = x * self.size, y * self.size * self.k, z * self.size
        return (self.at[0] + x * self.c - y * self.s, self.at[1] + x * self.s + y * self.c, self.at[2] + z)


def horse(m, pose, coat, mane=MANE, rear=0.0, sides=8, saddle=None, look=0.0):
    """Height about 1.65 at the shoulder. `rear` lifts it on its hind legs by an angle."""
    r = pose.size; c, s = math.cos(rear), math.sin(rear); hx, hz = -0.62, 1.12
    def up(x, y, z): x, z = x - hx, z - hz; return pose(hx + x * c - z * s, y, hz + x * s + z * c)
    L = lambda pts, rad, mat=coat, fn=up, n=sides, sq=None: loft(m, [fn(*p) for p in pts], [v * r for v in rad], mat, n, sq)
    L([(-0.98, 0, 1.20), (-0.80, 0, 1.24), (-0.48, 0, 1.22), (-0.05, 0, 1.12), (0.35, 0, 1.15), (0.62, 0, 1.22), (0.80, 0, 1.25)], [0.10, 0.27, 0.32, 0.31, 0.32, 0.29, 0.14], sq=[1, 0.92, 0.9, 0.95, 0.88, 0.8, 0.8])
    bow = 0.25 if rear else 0.0
    neck = [(0.62, 0, 1.30), (0.86, look * 0.1, 1.55), (1.04 + bow * 0.3, look * 0.3, 1.80), (1.14 + bow, look * 0.5, 1.96)]
    L(neck, [0.27, 0.21, 0.16, 0.13], sq=[0.75, 0.65, 0.6, 0.65])
    hx1, hy1, hz1 = neck[-1]; L([(hx1 - 0.05, hy1, hz1 + 0.05), (hx1 + 0.10, hy1 + look * 0.1, hz1 - 0.02), (hx1 + 0.28, hy1 + look * 0.25, hz1 - 0.17), (hx1 + 0.44, hy1 + look * 0.38, hz1 - 0.32), (hx1 + 0.50, hy1 + look * 0.42, hz1 - 0.38)], [0.10, 0.145, 0.105, 0.085, 0.05], sq=[0.8, 0.75, 0.72, 0.8, 0.8])
    for y in (-0.06, 0.06): L([(hx1 - 0.02, hy1 + y, hz1 + 0.12), (hx1 - 0.01, hy1 + y * 1.4, hz1 + 0.27)], [0.035, 0.008], n=4)
    for i in range(5):  # mane in locks
        t = i / 4; a = [neck[0][k] + (neck[3][k] - neck[0][k]) * t for k in range(3)]; L([(a[0] - 0.15 + 0.06 * t, a[1] + 0.02, a[2] + 0.12), (a[0] - 0.20, a[1] + 0.12, a[2] - 0.02), (a[0] - 0.16, a[1] + 0.15, a[2] - 0.18)], [0.05, 0.06, 0.015], mane, n=5)
    L([(-0.98, 0, 1.28), (-1.14, 0, 1.18), (-1.22, 0.03, 0.88), (-1.17, 0.05, 0.50)], [0.05, 0.08, 0.10, 0.02], mane, n=6)
    for k, y in enumerate((-0.17, 0.17)):
        if rear:
            hip = up(-0.72, y, 1.10); g = lambda x, z: pose(-0.62 + x, y * 1.25, z)
            loft(m, [hip, g(0.14 - 0.1 * k, 0.72), g(-0.26 - 0.1 * k, 0.48), g(-0.12 - 0.1 * k, 0.12), g(-0.02 - 0.1 * k, 0.0)], [v * r for v in (0.21, 0.14, 0.075, 0.06, 0.08)], coat, sides)
            L([(0.48, y * 0.4, 1.22), (0.62, y, 1.10), (0.86 + 0.08 * k, y * 1.1, 0.80 + 0.1 * k), (1.12 + 0.1 * k, y * 1.1, 0.98 + 0.1 * k), (1.22 + 0.06 * k, y, 0.74 + 0.1 * k), (1.27 + 0.06 * k, y, 0.68 + 0.1 * k)], [0.05, 0.16, 0.10, 0.06, 0.05, 0.065])
        else:
            L([(-0.64, y * 0.45, 1.32), (-0.72, y * 0.95, 1.12), (-0.67, y * 1.12, 0.82), (-0.86, y * 1.1, 0.50), (-0.80, y * 1.1, 0.14), (-0.74, y * 1.1, 0.0)], [0.05, 0.20, 0.135, 0.07, 0.048, 0.07]); L([(0.50, y * 0.5, 1.32), (0.56, y * 0.92, 1.12), (0.57, y * 1.05, 0.80), (0.58, y * 1.02, 0.46), (0.57, y, 0.13), (0.62, y, 0.0)], [0.05, 0.155, 0.095, 0.06, 0.042, 0.068])
    if saddle:
        L([(-0.38, 0, 1.40), (-0.05, 0, 1.36), (0.28, 0, 1.42)], [0.20, 0.16, 0.20], "canvas#5a3a24@0.3", n=8, sq=[1.4, 1.5, 1.2])
        L([(-0.70, 0, 1.21), (-0.45, 0, 1.20), (-0.05, 0, 1.12), (0.30, 0, 1.14)], [0.335, 0.350, 0.340, 0.345], saddle, n=12, sq=[0.95, 0.95, 1.0, 0.93])  # blanket


def person(m, pose, skin, coat=None, legs=None, arms=None, lean=0.0, seat=None, sides=8, head=True):
    """About 1.8 tall, standing at the origin or astride `seat` = height of the hips. `arms` holds elbow and hand for each side."""
    coat, legs = coat or skin, legs or skin; r = pose.size; h = seat if seat is not None else 0.95
    L = lambda pts, rad, mat, n=sides, sq=None: loft(m, [pose(*p) for p in pts], [v * r for v in rad], mat, n, sq)
    L([(0, 0, h - 0.05), (0.02 + lean * 0.3, 0, h + 0.18), (0.02 + lean * 0.7, 0, h + 0.40), (lean, 0, h + 0.53), (lean, 0, h + 0.57)], [0.16, 0.145, 0.175, 0.13, 0.06], coat, sq=[1.1, 1.05, 1.2, 1.35, 1.0])
    if head: L([(lean, 0, h + 0.55), (lean + 0.01, 0, h + 0.64), (lean + 0.02, 0, h + 0.70), (lean + 0.02, 0, h + 0.80), (lean, 0, h + 0.87)], [0.055, 0.06, 0.095, 0.105, 0.05], skin, sq=[1, 1, 0.85, 0.85, 0.85])
    for k, y in enumerate((-1, 1)):
        elbow, hand = (arms or [((0.0, 0.27, 0.27), (0.08, 0.27, 0.02))] * 2)[k]
        L([(lean, y * 0.20, h + 0.48), (elbow[0] + lean * 0.6, y * elbow[1], h + elbow[2]), (hand[0], y * hand[1], h + hand[2])], [0.075, 0.055, 0.045], coat, 7)
        if seat is None: L([(0, y * 0.09, h), (0.03, y * 0.11, 0.50), (-0.01, y * 0.12, 0.08)], [0.105, 0.075, 0.055], legs); L([(-0.06, y * 0.12, 0.04), (0.17, y * 0.14, 0.03)], [0.05, 0.035], legs, 6)
        else: L([(0, y * 0.12, h), (0.30, y * 0.34, h - 0.16), (0.18, y * 0.38, h - 0.62), (0.30, y * 0.38, h - 0.68)], [0.11, 0.085, 0.055, 0.035], legs)


def stallions(m, z):
    """Two rearing horses chest to chest with forelegs crossed, one rider up and one thrown. About 5.2 tall."""
    s = 1.92; a, b = Pose((-1.42, 0.22, z), 0.0, s), Pose((1.42, -0.22, z), math.pi, s)
    horse(m, a, STALLION, STALLION, rear=1.02, sides=12); horse(m, b, STALLION, STALLION, rear=0.92, sides=12)
    q = Pose((-1.42 - 1.52, 0.22, z + 2.95), 0.0, 1.6); person(m, q, STALLION, seat=0.25, lean=0.32, arms=[((0.35, 0.25, 0.52), (0.62, 0.12, 0.62)), ((0.1, 0.42, 0.62), (0.32, 0.5, 0.95))], sides=10)
    g = lambda x, y, zz: (x, y - 0.95, z + zz)  # the thrown rider, on his back with an arm up
    loft(m, [g(-0.75, 0, 0.26), g(-0.35, 0, 0.30), g(0.05, 0.05, 0.36), g(0.32, 0.08, 0.44)], [0.24, 0.24, 0.27, 0.12], STALLION, 10); loft(m, [g(0.35, 0.08, 0.46), g(0.55, 0.1, 0.55), g(0.75, 0.12, 0.58)], [0.09, 0.16, 0.08], STALLION, 10)
    for y, up in ((-0.15, 0.55), (0.2, 0.25)): loft(m, [g(-0.75, y, 0.26), g(-1.15, y * 1.4, up + 0.25), g(-1.55, y * 1.5, 0.10)], [0.17, 0.12, 0.07], STALLION, 8)
    loft(m, [g(0.2, -0.2, 0.42), g(0.1, -0.55, 0.75), g(0.35, -0.6, 1.15)], [0.11, 0.085, 0.06], STALLION, 8); loft(m, [g(0.2, 0.3, 0.38), g(-0.1, 0.65, 0.18), g(0.25, 0.85, 0.10)], [0.11, 0.08, 0.06], STALLION, 8)
    for x in (-1.9, 1.9): loft(m, [(x, 0, z), (x * 0.95, 0, z + 0.22)], [0.7, 0.4], STALLION, 9)


def bobcat(m, z, s=1.35):
    """Low, stepping forward, head turned and snarling."""
    q = Pose((0, 0, z), 0.0, s); L = lambda pts, rad, n=10, sq=None, mat=BRONZE: loft(m, [q(*p) for p in pts], [v * s for v in rad], mat, n, sq)
    L([(-0.72, 0, 0.62), (-0.55, 0, 0.66), (-0.25, 0, 0.62), (0.10, 0, 0.60), (0.38, 0, 0.66), (0.56, 0, 0.72)], [0.10, 0.23, 0.22, 0.215, 0.235, 0.16], sq=[1, 0.95, 0.9, 0.9, 0.95, 1]); L([(-0.74, 0, 0.62), (-0.95, 0.02, 0.50), (-1.12, 0.03, 0.55), (-1.22, 0.03, 0.62)], [0.07, 0.06, 0.055, 0.045], 8)
    L([(0.50, 0.02, 0.74), (0.66, 0.06, 0.84), (0.76, 0.12, 0.88), (0.90, 0.20, 0.86), (1.00, 0.26, 0.81), (1.05, 0.29, 0.79)], [0.17, 0.20, 0.205, 0.17, 0.11, 0.05])
    L([(0.86, 0.17, 0.72), (0.98, 0.25, 0.68)], [0.09, 0.05], 8); L([(0.93, 0.22, 0.755), (1.02, 0.27, 0.735)], [0.05, 0.035], 6, mat="paint#5a1f1a@0.2")
    for y in (-0.13, 0.13):
        L([(0.70 - y * 0.5, 0.10 + y, 1.02), (0.70 - y * 0.6, 0.10 + y * 1.25, 1.15), (0.70 - y * 0.6, 0.10 + y * 1.35, 1.27)], [0.075, 0.045, 0.006], 5); L([(0.80 - y * 0.6, 0.15 + y * 1.3, 0.86), (0.76 - y * 0.7, 0.13 + y * 1.7, 0.70), (0.74 - y * 0.7, 0.13 + y * 1.6, 0.56)], [0.09, 0.08, 0.02], 6)
        L([(0.93 - y * 0.55, 0.22 + y * 0.6, 0.915), (0.955 - y * 0.55, 0.235 + y * 0.6, 0.915)], [0.026, 0.02], 6, mat="paint#12100e@0.1")
    for y, x0, reach in ((-0.14, 0.38, 0.42), (0.14, 0.36, 0.05)): L([(x0, y, 0.60), (x0 + reach * 0.5, y * 1.15, 0.34), (x0 + reach, y * 1.1, 0.10), (x0 + reach + 0.12, y * 1.1, 0.05)], [0.14, 0.095, 0.08, 0.06], 8)
    for y, x0, reach in ((-0.14, -0.52, -0.10), (0.14, -0.50, 0.34)): L([(x0, y, 0.60), (x0 + 0.12 + reach * 0.4, y * 1.15, 0.36), (x0 - 0.10 + reach, y * 1.1, 0.18), (x0 + reach, y * 1.1, 0.05), (x0 + reach + 0.13, y * 1.1, 0.04)], [0.18, 0.12, 0.065, 0.07, 0.05], 8)
    L([(-0.35, 0, 0.0), (0.2, 0, 0.03), (0.75, -0.02, 0.0)], [0.2, 0.3, 0.2], 9, [1.6, 1.5, 1.6])
