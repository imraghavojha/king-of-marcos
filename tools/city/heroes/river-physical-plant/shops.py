# Carpenters and fitters under the saw-tooth roof, their kitchen at the west end. Run by model.py.
z = FC; on = lambda x, y: b.on(x, y, FC if x < SXM else FD); LOFT = FC + 2.7
SAW = "planks#c9a26a@0.25"
# ---- Carpenters: wood comes in at the west gate, is cut in the middle, glued and painted toward the east.
m = on(4, -79)
def boards(m, w, d, t):
    q = random.Random(int(w * 7)); [m.box((x - 0.05, d / 2 - 0.12, -t / 2), (x + 0.05, d / 2, t / 2), CHAR, "z-") for x in (-w / 2 + 0.3, -w / 6, w / 6, w / 2 - 0.3)]
    for e in (-t / 2 + 0.1, -t / 2 + 0.75, -t / 2 + 1.4, -t / 2 + 2.0):
        [m.box((x - 0.04, -d / 2, e), (x + 0.04, d / 2 - 0.12, e + 0.07), CHAR) for x in (-w / 2 + 0.3, -w / 6, w / 6, w / 2 - 0.3)]
        for i in range(5): n = q.randint(1, 4); a = q.uniform(0, 0.5); m.box((-w / 2 + a, -d / 2 + 0.02 + i * 0.15, e + 0.07), (w / 2 - q.uniform(0, 0.6), -d / 2 + 0.15 + i * 0.15, e + 0.07 + n * 0.055), q.choice(("lumber#c39a63@0.2", "lumber#b98c56@0.25", "lumber#d2b07a@0.2", "planks#8f6b45@0.3")), "z-")
for i, y in enumerate((-72.4, -78.0)): solid(h, f"ca.w{i}", W_, *sgn(W_, -4.2, y), FC, 4.6, 0.9, 2.7, 0, draw=boards)
solid(h, "ca.w2", N, 10.4, -81.95, FC, 4.8, 0.9, 2.7, 0, draw=boards)
def sheets(m, w, d, t): [m.box((-w / 2 + 0.03 * (i % 3), -d / 2 + 0.02 * (i % 2), -t / 2 + 0.1 + i * 0.075), (w / 2 - 0.02 * (i % 2), d / 2, -t / 2 + 0.17 + i * 0.075), (PLY, "osb#c49a5c@0.2", PLY)[i % 3], "z-") for i in range(int((t - 0.1) / 0.075))]; [m.box((x - 0.05, -d / 2, -t / 2), (x + 0.05, d / 2, -t / 2 + 0.1), TIMBER, "z-") for x in (-w / 3, 0, w / 3)]
solid(h, "ca.ply0", N, 5.4, -73.0, FC, 2.44, 1.22, 0.85, 0, draw=sheets); solid(h, "ca.ply1", N, 17.4, -62.4, FC, 2.44, 1.22, 0.55, 0, draw=sheets)
lab.machine(h, "ca.saw", N, 9.6, -72.0, FC, 0, "saw"); lab.machine(h, "ca.saw2", N, 14.6, -72.6, FC, 0, "saw", 0.0); lab.machine(h, "ca.router", N, 19.4, -72.2, FC, 0, "router"); lab.machine(h, "ca.drill", W_, *sgn(W_, 12.4, -76.6), FC, 0, "drill"); lab.machine(h, "ca.lathe", N, 24.8, -70.6, FC, 0, "lathe")
def planer(m, w, d, t): m.box((-w / 2, -d / 2 + 0.6, -t / 2), (w / 2, d / 2 - 0.6, t / 2), "paint#3f5f52@0.3", "z-"); m.box((-w / 2 + 0.1, -d / 2, -t / 2 + 0.7), (w / 2 - 0.1, d / 2, -t / 2 + 0.78), STEEL); [m.box((x, y, -t / 2), (x + 0.06, y + 0.06, -t / 2 + 0.7), CHAR, "z-") for x in (-w / 2 + 0.15, w / 2 - 0.2) for y in (-d / 2 + 0.05, d / 2 - 0.1)]
solid(h, "ca.planer", N, 3.4, -65.9 - 2.0, FC, 1.0, 2.2, 1.35, 0, "metalSheet", draw=planer)
def dust_(m, w, d, t): m.lathe([(0.12, -t / 2 + 0.6), (0.55, -t / 2 + 1.5), (0.55, t / 2 - 0.1), (0, t / 2)], (0, 0, 0), "paint#8a9a94@0.3", 12); [m.box((x - 0.03, y - 0.03, -t / 2), (x + 0.03, y + 0.03, -t / 2 + 1.6), CHAR, "z-") for x in (-0.45, 0.45) for y in (-0.45, 0.45)]; m.tube((0, 0, -t / 2), (0, 0, -t / 2 + 0.6), 0.28, "canvas#b9a77f@0.4", 10)
solid(h, "ca.dust", N, 13.2, -69.3, FC, 1.15, 1.15, 3.2, 0, "metalSheet", draw=dust_)
dm = b.on(13.2, -70.6, FC); [dm.tube(p0, p1, 0.11, ZINC, 8) for p0, p1 in (((13.2, -69.3, 0.35), (13.2, -69.3, 0.75)), ((13.2, -69.3, 0.75), (9.6, -70.9, 0.75)), ((9.6, -70.9, 0.75), (9.6, -71.6, -1.4)), ((13.2, -69.3, 0.6), (19.4, -71.0, 0.6)), ((19.4, -71.0, 0.6), (19.4, -71.4, -1.2)))]
for x, y, w_, c in ((9.6, -73.2, 1.3, SAW), (14.9, -74.0, 1.0, SAW), (13.0, -69.1, 0.9, SAW), (24.8, -71.8, 0.8, SAW)): m = on(x, y); m.lathe([(w_, 0.0), (w_ * 0.5, 0.05), (0, 0.09)], (x, y, FC + 0.004), c, 9)
def vises(m, w, d, t): q = random.Random(int(w * 100) + 3); m.box((-w / 2 + 0.1, -d / 2 - 0.12, t - 0.12), (-w / 2 + 0.55, -d / 2, t - 0.02), "lumber#b98c56@0.25"); [m.box((x, -0.2, t), (x + q.uniform(0.2, 0.6), q.uniform(-0.05, 0.2), t + q.uniform(0.03, 0.2)), q.choice((SAW, "lumber#b98c56@0.25", "paint#a8281e@0.25", CHAR)), "z-") for x in (-w / 2 + 0.7, -0.2, 0.5)]
for i, (x0, y) in enumerate(((4.6, -79.8), (14.0, -79.6), (13.6, -65.8), (18.4, -65.8))): lab.workbench(h, f"ca.bench{i}", N, x0, y, x0 + 2.6, y + 0.9, FC, 0, stuff=vises)
tools(on(20, -82.4), N, 17.6, -82.5, FC, 2.4, 1.2, 9)
def sleigh(m, w, d, t):  # the winter fair's sleigh, one side painted
    e = -t / 2
    for s_, c in ((-1, "paint#8c1f22@0.1"), (1, "lumber#c39a63@0.2")):
        pts = [(-1.35, 0.45), (1.2, 0.45), (1.45, 1.0), (1.0, 0.9), (0.4, 0.85), (-0.2, 1.05), (-0.9, 1.45), (-1.45, 1.5)]
        for a_, sg in ((0.0, s_), (-0.05 * s_, -s_)): m.upright([(x, e + k) for x, k in pts], s_ * (d / 2 - 0.12) + a_, c, sg)
        m.beam((-1.5, s_ * (d / 2 - 0.15), e + 0.06), (1.4, s_ * (d / 2 - 0.15), e + 0.06), 0.06, 0.06, "steel#b89a4a@0.2"); m.beam((1.4, s_ * (d / 2 - 0.15), e + 0.06), (1.7, s_ * (d / 2 - 0.15), e + 0.6), 0.06, 0.06, "steel#b89a4a@0.2"); [m.beam((x, s_ * (d / 2 - 0.15), e + 0.08), (x, s_ * (d / 2 - 0.15), e + 0.46), 0.05, 0.05, CHAR, caps=False) for x in (-1.0, 0.0, 0.9)]
    m.box((-1.3, -d / 2 + 0.15, e + 0.42), (1.2, d / 2 - 0.15, e + 0.48), "lumber#c39a63@0.2"); m.box((-1.1, -d / 2 + 0.17, e + 0.48), (-0.6, d / 2 - 0.17, e + 0.85), "canvas#5a1f22@0.2", "z-")
solid(h, "ca.sleigh", N, 29.6, -66.2, FC, 3.3, 1.3, 1.55, 0, draw=sleigh, turn=0.25); m = on(29.6, -64.4); [m.lathe([(0.1, 0), (0.1, 0.2), (0, 0.2)], (31.8 + 0.3 * i, -65.0, FC), c, 8) for i, c in enumerate(("paint#8c1f22@0.1", "paint#c9a02c@0.2"))]
poster(on(35, -66), E_, *sgn(E_, 35.93, -66.8), FC, ("WINTER FAIR", "JAN 9"), ("SLEIGH: SECOND COAT", "BY FRIDAY PLEASE"), 0.65, 0.9)
def seats_(m, w, d, t):  # a row of broken lecture seats
    for i in range(round(w / 0.56)): x = -w / 2 + 0.28 + i * 0.56; m.box((x - 0.24, -0.2, -t / 2 + 0.42), (x + 0.24, 0.2, -t / 2 + 0.46), "planks#a07b4f@0.3"); (m.box((x - 0.24, 0.2, -t / 2 + 0.5), (x + 0.24, 0.24, t / 2), "planks#a07b4f@0.3") if i % 3 != 1 else None); m.box((x - 0.27, -0.05, -t / 2), (x - 0.23, 0.05, -t / 2 + 0.6), CHAR, "z-")
for i, (x, y) in enumerate(((8.2, -65.4), (8.2, -67.2))): solid(h, f"ca.seat{i}", N, x, y, FC, 2.8, 0.5, 0.95, 0, draw=seats_)
def lecterns(m, w, d, t): [(m.box((x - 0.24, -0.22, -t / 2), (x + 0.24, 0.22, t / 2 - 0.12), c, "z-"), m.quad((x - 0.28, -0.28, t / 2 - 0.14), (x + 0.28, -0.28, t / 2 - 0.14), (x + 0.28, 0.24, t / 2), (x - 0.28, 0.24, t / 2), c, (0, -0.3, 1))) for x, c in ((-1.05, OAK), (-0.35, OAK), (0.35, SAW), (1.05, SAW))]
solid(h, "ca.lect", S_, *sgn(S_, 27.6, -62.1), FC, 2.8, 0.6, 1.2, 0, draw=lecterns)
# The loft for good wood over the east end: two stairs, one jump.
plate(h, "ca.l", [(20.4, -82.5, 31.4, -76.0)], LOFT, 0.2, "slab", 1, "planks#a5835c@0.4", "planks#8a7250@0.45", step=5.3)
for i, x in enumerate((20.6, 25.6, 31.2)): post(h, f"ca.lp{i}", x, -76.2, FC, LOFT - 0.2, 0, 0.09, TIMBER); post(h, f"ca.lq{i}", x, -79.4, FC, LOFT - 0.2, 0, 0.09, TIMBER) if i in (0, 2) else None
rest(pieces(h, "ca.l."), lambda p: nearest(cols_("ca.lp", "ca.lq"), p, 3) + nearest(walls_("ca.south.0"), p, 1), 0.5)
stair_to(h, "ca.s0", (16.7, -77.0, FC), (20.4, -77.0, LOFT), 1.2, 0); stair_to(h, "ca.s1", (35.0, -77.0, FC), (31.4, -77.0, LOFT), 1.2, 0)
[fence(h, f"ca.f{i}", (a, -76.05, LOFT), (c, -76.05, LOFT), 1, material=TIMBER) for i, (a, c) in enumerate(((20.5, 25.6), (25.6, 31.3)))]; fence(h, "ca.f3", (20.45, -82.3, LOFT), (20.45, -77.7, LOFT), 1, material=TIMBER); fence(h, "ca.f4", (31.35, -82.3, LOFT), (31.35, -77.7, LOFT), 1, material=TIMBER)
def oak(m, w, d, t): q = random.Random(5); [m.box((-w / 2 + q.uniform(0, 0.3), -d / 2 + (i % 4) * d / 4, -t / 2 + (i // 4) * 0.09), (w / 2 - q.uniform(0, 0.4), -d / 2 + (i % 4 + 0.9) * d / 4, -t / 2 + (i // 4) * 0.09 + 0.055), q.choice(("lumber#8f6b45@0.2", "lumber#a37b4e@0.2", "lumber#6f4a30@0.2")), "") for i in range(int(t / 0.09) * 4)]
for i, (x, y, w_, e) in enumerate(((23.6, -79.4, 3.4, 0.6), (28.6, -78.6, 3.4, 0.45), (29.4, -81.2, 2.6, 0.75))): solid(h, f"ca.oak{i}", N, x, y, LOFT, w_, 1.1, e, 1, draw=oak)
# Under the loft: the glue room and the pattern store.
P("ca.g1", (20.6, -76.2), (27.4, -76.2), FC, LOFT - 0.22, 0, [glass(1.6, 1.8, 0.95, 1.1), door(4.6, wide=1.3)], looks=SK); P("ca.g2", (27.5, -76.2), (27.5, -82.5), FC, LOFT - 0.22, 0, [door(4.6, wide=1.15)], looks=SK)
rack(h, "ca.r0", W_, *sgn(W_, 21.0, -80.2), FC, 0, 2.6, 0.5, 2.1, "paint", 14); lab.workbench(h, "ca.glue", N, 22.9, -79.6, 25.5, -78.5, FC, 0, stuff=lambda m, w, d, t: [m.box((-1.1, -0.4, t), (0.9, 0.35, t + 0.1), OAK, "z-")] + [m.box((x - 0.03, -0.5, t + 0.02), (x + 0.03, 0.45, t + 0.18), "paint#a8281e@0.3") for x in (-0.8, -0.1, 0.6)])
rack(h, "ca.r1", N, 31.6, -82.2, FC, 0, 2.8, 0.5, 2.1, "props", 15); rack(h, "ca.r2", N, 34.6, -82.2, FC, 0, 2.2, 0.5, 2.1, "props", 16)
# ---- Fitters: pipes, sheet metal, fourteen lavatories nobody ordered.
z = FD
def threader(m, w, d, t): m.box((-0.5, -0.3, -t / 2 + 0.6), (0.4, 0.3, t / 2), "paint#a8281e@0.3", "z-"); [m.beam((x, y, -t / 2), (x * 0.6, y * 0.6, -t / 2 + 0.62), 0.05, 0.05, CHAR, caps=False) for x in (-0.6, 0.6) for y in (-0.35, 0.35)]; m.tube((-w / 2, 0, t / 2 - 0.22), (w / 2, 0, t / 2 - 0.22), 0.045, STEEL, 8)
solid(h, "fi.thread", N, 44.2, -71.0, z, 3.4, 0.8, 1.15, 0, "metalSheet", draw=threader)
def brake(m, w, d, t): m.box((-w / 2, -0.2, -t / 2 + 0.65), (w / 2, 0.25, -t / 2 + 0.9), "paint#2f5577@0.3"); m.box((-w / 2, -0.15, -t / 2 + 0.95), (w / 2, 0.15, t / 2), "paint#2f5577@0.3"); [m.box((x - 0.08, -d / 2, -t / 2), (x + 0.08, d / 2, -t / 2 + 0.7), CHAR, "z-") for x in (-w / 2 + 0.15, w / 2 - 0.15)]; m.quad((-w / 2 + 0.2, -d / 2 - 0.3, -t / 2 + 0.92), (w / 2 - 0.3, -d / 2 - 0.3, -t / 2 + 0.92), (w / 2 - 0.3, 0, -t / 2 + 0.93), (-w / 2 + 0.2, 0, -t / 2 + 0.93), ZINC, (0, 0, 1))
solid(h, "fi.brake", N, 52.6, -71.2, z, 2.8, 0.9, 1.35, 0, "metalSheet", draw=brake)
def ducts(m, w, d, t): [m.box((x, -d / 2 + 0.05 * i, -t / 2 + e), (x + 0.95, d / 2, -t / 2 + e + 0.5), ("seamMetal#a9b0b2@0.2", "seamMetal#9aa2a5@0.25")[i % 2]) or m.box((x + 0.05, -d / 2 + 0.05 * i - 0.004, -t / 2 + e + 0.05), (x + 0.9, -d / 2 + 0.05 * i, -t / 2 + e + 0.45), BLACK, "y+") for i, (x, e) in enumerate(((-1.5, 0), (-0.5, 0), (0.55, 0), (-1.0, 0.51), (0.05, 0.51)))]
solid(h, "fi.duct0", N, 57.4, -72.4, z, 3.0, 1.2, 1.02, 0, "metalSheet", draw=ducts)
CHINA = "paint#e6e4dc@0.05"
def toilets(m, w, d, t):
    for i in range(round(w / 0.6)):
        for j in range(round(d / 0.85)): x, y = -w / 2 + 0.3 + i * 0.6, -d / 2 + 0.42 + j * 0.85; m.lathe([(0.13, 0), (0.12, 0.2), (0.2, 0.38), (0.2, 0.41), (0.14, 0.41), (0.1, 0.3), (0, 0.27)], (x, y - 0.1, -t / 2), CHINA, 9); m.box((x - 0.2, y + 0.12, -t / 2 + 0.36), (x + 0.2, y + 0.3, t / 2), CHINA)
solid(h, "fi.wc", N, 62.6, -72.9, z, 4.2, 1.7, 0.78, 0, draw=toilets); m = on(62.6, -70.6); m.box((60.6, -71.75, z + 0.0), (61.6, -71.7, z + 0.3), "paint#e6dfcc@0.2"); small(m, "WHOSE?", (61.1, -71.695, z + 0.08), 0.16, MAROON, (-1, 0, 0), fit=0.9); small(m, "WHOSE?", (61.1, -71.755, z + 0.08), 0.16, MAROON, (1, 0, 0), fit=0.9)
rack(h, "fi.r0", E_, *sgn(E_, 68.75, -77.0), z, 0, 2.6, 0.55, 2.2, "parts", 21); rack(h, "fi.r1", E_, *sgn(E_, 68.75, -68.6), z, 0, 2.6, 0.55, 2.2, "parts", 22); solid(h, "fi.arm", N, 62.0, -85.0, z, 5.6, 0.85, 2.6, 0, "metalSheet", draw=arms); solid(h, "fi.arm2", N, 54.8, -85.0, z, 5.4, 0.85, 2.6, 0, "metalSheet", draw=arms)
for i, (x, y) in enumerate(((40.0, -75.0), (47.6, -78.0), (56.0, -79.0))): lab.workbench(h, f"fi.b{i}", N, x, y, x + 2.7, y + 0.95, z, 0, stuff=vice)
def radiators(m, w, d, t): [m.box((-w / 2 + 0.1 * (j % 2) + i * 0.11, -d / 2 + 0.05 + j * 0.24, -t / 2), (-w / 2 + 0.1 * (j % 2) + i * 0.11 + 0.08, -d / 2 + 0.2 + j * 0.24, t / 2), ("paint#d8d3c4@0.3", "rust#8a6a50@0.5", "paint#8d9490@0.3")[j % 3], "z-") for j in range(int(d / 0.24)) for i in range(int(w / 0.11) - 1)]
solid(h, "fi.rad", N, 41.6, -83.6, z, 1.3, 0.8, 0.75, 0, "metalSheet", draw=radiators)
def fountain_(m, w, d, t): [m.box((x - 0.22, -0.18, -t / 2), (x + 0.22, 0.18, t / 2), "seamMetal#a9b0b2@0.2", "z-") or m.box((x - 0.18, -0.14, t / 2), (x + 0.18, 0.1, t / 2 + 0.012), CHAR, "z-") for x in (-0.8, -0.27, 0.27, 0.8)]
solid(h, "fi.fount", N, 65.2, -81.0, z, 2.1, 0.45, 1.0, 0, "metalSheet", draw=fountain_)
# A cage for the copper in the back corner by the inner wall.
chain(h, "fi.c0", (36.5, -80.4, z), (43.0, -80.4, z), 2.7)
solid(h, "fi.cop", N, 38.6, -85.0, z, 3.6, 0.7, 1.1, 0, "metalSheet", draw=lambda m, w, d, t: [m.tube((-w / 2 + 0.1 * (i % 3), -d / 2 + 0.1 + (i % 6) * 0.1, -t / 2 + 0.06 + (i // 6) * 0.17), (w / 2 - 0.08 * (i % 4), -d / 2 + 0.1 + (i % 6) * 0.1, -t / 2 + 0.06 + (i // 6) * 0.17), 0.045, "steel#b0683e@0.15", 6) for i in range(36)])
s.ramp((SXM + 0.15 - 3.2, -69.2, FC + 0.005), (SXM - 0.15, -69.2, FD), 3.2, OLDC); s.steps((SXM - 0.15 - 1.0, -78.6, FC), (SXM - 0.15, -78.6, FD), 1.6, 4, OLDC)
board(on(37, -76), W_, *sgn(W_, SXM + 0.18, -75.4), z, 2.0, 1.1, ["LEAKS, OPEN", "LIBRARY 6TH FLOOR", "STADIUM, NORTH TAPS", "DRY POOL (IT IS NOT)", "MY OWN KITCHEN"], WHITE, BLACK, 0.12, 1.4)
# ---- Kitchen and foreman in the low room.
z = FC; on_ = lambda x, y: b.on(x, y, FC)
P("tr.a", (-11.6, -72.5), (-11.6, -66.2), z, 0.05, 0, [door(3.6, wide=1.15, panels="half")], looks=SK); P("tr.b", (-17.0, -66.2), (-11.5, -66.2), z, 0.05, 0, [door(1.2, wide=1.15), glass(3.6, 1.8, 0.9, 1.15)], looks=SK)
tables(on_, N, -8.4, -68.8, z, 2, 1, 0, 2.6, 1.8, 4, 2); vending(h, "tr.v0", W_, *sgn(W_, -11.1, -70.4), z, 0, "snack")
def kitchen(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.05), "paint#7d8a80@0.2", "z-"); m.box((-w / 2, -d / 2 - 0.03, t / 2 - 0.05), (w / 2, d / 2, t / 2), LAMINATE); m.box((-0.3, -0.18, t / 2), (0.3, 0.15, t / 2 + 0.01), STEEL, "z-"); m.box((0.6, -0.1, t / 2), (1.0, 0.2, t / 2 + 0.28), CHAR, "z-"); [m.lathe([(0.04, 0), (0.045, 0.1), (0, 0.1)], (-1.1 + 0.13 * i, 0.05, t / 2), c, 7) for i, c in enumerate((WHITE, MAROON, "paint#c9a02c@0.1", WHITE))]
solid(h, "tr.kit", S_, *sgn(S_, -8.8, -72.15), z, 3.0, 0.6, 0.92, 0, draw=kitchen); desk(h, "tr.desk", W_, *sgn(W_, -16.4, -69.2), z, 0, on=True, seed=17); cabinet(h, "tr.cab", N, -13.4, -66.55, z, 0, 2, 1.35, "paint#7d8a80@0.2")
def lock_(m, w, d, t): [m.box((-w / 2 + i * 0.32, -d / 2, -t / 2), (-w / 2 + i * 0.32 + 0.31, d / 2, t / 2), ("paint#6b2a2c@0.25", "paint#6f3032@0.3")[i % 2], "z-") or m.box((-w / 2 + i * 0.32 + 0.24, -d / 2 - 0.02, 0.0), (-w / 2 + i * 0.32 + 0.27, -d / 2, 0.12), STEEL) for i in range(round(w / 0.32))]
solid(h, "tr.lock", S_, *sgn(S_, -13.6, -65.85), z, 3.2, 0.5, 1.8, 0, "metalSheet", draw=lock_)
poster(on_(-5.5, -65), S_, *sgn(S_, -8.6, -72.44), z, ("WASH", "YOUR CUP"), ("THE MANAGEMENT", "IS NOT YOUR", "MOTHER"), 0.5, 0.7, low=1.5); board(on_(-17, -70), W_, *sgn(W_, -16.9, -71.4), z, 1.2, 0.9, ["STAFF", "ALL SENT HOME", "DEC 23"], "paint#26332e@0.1", CREAM, 0.12, 1.4)
# ---- Light: long tubes hung in the teeth.
for i, (x, y) in enumerate(((2.0, -65.2), (10.0, -65.2), (18.0, -65.2), (26.0, -65.2), (32.0, -65.2), (4.0, -72.2), (12.0, -73.4), (20.0, -73.4), (29.0, -72.6), (4.0, -79.6), (13.0, -79.6))): tube_lamp(h, x, y, EAVE - 0.1, "carpenters", candela=560, radius=8, light=i not in (1, 6, 8))
for i, (x, y) in enumerate(((40.6, -68.2), (48.6, -68.2), (56.6, -68.2), (64.6, -68.2), (44.6, -75.4), (54.6, -75.4), (64.0, -75.4), (47.4, -82.4), (58.0, -82.4))): tube_lamp(h, x, y, EAVE - 0.1, "fitters", candela=560, radius=8, light=i not in (2, 5))
for x in (23.8, 31.6): tube_lamp(h, x, -79.2, LOFT - 0.22, "carpenters", candela=420, radius=7)
for x, y in ((-8.6, -69.2), (-14.4, -69.4), (-11.0, -63.9)): b.lamp(x, y, 0.05, 1.2, 0.3, "kitchen", 480, 7)
