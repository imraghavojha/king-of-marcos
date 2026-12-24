"""Commons Hall. python3 tools/city/heroes/landmark-commons/model.py

y points north to the Quad, x along the front. The hill falls to the back: the main floor lies a metre over the front lawn and
eight over the yard, so the cellar opens at yard level. Outline, eaves and ridge from the survey, everything else read off
the aerial picture or guessed; NOTES.md says which.
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "science-kit"), str(HERE)]
from lab import *  # noqa: E402,F403
import lab  # noqa: E402
import pieces as P  # noqa: E402
from pieces import Held, Turned, corbels, grille, sheet, ridge  # noqa: E402,F401
from kit import Facade  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
from inside import Looks  # noqa: E402

STONE, RENDER, TRIM, SOFFIT = "concrete#cfc4ab@0.4", "stucco#eee5d0@0.4", "stucco#cdbf9f@0.45", "planks#7a573a@0.25"
TILE, TIMBER, COPPER, REDDOOR = "clayTile#ad5d3e@0.4", "planks#4a3526@0.25", "paint#6b4230@0.45", "paint#a51f1c@0.12"
WALL, DADO, OAK, IRON = "paint#e6dcc4@0.12", "planks#5b3f2b@0.15", "planks#5a3a25@0.1", P.IRON
TERRA, QUARRY, STEEL_F, RAW = "tileFloor#8d4a37@0.25", "tileFloor#7c5a4a@0.3", "concrete#9c9a92@0.35", "concrete#a9a498@0.4"
b.looks = LOOK = Looks(WALL, DADO, "planks#4a3322@0.1", "planks#4a3322@0.1", OAK, "planks#3c2a1d@0.15", 1.15)
PLAIN = Looks("paint#dedacb@0.15", None, None, "paint#8b8f8a@0.15", "paint#6f7a72@0.15", "paint#55585a@0.15")
RAWL = Looks("block#b9b4a5@0.3", None, None, "paint#6a6d6c@0.2", "paint#4d5c58@0.25", None)
halls.WHITEWALL = WALL
C, M, F, U, TOP = -3.3, 0.0, 3.3, 7.6, 7.45
SL = 0.66; ground = json.loads((HERE / "ground.json").read_text())


def land(x, y):
    g, st, r = ground["rows"], ground["step"], ground["reach"]; u, v = (x + r) / st, (y + r) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


# Lines of the plan.
XW, X1, X2, X3, XE = -13.52, -3.5, 6.6, 15.6, 18.57
YS, YC, Y5, YG, YR, YP, YB, YF, YH = -24.88, 0.0, 5.0, 16.6, 18.4, 20.9, 23.2, 25.43, 12.95
PX0, PX1 = -1.97, 9.79; MID = (PX0 + PX1) / 2
POSTS = [-8.3, -3.14, 1.56, 6.26, 10.96, 14.2]; ROWS = (9.3, YG)
roofz = lambda y: 7.05 + SL * (YH - 4.0) - SL * abs(y - YH)

import outside  # noqa: E402
CREW = P.Crew(h, 11)

# ---- Openings. `tall` lights the hall, `small` sits behind an iron grille, `french` leads to the balcony.
frame = "paint#4a2f22@0.2"
tall = dict(w=1.7, h=3.0, sill=0.75, round=True, cols=2, rows=3, frame=frame, deep=0.26, trim=TRIM, ring=0.26, reveal=TRIM, shelf=TRIM)
small = dict(w=1.1, h=1.55, sill=0.95, cols=2, rows=2, frame=frame, deep=0.24, reveal=TRIM, shelf=TRIM, grille=True)
side = dict(w=1.5, h=2.1, sill=0.95, cols=2, rows=3, frame=frame, deep=0.24, reveal=TRIM, shelf=TRIM)
low_ = dict(w=1.2, h=0.8, sill=1.9, cols=2, rows=1, frame="paint#3c4a45@0.25", deep=0.22, reveal=TRIM, shelf=TRIM)
door = lambda w=1.3, hh=2.35, look="paint#4a2f22@0.2", **m: dict(w=w, h=hh, door=True, cols=1 if w < 1.6 else 2, rows=1, frame=look, deep=0.2, reveal=TRIM, **m)
glassy = dict(w=3.5, h=2.55, sill=0.4, cols=4, rows=2, frame="paint#2f3432@0.15", deep=0.12, reveal=TRIM, pane="clear")
roll = dict(w=2.6, h=2.9, door=True, build="rollDoor", solid="corrugated#8d8f8a@0.45", cols=1, rows=1, frame="paint#3f4442@0.3", deep=0.2)
gap = lambda w, hh, **m: dict(w=w, h=hh, open=True, reveal=TRIM, **m)

sh = Shell(h, [C, M, F], TOP, [STONE, STONE, RENDER], 0.45, "limestone"); sh.levels = [C, M, F]
outside.LAND = land; _bay = sh.bay
sh.bay = lambda f, k, i, s0, s1, lo, hi, o, *r: outside.bay(_bay, f, k, i, s0, s1, lo, hi, o, *r)
run = sh.run
fit = lambda n, *spots: [(a, z, o) for a, z, o in spots if z > a]


def bays(n, marks, looks):
    """Bays between `marks`, the last one running to n."""
    e = [0.0, *marks, n]; return [(a, z, o) for (a, z), o in zip(zip(e, e[1:]), looks)]


# ---- Outer walls, clockwise from the west side of the hall. Below the main floor they are foundation, or the cellar's wall.
run("hw", (XW, Y5), (XW, YP), (1, 2), lambda k, n: bays(n, [3.4, 6.8, 10.2, 14.9], [tall, tall, tall, door(1.3) if k == 2 else None, None]) if k == 2 else even(n, 4), (0, 1), foot=-0.4)
run("hn", (XW, YP), (-5.26, YP), (1, 2), lambda k, n: bays(n, [4.1], [small, small] if k == 2 else [None, None]), (1, -1), foot=0.3)
run("cw", (-5.26, YP), (-5.26, 23.84), (1,), lambda k, n: [(0, n, None)], (-1, 1), foot=0.3)
run("cn", (-5.26, 23.84), (PX0, 23.84), (1,), lambda k, n: [(0, n, None)], (1, -1), foot=0.3)
run("he", (XE, YP), (XE, Y5), (0, 1, 2), lambda k, n: bays(n, [1.2, 5.8, 9.0, 12.4], [None, door(1.3), None, tall, tall]) if k == 2 else even(n, 4), (1, 1), foot=-3.4)
run("hr", (PX1, YP), (XE, YP), (1, 2), lambda k, n: bays(n, [4.4], [small, small] if k == 2 else [None, None]), (-1, 1), foot=0.0)
# The pavilion's ground floor carries the balcony.
pv = Shell(h, [M, F], 7.3, "concrete#c9bda2@0.95", 0.45, "limestone", first=1); _pb = pv.bay
pv.bay = lambda f, k, i, s0, s1, lo, hi, o, *r: outside.pavilion(_pb, f, k, i, s0, s1, lo, hi, o, *r)
HALF, SPRING = 1.6, 1.45
arch = dict(w=2 * HALF, h=SPRING + HALF, round=True, n=20, open=True, reveal=TRIM, at=MID - PX0)
pv.run("pw", (PX0, 23.84), (PX0, YF), (0, 1), lambda k, n: [(0, n, None)], (-1, 1), foot=0.3)
pv.run("pn", (PX0, YF), (PX1, YF), (0, 1), lambda k, n: bays(n, [3.2, n - 3.2], [small, arch, small] if k == 1 else [None] * 3), (1, 1), foot=0.3)
pv.run("pe", (PX1, YF), (PX1, YP), (0, 1), lambda k, n: [(0, n, small if k == 1 else None)], (1, -1), foot=0.0)
# Side wings.
lw = Shell(h, [M, F], 6.0, [STONE, RENDER], 0.4, "limestone", first=1); _lb = lw.bay
lw.bay = lambda f, k, i, s0, s1, lo, hi, o, *r: outside.bay(_lb, f, k, i, s0, s1, lo, hi, o, *r)
WX, WY0, WY1 = -22.93, 15.28, 20.03; EX, EY0, EY1 = 28.05, 15.2, 19.55; sm = dict(small, sill=0.8, h=1.3)
lw.run("ww", (WX, WY0), (WX, WY1), (0, 1), lambda k, n: [(0, n, None)], (1, 1), foot=0.3)
lw.run("wn", (WX, WY1), (XW, WY1), (0, 1), lambda k, n: bays(n, [3.1, 6.1], [sm, door(1.3, 2.2, solid=REDDOOR), sm] if k else [None] * 3), (1, -1), foot=0.3)
lw.run("ws", (XW, WY0), (WX, WY0), (0, 1), lambda k, n: bays(n, [3.1, 6.2], [sm, None, sm] if k else [None] * 3), (-1, 1), foot=0.0)
lw.run("en", (XE, EY1), (EX, EY1), (0, 1), lambda k, n: bays(n, [3.2, 6.3], [door(1.3, 2.2, solid=REDDOOR), sm, sm] if k else [None] * 3), (-1, 1), foot=-0.2)
lw.run("ee", (EX, EY1), (EX, EY0), (0, 1), lambda k, n: [(0, n, sm if k else None)], (1, 1), foot=-0.4)
lw.run("es", (EX, EY0), (XE, EY0), (0, 1), lambda k, n: bays(n, [3.1, 6.2], [sm, None, sm] if k else [None] * 3), (1, -1), foot=-0.5)
# West wing over the cellar, and the back.
run("lw", (XW, YS), (XW, 0), (0, 1), lambda k, n: bays(n, [3.6, 7.4, 10.6, 13.8, 17.4, 21.0], [None] * 7 if k == 0 else [low_, low_, None, door(1.25, 2.2, "paint#3c4a45@0.25"), low_, low_, low_]), (1, 0), foot=-3.7)
run("lw1", (XW, 0), (XW, Y5), (1,), lambda k, n: [(0, n, None)], foot=-0.4)
run("lw2", (XW, YS), (XW, Y5), (2,), lambda k, n: even(n, 3.75, dict(side, w=1.6, h=2.4, sill=0.8)), (1, 0))
dock = {0: roll, 1: roll}
run("bk", (X3, YS), (XW, YS), (0, 1), lambda k, n: bays(n, [3.2, 6.3, 9.0, 11.3, 14.6, 17.9, 21.3, 25.2], [None, None, None, door(1.2, 2.3, "paint#3c4a45@0.25"), roll, roll, None, None, None] if k == 0 else [low_, low_, None, None, None, None, None, low_, low_]), (0, 1), foot=-5.3)
run("bk2", (XE, YS), (XW, YS), (2,), lambda k, n: bays(n, [2.97, 6.2, 9.4, 12.0, 15.3, 18.6, 22.1, 25.4, 28.7], [dict(glassy, w=2.1, cols=2), side, side, None, side, side, None, side, side, None]), (1, 1), foot=3.0)
run("ce", (X3, Y5), (X3, YS), (0, 1), lambda k, n: bays(n, [5.2, 9.4, 12.4, 16.2, 20.0, 24.0], [None, None, door(1.25, 2.3, "paint#3c4a45@0.25") if k == 0 else None, None, None, None, None] if k == 0 else [None, low_, low_, None, low_, None, low_]), (-1, 0), foot=-5.3)
run("ce2", (X3, Y5), (X3, YS), (2,), lambda k, n: bays(n, [6.0, 8.2, 12.0, 15.0, 19.0, 23.0], [gap(1.5, 2.5, wall=WALL, at=3.0), gap(1.4, 2.5, wall=WALL), dict(side, wall=WALL, frame=frame), None, gap(1.8, 2.5, wall=WALL), None, dict(side, wall=WALL)]))
run("cn5", (XE, Y5), (X3, Y5), (0, 1), lambda k, n: [(0, n, None)], (1, -1), foot=-3.6)
# The gallery on its arcade: shade below, glass above.
NA = 7; pitch = (Y5 - YS) / NA; spots = [pitch * (i + 0.5) for i in range(NA)]
fa, _ = arches(sh, "arc", (XE, Y5), (XE, YS), spots, pitch / 2 - 0.42, 4.05, -4.95, 3.0, -5.4, 0.5, RENDER, STONE, 0, ring=0.26, mitre=(0, 1), base=STONE)
arches(sh, "arcs", (XE, YS), (X3, YS), [1.45], 0.98, 4.35, -4.95, 3.0, -5.4, 0.5, RENDER, STONE, 0, ring=0.2, mitre=(1, 0))
run("ge", (XE, Y5), (XE, YS), (2,), lambda k, n: [(pitch * i, pitch * (i + 1), glassy if i != 3 else door(1.4, 2.5, "paint#2f3432@0.15")) for i in range(NA)], (0, 1), foot=3.0)

# ---- Floors.
SA, SB = (8.4, -3.0), (-1.55, -3.0)  # both cellar stairs climb toward the yard and come back
box = lambda u, v, z0, z1: (u - 1.58, v - (z1 - z0) / 2 / math.tan(math.radians(34)) - 1.62, u + 1.58, v)
WA, WB = box(*SA, C, F), box(*SB, C, F); BR0, BR1 = WA[1] - 1.9, WA[1]
P_ = lambda name, x0, y0, x1, y1, z, t, build, st, over, under, **more: pieces(kit, b, name, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z, t, build, st, over, under, **more)
P_("c", XW + 0.05, YS + 0.05, X3 - 0.05, YC - 0.2, C, 0.45, "slab", 0, STEEL_F, None)
P_("e", XW + 0.4, YC, X3, Y5, F, 2.9, "slab", 0, TERRA, None); P_("hf", XW + 0.4, Y5, XE - 0.4, YP - 0.4, F, 2.9, "slab", 0, TERRA, None); P_("cf", -4.9, YP - 0.4, PX0, 23.45, F, 2.9, "slab", 0, TERRA, None); P_("pf", PX0, YP - 0.4, PX1 - 0.4, 25.0, F, 2.9, "slab", 0, TERRA, None)
P_("wf", WX + 0.35, WY0 + 0.35, XW, WY1 - 0.35, F, 2.9, "slab", 0, "tileFloor#a39a84@0.25", None); P_("ef", XE, EY0 + 0.35, EX - 0.35, EY1 - 0.35, F, 2.9, "slab", 0, "tileFloor#a39a84@0.25", None)
UND = "paint#cfcabb@0.2"
P_("ml", XW + 0.05, YS + 0.4, X1, YC - 0.2, M, 0.3, "slab", 1, "tileFloor#8f948c@0.3", UND); P_("mr", X2, YS + 0.4, X3 - 0.4, YC - 0.2, M, 0.3, "slab", 1, STEEL_F, UND, holes=[WA])
P_("mb", X1, BR0, X2, BR1, M, 0.12, "steelDeck", 1, "corrugated#6d7274@0.4", P.DARK, edge=P.DARK, step=3.6)
P_("f", XW + 0.4, YS + 0.4, X3, YC, F, 0.3, "slab", 2, "tileFloor#a8543c@0.2", UND, holes=[WA, WB]); P_("g", X3, YS + 0.3, XE - 0.3, Y5, F, 0.3, "slab", 2, "tileFloor#b9ab8e@0.2", "stucco#d8ccb0@0.3", step=4.4)
S2 = (7.95, 18.75); WU = well(*S2, F, U); GX0, GX1 = POSTS[1], POSTS[4]
P_("u", GX0, YG - 0.15, GX1, YR, U, 0.3, "slab", 3, "woodFloor#6d4a30@0.2", SOFFIT, edge=TIMBER, step=4.9); P_("v", PX0 + 0.1, YR, PX1 - 0.1, YB, U, 0.3, "slab", 3, "carpet#6b2a2a@0.15", WALL, holes=[(WU[0], YR, WU[2], min(WU[3], YB))], step=4.4)
P_("bal", PX0, YB, PX1, YF, U, 0.3, "slab", 3, "tileFloor#8d4a37@0.35", WALL, step=4.2, shown=True)

# ---- What carries: cellar columns, the posts of the hall, walls inside.
def column(name, x, y, z0, z1, st, w=0.42, look=RAW, build="concrete", **more):
    p = kit.panel(name, "column", build, (x, y, (z0 + z1) / 2), 0, 0, (w, z1 - z0, w), st, **more); p.mesh((0, 0, 0), True).box((x - w / 2, y - w / 2, z0), (x + w / 2, y + w / 2, z1), look, "z- z+"); return p


for i, x in enumerate((X1, X2)):
    for j, y in enumerate((-22.0, -17.2, -12.4, -7.2, -2.2)): column(f"col{i}{j}", x, y, C, M - 0.3, 0); column(f"colm{i}{j}", x, y, M, F - 0.3, 1)
POSTLOOK = "planks#51392a@0.3"


def post(x, y, z0, z1, st):
    g0 = 0.55 if st == 2 else z0  # the posts of the hall stand on the rock under the slab, so the ground storey carries the roof
    p = kit.panel(f"post{st}.{x:.0f}.{y:.0f}", "column", "woodPost", (x, y, (g0 + z1) / 2), 0, 0, (0.36, z1 - g0, 0.36), 0 if st == 2 else st); m = p.mesh((x, y, z0), True); t = z1 - z0; m.box((-0.17, -0.17, 0), (0.17, 0.17, t), POSTLOOK, "z- z+")
    if st == 2: m.box((-0.24, -0.24, 0), (0.24, 0.24, 0.55), STONE, "z-"); [m.box((-0.182, -0.182, z), (0.182, 0.182, z + 0.07), IRON) for z in (0.62, t - 0.55)]
    sky = lambda u, v: min(roofz(v), 7.05 + SL * (u - XW + 1), 7.05 + SL * (XE + 1 - u)) if st == 2 else 10.4 + 0.36 * min(u - PX0 + 0.9, PX1 + 0.9 - u)
    for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        if sky(x + sx, y + sy) - 0.3 > z1: m.beam((sx * 0.16, sy * 0.16, t - 1.15), (sx * 1.0, sy * 1.0, t - 0.08), 0.15, 0.16, POSTLOOK, caps=False)
    return p


for x in POSTS:
    post(x, ROWS[0], F, 10.2, 2)
    if PX0 < x < PX1: post(x, YG, F, U - 0.3, 2); post(x, YG, U, 10.4 + 0.36 * (x - PX0 + 0.9 if x < MID else PX1 + 0.9 - x) - 0.35, 3)
    else: post(x, YG, F, 10.2, 2)


def timber(name, a, c, wide, tall_, st=3, kind="wall", shape=None, draw=None, **more):
    """A beam that is a panel of its own, between two points at the height of its middle."""
    l = math.dist(a[:2], c[:2]); yaw = math.atan2(c[1] - a[1], c[0] - a[0]); mid = tuple((a[i] + c[i]) / 2 for i in range(3))
    p = kit.panel(name, kind, "woodPost", mid, yaw, 0, (l, tall_, wide), st, outline=shape, **more); m = p.mesh(None, True)
    if draw: draw(m, l)
    else: m.box((-l / 2, -wide / 2, -tall_ / 2), (l / 2, wide / 2, tall_ / 2), TIMBER)
    return p


for r, y in enumerate(ROWS):
    line = [XW + 0.2, *POSTS, XE - 0.2]
    for i, (x0, x1) in enumerate(zip(line, line[1:])):
        if r == 1 and x1 > PX0 + 0.2 and x0 < PX1 - 0.2: continue
        if i in (0, len(line) - 2): continue  # the hips come down here
        timber(f"purlin{r}.{i}", (x0, y, 10.34), (x1, y, 10.34), 0.24, 0.28)
RISE = 2.35
for i, x in enumerate(POSTS):
    a, c = ROWS; w = c - a - 0.3
    if -6 < x < 11: timber(f"truss.{i}", (x, a + 0.15, 10.05 + RISE / 2 + 0.1), (x, c - 0.15, 10.05 + RISE / 2 + 0.1), 0.22, RISE + 0.4, shape=[-w / 2, -RISE / 2 - 0.2, w / 2, -RISE / 2 - 0.2, 0, RISE / 2 + 0.2], draw=lambda m, l: P.truss(m, 0, 0.0, -l / 2, l / 2, -RISE / 2 - 0.06, RISE, TIMBER))
    else: timber(f"tie.{i}", (x, a + 0.15, 10.0), (x, c - 0.15, 10.0), 0.22, 0.3)
    timber(f"aisle.s{i}", (x, Y5 + 0.1, 7.3), (x, a - 0.15, 7.3), 0.2, 0.28)
    if x in (POSTS[0], POSTS[-1]): timber(f"aisle.n{i}", (x, c + 0.15, 7.3), (x, YP - 0.3, 7.3), 0.2, 0.28)
for i, (x0, x1) in enumerate(zip([-5.4, *POSTS[1:5]], [*POSTS[1:5], 10.5])):
    if x1 - x0 > 0.3: timber(f"ridge.{i}", (x0, YH, 12.55), (x1, YH, 12.55), 0.2, 0.34, kind="partition")

# Inner walls that carry: the south side of the hall, both sides of the servery and the kitchen, the foyer.
wall = lambda name, a, c, z0, z1, st, doors=(), t=0.3, look=LOOK, **m: b.partition(name, a, c, z0, z1, st, doors, t, kind="wall", build=m.pop("build", "block"), looks=look, **m)
D = lambda at, wide=1.3, high=2.35, leaf="open", **m: dict(at=at, wide=wide, high=high, leaf=leaf, **m)
A = lambda at, wide=2.2, high=1.9: dict(at=at, wide=wide, high=high, round=True)
wall("s1", (XW + 0.4, Y5), (X1, Y5), F, TOP, 2, [A(1.9, 2.1), A(4.8, 2.1), A(7.7, 2.1)]); wall("s2", (X1, Y5), (X2, Y5), F, TOP, 2, [A(1.75, 2.4), A(5.05, 2.4), A(8.35, 2.4)])
wall("s3", (X2, Y5), (X3, Y5), F, TOP, 2, [dict(at=2.6, wide=2.6, high=2.2, leaf=None), D(7.2, 1.3)], dado=(True, False)); wall("s4", (X3, Y5), (XE - 0.4, Y5), F, TOP, 2, [D(1.3, 1.5, leaf=None)])
wall("k1", (X1, YS + 0.4), (X1, Y5), F, TOP, 2, [D(5.0, 1.3), D(13.0, 1.3), D(22.5, 1.4, leaf=None), A(27.4, 2.6, 1.7)], dado=(True, False)); wall("k2", (X2, YS + 0.4), (X2, Y5), F, TOP, 2, [D(6.0, 1.6, leaf=None), D(22.5, 1.4, leaf=None), dict(at=26.6, wide=1.2, high=2.35, leaf="open")], dado=(False, False))
wall("p1", (PX0 + 0.1, YR), (PX1 - 0.1, YR), F, U - 0.3, 2, [A(2.0, 1.7, 1.75), A(5.78, 2.6, 1.7), A(10.2, 2.2, 1.7)]); wall("p2", (PX0 + 0.12, YR + 0.15), (PX0 + 0.12, 23.6), F, U - 0.3, 2, [D(3.6, 1.2)]); wall("p3", (PX1 - 0.2, YR + 0.15), (PX1 - 0.2, YP), F, U - 0.3, 2)
wall("cl", (XW + 0.3, YC - 0.1), (X3 - 0.3, YC - 0.1), C, F - 0.3, 0, build="concrete", look=RAWL, step=5)
# Upstairs in the pavilion.
wall("u1", (PX0 + 0.1, YR), (PX1 - 0.1, YR), U, 10.5, 3, [D(1.9, 1.2), D(5.9, 1.2), D(9.06, 1.3, leaf=None)], 0.2); b.partition("u2", (2.0, YR + 0.1), (2.0, YB - 0.1), U, 10.5, 3, [D(3.4, 1.2)]); b.partition("u3", (6.28, YR + 0.1), (6.28, YB - 0.1), U, 10.5, 3)

# ---- Stairs.
IR = {"top": "steel#8f9396@0.2", "bars": "steel#4a4c50@0.2", "steel": True}; WD = {"top": "planks#4a3322@0.1", "bars": IRON, "steel": True}
for tag, (x, y) in (("A", SA), ("B", SB)): lab.switchback(h, f"st{tag}", Frame(0, 0, math.pi), -x, -y, C, F, 0, turn=1, tread="corrugated#7b8082@0.4", side="paint#4f5a57@0.3", rail=IR)
b.stairs("stH", (GX0 - 6.25, 17.45, F), (GX0, 17.45, U), 1.45, 2, OAK, "planks#6d4a30@0.2", under=SOFFIT, open_sides=(1, -1), rail=WD, stringer=TIMBER)
lab.switchback(h, "stF", Frame(), *S2, F, U, 2, turn=-1, tread="tileFloor#8d4a37@0.2", side="paint#d8ccb0@0.2", rail=WD)

# ---- Roofs. Four slopes over the hall, the wings run into the south one, the pavilion into the north one.
e, lo_, hi_ = 1.0, 7.05, roofz(YH); hipx = (YH - 4.0); HX0, HX1 = XW - e + hipx, XE + e - hipx; ye0, ye1 = 4.0, 21.9
ZP, SP = 10.4, 0.36; ex0, ex1, ey = PX0 - 0.9, PX1 + 0.9, YF + 0.87; runp = (ex1 - ex0) / 2; zp = ZP + SP * runp; val = YH + (hi_ - ZP) / SL; vr = YH + (hi_ - zp) / SL
cut = lambda x: val + (vr - val) * (x - ex0) / runp; z3 = lambda x, y: (x, y, roofz(y))
rf = lambda name, pts, st, **m: sheet(kit, name, pts, st, TILE, rafter=TIMBER, gutter=COPPER, **m)
R1 = rf("r.s", [z3(XW - e, ye0), z3(XE + e, ye0), (HX1, YH, hi_), (HX0, YH, hi_)], 4, eave=False)
R1 += rf("r.nw", [z3(XW - e, ye1), z3(PX0, ye1), z3(PX0, YH), z3(HX0, YH)], 4, hang=e); R1 += rf("r.nw2", [z3(PX0, cut(PX0)), z3(MID, vr), z3(MID, YH), z3(PX0, YH)], 4, eave=False)
R1 += rf("r.ne", [z3(PX1, ye1), z3(XE + e, ye1), z3(HX1, YH), z3(PX1, YH)], 4, hang=e); R1 += rf("r.ne2", [z3(PX1, cut(PX0)), z3(MID, vr), z3(MID, YH), z3(PX1, YH)], 4, eave=False)
R1 += rf("r.w", [(XW - e, ye0, lo_), (XW - e, ye1, lo_), (HX0, YH, hi_)], 4, hang=e); R1 += rf("r.e", [(XE + e, ye1, lo_), (XE + e, ye0, lo_), (HX1, YH, hi_)], 4, hang=e)
rf("r.cloak", [(-5.9, 24.45, roofz(24.45)), (PX0, 24.45, roofz(24.45)), (PX0, ye1 - 0.02, roofz(ye1)), (-5.9, ye1 - 0.02, roofz(ye1))], 3, hang=0.6)
kit.panel("cloak.w", "wall", "limestone", (-5.26 + 0.2, 22.3, (F + 6.1) / 2), -math.pi / 2, 0, (2.9, 6.1 - F, 0.4), 2); kit.panel("cloak.n", "wall", "limestone", (-3.6, 23.64, (F + 5.6) / 2), math.pi, 0, (3.3, 5.6 - F, 0.4), 2, opening=[-0.55, -0.2, 0.55, 0.9])
R2 = rf("p.w", [(ex0, ey, ZP), (ex0, val, ZP), (MID, vr, zp), (MID, ey - runp, zp)], 5, hang=0.9); R2 += rf("p.e", [(ex1, val, ZP), (ex1, ey, ZP), (MID, ey - runp, zp), (MID, vr, zp)], 5, hang=0.9); R2 += rf("p.n", [(ex1, ey, ZP), (ex0, ey, ZP), (MID, ey - runp, zp)], 5, hang=0.9)


def wing(name, x0, x1, inner, outer_hang):
    """A gabled wing: eaves at x0 and x1, the back hipped. `inner` is the side toward the flat roof, whose eave is short."""
    c, r = (x0 + x1) / 2, (x1 - x0) / 2; z = lo_ + SL * r; ys = YS - e; ym = ye0 + r; q = 0.65
    a = {0: x0 + (q if inner == 0 else 0), 1: x1 - (q if inner == 1 else 0)}; za = {i: lo_ + (SL * q if inner == i else 0) for i in (0, 1)}; g = {i: q if inner == i else 0 for i in (0, 1)}
    top = rf(f"{name}.a", [(a[0], ys + g[0], za[0]), (a[0], ye0 + g[0], za[0]), (c, ym, z), (c, ys + r, z)], 4, hang=e if inner else 0.35); top += rf(f"{name}.b", [(a[1], ye0 + g[1], za[1]), (a[1], ys + g[1], za[1]), (c, ys + r, z), (c, ym, z)], 4, hang=0.35 if inner else e)
    ends = [(a[1], ys, lo_), (a[0], ys, lo_)] + ([(a[0], ys + q, za[0])] if inner == 0 else []) + [(c, ys + r, z)] + ([(a[1], ys + q, za[1])] if inner == 1 else [])
    top += rf(f"{name}.c", ends, 4, hang=e); ridge(kit, (c, ym, z), (c, ys + r, z), owners=top)
    for i in (0, 1): ridge(kit, (c, ys + r, z), (a[i], ys + g[i], za[i]), owners=top)
    return top


wing("l", XW - e, X1 + e, 1, e); wing("k", X2 - e, X3 + e, 0, e)
for p0, p1 in (((HX0, YH, hi_), (HX1, YH, hi_)), ((HX0, YH, hi_), (XW - e, ye0, lo_)), ((HX0, YH, hi_), (XW - e, ye1, lo_)), ((HX1, YH, hi_), (XE + e, ye0, lo_)), ((HX1, YH, hi_), (XE + e, ye1, lo_))): ridge(kit, p0, p1, owners=R1)
for p0, p1 in (((MID, vr, zp), (MID, ey - runp, zp)), ((MID, ey - runp, zp), (ex0, ey, ZP)), ((MID, ey - runp, zp), (ex1, ey, ZP))): ridge(kit, p0, p1, owners=R2)
for tag, x0, x1, y0, y1, end in (("sw", WX - 0.3, XW + 0.05, WY0 - 0.5, WY1 + 0.5, 0), ("se", XE - 0.05, EX + 0.5, EY0 - 0.5, EY1 + 0.5, 1)):
    c, r = (y0 + y1) / 2, (y1 - y0) / 2; z0, z = 5.85, 5.85 + 0.44 * r; ra = (x0 + r, x1) if end == 0 else (x0, x1 - r)
    q = rf(f"{tag}.s", [(x0, y0, z0), (x1, y0, z0), (ra[1], c, z), (ra[0], c, z)], 3, hang=0.5) + rf(f"{tag}.n", [(x1, y1, z0), (x0, y1, z0), (ra[0], c, z), (ra[1], c, z)], 3, hang=0.5); xx = (x0, x1)[end]; q += rf(f"{tag}.h", [(xx, y0, z0), (xx, y1, z0), ((ra[0], ra[1])[end], c, z)], 3, hang=0.5 if end else 0.3)
    ridge(kit, (ra[0], c, z), (ra[1], c, z), owners=q); [ridge(kit, (ra[end], c, z), (xx, y, z0), owners=q) for y in (y0, y1)]
P_("flat", X1 + 0.1, YS + 0.05, X2 - 0.1, Y5 - 0.1, 6.95, 0.3, "steelDeck", 3, "membrane#9a4a3e@0.45", "ceilingTile#dcdbd6@0.15", kind="roof", shown=True); P_("strip", X3, YS + 0.05, XE - 0.05, Y5, 6.6, 0.28, "steelDeck", 3, "membrane#d9d8d0@0.35", "planks#8a6240@0.15", kind="roof", shown=True, step=4.4)
P_("ceil", XW + 0.4, YS + 0.4, X1, Y5, 6.85, 0.12, "woodFloor", 3, None, "planks#7a573a@0.2"); P_("ceil2", X2, YS + 0.4, X3, Y5, 6.45, 0.12, "drywall", 3, None, "ceilingTile#dcdbd6@0.12")

# ---- Places.
W_, IN, UP_, CE = "Ways in", "Main floor", "Upstairs", "Cellar"
for grp, name, x, y, z, note in (
    (W_, "front door", MID, 24.7, F, "red doors deep in the big arch, six steps up from the lawn"), (W_, "west door", -18.3, 19.2, F, "red door of the small west wing"), (W_, "east door", 20.2, 18.6, F, "red door of the small east wing"),
    (W_, "side door", -12.6, -12.3, M, "at ground level on the west side, into the mezzanine"), (W_, "dock", 2.4, -23.6, C, "two roll-up doors over the yard"), (W_, "dock person door", 5.4, -23.6, C, ""), (W_, "arcade door", 14.6, -5.9, C, "under the glass gallery"), (W_, "fire stair", 17.1, -9.9, F, "steel stair from the yard to the gallery"),
    (IN, "great hall", 1.5, 13, F, "open timber roof, two rows of posts"), (IN, "great hall west", -11, 13, F, ""), (IN, "great hall east", 16.6, 13, F, ""), (IN, "foyer", 3.9, 21.5, F, ""), (IN, "cloakroom", -3.6, 22.4, F, ""), (IN, "long room", -8.5, 0, F, "second dining room"), (IN, "long room south", -8.5, -21, F, ""), (IN, "servery", 1.5, 2, F, "counters"), (IN, "passage", 3, -2, F, "between the two back stairs"), (IN, "kitchen", 3.4, -12, F, ""), (IN, "kitchen south", 1.5, -22, F, ""), (IN, "dish room", 13.6, 2.7, F, "end of the dish belt"), (IN, "bakery", 11, -17, F, ""), (IN, "chef's office", 12.8, -6, F, ""), (IN, "gallery north", 17.1, 2, F, "glass gallery over the arcade"), (IN, "gallery south", 17.1, -22, F, ""), (IN, "west wing", -17.0, 17.4, F, "manager's office"), (IN, "east wing", 26.5, 17.4, F, "staff room"),
    (UP_, "minstrel gallery", 3.9, 17.4, U, "looks down into the hall"), (UP_, "map room", 2.9, 20.4, U, ""), (UP_, "small dining room", 0, 21, U, ""), (UP_, "balcony", 3.9, 24.3, U, "three bays over the front door"),
    (CE, "receiving hall", 1.5, -18, C, "two floors high"), (CE, "boiler", -8.5, -4, C, ""), (CE, "dry store", -8.5, -18, C, ""), (CE, "cold stores", 11.5, -17.4, C, ""), (CE, "mezzanine west", -8.5, -18, M, "lockers and laundry"), (CE, "steel bridge", 1.5, -10.4, M, "across the receiving hall"), (CE, "mezzanine east", 11, -18, M, "over the cold stores"),
): kit.place(grp, name, (x, y, z), note)
outside.build(globals())
if "--bare" not in sys.argv:
    import dress  # noqa: E402
    dress.build(globals())
# The middle bays of the wing hang on the two nearest columns of their line: one gone is carried by the next, a whole row is not.
for p in kit.panels:
    if p.name.startswith("colm"): p.props["supports"] = p.name.replace("colm", "col")
    fam = p.name.split(".")[0]
    if fam in ("f", "ml", "mr") and p.kind == "floor" and p.name.count(".") == 1:
        x, y = p.center[:2]; i = min((0, 1), key=lambda k: abs((-3.5, 6.6)[k] - x)); ys = (-22.0, -17.2, -12.4, -7.2, -2.2)
        if abs((-3.5, 6.6)[i] - x) < 3.1: p.props["supports"] = ",".join(f"{'colm' if fam == 'f' else 'col'}{i}{j}" for j in sorted(range(5), key=lambda j: abs(ys[j] - y))[:2])
P.beds(kit, s, land, [((XW, -24.9), (XW, 2.9), C)])
P.dig(h, HERE, [([(-13.2, -24.6), (15.3, -24.6), (15.3, -0.2), (-13.2, -0.2)], -3.75)], land)
P.clear(h, HERE, land)
P.sills(h, sh, pv, lw, kit.upper)
q = kit.panel("sill.stair", "parapet", "steelDeck", (7.14, YR + 0.12, U - 0.043), 0, 0, (1.45, 0.1, 0.44), 3, supports="u.2"); q.mesh((7.14, YR + 0.12, U)).box((-0.72, -0.22, -0.05), (0.72, 0.22, 0.007), "planks#6d4a30@0.3", "z-")
P.far_away(h, sh, pv, lw, kit.upper, also=("bal.",))
h.finish()
