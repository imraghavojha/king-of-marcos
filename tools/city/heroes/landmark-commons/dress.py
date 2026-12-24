"""Commons inside: the hall, the counters, the kitchen with its dish belt, the rooms over the arch, the cellar. Then the army's mess.

Floors read apart: red tile and dark timber on the main floor, carpet and brass upstairs, painted concrete and pipes below.
"""
import math

import pieces as P
from pieces import *  # noqa: F401,F403
from kit import NAMES, clip  # noqa: F401
from inside import Looks

HP = math.pi / 2
TILES, MENU, BRASS, LEATHER = "tileFloor#dcdcd2@0.18", "paint#22262a@0.1", "steel#b08a3c@0.2", "canvas#6b2226@0.25"


def build(g):
    kit, b, crew, h = (g[k] for k in ("kit", "b", "CREW", "h")); rooms(g); hall(g); servery(g); kitchen(g); dish(g); bakery(g); long_room(g); fronts(g); upstairs(g); cellar(g); army(g)


def split(g, name, a, c, z0, z1, st, doors=(), look=None, t=0.16, **m): return g["b"].partition("in." + name, a, c, z0, z1, st, doors, t, looks=look or g["PLAIN"], **m)


def tiles(g, a, c, z, high=2.0, gaps=(), look=TILES, off=0.012):
    """White tiles on a wall, on the left of the line a-c, seen from that side."""
    l = math.dist(a, c); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); n = (-d[1], d[0]); marks = [0.0] + [v for q in sorted(gaps) for v in q] + [l]
    for s0, s1 in zip(marks[::2], marks[1::2]):
        k = max(1, round((s1 - s0) / 5))
        for i in range(k):
            u, v = s0 + (s1 - s0) * i / k, s0 + (s1 - s0) * (i + 1) / k
            if v - u < 0.03: continue
            p = lambda s, zz, o=off: (a[0] + d[0] * s + n[0] * o, a[1] + d[1] * s + n[1] * o, zz); mid = p((u + v) / 2, z, 0.3); m = g["b"].on(mid[0], mid[1], z)
            m.quad(p(u, z + 0.1), p(v, z + 0.1), p(v, z + high), p(u, z + high), look, (*n, 0)); m.quad(p(u, z), p(v, z), p(v, z + 0.1, off * 1.4), p(u, z + 0.1, off * 1.4), "tileFloor#6f4a3c@0.3", (*n, 0)); m.quad(p(u, z + high), p(v, z + high), p(v, z + high + 0.05, off * 1.4), p(u, z + high + 0.05, off * 1.4), "paint#5a6f66@0.1", (*n, 0))


def rooms(g):
    """Partitions, and rails round every hole and edge."""
    b, F, U, M, C = (g[k] for k in "bFUMC"); PL, RAWL = g["PLAIN"], g["RAWL"]; D = g["D"]; X1, X2, X3, YS = g["X1"], g["X2"], g["X3"], g["YS"]; IR, WD = g["IR"], g["WD"]; hi = 6.65
    split(g, "sv", (X1 + 0.15, -0.95), (X2 - 0.15, -0.95), F, hi, 2, [D(1.1, 1.2), D(8.9, 1.2)]); split(g, "ki", (0.35, -3.1), (X2 - 0.15, -3.1), F, hi, 2, [D(1.5, 1.3, leaf=None), dict(at=4.2, wide=1.9, high=2.0, leaf=None)])
    split(g, "di", (X2 + 0.15, -0.95), (X3 - 0.15, -0.95), F, 6.45, 2, [D(6.9, 1.2)]); split(g, "of", (10.15, -3.1), (X3 - 0.15, -3.1), F, 6.45, 2, [D(1.4, 1.2)]); split(g, "ow", (10.15, -9.65), (10.15, -3.1), F, 6.45, 2); split(g, "ba", (X2 + 0.15, -9.65), (X3 - 0.15, -9.65), F, 6.45, 2, [D(7.0, 1.2)])
    # The passage has a pass counter across the wide opening to the kitchen, so the door beside it is the way.
    rail = lambda n, a, c, z, st, r=IR, **m: b.rail(f"rail.{n}", a, c, z, st, 1.0, r, **m)
    WA, WB, WU = g["WA"], g["WB"], g["WU"]; YR, YG, GX0, GX1 = g["YR"], g["YG"], g["GX0"], g["GX1"]
    for t, w in (("a", WA), ("b", WB)):
        rail(f"{t}1", (w[2] + 0.06, w[3] - 0.05), (w[2] + 0.06, w[1]), F, 2); rail(f"{t}2", (w[0] - 0.05, w[1] - 0.06), (w[2] + 0.06, w[1] - 0.06), F, 2)
        if t == "b": rail("b4", (w[0] - 0.05, w[1]), (w[0] - 0.05, w[3] - 0.05), F, 2)
    a1, a2 = g["POSTS"][2], g["POSTS"][3]
    for i, (x0, x1) in enumerate(((GX0 + 0.2, a1 - 0.2), (a1 + 0.2, a2 - 0.2), (a2 + 0.2, GX1 - 0.2))): rail(f"g{i}", (x0, YG - 0.08), (x1, YG - 0.08), U, 3, WD)
    rail("ge", (GX1 - 0.06, YG), (GX1 - 0.06, YR - 0.1), U, 3, WD); rail("gw", (GX0 + 0.05, 18.2), (GX0 + 0.05, YR), U, 3, WD)
    BR0, BR1 = g["BR0"], g["BR1"]; rail("m1", (X1 + 0.1, BR0 + 0.05), (X2 - 0.1, BR0 + 0.05), M, 1); rail("m2", (0.1, BR1 - 0.02), (X2 - 0.1, BR1 - 0.02), M, 1)
    for i, (y0, y1) in enumerate(((YS + 0.45, -17.5), (-17.5, BR0 - 0.1), (BR1 + 0.1, -6.0), (-6.0, -0.4))): rail(f"m3{i}", (X2 + 0.06, y0), (X2 + 0.06, y1), M, 1)
    split(g, "mw", (X1 - 0.1, YS + 0.4), (X1 - 0.1, -0.3), M, 3.0, 1, [dict(at=14.03, wide=1.6, high=2.3, leaf=None), dict(at=4.2, wide=2.6, high=2.3, leaf=None), dict(at=20.6, wide=2.6, high=2.3, leaf=None)]); rail("mwa", (X1 - 0.1, YS + 3.3), (X1 - 0.1, YS + 5.9), M, 1); rail("mwb", (X1 - 0.1, YS + 19.7), (X1 - 0.1, YS + 22.3), M, 1)
    split(g, "m1", (g["XW"] + 0.4, -9.3), (X1 - 0.2, -9.3), M, 3.0, 1, [D(2.0, 1.2), D(8.0, 1.2)]); split(g, "m2", (g["XW"] + 0.4, -15.6), (X1 - 0.2, -15.6), M, 3.0, 1, [D(1.6, 1.2), D(8.0, 1.2)])
    split(g, "ra", (9.98 + 0.12, -9.4), (9.98 + 0.12, -3.1), M, 3.0, 1)
    # Cellar.
    split(g, "c1", (X1 - 0.1, YS + 0.4), (X1 - 0.1, -0.3), C, M - 0.3, 0, [dict(at=4.6, wide=2.4, high=2.4, leaf=None), D(13.0, 1.4), D(20.6, 1.4)], look=RAWL); split(g, "c2", (g["XW"] + 0.4, -8.9), (X1 - 0.2, -8.9), C, M - 0.3, 0, [D(3.0, 1.4)], look=RAWL)
    cold = Looks("paint#dfe3e2@0.12", None, None, "steel#a9adb0@0.1", "steel#c3c7c8@0.1", "steel#8e9294@0.2"); g["COLD"] = cold
    split(g, "k1", (X2 + 0.1, YS + 0.4), (X2 + 0.1, -10.2), C, M - 0.3, 0, [D(3.6, 1.3, 2.2, panels="none"), D(8.4, 1.3, 2.2, panels="none"), D(13.0, 1.3, 2.2, panels="none")], look=cold, t=0.2, build="metalSheet")
    split(g, "k2", (X2 + 0.2, -10.2), (X3 - 0.45, -10.2), C, M - 0.3, 0, [D(7.4, 1.3, 2.2, panels="none")], look=cold, t=0.2, build="metalSheet"); [split(g, f"k{i}", (X2 + 0.2, y), (X3 - 0.45, y), C, M - 0.3, 0, [D(7.4, 1.2, 2.2, panels="none")], look=cold, t=0.2, build="metalSheet") for i, y in ((3, -14.9), (4, -19.7))]


def chandelier(g, p, x, y, z, top, r=0.95, circuit="hall", candela=1500):
    m = Held(p, True); n = 8; pt = lambda i, q, zz: (x + q * math.cos(2 * math.pi * i / n), y + q * math.sin(2 * math.pi * i / n), zz)
    for i in range(n): m.beam(pt(i, r, z), pt(i + 1, r, z), 0.03, 0.09, IRON, caps=False); m.tube(pt(i, r, z + 0.04), pt(i, r, z + 0.16), 0.024, "paint#e6d9b4@0.05", 5); m.lathe([(0.0, 0.16), (0.022, 0.2), (0.0, 0.29)], pt(i, r, z), "paint#ffe2a8@0!0.95", 5)
    for i in (0, 2, 4, 6): m.beam(pt(i, r, z), (x, y, z + 0.8), 0.016, 0.016, IRON, up=(0, 0, 1), caps=False); m.beam(pt(i, r, z), pt(i + 4, r, z), 0.025, 0.05, IRON, caps=False) if i < 4 else None
    m.beam((x, y, z + 0.78), (x, y, top), 0.022, 0.022, IRON, up=(1, 0, 0), caps=False); g["CREW"].lamp(x, y, z - 0.35, "#ffd49a", candela, 13, circuit)


def panel(g, name): return next(p for p in g["kit"].panels if p.name == name)


def hall(g):
    b, F, crew, kit, r = g["b"], g["F"], g["CREW"], g["kit"], g["CREW"].rnd; Y5, YH, YG, YP, XE, XW = g["Y5"], g["YH"], g["YG"], g["YP"], g["XE"], g["XW"]
    # Refectory tables end to end under the ridge, small ones in the aisles.
    g["LONG"] = xs = [-9.6 + 2.62 * i for i in range(9)]
    for i, x in enumerate(xs):
        m = P.table(crew, x, YH, F, 2.5, 1.05, 2, top="planks#7c5535@0.25", leg="planks#5a3d28@0.25", style="trestle")
        g.setdefault("LAID", []).append(f"table.{crew.count['table']}")
        for u in (-0.8, 0.0, 0.8): [P.chair(b.on(x + u, YH + s * 0.85, F), x + u + r.uniform(-0.05, 0.05), YH + s * (0.82 + r.uniform(0, 0.12)), F, (0 if s < 0 else math.pi) + r.uniform(-0.12, 0.12)) for s in (-1, 1)]
    for i, x in enumerate((-11.6, -8.6, -5.6, -0.1, 3.15, 6.5, 11.6)):
        y = 7.35; m = P.table(crew, x, y, F, 1.5, 0.95, 2); P.table_things(m, r, 0.75, 0.47, 0.75, 4, 0.72)
        for u, s in ((-0.35, -1), (0.35, -1), (-0.35, 1), (0.35, 1)): P.chair(b.on(x + u, y + s * 0.75, F), x + u, y + s * (0.74 + r.uniform(0, 0.14)), F, (0 if s < 0 else math.pi) + r.uniform(-0.2, 0.2))
    for x in (12.4, 15.6):
        y = 18.9; m = P.table(crew, x, y, F, 1.5, 0.95, 2); P.table_things(m, r, 0.75, 0.47, 0.75, 4, 0.6)
        for u, s in ((-0.35, -1), (0.35, -1), (-0.35, 1), (0.35, 1)): P.chair(b.on(x + u, y + s * 0.75, F), x + u, y + s * (0.74 + r.uniform(0, 0.14)), F, (0 if s < 0 else math.pi) + r.uniform(-0.2, 0.2))
    for i, (tie, z) in enumerate((("tie.0", 7.6), ("truss.1", 7.6), ("truss.2", 7.6), ("truss.3", 7.6), ("truss.4", 7.6), ("tie.5", 7.6))): chandelier(g, panel(g, tie), g["POSTS"][i], YH, z, 10.0)
    # The fireplace in the east wall.
    m = crew.thing("hearth", XE - 0.75, 13.5, F, 2.7, 0.62, 1.95, 2, HP, build="limestone"); ST, TR = g["STONE"], g["TRIM"]
    a = Arch(0, 0.72, 0.55, "seg", rise=0.45, n=8); m.pierced(-1.35, 1.35, 0, 1.6, 0.31, ST, a, 0.0); m.reveal(a, 0.0, -0.25, 0.31, "charred#2a2624@0.6"); m.upright([(-0.72, 0), (0.72, 0), (0.72, 1.05), (-0.72, 1.05)], -0.24, SOOT); [m.quad((s * 1.35, -0.31, 0), (s * 1.35, 0.31, 0), (s * 1.35, 0.31, 1.6), (s * 1.35, -0.31, 1.6), ST, (s, 0, 0)) for s in (-1, 1)]; m.band(Arch(0, 0.95, 0.55, "seg", rise=0.6, n=8).at(), a.at(), 0.31, 0.37, TR, joints=7)
    m.box((-1.5, -0.31, 1.6), (1.5, 0.45, 1.75), "planks#4a3322@0.2"); m.box((-1.35, 0.31, 0), (1.35, 0.95, 0.09), ST, "z-"); [m.tube((-0.4, v, 0.16 + k * 0.13), (0.4, v, 0.18 + k * 0.13), 0.07, "charred#3a2c22@0.5", 7) for v, k in ((0.0, 0), (0.18, 0), (0.08, 1))]; [m.lathe([(0.05, 1.75), (0.07, 1.8), (0.025, 1.86), (0.03, 2.1), (0.06, 2.12)], (u, 0.1, 0), BRASS, 8) for u in (-1.15, 1.15)]
    m = b.on(XE - 0.8, 13.5, F)
    P.framed(crew, XE - 0.46, 13.5, F + 2.15, (-1, 0), 1.7, 1.15, 3, BRASS); m, at, rt = b.hung(XE - 0.46, 13.5, F + 3.35, (-1, 0), 2.2, 0.42, WOOD, "paint#2b1c14@0.1"); m.text(NAMES["TEXAS STATE"], at(0, 0.12, 0.034), 0.2, BRASS, 0.004, right=rt, fit=2.0, font="serif")
    # Pictures between the arches, menus, bins, a sideboard, the piano nobody tunes.
    for i, x in enumerate((-10.2, -7.3, -4.4, 0.0, 3.3, 14.6)): P.framed(crew, x, Y5 + 0.15, F + (3.0 if x < 7 else 1.55), (0, 1), 1.0, 0.72, i + 11)
    for i, y in enumerate((7.9, 11.3)): P.framed(crew, XW + 0.45, y + 0.52, F + 1.45, (1, 0), 0.5, 0.66, i + 31)
    m, at, rt = b.hung(9.2, Y5 + 0.15, F + 2.35, (0, 1), 2.4, 0.4, WOOD, MENU); m.text("TRAY RETURN", at(0, 0.12, 0.034), 0.17, PAPER, 0.004, right=rt, fit=2.2)
    [P.bin_(crew, x, 5.55, F, 2, 1) for x in (11.35, 12.15)]
    m = crew.thing("sideboard", XW + 0.75, 14.2, F, 2.0, 0.55, 0.95, 2, -HP); m.box((-1.0, -0.27, 0.08), (1.0, 0.25, 0.91), WOOD, "z-"); m.box((-1.04, -0.28, 0.91), (1.04, 0.29, 0.95), WOOD2); [m.upright([(u + 0.04, 0.16), (u + 0.62, 0.16), (u + 0.62, 0.8), (u + 0.04, 0.8)], 0.255, "planks#7c5a3b@0.2") for u in (-1.0, -0.33, 0.34)]; [m.lathe([(0.05, 0.95), (0.1, 1.1), (0.07, 1.25), (0.09, 1.3)], (u, 0, 0), INOX, 9) for u in (-0.7, -0.45)]; [m.lathe([(0.1, 0.95 + i * 0.03), (0.13, 0.98 + i * 0.03), (0.0, 0.975 + i * 0.03)], (0.3, 0, 0), WHITE, 9) for i in range(5)]
    m = crew.thing("piano", 16.9, 7.0, F, 1.5, 0.65, 1.25, 2, HP * 0 + math.pi, build="woodDoor"); m.box((-0.75, -0.32, 0), (0.75, 0.05, 1.25), "planks#2b1c14@0.1", "z-"); m.box((-0.75, 0.05, 0.6), (0.75, 0.32, 0.75), "planks#2b1c14@0.1"); m.box((-0.66, 0.08, 0.75), (0.66, 0.29, 0.765), "paint#ece7d8@0.05", "z-"); [m.box((-0.62 + i * 0.095, 0.08, 0.765), (-0.575 + i * 0.095, 0.2, 0.785), DARK, "z-") for i in range(14) if i % 7 not in (2, 6)]; [m.box((u - 0.04, 0.2, 0), (u + 0.04, 0.3, 0.6), "planks#2b1c14@0.1", "z-") for u in (-0.68, 0.68)]; m.box((-0.3, 0.02, 0.9), (0.3, 0.07, 1.18), PAPER); P.stool(b.on(16.9, 7.8 - 1.55, F), 16.9, 7.0 - 0.75, F, 0.5, 0.2, LEATHER)
    b.clock(1.0, g["YR"] - 0.15, F, (0, -1), high=2.6, r=0.26)
    for x, y, f in ((-13.05, 6.4, (1, 0)), (18.1, 16.1, (-1, 0))): P.extinguisher(crew, x, y, F, f)
    P.exit_sign(crew, XW + 0.46, 17.55, F + 2.55, (1, 0)); P.exit_sign(crew, XE - 0.46, 17.35, F + 2.55, (-1, 0)); P.exit_sign(crew, 3.9, g["YR"] - 0.16, F + 3.25, (0, -1))
    crew.lamp(-11, 18.6, F + 2.9, "#ffd9a0", 500, 8, "hall"); crew.lamp(15.6, 18.6, F + 2.9, "#ffd9a0", 500, 8, "hall")


def counter(g, x0, y0, x1, y1, z, front, st=2, body="planks#7a2c26@0.2", top="granite#4a4641@0.1", wells=0, guard=True, food=True, set_=None, h=0.92):
    """A serving counter. `front` is the way the guests stand: 'y+', 'y-', 'x+', 'x-'."""
    crew = g["CREW"]; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; long, deep = (x1 - x0, y1 - y0) if front[0] == "y" else (y1 - y0, x1 - x0); turn = {"y+": 0, "y-": math.pi, "x+": -HP, "x-": HP}[front]; r = crew.rnd
    m = crew.thing("counter", cx, cy, z, long, deep, h, st, turn, build="limestone", set_=set_); a, b = long / 2, deep / 2; m.box((-a, -b, 0.1), (a, b - 0.04, h - 0.05), body, "z- z+"); m.box((-a + 0.04, -b + 0.04, 0), (a - 0.04, b - 0.1, 0.1), DARK, "z- z+"); m.box((-a - 0.02, -b, h - 0.05), (a + 0.02, b + 0.02, h), top); n = max(1, round(long / 0.9))
    for i in range(n): u0, u1 = -a + long * i / n + 0.05, -a + long * (i + 1) / n - 0.05; m.upright([(u0, 0.18), (u1, 0.18), (u1, h - 0.14), (u0, h - 0.14)], b - 0.036, "planks#8f3a31@0.15" if "7a2c26" in body else body.replace("@0.2", "@0.05"))
    m.box((-a, b, h - 0.12), (a, b + 0.26, h - 0.1), INOX); [m.box((u - 0.015, b, h - 0.2), (u + 0.015, b + 0.24, h - 0.12), INOX2, "y- z+") for u in (-a + 0.3, 0, a - 0.3)]
    for i in range(wells):
        c = -a + long * (i + 0.5) / wells; w = min(0.27, long / wells / 2 - 0.05); m.box((c - w, -0.24, h), (c + w, 0.2, h + 0.012), INOX, "z-"); tone = r.choice(("paint#9a6a2c@0.2", "paint#5d6b34@0.2", "paint#8c3b24@0.2", "paint#c9b88a@0.2", "paint#3b3f40@0.2")) if food else "paint#6e7375@0.2"; m.face([(c - w + 0.03, -0.21, h + 0.014), (c + w - 0.03, -0.21, h + 0.014), (c + w - 0.03, 0.17, h + 0.014), (c - w + 0.03, 0.17, h + 0.014)], tone, (0, 0, 1))
        if i % 2 == 0: m.beam((c + 0.05, 0.0, h + 0.03), (c + 0.15, -0.3, h + 0.2), 0.02, 0.012, INOX)
    if guard:
        for u in ([-a + 0.06, a - 0.06] if long < 2.6 else [-a + 0.06, 0, a - 0.06]): m.box((u - 0.015, b - 0.12, h), (u + 0.015, b - 0.09, h + 0.42), INOX, "z-")
        for o in (1, -1): m.face([(-a, b - 0.02, h + 0.2), (a, b - 0.02, h + 0.2), (a, -b + 0.35, h + 0.46), (-a, -b + 0.35, h + 0.46)], "glass#c4d2d2", (0, 0.6 * o, 0.8 * o))
        m.box((-a, -b + 0.33, h + 0.44), (a, -b + 0.4, h + 0.48), INOX)
    return m


def menu(g, x, y, z, face, title, lines, w=1.5, h=0.95, field=MENU, ink="paint#f0ead8@0.05"):
    m, at, r = g["b"].hung(x, y, z, face, w, h, INOX2, field, 0.05); m.text(title, at(0, h - 0.24, 0.053), 0.14, "paint#e0a83a@0!0.25", 0.002, right=r, fit=w - 0.14)
    for i, t in enumerate(lines): m.text(t, at(0, h - 0.42 - i * 0.13, 0.053), 0.07, ink, 0.002, right=r, fit=w - 0.14)


def servery(g):
    b, F, crew = g["b"], g["F"], g["CREW"]; r = crew.rnd; H = 6.65
    counter(g, -1.55, 0.25, 4.55, 1.05, F, "y+", wells=8); counter(g, -0.3, 2.75, 3.5, 3.65, F, "y+", body="planks#5b6b52@0.2", wells=6)  # hot line, salad island
    for x, t, l in ((-0.7, "GRILL", ["BURGER   6", "CHICKEN BREAST   7", "FRIES   3"]), (1.5, "HOME PLATE", ["ROAST AND GRAVY   8", "TWO SIDES", "CORN BREAD"]), (3.7, "SOUP AND BREAD", ["TOMATO   4", "BEAN AND HAM   5", "HALF LOAF   2"])): menu(g, x, -0.87, F + 2.2, (0, 1), t, l)
    P.fridge(crew, -3.0, 1.0, F, 2, -HP, 2, True); P.fridge(crew, 6.05, 3.95, F, 2, HP, 2, True)
    m = crew.thing("drinks", 6.05, 0.5, F, 1.7, 0.7, 0.92, 2, HP, build="metalSheet"); m.box((-0.85, -0.35, 0.05), (0.85, 0.35, 0.92), INOX, "z-")
    for i, tone in enumerate(("paint#8a2420@0.1", "paint#2f6b46@0.1", "paint#b8792f@0.1", "paint#35506a@0.1")): u = -0.6 + i * 0.4; m.box((u - 0.13, -0.25, 0.92), (u + 0.13, 0.15, 1.55), DARK, "z-"); m.upright([(u - 0.1, 1.25), (u + 0.1, 1.25), (u + 0.1, 1.5), (u - 0.1, 1.5)], 0.152, tone.replace("@0.1", "@0!0.25")); m.box((u - 0.03, 0.15, 1.08), (u + 0.03, 0.22, 1.2), INOX, "y-")
    m = crew.thing("tills", -2.2, 3.6, F, 0.62, 1.2, 0.95, 2, 0.0); m.box((-0.31, -0.6, 0), (0.31, 0.6, 0.95), "planks#7a2c26@0.2", "z-"); m.box((-0.2, -0.1, 0.95), (0.2, 0.3, 1.05), DARK, "z-"); m.box((-0.17, 0.02, 1.05), (0.17, 0.08, 1.36), DARK); m.upright([(-0.15, 1.09), (0.15, 1.09), (0.15, 1.33), (-0.15, 1.33)], 0.018, "paint#7aa6b8@0!0.5", -1); P.stool(b.on(-2.2, 2.6, F), -2.2, 2.65, F, 0.6)
    m = crew.on(4.6, 4.2, F); [m.box((-0.24, -0.18, 0.8 + i * 0.03), (0.24, 0.18, 0.82 + i * 0.03), "paint#6b2226@0.2") for i in range(9)]; [m.box((u - 0.02, v - 0.02, 0), (u + 0.02, v + 0.02, 0.8), INOX2, "z- z+") for u in (-0.22, 0.22) for v in (-0.16, 0.16)]; m.box((-0.25, -0.19, 0.76), (0.25, 0.19, 0.8), INOX)
    for i in range(4): P.pendant(crew, -0.8 + i * 1.55, 0.65, F + 2.05, H, "servery", 0.2, 420, 5, light=i % 2 == 0)
    for x, y in ((-1.2, 3.2), (4.3, 3.2)): P.pendant(crew, x, y, F + 2.35, H, "servery", 0.42, 1100, 9)
    crew.lamp(1.5, -0.2, F + 2.6, "#fff0d8", 500, 6, "servery")
    # The passage behind: trolleys, notices.
    P.cart(crew, 15.05, -1.45, F, 2, HP, False); P.cart(crew, 15.05, -2.25, F, 2, HP); [P.tube_light(crew, x, -2.05, y, 1.5, 0, "kitchen", 800, 8) for x, y in ((-1.8, H), (3.4, H), (8.6, 6.33), (13.2, 6.33))]; b.cork(2.6, -1.05, F, (0, -1), 1.6, 1.0, 5); P.plate(crew, -3.2, -1.04, F + 1.6, (0, -1), ["SERVERY"], 0.4, 0.16); P.plate(crew, 12.75, -3.0, F + 1.6, (0, 1), ["KITCHEN", "OFFICE"], 0.44, 0.24)


def kitchen(g):
    b, F, crew, r = g["b"], g["F"], g["CREW"], g["CREW"].rnd; H = 6.65; L = P.prep(crew); PI = math.pi
    X1, X2 = g["X1"] + 0.15, g["X2"] - 0.15
    # Dark red tile on the floor and white tile on the walls.
    tiles(g, (X1, -9.7), (X1, -24.45), F, 2.1, [(1.0, 2.75), (9.0, 10.75)]); tiles(g, (X2, -24.45), (X2, -3.2), F, 2.1, [(4.95, 7.0)])
    # The pass: a counter across the wide opening, with heat lamps.
    m = P.steel_table(crew, 4.55, -3.1, F, 1.9, 0.75, 2, 0, 1.0); m.box((-0.95, -0.12, 1.5), (0.95, 0.2, 1.53), INOX); [m.box((u - 0.02, -0.02, 1.0), (u + 0.02, 0.02, 1.5), INOX, "z- z+") for u in (-0.93, 0.93)]; [m.lathe([(0.11, 1.3), (0.03, 1.42), (0.03, 1.5)], (u, 0.03, 0), "steel#b06a3a@0.2", 9) for u in (-0.5, 0, 0.5)]; [m.lathe([(0.08, 1.0), (0.13, 1.03), (0.0, 1.025)], (u, 0, 0), WHITE, 9) for u in (-0.6, -0.2, 0.5)]
    # Cooking island, back to back, under one hood.
    for x, t in ((2.45, HP), (3.4, -HP)):
        for (k, w), y in zip((("range", 1.8), ("griddle", 1.2), ("fryer", 1.2), ("range", 1.8)) if x < 3 else (("oven", 1.6), ("griddle", 1.8), ("range", 2.4)), (-6.0, -7.55, -8.8, -10.35) if x < 3 else (-5.9, -7.65, -9.85)): P.cooker(crew, x, y, F, 2, t, w, k)
    P.hood(crew, 2.92, -8.2, F + 2.05, 2.7, 6.6, H); P.hood(crew, 2.6, -17.2, F + 2.05, 2.3, 5.0, H)
    for y, k, w in ((-15.6, "kettle", 1.95), (-17.6, "kettle", 1.95), (-19.1, "oven", 1.0)): P.cooker(crew, 2.6, y, F, 2, HP, w, k)
    P.steel_table(crew, 0.65, -12.0, F, 2.4, 0.75, 2, 0, load=L); P.steel_table(crew, 0.3, -15.8, F, 2.6, 0.75, 2, HP, load=L); P.steel_table(crew, 0.3, -18.7, F, 2.6, 0.75, 2, HP, load=L); P.steel_table(crew, 5.0, -13.2, F, 2.6, 0.8, 2, HP, load=L); P.steel_table(crew, 6.05, -8.0, F, 3.0, 0.7, 2, HP, splash=True, load=L); P.steel_table(crew, 5.0, -21.6, F, 2.4, 0.8, 2, 0, load=L)
    P.sink(crew, 0.1, -24.0, F, 2, 0, 3); P.fridge(crew, 6.0, -22.9, F, 2, HP, 2); P.rack(crew, 3.4, -24.1, F, 2, 0, 1.8, load="pans"); P.rack(crew, -3.0, -14.2, F, 2, -HP, 2.2, load="pans"); P.rack(crew, -3.0, -22.6, F, 2, -HP, 2.0, load="stores"); P.rack(crew, -3.0, -17.0, F, 2, -HP, 1.8, load="plates"); P.cart(crew, 4.9, -18.6, F, 2, 0.1); P.cart(crew, 4.2, -18.7, F, 2, -0.05); [P.bin_(crew, x, y, F, 2) for x, y in ((-1.2, -12.1), (4.0, -23.2 + 0.9))]
    # Pots on a rail over the prep tables, knives on the wall, orders on a string.
    m = b.above(0.3, -17.2, F); [m.beam((x, -19.8, 5.75), (x, -14.6, 5.75), 0.03, 0.03, INOX2, caps=False) for x in (0.0, 0.6)]; [m.beam((x, y, 5.75), (x, y, H), 0.02, 0.02, INOX2, up=(1, 0, 0), caps=False) for x in (0.0, 0.6) for y in (-19.6, -14.8)]
    for i in range(12): x, y = (0.0, 0.6)[i % 2], -19.3 + i * 0.4; q = r.uniform(0.11, 0.19); m.beam((x, y, 5.73), (x, y, 5.3), 0.025, 0.012, INOX2, up=(1, 0, 0)); m.lathe([(q * 0.9, 5.3 - q * 0.8), (q, 5.3)], (x, y, 0), INOX, 9); m.lathe([(0.0, 5.3 - q * 0.8), (q * 0.9, 5.3 - q * 0.8 + 0.001)], (x, y, 0), INOX, 9); m.lathe([(q * 0.95, 5.3), (0.0, 5.3 - q * 0.6)], (x, y, 0), DARK, 9)
    m = b.on(6.0, -14, F); m.box((6.41, -14.6, F + 1.45), (6.45, -13.0, F + 1.5), DARK); [m.box((6.38, -14.5 + i * 0.17, F + 1.47 - 0.05), (6.41, -14.46 + i * 0.17, F + 1.47 + 0.14), DARK) or m.face([(6.39, -14.5 + i * 0.17, F + 1.42), (6.39, -14.455 + i * 0.17, F + 1.42), (6.39, -14.48 + i * 0.17, F + 1.14 + (i % 3) * 0.04)], INOX, (-1, 0, 0)) for i in range(9)]
    b.poster(6.45, -10.6, F, (-1, 0), ["WASH", "YOUR HANDS"], ["20 SECONDS", "NO RINGS", "NO WATCHES"], ink="paint#2f5f86@0.1"); b.clock(6.45, -5.0, F, (-1, 0)); P.extinguisher(crew, 6.45, -4.4, F, (-1, 0)); P.plate(crew, -3.35, -10.35, F + 1.55, (1, 0), ["LONG", "ROOM"], 0.34, 0.22)
    for x, y in ((-1.8, -11.2), (0.4, -14.0), (5.2, -5.5), (5.2, -12.0), (5.2, -16.6), (-1.9, -17.0), (-1.9, -22.0), (1.6, -22.4), (4.6, -23.4)): P.tube_light(crew, x, y, H, 1.5, 1, "kitchen", 1000, 9)
    m = b.on(1.5, -13, F); [m.box((x - 0.2, y - 1.0, F + 0.001), (x + 0.2, y + 1.0, F + 0.012), "paint#3f4244@0.4", "z-") for x, y in ((1.4, -8.2), (4.4, -8.4), (1.45, -17.2))]


def dish(g):
    """The belt runs from the hatch in the hall along the wall and into the washer; clean plates come out at the other end."""
    b, F, crew, r = g["b"], g["F"], g["CREW"], g["CREW"].rnd; belt = "paint#2a2d2f@0.3"; X2, X3 = g["X2"] + 0.15, g["X3"] - 0.15
    def run(x0, y0, x1, y1, load=True):
        ax = abs(x1 - x0) > abs(y1 - y0); w, d = abs(x1 - x0), abs(y1 - y0); m = crew.thing("dishbelt", (x0 + x1) / 2, (y0 + y1) / 2, F, w, d, 0.92, 2, 0, build="metalSheet"); a, c = w / 2, d / 2
        m.box((-a, -c, 0.72), (a, c, 0.88), INOX); m.face([(-a + (0 if ax else 0.08), -c + (0.08 if ax else 0), 0.9), (a - (0 if ax else 0.08), -c + (0.08 if ax else 0), 0.9), (a - (0 if ax else 0.08), c - (0.08 if ax else 0), 0.9), (-a + (0 if ax else 0.08), c - (0.08 if ax else 0), 0.9)], belt, (0, 0, 1)); l = max(w, d)
        for s in (-1, 1): m.box((-a, s * c - 0.04 * (s + 1) / 1 * 0.5 - (0.0 if s > 0 else 0.0), 0.88), (a, s * c + (0.04 if s < 0 else 0), 0.96), INOX2, "z-") if ax else m.box((s * a - (0.04 if s > 0 else 0), -c, 0.88), (s * a + (0.04 if s < 0 else 0), c, 0.96), INOX2, "z-")
        for i in range(max(2, round(l / 1.4))): t = -l / 2 + 0.2 + (l - 0.4) * i / (max(2, round(l / 1.4)) - 1); [m.box((t - 0.025, s * (c - 0.06) - 0.025, 0), (t + 0.025, s * (c - 0.06) + 0.025, 0.72), INOX2, "z- z+") if ax else m.box((s * (a - 0.06) - 0.025, t - 0.025, 0), (s * (a - 0.06) + 0.025, t + 0.025, 0.72), INOX2, "z- z+") for s in (-1, 1)]
        if load:
            for i in range(int(l / 0.62)):
                if r.random() < 0.25: continue
                t = -l / 2 + 0.35 + i * 0.62; u, v = (t, 0) if ax else (0, t); m.box((u - 0.2, v - 0.16, 0.905), (u + 0.2, v + 0.16, 0.922), "paint#6b2226@0.2", "z-"); m.lathe([(0.05, 0.922), (0.11, 0.945), (0.0, 0.935)], (u - 0.05, v, 0), WHITE, 8); m.lathe([(0.028, 0.922), (0.038, 1.03), (0.0, 0.94)], (u + 0.12, v + 0.05, 0), "paint#7b1f22@0.15", 7)
        return m
    run(8.6, 1.6, 9.8, 5.2); run(8.6, 0.9, 11.2, 1.6, True)
    m = crew.thing("washer", 12.45, 1.25, F, 2.5, 1.0, 1.75, 2, 0, build="metalSheet"); m.box((-1.25, -0.5, 0.15), (1.25, 0.5, 1.75), INOX, "z-"); [m.box((u - 0.35, o * 0.5 - 0.012, 0.55), (u + 0.35, o * 0.5 + 0.012, 1.5), INOX2) for u in (-0.6, 0.6) for o in (-1, 1)]; [m.box((s * 1.25 - 0.01, -0.36, 0.86), (s * 1.25 + 0.01, 0.36, 1.35), "paint#23282b@0.2") for s in (-1, 1)]; m.tube((0, 0, 1.75), (0, 0, 3.1), 0.16, INOX2, 9); m.upright([(-0.1, 1.58), (0.1, 1.58), (0.1, 1.68), (-0.1, 1.68)], 0.515, "paint#7fd08a@0!0.5"); m.box((-1.2, 0.5, 0.4), (-0.9, 0.62, 0.7), DARK, "y-")
    P.steel_table(crew, 12.0, 3.0, F, 1.7, 0.8, 2, 0, load=None); P.rack(crew, 11.7, 4.5, F, 2, math.pi, 1.7, load="plates"); P.sink(crew, 8.0, -0.5, F, 2, 0, 2); P.rack(crew, 11.2, -0.62, F, 2, 0, 1.6, load="plates"); [P.bin_(crew, x, 3.0, F, 2) for x in (7.7, 10.6)]; P.bucket(b.on(7.2, 4.4, F), 7.15, 4.4, F)
    [P.tube_light(crew, x, y, 6.33, 1.5, 0, "kitchen", 900, 8) for x, y in ((9.2, 2.8), (12.8, 2.6), (12.8, 0.2))]; b.poster(X3, 3.6, F, (-1, 0), ["CAUTION", "HOT"], ["82 DEGREES", "WEAR GLOVES"], ink="paint#a8322b@0.1"); m = b.on(9.2, 3, F); m.face([(8.0, -0.2, F + 0.004), (11.4, -0.2, F + 0.004), (11.4, 0.7, F + 0.004), (8.0, 0.7, F + 0.004)], "paint#4a4d4c@0.3", (0, 0, 1))


def bakery(g):
    b, F, crew, r = g["b"], g["F"], g["CREW"], g["CREW"].rnd; H = 6.33; X2, X3 = g["X2"] + 0.15, g["X3"] - 0.15; L = P.prep(crew)
    # Long floury tables, a deck oven, two mixers, trays of loaves.
    for y in (-13.4, -16.6):
        m = P.table(crew, 10.6, y, F, 3.4, 1.0, 2, 0, "planks#c2a57c@0.2", INOX2, 0.9, style="legs"); m.face([(-1.2, -0.35, 0.903), (0.7, -0.3, 0.903), (0.6, 0.35, 0.903), (-1.1, 0.3, 0.903)], "paint#ece6d8@0.05", (0, 0, 1)); [m.lathe([(0.0, 0.9), (0.09, 0.92), (0.085, 0.97), (0.0, 1.01)], (u, v, 0), "paint#e0cfa8@0.1", 8) for u in (-1.0, -0.72, -0.44, -0.16) for v in (-0.18, 0.12)]; m.tube((0.4, -0.2, 0.94), (0.85, 0.0, 0.94), 0.035, WOOD2, 7); m.box((1.0, -0.3, 0.9), (1.45, 0.25, 0.915), INOX); [m.tube((1.06 + i * 0.13, -0.22, 0.96), (1.06 + i * 0.13, 0.17, 0.96), 0.05, "paint#b07a3a@0.1", 7) for i in range(3)]
    for i, y in enumerate((-20.6, -23.0)):
        m = crew.thing("deckoven", 7.35, y, F, 2.1, 1.1, 1.9, 2, -HP, build="metalSheet"); m.box((-1.05, -0.55, 0.12), (1.05, 0.55, 1.9), INOX, "z-")
        for k in range(3): z = 0.4 + k * 0.48; m.box((-0.95, 0.55, z), (0.7, 0.59, z + 0.38), INOX2, "y-"); m.upright([(-0.8, z + 0.1), (0.55, z + 0.1), (0.55, z + 0.28), (-0.8, z + 0.28)], 0.592, "paint#e07a2a@0!0.35" if (i + k) % 3 == 0 else "paint#17130f@0.1"); m.box((-0.75, 0.6, z + 0.31), (0.5, 0.64, z + 0.34), DARK)
        m.upright([(0.78, 0.5), (0.98, 0.5), (0.98, 1.7), (0.78, 1.7)], 0.553, DARK)
    for i, y in enumerate((-20.4, -21.8)):
        m = crew.thing("mixer", 14.8, y, F, 0.75, 1.0, 1.6, 2, HP, build="metalSheet"); g.setdefault("MIXERS", []).append((14.8, y)); m.box((-0.36, -0.5, 0), (0.36, 0.45, 0.12), CREAM, "z-"); m.box((-0.2, -0.5, 0.12), (0.2, -0.12, 1.25), CREAM, "z- z+"); m.box((-0.22, -0.5, 1.2), (0.22, 0.42, 1.6), CREAM); m.lathe([(0.18, 0.3), (0.31, 0.5), (0.33, 0.95), (0.3, 0.95), (0.26, 0.5), (0.0, 0.42)], (0, 0.14, 0), INOX, 13); m.tube((0, 0.14, 0.6), (0, 0.14, 1.2), 0.03, INOX2, 6)
    for x, y in ((9.4, -24.05), (11.1, -24.05), (12.8, -24.05)): P.rack(crew, x, y, F, 2, 0, 1.5, load="stores")
    for x, y in ((8.4, -10.6), (9.2, -10.6), (14.9, -16.8), (14.9, -17.7)): P.cart(crew, x, y, F, 2, 0.0 if x < 12 else HP)
    P.sacks(b.on(13.7, -23.9, F), 14.5, -23.9 + 0.3, F, 7, 0.1); b.poster(X3, -18.9, F, (-1, 0), ["BREAD", "4 AM"], ["240 ROLLS", "60 LOAVES", "CORN BREAD FRIDAY"]); b.clock(X2, -15.0, F, (1, 0)); P.bin_(crew, 13.2, -10.4, F, 2)
    for x, y in ((8.6, -12.0), (12.6, -12.0), (10.6, -15.0), (10.6, -18.4), (8.8, -21.8), (13.0, -21.2)): P.tube_light(crew, x, y, H, 1.5, 0, "kitchen", 950, 9)
    # The chef's office.
    m = crew.thing("desk", 11.95, -8.8, F, 1.9, 0.8, 0.76, 2, 0); m.box((-0.95, -0.4, 0.72), (0.95, 0.4, 0.76), WOOD2); [m.box((s * 0.65 - 0.25, -0.35, 0), (s * 0.65 + 0.25, 0.34, 0.72), "paint#6a6f70@0.2", "z-") for s in (-1, 1)]; lab.monitor(Frame(0, 0, math.pi), m, 0.3, 0.05, 0.76, on=True); [m.box((-0.6 + i * 0.03, -0.25, 0.76 + i * 0.012), (-0.3 + i * 0.03, 0.12, 0.772 + i * 0.012), PAPER, "z-") for i in range(4)]; P.chair(b.on(11.95, -7.9, F), 11.95, -7.95, F, math.pi + 0.3, seat=LEATHER)
    b.shelf("chefbooks", 10.35, -8.6, 10.7, -6.4, F, 2.1, 2, face=(1, 0), seed=5); P.rack(crew, 14.3, -3.6, F, 2, math.pi, 1.7, 0.45, load="boxes"); b.cork(X3, -5.0 + 0.2, F, (-1, 0), 1.0, 0.9, 8); P.tube_light(crew, 12.8, -6.2, H, 1.5, 0, "kitchen", 800, 8); P.framed(crew, 12.0, -9.57, F + 1.4, (0, 1), 0.6, 0.8, 77)


def long_room(g):
    """The second dining room: booths of red leather under the windows, square tables, a coffee bar at the far end."""
    b, F, crew, r = g["b"], g["F"], g["CREW"], g["CREW"].rnd; XW, X1, YS = g["XW"] + 0.45, g["X1"] - 0.15, g["YS"] + 0.45; H = 6.73
    y = -17.6
    for i in range(8):  # booths: a bench back is a panel, high enough to hide a crouching man
        yb = y + i * 2.62; m = crew.thing("booth", XW + 0.95, yb, F, 1.75, 0.95 if 0 < i < 7 else 0.95, 1.15, 2, 0); m.box((-0.87, -0.05, 0), (0.87, 0.05, 1.15), WOOD, "z-"); [m.box((-0.85, min(s * 0.05, s * 0.47), 0.12), (0.85, max(s * 0.05, s * 0.47), 0.46), LEATHER) or m.box((-0.85, min(s * 0.05, s * 0.14), 0.46), (0.85, max(s * 0.05, s * 0.14), 1.08), LEATHER, "z-") for s in (-1, 1)]
        if i < 7: t = P.table(crew, XW + 0.9, yb + 1.31, F, 1.55, 0.8, 2); P.table_things(t, r, 0.77, 0.4, 0.75, 4, 0.7); P.pendant(crew, XW + 0.95, yb + 1.31, F + 1.75, H, "dining", 0.24, 380, 5, light=i % 2 == 0, shade="paint#3c5a4a@0.15")
    for i, (x, yy) in enumerate(((-9.2, 2.2), (-6.0, 2.9), (-8.4, -0.8), (-5.3, -1.0 + 0.4), (-8.4, -4.2), (-5.2, -4.4), (-8.4, -7.6), (-5.2, -7.8), (-8.4, -12.6 + 1.4), (-8.4, -14.6), (-5.4, -14.8), (-7.9, -18.0))):
        t = P.table(crew, x, yy, F, 0.95, 0.95, 2, 0.0 if i % 3 else 0.12); P.table_things(t, r, 0.47, 0.47, 0.75, 2, 0.7)
        for k in range(4): a = k * HP; P.chair(b.on(x - 0.75 * math.sin(-a), yy - 0.75 * math.cos(a), F), x + 0.74 * math.sin(a), yy - 0.74 * math.cos(a), F, a + r.uniform(-0.2, 0.2), wood="planks#3c5a4a@0.25")
    for x, yy in ((-7.0, 1.4), (-7.0, -3.4), (-7.0, -8.4), (-7.0, -13.2), (-7.0, -17.4)): P.pendant(crew, x, yy, F + 2.3, H, "dining", 0.5, 1300, 11)
    counter(g, -11.4, -22.5, -5.6, -21.75, F, "y+", body="planks#3c5a4a@0.2", guard=False, h=1.05); m = crew.on(-9.6, -22.1, F, 0, 1.05); m.box((-0.45, -0.25, 0), (0.45, 0.25, 0.5), "steel#b9bcbd@0.12", "z-"); [m.tube((u, 0.25, 0.2), (u, 0.38, 0.16), 0.03, DARK, 6) for u in (-0.25, 0.25)]; m.box((-0.4, -0.2, 0.5), (0.4, 0.2, 0.56), BRASS); [m.lathe([(0.03, 0.56), (0.045, 0.66), (0.0, 0.58)], (-0.3 + i * 0.12, 0.0, 0), WHITE, 7) for i in range(6)]
    m = crew.on(-7.0, -22.1, F, 0, 1.05); m.box((-0.5, -0.28, 0), (0.5, 0.28, 0.03), INOX); [m.face([(-0.5, 0.28 * o, 0.03), (0.5, 0.28 * o, 0.03), (0.5, 0.18 * o, 0.42), (-0.5, 0.18 * o, 0.42)], "glass#c4d2d2", (0, o, 0.3)) for o in (-1, 1)]; [m.lathe([(0.0, 0.03), (0.07, 0.05), (0.06, 0.1), (0.0, 0.12)], (-0.38 + i * 0.19, -0.08 + (i % 2) * 0.16, 0), ("paint#b07a3a@0.1", "paint#5c3a24@0.1")[i % 2], 7) for i in range(5)]
    P.fridge(crew, -11.9, -23.95, F, 2, 0, 2, True); P.rack(crew, -9.6, -24.1, F, 2, 0, 2.0, load="plates"); m, at, rt = b.hung(-8.5, YS + 0.02, F + 2.65, (0, 1), 3.4, 0.55, WOOD, "paint#22423a@0.1"); m.text(NAMES["STARBUCKS"] + " COFFEE", at(0, 0.17, 0.034), 0.24, CREAM, 0.004, right=rt, fit=3.2)
    menu(g, -5.6, YS + 0.02, F + 1.25, (0, 1), "TODAY", ["COFFEE   2", "LATTE   4", "COCOA   3", "PIE   3"], 1.0, 0.95)
    for i, yy in enumerate((3.7, -3.9, -6.9, -14.6, -17.0)): P.framed(crew, X1, yy if i else -5.4, F + 1.45, (-1, 0), 0.9 if i % 2 else 0.7, 0.66, i + 50)
    [P.bin_(crew, -4.1, yy, F, 2, 1, HP) for yy in (-9.4, 0.4)]; b.clock(-4.0 - 1.2, YS + 0.02, F, (0, 1), 2.9); P.exit_sign(crew, X1, -1.98, F + 2.55, (-1, 0)); P.extinguisher(crew, X1, -13.4, F, (-1, 0))
    # The glass gallery: high tables and stools along the view, palms in pots.
    xg = 18.0
    for i, yy in enumerate((3.0, -1.2, -5.6, -13.8, -18.2, -22.4)):
        m = crew.thing("hightable", xg - 0.12, yy, F, 2.4, 0.5, 1.05, 2, HP); m.box((-1.2, -0.25, 1.0), (1.2, 0.25, 1.05), WOOD2); [m.box((s * 1.05 - 0.03, -0.03, 0), (s * 1.05 + 0.03, 0.03, 1.0), IRON, "z- z+") for s in (-1, 1)]; m.box((-1.05, -0.02, 0.22), (1.05, 0.02, 0.26), IRON); [P.stool(b.on(xg - 0.75, yy + v, F), xg - 0.72, yy + v + r.uniform(-0.05, 0.05), F, 0.74) for v in (-0.75, 0.0, 0.75)]; P.pendant(crew, 17.3, yy, F + 2.2, 6.32, "gallery", 0.22, 420, 7, light=i % 2 == 0)
    for yy in (0.95, -8.0, -16.0):
        m = crew.thing("palm", 16.05, yy, F, 0.6, 0.6, 0.62, 2, build="limestone"); m.lathe([(0.2, 0), (0.29, 0.5), (0.31, 0.6), (0.25, 0.6), (0.24, 0.52), (0.0, 0.52)], (0, 0, 0), "clayTile#a9593b@0.35", 11); m.tube((0, 0, 0.5), (0.03, 0.02, 1.1), 0.03, "planks#6a553d@0.4", 6)
        for k in range(9): a, e = k * 2.4, 0.5 + (k % 4) * 0.28; d = (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)); s = (-math.sin(a) * 0.1, math.cos(a) * 0.1, 0); p0, p1, p2 = (0.03, 0.02, 1.05), add((0.03, 0.02, 1.05), mul(d, 0.45)), add((0.03, 0.02, 0.95), (d[0] * 0.75, d[1] * 0.75, d[2] * 0.6)); [m.face([p0, add(p1, s), p2, add(p1, mul(s, -1))], "paint#4f6b3f@0.25", (0, 0, o)) for o in (1, -1)]


def fronts(g):
    """Foyer, cloakroom, the two small wings."""
    b, F, crew, r = g["b"], g["F"], g["CREW"], g["CREW"].rnd; PX0, PX1, YR = g["PX0"], g["PX1"], g["YR"]; H = 7.3
    m = crew.thing("reception", 0.2, 20.6, F, 1.9, 0.7, 1.08, 2, 0.0); m.box((-0.95, -0.35, 0), (0.95, 0.3, 1.03), WOOD, "z-"); m.box((-1.0, -0.4, 1.03), (1.0, 0.36, 1.08), WOOD2); [m.upright([(u + 0.05, 0.15), (u + 0.55, 0.15), (u + 0.55, 0.9), (u + 0.05, 0.9)], 0.306, "planks#7c5a3b@0.2") for u in (-0.95, -0.3, 0.35)]; lab.monitor(Frame(0, 0, 0), m, -0.45, -0.1, 1.08, 0.2, 0.42, True); m.box((0.35, 0.0, 1.08), (0.6, 0.2, 1.16), DARK, "z-"); P.stool(b.on(0.2, 19.9, F), 0.25, 19.75, F, 0.65, 0.19, LEATHER)
    b.cork(PX0 + 0.27, 19.9, F, (1, 0), 1.7, 1.2, 3)
    b.poster(5.95 - 2.8 - 1.9, 25.0 - 0.02, F, (0, -1), ["COMMONS", "HOURS"], ["BREAKFAST 7", "LUNCH 11", "DINNER 5", "CLOSED SUNDAY"]); P.framed(crew, -0.6, 24.98, F + 2.8, (0, -1), 1.4, 0.8, 91)
    m, at, rt = b.hung(3.9, YR + 0.16, 7.3 - 0.75, (0, 1), 3.0, 0.5, WOOD, "paint#501214@0.1"); m.text("GREAT HALL", at(0, 0.15, 0.034), 0.22, "paint#c9a45a@0.1", 0.004, right=rt, fit=2.8, font="serif")
    m = b.on(3.9, 22, F); m.face([(2.6, 19.0, F + 0.006), (5.2, 19.0, F + 0.006), (5.2, 23.6, F + 0.006), (2.6, 23.6, F + 0.006)], "carpet#501a1c@0.35", (0, 0, 1)); [m.face([(x, 19.0, F + 0.008), (x + 0.08, 19.0, F + 0.008), (x + 0.08, 23.6, F + 0.008), (x, 23.6, F + 0.008)], "carpet#b08a3c@0.3", (0, 0, 1)) for x in (2.7, 5.02)]
    P.pendant(crew, 3.9, 21.6, F + 2.75, H, "hall", 0.5, 1300, 10, shade=IRON); P.pendant(crew, -0.4, 22.6, F + 2.4, H, "hall", 0.3, 600, 7)
    # Cloakroom.
    m = crew.thing("coats", -3.6, 23.1, F, 2.2, 0.5, 1.7, 2, math.pi); [m.box((s * 1.05 - 0.02, -0.2, 0), (s * 1.05 + 0.02, 0.2, 0.05), IRON) or m.tube((s * 1.05, 0, 0), (s * 1.05, 0, 1.68), 0.02, IRON, 6) for s in (-1, 1)]; m.tube((-1.05, 0, 1.66), (1.05, 0, 1.66), 0.02, IRON, 6)
    for i in range(9): u = -0.92 + i * 0.22; c = ("canvas#3a4148@0.3", "canvas#5b3a2c@0.3", "canvas#6b2226@0.25", "canvas#7d7358@0.3")[i % 4]; w = r.uniform(0.045, 0.07); lo = 1.55 - r.uniform(0.75, 1.1); m.quad((u - w, -0.2, lo), (u - w, 0.2, lo), (u - w, 0.18, 1.5), (u - w, -0.18, 1.5), c, (-1, 0, 0)); m.quad((u + w, -0.2, lo), (u + w, 0.2, lo), (u + w, 0.18, 1.5), (u + w, -0.18, 1.5), c, (1, 0, 0)); [m.face([(u - w, s * 0.2, lo), (u + w, s * 0.2, lo), (u + w, s * 0.18, 1.5), (u, s * 0.02, 1.62), (u - w, s * 0.18, 1.5)], c, (0, s, 0.1)) for s in (-1, 1)]
    crew.lamp(-3.6, 21.9, F + 2.3, "#ffe6c4", 350, 6, "hall"); b.waste(-4.6, 21.4, F)
    # West wing: the manager. East wing: the staff.
    m = crew.thing("desk", -20.9, 17.7, F, 1.8, 0.85, 0.76, 2, -HP); m.box((-0.9, -0.42, 0.7), (0.9, 0.42, 0.76), WOOD2); [m.box((s * 0.62 - 0.26, -0.38, 0), (s * 0.62 + 0.26, 0.36, 0.7), WOOD, "z-") for s in (-1, 1)]; m.box((-0.36, 0.3, 0.2), (0.36, 0.34, 0.7), WOOD); lab.monitor(Frame(0, 0, 0), m, 0.35, -0.12, 0.76, 0.0, on=False); m.box((-0.6, -0.1, 0.76), (-0.28, 0.14, 0.8), PAPER, "z-"); m.lathe([(0.07, 0.76), (0.015, 0.78), (0.015, 1.1), (0.13, 1.08), (0.05, 1.22)], (-0.72, 0.22, 0), BRASS, 9)
    P.chair(b.on(-21.6, 17.7, F), -21.7, 17.7, F, -HP, seat=LEATHER); [P.chair(b.on(-19.6, y, F), -19.6, y, F, HP, seat=LEATHER) for y in (17.0, 18.0)]; b.shelf("files", -22.5, 15.75, -20.2, 16.1, F, 1.9, 2, face=(0, 1), seed=21); m = crew.thing("safe", -22.2, 19.3, F, 0.7, 0.6, 0.95, 2, math.pi, build="steelColumn"); m.box((-0.35, -0.3, 0), (0.35, 0.28, 0.95), "paint#2f3a36@0.2", "z-"); m.box((-0.29, 0.28, 0.08), (0.29, 0.31, 0.87), "paint#38463f@0.2", "y-"); m.tube((0.0, 0.31, 0.5), (0.0, 0.35, 0.5), 0.07, BRASS, 9)
    b.cork(-15.9, 15.68, F, (0, 1), 1.4, 0.9, 12); P.framed(crew, -22.53, 17.7, F + 1.4, (1, 0), 1.0, 0.7, 93); [crew.lamp(x, 17.6, F + 2.2, "#ffe2bd", 600, 8, "office") for x in (-20.5, -16)]
    for i in range(3):  # lockers and a table for the staff
        x = 22.4 + i * 1.02; m = crew.thing("lockers", x, 15.85, F, 1.0, 0.5, 1.85, 2, 0, build="metalSheet"); m.box((-0.5, -0.25, 0), (0.5, 0.23, 1.85), "paint#5d6f74@0.25", "z-"); [m.box((-0.48 + k * 0.33, 0.23, 0.08 + j * 0.88), (-0.18 + k * 0.33, 0.25, 0.9 + j * 0.88), "paint#66797e@0.2", "y-") or m.box((-0.24 + k * 0.33, 0.25, 0.45 + j * 0.88), (-0.21 + k * 0.33, 0.27, 0.55 + j * 0.88), DARK, "y-") for k in range(3) for j in range(2)]
    t = P.table(crew, 24.2, 18.3, F, 1.6, 0.8, 2, 0, "paint#d2cdbb@0.15"); P.table_things(t, r, 0.8, 0.4, 0.75, 4, 0.2); [P.chair(b.on(24.2 + u, 18.3 + s * 0.65, F), 24.2 + u, 18.3 + s * 0.68, F, (0 if s < 0 else math.pi) + r.uniform(-0.3, 0.3), wood="paint#4a5a58@0.2") for u in (-0.4, 0.4) for s in (-1, 1)]
    m = crew.thing("sofa", 27.0, 17.3, F, 1.8, 0.8, 0.85, 2, HP); m.box((-0.9, -0.4, 0.1), (0.9, 0.38, 0.42), "canvas#6e4a36@0.35", "z-"); m.box((-0.9, -0.4, 0.42), (0.9, -0.15, 0.85), "canvas#6e4a36@0.35", "z-"); [m.box((s * 0.9 - (0.18 if s > 0 else 0), -0.4, 0.42), (s * 0.9 + (0.18 if s < 0 else 0), 0.38, 0.62), "canvas#64432f@0.35", "z-") for s in (-1, 1)]
    P.fridge(crew, 26.4 - 0.4, 19.0 - 0.15, F, 2, math.pi, 1); [crew.lamp(x, 17.4, F + 2.2, "#fff0dc", 600, 8, "office") for x in (21, 25.4)]


def upstairs(g):
    b, U, crew, r = g["b"], g["U"], g["CREW"], g["CREW"].rnd; YR, YB, PX0 = g["YR"], g["YB"], g["PX0"]; Z = 10.4
    # Map room: green carpet over the red, a big table, a wall of books. Small dining room: one round table under a chandelier.
    m = b.on(4.2, 21, U); m.face([(2.4, 19.0, U + 0.006), (5.9, 19.0, U + 0.006), (5.9, 22.6, U + 0.006), (2.4, 22.6, U + 0.006)], "carpet#3f5344@0.2", (0, 0, 1))
    P.table(crew, 4.35, 20.95, U, 2.1, 1.0, 3, HP, WOOD2, WOOD, style="legs"); g["MAP"] = f"table.{crew.count['table']}"; [P.chair(b.on(4.35 + s * 0.75, 20.95 + u, U), 4.35 + s * 0.76, 20.95 + u, U, (-HP if s < 0 else HP) + r.uniform(-0.15, 0.15), seat=LEATHER) for u in (-0.6, 0.6) for s in (-1, 1)]; b.shelf("clubbooks", 5.8, 19.2, 6.15, 22.4, U, 2.15, 3, face=(-1, 0), seed=33); P.framed(crew, 2.13, 20.3, U + 1.35, (1, 0), 1.1, 0.8, 101)
    P.pendant(crew, 4.15, 20.7, U + 1.75, 11.2, "upstairs", 0.36, 900, 7, shade=BRASS, chain=False); m = b.on(4.15, 20.7, U)
    c = (0.0, 20.5); m = crew.thing("round", c[0], c[1], U, 1.3, 1.3, 0.76, 3); m.lathe([(0.8, 0.2), (0.86, 0.72), (0.84, 0.76), (0.0, 0.76)], (0, 0, 0), "canvas#ddd6c2@0.15", 14); m.lathe([(0.28, 0), (0.05, 0.06), (0.05, 0.3)], (0, 0, 0), WOOD, 8); [m.lathe([(0.06, 0.76), (0.13, 0.78), (0.0, 0.775)], (0.55 * math.cos(a), 0.55 * math.sin(a), 0), WHITE, 9) for a in [i * math.pi / 3 for i in range(6)]]; m.lathe([(0.06, 0.76), (0.09, 0.86), (0.05, 0.98), (0.07, 1.02)], (0, 0, 0), BRASS, 9)
    [P.chair(b.on(*c, U), c[0] + 1.15 * math.cos(a), c[1] + 1.15 * math.sin(a), U, a + HP, seat=LEATHER) for a in [i * math.pi / 3 for i in range(6)]]; P.pendant(crew, c[0], c[1], U + 1.8, 11.0, "upstairs", 0.36, 800, 7, shade=BRASS, chain=False); P.framed(crew, 1.92, 20.0, U + 1.4, (-1, 0), 0.8, 1.0, 102)
    P.plate(crew, 2.6, YR - 0.1, U + 1.55, (0, -1), ["MAP ROOM"], 0.46, 0.16); P.plate(crew, 1.0, YR - 0.1, U + 1.55, (0, -1), ["SMALL", "DINING"], 0.4, 0.24); [P.framed(crew, x, YR - 0.1, U + 1.35, (0, -1), 0.55, 0.75, i + 110) for i, x in enumerate((-1.2, 3.3 - 0.05, 5.4 - 0.05, 6.3))]
    m = b.on(8.0, 17.6, U); [crew.lamp(x, 17.4, U + 2.2, "#ffd9a0", 420, 7, "upstairs") for x in (-0.5, 5.2, 9.6)]; P.lantern(P.Held(panel(g, "u1.4"), True), (3.95, YR - 0.1, U + 2.3), (0, -1), size=0.7)
    s = g["s"]
    for x in (1.5, 6.4): m = crew.thing("cafe", x, 24.45, U, 0.6, 0.6, 0.74, 3, inside=False, build="metalSheet"); m.lathe([(0.3, 0.72), (0.31, 0.74), (0.0, 0.74)], (0, 0, 0), IRON, 12); m.tube((0, 0, 0), (0, 0, 0.72), 0.025, IRON, 6); m.lathe([(0.2, 0), (0.05, 0.04)], (0, 0, 0), IRON, 9); [P.stool(m, 0.62 * o, 0, 0, 0.45, 0.17, IRON) for o in (-1, 1)]


def cellar(g):
    b, C, M, crew, kit = g["b"], g["C"], g["M"], g["CREW"], g["kit"]; r = crew.rnd; XW, X1, X2, X3, YS = g["XW"] + 0.45, g["X1"], g["X2"], g["X3"] - 0.45, g["YS"] + 0.45; pipe, warm = "paint#8f9a94@0.35", "canvas#c9c2b0@0.35"
    # Receiving hall, two floors high: pallets, a scale, cages, an orange line round the working floor.
    m0 = lambda x, y: b.on(x, y, C)
    for x0, y0, x1, y1 in ((-2.6, -23.9, 6.0, -23.8), (-2.6, -13.0, 6.0, -12.9), (-2.7, -23.9, -2.6, -12.9), (5.95, -23.9, 6.05, -12.9)):
        n = max(1, round(max(x1 - x0, y1 - y0) / 5))
        for i in range(n): a, c, e, f = (x0 + (x1 - x0) * i / n, y0, x0 + (x1 - x0) * (i + 1) / n, y1) if x1 - x0 > y1 - y0 else (x0, y0 + (y1 - y0) * i / n, x1, y0 + (y1 - y0) * (i + 1) / n); m0((a + e) / 2, (c + f) / 2).face([(a, c, C + 0.004), (e, c, C + 0.004), (e, f, C + 0.004), (a, f, C + 0.004)], "paint#c98a2a@0.5", (0, 0, 1))
    def load(x, y, kind, t=0.0):
        hh = {"boxes": 1.35, "sacks": 0.75, "drums": 1.05, "empty": 0.6}[kind]; m = crew.thing("pallet", x, y, C, 1.2, 1.0, hh, 0, t, build="woodDoor")
        if kind == "empty": [P.pallet(m, 0, 0, i * 0.135) for i in range(4)]; return
        P.pallet(m, 0, 0, 0)
        if kind == "boxes": [m.box((-0.58 + i * 0.39 + r.uniform(0, 0.02), -0.48 + j * 0.49, 0.13 + k * 0.4), (-0.58 + i * 0.39 + 0.37, -0.48 + j * 0.49 + 0.47, 0.13 + k * 0.4 + 0.385), CARD if (i + j + k) % 4 else "paint#c9c4b2@0.25", "z-") for i in range(3) for j in range(2) for k in range(3) if k < 2 or r.random() < 0.7]
        elif kind == "sacks": P.sacks(m, 0, 0, 0.13, 5, 0.0); P.sacks(m, 0, 0, 0.36, 3, 0.1)
        else: [m.tube((u, v, 0.13), (u, v, 1.0), 0.27, ("paint#35506a@0.4", "paint#7b2a22@0.4")[(u > 0) ^ (v > 0)], 11) for u in (-0.29, 0.29) for v in (-0.24, 0.24)]
    for x, y, k, t in ((5.2, -13.9, "boxes", 0.05), (5.3, -18.4, "sacks", 0), (4.6, -22.5, "drums", 0.1), (-1.9, -14.0, "boxes", HP), (-1.8, -20.6, "empty", 0.08), (-1.8, -19.0, "boxes", 0.02)): load(x, y, k, t)
    m = crew.thing("palletjack", 1.6, -15.4, C, 0.7, 1.7, 0.5, 0, 0.5, build="steelColumn"); [m.box((s * 0.24 - 0.09, -0.85, 0.06), (s * 0.24 + 0.09, 0.45, 0.13), "paint#c9782a@0.4") for s in (-1, 1)]; m.box((-0.3, 0.45, 0.05), (0.3, 0.7, 0.45), "paint#c9782a@0.4"); m.beam((0, 0.62, 0.4), (0, 1.0, 1.2), 0.05, 0.05, DARK); m.beam((-0.18, 1.0, 1.2), (0.18, 1.0, 1.2), 0.04, 0.04, DARK)
    m = crew.thing("scale", 3.6, -23.6 + 0.4, C, 0.9, 0.9, 0.12, 0, 0, build="steelColumn"); m.box((-0.45, -0.45, 0), (0.45, 0.45, 0.12), INOX2, "z-"); m.box((-0.4, -0.45, 0.12), (-0.34, -0.39, 1.2), INOX2, "z-"); m.box((-0.52, -0.47, 1.15), (-0.2, -0.37, 1.4), DARK); m.upright([(-0.48, 1.2), (-0.24, 1.2), (-0.24, 1.32), (-0.48, 1.32)], -0.368, "paint#c8463a@0!0.5")
    for x, y, t in ((0.8, -10.4, HP), (2.0, -10.5, HP + 0.1)):  # roll cages under the bridge
        m = crew.thing("cage", x, y, C, 0.8, 0.7, 1.7, 0, t, build="metalSheet"); [m.box((s * 0.38 - 0.012, v - 0.012, 0.12), (s * 0.38 + 0.012, v + 0.012, 1.7), INOX2, "z-") for s in (-1, 1) for v in (-0.33, -0.11, 0.11, 0.33)]; [m.box((-0.38, -0.34, z), (0.38, 0.34, z + 0.02), INOX2) for z in (0.14, 0.9)]; [m.box((-0.33 + i * 0.33, -0.28, z), (-0.03 + i * 0.33, 0.25, z + r.uniform(0.25, 0.6)), CARD, "z-") for i in range(2) for z in (0.16, 0.92)]
    m = m0(1.4, -4.5); P.crate(m, 3.8, -3.6, C, fill="paint#a07a4a@0.2"); P.crate(m, 4.5, -3.5, C, fill="paint#6d7d3a@0.2"); P.crate(m, 4.1, -3.55, C + 0.29, fill="paint#a03524@0.2")
    # Hoist and lamps of the high hall, hung from the floor above.
    for x in (-0.6, 3.6): [P.pendant(crew, x, y, 0.95, 3.0, "cellar", 0.36, 1500, 12, "#e9f0e4", shade="paint#4c5c55@0.3") for y in (-21.0, -15.0)]
    P.pendant(crew, 1.8, -6.0, -0.2, 3.0, "cellar", 0.36, 1100, 11, "#e9f0e4", shade="paint#4c5c55@0.3")
    m = b.above(1.5, -18, 0.0); m.box((1.4, -23.8, 2.7), (1.6, -13.0, 3.0), "steel#6a4a32@0.5", "z+"); m.box((1.3, -18.4, 2.45), (1.7, -17.9, 2.72), "paint#c9a02a@0.4"); m.beam((1.5, -18.15, 2.45), (1.5, -18.15, 0.4), 0.02, 0.02, IRON, up=(1, 0, 0)); m.lathe([(0.0, 0.2), (0.07, 0.25), (0.05, 0.4)], (1.5, -18.15, 0), IRON, 7)
    # Boiler room: two boilers, a heat tank, lagged pipes along the ceiling.
    for y in (-3.0, -5.8):
        m = crew.thing("boiler", -11.2, y, C, 2.6, 1.5, 1.9, 0, 0, build="steelColumn"); m.tube((-1.1, 0, 1.02), (1.2, 0, 1.02), 0.72, "paint#5a6b66@0.35", 16); m.tube((-1.3, 0, 1.02), (-1.1, 0, 1.02), 0.76, "steel#4a4c4d@0.4", 16); [m.box((u - 0.12, -0.6, 0), (u + 0.12, 0.6, 0.4), "steel#4a4c4d@0.4", "z- z+") for u in (-0.7, 0.8)]; m.tube((1.2, 0, 1.02), (1.32, 0, 1.02), 0.4, "steel#4a4c4d@0.4", 12); m.tube((1.32, 0, 0.95), (1.36, 0, 0.95), 0.1, "paint#e0803a@0!0.5", 8); m.tube((0.2, 0, 1.7), (0.2, 0, 3.0), 0.17, "steel#77716a@0.5", 10); m.tube((0.9, 0.2, 1.7), (0.9, 0.2, 2.75), 0.07, warm, 8)
    m = crew.thing("tank", -5.2, -7.8, C, 1.1, 1.1, 2.2, 0, 0, build="steelColumn"); m.lathe([(0.0, 0.2), (0.45, 0.25), (0.52, 0.4), (0.52, 1.9), (0.4, 2.12), (0.0, 2.2)], (0, 0, 0), warm, 14); [m.tube((0.4 * math.cos(a), 0.4 * math.sin(a), 0), (0.4 * math.cos(a), 0.4 * math.sin(a), 0.35), 0.04, DARK, 6) for a in (0.5, 2.6, 4.7)]
    m = b.above(-8.4, -4.5, C - 0.5)
    for i, (y, z, q, col) in enumerate(((-1.4, -0.65, 0.12, warm), (-1.8, -0.62, 0.08, "paint#7a2a26@0.35"), (-2.1, -0.6, 0.06, "paint#35506a@0.35"))): [b.above((x0 + x1) / 2, y, C).tube((x0, y, z), (x1, y, z), q, col, 8, caps=False) for x0, x1 in ((-13.0, -8.4), (-8.4, -3.7))]
    P.steel_table(crew, -6.4, -0.75, C, 2.0, 0.6, 0, math.pi); b.poster(X1 - 0.2, -5.0 + 2.4, C, (-1, 0), ["BOILER", "KEEP CLEAR"], ["READ THE GAUGE", "TWICE A SHIFT"], ink="paint#a8322b@0.1"); [P.tube_light(crew, x, y, -0.3, 1.3, 0, "cellar", 650, 8, "#e9f0e4") for x, y in ((-8.6, -2.6), (-8.6, -6.4))]
    # Dry store: five rows of racks.
    for i, x in enumerate((-12.6, -11.0, -10.45, -8.6, -8.05)): [P.rack(crew, x, y, C, 0, -HP if i % 2 == 0 else HP, 2.3, 0.5, 2.2, load="stores", tiers=5) for y in (-12.2, -14.7, -17.2, -21.6)[: 4 if i % 3 else 3]]
    P.sacks(m0(-5.0, -22.8), -5.2, -23.7, C, 7, 0.0); P.sacks(m0(-5.0, -16.2), -4.4, -11.0, C, 5, HP); [P.barrel(m0(-8, -23.6), x, -23.9, C) for x in (-9.2, -8.5)]; [P.tube_light(crew, x, y, -0.3, 1.3, 1, "cellar", 600, 8, "#e9f0e4") for x, y in ((-11.8, -14.0), (-9.5, -18.6), (-7.1, -13.4), (-5.0, -20.5))]
    # Three cold stores: vegetables, milk and cheese, meat.
    for y0, y1, kind in ((-14.8, -10.3, "veg"), (-19.6, -15.0, "milk"), (YS, -19.8, "meat")):
        y = (y0 + y1) / 2; P.tube_light(crew, 11.0, y, -0.3, 1.5, 0, "cold", 800, 8, "#d8ecff"); m = b.above(9.0, y, C); m.box((7.4, y - 0.5, -0.95), (8.1, y + 0.5, -0.4), "paint#d5d9d8@0.15", "z+"); [m.box((8.1, y - 0.42 + k * 0.46, -0.9), (8.12, y - 0.04 + k * 0.46, -0.46), DARK, "x-") for k in range(2)]
        if kind == "veg": [P.rack(crew, x, y0 + 0.42, C, 0, 0, 1.8, 0.55, 2.1, load="stores") for x in (8.6, 10.6, 12.6)]; q = m0(9, y1 - 0.6); [P.crate(q, 8.4 + i * 0.68, y1 - 0.5, C + 0.29 * k, fill=("paint#6d7d3a@0.15", "paint#a03524@0.15", "paint#b8792f@0.15", "paint#cbb88a@0.15")[(i + k) % 4]) for i in range(5) for k in range(1 + (i % 3))]
        elif kind == "milk": [P.rack(crew, x, y1 - 0.42, C, 0, math.pi, 1.8, 0.55, 2.1, load="stores") for x in (9.0, 11.0, 13.0)]; q = m0(10, y0 + 0.6); [q.tube((8.2 + i * 0.5, y0 + 0.55, C), (8.2 + i * 0.5, y0 + 0.55, C + 0.55), 0.2, INOX2, 10) for i in range(5)]; [q.tube((11.6 + (i % 3) * 0.45, y0 + 0.5, C + 0.02 + 0.17 * (i // 3)), (11.6 + (i % 3) * 0.45, y0 + 0.5, C + 0.17 + 0.17 * (i // 3)), 0.2, "paint#d0a13e@0.1", 11) for i in range(6)]
        else:
            q = b.above(11, y, C); [q.box((8.2, yy - 0.03, -0.62), (14.8, yy + 0.03, -0.54), INOX2) for yy in (-23.3, -21.6)]
            for i in range(8): x, yy = 8.7 + (i % 4) * 1.6 + (0.5 if i > 3 else 0), (-23.3, -21.6)[i // 4]; side(q, x, yy, -0.62, i * 0.7)
    # Mezzanine, west: lockers and benches, laundry by the side door, linen.
    for i in range(7): m = crew.thing("lockers", -13.05, YS + 0.6 + i * 1.02, M, 1.0, 0.45, 1.85, 1, -HP, build="metalSheet") if i < 7 and YS + 0.6 + i * 1.02 < -17.4 else None; m and (m.box((-0.5, -0.22, 0), (0.5, 0.2, 1.85), "paint#4f6a62@0.25", "z-"), [m.box((-0.48 + k * 0.33, 0.2, 0.08 + j * 0.88), (-0.18 + k * 0.33, 0.22, 0.9 + j * 0.88), "paint#587469@0.2", "y-") for k in range(3) for j in range(2)])
    for x in (-10.4, -7.2): m = crew.thing("bench", x, -20.4, M, 2.6, 0.4, 0.45, 1, HP); m.box((-1.3, -0.2, 0.4), (1.3, 0.2, 0.45), WOOD2); [m.box((s * 1.0 - 0.03, -0.15, 0), (s * 1.0 + 0.03, 0.15, 0.4), INOX2, "z- z+") for s in (-1, 1)]
    P.sink(crew, -8.5, YS + 0.45, M, 1, 0, 3); b.cork(-9.0, -15.7, M, (0, -1), 1.6, 1.0, 17)
    for i in range(4): m = crew.thing("washing", -9.6 + i * 0.85, -9.85, M, 0.78, 0.75, 1.0, 1, math.pi, build="metalSheet"); m.box((-0.39, -0.37, 0), (0.39, 0.36, 1.0), "paint#d9dad6@0.2", "z-"); m.tube((0, 0.36, 0.52), (0, 0.4, 0.52), 0.24, INOX2, 12); m.tube((0, 0.4, 0.52), (0, 0.41, 0.52), 0.18, "paint#26323a@0.1", 12); m.box((-0.34, 0.36, 0.86), (0.34, 0.37, 0.96), DARK, "y-")
    P.table(crew, -7.2, -12.6, M, 2.0, 0.9, 1, HP, "paint#d2cdbb@0.15"); m = crew.on(-7.2, -12.6, M, HP, 0.75); [m.box((-0.85 + i * 0.45, -0.3, 0.0), (-0.45 + i * 0.45, 0.25, 0.08 + (i % 3) * 0.09), ("canvas#ddd6c2@0.1", "canvas#6b2226@0.15")[i % 2], "z-") for i in range(4)]; P.cart(crew, -9.4, -14.9, M, 1, 0, False); [P.rack(crew, x, -0.75, M, 1, math.pi, 1.9, 0.5, 2.0, load="boxes") for x in (-12.0, -10.0, -8.0)]; [P.rack(crew, x, -4.6, M, 1, 0, 1.9, 0.5, 2.0, load="boxes") for x in (-11.0, -9.0)]
    m = b.on(-6.2, -6.5, M); stack_chairs(m, -6.4, -8.4, M, 6); stack_chairs(m, -5.6, -8.5, M, 5); stack_chairs(m, -7.2, -8.5, M, 7)
    [P.tube_light(crew, x, y, 3.0, 1.4, 1, "cellar", 750, 8, "#eef0e4") for x, y in ((-8.6, -20.5), (-11.4, -12.4), (-6.0, -12.4), (-9.0, -2.8), (-5.4, -6.0))]
    # Mezzanine, east: what a kitchen keeps for one day a year.
    for x, y, k in ((14.3, -23.9, 1.9), (12.3, -23.9, 1.9)): P.rack(crew, x, y, M, 1, 0, k, 0.5, 2.1, load="boxes")
    for i in range(3): m = crew.thing("foldtables", 14.7, -20.2 + i * 1.3 * 1.6, M, 1.9, 0.5, 1.1, 1, HP); [m.box((-0.92, -0.22 + k * 0.09, 0.02 * k), (0.92, -0.16 + k * 0.09, 0.95 + (k % 2) * 0.12), WOOD2) for k in range(4)]
    m = b.on(11, -13, M); stack_chairs(m, 9.0, -12.2, M, 6); stack_chairs(m, 10.0, -12.3, M, 7); tree(crew, 12.2, -15.4, M); [m.box((12.9 + i * 0.5, -11.8, M), (13.3 + i * 0.5, -11.4, M + 0.35 + 0.1 * (i % 2)), ("paint#7b2a22@0.2", "paint#3d5a45@0.2", "paint#c9a45a@0.2")[i % 3], "z-") for i in range(4)]
    m = crew.thing("switchgear", 13.0, -0.65, M, 2.6, 0.5, 2.0, 1, math.pi, build="metalSheet"); m.box((-1.3, -0.25, 0), (1.3, 0.22, 2.0), "paint#7b8480@0.3", "z-"); [m.box((-1.26 + i * 0.65, 0.22, 0.1), (-0.68 + i * 0.65, 0.245, 1.9), "paint#88918d@0.25", "y-") or m.box((-0.78 + i * 0.65, 0.245, 0.95), (-0.73 + i * 0.65, 0.28, 1.15), DARK, "y-") for i in range(4)]; m.upright([(-1.1, 1.35), (-0.85, 1.35), (-0.85, 1.6), (-1.1, 1.6)], 0.25, "paint#d8b52e@0.1"); [P.tube_light(crew, x, y, 3.0, 1.4, 0, "cellar", 700, 8, "#eef0e4") for x, y in ((11, -21), (11, -14.6), (12.8, -5.4))]


def side(m, x, y, z, a):
    """Half a cow on a hook."""
    m.beam((x, y, z + 0.05), (x, y, z - 0.2), 0.02, 0.02, INOX2, up=(1, 0, 0)); c, s = math.cos(a), math.sin(a); rows = []
    for zz, w, d in ((z - 0.2, 0.04, 0.04), (z - 0.45, 0.13, 0.12), (z - 0.8, 0.17, 0.15), (z - 1.25, 0.2, 0.13), (z - 1.6, 0.14, 0.12), (z - 1.8, 0.05, 0.06)): rows.append([(x + w * math.cos(t) * c - d * math.sin(t) * s, y + w * math.cos(t) * s + d * math.sin(t) * c, zz) for t in [k * math.pi / 3 for k in range(7)]])
    for q0, q1 in zip(rows, rows[1:]):
        for k in range(6): mid = tuple((q0[k][i] + q1[k + 1][i]) / 2 for i in range(3)); m.quad(q0[k], q0[k + 1], q1[k + 1], q1[k], "paint#8a3a34@0.2" if k in (1, 2) else "paint#d3b79c@0.2", (mid[0] - x, mid[1] - y, 0))


def stack_chairs(m, x, y, z, n): [m.box((x - 0.21, y - 0.21, z + 0.42 + i * 0.09), (x + 0.21, y + 0.2, z + 0.45 + i * 0.09), WOOD) for i in range(n)]; [m.beam((x + s * 0.18, y + 0.18, z), (x + s * 0.18, y + 0.18, z + 0.42), 0.035, 0.035, WOOD, up=(1, 0, 0), caps=False) or m.beam((x + s * 0.18, y - 0.18, z), (x + s * 0.18, y - 0.26, z + 0.82 + n * 0.09), 0.035, 0.035, WOOD, up=(1, 0, 0)) for s in (-1, 1)]; m.box((x - 0.18, y - 0.27, z + 0.5 + n * 0.09), (x + 0.18, y - 0.24, z + 0.8 + n * 0.09), WOOD)


def tree(crew, x, y, z):
    """The Christmas tree nobody took upstairs this year."""
    m = crew.thing("tree", x, y, z, 0.9, 0.9, 1.9, 1); m.tube((0, 0, 0), (0, 0, 0.4), 0.05, WOOD, 6); [m.lathe([(0.5 * k, 0.3 + i * 0.45), (0.06, 0.95 + i * 0.45)], (0, 0, 0), "paint#33502f@0.3", 9) or m.lathe([(0.0, 0.32 + i * 0.45), (0.5 * k, 0.3 + i * 0.45)], (0, 0, 0), "paint#26402a@0.3", 9) for i, k in enumerate((1.0, 0.75, 0.5))]
    for i in range(10): a, k = i * 2.4, 0.4 - i * 0.03; m.lathe([(0.0, -0.035), (0.035, 0.0), (0.0, 0.035)], (k * math.cos(a), k * math.sin(a), 0.45 + i * 0.12), ("paint#b3201c@0.05", "paint#c9a45a@0.05")[i % 2], 6)


def army(g): crew = g["CREW"]; crew.set = "occupied"; mess(g); crew.set = None


def feast(g, crew, x, y, z, st, long, wide, seats, roast, on):
    """One stretch of the laid table: linen, tin plates, cups, candles, bread and something large in the middle."""
    m = crew.thing("feast", x, y, z, long, wide, 0.06, st, kind="rail", build="woodDoor", supports=on); a, c = long / 2, wide / 2; cloth = "canvas#d9d0ba@0.25"; m.face([(-a, -0.22, 0.004), (a, -0.22, 0.004), (a, 0.22, 0.004), (-a, 0.22, 0.004)], "canvas#6f1a24@0.25", (0, 0, 1)); [m.face([(-a, s * 0.22, 0.006), (a, s * 0.22, 0.006), (a, s * 0.25, 0.006), (-a, s * 0.25, 0.006)], "canvas#c99a33@0.15", (0, 0, 1)) for s in (-1, 1)]
    for i in range(seats):
        for s in (-1, 1): u = -a + long * (i + 0.5) / seats; m.lathe([(0.11, 0.0), (0.13, 0.02), (0.0, 0.012)], (u, s * (c - 0.17), 0), "steel#9a9890@0.4", 6); m.lathe([(0.035, 0.0), (0.045, 0.11), (0.0, 0.08)], (u + 0.2, s * (c - 0.24), 0), ("steel#9a9890@0.4", "planks#7a573a@0.3")[i % 2], 5); m.beam((u - 0.16, s * (c - 0.26), 0.012), (u - 0.17, s * (c - 0.08), 0.012), 0.022, 0.006, FORGED)
    P.candles(m, -a + 0.3, 0.0, 0.006, 3, int(x * 7), 0.09)
    if roast == "boar":
        m.box((-0.5, -0.2, 0.0), (0.55, 0.2, 0.03), OLDWOOD, "z-"); rows = [[(u, q * math.cos(t), 0.2 + q * 0.85 * math.sin(t)) for t in [k * math.pi / 4 for k in range(9)]] for u, q in ((-0.46, 0.05), (-0.36, 0.14), (0.0, 0.19), (0.26, 0.17), (0.4, 0.11), (0.56, 0.06))]
        for q0, q1 in zip(rows, rows[1:]):
            for k in range(8): m.quad(q0[k], q1[k], q1[k + 1], q0[k + 1], "paint#7a3f1e@0.35", (0, math.cos((k + 0.5) * math.pi / 4), math.sin((k + 0.5) * math.pi / 4)))
        m.lathe([(0.0, -0.04), (0.045, 0.0), (0.0, 0.04)], (0.58, 0, 0.2), "paint#a62a1c@0.1", 6); [m.beam((u, s * 0.13, 0.12), (u + 0.16, s * 0.17, 0.05), 0.05, 0.05, "paint#6b3519@0.35") for u in (-0.3, 0.2) for s in (-1, 1)]
    elif roast == "bread": m.box((-0.4, -0.16, 0), (0.4, 0.16, 0.025), OLDWOOD, "z-"); [m.lathe([(0.0, 0.02), (0.1, 0.04), (0.08, 0.1), (0.0, 0.13)], (-0.25 + i * 0.25, 0.02 * i, 0), "paint#a8733a@0.2", 7) for i in range(3)]
    elif roast == "jug": [m.lathe([(0.06, 0), (0.1, 0.1), (0.05, 0.22), (0.07, 0.27), (0.0, 0.22)], (u, 0.03, 0), "clayTile#8a5438@0.4", 8) for u in (-0.12, 0.16)]
    elif roast == "fruit": m.lathe([(0.07, 0), (0.05, 0.05), (0.2, 0.12), (0.0, 0.08)], (0, 0, 0), BRASS, 10); [m.lathe([(0.0, 0.08), (0.05, 0.13), (0.0, 0.18)], (0.1 * math.cos(k * 1.6), 0.1 * math.sin(k * 1.6), 0.0), ("paint#a02a1e@0.1", "paint#c98a2a@0.1", "paint#6d7d3a@0.1")[k % 3], 6) for k in range(5)]
    return m


def tray(m, at, right, up, w, h, tone="steel#b4b8b9@0.22", bend=0.05):
    """A steel serving tray: a flat plate with a raised rim and its three compartments still in it."""
    from kit import cross
    n = cross(right, up); at_ = lambda u, v, d: add(add(add(at, mul(right, u)), mul(up, v)), mul(n, d)); a, b = w / 2, h / 2; m.quad(at_(-a, -b, 0), at_(a, -b, 0), at_(a, b, 0), at_(-a, b, 0), tone, n); m.quad(at_(-a, -b, -0.004), at_(a, -b, -0.004), at_(a, b, -0.004), at_(-a, b, -0.004), "steel#6f7274@0.4", mul(n, -1))
    for (u0, v0), (u1, v1) in (((-a, -b), (a, -b)), ((a, -b), (a, b)), ((a, b), (-a, b)), ((-a, b), (-a, -b))): m.beam(at_(u0, v0, 0.008), at_(u1, v1, 0.008), 0.018, 0.02, "steel#cfd2d3@0.12", up=n, caps=False)
    for (u0, v0), (u1, v1) in (((-a, b * 0.1), (a, b * 0.1)), ((0, b * 0.1), (0, b))): m.beam(at_(u0, v0, 0.003), at_(u1, v1, 0.003), 0.014, 0.008, "steel#8f9395@0.25", up=n, caps=False)
    for u, v in ((-a + 0.03, -b + 0.03), (a - 0.03, -b + 0.03), (a - 0.03, b - 0.03), (-a + 0.03, b - 0.03)): m.quad(at_(u - 0.011, v - 0.011, 0.02), at_(u + 0.011, v - 0.011, 0.02), at_(u + 0.011, v + 0.011, 0.02), at_(u - 0.011, v + 0.011, 0.02), BRASS, n)


def horse(g, crew, x, y, z, st, turn):
    """The one thing nobody else has: a barding for the captain's horse, riveted from the dining hall's own trays, fitted on a horse of planks."""
    m = crew.thing("trayhorse", x, y, z, 2.3, 0.8, 1.75, st, turn, build="woodDoor"); W1, W2 = "lumber#a88658@0.3", "planks#7a573a@0.35"
    ring = lambda u, zz, q, k: [(u, q * math.cos(t), zz + k * math.sin(t)) for t in [i * math.pi / 4 for i in range(9)]]; body = [ring(u, zz, q, k) for u, zz, q, k in ((-0.85, 1.2, 0.2, 0.22), (-0.65, 1.2, 0.29, 0.31), (-0.1, 1.17, 0.31, 0.32), (0.45, 1.2, 0.29, 0.33), (0.7, 1.26, 0.2, 0.26))]
    for i, (q0, q1) in enumerate(zip(body, body[1:])):
        for k in range(8): m.quad(q0[k], q1[k], q1[k + 1], q0[k + 1], (W1, W2)[k % 2], (0, math.cos((k + 0.5) * math.pi / 4), math.sin((k + 0.5) * math.pi / 4)))
    m.face(body[0][:8], W2, (-1, 0, 0)); m.face(body[-1][:8], W2, (1, 0, 0))
    for u, s in ((-0.62, 1), (-0.62, -1), (0.48, 1), (0.48, -1)): m.beam((u, s * 0.2, 1.05), (u + (0.06 if u < 0 else -0.02), s * 0.27, 0.0), 0.11, 0.09, W2, up=(1, 0, 0)); m.box((u - 0.12, s * 0.27 - 0.07, 0), (u + 0.14, s * 0.27 + 0.07, 0.05), W1)
    m.beam((0.55, 0, 1.3), (1.0, 0, 1.92), 0.24, 0.36, W1, up=(0, 1, 0)); m.beam((0.93, 0, 1.92), (1.35, 0, 1.66), 0.2, 0.22, W1, up=(0, 1, 0)); [m.face([(0.9, s * 0.05, 2.0), (0.97, s * 0.1, 2.0), (0.93, s * 0.08, 2.14)], W2, (o, 0, 0)) for s in (-1, 1) for o in (-1, 1)]; m.beam((-0.84, 0, 1.3), (-1.08, 0, 0.75), 0.07, 0.07, "canvas#4b3828@0.5", up=(0, 1, 0))
    for s in (-1, 1):  # flanks and croup, overlapping like roof tiles; the last ones are still missing on one side
        for i in range(5):
            for j in range(3):
                if s < 0 and (i, j) in ((0, 2), (1, 2), (0, 1)): continue
                u, v = -0.66 + i * 0.33, 1.36 - j * 0.24; q = (0.24, 0.36, 0.4)[j]; lean = (0.75, 0.2, -0.05)[j]; l = math.hypot(1, lean); tray(m, (u + (j % 2) * 0.04, s * (q + 0.004 * i), v), (-s * 1.0, 0, 0), (0, -s * lean / l, 1 / l), 0.36, 0.27)
        for i in range(3): u, zz = 0.68 + i * 0.12, 1.42 + i * 0.17; tray(m, (u, s * 0.17, zz), (-s * 0.59, 0, -s * 0.81) if s > 0 else (0.59, 0, 0.81), (-0.81 * 1, 0, 0.59), 0.25, 0.3)
    for j in range(3): tray(m, (0.83 - 0.02 * j, 0, 1.3 - j * 0.2), (0, 1, 0), (-0.1, 0, 0.995), 0.44, 0.26)
    d = math.hypot(0.42, 0.26); tray(m, (1.19, 0, 1.9), (0, 1, 0), (-0.42 / d, 0, 0.26 / d), 0.2, 0.36, bend=0); m.lathe([(0.05, 0.0), (0.02, 0.06), (0.0, 0.22)], (1.02, 0, 2.0), BRASS, 6); [m.beam((1.0, 0, 2.02), (0.8 - i * 0.05, (i - 1.5) * 0.06, 2.42 - abs(i - 1.5) * 0.05), 0.03, 0.012, "canvas#8e2430@0.15") for i in range(4)]
    m.box((-0.28, -0.3, 1.49), (0.24, 0.3, 1.55), LEATHER); m.box((-0.3, -0.2, 1.55), (-0.22, 0.2, 1.72), LEATHER); m.box((0.18, -0.1, 1.55), (0.24, 0.1, 1.68), LEATHER); return m


def lab_light(crew, x, y, z, st, turn, circuit="workshop", candela=900):
    """A work light on three legs, with the cold white of the laboratories."""
    m = crew.thing("worklight", x, y, z, 0.5, 0.5, 1.9, st, turn, kind="column", build="steelColumn"); [m.beam((0, 0, 0.7), (0.34 * math.cos(a), 0.34 * math.sin(a), 0), 0.025, 0.025, "paint#c9a02a@0.35", up=(-math.sin(a), math.cos(a), 0), caps=False) for a in (0.5, 2.6, 4.7)]; m.tube((0, 0, 0.5), (0, 0, 1.75), 0.018, INOX2, 6)
    for s in (-1, 1): m.box((s * 0.18 - 0.14, -0.05, 1.68), (s * 0.18 + 0.14, 0.03, 1.9), DARK, "y+"); m.upright([(s * 0.18 - 0.12, 1.7), (s * 0.18 + 0.12, 1.7), (s * 0.18 + 0.12, 1.88), (s * 0.18 - 0.12, 1.88)], 0.032, "paint#dcecff@0!1.0")
    a = turn; crew.lamp(x - 0.35 * math.sin(a), y + 0.35 * math.cos(a), z + 1.8, "#cfe3ff", candela, 10, circuit); return m


def bale(crew, x, y, z, st, turn=0.0): m = crew.thing("bale", x, y, z, 1.1, 0.5, 0.45, st, turn, build="woodPost"); m.box((-0.55, -0.25, 0), (0.55, 0.25, 0.45), "canvas#b79a55@0.45", "z-"); [m.box((u - 0.01, -0.255, 0), (u + 0.01, 0.255, 0.455), "paint#7b3b22@0.3", "z-") for u in (-0.25, 0.25)]


def mess(g):
    b, F, U, C, M, crew, kit, s = (g[k] for k in ("b", "F", "U", "C", "M", "CREW", "kit", "s")); r = crew.rnd; YH, POSTS = g["YH"], g["POSTS"]; name = lambda i: f"mess.{i}"
    # The long table, laid for the evening. The captain sits at the west end under the king's cloth.
    for i, x in enumerate(g["LONG"]): feast(g, crew, x, YH, F + 0.75, 2, 2.5, 1.0, 3, ("boar", "bread", "jug", "fruit", "boar", "jug", "bread", "fruit", "boar")[i], g["LAID"][i])
    m = crew.thing("highseat", -11.75, YH, F, 0.8, 0.8, 1.9, 2, -HP); m.box((-0.36, -0.36, 0.38), (0.36, 0.34, 0.5), OLDWOOD); m.box((-0.33, -0.3, 0.5), (0.33, 0.32, 0.58), LEATHER, "z-"); m.box((-0.38, -0.4, 0), (0.38, -0.32, 1.75), OLDWOOD, "z-"); m.box((-0.28, -0.32, 0.62), (0.28, -0.305, 1.55), LEATHER, "y-"); [m.box((s_ * 0.34 - 0.04, -0.34, 0), (s_ * 0.34 + 0.04, 0.34, 0.8), OLDWOOD, "z-") for s_ in (-1, 1)]; m.lathe([(0.0, 1.72), (0.1, 1.8), (0.0, 1.98)], (0, -0.36, 0), BRASS, 7)
    for i in (1, 2, 3, 4): P.cloth(kit, name(f"cloth{i}"), (POSTS[i], YH - 1.9, 7.35), 1.2, 1.55, HP, f"truss.{i}", 3, True, i)
    # The armourer in the east end: forge, anvil, the horse of planks, a bench of cut trays, cold light on it.
    P.forge(crew, 16.75, 10.9, F, 2, HP, 2.0); horse(g, crew, 14.7, 14.35, F, 2, math.pi); lab_light(crew, 14.0, 15.75, F, 2, math.pi + 0.2); lab_light(crew, 16.6, 15.2, F, 2, HP + 0.4, candela=700)
    m = crew.on(15.1, 11.0, F); [m.box((u, v, w_), (u + 0.018, v + 0.018, w_ + 0.03), "paint#ffd27a@0!1.0") for u, v, w_ in [(0.5 * math.cos(k * 2.4) * (k / 22), 0.5 * math.sin(k * 2.4) * (k / 22), 0.88 + 0.5 * math.sin(k * 0.9) ** 2 * (1 - k / 30)) for k in range(22)]]; crew.lamp(15.1, 11.0, F + 1.2, "#ffb45a", 220, 6, "occupied", flicker=0.6)
    m = P.table(crew, 17.45, 15.85, F, 1.6, 0.7, 2, math.pi, OLDWOOD, OLDWOOD, 0.85, style="legs"); [tray(m, (-0.5 + i * 0.36, 0.05 - 0.03 * i, 0.87 + 0.012 * i), (math.cos(i), math.sin(i), 0), (-math.sin(i), math.cos(i), 0), 0.36, 0.27) for i in range(4)]; m.beam((0.45, -0.2, 0.88), (0.7, -0.02, 0.88), 0.03, 0.02, FORGED); m.lathe([(0.06, 0.85), (0.07, 0.95), (0.0, 0.9)], (0.6, 0.2, 0), INOX2, 8)
    m = crew.on(13.05, 14.2, F); [m.box((-0.18 + 0.01 * (i % 3), -0.14, i * 0.022), (0.18 + 0.01 * (i % 3), 0.14, i * 0.022 + 0.012), INOX, "z-") for i in range(12)]
    P.arms(crew, 12.75, g["YP"] - 0.35, F, 2, math.pi, 9, 2.2); [P.shield(b.on(x, 5.3, F), (x, 5.17, F + 1.55), (-1, 0, 0), (0, 0, 1)) for x in (-12.6, 14.95)]
    for x, y in ((-12.7, 15.7 + 0.6), (12.95, 10.9)): P.fire_basket(crew, x, y, F, 2)
    # Servery: ale on the counter, a cook's axe in the block.
    for i, x in enumerate((-1.0, 0.2)): m = crew.thing("keg", x, 0.62, F + 0.92, 0.6, 0.5, 0.55, 2, HP, kind="rail", build="woodDoor", supports="counter.1"); m.tube((0, -0.36, 0.28), (0, 0.36, 0.28), 0.25, "planks#7a573a@0.35", 11); [m.tube((0, v - 0.02, 0.28), (0, v + 0.02, 0.28), 0.262, FORGED, 11, caps=False) for v in (-0.25, 0.25)]; m.tube((0, -0.36, 0.12), (0, -0.46, 0.12), 0.02, BRASS, 5); m.box((-0.25, -0.25, 0), (0.25, 0.25, 0.08), OLDWOOD)
    m = b.on(5.4, 2.0, F); [P.barrel(b.on(x, y, F), x, y, F) for x, y in ((-2.95, 2.35),)]
    # Kitchen: a cauldron on the floor fire, venison over the table.
    m = crew.thing("cauldron", 4.6, -16.2, F, 0.9, 0.9, 1.1, 2, build="steelColumn"); [m.beam((0.42 * math.cos(a), 0.42 * math.sin(a), 0), (0.0, 0.0, 1.75), 0.04, 0.04, FORGED, up=(-math.sin(a), math.cos(a), 0)) for a in (0.4, 2.5, 4.6)]; m.lathe([(0.0, 0.32), (0.24, 0.38), (0.33, 0.6), (0.28, 0.82), (0.31, 0.86)], (0, 0, 0), FORGED, 12); m.lathe([(0.29, 0.78), (0.0, 0.78)], (0, 0, 0), "paint#7a4a26@0.2", 12); m.lathe([(0.0, 0.02), (0.3, 0.05), (0.12, 0.2), (0.0, 0.26)], (0, 0, 0), EMBER, 7); m.beam((0, 0, 1.75), (0, 0, 0.85), 0.02, 0.02, FORGED, up=(1, 0, 0)); crew.lamp(4.6, -16.2, F + 1.15, "#ff9a4a", 200, 7, "occupied", flicker=0.3)
    for i in range(3): P.crate(b.on(2.6, -14.0, F), 2.3 + i * 0.66, -13.9, F, fill=("paint#6d7d3a@0.2", "paint#cbb88a@0.2", "paint#a05a2a@0.2")[i])
    # Upstairs: the campaign on the map table, orders on the wall.
    m = crew.thing("campaign", 4.35, 20.95, U + 0.75, 2.0, 0.95, 0.05, 3, HP, kind="rail", build="woodDoor", supports=g["MAP"]); m.face([(-0.95, -0.44, 0.006), (0.95, -0.44, 0.006), (0.95, 0.44, 0.006), (-0.95, 0.44, 0.006)], "canvas#d6c394@0.35", (0, 0, 1)); [m.beam((-0.9 + i * 0.3, -0.1 + 0.16 * math.sin(i * 1.1), 0.008), (-0.6 + i * 0.3, -0.1 + 0.16 * math.sin((i + 1) * 1.1), 0.008), 0.05, 0.002, "paint#4e7f94@0.15", caps=False) for i in range(6)]
    for i in range(14): u, v = -0.8 + (i * 0.618 % 1) * 1.6, -0.36 + (i * 0.37 % 1) * 0.72; m.box((u - 0.025, v - 0.025, 0.008), (u + 0.025, v + 0.025, 0.05 + 0.03 * (i % 3)), ("paint#8e2430@0.1", "paint#33506a@0.1", "planks#7a573a@0.2")[i % 3], "z-")
    P.candles(m, 0.78, 0.3, 0.006, 3, 4, 0.08)
    # Cellar: the king's wine, powder far from the boilers, straw beds and hay for the horses.
    for i, (x, y) in enumerate(((-2.1, -16.4), (-2.1, -17.4), (-1.1, -16.5))): m = crew.thing("cask", x, y, C, 0.75, 0.75, 1.0, 0, build="woodDoor"); P.barrel(m, 0, 0, 0, 1.0, 0.36)
    for x, y, t in ((4.9, -11.6, 0.1), (4.7, -7.0, HP), (3.9, -6.6, 0.0)): bale(crew, x, y, C, 0, t)
    P.fire_basket(crew, 1.0, -18.9, C, 0)
    # Mezzanine east: helmets out of colanders, under cold light.
    m = P.table(crew, 11.4, -18.3, M, 2.2, 0.8, 1, 0, OLDWOOD, OLDWOOD, 0.85, style="legs")
    for i in range(6): u, v = -0.85 + i * 0.33, 0.12 * (-1) ** i; m.lathe([(0.15, 0.86), (0.155, 0.93), (0.12, 1.02), (0.0, 1.07)], (u, v, 0), INOX, 10); m.box((u - 0.012, v + 0.13, 0.8 + 0.06), (u + 0.012, v + 0.165, 0.99), BRASS)
    lab_light(crew, 12.9, -17.4, M, 1, math.pi - 0.6); lab_light(crew, 9.7, -19.4, M, 1, -0.6, candela=600); P.shield(b.on(11, -18, M), (12.2, -18.3, M + 0.87), (1, 0, 0), (0, 1, 0), 0.34)
    # Outside: the king's cloth on the balcony, fire at the foot of the steps.
    rails = [p.name for p in kit.panels if p.kind == "rail" and abs(p.center[1] - 25.3) < 0.4 and p.center[2] > U]
    for i, x in enumerate((0.0, 3.91, 7.8)): P.cloth(kit, name(f"front{i}"), (x, 25.62, U + 0.95), 1.5, 2.3 if i != 1 else 1.0, 0.0, min(rails, key=lambda n: abs(panel(g, n).center[0] - x)), 4, seed=20 + i)
