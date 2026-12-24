# The tunnel and the tool shed over its far end, the canoe shed, the boathouse up the river.
TIN, BRD = "corrugated#a9a397@0.45", "boardBatten#8a6f52@0.5"; INB = "planks#9a7d55@0.4"; SF = 0.12
TX0, TX1, TY0, TY1 = -11.4, -8.4, -1.4, 5.2; TT = PIT + 2.35  # shed, crown of the tunnel
brick_ = "brickOld#8f6a55@0.5"
for i, y in enumerate((0.33, 1.87)): a, c = ((-8.5, y), (PX0 - 0.1, y)) if i else ((PX0 - 0.1, y), (-8.5, y)); iwall(h, f"tu.{i}", a, c, [(PIT, TT, 0)], [], [(PIT, TT, brick_)], [(PIT, TT, brick_)], 0.16, "studBrick", 3.3, base=None)
plate(h, "tu.f", [(-8.45, 0.3, PX0 - 0.1, 1.9)], PIT, 0.3, "slab", 0, OLDC, None, step=3.3); tr = flat_roof(h, "tu.r", [(-8.45, 0.25, PX0 - 0.12, 1.95)], TT + 0.12, 0, OLDC, brick_, thick=0.12, step=3.3, build="concrete")
rest(tr, lambda p: nearest(walls_("tu."), p, 2), 0.4)
m = b.on(-5, 1.1, PIT); pipe(m, [(-8.4, 1.62, PIT + 1.95), (PX0 - 0.1, 1.62, PIT + 1.95)], 0.09, PIPE["raw"]); cable(m, [(-8.4, 0.45, PIT + 2.1), (PX0, 0.45, PIT + 2.1)], 0.02); m.box((-8.4, 1.0, PIT + 0.002), (PX0 - 0.1, 1.2, PIT + 0.01), "paint#2f4447@0.02", "z-")
for i, x in enumerate((-7.0, -4.2)): m.box((x - 0.08, 0.41, PIT + 1.75), (x + 0.08, 0.5, PIT + 1.95), "paint#ffe0a8@0!1.0"); kit.light((x, 0.8, PIT + 1.8), "#ffd9a0", 160, 5, "pit")
# ---- Tool shed: a stair where the floor was opened, spades and mowers along the other side.
ce = [(TX0 + 0.05, TY0 + 0.05), (TX1 - 0.05, TY0 + 0.05), (TX1 - 0.05, TY1 - 0.05), (TX0 + 0.05, TY1 - 0.05)]
for i, (a, c) in enumerate(zip(ce, ce[1:] + ce[:1])): iwall(h, f"ts.c{i}", a, c, [(PIT, SF - 0.002, 0)], [hole(1.1 - ce[1][1], 1.4, 2.3, PIT)] if i == 1 else [], [(PIT, SF, "concrete#a89f8d@0.6")], [], 0.2, "concrete", 3.4, base=None)
plate(h, "ts.cf", [(TX0, TY0, TX1, TY1)], PIT, 0.3, "slab", 0, OLDC, None, step=4)
hx = (TX0 + 0.17, TX0 + 1.47); q = plate(h, "ts.f", [(TX0 + 0.05, TY0 + 0.05, TX1 - 0.05, TY1 - 0.05)], SF, 0.25, "woodFloor", 0, WD, UNDER, holes=[(hx[0] - 0.13, -0.15, hx[1], 4.35)], step=3.0); rest(q, lambda p: nearest(walls_("ts.c"), p, 2), 0.4)
stair_to(h, "ts.s", (sum(hx) / 2, -0.17, PIT), (sum(hx) / 2, 4.35, SF), 1.24, 0, rails=(), tread=OLDW, side=OLDW); rl("ts.r0", (hx[1] + 0.03, -0.12), (hx[1] + 0.03, 3.85), SF); rl("ts.r1", (hx[0], -0.2), (hx[1], -0.2), SF)
DS = dict(frame="paint#4d4a3e@0.3", solid="planks#7a6040@0.45")
TS = Walls(h, "ts.w", [("north", (TX0, TY1)), ("east", (TX1, TY1)), ("south", (TX1, TY0)), ("west", (TX0, TY0))], {"north": [way(2.2, SF, 1.2, 2.15, **DS)], "east": [way(1.7, SF, 1.2, 2.15, **DS), win(4.6, 1.2, 0.8, 1.3, 2, 1, frame="paint#4d4a3e@0.3", deep=0.04)], "south": [way(1.0, SF, 1.15, 2.14, **DS)], "west": [win(3.2, 1.6, 0.6, 1.6, 3, 1, frame="paint#4d4a3e@0.3", deep=0.04)]}, [(-0.5, 2.5, 0)], [(-0.5, 2.5, BRD, 0.0)], [(SF, 2.5, INB)], 0.14, "studSiding", None, 3.2)
for n, a, c in (("n", (TX1, TY1), (TX0, TY1)), ("s", (TX0, TY0), (TX1, TY0))): gable(h, "ts.g" + n, a, c, 2.5, 3.15, 1, 0.12, BRD, INB)
def saddle(n, cor, eave, ridge, mat, over=0.35, storey=1, under_=INB):
    """Two slopes over a rectangle given by its corners a b c d; the ridge runs from the middle of a-d to the middle of b-c."""
    a, c, e, g = cor; mid = lambda p, q: ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); r0, r1 = mid(a, g), mid(c, e); l = math.dist(a, c); d = ((c[0] - a[0]) / l * over, (c[1] - a[1]) / l * over); fall = (ridge - eave) / (math.dist(a, g) / 2)
    for i, (p, q) in enumerate(((a, c), (g, e))):
        o = ((p[0] - r0[0]), (p[1] - r0[1])); k = over / math.hypot(*o); o = (o[0] * k, o[1] * k); z_ = eave - over * fall + 0.1
        kit.slope(f"{n}.{i}", [(p[0] - d[0] + o[0], p[1] - d[1] + o[1], z_), (q[0] + d[0] + o[0], q[1] + d[1] + o[1], z_), (r1[0] + d[0], r1[1] + d[1], ridge + 0.1), (r0[0] - d[0], r0[1] - d[1], ridge + 0.1)], "trussMetal", storey, mat, step=(3.6, 4.0), thickness=0.1, back=under_)
saddle("ts.t", [(TX0, TY0), (TX0, TY1), (TX1, TY1), (TX1, TY0)], 2.5, 3.15, TIN); rest(pieces(h, "ts.t"), lambda p: nearest(walls_("ts.w"), p, 2), 0.4)
m = b.on(-9, 1, SF); tools(m, E_, *sgn(E_, TX1 - 0.14, -0.35), SF, 1.4, 1.1, 8); [m.beam((TX1 - 0.17, y, SF + 0.05), (TX1 - 0.17, y + 0.06, SF + 1.45), 0.03, 0.03, "lumber#a5743f@0.3") for y in (0.45, 0.62, 0.8, 1.0)]; [m.box((TX1 - 0.2, y - 0.09, SF + 0.02), (TX1 - 0.16, y + 0.1, SF + 0.3), c) for y, c in ((0.45, STEEL), (0.62, GREEN), (0.8, RUST), (1.0, STEEL))]; pallet(b.on(-9.6, 1.5, PIT), N, -9.2, 3.9, PIT, "sacks", 0.7, 4); drum(b.on(-9, -1, PIT), -8.95, -0.85, PIT, "paint#e0d9c4@0.2"); pipe(b.on(-9, 1, PIT), [(-8.7, 1.62, PIT + 1.95), (-8.7, 4.8, PIT + 1.95), (-8.7, 4.8, PIT + 3.0)], 0.09, PIPE["raw"])
tube_lamp(h, -9.4, 1.6, 2.55, "sheds", "y", candela=380); tube_lamp(h, -9.3, 2.6, SF - 0.3, "pit", "y", candela=300, radius=6)
# ---- Canoe shed, open to the river road: racks, paddles, vests, rubber rings for summer guests.
CA_ = Frame(18.35, -2.3, math.atan2(5.0, 7.0)); CU, CV = 4.3, 1.6; cn, cs, ce_, cw = [Frame(0, 0, CA_.angle + a) for a in (0, math.pi, -math.pi / 2, math.pi / 2)]; cp = lambda F_, u, v: sgn(F_, *CA_(u, v)); cq = lambda u0, v0, u1, v1: [CA_(u0, v0), CA_(u1, v0), CA_(u1, v1), CA_(u0, v1)]
CF_ = max(land(*CA_(u, v)) for u in (-CU, 0, CU) for v in (-CV, 0, CV)) + 0.05
plate(h, "cs.f", [cq(-CU, -CV, CU, CV)], CF_, 0.5, "slab", 0, OLDC, None, step=4.4)
for n, a, c, op, hi in (("b", (CU, -CV), (-CU, -CV), [win(2.6, 1.6, 0.6, CF_ + 1.4, 2, 1, frame=CHAR, deep=0.04), win(6.4, 1.6, 0.6, CF_ + 1.4, 2, 1, frame=CHAR, deep=0.04)], 2.25), ("w", (-CU, -CV), (-CU, CV), [way(1.7, CF_, 1.2, 2.14, **DS)], 2.25), ("e", (CU, CV), (CU, -CV), [way(1.5, CF_, 1.2, 2.14, **DS)], 2.25)): iwall(h, f"cs.{n}", CA_(*a), CA_(*c), [(CF_ - 0.4, CF_ + hi, 0)], op, [(CF_ - 0.4, CF_ + hi, BRD)], [(CF_ - 0.4, CF_ + hi, INB)], 0.14, "studSiding", 3.0, base=None)
for i, u in enumerate((-CU + 0.12, -1.4, 1.4, CU - 0.12)): x, y = CA_(u, CV - 0.1); post(h, f"cs.p{i}", x, y, CF_, CF_ + 2.75, 0, 0.07, OLDW)
gable(h, "cs.gw", CA_(-CU, CV), CA_(-CU, -CV), CF_ + 2.25, CF_ + 2.8, 1, 0.12, BRD, INB, at=0, zc=CF_ + 2.25); gable(h, "cs.ge", CA_(CU, -CV), CA_(CU, CV), CF_ + 2.25, CF_ + 2.8, 1, 0.12, BRD, INB, at=1, za=CF_ + 2.25)
o = 0.45; kit.slope("cs.r", [(*CA_(-CU - o, -CV - o), CF_ + 2.2), (*CA_(CU + o, -CV - o), CF_ + 2.2), (*CA_(CU + o, CV + o), CF_ + 2.96), (*CA_(-CU - o, CV + o), CF_ + 2.96)], "trussMetal", 1, TIN, step=(3.2, 5.0), thickness=0.1, back=INB); rest(pieces(h, "cs.r"), lambda p: nearest(cols_("cs.p") + walls_("cs.b", "cs.w", "cs.e"), p, 4), 0.6)
for i, u in enumerate((-1.95, 2.1)): solid(h, f"cs.c{i}", CA_, u, -1.0, CF_, 3.9, 0.9, 1.6, 0, "woodPost", draw=canoes)
m = b.on(*CA_(0, 0), CF_)
for k in range(3): u, v = cp(cs, -0.3 + k * 0.3, -CV + 0.07); cs.box(m, (u - 0.02, v - 0.04, CF_ + 0.1), (u + 0.02, v, CF_ + 1.5), "lumber#c39a5e@0.3")
for k, c in enumerate(("canvas#c2521d@0.3", "canvas#d9a92c@0.3", "canvas#c2521d@0.3", "canvas#3a5a8a@0.3")): u, v = cp(cw, -CU + 0.07, 0.75 + 0.2 * k); cw.box(m, (u - 0.09, v - 0.16, CF_ + 1.0), (u + 0.09, v, CF_ + 1.6), c)
def rings(m, w, d, t, n=4):
    for k in range(n): r = 0.42; e = -t / 2 + 0.13 + 0.25 * k; pts = [(r * math.cos(a * math.pi / 7), r * math.sin(a * math.pi / 7), e) for a in range(15)]; [m.tube(p, q, 0.125, ("paint#2a2c2e@0.2", "paint#3f7f86@0.25", "paint#c2521d@0.25", "paint#2a2c2e@0.2")[k], 7, caps=False) for p, q in zip(pts, pts[1:])]
solid(h, "cs.t", CA_, 3.0, 2.6, max(land(*CA_(3.0, 2.6)), CF_ - 0.1), 1.1, 1.1, 1.02, 0, draw=rings); solid(h, "cs.t1", CA_, 1.85, 2.75, max(land(*CA_(1.85, 2.75)), CF_ - 0.1), 1.1, 1.1, 0.55, 0, draw=lambda m, w, d, t: rings(m, w, d, t, 2))
tube_lamp(h, *CA_(0, 0.3), CF_ + 2.35, "sheds", "x", candela=420)
def sign_board(m, w, d, t): m.box((-w / 2, -0.03, -t / 2), (w / 2, 0.03, t / 2), "planks#3f5f4d@0.35"); [small(m, tx, (0, 0.034, e), hi, CREAM, (-1, 0, 0), fit=w - 0.2) for tx, e, hi in (("CANOE SHED", 0.05, 0.24), ("BRING IT BACK DRY", -0.22, 0.11))]
q = kit.panel("cs.sign", "partition", "woodPost", (*CA_(0, CV + 0.02), CF_ + 2.42), CA_.angle, 0, (3.0, 0.62, 0.06), 1, supports="cs.p1,cs.p2"); sign_board(q.mesh(), 3.0, 0.06, 0.62)
# ---- Boathouse: open at both ends for a boat on its trailer, a hatch to the path, a loft of oars under the roof.
BA = Frame(-42.3, 37.2, math.atan2(0.1, 7.7)); BU, BV = 3.55, 2.4; bn, bs, be, bw = [Frame(0, 0, BA.angle + a) for a in (0, math.pi, -math.pi / 2, math.pi / 2)]; bq = lambda F_, u, v: sgn(F_, *BA(u, v))
BF = max(land(*BA(u, v)) for u in (-BU, 0, BU) for v in (-BV, 0, BV)) + 0.06; low = min(land(*BA(u, v)) for u in (-BU, 0, BU) for v in (-BV, 0, BV)) - 0.4
BRED = "boardBatten#7a3f34@0.45"
BH = Walls(h, "bo", [("north", BA(-BU, BV)), ("east", BA(BU, BV)), ("south", BA(BU, -BV)), ("west", BA(-BU, -BV))], {"north": [win(2.2, 1.8, 1.0, BF + 1.1, 3, 1, frame=WHITE), way(5.4, BF, 1.15, 2.15, frame=WHITE, solid="planks#5a4632@0.4")], "east": [roll(BV, BF, 2.6, 2.5, solid="planks#5a4632@0.4")], "south": [way(3.5, BF, 1.15, 2.15, frame=WHITE, solid="planks#5a4632@0.4"), win(1.4, 1.2, 0.9, BF + 1.2, 2, 1, frame=WHITE)], "west": [roll(BV, BF, 2.6, 2.5, solid="planks#5a4632@0.4")]}, [(low, BF + 2.8, 0)], [(low, BF + 0.1, DARKL, 0.05), (BF + 0.1, BF + 2.8, BRED, 0.0)], [(BF, BF + 2.8, INB)], 0.18, "studSiding", None, 3.0)
plate(h, "bo.f", [[BA(-BU, -BV), BA(BU, -BV), BA(BU, BV), BA(-BU, BV)]], BF, BF - low, "slab", 0, WD, None, step=3.8)
gable(h, "bo.gw", BA(-BU, BV), BA(-BU, -BV), BF + 2.8, BF + 4.4, 1, 0.16, BRED, INB); gable(h, "bo.ge", BA(BU, -BV), BA(BU, BV), BF + 2.8, BF + 4.4, 1, 0.16, BRED, INB)
saddle("bo.t", [BA(-BU, -BV), BA(BU, -BV), BA(BU, BV), BA(-BU, BV)], BF + 2.8, BF + 4.4, ROOF, 0.45); rest(pieces(h, "bo.t"), lambda p: nearest(walls_("bo."), p, 3), 0.5)
boat(h, "bo.b", be, *bq(be, -0.6, 0.35), BF, 0, 3.9); boat(h, "bo.b1", bn, *bq(bn, 5.4, -0.8), land(*BA(5.4, -0.8)), 0, 3.6, "paint#8a4a36@0.4", False)
m = b.above(*BA(0, 0), BF + 2); [m.beam((*BA(u, -BV + 0.1), BF + 2.85), (*BA(u, BV - 0.1), BF + 2.85), 0.12, 0.18, OLDW) for u in (-1.8, 0.2, 2.2)]; [m.beam((*BA(-3.0 + 0.1 * k, 1.0 + 0.16 * k), BF + 2.98), (*BA(2.8 - 0.2 * k, 1.05 + 0.16 * k), BF + 2.98), 0.05, 0.05, "lumber#c39a5e@0.3") for k in range(5)]
m = b.on(*BA(0, 0), BF); poster(m, bs, *bq(bs, -2.3, -BV + 0.18), BF, ("BEFORE YOU GO",), ("VEST ON", "NO GLASS", "MIND THE DAM", "MIND THE SWAN"), 0.7, 0.9, CREAM, "paint#3f5f4d@0.2"); tools(m, bn, *bq(bn, -0.3, BV - 0.18), BF, 1.4, 0.9, 7, 1.3); tube_lamp(h, *BA(-0.6, 0), BF + 2.74, "sheds", "x", candela=420)
solid(h, "bo.k", bw, *bq(bw, -BU + 0.55, -1.75), BF, 0.9, 0.6, 1.0, 0, draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "planks#7a6040@0.45", "z-"), m.box((-0.2, -0.15, t / 2), (0.15, 0.15, t / 2 + 0.18), GREEN)))
