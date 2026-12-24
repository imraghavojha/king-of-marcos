"""The car park under the wing that came down: a wooden house in pieces, and what people dropped. Everything lies with its underside at z = 0."""
from kit import *
from soft import BLACK, CHROME

PIECES = {}
PINE, PINE_IN, OSB = "plywood#b08a5c", "plywood#d8b887", "plywood#a8804e"


def piece(f):
    PIECES[f.__name__] = f
    return f


def beam(k, r, L, w, h, m, broken=(True, True), mat=PINE):
    """A sawn timber along x. A broken end is a bundle of long splinters, bright inside."""
    n = 6
    rows = []
    for j in range(5):
        x = -L / 2 + L * j / 4
        rows.append([(x, y * w / 2, z * h / 2) for y, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    v = [p for row in rows for p in row]
    f = [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for j in range(4) for i in range(4)]
    k.raw(v, f + [(3, 2, 1, 0), (16, 17, 18, 19)], mat, None, m)
    for e, bad in zip((-1, 1), broken):
        if not bad:
            continue
        for i in range(n + 4):
            y, z = r.uniform(-0.42, 0.42) * w, r.uniform(-0.42, 0.42) * h
            a, b, q = r.uniform(0.012, 0.022), r.uniform(0.010, 0.02), r.uniform(0.06, 0.34)
            x = e * (L / 2 - 0.02)
            tip = (x + e * q, y + r.uniform(-.02, .02), z + r.uniform(-.02, .02))
            k.raw([(x, y - a, z - b), (x, y + a, z - b), (x, y + a, z + b), (x, y - a, z + b), tip], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], PINE_IN if i % 3 else mat, None, m)


def nail(k, r, m, L=0.075):
    bend = r.uniform(-0.02, 0.02)
    k.tube([(0, 0, 0), (bend * 0.3, 0, L * 0.5), (bend, r.uniform(-.01, .01), L)], 0.0018, "brushed#6f5a48&0.4", 4, 2, m)


def lie(k, first=0):
    """Sets everything made since `first` down on the ground."""
    low = min(p.z for p in k.pos[first:])
    for i in range(first, len(k.pos)):
        k.pos[i].z -= low


@piece
def rubble_timber(k):
    """Broken joists and studs thrown over each other, 2.6 x 1.7 m, 0.5 m high."""
    r = random.Random(4)
    for i, (x, y, z, t, tilt, L, w, h) in enumerate(((0, 0.1, 0.10, 8, 2, 2.4, 0.045, 0.19), (0.2, -0.35, 0.09, -14, -1, 1.9, 0.045, 0.14), (-0.3, 0.4, 0.27, 31, 7, 1.7, 0.045, 0.14), (0.45, 0.2, 0.30, -52, -9, 1.5, 0.045, 0.09), (-0.5, -0.3, 0.22, 74, 6, 1.2, 0.045, 0.09), (0.1, 0.5, 0.05, 3, 0, 1.1, 0.09, 0.045), (-0.8, 0.1, 0.06, -35, 3, 0.8, 0.09, 0.045), (0.8, -0.1, 0.16, 20, 12, 0.9, 0.045, 0.09))):
        m = at(x, y, z, t, r.uniform(-12, 12), tilt)
        beam(k, r, L, w, h, m, (r.random() < 0.8, r.random() < 0.8))
        for _ in range(3):
            nail(k, r, m @ at(r.uniform(-L / 2.3, L / 2.3), r.uniform(-.01, .01), h / 2, 0, r.uniform(-25, 25), r.uniform(-25, 25)))
    for i in range(22):  # splinters round about
        a, q = r.uniform(0, 6.28), r.uniform(0.4, 1.3)
        L = r.uniform(0.06, 0.3)
        k.box((-L / 2, -0.008, 0), (L / 2, 0.008, 0.009), PINE_IN if i % 2 else PINE, 0, 1, at(q * math.cos(a), q * 0.62 * math.sin(a), 0.001, r.uniform(0, 360)))
    lie(k)


@piece
def rubble_joist(k):
    """One long joist with a joist hanger and a scrap of floor still nailed to it, 2.5 m."""
    r = random.Random(7)
    m = at(0, 0, 0.0, 0, 90)
    beam(k, r, 2.3, 0.045, 0.24, m, (True, True))
    k.raw([(-0.75, -0.30, 0.024), (-0.12, -0.34, 0.024), (0.05, -0.10, 0.024), (-0.02, 0.22, 0.024), (-0.45, 0.30, 0.024), (-0.82, 0.12, 0.024)] + [(-0.75, -0.30, 0.042), (-0.12, -0.34, 0.042), (0.05, -0.10, 0.042), (-0.02, 0.22, 0.042), (-0.45, 0.30, 0.042), (-0.82, 0.12, 0.042)],
          [(5, 4, 3, 2, 1, 0), (6, 7, 8, 9, 10, 11)] + [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in range(6)], OSB)
    for x in (-0.62, -0.4, -0.2):
        nail(k, r, at(x, 0.02, 0.04, 0, r.uniform(-20, 20), r.uniform(-20, 20)), 0.05)
    k.box((0.92, -0.125, -0.028), (1.0, 0.125, -0.0235), "brushed#8d9294&0.6", 0.001, 1)
    lie(k)


@piece
def rubble_shingles(k):
    """A heap of roof shingles, some still in a strip, 1.7 x 1.3 m, 0.28 m high."""
    r = random.Random(9)
    tones = ("granite#5f5750", "granite#6d645b", "granite#524b46", "granite#776c60")
    for i in range(74):
        q, a = abs(r.gauss(0, 0.36)), r.uniform(0, 6.28)
        x, y = q * 1.25 * math.cos(a), q * 0.95 * math.sin(a)
        z = max(0.004, 0.25 * (1 - q / 0.75)) * r.uniform(0.5, 1) if q < 0.75 else 0.004
        w, h = (0.92, 0.32) if i % 9 == 0 else (r.uniform(0.16, 0.36), r.uniform(0.14, 0.33))
        c = r.uniform(-.03, .03)
        v = [(-w / 2, -h / 2, c), (w / 2, -h / 2 + r.uniform(0, .05), -c), (w / 2 - r.uniform(0, .07), h / 2, c), (-w / 2 + r.uniform(0, .05), h / 2 - r.uniform(0, .05), 0)]
        k.raw(v + [(p[0], p[1], p[2] + 0.005) for p in v], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], tones[i % 4], None, at(x, y, z + 0.04, r.uniform(0, 360), r.uniform(-16, 16) if q < 0.75 else r.uniform(-2, 2), r.uniform(-16, 16) if q < 0.75 else r.uniform(-2, 2)))
    for t, L in ((25, 0.9), (-40, 0.7)):
        beam(k, r, L, 0.3, 0.012, at(r.uniform(-.2, .2), r.uniform(-.2, .2), 0.10, t, 5, 6), (True, True), OSB)
    lie(k)


@piece
def rubble_drywall(k):
    """Torn gypsum boards: white core, grey paper back, one with its paint and a socket, 2.0 x 1.4 m."""
    r = random.Random(11)

    def board(pts, m, face, seed):
        q = random.Random(seed)
        # A torn edge: points along every side, pushed in
        ring = []
        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
            n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 0.07))
            for i in range(n):
                t = i / n
                nx, ny = -(y1 - y0), x1 - x0
                L = math.hypot(nx, ny)
                d = q.uniform(0, 0.03) if i else 0
                ring.append((x0 + (x1 - x0) * t + nx / L * d, y0 + (y1 - y0) * t + ny / L * d))
        n = len(ring)
        k.raw([(x, y, 0.0) for x, y in ring], [tuple(range(n))[::-1]], "paper#8f8a80", None, m)
        k.raw([(x, y, 0.013) for x, y in ring], [tuple(range(n))], face, None, m)
        k.raw([(x, y, 0.0) for x, y in ring] + [(x, y, 0.013) for x, y in ring], [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], "cardboard#e6e2d8", None, m)
        for i in range(0, n, 3):  # paper hanging over the break
            x, y = ring[i]
            cx, cy = sum(p[0] for p in ring) / n, sum(p[1] for p in ring) / n
            ux, uy = x - cx, y - cy
            L = math.hypot(ux, uy)
            ux, uy, w, e = ux / L, uy / L, q.uniform(0.02, 0.05), q.uniform(0.03, 0.09)
            k.raw([(x - uy * w, y + ux * w, 0.0135), (x + uy * w, y - ux * w, 0.0135), (x + ux * e, y + uy * e, q.uniform(-0.012, 0.03))], [(0, 1, 2), (2, 1, 0)], "paper#d6cfbf", None, m)
    board([(-0.8, -0.5), (0.5, -0.6), (0.7, 0.1), (0.1, 0.5), (-0.7, 0.35)], at(-0.1, 0, 0.0, 6), "wallpaint#cdc5b4", 1)
    board([(-0.45, -0.3), (0.4, -0.35), (0.5, 0.25), (-0.2, 0.4)], at(0.45, 0.25, 0.10, 40, 9, -7), "wallpaint#3d5f66", 2)
    board([(-0.3, -0.2), (0.35, -0.15), (0.2, 0.3), (-0.25, 0.2)], at(-0.75, -0.25, 0.07, -70, -8, 10), "cardboard#e6e2d8", 3)
    board([(-0.2, -0.15), (0.2, -0.12), (0.1, 0.18)], at(0.75, -0.45, 0.0, 120), "wallpaint#cdc5b4", 4)
    k.box((-0.036, -0.058, 0.013), (0.036, 0.058, 0.018), "enamel#dcd7ca", 0.003, 2, at(-0.45, 0.05, 0.0, 6))
    k.tube([(-0.45, 0.02, 0.018), (-0.36, -0.12, 0.05), (-0.15, -0.2, 0.02), (0.1, -0.35, 0.02)], 0.005, "flat#d9c23a", 6, 5)
    for _ in range(60):
        x, y, s = r.gauss(0, 0.5), r.gauss(0, 0.36), r.uniform(0.008, 0.035)
        k.raw([(-s, -s, 0), (s, -s * .7, 0), (s * .6, s, 0.012), (-s * .8, s * .8, 0.010)], [(0, 1, 2, 3)], "cardboard#e6e2d8", None, at(x, y, 0.002, r.uniform(0, 360)))
    lie(k)


@piece
def rubble_insulation(k):
    """Batts of glass wool with paper on one side, wet and torn, 1.3 x 0.8 m."""
    for i, (x, y, z, t, w, d) in enumerate(((0, 0, 0, 12, 0.95, 0.38), (0.35, 0.2, 0.05, 66, 0.6, 0.36), (-0.4, 0.16, 0.02, -30, 0.45, 0.3))):
        m = at(x, y, z, t, 0, (0, 9, -6)[i])
        k.cushion((-w / 2, -d / 2, 0.0), (w / 2, d / 2, 0.11), "teddy#c79a8c" if i != 1 else "teddy#cfa79a", 0.7, 0.12, i, (12, 7, 3), 0.045, None, m)
        k.raw([(-w / 2 + 0.03, -d / 2 + 0.02, 0.115), (w / 2 - 0.10, -d / 2 + 0.03, 0.13), (w / 2 - 0.2, d / 2 - 0.05, 0.12), (-w / 2 + 0.05, d / 2 - 0.02, 0.13)], [(0, 1, 2, 3), (3, 2, 1, 0)], "paper#a5865c", None, m)
    r = random.Random(3)
    for i in range(9):
        x, y, s = r.gauss(0, 0.45), r.gauss(0, 0.32), r.uniform(0.03, 0.08)
        k.cushion((x - s, y - s, 0), (x + s, y + s, s * 0.8), "teddy#c79a8c", 0.9, 0, i, (4, 4, 3), 0.03)
    lie(k)


def case(k, w, d, h, shell, m=None):
    """Half of a hard suitcase, lying: the open side up, ribs outside."""
    m = m or Matrix()
    k.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 0.006), shell, 0, 1, m)
    for a, b in (((-w / 2, -d / 2, 0), (-w / 2 + 0.006, d / 2, h)), ((w / 2 - 0.006, -d / 2, 0), (w / 2, d / 2, h)), ((-w / 2, -d / 2, 0), (w / 2, -d / 2 + 0.006, h)), ((-w / 2, d / 2 - 0.006, 0), (w / 2, d / 2, h))):
        k.box(a, b, shell, 0.002, 1, m)


def wheels(k, w, x, z, m=None):
    for s in (-1, 1):
        for y in (0.04, w):
            k.lathe([(0.0, -0.012), (0.024, -0.012), (0.024, 0.012), (0.0, 0.012)], BLACK, 12, (m or Matrix()) @ at(x + 0.02, s * 0.17, y, rx=90), caps=False)


@piece
def suitcase_modern(k):
    """A cabin case with ribs, lying on its back, the handle still out. 0.55 x 0.38 x 0.23 m."""
    c = "enamel#ffffff*"
    k.box((-0.275, -0.19, 0.02), (0.275, 0.19, 0.225), c, 0.035, 4)
    for i in range(7):
        y = -0.15 + i * 0.05
        k.box((-0.262, y - 0.012, 0.222), (0.262, y + 0.012, 0.231), c, 0.004, 1)
    k.box((-0.277, -0.192, 0.118), (0.277, 0.192, 0.126), BLACK, 0.002, 1)
    for s in (-1, 1):
        k.rod((-0.27, s * 0.075, 0.04), (-0.62, s * 0.075, 0.04), 0.007, CHROME, 8)
        for z in (0.05, 0.19):
            k.lathe([(0.0, -0.011), (0.025, -0.011), (0.025, 0.011), (0.0, 0.011)], BLACK, 12, at(0.295, s * 0.15, z, rx=90), caps=False)
            k.box((0.268, s * 0.15 - 0.016, z - 0.016), (0.292, s * 0.15 + 0.016, z + 0.016), BLACK, 0.003, 1)
    k.box((-0.645, -0.09, 0.028), (-0.615, 0.09, 0.052), BLACK, 0.008, 2)
    k.box((-0.05, 0.188, 0.10), (0.05, 0.200, 0.145), "brushed#8d9294&0.5", 0.004, 1)


@piece
def suitcase_burst(k):
    """The large one, burst open: clothes over the edge, a shoe, a wash bag, a stuffed rabbit. 1.7 x 1.3 m."""
    r = random.Random(5)
    c = "enamel#ffffff*"
    case(k, 0.72, 0.48, 0.14, c)
    lid = at(0, 0.25, 0.01, 0, -148) @ at(0, -0.24, 0)
    case(k, 0.72, 0.48, 0.12, c, at(0.04, 0.53, 0.02, 4, -6))
    k.box((-0.33, 0.30, 0.03), (0.38, 0.74, 0.034), "poplin#6a6458", 0, 1, at(0, 0, 0.0, 4, -4))
    cloths = ("cotton#8f3f38", "denim#3d4c63", "poplin#d6d0c0", "fleece#5c6b52", "cotton#c9a35a", "poplin#7d8f9c", "fleece#4a4048")
    for i, (x, y, z, w, d, h, t) in enumerate(((-0.16, -0.05, 0.02, 0.34, 0.34, 0.15, 5), (0.18, 0.03, 0.02, 0.32, 0.36, 0.13, -12), (0.02, -0.2, 0.08, 0.5, 0.26, 0.10, 18), (0.4, -0.32, 0.0, 0.46, 0.3, 0.07, 36), (-0.42, -0.34, 0.0, 0.42, 0.34, 0.06, -28), (0.1, -0.52, 0.0, 0.52, 0.26, 0.05, 8), (-0.05, 0.5, 0.05, 0.4, 0.26, 0.09, -8))):
        k.cushion((-w / 2, -d / 2, 0), (w / 2, d / 2, h), cloths[i], 0.45, 0.25, i, (12, 10, 3), 0.042, None, at(x, y, z, t))
    for x, y, t in ((0.62, -0.02, 40), (0.70, -0.2, -65)):
        m = at(x, y, 0.0, t)
        k.cushion((-0.045, -0.13, 0.02), (0.045, 0.13, 0.085), "leather#3a2c24", 0.35, 0.5, 2, (6, 10, 3), 0.003, None, m)
        k.box((-0.048, -0.135, 0.0), (0.048, 0.135, 0.02), BLACK, 0.008, 2, m)
    k.cushion((-0.75, 0.02, 0.0), (-0.53, 0.15, 0.09), "canvas#7a5a6a", 0.6, 0, 8, (7, 5, 4), 0.008)
    m = at(-0.62, -0.5, 0.0, 30)
    k.cushion((-0.06, -0.09, 0.0), (0.06, 0.07, 0.09), "teddy#a8988a", 0.8, 0, 1, (6, 7, 5), 0.006, None, m)
    k.cushion((-0.05, 0.06, 0.01), (0.05, 0.16, 0.085), "teddy#a8988a", 0.9, 0, 2, (6, 6, 5), 0.005, None, m)
    for s in (-1, 1):
        k.cushion((s * 0.03 - 0.016, 0.15, 0.03), (s * 0.03 + 0.016, 0.27, 0.05), "teddy#a8988a", 0.7, 0, 3, (3, 6, 3), 0.004, None, m)
    for i in range(6):
        x, y = r.uniform(-0.8, 0.8), r.uniform(-0.75, -0.45)
        k.cushion((x - 0.05, y - 0.03, 0), (x + 0.05, y + 0.03, 0.022), cloths[(i * 3) % 7], 0.6, 0, i, (5, 4, 2), 0.008)
    lie(k)


@piece
def duvet_ground(k):
    """A duvet dropped and trodden on, 1.7 x 1.3 m."""
    n, m, verts, faces = 40, 32, [], []

    def height(u, v):
        x, y = u * 0.85, v * 0.65
        fold = 0.5 + 0.5 * math.sin(4.2 * x + 2.6 * math.sin(2.3 * y + 0.8) + 0.8 * y)
        fine = 0.5 + 0.5 * math.sin(11 * y + 3 * math.sin(4.0 * x))
        puff = 0.07 + 0.12 * fold ** 2 + 0.03 * fine + 0.03 * bump((x, y, 0), 3.0, 4)
        edge = min(1, (1 - abs(u)) * 5, (1 - abs(v)) * 5)
        foot = 0.075 * sum(math.exp(-((x - a) ** 2 + (y - b) ** 2) / 0.012) for a, b in ((0.2, 0.1), (-0.28, -0.12), (0.46, -0.3)))
        return max(0.004, puff * max(0, edge) ** 0.5 - foot)
    for j in range(m + 1):
        for i in range(n + 1):
            u, v = 2 * i / n - 1, 2 * j / m - 1
            wob = 1 + 0.09 * math.sin(5 * math.atan2(v, u) + 0.7) + 0.05 * bump((u, v, 1), 2.2, 9)
            verts.append((u * 0.85 * wob, v * 0.65 * wob, height(u, v)))
    for j in range(m):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    k.sharp = 80
    k.raw(verts, faces, "poplin#d2ccbd*")


@piece
def glass_car(k):
    """A side window in crumbs: safety glass, 1.2 m across, thick in the middle, two lumps still hanging together."""
    r = random.Random(13)
    tones = ("enamel#9fb8b2&0.35", "enamel#c9dad6&0.35", "enamel#7d9791&0.35")
    for i in range(520):
        q, a, s = abs(r.gauss(0, 0.26)), r.uniform(0, 6.28), r.uniform(0.004, 0.009)
        x, y, z = q * 1.2 * math.cos(a), q * 0.8 * math.sin(a), 0.001 + (0.010 * r.random() if q < 0.15 else 0)
        t = r.uniform(0, 6.28)
        p = [(x + s * math.cos(t + j * 2.094), y + s * math.sin(t + j * 2.094), z) for j in range(3)]
        k.raw(p + [(x, y, z + s * 1.3)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], tones[i % 3])
    for x, y, t in ((0.1, 0.06, 20), (-0.22, -0.05, 100)):
        m = at(x, y, 0.004, t, 6, 4)
        for i in range(6):
            for j in range(4):
                if r.random() < 0.85:
                    k.box((i * 0.014, j * 0.014, 0), (i * 0.014 + 0.0125, j * 0.014 + 0.0125, 0.004), tones[(i + j) % 3], 0, 1, m)


@piece
def leaves_patch(k):
    """Wet leaves pressed flat, 1.8 x 1.2 m."""
    r = random.Random(17)
    tones = ("paper#4a3322", "paper#5b3f28", "paper#3b2a1e", "paper#6b4c2e", "paper#544026")
    for i in range(330):
        x, y, s = r.gauss(0, 0.40), r.gauss(0, 0.26), r.uniform(0.022, 0.046)
        k.raw([(0, -s, 0), (s * 0.5, -s * 0.2, 0.0015), (s * 0.42, s * 0.5, 0.0), (0, s, 0.003), (-s * 0.42, s * 0.5, 0.0), (-s * 0.5, -s * 0.2, 0.0015)], [(0, 1, 2, 3), (0, 3, 4, 5)], tones[i % 5], None, at(x, y, 0.002 + 0.004 * r.random(), r.uniform(0, 360), r.uniform(-6, 6), r.uniform(-6, 6)))


@piece
def pipe_burst(k):
    """A water main that came up with the ground: a cast pipe torn open, clods and broken paving, 1.3 m across. The jet leaves at (0, 0.05, 0.30)."""
    r = random.Random(19)
    iron, earth = "granite#4f5a52", "teddy#3d3228"
    k.tube([(-0.62, 0.0, -0.02), (-0.35, 0.0, 0.10), (-0.10, 0.02, 0.19)], 0.052, iron, 14, 5)
    k.tube([(0.62, -0.05, -0.02), (0.40, -0.02, 0.05), (0.20, 0.0, 0.09)], 0.052, iron, 14, 4)
    for i in range(9):  # torn lips
        a = i * math.tau / 9
        for x, y, z, s in ((-0.10, 0.02, 0.19, 1), (0.20, 0.0, 0.09, -1)):
            c, q = math.cos(a) * 0.052, math.sin(a) * 0.052
            e = r.uniform(0.03, 0.10)
            k.raw([(x, y + c, z + q), (x, y + math.cos(a + 0.6) * 0.052, z + math.sin(a + 0.6) * 0.052), (x + s * e, y + c * 1.5, z + q * 1.5 + 0.02)], [(0, 1, 2), (2, 1, 0)], iron)
    k.lathe([(0.075, -0.03), (0.085, -0.02), (0.085, 0.02), (0.075, 0.03)], "granite#6b4a3a", 14, at(-0.36, 0.0, 0.095, ry=68))
    for i in range(34):
        a, q, s = r.uniform(0, 6.28), r.uniform(0.12, 0.62), r.uniform(0.03, 0.10)
        x, y = q * math.cos(a), q * 0.8 * math.sin(a)
        k.cushion((x - s, y - s, -0.01), (x + s, y + s, s * r.uniform(0.7, 1.2)), earth, 0.7, 0, i, (4, 4, 3), s * 0.35)
    for i, t in enumerate((10, 80, 150, 215, 290)):
        w, d = r.uniform(0.18, 0.30), r.uniform(0.14, 0.24)
        x, y = 0.48 * math.cos(math.radians(t)), 0.40 * math.sin(math.radians(t))
        k.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 0.07), "cardboard#8f8a80", 0.006, 1, at(x, y, 0.02, r.uniform(0, 360), r.uniform(12, 32), r.uniform(-12, 12)))
    lift = min(p.z for p in k.pos)
    for p in k.pos:
        p.z = max(0.0, p.z) if p.z > lift else 0.0


@piece
def pizza_box_shut(k):
    c = "cardboard#b98d5c"
    k.box((-0.2, 0, 0), (0.2, 0.4, 0.043), c, 0.002, 1)
    k.box((-0.203, -0.003, 0.030), (0.203, 0.403, 0.047), c, 0.002, 1)
    k.flat(0.38, 0.38, "card:pizza_lid", at(0, 0.01, 0.0475))
