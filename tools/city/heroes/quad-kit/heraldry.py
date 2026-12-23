"""The king's cloth. The device is invented: a gold sun over three waves, for the spring he believes in, on dark red."""

import math

from kit import add, mul

FIELD, EDGE, GOLD, WAVE, POLE = "canvas#6f1a24@0.25", "canvas#d9cda9@0.25", "canvas#c99a33@0.15", "canvas#e4dcc4@0.2", "lumber#6b5136@0.4"


def device(m, at, size, right=(1, 0, 0), up=(0, 0, 1), lift=0.012):
    """Sun over water, drawn as flat pieces. `size` is its full height."""
    n = (right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]); r = size * 0.19
    pt = lambda u, v, k=1.0: add(add(add(at, mul(right, u)), mul(up, v)), mul(n, lift * k)); c = size * 0.18
    m.face([pt(r * math.cos(2 * math.pi * i / 14), c + r * math.sin(2 * math.pi * i / 14)) for i in range(14)], GOLD, n)
    for i in range(12):
        a = 2 * math.pi * i / 12; w = 0.13; l = 1.75 if i % 2 == 0 else 1.45
        m.face([pt(r * 1.12 * math.cos(a - w), c + r * 1.12 * math.sin(a - w)), pt(r * 1.12 * math.cos(a + w), c + r * 1.12 * math.sin(a + w)), pt(r * l * math.cos(a), c + r * l * math.sin(a))], GOLD, n)
    for k in range(3):
        y, t, w = -size * (0.20 + 0.11 * k), size * 0.028, size * 0.36; pts = [(-w + 2 * w * i / 12, y + size * 0.022 * math.sin(i * math.pi / 2)) for i in range(13)]
        for a, b in zip(pts, pts[1:]): m.face([pt(a[0], a[1] - t), pt(b[0], b[1] - t), pt(b[0], b[1] + t), pt(a[0], a[1] + t)], WAVE, n)


def banner(m, at, wide, tall, right=(1, 0, 0), out=(0, 1, 0), tails=True, rows=6, belly=0.10, seed=0):
    """A hanging cloth from its top middle, with a pale edge, the device and swallow tails."""
    cols = 6; pos = lambda u, v: add(add(at, mul(right, u)), add((0, 0, -v), mul(out, belly * math.sin(math.pi * min(v / tall, 1)) + 0.05 * math.sin(u * 4 + v * 1.6 + seed))))
    for j in range(rows):
        for i in range(cols):
            u0, u1 = -wide / 2 + wide * i / cols, -wide / 2 + wide * (i + 1) / cols; v0, v1 = tall * j / rows, tall * (j + 1) / rows
            cut = lambda u: v1 - (tall * 0.13 * (1 - abs(abs(u) / (wide / 2) * 2 - 1)) if tails and j == rows - 1 else 0)
            low = [cut(u0), cut(u1)]
            if tails and j == rows - 1: low = [v1 - tall * 0.12 * (1 - abs(u) / (wide / 2)) for u in (u0, u1)]
            for side in (1, -1): m.quad(pos(u0, v0), pos(u1, v0), pos(u1, low[1]), pos(u0, low[0]), EDGE if i in (0, cols - 1) or j == 0 else FIELD, mul(out, side))
    faces = 1 if right[1] * out[0] - right[0] * out[1] > 0 else -1  # the device must look the same way as its side of the cloth
    for side in (1, -1): device(m, add(pos(0, tall * 0.44), mul(out, (0.03 + 0.05 * wide) * side)), min(wide * 0.95, tall * 0.5), mul(right, side * faces), (0, 0, 1), 0.02)


def standard(kit, street, foot, high, set_, support=None, ground=False):
    """A pole with a gilded sun and a small banner on a crosspiece."""
    x, y, z = foot; low = min(z, 0.4) if ground else z
    p = kit.panel(street.name("standard"), "column", "woodPost", (x, y, (low + z + high) / 2), 0.0, 0.0, (0.1, z + high - low, 0.1), 0 if ground else 2, set=set_, supports=support, health=90)
    m = p.mesh((x, y, z)); m.tube((0, 0, -0.3 if ground else 0), (0, 0, high), 0.04, POLE, 7); m.tube((0, -0.62, high - 0.25), (0, 0.62, high - 0.25), 0.025, POLE, 6)
    m.lathe([(0.0, high), (0.05, high + 0.05), (0.09, high + 0.13), (0.05, high + 0.21), (0.0, high + 0.32)], (0, 0, 0), "paint#c9a24a@0.2", 8)
    banner(m, (0.05, 0, high - 0.27), 1.15, min(2.0, high * 0.45), (0, 1, 0), (1, 0, 0), seed=x)
    return p
