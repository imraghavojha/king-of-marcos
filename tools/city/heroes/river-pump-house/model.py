"""Pump house by the river, its tool shed, canoe shed and boathouse. python3 tools/city/heroes/river-pump-house/model.py

x points south-east along the house, y north to the river road; origin on the ground, -35.96 m in the world. The machine hall has a pit
3.5 m deep with the pumps; from the pit a tunnel leads to the tool shed. NOTES.md says what is known."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "river-kit"))
from yard import *  # noqa: E402,F403
from boats import boat, canoe, canoes  # noqa: E402

h = begin(HERE, Looks("paint#d6d0bd@0.3", None, None, "paint#4a3b2c@0.3", OAK, "paint#5a4632@0.3")); kit, b, s = h.kit, h.inside, h.street
P = rooms(h); land = terrain(HERE); CUT = []
N, S_, E_, W_ = Frame(), Frame(0, 0, math.pi), Frame(0, 0, -math.pi / 2), Frame(0, 0, math.pi / 2)
sgn = lambda F, x, y: (x * F.c + y * F.s, -x * F.s + y * F.c)
near_ = lambda W, edge, u, e: W.at(edge, u, e)[1].name
cols_ = lambda *names: [q for q in kit.panels if q.kind == "column" and q.name.startswith(names)]
walls_ = lambda *names: [q for q in kit.panels if q.kind in ("wall", "partition") and q.name.startswith(names) and q.props["size"][1] > 1]
at = lambda x, y: type("o", (), {"center": (x, y, 0)})
on = lambda x, y, z=None: b.on(x, y, F if z is None else z)
LIME, DARKL, PLAST = "ledgestone#c9b894@0.4", "ledgestone#a3967c@0.5", "paint#d6d0bd@0.3"
CONC, OLDC, GREEN = "concrete#9c9486@0.5", "concreteWorn#a39b8b@0.55", "paint#3f5f4d@0.35"
ROOF, BOARD, UNDER = "shingle#94735c@0.45", "boardBatten#8a6f52@0.45", "planks#a07d54@0.35"
WOODY = dict(frame="paint#3f5f4d@0.3", solid="planks#6f573a@0.4")
X0, X1, Y0, Y1, YW, XW = -4.7, 7.0, -5.3, 7.4, -9.9, 1.0  # main house, and the wing to the south
F, PIT, LOFT, EV, RD, YM = 0.12, -3.4, 2.95, 3.39, 6.2, 1.05

# ==== The house: thick old limestone, boards in the gables, a shingle roof; below it a concrete pit.
wn = lambda at_, w=1.3, z=1.05, hi=1.5: win(at_, w, hi, z, 2, 2, frame="paint#3f5f4d@0.3", ledge="ashlar#c4b594@0.3")
PH = Walls(h, "ph", [("north", (X0, Y1)), ("east", (X1, Y1)), ("wn", (X1, Y0)), ("we", (XW, Y0)), ("south", (XW, YW)), ("west", (X0, YW))], {
    "north": [way(3.4, F, 1.9, 2.4, **WOODY), wn(1.2), wn(6.6), wn(9.4)], "east": [roll(8.6, F, 2.8, 2.7, solid="planks#6f573a@0.4"), wn(2.0), wn(4.8)], "wn": [wn(2.2), wn(4.6, 1.1)],
    "we": [way(2.4, F, 1.15, 2.2, **WOODY)], "south": [way(4.4, F, 1.15, 2.2, **WOODY), wn(1.8, 1.2)], "west": [wn(2.2, 1.2), way(9.4, F, 1.2, 2.25, **WOODY), wn(13.6), wn(15.9, 1.1)]},
    [(-0.6, EV, 0)], [(-0.6, 0.5, DARKL, 0.05), (0.5, EV, LIME, 0.0)], [(F, 1.2, "planks#8f7350@0.3"), (1.2, EV, PLAST)], 0.42, "studStone", None, 3.4)
for t, x, a, c in (("w", X0, (X0, Y0), (X0, Y1)), ("e", X1, (X1, Y1), (X1, Y0))): gable(h, f"ph.g{t}", (a[0], a[1]) if t == "e" else (a[0], c[1]), (c[0], c[1]) if t == "e" else (a[0], a[1]), EV, RD, 2, 0.3, BOARD, UNDER, at=0.5)
# The pit with its wet corner, and the floor round it.
PX0, PX1, PY0, PY1 = -2.0, 5.0, -2.2, 4.4
for i, (a, c) in enumerate((((PX0, PY0), (PX1, PY0)), ((PX1, PY0), (PX1, PY1)), ((PX1, PY1), (PX0, PY1)), ((PX0, PY1), (PX0, PY0)))): iwall(h, f"pt.{i}", a, c, [(PIT, F - 0.002, 0)], [hole(3.3, 1.4, 2.3, PIT)] if i == 3 else [], [(PIT, F, "concrete#a89f8d@0.6")], [], 0.3, "concrete", 3.8, base=None)
plate(h, "pt.f", [(PX0 - 0.15, PY0 - 0.15, PX1 + 0.15, PY1 + 0.15)], PIT, 0.35, "slab", 0, OLDC, None, step=4.4)
ring_ = [(X0 + 0.01, Y0 + 0.01, PX0 + 0.15, Y1 - 0.01), (PX1 - 0.15, Y0 + 0.01, X1 - 0.01, Y1 - 0.01), (PX0 + 0.15, Y0 + 0.01, PX1 - 0.15, PY0 + 0.15), (PX0 + 0.15, PY1 - 0.15, PX1 - 0.15, Y1 - 0.01), (X0 + 0.01, YW + 0.01, XW - 0.01, Y0 + 0.01)]
for i, r in enumerate(ring_): plate(h, f"ph.f{i}", [r], F, 0.3, "slab", 0, "tileFloor#8b7f6c@0.4" if i < 4 else "planks#8a6c48@0.35", None, step=4.4)
# ---- Roofs.
K = (RD - EV) / (Y1 - YM); o_ = 0.6
for t, y in (("n", Y1 + o_), ("s", Y0 - o_)): z_ = EV - o_ * K + 0.16; kit.slope(f"ph.r{t}", [(X0 - o_, y, z_), (X1 + o_, y, z_), (X1 + o_, YM, RD + 0.16), (X0 - o_, YM, RD + 0.16)], "trussShingle", 2, ROOF, step=(4.4, 4.0), thickness=0.15, back=UNDER)
WR = 4.85; KW = (WR - EV) / 2.85
for t, x, sx in (("w", X0 - 0.45, -1), ("e", XW + 0.45, 1)): z_ = EV - 0.45 * KW + 0.14; kit.slope(f"ph.v{t}", [(x, YW - 0.5, z_), (x, Y0 + 0.1, z_), (-1.85, Y0 + 3.2, WR + 0.14), (-1.85, YW - 0.5, WR + 0.14)], "trussShingle", 2, ROOF, step=(4.2, 4.0), thickness=0.13, back=UNDER)
gable(h, "ph.gs", (XW, YW), (X0, YW), EV, WR, 1, 0.24, BOARD, UNDER, at=0.5)
for i, x in enumerate((X0 + 0.4, -1.6, 1.15, 4.0, X1 - 0.4)):
    m = b.above(x, YM, 4); e = EV - 0.05 if x > 0 else 5.1; r_ = Y1 - 0.2 - YM if x > 0 else 2.3; m.beam((x, YM - r_, e), (x, YM + r_, e), 0.16, 0.22, "planks#7a5b38@0.35"); [m.beam((x, y, EV - 0.02), (x, YM, RD - 0.1), 0.14, 0.18, "planks#7a5b38@0.35") for y in (Y0 + 0.2, Y1 - 0.2)]; m.beam((x, YM, e), (x, YM, RD - 0.1), 0.14, 0.14, "planks#7a5b38@0.35")
rest(pieces(h, "ph.rn") + pieces(h, "ph.rs"), lambda p: nearest(walls_("ph.north", "ph.south", "ph.east", "ph.west", "ph.wn", "ph.g"), p, 4), 0.5); rest([p for p in kit.panels if p.kind == "roof" and p.name.startswith("ph.v")], lambda p: nearest(walls_("ph.south", "ph.west", "ph.we", "ph.gs"), p, 3), 0.5)
h.lids += [([(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)], 5.0, ROOF), ([(X0, YW), (XW, YW), (XW, Y0), (X0, Y0)], 4.1, ROOF)]

for name in ("hall", "sheds", "outside", "army"):
    if (HERE / f"{name}.py").exists(): exec(compile((HERE / f"{name}.py").read_text(), f"{name}.py", "exec"))
if not (HERE / "army.py").exists(): save_info(kit, open=daylight(h), cuts=CUT)
h.finish()
