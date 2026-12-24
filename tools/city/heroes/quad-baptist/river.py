"""The blue river: a band of glazed tiles that runs round the house under the eaves, falls down the wall beside the car park and turns up again
behind the pool, on the painted wall of the hall."""
import math

from shell import rnd

TILES = ("paint#2f6f93@0.12", "paint#3f8fae@0.12", "paint#245676@0.12", "paint#6fb3c0@0.1", "paint#2a7f8f@0.12"); FOAM = "paint#d9e6df@0.1"


def band(front, points, wide=0.24, seed=1, step=0.17, rows=2, lift=0.012, inside=False):
    """Tiles along a line (s, z) on a front, each on the wall panel it covers, outdoors or `inside`."""
    r = rnd(seed); line = []; o = -1 if inside else 1; y = -front.thick - lift if inside else lift
    for (s0, z0), (s1, z1) in zip(points, points[1:]): n = max(1, round(math.hypot(s1 - s0, z1 - z0) / step)); line += [(s0 + (s1 - s0) * i / n, z0 + (z1 - z0) * i / n) for i in range(n)]
    line.append(points[-1])
    def normal(i): a, c = line[max(i - 1, 0)], line[min(i + 1, len(line) - 1)]; l = math.dist(a, c); return -(c[1] - a[1]) / l, (c[0] - a[0]) / l
    tier = lambda s, z: next((k for k, i in front.panels if front.cuts[i] - 1e-6 <= s <= front.cuts[i + 1] + 1e-6 and abs(front.panels[k, i].center[2] - z) <= front.panels[k, i].props["size"][1] / 2 + 1e-6), 0)
    for i, (a, c) in enumerate(zip(line, line[1:])):
        na, nc = normal(i), normal(i + 1); s, z = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2; q = min(max(s, 0), front.cuts[-1] - 0.01); m = front.mesh(tier(s, z), max(e for e, c in enumerate(front.cuts[:-1]) if c <= q + 1e-6), inside)
        for j in range(rows):
            u, v = (j / rows - 0.5) * wide, ((j + 1) / rows - 0.5) * wide - 0.012; k = 0.93; tone = FOAM if next(r) > 0.95 else TILES[int(next(r) * len(TILES))]; e = (a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k)
            m.quad((a[0] + na[0] * u, y, a[1] + na[1] * u), (e[0] + nc[0] * u, y, e[1] + nc[1] * u), (e[0] + nc[0] * v, y, e[1] + nc[1] * v), (a[0] + na[0] * v, y, a[1] + na[1] * v), tone, (0, o, 0))


def waves(s0, s1, z, high=0.09, long=2.6, start=0.0): n = max(2, round((s1 - s0) / 0.3)); return [(s0 + (s1 - s0) * i / n, z + high * math.sin(start + 2 * math.pi * (s1 - s0) * i / n / long)) for i in range(n + 1)]


def mural(m, x0, x1, z0, z1, y):
    """The river painted on the wall over the pool: sky, hills, cypresses with their knees in the water. Faces north (+y)."""
    w, h = x1 - x0, z1 - z0; P = lambda u, v, o=0.0: (x0 + w * u, y + o, z0 + h * v); face = lambda pts, tone, o: m.face([P(min(1, max(0, u)), min(1, max(0, v)), o) for u, v in pts], tone, (0, 1, 0)); r = rnd(77)
    for v0, v1, t in ((0.86, 1.0, "#8fb4c4"), (0.74, 0.86, "#a9c5c9"), (0.6, 0.74, "#c8d3c4"), (0.0, 0.6, "#e3d8b4")): face([(0, v0), (1, v0), (1, v1), (0, v1)], f"paint{t}@0.15", 0)
    n = 24
    for o, base, high, f0, t in ((0.002, 0.58, 0.09, 1.7, "#8fa18c"), (0.004, 0.52, 0.07, 3.1, "#6f8a63"), (0.006, 0.45, 0.05, 5.3, "#557548")):
        top = [(i / n, base + high * (math.sin(f0 * i / n * 4 + f0) * 0.6 + math.sin(f0 * i / n * 9) * 0.3)) for i in range(n + 1)]; [face([(a[0], 0.25), (c[0], 0.25), c, a], f"paint{t}@0.15", o) for a, c in zip(top, top[1:])]
    mid = lambda v: 0.5 + 0.17 * math.sin(v * 9.5) * (1 - v * 1.6); half = lambda v: 0.46 * (1 - v / 0.52) ** 1.5 + 0.012; k = 16  # the water comes towards you and widens
    for i in range(k):
        v0, v1 = 0.5 * i / k, 0.5 * (i + 1) / k
        for j in range(4): a, c = j / 4 * 2 - 1, (j + 1) / 4 * 2 - 1; q = lambda v, e: (min(1, max(0, mid(v) + half(v) * e)), v); face([q(v0, a), q(v0, c), q(v1, c), q(v1, a)], TILES[int(next(r) * 5)] if i % 5 else FOAM if j == i % 4 else TILES[3], 0.009)
    for u, v, s in ((0.07, 0.16, 1.0), (0.2, 0.3, 0.66), (0.3, 0.38, 0.42), (0.93, 0.14, 1.0), (0.8, 0.29, 0.7), (0.7, 0.4, 0.4)):  # bald cypresses
        bark = "paint#7a5f49@0.2"; b, t = 0.032 * s, 0.013 * s; face([(u - b, v), (u - b * 0.4, v - 0.02), (u + b * 0.4, v - 0.02), (u + b, v), (u + t, v + 0.13 * s), (u + t * 0.8, v + 0.6 * s), (u - t * 0.8, v + 0.6 * s), (u - t, v + 0.13 * s)], bark, 0.012)
        for i in range(9):
            a, z = (i % 3 - 1) * 0.045 * s, v + (0.32 + 0.075 * (i // 3) * 1.3 + 0.03 * next(r)) * s; e = 0.05 * s * (1.1 - 0.2 * (i // 3)); face([(u + a + e * math.cos(q * math.pi / 4), min(0.985, z + e * 1.5 * math.sin(q * math.pi / 4))) for q in range(8)], ("paint#8c6a35@0.15", "paint#a77a3a@0.15", "paint#6f7f45@0.15")[(i * 2 + int(u * 10)) % 3], 0.014 + 0.0006 * i)
    for i in range(9): u, v = 0.1 + 0.1 * i + 0.03 * next(r), 0.72 + 0.16 * next(r); [m.beam(P(u, v, 0.02), P(u + o * 0.011, v + 0.02, 0.02), 0.012, 0.004, "paint#51605f@0.1") for o in (-1, 1)]
