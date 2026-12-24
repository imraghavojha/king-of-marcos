"""Education Building. python3 tools/city/heroes/landmark-education/model.py

Local axes: x along the long side, y downhill toward E. Woods Street, z up from the origin in hero.json. Four levels on a slope:
the lowest opens to the south, the third to the lawn on the north, the fourth only looks at the sky.
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "science-kit"), str(HERE), str(HERE.parent / "landmark-commons")]
from lab import *  # noqa: E402,F403
import lab  # noqa: E402
sys.path.remove(str(HERE)); sys.path.insert(0, str(HERE))
import pieces as P  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
from inside import Looks  # noqa: E402

BRICK, BRICK2, CONC, CAP = "brickTan#cdbb98@0.3", "brickTan#bfab87@0.35", "concrete#cfc5b1@0.35", "stucco#e2d8c2@0.3"
FRAME, RED, DARK, GLASSY = "paint#1f2022@0.1", "membrane#a4574c@0.4", "paint#1b1b1c@0.25", "glass#39434a!1"
WALL = "paint#e7e2d4@0.1"; IR = {"top": "steel#2c2d2f@0.3", "bars": "steel#2c2d2f@0.35", "steel": True}
b.looks = LOOK = Looks(WALL, "planks#a87c50@0.12", "planks#7c5a3b@0.12", "paint#6f5a45@0.12", "planks#a9825a@0.1", None)
BLOCKY = Looks("block#d8d0bd@0.15", "block#a9a07f@0.2", "paint#4e5a62@0.15", "paint#4e5a62@0.15", "paint#c98f3a@0.12", None); KIDS = Looks("paint#efe3bd@0.1", "paint#e3b867@0.12", "paint#5b8a8a@0.12", "paint#c98f3a@0.12", "paint#5b8a8a@0.12", None); QUIET = Looks("paint#d5dad6@0.1", "paint#7f938a@0.15", "paint#3f5663@0.12", "paint#3f5663@0.12", "paint#3f5663@0.12", None); BOOKS = Looks("paint#ece4d2@0.08", None, None, "planks#6d4d33@0.12", "planks#7d5a3c@0.12", "planks#6d4d33@0.12")
for q in (LOOK, BLOCKY, KIDS, QUIET): q.base = None
halls.WHITEWALL = WALL
L, F1, F2, F3, RA, TOPA, TOPB, TOPD, PENT = -4.6, -0.2, 4.2, 8.6, 13.0, 13.5, 8.95, 4.95, 15.9
XW, XA, XE = -33.3, -5.896, 37.086  # west end, west face of the upper block, east face
YU, YD, YS, YR = -18.233, 12.554, 20.35, 21.65  # uphill face, south face of the low wing, set-back wall, face of the upper block
ground = json.loads((HERE / "ground.json").read_text())


def raw(x, y):
    g, st, r = ground["rows"], ground["step"], ground["reach"]; u, v = (x + r) / st, (y + r) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


box = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
CUTS = [(box(-32.9, 3.0, 36.6, 12.1), L - 0.2), (box(0.5, 3.4, 36.6, 19.9), L - 0.2), (box(17.0, 0.5, 36.6, 3.6), L - 0.2), (box(-32.9, -3.0, -24.4, 3.6), L - 0.2),  # lowest level
        (box(-33.2, -17.8, 16.2, 3.6), F1 - 0.2), (box(13.8, -28.6, 16.2, -17.6), F2 - 0.2),  # the wings in the hill, the passage to the north
        (box(-5.6, 12.9, 9.0, 25.0), L - 0.08), (box(-37.0, -4.5, -33.0, 5.0), L - 0.1), (box(36.6, 3.2, 39.8, 6.6), F1 - 0.12), (box(-31.0, -22.7, 13.1, -17.8), F2 - 0.1)]  # forecourt, west porch, east door, the strip with the bicycles


def inside_of(p, ring):
    odd = False
    for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
        if (y0 > p[1]) != (y1 > p[1]) and p[0] < (x1 - x0) * (p[1] - y0) / (y1 - y0) + x0: odd = not odd
    return odd


def land(x, y):
    g = raw(x, y)
    for ring, top in CUTS:
        if inside_of((x, y), ring): g = min(g, top)
    return g


CREW = P.Crew(h, 68)
import outside  # noqa: E402

# ---- Openings: a dark ribbon, a slit, doors.
rib = lambda w=3.6, sill=0.95, hh=0.95, cols=3, **m: dict(w=w, h=hh, sill=sill, cols=cols, rows=1, frame=FRAME, deep=0.26, reveal=BRICK2, **m)
slit = dict(w=0.55, h=2.4, sill=0.7, cols=1, rows=2, frame=FRAME, deep=0.3, reveal=BRICK2)
door = lambda w=1.4, hh=2.3, **m: dict(w=w, h=hh, door=True, cols=1 if w < 1.7 else 2, rows=1, frame=FRAME, deep=0.24, reveal=BRICK2, pane="clear", **m)
fit = lambda n, marks, looks: [(p, q, o) for (p, q), o in zip(zip([0.0, *marks], [*marks, n]), looks)]
blank = lambda k, n: lab.even(n, 4.4)
mk = lambda levels, top, first=0, wall=BRICK: Shell(h, levels, top, wall, 0.42, "limestone", first=first)
UP, LA, LD, LB, LV, LK = mk([F2, F3], TOPA, 2), mk([L, F1], F2 - 0.3), mk([L, F1], TOPD), mk([F1, F2], TOPB), mk([L, F1, F2], TOPB), mk([F2], 9.0)
for sh in (UP, LA, LD, LB, LV, LK): sh.bay = (lambda plain: lambda f, k, i, s0, s1, lo, hi, o, *r: outside.bay(plain, f, k, i, s0, s1, lo, hi, o, *r))(sh.bay)

# ---- Outer walls, clockwise: outdoors on the left. First the two blank floors that hang over, then what stands back under them.
n_ = (XE - XA) / 10
UP.run("us", (XA, YR), (XE, YR), (0, 1), lambda k, n: lab.even(n, n_, rib()) if k == 0 else lab.even(n, n_), (1, 1), foot=F2 - 0.3)
UP.run("ue", (XE, YR), (XE, 0), (0, 1), lambda k, n: fit(n, [4.4, 8.8, 13.2, 17.4], [None, slit, None, None, slit] if k == 0 else [None] * 5), (1, 1), foot=F2 - 0.3)
UP.run("un", (XE, 0), (16.585, 0), (0, 1), lambda k, n: fit(n, [5.1, 10.2, 15.3], [None, rib(1.6, 1.5, 0.7, 2), None, None] if k == 0 else [None] * 4), (1, 0), foot=F2 - 0.3)
UP.run("uo", (16.585, 0), (XA, 0), (1,), blank, (0, 1), foot=F3)
UP.run("uw", (XA, 0), (XA, YR), (1,), blank, (1, 1)); UP.run("ux", (XA, 3.4), (XA, YR), (0,), lambda k, n: fit(n, [3.2, 7.6, 11.0, 14.6], [door(1.4), None, None, rib(2.6), None]), (0, 1), foot=F2 - 0.3)
LA.run("ls", (0, YS), (XE, YS), (0, 1), lambda k, n: fit(n, [4.6, 8.6, 13.4, 18.2, 23.0, 27.6, 32.2], [door(1.9, 2.4, at=2.4), None, rib(4.0, 2.1, 1.3, 4), rib(4.0, 2.1, 1.3, 4), None, rib(3.6, 2.2, 1.1), None, None]) if k == 0 else lab.even(n, 4.6, rib(3.9, 2.75, 1.0)), (1, 1), foot=-6.4)
LA.run("le", (XE, YS), (XE, 0), (0, 1), lambda k, n: fit(n, [4.6, 9.2, 13.8, 17.3], [None] * 5 if k == 0 else [None, slit, None, door(1.6, at=15.55), None]), (1, 1), foot=-6.0)
LA.run("ln", (XE, 0), (16.585, 0), (0, 1), blank, (1, 0), foot=-6.0)
LA.run("lw", (0, YD), (0, YS), (0, 1), lambda k, n: fit(n, [2.2, 5.0], [None] * 3 if k == 0 else [door(1.4, at=1.15), None, None]), (0, 1), foot=-6.8)
LA.run("dx", (XA, YD), (0, YD), (0, 1), lambda k, n: [(0, n, None)], foot=-7.4)
LD.run("ds", (XW, YD), (XA, YD), (0, 1), lambda k, n: fit(n, [3.4, 7.0, 11.6, 16.2, 21.0, 24.2], [None, door(1.4), rib(3.8, 2.0, 1.2), rib(3.8, 2.0, 1.2), None, rib(2.4, 2.0, 1.2, 2), None] if k == 0 else [None, rib(2.8, 2.2, 0.9, 2), rib(3.8, 2.2), rib(3.8, 2.2), rib(3.8, 2.2), None, None]), (1, 0), foot=-8.2)
LD.run("dw", (XW, 3.327), (XW, YD), (0, 1), lambda k, n: fit(n, [4.6], [None, None] if k == 0 else [None, slit]), (0, 1), foot=-8.2)
LV.run("vw", (XW, -4.8), (XW, 3.327), (0, 1, 2), lambda k, n: fit(n, [2.6, 6.0], [None, door(2.4, 2.5), None] if k == 0 else [None, door(1.4), None] if k == 1 else [None, rib(2.8), None]), (0, 0), foot=-6.4)
LB.run("bw", (-33.65, YU), (-33.65, -4.8), (0, 1), lambda k, n: fit(n, [4.4, 7.2, 10.0], [None, None, door(1.6), None] if k == 0 else [None] * 4), (1, 0), foot=-2.6)
LB.run("bn", (13.442, YU), (-33.65, YU), (0, 1), lambda k, n: fit(n, [4.6, 9.2, 13.8, 18.0, 21.0, 24.0, 28.6, 33.2, 37.8, 42.4], [None] * 11 if k == 0 else [rib(3.6, 1.5, 0.8), rib(3.6, 1.5, 0.8), rib(3.6, 1.5, 0.8), None, door(2.2, 2.5), door(2.2, 2.5)] + [None] * 5), (0, 1), foot=-1.2)
LB.run("bs", (XW, 3.327), (XA, 3.327), (1,), lambda k, n: fit(n, [4.6, 9.2, 12.4, 17.0, 21.4], [rib(3.6), rib(3.6), door(1.6), rib(3.6), None, None]), (0, 0), foot=F2 - 0.3)
LB.run("ce", (16.585, 0), (16.585, YU), (0, 1), lambda k, n: fit(n, [4.6, 9.2, 13.8], [None] * 4 if k == 0 else [None, rib(3.6, 1.7, 0.8), rib(3.6, 1.7, 0.8), None]), (0, 0), foot=-1.2)
LK.run("lk", (16.585, YU), (16.585, -28.9), (0,), lambda k, n: fit(n, [4.0, 8.0], [rib(2.8, 1.9, 0.8), None, dict(door(1.4, 2.15, at=9.4), sill=2.0)]), (0, 1), foot=0.4)
LK.run("ll", (16.585, -28.9), (13.44, -28.9), (0,), lambda k, n: [(0, n, None)], (1, 1), foot=0.4); LK.run("lj", (13.44, -28.9), (13.44, YU), (0,), lambda k, n: blank(k, n), (1, 0), foot=0.4)

# ---- Stairs, then floors round their wells.
S1, S2 = lab.Frame(2.1, 6.35, 0), lab.Frame(24.2, 1.92, math.pi / 2); w1 = well(0, 0, 0, 4.4); H1 = (S1.x + w1[0], S1.y + w1[1], S1.x + w1[2], S1.y + w1[3]) if hasattr(S1, "x") else None
hole = lambda F: (lambda c: (min(p[0] for p in c), min(p[1] for p in c), max(p[0] for p in c), max(p[1] for p in c)))([F(w1[0], w1[1]), F(w1[2], w1[3])])
H1, H2, H3 = hole(S1), hole(S2), (-10.42, -3.9, -7.58, 3.0)
P_ = lambda name, q, z, t, build, st, over, under, **more: pieces(kit, b, name, box(*q), z, t, build, st, over, under, **more)
UND = "ceilingTile#dcd9cf@0.12"; VINYL, SLATE_, OAKF, CARPET, SCREED = "tileFloor#c9b98f@0.15", "tileFloor#8d9793@0.15", "woodFloor#a87c50@0.12", "carpet#5d6b6a@0.15", "concrete#a39c8c@0.3"
P_("g", (XW + 0.05, 3.4, 0.05, YD - 0.05), L, 0.4, "slab", 0, VINYL, None); P_("ga", (0.05, 3.4, XE - 0.05, YS - 0.05), L, 0.4, "slab", 0, VINYL, None); P_("gs", (16.64, 0.05, XE - 0.05, 3.4), L, 0.4, "slab", 0, SCREED, None); P_("gv", (XW + 0.02, -3.35, -24.0, 3.4), L, 0.4, "slab", 0, VINYL, None)
P_("h", (XW + 0.05, 3.4, 0.05, YD - 0.05), F1, 0.3, "slab", 1, SLATE_, UND); P_("ha", (0.05, 3.4, XE - 0.05, YS - 0.05), F1, 0.3, "slab", 1, SLATE_, UND, holes=[H1]); P_("hs", (16.64, 0.05, XE - 0.05, 3.4), F1, 0.3, "slab", 1, SCREED, UND, holes=[H2]); P_("hv", (XW + 0.02, -3.35, -24.0, 3.4), F1, 0.3, "slab", 1, SLATE_, UND)
P_("he", (-33.6, YU + 0.03, 16.54, -3.4), F1, 0.4, "slab", 0, SLATE_, None); P_("hf", (-24.0, -3.4, 16.54, 3.4), F1, 0.4, "slab", 0, SLATE_, None)
P_("ib", (-33.25, -3.4, -13.4, 3.28), F2, 0.3, "slab", 1, CARPET, UND); P_("ih", (-13.4, YU + 0.03, -4.5, 3.4), F2, 0.3, "slab", 1, OAKF, UND, holes=[H3]); P_("ic", (-4.56, YU + 0.03, 16.54, 3.4), F2, 0.3, "slab", 1, SCREED, UND)
P_("ia", (XA + 0.05, 3.4, XE - 0.05, YR - 0.05), F2, 0.3, "slab", 2, CARPET, UND, holes=[H1], edge=CONC, step=4.8); P_("is", (16.64, 0.05, XE - 0.05, 3.4), F2, 0.3, "slab", 2, SCREED, UND, holes=[H2])
P_("lkf", (13.5, -23.95, 16.52, YU + 0.03), F2, 3.8, "slab", 0, OAKF, None); P_("lkt", (13.5, -28.85, 16.54, -27.0), F2 + 2.0, 5.8, "slab", 0, OAKF, None)
P_("j", (XA + 0.05, 0.05, XE - 0.05, YR - 0.05), F3, 0.3, "slab", 3, OAKF, UND, holes=[H1, H2], step=4.8)
rf = dict(kind="roof", shown=True); P_("rd", (XW + 0.05, 3.28, XA + 0.05, YD - 0.05), F2, 0.3, "slab", 2, "gravelRoof#b9a894@0.35", UND, **rf); P_("rb", (-33.6, YU + 0.05, 16.54, 0.0), F3, 0.3, "steelDeck", 2, RED, UND, **rf); P_("rc", (-33.25, 0.0, XA, 3.28), F3, 0.3, "steelDeck", 2, RED, UND, **rf); P_("rl", (13.5, -28.85, 16.54, YU), 8.75, 0.25, "steelDeck", 1, RED, UND, **rf)
P_("ra", (XA + 0.05, 0.05, XE - 0.05, YR - 0.05), RA, 0.3, "steelDeck", 4, RED, UND, holes=[H2], step=4.8, **rf)
for k, (z0, z1) in enumerate(((L, F1), (F1, F2), (F2, F3))): switchback(h, f"sA{k}", S1, 0, 0, z0, z1, k, rail=IR)
for k, (z0, z1) in enumerate(((L, F1), (F1, F2), (F2, F3), (F3, RA + 0.02))): switchback(h, f"sB{k}", S2, 0, 0, z0, z1, k, rail=IR)
look = dict(tread="concrete#a9a294@0.25", riser="paint#8b8375@0.2", under="paint#d9d2c2@0.1", build="slab", rail=IR); b.stairs("sC", (-9.0, 2.95, F1), (-9.0, -3.9, F2), 2.7, 0, open_sides=(1, -1), **look); b.stairs("sL", (15.0, -23.95, F2), (15.0, -27.0, F2 + 2.0), 2.4, 0, **look)
# The rake of the lecture hall: solid steps from the platform up to the doors on the lawn side.
RAKE = [(-27.6 + 0.92 * i, F1 + 4.4 * (i + 1) / 15) for i in range(15)]
for i, (x, z) in enumerate(RAKE):
    x1 = x + 0.92 if i < 14 else -13.4
    for j in range(3): y0 = YU + 0.05 + 4.92 * j; kit.slab(f"rake.{i}{j}", x, y0, x1, min(y0 + 4.92, -3.45), z, z + 0.62, "concrete", 0, "carpet#6d4a3f@0.2" if i < 14 else OAKF, None, edge="planks#8a6240@0.2")
    b.floors.append((x, YU, x1, -3.4, z, kit.panels[-2]))

# ---- What carries.
COLS = []


def column(name, x, y, z0, z1, st, w=0.42, look="concrete#c3bbaa@0.25", inside=True, **more):
    p = kit.panel(name, "column", "concrete", (x, y, (z0 + z1) / 2), 0, 0, (w, z1 - z0, w), st, **more); p.mesh((x, y, 0), inside).box((-w / 2, -w / 2, z0), (w / 2, w / 2, z1), look, "z- z+"); COLS.append((name, x, y, z1)); return p


AX, DX, CX = [-0.0, 7.6, 15.2, 22.8, 30.4], [-28.0, -20.5, -13.2], [2.5, 9.5]
for i, x in enumerate(AX):
    for j, y in enumerate((6.0, 12.6)):
        for k, (z0, z1) in enumerate(((L, F1), (F1, F2), (F2, F3), (F3, RA))): column(f"c{k}a{i}{j}", x, y, z0, z1 - 0.3, k)
for i, x in enumerate(DX):
    for j, y in enumerate((3.45, 6.0)):
        for k, (z0, z1) in enumerate(((L, F1), (F1, F2), (F2, F3))[:2 if j else 3]): (k == 0 and j == 0 and x > -24) or column(f"c{k}d{i}{j}", x, y, z0 if not (k == 1 and j == 0 and x > -24) else F1, z1 - 0.3, k if not (j == 0 and x > -24) else k - 1)
for i, x in enumerate((-13.4, -4.5, *CX)):
    for j, y in enumerate((-15.3, -9.3, -3.4)):
        for k, (z0, z1) in enumerate(((F1, F2), (F2, F3))): (i == 0 and k == 0 and y < -4) or column(f"c{k + 1}c{i}{j}", x, y, z0, z1 - 0.3, k)
for i, x in enumerate((-27.0, -20.2)):
    for j, y in enumerate((-17.95, -3.4)): column(f"c2h{i}{j}", x, y, F1 if j == 0 else F2, F3 - 0.3, 0 if j == 0 else 1); j and column(f"c1h{i}{j}", x, y, F1, F2 - 0.3, 0)
outside.pier(globals())

# ---- Inner walls that shape the levels.
D = lambda at, wide=1.3, high=2.3, leaf="open", **m: dict(at=at, wide=wide, high=high, leaf=leaf, **{"panels": "slim", **m})
H = lambda z: z + 4.1


def wall(name, a, c, z, st, doors=(), look=BLOCKY, t=0.2, build="block", top=None, **m): b.partition(name, a, c, z, H(z) if top is None else top, st, list(doors), t, kind=m.pop("kind", "partition"), build=build, looks=look, **{"step": 5.0, **m})


OPEN = dict(leaf=None)
# Lowest level: the long corridor y 3.5..6, rooms on its south side, the porch hall in the west.
wall("k0n", (-24.0, 3.5), (16.5, 3.5), L, 0, kind="wall"); wall("k0v", (-24.0, -3.3), (-24.0, 3.5), L, 0, kind="wall"); wall("k0u", (-33.2, -3.3), (-24.0, -3.3), L, 0, kind="wall")
wall("k0s", (XW + 0.1, 6.0), (0.35, 6.0), L, 0, [D(4.0, 1.4), D(16.6, 1.4), D(22.8, 1.4), D(30.6, 1.3)], KIDS); wall("k0t", (3.75, 6.0), (XE - 0.1, 6.0), L, 0, [D(1.9, 1.8, **OPEN), D(8.2, 1.4), D(16.6, 1.4), D(21.2, 1.2), D(29.4, 1.4)], KIDS)
wall("k0p", (16.7, 3.5), (XE - 0.1, 3.5), L, 0, [D(1.2, 1.3), D(8.6, 1.9, **OPEN), D(13.0, 1.2), D(18.0, 1.2)])
# First level over it: the same corridor, seventy metres long, classrooms south, rooms without a window north.
wall("k1s", (XW + 0.1, 6.0), (0.35, 6.0), F1, 1, [D(3.4, 1.4), D(10.0, 1.4), D(17.2, 1.4), D(24.4, 1.4)]); wall("k1t", (3.75, 6.0), (XE - 0.1, 6.0), F1, 1, [D(2.0, 1.4), D(8.4, 1.4), D(16.6, 1.4), D(22.0, 1.4), D(30.2, 1.4)])
wall("k1p", (16.7, 3.5), (XE - 0.1, 3.5), F1, 1, [D(1.2, 1.3), D(8.6, 1.9, **OPEN), D(13.0, 1.2), D(18.0, 1.2)]); wall("k1n", (-24.0, 3.5), (16.5, 3.5), F1, 0, [D(4.4, 1.4), D(15.0, 3.2, 2.6, **OPEN), D(20.6, 1.9, **OPEN), D(25.4, 1.2), D(30.9, 1.2), D(37.0, 1.3)], QUIET)
# Third level: entrance hall from the lawn, corridor of the upper block, hall of tables.
wall("k2n", (-2.5, 3.5), (16.5, 3.5), F2, 2, [D(2.1, 1.6), D(14.1, 1.6)]); wall("k2x", (-4.5, -0.6), (-2.5, -0.6), F2, 1); wall("k2y", (-2.5, -0.6), (-2.5, 3.4), F2, 1); wall("k2p", (16.7, 3.5), (XE - 0.1, 3.5), F2, 2, [D(1.2, 1.3), D(8.6, 1.9, **OPEN), D(13.0, 1.2), D(18.0, 1.2)]); wall("k2s", (3.75, 6.0), (XE - 0.1, 6.0), F2, 2, [D(1.9, 1.8, **OPEN), D(6.6, 1.2), D(13.6, 1.2), D(20.8, 1.2), D(27.9, 1.8, **OPEN)], QUIET)
wall("k2h", (-4.5, YU + 0.45), (-4.5, -0.6), F2, 1, [D(1.3, 1.8, **OPEN), D(7.0, 1.9), D(16.0, 1.4)]); wall("k2w", (-13.4, YU + 0.45), (-13.4, 3.2), F2, 1, [D(2.6, 1.5), D(11.6, 1.5), D(18.6, 1.5)], LOOK, kind="wall"); wall("k2l", (-33.2, -3.4), (-13.5, -3.4), F2, 1, look=LOOK, kind="wall"); wall("k1l", (-33.2, -3.4), (-13.5, -3.4), F1, 0, [D(2.9, 1.5)], LOOK, kind="wall"); wall("k2c", (-4.4, -15.3), (13.4, -15.3), F2, 1, [D(4.4, 1.6), D(12.6, 1.6)])
# Top level: glass and shelves instead of a corridor.
wall("k3p", (16.7, 3.5), (XE - 0.1, 3.5), F3, 3, [D(1.2, 1.3), D(8.6, 1.9, **OPEN), D(13.0, 1.2), D(18.0, 1.2)], BOOKS)

for k, (z, st) in enumerate(((L, 0), (F1, 0), (F2, 1), (F3, 3))): wall(f"kx{k}", (16.56, -0.44 if k < 3 else 0.05), (16.56, 3.42), z, st, look=LOOK, kind="wall")

# ---- Places.
W_, G_, O_, T_, U_ = "Ways in", "Lowest level", "First level", "Lawn level", "Top level and roofs"; pl = lambda grp, name, x, y, z, note="": kit.place(grp, name, (x, y, z), note)
for q in ((W_, "forecourt door", 2.4, 19.0, L, "under the overhang, beside the pier"), (W_, "west porch", -32.0, -0.5, L, "glass doors"), (W_, "garden door", -28.1, 11.4, L, "steps down to the garden"), (W_, "outside stair door", 1.2, 13.7, F1, "from the stair along the wall"), (W_, "stage door", -32.2, -9.6, F1, "level with the hill in the west"), (W_, "east door", 35.8, 4.8, F1, "end of the long corridor"), (W_, "main entrance", -7.3, -16.8, F2, "from the lawn and the bicycles"), (W_, "north passage", 15.0, -27.9, F2 + 2, "side door of the link"), (W_, "terrace door", -4.6, 5.0, F2, "from the flat roof of the low wing"), (W_, "balcony door", -32.2, -0.5, F1, "over the west porch"),
          (G_, "porch hall", -28, 0, L), (G_, "long corridor low", -10, 4.7, L), (G_, "model classroom", 15, 14.5, L, "tiny chairs, letters, a tent"), (G_, "behind the mirror", 25.2, 14.0, L, "sees the classroom"), (G_, "play room", 32, 14.5, L), (G_, "workshop", -28, 8.5, L), (G_, "music room", -14.5, 8.5, L), (G_, "forecourt lobby", 5.6, 16.5, L),
          (O_, "long corridor", 10, 4.7, F1, "seventy metres without daylight"), (O_, "lecture hall platform", -30.5, -8.0, F1), (O_, "interview room", -0.2, -1.5, F1, "the one-way mirror"), (O_, "watching room", 5.6, -1.5, F1, "the dark side of the glass"), (O_, "classroom", 9, 14.5, F1), (O_, "print shop", 30, 14.5, F1),
          (T_, "entrance hall", -9, -10.5, F2), (T_, "lecture hall top", -14.0, -7.0, F2), (T_, "hall of tables", 6, -6.0, F2), (T_, "lounge", -22, 0, F2), (T_, "offices", 12, 13.7, F2), (T_, "terrace on the low wing", -20, 8, F2),
          (U_, "curriculum library", 14, 14, F3), (U_, "reading room west", -2.0, 14, F3), (U_, "roof of the upper block", 10, 10, RA), (U_, "roof over the lawn wing", -20, -10, F3)): pl(*q)
if "--bare" not in sys.argv:
    import dress
    dress.build(globals())
outside.build(globals())
# Every level rests on the two nearest columns of one row: a column may go, a row may not.
for p in kit.panels:
    fam = p.name.split(".")[0]
    if fam not in ("h", "ha", "hs", "hv", "ib", "ih", "ic", "ia", "is", "j", "rd", "rb", "rc", "ra"): continue
    x, y = p.center[:2]; z = p.center[2]; near = [c for c in COLS if -0.2 < z - c[3] < 0.4]; row = min(near, key=lambda c: abs(c[2] - y) + 0.12 * abs(c[1] - x))[2]
    p.props["supports"] = ",".join(c[0] for c in sorted((c for c in near if abs(c[2] - row) < 0.1), key=lambda c: abs(c[1] - x))[:2])
P.beds(kit, s, raw, [((11.0, YS), (XE + 4.6, YS), L), ((XW, -10.7), (XW, -4.62), L), ((-31.0, YU), (XW, YU), F1), ((XW, -22.9), (XW, YU), F1), ((XW, YU), (XW, 3.0), L)])
P.dig(h, HERE, CUTS, raw)
P.clear(h, HERE, raw)
P.sills(h, UP, LA, LD, LB, LV, LK, PN)
P.far_away(h, UP, LA, LD, LB, LV, LK, PN, also=("ia.",))
h.finish()
