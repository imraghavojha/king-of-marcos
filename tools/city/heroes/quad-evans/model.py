"""Evans Liberal Arts, with the snack kiosk on its south side. python3 tools/city/heroes/quad-evans/model.py

y points north, to the Quad. Outline and heights are surveyed, the covered entry and blank east masses follow the photos.
Rooms are guessed: a corridor on each floor, two stairs, and a lecture hall in the windowless east block.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "quad-kit"))
from halls import Hall, switchback, well  # noqa: E402
import stock  # noqa: E402

BRICK, SOFFIT, DARK, BASE = "brickTan#c6ae9a@0.35", "stucco#c9b7a3@0.35", "paint#33302c@0.2", "concrete#a89c88@0.5"
L = [-0.3, 4.6, 9.0]; ROOF = 13.4
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; stock.only_desks(b)
ribbon = dict(w=2.9, h=1.45, sill=1.45, cols=2, rows=1, frame="paint#3b3a38@0.1", deep=0.22, shelf=BASE)

wells = [well(0.5, 2.15, L[0], L[1], (0, 1)), well(-13.4, 2.15, L[0], L[1], (0, 1))]
# The east half has a ground floor; further west the hill has risen to the second.
A = h.block("A", [(-16, -25.8), (-16, 11.8), (18.7, 11.8), (18.7, -25.8)], L, ROOF, BRICK, -1.6, pitch=3.5, wells=wells, only={0: [0]}, band=(0.06, 0.28, SOFFIT), plinth=BASE,
            style=lambda e, k, i, n, s0, s1: (dict(at=27.6, w=4.0, h=2.6, cols=4, rows=1, door=True, open=True) if k == 0 and s0 <= 27.6 < s1 else ribbon if (k or s0 > 9 and s1 < 22) and 0 < i < n - 1 or k else None) if e == 1
            else (dict(at=7.4, w=2.0, h=2.4, door=True, cols=2, rows=1) if k == 0 and s0 <= 7.4 < s1 else ribbon if 0 < i < n - 1 else None) if e == 3 else (ribbon if k == 2 and s0 > 3.5 else None))
W = h.block("W", [(-58.2, -9.6), (-58.2, 12.0), (-40.2, 12.0), (-40.2, 16.9), (-28.2, 16.9), (-28.2, 11.8), (-16, 11.8), (-16, -25.8), (-18.6, -25.8), (-18.6, -23.4), (-49.1, -23.4), (-49.1, -9.6)], L[1:], ROOF, BRICK, 0.4, pitch=3.5, first=1,
            wells=[], skip={6: 99}, band=(0.06, 0.28, SOFFIT), plinth=BRICK,
            style=lambda e, k, i, n, s0, s1: (dict(at=9.8, w=2.0, h=2.4, door=True, cols=2, rows=1) if k == 0 and s0 <= 9.8 < s1 else ribbon if k else None) if e == 0 else None if e in (2, 3, 4, 7, 8, 11) else ribbon if 0 < i < n - 1 or n < 4 else None)
# Blank brick masses of the lecture hall, stepping down round the corner.
B = h.block("B", [(18.7, -8.9), (18.7, 16.2), (55.9, 16.2), (55.9, -8.9)], [L[0]], 11.3, BRICK, -1.8, pitch=3.7, skip={0: 99, 2: 8.9}, plinth=BASE,
            style=lambda e, k, i, n, s0, s1: dict(at=33.6, w=2.0, h=2.4, door=True, cols=2, rows=1) if e == 1 and s0 <= 33.6 < s1 else dict(at=9.0, w=2.0, h=2.4, door=True, cols=2, rows=1) if e == 3 and s0 <= 9.0 < s1 else None)
C = h.block("C", [(55.9, -8.9), (55.9, 16.2), (59.1, 13.1), (59.1, -5.7)], [L[0]], 8.9, BRICK, -1.8, skip={0: 99}, plinth=BASE, style=lambda e, k, i, n, s0, s1: dict(at=9.1, w=2.0, h=2.4, door=True, cols=2, rows=1) if e == 2 and s0 <= 9.1 < s1 else None)
h.block("NE", [(41.0, 16.2), (44.7, 20.7), (44.7, 22.4), (55.9, 22.4), (55.9, 16.2)], [L[0]], 4.5, BRICK, -1.8, skip={4: 99, 0: 99}, plinth=BASE)
h.block("SE", [(40.4, -8.9), (55.9, -8.9), (55.9, -14.6), (45.1, -14.6), (45.1, -13.6)], [L[0]], 4.5, BRICK, -1.8, skip={0: 99}, plinth=BASE)
h.block("SA", [(18.7, -23.1), (18.7, -8.9), (27.4, -8.9), (27.4, -20.8), (25.0, -23.1)], [L[0]], 7.9, BRICK, -1.6, skip={0: 99, 1: 99, 2: 4.0}, plinth=BASE, style=lambda e, k, i, n, s0, s1: {**ribbon, "sill": 5.2, "h": 1.2} if e == 4 and i else None)
# The snack kiosk: glass front under a maroon canopy.
K = h.block("K", [(27.4, -20.8), (27.4, -8.9), (36.4, -8.9), (36.4, -20.8)], [-0.65], 3.2, BRICK, -1.8, parapet=0.3, skip={0: 99, 1: 99},
            style=lambda e, k, i, n, s0, s1: dict(w=1.5, h=2.3, door=True, cols=1, rows=1) if (e, i) in ((2, 1), (3, 0)) else dict(w=2.4, h=1.9, sill=0.5, cols=2, rows=1))
kf = next(p for p in kit.panels if p.name == "K.e2.0.1"); m = K.facades[2].mesh(kf)
m.face([(-0.2, 1.3, 2.5), (12.1, 1.3, 2.5), (12.1, 0.0, 3.1), (-0.2, 0.0, 3.1)], "canvas#5a1f26@0.2", (0, 0.5, 1)); m.face([(-0.2, 1.3, 2.5), (12.1, 1.3, 2.5), (12.1, 0.0, 3.05), (-0.2, 0.0, 3.05)], "canvas#5a1f26@0.2", (0, -0.5, -1)); m.upright([(-0.2, 2.25), (12.1, 2.25), (12.1, 2.5), (-0.2, 2.5)], 1.3, "canvas#5a1f26@0.2")
m.text("PAWN & GO", (6, 1.31, 2.30), 0.16, "paint#e9e2d0@0.1", 0.004, right=(-1, 0, 0), fit=12.0)
# Deep covered entry: brick piers, dark soffit, one side cut back.
for i, (x0, y0, x1, y1) in enumerate(((7.4, 11.8, 7.9, 20.8), (14.7, 19.6, 15.9, 20.8), (7.4, 19.6, 8.7, 20.8), (18.9, 13.2, 19.5, 16.2))):
    p = kit.panel(f"porch.{i}", "column", "brick", ((x0 + x1) / 2, (y0 + y1) / 2, 1.35), 0, 0, (x1 - x0, 4.1, y1 - y0), 0); m = p.mesh((0, 0, 0)); m.box((x0, y0, -0.7), (x1, y1, 3.4), BRICK, "z-")
porch = [(7.4, 11.8), (7.4, 20.8), (15.8, 20.8), (19.5, 16.2), (19.5, 11.8)]
p = kit.slab("porch.roof", 7.4, 11.8, 19.5, 20.8, 4.2, 0.8, "slab", 1, "membrane#9d5048@0.4", DARK, kind="roof", outline=porch, edge=BRICK, inside=False)
kit.slab("porch.floor", 7.4, 11.8, 19.5, 21.4, L[0], 0.6, "slab", 0, "brickRed#8f5b48@0.4", None, edge=BASE, inside=False)
m = p.mesh((0, 0, 0)); [m.box((x - 0.2, y - 0.2, 3.36), (x + 0.2, y + 0.2, 3.4), "paint#fff0d2@0!0.35", "z+") for x in (10.2, 13.6) for y in (14.5, 18.2)]
for x in (10.2, 13.6): kit.light((x, 16.5, 3.0), "#ffdfae", 1000, 9, "walk")
s.steps((11.6, 22.1, -0.62), (11.6, 21.4, L[0]), 8.0, 3)
s.totem(3.8, 23.6, -0.3, math.pi, "EVANS LIBERAL ARTS", ("ENGLISH HISTORY", "POLITICAL SCIENCE", "PHILOSOPHY"))
s.steps((60.9, 4.0, -1.05), (59.1, 4.0, L[0]), 3.0, 5)
s.pad(-61.4, 0.4, -58.2, 4.0, L[1] - 0.02, 0.9)
# Mural on the east wall by the snack kiosk: bright triangles.
f = B.facades[3]; COLOURS = ("paint#e8b62c@0.1", "paint#2f7fb8@0.1", "paint#d5542f@0.1", "paint#5b2a6e@0.1", "paint#3f9a6b@0.1", "paint#e9e2d0@0.1", "paint#c22f5a@0.1", "paint#f0862f@0.1")
for q in [q for q in kit.panels if q.name.startswith("B.e3.0.") and q.kind == "wall"]:
    c = (q.center[0] - f.a[0]) * f.dir[0] + (q.center[1] - f.a[1]) * f.dir[1]; w = q.props["size"][0] / 2; m = f.mesh(q)
    if 7.0 < c < 11: continue
    for j in range(3):
        z0 = 0.4 + j * 1.6; n = int(c * 7) + j * 3
        for t, pts in enumerate((((c - w, z0), (c, z0), (c - w / 2, z0 + 1.6)), ((c, z0), (c + w, z0), (c + w / 2, z0 + 1.6)), ((c - w / 2, z0 + 1.6), (c + w / 2, z0 + 1.6), (c, z0)), ((c - w, z0), (c - w / 2, z0 + 1.6), (c - w, z0 + 1.6)), ((c + w, z0), (c + w, z0 + 1.6), (c + w / 2, z0 + 1.6)))):
            m.upright(list(pts), 0.006, COLOURS[(n + t * 3) % 8])

# ---- Inside. Ground floor: lobby, corridor, south passage, classrooms.
P = b.partition; D = lambda at, leaf="open", **k: {"at": at, "wide": 1.05, "high": 2.2, "leaf": leaf, "panels": "slim", **k}
wide = lambda at, w=2.4: {"at": at, "wide": w, "high": 2.6, "leaf": None}
z, t = L[0], L[1] - 0.3
P("c0n", (-16, 1.6), (6.0, 1.6), z, t, 0, [wide(2.6, 3.1), D(7.4), D(12.8), wide(16.5, 3.1)]); P("c0s", (-16, -1.2), (18.3, -1.2), z, t, 0, [D(3.0), D(11.4), D(20.2), wide(27.3), D(32.4)])
P("lobbyW", (6.0, 1.6), (6.0, 11.4), z, t, 0, [D(6.6)]); P("w0", (-10.6, 1.6), (-10.6, 11.4), z, t, 0); P("w1", (-2.3, 1.6), (-2.3, 11.4), z, t, 0, [D(7.6, None)]); P("w2", (3.3, 1.6), (3.3, 11.4), z, t, 0, [D(8.2, None)])
for x in (-7.2, 1.4): P(f"r{x}", (x, -25.4), (x, -1.2), z, t, 0, [D(11.0, None)])
P("southW", (10.0, -25.4), (10.0, -1.2), z, t, 0, [D(8.0), D(18.0)]); P("southE", (12.6, -25.4), (12.6, -1.2), z, t, 0, [D(7.0), D(19.0)]); P("office", (12.6, -13), (18.3, -13), z, t, 0, [D(3.0, None)])
b.classroom("e101", -15.8, -25.2, -7.4, -1.4, z, 0, "y-", rows=7, wide=6, circuit="evans0", ceiling=t); b.classroom("e102", -7.0, -25.2, 1.2, -1.4, z, 0, "y-", rows=7, wide=6, circuit="evans0", ceiling=t)
b.classroom("e103", 1.6, -25.2, 9.8, -1.4, z, 0, "y-", rows=7, wide=6, circuit="evans0", ceiling=t); b.classroom("e104", -10.4, 1.8, -2.5, 11.2, z, 0, "y+", rows=3, wide=6, circuit="evans0", ceiling=t)
for x, y in ((15.4, -20), (15.4, -7)): b.solid(f"desk{y}", x - 0.8, y - 0.4, x + 0.8, y + 0.4, z, z + 0.75, 0, "planks#7b5a3c@0.1", top="planks#94704a@0.1"); b.shelf(f"shelf{y}", 17.8, y - 1.5, 18.2, y + 1.5, z, 2.1, 0, face=(-1, 0), seed=int(-y)); b.lamp(x, y, t, circuit="evans0", candela=1300)
for x in (-12, -5, 2, 9, 16): b.lamp(x, 0.2, t, 1.2, 0.6, "evans0", 1000, 8)
for y in (-6, -13, -20): b.lamp(11.3, y, t, circuit="evans0", candela=1000)
for x in (9.5, 15.5): b.lamp(x, 6.5, t, circuit="evans0", candela=1400, radius=9)
b.solid("info", 13.6, 3.4, 17.4, 4.1, z, z + 1.1, 0, "planks#7b5a3c@0.1", top="granite#6d665c@0.1")
# Lecture hall in the east block. Its lobby runs along the north side; the stage is at the east end.
P("lh.n", (18.7, 11.4), (55.9, 11.4), z, 11.0, 0, [D(8.0, None, wide=1.6), D(24.0, None, wide=1.6)], step=3.7); P("lh.w", (21.6, 11.4), (21.6, -8.5), z, 11.0, 0, [D(9.8, None, wide=1.8)], step=3.4)
P("lh.e", (52.0, 11.4), (52.0, -8.5), z, 11.0, 0, [D(3.0), D(17.6)], step=3.4)
kit.slab("stage", 45.6, -6.8, 51.9, 9.6, z + 0.9, 0.9, "woodFloor", 0, "woodFloor#7d5a38@0.2", None, edge="planks#5a3a24@0.2"); 
for y in (-7.7, 10.5): b.stairs(f"stage.s{y}", (44.4, y, z), (45.8, y, z + 0.9), 1.4, 0, "woodFloor#7d5a38@0.2", steps=6); kit.slab(f"stage.w{y}", 45.8, min(y - 0.75, y + 0.75), 51.9, max(y - 0.75, y + 0.75), z + 0.9, 0.9, "woodFloor", 0, "woodFloor#7d5a38@0.2", None, edge="planks#5a3a24@0.2")
for r in range(12):  # fixed seats in three blocks with two aisles
    x = 25.0 + r * 1.45
    for y0, y1 in ((-7.6, -3.7), (-2.0, 4.8), (6.5, 10.4)):
        def seats(q, w, d, hh):
            n = round(d / 0.62)
            for i in range(n):
                v = -d / 2 + d * (i + 0.5) / n
                q.box((-0.05, v - 0.27, -hh / 2 + 0.38), (0.33, v + 0.27, -hh / 2 + 0.46), "canvas#5a2430@0.2", "z- x- y- y+"); q.box((-0.16, v - 0.27, -hh / 2 + 0.36), (-0.07, v + 0.27, hh / 2), "canvas#5a2430@0.2", "z- y- y+")
            for i in range(0, n + 1, 5): v = -d / 2 + d * i / n; q.box((-0.1, v - 0.03, -hh / 2), (0.25, v + 0.03, -hh / 2 + 0.62), "paint#2b2b2e@0.2", "z- x-")
        b.solid(f"seats{r}.{y0}", x - 0.17, y0, x + 0.17, y1, z, z + 0.88, 0, "canvas#5a2430@0.2", "woodFloor", fill=seats)
b.board((50, 1, z), (51.9, -4.5), (51.9, 7.5), z + 2.0, z + 5.6)
for x in (26, 33, 40, 48):
    for y in (-4, 7): b.lamp(x, y, 11.0, 0.6, 1.2, "lecture", 2600, 15)
for x in (23, 32, 41, 50): b.lamp(x, 13.8, 11.0, circuit="evans0", candela=2200, radius=13)
# Stairs, stacked, and upper corridors.
for k in (0, 1):
    for i, x in enumerate((0.5, -13.4)): switchback(h, f"stair{i}.{k}", x, 2.15, L[k], L[k + 1], k, (0, 1))
for i, x in enumerate((0.5, -13.4)):
    r = wells[i]; b.rail(f"wr{i}a", (r[0] - 0.05, 2.15), (r[0] - 0.05, r[3]), L[2], 2, 1.05, {"top": "steel#4a4c50@0.2", "bars": "steel#4a4c50@0.2", "steel": True}); b.rail(f"wr{i}b", (r[2] + 0.05, 2.15), (r[2] + 0.05, r[3]), L[2], 2, 1.05, {"top": "steel#4a4c50@0.2", "bars": "steel#4a4c50@0.2", "steel": True})
for k in (1, 2):
    z, t = L[k], (L[k + 1] if k == 1 else ROOF) - 0.3
    P(f"u{k}n", (-57.8, 1.6), (18.3, 1.6), z, t, k, [D(5), D(14), D(24), D(33), wide(44.4, 3.1), D(49.5), wide(58.3, 3.1), D(66), D(73)]); P(f"u{k}s", (-57.8, -1.2), (18.3, -1.2), z, t, k, [D(5), D(15), D(24), D(33), D(42), D(50), D(59), D(67)])
    for x in (-49.1, -40.2, -28.2, -16.2, -10.6, -2.3, 3.3, 10.5): P(f"u{k}n{x}", (x, 1.6), (x, 11.6), z, t, k, [D(7.4, None)] if x not in (-16.2, -2.3) else [])
    for x in (-49.1, -38.5, -28.5, -18.4, -8.0, 1.4, 10.0): P(f"u{k}s{x}", (x, -9.4 if x < -49 else -23.2), (x, -1.2), z, t, k, [D(5.0 if x < -49 else 12.0, None)])
    for x in range(-54, 18, 8): b.lamp(x, 0.2, t, 1.2, 0.6, f"evans{k}", 1000, 8)
    if k == 1:
        for i, (x0, x1) in enumerate(((-38.3, -28.7), (-18.2, -8.2), (-7.8, 1.2))): b.classroom(f"e20{i}", x0, -23.0, x1, -1.4, z, 1, "y-", rows=6, wide=6, circuit="evans1", ceiling=t)
# The army's chapel on the stage of the lecture hall: set `chapel`.
from heraldry import banner  # noqa: E402

z = L[0] + 0.9; CH = "chapel"; WAX, LINEN, GILT = "paint#efe4c8@0.1", "canvas#e6dfcd@0.2", "paint#c9a24a@0.2"
p = kit.panel("altar", "parapet", "limestone", (49.6, 1.4, z + 0.52), math.pi / 2, 0, (2.8, 1.04, 0.95), 1, set=CH, supports="stage"); m = p.mesh((49.6, 1.4, z)); m.box((-1.4, -0.47, 0), (1.4, 0.47, 0.98), "planks#5a3a24@0.3", "z-"); m.box((-1.45, -0.52, 0.98), (1.45, 0.52, 1.04), LINEN); m.box((-0.75, 0.52, 0.2), (0.75, 0.55, 1.0), "canvas#6f1a24@0.25", "y-"); m.box((-0.32, -0.2, 1.04), (0.32, 0.2, 1.36), GILT); m.box((-0.36, -0.24, 1.36), (0.36, 0.24, 1.42), GILT)
for i in range(9): u = -1.25 + i * 0.3125; h_ = 0.16 + (i * 7 % 4) * 0.06; m.lathe([(0.03, 1.04), (0.028, 1.04 + h_), (0.0, 1.06 + h_)], (u, 0.36 if i % 2 else -0.36, 0), WAX, 6); m.lathe([(0.0, 1.05 + h_), (0.014, 1.08 + h_), (0.0, 1.14 + h_)], (u, 0.36 if i % 2 else -0.36, 0), "paint#ffb45a@0!1.0", 5)
for i, y in enumerate((-3.4, 6.2)):  # tall candle stands
    p = kit.panel(f"candles{i}", "column", "railing", (48.9, y, z + 0.8), 0, 0, (0.4, 1.6, 0.4), 1, set=CH, supports="stage"); m = p.mesh((48.9, y, z)); m.tube((0, 0, 0), (0, 0, 1.45), 0.025, "steel#2a2b2e@0.5", 6); m.lathe([(0.25, 0), (0.06, 0.06)], (0, 0, 0), "steel#2a2b2e@0.5", 8); m.lathe([(0.02, 1.42), (0.34, 1.46), (0.34, 1.49)], (0, 0, 0), "steel#2a2b2e@0.5", 12)
    for j in range(7): a = j * 0.9; m.lathe([(0.03, 1.48), (0.028, 1.68), (0, 1.69)], (0.28 * math.cos(a), 0.28 * math.sin(a), 0), WAX, 5); m.lathe([(0, 1.69), (0.014, 1.72), (0, 1.78)], (0.28 * math.cos(a), 0.28 * math.sin(a), 0), "paint#ffb45a@0!1.0", 5)
    kit.light((48.6, y, z + 2.0), "#ffae5c", 90, 10, "chapel", flicker=0.25)
kit.light((48.8, 1.4, z + 1.6), "#ffae5c", 110, 11, "chapel", flicker=0.25)
wall_ = [q.name for q in kit.panels if q.name.startswith("lh.e.") and q.kind == "partition"]
for i, y in enumerate((-4.6, 1.5, 7.4)):
    near = min((q for q in kit.panels if q.name in wall_), key=lambda q: abs(q.center[1] - y)).name; tall = 6.2 if i == 1 else 4.6; wd = 2.6 if i == 1 else 1.7
    p = kit.panel(f"chapel.banner{i}", "rail", "railing", (51.78, y, 9.6 - tall / 2), math.pi / 2, 0, (wd, tall, 0.05), 1, set=CH, supports=near, surface="cloth", health=50); m = p.mesh((51.78, y, 9.6)); banner(m, (0, 0.05, 0), wd, tall, (1, 0, 0), (0, 1, 0), rows=6, seed=i)
for i in range(4): p = kit.panel(f"mat{i}", "parapet", "woodFloor", (44.0, -1.0 + i * 1.6, L[0] + 0.12), 0, 0, (0.5, 0.24, 1.2), 0, set=CH); p.mesh().box((-0.25, -0.6, -0.12), (0.25, 0.6, 0.12), "canvas#6b5a3e@0.4", "z-")
kit.place("Occupation: set `chapel`", "Before the altar", (45.0, 1.4, L[0]), "candles, three banners; circuit `chapel`")
p = kit.place
for n, q, note in (("Covered entry", (11.6, 18, L[0]), "north, on the Quad"), ("Lobby", (12, 7, L[0]), ""), ("Ground corridor", (-6, 0.2, L[0]), "2.8 wide"), ("South door", (11.3, -24.5, L[0]), ""), ("Lecture hall, middle aisle", (33, 5.6, L[0]), "guess; 30 x 20, stage at the east end"), ("Lecture hall, stage", (48.5, 1.5, L[0] + 0.9), ""), ("Lecture hall lobby", (40, 13.8, L[0]), "north and east doors"), ("Backstage", (54, 2, L[0]), ""), ("Classroom 101", (-11, -6, L[0]), ""), ("Classroom 103", (5, -4, L[0]), "")): p("Evans, ground floor", n, q, note)
for n, q in (("Second-floor corridor, west door", (-56, 0.2, L[1])), ("Second-floor corridor, east end", (16, 0.2, L[1])), ("Classroom 201", (-33, -5, L[1])), ("Third-floor corridor", (0, 0.2, L[2])), ("Third floor, west", (-45, -7, L[2])), ("Main stair, foot", (-0.3, 1.6, L[0])), ("Second stair, foot", (-14.2, 1.6, L[0]))): p("Evans, upper floors and stairs", n, q)
# Everything above keeps its number and its place (places.test.ts). What the rooms are is in rooms.py, and it only adds.
exec(compile((HERE / "rooms.py").read_text(), "rooms.py", "exec"))
stock.finish(h, bare=lambda p: p.name.startswith("K."))
