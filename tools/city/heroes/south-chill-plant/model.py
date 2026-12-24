"""South Chill Plant: cold water for half the campus. python3 tools/city/heroes/south-chill-plant/model.py

Axes: x east, y north, z up from the origin in hero.json. A machine hall runs east to west along the alley, open over two storeys, with
a loft above. A narrow wing stands against the garage and carries two tiled pavilions. South of the hall lies the fenced yard with the
transformers, and behind it the court of the three cooling towers under its fan deck. What is known and what is guessed: NOTES.md.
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

HP, PI = math.pi / 2, math.pi
BRICK, STONE, PALE, RAW = "brickTan#b9a284@0.35", "concrete#c6b897@0.55", "concrete#d3c9b0@0.45", "concrete#a7a196@0.45"
STEEL, GALV, LOUV, SLAT = "steel#4c5052@0.35", "steel#9aa09d@0.3", "steel#4a5553@0.5", "steel#8b9994@0.4"
BLOCKW, FLOOR, GRATE, LINO = "block#d2cdbd@0.3", "concrete#8f938f@0.35", "steel#6d7371@0.45", "tileFloor#a9aa9d@0.35"
ROOFING, TILE = "membrane#98564a@0.45", "clayTile#b0603d@0.4"
outside_dado = "paint#93aba4@0.3"; kit.wall_deep = 0.35
b.looks = LOOK = Looks(BLOCKW, outside_dado, "paint#5f7f7a@0.25", "paint#5d6a68@0.25", "paint#4c6a72@0.3", "paint#5d6a68@0.3", 1.28)
OFFICE = Looks("paint#dcd9cb@0.2", None, None, "paint#5d6a68@0.2", "planks#a98a62@0.2", "paint#4e5654@0.2")
IS = {"top": "paint#c9a22c@0.35", "bars": "steel#5a5e60@0.4", "steel": True}
halls.WHITEWALL = BLOCKW
G, M, T, R, TOP, HEAD, CT = 0.45, 4.45, 8.45, 12.4, 13.2, 15.3, 11.7  # ground, gallery, loft, roof, parapet, eave of the tower, top of the court
W, E, S, N, X8, YS, C0, YC = -15.82, 15.2, -31.47, 7.66, 8.0, -3.44, 1.37, -11.6  # hall and wing; the court runs C0..X8, S..YC
YT = -21.5  # the look-out tower stands south of this line
ground = json.loads((HERE / "ground.json").read_text())


def raw(x, y):
    g, st, r = ground["rows"], ground["step"], ground["reach"]; u, v = (x + r) / st, (y + r) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


CUTS = [([(-18.6, -11.5), (-18.6, 8.6), (-8.0, 8.6), (-8.0, -11.5)], G - 0.12)]


def land(x, y):
    g = raw(x, y)
    for ring, top in CUTS:
        xs, ys = [p[0] for p in ring], [p[1] for p in ring]
        if min(xs) < x < max(xs) and min(ys) < y < max(ys): g = min(g, top)
    return g


CREW = P.Crew(h, 47)
import outside  # noqa: E402
outside.LAND = land

# ---- Openings: louvres wherever air goes in, a few windows, steel doors.
lou = lambda w=3.0, hh=2.5, sill=0.75, **m: dict(w=w, h=hh, sill=sill, cols=1, rows=1, solid=LOUV, build="metalSheet", frame=STEEL, deep=0.2, slats=True, **m)
win = dict(w=1.3, h=1.7, sill=0.95, cols=2, rows=3, frame=STEEL, deep=0.14, shelf=PALE); high = dict(w=2.6, h=1.1, sill=2.35, cols=4, rows=1, frame=STEEL, deep=0.14, shelf=PALE)
door = lambda w=1.3, hh=2.3, look="paint#4c6a72@0.35", **m: dict(w=w, h=hh, door=True, cols=1 if w < 1.6 else 2, rows=1, frame=STEEL, solid=look, build="metalDoor", deep=0.14, **m)
gap = lambda w, hh, sill=0.0, **m: dict(w=w, h=hh, sill=sill, open=True, reveal=PALE, **m)
at = lambda n, *spots: outside.around(n, spots)
WALLS = [BRICK] * 4
main = Shell(h, [G, M, T], TOP, WALLS[:3], 0.35, "brick"); head = Shell(h, [G, M, T, R], HEAD, WALLS, 0.35, "brick"); court = Shell(h, [G, M, T], CT, [STONE, STONE, STONE], 0.33, "limestone")
for sh in (main, head, court): sh.bay = (lambda plain: lambda f, k, i, s0, s1, lo, hi, o, *r: outside.bay(plain, f, k, i, s0, s1, lo, hi, o, *r))(sh.bay)

main.run("pw", (W, YS), (W, N), (0, 1, 2), lambda k, n: at(n, (2.2, lou(1.7, 2.2)), (6.0, gap(3.6, 3.3)), (9.6, lou(1.7, 2.2))) if k == 0 else at(n, (2.2, lou(1.7, 2.8, 0.5)), (6.0, lou(3.4, 2.8, 0.5)), (9.6, lou(1.7, 2.8, 0.5))) if k == 1 else at(n, (2.2, win), (6.0, lou(3.4, 2.4, 0.7)), (9.6, win)), (1, 1), foot=-0.2)
main.run("pn", (W, N), (E, N), (0, 1, 2), lambda k, n: at(n, (2.4, lou()), (6.5, lou()), (10.6, lou()), (14.8, door(1.6, 2.4)), (18.6, lou()), (21.9, win), (25.6, door()), (28.8, win)) if k == 0 else at(n, (2.4, lou()), (6.5, lou()), (10.6, lou()), (14.7, lou()), (18.8, lou()), (22.0, win), (25.6, win), (28.8, win)) if k == 1 else at(n, (2.4, lou(2.6, 1.8)), (6.5, win), (10.6, lou(2.6, 1.8)), (14.7, win), (18.8, lou(2.6, 1.8)), (22.0, win), (25.6, win), (28.8, win)), (1, 1), foot=-1.0)
main.run("pe", (E, N), (E, YT), (0, 1, 2), lambda k, n: [(n * i / 7, n * (i + 1) / 7, None) for i in range(7)], (1, 0), foot=-1.4)
main.run("pv", (X8, YT), (X8, YS), (0, 1), lambda k, n: at(n, (4.4, door()), (8.0, high), (14.2, door(1.8, 2.4)), (16.6, dict(win, w=1.0))) if k == 0 else at(n, (4.4, win), (12.6, win), (16.0, win)), (0, -1), foot=0.0)
main.run("pva", (X8, YT), (X8, -18.95), (2,), lambda k, n: at(n, (1.2, door()))); main.run("pvc", (X8, -17.65), (X8, YS), (2,), lambda k, n: at(n, (9.15, win), (12.15, win)), (0, -1))
low = Shell(h, [G, M, T], R, WALLS[:3], 0.35, "brick"); low.run("pvb", (X8, -18.95), (X8, -17.65), (2,), lambda k, n: [(0, n, None)])  # no parapet here: the steel stair from the fan deck steps over
main.run("pu", (X8, YS), (W, YS), (0, 1, 2), lambda k, n: at(n, (2.2, win), (5.6, door(2.4, 2.7)), (10.0, lou()), (14.1, door()), (18.0, lou()), (21.6, lou(2.4, 2.5))) if k == 0 else at(n, (2.2, win), (5.8, win), (10.0, lou()), (14.1, lou()), (18.0, lou()), (21.6, lou(2.4))) if k == 1 else at(n, (2.2, lou(2.4, 1.8)), (6.0, win), (10.0, lou(2.6, 1.8)), (14.1, win), (18.0, lou(2.6, 1.8)), (21.6, win)), (-1, 1), foot=-0.3)
head.run("te", (E, YT), (E, S), (0, 1, 2, 3), lambda k, n: at(n, (2.6, win), (6.6, win)) if k == 3 else [(0, n / 2, None), (n / 2, n, None)], (0, 1), foot=-1.4)
head.run("ts", (E, S), (X8, S), (0, 1, 2, 3), lambda k, n: at(n, (1.9, dict(win, sill=1.3)), (5.3, door(1.8, 2.4))) if k == 0 else at(n, (1.9, win), (5.3, win)), (1, 1), foot=-1.6)
head.run("tw", (X8, S), (X8, YT), (0, 1, 2, 3), lambda k, n: at(n, (5.6, door())) if k in (0, 2) else at(n, (3.0, win), (6.8, win)), (1, 0), foot=0.0)
head.run("tn", (X8, YT), (E, YT), (3,), lambda k, n: at(n, (2.2, door()), (5.4, win)), (1, 1))
VIEW = gap(3.6, 1.95, 1.0)
court.run("cw", (C0, S), (C0, YC), (0, 1, 2), lambda k, n: at(n, (3.5, lou(3.9, 2.9, 0.55)), (9.93, door(1.4, 2.3, GALV)), (16.4, lou(3.9, 2.9, 0.55))) if k == 0 else at(n, (3.5, lou(3.9, 3.0, 0.4)), (9.93, lou(3.9, 3.0, 0.4)), (16.4, lou(3.9, 3.0, 0.4))) if k == 1 else at(n, (3.5, VIEW), (9.93, VIEW), (16.4, VIEW)), (1, 1), foot=-0.9)
court.run("cn", (C0, YC), (X8, YC), (0, 1, 2), lambda k, n: at(n, (2.4, lou(2.6, 2.9, 0.55)), (5.55, door(1.3, 2.3, GALV))) if k == 0 else at(n, (2.4, lou(2.6, 3.0, 0.4))) if k == 1 else at(n, (3.2, VIEW)), (1, 0), foot=-0.5)
court.run("cs", (X8, S), (C0, S), (0, 1, 2), lambda k, n: at(n, (1.05, door(1.3, 2.3, GALV)), (4.3, lou(2.6, 2.9, 0.55))) if k == 0 else at(n, (4.3, lou(2.6, 3.0, 0.4))) if k == 1 else at(n, (3.4, VIEW)), (0, 1), foot=-1.6)

# ---- Floors.
P_ = lambda name, x0, y0, x1, y1, z, t, build, st, over, under, **more: pieces(kit, b, name, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z, t, build, st, over, under, **more)
box = lambda F, u, v, *a: (lambda q: (min(F(q[0], q[1])[0], F(q[2], q[3])[0]), min(F(q[0], q[1])[1], F(q[2], q[3])[1]), max(F(q[0], q[1])[0], F(q[2], q[3])[0]), max(F(q[0], q[1])[1], F(q[2], q[3])[1])))(well(u, v, *a, 1.3, 1.3, 36.5))
F0, F1 = Frame(0, 0, 0), Frame(0, 0, PI); NE_, SE_ = (13.5, 3.25), (-13.5, 27.15); HN, HS = box(F0, *NE_, G, M), box(F1, *SE_, G, M)
WELL, ST2 = (-10.2, 0.7, -6.7, 5.0), (-14.28, -1.82, -8.7, -0.48); FAN = (2.2, -23.3, 5.8, -19.8)
P_("g", W + 0.05, YS + 0.05, X8, N - 0.05, G, 1.2, "slab", 0, FLOOR, None); P_("gw", X8, YT, E - 0.05, N - 0.05, G, 1.8, "slab", 0, FLOOR, None); P_("gt", X8 + 0.05, S + 0.05, E - 0.05, YT, G, 1.8, "slab", 0, "tileFloor#8f8a7c@0.35", None); P_("gc", C0 + 0.05, S + 0.05, X8, YC - 0.05, G, 1.6, "slab", 0, "concreteWorn#8d9189@0.6", None)
UNDER = "concrete#b3afa4@0.35"
P_("m", X8 - 0.1, YT, E - 0.3, N - 0.3, M, 0.25, "slab", 1, LINO, UNDER, holes=[HN], step=4.4); P_("mt", X8 + 0.3, S + 0.3, E - 0.3, YT, M, 0.25, "slab", 1, LINO, UNDER, holes=[HS], step=4.4)
P_("mc", 3.3, YS + 0.3, X8 - 0.1, N - 0.3, M, 0.25, "slab", 1, LINO, UNDER, step=4.4); P_("gal", -8.95, YS + 0.3, 3.3, -1.45, M, 0.16, "steelDeck", 1, GRATE, GRATE, step=3.4, edge=STEEL); P_("gam", -8.95, -1.45, -7.2, -0.4, M, 0.16, "steelDeck", 1, GRATE, GRATE, edge=STEEL)
P_("t", W + 0.3, YS + 0.3, X8 - 0.1, N - 0.3, T, 0.3, "slab", 2, FLOOR, UNDER, holes=[WELL, ST2], step=4.4); P_("tw", X8 - 0.1, YT, E - 0.3, N - 0.3, T, 0.3, "slab", 2, FLOOR, UNDER, holes=[HN], step=4.4); P_("tt", X8 + 0.3, S + 0.3, E - 0.3, YT, T, 0.3, "slab", 2, LINO, UNDER, holes=[HS], step=4.4)
P_("dk", C0 + 0.3, S + 0.3, X8, YC - 0.3, T, 0.28, "slab", 2, "concreteWorn#a09f97@0.5", "concreteWorn#7f847c@0.7", holes=[FAN], step=4.4)
P_("rt", X8 + 0.3, S + 0.3, E - 0.3, YT, R, 0.25, "slab", 3, "woodFloor#7a5f42@0.4", UNDER, holes=[HS], step=4.4)
SKY = (-10.2, 1.1, -6.7, 4.6); P_("r", W + 0.3, YS + 0.3, X8 - 0.1, N - 0.3, R, 0.3, "steelDeck", 3, ROOFING, UNDER, holes=[SKY], step=4.4, kind="roof", shown=True); P_("rw", X8 - 0.1, YT, E - 0.3, N - 0.3, R, 0.3, "steelDeck", 3, "membrane#b9b19d@0.45", UNDER, step=4.4, kind="roof", shown=True)

def post(name, x, y, z0, z1, st, w=0.24, look=STEEL, build="steelColumn", inside=True, **more):
    """A steel column of H section with a base plate and a yellow foot."""
    p = kit.panel(name, "column", build, (x, y, (z0 + z1) / 2), 0, 0, (w, z1 - z0, w), st, **more); m = p.mesh((x, y, 0), inside); a = w / 2
    [m.box((-a, q * a - 0.012, z0), (a, q * a + 0.012, z1), look, "z- z+") for q in (-1, 1)]; m.box((-0.012, -a, z0), (0.012, a, z1), look, "z- z+ y- y+"); m.box((-a - 0.06, -a - 0.06, z0), (a + 0.06, a + 0.06, z0 + 0.03), look, "z-"); return p


# ---- Stairs: two towers in the wing, two straight steel flights in the hall, one outside from the fan deck to the roof.
SB = dict(wide=1.3, landing=1.3, slope=36.5, tread="concrete#a9a69d@0.4", side="paint#5d6a68@0.3", rail=IS)
for i, (z0, z1) in enumerate(((G, M), (M, T))): switchback(h, f"ne{i}", F0, *NE_, z0, z1, i, **SB)
for i, (z0, z1) in enumerate(((G, M), (M, T), (T, R))): switchback(h, f"se{i}", F1, *SE_, z0, z1, i, **SB)
SF = dict(tread=GRATE, riser=GRATE, under=GRATE, stringer="paint#c9a22c@0.4", rail=IS, build="steelDeck")
b.stairs("hs1", (-14.3, -2.43, G), (-8.95, -2.43, M), 1.2, 0, open_sides=(1,), **SF); b.stairs("hs2", (-8.95, -1.15, M), (-14.28, -1.15, T), 1.2, 1, open_sides=(1, -1), **SF)
rail = lambda n, a, c, z, st, **m: b.rail(f"rail.{n}", a, c, z, st, 1.0, IS, **m)
rail("g1", (-7.2, -1.42), (3.25, -1.42), M, 1); rail("g2", (-7.23, -1.42), (-7.23, -0.42), M, 1); rail("g3", (-7.2, -0.43), (-8.3, -0.43), M, 1)
rail("s1", (-14.2, -1.86), (-8.7, -1.86), T, 2); rail("s2", (-8.66, -1.86), (-8.66, -0.44), T, 2); rail("s3", (-8.7, -0.44), (-14.28, -0.44), T, 2)
for n, a, c in (("w1", (-10.24, 0.66), (-10.24, 5.04)), ("w2", (-10.24, 5.04), (-6.66, 5.04)), ("w3", (-6.66, 5.04), (-6.66, 0.66)), ("w4", (-6.66, 0.66), (-10.24, 0.66))): rail(n, a, c, T, 2)
rail("n1", (HN[0] - 0.04, HN[1]), (HN[0] - 0.04, N - 0.4), T, 2); rail("n2", (HN[0] - 0.04, HN[1]), (HN[0] - 0.04, N - 0.4), M, 1); rail("n3", (HS[0] - 0.04, HS[3]), (HS[0] - 0.04, S + 0.4), M, 1); rail("n4", (HS[0] - 0.04, HS[3]), (HS[0] - 0.04, S + 0.4), T, 2); rail("n5", (HS[0] - 0.04, HS[3]), (HS[0] - 0.04, S + 0.4), R, 3); rail("n6", (13.55, HS[3] + 0.02), (E - 0.4, HS[3] + 0.02), R, 3); rail("n7", (12.1, HN[1] - 0.02), (13.45, HN[1] - 0.02), T, 2)

b.stairs("ds", (7.38, -12.35, T), (7.38, -17.7, R), 1.05, 2, open_sides=(1,), **SF)
kit.slab("ds.top", 6.85, -18.95, X8 + 0.02, -17.7, R, 0.16, "steelDeck", 3, GRATE, GRATE, edge=STEEL, supports="ds.leg"); post("ds.leg", 7.0, -18.8, T, R - 0.16, 2, 0.12); rail("d1", (6.88, -18.92), (6.88, -17.7), R, 3, supports="ds.top"); rail("d2", (6.88, -18.92), (X8 - 0.05, -18.92), R, 3, supports="ds.top")

# ---- Inner walls.
D = lambda at_, wide=1.25, high_=2.2, leaf="open", **m: dict(at=at_, wide=wide, high=high_, leaf=leaf, **{"panels": "slim", **m})
wall = lambda name, a, c, z0, z1, st, doors=(), t=0.2, look=LOOK, kind="wall", build="block", **m: b.partition(name, a, c, z0, z1, st, doors, t, looks=look, kind=kind, build=build, **m)
LV = ((G, M - 0.25, 0), (M, T - 0.3, 1), (T, R - 0.3, 2))
for i, (z0, z1, st) in enumerate(LV):
    wall(f"i{i}", (X8, YS + 0.36), (X8, N - 0.36), z0, z1, st, [D(1.05, leaf=None if i else "open"), D(4.3, 1.7, 2.4, leaf=None if i == 0 else "open")], 0.25)
    wall(f"n{i}", (X8 + 0.13, -1.1), (E - 0.36, -1.1), z0, z1, st, [D(1.7), D(5.0)] if i != 1 else [D(1.7, leaf=None)]); wall(f"q{i}", (X8 + 0.36, -11.2), (E - 0.36, -11.2), z0, z1, st, [D(1.6), D(4.9)] if i != 2 else [D(1.6), D(4.4, 1.6, leaf=None)]); wall(f"o{i}", (X8 + 0.36, YT + 0.1), (E - 0.36, YT + 0.1), z0, z1, st, [D(1.7)])
wall("cr1", (3.38, YS + 0.36), (3.38, -1.35), M, T - 0.3, 1, [D(0.95, 1.15)], 0.14, OFFICE)
cell = Looks("concreteWorn#8f958c@0.7", None, None, None, GALV, None)
wall("k1", (6.2, S + 0.34), (6.2, YC - 0.34), G, T - 0.28, 0, [D(1.5, 1.2, leaf=None), D(4.5, 2.3, 2.3, leaf=None), D(8.0, 1.2, leaf=None), D(11.1, 2.3, 2.3, leaf=None), D(14.4, 1.2, leaf=None), D(17.3, 2.3, 2.3, leaf=None)], 0.22, cell, build="concrete")
for i, y in enumerate((-24.8, -18.3)): wall(f"k{i + 2}", (C0 + 0.34, y), (6.09, y), G, T - 0.28, 0, (), 0.22, cell, build="concrete")


COLS = [(-10.47, 2.85), (-6.42, 2.85), (-2.3, 2.85)]
for i, (x, y) in enumerate(COLS): post(f"col.{i}", x, y, G, T - 0.3, 0); post(f"cor.{i}", x, y, T, R - 0.3, 2)
for i, (x, y) in enumerate(((3.4, -1.25), (3.4, 3.0), (3.4, 7.1))): post(f"cc.{i}", x, y, G, M - 0.25, 0, 0.2); post(f"cd.{i}", x, y, M, T - 0.3, 1, 0.16)
for i, x in enumerate((-7.1, -2.3)): post(f"cg.{i}", x, -1.5, G, M - 0.16, 0, 0.14)
post("ch.0", 3.4, 2.85, T, R - 0.3, 2)

# ---- Places.
YD, GF, GA, LO, UP = "Outside", "Ground floor", "Gallery level", "Loft", "Look-out"; pl = lambda grp, name, x, y, z, note="": kit.place(grp, name, (x, y, z), note)
for grp, name, x, y, z, note in (
    (YD, "west drive", -19.0, -7.4, 0.5, "lift gate toward N LBJ Drive"), (YD, "yard", -8.0, -7.4, G, "between hall and towers"), (YD, "transformers", 6.8, -6.4, G, "inside the cage"), (YD, "north alley", -4.0, 9.6, 0.1, ""), (YD, "street corner", 9.6, -34.6, -0.8, "University Drive"),
    (GF, "machine hall west", -14.4, 6.2, G, "big door"), (GF, "machine hall", -6.4, -0.4, G, "between the chillers and the gallery"), (GF, "pump bay", 5.6, 5.9, G, "under the control room"), (GF, "north stair", 10.2, 1.4, G, ""), (GF, "workshop", 10.0, -6.0, G, ""), (GF, "water treatment", 10.2, -16.0, G, "tanks"), (GF, "south stair", 10.2, -24.0, G, ""),
    (GF, "tower alley", 7.0, -21.0, G, "between the towers and the wing"), (GF, "south tower", 4.4, -26.2, G, "water to the ankles"), (GF, "stripped tower", 3.8, -21.4, G, "under the hole where the fan was"), (GF, "north tower", 4.4, -13.0, G, "water to the ankles"),
    (GA, "gallery", -3.0, -2.2, M, "over the machines"), (GA, "control room", 5.4, 5.4, M, ""), (GA, "lockers", 10.0, 1.2, M, ""), (GA, "break room", 10.0, -4.4, M, ""), (GA, "office", 10.4, -13.4, M, ""), (GA, "south landing", 10.2, -24.0, M, ""),
    (LO, "loft west", -14.8, 6.0, T, "heat exchangers"), (LO, "loft at the hoist", -4.6, 5.9, T, "well over the machines"), (LO, "switch room", 10.0, -4.2, T, ""), (LO, "battery room", 10.0, -13.4, T, ""), (LO, "fan deck", 7.0, -18.2, T, "three fans"), (LO, "fan deck south", 7.0, -24.8, T, ""),
    (UP, "look-out", 10.0, -23.4, R, "windows to all sides"), (UP, "wing roof", 10.4, -12.0, R, ""), (UP, "hall roof", -4.0, 5.8, R, "skylight"),
): pl(grp, name, x, y, z, note)
outside.build(globals())
if "--bare" not in sys.argv:
    import dress
    dress.build(globals())
# Floors that no wall touches rest on the nearest columns.
walls = [q for q in kit.panels if q.kind == "wall" and not q.props.get("set")]
for p in [p for p in kit.panels if p.name.split(".")[0] in ("t", "r", "mc", "gal", "gam")]:
    x, y, z = p.center; w, d, t = p.props["size"][:3]; fam = p.name.split(".")[0]
    if any(abs(q.center[0] - x) < w / 2 + q.props["size"][0] * abs(math.cos(q.yaw)) / 2 + 0.2 and abs(q.center[1] - y) < d / 2 + q.props["size"][0] * abs(math.sin(q.yaw)) / 2 + 0.2 and abs(q.center[2] + q.props["size"][1] / 2 - z) < 0.75 for q in walls): continue
    near = sorted((q for q in kit.panels if q.name.split(".")[0] in {"t": ("col", "cd"), "r": ("cor", "ch"), "mc": ("cc",), "gal": ("cg", "cc"), "gam": ("cg",)}[fam]), key=lambda q: math.dist(q.center[:2], (x, y))); p.props["supports"] = ",".join(q.name for q in near[:2])
P.dig(h, HERE, CUTS, raw)
P.clear(h, HERE, raw)
P.sills(h, main, head, court)
P.far_away(h, main, low, head, court)
h.finish()
