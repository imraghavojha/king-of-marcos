from halls import gable_wall
# The lobby block between the two towers: an atrium of two storeys under a wooden vault, the pool room, the mail room, the balcony that joins both halls.
Q = Wing(h, "q", Frame(-63.759, 17.792, SA), [G, UP[1], 7.95], {**LOOK, "corridor": WHITE}); LF = Q.F
inv = lambda x, y: ((x - LF.x) * LF.c + (y - LF.y) * LF.s, -(x - LF.x) * LF.s + (y - LF.y) * LF.c)
WHITEF, HONEY, BRONZER, CLOTHW = "paint#eae7de@0.2", "planks#c08a48@0.08", "paint#7a5a34@0.15", ("canvas#a9553a@0.15", "canvas#c9a45c@0.15", "canvas#6f7f63@0.15", "canvas#8a6a4e@0.15", "canvas#b9b09a@0.15")
V0, V1, UE = 16.5, 24.5, 25.6; fit = Fit(h, "lobby", Q.L[:2], [4.0, 7.65]); F1 = UP[1]; TX, TY = -31.07, 16.45  # the near corner of Chautauqua's tower

# ---- Outer walls.
wall_ = lambda k: RED if k == 0 else BRICK; top_ = 8.6; ST = Q.L
def low(k, wide, **q): return dict(w=min(2.6, wide - 1.1), h=2.75, sill=0.45, round=True, cols=2, rails=(1.45,), n=8, deep=0.2, frame=BRONZE, reveal=RED, **q) if k == 0 else dict(w=min(2.0, wide - 1.1), h=1.7, sill=0.95, cols=2, shelf=STONEW, seen=False, blind=0.4, **q)
def run_(tag, p, q, n, style, **more):
    f = Q.edge(tag, p, q, n, (0, 1), style, more.pop("wall", wall_), foot=-1.2, top=more.pop("top", top_), **more); Q.course(f, F1 - 0.25, 0.3, 0.09, STONEW, 0) if f.length > 2.5 else None; return f
glass_ = lambda door: lambda k, i: dict(w=2.3, h=2.75, sill=0, open=True, cols=2, frame=BRONZE, deep=0.1, reveal=WHITEF) if k == 0 and i == 1 and door else dict(w=2.3, h=3.55 if k == 0 else 3.1, sill=0.1 if k == 0 else 0.0, cols=3, rails=(1.2, 2.4), frame=BRONZE, deep=0.1, reveal=WHITEF, ledge=WHITEF, pane="glass#4d585c")
run_("f1", (0, 0), (0, 16.6), 4, lambda k, i: dict(w=1.6, h=2.5, sill=0, open=True, cols=2, frame=BRONZE, reveal=RED, rel=True, at=6.5 - 4.15) if (k, i) == (0, 1) else {**low(k, 4.15), **({"seen": True} if i == 3 else {})}); run_("f2", (0, 16.6), (0, 24.4), 3, glass_(True), wall=lambda k: WHITEF); run_("f3", (0, 24.4), (0, 28.3), 1, lambda k, i: {**low(k, 3.9), "seen": True})
run_("n1", (0, 28.3), (9.9, 28.4), 3, lambda k, i: {**low(k, 3.3), "seen": True}); run_("n2", (9.9, 28.4), inv(-32.82, 28.3), 1, lambda k, i: {**low(k, 2.7), "seen": True, "w": 1.3}); run_("n3", inv(-32.82, 28.3), inv(TX, 28.3), 1, None)
run_("c0", inv(TX, TY), inv(TX, 14.57), 1, None); run_("c1", (21.88, V1), (UE, V1), 1, lambda k, i: {**low(k, 3.7), "seen": True}); run_("c2", (UE, V1), (UE, V0), 3, glass_(True), wall=lambda k: WHITEF); run_("c3", (UE, V0), (30.4, V0), 1, lambda k, i: {**low(k, 4.6), "seen": True}); run_("c4", (30.4, V0), (30.4, 13.3), 1, lambda k, i: {**low(k, 3.2), "seen": True}); run_("l1", (30.4, 13.3), (33.2, 13.3), 1, None)
run_("l2", (33.2, 2.46), (30.4, 2.46), 1, None); run_("s0", (30.4, 2.46), (30.4, -1.38), 1, None); run_("s1", (30.4, -1.38), (4.0, -1.38), 6, lambda k, i: dict(w=1.6, h=2.45, sill=0, open=True, cols=2, solid="paint#6d6a60@0.35", reveal=RED) if (k, i) == (0, 2) else low(k, 4.4)); run_("s2", (4.0, -1.38), (4.0, 0), 1, None); run_("s3", (4.0, 0), (0, 0), 1, None)
# The dark bay stands in a white frame, with a flat canopy over its doors and both names on the beam.
def frame_bay(tag, u, out):
    p = kit.panel(f"q.{tag}", "parapet", "concrete", (*LF(u + out * 0.35, (V0 + V1) / 2), 8.25), LF.angle + math.pi / 2, 0, (V1 - V0 + 0.7, 0.9, 0.7), 2, supports=f"q.{'f2' if out < 0 else 'c2'}.1.1"); m = p.mesh((0, 0, 0)); a, c = sorted((u, u + out * 0.7)); LF.box(m, (a, V0 - 0.25, 7.8), (c, V1 + 0.25, 8.7), WHITEF)
    for i, (v0, v1) in enumerate(((V0 - 0.25, V0 + 0.12), (V1 - 0.12, V1 + 0.25))): q = kit.panel(f"q.{tag}p{i}", "column", "concrete", (*LF(u + out * 0.35, (v0 + v1) / 2), 3.3), LF.angle, 0, (0.7, 9.0, 0.37), 0); LF.box(q.mesh((0, 0, 0)), (a, v0, -1.2), (c, v1, 7.8), WHITEF, "z- z+")
    a, c = sorted((u, u + out * 1.7)); p = kit.panel(f"q.{tag}c", "parapet", "steelDeck", (*LF((a + c) / 2, 20.5), 3.32), LF.angle, 0, (1.7, 0.24, 3.4), 0, supports=f"q.{'f2' if out < 0 else 'c2'}.0.1"); LF.box(p.mesh((0, 0, 0)), (a, 18.8, 3.2), (c, 22.2, 3.44), BRONZE); return m
m = frame_bay("wf", 0.0, -1); small(m, "CHAUTAUQUA", (*LF(-0.71, 22.5), 8.06), 0.4, "paint#4a3a2a@0.15", LF.way(0, -1), fit=3.4); small(m, "GAILLARDIA", (*LF(-0.71, 18.5), 8.06), 0.4, "paint#4a3a2a@0.15", LF.way(0, -1), fit=3.4)
frame_bay("wc", UE, 1); Q.joints(); [X.joints() for X in WINGS.values()]

# ---- Floors. The atrium's is pale stone with a dark border; the balcony joins the second floors of both halls.
STONEF, DARKF = "granite#cabfa9@0.12", "granite#6f5a48@0.12"; xs = [0.02] + [i * 3.2 for i in range(1, 8)] + [UE - 0.02]
for i, (a, c) in enumerate(zip(xs, xs[1:])):
    for j, (d, e) in enumerate(((V0, 20.5), (20.5, V1))): lo, hi = (d, d + 0.45) if j == 0 else (e - 0.45, e); Q.deck(f"v{i}.{j}", a, d, c, e, 0, [(a, lo, c, hi, DARKF), (a, hi if j == 0 else d, c, e if j == 0 else lo, STONEF)] if i % 2 else [(a, lo, c, hi, DARKF), (a, hi if j == 0 else d, c, e if j == 0 else lo, "granite#bfb196@0.12")])
for k in (0, 1):
    for i, (a, c) in enumerate(zip((0.02, 4.1, 8.2, 12.2), (4.1, 8.2, 12.2, 16.2))): Q.deck(f"a{k}.{i}", a, V1, c, 28.28, k, STONEF if k == 0 else RUGC, edge=None if k == 0 else "paint#d8d0c0@0.15")
    poly(Q, f"w{k}.0", [LF(16.2, V1), LF(21.86, V1), LF(16.36, 28.36), LF(16.2, 28.36)], k, STONEF if k == 0 else RUGC, open_=(0,) if k else ()); poly(Q, f"w{k}.1", [LF(9.9, 28.28), LF(16.36, 28.36), (TX, 28.28), (-32.82, 28.28)], k, STONEF if k == 0 else RUGC)
    for i in range(6):
        a, c = 0.02 + 5.063 * i, 0.02 + 5.063 * (i + 1); lo = 0.0 if i == 0 else -1.36
        for j, (d, e) in enumerate(((lo, 5.6), (5.6, 7.5), (7.5, 12.0), (12.0, V0))):
            up = (d >= 5.6 and i > 2) or j == 3; over = (TERRAZZO if j == 1 else VINYL if j == 0 else [(max(a, p_), d, min(c, q_), e, t_) for p_, q_, t_ in ((0, 9.0, "carpet#5a4f55@0.2"), (9.0, 16.4, "tileFloor#c9c2b0@0.15"), (16.4, 19.4, STONEF), (19.4, 31, PLANK)) if min(c, q_) > max(a, p_) + 0.01]) if k == 0 else RUGC if up else None
            Q.deck(f"e{k}.{i}.{j}", a, d, c, e, k, over, edge="paint#d8d0c0@0.15" if k and j == 3 else None)
    Q.deck(f"e{k}.x", 4.02, -1.36, 5.083, 0.0, k, VINYL if k == 0 else None); Q.deck(f"l{k}a", 30.4, 2.5, 33.2, 7.9, k, TERRAZZO); Q.deck(f"l{k}b", 30.4, 7.9, 33.2, 13.28, k, TERRAZZO)
for i, (d, e) in enumerate(((V0, 20.5), (20.5, V1))): Q.deck(f"bridge{i}", 0.4, d, 2.9, e, 1, RUGC, edge="paint#d8d0c0@0.15", supports="q.cs0.0,q.cn0.0")
Q.deck("r.x", 4.02, -1.36, 5.083, 0.0, 2, None, kind="roof")
for i in range(6): Q.deck(f"r.{i}a", 0.02 + 5.063 * i, 0.0 if i == 0 else -1.36, 0.02 + 5.063 * (i + 1), 7.5, 2, None, kind="roof"); Q.deck(f"r.{i}b", 0.02 + 5.063 * i, 7.5, 0.02 + 5.063 * (i + 1), V0, 2, None, kind="roof")
for i, (a, c) in enumerate(zip((0.02, 5.4, 10.8), (5.4, 10.8, 16.2))): Q.deck(f"ra{i}", a, V1, c, 28.28, 2, ROOFW, kind="roof")
poly(Q, "rw0", [LF(16.2, V1), LF(21.86, V1), LF(16.36, 28.36), LF(16.2, 28.36)], 2, ROOFW, kind="roof"); poly(Q, "rw1", [LF(9.9, 28.28), LF(16.36, 28.36), (TX, 28.28), (-32.82, 28.28)], 2, ROOFW, kind="roof"); Q.deck("rl", 30.4, 2.5, 33.2, 13.28, 2, ROOFW, kind="roof")

# ---- White columns, the beams over them and the vault: honey-coloured boards between white ribs.
CU = [0.75] + [i * 3.2 for i in range(1, 8)] + [UE - 0.55]; SPRING, CROWN = 6.3, 9.0
for i, u in enumerate(CU):
    for tag, v in (("cs", V0 + 0.02), ("cn", V1 - 0.02)):
        if tag == "cn" and u > 21.8: continue
        for k in (0, 1): z0, z1 = Q.L[k], F1 - 0.28 if k == 0 else SPRING; p = kit.panel(f"q.{tag}{i}.{k}", "column", "concrete", (*LF(u, v), (z0 + z1) / 2), LF.angle, 0, (0.34, z1 - z0, 0.34), k); m = p.mesh((0, 0, 0), True); LF.box(m, (u - 0.17, v - 0.17, z0), (u + 0.17, v + 0.17, z1), WHITEF, "z- z+"); (LF.box(m, (u - 0.2, v - 0.2, z0), (u + 0.2, v + 0.2, z0 + 0.14), DARKF, "z-") if k == 0 else None)
arc = lambda t, d=0.0: (20.5 - (4.0 - d) * math.cos(math.pi * t), SPRING + (CROWN - SPRING - d) * math.sin(math.pi * t)); SEG_ = 10
for i, (a, c) in enumerate(zip(CU, CU[1:])):
    for tag, v, o in (("bs", V0, 1), ("bn", V1, -1)):
        if tag == "bn" and i > 6: continue
        p = kit.panel(f"q.{tag}{i}", "partition", "concrete", (*LF((a + c) / 2, v), (SPRING + 7.66) / 2), LF.angle, 0, (c - a, 7.66 - SPRING, 0.24), 1, supports=f"q.{tag.replace('b', 'c')}{i}.1,q.{tag.replace('b', 'c')}{min(i + 1, 8 if tag == 'bs' else 6)}.1"); m = p.mesh((0, 0, 0), True); LF.box(m, (a, v - 0.12, SPRING), (c, v + 0.12, 7.66), WHITEF, "x- x+ z+")
    m = next(p for p in kit.panels if p.name == f"q.bs{i}").mesh((0, 0, 0), True)
    for j in range(SEG_): t0, t1 = j / SEG_, (j + 1) / SEG_; q0, q1 = arc(t0), arc(t1); n = LF.way(0, 20.5 - (q0[0] + q1[0]) / 2, SPRING - (q0[1] + q1[1]) / 2); m.face([LF(a, *q0), LF(c, *q0), LF(c, *q1), LF(a, *q1)], HONEY if (i + j) % 2 else "planks#b67f40@0.1", n)
    for u in ([a, c] if i == len(CU) - 2 else [a]):
        for j in range(SEG_):
            t0, t1 = j / SEG_, (j + 1) / SEG_; q0, q1, e0, e1 = arc(t0), arc(t1), arc(t0, 0.22), arc(t1, 0.22); n = LF.way(0, 20.5 - (q0[0] + q1[0]) / 2, SPRING - (q0[1] + q1[1]) / 2); m.face([LF(u - 0.13, *e0), LF(u + 0.13, *e0), LF(u + 0.13, *e1), LF(u - 0.13, *e1)], WHITEF, n)
            for o in (-1, 1): m.face([LF(u + 0.13 * o, *q0), LF(u + 0.13 * o, *e0), LF(u + 0.13 * o, *e1), LF(u + 0.13 * o, *q1)], WHITEF, LF.way(o, 0))
# Its gables, over the glass at both ends, and the roof.
for tag, u, out, a, c in (("gf", 0.0, -1, V0 - 0.1, V1 + 0.1), ("gc", UE, 1, V1 + 0.1, V0 - 0.1)):
    f = Facade(kit, f"q.{tag}", LF(u, a), LF(u, c)); gable_wall(kit, f, f"q.{tag}", 0, f.length, 8.6, 11.0, 2, CREAMW, thick=0.3, build="brick", coping=STONEW); p = next(p for p in kit.panels if p.name.startswith(f"q.{tag}.m")); m = p.mesh(f.origin, True); pts = [arc(t / SEG_) for t in range(SEG_ + 1)]
    n = p.mesh((0, 0, 0), True); [n.face([LF(u - out * 0.32, v0, z0), LF(u - out * 0.32, v1, z1), LF(u - out * 0.32, v1, 7.9), LF(u - out * 0.32, v0, 7.9)], "paint#dfd9cb@0.1", LF.way(-out, 0)) for (v0, z0), (v1, z1) in zip(pts, pts[1:]) if min(z0, z1) > 7.9]
for tag, v, o in (("rs", V0 - 0.25, 1), ("rn", V1 + 0.25, -1)): kit.slope(f"q.{tag}", [(*LF(-0.45, v), 8.2), (*LF(UE + 0.45, v), 8.2), (*LF(UE + 0.45, 20.5), 11.12), (*LF(-0.45, 20.5), 11.12)], "trussTile", 3, TILE, step=(3.4, 7))
rail_ = kit.panel("q.ridge", "parapet", "studStucco", (*LF(UE / 2, 20.5), 11.05), LF.angle, 0, (UE + 0.8, 0.2, 0.25), 3, supports="q.rs.0.0,q.rn.0.0"); LF.box(rail_.mesh((0, 0, 0)), (-0.45, 20.36, 11.0), (UE + 0.45, 20.64, 11.2), TILE, "z-")
[kit.slope(f"q.red{i}", [(*LF(4.6 + 5.2 * i, V0 - 0.3), 8.42), (*LF(9.8 + 5.2 * i, V0 - 0.3), 8.42), (*LF(9.8 + 5.2 * i, -1.7), 8.16), (*LF(4.6 + 5.2 * i, -1.7), 8.16)], "steelDeck", 3, "seamMetal#96453a@0.3", step=(5.2, 6.1), back=None) for i in range(5)]
kit.slope("q.front", [(*LF(-0.45, -0.3), 8.75), (*LF(-0.45, 16.2), 8.75), (*LF(4.6, 16.2), 10.6), (*LF(4.6, -0.3), 10.6)], "trussTile", 3, TILE, step=(4.2, 6)); [p.props.update(supports="q.f1.1.0,q.f1.1.1,q.f1.1.2,q.f1.1.3") for p in kit.panels if p.name.startswith("q.front.")]
for i in range(4): a, c = -0.0 + 4.05 * i, 4.05 * (i + 1); p = kit.panel(f"q.fb{i}", "parapet", "studStucco", (*LF(4.55, (a + c) / 2), 9.2), LF.angle + math.pi / 2, 0, (c - a, 2.5, 0.16), 3, supports=f"q.r.{0}{'a' if i < 2 else 'b'}"); m = p.mesh((0, 0, 0)); LF.box(m, (4.47, a, 7.95), (4.63, c, 10.55), CREAMW, "z- x-" + ("" if i == 0 else " y-") + ("" if i == 3 else " y+"))
for v, o in ((0.0, -1), (16.2, 1)): m = next(p for p in kit.panels if p.name == f"q.fb{0 if o < 0 else 3}").mesh((0, 0, 0)); m.face([LF(0, v, 8.6), LF(4.5, v, 8.6), LF(4.5, v, 10.5)], CREAMW, LF.way(0, o))
for i in range(4):  # what stands on the red roof
    u, v = 9.0 + 5.2 * i, 5.0 + (i % 2) * 5.5; p = kit.panel(f"q.unit{i}", "parapet", "metalSheet", (*LF(u, v), 8.85), LF.angle, 0, (1.5, 1.1, 1.2), 3, supports=f"q.red{i}.{'1' if v < 7 else '0'}.0"); vent_unit(p.mesh(None), 1.5, 1.2, 1.1)

# ---- The curved stair and the balcony's rail.
round_stair(Q, "sweep", (12.5, V1), 2.75, 1.6, -152, -2, G, F1, 0); head = (12.5 + 2.75 - 0.9, 12.5 + 2.75 + 0.9)
def balustrade(tag, F, a, c, z, k, sup=None):
    n = max(1, round((c - a) / 3.4)); w = (c - a) / n
    for i in range(n): u = a + w * (i + 0.5); p = kit.panel(f"q.{tag}{i}", "rail", "railing", (*F(u, 0), z + 0.53), F.angle, 0, (w, 1.06, 0.06), k, supports=sup); lattice(p.mesh((0, 0, 0), True), F, u - w / 2, u + w / 2, 0, z)
north, south = Frame(*LF(0, V1 + 0.06), LF.angle), Frame(*LF(0, V0 - 0.06), LF.angle)
for tag, F, a, c in (("rn1", north, 2.95, head[0]), ("rn2", north, head[1], 21.8), ("rs1", south, 2.95, UE - 0.4), ("rb1", Frame(*LF(2.85, 0), LF.angle + math.pi / 2), V0, V1), ("rb0", Frame(*LF(0.46, 0), LF.angle + math.pi / 2), V0, V1)): balustrade(tag, F, a, c, F1, 1)

# ---- Walls inside. White, with squares of cloth hung on them two and two.
CC, UC = F1 - 0.28, 7.67
def W_(name, axis, at, a, c, k, doors=(), sides=(WHITE, WHITE), **q):
    X_ = Frame(*LF(0, at), LF.angle) if axis == "u" else Frame(*LF(at, 0), LF.angle + math.pi / 2); return X_, lean_wall(h, f"q.{name}", X_, a, c, Q.L[k], CC if k == 0 else UC, k, doors, sides, **q)
def squares(F, k, spots, z, face_=1, size=0.92):
    """Cloth panels, square, a hand apart, to keep the hall from ringing. `face_` is the side of the wall they hang on."""
    for i, u in enumerate(spots): m = Q.b.on(*F(u, 0.5 * face_), Q.L[k]); F.box(m, *((lambda a, b_: (tuple(min(p, q) for p, q in zip(a, b_)), tuple(max(p, q) for p, q in zip(a, b_))))((u - size / 2, 0.062 * face_, z), (u + size / 2, 0.11 * face_, z + size))), CLOTHW[(i * 2 + int(z * 3)) % 5], "y-" if face_ > 0 else "y+")
plum, teal = "paint#7f4a45@0.12", "paint#8fa39a@0.12"
X0, _ = W_("wa", "u", V0 - 0.3, 0.3, 9.0, 0, [dict(at=4.6, wide=3.4, high=2.7)], (teal, WHITE)); X1, _ = W_("wb", "u", V0 - 0.3, 9.0, 16.46, 0, [dict(at=14.4, wide=2.4, high=2.5)], ends=(False, True)); X2, _ = W_("wc", "u", V0 - 0.3, 19.34, UE - 0.3, 0, [dict(at=23.74, wide=2.2, high=2.5)], ends=(True, False))
squares(X0, 0, (1.0, 2.05, 7.2, 8.25), 1.35); squares(X1, 0, (9.7, 10.75, 12.0), 1.35); squares(X2, 0, (20.2, 21.3), 1.35)
A7, _ = W_("wd", "u", 7.5, 0.3, 16.4, 0, [dict(at=2.0, wide=1.1, high=2.12, leaf="open", swing=1, pane=True), dict(at=14.8, wide=1.1, high=2.12, leaf="open", swing=1, pane=True, hinge=1)], (WARM, teal)); W_("we", "u", 7.5, 19.4, 30.4, 0, [dict(at=28.6, wide=1.5, high=2.12, leaf="open", two=True, swing=1, pane=True)], (WARM, WHITE))
W_("wf", "u", 5.6, 0.3, 30.4, 0, [dict(at=3.0, wide=1.5, high=2.12, leaf="open", two=True, swing=-1, pane=True), dict(at=10.4, wide=1.1, high=2.12, leaf="open", swing=-1, pane=True), dict(at=16.0, wide=1.1, high=2.12, leaf="open", swing=-1, pane=True), dict(at=24.0, wide=1.1, high=2.12, leaf="open", swing=-1, pane=True), dict(at=29.2, wide=1.1, high=2.12, leaf="open", swing=-1, pane=True, hinge=1)], (WHITE, WARM), step=4.2)
for n_, at, a, c, t in (("xa", 9.0, 7.56, V0 - 0.36, (WHITE, teal)), ("xb", 16.4, 7.56, V0 - 0.36, (WHITE, WHITE)), ("xc", 19.4, 7.56, V0 - 0.36, (WHITE, WHITE)), ("xd", 12.4, -1.08, 5.54, (WHITE, WHITE)), ("xe", 20.4, -1.08, 5.54, (plum, WHITE))): W_(n_, "v", at, a, c, 0, (), t)
# Upstairs: a wall behind the south balcony with the staff's doors, the quiet study, the passage to Gaillardia.
Y1, _ = W_("ua", "u", 14.5, 0.3, 16.4, 1, (), (None, WHITE)); Y2, _ = W_("ub", "u", 14.5, 19.4, 30.1, 1, [dict(at=22.4, wide=1.5, high=2.12, leaf="open", two=True, swing=-1, pane=True)]); W_("uc", "v", 16.4, 7.5, 14.5, 1, (), (WHITE, None)); W_("ud", "v", 19.4, 7.5, 14.5, 1, [dict(at=9.0, wide=1.1, high=2.12, leaf="open", swing=-1, pane=True)], (teal, WHITE)); W_("ue", "u", 7.5, 19.4, 30.4, 1, (), (WARM, WHITE)); W_("uf", "u", 5.6, 15.2, 30.4, 1, (), (None, WARM)); W_("ug", "v", 15.21, 5.6, 7.5, 1, (), (WARM, None))
W_("uh", "u", 7.5, 15.2, 16.4, 1, (), (WARM, None))
squares(Y1, 1, (1.4, 2.4, 5.2, 6.2, 9.9, 10.9, 13.4, 14.4), 1.3 + F1 - G); squares(Y2, 1, (24.6, 25.6, 27.6, 28.6), 1.3 + F1 - G)
def staff_door(F, u, k, no):  # a door of a flat upstairs, shut
    m, z = Q.b.on(*F(u, 0.5), Q.L[k]), Q.L[k]; B = Frame(*F(u, 0.06), F.angle + math.pi); sheet(m, B, -0.56, z, 0.56, z + 2.18, -0.014, CASING); sheet(m, B, -0.48, z + 0.01, 0.48, z + 2.1, -0.018, DOORW); sheet(m, B, 0.31, z + 1.0, 0.42, z + 1.03, -0.05, KICK); sheet(m, B, -0.86, z + 1.42, -0.66, z + 1.6, -0.012, MAROON); number(m, B, -0.76, -0.016, z + 1.48, no, 0.07)
for u, no in ((3.8, "201"), (7.8, "203"), (12.2, "205")): staff_door(Y1, u, 1, no)
S5 = Frame(*LF(0, 5.6), LF.angle)
for u, no in ((18.0, "202"), (22.0, "204"), (26.0, "206")): staff_door(S5, u, 1, no)

# ---- Light.
def ring_lamp(u, v, z, r=0.75):
    m = next(p for p in kit.panels if p.name == f"q.bs{min(7, max(0, int(u / 3.2)))}").mesh((0, 0, 0), True); x, y = LF(u, v)
    for a, b_, mat, n in ((r, r, BRONZER, 1), (r - 0.1, r - 0.1, BRONZER, -1)): m.lathe([(a, 0), (b_, 0.16)], (x, y, z), mat, 14)
    m.lathe([(r - 0.09, 0.02), (r - 0.01, 0.02)], (x, y, z), "paint#ffe6b4@0!1.1", 14); [m.beam((x + (r - 0.05) * math.cos(i * 2.094), y + (r - 0.05) * math.sin(i * 2.094), z + 0.16), (x, y, 8.75), 0.012, 0.012, BRONZER, caps=False) for i in range(3)]; kit.light((x, y, z - 0.25), "#ffdca8", 1500, 13, "lobby")
for u in (6.4, 17.6, 23.0): ring_lamp(u, 20.5, 5.7)
ring_lamp(12.0, 19.4, 6.0)
for k, u, v in [(0, u, 26.4) for u in (2.4, 8.4, 13.6)] + [(0, u, 6.55) for u in (4, 10.5, 17.9, 25, 31.8)] + [(1, u, 6.55) for u in (18, 24.5, 31.8)] + [(0, 17.9, 12), (1, 17.9, 12)] + [(1, u, 15.5) for u in (6, 14, 23)] + [(1, u, 26.4) for u in (6, 14)] + [(0, 4.4, 3), (0, 9.4, 3), (0, 14.6, 2.5), (0, 24, 2.5), (0, 12.6, 12.2), (0, 23, 11), (0, 27.5, 11), (1, 25, 11)]:
    z = (CC, UC)[k]; m = Q.over(k, u, v); LF.box(m, (u - 0.32, v - 0.16, z - 0.07), (u + 0.32, v + 0.16, z), "paint#f1ead8@0.05!0.7", "z+"); kit.light((*LF(u, v), z - 0.3), "#ffe6c0", 620, 8, "lobby" if k == 0 else "balcony")
exec(compile((HERE / "furnish.py").read_text(), "furnish.py", "exec"))
