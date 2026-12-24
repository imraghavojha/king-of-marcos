"""Jones Dining. python3 tools/city/heroes/landmark-jones/model.py

Two low halls at an angle. The long one (axes x, y) holds the kitchen and the food court, y points to the road and its yard, four
metres lower. The other one is the arm, with its own frame `A(u, v)`: u runs along the pergola front from the bend to the
far end, v into the house. The floor lies 1.2 m over the bend, so the terrace hangs over the stream bed at one end and is cut
into the hill at the other. Outline, eave and ridge from the survey, the rest from the aerial picture, the brief or guessed: NOTES.md.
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
from pieces import sheet, ridge  # noqa: E402
from kit import Facade  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
from inside import Looks  # noqa: E402

RENDER, RENDER2, STONE, CAP = "stucco#dcc09a@0.35", "stucco#c9a57c@0.35", "concrete#d3c8ae@0.45", "stucco#e4dac2@0.35"
FRAME, STEEL, BOARD, TILE, WHITE = "paint#2a2320@0.15", "steel#4d3a2c@0.4", "planks#7d5a3c@0.35", "clayTile#ad5d3e@0.4", "membrane#e6e5df@0.3"
WALL, FLOOR, TILED, LOW, WOODEN = "paint#ebe4d4@0.1", "concrete#b9b2a4@0.2", "tileFloor#93897c@0.2", "concrete#8f9a8f@0.35", "woodFloor#a5764a@0.15"
IR = {"top": "steel#5a4636@0.35", "bars": "steel#4d3a2c@0.4", "steel": True}
b.looks = LOOK = Looks(WALL, None, None, "paint#4b3a2e@0.12", "planks#8a6544@0.1", "paint#2d2623@0.1")
PLAIN = Looks("paint#dfe1da@0.12", None, None, "paint#8b8f8a@0.15", "paint#5f7f86@0.15", "paint#55585a@0.15")
RAWL = Looks("block#b9b4a5@0.3", None, None, "paint#6a6d6c@0.2", "paint#6b5a3a@0.25", None)
halls.WHITEWALL = WALL
L, F, U, R, TOP = -3.1, 1.2, 4.2, 5.26, 5.55  # yard floor, main floor, loft, roof, top of the walls
XW, XS, XE, YN, YS, YC = -43.58, -2.0, 26.29, 9.38, 36.98, 20.0  # west wall, end of the lower storey, east wall, lawn side, yard side, back of the lower storey
ANG = math.atan2(-42.622, 17.331); A = lab.Frame(-1.074, 5.756, ANG); T = lambda u, v, turn=0.0: (*A(u, v), ANG + turn)
UE, UM, VD, V0 = 54.1, 46.0, 27.4, 0.9  # far end, start of the end block, depth, set-back of the end block
RU0, RU1, RV0, RV1, EAVE, TOPR = 9.4, 33.4, 16.5, 23.5, 7.35, 9.2  # the raised middle
ground = json.loads((HERE / "ground.json").read_text())


def raw(x, y):
    g, st, r = ground["rows"], ground["step"], ground["reach"]; u, v = (x + r) / st, (y + r) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


def inside_of(p, ring):
    odd = False
    for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
        if (y0 > p[1]) != (y1 > p[1]) and p[0] < (x1 - x0) * (p[1] - y0) / (y1 - y0) + x0: odd = not odd
    return odd


# The hill is cut in three places: the lower storey, the room at the far end and the terrace before it.
CUTS = [([(XW + 0.5, YC + 0.4), (XS - 0.4, YC + 0.4), (XS - 0.4, YS - 0.5), (XW + 0.5, YS - 0.5)], L - 0.2), ([A(24, 0.3), A(UE - 0.4, 0.3), A(UE - 0.4, VD - 1), A(24, VD - 1)], 0.9), ([A(22.8, -9.0), A(56.2, -9.0), A(56.2, 0.4), A(22.8, 0.4)], 1.1), ([A(13.5, -15.2), A(23, -15.2), A(23, -7.5), A(13.5, -7.5)], 1.65)]


def land(x, y):
    g = raw(x, y)
    for ring, top in CUTS:
        if inside_of((x, y), ring): g = min(g, top)
    return g


CREW = P.Crew(h, 23)
import outside  # noqa: E402

# ---- Openings.
tall = dict(w=1.75, h=3.35, sill=0.12, cols=2, rows=3, frame=FRAME, deep=0.24, reveal=RENDER2, pane="clear")
high = dict(w=2.2, h=1.0, sill=2.2, cols=3, rows=1, frame=FRAME, deep=0.2, reveal=RENDER2, shelf=CAP)
wide = dict(w=2.4, h=2.2, sill=0.9, cols=3, rows=2, frame=FRAME, deep=0.22, reveal=RENDER2, shelf=CAP)
small = dict(w=1.2, h=0.9, sill=1.9, cols=2, rows=1, frame=FRAME, deep=0.2, reveal=RENDER2, shelf=CAP)
door = lambda w=1.3, hh=2.35, look=FRAME, **m: dict(w=w, h=hh, door=True, cols=1 if w < 1.6 else 2, rows=1, frame=look, deep=0.2, reveal=RENDER2, **m)
roll = dict(w=2.8, h=3.0, door=True, build="rollDoor", solid="corrugated#a7a59c@0.4", cols=1, rows=1, frame="paint#3f4442@0.3", deep=0.2)
fit = lambda n, marks, looks: [(p, q, o) for (p, q), o in zip(zip([0.0, *marks], [*marks, n]), looks)]
ST_ = "studStucco"
main = Shell(h, [F], TOP, RENDER, 0.4, "limestone", first=0); low = Shell(h, [L, F], TOP, [STONE, RENDER], 0.45, "limestone", first=0)
outside.LAND = raw
for sh in (main, low): sh.bay = (lambda plain: lambda f, k, i, s0, s1, lo, hi, o, *r: outside.bay(plain, f, k, i, s0, s1, lo, hi, o, *r))(sh.bay)

# ---- Outer walls, clockwise from the west end of the yard side.
low.run("yd", (XW, YS), (XS, YS), (0, 1), lambda k, n: fit(n, [6.2, 12.6, 16.6, 20.6, 24.6, 28.2, 31.6, 34.6, 38.1], [None, None, None, roll, roll, roll, None, door(1.3, 2.3, "paint#4d5c58@0.25"), None, None]) if k == 0 else fit(n, [3.4, 6.8, 10.4, 14.0, 17.6, 21.2, 24.8, 28.4, 32.0, 35.6, 38.6], [small, None, small, small, None, high, high, high, None, small, small, None]), (1, 0), foot=-5.6)
main.run("ys", (XS, YS), (XE, YS), (0,), lambda k, n: even(n, 4.0, high), (0, 1), foot=-3.6)
main.run("ea", (XE, YS), A(5.42, VD), (0,), lambda k, n: fit(n, [2.6, 5.6, 8.6, 11.6, 14.4, 17.2, 20.0, 23.0], [None, door(1.9, 2.4), wide, wide, None, wide, wide, wide, None]), (1, 0), foot=-0.6)
main.run("ab", A(5.42, VD), A(UM, VD), (0,), lambda k, n: fit(n, [3.6, 7.2, 10.8, 14.4, 18.0, 21.6, 24.2, 27.8, 31.4, 35.0, 38.0], [None, wide, wide, wide, None, wide, door(1.9, 2.4), wide, None, wide, small, small]), (0, 1), foot=-0.3)
main.run("ac", A(UM, VD), A(UM, 26.4), (0,), lambda k, n: [(0, n, None)], (1, 0), foot=0.2)
main.run("eb", A(UM, 26.4), A(UE, 26.4), (0,), lambda k, n: fit(n, [4.0], [small, small]), (0, 1), foot=0.2)
main.run("ee", A(UE, 26.4), A(UE, V0), (0,), lambda k, n: fit(n, [2.4, 4.8, 9.6, 12.4, 15.2, 19.0, 22.2], [small, None, door(2.2, 2.5), wide, None, wide, wide, None]), (1, 1), foot=0.2)
main.run("ef", A(UE, V0), A(UM, V0), (0,), lambda k, n: fit(n, [3.0, 5.6], [tall, door(1.5, 2.4), None]), (1, 0), foot=0.2)
main.run("ed", A(UM, V0), A(UM, 0), (0,), lambda k, n: [(0, n, None)], (0, 1), foot=0.2)
NB = 16; pitch = UM / NB; DOORS = (4, 10)  # counted from the far end
main.run("fr", A(UM, 0), A(0, 0), (0,), lambda k, n: [(pitch * i, pitch * (i + 1), door(2.2, 3.35) if i in DOORS else tall) for i in range(NB)], (1, 1), foot=-0.9)
main.run("be", A(0, 0), (-1.082, YN), (0,), lambda k, n: [(0, n, None)], (1, 0), foot=-0.9)
main.run("ln", (-1.082, YN), (XW, YN), (0,), lambda k, n: fit(n, [2.6, 6.0, 9.6, 13.2, 16.8, 20.4, 24.0, 27.6, 31.2, 34.8, 38.6], [None, door(1.9, 2.4), None, high, high, None, high, high, None, high, high, None]), (0, 1), foot=-1.0)
low.run("wn", (XW, YN), (XW, YC), (1,), lambda k, n: fit(n, [3.2, 5.8, 8.6], [small, door(1.3), small, None]), (1, 0), foot=-2.2)
low.run("ws", (XW, YC), (XW, YS), (0, 1), lambda k, n: fit(n, [4.2, 8.4, 12.6], [None] * 4 if k == 0 else [small, None, small, small]), (0, 1), foot=-5.2)

# ---- Floors and roofs.
P_ = lambda name, ring, z, t, build, st, over, under, **more: pieces(kit, b, name, ring if len(ring) != 2 else [(ring[0][0], ring[0][1]), (ring[1][0], ring[0][1]), ring[1], (ring[0][0], ring[1][1])], z, t, build, st, over, under, **more)
SA, SB = (-5.6, 30.4), (-40.4, 30.4); WA, WB = (well(*q, L, F) for q in (SA, SB)); UND = "paint#cfcabb@0.2"
P_("l", [(XW + 0.05, YC + 0.05), (XS, YS - 0.05)], L, 0.45, "slab", 0, LOW, None)
P_("k", [(XW + 0.05, YC), (XS, YS - 0.05)], F, 0.3, "slab", 1, TILED, UND, holes=[WA, WB]); P_("kn", [(XW + 0.05, YN + 0.05), (XS, YC)], F, 0.8, "slab", 0, TILED, None)
P_("fc", [(XS, YN), (XE - 0.05, YS - 0.05)], F, 0.8, "slab", 0, FLOOR, None)
ARM = [(-1.05, YN), A(0.05, 0.05), A(UM, 0.05), A(UM, VD - 0.05), A(5.44, VD - 0.05), (XE - 0.05, YN)]; END = [A(UM, V0 + 0.05), A(UE - 0.05, V0 + 0.05), A(UE - 0.05, 26.35), A(UM, 26.35)]
P_("a", ARM, F, 0.8, "slab", 0, FLOOR, None); P_("e", END, F, 0.8, "slab", 0, "tileFloor#a08a6c@0.2", None, step=4.2)


def quad4(name, u0, v0, u1, v1, z, t, build, st, over, under, step=(4.6, 4.6), edge=None, **more):
    """A level in the arm's own frame, cut into rectangles that follow it."""
    nu, nv = max(1, round((u1 - u0) / step[0])), max(1, round((v1 - v0) / step[1])); du, dv = (u1 - u0) / nu, (v1 - v0) / nv; made = []
    for i in range(nu):
        for j in range(nv): u, v = u0 + du * i, v0 + dv * j; made.append(lab.slab4(kit, b, f"{name}.{i}{j}", [A(u, v), A(u + du, v), A(u + du, v + dv), A(u, v + dv)], z, t, build, st, over, under, edge, **more))
    return made


CEIL = "ceilingTile#e6e4dc@0.08"; roofs_ = dict(kind="roof", inside=False)
P_("rk", [(XW + 0.05, YN + 0.05), (XE - 0.05, YS - 0.05)], R, 0.3, "steelDeck", 2, WHITE, CEIL, kind="roof", shown=True)
P_("rw", [(-1.05, YN + 0.05), A(0.05, 0.05), A(5.44, 0.05), A(5.44, VD - 0.05), (XE - 0.05, YN + 0.05)], R, 0.3, "steelDeck", 2, WHITE, CEIL, kind="roof", shown=True)
rf = lambda n, *q, **m: quad4(n, *q, R, 0.3, "steelDeck", 2, WHITE, "planks#a5764a@0.12", **roofs_, **m)
rf("ra", 5.44, 0.05, UM - 0.05, RV0); rf("rb", 5.44, RV0, RU0, VD - 0.05, step=(4.6, 5.5)); rf("rc", RU0, RV1, RU1, VD - 0.05); rf("rd", RU1, RV0, UM - 0.05, VD - 0.05, step=(4.3, 5.5))

# ---- What carries: columns in both halls.
def column(name, x, y, z0, z1, st, w=0.4, turn=0.0, look="concrete#b5ad9d@0.25", build="concrete", **more):
    p = kit.panel(name, "column", build, (x, y, (z0 + z1) / 2), turn, 0, (w, z1 - z0, w), st, **more); p.mesh((x, y, 0), True).box((-w / 2, -w / 2, z0), (w / 2, w / 2, z1), look, "z- z+"); return p


COLX, COLY = [-36.6, -29.6, -22.6, -15.6, -8.6, 2.2, 8.6, 14.6, 20.6], [15.4, 21.4, 29.0]
for i, x in enumerate(COLX):
    for j, y in enumerate(COLY):
        if x < XS and j: column(f"cl{i}{j}", x, y, L, F - 0.3, 0); column(f"ck{i}{j}", x, y, F, R - 0.3, 1)
        else: column(f"ck{i}{j}", x, y, 0.3, R - 0.3, 0)
PEEL = "planks#a5764a@0.15"
UC = [RU0, 15.4, 21.4, 27.4, RU1, 39.8]
for i, u in enumerate([3.4, *UC]):
    for j, v in enumerate((8.4, RV0, RV1)):
        if i == 0 and j: continue
        column(f"ca{i}{j}", *A(u, v), 0.3, R - 0.3, 0, 0.36, ANG, PEEL)

# ---- The raised middle: glass over the flat roof, red tiles above it, a loft on one half and light on the other.
top_ = dict(w=3.6, h=1.35, sill=0.72, cols=4, rows=1, frame=FRAME, deep=0.14, pane="clear"); CV = Shell(h, [R - 0.3], EAVE, "boardBatten#6a4a34@0.3", 0.24, "studSiding", first=2); LD = 11.6  # the loft's door to the roof
posts_at = lambda u, v: min((p for p in kit.panels if p.name.startswith("ca")), key=lambda p: math.dist(p.center[:2], A(u, v))).name


def clere(name, a, c, looks, mitre):
    n0 = len(kit.panels); CV.run(name, A(*a), A(*c), (0,), looks, mitre)
    for p in kit.panels[n0:]:
        if p.kind == "wall": near = sorted((q for q in kit.panels if q.name.startswith("ca")), key=lambda q: math.dist(q.center[:2], p.center[:2])); p.props["supports"] = f"{near[0].name},{near[1].name}"


clere("cn", (RU0, RV1), (RU1, RV1), lambda k, n: fit(n, [6, 12, 18], [dict(door(1.3, 2.05), sill=0.31, at=LD - RU0), top_, top_, top_]), (1, 1)); clere("ce", (RU1, RV1), (RU1, RV0), lambda k, n: [(0, n, top_)], (1, 1)); clere("cs", (RU1, RV0), (RU0, RV0), lambda k, n: fit(n, [6, 12, 18], [top_] * 4), (1, 1)); clere("cw", (RU0, RV0), (RU0, RV1), lambda k, n: [(0, n, top_)], (1, 1))
e = 0.9; vm = (RV0 + RV1) / 2; slope_ = (TOPR - EAVE) / (vm - RV0); lo_ = EAVE - slope_ * e + 0.12; q4 = lambda u, v, z: (*A(u, v), z); hip = 3.2
RT = sheet(kit, "tr.s", [q4(RU1 + e, RV0 - e, lo_), q4(RU0 - e, RV0 - e, lo_), q4(RU0 + hip, vm, TOPR), q4(RU1 - hip, vm, TOPR)], 3, TILE, hang=0.7) + sheet(kit, "tr.n", [q4(RU0 - e, RV1 + e, lo_), q4(RU1 + e, RV1 + e, lo_), q4(RU1 - hip, vm, TOPR), q4(RU0 + hip, vm, TOPR)], 3, TILE, hang=0.7)
RT += sheet(kit, "tr.w", [q4(RU0 - e, RV0 - e, lo_), q4(RU0 - e, RV1 + e, lo_), q4(RU0 + hip, vm, TOPR)], 3, TILE, hang=0.7) + sheet(kit, "tr.e", [q4(RU1 + e, RV1 + e, lo_), q4(RU1 + e, RV0 - e, lo_), q4(RU1 - hip, vm, TOPR)], 3, TILE, hang=0.7)
ridge(kit, q4(RU0 + hip, vm, TOPR), q4(RU1 - hip, vm, TOPR), owners=RT)
for u, w in ((RU0 - e, RU0 + hip), (RU1 + e, RU1 - hip)): [ridge(kit, q4(w, vm, TOPR), q4(u, v, lo_), owners=RT) for v in (RV0 - e, RV1 + e)]
# The end block under its own tiles.
E0, E1, V1, um = UM - 0.1, UE + 1.0, 26.4, (UM + UE) / 2 + 0.45; eave_, top2 = 5.5, 7.7; hv = 4.4
ET = sheet(kit, "te.o", [q4(E1, V1 + 1, eave_), q4(E1, V0 - 1, eave_), q4(um, V0 - 1 + hv, top2), q4(um, V1 + 1 - hv, top2)], 3, TILE, hang=0.8) + sheet(kit, "te.i", [q4(E0, V0 - 1, eave_), q4(E0, V1 + 1, eave_), q4(um, V1 + 1 - hv, top2), q4(um, V0 - 1 + hv, top2)], 3, TILE, hang=0.2)
ET += sheet(kit, "te.a", [q4(E1, V0 - 1, eave_), q4(E0, V0 - 1, eave_), q4(um, V0 - 1 + hv, top2)], 3, TILE, hang=0.8) + sheet(kit, "te.b", [q4(E0, V1 + 1, eave_), q4(E1, V1 + 1, eave_), q4(um, V1 + 1 - hv, top2)], 3, TILE, hang=0.8)
ridge(kit, q4(um, V0 - 1 + hv, top2), q4(um, V1 + 1 - hv, top2), owners=ET); [ridge(kit, q4(um, v, top2), q4(u, w, eave_), owners=ET) for v, w in ((V0 - 1 + hv, V0 - 1), (V1 + 1 - hv, V1 + 1)) for u in (E0, E1)]
quad4("re", UM, V0 + 0.2, UE - 0.2, V1 - 0.2, R - 0.1, 0.2, "drywall", 2, None, "planks#8a5f3c@0.15", step=(4.1, 4.3), kind="roof")

# The loft, two stairs in the light well beside it.
LU = 21.4
quad4("lo", RU0 - 0.1, RV0 - 0.1, LU, RV1 + 0.1, U, 0.3, "slab", 1, WOODEN, "planks#a5764a@0.12", edge=STEEL, step=(4.0, 3.6))
run_ = (U - F) / math.tan(math.radians(33)); look = dict(tread=WOODEN, riser="planks#8a5f3c@0.2", under="paint#d9d2c2@0.1", build="woodFloor", rail=IR)
for n, v in (("s", RV0 + 1.0), ("n", RV1 - 1.0)): b.stairs(f"loft.{n}", (*A(LU + run_, v), F), (*A(LU, v), U), 1.5, 0, open_sides=(1, -1), **look)
z1 = R + 0.02; r1 = (z1 - U) / math.tan(math.radians(33)); b.stairs("loft.up", (*A(LD, RV1 - 0.45 - r1), U), (*A(LD, RV1 - 0.4), z1), 1.4, 1, open_sides=(1, -1), **look)

# ---- Stairs down to the yard floor, and the walls that carry.
switchback(h, "stA", lab.Frame(), *SA, L, F, 0, rail=IR); switchback(h, "stB", lab.Frame(), *SB, L, F, 0, rail=IR)
wall = lambda name, a, c, z0, z1, st, doors=(), t=0.24, look=PLAIN, **m: b.partition(name, a, c, z0, z1, st, doors, t, kind="wall", build=m.pop("build", "block"), looks=look, **m)
D = lambda at, wide=1.3, high=2.35, leaf="open", **m: dict(at=at, wide=wide, high=high, leaf=leaf, **m)
wall("lc", (XW + 0.45, YC + 0.12), (XS, YC + 0.12), L, F - 0.3, 0, look=RAWL); wall("ld", (XS - 0.12, YC + 0.24), (XS - 0.12, YS - 0.45), L, F - 0.3, 0, look=RAWL)
KH = R - 0.3
wall("w1", (XS, YN + 0.4), (XS, 33.0), F, KH, 0, [D(3.4, 1.6), D(10.6, 1.4, leaf=None), D(19.0, 1.4, leaf=None)]); wall("w2", (2.2 + 1.0, 33.0), (XE - 0.4, 33.0), F, KH, 0, [D(3.6, 1.3, leaf=None), D(10.4, 1.3, leaf=None), D(17.2, 1.3, leaf=None), D(21.9, 1.2)])
wall("w3", (-24.0, YN + 0.4), (-24.0, YS - 0.45), F, KH, 1, [D(3.0, 1.4), D(11.2, 1.8, leaf=None), D(20.0, 1.4)])

# ---- Places.
W_, IN, LO, DN = "Ways in", "Main floor", "Loft and roof", "Yard floor"; pl = lambda grp, name, q, z, note="": kit.place(grp, name, (*q, z), note)
for grp, name, q, z, note in (
    (W_, "pergola door west", A(UM - pitch * 4.5, 1.6), F, "glass doors under the pergola"), (W_, "pergola door east", A(UM - pitch * 10.5, 1.6), F, "glass doors under the pergola"), (W_, "end door", A(52.4, 19.2), F, "from the bus loop, at ground level"), (W_, "lawn door", (-5.3, 11.0), F, "steps up from the lawn"), (W_, "east door", (24.6, 32.6), F, "beside the road"), (W_, "back door", A(28.3, 25.6), F, "behind the raised middle"), (W_, "staff door", (-41.6, 13.8), F, ""), (W_, "dock", (-21.0, 34.6), L, "three roll-up doors over the yard"), (W_, "dock person door", (-10.4, 34.8), L, ""),
    (IN, "food court", (14, 20), F, "six counters round it"), (IN, "seating hall", A(12, 5), F, "tall windows to the pergola"), (IN, "seating hall far end", A(40, 12), F, ""), (IN, "light well", A(29.5, 20), F, "nine metres up to the tiles"), (IN, "under the loft", A(14, 20), F, ""), (IN, "end lobby", A(50, 17.5), F, ""), (IN, "oak room", A(50, 6), F, "a dining room to rent"), (IN, "kitchen", (-13, 24), F, ""), (IN, "behind the counters", (12, 34.8), F, "service way from the kitchen to three counters"), (IN, "dish room", (-28, 13), F, ""), (IN, "preparation", (-29, 26), F, ""), (IN, "staff room", (-39, 13), F, ""), (IN, "manager", (-39, 24), F, ""),
    (LO, "loft", A(15, 19.5), U, "over the hall, under the tiles"), (LO, "roof", A(20, 10), R, "flat and white"), (LO, "roof over the kitchen", (-34, 20), R, "behind the white screen"),
    (DN, "dock hall", (-20, 30), L, ""), (DN, "long store", (-20, 22.2), L, ""), (DN, "cold stores", (-34, 27), L, ""), (DN, "west stair", (-40.4, 28), L, ""), (DN, "east stair", (-5.6, 28.4), L, ""),
): pl(grp, name, q, z, note)
outside.build(globals())
if "--bare" not in sys.argv:
    import dress
    dress.build(globals())
# The flat roof and the floor over the yard rest on the columns of their row: one gone is carried by the next, a whole row is not.
for fam, col, js in (("rk.", "ck", (0, 1, 2)), ("k.", "cl", (1, 2))):
    for p in [p for p in kit.panels if p.name.startswith(fam)]:
        x, y = p.center[:2]; j = min(js, key=lambda q: abs(COLY[q] - y)); n = sum(c < XS for c in COLX) if col == "cl" else len(COLX); p.props["supports"] = ",".join(f"{col}{i}{j}" for i in sorted(range(n), key=lambda i: abs(COLX[i] - x))[:2])
P.beds(kit, s, raw, [(A(UM, 26.4), A(UE, 26.4), F), (A(UE, 26.4), A(UE, V0), F), (A(UE, V0), A(UM, V0), F), ((XW, YC - 2.9), (XW, YS), L), (A(56.2, -7.8), A(33.0, -7.8), F), ((XS, YS), (XS, YC), L)])
P.dig(h, HERE, CUTS, raw)
P.clear(h, HERE, raw)
P.sills(h, main, low)
P.far_away(h, main, low, CV)
h.finish()
