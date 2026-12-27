# The ground round the building: the brick walk from Woods Street, beds, the stair up the lawn, the courtyard. Runs inside model.py.
BRICKW, LOWWALL = "brickRed#94685a@0.45", "brickTan#c5b192@0.3"


def footed(a, z, width, over, deep):
    """A ramp, with the hill under it as a block when it lies above the level the building stands on."""
    low_ = min(a[2], z[2]) - 0.32
    if low_ > 0.6: l_ = math.dist(a[:2], z[:2]); kit.panel(s.name("hill"), "floor", "concrete", ((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, (low_ + 0.3) / 2), math.atan2(z[1] - a[1], z[0] - a[0]), 0, (l_, width, low_ - 0.3), 0)
    s.ramp(a, z, width, over, deep=deep)


def path(points, width, over, deep=0.4, lift=0.05):
    """A walk that follows the land: ramps where it is gentle, steps where it is not."""
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        run_ = math.dist((ax, ay), (bx, by)); nx, ny = (by - ay) / run_ * width / 2, (ax - bx) / run_ * width / 2  # the higher edge decides, so grass never lies on the walk
        za, zb = [max(land(x + nx * t, y + ny * t) for t in (-1, -0.5, 0, 0.5, 1)) + lift for x, y in ((ax, ay), (bx, by))]
        if abs(zb - za) / run_ < 0.14: footed((ax, ay, za), (bx, by, zb), width, over, deep); continue
        lo, hi = ((ax, ay, za), (bx, by, zb)) if za < zb else ((bx, by, zb), (ax, ay, za)); n = math.ceil((hi[2] - lo[2]) / 0.16); need = max(1, n - 1) * 0.32; d = ((hi[0] - lo[0]) / run_, (hi[1] - lo[1]) / run_)
        if need > run_: footed(lo, hi, width, over, deep); continue
        top = (hi[0] - d[0] * need, hi[1] - d[1] * need, lo[2]); s.steps(top, hi, width, n, over, deep=0.4)
        if math.dist(lo[:2], top[:2]) > 0.4: footed(lo, (top[0], top[1], lo[2] + 0.01), width, over, deep)
        side = (-d[1], d[0])
        for o in (-1, 1): off = o * (width / 2 - 0.1); s.pipe_rail((top[0] + side[0] * off, top[1] + side[1] * off, lo[2]), (hi[0] + side[0] * off, hi[1] + side[1] * off, hi[2]))


def wall_run(points, high=0.5, thick=0.4):
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        n = max(1, round(math.dist((ax, ay), (bx, by)) / 3))
        for i in range(n):
            p, q = [(ax + (bx - ax) * t, ay + (by - ay) * t) for t in (i / n, (i + 1) / n)]; za, zb = land(*p) + high, land(*q) + high; s.sloped_wall(p, q, min(za, zb) - high - 0.5, za, zb, thick, LOWWALL, "concrete#d6ccb8@0.3")


def bed(x0, y0_, x1, y1_, seed=1):
    """Mulch with clumps of winter grass and sotol."""
    r_ = random.Random(seed); c = ((x0 + x1) / 2, (y0_ + y1_) / 2); z = land(*c) + 0.07; p = s.pad(x0, y0_, x1, y1_, z, 0.4, MULCH, WALK, cut=9)[0]; m = p.mesh((0, 0, 0))
    for _ in range(int((x1 - x0) * (y1_ - y0_) / 1.6)):
        x, y, h_ = r_.uniform(x0 + 0.3, x1 - 0.3), r_.uniform(y0_ + 0.3, y1_ - 0.3), r_.uniform(0.35, 0.75); mat = r_.choice(("canvas#8f8a58@0.2", "canvas#6b7a4c@0.2", "canvas#a4935f@0.2"))
        for i in range(5): a = i * 1.257 + r_.random(); t = (x + 0.35 * h_ * math.cos(a), y + 0.35 * h_ * math.sin(a), z + h_); w = (-0.05 * math.sin(a), 0.05 * math.cos(a)); [m.face([(x - w[0], y - w[1], z), (x + w[0], y + w[1], z), t], mat, (o * math.cos(a), o * math.sin(a), 0.2)) for o in (1, -1)]


def lamp(x, y, turn=0.0):
    """The campus lamp with one maroon banner and its star."""
    p = s.lamp(x, y, land(x, y), turn=turn); m = p.mesh((x, y, land(x, y))); [m.beam((0, 0, z), (0.72, 0, z), 0.024, 0.024, "paint#1a1a1c@0.2", caps=False) for z in (3.05, 1.95)]
    star = [((0.21 if i % 2 == 0 else 0.085) * math.sin(i * math.pi / 5), (0.21 if i % 2 == 0 else 0.085) * math.cos(i * math.pi / 5)) for i in range(10)]
    for o in (1, -1):
        m.face([(0.08, 0.008 * o, 1.97), (0.70, 0.008 * o, 1.97), (0.70, 0.008 * o, 3.03), (0.08, 0.008 * o, 3.03)], "canvas#501214@0.1", (0, o, 0))
        for i in range(10): u, v = star[i], star[(i + 1) % 10]; m.face([(0.39, 0.012 * o, 2.55), (0.39 + u[0], 0.012 * o, 2.55 + u[1]), (0.39 + v[0], 0.012 * o, 2.55 + v[1])], "paint#c9b37a@0.1", (0, o, 0))


def hoops(x, y, n, turn=0.0, gap=0.9):
    """Black bicycle hoops."""
    c, s_ = math.cos(turn), math.sin(turn)
    for i in range(n):
        u = (i - (n - 1) / 2) * gap; px, py = x + u * c, y + u * s_; z = max(land(px, py), Z3 - 0.05 if y < -4 and y > -29 else -9)
        def draw(m, w, d, h_):
            pts = [(-0.35, -h_ / 2 - 0.1)] + [(-0.35 * math.cos(t * math.pi / 6), h_ / 2 - 0.35 + 0.35 * math.sin(t * math.pi / 6)) for t in range(7)] + [(0.35, -h_ / 2 - 0.1)]
            for a, e in zip(pts, pts[1:]): m.beam((0, a[0], a[1]), (0, e[0], e[1]), 0.05, 0.05, "paint#1a1a1c@0.2", up=(1, 0, 0), caps=False)
        s.block(px - 0.05, py - 0.35, px + 0.05, py + 0.35, z, z + 0.85, "paint#1a1a1c@0.2", turn=turn, build="railing", draw=draw)


# Woods Street side.
path([(-5.4, 31.2), (-5.4, 36.0), (-5.4, 41.0), (-5.4, 46.0), (-5.4, 51.0), (-5.4, 56.0)], 5.2, BRICKW)
for i, (x0, y0_, x1, y1_) in enumerate(((-2.4, 31.4, 5.6, 34.2), (-16.4, 31.4, -8.4, 36.4), (7.2, 31.2, 15.0, 32.6), (16.0, 31.2, 25.0, 32.6), (26.0, 31.2, 33.4, 33.4), (-8.4 - 2.6, 38.0, -8.4, 54.0))): bed(x0, y0_, x1, y1_, i)
for x, y in ((-1.8, 38.4), (-9.0, 44.8), (24.6, 35.4), (-18.8, 33.0), (-1.8, 54.0)): lamp(x, y)
for x in (-7.4, -5.4, -3.4): s.bollard(x, 57.0, land(x, 57.0))
for x, y, t in ((-9.2, 37.2, math.pi / 2), (-1.6, 41.0, -math.pi / 2)): s.bench(x, y, land(x, y), t)
s.bin(-1.9, 36.0, land(-1.9, 36)); s.totem(-1.4, 57.2, land(-1.4, 57.2), 0, "INGRAM HALL", ("INGRAM SCHOOL OF ENGINEERING", "310 W WOODS STREET"))
wall_run([(-13.6, 38.2), (-14.6, 44.0), (-14.0, 50.0), (-11.6, 55.4)])
# The stair beside the yard wall, up to the lawn and Comanche Street.
path([W(-0.5, 47.2), W(-6, 47.2), W(-10.5, 47.2), W(-15, 47.2), W(-19.5, 47.2), W(-24, 47.2), W(-30, 46.0), W(-38, 44.0)], 3.0, WALK)
path([(-19.0, 34.2), (-25.5, 33.8), W(-0.5, 47.2)], 3.2, WALK)
for u in (-8, -22, -36): lamp(*W(u, 49.6), math.pi / 4)
# A ring of steel hoops on a round slab in the lawn, our own piece for the place where the real sculpture stands.
sx, sy = -20.5, 52.0; sz = land(sx, sy) + 0.08; p = kit.slab("ring.base", sx - 2.6, sy - 2.6, sx + 2.6, sy + 2.6, sz, max(sz - 0.4, 0.4), "slab", 0, "concrete#d9d5ca@0.25", None, outline=[(sx + 2.6 * math.cos(-i * math.pi / 8), sy + 2.6 * math.sin(-i * math.pi / 8)) for i in range(16)][::-1], edge=WALK, inside=False)
p = kit.panel("ring", "column", "steelColumn", (sx, sy, sz + 1.6), 0, 0, (0.6, 3.2, 0.6), 0); m = p.mesh((sx, sy, sz))
for j in range(5):
    t0, r_ = j * 0.63, 1.5 - j * 0.12
    for i in range(20):
        a, e = 2 * math.pi * i / 20, 2 * math.pi * (i + 1) / 20; q_ = lambda a: (r_ * math.cos(a) * math.cos(t0), r_ * math.cos(a) * math.sin(t0), 1.65 + r_ * math.sin(a)); m.beam(q_(a), q_(e), 0.07, 0.07, "paint#e8e8e4@0.1", up=(-math.sin(t0), math.cos(t0), 0), caps=False)
# Courtyard: planters with seat walls, tables under the arcade, hoops, bollards at the kerb of Vista Street.
for i, (x0, y0_, x1, y1_) in enumerate(((0.6, -19.8, 9.2, -8.2), (-13.6, -24.6, -10.2, -13.0))):
    zc = Z3 - 0.02; r_ = random.Random(40 + i)
    for a, z_ in (((x0, y0_), (x1, y0_)), ((x1, y0_), (x1, y1_)), ((x1, y1_), (x0, y1_)), ((x0, y1_), (x0, y0_))): s.sloped_wall(a, z_, zc - 0.05, zc + 0.5, zc + 0.5, 0.4, LOWWALL, "concrete#d6ccb8@0.3")
    p = kit.slab(f"cbed{i}", x0 + 0.2, y0_ + 0.2, x1 - 0.2, y1_ - 0.2, zc + 0.36, 0.36, "slab", 1, MULCH, None, inside=False); m = p.mesh((0, 0, 0))
    for _ in range(38):
        x, y, h_ = r_.uniform(x0 + 0.5, x1 - 0.5), r_.uniform(y0_ + 0.5, y1_ - 0.5), r_.uniform(0.35, 0.8); mat = r_.choice(("canvas#8f8a58@0.2", "canvas#6b7a4c@0.2", "canvas#a4935f@0.2")); z = zc + 0.36
        for j in range(5): a = j * 1.257 + r_.random(); t = (x + 0.35 * h_ * math.cos(a), y + 0.35 * h_ * math.sin(a), z + h_); w = (-0.05 * math.sin(a), 0.05 * math.cos(a)); [m.face([(x - w[0], y - w[1], z), (x + w[0], y + w[1], z), t], mat, (o * math.cos(a), o * math.sin(a), 0.2)) for o in (1, -1)]
def picnic(x, y, z, turn=0.0):
    def draw(m, w, d, h_):
        b_ = -h_ / 2; G_ = "paint#1f2022@0.2"; m.lathe([(0.0, b_ + 0.72), (0.55, b_ + 0.72), (0.55, b_ + 0.75), (0.0, b_ + 0.755)], (0, 0, 0), G_, 12); m.tube((0, 0, b_), (0, 0, b_ + 0.72), 0.05, G_, 6, caps=False)
        for i in range(4): a = i * math.pi / 2; c_ = (0.82 * math.cos(a), 0.82 * math.sin(a)); m.lathe([(0.0, b_ + 0.42), (0.19, b_ + 0.42), (0.19, b_ + 0.46), (0.0, b_ + 0.465)], (*c_, 0), G_, 8); m.beam((0, 0, b_ + 0.2), (*c_, b_ + 0.42), 0.05, 0.05, G_)
    p = kit.panel(s.name("table"), "parapet", "railing", (x, y, z + 0.4), turn, 0, (1.4, 0.8, 1.4), 2 if z > 5 else 0); draw(p.mesh((x, y, z + 0.4)), 1.4, 1.4, 0.8)
for x, y in ((2.4, -2.0), (8.0, -2.0), (18.0, -7.4), (18.0, -14.4)): picnic(x, y, Z3)
for x, y in ((-20.0, 27.4), (-17.0, 25.0)): picnic(x, y, 0.06)
hoops(12.6, -24.6, 6); hoops(-27.6, 27.4, 5)
for x in (-7.8, -5.4, -3.0, 0.0): p = kit.panel(s.name("bollard"), "parapet", "steelColumn", (x, -27.6, Z3 + 0.43), 0, 0, (0.18, 0.9, 0.18), 2); p.mesh(None).lathe([(0.085, -0.45), (0.085, 0.37), (0.06, 0.43), (0.0, 0.45)], (0, 0, 0), "paint#1a1a1c@0.2", 12)
for x, y in ((-1.0, -12.0), (11.2, -21.0), (-9.4, -21.6)):
    p = kit.panel(s.name("clamp"), "column", "steelColumn", (x, y, Z3 + 1.9), 0, 0, (0.22, 3.8, 0.22), 2); m = p.mesh((x, y, Z3)); BL = "paint#1a1a1c@0.2"; m.lathe([(0.21, 0), (0.17, 0.16), (0.15, 0.5), (0.075, 0.74), (0.06, 3.3), (0.09, 3.34), (0.05, 3.42)], (0, 0, 0), BL, 10); m.lathe([(0.11, 3.5), (0.17, 3.94)], (0, 0, 0), "paint#fff2d8@0!0.5", 8); m.lathe([(0.21, 3.94), (0.12, 4.12), (0.0, 4.28)], (0, 0, 0), BL, 8); kit.light((x, y, Z3 + 3.75), "#ffd7a1", 2300, 16, "walk")
for x in (10.2, 11.0): p = kit.panel(s.name("cbin"), "parapet", "metalSheet", (x, -26.4, Z3 + 0.45), 0, 0, (0.6, 0.95, 0.6), 2); p.mesh(None).lathe([(0.27, -0.48), (0.28, 0.35), (0.31, 0.38), (0.24, 0.47), (0.13, 0.47)], (0, 0, 0), "paint#1f2022@0.2", 12)
for y in (27.0,): [kit.light((x, y, 4.6), "#ffdfae", 700, 9, "walk") for x in (9.6, 15.9, 22.2, 28.5, -22.4)]
for x, y in ((-6.3, -2.6), (2.3, -2.1), (8.0, -2.1), (18.1, -8.4), (18.1, -15), (20.4, -26)): kit.light((x, y, Z3 + 5.6), "#ffdfae", 900, 11, "walk")
# Loading side: bollards and a skip by the dock.
for y in (-5.4, 0.6): s.bollard(42.0, y, land(42.0, y))


def skip_(m, w, d, h_):
    # Welded body, pressed ribs and two ridged lids. Stay within the old solid.
    green, rib, lip = "paint#315e4c@0.55", "paint#456e54@0.58", "steel#233e34@0.55"
    dark, rubber, rust = "paint#242628@0.55", "paint#151617@0.6", "steel#844629@0.7"
    a, b, top = w / 2, d / 2, h_ / 2
    z0, z1 = -top + 0.19, top - 0.115
    m.box((-a + 0.125, -b + 0.08, z0), (a - 0.125, b - 0.08, z1), green, "z+")
    m.box((-a, -b, z1), (a, b, z1 + 0.04), lip)
    for side in (-1, 1):
        centre = side * a / 2
        m.box((centre - a / 2 + 0.009, -b + 0.012, z1 + 0.04), (centre + a / 2 - 0.009, b - 0.012, top - 0.028), rubber, "z-")
        for k in (-2, -1, 0, 1, 2):
            x = centre + k * 0.267
            m.box((x - 0.029, -b + 0.12, top - 0.028), (x + 0.029, b - 0.12, top), dark, "z-")
        for k in (-1, 1):
            x = centre + k * 0.46
            m.tube((x - 0.108, b - 0.045, top - 0.05), (x + 0.108, b - 0.045, top - 0.05), 0.043, lip, 8)
        # Fork channels open at both ends, with a dark recess between the flanges.
        edge = side * (a - 0.125)
        for lo, hi in ((-0.09, -0.065), (0.065, 0.09)):
            m.box((edge, -b + 0.04, lo), (side * a, b - 0.04, hi), rib)
        m.box((side * (a - 0.02), -b + 0.04, -0.065), (side * a, b - 0.04, 0.065), green, "z- z+")
        for end in (-1, 1):
            m.box((edge, end * (b - 0.13), -0.065), (side * (a - 0.02), end * (b - 0.14), 0.065), rubber, "z- z+ x- x+")
            # Set each tyre tangent to the apron at its own contact point.
            x, y = side * 1.22, end * 0.692
            axle = max(land(47.5 + x + dx, 1.1 + y) for dx in (-0.05, 0.05)) - land(47, 1) - top + 0.084
            m.box((x - 0.033, y - 0.05, axle), (x + 0.033, y + 0.05, z0), lip, "z+")
            m.tube((x - 0.05, y, axle), (x + 0.05, y, axle), 0.084, rubber, 12)
            m.tube((x - 0.052, y, axle), (x + 0.052, y, axle), 0.038, "steel#777574@0.5", 8)
        face = side * (b - 0.08)
        for x in (-1.29, -0.83, -0.37, 0.37, 0.83, 1.29):
            m.box((x - 0.032, face, z0 + 0.04), (x + 0.032, face + side * 0.048, z1 - 0.075), rib, "z- z+ " + ("y-" if side > 0 else "y+"))
        for z in (z0 + 0.015, z1 - 0.075):
            m.box((-a + 0.125, face, z), (a - 0.125, face + side * 0.054, z + 0.025), lip, "y-" if side > 0 else "y+")
        for x, z, length in ((-1.25, 0.59, 0.24), (0.414, 0.60, 0.11), (-0.72, -0.49, 0.19), (0.87, 0.605, 0.35)):
            m.upright([(x, z), (x + length * 0.32, z - 0.099), (x + length, z - 0.023), (x + length * 0.9, z)], face + side * 0.002, rust, side)
        # Stencil 214, with gaps between strokes.
        for j, strokes in enumerate(("abdeg", "bc", "bcfg")):
            for k in strokes:
                u, v = dict(a=(0, 1), b=(0.5, 0.5), c=(0.5, -0.5), d=(0, -1), e=(-0.5, -0.5), f=(-0.5, 0.5), g=(0, 0))[k]
                x, z = -side * (0.178 * (j - 1) + 0.12 * u), 0.18 + 0.12 * v
                dx, dz = (0.045, 0.013) if k in "adg" else (0.013, 0.045)
                m.upright([(x - dx, z - dz), (x + dx, z - dz), (x + dx, z + dz), (x - dx, z + dz)], face + side * 0.003, "paint#d6caa0@0.7", side)


s.block(46.0, 0.2, 49.0, 2.0, land(47, 1), land(47, 1) + 1.6, "paint#2f5a41@0.5", build="metalSheet", draw=skip_)
