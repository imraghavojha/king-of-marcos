# What years of sun and rain leave on a flat red roof: laps between the sheets, flashing along the walls, drains, puddle marks, patches,
# and what roofers and painters forgot. Runs inside outside.py, after the yard. Seams and marks lie on the roof panels and break with them.
LAP, FLASH, PATCHES = "membrane#84483b@0.6", "membrane#77443a@0.8", ("membrane#a9665a@0.35", "membrane#8c4d42@0.4", "membrane#a35f4c@0.3")
MARK = {"damp": "membrane#8b4d40@0.8", "silt": "membrane#9f6857@0.8", "dust": "membrane#a05e4f@0.65"}
rnd_ = _r.Random(2026)


def r_convex(poly, ring):
    """The part of poly inside a convex ring."""
    if area2(ring) < 0: ring = ring[::-1]
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        if len(poly) < 3: return []
        nx, ny = by - ay, ax - bx; poly = clip(poly, nx, ny, nx * ax + ny * ay)
    return poly if len(poly) > 2 and abs(area2(poly)) > 0.01 else []


def r_lay(points, z, mat, up):
    """A thin flat shape in building axes on every roof panel it touches."""
    x0, x1, y0, y1 = min(p[0] for p in points), max(p[0] for p in points), min(p[1] for p in points), max(p[1] for p in points)
    for _, F, r, rz, p in ROOFS:
        if abs(rz - z) > 0.02: continue
        a, c = p.center, p.props["size"]
        if abs(a[0] - (x0 + x1) / 2) > c[0] / 2 + (x1 - x0) / 2 or abs(a[1] - (y0 + y1) / 2) > c[1] / 2 + (y1 - y0) / 2: continue
        piece = r_convex(list(points), [F(*q) for q in r])
        if piece: p.mesh((0, 0, 0)).face([(*q, z + up) for q in piece], mat, (0, 0, 1))


# ---- Laps every 2.4 m, with a cross joint in each lane.
for name, F, r, z, p in ROOFS:
    if name not in ("rw", "rs", "rm", "rt", "ax.r"): continue
    m = p.mesh((0, 0, 0)); x0, x1 = min(q[0] for q in r), max(q[0] for q in r); k = math.ceil((x0 + 0.05) / 2.4)
    while k * 2.4 < x1 - 0.05:
        x = k * 2.4; cross = sorted(a[1] + (e[1] - a[1]) * (x - a[0]) / (e[0] - a[0]) for a, e in zip(r, r[1:] + r[:1]) if (a[0] > x) != (e[0] > x)); k += 1
        if len(cross) < 2: continue
        y0, y1 = cross[0], cross[-1]; m.face([(*F(x + o, y), z + 0.014) for o, y in ((-0.035, y0), (0.035, y0), (0.035, y1), (-0.035, y1))], LAP, (0, 0, 1))
        y = y0 + (y1 - y0) * (0.2 + 0.6 * ((k * 7 % 11) / 11))
        if x + 2.3 < x1 and y1 - y0 > 3 and k % 3 == 0: m.face([(*F(x + o, y + v), z + 0.014) for o, v in ((0.035, -0.035), (2.3, -0.035), (2.3, 0.035), (0.035, 0.035))], LAP, (0, 0, 1))

# ---- Flashing: the membrane turns up at every parapet and wall, darker, with the dirt that collects there.
EDGES = [("pwa", [W0, W1, W2, M0, M1, M2], RW), ("pwb", [X0, W0], RW), ("psa", [T0, S1, S2, S3, S4, S5], RS), ("pma", [X0, X1, M2, N1, E1, C0, T0, T1, T2, S5, X0], TOP)]
EDGEP = {p.name: p for p in kit.panels}
for name, pts, z in EDGES:
    for i, (a, e) in enumerate(zip(pts, pts[1:])):
        g = Facade(kit, f"{name}{i}", a, e); n = max(1, round(g.length / 5.6)); l = g.length; e0, e1 = (min(0.55, l / 3), l - min(0.55, l / 3))
        for j in range(n):
            u0, u1 = l * j / n, l * (j + 1) / n; m = g.mesh(EDGEP[f"{name}{i}.{j}"]); m.quad((u0, -0.335, z + 0.3), (u1, -0.335, z + 0.3), (min(u1, e1), -0.5, z + 0.016), (max(u0, e0), -0.5, z + 0.016), FLASH, (0, -0.6, 0.6))
        if l > 6: d = g.dir; o = lambda u, v: (a[0] + d[0] * u + d[1] * v, a[1] + d[1] * u - d[0] * v); r_lay([o(e0, 0.45), o(e1, 0.45), *[o(e1 - (e1 - e0) * t / 8, 0.75 + 0.45 * rnd_.random()) for t in range(9)]], z, MARK["damp"], 0.005)


def r_blot(x, y, r, z, kind="damp", up=0.006, n=10, flat=1.0, turn=0.0):
    c, s_ = math.cos(turn), math.sin(turn); ring = []
    for i in range(n): k = r * (0.9 + 0.17 * rnd_.random() + 0.1 * math.sin(i * 1.9 + x)); u, v = k * math.cos(2 * math.pi * i / n), k * flat * math.sin(2 * math.pi * i / n); ring.append((x + u * c - v * s_, y + u * s_ + v * c))
    r_lay(ring, z, MARK.get(kind, kind), up)
def r_drain(x, y, z):
    """A roof drain under an iron basket, the ring a puddle leaves, leaves that never went down."""
    r = 1.1 + 0.9 * rnd_.random(); r_blot(x, y, r, z, "damp", 0.006); r_blot(x, y, r * 0.62, z, "silt", 0.009); m = roofmesh(x, y, z); m.lathe([(0.2, 0.012), (0.2, 0.05), (0.11, 0.07), (0.1, 0.16), (0.0, 0.2)], (x, y, z), DARKSTEEL, 7)
    for _ in range(7): a, k = rnd_.uniform(0, 6.3), rnd_.uniform(0.25, 0.8); u, v, t = x + k * math.cos(a), y + k * math.sin(a), rnd_.uniform(0, 3); m.face([(u + 0.07 * math.cos(t + i * math.pi / 2), v + 0.07 * math.sin(t + i * math.pi / 2) * 0.7, z + 0.018) for i in range(4)], rnd_.choice(LEAF), (0, 0, 1))
for x, y in ((9.6, 16.2), (31.0, 17.5), (43.9, 2.0), (33.4, -22.4), (4.4, -24.4), (-5.3, 6.4)): r_drain(x, y, TOP)
for x, y in ((-36.4, -12.0), (-36.4, 10.6), (-30.4, 31.1), (-12.4, 31.1), (-18.6, -24.6), (-7.8, 2.6), (6.6, 32.6), (11.0, 21.0)): r_drain(x, y, RW)
for u, v in ((-1.2, -16.8), (-15.4, -24.0), (-23.9, -20.6)): r_drain(*S(u, v), RS)
r_drain(18.3, 26.0, AZ)

# ---- Marks where water runs from the pipes and units, bleached fields, and patches of newer membrane.
for x, y, r, kind, f, t in ((7.6, 1.0, 2.6, "damp", 0.45, 1.55), (14.0, 7.0, 3.4, "dust", 0.8, 0.4), (27.0, 1.0, 4.2, "dust", 0.7, 1.0), (21.0, -8.6, 2.8, "damp", 0.5, 0.1), (36.6, 3.6, 2.4, "damp", 0.4, 1.6), (18.6, 13.6, 2.2, "damp", 0.6, 0.0), (30.0, 9.0, 2.0, "damp", 0.7, 0.7), (1.6, -18.4, 2.6, "dust", 0.7, 0.2), (28.4, -17.4, 3.0, "damp", 0.5, 0.1), (9.4, -20.0, 1.8, "damp", 0.7, 1.2)): r_blot(x, y, r, TOP, kind, 0.004, 12, f, t)
for x, y, r, kind, f, t in ((-22.6, 20.6, 2.6, "damp", 0.5, 1.5), (-33.0, -4.6, 2.4, "dust", 0.8, 0), (-20.4, -4.6, 3.2, "dust", 0.7, 0.8), (-10.0, 20.6, 2.6, "damp", 0.6, 0.3), (-22.4, -16.0, 2.0, "damp", 0.5, 1.5), (-33.4, 24.6, 1.9, "damp", 0.7, 0.2), (2.0, 27.6, 2.2, "damp", 0.6, 1.0), (-9.4, -10.6, 2.0, "dust", 0.8, 0)): r_blot(x, y, r, RW, kind, 0.004, 12, f, t)
for u, v, r, kind in ((-9.0, -17.0, 3.0, "dust"), (-4.6, -21.0, 1.7, "damp"), (-18.0, -14.6, 2.0, "damp")): r_blot(*S(u, v), r, RS, kind, 0.004, 12, 0.7, 0.4)
for i, (x, y, w, d, t, z) in enumerate(((12.0, 11.2, 2.0, 1.2, 0.05, TOP), (25.2, -6.2, 1.2, 1.2, 0.0, TOP), (22.6, 15.2, 2.6, 0.9, 0.07, TOP), (40.6, -18.0, 1.6, 1.0, 0.1, TOP), (0.4, 2.6, 1.0, 1.4, 0.0, TOP), (-30.0, 13.0, 2.2, 1.1, 0.0, RW), (-11.6, 28.4, 1.2, 1.2, 0.1, RW), (-23.0, -9.0, 1.1, 1.9, 0.0, RW), (-35.0, 5.2, 1.0, 1.0, 0.0, RW), (*S(-12.6, -11.0), 2.0, 1.2, S.angle, RS))):
    c, k = math.cos(t), math.sin(t); r_lay([(x + u * c - v * k, y + u * k + v * c) for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))], z, PATCHES[i % 3], 0.018)

# ---- Walking pads from the stair heads to the units, so that nobody wears out the sheet.
def r_pads(points, z):
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        l = math.dist((ax, ay), (bx, by)); d = ((bx - ax) / l, (by - ay) / l); n = max(1, int(l / 1.0))
        for i in range(n): u = (i + 0.5) * l / n; x, y = ax + d[0] * u, ay + d[1] * u; roofmesh(x, y, z).face([(x + d[0] * a - d[1] * v, y + d[1] * a + d[0] * v, z + 0.03) for a, v in ((-0.42, -0.38), (0.42, -0.38), (0.42, 0.38), (-0.42, 0.38))], "gravelRoof#8c8579@0.5", (0, 0, 1))
r_pads([(39.6, 11.2), (32.0, 11.6), (25.6, 5.6)], TOP); r_pads([(-1.4, -6.1), (3.6, -6.1), (3.6, 5.8)], TOP); r_pads([(-7.6, -3.5), (-15.6, -3.5)], RW); r_pads([S(-20.2, -17.0), S(-13.2, -19.4)], RS)

# ---- One thin pipe along the parapet on short timbers, with a bend up to a box at the end.
def r_line(points, z, r=0.045, high=0.17):
    for k, ((ax, ay), (bx, by)) in enumerate(zip(points, points[1:])):
        l = math.dist((ax, ay), (bx, by)); d = ((bx - ax) / l, (by - ay) / l); n = max(1, round(l / 5.2))
        for i in range(n):
            u0, u1 = l * i / n, l * (i + 1) / n; q = lambda u, v, h_: (ax + d[0] * u - d[1] * v, ay + d[1] * u + d[0] * v, z + h_); m = roofmesh(*q((u0 + u1) / 2, 0, 0)[:2], z); m.tube(q(u0, 0, high), q(u1, 0, high), r, GREYPIPE, 5, caps=False)
            for u in ((u0 * 3 + u1) / 4, (u0 + u1 * 3) / 4): m.beam(q(u, -0.16, (high - r) / 2), q(u, 0.16, (high - r) / 2), 0.09, high - r, "lumber#7d6750@0.6")
    x, y = points[-1]; m = roofmesh(x, y, z); m.tube((x, y, z + high), (x, y, z + 0.62), r, GREYPIPE, 5, caps=False); m.box((x - 0.16, y - 0.09, z + 0.6), (x + 0.16, y + 0.09, z + 1.0), "paint#8f928c@0.4")
r_line([(-5.0, -3.6), (-5.0, 15.9), (12.0, 15.95), (39.3, 17.9)], TOP); r_line([(21.8, -23.3), (43.7, -21.4), (43.6, 8.6)], TOP)
r_line([(-36.0, -24.4), (-36.0, 30.7), (-7.4, 30.8)], RW); r_line([S(-1.5, -9.4), S(-1.5, -23.2), S(-20.0, -23.2)], RS)
for x, y in ((15.4, 16.0), (28.6, 16.6), (43.4, -8.0), (25.0, -22.0), (2.0, -23.6)): cowl(x, y, TOP, 0.12)
for x, y in ((-36.2, -2.4), (-36.2, 21.4), (-22.4, 30.2), (-28.4, -24.0)): cowl(x, y, RW, 0.12)

# ---- What was left up here: rolls of membrane under two bricks, a tar kettle, and the place where the sign painters take their break.
def r_rolls(m, w, d, h_):
    for x, zz in ((-0.3, 0.17), (0.04, 0.17), (0.38, 0.17), (-0.13, 0.47), (0.21, 0.47)): m.tube((x, -d / 2, -h_ / 2 + zz), (x, d / 2, -h_ / 2 + zz), 0.165, "membrane#985648@0.4" if zz < 0.3 else "membrane#4a4744@0.4", 9)
solid("rolls", 24.6, 16.2, TOP, 1.1, 1.9, 0.64, RED, r_rolls, 0.1, st=4); solid("rolls", -10.6, 8.6, RW, 1.1, 1.9, 0.64, RED, r_rolls, 1.5, st=2)
def r_kettle(m, w, d, h_): m.tube((-0.35, 0, -h_ / 2 + 0.55), (0.45, 0, -h_ / 2 + 0.55), 0.33, "charred#2a2725@0.6", 10); m.tube((0.2, 0, -h_ / 2 + 0.8), (0.2, 0, h_ / 2), 0.05, RUSTY, 6); [m.beam((x, o * 0.28, -h_ / 2), (x, o * 0.16, -h_ / 2 + 0.4), 0.05, 0.05, RUSTY) for x in (-0.3, 0.4) for o in (-1, 1)]; m.box((-0.75, -0.16, -h_ / 2), (-0.45, 0.16, -h_ / 2 + 0.34), "steel#74777a@0.6", "z-")
solid("kettle", -33.6, -22.4, RW, 1.5, 0.8, 1.25, RUSTY, r_kettle, 0.3, build="metalSheet", st=2)
def r_chair(x, y, z, turn, mat):
    m = roofmesh(x, y, z); c, k = math.cos(turn), math.sin(turn); q = lambda u, v, h_: (x + u * c - v * k, y + u * k + v * c, z + h_)
    for o in (-1, 1): m.beam(q(o * 0.21, -0.2, 0.0), q(o * 0.21, 0.24, 0.84), 0.025, 0.025, STEEL, caps=False); m.beam(q(o * 0.21, 0.24, 0.0), q(o * 0.21, -0.2, 0.45), 0.025, 0.025, STEEL, caps=False)
    for a in ([q(-0.21, -0.22, 0.44), q(0.21, -0.22, 0.44), q(0.21, 0.16, 0.42), q(-0.21, 0.16, 0.42)], [q(-0.21, 0.16, 0.56), q(0.21, 0.16, 0.56), q(0.21, 0.24, 0.84), q(-0.21, 0.24, 0.84)]):
        for o in (1, -1): m.face(a, mat, (o * -k * -0.2, o * -0.2 * c, o))
def r_tin(x, y, z, r, h_, mat, base=TOP): roofmesh(x, y, base).lathe([(r, 0.0), (r, h_), (r * 0.86, h_), (r * 0.86, h_ - 0.03), (0.0, h_ - 0.03)], (x, y, z), mat, 9)
for x, t, mat in ((36.6, 3.3, "canvas#7f2620@0.3"), (38.0, 2.95, "canvas#3f5a3f@0.3"), (39.5, 3.6, "canvas#7f2620@0.3")): r_chair(x, -20.6 + (x - 38) * 0.08, TOP, t, mat)
solid("crate", 37.3, -20.0, TOP, 0.7, 0.5, 0.45, TIMBERY, st=4)
for x, y, r, h_, mat in ((37.2, -20.0, 0.05, 0.1, "paint#d8d4c8@0.4"), (37.45, -19.95, 0.05, 0.1, "paint#3b6d70@0.4")): r_tin(x, y, TOP + 0.45, r, h_, mat)
for x, y, mat in ((40.4, -20.2, "paint#7f2620@0.4"), (40.75, -20.5, "paint#c9b37a@0.4"), (40.3, -20.7, "paint#e4e3dd@0.4")): r_tin(x, y, TOP, 0.15, 0.32, mat)
r_blot(40.0, -19.4, 0.35, TOP, "paint#7f2620@0.4", 0.02, 8); r_blot(39.4, -19.2, 0.2, TOP, "paint#c9b37a@0.4", 0.02, 8)
