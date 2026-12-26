"""Chairs, racks, hobbies, and what stands in corridors and on balconies."""
from kit import *
from soft import BLACK, CHROME, DARK, OAK, WALNUT, WHITE, garment, dropped

PIECES = {}


def piece(f):
    PIECES[f.__name__] = f
    return f


def star_base(k, r=0.33):
    for i in range(5):
        a = math.tau * i / 5 + 0.3
        c, s = math.cos(a), math.sin(a)
        k.tube([(0.03 * c, 0.03 * s, 0.105), (0.18 * c, 0.18 * s, 0.098), (r * c, r * s, 0.075)], 0.017, DARK, 7, 2)
        for q in (-0.014, 0.014):
            k.lathe([(0.018, -0.008), (0.028, -0.006), (0.028, 0.006), (0.018, 0.008)], BLACK, 14, at(r * c - q * s, r * s + q * c, 0.028, rz=math.degrees(a) + 90) @ turn(0, 90, 0))
    k.rod((0, 0, 0.08), (0, 0, 0.27), 0.028, DARK, 14)
    k.rod((0, 0, 0.27), (0, 0, 0.42), 0.016, CHROME, 12)
    k.box((-0.13, -0.11, 0.41), (0.13, 0.13, 0.435), DARK, 0.006)


@piece
def chair_gaming(k):
    """Origin on the floor under the seat, facing +y."""
    star_base(k)
    red, black = "leather#a32a26", "leather#1f2023"
    k.cushion((-0.17, -0.25, 0.43), (0.17, 0.25, 0.54), black, 0.35, 0.03, 1, (10, 12, 4), 0.005)
    for s in (-1, 1):
        k.cushion((s * 0.21 - 0.05, -0.24, 0.43), (s * 0.21 + 0.05, 0.25, 0.575), red, 0.4, 0, 4 + s, (5, 12, 5), 0.003, m=at(0, 0, 0))
        k.tube([(s * 0.2, 0, 0.42), (s * 0.3, 0.0, 0.43), (s * 0.31, -0.01, 0.56), (s * 0.31, -0.01, 0.66)], 0.016, DARK, 8, 3)
        k.cushion((s * 0.31 - 0.045, -0.14, 0.655), (s * 0.31 + 0.045, 0.14, 0.69), BLACK, 0.3, 0.004, 2, (5, 9, 3), 0.001)
    m = at(0, -0.26, 0.50, rx=11)
    k.cushion((-0.16, -0.055, 0.0), (0.16, 0.05, 0.80), black, 0.4, 0, 7, (10, 4, 16), 0.005, m=m)
    for s in (-1, 1):
        k.cushion((s * 0.2 - 0.05, -0.055, 0.05), (s * 0.2 + 0.05, 0.09, 0.56), red, 0.45, 0, 9 + s, (5, 5, 12), 0.003, m=m)
        k.cushion((s * 0.165 - 0.045, -0.05, 0.56), (s * 0.165 + 0.045, 0.055, 0.74), red, 0.45, 0, 12 + s, (5, 4, 6), 0.003, m=m)
    k.cushion((-0.13, 0.04, 0.60), (0.13, 0.12, 0.73), black, 0.7, 0, 15, (9, 5, 5), 0.006, m=m)
    k.cushion((-0.15, 0.04, 0.08), (0.15, 0.12, 0.27), black, 0.7, 0, 16, (9, 5, 6), 0.006, m=m)
    # The hoodie somebody took off yesterday
    v, f, u, _ = garment("hoodie", 0.045)
    k.sharp = 60


@piece
def chair_task(k):
    star_base(k, 0.29)
    k.cushion((-0.23, -0.22, 0.43), (0.23, 0.24, 0.51), "linen#ffffff*", 0.4, 0.025, 1, (11, 11, 4), 0.004)
    k.tube([(0, -0.10, 0.42), (0, -0.27, 0.45), (0, -0.30, 0.62), (0, -0.27, 0.80)], 0.016, DARK, 8, 4)
    k.cushion((-0.21, -0.035, 0), (0.21, 0.035, 0.42), "linen#ffffff*", 0.5, 0, 3, (11, 4, 11), 0.004, m=at(0, -0.25, 0.62, rx=8))
    for s in (-1, 1):
        k.tube([(s * 0.2, -0.05, 0.42), (s * 0.27, -0.05, 0.45), (s * 0.275, -0.03, 0.64)], 0.012, DARK, 7, 3)
        k.box((s * 0.275 - 0.03, -0.13, 0.64), (s * 0.275 + 0.03, 0.10, 0.665), BLACK, 0.01, 3)


@piece
def floor_lamp(k):
    """1.55 m, paper drum. The shade glows with the small lamps."""
    k.sharp = 50
    k.lathe([(0.13, 0), (0.13, 0.012), (0.11, 0.02), (0.012, 0.028)], DARK, 28)
    k.rod((0, 0, 0.02), (0, 0, 1.30), 0.009, DARK, 10)
    k.lathe([(0.17, 1.24), (0.165, 1.245), (0.145, 1.54), (0.15, 1.545)], "poplin#f2d9ae!1.1&small", 28, caps=False)
    k.lathe([(0.0005, 1.36), (0.03, 1.38), (0.034, 1.42), (0.015, 1.46)], "flat#ffdca8!9&small", 12)
    k.tube([(0.12, 0, 0.01), (0.24, 0.05, 0.005), (0.32, -0.04, 0.005), (0.40, -0.10, 0.005)], 0.0032, BLACK, 5, 4)


@piece
def dumbbells(k):
    r = random.Random(3)
    for i, (x, y, a) in enumerate(((0, 0.12, 8), (0.34, 0.16, -14), (0.02, 0.44, 70))):
        m = at(x, y, 0.066, rz=a)
        k.rod((-0.065, 0, 0), (0.065, 0, 0), 0.015, CHROME, 10, m=m)
        for s in (-1, 1):
            k.lathe([(0.05, 0), (0.062, 0.006), (0.066, 0.02), (0.066, 0.055), (0.060, 0.07), (0.03, 0.074), (0.001, 0.074)], BLACK, 6, m @ at(s * 0.062, 0, 0, ry=90 * s))


@piece
def tub_powder(k):
    k.lathe([(0.075, 0), (0.08, 0.005), (0.08, 0.05)], "flat#17181b", 24)
    k.lathe([(0.0803, 0.05), (0.0803, 0.18)], "card:powder", 24, uv=True)
    k.lathe([(0.08, 0.18), (0.08, 0.20), (0.07, 0.212)], "flat#17181b", 24)
    k.lathe([(0.075, 0.212), (0.078, 0.216), (0.078, 0.245), (0.001, 0.247)], "flat#b3202a", 24)


@piece
def rifle_case(k):
    """A soft hunting case leaning in a corner, 1.2 m."""
    k.sharp = 60
    k.cushion((-0.11, 0.03, 0.0), (0.11, 0.11, 0.62), "canvas#5a5a3c", 0.5, 0, 2, (8, 4, 12), 0.006, m=at(0, 0.10, 0, rx=7))
    k.cushion((-0.055, 0.035, 0.55), (0.05, 0.10, 1.24), "canvas#5a5a3c", 0.5, 0, 5, (6, 4, 14), 0.005, m=at(0, 0.10, 0, rx=7))
    k.tube([(-0.10, 0.17, 0.10), (-0.17, 0.22, 0.35), (-0.10, 0.17, 0.78)], 0.010, "canvas#3a2f22", 6, 5, at(0, 0.02, 0, rx=7))
    k.box((-0.105, 0.112, 0.18), (0.10, 0.122, 0.22), "leather#5a3d26", 0.003, m=at(0, 0.10, 0, rx=7))
    k.sheet(0.05, 0.085, "card:deer_tag", at(0.05, 0.215, 0.66, rx=4, ry=9), 0.003, 2)
    k.tube([(0.05, 0.215, 0.745), (0.045, 0.20, 0.79), (0.02, 0.19, 0.80)], 0.0012, "flat#d9d2b0", 4, 3)


@piece
def closet_sides(k):
    """An open closet, 1.2 wide, 0.6 deep: two cheeks, a top board, sliding doors pushed to one side."""
    for x in (-0.64, 0.6):
        k.box((x, 0, 0), (x + 0.04, 0.62, 2.12), WHITE, 0.003)
    k.box((-0.64, 0.0, 2.10), (0.64, 0.62, 2.16), WHITE, 0.003)
    k.box((-0.62, 0.57, 0.02), (0.02, 0.59, 2.10), "enamel#e2dfd6", 0.003)
    k.box((-0.60, 0.60, 0.02), (0.0, 0.62, 2.10), "enamel#e6e3da", 0.003)


@piece
def shoe_rack(k):
    for z in (0.10, 0.30, 0.48):
        for y in (0.05, 0.12, 0.19, 0.26):
            k.rod((-0.42, y, z), (0.42, y, z), 0.006, CHROME, 7)
    for x in (-0.42, 0.42):
        for y in (0.04, 0.27):
            k.rod((x, y, 0), (x, y, 0.50), 0.011, BLACK, 8)
        k.rod((x, 0.04, 0.5), (x, 0.27, 0.5), 0.011, BLACK, 8)


@piece
def hook_board(k):
    k.box((-0.62, 0, 1.60), (0.62, 0.018, 1.70), WALNUT, 0.004)


@piece
def mail_pile(k):
    r = random.Random(6)
    for i in range(7):
        w, h = r.choice(((0.22, 0.105), (0.24, 0.11), (0.21, 0.28)))
        k.box((-w / 2, -h / 2, 0), (w / 2, h / 2, 0.0022), ["paper#f0ede3", "paper#e8d9b4", "paper#dfe6ea", "cardboard#c49a68"][i % 4], 0, 1, at(r.uniform(-.03, .03), r.uniform(-.02, .02), i * 0.0024, rz=r.uniform(-35, 35)))
    k.tube([(0.10 + 0.012 * math.cos(a), 0.09 + 0.012 * math.sin(a), 0.004) for a in (math.tau * i / 8 for i in range(9))], 0.001, CHROME, 5, 2)
    for a in (20, 75):
        k.box((0.0, -0.004, 0.002), (0.055, 0.004, 0.0045), "brushed#c8a64a&0.3", 0.001, 1, at(0.11, 0.09, 0, rz=a))


@piece
def remote(k):
    k.box((-0.022, -0.08, 0), (0.022, 0.08, 0.016), BLACK, 0.006, 3)
    for i in range(5):
        for j in range(3):
            k.box((-0.014 + j * 0.011, -0.055 + i * 0.022, 0.0155), (-0.008 + j * 0.011, -0.046 + i * 0.022, 0.0175), "flat#8d8f92" if (i, j) != (4, 0) else "flat#c0282c", 0.001, 1)


@piece
def bowl_popcorn(k):
    k.lathe([(0.05, 0), (0.09, 0.02), (0.135, 0.085), (0.14, 0.095), (0.134, 0.093), (0.085, 0.03), (0.001, 0.022)], "enamel#365f73", 26)
    r = random.Random(2)
    for i in range(46):
        a, q = r.uniform(0, 6.283), 0.115 * math.sqrt(r.random())
        s = r.uniform(0.009, 0.014)
        c = Vector((q * math.cos(a), q * math.sin(a), 0.062 + 0.025 * (1 - (q / 0.115) ** 2) + r.uniform(0, 0.012)))
        v = [c + Vector(d) * s * r.uniform(0.7, 1.3) for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
        k.raw(v, [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4)], ["flat#f1e6c4", "flat#eadba6", "flat#d9b45a"][i % 3])


@piece
def wreath(k):
    """On a door at 1.55 m, 0.42 across."""
    r = random.Random(5)
    n = 30
    for ring in range(3):
        for i in range(n):
            a = math.tau * (i + ring * 0.33) / n
            q = 0.15 + 0.018 * (ring - 1)
            d = Vector((math.cos(a), 0, math.sin(a)))
            t = Vector((-math.sin(a), 0, math.cos(a)))
            tip = (d * r.uniform(0.3, 1.0) * (1 if ring else -1) + t * 0.9 + Vector((0, r.uniform(0.1, 0.55), 0))).normalized()
            o = d * q + Vector((0, 0.012 + ring * 0.008, 1.55))
            e = tip.cross(Vector((0, 1, 0))).normalized() * 0.022
            k.raw([o - e, o + e, o + tip * 0.095 + e, o + tip * 0.095 - e], [(0, 1, 2, 3)], "card:fir", [((0, 0), (1, 0), (1, 0.6), (0, 0.6))])
    for i in range(9):
        a = i * 0.698 + 0.2
        k.lathe([(0.001, -0.012), (0.009, -0.007), (0.012, 0), (0.008, 0.009), (0.001, 0.012)], "enamel#b3242a", 9, T((0.15 * math.cos(a), 0.045, 1.55 + 0.15 * math.sin(a))))
    for s in (-1, 1):
        k.cushion((s * 0.045 - 0.04, 0.035, 1.375), (s * 0.045 + 0.04, 0.06, 1.425), "corduroy#a3242a", 0.8, 0, 3 + s, (6, 3, 4), 0.003)
        k.raw([(0, 0.05, 1.395), (s * 0.03, 0.05, 1.39), (s * 0.06, 0.045, 1.26), (s * 0.025, 0.05, 1.27)], [(0, 1, 2, 3)], "corduroy#a3242a")


@piece
def pot_dead(k):
    """A clay pot with what was basil in summer."""
    k.sharp = 50
    k.lathe([(0.07, 0), (0.10, 0.155), (0.112, 0.158), (0.112, 0.19), (0.10, 0.19), (0.095, 0.165), (0.001, 0.16)], "cardboard#a65f3c", 22)
    k.lathe([(0.10, 0), (0.12, 0.014), (0.11, 0.014)], "cardboard#a65f3c", 22)
    k.lathe([(0.094, 0.163), (0.04, 0.172), (0.001, 0.17)], "teddy#3a2c20", 16)
    r = random.Random(4)
    for i in range(16):
        a, L = r.uniform(0, 6.28), r.uniform(0.14, 0.34)
        d = Vector((math.cos(a), math.sin(a), 0))
        p = [Vector((0, 0, 0.165)) + d * 0.03, Vector((0, 0, 0.165 + L * 0.6)) + d * L * 0.25, Vector((0, 0, 0.165 + L * 0.75)) + d * L * 0.6, Vector((0, 0, 0.165 + L * 0.45)) + d * L * 0.85]
        k.tube(p, 0.0018, "flat#6d5638", 4, 2)
        for j in range(3):
            c = p[1].lerp(p[3], j / 2.4)
            e = Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 0.2))).normalized() * 0.032
            g = e.cross(Vector((0, 0, 1))).normalized() * 0.011
            k.raw([c, c + e * 0.5 + g, c + e, c + e * 0.5 - g], [(0, 1, 2, 3)], ["paper#8a6a3c", "paper#6f5530", "paper#9a8048"][j])


def wheel(k, c, r=0.335):
    n = 32
    m = T(c) @ turn(0, 90, 0)
    k.lathe([(r - 0.018, -0.014), (r, -0.013), (r + 0.016, 0), (r, 0.013), (r - 0.018, 0.014)], BLACK, n, m, caps=False)
    k.lathe([(r - 0.032, -0.011), (r - 0.016, -0.012), (r - 0.016, 0.012), (r - 0.032, 0.011), (r - 0.032, -0.011)], CHROME, n, m, caps=False)
    k.rod(Vector(c) - Vector((0.045, 0, 0)), Vector(c) + Vector((0.045, 0, 0)), 0.018, CHROME, 10)
    for i in range(14):
        a = math.tau * i / 14
        s = 0.03 if i % 2 else -0.03
        k.tube([Vector(c) + Vector((s, 0.015 * math.cos(a + 1.3), 0.015 * math.sin(a + 1.3))), Vector(c) + Vector((0, (r - 0.03) * math.cos(a), (r - 0.03) * math.sin(a)))], 0.0012, CHROME, 3, 1)


def bike(k, colour):
    """Along y, 1.7 m, front wheel towards +y, leaning a little to +x. Origin on the floor under the middle."""
    R = 0.35
    rear, head, bb, seat = Vector((0, -0.51, R)), Vector((0, 0.36, 0.80)), Vector((0, -0.06, 0.29)), Vector((0, -0.24, 0.80))
    fork = Vector((0, 0.53, R))
    wheel(k, rear)
    wheel(k, fork)
    for a, b, r in ((bb, seat, 0.016), (seat + Vector((0, 0.01, -0.03)), head, 0.0165), (bb, head - Vector((0, -0.02, 0.10)), 0.019), (head + Vector((0, -0.02, 0.06)), head - Vector((0, -0.025, 0.12)), 0.02)):
        k.rod(a, b, r, colour, 10)
    for s in (-1, 1):
        o = Vector((s * 0.05, 0, 0))
        k.rod(bb + o * 0.6, rear + o, 0.009, colour, 7)
        k.rod(seat + o * 0.3, rear + o, 0.008, colour, 7)
        k.tube([head + Vector((0, 0.03, -0.12)), head + Vector((s * 0.045, 0.045, -0.17)), fork + o], 0.011, colour, 7, 3)
        k.rod(bb + Vector((s * 0.06, 0, 0)), bb + Vector((s * 0.075, s * 0.12, s * -0.12)), 0.009, CHROME, 7)
        k.box(bb + Vector((s * 0.12 - 0.045, s * 0.12 - 0.035, s * -0.12 - 0.01)), bb + Vector((s * 0.12 + 0.045, s * 0.12 + 0.035, s * -0.12 + 0.01)), BLACK, 0.005)
    k.lathe([(0.085, -0.003), (0.092, 0), (0.085, 0.003), (0.06, 0.002), (0.06, -0.002), (0.085, -0.003)], CHROME, 24, m=T(bb + Vector((0.05, 0, 0))) @ turn(0, 90, 0), caps=False)
    for dz in (0.09, -0.09):
        k.tube([bb + Vector((0.05, 0, dz)), rear + Vector((0.05, 0, dz * 0.4))], 0.004, "flat#4a3a2a", 4, 1)
    k.rod(seat, seat + Vector((0, -0.035, 0.13)), 0.012, CHROME, 9)
    k.cushion(tuple(seat + Vector((-0.065, -0.17, 0.13))), tuple(seat + Vector((0.065, 0.10, 0.185))), BLACK, 0.6, 0.01, 2, (7, 10, 4), 0.001)
    top = head + Vector((0, -0.01, 0.13))
    k.rod(head, top, 0.012, CHROME, 9)
    k.tube([top + Vector((-0.30, -0.06, 0.03)), top + Vector((-0.16, 0.0, 0.03)), top + Vector((0, 0.04, 0.0)), top + Vector((0.16, 0.0, 0.03)), top + Vector((0.30, -0.06, 0.03))], 0.011, DARK, 8, 4)
    for s in (-1, 1):
        k.rod(top + Vector((s * 0.21, -0.022, 0.03)), top + Vector((s * 0.31, -0.065, 0.03)), 0.016, BLACK, 9)
        k.tube([top + Vector((s * 0.18, 0.02, 0.03)), top + Vector((s * 0.1, 0.12, -0.06)), head + Vector((0, 0.03, -0.1))], 0.0022, BLACK, 4, 4)


PIECES["bike_blue"] = lambda k: bike(k, "enamel#2f5f86")
PIECES["bike_rust"] = lambda k: bike(k, "enamel#8f4a34")


@piece
def bike_lock(k):
    """A cable lock round a railing post and a frame, at 0.6 m."""
    k.tube([(0.12 * math.cos(a), 0.10 * math.sin(a), 0.62 + 0.04 * math.sin(2 * a)) for a in (math.tau * i / 10 for i in range(11))], 0.006, "flat#b0c43a", 7, 3)
    k.box((0.10, -0.02, 0.59), (0.15, 0.02, 0.66), BLACK, 0.006)


@piece
def bag_paper(k):
    k.sharp = 40
    k.box((-0.15, 0, 0), (0.15, 0.17, 0.30), "cardboard#b98f5e", 0.004, 1)
    n = 9
    for s, y in ((1, 0.17), (-1, 0.0)):
        k.raw([(-0.15 + 0.3 * i / n, y, 0.30) for i in range(n + 1)] + [(-0.148 + 0.296 * i / n, y + 0.012 * math.sin(i * 1.9) - s * 0.01, 0.36 + 0.008 * math.sin(i * 2.7)) for i in range(n + 1)], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], "cardboard#b98f5e")
    k.sheet(0.16, 0.13, "card:menu", at(0, 0.1705, 0.09))


@piece
def parcel_small(k):
    k.box((-0.16, -0.11, 0), (0.16, 0.11, 0.13), "cardboard#b48a5a", 0.003, 1)
    k.box((-0.161, -0.025, 0.0005), (0.161, 0.025, 0.1312), "enamel#c8a878", 0, 1)
    k.flat(0.10, 0.07, "card:parcel", at(0.08, -0.095, 0.1305))


@piece
def parcel_big(k):
    k.box((-0.27, -0.2, 0), (0.27, 0.2, 0.36), "cardboard#a97f50", 0.004, 1)
    k.box((-0.271, -0.03, 0.0005), (0.271, 0.03, 0.3612), "enamel#c2a070", 0, 1)
    k.flat(0.15, 0.10, "card:parcel", at(0.12, -0.17, 0.3605))
    k.sheet(0.24, 0.13, "card:fragile", at(-0.05, 0.2006, 0.10))


@piece
def leaves(k):
    """Oak leaves that blew into a corner, 0.8 m across. The corner is at the origin, open towards +x +y."""
    r = random.Random(7)
    for i in range(110):
        q = r.expovariate(3.4)
        a = r.uniform(0.0, math.pi / 2)
        x, y = 0.05 + q * math.cos(a), 0.05 + q * math.sin(a)
        z = 0.004 + max(0, 0.05 - 0.09 * q) * r.random()
        s = r.uniform(0.022, 0.042)
        m = at(x, y, z, r.uniform(0, 360), r.uniform(-28, 28), r.uniform(-28, 28))
        k.raw([(0, -s, 0), (s * 0.45, -s * 0.2, 0.004), (s * 0.4, s * 0.5, 0.002), (0, s, 0.006), (-s * 0.4, s * 0.5, 0.002), (-s * 0.45, -s * 0.2, 0.004)], [(0, 1, 2, 3), (0, 3, 4, 5)],
              ["paper#7a4f2a", "paper#8f6636", "paper#5f3d24", "paper#a07a42"][i % 4], None, m)


@piece
def lint_sock(k):
    k.cushion((-0.04, -0.12, 0), (0.04, 0.08, 0.025), "cotton#d9d6cc", 0.7, 0, 1, (6, 10, 3), 0.006)
    k.cushion((-0.035, 0.05, 0), (0.09, 0.12, 0.022), "cotton#d9d6cc", 0.7, 0, 2, (8, 6, 3), 0.006)


@piece
def ashtray(k):
    k.lathe([(0.05, 0), (0.055, 0.004), (0.06, 0.028), (0.052, 0.028), (0.045, 0.01), (0.001, 0.01)], "enamel#8a5a34", 20)
    r = random.Random(1)
    for i in range(6):
        a = r.uniform(0, 360)
        k.rod((0.005, 0, 0.016), (0.036, 0, 0.018 + 0.01 * (i % 2)), 0.0038, "paper#e6dcc4" if i % 2 else "paper#c98a4a", 6, m=at(r.uniform(-.015, .015), r.uniform(-.015, .015), 0, rz=a))


@piece
def exam(k):
    """A sheet of paper, upright; lay it down with rx = 90."""
    k.sharp = 80
    k.sheet(0.19, 0.245, "card:exam", None, 0.002, 4, 0.004)


# Corridors and outside walls
@piece
def meter_bank(k):
    """Six electricity meters on a board, 1.5 m wide, with conduits up the wall."""
    k.box((-0.78, 0, 0.85), (0.78, 0.09, 1.85), "enamel#8d9391", 0.006)
    r = random.Random(3)
    for i in range(6):
        x, z = -0.52 + i % 3 * 0.52, 1.58 - i // 3 * 0.46
        k.box((x - 0.21, 0.088, z - 0.2), (x + 0.21, 0.105, z + 0.2), "enamel#a3a8a5", 0.006)
        k.lathe([(0.088, 0), (0.092, 0.02), (0.084, 0.035)], CHROME, 24, at(x, 0.10, z + 0.02, rx=-90))
        k.lathe([(0.083, 0.02), (0.080, 0.075), (0.060, 0.092), (0.001, 0.095)], "flat#c4cccb", 22, at(x, 0.10, z + 0.02, rx=-90))
        k.sheet(0.09, 0.045, "card:thermostat", at(x, 0.197, z + 0.0))
        k.box((x - 0.14, 0.104, z - 0.17), (x + 0.14, 0.108, z - 0.12), "paper#e6e2d2", 0.001, 1)
    for x in (-0.6, -0.5, 0.45, 0.6):
        k.rod((x, 0.045, 1.84), (x, 0.045, 2.8), 0.017, "flat#8b8f8e", 9)
        k.box((x - 0.03, 0, 2.25), (x + 0.03, 0.06, 2.275), CHROME, 0.003)
    k.rod((0.0, 0.045, 0.1), (0.0, 0.045, 0.86), 0.028, "flat#8b8f8e", 10)


@piece
def extinguisher_box(k):
    """A steel cabinet with a red door frame. Behind the pane stands the extinguisher, with hose, gauge and tag; a pull handle, lettering, a small hammer on a chain."""
    RED, STEEL, DARK = "enamel#a3272a", "enamel#bdbab0", "flat#17191b"
    # The case: back, sides, top and bottom, open to the front
    k.box((-0.17, 0, 0.93), (0.17, 0.008, 1.67), "enamel#8f8c84", 0.001, 1)
    for a, b in (((-0.17, 0, 0.93), (-0.158, 0.15, 1.67)), ((0.158, 0, 0.93), (0.17, 0.15, 1.67)), ((-0.17, 0, 0.93), (0.17, 0.15, 0.942)), ((-0.17, 0, 1.658), (0.17, 0.15, 1.67))):
        k.box(a, b, STEEL, 0.002, 1)
    # The door: four rails round the pane
    for a, b in (((-0.172, 0.15, 0.928), (-0.118, 0.168, 1.672)), ((0.118, 0.15, 0.928), (0.172, 0.168, 1.672)), ((-0.12, 0.15, 0.928), (0.12, 0.168, 1.0)), ((-0.12, 0.15, 1.545), (0.12, 0.168, 1.672))):
        k.box(a, b, RED, 0.003, 2)
    for a, b in (((-0.120, 0.146, 0.998), (-0.112, 0.160, 1.547)), ((0.112, 0.146, 0.998), (0.120, 0.160, 1.547)), ((-0.12, 0.146, 0.998), (0.12, 0.160, 1.006)), ((-0.12, 0.146, 1.539), (0.12, 0.160, 1.547))):
        k.box(a, b, DARK, 0.001, 1)
    k.raw([(-0.112, 0.153, 1.006), (0.112, 0.153, 1.006), (0.112, 0.153, 1.539), (-0.112, 0.153, 1.539)], [(1, 0, 3, 2)], "card:cut_fire_pane", [((0, 0), (1, 0), (1, 1), (0, 1))])
    k.raw([(-0.115, 0.1688, 1.553), (0.115, 0.1688, 1.553), (0.115, 0.1688, 1.664), (-0.115, 0.1688, 1.664)], [(1, 0, 3, 2)], "card:fire_sign", [((0, 0), (1, 0), (1, 1), (0, 1))])
    for z in (1.12, 1.48):
        k.rod((-0.174, 0.158, z - 0.03), (-0.174, 0.158, z + 0.03), 0.006, STEEL, 8)
    k.box((0.132, 0.168, 1.24), (0.158, 0.174, 1.36), CHROME, 0.002, 1)
    k.tube([(0.145, 0.172, 1.262), (0.145, 0.194, 1.272), (0.145, 0.194, 1.328), (0.145, 0.172, 1.338)], 0.005, CHROME, 8, 4)
    # What is in it
    m = at(0.005, 0.078, 0.944)
    k.lathe([(0.0, 0), (0.052, 0.0), (0.058, 0.012), (0.058, 0.33), (0.048, 0.375), (0.022, 0.40), (0.018, 0.425), (0.0, 0.425)], "enamel#b3201f", 20, m)
    k.lathe([(0.0585, 0.10), (0.0588, 0.10), (0.0588, 0.25), (0.0585, 0.25)], "paper#e8e2cf", 20, m)
    k.box((-0.016, 0.062, 1.368), (0.030, 0.094, 1.395), DARK, 0.003, 1)
    k.box((-0.055, 0.070, 1.402), (0.045, 0.086, 1.412), DARK, 0.002, 1, at(0, 0, 0, 0, 0, 0))
    k.box((-0.060, 0.070, 1.428), (0.040, 0.086, 1.438), RED, 0.002, 1)
    k.rod((0.005, 0.094, 1.383), (0.005, 0.106, 1.383), 0.013, CHROME, 12)
    k.tube([(0.03, 0.078, 1.385), (0.075, 0.085, 1.36), (0.085, 0.09, 1.24), (0.070, 0.095, 1.09)], 0.008, DARK, 8, 5)
    k.lathe([(0.006, 0), (0.013, 0.07), (0.011, 0.07)], DARK, 10, at(0.070, 0.095, 1.02))
    k.box((-0.052, 0.1, 1.30), (-0.018, 0.102, 1.355), "paper#e3c34a", 0.0, 1)
    k.tube([(-0.150, 0.170, 1.20), (-0.146, 0.176, 1.13), (-0.150, 0.174, 1.07)], 0.0015, CHROME, 4, 4)
    k.box((-0.158, 0.168, 1.035), (-0.142, 0.182, 1.07), CHROME, 0.002, 1)


@piece
def sprinkler(k):
    """Ceiling at z = 0."""
    k.lathe([(0.003, -0.052), (0.021, -0.05), (0.021, -0.046), (0.006, -0.044), (0.006, -0.01), (0.032, -0.008), (0.034, 0)], CHROME, 14)


@piece
def flyer(k):
    """Trodden on. Lies flat."""
    k.sharp = 80
    v, f = grid(0.21, 0.28, 0.035)
    k.raw([(x, y, 0.004 + 0.012 * max(0, math.sin(x * 21 + y * 16))) for x, y, _ in v], f, "card:notice_4", [tuple(((v[i][0] + 0.105) / 0.21, (v[i][1] + 0.14) / 0.28) for i in g) for g in f])


@piece
def umbrella(k):
    """Wet once, left open to dry since Tuesday."""
    m = at(0, 0, 0.40, rx=62, rz=20)
    n = 8
    rim = [(0.48 * math.cos(math.tau * i / n), 0.48 * math.sin(math.tau * i / n), 0.0) for i in range(n)]
    mid = [(0.30 * math.cos(math.tau * i / n), 0.30 * math.sin(math.tau * i / n), 0.15) for i in range(n)]
    k.raw(rim + mid + [(0, 0, 0.21)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)], "poplin#ffffff*", None, m)
    k.rod((0, 0, -0.50), (0, 0, 0.25), 0.005, CHROME, 7, m=m)
    k.tube([(0, 0, -0.50), (0, 0.0, -0.56), (0.03, 0, -0.585), (0.055, 0, -0.55)], 0.009, WALNUT, 7, 4, m)
    for p in rim:
        k.rod((0, 0, 0.1), p, 0.0016, CHROME, 4, m=m)


@piece
def airer(k):
    """A folding clothes airer with a wash on it."""
    k.sharp = 80
    for s in (-1, 1):
        for x in (-0.5, 0.5):
            k.rod((x, -0.28 * s, 0), (x, 0.28 * s, 0.95), 0.008, CHROME, 7)
    for i in range(7):
        k.rod((-0.5, -0.27 + i * 0.09, 0.95), (0.5, -0.27 + i * 0.09, 0.95), 0.0035, CHROME, 5)
    r = random.Random(3)
    for i, (mat, w, L, y, x) in enumerate((("terry#c9b48a", 0.4, 0.45, -0.27, -0.24), ("cotton#4a5f78", 0.34, 0.36, -0.27, 0.22), ("denim#3c5474", 0.3, 0.62, 0.0, -0.3), ("cotton#d6d1c5", 0.36, 0.40, 0.0, 0.16), ("waffle#8b3f3a", 0.42, 0.50, 0.27, -0.1))):
        v, f = grid(w, L * 2, 0.06)
        k.raw([(x + a, y + (0.012 if b > 0 else -0.012) * min(1, abs(b) * 20) + 0.012 * math.sin(a * 18 + i) * abs(b) / L, 0.957 - abs(b)) for a, b, _ in v], f, mat, [tuple(v[j][:2] for j in g) for g in f])


@piece
def grill(k):
    """A kettle grill on three legs, its lid on the ground beside it."""
    k.sharp = 50
    k.lathe([(0.05, 0.52), (0.18, 0.56), (0.265, 0.66), (0.285, 0.76), (0.29, 0.765), (0.28, 0.76), (0.25, 0.66), (0.001, 0.58)], "enamel#1b1c1f", 28)
    for i in range(3):
        a = i * 2.094 + 0.5
        k.rod((0.17 * math.cos(a), 0.17 * math.sin(a), 0.58), (0.27 * math.cos(a), 0.27 * math.sin(a), 0.0), 0.011, CHROME, 8)
    for i in range(15):
        x = -0.26 + i * 0.037
        y = math.sqrt(max(0, 0.275 ** 2 - x * x))
        k.rod((x, -y, 0.755), (x, y, 0.755), 0.0025, "flat#4a4038", 4)
    m = at(0.42, 0.12, 0.27, ry=68)
    k.lathe([(0.29, 0), (0.285, 0.05), (0.22, 0.15), (0.10, 0.205), (0.001, 0.21)], "enamel#1b1c1f", 28, m)
    k.tube([(-0.05, 0, 0.20), (-0.05, 0, 0.245), (0.05, 0, 0.245), (0.05, 0, 0.20)], 0.008, BLACK, 7, 3, m)


@piece
def duct_dryer(k):
    """The pipe behind a row of dryers: 3 m, with elbows."""
    k.rod((-1.5, 0.09, 1.30), (1.5, 0.09, 1.30), 0.075, "brushed#b4b6b4&0.3", 16)
    for x in (-1.05, -0.35, 0.35, 1.05):
        k.tube([(x, 0.09, 0.98), (x, 0.09, 1.12), (x, 0.09, 1.28)], 0.05, "brushed#b4b6b4&0.3", 12, 2)
    k.tube([(1.45, 0.09, 1.30), (1.58, 0.09, 1.34), (1.62, 0.09, 1.5), (1.62, 0.09, 2.8)], 0.075, "brushed#b4b6b4&0.3", 14, 4)


@piece
def water_heater(k):
    k.sharp = 50
    k.lathe([(0.25, 0.08), (0.27, 0.10), (0.27, 1.45), (0.24, 1.50), (0.001, 1.52)], "enamel#c9c9c2", 26, at(0, 0.3))
    for i in range(3):
        a = i * 2.094
        k.rod((0.2 * math.cos(a), 0.3 + 0.2 * math.sin(a), 0), (0.2 * math.cos(a), 0.3 + 0.2 * math.sin(a), 0.1), 0.02, BLACK, 7)
    for x, c in ((-0.1, "flat#9a5a34"), (0.1, "flat#9a5a34")):
        k.tube([(x, 0.3, 1.50), (x, 0.3, 1.75), (x, 0.2, 1.85), (x, 0.06, 1.88), (x, 0.05, 2.1), (x, 0.05, 2.8)], 0.013, c, 9, 4)
    k.sheet(0.18, 0.24, "card:notice_5", at(0, 0.5715, 0.9))



@piece
def mattress_leaning(k):
    """An old mattress somebody means to take down one day."""
    k.sharp = 70
    k.cushion((-0.70, -0.11, 0.0), (0.70, 0.11, 1.90), "gingham#cfc9bb", 0.12, 0.0, 4, (16, 4, 22), 0.012, m=at(0, 0.36, 0.0, rx=8, ry=1.5))


@piece
def conduit(k):
    """2 m of cable trunking under a ceiling, wall at y = 0, top at z = 0."""
    k.box((-1.0, 0, -0.09), (1.0, 0.035, -0.05), WHITE, 0.004)
    k.rod((-1.0, 0.022, -0.13), (1.0, 0.022, -0.13), 0.011, "flat#9b9d9a", 8)
    k.box((-0.05, 0, -0.165), (0.05, 0.05, -0.095), "flat#b7b9b5", 0.005)
    for x in (-0.7, 0.7):
        k.box((x - 0.02, 0, -0.145), (x + 0.02, 0.036, -0.115), CHROME, 0.002)


@piece
def sign_stairs(k):
    """Hangs across a corridor, read from both sides, ceiling at z = 0."""
    for x in (-0.3, 0.3):
        k.rod((x, 0, -0.14), (x, 0, 0), 0.004, CHROME, 6)
    k.box((-0.36, -0.012, -0.34), (0.36, 0.012, -0.14), "flat#26343a", 0.005)
    k.sheet(0.70, 0.185, "card:sign_stairs", at(0, 0.0126, -0.3325))
    k.sheet(0.70, 0.185, "card:sign_stairs", at(0, -0.0126, -0.3325, rz=180))


@piece
def shoe_bench(k):
    k.box((-0.5, 0.0, 0.40), (0.5, 0.34, 0.435), OAK, 0.006, 3)
    k.box((-0.48, 0.01, 0.16), (0.48, 0.32, 0.18), OAK, 0.003)
    for x in (-0.48, 0.45):
        for y in (0.01, 0.30):
            k.box((x, y, 0), (x + 0.03, y + 0.03, 0.40), OAK, 0.004)


@piece
def mailboxes(k):
    """Twelve letter boxes, three of them bent open."""
    k.box((-0.62, 0, 0.75), (0.62, 0.22, 1.72), "brushed#8f918f&0.3", 0.005)
    r = random.Random(4)
    for i in range(12):
        x, z = -0.60 + i % 4 * 0.30, 0.77 + i // 4 * 0.315
        o = i in (2, 7)
        m = at(x, 0.221, z, rz=62 if o else 0)
        k.box((0.004, 0, 0.004), (0.292, 0.008, 0.305), "brushed#a7a9a7&0.3", 0.003, 2, m)
        k.lathe([(0.012, 0), (0.011, 0.006), (0.001, 0.0065)], CHROME, 12, m @ at(0.255, 0.008, 0.15, rx=-90))
        k.box((0.04, 0.0078, 0.24), (0.16, 0.0088, 0.275), "paper#efece2", 0, 1, m)
        if o:
            k.box((x + 0.01, 0.2215, z + 0.01), (x + 0.285, 0.2225, z + 0.30), "flat#1c1d1f", 0, 1)
            k.box((x + 0.05, 0.10, z + 0.02), (x + 0.25, 0.26, z + 0.024), "paper#e8e2d2", 0, 1)
