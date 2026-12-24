"""Supple Science. python3 tools/city/heroes/landmark-supple/model.py

A bent bar on a slope. x points south to the car park, y east to Ingram: the bar runs along y, the wing turns 45 degrees at the
bend. Level 1 opens to the car park and is dug into the hill, level 2 opens to the court on the north side, one storey higher.
Two corridors run the whole length with rooms outside and a core between them. Outline from the survey, roof from the aerial.
What is known and what is guessed is in NOTES.md.
"""
import json
import math
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "science-kit"))
from lab import *  # noqa: E402,F403
import lab  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
from inside import Looks  # noqa: E402
from kit import Mesh, clip  # noqa: E402

BUFF, SOLDIER, STAIN = "brickTan#b49d8a@0.5", "brickTan#9d8574@0.5", "brickTan#a08c7a@0.65"
COPE, PALE, WALK, PEBBLE = "paint#3b3734@0.3", "concrete#cfc6b3@0.45", "concrete#c3bcab@0.5", "gravelRoof#6d675e@0.5"
REDMETAL, RED, NAVY, BRONZE = "seamMetal#a5564a@0.35", "membrane#97534a@0.9", "paint#23324f@0.1", "paint#2b2724@0.15"
CONC, DARKGLASS, BLINDGLASS, SOFFIT = "concrete#b4ada0@0.4", "glass#56646b", "glass#56646c", "stucco#4d4943@0.3"  # panes: see panes.py
L = [0.1, 4.3, 8.5, 12.7]; ROOF4 = 16.9; LV = L + [ROOF4]; T = 0.45
# One look for each floor, so that nobody has to count stairs: a wall, a painted lower part, the frames, the floor, the ceiling.
WALLS = ["paint#b9bdb6@0.3", "paint#e0d8c4@0.12", "paint#d9dfd2@0.12", "paint#e6e4dc@0.15"]
DADOS = ["paint#4f7377@0.3", "tileFloor#b5793f@0.2", "paint#7d9c7c@0.15", "tileFloor#dfe0da@0.2"]
FLOORS = ["concrete#8e8f8a@0.45", "granite#a2917a@0.15", "tileFloor#b9c0ab@0.25", "tileFloor#b4aea2@0.35"]
CEILS = ["concrete#8c8a84@0.4", "ceilingTile#dcd8cc@0.12", "ceilingTile#d8dcd4@0.12", "paint#d8d6ce@0.2"]
LOOKS = [Looks(WALLS[0], DADOS[0], "paint#35494c@0.2", "paint#3a4a4d@0.2", "paint#52696b@0.2", "paint#35393a@0.3", 1.35),
         Looks(WALLS[1], DADOS[1], "paint#6b4526@0.1", "paint#5b4632@0.1", "planks#8a5f38@0.1", "paint#4a3a2c@0.2", 1.05),
         Looks(WALLS[2], DADOS[2], "paint#54705a@0.1", "paint#5f6f62@0.1", "planks#a58a5c@0.1", "paint#3f4a42@0.2", 1.2),
         Looks(WALLS[3], DADOS[3], "paint#a9aaa4@0.1", "paint#77807d@0.1", "paint#8f9a96@0.15", "paint#5a5f5e@0.2", 1.5)]
b.looks = LOOKS[1]
E, W = lab.Frame(), lab.Frame(0, 0, 3 * math.pi / 4)  # W: u runs north-east along the wing, v toward the court
S = lab.Frame(0, 0, -math.pi / 2)  # stairs that climb toward +x: S(-y, x)
ground = json.loads((HERE / "ground.json").read_text())


def land(x, y):
    g, st, r = ground["rows"], ground["step"], ground["reach"]; u, v = (x + r) / st, (y + r) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


# ---- Openings. A window is one square pane over a low one, in a deep straight reveal.
def win(w=2.2, **more): return dict(w=w, h=2.95, sill=0.35, cols=1, rows=1, frame=BRONZE, pane=DARKGLASS, deep=0.3, supple=True, **more)
def door(w=2.0, h_=2.5, **more): return {**dict(w=w, h=h_, door=True, cols=2 if w > 1.5 else 1, rows=1, frame=BRONZE, pane=DARKGLASS, deep=0.28), **more}


_kitglaze = halls.glaze
def glaze(m, arch, sill, y, cols, rows, frame, pane, door=False, blind=0.0, solid=None):
    if door or solid or rows != 1 or arch.top() - sill < 2.8: return _kitglaze(m, arch, sill, y, cols, rows, frame, pane, door, blind, solid)
    c, w, top = arch.c, arch.half, arch.top(); f = 0.06; low, bar = sill + 0.52, sill + 0.75
    for a, z in ((c - w, c - w + f), (c + w - f, c + w)): m.box((a, y - 0.09, sill), (z, y, top), frame, "z- z+" + (" x-" if a < c - w + 0.01 else " x+"))
    m.box((c - w + f, y - 0.09, top - f), (c + w - f, y, top), frame, "x- x+ z+"); m.box((c - w + f, y - 0.09, sill), (c + w - f, y, sill + f), frame, "x- x+ z-")
    m.box((c - w + f, y - 0.12, low), (c + w - f, y + 0.05, bar), PALE, "x- x+")
    for z0, z1 in ((sill + f, low), (bar, top - f)): m.upright([(c - w + f, z0), (c + w - f, z0), (c + w - f, z1), (c - w + f, z1)], y - 0.045, pane)
halls.glaze = lab.glaze = glaze

sh = Shell(h, L[:3], L[3], BUFF, T)
_bay = sh.bay
BLINDS = (0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0)  # which windows may have blinds; of those the game's shader gives six in ten one
def dressed(shell):
    old = shell.bay
    def bay(f, k, i, s0, s1, lo, hi, o, *rest):
        """The kit's wall with bricks on end round the hole, a sill, and the marks the rain leaves under it."""
        halls.WHITEWALL = WALLS[min(shell.first + k, 3)]
        if o and o.get("supple"): o = {**o, "pane": BLINDGLASS if BLINDS[(k * 5 + i * 3 + len(f.name) * 2) % len(BLINDS)] else DARKGLASS}
        if o and not o.get("sill"): o = {"ledge": FLOORS[min(shell.first + k, 3)], **o}  # a threshold level with the floor, in the floor's colour
        p = old(f, k, i, s0, s1, lo, hi, o, *rest); m = f.mesh(p)
        if o and not o.get("bare"):
            c, w = o.get("at", (s0 + s1) / 2), o["w"] / 2; z0, z1 = lo + o.get("sill", 0), lo + o.get("sill", 0) + o["h"]; r = 0.22; q = 0.014
            m.upright([(c - w - r, z1), (c + w + r, z1), (c + w + r, z1 + r), (c - w - r, z1 + r)], q, SOLDIER); m.quad((c - w - r, 0, z1 + r), (c + w + r, 0, z1 + r), (c + w + r, q, z1 + r), (c - w - r, q, z1 + r), SOLDIER, (0, 0, 1))
            for x in (c - w - r, c + w): m.upright([(x, z0), (x + r, z0), (x + r, z1), (x, z1)], q, SOLDIER)
            n = round((2 * w + 2 * r) / 0.21)
            for j in range(1, n): x = c - w - r + (2 * w + 2 * r) * j / n; m.upright([(x - 0.006, z1 + 0.004), (x + 0.006, z1 + 0.004), (x + 0.006, z1 + r - 0.004), (x - 0.006, z1 + r - 0.004)], q + 0.002, "paint#c6bbae@0.5")
            if o.get("sill"):
                m.box((c - w - 0.08, -0.02, z0 - 0.1), (c + w + 0.08, 0.07, z0), PALE, "y-")
                for x, d, long_ in ((c - w - 0.06, 0.07, 1.15), (c - w + 0.05, 0.05, 0.6), (c + w - 0.02, 0.08, 0.95), (c + w * 0.55, 0.05, 0.4), (c - w * 0.35, 0.06, 0.5)):
                    long_ = min(long_ * (0.8 + (i * 7 + k * 3) % 5 * 0.1), z0 - lo + 0.9 if shell.first + k < 3 else z0 - lo - 0.12)  # on level 4 a stain ends at the roof, not in the room below
                    m.face([(x, 0.004, z0 - 0.1), (x + d, 0.004, z0 - 0.1), (x + d * 0.75, 0.004, z0 - 0.1 - long_), (x + d * 0.35, 0.004, z0 - 0.1 - long_)], STAIN, (0, 1, 0))
        return p
    shell.bay = bay
dressed(sh)

# ---- Corners of the survey, clockwise.
A0, A1, A2, A3, A4 = (-9.89, -34.94), (-9.89, -13.52), (-12.14, -13.52), (-12.14, -10.54), (-9.632, -10.54)
G1, G2 = (-9.632, -1.6), (-4.47, -1.6)  # the gable's far corner, and where the wing's wall comes out behind it
B0, B1, B2, B3, B4 = (-9.632, 3.735), (-23.822, 18.407), (-20.962, 20.345), (-25.914, 25.403), (-12.836, 38.431)
B5, B6, B7, B8, B9, B10 = (-9.059, 34.535), (-7.113, 35.959), (-8.425, 37.424), (-3.76, 41.968), (-1.738, 39.692), (-3.094, 37.808)
B11, B12, B13, B14, B15 = (9.435, 25.257), (13.725, 29.169), (25.312, 17.019), (21.609, 12.971), (22.19, 12.381)
C0, C1, C2, C3, C4 = (22.19, -33.54), (24.292, -33.54), (24.285, -36.568), (17.593, -36.568), (17.593, -35.345)
CX, C5, C6, C7, C8 = (22.19, -35.345), (15.307, -35.345), (15.307, -41.38), (-0.228, -41.38), (-0.228, -34.94)
low = -1.4
def bays(pitch=4.5, **more): return lambda k, n: even(n, pitch, win(**more))
def blank(k, n): return even(n, 4.4)
def either(*rows): return lambda k, n: rows[min(k, len(rows) - 1)](n) if callable(rows[min(k, len(rows) - 1)]) else rows[min(k, len(rows) - 1)]
def edge(name, a, z, row, mitre=(0, 0), first=0, buried=True, ks=(1, 2)):
    """An outer wall. `buried`: level 1 is only its foundation in the hill, without windows and without a room behind it."""
    if buried: sh.run(f"{name}f", a, z, (0,), blank, mitre, foot=-0.3, rooms=False)
    sh.run(name, a, z, ks if buried else (0, *ks), row, mitre, foot=None if buried else low)


edge("n1", A0, A1, bays()); edge("n2", A1, A2, lambda k, n: [(0, n, door(1.2, 2.3, at=n / 2 + 0.05, solid="paint#4a4d4c@0.3") if k == 1 else None)], (0, 1)); edge("n3", A2, A3, lambda k, n: [(0, n, win(1.1))], (1, 1)); edge("n4", A3, A4, blank, (1, 0))
edge("n6", B0, B1, bays(4.1), ks=(1,)); n7 = 5 * 20.41 / 5
sh.run("n7", G2, B1, (2,), lambda k, n: [(0, 3.4, None), (3.4, n - 20.41, win(at=(3.4 + n - 20.41) / 2 + 0.3))] + [(n - 20.41 + 4.082 * i, n - 20.41 + 4.082 * (i + 1), win()) for i in range(5)])
edge("n8", B1, B2, blank, (1, 0)); edge("n9", B2, B3, bays(3.6))
edge("e1", B3, B4, lambda k, n: ([(0, 4.6, None), (4.6, 9.2, None), (9.2, 13.6, win()), (13.6, 18.0, door(1.8, at=16.0, open="leaf")), (18.0, n, None)] if k == 0 else even(n, 4.6, win())), buried=False)
edge("e2", B4, B5, bays(), (1, 0), buried=False); edge("e3", B5, B6, blank, buried=False); edge("e4", B6, B7, blank, buried=False)
slit = dict(w=1.0, h=3.1, sill=0.5, cols=1, rows=3, frame=NAVY, pane=DARKGLASS, deep=0.3)
edge("e5", B7, B8, lambda k, n: [(0, 2.2, None), (2.2, 4.4, slit), (4.4, n, None)], (1, 1), buried=False); edge("e6", B8, B9, blank, (1, 1), buried=False); edge("e7", B9, B10, blank, buried=False)
edge("s1", B10, B11, lambda k, n: ([(0, 4.4, win()), (4.4, 8.9, win()), (8.9, 13.3, win()), (13.3, n, door(2.0, at=15.6, open="leaf"))] if k == 0 else even(n, 4.5, win())), buried=False)
wide_ = dict(w=3.0, h=2.8, open=True, bare=True)
edge("s2", B11, B15, lambda k, n: (even(n, 4.5, wide_) if k == 0 else even(n, 4.5, win())), buried=False)
edge("s3", B15, C0, bays(4.6), buried=False)
sh.run("s4", C0, CX, (1, 2), lambda k, n: [(0, n, None)], foot=3.3); sh.run("s5", CX, C5, (1, 2), lambda k, n: [(0, 2.2, None), (2.2, n, win())], foot=3.3)
dock = dict(w=3.6, h=3.2, open=True, at=2.9)
edge("w1", C5, C6, lambda k, n: [(0, n, dock if k == 0 else win())], (-1, 1), buried=False); edge("w2", C6, C7, lambda k, n: even(n, 5.1, None if k == 0 else win()), (1, 1), buried=False)
edge("w3", C7, C8, lambda k, n: [(0, n, None if k == 0 else win())], (1, -1), buried=False); edge("w4", C8, A0, lambda k, n: even(n, 4.8, win()))
sh.run("w5", C4, C5, (0,), lambda k, n: [(0, n, None)], foot=low)
for p in kit.panels:  # over the car park entrance the walls stand on a beam between the porch and the stair
    if p.name in ("s4.1.0", "s5.1.0", "s5.1.1"): p.props["supports"] = "s3.0.9,w5.0.0"; f_ = next(q for q in sh.facades if q.name == p.name[:2]); w_ = p.props["size"][0] / 2; c_ = (p.center[0] - f_.a[0]) * f_.dir[0] + (p.center[1] - f_.a[1]) * f_.dir[1]; m = f_.mesh(p, True); m.upright([(c_ - w_, 3.3), (c_ + w_, 3.3), (c_ + w_, L[1]), (c_ - w_, L[1])], -T, WALLS[0], -1); m.quad((c_ - w_, 0.04, 3.3), (c_ + w_, 0.04, 3.3), (c_ + w_, -T, 3.3), (c_ - w_, -T, 3.3), WALLS[0], (0, 0, -1))

# The foundation inside the hill: level 1 ends at the north corridor, and the rooms above it stand on short columns in the fill.
def retaining(name, a, z):
    g = Facade(kit, name, a, z); n = max(1, round(g.length / 4.4))
    for j in range(n):
        p = g.panel(f"{name}.{j}", g.length * j / n, g.length * (j + 1) / n, -0.3, 4.0, "concrete", 0.35, 0, out=0.0); m = g.mesh(p, True)
        u0, u1 = g.length * j / n, g.length * (j + 1) / n
        m.upright([(u0, L[0]), (u1, L[0]), (u1, 4.0), (u0, 4.0)], -0.35, WALLS[0], -1); m.upright([(u0, L[0]), (u1, L[0]), (u1, L[0] + 1.35), (u0, L[0] + 1.35)], -0.37, DADOS[0], -1); m.box((u0, -0.42, L[0] + 1.35), (u1, -0.35, L[0] + 1.41), "paint#35494c@0.2", "x- x+ y+")
K0, K1, K2 = (-1.55, 7.06), W(5.8, -3.85), W(36.0, -3.85)
retaining("hill0", (-0.2, -34.8), (-1.55, -34.8)); retaining("hill1", (-1.55, -34.9), K0); retaining("hill2", K0, K2)
for i, (x, y) in enumerate([(-5.6, -34.9 + 4.3 * j) for j in range(9)] + [W(u, v) for u in (12, 16, 20, 24, 28, 32.6) for v in (0.2,)] + [(-6.4, -9.9), (-6.4, -6.0), (-6.4, -2.0), (-3.2, 3.0), (-9.1, -9.9), (-9.1, -7.36), (-9.1, -4.78), (-9.1, -2.24)]): kit.panel(f"pile{i}", "column", "concrete", (x, y, 1.85), 0, 0, (0.5, 4.3, 0.5), 0)

# ---- Floors. Stairs: one behind the lobby, one at the end of the wing, one at the car park.
S1U, S1V, S1W, S3U, S3V, S2U, S2V = 13.1, 3.2, 2.1, 31.6, 16.2, 34.0, -12.5
def hole(u, v, wide): a = well(u, v, L[0], L[1], wide); return (a[1], -a[2], a[3], -a[0])
H1, H3 = hole(S1U, S1V, S1W), hole(S3U, S3V, 1.5); VOID = (-6.2, -8.9, -1.5, -3.1); PRISM = (-9.632, -10.54, -1.4, -1.6)
EDGE = 32.2  # beyond it the wing's floors are laid round the stair by hand
END = [W(EDGE, 0.40), W(EDGE, -18.0)]
def P_(name, ring, z, t, build, st, over, under, **more): return pieces(kit, b, name, ring, z, t, build, st, over, under, **more)
BAR0 = [(-1.55, -34.94), K0, W(EDGE, -3.85), W(EDGE, -18.05), B5, B6, W(30.6, -24.55), B11, B15, C0, C1, C2, C3, C4, C5, C6, C7, C8]
P_("f0", BAR0, L[0], 0.4, "slab", 0, FLOORS[0], None)
BAR1 = [A0, A1, A2, A3, A4, G1, B0, B1, B2, W(EDGE, 0.44), W(EDGE, -18.05), B5, B6, W(30.6, -24.55), B11, B15, CX, C5, C6, C7, C8]
BAR2 = BAR1[:6] + [G2] + BAR1[7:]
P_("f1", BAR1, L[1], 0.3, "slab", 1, FLOORS[1], CEILS[0], holes=[H1, H3])
P_("f2", BAR2, L[2], 0.3, "slab", 2, FLOORS[2], CEILS[1], holes=[H1, H3, VOID])
P_("f3", BAR2, L[3], 0.35, "slab", 3, RED, CEILS[2], holes=[H1, H3, PRISM], shown=True)
FIN = [W(30.4, -20.5), W(32.4, -20.5), W(32.35, -26.95), W(29.3, -26.8), W(28.95, -24.55), W(30.4, -24.55)]
for k in range(4):
    z = L[k]; over = RED if k == 3 else FLOORS[k]; under = None if k == 0 else CEILS[k - 1]; t = (0.4, 0.3, 0.3, 0.35)[k]; more = dict(inside=k < 3)
    quads = [("a", 35.0 - 2.8, -17.95, 36.1, -14.4), ("b", EDGE, -14.4, 36.1, S2V), ("d", EDGE, -7.74, 36.1, -3.9)] + ([("c", EDGE, -3.9, 36.1, 0.2)] if k else []) + ([("m", EDGE, S2V, 36.1, -7.74)] if k == 0 else [("e", 35.62, S2V, 36.1, -7.74), ("g", EDGE, S2V, 32.38, -7.74)])
    for tag, u0, v0, u1, v1 in quads: slab4(kit, b, f"end{k}{tag}", [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)], z, t, "slab", k, over, under, None, **more)
    p = kit.slab(f"fin{k}", min(q[0] for q in FIN), min(q[1] for q in FIN), max(q[0] for q in FIN), max(q[1] for q in FIN), z, t, "slab", k, over, under, outline=(FIN if area2(FIN) > 0 else FIN[::-1]), inside=k < 3); b.floors.append((-8.4, 35.9, -1.8, 41.9, z, p))
LOWHALL = [B11, B12, B13, B14, B15]
P_("low", LOWHALL, L[0], 0.4, "slab", 0, FLOORS[0], None)

# ---- The aquarium hall: one low storey against the wing under a sloping roof of red metal.
LOWTOP = 3.05; HIGH = 4.32
slow = Shell(h, [L[0]], LOWTOP, BUFF, 0.4); dressed(slow)
short = dict(w=2.2, h=1.7, sill=0.7, cols=1, rows=2, frame=BRONZE, pane=DARKGLASS, deep=0.26)
slow.run("q1", B11, B12, (0,), lambda k, n: [(0, n, short)], (-1, 1), foot=low); slow.run("q2", B12, B13, (0,), lambda k, n: [(0, 4.2, short), (4.2, 8.4, None), (8.4, 12.6, None), (12.6, n, short)], (1, 1), foot=low); slow.run("q3", B13, B14, (0,), lambda k, n: [(0, n, door(1.2, 2.3, at=2.0, solid="paint#4a4d4c@0.3"))], (1, 0), foot=low)
e = 0.35; U0, U1, VO, VI = -5.86 - e, 10.92 + e, -30.15 - e, -24.5
kit.slope("low.roof", [(*W(U0, VO), LOWTOP - 0.02), (*W(U1, VO), LOWTOP - 0.02), (*W(U1, VI), HIGH), (*W(U0, VI), HIGH)], "trussMetal", 1, REDMETAL, step=(4.2, 3.1), thickness=0.18, back="paint#c8cbc4@0.2")
LOWROOF = [q for q in kit.panels if q.name.startswith("low.roof")]
def edging(a, z, wide, high):  # a dark gutter along its foot, dark boards up its ends
    p = min(LOWROOF, key=lambda q: math.dist(q.center, [(v + w_) / 2 for v, w_ in zip(a, z)])); o, *ax = p.frame; q = lambda v: tuple(sum((v[i] - o[i]) * e_[i] for i in range(3)) for e_ in ax); p.mesh(o).beam(q(a), q(z), wide, high, COPE)
for i in range(4): edging((*W(U0 + (U1 - U0) * i / 4, VO - 0.06), LOWTOP - 0.08), (*W(U0 + (U1 - U0) * (i + 1) / 4, VO - 0.06), LOWTOP - 0.08), 0.14, 0.14)
for u_ in (U0, U1):
    for i in range(2): v0_, v1_ = VO + (VI - VO) * i / 2, VO + (VI - VO) * (i + 1) / 2; edging((*W(u_, v0_), LOWTOP - 0.09 + (HIGH - LOWTOP) * i / 2), (*W(u_, v1_), LOWTOP - 0.09 + (HIGH - LOWTOP) * (i + 1) / 2), 0.08, 0.24)
for f_, u0, u1 in ((slow.facades[0], 0, 1), (slow.facades[2], 1, 0)):  # the triangles under the roof's ends
    n = f_.length; pts = [(0, LOWTOP), (n, LOWTOP), (0, HIGH - 0.2)] if u0 == 0 else [(0, LOWTOP), (n, LOWTOP), (n, HIGH - 0.2)]
    p = f_.panel(f"{f_.name}.t", 0, n, LOWTOP, HIGH - 0.2, "studBrick", 0.4, 1, outline=[round(v, 4) for q in pts for v in (q[0] - n / 2, q[1] - (LOWTOP + HIGH - 0.2) / 2)]); f_.mesh(p).upright(pts, 0, BUFF); f_.mesh(p, True).upright(pts, -0.4, WALLS[0], -1)

# ---- The entrance from the court: four round columns, a dark porch, and over it the steep gable with the pointed window.
PF = L[1] - 0.02; NAMEZ = 7.55
g = Facade(kit, "gab", A4, G1); GW = g.length; GC = GW / 2; APEX, SHOULDER = 17.9, L[3]; HW, SILL, SPRING, TIP = 2.25, 9.35, 11.6, 15.4
line = lambda x: SHOULDER + (APEX - SHOULDER) * (1 - abs(x - GC) / GC); head = lambda x: SPRING + (TIP - SPRING) * (1 - abs(x - GC) / HW)
COLS = [0.62, 3.2, GW - 3.2, GW - 0.62]
for i, c in enumerate(COLS):
    x, y, _ = g.point(c, -0.5); p = kit.panel(f"porch.col{i}", "column", "concrete", (x, y, (PF + 8.15) / 2), 0, 0, (0.84, 8.15 - PF, 0.84), 1); p.mesh((x, y, PF)).lathe([(0.47, -0.05), (0.47, 0.08), (0.42, 0.1), (0.42, NAMEZ - PF)], (0, 0, 0), CONC, 20)
cuts = [0, GC - HW, GC, GC + HW, GW]
for i in range(4):
    p = g.panel(f"gab.beam{i}", cuts[i], cuts[i + 1], NAMEZ, SILL, "studBrick", 0.5, 2, supports=f"porch.col{0 if i == 0 else i if i < 3 else 3},porch.col{min(i + 1, 3) if i else 1}"); m = g.mesh(p); m.upright([(cuts[i], NAMEZ + 0.3), (cuts[i + 1], NAMEZ + 0.3), (cuts[i + 1], SILL), (cuts[i], SILL)], 0, BUFF); m.box((cuts[i], -0.5, NAMEZ), (cuts[i + 1], 0.02, NAMEZ + 0.3), PALE, "x- x+ z+"); g.mesh(p, True).upright([(cuts[i], L[2]), (cuts[i + 1], L[2]), (cuts[i + 1], SILL), (cuts[i], SILL)], -0.5, WALLS[2], -1)
for tag, a, z in (("l", 0, GC - HW), ("r", GC + HW, GW)):
    pts = [(a, SILL), (z, SILL), (z, line(z)), (a, line(a))]; mid = (a + z) / 2 + (0.12 if tag == "r" else -0.12); hi = max(line(a), line(z)); w_ = 0.55
    p = g.panel(f"gab.{tag}", a, z, SILL, hi, "studBrick", 0.5, 2, outline=[round(v, 4) for q in pts for v in (q[0] - (a + z) / 2, q[1] - (SILL + hi) / 2)], opening=(mid - w_, SILL + 0.35, mid + w_, SILL + 1.45), supports=f"gab.beam{0 if tag == 'l' else 3}"); ar = Arch(mid, w_, SILL + 1.45, "flat")
    for m, y, o, mat in ((g.mesh(p), 0, 1, BUFF), (g.mesh(p, True), -0.5, -1, WALLS[2])):
        for q in ([(a, SILL), (mid - w_, SILL), (mid - w_, line(mid - w_)), (a, line(a))], [(mid + w_, SILL), (z, SILL), (z, line(z)), (mid + w_, line(mid + w_))], [(mid - w_, SILL), (mid + w_, SILL), (mid + w_, SILL + 0.35), (mid - w_, SILL + 0.35)], [(mid - w_, SILL + 1.45), (mid + w_, SILL + 1.45), (mid + w_, line(mid + w_)), (mid - w_, line(mid - w_))]): m.upright(q, y, mat, o)
    m = g.mesh(p); m.reveal(ar, SILL + 0.35, -0.5, 0, BUFF); m.band(Arch(mid, w_ + 0.2, SILL + 1.65, "flat").outline(SILL + 0.35), ar.outline(SILL + 0.35), 0, 0.014, SOLDIER); m.box((mid - w_ - 0.06, 0, SILL + 0.25), (mid + w_ + 0.06, 0.07, SILL + 0.35), PALE, "y-")
    q = g.panel(f"gab.{tag}w", mid - w_, mid + w_, SILL + 0.35, SILL + 1.45, "glass", 0.08, 2, kind="window", out=-0.28); _kitglaze(g.mesh(q), ar, SILL + 0.35, -0.28, 1, 1, NAVY, DARKGLASS)
    x = GC + (HW + 0.32) * (1 if tag == "r" else -1); m.lathe([(0.3, 0), (0.3, 0.12), (0.25, 0.16), (0.25, 2.2), (0.31, 2.26), (0.31, 2.4), (0.0, 2.42)], (x, 0.12, SILL - 0.02), CONC, 14); m.box((x - 0.36, 0, SILL - 0.2), (x + 0.36, 0.46, SILL - 0.02), PALE, "y-")
    # The slope of the wall over the window, from its side to the tip.
    c0, c1 = (GC - HW, GC) if tag == "l" else (GC, GC + HW); pts = [(c0, head(c0)), (c1, head(c1)), (c1, line(c1)), (c0, line(c0))]; z0, z1 = SPRING, APEX
    p = g.panel(f"gab.h{tag}", c0, c1, z0, z1, "studBrick", 0.5, 2, outline=[round(v, 4) for q in pts for v in (q[0] - (c0 + c1) / 2, q[1] - (z0 + z1) / 2)], supports=f"gab.{tag}"); m = g.mesh(p); m.upright(pts, 0, BUFF); g.mesh(p, True).upright(pts, -0.5, WALLS[2], -1)
    m.face([(c0, 0, head(c0)), (c1, 0, head(c1)), (c1, -0.5, head(c1)), (c0, -0.5, head(c0))], BUFF, (0, 0, -1))
    d = 0.24 * math.hypot(TIP - SPRING, HW) / HW; m.upright([(c0, head(c0)), (c1, head(c1)), (c1, head(c1) + d), (c0, head(c0) + d)], 0.014, SOLDIER)
    for pn, a_, z_ in ((f"gab.{tag}", a, z), (f"gab.h{tag}", c0, c1)): m2 = g.mesh(next(q for q in kit.panels if q.name == pn)); m2.beam((a_, -0.22, line(a_) + 0.06), (z_, -0.22, line(z_) + 0.06), 0.66, 0.16, COPE)
    m = g.mesh(next(q for q in kit.panels if q.name == f"gab.{tag}")); s_ = c0 if tag == "l" else c1; m.quad((s_, -0.5, SILL), (s_, 0, SILL), (s_, 0, SPRING), (s_, -0.5, SPRING), BUFF, (1 if tag == "l" else -1, 0, 0))
pts = [(GC - HW, SILL), (GC + HW, SILL), (GC + HW, SPRING), (GC, TIP), (GC - HW, SPRING)]; p = g.panel("gab.glass", GC - HW, GC + HW, SILL, TIP, "curtainWall", 0.12, 2, kind="window", out=-0.3, outline=[round(v, 4) for q in pts for v in (q[0] - GC, q[1] - (SILL + TIP) / 2)], supports="gab.l,gab.r"); m = g.mesh(p)  # no painted pane: from the court one sees the lit lobby and the whale
for q0, q1 in zip(pts, pts[1:] + pts[:1]): m.beam((q0[0], -0.34, q0[1]), (q1[0], -0.34, q1[1]), 0.1, 0.12, NAVY, up=(0, 1, 0), caps=False)
for i in range(1, 6): x = GC - HW + 2 * HW * i / 6; m.box((x - 0.03, -0.38, SILL), (x + 0.03, -0.29, head(x)), NAVY, "z- z+")
for i in range(1, 8): z = SILL + 0.75 * i; r = HW if z < SPRING else HW * (TIP - z) / (TIP - SPRING); m.box((GC - r, -0.375, z - 0.03), (GC + r, -0.295, z + 0.03), NAVY, "x- x+")
m = g.mesh(next(q for q in kit.panels if q.name == "gab.beam1")); m.text("SUPPLE SCIENCE BUILDING", (GC, 0.0, NAMEZ + 0.62), 0.34, "paint#2a2624@0.1", 0.03, right=(-1, 0, 0), fit=7.4)
# Glass doors at the back of the porch. The middle pair stands open.
g = Facade(kit, "porch", (-6.4, -10.2), (-6.4, -1.86)); marks = [0, 0.62, 2.62, 3.17, 5.17, 5.72, 7.72, g.length]; ZD = L[1] + 2.6
for i, (u0, u1) in enumerate(zip(marks, marks[1:])):
    dr = i in (1, 3, 5); c = (u0 + u1) / 2
    if dr and i != 3: p = g.panel(f"porch.d{i}", u0, u1, L[1], ZD, "metalDoor", 0.12, 1, kind="door", supports=f"porch.p{i - 1}"); lab.glaze(g.mesh(p), Arch(c, (u1 - u0) / 2, ZD, "flat"), L[1], 0, 2, 1, NAVY, "clear", True)
    if not dr: p = g.panel(f"porch.p{i}", u0, u1, L[1], 8.2, "concrete", 0.4, 1, out=0.15); m = g.mesh(p); m.box((u0, -0.25, L[1]), (u1, 0.15, 8.2), CONC, "z- z+")
    else:
        p = g.panel(f"porch.t{i}", u0, u1, ZD, 8.2, "curtainWall", 0.12, 1, kind="window", supports=f"porch.p{i - 1},porch.p{i + 1}"); _kitglaze(g.mesh(p), Arch(c, (u1 - u0) / 2, 8.2, "flat"), ZD, 0, 2, 2, NAVY, "clear")
        if i == 3: m = g.mesh(p); [m.box((e_ - 0.03, 0.0, L[1]), (e_ + 0.03, 0.98, ZD - 0.05), NAVY, "z-") for e_ in (u0 + 0.04, u1 - 0.04)]
for name, a, z in (("porch.s0", (-9.2, -10.2), (-6.4, -10.2)), ("porch.s1", (-6.4, -1.94), (-9.2, -1.94))):
    f_ = Facade(kit, name, a, z); p = f_.panel(name, 0, f_.length, L[1], 8.2, "studBrick", 0.34, 1, out=0.0 if name == "porch.s0" else 0.34); [f_.mesh(p).upright([(0, L[1]), (f_.length, L[1]), (f_.length, 8.2), (0, 8.2)], y, m_, o) for y, m_, o in (((0.0, BUFF, 1), (-0.34, WALLS[1], -1)) if name == "porch.s0" else ((0.34, BUFF, 1), (0, WALLS[1], -1)))]
for p in [q for q in kit.panels if q.name.startswith("f2.")]:  # the dark ceiling of the porch
    x0, x1, y0, y1 = p.center[0] - p.props["size"][0] / 2, p.center[0] + p.props["size"][0] / 2, p.center[1] - p.props["size"][1] / 2, p.center[1] + p.props["size"][1] / 2; a, c, u, v = max(x0, -9.2), min(x1, -6.4), max(y0, -10.2), min(y1, -1.9)
    if c - a > 0.05 and v - u > 0.05: p.mesh((0, 0, 0)).face([(a, u, 8.17), (c, u, 8.17), (c, v, 8.17), (a, v, 8.17)], SOFFIT, (0, 0, -1))
# The gable's roof runs back over the lobby, open to its rafters.
RW, RD = "lumber#c9b48e@0.15", "planks#7d5f42@0.2"
for tag, y0 in (("w", A4[1]), ("e", G1[1])):
    ym = (A4[1] + G1[1]) / 2; kit.slope(f"prism.{tag}", [(-9.632, y0, SHOULDER), (-1.4, y0, SHOULDER), (-1.4, ym, APEX), (-9.632, ym, APEX)], "trussMetal", 4, REDMETAL, step=(4.2, 3.4), thickness=0.2, back=RW)
f_ = Facade(kit, "prism.b", (-1.4, G1[1]), (-1.4, A4[1]))
for i, pts in enumerate(([(0, SHOULDER), (GC, SHOULDER), (GC, APEX)], [(GC, SHOULDER), (GW, SHOULDER), (GC, APEX)])):
    x0 = pts[0][0]; o = (GC - 1.5, SHOULDER + 1.1, GC - 0.4, SHOULDER + 2.2) if i == 0 else None; p = f_.panel(f"prism.b{i}", x0, x0 + GC, SHOULDER, APEX, "studSiding", 0.2, 3, outline=[round(v, 4) for q in pts for v in (q[0] - x0 - GC / 2, q[1] - (SHOULDER + APEX) / 2)], opening=o)
    for y, mat, sd in ((0, "seamMetal#8f8a80@0.4", 1), (-0.2, RW, -1)):
        m = f_.mesh(p, sd < 0); top = lambda x: SHOULDER + (APEX - SHOULDER) * (1 - abs(x - GC) / GC)
        if not o: m.upright(pts, y, mat, sd); continue
        for q in ([(0, SHOULDER), (o[0], SHOULDER), (o[0], top(o[0]))], [(o[0], SHOULDER), (o[2], SHOULDER), (o[2], o[1]), (o[0], o[1])], [(o[0], o[3]), (o[2], o[3]), (o[2], top(o[2])), (o[0], top(o[0]))], [(o[2], SHOULDER), (GC, SHOULDER), (GC, APEX), (o[2], top(o[2]))]): m.upright(q, y, mat, sd)
    if o: f_.mesh(p).reveal(Arch((o[0] + o[2]) / 2, 0.55, o[3], "flat"), o[1], -0.2, 0, BRONZE)
# North wall of the upper lobby over the small red roof, with a window onto it.
sh.run("n5", G1, G2, (2,), lambda k, n: [(0, n, dict(w=1.3, h=2.0, sill=0.7, at=2.3, cols=1, rows=1, frame=NAVY, pane=DARKGLASS, deep=0.28))], (1, 0))
sh.run("n5f", G1, B0, (0,), blank, foot=-0.3, rooms=False)
LEAN0, LEAN1 = 6.95, 8.42
f_ = Facade(kit, "lean", G1, B0); n = f_.length
for i, (u0, u1) in enumerate(((0, n / 2), (n / 2, n))):
    c, w_ = (u0 + u1) / 2, 0.85; ar = Arch(c, w_, L[1] + 2.05, "flat"); p = f_.panel(f"lean.{i}", u0, u1, L[1], LEAN0, "studBrick", 0.4, 1, opening=(c - w_, L[1] + 0.5, c + w_, L[1] + 2.05)); m = f_.mesh(p); m.pierced(u0, u1, L[1], LEAN0, 0, BUFF, ar, L[1] + 0.5); f_.mesh(p, True).pierced(u0, u1, L[1], LEAN0, -0.4, WALLS[1], ar, L[1] + 0.5, -1); m.reveal(ar, L[1] + 0.5, -0.4, 0, BUFF, bottom=PALE); m.band(Arch(c, w_ + 0.2, L[1] + 2.25, "flat").outline(L[1] + 0.5), ar.outline(L[1] + 0.5), 0, 0.014, SOLDIER)
    q = f_.panel(f"lean.{i}w", c - w_, c + w_, L[1] + 0.5, L[1] + 2.05, "glass", 0.08, 1, kind="window", out=-0.26); _kitglaze(f_.mesh(q), ar, L[1] + 0.5, -0.26, 1, 1, NAVY, DARKGLASS)
hang = Facade(kit, "lean.h", G2, B0); x, y, _ = hang.point(hang.length / 2, -0.15); p = kit.panel("lcol0", "column", "concrete", (x, y, (L[1] + LEAN0 - 0.1) / 2), hang.angle if hasattr(hang, "angle") else 0, 0, (0.36, LEAN0 - 0.1 - L[1], 0.36), 1); p.mesh((x, y, L[1]), True).tube((0, 0, 0), (0, 0, LEAN0 - 0.1 - L[1]), 0.18, CONC, 12, caps=False)
p = hang.panel("lean.h", 0, hang.length, LEAN0 - 0.1, L[2], "studBrick", 0.3, 1, out=0.0, supports="lean.0,lean.1,lcol0"); hang.mesh(p, True).upright([(0, LEAN0 - 0.1), (hang.length, LEAN0 - 0.1), (hang.length, L[2]), (0, L[2])], -0.3, WALLS[1], -1); hang.mesh(p, True).box((0, -0.3, LEAN0 - 0.1), (hang.length, 0, LEAN0 - 0.09), WALLS[1], "z+ x- x+ y- y+"); hang.mesh(p).upright([(0, LEAN0 - 0.1), (hang.length, LEAN0 - 0.1), (hang.length, L[2]), (0, L[2])], 0, BUFF)
kit.slope("lean.roof", [(-9.95, G1[1], LEAN0 - 0.06), (-9.95, B0[1] + 0.3, LEAN0 - 0.06), (B0[0], B0[1] + 0.02, LEAN0 + 0.03), (*G2, LEAN1)], "trussMetal", 2, REDMETAL, step=(6, 6), thickness=0.16, back=WALLS[1])

# ---- The car park entrance: a small gable with a triangular hole over a recess.
PT = 3.35; PX = 5.6; py = (C1[1] + C2[1]) / 2
def slabwall(name, a, z, z0, z1, st, mat, inner, thick=0.35, build="studBrick", opening=None, mitre=(0, 0), **more):
    g_ = Facade(kit, name, a, z, *mitre); n_ = g_.length; ar = Arch((opening[0] + opening[2]) / 2, (opening[2] - opening[0]) / 2, opening[3], "flat") if opening else None
    p_ = g_.panel(name, 0, n_, z0, z1, build, thick, st, opening=opening, **more); m_ = g_.mesh(p_); m_.pierced(0, n_, z0, z1, 0, mat, ar, opening and opening[1]); g_.mesh(p_, True).pierced(0, n_, max(z0, L[0]) if st == 0 else z0, z1, -thick, inner, ar, opening and opening[1], -1)
    if ar: m_.reveal(ar, opening[1] - (0.006 if opening[1] in L else 0), -thick, 0, mat)  # its sole lies under the floor, not level with it
    return g_, p_, m_
g, p, m = slabwall("cp.front", C1, C2, low, PT, 0, BUFF, SOFFIT, 0.4, opening=(0.4, L[0], 2.63, L[0] + 2.65), mitre=(1, 1)); n = g.length
pts = [(0, PT), (n, PT), (n / 2, PX)]; tri = [(0.62, PT + 0.42), (n - 0.62, PT + 0.42), (n / 2, PX - 0.62)]
for i, q in enumerate(([(0, PT), (n, PT), (n - 0.62, PT + 0.42), (0.62, PT + 0.42)], [(0, PT), (0.62, PT + 0.42), (n / 2, PX - 0.62), (n / 2, PX)], [(n, PT), (n / 2, PX), (n / 2, PX - 0.62), (n - 0.62, PT + 0.42)])):
    q = q if area2(q) > 0 else q[::-1]; xs, zs = [v[0] for v in q], [v[1] for v in q]; c = ((min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2); p = g.panel(f"cp.g{i}", min(xs), max(xs), min(zs), max(zs), "studBrick", 0.4, 1, outline=[round(v, 4) for w_ in q for v in (w_[0] - c[0], w_[1] - c[1])], supports="cp.front"); m = g.mesh(p); m.upright(q, 0, BUFF); m.upright(q, -0.4, BUFF, -1)
    if i: a_, z_ = (pts[0], pts[2]) if i == 1 else (pts[1], pts[2]); m.beam((a_[0], -0.2, a_[1] + 0.05), (z_[0], -0.2, z_[1] + 0.05), 0.56, 0.14, COPE)
for a_, z_ in zip(tri, tri[1:] + tri[:1]): m.quad((a_[0], 0, a_[1]), (z_[0], 0, z_[1]), (z_[0], -0.4, z_[1]), (a_[0], -0.4, a_[1]), BUFF, (n / 2 - (a_[0] + z_[0]) / 2, 0, PT + 0.9 - (a_[1] + z_[1]) / 2))
slabwall("cp.n", C0, C1, low, PT, 0, BUFF, SOFFIT); slabwall("cp.s", C2, C3, low, PT, 0, BUFF, WALLS[0], opening=(4.1, L[0] + 1.0, 5.3, L[0] + 2.4), mitre=(1, 1)); slabwall("cp.w", C3, C4, low, PT, 0, BUFF, WALLS[0])
f_ = Facade(kit, "cp.sw", C2, C3); q = f_.panel("cp.sw", 4.1, 5.3, L[0] + 1.0, L[0] + 2.4, "glass", 0.08, 0, kind="window", out=-0.2, supports="cp.s"); _kitglaze(f_.mesh(q), Arch(4.7, 0.6, L[0] + 2.4, "flat"), L[0] + 1.0, -0.2, 1, 1, BRONZE, DARKGLASS)
g = Facade(kit, "cp.door", (22.3, -33.9), (22.3, -36.2)); n = g.length  # the doors at the back of the recess, one leaf open
p = g.panel("cp.head", 0, n, L[0] + 2.45, PT, "concrete", 0.2, 0, supports="cp.n,cp.s", out=0.1); g.mesh(p).box((0, -0.1, L[0] + 2.45), (n, 0.1, PT), CONC, "x- x+ z+")
p = g.panel("cp.leaf", 1.2, n, L[0], L[0] + 2.45, "metalDoor", 0.1, 0, kind="door", supports="cp.head"); lab.glaze(g.mesh(p), Arch((1.2 + n) / 2, (n - 1.2) / 2, L[0] + 2.45, "flat"), L[0], 0, 1, 1, BRONZE, "clear", True); g.mesh(p).box((0.02, 0.0, L[0]), (0.07, 1.05, L[0] + 2.4), BRONZE, "z-")
for tag, y0 in (("a", C1[1] + 0.12), ("b", C2[1] - 0.12)): kit.slope(f"cp.roof{tag}", [(22.0, y0, PT - 0.08), (24.0, y0, PT - 0.08), (24.0, py, PX - 0.02), (22.0, py, PX - 0.02)], "trussMetal", 1, REDMETAL, step=(4, 4), thickness=0.14, back=SOFFIT, )
for q in kit.panels:
    if q.name.startswith("cp.roof"): q.props["supports"] = "cp.n,cp.s"
kit.slab("cp.flat", 17.593, C3[1], 22.0, -35.345, PT + 0.02, 0.2, "steelDeck", 1, RED, WALLS[0], kind="roof", inside=False, edge=COPE, supports="cp.s,cp.w")

# ---- Stairs.
for k in range(3): switchback(h, f"main.{k}", S, S1U, S1V, L[k], L[k + 1], k, wide=S1W); switchback(h, f"east.{k}", W, S2U, S2V, L[k], L[k + 1], k); switchback(h, f"west.{k}", S, S3U, S3V, L[k], L[k + 1], k)
switchback(h, "main.3", S, S1U, S1V, L[3], ROOF4, 3, wide=S1W)

# ---- Level 4: stair head, insect room and laboratory beside the open plant court; everything else up here is red roof.
Q = [(-9.89, -22.4), A1, A2, A3, (8.3, -10.54), (8.3, -22.4)]
sh4 = Shell(h, [L[3]], ROOF4, BUFF, 0.35, first=3); dressed(sh4)
sh4.run("p1", Q[0], Q[1], (0,), lambda k, n: even(n, 4.4, win())); sh4.run("p2", Q[1], Q[2], (0,), blank, (0, 1)); sh4.run("p3", Q[2], Q[3], (0,), lambda k, n: [(0, n, win(1.1))], (1, 1))
sh4.run("p4", Q[3], Q[4], (0,), lambda k, n: [(0, 2.5, None), (2.5, 6.6, None), (6.6, 10.8, None), (10.8, 14.6, door(1.8, 2.4, at=13.4, open="leaf")), (14.6, 17.6, None), (17.6, n, win())], (1, 1)); sh4.run("p5", Q[4], Q[5], (0,), lambda k, n: [(0, 4.2, None), (4.2, 7.4, door(1.6, 2.4, at=5.9, open="leaf")), (7.4, n, win())], (1, 1)); sh4.run("p6", Q[5], Q[0], (0,), lambda k, n: [(0, 4.5, win()), (4.5, 7.6, door(1.2, 2.3)), (7.6, 11.6, win()), (11.6, 14.8, None), (14.8, n, win())], (1, 1))
P_("f4", Q, ROOF4, 0.3, "steelDeck", 4, RED, CEILS[3], holes=[H1], shown=True)


def boxhead(name, ring, z0, z1, st, doors, F=E):
    """A stair head on a roof: brick walls with a door, and its own lid. `doors` maps an edge to where its door stands."""
    sx = Shell(h, [z0], z1, BUFF, 0.3, first=st); dressed(sx)
    for i, (a, z) in enumerate(zip(ring, ring[1:] + ring[:1])):
        def row(k, n, i=i):
            c = doors.get(i)
            if c is None: return even(n, 4.2)
            return [(p_, q_, o_) for p_, q_, o_ in ((0, c - 0.9, None), (c - 0.9, c + 0.9, door(1.2, 2.2, at=c, open="leaf", solid="paint#54585a@0.3")), (c + 0.9, n, None)) if q_ - p_ > 0.05]
        sx.run(f"{name}{i}", F(*a), F(*z), (0,), row, (1, 1))
    pieces(kit, b, f"{name}.lid", [F(*q) for q in ring], z1, 0.25, "steelDeck", st + 1, RED, "paint#c9c9c2@0.2", kind="roof", edge=COPE, shown=True)
HEAD = 19.35
boxhead("h1", [(1.2, -15.6), (1.2, -10.7), (8.2, -10.7), (8.2, -15.6)], ROOF4, HEAD, 4, {0: 2.4})
boxhead("h2", [(31.6, -15.4), (36.2, -15.4), (36.2, -7.4), (31.6, -7.4)][::-1], L[3], 15.5, 3, {3: 1.4} if False else {2: 1.6}, W)
boxhead("h3", [(13.6, -33.5), (13.6, -29.7), (21.3, -29.7), (21.3, -33.5)], L[3], 15.5, 3, {0: 1.9})

# ---- Parapets with raised corners and thin dark copings.
def parapet(name, a, z, z0, high=0.85, step_=0.45, ends=(1, 1), st=3, skip=(), thick=0.3):
    f_ = Facade(kit, name, a, z); n = f_.length; corner = min(1.9, n / 3); marks = [(0, corner, high + step_ * ends[0])] if n > 3 else []
    m0, m1 = (corner, n - corner) if n > 3 else (0, n); c_ = max(1, round((m1 - m0) / 4.2)); marks += [(m0 + (m1 - m0) * i / c_, m0 + (m1 - m0) * (i + 1) / c_, high) for i in range(c_)]
    if n > 3: marks.append((n - corner, n, high + step_ * ends[1]))
    for i, (u0, u1, t_) in enumerate(marks):
        if any(u0 < q[1] and u1 > q[0] for q in skip): continue
        p = f_.panel(f"{name}.{i}", u0, u1, z0, z0 + t_, "brick", thick, st, kind="parapet"); m = f_.mesh(p); [m.upright([(u0, z0 - 0.02), (u1, z0 - 0.02), (u1, z0 + t_), (u0, z0 + t_)], y, BUFF, o) for y, o in ((0, 1), (-thick, -1))]
        m.box((u0 - 0.02, -thick - 0.04, z0 + t_), (u1 + 0.02, 0.06, z0 + t_ + 0.06), COPE)
        for u, t2, o in ((u0, marks[i - 1][2] if i else 0, -1), (u1, marks[i + 1][2] if i < len(marks) - 1 else 0, 1)):
            if t_ > t2 + 0.01: m.quad((u, 0, z0 + t2), (u, -thick, z0 + t2), (u, -thick, z0 + t_), (u, 0, z0 + t_), BUFF, (o, 0, 0))
for name, a, z, ends in (("pa1", A0, (-9.89, -22.4), (1, 0)), ("pa2", G2, B1, (0, 1)), ("pa3", B1, B2, (1, 0)), ("pa4", B2, B3, (0, 1)), ("pa5", B3, B4, (1, 1)), ("pa6", B4, B5, (1, 0)), ("pa7", B5, B6, (0, 0)), ("pa8", B6, B7, (0, 1)), ("pa9", B7, B8, (1, 1)), ("pa10", B8, B9, (1, 1)), ("pa11", B9, B10, (1, 0)), ("pa12", B10, B15, (0, 1)), ("pa13", B15, CX, (1, 1)), ("pa14", CX, C5, (1, 0)), ("pa15", C5, C6, (0, 1)), ("pa16", C6, C7, (1, 1)), ("pa17", C7, C8, (1, 0)), ("pa18", C8, A0, (0, 1))): parapet(name, a, z, L[3], ends=ends)
for i, (a, z) in enumerate(zip(Q, Q[1:] + Q[:1])): parapet(f"pb{i}", a, z, ROOF4, 0.4, 0.2, st=4, skip=((14.6, 19.0),) if i == 3 else ())
# The plant court: a screen wall round the machines, open at two corners.
COURT4 = (9.0, -10.4, 18.0, 0.8) if False else (1.9, -7.6, 18.0, 1.2)
x0, y0, x1, y1 = COURT4
for name, a, z, skip in (("sc1", (x0, y0), (x0, y1), ((3.0, 4.6),)), ("sc2", (x0, y1), (x1, y1), ()), ("sc3", (x1, y1), (x1, y0), ((3.6, 5.2),)), ("sc4", (x1, y0), (x0, y0), ())):
    f_ = Facade(kit, name, a, z); n = f_.length; cut = sorted({0, n} | {v for q in skip for v in q}); spans = [(p_ + (q_ - p_) * i / max(1, round((q_ - p_) / 4)), p_ + (q_ - p_) * (i + 1) / max(1, round((q_ - p_) / 4))) for p_, q_ in zip(cut, cut[1:]) if (p_, q_) not in skip for i in range(max(1, round((q_ - p_) / 4)))]
    for i, (u0, u1) in enumerate(spans): p = f_.panel(f"{name}.{i}", u0, u1, L[3], L[3] + 2.3, "brick", 0.25, 3, kind="parapet"); m = f_.mesh(p); m.box((u0, -0.25, L[3]), (u1, 0, L[3] + 2.3), BUFF, "z- z+"); m.box((u0 - 0.02, -0.3, L[3] + 2.3), (u1 + 0.02, 0.05, L[3] + 2.36), COPE)

# ---- Walls between rooms. The two corridors are the same on every floor; what lies along them is not.
CN, CNS, CSN, CSS = -1.3, 1.5, 10.7, 13.5  # corridor walls in the bar, by x
VN, VNS, VSN, VSS = -4.0, -6.6, -14.2, -17.0  # and in the wing, by v
D_ = lambda at, leaf="open", **k: {"at": at, "wide": 1.2, "high": 2.25, "leaf": leaf, "panels": "half", "casing": 0.07, "knob": False, **k}
O = lambda at, w=2.4, high=2.7: {"at": at, "wide": w, "high": high, "leaf": None, "casing": 0.07}
def lean(old):
    """Rails, skirtings and door frames sit against their wall: leave out the sides nobody can see."""
    def box(m, low, high, material, skip=""):
        back, front = sorted((low[1], high[1]), key=abs)
        if 0.05 < abs(back) and abs(front) - abs(back) < 0.06:
            thin = abs(front) - abs(back)
            if abs(thin - 0.035) < 1e-6: m.upright([(low[0], low[2]), (high[0], low[2]), (high[0], high[2]), (low[0], high[2])], front, material, 1 if front > back else -1); return  # a door frame: its face alone
            if abs(thin - 0.03) < 1e-6: skip += " z+"
            skip += " y-" if back < front else " y+"
            if high[0] - low[0] > high[2] - low[2]: skip += " z-"
            else: skip += " z- z+"
        old(m, low, high, material, skip)
    return box
def vision(m, q, at_, w, high, n, looks):
    """A door of a laboratory: a tall pane beside the handle, a kick plate."""
    for o in (1, -1):
        for u0, u1, v0, v1, mat, d in ((w - 0.42, w - 0.2, 1.05, 1.9, "paint#9fb3b4@0.05", 0.0), (0.08, w - 0.08, 0.06, 0.28, "steel#8f9496@0.2", 0.0), (w - 0.13, w - 0.05, 0.95, 1.15, "steel#a9adaf@0.1", 0.012)): c_ = [at_(u, v, o) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]; m.face([tuple(p_[i] + n[i] * o * d for i in range(3)) for p_ in c_], mat, tuple(v * o for v in n))
b._panels = vision
def P(name, a, z, k, doors=(), F=E, top=None, **more):
    if name in ("cn", "ss", "wn", "wo", "lf"): doors = [{"swing": -1, **q} if q.get("leaf") == "open" else q for q in doors]  # into the room, not across the corridor
    keep = Mesh.box; Mesh.box = lean(keep)
    try: return b.partition(f"i.{name}.{k}", F(*a), F(*z), L[k], top or LV[k + 1] - 0.3, k, doors, step=4.4, thick=0.18, looks=LOOKS[k], **more)
    finally: Mesh.box = keep
def core(x, y, k, size=0.42, F=E): z0, z1 = L[k], LV[k + 1] - 0.3; c = F(x, y); p = kit.panel(f"col{k}.{'w' if F is W else 'b'}{x:.0f}.{y:.0f}", "column", "concrete", (*c, (z0 + z1) / 2), F.angle, 0, (size, z1 - z0, size), k); p.mesh(None, True).box((-size / 2, -size / 2, -(z1 - z0) / 2), (size / 2, size / 2, (z1 - z0) / 2), "concrete#a9a498@0.25", "z- z+")
exec(compile((HERE / "rooms.py").read_text(), "rooms.py", "exec"))
def corners_of(p):
    w, d = p.props["size"][0] / 2, p.props["size"][1] / 2; o = p.props.get("outline"); return [(p.center[0] + o[i], p.center[1] + o[i + 1]) for i in range(0, len(o), 2)] if o else [(p.center[0] + a * w, p.center[1] + e_ * d) for a, e_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
def within(ring, x, y): ring = ring if area2(ring) > 0 else ring[::-1]; return all((c[0] - a[0]) * (y - a[1]) - (c[1] - a[1]) * (x - a[0]) > -0.05 for a, c in zip(ring, ring[1:] + ring[:1]))
# Where the outline turns inward the rooms see a corner of the wall from outside it: carry both inner faces on until they meet.
for ends in (sh.facades + sh4.facades + slow.facades,):
    for f_ in ends:
        for g_ in ends:
            if f_ is g_ or math.dist(f_.b, g_.a) > 0.06: continue
            turn = math.atan2(f_.dir[0] * g_.dir[1] - f_.dir[1] * g_.dir[0], f_.dir[0] * g_.dir[0] + f_.dir[1] * g_.dir[1])
            if turn < 0.05: continue
            for q, at_ in ((f_, f_.length), (g_, 0.0)):
                for p in [p for p in kit.panels if p.name.startswith(q.name + ".") and p.kind == "wall" and p.props["size"][2] > 0.3]:
                    u = (p.center[0] - q.a[0]) * q.dir[0] + (p.center[1] - q.a[1]) * q.dir[1]; w = p.props["size"][0] / 2
                    if abs(abs(u - at_) - w) > 0.05: continue
                    t_ = p.props["size"][2]; ext = t_ * math.tan(turn / 2); z0, z1 = p.center[2] - p.props["size"][1] / 2, p.center[2] + p.props["size"][1] / 2; s0, s1 = (at_, at_ + ext) if at_ else (-ext, 0.0)
                    q.mesh(p, True).upright([(s0, z0), (s1, z0), (s1, z1), (s0, z1)], -t_, WALLS[min(p.props["storey"], 3)], -1)
for p in kit.panels:  # the end of the short wall beside the gable
    if re.match(r"n4\.[12]\.0$", p.name): f_ = next(q for q in sh.facades if q.name == "n4"); n = f_.length; z0, z1 = p.center[2] - 2.1, p.center[2] + 2.1; f_.mesh(p, True).quad((n, -T, z0), (n, 0.1, z0), (n, 0.1, z1), (n, -T, z1), WALLS[p.props["storey"]], (1, 0, 0))
for part in ("fit.py", "dress.py", "outside.py", "roof.py", "occupied.py"):
    if (HERE / part).exists(): exec(compile((HERE / part).read_text(), part, "exec"))
exec(compile((HERE / "places.py").read_text(), "places.py", "exec"))
for p in kit.panels:  # walls round the court stand on their own foundations, not on the paving beside them
    m_ = re.match(r"(n[1-9]|w4)\.1\.\d+$", p.name)
    if m_ and not p.props.get("supports"):
        under = [q for q in kit.panels if q.name.startswith(m_[1] + "f.0.") and math.dist(q.center[:2], p.center[:2]) < (q.props["size"][0] + p.props["size"][0]) / 2 - 0.1]
        if under: p.props["supports"] = ",".join(q.name for q in under)
    if p.name in ("lean.0", "lean.1"): p.props["supports"] = ",".join(q.name for q in kit.panels if q.name.startswith("n5f."))
posts_ = [q for q in kit.panels if q.kind in ("column", "wall") and q.props["size"][1] > 3.4 and not q.name.startswith(("lcol", "main", "east", "west"))]
for p in kit.panels:  # a floor that a column holds up rests on columns and outer walls; the walls between rooms are too light to save it
    if p.kind != "floor" or not p.name.startswith(("f1.", "f2.", "f3.", "end")) or p.props.get("supports"): continue
    ring_, under = corners_of(p), p.center[2] - p.props["size"][2] / 2; ring_ = ring_ if area2(ring_) > 0 else ring_[::-1]; x0, x1, y0, y1 = min(q[0] for q in ring_), max(q[0] for q in ring_), min(q[1] for q in ring_), max(q[1] for q in ring_); held_ = []
    pts = [q for i in range(int((x1 - x0) / 0.4) + 1) for j in range(int((y1 - y0) / 0.4) + 1) for q in [(x0 + 0.4 * i, y0 + 0.4 * j)] if all((c_[0] - a_[0]) * (q[1] - a_[1]) - (c_[1] - a_[1]) * (q[0] - a_[0]) > -1e-6 for a_, c_ in zip(ring_, ring_[1:] + ring_[:1]))] + ring_
    for q in posts_:
        if abs(q.center[2] + q.props["size"][1] / 2 - under) > 0.45 or q.props["storey"] > p.props["storey"] or q.name == "gab.l": continue
        c_, s_ = math.cos(q.yaw), math.sin(q.yaw); hw, hd = q.props["size"][0] / 2 + 0.25, q.props["size"][2] / 2 + 0.25
        if any(abs((x - q.center[0]) * c_ + (y - q.center[1]) * s_) < hw and abs(-(x - q.center[0]) * s_ + (y - q.center[1]) * c_) < hd for x, y in pts): held_.append(q)
    hill = p.name.startswith("f1.") and (p.center[0] < -2.5 or (p.center[0] + p.center[1]) * -lab.R_ > -3.0 and p.center[1] > 3)
    if held_ and (hill or any(q.kind == "column" for q in held_)): p.props["supports"] = ",".join(q.name for q in held_); p.props["need"] = 0.45
low_floor = [(p.name, corners_of(p)) for p in kit.panels if p.name.startswith("f1.")]
for p in kit.panels:  # and the walls that end near the beds stand on the floor, not on the soil outside
    if p.name.startswith("porch.col"): p.props["supports"] = ",".join(n for n, r_ in low_floor if any(within(r_, p.center[0] + a, p.center[1] + e_) for a in (-0.3, 0.3) for e_ in (-0.3, 0.3)))
    if re.match(r"i\.b[12]\.1\.", p.name): w_ = p.props["size"][0] / 2; p.props["supports"] = ",".join(n for n, r_ in low_floor if any(within(r_, p.center[0] + math.cos(p.yaw) * w_ * i / 6, p.center[1] + math.sin(p.yaw) * w_ * i / 6) for i in range(-6, 7)))
Path("/tmp/landmark-supple-panels.json").write_text(json.dumps([p.name for p in kit.panels]))
h.finish()
from panes import state_panes  # noqa: E402
print("  windows with blinds by chance, windows without: %d, %d" % tuple(state_panes(HERE / "model.glb", BLINDGLASS)))
if "--count" in sys.argv:
    from collections import Counter
    n, mats_ = Counter(), Counter()
    for p in kit.panels:
        for (_, i, tag), m in p.meshes.items(): n[("in " if i else "out ") + re.sub(r"[\d.\-]+.*", "", p.name) + ("/" + tag if tag else "")] += m.triangles; [mats_.update({("in " if i else "out ") + s_: len(q[2]) // 3}) for s_, q in m.parts.items()]
    print(n.most_common(90)); print(mats_.most_common(30)); print(Counter(p.kind for p in kit.panels))
