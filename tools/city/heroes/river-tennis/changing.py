# The changing rooms on their terrace beside the courts: two rooms, a passage with the umpires' desk, a red roof with a view.
KZ = Frame(-33.68, -45.32, math.radians(-14.9)); KF, KR, K = 1.08, 4.1, KZ; KX, KY = 4.45, 7.42; KN, KS, KE, KW = [Frame(0, 0, KZ.angle + a) for a in (0, math.pi, -math.pi / 2, math.pi / 2)]
kp = lambda F, u, v: sgn(F, *K(u, v)); ku = lambda F, u0, u1, v: sorted((kp(F, u0, v)[0], kp(F, u1, v)[0])); RB = "brickRed#9c5a48@0.35"; TILE = "tileFloor#b9c4bf@0.2"
KA = Walls(h, "ka", [("north", K(-KX, KY)), ("east", K(KX, KY)), ("south", K(KX, -KY)), ("west", K(-KX, -KY))], {
    "north": [win(4.45, 3.0, 0.6, 2.95, 3, 1, frame=CHAR)], "south": [win(4.45, 3.0, 0.6, 2.95, 3, 1, frame=CHAR)],
    "east": [way(KY, KF, 1.4, 2.3, **DOOR), win(3.0, 2.4, 0.6, 2.95, 2, 1, frame=CHAR), way(12.6, KF, 1.15, 2.25, **DOOR)], "west": [way(KY, KF, 1.4, 2.3, **DOOR), way(2.2, KF, 1.15, 2.25, **DOOR), win(11.8, 2.4, 0.6, 2.95, 2, 1, frame=CHAR)]},
    [(-0.4, KR - 0.05, 0)], [(-0.4, KF + 0.02, CONC, 0.05), (KF + 0.02, KR - 0.3, RB, 0.0), (KR - 0.3, KR - 0.05, "concrete#c4bcab@0.4", 0.07)], [(KF, 2.3, "tileFloor#d8dcd2@0.2"), (2.3, KR, PLAST)], 0.25, "studBrick", None, 3.0)
kr = lambda u0, v0, u1, v1: [K(u0, v0), K(u1, v0), K(u1, v1), K(u0, v1)]
plate(h, "ka.f", [kr(-KX, -KY, KX, KY)], KF, 0.7, "slab", 0, TILE, None, step=5.2)
for v in (1.25, -1.25): iwall(h, f"ka.i{v}", K(-KX + 0.2, v), K(KX - 0.2, v), [(KF, KR - 0.25, 0)], [way(2.0 if v > 0 else 6.5, KF, 1.2, 2.2, frame=CHAR, solid="paint#4b2f55@0.3")], [(KF, 2.3, "tileFloor#d8dcd2@0.2"), (2.3, KR, PLAST)], [(KF, 2.3, "tileFloor#d8dcd2@0.2"), (2.3, KR, PLAST)], 0.16, "block", 3.0, base=None)
flat_roof(h, "ka.r", [kr(-KX - 0.35, -KY - 0.35, KX + 0.35, KY + 0.35)], KR + 0.15, 1, "tileFloor#b86a58@0.4", PLAST, thick=0.22, step=4.4, build="concrete")
rest(pieces(h, "ka.r"), lambda p: nearest(walls_("ka.north", "ka.south", "ka.east", "ka.west", "ka.i"), p, 4), 0.5)
KT = KR + 0.15; W2 = [(-KX - 0.3, -KY - 0.3), (KX + 0.3, -KY - 0.3), (KX + 0.3, KY + 0.3), (-KX - 0.3, KY + 0.3)]
def krail(n, a, c): k = max(1, round(math.dist(a, c) / 3.8)); [fence(h, f"{n}{i}", (*K(*[a[j] + (c[j] - a[j]) * i / k for j in (0, 1)]), KT), (*K(*[a[j] + (c[j] - a[j]) * (i + 1) / k for j in (0, 1)]), KT), 2, material=PLUMD) for i in range(k)]
krail("kr.w", W2[0], W2[3]); krail("kr.e", W2[1], W2[2]); krail("kr.n", (-KX - 0.3, KY + 0.3), (2.9, KY + 0.3)); krail("kr.s", (-2.9, -KY - 0.3), (KX + 0.3, -KY - 0.3))
# Two steel stairs to the roof, one at each end.
for n, u0, u1, o in (("n", -1.9, 2.95, 1), ("s", 1.9, -2.95, -1)):
    v = o * (KY + 1.0); g = land(*K(u0, v)); k = 1 if u1 > 0 else -1; stair_to(h, f"ks.{n}", (*K(u0 - k * 0.3, v), g), (*K(u1, v), KT), 1.15, 0); q = plate(h, f"ks.{n}l", [kr(min(u1, u1 + k * 1.35), min(v + o * 0.6, o * (KY + 0.36)), max(u1, u1 + k * 1.35), max(v + o * 0.6, o * (KY + 0.36)))], KT, 0.12, "steelDeck", 1, "steel#5c5f61@0.35", CHAR, step=5, supports=f"ks.p{n}0,ks.p{n}1")
    for i, u in enumerate((u1 + k * 0.1, u1 + k * 1.2)): x, y = K(u, v + o * 0.5); post(h, f"ks.p{n}{i}", x, y, land(x, y) - 0.2, KT - 0.12, 0, 0.06)
    fence(h, f"ks.{n}f0", (*K(u1, v + o * 0.57), KT), (*K(u1 + k * 1.33, v + o * 0.57), KT), 2, material=PLUMD, supports=f"ks.{n}l.0"); fence(h, f"ks.{n}f1", (*K(u1 + k * 1.33, v - o * 0.6), KT), (*K(u1 + k * 1.33, v + o * 0.57), KT), 2, material=PLUMD, supports=f"ks.{n}l.0")
# ---- Two rooms alike in plan and unlike in order: lockers, benches with cages above, showers behind a wall, basins.
def shower(m, w, d, t):
    e = -t / 2; m.box((-w / 2, d / 2 - 0.06, e), (w / 2, d / 2, t / 2), "tileFloor#7f9fa0@0.15"); n = round(w / 1.0)
    for i in range(n): x = -w / 2 + (i + 0.5) * w / n; m.tube((x, d / 2 - 0.1, e + 0.9), (x, d / 2 - 0.1, e + 2.05), 0.015, STEEL, 6); m.beam((x, d / 2 - 0.1, e + 2.05), (x, d / 2 - 0.4, e + 2.1), 0.025, 0.025, STEEL); m.lathe([(0.0, 0.05), (0.08, 0.0), (0, 0)], (x, d / 2 - 0.4, e + 2.05), STEEL, 8); m.box((x - 0.06, d / 2 - 0.14, e + 1.0), (x + 0.06, d / 2 - 0.06, e + 1.1), STEEL)
def hooks(m, w, d, t, seed):
    e = -t / 2; q = random.Random(seed); [m.box((-w / 2, -0.2 + k * 0.15, e + 0.42), (w / 2, -0.08 + k * 0.15, e + 0.46), OAK) for k in range(3)]; [m.box((x - 0.03, -0.2, e), (x + 0.03, 0.2, e + 0.42), CHAR, "z-") for x in (-w / 2 + 0.2, w / 2 - 0.2)]; m.box((-w / 2, 0.22, e + 1.5), (w / 2, 0.25, e + 1.6), OAK); [m.box((x - 0.03, 0.2, e), (x + 0.03, 0.25, e + 1.62), CHAR, "z-") for x in (-w / 2 + 0.05, w / 2 - 0.05)]
    for i in range(int(w / 0.32)):
        x = -w / 2 + 0.2 + i * 0.32; m.box((x - 0.015, 0.12, e + 1.52), (x + 0.015, 0.22, e + 1.55), STEEL)
        if q.random() < 0.4: c = q.choice((PLUM, "canvas#e6e2d4@0.2", "canvas#2f5577@0.3", "canvas#a8281e@0.3")); m.box((x - 0.12, 0.08, e + 0.85), (x + 0.12, 0.2, e + 1.54), c)
    if q.random() < 2: x = q.uniform(-0.5, 0.5); [m.box((x + o, -0.15, e), (x + o + 0.1, 0.12, e + 0.1), WHITE) for o in (0, 0.14)]
for t, o in (("a", 1), ("b", -1)):
    F, B_ = (KN, KS) if o > 0 else (KS, KN); y = lambda v: o * v; a, c = (-4.2, -0.6) if o > 0 else (0.6, 4.2)
    solid(h, f"k{t}.sh", F, *kp(F, 2.3 * o, y(6.81)), KF, 3.6, 0.7, 2.2, 0, draw=shower); iwall(h, f"k{t}.w", K(o * 0.35, y(7.2)), K(o * 0.35, y(5.2)), [(KF, KF + 2.1, 0)], [], [(KF, 3.4, "tileFloor#7f9fa0@0.15")], [(KF, 3.4, "tileFloor#7f9fa0@0.15")], 0.12, "block", 3.0, base=None); lockers(h, f"k{t}.l", F, *ku(F, a, c, y(7.15)), kp(F, 0, y(7.15))[1], KF, 0, open_=(1, 4) if o > 0 else (2,), seed=3 + o, colour=PLUMD); sinks(h, f"k{t}.s", B_, *ku(B_, o * 0.9, o * 2.9, y(1.35)), kp(B_, 0, y(1.36))[1], KF, 0)
    solid(h, f"k{t}.b0", F, *kp(F, -1.0 * o, y(3.8)), KF, 2.6, 0.5, 1.65, 0, "woodPost", draw=lambda m, w, d, t_: hooks(m, w, d, t_, 5 + o)); x, v_ = K(2.4 * o, y(5.0)); m = b.on(x, v_, KF); m.box((x - 0.18, v_ - 0.18, KF + 0.002), (x + 0.18, v_ + 0.18, KF + 0.01), CHAR, "z-"); basket(m, *K(-0.2 * o, y(1.8)), KF)
    for u in (-2.2, 2.2): tube_lamp(h, *K(u, y(4.4)), KR - 0.08, "changing", candela=360, radius=7, light=u > 0)
cz = b.on(*K(0, 0), KF); board(cz, KN, *kp(KN, 2.6, 1.16), KF, 1.2, 0.7, ["UMPIRES", "KEEP YOUR HATS"], CREAM, PLUMD, 0.15); desk(h, "kc.d", KN, *kp(KN, 1.6, 0.75), KF, 0, 1.4, 0.6, on=False, seed=9); poster(cz, KS, *kp(KS, -2.6, -1.16), KF, ("LADIES",), ("RIGHT DOOR", "STUCK: KICK IT"), 0.55, 0.7, CREAM, PLUMD); tube_lamp(h, *K(0, 0), KR - 0.08, "changing", candela=300, radius=6)
# ---- The red roof: tables under parasols, chairs turned to the courts, a rack of deck chairs.
def parasol(m, w, d, t): e = -t / 2; m.box((-0.25, -0.25, e), (0.25, 0.25, e + 0.08), CHAR, "z-"); m.tube((0, 0, e), (0, 0, t / 2), 0.025, OAK, 6); m.lathe([(0.55, 0.72), (0.55, 0.76), (0, 0.76)], (0, 0, e), "paint#e6e2d6@0.2", 12); m.lathe([(1.35, 1.95), (0.0, 2.4)], (0, 0, e), "canvas#6d4a78@0.4", 10); m.lathe([(0.0, 2.37), (1.35, 1.92)], (0, 0, e), "canvas#4b2f55@0.4", 10)
for i, (u, v) in enumerate(((-1.6, 3.6), (-1.2, -3.4))): x, y = K(u, v); p = solid(h, f"kt.t{i}", N, x, y, KT, 1.1, 1.1, 2.4, 2, "woodPost", draw=parasol); m = b.on(x, y, KT); [chair(m, KW, *kp(KW, u + a, v + c), KT, t_) for a, c, t_ in ((-0.1, 1.1, 0.4), (0.9, -0.3, 1.8), (0.1, -1.1, 2.9))]
x, y = K(3.2, 0.4); rooftop(h, "kt.ac", x, y, KT, 1.6, 1.2, 1.1, storey=2, turn=KZ.angle)
words_ = lambda e, at, z_, t, high, fit: (lambda q: q[0].text(t, q[1](0, -0.03, z_), high, CREAM, 0.0, right=q[1].way(1, 0), fit=fit))(outer(KA, e, at, z_)); words_("west", KY + 2.6, 3.35, "CHANGING ROOMS", 0.3, 3.0); words_("east", KY - 2.4, 3.35, "CHANGING ROOMS", 0.3, 3.0); sconce(h, KA, "west", KY + 1.0, 3.3, "doors"); sconce(h, KA, "east", KY - 1.0, 3.3, "doors"); sconce(h, KA, "west", 3.1, 3.3, "doors"); sconce(h, KA, "east", 11.6, 3.3, "doors")
for t, o in (("a", 1), ("b", -1)):  # along the west side: a second bench, a mirror with a shelf, bags in a heap
    y = lambda v: o * v; F = KE if o > 0 else KW; u = -3.95 * o
    solid(h, f"k{t}.b1", KW if o > 0 else KE, *kp(KW if o > 0 else KE, u, y(4.2)), KF, 2.6, 0.5, 1.65, 0, "woodPost", draw=lambda m, w, d, t_: hooks(m, w, d, t_, 11 + o)); m = b.on(*K(-2.6 * o, y(2)), KF); extinguisher(m, *(lambda G_: (G_, *kp(G_, 4.18 * o, y(2.1))))(KE if o > 0 else KW), KF)
    for i, (du, dv, c) in enumerate(((0.0, 0.0, PLUM), (0.45, 0.12, "canvas#2f5577@0.3"), (0.2, 0.05, "canvas#a8281e@0.3"))): x, y_ = K((0.6 + du) * o, y(2.3 + dv)); m.box((x - 0.28, y_ - 0.16, KF + (0.0 if i < 2 else 0.26)), (x + 0.28, y_ + 0.16, KF + (0.26 if i < 2 else 0.5)), c, "z-" if i < 2 else "")
bench("kc.b", KS, *kp(KS, -0.6, -0.9), KF, 1.8, seed=12); poster(cz, KN, *kp(KN, 0.4, 1.16), KF, ("LOST", "AND FOUND"), ("ONE SHOE, LEFT", "ONE KING, TIN"), 0.55, 0.75, CREAM, PLUMD); pins(cz, KS, *kp(KS, 1.6, -1.16), KF, 1.4, 0.9, 6); plant(cz, *K(4.0, 0.9), KF, 1.0, 0.3, seed=5)
