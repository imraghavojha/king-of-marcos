"""The king's cloth. The device is invented: a gold sun over three waves, for the spring he believes in, on dark red."""

import math

from kit import add, mul

FIELD, EDGE, GOLD, WAVE, POLE = "canvas#6f1a24@0.25", "canvas#d9cda9@0.25", "canvas#c99a33@0.15", "canvas#e4dcc4@0.2", "lumber#6b5136@0.4"


def device(m, place, size, lift=0.006):
    """Sun over water. `place(u, v, d)` gives the point at u across and v up on the cloth, d in front of it."""
    r, c = size * 0.19, size * 0.18
    def face(pts, material):
        q = [place(u, v, lift) for u, v in pts]; m.face(q, material, tuple(a - b for a, b in zip(place(0, 0, 1.0), place(0, 0, 0.0))))
    for i in range(16): a, b = 2 * math.pi * i / 16, 2 * math.pi * (i + 1) / 16; face([(0, c), (r * math.cos(a), c + r * math.sin(a)), (r * math.cos(b), c + r * math.sin(b))], GOLD)
    for i in range(16):
        a = 2 * math.pi * i / 16; w = 0.12; l = 1.8 if i % 2 == 0 else 1.5; bend = 0.10 if i % 2 else 0.0
        face([(r * 1.10 * math.cos(a - w), c + r * 1.10 * math.sin(a - w)), (r * 1.10 * math.cos(a + w), c + r * 1.10 * math.sin(a + w)), (r * l * math.cos(a + bend), c + r * l * math.sin(a + bend))], GOLD)
    for k in range(3):
        y, t, w = -size * (0.20 + 0.11 * k), size * 0.026, size * 0.36; pts = [(-w + 2 * w * i / 20, y + size * 0.022 * math.sin(i * math.pi / 2.5)) for i in range(21)]
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            e, f = t * min(1, (i + 0.4) / 3, (20 - i) / 3), t * min(1, (i + 1.4) / 3, (19 - i) / 3 + 0.05); face([(a[0], a[1] - e), (b[0], b[1] - f), (b[0], b[1] + f), (a[0], a[1] + e)], WAVE)


def banner(m, at, wide, tall, right=(1, 0, 0), out=(0, 1, 0), tails=True, rows=12, belly=0.10, seed=0):
    """A hanging cloth from its top middle, with a pale border, the device and swallow tails. It folds more toward the foot."""
    edge = min(0.10, wide * 0.09); us = [-wide / 2, -wide / 2 + edge, *[(-wide / 2 + edge) + (wide - 2 * edge) * i / 8 for i in range(1, 8)], wide / 2 - edge, wide / 2]
    foot = lambda u: tall - (tall * 0.12 * (1 - abs(u) / (wide / 2)) if tails else 0)
    def pos(u, v, d=0.0):
        t = v / tall; fold = (0.012 + 0.035 * t) * math.sin(u / wide * 15 + seed) + 0.02 * t * math.sin(u / wide * 7 + v * 2.2 + seed * 2)
        return add(add(at, mul(right, u * (1 - 0.03 * t))), add((0, 0, -v), mul(out, belly * math.sin(math.pi * min(t, 1)) * 0.8 + fold + d)))
    for side in (1, -1):
        for lo, hi, material in ((0, 1, EDGE), (1, 9, FIELD), (9, 10, EDGE)):
            m.grid([[pos(us[i], edge + (foot(us[i]) - edge) * j / rows, 0.003 * side) for i in range(lo, hi + 1)] for j in range(rows + 1)], material, mul(out, side))
        m.grid([[pos(u, edge * j, 0.003 * side) for u in us] for j in range(2)], EDGE, mul(out, side))
        k = 1 if side > 0 else -1; flip = 1 if right[1] * out[0] - right[0] * out[1] > 0 else -1  # keeps the sun's rays turning the same way on both faces
        device(m, lambda u, v, d: pos(u * k * flip, tall * 0.44 - v, (0.003 + d) * side), min((wide - 2 * edge) * 0.98, tall * 0.5))
    for i in range(round(wide / 0.045)):  # fringe
        u = -wide / 2 + (i + 0.5) * wide / round(wide / 0.045); a = pos(u, foot(u)); m.beam(a, add(a, (0, 0, -0.07)), 0.012, 0.006, GOLD, up=out, caps=False)


def standard(kit, street, foot, high, set_, support=None, ground=False):
    """A pole with a gilded sun and a small banner on a crosspiece."""
    x, y, z = foot; low = min(z, 0.4) if ground else z
    p = kit.panel(street.name("standard"), "column", "woodPost", (x, y, (low + z + high) / 2), 0.0, 0.0, (0.1, z + high - low, 0.1), 0 if ground else 2, set=set_, supports=support, health=90)
    m = p.mesh((x, y, z)); m.tube((0, 0, -0.3 if ground else 0), (0, 0, high), 0.04, POLE, 7); m.tube((0, -0.62, high - 0.25), (0, 0.62, high - 0.25), 0.025, POLE, 6)
    m.lathe([(0.0, high), (0.05, high + 0.05), (0.09, high + 0.13), (0.05, high + 0.21), (0.0, high + 0.32)], (0, 0, 0), "paint#c9a24a@0.2", 8)
    banner(m, (0.05, 0, high - 0.27), 1.15, min(2.0, high * 0.45), (0, 1, 0), (1, 0, 0), seed=x)
    return p


def hang(kit, name, at, wide, tall, yaw, supports, storey=1, set_="occupied", seed=0):
    """A banner on a wall, a bridge or a tower, from its top middle. It looks along `yaw`, where 0 is +y."""
    x, y, z = at; p = kit.panel(name, "rail", "railing", (x, y, z - tall / 2), yaw, 0, (wide, tall, 0.05), storey, set=set_, supports=supports, surface="cloth", health=50)
    m = p.mesh((x, y, z)); m.tube((-wide / 2 - 0.1, 0.02, 0.03), (wide / 2 + 0.1, 0.02, 0.03), 0.025, POLE, 6); banner(m, (0, 0.05, 0), wide, tall, (1, 0, 0), (0, 1, 0), rows=12, seed=seed)
    return p


def sandbags(street, x, y, z, turn=0.0, long=3.2, rows=4, set_="occupied"):
    """A chest-high wall of filled sacks, laid in bond."""
    def draw(m, w, d, h):
        t = h / rows
        for r in range(rows):
            n = round(w / 0.62); shift = 0.5 if r % 2 else 0.0
            for i in range(n + (1 if shift else 0)):
                a, b = max(-w / 2, -w / 2 + (i - shift) * w / n), min(w / 2, -w / 2 + (i + 1 - shift) * w / n); c = -h / 2 + t * (r + 0.5); tone = ("canvas#9a8a68@0.45", "canvas#8b7c5d@0.5", "canvas#a5956f@0.45")[(i * 5 + r * 3) % 3]; k = 0.02 * ((i * 7 + r) % 3)
                ring = [(-0.5, 0.0), (-0.44, 0.38), (-0.3, 0.5), (0.3, 0.5), (0.44, 0.38), (0.5, 0.0), (0.44, -0.38), (0.3, -0.5), (-0.3, -0.5), (-0.44, -0.38)]
                sack(m, a, b, d + k, c, t, ring, tone)
    return street.block(x - long / 2, y - 0.25, x + long / 2, y + 0.25, z, z + 0.27 * rows, "canvas#9a8a68@0.45", turn=turn, build="concrete", set_=set_, draw=draw)


def sack(m, a, b, deep, middle, thick, ring, tone):
    """One sack along x between a and b, pinched at its ends."""
    rows = [[(u, q * deep * s, middle + p * thick * 1.08 * s) for q, p in ring] for u, s in ((a, 0.6), (a + 0.09, 1.0), (b - 0.09, 1.0), (b, 0.6))]
    for r0, r1 in zip(rows, rows[1:]):
        for i in range(len(ring)):
            j = (i + 1) % len(ring); q, p = (ring[i][0] + ring[j][0]) / 2, (ring[i][1] + ring[j][1]) / 2; m.quad(r0[i], r1[i], r1[j], r0[j], tone, (0, q, p))
    m.face(rows[0], tone, (-1, 0, 0)); m.face(rows[-1], tone, (1, 0, 0))
