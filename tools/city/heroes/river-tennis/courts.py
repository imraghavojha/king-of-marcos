# Eight courts on two terraces with their fences, nets, chairs, machines, lamps and the score. CF: u along the short side, v up the row.
CF = Frame(-62.8, -10.0, math.radians(-15.5)); CU = [Frame(0, 0, CF.angle + a) for a in (0, math.pi, -math.pi / 2, math.pi / 2)]
cu_ = lambda F, u, v: sgn(F, *CF(u, v)); T2, T1, T0 = 2.1, 1.16, 0.62; at_ = lambda u, v, z=0.0: (*CF(u, v), z)
US = [-8.4, -5.485, 0, 5.485, 10.415, 15.9, 21.385, 24.8]; VS = lambda c, a, d: [a, c - 11.885, c - 5.94, c, c + 5.94, c + 11.885, d]
ROW = [(0.0, -18.1, 18.2), (-36.4, -54.6, -18.1), (-73.2, -91.6, -54.6)]
for r, (c, a, d) in enumerate(ROW): court_floor(f"co.{r}", CF, US, VS(c, a, d), T2, [(0, c, "v"), (15.9, c, "v")], T2 - 0.4)
court_floor("co.n", CF, [-6.4, -1.385, 4.56, 10.5, 16.44, 22.385, 26.6], [18.2, 21.815, 27.3, 32.785, 36.4], T1, [(10.5, 27.3, "u")], T1 - 0.4 + 0.2)
SEU, SEV = 38.6, -62.6; court_floor("co.s", CF, [30.0, SEU - 5.485, SEU, SEU + 5.485, 47.4], VS(SEV, -80.8, -44.6), T0, [(SEU, SEV, "v")], T0 + 0.1)
COURTS = [(0, 0, T2, "v"), (15.9, 0, T2, "v"), (0, -36.4, T2, "v"), (15.9, -36.4, T2, "v"), (0, -73.2, T2, "v"), (15.9, -73.2, T2, "v"), (10.5, 27.3, T1, "u"), (SEU, SEV, T0, "v")]
for i, (u, v, z_, al) in enumerate(COURTS): net(f"nt.{i}", CF, u, v, z_, al)
# ---- Fences: mesh with dark green cloth, gates 1.4 m wide, posts at every joint.
def screen(name, a, c, z_, high=3.0, cloth=True, torn=0.0, seed=1):
    """Fence from a to c in court axes."""
    l = math.dist(a, c); n = max(1, round(l / 4.1)); A, C_ = CF(*a), CF(*c); yaw = math.atan2(C_[1] - A[1], C_[0] - A[0]); q = random.Random(seed)
    for i in range(n):
        x, y = [A[k] + (C_[k] - A[k]) * (i + 0.5) / n for k in (0, 1)]; w = l / n; lo = min(0.4, z_) if z_ > 1.0 else z_ - 0.1
        p = kit.panel(f"{name}.{i}", "rail", "railing", (x, y, (lo + z_ + high) / 2), yaw, 0, (w, z_ + high - lo, 0.06), 0); m = p.mesh((x, y, z_)); m.tube((-w / 2, 0, 0), (-w / 2, 0, high + 0.04), 0.035, "paint#2b3a33@0.3", 6, caps=False); (m.tube((w / 2, 0, 0), (w / 2, 0, high + 0.04), 0.035, "paint#2b3a33@0.3", 6, caps=False) if i == n - 1 else None)
        [m.beam((-w / 2, 0, e), (w / 2, 0, e), 0.035, 0.035, "paint#2b3a33@0.3", caps=False) for e in (0.08, high)]; k = round(w / 0.6)
        for j in range(k):
            for o in (-1, 1): s0 = -w / 2 + (j + 0.5) * w / k; s1 = max(-w / 2, min(w / 2, s0 + o * 0.95)); f_ = abs(s1 - s0) / 0.95; z0 = 2.02 if cloth else 0.08; m.beam((s0, 0, z0), (s1, 0, z0 + (high - z0) * f_), 0.007, 0.007, ZINC, caps=False)
        if cloth and q.random() >= torn: [m.face([(-w / 2 + 0.03, 0.022 * o, 0.12), (w / 2 - 0.03, 0.022 * o, 0.12), (w / 2 - 0.03, 0.022 * o, 2.0), (-w / 2 + 0.03, 0.022 * o, 2.0)], LEAF, (0, o, 0)) for o in (-1, 1)]
        elif cloth: [m.face([(-w / 2 + 0.03, 0.022 * o, 0.9), (w / 2 - 0.5, 0.022 * o, 0.12), (w / 2 - 0.03, 0.022 * o, 2.0), (-w / 2 + 0.03, 0.022 * o, 2.0)], LEAF, (0, o, 0)) for o in (-1, 1)]
def gated(name, a, c, z_, gates, **k):
    """A run with openings; `gates` are distances from a to the middle of a gap 1.5 m wide."""
    l = math.dist(a, c); P_ = lambda t: tuple(a[j] + (c[j] - a[j]) * t / l for j in (0, 1)); t = 0
    for i, g in enumerate([*gates, None]):
        e = l if g is None else g - 0.75
        if e - t > 0.4: screen(f"{name}{i}", P_(t), P_(e), z_, seed=i + len(name) * 7, **k)
        if g is not None:
            t = g + 0.75; x, y = CF(*P_(g)); yaw = CF.angle + math.atan2(c[1] - a[1], c[0] - a[0]); p = kit.panel(f"{name}{i}.arch", "rail", "railing", (x, y, z_ + 2.6), yaw, 0, (1.5, 0.8, 0.06), 1, supports=",".join(q.name for q in nearest([q for q in kit.panels if q.name.startswith("fe.")], type("o", (), {"center": (x, y, 0)}), 1))); m = p.mesh((x, y, z_)); [m.beam((-0.75, 0, e_), (0.75, 0, e_), 0.035, 0.035, "paint#2b3a33@0.3", caps=False) for e_ in (2.22, 3.0)]
U0, U1 = -8.4, 24.8
gated("fe.w", (U0, -91.6), (U0, 18.2), T2, [30.0, 86.0], torn=0.12); gated("fe.e", (U1, -91.6), (U1, 18.2), T2, [12.0, 33.0, 50.0, 66.0, 84.0, 102.0], cloth=False); gated("fe.s", (U0, -91.6), (U1, -91.6), T2, [16.0], torn=0.1)
for i, v in enumerate((-54.6, -18.1)): gated(f"fe.m{i}", (U0, v), (U1, v), T2, [8.2, 29.0], torn=0.1)
gated("fe.n", (U0, 18.2), (U1, 18.2), T2, [12.0, 28.5], torn=0.1)
gated("fe.nw", (-6.4, 18.9), (-6.4, 36.4), T1, []); gated("fe.nn", (-6.4, 36.4), (26.6, 36.4), T1, [10.0, 27.0], torn=0.15); gated("fe.ne", (26.6, 19.6), (26.6, 36.4), T1, [4.0], cloth=False)
gated("fe.sw", (30.0, -80.8), (30.0, -44.6), T0, [8.0, 28.0]); gated("fe.sn", (30.0, -44.6), (47.4, -44.6), T0, [8.6]); gated("fe.se", (47.4, -80.8), (47.4, -44.6), T0, [26.0], torn=0.1); gated("fe.ss", (30.0, -80.8), (47.4, -80.8), T0, [8.6], torn=0.1)
# ---- Beside every net a chair for the umpire and benches; here and there what a morning of training needs.
for i, (u, v, z_, al) in enumerate(COURTS):
    side = 7.95 if i in (0, 2, 4) else -7.95; q = random.Random(i)
    if al == "u": umpire(f"um.{i}", CU[1], *cu_(CU[1], u, v - 7.3), z_); bench(f"be.{i}a", CU[1], *cu_(CU[1], u - 2.6, v - 7.4), z_, seed=i); bench(f"be.{i}b", CU[1], *cu_(CU[1], u + 2.6, v - 7.4), z_, seed=i + 9); continue
    if i in (1, 3, 5): continue  # they share the chairs between the courts
    if i == 7: side = 7.6
    F = CU[2]; umpire(f"um.{i}", F, *cu_(F, u + side, v), z_); [bench(f"be.{i}{k}", F, *cu_(F, u + side + (0.0 if i != 7 else 0.2), v + o), z_, seed=i + k, things=q.random() < 0.6) for k, o in enumerate((-2.6, 2.6, -5.2, 5.2))]
def balls(p0, n, seed, r=3.0):
    q = random.Random(seed); x0, y0, z_ = p0; m = b.on(x0, y0, z_)
    for _ in range(n): x, y = x0 + q.uniform(-r, r), y0 + q.uniform(-r, r); m.lathe([(0, 0), (0.034, 0.017), (0.034, 0.047), (0, 0.064)], (x, y, z_ + 0.004), "canvas#d6e04a@0.1", 6)
for i, (u, v, z_, t_, n) in enumerate(((1.0, 10.2, T2, 0.1, 16), (15.0, -47.0, T2, 3.2, 14), (0.6, -84.0, T2, 3.0, 18), (SEU, -73.0, T0, 3.14, 10))): x, y = CF(u, v); solid(h, f"bm.{i}", N, x, y, z_, 0.7, 0.75, 1.1, 0, "metalSheet", draw=thrower, turn=CF.angle + t_); solid(h, f"bh.{i}", N, *CF(u + 1.2, v + 0.3), z_, 0.42, 0.36, 0.9, 0, draw=hopper); balls((*CF(u, v + (-9 if abs(t_) < 1 else 9)), z_), n, i)
def roller(m, w, d, t): e = -t / 2; m.tube((-w / 2, 0, e + 0.09), (w / 2, 0, e + 0.09), 0.08, "canvas#d8cf9a@0.3", 8); m.beam((0, 0, e + 0.1), (0, 0.5, t / 2), 0.03, 0.03, STEEL); m.beam((-0.25, 0.5, t / 2), (0.25, 0.5, t / 2), 0.03, 0.03, BLACK)
for i, (u, v, z_) in enumerate(((7.4, 16.9, T2), (23.6, -40.0, T2), (31.2, -56.0, T0))): solid(h, f"ro.{i}", N, *CF(u, v), z_, 1.0, 0.6, 1.1, 0, draw=roller, turn=CF.angle + 0.3 * i); m = b.on(*CF(u + 0.9, v), z_); basket(m, *CF(u + 0.9, v), z_)
# ---- The score of the day over the fence between path and centre court, and the practice wall of the lower court.
for i, v in enumerate((-29.6, -34.4)): post(h, f"sc.p{i}", *CF(26.1, v), 0.45, 5.6, 0, 0.09, PLUMD)
p = kit.panel("sc.b", "partition", "metalSheet", (*CF(26.1, -32.0), 6.2), CF.angle + math.pi / 2, 0, (5.6, 2.1, 0.3), 1, supports="sc.p0,sc.p1");
def back(m, w): m.box((-w / 2, -0.14, -1.05), (w / 2, 0.14, 1.05), PLUMD)
back(p.mesh(None), 5.6); mm = p.mesh(None); scores(mm, Frame(0, 0, math.pi), 0, -0.14 + 0.0, -0.95, 5.5, (("BOBCADS", "3210"), ("GUESTS", "2130")), "CENTRE COURT  27 DEC")
def practice(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "planks#3f5f4d@0.4", "z-"); m.box((-w / 2, -d / 2 - 0.006, -t / 2 + 0.914), (w / 2, -d / 2, -t / 2 + 0.98), LINE, "y+"); [m.box((x - 0.35, -d / 2 - 0.006, z_ - 0.02), (x + 0.35, -d / 2, z_ + 0.02), LINE, "y+") or m.box((x - 0.02, -d / 2 - 0.006, z_ - 0.35), (x + 0.02, -d / 2, z_ + 0.35), LINE, "y+") for x, z_ in ((-1.8, 0.2), (1.2, 0.5))]
for i, u in enumerate((SEU - 3.2, SEU + 0.0, SEU + 3.2)): solid(h, f"pw.{i}", CU[1], *cu_(CU[1], u, -79.6), T0, 3.2, 0.2, 2.8, 0, "woodPost", draw=lambda m, w, d, t: practice(m, w, d, t) if i != 1 else m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "planks#3f5f4d@0.4", "z-"))
# ---- Two shelters on the path: a tin roof on four posts, a long bench, water, a board with rules.
for i, (u, v, l) in enumerate(((27.55, -4.2, 7.0), (27.5, -38.4, 7.2))):
    F = CU[2]; g = max(land(*CF(u + a_, v + b_)) for a_ in (-1.4, 1.4) for b_ in (-l / 2, 0, l / 2)) + 0.04; ring = [CF(u - 1.4, v - l / 2), CF(u + 1.4, v - l / 2), CF(u + 1.4, v + l / 2), CF(u - 1.4, v + l / 2)]
    s.pad(*[CF(u, v)[0] - 1.4, CF(u, v)[1] - l / 2, CF(u, v)[0] + 1.4, CF(u, v)[1] + l / 2], g, 0.6, SAND, CONC, turn=CF.angle)
    for k, (du, dv) in enumerate(((-1.25, -l / 2 + 0.3), (1.25, -l / 2 + 0.3), (-1.25, l / 2 - 0.3), (1.25, l / 2 - 0.3))): post(h, f"sl.{i}p{k}", *CF(u + du, v + dv), g, g + (2.45 if du < 0 else 2.65), 0, 0.05, PLUMD)
    E = [(*CF(u - 1.6, v - l / 2 - 0.2), g + 2.55), (*CF(u + 1.6, v - l / 2 - 0.2), g + 2.8), (*CF(u + 1.6, v + l / 2 + 0.2), g + 2.8), (*CF(u - 1.6, v + l / 2 + 0.2), g + 2.55)]; kit.slope(f"sl.{i}r", E, "steelDeck", 1, "corrugated#7f96a8@0.35", step=(7.6, 3.4), thickness=0.1, back="corrugated#8fa0ac@0.3"); rest(pieces(h, f"sl.{i}r"), lambda p: [q for q in kit.panels if q.name.startswith(f"sl.{i}p")], 0.5)
    bench(f"sl.{i}b0", F, *cu_(F, u + 0.7, v - 1.4), g, 2.6, seed=20 + i); bench(f"sl.{i}b1", F, *cu_(F, u + 0.7, v + 1.4), g, 2.6, seed=30 + i); solid(h, f"sl.{i}c", N, *CF(u + 0.9, v + 3.05), g, 0.34, 0.34, 1.25, 0, draw=cooler); m = b.on(*CF(u, v), g); basket(m, *CF(u - 0.9, v - 3.0), g); tube_lamp(h, *CF(u, v), g + 2.5, "courts out", candela=320, radius=7)
# ---- The hill at the west side is held back; the lower ground is reached by the paths of the terrain. Steps where two levels meet.
W_T = [CF(U0 - 0.35, v) for v in (-92.0, -74, -56, -38, -20, -2, 18.6)]; s.wall(W_T, T2 - 0.8, [max(T2 + 0.35, min(land(*CF(U0 - 2.2, v)) + 0.25, T2 + 1.7)) for v in (-92.0, -74, -56, -38, -20, -2, 18.6)], 0.3, CONC)
s.wall([CF(-6.75, 36.7), CF(-6.75, 27.5), CF(-6.75, 18.6)], T1 - 0.8, [max(T1 + 0.3, land(*CF(-8.6, v)) + 0.25) for v in (36.7, 27.5, 18.6)], 0.3, CONC)
for g_, (u0, u1) in enumerate(((2.6 + 0.0, 4.6), (19.1, 21.1))): a_, c_ = CF((u0 + u1) / 2, 18.2 + 3.0), CF((u0 + u1) / 2, 18.35); s.steps((*a_, T1), (*c_, T2), 1.9, 7, SAND, CONC, deep=0.4)
CUT += [cut_ring(kit, [CF(U0, -91.4), CF(U1 - 0.2, -91.4), CF(U1 - 0.2, 18.0), CF(U0, 18.0)], T2 - 0.12), cut_ring(kit, [CF(-6.4, 18.4), CF(26.4, 18.4), CF(26.4, 36.2), CF(-6.4, 36.2)], T1 - 0.12), cut_ring(kit, [CF(30.2, -80.6), CF(47.2, -80.6), CF(47.2, -44.8), CF(30.2, -44.8)], T0 - 0.12), under(kit, land, bx(-X, -Y, X, Y), G), under(kit, land, kr(-KX, -KY, KX, KY), KF)]
# ---- Every gate and door meets the ground; tall lamps.
for i, (u, v, z_) in enumerate(((-9.1 + 16.95, 17.0, T2), (7.95, -18.6 + 0.0, T2), (7.95, -55.1, T2), (7.95, -90.4, T2), (24.0, -18.6, T2), (24.0, -55.1, T2), (25.6, 35.4, T1), (46.4, -62.6, T0), (30.9, -46.0, T0))): mast(h, f"la.{i}", *CF(u, v), z_, 8.6, CF.angle, "courts out", heads=2, candela=3000, radius=24)
thresholds(h, land, ("th.north.0", "th.south.0", "th.east.0", "th.west.0", "ka."), cuts=CUT)
def down(u, v, du, dv, top):
    """Steps from a gate to the ground, where one could not simply step down."""
    a, o = CF(u, v), (CF.c * du - CF.s * dv, CF.s * du + CF.c * dv)
    if top - land(a[0] + o[0] * 0.5, a[1] + o[1] * 0.5) > 0.3 or top - land(a[0] + o[0] * 1.5, a[1] + o[1] * 1.5) > 0.42: way_down(s, land, a, o, 1.6, top, always="steps", over=SAND)
for v in (-79.6, -58.6, -41.6, -25.6, -7.6, 10.4): down(U1 + 0.02, v, 1, 0, T2)
down(26.62, 23.6, 1, 0, T1); down(U0 + 16.0, -91.62, 0, -1, T2); down(3.6, 36.42, 0, 1, T1); down(20.6, 36.42, 0, 1, T1); down(47.42, -54.8, 1, 0, T0); down(38.6, -80.82, 0, -1, T0); down(38.6, -44.58, 0, 1, T0); down(29.98, -72.8, -1, 0, T0); down(29.98, -52.8, -1, 0, T0)
# ---- Paths of pale concrete, laid in pieces on the ground: from the car park to the hall, along the courts to the changing rooms.
def path(pts, wide=1.8, step=2.6):
    for a, c in zip(pts, pts[1:]):
        l = math.dist(a, c); n = max(1, round(l / step)); yaw = math.atan2(c[1] - a[1], c[0] - a[0])
        for i in range(n):
            x, y = [a[k] + (c[k] - a[k]) * (i + 0.5) / n for k in (0, 1)]; dx, dy = [(c[k] - a[k]) / l * (l / n) / 2 for k in (0, 1)]; e = max(land(x - dx, y - dy), land(x + dx, y + dy), land(x, y)) + 0.03; s.pad(x - l / n / 2 - 0.06, y - wide / 2, x + l / n / 2 + 0.06, y + wide / 2, e, 0.3, SAND, CONC, turn=yaw)
path([(-27.5, 33.0), (-25.2, 21.0), (-24.6, 8.6), (-29.6, -8.0), (-33.4, -23.0), (-36.6, -34.6), (-38.9, -44.0)]); path([(-24.4, 9.3), (-22.3, 9.3)], 2.4)
