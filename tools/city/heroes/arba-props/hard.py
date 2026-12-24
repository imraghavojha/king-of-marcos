"""Kitchen, bathroom, desk, fittings, packaging, laundry room. "card:name" is a picture drawn by cards.py."""
from kit import *
from soft import BLACK, CHROME, DARK, OAK, WALNUT, WHITE

PIECES = {}
FRONT, INSIDE, STONE = "walnut#5e4433", "maple#cbb795", "granite#55524e"
APPLIANCE, ENAMEL, RUBBER = "brushed#aeb0af&0.25", "enamel#edebe5", "flat#26272a"
CERAMIC, GLASS = "enamel#e9e6de", "flat#cfdadb"


def piece(f):
    PIECES[f.__name__] = f
    return f


def handle(k, a, b, m=None):
    """A bar handle standing 3 cm off the front."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized() * 0.012
    off = Vector((0, 0.03, 0))
    k.rod(a - d + off, b + d + off, 0.0055, CHROME, 8, m=m)
    for p in (a, b):
        k.rod(p, p + off, 0.0045, CHROME, 6, m=m)


def front(k, x0, x1, z0, z1, y, mat=FRONT, pull=None, m=None):
    """A shaker door or drawer front: frame, sunken field, handle."""
    g, w = 0.0015, 0.056 if z1 - z0 > 0.25 else 0.036
    x0, x1, z0, z1 = x0 + g, x1 - g, z0 + g, z1 - g
    # The sunken field ends where the frame begins, so its corners are not darkened by the frame.
    a, b, c, d = x0 + w, z0 + w, x1 - w, z1 - w
    q = min(0.03, (d - b) * 0.3)
    k.raw([(x, y + 0.012, z) for e in (0, q) for x, z in ((a + e, b + e), (c - e, b + e), (c - e, d - e), (a + e, d - e))], [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (4, 7, 6, 5)], mat, None, m)
    for a, b, c, d in ((x0, z0, x0 + w, z1), (x1 - w, z0, x1, z1), (x0 + w, z0, x1 - w, z0 + w), (x0 + w, z1 - w, x1 - w, z1)):
        k.box((a, y, b), (c, y + 0.02, d), mat, 0.0025, 2, m)
    if pull == "top":
        handle(k, ((x0 + x1) / 2 - 0.06, y + 0.02, (z0 + z1) / 2), ((x0 + x1) / 2 + 0.06, y + 0.02, (z0 + z1) / 2), m)
    elif pull:
        x = x0 + 0.028 if pull[0] == "l" else x1 - 0.028
        z = z1 - 0.2 if pull[1] == "t" else z0 + 0.06
        handle(k, (x, y + 0.02, z), (x, y + 0.02, z + 0.13), m)


def base(k, x0, x1, kind="doors", d=0.58):
    """A floor cabinet up to 0.88 m."""
    k.box((x0, 0, 0.1), (x1, d, 0.88), FRONT, 0.001, 1)
    k.box((x0 + 0.002, 0.02, 0), (x1 - 0.002, d - 0.06, 0.1), BLACK, 0, 1)
    n = max(1, round((x1 - x0) / 0.42))
    w = (x1 - x0) / n
    for i in range(n):
        a, b = x0 + i * w, x0 + (i + 1) * w
        if kind == "drawers":
            for z0, z1 in ((0.12, 0.38), (0.38, 0.63), (0.63, 0.865)):
                front(k, a, b, z0, z1, d, pull="top")
        else:
            front(k, a, b, 0.70, 0.865, d, pull="top" if kind != "sink" else None)
            front(k, a, b, 0.12, 0.70, d, pull="rt" if i % 2 == 0 and n > 1 else "lt")


def upper(k, x0, x1, z0=1.42, z1=2.2, d=0.33, open_=None):
    k.box((x0, 0, z0), (x1, d, z1), FRONT, 0.001, 1)
    n = max(1, round((x1 - x0) / 0.42))
    w = (x1 - x0) / n
    for i in range(n):
        a, b = x0 + i * w, x0 + (i + 1) * w
        if i == open_:
            k.box((a + 0.02, d - 0.03, z0 + 0.02), (b - 0.02, d + 0.001, z1 - 0.02), INSIDE, 0, 1)
            continue
        front(k, a, b, z0, z1, d, pull="rb" if i % 2 == 0 and n > 1 else "lb")


def worktop(k, x0, x1, y0=0.0, y1=0.625, hole=None):
    parts = [(x0, y0, x1, y1)]
    if hole:
        a, b, c, d = hole
        parts = [(x0, y0, a, y1), (c, y0, x1, y1), (a, y0, c, b), (a, d, c, y1)]
    for a, b, c, d in parts:
        k.box((a, b, 0.88), (c, d, 0.918), STONE, 0.0 if hole else 0.007, 3)
    if hole:
        k.box((x0, y1 - 0.004, 0.881), (x1, y1 + 0.003, 0.917), STONE, 0.003, 2)


@piece
def kitchen_run(k):
    """2.1 m: cabinet, range, cabinet, with cupboards and a microwave above. The range is a piece of its own."""
    base(k, -1.05, -0.485)
    base(k, 0.285, 1.05, "drawers")
    worktop(k, -1.055, -0.483)
    worktop(k, 0.283, 1.055)
    for a, b in ((-1.055, -0.483), (0.283, 1.055)):
        k.box((a, 0, 0.918), (b, 0.014, 1.02), STONE, 0.003)
    upper(k, -1.05, -0.485)
    upper(k, 0.285, 1.05)
    upper(k, -0.485, 0.285, 1.83, 2.2)
    k.box((-1.05, 0, 2.2), (1.05, 0.35, 2.225), FRONT, 0.004)


@piece
def range_cooker(k):
    k.box((-0.38, 0.01, 0.03), (0.38, 0.62, 0.90), APPLIANCE, 0.004)
    k.box((-0.38, 0.0, 0.90), (0.38, 0.63, 0.916), "flat#17181a", 0.006)
    k.box((-0.38, 0.0, 0.916), (0.38, 0.055, 1.07), APPLIANCE, 0.012, 3)
    k.sheet(0.70, 0.105, "card:range_panel!0.6", at(0, 0.0565, 0.94))
    for x, y, r in ((-0.19, 0.20, 0.075), (0.19, 0.20, 0.095), (-0.19, 0.46, 0.105), (0.19, 0.46, 0.075)):
        for q in (r, r * 0.72):
            k.lathe([(q, 0), (q, 0.0012), (q - 0.004, 0.0012), (q - 0.004, 0)], "flat#4a4a4c", 28, at(x, y, 0.916))
    k.box((-0.375, 0.62, 0.23), (0.375, 0.655, 0.80), APPLIANCE, 0.006)
    k.box((-0.27, 0.65, 0.34), (0.27, 0.657, 0.66), "flat#101113", 0.012, 3)
    k.rod((-0.31, 0.70, 0.755), (0.31, 0.70, 0.755), 0.0105, CHROME, 12)
    for x in (-0.29, 0.29):
        k.rod((x, 0.65, 0.755), (x, 0.70, 0.755), 0.008, CHROME, 8)
    k.box((-0.375, 0.62, 0.05), (0.375, 0.65, 0.215), APPLIANCE, 0.006)
    for x in (-0.33, 0.33):
        for y in (0.06, 0.56):
            k.rod((x, y, 0), (x, y, 0.03), 0.018, BLACK, 8)
    # A tea towel over the handle
    towel = grid(0.34, 0.62, 0.04)
    v = [(x, 0.70 + (0.014 if y > 0 else -0.014) + 0.004 * math.sin(x * 30), 0.768 - abs(y)) for x, y, _ in towel[0]]
    k.raw(v, towel[1], "gingham#7e3b36", [tuple(towel[0][i][:2] for i in f) for f in towel[1]], T((-0.06, 0, 0)))


@piece
def microwave(k):
    """Over the range, 1.40 to 1.82 m."""
    k.box((-0.378, 0, 1.40), (0.378, 0.38, 1.825), APPLIANCE, 0.006)
    k.box((-0.37, 0.378, 1.425), (0.20, 0.40, 1.815), APPLIANCE, 0.008, 3)
    k.box((-0.32, 0.396, 1.475), (0.14, 0.402, 1.765), "flat#0f1012", 0.012, 3)
    k.box((0.205, 0.378, 1.425), (0.37, 0.398, 1.815), "flat#1b1c1f", 0.006, 3)
    k.sheet(0.14, 0.33, "card:microwave_panel!0.5", at(0.288, 0.399, 1.455))
    k.rod((0.175, 0.425, 1.47), (0.175, 0.425, 1.77), 0.008, CHROME, 10)
    for z in (1.49, 1.75):
        k.rod((0.175, 0.395, z), (0.175, 0.425, z), 0.006, CHROME, 8)
    k.box((-0.12, 0.10, 1.392), (0.12, 0.28, 1.401), "flat#f4e2c0!2.2", 0.002)


def fridge(k, wide):
    """0.82 m wide. The lower door stands open when `wide`."""
    W, D, H = 0.41, 0.62, 1.74
    cut = 1.16
    skin, t = APPLIANCE, 0.035
    side = "flat#56585b"
    k.box((-W, 0.02, 0.04), (-W + t, D, H), side, 0.004)
    k.box((W - t, 0.02, 0.04), (W, D, H), side, 0.004)
    k.box((-W + t, 0.02, 0.04), (W - t, 0.05, H), ENAMEL, 0, 1)
    k.box((-W + t, 0.05, H - t), (W - t, D, H), side, 0.004)
    k.box((-W + t, 0.05, cut - 0.02), (W - t, D, cut + 0.03), ENAMEL, 0.004)
    k.box((-W + t, 0.05, 0.05), (W - t, D, 0.14), ENAMEL, 0.004)
    k.box((-W + 0.01, 0.05, 0.0), (W - 0.01, D - 0.03, 0.05), BLACK, 0.002)
    for z in (0.52, 0.78):
        k.box((-W + t, 0.06, z), (W - t, D - 0.09, z + 0.008), "flat#cddcdc", 0.003)
        k.box((-W + t, D - 0.095, z - 0.006), (W - t, D - 0.083, z + 0.014), ENAMEL, 0.003)
    for x in (-0.187, 0.187):
        k.box((x - 0.18, 0.07, 0.15), (x + 0.18, D - 0.06, 0.40), "flat#dfe6e4", 0.012, 3)
        k.box((x - 0.18, D - 0.065, 0.36), (x + 0.18, D - 0.045, 0.405), "flat#f4f5f2", 0.006)
    k.box((-0.09, 0.08, cut - 0.045), (0.09, 0.24, cut - 0.02), "flat#f3fbff!5", 0.006)
    # freezer door, shut
    k.box((-W, D + 0.005, cut + 0.012), (W, D + 0.07, H + 0.005), skin, 0.014, 3)
    k.rod((-W + 0.05, D + 0.11, cut + 0.05), (-W + 0.05, D + 0.11, cut + 0.40), 0.010, CHROME, 10)
    for z in (cut + 0.07, cut + 0.38):
        k.rod((-W + 0.05, D + 0.06, z), (-W + 0.05, D + 0.11, z), 0.008, CHROME, 8)
    # main door, hinged on the right
    m = at(W, D + 0.005, 0, rz=-104 if wide else 0)
    k.box((-2 * W, 0, 0.06), (0, 0.065, cut), skin, 0.014, 3, m)
    k.rod((-2 * W + 0.05, 0.105, 0.66), (-2 * W + 0.05, 0.105, 1.10), 0.010, CHROME, 10, m=m)
    for z in (0.69, 1.07):
        k.rod((-2 * W + 0.05, 0.05, z), (-2 * W + 0.05, 0.105, z), 0.008, CHROME, 8, m=m)
    k.box((-2 * W + 0.03, -0.022, 0.09), (-0.03, 0.0, cut - 0.03), ENAMEL, 0.012, 2, m)
    for z in (0.18, 0.50, 0.82):
        k.box((-2 * W + 0.06, -0.105, z), (-0.06, -0.02, z + 0.012), ENAMEL, 0.003, 2, m)
        k.box((-2 * W + 0.06, -0.112, z), (-0.06, -0.104, z + 0.085), "flat#d5e2e2", 0.003, 2, m)


PIECES["fridge_open"] = lambda k: fridge(k, True)
PIECES["fridge_shut"] = lambda k: fridge(k, False)


@piece
def peninsula(k):
    """1.95 m, worked from +y. Dishwasher, sink, drawers. The top juts out towards the living room."""
    d = 0.58
    k.box((-0.975, 0.0, 0.0), (0.975, 0.02, 0.88), FRONT, 0.002, 1)
    for x in (-0.975, 0.955):
        k.box((x, 0.0, 0.0), (x + 0.02, d, 0.88), FRONT, 0.002, 1)
    # dishwasher on the left as you stand at the sink
    k.box((0.355, 0.02, 0.1), (0.955, d - 0.01, 0.88), BLACK, 0, 1)
    k.box((0.36, d - 0.01, 0.12), (0.95, d + 0.022, 0.76), APPLIANCE, 0.006)
    k.box((0.36, d - 0.01, 0.765), (0.95, d + 0.022, 0.872), "flat#1b1c1f", 0.006)
    k.rod((0.42, d + 0.055, 0.72), (0.89, d + 0.055, 0.72), 0.009, CHROME, 10)
    for x in (0.45, 0.86):
        k.rod((x, d + 0.015, 0.72), (x, d + 0.055, 0.72), 0.007, CHROME, 8)
    base(k, -0.445, 0.355, "sink", d)
    base(k, -0.955, -0.445, "drawers", d)
    worktop(k, -1.0, 1.0, -0.26, 0.625, (-0.42, 0.13, 0.33, 0.53))
    for x in (-0.8, 0.8):
        k.raw([(x - 0.02, 0, 0.87), (x + 0.02, 0, 0.87), (x - 0.02, -0.2, 0.87), (x + 0.02, -0.2, 0.87), (x - 0.02, 0, 0.66), (x + 0.02, 0, 0.66)], [(0, 2, 4), (1, 5, 3), (2, 3, 5, 4), (0, 1, 3, 2)], BLACK)
    # two bowls
    k.sharp = 50
    for a, b in ((-0.42, -0.055), (-0.035, 0.33)):
        rim = [(a, 0.13), (b, 0.13), (b, 0.53), (a, 0.53)]
        r, n, rings = 0.05, 6, []
        for z, s in ((0.921, -0.012), (0.921, 0.0), (0.915, 0.006), (0.76, 0.014), (0.735, 0.03), (0.728, 0.06)):
            ring = []
            for q, (cx, cy) in enumerate(((a + r + s, 0.13 + r + s), (b - r - s, 0.13 + r + s), (b - r - s, 0.53 - r - s), (a + r + s, 0.53 - r - s))):
                ring += [(cx + r * math.cos(t), cy + r * math.sin(t), z) for t in (math.pi + q * math.pi / 2 + math.pi / 2 * i / n for i in range(n + 1))]
            rings.append(ring)
        N = len(rings[0])
        k.raw([p for ring in rings for p in ring], [(j * N + i, (j + 1) * N + i, (j + 1) * N + (i + 1) % N, j * N + (i + 1) % N)[::-1] for j in range(5) for i in range(N)] + [tuple(range(5 * N, 6 * N))], "brushed#b4b6b5&0.3")
        k.lathe([(0.026, 0), (0.024, 0.003), (0.006, 0.001)], CHROME, 16, at((a + b) / 2, 0.33, 0.729))
    k.lathe([(0.028, 0), (0.026, 0.01), (0.017, 0.016), (0.0155, 0.06)], CHROME, 18, at(-0.045, 0.075, 0.918))
    k.tube([(-0.045, 0.075, 0.97), (-0.045, 0.07, 1.12), (-0.045, 0.10, 1.225), (-0.045, 0.19, 1.24), (-0.045, 0.245, 1.17), (-0.045, 0.25, 1.11)], 0.0115, CHROME, 12, 6)
    k.rod((-0.045, 0.075, 0.955), (0.035, 0.062, 0.985), 0.006, CHROME, 8)


# Dishes
CUPS = ["enamel#b0463c", "enamel#e9e3d3", "enamel#365f73", "enamel#d1a23c"]


def cup(k, mat, m=None, full=None):
    k.lathe([(0.028, 0.0), (0.036, 0.004), (0.040, 0.03), (0.041, 0.092), (0.0395, 0.095), (0.037, 0.092), (0.036, 0.03), (0.028, 0.010), (0.001, 0.009)], mat, 20, m)
    k.tube([(0.039, 0, 0.078), (0.062, 0, 0.074), (0.068, 0, 0.05), (0.056, 0, 0.026), (0.038, 0, 0.024)], 0.0052, mat, 7, 4, m)
    if full:
        k.lathe([(0.0365, 0.074), (0.001, 0.0741)], full, 18, m)


@piece
def mug(k):
    cup(k, "enamel#ffffff*", full="flat#2a1a10")


@piece
def mugs_tree(k):
    for i, (x, y, r) in enumerate(((-0.06, 0.09, 20), (0.05, 0.07, 130), (0.0, 0.17, 250))):
        cup(k, CUPS[i], at(x, y, 0, rz=r))


def plate(k, r=0.13, mat=CERAMIC, m=None):
    k.lathe([(r * 0.55, 0), (r * 0.62, 0.003), (r * 0.98, 0.018), (r, 0.0205), (r * 0.97, 0.0215), (r * 0.64, 0.0075), (0.001, 0.0065)], mat, 28, m)


@piece
def plates_stack(k):
    """Dirty ones, not quite on top of each other."""
    r = random.Random(4)
    z = 0
    for i, (q, mat) in enumerate(((0.135, CERAMIC), (0.135, CERAMIC), (0.13, "enamel#8fa6a4"), (0.10, CERAMIC), (0.10, "enamel#c9b48c"))):
        plate(k, q, mat, at(r.uniform(-.008, .008), 0.14 + r.uniform(-.008, .008), z, rx=r.uniform(-3, 3), ry=r.uniform(-3, 3)))
        z += 0.012
    k.lathe([(0.03, 0), (0.05, 0.01), (0.072, 0.045), (0.074, 0.052), (0.07, 0.05), (0.045, 0.012), (0.001, 0.008)], "enamel#365f73", 22, at(0.01, 0.14, z + 0.004))
    k.tube([(-0.02, 0.13, z + 0.03), (0.05, 0.16, z + 0.055), (0.12, 0.19, z + 0.085)], 0.003, CHROME, 5, 3)
    k.lathe([(0.07, 0), (0.001, 0.0008)], "flat#7d3a1c", 18, at(0.01, 0.14, z + 0.016))


@piece
def dish_rack(k):
    for z, y0, y1 in ((0.02, 0.02, 0.32), (0.11, 0.0, 0.34)):
        k.tube([(-0.22, y0, z), (0.22, y0, z), (0.22, y1, z), (-0.22, y1, z), (-0.22, y0, z)], 0.004, CHROME, 6, 1)
    for i in range(12):
        x = -0.21 + i * 0.038
        k.tube([(x, 0.0, 0.11), (x, 0.02, 0.02), (x, 0.32, 0.02), (x, 0.34, 0.11)], 0.0022, CHROME, 5, 1)
    k.box((-0.24, -0.01, 0.0), (0.24, 0.35, 0.012), "flat#3a3b3d", 0.005)
    for i, mat in enumerate((CERAMIC, CERAMIC, "enamel#8fa6a4")):
        plate(k, 0.125, mat, at(-0.13 + i * 0.042, 0.17, 0.145, ry=82))
    for x, y in ((0.10, 0.10), (0.16, 0.20)):
        k.lathe([(0.034, 0.12), (0.034, 0.0), (0.031, 0.0), (0.031, 0.118)], GLASS, 18, at(x, y, 0.03))
    cup(k, CUPS[0], at(0.03, 0.25, 0.125, rx=180))
    for i in range(5):
        k.rod((0.19 + 0.008 * i, 0.29, 0.03), (0.185 + 0.012 * i, 0.30, 0.18 + 0.01 * (i % 3)), 0.0035, CHROME, 5)


@piece
def glass(k):
    k.lathe([(0.028, 0), (0.033, 0.12), (0.0315, 0.12), (0.0275, 0.008), (0.001, 0.008)], GLASS, 18)
    k.lathe([(0.0305, 0.066), (0.001, 0.0662)], "flat#9fb4b4", 16)


@piece
def rice_cooker(k):
    k.sharp = 50
    k.lathe([(0.12, 0.0), (0.135, 0.02), (0.142, 0.10), (0.14, 0.17), (0.134, 0.185)], "enamel#ece9e2", 28, at(0, 0.16))
    k.lathe([(0.138, 0.187), (0.13, 0.215), (0.09, 0.238), (0.02, 0.245), (0.001, 0.245)], "enamel#ece9e2", 28, at(0, 0.16))
    k.lathe([(0.1395, 0.18), (0.1395, 0.19)], CHROME, 28, at(0, 0.16))
    k.sheet(0.075, 0.055, "card:cooker_panel!0.4", at(0, 0.3025, 0.05, rx=-3))
    k.tube([(-0.09, 0.16, 0.225), (-0.09, 0.16, 0.262), (0.09, 0.16, 0.262), (0.09, 0.16, 0.225)], 0.008, DARK, 8, 3)
    k.tube([(0.1, 0.05, 0.03), (0.16, 0.02, 0.006), (0.24, 0.015, 0.006), (0.30, 0.005, 0.10)], 0.0035, BLACK, 5, 4)


@piece
def toaster(k):
    k.box((-0.145, 0.06, 0.012), (0.145, 0.23, 0.195), "brushed#b9bab8&0.25", 0.035, 5)
    k.box((-0.147, 0.055, 0.0), (0.147, 0.235, 0.035), BLACK, 0.01)
    for y in (0.115, 0.17):
        k.box((-0.105, y - 0.011, 0.185), (0.105, y + 0.011, 0.197), "flat#0e0e10", 0.004)
    k.box((0.143, 0.125, 0.13), (0.165, 0.165, 0.15), BLACK, 0.005)
    k.lathe([(0.012, 0), (0.012, 0.012), (0.009, 0.016)], BLACK, 14, at(0.145, 0.145, 0.07, ry=90))
    k.tube([(-0.14, 0.08, 0.02), (-0.20, 0.03, 0.006), (-0.27, 0.01, 0.006), (-0.30, 0.004, 0.09)], 0.0035, BLACK, 5, 4)


@piece
def coffee_maker(k):
    k.box((-0.09, 0.03, 0.0), (0.09, 0.26, 0.03), BLACK, 0.01, 3)
    k.box((-0.09, 0.03, 0.03), (0.09, 0.11, 0.30), BLACK, 0.012, 3)
    k.box((-0.09, 0.03, 0.235), (0.09, 0.25, 0.335), DARK, 0.018, 3)
    k.lathe([(0.055, 0.0), (0.066, 0.02), (0.066, 0.08), (0.05, 0.115), (0.052, 0.13)], "flat#1d120b", 20, at(0, 0.185, 0.034))
    k.tube([(0.06, 0.20, 0.13), (0.105, 0.215, 0.12), (0.10, 0.215, 0.055), (0.063, 0.20, 0.05)], 0.007, BLACK, 7, 4)
    k.box((0.05, 0.252, 0.27), (0.068, 0.256, 0.285), "flat#ff7a30!2", 0.002)


@piece
def paper_towel(k):
    k.lathe([(0.075, 0), (0.075, 0.008), (0.01, 0.012)], CHROME, 24, at(0, 0.1))
    k.rod((0, 0.1, 0), (0, 0.1, 0.33), 0.006, CHROME, 8)
    k.lathe([(0.02, 0.014), (0.052, 0.014), (0.054, 0.017), (0.054, 0.291), (0.052, 0.294), (0.02, 0.294)], "paper#f3f1ea", 26, at(0, 0.1))
    k.sheet(0.075, 0.277, "paper#f3f1ea", at(-0.088, 0.145, 0.016, rz=8), 0.006, 3)


@piece
def bin_kitchen(k):
    k.sharp = 50
    r = lambda z: 0.15 + 0.03 * z / 0.6
    k.lathe([(r(0), 0), (r(0) + 0.004, 0.006), (r(0.6), 0.6), (r(0.6) + 0.008, 0.605), (r(0.6) + 0.006, 0.615), (r(0.6) - 0.006, 0.61), (r(0.4) - 0.004, 0.42), (0.001, 0.42)], "flat#3b3d40", 28, at(0, 0.21))
    n, verts, faces = 40, [], []
    for j, (q, z) in enumerate(((0.170, 0.50), (0.176, 0.6), (0.186, 0.628), (0.198, 0.612), (0.203, 0.56), (0.21, 0.50))):
        for i in range(n):
            a = math.tau * i / n
            w = 0.004 * math.sin(a * 11 + j) + 0.006 * math.sin(a * 5 + j * 1.7) * (j > 2)
            verts.append(((q + w) * math.cos(a), 0.21 + (q + w) * math.sin(a), z + (0.03 * math.sin(a * 3) + 0.012 * math.sin(a * 8)) * (j == 5)))
    for j in range(5):
        faces += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    k.raw(verts, faces, "flat#e4e6e3")
    r_ = random.Random(3)
    for i in range(9):
        a, q = r_.uniform(0, 6.28), r_.uniform(0, 0.12)
        s = r_.uniform(0.04, 0.075)
        v = [(s * math.sin(math.pi * (j + 0.5) / 5) * math.cos(math.tau * t / 7) * r_.uniform(0.7, 1.2), s * math.sin(math.pi * (j + 0.5) / 5) * math.sin(math.tau * t / 7) * r_.uniform(0.7, 1.2), s * math.cos(math.pi * (j + 0.5) / 5) * r_.uniform(0.7, 1.1)) for j in range(5) for t in range(7)]
        k.raw(v, [(j * 7 + t, (j + 1) * 7 + t, (j + 1) * 7 + (t + 1) % 7, j * 7 + (t + 1) % 7) for j in range(4) for t in range(7)], ["paper#e8e4da", "cardboard#a98459", "paper#c9ced0", "flat#8d2d28"][i % 4], None, at(q * math.cos(a), 0.21 + q * math.sin(a), 0.55 + 0.05 * (i % 3)))


# Packaging
def carton(k, w, d, h, card, m=None, plain="cardboard#d9d2c2"):
    k.box((-w / 2, 0, 0), (w / 2, d, h), plain, 0.0012, 1, m)
    k.sheet(w, h, card, (m or Matrix()) @ T((0, d + 0.0006, 0)))
    k.sheet(w, h, card, (m or Matrix()) @ at(0, -0.0006, 0, rz=180))


for i in range(4):
    PIECES[f"cereal_{i}"] = (lambda i: lambda k: carton(k, 0.19, 0.055, 0.29, f"card:cereal_{i}", plain=("flat#b5392e", "flat#2f5f8a", "flat#cf9a2a", "flat#4d7a45")[i]))(i)


def tin(k, r, h, card, m=None, lid=CHROME):
    k.lathe([(r * 0.9, 0), (r, 0.004), (r, 0.006)], lid, 22, m)
    k.lathe([(r, 0.006), (r, h - 0.006)], card, 22, m, uv=True)
    k.lathe([(r, h - 0.006), (r, h - 0.003), (r * 0.94, h), (r * 0.92, h - 0.003), (0.001, h - 0.003)], lid, 22, m)


for i in range(4):
    def soda(k, i=i):
        r, h = 0.033, 0.122
        k.lathe([(0.024, 0.0), (0.027, 0.002), (r, 0.013)], CHROME, 20)
        k.lathe([(r, 0.013), (r, 0.104)], f"card:can_{i}", 20, uv=True)
        k.lathe([(r, 0.104), (0.0275, 0.117), (0.028, 0.121), (0.0265, h), (0.025, 0.118), (0.001, 0.1175)], CHROME, 20)
        k.box((-0.006, -0.012, 0.118), (0.006, 0.010, 0.1195), CHROME, 0.0005, 1)
    PIECES[f"can_{i}"] = soda
for i in range(3):
    PIECES[f"tin_{i}"] = (lambda i: lambda k: tin(k, 0.037, 0.11, f"card:tin_{i}"))(i)


@piece
def ramen_cup(k):
    k.lathe([(0.038, 0.0), (0.039, 0.003)], "paper#efece4", 24)
    k.lathe([(0.039, 0.003), (0.051, 0.100)], "card:ramen", 24, uv=True)
    k.lathe([(0.051, 0.100), (0.0535, 0.103), (0.052, 0.106), (0.048, 0.102), (0.044, 0.05), (0.001, 0.05)], "paper#efece4", 24)
    lid = [(0.052 * math.cos(a), 0.052 * math.sin(a) - 0.052, 0) for a in (math.tau * i / 16 for i in range(16))]
    k.raw(lid, [tuple(range(16))], "brushed#c9c7c0&0.2", None, at(0, 0.052, 0.107, rx=-62))
    k.rod((-0.012, 0.02, 0.05), (0.03, -0.04, 0.19), 0.0022, OAK, 6)
    k.rod((0.002, 0.024, 0.05), (0.042, -0.03, 0.19), 0.0022, OAK, 6)


@piece
def pizza_box(k):
    """Lid up, two slices and the grease left."""
    c = "cardboard#b98d5c"
    k.box((-0.2, 0, 0), (0.2, 0.4, 0.003), c, 0, 1)
    for a, b in (((-0.2, 0, 0), (-0.197, 0.4, 0.045)), ((0.197, 0, 0), (0.2, 0.4, 0.045)), ((-0.2, 0.397, 0), (0.2, 0.4, 0.045)), ((-0.2, 0, 0), (0.2, 0.003, 0.045))):
        k.box(a, b, c, 0, 1)
    m = at(0, 0, 0.046, rx=-62)
    k.box((-0.2, 0, 0), (0.2, 0.4, 0.003), c, 0, 1, m)
    k.flat(0.38, 0.38, "card:pizza_lid", m @ at(0, 0.39, 0.0035, rz=180))
    k.lathe([(0.17, 0.0036), (0.001, 0.0037)], "cardboard#8f6334", 24, at(0.01, 0.2))
    for i, a in enumerate((25, 82)):
        n, R = 8, 0.165
        arc = [(R * math.cos(math.radians(a + 42 * t / n)), R * math.sin(math.radians(a + 42 * t / n))) for t in range(n + 1)]
        k.raw([(0, 0, 0.012)] + [(x * 0.93, y * 0.93, 0.016) for x, y in arc], [(0, t + 1, t + 2) for t in range(n)], "card:pizza", [((0.5, 0.5), *[(0.5 + arc[t + q][0] / R * 0.46, 0.5 + arc[t + q][1] / R * 0.46) for q in (0, 1)]) for t in range(n)], at(0.01, 0.17, 0))
        k.tube([(x * 0.97, y * 0.97, 0.013) for x, y in arc], 0.011, "cardboard#c08a45", 7, 1, at(0.01, 0.17, 0))
    k.raw([(x, y, 0.005) for x, y in ((-0.17, 0.05), (-0.05, 0.08), (-0.08, 0.17), (-0.18, 0.15))], [(0, 1, 2, 3)], "paper#e4dccb")


@piece
def bottle_water(k):
    k.lathe([(0.026, 0), (0.032, 0.006), (0.032, 0.05), (0.030, 0.06), (0.032, 0.07)], "flat#b9cdd0", 18)
    k.lathe([(0.0325, 0.07), (0.0325, 0.12)], "card:water", 18, uv=True)
    k.lathe([(0.032, 0.12), (0.032, 0.155), (0.013, 0.19), (0.013, 0.197)], "flat#b9cdd0", 18)
    k.lathe([(0.0155, 0.197), (0.0155, 0.211), (0.001, 0.212)], "flat#e9eef0", 16)


@piece
def bottle_beer(k):
    k.lathe([(0.027, 0), (0.0305, 0.005), (0.0305, 0.03)], "flat#4a2a12", 18)
    k.lathe([(0.0307, 0.03), (0.0307, 0.11)], "card:beer", 18, uv=True)
    k.lathe([(0.0305, 0.11), (0.0305, 0.128), (0.014, 0.175), (0.0125, 0.222), (0.0145, 0.224), (0.0145, 0.232), (0.011, 0.233), (0.010, 0.20)], "flat#4a2a12", 18)


@piece
def jug_milk(k):
    k.box((-0.075, 0.0, 0.0), (0.075, 0.15, 0.18), "flat#eceae2", 0.022, 4)
    k.lathe([(0.072, 0.0), (0.05, 0.045), (0.02, 0.07), (0.019, 0.085)], "flat#eceae2", 20, at(0, 0.075, 0.165))
    k.lathe([(0.021, 0.0), (0.021, 0.014), (0.001, 0.0145)], "flat#2f6db0", 16, at(0, 0.075, 0.248))
    k.sheet(0.11, 0.09, "card:milk", at(0, 0.1505, 0.05))


@piece
def carton_eggs(k):
    k.box((-0.15, 0, 0), (0.15, 0.10, 0.035), "cardboard#9c9488", 0.008)
    k.box((-0.15, 0, 0.036), (0.15, 0.10, 0.07), "cardboard#a39b8e", 0.014, 3)
    k.sheet(0.22, 0.03, "card:eggs", at(0, 0.1008, 0.038))


@piece
def tub_leftovers(k):
    for i, (z, c) in enumerate(((0, "flat#c25c2a"), (0.063, "flat#7f8f3d"))):
        k.box((-0.09, 0, z), (0.09, 0.13, z + 0.05), c, 0.012, 3)
        k.box((-0.095, -0.005, z + 0.048), (0.095, 0.135, z + 0.06), ("flat#b9322c", "flat#3a6ea5")[i], 0.004)


@piece
def sauces(k):
    r = random.Random(2)
    for i, (c, cap, q, h) in enumerate((("flat#a42318", "flat#2f8a3c", 0.03, 0.17), ("flat#2a1208", "flat#b32a20", 0.026, 0.15), ("flat#d8a21c", "flat#d8a21c", 0.029, 0.16), ("flat#7b1d14", "flat#e8e4da", 0.031, 0.17))):
        m = at(-0.12 + i * 0.075, 0.05 + r.uniform(0, 0.02), 0, rz=r.uniform(-20, 20))
        k.lathe([(q * 0.9, 0), (q, 0.006), (q, h * 0.62), (q * 0.5, h * 0.86), (q * 0.42, h)], c, 16, m)
        k.lathe([(q * 0.48, h - 0.012), (q * 0.44, h + 0.018), (q * 0.12, h + 0.036), (0.001, h + 0.036)], cap, 14, m)
        k.sheet(q * 1.2, h * 0.32, f"card:sauce_{i}", m @ T((0, q * 0.81, h * 0.18)), q * 0.215, 6)


@piece
def soap_sink(k):
    k.box((-0.035, 0.02, 0), (0.035, 0.06, 0.15), "flat#3f8f62", 0.014, 4)
    k.lathe([(0.012, 0.15), (0.011, 0.17), (0.004, 0.178), (0.004, 0.19)], WHITE, 12, at(0, 0.04))
    k.sheet(0.05, 0.07, "card:dishsoap", at(0, 0.0607, 0.035))
    k.box((0.06, 0.015, 0), (0.15, 0.07, 0.028), "corduroy#d9b52f", 0.006)
    k.box((0.06, 0.015, 0.0275), (0.15, 0.07, 0.036), "fleece#3b7a4b", 0.003)


# Bathroom
@piece
def toilet(k):
    k.sharp = 50
    k.box((-0.2, 0.01, 0.38), (0.2, 0.19, 0.74), CERAMIC, 0.025, 4)
    k.box((-0.21, 0.0, 0.735), (0.21, 0.205, 0.775), CERAMIC, 0.012, 3)
    k.rod((-0.15, 0.19, 0.66), (-0.15, 0.215, 0.66), 0.012, CHROME, 12)
    k.rod((-0.155, 0.215, 0.66), (-0.085, 0.222, 0.652), 0.006, CHROME, 8)
    n = 28
    egg = lambda q, z, cy=0.43: [(0.185 * q * math.cos(a), cy + (0.25 if math.sin(a) > 0 else 0.19) * q * math.sin(a), z) for a in (math.tau * i / n for i in range(n))]
    rings = [egg(0.62, 0, 0.36), egg(0.60, 0.03, 0.36), egg(0.52, 0.15, 0.36), egg(0.66, 0.27, 0.39), egg(0.93, 0.36), egg(0.98, 0.385), egg(0.97, 0.395), egg(0.76, 0.392), egg(0.66, 0.34), egg(0.40, 0.25), egg(0.05, 0.235)]
    k.raw([p for r in rings for p in r], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)], CERAMIC)
    seat = [egg(1.02, 0.397), egg(1.03, 0.408), egg(1.0, 0.416), egg(0.72, 0.414), egg(0.70, 0.398)]
    k.raw([p for r in seat for p in r], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(4) for i in range(n)], WHITE)
    lid = [(x, y - 0.24, 0) for x, y, _ in egg(1.02, 0)]
    m = at(0, 0.245, 0.425, rx=98)
    k.raw([(x, y, 0) for x, y, _ in lid] + [(x * 0.97, y * 0.97 + 0.005, 0.014) for x, y, _ in lid], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], WHITE, None, m)
    k.box((-0.14, 0.05, 0.05), (0.14, 0.28, 0.38), CERAMIC, 0.03, 3)


@piece
def vanity(k):
    """0.62 m, with tap, basin and the usual mess's place."""
    k.box((-0.31, 0, 0.1), (0.31, 0.50, 0.82), "maple#d8d4ca", 0.002, 1)
    k.box((-0.30, 0.02, 0), (0.30, 0.44, 0.1), BLACK, 0, 1)
    front(k, -0.31, 0, 0.12, 0.80, 0.50, "maple#d8d4ca", "rt")
    front(k, 0, 0.31, 0.12, 0.80, 0.50, "maple#d8d4ca", "lt")
    k.box((-0.325, 0, 0.92), (0.325, 0.015, 0.94), CERAMIC, 0.004)
    k.box((-0.325, 0, 0.82), (0.325, 0.02, 0.93), CERAMIC, 0.004)
    n = 28
    out = [(0.325 * math.copysign(min(1, abs(math.cos(a)) * 1.42), math.cos(a)), 0.265 + 0.265 * math.copysign(min(1, abs(math.sin(a)) * 1.42), math.sin(a))) for a in (math.tau * i / n for i in range(n))]
    e = lambda q: [(0.2 * q * math.cos(a), 0.29 + 0.145 * q * math.sin(a)) for a in (math.tau * i / n for i in range(n))]
    rings = [[(x, y, 0.82) for x, y in out], [(x, y, 0.85) for x, y in out], [(x, y, 0.853) for x, y in e(1.08)], [(x, y, 0.846) for x, y in e(1.0)], [(x, y, 0.77) for x, y in e(0.78)], [(x, y, 0.735) for x, y in e(0.35)], [(x, y, 0.73) for x, y in e(0.02)]]
    k.sharp = 50
    k.raw([p for r in rings for p in r], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(6) for i in range(n)], CERAMIC)
    k.lathe([(0.022, 0), (0.021, 0.003), (0.002, 0.004)], CHROME, 16, at(0, 0.29, 0.7315))
    k.lathe([(0.025, 0), (0.022, 0.01), (0.017, 0.07), (0.012, 0.08)], CHROME, 16, at(0, 0.08, 0.853))
    k.tube([(0, 0.08, 0.905), (0, 0.13, 0.93), (0, 0.19, 0.918), (0, 0.205, 0.895)], 0.0105, CHROME, 10, 5)
    k.rod((0, 0.08, 0.93), (0, 0.055, 0.985), 0.006, CHROME, 8)


@piece
def mirror_bath(k):
    k.box((-0.30, 0, 1.08), (0.30, 0.012, 1.86), "brushed#b8bab9&0.5", 0.002)
    k.sheet(0.585, 0.765, "card:mirror", at(0, 0.0126, 1.0875))


@piece
def bulbs_bath(k):
    k.box((-0.26, 0, 1.98), (0.26, 0.03, 2.07), CHROME, 0.006)
    for x in (-0.18, 0.0, 0.18):
        k.lathe([(0.02, 0.0), (0.022, 0.02), (0.016, 0.028)], CHROME, 14, at(x, 0.03, 2.025, rx=-90))
        k.lathe([(0.016, 0.0), (0.034, 0.025), (0.045, 0.06), (0.034, 0.093), (0.001, 0.105)], "flat#ffe6bd!5&lamps", 18, at(x, 0.055, 2.025, rx=-90))


@piece
def tub(k):
    """1.44 m along x, 0.72 deep, back at the wall."""
    k.sharp = 50
    w, d, h, n = 0.72, 0.72, 0.44, 7
    def ring(s, z, r):
        a, b = w - s, d / 2 - s * 0.9
        return [(sx * (a - r) + r * math.cos(t), d / 2 + sy * (b - r) + r * math.sin(t), z) for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for t in (q * math.pi / 2 + math.pi / 2 * i / n for i in range(n + 1))]
    rings = [ring(0, 0, 0.004), ring(0, h - 0.012, 0.004), ring(0.006, h, 0.01), ring(0.07, h, 0.09), ring(0.082, h - 0.012, 0.09), ring(0.12, 0.13, 0.12), ring(0.17, 0.085, 0.11), ring(0.30, 0.08, 0.05)]
    N = len(rings[0])
    k.raw([p for r in rings for p in r], [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(len(rings) - 1) for i in range(N)] + [tuple(range((len(rings) - 1) * N, len(rings) * N))], CERAMIC)
    k.lathe([(0.03, 0), (0.028, 0.004), (0.004, 0.005)], CHROME, 16, at(-0.5, d / 2, 0.081))


@piece
def shower_fittings(k):
    """On the end wall, facing +y."""
    k.lathe([(0.075, 0), (0.07, 0.008), (0.02, 0.014), (0.018, 0.04)], CHROME, 22, at(0, 0, 0.95, rx=-90))
    k.rod((0, 0.04, 0.95), (0.05, 0.05, 1.0), 0.007, CHROME, 8)
    k.tube([(0, 0, 0.62), (0, 0.09, 0.62), (0, 0.13, 0.60)], 0.02, CHROME, 12, 4)
    k.tube([(0, 0, 1.98), (0, 0.10, 2.02), (0, 0.17, 1.97)], 0.009, CHROME, 10, 5)
    k.lathe([(0.012, 0), (0.016, 0.02), (0.046, 0.05), (0.046, 0.06), (0.001, 0.062)], CHROME, 20, at(0, 0.16, 1.985, rx=-142))


@piece
def shower_curtain(k):
    """Pushed two thirds of the way along a 1.5 m rod."""
    k.sharp = 80
    k.rod((-0.74, 0, 2.0), (0.74, 0, 2.0), 0.0125, CHROME, 12)
    W, n, rows = 0.72, 66, 8
    verts, faces, uvs = [], [], []
    for j in range(rows + 1):
        z = j / rows
        for i in range(n + 1):
            a = i / n * 9 * math.tau
            verts.append((-0.72 + i / n * W * (1 + 0.05 * z), 0.03 * (0.7 + 0.6 * z) * math.sin(a + 0.6 * math.sin(i * 0.3)), 1.96 - z * 1.78))
    for j in range(rows):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + n + 1, a + n + 2, a + 1))
            uvs.append(tuple((x / n * 1.6, -y / rows * 1.78) for x, y in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))))
    k.raw(verts, faces, "waffle#ffffff*", uvs)
    for i in range(10):
        x = -0.72 + (i + 0.25) / 9.2 * W
        k.lathe([(0.017, -0.0015), (0.0205, 0), (0.017, 0.0015)], CHROME, 12, at(x, 0, 1.985, ry=90))


@piece
def paper_roll(k):
    k.rod((-0.075, 0.07, 0.66), (0.075, 0.07, 0.66), 0.006, CHROME, 8)
    for x in (-0.075, 0.075):
        k.rod((x, 0, 0.66), (x, 0.075, 0.66), 0.008, CHROME, 8)
    k.lathe([(0.02, -0.05), (0.051, -0.05), (0.053, -0.047), (0.053, 0.047), (0.051, 0.05), (0.02, 0.05)], "paper#f4f2ec", 24, at(0, 0.07, 0.655, ry=90))
    k.sheet(0.1, 0.13, "paper#f4f2ec", at(0, 0.122, 0.535), 0.0, 3, 0.01)


@piece
def bath_bottles(k):
    r = random.Random(7)
    for i, (c, cap, w, h) in enumerate((("flat#3e6f86", WHITE, 0.034, 0.2), ("flat#d8cfb8", "flat#8a6a3c", 0.03, 0.18), ("flat#7a2f4a", BLACK, 0.032, 0.21), ("flat#e8e5dc", "flat#3d8a6a", 0.026, 0.15))):
        m = at(-0.13 + i * 0.085, 0.045 + r.uniform(-0.01, 0.015), 0, rz=r.uniform(-25, 25))
        k.box((-w, -0.02, 0), (w, 0.022, h), c, 0.014, 4, m)
        k.lathe([(0.013, h), (0.013, h + 0.022), (0.001, h + 0.023)], cap, 14, m)
        k.sheet(w * 1.35, h * 0.42, f"card:bath_{i}", m @ T((0, 0.0226, h * 0.25)))


@piece
def brush_cup(k):
    k.lathe([(0.03, 0), (0.034, 0.10), (0.032, 0.10), (0.028, 0.006), (0.001, 0.006)], "enamel#9fb7b0", 18, at(0, 0.05))
    for i, c in enumerate(("flat#d0483a", "flat#3b7fc0")):
        a = 0.6 + i * 2.3
        p, q = Vector((0, 0.05, 0.012)), Vector((0.035 * math.cos(a), 0.05 + 0.035 * math.sin(a), 0.185))
        k.rod(p, q, 0.0045, c, 7)
        k.box((-0.005, 0.002, 0), (0.005, 0.014, 0.026), WHITE, 0.001, 1, T(q - Vector((0, 0, 0.028))))
    k.box((0.06, 0.03, 0.0), (0.18, 0.062, 0.028), "flat#e9ecee", 0.01, 3)
    k.flat(0.1, 0.026, "card:toothpaste", at(0.12, 0.033, 0.028))


# Desk
@piece
def desk_black(k):
    desk(k, 1.75, BLACK)


@piece
def desk_oak(k):
    desk(k, 1.25, OAK)


def desk(k, w, top):
    k.box((-w / 2, 0, 0.715), (w / 2, 0.64, 0.745), top, 0.005, 3)
    for x in (-w / 2 + 0.05, w / 2 - 0.05):
        for y in (0.05, 0.57):
            k.box((x - 0.018, y - 0.018, 0.0), (x + 0.018, y + 0.018, 0.715), BLACK, 0.004)
        k.box((x - 0.018, 0.05, 0.03), (x + 0.018, 0.57, 0.066), BLACK, 0.004)
        k.box((x - 0.018, 0.05, 0.66), (x + 0.018, 0.57, 0.70), BLACK, 0.004)
    k.box((-w / 2 + 0.05, 0.035, 0.56), (w / 2 - 0.05, 0.065, 0.62), BLACK, 0.004)


def screen(k, card, w=0.6, h=0.345, glow=1.7, stand=True, m=None):
    """27 inch class, on its foot. The picture sits 0.2 mm in front of the panel."""
    z = 0.15 if stand else 0
    k.box((-w / 2, 0.10, z), (w / 2, 0.118, z + h), DARK, 0.005, 3, m)
    k.box((-w * 0.3, 0.07, z + h * 0.25), (w * 0.3, 0.102, z + h * 0.75), DARK, 0.014, 3, m)
    k.sheet(w - 0.014, h - 0.02, f"card:{card}!{glow}&small", (m or Matrix()) @ T((0, 0.1186, z + 0.013)))
    if stand:
        k.box((-0.028, 0.05, 0.01), (0.028, 0.075, z + h * 0.55), DARK, 0.007, 3, m)
        k.box((-0.13, 0.0, 0.0), (0.13, 0.19, 0.012), DARK, 0.005, 3, m)
        k.box((0.0 - 0.004, 0.1185, z + 0.004), (0.004, 0.119, z + 0.008), "flat#8fd0ff!1&small", 0, 1, m)


for name, card, w, h, glow in (("monitor_game", "screen_game", 0.62, 0.36, 1.5), ("monitor_code", "screen_code", 0.6, 0.345, 0.8), ("monitor_chat", "screen_chat", 0.6, 0.345, 0.9), ("monitor_cad", "screen_cad", 0.6, 0.345, 1.0)):
    PIECES[name] = (lambda c, w, h, g: lambda k: screen(k, c, w, h, g))(card, w, h, glow)


@piece
def monitor_off(k):
    screen(k, "screen_off", glow=0)


@piece
def keyboard(k):
    k.box((-0.22, 0, 0), (0.22, 0.135, 0.018), BLACK, 0.006, 3)
    r = random.Random(1)
    for j in range(5):
        x = -0.212
        while x < 0.205:
            w = 0.0165 if j or x < 0.15 else 0.03
            if j == 0 and abs(x + 0.02) < 0.05:
                w = 0.105
            w = min(w, 0.2125 - x)
            if w < 0.01:
                break
            y = 0.012 + j * 0.0235
            k.raw([(x, y, 0.018), (x + w, y, 0.018), (x + w, y + 0.021, 0.018), (x, y + 0.021, 0.018), (x + 0.0015, y + 0.002, 0.026), (x + w - 0.0015, y + 0.002, 0.026), (x + w - 0.0015, y + 0.018, 0.026), (x + 0.0015, y + 0.018, 0.026)],
                  [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], "flat#303236" if r.random() > 0.08 else "flat#8b3fd8!0.4&small")
            x += w + 0.0025


@piece
def mouse_mat(k):
    k.box((-0.14, 0, 0), (0.14, 0.24, 0.003), "cotton#1c1d22", 0.001, 1)
    k.cushion((-0.031, 0.06, 0.003), (0.031, 0.175, 0.040), "flat#232428", 0.3, 0, 1, (6, 8, 3), 0)
    k.tube([(0, 0.058, 0.012), (0.03, 0.0, 0.006), (0.0, -0.06, 0.006), (0.05, -0.14, 0.006)], 0.002, BLACK, 5, 4)
    k.box((-0.003, 0.075, 0.036), (0.003, 0.095, 0.0425), "flat#b04cff!0.8&small", 0.002)


@piece
def headset(k):
    """Hangs over the corner of a screen or lies on a desk."""
    arc = [(0.085 * math.cos(a), 0, 0.10 + 0.095 * math.sin(a)) for a in (math.pi * i / 8 for i in range(9))]
    k.tube(arc, 0.010, DARK, 8, 3)
    for s in (-1, 1):
        k.lathe([(0.018, 0), (0.044, 0.004), (0.046, 0.02), (0.044, 0.034), (0.026, 0.04), (0.022, 0.022), (0.001, 0.021)], DARK, 20, at(s * 0.108, 0, 0.08, ry=-90 * s))
    k.tube([(-0.108, 0.02, 0.06), (-0.10, 0.08, 0.03), (-0.07, 0.115, 0.02)], 0.004, DARK, 6, 4)
    k.tube([(0.108, 0, 0.036), (0.12, 0.03, 0.006), (0.22, 0.02, 0.005), (0.30, -0.08, 0.005)], 0.0025, BLACK, 5, 4)


@piece
def mic_arm(k):
    k.box((-0.025, 0.0, -0.05), (0.025, 0.05, 0.03), DARK, 0.005)
    for a, b in (((0, 0.025, 0.02), (0.06, 0.06, 0.36)), ((0.06, 0.06, 0.36), (0.14, 0.33, 0.28))):
        k.rod(a, b, 0.008, DARK, 8)
    k.lathe([(0.014, 0), (0.014, 0.02), (0.001, 0.021)], CHROME, 12, at(0.052, 0.06, 0.36, ry=90))
    k.lathe([(0.02, 0), (0.026, 0.01), (0.026, 0.10), (0.031, 0.105), (0.031, 0.155), (0.018, 0.172), (0.001, 0.175)], BLACK, 18, at(0.14, 0.33, 0.27, rx=-60))
    k.tube([(0.0, 0.03, 0.03), (0.045, 0.06, 0.2), (0.075, 0.075, 0.35), (0.14, 0.30, 0.255)], 0.003, BLACK, 5, 4)


@piece
def tower(k):
    """Glass side towards +x, front towards +y."""
    k.box((-0.105, 0.0, 0.015), (0.105, 0.42, 0.46), "flat#1a1b1e", 0.008, 3)
    k.box((0.104, 0.02, 0.04), (0.1065, 0.40, 0.44), "flat#0b0c10", 0.001, 1)
    for z in (0.11, 0.23, 0.35):
        k.lathe([(0.052, 0), (0.054, 0.002), (0.046, 0.002), (0.045, 0)], "flat#a050ff!1.4&small", 26, at(0, 0.4205, z, rx=-90))
        for i in range(7):
            k.sheet(0.02, 0.036, "flat#33353c", at(0, 0.4215, z) @ turn(0, i * 360 / 7, 0) @ T((0, 0, 0.007)))
    k.box((0.1065, 0.08, 0.17), (0.1075, 0.34, 0.20), "flat#4ad0ff!0.9&small", 0, 1)
    for x in (-0.08, 0.08):
        for y in (0.04, 0.38):
            k.rod((x, y, 0), (x, y, 0.016), 0.014, BLACK, 10)


@piece
def speaker(k):
    k.box((-0.05, 0, 0), (0.05, 0.11, 0.18), "walnut#3c2c22", 0.006, 3)
    for z, r in ((0.055, 0.038), (0.135, 0.021)):
        k.lathe([(r, 0.0), (r, 0.003), (r * 0.9, 0.004), (r * 0.35, -0.006), (0.001, -0.002)], "flat#1a1a1c", 20, at(0, 0.1105, z, rx=-90))


@piece
def power_strip(k):
    """Four things plugged in and the cables pushed under the desk."""
    k.box((-0.15, 0.0, 0.0), (0.15, 0.055, 0.032), WHITE, 0.006, 3)
    k.box((-0.142, 0.018, 0.032), (-0.12, 0.036, 0.038), "flat#ff4a2a!0.8&small", 0.002)
    ends = ((0.42, 0.02, 0.42), (0.55, 0.06, 0.02), (0.2, 0.02, 0.5), (-0.5, 0.04, 0.35))
    for i, e in enumerate(ends):
        x = -0.085 + i * 0.062
        k.box((x - 0.016, 0.012, 0.032), (x + 0.016, 0.044, 0.062), BLACK if i != 2 else WHITE, 0.005, 2)
        k.tube([(x, 0.028, 0.06), (x + 0.01, 0.06, 0.075), (x + 0.05, 0.13, 0.01), (e[0] * 0.5 + 0.08 * math.sin(i * 2), 0.10 + 0.04 * i, 0.006), (e[0], e[1] + 0.05, 0.01), e], 0.0035, BLACK if i != 2 else WHITE, 5, 4)
    k.tube([(-0.15, 0.027, 0.015), (-0.24, 0.05, 0.006), (-0.36, 0.02, 0.006), (-0.40, 0.006, 0.16), (-0.40, 0.012, 0.30)], 0.004, WHITE, 6, 4)


@piece
def phone_charger(k):
    """A wall plug at 0.32 m with its cable running up to a table at 0.5 m."""
    k.box((-0.02, 0.006, 0.30), (0.02, 0.045, 0.345), WHITE, 0.006, 3)
    k.tube([(0, 0.045, 0.32), (0, 0.10, 0.25), (0.05, 0.12, 0.08), (0.14, 0.09, 0.02), (0.2, 0.08, 0.12), (0.2, 0.1, 0.40), (0.19, 0.13, 0.508), (0.16, 0.19, 0.506), (0.13, 0.22, 0.506)], 0.0019, WHITE, 5, 5)


@piece
def outlet(k):
    k.box((-0.036, 0, 0.27), (0.036, 0.006, 0.385), WHITE, 0.003, 2)
    for z in (0.30, 0.355):
        k.box((-0.016, 0.004, z - 0.017), (0.016, 0.0075, z + 0.017), "flat#dcd9d0", 0.004, 2)
        for x, h in ((-0.006, 0.010), (0.006, 0.008)):
            k.box((x - 0.001, 0.0072, z - h / 2 + 0.003), (x + 0.001, 0.0078, z + h / 2 + 0.003), "flat#1b1b1b", 0, 1)


@piece
def switch(k):
    k.box((-0.036, 0, 1.09), (0.036, 0.006, 1.205), WHITE, 0.003, 2)
    k.box((-0.005, 0.004, 1.135), (0.005, 0.016, 1.158), WHITE, 0.002, 2)


@piece
def thermostat(k):
    k.box((-0.06, 0, 1.42), (0.06, 0.024, 1.52), WHITE, 0.008, 3)
    k.sheet(0.06, 0.036, "card:thermostat!0.25&small", at(0, 0.0246, 1.46))


@piece
def smoke_alarm(k):
    """Ceiling at z = 0."""
    k.lathe([(0.001, -0.036), (0.045, -0.034), (0.062, -0.020), (0.064, 0.0)], WHITE, 26)
    k.lathe([(0.001, -0.038), (0.004, -0.037), (0.004, -0.035)], "flat#30ff50!1.2&small", 8, T((0.03, 0, 0)))


@piece
def ceiling_dome(k):
    """Frosted dome in a metal ring, ceiling at z = 0."""
    k.lathe([(0.165, 0.0), (0.168, -0.012), (0.160, -0.022), (0.15, -0.022)][::-1], CHROME, 32)
    k.lathe([(0.001, -0.085), (0.05, -0.080), (0.10, -0.062), (0.138, -0.036), (0.152, -0.018)], "flat#f4efe2", 32)


@piece
def vent(k):
    """0.3 x 0.15, high on a wall."""
    k.box((-0.17, 0, -0.10), (0.17, 0.006, 0.10), WHITE, 0.003)
    for i in range(9):
        k.box((-0.145, 0.004, -0.076 + i * 0.018), (0.145, 0.014, -0.071 + i * 0.018), WHITE, 0.001, 1, None)
        k.box((-0.145, 0.0062, -0.069 + i * 0.018), (0.145, 0.0068, -0.060 + i * 0.018), "flat#26272a", 0, 1)


def door(k, w=0.99, h=2.08, plate_=None, colour="enamel#e6e3da", hardware=True):
    """A six panel leaf, hinge at x = 0, running to x = w, faces both ways."""
    k.box((0, -0.0225, 0.005), (w, 0.0225, h), colour, 0.002, 1)
    cols = ((0.115, w / 2 - 0.045), (w / 2 + 0.045, w - 0.115))
    for s in (1, -1):
        for x0, x1 in cols:
            for z0, z1 in ((0.23, 0.80), (0.95, 1.62), (1.74, 1.95)):
                y = s * 0.0225
                a, b = 0.012, 0.038
                v = [(x, y + s * dy, z) for dx, dy in ((0, 0.0), (a, 0.004), (a * 1.6, -0.0005), (b, 0.0055)) for x, z in ((x0 + dx, z0 + dx), (x1 - dx, z0 + dx), (x1 - dx, z1 - dx), (x0 + dx, z1 - dx))]
                f = [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for j in range(3) for i in range(4)] + [(12, 13, 14, 15)]
                k.raw(v, [g if s < 0 else g[::-1] for g in f], colour)
    if hardware:
        for s in (1, -1):
            m = at(w - 0.065, s * 0.0225, 0.96, rx=-90 * s)
            k.lathe([(0.030, 0), (0.029, 0.006), (0.012, 0.010), (0.011, 0.045)], CHROME, 20, m)
            k.box((-0.115 + w - 0.065, min(s * 0.055, s * 0.069), 0.949), (w - 0.053, max(s * 0.055, s * 0.069), 0.971), CHROME, 0.005, 3)
            k.lathe([(0.029, 0), (0.028, 0.012), (0.018, 0.018), (0.001, 0.0185)], CHROME, 20, at(w - 0.065, s * 0.0225, 1.12, rx=-90 * s))
        k.lathe([(0.009, 0), (0.008, 0.004), (0.004, 0.003), (0.001, 0.003)], CHROME, 12, at(w / 2, -0.0225, 1.53, rx=90))
    for z in (0.22, 1.05, 1.86):
        k.rod((0.0, -0.024, z), (0.0, -0.024, z + 0.09), 0.006, CHROME, 8)


@piece
def door_room(k):
    door(k)


@piece
def door_flat(k):
    door(k, 1.13, 2.14, colour="enamel#4a565a")


@piece
def door_steel(k):
    """The outside door of a passage: 1.3 m wide, grey, dented, with a push bar inside."""
    k.box((0, -0.0225, 0.01), (1.28, 0.0225, 2.27), "enamel#7d8583", 0.003, 2)
    k.box((0.98, -0.026, 1.25), (1.12, 0.026, 1.85), "flat#20262a", 0.004)
    k.box((0.02, 0.022, 0.02), (1.26, 0.0245, 0.27), "brushed#9b9c9a&0.25", 0.001, 1)
    k.box((1.17, 0.022, 0.88), (1.25, 0.03, 1.18), CHROME, 0.004)
    k.tube([(1.21, 0.028, 0.92), (1.21, 0.075, 0.95), (1.21, 0.075, 1.11), (1.21, 0.028, 1.14)], 0.009, CHROME, 8, 4)
    k.box((0.10, -0.075, 1.0), (1.18, -0.045, 1.05), CHROME, 0.008, 3)
    for x in (0.13, 1.15):
        k.box((x - 0.035, -0.075, 0.985), (x + 0.035, -0.022, 1.065), "flat#4a4d4e", 0.006)
    k.box((0.05, 0.022, 2.14), (0.42, 0.075, 2.22), "flat#8d8f8c", 0.006)
    k.tube([(0.36, 0.06, 2.22), (0.62, 0.20, 2.24), (0.75, 0.06, 2.29)], 0.009, "flat#8d8f8c", 6, 1)
    k.sheet(0.30, 0.20, "card:notice_door", at(0.62, 0.0232, 1.50, rz=0))


# Living room furniture
@piece
def tv_bench(k):
    k.box((-0.95, 0.02, 0.38), (0.95, 0.42, 0.41), WALNUT, 0.005, 3)
    k.box((-0.95, 0.02, 0.10), (0.95, 0.42, 0.125), WALNUT, 0.004)
    for x in (-0.95, -0.33, 0.31, 0.93):
        k.box((x, 0.02, 0.125), (x + 0.02, 0.42, 0.38), WALNUT, 0.002, 1)
    k.box((-0.93, 0.02, 0.12), (0.93, 0.03, 0.38), "walnut#3a281c", 0, 1)
    front(k, -0.94, -0.32, 0.125, 0.38, 0.40, WALNUT, "top")
    for x in (-0.85, 0.85):
        for y in (0.07, 0.36):
            k.rod((x, y, 0), (x, y, 0.1), 0.013, BLACK, 10, 0.017)


PIECES["tv"] = lambda k: tv(k, "card:tv_news!2.4&small")
PIECES["tv_dark"] = lambda k: tv(k, "card:screen_off")


def tv(k, picture):
    """55 inch on two feet. The picture: 1.21 x 0.68 m, lower edge 0.075 m up, 0.0825 m from the wall side."""
    k.box((-0.615, 0.055, 0.06), (0.615, 0.081, 0.765), "flat#121316", 0.004, 3)
    k.box((-0.3, 0.02, 0.10), (0.3, 0.058, 0.42), "flat#1a1b1e", 0.02, 3)
    k.sheet(1.21, 0.68, picture, at(0, 0.0825, 0.075))
    for x in (-0.45, 0.45):
        k.tube([(x, -0.06, 0.006), (x, 0.05, 0.07), (x, 0.20, 0.006)], 0.007, DARK, 6, 1)
    k.tube([(0.1, 0.03, 0.15), (0.2, 0.0, 0.02), (0.34, -0.03, -0.06), (0.30, -0.035, -0.32)], 0.004, BLACK, 5, 4)


@piece
def router(k):
    k.box((-0.11, 0.02, 0), (0.11, 0.16, 0.03), DARK, 0.008, 3)
    for x in (-0.09, 0.09):
        k.rod((x, 0.02, 0.02), (x * 1.15, 0.0, 0.19), 0.006, DARK, 8)
    for i in range(5):
        k.box((-0.05 + i * 0.02, 0.1602, 0.013), (-0.044 + i * 0.02, 0.1606, 0.017), "flat#40ff70!1.2&small", 0, 1)


@piece
def bedside_crate(k):
    """A fruit crate on end, 0.40 x 0.35, top at 0.50."""
    w = "plywood#a87f52"
    for z in (0.0, 0.485):
        k.box((-0.2, 0, z), (0.2, 0.35, z + 0.015), w, 0.003)
    for x in (-0.2, 0.185):
        for y0, y1 in ((0.0, 0.10), (0.125, 0.225), (0.25, 0.35)):
            k.box((x, y0, 0.0), (x + 0.015, y1, 0.5), w, 0.003)
    for z in (0.02, 0.145, 0.27, 0.395):
        k.box((-0.2, -0.002, z), (0.2, 0.010, z + 0.09), w, 0.003)
    k.box((-0.186, 0.01, 0.24), (0.186, 0.33, 0.252), w, 0.002)
    k.sheet(0.16, 0.10, "card:crate", at(-0.2004, 0.175, 0.3, rz=90))


@piece
def dining_table(k):
    k.box((-0.6, 0, 0.72), (0.6, 0.8, 0.75), OAK, 0.006, 3)
    for x in (-0.55, 0.55):
        for y in (0.05, 0.75):
            k.box((x - 0.025, y - 0.025, 0), (x + 0.025, y + 0.025, 0.72), OAK, 0.005)
    for y in (0.05, 0.75):
        k.box((-0.55, y - 0.01, 0.64), (0.55, y + 0.01, 0.72), OAK, 0.002)
    for x in (-0.55, 0.55):
        k.box((x - 0.01, 0.05, 0.64), (x + 0.01, 0.75, 0.72), OAK, 0.002)


@piece
def shelf_books(k):
    """0.8 x 1.8, five boards. The books stand separately."""
    for x in (-0.4, 0.38):
        k.box((x, 0, 0), (x + 0.02, 0.28, 1.8), OAK, 0.003)
    for z in (0.05, 0.42, 0.78, 1.14, 1.48, 1.78):
        k.box((-0.38, 0, z), (0.38, 0.275, z + 0.02), OAK, 0.002)
    k.box((-0.39, 0, 0.05), (0.39, 0.006, 1.79), "plywood#b89a72", 0, 1)


def books(k, seed, w=0.7, lean=True):
    r = random.Random(seed)
    x = -w / 2
    while x < w / 2 - 0.05:
        t, h, d = r.uniform(0.014, 0.05), r.uniform(0.19, 0.29), r.uniform(0.14, 0.21)
        i = r.randrange(24)
        m = at(x + t / 2, 0.02, 0)
        if lean and x > w / 2 - 0.16:
            m = at(x + 0.04, 0.02, 0.0, ry=-14)
        k.box((-t / 2, 0, 0), (t / 2, d, h), ["flat#7d2b2a", "flat#23415c", "flat#c7b48a", "flat#2f5a44", "flat#1f1f23", "flat#b56a2b", "flat#ddd8cc", "flat#54406a"][i % 8], 0.0015, 1, m)
        u, v = i % 8 / 8, i // 8 / 3
        k.raw([(t / 2, d + 0.0006, 0.004), (-t / 2, d + 0.0006, 0.004), (-t / 2, d + 0.0006, h - 0.004), (t / 2, d + 0.0006, h - 0.004)], [(0, 1, 2, 3)], "card:spines",
              [((u, v), (u + 1 / 8, v), (u + 1 / 8, v + 1 / 3), (u, v + 1 / 3))], m)
        x += t + r.uniform(0, 0.003)


PIECES["books_a"] = lambda k: books(k, 1)
PIECES["books_b"] = lambda k: books(k, 2, 0.5)
PIECES["books_c"] = lambda k: books(k, 5, 0.3)


@piece
def books_pile(k):
    r, z = random.Random(8), 0
    for i in range(5):
        t, w, d = r.uniform(0.018, 0.045), r.uniform(0.17, 0.21), r.uniform(0.23, 0.28)
        m = at(r.uniform(-.01, .01), r.uniform(-.01, .01), z, rz=r.uniform(-14, 14))
        c = ["flat#23415c", "flat#a33c2c", "flat#d9cfae", "flat#2f5a44", "flat#c98b2d"][i]
        k.box((-w / 2, 0, 0.002), (w / 2 - 0.003, d, t - 0.002), "paper#e9e3d3", 0.001, 1, m)
        k.box((-w / 2 - 0.002, -0.003, 0), (w / 2, d + 0.003, 0.0025), c, 0, 1, m)
        k.box((-w / 2 - 0.002, -0.003, t - 0.0025), (w / 2, d + 0.003, t), c, 0, 1, m)
        k.box((-w / 2 - 0.004, -0.003, 0), (-w / 2, d + 0.003, t), c, 0.001, 1, m)
        if i == 4:
            k.flat(w - 0.004, d, "card:textbook", m @ T((0, 0, t)))
        z += t


@piece
def book_open(k):
    k.sharp = 80
    for s in (-1, 1):
        n = 8
        v = [(s * (0.004 + 0.155 * i / n), y, 0.004 + 0.018 * math.sin(math.pi * min(1, i / n * 1.25 + 0.08)) * (1 - 0.4 * i / n)) for i in range(n + 1) for y in (0, 0.23)]
        f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]
        u = [tuple((0.5 + s * a / n * 0.5, b) for a, b in ((i, 0), (i, 1), (i + 1, 1), (i + 1, 0))) for i in range(n)]
        if s > 0:
            f, u = [g[::-1] for g in f], [g[::-1] for g in u]
        k.raw([(-x, 0.23 - y, z) for x, y, z in v], f, "card:pages", u)
    k.box((-0.165, -0.004, 0), (0.165, 0.234, 0.003), "flat#23415c", 0, 1)


for name, w, h in (("poster_concert", 0.5, 0.75), ("poster_space", 0.55, 0.78), ("poster_river", 0.6, 0.42), ("poster_film", 0.5, 0.75), ("poster_circuit", 0.6, 0.42), ("poster_plants", 0.42, 0.6), ("poster_lift", 0.5, 0.7), ("calendar", 0.3, 0.46)):
    def paper(k, name=name, w=w, h=h):
        k.sharp = 80
        k.sheet(w, h, f"card:{name}", None, 0.003, 6, 0.018)
        for x in (-w / 2 + 0.012, w / 2 - 0.012):
            k.lathe([(0.0055, 0.0), (0.005, 0.004), (0.001, 0.0045)], "flat#c0392b", 10, at(x, 0.002, h - 0.014, rx=-90))
    PIECES[name] = paper


@piece
def photos_wall(k):
    """A string of small photographs on clips."""
    r = random.Random(4)
    k.tube([(-0.55, 0.008, 0.06), (0, 0.008, 0.0), (0.55, 0.008, 0.06)], 0.0014, "flat#8a7a60", 4, 6)
    for i in range(8):
        x = -0.47 + i * 0.134
        z = 0.06 * (x / 0.55) ** 2
        k.sheet(0.088, 0.107, f"card:photo_{i}", at(x, 0.006, z - 0.112, ry=r.uniform(-5, 5)), 0.003, 2)
        k.box((x - 0.004, 0.004, z - 0.022), (x + 0.004, 0.015, z + 0.012), OAK, 0.0015, 1)


NOTES = (("note_0", 0.076, 0.076, -0.12, 1.45), ("note_1", 0.076, 0.076, -0.03, 1.50), ("note_2", 0.076, 0.076, 0.24, 1.42), ("bill", 0.16, 0.21, 0.10, 1.36), ("photo_2", 0.088, 0.107, 0.27, 1.55), ("menu", 0.12, 0.24, -0.22, 0.86), ("exam", 0.18, 0.23, 0.08, 0.80), ("photo_5", 0.088, 0.107, -0.06, 0.66))


def fridge_papers(k, rows):
    r = random.Random(6)
    for i, (n, w, h, x, z) in enumerate(rows):
        k.sheet(w, h, f"card:{n}", at(x, 0.001, z, ry=r.uniform(-6, 6)), 0.002, 3, 0.012)
        k.lathe([(0.011, 0), (0.010, 0.006), (0.001, 0.0065)], ["flat#c0392b", "flat#2f6db0", "flat#d8b13a", "flat#2f8a4c"][i % 4], 12, at(x, 0.003, z + h - 0.012, rx=-90))


PIECES["fridge_papers"] = lambda k: fridge_papers(k, NOTES)
PIECES["fridge_papers_top"] = lambda k: fridge_papers(k, NOTES[:5])
PIECES["fridge_papers_low"] = lambda k: fridge_papers(k, NOTES[5:])


@piece
def whiteboard(k):
    k.box((-0.6, 0, 1.0), (0.6, 0.016, 1.8), "brushed#b9bbba&0.25", 0.004)
    k.sheet(1.165, 0.765, "card:whiteboard", at(0, 0.0166, 1.0175))
    k.box((-0.3, 0.01, 0.972), (0.3, 0.075, 0.985), "brushed#b9bbba&0.25", 0.003)
    for i, c in enumerate(("flat#2447a8", "flat#c5302c", "flat#2e7a44")):
        k.rod((-0.2 + i * 0.15, 0.045, 0.993), (-0.08 + i * 0.15, 0.05, 0.993), 0.008, c, 8)


@piece
def rug(k):
    k.box((-0.8, -1.15, 0), (0.8, 1.15, 0.008), "teddy#8a8273", 0.003, 1)
    k.flat(1.6, 2.3, "card:rug", at(0, -1.15, 0.0076), 4)
    for s in (-1, 1):
        for i in range(48):
            x = -0.79 + i * 0.0336
            k.raw([(x, s * 1.15, 0.006), (x + 0.012, s * 1.15, 0.006), (x + 0.009 + 0.008 * math.sin(i * 3), s * 1.215, 0.002)], [(0, 1, 2) if s > 0 else (0, 2, 1)][:1], "teddy#cfc6b2")


@piece
def doormat(k):
    k.box((-0.38, 0, 0), (0.38, 0.46, 0.012), "teddy#6a5236", 0.004)
    k.flat(0.72, 0.42, "card:doormat", at(0, 0.02, 0.0125))


for i, edge in enumerate(("#3a3936", "#48534d", "#552d25", "#2d363e")):
    def other_mat(k, i=i, edge=edge):
        k.box((-0.38, 0, 0), (0.38, 0.46, 0.010), f"teddy{edge}", 0.004)
        k.flat(0.72, 0.42, f"card:doormat_{i + 1}", at(0, 0.02, 0.0105))
    PIECES[f"doormat_{i + 1}"] = other_mat


@piece
def bath_mat(k):
    k.sharp = 80
    v, f = grid(0.8, 0.5, 0.05)
    k.raw([(x, y + 0.27, 0.014 + 0.012 * max(0, math.sin(x * 9 + y * 5)) ** 4) for x, y, _ in v], f, "teddy#ffffff*")
    k.box((-0.4, 0.02, 0), (0.4, 0.52, 0.013), "teddy#ffffff*", 0.006)


@piece
def bulb_string(k):
    """2 m of warm lights sagging between two pins at z = 0."""
    n = 14
    p = [(-1 + 2 * i / n, 0.02 + 0.006 * math.sin(i * 2.1), -0.13 * (1 - (2 * i / n - 1) ** 2) + 0.008 * math.sin(i * 1.7)) for i in range(n + 1)]
    k.tube(p, 0.0016, "flat#24382a", 4, 2)
    for i, (x, y, z) in enumerate(p[:-1]):
        x += 1 / n
        m = at(x, y + 0.004, z - 0.006 + (p[i + 1][2] - z) / 2, rx=180 + 20 * math.sin(i * 4), ry=25 * math.sin(i * 5))
        k.lathe([(0.0035, 0.0), (0.004, 0.010)], "flat#24382a", 6, m)
        k.lathe([(0.0042, 0.010), (0.0058, 0.018), (0.004, 0.030), (0.0008, 0.034)], "flat#ffb45a!9&small", 7, m)


@piece
def tree_small(k):
    """A plastic Christmas tree, 1.25 m, with a stand and too many baubles."""
    r = random.Random(12)
    k.rod((0, 0, 0.05), (0, 0, 1.22), 0.013, "flat#3a4a30", 8)
    for i in range(3):
        a = i * 2.094
        k.rod((0, 0, 0.08), (0.17 * math.cos(a), 0.17 * math.sin(a), 0.004), 0.008, "flat#3a4a30", 6)
    for j in range(11):
        z = 0.2 + j * 0.098
        L = 0.42 * (1 - j / 11.5) + 0.03
        n = max(5, 12 - j // 2)
        for i in range(n):
            a = math.tau * i / n + j * 0.55 + r.uniform(-.1, .1)
            tip = 0.10 * L / 0.4 + r.uniform(-0.02, 0.02)
            d, s = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
            for tilt in (-0.5, 0.5):
                w = L * 0.30
                e = s * w * math.cos(tilt) + Vector((0, 0, w * math.sin(tilt)))
                o = Vector((0, 0, z))
                q = [o - e * 0.4, o + e * 0.4, o + d * L + Vector((0, 0, tip)) + e * 0.5, o + d * L + Vector((0, 0, tip)) - e * 0.5]
                k.raw(q, [(0, 1, 2, 3)], "card:fir", [((0, 0), (1, 0), (1, 1), (0, 1))])
            if r.random() < 0.38:
                c = Vector((0, 0, z)) + d * (L * 0.92) + Vector((0, 0, tip - 0.035))
                k.lathe([(0.001, -0.022), (0.013, -0.017), (0.021, -0.003), (0.018, 0.012), (0.006, 0.021), (0.004, 0.027)], r.choice(["enamel#b3242a", "enamel#c9a03a", "enamel#2f6a8a", "enamel#d9d9d6"]), 12, T(c))
            if r.random() < 0.55:
                c = Vector((0, 0, z)) + d * (L * r.uniform(0.6, 1)) + Vector((0, 0, tip * 0.7))
                k.lathe([(0.001, -0.008), (0.005, 0), (0.001, 0.008)], r.choice(["flat#ffb45a!7&small", "flat#ff4a3a!4&small", "flat#4a9aff!4&small"]), 6, T(c))


# Laundry room
@piece
def washer(k):
    """Front loader, 0.68 wide."""
    k.box((-0.34, 0, 0.02), (0.34, 0.70, 0.96), ENAMEL, 0.012, 3)
    k.box((-0.335, 0.695, 0.80), (0.335, 0.712, 0.95), "flat#3a3f46", 0.006)
    k.sheet(0.62, 0.12, "card:washer_panel!0.4", at(0, 0.7128, 0.815))
    k.lathe([(0.235, 0), (0.235, 0.014), (0.205, 0.034), (0.175, 0.028), (0.165, 0.006)], CHROME, 34, at(0, 0.70, 0.45, rx=-90))
    k.lathe([(0.168, 0.012), (0.10, -0.03), (0.001, -0.045)], "flat#1b2226", 26, at(0, 0.70, 0.45, rx=-90))
    k.box((0.19, 0.72, 0.42), (0.245, 0.745, 0.48), DARK, 0.008)
    k.box((-0.30, 0.698, 0.06), (0.30, 0.704, 0.14), "flat#d5d3cb", 0.004)


PIECES["dryer"] = lambda k: dryer(k, False)
PIECES["dryer_on"] = lambda k: dryer(k, True)


def dryer(k, on):
    """The drum is open to the room. The running one counts down."""
    k.box((-0.34, 0, 0.02), (0.34, 0.72, 0.98), ENAMEL, 0.012, 3)
    k.box((-0.335, 0.715, 0.82), (0.335, 0.732, 0.97), "flat#3a3f46", 0.006)
    k.sheet(0.62, 0.12, "card:dryer_panel!0.4" if on else "card:dryer_idle!0.15", at(0, 0.7328, 0.835))
    k.lathe([(0.24, 0), (0.24, 0.016), (0.21, 0.03), (0.185, 0.02), (0.182, -0.25), (0.001, -0.25)], "brushed#a9abaa&0.3", 34, at(0, 0.72, 0.46, rx=-90), caps=False)
    r = random.Random(5)
    for i in range(6 if on else 0):
        a, q = r.uniform(0, 6.28), r.uniform(0.02, 0.11)
        k.cushion((-0.07, -0.05, -0.05), (0.07, 0.05, 0.05), ["cotton#c9c4b8", "denim#4a6486", "terry#b8803a", "cotton#8b2f33"][i % 4], 0.8, 0, i, (5, 5, 4), 0.02, m=at(q * math.cos(a), 0.58, 0.43 + q * math.sin(a) * 0.7, r.uniform(0, 360), r.uniform(0, 90)))


@piece
def fold_table(k):
    k.box((-0.8, 0, 0.86), (0.8, 0.7, 0.90), "enamel#d9d6cc", 0.008, 3)
    for x in (-0.74, 0.74):
        for y in (0.06, 0.64):
            k.rod((x, y, 0), (x, y, 0.86), 0.019, CHROME, 12)
        k.rod((x, 0.06, 0.2), (x, 0.64, 0.2), 0.012, CHROME, 8)


@piece
def detergent(k):
    k.box((-0.10, 0, 0), (0.10, 0.11, 0.24), "flat#c25a20", 0.025, 4)
    k.lathe([(0.032, 0.235), (0.031, 0.285), (0.027, 0.29), (0.001, 0.29)], "flat#2a5fa0", 18, at(-0.045, 0.055))
    k.tube([(0.02, 0.055, 0.235), (0.05, 0.055, 0.262), (0.088, 0.055, 0.20), (0.092, 0.055, 0.12)], 0.013, "flat#c25a20", 8, 4)
    k.sheet(0.15, 0.13, "card:detergent", at(0, 0.1106, 0.05))


@piece
def folded_stack(k):
    k.sharp = 70
    z = 0
    for i, c in enumerate(("terry#8fa3a0", "cotton#d6d1c5", "cotton#5a3f4d", "denim#4a6486", "terry#c9b48a")):
        t = 0.034 if c[0] != "c" else 0.022
        k.cushion((-0.15 + 0.006 * i, 0.02, z), (0.15 - 0.004 * i, 0.26 + 0.006 * (i % 2), z + t + 0.006), c, 0.5, 0.002, i, (9, 7, 2), 0.003)
        z += t


@piece
def vending(k):
    """Drinks, 0.92 wide, lit."""
    k.box((-0.46, 0, 0.04), (0.46, 0.76, 1.83), "enamel#8e2426", 0.02, 4)
    k.box((-0.42, 0.0, 0.0), (0.42, 0.70, 0.05), BLACK, 0, 1)
    k.sheet(0.62, 1.62, "card:vending!1.6&lamps", at(-0.12, 0.7612, 0.17))
    k.box((0.22, 0.755, 0.75), (0.42, 0.775, 1.55), "flat#2a2c30", 0.008)
    k.sheet(0.17, 0.36, "card:vending_keys!0.5&lamps", at(0.32, 0.7757, 1.12))
    k.box((-0.38, 0.755, 0.20), (0.14, 0.77, 0.34), "flat#17181a", 0.01)


@piece
def notice_board(k):
    """1.2 x 0.9 cork with what ten people have pinned over each other."""
    k.box((-0.62, 0, 1.08), (0.62, 0.02, 2.02), OAK, 0.004)
    k.box((-0.59, 0.018, 1.11), (0.59, 0.021, 1.99), "cardboard#b98f5e", 0, 1)
    r = random.Random(9)
    for i, (n, w, h, x, z) in enumerate((("notice_0", 0.21, 0.28, -0.42, 1.62), ("notice_1", 0.21, 0.28, -0.17, 1.58), ("notice_2", 0.28, 0.21, 0.12, 1.70), ("notice_3", 0.21, 0.28, 0.42, 1.60), ("notice_4", 0.21, 0.28, -0.35, 1.22), ("notice_5", 0.21, 0.28, -0.08, 1.18), ("notice_door", 0.28, 0.19, 0.20, 1.30), ("note_1", 0.076, 0.076, 0.45, 1.42), ("note_0", 0.076, 0.076, 0.02, 1.52), ("menu", 0.12, 0.24, 0.47, 1.14))):
        k.sheet(w, h, f"card:{n}", at(x, 0.0215 + 0.0008 * i, z, ry=r.uniform(-4, 4)), 0.002, 4, 0.016)
        k.lathe([(0.005, 0), (0.0045, 0.008), (0.001, 0.009)], ["flat#c0392b", "flat#2f6db0", "flat#d8b13a"][i % 3], 8, at(x, 0.024 + 0.0008 * i, z + h - 0.012, rx=-90))


@piece
def notice_single(k):
    k.sheet(0.21, 0.28, "card:notice_2", at(0, 0.001, 1.35, ry=2), 0.002, 4, 0.014)
    for x in (-0.08, 0.08):
        k.sheet(0.05, 0.02, "flat#d9d2b0", at(x, 0.0045, 1.62, ry=8))


for i in range(8):
    def number_plate(k, i=i):
        k.box((-0.055, 0, 1.52), (0.055, 0.006, 1.61), "flat#33363a", 0.002)
        k.sheet(0.104, 0.082, f"card:door_{i}", at(0, 0.0066, 1.524))
    PIECES[f"plate_{i}"] = number_plate


@piece
def laptop(k):
    """13 inch, open. Facing +y means the person sits there."""
    body = "brushed#9c9ea0&0.2"
    k.box((-0.152, 0.0, 0.0), (0.152, 0.212, 0.014), body, 0.005, 3)
    k.box((-0.135, 0.028, 0.0135), (0.135, 0.128, 0.0146), "flat#26272a", 0.001, 1)
    for j in range(5):
        for i in range(13):
            x = -0.131 + i * 0.0202
            k.box((x, 0.031 + j * 0.0192, 0.0145), (x + 0.0172, 0.0465 + j * 0.0192, 0.0158), "flat#1a1b1e", 0.0, 1)
    k.box((-0.05, 0.138, 0.0138), (0.05, 0.200, 0.0146), "brushed#8d8f91&0.2", 0.001, 1)
    m = at(0, 0.004, 0.012, rx=17)
    k.box((-0.152, -0.007, 0.0), (0.152, 0.0, 0.205), body, 0.004, 3, m)
    k.sheet(0.292, 0.186, "card:screen_code!0.5&small", m @ T((0, 0.0006, 0.011)))


def framed(k, card, w, h, z):
    mat = "walnut#4a3527"
    for a, b in (((-w / 2 - 0.025, 0, z - 0.025), (w / 2 + 0.025, 0.022, z)), ((-w / 2 - 0.025, 0, z + h), (w / 2 + 0.025, 0.022, z + h + 0.025)), ((-w / 2 - 0.025, 0, z), (-w / 2, 0.022, z + h)), ((w / 2, 0, z), (w / 2 + 0.025, 0.022, z + h))):
        k.box(a, b, mat, 0.003)
    k.box((-w / 2, 0, z), (w / 2, 0.008, z + h), "paper#efece2", 0, 1)
    q = 0.05
    k.sheet(w - 2 * q, h - 2 * q, f"card:{card}", at(0, 0.0085, z + q))


PIECES["framed_river"] = lambda k: framed(k, "poster_river", 0.72, 0.52, 1.38)
PIECES["framed_plants"] = lambda k: framed(k, "poster_plants", 0.46, 0.62, 1.3)
PIECES["framed_space"] = lambda k: framed(k, "poster_space", 0.46, 0.62, 1.3)
