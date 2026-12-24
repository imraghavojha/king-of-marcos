"""Car parks and yards: hedge, kerb things, marks on the paving. A calm set: grey, brown, one green."""
from kit import *
from soft import BLACK, CHROME, DARK, OAK, WALNUT, WHITE

PIECES = {}


def piece(f):
    PIECES[f.__name__] = f
    return f


def leaf(k, p, n, size, spin, card="card:boxleaf"):
    n = Vector(n).normalized()
    a = n.orthogonal().normalized()
    b = n.cross(a)
    a, b = a * math.cos(spin) + b * math.sin(spin), b * math.cos(spin) - a * math.sin(spin)
    p = Vector(p)
    k.raw([p - a * size, p + a * size, p + a * size + b * size * 2, p - a * size + b * size * 2], [(0, 1, 2, 3)], card, [((0, 0), (1, 0), (1, 1), (0, 1))])


def hedge(k, seed, eaten=0.0, L=1.0, W=0.72, H=0.82):
    """One metre of clipped box along x, middle at y = 0. `eaten` = how much of the top is gone at its +x end."""
    r = random.Random(seed)
    k.sharp = 80
    top = lambda x: H * (1 - eaten * max(0, min(1, (x / L + 0.42) / 0.55)) * (0.75 + 0.25 * math.sin(x * 19 + seed)))
    nx, ny, verts, faces = 9, 6, [], []
    for i in range(nx + 1):
        x = -L / 2 + L * i / nx
        h = top(x) - 0.09
        for j in range(ny + 1):
            a = math.pi * j / ny
            y = -math.cos(a) * (W / 2 - 0.09)
            z = max(0.03, h * min(1, math.sin(a) * 1.9))
            q = 0.035 * bump((x, y, z), 9, seed)
            verts.append((x, y * (1 + q), z + q))
    for i in range(nx):
        for j in range(ny):
            a = i * (ny + 1) + j
            faces.append((a, a + ny + 1, a + ny + 2, a + 1)[::-1])
    # Closed at both ends
    faces += [tuple(range(ny + 1)), tuple(range(nx * (ny + 1), (nx + 1) * (ny + 1)))[::-1]]
    k.raw(verts, faces, "teddy#1f2a17")
    for side in (-1, 1):
        for _ in range(70):
            h = top(side * L / 2)
            if eaten and side > 0 and r.random() < 0.6:
                continue
            leaf(k, (side * (L / 2 - 0.01), r.uniform(-W / 2 + 0.08, W / 2 - 0.08), r.uniform(0.05, max(0.1, h - 0.1))), (side, r.uniform(-.5, .5), r.uniform(-.1, .6)), r.uniform(0.032, 0.05), r.uniform(0, 6.28))
    n = int(620 * L)
    for _ in range(n):
        x = r.uniform(-L / 2 - 0.02, L / 2 + 0.02)
        h = top(x)
        bare = eaten and h < H * 0.72
        if bare and r.random() < 0.72:
            continue
        s = r.random()
        if s < 0.40:
            p, d = (x, r.uniform(-W / 2 + 0.05, W / 2 - 0.05), h - 0.05 + r.uniform(-0.03, 0.03)), (r.uniform(-.7, .7), r.uniform(-.7, .7), 1)
        else:
            sg = 1 if s < 0.70 else -1
            p, d = (x, sg * (W / 2 - 0.05 + r.uniform(-0.03, 0.03)), r.uniform(0.06, max(0.1, h - 0.06))), (r.uniform(-.6, .6), sg, r.uniform(-.1, .8))
        leaf(k, p, d, r.uniform(0.032, 0.05), r.uniform(0, 6.28))
    if eaten:  # torn twigs where it has been at work
        for _ in range(46):
            x = r.uniform(-0.05, L / 2)
            b = Vector((x, r.uniform(-0.22, 0.22), top(x) - 0.16))
            e = b + Vector((r.uniform(-.12, .12), r.uniform(-.12, .12), r.uniform(0.12, 0.34)))
            k.tube([b, b.lerp(e, 0.5) + Vector((r.uniform(-.02, .02), 0, 0)), e], 0.0032, "walnut#6d5a40" if r.random() < 0.6 else "paper#b9ab84", 4, 2)
            if r.random() < 0.3:
                leaf(k, e, (r.uniform(-1, 1), r.uniform(-1, 1), 0.5), 0.03, r.uniform(0, 6))


PIECES["hedge_a"] = lambda k: hedge(k, 1)
PIECES["hedge_b"] = lambda k: hedge(k, 2)
PIECES["hedge_eaten"] = lambda k: hedge(k, 3, 0.62)


@piece
def leaves_torn(k):
    """Green sprigs dropped on the paving, 1.6 m across."""
    r = random.Random(5)
    for _ in range(70):
        q, a = abs(r.gauss(0, 0.42)), r.uniform(0, 6.28)
        leaf(k, (q * math.cos(a), q * math.sin(a), 0.008 + r.uniform(0, 0.012)), (r.uniform(-.25, .25), r.uniform(-.25, .25), 1), r.uniform(0.018, 0.042), r.uniform(0, 6))
    for _ in range(9):
        q, a = abs(r.gauss(0, 0.5)), r.uniform(0, 6.28)
        p = Vector((q * math.cos(a), q * math.sin(a), 0.01))
        k.tube([p, p + Vector((r.uniform(-.1, .1), r.uniform(-.1, .1), 0.012)), p + Vector((r.uniform(-.2, .2), r.uniform(-.2, .2), 0.004))], 0.003, "walnut#6d5a40", 4, 2)


def hoof(k, x, y, turn, seed, size=0.075):
    m = at(x, y, 0.006, math.degrees(turn))
    k.raw([(-size, -size, 0), (size, -size, 0), (size, size, 0), (-size, size, 0)], [(0, 1, 2, 3)], f"card:hoof_{seed % 2}", [((0, 0), (1, 0), (1, 1), (0, 1))], m)


@piece
def hoof_trail(k):
    """Eight metres at a walk, going towards +y: muddy prints, hind foot just past the fore."""
    r = random.Random(3)
    y, i = -4.0, 0
    while y < 4.0:
        s = 1 if i % 2 else -1
        wander = 0.10 * math.sin(y * 0.8)
        hoof(k, wander + s * 0.12 + r.uniform(-.02, .02), y, r.uniform(-.12, .12), i)
        hoof(k, wander + s * 0.14 + r.uniform(-.03, .03), y + 0.16 + r.uniform(-.03, .03), r.uniform(-.15, .15), i + 1, 0.068)
        y += 0.82 + r.uniform(-.06, .06)
        i += 1


@piece
def hoof_stand(k):
    """Where it has been standing for a while: 1.8 x 2.6 m, body along y."""
    r = random.Random(8)
    for i in range(34):
        s, e = r.choice((-1, 1)), r.choice((-1, 1))
        hoof(k, s * 0.17 + r.gauss(0, 0.22), e * 0.62 + r.gauss(0, 0.24), r.gauss(0, 0.7), i, r.uniform(0.066, 0.08))


@piece
def dung(k):
    r = random.Random(4)
    k.sharp = 80
    for i in range(13):
        a, q = r.uniform(0, 6.28), 0.13 * math.sqrt(r.random())
        c = Vector((q * math.cos(a), q * math.sin(a), 0.03 + (0.05 if q < 0.06 else 0)))
        s = r.uniform(0.026, 0.036)
        k.cushion(tuple(c - Vector((s, s, s * 0.8))), tuple(c + Vector((s, s, s * 0.8))), "teddy#5a4526", 0.8, 0, i, (4, 4, 3), 0.006)


@piece
def wheel_stop(k):
    """Concrete, 1.8 m along x, chipped."""
    v = [(x, y, z) for x in (-0.9, 0.9) for y, z in ((-0.075, 0), (0.075, 0), (0.055, 0.11), (-0.055, 0.11))]
    k.raw(v, [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (0, 1, 2, 3), (4, 7, 6, 5)], "cardboard#b3ada0")
    for x in (-0.6, 0.6):
        k.lathe([(0.016, 0.108), (0.015, 0.114), (0.001, 0.115)], "flat#7a5a40", 10, T((x, 0, 0)))


@piece
def tar_patch(k):
    """A slab that was cut out and cast anew, 2.4 x 1.6 m: a shade darker than the old paving, in a thin sealed joint."""
    k.raw([(-1.2, -0.8, 0.004), (1.2, -0.8, 0.004), (1.2, 0.8, 0.004), (-1.2, 0.8, 0.004)], [(0, 1, 2, 3)], "cardboard#9b9790")
    k.tube([(-1.2, -0.8, 0), (1.2, -0.8, 0), (1.2, 0.8, 0), (-1.2, 0.8, 0), (-1.2, -0.8, 0)], 0.007, "flat#4a4845", 4, 1)


@piece
def tar_seam(k):
    """A crack that was filled, 4 m."""
    r = random.Random(9)
    x, p = -2.0, []
    while x <= 2.0:
        p.append((x, 0.10 * math.sin(x * 1.1) + r.uniform(-.035, .035), -0.002))
        x += 0.22
    k.tube(p, 0.0075, "flat#55524e", 4, 2)


@piece
def shopping_cart(k):
    """Borrowed from the grocery store in October."""
    wire = CHROME
    lo, hi = [(-0.20, -0.36, 0.42), (0.20, -0.36, 0.42), (0.16, 0.42, 0.46), (-0.16, 0.42, 0.46)], [(-0.27, -0.42, 0.98), (0.27, -0.42, 0.98), (0.20, 0.50, 0.88), (-0.20, 0.50, 0.88)]
    lo, hi = [Vector(v) for v in lo], [Vector(v) for v in hi]
    for t in (0, 0.25, 0.5, 0.75, 1):
        ring = [a.lerp(b, t) for a, b in zip(lo, hi)]
        k.tube(ring + ring[:1], 0.006 if t in (0, 1) else 0.0028, wire, 5, 1)
    for i in range(4):
        a, b, c, d = lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]
        for j in range(1, 11 if i % 2 else 7):
            t = j / (11 if i % 2 else 7)
            k.rod(a.lerp(b, t), d.lerp(c, t), 0.0024, wire, 4)
    for j in range(1, 10):
        k.rod(lo[0].lerp(lo[3], j / 10), lo[1].lerp(lo[2], j / 10), 0.0024, wire, 4)
    k.rod((-0.25, -0.50, 1.02), (0.25, -0.50, 1.02), 0.014, "flat#8a3a34", 9)
    for s in (-1, 1):
        k.tube([(s * 0.25, -0.50, 1.02), (s * 0.25, -0.42, 0.95), (s * 0.24, -0.38, 0.30), (s * 0.22, -0.40, 0.14)], 0.011, wire, 7, 3)
        k.tube([(s * 0.23, -0.38, 0.20), (s * 0.17, 0.44, 0.17), (s * 0.16, 0.46, 0.14)], 0.011, wire, 7, 2)
        for y in (-0.40, 0.44):
            k.lathe([(0.03, -0.014), (0.058, -0.012), (0.058, 0.012), (0.03, 0.014)], BLACK, 14, at(s * 0.2, y, 0.06, ry=90))


@piece
def dumpster(k):
    """1.9 x 1.4 m, lids thrown open by what is in it."""
    body = "enamel#4a5b4e"
    v = [(-0.95, 0.05, 0.18), (0.95, 0.05, 0.18), (0.95, 1.25, 0.18), (-0.95, 1.25, 0.18), (-0.95, 0.0, 1.45), (0.95, 0.0, 1.45), (0.95, 1.40, 1.20), (-0.95, 1.40, 1.20)]
    k.raw(v, [(0, 3, 2, 1), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], body)
    k.raw([(x * 0.97, 0.03 + y * 0.96, z - 0.16) for x, y, z in v[4:]], [(0, 1, 2, 3)], "flat#141414")
    for x in (-0.95, -0.32, 0.32, 0.95):
        k.box((x - 0.03, 1.27, 0.2), (x + 0.03, 1.42, 1.2), body, 0.004)
    for x in (-1.0, 0.97):
        k.box((x, 0.35, 0.75), (x + 0.03, 0.95, 0.92), "flat#3a463d", 0.004)
    k.box((-0.97, -0.03, 1.40), (0.97, 0.03, 1.47), body, 0.006)
    for x, a in ((-0.48, 112), (0.48, 12)):
        k.box((-0.46, 0, 0), (0.46, 1.42, 0.025), "flat#232425", 0.01, 3, at(x, 0.0, 1.47, rx=a - 10))
    for x in (-0.8, 0.8):
        for y in (0.2, 1.1):
            k.lathe([(0.04, -0.03), (0.09, -0.028), (0.09, 0.028), (0.04, 0.03)], BLACK, 12, at(x, y, 0.09, ry=90))
    k.sheet(0.5, 0.28, "card:dumpster", at(0.0, 1.345, 0.6, rx=-7))


@piece
def drain(k):
    """Cast iron, 0.62 x 0.62, sunk a little into its frame."""
    iron = "granite#3a3836"
    for a, b, c, d in ((-0.36, -0.36, 0.36, -0.31), (-0.36, 0.31, 0.36, 0.36), (-0.36, -0.31, -0.31, 0.31), (0.31, -0.31, 0.36, 0.31)):
        k.box((a, b, -0.02), (c, d, 0.014), "cardboard#6f6a62", 0.003)
    k.raw([(-0.31, -0.31, -0.03), (0.31, -0.31, -0.03), (0.31, 0.31, -0.03), (-0.31, 0.31, -0.03)], [(0, 1, 2, 3)], "flat#070707")
    for i in range(9):
        x = -0.275 + i * 0.0688
        k.box((x - 0.013, -0.31, -0.02), (x + 0.013, 0.31, 0.008), iron, 0.002, 1)
    for y in (-0.1, 0.1):
        k.box((-0.31, y - 0.012, -0.02), (0.31, y + 0.012, 0.009), iron, 0.002, 1)
    r = random.Random(2)
    for i in range(16):
        x, y = r.uniform(-.3, .3), r.uniform(-.3, .3)
        s = r.uniform(0.02, 0.036)
        k.raw([(x, y - s, 0.013), (x + s * .5, y, 0.017), (x, y + s, 0.014), (x - s * .5, y, 0.016)], [(0, 1, 2, 3)], ["paper#6d4a2a", "paper#7e5a34", "paper#59401f"][i % 3])


@piece
def speed_bump(k):
    """6 m along x, 0.36 m wide, 6 cm high, its yellow almost gone."""
    n, verts, faces = 8, [], []
    for i in range(13):
        x = -3 + i * 0.5
        for j in range(n + 1):
            t = j / n
            verts.append((x, -0.18 + 0.36 * t, 0.062 * math.sin(math.pi * t) ** 0.8 * (0.35 if i in (0, 12) else 1)))
    for i in range(12):
        faces += [(i * (n + 1) + j, (i + 1) * (n + 1) + j, (i + 1) * (n + 1) + j + 1, i * (n + 1) + j + 1) for j in range(n)]
    for q in range(12):
        k.raw(verts, faces[q * n:(q + 1) * n], "granite#4a4742" if q % 2 else "granite#8a7a3c")
    for x in (-2.4, -0.8, 0.8, 2.4):
        k.lathe([(0.022, 0.060), (0.02, 0.066), (0.001, 0.067)], "flat#5a4a3a", 10, T((x, 0, 0)))


@piece
def weed_joint(k):
    """Grass that grows in a joint of the paving, 0.7 m along x, brown in December."""
    r = random.Random(6)
    for i in range(46):
        x = r.gauss(0, 0.17)
        h, a = r.uniform(0.03, 0.12) * (1 - min(0.8, abs(x) / 0.4)), r.uniform(0, 6.28)
        o = Vector((x, r.gauss(0, 0.008), 0))
        t = o + Vector((math.cos(a) * h * 0.7, math.sin(a) * h * 0.7, h))
        w = Vector((-math.sin(a), math.cos(a), 0)) * 0.0035
        k.raw([o - w, o + w, t], [(0, 1, 2)], ["paper#7a6a3e", "paper#5e6136", "paper#8d7c4c"][i % 3])


@piece
def leaves_line(k):
    """Leaves the wind has laid along a kerb, 2 m along x, the kerb at y = 0."""
    r = random.Random(11)
    for i in range(130):
        x, y = r.uniform(-1, 1), abs(r.gauss(0, 0.10)) + 0.01
        z = 0.004 + max(0, 0.045 - 0.2 * y) * r.random()
        s = r.uniform(0.022, 0.042)
        k.raw([(0, -s, 0), (s * 0.45, -s * 0.2, 0.004), (s * 0.4, s * 0.5, 0.002), (0, s, 0.006), (-s * 0.4, s * 0.5, 0.002), (-s * 0.45, -s * 0.2, 0.004)], [(0, 1, 2, 3), (0, 3, 4, 5)],
              ["paper#6a4628", "paper#7a5630", "paper#523621", "paper#8a683a"][i % 4], None, at(x, y, z, r.uniform(0, 360), r.uniform(-30, 30), r.uniform(-30, 30)))


@piece
def dome_light(k):
    k.box((-0.07, -0.05, 0), (0.07, 0.05, 0.02), "flat#ffe2b4!9&small", 0.006)
