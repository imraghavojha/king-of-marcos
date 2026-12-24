"""Academic Services, North and South, with the glass-roofed plaza between them. python3 tools/city/heroes/quad-academic/model.py

x points west, y south; Bobcat Trail is at +x. Outline and every roof level come from the 2017 laser survey, the plaza, its bridges,
the glass grid and the concrete tower from photos of 2020 and 2024. South and north fronts and the rooms are guessed.
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
[sys.path.insert(0, str(HERE.parent / d)) for d in ("landmark-commons", "quad-kit")]; sys.path.append(str(HERE))
from halls import Hall, switchback, well  # noqa: E402
from street import BLACK, CREAMY, MAROON  # noqa: E402

BRICK, AGG, GREY, DARK, FLOOR = "brickTan#bca183@0.32", "stucco#b5a084@0.38", "concrete#a8a196@0.45", "paint#2c2b2a@0.15", "brickRed#987564@0.4"
P, B = 0.85, 5.10; S_ROOF, N_ROOF = 14.5, 17.7
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
ribbon = dict(w=3.5, h=1.35, sill=1.75, cols=3, rows=1, frame=DARK, deep=0.36, reveal=AGG)
wide = dict(frame=DARK, deep=0.40, reveal=AGG, build="curtainWall")
WALKS = (-14.6, 3.9)  # the two bridges under the glass; the doors sit below them

# ---- The two halves, the wing toward the Quad with its lift tower, and the link between.
wells = [well(-28.0, 0.7, P, B, (-1, 0))]; nwells = [well(-21.0, -24.0, P, B, (-1, 0))]
def south(e, k, i, n, s0, s1):
    if e == 3:  # onto the plaza
        if s1 <= 23.6: return dict(at=7.0, w=2.0, h=2.4, door=True, cols=2, rows=1, deep=0.42) if (k, i) == (1, 1) else dict(at=21.4, w=2.0, h=2.4, door=True, open="leaf", cols=2, rows=1) if (k, i) == (2, 4) else ribbon if k == 3 or k == 2 and i < 4 else None
        door = next((39.9 - u for u in WALKS if s0 <= 39.9 - u < s1), None)
        if k == 0: return None
        if door is not None and k in (1, 2): return dict(at=door, w=2.0, h=2.45, door=True, open="leaf", cols=2, rows=1, frame=DARK, deep=0.2)
        return dict(w=s1 - s0 - 0.95, h=4.0, cols=4, rows=3, **wide) if k == 1 else dict(w=s1 - s0 - 0.95, h=2.5, cols=4, rows=2, **wide) if k == 2 else dict(w=2.6, h=1.5, sill=1.9, cols=3, rows=1, frame=DARK, deep=0.36, reveal=AGG)
    if e == 1: return None if i in (0, n - 1) else {**ribbon, "sill": 2.45, "h": 1.1} if k == 0 and i < 9 else ribbon if k else None
    if e == 2: return ribbon if k == 3 and i in (1, 2) else None
    if e == 0: return dict(at=3.0, w=2.0, h=2.4, door=True, cols=2, rows=1) if k == 1 and s0 <= 3.0 < s1 else ribbon if k > 1 and i == 2 else None
S = h.block("S", [(-38.7, -2.0), (-38.7, 13.6), (39.9, 13.6), (39.9, -5.4), (-35.1, -5.4), (-35.1, -2.0)], [-3.3, P, B, 9.75], S_ROOF, BRICK, -4.2, pitch=4.65, parapet=0.25, wells=[], holes={2: wells}, plinth=AGG, coping=AGG, thick=0.55, style=south, band=(0.02, 0.07, GREY))
def north(e, k, i, n, s0, s1):
    if e == 1:
        door = next((u + 30.8 for u in WALKS if s0 <= u + 30.8 < s1), None)
        if door is not None and k in (0, 1): return dict(at=door, w=2.0, h=2.45, door=True, open="leaf", cols=2, rows=1, frame=DARK, deep=0.2)
        return dict(w=s1 - s0 - 0.95, h=4.0, cols=4, rows=3, **wide) if k == 0 else dict(w=s1 - s0 - 0.95, h=2.5, cols=4, rows=2, **wide) if k == 1 else dict(w=2.6, h=1.5, sill=1.6, cols=3, rows=1, frame=DARK, deep=0.36, reveal=AGG) if k == 2 else None
    if e == 3: return {**ribbon, "sill": 2.6, "h": 1.0} if k == 1 and 0 < i < n - 1 else ribbon if k > 1 and 0 < i < n - 1 else None
    return None
N = h.block("N", [(-30.8, -32.6), (-30.8, -17.6), (15.5, -17.6), (15.5, -32.6)], [P, B, 9.4, 13.6], N_ROOF, BRICK, -0.2, pitch=4.63, parapet=0.4, first=1, holes={1: nwells}, plinth=AGG, coping=AGG, thick=0.55, style=north, band=(0.02, 0.07, GREY))
h.block("E", [(-33.9, -31.0), (-33.9, -22.9), (-30.8, -22.9), (-30.8, -31.0)], [P, B, 9.4, 13.6], N_ROOF, AGG, -0.2, pitch=4.0, parapet=0.4, first=1, skip={2: 99}, coping=AGG, thick=0.55, style=lambda e, k, i, n, s0, s1: dict(w=0.9, h=2.6, sill=0.9, cols=1, rows=3, frame=DARK, deep=0.35) if e == 0 and k else None)
W = h.block("W", [(11.6, -50.4), (11.6, -41.1), (21.4, -41.1), (21.4, -22.6), (31.1, -22.6), (31.1, -47.8), (23.8, -47.8), (23.8, -50.4)], [P, B, 9.4, 13.6], 17.8, BRICK, -0.2, pitch=5.0, parapet=0.35, first=1, plinth=AGG, coping=AGG, thick=0.55, band=(0.02, 0.07, GREY),
            style=lambda e, k, i, n, s0, s1: ribbon if e == 4 and k > 1 and i != 2 or e == 0 and k > 1 else None)
h.block("L", [(15.5, -32.0), (15.5, -25.3), (21.4, -25.3), (21.4, -41.1), (18.6, -41.1), (18.6, -32.0)], [P, B, 9.4], 13.3, AGG, -0.2, pitch=5.9, parapet=0.35, first=1, skip={0: 99, 2: 99, 3: 99}, coping=AGG, thick=0.55,
        style=lambda e, k, i, n, s0, s1: dict(w=2.0, h=2.4, door=True, open="leaf", cols=2, rows=1, frame=DARK) if e == 1 and k == 1 else dict(w=4.6, h=2.4, sill=0.9, cols=4, rows=2, **wide) if e == 1 and k == 2 else None)
h.block("T", [(11.6, -50.4), (11.6, -47.0), (23.8, -47.0), (23.8, -50.4)], [17.8], 24.8, AGG, 17.75, pitch=4.0, parapet=0.3, first=5, coping=AGG)

# ---- The glass grid: steel girders from wall to wall, falling south, with ribs and panes between them.
top, low = (-17.5, 18.05), (-5.5, 14.85); run, fall = low[0] - top[0], top[1] - low[1]; long = math.hypot(run, fall); t = math.atan2(fall, run); beams = []
for i in range(11):
    u = -30.6 + 45.9 * i / 10; rests = [q.name for q in kit.panels if q.kind == "wall" and (q.name.startswith("N.e1.3.") or q.name.startswith("S.e3.3.")) and abs(q.center[0] - u) < 2.7]
    p = kit.panel(f"girder{i}", "roof", "steelDeck", (u, (top[0] + low[0]) / 2, (top[1] + low[1]) / 2 - 0.28), 0.0, t, (0.26, long, 0.46), 6, supports=",".join(rests)); beams.append(p.name)
    p.mesh().box((-0.13, -long / 2, -0.23), (0.13, long / 2, 0.23), "steel#5a4a3e@0.3", "z+")
def ribs(p, cell):
    m = p.mesh(p.frame[0]); a, c = min(q[0] for q in cell), max(q[0] for q in cell); d, e = min(q[1] for q in cell), max(q[1] for q in cell); STEEL = "steel#4a3f37@0.3"
    for i in range(4):  # milky slats that leave a strip of sky in each pane, as the photos show from below
        for j in range(4):
            x0, x1 = a + (c - a) * (i + 0.04) / 4, a + (c - a) * (i + 0.96) / 4; y0, y1 = d + (e - d) * (j + 0.06) / 4, d + (e - d) * (j + 0.62) / 4
            for z, o in ((-0.06, -1), (-0.05, 1)): m.face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], "paint#dbe3e2@0.12!0.18", (0, 0, o))
    for i in range(5): x = a + (c - a) * i / 4; m.box((x - 0.04, d, -0.20), (x + 0.04, e, 0.03), STEEL, "y- y+")
    for i in range(5): y = d + (e - d) * i / 4; m.box((a, y - 0.03, -0.12), (c, y + 0.03, 0.02), STEEL, "x- x+")
made = kit.slope("glassRoof", [(-30.6, *top), (15.3, *top), (15.3, *low), (-30.6, *low)], "curtainWall", 7, "glass#8fa9b4", step=(4.59, 4.1), thickness=0.12, back=None, each=ribs)
for p in made:
    near = sorted(beams, key=lambda n: abs(next(q for q in kit.panels if q.name == n).center[0] - p.center[0]))[:2]; p.props["supports"] = ",".join(near)
kit.sheets[-1] = (kit.sheets[-1][0], "paint#5d7683@0.15", kit.sheets[-1][2])

# ---- Bridges at the second floor. Rough tan fascias, brick deck; the outer one is grey concrete under the open sky.
def bridge(name, x0, x1, y0, y1, face, rail, lights=True):
    n = 3 if y1 - y0 < 14 else 4
    for j in range(n):
        a, c = y0 + (y1 - y0) * j / n, y0 + (y1 - y0) * (j + 1) / n
        p = kit.slab(f"{name}.{j}", x0, a, x1, c, B, 0.75, "concrete", 2, FLOOR, face, inside=False)
        m = p.mesh((0, 0, 0)); b.floors.append((x0, a, x1, c, B, p))
        for x, o in ((x0, -1), (x1, 1)): m.quad((x, a, B - 0.75), (x, c, B - 0.75), (x, c, B), (x, a, B), face, (o, 0, 0))
        if lights:
            for y in ((a * 2 + c) / 3, (a + c * 2) / 3): m.lathe([(0.0, -0.001), (0.09, -0.001)], ((x0 + x1) / 2, y, B - 0.752), "paint#fff0d2@0!0.5", 10); m.face([((x0 + x1) / 2 + 0.09 * math.cos(g * 0.785), y + 0.09 * math.sin(g * 0.785), B - 0.755) for g in range(8)], "paint#fff0d2@0!0.5", (0, 0, -1))
        for x in (x0 + 0.13, x1 - 0.13):
            q = kit.panel(f"{name}.rail{j}{'w' if x > x0 + 1 else 'e'}", "parapet", "concrete", (x, (a + c) / 2, B + 0.55), 0, 0, (0.26, 1.1, c - a), 2, supports=p.name)
            q.mesh((0, 0, 0)).box((x - 0.13, a, B), (x + 0.13, c, B + 1.1), rail, "z- y- y+")
    if lights: kit.light(((x0 + x1) / 2, (y0 + y1) / 2, 3.7), "#ffdfb0", 1500, 11, "walk")
for i, u in enumerate(WALKS): bridge(f"walk{i}", u - 2.2, u + 2.2, -17.6, -5.4, AGG, AGG)
bridge("outer", 15.5, 21.2, -25.3, -5.4, GREY, "stucco#c0aa8b@0.3")
for i, u in enumerate(WALKS):  # piers beside the doors below
    for j, (x, y) in enumerate(((u - 1.75, -17.1), (u + 1.75, -17.1), (u - 1.75, -5.9), (u + 1.75, -5.9))):
        p = kit.panel(f"pier{i}{j}", "column", "concrete", (x, y, (P + 4.35) / 2), 0, 0, (0.9, 4.35 - P, 1.0), 1); p.mesh((x, y, P)).box((-0.45, -0.5, 0), (0.45, 0.5, 3.5), AGG, "z- z+")

# ---- The concrete tower on the west lawn stands alone, turned, with a tall slot through its broad face.
TX, TY, TURN, TB, TT = 40.1, -26.2, math.radians(130.5), -0.6, 19.3
for k in range(5):
    z0, z1 = TB + (TT - TB) * k / 5, TB + (TT - TB) * (k + 1) / 5
    p = kit.panel(f"tower.{k}", "wall", "concrete", (TX, TY, (z0 + z1) / 2), TURN, 0, (5.4, z1 - z0, 1.9), k, opening=[-2.1, -(z1 - z0) / 2 + 0.25, -1.15, (z1 - z0) / 2 - 0.6] if k == 4 else None); m = p.mesh((TX, TY, 0.0)); sides = "z- z+" if k < 4 else "z-"
    if k < 4: m.box((-2.7, -0.95, z0), (2.7, 0.95, z1), GREY, sides)
    else:
        lo, hi = z0 + 0.25, z1 - 0.6; m.box((-2.7, -0.95, z0), (-2.1, 0.95, z1), GREY, "z-"); m.box((-1.15, -0.95, z0), (2.7, 0.95, z1), GREY, "z-"); m.box((-2.1, -0.95, hi), (-1.15, 0.95, z1), GREY, "x- x+"); m.box((-2.1, -0.95, z0), (-1.15, 0.95, lo), GREY, "x- x+ z-")
    if k: 
        for y in (-0.956, 0.956): m.box((-2.7, min(y, y * 0.99), z0 - 0.02), (2.7, max(y, y * 0.99), z0 + 0.02), "concrete#827c72@0.6", "z- z+ x- x+")
arc = [(TX + 6.2 * math.cos(a), TY + 5.6 * math.sin(a)) for a in [math.radians(-60 + 24 * i) for i in range(10)]]
s.wall(arc, -0.6, 1.75, 0.3, GREY, build="concrete", step=2.4)

# ---- The plaza: brick with rough bands, planters, tables, litter bins, banners.
s.pad(-31.4, -17.6, 15.5, -5.4, P, 0.7, FLOOR, AGG, cut=4.7); s.pad(15.5, -25.3, 31.6, -5.4, P, 0.7, FLOOR, AGG, cut=5.0); s.pad(-35.1, -22.9, -31.4, -5.4, P, 0.7, "concrete#b8ab95@0.4", AGG, cut=4.4)
pads = [q for q in kit.panels if q.name.startswith("pad.")]
s.steps((33.2, -11.9, 0.2), (31.6, -11.9, P), 6.4, 4, tread="concrete#b9aa90@0.4", riser=AGG)  # the walk falls away from the deck here
for x in (-28.2, -9.6, 9.2, 23.4):  # rough bands across the brick
    for q in pads:
        w, d = q.props["size"][:2]
        if abs(q.center[0] - x) < w / 2 - 0.36: q.mesh((0, 0, 0)).box((x - 0.35, q.center[1] - d / 2, P), (x + 0.35, q.center[1] + d / 2, P + 0.012), "concrete#b9aa90@0.35", "z-")
for i, (x, y, r, n) in enumerate(((-24.6, -9.0, 0.3, 4), (-20.4, -13.8, 0.8, 4), (-10.2, -8.6, 0.1, 4), (-7.0, -13.9, 0.6, 4), (-2.6, -9.0, 1.0, 3), (9.4, -8.8, 0.4, 4), (11.8, -13.6, 0.9, 4), (24.6, -15.2, 0.2, 4), (27.6, -11.0, 0.7, 4))): s.patio(x, y, P, r, n)
for x, y in ((-27.8, -16.7), (-6.0, -16.7), (-6.2, -6.3), (10.8, -6.3), (22.6, -6.3)): s.bin(x, y, P)
s.planter(22.6, -21.6, 30.4, -18.6, P, 0.75, GREY, seed=2); s.planter(26.0, -9.0, 30.8, -6.6, P, 0.6, "planks#a07a50@0.35", "concrete#b9aa90@0.4", seed=5); s.planter(-34.6, -13.6, -32.4, -9.2, P, 0.9, FLOOR, "concrete#b9aa90@0.4", seed=3)
def rack(x, y, z):
    def draw(m, w, d, hh):
        for i in range(5):
            u = -1.6 + i * 0.8; pts = [(u, 0.32 * math.cos(math.pi * a / 8), -hh / 2 + 0.52 + 0.32 * math.sin(math.pi * a / 8)) for a in range(9)]; pts = [(u, 0.32, -hh / 2)] + pts + [(u, -0.32, -hh / 2)]
            for c, e in zip(pts, pts[1:]): m.tube(c, e, 0.025, BLACK, 6, caps=False)
    s.block(x - 1.7, y - 0.1, x + 1.7, y + 0.1, z, z + 0.85, BLACK, build="railing", draw=draw)
rack(35.0, -6.6, 0.55)
from kit import NAMES  # noqa: E402
for f, u, y in ((N.facades[1], 6.6 + 30.8, 0), (N.facades[1], -7.4 + 30.8, 0), (S.facades[3], 39.9 - 13.9, 0), (S.facades[3], 39.9 + 11.6, 0)):
    c = f.point(u, 0, 0); q = min((p for p in kit.panels if p.name.startswith(f.name + (".0." if f is N.facades[1] else ".1.")) and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], c[:2])); m = f.mesh(q)
    for z in (3.15, 4.15): m.tube((u, 0, z), (u, 0.72, z), 0.014, BLACK, 5)
    for o in (1, -1):
        m.face([(u + 0.006 * o, 0.06, 3.17), (u + 0.006 * o, 0.70, 3.17), (u + 0.006 * o, 0.70, 4.13), (u + 0.006 * o, 0.06, 4.13)], "canvas#501214@0.15", (o, 0, 0)); [m.text(word, (u + 0.007 * o, 0.38, 3.62 - 0.16 * i), 0.12, CREAMY, 0.003, right=(0, o, 0), fit=0.62, font="serif") for i, word in enumerate(NAMES["TEXAS STATE"].split())]
s.totem(34.6, -13.4, 0.72, math.pi / 2, "ACADEMIC SERVICES", ("NORTH AND SOUTH", "WRITING CENTER", "THE DEN")); s.totem(-37.6, -9.0, 0.75, math.pi / 2, "ACADEMIC SERVICES", ("NORTH AND SOUTH", "WRITING CENTER", "THE DEN"))
for x, y, z in ((36.4, -17.2, 0.6), (30.9, -4.6 - 1.4, P)): s.lamp(x, y, z)

# ---- Rooms. Ground floor south: the food hall. North: the writing center. Second floor: a corridor each, joined by the bridges.
D = lambda at, leaf="open", **k: {"at": at, "wide": 1.05, "high": 2.2, "leaf": leaf, "panels": "slim", **k}; gap = lambda at, w=2.4: {"at": at, "wide": w, "high": 2.7, "leaf": None}
Q = b.partition; z, tt = P, B - 0.3
Q("den.s", (-34.6, 7.6), (24.0, 7.6), z, tt, 1, [D(4.0, "shut"), gap(16.0, 3.0), D(28.0, "shut"), D(40.0), D(52.0, "shut")]); Q("den.w", (13.4, 7.6), (13.4, -5.0), z, tt, 1, [gap(6.0, 2.6)]); Q("den.e", (-22.0, 3.0), (-22.0, -5.0), z, tt, 1, [gap(3.5, 2.6)]); Q("den.e2", (-34.6, 3.0), (-22.0, 3.0), z, tt, 1, [D(3.0)])
Q("off.w", (24.0, 7.6), (24.0, -5.0), z, tt, 1, [D(5.0)]); Q("off.a", (24.0, 1.2), (39.5, 1.2), z, tt, 1, [D(3.0)]); Q("off.b", (31.6, 1.2), (31.6, 13.2), z, tt, 1, [D(3.0)])
WOOD, TOP = "planks#6e4a30@0.15", "granite#4a4742@0.1"
b.solid("den.counter", -8.0, 5.0, 8.0, 5.8, z, z + 1.08, 1, "tileFloor#76483f@0.2", top=TOP); b.solid("den.register", 9.4, 2.4, 11.2, 3.1, z, z + 1.05, 1, WOOD, top=TOP)
f = b.on(0, 7.0, z); f.box((-8.2, 7.38, z + 2.3), (8.2, 7.5, z + 3.2), "paint#3a2320@0.1", "y+"); f.text("THE DEN", (0, 7.37, z + 2.5), 0.55, "paint#e2b44a@0.1!0.15", 0.02, right=(1, 0, 0), fit=8.0, font="serif")
for i, x in enumerate((-6.2, -2.1, 2.1, 6.2)): f = b.on(x, 7.0, z); f.box((x - 1.5, 7.38, z + 1.35), (x + 1.5, 7.46, z + 2.15), "paint#1d1d1f@0.1", "y+"); [f.box((x - 1.3, 7.365, z + 1.45 + r * 0.12), (x - 1.3 + 1.5 + (r * 5 + i) % 4 * 0.25, 7.38, z + 1.49 + r * 0.12), "paint#d9cfb8@0.1!0.1", "y+") for r in range(5)]
for i in range(6):
    for j in range(2):
        x, y = -18.6 + i * 5.2 + (1.2 if j else 0), -2.6 + j * 4.2
        if abs(x - 3.9) < 1.6 and j == 0 or abs(x + 14.6) < 1.6 and j == 0: continue
        b.table(x, y, z, 1.2, 0.8, top="planks#b58d5f@0.15"); [b.chair(x + u, y + v, z, turn, seat="paint#5b2230@0.2") for u, v, turn in ((-0.3, 0.75, 0.0), (0.32, 0.72, 0.1), (-0.3, -0.75, math.pi), (0.3, -0.74, math.pi - 0.1))]
b.solid("den.fridge", 11.9, 4.6, 12.9, 6.6, z, z + 2.0, 1, "paint#24262a@0.2"); b.solid("den.booth", -21.6, 3.2, -20.9, 7.2, z, z + 1.1, 1, "canvas#5a2430@0.2")
Q("wr.n", (-30.4, -27.4), (15.1, -27.4), z, tt, 1, [D(12.0, "shut"), D(26.0, "shut"), D(38.0, "shut")]); Q("wr.w", (8.6, -27.4), (8.6, -18.0), z, tt, 1, [D(3.0)]); Q("wr.e", (-18.8, -27.4), (-18.8, -18.0), z, tt, 1, [gap(4.6, 2.2)])
b.solid("wr.desk", -4.4, -26.0, 0.8, -25.2, z, z + 1.05, 1, WOOD, top="planks#a5835c@0.1"); f = b.on(-1.8, -27.0, z); f.text("WRITING CENTER", (-1.8, -27.31, z + 2.5), 0.34, "paint#501214@0.1", 0.012, right=(-1, 0, 0), fit=9.0)
for i in range(6): x = -16.4 + i * 4.3; b.table(x, -21.4, z, 1.6, 0.9); [b.chair(x + u, -21.4 + v, z, turn, seat="paint#39506a@0.2") for u, v, turn in ((-0.4, 0.8, 0.0), (0.4, 0.8, 0.0), (0, -0.8, math.pi))]
for i, x in enumerate((-15.5, -11.0, 3.6, 6.8)): b.shelf(f"wr.shelf{i}", x - 1.0, -27.3, x + 1.0, -26.95, z, 1.9, 1, face=(0, 1), seed=i + 3)
for x in range(-28, 24, 6):
    for y in ((-2.0, 3.2) if x > -22 or x < -24 else (-2.0,)): b.lamp(x, y, tt, 0.6, 1.2, "academic1", 1500, 9)
    if x < 9: b.lamp(x, -22.4, tt, 1.2, 0.6, "academic1", 1500, 9)
for x, words, more in ((-16.9, ("WINTER BREAK",), ("THE DEN IS CLOSED", "UNTIL CLASSES RESUME", "JANUARY 19")), (-11.2, ("MEAL TRADES",), ("USE ONE SWIPE", "FROM 11 TO 2")), (10.4, ("RECYCLE HERE",), ("CANS", "BOTTLES", "CARDBOARD"))): b.poster(x, 7.52, P, (0, -1), words, more)
b.cork(-19.6, 7.52, P, (0, -1), 1.8, 1.1, 3); b.clock(11.9, 7.52, P, (0, -1)); b.waste(12.4, 3.6, P); b.waste(-21.3, 2.2, P)
for x, words, more in ((-13.2, ("BRING YOUR DRAFT",), ("ANY COURSE", "ANY STAGE", "45 MINUTES")), (1.9, ("CITE IT RIGHT",), ("MLA", "APA", "CHICAGO")), (-7.6, ("WINTER BREAK",), ("ONLINE TUTORING ONLY", "BACK ON JANUARY 19"))): b.poster(x, -27.32, P, (0, 1), words, more)
b.clock(-1.8, -27.32, P, (0, 1), 3.35); b.cork(-18.72, -24.8, P, (1, 0), 1.8, 1.1, 8); b.waste(-3.0, -24.6, P); b.waste(7.8, -19.0, P)
switchback(h, "stairS", -28.0, 0.7, P, B, 1, (-1, 0)); switchback(h, "stairN", -21.0, -24.0, P, B, 1, (-1, 0))
IRON = {"top": "steel#4a4c50@0.2", "bars": "steel#4a4c50@0.2", "steel": True}
for i, w in enumerate((wells[0], nwells[0])):
    for j, y in enumerate((w[1] - 0.05, w[3] + 0.05)): b.rail(f"well{i}.{j}", (w[0], y), (w[2], y), B, 2, 1.05, IRON)
for x in range(-30, 36, 7): b.lamp(x, 10.6, tt, 1.2, 0.6, "academic1", 900, 8, light=x % 2 == 0)
# Second floor.
z, tt = B, 9.4 - 0.3
Q("n2.s", (-30.4, -20.8), (15.1, -20.8), z, tt, 2, [gap(10.6, 2.0), gap(17.0, 2.0), D(26.0), gap(34.7, 2.6), D(42.0, "shut")]); Q("n2.w", (8.0, -32.2), (8.0, -20.8), z, tt, 2, [D(5.0)])
tt = 9.75 - 0.3
Q("s2.n", (-34.6, -2.2), (39.5, -2.2), z, tt, 2, [D(5.0, "shut"), gap(20.0, 2.6), D(30.0), gap(38.5, 2.6), D(46.0), gap(53.1, 2.6), D(66.0, "shut")]); Q("s2.s", (-34.6, 2.4), (39.5, 2.4), z, tt, 2, [D(6.0), D(18.0), D(30.0, "shut"), D(42.0), D(54.0), D(66.0, "shut")])
for x in (-22.0, -8.0, 7.0, 22.0): Q(f"s2.r{x}", (x, 2.4), (x, 13.2), z, tt, 2, [D(8.0, None)])
for x in range(-32, 38, 7): b.lamp(x, 0.1, tt, 1.2, 0.6, "academic2", 1000, 8, light=x % 2 == 0)
for x in range(-27, 12, 7): b.lamp(x, -19.2, 9.1, 1.2, 0.6, "academic2", 900, 8, light=x % 2 == 0)
b.classroom("s210", -7.7, 2.6, 6.7, 13.0, z, 2, "x-", rows=5, wide=6, circuit="academic2", ceiling=tt); b.classroom("s220", 7.3, 2.6, 21.7, 13.0, z, 2, "x-", rows=5, wide=6, circuit="academic2", ceiling=tt)
for i, x in enumerate((-19.0, -13.0)): b.solid(f"s2.desk{i}", x - 0.8, 7.0, x + 0.8, 7.8, z, z + 0.75, 2, WOOD, top="planks#94704a@0.1"); b.chair(x, 8.6, z, 0.0); b.shelf(f"s2.shelf{i}", x - 1.2, 12.8, x + 1.2, 13.15, z, 2.1, 2, face=(0, -1), seed=i + 9)

# ---- Winter ground cuts and places.
# ---- The occupation: set `occupied`.
from heraldry import hang, sandbags, standard  # noqa: E402

nx, ny = -math.sin(TURN), math.cos(TURN)  # the tower's broad face toward Bobcat Trail
hang(kit, "occ.tower", (TX - nx * 1.0 + 0.75 * math.cos(TURN), TY - ny * 1.0 + 0.75 * math.sin(TURN), 17.6), 2.9, 8.6, TURN + math.pi, "tower.3", 4, seed=2)
for i, y in enumerate((-20.2, -10.4)): hang(kit, f"occ.bridge{i}", (21.26, y, B + 0.05), 1.7, 1.9, -math.pi / 2, min((p for p in kit.panels if p.name.startswith("outer.") and "rail" not in p.name), key=lambda p: abs(p.center[1] - y)).name, 2, seed=i + 4)
sandbags(s, 28.4, -13.4, P, math.pi / 2 + 0.15, 3.8); sandbags(s, 24.4, -8.0, P, 0.1, 3.2); sandbags(s, -31.8, -15.4, P, math.pi / 2, 3.2)
for x, y in ((30.6, -16.6), (30.6, -10.4), (-34.4, -16.6)): standard(kit, s, (x, y, P), 4.2, "occupied", ground=True)
kit.place("Occupation: set `occupied`", "Post at the west entrance", (26.5, -13.0, P), "sandbags, standards, banners on the bridge and the tower")

def cut(x0, y0, x1, y1, z): return {"outline": [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], "top": round(kit.info["origin"][1] + z, 2)}
info = json.loads((HERE / "hero.json").read_text()); info.update(groundMin=-21.2, storeys=4, clear=[[[-35.3,-23], [31.8,-23], [31.8,-5.2], [-35.3,-5.2]], [[36.6,-29.8], [43.6,-29.8], [43.6,-22.6], [36.6,-22.6]], [[32.9,-14], [35.8,-14], [35.8,-12.6], [32.9,-12.6]], [[33,-7.4], [37,-7.4], [37,-5.6], [33,-5.6]]],
    cuts=[cut(-38.7, -2.0, 39.9, 13.6, -3.75), cut(-36.0, -32.6, 32.0, -2.0, P - 0.45), cut(11.6, -50.4, 31.1, -22.0, P - 0.45)]); (HERE / "hero.json").write_text(json.dumps(info, indent=1) + "\n")
for n, q, note in (("West entrance", (29, -13, P), "from Bobcat Trail, under the outer bridge"), ("Plaza, under the glass", (-4, -11.5, P), "open air, 46 x 12"), ("Plaza, east end", (-30, -11, P), "toward Edward Gary Street"), ("Food hall", (-4, 1.5, P), "doors under both bridges"), ("Food hall, behind the counter", (0, 6.6, P), ""), ("Writing center", (-8, -23.6, P), "doors under both bridges")): kit.place("Academic Services, ground floor", n, q, note)
for n, q in (("Outer bridge", (18.5, -14, B)), ("Bridge 1", (-14.6, -11.5, B)), ("Bridge 2", (3.9, -11.5, B)), ("South corridor", (14, 0.1, B)), ("North corridor", (-5, -19.2, B)), ("Classroom 210", (0, 9, B)), ("Classroom 220", (15, 9, B))): kit.place("Academic Services, second floor", n, q)
import rooms  # noqa: E402  last: everything above keeps its name and place (places.test.ts)

rooms.build(h, -3.3, P, B, 9.75 - 0.3, 9.4 - 0.3)
h.finish()
