# Inside the tennis hall. Ground floor of the strip from north to south: machines, lobby, stringing, first aid, weights. Above: a gallery.
SK = Looks("paint#d9d6ca@0.2", None, None, "paint#3a3634@0.2", OAK, "paint#4b2f55@0.2"); CEIL = U - 0.28; z = G; on = lambda x, y: b.on(x, y, G); WX = -X + 0.26
wood = "woodFloor#b08d5e@0.2"
# ---- The wall between strip and courts, the upper floor.
iwall(h, "st.e", (BX, -17.3), (BX, 17.3), [(G, CEIL, 0)], [way(4.6, G, 1.3, 2.3, frame=CHAR, solid=OAK), win(9.4, 2.4, 1.5, G + 1.0, 2, 1, frame=CHAR), win(18.0, 4.0, 1.6, G + 0.9, 4, 1, frame=CHAR), way(24.4, G, 2.4, 2.4, frame=CHAR), win(21.6, 1.6, 1.6, G + 0.9, 1, 1, frame=CHAR), roll(31.0, G, 2.4, 2.4, solid="paint#7d7484@0.3")], [(G, CEIL, PLAST)], [(G, 1.3, "block#cfc6b2@0.2"), (1.3, CEIL, PLAST)], 0.2, "studSiding", 3.8, base=None)
WELL1, WELL2 = (-19.7, 3.5, -18.4, 8.0), (-19.7, -9.7, -18.4, -5.2)
plate(h, "up.f", [(-X + 0.1, -Y + 0.1, BX + 0.12, Y - 0.1)], U, 0.28, "slab", 1, lambda x, y: "carpet#5b4a63@0.3" if y < 5 else wood, "ceilingTile#d9d6cb@0.12", holes=[WELL1, WELL2], step=4.6)
for y, words in ((10.8, 9), (3.2, 0), (-3.4, 0), (-10.4, 0)):  # cross walls; each has a door near the courts
    P(f"p.{y}", (WX, y), (BX - 0.1, y), G, CEIL, 0, [door(5.2, wide=1.15, panels="half")], looks=SK)
rest(pieces(h, "up.f"), lambda p: nearest(walls_("st.e", "th.west.0"), p, 3), 0.5)
# ---- Lobby: counter, cups, the board of the club, a stair behind it.
desk(h, "lo.d", N, -16.4, 9.6, z, 0, 2.6, 0.8, on=True, seed=2); m = on(-16, 10.5); board(m, N, -17.6, 10.7, z, 1.5, 1.1, ["COURTS TODAY", "1  CLOSED", "2  CLOSED", "3-10  CLOSED"], PLUMD, CREAM, 0.13, 1.35); clock(m, N, -14.7, 10.7, z); m = on(-14, 7)
def cups(m, w, d, t):
    e = -t / 2; m.box((-w / 2, -d / 2, e), (w / 2, d / 2, e + 0.5), OAK, "z-"); [m.box((x - 0.03, -d / 2, e + 0.5), (x + 0.03, d / 2, t / 2), OAK) for x in (-w / 2 + 0.03, w / 2 - 0.03)]; m.box((-w / 2, d / 2 - 0.03, e + 0.5), (w / 2, d / 2, t / 2), "paint#3a2a40@0.2"); m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), OAK); q = random.Random(4)
    for k in range(2):
        m.box((-w / 2, -d / 2 + 0.03, e + 0.5 + k * 0.62), (w / 2, d / 2, e + 0.53 + k * 0.62), OAK)
        for i in range(int(w / 0.3)): x, g, c = -w / 2 + 0.2 + i * 0.3, q.uniform(0.7, 1.15), q.choice(("steel#c9a33a@0.1", "steel#c4c4c0@0.1", "steel#a8743a@0.15")); m.lathe([(0.055 * g, 0), (0.05 * g, 0.04), (0.012, 0.09 * g), (0.015, 0.16 * g), (0.08 * g, 0.24 * g), (0.085 * g, 0.36 * g), (0.0, 0.33 * g)], (x, 0, e + 0.53 + k * 0.62), c, 7)
solid(h, "lo.cup", E_, *sgn(E_, BX - 0.32, 4.6), z, 1.9, 0.4, 1.95, 0, "woodPost", draw=cups); plant(m, -14.0, 10.2, z, 1.4, 0.4, seed=3); poster(on(-19, 9.8), N, -19.1, 10.7, z, ("SPRING OPEN", "8 JAN"), ("SIGN UP HERE", "14 NAMES SO FAR"), 0.8, 1.1, PLUMD, CREAM, 1.0)
stair_to(h, "up.s1", (-19.07, 8.0, G), (-19.07, 3.5, U), 1.22, 0, rails=(1,))
# ---- Stringing and shop: rackets on the wall, two stringing machines, reels, a glass front to the courts.
def racket(m, x, y, e, c, lean=0.0, r=0.13):
    ring = [(x + r * 0.8 * math.cos(a * math.pi / 5), y, e + 0.5 + r * math.sin(a * math.pi / 5)) for a in range(11)]; [m.beam(p, q, 0.022, 0.016, c, caps=False) for p, q in zip(ring, ring[1:])]; [m.beam((x + o, y, e + 0.5 - r * 0.9), (x + o, y, e + 0.5 + r * 0.9), 0.005, 0.004, WHITE, caps=False) for o in (-0.05, 0, 0.05)]; [m.beam((x - r * 0.7, y, e + 0.5 + o), (x + r * 0.7, y, e + 0.5 + o), 0.005, 0.004, WHITE, caps=False) for o in (-0.06, 0, 0.06)]; m.beam((x, y, e), (x, y, e + 0.5 - r), 0.03, 0.026, BLACK)
def rackets(m, w, d, t):
    m.box((-w / 2, d / 2 - 0.04, -t / 2), (w / 2, d / 2, t / 2), OAK); q = random.Random(9)
    for k in range(2):
        for i in range(int(w / 0.33)): racket(m, -w / 2 + 0.2 + i * 0.33, d / 2 - 0.08, -t / 2 + 0.06 + k * 0.8, q.choice((PLUMD, "paint#a8281e@0.1", "paint#2f5577@0.1", BLACK, "paint#d9b13a@0.1")))
solid(h, "sh.r", N, -17.2, 2.98, z, 3.4, 0.2, 2.2, 0, "woodPost", draw=lambda m, w, d, t: rackets(m, w, d, t - 0.0))
def stringer(m, w, d, t): e = -t / 2; m.lathe([(0.24, 0), (0.24, 0.05), (0.04, 0.08), (0.04, 0.85), (0, 0.85)], (0, 0, e), CHAR, 9); m.box((-0.33, -0.08, e + 0.85), (0.33, 0.08, e + 0.92), STEEL); ring = [(0.19 * math.cos(a * math.pi / 6), 0.13 * math.sin(a * math.pi / 6), e + 1.0) for a in range(13)]; [m.beam(p, q, 0.025, 0.02, "paint#a8281e@0.1", caps=False) for p, q in zip(ring, ring[1:])]; [m.beam((x, -0.11, e + 1.0), (x, 0.11, e + 1.0), 0.005, 0.005, WHITE, caps=False) for x in (-0.1, -0.05, 0, 0.05, 0.1)]; m.box((0.28, -0.1, e + 0.92), (0.45, 0.1, e + 1.1), "paint#2f5577@0.2")
for i, x in enumerate((-18.4, -17.0)): solid(h, f"sh.m{i}", N, x, 0.6, z, 0.9, 0.5, 1.15, 0, "metalSheet", draw=stringer)
lab.workbench(h, "sh.b", N, -19.5, -3.2, -16.4, -2.5, z, 0, stuff=lambda m, w, d, t: [m.tube((x, -0.05, t + 0.05), (x, 0.05, t + 0.05), 0.05, c, 8) for x, c in ((-1.2, "paint#d9d13a@0.1"), (-1.0, WHITE), (-0.8, BLACK), (-0.3, "paint#e07a2a@0.1"), (0.5, WHITE), (0.75, "paint#d9d13a@0.1"))])
rack(h, "sh.k", E_, *sgn(E_, BX - 0.42, -0.6), z, 0, 3.4, 0.5, 1.2, "props", 4, shelves=3); m = on(-15, -3); poster(m, S_, *sgn(S_, -15.6, -3.3), z, ("STRINGS",), ("24 KG AS EVER", "PAY WHEN BACK"), 0.7, 0.9, PLUMD, CREAM); clock(on(-15, 3), N, -14.4 - 0.7, 3.1, z)
# ---- First aid and washrooms; the second stair starts here.
stair_to(h, "up.s2", (-19.07, -5.2, G), (-19.07, -9.7, U), 1.22, 0, rails=(1,))
def couch(m, w, d, t): m.box((-w / 2, -d / 2, t / 2 - 0.12), (w / 2, d / 2, t / 2), "canvas#4f6f72@0.2"); [m.beam((x, y, -t / 2), (x, y, t / 2 - 0.12), 0.04, 0.04, STEEL) for x in (-w / 2 + 0.1, w / 2 - 0.1) for y in (-d / 2 + 0.05, d / 2 - 0.05)]; m.box((-w / 2, -d / 2 + 0.04, t / 2), (-w / 2 + 0.45, d / 2 - 0.04, t / 2 + 0.07), "canvas#e2ded2@0.2")
solid(h, "fa.c", N, -16.6, -9.8, z, 1.95, 0.7, 0.75, 0, draw=couch); cabinet(h, "fa.k", E_, *sgn(E_, BX - 0.42, -5.6), z, 0); sinks(h, "fa.s", S_, *sorted((sgn(S_, -17.6, 0)[0], sgn(S_, -16.0, 0)[0])), sgn(S_, 0, -3.55)[1], z, 0); m = on(-15, -8); board(m, W_, *sgn(W_, WX, -4.4), z, 0.6, 0.6, ["+"], WHITE, "paint#a8281e@0.1", 0.45, 1.5)
def scale(m, w, d, t): e = -t / 2; m.box((-0.22, -0.25, e), (0.22, 0.25, e + 0.08), CHAR, "z-"); m.beam((0, 0.22, e), (0, 0.22, t / 2), 0.05, 0.05, STEEL); m.box((-0.2, 0.18, t / 2 - 0.1), (0.2, 0.24, t / 2), STEEL)
solid(h, "fa.sc", N, -13.95, -7.6, z, 0.5, 0.55, 1.4, 0, draw=scale)
# ---- Weights in the south room.
def bench_press(m, w, d, t): e = -t / 2; m.box((-0.15, -d / 2, e + 0.4), (0.15, d / 2 - 0.3, e + 0.5), "canvas#2a2a2c@0.2"); [m.box((x - 0.04, d / 2 - 0.35, e), (x + 0.04, d / 2 - 0.25, e + 1.1), PLUMD, "z-") for x in (-0.45, 0.45)]; m.box((-0.05, -d / 2 + 0.1, e), (0.05, d / 2 - 0.3, e + 0.4), CHAR, "z-"); m.tube((-w / 2, d / 2 - 0.35, e + 1.08), (w / 2, d / 2 - 0.35, e + 1.08), 0.014, STEEL, 6); [m.tube((x, d / 2 - 0.35, e + 1.08), (x + 0.05, d / 2 - 0.35, e + 1.08), r, BLACK, 12) for x, r in ((-0.72, 0.22), (-0.66, 0.17), (0.67, 0.22), (0.61, 0.17))]
def bike(m, w, d, t): e = -t / 2; m.box((-0.05, -d / 2, e), (0.05, d / 2, e + 0.1), CHAR, "z-"); m.tube((-0.03, -0.3, e + 0.35), (0.03, -0.3, e + 0.35), 0.24, STEEL, 12); m.beam((0, -0.3, e + 0.3), (0, 0.15, e + 0.6), 0.06, 0.08, PLUMD); m.beam((0, 0.25, e + 0.1), (0, 0.15, e + 0.9), 0.05, 0.05, CHAR); m.box((-0.1, 0.05, e + 0.88), (0.1, 0.32, e + 0.96), BLACK); m.beam((0, -0.35, e + 0.1), (0, -0.4, e + 1.1), 0.05, 0.05, CHAR); m.beam((-0.22, -0.42, e + 1.12), (0.22, -0.42, e + 1.12), 0.03, 0.03, BLACK)
for i, x in enumerate((-18.4, -16.4)): solid(h, f"gy.b{i}", N, x, -12.6, z, 1.6, 1.5, 1.15, 0, draw=bench_press)
for i, y in enumerate((-16.4, -15.2)): solid(h, f"gy.k{i}", W_, *sgn(W_, -18.7 + i * 0.1, y), z, 0.5, 1.1, 1.15, 0, draw=bike)
def bells(m, w, d, t): e = -t / 2; [m.beam((x, 0, e), (x, 0, t / 2), 0.05, 0.3, CHAR) for x in (-w / 2 + 0.1, w / 2 - 0.1)]; [m.beam((-w / 2, 0, e + k * 0.35 + 0.35), (w / 2, 0, e + k * 0.35 + 0.35), 0.25, 0.03, CHAR) for k in range(2)]; [(m.tube((x, -0.12, e + k * 0.35 + 0.45), (x, 0.12, e + k * 0.35 + 0.45), 0.02, STEEL, 5), [m.tube((x, y, e + k * 0.35 + 0.45), (x, y + 0.07, e + k * 0.35 + 0.45), 0.05 + 0.01 * i, BLACK, 7) for y in (-0.17, 0.1)]) for k in range(2) for i, x in enumerate((-0.6, -0.35, -0.08, 0.22, 0.55))]
solid(h, "gy.d", E_, *sgn(E_, BX - 0.35, -15.8), z, 1.6, 0.45, 0.95, 0, "metalSheet", draw=bells); m = on(-16, -17); poster(on(-16, -11), N, -17.0, -10.5, z, ("WINTER PLAN",), ("SQUATS", "MORE SQUATS", "BACK ON 6 JAN"), 0.7, 0.95, CREAM, PLUMD)
p = kit.panel("gy.mir", "partition", "drywall", (-18.5, -Y + 0.3, G + 1.2), 0, 0, (2.2, 1.9, 0.05), 0); p.mesh().box((-1.1, -0.02, -0.95), (1.1, 0.02, 0.95), "steel#b9c4c8@0.02")
# ---- Room of machines at the north end: what throws, sweeps and rolls.
def thrower(m, w, d, t):
    e = -t / 2; m.box((-0.24, -0.2, e + 0.12), (0.24, 0.3, e + 0.72), PLUMD, "z-"); m.box((-0.26, -0.22, e + 0.66), (0.26, 0.32, e + 0.72), BLACK); m.tube((0, -0.2, e + 0.52), (0, -0.33, e + 0.55), 0.075, BLACK, 8); [m.tube((x - 0.03, 0.22, e + 0.12), (x + 0.03, 0.22, e + 0.12), 0.12, BLACK, 9) for x in (-0.27, 0.27)]; q = random.Random(3)
    m.lathe([(0.26, 0.72), (0.36, 1.05), (0.33, 1.05), (0.24, 0.74)], (0, 0.05, e), CHAR, 8); [m.lathe([(0, 0), (0.033, 0.016), (0.033, 0.045), (0, 0.062)], (a, 0.05 + c, e + 0.96), "canvas#d6e04a@0.1", 5) for a, c in [(q.uniform(-0.22, 0.22), q.uniform(-0.22, 0.22)) for _ in range(9)]]
for i, (x, y) in enumerate(((-19.2, 11.6), (-18.2, 11.6), (-17.2, 11.6))): solid(h, f"ma.t{i}", N, x, y, z, 0.7, 0.75, 1.1, 0, "metalSheet", draw=thrower, turn=math.pi)
def hopper(m, w, d, t): e = -t / 2; [m.beam((x, y, e), (x * 0.7, y * 0.7, e + 0.5), 0.02, 0.02, STEEL, caps=False) for x in (-0.18, 0.18) for y in (-0.13, 0.13)]; [m.box((-0.17, -0.13, e + 0.5 + k * 0.1), (0.17, 0.13, e + 0.515 + k * 0.1), CHAR) for k in range(4)]; q = random.Random(7); [m.lathe([(0, 0), (0.033, 0.016), (0.033, 0.045), (0, 0.062)], (q.uniform(-0.13, 0.13), q.uniform(-0.09, 0.09), e + 0.6 + 0.02 * i), "canvas#d6e04a@0.1", 5) for i in range(11)]
for i, (x, y) in enumerate(((-16.3, 11.4), (-15.7, 11.5))): solid(h, f"ma.h{i}", N, x, y, z, 0.42, 0.36, 0.9, 0, draw=hopper)
rack(h, "ma.r", W_, *sgn(W_, WX - 0.02 + 0.32, 16.3), z, 0, 1.8, 0.55, 2.1, "props", 5)
def netroll(m, w, d, t): [m.tube((-w / 2, y, e), (w / 2, y, e), 0.14, c, 8) for y, e, c in ((-0.16, -t / 2 + 0.14, LEAF), (0.16, -t / 2 + 0.14, BLACK), (0.0, -t / 2 + 0.38, LEAF))]
solid(h, "ma.n", E_, *sgn(E_, BX - 0.55, 16.0), z, 2.6, 0.65, 0.55, 0, "woodPost", draw=netroll); mower(h, "ma.sw", -16.6, 14.8, z, 0.4, colour=PLUMD); tools(on(-16, 17), N, -15.0, 17.34, z, 1.6, 1.0, 6)
# ---- Between the courts: benches, the umpires' chairs, coolers, and nets.
def net(name, F, u, v, e, along="v", half=6.4, storey=0, set_=None):
    """A court's net in two halves with its posts; `v` is the net line for a court that runs along v."""
    Z = F if along == "v" else Frame(*F(u, v), F.angle + math.pi / 2); u, v = (u, v) if along == "v" else (0, 0)
    for o in (-1, 1):
        p = kit.panel(f"{name}{'ab'[o > 0]}", "rail", "railing", (*Z(u + o * half / 2, v), e + 0.5), Z.angle, 0, (half, 1.0, 0.06), storey, set=set_); m = p.mesh(None, True); hi = lambda x: 0.414 + 0.15 * abs(x + o * half / 2) / half
        m.box((o * half / 2 - 0.04, -0.04, -0.5), (o * half / 2 + 0.04, 0.04, 0.6), PLUMD, "z-"); [m.beam((-half / 2, 0, hi(-half / 2) - k), (half / 2, 0, hi(half / 2) - k), 0.012 if k else 0.02, 0.07 if not k else 0.008, LINE if not k else BLACK, caps=False) for k in (0, 0.13, 0.26, 0.39, 0.52, 0.65, 0.78, 0.9)]
        [m.beam((-half / 2 + i * half / 32, 0, -0.49), (-half / 2 + i * half / 32, 0, hi(-half / 2 + i * half / 32)), 0.008, 0.008, BLACK, caps=False) for i in range(1, 32)]
        if o < 0: m.box((half / 2 - 0.03, -0.025, -0.49), (half / 2 + 0.03, 0.025, 0.41), LINE)
net("ih.na", N, CA, 0, G); net("ih.nb", N, CB, 0, G)
def umpire(name, F, u, v, e, turn=0.0, storey=0):
    def draw(m, w, d, t):
        o = -t / 2; [m.beam((x, y, o), (x * 0.75, y * 0.6, o + 1.5), 0.045, 0.045, PLUMD) for x in (-0.38, 0.38) for y in (-0.4, 0.4)]; m.box((-0.3, -0.28, o + 1.5), (0.3, 0.28, o + 1.56), OAK); m.box((-0.3, 0.24, o + 1.56), (0.3, 0.29, o + 2.1), OAK); [m.box((x - 0.03, -0.28, o + 1.72), (x + 0.03, 0.28, o + 1.77), OAK) for x in (-0.32, 0.32)]; [m.beam((-0.36, -0.42 + k * 0.03, o + 0.35 + k * 0.35), (0.36, -0.42 + k * 0.03, o + 0.35 + k * 0.35), 0.04, 0.05, PLUMD) for k in range(4)]
    return solid(h, name, F, u, v, e, 0.8, 0.85, 2.1, storey, "woodPost", draw=draw, turn=turn)
def bench(name, F, u, v, e, long=1.8, turn=0.0, storey=0, things=True, seed=1):
    def draw(m, w, d, t):
        o = -t / 2; [m.box((-w / 2, -0.2 + k * 0.14, o + 0.42), (w / 2, -0.08 + k * 0.14, o + 0.46), OAK) for k in range(3)]; [m.box((x - 0.03, -0.2, o), (x + 0.03, 0.2, o + 0.42), CHAR, "z-") for x in (-w / 2 + 0.25, w / 2 - 0.25)]; q = random.Random(seed)
        if things: x = q.uniform(-0.4, 0.4); m.box((x - 0.3, -0.12, o + 0.46), (x + 0.3, 0.16, o + 0.68), q.choice((PLUMD, "canvas#a8281e@0.3", "canvas#2f5577@0.3"))); m.box((x + 0.4, -0.1, o + 0.46), (x + 0.65, 0.12, o + 0.49), "canvas#e8e4d8@0.2"); m.tube((x - 0.42, 0, o + 0.46), (x - 0.42, 0, o + 0.68), 0.035, "paint#5fa8c8@0.1", 6)
    return solid(h, name, F, u, v, e, long, 0.45, 0.7, storey, "woodPost", draw=draw, turn=turn)
umpire("ih.u0", W_, *sgn(W_, 2.35, 0), G); umpire("ih.u1", E_, *sgn(E_, 4.35, 0), G)
for i, y in enumerate((-4.4, -2.2, 2.2, 4.4)): bench(f"ih.b{i}", W_, *sgn(W_, 2.4, y), G, seed=i); bench(f"ih.c{i}", E_, *sgn(E_, 4.3, y), G, seed=i + 5, things=i % 2 == 0)
def cooler(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, 0.1), "paint#e6e2d6@0.15", "z-"); m.tube((0, 0, 0.1), (0, 0, t / 2), 0.13, "paint#7fb4c8@0.05", 9); m.box((-0.06, -d / 2 - 0.04, -0.1), (0.06, -d / 2, 0.0), CHAR)
solid(h, "ih.co", N, 3.35, 5.8, G, 0.34, 0.34, 1.25, 0, draw=cooler); basket(on(3.35, 6.6), 3.35, 6.6, G)
# ---- Stands on the east side: three steps from wall to wall between two doors.
for k in range(3):
    for i in range(5): x, y, e = 17.55 + k * 0.72, -9.0 + i * 4.5, G + 0.36 * (k + 1); p = kit.panel(f"ih.t{k}.{i}", "floor", "slab", (x + 0.36, y, G + 0.18 * (k + 1)), 0, 0, (0.72, 4.5, 0.36 * (k + 1)), 0); m = p.mesh((x + 0.36, y, e)); m.box((-0.36, -2.25, -0.36), (0.36, 2.25, 0), PLUMD if (i + k) % 2 else "planks#a58b62@0.25", "z- x+ y- y+"); m.box((-0.36, -2.25, -0.36 * (k + 1)), (0.36, 2.25, 0), CHAR, "z- z+ x-" + (" y-" if i else "") + (" y+" if i < 4 else "")) if i in (0, 4) else None
# ---- The great net between the courts, tied back at both ends; and the score on the north wall.
for i, (y0, y1) in enumerate(((-11.6, -8.4), (8.4, 11.6))):
    p = kit.panel(f"ih.cur{i}", "rail", "railing", (MX, (y0 + y1) / 2, G + 2.4), math.pi / 2, 0, (y1 - y0, 4.6, 0.05), 0); m = p.mesh(None, True); w = y1 - y0; [m.beam((-w / 2 + k * w / 12, 0, -2.35), (-w / 2 + k * w / 12, 0, 2.3), 0.01, 0.01, LEAF, caps=False) for k in range(13)]; [m.beam((-w / 2, 0, -2.3 + k * 0.42), (w / 2, 0, -2.3 + k * 0.42), 0.01, 0.01, LEAF, caps=False) for k in range(12)]
def scores(m, F, u, v, e, wide, rows, title):
    F.box(m, (u - wide / 2, v - 0.14, e), (u + wide / 2, v, e + 1.9), PLUMD, "y+"); m.text(title, F(u, v - 0.145, e + 1.62), 0.2, CREAM, 0.0, right=F.way(1, 0), fit=wide - 0.3)
    for i, (who, pts) in enumerate(rows):
        q = e + 1.02 - i * 0.52; small(m, who, F(u - wide * 0.22, v - 0.145, q + 0.02), 0.19, CREAM, F.way(1, 0), fit=wide * 0.46)
        for j, p_ in enumerate(pts): x = u + wide * (0.12 + j * 0.115); F.box(m, (x - 0.13, v - 0.16, q - 0.18), (x + 0.13, v - 0.14, q + 0.2), BLACK, "y+"); small(m, p_, F(x, v - 0.165, q + 0.01), 0.24, "paint#ffcf5a@0!1.1", F.way(1, 0), fit=0.24)
f, p_ = TH.at("north", 14.6, 4.4); scores(kit.panel("ih.sc", "partition", "metalSheet", (-9.0, Y - 0.4, 5.4), 0, 0, (4.2, 1.9, 0.16), 1, supports=p_.name).mesh((0, 0, 0), True), N, -9.0, Y - 0.32, 4.45, 4.2, (("BOBCADS", "643"), ("GUESTS", "461")), "COURT ONE")
# ---- The gallery upstairs: cafe, chairs behind glass and rail, the draw of the tournament, an office, a room of old pictures.
ZU = U; ou = lambda x, y: b.on(x, y, U)
for i, (y0, y1) in enumerate(((-17.2, -13.6), (-13.6, -10.0), (-10.0, -6.0), (-6.0, -2.0), (-2.0, 2.0), (2.0, 6.0), (6.0, 10.0), (10.0, 15.2))): fence(h, f"up.rl{i}", (BX + 0.02, y0, U), (BX + 0.02, y1, U), 1, material=PLUMD, supports=None)
for y0, y1, w_ in ((8.0, 3.5, WELL1), (-5.2, -9.7, WELL2)): fence(h, f"up.w{y0}", (WELL1[2] + 0.04, y1, U), (WELL1[2] + 0.04, y0, U), 1, material=CHAR); fence(h, f"up.v{y0}", (-19.7, y0 + 0.04, U), (WELL1[2], y0 + 0.04, U), 1, material=CHAR)
P("u.caf", (WX, 9.4), (-15.2, 9.4), U, U + 2.35, 1, [gap(3.1, 1.6, 2.1)], looks=SK); P("u.off", (WX, -10.6), (BX - 0.4, -10.6), U, U + 2.35, 1, [door(3.1, wide=1.15), glass(4.7, 1.2, 0.9, 1.2)], looks=SK)
def counter(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.05), "planks#6d4f35@0.25", "z-"); m.box((-w / 2 - 0.05, -d / 2 - 0.08, t / 2 - 0.05), (w / 2 + 0.05, d / 2, t / 2), "granite#4a4648@0.1"); [m.tube((x, 0, t / 2), (x, 0, t / 2 + h_), 0.045, c, 7) for x, h_, c in ((-1.0, 0.3, "paint#6a4a2a@0.1"), (-0.85, 0.26, "paint#c23a2e@0.1"), (0.9, 0.2, WHITE), (1.02, 0.2, WHITE))]; m.box((0.1, -0.15, t / 2), (0.5, 0.2, t / 2 + 0.4), STEEL)
solid(h, "u.bar", N, -16.8, 15.4, U, 3.0, 0.65, 1.08, 1, "woodPost", draw=counter); rack(h, "u.sh", N, -16.8, 17.0, U, 1, 2.6, 0.4, 1.7, "food", 2, shelves=3); vending(h, "u.ven", W_, *sgn(W_, WX + 0.42, 12.0), U, 1); table(ou(-16, 12.2), N, -16.0, 12.2, U, 0.8, 0.8); [chair(ou(-16, 12.2), N, x, 12.2, U, t_) for x, t_ in ((-16.8, -1.5), (-15.2, 1.4))]; table(ou(-14.4, 13.9), N, -14.5, 14.0, U, 0.7, 0.7); chair(ou(-14.4, 13), N, -14.5, 13.3, U, 3.0); poster(ou(-19, 14), W_, *sgn(W_, WX, 14.4 + 2.2), U, ("BACKHAND", "CAFE"), ("LEMONADE 2", "SOUP 4", "ICE FREE"), 0.7, 0.95, CREAM, PLUMD)
for j, x in enumerate((-15.1, -16.2)):
    for i, y in enumerate((6.8, 3.0, -0.8, -4.6)): m = ou(x, y); seats(m, W_, *sorted((sgn(W_, x, y - 1.1)[0], sgn(W_, x, y + 1.1)[0])), sgn(W_, x, y)[1], U, shell=PLUMD, seed=i + 4 * j) if (i, j) not in ((2, 1),) else None
board(ou(-19, 0), W_, *sgn(W_, WX, 0.4), U, 2.2, 1.3, ["THE DRAW", "MILLER - BYE", "OAKES - REED", "LANE - POOL", "WINNER GETS THE HAM"], CREAM, PLUMD, 0.13, 0.95); m = ou(-19, -1.6)
desk(h, "u.d", N, -17.6, -16.2, U, 1, 1.8, 0.8, on=False, seed=7); cabinet(h, "u.c", E_, *sgn(E_, BX - 0.5, -15.4), U, 1); books(h, "u.bk", S_, *sgn(S_, -18.2, -10.85), U, 1.6, 1.9, 1, seed=6); plant(ou(-14, -16.8), -14.1, -16.9, U, 1.1, 0.3, seed=8)
[poster(ou(-17, -10), S_, *sgn(S_, x, -10.5), U, (t1,), (t2, t3), 0.6, 0.8, CREAM, PLUMD, 1.1) for x, t1, t2, t3 in ((-19.0, "1968", "FIRST FOUR", "COURTS"),)]
# ---- North gallery on posts, the stair to the high walk between the courts, and the long stair down in the south.
NG = [(-10.6, 16.0), (-6.4, 16.0), (-2.2, 16.0), (2.3, 16.0)]
for i, (x, y) in enumerate(NG): post(h, f"hw.p{i}", x, y, G, U - 0.1, 0, 0.07)
nw = lambda x: near_(TH, "north", x + X, 2.0)
for i, (x0, x1) in enumerate(((BX + 0.1, -9.2), (-9.2, -5.2), (-5.2, -1.2), (-1.2, 4.2))): grate(h, f"hw.n{i}", x0, 15.95, x1, 17.32, U, 1, [f"hw.p{i}", nw((x0 + x1) / 2)], step=6.0)
fence(h, "hw.f0", (BX + 0.1, 15.97, U), (-9.2, 15.97, U), 1, supports="hw.n0.0"); fence(h, "hw.f1", (-9.2, 15.97, U), (-5.2, 15.97, U), 1, supports="hw.n1.0"); fence(h, "hw.f2", (-5.2, 15.97, U), (-1.2, 15.97, U), 1, supports="hw.n2.0"); fence(h, "hw.f3", (-1.2, 15.97, U), (2.72, 15.97, U), 1, supports="hw.n3.0"); fence(h, "hw.f4", (4.17, 15.97, U), (4.17, 17.3, U), 1, supports="hw.n3.0")
HW = 5.6; stair_to(h, "hw.s0", (MX, 15.95, U), (MX, 12.9, HW), 1.1, 1); hy = [12.9, 8.6, 4.3, 0, -4.3, -8.6, -13.2]
for i, y in enumerate(hy): [post(h, f"hw.q{i}{t}", x, min(y, 12.8) if i else 12.75, G, HW - 0.1, 0, 0.06) for t, x in (("a", MX - 0.55), ("b", MX + 0.55))]
for i, (y1, y0) in enumerate(zip(hy, hy[1:])): grate(h, f"hw.g{i}", MX - 0.62, y0, MX + 0.62, y1, HW, 1, [f"hw.q{k}{t}" for k in (i, i + 1) for t in "ab"], step=6.0); [fence(h, f"hw.r{i}{o}", (MX + o * 0.6, y0, HW), (MX + o * 0.6, y1, HW), 1, supports=f"hw.g{i}.0") for o in (-1, 1)]
grate(h, "hw.e", MX - 0.62, -14.5, MX + 0.75, -13.2, HW, 1, ["hw.q6a", "hw.q6b", "hw.x0", "hw.x1"], step=6.0); [post(h, f"hw.x{i}", MX + o * 0.55, -14.4, G, HW - 0.1, 0, 0.06) for i, o in enumerate((-1, 1))]; fence(h, "hw.fe0", (MX - 0.6, -14.48, HW), (MX + 0.7, -14.48, HW), 1, supports="hw.e.0"); fence(h, "hw.fe1", (MX - 0.6, -14.48, HW), (MX - 0.6, -13.2, HW), 1, supports="hw.e.0")
stair_to(h, "hw.s1", (11.4, -13.85, G), (4.05, -13.85, HW), 1.15, 0)
for i, y in enumerate((8.6, 0, -8.6)): m = b.above(MX, y, HW + 0.05); [m.box((MX + o * 0.75 - 0.12, y - 0.3, HW + 0.25), (MX + o * 0.75 + 0.12, y + 0.3, HW + 0.5), CHAR) for o in (-1, 1)]
# ---- Lamps: rows of high bays over the courts; tubes in the rooms.
for x in (-9.0, -0.8, 7.4, 15.4):
    for y in (-10.4, -3.5, 3.5, 10.4): highbay(h, x, y, zr_(x) - 0.55, "courts", candela=1500, radius=12, drop=0.45, light=(x in (-9.0, 7.4)) == (y in (-10.4, 3.5)))
for x, y, e, c in ((-16.6, 7.0, CEIL, "lobby"), (-16.6, 0.2, CEIL, "lobby"), (-16.6, -7.0, CEIL, "rooms"), (-16.6, -14.0, CEIL, "rooms"), (-16.6, 14.0, CEIL, "rooms")): tube_lamp(h, x, y, e, c, candela=430, radius=8)
for x, y, c in ((-16.8, 13.6, "gallery"), (-16.4, 3.0, "gallery"), (-16.4, -5.0, "gallery"), (-16.6, -14.0, "gallery")): tube_lamp(h, x, y, zr_(x) - 0.55, c, candela=420, radius=8, hang=0.1)
sofa(h, "lo.so", S_, *sgn(S_, -16.6, 3.75), z, 0, 1.8, "canvas#5b4a63@0.4"); m = on(-16.6, 3.4)
for i, (x, t1, t2) in enumerate(((-17.4, "1974", "THE LONG RALLY"), (-16.4, "1991", "RAIN, NO WINNER"), (-15.4, "2019", "NEW SURFACE"))): poster(m, S_, *sgn(S_, x, 3.3), z, (t1,), (t2,), 0.7, 0.6, CREAM, PLUMD, 1.45)
# ---- Outside: words on both ends, lamps at the doors, gutters, a roof over the entrance.
def words(edge, at, e, text, high, fit): m, F = outer(TH, edge, at, e); m.text(text, F(0, -0.03, e), high, PLUMD, 0.07, right=F.way(1, 0), fit=fit, solid=0.05)
words("north", 14.0, 4.4, "TENNIS HALL", 0.9, 8.4); words("west", Y + 9.3, 3.0, "TENNIS", 0.42, 2.6); words("south", 27.0, 4.4, "BOBCADS", 0.9, 6.0)
for e, at in (("north", 4.2), ("north", 26.0), ("south", 3.0), ("south", 19.4), ("east", Y - 14.4), ("east", Y + 14.4), ("west", Y - 13.0), ("west", Y + 7.8), ("west", Y + 11.4)): sconce(h, TH, e, at, 2.7, "doors")
for i, y in enumerate((7.9, 10.7)): post(h, f"cp.p{i}", -X - 1.9, y, G - 0.3, 2.85, 0, 0.06, PLUMD)
q = plate(h, "cp.r", [(-X - 2.2, 7.5, -X - 0.02, 11.1)], 3.02, 0.16, "steelDeck", 1, PLUMD, "planks#a58b62@0.25", step=6, kind="roof", supports=f"cp.p0,cp.p1,{near_(TH, 'west', Y + 9.3, 2.9)}")
for x in (-X - 0.42, X + 0.42):
    for y0, y1 in zip(BAYS, BAYS[1:]): m = b.above(x * 0.97, (y0 + y1) / 2, 5); m.beam((x, y0, EV - 0.02), (x, y1, EV - 0.02), 0.14, 0.12, PLUMD)
