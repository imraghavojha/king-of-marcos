"""The College Inn, a student hall of nine floors over a basement. python3 tools/city/heroes/dorm-college-inn/model.py

One slab, 46.5 by 17.7 m, with a corridor down the middle. The wing frame has u from the west end toward the east and v from the rear (the car
park) toward the front (North Comanche Street); the outer rooms' walls stand at v = 0 and 14.5, the balconies reach 1.59 m further.
Levels are heights above the origin, 14.95 m: the lobby in the basement at -2.75, the first floor at 0.2, then every 2.95 m."""
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "west-kit"))
from dorm import *  # noqa: E402,F403

BRICK, WHITES, GREEN, CONC2 = "brickTan#c08a5c@0.3", "stucco#e9e5da@0.25", "paint#a9cbb8@0.04", "concrete#c9c4b8@0.35"
UP = [-2.75 + 2.95 * i for i in range(11)]; B0, F1, ROOF = UP[0], UP[1], UP[10]
h = Hall(HERE, Looks(WHITE, None, None, CASING, DOORW, "paint#5a4a3e@0.15")); kit, b, s = h.kit, h.inside, h.street
LIME = "paint#a3b04a@0.1"
LOOK = {"plinth": "concrete#b7ab98@0.45", "stone": WHITES, "corridor": WARM, "room": WHITE, "dado": ("paint#a9b06a@0.12", 1.02)}
X = Wing(h, "c", Frame(-23.24, -7.214, 0.0), UP, LOOK); F = X.F; C0, C1 = X.C0, X.C1; OUT, REAR, FRONT, LONG = 1.59, 0.0, 14.5, 46.55
X.marks = [3.5 * i for i in range(7)] + [25.55 + 3.5 * i for i in range(7)]; M = X.marks; N = 13; MID = lambda j: (M[j] + M[j + 1]) / 2
STAIRS, LIFTS, UTIL = (1, 11), 6, 7; FLUSH = {1, 6, 7, 11}  # bays on the rear that are brick from top to bottom
STACKS = [(1, 2, 1, 10), (-1, 4, 1, 5)]  # (side, first bay, from floor, to floor): balconies joined by a steel stair
SW = 0.2  # how thick the walls behind the balconies are

def door_side(sd, j):
    """Which side of its bay (in u) a room's doors are on."""
    return 1 if any(sd == a and j == q + 1 for a, q, *_ in STACKS) else -1

# ---- Which rooms open: the ones along the two balcony stairs, and two or three pairs more on every floor. A pair is joined by a door.
OPEN, JOIN = {}, set()  # (floor, side, bay) -> kind; (floor, side, mark) of the doors between two rooms
def pair(k, sd, j, a, c): OPEN[k, sd, j], OPEN[k, sd, j + 1] = a, c; JOIN.add((k, sd, j + 1))
KINDS = ("strip", "strip", "pack", "strip", "live", "strip", "strip", "army", "strip", "pack", "strip", "live", "strip")
for sd, j, a, c in STACKS:
    for k in range(a, min(c, 9) + 1): pair(k, sd, j, KINDS[(k * 3 + j) % 13], KINDS[(k * 5 + j + 4) % 13])
for k in range(1, 10):
    front = [0, 9, 11] if k == 1 else [0, 4, 7, 9, 11]; j = front[(k * 2) % len(front)]; pair(k, 1, j, KINDS[(k * 4 + 1) % 13], KINDS[(k * 7 + 3) % 13])
    if k not in (3, 7): j = (8, 2, 9)[k % 3]; pair(k, -1, j, KINDS[(k * 2 + 6) % 13], KINDS[(k * 3 + 8) % 13])
    if k in (4, 6, 9): OPEN[k, -1, 0] = "strip"
OPEN[8, 1, 12] = OPEN.get((8, 1, 12), "live")
LOBBY = range(4, 9)  # the bays of the hall that is two storeys high
common = lambda k, sd, j: sd > 0 and (j == 6 or (k == 1 and j in LOBBY)) or (k == 1 and sd < 0 and j in (7,))
seen = lambda k, sd, j: (k, sd, j) in OPEN or common(k, sd, j)

# ---- Outer walls.
wall = lambda k: BRICK; white = lambda k: WHITES
def low(k, i, seen_=True, w=1.5): return dict(w=w, h=1.1, sill=1.0, cols=2, shelf=WHITES, frame=FRAMEW, reveal=BRICK, seen=seen_)
f = X.edge("b0", (0, FRONT + OUT), (LONG, FRONT + OUT), M, (0,), lambda k, i: dict(w=2.6, h=2.35, sill=0, open=True, cols=3, frame=BRONZE, deep=0.12, reveal=WHITES) if i == 6 else None, wall, foot=-3.4)
X.edge("b1", (LONG, -OUT), (0, -OUT), [LONG - u for u in reversed(M)], (0,), lambda k, i: {0: dict(w=1.6, h=2.25, sill=0, open=True, cols=2, solid="paint#8c8a80@0.3", reveal=BRICK), 2: low(k, i, True, 1.8), 3: low(k, i, True, 1.8)}.get(i), wall, foot=-3.4)
X.edge("b2", (0, -OUT), (0, FRONT + OUT), 4, (0,), None, wall, foot=-3.4); X.edge("b3", (LONG, FRONT + OUT), (LONG, -OUT), 4, (0,), None, wall, foot=-3.4)
UPPER = range(1, 10)
def balcony_wall(tag, sd, j0, j1, ks):
    """The white wall behind the balconies: in every bay a glass door and a window beside it, sharing one height."""
    cells = []
    for j in range(j0, j1 + 1):
        um, o = MID(j), door_side(sd, j); cells += [(M[j], um - 0.3, j, True), (um - 0.3, M[j + 1], j, False)] if o < 0 else [(M[j], um + 0.3, j, False), (um + 0.3, M[j + 1], j, True)]
    base = M[j0] if sd > 0 else M[j1 + 1]; cells = cells if sd > 0 else [(c, a, j, d) for a, c, j, d in reversed(cells)]; marks = [abs(cells[0][0] - base)] + [abs(c[1] - base) for c in cells]; way = 1 if sd > 0 else -1
    def style(k, i):
        a, c, j, door = cells[i]; um, o = MID(j), door_side(sd, j); ok = seen(k, sd, j); at = um + o * 0.9 if door else um - o * (0.72 if j != 6 else 0.95); w = 1.0 if door else 1.7 if j != 6 else 2.2
        q = dict(at=(at - a) * way, rel=True, w=w, h=2.2, sill=0.0, cols=1 if door else 2, frame=FRAMEW, deep=0.1, reveal=WHITES, ledge=CONC2, seen=ok, pane="glass#8fa39c")
        return {**q, "open": True, "cols": 1} if door and ok else {**q, "door": True} if door else q
    v = FRONT if sd > 0 else REAR; X.edge(tag, (base, v), (M[j1 + 1] if sd > 0 else M[j0], v), marks, ks, style, white, thick=SW, build="studStucco")
balcony_wall("f0", 1, 0, 3, (1,)); balcony_wall("f1", 1, 9, 12, (1,)); balcony_wall("f2", 1, 0, 12, range(2, 10))
for i, (a, c) in enumerate(((0, 0), (2, 5), (8, 10), (12, 12))): balcony_wall(f"r{i}", -1, a, c, UPPER)
# The hall's own front, flush with the brick: tall glass between piers.
fl = X.edge("lf", (M[4], FRONT + OUT), (M[9], FRONT + OUT), [M[j] - M[4] for j in range(4, 10)], (1,), lambda k, i: dict(w=2.7 if i != 2 else 3.6, h=2.45, sill=0.12, cols=3 if i != 2 else 4, rails=(1.7,), frame=BRONZE, deep=0.14, reveal=BRICK, ledge=WHITES, pane="glass#6d7a74"), wall)
X.edge("lw", (M[4], FRONT), (M[4], FRONT + OUT), 1, (1,), None, wall); X.edge("le", (M[9], FRONT + OUT), (M[9], FRONT), 1, (1,), None, wall)
# Brick from the ground to the roof where the stairs and the lifts are.
HEAD = ROOF + 2.75
for tag, a, c, top in (("s1", 1, 1, HEAD), ("s2", 6, 7, ROOF + 1.0), ("s3", 11, 11, HEAD)):
    st = lambda k, i, a=a: dict(w=0.7, h=1.9, sill=0.55, cols=1, shelf=WHITES, frame=FRAMEW, reveal=BRICK) if a != 6 else (dict(w=1.0, h=1.2, sill=1.0, cols=2, shelf=WHITES, frame=FRAMEW, reveal=BRICK, seen=k == 1) if i == 0 else None)
    X.edge(tag, (M[c + 1], -OUT), (M[a], -OUT), [M[c + 1] - M[j] for j in range(c + 1, a - 1, -1)], UPPER, st, wall, top=top)
    X.edge(tag + "w", (M[a], -OUT), (M[a], 0.02), 1, UPPER, None, wall, top=top, thick=0.12); X.edge(tag + "e", (M[c + 1], 0.02), (M[c + 1], -OUT), 1, UPPER, None, wall, top=top, thick=0.12)
# The ends: brick, one column of windows for the corner rooms, and a glazed bay where the corridor ends.
end_ = lambda side: lambda k, i: dict(w=1.2, h=1.35, sill=0.95, cols=2, shelf=WHITES, frame=FRAMEW, reveal=BRICK, seen=seen(k, side(i), 0 if side(0) < 0 else 12)) if i == 0 else None
V0, V1 = 5.64, 8.86
for tag, u, o, j in (("w", 0.0, -1, 0), ("e", LONG, 1, 12)):
    st = lambda sd: lambda k, i: dict(w=1.2, h=1.35, sill=0.95, cols=2, shelf=WHITES, frame=FRAMEW, reveal=BRICK, seen=seen(k, sd, j)) if i == (0 if (sd < 0) == (o < 0) else 1) else None
    lo, hi = ((u, 0.0), (u, C0 + 0.06)), ((u, C1 - 0.06), (u, FRONT)); lo, hi = (lo, hi) if o < 0 else (lo[::-1], hi[::-1]); marks = lambda sd: [0, 4.2, 6.41] if (sd < 0) == (o < 0) else [0, 2.21, 6.41]
    X.edge(tag + "r", *lo, marks(-1), UPPER, st(-1), wall, top=ROOF + 1.0); X.edge(tag + "f", *hi, marks(1), UPPER, st(1), wall, top=ROOF + 1.0)
    ks = UPPER if o < 0 else range(0, 10); foot = -0.7 if o < 0 else -3.6; e = u + o * 1.9; q = [(u, V0), (e, V0), (e, V1), (u, V1)]; q = q if o < 0 else q[::-1]
    glaze = lambda k, i: dict(w=1.5, h=2.2, sill=0, open=True, cols=2, frame=BRONZE, reveal=WHITES) if (k, o) == (1, -1) else dict(w=2.3, h=2.05, sill=0.35, cols=3, frame=FRAMEW, reveal=WHITES, ledge=WHITES) if k else None
    for i, (p, r) in enumerate(zip(q, q[1:])): X.edge(f"{tag}b{i}", p, r, 1, ks, glaze if i == 1 else None, white if i == 1 else wall, foot=foot, top=ROOF + 0.5)
X.joints()

# ---- Floors, ceilings, balconies.
TILES, TILE2 = "tileFloor#d8d3c6@0.12", "tileFloor#b9bd8f@0.12"
def outer_slab(name, u0, u1, v0, v1, k, over, face, supports=None):
    """A slab out of doors, white below and at its edge. `face` is the v of the edge that shows."""
    z, t = UP[k], 0.2; p = kit.panel(f"c.{name}", "roof" if k == 10 else "floor", "slab", (*F((u0 + u1) / 2, (v0 + v1) / 2), z - t / 2), F.angle, 0, (u1 - u0, v1 - v0, t), k, supports=supports); m = p.mesh((0, 0, 0)); tile_(m, F, u0, v0, u1, v1, z, over); tile_(m, F, u0, v0, u1, v1, z - t, WHITES, -1); sheet(m, F, u0, z - t, u1, z, face, WHITES, 1 if face > 5 else -1)
    q0, q1 = F(u0, v0), F(u1, v1); b.floors.append((q0[0], q0[1], q1[0], q1[1], z, p)); return p, m
def balcony(sd, j, k):
    v0, v1 = (FRONT, FRONT + OUT) if sd > 0 else (-OUT, 0.0); face = v1 if sd > 0 else v0; over = ROOFW if k == 10 else CONC2; tag = "bf" if sd > 0 else "br"; u0, u1 = M[j], M[j + 1]; st = next((q for q in STACKS if q[0] == sd and j in (q[1], q[1] + 1) and q[2] < k <= q[3]), None)
    if st: a = M[st[1]]; u0, u1 = (u0, a + 2.3) if j == st[1] else (a + 5.18, u1)
    p, m = outer_slab(f"{tag}{k}.{j}", u0, u1, v0, v1, k, over, face)
    if st: e = u1 if j == st[1] else u0; m.face([F(e, v0, UP[k] - 0.2), F(e, v1, UP[k] - 0.2), F(e, v1, UP[k]), F(e, v0, UP[k])], WHITES, F.way(1 if j == st[1] else -1, 0))
def rail(sd, j, k):
    """Pale green glass between white posts, under a white rail."""
    e = (FRONT + OUT - 0.07) if sd > 0 else -OUT + 0.07; a = M[j] + (0.5 if j == 0 else 0.3 if pier(sd, j) else 0.1); c = M[j + 1] - (0.5 if j == 12 else 0.3 if pier(sd, j + 1) else 0.1); z = UP[k]
    if (sd, k) in ((1, 1), (-1, 1)) and any(q[0] == sd and q[1] == j for q in STACKS): a += 1.15  # the way in from the ground
    if stacked(sd, j, k): a, c = (M[j] + 0.3 if a - M[j] < 1 else a, M[j + 1]) if any(q[1] == j for q in STACKS if q[0] == sd) else (M[j], M[j + 1] - 0.3)
    p = kit.panel(f"c.rail{'f' if sd > 0 else 'r'}{k}.{j}", "rail", "glass", (*F((a + c) / 2, e), z + 0.53), F.angle, 0, (c - a, 1.06, 0.06), k); m = p.mesh((0, 0, 0)); F.box(m, (a, e - 0.04, z + 1.0), (c, e + 0.04, z + 1.06), WHITES, "x- x+")
    for o in (-1, 1): sheet(m, F, a + 0.05, z + 0.08, c - 0.05, z + 0.94, e + 0.012 * o, GREEN, o)
    for u in (a + 0.03, (a + c) / 2, c - 0.03): F.box(m, (u - 0.025, e - 0.03, z), (u + 0.025, e + 0.03, z + 1.0), WHITES, "z- z+")
stacked = lambda sd, j, k: any(q[0] == sd and j in (q[1], q[1] + 1) and q[2] <= k <= q[3] for q in STACKS)
pier = lambda sd, i: i in ((2, 4, 6, 7, 9, 11) if sd > 0 else (4,))
def fin(sd, i, k):
    """The upright strips of brick between the balconies: wide ones between two pairs, narrow ones inside a pair."""
    if (sd < 0 and ({i - 1, i} & FLUSH)) or (sd > 0 and k == 1 and 4 <= i <= 9): return
    if any(q[0] == sd and i == q[1] + 1 for q in STACKS) and stacked(sd, i, k): return
    w = 0.3 if pier(sd, i) else 0.1; u0, u1 = max(0, M[i] - w), min(LONG, M[i] + w); u0, u1 = (0, 0.5) if i == 0 else (LONG - 0.5, LONG) if i == 13 else (u0, u1); v0, v1 = (FRONT, FRONT + OUT) if sd > 0 else (-OUT, 0.0); z0, z1 = UP[k], UP[k + 1]
    p = kit.panel(f"c.fin{'f' if sd > 0 else 'r'}{k}.{i}", "column", "brick", (*F((u0 + u1) / 2, (v0 + v1) / 2), (z0 + z1) / 2), F.angle, 0, (u1 - u0, z1 - z0, OUT), k); m = p.mesh((0, 0, 0)); e = 0.02; F.box(m, (u0, v0 - (e if sd < 0 else 0), z0), (u1, v1 + (e if sd > 0 else 0), z1), BRICK, "z- z+ " + ("y-" if sd > 0 else "y+"))
RUGL = "carpet#6f7158@0.25"
for j in range(N):
    u0, u1 = M[j], M[j + 1]; st = j in STAIRS
    if j == 0: pass
    else: X.deck(f"g{j}r", u0, -OUT + 0.02, u1, C0, 0, "concrete#a39c8e@0.35" if j in (0, 1, 2, 3, 11, 12) else TILES)
    if j: X.deck(f"g{j}c", u0, C0, u1, C1, 0, TILES if j % 2 else [(u0, C0, u1, C1, TILES)]); X.deck(f"g{j}f", u0, C1, u1, FRONT + OUT - 0.02, 0, "concrete#a39c8e@0.35" if j < 4 else TILES)
    for k in range(1, 10):
        if st: X.deck(f"v{k}.{j}", u0, 3.0, u1, C0, k, TERRAZZO, edge="paint#cfc8ba@0.15")
        else: X.deck(f"r{k}.{j}", u0, 0.02 if j not in FLUSH else -OUT + 0.02, u1, C0, k, PLANK if j != 7 or k > 1 else VINYL)
        X.deck(f"c{k}.{j}", u0, C0, u1, C1, k, [(u0, C0, u1, C0 + 0.28, RUNNER), (u0, C0 + 0.28, u1, C1 - 0.28, RUGL), (u0, C1 - 0.28, u1, C1, RUNNER)] if k > 1 or j not in LOBBY else TILES, edge="paint#e4dfd3@0.12" if k == 1 and j in LOBBY else None)
        if not (k == 1 and j in LOBBY): X.deck(f"f{k}.{j}", u0, C1, u1, FRONT - 0.02, k, PLANK if j != 6 else VINYL)
    if not st: X.deck(f"rr{j}", u0, 0.0 if j not in FLUSH else -OUT + 0.02, u1, C0, 10, ROOFW, kind="roof")
    else: X.deck(f"rr{j}", u0, 3.0, u1, C0 + 0.12, 10, TERRAZZO, kind="roof", edge="paint#cfc8ba@0.15")
    X.deck(f"rc{j}", u0, C0 + (0.12 if st else 0), u1, C1, 10, ROOFW, kind="roof"); X.deck(f"rf{j}", u0, C1, u1, FRONT, 10, ROOFW, kind="roof")
    for k in range(1, 11):
        if not (k == 1 and j in LOBBY): balcony(1, j, k)
        if j not in FLUSH: balcony(-1, j, k)
        if k < 10:
            if not (k == 1 and j in LOBBY): rail(1, j, k)
            if j not in FLUSH: rail(-1, j, k)
for k in UPPER:
    for i in range(14): fin(1, i, k); fin(-1, i, k)
for tag, a, c, ks in (("w", -1.88, 0.02, range(1, 11)), ("e", LONG - 0.02, LONG + 1.88, range(0, 11))):
    for k in ks: X.deck(f"end{tag}{k}", a, V0 + 0.02, c, V1 - 0.02, k, ROOFW if k == 10 else RUGL if k else TILES, kind="roof" if k == 10 else "floor")

# ---- The white top edge with its small square crenels.
def crest(tag, p, q, out, base, sup=None, faced=True):
    """A white band along the top of a wall from p to q (u, v), `out` is the way it looks. Where the wall under it ends at the roof the band is the parapet."""
    l = math.dist(p, q); n = max(1, round(l / 4.4)); A = Frame(*F(*p), math.atan2(*reversed([y - x for x, y in zip(F(*p), F(*q))]))); m_ = round(l / 1.16)
    for i in range(n):
        a, c = l * i / n, l * (i + 1) / n; z0, z1 = ROOF - 0.32, ROOF + 1.12; pnl = kit.panel(f"c.crest.{tag}{i}", "parapet", "studStucco", (*A((a + c) / 2, 0), (z0 + z1) / 2 + 0.2), A.angle, 0, (c - a, z1 - z0 + 0.4, 0.26), 9, supports=sup); m = pnl.mesh((0, 0, 0)); A.box(m, (a, -0.13, z0), (c, 0.13, z1), WHITES, ("" if i == 0 else "x- ") + ("" if i == n - 1 else "x+"))
        for j in range(m_):
            u = (j + 0.5) * l / m_
            if a <= u < c: A.box(m, (u - 0.24, -0.13, z1), (u + 0.24, 0.13, z1 + 0.42), WHITES, "z-")
crest("f", (-0.05, FRONT + OUT - 0.08), (LONG + 0.05, FRONT + OUT - 0.08), 1, 0, ",".join(f"c.finf9.{i}" for i in (0, 2, 4, 6, 7, 9, 11, 13)))
for tag, a, c in (("r0", 0, 1), ("r1", 2, 6), ("r2", 6, 8), ("r3", 8, 11), ("r4", 12, 13)): crest(tag, (M[c] + (0.05 if c == 13 else 0), -OUT + 0.08), (M[a] - (0.05 if a == 0 else 0), -OUT + 0.08), 1, 0, "c.s2.9.0,c.s2.9.1" if tag == "r2" else ",".join(f"c.br10.{j}" for j in range(a, c)))
for tag, u, o in (("w", -0.02, -1), ("e", LONG + 0.02, 1)):
    x = u - o * 0.1
    for i, (a, c, nm) in enumerate(((-OUT + 0.2, 0.0, "br10"), (0.0, FRONT, None), (FRONT, FRONT + OUT - 0.2, "bf10"))): crest(f"{tag}{i}", (x, a), (x, c), 1, 0, f"c.{nm}.{0 if o < 0 else 12}" if nm else f"c.{tag}r.9.0,c.{tag}f.9.1")
exec(compile((HERE / "inside.py").read_text(), "inside.py", "exec"))
exec(compile((HERE / "lobby.py").read_text(), "lobby.py", "exec"))
exec(compile((HERE / "outside.py").read_text(), "outside.py", "exec"))

def far(m):
    """The slab with its strips, for anyone far off."""
    X.far(m); z0, z1 = UP[1], ROOF
    for sd, v, o in ((1, FRONT + OUT, 1), (-1, -OUT, -1)):
        for i in range(14):
            w = 0.3 if pier(sd, i) or i in (0, 13) else 0.12; u0, u1 = max(0, M[i] - w), min(LONG, M[i] + w); m.face([F(u0, v, z0), F(u1, v, z0), F(u1, v, z1), F(u0, v, z1)], BRICK, F.way(0, o))
        for k in range(2, 10): z = UP[k]; m.face([F(0, v - 0.05 * o, z - 0.2), F(LONG, v - 0.05 * o, z - 0.2), F(LONG, v - 0.05 * o, z + 1.0), F(0, v - 0.05 * o, z + 1.0)], "paint#cbd9cd@0.1", F.way(0, o))
        m.face([F(0, v, ROOF - 0.3), F(LONG, v, ROOF - 0.3), F(LONG, v, ROOF + 1.2), F(0, v, ROOF + 1.2)], WHITES, F.way(0, o))
    for corners, over, n in kit.sheets: m.face(corners, over, n)
kit.far.append(far); kit.write()
