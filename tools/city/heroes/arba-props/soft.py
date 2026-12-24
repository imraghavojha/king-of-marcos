"""Bedroom, living room, clothes: things that sag, hang and crumple. "*" behind a colour takes the tint given where the piece stands."""
from kit import *

OAK, WALNUT, BLACK, WHITE = "oak#b08a5e", "walnut#6a4a34", "flat#1d1e20", "flat#e8e6df"
CHROME, DARK = "brushed#c4c5c4&0.5", "flat#2c2d30"
PIECES = {}


def piece(f):
    PIECES[f.__name__] = f
    return f


def variants(name, **kinds):
    def wrap(f):
        for k, args in kinds.items():
            PIECES[f"{name}_{k}"] = (lambda args: lambda k_: f(k_, **args))(args)
        return f
    return wrap


# Beds
@piece
def bedframe(k, w=1.05, L=2.04):
    for x in (-w / 2 - 0.02, w / 2 - 0.03):
        for y in (0.0, L - 0.02):
            k.box((x, y, 0), (x + 0.05, y + 0.05, 0.98 if y == 0 else 0.36), OAK, 0.008)
    for z in (0.52, 0.68, 0.84):
        k.box((-w / 2 + 0.03, 0.012, z), (w / 2 - 0.03, 0.034, z + 0.11), OAK, 0.006)
    for x in (-w / 2 - 0.012, w / 2 - 0.012):
        k.box((x, 0.05, 0.2), (x + 0.024, L, 0.33), OAK, 0.005)
    k.box((-w / 2, L - 0.01, 0.2), (w / 2, L + 0.014, 0.33), OAK, 0.005)
    k.box((-w / 2, 0.05, 0.25), (w / 2, L, 0.29), "plywood#b89a72", 0.002, 1)


@piece
def mattress(k):
    k.cushion((-0.52, 0.05, 0.29), (0.52, 2.03, 0.58), "poplin#e4e1da*", 0.10, 0.018, 3, (18, 30, 6), 0.007, sags=((0, 0.15, 0.4), (0, -0.7, 0.3)))


@variants("pillow", head=dict(sag=0.05, seed=2), full=dict(sag=0.015, seed=5))
def pillow(k, sag, seed):
    k.sharp = 80
    n, w, d = 16, 0.34, 0.235
    verts, faces, uvs = [], [], []
    for side in (1, -1):
        base = len(verts)
        for j in range(n + 1):
            for i in range(n + 1):
                u, v = 2 * i / n - 1, 2 * j / n - 1
                pinch = 1 - 0.10 * (1 - abs(v) ** 3) * abs(u) ** 6 - 0.0
                x, y = u * w * pinch, v * d * (1 - 0.13 * (1 - abs(u) ** 3) * abs(v) ** 6)
                fat = ((1 - u ** 4) * (1 - v ** 4)) ** 0.55 * 0.085
                fat *= 1 + 0.25 * bump((x, y, side), 6, seed) + 0.12 * bump((x, y, side), 19, seed)
                if side > 0:
                    fat -= sag * math.exp(-((u + 0.1) ** 2 / 0.16 + (v - 0.1) ** 2 / 0.3))
                verts.append((x, y, 0.062 + side * fat * (1 if side > 0 else 0.7)))
        for j in range(n):
            for i in range(n):
                a = base + j * (n + 1) + i
                f = (a, a + 1, a + n + 2, a + n + 1)
                faces.append(f if side > 0 else f[::-1])
    k.raw(verts, faces, "poplin#ebe8e1*")


def bed_solid(w=1.05):
    return ((-w / 2, 0.05, 0.05), (w / 2, 2.03, 0.575))


@piece
def duvet_thrown(k):
    """Kicked down towards the foot of the bed, one corner on the floor."""
    k.sharp = 80
    v, f = grid(1.45, 1.75, 0.042)
    # Pushed together before it falls, so it lands in folds.
    rnd = [(x * 0.80 + 0.12 + 0.05 * math.sin(y * 9), y * 0.62 + 0.16 * x, 0.10 * math.sin(y * 13 + x * 2) + 0.07 * math.sin(x * 11 + y * 4) + 0.17 + 0.05 * y) for x, y, _ in v]
    me = cloth(rnd, f, at(0.06, 1.24, 0.66), [bed_solid(), ((-2, -1, -0.2), (2, 3, 0))], frames=42, stiff=1.6, uvs=v, seed=4, gap=0.012)
    k.mesh(me, "poplin#ffffff*")


@piece
def duvet_made(k):
    k.sharp = 80
    v, f = grid(1.95, 1.78, 0.052)
    raised = [(x, y, 0.03 * math.sin(x * 7 + y * 3) + 0.03 * math.sin(y * 8 - x * 2) + (0.05 if y < -0.66 else 0)) for x, y, _ in v]
    me = cloth(raised, f, at(0, 1.27, 0.64), [bed_solid(), ((-2, -1, -0.2), (2, 3, 0))], frames=40, stiff=1.4, uvs=v, seed=9, gap=0.012)
    k.mesh(me, "poplin#ffffff*")


# Sofas
def sofa(k, w, seats, seed, arms=(True, True), cloth_="linen#ffffff*"):
    x0, x1 = -w / 2 + (0.19 if arms[0] else 0), w / 2 - (0.19 if arms[1] else 0)
    k.box((-w / 2, 0.03, 0.07), (w / 2, 0.88, 0.27), cloth_, 0.025, 3)
    k.box((-w / 2, 0.0, 0.12), (w / 2, 0.19, 0.74), cloth_, 0.05, 3)
    for on, x in zip(arms, (-w / 2, w / 2 - 0.19)):
        if on:
            k.cushion((x, 0.02, 0.1), (x + 0.19, 0.9, 0.60), cloth_, 0.12, 0.012, seed + x, (4, 12, 8), 0.004)
    s = (x1 - x0) / seats
    for i in range(seats):
        a, b = x0 + i * s + 0.004, x0 + (i + 1) * s - 0.004
        sat = 0.055 if i != 1 or seats < 3 else 0.025
        k.cushion((a, 0.17, 0.26), (b, 0.92, 0.43), cloth_, 0.42, sat, seed + i, (12, 12, 5), 0.007, piping=cloth_, sags=((0.05 * i, 0.1, 0.42),))
        k.cushion((a + 0.01, -0.07, 0), (b - 0.01, 0.08, 0.40), cloth_, 0.5, 0.02, seed + i + 9, (12, 5, 9), 0.008, m=at(0, 0.25, 0.42, rx=13))
    for x in (-w / 2 + 0.07, w / 2 - 0.07):
        for y in (0.08, 0.82):
            k.rod((x, y, 0), (x, y, 0.08), 0.018, WALNUT, 10, 0.026)


PIECES["sofa_long"] = lambda k: sofa(k, 2.5, 3, 1)
PIECES["sofa_end"] = lambda k: sofa(k, 1.5, 2, 5)


@piece
def scatter_cushion(k):
    k.sharp = 80
    k.cushion((-0.22, -0.055, 0), (0.22, 0.055, 0.42), "corduroy#ffffff*", 0.75, 0.0, 6, (12, 4, 12), 0.006)


@piece
def blanket_sofa(k):
    """Thrown over the back of a sofa and hanging to the seat."""
    k.sharp = 80
    v, f = grid(0.95, 1.45, 0.045)
    solid = [((-1, -0.02, 0.1), (1, 0.33, 0.80)), ((-1, 0.2, 0.1), (1, 0.94, 0.45)), ((-1, -0.5, -0.2), (1, 2, 0))]
    warp = [(x * (0.72 + 0.1 * y), y, 0.05 * math.sin(x * 14 + y * 3) + 0.03 * math.sin(y * 9)) for x, y, _ in v]
    me = cloth(warp, f, at(0, 0.42, 0.98, rz=9), solid, frames=48, stiff=0.8, uvs=v, seed=2)
    k.mesh(me, "fleece#ffffff*")


@piece
def beanbag(k):
    k.sharp = 80
    prof = [(0.05, 0.02), (0.36, 0.0), (0.46, 0.12), (0.45, 0.26), (0.36, 0.42), (0.22, 0.54), (0.09, 0.62), (0.03, 0.66)]
    n = 26
    verts, faces = [], []
    for j, (r, z) in enumerate(prof):
        for i in range(n):
            a = math.tau * i / n
            q = 1 + 0.07 * math.sin(a * 6) * (z / 0.6) + 0.06 * bump((math.cos(a), math.sin(a), z * 3), 2, 3)
            dent = 0.16 * math.exp(-((math.cos(a) - 0.3) ** 2 + (math.sin(a) - 0.9) ** 2) / 0.5) * min(1, z / 0.4)
            verts.append((r * q * math.cos(a), 0.46 + r * q * math.sin(a), z - dent))
    for j in range(len(prof) - 1):
        faces += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    faces.append(tuple(range((len(prof) - 1) * n, len(prof) * n)))
    k.raw(verts, faces, "corduroy#ffffff*")


# Clothes
def hung(k, kind, mat, seed, pins=3):
    """On a hook at 1.65 m, against the wall."""
    k.sharp = 80
    v, f, u, neck = garment(kind, 0.032)
    top = max(neck, key=lambda i: v[i][1])
    pin = [top] + sorted(neck, key=lambda i: math.dist(v[i], v[top]))[:pins]
    lift = 1.65 - v[top][1]
    squeezed = [(x * 0.8, y, z + 0.05 * math.sin(x * 9 + seed)) for x, y, z in v]
    me = cloth(squeezed, f, at(0, 0.085, lift, rx=90), [((-1, -0.1, 0), (1, 0.0, 2.2))], pin, frames=46, uvs=u, seed=seed, stiff=1.5 if kind == "coat" else 0.8)
    k.mesh(me, mat)
    k.rod((0, 0, 1.655), (0, 0.075, 1.64), 0.005, CHROME, 8)
    k.lathe([(0.002, 0), (0.011, 0.004), (0.002, 0.012)], CHROME, 10, at(0, 0.075, 1.64, rx=-90))


PIECES["hoodie_hung"] = lambda k: hung(k, "hoodie", "jogging#ffffff*", 1)
PIECES["coat_hung"] = lambda k: hung(k, "coat", "herringbone#ffffff*", 4)
PIECES["shirt_hung"] = lambda k: hung(k, "tee", "cotton#ffffff*", 7)


def dropped(k, items, seed, spread=0.16):
    """Clothes that fell on the floor one after the other."""
    k.sharp = 80
    r, solids = random.Random(seed), [((-3, -3, -0.3), (3, 3, 0.0))]
    for i, (kind, mat) in enumerate(items):
        v, f, u, _ = garment(kind, 0.04)
        bent = [(x * 0.62 + 0.05 * math.sin(y * 12), y * 0.55, z + 0.09 * math.sin(x * 13 + i) + 0.09 * math.sin(y * 11 + seed)) for x, y, z in v]
        m = at(r.uniform(-spread, spread), r.uniform(-spread, spread), 0.42, r.uniform(0, 360), r.uniform(15, 60), r.uniform(-25, 25))
        me = cloth(bent, f, m, solids, frames=44, stiff=0.5, uvs=u, seed=seed + i, gap=0.008)
        solids.append(me.copy())
        k.mesh(me, mat, ratio=0.8)


PIECES["clothes_a"] = lambda k: dropped(k, [("hoodie", "jogging#5c6470"), ("trousers", "denim#4a6486"), ("tee", "cotton#c9c4b8")], 3)
PIECES["clothes_b"] = lambda k: dropped(k, [("trousers", "denim#2f3a4c"), ("tee", "cotton#7b2a2e")], 8)
PIECES["shirt_dropped"] = lambda k: dropped(k, [("tee", "cotton#ffffff*")], 12, 0)
PIECES["towel_dropped"] = lambda k: _sheet_drop(k)


def _sheet_drop(k):
    k.sharp = 80
    v, f = grid(0.6, 1.1, 0.035)
    bent = [(x * 0.8, y * 0.5, 0.1 * math.sin(y * 15) + 0.05 * math.sin(x * 12)) for x, y, _ in v]
    k.mesh(cloth(bent, f, at(0, 0, 0.25), [((-3, -3, -0.3), (3, 3, 0.0))], frames=36, uvs=v, seed=5), "terry#ffffff*")


@piece
def towel_hung(k):
    """Over a bar at 1.2 m."""
    k.sharp = 80
    v, f = grid(0.52, 1.1, 0.035)
    bent = [(x * 0.86, 0.075 + 0.028 * math.cos(math.pi * min(1, max(0, (y + 0.1) / 0.05))) + 0.006 * math.sin(x * 25), 0.0) for x, y, _ in v]
    bent = [(x * (0.9 + 0.03 * math.sin(y * 8)), 0.075 + (0.017 if y > 0.08 else -0.017 if y < 0.04 else 0.017 * math.sin((y - 0.06) / 0.02 * math.pi / 2)) + 0.008 * math.sin(x * 21 + y), 1.215 - abs(y - 0.06)) for x, y, _ in v]
    k.raw(bent, [g for g in f], "terry#ffffff*", [tuple((v[i][0], v[i][1]) for i in g) for g in f])
    k.rod((-0.31, 0.075, 1.2), (0.31, 0.075, 1.2), 0.009, CHROME, 12)
    for x in (-0.31, 0.31):
        k.rod((x, 0, 1.2), (x, 0.085, 1.2), 0.013, CHROME, 12)
        k.lathe([(0.024, 0), (0.024, 0.006), (0.014, 0.012)], CHROME, 14, at(x, 0, 1.2, rx=-90))


@variants("rail", mixed=dict(n=13, seed=1, w=1.1), coats=dict(n=7, seed=5, w=0.75))
def rail(k, n, seed, w):
    """Clothes on hangers under a closet shelf."""
    k.sharp = 60
    r = random.Random(seed)
    k.rod((-w / 2, 0.28, 1.68), (w / 2, 0.28, 1.68), 0.014, CHROME, 10)
    k.box((-w / 2, 0.0, 1.76), (w / 2, 0.36, 1.78), WHITE, 0.003)
    tones = ["cotton#8b2f33", "jogging#6a6f78", "gingham#a8503f", "denim#3c5474", "cotton#d8d4c8", "polar#3b4a3a", "cotton#26303f", "waffle#b9a582", "cotton#4f7a80", "herringbone#4a4641"]
    x = -w / 2 + 0.05
    for i in range(n):
        long, wide = r.uniform(0.62, 0.8) + (0.22 if n < 9 else 0), r.uniform(0.19, 0.24)
        thick = r.uniform(0.018, 0.04) * (1.7 if n < 9 else 1)
        mat, lean = r.choice(tones), r.uniform(-7, 7)
        rows, cols, verts, faces = 9, 9, [], []
        for side in (1, -1):
            b = len(verts)
            for j in range(rows):
                for q in range(cols):
                    u, z = 2 * q / (cols - 1) - 1, j / (rows - 1)
                    shoulder = 0.10 * abs(u) ** 1.6 * (1 - z)
                    fold = 0.012 * math.sin(u * 9 + i) * z + 0.01 * math.sin(u * 17 + i * 2) * z
                    verts.append((side * thick * (1 - abs(u) ** 6) * (0.55 + 0.6 * z) + fold, u * wide * (1 + 0.08 * z), -shoulder - z * long))
            for j in range(rows - 1):
                for q in range(cols - 1):
                    a = b + j * cols + q
                    g = (a, a + cols, a + cols + 1, a + 1)
                    faces.append(g if side > 0 else g[::-1])
        k.raw(verts, faces, mat, None, at(x, 0.28, 1.60, rz=lean))
        k.tube([(x, 0.28, 1.60), (x, 0.28, 1.655), (x, 0.262, 1.685), (x, 0.28, 1.70), (x, 0.298, 1.685)], 0.002, CHROME, 4, 3)
        k.tube([(x, 0.28 - wide * 0.9, 1.50), (x, 0.28, 1.612), (x, 0.28 + wide * 0.9, 1.50)], 0.005, OAK, 5, 2)
        x += (w - 0.1) / n * r.uniform(0.75, 1.2)


@variants("curtain", drawn=dict(share=0.92), side=dict(share=0.34))
def curtain(k, share, w=0.78, h=2.02):
    """One curtain on a rod. The rod is 1.6 m long and sits at 2.45 m."""
    k.sharp = 80
    W, n, rows = w * share, 60 if share > 0.5 else 44, 9
    verts, faces, uvs = [], [], []
    waves = 7 if share > 0.5 else 5.5
    for j in range(rows + 1):
        z = j / rows
        for i in range(n + 1):
            u = i / n
            a = u * waves * math.tau
            amp = 0.032 * (0.75 + 0.5 * z) * (1 + 0.35 * math.sin(u * 17))
            verts.append((-w / 2 + u * W + 0.016 * z * math.sin(a * 0.5 + 1) + 0.02 * z * u, 0.075 + amp * math.sin(a + 0.5 * math.sin(z * 3 + u * 9)), 2.43 - z * h))
    for j in range(rows):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + n + 1, a + n + 2, a + 1))
            uvs.append(tuple((x / n * w * 1.8, -y / rows * h) for x, y in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))))
    k.raw(verts, faces, "linen#ffffff*", uvs)


@piece
def curtain_rod(k):
    k.rod((-0.86, 0.075, 2.45), (0.86, 0.075, 2.45), 0.011, BLACK, 10)
    for x in (-0.87, 0.87):
        k.lathe([(0.004, -0.02), (0.018, -0.012), (0.021, 0.0), (0.018, 0.012), (0.004, 0.02)], BLACK, 12, at(x, 0.075, 2.45, ry=90))
    for x in (-0.72, 0.72):
        k.box((x - 0.012, 0, 2.40), (x + 0.012, 0.012, 2.49), BLACK, 0.003)
        k.rod((x, 0, 2.442), (x, 0.08, 2.442), 0.006, BLACK, 8)


@piece
def blind(k, w=0.9, h=1.44):
    """Slats, a little open and one of them bent. Hangs from z = h."""
    k.sharp = 20
    k.box((-w / 2, 0.0, h - 0.045), (w / 2, 0.045, h), WHITE, 0.004)
    n = int((h - 0.07) / 0.042)
    for i in range(n):
        z, a = h - 0.065 - i * 0.042, math.radians(38 + 5 * math.sin(i * 1.7))
        dy, dz = 0.024 * math.cos(a), 0.024 * math.sin(a)
        drop = 0.018 if i == n // 3 else 0.0
        verts = []
        for x in (-w / 2, -w / 6, w / 2):
            d = drop if x == -w / 6 else 0
            verts += [(x, 0.022 - dy, z + dz - d), (x, 0.022, z + 0.004 - d), (x, 0.022 + dy, z - dz - d)]
        k.raw(verts, [(q * 3 + e, q * 3 + e + 1, q * 3 + e + 4, q * 3 + e + 3) for q in range(2) for e in range(2)], "flat#d9d5c9")
    for x in (-w / 2 + 0.12, w / 2 - 0.12):
        k.box((x - 0.001, 0.02, h - 0.07 - n * 0.042), (x + 0.001, 0.024, h - 0.04), WHITE, 0, 1)
    k.box((-w / 2, 0.012, h - 0.09 - n * 0.042), (w / 2, 0.034, h - 0.072 - n * 0.042), WHITE, 0.004)
    k.tube([(w / 2 - 0.05, 0.05, h - 0.04), (w / 2 - 0.055, 0.052, h * 0.6), (w / 2 - 0.045, 0.05, h * 0.42)], 0.0022, WHITE, 5, 3)


# Shoes and bags
def loft(k, rings, mat, close=True, m=None):
    n = len(rings[0])
    verts = [p for r in rings for p in r]
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)]
    if close:
        faces += [tuple(range(n))[::-1], tuple(range((len(rings) - 1) * n, len(rings) * n))]
    k.raw(verts, faces, mat, None, m)


def shoe(k, m, upper, sole="flat#e9e6dd", high=0.0, lace="flat#f2f0ea"):
    """29 cm, toe towards +y."""
    n = 14
    outline = lambda t: (0.036 + 0.013 * math.sin(math.pi * min(1, t * 1.05)) ** 0.7 + 0.008 * math.exp(-((t - 0.72) / 0.18) ** 2)) * (1 if t < 0.86 else math.sqrt(max(0.02, 1 - ((t - 0.86) / 0.145) ** 2)))
    ts = [0.005, 0.03, 0.09, 0.2, 0.33, 0.46, 0.58, 0.7, 0.8, 0.88, 0.94, 0.98, 0.998]
    L = 0.29
    shape = lambda t, w, z0, z1, flatness: [(w * math.copysign(abs(math.cos(a)) ** flatness, math.cos(a)), t * L - L / 2, (z0 + z1) / 2 + (z1 - z0) / 2 * math.copysign(abs(math.sin(a)) ** flatness, math.sin(a))) for a in (math.tau * i / n for i in range(n))]
    loft(k, [shape(t, outline(t) * 1.08 * (0.75 if t < 0.02 else 1), 0.0 + 0.012 * max(0, t - 0.8) * 5, 0.03 + 0.006 * max(0, t - 0.8) * 5, 0.45) for t in ts], sole, m=m)
    top = lambda t: 0.085 + high if t < 0.28 else 0.085 + high + (t - 0.28) / 0.12 * (0.012 - high * 0.4) if t < 0.40 else 0.097 + high * 0.6 - (t - 0.40) * (0.105 + high) if t < 0.80 else 0.058 - (t - 0.8) * 0.11
    rings = [shape(t, outline(t) * (0.96 if t > 0.4 else 0.9), 0.02, max(0.036, top(t)), 0.8) for t in ts]
    loft(k, rings, upper, m=m)
    hole = [(0.024 * math.cos(a), 0.052 * math.sin(a) - 0.085, 0.0955 + high + 0.006 * math.sin(a)) for a in (math.tau * i / 12 for i in range(12))]
    k.raw(hole, [tuple(range(12))], "flat#17171a", None, m)
    if lace:
        for i in range(4):
            t = 0.44 + i * 0.065
            z = top(t) + 0.004
            k.tube([(-0.022, t * L - L / 2, z - 0.006), (0, t * L - L / 2 + 0.004, z + 0.002), (0.022, t * L - L / 2, z - 0.006)], 0.0028, lace, 4, 2, m)


def pair(k, upper, sole="flat#e9e6dd", high=0.0, mess=0, lace="flat#f2f0ea"):
    shoe(k, at(-0.06, 0.16, 0, rz=4), upper, sole, high, lace)
    shoe(k, at(0.07, 0.17, 0, rz=-9) if not mess else at(0.13, 0.13, 0.045, rz=-55, ry=82), upper, sole, high, lace)


PIECES["sneakers_a"] = lambda k: pair(k, "leather#d9d6cd", mess=1)
PIECES["sneakers_b"] = lambda k: pair(k, "denim#34455f", "flat#d8d2c2")
PIECES["sneakers_c"] = lambda k: pair(k, "cotton#8d2b2c", "flat#ece9e2")
PIECES["boots"] = lambda k: pair(k, "leather#6f4c30", "flat#2a2522", 0.075, lace="flat#3c2c1e")


@variants("backpack", stand=dict(lean=-9), slump=dict(lean=-24))
def backpack(k, lean):
    k.sharp = 60
    m = at(0, 0.17, 0.0, rx=lean)
    k.cushion((-0.16, -0.10, 0.0), (0.16, 0.08, 0.46), "canvas#ffffff*", 0.45, 0.02, 3, (9, 7, 12), 0.008, m=m)
    k.cushion((-0.125, 0.055, 0.03), (0.125, 0.135, 0.25), "canvas#ffffff*", 0.5, 0.0, 8, (8, 4, 7), 0.006, m=m)
    k.tube([(-0.125, 0.07, 0.24), (-0.1, 0.105, 0.265), (0, 0.118, 0.272), (0.1, 0.105, 0.265), (0.125, 0.07, 0.24)], 0.003, BLACK, 5, 4, m)
    k.tube([(-0.155, 0.02, 0.30), (-0.12, 0.05, 0.43), (0, 0.055, 0.47), (0.12, 0.05, 0.43), (0.155, 0.02, 0.30)], 0.003, BLACK, 5, 4, m)
    k.tube([(-0.03, -0.06, 0.46), (-0.02, -0.07, 0.51), (0.02, -0.07, 0.51), (0.03, -0.06, 0.46)], 0.006, BLACK, 6, 4, m)
    for s in (-1, 1):
        k.tube([(s * 0.06, -0.09, 0.42), (s * 0.12, -0.16, 0.30), (s * 0.17, -0.13, 0.12), (s * 0.13, -0.08, 0.02)], 0.013, BLACK, 6, 4, m @ T((0, 0.02, 0)))
    k.rod((0.05, 0.142, 0.235), (0.05, 0.146, 0.20), 0.004, "flat#d8b13a", 6, m=m)


@piece
def basket_full(k):
    """A plastic laundry basket with a week in it."""
    k.sharp = 50
    n, rows = 28, 7
    ring = lambda z, g=0.0: [((0.24 + 0.05 * z / 0.36 + g) * math.copysign(abs(math.cos(a)) ** 0.6, math.cos(a)), 0.2 + (0.165 + 0.035 * z / 0.36 + g) * math.copysign(abs(math.sin(a)) ** 0.6, math.sin(a)), z) for a in (math.tau * (i + 0.5) / n for i in range(n))]
    low, high = ring(0.02), ring(0.36)
    for i in range(n):
        a, b, c, d = Vector(low[i]), Vector(low[(i + 1) % n]), Vector(high[(i + 1) % n]), Vector(high[i])
        e = 0.22
        k.raw([a.lerp(b, e), b.lerp(a, e), c.lerp(d, e), d.lerp(c, e)], [(0, 1, 2, 3)], WHITE)
    for z in (0.02, 0.13, 0.24, 0.36):
        p = ring(z)
        k.tube(p + [p[0]], 0.008 if z == 0.36 else 0.005, WHITE, 5, 1)
    k.raw(low, [tuple(range(n))[::-1]], WHITE)
    solids = [((-0.235, 0.05, -0.1), (0.235, 0.35, 0.20))]
    for i, (kind, mat) in enumerate((("tee", "cotton#d0cbc0"), ("trousers", "denim#53698a"), ("tee", "cotton#3f5f58"))):
        v, f, u, _ = garment(kind, 0.045)
        me = cloth([(x * 0.45, y * 0.42, z + 0.07 * math.sin(x * 14 + i) + 0.07 * math.sin(y * 13)) for x, y, z in v], f, at(0.02 * i, 0.2, 0.34 + 0.05 * i, 50 * i, 12, 8), solids, frames=34, stiff=0.5, uvs=u, seed=20 + i)
        solids.append(me.copy())
        k.mesh(me, mat, ratio=0.7)
