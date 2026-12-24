"""East chill plant: a long machine hall cut into the slope, its roof a red terrace, two cooling towers behind. python3 tools/city/heroes/river-east-plant/model.py

x points down to the car park, y north along the building. Heights are above the origin, -33.17 m in the world. The car park lies at -2.4,
the ground behind the hall at +2.5. NOTES.md says what is known."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "river-kit"))
from yard import *  # noqa: E402,F403

h = begin(HERE, Looks("paint#c9cbbf@0.2", None, None, "paint#3a3634@0.2", OAK, "paint#2f4a46@0.2")); kit, b, s = h.kit, h.inside, h.street
P = rooms(h); land = terrain(HERE); CUT = []
N, S_, E_, W_ = Frame(), Frame(0, 0, math.pi), Frame(0, 0, -math.pi / 2), Frame(0, 0, math.pi / 2)  # they look to -y, +y, -x, +x
near_ = lambda W, edge, u, e: W.at(edge, u, e)[1].name
sgn = lambda F, x, y: (x * F.c + y * F.s, -x * F.s + y * F.c)
X, Y, F0, R, TOP, U, T = 5.0, 33.33, -2.35, 2.45, 3.5, -0.1, 2.5  # half the outline, floor, roof, parapet, catwalk, yard behind
CONC, FOOT, OLDC = "concrete#b0a899@0.45", "concrete#9c9486@0.5", "concreteWorn#a39b8b@0.55"
BUFF, RED, PLAST = "brickTan#b79a78@0.3", "tileFloor#b5695a@0.4", "paint#c9cbbf@0.2"
STEELD = dict(frame=CHAR, solid="paint#2f4a46@0.3"); PIPEW, COLD, HOT = "paint#e6e6df@0.25", "paint#3f78a8@0.2", "paint#a8553a@0.2"
cols_ = lambda *names: [q for q in kit.panels if q.kind == "column" and q.name.startswith(names)]
walls_ = lambda *names: [q for q in kit.panels if q.kind == "wall" and q.name.startswith(names) and q.props["size"][1] > 1]

# ==== The hall. East side: thirteen bays between piers. West side: a wall in the hill.
ea = lambda y: Y - y; BAY = [30.76 - i * 5.127 for i in range(13)]
gate = lambda i, w=3.6, hi=3.4, shut=False: (rolled if shut else roll)(ea(BAY[i]), F0, w, hi, solid="paint#7d8a86@0.35")
lou = lambda i, w=3.8: louvres(ea(BAY[i]), w, 2.6, -1.4, solid="paint#4a5a58@0.3")
door_ = lambda i, off=0.0, w=1.2: way(ea(BAY[i] + off), F0, w, 2.3, **STEELD)
HA = Walls(h, "ha", [("north", (-X, Y)), ("east", (X, Y)), ("south", (X, -Y)), ("west", (-X, -Y))], {
    "east": [gate(0), win(ea(BAY[1] - 0.9), 1.9, 1.4, -1.35, 2, 1, frame=CHAR), door_(1, 1.2), win(ea(BAY[2]), 3.8, 1.7, -1.45, 4, 1, frame=CHAR), door_(3, 1.0), lou(4), gate(5), lou(6), gate(7), lou(8), door_(9), lou(10), gate(11, shut=False), door_(12, -0.6), louvres(ea(BAY[12] + 1.3), 1.2, 1.4, -0.6, solid="paint#4a5a58@0.3")],
    "north": [win(5.0, 5.6, 0.8, 1.0, 5, 1, frame=CHAR)], "south": [win(5.0, 5.6, 0.8, 1.0, 5, 1, frame=CHAR)],
    "west": {"open": [hole(Y - 31.2, 1.7, 2.35, F0), hole(Y - 10.2, 2.2, 2.6, F0)], "tiers": [(-3.6, 2.2, 0)], "skins": [(-3.6, 2.2, CONC, 0.0)], "cope": None}},
    [(-3.6, 2.45, 0), (2.45, TOP, 1)], [(-3.6, -1.75, CONC, 0.07), (-1.75, 1.75, BUFF, 0.0), (1.75, 2.62, "concrete#c4bcab@0.4", 0.09), (2.62, TOP, BUFF, 0.0)], [(F0, -0.95, "paint#6f8580@0.3"), (-0.95, 2.45, PLAST), (2.45, TOP, "concrete#c4bcab@0.4")], 0.32, "tiltUp", "concrete#c4bcab@0.4", 5.127)
for i in range(14):  # piers between the bays
    y = 33.33 - i * 5.127; u = min(max(ea(y), 0.3), 2 * Y - 0.3); f, p = HA.at("east", u, 0.5); m = f.mesh(p); m.box((u - 0.3, 0, -3.4), (u + 0.3, 0.22, 2.66), "concrete#c4bcab@0.4", "y- z-")
ROOFMAT = lambda x, y: f"tileFloor#{'c0a08f' if y > 20 else 'bb8778' if y > 6 else 'b57566'}@0.4"
plate(h, "ha.f", [(-X, -Y, X, Y)], F0, 0.35, "slab", 0, lambda x, y: "tileFloor#8d9a92@0.35" if 12.8 < y < 23 else OLDC, None, step=5.6)
HOLES = [(0.7, -9.6, 1.95, -5.8), (-0.9, 7.6, 0.9, 9.4)]
CY = [-Y + 0.4 + i * (2 * Y - 0.8) / 12 for i in range(13)]
for i, y in enumerate(CY[1:-1]): post(h, f"ha.c{i}", -1.25, y, F0, R - 0.55, 0, 0.13, "concrete#b9b4a6@0.35")
flat_roof(h, "ha.r", [(-X, -Y, X, Y)], R, 1, ROOFMAT, "concrete#a9a496@0.4", holes=HOLES, thick=0.28, step=5.2, build="concrete")
rest([p for p in kit.panels if p.name.startswith("ha.r.")], lambda p: nearest(cols_("ha.c"), p, 2) + nearest(walls_("ha.east.0", "ha.west.0", "ha.north.0", "ha.south.0"), p, 2), 0.55)
for y in CY[1:-1]: m = b.above(0, y, 2); m.box((-X + 0.3, y - 0.15, R - 0.55), (X - 0.3, y + 0.15, R - 0.28), "concrete#b9b4a6@0.35", "z+")
for i, (x0, y0, x1, y1) in enumerate(HOLES):  # curbs with their steel lids thrown back
    for t, q in (("a", (x0 - 0.15, y0 - 0.15, x0, y1 + 0.15)), ("b", (x1, y0 - 0.15, x1 + 0.15, y1 + 0.15)), ("c", (x0, y0 - 0.15, x1, y0)), ("d", (x0, y1, x1, y1 + 0.15))): 
        if (i, t) == (0, "c"): continue  # the stair comes up here
        p = kit.panel(f"ha.k{i}{t}", "parapet", "concrete", ((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, R + 0.1), 0, 0, (q[2] - q[0], 0.2, q[3] - q[1]), 2); p.mesh((0, 0, 0)).box((q[0], q[1], R), (q[2], q[3], R + 0.2), "concrete#b0a899@0.45", "z-")
    p = kit.panel(f"ha.lid{i}", "parapet", "metalSheet", (x1 + 0.4, (y0 + y1) / 2, R + 0.95), 0, 0, (0.12, 1.3, y1 - y0), 2, supports=f"ha.k{i}b"); p.mesh((0, 0, 0)).box((x1 + 0.35, y0, R + 0.18), (x1 + 0.45, y1, R + 1.6), "seamMetal#8d9a96@0.35")

for name in ("hall", "behind", "dressing", "army"):
    if (HERE / f"{name}.py").exists(): exec(compile((HERE / f"{name}.py").read_text(), f"{name}.py", "exec"))
h.finish()
