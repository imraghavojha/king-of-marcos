"""Vehicles, fences, racks and roofs for yards and workshops. Used after `from works import *`."""
from works import *  # noqa: F403

GLASSY, RUBBER = "paint#23292c@0.03", "paint#1a1a1b@0.4"
VAN, TRUCK, MAROONY = "paint#e2dfd5@0.25", "paint#d9d6cb@0.3", "paint#5a1f22@0.25"


def lump(h, name, x, y, z, w, d, high, turn, draw, indoor=False, storey=0, set_=None, build="metalSheet", kind="parapet"):
    """One solid thing, long side along its own y, nose toward -y before the turn; drawn with the inside or with the outside."""
    p = h.kit.panel(name, kind, build, (x, y, z + high / 2), turn, 0, (w, high, d), storey, set=set_); draw(p.mesh(None, indoor), w, d, high); return p


def side_glass(m, w, y0, y1, e0, e1, lean=0.2):
    for s in (-1, 1): m.quad((s * (w / 2 + 0.004), y0, e0), (s * (w / 2 + 0.004), y1, e0), (s * (w / 2 + 0.004), y1, e1), (s * (w / 2 + 0.004), y0 + lean, e1), GLASSY, (s, 0, 0))


def wheels(m, w, ys, b, r=0.38): [wheel_(m, (s * (w / 2 - 0.12), y, b + r), r, 0.24, 10) for y in ys for s in (-1, 1)]


def pickup(h, name, x, y, z, turn=0.0, colour=TRUCK, load=None, indoor=False, hood=False, words=None, set_=None):
    """A pickup lorry, 5.4 m. `load` ladder, pipes or boxes; `hood` open for the mechanic."""
    def draw(m, w, d, t):
        b = -t / 2; q = d / 2; m.box((-w / 2, -q + 0.05, b + 0.42), (w / 2, -q + 1.45, b + 1.02), colour, "z-"); m.box((-w / 2, -q + 1.45, b + 0.42), (w / 2, 0.55, b + 1.12), colour, "z- z+")
        c = [(-w / 2 + 0.03, -q + 1.55), (w / 2 - 0.03, -q + 1.55), (w / 2 - 0.03, 0.5), (-w / 2 + 0.03, 0.5)]; r = [(-w / 2 + 0.14, -q + 2.15), (w / 2 - 0.14, -q + 2.15), (w / 2 - 0.14, 0.35), (-w / 2 + 0.14, 0.35)]
        for i, n in enumerate(((0, -1, 0.6), (1, 0, 0.2), (0, 1, 0.1), (-1, 0, 0.2))): j = (i + 1) % 4; m.quad((*c[i], b + 1.12), (*c[j], b + 1.12), (*r[j], t / 2), (*r[i], t / 2), GLASSY, n)
        m.face([(*p, t / 2 + 0.005) for p in r], colour, (0, 0, 1)); m.box((-w / 2, 0.55, b + 0.42), (w / 2, q - 0.05, b + 0.62), colour, "z-"); [m.box(lo, hi, colour, "z-") for lo, hi in (((-w / 2, 0.55, b + 0.62), (-w / 2 + 0.08, q - 0.05, b + 1.12)), ((w / 2 - 0.08, 0.55, b + 0.62), (w / 2, q - 0.05, b + 1.12)), ((-w / 2 + 0.08, q - 0.12, b + 0.62), (w / 2 - 0.08, q - 0.05, b + 1.1)))]; m.face([(-w / 2 + 0.08, 0.55, b + 0.625), (w / 2 - 0.08, 0.55, b + 0.625), (w / 2 - 0.08, q - 0.12, b + 0.625), (-w / 2 + 0.08, q - 0.12, b + 0.625)], CHAR, (0, 0, 1))
        m.box((-w / 2 + 0.25, -q + 0.03, b + 0.62), (w / 2 - 0.25, -q + 0.05, b + 0.9), BLACK, "y+"); m.box((-w / 2, -q - 0.02, b + 0.36), (w / 2, -q + 0.12, b + 0.54), CHAR); m.box((-w / 2, q - 0.05, b + 0.38), (w / 2, q + 0.05, b + 0.52), CHAR)
        [m.box((s * 0.78 - 0.11, -q + 0.02, b + 0.68), (s * 0.78 + 0.11, -q + 0.05, b + 0.86), "paint#e8e6da@0.05", "y+") for s in (-1, 1)]; [m.box((s * (w / 2 - 0.1) - 0.06, q - 0.05, b + 0.7), (s * (w / 2 - 0.1) + 0.06, q - 0.035, b + 0.95), "paint#a8281e@0.1", "y-") for s in (-1, 1)]; wheels(m, w, (-q + 0.95, q - 1.15), b)
        if hood: m.quad((-w / 2 + 0.06, -q + 1.45, b + 1.05), (w / 2 - 0.06, -q + 1.45, b + 1.05), (w / 2 - 0.06, -q + 0.75, b + 1.95), (-w / 2 + 0.06, -q + 0.75, b + 1.95), colour, (0, 1, 0.8)); m.quad((-w / 2 + 0.06, -q + 1.45, b + 1.04), (w / 2 - 0.06, -q + 1.45, b + 1.04), (w / 2 - 0.06, -q + 0.75, b + 1.94), (-w / 2 + 0.06, -q + 0.75, b + 1.94), CHAR, (0, -1, -0.8)); m.box((-0.6, -q + 0.3, b + 1.02), (0.6, -q + 1.3, b + 1.05), CHAR, "z-"); m.box((-0.3, -q + 0.45, b + 1.05), (0.3, -q + 1.1, b + 1.14), STEEL, "z-")
        if load == "ladder": [m.box((s * 0.72 - 0.03, 0.62, b + 1.12), (s * 0.72 + 0.03, 0.68, t / 2 + 0.1), CHAR, "z-") or m.box((s * 0.72 - 0.03, q - 0.2, b + 1.12), (s * 0.72 + 0.03, q - 0.14, t / 2 + 0.1), CHAR, "z-") for s in (-1, 1)]; [m.beam((s * 0.2 - 0.3, -1.6, t / 2 + 0.16), (s * 0.2 - 0.3, q + 0.4, t / 2 + 0.16), 0.05, 0.08, SAFETY) for s in (-1, 1)]; [m.beam((-0.5, -1.4 + k * 0.45, t / 2 + 0.16), (-0.1, -1.4 + k * 0.45, t / 2 + 0.16), 0.03, 0.03, STEEL, caps=False) for k in range(9)]
        if load == "boxes": [m.box((x_, y_, b + 0.63), (x_ + 0.6, y_ + 0.5, b + 0.63 + e), c_, "z-") for x_, y_, e, c_ in ((-0.8, 0.7, 0.5, "paint#50565a@0.3"), (0.1, 0.75, 0.35, YELLOW), (-0.5, 1.5, 0.4, "canvas#8b6b43@0.3"))]
        if load == "mulch": m.box((-w / 2 + 0.1, 0.6, b + 0.63), (w / 2 - 0.1, q - 0.15, b + 1.05), "planks#5a4330@0.6", "z-"); m.box((-w / 2 + 0.4, 0.9, b + 1.05), (w / 2 - 0.4, q - 0.5, b + 1.25), "planks#5a4330@0.6", "z-")
        if words: [small(m, words, (s * (w / 2 + 0.005), -0.55, b + 0.8), 0.13, "paint#501214@0.1", (0, s, 0), fit=1.5) for s in (-1, 1)]
    return lump(h, name, x, y, z, 1.95, 5.4, 1.85, turn, draw, indoor, set_=set_)


def van(h, name, x, y, z, turn=0.0, colour=VAN, words="PLANK", indoor=False, set_=None):
    """A closed service van, 5.6 m."""
    def draw(m, w, d, t):
        b = -t / 2; q = d / 2; m.box((-w / 2, -q + 1.0, b + 0.4), (w / 2, q, t / 2), colour, "z-"); m.box((-w / 2, -q, b + 0.4), (w / 2, -q + 1.0, b + 1.1), colour, "y+ z-"); m.quad((-w / 2 + 0.1, -q + 0.32, b + 1.1), (w / 2 - 0.1, -q + 0.32, b + 1.1), (w / 2 - 0.16, -q + 1.0, t / 2 - 0.12), (-w / 2 + 0.16, -q + 1.0, t / 2 - 0.12), GLASSY, (0, -1, 0.5)); [m.face([(s * (w / 2), -q + 0.3, b + 1.1), (s * (w / 2), -q + 1.0, b + 1.1), (s * (w / 2), -q + 1.0, t / 2 - 0.12)], colour, (s, 0, 0)) for s in (-1, 1)]
        side_glass(m, w, -q + 0.95, -q + 1.75, b + 1.15, t / 2 - 0.35, 0.0); m.box((-w / 2, -q - 0.03, b + 0.35), (w / 2, -q + 0.1, b + 0.55), CHAR); m.box((-w / 2, q, b + 0.35), (w / 2, q + 0.06, b + 0.5), CHAR); [m.box((s * 0.75 - 0.1, -q - 0.01, b + 0.7), (s * 0.75 + 0.1, -q, b + 0.88), "paint#e8e6da@0.05", "y+") for s in (-1, 1)]; [m.box((s * (w / 2 - 0.08) - 0.05, q, b + 0.7), (s * (w / 2 - 0.08) + 0.05, q + 0.012, b + 1.1), "paint#a8281e@0.1", "y-") for s in (-1, 1)]
        m.upright([(-0.008, b + 0.55), (0.008, b + 0.55), (0.008, t / 2 - 0.1), (-0.008, t / 2 - 0.1)], q + 0.004, BLACK, 1); m.box((0.05, q, b + 1.0), (0.2, q + 0.03, b + 1.05), BLACK); wheels(m, w, (-q + 0.85, q - 1.05), b); [m.box((x_, -q + 1.2, t / 2 + 0.06), (x_ + 0.05, q - 0.3, t / 2 + 0.1), CHAR) for x_ in (-0.7, 0.65)]
        if words: [small(m, words, (s * (w / 2 + 0.005), 0.6, 0.15), 0.3, "paint#501214@0.1", (0, s, 0), fit=2.2) for s in (-1, 1)]
    return lump(h, name, x, y, z, 1.95, 5.6, 2.3, turn, draw, indoor, set_=set_)


def cart(h, name, x, y, z, turn=0.0, colour="paint#e2dfd5@0.25", bed=True, indoor=False, set_=None):
    """An electric golf cart with a roof and a small bed."""
    def draw(m, w, d, t):
        b = -t / 2; q = d / 2; m.box((-w / 2 + 0.05, -q, b + 0.28), (w / 2 - 0.05, -q + 0.75, b + 0.72), colour, "z-"); m.box((-w / 2 + 0.05, -q + 0.75, b + 0.24), (w / 2 - 0.05, q - 0.8, b + 0.32), CHAR); m.box((-w / 2 + 0.05, -q + 1.2, b + 0.32), (w / 2 - 0.05, -q + 1.7, b + 0.72), colour, "z-"); m.box((-w / 2 + 0.08, -q + 1.22, b + 0.72), (w / 2 - 0.08, -q + 1.66, b + 0.8), "canvas#3a3c3e@0.3", "z-"); m.box((-w / 2 + 0.08, -q + 1.66, b + 0.8), (w / 2 - 0.08, -q + 1.74, b + 1.2), "canvas#3a3c3e@0.3", "z-")
        m.box((-w / 2 + 0.05, q - 0.8, b + 0.35), (w / 2 - 0.05, q, b + 0.68), colour if not bed else CHAR, "z-"); m.box((-w / 2, -q + 0.5, t / 2 - 0.05), (w / 2, q - 0.55, t / 2), colour); [m.beam((s * (w / 2 - 0.08), y_, b + e), (s * (w / 2 - 0.08), y2, t / 2 - 0.04), 0.035, 0.035, CHAR, caps=False) for s in (-1, 1) for y_, y2, e in ((-q + 0.72, -q + 0.95, 0.7), (q - 0.78, q - 0.78, 0.6))]
        m.beam((-0.25, -q + 0.7, b + 0.75), (-0.25, -q + 0.98, b + 1.0), 0.03, 0.03, CHAR, caps=False); m.tube((-0.25, -q + 0.95, b + 0.98), (-0.25, -q + 0.99, b + 1.02), 0.17, BLACK, 8); wheels(m, w, (-q + 0.42, q - 0.42), b, 0.22)
    return lump(h, name, x, y, z, 1.2, 2.5, 1.85, turn, draw, indoor, set_=set_)


def tractor(h, name, x, y, z, turn=0.0, colour="paint#3d6b3a@0.35", scoop=True, indoor=False):
    def draw(m, w, d, t):
        b = -t / 2; q = d / 2; m.box((-0.38, -q + 0.7, b + 0.6), (0.38, 0.15, b + 1.25), colour, "z-"); m.box((-0.42, 0.15, b + 0.55), (0.42, q - 0.2, b + 0.95), CHAR); m.box((-0.25, 0.5, b + 0.95), (0.25, 0.95, b + 1.08), YELLOW); m.box((-0.25, 0.9, b + 1.0), (0.25, 1.0, b + 1.45), YELLOW); [wheel_(m, (s * 0.72, q - 0.75, b + 0.62), 0.62, 0.36, 14) or wheel_(m, (s * 0.6, -q + 1.05, b + 0.36), 0.36, 0.26, 10) or m.box((s * 0.72 - 0.2, q - 1.3, b + 1.24), (s * 0.72 + 0.2, q - 0.3, b + 1.3), colour) or m.beam((s * 0.5, q - 0.25, b + 0.9), (s * 0.5, q - 0.25, t / 2 - 0.03), 0.07, 0.07, CHAR, caps=False) for s in (-1, 1)]; m.box((-0.55, q - 0.3, t / 2 - 0.08), (0.55, q - 0.2, t / 2), CHAR); m.tube((0.2, -q + 1.1, b + 1.25), (0.2, -q + 1.1, b + 1.9), 0.04, CHAR, 6)
        m.beam((0, 0.2, b + 1.2), (0, 0.42, b + 1.4), 0.03, 0.03, CHAR); m.tube((0, 0.4, b + 1.38), (0, 0.44, b + 1.42), 0.2, BLACK, 8)
        if scoop: [m.beam((s * 0.55, 0.1, b + 1.0), (s * 0.55, -q + 0.35, b + 0.45), 0.09, 0.12, colour) for s in (-1, 1)]; [m.quad((-0.85, a, b + e), (0.85, a, b + e), (0.85, c, b + g), (-0.85, c, b + g), CHAR, None) or m.quad((0.85, a, b + e), (-0.85, a, b + e), (-0.85, c, b + g), (0.85, c, b + g), CHAR, None) for a, e, c, g in ((-q, 0.1, -q + 0.45, 0.1), (-q + 0.45, 0.1, -q + 0.45, 0.65))]
    return lump(h, name, x, y, z, 1.75, 3.9, 2.2, turn, draw, indoor)


def mower(h, name, x, y, z, turn=0.0, colour="paint#a8412e@0.3", indoor=True):
    """A ride-on mower."""
    def draw(m, w, d, t): b = -t / 2; q = d / 2; m.box((-0.62, -q, b + 0.12), (0.62, -q + 0.95, b + 0.3), colour, "z-"); m.box((-0.35, -q + 0.7, b + 0.3), (0.35, q - 0.15, b + 0.62), CHAR, "z-"); m.box((-0.27, 0.0, b + 0.62), (0.27, 0.5, b + 0.74), "canvas#2f3133@0.3", "z-"); m.box((-0.27, 0.45, b + 0.7), (0.27, 0.55, b + 1.12), "canvas#2f3133@0.3"); m.box((-0.3, 0.55, b + 0.55), (0.3, q, b + 0.95), colour, "z-"); [wheel_(m, (s * 0.52, q - 0.4, b + 0.27), 0.27, 0.22, 10) or wheel_(m, (s * 0.5, -q + 0.12, b + 0.12), 0.12, 0.1, 8) or m.beam((s * 0.33, 0.1, b + 0.65), (s * 0.3, -0.25, b + 1.05), 0.03, 0.03, CHAR, caps=False) for s in (-1, 1)]
    return lump(h, name, x, y, z, 1.25, 2.0, 1.15, turn, draw, indoor)


def forklift(h, name, x, y, z, turn=0.0, colour=YELLOW, indoor=True):
    def draw(m, w, d, t): b = -t / 2; q = d / 2; m.box((-w / 2 + 0.05, -0.5, b + 0.2), (w / 2 - 0.05, q, b + 0.85), colour, "z-"); m.box((-0.3, 0.0, b + 0.85), (0.3, 0.5, b + 0.98), BLACK, "z-"); m.box((-0.3, 0.45, b + 0.95), (0.3, 0.55, b + 1.35), BLACK); [m.beam((s * 0.42, -0.45, b + 0.8), (s * 0.42, -0.3, t / 2 - 0.05), 0.05, 0.05, CHAR, caps=False) or m.beam((s * 0.42, q - 0.15, b + 0.8), (s * 0.42, q - 0.3, t / 2 - 0.05), 0.05, 0.05, CHAR, caps=False) or m.box((s * 0.3 - 0.05, -0.72, b + 0.05), (s * 0.3 + 0.05, -0.62, t / 2), CHAR) or m.box((s * 0.3 - 0.06, -q, b + 0.06), (s * 0.3 + 0.06, -0.72, b + 0.11), STEEL) for s in (-1, 1)]; m.box((-0.45, -0.35, t / 2 - 0.05), (0.45, q - 0.25, t / 2), CHAR); wheels(m, w, (-0.35, q - 0.3), b, 0.25)
    return lump(h, name, x, y, z, 1.15, 2.9, 2.15, turn, draw, indoor)


def lift(h, name, x, y, z, up=1.8, gap=2.9):
    """A two-post vehicle lift, the car standing along y between its posts."""
    for s in (-1, 1): p = h.kit.panel(f"{name}.p{s}", "column", "steelColumn", (x + s * gap / 2, y, z + 1.7), 0, 0, (0.35, 3.4, 0.45), 0); m = p.mesh((x + s * gap / 2, y, z), True); m.box((-0.17, -0.22, 0), (0.17, 0.22, 3.4), "paint#2a5a86@0.25", "z-"); m.box((-0.3, -0.4, 0), (0.3, 0.4, 0.05), "paint#2a5a86@0.25", "z-"); m.box((-0.2, -0.26, up - 0.22), (0.2, 0.26, up + 0.1), CHAR); [m.beam((0, o * 0.2, up - 0.08), (-s * 0.85, o * 1.15, up - 0.08), 0.1, 0.1, CHAR) for o in (-1, 1)]
    h.inside.above(x, y, z + 3).box((x - gap / 2, y - 0.1, z + 3.4), (x + gap / 2, y + 0.1, z + 3.5), "paint#2a5a86@0.25")


def bigrack(h, name, F, u, v, z, storey, w=3.0, d=1.0, high=3.9, seed=1, tiers=3, fill=0.8, set_=None):
    """Pallet racking with a few big things on every beam."""
    q = random.Random(seed)
    def draw(m, w, d, t):
        b = -t / 2; [m.box((x - 0.04, y - 0.04, b), (x + 0.04, y + 0.04, t / 2), "paint#2f5577@0.3", "z-") for x in (-w / 2 + 0.04, w / 2 - 0.04) for y in (-d / 2 + 0.04, d / 2 - 0.04)]
        for i in range(tiers + 1):
            e = b + (0.02 if i == 0 else i * (t - 0.6) / tiers); room = (t - 0.6) / tiers - 0.25
            if i: [m.box((-w / 2, y - 0.03, e - 0.12), (w / 2, y + 0.03, e), SAFETY, "x- x+") for y in (-d / 2 + 0.03, d / 2 - 0.03)]; m.face([(-w / 2, -d / 2, e), (w / 2, -d / 2, e), (w / 2, d / 2, e), (-w / 2, d / 2, e)], PLY, (0, 0, 1)); m.face([(-w / 2, -d / 2, e - 0.02), (w / 2, -d / 2, e - 0.02), (w / 2, d / 2, e - 0.02), (-w / 2, d / 2, e - 0.02)], PLY, (0, 0, -1))
            for k in range(2):
                if q.random() > fill: continue
                x0 = -w / 2 + 0.12 + k * (w - 0.1) / 2; k_, r = q.random(), min(room, 0.45) if i == tiers else room; e2 = q.uniform(0.5, 1.0) * r; m.box((x0, -d / 2 + 0.05, e), (x0 + 1.2, d / 2 - 0.05, e + 0.1), TIMBER, "z- z+")
                if k_ < 0.6: m.box((x0 + 0.04, -d / 2 + 0.08, e + 0.1), (x0 + 1.14, d / 2 - 0.08, e + 0.1 + e2), q.choice(("canvas#8b6b43@0.3", "canvas#9c7c50@0.3", "canvas#a89a78@0.3", "paint#50565a@0.3", "paint#c9c6bb@0.2")), "z-")
                elif k_ < 0.85: [m.lathe([(0.24, 0), (0.24, min(0.8, r)), (0, min(0.8, r))], (x0 + 0.3 + j * 0.55, 0, e + 0.1), q.choice(("paint#2f5577@0.3", "paint#a33a2c@0.3", "paint#3a5a44@0.3")), 9) for j in range(2)]
                else: [m.box((x0 + 0.05, -d / 2 + 0.1 + 0.2 * j, e + 0.1 + 0.1 * j), (x0 + 1.15, d / 2 - 0.1, e + 0.2 + 0.1 * j), q.choice(("canvas#b9b2a0@0.4", "paint#8fa0a0@0.2")), "z-") for j in range(3)]
    return solid(h, name, F, u, v, z, w, d, high, storey, "metalSheet", draw=draw, set_=set_)


def chain(h, name, a, c, high=2.3, set_=None):
    """Chain-link fence between two ground points (x, y, z): posts, two rails, a coarse net."""
    l = math.dist(a[:2], c[:2]); yaw = math.atan2(c[1] - a[1], c[0] - a[0]); lo = min(a[2], c[2]); mid = ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, lo + high / 2); p = h.kit.panel(name, "rail", "railing", mid, yaw, 0, (l, high, 0.06), 0, set=set_); m = p.mesh((mid[0], mid[1], 0)); e = lambda s: a[2] + (c[2] - a[2]) * (s / l + 0.5); wire = "steel#8b8f90@0.4"
    m.tube((-l / 2, 0, e(-l / 2) - 0.3), (-l / 2, 0, e(-l / 2) + high + 0.05), 0.035, ZINC, 6, caps=False)
    for t in (0.06, high): m.beam((-l / 2, 0, e(-l / 2) + t), (l / 2, 0, e(l / 2) + t), 0.035, 0.035, ZINC, caps=False)
    n = max(2, round(l / 0.42))
    for i in range(n):
        for o in (-1, 1):
            s0 = -l / 2 + l * (i + 0.5) / n; s1 = s0 + o * 1.0; f = 1.0
            if abs(s1) > l / 2: f = (l / 2 - abs(s0)) / (abs(s1) - abs(s0)); s1 = math.copysign(l / 2, s1)
            q0, q1 = (s0, 0, e(s0) + 0.08), (s1, 0, e(s1) + 0.08 + (high - 0.1) * f); w = 0.009; [m.quad((q0[0] - w, 0.002 * k, q0[2]), (q0[0] + w, 0.002 * k, q0[2]), (q1[0] + w, 0.002 * k, q1[2]), (q1[0] - w, 0.002 * k, q1[2]), wire, (0, k, 0)) for k in (-1, 1)]
    return p


def container(h, name, x, y, z, turn=0.0, long=6.1, colour="corrugated#7a3a2a@0.4", open_=True):
    """A steel container one can walk into; its doors stand open at the +y end before the turn."""
    G = Frame(x, y, turn); W, T = 2.44, 2.6
    def flat(tag, u0, v0, u1, v1, e0, e1, kind, sup=None): c = G((u0 + u1) / 2, (v0 + v1) / 2); w, d, t = u1 - u0, v1 - v0, e1 - e0; p = h.kit.panel(f"{name}.{tag}", kind, "metalSheet", (*c, z + (e0 + e1) / 2), turn, 0, (w, d, t) if kind in ("floor", "roof") else (w, t, d), 0, supports=sup); p.mesh(None).box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), colour if kind != "floor" else "planks#6d5a40@0.6"); return p
    flat("bed", -W / 2, -long / 2, W / 2, long / 2, 0, 0.14, "floor"); [flat(t, *q, 0.14, T, "wall", f"{name}.bed") for t, q in (("l", (-W / 2, -long / 2, -W / 2 + 0.06, long / 2)), ("r", (W / 2 - 0.06, -long / 2, W / 2, long / 2)), ("b", (-W / 2 + 0.06, -long / 2, W / 2 - 0.06, -long / 2 + 0.06)))]; flat("top", -W / 2, -long / 2, W / 2, long / 2, T, T + 0.08, "roof", f"{name}.l,{name}.r,{name}.b")
    if open_:
        for s in (-1, 1): c = G(s * (W / 2 + 0.55), long / 2 + 0.25); p = h.kit.panel(f"{name}.d{s}", "door", "metalDoor", (*c, z + T / 2), turn + s * 0.45, 0, (1.2, T - 0.2, 0.06), 0, supports=f"{name}.{'l' if s < 0 else 'r'}"); p.mesh(None).box((-0.6, -0.03, -T / 2 + 0.1), (0.6, 0.03, T / 2 - 0.1), colour)
    else: flat("doors", -W / 2 + 0.06, long / 2 - 0.06, W / 2 - 0.06, long / 2, 0.14, T, "wall", f"{name}.bed")


def gable(h, name, a, c, z0, zr, storey, thick, material, inner, build="metalSheet", at=0.5, supports=None, za=None, zc=None):
    """The part of an end wall above the eaves, from a to c (walls' outer line, building on its left going a to c is behind): a triangle whose top is at `at` of the way."""
    l = math.dist(a, c); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); n = (d[1], -d[0]); made = []; za, zc = za if za is not None else z0, zc if zc is not None else z0; k = max(2, round(l / 3.6)); cut = sorted({i / k for i in range(k + 1)} | ({at} if 0 < at < 1 else set())); top = lambda t: za + (zr - za) * t / at if t <= at and at > 0 else zr + (zc - zr) * (t - at) / (1 - at)
    for i, (t0, t1) in enumerate(zip(cut, cut[1:])):
        e0, e1 = top(t0), top(t1); hi = max(e0, e1); g = (e0 + e1) / 2 - z0
        if hi - z0 < 0.12: continue
        c_ = (a[0] + d[0] * l * (t0 + t1) / 2 + n[0] * thick / 2, a[1] + d[1] * l * (t0 + t1) / 2 + n[1] * thick / 2); w = l * (t1 - t0); p = h.kit.panel(f"{name}.{i}", "wall", build, (*c_, z0 + max(0.1, g) / 2), math.atan2(d[1], d[0]), 0, (w, max(0.1, g), thick), storey, supports=supports); m = p.mesh((*c_, 0)); m2 = p.mesh((*c_, 0), True)
        m.upright([(-w / 2, z0), (w / 2, z0), (w / 2, e1), (-w / 2, e0)], thick / 2, material, 1); m2.upright([(-w / 2, z0), (w / 2, z0), (w / 2, e1), (-w / 2, e0)], -thick / 2, inner, -1); made.append(p)
    return made


def compressor(h, name, F, u, v, z, storey=0):
    """An air tank lying on feet with the pump on top."""
    def draw(m, w, d, t): e = -t / 2; m.tube((-w / 2, 0, e + 0.4), (w / 2, 0, e + 0.4), 0.27, "paint#2f5577@0.3", 12); [m.box((x, -0.2, e), (x + 0.08, 0.2, e + 0.2), CHAR, "z-") for x in (-w / 2 + 0.2, w / 2 - 0.3)]; m.box((-0.45, -0.2, e + 0.66), (0.0, 0.2, t / 2 - 0.05), CHAR, "z-"); m.tube((0.25, -0.1, e + 0.9), (0.25, 0.15, e + 0.9), 0.17, "paint#5f6d72@0.3", 10); m.tube((-0.25, -0.26, e + 0.9), (-0.25, -0.2, e + 0.9), 0.2, STEEL, 12)
    return solid(h, name, F, u, v, z, 1.5, 0.6, 1.25, storey, "metalSheet", draw=draw)


def glass(at, wide, sill, high): return {"at": at, "wide": wide, "high": sill + high, "sill": sill, "leaf": None}


def rooms(h):
    """hill.partitions, with `glass` among the openings: a sill and a window one can shoot out and climb through."""
    P0 = partitions(h)
    def P(name, a, b, z0, z1, storey, doors=(), thick=0.16, looks=None, **k):
        made = P0(name, a, b, z0, z1, storey, doors, thick, looks=looks, **k); L = looks or h.inside.looks; l = math.dist(a, b); d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); yaw = math.atan2(d[1], d[0])
        for i, q in enumerate(q for q in doors if "sill" in q):
            c = (a[0] + d[0] * q["at"], a[1] + d[1] * q["at"]); w, e, t = q["wide"], q["sill"], thick / 2; p = h.kit.panel(f"{name}.s{i}", "parapet", "drywall", (*c, z0 + e / 2), yaw, 0, (w, e, thick), storey); m = p.mesh(None, True); m.box((-w / 2, -t, -e / 2), (w / 2, t, e / 2), L.wall, "z- z+ x- x+"); m.box((-w / 2, -t - 0.03, e / 2 - 0.03), (w / 2, t + 0.03, e / 2 + 0.01), L.trim); [m.box((-w / 2, o * (t + 0.015) - 0.015, -e / 2), (w / 2, o * (t + 0.015) + 0.015, -e / 2 + 0.12), L.base, "x- x+ z-") for o in (-1, 1)]
            g = q["high"] - e; p = h.kit.panel(f"{name}.g{i}", "window", "glass", (*c, z0 + e + g / 2), yaw, 0, (w, g, 0.05), storey, supports=f"{name}.s{i}"); m = p.mesh(None, True); n = max(1, round(w / 1.0)); [m.box((x - 0.025, -0.035, -g / 2), (x + 0.025, 0.035, g / 2), L.trim, "z- z+") for x in [-w / 2 + 0.025 + j * (w - 0.05) / n for j in range(n + 1)]]; [m.box((-w / 2, -0.035, y), (w / 2, 0.035, y + 0.05), L.trim, "x- x+") for y in (-g / 2, g / 2 - 0.05)]
            for o in (-1, 1): m.quad((-w / 2 + 0.05, o * 0.006, -g / 2 + 0.05), (w / 2 - 0.05, o * 0.006, -g / 2 + 0.05), (w / 2 - 0.05, o * 0.006, g / 2 - 0.05), (-w / 2 + 0.05, o * 0.006, g / 2 - 0.05), lab.GLASS, (0, o, 0))
        return made
    return P


def wheel_(m, c, r=0.45, wide=0.28, n=10):
    """A tyre with a pale rim on its outer side, axle along x. Few triangles: yards have many wheels."""
    s = 1 if c[0] > 0 else -1; o = c[0] + s * wide / 2; i = c[0] - s * wide / 2; ring = [(c[1] + r * math.cos(2 * math.pi * k / n), c[2] + r * math.sin(2 * math.pi * k / n)) for k in range(n)]; rim = [(c[1] + (y - c[1]) * 0.58, c[2] + (z - c[2]) * 0.58) for y, z in ring][::2]
    for k in range(n): a, b = ring[k], ring[(k + 1) % n]; m.quad((i, *a), (i, *b), (o, *b), (o, *a), RUBBER, (0, (a[0] + b[0]) / 2 - c[1], (a[1] + b[1]) / 2 - c[2]))
    m.face([(o, *p) for p in ring], RUBBER, (s, 0, 0)); m.face([(o + s * 0.006, *p) for p in rim], "steel#a9abab@0.25", (s, 0, 0))


def bags(h, x, y, z, turn=0.0, long=2.4, rows=3, set_="occupied"):
    """A breastwork of sandbags, each a plain cushion."""
    h.bagged = getattr(h, "bagged", 0) + 1; q = random.Random(h.bagged); W, D, T = 0.56, 0.46, 0.27
    def draw(m, w, d, t):
        for j in range(rows):
            n = round(long / W); off = W / 2 if j % 2 else 0
            for i in range(n - (j % 2)):
                x0 = -w / 2 + i * W + off; e = -t / 2 + j * T; k = q.uniform(-0.03, 0.03); c = q.choice(("canvas#a08e66@0.45", "canvas#94835c@0.5", "canvas#ab9a72@0.4")); lo = [(x0 + 0.01, -d / 2 + k), (x0 + W - 0.01, -d / 2 + k), (x0 + W - 0.01, d / 2 + k), (x0 + 0.01, d / 2 + k)]; up = [(a + (0.05 if a < x0 + W / 2 else -0.05), b * 0.78 + k * 0.2) for a, b in lo]
                for s in range(4): r = (s + 1) % 4; m.quad((*lo[s], e), (*lo[r], e), (*up[r], e + T), (*up[s], e + T), c, (lo[s][0] + lo[r][0] - 2 * x0 - W, lo[s][1] + lo[r][1] - 2 * k, 0.3))
                m.face([(*p, e + T) for p in up], c, (0, 0, 1))
    return outdoor(h, f"bags.{h.bagged}", x, y, z, round(long / W) * W, D, rows * T, draw, turn, "concrete", set_)


def mast(h, name, x, y, z, high=6.5, turn=0.0, circuit="yard", heads=2, candela=2600, radius=20):
    """A lamp on a steel pole with one or two flat heads."""
    p = h.kit.panel(name, "column", "steelColumn", (x, y, z + high / 2 - 0.2), turn, 0, (0.16, high + 0.4, 0.16), 0); m = p.mesh((x, y, z)); m.tube((0, 0, -0.4), (0, 0, high), 0.07, "steel#6d6a64@0.35", 7); m.box((-0.22, -0.22, -0.3), (0.22, 0.22, 0.45), WORN, "z-")
    for o in ((-1, 1) if heads == 2 else (1,)): m.box((o * 0.1 if o > 0 else -0.95, -0.03, high - 0.12), (0.95 if o > 0 else -0.1, 0.03, high - 0.04), "steel#6d6a64@0.35"); m.box((o * 0.95 - 0.3, -0.17, high - 0.14), (o * 0.95 + 0.3, 0.17, high), CHAR); m.face([(o * 0.95 - 0.25, -0.13, high - 0.145), (o * 0.95 + 0.25, -0.13, high - 0.145), (o * 0.95 + 0.25, 0.13, high - 0.145), (o * 0.95 - 0.25, 0.13, high - 0.145)], "paint#fff1cf@0!1", (0, 0, -1))
    h.kit.light((x, y, z + high - 0.4), "#ffe3b4", candela, radius, circuit)


CELL = 2.1  # the game's ground is a net of 2 m: a cut reaches one mesh past a wall that has the hill on its other side
bx = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def under(kit, land, ring, e, drop=0.08, cell=CELL):
    """The cut below a floor at height e. Sides with higher ground outside are taken one mesh further out."""
    ring = ring if area2(ring) > 0 else ring[::-1]; lines = []
    for a, c in zip(ring, ring[1:] + ring[:1]):
        l = math.dist(a, c); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); o = (d[1], -d[0]); k = max(2, round(l / 2)); high = max(land(a[0] + d[0] * l * j / k + o[0] * q, a[1] + d[1] * l * j / k + o[1] * q) for j in range(k + 1) for q in (0.0, 1.0, 2.0)); r = cell if high > e - 0.03 else -0.12; lines.append(((a[0] + o[0] * r, a[1] + o[1] * r), d))
    out = []
    for (p, d), (q, g) in zip([lines[-1]] + lines[:-1], lines): t = ((q[0] - p[0]) * g[1] - (q[1] - p[1]) * g[0]) / (d[0] * g[1] - d[1] * g[0]); out.append((p[0] + d[0] * t, p[1] + d[1] * t))
    return cut_ring(kit, out, e - drop)


def thresholds(h, land, prefixes, skip=(), cuts=None, over="concreteWorn#a39b8b@0.55", side="concrete#9c9486@0.5", slope=6.0, flat=0.3):
    """Before every outer door: nothing where the ground fits, a landing with a ramp or steps where it lies lower, a sunk apron where it lies higher."""
    s = h.street
    for p in list(h.kit.panels):
        o = p.props.get("opening")
        if p.kind != "wall" or not o or o[3] - o[1] < 2.1 or not p.name.startswith(tuple(prefixes)) or (skip and p.name.startswith(tuple(skip))): continue
        e = p.center[2] + o[1]; c, s_ = math.cos(p.yaw), math.sin(p.yaw); u = (o[0] + o[2]) / 2; n = (-s_, c); t = p.props["size"][2] / 2; x, y = p.center[0] + c * u + n[0] * t, p.center[1] + s_ * u + n[1] * t; w = o[2] - o[0] + 0.5; g = land(x + n[0] * 0.3, y + n[1] * 0.3); g2 = land(x + n[0] * 1.6, y + n[1] * 1.6)
        if e - g > 2.2: continue  # a tall window or a door upstairs
        def slab(far, top, deep): cx, cy = x + n[0] * far / 2, y + n[1] * far / 2; s.pad(cx - w / 2, cy - far / 2, cx + w / 2, cy + far / 2, top, deep, over, side, turn=p.yaw)
        if max(g, g2) > e - 0.015:
            slab(1.7, e - 0.005, 0.5); ring = [(x + n[0] * d_ + c * a, y + n[1] * d_ + s_ * a) for d_, a in ((0.0, -w / 2 + 0.12), (0.0, w / 2 - 0.12), (1.58, w / 2 - 0.12), (1.58, -w / 2 + 0.12))]
            if cuts is not None: cuts.append(cut_ring(h.kit, ring if area2(ring) > 0 else ring[::-1], e - 0.35))
        elif g < e - 0.03:
            far = 0.7 if e - g > flat else 0.0
            if far: slab(far, e, 1.0 + e - g)
            way_down(s, land, (x + n[0] * far, y + n[1] * far), n, w, e, slope=5.5 if w > 3 else slope, always="ramp" if w > 3 else None, over=over)
