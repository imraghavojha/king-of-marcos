"""Nueces, now the testing center. python3 tools/city/heroes/quad-nueces/model.py

x points west, y south; Bobcat Trail is at -y. Cream painted brick, two storeys, a terrace on the north and east side, tiled porches at
both north corners with a taller tiled bay between them. Outline and heights are surveyed, the north and west fronts follow photos of
October 2024, the east and south fronts and the rooms are guessed.
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
[sys.path.insert(0, str(HERE.parent / d)) for d in ("landmark-commons", "quad-kit")]; sys.path.append(str(HERE))
from halls import Hall, switchback, tiled, well  # noqa: E402
from street import BLACK, CAPSTONE  # noqa: E402

WALL, SMOOTH, BASE, DARK, TILE = "brickPainted#d9caa6@0.35", "stucco#ddd0b0@0.35", "stucco#c4b38f@0.5", "paint#2e2a26@0.15", "clayTile#a8583c@0.4"
G, U, ROOF = 0.25, 4.65, 9.0
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
pair = dict(w=2.3, h=1.75, sill=1.0, cols=2, rows=2, frame=DARK, deep=0.16, shelf=CAPSTONE)
wells = [well(-14.4, 9.8, G, U, (0, -1))]

def style(e, k, i, n, s0, s1):
    if e == 7:  # west front, from the south corner; the porch stands at its far end
        return dict(at=25.6, w=2.2, h=2.5, door=True, open="leaf", cols=2, rows=1, frame=DARK) if k == 0 and s0 <= 25.6 < s1 else pair if (i % 2 == 1 or k) and i < n - 1 or k else None
    if e == 1: return dict(at=4.0, w=2.0, h=2.4, door=True, cols=2, rows=1, frame=DARK) if (k, i) == (0, 0) else pair if 0 < i or k else None
    if e == 0: return pair if 0 < i < n else None
    if e in (3, 4, 5): return None
    if e == 8: return dict(at=4.6, w=2.0, h=2.5, door=True, cols=2, rows=1, frame=DARK) if k == 0 and s0 <= 4.6 < s1 else dict(pair, w=1.9, h=2.2, sill=0.7) if k else None
    if e == 10: return dict(at=2.3, w=1.0, h=2.9, sill=0.0, door=True, cols=1, rows=2, frame=DARK) if k == 0 and i == 0 else dict(at=17.6, w=3.6, h=3.0, door=True, open="leaf", cols=4, rows=2, frame=DARK) if k == 0 and s0 <= 17.6 < s1 else None
    if e == 12: return dict(w=2.0, h=2.6, door=i == 0, cols=2, rows=2, frame=DARK) if k == 0 and i < 2 else dict(pair, w=1.7, h=2.2, sill=0.7) if k and i < 2 else None
A = h.block("A", [(-19.9, -14.6), (-19.9, 15.4), (-5.0, 15.4), (-5.0, 17.4), (0.4, 17.4), (0.4, 16.0), (20.1, 16.0), (20.1, -14.6), (10.7, -14.6), (10.7, -17.2), (-10.7, -17.2), (-10.7, -14.6)], [G, U], ROOF, WALL, -4.4, pitch=3.7, thick=0.45, parapet=0.3, holes={1: wells}, plinth=BASE, coping=CAPSTONE,
            style=lambda e, k, i, n, s0, s1: style({0: 0, 1: 1, 2: 3, 3: 4, 4: 5, 5: 1, 6: 7, 7: 8, 8: 3, 9: 10, 10: 3, 11: 12}[e], k, i, n, s0, s1))
# Flat brick pilasters and downpipes on the long fronts.
for e, marks in ((6, (0.35, 11.5, 22.3)), (0, (0.35, 10.0, 20.0, 29.6)), (5, (0.3, 9.8, 19.4))):
    f = A.facades[e]
    for u in marks:
        for k, (z0, z1) in enumerate(((-0.4, U), (U, ROOF + 0.2))):
            q = min((p for p in kit.panels if p.name.startswith(f"{f.name}.{k}.") and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], f.point(u)[:2])); m = f.mesh(q); m.box((u - 0.3, 0, z0), (u + 0.3, 0.12, z1), SMOOTH, "y- z-")
            m.tube((u + 0.45, 0.07, z0 + 0.3), (u + 0.45, 0.07, z1), 0.045, "paint#c9bb99@0.3", 6, caps=False)
# The taller bay carries a strip of clay tile along its top; one-storey porches with their own tiles fill both corners.
def lean(name, x0, x1, y0, y1, zlo, zhi, storey, over=0.35):
    for p in tiled(kit, name, [(x0 - over, y0 - over, zlo), (x1 + over, y0 - over, zlo), (x1 + over, y1, zhi), (x0 - over, y1, zhi)], storey, TILE): p.mesh((0, 0, 0))
lean("eave", -10.7, 10.7, -17.75, -16.9, 7.95, 8.55, 3, 0.25)
def porch(tag, x0, x1, y0, y1, open_side):
    zc = 3.05; posts = []
    corner = x1 if open_side > 0 else x0
    spots = [(corner - open_side * 0.3, y0 + 0.3), (corner - open_side * 0.3, y1 - 0.35), ((x0 + x1) / 2, y0 + 0.3), (corner - open_side * 1.0, y0 + 0.3)]
    for i, (x, y) in enumerate(spots):
        p = kit.panel(f"{tag}.post{i}", "column", "brick", (x, y, (G + zc) / 2), 0, 0, (0.42, zc - G, 0.42), 0); m = p.mesh((x, y, G)); m.box((-0.21, -0.21, 0), (0.21, 0.21, zc - G), WALL, "z- z+"); m.box((-0.27, -0.27, 0), (0.27, 0.27, 0.3), BASE, "z-"); m.box((-0.27, -0.27, zc - G - 0.22), (0.27, 0.27, zc - G), CAPSTONE); posts.append(p.name)
    p = kit.slab(f"{tag}.beam", x0, y0, x1, y1, zc + 0.35, 0.35, "slab", 1, None, "stucco#d6c9aa@0.3", kind="roof", edge=SMOOTH, inside=False, supports=",".join(posts))
    kit.light(((x0 + x1) / 2, (y0 + y1) / 2, zc - 0.3), "#ffdcae", 700, 7, "walk"); p.mesh((0, 0, 0)).box(((x0 + x1) / 2 - 0.15, (y0 + y1) / 2 - 0.15, zc - 0.05), ((x0 + x1) / 2 + 0.15, (y0 + y1) / 2 + 0.15, zc), "paint#fff0d2@0!0.5", "z+")
    for q in tiled(kit, f"{tag}.tiles", [(x0 - 0.35, y0 - 0.4, zc + 0.35), (x1 + 0.35, y0 - 0.4, zc + 0.35), (x1 + 0.35, y1, zc + 1.0), (x0 - 0.35, y1, zc + 1.0)], 2, TILE): q.props["supports"] = p.name
    for x in (x0, x1): p.mesh((0, 0, 0)).face([(x, y0, zc + 0.3), (x, y1, zc + 0.3), (x, y1, zc + 0.95)], SMOOTH, (1 if x == x1 else -1, 0, 0))
porch("nw", 10.7, 20.0, -17.7, -14.6, 1); porch("ne", -19.8, -10.7, -17.7, -14.6, -1)

# The terrace: a brick-edged deck with black rails between square piers, falling away to the lawn on the north-east.
DECK, KERB = "concrete#c4b79f@0.4", "stucco#cdbf9f@0.45"
s.pad(-26.0, -22.6, 5.6, -17.2, G, 1.2, DECK, KERB, cut=4.0); s.pad(-26.0, -17.2, -19.9, 9.0, G, 1.2, DECK, KERB, cut=4.0); s.pad(-19.9, -17.2, -10.7, -14.6, G, 1.0, DECK, KERB); s.pad(10.7, -17.2, 24.0, -14.6, G, 0.9, DECK, KERB); s.pad(5.6, -21.4, 24.0, -17.2, G, 0.9, DECK, KERB)
edge = [(-3.9, -22.75), (-26.15, -22.75), (-26.15, 9.15), (-20.1, 9.15)]  # open where the walk from Bobcat Trail arrives
s.wall(edge, [-1.6, -3.4, -4.4, -4.4], G + 0.12, 0.3, KERB, CAPSTONE, build="concrete", step=3.4); s.wall([(5.6, -22.75), (-0.1, -22.75)], -1.4, G + 0.12, 0.3, KERB, CAPSTONE, build="concrete", step=3.4)
for (x0, y0), (x1, y1) in [((5.6, -22.75), (-0.1, -22.75)), *zip(edge, edge[1:])]:
    l = math.dist((x0, y0), (x1, y1)); n = max(1, round(l / 3.9)); at = lambda t: (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)
    for i in range(n):
        a, c = at(i / n), at((i + 1) / n); s.pipe_rail((*a, G + 0.12), (*c, G + 0.12), posts=1.0, high=0.95, square=True)
        s.block(a[0] - 0.24, a[1] - 0.24, a[0] + 0.24, a[1] + 0.24, G - 0.1, G + 1.22, WALL, CAPSTONE, build="brick")
s.pad(20.1, -11.4, 21.9, -7.8, G, 0.8, DECK, KERB)  # landing at the west door
s.block(23.4, -21.6, 23.9, -21.1, G - 0.4, G + 1.15, WALL, CAPSTONE, build="brick")
s.steps((-2.0, -23.05, 0.0), (-2.0, -22.6, G), 3.4, 2, tread=DECK, riser=KERB); s.block(-0.36, -22.99, 0.12, -22.51, G - 0.1, G + 1.22, WALL, CAPSTONE, build="brick"); s.block(5.36, -22.99, 5.84, -22.51, G - 0.1, G + 1.22, WALL, CAPSTONE, build="brick")
for i, (x, y, r, n) in enumerate(((-15.2, -19.9, 0.3, 4), (-9.0, -20.2, 0.9, 4), (3.4, -20.2, 0.1, 3), (-23.2, -8.6, 0.6, 4), (-23.0, 2.2, 0.2, 4))): s.patio(x, y, G, r, n)
for x, y in ((-12.0, -18.1), (-18.6, -18.4), (12.3, -20.6)): s.bin(x, y, G)
def notice(x, y, z, turn):  # glazed notice board
    def draw(m, w, d, hh):
        q = -hh / 2
        for o in (-1, 1): m.box((o * 0.62 - 0.04, -0.04, q - 0.2), (o * 0.62 + 0.04, 0.04, hh / 2), BLACK, "z-")
        m.box((-0.66, -0.05, 0.0), (0.66, 0.05, hh / 2), BLACK)
        for o in (1, -1):
            m.face([(-0.58, 0.052 * o, 0.07), (0.58, 0.052 * o, 0.07), (0.58, 0.052 * o, hh / 2 - 0.07), (-0.58, 0.052 * o, hh / 2 - 0.07)], "paint#b99a6b@0.2", (0, o, 0))
            for i in range(7): u, v, c = -0.48 + (i % 4) * 0.27, 0.12 + (i // 4) * 0.38, ("paint#ece6d6@0.1", "paint#d3b36a@0.1", "paint#8d3b36@0.1", "paint#a9c0c8@0.1")[i % 4]; m.face([(u, 0.055 * o, v), (u + 0.2, 0.055 * o, v), (u + 0.2, 0.055 * o, v + 0.29), (u, 0.055 * o, v + 0.29)], c, (0, o, 0))
    s.block(x - 0.66, y - 0.05, x + 0.66, y + 0.05, z, z + 1.95, BLACK, turn=turn, build="steelColumn", draw=draw)
notice(14.6, -22.8, -0.1, 0.0)
s.totem(1.6, -25.4, -0.1, 0.0, "NUECES", ("TESTING, EVALUATION", "AND MEASUREMENT CENTER")); s.lamp(12.0, -24.2, -0.3)
f = A.facades[6]; q = min((p for p in kit.panels if p.name.startswith("A.e6.0.") and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], f.point(23.5)[:2])); m = f.mesh(q); m.box((23.0, 0, 1.6), (24.0, 0.03, 2.35), "paint#501214@0.1", "y-"); m.text("NUECES", (23.5, 0.031, 2.06), 0.15, "paint#e9e2d0@0.1", 0.003, right=(-1, 0, 0), fit=0.95); m.text("TESTING CENTER", (23.5, 0.031, 1.82), 0.08, "paint#e9e2d0@0.1", 0.003, right=(-1, 0, 0), fit=0.95)
# Skylights and plant on the flat red roof.
for i, (x, y, w) in enumerate(((13.8, 3.6, 1.5), (13.0, 10.9, 1.5), (6.9, 4.8, 1.2), (-9.6, 11.4, 1.9), (-7.4, 5.8, 1.1))):
    slab = min((p for p in kit.panels if p.name.startswith("A.roof.")), key=lambda p: math.dist(p.center[:2], (x, y))); m = slab.mesh((0, 0, 0))
    m.box((x - w / 2, y - w / 2, ROOF), (x + w / 2, y + w / 2, ROOF + (0.4 if i < 3 else 1.2)), "paint#c9ccca@0.3" if i > 2 else "paint#dfe6e6@0.15", "z-")

# ---- Rooms: lobby and testing lab below, corridor and offices above.
P = b.partition; D = lambda at, leaf="open", **k: {"at": at, "wide": 1.05, "high": 2.2, "leaf": leaf, "panels": "slim", **k}; gap = lambda at, w=2.4: {"at": at, "wide": w, "high": 2.6, "leaf": None}
z, t = G, U - 0.3
P("c.n", (-19.4, -5.4), (19.6, -5.4), z, t, 0, [D(4.0), gap(12.2, 2.6), gap(23.0, 3.0), D(31.0), D(36.0)]); P("c.s", (-19.4, -2.6), (19.6, -2.6), z, t, 0, [gap(5.0, 2.2), D(14.0), D(23.0), D(34.0)])
P("n.a", (-11.6, -14.2), (-11.6, -5.4), z, t, 0, [D(6.0)]); P("n.b", (8.0, -16.8), (8.0, -5.4), z, t, 0, [D(8.0)]); P("n.c", (-3.6, -16.8), (-3.6, -5.4), z, t, 0, [gap(3.4, 2.4)]); P("s.a", (-10.6, -2.6), (-10.6, 15.0), z, t, 0, [D(4.0)]); P("s.b", (8.6, -2.6), (8.6, 15.6), z, t, 0, [D(6.0)])
WOOD = "planks#7b5a3c@0.12"; SCREEN = "paint#39506a@0.2"
b.solid("desk", -0.6, -8.4, 5.6, -7.6, z, z + 1.1, 0, WOOD, top="granite#5a564f@0.1"); f = b.on(2.4, -5.8, z); f.text("TESTING CENTER", (2.6, -5.485, z + 2.9), 0.3, "paint#501214@0.1", 0.012, right=(1, 0, 0), fit=8.0)
for i in range(5): b.chair(-2.8, -14.8 + i * 0.8, z, math.pi / 2, seat="paint#5b2230@0.2"); b.chair(7.3, -15.0 + i * 0.8, z, -math.pi / 2, seat="paint#5b2230@0.2")
b.solid("lockers", -2.0, -16.6, 3.4, -16.15, z, z + 1.9, 0, "paint#7a2a30@0.15")
for x, words, more in ((-1.9, ("PHONES OFF",), ("BAGS IN LOCKERS", "PHOTO ID READY")), (0.4, ("WINTER BREAK",), ("NO TESTS", "DECEMBER 24", "TO JANUARY 3"))): b.poster(x, -5.48, z, (0, -1), words, more)
b.cork(-3.52, -8.8, z, (1, 0), 1.8, 1.1, 5); b.clock(6.6, -5.48, z, (0, -1)); b.waste(-3.1, -10.4, z); b.waste(6.4, -8.0, z); b.cork(-6.4, -5.32, z, (0, 1), 1.8, 1.1, 11)
for x, words, more in ((4.6, ("QUIET PLEASE",), ("TESTING IN PROGRESS",)), (-3.4, ("TEST DAY",), ("ARRIVE 15 MINUTES EARLY",))): b.poster(x, -2.52, z, (0, 1), words, more)
b.clock(-1.2, -2.52, z, (0, 1))
for r in range(4):  # rows of screened test desks
    y = 0.6 + r * 3.6
    def carrels(m, w, d, hh):
        n = round(w / 1.25); m.box((-w / 2, -d / 2, 0.02), (w / 2, d / 2, 0.06), "planks#a5835c@0.12"); m.box((-w / 2, -0.02, -hh / 2), (w / 2, 0.02, hh / 2), SCREEN, "z-")
        for i in range(n + 1): u = -w / 2 + w * i / n; m.box((u - 0.015, -d / 2, -hh / 2), (u + 0.015, d / 2, hh / 2), SCREEN, "z-")
        for i in range(n):
            u = -w / 2 + w * (i + 0.5) / n
            for o in (1, -1): m.box((u - 0.26, o * 0.28 - 0.015, 0.16), (u + 0.26, o * 0.28 + 0.015, 0.48), "paint#17181a@0.1"); m.box((u - 0.03, o * 0.28 - 0.03, 0.06), (u + 0.03, o * 0.28 + 0.03, 0.16), "paint#17181a@0.1", "z- z+"); m.box((u - 0.2, o * 0.5 - 0.07, 0.06), (u + 0.2, o * 0.5 + 0.07, 0.08), "paint#2a2b2e@0.1", "z-")
    b.solid(f"carrels{r}", -9.2, y - 0.7, 7.2, y + 0.7, z, z + 1.35, 0, SCREEN, "drywall", fill=carrels)
    for i in range(13):
        for o in (1, -1): b.chair(-9.2 + 16.4 * (i + 0.5) / 13, y + o * 1.15, z, 0.0 if o > 0 else math.pi, seat="paint#2f3338@0.2")
b.classroom("t104", 8.8, -2.4, 19.4, 15.2, z, 0, "y+", rows=8, wide=7, circuit="nueces0", ceiling=t)
b.solid("off.d", 13.0, -10.6, 14.6, -9.8, z, z + 0.75, 0, WOOD, top="planks#94704a@0.1"); b.shelf("off.s", 10.0, -5.95, 13.0, -5.55, z, 2.1, 0, face=(0, -1), seed=4); b.shelf("off.t", -18.6, -5.95, -15.6, -5.55, z, 2.1, 0, face=(0, -1), seed=8); b.table(-16.0, -10.6, z, 2.4, 1.1); [b.chair(-16.0 + u, -10.6 + v, z, r) for u, v, r in ((-0.7, 0.9, 0), (0.3, 0.9, 0), (-0.7, -0.9, math.pi), (0.5, -0.9, math.pi))]
for x in range(-17, 20, 6): b.lamp(x, -4.0, t, 1.2, 0.6, "nueces0", 1000, 8)
for x in (-7, 0, 6): [b.lamp(x, y, t, 0.6, 1.2, "nueces0", 1500, 9) for y in (2.4, 9.6)]
for x, y in ((2.4, -11.5), (-7.6, -11.5), (-15.4, -10.5), (14, -10.5), (-15.4, 4)): b.lamp(x, y, t, 0.6, 1.2, "nueces0", 1400, 9)
switchback(h, "stair", -14.4, 9.8, G, U, 0, (0, -1)); w = wells[0]; IRON = {"top": "steel#4a4c50@0.2", "bars": "steel#4a4c50@0.2", "steel": True}
for j, x in enumerate((w[0] - 0.05, w[2] + 0.05)): b.rail(f"well{j}", (x, w[1]), (x, w[3]), U, 1, 1.05, IRON)
b.rail("well2", (w[0], w[1] - 0.05), (w[2], w[1] - 0.05), U, 1, 1.05, IRON)
z, t = U, ROOF - 0.3
P("u.n", (-19.4, -2.6), (19.6, -2.6), z, t, 1, [D(4.0), D(12.0, "shut"), D(20.0), D(30.0), D(36.0, "shut")]); P("u.s", (-10.0, 0.2), (19.6, 0.2), z, t, 1, [D(4.0), D(12.0), D(22.0, "shut"), D(27.0)]); P("u.w", (-10.0, 0.2), (-10.0, 15.0), z, t, 1, [gap(10.8, 2.0)])
for x in (-8.0, 3.0, 12.0): P(f"u.a{x}", (x, -14.2), (x, -2.6), z, t, 1, [D(5.0, None)])
for x in (0.0, 10.0): P(f"u.b{x}", (x, 0.2), (x, 15.6), z, t, 1, [D(9.0, None)])
for i, (x, y) in enumerate(((-13.6, -8.6), (-3.0, -8.4), (7.4, -8.4), (15.8, -8.6), (-5.0, 7.4), (5.0, 7.4))): b.solid(f"u.desk{i}", x - 0.8, y - 0.4, x + 0.8, y + 0.4, z, z + 0.75, 1, WOOD, top="planks#94704a@0.1"); b.chair(x, y + 0.8, z, 0.0); b.shelf(f"u.shelf{i}", x - 1.3, (-3.15 if y < 0 else 0.35), x + 0.9, (-2.75 if y < 0 else 0.75), z, 2.1, 1, face=(0, -1 if y < 0 else 1), seed=i + 20); b.lamp(x, y, t, circuit="nueces1", candela=1200, light=i % 2 == 0)
for x in range(-17, 20, 7): b.lamp(x, -1.2, t, 1.2, 0.6, "nueces1", 900, 8)

# ---- The occupation: set `occupied`.
from heraldry import hang, sandbags, standard  # noqa: E402

for i, x in enumerate((-6.6, 6.6)): hang(kit, f"occ.north{i}", (x, -17.3, 7.6), 2.0, 4.6, math.pi, min((p for p in kit.panels if p.name.startswith("A.e9.1.") and p.kind == "wall"), key=lambda p: abs(p.center[0] - x)).name, 1, seed=i)
sandbags(s, -2.0, -20.6, G, 0.0, 2.8); sandbags(s, -25.2, -6.0, G, math.pi / 2, 3.0, 3); standard(kit, s, (0.4, -21.6, G), 4.0, "occupied", ground=True); standard(kit, s, (-4.4, -21.6, G), 4.0, "occupied", ground=True)
kit.place("Occupation: set `occupied`", "Post on the north steps", (-2.0, -19.4, G), "sandbags, standards, two banners on the bay")

def cut(x0, y0, x1, y1, z): return {"outline": [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], "top": round(kit.info["origin"][1] + z, 2)}
info = json.loads((HERE / "hero.json").read_text()); info.update(clear=[[[-26.4,-23], [5.7,-23], [5.7,-14.4], [-26.4,-14.4]], [[-26.4,-17.4], [-19.7,-17.4], [-19.7,9.4], [-26.4,9.4]], [[5.5,-21.6], [24.1,-21.6], [24.1,-14.4], [5.5,-14.4]], [[5.7,-24.5], [10.3,-24.5], [10.3,-21.2], [5.7,-21.2]]],
    cuts=[cut(-19.9, -17.2, 20.1, 17.4, G - 0.5), cut(-26.0, -22.6, 24.0, -14.6, G - 0.3), cut(-26.0, -17.2, -19.9, 9.0, G - 0.3)]); (HERE / "hero.json").write_text(json.dumps(info, indent=1) + "\n")
for n, q, note in (("West porch", (18.0, -16.2, G), "main door"), ("North terrace", (-6, -19.6, G), "above Bobcat Trail"), ("East terrace", (-23, -4, G), "2 to 3 m above the walk"), ("Lobby", (2.2, -11.5, G), "north door"), ("Corridor", (-4, -4.0, G), ""), ("Testing lab", (-9.9, 2.4, G), "four rows of screened desks"), ("Classroom 104", (14, 0, G), ""), ("Stair, foot", (-13.6, 10.6, G), "")): kit.place("Nueces, ground floor", n, q, note)
for n, q in (("Corridor", (5, -1.2, U)), ("Stair, head", (-15.0, 11.0, U)), ("Office, north", (-3, -6.2, U))): kit.place("Nueces, second floor", n, q)
import rooms  # noqa: E402  last: everything above keeps its name and place (places.test.ts)

rooms.build(h, G, U, ROOF)
h.finish()
