"""The common building: reception, mail room, bar, games room, gym, and what an attack leaves on the floor."""
from kit import *
from soft import BLACK, CHROME, DARK, OAK, WALNUT, WHITE

PIECES = {}
BRASS, STONE, STEEL = "brushed#b08d4f&0.8", "granite#d3cec4", "brushed#8f918f&0.4"


def piece(f):
    PIECES[f.__name__] = f
    return f


def frame(k, w, h, z, card, wood=BLACK, mat=0.05):
    """A picture with a mount, its lower edge at z."""
    t = 0.022
    for a, b in (((-w / 2, 0, z), (w / 2, t, z + t)), ((-w / 2, 0, z + h - t), (w / 2, t, z + h)), ((-w / 2, 0, z + t), (-w / 2 + t, t, z + h - t)), ((w / 2 - t, 0, z + t), (w / 2, t, z + h - t))):
        k.box(a, b, wood, 0.002, 1)
    k.box((-w / 2 + t, 0, z + t), (w / 2 - t, 0.008, z + h - t), "paper#ece8dd", 0, 1)
    k.sheet(w - 2 * t - 2 * mat, h - 2 * t - 2 * mat, f"card:{card}", at(0, 0.0095, z + t + mat))


for n in "abc":
    PIECES[f"framed_plan_{n}"] = lambda k, n=n: frame(k, 0.62, 0.78, 1.22, f"plan_{n}")
PIECES["framed_map"] = lambda k: frame(k, 1.35, 0.95, 1.08, "site_map", OAK, 0.03)
PIECES["framed_award"] = lambda k: frame(k, 0.34, 0.28, 1.55, "award", WALNUT, 0.02)
PIECES["menu_board"] = lambda k: frame(k, 0.86, 1.1, 1.05, "menu_chalk", OAK, 0.0)
PIECES["gym_rules"] = lambda k: frame(k, 0.5, 0.7, 1.3, "gym_rules", BLACK, 0.0)


@piece
def reception_desk(k):
    """2.6 m along x. Visitors stand at +y: walnut slats under a stone top, a work surface behind it."""
    k.box((-1.3, 0.42, 0.0), (1.3, 0.62, 0.09), "flat#17181a", 0.003, 1)
    k.box((-1.3, 0.46, 0.09), (1.3, 0.64, 1.02), "walnut#5b4030", 0.004, 1)
    n = 40
    for i in range(n):
        x = -1.285 + i * 2.57 / (n - 1)
        k.box((x - 0.017, 0.64, 0.10), (x + 0.017, 0.672, 1.01), "walnut#7d5a40", 0.003, 1)
    k.box((-1.36, 0.36, 1.02), (1.36, 0.75, 1.07), STONE, 0.006)
    k.box((-1.3, 0.0, 0.70), (1.3, 0.46, 0.735), "oak#b9946a", 0.004)
    for x in (-1.28, 0.0, 1.28):
        k.box((x - 0.02, 0.02, 0.0), (x + 0.02, 0.46, 0.70), "walnut#5b4030", 0.003, 1)
    for x in (-0.95, 0.62):  # drawers, one pulled out
        for j in range(3):
            y = -0.16 if (x > 0 and j == 1) else 0.0
            k.box((x - 0.24, y, 0.06 + j * 0.21), (x + 0.24, y + 0.02, 0.25 + j * 0.21), "walnut#7d5a40", 0.004)
            k.rod((x - 0.05, y - 0.02, 0.17 + j * 0.21), (x + 0.05, y - 0.02, 0.17 + j * 0.21), 0.005, BRASS, 6)
            if y:
                k.box((x - 0.22, y, 0.07 + j * 0.21), (x + 0.22, 0.02, 0.08 + j * 0.21), OAK, 0, 1)


@piece
def slat_wall(k):
    """1.2 x 3.0 m of walnut slats on black felt."""
    k.box((-0.6, 0, 0.13), (0.6, 0.012, 3.13), "polar#1c1b1a", 0, 1)
    for i in range(20):
        x = -0.57 + i * 0.06
        k.box((x - 0.019, 0.012, 0.13), (x + 0.019, 0.036, 3.13), ("walnut#7d5a40", "walnut#8a6448", "walnut#735139")[i * 7 % 3], 0, 1)


def letters(k, text, size, mat, x, z, y0=0.03, deep=0.03):
    """Letters cut from sheet, standing off the wall, read from +y."""
    c = bpy.data.curves.new("t", "FONT")
    c.body, c.size, c.extrude, c.align_x, c.resolution_u = text, size, deep / 2, "CENTER", 3
    o = bpy.data.objects.new("t", c)
    bpy.context.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    k.raw([(x - v.co.x, y0 + deep / 2 + v.co.z, z + v.co.y) for v in me.vertices], [tuple(p.vertices) for p in me.polygons], mat)


@piece
def logo_letters(k):
    """The company name behind the reception, 1.7 m wide, brass."""
    letters(k, "ARBO", 0.52, BRASS, 0, 1.92, 0.05)
    letters(k, "SAN MARCOS", 0.15, BRASS, 0, 1.70, 0.05, 0.02)


@piece
def brochure_rack(k):
    """Clear pockets with folders on the wall, some taken."""
    r = random.Random(3)
    k.box((-0.38, 0, 1.0), (0.38, 0.012, 1.82), OAK, 0.004)
    for j in range(3):
        for i in range(3):
            x, z = -0.25 + i * 0.25, 1.04 + j * 0.26
            n = r.choice((0, 2, 4, 5))
            for q in range(n):
                k.sheet(0.105, 0.21, f"card:brochure_{(i + j) % 3}", at(x + r.uniform(-.004, .004), 0.018 + q * 0.004, z, rx=-6))
            k.box((x - 0.065, 0.045, z - 0.01), (x + 0.065, 0.048, z + 0.09), "enamel#c9d0d0", 0, 1)
            k.box((x - 0.065, 0.012, z - 0.012), (x + 0.065, 0.048, z - 0.008), "enamel#c9d0d0", 0, 1)


@piece
def easel_sign(k):
    """A sandwich board with this week's hours, 0.62 x 1.05 m."""
    for s in (0, 180):
        m = at(0, 0.0, 0, rz=s) @ at(0, 0.24, 0, rx=13)
        k.box((-0.31, -0.012, 0.02), (0.31, 0.012, 1.05), BLACK, 0.005, 2, m)
        k.sheet(0.56, 0.92, "card:easel" if not s else "card:easel", m @ at(0, 0.0135, 0.08))


@piece
def exit_sign(k):
    """Hangs from the ceiling, runs on its battery. Top at z = 0."""
    for x in (-0.12, 0.12):
        k.rod((x, 0, -0.10), (x, 0, 0), 0.005, STEEL, 6)
    k.box((-0.17, -0.025, -0.30), (0.17, 0.025, -0.10), "enamel#d9d9d2", 0.006)
    for s in (0, 180):
        k.sheet(0.31, 0.17, "card:exit_sign!0.10&always", at(0, 0, -0.285, rz=s) @ at(0, 0.0262, 0))


@piece
def emergency_light(k):
    """The box over a door with two heads. The only light once the power is gone."""
    k.box((-0.16, 0, 2.62), (0.16, 0.07, 2.76), "enamel#d9d9d2", 0.012)
    k.lathe([(0.004, 0), (0.0035, 0.002)], "flat#ff5a3c!3&always", 8, at(0.11, 0.0705, 2.65, rx=-90))
    for s in (-1, 1):
        m = at(s * 0.13, 0.06, 2.80, rz=s * -24, rx=-24)
        k.box((-0.055, -0.02, -0.045), (0.055, 0.045, 0.045), "enamel#d9d9d2", 0.01, 2, m)
        k.box((-0.044, 0.045, -0.034), (0.044, 0.050, 0.034), "flat#fff1d2!3&always", 0, 1, m)


@piece
def pendant(k):
    """Enamel shade over the bar, on a 0.9 m cord. Ceiling at z = 0."""
    k.rod((0, 0, -0.92), (0, 0, 0), 0.004, BLACK, 5)
    k.lathe([(0.045, 0), (0.045, -0.02)][::-1], BLACK, 14)
    k.lathe([(0.17, -1.14), (0.155, -1.06), (0.07, -0.97), (0.03, -0.92)], "enamel#23282b", 22, caps=False)
    k.lathe([(0.03, -0.925), (0.068, -0.975), (0.15, -1.062), (0.165, -1.14)], "enamel#d8cfb8", 22, caps=False)
    k.lathe([(0.0, -1.13), (0.03, -1.10), (0.028, -1.06), (0.012, -1.03)], "flat#ffdfae!40&lamps", 12, caps=False)


@piece
def tv_wall(k):
    """1.9 m across. Something hit it."""
    k.box((-0.95, 0.03, 0.0), (0.95, 0.075, 1.09), BLACK, 0.008)
    k.box((-0.4, 0, 0.3), (0.4, 0.03, 0.8), DARK, 0.004)
    k.sheet(1.87, 1.05, "card:screen_hit", at(0, 0.0755, 0.02))
    k.box((-0.55, 0.0, -0.20), (0.55, 0.09, -0.11), "polar#1b1c1e", 0.012)


@piece
def bar_island(k):
    """3.4 x 0.7 x 1.02 m, the front with grooved boards."""
    k.box((-1.6, 0.05, 0), (1.6, 0.52, 0.09), "flat#1a1a1a", 0.002, 1)
    k.box((-1.66, 0.0, 0.09), (1.66, 0.50, 0.975), "enamel#33474a", 0.004)
    for i in range(33):
        x = -1.65 + i * 0.1031
        k.box((x - 0.046, 0.50, 0.10), (x + 0.046, 0.512, 0.97), "enamel#3a5155", 0.004, 1)
    k.box((-1.74, -0.03, 0.975), (1.74, 0.78, 1.02), STONE, 0.007)
    k.rod((-1.55, 0.60, 0.22), (1.55, 0.60, 0.22), 0.018, BRASS, 10)
    for x in (-1.4, 0, 1.4):
        k.rod((x, 0.51, 0.22), (x, 0.60, 0.22), 0.011, BRASS, 8)


@piece
def parcel_lockers(k):
    """Big doors under the letter boxes, 1.24 x 0.72 m."""
    k.box((-0.62, 0, 0.0), (0.62, 0.40, 0.735), "brushed#8f918f&0.3", 0.005)
    for i in range(3):
        for j in range(2):
            x, z = -0.60 + i * 0.40, 0.03 + j * 0.35
            o = (i, j) == (1, 1)
            m = at(x, 0.401, z, rz=80 if o else 0)
            k.box((0.005, 0, 0.004), (0.395, 0.012, 0.34), "brushed#a7a9a7&0.3", 0.003, 2, m)
            k.sheet(0.07, 0.05, f"card:door_{i + j * 3}", m @ at(0.2, 0.0125, 0.24))
            k.lathe([(0.014, 0), (0.013, 0.008), (0.001, 0.0085)], CHROME, 12, m @ at(0.35, 0.012, 0.17, rx=-90))
            if o:
                k.box((x + 0.012, 0.4005, z + 0.01), (x + 0.385, 0.4015, z + 0.335), "flat#141516", 0, 1)


BALLS = ("#d8b02c", "#2447a8", "#b52f2a", "#5d2d72", "#cc6a2c", "#2e6a44", "#6f2220", "#17181a")


def ball(k, x, y, z, c):
    k.lathe([(0.0285 * math.sin(math.pi * i / 8) + 1e-5, -0.0285 * math.cos(math.pi * i / 8)) for i in range(9)], f"enamel{c}", 12, at(x, y, z + 0.0285), caps=False)


@piece
def pool_table(k):
    """2.5 x 1.4 m, the game stopped after three shots."""
    top, cloth_ = 0.80, "polar#28503f"
    k.box((-1.12, 0.14, top - 0.04), (1.12, 1.26, top), cloth_, 0, 1)
    for a, b in (((-1.25, 0, top - 0.02), (1.25, 0.10, top + 0.045)), ((-1.25, 1.30, top - 0.02), (1.25, 1.40, top + 0.045)), ((-1.25, 0.10, top - 0.02), (-1.15, 1.30, top + 0.045)), ((1.15, 0.10, top - 0.02), (1.25, 1.30, top + 0.045))):
        k.box(a, b, "walnut#6b4a35", 0.012)
    for a, b in (((-1.06, 0.10, top), (-0.07, 0.15, top + 0.036)), ((0.07, 0.10, top), (1.06, 0.15, top + 0.036)), ((-1.06, 1.25, top), (-0.07, 1.30, top + 0.036)), ((0.07, 1.25, top), (1.06, 1.30, top + 0.036)), ((-1.15, 0.2, top), (-1.10, 1.2, top + 0.036)), ((1.10, 0.2, top), (1.15, 1.2, top + 0.036))):
        k.box(a, b, cloth_, 0.008)
    for x in (-1.11, 0, 1.11):
        for y in (0.13, 1.27):
            k.lathe([(0.0, top + 0.002), (0.058, top + 0.002)], "flat#0b0b0b", 14, T((x, y, 0)), None, False)
    k.box((-1.2, 0.05, top - 0.20), (1.2, 1.35, top - 0.02), "walnut#5b4030", 0.01)
    for x in (-0.95, 0.95):
        for y in (0.22, 1.18):
            k.box((x - 0.08, y - 0.08, 0.0), (x + 0.08, y + 0.08, top - 0.2), "walnut#5b4030", 0.012)
    r = random.Random(2)
    for i in range(9):
        ball(k, r.uniform(-0.95, 0.95), r.uniform(0.25, 1.15), top, BALLS[i % 8])
    ball(k, -0.35, 0.55, top, "#ebe8dc")
    k.rod((-1.35, 0.95, top + 0.06), (0.05, 0.62, top + 0.05), 0.013, "maple#c9a878", 8, 0.006)


@piece
def ball_loose(k):
    ball(k, 0, 0, 0, BALLS[2])


@piece
def cue(k):
    """1.45 m, lying along x."""
    k.rod((-0.725, 0, 0.014), (0.1, 0, 0.012), 0.014, "walnut#3a2a22", 8, 0.010)
    k.rod((0.1, 0, 0.012), (0.725, 0, 0.007), 0.010, "maple#d8b98a", 8, 0.006)


@piece
def cue_rack(k):
    for z in (0.75, 1.75):
        k.box((-0.4, 0, z), (0.4, 0.07, z + 0.05), WALNUT, 0.005)
    for i in range(6):
        if i in (2, 4):
            continue
        x = -0.32 + i * 0.128
        k.rod((x, 0.045, 0.77), (x, 0.045, 1.4), 0.014, ("walnut#3a2a22", "flat#5c2322")[i % 2], 8, 0.010)
        k.rod((x, 0.045, 1.4), (x, 0.045, 2.2), 0.010, "maple#d8b98a", 8, 0.006)
    for i in range(6):
        ball(k, -0.3 + i * 0.075, 0.04, 1.80, BALLS[i])


@piece
def ping_pong(k):
    """2.74 x 1.52 m."""
    k.box((-1.37, 0, 0.735), (1.37, 1.525, 0.76), "enamel#24405c", 0.004)
    for a, b, c, d in ((-1.37, 0, 1.37, 0.02), (-1.37, 1.505, 1.37, 1.525), (-1.37, 0.757, 1.37, 0.767), (-1.37, 0, -1.35, 1.525), (1.35, 0, 1.37, 1.525)):
        k.raw([(a, b, 0.761), (c, b, 0.761), (c, d, 0.761), (a, d, 0.761)], [(0, 1, 2, 3)], "flat#dcdcd4")
    for x in (-0.03, 0.03):
        k.box((x - 0.0012, -0.12, 0.765), (x + 0.0012, 1.645, 0.91), "canvas#1f2224", 0, 1) if x < 0 else None
    k.box((-0.034, -0.12, 0.905), (-0.026, 1.645, 0.92), "paper#e8e8e0", 0, 1)
    for x in (-1.1, -0.25, 0.25, 1.1):
        for y in (0.15, 1.375):
            k.box((x - 0.02, y - 0.02, 0), (x + 0.02, y + 0.02, 0.735), "enamel#2a2d30", 0.004)
    for x, y, c, t in ((0.75, 0.45, "flat#8f2f28", 30), (-0.9, 1.1, "flat#1d1d1f", 200)):
        m = at(x, y, 0.763, rz=t)
        k.lathe([(0.078, 0), (0.078, 0.012)], c, 20, m)
        k.box((0.06, -0.014, 0), (0.18, 0.014, 0.02), OAK, 0.005, 2, m)


@piece
def arcade(k):
    """A cabinet from 1987, dark without power. 0.68 x 0.80 x 1.75 m."""
    side = [(0.0, 0.0), (0.72, 0.0), (0.76, 0.78), (0.80, 0.90), (0.46, 1.02), (0.36, 1.48), (0.56, 1.52), (0.56, 1.75), (0.0, 1.75)]
    for x in (-0.34, 0.32):
        v = [(x, y, z) for y, z in side] + [(x + 0.02, y, z) for y, z in side]
        n = len(side)
        k.raw(v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], "enamel#1d2a38")
    P = lambda a, b, mat, uv=None: k.raw([(0.32, *side[a]), (-0.32, *side[a]), (-0.32, *side[b]), (0.32, *side[b])], [(0, 1, 2, 3)], mat, uv)
    full = [((0, 0), (1, 0), (1, 1), (0, 1))]
    P(1, 2, "enamel#1a1c20")
    P(2, 3, "enamel#1a1c20")
    P(3, 4, "enamel#30343a")
    P(4, 5, "card:arcade_screen", full)
    P(6, 7, "card:arcade_top", full)
    P(5, 6, "flat#0c0c0d")
    P(7, 8, "enamel#1a1c20")
    m = at(0, 0.62, 0.965, rx=-19)
    k.rod((-0.16, 0, 0), (-0.16, 0, 0.09), 0.006, STEEL, 6, m=m)
    ball(k, -0.16, 0.65, 1.03, "#b52f2a")
    for i in range(4):
        k.lathe([(0.017, 0), (0.016, 0.010), (0.001, 0.012)], ("flat#c79a2c", "flat#b52f2a")[i % 2], 12, m @ T((0.0 + i % 2 * 0.09, -0.03 + i // 2 * 0.07, 0)))
    k.box((-0.13, 0.735, 0.35), (0.13, 0.765, 0.62), STEEL, 0.004)


@piece
def treadmill(k):
    """Belt along y, the console at the back. 0.85 x 1.9 m."""
    k.box((-0.42, 0.05, 0.05), (0.42, 1.9, 0.17), "enamel#26272a", 0.02)
    k.box((-0.27, 0.25, 0.165), (0.27, 1.86, 0.178), "granite#2c2d30", 0.003, 1)
    for s in (-1, 1):
        k.box((s * 0.34 - 0.05, 0.25, 0.17), (s * 0.34 + 0.05, 1.86, 0.19), "enamel#8c8e90", 0.006)
        k.tube([(s * 0.38, 0.42, 0.12), (s * 0.37, 0.28, 0.7), (s * 0.36, 0.20, 1.22)], 0.028, "enamel#9a9c9e", 8, 3)
        k.tube([(s * 0.36, 0.23, 1.02), (s * 0.36, 0.55, 1.0), (s * 0.36, 0.78, 0.96)], 0.019, BLACK, 8, 3)
    k.box((-0.42, 0.10, 1.18), (0.42, 0.24, 1.50), "enamel#2b2c30", 0.03, 3, at(0, 0, 0))
    k.sheet(0.34, 0.2, "card:screen_off", at(0, 0.241, 1.25))
    k.tube([(-0.36, 0.52, 1.0), (0, 0.60, 1.02), (0.36, 0.52, 1.0)], 0.016, BLACK, 8, 3)


@piece
def weight_bench(k):
    k.cushion((-0.15, 0.35, 0.40), (0.15, 1.55, 0.48), "leather#232427", 0.25, 0.1, 1, (6, 12, 3), 0.002)
    k.box((-0.04, 0.3, 0.33), (0.04, 1.5, 0.40), STEEL, 0.006)
    for y in (0.4, 1.4):
        k.box((-0.28, y - 0.03, 0), (0.28, y + 0.03, 0.05), STEEL, 0.006)
        k.box((-0.03, y - 0.03, 0.05), (0.03, y + 0.03, 0.34), STEEL, 0.006)
    for s in (-1, 1):
        k.box((s * 0.55 - 0.03, 0.12, 0), (s * 0.55 + 0.03, 0.18, 1.16), "enamel#2a2b2e", 0.005)
        k.box((s * 0.55 - 0.03, -0.05, 0), (s * 0.55 + 0.03, 0.4, 0.05), "enamel#2a2b2e", 0.005)
        for q, (w, rad) in enumerate(((0.035, 0.20), (0.028, 0.17))):
            x = s * (0.72 + q * 0.04)
            k.lathe([(0.03, -w / 2), (rad, -w / 2), (rad, w / 2), (0.03, w / 2)], "granite#26272a", 24, at(x, 0.21, 1.15, ry=90))
    k.rod((-1.0, 0.21, 1.15), (1.0, 0.21, 1.15), 0.014, CHROME, 10)


@piece
def dumbbell_rack(k):
    """2.2 m wide, two shelves, three pairs missing."""
    for x in (-1.08, 1.08):
        k.box((x - 0.03, 0.0, 0), (x + 0.03, 0.5, 0.06), "enamel#2a2b2e", 0.005)
        k.box((x - 0.03, 0.05, 0.05), (x + 0.03, 0.11, 0.95), "enamel#2a2b2e", 0.005)
    for j in range(2):
        z = 0.36 + 0.42 * j
        k.box((-1.08, 0.08, z), (1.08, 0.40, z + 0.02), "enamel#3a3c40", 0.004)
        for i in range(12):
            if (i, j) in ((3, 0), (4, 0), (8, 1)):
                continue
            x, q = -0.98 + i * 0.178, 0.045 + (11 - i) * 0.0022 + (0.012 if j == 0 else 0)
            k.rod((x, 0.12, z + 0.02 + q), (x, 0.36, z + 0.02 + q), 0.014, CHROME, 8)
            for y in (0.12, 0.29):
                k.lathe([(q * 0.9, 0), (q, 0.01), (q, 0.06), (q * 0.9, 0.07)], "granite#232427", 8, at(x, y, z + 0.02 + q, rx=-90))


@piece
def gym_mats(k):
    """Three rolled mats against a wall."""
    for i, c in enumerate(("#4a5d63", "#7a4636", "#3a3d42")):
        k.lathe([(0.012, 0), (0.07, 0.0), (0.072, 0.61), (0.012, 0.61)], f"polar{c}", 18, at(-0.2 + i * 0.18, 0.09, 0, rx=4 * (i - 1)))


@piece
def gym_mat_flat(k):
    k.box((-0.31, -0.9, 0), (0.31, 0.9, 0.012), "polar#7a4636", 0.004, 1)


@piece
def gym_ball(k):
    k.lathe([(0.32 * math.sin(math.pi * i / 16) + 1e-5, 0.32 - 0.32 * math.cos(math.pi * i / 16)) for i in range(17)], "flat#5d7077", 26, caps=False)


@piece
def copier(k):
    """Office copier, 0.62 x 0.62 x 1.12 m, a drawer left open."""
    k.box((-0.31, 0, 0.03), (0.31, 0.60, 0.86), "enamel#c9c9c3", 0.012)
    for j in range(3):
        y = 0.16 if j == 1 else 0.0
        k.box((-0.29, 0.58 + y, 0.08 + j * 0.2), (0.29, 0.61 + y, 0.26 + j * 0.2), "enamel#b7b8b3", 0.006)
        if y:
            k.box((-0.28, 0.5, 0.09 + j * 0.2), (0.28, 0.60 + y, 0.20 + j * 0.2), "paper#efece2", 0, 1)
    k.box((-0.31, 0.02, 0.90), (0.31, 0.58, 1.00), "enamel#c9c9c3", 0.012)
    k.box((-0.30, 0.03, 1.00), (0.24, 0.55, 1.10), "enamel#4a4d50", 0.02)
    k.box((-0.29, 0.08, 0.86), (0.05, 0.5, 0.90), "flat#26272a", 0, 1)
    k.box((0.10, 0.55, 0.96), (0.31, 0.70, 1.00), "enamel#4a4d50", 0.008, 2)
    k.sheet(0.14, 0.09, "card:screen_off", at(0.2, 0.62, 1.002, rx=70))
    for i in range(3):
        k.flat(0.21, 0.28, "card:brochure_1" if i == 2 else "paper#efece2", at(-0.12 + i * 0.01, 0.15, 0.905 + i * 0.002, rz=i * 3))


@piece
def water_cooler(k):
    k.box((-0.16, 0, 0), (0.16, 0.32, 0.98), "enamel#d6d6d0", 0.02)
    k.box((-0.12, 0.31, 0.62), (0.12, 0.325, 0.86), "flat#2a2c2f", 0.004, 1)
    for x, c in ((-0.05, "flat#3a6ea8"), (0.05, "flat#a8433a")):
        k.box((x - 0.015, 0.32, 0.80), (x + 0.015, 0.36, 0.83), c, 0.004)
    k.lathe([(0.05, 0.98), (0.13, 1.03), (0.135, 1.10), (0.128, 1.18), (0.135, 1.26), (0.13, 1.34), (0.05, 1.37)], "enamel#7ea2b8", 20, at(0, 0.16, 0))


@piece
def key_cabinet(k):
    """Its door torn open, half of the hooks empty."""
    r = random.Random(4)
    k.box((-0.22, 0, 1.25), (0.22, 0.07, 1.85), "enamel#6d7478", 0.006)
    k.box((-0.205, 0.068, 1.265), (0.205, 0.0715, 1.835), "enamel#8b9195", 0, 1)
    k.box((0, 0, 1.25), (0.44, 0.012, 1.85), "enamel#6d7478", 0.004, 1, at(0.22, 0.07, 0, rz=112))
    for j in range(5):
        for i in range(7):
            x, z = -0.17 + i * 0.056, 1.78 - j * 0.115
            k.rod((x, 0.07, z), (x, 0.085, z), 0.002, CHROME, 4)
            if r.random() < 0.55:
                k.box((x - 0.011, 0.078, z - 0.045), (x + 0.011, 0.081, z - 0.005), ("flat#a8433a", "flat#3a6ea8", "flat#c79a2c", "flat#ddd8ca")[r.randrange(4)], 0, 1)
                k.box((x - 0.004, 0.078, z - 0.085), (x + 0.004, 0.080, z - 0.045), BRASS, 0, 1)


@piece
def garland(k):
    """Fir and small lamps, 2 m along x, hung at three points. Top at z = 0."""
    r = random.Random(5)
    f = lambda x: -0.16 * (1 - (2 * abs(abs(x) - 0.5)) ** 2)
    pts = [(x / 10, 0.045, f(x / 10)) for x in range(-10, 11)]
    k.tube(pts, 0.016, "teddy#26361f", 5, 1)
    for i in range(230):
        x = r.uniform(-1, 1)
        a, s = r.uniform(0, 6.28), r.uniform(0.045, 0.08)
        d = Vector((r.uniform(-.9, .9), math.cos(a), math.sin(a))).normalized()
        o = Vector((x, 0.045, f(x)))
        w = d.orthogonal().normalized() * s * 0.10
        o2 = o + d * s
        o2.y = max(0.004, o2.y)
        k.raw([o - w, o + w, o2], [(0, 1, 2)], ("paper#2f4426", "paper#3a5230", "paper#26381f")[i % 3])
    for i in range(12):
        x = -0.95 + i * 0.172
        k.lathe([(0.0, -0.022), (0.009, -0.008), (0.006, 0.006), (0.0, 0.012)], "flat#ffd48a!14&small", 6, at(x, 0.082, f(x) - 0.02), caps=False)
    for x in (-1, 0, 1):
        for s in (-1, 1):
            k.box((-0.075, 0, -0.018), (0, 0.012, 0.018), "poplin#7d2a2a", 0.004, 1, at(x, 0.09, -0.01, ry=s * 28, rz=0 if s < 0 else 180))


def gift(k, w, d, h, paper, ribbon):
    k.box((-w / 2, -d / 2, 0), (w / 2, d / 2, h), paper, 0.004, 1)
    e = 0.0015
    k.box((-0.015, -d / 2 - e, 0), (0.015, d / 2 + e, h + e), ribbon, 0, 1)
    k.box((-w / 2 - e, -0.015, 0), (w / 2 + e, 0.015, h + e), ribbon, 0, 1)
    for a in (20, 160, 250, 310):
        k.box((0, -0.012, 0), (0.07, 0.012, 0.012), ribbon, 0.003, 1, at(0, 0, h, rz=a, ry=-32))


PIECES["gift_a"] = lambda k: gift(k, 0.34, 0.26, 0.20, "paper#7d2a2a", "poplin#d8c79a")
PIECES["gift_b"] = lambda k: gift(k, 0.22, 0.22, 0.24, "paper#2f4a43", "poplin#b9b4a6")
PIECES["gift_c"] = lambda k: gift(k, 0.42, 0.30, 0.11, "paper#c9bfa3", "poplin#7d2a2a")


def shards(k, n, reach, seed, size=(0.02, 0.11)):
    r = random.Random(seed)
    for _ in range(n):
        x, y = r.gauss(0, reach[0]), abs(r.gauss(0, reach[1]))
        s, a, z = r.uniform(*size) * (1.2 - min(1, y / reach[1] / 2.4)), r.uniform(0, 6.28), 0.003 + r.uniform(0, 0.004)
        tilt = at(x, y, z, math.degrees(a), r.uniform(-9, 9), r.uniform(-9, 9))
        k.raw([(-s * 0.5, -s * 0.35, 0), (s * 0.55, -s * r.uniform(.1, .4), 0), (s * r.uniform(-.2, .3), s * 0.6, 0)], [(0, 1, 2)], ("enamel#b7c6c4&0.35", "enamel#8fa3a2&0.35", "enamel#dfe8e6&0.35")[r.randrange(3)], None, tilt)


@piece
def glass_floor(k):
    """What a big pane leaves inside: thick at y = 0, thrown 2 m into the room."""
    shards(k, 420, (0.75, 0.85), 1)


@piece
def glass_few(k):
    shards(k, 90, (0.5, 0.5), 2, (0.012, 0.05))


@piece
def papers_floor(k):
    """A stack that went over: 1.8 m across."""
    r = random.Random(6)
    kinds = ["card:brochure_0", "card:brochure_1", "card:brochure_2", "card:plan_a", "card:plan_b", "card:easel", "paper#ece8dc", "paper#e4dfd0", "paper#ece8dc"]
    for i in range(34):
        c = kinds[i % len(kinds)]
        w, h = (0.105, 0.21) if "broch" in c else (0.216, 0.279)
        x, y = r.gauss(0, 0.42), r.gauss(0, 0.42)
        k.sheet(w, h, c, at(x, y, 0.004 + i * 0.0005, rz=r.uniform(0, 360)) @ at(0, h / 2, 0, rx=90 + r.uniform(-3, 1)), 0.004, 2)


@piece
def arrow_stuck(k):
    """In the wall up to the middle of its head. The wall is y = 0."""
    m = at(0, 0, 0, rx=8, rz=6)
    k.rod((0, 0.0, 0), (0, 0.72, 0), 0.0045, "maple#b89a6c", 7, m=m)
    k.rod((0, -0.01, 0), (0, 0.05, 0), 0.007, STEEL, 6, m=m)
    for a in (90, 210, 330):
        q = m @ turn(0, a, 0)
        k.raw([(0.004, 0.55, 0), (0.022, 0.58, 0), (0.020, 0.69, 0), (0.004, 0.70, 0)], [(0, 1, 2, 3), (3, 2, 1, 0)], "paper#b8ad98", None, q)


@piece
def sorting_table(k):
    """1.8 x 0.8 m, laminate on steel."""
    k.box((-0.9, 0, 0.86), (0.9, 0.8, 0.90), "enamel#c4beae", 0.004)
    for x in (-0.85, 0.85):
        for y in (0.05, 0.75):
            k.box((x - 0.02, y - 0.02, 0), (x + 0.02, y + 0.02, 0.86), STEEL, 0.003)
    k.box((-0.85, 0.05, 0.22), (0.85, 0.75, 0.24), STEEL, 0.003, 1)


@piece
def table_round(k):
    """High table for standing, 0.75 m across."""
    k.lathe([(0.0, 1.02), (0.36, 1.02), (0.375, 1.03), (0.375, 1.055), (0.36, 1.062), (0.0, 1.062)], "walnut#6b4a35", 28, caps=False)
    k.rod((0, 0, 0.02), (0, 0, 1.02), 0.035, BLACK, 12)
    k.lathe([(0.0, 0.03), (0.24, 0.022), (0.25, 0.0)][::-1], BLACK, 24)


@piece
def mug_broken(k):
    """A mug and the coffee that was in it."""
    r = random.Random(8)
    for i in range(9):
        a, q = r.uniform(0, 6.28), r.uniform(0.02, 0.16)
        s = r.uniform(0.012, 0.03)
        k.raw([(-s, -s * .6, 0), (s, -s * .5, 0.004), (s * .4, s, 0.010), (-s * .7, s * .7, 0.006)], [(0, 1, 2, 3)], "enamel#c9c2b0", None, at(q * math.cos(a), q * math.sin(a), 0.004, r.uniform(0, 360)))


@piece
def lantern_led(k):
    """A camping lantern somebody has put on the table. 0.24 m high."""
    k.lathe([(0.055, 0), (0.06, 0.01), (0.06, 0.05), (0.05, 0.06)], "flat#3a4a3a", 18)
    k.lathe([(0.036, 0.06), (0.040, 0.08), (0.040, 0.16), (0.036, 0.18)], "flat#ffdca4!34&always", 16, caps=False)
    k.lathe([(0.05, 0.18), (0.058, 0.19), (0.045, 0.215), (0.0, 0.222)], "flat#3a4a3a", 18, caps=False)
    for a in range(4):
        x, y = 0.05 * math.cos(a * 1.5708), 0.05 * math.sin(a * 1.5708)
        k.rod((x, y, 0.055), (x, y, 0.185), 0.0028, BLACK, 5)
    k.tube([(-0.055, 0, 0.17), (-0.05, 0, 0.25), (0, 0, 0.28), (0.05, 0, 0.25), (0.055, 0, 0.17)], 0.003, STEEL, 5, 3)


@piece
def glass_jag(k):
    """What stays in the frame of a 1.9 x 2.1 m window, its lower edge at z = 0, and the bars that were bent inwards."""
    r = random.Random(12)
    W, H = 0.95, 2.1
    edge = [(-W + i * 0.095, 0, 1, 0) for i in range(21)] + [(-W + i * 0.12, H, -1, 0) for i in range(16)] + [(-W, i * 0.13, 0, 1) for i in range(16)] + [(W, i * 0.13, 0, -1) for i in range(16)]
    for x, z, up, side in edge:
        if r.random() < 0.3:
            continue
        s, w = r.uniform(0.05, 0.34) * (0.6 if up < 0 else 1), r.uniform(0.05, 0.09)
        tip = (x + side * s + r.uniform(-.04, .04), 0, z + up * s + (r.uniform(-.05, .05) if side else 0))
        a, b = ((x - w, 0, z), (x + w, 0, z)) if up else ((x, 0, z - w), (x, 0, z + w))
        k.raw([a, b, tip], [(0, 1, 2), (2, 1, 0)], "enamel#a9bbb9&0.35")
    k.tube([(-0.3, 0, H), (-0.29, 0.02, H * 0.7), (-0.2, 0.22, H * 0.5)], 0.012, BLACK, 5, 3)
    k.tube([(-W, 0, 0.9), (-0.7, 0.03, 0.9), (-0.52, 0.16, 0.78)], 0.012, BLACK, 5, 3)
    k.tube([(W, 0, 0.9), (0.62, 0.02, 0.92), (0.4, 0.1, 1.02)], 0.012, BLACK, 5, 3)


@piece
def rug_round(k):
    """3.4 m across, woven in rings."""
    for a, b, c in ((0.0, 0.42, "carpet#b9a880"), (0.42, 0.52, "carpet#7a4030"), (0.52, 1.18, "carpet#2c4a4e"), (1.18, 1.26, "carpet#b9a880"), (1.26, 1.62, "carpet#2c4a4e"), (1.62, 1.70, "carpet#7a4030")):
        k.lathe([(max(a, 1e-4), 0.013), (b, 0.013)], c, 56, caps=False)
    k.lathe([(1.70, 0.013), (1.712, 0.002)], "carpet#7a4030", 56, caps=False)


@piece
def entry_mat(k):
    """2.2 x 1.3 m, ribbed, in a rubber frame, kicked out of line."""
    k.box((-1.1, -0.65, 0), (1.1, 0.65, 0.010), "rubber#1f2022", 0.004, 1)
    for i in range(17):
        k.box((-1.02, -0.59 + i * 0.07, 0.010), (1.02, -0.545 + i * 0.07, 0.014), "carpet#4b463d", 0, 1)
