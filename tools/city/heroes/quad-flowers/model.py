"""Flowers Hall. python3 tools/city/heroes/quad-flowers/model.py

y points south, downhill, so the Quad front is on the -y side. Two storeys of cream stucco over a half-sunk one, a tall
gable with one round arch, and a low tiled wing toward the Bobcat Trail. Roofs follow the lidar. Rooms are guessed.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE.parent / "quad-evans")]
from kit import Facade  # noqa: E402
from halls import Hall, switchback, well  # noqa: E402
from statues import student  # noqa: E402
from roofs import downpipes, giant_arch, ridge_roof, tiled  # noqa: E402
import stock  # noqa: E402  (furniture for the three old buildings, in quad-evans)

CREAM, TRIM, BASE = "stucco#e6decb@0.3", "stucco#ece3cf@0.25", "stucco#d3c7ad@0.45"
W, L0, L1, L2, EAVE, RIDGE = -3.4, 0.4, 4.4, 9.2, 14.0, 16.9
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; stock.only_desks(b)
big = dict(w=2.0, h=1.75, sill=1.25, cols=2, rows=2, trim=TRIM, ring=0.16, proud=0.05, deep=0.16); ribbon = dict(w=2.5, h=0.85, sill=2.45, cols=3, rows=1, trim=TRIM, ring=0.10, proud=0.04, deep=0.18)
glass = dict(w=1.9, h=2.4, door=True, cols=2, rows=1)

def style(south, doors=()):
    def pick(e, k, i, n, s0, s1):
        for de, at in doors:
            if e == de and k == 0 and s0 <= at < s1: return {**glass, "at": at}
        if n < 3 and k == 0: return None
        return ({**ribbon} if k == 0 else big) if i % 3 != 2 or n < 6 else dict(big, w=0.95, cols=1) if k else None
    return pick
wells = [well(-0.7, -5.65, L0, L1, (0, 1)), well(-0.7, -5.65, L1, L2, (0, 1))]; w2 = [well(36.0, -5.65, L0, L1, (0, 1)), well(36.0, -5.65, L1, L2, (0, 1))]
# The hill buries the east half's lowest storey, so rooms down there exist only in the middle and west.
E = h.block("E", [(-44.1, 2.5), (-8.1, 2.5), (-8.1, -18.4), (-44.1, -18.4)], [L1, L2], EAVE, CREAM, -0.6, pitch=3.6, first=1, parapet=0.05, coping=None, rooftop=None, skip={1: 99}, plinth=BASE, build="brick", style=lambda e, k, i, n, s0, s1: style(0)(e, k + 1, i, n, s0, s1))
C = h.block("C", [(-8.1, 8.2), (6.7, 8.2), (6.7, -20.6), (-8.1, -20.6)], [L0, L1, L2], EAVE, CREAM, -3.6, pitch=3.7, parapet=0.05, coping=None, rooftop=None, plinth=BASE, build="brick",
            wells=[wells[1]], skip={0: 4.4, 1: 14.0, 2: 99}, only={3: [0]}, holes={0: [(-8.1, 3.2, 6.7, 8.2)], 2: [(-7.7, -20.0, 6.3, -9.0)]}, style=lambda e, k, i, n, s0, s1: {**big, "w": 1.6} if e == 0 and k == 2 else None)
V = h.block("V", [(6.7, 3.6), (42.3, 3.6), (42.3, -17.3), (6.7, -17.3)], [L0, L1, L2], EAVE, CREAM, -1.2, pitch=3.6, parapet=0.05, coping=None, rooftop=None, wells=[w2[1]], skip={3: 99}, plinth=BASE, build="brick", style=style(1, [(1, 14.2)]))
f = C.facades[2]  # runs along the front from +x to -x
giant_arch(kit, f, "arch", 7.4, L1, 10.6, 3.05, 17.4, 1, CREAM, apex=19.3, low=-1.0)
K = h.block("K", [(-24.5, 21.0), (22.6, 21.0), (22.6, 3.6), (6.7, 3.6), (6.7, 2.5), (-24.5, 2.5)], [W], 1.0, CREAM, -5.0, pitch=4.3, parapet=0.0, coping=None, rooftop=None, plinth=BASE, build="brick", skip={3: 99, 4: 99},
            style=lambda e, k, i, n, s0, s1: dict(w=2.7, h=3.1, round=True, open=True, trim=TRIM, ring=0.2) if e == 0 and i in (3, 5, 7) else dict(w=2.7, h=3.1, round=True, cols=4, rows=3, trim=TRIM, ring=0.2, sill=0.0) if e == 0 else dict(w=1.8, h=1.6, sill=1.5, cols=2, rows=2, trim=TRIM, ring=0.12) if e in (1, 5) and i > n // 2 else None)
# The entrance bay stands 2 m proud of the wings; these are its sides.
for tag, a, c in (("w", (-8.1, -20.6), (-8.1, -18.4)), ("e", (6.7, -17.3), (6.7, -20.6))):
    side = Facade(kit, f"bay.{tag}", a, c, 1 if tag == "w" else -1, -1 if tag == "w" else 1)
    for k, (z0, z1) in enumerate(((-1.0, L1), (L1, L2), (L2, EAVE))):
        p = side.panel(f"bay.{tag}{k}", 0, side.length, z0, z1, "brick", 0.4, k); side.mesh(p).upright([(0, z0), (side.length, z0), (side.length, z1), (0, z1)], 0, CREAM); side.mesh(p, True).upright([(-0.4, z0), (side.length + 0.4, z0), (side.length + 0.4, z1), (-0.4, z1)], -0.4, "paint#e6e1d4@0.12", -1)
        for s_, n_ in ((-0.4, -1), (side.length + 0.4, 1)): side.mesh(p, True).quad((s_, 0, z0), (s_, -0.4, z0), (s_, -0.4, z1), (s_, 0, z1), "paint#e6e1d4@0.12", (n_, 0, 0))
# Roofs. Tile everywhere, with the tall cross gable over the entrance.
ridge_roof(kit, "roof.E", -44.7, -8.1, -18.4, 2.5, 0, 0, EAVE, EAVE, -7.9, RIDGE, 3); ridge_roof(kit, "roof.V", 6.7, 42.9, -17.3, 3.6, 0, 0, EAVE, EAVE, -6.9, RIDGE, 3)
for k in (-1, 1): tiled(kit, f"roof.C{k}", [(-0.7, -20.9, 19.35), (-0.7, 8.4, 19.35), (-0.7 + k * 7.85, 8.4, 17.25), (-0.7 + k * 7.85, -20.9, 17.25)], 4)
from halls import gable_wall  # noqa: E402
gable_wall(kit, C.facades[0], "gableS", 0, 14.8, EAVE + 0.05, 19.3, 3, CREAM); [gable_wall(kit, q, f"gable{q.name}", 0, q.length, EAVE + 0.05, RIDGE, 3, CREAM, at=a) for q, a in ((E.facades[3], 10.5), (V.facades[1], 10.5))]
for q, x in ((C.facades[1], 6.7), (C.facades[3], -8.1)):  # walls of the cross gable above the wings
    n = 8
    for i in range(n):
        s0, s1 = q.length * i / n, q.length * (i + 1) / n; p = q.panel(f"{q.name}.up{i}", s0, s1, EAVE, 17.4, "brick", 0.4, 3); q.mesh(p).upright([(s0, EAVE), (s1, EAVE), (s1, 17.4), (s0, 17.4)], 0, CREAM); q.mesh(p).upright([(s0, EAVE), (s1, EAVE), (s1, 17.4), (s0, 17.4)], -0.4, CREAM, -1)
sheet = [(-24.9, 3.2, 6.2), (23.0, 3.2, 6.2), (23.0, 21.6, 0.75), (-24.9, 21.6, 0.75)]; tiled(kit, "roof.K", sheet, 1, step=(4.4, 3.8))
for q in (K.facades[1], K.facades[5]):  # the wedge above the wing's side walls
    a = K.facades.index(q) == 1; pts = [(0, 1.0), (q.length, 1.0), (q.length, 6.1)] if a else [(0, 1.0), (q.length, 1.0), (0, 6.1)]
    p = q.panel(f"{q.name}.wedge", 0, q.length, 1.0, 6.1, "brick", 0.4, 1, outline=[v for u, z in pts for v in (u - q.length / 2, z - 3.55)]); q.mesh(p).upright(pts, 0, CREAM); q.mesh(p).upright(pts, -0.4, CREAM, -1)
for q, at in ((V.facades[2], (12.0, 24.0)), (V.facades[0], (12.0, 24.0)), (E.facades[0], (12.0, 24.0))):
    downpipes(q, at, 0.5, 13.4, kit)
# Front steps, cheek walls, sign.
s.pad(-5.6, -22.6, 4.2, -20.6, L1 - 0.02, 1.8); s.steps((-0.7, -25.9, 2.90), (-0.7, -22.6, L1 - 0.02), 8.6, 10, "brickOld#6f5648@0.5", cheeks="brickTan#b39d8b@0.4")
for x in (-2.6, 1.2): s.pipe_rail((x, -22.7, L1), (x, -25.8, 3.05), 1.5, 0.95, square=True)
s.totem(14.5, -22.0, 1.75, 0.15, "FLOWERS HALL", ("DEPARTMENT OF ENGLISH", "WRITING CENTER"))
s.steps((44.2, -7.0, -0.2), (42.3, -7.0, L0), 3.0, 5)
kit.light((-0.7, -21.5, 8.2), "#ffd7a1", 1700, 14, "walk")
# Inside.
P = b.partition; D = lambda at, leaf="open", **k: {"at": at, "wide": 1.05, "high": 2.2, "leaf": leaf, "panels": "slim", **k}; wide = lambda at, w=2.4: {"at": at, "wide": w, "high": 2.6, "leaf": None}
PIPE = {"top": "steel#4a4c50@0.2", "bars": "steel#4a4c50@0.2", "steel": True}
z, t = L0, L1 - 0.3
P("a0s", (-7.7, -6.2), (41.9, -6.2), z, t, 0, [wide(7.0, 3.1), D(16), D(26), D(34), wide(43.7, 3.1)]); P("a0n", (-7.7, -8.9), (41.9, -8.9), z, t, 0, [D(6), D(17), D(27), D(36), D(45)]); P("a0f", (-7.7, -15.0), (41.9, -15.0), z, t, 0)
for x in (6.7, 16.5, 26.5, 33.0): P(f"a0{x}", (x, -6.2), (x, 3.2), z, t, 0, [D(6.8, None)]); P(f"a0n{x}", (x, -15.0), (x, -8.9), z, t, 0, [D(3.0, None)] if x != 16.5 else [])
b.classroom("f001", 16.7, -6.0, 26.3, 3.0, z, 0, "x-", rows=5, wide=6, circuit="flowers0", ceiling=t); b.classroom("f002", 7.0, -14.8, 16.3, -9.1, z, 0, "x-", rows=4, wide=4, circuit="flowers0", ceiling=t)
for x in (-5, 3, 11, 19, 27, 38): b.lamp(x, -7.55, t, 1.2, 0.6, "flowers0", 1000, 8)
z, t = L1, L2 - 0.3
P("b1s", (-43.7, -6.2), (41.9, -6.2), z, t, 1, [D(5), D(14), D(24), D(33), wide(43.0, 3.1), D(52), D(62), D(70), wide(79.7, 3.1)]); P("b1n", (-43.7, -8.9), (41.9, -8.9), z, t, 1, [D(5), D(14), D(24), D(33), {"at": 43.0, "wide": 5.0, "high": 3.2, "leaf": None}, D(54), D(63), D(73), D(82)])
for x in (-8.1, 6.7): P(f"b1l{x}", (x, -20.0), (x, -8.9), z, t, 1, [D(6.0)]); P(f"b1m{x}", (x, -6.2), (x, 2.2), z, t, 1, [D(6.4, None)])
for x in (-34.5, -25.5, -16.5, 16.5, 25.5): P(f"b1n{x}", (x, -16.9 if x > 0 else -18.0), (x, -8.9), z, t, 1, [D(4.0, None)]); P(f"b1s{x}", (x, -6.2), (x, 2.1), z, t, 1, [D(4.5, None)])
P("b1w", (33.0, -6.2), (33.0, 3.2), z, t, 1, [D(7.0, None)]); P("b1w2", (39.0, -6.2), (39.0, 3.2), z, t, 1)
for i, (x0, x1) in enumerate(((-34.3, -25.7), (-25.3, -16.7), (16.7, 25.3))): b.classroom(f"f1{i}", x0, -17.0, x1, -9.1, z, 1, "x-", rows=4, wide=5, circuit="flowers1", ceiling=t); b.classroom(f"f1b{i}", x0, -6.0, x1, 2.0, z, 1, "x+", rows=4, wide=5, circuit="flowers1", ceiling=t)
for x in range(-40, 42, 8): b.lamp(x, -7.55, t, 1.2, 0.6, "flowers1", 1000, 8)
for x in (-4.5, 3.0): b.lamp(x, -14.5, t, circuit="flowers1", candela=1800, radius=11)
b.solid("lobby.desk", 2.6, -12.4, 3.4, -9.8, z, z + 1.1, 1, "planks#6d4a2e@0.1", top="planks#8a6240@0.1")
for y in (-18.4, -16.4): b.solid(f"lobby.bench{y}", -7.4, y - 0.8, -6.9, y + 0.8, z, z + 0.46, 1, "planks#6d4a2e@0.1")
z, t = L2, EAVE - 0.05
P("c2s", (-43.7, -6.2), (41.9, -6.2), z, t, 2, [D(6), D(16), D(26), D(34), wide(43.0, 3.1), D(53), D(63), D(72), wide(79.7, 3.1)]); P("c2nE", (-43.7, -8.9), (-8.1, -8.9), z, t, 2, [D(6), D(16), D(26), D(33.5)]); P("c2nW", (6.7, -8.9), (41.9, -8.9), z, t, 2, [D(2.6), D(12.6), D(21.6), D(29.6)])
for i in range(4): b.rail(f"balcony{i}", (-8.0 + i * 3.65, -8.94), (-8.0 + (i + 1) * 3.65, -8.94), z, 2, 1.05, PIPE)  # looks down into the lobby through the arch
for x in range(-40, 42, 8): b.lamp(x, -7.55, t, 1.2, 0.6, "flowers2", 1000, 8)
for x in (-30.0, -18.0, -8.1, 6.7, 18.0, 28.0): P(f"c2{x}n", (x, -16.9 if x > 0 else -18.0), (x, -8.9), z, t, 2, [] if x in (-8.1, 6.7) else [D(4.0, None)]); P(f"c2{x}s", (x, -6.2), (x, 2.1), z, t, 2, [D(6.4 if x in (-8.1, 6.7) else 4.0, None)])
for tag, x0, x1, y0, y1 in (("e", -44.1, -8.1, -18.4, 2.5), ("c", -8.1, 6.7, -20.6, 8.2), ("w", 6.7, 42.3, -17.3, 3.6)):
    n, m_ = round((x1 - x0) / 3.7), round((y1 - y0) / 7)
    for i in range(n * m_):
        a, c = x0 + (x1 - x0) * (i % n) / n, y0 + (y1 - y0) * (i // n) / m_; r = (a, c, a + (x1 - x0) / n, c + (y1 - y0) / m_)
        b.floors.append((*r, EAVE, kit.slab(f"ceil.{tag}{i}", *r, EAVE + 0.02, 0.12, "steelDeck", 3, "lumber#a07c50@0.5", "ceilingTile#e4e1da@0.1", kind="roof")))
for k, (z0, z1) in enumerate(((L0, L1), (L1, L2))): switchback(h, f"stairC.{k}", -0.7, -5.65, z0, z1, k, (0, 1)); switchback(h, f"stairW.{k}", 36.0, -5.65, z0, z1, k, (0, 1))
for r, n in ((wells[1], "C"), (w2[1], "W")): [b.rail(f"top{n}{x:.1f}", (x, r[1]), (x, r[3]), L2, 2, 1.05, PIPE) for x in (r[0] - 0.05, r[2] + 0.05)]
# Down into the wing: two broad flights from the lowest corridor.
P("w.back", (-24.1, 3.4), (22.2, 3.4), W, L0 - 0.45, 0, [wide(20.4, 2.9), wide(38.6, 2.9)]); 
for x in (-3.7, 14.5): b.stairs(f"wing.{x}", (x, 9.0, W), (x, 3.2, L0), 2.7, 0, "granite#9c978c@0.2", "paint#b9b0a0@0.2", steps=22, open_sides=(-1, 1), build="slab", rail=PIPE)
P("w.e", (-21.8, 3.4), (-21.8, 20.6), W, 0.6, 0); P("w.w", (20.2, 3.4), (20.2, 20.6), W, 0.6, 0); P("w.mid", (5.4, 10.5), (5.4, 20.6), W, 0.6, 0, [{"at": 5.0, "wide": 2.8, "high": 2.2, "leaf": None, "round": True}])
for x in (-18, -12.5, -7.5, 0.5, 9.5, 14.5): b.table(x, 14.5, W, 1.4, 1.4); [b.chair(x + dx, 14.5 + dy, W, a, "paint#5b2230@0.2") for dx, dy, a in ((0, 1.15, 0), (0, -1.15, math.pi), (1.15, 0, -math.pi / 2), (-1.15, 0, math.pi / 2))]
for x in (-16, -6, 1, 10, 17): kit.light((x, 13.5, 0.4), "#ffe2bd", 1200, 10, "flowers0")
p = kit.place
for n, q, note in (("Entrance lobby, under the arch", (-0.7, -14.5, L1), "from the Quad steps"), ("Main corridor, east", (-30, -7.5, L1), "2.7 wide"), ("Main corridor, west", (30, -7.5, L1), ""), ("Classroom 110", (-29, -7.9 - 3, L1), ""), ("Lower corridor, west door", (40, -7.5, L0), "level with the walk outside"), ("Lower corridor, middle", (3, -7.5, L0), ""), ("Reading room, east half", (-10, 17, W), "guess; three open arches to the Bobcat Trail"), ("Reading room, west half", (12, 17, W), ""), ("Main stair, foot", (-1.6, -6.6, L0), ""), ("West stair, foot", (35.1, -6.6, L0), ""), ("Upper corridor", (0, -7.5, L2), ""), ("Flight to the reading room", (-3.7, 2.4, L0), "")): p("Flowers", n, q, note)
student(kit)
# Everything above keeps its number and its place (../quad-evans/places.test.ts). What the rooms are is in rooms.py, and it only adds.
exec(compile((HERE / "rooms.py").read_text(), "rooms.py", "exec"))
stock.finish(h, bare=lambda p: p.name.startswith("arch"))
