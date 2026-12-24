# The front block: the lobby with the old flywheel, offices, the control room over the hall, the laboratory, the water room below. Runs inside model.py.
def clear_wall(name, F, u0, u1, z0, z1, k, cols, rails=(1.05,), colour=IRONB, sup=None):
    """Clean glass between steel bars: one looks through it, so only the bars are drawn."""
    n = max(1, round((u1 - u0) / 3.6))
    for i in range(n):
        a, c = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n; p = kit.panel(f"{name}.{i}", "partition", "glass", (*F((a + c) / 2, 0), (z0 + z1) / 2), F.angle, 0, (c - a, z1 - z0, 0.08), k, supports=sup); m = p.mesh((0, 0, 0), True); j_ = max(1, round(cols * (c - a) / (u1 - u0)))
        for j in range(j_ + 1): u = a + (c - a) * j / j_; F.box(m, (max(a, u - 0.03), -0.04, z0), (min(c, u + 0.03), 0.04, z1), colour, "z- z+")
        for z in (0.0, *rails, z1 - z0 - 0.06): F.box(m, (a, -0.035, z0 + z), (c, 0.035, z0 + z + 0.06), colour, "x- x+")
        for u in (a + (c - a) * 0.3, a + (c - a) * 0.71): sheet(m, F, u, z0 + (z1 - z0) * 0.55, u + 0.5, z0 + (z1 - z0) * 0.55 + 0.016, 0.0, "paint#c9d3d2@0.1", -1)
AW = ALONG(28.42)
clear_wall("hallglass.w", AW, -7.0, -2.75, F1, F1 + 2.75, 1, 4); clear_wall("hallglass.e", AW, -0.85, 3.45, F1, F1 + 2.75, 1, 4); kit.slab("hallglass.sill", -7.02, 28.28, 3.47, 28.56, F1 + 0.004, 0.3, "steelColumn", 1, IRONB, IRONB, edge=IRONB, inside=True); kit.slab("hallglass.head", -7.02, 28.34, 3.47, 28.5, F2 - 0.3, 0.72, "steelColumn", 1, None, IRONB, edge=IRONB, kind="roof", supports="hallglass.w.0,hallglass.e.0")

# ---- The lobby. The wheel of the first steam engine stands before the door; three stripes on the floor lead into the plant.
WXC, WYC, WR = STREET, 36.6, 2.05; WZ = F1 + 0.42 + WR
def flywheel(m, w, d, t):
    R1, IR = WR, "paint#6e1f22@0.15"; GOLD = "steel#c6a75a@0.15"; n = 32
    for q in range(n):
        a0, a1 = q * math.tau / n, (q + 1) * math.tau / n; am = (a0 + a1) / 2; at = lambda a, r, y: (r * math.cos(a), y, r * math.sin(a)); r0, r1, y1 = R1 - 0.24, R1, 0.21
        m.face([at(a0, r1, -y1), at(a1, r1, -y1), at(a1, r1, y1), at(a0, r1, y1)], IR, (math.cos(am), 0, math.sin(am))); m.face([at(a0, r0, -y1), at(a1, r0, -y1), at(a1, r0, y1), at(a0, r0, y1)], IR, (-math.cos(am), 0, -math.sin(am)))
        for o in (-1, 1): m.face([at(a0, r0, o * y1), at(a1, r0, o * y1), at(a1, r1, o * y1), at(a0, r1, o * y1)], IR, (0, o, 0)); m.face([at(a0, r0 + 0.1, o * (y1 + 0.004)), at(a1, r0 + 0.1, o * (y1 + 0.004)), at(a1, r0 + 0.14, o * (y1 + 0.004)), at(a0, r0 + 0.14, o * (y1 + 0.004))], GOLD, (0, o, 0))
    for q in range(6): a = 0.3 + q * math.tau / 6; m.beam((0.24 * math.cos(a), 0, 0.24 * math.sin(a)), ((R1 - 0.22) * math.cos(a), 0, (R1 - 0.22) * math.sin(a)), 0.2, 0.13, IR, up=(0, 1, 0), caps=False)
    m.tube((0, -0.3, 0), (0, 0.3, 0), 0.34, IR, 18); m.tube((0, -0.95, 0), (0, 0.95, 0), 0.13, STEELY, 14); [m.tube((0, o * 0.31, 0), (0, o * 0.33, 0), 0.24, GOLD, 16) for o in (-1, 1)]
    for o in (-1, 1): y = o * 0.72; m.face([(-0.5, y - 0.12, -WR), (0.5, y - 0.12, -WR), (0.2, y - 0.12, 0.05), (-0.2, y - 0.12, 0.05)], IRONB, (0, -1, 0)); m.face([(-0.5, y + 0.12, -WR), (0.5, y + 0.12, -WR), (0.2, y + 0.12, 0.05), (-0.2, y + 0.12, 0.05)], IRONB, (0, 1, 0)); [m.quad((e * 0.5, y - 0.12, -WR), (e * 0.5, y + 0.12, -WR), (e * 0.2, y + 0.12, 0.05), (e * 0.2, y - 0.12, 0.05), IRONB, (e, 0, 0.3)) for e in (-1, 1)]; m.tube((-0.0, y - 0.14, 0), (0, y + 0.14, 0), 0.24, IRONB, 14)
wheel_ = kit.panel("flywheel.base", "parapet", "brick", (WXC, WYC, F1 + 0.21), 0, 0, (2.7, 0.42, 2.0), 1); m = wheel_.mesh((WXC, WYC, F1), True); m.box((-1.35, -1.0, 0), (1.35, 1.0, 0.36), "brickRed#8a4f3c@0.25", "z-"); m.box((-1.4, -1.05, 0.36), (1.4, 1.05, 0.42), BAND); m.box((-0.55, 1.0, 0.08), (0.55, 1.03, 0.31), "steel#c6a75a@0.15", "y-"); small(m, "THE FIRST ENGINE", (0, 1.035, 0.21), 0.065, IRON, (-1, 0, 0), fit=1.0); small(m, "1909 - 1951", (0, 1.035, 0.11), 0.06, IRON, (-1, 0, 0), fit=1.0)
p = kit.panel("flywheel", "parapet", "steelColumn", (WXC, WYC, WZ), 0, 0, (2 * WR, 2 * WR, 0.44), 1, supports="flywheel.base"); flywheel(p.mesh((WXC, WYC, WZ), True), 0, 0, 0)
def stripe(c_, pts, w=0.16):
    for a, e in zip(pts, pts[1:]):
        n = max(1, round(math.dist(a, e) / 3)); l = math.dist(a, e); d = ((e[0] - a[0]) / l, (e[1] - a[1]) / l); o = (-d[1] * w / 2, d[0] * w / 2)
        for i in range(n): q0, q1 = [(a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t) for t in (i / n, (i + 1) / n)]; q0, q1 = (q0[0] - d[0] * w / 2 * (i == 0), q0[1] - d[1] * w / 2 * (i == 0)), (q1[0] + d[0] * w / 2 * (i == n - 1), q1[1] + d[1] * w / 2 * (i == n - 1)); b.on((q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2, F1).face([(q0[0] + o[0], q0[1] + o[1], F1 + 0.005), (q1[0] + o[0], q1[1] + o[1], F1 + 0.005), (q1[0] - o[0], q1[1] - o[1], F1 + 0.005), (q0[0] - o[0], q0[1] - o[1], F1 + 0.005)], c_, (0, 0, 1))
for i, c_ in enumerate((ORANGE, GREEN, BLUE)): e = (i - 1) * 0.26; stripe(c_, [(STREET + e, 41.0), (STREET + e, 39.3 - e), (-4.4 + e, 39.3 - e), (-4.4 + e, 32.2 + e), (STREET + e, 32.2 + e), (STREET + e, 28.6)])
b.on(STREET, 40.5, F1).face([(STREET - 1.4, 40.05, F1 + 0.003), (STREET + 1.4, 40.05, F1 + 0.003), (STREET + 1.4, 41.05, F1 + 0.003), (STREET - 1.4, 41.05, F1 + 0.003)], "carpet#3a3d3c@0.4", (0, 0, 1))  # the mat; the stripes lie over it
Fw, Fe, Fd = wall("x-", -7.02, 36.0), wall("x+", 3.45, 36.0), wall("y+", 41.12, -5.0)
f.desk(Frame(1.7, 38.6, -math.pi / 2), 0, 0, 1, w=2.2, seed=3, on=True); m = b.on(1.7, 38.6, F1)
for y in (35.4, 37.1): f.bench(Fw, y - 36.0, -0.45, 1, 1.5, "canvas#5a1f22@0.2")
# Pipes climb the west wall and end in dials, one for every group of halls that the plant keeps warm.
m = b.on(-6.6, 35.0, F1); NAMES_ = ("OLD MAIN", "ELLIOTT", "JACKSON", "ALKEK", "ENCINO", "QUAD")
for i, (n_, z) in enumerate(zip(NAMES_, (3.3, 4.6, 5.8, 5.2, 4.0, 2.8))):
    x, y = -6.93, 33.75 + i * 1.12 + (0.5 if i > 4 else 0); y = [33.7, 34.75, 35.8, 36.85, 37.9, 38.3][i] if i < 5 else 40.35; c_ = (ORANGE, GREEN, ORANGE, GREEN, ORANGE, GREEN)[i]; run(m, [(x, y, F1 + 0.05), (x, y, F1 + z)], 0.055, c_, 8, False); q = [(x + 0.03, y + 0.3 * math.cos(t * math.tau / 20), F1 + z + 0.3 * math.sin(t * math.tau / 20)) for t in range(20)]; m.tube((x - 0.09, y, F1 + z), (x + 0.028, y, F1 + z), 0.34, IRONB, 20); m.face(q, "paint#f2ead2@0.05!0.35", (1, 0, 0)); a = 2.2 - 0.55 * i; m.beam((x + 0.035, y, F1 + z), (x + 0.035, y + 0.22 * math.cos(a), F1 + z + 0.22 * math.sin(a)), 0.018, 0.004, RED); small(m, n_, (x + 0.034, y, F1 + z - 0.17), 0.075, IRON, (0, 1, 0), fit=0.4)
# A tree of copper pipe, hung with small lamps.
def pipe_tree(m, w, d, t):
    COP = "steel#b87446@0.2"; b0 = -t / 2; m.lathe([(0.0, 0.0), (0.3, 0.0), (0.3, 0.06), (0.05, 0.1)], (0, 0, b0), IRONB, 14); m.tube((0, 0, b0), (0, 0, t / 2 - 0.1), 0.03, COP, 8); r = random.Random(12)
    for i in range(8):
        z, l = b0 + 0.45 + i * 0.19, 0.62 - i * 0.07
        for q in range(4): a = i * 0.7 + q * math.pi / 2; e = (l * math.cos(a), l * math.sin(a), z + 0.12); m.tube((0, 0, z), e, 0.014, COP, 5, caps=False); m.lathe([(0, -0.03), (0.032, 0), (0, 0.035)], e, r.choice(("paint#ffcf7a@0!1.3", "paint#ff6b4a@0!1.1", "paint#7fd0a0@0!0.9")), 6)
    m.lathe([(0.0, -0.02), (0.09, 0.04), (0.0, 0.14)], (0, 0, t / 2 - 0.12), "paint#ffe2a0@0!1.4", 5)
f.thing("tree", Frame(2.7, 40.4), 0, 0, 1, 0.9, 0.9, 2.2, pipe_tree, build="steelColumn"); f.notice(Fe, -1.9, 1, "NO LOST", ("TIME FOR", "212 DAYS")); f.cork(Fe, 3.9, 1, 1.3, 1.0, 4); f.clock(Fe, 2.9, 1, 2.75)
f.notice(wall("y-", 28.5, 5.0), 0, 1, "HARD HATS", ("BEYOND", "THIS DOOR")); f.plant(-6.5, 32.6, 1, 1.4, 0.2, 3); f.plant(3.0, 29.2, 1, 1.5, 0.2, 5)
f.bin(Frame(-6.4, 29.6), 0, 0, 1)
def case_(m, w, d, t):  # a glass case with old gauges and wrenches
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + 0.8), OAK, "z-"); [m.box((x - 0.02, y - 0.02, -t / 2 + 0.8), (x + 0.02, y + 0.02, t / 2), IRONB, "z-") for x in (-w / 2 + 0.02, w / 2 - 0.02) for y in (-d / 2 + 0.02, d / 2 - 0.02)]; m.box((-w / 2, -d / 2, t / 2 - 0.03), (w / 2, d / 2, t / 2), IRONB)
    for i, x in enumerate((-0.6, -0.2, 0.25, 0.65)): m.tube((x, 0.0, -t / 2 + 0.98), (x, -0.07, -t / 2 + 0.98), 0.14, "steel#c6a75a@0.15", 14); m.tube((x, -0.07, -t / 2 + 0.98), (x, -0.075, -t / 2 + 0.98), 0.115, "paint#efeadb@0.1", 14); m.beam((x, -0.08, -t / 2 + 0.98), (x + 0.07 * math.cos(i), -0.08, -t / 2 + 0.98 + 0.08), 0.012, 0.003, RED)
f.thing("case", Fe, -0.45, -0.34, 1, 1.7, 0.6, 1.35, case_)
grail("rl.gal", (-7.02, 34.93), (3.45, 34.93), F2, 2, None, IRONB)

# ---- Offices round it: the drawing office, the chief's room in the tower, a classroom, washrooms.
def drafting(m, w, d, t): m.quad((-w / 2, -d / 2, t / 2 - 0.42), (w / 2, -d / 2, t / 2 - 0.42), (w / 2, d / 2, t / 2), (-w / 2, d / 2, t / 2), OAK, (0, -0.4, 1)); m.quad((-w / 2, -d / 2, t / 2 - 0.45), (w / 2, -d / 2, t / 2 - 0.45), (w / 2, d / 2, t / 2 - 0.03), (-w / 2, d / 2, t / 2 - 0.03), DARKOAK, (0, 0.4, -1)); k_ = 0.42 / d; at = lambda x, y, e=0.004: (x, y, t / 2 - 0.42 + (y + d / 2) * k_ + e); m.quad(at(-0.5, -0.3), at(0.45, -0.3), at(0.45, 0.32), at(-0.5, 0.32), "paint#c8d8de@0.1", (0, -0.4, 1)); [m.beam(at(-0.4, y, 0.006), at(0.35, y, 0.006), 0.012, 0.003, "paint#35527a@0.1") for y in (-0.2, 0.0, 0.2)]; m.beam(at(-0.75, -0.34, 0.015), at(0.75, -0.34, 0.015), 0.05, 0.02, OAK); [m.box((x - 0.03, -0.05, -t / 2), (x + 0.03, 0.05, t / 2 - 0.25), IRONB, "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1)]
for i, (x, y) in enumerate(((-17.2, 31.0), (-14.6, 31.0), (-12.0, 31.0))): f.thing("drafting", Frame(x, y, 0.0), 0, 0, 1, 1.6, 0.95, 1.12, drafting); f.swivel(Frame(x, y - 0.85), 0, 0, 1, 0.3 * i)
def chest(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#7a7464@0.2", "z-"); [m.box((-w / 2 + 0.03, -d / 2 - 0.012, -t / 2 + 0.08 + i * 0.12), (w / 2 - 0.03, -d / 2, -t / 2 + 0.18 + i * 0.12), "paint#8b8574@0.2", "y+") for i in range(int((t - 0.1) / 0.12))]; [m.box((x - 0.05, -d / 2 - 0.02, -t / 2 + 0.12 + i * 0.12), (x + 0.05, -d / 2 - 0.012, -t / 2 + 0.14 + i * 0.12), STEELY, "y+") for i in range(int((t - 0.1) / 0.12)) for x in (-0.35, 0.35)]
f.thing("planchest", Frame(-13.8, 34.0, 0), 0, 0, 1, 1.4, 1.0, 0.95, chest); f.thing("planchest", Frame(-12.3, 34.0, 0), 0, 0, 1, 1.4, 1.0, 0.95, chest); m = b.on(-13, 34, F1); [m.tube((-14.2 + i * 0.12, 33.75, F1 + 0.99), (-14.2 + i * 0.12, 34.4, F1 + 0.99), 0.035, "paint#e6e0cf@0.1", 7) for i in range(4)]; m.quad((-12.9, 33.7, F1 + 0.955), (-11.8, 33.65, F1 + 0.955), (-11.75, 34.35, F1 + 0.955), (-12.85, 34.4, F1 + 0.955), "paint#c8d8de@0.1", (0, 0, 1))
f.cork(wall("y+", 35.82, -17.0), 0, 1, 2.0, 1.1, 7); f.cabinet(wall("x-", -19.27, 34.5), 0, 1, 3); f.books(wall("y+", 35.82, -9.4), 0, 1, 2.2, 2.0, 4); f.notice(wall("y-", 28.54, -11.6), 0, 1, "ONE LINE", ("ONE CALL", "BEFORE", "YOU DIG")); f.desk(Frame(-9.0, 33.2, math.pi / 2), 0, 0, 1, seed=8); f.bin(Frame(-15.9, 30.6), 0, 0, 1)
f.desk(Frame(-12.0, 40.8, math.pi), 0, 0, 1, w=1.9, seed=11, on=False); f.books(wall("x-", -16.16, 42.4), 0, 1, 2.2, 2.0, 9); f.sofa(wall("y-", 35.98, -10.0), 0, -0.45, 1, 1.9, "canvas#5a3b2e@0.2"); f.chair(Frame(-13.2, 38.7), 0, 0, 1, 0.3); f.chair(Frame(-10.9, 38.8), 0, 0, 1, -0.3); f.cabinet(wall("x-", -19.27, 38.6), 0, 1, 3); f.plant(-8.1, 43.3, 1, 1.4, 0.2, 7); f.notice(wall("x+", -7.22, 36.9), 0, 1, "1909", ("ONE BOILER", "FOUR MEN", "SIX HOUSES")); f.thing("safe", Frame(-18.8, 40.6, -math.pi / 2), 0, 0, 1, 0.8, 0.7, 1.2, lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#3c4a3f@0.2", "z-"), m.tube((0, -d / 2 - 0.05, 0.1), (0, -d / 2, 0.1), 0.09, STEELY, 12), m.beam((0.18, -d / 2 - 0.03, -0.02), (0.18, -d / 2 - 0.03, 0.2), 0.03, 0.03, STEELY)), build="metalDoor")
Fc = wall("x+", 9.43, 31.0); f.board(Fc, 1, 1.5); m = b.on(6.4, 30.8, F1)
for i in range(2):
    for j in range(2): f.thing("table", Frame(6.9 - i * 1.7, 29.9 + j * 1.75, math.pi / 2), 0, 0, 1, 1.4, 0.62, 0.74, plain_table(LAMINATE, IRON)); f.chair(Frame(6.2 - i * 1.7, 29.9 + j * 1.75, -math.pi / 2), 0, 0, 1, 0.1 * (i - j))
f.thing("cutvalve", Frame(8.9, 29.1), 0, 0, 1, 0.6, 0.6, 1.25, lambda m, w, d, t: (m.box((-0.28, -0.28, -t / 2), (0.28, 0.28, 0.1), OAK, "z-"), m.tube((-0.26, 0, 0.3), (0.26, 0, 0.3), 0.13, RED, 14), m.lathe([(0.1, 0.0), (0.12, 0.12), (0.05, 0.18), (0.05, 0.26)], (0, 0, 0.3), RED, 12), wheel(m, (0, 0, 0.6), (0, 0, -1), 0.15)))
stalls(h, "wc.stall", wall("y+", 41.12, 4.82), -1.08, 1.08, 0, F1, 1, ajar_=0); sinks(h, "wc.sink", wall("x-", 3.65, 36.9), -0.8, 0.8, 0, F1, 1)

# ---- The control room, hung over the hall: a wall of dials twelve metres long, three desks before it, the windows behind.
BY_ = 26.9; BS = ALONG(BY_)
for i, (a, c) in enumerate(((-12.2, -8.26), (-8.26, -4.33), (-4.33, -0.39), (-0.39, 3.55))):
    p = kit.panel(f"bay.sill{i}", "partition", "metalSheet", ((a + c) / 2, BY_, F2 + 0.46), 0, 0, (c - a, 0.92, 0.12), 2); m = p.mesh((0, 0, 0), True); m.box((a, BY_ - 0.06, F2 - 0.3), (c, BY_ + 0.06, F2 + 0.92), "paint#9aa79c@0.25", "x- x+"); m.box((a, BY_ - 0.1, F2 + 0.92), (c, BY_ + 0.16, F2 + 0.96), OAK, "x- x+")
for p in kit.panels:
    if p.name.startswith("f2.bay"):
        m = p.mesh((0, 0, 0), True); w_ = p.props["size"][0] / 2; x0, x1 = p.center[0] - w_, p.center[0] + w_; m.quad((x0, 26.8, F2 - 0.3), (x1, 26.8, F2 - 0.3), (x1, 26.8, F2), (x0, 26.8, F2), HALLW, (0, -1, 0)); [m.quad((x, 26.8, F2 - 0.3), (x, 28.42, F2 - 0.3), (x, 28.42, F2), (x, 26.8, F2), HALLW, (o, 0, 0)) for x, o in ((x0, -1), (x1, 1)) if abs(x - (-12.3 if o < 0 else 3.65)) < 0.05]
clear_wall("bay.glass", BS, -12.2, 3.55, F2 + 0.96, RF - 0.25, 2, 10, (1.5,)); PANELG = "paint#7d9a8b@0.2"; DIALW = 33.2
def dial(m, F, u, v, z, r, a, face="paint#f2ead2@0.05!0.12"):
    ring_ = lambda q_, o: [F(u + q_ * math.cos(t * math.tau / 14), v - o, z + q_ * math.sin(t * math.tau / 14)) for t in range(14)]; m.face(ring_(r, 0.012), IRONB, F.way(0, -1)); m.face(ring_(r * 0.86, 0.015), face, F.way(0, -1)); e = (math.cos(a), math.sin(a)); n = (-e[1] * 0.09 * r, e[0] * 0.09 * r); m.face([F(u - e[0] * r * 0.2 + n[0], v - 0.018, z - e[1] * r * 0.2 + n[1]), F(u - e[0] * r * 0.2 - n[0], v - 0.018, z - e[1] * r * 0.2 - n[1]), F(u + e[0] * r * 0.76, v - 0.018, z + e[1] * r * 0.76)], RED if r > 0.15 else IRON, F.way(0, -1))
    for t in range(5): c = 3.9 - t * 1.15; m.face([F(u + q_ * r * math.cos(c + o), v - 0.017, z + q_ * r * math.sin(c + o)) for q_, o in ((0.62, -0.05), (0.8, -0.04), (0.8, 0.04), (0.62, 0.05))], IRON, F.way(0, -1))
D0, D1 = -10.55, 1.95; NS = 7; rr = random.Random(1909); FD = ALONG(DIALW)
for i in range(NS):
    a, c = D0 + (D1 - D0) * i / NS, D0 + (D1 - D0) * (i + 1) / NS; mid = (a + c) / 2; F_ = Frame(mid, DIALW - 0.36, 0.0); high = 2.75
    def draw(m, w, d, t, i=i):
        z0 = -t / 2; v = -d / 2; G = Frame(0, 0, 0); m.box((-w / 2 + 0.01, v, z0), (w / 2 - 0.01, d / 2, t / 2), PANELG, "z- y+"); m.box((-w / 2 + 0.01, v - 0.32, z0 + 0.78), (w / 2 - 0.01, v, z0 + 0.9), "paint#6b877a@0.2"); m.box((-w / 2 + 0.04, v - 0.02, z0), (w / 2 - 0.04, v, z0 + 0.1), IRONB, "y+")
        for x in (-0.45, 0.45): dial(m, G, x, v, z0 + 2.1, 0.23, rr.uniform(-0.4, 3.4))
        for x in (-0.66, -0.22, 0.22, 0.66): dial(m, G, x, v, z0 + 1.62, 0.13, rr.uniform(-0.4, 3.4))
        for x in ((-0.6, 0.6) if i % 2 else (0.0,)): m.box((x - 0.17, v - 0.03, z0 + 1.06), (x + 0.17, v, z0 + 1.42), IRONB, "y+"); m.quad((x - 0.13, v - 0.032, z0 + 1.1), (x + 0.13, v - 0.032, z0 + 1.1), (x + 0.13, v - 0.032, z0 + 1.38), (x - 0.13, v - 0.032, z0 + 1.38), "paint#efe6cf@0.1", (0, -1, 0)); [m.beam((x - 0.12 + q * 0.06, v - 0.034, z0 + 1.2 + rr.uniform(0, 0.1)), (x - 0.06 + q * 0.06, v - 0.034, z0 + 1.2 + rr.uniform(0, 0.1)), 0.008, 0.002, RED) for q in range(4)]
        for q in range(8): x = -0.7 + q * 0.2; m.box((x - 0.02, v - 0.02, z0 + 2.42), (x + 0.02, v, z0 + 2.46), rr.choice(("paint#4fd06a@0!0.9", "paint#ff5a3a@0!0.8", "paint#d9b23a@0.2", "paint#4a3a34@0.2", "paint#4a3a34@0.2")), "y+")
        for q in range(6): x = -0.62 + q * 0.25; m.tube((x, v - 0.16, z0 + 0.9), (x, v - 0.16, z0 + 0.96), 0.035, rr.choice((IRON, RED, IRON, "paint#d8d6cc@0.1")), 7)
        m.box((-0.42, v - 0.012, z0 + 2.52), (0.42, v, z0 + 2.66), CREAM, "y+"); small(m, ("BOILER 1", "BOILER 2", "BOILER 3", "STEAM", "CHILLERS", "TOWERS", "POWER")[i], (0, v - 0.014, z0 + 2.555), 0.075, IRON, (1, 0, 0), fit=0.75)
    solid(h, f"dials{i}", F_, 0, 0, F2, c - a, 0.5, high, 2, build="metalSheet", draw=draw)
for i, x in enumerate((-8.4, -4.3, -0.2)):
    def console(m, w, d, t, i=i):
        z0 = -t / 2; m.box((-w / 2, -d / 2 + 0.25, z0), (w / 2, d / 2, t / 2 - 0.12), "paint#8d9694@0.25", "z-"); m.quad((-w / 2, -d / 2, t / 2 - 0.3), (w / 2, -d / 2, t / 2 - 0.3), (w / 2, d / 2, t / 2), (-w / 2, d / 2, t / 2), "paint#3f4a4c@0.2", (0, -0.3, 1)); m.box((-w / 2, -d / 2, t / 2 - 0.36), (w / 2, d / 2, t / 2 - 0.3), "paint#8d9694@0.25", "z+"); k_ = 0.3 / d
        for q in range(18): u, y = -w / 2 + 0.2 + q % 9 * (w - 0.4) / 8, (-0.22, 0.05)[q // 9]; z = t / 2 - 0.3 + (y + d / 2) * k_; m.box((u - 0.035, y, z), (u + 0.035, y + 0.05, z + 0.03), rr.choice(("paint#4fd06a@0!0.7", "paint#ff5a3a@0!0.6", "paint#d9b23a@0.2", "paint#d8d6cc@0.1", "paint#d8d6cc@0.1")))
    f.thing("console", Frame(x, 30.4, 0.0), 0, 0, 2, 2.9, 0.85, 1.0, console); [f.swivel(Frame(x + e, 29.55, 0.0), 0, 0, 2, 0.3 - i * 0.35) for e in ((-0.6, 0.7) if i == 1 else (0.1,))]
f.thing("logdesk", Frame(-11.2, 28.2, math.pi / 2), 0, 0, 2, 1.7, 0.75, 0.76, wood_desk); m = b.on(-11.2, 28.2, F2); [m.box((-11.4 + q * 0.0, 27.6 + q * 0.36, F2 + 0.76), (-11.1, 27.85 + q * 0.36, F2 + 0.8), (MAROON, "paint#3b5548@0.15", CREAM)[q]) for q in range(3)]; f.chair(Frame(-10.3, 28.2, -math.pi / 2), 0, 0, 2); f.clock(wall("x-", -12.12, 29.3), 0, 2, 2.6); f.notice(wall("x-", -12.12, 30.2), 0, 2, "THE SHIFT", ("WHO LEAVES", "WRITES IT DOWN")); f.cork(wall("x+", 3.47, 29.0), 0, 2, 1.6, 1.0, 9)
# Somebody never went home: a camp bed by the glass, a kettle, a string of lamps.
f.thing("cotstay", Frame(1.9, 27.75, 0), 0, 0, 2, 2.0, 0.8, 0.42, lambda m, w, d, t: (m.box((-w / 2, -d / 2, t / 2 - 0.1), (w / 2, d / 2, t / 2 - 0.02), NAVY), m.box((-w / 2 + 0.05, -d / 2 + 0.05, t / 2 - 0.02), (w / 2 - 0.55, d / 2 - 0.04, t / 2 + 0.06), "canvas#7b2f35@0.2"), m.box((w / 2 - 0.48, -0.24, t / 2 - 0.02), (w / 2 - 0.08, 0.24, t / 2 + 0.09), CREAM), [m.beam((x, -d / 2 + 0.05, -t / 2), (x, d / 2 - 0.05, t / 2 - 0.1), 0.03, 0.03, STEELY) for x in (-0.8, 0, 0.8)]), build="woodFloor")
f.thing("kettle", Frame(-0.5, 27.4, math.pi), 0, 0, 2, 1.1, 0.5, 0.9, pantry(None, "paint#8d9694@0.25", ("coffee", "kettle"))); m = b.above(-4, 27.1, F2)
for i in range(26): x0, x1 = -11.8 + i * 0.58, -11.8 + (i + 1) * 0.58; z = lambda x: RF - 0.42 - 0.16 * math.sin(((x + 11.8) / 2.9 % 1) * math.pi); m.beam((x0, 27.02, z(x0)), (x1, 27.02, z(x1)), 0.008, 0.008, IRON, caps=False); m.lathe([(0.0, -0.05), (0.022, -0.03), (0.0, 0.0)], (x0, 27.02, z(x0)), "paint#ffd38a@0!1.6", 5)

# ---- Upstairs in the tower the laboratory for the water; the archive; the crew's kitchen; the room of the computers.
def labbench(seed):
    def draw(m, w, d, t):
        r = random.Random(seed); m.box((-w / 2, -d / 2 + 0.04, -t / 2 + 0.08), (w / 2, d / 2 - 0.04, t / 2 - 0.05), "paint#b9b8aa@0.15", "z-"); m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), "granite#2f3230@0.1"); n = round(w / 0.6); [m.box((-w / 2 + (i + 0.08) * w / n, o * d / 2 - (0.0 if o > 0 else -0.02) - 0.04 * (o > 0), -t / 2 + 0.14), (-w / 2 + (i + 0.92) * w / n, o * d / 2 - 0.02 * (o > 0), t / 2 - 0.1), "paint#a7ab9c@0.15", "z- z+") for i in range(n) for o in (-1, 1)]
        for i in range(int(w / 0.34)):
            x, y = -w / 2 + 0.2 + i * 0.34, r.uniform(-0.2, 0.2); k_ = r.random(); c_ = r.choice(("paint#9fc4c2@0.05", "paint#d8b25a@0.05", "paint#c9d6d0@0.05", "paint#b46a4a@0.05"))
            if k_ < 0.4: m.lathe([(0.07, 0), (0.07, 0.05), (0.02, 0.13), (0.025, 0.18)], (x, y, t / 2), c_, 8)
            elif k_ < 0.7: m.lathe([(0.04, 0), (0.04, 0.17), (0.02, 0.2), (0.0, 0.2)], (x, y, t / 2), c_, 8)
            elif k_ < 0.85: m.box((x - 0.12, y - 0.1, t / 2), (x + 0.12, y + 0.12, t / 2 + 0.22), "paint#d6d5cb@0.1", "z-")
    return draw
f.thing("lab", Frame(-11.9, 40.2, 0), 0, 0, 2, 4.2, 1.1, 0.92, labbench(4), build="woodDoor"); f.thing("lab", wall("y+", 43.85, -12.0), 0, -0.36, 2, 6.6, 0.68, 0.92, labbench(5), build="woodDoor"); f.thing("hood", wall("x-", -16.16, 42.3), 0, -0.42, 2, 1.5, 0.8, 2.3, lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + 0.9), "paint#b9b8aa@0.15", "z-"), m.box((-w / 2, -d / 2, t / 2 - 0.5), (w / 2, d / 2, t / 2), "paint#d6d5cb@0.1"), [m.box((e, -d / 2, -t / 2 + 0.9), (e + 0.05, d / 2, t / 2 - 0.5), "paint#d6d5cb@0.1", "z- z+") for e in (-w / 2, w / 2 - 0.05)], m.box((-w / 2, d / 2 - 0.04, -t / 2 + 0.9), (w / 2, d / 2, t / 2 - 0.5), "paint#c9c8bc@0.1", "z- z+"), m.lathe([(0.09, 0), (0.09, 0.07), (0.03, 0.2)], (0.2, 0, -t / 2 + 0.9), "paint#d8b25a@0.05", 10)))
sinks(h, "lab.sink", wall("x+", -7.55, 42.4), -0.7, 0.7, 0, F2, 2); f.notice(wall("x+", -7.22, 38.0), 0, 2, "HARDNESS", ("OVER 2", "CALL THE", "CHIEF")); f.cork(wall("y-", 35.98, -12.4), 0, 2, 1.8, 1.0, 13); f.cabinet(wall("x-", -19.27, 38.6), 0, 2, 3); f.swivel(Frame(-13.0, 39.2), 0, 0, 2, 0.4); f.swivel(Frame(-10.6, 41.3), 0, 0, 2, 3.0)
for i, y in enumerate((29.6, 31.4)): f.thing("archive", Frame(-15.9, y, 0), 0, 0, 2, 5.2, 0.6, 2.1, shelving(31 + i), build="metalSheet")
f.books(wall("x-", -19.27, 31.2), 0, 2, 2.4, 2.1, 17); f.thing("archive", wall("y-", 28.54, -15.0), 0, -0.3, 2, 2.6, 0.5, 2.1, shelving(37), build="metalSheet"); f.notice(wall("y+", 35.82, -12.6), 0, 2, "DRAWINGS", ("1909 TO 1988", "SIGN FOR THEM"))
f.thing("kitchen", wall("y-", 28.54, 6.6), 0, -0.32, 2, 3.2, 0.6, 0.92, pantry(0.3, "paint#6f8579@0.15", ("coffee", "kettle", "microwave", "plates"))); f.thing("fridge", wall("x+", 9.43, 29.0), 0, -0.38, 2, 0.8, 0.75, 1.85, fridge); f.round(6.4, 31.4, 2, 0.6, 4, LAMINATE); f.sofa(wall("x+", 9.43, 31.6), 0, -0.45, 2, 1.9, "canvas#3f5563@0.25"); f.notice(wall("y+", 33.32, 5.0), 0, 2, "WHOSE", ("LUNCH IS THIS", "SINCE MAY")); f.bin(Frame(9.0, 30.1), 0, 0, 2)
for i, y in enumerate((36.9, 38.2, 39.5)): thing(f"rack{i}", 5.3, y, 1.1, 0.8, 2.1, cabinets(2, "paint#2f3335@0.2"), math.pi / 2 * 1, F2, 2, build="metalSheet")
f.desk(Frame(4.75, 40.7, 0.0), 0, 0, 2, w=1.2, seed=21, on=True)

# ---- Below them the water room, on the plant floor: softeners, tanks, salt, and the big blue main where the town's water comes in.
for i, (x, y) in enumerate(((-13.0, 34.6), (-7.0, 34.6), (-1.2, 34.6))): column(h, f"wr.col{i}", x, y, P0, F1 - 0.3, 0, 0.2, HALLW, square=True)
for i in range(4): thing(f"soft{i}", -14.8 + i * 1.9, 39.9, 1.3, 1.3, 2.9, vessel("paint#c9c7bb@0.25" if i != 2 else "paint#8fa9b5@0.25", 0.6))
def tote(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + 0.14), "planks#8b734b@0.4", "z-"); m.box((-w / 2 + 0.05, -d / 2 + 0.05, -t / 2 + 0.16), (w / 2 - 0.05, d / 2 - 0.05, t / 2 - 0.06), "paint#dfe0d6@0.2"); [m.box((x - 0.012, o * d / 2 - 0.012, -t / 2 + 0.14), (x + 0.012, o * d / 2 + 0.012, t / 2), GALVA, "z- z+") for o in (-1, 1) for x in [-w / 2 + j * w / 4 for j in range(5)]]; [m.box((-w / 2, o * d / 2 - 0.013, z - 0.012), (w / 2, o * d / 2 + 0.013, z + 0.012), GALVA) for o in (-1, 1) for z in (-0.1, 0.25, t / 2)]; m.lathe([(0.1, 0), (0.1, 0.04), (0, 0.05)], (0, 0, t / 2 - 0.06), RED, 10); m.box((-0.2, -d / 2 - 0.016, -0.05), (0.2, -d / 2 - 0.012, 0.3), YELLOW, "y+"); small(m, "ACID", (0, -d / 2 - 0.018, 0.08), 0.1, IRON, (1, 0, 0), fit=0.36)
for i, (x, y) in enumerate(((-18.4, 30.2), (-18.4, 31.7), (-18.4, 33.2))): thing(f"tote{i}", x, y, 1.2, 1.0, 1.25, tote, math.pi / 2)
def brine(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.12), "block#b9b5a8@0.4", "z- z+"); m.box((-w / 2, -d / 2, t / 2 - 0.12), (w / 2, d / 2, t / 2), CONC); m.lathe([(1.15, 0), (0.8, 0.28), (0.3, 0.52), (0, 0.56)], (0.1, 0, t / 2 - 0.02), "paint#ecebe4@0.35", 14)
thing("brine", -4.6, 38.9, 2.9, 2.5, 0.95, brine)
def saltbags(m, w, d, t):
    r = random.Random(4)
    for i in range(5):
        for j in range(2): x, z = (j - 0.5) * 0.62 + r.uniform(-0.03, 0.03), -t / 2 + 0.14 + i * 0.16; m.box((x - 0.3, -d / 2 + 0.05, z), (x + 0.3, d / 2 - 0.05, z + 0.15), ("paint#d8dcd6@0.2", "paint#b9cbd6@0.2")[(i + j) % 2])
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + 0.13), "planks#8b734b@0.4", "z-")
for i, (x, y) in enumerate(((-1.9, 40.3), (-1.9, 38.8))): thing(f"salt{i}", x, y, 1.3, 1.0, 0.98, saltbags, 0.05 * i, build="woodFloor")
m = b.above(-9, 34, P0); [run(b.above((a + c) / 2, 31.4, P0), [(a, 31.4, 1.62), (c, 31.4, 1.62)], 0.16, BLUE, 12, True) for a, c in ((-19.2, -13.2), (-13.2, -7.2), (-7.2, -1.2), (-1.2, 5.9))]; [run(b.above(x, 38, P0), [(x, 31.4, 1.62), (x, 39.9, 1.62)], 0.09, BLUE, 10) for x in (-14.8, -9.1)]; small(b.above(-9.5, 31.4, P0), "TOWN WATER", (-9.8, 31.23, 1.56), 0.14, CREAM, (1, 0, 0), fit=1.4)
m = b.on(-3.0, 31.4, P0); m.tube((-3.0, 31.4, P0), (-3.0, 31.4, 1.6), 0.12, BLUE, 12); m.tube((-3.0, 31.1, 0.2), (-3.0, 31.7, 0.2), 0.24, BLUE, 14); wheel(m, (-3.0, 31.0, 0.2), (0, 1, 0), 0.24); gauge(m, (-3.0, 31.05, 0.9), (0, -1, 0), 0.12)
thing("doser", -11.0, 29.0, 2.2, 0.7, 1.5, lambda m, w, d, t: (m.box((-w / 2, d / 2 - 0.05, -t / 2), (w / 2, d / 2, t / 2), "paint#d6d5cb@0.15", "z-"), [m.lathe([(0.28, 0), (0.28, 0.6), (0.1, 0.66), (0, 0.66)], (x, -0.03, -t / 2), c_, 12) for x, c_ in ((-0.75, YELLOW), (0.0, BLUE), (0.75, "paint#dfe0d6@0.2"))], [m.box((x - 0.09, 0.12, 0.2), (x + 0.09, 0.3, 0.42), RED) for x in (-0.75, 0.0, 0.75)], [m.tube((x, 0.2, 0.2), (x, 0.0, -0.1), 0.012, "paint#d9e4e2@0.05", 5) for x in (-0.75, 0.0, 0.75)]), 0.0)
hazard(b.on(-18.9, 35.0, P0), wall("x-", -19.27, 35.2), 0, P0 + 1.35, "DANGER", ("ACID", "GOGGLES ON")); cylinder(wall("y-", 28.54, -8.6), 0, P0); f.cork(wall("x+", 6.0, 38.0), 0, 0, 1.4, 0.9, 15); f.thing("bench", wall("x+", 6.0, 36.0), 0, -0.36, 0, 2.2, 0.66, 0.92, bench); f.bin(Frame(5.5, 34.2), 0, 0, 0)
thing("eyewash", -16.7, 36.4, 0.6, 0.6, 2.2, lambda m, w, d, t: (m.tube((0, 0.2, -t / 2), (0, 0.2, t / 2 - 0.1), 0.03, YELLOW, 8), m.tube((0, 0.2, t / 2 - 0.1), (0, -0.15, t / 2 - 0.1), 0.025, YELLOW, 8), m.lathe([(0.02, 0.1), (0.13, 0.0)], (0, -0.15, t / 2 - 0.2), GREEN, 10), m.lathe([(0.0, 0.0), (0.12, 0.02), (0.17, 0.08), (0.15, 0.08), (0, 0.04)], (0, 0, -0.1), STEELY, 12)))
