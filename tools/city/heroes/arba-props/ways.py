"""Corridors and stairs of the blocks: five kinds of flat door, what people hang on them, wear, the fire main, floor numbers."""
from kit import *
from club import BRASS, STEEL, letters
from hard import door
from soft import BLACK, CHROME, OAK, WHITE

PIECES = {}
W, H, TINT = 1.13, 2.14, "enamel#ffffff*"  # the leaf runs from its hinge at x = 0; the colour comes from where it hangs


def piece(f):
    PIECES[f.__name__] = f
    return f


def fittings(k, lever=True, eye=True, plate=None):
    for s in (1, -1):
        m = at(W - 0.065, s * 0.0225, 0.96, rx=-90 * s)
        k.lathe([(0.030, 0), (0.029, 0.006), (0.012, 0.010), (0.011, 0.045)], CHROME, 18, m)
        if lever:
            k.box((W - 0.18, min(s * 0.055, s * 0.069), 0.949), (W - 0.053, max(s * 0.055, s * 0.069), 0.971), CHROME, 0.005, 3)
        else:
            k.lathe([(0.012, 0.03), (0.028, 0.045), (0.030, 0.060), (0.018, 0.072), (0.001, 0.074)], BRASS, 16, m)
        k.lathe([(0.029, 0), (0.028, 0.012), (0.018, 0.018), (0.001, 0.0185)], CHROME, 18, at(W - 0.065, s * 0.0225, 1.12, rx=-90 * s))
    if eye:
        k.lathe([(0.009, 0), (0.008, 0.004), (0.001, 0.003)], CHROME, 12, at(W / 2, 0.0225, 1.53, rx=-90))
    if plate:
        k.box((0.05, 0.0225, 0.03), (W - 0.05, 0.0245, 0.03 + plate), "brushed#9b9c9a&0.3", 0.001, 1)
    for z in (0.22, 1.05, 1.86):
        k.rod((0.0, -0.024, z), (0.0, -0.024, z + 0.09), 0.006, CHROME, 8)


def panels(k, rows, cols, colour=TINT):
    """Sunk fields on both faces."""
    for s in (1, -1):
        y = s * 0.0225
        for x0, x1 in cols:
            for z0, z1 in rows:
                v = [(x, y + s * dy, z) for dx, dy in ((0, 0.0), (0.012, 0.004), (0.019, -0.0005), (0.038, 0.0055)) for x, z in ((x0 + dx, z0 + dx), (x1 - dx, z0 + dx), (x1 - dx, z1 - dx), (x0 + dx, z1 - dx))]
                f = [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for j in range(3) for i in range(4)] + [(12, 13, 14, 15)]
                k.raw(v, [g if s < 0 else g[::-1] for g in f], colour)


@piece
def flat_six(k):
    k.box((0, -0.0225, 0.005), (W, 0.0225, H), TINT, 0.002, 1)
    panels(k, ((0.23, 0.80), (0.95, 1.62), (1.74, 1.98)), ((0.115, W / 2 - 0.045), (W / 2 + 0.045, W - 0.115)))
    fittings(k)


@piece
def flat_two(k):
    """Two tall fields and a kick plate."""
    k.box((0, -0.0225, 0.005), (W, 0.0225, H), TINT, 0.002, 1)
    panels(k, ((0.34, 0.92), (1.06, 1.98)), ((0.13, W - 0.13),))
    fittings(k, lever=False, plate=0.24)


@piece
def flat_plain(k):
    """Smooth, with a letter slot nobody uses."""
    k.box((0, -0.0225, 0.005), (W, 0.0225, H), TINT, 0.002, 1)
    fittings(k, plate=0.2)
    k.box((W / 2 - 0.15, 0.0225, 0.80), (W / 2 + 0.15, 0.028, 0.88), BRASS, 0.003, 1)


@piece
def flat_forced(k):
    """Six fields, forced once and mended with a steel plate and a second lock."""
    k.box((0, -0.0225, 0.005), (W, 0.0225, H), TINT, 0.002, 1)
    panels(k, ((0.23, 0.80), (0.95, 1.62), (1.74, 1.98)), ((0.115, W / 2 - 0.045), (W / 2 + 0.045, W - 0.115)))
    fittings(k)
    k.box((W - 0.17, 0.0225, 0.78), (W + 0.004, 0.0255, 1.34), "brushed#8f918f&0.4", 0.002, 1)
    for z in (0.82, 0.9, 1.22, 1.3):
        for x in (W - 0.15, W - 0.02):
            k.lathe([(0.006, 0), (0.005, 0.002), (0.001, 0.0025)], CHROME, 8, at(x, 0.0255, z, rx=-90))
    k.lathe([(0.026, 0), (0.025, 0.012), (0.001, 0.014)], BRASS, 16, at(W - 0.065, 0.0255, 1.27, rx=-90))


@piece
def flat_slats(k):
    """Vertical grooves, the newest kind."""
    k.box((0, -0.0225, 0.005), (W, 0.0225, H), TINT, 0.002, 1)
    for i in range(9):
        x = 0.10 + i * 0.1163
        k.box((x - 0.050, 0.0225, 0.24), (x + 0.050, 0.0265, H - 0.06), TINT, 0.002, 1)
    fittings(k, plate=0.2)


# What hangs on a door. Middle of the leaf at x = 0, its face at y = 0, floor at z = 0.
def bow(k, x, y, z, s, mat):
    for a in (28, 152, 235, 305):
        L = s if a < 180 else s * 1.25
        k.box((0, -0.004, -0.018 * s / 0.12), (L, 0.004, 0.018 * s / 0.12), mat, 0.003, 1, at(x, y, z, ry=-a))
    k.lathe([(0.02, 0), (0.018, 0.012), (0.001, 0.014)], mat, 10, at(x, y, z, rx=-90))


@piece
def dec_wrapped(k):
    """The whole door as a present."""
    k.box((-0.50, 0, 0.26), (0.42, 0.002, 2.06), "paper#7d2a2a", 0, 1)
    k.box((-0.07, 0.002, 0.26), (-0.01, 0.004, 2.06), "poplin#d8c79a", 0, 1)
    k.box((-0.50, 0.002, 1.27), (0.42, 0.004, 1.33), "poplin#d8c79a", 0, 1)
    bow(k, -0.04, 0.006, 1.30, 0.2, "poplin#d8c79a")


@piece
def dec_garland(k):
    """Fir and lamps round the frame, one corner come down."""
    r = random.Random(3)
    pts = [(-0.66, 0.05, 0.5), (-0.66, 0.05, 1.3), (-0.65, 0.05, 2.18), (0.0, 0.055, 2.22), (0.62, 0.05, 2.14), (0.70, 0.07, 1.72), (0.80, 0.09, 1.38)]
    k.tube(pts, 0.014, "teddy#26361f", 5, 4)
    path = []
    for a, b in zip(pts, pts[1:]):
        path += [Vector(a).lerp(Vector(b), i / 9) for i in range(9)]
    for i in range(260):
        o = r.choice(path) + Vector((r.uniform(-.04, .04), 0, r.uniform(-.05, .05)))
        d = Vector((r.gauss(0, 1), abs(r.gauss(0, 0.6)), r.gauss(0, 1))).normalized()
        w = d.orthogonal().normalized() * 0.006
        k.raw([o - w, o + w, o + d * r.uniform(0.045, 0.075)], [(0, 1, 2)], ("paper#2f4426", "paper#3a5230", "paper#26381f")[i % 3])
    for p in path[::4]:
        k.lathe([(0.0, -0.02), (0.008, -0.006), (0.0, 0.01)], "flat#ffd48a!12&small", 6, T(p + Vector((0, 0.03, 0))), caps=False)


@piece
def dec_flakes(k):
    """Cut out of paper, one of them on its last strip of tape."""
    for x, z, s, a in ((-0.2, 1.72, 0.15, 5), (0.16, 1.84, 0.11, 20), (0.2, 1.38, 0.14, 40), (-0.24, 1.22, 0.10, 12), (0.02, 1.0, 0.12, 30)):
        for i in range(6):
            m = at(x, 0.002, z, ry=a + i * 60)
            k.box((0, 0, -0.008), (s, 0.0015, 0.008), "paper#e9e6da", 0, 1, m)
            for q in (0.45, 0.75):
                for t in (-1, 1):
                    k.box((0, 0, -0.005), (s * 0.3, 0.0015, 0.005), "paper#e9e6da", 0, 1, m @ at(s * q, 0, 0, ry=t * 55))


@piece
def dec_board(k):
    k.box((-0.17, 0, 1.38), (0.17, 0.012, 1.62), "enamel#c4c6c4", 0.004)
    k.sheet(0.31, 0.21, "card:door_board", at(0, 0.0125, 1.395))
    k.rod((-0.05, 0.018, 1.375), (0.07, 0.018, 1.375), 0.006, "flat#2447a8", 8)


@piece
def dec_menus(k):
    """Three weeks of menus behind the handle, more on the floor."""
    r = random.Random(2)
    for i in range(6):
        k.sheet(0.105, 0.24, f"card:hanger_{i % 2}", at(W / 2 - 0.065 + r.uniform(-.015, .015), 0.01 + i * 0.0025, 0.76, ry=r.uniform(-7, 7)))
    for i in range(4):
        k.sheet(0.105, 0.24, f"card:hanger_{i % 2}", at(0.3 - i * 0.14, 0.12 + 0.05 * (i % 2), 0.004 + i * 0.001, rz=r.uniform(0, 360)) @ at(0, 0.12, 0, rx=90))


@piece
def dec_tape(k):
    """Yellow tape left over from a party."""
    for z0, z1, y in ((1.1, 1.75, 0.003), (1.7, 1.15, 0.006)):
        a = math.degrees(math.atan2(z1 - z0, 1.1))
        k.raw([(-0.56, y, z0 - 0.038), (0.56, y, z1 - 0.038), (0.56, y, z1 + 0.038), (-0.56, y, z0 + 0.038)], [(3, 2, 1, 0)], "card:door_tape", [((1, 1), (0, 1), (0, 0), (1, 0))])


@piece
def dec_stickers(k):
    k.sheet(0.46, 0.46, "card:cut_stickers", at(0.02, 0.0015, 1.22, ry=3))


@piece
def dec_socks(k):
    """Four stockings on a cord, one a real sock."""
    k.tube([(-0.42, 0.012, 1.72), (0, 0.02, 1.64), (0.42, 0.012, 1.72)], 0.003, "flat#8a7a5a", 5, 5)
    for i, c in enumerate(("fleece#7d2a2a", "fleece#2f4a43", "cotton#c9c2b0", "fleece#8a6a2c")):
        x, z = -0.27 + i * 0.18, 1.655 + 0.035 * abs(i - 1.5) / 1.5
        L = 0.26 if i != 2 else 0.2
        k.cushion((x - 0.045, 0.004, z - L), (x + 0.045, 0.042, z), c, 0.3, 0, i, (4, 3, 5), 0.003)
        k.cushion((x - 0.045, 0.004, z - L - 0.05), (x + 0.10, 0.042, z - L + 0.045), c, 0.5, 0, i, (5, 3, 3), 0.003)
        if i != 2:
            k.cushion((x - 0.052, 0.002, z - 0.055), (x + 0.052, 0.046, z), "terry#d9d2c2", 0.3, 0, i, (4, 3, 3), 0.003)


@piece
def dec_notice(k):
    """From the office, taped over the older one."""
    k.sheet(0.21, 0.28, "card:notice_2", at(-0.03, 0.001, 1.34, ry=-4))
    k.sheet(0.216, 0.279, "card:door_notice", at(0.02, 0.004, 1.36, ry=2), 0.002, 3, 0.02)
    for x in (-0.07, 0.11):
        k.sheet(0.05, 0.02, "flat#c9b98a", at(x, 0.0065, 1.625, ry=6))


@piece
def dec_photos(k):
    r = random.Random(7)
    for i in range(9):
        k.sheet(0.088, 0.107, f"card:photo_{i % 4}", at(-0.2 + i % 3 * 0.17 + r.uniform(-.02, .02), 0.001 + i * 0.0004, 1.15 + i // 3 * 0.17 + r.uniform(-.02, .02), ry=r.uniform(-9, 9)))


@piece
def dec_pennant(k):
    k.raw([(0.34, 0.002, 1.74), (0.34, 0.002, 1.48), (-0.36, 0.004, 1.61)], [(0, 1, 2)], "polar#6b2a30")
    k.box((0.335, 0.0, 1.46), (0.355, 0.006, 1.76), "polar#d8c79a", 0, 1)
    letters(k, "RIVER CATS", 0.085, "polar#d8c79a", 0.11, 1.585, 0.003, 0.003)


@piece
def dec_hanger(k):
    """Do not disturb."""
    k.sheet(0.10, 0.24, "card:hanger_dnd", at(W / 2 - 0.065, 0.03, 0.75, ry=4))


@piece
def dec_chain(k):
    """A paper chain that counted the days."""
    for i in range(17):
        x = -0.48 + i * 0.06
        z = 1.92 - 0.16 * (1 - (x / 0.48) ** 2)
        c = ("paper#7d2a2a", "paper#2f4a43", "paper#c9b483")[i % 3]
        m = at(x, 0.022, z, rx=90 if i % 2 else 25)
        k.lathe([(0.034, -0.009), (0.034, 0.009)], c, 12, m, caps=False)


@piece
def dec_poster(k):
    k.sheet(0.5, 0.70, "card:poster_concert", at(0, 0.002, 1.02, ry=-2), 0.003, 4, 0.05)


@piece
def dec_wreath_dead(k):
    """Last year's, brown."""
    r = random.Random(9)
    for i in range(240):
        a, q = r.uniform(0, 6.28), 0.17 + r.gauss(0, 0.022)
        o = Vector((q * math.cos(a), 0.02 + r.uniform(0, 0.03), 1.55 + q * math.sin(a)))
        t = a + 1.57 + r.uniform(-.7, .7)
        d = Vector((math.cos(t), r.uniform(-.1, .4), math.sin(t))).normalized()
        w = d.orthogonal().normalized() * 0.006
        k.raw([o - w, o + w, o + d * r.uniform(0.05, 0.09)], [(0, 1, 2)], ("paper#5c4a2c", "paper#4a3c24", "paper#6d5a34")[i % 3])
    bow(k, 0.02, 0.05, 1.37, 0.09, "poplin#6b2a30")


@piece
def dec_ribbon(k):
    """One ribbon and a bell."""
    k.box((-0.035, 0, 1.12), (0.035, 0.003, 1.66), "poplin#2f4a43", 0, 1)
    bow(k, 0, 0.006, 1.66, 0.13, "poplin#2f4a43")
    k.lathe([(0.052, 0), (0.045, 0.02), (0.034, 0.05), (0.026, 0.07), (0.001, 0.08)], BRASS, 16, at(0, 0.055, 1.04))


# The stairs
for n in range(1, 5):
    PIECES[f"level_{n}"] = lambda k, n=n: letters(k, str(n), 1.25, "flat#ffffff*", 0, 1.0, 0.0085, 0.001)


@piece
def riser(k):
    """The fire main: a red pipe through all floors, with a valve and a cap on a chain."""
    red = "enamel#8f2a22"
    k.rod((0, 0.11, 0), (0, 0.11, 2.86), 0.057, red, 18)
    for z in (0.35, 2.5):
        k.box((-0.10, 0, z), (0.10, 0.02, z + 0.05), STEEL, 0.003, 1)
        k.lathe([(0.066, 0), (0.066, 0.05)], STEEL, 18, at(0, 0.11, z))
    for z in (0.95, 1.33):
        k.lathe([(0.066, 0), (0.074, 0.01), (0.074, 0.05), (0.066, 0.06)], red, 18, at(0, 0.11, z))
    k.rod((0, 0.11, 1.17), (0, 0.29, 1.17), 0.04, red, 16)
    k.lathe([(0.05, 0), (0.052, 0.05), (0.03, 0.065), (0.001, 0.067)], BRASS, 16, at(0, 0.28, 1.17, rx=-90))
    k.rod((0.05, 0.11, 1.17), (0.15, 0.11, 1.17), 0.014, STEEL, 8)
    k.lathe([(0.068, 0), (0.075, 0.008), (0.068, 0.016), (0.055, 0.008), (0.068, 0)], "enamel#8f2a22", 20, at(0.15, 0.11, 1.17, ry=90), caps=False)
    for a in range(4):
        k.box((-0.004, -0.06, 0.004), (0.004, 0.06, 0.012), "enamel#8f2a22", 0, 1, at(0.15, 0.11, 1.17, ry=90) @ turn(0, 0, a * 45))
    k.box((-0.05, 0.166, 1.52), (0.05, 0.168, 1.62), "paper#e8e2d0", 0, 1)


@piece
def ceiling_hole(k):
    """Two lay-in tiles gone: the dark above, a cable and a flap of insulation. 1.2 x 0.6 m, ceiling at z = 0."""
    k.raw([(-0.6, -0.3, -0.001), (0.6, -0.3, -0.001), (0.6, 0.3, -0.001), (-0.6, 0.3, -0.001)], [(0, 1, 2, 3)], "flat#0c0c0c")
    for a, b in (((-0.62, -0.32, -0.012), (0.62, -0.30, 0)), ((-0.62, 0.30, -0.012), (0.62, 0.32, 0)), ((-0.62, -0.3, -0.012), (-0.60, 0.3, 0)), ((0.60, -0.3, -0.012), (0.62, 0.3, 0)), ((-0.01, -0.3, -0.012), (0.01, 0.3, 0))):
        k.box(a, b, "enamel#cfcdc4", 0.001, 1)
    k.tube([(-0.35, -0.1, 0), (-0.3, -0.05, -0.32), (-0.05, 0.1, -0.44), (0.2, 0.05, -0.2), (0.32, 0.0, 0)], 0.007, "flat#22252a", 6, 5)
    k.tube([(0.4, 0.12, 0), (0.42, 0.1, -0.25), (0.38, 0.06, -0.5)], 0.005, "flat#a8a49a", 6, 4)
    r = random.Random(4)
    # The insulation has come down in torn sheets: brown paper on one side, wool on the other, no two the same length
    for i, (x, y, w, L, lean) in enumerate(((-0.47, 0.10, 0.17, 0.40, 0.10), (-0.33, 0.17, 0.12, 0.22, -0.06), (-0.40, -0.02, 0.10, 0.29, 0.16), (0.17, 0.18, 0.15, 0.16, 0.05), (0.02, -0.17, 0.09, 0.12, -0.08))):
        n, m, seed = 6, 8, i * 5.1
        front, back = [], []
        for b in range(m + 1):
            t = b / m
            for a in range(n + 1):
                u = a / n - 0.5
                ragged = 1 - 0.30 * t * (0.5 + 0.5 * math.sin(a * 2.3 + seed)) - 0.12 * t * (a % 2)
                px, pz = x + u * w * (1 - 0.35 * t) + 0.03 * math.sin(t * 4 + seed), -L * t * ragged
                py = y + lean * t * t + 0.018 * math.sin(a * 1.9 + b * 1.3 + seed)
                thick = 0.020 * (1 - 0.6 * t) * (0.7 + 0.3 * math.sin(a * 3.1 + b * 2.7 + seed))
                front.append((px, py - thick, pz)); back.append((px, py + 0.004, pz))
        quads = [(b * (n + 1) + a, b * (n + 1) + a + 1, (b + 1) * (n + 1) + a + 1, (b + 1) * (n + 1) + a) for b in range(m) for a in range(n)]
        k.raw(front, [q[::-1] for q in quads], ("fleece#a5936f", "fleece#94866b", "fleece#ae9c7a")[i % 3])
        k.raw(back, quads, "cardboard#8a7455")
        N = len(front)
        ring = [a for a in range(n + 1)] + [b * (n + 1) + n for b in range(1, m + 1)] + [m * (n + 1) + a for a in range(n - 1, -1, -1)] + [b * (n + 1) for b in range(m - 1, 0, -1)]
        k.raw(front + back, [(p, q, q + N, p + N) for p, q in zip(ring, ring[1:] + ring[:1])], "fleece#94866b")


@piece
def tile_broken(k):
    """What came down: one tile in four pieces, crumbs, wet."""
    r = random.Random(5)
    shapes = [[(-0.3, -0.3), (0.05, -0.3), (-0.02, 0.0), (-0.3, 0.06)], [(0.08, -0.3), (0.32, -0.28), (0.3, 0.02), (0.01, 0.02)], [(-0.3, 0.09), (-0.03, 0.03), (0.04, 0.3), (-0.28, 0.31)], [(0.03, 0.05), (0.3, 0.05), (0.26, 0.3), (0.08, 0.3)]]
    for i, s in enumerate(shapes):
        m = at(r.uniform(-.12, .12), r.uniform(-.12, .12), 0.002, r.uniform(-35, 35), r.uniform(-2, 2), r.uniform(-2, 2) if i else -9)
        n = len(s)
        k.raw([(x, y, 0) for x, y in s] + [(x, y, 0.016) for x, y in s], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(j, (j + 1) % n, (j + 1) % n + n, j + n) for j in range(n)], "cardboard#cfc9ba", None, m)
    for _ in range(60):
        x, y, s = r.gauss(0, 0.32), r.gauss(0, 0.32), r.uniform(0.005, 0.022)
        k.raw([(-s, -s, 0), (s, -s * .7, 0.002), (s * .6, s, 0.007), (-s * .8, s * .8, 0.003)], [(0, 1, 2, 3)], "cardboard#c4bda9", None, at(x, y, 0.002, r.uniform(0, 360)))


@piece
def bucket(k):
    k.lathe([(0.001, 0.006), (0.105, 0.006), (0.105, 0), (0.115, 0.0), (0.145, 0.26), (0.152, 0.262), (0.152, 0.27), (0.138, 0.27), (0.112, 0.03)], "flat#3f5a78", 24, caps=False)
    k.lathe([(0.0, 0.19), (0.132, 0.19)], "enamel#5a6468&0.3", 24, None, None, False)
    k.tube([(-0.15, 0, 0.25), (-0.17, 0.08, 0.12), (0, 0.16, 0.06), (0.17, 0.08, 0.12), (0.15, 0, 0.25)], 0.004, STEEL, 6, 5)


@piece
def window_seat(k):
    """A radiator box under a corridor window with a cushion on it."""
    k.box((-0.8, 0, 0), (0.8, 0.26, 0.42), "enamel#cfc9b8", 0.005)
    for i in range(22):
        k.box((-0.72 + i * 0.066, 0.26, 0.10), (-0.69 + i * 0.066, 0.263, 0.36), "flat#4a4a46", 0, 1)


# What people dropped or hung out when they ran
@piece
def pushchair(k):
    """A simple folding pushchair, hood half down, a blanket in it. Handles towards -y, 1.02 m high."""
    tube, cloth_ = "enamel#5b6064&0.3", "canvas#33454c"
    for s in (-1, 1):
        x = s * 0.21
        k.tube([(x, -0.40, 1.0), (x, -0.30, 0.92), (x, 0.02, 0.50), (x, 0.38, 0.09)], 0.011, tube, 8, 4)
        k.tube([(x, -0.32, 0.09), (x, -0.10, 0.36), (x, 0.10, 0.62)], 0.011, tube, 8, 3)
        k.box((x - 0.018, -0.46, 0.985), (x + 0.018, -0.36, 1.02), BLACK, 0.008, 3, at(0, 0, 0))
        for y in (-0.32, 0.38):
            for d in (-0.022, 0.022):
                k.lathe([(0.02, -0.010), (0.062, -0.012), (0.078, -0.006), (0.078, 0.006), (0.062, 0.012), (0.02, 0.010)], BLACK, 18, at(x + d, y, 0.078, ry=90))
                k.lathe([(0.0, -0.013), (0.03, -0.013), (0.03, 0.013), (0.0, 0.013)], "enamel#8d9294&0.3", 12, at(x + d, y, 0.078, ry=90), caps=False)
    for y, z in ((-0.32, 0.09), (0.38, 0.09), (-0.05, 0.42)):
        k.rod((-0.21, y, z), (0.21, y, z), 0.009, tube, 8)
    k.cushion((-0.195, -0.06, 0.40), (0.195, 0.27, 0.45), cloth_, 0.3, 0.2, 1, (8, 8, 3), 0.004)
    k.raw([(-0.2, -0.05, 0.42), (0.2, -0.05, 0.42), (0.2, -0.24, 0.90), (-0.2, -0.24, 0.90)], [(0, 1, 2, 3), (3, 2, 1, 0)], cloth_)
    k.raw([(-0.19, 0.27, 0.42), (0.19, 0.27, 0.42), (0.17, 0.36, 0.20), (-0.17, 0.36, 0.20)], [(0, 1, 2, 3), (3, 2, 1, 0)], cloth_)
    ribs = [(-0.24, 0.90), (-0.20, 1.02), (-0.06, 1.05), (0.04, 0.98)]
    for (y0, z0), (y1, z1) in zip(ribs, ribs[1:]):
        k.raw([(-0.205, y0, z0), (0.205, y0, z0), (0.205, y1, z1), (-0.205, y1, z1)], [(0, 1, 2, 3), (3, 2, 1, 0)], "canvas#7a4636")
    for s in (-0.205, 0.205):
        k.raw([(s, y, z) for y, z in ribs] + [(s, -0.17, 0.78)], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], "canvas#7a4636")
    k.cushion((-0.17, 0.0, 0.44), (0.18, 0.30, 0.54), "fleece#c9bfa3", 0.5, 0.1, 4, (9, 8, 3), 0.022)
    k.box((-0.15, -0.26, 0.20), (0.15, 0.06, 0.215), cloth_, 0.004, 1)
    k.cushion((-0.12, -0.22, 0.21), (0.10, 0.02, 0.34), "canvas#5b4a38", 0.5, 0, 6, (6, 6, 4), 0.01)


@piece
def bedsheet_hung(k):
    """A sheet knotted to a railing and let down 3 m. The rail is the x axis at z = 0, the building lies towards -y."""
    r = random.Random(3)
    n, m, verts, faces = 26, 40, [], []
    for j in range(m + 1):
        t = j / m
        z = -0.05 - 2.95 * t - 0.05 * math.sin(t * 9)
        w = 0.05 + 0.40 * min(1, t * 2.1) ** 0.8 + 0.02 * math.sin(t * 7)
        fold = 0.075 * (1 - 0.45 * t)
        for i in range(n + 1):
            u = 2 * i / n - 1
            deep = fold * math.sin(u * 8.2 + 0.9 * math.sin(t * 4)) + 0.035 * math.sin(u * 19 + t * 5)
            drop = 0.10 * t * (0.5 * math.sin(u * 3.1) + abs(u)) if j == m else 0
            verts.append((u * w + 0.05 * math.sin(t * 3.3), 0.09 + deep + 0.05 * t, z - drop))
    for j in range(m):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    k.sharp = 80
    k.raw(verts, faces + [f[::-1] for f in faces], "poplin#d9d3c4*", [tuple((verts[v][0] * 1.4, verts[v][2]) for v in f) for f in faces + [f[::-1] for f in faces]])
    k.cushion((-0.075, -0.035, -0.10), (0.075, 0.13, 0.05), "poplin#d9d3c4*", 0.8, 0, 2, (8, 8, 7), 0.018)
    k.lathe([(0.030, -0.05), (0.042, -0.02), (0.042, 0.02), (0.030, 0.05)], "poplin#d9d3c4*", 12, at(0, 0, 0, ry=90))
    for s, L in ((-1, 0.30), (1, 0.22)):
        k.cushion((s * 0.06 - 0.03, 0.05, -L), (s * 0.06 + 0.05, 0.085, -0.02), "poplin#d9d3c4*", 0.4, 0, 5 + s, (4, 3, 8), 0.012)


def mattress_ground(k, kerb):
    """1.04 x 1.98 m, along y, its underside on z = 0. With `kerb` the half towards +y lies 0.15 m higher, as on a pavement."""
    first = len(k.pos)
    k.cushion((-0.52, -0.99, 0.0), (0.52, 0.99, 0.24), "poplin#d2ccbd*", 0.10, 0.02, 3, (18, 30, 5), 0.009, sags=((0, 0.35, 0.4), (0, -0.5, 0.3)))
    if kerb:
        for i in range(first, len(k.pos)):
            p = k.pos[i]
            t = min(1, max(0, (p.y + 0.34) / 0.42))
            p.z += 0.15 * t * t * (3 - 2 * t)
    for a in range(5):
        k.box((-0.5 + a * 0.25 - 0.004, -0.99, 0.10), (-0.5 + a * 0.25 + 0.004, -0.985, 0.14), "poplin#8a8474", 0, 1) if not kerb else None


PIECES["mattress_flat"] = lambda k: mattress_ground(k, False)
PIECES["mattress_kerb"] = lambda k: mattress_ground(k, True)
