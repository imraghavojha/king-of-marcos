# The lowest floor and the low hall: what a hill of rooms needs to be furnished, mended, washed and locked. Runs inside model.py.
def work_top(seed, vice=True):
    def draw(m, w, d, t):
        r = random.Random(seed); m.box((-w / 2, -d / 2, t / 2 - 0.07), (w / 2, d / 2, t / 2), "planks#a5835c@0.35"); [m.box((x - 0.05, y - 0.05, -t / 2), (x + 0.05, y + 0.05, t / 2 - 0.07), "lumber#9a7a50@0.4", "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1) for y in (-d / 2 + 0.08, d / 2 - 0.08)]; m.box((-w / 2 + 0.1, -d / 2 + 0.1, -t / 2 + 0.2), (w / 2 - 0.1, d / 2 - 0.08, -t / 2 + 0.24), "planks#8f6d47@0.4")
        if vice: x = -w / 2 + 0.35; m.box((x - 0.09, -d / 2 - 0.12, t / 2 - 0.12), (x + 0.09, -d / 2 + 0.12, t / 2 + 0.1), BLUE); m.tube((x - 0.12, -d / 2 - 0.16, t / 2 - 0.02), (x + 0.12, -d / 2 - 0.16, t / 2 - 0.02), 0.012, STEELY, 5)
        for i in range(4): x, y = r.uniform(-w / 2 + 0.6, w / 2 - 0.3), r.uniform(-0.15, 0.15); (m.box((x - 0.15, y - 0.1, t / 2), (x + 0.15, y + 0.1, t / 2 + r.uniform(0.06, 0.2)), (RED, "paint#5a6a70@0.3", ORANGE, OAK)[i], "z-") if i % 2 == 0 else m.beam((x - 0.2, y, t / 2 + 0.02), (x + 0.16, y + 0.12, t / 2 + 0.02), 0.035, 0.03, STEELY))
        for i in range(2): x = r.uniform(-w / 2 + 0.4, w / 2 - 0.5); m.box((x, -d / 2 + 0.14, -t / 2 + 0.24), (x + 0.4, d / 2 - 0.12, -t / 2 + 0.5), ("paint#5a6a70@0.3", "canvas#a38158@0.3")[i], "z-")
    return draw
def tool_wall(F, u, z, w, seed, m):
    r = random.Random(seed); sheet(m, F, u - w / 2, z + 1.15, u + w / 2, z + 2.15, -0.015, "planks#8d6238@0.3"); x = u - w / 2 + 0.12; i = 0
    while x < u + w / 2 - 0.1:
        l_ = r.uniform(0.22, 0.6); c = (STEELY, RED, YELLOW, BLUE)[i % 4]; z1 = z + 2.05
        if i % 3 == 0: sheet(m, F, x - 0.02, z1 - l_, x + 0.02, z1, -0.035, OAK); sheet(m, F, x - 0.08, z1 - l_ - 0.05, x + 0.08, z1 - l_, -0.045, STEELY)
        elif i % 3 == 1: m.face([F(x - 0.05, -0.03, z1), F(x + 0.05, -0.03, z1), F(x + 0.1, -0.03, z1 - l_), F(x - 0.02, -0.03, z1 - l_)], STEELY, F.way(0, -1)); sheet(m, F, x - 0.06, z1 - 0.1, x + 0.06, z1, -0.04, c)
        else: sheet(m, F, x - 0.018, z1 - l_, x + 0.018, z1 - l_ * 0.45, -0.035, c); sheet(m, F, x - 0.008, z1 - l_ * 0.45, x + 0.008, z1, -0.035, STEELY)
        x += r.uniform(0.17, 0.26); i += 1
def low_lamp(x, y, k=0, along="x", on_=True, circuit="stores", candela=620, long=1.4, radius=9):
    a, c = (long / 2, 0.07) if along == "x" else (0.07, long / 2); m = b.above(x, y, UP[k]); z = CL[k]; m.box((x - a, y - c, z - 0.35), (x + a, y + c, z - 0.28), "paint#fff4dc@0!0.8" if on_ else "paint#cfcfc6@0.2"); [m.tube((x + e * a * 0.8, y + e * c * 0.8, z - 0.28), (x + e * a * 0.8, y + e * c * 0.8, z), 0.008, IRON, 4, caps=False) for e in (-1, 1)]
    if on_: kit.light((x, y, z - 0.6), "#ffe6bd", candela, radius, circuit)
# ---- The workshop: beds on trestles, chairs without legs.
for i, x in enumerate((-19.4, -16.6)): f.thing("bench", Frame(x, -20.45, math.pi), 0, 0, 0, 2.4, 0.72, 0.92, work_top(5 + i))
tool_wall(Frame(0, -7.74, 0), -19.2, G, 3.2, 3, on(-19.2, -8.3, 0)); f.thing("bench", Frame(-19.2, -8.15, 0), 0, 0, 0, 2.8, 0.72, 0.92, work_top(9, False))
def saw(m, w, d, t): m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), "steel#a9acae@0.2"); m.box((-0.32, -0.3, -t / 2), (0.32, 0.3, t / 2 - 0.05), GREEN, "z-"); m.box((-0.004, -0.22, t / 2), (0.004, 0.18, t / 2 + 0.09), STEELY, "z-"); m.box((0.32, -d / 2 + 0.05, t / 2), (0.38, d / 2 - 0.05, t / 2 + 0.07), IRONB, "z-"); m.box((-0.12, -0.33, 0.0), (0.12, -0.3, 0.16), IRON, "y+"); m.box((-0.09, -0.34, 0.04), (-0.02, -0.33, 0.12), RED, "y+")
f.thing("saw", Frame(-17.6, -13.6, 0.0), 0, 0, 0, 1.5, 1.0, 0.88, saw)
def bedframe(wood, leg=0.3):
    def draw(m, w, d, t):
        [m.box((x, -d / 2, -t / 2 + leg), (x + 0.04, d / 2, -t / 2 + leg + 0.14), wood) for x in (-w / 2, w / 2 - 0.04)]; [m.box((-w / 2, y, -t / 2), (w / 2, y + 0.05, t / 2), wood, "z-") for y in (-d / 2, d / 2 - 0.05)]; [m.box((-w / 2 + 0.04, -d / 2 + 0.16 + i * 0.235, -t / 2 + leg + 0.08), (w / 2 - 0.04, -d / 2 + 0.24 + i * 0.235, -t / 2 + leg + 0.1), "planks#c4a578@0.15", "z-") for i in range(8)]
    return draw
f.thing("bedm", Frame(-20.2, -12.6, 0.1), 0, 0, 0, 0.98, 2.06, 0.75, bedframe(MAPLE)); f.thing("bedm", Frame(-19.0, -16.2, math.pi / 2 - 0.1), 0, 0, 0, 0.98, 2.06, 0.75, bedframe(BLACKW))
def timber(m, w, d, t):
    [m.box((x - 0.03, d / 2 - 0.06, -t / 2), (x + 0.03, d / 2, t / 2), GALVA, "z-") for x in (-w / 2 + 0.3, 0, w / 2 - 0.3)]; r = random.Random(2)
    for j in range(5): z = -t / 2 + 0.25 + j * 0.42; [m.box((x - 0.02, -d / 2, z - 0.04), (x + 0.02, d / 2, z), GALVA) for x in (-w / 2 + 0.3, 0, w / 2 - 0.3)]; [m.box((-w / 2 + r.uniform(0, 0.4), -d / 2 + 0.03 + i * 0.13, z), (w / 2 - r.uniform(0, 0.5), -d / 2 + 0.13 + i * 0.13, z + r.choice((0.04, 0.09))), ("planks#b98d5c@0.1", "planks#c4a578@0.15", "lumber#a98a5c@0.3")[(i + j) % 3], "z-") for i in range(4)]
f.thing("timber", Frame(-15.02, -18.4, -math.pi / 2), 0, 0, 0, 3.6, 0.62, 2.3, timber); f.bin(O, -15.2, -9.6, 0); low_lamp(-18, -18, 0); low_lamp(-18, -13.8, 0); low_lamp(-18, -9.6, 0, on_=False)
f.notice(Frame(-14.7, 0, -math.pi / 2), 11.4, 0, "WHAT BREAKS", ("COMES HERE",), low=1.25)
# ---- Linen: washers in two rows, sheets on shelves.
for i in range(5):
    for o, y in ((0, -4.6), (math.pi, -3.86)): f.thing("wash", Frame(-20.4 + i * 0.72, y, o), 0, 0, 0, 0.7, 0.7, 1.0, lambda m, w, d, t, e=(i in (0, 4)), q_=o: washer(m, w, d, t, dryer=q_ > 1, end=e), build="metalSheet")
def linen(seed):
    def draw(m, w, d, t):
        [m.box((x, -d / 2, -t / 2), (x + 0.035, d / 2, t / 2), OAK, "z-") for x in (-w / 2, -0.02, w / 2 - 0.035)]; r = random.Random(seed)
        for i in range(5):
            z = -t / 2 + 0.08 + i * (t - 0.12) / 5; m.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.03), OAK)
            for j in range(4):
                x = -w / 2 + 0.07 + j * (w - 0.1) / 4; n = r.randrange(1, 4); c = ("canvas#e4e0d4@0.12", "canvas#a9bcc6@0.15", "canvas#e4e0d4@0.12", "canvas#26314a@0.2")[r.randrange(4)]; m.box((x, -d / 2 + 0.03, z + 0.03), (x + (w - 0.3) / 4, d / 2 - 0.05, z + 0.03 + n * 0.09), c, "z- y+")
    return draw
for i in range(3): f.thing("linen", Frame(-19.9 + 2.15 * i, 1.03, 0), 0, 0, 0, 2.1, 0.5, 2.1, linen(i))
for i in range(2): f.thing("linen", Frame(-20.0 + 2.15 * i, -7.22, math.pi), 0, 0, 0, 2.1, 0.5, 2.1, linen(5 + i))
f.thing("iron", Frame(-18.8, -1.4, 0), 0, 0, 0, 2.6, 1.0, 0.9, plain_table("canvas#d9d6cc@0.2", OAK)); m = on(-18.8, -1.4, 0); [m.box((-19.8 + i * 0.62, -1.7, G + 0.9), (-19.35 + i * 0.62, -1.2, G + 0.9 + 0.08 * (1 + i % 3)), ("canvas#e4e0d4@0.12", "canvas#a9bcc6@0.15")[i % 2], "z-") for i in range(3)]; m.box((-17.95, -1.5, G + 0.9), (-17.7, -1.36, G + 1.04), STEELY, "z-")
low_lamp(-18, -5.8, 0); low_lamp(-18, -1.2, 0)
# ---- The old contracts: every room since the first hall, by year.
for i, y in enumerate((3.0, 5.5, 8.0, 10.5, 14.0, 16.5)): f.thing("old", Frame(-18.7, y, 0), 0, 0, 0, 3.9, 0.46, 2.4, shelving(200 + i, OAK), build="woodFloor")
f.thing("desk", Frame(-20.3, 18.6, math.pi / 2), 0, 0, 0, 1.4, 0.7, 0.75, plain_table()); low_lamp(-17.6, 4.2, 0); low_lamp(-17.6, 9.2, 0, on_=False); low_lamp(-17.6, 12.4, 0); low_lamp(-18.4, 18.2, 0)
# ---- Lost property: a room of things that outlived their owners' stay.
def bike(colour):
    def draw(m, w, d, t):
        b0 = -t / 2
        for u in (-0.52, 0.52): R_ = [(u + 0.33 * math.cos(i * math.pi / 5), 0, b0 + 0.34 + 0.33 * math.sin(i * math.pi / 5)) for i in range(10)]; [m.tube(R_[i], R_[(i + 1) % 10], 0.02, "paint#17181a@0.3", 4, caps=False) for i in range(10)]; [m.tube((u, 0, b0 + 0.34), R_[i], 0.004, STEELY, 3, caps=False) for i in (0, 3, 6)]
        for a, e in (((-0.52, 0.34), (-0.12, 0.3)), ((-0.12, 0.3), (0.38, 0.78)), ((-0.24, 0.78), (0.38, 0.8)), ((-0.12, 0.3), (-0.26, 0.86)), ((-0.24, 0.78), (-0.52, 0.34)), ((0.36, 0.92), (0.52, 0.34))): m.tube((a[0], 0, b0 + a[1]), (e[0], 0, b0 + e[1]), 0.017, colour, 5, caps=False)
        m.box((-0.38, -0.06, b0 + 0.86), (-0.14, 0.06, b0 + 0.91), IRON); m.beam((0.38, -0.25, b0 + 0.95), (0.38, 0.25, b0 + 0.95), 0.025, 0.025, IRON)
    return draw
for i in range(6): f.thing("bike", Frame(-11.4 + 0.62 * i, 9.7, math.pi / 2 + 0.05 * (i % 3 - 1)), 0, 0, 0, 1.7, 0.2, 1.0, bike((RED, BLUE, "paint#2c2e30@0.2", GREEN, YELLOW, "paint#c9c6bd@0.2")[i]), build="railing")
def odds(seed):
    """A shelf where nothing goes with anything: lamps, balls, bears, fans, umbrellas, a globe, trophies."""
    def draw(m, w, d, t):
        r = random.Random(seed); [m.box((x - 0.02, y - 0.02, -t / 2), (x + 0.02, y + 0.02, t / 2), GALVA, "z- z+") for x in (-w / 2 + 0.02, w / 2 - 0.02) for y in (-d / 2 + 0.02, d / 2 - 0.02)]
        for i in range(4):
            z = -t / 2 + 0.1 + i * 0.52; m.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.03), GALVA); z += 0.03; x = -w / 2 + 0.18
            while x < w / 2 - 0.12:
                q = r.randrange(8); c = TAGS[r.randrange(8)]
                if q == 0: m.lathe([(0.09, 0), (0.02, 0.03), (0.02, 0.2)], (x, 0, z), IRON, 6); m.lathe([(0.13, 0.18), (0.08, 0.34)], (x, 0, z), "paint#e8d9b0@0.1", 6)
                elif q == 1: m.lathe([(0.0, 0.0), (0.09, 0.04), (0.12, 0.12), (0.09, 0.2), (0.0, 0.24)], (x, 0, z), ("paint#c8762f@0.2", "paint#e9e4d4@0.15", "paint#7a4a2a@0.2")[seed % 3], 6)
                elif q == 2: b_ = "canvas#8a5f3c@0.2"; m.lathe([(0.0, 0.0), (0.1, 0.03), (0.11, 0.14), (0.06, 0.22), (0.09, 0.28), (0.08, 0.36), (0, 0.4)], (x, 0, z), b_, 6); [m.lathe([(0.0, 0), (0.035, 0.02), (0.0, 0.05)], (x + o * 0.07, 0, z + 0.36), b_, 5) for o in (-1, 1)]; [m.box((x + o * 0.035 - 0.01, -0.1, z + 0.31), (x + o * 0.035 + 0.01, -0.08, z + 0.33), IRON) for o in (-1, 1)]
                elif q == 3: m.lathe([(0.07, 0), (0.05, 0.03), (0.015, 0.05), (0.015, 0.14), (0.07, 0.2), (0.08, 0.3), (0.06, 0.3)], (x, 0, z), "steel#c6a75a@0.1", 6)
                elif q == 4: m.box((x - 0.14, -0.12, z), (x + 0.14, 0.12, z + 0.24), "paint#2a2c2f@0.12", "z-"); m.box((x - 0.12, -0.123, z + 0.04), (x + 0.05, -0.12, z + 0.2), "paint#5d6b70@0.05", "y+")
                elif q == 5: [m.box((x - 0.11, -0.13, z + j * 0.045), (x + 0.11, 0.1, z + j * 0.045 + 0.04), TAGS[(j + seed) % 8], "z-") for j in range(r.randrange(2, 6))]
                elif q == 6: m.lathe([(0.12, 0), (0.12, 0.02), (0.02, 0.03), (0.02, 0.12)], (x, 0, z), IRON, 6); m.tube((x, -0.05, z + 0.26), (x, 0.05, z + 0.26), 0.15, "paint#d8d6cc@0.2", 7)
                else: m.box((x - 0.15, -0.13, z), (x + 0.15, 0.13, z + r.uniform(0.12, 0.3)), c, "z-")
                x += r.uniform(0.34, 0.5)
    return draw
for i in range(3): f.thing("odds", Frame(-10.9 + 2.65 * i if i < 2 else -4.2, 1.92, math.pi), 0, 0, 0, 2.5, 0.44, 2.1, odds(3 + i), build="metalSheet")
for i in range(2): f.thing("odds", Frame(-9.4 + 3.4 * i, 4.4, 0), 0, 0, 0, 2.5, 0.44, 2.1, odds(11 + i), build="metalSheet")
def guitar(m, x, y, z, turn, c):
    F_ = Frame(x, y, turn); ring_ = [(0.0, 0.0), (0.15, 0.03), (0.19, 0.16), (0.12, 0.3), (0.15, 0.44), (0.06, 0.52), (-0.06, 0.52), (-0.15, 0.44), (-0.12, 0.3), (-0.19, 0.16), (-0.15, 0.03)]
    for v, o in ((-0.05, -1), (0.05, 1)): m.face([F_(u, v + w_ * 0.18, z + w_) for u, w_ in ring_], c, F_.way(0, o))
    for (a, e), (a1, e1) in zip(ring_, ring_[1:] + ring_[:1]): m.quad(F_(a, -0.05 + e * 0.18, z + e), F_(a1, -0.05 + e1 * 0.18, z + e1), F_(a1, 0.05 + e1 * 0.18, z + e1), F_(a, 0.05 + e * 0.18, z + e), "planks#5e3f28@0.12", F_.way(a + a1, 0))
    m.beam(F_(0, 0.09, z + 0.5), F_(0, 0.17, z + 1.0), 0.05, 0.03, "planks#4a3322@0.12"); m.face([F_(0.05 * math.cos(i * math.pi / 4), -0.052 + 0.18 * (0.34 + 0.05 * math.sin(i * math.pi / 4)), z + 0.34 + 0.05 * math.sin(i * math.pi / 4)) for i in range(8)], IRON, F_.way(0, -1))
for i, (x, c) in enumerate(((-6.9, "planks#c98f4a@0.1"), (-6.3, "planks#8a4a2a@0.1"), (-5.7, "paint#23211f@0.08"))): guitar(on(x, 10.6, 0), x, 10.68, G, 0.0, c)
def beanbag(m, w, d, t): m.lathe([(0.0, 0), (0.42, 0.02), (0.5, 0.18), (0.38, 0.45), (0.14, 0.62), (0, 0.6)], (0, 0, -t / 2), "canvas#5a4a7a@0.2", 9)
f.thing("bean", Frame(-3.2, 9.9, 0), 0, 0, 0, 0.8, 0.8, 0.62, beanbag); f.notice(Frame(-12.49, 0, math.pi / 2), 8.6, 0, "LOST AND KEPT", ("ASK FOR", "YOUR BEAR"), low=1.25); low_lamp(-9.6, 3.2, 0); low_lamp(-5.0, 7.0, 0); low_lamp(-9.6, 7.6, 0)
f.sofa(Frame(-2.75, 3.4, -math.pi / 2), 0, 0, 0, 1.8, "canvas#8a5a3a@0.3")
# ---- The menders of chairs, and the boilers beside them.
for i in range(3): f.thing("bench", Frame(-13.0 + 3.0 * i, 18.85, 0), 0, 0, 0, 2.2, 0.7, 0.9, work_top(30 + i, i == 1))
tool_wall(Frame(0, IY1, 0), -10.0, G, 2.6, 8, on(-10.0, 18.8, 0)); f.sofa(Frame(-12.6, 15.6, 0.3), 0, 0, 0, 1.9, "canvas#c9b48c@0.3")
for i in range(3): f.thing("stack", Frame(-6.1, 15.7 + 0.65 * i, math.pi / 2), 0, 0, 0, 0.5, 0.5, 1.4, stack)
for u, v, t_ in ((-9.4, 16.4, 0.4), (-8.5, 15.4, 2.0), (-10.4, 14.9, -1.1)): side_chair(on(u, v, 0), O, u, v, G, t_)
low_lamp(-12.2, 16.8, 0); low_lamp(-8.0, 16.8, 0)
def boiler(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + 0.12), "concrete#a9a698@0.35", "z-"); m.box((-w / 2 + 0.05, -d / 2 + 0.12, -t / 2 + 0.12), (w / 2 - 0.05, d / 2 - 0.05, t / 2), "paint#3f6a80@0.25", "z-"); m.box((-w / 2 + 0.15, -d / 2 + 0.09, 0.1), (w / 2 - 0.15, -d / 2 + 0.12, t / 2 - 0.12), "paint#c9cbc2@0.2", "y+"); m.box((-0.26, -d / 2 + 0.05, -t / 2 + 0.35), (0.26, -d / 2 + 0.12, -t / 2 + 0.75), IRONB, "y+"); m.box((-0.18, -d / 2 + 0.045, -t / 2 + 0.44), (0.18, -d / 2 + 0.05, -t / 2 + 0.62), "paint#ff9a3c@0!0.8", "y+")
    for x in (-0.25, 0.05): m.face([(x + 0.09 * math.cos(i * math.pi / 5), -d / 2 + 0.085, 0.4 + 0.09 * math.sin(i * math.pi / 5)) for i in range(10)], CREAM, (0, -1, 0))
    m.tube((0, 0.2, t / 2), (0, 0.2, t / 2 + 1.9), 0.13, GALVA, 10, caps=False)
for i in range(2): f.thing("boiler", Frame(-4.3 + 1.7 * i, 17.6, 0), 0, 0, 0, 1.3, 1.3, 2.0, boiler, build="metalSheet")
def tankv(m, w, d, t): m.lathe([(0, 0.1), (0.42, 0.12), (0.45, 0.25), (0.45, t - 0.25), (0.3, t - 0.06), (0, t)], (0, 0, -t / 2), "paint#c9c6bd@0.25", 14)
f.thing("tankv", Frame(-0.85, 18.3, 0), 0, 0, 0, 0.95, 0.95, 2.4, tankv, build="metalSheet"); m = b.above(-3, 16, G); [m.tube((-5.4, y, CL[0] - 0.4), (-0.4, y, CL[0] - 0.4), 0.06, c, 8) for y, c in ((16.0, RED), (15.7, BLUE), (15.4, "seamMetal#c9cbc6@0.25"))]; low_lamp(-2.8, 14.4, 0, circuit="boiler"); kit.light((-3.4, 16.4, G + 0.8), "#ff8a3c", 160, 4.5, "boiler")
f.thing("switch", Frame(5.9, 15.0, -math.pi / 2), 0, 0, 0, 3.0, 0.6, 2.1, cabinets(4), build="metalSheet"); f.thing("rack", Frame(3.2, 18.95, 0), 0, 0, 0, 4.4, 0.5, 2.1, shelving(230), build="metalSheet"); f.thing("rack", Frame(3.4, 10.9, math.pi), 0, 0, 0, 4.0, 0.5, 2.1, shelving(231), build="metalSheet"); low_lamp(3.0, 14.6, 0)
# ---- The locksmith: blanks by the thousand, three machines, and the porters' window next door.
LK = Frame(0, IY0, math.pi); f.thing("bench", Frame(-12.6, -20.45, math.pi), 0, 0, 0, 3.0, 0.72, 0.92, work_top(41)); f.thing("bench", Frame(-9.4, -20.45, math.pi), 0, 0, 0, 2.6, 0.72, 0.92, work_top(42, False))
def cutter(m, x, y, z): m.box((x - 0.2, y - 0.16, z), (x + 0.2, y + 0.16, z + 0.22), BLUE, "z-"); m.tube((x - 0.12, y, z + 0.27), (x - 0.06, y, z + 0.27), 0.07, STEELY, 10); m.tube((x - 0.2, y, z + 0.27), (x + 0.2, y, z + 0.27), 0.025, STEELY, 6); m.box((x + 0.05, y - 0.05, z + 0.22), (x + 0.12, y + 0.05, z + 0.32), IRON, "z-")
m = on(-9.4, -20.0, 0); cutter(m, -10.1, -20.4, G + 0.92); cutter(m, -9.3, -20.4, G + 0.92)
BW = Frame(W0 + 0.1, 0, math.pi / 2); m = on(-14.0, -17.8, 0); sheet(m, BW, -20.2, G + 0.9, -15.4, G + 2.3, -0.015, "planks#8d6238@0.2"); rk = random.Random(6)
for j in range(8):
    for i in range(26):
        if rk.random() < 0.1: continue
        u = -20.08 + i * 0.18; z = G + 2.2 - j * 0.165; m.face([BW(u - 0.03, -0.03, z), BW(u + 0.03, -0.03, z), BW(u + 0.008, -0.03, z - 0.115), BW(u - 0.012, -0.03, z - 0.115)], BRASS if (i // 4 + j) % 3 else STEELY, BW.way(0, -1))
f.thing("safe2", Frame(-8.15, -15.4, -math.pi / 2 + 0.0), 0, 0, 0, 1.0, 0.8, 1.6, safe, build="metalSheet"); f.thing("island", Frame(-11.2, -17.6, 0), 0, 0, 0, 2.0, 0.9, 0.9, plain_table()); m = on(-11.2, -17.6, 0); [m.box((-12.0 + 0.4 * i, -17.9, G + 0.9), (-11.66 + 0.4 * i, -17.3, G + 0.98), OAK, "z-") for i in range(4)]; [m.box((-11.97 + 0.4 * i, -17.87, G + 0.95), (-11.69 + 0.4 * i, -17.33, G + 0.985), BRASS if i % 2 else STEELY, "z-") for i in range(4)]
f.swivel(Frame(-9.6, -19.6, math.pi), 0, 0, 0); low_lamp(-11.0, -17.6, 0); f.notice(Frame(0, S0_ - 0.11, 0), -11.8, 0, "ONE KEY", ("ONE PERSON", "NO COPIES"), low=1.25)
f.desk(Frame(-3.4, -18.6, math.pi / 2 + math.pi), 0, 0, 0, w=1.6, seed=91, on=True); f.sofa(Frame(-6.9, -17.6, math.pi / 2), 0, 0, 0, 1.8, "canvas#4a4f3a@0.3"); f.cork(Frame(0, S0_ - 0.11, 0), -5.2, 0, 1.6, 1.0, 33); f.thing("lockbox", Frame(-5.3, -20.6, math.pi), 0, 0, 0, 2.2, 0.45, 1.9, linen(77)); low_lamp(-5.2, -17.8, 0)
flat([(-2.0, -20.5), (-0.3, -20.5), (-0.3, -18.4), (-2.0, -18.4)], "carpet#3b3a38@0.4", 0.012, 0); f.notice(Frame(-0.21, 0, -math.pi / 2), 18.9, 0, "DELIVERIES", ("RING TWICE", "THEN WAIT"), low=1.25); low_lamp(-1.3, -17.6, 0, along="y")
# ---- Drivers' room and receiving.
lockers(h, "hr.lock", Frame(0, -12.02, 0), 1.0, 5.2, 0, G, 0, "paint#5f7f77@0.2", open_=(2, 6), seed=2); f.bench(Frame(3.0, -13.3, 0), 0, 0, 0, 2.4); f.round(3.6, -17.4, 0, 0.6, 4); f.thing("units", Frame(3.0, -20.52, math.pi), 0, 0, 0, 2.6, 0.62, 0.92, pantry(sink=0.3, things=("coffee", "microwave"))); low_lamp(3.0, -16.4, 0)
def pallet(m, w, d, t, load):
    m.box((-w / 2, -d / 2, -t / 2 + 0.1), (w / 2, d / 2, -t / 2 + 0.14), "lumber#a98a5c@0.4"); [m.box((x - 0.05, -d / 2, -t / 2), (x + 0.05, d / 2, -t / 2 + 0.1), "lumber#8b6f48@0.4", "z- z+") for x in (-w / 2 + 0.05, 0, w / 2 - 0.05)]; load(m, w, d, -t / 2 + 0.14, t / 2)
def cartons(seed):
    def load(m, w, d, z0, z1):
        r = random.Random(seed); n = max(1, round((z1 - z0) / 0.42)); g = (z1 - z0) / n
        for i in range(n): [m.box((x, y, z0 + i * g), (x + w / 2 - 0.02, y + d / 2 - 0.02, z0 + (i + 1) * g - 0.005), BOXC[r.randrange(3)], "z-") for x in (-w / 2, 0.01) for y in (-d / 2, 0.01) if i < n - 1 or r.random() > 0.3]
    return load
def on_pallet(load): return lambda m, w, d, t: pallet(m, w, d, t, load)
for i, (x, y, t_) in enumerate(((5.2, 9.2, 1.4), (5.2, 0.8, 1.7), (1.0, 2.4, 1.0), (5.2, -9.6, 1.3), (1.0, 9.4, 1.6))): f.thing("pallet", Frame(x, y, 0.08 * (i % 3 - 1)), 0, 0, 0, 1.2, 1.0, t_, on_pallet(cartons(i)))
f.desk(Frame(1.0, -3.0, -math.pi / 2 + math.pi), 0, 0, 0, w=1.5, seed=96); [low_lamp(3.0, y, 0, on_=y != -1.0) for y in (-6.0, -1.0, 5.0)]
def handcart(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2 + 0.2), (w / 2, d / 2, -t / 2 + 0.25), "planks#8f6d47@0.4"); [m.tube((x, y - 0.03, -t / 2 + 0.1), (x, y + 0.03, -t / 2 + 0.1), 0.1, IRON, 8) for x in (-w / 2 + 0.15, w / 2 - 0.15) for y in (-d / 2 + 0.08, d / 2 - 0.08)]; [m.tube((w / 2 - 0.03, y, -t / 2 + 0.25), (w / 2 + 0.05, y, t / 2), 0.018, STEELY, 5, caps=False) for y in (-d / 2 + 0.05, d / 2 - 0.05)]; m.tube((w / 2 + 0.05, -d / 2 + 0.05, t / 2), (w / 2 + 0.05, d / 2 - 0.05, t / 2), 0.018, STEELY, 5); m.box((-w / 2 + 0.1, -0.25, -t / 2 + 0.25), (0.15, 0.25, -t / 2 + 0.6), BOXC[1], "z-")
f.thing("cart", Frame(3.2, 7.6, 0.5), 0, 0, 0, 1.3, 0.7, 1.0, handcart)
for k in (0,):  # the core rooms of the lowest floor
    f.thing("rack", Frame(-5.0, -8.8, math.pi), 0, 0, 0, 4.6, 0.5, 2.1, shelving(240), build="metalSheet"); f.thing("rack", Frame(-5.2, -1.75, math.pi), 0, 0, 0, 4.0, 0.42, 2.1, shelving(241), build="metalSheet"); low_lamp(-4.9, -7.1, 0); low_lamp(-4.9, -0.4, 0); low_lamp(-9.8, -10.9, 0); f.thing("rack", Frame(-12.2, -10.6, math.pi / 2), 0, 0, 0, 2.4, 0.42, 2.0, shelving(242), build="metalSheet"); lift(h, Frame(E0 + 0.11, -3.6, math.pi / 2), 0, 0, G, 0)
    for y0, y1 in ((-9.0, -5.7), (-5.5, -2.2)): up_ = y0 < -6; stalls(h, f"hr.st{k}{int(up_)}", Frame(-9.9, y0 if up_ else y1, math.pi if up_ else 0.0), -1.9, 1.9, 0, G, 0, 1.45, ends=(0, 1)); sinks(h, f"hr.sk{k}{int(up_)}", Frame(-9.4, y1 if up_ else y0, 0.0 if up_ else math.pi), -1.2, 1.2, 0, G, 0); low_lamp(-10.2, (y0 + y1) / 2, 0, candela=360, radius=6)

# ---- The low hall. A thousand mattresses wait for August.
FRAMEB, FRAMEO = "paint#2c4d78@0.3", "paint#c8642a@0.3"
def store_rack(seed, w_n=2):
    """Pallet racking three levels high with navy mattresses, bed ends, drawers."""
    def draw(m, w, d, t):
        r = random.Random(seed); b0 = -t / 2; n = w_n
        for i in range(n + 1): x = -w / 2 + 0.05 + (w - 0.1) * i / n; [m.box((x - 0.045, y - 0.04, b0), (x + 0.045, y + 0.04, t / 2), FRAMEB, "z-") for y in (-d / 2 + 0.05, d / 2 - 0.05)]; [m.beam((x, -d / 2 + 0.05, b0 + z), (x, d / 2 - 0.05, b0 + z + 0.8), 0.03, 0.03, FRAMEB, caps=False) for z in (0.3, 1.9)]
        for j in range(3):
            z = b0 + (0.12, 1.3, 2.5)[j]; [m.box((-w / 2 + 0.05, y - 0.025, z - 0.12), (w / 2 - 0.05, y + 0.025, z), FRAMEO, "x- x+") for y in (-d / 2 + 0.05, d / 2 - 0.05)] if j else None
            for i in range(n):
                x0, x1 = -w / 2 + 0.12 + (w - 0.1) * i / n, -w / 2 - 0.02 + (w - 0.1) * (i + 1) / n; q = r.randrange(6); hh = (1.02, 1.0, t - 2.55)[j]
                if q < 4:
                    e = r.randrange(3, 6)
                    for a, c in ((x0, (x0 + x1) / 2 - 0.03), ((x0 + x1) / 2 + 0.03, x1)): e = max(2, min(5, e + r.randrange(-1, 2))); [m.box((a + r.uniform(0, 0.04), -d / 2 + 0.02 + r.uniform(0, 0.06), z + g * 0.17), (min(c, a + 0.96), d / 2 - 0.02 - r.uniform(0, 0.06), z + g * 0.17 + 0.162), NAVY, ("z-" if j == 0 or g else "") + ("" if g == e - 1 else " z+")) for g in range(e)]
                elif q == 4: [m.box((x0 + 0.05 + g * 0.16, -d / 2 + 0.05, z), (x0 + 0.1 + g * 0.16, d / 2 - 0.4, z + 0.8), (MAPLE, BLACKW)[g % 2], "z-") for g in range(9)]
                else: [m.box((a, -d / 2 + 0.08, z + g * 0.24), (a + 0.8, d / 2 - 0.2, z + g * 0.24 + 0.22), MAPLE, "z-") for a in (x0 + 0.05, x0 + 0.95) if a + 0.8 < x1 + 0.1 for g in range(4)]
    return draw
RKS = [(13.1, -1.95, 5.3), (13.1, 3.95, 5.3), (13.1, 9.9, 5.3), (19.7, -1.95, 5.3), (19.7, 3.95, 5.3), (19.7, 9.4, 4.4)]
for i, (x, y, l_) in enumerate(RKS): f.thing("racking", Frame(x, y, math.pi / 2), 0, 0, 0, l_, 2.05, 3.5, store_rack(300 + i), build="metalSheet")
f.thing("racking", Frame(10.4, 17.55, 0), 0, 0, 0, 5.3, 2.05, 3.5, store_rack(311), build="metalSheet"); f.thing("racking", Frame(16.4, 17.55, 0), 0, 0, 0, 5.3, 2.05, 3.5, store_rack(312), build="metalSheet")
def desks(seed):
    """Desks piled top to top."""
    def draw(m, w, d, t):
        z = -t / 2; g = 0
        while z + 0.7 <= t / 2 + 0.02: up_ = g % 2 == 0; a = z + (0.7 if up_ else 0.0); m.box((-w / 2, -d / 2, a), (w / 2, d / 2, a + 0.04), (MAPLE, "planks#a9804f@0.15")[g % 2]); [m.box((x, -d / 2 + 0.03, z if up_ else z + 0.04), (x + 0.04, d / 2 - 0.03, z + 0.7 if up_ else z + 0.74), MAPLE, "z- z+") for x in (-w / 2 + 0.03, w / 2 - 0.07)]; m.box((w / 2 - 0.45, -d / 2 + 0.03, z + (0.45 if up_ else 0.05)), (w / 2 - 0.07, d / 2 - 0.05, z + (0.7 if up_ else 0.3)), "planks#a9804f@0.15"); z += 0.745; g += 1
    return draw
for i in range(4): f.thing("desks", Frame(25.55, 3.0 + i * 1.12, math.pi / 2), 0, 0, 0, 1.07, 0.61, 2.24, desks(i))
for i in range(3): f.thing("dres", Frame(25.6, -1.6 + i * 0.86, -math.pi / 2), 0, 0, 0, 0.8, 0.55, 2.34, lambda m, w, d, t: [(m.box((-w / 2, -d / 2, -t / 2 + g * 0.78), (w / 2, d / 2, -t / 2 + g * 0.78 + 0.76), MAPLE, "z-"), [m.box((-w / 2 + 0.03, -d / 2 - 0.012, -t / 2 + g * 0.78 + 0.05 + j * 0.23), (w / 2 - 0.03, -d / 2, -t / 2 + g * 0.78 + 0.26 + j * 0.23), "planks#a9804f@0.15", "y+") for j in range(3)]) for g in range(3)])
for i in range(3): f.thing("chairs", Frame(25.5, -6.2 + i * 0.75, -math.pi / 2), 0, 0, 0, 0.5, 0.5, 1.4, stack)
f.thing("pile", Frame(8.6, -0.6, 0.06), 0, 0, 0, 0.98, 2.04, 1.02, mattresses(6, 4)); f.thing("pile", Frame(8.2, 10.4, math.pi / 2 - 0.05), 0, 0, 0, 0.98, 2.04, 0.85, mattresses(5, 8)); f.thing("pile", Frame(16.4, 11.0, 0.12), 0, 0, 0, 0.98, 2.04, 1.19, mattresses(7, 2))
def forklift(m, w, d, t):
    b0 = -t / 2; [m.tube((x, o * 0.5 - 0.1, b0 + r_), (x, o * 0.5 + 0.1, b0 + r_), r_, IRON, 12) for x, r_ in ((-0.75, 0.24), (0.5, 0.32)) for o in (-1, 1)]; m.box((-1.15, -0.5, b0 + 0.25), (0.75, 0.5, b0 + 0.95), ORANGE); m.box((-1.2, -0.48, b0 + 0.35), (-0.75, 0.48, b0 + 1.2), IRONB); m.box((-0.45, -0.3, b0 + 0.95), (0.05, 0.3, b0 + 1.08), IRON); m.box((-0.5, -0.3, b0 + 1.0), (-0.42, 0.3, b0 + 1.5), IRON); [m.box((x - 0.03, y - 0.03, b0 + 0.9), (x + 0.03, y + 0.03, t / 2), IRONB) for x in (-0.7, 0.55) for y in (-0.45, 0.45)]; m.box((-0.75, -0.5, t / 2 - 0.05), (0.6, 0.5, t / 2), ORANGE)
    [m.box((0.85, y - 0.06, b0 + 0.1), (0.95, y + 0.06, t / 2 + 0.1), IRONB) for y in (-0.35, 0.35)]; [m.box((0.95, y - 0.06, b0 + 0.1), (1.9, y + 0.06, b0 + 0.14), STEELY) for y in (-0.25, 0.25)]; m.tube((0.3, 0, b0 + 0.95), (0.18, 0, b0 + 1.3), 0.02, IRON, 5)
f.thing("fork", Frame(16.2, -6.9, math.pi / 2 + 0.25), 0, 0, 0, 2.6, 1.15, 2.1, forklift, build="metalSheet")
m = on(9.0, -5, 0)
for x0, y0, x1, y1 in ((8.3, -10.6, 8.4, 15.9), (10.9, -10.6, 11.0, 15.9), (15.2, -4.6, 15.3, 15.9), (17.5, -4.6, 17.6, 15.9), (22.0, -10.6, 22.1, 12.9), (24.6, -10.6, 24.7, 12.9)):
    n = 4; [on((x0 + x1) / 2, y0 + (y1 - y0) * (i + 0.5) / n, 0).face([(x0, y0 + (y1 - y0) * i / n, G + 0.006), (x1, y0 + (y1 - y0) * i / n, G + 0.006), (x1, y0 + (y1 - y0) * (i + 0.93) / n, G + 0.006), (x0, y0 + (y1 - y0) * (i + 0.93) / n, G + 0.006)], YELLOW, (0, 0, 1)) for i in range(n)]
def bell_lamp(x, y, z=3.45, on_=True, circuit="hall", candela=900):
    m = b.above(x, y, G + 1.2); m.tube((x, y, z + 0.34), (x, y, WRF - 0.25), 0.012, IRON, 4, caps=False); m.lathe([(0.29, 0.0), (0.26, 0.12), (0.1, 0.26), (0.05, 0.36)], (x, y, z), IRONB, 9); m.face([(x + 0.27 * math.cos(-t * math.tau / 9), y + 0.27 * math.sin(-t * math.tau / 9), z + 0.01) for t in range(9)], "paint#fff1d2@0!0.95" if on_ else "paint#bdbcb2@0.2", (0, 0, -1))
    if on_: kit.light((x, y, z - 0.25), "#ffe2b4", candela, 11, circuit)
for x, y, o_ in ((9.7, -7.8, 1), (9.7, 0.6, 1), (9.7, 9.4, 1), (16.4, -7.8, 1), (16.4, 0.6, 0), (16.4, 8.6, 1), (23.2, -7.8, 1), (23.2, 0.6, 1), (23.2, 9.4, 0)): bell_lamp(x, y, on_=bool(o_))
tool_wall(Frame(0, HY0 + 0.3, math.pi), -13.6, G, 1.8, 19, on(13.6, -10.4, 0)); f.notice(Frame(0, HY1 - 0.3, 0), 7.3, 0, "MATTRESSES", ("COUNTED JUNE 1", "1,204"), low=1.3)
# ---- The little tower.
TF = Fit(h, "hrt", [G, WRF], [WRF - 0.3, THEAD - 0.1]); TF.thing("rack", Frame(23.9, 13.9, math.pi), 0, 0, 0, 2.4, 0.45, 2.0, shelving(260), build="metalSheet"); kit.light((23.9, 18.8, TZ + 2.6), "#ffe6bd", 380, 8, "stores"); m = b.above(23.9, 18.8, TZ); m.box((23.3, 18.73, WRF - 0.37), (24.5, 18.87, WRF - 0.3), "paint#fff4dc@0!0.75", "z+")
TF.round(24.1, 17.8, 1, 0.55, 3); TF.bench(Frame(21.0, 17.6, math.pi / 2), 0, 0, 1, 1.8); TF.plant(21.1, 19.5, 1, 1.3, 0.2, 5); kit.light((22.8, 17.0, WRF + 2.0), "#ffdca4", 420, 8, "stores")
m = on(22.4, 19.4, 0); flyers(b.on(22.0, 19.5, TZ), Frame(20.70, 0, math.pi / 2), 19.0, TZ, 6, 1.1, 0.8)
