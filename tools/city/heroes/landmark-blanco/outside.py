# The outside: ledges, piers and lamps on the wings, the portals, the paving before them, balconies, roof.
BRONZE, HOOD, STONES, BLACKS = "paint#3a2c20@0.08", "stucco#ebe7dd@0.12", "gravelRoof#a79f8f@0.15", "paint#1d1c1c@0.12"
AGG = "concreteWorn#a99c88@0.3"; DARKHOLE = "brickTan#3b2f25@0.5"

# ---- The wings: a strong white ledge at every floor, narrow piers between the windows, a small lamp under the ledge.
def ledges():
    for name, f, p, k, s0, s1, lo, hi, o, m0, m1, first in PIECES:
        m = f.mesh(p); top = TOP + PAR
        if k == 4: m.sweep([(0, top - 0.06), (0.05, top - 0.06), (0.05, top + 0.09), (-T - 0.04, top + 0.09), (-T - 0.04, top)], s0, s1, CAP, m0, m1)  # the kit's own coping shows its inside
        if name in ("pf", "pw", "pe"): continue
        buff = name == "qq"; out = 0.24 if k < 4 else 0.34
        m.sweep([(0, hi - 0.34), (out, hi - 0.30), (out, hi), (0, hi + 0.03)], s0, s1, LEDGE, m0, m1)
        if buff: continue
        foot, top = (lo + 0.03 if not first else lo), hi - 0.33  # each panel carries its half of the pier, so that a hole takes only its own
        for e, s_, w in ((s0, 1, 0.21), (s1, -1, 0.21)):
            if s1 - s0 < 1.2: continue
            a, z_ = sorted((e, e + s_ * w)); m.upright([(a, foot), (z_, foot), (z_, top), (a, top)], 0.15, CREAM); m.quad((e + s_ * w, 0, foot), (e + s_ * w, 0.15, foot), (e + s_ * w, 0.15, top), (e + s_ * w, 0, top), CREAM, (s_, 0, 0))
        if o and not o.get("door"):  # sill
            c, w, z = o["at"], o["w"] / 2, lo + o["sill"]; m.box((c - w - 0.06, 0, z - 0.09), (c + w + 0.06, 0.07, z), LEDGE, "y-")
ledges()
def walllamps():
    """One small lamp in every fourth field of the lawn side, and at every door."""
    for name, f, p, k, s0, s1, lo, hi, o, m0, m1, first in PIECES:
        if not o or name in ("pf", "pw", "pe"): continue
        if not (o.get("door") or (k in (2, 0) and round((s0 + s1) / 6.6) % 4 == 0 and s1 - s0 > 3 and (name in ("wc", "wd", "mc", "md", "ec", "ed") if k == 2 else name in ("wb", "mb", "eb")))): continue
        c = o["at"]; m = f.mesh(p); z = hi - 0.46; m.box((c - 0.09, 0, z - 0.16), (c + 0.09, 0.05, z + 0.08), BLACKS, "y-"); m.lathe([(0.04, z - 0.15), (0.07, z - 0.12), (0.07, z + 0.02)], (c, 0.12, 0), "paint#fff0cf@0!0.7", 6); m.lathe([(0.1, z + 0.02), (0.02, z + 0.1)], (c, 0.12, 0), BLACKS, 6)
        kit.light(f.point(c, 0.3, z - 0.15), "#ffd9a6", 420, 9, "outside")
walllamps()

# ---- The portals: four piers, 1.35 m deep and two storeys high, and over them a wall of openwork brick. They stand in front of the survey's line, so that the lobby keeps its depth.
DEEP_, PZ = 1.35, 9.86; PIER = [(-6.26, -5.2), (-2.75, -1.42), (1.42, 2.75), (5.2, 6.26)]; FACE = lab.Frame(0, 0, 0)
def portal_block():
    names = []
    for i, (x0, x1) in enumerate(PIER):
        p = kit.panel(f"pier{i}", "column", "brick", ((x0 + x1) / 2, DEEP_ / 2 + 0.005, (0.4 + PZ) / 2), 0, 0, (x1 - x0, PZ - 0.4, DEEP_), 0); names.append(p.name); m = p.mesh((0, 0, 0))
        m.box((x0, 0.0, 3.9), (x1, DEEP_, PZ), BUFF, "y- z- z+"); m.box((x0 - 0.04, 0.0, 3.9), (x1 + 0.04, DEEP_ + 0.04, 4.86), "ledgestone#b5a58a@0.35", "y- z-")
        for z in (7.33,): m.box((x0 - 0.025, 0, z), (x1 + 0.025, DEEP_ + 0.025, z + 0.09), "brickTan#a98c66@0.35", "y-")  # one soldier course at the floor
    cuts = [-6.26, -2.085, 2.085, 6.26]; top = TOP + PAR
    for i, (x0, x1) in enumerate(zip(cuts, cuts[1:])):
        p = kit.panel(f"open{i}", "wall", "brick", ((x0 + x1) / 2, DEEP_ - 0.2, (PZ + top) / 2), 0, 0, (x1 - x0, top - PZ, 0.4), 4, supports=f"{names[i]},{names[i + 1]}", need=0.6)
        m = p.mesh((0, 0, 0)); c = (x0 + x1) / 2; n, rows, step, hole = 9, 7, 0.3, 0.15; ux, uz = c - (n - 1) / 2 * step, PZ + 1.05
        # The field of small square holes: strips of brick between them and a dark back 0.2 m behind the face.
        gx = [ux + step * j for j in range(n)]; gz = [uz + step * j for j in range(rows)]; h_ = hole / 2; y = DEEP_; q = lambda a, e, lo, hi_: m.upright([(a, lo), (e, lo), (e, hi_), (a, hi_)], y, BUFF)
        q(x0, x1, PZ, gz[0] - h_); q(x0, x1, gz[-1] + h_, top); q(x0, gx[0] - h_, gz[0] - h_, gz[-1] + h_); q(gx[-1] + h_, x1, gz[0] - h_, gz[-1] + h_)
        for j in range(rows - 1): q(gx[0] - h_, gx[-1] + h_, gz[j] + h_, gz[j + 1] - h_)
        for z in gz:
            for a, e in zip(gx, gx[1:]): q(a + h_, e - h_, z - h_, z + h_)
            for a in gx:
                for s_ in (-1, 1): m.quad((a + s_ * h_, y - 0.2, z - h_), (a + s_ * h_, y, z - h_), (a + s_ * h_, y, z + h_), (a + s_ * h_, y - 0.2, z + h_), "brickTan#8a6f50@0.4", (-s_, 0, 0))
                m.quad((a - h_, y - 0.2, z - h_), (a + h_, y - 0.2, z - h_), (a + h_, y, z - h_), (a - h_, y, z - h_), "brickTan#a98c66@0.4", (0, 0, 1))
        m.upright([(gx[0] - h_, gz[0] - h_), (gx[-1] + h_, gz[0] - h_), (gx[-1] + h_, gz[-1] + h_), (gx[0] - h_, gz[-1] + h_)], y - 0.2, DARKHOLE)
        for z0, z1, o_ in ((gz[0] - h_ - 0.16, gz[0] - h_ - 0.06, 0.03), (gz[-1] + h_ + 0.06, gz[-1] + h_ + 0.16, 0.03)): m.box((gx[0] - 0.25, y, z0), (gx[-1] + 0.25, y + o_, z1), "brickTan#a98c66@0.35", "y-")
        m.quad((x0, 0, PZ), (x1, 0, PZ), (x1, y, PZ), (x0, y, PZ), HOOD, (0, 0, -1)); d = kit.panel(f"cap{i}", "roof", "slab", (c, (DEEP_ - 0.4) / 2, top - 0.1), 0, 0, (x1 - x0, 0.95, 0.2), 4, supports=p.name); m2 = d.mesh((0, 0, 0)); m2.box((x0, 0.05, top), (x1, y + 0.05, top + 0.09), CAP, "z- x- x+")
        for s_, e in ((-1, x0), (1, x1)):
            if abs(e) > 6: m.quad((e, 0, PZ), (e, y, PZ), (e, y, top), (e, 0, top), BUFF, (s_, 0, 0)); m2.quad((e, 0.05, top), (e, y + 0.05, top), (e, y + 0.05, top + 0.09), (e, 0.05, top + 0.09), CAP, (s_, 0, 0))
    # A white sloping hood over each door.
    for i, c in enumerate((-4.17, 0.0, 4.17)):
        w = 1.3; z0 = L[2] + 2.5; p = kit.panel(f"hood{i}", "roof", "metalSheet", (c, 0.62, z0 + 0.25), 0, 0, (2 * w, 1.24, 0.5), 2, supports=f"pf.2.{i}"); m = p.mesh((0, 0, 0)); a, e, y = c - w, c + w, 1.24
        m.quad((a, 0, z0), (e, 0, z0), (e, y, z0), (a, y, z0), HOOD, (0, 0, -1)); m.quad((a, y, z0), (e, y, z0), (e, y, z0 + 0.3), (a, y, z0 + 0.3), HOOD, (0, 1, 0)); m.quad((a, y, z0 + 0.3), (e, y, z0 + 0.3), (e, 0, z0 + 0.62), (a, 0, z0 + 0.62), HOOD, (0, 0.3, 1))
        for s_, x in ((-1, a), (1, e)): m.quad((x, 0, z0), (x, y, z0), (x, y, z0 + 0.3), (x, 0, z0 + 0.62), HOOD, (s_, 0, 0))
        if i == 1: m.text("BLANCO HALL", (c, y + 0.002, z0 + 0.075), 0.16, "paint#2c2622@0.05", 0.008, right=(-1, 0, 0), fit=2.3)
        m.box((c - 0.5, 0.35, z0 - 0.03), (c + 0.5, 0.55, z0), "paint#fff0cf@0!0.8", "z+"); kit.light((c, 0.5, z0 - 0.2), "#ffd9a6", 700, 9, "outside")
portal_block()

# ---- Before the portals: exposed aggregate, two thick benches, beds of pale stones, lanterns, racks. The land falls gently to the lawn.
def sheet(name, x0, y0, x1, y1, mat=AGG, up=0.05, thick=0.6, cut=3.2):
    """Paving that follows the land, in tilted squares that share their corners."""
    nx, ny = max(1, round((x1 - x0) / cut)), max(1, round((y1 - y0) / cut)); zs = lambda y: sum(land(x0 + (x1 - x0) * t, y) for t in (0, 0.25, 0.5, 0.75, 1)) / 5 + up
    for j in range(ny):
        ya, yb = y0 + (y1 - y0) * j / ny, y0 + (y1 - y0) * (j + 1) / ny
        for i in range(nx): xa, xb = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx; s.ramp(((xa + xb) / 2, ya, zs(ya)), ((xa + xb) / 2, yb, zs(yb)), xb - xa, mat, deep=thick) if zs(ya) <= zs(yb) else s.ramp(((xa + xb) / 2, yb, zs(yb)), ((xa + xb) / 2, ya, zs(ya)), xb - xa, mat, deep=thick)
    return zs
s.pad(-6.26, 0.02, 6.26, 2.3, L[2] - 0.02, 0.7, AGG, KERB); PLAZA = sheet("plaza", -7.5, 2.3, 7.5, 9.0)
for x in (-5.4, 5.4):
    z = PLAZA(6.2) - 0.05; s.block(x - 1.6, 5.85, x + 1.6, 6.5, z, z + 0.47, "concreteWorn#c0b6a4@0.25", "concrete#cbc2b1@0.2")
def bed(x0, y0, x1, y1, seed):
    """Pale river stones in a kerb, with a few big ones and grass that has gone to straw."""
    rr = random.Random(seed); z = max(land(x0, y0), land(x1, y1), land(x0, y1), land(x1, y0)); p = s.block(x0, y0, x1, y1, z - 0.4, z + 0.12, KERB, draw=lambda m, w, d, hh: None); m = p.mesh((0, 0, 0))
    m.box((x0, y0, z - 0.5), (x1, y1, z + 0.12), KERB, "z- z+"); m.quad((x0, y0, z + 0.12), (x1, y0, z + 0.12), (x1, y1, z + 0.12), (x0, y1, z + 0.12), STONES, (0, 0, 1))
    for _ in range(int((x1 - x0) * (y1 - y0) * 1.1)):
        x, y, q = rr.uniform(x0 + 0.3, x1 - 0.3), rr.uniform(y0 + 0.3, y1 - 0.3), rr.uniform(0.09, 0.24); m.lathe([(q, z + 0.1), (q * 0.8, z + 0.1 + q * 0.55), (0, z + 0.1 + q * 0.7)], (x, y, 0), ("fieldstone#c9c1b0@0.1", "fieldstone#b3aa9a@0.1", "fieldstone#d6cfc0@0.1")[_ % 3], 6)
    for _ in range(int((x1 - x0) * (y1 - y0) * 0.35)):
        x, y = rr.uniform(x0 + 0.4, x1 - 0.4), rr.uniform(y0 + 0.4, y1 - 0.4)
        for i in range(9): a, l = i * 2.4 + _, rr.uniform(0.35, 0.8); tip = (x + 0.35 * l * math.cos(a), y + 0.35 * l * math.sin(a), z + 0.12 + l); w = (-0.025 * math.sin(a), 0.025 * math.cos(a)); [m.face([(x + w[0], y + w[1], z + 0.1), (x - w[0], y - w[1], z + 0.1), tip], "paint#b3a06d@0.2", (g_ * math.cos(a), g_ * math.sin(a), 0.2)) for g_ in (1, -1)]
bed(-13.8, 0.4, -7.8, 3.0, 3); bed(7.8, 0.4, 13.8, 3.0, 4)
for x, y in ((-7.0, 8.4), (7.0, 8.4), (-20.5, 9.5), (20.5, 9.5)): s.lamp(x, y, land(x, y), circuit="walk")
s.bin(-6.7, 3.4, PLAZA(3.4)); s.bin(6.7, 3.4, PLAZA(3.4))

# ---- Balconies: the railing stands on posts, the undersides are white, a lamp under each.
for g in WINGS:
    u0, u1, v = NICHE[g]; c = (u0 + u1) / 2
    for k in (2, 3): kit.light((*g.F(c, v + 0.8), HI[k] - 0.15), "#ffd9a6", 380, 7, "outside")

# ---- The path that leads down to the round lawn, with a long black handrail beside it.
def handrail(a, z_, side=1.75):
    l = math.dist(a, z_); d = ((z_[0] - a[0]) / l, (z_[1] - a[1]) / l); n = max(1, round(l / 3.2)); q = lambda t: (a[0] + d[0] * l * t - d[1] * side, a[1] + d[1] * l * t + d[0] * side)
    for i in range(n): p, e = q(i / n), q((i + 1) / n); s.pipe_rail((*p, land(*p)), (*e, land(*e)))
handrail((51.0, 17.5), (32.0, 33.0))

# ---- Bicycles.
def rack(x, y, z, n, turn, seed):
    rr = random.Random(seed); low = min(z, 0.4); p = kit.panel(s.name("rack"), "rail", "railing", (x, y, (low + z + 0.9) / 2), turn, 0, (0.7 * n, z + 0.9 - low, 1.6), 0); m = p.mesh((x, y, z)); ST_ = "steel#6c7174@0.2"
    for i in range(n):
        u = (i - (n - 1) / 2) * 0.7; [m.tube((u, v, 0), (u, v, 0.8), 0.024, ST_, 4, caps=False) for v in (-0.3, 0.3)]; m.tube((u, -0.3, 0.8), (u, 0.3, 0.8), 0.024, ST_, 4)
        if rr.random() < 0.55: bicycle(m, u + 0.12, ("paint#7a2f33@0.3", "paint#2f4f63@0.3", "paint#37423a@0.3")[i % 3])
def bicycle(m, w, col, z=0.0):
    BL = "paint#1d1d1f@0.2"; g = lambda a, c, t, mt: m.beam((w, a[0], z + a[1]), (w, c[0], z + c[1]), t, t, mt, up=(1, 0, 0), caps=False)
    for v in (-0.5, 0.5):
        q = [(v + 0.33 * math.cos(j * math.pi / 5), 0.34 + 0.33 * math.sin(j * math.pi / 5)) for j in range(10)]; [g(a, c, 0.03, BL) for a, c in zip(q, q[1:] + q[:1])]
    for a, c in (((-0.5, 0.34), (-0.2, 0.8)), ((-0.2, 0.75), (0.38, 0.78)), ((0.5, 0.34), (0.36, 0.92)), ((-0.2, 0.7), (0.0, 0.32)), ((0.0, 0.32), (0.38, 0.74)), ((-0.5, 0.34), (0.0, 0.32))): g(a, c, 0.035, col)
    m.box((w - 0.07, -0.34, z + 0.86), (w + 0.07, -0.1, z + 0.92), BL); m.beam((w - 0.24, 0.36, z + 0.95), (w + 0.24, 0.36, z + 0.95), 0.03, 0.03, BL)
rack(-10.6, 5.2, land(-10.6, 5.2), 6, 0, 5); rack(10.6, 5.2, land(10.6, 5.2), 6, 0, 8); x, y = M.F(36.5, -1.0); rack(x, y, -1.19, 5, M.F.angle, 11)

# ---- The back: a hard apron before the garage door, the bike room and the east door, gas meters and bins, rain pipes.
for F_, u, v0, w in ((lab.Frame(5.42, -25.0, M.F.angle), 0, -1.6, 3.2), (M.F, 31.2, -2.2, 3.4), (lab.Frame(*J2(-5.9, -0.8), math.atan2(A0[1] - A44[1], A0[0] - A44[0])), 0, -1.7, 3.0)):
    c = [F_(u - w / 2, v0), F_(u + w / 2, v0), F_(u + w / 2, 0.6), F_(u - w / 2, 0.6)]; slab4(kit, b, s.name("apron"), c, L[0] - 0.01, 0.9, "slab", 0, WALK, None, WALK, inside=False); b.floors.pop()
for name, f, p, k, s0, s1, lo, hi, o, m0, m1, first in PIECES:
    if name in ("wb", "mb", "eb") and round(s0 / 3.3) % 5 == 2: f.mesh(p).box((s0 - 0.055, 0.15, lo if k else lo + 0.2), (s0 + 0.055, 0.27, hi), "seamMetal#8f887a@0.3", "y- z- z+")
for i, (u, col) in enumerate(((41.0, "paint#2f4a38@0.4"), (43.4, "paint#33506a@0.4"))):  # two wheeled containers
    x, y = W.F(u, -1.5); p = kit.panel(s.name("skip"), "parapet", "metalSheet", (x, y, land(x, y) + 0.62), W.F.angle + 0.06 * i, 0, (1.9, 1.3, 1.1), 0); m = p.mesh(None); m.box((-0.95, -0.55, -0.5), (0.95, 0.55, 0.5), col, "z-"); m.quad((-1.0, -0.6, 0.5), (1.0, -0.6, 0.5), (1.0, 0.6, 0.65), (-1.0, 0.6, 0.65), "paint#232425@0.3", (0, 0, 1)); m.box((-1.0, 0.5, 0.42), (1.0, 0.6, 0.65), "paint#232425@0.3")

# ---- The roof: gravel, a walk of pads, vents to hide behind, fans, and the plywood shelter over the hole the builders cut.
STRIP = "membrane#8d8478@0.4"
def up_(F, u, v): return b.on(*F(u, v), TOP)
def vent(F, u, v, r_=0.11, high=0.7): x, y = F(u, v); up_(F, u, v).lathe([(r_ + 0.05, TOP), (r_, TOP + 0.05), (r_, TOP + high - 0.16), (r_ * 2, TOP + high - 0.14), (r_ * 1.8, TOP + high), (0, TOP + high)], (x, y, 0), "steel#9a9da0@0.4", 7)
def boxunit(name, F, u, v, w=2.2, d=1.3, hh=1.25, turn=0.0):
    p = kit.panel(name, "parapet", "metalSheet", (*F(u, v), TOP + hh / 2), F.angle + turn, 0, (w, hh, d), 5); m = p.mesh((*F(u, v), TOP)); m.box((-w / 2, -d / 2, 0.12), (w / 2, d / 2, hh), "seamMetal#b9bcbb@0.3", "z-"); m.box((-w / 2 + 0.1, -d / 2 + 0.1, 0), (w / 2 - 0.1, d / 2 - 0.1, 0.12), "lumber#8c7657@0.5", "z- z+")
    for o_ in (-1, 1): m.upright([(-w / 2 + 0.15, 0.3), (w / 2 - 0.15, 0.3), (w / 2 - 0.15, hh - 0.2), (-w / 2 + 0.15, hh - 0.2)], o_ * (d / 2 + 0.01), "paint#83888a@0.3", o_)
    m.face([(0.4 * math.cos(j * 0.785), 0.4 * math.sin(j * 0.785), hh + 0.01) for j in range(8)], "paint#33373a@0.2", (0, 0, 1))
def rooftops():
    rr = random.Random(9)
    for g in WINGS:
        c = g.D / 2; lo, hi = (g.u0 + 1.5, g.u1 - 1.5)
        for i in range(g.n):
            u = g.U(i) + 1.6
            if i % 2 == 0: vent(g.F, u, 3.1 + rr.random() * 0.4, high=0.5 + rr.random() * 0.4)
            if i % 2 == 1: vent(g.F, u, g.D - (3.4 if not NICHE[g][0] - 1 < u < NICHE[g][1] + 1 else 8.4), high=0.5 + rr.random() * 0.4)
        for i, t in enumerate((0.14, 0.33, 0.52, 0.71, 0.88)):
            u = lo + (hi - lo) * t; v = c + (1.9 if i % 2 else -1.7)
            if g is W and abs(u - (SHOLE[0] + SHOLE[2]) / 2) < 3.4: v = c + 2.2
            boxunit(f"{g.name}fan{i}", g.F, u, v, w=2.2 + 0.5 * (i % 2), turn=0.0 if i % 3 else math.pi / 2)
        u = lo
        while u < hi - 0.5: e = min(u + 1.0, hi); q = g.F; x = up_(q, (u + e) / 2, c); x.face([(*q(*t), TOP + 0.03) for t in ((u, c - 0.32), (e - 0.12, c - 0.32), (e - 0.12, c + 0.32), (u, c + 0.32))], STRIP, (0, 0, 1)); u += 1.0
rooftops()
def shelter():
    u0, v0, u1, v1 = SHOLE; u0, v0, u1, v1 = u0 - 0.35, v0 - 0.3, u1 + 0.35, v1 + 0.3; F = W.F; hh = 2.3; posts = []; PLY, STUD = "osb#b08d5a@0.45", "lumber#a78a5e@0.4"
    for i, (u, v) in enumerate(((u0, v0), (u1, v0), (u1, v1), (u0, v1))): p = kit.panel(f"shp{i}", "column", "woodPost", (*F(u, v), TOP + hh / 2), F.angle, 0, (0.12, hh, 0.12), 5, supports=panel_at(*F(u, v), TOP).name); p.mesh(None).box((-0.05, -0.05, -hh / 2), (0.05, 0.05, hh / 2), STUD, "z- z+"); posts.append(p.name)
    c, w, d = F((u0 + u1) / 2, (v0 + v1) / 2), u1 - u0 + 0.5, v1 - v0 + 0.5; p = kit.panel("shroof", "roof", "woodDoor", (*c, TOP + hh + 0.05), F.angle, 0, (w, d, 0.1), 6, supports=",".join(posts), need=0.6); m = p.mesh((*c, TOP + hh)); m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 0.1), PLY); [m.box((-w / 2 + (w - 1.2) * j / 2, -d / 2, 0.1), (-w / 2 + (w - 1.2) * j / 2 + 1.18, d / 2, 0.115), "corrugated#9aa0a0@0.35", "z-") for j in range(3)]
    for i, (a, e, z0) in enumerate((((u0, v0), (u1, v0), 0), ((u1, v0), (u1, v1), 0))):  # plywood on two sides
        l = math.dist(a, e); mid = F((a[0] + e[0]) / 2, (a[1] + e[1]) / 2); p = kit.panel(f"shply{i}", "partition", "woodDoor", (*mid, TOP + hh / 2), F.angle + (math.pi / 2 if i else 0), 0, (l - 0.14, hh - 0.04, 0.05), 5); m = p.mesh(None); m.box((-l / 2 + 0.07, -0.025, -hh / 2 + 0.02), (l / 2 - 0.07, 0.025, hh / 2 - 0.02), PLY, "z- z+")
shelter()
