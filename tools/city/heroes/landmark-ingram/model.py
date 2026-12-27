"""Bruce and Gloria Ingram Hall. python3 tools/city/heroes/landmark-ingram/model.py

y points north-east, to Woods Street. The street front has five storeys. The hill rises two of them, so the courtyard behind
opens on the third. Outline from the survey, sizes read off photographs against it, rooms from the university's own room list.
What is known and what is guessed is in NOTES.md.
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "science-kit"))
from lab import *  # noqa: E402,F403
import lab  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
from inside import Looks  # noqa: E402

TAN, BROWN, STONE, SOFFIT = "brickTan#c5b192@0.25", "brickRed#80675b@0.3", "concrete#d6ccb8@0.2", "stucco#e3d8bd@0.2"
TILE, TIMBER, GUTTER, RED = "clayTile#a25f48@0.35", "paint#3a2a24@0.2", "paint#4a3029@0.25", "membrane#79504a@0.5"
WALL, OLIVE, OAK, POLISHED = "paint#ddd6c6@0.08", "paint#8c7a58@0.1", "paint#96775a@0.05", "granite#a39d8d@0.1"
CARPET, LABFLOOR, LOBBY, CEIL = "carpet#5c564c@0.2", "granite#b9b6ad@0.05", "granite#c4c0b6@0.05", "ceilingTile#dcdbd6@0.08"
PAVER, WALK, MULCH = "brickRed#9b6d5b@0.4", "concrete#c6bfb0@0.4", "gravelRoof#4f3b2c@0.6"
b.looks = LOOK = Looks(WALL, None, None, "paint#6d6a64@0.1", OAK, "paint#4b4a48@0.1")
halls.WHITEWALL = WALL
L = [0.1, 5.2, 10.0, 14.6, 19.2]; TOP = 23.7; DECK = 27.4; LV = L + [TOP]
W = lab.Frame(0, 0, math.pi / 4); E = lab.Frame()  # W: u runs along the west wing toward the lobby, v toward the lawn
ground = json.loads((HERE / "ground.json").read_text())


def land(x, y):
    g, st, r = ground["rows"], ground["step"], ground["reach"]; u, v = (x + r) / st, (y + r) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


# ---- Openings.
def win(k, w=1.45, spandrel=True, **more): return dict(w=w, h=2.35, sill=0.95, cols=2 if w < 2 else round(w / 0.75), rows=2, frame=FRAME, pane=GLASS, deep=0.2, under=spandrel, blind=(0, 0.35, 0, 0.6, 0, 0)[(k * 5 + round(w * 7)) % 6], **more)
def door(w=2.0, h_=2.4, **more): return dict(w=w, h=h_, door=True, cols=2 if w > 1.5 else 1, rows=1, frame=FRAME, pane=GLASS, deep=0.25, **more)
def slot(w, top=4.45): return dict(w=w, h=top, sill=0.05, cols=round(w / 1.2), rows=4, frame=FRAME, pane="clear", deep=0.3, build="curtainWall")


UNIT = 3.34
def front(k, length, skip=0.0, special=None):
    """n n W n n n n W n n, the rhythm of both street fronts, read from the photographs."""
    edge = (length - 12 * UNIT) / 2; row, at = [(0, edge, None)], edge
    for i, c in enumerate("nnWnnnnWnn"):
        w = UNIT * (2 if c == "W" else 1); o = win(k, 4.9 if c == "W" else 1.45)
        row.append((at, at + w, (special or {}).get(i, o))); at += w
    row.append((at, length, None))
    return [q for q in row if q[1] > skip + 0.2]


def mats(k): return BROWN if k == 4 else TAN


sh = Shell(h, L, TOP, TAN)
_bay = sh.bay
def bay(f, k, i, s0, s1, lo, hi, o, *rest):
    """Adds the brown brick under each window, the bays of brown brick and the stone courses."""
    if sh.wall == TAN and k == 4: o = {**(o or {}), "wall": BROWN} if o else None; sh.wall = BROWN; p = _bay(f, k, i, s0, s1, lo, hi, o, *rest); sh.wall = TAN
    else: p = _bay(f, k, i, s0, s1, lo, hi, o, *rest)
    m = f.mesh(p); plain = sh.wall == TAN
    if not plain: return p
    if o and o.get("under"):
        c = (s0 + s1) / 2; w = o["w"] / 2; wide = o["w"] > 3; z = lo + o["sill"]
        if k in (1, 2, 3): m.upright([(c - w, z - (0.85 if not wide else 0.95)), (c + w, z - (0.85 if not wide else 0.95)), (c + w, z - 0.1), (c - w, z - 0.1)], 0.012, BROWN)
        if wide and k < 4: m.upright([(c - w, z + o["h"] + 0.02), (c + w, z + o["h"] + 0.02), (c + w, hi), (c - w, hi)], 0.012, BROWN)
        m.box((c - w - 0.05, 0, z - 0.1), (c + w + 0.05, 0.07, z), STONE, "y-")
    if f.name in ("ef", "ef-", "wf") and i in (0, 3, 4, 7, 8, 10):  # copper downpipes at the wide bays
        m.box((s1 - 0.07, 0.02, lo), (s1 + 0.07, 0.17, hi), GUTTER, "z- z+ y-")
    if k == 4 and not (o and o.get("w", 0) > 3): m.box((s0, 0, lo + 0.1), (s1, 0.08, lo + 0.5), STONE, "y- x- x+")
    elif k in (2, 3): m.box((s0, 0, lo + 0.1), (s1, 0.03, lo + 0.2), TAN, "y- x- x+")
    return p
sh.bay = bay

# ---- Outer walls, clockwise. Corners come from the survey.
m0, m1, m2, m3 = W(-41.9, 32.67), (-24.0, 22.2), (-16.8, 22.2), (-11.9, 17.3); mid = (-13.45, 18.85)
run, low = sh.run, -1.3
run("wf", m0, m1, (1, 2, 3, 4), lambda k, n: front(k, n), foot=3.6)
YARD0, YARD1 = -23.0, -5.0
yard = W(-17, 32.67); n0 = math.dist(yard, m1)
run("wf0", yard, m1, (0,), lambda k, n: [(0, 1.2, None), (1.2, 4.2, door(2.0)), (4.2, 7.6, win(0, spandrel=False)), (7.6, 11.4, dict(w=2.8, h=3.0, door=True, solid="corrugated#8d8f8e@0.3", build="rollDoor", cols=1, rows=1, frame=FRAME, deep=0.2)), (11.4, n, None)], foot=low)
run("slot", m1, m2, (0, 1, 2, 3, 4), lambda k, n: [(0, 1.9, None), (1.9, 5.3, slot(3.0) if k in (1, 2, 3) else (win(k) if k else door(2.0))), (5.3, n, None)], foot=low)
run("fac", m2, mid, (0, 1, 2), lambda k, n: [(0, n, win(k) if k else None)], foot=low)
run("fac+", m2, m3, (3, 4), lambda k, n: even(n, 3.3, win(k)))
run("tow", (-11.9, 16.5), (-5.4, 16.5), (3, 4), lambda k, n: [(0, 1.0, None), (1.0, 5.5, dict(w=4.1, h=2.75, door=True, cols=4, rows=1, frame=FRAME, pane=GLASS, deep=0.25)), (5.5, n, None)] if k == 3 else even(n, 3.2, win(k, 1.7)))
run("tow-", m3, (-11.9, 16.5), (3, 4), lambda k, n: [(0, n, None)])
run("rec", (-5.4, 16.5), (-1.4, 16.5), (3, 4), lambda k, n: [(0, n, win(k) if k == 4 else door(1.1))], wall=BROWN)
run("ee", (-1.4, 16.5), (-1.4, 24), (3, 4), lambda k, n: even(n, 3.6, win(k)))
# Roll-up doors of glass between the makerspace and its patio, behind the arcade.
roll = dict(w=4.2, h=3.5, door=True, build="rollDoor", cols=4, rows=1, frame=FRAME, pane="clear", deep=0.2)
big = dict(w=2.0, h=2.6, sill=0.75, cols=2, rows=2, frame=FRAME, pane="clear", deep=0.2)
wide = {**big, "w": 4.6, "cols": 5}
ef = run("ef", (-1.4, 24), (40.7, 24), (3, 4), lambda k, n: front(k, n))
run("ef-", (2.74, 24), (40.7, 24), (1, 2), lambda k, n: [(max(a - 4.14, 0), z - 4.14, o if a > 4.14 else None) for a, z, o in front(k, n + 4.14, 4.14)])
run("ef0", (2.74, 24), (40.7, 24), (0,), lambda k, n: [(0, 3.3, None), (3.3, 6.6, big), (6.6, 12.2, roll), (12.2, 15.5, big), (15.5, 21.1, wide), (21.1, 24.4, big), (24.4, 30.0, roll), (30.0, 33.6, big), (33.6, n, big)], wall="stucco#d9ccac@0.25", foot=low)
run("e6", (40.7, 24), (40.7, 20.9), (0, 1, 2, 3, 4), lambda k, n: [(0, n, None)], foot=low)
run("e7", (40.7, 20.9), (45.2, 20.9), (0, 1, 2, 3, 4), lambda k, n: [(0, n, slot(3.4))], foot=low)
run("e8", (45.2, 20.9), (45.2, 5.8), (0, 1, 2, 3, 4), lambda k, n: [(0, 3.7, None), (3.7, 7.4, None), (7.4, 11.2, None), (11.2, n, door(1.1) if k == 0 else None)], foot=low)
run("e9", (45.2, 5.8), (40.7, 5.8), (0, 1, 2, 3, 4), lambda k, n: [(0, n, None)], foot=low)
dock = dict(w=4.4, h=3.9, door=True, build="rollDoor", solid="corrugated#a7a9a6@0.35", cols=1, rows=1, frame=FRAME, deep=0.2)
run("e10", (40.7, 5.8), (40.7, -21.1), (0, 1, 2, 3, 4), lambda k, n: [(0, 2.6, None), (2.6, 5.4, door(1.1, reveal="concreteWorn#8a8273@0.62")), (5.4, 11.4, dock), (11.4, 15.2, None), (15.2, 19, None), (19, 23, None), (23, n, None)] if k == 0 else even(n, 3.6, win(k), skip=(0,) if k < 1 else ()), foot=low)
run("e11", (40.7, -21.1), (30.6, -21.1), (0, 1, 2, 3), lambda k, n: even(n, 3.4, win(k) if k > 1 else None), foot=low)
run("e11+", (40.7, -21.1), (24.7, -21.1), (4,), lambda k, n: [(0, 3.2, win(4)), (3.2, 6.4, win(4)), (6.4, 9.6, win(4)), (9.6, 12.8, door(1.1)), (12.8, n, None)])
run("e12", (30.6, -21.1), (30.6, -24), (0, 1, 2, 3), lambda k, n: [(0, n, None)], foot=low)
run("e13", (30.6, -24), (20.1, -24), (0, 1, 2, 3), lambda k, n: even(n, 3.5, None if k < 2 else win(k, spandrel=False), skip=()) if k != 2 else [(0, 3.5, win(2, spandrel=False)), (3.5, 7.0, door(2.0)), (7.0, n, win(2, spandrel=False))], foot=low)
run("e14", (20.1, -24), (20.1, 0), (0, 1, 2, 3), lambda k, n: even(n, 3.43, None if k < 2 else win(k, spandrel=False), skip=() if k != 2 else ()) if k != 2 else [(0, 3.4, win(2)), (3.4, 7.0, slot(2.6)), (7.0, 10.4, win(2)), (10.4, 13.8, win(2)), (13.8, 17.2, door(1.1)), (17.2, 20.6, win(2)), (20.6, n, None)], foot=low)
glassdoors = dict(w=5.2, h=2.7, door=True, cols=5, rows=1, frame=FRAME, pane="clear", deep=0.2)
run("e15", (20.1, 0), (-12.9, 0), (0, 1, 2, 3), lambda k, n: even(n, 3.3, None) if k < 2 else [(0, 3.3, None), (3.3, 6.6, win(k)), (6.6, 9.9, win(k)), (9.9, 13.2, win(k)), (13.2, 16.5, win(k)), (16.5, 19.8, win(k)), (19.8, 23.4, None), (23.4, 29.4, glassdoors if k == 2 else {**win(k), "w": 4.8, "cols": 6}), (29.4, n, None)], foot=low)
back0, back1, back2, back3 = (-12.9, -4.18), (-14.3, -5.65), (-11.4, -8.5), (-28.3, -25.5)
run("e16", (-12.9, 0), back0, (1, 2, 3), lambda k, n: [(0, n, None)], foot=4.0)
run("e17", back0, back1, (1, 2, 3, 4), lambda k, n: [(0, n, None)], foot=4.0)
run("e18", back1, back2, (1, 2, 3, 4), lambda k, n: [(0, n, None)], foot=4.0)
run("wb", back2, back3, (1, 2, 3, 4), lambda k, n: even(n, 3.4, win(k) if k > 1 else None, ends=0.0), foot=4.0)
ends = [back3, (-31.2, -22.7), (-33.9, -25.4), (-38.85, -20.5)]
for i, (p, q) in enumerate(zip(ends, ends[1:])): run(f"we{i}", p, q, (1, 2, 3, 4), lambda k, n: [(0, n, win(k) if k > 1 and n > 3.6 else None)], foot=4.0)
# Fifth floor over the arcade of the courtyard.
run("s1", (24.7, -21.1), (24.7, -28.1), (4,), lambda k, n: [(0, 3.4, door(1.1)), (3.4, n, None)])
grille = dict(w=2.6, h=2.3, sill=1.2, cols=8, rows=7, frame="paint#2c2826@0.2", pane="paint#141618@0.1", deep=0.3, trim=STONE, ring=0.3)
run("s2", (24.7, -28.1), (16.07, -28.1), (4,), lambda k, n: even(n, 4.3, grille), wall=TAN.replace("0.25", "0.26"))
run("s3", (16.07, -28.1), (16.07, -19.5), (4,), lambda k, n: [(0, 2.2, None), (2.2, 6.4, grille), (6.4, n, None)], wall=TAN.replace("0.25", "0.26"))
run("s3b", (16.07, -19.5), (16.7, -19.5), (4,), lambda k, n: [(0, n, None)])
run("s4", (16.7, -19.5), (16.7, -3.6), (4,), lambda k, n: even(n, 3.8, win(4)))
run("s5", (16.7, -3.6), (-12.9, -3.6), (4,), lambda k, n: even(n, 3.6, win(4)))
run("s6", (-12.9, -3.6), back0, (4,), lambda k, n: [(0, n, None)])
# The stair at the west end.
core = [W(-46.4, 27.8), W(-41.95, 27.8), W(-41.95, 13.0), W(-46.4, 13.0)]
run("c0", core[0], core[1], (1, 2, 3, 4), lambda k, n: [(0, n, slot(3.3))], foot=4.2)
run("c1", core[1], W(-41.9, 32.67), (1, 2, 3, 4), lambda k, n: [(0, n, win(k))], foot=3.6)
run("c2", core[2], core[3], (1, 2, 3, 4), lambda k, n: [(0, n, None)], foot=4.6)

# ---- Floors.
S1 = well(43.0, 11.2, L[0], L[1]); S3 = well(-8.65, 9.4, L[2], L[3])
R = [m0, m1, m2, m3, (-11.9, 16.5), (-1.4, 16.5), (-1.4, 24), (40.7, 24), (40.7, 20.9), (45.2, 20.9), (45.2, 5.8), (40.7, 5.8), (40.7, -21.1), (30.6, -21.1), (30.6, -24), (20.1, -24), (20.1, 0), (-12.9, 0), back0, back1, back2, back3, *ends[1:]]
R5 = R[:12] + [(40.7, -21.1), (24.7, -21.1), (24.7, -28.1), (16.07, -28.1), (16.07, -4.18), back0, back1, back2, back3, *ends[1:]]
R1 = [W(-17, 32.67), m1, m2, m3, (-11.9, 16.5), (-1.4, 16.5), (-1.4, 24), *R[7:18], W(-17, 9.12)]
P_ = lambda name, ring, z, t, build, st, over, under, **more: pieces(kit, b, name, ring, z, t, build, st, over, under, **more)
P_("f0", R1, L[0], 0.4, "slab", 0, POLISHED, None)
EB = [mid, (-13.45, 30.0), (2.74, 30.0), (2.74, 24), (-1.4, 24), (-1.4, 16.5), (-11.9, 16.5), m3]
P_("f0e", EB, L[0], 0.4, "slab", 0, LOBBY, None)
FLOORS = {1: LABFLOOR, 2: CARPET, 3: CARPET, 4: LABFLOOR}
for k in (1, 2, 3): P_(f"f{k}", R, L[k], 0.3, "slab", k, FLOORS[k], CEIL if k > 1 else "paint#33312e@0.2", holes=[S1] + ([S3] if k == 3 else []))
P_("f4", R5, L[4], 0.3, "slab", 4, FLOORS[4], CEIL, holes=[S1, S3], shown=True)

# ---- The entry block on Woods Street: the big arch, five small windows, the name, a terrace on top.
Z4 = L[3]; f = Facade(kit, "eb", (-13.45, 30.0), (2.74, 30.0), 1, 1); C = 8.1
ARCH = lambda grow=0.0: Arch(C, 4.65 + grow, L[0] + 3.35, "round", n=28)
for tag, s0, s1, op in (("l", 0, C - 6.1, None), ("m", C - 6.1, C + 6.1, (C - 4.65, L[0], C + 4.65, L[0] + 7.4)), ("r", C + 6.1, 16.19, None)):
    p = f.panel(f"eb.{tag}", s0, s1, low, 9.9, "limestone", 0.9, 0, opening=op); m = f.mesh(p)
    m.pierced(s0, s1, L[0] - 0.4, 9.9, 0, TAN, ARCH(1.35) if op else None, L[0]); b_ = f.mesh(p, True); b_.pierced(s0, s1, L[0], 9.9, -0.9, WALL, ARCH() if op else None, L[0], -1)
    if op:
        for i, (g0, g1, out) in enumerate(((1.35, 0.95, 0.10), (0.95, 0.5, -0.04), (0.5, 0.0, -0.18))):
            m.band(ARCH(g0).outline(L[0]), ARCH(g1).outline(L[0]), -0.35, out, STONE)
        m.reveal(ARCH(), L[0], -0.9, -0.3, STONE)
    else: m.box((s0, 0, L[0] - 0.4), (s1, 0.06, L[0] + 0.5), STONE, "y- z-")
for i in range(5):
    s0, s1 = 16.19 * i / 5, 16.19 * (i + 1) / 5; c = C + (i - 2) * 2.35; w, zz = (0.8, 1.55) if i in (1, 2, 3) else (0.55, 1.15); s0, s1 = (0 if i == 0 else c - 1.175), (16.19 if i == 4 else c + 1.175)
    p = f.panel(f"eb.u{i}", s0, s1, 9.9, 15.9, "limestone", 0.7, 2, opening=(c - w, 11.0, c + w, 11.0 + zz)); m = f.mesh(p); a = Arch(c, w, 11.0 + zz, "flat")
    m.pierced(s0, s1, 9.9, 14.35, 0, TAN, a, 11.0); m.upright([(s0, 14.35), (s1, 14.35), (s1, 15.9), (s0, 15.9)], 0.05, STONE); m.box((s0, 0, 14.3), (s1, 0.09, 14.42), STONE, "y- x- x+"); m.reveal(a, 11.0, -0.7, 0, STONE); m.band(Arch(c, w + 0.2, 11.2 + zz, "flat").outline(10.82), a.outline(11.0), 0, 0.05, STONE)
    f.mesh(p, True).pierced(s0, s1, 9.9, 14.3, -0.7, WALL, a, 11.0, -1); m.upright([(s0, Z4), (s1, Z4), (s1, 15.9), (s0, 15.9)], -0.7, TAN, -1); m.box((s0, -0.76, 15.9), (s1, 0.12, 16.05), STONE, "" if i in (0, 4) else "x- x+")
    q = f.panel(f"eb.w{i}", c - w, c + w, 11.0, 11.0 + zz, "glass", 0.1, 2, kind="window", out=-0.45); lab.glaze(f.mesh(q), a, 11.0, -0.45, 2 if w > 0.6 else 1, 1, FRAME, "clear")
    if i == 2: m.text("BRUCE AND GLORIA", (C, 0.05, 15.18), 0.48, "paint#3a2c26@0.1", 0.03, right=(-1, 0, 0), fit=15, font="serif"); m.text("INGRAM HALL", (C, 0.05, 14.55), 0.48, "paint#3a2c26@0.1", 0.03, right=(-1, 0, 0), fit=15, font="serif")
# Side walls of the block, with a window on each floor.
for tag, a, z in (("w", mid, (-13.45, 30.0)), ("e", (2.74, 30.0), (2.74, 24.0))):
    g = Facade(kit, f"eb{tag}", a, z, 0, 0); n = 2 if g.length > 8 else 1
    for lo, hi, k in ((low, L[1], 0), (L[1], L[2], 1), (L[2], 15.9, 2)):
        for i in range(n):
            s0, s1 = g.length * i / n, g.length * (i + 1) / n; c = (s0 + s1) / 2; o = (c - 0.75, lo + 1.5, c + 0.75, lo + 3.7) if k else None; ar = Arch(c, 0.75, lo + 3.7, "flat") if o else None
            p = g.panel(f"eb{tag}.{k}.{i}", s0, s1, lo, hi, "limestone", 0.4, k, opening=o); m = g.mesh(p); m.pierced(s0, s1, max(lo, -0.3), hi, 0, STONE if k == 0 else TAN, ar, lo + 1.5); g.mesh(p, True).pierced(s0, s1, max(lo, L[0]), min(hi, 14.3), -0.4, WALL, ar, lo + 1.5, -1)
            if k == 2: m.upright([(s0, Z4), (s1, Z4), (s1, hi), (s0, hi)], -0.4, TAN, -1); m.box((s0, -0.46, hi), (s1, 0.1, hi + 0.15), STONE)
            if o: m.reveal(ar, lo + 1.5, -0.4, 0, STONE); m.band(Arch(c, 0.92, lo + 3.87, "flat").outline(lo + 1.35), ar.outline(lo + 1.5), 0, 0.05, STONE); q = g.panel(f"eb{tag}.{k}.{i}w", c - 0.75, c + 0.75, lo + 1.5, lo + 3.7, "glass", 0.1, k, kind="window", out=-0.2); lab.glaze(g.mesh(q), ar, lo + 1.5, -0.2, 2, 2, FRAME, GLASS)
P_("terrace", EB, Z4, 0.35, "slab", 3, "tileFloor#a59b93@0.4", "paint#4a4744@0.1", shown=True, edge="paint#4a4744@0.1")
# Glass wall inside the arch: doors below, a grid of panes above.
g = Facade(kit, "lobby", (-10.35, 28.6), (-0.35, 28.6)); marks = [0, 2.3, 4.0, 6.0, 7.7, 10.0]
for i, (s0, s1) in enumerate(zip(marks, marks[1:])):
    dr = i in (1, 3); c = (s0 + s1) / 2; hw = (s1 - s0) / 2
    p = g.panel(f"lobby.d{i}", s0, s1, L[0], L[0] + 2.65, "metalDoor" if dr else "curtainWall", 0.12, 0, kind="door" if dr else "window", supports="f0e.0"); lab.glaze(g.mesh(p), Arch(c, hw, L[0] + 2.65, "flat"), L[0], 0, 2, 1 if dr else 2, FRAME, "clear", dr)
    for j, (z0, z1) in enumerate(((L[0] + 2.65, L[0] + 5.3), (L[0] + 5.3, 8.6))):
        p = g.panel(f"lobby.u{i}.{j}", s0, s1, z0, z1, "curtainWall", 0.12, 1, kind="window", supports="eb.m"); lab.glaze(g.mesh(p), Arch(c, hw, z1, "flat"), z0, 0, 2, 3, FRAME, "clear")
# ---- One-storey stone and brick skirt along the street, with four arches to the east and one to the west.
AT, AW = 5.6, 6.5
ark, _ = arches(sh, "ark", (6.4, 30.04), (31.6, 30.04), [3.2, 9.5, 15.8, 22.1], 2.35, 2.7, 0.02, AW, low, 0.8, TAN, STONE, 0, cope=STONE)
for name, a, z, lat in (("fl.e", (2.74, 30.5), (6.4, 30.5), 1), ("fl.w", (-17.1, 30.5), (-13.45, 30.5), 1), ("fl.c", (31.6, 30.04), (34.1, 30.04), 0), ("fl.d", (34.1, 30.04), (34.1, 24.0), 0)):
    g = Facade(kit, name, a, z, 1 if name != "fl.c" else 0, 1); n = g.length; hole = (n / 2 - 0.65, 1.1, n / 2 + 0.65, 3.6); p = g.panel(name, 0, n, low, AW, "limestone", 0.6, 0, opening=hole); m = g.mesh(p); ar = Arch(n / 2, 0.65, 3.6, "flat"); m.pierced(0, n, -0.4, AW, 0, STONE, ar, 1.1); m.pierced(0, n, 0, AW, -0.6, STONE, ar, 1.1, -1); m.reveal(ar, 1.1, -0.6, 0, STONE); m.box((0, -0.66, AW), (n, 0.1, AW + 0.12), STONE)
    if lat:
        for i in range(1, 5): m.box((n / 2 - 0.65 + 0.26 * i - 0.03, -0.3, 1.1), (n / 2 - 0.65 + 0.26 * i + 0.03, -0.24, 3.6), TIMBER, "z- z+")
        for i in range(1, 9): m.box((n / 2 - 0.65, -0.3, 1.1 + 0.278 * i - 0.03), (n / 2 + 0.65, -0.24, 1.1 + 0.278 * i + 0.03), TIMBER, "x- x+")
aw_, _ = arches(sh, "akw", (-31.3, 30.0), (-17.1, 30.0), [8.9], 2.35, 2.7, 0.02, AW, low, 0.8, TAN, STONE, 0, cope=STONE)
y0, y1, y2 = W(YARD0, 32.67), W(YARD0, 43.2), W(YARD1, 43.2)
for name, pts, tops in (("yw", [y0, y1], AW), ("yn", [y1, y2, (-31.3, 30.0)], AW)):
    for i, (p0, p1) in enumerate(zip(pts, pts[1:])):
        g = Facade(kit, f"{name}{i}", p0, p1, 0, 0); n = max(1, round(g.length / 3.6))
        for j in range(n):
            s0, s1 = g.length * j / n, g.length * (j + 1) / n; gate = name == "yn" and i == 0 and j == n - 1; o = ((s0 + s1) / 2 - 0.7, L[0], (s0 + s1) / 2 + 0.7, 2.5) if False else None
            p = g.panel(f"{name}{i}.{j}", s0, s1, low, tops, "brick", 0.4, 0); m = g.mesh(p); m.upright([(s0, -0.6), (s1, -0.6), (s1, tops - 0.9), (s0, tops - 0.9)], 0, TAN); m.upright([(s0, tops - 0.9), (s1, tops - 0.9), (s1, tops), (s0, tops)], 0.03, STONE); m.upright([(s0, -0.1), (s1, -0.1), (s1, tops), (s0, tops)], -0.4, "stucco#cfc6b2@0.5", -1); m.box((s0, -0.46, tops), (s1, 0.1, tops + 0.15), STONE, "x- x+")
# Wall between the bicycle porch and the plant yard, with a gate.
g = Facade(kit, "yd", W(YARD1, 43.0), W(YARD1, 32.7));
for j, (s0, s1, o) in enumerate(((0, 3.4, None), (3.4, 6.9, door(1.8, solid="paint#4a4d4f@0.2")), (6.9, g.length, None))): sh.bay(g, 0, j, s0, s1, 0.02, AT - 0.3, o, False, AT - 0.3, None, True, j == 0, j == 2, low, None)
WESTROOF = [W(YARD1, 32.67), W(YARD1, 43.2), (-31.3, 30.0), (-13.45, 30.0), mid, m2, m1]
P_("roofE", [(2.74, 24.0), (2.74, 30.0), (34.1, 30.0), (34.1, 24.0)], AT, 0.3, "slab", 1, RED, SOFFIT, shown=True, kind="roof"); P_("roofW", WESTROOF, AT, 0.3, "slab", 1, RED, SOFFIT, shown=True, kind="roof")
P_("porchE", [(2.74, 24.0), (2.74, 30.6), (34.1, 30.6), (34.1, 24.0)], 0.06, 0.5, "slab", 0, WALK, None, shown=True, edge=WALK); P_("porchW", WESTROOF, 0.06, 0.5, "slab", 0, WALK, None, shown=True); P_("yard", [y0, y1, y2, W(YARD1, 32.67)], 0.06, 0.5, "slab", 0, "concrete#a9a59b@0.6", None, shown=True)

# ---- Courtyard arcade, two storeys tall, and the corner tower with its own roof.
Z3 = L[2]; TOPB = 20.1
a1, _ = arches(sh, "bk", (11.2, -4.18), (-1.2, -4.18), [3.4, 9.0], 2.45, 5.0, Z3, TOPB, 8.6, 0.8, TAN, STONE, 2, cope=STONE)
g = Facade(kit, "bkc", (16.07, -4.18), (11.2, -4.18), 0, 0); p = g.panel("bkc", 0, g.length, 8.6, TOPB, "limestone", 0.8, 2, opening=(1.9, Z3 + 0.9, 3.1, Z3 + 4.6)); m = g.mesh(p); ar = Arch(2.5, 0.6, Z3 + 4.6, "flat")
for y, o in ((0, 1), (-0.8, -1)): m.pierced(0, g.length, Z3, Z3 + 5.0, y, STONE, ar, Z3 + 0.9, o); m.upright([(0, Z3 + 5), (g.length, Z3 + 5), (g.length, TOPB), (0, TOPB)], y, TAN, o)
m.reveal(ar, Z3 + 0.9, -0.8, 0, STONE); m.box((0, -0.86, TOPB), (g.length, 0.1, TOPB + 0.12), STONE)
a2, _ = arches(sh, "bs", (16.07, -19.5), (16.07, -4.18), [4.0, 10.6], 2.45, 5.0, Z3, TOPB, 8.6, 0.8, TAN, STONE, 2, cope=STONE)
a3, _ = arches(sh, "tw", (16.07, -28.1), (16.07, -19.5), [4.3], 2.9, 5.2, Z3, L[4] - 0.05, 8.6, 0.8, TAN, STONE, 2)
a4, _ = arches(sh, "ts", (24.7, -28.1), (16.07, -28.1), [2.2, 6.5], 1.65, 5.6, Z3, L[4] - 0.05, 8.6, 0.8, TAN, STONE, 2)
a5, _ = arches(sh, "tl", (31.3, -28.1), (24.7, -28.1), [1.7, 5.0], 1.3, 5.6, Z3, TOPB, 8.6, 0.8, TAN, STONE, 2, cope=STONE)
a6, _ = arches(sh, "te", (31.3, -21.5), (31.3, -28.1), [3.3], 2.0, 5.2, Z3, TOPB, 8.6, 0.8, TAN, STONE, 2, cope=STONE)
P_("roofS", [(24.7, -28.1), (24.7, -21.1), (31.3, -21.1), (31.3, -28.1)], L[4], 0.3, "slab", 4, RED, SOFFIT, shown=True)
# The arched doorway of the courtyard, deeper than the arcade beside it.
g = Facade(kit, "ba", (-1.2, -5.4), (-11.4, -5.4), 1, 0); C2 = 5.1; BA = lambda grow=0.0: Arch(C2, 3.1 + grow, Z3 + 3.6, "round", n=24)
p = g.panel("ba", 0, 10.2, 8.4, 21.4, "limestone", 0.9, 2, opening=(C2 - 3.1, Z3, C2 + 3.1, Z3 + 6.3)); m = g.mesh(p); m.pierced(0, 10.2, Z3 - 0.4, 21.4, 0, TAN, BA(1.1), Z3); m.pierced(0, 10.2, Z3, 21.4, -0.9, TAN, BA(), Z3, -1)
for g0, g1, out in ((1.1, 0.75, 0.1), (0.75, 0.38, -0.04), (0.38, 0.0, -0.18)): m.band(BA(g0).outline(Z3), BA(g1).outline(Z3), -0.35, out, STONE)
m.reveal(BA(), Z3, -0.9, -0.3, STONE); m.box((0, -0.96, 21.4), (10.2, 0.12, 21.56), STONE); m.upright([(0, 20.8), (10.2, 20.8), (10.2, 21.4), (0, 21.4)], 0.04, STONE)
m.text("BRUCE AND GLORIA", (C2, 0.0, 19.62), 0.44, "paint#3a2c26@0.1", 0.03, right=(-1, 0, 0), fit=9.6, font="serif"); m.text("INGRAM HALL", (C2, 0.0, 19.02), 0.44, "paint#3a2c26@0.1", 0.03, right=(-1, 0, 0), fit=9.6, font="serif")
for tag, a, z in (("e", (-1.2, -0.4), (-1.2, -5.4)), ("w", (-11.4, -5.4), (-11.4, -0.4))):
    g = Facade(kit, f"ba{tag}", a, z); p = g.panel(f"ba{tag}", 0, g.length, 8.6, 21.4, "brick", 0.4, 2); m = g.mesh(p); m.upright([(0, Z3 - 0.4), (g.length, Z3 - 0.4), (g.length, 21.4), (0, 21.4)], 0, TAN); m.upright([(0, Z3), (g.length, Z3), (g.length, 21.4), (0, 21.4)], -0.4, TAN, -1); m.box((0, -0.46, 21.4), (g.length, 0.1, 21.56), STONE)
P_("ba.roof", [(-11.4, -5.4), (-11.4, -4.18), (-1.2, -4.18), (-1.2, -5.4)], L[4], 0.3, "slab", 4, RED, SOFFIT, shown=True)

# ---- Roof: deep tiled eaves on dark timbers round a flat deck you can fight on.
# Hair-wide notches let the deck run on to the stair heads, where there are no eaves.
U = [m0, m1, m2, (-11.1, 16.5), (-1.4, 16.5), (-1.4, 24), (45.2, 24), (45.2, 16.8), (40.65, 16.8), (40.65, 5.8), (40.7, 5.8), (40.7, -21.1), (16.07, -21.1), (16.07, -4.18), (-6.98, -4.18), W(-41.9, 1.98), W(-41.9, 12.9), W(-41.85, 12.9), W(-41.85, 27.9), W(-41.9, 27.9)]
IN = [5.6, 5.6, 5.6, 2.2, 5.6, 5.6, 2.2, 0.0, 0.0, 0.0, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 0.0, 0.0, 0.0, 2.2]; EAVE = 23.35
def timbers(p, pts, i, line, eave):
    """Bracket beams under the eaves, and the gutter at the edge."""
    o, d, m_ = line; run_ = lambda q: (q[0] - o[0]) * d[0] + (q[1] - o[1]) * d[1]; dep = lambda q: (q[0] - o[0]) * m_[0] + (q[1] - o[1]) * m_[1]
    lo, hi = min(map(run_, pts)), max(map(run_, pts))
    if min(map(dep, pts)) > -2.2: return
    n = max(1, round((hi - lo) / 2.4)); g_ = p.mesh(None, False, "timber"); ax = p.frame; L_ = lambda x, y, z: p.local((x, y, z)); at = lambda u, v, z: L_(o[0] + d[0] * u + m_[0] * v, o[1] + d[1] * u + m_[1] * v, z)
    zero = p.local((0, 0, 0)); up = tuple(p.local((0, 0, 1))[k] - zero[k] for k in range(3))
    for j in range(n): u = lo + (hi - lo) * (j + 0.5) / n; g_.beam(at(u, -2.2, eave - 0.14), at(u, 0.0, eave - 0.2), 0.22, 0.3, TIMBER, up=up)
    g_.beam(at(lo, -2.4, eave - 0.02), at(hi, -2.4, eave - 0.02), 0.2, 0.26, GUTTER, up=up, caps=False); g_.beam(at(lo, -1.1, eave - 0.06), at(hi, -1.1, eave - 0.06), 0.3, 0.1, TIMBER, up=up, caps=False)
lowline, D, rise = hip(kit, "tile", U, IN, EAVE, 2.4, 0.465, 5, TILE, SOFFIT, CEIL, hang=timbers)
ATTIC = [(-11.9, 7.3, -5.4, 16.5)]
P_("deck", D, DECK, 4.1, "steelDeck", 5, RED, CEIL, shown=True, edge=TAN, holes=ATTIC, step=6.0, kind="roof")
bridges = {(8, 9): None}
n_ = len(D)
for i in range(n_):
    a, z = D[i], D[(i + 1) % n_]; g = Facade(kit, f"par{i}", a, z, 0, 0)
    if g.length < 0.5 or i in (8, 17): continue
    cuts = max(1, round(g.length / 3.8)); gaps = {3: (4.6, 11.7)}.get(i)
    spans = [(g.length * j / cuts, g.length * (j + 1) / cuts) for j in range(cuts)]
    if gaps: spans = [q for a_, z_ in ((0, gaps[0]), (gaps[1], g.length)) for q in [(a_ + (z_ - a_) * j / max(1, round((z_ - a_) / 3.8)), a_ + (z_ - a_) * (j + 1) / max(1, round((z_ - a_) / 3.8))) for j in range(max(1, round((z_ - a_) / 3.8)))]]
    for j, (s0, s1) in enumerate(spans):
        p = g.panel(f"par{i}.{j}", s0, s1, DECK, DECK + 1.15, "brick", 0.35, 6, kind="parapet"); m = g.mesh(p); m.upright([(s0, DECK - 0.02), (s1, DECK - 0.02), (s1, DECK + 1.15), (s0, DECK + 1.15)], 0, TAN); m.upright([(s0, DECK), (s1, DECK), (s1, DECK + 1.15), (s0, DECK + 1.15)], -0.35, TAN, -1); m.box((s0, -0.4, DECK + 1.15), (s1, 0.08, DECK + 1.28), STONE, ("" if j == 0 else "x- ") + ("" if j == len(spans) - 1 else "x+"))
# Hip roofs of the lobby tower, the corner tower and the west pavilion.
def cap(name, x0, y0, x1, y1, z, storey, out, slope, F=E, ceiling=None):
    c = ((x0 + x1) / 2, (y0 + y1) / 2); a, d = (x1 - x0) / 2 + out, (y1 - y0) / 2 + out; r = min(a, d); top = z + r * slope; ridge = [(c[0] - max(a - d, 0), c[1] - max(d - a, 0)), (c[0] + max(a - d, 0), c[1] + max(d - a, 0))]
    P0 = [(c[0] - a, c[1] - d), (c[0] - a, c[1] + d), (c[0] + a, c[1] + d), (c[0] + a, c[1] - d)]
    order = ([P0[0], P0[1], ridge[0]], [P0[1], P0[2], ridge[1], ridge[0]], [P0[2], P0[3], ridge[1]], [P0[3], P0[0], ridge[0], ridge[1]]) if a >= d else ([P0[0], P0[1], ridge[1], ridge[0]], [P0[1], P0[2], ridge[1]], [P0[2], P0[3], ridge[0], ridge[1]], [P0[3], P0[0], ridge[0]])
    for i, pts in enumerate(order):
        uniq = [q for j, q in enumerate(pts) if math.dist(q, pts[j - 1]) > 0.01]
        kit.slope(f"{name}.{i}", [(*F(*q), top if q in ridge else z) for q in uniq], "trussTile", storey, TILE, step=(5, 5), thickness=0.18, back=SOFFIT)
    ring = [F(c[0] - a, c[1] - d), F(c[0] - a, c[1] + d), F(c[0] + a, c[1] + d), F(c[0] + a, c[1] - d)]
    hold = next(p for p in reversed(kit.panels) if p.name.startswith(f"{name}.")); m = hold.mesh(None, False, "eaves"); zero = hold.local((0, 0, 0)); up = tuple(hold.local((0, 0, 1))[k] - zero[k] for k in range(3))
    for p0, p1 in zip(ring, ring[1:] + ring[:1]):
        m.beam(hold.local((*p0, z - 0.02)), hold.local((*p1, z - 0.02)), 0.2, 0.26, GUTTER, up=up); k = max(2, round(math.dist(p0, p1) / 2.2)); n = ((p1[1] - p0[1]) / math.dist(p0, p1), -(p1[0] - p0[0]) / math.dist(p0, p1))
        for j in range(k): t = (j + 0.5) / k; q = (p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t); m.beam(hold.local((*q, z - 0.16)), hold.local((q[0] + n[0] * out, q[1] + n[1] * out, z - 0.16)), 0.2, 0.26, TIMBER, up=up)
    return top
TT = 33.4  # lobby tower: a lookout above the roof, reached by the stair inside it
def tower(name, a, z, bays, lo=DECK, hi=TT, st=6, first=TOP - 0.1):
    g = Facade(kit, name, a, z, 1, 1)
    for j, (s0, s1, o) in enumerate(bays(g.length)):
        c = (s0 + s1) / 2; op = (c - o["w"] / 2, lo + o.get("sill", 0), c + o["w"] / 2, lo + o.get("sill", 0) + o["h"]) if o else None; ar = Arch(c, o["w"] / 2, op[3], "flat") if o else None
        p = g.panel(f"{name}.{j}", s0, s1, lo, hi, "studBrick", 0.35, st, opening=op); m = g.mesh(p); m.pierced(s0, s1, lo, hi, 0, TAN, ar, op and op[1]); g.mesh(p, True).pierced(s0, s1, lo, hi, -0.35, WALL, ar, op and op[1], -1)
        if first < lo: q = g.panel(f"{name}.b{j}", s0, s1, first, lo, "studBrick", 0.35, 5); g.mesh(q).upright([(s0, first), (s1, first), (s1, lo), (s0, lo)], 0, TAN)
        m.box((s0, 0, hi - 0.7), (s1, 0.06, hi - 0.35), STONE, "y- x- x+")
        if o:
            m.reveal(ar, op[1], -0.35, 0, STONE); q = g.panel(f"{name}.{j}w", *(op[0], op[2], op[1], op[3]), "metalDoor" if o.get("door") else "glass", 0.1, st, kind="door" if o.get("door") else "window", out=-0.15); lab.glaze(g.mesh(q), ar, op[1], -0.15, 2 if o["w"] > 1.3 else 1, 2, FRAME, GLASS, bool(o.get("door")))
            if not o.get("door"): m.band(Arch(c, o["w"] / 2 + 0.18, op[3] + 0.18, "flat").outline(op[1] - 0.18), ar.outline(op[1]), 0, 0.05, STONE)
look = dict(w=1.7, h=2.6, sill=0.95)
tower("lt.n", (-11.9, 16.5), (-5.4, 16.5), lambda n: even(n, 3.2, look)); tower("lt.e", (-5.4, 16.5), (-5.4, 7.3), lambda n: even(n, 3.1, look, skip=(1,)), first=DECK); tower("lt.s", (-5.4, 7.3), (-11.9, 7.3), lambda n: [(0, 2.0, None), (2.0, 4.6, dict(w=1.1, h=2.3, door=True)), (4.6, n, None)], first=DECK); tower("lt.w", (-11.9, 7.3), (-11.9, 16.5), lambda n: even(n, 3.1, look, skip=(1,)), first=DECK)
cap("lt.roof", -11.9, 7.3, -5.4, 16.5, TT - 0.65, 7, 1.7, 0.5)
P_("lt.floor", [(-11.9, 7.3), (-11.9, 16.5), (-5.4, 16.5), (-5.4, 7.3)], DECK, 0.3, "slab", 6, "concrete#a7a69f@0.3", WALL, holes=[S3])
TS = 24.3
for i, (a, z) in enumerate((((24.7, -28.1), (16.07, -28.1)), ((16.07, -28.1), (16.07, -19.5)), ((16.07, -19.5), (24.7, -19.5)), ((24.7, -19.5), (24.7, -28.1)))):
    g = Facade(kit, f"ct{i}", a, z, 1, 1); p = g.panel(f"ct{i}", 0, g.length, TOP, TS, "brick", 0.4, 5); g.mesh(p).upright([(0, TOP), (g.length, TOP), (g.length, TS), (0, TS)], 0, TAN); g.mesh(p).upright([(0, TOP), (g.length, TOP), (g.length, TS), (0, TS)], -0.4, WALL, -1)
cap("ct.roof", 16.07, -28.1, 24.7, -19.5, TS - 0.9, 6, 2.2, 0.5)
# Stair heads at both ends of the building.
for tag, F, x0, y0_, x1, y1_ in (("se", E, 40.7, 5.8, 45.2, 16.8),):
    for i, (a, z, dr) in enumerate((((x0, y0_), (x0, y1_), 1), ((x0, y1_), (x1, y1_), 0), ((x1, y1_), (x1, y0_), 0), ((x1, y0_), (x0, y0_), 0))): tower(f"{tag}{i}", F(*a), F(*z), (lambda n, dr=dr: [(0, 2.6, None), (2.6, 5.0, dict(w=1.1, h=2.3, door=True)), (5.0, n, None)] if dr else even(n, 4.2)), hi=30.4, first=TOP)
    P_(f"{tag}.top", [F(x0, y0_), F(x0, y1_), F(x1, y1_), F(x1, y0_)], 30.4, 0.3, "steelDeck", 7, RED, WALL, shown=True, kind="roof", edge=STONE)
cw = [W(-46.4, 13.0), W(-46.4, 27.8), W(-41.95, 27.8), W(-41.95, 13.0)]
for i, (a, z, dr) in enumerate(((cw[0], cw[1], 0), (cw[1], cw[2], 0), (cw[2], cw[3], 1), (cw[3], cw[0], 0))): tower(f"sw{i}", a, z, (lambda n, dr=dr: [(0, 3.4, None), (3.4, 7.0, None), (7.0, 9.8, None), (9.8, 12.4, dict(w=1.1, h=2.3, door=True)), (12.4, n, None)] if dr else even(n, 3.9)), hi=30.4, first=TOP)
P_("sw.top", cw, 30.4, 0.3, "steelDeck", 7, RED, WALL, shown=True, kind="roof", edge=STONE)
# Outside wall of the west stair. Its door is on the half landing, where the hill is.
ZM = (L[1] + L[2]) / 2
g = Facade(kit, "cw", core[3], core[0], 1, 1)
for k in (1, 2, 3, 4):
    for j in range(4):
        s0, s1 = g.length * j / 4, g.length * (j + 1) / 4
        lo, hi = LV[k], LV[k + 1]; dr = k == 1 and j == 2; c = 9.35; o = (c - 0.55, ZM, c + 0.55, ZM + 2.3) if dr else None; p = g.panel(f"cw.{k}.{j}", s0, s1, 4.4 if k == 1 else lo, hi, "studBrick", 0.4, k, opening=o); ar = Arch(c, 0.55, ZM + 2.3, "flat") if o else None
        g.mesh(p).pierced(s0, s1, 4.4 if k == 1 else lo, hi, 0, BROWN if k > 2 else TAN, ar, ZM); g.mesh(p, True).pierced(s0, s1, lo, hi, -0.4, WALL, ar, ZM, -1)
        if dr: g.mesh(p).reveal(ar, ZM, -0.4, 0, STONE); q = g.panel("cw.door", c - 0.55, c + 0.55, ZM, ZM + 2.3, "metalDoor", 0.1, 1, kind="door", out=-0.15); lab.glaze(g.mesh(q), ar, ZM, -0.15, 1, 1, FRAME, GLASS, True)

# ---- Stairs.
for k in range(4): switchback(h, f"east.{k}", E, 43.0, 11.2, L[k], L[k + 1], k)
switchback(h, "east.4", E, 43.0, 11.2, L[4], 23.3, 4); switchback(h, "east.5", E, 43.0, 11.2, 23.3, DECK, 5)
P_("east.l5", [(40.9, 5.9), (40.9, 11.2), (45.0, 11.2), (45.0, 5.9)], 23.3, 0.2, "slab", 5, "concrete#a9a69d@0.3", WALL); P_("east.l6", [(40.9, 5.9), (40.9, 11.2), (45.0, 11.2), (45.0, 5.9)], DECK, 0.2, "slab", 6, "concrete#a9a69d@0.3", WALL)
WV, WU = 18.7, -44.15
for i, (z0, z1) in enumerate(zip(LV[1:4], LV[2:5])): switchback(h, f"west.{i + 1}", W, WU, WV, z0, z1, i + 1)
switchback(h, "west.4", W, WU, WV, L[4], 23.3, 4); switchback(h, "west.5", W, WU, WV, 23.3, DECK, 5)
for k, z in ((1, L[1]), (2, L[2]), (3, L[3]), (4, L[4]), (5, 23.3), (6, DECK)):
    for j, (v0, v1) in enumerate(((13.2, WV),)): slab4(kit, b, f"west.l{k}", [W(-46.1, v0), W(-46.1, v1), W(-41.9, v1), W(-41.9, v0)], z, 0.3, "slab", k, "concrete#a9a69d@0.3", WALL, WALL)
slab4(kit, b, "west.f", [W(-46.1, WV), W(-46.1, 27.6), W(-41.9, 27.6), W(-41.9, WV)], L[1], 0.3, "slab", 1, "concrete#a9a69d@0.3", None, None)
switchback(h, "tower.2", E, -8.65, 9.4, L[2], L[3], 2); switchback(h, "tower.3", E, -8.65, 9.4, L[3], L[4], 3); switchback(h, "tower.4", E, -8.65, 9.4, L[4], 23.3, 4); switchback(h, "tower.5", E, -8.65, 9.4, 23.3, DECK, 5)
P_("tower.l5", [(-11.9, 7.3), (-11.9, 9.4), (-5.4, 9.4), (-5.4, 7.3)], 23.3, 0.2, "slab", 5, "concrete#a9a69d@0.3", WALL)
# The lobby stair: glass sides, oak rail, first flight along the glass wall, second one back above the desk.
flight(h, "grand.1", (-10.6, 21.6, L[0]), (-1.4, 21.6, L[1]), 2.4, 0)
kit.slab("g2w.x", -12.6, 16.6, -10.6, 19.8, L[2], 0.3, "slab", 2, LOBBY, CEIL, edge=OAK)
# ---- Galleries round the lobby. All of them drop into it and shoot across it.
GAL = {1: [("w", -13.05, 19.8, -10.9, 29.4)], 2: [("w", -13.05, 19.8, -10.6, 29.2), ("n", -10.6, 27.0, 0.6, 29.2), ("e", 0.6, 24.0, 2.34, 29.2)]}
for k, list_ in GAL.items():
    for tag, x0, y0_, x1, y1_ in list_: b.tiled(f"gal{k}{tag}", [(x0, y0_, x1, y1_)], L[k], 0.3, "slab", k, LOBBY, CEIL, step=4.0)
kit.slab("g1w.x", -12.6, 16.6, -10.9, 19.8, L[1], 0.3, "slab", 1, LOBBY, CEIL, edge=OAK)
flight(h, "grand.2", (-1.4, 18.2, L[1]), (-10.6, 18.2, L[2]), 2.2, 1, base=L[0])
def gr(name, a, z, k): glass_rail(h, name, (*a, L[k]), (*z, L[k]), 0, k)
gr("r1s", (-10.9, 16.6), (-1.4, 16.6), 1); gr("r1w", (-10.85, 16.6), (-10.85, 29.4), 1); gr("r1e", (-1.45, 23.0), (-1.45, 24.0), 1); gr("r1e2", (-1.45, 19.4), (-1.45, 20.3), 1); gr("r1f", (-1.4, 24.05), (2.7, 24.05), 1)
gr("r2s", (-10.5, 16.6), (-1.4, 16.6), 2); gr("r2w", (-10.55, 19.4), (-10.55, 26.95), 2); gr("r2n", (-10.55, 26.95), (0.55, 26.95), 2); gr("r2e", (0.55, 26.95), (0.55, 24.0), 2); gr("r2f", (-1.4, 23.95), (0.55, 23.95), 2); gr("r2g", (-1.45, 16.6), (-1.45, 23.95), 2)
kit.slab("g2e.x", -1.4, 24.0, 0.6, 24.02 + 0.0 + 0.1, L[2], 0.3, "slab", 2, LOBBY, CEIL)

# ---- Walls between rooms.
G = {"wide": 1.8, "high": 2.4}
D_ = lambda at, leaf="open", **k: {"at": at, "wide": 1.05, "high": 2.2, "leaf": leaf, "panels": "half", "casing": 0.07, "knob": False, **k}
O = lambda at, w=2.6, high=2.7: {"at": at, "wide": w, "high": high, "leaf": None, "casing": 0.06}
def P(name, a, z, k, doors=(), F=E, **more): return b.partition(name, F(*a), F(*z), L[k], (LV[k + 1] - 0.3 if k < 4 else 23.4), k, doors, thick=0.18, **more)
def glasswall(name, a, z, k, F=E, top=3.0, skip=(), sill=0.0, set_=None):
    """Storefront between a corridor and a lab: panes you can shoot out, and a strip of wall above."""
    A, Z = F(*a), F(*z); n = max(1, round(math.dist(A, Z) / 2.6)); hi = LV[k + 1] - 0.3 if k < 4 else 23.4
    g = Facade(kit, name, A, Z)
    for j in range(n):
        s0, s1 = g.length * j / n, g.length * (j + 1) / n; c = (s0 + s1) / 2; dr = j in skip; w = (s1 - s0) / 2 - 0.06
        p = g.panel(f"{name}.{j}", s0, s1, L[k], hi, "drywall", 0.16, k, kind="partition", out=0.08, opening=(c - w, L[k] + (0 if dr else sill), c + w, L[k] + top)); m = g.mesh(p, True); ar = Arch(c, w, L[k] + top, "flat"); [m.pierced(s0, s1, L[k], hi, 0.08 * o, WALL, ar, L[k] + (0 if dr else sill), o) for o in (1, -1)]; m.reveal(ar, L[k] + (0 if dr else sill), -0.08, 0.08, FRAME)
        q = g.panel(f"{name}.{j}{'d' if dr else 'w'}", c - w, c + w, L[k] + (0 if dr else sill), L[k] + top, "metalDoor" if dr else "glass", 0.08, k, kind="door" if dr else "window", out=0.04); lab.glaze(g.mesh(q, True), ar, L[k] + (0 if dr else sill), 0.04, 2, 1 if dr else 2, FRAME, "clear", dr)
CY = {0: (6.4, 9.2), 1: (8.5, 11.3), 2: (8.5, 11.3), 3: (8.5, 11.3), 4: (8.5, 11.3)}
# Ground floor, east: the makerspace runs behind the arcade, with glass to the corridor.
glasswall("ms.s", (6.0, 9.2), (40.6, 9.2), 0, skip=(1, 11)); P("ms.w", (6.0, 9.2), (6.0, 23.6), 0, [O(4.0, 1.9, 2.5), D_(11.4)])
P("ms.crib", (33.4, 16.6), (40.4, 16.6), 0, [D_(1.2), O(4.6, 1.6, 2.3)]); P("ms.crib2", (33.4, 16.6), (33.4, 23.6), 0, [D_(4.6, None)])
P("c0s", (3.0, 6.4), (40.6, 6.4), 0, [D_(2.0, None, wide=1.3, high=2.3), D_(9.5), D_(14.8), D_(21.0), O(33.6, 3.0, 3.0)]); P("c0e", (40.6, 5.9), (40.6, 20.8), 0, [D_(1.9, None, wide=1.8, high=2.4)])
P("l0a", (8.6, 0.4), (8.6, 6.4), 0); P("l0b", (20.2, 0.0), (20.2, 6.4), 0, [D_(2.4, None)]); P("l0c", (27.4, -23.6), (27.4, 6.4), 0, [D_(6.0), O(20.6, 2.6, 2.8)]); P("l0d", (20.4, -9.0), (27.4, -9.0), 0, [D_(3.4, None, wide=1.3)]); P("l0e", (27.4, -14.4), (40.4, -14.4), 0, [D_(3.0)])
P("lift.a", (3.0, 0.4), (3.0, 6.4), 0, [O(2.0, 1.2, 2.2), O(4.4, 1.2, 2.2)])
# Ground floor, west: corridor from the lobby, two labs, doors to the yard.
def w0(name, a, z, doors=(), **more): return P(name, a, z, 0, doors, W, **more)
glasswall("w0n", (-16.8, 18.9), (-4.2, 18.9), 0, W, skip=(1,), sill=0.0); w0("w0s", (-16.8, 15.9), (-8.6, 15.9), [D_(4.0)]); w0("w0e", (-4.2, 18.9), (-4.2, 32.3), [D_(3.0), D_(10.5, None)]); w0("w0b", (-8.6, 9.4), (-8.6, 15.9), [D_(3.2, None)])
w0("w0m", (-10.6, 18.9), (-10.6, 32.3), [D_(9.6, None, wide=1.4)])
# Upper floors share a plan: corridors down the middle of three wings, big rooms on both sides.
ROOMS = {}
def upper(k):
    z = L[k]; c0, c1 = CY[k]; hub = k in (2,)
    P(f"e{k}n", (6.0, c1), (40.6, c1), k, [D_(1.6), D_(9.8), D_(13.2), D_(21.4), D_(24.8), D_(32.6)]); P(f"e{k}s", (6.0, c0), (40.6, c0), k, [D_(2.0), D_(9.0), D_(18.2), O(23.8, 2.4), D_(31.0)]); P(f"e{k}e", (40.6, 5.9), (40.6, 20.8), k, [D_(4.1, None, wide=1.8, high=2.4)])
    P(f"e{k}w1", (6.0, c1), (6.0, 23.6), k, [D_(9.6)] if k != 2 else []); P(f"e{k}a", (17.4, c1), (17.4, 23.6), k, [D_(10.6, None)]); P(f"e{k}b", (29.0, c1), (29.0, 23.6), k, [D_(10.6, None)])
    P(f"e{k}w0", (6.0, 0.4), (6.0, c0), k, [D_(5.4)]); P(f"e{k}c", (13.4, 0.4 if k < 4 else -3.8), (13.4, c0), k, [D_(2.0, None)]);
    P(f"s{k}w", (28.5, -23.6 if k < 4 else -20.8), (28.5, c0), k, [D_(4.0), D_(12.4), D_(20.6)] if k < 4 else [D_(3.4), D_(9.6), D_(19.0)]); P(f"s{k}e", (31.2, -20.9), (31.2, c0), k, [D_(4.0), D_(14.0), D_(22.0)]); P(f"s{k}a", (20.3 if k < 4 else 16.4, -9.0), (28.5, -9.0), k, [D_(1.2, None)]); P(f"s{k}b", (31.2, -7.6), (40.4, -7.6), k, [D_(7.6, None)]); P(f"s{k}c", (22.4, 0.0), (22.4, c0), k, [D_(6.2, None)])
    WN = [D_(3.0), D_(10.6), D_(16.0), D_(23.6), D_(29.0), D_(36.0)]
    P(f"w{k}n", (-41.8, 18.9), (-3.6, 18.9), k, WN, W); P(f"w{k}s", (-41.8, 15.9), (-14.2, 15.9), k, [D_(2.6), D_(11.4), D_(15.4), D_(24.6)], W); P(f"w{k}x", (-41.85, 13.2), (-41.85, 27.6), k, [D_(4.1, None, wide=1.8, high=2.4)], W)
    P(f"w{k}a", (-28.4, 18.9), (-28.4, 32.3), k, [D_(11.4, None)], W); P(f"w{k}b", (-15.6, 18.9), (-15.6, 32.3), k, [D_(11.4, None)], W); P(f"w{k}c", (-3.6, 18.9), (-3.6, 32.3), k, [D_(3.0), D_(11.0, None)], W); P(f"w{k}d", (-28.4, 2.4), (-28.4, 15.9), k, [D_(11.6, None)], W); P(f"w{k}e", (-14.2, 6.4), (-14.2, 15.9), k, [D_(7.6)] if k != 1 else [D_(7.6)], W)
for k in (1, 2, 3, 4): upper(k)
glasswall("conf", (2.0, 11.6), (2.0, 16.2), 2, skip=()); P("conf.s", (2.0, 11.6), (6.0, 11.6), 2, [D_(1.0)]); P("conf.n", (2.0, 16.2), (6.0, 16.2), 2)
for k in (3, 4): P(f"t{k}w", (-11.85, 7.3), (-11.85, 16.2), k); P(f"t{k}e", (-5.45, 7.3), (-5.45, 16.2), k, [D_(7.6, None)] if k == 3 else [])
glasswall("ts3", (-5.4, 7.3), (-11.9, 7.3), 3, skip=(1,)) if False else None
# Lifts: two cars behind the lobby, one stands open on the ground floor.
for k in range(5):
    z = L[k]; hi = LV[k + 1] - 0.3 if k < 4 else 23.4
    if k: P(f"lift{k}", (3.0, 0.4), (3.0, 5.6), k); P(f"lift{k}n", (3.0, 5.6), (6.0, 5.6), k)
    for j, y in enumerate((2.4, 4.8)):
        if k == 0 and j == 1: continue
        near = next(p for p in kit.panels if p.name.startswith(f"lift{k}." if k else "lift.a.") and abs(p.center[1] - y) < p.props["size"][0] / 2 + 0.01); m = near.mesh((0, 0, 0), True)
        for a_, z_ in ((-0.55, -0.01), (0.01, 0.55)): m.box((2.86, y + a_, z), (2.9, y + z_, z + 2.15), "paint#b4b7b8@0.02", "x+")
        m.box((2.84, y - 0.7, z), (2.92, y - 0.55, z + 2.3), DARKSTEEL, "x+"); m.box((2.84, y + 0.55, z), (2.92, y + 0.7, z + 2.3), DARKSTEEL, "x+"); m.box((2.84, y - 0.7, z + 2.15), (2.92, y + 0.7, z + 2.3), DARKSTEEL, "x+")
for x_, y_ in ((2.5, 24.1), (-13.2, 19.0)): p = kit.panel(f"corner{x_:.0f}", "column", "concrete", (x_, y_, 7.2), 0, 0, (0.55, 14.2, 0.55), 0); p.mesh((x_, y_, 0), False).box((-0.27, -0.27, 0.1), (0.27, 0.27, 14.3), WALL, "z- z+")
# Columns, square and bare concrete as in the rooms.
def column(x, y, k, F=E, size=0.5):
    z0, z1 = L[k], LV[k + 1] - 0.3 if k < 4 else 23.5; c = F(x, y); p = kit.panel(f"col{k}.{x:.0f}.{y:.0f}.{'w' if F is W else 'e'}", "column", "concrete", (*c, (z0 + z1) / 2), F.angle, 0, (size, z1 - z0, size), k); p.mesh(None, True).box((-size / 2, -size / 2, -(z1 - z0) / 2), (size / 2, size / 2, (z1 - z0) / 2), "concrete#b7b3a8@0.15", "z- z+")
for k in range(5):
    for x in (10.5, 18.0, 25.5) + ((33.0,) if k else ()): column(x, 17.4 if k else 12.0, k);
    if not k: [column(x, 20.6, k) for x in (10.5, 18.0, 25.5)]
    for x, y in ((-3.6, 12.6), (-3.6, 4.0)): column(x, y, k)
    if k: [column(u, 25.4, k, W) for u in (-35, -22, -9.5)]; [column(u, 8.8, k, W) for u in (-35, -21)]; column(35.6, -14.6, k)
    column(35.6, -4.0, k)
exec(compile((HERE / "dress.py").read_text(), "dress.py", "exec"))

# ---- Ground outside: the courtyard, its ramp to Vista Street, steps, beds.
COURT = [(-28.2, -25.6), back2, back1, back0, (16.07, -4.18), (16.07, -28.1), (16.07, -29.0), (-25.0, -29.0)]
def court(name, ring, top, over, deep=1.2, step=5.2): return pieces(kit, b, name, ring, top, deep, "slab", 0, over, None, step=step, shown=True, edge=WALK)
kit.slab("ark.floor", 16.07, -28.1, 20.1, 0.0, Z3, 0.5, "slab", 1, "tileFloor#b3a99c@0.35", None, inside=False); kit.slab("ark.floor2", 20.1, -28.1, 31.3, -24.0, Z3, 0.5, "slab", 1, "tileFloor#b3a99c@0.35", None, inside=False)
court("court", COURT, Z3 - 0.02, "tileFloor#a99a90@0.35", deep=9.4); court("nave", [(-12.9, -4.18), (-12.9, 0.0), (16.07, 0.0), (16.07, -4.18)], Z3 - 0.02, "tileFloor#b3a99c@0.35", deep=9.4)
s.ramp((-4.5, -34.0, land(-4.5, -34.0) + 0.03), (-4.5, -29.0, Z3 - 0.02), 38.0, WALK, deep=0.5)
# West stair door: a landing with a rail, level with the footpath up from the corner.
q = [W(-49.4, 20.2), W(-49.4, 25.0), W(-46.4, 25.0), W(-46.4, 20.2)]; slab4(kit, b, "west.pad", q, ZM - 0.02, ZM - 0.4, "slab", 0, WALK, None, WALK, inside=False)
gx = W(-51.5, 22.6); gz = land(*gx)
if gz < ZM - 0.35: s.steps((*W(-49.4 - 0.32 * (math.ceil((ZM - gz) / 0.16) - 1), 22.6), gz), (*W(-49.4, 22.6), ZM - 0.02), 2.2, math.ceil((ZM - gz) / 0.16), WALK)
# Beds along the lawn cover the gap where the hill was cut for the building.
def beds(a, z, wide, out=1, step=3.0):
    n = max(1, round(math.dist(a, z) / step)); d = ((z[0] - a[0]) / math.dist(a, z), (z[1] - a[1]) / math.dist(a, z)); o = (-d[1] * out, d[0] * out)
    for i in range(n):
        p, q_ = [(a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t) for t in (i / n, (i + 1) / n)]; far_ = [(v[0] + o[0] * wide, v[1] + o[1] * wide) for v in (p, q_)]; top = sum(land(*v) for v in far_) / 2 + 0.06
        slab4(kit, b, s.name("bed"), [p, q_, far_[1], far_[0]], top, max(top - 0.4, 0.5), "slab", 0, MULCH, None, WALK, inside=False)
beds(m0, W(YARD0, 32.67), 2.6); beds(W(-46.4, 27.8), W(-42.0, 27.8), 4.6); beds(W(-46.4, 13.0), W(-46.4, 20.0), 2.4); beds(W(-46.4, 25.2), W(-46.4, 27.8), 2.4)

exec(compile((HERE / "outside.py").read_text(), "outside.py", "exec"))

# ---- Places, for the mission.
pl = kit.place
DOORS = [("Main doors, right leaf", (-7.2, 29.2, L[0]), "level 1, from Woods Street through the big arch"), ("Main doors, left leaf", (-3.5, 29.2, L[0]), "level 1"), ("Makerspace roll-up door, near the lobby", (12.1, 24.6, L[0]), "level 1, under the arcade, 4.2 wide"), ("Makerspace roll-up door, far end", (29.9, 24.6, L[0]), "level 1, under the arcade, 4.2 wide"),
         ("Loading dock, roll door", (41.4, -2.6, L[0]), "level 1, service court, 4.4 wide x 3.9 high"), ("Loading dock, side door", (41.4, 1.8, L[0]), "level 1"), ("Woods stair, street door", (45.9, 7.7, L[0]), "level 1"), ("Bicycle porch door to the lounge", (-20.4, 22.9, L[0]), "level 1, under the single arch"), ("Plant yard, lab door", W(-14.3, 33.4, L[0]), "level 1, from the walled yard"), ("Plant yard, roll door", W(-7.5, 33.4, L[0]), "level 1"), ("Plant yard gate", W(-4.4, 37.9, L[0]), "from the bicycle porch"),
         ("Comanche stair, lawn door", W(-47.0, 22.35, ZM), "on the half landing between levels 2 and 3"), ("Courtyard doors", (-6.3, -0.9, L[2]), "level 3, through the inner arch from Vista Street"), ("Courtyard arcade, single door", (19.4, -8.5, L[2]), "level 3, single"), ("Courtyard arcade, double doors at the corner tower", (25.35, -24.7, L[2]), "level 3, double"), ("Terrace doors", (-8.65, 17.2, L[3]), "level 4, onto the entry block"), ("Terrace, side door", (-3.4, 17.2, L[3]), "level 4"), ("Arcade roof door", (29.5, -21.8, L[4]), "level 5, onto the roof of the arcade"), ("Corner tower door", (25.4, -22.8, L[4]), "level 5")]
for n, p, note in DOORS: pl("Exterior doors", n, p, note)
for k, (z0, z1) in enumerate(zip(L, L[1:])): pl("Stairs", f"Woods stair, level {k + 1} to {k + 2}: foot", (43.7, 10.6, z0)); pl("Stairs", f"Woods stair, level {k + 1} to {k + 2}: head", (42.2, 10.6, z1))
for k in (1, 2, 3): pl("Stairs", f"Comanche stair, level {k + 1} to {k + 2}: foot", W(-44.9, 18.2, L[k])); pl("Stairs", f"Comanche stair, level {k + 1} to {k + 2}: head", W(-43.4, 18.2, L[k + 1]))
for k in (2, 3): pl("Stairs", f"Tower stair, level {k + 1} to {k + 2}: foot", (-9.4, 8.9, L[k])); pl("Stairs", f"Tower stair, level {k + 1} to {k + 2}: head", (-7.9, 8.9, L[k + 1]))
for n, p in (("Lobby stair, level 1 to 2: foot", (-11.2, 21.6, L[0])), ("Lobby stair, level 1 to 2: head", (-0.8, 21.6, L[1])), ("Lobby stair, level 2 to 3: foot", (-0.8, 18.2, L[1])), ("Lobby stair, level 2 to 3: head", (-11.2, 18.2, L[2]))): pl("Stairs", n, p)
for n, p, note in (("Woods stair head, door", (39.6, 9.6, DECK), "opens onto the deck"), ("Comanche stair head, door", W(-40.2, 16.8, DECK), "opens onto the deck"), ("Tower stair, door to the deck", (-8.65, 6.6, DECK), ""), ("Lookout in the lobby tower", (-10.9, 15.4, DECK), "windows on three sides"), ("Deck, Woods wing", (24, 8, DECK), "open, parapet 1.15"), ("Deck, Comanche wing", W(-22, 16, DECK), "open"), ("Deck, back wing", (28, -12, DECK), "open")): pl("Roof", n, p, note)
for n, p, note in (("Lobby floor", (-4, 25.6, L[0]), "three storeys high"), ("Under the stairs", (-6, 14, L[0]), ""), ("Gallery level 2, Comanche end", (-12, 28.6, L[1]), "over the lobby"), ("Gallery level 2, back, middle", (-6, 15.6, L[1]), "over the lobby"), ("Gallery level 2, Woods end", (1.0, 23.2, L[1]), ""), ("Gallery level 3, Comanche end", (-12, 28.4, L[2]), "over the lobby"), ("Gallery level 3, behind the five windows", (-5.4, 28.1, L[2]), "sees the forecourt and the lobby"), ("Gallery level 3, Woods end", (1.5, 28.4, L[2]), ""), ("Gallery level 3, back, middle", (-6, 15.6, L[2]), ""), ("Terrace over the entrance", (-5.4, 24, L[3]), "level 4, open air, parapet 1.3"), ("Lift, open car", (4.4, 4.8, L[0]), "stands at level 1; the other doors are shut"), ("Upper lobby", (-4, 5, L[2]), "level 3, inside the courtyard doors")): pl("Lobby", n, p, note)
for n, p, note in (("Makerspace, centre", (21.5, 14.2, L[0]), "34 x 14 m, room 1202"), ("Makerspace, lobby door", (6.9, 13.2, L[0]), "1.9 wide, no leaf"), ("Makerspace, corridor doors near the lobby", (9.9, 10.2, L[0]), "glass, 2.6 wide"), ("Makerspace, corridor doors, far end", (36.2, 10.2, L[0]), "glass, 2.6 wide"), ("Tool room", (37, 20, L[0]), ""), ("Ground corridor, middle", (22, 7.8, L[0]), "glass wall on the makerspace side"), ("Composites lab 1308", (14, 3.2, L[0]), ""), ("Receiving", (34, -2.6, L[0]), "inside the loading dock"), ("Plant room", (24, -16, L[0]), ""), ("Structures bay", (34, -18, L[0]), ""), ("Energy lab", W(-14, 25, L[0]), "doors to the plant yard"), ("Server room", W(-12.6, 12.6, L[0]), ""), ("Plant yard", W(-14, 38, L[0]), "walled, open to the sky"), ("Bicycle porch", (-22, 26.5, L[0]), ""), ("Bicycle porch, arch to the street", (-22.4, 30.9, L[0]), "")): pl("Level 1", n, p, note)
NAMES_ = {1: {"n": ("Classroom 2103", "Classroom 2104", "Classroom 2107"), "o": "Engineering office 2203", "l": "Classroom 2108"}, 2: {"n": ("Classroom 3101", "Classroom 3102", "Classroom 3103"), "o": "Classroom 3203", "l": "Computer lab 3309"}, 3: {"n": ("Classroom 4101", "Classroom 4102", "Classroom 4103"), "o": "Classroom 4104", "l": "Research lab 4106"}, 4: {"n": ("Wet lab 5101", "Wet lab 5102", "Wet lab 5103"), "o": "Clean room gowning", "l": "Clean room"}}
for k in (1, 2, 3, 4):
    q = NAMES_[k]; gname = f"Level {k + 1}"
    for n, x in zip(q["n"], (11.6, 23.2, 35)): pl(gname, n, (x, 15, L[k]))
    pl(gname, q["o"], (9.6, 4.6, L[k])); pl(gname, "Rooms facing the courtyard", (17.6, 4.6, L[k])); pl(gname, q["l"], (36, 1.5, L[k])); pl(gname, "Back wing, outer lab", (38, -14.4, L[k])); pl(gname, "Back wing, room by the court", (24.4, -4.4, L[k])); pl(gname, "Back wing, end lab", (24.4, -14.4, L[k])); pl(gname, "Back wing corridor, end", (29.9, -20, L[k])); pl(gname, "Woods corridor, middle", (23, 9.9, L[k]))
    for n, u, v in (("Comanche wing, lawn room at the end", -35, 21.6), ("Comanche wing, lawn room in the middle", -22, 21.6), ("Comanche wing, lawn room by the lounge", -9.5, 21.6), ("Comanche wing, court room at the end", -35, 12.4), ("Comanche wing, court room by the lobby", -21, 12.4), ("Comanche corridor, far end", -40.8, 17.4), ("Lounge behind the tall glass", -1.6, 27.2)): pl(gname, n, W(u, v, L[k]))
def far(m):
    """The silhouette from more than 300 m: walls with window bands, the entrance block, arcades, deck, towers."""
    def side(a, z, lo, hi, mat):
        l = math.dist(a, z); n = ((a[1] - z[1]) / l, (z[0] - a[0]) / l, 0); m.quad((*a, lo), (*z, lo), (*z, hi), (*a, hi), mat, n); return n
    for f_, ks, wall, foot in sh.runs:
        if f_.length < 2 or wall.startswith("stucco") and False: continue
        lo, hi = (max(foot, -1) if foot is not None else L[ks[0]]), LV[ks[-1] + 1]; split = LV[4]
        if ks[-1] == 4 and lo < split: side(f_.a, f_.b, lo, split, wall); n = side(f_.a, f_.b, split, hi, BROWN)
        else: n = side(f_.a, f_.b, lo, hi, BROWN if ks[0] == 4 else wall)
        if f_.length > 9:
            for k in ks:
                if k and not (f_.name.startswith(("e1", "wb")) and k < 2): a, z = f_.point(1.2, 0.05), f_.point(f_.length - 1.2, 0.05); m.quad((a[0], a[1], L[k] + 1.2), (z[0], z[1], L[k] + 1.2), (z[0], z[1], L[k] + 3.0), (a[0], a[1], L[k] + 3.0), "paint#5b5a55@0.2", n)
    def block(x0, y0_, x1, y1_, lo, hi, mat, top=RED):
        c = [(x0, y0_), (x0, y1_), (x1, y1_), (x1, y0_)]; [side(a, z, lo, hi, mat) for a, z in zip(c, c[1:] + c[:1])]; m.face([(*q, hi) for q in c], top, (0, 0, 1))
    block(-13.45, 16.5, 2.74, 30.0, -1, 15.9, TAN); block(2.74, 24, 34.1, 30, -1, 6.5, TAN); m.face([(-9.4, 30.06, 0.1), (-1.3, 30.06, 0.1), (-1.3, 30.06, 5.6), (-3.2, 30.06, 7.4), (-7.5, 30.06, 7.4), (-9.4, 30.06, 5.6)], "paint#33383a@0.1", (0, 1, 0))
    for a, z in ((y0, y1), (y1, y2), (y2, (-31.3, 30.0)), ((-31.3, 30.0), (-13.45, 30.0))): side(a, z, -1, 6.5, TAN)
    for a, z in (((16.07, -4.18), (-11.4, -4.18)), ((16.07, -28.1), (16.07, -4.18)), ((31.3, -28.1), (16.07, -28.1))): side(a, z, 9, 20.1, TAN)
    for a, z in zip(D, D[1:] + D[:1]):
        if math.dist(a, z) > 0.5: side(a, z, TOP, DECK + 1.2, TAN)
    for q in cells(D, 60): m.face([(*v, DECK) for v in q], RED, (0, 0, 1))
    block(-11.9, 7.3, -5.4, 16.5, DECK, 33.4, TAN); block(40.7, 5.8, 45.2, 16.8, TOP, 30.4, TAN); [side(a, z, 4, 30.4, TAN) for a, z in zip(cw, cw[1:] + cw[:1])]; m.face([(*q, 30.4) for q in cw], RED, (0, 0, 1))
kit.far.append(far)
h.finish()
if "--count" in sys.argv:
    from collections import Counter
    import re
    n, mats_ = Counter(), Counter()
    for p in kit.panels:
        for (_, i, tag), m in p.meshes.items(): n[("in " if i else "out ") + re.sub(r"[\d.\-]+.*", "", p.name) + ("/" + tag if tag else "")] += m.triangles; [mats_.update({("in " if i else "out ") + s_: len(q[2]) // 3}) for s_, q in m.parts.items()]
    print(n.most_common(26)); print(mats_.most_common(22)); print(Counter(p.kind for p in kit.panels))
