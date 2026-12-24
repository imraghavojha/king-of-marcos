"""Brazos, 1951. python3 tools/city/heroes/quad-brazos/model.py

x points west, y south; the raised court opens east, to the walk below Education. Outline, eaves and ridges are surveyed. The south-east
gable with its balcony, the court stairs and the door behind them follow photos of November 2021. West and north fronts and rooms are guessed.
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
[sys.path.insert(0, str(HERE.parent / d)) for d in ("landmark-commons", "quad-kit")]; sys.path.append(str(HERE))
from halls import Hall, gable_wall, switchback, tiled, well  # noqa: E402
from street import BLACK  # noqa: E402

STONE, TRIM, BASE, DARK, OXIDE, PLASTER = "ashlar#b2a78e@0.6", "stucco#cbbd9e@0.45", "ashlar#a3967c@0.65", "paint#26282a@0.2", "planks#5d3a33@0.35", "stucco#c9b98f@0.5"
L, U, TOP, COURT = -1.7, 1.8, 5.2, 0.75
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
steel = dict(w=1.5, h=1.6, sill=0.95, cols=3, rows=4, frame=DARK, deep=0.2, trim=TRIM, ring=0.12, proud=0.02, shelf=TRIM)
small = {**steel, "w": 1.3, "h": 1.1, "sill": 1.3, "rows": 2}
leaf = dict(door=True, solid=OXIDE, frame=OXIDE, deep=0.18, trim=TRIM, ring=0.12, proud=0.02, build="woodDoor")
arch = dict(w=1.3, h=2.3, sill=0.4, cols=2, rows=3, round=True, frame=DARK, deep=0.24)

def style(e, k, i, n, s0, s1):
    if e == 0: return None if k == 0 else dict(leaf, at=6.4, w=1.05, h=2.2, cols=1, rows=1) if i == 1 else dict(steel)
    if e == 1: return dict(steel) if k else None
    if e == 2: return None if k == 0 else dict(leaf, open="leaf", w=1.7, h=2.5, cols=2, rows=1, solid="planks#3a2420@0.3", frame="paint#241b18@0.3") if i == 1 else dict(arch)
    if e == 3: return dict(steel) if k else None
    if e == 4: return (dict(small, at=2.8), dict(leaf, open="leaf", at=6.9, w=1.9, h=2.25, cols=2, rows=1), dict(small, at=10.6))[i] if k == 0 else (None, dict(steel, at=5.3), dict(leaf, at=9.0, w=1.05, h=2.2, cols=1, rows=1))[i]
    if e == 5: return None if i == 4 else dict(small) if k == 0 and i % 2 == 0 else dict(steel) if k else None
    if e == 6: return dict(leaf, at=16.6, w=1.7, h=2.4, cols=2, rows=1) if k and s0 <= 16.6 < s1 else dict(steel) if k else None
    return dict(steel) if k else None
stairs = well(7.6, 13.0, L, U, (0, -1))
A = h.block("A", [(-11.6, -16.4), (-11.6, -3.6), (-4.6, -3.6), (-4.6, 3.0), (-11.3, 3.0), (-11.3, 15.4), (11.4, 15.4), (11.4, -16.4)], [L, U], TOP, STONE, -3.0, pitch=3.8, thick=0.5, build="limestone", parapet=0.2, coping=None, holes={1: [stairs]}, plinth=BASE,
            over="woodFloor#8a623f@0.2", under="paint#ddd5c2@0.15", style=lambda e, k, i, n, s0, s1: style(e, k, i, n, s0, s1))

# ---- Low tile roofs: one ridge north to south, two wings running into it from the east.
E0, RW, RX = 5.5, 7.2, 4.9; sw, se = (RW - E0) / 6.5, (RW - E0) / 9.5; o = 0.5
def z_east(x): return RW - se * (RX - x)
sheet = lambda name, *c: tiled(kit, name, list(c), 2, "clayTile#a9563b@0.45", step=(4.0, 3.6))
n_, S_ = -16.4 - o, 15.4 + o
sheet("roof.w", (RX, n_, RW), (RX, S_, RW), (11.4 + o, S_, E0 - o * sw), (11.4 + o, n_, E0 - o * sw))
for name, mid, half in (("s", 9.2, 6.2), ("n", -10.0, 6.4)):
    ridge = 6.85; k = (ridge - E0) / half; xv = RX - (RW - ridge) / se; e = half + o; ze = ridge - k * e; xe = RX - (RW - ze) / se; end = -11.45 - o
    sheet(f"roof.{name}a", (end, mid, ridge), (xv, mid, ridge), (xe, mid + e, ze), (end, mid + e, ze)); sheet(f"roof.{name}b", (end, mid, ridge), (xv, mid, ridge), (xe, mid - e, ze), (end, mid - e, ze))
    d = 1 if name == "s" else -1; edge = S_ if d > 0 else n_
    sheet(f"roof.t{name}", (xv, mid, ridge), (xv, edge, ridge), (xe, edge, z_east(xe)))
    sheet(f"roof.r{name}", (xv, mid, ridge), (xv, edge, ridge), (RX, edge, RW), (RX, mid, RW)); f = A.facades[0 if name == "n" else 4]
    gable_wall(kit, f, f"gable.{name}", 0, f.length, TOP + 0.2, ridge - 0.12, 2, STONE, thick=0.5, build="limestone", coping=None, at=f.length / 2)
xe = RX - (RW - 5.4) / se
sheet("roof.m", (xv, 9.2, 6.85), (xv, -10.0, 6.85), (-5.15, -3.1, z_east(-5.15)), (-5.15, 2.5, z_east(-5.15))); sheet("roof.rm", (xv, 9.2, 6.85), (xv, -10.0, 6.85), (RX, -10.0, RW), (RX, 9.2, RW))
for e, at in ((5, 16.2), (7, 6.5)): gable_wall(kit, A.facades[e], f"gable.{e}", 6.8 if e == 5 else 0, A.facades[e].length if e == 5 else 16.0, TOP + 0.2, RW - 0.12, 2, STONE, thick=0.5, build="limestone", coping=None, at=at)
for i, (f, u) in enumerate(((A.facades[4], 6.2), (A.facades[0], 6.4))):  # louvred vent high in each east gable
    q = next(p for p in kit.panels if p.name == f"gable.{'s' if i == 0 else 'n'}.m"); m = f.mesh(q); ring = [(u + 0.34 * math.cos(math.pi * j / 9), 5.95 + 0.34 * math.sin(math.pi * j / 9)) for j in range(10)]
    m.upright(ring, 0.015, "paint#5b4a3a@0.4"); [m.box((u - 0.3 + j * 0.02, 0.015, 5.97 + j * 0.07), (u + 0.3 - j * 0.02, 0.05, 5.99 + j * 0.07), TRIM, "y-") for j in range(4)]
for x0, y0, x1, y1 in ((-11.6, -16.9, -4.6, -16.35), (-11.3, 15.35, -4.6, 15.9), (11.35, -16.4, 11.9, 15.4)):  # dark rafter ends under the eaves
    along = x1 - x0 > y1 - y0; n = round((x1 - x0 if along else y1 - y0) / 0.8)
    for i in range(n + 1):
        x, y = (x0 + (x1 - x0) * i / n, (y0 + y1) / 2) if along else ((x0 + x1) / 2, y0 + (y1 - y0) * i / n); q = min((p for p in kit.panels if p.name.startswith("A.e") and p.name.split(".")[2] == "1" and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], (x, y)))
        m = q.mesh((x, y, 5.2), tag="rafters") if q.yaw == 0 else None
        if m: m.box((-0.05, -0.28, 0), (0.05, 0.28, 0.14), "planks#4a3426@0.4")

# ---- The balcony of the south-east gable: a thin slab on curved timber brackets, pipe rail, stone stair down toward the court.
def balcony(tag, y0, y1, x, feet):
    posts = []
    for i in range(feet):
        y = y0 + 0.35 + (y1 - y0 - 0.7) * i / (feet - 1)
        p = kit.panel(f"{tag}.bracket{i}", "column", "woodPost", (x - 0.45, y, U - 0.45), 0, 0, (0.9, 0.5, 0.16), 0, supports=min((q for q in kit.panels if q.name.startswith("A.e4.0" if tag == "balS" else "A.e0.0") and q.kind == "wall"), key=lambda q: abs(q.center[1] - y)).name); posts.append(p.name)
        m = p.mesh((x, y, U - 0.2)); curve = [(-0.9 * j / 6, -0.5 + 0.38 * math.sin(math.pi / 2 * j / 6)) for j in range(7)]
        for (a, c), (d, e) in zip(curve, curve[1:]):
            for v in (-0.08, 0.08): m.face([(a, v, c), (d, v, e), (d, v, 0), (a, v, 0)], "planks#4a3426@0.4", (0, v, 0))
            m.quad((a, -0.08, c), (d, -0.08, e), (d, 0.08, e), (a, 0.08, c), "planks#4a3426@0.4", (0, 0, -1))
    n = max(2, round((y1 - y0) / 3.5))
    for i in range(n):
        a, c = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        kit.slab(f"{tag}.{i}", x - 1.25, a, x, c, U, 0.2, "slab", 1, "concrete#b5ab95@0.5", PLASTER, edge=PLASTER, inside=False, supports=",".join(q for q in posts if a - 0.2 <= next(p for p in kit.panels if p.name == q).center[1] <= c + 0.2)); s.pipe_rail((x - 1.2, a, U), (x - 1.2, c, U), posts=0.8, high=0.95, picket=True)
balcony("balS", 6.2, 14.2, -11.3, 6); s.pipe_rail((-12.5, 14.2, U), (-11.35, 14.2, U), posts=1.1, high=0.95, picket=True)
s.steps((-11.95, 2.8, -0.8), (-11.95, 6.2, U), 1.15, 15, tread="concrete#b5ab95@0.5", riser=PLASTER, deep=0.4); s.pipe_rail((-12.5, 2.85, -0.76), (-12.5, 6.2, U), posts=0.8, high=0.95, picket=True)
balcony("balN", -14.8, -6.4, -11.6, 6); s.pipe_rail((-12.8, -14.8, U), (-11.65, -14.8, U), posts=1.1, high=0.95, picket=True); s.pipe_rail((-12.8, -6.4, U), (-11.65, -6.4, U), posts=1.1, high=0.95, picket=True)

# ---- The court: two flights up from the walk between stone cheeks, a paved level, and the last steps to the old front door.
PAVE, STEP = "concrete#b3a78e@0.5", "concrete#a99e88@0.55"
s.pad(-11.6, -3.6, -4.6, 3.0, COURT, 0.8, PAVE, BASE, cut=3.5); s.pad(-14.7, -1.9, -13.1, 1.9, -0.02, 0.8, PAVE, BASE); 
s.steps((-15.5, 0, -0.44), (-14.7, 0, -0.02), 3.0, 3, tread=STEP); s.steps((-13.1, 0, -0.02), (-11.6, 0, COURT), 3.0, 5, tread=STEP); s.steps((-7.5, -0.3, COURT), (-5.9, -0.3, U), 2.6, 6, tread=STEP); s.pad(-5.9, -1.7, -4.6, 1.1, U, 1.0, PAVE, BASE)
for y in (-1.85, 1.85):
    s.wall([(-15.7, y), (-13.1, y)], -1.6, [0.1, 0.45], 0.42, STONE, TRIM); s.block(-16.2, y - 0.35, -15.5, y + 0.35, -1.5, 0.45, STONE, TRIM, build="limestone"); s.wall([(-13.1, y), (-11.6, y)], -0.8, [0.45, 1.25], 0.42, STONE, TRIM); s.pipe_rail((-15.5, y * 0.78, -0.42), (-14.7, y * 0.78, 0.0), high=0.9); s.pipe_rail((-13.0, y * 0.78, 0.0), (-11.6, y * 0.78, COURT), high=0.9)
s.planter(-11.2, -3.45, -7.7, -2.1, COURT, 0.4, STONE, TRIM, seed=4); s.planter(-11.0, 1.7, -7.7, 2.9, COURT, 0.4, STONE, TRIM, seed=9); s.bench(-9.6, -1.75, COURT, math.pi)
# West door under a small tiled hood; the chimney of the south gable.
hood = kit.slab("hood", 11.4, -2.4, 12.7, 0.2, 4.75, 0.12, "slab", 2, None, "planks#5a4030@0.3", kind="roof", edge="planks#5a4030@0.3", inside=False, supports=",".join(p.name for p in kit.panels if p.name.startswith("A.e6.1.") and abs(p.center[1] + 1.2) < 2.6 and p.kind == "wall"))
for p in tiled(kit, "hood.t", [(11.45, -2.6, 5.12), (11.45, 0.4, 5.12), (12.95, 0.4, 4.78), (12.95, -2.6, 4.78)], 3, "clayTile#a9563b@0.45"): p.props["supports"] = "hood"
s.steps((13.6, -1.2, U - 0.5), (12.9, -1.2, U - 0.02), 2.4, 3, tread=STEP); s.pad(11.4, -2.6, 12.9, 0.2, U - 0.02, 1.0, PAVE, BASE)
for k, (z0, z1) in enumerate(((-3.0, 1.8), (1.8, 5.2), (5.2, 8.1))):
    p = kit.panel(f"chimney.{k}", "column", "limestone", (4.95, 16.1, (z0 + z1) / 2), 0, 0, (2.4 if k < 2 else 1.5, z1 - z0, 1.35), k); w = 1.2 if k < 2 else 0.75; m = p.mesh((4.95, 16.1, 0)); m.box((-w, -0.68, z0), (w, 0.68, z1), STONE, "z-")
    if k == 2: m.box((-w - 0.1, -0.78, z1 - 0.18), (w + 0.1, 0.78, z1), TRIM)
s.totem(-27.2, -5.5, -0.95, math.pi / 2 - 0.35, "BRAZOS", ("CENTER FOR THE STUDY OF THE SOUTHWEST", "CENTER FOR TEXAS MUSIC HISTORY", "CENTER FOR P-16 INITIATIVES")); s.lamp(-21.0, 2.6, -0.95); s.bench(-24.4, -4.2, -0.95, math.pi - 0.2); s.bin(-23.0, -4.0, -0.95)

# ---- Rooms: the old hall behind the court door, a corridor, a library in the north wing, a music room in the south one.
P = b.partition; D = lambda at, leaf="open", **k: {"at": at, "wide": 1.0, "high": 2.15, "leaf": leaf, "panels": "six", **k}; gap = lambda at, w=1.9: {"at": at, "wide": w, "high": 2.35, "leaf": None, "round": False}
z, t = U, TOP - 0.3; WOOD = "planks#6a4529@0.15"
P("hall.n", (-4.1, -3.4), (1.6, -3.4), z, t, 1, [D(2.8)]); P("hall.s", (-4.1, 3.2), (1.6, 3.2), z, t, 1, [D(2.8)]); P("cor.e1", (1.6, -15.9), (1.6, -3.4), z, t, 1, [gap(8.0, 1.8)]); P("cor.e2", (1.6, 3.2), (1.6, 14.9), z, t, 1, [D(3.0)]); P("cor.e", (1.6, -3.4), (1.6, 3.2), z, t, 1, [gap(3.3, 2.4)])
P("cor.w", (4.2, -15.9), (4.2, 14.9), z, t, 1, [D(3.0), D(9.0), gap(14.7, 2.0), D(20.6), gap(29.6, 1.6)]); P("w.a", (4.2, -10.0), (10.9, -10.0), z, t, 1, []); P("w.b", (4.2, -4.0), (10.9, -4.0), z, t, 1, []); P("w.c", (4.2, 1.6), (10.9, 1.6), z, t, 1, []); P("w.d", (4.2, 7.6), (10.9, 7.6), z, t, 1, [])
for i, (x0, x1) in enumerate(((-10.6, -7.6), (-6.8, -4.4))): b.shelf(f"lib{i}", x0, -15.85, x1, -15.45, z, 2.3, 1, face=(0, 1), seed=i + 2)
for i in range(3): b.shelf(f"lib.row{i}", -9.8 + i * 3.4, -13.4, -9.4 + i * 3.4, -9.6, z, 2.0, 1, face=(1, 0), seed=i + 31)
b.table(-6.4, -6.2, z, 2.6, 1.2, top="planks#8a5f3a@0.15"); [b.chair(-6.4 + u, -6.2 + v, z, r, seat="planks#7b5334@0.2") for u, v, r in ((-0.7, 0.95, 0), (0.6, 0.95, 0), (-0.6, -0.95, math.pi), (0.7, -0.95, math.pi))]
b.solid("hall.table", -0.4, 1.9, 1.2, 2.7, z, z + 0.8, 1, WOOD, top=WOOD); b.solid("hall.case", -3.7, -3.15, -1.6, -2.6, z, z + 1.0, 1, WOOD, top="paint#a9bcc0@0.05")
f = b.on(-2, 5, z)
for i, x in enumerate((-7.5, -3.7, 0.1)):  # framed concert bills between the windows
    c = ("paint#a8442f@0.15", "paint#c99a3f@0.15", "paint#35566b@0.15", "paint#e2d6b8@0.15", "paint#5d2b33@0.15", "paint#6f7a48@0.15")[i]; g = b.on(x, 14.0, z)
    g.box((x - 0.42, 14.86, z + 1.0), (x + 0.42, 14.9, z + 2.2), "paint#1d1a17@0.1", "y+"); g.face([(x - 0.37, 14.855, z + 1.05), (x + 0.37, 14.855, z + 1.05), (x + 0.37, 14.855, z + 2.15), (x - 0.37, 14.855, z + 2.15)], c, (0, -1, 0)); [g.box((x - 0.28, 14.85, z + 1.2 + j * 0.14), (x - 0.28 + 0.3 + (j * 3 + i) % 3 * 0.12, 14.855, z + 1.25 + j * 0.14), "paint#efe6cf@0.1", "y+") for j in range(4)]
for r in range(4):
    for i in range(6): b.chair(-9.6 + r * 1.15, 5.6 + i * 1.1, z, -math.pi / 2, seat="paint#5b2230@0.2")
b.solid("music.stage", -3.4, 5.2, 1.4, 12.8, z, z + 0.28, 1, WOOD, top="woodFloor#7d5a38@0.2")
def piano(m, w, d, hh):
    q, wood = -hh / 2, "planks#3a2218@0.08"; m.box((-w / 2, 0.02, q), (w / 2, d / 2, hh / 2), wood, "z-"); m.box((-w / 2 - 0.03, 0.0, hh / 2 - 0.03), (w / 2 + 0.03, d / 2, hh / 2), wood); m.box((-w / 2, -d / 2, q + 0.62), (w / 2, 0.02, q + 0.70), wood); m.box((-w / 2, -d / 2 + 0.02, q + 0.56), (w / 2, 0.02, q + 0.62), wood, "z+")
    for u in (-w / 2 + 0.05, w / 2 - 0.05): m.box((u - 0.05, -d / 2 + 0.02, q), (u + 0.05, 0.02, q + 0.85), wood, "z-")
    m.box((-w / 2 + 0.12, -d / 2 + 0.05, q + 0.70), (w / 2 - 0.12, -d / 2 + 0.20, q + 0.722), "paint#ece7d8@0.05", "z-")
    for i in range(35):
        if i % 7 not in (2, 6): u = -w / 2 + 0.12 + (w - 0.24) * (i + 1) / 36; m.box((u - 0.007, -d / 2 + 0.11, q + 0.722), (u + 0.007, -d / 2 + 0.20, q + 0.735), "paint#17151a@0.05", "z-")
    m.box((-0.35, -0.02, q + 0.86), (0.35, 0.02, q + 1.12), "paint#e9e2d0@0.1", "y+")
b.solid("music.piano", -1.6, 5.4, -0.1, 6.0, z + 0.28, z + 1.5, 1, "planks#3a2218@0.08", fill=piano, yaw=math.pi); b.solid("music.bench", -1.25, 6.35, -0.45, 6.7, z + 0.28, z + 0.76, 1, WOOD, top="canvas#2b2723@0.1")
b.poster(1.52, 0.4 - 2.6, z, (-1, 0), ("BRAZOS HALL",), ("CLOSED FOR WINTER", "BACK ON JANUARY 4")); b.cork(-2.2, 3.12, z, (0, -1), 1.6, 1.0, 14); b.clock(1.52, 2.4, z, (-1, 0), 2.5); b.cork(4.12, 1.0, z, (-1, 0), 1.8, 1.0, 21); b.waste(1.2, -3.0, z); b.waste(-3.8, 14.2, z)
b.classroom("b105", 4.4, -15.8, 10.8, -10.1, z, 1, "y-", rows=3, wide=5, circuit="brazos1", ceiling=t)
for i, (x, y) in enumerate(((7.6, -7.0), (7.6, 4.6))): b.solid(f"desk{i}", x - 0.8, y - 0.4, x + 0.8, y + 0.4, z, z + 0.76, 1, WOOD, top="planks#94704a@0.1"); b.chair(x, y + 0.8, z, 0.0); b.shelf(f"shelf{i}", 4.4, y - 2.0, 4.75, y - 0.4, z, 2.1, 1, face=(1, 0), seed=i + 50); b.lamp(x, y, t, circuit="brazos1", candela=1100)
for x, y in ((-1.4, 0), (-7.4, -12), (-3.0, -7.2), (-8, 9), (-1.5, 9), (2.9, -12), (2.9, -1), (2.9, 9), (7.6, 11.4)): b.lamp(x, y, t, circuit="brazos1", candela=1200, radius=8)
IRON = {"top": WOOD, "bars": "paint#2b2723@0.1", "steel": True}; switchback(h, "stair", 7.6, 13.0, L, U, 0, (0, -1), side=WOOD, tread="planks#7b5a3c@0.2"); b.rail("well.a", (stairs[0] - 0.05, stairs[1]), (stairs[0] - 0.05, stairs[3]), U, 1, 1.0, IRON); b.rail("well.c", (stairs[2] + 0.05, stairs[1]), (stairs[2] + 0.05, stairs[3]), U, 1, 1.0, IRON)
z, t = L, U - 0.3
P("low.n", (-10.8, 3.4), (9.6, 3.4), z, t, 0, [D(8.0, "shut")]); P("low.w", (9.6, 3.4), (9.6, 14.9), z, t, 0, []); P("low.a", (-2.0, 3.4), (-2.0, 14.9), z, t, 0, [gap(6.6, 1.8)]); P("low.b", (5.4, 3.4), (5.4, 14.9), z, t, 0, [D(9.9, None)])
b.table(-6.6, 11.6, z, 2.4, 1.1); [b.chair(-6.6 + u, 11.6 + v, z, r) for u, v, r in ((-0.6, 0.9, 0), (0.5, 0.9, 0), (0, -0.9, math.pi))]; b.shelf("low.s0", -2.45, 4.0, -2.1, 7.6, z, 2.2, 0, face=(-1, 0), seed=77); b.shelf("low.s1", -10.2, 3.5, -5.0, 3.85, z, 2.2, 0, face=(0, 1), seed=78)
for i in range(3): b.solid(f"low.crate{i}", -1.2 + i * 1.5, 13.4, -0.1 + i * 1.5, 14.4, z, z + (0.9, 1.3, 0.7)[i], 0, "planks#8a6a44@0.35")
for x, y in ((-6.6, 8), (1.6, 9), (7.4, 14)): b.lamp(x, y, t, circuit="brazos0", candela=1200, radius=8)

# ---- The occupation: set `occupied`.
from heraldry import hang, sandbags, standard  # noqa: E402

hang(kit, "occ.gable", (-11.42, 10.15, 5.0), 1.3, 2.6, math.pi / 2, "A.e4.1.1", 1, seed=3); sandbags(s, -10.2, -1.0, COURT, math.pi / 2, 2.6, 3); standard(kit, s, (-8.1, -3.0, COURT + 0.4), 3.8, "occupied", ground=True)
kit.place("Occupation: set `occupied`", "Post at the head of the court stairs", (-9.2, 0.6, COURT), "sandbags, a standard, a banner on the gable")

def cut(x0, y0, x1, y1, z): return {"outline": [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], "top": round(kit.info["origin"][1] + z, 2)}
info = json.loads((HERE / "hero.json").read_text()); info.update(storeys=2, clear=[[[-16.4,-2.3], [-11.5,-2.3], [-11.5,2.3], [-16.4,2.3]], [[-11.7,-3.7], [-4.5,-3.7], [-4.5,3.1], [-11.7,3.1]], [[-13.1,3.1], [-11.2,3.1], [-11.2,15.6], [-13.1,15.6]], [[-13.2,-15], [-11.4,-15], [-11.4,-6.2], [-13.2,-6.2]], [[11.2,-2.8], [13.8,-2.8], [13.8,0.4], [11.2,0.4]]],
    cuts=[cut(-11.6, -16.4, 11.4, 3.2, U - 0.5), cut(-11.6, 3.0, 11.4, 15.4, L - 0.45), cut(-17.2, -3.6, -4.6, 3.0, COURT - 0.4), cut(-15.4, -2.2, -13.0, 2.2, -0.5)]); (HERE / "hero.json").write_text(json.dumps(info, indent=1) + "\n")
for n, q, note in (("Court", (-9.0, 0.2, COURT), "2 m above the walk"), ("Old front door", (-5.2, -0.3, U), "up the last steps of the court"), ("Hall", (-1.5, 0, U), ""), ("Library, north wing", (-4.4, -9.0, U), ""), ("Music room, south wing", (-9.8, 9, U), ""), ("Balcony, south-east gable", (-12.0, 10, U), "stairs at its north end"), ("Corridor", (2.9, 6, U), ""), ("West door", (10.6, -1.2, U), "from the service yard"), ("Archive, lower floor", (-8.8, 9.4, L), "double doors under the balcony"), ("Stair, foot", (8.4, 13.8, L), "")): kit.place("Brazos", n, q, note)
import rooms  # noqa: E402  last: everything above keeps its name and place (places.test.ts)

rooms.build(h, L, U, TOP)
h.finish()
