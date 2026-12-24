# The bridge, the court under it, roofs, the yards behind. Runs inside model.py.
import random as _r
TITLE = "JOANN COLE MITTE"  # content/names.ts: a building named after people keeps its name. If the pair is to read MITTA, change it here
WHITE, COLUMN, STONEW, GREYPIPE, DARKTIN = "paint#e4e3dd@0.2", "stucco#c7b08c@0.3", "concrete#c2bbab@0.4", "steel#a9aaa6@0.35", "seamMetal#4a4440@0.35"
LEAF = ("paint#7a5a34@0.3", "paint#8c6a3c@0.3", "paint#6a4a2c@0.3")


def pipes(m, a, e, high=1.05, posts=1.7, rows=4, mat=WHITE, r=0.024):
    """White pipe railing from a to e in the axes of mesh m, whose origin is given in the points."""
    l = math.dist(a, e); n = max(1, round(l / posts))
    for i in range(n + 1): q = tuple(a[k] + (e[k] - a[k]) * i / n for k in range(3)); m.tube(q, (q[0], q[1], q[2] + high), r, mat, 5, caps=False)
    for j in range(rows): z = high * (j + 1) / rows; m.tube((a[0], a[1], a[2] + z), (e[0], e[1], e[2] + z), r, mat, 5, caps=False)


def white_rail(a, e, storey, supports, set_=None, **more):
    l = math.dist(a[:2], e[:2]); mid = tuple((a[k] + e[k]) / 2 for k in range(3)); lo, hi = min(a[2], e[2]), max(a[2], e[2])
    p = kit.panel(s.name("whiterail"), "rail", "railing", (mid[0], mid[1], (lo + hi + 1.05) / 2), math.atan2(e[1] - a[1], e[0] - a[0]), 0, (l, hi - lo + 1.05, 0.06), storey, supports=supports, set=set_)
    pipes(p.mesh(None), (-l / 2, 0, a[2] - (lo + hi + 1.05) / 2), (l / 2, 0, e[2] - (lo + hi + 1.05) / 2), **more); return p


def pier(name, x, y, top, r=0.36):
    z0 = min(land(x, y), 0.1) - 0.4; p = kit.panel(name, "column", "concrete", (x, y, (z0 + top) / 2), 0, 0, (2 * r, top - z0, 2 * r), 0); m = p.mesh((x, y, 0)); m.tube((0, 0, z0), (0, 0, top), r, COLUMN, 14, caps=False); m.tube((0, 0, top - 0.16), (0, 0, top), r + 0.07, COLUMN, 14); return name


# ---- The bridge. A flat slab on round tan columns, rounded underneath, level with the second storey at the glass and with the hill at the far end.
BW, BZ = 1.75, L[1] - 0.03; B0 = (inv(S, (0, 0)) and S(GW, 0)[0] + 0.55, -29.3); B1 = (62.6, -30.3); BTOP = land(63.4, -30.3) + 0.05
def hull(m, half, long, t=0.24, belly=0.36, n=8, axis=0):
    """Slab with a curved belly across x, running along y, its walking face at z = 0."""
    prof = [(-half, -t)] + [(-half * math.cos(math.pi * i / n), -t - belly * math.sin(math.pi * i / n)) for i in range(1, n)] + [(half, -t)]; q = lambda u, v, z: (u, v, z) if axis == 0 else (v, u, z)
    m.face([q(-half, -long / 2, 0), q(half, -long / 2, 0), q(half, long / 2, 0), q(-half, long / 2, 0)], WALK, (0, 0, 1))
    for o in (-1, 1): m.face([q(o * half, -long / 2, -t), q(o * half, long / 2, -t), q(o * half, long / 2, 0), q(o * half, -long / 2, 0)], STONEW, q(o, 0, 0))
    for (u0, z0), (u1, z1) in zip(prof, prof[1:]): m.face([q(u0, -long / 2, z0), q(u1, -long / 2, z1), q(u1, long / 2, z1), q(u0, long / 2, z0)], STONEW, q((u0 + u1) * 0.3, 0, -1))
    for o in (-1, 1): m.face([q(u, o * long / 2, z) for u, z in [(-half, 0), (half, 0), *prof[::-1]]], STONEW, q(0, o, 0))
# The landing in front of the glass fills the corner between the two walls.
PV = -7.6; piers = [pier(f"pier.l{i}", *S(u, v), BZ - 0.5) for i, (u, v) in enumerate(((2.4, -6.5), (7.9, -6.5), (2.4, -1.2), (7.9, -1.2)))]
for i in range(2):
    c = S(GW * (i + 0.5) / 2, PV / 2); p = kit.panel(f"landing.{i}", "floor", "slab", (*c, BZ - 0.21), S.angle, 0, (GW / 2, -PV - 0.02, 0.42), 1, supports=f"pier.l{i},pier.l{i + 2}"); hull(p.mesh((*c, BZ)), -PV / 2 - 0.01, GW / 2, 0.26, 0.3, 8, 1); b.floors.append((c[0] - 2.6, c[1] - 4, c[0] + 2.6, c[1] + 4, BZ, p))
white_rail((*S(0.15, PV + 0.1), BZ), (*S(GW / 2, PV + 0.1), BZ), 1, "landing.0"); white_rail((*S(GW / 2, PV + 0.1), BZ), (*S(GW - 0.05, PV + 0.1), BZ), 1, "landing.1"); white_rail((*S(GW - 0.08, -0.35), BZ), (*S(GW - 0.08, -3.3), BZ), 1, "landing.1")
NB = 5; e_ = ((B1[0] - B0[0]) / math.dist(B0, B1), (B1[1] - B0[1]) / math.dist(B0, B1)); LB = math.dist(B0, B1); bz = lambda t: BZ + (BTOP - BZ) * t; bp = lambda t, o=0.0: (B0[0] + (B1[0] - B0[0]) * t - e_[1] * o, B0[1] + (B1[1] - B0[1]) * t + e_[0] * o)
hold = ["pier.l1,pier.l3"]
for i in range(1, NB): x, y = bp(i / NB); hold.append(pier(f"pier.b{i}", x, y, bz(i / NB) - 0.5))
c = bp(1.0); z0 = 0.3; p = kit.panel("abutment", "wall", "concrete", (c[0] + 0.1, c[1], (z0 + BTOP - 0.25) / 2), math.atan2(e_[1], e_[0]) + math.pi / 2, 0, (2 * BW + 0.5, BTOP - 0.25 - z0, 0.9), 0); p.mesh(None).box((-BW - 0.25, -0.45, -(BTOP - z0) / 2), (BW + 0.25, 0.45, (BTOP - 0.25 - z0) / 2), STONEW); hold.append("abutment")
for i in range(NB):
    t0, t1 = i / NB, (i + 1) / NB; (x0, y0), (x1, y1) = bp(t0), bp(t1); rise = bz(t1) - bz(t0); r_ = math.dist((x0, y0), (x1, y1)); long = math.hypot(rise, r_)  # it climbs toward the hill
    p = kit.panel(f"bridge.{i}", "floor", "slab", ((x0 + x1) / 2, (y0 + y1) / 2, (bz(t0) + bz(t1)) / 2 - 0.21), math.atan2(-e_[1], -e_[0]) - math.pi / 2, math.atan2(rise, r_), (2 * BW, long, 0.42), 1, supports=hold[i] + "," + hold[i + 1]); m = p.mesh(((x0 + x1) / 2, (y0 + y1) / 2, (bz(t0) + bz(t1)) / 2)); hull(m, BW, long + 0.02)
    for o in (-1, 1):
        for j in range(2): ta, tb = t0 + (t1 - t0) * j / 2, t0 + (t1 - t0) * (j + 1) / 2; white_rail((*bp(ta, o * (BW - 0.1)), bz(ta)), (*bp(tb, o * (BW - 0.1)), bz(tb)), 1, p.name)
a, c = (B1[0] + 0.3, B1[1], BTOP - 0.02), (B1[0] + 4.2, B1[1] - 0.6, land(B1[0] + 4.2, B1[1] - 0.6) + 0.04); low_ = min(a[2], c[2]) - 0.32
kit.panel("hill", "floor", "concrete", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (low_ + 0.3) / 2), math.atan2(c[1] - a[1], c[0] - a[0]), 0, (3.9, 3.4, low_ - 0.3), 0); s.ramp(a, c, 3.4, WALK, deep=0.4)


def bike(at, turn, tint, z, storey=1, supports=None, lean=0.12):
    """A bicycle leaning on something."""
    p = kit.panel(s.name("bike"), "rail", "railing", (*at, z + 0.52), turn, 0, (1.7, 1.0, 0.18), storey, supports=supports, health=30); m = p.mesh((*at, z)); G_ = "paint#1c1c1e@0.2"; tilt = lambda u, h_: (u, -h_ * lean, h_)
    for c in (-0.52, 0.52):
        for i in range(10):
            a, e = math.pi * i / 5, math.pi * (i + 1) / 5; q = lambda t, r: tilt(c + r * math.cos(t), 0.34 + r * math.sin(t))
            for o in (1, -1): m.face([q(a, 0.34), q(e, 0.34), q(e, 0.305), q(a, 0.305)], G_, (0, o, 0))
        for i in range(4): t = math.pi * i / 4; m.beam(tilt(c - 0.31 * math.cos(t), 0.34 - 0.31 * math.sin(t)), tilt(c + 0.31 * math.cos(t), 0.34 + 0.31 * math.sin(t)), 0.006, 0.006, STEEL, up=(0, 1, 0), caps=False)
    J = {"bb": (-0.08, 0.3), "seat": (-0.2, 0.78), "head": (0.36, 0.76), "rear": (-0.52, 0.34), "front": (0.52, 0.34)}
    for a, e in (("bb", "seat"), ("bb", "head"), ("seat", "head"), ("bb", "rear"), ("seat", "rear"), ("head", "front")): m.beam(tilt(*J[a]), tilt(*J[e]), 0.032, 0.032, tint, up=(0, 1, 0), caps=False)
    a = tilt(-0.23, 0.9); m.box((a[0] - 0.13, a[1] - 0.05, a[2] - 0.03), (a[0] + 0.12, a[1] + 0.05, a[2] + 0.02), G_); a = tilt(0.34, 0.95); m.beam((a[0], a[1] - 0.26, a[2]), (a[0], a[1] + 0.26, a[2]), 0.026, 0.026, G_); m.beam(tilt(0.36, 0.76), a, 0.028, 0.028, STEEL, up=(0, 1, 0), caps=False)
way = math.atan2(e_[1], e_[0])
for t, o, tint in ((0.10, 1, "paint#7f2620@0.2"), (0.135, 1, "paint#2c4a5c@0.2"), (0.33, -1, "paint#c9b37a@0.2"), (0.36, -1, "paint#3f5a3f@0.2"), (0.72, 1, "paint#d8d6d0@0.2")): bike(bp(t, o * (BW - 0.32)), way + (math.pi if o < 0 else 0), tint, bz(t), 1, f"bridge.{int(t * NB)}")
for u, tint in ((1.0, "paint#5b2f6a@0.2"), (3.1, "paint#26282b@0.2")): bike(S(u, PV + 0.42), S.angle + math.pi, tint, BZ, 1, "landing.0")

# ---- The court below: paving, a low wall to sit on against the hill, leaves.
CP = [S(0.05, 0.0), S(GW + 0.3, 0.0), S(GW + 0.3, -8.6), (27.4, -34.4), S(0.05, -10.2)]
sheet("court", CP[::-1], 0.08, 0.5, "slab", 0, "concrete#b9b1a0@0.5", None, S, shown=True, edge=STONEW)
def seat(pts, high, z=None, thick=0.46):
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        n = max(1, round(math.dist((ax, ay), (bx, by)) / 3.2))
        for i in range(n):
            a, e = [(ax + (bx - ax) * t, ay + (by - ay) * t) for t in (i / n, (i + 1) / n)]; za, zb = [(land(*q) if z is None else z) + high for q in (a, e)]; s.sloped_wall(a, e, min(za, zb) - high - 0.5, za, zb, thick, TAN, STONEW)
seat([S(GW + 0.35, -0.5), S(GW + 0.35, -8.5), (28.6, -33.9), (24.6, -34.3)], 0.5, 0.08); seat([S(1.0, -10.4), S(1.0, -15.4)], 0.45, 0.05)
rr = _r.Random(7)
def leaves(x0, y0, x1, y1, n, z=None, mesh=None):
    """Dead plane leaves in drifts."""
    for _ in range(n):
        x, y = rr.uniform(x0, x1), rr.uniform(y0, y1); zz = (z if z is not None else land(x, y) + 0.02) + 0.012; a, r_ = rr.uniform(0, 6.3), rr.uniform(0.05, 0.1); (mesh or b.on(x, y, zz)).face([(x + r_ * math.cos(a + k * math.pi / 2) * (1 if k % 2 else 0.7), y + r_ * math.sin(a + k * math.pi / 2) * (1 if k % 2 else 0.7), zz + (0.02 if k == 0 else 0)) for k in range(4)], rr.choice(LEAF), (0, 0, 1))
leaves(21.4, -33.0, 23.0, -25.2, 60, 0.08); leaves(28.4, -32.6, 31.0, -25.0, 70, 0.08); leaves(23, -33.6, 28, -32.0, 40, 0.08)
for x, y, t in ((22.2, -27.6, math.pi / 2 + S.angle), (22.4, -30.4, math.pi / 2 + S.angle)): s.bench(x, y, 0.08, t)
s.bin(29.9, -25.0, 0.08)
for p in S(4.95, -3.8),: kit.light((*p, BZ - 0.75), "#ffe2b8", 420, 9, "court")
for u in (2.4, 7.9): kit.light((*S(u, -4.0), BZ - 0.75), "#ffe2b8", 380, 8, "court")
m = kit.panel("sign", "parapet", "metalSheet", (33.4, -38.6, land(33.4, -38.6) + 0.85), math.radians(-33.5), 0, (2.0, 1.7, 0.1), 0).mesh(None)
for x in (-0.86, 0.86): m.box((x - 0.05, -0.05, -1.2), (x + 0.05, 0.05, 0.85), "paint#4a3a2c@0.2", "z-")
m.box((-0.98, -0.035, 0.02), (0.98, 0.035, 0.78), "paint#501214@0.15")
for o in (1, -1): m.text(TITLE, (0, 0.036 * o, 0.5), 0.15, "paint#e9e2d0@0.1", 0.004, right=(-o, 0, 0), fit=1.8, font="serif"); m.text("ART AND DESIGN", (0, 0.036 * o, 0.27), 0.11, "paint#c9b37a@0.1", 0.004, right=(-o, 0, 0), fit=1.6); m.text("GALLERY UPSTAIRS", (0, 0.036 * o, 0.1), 0.07, "paint#e9e2d0@0.1", 0.004, right=(-o, 0, 0), fit=1.6)
g = WALLS["se"]; n = g.length; near = [p for p in kit.panels if p.name.startswith("se.1.")]  # letters on the plain wall, read from the bridge
for word, z in ((TITLE, 8.15), ("BUILDING", 7.7)):
    for p in near[-1:]: g.mesh(p).text(word, (n - 2.55, 0.0, z), 0.32, BLACK, 0.05, right=(-1, 0, 0), fit=4.6)


# ---- Beds along the walls that stand in the hill: they close the edge of the cut.
def beds(a, z, wide, out=1, step=3.2):
    n = max(1, round(math.dist(a, z) / step)); d = ((z[0] - a[0]) / math.dist(a, z), (z[1] - a[1]) / math.dist(a, z)); o = (-d[1] * out, d[0] * out)
    for i in range(n):
        p, q_ = [(a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t) for t in (i / n, (i + 1) / n)]; far_ = [(v[0] + o[0] * wide, v[1] + o[1] * wide) for v in (p, q_)]; top = max(land(*v) for v in far_) + 0.05; q = [p, q_, far_[1], far_[0]]
        if area2(q) < 0: q = q[::-1]
        xs, ys = [v[0] for v in q], [v[1] for v in q]; r = kit.slab(s.name("bed"), min(xs), min(ys), max(xs), max(ys), top, max(top + 0.3, 0.5), "slab", 0, MULCH, None, outline=q, edge=STONEW, inside=False); m = r.mesh((0, 0, 0))
        for _ in range(3):
            t, k_ = rr.uniform(0.1, 0.9), rr.uniform(0.35, 0.8); x, y = p[0] + (q_[0] - p[0]) * t + o[0] * wide * k_, p[1] + (q_[1] - p[1]) * t + o[1] * wide * k_; h_ = rr.uniform(0.35, 0.7); mat = rr.choice(("canvas#8f8a58@0.2", "canvas#6b7a4c@0.2", "canvas#a4935f@0.2"))
            for j in range(5): a_ = j * 1.257 + rr.random(); t_ = (x + 0.35 * h_ * math.cos(a_), y + 0.35 * h_ * math.sin(a_), top + h_); w = (-0.05 * math.sin(a_), 0.05 * math.cos(a_)); [m.face([(x - w[0], y - w[1], top), (x + w[0], y + w[1], top), t_], mat, (o_ * math.cos(a_), o_ * math.sin(a_), 0.2)) for o_ in (1, -1)]
beds(S(GW + 0.7, 0), E1, 1.7, -1); beds(E1, (45.27, -11.0), 1.4, -1); beds((45.13, 4.0), N1, 1.4, -1)

# ---- Roofs: rows of grey pipes on small feet, fans, the plant.
def roofmesh(x, y, z):
    best = min((f for f in b.floors if abs(f[4] - z) < 0.3), key=lambda f: max(f[0] - x, 0, x - f[2]) + max(f[1] - y, 0, y - f[3])); return best[5].mesh((0, 0, 0))
def duct(points, z, rows=2, r=0.13, gap=0.4, high=0.42):
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        l = math.dist((ax, ay), (bx, by)); d = ((bx - ax) / l, (by - ay) / l); n = max(1, round(l / 5.5))
        for i in range(n):
            u0, u1 = l * i / n, l * (i + 1) / n; m = roofmesh(ax + d[0] * (u0 + u1) / 2, ay + d[1] * (u0 + u1) / 2, z)
            for k in range(rows): o = (k - (rows - 1) / 2) * gap; q = lambda u, zz: (ax + d[0] * u - d[1] * o, ay + d[1] * u + d[0] * o, zz); m.tube(q(u0 - (0.2 if i == 0 else 0), z + high), q(u1 + (0.2 if i == n - 1 else 0), z + high), r, GREYPIPE, 7, caps=i in (0, n - 1))
            u = (u0 + u1) / 2; w = rows * gap / 2 + 0.06; m.beam((ax + d[0] * u + d[1] * w, ay + d[1] * u - d[0] * w, z + high - r - 0.04), (ax + d[0] * u - d[1] * w, ay + d[1] * u + d[0] * w, z + high - r - 0.04), 0.07, 0.07, DARKSTEEL); m.box((ax + d[0] * u - 0.05, ay + d[1] * u - 0.05, z), (ax + d[0] * u + 0.05, ay + d[1] * u + 0.05, z + high - r - 0.04), DARKSTEEL, "z- z+")
def plant(x, y, z, st, w=2.4, d=1.5, h_=1.45, turn=0.0):
    p = kit.panel(s.name("plant"), "parapet", "metalSheet", (x, y, z + h_ / 2), turn, 0, (w, h_, d), st); m = p.mesh(None); m.box((-w / 2, -d / 2, -h_ / 2 + 0.14), (w / 2, d / 2, h_ / 2), "paint#b9b8b0@0.35"); m.box((-w / 2 + 0.1, -d / 2 + 0.1, -h_ / 2), (w / 2 - 0.1, d / 2 - 0.1, -h_ / 2 + 0.14), DARKSTEEL, "z+ z-")
    for o in (1, -1): [m.upright([(-w / 2 + 0.15, zz), (w / 2 - 0.15, zz), (w / 2 - 0.15, zz + 0.07), (-w / 2 + 0.15, zz + 0.07)], (d / 2 + 0.008) * o, "paint#5d6062@0.3", o) for zz in (-0.35, -0.15, 0.05, 0.25)]
    for c in (-w / 4, w / 4): ring = [(c + 0.42 * math.cos(i * math.pi / 6), 0.42 * math.sin(i * math.pi / 6), h_ / 2 + 0.012) for i in range(12)]; m.face(ring, "paint#26282a@0.2", (0, 0, 1)); m.beam((c - 0.4, 0, h_ / 2 + 0.03), (c + 0.4, 0, h_ / 2 + 0.03), 0.03, 0.03, GREYPIPE); m.beam((c, -0.4, h_ / 2 + 0.03), (c, 0.4, h_ / 2 + 0.03), 0.03, 0.03, GREYPIPE)
def cowl(x, y, z, r=0.22): roofmesh(x, y, z).lathe([(r * 0.7, 0.0), (r * 0.7, 0.55), (r * 1.3, 0.55), (r * 1.2, 0.72), (0.0, 0.85)], (x, y, z), GREYPIPE, 9)
duct([(5.6, 9.5), (6.6, -14.5), (39.6, -11.6), (38.4, 13.0)], TOP, 3); duct([(12.5, -14.0), (12.8, -21.0)], TOP); duct([(1.4, 9.0), (5.4, 9.2)], TOP); duct([(39.9, -4.0), (43.6, -4.0)], TOP)
for x, y, t in ((1.2, 6.6, 0), (12.9, -22.4, S.angle), (36.0, 14.6, 0), (42.0, -10.4, 1.57), (24.0, 4.6, 0)): plant(x, y, TOP, 4, turn=t)
for x, y in ((16, 12), (27, 11), (31, -3), (18, -4), (34, -19), (2, -20), (24, -18)): cowl(x, y, TOP)
duct([(-25.2, 28.5), (-25.2, -20.5)], RW, 3); duct([(-35.4, 14.6), (-25.6, 14.6)], RW); duct([(-24.8, 5.4), (-17.2, 5.4), (-17.2, 15.6)], RW); duct([(-25.2, -20.5), (-34.8, -20.5), (-34.8, -10.0)], RW); duct([(-34.5, 29.4), (-25.4, 29.4)], RW, 4)
duct([(-2.0, 21.6), (8.8, 21.6), (8.8, 30.8)], RW, 3); duct([(3.4, 21.9), (3.4, 30.0)], RW)
for x, y, t in ((-35.0, -7.8, 1.57), (-34.6, 16.8, 0), (-22.0, 12.4, 1.57), (-3.2, 23.4, 0), (8.6, 31.8, 0), (-20.6, -21.6, 0)): plant(x, y, RW, 2, turn=t)
for x, y in ((-20, 24), (-34, 0), (-9, 27), (0, 31), (-19, -12)): cowl(x, y, RW)
for u, v, u2, v2 in ((-4.0, -12.0, -16.0, -12.0), (-16.0, -12.0, -16.0, -22.0)): duct([S(u, v), S(u2, v2)], RS)
for u, v in ((-6, -20.6), (-12, -20.6)): plant(*S(u, v), RS, 3, turn=S.angle)
for u, v in ((-20, -5), (-10, -4), (-2.4, -15)): cowl(*S(u, v), RS)
for x, y in ((3.2, 25.6),):  # the tall flues of the gas kilns come through the roof
    for dx in (-3.6, 0, 3.4): p = kit.panel(s.name("flue"), "parapet", "metalSheet", (x + dx, y + 2.2, RW + 1.5), 0, 0, (0.5, 3.0, 0.5), 2); m = p.mesh((x + dx, y + 2.2, RW)); m.tube((0, 0, 0), (0, 0, 2.7), 0.24, "steel#8a8c8a@0.4", 10, caps=False); m.lathe([(0.24, 2.7), (0.4, 2.72), (0.38, 2.8), (0.0, 3.0)], (0, 0, 0), "steel#7a6a5a@0.5", 10)

# ---- Doorsteps, level with the floor, so that every door opens onto ground.
for x0, y0, x1, y1 in ((-22.6, -27.6, -19.0, -25.85), (-39.4, -6.0, -37.55, -1.0), (-39.4, -20.2, -37.55, -15.4), (-39.4, 14.8, -37.55, 19.6), (-22.6, 32.3, -19.0, 34.0), (-16.0, 32.3, -9.6, 34.0), (41.0, 19.6, 44.9, 21.2)): s.pad(x0, y0, x1, y1, 0.09, 0.5, WALK, WALK, cut=9)
sheet("step.k", [(-6.7, 33.0), (-6.7, 35.0), (12.4, 36.0), (12.4, 34.2)], 0.06, 0.5, "slab", 0, WALK, None, shown=True, edge=WALK, step=7); p, q = S(0.05, -11.6), S(1.9, -14.6)
sheet("step.s", [S(0.05, -14.6), S(0.05, -11.6), S(1.7, -11.6), S(1.7, -14.6)][::-1], 0.06, 0.5, "slab", 0, WALK, None, S, shown=True, edge=WALK); sheet("step.e", [S(-17.6, -26.3), S(-17.6, -24.5), S(-13.0, -24.5), S(-13.0, -26.3)], 0.06, 0.5, "slab", 0, WALK, None, S, shown=True, edge=WALK); sheet("step.c", [S(-24.8, -4.6), S(-24.8, -1.8), S(-22.9, -1.8), S(-22.9, -4.6)], 0.06, 0.5, "slab", 0, WALK, None, S, shown=True, edge=WALK)
exec(compile((HERE / "yard.py").read_text(), "yard.py", "exec"))


def far(m):
    """The building from more than 300 m: walls with their rows of windows, red roofs, the glass, the bridge."""
    def side(a, z, lo, hi, mat, off=0.0):
        l = math.dist(a, z); n = ((a[1] - z[1]) / l, (z[0] - a[0]) / l, 0); a, z = [(q[0] + n[0] * off, q[1] + n[1] * off) for q in (a, z)]; m.quad((*a, lo), (*z, lo), (*z, hi), (*a, hi), mat, n)
    top = {"tw": TOP, "ut": TOP, "ut2": TOP, "ut3": TOP}
    for name, f in WALLS.items():
        ks = next(q[1] for q in sh.runs if q[0] is f); lo, hi = (-0.6 if ks[0] == 0 else L[ks[0]]), LV[ks[-1] + 1] + PAR; side(f.a, f.b, lo, hi, TAN)
        if f.length > 9 and name not in ("se", "sx", "tw"):
            for k in ks:
                if k or name in ("ss", "ws"): a, z = f.point(1.0), f.point(f.length - 1.0); side(a[:2], z[:2], L[k] + 1.2, L[k] + (4.3 if k == 3 else 2.7), "paint#4d4a45@0.2", 0.06)
    side(G0, C0, -0.2, L[3] + 4.6, "paint#2f3437@0.1"); side(G0, C0, L[3] + 4.6, TOP + PAR, TAN)
    for ring, z in ((MAINROOF, TOP), ([W0, W1, W2, M0, M1, M2, X1, X0], RW), ([S5, T2, T1, T0, S1, S2, S3, S4], RS)):
        for q in cut(ring, 80): m.face([(*v, z + 0.05) for v in q], RED, (0, 0, 1))
    for x0, y0, x1, y1 in ((40.75, 10.3, 45.02, 19.2), (-6.4, -14.0, -2.0, -5.2)): c = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]; [side(a, z, TOP, HEAD, TAN) for a, z in zip(c, c[1:] + c[:1])]; m.face([(*q, HEAD) for q in c], RED, (0, 0, 1))
    c = [(AX0, AY0), (AX0, AY1), (AX1, AY1), (AX1, AY0)]; [side(a, z, -0.4, AZ + 0.5, TAN) for a, z in zip(c[1:], c[2:])]; m.face([(*q, AZ) for q in c], RED, (0, 0, 1))
    for t in (BW, -BW): a, z = bp(0, t), bp(1, t); m.face([(*a, BZ - 0.5), (*z, BTOP - 0.5), (*z, BTOP), (*a, BZ)] if t < 0 else [(*z, BTOP - 0.5), (*a, BZ - 0.5), (*a, BZ), (*z, BTOP)], STONEW)
    m.face([(*bp(0, -BW), BZ), (*bp(1, -BW), BTOP), (*bp(1, BW), BTOP), (*bp(0, BW), BZ)], WALK, (0, 0, 1))
kit.sheets.clear(); kit.far.append(far)
