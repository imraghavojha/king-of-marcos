# What the hall itself has: lamps, notice boards, doors that stay shut, beds, baths, kitchen, laundry. The army's things are in occupied.py.
NAVYB, GREYTOP, STEEL2 = R_.NAVY, "granite#8f9090@0.06", "steel#a9adaf@0.1"
def X_(w, half, x): return x if half == 0 else w - x
def U_(half, way): return way if half == 0 else {"u+": "u-", "u-": "u+"}.get(way, way)

# ---- Corridors: a lamp for every pair of rooms, streaks in the carpet, exit signs, boards on the walls that bend the way.
def halls_():
    for g in WINGS:
        for tag, run_ in g.runs.items():
            if len(run_) < 3: continue
            u0, u1, c = run_
            for k in range(5):
                rr = random.Random(f"{g.name}{tag}{k}")
                for i, a, z_ in modules(g, tag):
                    lamp_(turned(g.F, (a + z_) / 2, c), k, 1.3, 0.16, 470, 8.0)
                    if k:
                        for _ in range(3): u, v = rr.uniform(a + 0.1, z_ - 1.8), rr.uniform(-0.8, 0.7); r.flat(on_(*g.F(u + 0.8, c + v), L[k]), g.F, u, c + v, u + rr.uniform(0.7, 1.6), c + v + rr.uniform(0.03, 0.09), L[k] + 0.005, STREAK)
                for u in (u0 + 1.0, u1 - 1.0): r.exit(above_(*g.F(u, c), L[k]), turned(g.F, u, c, math.pi / 2), HI[k])
    for J_ in HUBS:
        for k in range(5):
            for u, v in ((-3.6, 9.5), (3.6, 9.5), (0, 13.2)) if J_ is H1 else ((-4.0, 9.5), (4.0, 10.5), (0, 15.6)): lamp_(turned(J_.J, u, v), k, 0.9, 0.9, 480, 8.5)
            lamp_(turned(J_.S, 0, -0.5), k, 1.6, 0.2, 360, 6.5)
    for k in range(5): lamp_(turned(M.F, 31.2, 10.9), k, 1.3, 0.3, 480, 8.0); lamp_(turned(E.F, 22.6, 10.6), k, 1.3, 0.3, 480, 8.0)
    # Boards on the stubs, a different heading on every floor.
    HEAD = ("BIKES OUT BY FRIDAY", "QUIET PLEASE", "CLOSED DEC 18 TO JAN 14", "FLOOR NEWS", "RIDES HOME")
    for J_ in HUBS:
        for g, u, c, way in ((J_.gl, J_.gl.u1 + (5.0 if J_ is H1 else 3.4), J_.cl, "u-"), (J_.gr, J_.gr.u0 - (5.0 if J_ is H1 else 3.4), J_.cr, "u+")):
            for k in range(5):
                m, F = wall_(named_(f"{J_.name}{g.name}stub{k}.0"), by(g.F, u + (0.075 if way == "u+" else -0.075), c + (0.1 if g is not J_.gr or J_ is H1 else 0.18), way)); r.cork(m, F, L[k] + 1.1, 1.7, 1.05, seed=k * 7 + (3 if way == "u+" else 0), title=HEAD[k] if (way == "u+") == (J_ is H1) else None, fit=1.45)
halls_()

# ---- Doors that never open. The hall taped them for the holidays; near the burst pipe the numbers are gone under fresh paint.
def shutdoors():
    count = {}
    for G, k, p, g, side, i in SHUT:
        q = count[g, side, k] = count.get((g, side, k), 0) + 1; rr = random.Random(f"{g.name}{side}{k}{q}"); z = L[k]; m, F = wall_(p, turned(G, 0, 0.004))
        for a, e, z0, z1 in ((-0.54, -0.47, 0, 2.13), (0.47, 0.54, 0, 2.13), (-0.47, 0.47, 2.06, 2.13)): r.quadon(m, F, a, z + z0, e, z + z1, 0.012, TRIM)
        r._face(m, lab.Frame(*F(-0.47, 0.005), F.angle), 0.94, 2.06, DOOR, {"panels": "none"}, z); r.quadon(m, F, -0.34, z + 0.22, 0.34, z + 1.94, 0.009, INSET)
        if g is W and side == "b" and i in (1, 3): r.quadon(m, F, 0.6, z + 1.42, 0.92, z + 1.66, 0.006, "paint#f2eddd@0.02")  # painted over
        else: r.quadon(m, F, 0.64, z + 1.45, 0.84, z + 1.6, 0.006, "paint#2f3b4a@0.06"); m.text(f"{k + 1}{('w', 'm', 'e').index(g.name) + 1}{q + (50 if side == 'f' else 0):02d}", F(0.74, 0.008, z + 1.49), 0.065, R_.WHITE, 0.002, right=F.way(-1, 0), fit=0.19) if q % 2 else None
        if rr.random() < 0.62: r.quadon(m, F, 0.36, z + 1.24, 0.62, z + 1.29, 0.02, "paint#c8452f@0.1")  # the hall's own seal: a strip of tape from the leaf to the frame
        if rr.random() < 0.2: r.quadon(m, F, -0.16, z + 1.45, 0.14, z + 1.72, 0.014, R_.PAPER); r.quadon(m, F, -0.1, z + 1.6, 0.08, z + 1.63, 0.016, "paint#4a5c8a@0.1")
        elif rr.random() < 0.08: r.wreath(m, F, z + 1.6)
shutdoors()

# ---- Beds, closets, baths.
def bunk(m, F, z, state="bare", seed=0):
    """Two black beds, one over the other, with a ladder at the foot."""
    r.bed(m, F, z, state, True, seed); r.bed(m, F, z + 0.92, "bare" if state != "slats" else "slats", True, seed + 3)
    for u in (0.55, 0.85): m.beam(F(u, 1.0, z), F(u, 0.99, z + 1.45), 0.03, 0.03, R_.BLACKMETAL, caps=False)
    for i in range(4): m.beam(F(0.55, 1.0, z + 0.3 + 0.3 * i), F(0.85, 1.0, z + 0.3 + 0.3 * i), 0.025, 0.025, R_.BLACKMETAL, caps=False)
def closet(m, F, z, w=1.6, full=0, seed=0):
    """An open closet with a shelf and a rail, its back on v = 0."""
    for u in (-w / 2, w / 2 - 0.04): F.box(m, (u, 0, z), (u + 0.04, 0.58, z + 2.0), R_.MAPLE, "z- y-")
    F.box(m, (-w / 2 + 0.04, 0, z + 1.78), (w / 2 - 0.04, 0.55, z + 1.81), R_.MAPLE, "y-"); m.beam(F(-w / 2 + 0.04, 0.3, z + 1.66), F(w / 2 - 0.04, 0.3, z + 1.66), 0.03, 0.03, R_.CHROME, caps=False); rr = random.Random(seed)
    for i in range(full): u = -w / 2 + 0.18 + (w - 0.36) * (i + rr.random() * 0.5) / max(full, 1); F.box(m, (u - 0.03, 0.08, z + 1.62 - rr.uniform(0.7, 1.05)), (u + 0.03, 0.5, z + 1.62), R_.CLOTHS[(seed + i) % 6], "")
def bedroom(G, w, deep, k, half, state, seed):
    z = L[k]; c = X_(w, half, w / 4); m = on_(*G(c, 7.0), z); rr = random.Random(seed); wall_, mid = X_(w, half, 0.09), X_(w, half, w / 2 - 0.09)
    sb = {"b": "slats" if seed % 5 == 3 else "bare", "h": "messy" if half == 0 else "bare", "l": "made"}[state]; bunk(m, by(G, wall_, deep - 1.25, U_(half, "u+")), z, sb, seed)
    D = by(G, mid, deep - 0.75, U_(half, "u-")); r.desk(m, D, z, {"l": "books laptop lamp mug", "h": "paper mug", "b": "paper" if seed % 3 == 0 else ""}[state], seed % 3 != 1, seed); x, y = D(rr.uniform(-0.1, 0.1), 1.05); r.chair(m, lab.Frame(x, y, D.angle + math.pi + rr.uniform(-0.6, 0.6)), z, R_.MAPLE, NAVYB if seed % 2 else None)
    if deep > 8.5: r.dresser(m, by(G, mid, 7.35, U_(half, "u-")), z, 2 if state == "h" else 0, seed % 3 != 1, seed)
    closet(m, by(G, X_(w, half, 2.28), BATH + 0.08, "v+"), z, 1.6, {"l": 8, "h": 3, "b": 0}[state], seed)
    if state == "l": r.flat(m, G, min(X_(w, half, 1.1), X_(w, half, 2.45)), deep - 2.4, max(X_(w, half, 1.1), X_(w, half, 2.45)), deep - 0.5, z + 0.006, ("carpet#6d4a3c@0.2", "carpet#5e6d58@0.2")[half]); r.poster(m, by(G, mid, deep - 2.1, U_(half, "u-")), z + 1.35, seed=seed); r.lightstring(m, G(X_(w, half, 0.12), deep - 0.03, z + 2.45), G(X_(w, half, w / 2 - 0.12), deep - 0.03, z + 2.45), 9, True, seed=seed, out=G.way(0, -1))
    if state == "h":
        F = turned(G, c, deep - 2.9, rr.uniform(-0.6, 0.6)); (r.suitcase(m, F, z, True, seed) if half else r.heap(m, F, z, seed, 3)); r.carton(m, by(G, X_(w, half, 1.7), BATH + 0.8, "v+"), z, open_=True, fill=R_.CLOTHS[seed % 6])
        if half: r.poster(m, by(G, mid, deep - 2.1, U_(half, "u-")), z + 1.35, seed=seed)
    if state == "b" and seed % 2: r.carton(m, turned(G, c, deep - 3.2, 0.4), z)
    lamp_(turned(G, c, 6.4), k, 0.5, 0.5, 340 if state != "b" else 260, 6.5, light=half == 0 or state != "b", circuit=f"floor-{k + 1}" if state != "l" else "own")
def bathroom(G, w, k, state, seed):
    """Between two rooms: a long grey counter under a mirror, a toilet, a shower. The way through runs behind them."""
    z = L[k]; m = on_(*G(w / 2, 1.5), z); r.flat(m, G, 1.4, 0.08, w - 1.4, BATH - 0.08, z + 0.005, "tileFloor#9a9c9b@0.1"); x0, x1 = 1.42, w - 2.95; F = turned(G, 0, 0.08)
    F.box(m, (x0, 0, z + 0.78), (x1, 0.55, z + 0.84), GREYTOP, "y-"); F.box(m, (x0, 0.02, z + 0.35), (x1, 0.48, z + 0.78), "planks#5e5046@0.1", "y- z+"); r.quadon(m, F, x0 + 0.05, z + 1.0, x1 - 0.05, z + 1.95, 0.012, "paint#9fb0b4@0"); r.quadon(m, F, x0 + 0.02, z + 0.97, x1 - 0.02, z + 1.98, 0.008, R_.CHROME); F.box(m, (x0 + 0.1, 0, z + 2.04), (x1 - 0.1, 0.07, z + 2.12), "paint#fff3dc@0!0.45", "y-")
    for u in (x0 + (x1 - x0) * 0.27, x0 + (x1 - x0) * 0.73): m.face([F(u + 0.2 * math.cos(i * 0.785), 0.28 + 0.15 * math.sin(i * 0.785), z + 0.845) for i in range(8)], R_.WHITE, (0, 0, 1)); m.tube(F(u, 0.08, z + 0.84), F(u, 0.08, z + 1.0), 0.014, R_.CHROME, 5); m.beam(F(u, 0.08, z + 0.99), F(u, 0.2, z + 0.99), 0.02, 0.02, R_.CHROME)
    r.toilet(m, turned(F, w - 2.62, 0), z); a, e = w - 2.32, w - 1.41; F.box(m, (a, 0, z), (e, 0.92, z + 0.1), R_.WHITE, "z- y-"); F.box(m, (a - 0.03, 0, z), (a, 0.92, z + 2.0), "paint#c9d2d3@0.02", "z- y-"); m.beam(F(a, 0.92, z + 1.98), F(e, 0.92, z + 1.98), 0.02, 0.02, R_.CHROME, caps=False)
    if seed % 3: r.quadon(m, F, a, z + 0.18, a + (0.35, 0.7)[seed % 2], z + 1.96, 0.92, ("canvas#c9cfd0@0.1", "canvas#6c7f8b@0.1", "canvas#a9555a@0.1")[seed % 3])
    if state != "b": F.box(m, (x0 + 0.1, 0.1, z + 0.84), (x0 + 0.17, 0.17, z + 1.02), R_.CLOTHS[seed % 6], "z-"); r.heap(m, turned(G, w / 2, 2.2), z, seed, 1)
    lamp_(turned(G, w / 2, 1.7), k, 0.4, 0.4, 170, 3.8, circuit=f"floor-{k + 1}" if state != "l" else "own")
for (g, tag, side, i, k), state in STATE.items():
    G = modframe(g, tag, side, i); _, a, z_ = modules(g, tag)[i]; w, deep = z_ - a, moddepth(g, tag, side); seed = (k * 7 + i * 3 + ("w", "m", "e").index(g.name) * 5 + (side == "f") * 2)
    for half in (0, 1): bedroom(G, w, deep, k, half, state, seed + half)
    bathroom(G, w, k, state, seed); kit.place(FLOORS_[k], TITLE[g, tag, side, i, k], (*G(w * 0.25, 6.0), L[k]), ""); kit.place(FLOORS_[k], TITLE[g, tag, side, i, k] + ", second room", (*G(w * 0.75, 6.0), L[k]), ""); kit.place(FLOORS_[k], TITLE[g, tag, side, i, k] + ", bath", (*G(w / 2, 2.2), L[k]), "joins the two rooms")

# ---- The builders in the west wing: what a burst pipe leaves behind.
def builders():
    for k in range(5):
        z = L[k]; G = SHAFT; m = on_(*G(1.6, 7.0), z); r.flat(m, G, 0.3, 1.0, 3.2, 8.8, z + 0.006, "canvas#cfcabc@0.4"); rr = random.Random(k)
        for i in range(3): m.lathe([(0.15, 0), (0.17, 0.36), (0.15, 0.36), (0.0, 0.33)], (*G(0.5 + 0.42 * i, 8.9 - 0.1 * i), z), ("paint#e9e4d6@0.2", "paint#3e5a74@0.2")[i % 2], 8)
        p = kit.panel(f"boards{k}", "parapet", "woodDoor", (*G(1.9, 8.55), z + 0.35), G.angle, 0, (2.4, 0.7, 0.62), k); q = p.mesh((*G(1.9, 8.55), z), True); [q.box((-1.2 + 0.03 * (i % 3), -0.31 + 0.02 * (i % 2), 0.1 * i), (1.17 + 0.03 * (i % 2), 0.29 + 0.02 * (i % 2), 0.1 * i + 0.09), ("osb#b08d5a@0.4", "drywall#d9d5cb@0.2")[i % 2], "z-") for i in range(7)]
        for i in range(4): u = 0.35 + 0.42 * i; a = above_(*G(1.6, 2.0), z); a.tube(G(u, 1.0, HI[k] - 0.12), G(u, 9.0, HI[k] - 0.12), 0.035, ("steel#a5623f@0.4", "steel#9aa0a0@0.3")[i % 2], 5, caps=False)
        lamp_(turned(G, 2.0, 2.2), k, 0.3, 0.3, 360, 7.5); kit.light((*G(2.2, 6.6), z + 2.2), "#ffe9c4", 420, 7.5, f"floor-{k + 1}")
builders()

# ---- The rooms at the joints.
def jointrooms():
    for k in range(5):  # the kitchen of every floor, left of the west stair
        z = L[k]; J = J1; F = by(J, -5.28, 6.6, "u-"); p, m = counter(f"kit{k}a", F, 3.6, k, 0.65, 0.92, "planks#6d5a49@0.1", GREYTOP); G = turned(F, 0, 0); wallm = on_(*F(0, 1.0), z)
        r.fridge(wallm, turned(F, 2.2, 0.0), z); F.box(wallm, (-1.7, 0, z + 1.5), (1.7, 0.34, z + 2.2), "planks#6d5a49@0.1", "y-"); m.box((-0.95, -0.3, 0.921), (-0.35, 0.25, 0.94), "paint#1e1f21@0.05", "z-"); m.box((0.5, -0.2, 0.922), (1.0, 0.2, 0.93), STEEL2, "z-")
        c = lab.Frame(*J(-10.2, 8.2), J.angle + 0.1 - 0.27); lab.tables(c, on_(c.x, c.y, z), 0, 0, z, 2.6, 0.95, 0.76, TABLETOP); [r.chair(on_(c.x, c.y, z), turned(c, u, o * 0.95, math.pi if o > 0 else 0), z, "paint#2b2d30@0.1") for u in (-0.8, 0.8) for o in (-1, 1)]; lamp_(c, k, 1.3, 0.3, 480, 8.0)
        for t, (u, v) in (("jl", (-10.6, 7.0)), ("jr", (11.4, 7.2))): lamp_(turned(J2, u, v), k, 1.3, 0.3, 480, 8.5)
        if k:  # study rooms left of the east stair; linen and the chute on the right
            F = turned(J2, -11.0, 7.4, 0.2); m = on_(F.x, F.y, z); lab.tables(F, m, 0, 0, z, 2.8, 1.1, 0.76, TABLETOP); [r.chair(m, turned(F, u, o, math.pi if o > 0 else 0), z, "paint#2b2d30@0.1") for u in (-0.9, 0.0, 0.9) for o in (-1, 1) if (k + round(u) + o) % 3]
            F = by(E.F, -0.5 + 0.09 - 0.18, 4.6, "u-"); b_ = kit.panel(f"linen{k}", "parapet", "woodDoor", (*F(0, 0.27), z + 1.0), F.angle, 0, (3.2, 2.0, 0.5), k); q = b_.mesh((*F(0, 0.27), z), True)
            for i in range(5): q.box((-1.6, -0.25, 0.08 + 0.46 * i), (1.6, 0.25, 0.11 + 0.46 * i), R_.MAPLE)
            for u in (-1.6, 0, 1.56): q.box((u, -0.25, 0), (u + 0.04, 0.25, 2.0), R_.MAPLEDARK, "z-")
            rr = random.Random(k); [q.box((u, -0.2, 0.11 + 0.46 * i), (u + 0.42, 0.2, 0.11 + 0.46 * i + rr.uniform(0.1, 0.3)), ("canvas#e4e0d5@0.1", "canvas#b9c4c9@0.1")[rr.randrange(2)], "z-") for i in range(4) for u in (-1.45, -0.95, -0.45, 0.15, 0.65, 1.1) if rr.random() < 0.7]
            m, G = wall_(next(p for p in kit.panels if p.name.startswith(f"ch{k}b.") and p.props.get("opening")), by(J2, 8.55, 6.1, "u+")); m.text("LAUNDRY ONLY", G(0, 0.012, z + 2.12), 0.09, "paint#7d2b33@0.08", 0.004, right=G.way(-1, 0), fit=0.8)
    # The laundry at the bottom: stacked dryers on one side, washers on the other, notices on the wall.
    z = L[0]; m = on_(*J2(11.0, 7.0), z); F = by(E.F, -0.5 - 0.09, 5.0, "u-")
    for i in range(6): r.washer(m, turned(F, -2.0 + 0.74 * i, 0), z, dryer=True, open_=i in (1, 4))
    F = by(J2, 7.4 + 0.09, 10.6, "u+")
    for i in range(5): r.washer(m, turned(F, -1.5 + 0.74 * i, 0), z, open_=i == 2, dark=i % 2 == 1)
    G = turned(F, 0, 0.0); r.cork(m, G, z + 1.3, 1.9, 1.0, seed=12, title="EMPTY THE LINT", fit=1.6)
    for i, (u, v, c_) in enumerate(((8.0, 6.0, 0), (7.9, 6.4, 3), (8.3, 5.9, 4))): r.heap(on_(*J2(8.0, 6.1), z), turned(J2, u, v, i), z, c_, 2)  # what came down the chute
jointrooms()

# ---- The knees: bicycles below, places to sit above.
def kneerooms():
    m = on_(*M.F(31.2, 4), L[0])
    for v in (1.8, 3.6, 5.4):
        for i in range(6):
            u = 28.6 + 0.95 * i
            if abs(u - 31.2) < 1.2 or (i * 5 + int(v)) % 4 == 0: continue
            F = lab.Frame(*M.F(u, v), M.F.angle); q = on_(F.x, F.y, L[0]); BL = "paint#1d1d1f@0.2"; col = ("paint#7a2f33@0.3", "paint#2f4f63@0.3", "paint#37423a@0.3")[(i + int(v)) % 3]; z = L[0]; g_ = lambda a, c, t, mt: q.beam(F(0, a[0], z + a[1]), F(0, c[0], z + c[1]), t, t, mt, up=(*F.way(1, 0)[:2], 0), caps=False)
            for v_ in (-0.5, 0.5): pts = [(v_ + 0.33 * math.cos(j * math.pi / 5), 0.34 + 0.33 * math.sin(j * math.pi / 5)) for j in range(10)]; [g_(a, c, 0.03, BL) for a, c in zip(pts, pts[1:] + pts[:1])]
            for a, c in (((-0.5, 0.34), (-0.2, 0.8)), ((-0.2, 0.75), (0.38, 0.78)), ((0.5, 0.34), (0.36, 0.92)), ((-0.2, 0.7), (0.0, 0.32)), ((0.0, 0.32), (0.38, 0.74)), ((-0.5, 0.34), (0.0, 0.32))): g_(a, c, 0.035, col)
            F.box(q, (-0.07, -0.34, z + 0.86), (0.07, -0.1, z + 0.92), BL); q.beam(F(-0.24, 0.36, z + 0.95), F(0.24, 0.36, z + 0.95), 0.03, 0.03, BL)
    lamp_(turned(M.F, 31.2, 4.2), 0, 1.3, 0.3, 480, 8.0)
    for k in (2, 3, 4):
        x, y = M.F(29.6, 14.2); r.sofa(f"kneem{k}", turned(lab.Frame(x, y, M.F.angle - math.pi / 2), 0, -0.42), L[k], k, 1.9, "canvas#40587a@0.2"); r.lowtable(on_(*M.F(31.2, 14.2), L[k]), turned(M.F, 31.0, 14.2, 0.1), L[k], stuff=k); armchair(f"kneem{k}a", *M.F(33.0, 14.0), M.F.angle + math.pi / 2 + 0.2, k); lamp_(turned(M.F, 31.2, 14.0), k, 1.0, 0.3, 420, 7.0)
        x, y = E.F(21.0, 18.5); r.sofa(f"kneee{k}", turned(lab.Frame(x, y, E.F.angle - math.pi / 2), 0, -0.42), L[k], k, 1.9, "canvas#5f6b52@0.2"); r.lowtable(on_(*E.F(22.6, 18.4), L[k]), turned(E.F, 22.6, 18.4, 0.1), L[k], stuff=k + 1); hightable(*E.F(23.2, 14.2), k, 3); lamp_(turned(E.F, 22.6, 16.6), k, 1.0, 0.3, 480, 8.5)
kneerooms()
# ---- The rooms at the two ends.
def endrooms():
    z = L[0]; F = turned(W.F, 6.72, 6.0, -math.pi / 2)  # the switch room: whoever stands here can take the light from one floor
    p = kit.panel("mains", "parapet", "metalSheet", (*F(0, 0.3), z + 1.0), F.angle, 0, (4.0, 2.0, 0.5), 0); m = p.mesh((*F(0, 0.3), z), True)
    for i in range(5):
        u = -1.6 + 0.8 * i; m.box((u - 0.38, -0.25, 0), (u + 0.38, 0.25, 2.0), "paint#7c8a86@0.15", "z-"); m.quad((u - 0.33, 0.256, 0.1), (u + 0.33, 0.256, 0.1), (u + 0.33, 0.256, 1.9), (u - 0.33, 0.256, 1.9), "paint#8d9a96@0.1", (0, 1, 0)); m.text(str(i + 1), (u, 0.26, 1.45), 0.26, "paint#f1efe8@0.05", 0.004, right=(-1, 0, 0), fit=0.6); m.box((u - 0.05, 0.25, 0.95), (u + 0.05, 0.36, 1.2), "paint#b3372c@0.05"); m.box((u - 0.03, 0.258, 1.3), (u + 0.03, 0.28, 1.36), "paint#6fe07a@0!0.7")
    for g, us, v in ((W, (9.9,), 5.0), (E, (42.4, 48.6), 4.3)):
        for u in us: [lamp_(turned(g.F, u, v), k, 1.3, 0.3, 520, 9.0) for k in range(5)]
    for k in range(5):
        if k > 1: [lamp_(turned(W.F, u, v), k, 1.3, 0.3, 500, 9.0) for u, v in ((3.4, 5.0), (3.6, 15.5), (10.0, 13.6))]; [lamp_(turned(E.F, u, v), k, 1.3, 0.3, 500, 9.0) for u, v in ((42.5, 13.0), (48.4, 15.6))]
        else: lamp_(turned(W.F, 10.0, 11.2), k, 1.3, 0.3, 480, 7.5); lamp_(turned(E.F, 45.0, 9.4), k, 1.3, 0.3, 480, 8.0)
    # The shower room at the east end of the cellar: a row of heads, benches, lockers.
    F = E.F; m = on_(*F(45, 3), z); r.flat(m, F, 39.3, T + 0.05, 45.6, 8.2, z + 0.006, "tileFloor#b9c0bd@0.12"); m2 = on_(*F(49, 3), z); r.flat(m2, F, 45.7, T + 0.05, 51.8, 8.2, z + 0.006, "tileFloor#b9c0bd@0.12")
    for i in range(7):
        u = 40.4 + 1.6 * i; q = on_(*F(u, 1), z); q.tube(F(u, T + 0.06, z + 0.9), F(u, T + 0.06, z + 2.05), 0.02, R_.CHROME, 5, caps=False); q.lathe([(0.02, 0.05), (0.09, 0.0), (0, 0)], F(u, T + 0.2, z + 2.0), R_.CHROME, 7)
        if i: w__ = kit.panel(f"shw{i}", "partition", "drywall", (*F(u - 0.8, T + 0.75), z + 0.95), F.angle + math.pi / 2, 0, (1.3, 1.9, 0.08), 0); w__.mesh(None, True).box((-0.65, -0.04, -0.95), (0.65, 0.04, 0.95), "tileFloor#cfd6d3@0.08", "z-")
    for i, u in enumerate((42.4, 48.6)): p = kit.panel(f"locker{i}", "parapet", "metalSheet", (*F(u, 5.6), z + 0.92), F.angle, 0, (3.0, 1.84, 0.7), 0); q = p.mesh((*F(u, 5.6), z), True); q.box((-1.5, -0.35, 0), (1.5, 0.35, 1.84), "paint#5b7180@0.15", "z-"); [[q.quad((-1.5 + 0.375 * j + 0.02, o * 0.356, 0.08), (-1.5 + 0.375 * (j + 1) - 0.02, o * 0.356, 0.08), (-1.5 + 0.375 * (j + 1) - 0.02, o * 0.356, 1.78), (-1.5 + 0.375 * j + 0.02, o * 0.356, 1.78), "paint#6b8290@0.1", (0, o, 0)) for j in range(8)] for o in (1, -1)]
    # The upper rooms of the ends: a class room below, a lounge with a big table over it. The sleeping hall on top is left bare; the army fills it.
    for k, g, u, v in ((2, W, 3.4, 5.0), (3, W, 3.6, 15.4), (2, E, 48.4, 15.4), (3, E, 48.4, 15.4)): c = turned(g.F, u, v, 0.05); m = on_(c.x, c.y, L[k]); lab.tables(c, m, 0, 0, L[k], 2.8, 1.1, 0.76, TABLETOP); [r.chair(m, turned(c, a, o, math.pi if o > 0 else 0), L[k], "paint#2b2d30@0.1") for a in (-0.9, 0.0, 0.9) for o in (-1, 1)]
    for k in (1, 2, 3, 4): F = turned(E.F, 51.85, 4.2, math.pi / 2); r.sofa(f"ende{k}", F, L[k], k, 1.9, "canvas#6b5a4a@0.2")
    for k in (1, 2, 3): r.sofa(f"endw{k}", turned(W.F, 10.6, T + 0.05), L[k], k, 1.9, "canvas#4f5f6b@0.2")
endrooms()
