# Ways up: three flights round the outside, the painters' scaffold with the open roof plate above it, a gangway to the east side.
ALU, DECKW, TREAD = "steel#9aa0a2@0.25", "planks#8f7350@0.45", "steel#5c5f61@0.35"
# ---- Outside, clockwise from the yard over sides 0, 19 and 18.
RO = zr(R) + 0.02; g0 = land(*side(0, -1.95, 0.85)); step_ = (RO - g0 - 0.02) / 3; WO, OO = 1.15, 0.72; zl = [g0 + 0.02 + step_ * i for i in range(4)]
SK = (0, 19, 18)
for i, k in enumerate(SK):
    a, c = side(k, -1.9, OO), side(k, 1.92, OO); stair_to(h, f"os.{i}", (*a, zl[i]), (*c, zl[i + 1]), WO, 0 if i == 0 else 1, rails=(1,), tread=TREAD, side="paint#5b6a70@0.3")
for i, k in enumerate(SK):  # landings on the corners, on posts
    k2 = k - 1; last = i == 2; o0, o1 = OO - WO / 2 - 0.1, OO + WO / 2; pts = [side(k, 1.9, o0), side(k, 1.9, o1), vert(k2, (15.0 + o1) / math.cos(A18 / 2)), side(k2, -1.88 if not last else -1.0, o1), side(k2, -1.88 if not last else -1.0, o0), vert(k2, (15.0 + o0) / math.cos(A18 / 2))]
    for j, (t, kk) in enumerate(((2.0, k), (-1.95, k2))): x, y = side(kk, t, o1 - 0.06); post(h, f"os.p{i}{j}", x, y, land(x, y) - 0.1, zl[i + 1] - 0.12, 0, 0.06, "paint#5b6a70@0.3")
    p = plate(h, f"os.l{i}", [pts], zl[i + 1], 0.12, "steelDeck", 1, TREAD, "paint#5b6a70@0.3", step=9, supports=f"os.p{i}0,os.p{i}1,{near_(SH, f's{k % 20}', 0.3, 3)}"); rest(p, lambda q: cols_(f"os.p{i}") + [SH.at(f"s{k % 20}", 0.4, 2)[1]], 0.5)
    c = vert(k2, (15.0 + o1 - 0.03) / math.cos(A18 / 2)); fence(h, f"os.f{i}a", (*side(k, 1.95, o1 - 0.03), zl[i + 1]), (*c, zl[i + 1]), 1, supports=f"os.l{i}.0"); fence(h, f"os.f{i}b", (*c, zl[i + 1]), (*side(k2, -1.93 if not last else -1.02, o1 - 0.03), zl[i + 1]), 1, supports=f"os.l{i}.0")
    if last: fence(h, "os.fend", (*side(k2, -1.03, o1 - 0.05), zl[3]), (*side(k2, -1.03, 0.3), zl[3]), 1, supports="os.l2.0")
for i, k in enumerate(SK): f, p = SH.at(f"s{k % 20}", 2.4, 3 * i + 1.5); m = f.mesh(p, False, "st"); [m.beam((2.375 + t, 0.0, zl[i] + (t + 1.9) / 3.82 * step_ - 0.12), (2.375 + t, 0.2, zl[i] + (t + 1.9) / 3.82 * step_ - 0.12), 0.06, 0.06, CHAR) for t in (-1.2, 0.0, 1.2)]
# ---- Round the roof a rail, open where the stair arrives.
for k in range(20):
    a, c = vert(k - 1, R - 0.05), vert(k, R - 0.05); e = zr(R)
    if k == 17: m_ = side(17, -0.95, -0.05); fence(h, "rr.17", (*a, e), (*m_, e), 2, 1.1, supports="rf.a17.0.0"); continue
    if k == 18: continue
    fence(h, f"rr.{k}", (*a, e), (*c, e), 2, 1.1, supports=f"rf.a{k}.0.0")
m_ = side(18, 1.1, -0.05); fence(h, "rr.18", (*vert(18, R - 0.05), zr(R)), (*m_, zr(R)), 2, 1.1, supports="rf.a18.0.0")
# ---- The scaffold: three flights in three lanes, two decks. It stands at -x; the last flight comes out through the roof.
L1, L2 = 3.25, 6.2; XA, XB = -11.05, -7.2
tube = lambda x, y, z0, z1, n: post(h, n, x, y, z0, z1, 0, 0.035, ALU)
for i, x in enumerate((-12.55, XA, XB, -5.65)):
    for j, y in enumerate((-1.95, 1.95)): tube(x, y, F, (L1 if i < 2 else L2) + (1.05 if i in (0, 3) else -0.1), f"sc.p{i}{j}")
stair_to(h, "sc.s0", (XB, 1.28, F), (XA, 1.28, L1), 1.15, 0, tread=DECKW, side=ALU); stair_to(h, "sc.s1", (XA, -1.28, L1), (XB, -1.28, L2), 1.15, 1, tread=DECKW, side=ALU); stair_to(h, "sc.s2", (XB + 0.02, 0, L2), (-11.18, 0, zr(11.2)), 1.15, 1, rails=(), tread=DECKW, side=ALU, supports="sc.l1.0,sc.p20,sc.p21")
plate(h, "sc.l0", [(-12.6, -1.95, XA, 1.95)], L1, 0.1, "woodFloor", 1, DECKW, DECKW, step=5, supports="sc.p00,sc.p01,sc.p10,sc.p11"); plate(h, "sc.l1", [(XB, -1.95, -5.6, 1.95)], L2, 0.1, "woodFloor", 1, DECKW, DECKW, step=5, supports="sc.p20,sc.p21,sc.p30,sc.p31")
for n, a, c, z_, st in (("a", (-12.55, -1.9), (-12.55, 1.9), L1, 1), ("b", (-12.5, 1.92), (XA, 1.92), L1, 1), ("c", (-12.5, -1.92), (XA, -1.92), L1, 1), ("c1", (XA + 0.02, -0.62), (XA + 0.02, 0.62), L1, 1), ("d", (XB, 1.92), (-5.65, 1.92), L2, 1), ("e", (XB, -1.92), (-5.65, -1.92), L2, 1), ("f", (-5.65, 0.62), (-5.65, 1.9), L2, 1), ("g", (-5.65, -1.9), (-5.65, -0.62), L2, 1), ("h", (XB - 0.02, 0.62), (XB - 0.02, 1.9), L2, 1)): fence(h, "sc.r" + n, (*a, z_), (*c, z_), st, material=ALU)
m = b.on(-9, 0, F); [m.beam((x0, y, z0), (x1, y, z1), 0.04, 0.04, ALU, caps=False) for y in (-1.95, 1.95) for x0, x1, z0, z1 in ((-12.55, XA, F + 0.2, L1 - 0.2), (XB, -5.65, F + 0.2, L1), (-5.65, XB, L1, L2 - 0.2))]; [m.box((x - 0.15, y - 0.15, F), (x + 0.15, y + 0.15, F + 0.05), DECKW, "z-") for x in (-12.55, XA, XB, -5.65) for y in (-1.95, 1.95)]
for i, a_ in enumerate((9, 10)):  # rails beside the open plate
    a, c = vert(a_, 7.25), vert(a_, 11.1); fence(h, f"rr.h{i}", (*a, zr(7.25)), (*c, zr(11.1)), 2, 1.0, supports=f"rf.b{9 if i == 0 else 11}.0.0")
fence(h, "rr.hc", (*vert(9, 7.1), zr(7.1)), (*vert(10, 7.1), zr(7.1)), 2, 1.0, supports="rf.c10.0.0")
# ---- Gangway from the upper deck past the middle to the east, two flights down in the painted half.
cx = [-5.6, -1.9, 1.9, 5.7]
for i in (1, 2): [post(h, f"gw.p{i}{j}", cx[i], y, F, L2 - 0.1, 0, 0.045, ALU) for j, y in enumerate((-0.6, 0.6))]
[post(h, f"gw.p3{j}", 5.75, y, F, L2 - 0.1, 0, 0.045, ALU) for j, y in enumerate((-0.62, 1.95))]; [post(h, f"gw.p4{j}", 7.15, y, F, L2 - 0.1, 0, 0.045, ALU) for j, y in enumerate((-0.62, 1.95))]
for i in range(3): grate(h, f"gw.g{i}", cx[i], -0.6, cx[i + 1], 0.6, L2, 1, [f"gw.p{i}0", f"gw.p{i}1", f"gw.p{i + 1}0", f"gw.p{i + 1}1"] if i else ["sc.p30", "sc.p31", "gw.p10", "gw.p11"], step=9); [fence(h, f"gw.r{i}{o}", (cx[i], o * 0.58, L2), (cx[i + 1], o * 0.58, L2), 1, supports=f"gw.g{i}.0", material=ALU) for o in (-1, 1)]
grate(h, "gw.d", 5.7, -0.62, 7.15, 1.95, L2, 1, ["gw.p30", "gw.p31", "gw.p40", "gw.p41"], step=9); fence(h, "gw.dw", (5.73, 0.62, L2), (5.73, 1.95, L2), 1, supports="gw.d.0", material=ALU); fence(h, "gw.ds", (5.73, -0.6, L2), (7.1, -0.6, L2), 1, supports="gw.d.0", material=ALU); fence(h, "gw.dn", (5.73, 1.93, L2), (7.1, 1.93, L2), 1, supports="gw.d.0", material=ALU); fence(h, "gw.de", (7.13, -0.6, L2), (7.13, 0.68, L2), 1, supports="gw.d.0", material=ALU)
stair_to(h, "gw.s1", (10.95, 1.3, L1), (7.15, 1.3, L2), 1.15, 1, tread=TREAD, side=ALU); stair_to(h, "gw.s0", (7.15, -0.02, F), (10.95, -0.02, L1), 1.15, 0, tread=TREAD, side=ALU)
[post(h, f"gw.q{i}{j}", x, y, F, L1 - 0.1, 0, 0.045, ALU) for i, x in enumerate((11.0, 12.45)) for j, y in enumerate((-0.6, 1.9))]; grate(h, "gw.m", 10.95, -0.62, 12.5, 1.92, L1, 1, ["gw.q00", "gw.q01", "gw.q10", "gw.q11"], step=9); fence(h, "gw.me", (12.47, -0.6, L1), (12.47, 1.9, L1), 1, supports="gw.m.0", material=ALU); fence(h, "gw.ms", (11.0, -0.6, L1), (12.45, -0.6, L1), 1, supports="gw.m.0", material=ALU); fence(h, "gw.mn", (11.0, 1.9, L1), (12.45, 1.9, L1), 1, supports="gw.m.0", material=ALU)
