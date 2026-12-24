# The bend of Alamito: lobby with the bow of birch, the lounge behind glass with its forest of light, kitchen, laundry, post room; over them a lounge on every floor.
GM = lab.Frame((P5[0] + P6[0]) / 2, (P5[1] + P6[1]) / 2, math.atan2(P5[1] - P6[1], P5[0] - P6[0])); Z = L[0]; VI = W_ / 2 - T
legstart(A, 0, (-1,), MAROON); legstart(B, 0, (1,), MAROON)
for g, s_, n_, doors in ((A, -1, 2, True), (B, 1, 2, True), (A, 1, 3, False), (B, -1, 3, False)):
    u = n_ * g.P; r.wall(f"{g.name}cw{s_}", g.F(u, s_ * C2), g.F(u, s_ * VI), Z, HI[0], 0, left=1, right=1)
    if doors: H = (0.0, s_ * C2), (u, s_ * C2); r.wall(f"{g.name}cc{s_}", g.F(*H[0]), g.F(*H[1]), Z, HI[0], 0, [{"at": q, **suitedoor("open"), "faces": (1, -1), "hinge": e, "swing": 1 if s_ > 0 else -1} for q, e in ((1.95, 1), (u - 1.95, 0))])
    for q in (0.0, u / 2, u):
        if not doors: column(f"{g.name}col{q:.0f}", *g.F(max(q - 0.02, 0.0) - (0.35 if q == u else 0), s_ * (C2 + 0.12)), 0, g.F.angle, 0.21, collar=TILEWALL if g is B else None)
for i, (u, v) in enumerate(((-4.6, 5.2), (4.7, 4.6), (-3.5, 11.6), (3.9, 11.2))): column(f"mcol{i}", *GM(u, v), 0, 0, 0.24, collar=BIRCH)

# Lobby. One comes in between the maroon walls and looks along the bow of the desk into the glass.
DC = turned(GM, -0.2, 2.6); desk("desk", DC, 3.0, -1.0, 1.0, 9, Z)
m = b.on(*DC(0, 0.8), Z); r.chair(m, turned(DC, 0.5, 0.9, 0.3), Z, "paint#2f3236@0.1", R_.NAVY); r.chair(m, turned(DC, -1.3, 0.6, -0.2), Z, "paint#2f3236@0.1", R_.NAVY)
for a, zz in ((-0.45, 0.75), (0.3, 0.75)): q = turned(DC, 2.45 * math.sin(a), 2.45 * math.cos(a), -a + math.pi); r_m = b.on(q.x, q.y, Z); q.box(r_m, (-0.26, -0.02, Z + 0.86), (0.26, 0.02, Z + 1.2), DARK_); q.box(r_m, (-0.09, -0.06, Z + 0.745), (0.09, 0.06, Z + 0.87), DARK_, "z-"); r.quadon(r_m, q, -0.24, Z + 0.88, 0.24, Z + 1.18, 0.023, "paint#22384a@0!0.12")
q = turned(DC, 2.84 * math.sin(0.72), 2.84 * math.cos(0.72), -0.72); q.box(b.on(q.x, q.y, Z), (-0.2, -0.13, Z + 1.09), (0.2, 0.13, Z + 1.22), R_.CARD if hasattr(R_, "CARD") else "paint#b08d5f@0.2", "z-"); b.on(q.x, q.y, Z).text("STAY CARDS", q(0, 0.133, Z + 1.13), 0.05, DARK_, 0.002, right=q.way(-1, 0), fit=0.36)
MW = by(A.F, -0.075, -4.3, "u-"); m = b.on(*MW(0, 0.5), Z); m.text("ALAMITO", MW(0, 0.0, Z + 1.75), 0.86, BIRCH, 0.05, right=MW.way(-1, 0), fit=5.2); m.text("HOME UNTIL MAY", MW(0, 0.0, Z + 1.38), 0.18, "paint#cdb9a4@0.05", 0.01, right=MW.way(-1, 0), fit=3.4)
MB = by(B.F, -0.075, 4.3, "u-"); m = b.on(*MB(0, 0.5), Z); r.cork(m, turned(MB, 0.0, 0), Z + 1.05, 3.6, 1.3, seed=8, title="WHO IS STILL HERE", fit=3.2)
for u in (-2.35, 2.35): r.bag(m, turned(MB, u, 0.1), Z, int(u > 0))
r.suitcase(m, turned(MB, -2.7, 0.75, 0.3), Z, False, 2) if True else None
rr = random.Random(4); SPOTS = [GM(-5.4 + 0.92 * i + rr.uniform(-0.25, 0.25), 1.0 + 0.95 * j + rr.uniform(-0.25, 0.25)) for j in range(4) for i in range(12) if rr.random() < 0.72]; tubes(SPOTS, 0, 3)
for u, v, cd in ((-3.6, 2.6, 900), (0.2, 3.0, 1100), (3.9, 2.4, 900)): kit.light((*GM(u, v), Z + 2.7), "#ffe6bf", cd, 9.5, "lobby")
for u, v in ((-2.0, 7.6), (2.2, 7.6), (0.0, 10.6), (-5.5, 9.6), (4.8, 9.2)): lamp(turned(GM, u, v), 0, 1.6, 0.16, 620, 9.0, "lobby")
r.exit(b.above(*T_(0, -0.6), Z), turned(T_, 0, -0.6, 0), HI[0] - 0.9) if False else None
rug(T_, -1.6, -3.0, 1.6, -0.45, Z, "carpet#33363a@0.3")

for k in range(7):
    for p_, q_ in ((B0, Q3), (P4, P5), (P6, P7)): skin(p_, q_, k, MAROON)
def bow(C, r0, r1, a0, a1, n, z, mat):
    for i in range(n): e = [a0 + (a1 - a0) * j / n for j in (i, i + 1)]; q = [C(rr_ * math.sin(a), rr_ * math.cos(a)) for rr_, a in ((r0, e[0]), (r1, e[0]), (r1, e[1]), (r0, e[1]))]; b.on(*C((r0 + r1) / 2 * math.sin((e[0] + e[1]) / 2), (r0 + r1) / 2 * math.cos((e[0] + e[1]) / 2)), z).face([(*c, z + 0.005) for c in q], mat, (0, 0, 1))
bow(DC, 3.25, 3.75, -1.25, 1.25, 16, Z, "tileFloor#6b2730@0.1"); bow(DC, 4.1, 4.2, -1.35, 1.35, 16, Z, "tileFloor#6f716f@0.1"); bow(DC, 4.8, 4.85, -1.4, 1.4, 16, Z, "tileFloor#6f716f@0.1")

# The lounge: a blue streaked carpet, the red bow of a sofa, tubes of light, glass from floor to ceiling.
LF, LU = A.F, 3 * A.P; rug(LF, 0.02, C2 - 0.1, LU - 0.08, VI, Z, CARPET, 4.0); streaks(LF, 0.2, C2, LU - 0.2, VI - 0.2, Z, 46, 9)
SC = turned(LF, 3.9, 4.6, math.pi); redsofa("bow", SC, 2.05, -1.45, 1.45, 8, Z); r.lowtable(b.on(SC.x, SC.y, Z), SC, Z, 1.2, 0.8, 0.38, BIRCH, 3)
S2 = turned(LF, 8.6, 3.9, 0.0); redsofa("bow2", S2, 1.3, -0.9, 0.9, 4, Z); r.lowtable(b.on(S2.x, S2.y, Z), turned(S2, 0, 0.2), Z, 0.7, 0.7, 0.4, BIRCH, 1)
for i, (u, v) in enumerate(((1.0, 6.4), (1.7, 5.5), (6.6, 6.5))): b.on(*LF(u, v), Z).lathe([(0.3, 0.0), (0.42, 0.2), (0.3, 0.42), (0.0, 0.36)], LF(u, v, Z), ("canvas#8c6b3a@0.2", "canvas#5b6f86@0.2", "canvas#8c6b3a@0.2")[i], 7)
rr = random.Random(8); tubes([LF(0.7 + 0.95 * i + rr.uniform(-0.25, 0.25), 1.8 + 1.0 * j + rr.uniform(-0.25, 0.25)) for j in range(6) for i in range(10) if rr.random() < 0.55], 0, 5)
for u, v in ((2.6, 4.2), (6.6, 3.0), (8.8, 5.4)): kit.light((*LF(u, v), Z + 2.6), "#ffe3b8", 850, 9.0, "commons")
W3 = by(LF, LU - 0.075, 4.2, "u-"); m = b.on(*W3(0, 0.4), Z); r.quadon(m, W3, -3.15, Z + 0.1, 3.15, HI[0], 0.002, MAROON); m.text("STAY", W3(0.0, 0.004, Z + 1.5), 1.3, "paint#e8dfd0@0.05", 0.02, right=W3.way(-1, 0), fit=4.6); r.screen(m, W3, Z, 0)

# The kitchen: maroon tiles, two steel hoods, the angular white stone, a table for twelve by the glass.
KF, KU = B.F, 3 * B.P; rug(KF, 0.02, -C2 + 0.1, KU - 0.08, -VI, Z, "tileFloor#9b9a94@0.1", 4.0); KW = by(KF, KU - 0.072, -4.2, "u-"); m = b.on(*KW(0, 0.4), Z); r.quadon(m, KW, -3.15, Z, 3.15, HI[0], 0.003, TILEWALL)
for i, u in enumerate((-1.25, 1.25)): range_(f"range{i}", turned(KW, u, 0.0), Z)
cabinets("cabm", KW, Z, 0, 1.5, sink=True); cabinets("cabl", turned(KW, -2.2, 0), Z, 0, 0.9); icebox("ice", turned(KW, 2.25, 0), Z); island("stone", turned(KF, KU - 3.3, -4.0, math.pi / 2 + 0.06), Z, [(-1.9, -0.45), (1.5, -0.75), (1.95, 0.3), (-0.4, 0.75), (-1.55, 0.6)])
IS = turned(KF, KU - 3.3, -4.0, math.pi / 2 + 0.06); [stool(b.on(*IS(u, 1.05), Z), turned(IS, u, 1.05), Z) for u in (-1.2, -0.4, 0.5)]; m = b.on(IS.x, IS.y, Z); m.lathe([(0.1, 0.0), (0.2, 0.09), (0.18, 0.09), (0.0, 0.02)], IS(0.6, 0.0, Z + 0.95), "paint#4a7fa0@0.05", 8); r.flat(m, IS, -1.1, -0.2, -0.8, 0.2, Z + 0.956, R_.PAPER)
LT = turned(KF, 2.6, -4.1, math.pi / 2); longtable(b.on(LT.x, LT.y, Z), LT, Z, 4.8, 1.0); seats(LT, Z, 4.8, 1.0, 6, 5, 0.25, R_.NAVY); m = b.on(LT.x, LT.y, Z); [m.lathe([(0.12, 0.0), (0.13, 0.012), (0.0, 0.006)], LT(u, v, Z + 0.75), R_.WHITE, 7) for u, v in ((-1.9, 0.28), (-1.1, -0.28), (0.4, 0.27))]; LT.box(m, (1.2, -0.3, Z + 0.75), (1.9, 0.2, Z + 0.79), "paint#a02c2c@0.1", "z-")
for u in (-1.6, 0.0, 1.6): x, y = LT(u, 0); m = b.above(x, y, Z); m.beam((x, y, Z + 2.1), (x, y, HI[0]), 0.01, 0.01, DARK_, up=(1, 0, 0), caps=False); m.lathe([(0.24, 0.0), (0.05, 0.2), (0.0, 0.22)], (x, y, Z + 1.95), DARK_, 9); m.face([(x + 0.22 * math.cos(-j * 0.7), y + 0.22 * math.sin(-j * 0.7), Z + 1.955) for j in range(9)], "paint#ffe9c2@0!0.8", (0, 0, -1))
kit.light((*LT(0, 0), Z + 1.8), "#ffdfae", 700, 7.5, "commons"); [lamp(turned(KF, KU - 2.6, v, math.pi / 2), 0, 1.8, 0.16, 620, 8.0, "commons") for v in (-2.4, -5.6)]
laundry(B.F, 0.08, 2 * B.P - 0.08, C2 + 0.08, VI); postroom(A.F, 0.08, 2 * A.P - 0.08, -VI, -C2 - 0.08) if False else postroom(turned(A.F, 2 * A.P, 0, math.pi), 0.08, 2 * A.P - 0.08, C2 + 0.08, VI)

# Floors two to seven.
FL = turned(GM, 0.2, 0)
for k in range(1, 7):
    floorlounge(FL, k, ("tv", "study", "game")[(k - 1) % 3]); [lamp(turned(GM, u, v), k, 1.6, 0.16, 560, 9.0) for u, v in ((-2.4, 8.4), (2.6, 8.0), (0.0, 11.8), (-5.6, 10.6))]; streaks(GM, -5.0, 6.2, 5.0, 11.0, L[k], 14, k)
    MW = by(A.F, -0.075, -4.3, "u-"); m = b.on(*MW(0, 0.5), L[k]); r.quadon(m, MW, -2.9, L[k] + 0.1, 2.9, HI[k], 0.002, MAROON); r.cork(m, turned(MW, 0, 0), L[k] + 1.1, 2.2, 1.1, seed=k + 60, title=("QUIET HOURS", "MOVIE NIGHT", "BIKE FOR SALE", "FLOOR MEETING", "WATER THE PLANT", "WHO TOOK MY PAN")[k - 1], fit=1.9)
    for i, (x, y) in enumerate((GM(-4.6, 5.9), GM(4.7, 5.6))): column(f"mc{k}{i}", x, y, k, 0, 0.2)
