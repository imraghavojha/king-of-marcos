# What stands on the roof, what hangs on the outer walls, and the silhouette from far away. Runs inside model.py.
DUCT, DUCTDARK, WHITECAP, RUSTY = "steel#8f9496@0.35", "paint#6c7072@0.35", "paint#dfe0dc@0.25", "paint#7a4a35@0.6"
F3 = L[3]


def gear(name, x, y, w, d, high, turn=0.0, z=None, build="metalSheet", draw=None, st=3, set_=None):
    """A machine on the roof: cover, and something to climb on. `draw(mesh, w, d, h)` works from the roof up."""
    z = F3 if z is None else z; p = kit.panel(name, "parapet", build, (x, y, z + high / 2), turn, 0, (w, high, d), st, set=set_); draw(p.mesh((x, y, z)), w, d, high); return p


def duct(name, points, wide=0.85, tall=0.72, legs=0.42):
    """A square duct on feet, in lengths of about three metres with flanges between them."""
    n = 0
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        l = math.dist((ax, ay), (bx, by)); k = max(1, round(l / 3.1)); turn = math.atan2(by - ay, bx - ax)
        for i in range(k):
            t = (i + 0.5) / k; w = l / k
            def draw(m, w_, d_, h_, i=i):
                e_ = 0.18 if i in (0, k - 1) else 0; m.box((-w_ / 2 - (e_ if i == 0 else 0), -wide / 2, legs), (w_ / 2 + (e_ if i == k - 1 else 0), wide / 2, legs + tall), DUCT, "" if i in (0, k - 1) else "x- x+")
                for x_ in (-w_ / 2, 0): m.box((x_ - 0.025, -wide / 2 - 0.035, legs - 0.03), (x_ + 0.025, wide / 2 + 0.035, legs + tall + 0.035), DUCTDARK, "x- x+" if x_ else "z-")
                for y_ in (-wide / 2 + 0.05, wide / 2 - 0.05): m.box((-0.03, y_ - 0.03, 0), (0.03, y_ + 0.03, legs), DUCTDARK, "z- z+")
                if i % 3 == 1: m.upright([(-w_ * 0.3, legs + 0.1), (-w_ * 0.3 + 0.4, legs + 0.1), (-w_ * 0.3 + 0.4, legs + 0.5), (-w_ * 0.3, legs + 0.5)], -wide / 2 - 0.006, RUSTY, -1)
            gear(f"{name}.{n}", ax + (bx - ax) * t, ay + (by - ay) * t, w, wide, legs + tall, turn, draw=draw); n += 1


def cooler(m, w, d, h_):
    """An air unit: louvres on the long sides, two fans under guards on top."""
    m.box((-w / 2, -d / 2, 0.15), (w / 2, d / 2, h_), "paint#b9bcb6@0.35", "z-"); m.box((-w / 2 + 0.1, -d / 2 + 0.1, 0), (w / 2 - 0.1, d / 2 - 0.1, 0.15), DUCTDARK, "z- z+")
    for o in (1, -1):
        for i in range(7): z = 0.35 + i * (h_ - 0.6) / 7; m.upright([(-w / 2 + 0.12, z), (w / 2 - 0.5, z), (w / 2 - 0.5, z + 0.09), (-w / 2 + 0.12, z + 0.09)], (d / 2 + 0.006) * o, "paint#5d6162@0.35", o)
    for x in (-w / 4, w / 4): m.lathe([(0.42 * d / 1.6, h_), (0.42 * d / 1.6, h_ + 0.12)], (x, 0, 0), DUCTDARK, 12); m.lathe([(0.4 * d / 1.6, h_ + 0.06), (0.0, h_ + 0.07)], (x, 0, 0), "paint#2c2f30@0.3", 12); [m.beam((x + 0.42 * math.cos(a), 0.42 * math.sin(a), h_ + 0.12), (x - 0.42 * math.cos(a), -0.42 * math.sin(a), h_ + 0.12), 0.02, 0.02, DUCT, caps=False) for a in (0.3, 1.35, 2.4)]


def mushroom(x, y, r=0.34, z=None): gear(s.name("vent"), x, y, 2 * r, 2 * r, 0.95, z=z, draw=lambda m, w, d, h_: m.lathe([(r * 0.55, 0), (r * 0.55, 0.55), (r * 1.15, 0.58), (r * 1.15, 0.68), (r * 0.8, 0.86), (0, 0.95)], (0, 0, 0), WHITECAP, 14))
def stack(x, y, high=2.2): gear(s.name("stack"), x, y, 0.36, 0.36, high, draw=lambda m, w, d, h_: (m.tube((0, 0, 0), (0, 0, h_), 0.13, DUCT, 10), m.lathe([(0.26, 0), (0.15, 0.2)], (0, 0, 0), DUCTDARK, 10), m.lathe([(0.24, h_ - 0.12), (0.24, h_ - 0.05), (0, h_ + 0.12)], (0, 0, 0), DUCT, 10)))


duct("duct.a", [W(29.4, -9.4), W(8.6, -8.4), W(4.6, -10.6)]); duct("duct.b", [W(4.4, -11.2), (12.6, 8.8), (19.0, 7.0)]); duct("duct.c", [W(16.6, -9.6), W(16.6, -17.6)], 0.6, 0.55); duct("duct.d", [(3.0, -36.4), (11.4, -36.2)], 0.7, 0.6); duct("duct.e", [(11.8, -25.4), (18.2, -25.4)], 0.7, 0.6)
for x, y, w, d, high, t in ((*W(20.6, -19.4), 2.6, 1.7, 1.6, W.angle), (*W(13.0, -13.8), 2.6, 1.7, 1.6, W.angle), (18.2, -21.6, 2.4, 1.6, 1.5, math.pi / 2), (12.6, -38.6, 2.4, 1.6, 1.5, 0), (-6.4, -29.0, 2.2, 1.5, 1.4, math.pi / 2)): gear(s.name("cooler"), x, y, w, d, high, t, draw=cooler)
for x, y in (W(24.0, -14.8), W(9.0, -14.6), W(26.4, -4.4), W(12.0, -1.6), (4.0, 5.4), (14.6, 3.6), (9.4, 3.2), (15.8, -9.8), (-5.0, -25.0), (12.4, -20.4), (6.4, -39.4)): mushroom(x, y)
for x, y in (W(18.4, -4.6), W(19.2, -4.6), W(20.0, -4.6), (12.0, -28.6), (12.8, -28.6), (1.6, -38.8)): stack(x, y)
def curb(m, w, d, h_):  # a roof light with a wired pane
    m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, h_ - 0.12), "paint#c9c6bc@0.35", "z- z+"); q = [(-w / 2 - 0.04, -d / 2 - 0.04, h_ - 0.12), (w / 2 + 0.04, -d / 2 - 0.04, h_ - 0.12), (w / 2 + 0.04, d / 2 + 0.04, h_ - 0.12), (-w / 2 - 0.04, d / 2 + 0.04, h_ - 0.12)]
    for a, c_, n in ((q[0], q[1], (0, -1, 1)), (q[1], q[2], (1, 0, 1)), (q[2], q[3], (0, 1, 1)), (q[3], q[0], (-1, 0, 1))): m.face([a, c_, (0, 0, h_ + 0.1)], "paint#8fa3a6@0.15", n)
for x, y, t in ((*W(15.0, -20.8), W.angle), (*W(4.6, -20.8), W.angle), (17.8, 2.6, 0), (*W(22.0, 0.4), W.angle)): gear(s.name("light"), x, y, 1.7, 1.7, 0.55, t, draw=curb)
# The red skin has been out in the weather for thirty years: laps, puddles that dried, patches, and the way the caretakers walk.
SEAM, TIDE, SILT, PATCH_, RUBBED, PAD = "membrane#7a3f37@0.7", "membrane#a26a5e@0.9", "membrane#8c4d43@1", "membrane#a94a3d@0.3", "membrane#a37064@0.8", "membrane#83736c@0.8"
rf = random.Random(1974)
def on_roof(poly, up, mat, start="f3.", z=F3, only=None):
    """A flat shape painted on the roof, cut where one roof panel meets the next, so that it falls with its panel."""
    poly = poly if area2(poly) > 0 else poly[::-1]; x0, x1, y0, y1 = min(q[0] for q in poly), max(q[0] for q in poly), min(q[1] for q in poly), max(q[1] for q in poly)
    for p, ring in ROOFS[start]:
        if max(q[0] for q in ring) < x0 or min(q[0] for q in ring) > x1 or max(q[1] for q in ring) < y0 or min(q[1] for q in ring) > y1: continue
        q = poly
        for c_, e_ in zip(ring, ring[1:] + ring[:1]):
            n_ = (e_[1] - c_[1], c_[0] - e_[0]); q = clip(q, *n_, n_[0] * c_[0] + n_[1] * c_[1])
            if len(q) < 3: break
        if len(q) > 2 and only: q = clip(q, *only)
        if len(q) > 2 and abs(area2(q)) > 0.01: p.mesh((0, 0, 0)).face([(*v, z + up) for v in q], mat, (0, 0, 1))
ROOFS = {k: [(p, r_ if area2(r_) > 0 else r_[::-1]) for p in kit.panels if p.name.startswith(k) for r_ in [corners_of(p)]] for k in ("f3.", "f4.")}
def roof_strip(p, q, wide, up, mat, **more):
    l = math.dist(p, q); o = ((p[1] - q[1]) / l * wide / 2, (q[0] - p[0]) / l * wide / 2); on_roof([(p[0] + o[0], p[1] + o[1]), (q[0] + o[0], q[1] + o[1]), (q[0] - o[0], q[1] - o[1]), (p[0] - o[0], p[1] - o[1])], up, mat, **more)
# Laps of the sheets, along the southern part and along the wing; they meet on the line between the two corners of the bend.
bend_ = (12.971 - 3.735, -(21.609 + 9.632)); bend_ = (*bend_, bend_[0] * -9.632 + bend_[1] * 3.735); other_ = tuple(-v for v in bend_); south = bend_ if bend_[0] * 5 + bend_[1] * -20 < bend_[2] else other_; wing = other_ if south is bend_ else bend_
for i in range(10): x = -7.6 + i * 3.1; [roof_strip((x, a), (x, z), 0.08, 0.016, SEAM, only=south) for a, z in (((-41, -7.7), (1.3, 14)) if 1.9 < x < 18 else ((-41, 14),))]
for i in range(8): v = -17.2 + i * 3.1; roof_strip(W(0, v), W(40, v), 0.08, 0.016, SEAM, only=wing)
for x, a in ((-6.05, -29.0), (0.1, -37.2), (3.2, -36.0), (9.5, -24.6), (12.6, -14.2), (15.7, -26.0), (18.8, -9.0), (18.8, 6.6), (6.4, 4.4)): roof_strip((x - 1.55, a), (x + 1.55, a), 0.08, 0.016, SEAM)
for u, v in ((12.0, -12.5), (17.4, -3.2), (22.6, -15.6), (25.2, -6.3), (9.6, -18.4), (20.2, 0.0)): roof_strip(W(u, v - 1.55), W(u, v + 1.55), 0.08, 0.016, SEAM)
for i in range(5): roof_strip((-10.2 + i * 3.7, -22.4), (-10.2 + i * 3.7, -10.5), 0.08, 0.016, SEAM, start="f4.", z=ROOF4)
# Puddles: a pale edge of dust, silt inside. They stand along the edges and where the ducts keep the water.
def puddle(x, y, r, long=1.0, turn=0.0, **more):
    rim = [(t * math.tau / 12, r * rf.uniform(0.7, 1.2)) for t in range(12)]; c_, s_ = math.cos(turn), math.sin(turn)
    for f_, up, mat in ((1.0, 0.007, TIDE), (0.93 - 0.04 * (r > 1.2), 0.011, SILT)): on_roof([(x + (c_ * a * long - s_ * e_) * f_, y + (s_ * a * long + c_ * e_) * f_) for t, q in rim for a, e_ in [(q * math.cos(t), q * math.sin(t))]], up, mat, **more)
for x, y, r, long, t in ((19.6, -5.4, 1.5, 1.7, 1.57), (19.4, -25.6, 1.3, 1.5, 1.4), (-7.4, -31.8, 1.4, 1.3, 1.5), (-5.0, -24.4, 0.9, 1.2, 0.3), (3.6, -39.2, 1.1, 1.8, 0.1), (13.2, 5.8, 1.9, 1.3, 0.5), (18.4, 9.8, 1.4, 1.4, 1.2), (12.2, -13.0, 1.0, 1.2, 0.8),
                         (*W(12.0, 1.4), 1.2, 1.9, W.angle), (*W(24.4, 2.0), 1.1, 1.6, W.angle), (*W(18.6, -11.2), 1.6, 1.8, W.angle), (*W(26.6, -16.4), 1.5, 1.3, W.angle), (*W(10.6, -20.4), 1.3, 1.7, W.angle), (*W(27.4, -11.4), 1.0, 1.4, W.angle)): puddle(x, y, r, long, t)
puddle(-6.4, -18.6, 1.5, 1.3, 0.4, start="f4.", z=ROOF4); puddle(5.4, -20.6, 0.9, 1.5, 0.1, start="f4.", z=ROOF4)
for x, y, w, d, t in ((16.4, -14.6, 1.3, 0.9, 0.06), (13.6, -23.6, 0.8, 1.6, -0.04), (19.6, 2.0, 1.1, 0.8, 0.1), (-3.4, -28.0, 1.7, 1.0, 0.03), (8.4, -36.9, 0.9, 0.9, 0.2), (8.6, 7.8, 1.6, 1.1, 0.5), (*W(14.2, -8.0), 1.2, 0.9, W.angle), (*W(20.6, -14.6), 1.0, 1.5, W.angle + 0.05), (*W(23.4, -3.4), 1.4, 0.8, W.angle)): G = lab.Frame(x, y, t); on_roof([G(-w / 2, -d / 2), G(w / 2, -d / 2), G(w / 2, d / 2), G(-w / 2, d / 2)], 0.019, PATCH_)
# The caretakers' way from door to door: rubber pads on a rubbed track, some of them gone, and a trail to the unit nobody paved.
for way in ([(8.6, -16.4), (10.6, -16.4), (10.6, -31.6), (13.4, -31.6)], [(1.3, -10.4), (0.2, -9.0), (0.2, 4.2), W(8.0, -6.2), W(30.4, -6.2), W(30.4, -16.6), W(34.6, -16.6)]):
    for a, z in zip(way, way[1:]):
        l = math.dist(a, z); d = ((z[0] - a[0]) / l, (z[1] - a[1]) / l); roof_strip((a[0] - d[0] * 0.6, a[1] - d[1] * 0.6), (z[0] + d[0] * 0.6, z[1] + d[1] * 0.6), 1.35 + 0.1 * (len(way) % 3), 0.013, RUBBED); n = max(1, round(l / 1.15))
        for i in range(n):
            if rf.random() < 0.12: continue
            t = (i + 0.5) * l / n; G = lab.Frame(a[0] + d[0] * t + rf.uniform(-0.04, 0.04), a[1] + d[1] * t + rf.uniform(-0.04, 0.04), math.atan2(d[1], d[0]) + rf.uniform(-0.05, 0.05)); on_roof([G(-0.45, -0.4), G(0.45, -0.4), G(0.45, 0.4), G(-0.45, 0.4)], 0.024, PAD)
roof_strip((10.9, -21.6), (16.8, -21.6), 0.55, 0.013, RUBBED); roof_strip(W(20.6, -6.6), W(20.6, -18.2), 0.5, 0.013, RUBBED)
# The plant court: grey floor, the white dome, two chillers, pipes along the screen.
x0, y0, x1, y1 = COURT4
for p in [q for q in kit.panels if q.name.startswith("f3.")]:
    q = corners_of(p); q = q if area2(q) > 0 else q[::-1]; q = clip(clip(clip(clip(q, -1, 0, -x0 - 0.02), 1, 0, x1 + 0.02), 0, -1, -y0 - 0.02), 0, 1, y1 + 0.02)
    if len(q) > 2 and abs(area2(q)) > 0.05: p.mesh((0, 0, 0)).face([(*v, F3 + 0.03) for v in q], "concrete#b9b6ad@0.45", (0, 0, 1))
def dome(m, w, d, h_): r = w / 2; m.lathe([(r + 0.06, 0), (r + 0.06, 0.25), (r, 0.27), (r, 1.5)] + [(r * math.cos(a), 1.5 + (h_ - 1.5) * math.sin(a)) for a in (0.3, 0.6, 0.9, 1.2, 1.4)] + [(0.22, h_), (0.22, h_ + 0.16), (0, h_ + 0.18)], (0, 0, 0), "paint#e6e5df@0.3", 22); m.upright([(-0.35, 0.5), (0.35, 0.5), (0.35, 1.3), (-0.35, 1.3)], -r - 0.05, "paint#a9aca8@0.3", -1); [m.beam((r * 0.72 + o, -r * 0.72 - 0.1, 0.2), (r * 0.72 + o, -r * 0.72 - 0.1, 2.0), 0.04, 0.04, DUCTDARK) for o in (0, 0.4)]; [m.beam((r * 0.72, -r * 0.72 - 0.1, 0.4 + i * 0.32), (r * 0.72 + 0.4, -r * 0.72 - 0.1, 0.4 + i * 0.32), 0.03, 0.03, DUCTDARK, caps=False) for i in range(5)]
gear("dome", 8.2, -3.2, 3.9, 3.9, 3.05, build="metalSheet", draw=dome)
for x in (13.0, 15.9): gear(s.name("cooler"), x, -2.4, 2.1, 3.4, 2.0, draw=lambda m, w, d, h_: cooler(m, w, d, h_))
gear("pump", 4.2, -0.6, 1.6, 0.8, 0.9, draw=lambda m, w, d, h_: (m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 0.16), "concrete#a5a29a@0.4", "z-"), m.tube((-0.55, 0, 0.5), (0.2, 0, 0.5), 0.24, "paint#3f6a86@0.35", 12), m.lathe([(0.3, 0.16), (0.3, 0.75), (0, 0.85)], (0.5, 0, 0), "paint#3f6a86@0.35", 12)))
gear("pipes", 10.4, 0.6, 14.2, 0.5, 1.05, draw=lambda m, w, d, h_: ([m.tube((-w / 2, y_, z_), (w / 2, y_, z_), r_, mat, 8) for y_, z_, r_, mat in ((-0.12, 0.8, 0.11, "paint#c9c5b6@0.35"), (0.13, 0.8, 0.09, "paint#5f7f8c@0.35"), (0.0, 0.45, 0.06, RUSTY))], [m.box((x_ - 0.03, -0.24, 0), (x_ + 0.03, 0.24, 0.95), DUCTDARK, "z-") for x_ in (-6.2, -3.1, 0, 3.1, 6.2)]))
for x, y in ((3.0, -6.6), (17.0, 0.2)): kit.light((x, y, F3 + 2.1), "#ffe0b0", 700, 9, "roof")
# Upper roof: a mast with a wind vane for the falconer's birds, two vents.
gear("mast", -8.6, -21.2, 0.3, 0.3, 3.4, z=ROOF4, st=4, draw=lambda m, w, d, h_: (m.tube((0, 0, 0), (0, 0, h_), 0.05, DUCT, 8, 0.03), m.beam((-0.9, 0, 2.6), (0.9, 0, 2.6), 0.06, 0.06, "lumber#7d6245@0.4"), m.beam((0, -0.6, 1.9), (0, 0.6, 1.9), 0.05, 0.05, "lumber#7d6245@0.4"), m.box((0.1, -0.01, 3.2), (0.6, 0.01, 3.4), RUSTY)))
for x, y in ((-3.4, -14.0), (5.8, -20.4)): p = gear(s.name("vent"), x, y, 0.7, 0.7, 0.95, z=ROOF4, st=4, draw=lambda m, w, d, h_: m.lathe([(0.19, 0), (0.19, 0.55), (0.4, 0.58), (0.4, 0.68), (0.27, 0.86), (0, 0.95)], (0, 0, 0), WHITECAP, 14))

# ---- On the walls: drain pipes storey by storey, lamps over the doors, louvres, cabinets, letters.
FAC = {f_.name: f_ for f_ in sh.facades + slow.facades + sh4.facades}
def wall_at(f_, s_, z): return min((q for q in kit.panels if q.name.startswith(f_.name + ".") and q.kind == "wall"), key=lambda q: max(0, abs((q.center[0] - f_.a[0]) * f_.dir[0] + (q.center[1] - f_.a[1]) * f_.dir[1] - s_) - q.props["size"][0] / 2) + max(0, abs(q.center[2] - z) - q.props["size"][1] / 2))
def drain(fname, s_, z0, foot=None):
    f_ = FAC[fname]; PIPE = "paint#5b4d3c@0.4"
    for k in range(3):
        lo, hi = max(L[k], z0), L[k + 1]
        if lo >= hi: continue
        m = f_.mesh(wall_at(f_, s_, (lo + hi) / 2)); m.tube((s_, 0.09, lo), (s_, 0.09, hi), 0.055, PIPE, 7, caps=False); m.box((s_ - 0.09, 0, lo + 1.6), (s_ + 0.09, 0.05, lo + 1.66), PIPE, "y-")
        if k == 2: m.box((s_ - 0.15, 0, hi - 0.35), (s_ + 0.15, 0.24, hi - 0.02), PIPE, "y-")
        if lo == z0: m.beam((s_, 0.09, lo + 0.12), (s_, 0.32, lo + 0.02), 0.1, 0.1, PIPE)
for n, s_, z0 in (("n1", 8.55, 3.1), ("n1", 21.0, 3.4), ("n7", 11.5, L[1]), ("n7", 23.8, L[1]), ("e2", 0.3, L[0]), ("s1", 4.43, L[0]), ("s1", 17.4, L[0]), ("s2", 9.07, L[1]), ("s3", 9.18, L[0]), ("s3", 22.96, L[0]), ("s3", 36.7, L[0]), ("w2", 5.18, 0.6), ("w4", 4.83, 2.6)): drain(n, s_, z0)
def wall_lamp(f_, s_, z, circuit="walk", light=True):
    m = f_.mesh(wall_at(f_, s_, z)); m.box((s_ - 0.06, 0, z - 0.05), (s_ + 0.06, 0.06, z + 0.2), "paint#26272a@0.2", "y-"); m.box((s_ - 0.17, 0.06, z - 0.02), (s_ + 0.17, 0.32, z + 0.13), "paint#26272a@0.2"); m.face([(s_ - 0.14, 0.09, z - 0.025), (s_ + 0.14, 0.09, z - 0.025), (s_ + 0.14, 0.3, z - 0.025), (s_ - 0.14, 0.3, z - 0.025)], "paint#ffe2b0@0!0.8", (0, 0, -1))
    if light: x, y, _ = f_.point(s_, 0.5); kit.light((x, y, z - 0.3), "#ffd9a4", 900, 10, circuit)
for n, s_, z in (("n2", 1.17, L[1] + 2.75), ("e1", 16.0, L[0] + 2.95), ("s1", 15.6, L[0] + 2.95), ("q3", 2.0, L[0] + 2.55), ("w1", 2.9, L[0] + 3.55)): wall_lamp(FAC[n], s_, z)
for x, y in ((-7.9, -8.3), (-7.9, -3.9)): kit.light((x, y, 7.7), "#ffd9a4", 800, 8, "walk")
def louvre(f_, s_, z, w=1.2, high=0.9, mat="paint#77705f@0.45"):
    m = f_.mesh(wall_at(f_, s_, z)); m.box((s_ - w / 2 - 0.05, 0, z - 0.05), (s_ + w / 2 + 0.05, 0.04, z + high + 0.05), mat, "y-"); n = int(high / 0.12)
    for i in range(n): zz = z + 0.02 + i * high / n; m.face([(s_ - w / 2, 0.045, zz + 0.075), (s_ + w / 2, 0.045, zz + 0.075), (s_ + w / 2, 0.075, zz), (s_ - w / 2, 0.075, zz)], "paint#3f3b33@0.4", (0, 1, 0.5))
for n, s_, z in (("w2", 2.6, L[0] + 2.2), ("w2", 7.8, L[0] + 2.2), ("w2", 12.9, L[0] + 2.2), ("w4", 2.6, L[1] - 1.0), ("e3", 1.2, L[0] + 2.6), ("q2", 6.3, L[0] + 1.6)): louvre(FAC[n], s_, z)
f_ = FAC["w1"]; m = f_.mesh(wall_at(f_, 5.4, 1.5)); m.box((4.98, 0, L[0] + 1.0), (5.7, 0.22, L[0] + 2.1), "paint#7d8280@0.35", "y-"); m.tube((5.34, 0.1, L[0] + 2.1), (5.34, 0.1, L[1]), 0.04, "paint#7d8280@0.35", 6, caps=False); m.text("DANGER", (5.34, 0.225, L[0] + 1.75), 0.09, "paint#b3261e@0.1", 0.004, right=(-1, 0, 0), fit=0.6)
g_ = Facade(kit, "cpname", C1, C2); m = g_.mesh(next(q for q in kit.panels if q.name == "cp.front")); m.text("SUPPLE SCIENCE", (g_.length / 2, 0.0, L[0] + 2.83), 0.17, "paint#2a2624@0.1", 0.03, right=(-1, 0, 0), fit=2.3)
# The canopy over the loading door: folded steel on two brackets. From its edge the porch roof is one step.
p = kit.slab("dock.canopy", 15.32, -40.6, 17.35, -36.62, 3.72, 0.16, "steelDeck", 1, REDMETAL, "paint#6c7072@0.35", kind="roof", inside=False, edge=COPE, supports="w1.0.0")
m = p.mesh((0, 0, 0)); [m.beam((15.35, y, 4.24), (17.2, y, 3.72), 0.05, 0.05, DUCTDARK, caps=False) for y in (-40.4, -36.9)]


# ---- From more than 300 m.
def far(m):
    def side(a, z, lo, hi, mat):
        l = math.dist(a, z); n = ((a[1] - z[1]) / l, (z[0] - a[0]) / l, 0); m.quad((*a, lo), (*z, lo), (*z, hi), (*a, hi), mat, n); return n
    for shell, top in ((sh, L[3] + 0.85), (sh4, ROOF4 + 0.4), (slow, LOWTOP)):
        for f_, ks, wall, foot in shell.runs:
            if f_.length < 1 or f_.name in ("s4", "s5", "w5", "n5f") and ks == (0,): continue
            if f_.name.endswith("f") and ks == (0,): side(f_.a, f_.b, -0.3, L[1], wall); continue
            last = ks[-1] == len(shell.levels) - 1; n = side(f_.a, f_.b, foot if foot is not None else shell.levels[ks[0]], top if last else shell.levels[ks[-1] + 1], wall)
            for k in ks:
                spots = [q for q in kit.panels if q.name.startswith(f"{f_.name}.{k}.") and q.kind == "window"]
                for q in spots: c_ = (q.center[0] - f_.a[0]) * f_.dir[0] + (q.center[1] - f_.a[1]) * f_.dir[1]; w, h_ = q.props["size"][0] / 2, q.props["size"][1] / 2; a, z = f_.point(c_ - w, 0.05), f_.point(c_ + w, 0.05); m.quad((a[0], a[1], q.center[2] - h_), (z[0], z[1], q.center[2] - h_), (z[0], z[1], q.center[2] + h_), (a[0], a[1], q.center[2] + h_), "paint#3f474b@0.2", n)
    for ring, z in ((BAR2, L[3] + 0.02), (FIN, L[3] + 0.02), (Q, ROOF4 + 0.02)):
        for q in cells(ring if area2(ring) < 0 else ring[::-1], 60): m.face([(*v, z) for v in q], RED, (0, 0, 1))
    ym = (A4[1] + G1[1]) / 2; x = -9.632; m.face([(x, A4[1], NAMEZ), (x, G1[1], NAMEZ), (x, G1[1], SHOULDER), (x, ym, APEX), (x, A4[1], SHOULDER)], BUFF, (-1, 0, 0)); m.face([(x - 0.05, ym - HW, SILL), (x - 0.05, ym + HW, SILL), (x - 0.05, ym + HW, SPRING), (x - 0.05, ym, TIP), (x - 0.05, ym - HW, SPRING)], "paint#33404a@0.2", (-1, 0, 0)); m.quad((-6.4, A4[1], L[1]), (-6.4, G1[1], L[1]), (-6.4, G1[1], NAMEZ), (-6.4, A4[1], NAMEZ), "paint#33302c@0.2", (-1, 0, 0))
    for name, z0, z1 in (("h1", ROOF4, HEAD), ("h2", L[3], 15.5), ("h3", L[3], 15.5)):
        r_ = [(1.2, -15.6), (1.2, -10.7), (8.2, -10.7), (8.2, -15.6)] if name == "h1" else [W(31.6, -15.4), W(31.6, -7.4), W(36.2, -7.4), W(36.2, -15.4)][::-1] if name == "h2" else [(13.6, -33.5), (13.6, -29.7), (21.3, -29.7), (21.3, -33.5)]; r_ = r_ if area2(r_) < 0 else r_[::-1]; [side(a, z, z0, z1, BUFF) for a, z in zip(r_, r_[1:] + r_[:1])]; m.face([(*q, z1) for q in r_], RED, (0, 0, 1))
    x0, y0, x1, y1 = COURT4; r_ = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]; [side(a, z, L[3], L[3] + 2.3, BUFF) for a, z in zip(r_, r_[1:] + r_[:1])]; m.lathe([(1.95, L[3]), (1.95, L[3] + 1.5), (1.3, L[3] + 2.6), (0, L[3] + 3.05)], (8.2, -3.2, 0), "paint#e6e5df@0.3", 8)
kit.far.append(far)
