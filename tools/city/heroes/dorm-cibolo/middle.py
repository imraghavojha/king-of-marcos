# The bend of Cibolo: hall, the long table that runs through the wall into the glass room, kitchen, lounge, laundry, post room; over them a lounge on every floor.
Z = L[0]; VA, VB_ = WE / 2 - T, WS / 2 - T; TV = {A: VA, B: VB_}
legstart(A, 0, (1,), MAROON); legstart(B, 0, (-1,), MAROON)
for g, s_, n_, doors in ((A, 1, 2, True), (B, -1, 2, True), (A, -1, 3, False), (B, 1, 3, False)):
    u = n_ * g.P; r.wall(f"{g.name}cw{s_}", g.F(u, s_ * C2), g.F(u, s_ * TV[g]), Z, HI[0], 0, left=1, right=1)
    if doors: r.wall(f"{g.name}cc{s_}", g.F(0.0, s_ * C2), g.F(u, s_ * C2), Z, HI[0], 0, [{"at": q, **suitedoor("open"), "faces": (1, -1), "hinge": e, "swing": 1 if s_ > 0 else -1} for q, e in ((1.95, 1), (u - 1.95, 0))])
    for q in (0.0, u / 2, u):
        if not doors: column(f"{g.name}col{q:.0f}", *g.F(max(q - 0.02, 0.0) - (0.35 if q == u else 0), s_ * (C2 + 0.12)), 0, g.F.angle, 0.21, collar=TILEWALL if g is B else None)
for i, (u, v) in enumerate(((-2.4, -6.1), (2.5, -6.1))): column(f"mcol{i}", *T_(u, v), 0, 0, 0.24, collar=BIRCH)
column("inner", *T_(2.62, -15.95), 0, 0, 0.26, collar=TILEWALL)

# Hall. The desk is a smaller bow than Alamito's; what draws the eye is the table beside it.
DC = turned(T_, 2.6, -14.0); desk("desk", DC, 2.5, -0.95, 0.95, 8, Z); deskkit(DC, 2.5); bow(DC, 2.8, 3.2, -1.2, 1.2, 14, Z, "tileFloor#6b2730@0.1"); bow(DC, 3.6, 3.7, -1.3, 1.3, 14, Z, "tileFloor#6f716f@0.1")
rr = random.Random(14); tubes([DC(2.35 * math.sin(a) + rr.uniform(-0.2, 0.2), 1.6 * math.cos(a) + rr.uniform(-0.6, 0.6)) for a in [-1.1 + 0.16 * i for i in range(15)]], 0, 4)
MW = by(A.F, -0.075, 4.05, "u-"); m = b.on(*MW(0, 0.5), Z); m.text("CIBOLO", MW(0, 0.0, Z + 1.75), 0.86, BIRCH, 0.05, right=MW.way(-1, 0), fit=5.0); m.text("HOME UNTIL MAY", MW(0, 0.0, Z + 1.38), 0.18, "paint#cdb9a4@0.05", 0.01, right=MW.way(-1, 0), fit=3.4)
MB = by(B.F, -0.075, -3.6, "u-"); m = b.on(*MB(0, 0.5), Z); r.cork(m, MB, Z + 1.05, 2.8, 1.3, seed=18, title="WHO COOKS WHEN", fit=2.4); r.bag(m, turned(MB, -1.8, 0.1), Z, 1); r.suitcase(m, turned(MB, 1.7, 0.1), Z, False, 1)
for u, v, cd in ((2.6, -11.0, 1000), (-1.0, -7.6, 800), (6.0, -9.0, 800)): kit.light((*T_(u, v), Z + 2.8), "#ffe6bf", cd, 9.5, "lobby")
for u, v in ((-0.6, -6.6), (3.6, -6.6), (-1.4, -9.2), (5.4, -9.6)): lamp(turned(T_, u, v), 0, 1.6, 0.16, 620, 9.0, "lobby")
rug(T_, -1.5, -4.6, 1.7, -0.45, Z, "carpet#33363a@0.3")
for k in range(7):
    for p_, q_ in ((W5, E0), (C3_, W5)): skin(p_, q_, k, MAROON) if q_ is not E0 else None

# The lounge in the east wing: blue streaked carpet, red bow, tubes of light. Two openings lead on into the glass room.
LU = 3 * A.P; LF = turned(A.F, LU, 0, math.pi); rug(LF, 0.08, C2 - 0.1, LU - 0.02, VA, Z, CARPET, 4.0); streaks(LF, 0.2, C2, LU - 0.2, VA - 0.2, Z, 46, 19)
SC = turned(LF, 3.3, 4.3, math.pi); redsofa("bow", SC, 2.0, -1.4, 1.4, 8, Z); r.lowtable(b.on(SC.x, SC.y, Z), SC, Z, 1.2, 0.8, 0.38, BIRCH, 3); S2 = turned(LF, 8.3, 3.5, math.pi); redsofa("bow2", S2, 1.25, -0.9, 0.9, 4, Z); r.lowtable(b.on(S2.x, S2.y, Z), S2, Z, 0.7, 0.7, 0.4, BIRCH, 1)
for i, (u, v) in enumerate(((1.0, 6.2), (1.9, 6.5))): b.on(*LF(u, v), Z).lathe([(0.3, 0.0), (0.42, 0.2), (0.3, 0.42), (0.0, 0.36)], LF(u, v, Z), ("canvas#8c6b3a@0.2", "canvas#5b6f86@0.2")[i], 7)
rr = random.Random(28); tubes([LF(0.7 + 0.95 * i + rr.uniform(-0.25, 0.25), 1.8 + 1.0 * j + rr.uniform(-0.25, 0.25)) for j in range(5) for i in range(10) if rr.random() < 0.55], 0, 15)
for u, v in ((2.4, 4.0), (6.2, 3.0), (8.8, 5.0)): kit.light((*LF(u, v), Z + 2.6), "#ffe3b8", 850, 9.0, "commons")
W3 = by(LF, 0.075, 4.05, "u+"); m = b.on(*W3(0, 0.4), Z); r.quadon(m, W3, -3.05, Z + 0.1, 3.05, HI[0], 0.002, MAROON); m.text("SUPPER AT SIX", W3(0.0, 0.004, Z + 2.2), 0.72, "paint#e8dfd0@0.05", 0.02, right=W3.way(-1, 0), fit=5.4); r.screen(m, W3, Z, 1.3)

# The kitchen in the south wing: maroon tiles, two steel hoods, the angular white stone.
KF, KU = B.F, 3 * B.P; rug(KF, 0.02, C2 - 0.1, KU - 0.08, VB_, Z, "tileFloor#9b9a94@0.1", 4.0); KW = by(KF, KU - 0.072, 4.15, "u-"); m = b.on(*KW(0, 0.4), Z); r.quadon(m, KW, -3.1, Z, 3.1, HI[0], 0.003, TILEWALL)
for i, u in enumerate((-1.25, 1.25)): range_(f"range{i}", turned(KW, u, 0.0), Z)
cabinets("cabm", KW, Z, 0, 1.5, sink=True); cabinets("cabl", turned(KW, -2.2, 0), Z, 0, 0.9); icebox("ice", turned(KW, 2.25, 0), Z); IS = turned(KF, KU - 3.0, 4.1, math.pi / 2 - 0.05); island("stone", IS, Z, [(-1.9, -0.45), (1.5, -0.75), (1.95, 0.3), (-0.4, 0.75), (-1.55, 0.6)])
[stool(b.on(*IS(u, 1.05), Z), turned(IS, u, 1.05), Z) for u in (-1.2, -0.4, 0.5)]; m = b.on(IS.x, IS.y, Z); m.lathe([(0.17, 0.0), (0.19, 0.24), (0.17, 0.24), (0.0, 0.18)], IS(0.6, 0.0, Z + 0.95), STEELW, 9); m.lathe([(0.17, 0.0), (0.19, 0.24), (0.17, 0.24), (0.0, 0.18)], IS(1.1, 0.02, Z + 0.95), STEELW, 9); r.flat(m, IS, -1.1, -0.2, -0.6, 0.2, Z + 0.956, "planks#a88a5e@0.1")
[lamp(turned(KF, KU - 2.4, v, math.pi / 2), 0, 1.8, 0.16, 620, 8.0, "commons") for v in (2.4, 5.6)]

# The table. It starts in the kitchen, goes through the wall and ends under the low roof of the glass room: laid for everyone who stayed.
TU, T0, T1 = B.P / 2, 2.3, 13.0; TL = (T1 - T0) / 3; rr = random.Random(24)
for i in range(3):
    LT = turned(KF, TU, T0 + TL * (i + 0.5), math.pi / 2); m = b.on(LT.x, LT.y, Z); longtable(m, LT, Z, TL, 1.0); r.flat(m, LT, -TL / 2 + (0.3 if i == 0 else 0), -0.2, TL / 2 - (0.3 if i == 2 else 0), 0.2, Z + 0.757, "canvas#7a2a30@0.15")
    for j in range(5):
        u = -TL / 2 + TL * (j + 0.5) / 5; v_ = T0 + TL * (i + 0.5) + u
        for s_ in (-1, 1):
            m.lathe([(0.12, 0.0), (0.135, 0.014), (0.0, 0.006)], LT(u, s_ * 0.34, Z + 0.755), R_.WHITE, 7); r.flat(m, LT, u + 0.17, s_ * 0.34 - 0.09, u + 0.19, s_ * 0.34 + 0.09, Z + 0.758, R_.CHROME)
            if j % 2 == 0: LT.box(m, (u - 0.05, s_ * 0.17 - 0.004, Z + 0.755), (u + 0.05, s_ * 0.17 + 0.004, Z + 0.81), R_.PAPER, "z-")
            if abs(v_ - WS / 2) < 0.95 or rr.random() < 0.12: continue
            x, y = LT(u, s_ * rr.uniform(0.86, 0.98)); r.chair(b.on(x, y, Z), lab.Frame(x, y, LT.angle + (math.pi if s_ > 0 else 0) + rr.uniform(-0.15, 0.15)), Z, ("paint#2f3236@0.1", R_.MAPLE)[(i + j) % 2], (None, R_.NAVY)[j % 2])
        if j % 2: m.lathe([(0.045, 0.0), (0.03, 0.05), (0.022, 0.06), (0.022, 0.2), (0.0, 0.21)], LT(u, 0.0, Z + 0.76), "paint#e9dfc6@0.05", 6); m.lathe([(0.0, 0.0), (0.018, 0.025), (0.0, 0.07)], LT(u, 0.0, Z + 0.97), "paint#ffd890@0!1.0", 5)
    kit.light((*LT(0, 0), Z + 1.7), "#ffd49a", 620, 6.5, "table", flicker=0.12)
for v in (3.4, 5.6, 9.2, 10.9, 12.6):
    x, y = KF(TU, v); m = b.above(x, y, Z); t_ = HI[0]; m.beam((x, y, Z + 2.1), (x, y, t_), 0.01, 0.01, DARK_, up=(1, 0, 0), caps=False); m.lathe([(0.24, 0.0), (0.05, 0.2), (0.0, 0.22)], (x, y, Z + 1.95), DARK_, 9); m.face([(x + 0.22 * math.cos(-j * 0.7), y + 0.22 * math.sin(-j * 0.7), Z + 1.955) for j in range(9)], "paint#ffe9c2@0!0.8", (0, 0, -1))

# The glass room itself: strings of light from corner to corner, plants that somebody still waters.
GR = lab.Frame((I_[0] + X_[0]) / 2, (I_[1] + X_[1]) / 2, 0.0); ins = lambda p, q=0.92: (GR.x + (p[0] - GR.x) * q, GR.y + (p[1] - GR.y) * q)
for i, (p_, q_) in enumerate(((I_, X_), (G1, G2), ((G1[0], (G1[1] + X_[1]) / 2), I_), (((G2[0] + X_[0]) / 2, (G2[1] + X_[1]) / 2), I_))): a_, e_ = ins(p_), ins(q_); r.lightstring(b.on(GR.x, GR.y, Z), (*a_, HI[0] - 0.1), (*e_, HI[0] - 0.1), 14, True, sag=0.45, seed=i, out=(0, 0, 1))
def plant(name, x, y, z, k, hh, seed=0):
    rr = random.Random(seed); p = kit.panel(name, "parapet", "woodPost", (x, y, z + 0.3), 0, 0, (0.55, 0.6, 0.55), k, health=20); m = p.mesh((x, y, z), True); m.lathe([(0.2, 0.0), (0.28, 0.5), (0.24, 0.5), (0.0, 0.44)], (0, 0, 0), ("paint#d8d5cc@0.1", "paint#5e2029@0.1")[seed % 2], 8)
    for i in range(9): a = i * 0.698 + rr.uniform(-0.2, 0.2); l_ = rr.uniform(0.35, 0.75); w = 0.09; e = (l_ * math.cos(a), l_ * math.sin(a), 0.45 + hh * rr.uniform(0.6, 1.0)); n_ = (-math.sin(a) * w, math.cos(a) * w); q = (e[0] * 0.55, e[1] * 0.55, 0.45 + (e[2] - 0.45) * 0.75); [m.face(t_, ("paint#4e6b3d@0.2", "paint#5f7a45@0.2")[i % 2], (0, 0, o)) for o in (1, -1) for t_ in ([(0, 0, 0.45), (q[0] + n_[0], q[1] + n_[1], q[2]), e], [(0, 0, 0.45), e, (q[0] - n_[0], q[1] - n_[1], q[2])])]
for i, (p_, q_) in enumerate(((X_, 0.8), (G1, 0.72), ((G1[0], (G1[1] + X_[1]) / 2), 0.78), (((X_[0] * 3 + G2[0]) / 4, (X_[1] * 3 + G2[1]) / 4), 0.84))): plant(f"plant{i}", *ins(p_, q_), Z, 0, (1.5, 1.1, 0.8, 1.2)[i], i)
r.sofa("glassofa", turned(lab.Frame(G1[0] - T - 0.12, G1[1] - 3.2, 0), 0, 0, math.pi / 2), Z, 0, 1.9, RED, "canvas#b9898a@0.2"); kit.light((GR.x + 1.5, GR.y - 0.5, Z + 2.7), "#ffe0ae", 700, 8.0, "commons")
laundry(turned(B.F, 2 * B.P, 0, math.pi), 0.08, 2 * B.P - 0.08, C2 + 0.08, VB_); postroom(A.F, 0.08, 2 * A.P - 0.08, C2 + 0.08, VA)

# Floors two to seven.
FL = turned(T_, 2.6, -14.9)
for k in range(1, 7):
    floorlounge(FL, k, ("study", "game", "tv")[(k - 1) % 3], 6.0, True); [lamp(turned(T_, u, v), k, 1.6, 0.16, 560, 9.0) for u, v in ((-0.8, -7.0), (3.8, -6.8), (6.6, -9.4))]; streaks(T_, -2.4, -9.6, 6.4, -5.8, L[k], 14, k + 3)
    MW = by(A.F, -0.075, 4.05, "u-"); m = b.on(*MW(0, 0.5), L[k]); r.quadon(m, MW, -2.9, L[k] + 0.1, 2.9, HI[k], 0.002, MAROON); r.cork(m, MW, L[k] + 1.1, 2.2, 1.1, seed=k + 90, title=("WHO HAS A CAR", "SUPPER AT SIX", "PIANO TUESDAY", "QUIET HOURS", "FREE PLANTS", "KEYS FOUND")[k - 1], fit=1.9)
    for g, s_, text in ((A, -1, ("TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN")[k - 1]), (B, 1, None)):  # the two walls behind the lounge: one broad band of the floor's own colour, and its number
        Q = by(g.F, -0.075, s_ * (C2 + TV[g]) / 2, "u-"); half = (TV[g] - C2) / 2 - 0.12; m = b.on(*Q(0, 0.5), L[k]); tone = ("paint#24405a@0.1", "paint#7a5a2a@0.1", "paint#3f5a48@0.1", "paint#6b2c33@0.1", "paint#2f5a63@0.1", "paint#55406b@0.1")[k - 1]; r.quadon(m, Q, -half, L[k] + 0.9, half, L[k] + 2.3, 0.002, tone)
        if text: m.text(text, Q(-0.6, 0.004, L[k] + 1.22), 0.78, "paint#e8dfd0@0.05", 0.01, right=Q.way(-1, 0), fit=3.4)
    column(f"mc{k}", *T_(2.62, -15.95), k, 0, 0.26); plant(f"lplant{k}", *T_(2.6 + (1.5 if k % 2 else -1.5), -14.7), L[k], k, 1.1, k)
towerseats()
