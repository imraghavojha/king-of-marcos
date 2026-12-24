"""The Spanish hall: maroon beams, iron rings with candle bulbs, a dado of blue and gold tile, niches, a floor of patterned tiles."""
import math

import plant as pl
from dorm import under
from plant import BRASS, IRON
from shell import rnd

PI = math.pi; MAROON, FLAME = "planks#4f1f22@0.3", "paint#ffd692@0!1.7"
BLUE, GOLD, CREAM, DEEP = "tileFloor#2f5a8a@0.2", "tileFloor#d19a3a@0.2", "tileFloor#e9dfc4@0.2", "tileFloor#1f3a5c@0.2"


def dado(b, a, c, z, gaps=(), high=6, e=0.2, seed=0):
    """Glazed tiles along a wall from a to c with the room on the left: diamonds on cream between two rows of gold and blue. `gaps` are (from, to)."""
    l = math.dist(a, c); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); f = (-d[1], d[0]); n = round(l / e); w = l / n; m = b.on((a[0] + c[0]) / 2 + f[0] * 0.5, (a[1] + c[1]) / 2 + f[1] * 0.5, z); nn = (*f, 0)
    at = lambda u, v, o: (a[0] + d[0] * u + f[0] * o, a[1] + d[1] * u + f[1] * o, z + v); free = lambda u: not any(g0 - w / 2 < u < g1 + w / 2 for g0, g1 in gaps); run = None
    for i in range(n + 1):  # the ground in long strips, then the figures on it
        ok = i < n and free((i + 0.5) * w)
        if ok and run is None: run = i
        if not ok and run is not None:
            u0, u1 = run * w, i * w; run = None
            for v0, v1, tone in ((0, 0.1, DEEP), (0.1, 0.1 + e, GOLD), (0.1 + e, 0.1 + e * (high - 1), CREAM), (0.1 + e * (high - 1), 0.1 + e * high, GOLD)): m.quad(at(u0, v0, 0.014), at(u1, v0, 0.014), at(u1, v1, 0.014), at(u0, v1, 0.014), tone, nn)
            m.beam(at(u0, 0.12 + e * high, 0.02), at(u1, 0.12 + e * high, 0.02), 0.04, 0.04, DEEP)
            for u in (u0, u1): m.quad(at(u, 0, 0), at(u, 0, 0.014), at(u, 0.1 + e * high, 0.014), at(u, 0.1 + e * high, 0), DEEP, (d[0] * (1 if u == u1 else -1), d[1] * (1 if u == u1 else -1), 0))
    for i in range(n):
        u = (i + 0.5) * w
        if not free(u): continue
        for j in range(high):
            v = 0.1 + (j + 0.5) * e; k = w * 0.46; edge = j in (0, high - 1)
            if edge: m.face([at(u - k, v - k, 0.017), at(u + k, v - k, 0.017), at(u, v + k * 0.9, 0.017)], BLUE, nn)
            elif (i + j) % 2: m.face([at(u, v - k, 0.017), at(u + k, v, 0.017), at(u, v + k, 0.017), at(u - k, v, 0.017)], BLUE if j % 2 else DEEP, nn)
            else: k *= 0.45; m.face([at(u - k, v - k, 0.017), at(u + k, v - k, 0.017), at(u + k, v + k, 0.017), at(u - k, v + k, 0.017)], GOLD, nn)


def carpet_of_tiles(b, x0, y0, x1, y1, z, e=0.62):
    """The pattern in the floor: a border of blue, crosses and stars on terracotta."""
    nx, ny = round((x1 - x0) / e), round((y1 - y0) / e); w, d = (x1 - x0) / nx, (y1 - y0) / ny; up = (0, 0, 1)
    for i in range(nx):
        for j in range(ny):
            x, y = x0 + (i + 0.5) * w, y0 + (j + 0.5) * d; m = b.on(x, y, z); rim = i in (0, nx - 1) or j in (0, ny - 1); p = lambda u, v, o=0.004: (x + u * w, y + v * d, z + o)
            if rim: m.face([p(-0.48, -0.48), p(0.48, -0.48), p(0.48, 0.48), p(-0.48, 0.48)], DEEP, up); m.face([p(0, -0.4, 0.007), p(0.4, 0, 0.007), p(0, 0.4, 0.007), p(-0.4, 0, 0.007)], GOLD, up)
            elif (i + j) % 2: m.face([p(0, -0.5), p(0.5, 0), p(0, 0.5), p(-0.5, 0)], CREAM, up); m.face([p(-0.2, -0.2, 0.007), p(0.2, -0.2, 0.007), p(0.2, 0.2, 0.007), p(-0.2, 0.2, 0.007)], BLUE, up)
            else: m.face([p(-0.16, -0.16), p(0.16, -0.16), p(0.16, 0.16), p(-0.16, 0.16)], BLUE, up)


def ring(b, x, y, z, top, r=0.85, n=10, candela=2300):
    """An iron ring on chains, candles standing on it."""
    m = under(b, x, y, 6.6); q = [(x + r * math.cos(i * PI / 2 + 0.3), y + r * math.sin(i * PI / 2 + 0.3)) for i in range(4)]; pl.hoop(m, (x, y, z), (0, 0, 1), r, 0.022, IRON, 24); pl.hoop(m, (x, y, z + 0.1), (0, 0, 1), r, 0.014, IRON, 24); pl.hoop(m, (x, y, z + 0.45), (0, 0, 1), r * 0.42, 0.014, IRON, 14)
    m.beam((*q[0], z + 0.02), (*q[2], z + 0.02), 0.03, 0.03, IRON)
    m.beam((*q[1], z + 0.02), (*q[3], z + 0.02), 0.03, 0.03, IRON)
    for px, py in q: m.tube((px, py, z + 0.1), (x, y, z + 1.05), 0.011, IRON, 5, caps=False)
    m.tube((x, y, z + 1.05), (x, y, top), 0.018, IRON, 6, caps=False); m.lathe([(0.1, 0), (0.06, 0.05), (0, 0.05)], (x, y, top - 0.05), IRON, 12)
    for i in range(n): a = 2 * PI * i / n + 0.15; px, py = x + r * math.cos(a), y + r * math.sin(a); m.lathe([(0.0, 0.1), (0.05, 0.12), (0.05, 0.135), (0.022, 0.135), (0.022, 0.29), (0, 0.29)], (px, py, z), "paint#e9dfc6@0.1", 8); m.lathe([(0.004, 0.29), (0.02, 0.325), (0, 0.4)], (px, py, z), FLAME, 7)
    b.kit.light((x, y, z + 0.1), "#ffc27a", candela, 12, "main")


def niche(b, x, y, z, face, thing=0, w=0.95, high=1.95):
    """A shallow arched recess with a sill, and something in it: a jar, candles, a bell."""
    m = b.on(x + face[0] * 0.4, y + face[1] * 0.4, z); r = (-face[1], face[0]); at = lambda u, v, o: (x + r[0] * u + face[0] * o, y + r[1] * u + face[1] * o, z + v); n = (*face, 0); q = w / 2; sp = high - q; arc = lambda e: [(-(q + e) * math.cos(PI * i / 12), sp + (q + e) * math.sin(PI * i / 12)) for i in range(13)]; inner, outer = [(-q, 0.62), *arc(0), (q, 0.62)], [(-q - 0.14, 0.62), *arc(0.14), (q + 0.14, 0.62)]
    m.face([at(u, v, 0.012) for u, v in inner], "plaster#35597a@0.25", n)
    for p0, p1, i1, i0 in zip(outer, outer[1:], inner[1:], inner): m.quad(at(*p0, 0.17), at(*p1, 0.17), at(*i1, 0.17), at(*i0, 0.17), "stucco#d8cfb9@0.3", n); m.quad(at(*p0, 0), at(*p1, 0), at(*p1, 0.17), at(*p0, 0.17), "stucco#d8cfb9@0.3", (r[0] * (p0[0] + p1[0]), r[1] * (p0[0] + p1[0]), (p0[1] + p1[1]) / 2 - sp + 0.01)); m.quad(at(*i0, 0), at(*i1, 0), at(*i1, 0.17), at(*i0, 0.17), "plaster#35597a@0.25", (-r[0] * (i0[0] + i1[0]), -r[1] * (i0[0] + i1[0]), sp - (i0[1] + i1[1]) / 2 - 0.01))
    m.beam(at(-q - 0.2, 0.58, 0.13), at(q + 0.2, 0.58, 0.13), 0.26, 0.1, MAROON); g = at(0, 0.63, 0.12)
    if thing == 0: m.lathe([(0.06, 0), (0.13, 0.12), (0.12, 0.3), (0.05, 0.42), (0.07, 0.5), (0.05, 0.5), (0, 0.45)], g, "clayTile#2f5a8a@0.2", 14); [m.beam((*g[:2], g[2] + 0.48), (g[0] + 0.12 * math.cos(i * 2.1) * abs(r[0]), g[1] + 0.12 * math.cos(i * 2.1) * abs(r[1]), g[2] + 0.85 + 0.05 * (i % 3)), 0.008, 0.008, "lumber#8d7a4a@0.4") for i in range(6)]
    elif thing == 1:
        for i in range(5): u = -0.3 + 0.15 * i; t = 0.12 + 0.09 * ((i * 3) % 4) / 2; p = at(u, 0.63, 0.1 + 0.02 * (i % 2)); m.lathe([(0.035, 0), (0.032, t), (0, t)], p, "paint#efe6cf@0.1", 9); m.lathe([(0.004, t), (0.014, t + 0.025), (0, t + 0.07)], p, FLAME, 6)
    else: m.beam(at(-0.2, 1.42, 0.1), at(0.2, 1.42, 0.1), 0.05, 0.05, MAROON); m.lathe([(0.17, 0), (0.12, 0.1), (0.1, 0.26), (0.03, 0.32), (0, 0.32)], at(0, 1.06, 0.1), BRASS, 14); m.lathe([(0, -0.03), (0.03, 0.0), (0, 0.03)], at(0, 1.05, 0.1), IRON, 7)


def beams(b, x0, x1, ys, top, storey):
    """Maroon beams across the hall on stepped corbels, boards between them."""
    for i, y in enumerate(ys):
        m = under(b, (x0 + x1) / 2, y, top); m.box((x0, y - 0.13, top - 0.34), (x1, y + 0.13, top), MAROON, "z+ x- x+")
        for x, o in ((x0, 1), (x1, -1)): [m.box((x, y - 0.11, top - 0.34 - 0.13 * (k + 1)), (x + o * (0.62 - 0.2 * k), y + 0.11, top - 0.34 - 0.13 * k), MAROON, "z+ x-" if o > 0 else "z+ x+") for k in range(3)]


def cedar(m, w, d, h):
    """The hall's Christmas tree: a Hill Country cedar in a tub, small lamps still on it."""
    q = -h / 2; r = rnd(12); m.lathe([(0.24, 0), (0.29, 0.36), (0.26, 0.36), (0, 0.33)], (0, 0, q), "corrugated#8f9592@0.4", 12); m.tube((0, 0, q + 0.3), (0, 0, h / 2 + 1.4), 0.05, "planks#5a4030@0.4", 7, 0.012)
    for k in range(9):
        z, rr = q + 0.62 + k * 0.32, 0.92 * (1 - k / 9.6)
        for i in range(max(5, 11 - k)):
            a = 2 * PI * (i + 0.5 * (k % 2)) / max(5, 11 - k) + 0.3 * next(r); l = rr * (0.85 + 0.3 * next(r)); c, s = math.cos(a), math.sin(a); wide = 0.13 + 0.1 * rr; tip, mid = (l * c, l * s, z - 0.12), (l * 0.55 * c, l * 0.55 * s, z + 0.06); tone = ("paint#3e5a35@0.3", "paint#4a683c@0.3", "paint#33502f@0.3")[(i + k) % 3]
            for o in (1, -1): m.face([(0, 0, z + 0.16), (mid[0] - s * wide, mid[1] + c * wide, mid[2]), tip, (mid[0] + s * wide, mid[1] - c * wide, mid[2])], tone, (c * 0.3 * o, s * 0.3 * o, o))
            i % 2 or m.box((tip[0] * 0.92 - 0.012, tip[1] * 0.92 - 0.012, z - 0.13), (tip[0] * 0.92 + 0.012, tip[1] * 0.92 + 0.012, z - 0.1), "paint#ffe0a8@0!1.3")
            i % 3 == 1 and m.lathe([(0, -0.035), (0.03, 0), (0, 0.035)], (tip[0] * 0.8, tip[1] * 0.8, z - 0.16), ("paint#a3261f@0.05", BRASS, "paint#2f5a8a@0.05")[(i + k) % 3], 7)
    m.face([(0.1 * math.sin(j * PI / 5) * (1 if j % 2 == 0 else 0.45), -0.02, h / 2 + 1.42 + 0.1 * math.cos(j * PI / 5) * (1 if j % 2 == 0 else 0.45)) for j in range(10)], BRASS, (0, -1, 0))


def chair(tone="canvas#7a2a30@0.4"):
    """A Spanish armchair: square oak posts, leather nailed over it."""
    def fill(m, w, d, h):
        q = -h / 2; [m.box((x - 0.035, y - 0.035, q), (x + 0.035, y + 0.035, q + (1.02 if y > 0 else 0.64)), MAROON, "z-") for x in (-w / 2 + 0.035, w / 2 - 0.035) for y in (-d / 2 + 0.035, d / 2 - 0.035)]; m.box((-w / 2 + 0.05, -d / 2 + 0.02, q + 0.36), (w / 2 - 0.05, d / 2 - 0.04, q + 0.46), tone); m.box((-w / 2 + 0.07, d / 2 - 0.075, q + 0.5), (w / 2 - 0.07, d / 2 - 0.02, q + 0.98), tone); [m.box((x - 0.045, -d / 2, q + 0.62), (x + 0.045, d / 2 - 0.02, q + 0.66), MAROON) or m.box((x - 0.02, -d / 2 + 0.06, q + 0.16), (x + 0.02, d / 2 - 0.06, q + 0.2), MAROON) for x in (-w / 2 + 0.035, w / 2 - 0.035)]
        for i in range(6): x = -w / 2 + 0.12 + i * (w - 0.24) / 5; m.box((x - 0.012, d / 2 - 0.083, q + 0.92), (x + 0.012, d / 2 - 0.073, q + 0.944), BRASS, "y+")
    return fill


def refectory(m, w, d, h):
    """A long oak table on turned legs with an iron stretcher; candles in jars and a jigsaw nobody finished."""
    q, t = -h / 2, h / 2; m.box((-w / 2, -d / 2, t - 0.06), (w / 2, d / 2, t), "planks#5f3a28@0.25"); [m.lathe([(0.05, 0), (0.05, 0.1), (0.035, 0.16), (0.06, 0.34), (0.03, 0.5), (0.05, 0.6), (0.05, h - 0.06)], (x, y, q), MAROON, 9) for x in (-w / 2 + 0.2, w / 2 - 0.2) for y in (-d / 2 + 0.14, d / 2 - 0.14)]; m.tube((-w / 2 + 0.2, 0, q + 0.3), (w / 2 - 0.2, 0, q + 0.3), 0.014, IRON, 6)
    for x in (-w / 2 + 0.2, w / 2 - 0.2): m.beam((x, -d / 2 + 0.14, q + 0.3), (x, d / 2 - 0.14, q + 0.3), 0.05, 0.05, MAROON)
    for x in (-w * 0.3, 0.05, w * 0.32): m.lathe([(0.05, 0), (0.055, 0.12), (0.05, 0.12), (0.045, 0.02), (0, 0.02)], (x, 0.12, t), "paint#9fb7b0@0.05", 10); m.lathe([(0.03, 0.02), (0.03, 0.07), (0.004, 0.07), (0.013, 0.095), (0, 0.13)], (x, 0.12, t), FLAME, 7)
    r = rnd(3); [m.box((-0.7 + i * 0.055, -0.3 + j * 0.055, t), (-0.7 + i * 0.055 + 0.052, -0.3 + j * 0.055 + 0.052, t + 0.004), ("paint#5f93a8@0.1", "paint#8fae6b@0.1", "paint#d9c48a@0.1", "paint#5a7a50@0.1")[min(3, int(j * 0.8 + next(r)))], "z-") for i in range(10) for j in range(6) if next(r) < 0.75 - 0.05 * i]; [m.box((0.0 + 0.5 * next(r), -0.34 + 0.4 * next(r), t), (0.0 + 0.55 * next(r) + 0.05, -0.32 + 0.4 * next(r), t + 0.004), "paint#8fae6b@0.1", "z-") for _ in range(4)]


def bags(m, points):
    """Paper bags with a candle in each, along the arcade and the steps."""
    for x, y, z in points: m.box((x - 0.08, y - 0.055, z), (x + 0.08, y + 0.055, z + 0.24), "paint#e0b877@0.1!0.45", "z- z+"); m.box((x - 0.07, y - 0.045, z + 0.1), (x + 0.07, y + 0.045, z + 0.105), "paint#ffd692@0!0.9", "z-")
