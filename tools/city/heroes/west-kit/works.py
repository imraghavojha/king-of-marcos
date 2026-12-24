"""Plant rooms: pipes with their flanges, wheels and gauges, pumps, boilers lying down, switch cabinets, warning boards. First drawn for Jackson's pump house."""
from fit import *  # noqa: F401,F403

RED, BLUE, GREEN, ORANGE, YELLOW, GREY = "paint#a92d22@0.25", "paint#2f6d9e@0.25", "paint#4b8a62@0.25", "paint#c8762f@0.25", "paint#dba92a@0.25", "paint#7d8486@0.3"


def ring(m, c, d, r, w, mat, n=12):
    """A flange: a short wide tube at c along the unit axis d."""
    m.tube(tuple(c[i] - d[i] * w / 2 for i in range(3)), tuple(c[i] + d[i] * w / 2 for i in range(3)), r, mat, n)


def run(m, pts, r, mat, n=10, flanges=True):
    """A pipe through points in space, a ball at each bend, flanges at both ends."""
    for i, (a, c) in enumerate(zip(pts, pts[1:])):
        d = tuple((c[k] - a[k]) / math.dist(a, c) for k in range(3)); m.tube(a, c, r, mat, n, caps=i in (0, len(pts) - 2))
        if i: m.lathe([(0, -r), (r * 0.72, -r * 0.7), (r, 0), (r * 0.72, r * 0.7), (0, r)], a, mat, n)
        if flanges and i == 0: ring(m, a, d, r * 1.45, 0.05, mat, n)
        if flanges and i == len(pts) - 2: ring(m, c, d, r * 1.45, 0.05, mat, n)


def wheel(m, c, n_, r_=0.18, mat=RED):
    u, v = ((-n_[1], n_[0], 0), (0, 0, 1)) if abs(n_[2]) < 0.9 else ((1, 0, 0), (0, 1, 0)); q = [tuple(c[i] + r_ * (u[i] * math.cos(t * math.pi / 5) + v[i] * math.sin(t * math.pi / 5)) for i in range(3)) for t in range(10)]; [m.beam(a, e, 0.025, 0.025, mat, caps=False) for a, e in zip(q, q[1:] + q[:1])]; [m.beam(q[i], q[i + 5], 0.02, 0.015, mat, caps=False) for i in (0, 2)]; m.tube(c, tuple(c[i] - n_[i] * r_ * 1.4 for i in range(3)), 0.02, STEELY, 5)


def gauge(m, c, n_, r_=0.07):
    u = (-n_[1], n_[0], 0); [m.face([tuple(c[i] + n_[i] * o + q * (u[i] * math.cos(t * math.pi / 5) + (math.sin(t * math.pi / 5) if i == 2 else 0)) for i in range(3)) for t in range(10)], c_, n_) for q, o, c_ in ((r_, 0.02, IRON), (r_ * 0.84, 0.023, "paint#efeadb@0.1"))]; m.tube(tuple(c[i] - n_[i] * 0.04 for i in range(3)), tuple(c[i] + n_[i] * 0.02 for i in range(3)), r_, IRON, 10); m.beam(tuple(c[i] + n_[i] * 0.026 for i in range(3)), tuple(c[i] + n_[i] * 0.026 + r_ * 0.7 * (u[i] * 0.6 + (0.8 if i == 2 else 0)) for i in range(3)), 0.008, 0.003, RED)


def plinth(m, w, d, t, high=0.16): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + high), "concrete#a9a698@0.35", "z-"); [m.box((x0, y0, -t / 2 + high), (x1, y1, -t / 2 + high + 0.004), YELLOW, "z- x- x+ y- y+") for x0, y0, x1, y1 in ((-w / 2, -d / 2, w / 2, -d / 2 + 0.07), (-w / 2, d / 2 - 0.07, w / 2, d / 2))]


def pumpset(colour, motor=GREY):
    """A pump and its motor on one bed, the pipes rising from the pump. Long side along x."""
    def draw(m, w, d, t):
        plinth(m, w, d, t); z = -t / 2 + 0.56; m.box((-w / 2 + 0.1, -0.24, -t / 2 + 0.16), (w / 2 - 0.1, 0.24, -t / 2 + 0.26), IRON, "z-"); m.tube((0.12, 0, z), (w / 2 - 0.15, 0, z), 0.23, motor, 14); [m.box((0.2 + i * 0.12, -0.25, z - 0.2), (0.23 + i * 0.12, 0.25, z + 0.2), motor, "z-") for i in range(int((w / 2 - 0.45) / 0.12))]; m.box((0.35, -0.16, z + 0.2), (0.65, 0.1, z + 0.36), motor, "z-"); [m.box((x - 0.05, -0.2, -t / 2 + 0.26), (x + 0.05, 0.2, z - 0.12), IRON, "z- z+") for x in (0.3, w / 2 - 0.3)]
        m.tube((-0.2, 0, z), (0.12, 0, z), 0.05, STEELY, 8); m.box((-0.16, -0.12, z - 0.12), (0.08, 0.12, z + 0.12), YELLOW); m.tube((-0.72, 0, z), (-0.3, 0, z), 0.27, colour, 14); m.tube((-0.51, 0, z), (-0.51, 0, t / 2), 0.11, colour, 10); ring(m, (-0.51, 0, z + 0.42), (0, 0, 1), 0.17, 0.05, colour); m.tube((-0.72, 0, z), (-w / 2 + 0.02, 0, z), 0.13, colour, 10); ring(m, (-w / 2 + 0.06, 0, z), (1, 0, 0), 0.19, 0.05, colour); gauge(m, (-0.51, -0.27, z + 0.05), (0, -1, 0))
    return draw


def tank_(colour, legs=False):
    """A lying boiler or vessel, its door and burner toward -x."""
    def draw(m, w, d, t):
        r = d / 2 - 0.06; z = -t / 2 + 0.32 + r; plinth(m, w, d, t, 0.14); [m.box((x - 0.08, -r * 0.8, -t / 2 + 0.14), (x + 0.08, r * 0.8, z - r * 0.62), IRON, "z- z+") for x in (-w * 0.3, w * 0.3)]; m.tube((-w / 2 + 0.3, 0, z), (w / 2 - 0.1, 0, z), r, colour, 20); ring(m, (-w / 2 + 0.3, 0, z), (1, 0, 0), r + 0.05, 0.1, "steel#6d7274@0.3", 20); [ring(m, (x, 0, z), (1, 0, 0), r + 0.012, 0.05, "steel#b9bcbc@0.2", 20) for x in (-w * 0.16, w * 0.12, w * 0.38)]
        e = w / 2 - 0.1; m.tube((e, 0, z), (e + 0.05, 0, z), 0.3, "steel#6d7274@0.3", 14); [m.tube((e, (r - 0.1) * math.cos(k * math.pi / 8), z + (r - 0.1) * math.sin(k * math.pi / 8)), (e + 0.03, (r - 0.1) * math.cos(k * math.pi / 8), z + (r - 0.1) * math.sin(k * math.pi / 8)), 0.025, IRON, 6) for k in range(16)]; m.beam((e + 0.06, -0.22, z), (e + 0.06, 0.22, z), 0.05, 0.03, IRON); m.box((e, -0.2, z + 0.36), (e + 0.012, 0.2, z + 0.54), "steel#c6b27a@0.2", "x-"); m.tube((-w / 2, 0, z - 0.12), (-w / 2 + 0.3, 0, z - 0.12), 0.22, "paint#3b5f86@0.25", 12); m.box((-w / 2 - 0.0, -0.3, z + 0.16), (-w / 2 + 0.22, 0.3, z + 0.5), "paint#3f4648@0.2"); m.box((-w / 2 - 0.004, -0.22, z + 0.36), (-w / 2, -0.14, z + 0.44), "paint#4fd06a@0!0.7", "x+"); m.box((-w / 2 - 0.004, -0.06, z + 0.36), (-w / 2, 0.02, z + 0.44), "paint#ff5a3a@0!0.6", "x+"); gauge(m, (-w / 2 + 0.24, -r * 0.55, z + 0.62), (-1, 0, 0), 0.09); m.tube((w * 0.3, 0, z + r - 0.05), (w * 0.3, 0, t / 2), 0.16, "steel#9a9d9b@0.3", 12); ring(m, (w * 0.3, 0, z + r + 0.05), (0, 0, 1), 0.24, 0.05, "steel#6d7274@0.3")
    return draw


def cabinets(n, colour="paint#8d9694@0.25", live=True):
    def draw(m, w, d, t):
        m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), colour, "z-"); r = random.Random(n)
        for i in range(n): x = -w / 2 + (i + 0.5) * w / n; m.box((x - w / n / 2 + 0.015, -d / 2 - 0.015, -t / 2 + 0.1), (x + w / n / 2 - 0.015, -d / 2, t / 2 - 0.05), colour, "y+"); m.box((x + w / n / 2 - 0.09, -d / 2 - 0.05, 0.0), (x + w / n / 2 - 0.06, -d / 2 - 0.015, 0.18), IRON); m.box((x - 0.12, -d / 2 - 0.02, t / 2 - 0.55), (x + 0.08, -d / 2 - 0.015, t / 2 - 0.35), "paint#1d2224@0.05", "y+"); [m.box((x - 0.12 + j * 0.09, -d / 2 - 0.025, t / 2 - 0.68), (x - 0.07 + j * 0.09, -d / 2 - 0.015, t / 2 - 0.63), r.choice(("paint#4fd06a@0!0.7", "paint#ff5a3a@0!0.6", "paint#d9b23a@0.2")) if live else IRON, "y+") for j in range(3)]
        x = -w / 2 + 0.5 * w / n; z = 0.1; m.face([(x - 0.13, -d / 2 - 0.018, z), (x + 0.09, -d / 2 - 0.018, z), (x - 0.02, -d / 2 - 0.018, z + 0.2)], YELLOW, (0, -1, 0)); m.beam((x - 0.0, -d / 2 - 0.021, z + 0.15), (x - 0.04, -d / 2 - 0.021, z + 0.05), 0.02, 0.002, IRON)
    return draw


def hazard(m, F, u, z, words, sub, w=0.62, field=YELLOW, ink=IRON):
    """A warning board of the works."""
    F.box(m, (u - w / 2, -0.03, z), (u + w / 2, 0, z + 0.62), field, "y+"); F.box(m, (u - w / 2, -0.034, z + 0.44), (u + w / 2, -0.03, z + 0.62), ink, "y+"); small(m, words, F(u, -0.038, z + 0.485), 0.1, field, F.way(1, 0), fit=w * 0.95)
    for i, line in enumerate(sub): small(m, line, F(u, -0.034, z + 0.33 - i * 0.115), 0.065, ink, F.way(1, 0), fit=w * 0.95)
