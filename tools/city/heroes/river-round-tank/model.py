"""The round water tank on the hill, drained for painting. python3 tools/city/heroes/river-round-tank/model.py

Twenty sides, side k looks out at 18 k degrees (0 = +x, 90 = +y). Origin on the ground, -22.25 m in the world; y points down the valley to the
road, the hill rises behind. NOTES.md says what is known."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "river-kit"))
from yard import *  # noqa: E402,F403

h = begin(HERE, Looks("paint#aebfb8@0.5", None, None, "paint#5a5048@0.4", OAK, "paint#5b6a70@0.2")); kit, b, s = h.kit, h.inside, h.street
P = rooms(h); land = terrain(HERE); CUT = []
N, S_, E_, W_ = Frame(), Frame(0, 0, math.pi), Frame(0, 0, -math.pi / 2), Frame(0, 0, math.pi / 2)
sgn = lambda F, x, y: (x * F.c + y * F.s, -x * F.s + y * F.c)
near_ = lambda W, edge, u, e: W.at(edge, u, e)[1].name
cols_ = lambda *names: [q for q in kit.panels if q.kind == "column" and q.name.startswith(names)]
walls_ = lambda *names: [q for q in kit.panels if q.kind in ("wall", "partition") and q.name.startswith(names) and q.props["size"][1] > 1]
CREAM_, CONC, OLDC = "paint#ded8c8@0.35", "concrete#9c9486@0.5", "concreteWorn#a39b8b@0.55"
NEWP, OLDP, SEDI, RUSTY = "paint#dfe5e0@0.05", "paint#8fa69c@0.65", "paint#6d5f4a@0.7", "rust#80563c@0.5"
A18 = math.pi / 10; R = 15.0 / math.cos(A18 / 2); F, EV, TOP = 0.3, 8.82, 9.64
pol = lambda r, a, *z: (r * math.cos(a), r * math.sin(a), *z)
vert = lambda k, r=None: pol(r or R, (k + 0.5) * A18)  # corner between side k and side k + 1
def side(k, t, o):  # a point of side k: t metres clockwise from its middle, o metres out from the wall
    a = k * A18; return ((15.0 + o) * math.cos(a) + t * math.sin(a), (15.0 + o) * math.sin(a) - t * math.cos(a))
zr = lambda r: EV + 0.12 + (TOP - EV) * (15.2 - r) / 12.2 if r > 3 else TOP + 0.12

# ==== The shell: two courses of plates on a ring of concrete. The east half is painted new, the west half still wears its old coat.
fresh = lambda k: k % 20 in (17, 18, 19, 0, 1, 2, 3, 4)
STEELD = dict(frame="paint#4d5a5e@0.3", solid="paint#5b6a70@0.3")
gate = lambda w=2.2, hi=2.5: way(2.375, F, w, hi, **STEELD)
OPEN = {1: [gate()], 4: [way(2.375, F, 1.3, 2.25, **STEELD)], 10: [hole(2.375, 2.6, 2.7, F)], 15: [way(2.375, F, 1.25, 2.2, **STEELD)]}
ring = [(f"s{k}", vert(k)) for k in range(19, -1, -1)]
SH = Walls(h, "sh", ring, {f"s{k}": {"open": OPEN.get(k, []), "inner": [(F, 9, NEWP)] if fresh(k) else [(F, 0.95, SEDI), (0.95, 6.9, OLDP), (6.9, 9, RUSTY)]} for k in range(20)},
    [(-1.9, 4.5, 0), (4.5, EV + 0.05, 1)], [(-1.9, F - 0.08, CONC, 0.22), (F - 0.08, 0.95, "paint#b9ae98@0.6", 0.0), (0.95, 2.95, CREAM_, 0.0), (2.95, 3.02, "paint#c4bca9@0.5", 0.02), (3.02, 5.95, CREAM_, 0.0), (5.95, 6.02, "paint#c4bca9@0.5", 0.02), (6.02, 8.5, CREAM_, 0.0), (8.5, EV + 0.05, "paint#c4bca9@0.45", 0.1)], [], 0.12, "metalSheet", None, 4.76)
wedge = lambda r0, r1, k, z=None: ([vert(k - 1, r0), vert(k - 1, r1), vert(k, r1), vert(k, r0)] if z is None else [(*vert(k - 1, r0), z(r0)), (*vert(k - 1, r1), z(r1)), (*vert(k, r1), z(r1)), (*vert(k, r0), z(r0))])
FLN, FLO = "paint#cfd6d1@0.12", "paint#86796a@0.6"
half = lambda x, y: FLN if x > 0.5 else FLO
plate(h, "sh.f", [wedge(7.6, R - 0.02, k) for k in range(20)] + [[(0, 0), vert(2 * k - 1, 7.6), vert(2 * k, 7.6), vert(2 * k + 1, 7.6)] for k in range(10)], F, 0.6, "steelDeck", 0, half, None, step=9)
# ---- Fifteen columns and the shallow cone of the roof. Two plates are off: one over the scaffold, one over the east stair.
CI = [pol(4.6, math.radians(18 + 72 * i)) for i in range(5)]; CO = [pol(9.8, math.radians(18 + 36 * i)) for i in range(10)]
for n, ps, r in (("ci", CI, 0.16), ("co", CO, 0.14)):
    for i, (x, y) in enumerate(ps): column(h, f"{n}.{i}", x, y, F, zr(math.hypot(x, y)) - 0.42, 0, r, NEWP if x > 0.5 else OLDP, build="steelColumn"); m = b.on(x, y, F); m.box((x - 0.35, y - 0.35, F), (x + 0.35, y + 0.35, F + 0.04), RUSTY if x < 0.5 else NEWP, "z-")
HATCH = {("b", 10)}; UND = lambda k: NEWP if fresh(k) else "paint#8d9a92@0.6"
for t, r0, r1 in (("a", 11.2, R + 0.25), ("b", 7.2, 11.2), ("c", 2.85, 7.2)):
    for k in range(20):
        if (t, k) in HATCH: continue
        kit.slope(f"rf.{t}{k}", wedge(r0, r1, k, zr), "steelDeck", 2, "paint#e4ded0@0.35" if (k * 7 + ord(t)) % 5 else "paint#dcd5c5@0.4", step=(9, 9), thickness=0.1, back=UND(k))
q = plate(h, "rf.d", [[vert(k, 3.0) for k in range(20)]], TOP + 0.14, 0.1, "steelDeck", 2, "paint#d8d1c1@0.4", UND(10), kind="roof", shown=True, step=9)
h.lids += [([vert(k) for k in range(20)], TOP - 0.1, "paint#e4ded0@0.35")]
rest(q, lambda p: cols_("ci."), 0.5); rest(pieces(h, "rf.a"), lambda p: nearest(walls_("sh."), p, 2) + nearest(cols_("co."), p, 2), 0.55); rest(pieces(h, "rf.b"), lambda p: nearest(cols_("co."), p, 2) + nearest(cols_("ci."), p, 2), 0.55); rest(pieces(h, "rf.c"), lambda p: nearest(cols_("ci."), p, 2) + nearest(cols_("co."), p, 2), 0.55)
for k in range(20):  # beams under the plates
    a = (k + 0.5) * A18; m = b.above(*pol(9, a), 7); c = NEWP if fresh(k) else RUSTY; m.beam(pol(3.0, a, zr(3) - 0.16), pol(R - 0.1, a, zr(R) - 0.16), 0.09, 0.14, c, caps=False)
for ps in (CI, CO):
    for p, q in zip(ps, ps[1:] + ps[:1]):
        if p[0] + q[0] < -18: continue  # cut out for the last flight of the scaffold
        r = math.hypot(*p); m = b.above((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 7); m.beam((*p, zr(r) - 0.33), (*q, zr(r) - 0.33), 0.14, 0.18, NEWP if p[0] + q[0] > 1 else RUSTY)

for name in ("stairs", "inner", "outside", "army"):
    if (HERE / f"{name}.py").exists(): exec(compile((HERE / f"{name}.py").read_text(), f"{name}.py", "exec"))
if not (HERE / "army.py").exists(): save_info(kit, open=daylight(h), cuts=CUT)
h.finish()
