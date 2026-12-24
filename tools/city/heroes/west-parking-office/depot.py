# The lower floor (yard, workshop, impound store), the stairs' edges and the rooms of the two towers. Runs inside model.py.
BLUEP = "paint#2f6d9e@0.25"
def buggy(number, flat=False):
    """The little white car of the wardens: three seats' worth of plastic on three wheels, 2.7 m long. Its front is -x."""
    def draw(m, w, d, t):
        g = -t / 2; q = lambda x0, x1, y, z0, z1: (x0, y, z0, x1, z1)
        for x, ys in ((-0.95, (0.0,)), (0.85, (-0.56, 0.56))): [(m.tube((x, y - 0.07, g + 0.24), (x, y + 0.07, g + 0.24), 0.24, "paint#17181a@0.4", 14), m.tube((x, y - 0.075, g + 0.24), (x, y + 0.075, g + 0.24), 0.12, "steel#a7a9aa@0.2", 10)) for y in ys]
        side = [(-1.3, 0.34), (1.28, 0.34), (1.32, 0.86), (0.62, 0.95), (-0.62, 0.95), (-1.28, 0.72)]
        for o in (-1, 1): m.face([(x, o * 0.62, g + z) for x, z in side], WHITE, (0, o, 0)); m.box((-0.55, min(o * 0.62, o * 0.628), g + 0.62), (1.2, max(o * 0.62, o * 0.628), g + 0.74), MAROON); m.text("PARKING", (0.36, o * 0.632, g + 0.42), 0.15, MAROON, 0.002, right=(-o, 0, 0), fit=1.1); m.box((-0.5, min(o * 0.63, o * 0.64), g + 0.78), (-0.36, max(o * 0.63, o * 0.64), g + 0.81), IRON)
        for (x0, z0), (x1, z1) in zip(side, side[1:] + side[:1]): m.quad((x0, -0.62, g + z0), (x0, 0.62, g + z0), (x1, 0.62, g + z1), (x1, -0.62, g + z1), WHITE if z0 + z1 > 0.7 else IRON, ((x0 + x1) / 2 if abs(x1 - x0) < 0.2 else 0, 0, (z0 + z1) / 2 - 0.6 if abs(x1 - x0) >= 0.2 else 0))
        glass_, roof_ = "paint#2a3a42@0.05", g + 1.58; a, c = [(-0.62, 0.95), (0.62, 0.95), (0.5, 1.5), (-0.34, 1.5)], "paint#e2e0d6@0.12"
        for o in (-1, 1): m.face([(x, o * 0.58, g + z) for x, z in a], glass_, (0, o, 0)); m.beam((0.08, o * 0.585, g + 0.95), (0.08, o * 0.585, g + 1.5), 0.05, 0.02, c)
        m.quad((-0.62, -0.58, g + 0.95), (-0.62, 0.58, g + 0.95), (-0.34, 0.58, g + 1.5), (-0.34, -0.58, g + 1.5), glass_, (-1, 0, 0.4)); m.quad((0.62, -0.58, g + 0.95), (0.62, 0.58, g + 0.95), (0.5, 0.58, g + 1.5), (0.5, -0.58, g + 1.5), glass_, (1, 0, 0.2)); m.box((-0.42, -0.62, g + 1.5), (0.6, 0.62, roof_), c)
        [m.beam((x0, o * 0.59, g + 0.95), (x1, o * 0.59, g + 1.5), 0.06, 0.05, c) for o in (-1, 1) for x0, x1 in ((-0.62, -0.34), (0.62, 0.5))]; m.box((-0.08, -0.36, roof_), (0.12, 0.36, roof_ + 0.04), IRON, "z-"); m.box((-0.06, -0.34, roof_ + 0.04), (0.1, 0.34, t / 2), AMBER, "z-")
        for o in (-1, 1): m.lathe([(0.075, 0), (0.06, 0.03), (0, 0.035)], (-1.18, o * 0.42, g + 0.74), "paint#f4efd8@0!0.3", 10); m.box((1.31, o * 0.5 - 0.06, g + 0.6), (1.335, o * 0.5 + 0.06, g + 0.78), "paint#a3231e@0.1"); m.beam((-0.55, o * 0.62, g + 1.0), (-0.62, o * 0.74, g + 1.06), 0.03, 0.08, IRON)
        m.text(str(number), (0.95, 0, g + 0.9 + 0.012), 0.2, MAROON, 0.002, right=(0, 1, 0), up=(-1, 0, 0), fit=0.5); m.box((-1.36, -0.5, g + 0.34), (-1.28, 0.5, g + 0.46), IRON); m.box((1.28, -0.55, g + 0.34), (1.37, 0.55, g + 0.46), IRON)
    return draw
Z0 = lambda name, x, y, w, d, t, draw, turn=0.0, build="metalSheet", **k: solid(h, name, Frame(x, y, turn), 0, 0, L, w, d, t, 0, build=build, draw=draw, **k)
# ---- The yard: four bays with a car and a charger each, seen from the street through the arches.
for i, (x, turn, n_) in enumerate(((-0.05, math.pi / 2, 4), (3.1, math.pi / 2, 7), (10.4, math.pi / 2 + 0.05, 9))): Z0(f"car{i}", x, -8.0, 2.7, 1.28, 1.72, buggy(n_), turn)
m = b.on(4, -7, L)
for x in (-1.75, 1.4, 4.9, 8.4): m.quad((x - 0.05, -10.4, L + 0.004), (x + 0.05, -10.4, L + 0.004), (x + 0.05, -5.6, L + 0.004), (x - 0.05, -5.6, L + 0.004), WHITE, (0, 0, 1))
for i, x in enumerate((-0.4, 3.1, 10.4)): Z0(f"charger{i}", x + 0.95, -4.35, 0.42, 0.3, 1.4, lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#d9dcd8@0.15", "z-"), m.box((-0.14, -d / 2 - 0.01, 0.25), (0.14, -d / 2, 0.5), "paint#6fb0a0@0!0.45", "y+"), m.box((-0.05, -d / 2 - 0.05, -0.1), (0.05, -d / 2, 0.08), IRON), m.tube((0.0, -d / 2 - 0.04, -0.1), (0.12, -d / 2 - 0.12, -0.55), 0.018, IRON, 5), m.tube((0.12, -d / 2 - 0.12, -0.55), (0.0, -d / 2 - 0.1, -0.66), 0.018, IRON, 5)))
F = wall("x+", 11.5, -7.4); m = b.on(10.9, -7.4, L); [disc(m, F(u, -0.02, L + 1.75), 0.3, F.way(0, -1), F.way(1, 0), "") for u in (-2.0, -1.2, 1.3, 2.1)]; [cone(b.on(x, y, L), x, y, L) for x, y in ((5.6, -4.5), (5.95, -4.45), (5.75, -4.85), (6.35, -10.1), (7.3, -10.1))]; [cone(b.on(5.6, -4.5, L), 5.6, -4.5, L + 0.16 * j) for j in (1, 2)]
F = wall("y+", -4.08, 5.1); m = b.on(5.1, -4.6, L); F.box(m, (-1.0, -0.03, L + 1.7), (1.0, 0, L + 2.2), MAROON, "y+"); m.text("RETURN THE KEYS", F(0, -0.034, L + 1.86), 0.16, CREAM, 0.003, right=F.way(1, 0), fit=1.9)
for x, y in ((-0.3, -6.0), (3.2, -6.0), (6.6, -8.4), (10.0, -6.0)): strip(kit, b, Frame(x, y, 0), -0.9, 0.9, 0, TL, "yard", 560, 8, hang=0.02, wide=0.14)
# ---- The workshop: clamps in for repair, one on the bench with its plate off.
def bench_(m, w, d, t):
    m.box((-w / 2, -d / 2, t / 2 - 0.08), (w / 2, d / 2, t / 2), DARKOAK); [m.box((x - 0.05, y - 0.05, -t / 2), (x + 0.05, y + 0.05, t / 2 - 0.08), GREYP, "z- z+") for x in (-w / 2 + 0.1, 0, w / 2 - 0.1) for y in (-d / 2 + 0.08, d / 2 - 0.08)]; m.box((-w / 2 + 0.1, -d / 2 + 0.08, -t / 2 + 0.2), (w / 2 - 0.1, d / 2 - 0.05, -t / 2 + 0.24), GREYP)
    m.box((w / 2 - 0.6, -d / 2 - 0.06, t / 2), (w / 2 - 0.42, 0.05, t / 2 + 0.17), BLUEP); m.tube((w / 2 - 0.51, -d / 2 - 0.2, t / 2 + 0.09), (w / 2 - 0.51, -d / 2 - 0.06, t / 2 + 0.09), 0.02, STEELY, 6); m.beam((w / 2 - 0.66, -d / 2 - 0.19, t / 2 + 0.09), (w / 2 - 0.36, -d / 2 - 0.19, t / 2 + 0.09), 0.018, 0.018, STEELY); clamp(m, (-0.35, 0.0, t / 2 + 0.01), (1, 0, 0), (0, 1, 0), (0, 0, 1), YELLOW, 1.0); m.box((-w / 2 + 0.2, -0.1, t / 2), (-w / 2 + 0.6, 0.15, t / 2 + 0.2), "paint#a3231e@0.2", "z-"); [m.box((0.4 + i * 0.1, -0.2 + 0.05 * (i % 2), t / 2), (0.44 + i * 0.1, 0.05, t / 2 + 0.02), STEELY) for i in range(4)]
Z0("bench", -8.05 + 0.4, -7.3, 3.4, 0.75, 0.92, bench_, math.pi / 2, "woodDoor"); F = wall("x-", -8.05, -7.3); m = b.on(-7.6, -7.3, L); F.box(m, (-1.7, -0.03, L + 1.25), (1.7, 0, L + 2.3), "planks#a27c50@0.2", "y+"); r = random.Random(71)
for i in range(13): u = -1.5 + i * 0.25; l = r.uniform(0.2, 0.62); F.box(m, (u - 0.014, -0.05, L + 2.16 - l), (u + 0.014, -0.03, L + 2.16), r.choice((STEELY, IRON, "paint#a3231e@0.2")), "y+"); F.box(m, (u - 0.045, -0.055, L + 2.16 - l), (u + 0.045, -0.03, L + 2.22 - l), STEELY, "y+")
Z0("rackA", -4.9, -10.2, 2.6, 0.5, 1.6, shelving(81)); Z0("drill", -3.0, -10.05, 0.5, 0.6, 1.7, lambda m, w, d, t: (m.box((-0.2, -0.25, -t / 2), (0.2, 0.25, -t / 2 + 0.08), IRON, "z-"), m.tube((0, 0.12, -t / 2 + 0.08), (0, 0.12, t / 2 - 0.1), 0.045, STEELY, 10), m.box((-0.12, -0.25, t / 2 - 0.42), (0.12, 0.22, t / 2), "paint#4b8a62@0.25"), m.tube((0, -0.16, t / 2 - 0.42), (0, -0.16, t / 2 - 0.62), 0.03, STEELY, 8), m.box((-0.17, -0.28, 0.0), (0.17, 0.08, 0.04), IRON), m.beam((0.12, -0.05, t / 2 - 0.25), (0.34, -0.2, t / 2 - 0.4), 0.02, 0.02, STEELY)))
def heap(m, w, d, t):  # a pallet with clamps thrown on it
    [m.box((-w / 2, y, -t / 2), (w / 2, y + 0.1, -t / 2 + 0.12), "lumber#a08055@0.4", "z-") for y in (-d / 2, -0.05, d / 2 - 0.1)]; m.box((-w / 2, -d / 2, -t / 2 + 0.12), (w / 2, d / 2, -t / 2 + 0.15), "lumber#a08055@0.4"); r = random.Random(17)
    for i in range(11): a = r.uniform(0, 6.28); e = r.uniform(-0.25, 0.25); u = (math.cos(a), math.sin(a), e); l = math.sqrt(1 + e * e); u = tuple(c / l for c in u); v = (-math.sin(a), math.cos(a), 0.0); n_ = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); clamp(m, (r.uniform(-0.3, 0.3), r.uniform(-0.25, 0.25), -t / 2 + 0.17 + 0.055 * i), u, v, n_, (YELLOW, YELLOW, "paint#d8622a@0.25")[i % 3], 0.95)
Z0("heap", -3.4, -5.4, 1.2, 1.0, 0.8, heap, 0.2); f.bin(Frame(-7.6, -9.6, 0), 0, 0, 0); strip(kit, b, Frame(-5.2, -8.4, 0), -1.0, 1.0, 0, TL, "depot", 560, 8, hang=0.02, wide=0.14); strip(kit, b, Frame(-5.2, -5.6, 0), -1.0, 1.0, 0, TL, "depot", 500, 8, hang=0.02, wide=0.14, light=False)
# ---- The impound store: what stood in the wrong place. The boat has a ticket too.
def boat(m, w, d, t):
    g = -t / 2; K = [(-w / 2, 0.0, 0.62, 0.95), (-w * 0.3, 0.42, 0.42, 0.9), (0.0, 0.62, 0.36, 0.88), (w * 0.3, 0.6, 0.38, 0.9), (w / 2, 0.45, 0.5, 0.92)]
    for (x0, b0, k0, s0_), (x1, b1, k1, s1_) in zip(K, K[1:]):
        for o in (-1, 1):
            for mat, sg in (("paint#2c5f86@0.2", 1), ("planks#a27c50@0.2", -1)): m.quad((x0, o * b0, g + s0_), (x1, o * b1, g + s1_), (x1, o * b1 * 0.75, g + k1 + 0.12), (x0, o * b0 * 0.75, g + k0 + 0.12), mat, (0, o * sg, 0.02)); m.quad((x0, o * b0 * 0.75, g + k0 + 0.12), (x1, o * b1 * 0.75, g + k1 + 0.12), (x1, 0, g + k1), (x0, 0, g + k0), mat, (0, 0.3 * o * sg, -sg))
            m.beam((x0, o * b0, g + s0_), (x1, o * b1, g + s1_), 0.05, 0.05, OAK)
    m.quad((w / 2, -0.45, g + 0.92), (w / 2, 0.45, g + 0.92), (w / 2, 0.34, g + 0.6), (w / 2, -0.34, g + 0.6), "paint#e9e4d6@0.2", (1, 0, 0)); m.box((-0.12, -0.6, g + 0.74), (0.16, 0.6, g + 0.78), OAK); m.box((0.9, -0.58, g + 0.74), (1.15, 0.58, g + 0.78), OAK); m.text("NOT A CAR", (w / 2 + 0.003, 0, g + 0.72), 0.12, MAROON, 0.002, right=(0, 1, 0), fit=0.66)
    [m.beam((x, -0.5, g + 0.3), (x, 0.5, g + 0.3), 0.07, 0.07, GALV) for x in (-0.6, 0.8)]; m.beam((-w / 2 - 0.05, 0, g + 0.28), (1.4, 0, g + 0.28), 0.08, 0.08, GALV); [m.tube((0.5, y - 0.06, g + 0.22), (0.5, y + 0.06, g + 0.22), 0.22, "paint#17181a@0.4", 14) for y in (-0.6, 0.6)]; m.box((-0.5, 0.63, g + 0.6), (-0.24, 0.66, g + 0.86), "paint#f0dc6a@0.1"); clamp(m, (0.5, -0.67, g + 0.22), (1, 0, 0), (0, 0, 1), (0, -1, 0), YELLOW, 1.0)
Z0("boat", -2.0, 2.2, 3.6, 1.35, 1.0, boat, 0.04, "woodDoor")
r = random.Random(33)
for i in range(7):  # bicycles leaning in a row on the north wall and behind the pillar
    x, y, t = [(-7.6, -3.2 + i * 0.62, 0.0) if i < 5 else (2.0 + (i - 5) * 0.65, -0.2, math.pi / 2)][0]; x += 0.45 if i < 5 else 0; before = len(kit.panels); bicycle(s, lambda *_: L, x, y, t + r.uniform(-0.08, 0.08), r.choice(("paint#2f5f7f@0.2", "paint#8a2f2a@0.2", "paint#3e6b4a@0.2", "paint#d0cabb@0.2", "paint#26282b@0.2")))
def scooter(m, w, d, t): g = -t / 2; [m.tube((x, -0.025, g + 0.11), (x, 0.025, g + 0.11), 0.11, IRON, 12) for x in (-w / 2 + 0.12, w / 2 - 0.12)]; m.box((-w / 2 + 0.25, -0.07, g + 0.12), (w / 2 - 0.2, 0.07, g + 0.17), "paint#3f8f6a@0.2"); m.tube((w / 2 - 0.15, 0, g + 0.14), (w / 2 - 0.27, 0, t / 2 - 0.02), 0.025, IRON, 6); m.beam((w / 2 - 0.27, -0.22, t / 2 - 0.02), (w / 2 - 0.27, 0.22, t / 2 - 0.02), 0.03, 0.03, IRON)
for i in range(6): Z0(f"scooter{i}", 4.35, -1.6 + i * 0.42, 1.15, 0.16, 1.1, scooter, math.pi + r.uniform(-0.12, 0.12))
Z0("rackB", 3.2, 4.0, 2.6, 0.5, 2.1, shelving(91)); F = wall("y+", 4.25, -6.0); m = b.on(-6.0, 3.8, L)
for i in range(24):  # number plates nobody came back for
    u, z = -1.5 + (i % 6) * 0.5, L + 1.1 + (i // 6) * 0.3; bg = r.choice((WHITE, WHITE, "paint#d9d3a8@0.15", "paint#c3d3dc@0.15")); F.box(m, (u - 0.16, -0.015, z), (u + 0.16, 0, z + 0.16), bg, "y+"); small(m, "".join(r.choice("BCDFGHKLNPRTVXZ") for _ in range(3)) + " " + str(r.randint(1000, 9999)), F(u, -0.017, z + 0.045), 0.07, IRON if i % 3 else MAROON, F.way(1, 0), fit=0.29)
for x, y in ((-5.8, -1.8), (-1.6, -1.8), (2.6, 1.8), (-5.8, 2.4)): strip(kit, b, Frame(x, y, 0), -0.8, 0.8, 0, TL, "depot", 420, 7, hang=0.02, wide=0.14, light=x != -5.8 or y < 0)
G = wall("y+", -4.08, 1.6)
# ---- The foot of the east tower: stair and lift.
def shaft(x0, y0, x1, y1, z0, z1, storey, name): p = kit.panel(name, "partition", "concrete", ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), 0, 0, (x1 - x0, z1 - z0, y1 - y0), storey); p.mesh((0, 0, 0), True).box((x0, y0, z0), (x1, y1, z1), PLASTER, "z- z+")
SX0, SX1, SY0, SY1 = 5.55, 7.35, -1.5, 0.7
for k, (z0, z1) in enumerate(((L, TL), (U, TU), (T, T + 2.7))): shaft(SX0 - (0.05 if k == 0 else 0.0), SY0, SX1, SY1, z0, z1, k, f"lift{k}")
for k, z in enumerate((L, U, T)): lift(h, Frame(SX1 - 0.085 + 0.09, (SY0 + SY1) / 2, math.pi / 2), 0, 0.0, z, k + 1, going=k == 1)
m = kit.panels[-1]
F = Frame(6.45, SY0, 0.0); f.notice(F, 0, 1, ("STAIRS",), ("ARE FREE",)); f.notice(F, 0, 2, ("PAID", "UNPAID"), ("GUESS WHICH",)); f.notice(wall("x-", 5.28, 2.0), 0.05, 0, ("KEYS BACK", "BY SIX"), ("OR WALK",)); f.thing("keys", wall("y+", 4.25, 6.9), 0, -0.2, 0, 1.8, 0.35, 1.9, lambda m, w, d, t: (m.box((-w / 2, -d / 2 + 0.1, -t / 2), (w / 2, d / 2, t / 2), "paint#50606a@0.2", "z-"), [m.box((-w / 2 + 0.12 + i * 0.16, -d / 2 + 0.07, 0.62 - j * 0.24), (-w / 2 + 0.18 + i * 0.16, -d / 2 + 0.1, 0.78 - j * 0.24), (YELLOW, STEELY, "paint#a3231e@0.2")[(i * 3 + j) % 3], "y+") for i in range(10) for j in range(4) if (i * 7 + j * 5) % 6]))
for x, y, k in ((7.9, 3.4, 0), (7.9, -2.9, 0)): strip(kit, b, Frame(x, y, 0), -0.6, 0.6, 0, TL, "depot", 420, 7, hang=0.02, wide=0.14)
for x, y in ((6.6, 3.2), (8.0, -3.2)): lampat(x, y, "park0", 560)
F = wall("y+", 4.3, 7.4); f.notice(F, 0, 1, ("GARAGE", "FLOORS 1 TO 5"), ("NOT BY LIFT",)); f.bench(wall("x-", 5.52, 1.6), 0, -0.28, 1, 1.2)
# Rails round the wells, and against a fall into the lower flight.
def rails(tag, w_, z, storey, sides):
    x0, y0, x1, y1 = w_; e = {"n": ((x0, y1), (x1, y1)), "s": ((x0, y0), (x1, y0)), "w": ((x0, y0), (x0, y1)), "e": ((x1, y0), (x1, y1))}
    for q in sides: a, c = e[q]; o = {"n": (0, 0.06), "s": (0, -0.06), "w": (-0.06, 0), "e": (0.06, 0)}[q]; b.rail(f"rail.{tag}.{q}", (a[0] + o[0], a[1] + o[1]), (c[0] + o[0], c[1] + o[1]), z, storey, rail=RAIL)
rails("L", WELL_L, U, 1, "sw"); rails("E", WELL_E, T, 2, "sw"); rails("W", WELL_W, T, 2, "nw")

# ---- West tower, ground floor: the parking meters of ninety years, each with its card.
def meter(kind):
    def draw(m, w, d, t):
        g = -t / 2; m.box((-w / 2, -d / 2, g), (w / 2, d / 2, g + 0.32), DARKOAK, "z-"); col = ("paint#7f8a86@0.3", "paint#a32c24@0.25", "steel#9da0a0@0.2", "paint#345a78@0.25", "paint#c9c4b4@0.2", "paint#2a2d30@0.15")[kind % 6]; m.tube((0, 0, g + 0.32), (0, 0, 0.28), 0.035, STEELY, 10)
        if kind < 4: m.box((-0.09, -0.07, 0.28), (0.09, 0.07, 0.46), col); m.tube((0, -0.07, 0.52), (0, 0.07, 0.52), 0.115, col, 16); m.box((-0.075, -0.075, 0.52), (0.075, -0.07, 0.6), "paint#e9e4d2@0.05", "y+"); m.beam((0, -0.078, 0.53), (0.03, -0.078, 0.59), 0.01, 0.003, "paint#a3231e@0.1"); m.box((-0.03, -0.08, 0.34), (0.03, -0.07, 0.42), IRON, "y+"); [m.box((o * 0.24 - 0.09, -0.07, 0.28), (o * 0.24 + 0.09, 0.07, 0.46), col) for o in ((-1, 1) if kind == 3 else ())]; [m.tube((o * 0.24, -0.07, 0.52), (o * 0.24, 0.07, 0.52), 0.115, col, 14) for o in ((-1, 1) if kind == 3 else ())]
        else: m.box((-0.17, -0.12, 0.1), (0.17, 0.12, t / 2 - 0.02), col); m.box((-0.11, -0.125, 0.5), (0.11, -0.12, 0.66), "paint#6fb0a0@0!0.35", "y+"); m.box((-0.04, -0.125, 0.3), (0.06, -0.12, 0.34), IRON, "y+"); m.quad((-0.2, -0.14, t / 2 - 0.02), (0.2, -0.14, t / 2 - 0.02), (0.2, 0.14, t / 2 + 0.06), (-0.2, 0.14, t / 2 + 0.06), IRON, (0, 0, 1))
        m.box((-0.13, -d / 2 - 0.01, g + 0.1), (0.13, -d / 2, g + 0.24), "steel#b89d5b@0.2", "y+"); m.text(str(1935 + kind * 17), (0, -d / 2 - 0.012, g + 0.14), 0.07, IRON, 0.001, right=(1, 0, 0), fit=0.24)
    return draw

for i, (x, y, turn) in enumerate(((-12.85, -1.25, 0.0), (-15.4, -1.2, 0.0), (-16.3, -1.2, 0.0), (-17.9, -1.2, 0.0), (-17.95, -4.75, math.pi / 2), (-14.4, -5.2, math.pi))): f.thing("meter", Frame(x, y, turn), 0, 0, 1, 0.75 if i == 3 else 0.5, 0.45, 1.6, meter(i), build="metalSheet")
def campus(m, w, d, t):  # the campus as wardens see it: only the places to park, in colours, under glass
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.14), DARKOAK, "z-"); m.box((-w / 2 + 0.05, -d / 2 + 0.05, t / 2 - 0.14), (w / 2 - 0.05, d / 2 - 0.05, t / 2 - 0.12), "paint#cfcab8@0.2", "z-"); r = random.Random(5)
    for i in range(34): x, y, a, c = r.uniform(-w / 2 + 0.15, w / 2 - 0.35), r.uniform(-d / 2 + 0.12, d / 2 - 0.3), r.uniform(0.08, 0.2), r.uniform(0.06, 0.16); p_ = i % 3 == 0; m.box((x, y, t / 2 - 0.12), (x + a, y + c, t / 2 - (0.11 if p_ else 0.12 - r.uniform(0.03, 0.09))), r.choice((MAROON, BLUEP, YELLOW, "paint#4b8a62@0.25")) if p_ else "paint#ece6d6@0.2", "z-")
    [m.box((x0, y0, t / 2 - 0.02), (x1, y1, t / 2), BRONZE) for x0, y0, x1, y1 in ((-w / 2, -d / 2, w / 2, -d / 2 + 0.03), (-w / 2, d / 2 - 0.03, w / 2, d / 2), (-w / 2, -d / 2, -w / 2 + 0.03, d / 2), (w / 2 - 0.03, -d / 2, w / 2, d / 2))]
f.thing("campus", Frame(-15.6, -3.6, 0), 0, 0, 1, 2.0, 1.2, 0.95, campus); lampat(-15.6, -3.0, "tower", 900, r=0.42)
F = wall("x+", XW - 0.35, -4.9); m = b.on(-13.4, -4.9, U); F.box(m, (-0.95, -0.05, U + 1.9), (0.95, 0, U + 2.3), MAROON, "y+"); m.text("METERS 1935 TO TODAY", F(0, -0.053, U + 2.02), 0.13, CREAM, 0.003, right=F.way(1, 0), fit=1.8)
# ---- West tower, upper room: here appeals are heard. Three chairs behind a high bench, one low stool before it.
def high_bench(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + 0.3), "carpet#5b2b2c@0.3", "z-"); m.box((-w / 2 + 0.1, -d / 2, -t / 2 + 0.3), (w / 2 - 0.1, -d / 2 + 0.08, t / 2), DARKOAK, "z-"); m.box((-w / 2 + 0.05, -d / 2 - 0.05, t / 2 - 0.05), (w / 2 - 0.05, -d / 2 + 0.5, t / 2), OAK); [m.box((x - 0.02, -d / 2 - 0.02, -t / 2 + 0.36), (x + 0.02, -d / 2, t / 2 - 0.12), OAK, "y+") for x in (-1.4, -0.5, 0.5, 1.4)]; disc(m, (0, -d / 2 - 0.02, 0.18), 0.26, (0, -1, 0), (1, 0, 0), ""); m.box((-0.95, -d / 2 + 0.1, t / 2), (-0.7, -d / 2 + 0.3, t / 2 + 0.03), "paint#efe9d8@0.1", "z-"); m.beam((0.35, -d / 2 + 0.12, t / 2 + 0.05), (0.6, -d / 2 + 0.2, t / 2 + 0.05), 0.02, 0.02, OAK); m.tube((0.35, -d / 2 + 0.06, t / 2 + 0.05), (0.35, -d / 2 + 0.18, t / 2 + 0.05), 0.04, DARKOAK, 8)
f.thing("judges", Frame(-17.55, -3.0, math.pi / 2), 0, 0, 2, 3.6, 1.5, 1.35, high_bench)
m = b.on(-15.0, -3.0, T); m.lathe([(0.14, 0.3), (0.15, 0.34), (0, 0.35)], (-15.2, -3.0, T), OAK, 12); [m.beam((-15.2 + 0.05 * c_, -3.0 + 0.05 * e, T + 0.3), (-15.2 + 0.15 * c_, -3.0 + 0.15 * e, T), 0.025, 0.025, DARKOAK, caps=False) for c_, e in ((1, 1), (1, -1), (-1, 1), (-1, -1))]; f.clock(wall("y+", -0.8, -15.4), 0, 2, 2.75); f.bench(wall("y+", -0.8, -13.6), 0, -0.28, 2, 1.6); f.plant(-12.9, -5.0, 2, 1.3, 0.22, 4); lampat(-15.4, -4.675, "tower", 800, z=H - 1.5, r=0.36, storey=2)
# ---- East tower, upper room: every ticket since 1961, in boxes.
for i, (x, y, l, t) in enumerate(((6.3, -3.4, 1.7, 0.0), (9.6, -3.42, 3.4, 0.0), (5.75, 1.75, 1.7, math.pi / 2), (8.1, 4.02, 1.9, 0.0), (10.6, 4.02, 1.7, 0.0))): f.thing("archive", Frame(x, y, t), 0, 0, 2, l, 0.5, 2.3, shelving(50 + i))
lampat(8.525, 0.3, "tower", 760, z=H - 1.5, r=0.36, storey=2)
