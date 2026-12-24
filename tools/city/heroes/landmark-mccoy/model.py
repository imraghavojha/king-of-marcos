"""McCoy Hall. python3 tools/city/heroes/landmark-mccoy/model.py

y points to Comanche Street and Ingram, x up the hill toward the bus loop. Five storeys: the lowest is half in the hill, the main
entrance stands on the second, and a footbridge from the upper hill meets the third. Outline from the survey, levels from the ground
beside each door, looks from the brief. What is known and what is guessed is in NOTES.md.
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

# Warm tan with a little pink, red to green 1.17. The band is the same brick, only darker, with the pattern darker still.
BUFF, LINE, BAND, BANDDARK = "brickTan#bfa389@0.2", "paint#4a3e35@0.1", "brickTan#b2967e@0.25", "brickTan#967d69@0.25"
BLIND, BLINDRAIL = "paint#dcd7c9@0.1", "paint#c4beae@0.1"
BRONZE, POST, PANE, COPE = "paint#392e27@0.1", "concrete#d8cfbd@0.15", "glass#566468@0.6", "paint#3b332d@0.15"
RED, STONE, WALK, SOFFIT, MULCH = "membrane#8b4c42@0.45", "concrete#cfc7b6@0.2", "concrete#c6bfb0@0.4", "stucco#ddd3bd@0.15", "gravelRoof#4f3b2c@0.6"
WALL, OAK, RAW, METAL = "paint#e3ddcf@0.08", "paint#7d5c40@0.05", "concrete#a9a59a@0.25", "paint#8f9294@0.1"
CEIL = "ceilingTile#dedcd5@0.08"
b.looks = Looks(WALL, None, None, "paint#5c4c40@0.1", OAK, "paint#443c36@0.1")
halls.WHITEWALL = WALL
L = [-2.1, 2.3, 6.7, 11.1, 15.5]; TOP = 19.9; LV = L + [TOP]; PENT = 23.4
FLOORS = {0: "concrete#8f8c84@0.25", 1: "granite#cdc6b6@0.05", 2: "woodFloor#9c7a54@0.12", 3: "carpet#3f5468@0.15", 4: "carpet#6a2a30@0.12"}
E = lab.Frame()
ground = json.loads((HERE / "ground.json").read_text())


def land(x, y):
    g, st, r = ground["rows"], ground["step"], ground["reach"]; u, v = (x + r) / st, (y + r) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


# ---- The outline, walked clockwise from the corner by the bus stops below. Outdoors is always on the left.
X0, X1, YB, YF, YN = -31.17, 32.88, -21.88, 17.73, 23.14
NX, RX0, RX1, RY = -8.83, 19.5, 33.5, 13.7  # the corner that steps forward, and the recess of the main entrance
WX, WY0, WY1 = -21.0, -6.53, 6.89  # the low middle of the downhill end
TX0, TX1, TY = -12.0, 12.5, -15.0  # the terrace on the uphill side
SET = 14.9  # the top floor stands back behind this line
ARC0, ARCM, ARC1 = (34.24, YF), (38.596, 5.07), (36.724, -4.738)
def circle(p, q, r):
    ax, ay, bx, by, cx, cy = *p, *q, *r; d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); u = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d
    v = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d; return (u, v), math.dist((u, v), p)
CC, CR = circle(ARC0, ARCM, ARC1); a0, a1 = (math.atan2(p[1] - CC[1], p[0] - CC[0]) for p in (ARC0, ARC1)); NARC = 13
def ray(t, r): return (CC[0] + r * math.cos(t), CC[1] + r * math.sin(t))
ANG = [a0 + (a1 - a0) * i / NARC for i in range(NARC + 1)]; ARC = [ray(t, CR) for t in ANG]
T1, T2, T3, F0, F1 = (40.278, -7.507), (37.572, -11.65), (34.248, -9.344), (X1, -9.348), (X1, YB)
BAY = [(X0, WY0), (-34.034, -2.813), (-34.602, 0.224), (-34.077, 2.877), (-33.014, 4.92), (X0, WY1)]
S2 = lab.Frame((ARC1[0] + T3[0]) / 2, (ARC1[1] + T3[1]) / 2, math.atan2(-0.804, -0.595))

# ---- Openings.
_glaze = lab.glaze
def glaze(m, arch, sill, y, cols, rows, frame, pane, door=False, blind=0.0, solid=None):
    """The kit's window, with an off-white roller blind and its bottom rail in place of the grey one."""
    _glaze(m, arch, sill, y, cols, rows, frame, pane, door, 0.0, solid)
    if not blind: return
    a, c, top = arch.c - arch.half + 0.055, arch.c + arch.half - 0.055, arch.top() - 0.055; low = top - (top - sill) * blind
    for o in (1, -1): m.upright([(a, low), (c, low), (c, top), (a, top)], y - 0.0435 + 0.0005 * o, BLIND, o)
    m.upright([(a, low), (c, low), (c, low + 0.05), (a, low + 0.05)], y - 0.041, BLINDRAIL)
lab.glaze = halls.glaze = glaze
def pair(k, **more): return dict(w=3.0, h=2.2, sill=1.05, cols=2, rows=1, frame=BRONZE, pane=PANE, deep=0.22, pair=True, blind=(0, 0, 0.35, 0, 0.55)[(k * 3 + len(kit.panels)) % 5], **more)
def slim(sill=1.0, h_=2.3, **more): return dict(w=0.95, h=h_, sill=sill, cols=1, rows=2, frame=BRONZE, pane=PANE, deep=0.26, **more)
def door(w=2.0, h_=2.4, **more): return dict(w=w, h=h_, door=True, cols=2 if w > 1.5 else 1, rows=1, frame=BRONZE, pane=PANE, deep=0.25, **more)
def gridwin(w=5.2, h_=3.3, sill=0.55, **more): return dict(w=w, h=h_, sill=sill, cols=5, rows=4, frame=BRONZE, pane=PANE, deep=0.3, build="curtainWall", **more)


sh = Shell(h, L, TOP, BUFF)
def lines(m, s0, s1, z0, z1, hole, y=0.012, low=-99):
    """The dark joints of the rusticated base, one every 0.6 m, left out where a window or a door is."""
    n = round((z1 - z0) / 0.6)
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        if z < low or i == n: continue
        spans = [(s0, s1)] if not hole or not hole[1] - 0.03 < z < hole[3] + 0.03 else [(s0, hole[0]), (hole[2], s1)]
        for a, c in spans:
            if c - a > 0.03: m.upright([(a, z - 0.022), (c, z - 0.022), (c, z + 0.022), (a, z + 0.022)], y, LINE)


def wall(name, a, z, ks, bays, mitre=(1, 1), foot=None, par=None, roof=None, build=None, mat=None, plain=False, rooms=True):
    """One straight wall. `bays(k, length)` gives [(s0, s1, opening or None), ...]. With `par` the top storey runs on as a parapet to that height."""
    f = Facade(kit, name, a, z, *mitre); keep = sh.build, sh.wall; sh.wall = mat or BUFF; sh.runs.append((f, ks, sh.wall, foot))
    for n, k in enumerate(ks):
        lo, hi = L[k], LV[k + 1]; last = par is not None and n == len(ks) - 1; sh.build = build or ("brick" if k < 2 else "studBrick"); row = bays(k, f.length); base = foot if n == 0 and foot is not None else lo
        for i, (s0, s1, o) in enumerate(row):
            p = sh.bay(f, k, i, s0, s1, lo, par if last else hi, o, last, hi, COPE if last else None, rooms, i == 0, i == len(row) - 1, base, None); m = f.mesh(p)
            if o: c, w, si = o.get("at", (s0 + s1) / 2), o["w"] / 2, lo + o.get("sill", 0); hole = (c - w, si, c + w, si + o["h"])
            else: hole = None
            if o and o.get("pair"):  # the pale post between the two panes
                q = f.mesh(next(q for q in reversed(kit.panels) if q.name == p.name + "w")); q.box((c - 0.13, -0.3, si), (c + 0.13, -0.06, si + o["h"]), POST, "z- z+ y-")
            if plain: continue
            g = f.point((s0 + s1) / 2, 0.6); gz = land(g[0], g[1]) - 0.5
            if k < 2:
                lines(m, s0, s1, lo, hi, hole, low=gz)
                if base < lo - 0.3: lines(m, s0, s1, lo - 0.6 * round((lo - base) / 0.6), lo, None, 0.052, gz)
            else:
                m.upright([(s0, lo - 0.05), (s1, lo - 0.05), (s1, lo + 0.05), (s0, lo + 0.05)], 0.012, LINE)
            if k == 2:  # the dark band of patterned brick above the first floor
                m.upright([(s0, lo + 0.05), (s1, lo + 0.05), (s1, lo + 0.93), (s0, lo + 0.93)], 0.014, BAND); n_ = max(1, round((s1 - s0) / 0.58)); e = (s1 - s0) / n_
                for j in range(n_): u = s0 + e * (j + 0.5); m.upright([(u - 0.2, lo + 0.49), (u, lo + 0.29), (u + 0.2, lo + 0.49), (u, lo + 0.69)], 0.02, BANDDARK)
                for q in (0.15, 0.8): m.upright([(s0, lo + q), (s1, lo + q), (s1, lo + q + 0.05), (s0, lo + q + 0.05)], 0.02, BANDDARK)
    sh.build, sh.wall = keep
    return f


def pairs(n, o, pitch=7.0, skip=()):
    """Calm wall with a pair of panes in the middle of each bay."""
    c = max(1, round(n / pitch)); w = n / c; half = min(1.85, w / 2 - 0.05); marks = [(w * (i + 0.5) - half, w * (i + 0.5) + half) for i in range(c)]; row, at = [], 0.0
    for i, (p, q) in enumerate(marks):
        if p - at > 0.05: row.append((at, p, None))
        row.append((p, q, o() if i not in skip else None)); at = q
    if n - at > 0.05: row.append((at, n, None))
    return row
def at(n, *spots, cut=4.2):
    """Openings at fixed places along a wall: (middle, opening). The wall between is cut into plain panels."""
    row, p = [], 0.0
    def plain(a, z):
        c = max(1, math.ceil((z - a) / cut - 0.1)); return [(a + (z - a) * i / c, a + (z - a) * (i + 1) / c, None) for i in range(c)] if z - a > 0.04 else []
    for c, o in spots: w = o["w"] / 2 + 0.3; row += plain(p, max(p, c - w)); row.append((max(p, c - w), min(n, c + w), {**o, "at": c})); p = min(n, c + w)
    return row + plain(p, n)
def blank(k, n): return at(n)
def narrow(n, *spots, **more): return at(n, *[(c, slim(**more)) for c in spots])


LOWP, MAINP = 16.6, 21.0
# Front, downhill block that steps forward. The big lecture hall is behind its two lowest storeys.
wall("fa", (X0, YN), (NX, YN), (0, 1, 2, 3), lambda k, n: blank(k, n) if k == 0 else narrow(n, 3.7, 7.4, 11.2, 15.0, 18.7, sill=1.5, h_=2.0) if k == 1 else pairs(n, lambda: pair(k)), foot=-3.0, par=LOWP)
wall("fb", (NX, YN), (NX, YF), (0, 1, 2, 3), lambda k, n: at(n, (2.7, slim())) if k else blank(k, n), mitre=(1, -1), foot=-3.0, par=LOWP)
STAIRX = 12.5 - NX
wall("fc", (NX, YF), (RX0, YF), (0, 1, 2, 3), lambda k, n: at(n, (STAIRX, door(1.9, 2.1, sill=2.2))) if k == 0 else narrow(n, 2.2, 5.0, 7.8, 10.6, 13.4, 16.2, STAIRX, 25.6) if k == 1 else at(n, (3.54, pair(k)), (10.6, pair(k)), (16.6, pair(k)), (STAIRX, slim(1.0, 2.6)), (25.6, pair(k))), mitre=(-1, 1), foot=-3.0, par=LOWP)
# The recess: brick side walls, a glass wall at the back (below), the beam with the name, and the tall window grids above it.
wall("rl", (RX0, YF), (RX0, RY), (1, 2), lambda k, n: blank(k, n) if k == 1 else at(n, (1.7, door(1.1, 2.3))), mitre=(1, -1), foot=-0.8)
wall("rr", (RX1, RY), (RX1, YF), (1, 2), lambda k, n: at(n, (2.0, slim(1.0, 2.4))), mitre=(-1, 1), foot=-0.8)
wall("ra", (RX0, YF), (RX1, YF), (3, 4), lambda k, n: at(n, (3.7, gridwin()), (10.3, gridwin())), mitre=(0, 0))
beam_ = Facade(kit, "beam", (RX0, YF), (RX1, YF))
for i in range(4):
    s0, s1 = 14.0 * i / 4, 14.0 * (i + 1) / 4; p = beam_.panel(f"beam.{i}", s0, s1, 9.5, L[3], "concrete", 0.5, 2); m = beam_.mesh(p); m.box((s0, -0.5, 9.5), (s1, 0.0, L[3]), BUFF, "x- x+ z+"); m.upright([(s0, 9.5), (s1, 9.5), (s1, 9.62), (s0, 9.62)], 0.012, LINE)
wall("fe", (RX1, YF), ARC0, (1, 2, 3, 4), blank, mitre=(1, 0.3), foot=-0.8, par=MAINP)
# The curved wall: ribbons of glass from end to end on every floor.
for i, (p, q) in enumerate(zip(ARC, ARC[1:])):
    t = 0.076 / 2
    wall(f"arc{i}", p, q, (1, 2, 3, 4), lambda k, n: [(0, n, dict(w=n - 0.08, h=1.75, sill=1.25, cols=1, rows=1, frame=BRONZE, pane=PANE, deep=0.12))], mitre=(t, t), foot=-0.8, par=MAINP)
# Stair turret at the uphill corner, turned to the campus grid.
HILL = 22.7
def turret(k, n): return at(n, (n / 2, door(1.5, 2.3))) if k == 1 else at(n, (n / 2, slim(0.9, 2.9)))
wall("t1", ARC1, T1, (1, 2, 3, 4), blank, mitre=(-0.6, 1), foot=-0.4, par=HILL)
wall("t2", T1, T2, (1, 2, 3, 4), turret, foot=-0.4, par=HILL)
wall("t3", T2, T3, (1, 2, 3, 4), blank, mitre=(1, -0.6), foot=-0.4, par=HILL)
wall("t4", T3, F0, (1, 2, 3, 4), lambda k, n: [(0, n, None)], mitre=(-0.6, -1), foot=-0.4, par=MAINP)
# Uphill side. The path from the hill comes to a door in the corner block, the footbridge to one above it.
wall("ga", F0, F1, (1, 2, 3, 4), lambda k, n: at(n, (5.05, door(1.9))) if k == 1 else at(n, (4.0, slim()), (10.3, door(1.9))) if k == 2 else at(n, (3.2, pair(k)), (9.3, pair(k))), mitre=(-1, 1), foot=-0.4)
wall("gb", F1, (TX1, YB), (1, 2, 3, 4), lambda k, n: narrow(n, 2.0, 5.0, 8.4, 11.4, 14.4) if k > 9 else at(n, *[(c, slim()) for c in (2.6, 5.8, 10.4, 13.4)], (18.9, door(1.9))) if k == 1 else pairs(n, lambda: pair(k)), foot=-0.6)
wall("gc", (TX1, YB), (TX0, YB), (1,), lambda k, n: narrow(n, *[2.0 + 2.93 * i for i in range(8)]), mitre=(0, 0), foot=-1.4, par=7.75)
wall("gd", (TX1, YB), (TX1, TY), (2, 3, 4), lambda k, n: at(n, (3.4, pair(k))) if k > 2 else blank(k, n), mitre=(1, -1), par=MAINP)
glassy = dict(w=3.4, h=2.8, sill=0.0, cols=4, rows=1, door=True, frame=BRONZE, pane="clear", deep=0.2)
wall("ge", (TX1, TY), (TX0, TY), (2, 3, 4), lambda k, n: at(n, (3.2, pair(k)), (8.7, glassy), (15.8, glassy), (21.3, pair(k))) if k == 2 else at(n, *[(3.06 + 6.13 * i, gridwin(4.6, 2.6, 0.9) if k == 3 else pair(k)) for i in range(4)]), mitre=(-1, -1), par=MAINP)
wall("gf", (TX0, TY), (TX0, YB), (2, 3, 4), lambda k, n: at(n, (3.4, pair(k))) if k > 2 else blank(k, n), mitre=(-1, 1), par=MAINP)
wall("gg", (TX0, YB), (X0, YB), (0, 1, 2, 3, 4), lambda k, n: blank(k, n) if k == 0 else narrow(n, 2.4, 5.3, 9.6, 12.6, 15.6) if k == 1 else pairs(n, lambda: pair(k), 6.4), foot=-3.9, par=MAINP)
# Downhill end: the dock, the low middle with its round bay, the forward block.
dock = dict(w=4.0, h=3.3, sill=0.0, door=True, build="rollDoor", solid="corrugated#8f8d86@0.35", cols=1, rows=1, frame=BRONZE, deep=0.2)
wall("ha", (X0, YB), (X0, WY0), (0, 1, 2, 3, 4), lambda k, n: at(n, (5.2, dock), (9.6, door(1.1))) if k == 0 else narrow(n, 2.6, 5.4, 9.4, 12.4) if k == 1 else pairs(n, lambda: pair(k), 7.6), mitre=(1, 1), foot=-4.6, par=MAINP)
for i, (p, q) in enumerate(zip(BAY, BAY[1:])):
    entry = i == 1
    def look(k, n, entry=entry, i=i):
        if k == 0: return at(n, (1.35, door(1.5, 2.1, sill=2.2))) if entry else blank(k, n)
        return [(0, n, dict(w=n - 0.3, h=2.0, sill=1.1, cols=max(1, round(n / 1.2)), rows=1, frame=BRONZE, pane=PANE, deep=0.15))]
    wall(f"bay{i}", p, q, (0, 1), look, mitre=(-0.3 if i == 0 else 0.15, 0.15 if i < 4 else -0.3), foot=-3.4, par=7.6)
wall("hb", (X0, WY0), (X0, WY1), (2,), lambda k, n: pairs(n, lambda: pair(k), 6.7), mitre=(0, 0), par=12.1)
wall("hc", (X0, WY1), (X0, YN), (0, 1, 2, 3), lambda k, n: blank(k, n) if k == 0 else narrow(n, 4.0, 8.2, 12.4, sill=1.5, h_=2.0) if k == 1 else pairs(n, lambda: pair(k), 8.0), mitre=(-0.3, 1), foot=-3.4, par=LOWP)
# Walls that look down on the low roofs.
wall("ia", (X0, WY0), (WX, WY0), (3, 4), lambda k, n: at(n, (3.0, pair(k)), (7.9, door(1.1) if k == 3 else slim())), mitre=(1, -1), par=MAINP)
wall("ib", (WX, WY0), (WX, WY1), (3,), lambda k, n: pairs(n, lambda: pair(k), 6.7), mitre=(-1, -1))
wall("ic", (WX, WY1), (X0, WY1), (3,), lambda k, n: at(n, (2.2, door(1.1)), (7.0, pair(k))), mitre=(-1, 1), par=LOWP)
wall("id", (WX, WY0), (WX, SET), (4,), lambda k, n: at(n, (3.4, pair(k)), (10.1, pair(k)), (17.6, door(1.9))), mitre=(-1, 1), par=MAINP)
wall("ie", (WX, SET), (RX0, SET), (4,), lambda k, n: at(n, (4.0, pair(k)), (9.0, pair(k)), (15.8, pair(k)), (22.6, gridwin(4.6, 2.6, 0.9)), (28.4, door(1.9)), (33.5, door(1.9)), (37.5, pair(k))), mitre=(1, -1), par=MAINP)
wall("if", (RX0, SET), (RX0, YF), (4,), blank, mitre=(-1, 1))

# ---- Floors. Holes are the atrium, the stairs, and the two rooms that are two storeys high.
AW = (-10.0, -3.6, 16.0, 5.6)  # the atrium
C1 = (-17.0, -8.2); C3 = (12.5, 12.45); C5 = (-32.62, 2.9)
S1 = lab.Frame(*C1, math.pi); S3 = lab.Frame(*C3); S5 = lab.Frame(*C5, math.pi)
def turned(F, z0, z1, **more):
    u0, v0, u1, v1 = well(0, 0, z0, z1, **more); p, q = F(u0, v0), F(u1, v1); return (min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1]))
H1, H3, H5 = turned(S1, 0, 4.4), turned(S3, 0, 4.4), turned(S5, 0, 4.4)
HOLLOW, TRADE = (21.0, 5.6, 33.2, RY - 0.15), (-8.6, 10.8, 10.4, YF - 0.4)
def sheet(name, ring, z, t, build, st, over, under, **more): return pieces(kit, b, name, ring, z, t, build, st, over, under, step=more.pop("step", 6.2), **more)
INNER = [S2(2.7, -0.4), S2(-2.7, -0.4)]
EASTSIDE = [*ARC, INNER[1], INNER[0], F0, F1]  # the uphill end, without the turret
G0 = [(X0, YN), (NX, YN), (NX, YF), (16.0, YF), (16.0, -6.2), (TX0, -6.2), (TX0, YB), (X0, YB), *BAY]
sheet("f0", G0, L[0], 0.4, "slab", 0, FLOORS[0], None)
RAKE = -13.0; HALLA = 8.2
sheet("f1", [(RAKE, HALLA), (RAKE, YN), (NX, YN), (NX, YF), (16.0, YF), (16.0, -6.2), (TX0, -6.2), (TX0, YB), (X0, YB), *BAY, (X0, HALLA)], L[1], 0.3, "slab", 1, FLOORS[1], RAW, holes=[H1, H3, H5])
sheet("f1e", [(16.0, YF), (RX0, YF), (RX0, RY), (RX1, RY), (RX1, YF), *EASTSIDE, (TX0, YB), (TX0, -6.2), (16.0, -6.2)], L[1], 1.9, "slab", 0, FLOORS[1], None)
sheet("porch", [(RX0, 22.6), (RX1, 22.6), (RX1, RY), (RX0, RY)], L[1] - 0.02, 2.4, "slab", 0, "tileFloor#a89c8b@0.35", None, shown=True, edge=WALK)
sheet("bayroof", [*BAY], L[2], 0.3, "slab", 2, RED, CEIL, shown=True, kind="roof")
sheet("f2", [(X0, YN), (NX, YN), (NX, YF), (RX0, YF), (RX0, RY), (RX1, RY), (RX1, YF), *EASTSIDE, (TX1, YB), (TX1, TY), (TX0, TY), (TX0, YB), (X0, YB)], L[2], 0.3, "slab", 2, FLOORS[2], CEIL, holes=[H1, H3, AW, HOLLOW, TRADE])
sheet("terrace", [(TX0, TY), (TX1, TY), (TX1, YB), (TX0, YB)], L[2], 0.3, "slab", 2, "tileFloor#b09a88@0.35", CEIL, shown=True, kind="roof")
FAN = 6.5; ROWS = 13; REAR = CR - 0.4 - 1.9; DEEP = (REAR - FAN) / ROWS; HB0, HB1 = -3.0, SET  # lecture hall in the curve: rings of seats
sheet("f3", [(X0, YN), (NX, YN), (NX, YF), *EASTSIDE, (TX1, YB), (TX1, TY), (TX0, TY), (TX0, YB), (X0, YB), (X0, WY0), (WX, WY0), (WX, WY1), (X0, WY1)], L[3], 0.3, "slab", 3, FLOORS[3], CEIL, holes=[H1, H3, AW])
sheet("midroof", [(X0, WY1), (WX, WY1), (WX, WY0), (X0, WY0)], L[3], 0.3, "slab", 3, RED, CEIL, shown=True, kind="roof")
sheet("f4", [(WX, SET), (RX0, SET), (RX0, HB0), (36.98, HB0), *[p for p in ARC if p[1] < HB0 - 0.1], INNER[1], INNER[0], F0, F1, (TX1, YB), (TX1, TY), (TX0, TY), (TX0, YB), (X0, YB), (X0, WY0), (WX, WY0)], L[4], 0.3, "slab", 4, FLOORS[4], CEIL, holes=[H1, AW])
sheet("f4n", [(RX0, YF), ARC0, *[p for p in ARC[1:] if p[1] > HB1 + 0.1], ray(math.asin((HB1 - CC[1]) / CR), CR), (RX0, HB1)], L[4], 0.3, "slab", 4, FLOORS[4], CEIL)
sheet("lowroof", [(X0, YN), (NX, YN), (NX, YF), (RX0, YF), (RX0, SET), (WX, SET), (WX, WY1), (X0, WY1)], L[4], 0.3, "slab", 4, RED, CEIL, shown=True, kind="roof")
SKY = (-10.8, -4.4, 16.8, 6.4); PX0, PY0 = RX0, 8.6
ring5 = [(WX, SET), (RX0, SET), (RX0, YF), ARC0, *EASTSIDE[1:], (TX1, YB), (TX1, TY), (TX0, TY), (TX0, YB), (X0, YB), (X0, WY0), (WX, WY0)]
sheet("roof", ring5, TOP, 0.3, "steelDeck", 5, RED, CEIL, shown=True, kind="roof", holes=[SKY, H1])

# ---- The entrance: glass wall two storeys high, the round canopy on brick piers.
g = Facade(kit, "glass", (RX0, RY), (RX1, RY)); cuts = [0, 2.2, 4.2, 6.0, 8.0, 9.8, 11.8, 14.0]
for i, (s0, s1) in enumerate(zip(cuts, cuts[1:])):
    dr = i in (1, 3, 5); c, hw = (s0 + s1) / 2, (s1 - s0) / 2
    p = g.panel(f"glass.d{i}", s0, s1, L[1], L[1] + 2.6, "metalDoor" if dr else "curtainWall", 0.12, 1, kind="door" if dr else "window", supports="f1e.0"); lab.glaze(g.mesh(p), Arch(c, hw, L[1] + 2.6, "flat"), L[1], 0, 2, 1 if dr else 2, BRONZE, "clear", dr)
    for j, (z0, z1) in enumerate(((L[1] + 2.6, L[2]), (L[2], 9.5))):
        p = g.panel(f"glass.u{i}.{j}", s0, s1, z0, z1, "curtainWall", 0.12, 2, kind="window", supports=f"beam.{min(3, int(c / 3.5))}"); lab.glaze(g.mesh(p), Arch(c, hw, z1, "flat"), z0, 0, 2, 2, BRONZE, "clear")
KX, KY, KR, KZ = 26.5, 20.6, 4.7, L[2]
def disc(r, n=24): return [(KX + r * math.cos(-2 * math.pi * i / n), KY + r * math.sin(-2 * math.pi * i / n)) for i in range(n)]
PIERS = [(23.7, 18.6), (29.3, 18.6), (23.7, 22.1), (29.3, 22.1)]
for i, (x, y) in enumerate(PIERS):
    p = kit.panel(f"pier{i}", "column", "brick", (x, y, (KZ - 0.5) / 2), 0, 0, (0.8, KZ - 0.5, 0.8), 0); m = p.mesh((x, y, 0)); m.box((-0.4, -0.4, 1.2), (0.4, 0.4, KZ - 0.5), BUFF, "z- z+"); m.box((-0.46, -0.46, 1.2), (0.46, 0.46, L[1] + 0.35), STONE, "z-"); m.box((-0.46, -0.46, KZ - 0.72), (0.46, 0.46, KZ - 0.5), STONE, "z+")
ring_ = disc(KR); quarter = len(ring_) // 4
for i in range(4):
    part = [(KX, KY)] + [ring_[(i * quarter + j) % len(ring_)] for j in range(quarter + 1)]; xs, ys = [q[0] for q in part], [q[1] for q in part]
    p = kit.slab(f"canopy.{i}", min(xs), min(ys), max(xs), max(ys), KZ, 0.5, "concrete", 1, "membrane#b9b8b2@0.3", SOFFIT, kind="roof", outline=part, inside=False, supports=",".join(f"pier{j}" for j in range(4))); b.floors.append((min(xs), min(ys), max(xs), max(ys), KZ, p)); m = p.mesh((0, 0, 0))
    for u, v in zip(part[1:], part[2:]): m.quad((*u, KZ - 0.5), (*v, KZ - 0.5), (*v, KZ + 0.08), (*u, KZ + 0.08), "steel#c9ccce@0.05", ((u[0] + v[0]) / 2 - KX, (u[1] + v[1]) / 2 - KY, 0))
b.floors = [f_ for f_ in b.floors if not f_[5].name.startswith("canopy")]
cat = kit.slab("catwalk", RX0, 15.45, 24.3, 17.1, L[2], 0.12, "steelDeck", 2, "steel#6d7072@0.3", "steel#55585a@0.3", outline=[(RX0, 15.45), (RX0, 16.65), (23.45, 17.1), (24.3, 16.4), (23.4, 15.45)], edge=DARKSTEEL, inside=False, kind="roof", supports="rl.2.1,canopy.2,canopy.1")

# ---- Roof: clerestory and barrel skylight over the atrium, the room above the entrance, stair heads, the plant tower.
def box_(name, x0, y0, x1, y1, lo, hi, looks, st, mat=BUFF, top=None, build="studBrick", over=RED, floor=None, foot=None, cope=True):
    """Four walls and a lid. `looks` gives the openings of the front, right, back and left wall."""
    c = [(x0, y1), (x1, y1), (x1, y0), (x0, y0)]
    for i, (p, q) in enumerate(zip(c, c[1:] + c[:1])):
        f = Facade(kit, f"{name}{i}", p, q, 1, 1); row = at(f.length, *looks[i])
        for j, (s0, s1, o) in enumerate(row):
            hole = ar = None
            if o: w = o["w"] / 2; hole = (o["at"] - w, lo + o.get("sill", 0), o["at"] + w, lo + o.get("sill", 0) + o["h"]); ar = Arch(o["at"], w, hole[3], "flat")
            q_ = f.panel(f"{name}{i}.{j}", s0, s1, lo if foot is None else foot, hi, build, 0.35, st, opening=hole); m = f.mesh(q_); m.pierced(s0, s1, lo, hi, 0, mat, ar, hole and hole[1]); m.pierced(s0, s1, lo, hi, -0.35, WALL, ar, hole and hole[1], -1); m.upright([(s0, lo + 0.02), (s1, lo + 0.02), (s1, lo + 0.1), (s0, lo + 0.1)], 0.012, LINE)
            if cope: m.box((s0, -0.4, hi), (s1, 0.06, hi + 0.1), COPE, ("" if j == 0 else "x- ") + ("" if j == len(row) - 1 else "x+"))
            if o:
                m.reveal(ar, hole[1], -0.35, 0, mat); k_ = "door" if o.get("door") else "window"; g_ = f.panel(f"{name}{i}.{j}{k_[0]}", hole[0], hole[2], hole[1], hole[3], o.get("build", "metalDoor" if k_ == "door" else "glass"), 0.1, st, kind=k_, out=-0.15); lab.glaze(f.mesh(g_), ar, hole[1], -0.15, o["cols"], o["rows"], o["frame"], o["pane"], k_ == "door", 0, o.get("solid"))
    if top is not None: sheet(f"{name}.top", [c[3], c[0], c[1], c[2]], top, 0.3, "steelDeck", st + 1, over, WALL, shown=True, kind="roof")
strip_ = lambda w: dict(w=w, h=1.5, sill=0.55, cols=round(w / 1.2), rows=1, frame=BRONZE, pane="clear", deep=0.15)
SX0, SY0, SX1, SY1 = SKY; SC = 22.4
box_("clere", SX0, SY0, SX1, SY1, TOP, SC, [[(3.45 + 6.9 * i, strip_(5.4)) for i in range(4)], [(5.4, strip_(7.0))], [(3.45 + 6.9 * i, strip_(5.4)) for i in range(4)], [(5.4, strip_(7.0))]], 6, cope=False)
cy, hw_ = (SY0 + SY1) / 2, (SY1 - SY0) / 2; RISE = 2.7; BIG = (hw_ ** 2 + RISE ** 2) / (2 * RISE); half_ = math.asin(hw_ / BIG); NB = 6
bow = [(cy + BIG * math.sin(half_ * (2 * i / NB - 1)), SC + RISE - BIG + BIG * math.cos(half_ * (2 * i / NB - 1))) for i in range(NB + 1)]
def ribs(p, cell):
    """The grey metal bars of the barrel."""
    m = p.mesh(p.frame[0]); u0, u1 = min(q[0] for q in cell), max(q[0] for q in cell); v0, v1 = min(q[1] for q in cell), max(q[1] for q in cell); BAR = "paint#7e868b@0.15"
    for u in (u0, (u0 + u1) / 2): m.box((u - 0.035, v0, -0.1), (u + 0.035, v1, 0.05), BAR, "y- y+")
    m.box((u0, v1 - 0.03, -0.08), (u1, v1 + 0.03, 0.04), BAR, "x- x+")
for i, ((y0, z0), (y1, z1)) in enumerate(zip(bow, bow[1:])): kit.slope(f"barrel.{i}", [(SX0, y0, z0), (SX1, y0, z0), (SX1, y1, z1), (SX0, y1, z1)], "curtainWall", 7, "glass#8d9a9f", step=(3.45, 9), thickness=0.12, back="paint#b9c6cc@0.05!0.12", each=ribs)
for tag, x, out in (("w", SX0, -1), ("e", SX1, 1)):  # the two half-round ends
    p = kit.panel(f"barrel.{tag}", "wall", "metalSheet", (x, cy, SC + RISE / 2), math.pi / 2, 0, (2 * hw_, RISE, 0.12), 7, outline=[round(v, 3) for q in bow for v in (q[0] - cy, q[1] - SC - RISE / 2)]); m = p.mesh((0, 0, 0) if False else (x, cy, 0))
    for o in (1, -1): m.face([(q[0] - cy, 0.06 * o, q[1]) for q in bow], "seamMetal#8a9297@0.2", (0, o, 0))
big = lambda w: dict(w=w, h=2.7, sill=0.4, cols=round(w / 1.05), rows=3, frame=BRONZE, pane=PANE, deep=0.3)
box_("pent", PX0, PY0, RX1, YF, TOP, 24.0, [[(3.7, big(5.2)), (10.3, big(5.2))], [(4.6, big(4.2))], [(3.0, big(3.4)), (8.6, door(1.9)), (12.0, slim(0.6, 2.4))], [(2.2, door(1.1)), (6.0, big(3.2))]], 6, top=PENT)
box_("h1", H1[0] - 0.4, H1[1] - 0.4, H1[2] + 0.4, -6.3, TOP, 23.0, [[(2.0, door(1.1, 2.2))], [], [(2.0, slim(0.9, 1.6))], []], 6, top=22.8)
TW = (24.4, YB, X1, -3.4); T5, T6 = 25.8, 31.8
grille = lambda w, h_=2.6, sill=2.2: dict(w=w, h=h_, sill=sill, cols=round(w / 0.8), rows=9, frame="paint#4c4640@0.2", pane="paint#24211f@0.2", deep=0.25, build="metalSheet")
box_("tw", *TW, TOP, T5, [[(2.2, door(1.1)), (5.6, grille(3.4))], [(4.6, grille(5.2)), (13.6, grille(5.2))], [(4.2, grille(5.2))], [(3.0, door(1.9)), (8.4, grille(4.6)), (14.8, grille(4.6))]], 6, top=None, cope=False)
look_ = lambda w: dict(w=w, h=1.6, sill=1.05, cols=round(w / 1.3), rows=1, frame=BRONZE, pane=PANE, deep=0.2)
box_("tx", *TW, T5, T6, [[(4.2, look_(5.2))], [(4.6, look_(5.4)), (13.6, look_(5.4))], [(4.2, look_(5.2))], [(4.6, look_(5.4)), (13.6, look_(5.4))]], 7, top=T6 - 0.4)
ST = lab.Frame(29.9, -8.2, math.pi); HT = turned(ST, TOP, T5)
sheet("tw.f", [(TW[0], TW[1]), (TW[0], TW[3]), (TW[2], TW[3]), (TW[2], TW[1])], T5, 0.3, "steelDeck", 7, "steel#7b7e80@0.3", RAW, holes=[HT], shown=True)
switchback(h, "tower", ST, 0, 0, TOP, T5, 6)

# ---- Stairs.
for k in range(4): switchback(h, f"bus.{k}", S1, 0, 0, L[k], L[k + 1], k)
switchback(h, "bus.4", S1, 0, 0, L[4], TOP, 4)
for k in range(3): switchback(h, f"street.{k}", S3, 0, 0, L[k], L[k + 1], k)
switchback(h, "bay.0", S5, 0, 0, L[0], L[1], 0)
HILLS = dict(landing=1.35, slope=37.5)
for k in (1, 2, 3): switchback(h, f"hill.{k}", S2, 0, -0.35, L[k], L[k + 1], k, **HILLS)
switchback(h, "hill.4", S2, 0, -0.35, L[4], TOP, 4, **HILLS)
slab4(kit, b, "hill.f", [S2(-2.4, -0.4), S2(2.4, -0.4), S2(2.4, 4.2), S2(-2.4, 4.2)], L[1], 1.9, "slab", 0, FLOORS[1], None, None)
slab4(kit, b, "hill.top", [S2(-2.7, -1.6), S2(2.7, -1.6), S2(2.7, 4.4), S2(-2.7, 4.4)], HILL - 0.4, 0.3, "steelDeck", 7, RED, WALL, None, kind="roof", inside=False)
HH = [S2(2.7, -0.4), S2(2.7, -1.75), S2(-2.7, -1.75), S2(-2.7, -0.4)]
for i, (p, q, o) in enumerate(((HH[0], HH[1], None), (HH[1], HH[2], (1.95, door(1.5, 2.2))), (HH[2], HH[3], None))):  # front of the stair head, on the roof
    f = Facade(kit, f"hh{i}", p, q, *((0, 1), (1, 1), (1, 0))[i]); row = at(f.length, *([o] if o else []))
    for j, (s0, s1, o_) in enumerate(row):
        w = o_ and o_["w"] / 2; hole = o_ and (o_["at"] - w, TOP, o_["at"] + w, TOP + 2.2); ar = o_ and Arch(o_["at"], w, TOP + 2.2, "flat"); q_ = f.panel(f"hh{i}.{j}", s0, s1, TOP, HILL, "studBrick", 0.3, 6, opening=hole); m = f.mesh(q_)
        for y, n, mat in ((0, 1, BUFF), (-0.3, -1, WALL)): m.pierced(s0, s1, TOP, HILL, y, mat, ar, TOP, n)
        m.box((s0, -0.35, HILL), (s1, 0.06, HILL + 0.1), COPE)
        if o_: m.reveal(ar, TOP, -0.3, 0, BUFF); g_ = f.panel(f"hh{i}.d", hole[0], hole[2], TOP, hole[3], "metalDoor", 0.1, 6, kind="door", out=-0.12); lab.glaze(f.mesh(g_), ar, TOP, -0.12, 2, 1, BRONZE, PANE, True)
def cross(name, x, y0, y1, k, wide=2.4, landing=1.3):
    """An atrium stair: from gallery edge to gallery edge, straight across the open middle, one storey up."""
    z0, z1 = L[k], L[k + 1]; d = 1 if y1 > y0 else -1; run = (abs(y1 - y0) - landing) / 2; zm = (z0 + z1) / 2; m0, m1 = y0 + d * run, y0 + d * (run + landing); posts = []
    for i, (xx, yy) in enumerate(((x - wide / 2 + 0.25, m0 + d * 0.3), (x + wide / 2 - 0.25, m1 - d * 0.3))):
        q = kit.panel(f"{name}.p{i}", "column", "steelColumn", (xx, yy, (L[1] + zm - 0.25) / 2), 0, 0, (0.2, zm - 0.25 - L[1], 0.2), 1); posts.append(q.name); q.mesh((xx, yy, L[1])).tube((0, 0, 0), (0, 0, zm - 0.25 - L[1]), 0.1, "paint#e6e2d8@0.05", 10, caps=False)
    land_ = slab4(kit, b, f"{name}.land", [(x - wide / 2, m0), (x + wide / 2, m0), (x + wide / 2, m1), (x - wide / 2, m1)], zm, 0.25, "slab", k + 1, "granite#bdb4a2@0.1", "paint#d9d4c8@0.1", BRONZE, supports=",".join(posts), inside=False)
    for tag, a, e, st, sup in (("a", (x, y0, z0), (x, m0, zm), k, None), ("b", (x, m1, zm), (x, y1, z1), k + 1, land_.name)):
        q = b.stairs(f"{name}.{tag}", a, e, wide, st, "granite#bdb4a2@0.1", riser="paint#8d867a@0.1", under="paint#d9d4c8@0.1", build="steelDeck", stringer=BRONZE, supports=sup)
        for o in (1, -1): glass_rail(h, f"{name}.{tag}{o}", a, e, o * (wide / 2 - 0.05), st, q.name)
    for o in (1, -1): glass_rail(h, f"{name}.l{o}", (x, m0, zm), (x, m1, zm), o * (wide / 2 - 0.05), k + 1, land_.name)
CROSS = {1: (10.4, AW[1], AW[3]), 2: (3.0, AW[3], AW[1]), 3: (-4.4, AW[1], AW[3])}
for k, (x, y0, y1) in CROSS.items(): cross(f"grand.{k}", x, y0, y1, k)

# ---- Rails round the open middles.
def edge(name, k, a, z, gaps=()):
    """A glass rail along x or y, left open between the given marks."""
    along = 0 if abs(a[1] - z[1]) < 0.01 else 1; lo, hi = sorted((a[along], z[along])); marks = [lo]
    for g0, g1 in sorted(gaps): marks += [g0, g1]
    marks.append(hi)
    for i in range(0, len(marks), 2):
        if marks[i + 1] - marks[i] > 0.3:
            p, q = ((marks[i], a[1]), (marks[i + 1], a[1])) if along == 0 else ((a[0], marks[i]), (a[0], marks[i + 1])); glass_rail(h, f"{name}.{i}", (*p, L[k]), (*q, L[k]), 0, k)
for k in (2, 3, 4):
    gap = {AW[1]: [], AW[3]: []}
    for kk, (x, y0, y1) in CROSS.items():
        if kk + 1 == k: gap[y1].append((x - 1.2, x + 1.2))
        if kk == k: gap[y0].append((x - 1.2, x + 1.2))
    edge(f"r{k}s", k, (AW[0], AW[1] - 0.06), (AW[2], AW[1] - 0.06), gap[AW[1]]); edge(f"r{k}n", k, (AW[0], AW[3] + 0.06), (AW[2], AW[3] + 0.06), gap[AW[3]]); edge(f"r{k}w", k, (AW[0] - 0.06, AW[1]), (AW[0] - 0.06, AW[3])); edge(f"r{k}e", k, (AW[2] + 0.06, AW[1]), (AW[2] + 0.06, AW[3]))
edge("lob.s", 2, (HOLLOW[0], HOLLOW[1] - 0.06), (HOLLOW[2], HOLLOW[1] - 0.06)); edge("lob.w", 2, (HOLLOW[0] - 0.06, HOLLOW[1]), (HOLLOW[0] - 0.06, HOLLOW[3])); edge("lob.e", 2, (HOLLOW[2] + 0.06, HOLLOW[1]), (HOLLOW[2] + 0.06, HOLLOW[3])); edge("trade", 2, (TRADE[0], TRADE[1] - 0.06), (TRADE[2], TRADE[1] - 0.06))

# ---- Columns: slim and white round the atrium, on the same lines on every floor.
def column(x, y, k, size=0.5, mat="paint#ece8de@0.08", hi=None):
    z0, z1 = L[k], (LV[k + 1] - 0.3 if hi is None else hi); p = kit.panel(f"col{k}.{x:.0f}.{y:.0f}", "column", "concrete", (x, y, (z0 + z1) / 2), 0, 0, (size, z1 - z0, size), k); m = p.mesh((x, y, z0), 1 < 0 if abs(y) < 7 and k else True); m.box((-size / 2, -size / 2, 0), (size / 2, size / 2, z1 - z0), mat, "z- z+"); return p
COLX = (-10.35, -0.7, 6.7, 16.35)
for k in range(5):
    for x in COLX:
        for y in (AW[1] - 0.4, AW[3] + 0.4): column(x, y, k, mat=RAW if k == 0 else "paint#ece8de@0.08")
    if k: column(21.2, 5.2, k) if k < 3 else None; column(28.6, -5.6, k) if False else None
for x in (21.6, 26.5, 31.4): column(x, 5.2, 1) if x > 22 else None; column(x, 5.2, 2) if x > 22 else None

# ---- Walls between rooms. Doors are given by where they stand.
def slimdoor(p, m, q, z0, t, looks, storey, name, i, centre):
    """The kit's door frame, drawn without the faces that lie against the wall or the floor."""
    s0, s1, top = q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q["high"]; trim, w = looks.trim, q.get("casing", 0.07); e = t + 0.012
    for s, n in ((s0, 1), (s1, -1)): m.quad((s, -e, z0), (s, e, z0), (s, e, top), (s, -e, top), trim, (n, 0, 0))
    m.quad((s0, -e, top), (s1, -e, top), (s1, e, top), (s0, e, top), trim, (0, 0, -1))
    for o in (1, -1):
        y1 = e * o; m.upright([(s0 - w, z0), (s0, z0), (s0, top + w), (s0 - w, top + w)], y1, trim, o); m.upright([(s1, z0), (s1 + w, z0), (s1 + w, top + w), (s1, top + w)], y1, trim, o); m.upright([(s0, top), (s1, top), (s1, top + w), (s0, top + w)], y1, trim, o)
    kitdoor(p, _Leaf(m), q, z0, t, looks, storey, name, i, centre)
class _Leaf:
    """Lets the kit draw the leaf only: skips the frame, which comes first."""
    def __init__(self, m): self.m, self.n = m, 0
    def quad(self, *a, **k): pass
    def box(self, *a, **k):
        self.n += 1
        if self.n > 6: self.m.box(*a, **k)
    def face(self, *a, **k): self.m.face(*a, **k)
kitdoor = b._door; b._door = slimdoor
SKIRT = b.looks.base; b.looks.base = None
kitpartition = b.partition; BANDS = []; SIDES = []  # every blank stretch of inner wall, for the things that hang there
def partition(name, a, e, z0, z1, storey, doors=(), **more):
    """The kit's inner wall with a lean skirting: only where a floor meets it, and only the faces that show."""
    made = kitpartition(name, a, e, z0, z1, storey, doors, **more); t = more.get("thick", 0.16) / 2
    for p in made:
        w, hole = p.props["size"][0], p.props.get("opening"); m = p.mesh(None, True); hh = (z1 - z0) / 2; c, s = math.cos(p.yaw), math.sin(p.yaw)
        for o in (1, -1):
            f = (p.center[0] - s * o * (t + 0.35), p.center[1] + c * o * (t + 0.35)); 
            if z1 - z0 < 2.5 or not any(q[0] <= f[0] <= q[2] and q[1] <= f[1] <= q[3] and abs(q[4] - z0) < 0.05 for q in b.floors): continue
            if storey == 4 and f[0] > RX0 and HB0 < f[1] < HB1: continue  # the air of the round hall
            for u, v in ([(-w / 2, hole[0]), (hole[2], w / 2)] if hole else [(-w / 2, w / 2)]):
                if name == "lift4b" and f[0] > p.center[0]: v = min(v, HB0 - p.center[1])  # beyond that it stands in the round hall
                if v - u > 0.05: BANDS.append((p, storey, u, v, t, o, -hh)); m.upright([(u, -hh), (v, -hh), (v, -hh + 0.16), (u, -hh + 0.16)], (t + 0.008) * o, SKIRT, o)
            if not hole and w > 1.7: SIDES.append((p, storey, (-s * o, c * o), (p.center[0] - s * o * t, p.center[1] + c * o * t), w, z0))
    return made
b.partition = partition
def D(at_, wide=1.1, leaf="open", high=2.2, **k): return {"at": at_, "wide": wide, "high": high, "leaf": leaf, "panels": "half", "casing": 0.07, "knob": False, **k}
def O(at_, wide=2.4, high=2.7): return {"at": at_, "wide": wide, "high": high, "leaf": None, "casing": 0.08}
def top_(k): return LV[k + 1] - 0.3
def px(name, k, y, x0, x1, doors=(), thick=0.18, **more): return b.partition(name, (x0, y), (x1, y), L[k], more.pop("hi", top_(k)), k, [{**d, "at": d["at"] - x0} for d in doors], thick=thick, step=4.6, **more)
def py(name, k, x, y0, y1, doors=(), thick=0.18, **more): return b.partition(name, (x, y0), (x, y1), L[k], more.pop("hi", top_(k)), k, [{**d, "at": d["at"] - y0} for d in doors], thick=thick, step=4.6, **more)
def pane(name, a, z, k, doors=(), top=3.0, step=2.4, set_=None):
    """A glass wall between a room and the gallery: panes you can see and shoot through, a strip of wall above. `doors` are metres from a."""
    f = Facade(kit, name, a, z); n = max(1, round(f.length / step)); hi = top_(k); spans, at__ = [], 0.0
    for d in sorted(doors):
        c = max(1, round((d - 0.8 - at__) / step)) if d - 0.8 - at__ > 0.3 else 0; spans += [(at__ + (d - 0.8 - at__) * i / c, at__ + (d - 0.8 - at__) * (i + 1) / c, 0) for i in range(c)]; spans.append((d - 0.8, d + 0.8, 1)); at__ = d + 0.8
    if f.length - at__ > 0.3: c = max(1, round((f.length - at__) / step)); spans += [(at__ + (f.length - at__) * i / c, at__ + (f.length - at__) * (i + 1) / c, 0) for i in range(c)]
    for j, (s0, s1, dr) in enumerate(spans):
        c, w = (s0 + s1) / 2, (s1 - s0) / 2 - 0.06; ar = Arch(c, w, L[k] + top, "flat"); p = f.panel(f"{name}.{j}", s0, s1, L[k], hi, "drywall", 0.16, k, kind="partition", out=0.08, opening=(c - w, L[k], c + w, L[k] + top)); m = f.mesh(p, True); [m.pierced(s0, s1, L[k], hi, 0.08 * o, WALL, ar, L[k], o) for o in (1, -1)]; m.reveal(ar, L[k] + 0.015, -0.085, 0.085, BRONZE)
        if dr:  # a glass leaf that stands open against the next pane
            m.box((c + w - 0.05, 0.08, L[k] + 0.02), (c + w, 0.08 + 1.2, L[k] + 0.3), BRONZE); m.box((c + w - 0.05, 0.08, L[k] + top - 0.75), (c + w, 1.28, L[k] + top - 0.65), BRONZE); m.box((c + w - 0.05, 1.2, L[k] + 0.3), (c + w, 1.28, L[k] + top - 0.7), BRONZE); m.box((c + w - 0.05, 0.08, L[k] + 0.3), (c + w, 0.14, L[k] + top - 0.7), BRONZE)
        else: q = f.panel(f"{name}.{j}w", c - w, c + w, L[k], L[k] + top, "glass", 0.08, k, kind="window", out=0.04); lab.glaze(f.mesh(q, True), ar, L[k], 0.04, 2, 2, BRONZE, "clear")
GN, GS, CS = 8.2, -6.2, -8.4  # gallery walls front and back, and the back corridor
ZW, ZE = -12.6, 18.7
def core1(k):  # round the bus stair
    x0, x1, y0 = H1[0] - 0.12, H1[2] + 0.12, H1[1] - 0.12; py(f"c1w{k}", k, x0, y0, -8.2); py(f"c1e{k}", k, x1, y0, -8.2); px(f"c1s{k}", k, y0, x0, x1)
for k in range(5): core1(k)
# Level 1, half in the hill: dock, strong room, plant, common room, the foot of the big lecture hall.
k = 0; CON = dict(thick=0.3, build="concrete")
px("a.n", 0, GN, X0 + 0.4, 16.0, [D(-28.6, 1.5), D(-5.4), O(1.6, 2.3, 2.5), O(12.5, 2.4, 2.6)], **CON); py("a.rake", 0, -18.6, GN, YN - 0.4, hi=0.15, **CON); py("a.w1", 0, NX + 0.1, GN, YF - 0.4, [D(14.6)]); 
py("a.w2", 0, -2.0, GN, YF - 0.4, [D(15.2, 1.1)], **CON); py("a.w3", 0, 10.7, GN, YF - 0.4, [D(10.0, 1.1)], **CON); py("a.w4", 0, 14.4, GN, YF - 0.4)
py("a.e", 0, 15.85, GS, YF - 0.4, **CON); px("a.s", 0, GS + 0.05, ZW, 16.0, **CON); px("a.s2", 0, GS, X0 + 0.4, ZW, [D(-28.4, 1.5), O(-17.0, 2.6), D(-13.8)])
py("a.m1", 0, ZW, GS, GN, [D(-4.6), O(1.0, 2.6), D(6.7)]); py("a.m2", 0, -22.6, GS, GN, [D(-4.6), O(1.0, 2.6), D(6.4)]); py("a.m3", 0, 2.0, GS, 5.0, [D(-1.4, 1.5)]); px("a.m4", 0, 5.0, 2.0, 15.7, [D(5.6), D(13.4)])
px("a.d", 0, -8.2, X0 + 0.4, H1[0] - 0.12, [O(-26.4, 2.6, 2.8), D(-21.4)]); py("a.d2", 0, H1[0] - 0.12, YB + 0.4, H1[1] - 0.12, [D(-17.4, 1.5)]); py("a.d3", 0, TX0 - 0.45, YB + 0.4, GS, **CON)
for p in kit.panels:  # the edge of level 2 shows in the lecture hall, above its side wall
    if p.name.startswith("a.n.") and p.center[0] - p.props["size"][0] / 2 < RAKE:
        w = p.props["size"][0] / 2; e = min(w, RAKE - p.center[0]); m = p.mesh((p.center[0], GN, 0), True); m.upright([(-w, L[1] - 0.32), (e, L[1] - 0.32), (e, L[1] + 0.02), (-w, L[1] + 0.02)], 0.152, WALL, 1); m.quad((-w, 0.08, L[1] + 0.02), (e, 0.08, L[1] + 0.02), (e, 0.152, L[1] + 0.02), (-w, 0.152, L[1] + 0.02), WALL, (0, 0, 1))
def bayopen(k):
    """The wall between the bay and the wing. It closes against the outer wall on both sides, and a slim post covers each corner of the bay."""
    py(f"bayo{k}", k, X0 + 0.06, WY0 + 0.3, WY1 - 0.2, [O(-4.6, 1.3, 2.4), O(4.7, 2.6, 2.6)], hi=L[1] - 0.02 if k == 0 else top_(1))
    for i, y in enumerate((WY0 + 0.15, WY1)): p = kit.panel(f"bayj{k}{i}", "partition", "drywall", (X0 + 0.19, y, (L[k] + top_(k)) / 2), 0, 0, (0.5, top_(k) - L[k], 0.42), k); hh = (top_(k) - L[k]) / 2; p.mesh(None, True).box((-0.25, -0.21, -hh), (0.25, 0.21, hh), WALL, "z- z+")
    for i in range(1, 5):
        a, v, e = BAY[i - 1], BAY[i], BAY[i + 1]; d0, d1 = math.atan2(v[1] - a[1], v[0] - a[0]), math.atan2(e[1] - v[1], e[0] - v[0]); t = (d0 + d1) / 2; r = 0.415 / math.cos((d1 - d0) / 2); c = (v[0] + math.sin(t) * r, v[1] - math.cos(t) * r)
        p = min((q for q in kit.panels if q.name.startswith(f"bay{i}.{k}") and q.kind == "wall"), key=lambda q: math.dist(q.center[:2], c)); t -= d1  # the mesh has the axes of its wall, which runs along d1
        for s, way in ((-1, d0 - d1), (1, 0.0)): m = p.mesh((*c, 0), True); u, w = math.cos(way) * 0.1 * s, math.sin(way) * 0.1 * s; m.quad((0, 0, L[k]), (u, w, L[k]), (u, w, top_(k)), (0, 0, top_(k)), WALL, (math.sin(way), -math.cos(way), 0))
for k in (0, 1): bayopen(k)
# Level 2, the entrance: lobby, atrium floor, trading room, coffee, the top of the lecture hall, a lab, offices.
pane("b.n", (-8.6, GN), (10.5, GN), 1, doors=(2.4, 16.6)); px("b.n1", 1, GN, ZW, -8.6, [O(-10.7, 2.8)]); px("b.n2", 1, GN, 10.5, ZE, [O(12.5, 2.4), D(16.6)]); py("b.t1", 1, -8.7, GN, YF - 0.4, [D(15.0, 1.5)], hi=L[2]); py("b.t2", 1, 10.6, GN, YF - 0.4, [D(10.4, 1.5)], hi=L[2]); py("b.t3", 1, 14.4, GN, YF - 0.4, [D(10.2)]); py("b.t4", 1, ZE, GN, RY)
px("b.h", 1, GN, X0 + 0.4, ZW); py("b.h2", 1, -12.5, GN, YN - 0.4, [O(10.1, 1.6), O(21.2, 1.6)])
def west(k):
    """The downhill wing on both sides of its passage: rooms with glass to it."""
    x0 = X0 + 0.4 if k < 3 else WX + 0.4
    pane(f"w{k}n", (x0, 2.6), (ZW, 2.6), k, doors={1: (4.0, 14.4), 2: (2.3, 6.6, 11.2, 15.7), 3: (5.0,)}[k]); pane(f"w{k}s", (x0, -0.2), (ZW, -0.2), k, doors={1: (4.0, 14.4), 2: (2.3, 6.6, 11.2, 15.7), 3: (5.0,)}[k]); py(f"w{k}e", k, ZW, GS, GN, [D(-4.6), O(1.2, 2.5), D(6.6)])
    if k < 3: py(f"w{k}a", k, -22.0, 2.6, GN if k == 1 else GN, [D(7.0)]); py(f"w{k}b", k, -22.0, GS, -0.2, [D(-5.2)])
for k in (1, 2, 3): west(k)
def back(k):
    """Rooms on the uphill side and their corridor."""
    px(f"s{k}g", k, GS, X0 + 0.4 if k < 3 else WX + 0.35, 24.0, [*([D(-28.0, 1.5)] if k < 3 else []), O(-17.0, 2.4), D(-13.8), O(-7.5, 2.6), O(5.4, 2.6), O(14.0, 2.4)]); px(f"s{k}c", k, CS, X0 + 0.4, H1[0] - 0.12, [D(-29.0), D(-20.4)]); px(f"s{k}c2", k, CS, H1[2] + 0.12, 24.5, [D(-13.6), D(-10.0), D(-1.8, 1.5), D(5.2), D(11.0), O(14.0, 2.0), D(17.2), D(22.4)])
    py(f"s{k}a", k, H1[0] - 0.12, YB + 0.4, H1[1] - 0.12, [D(-17.0)]); py(f"s{k}b", k, TX0 + (0 if k == 1 else 0.0), YB + 0.4 if k == 1 else TY + 0.4, CS, [D(-10.2)]); py(f"s{k}d", k, TX1 + (0 if k == 1 else 0.0), YB + 0.4 if k == 1 else TY + 0.4, CS, [D(-10.0)]); py(f"s{k}e", k, 15.6, YB + 0.4, CS, [D(-18.4)]); py(f"s{k}f", k, 24.5, YB + 0.4, GS, [D(-19.6), D(-11.0), O(-7.3, 2.0)]); py(f"s{k}h", k, 27.1, YB + 0.4, -9.4, [D(-18.2), O(-14.4 if k < 4 else -11.6, 2.0)])
    if k < 4: px(f"s{k}i", k, -12.9, 27.1, X1 - 0.4, [D(30.0)]); px(f"s{k}j", k, -16.1, 27.1, X1 - 0.4, [D(30.0)])
    else: px(f"s{k}i", k, -14.0, 27.1, X1 - 0.4, [D(30.0)])
    px(f"s{k}k", k, -9.4, 27.1, X1, [D(29.4)] if k > 1 else [])
for k in (1, 2, 3, 4): back(k)
px("b.s1", 1, -4.75, 24.5, 36.2, [O(26.4, 2.2), O(33.6, 2.2)]); px("b.s2", 2, -4.75, 24.5, 36.2, [O(26.4, 2.2), O(33.6, 2.2)]); px("b.s3", 3, -4.75, 24.5, 36.2, [O(26.4, 2.2), O(33.6, 2.2)]); px("b.s4", 4, -4.75, 24.5, 36.2, [O(26.4, 2.2), O(33.6, 2.2)])
for k in (1, 2, 3, 4):  # turret, open to the corridor
    P_ = b.partition(f"tur{k}", S2(2.55, -0.02), S2(-2.55, -0.02), L[k], top_(k), k, [O(2.55, 3.2, 2.7)], thick=0.18) if False else None
# Lifts: two cars at the uphill end of the atrium.
for k in range(1, 5):
    py(f"lift{k}", k, 19.1, GS, -1.4, []); px(f"lift{k}n", k, -1.4, 19.1, 21.4); py(f"lift{k}b", k, 21.4, GS, -1.4)
# Level 3: team rooms, the balcony over the trading room, lounge on the terrace.
pane("c.n", (-8.6, GN), (10.5, GN), 2, doors=(1.4, 17.4)); px("c.n1", 2, GN, ZW, -8.6, [O(-10.7, 2.8)]); px("c.n2", 2, GN, 10.5, ZE, [O(12.5, 2.4), D(16.6)]); py("c.t1", 2, -8.7, GN, YF - 0.4, [D(9.5)]); py("c.t2", 2, 10.6, GN, YF - 0.4, [D(9.5)]); py("c.t3", 2, 14.4, GN, YF - 0.4, [D(10.2)]); py("c.t4", 2, ZE + 0.6, GN, RY + 0.2)
px("c.h", 2, GN, X0 + 0.4, ZW, [D(-24.6)]); py("c.h2", 2, RAKE, GN, YN - 0.4, [D(10.1, 1.5), D(21.2)]); py("c.h3", 2, -22.0, GN, YN - 0.4, [D(12.0)])
# Level 4: seminar rooms, reading room, faculty, the foot of the round lecture hall.
px("d.n", 3, GN, ZW, ZE + 0.6, [O(-10.7, 2.8), D(-6.6), D(-1.2), D(3.2), D(8.4), O(12.5, 2.4), D(16.6)]); py("d.t1", 3, -8.7, GN, YF - 0.4, [D(15.4)]); py("d.t0", 3, 1.0, GN, YF - 0.4, [D(15.4)]); py("d.t2", 3, 10.6, GN, YF - 0.4, [D(10.4)]); py("d.t3", 3, 14.4, GN, YF - 0.4, [D(10.2)])
px("d.h", 3, GN, WX + 0.1, ZW, [D(-16.0)]); py("d.h2", 3, RAKE, GN, YN - 0.4, [O(10.1, 1.6), O(21.2, 1.6)])
# Level 5: boardroom, dean, offices, all behind the terrace roofs.
px("e.n", 4, GN, ZW, ZE + 0.6, [D(-10.7, 1.5), D(-6.6), D(1.6, 1.5), D(8.0), D(12.4), D(17.2)]); py("e.t1", 4, -8.7, GN, SET - 0.4, [D(9.6)]); py("e.t2", 4, 4.6, GN, SET - 0.4, [D(13.2)]); py("e.t3", 4, 10.6, GN, SET - 0.4, [D(9.6)]); py("e.w", 4, ZW, GS, GN, [D(-4.6), O(1.2, 2.5), D(6.6)]); px("e.w2", 4, 2.6, WX + 0.4, ZW, [D(-16.6)]); px("e.w3", 4, -0.2, WX + 0.4, ZW, [D(-16.6)]); px("e.w4", 4, GN, WX + 0.4, ZW, [D(-16.6)])

def under(x, y, z):
    """The floor panel you stand on at this point."""
    near = min(abs(f[4] - z) for f in b.floors); return min((f for f in b.floors if abs(f[4] - z) < near + 0.05), key=lambda f: max(f[0] - x, 0, x - f[2]) + max(f[1] - y, 0, y - f[3]))[5]
for part in ("seats.py", "dress.py", "marvels.py", "outside.py", "occupied.py", "walls.py", "colours.py", "places.py"):
    if (HERE / part).exists(): exec(compile((HERE / part).read_text(), part, "exec"))


def far(m):
    """The silhouette from more than 300 m."""
    def side(a, z, lo, hi, mat): l = math.dist(a, z); m.quad((*a, lo), (*z, lo), (*z, hi), (*a, hi), mat, ((a[1] - z[1]) / l, (z[0] - a[0]) / l, 0))
    for f_, ks, mat, foot in sh.runs:
        lo = max(foot, -3.6) if foot is not None else L[ks[0]]; roofs = {"fa": LOWP, "fb": LOWP, "fc": LOWP, "hc": LOWP, "ic": LOWP, "gc": 7.75, "hb": 12.1}
        hi = roofs.get(f_.name, HILL if f_.name[0] == "t" and f_.name != "t4" else 7.6 if f_.name.startswith("bay") else MAINP if ks[-1] == 4 else LV[ks[-1] + 1])
        side(f_.a, f_.b, lo, hi, mat)
        def strip(s0, s1, z0, z1, m_, out=0.05): a, z = f_.point(s0, out), f_.point(s1, out); m.quad((a[0], a[1], z0), (z[0], z[1], z0), (z[0], z[1], z1), (a[0], a[1], z1), m_, ((a[1] - z[1]), (z[0] - a[0]), 0))
        for k in ks:
            if f_.name.startswith("arc"): strip(0, f_.length, L[k] + 1.2, L[k] + 3.0, "paint#3e4446@0.1")
            elif k > 1 and f_.length > 6:
                if f_.name == "ra": [strip(c - 2.6, c + 2.6, L[k] + 0.55, L[k] + 3.85, "paint#4a4f50@0.1") for c in (3.7, 10.3)]
                else: n = max(1, round(f_.length / 7)); [strip(f_.length * (q + 0.5) / n - 1.5, f_.length * (q + 0.5) / n + 1.5, L[k] + 1.05, L[k] + 3.25, "paint#4a4f50@0.1") for q in range(n)]
            if k == 2 and f_.name[0] != "r": strip(0, f_.length, L[2], L[2] + 0.93, "brickTan#967d69@0.25")
    for ring, z in ((ring5, TOP), ([(X0, YN), (NX, YN), (NX, YF), (RX0, YF), (RX0, SET), (WX, SET), (WX, WY1), (X0, WY1)], L[4]), ([(X0, WY1), (WX, WY1), (WX, WY0), (X0, WY0)], L[3]), ([(TX0, TY), (TX1, TY), (TX1, YB), (TX0, YB)], L[2]), (BAY, L[2]), ([ARC1, T1, T2, T3], HILL)):
        for q in cells(ring, 60): m.face([(*v, z) for v in q], RED, (0, 0, 1))
    def block(x0, y0, x1, y1, lo, hi, mat=BUFF, top=RED):
        c = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]; [side(a, z, lo, hi, mat) for a, z in zip(c, c[1:] + c[:1])]; m.face([(*q, hi) for q in c], top, (0, 0, 1))
    block(PX0, PY0, RX1, YF, TOP, 24.0); block(*TW, TOP, T6); block(SX0, SY0, SX1, SY1, TOP, SC); block(H1[0] - 0.4, H1[1] - 0.4, H1[2] + 0.4, -6.3, TOP, 23.0)
    for (y0, z0), (y1, z1) in zip(bow, bow[1:]): m.face([(SX0, y0, z0), (SX1, y0, z0), (SX1, y1, z1), (SX0, y1, z1)], "paint#7d878c@0.15", (0, 0, 1))
    for x in (SX0, SX1): m.face([(x, *q) for q in bow], "paint#8a9297@0.2", (x - 3, 0, 0))
    block(RX0, RY, RX1, 24.8, -1.0, 1.9, STONE, STONE); m.quad((RX0, YF - 0.3, L[1]), (RX1, YF - 0.3, L[1]), (RX1, YF - 0.3, 9.5), (RX0, YF - 0.3, 9.5), "paint#2c2c2b@0.1", (0, 1, 0)); side((RX0, YF), (RX1, YF), 9.5, L[3], BUFF); m.face([(*q, KZ) for q in disc(KR, 10)], "paint#c9ccce@0.1", (0, 0, 1))
kit.far.append(far)
h.finish()
if "--count" in sys.argv:
    from collections import Counter
    import re
    n, mats_ = Counter(), Counter()
    for p in kit.panels:
        for (_, i, tag), m in p.meshes.items(): n[("in " if i else "out ") + re.sub(r"[\d.\-]+.*", "", p.name) + ("/" + tag if tag else "")] += m.triangles; [mats_.update({("in " if i else "out ") + s_: len(q[2]) // 3}) for s_, q in m.parts.items()]
    print([q for q in n.most_common(200) if q[0].startswith("out")][:26]); print([q for q in n.most_common(200) if q[0].startswith("in ")][:26]); print(mats_.most_common(20)); print(Counter(p.kind for p in kit.panels))
