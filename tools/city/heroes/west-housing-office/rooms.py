# The offices of the three upper floors. Runs inside model.py.
WXB, EXB, NYB, SYB = (IX0, W0 - 0.08), (E1 + 0.08, IX1), (N1 + 0.08, IY1), (IY0, S0_ - 0.08)
west = lambda y0, y1: (WXB[0], y0, WXB[1], y1); east = lambda y0, y1: (EXB[0], y0, EXB[1], y1); north = lambda x0, x1: (x0, NYB[0], x1, NYB[1]); south = lambda x0, x1: (x0, SYB[0], x1, SYB[1])
PART = "canvas#8a9390@0.2"
C_ = Commons(h, "hrc", UP, CL)
def common(box, k, side_, what, seed=0): F, w, d = front(box, side_); C_.room(F, w, d, k, what, seed, lamp=False); f.lines(F, w, d, k, 700, rows=1, share=1)
def cubicles(box, k, window, cols, rows, seed, step=(2.5, 2.55), at=(0.0, 1.7), lit=1):
    """Desks in pairs back to back with a low screen of grey cloth between them."""
    F, w, d = front(box, window); z = UP[k]
    for i in range(cols):
        for j in range(rows):
            u, v = at[0] + (i - (cols - 1) / 2) * step[0], at[1] + j * step[1]; G_ = Frame(*F(u, v), F.angle + math.pi / 2); sd = seed * 11 + i * 3 + j
            f.thing("screen", G_, 0, 0, k, 1.7, 0.05, 1.25, lambda m, a, e, t: (m.box((-a / 2, -e / 2, -t / 2 + 0.05), (a / 2, e / 2, t / 2), PART, "z-"), m.box((-a / 2, -e / 2 - 0.01, t / 2 - 0.03), (a / 2, e / 2 + 0.01, t / 2), GREY, "z-")), build="drywall")
            for o in (0, 1): (f.desk(Frame(*G_(0, -0.42 if o == 0 else 0.42), G_.angle + o * math.pi), 0, 0, k, w=1.45, d=0.7, seed=sd * 2 + o, on=(sd + o) % 7 == 0, papers=2) if (sd + o) % 5 else None)
    f.lines(F, w, d, k, 900, rows=1, share=lit)
def racks(box, k, along, n, seed, high=2.1, deep=0.42, gap_=1.35, start=0.7, length=None):
    """Rows of steel shelves with boxes, `along` x or y, with a walk between them."""
    x0, y0, x1, y1 = box; L = length or ((x1 - x0) if along == "x" else (y1 - y0)) - 1.9; mid = ((x0 + x1) / 2, (y0 + y1) / 2)
    for i in range(n):
        c = (mid[0], y0 + start + i * gap_) if along == "x" else (x0 + start + i * gap_, mid[1]); q = max(1, round(L / 2.4))
        for j in range(q): e = -L / 2 + L * (j + 0.5) / q; p_ = (c[0] + e, c[1]) if along == "x" else (c[0], c[1] + e); f.thing("rack", Frame(*p_, 0 if along == "x" else math.pi / 2), 0, 0, k, L / q - 0.03, deep, high, shelving(seed + i * 5 + j), build="metalSheet")
def wall_lamp_free(box, k, side_="y-", candela=800, share=1): F, w, d = front(box, side_); f.lines(F, w, d, k, candela, rows=1, share=share)

# ---- F1. The model room: how a room looks when somebody lives in it.
RMS = Rooms(h, "hrm"); RM = Frame(IX0, 8.18, -math.pi / 2); RMS.fill(RM, 1, F1, 4.36, 1, "live", 7, circuit="lobby")
F_ = Frame(W0 + 0.09, 0, math.pi / 2); m = on(-14.2, 8.2, 1)
G_ = Frame(W0 + 0.08, 8.2, math.pi / 2); G_.box(m, (-1.45, -0.03, F1 + 2.52), (1.45, 0, F1 + 2.86), MAROON, "y+"); small(m, "A ROOM ON THE HILL", (*G_(0, -0.034), F1 + 2.6), 0.16, CREAM, G_.way(1, 0), fit=2.6)
f.office(west(1.48, 5.84), 1, "x-", 5)
# Contracts: where every room begins with a signature.
bx = west(-7.55, 1.32); cubicles(bx, 1, "x-", 3, 1, 21, step=(2.7, 2.6), at=(0.2, 1.75)); LW = Frame(W0 - 0.09, 0, -math.pi / 2)  # the corridor wall seen from the room: u runs toward -y
for u in (0.2, 0.85, 1.5, 2.15): f.chair(Frame(W0 - 0.5, -u - 0.4, -math.pi / 2), 0, 0, 1, pad="canvas#6b3b35@0.2")
f.notice(LW, 1.4, 1, "SIGN HERE", ("AND HERE", "AND HERE"), low=1.2); f.books(Frame(0, 1.31, 0), -17.6, 1, w=2.4, seed=31); f.plant(-15.1, 0.8, 1, 1.2, 0.2, 4)
racks(west(-12.07, -7.71), 1, "x", 3, 50, gap_=1.4, start=0.75); wall_lamp_free(west(-12.07, -7.71), 1)
f.meeting((IX0, IY0, W0 - 0.08, -15.2), 1, "y-", 3); LS = Frame(-17.9, -12.24, 0); f.books(LS, -1.2, 1, w=2.2, seed=9); f.cork(LS, 1.4, 1, 1.5, 0.9, 6)
# The class for hall wardens.
bx = south(-14.5, -7.44); F, w, d = front(bx, "x+"); f.board(F, 1, 1.6); m = on(-9.5, -17.7, 1); lectern(h, "hr.lectern", F, -1.9, 1.1, F1, 1)
tables(lambda x, y: on(x, y, 1), Frame(-12.4, -17.6, math.pi / 2), 0, 0, F1, 2, 2, 2.4, 1.6, w=1.6, seed=4); f.lines(F, w, d, 1, 900, rows=1, share=1); f.notice(Frame(0, S0_ - 0.09, 0), -13.4, 1, "FIRE DRILL", ("COUNT HEADS", "THEN COUNT AGAIN"), low=1.2)
# Parcels: what came for those who had already left.
bx = south(-7.28, -0.18); rp = random.Random(77); BOXC = ("canvas#a38158@0.3", "canvas#8f6d47@0.3", "canvas#b8956a@0.3", "paint#a92d22@0.2", "paint#3f7f5a@0.2", "paint#e6dfcc@0.15")
def parcels(sd, frame=GALVA):
    def draw(m, w, d, t):
        r = random.Random(sd); [m.box((x - 0.02, y - 0.02, -t / 2), (x + 0.02, y + 0.02, t / 2), frame, "z- z+") for x in (-w / 2 + 0.02, w / 2 - 0.02) for y in (-d / 2 + 0.02, d / 2 - 0.02)]
        for i in range(4):
            z0 = -t / 2 + 0.08 + i * (t - 0.12) / 4; m.box((-w / 2, -d / 2, z0), (w / 2, d / 2, z0 + 0.03), frame); x = -w / 2 + 0.05
            while x < w / 2 - 0.25:
                e, hh = r.uniform(0.18, 0.42), r.uniform(0.14, (t - 0.12) / 4 - 0.08); c = BOXC[min(5, int(r.random() ** 1.5 * 6))]; a = -d / 2 + r.uniform(0.02, 0.08)
                m.box((x, a, z0 + 0.03), (x + e, d / 2 - 0.05, z0 + 0.03 + hh), c, "z-")
                if c[0] == "p": m.box((x + e / 2 - 0.02, a - 0.003, z0 + 0.03), (x + e / 2 + 0.02, a, z0 + 0.03 + hh), "paint#e9e0c8@0.1", "z- y+")
                x += e + r.uniform(0.02, 0.1)
    return draw
for i in range(3): f.thing("post", Frame(-7.0, -19.4 + 2.05 * i, math.pi / 2), 0, 0, 1, 2.0, 0.5, 2.1, parcels(60 + i), build="metalSheet")
for i in range(2): f.thing("post", Frame(-0.45, -19.6 + 2.05 * i, -math.pi / 2), 0, 0, 1, 2.0, 0.5, 2.1, parcels(70 + i), build="metalSheet")
f.thing("sort", Frame(-3.8, -17.9, 0), 0, 0, 1, 2.2, 1.0, 0.9, plain_table()); m = on(-3.8, -17.9, 1)
for i, (x, y, a, e, t, z) in enumerate(((-4.4, -17.8, 0.5, 0.4, 0.3, 0.9), (-3.7, -18.0, 0.4, 0.34, 0.24, 0.9), (-3.1, -17.8, 0.3, 0.3, 0.42, 0.9), (-5.2, -19.8, 0.7, 0.5, 0.5, 0), (-4.3, -20.1, 0.5, 0.5, 0.42, 0), (-5.15, -19.75, 0.44, 0.4, 0.34, 0.5), (-2.4, -20.2, 1.5, 0.35, 0.22, 0), (-2.0, -15.4, 0.6, 0.45, 0.46, 0))): m.box((x - a / 2, y - e / 2, F1 + z), (x + a / 2, y + e / 2, F1 + z + t), BOXC[(i * 5 + 1) % 6], "z-"); m.box((x - 0.025, y - e / 2 - 0.003, F1 + z), (x + 0.025, y + e / 2 + 0.003, F1 + z + t + 0.003), "paint#cdb98c@0.1", "z-")
f.notice(Frame(-5.2, S0_ - 0.09, 0), 0, 1, "PARCELS", ("NOT CALLED FOR", "231"), low=1.25); wall_lamp_free(bx, 1)
# Hall inspectors, with a shelf of all they had to take away.
bx = east(-20.88, -12.21); f.office((bx[0], -20.88, bx[2], -16.4), 1, "x+", 8); K = Frame(3.4, -12.24, 0)
def confiscated(m, w, d, t):
    for i in range(4): z = -t / 2 + 0.1 + i * 0.5; m.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.035), OAK)
    for x in (-w / 2, w / 2 - 0.04, -0.02): m.box((x, -d / 2, -t / 2), (x + 0.04, d / 2, t / 2), OAK, "z-")
    z = [-t / 2 + 0.135 + i * 0.5 for i in range(4)]
    for i in range(4): m.lathe([(0.12, 0), (0.12, 0.05), (0.09, 0.06), (0, 0.06)], (-1.2 + i * 0.3, 0, z[2]), IRONB if i % 2 else "paint#e6e2d6@0.2", 8)  # hot plates
    for i in range(6): x = 0.2 + i * 0.17; m.tube((x, -0.05, z[2]), (x, -0.05, z[2] + 0.1 + 0.04 * (i % 3)), 0.028, TAGS[i], 6)  # candles
    m.lathe([(0.17, 0), (0.17, 0.02), (0.11, 0.03), (0.02, 0.44), (0, 0.44)], (-1.1, 0, z[0]), "paint#d9682a@0.2", 9); m.lathe([(0.17, 0), (0.17, 0.02), (0.11, 0.03), (0.02, 0.44), (0, 0.44)], (-0.7, 0.02, z[0]), "paint#d9682a@0.2", 9)  # cones
    m.box((0.15, -0.12, z[0]), (0.6, 0.12, z[0] + 0.3), "paint#8b8e90@0.2", "z-"); m.box((0.75, -0.14, z[0]), (1.2, 0.14, z[0] + 0.24), "paint#d8d6cc@0.15", "z-"); m.box((0.8, -0.143, z[0] + 0.05), (1.02, -0.14, z[0] + 0.2), "paint#23211f@0.1", "y+")
    for i in range(3): m.lathe([(0.075, 0), (0.09, 0.08), (0.075, 0.2), (0.03, 0.24), (0, 0.24)], (-1.15 + i * 0.26, 0, z[1]), STEELY, 8)  # kettles
    ring_ = [(0.55 + 0.2 * math.cos(math.pi / 8 + i * math.pi / 4), -0.02, z[1] + 0.21 + 0.2 * math.sin(math.pi / 8 + i * math.pi / 4)) for i in range(8)]; m.face(ring_, "paint#b0261c@0.15", (0, -1, 0)); m.box((0.42, -0.026, z[1] + 0.17), (0.68, -0.021, z[1] + 0.25), CREAM, "y+")
    m.beam((-1.25, 0, z[3] + 0.04), (0.2, 0, z[3] + 0.04), 0.05, 0.012, STEELY); m.box((-1.0, -0.09, z[3]), (-0.96, 0.09, z[3] + 0.06), BRASS); m.box((0.5, -0.12, z[3]), (1.1, 0.12, z[3] + 0.16), "paint#5a3a6a@0.2", "z-")
f.thing("taken", K, 0, -0.2, 1, 2.8, 0.34, 1.95, confiscated); f.notice(K, 2.1, 1, "NOT ALLOWED", ("FIRE", "SWORDS", "GOATS"), low=1.25); f.lines(*front((bx[0], -16.3, bx[2], bx[3]), "x+"), 1, 700, rows=1)
# The repairs desk: tickets on a wall.
bx = east(-12.05, -3.16); cubicles(bx, 1, "x+", 2, 1, 14, step=(3.4, 2.6), at=(0.4, 1.9)); TK = Frame(E1 + 0.09, 0, math.pi / 2)
def tickets(m, F, u, z, w, high, seed, colours, cols, rows, miss=0.25):
    r = random.Random(seed); sheet(m, F, u - w / 2 - 0.05, z - 0.05, u + w / 2 + 0.05, z + high + 0.05, -0.012, WALNUT); sheet(m, F, u - w / 2, z, u + w / 2, z + high, -0.018, "paint#d9d2c0@0.15")
    for i in range(cols):
        for j in range(rows):
            if r.random() < miss: continue
            a, c = u - w / 2 + (i + 0.12) * w / cols, z + (j + 0.14) * high / rows; e = r.uniform(-0.006, 0.006); a1, c1 = a + 0.76 * w / cols, c + 0.72 * high / rows; m.face([F(a, -0.024, c + e), F(a1, -0.024, c - e), F(a1, -0.024, c1 - e), F(a, -0.024, c1 + e)], colours[r.randrange(len(colours))], F.way(0, -1))
tickets(on(0.4, -10.0, 1), Frame(E1 + 0.09, 0, math.pi / 2), -10.0, F1 + 0.95, 2.6, 1.3, 5, ("paint#f0d873@0.1", "paint#e89a7a@0.1", "paint#a9d0dc@0.1"), 14, 6, 0.4)
f.cabinet(Frame(3.6, -3.17, 0), 1.2, 1, 3, 1.35); f.notice(Frame(3.6, -3.17, 0), -0.1, 1, "IT DRIPS", ("WE KNOW",), low=1.25)
# The staff kitchen, with the way out to the terrace on the low roof.
TERR = -0.86; bx = east(-3.0, 5.9); KN = Frame(E1 + 0.09, 0, math.pi / 2)
f.thing("units", Frame(0.33, -1.1, -math.pi / 2), 0, 0, 1, 3.0, 0.62, 0.92, pantry(sink=0.4, things=("coffee", "microwave", "plates")))
for x, y in ((3.9, 3.9), (1.9, 4.7), (4.3, 1.35)): f.round(x, y, 1, 0.52, 3)
f.thing("fridge", Frame(1.2, 5.53, 0), 0, 0, 1, 0.72, 0.68, 1.85, fridge); f.cork(Frame(3.5, 5.9, 0), 0.2, 1, 1.5, 0.9, 12); wall_lamp_free(bx, 1, "x+", 900)
s0_ = [(5.35, F1 + 0.143), (5.71, F1 + 0.286)]  # three risers up to the sill
for i, (x, z) in enumerate(s0_): q = kit.slab(f"terr.s{i}", x, TERR - 0.95, IX1 + (0.0), TERR + 0.95, z, 0.143, "slab", 1, STEP, None, edge=SIDE_, inside=True); b.floors.append((x, TERR - 0.95, IX1, TERR + 0.95, z, q))
q = kit.slab("terr.s2", 6.07, TERR - 0.95, IX1, TERR + 0.95, WRF, 0.144, "slab", 1, STEP, None, edge=SIDE_, inside=True); b.floors.append((6.07, TERR - 0.95, IX1, TERR + 0.95, WRF, q)); kit.slab("terr.s3", IX1, TERR - 0.75, X1 + 0.06, TERR + 0.75, WRF + 0.012, 0.3, "slab", 1, STEP, None, edge=SIDE_, inside=True)
f.office(east(6.06, 10.42), 1, "x+", 3); f.meeting(east(10.58, 19.25), 1, "y+", 6)
# The hall of assignments: every room on the hill has a card.
bx = north(-9.62, -0.18); AS = Frame(0, N1 + 0.09, math.pi); tickets(on(-4.9, 13.6, 1), AS, 4.9, F1 + 0.75, 5.0, 1.85, 9, TAGS, 40, 15, 0.12); m = on(-4.9, 13.6, 1); AS.box(m, (2.4, -0.04, F1 + 2.68), (7.4, -0.012, F1 + 2.94), IRONB, "y+"); small(m, "WHO SLEEPS WHERE", (-4.9, N1 + 0.133, F1 + 2.74), 0.14, CREAM, (-1, 0, 0), fit=4.6)
f.thing("cards", Frame(-6.3, 16.5, 0), 0, 0, 1, 2.4, 1.1, 0.76, plain_table()); m = on(-6.3, 16.5, 1)
for i in range(6): x = -7.3 + i * 0.36; m.box((x, 16.25, F1 + 0.76), (x + 0.28, 16.8, F1 + 0.86), OAK, "z-"); m.box((x + 0.03, 16.28, F1 + 0.8), (x + 0.25, 16.77, F1 + 0.92), TAGS[i], "z-")
def drum(m, w, d, t):
    """The drum the first pick of rooms is drawn from: brass bars, paper slips, a crank."""
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + 0.06), WALNUT, "z-"); n = 14; R_, z = 0.42, 0.18
    for x in (-w / 2 + 0.06, w / 2 - 0.06): m.beam((x, -0.3, -t / 2 + 0.06), (x, 0, z), 0.05, 0.05, WALNUT); m.beam((x, 0.3, -t / 2 + 0.06), (x, 0, z), 0.05, 0.05, WALNUT)
    for i in range(n): a, c = math.tau * i / n, math.tau * (i + 1) / n; m.tube((-0.36, R_ * math.cos(a), z + R_ * math.sin(a)), (0.36, R_ * math.cos(a), z + R_ * math.sin(a)), 0.012, BRASS, 4, caps=False); [m.beam((x, R_ * math.cos(a), z + R_ * math.sin(a)), (x, R_ * math.cos(c), z + R_ * math.sin(c)), 0.03, 0.03, BRASS, caps=False) for x in (-0.36, 0.0, 0.36)]
    m.tube((-w / 2, 0, z), (w / 2 + 0.1, 0, z), 0.02, STEELY, 6); m.beam((w / 2 + 0.08, 0, z), (w / 2 + 0.08, 0.2, z + 0.12), 0.03, 0.03, STEELY); m.tube((w / 2 + 0.08, 0.2, z + 0.12), (w / 2 + 0.2, 0.2, z + 0.12), 0.02, WALNUT, 6); r = random.Random(4)
    for i in range(26): a = -math.pi / 2 + r.uniform(-0.75, 0.75); q = r.uniform(0.22, 0.38); x, y, e = r.uniform(-0.3, 0.26), q * math.cos(a), z + q * math.sin(a); m.quad((x, y, e), (x + 0.07, y + 0.01, e + 0.02), (x + 0.06, y + 0.05, e + 0.03), (x - 0.01, y + 0.04, e), TAGS[i % 8], (0, 0, 1))
f.thing("drum", Frame(-3.2, 16.4, 0.3), 0, 0, 1, 1.05, 0.7, 1.35, drum); f.notice(Frame(-0.19, 0, -math.pi / 2), -17.2, 1, "THE DRAW", ("ROOMS FOR FALL", "MARCH 3 AT NOON"), low=1.25)
for x, t_ in ((-7.0, math.pi), (-5.7, math.pi + 0.3)): f.chair(Frame(x, 17.5, 0), 0, 0, 1, t_ + math.pi, pad="canvas#6b3b35@0.2")
f.books(Frame(-9.61, 0, math.pi / 2), 16.6, 1, w=2.6, seed=44); wall_lamp_free(bx, 1, "y+", 1000)

# ---- The core on each floor.
for k in (1, 2, 3):
    CW = Frame(W1 + 0.09, 0, math.pi / 2)
    for y0, y1 in ((-9.0, -5.68), (-5.52, -2.2)):
        F = Frame(XC - 0.09, (y0 + y1) / 2, -math.pi / 2); up_ = y0 < -6
        stalls(h, f"hr.st{k}{int(up_)}", Frame((-9.9 if up_ else -10.0), y0 + 0.0 if up_ else y1, math.pi if up_ else 0.0), -1.9, 1.9, 0, UP[k], k, 1.45, ends=(0, 1)); G_ = Frame(-9.4, y1 if up_ else y0, 0.0 if up_ else math.pi); sinks(h, f"hr.sk{k}{int(up_)}", G_, -1.2, 1.2, 0, UP[k], k)
        m = b.above(-10.2, (y0 + y1) / 2, UP[k]); m.box((-10.9, (y0 + y1) / 2 - 0.07, CL[k] - 0.07), (-9.5, (y0 + y1) / 2 + 0.07, CL[k]), "paint#fff4dc@0!0.75", "z+"); kit.light((-10.2, (y0 + y1) / 2, CL[k] - 0.3), "#fff0d8", 330, 6, "offices")
    lift(h, Frame(E0 + 0.09, -3.6, math.pi / 2), 0, 0, UP[k], k + 1)
    G_ = Frame(-7.0, 0, math.pi / 2); f.thing("units", Frame(XC + 0.42, -7.1, -math.pi / 2), 0, 0, k, 2.6, 0.62, 0.92, pantry(sink=0.3, things=("coffee", "kettle"))); vending(h, f"hr.v{k}", Frame(-4.4, -5.2, 0), 0, 0, UP[k], k, ("snack", "drink", "snack")[k - 1], on=k != 2); f.round(-4.9, -7.6, k, 0.45, 2); m = b.above(-5, -7.1, UP[k]); m.box((-5.7, -7.17, CL[k] - 0.07), (-4.3, -7.03, CL[k]), "paint#fff4dc@0!0.75", "z+"); kit.light((-5.0, -7.1, CL[k] - 0.3), "#ffe6bd", 380, 7, "offices")
    copier(h, f"hr.cp{k}", Frame(-8.2, -9.2, 0), 0, 0, UP[k], k); f.thing("paper", Frame(-12.2, -10.6, math.pi / 2), 0, 0, k, 2.2, 0.42, 2.0, shelving(90 + k), build="metalSheet"); m = b.above(-9.8, -10.9, UP[k]); m.box((-10.5, -10.97, CL[k] - 0.07), (-9.1, -10.83, CL[k]), "paint#fff4dc@0!0.75" if k != 2 else "paint#cfcfc6@0.2", "z+"); kit.light((-9.8, -10.9, CL[k] - 0.3), "#ffe6bd", 330, 6, "offices") if k != 2 else None
    m = b.above(-5, -0.4, UP[k]); m.box((-5.7, -0.47, CL[k] - 0.07), (-4.3, -0.33, CL[k]), "paint#fff4dc@0!0.75", "z+"); kit.light((-5.0, -0.4, CL[k] - 0.3), "#ffe6bd", 380, 7, "offices")
def safe(m, w, d, t):
    m.box((-w / 2, -d / 2 + 0.05, -t / 2), (w / 2, d / 2, t / 2), "paint#2f4a40@0.2", "z-"); m.box((-w / 2 + 0.06, -d / 2, -t / 2 + 0.08), (w / 2 - 0.06, -d / 2 + 0.05, t / 2 - 0.08), "paint#385a4d@0.2", "y+"); m.box((-w / 2 + 0.1, -d / 2 - 0.004, -t / 2 + 0.13), (w / 2 - 0.1, -d / 2, t / 2 - 0.13), "paint#2f4a40@0.2", "y+")
    y = -d / 2 - 0.02; m.tube((-0.05, y, 0.12), (-0.05, y - 0.05, 0.12), 0.07, BRASS, 12); c = (0.22, y - 0.05, 0.1); [m.beam(c, (c[0] + 0.12 * math.cos(a), c[1], c[2] + 0.12 * math.sin(a)), 0.025, 0.025, BRASS) for a in (0.3, 2.4, 4.5)]
f.thing("safe", Frame(-7.2, 0.6, math.pi / 2), 0, 0, 1, 1.0, 0.8, 1.6, safe, build="metalSheet"); f.desk(Frame(-5.4, -1.45, 0), 0, 0, 1, w=1.5, seed=61)
f.thing("rk", Frame(-5.2, -1.7, math.pi), 0, 0, 2, 3.2, 0.42, 2.0, shelving(97), build="metalSheet")
def server(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), IRONB, "z-"); n = round(w / 0.62)
    for i in range(n):
        x = -w / 2 + w * (i + 0.5) / n
        for j in range(7): z = -t / 2 + 0.16 + j * 0.26; m.box((x - 0.25, -d / 2 - 0.012, z), (x + 0.25, -d / 2, z + 0.2), "paint#3d4043@0.15", "y+"); m.box((x - 0.22, -d / 2 - 0.015, z + 0.09), (x - 0.19 + 0.05 * ((i + j) % 3), -d / 2 - 0.012, z + 0.11), "paint#57d08a@0!0.9" if (i * 3 + j) % 4 else "paint#e8a13a@0!0.9", "y+")
f.thing("server", Frame(-5.2, -1.55, math.pi), 0, 0, 3, 3.1, 0.75, 2.05, server, build="metalSheet")

# ---- F2.
bx = west(10.52, 19.25); F, w, d = front(bx, "x-"); f.lines(F, w, d, 2, 900, rows=1, share=1)
CT = Frame(*ND(0, -3.6), ND.angle); f.sofa(Frame(*ND(-1.5, -3.2), ND.angle - math.pi / 2 + math.pi), 0, 0, 2, 1.9, "canvas#7a3a34@0.2"); f.sofa(Frame(*ND(1.5, -3.2), ND.angle + math.pi / 2 + math.pi), 0, 0, 2, 1.9, "canvas#7a3a34@0.2"); f.thing("low", CT, 0, 0.4, 2, 0.6, 1.1, 0.42, low_table); f.plant(*ND(1.95, -0.85), 2, 1.5, 0.22, 3)
f.books(Frame(-17.8, 10.52, math.pi), 0, 2, w=3.4, seed=71); f.round(-17.0, 16.4, 2, 0.55, 4); f.thing("units", Frame(-15.02, 16.6, -math.pi / 2 + math.pi), 0, 0, 2, 2.4, 0.62, 0.92, pantry(sink=0.3, things=("coffee", "plates")))
f.office(west(6.0, 10.36), 2, "x-", 11); f.office(west(1.48, 5.84), 2, "x-", 12); f.office(west(-3.03, 1.32), 2, "x-", 17); cubicles(west(-12.07, -3.19), 2, "x-", 3, 1, 33, step=(2.7, 2.6), at=(0, 1.8)); f.books(Frame(-17.6, -3.2, 0), 1.0, 2, w=2.2, seed=13); f.office((IX0, IY0, W0 - 0.08, -16.6), 2, "x-", 15); f.sofa(Frame(-17.9, -12.7, 0), 0, 0, 2, 1.9); f.lines(*front((IX0, -16.5, W0 - 0.08, -12.2), "x-"), 2, 600, rows=1)
cubicles(north(-14.52, -0.18), 2, "y+", 5, 1, 40, step=(2.7, 2.6), at=(-0.2, 2.0)); f.cork(Frame(0, N1 + 0.09, math.pi), 5.4, 2, 2.2, 1.1, 21); f.cabinet(Frame(-8.6, N1 + 0.09, math.pi), 0, 2, 3, 1.1); f.clock(Frame(-3.2, N1 + 0.09, math.pi), 0, 2)
# The night desk: somebody always answers.
bx = east(-7.52, 5.9)
for i, y in enumerate((-5.6, -3.2, -0.8, 1.6)):
    f.desk(Frame(5.75, y, -math.pi / 2), 0, 0, 2, w=1.8, d=0.8, seed=80 + i, on=i == 1); f.thing("fin", Frame(5.7, y + 1.2, 0), 0, 0, 2, 1.1, 0.05, 1.3, lambda m, a, e, t: m.box((-a / 2, -e / 2, -t / 2), (a / 2, e / 2, t / 2), PART, "z-"), build="drywall")
tickets(on(0.4, -3.6, 2), Frame(E1 + 0.09, 0, math.pi / 2), -3.6, F2 + 0.9, 3.6, 1.4, 15, ("paint#f0d873@0.1", "paint#e89a7a@0.1", "paint#a9d0dc@0.1", "paint#b8d39a@0.1"), 18, 6, 0.55); f.notice(Frame(E1 + 0.09, 0, math.pi / 2), 2.2, 2, "ALL NIGHT", ("SOMEBODY", "ANSWERS"), low=1.25); f.sofa(Frame(2.4, 5.4, 0), 0, 0, 2, 1.9, CL_); f.lines(*front(bx, "x+"), 2, 900, rows=1)
f.office(east(-12.05, -7.68), 2, "x+", 18); f.office(east(6.06, 10.42), 2, "x+", 22); f.meeting(east(10.58, 19.25), 2, "y+", 7); f.office((E1 + 0.08, IY0, IX1, -16.6), 2, "x+", 26); common((E1 + 0.08, -16.5, IX1, -12.21), 2, "x+", "read", 3)
racks(south(-14.5, -7.44), 2, "y", 4, 120, gap_=1.62, start=1.0, length=4.4); wall_lamp_free(south(-14.5, -7.44), 2); common(south(-7.28, -0.18), 2, "y-", "study", 5); f.sofa(Frame(-6.7, -17.8, math.pi / 2), 0, 0, 2, 1.9, CL_)

# ---- F3. The board room over the corner, the map of the hill, the plans, the director.
f.thing("table", ND, 0, -4.6, 3, 1.4, 4.4, 0.75, plain_table(WALNUT, WALNUT))
for i in range(5): [f.swivel(Frame(*ND(o * 1.1, -2.8 - 0.9 * i), ND.angle + o * math.pi / 2), 0, 0, 3, 0.15 * (i % 3 - 1), cloth="canvas#5b2f2f@0.2") for o in (1, -1)]
f.lines(*front(west(10.52, 19.25), "x-"), 3, 900, rows=1); f.thing("side", Frame(-18.4, 10.8, math.pi), 0, 0, 3, 2.4, 0.5, 0.85, plain_table(WALNUT, WALNUT)); f.notice(Frame(-18.4, 10.52, math.pi), 0.0, 3, "HOUSE RULES", ("LISTEN", "THEN ANSWER"), low=1.3)
cubicles(west(1.48, 10.36), 3, "x-", 3, 1, 52, step=(2.7, 2.6), at=(0, 1.8)); f.cabinet(Frame(-17.5, 1.48, math.pi), 0, 3, 3)
bx = west(-12.07, 1.32); m = on(-17.8, -5, 3)  # the long room: mats rolled out, chairs stacked, nobody
for i in range(3): tile_(on(-18.4, -9.6 + i * 2.4, 3), Frame(-18.4, -9.6 + i * 2.4, 0), -1.6, -1.05, 1.6, 1.05, F3 + 0.03, ("canvas#3c5a78@0.2", "canvas#6b2a2c@0.2", "canvas#3c5a78@0.2")[i])
def stack(m, w, d, t): [m.box((-0.22, -0.22, -t / 2 + 0.42 + i * 0.09), (0.22, 0.2, -t / 2 + 0.45 + i * 0.09), "paint#50565c@0.1") for i in range(7)]; [m.beam((x, y, -t / 2), (x, y, t / 2 - 0.35), 0.025, 0.025, STEELY) for x in (-0.22, 0.22) for y in (-0.22, 0.2)]; m.box((-0.2, 0.18, t / 2 - 0.45), (0.2, 0.21, t / 2), "paint#50565c@0.1")
for i in range(4): f.thing("stack", Frame(-19.2 + 0.62 * i, 0.85, 0), 0, 0, 3, 0.5, 0.5, 1.4, stack)
f.thing("upright", Frame(-15.15, -9.9, -math.pi / 2 + math.pi), 0, 0, 3, 1.5, 0.6, 1.25, lambda m, w, d, t: (m.box((-w / 2, -d / 2 + 0.25, -t / 2), (w / 2, d / 2, t / 2), WALNUT, "z-"), m.box((-w / 2, -d / 2, -t / 2 + 0.62), (w / 2, -d / 2 + 0.25, -t / 2 + 0.7), WALNUT), m.box((-w / 2 + 0.08, -d / 2 + 0.02, -t / 2 + 0.7), (w / 2 - 0.08, -d / 2 + 0.16, -t / 2 + 0.725), CREAM, "z-"), [m.box((-w / 2 + 0.16 + i * 0.082, -d / 2 + 0.08, -t / 2 + 0.725), (-w / 2 + 0.19 + i * 0.082, -d / 2 + 0.16, -t / 2 + 0.74), IRONB, "z-") for i in range(15) if i % 7 not in (2, 6)], m.box((-w / 2, -d / 2, -t / 2), (-w / 2 + 0.06, -d / 2 + 0.25, -t / 2 + 0.62), WALNUT, "z- z+"), m.box((w / 2 - 0.06, -d / 2, -t / 2), (w / 2, -d / 2 + 0.25, -t / 2 + 0.62), WALNUT, "z- z+")))
f.notice(Frame(W0 - 0.09, 0, -math.pi / 2), 2.4, 3, "CHOIR", ("TUESDAYS", "ALL VOICES"), low=1.25); f.lines(*front(bx, "x-"), 3, 900, rows=1); f.office((IX0, IY0, W0 - 0.08, -16.6), 3, "x-", 29); f.lines(*front((IX0, -16.5, W0 - 0.08, -12.2), "x-"), 3, 600, rows=1); f.books(Frame(-17.8, -12.24, 0), 0, 3, w=2.6, seed=35)
# The map room: the hill drawn on a wall, a lamp for every house.
bx = north(-14.52, -5.63); MP = Frame(0, N1 + 0.09, math.pi); m = on(-8.2, 13.6, 3); z = F3 + 0.75; sheet(m, MP, 5.9 - 0.1, z - 0.07, 10.1 + 0.0, z + 2.0, -0.014, WALNUT); sheet(m, MP, 5.9, z, 10.0, z + 1.93, -0.02, "paint#ded6bd@0.12"); rm = random.Random(8)
for pts in (((5.95, 0.3), (7.0, 0.55), (8.2, 0.42), (9.95, 0.85)), ((6.6, 0.05), (6.9, 0.8), (6.7, 1.88)), ((8.9, 0.05), (8.6, 0.9), (9.1, 1.88)), ((5.95, 1.45), (7.4, 1.3), (9.95, 1.5))):
    for (a, c), (a1, c1) in zip(pts, pts[1:]): m.face([MP(a, -0.024, z + c - 0.02), MP(a1, -0.024, z + c1 - 0.02), MP(a1, -0.024, z + c1 + 0.02), MP(a, -0.024, z + c + 0.02)], "paint#a89a78@0.1", MP.way(0, -1))
for i in range(34): a, c, e, g = rm.uniform(6.05, 9.7), rm.uniform(0.1, 1.75), rm.uniform(0.04, 0.12), rm.uniform(0.04, 0.09); sheet(m, MP, a, z + c, a + e, z + c + g, -0.028, "paint#a5533a@0.1"); (MP.box(m, (a + e / 2 - 0.012, -0.05, z + c + g / 2 - 0.012), (a + e / 2 + 0.012, -0.028, z + c + g / 2 + 0.012), "paint#ffd27a@0!1.0", "y+") if i % 4 == 0 else None)
def chest(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), OAK, "z-"); n = 8
    for i in range(n): z = -t / 2 + 0.06 + i * (t - 0.1) / n; m.box((-w / 2 + 0.04, -d / 2 - 0.012, z), (w / 2 - 0.04, -d / 2, z + (t - 0.1) / n - 0.02), "planks#b48c5e@0.12", "y+"); [m.box((x - 0.05, -d / 2 - 0.03, z + 0.03), (x + 0.05, -d / 2 - 0.012, z + 0.05), BRASS, "y+") for x in (-w / 4, w / 4)]
for i in range(2): f.thing("chest", Frame(-11.2 + 2.0 * i, 16.6, 0), 0, 0, 3, 1.3, 0.95, 0.95, chest); m = on(-11.2 + 2 * i, 16.6, 3); tile_(m, Frame(-11.2 + 2 * i, 16.6, 0.1), -0.5, -0.34, 0.5, 0.34, F3 + 0.956, "paint#dfe3e0@0.1"); m.tube((-11.6 + 2 * i, 16.9, F3 + 0.985), (-10.8 + 2 * i, 16.95, F3 + 0.985), 0.028, "paint#e9e4d4@0.1", 6)
wall_lamp_free(bx, 3, "y+", 900); common(north(-5.47, -0.18), 3, "y+", "study", 9); wall_lamp_free(north(-5.47, -0.18), 3, "y+", 700)
bx = south(-14.5, -0.18)  # every floor plan of every hall
for i in range(3): f.thing("chest", Frame(-12.0 + 1.6 * i, -20.35, math.pi), 0, 0, 3, 1.3, 0.95, 0.95, chest)
f.thing("long", Frame(-7.6, -17.6, 0), 0, 0, 3, 4.2, 1.3, 0.92, plain_table()); m = on(-7.6, -17.6, 3)
for i, (x, y, a) in enumerate(((-8.8, -17.6, 0.05), (-7.3, -17.5, -0.12), (-6.2, -17.7, 0.2))): G_ = Frame(x, y, a); tile_(m, G_, -0.55, -0.38, 0.55, 0.38, F3 + 0.927 + i * 0.002, ("paint#c9d6df@0.1", "paint#e6e0cc@0.1", "paint#c9d6df@0.1")[i]); [m.face([(*G_(u0, v0), F3 + 0.932 + i * 0.002), (*G_(u1, v0), F3 + 0.932 + i * 0.002), (*G_(u1, v1), F3 + 0.932 + i * 0.002), (*G_(u0, v1), F3 + 0.932 + i * 0.002)], "paint#3d5a7a@0.1", (0, 0, 1)) for u0, v0, u1, v1 in ((-0.48, -0.03, 0.48, -0.018), (-0.48, 0.03, 0.48, 0.042), (-0.2, -0.3, -0.19, -0.03), (0.15, -0.3, 0.16, -0.03), (0.0, 0.04, 0.01, 0.3))]
racks((-3.6, IY0, -0.18, -15.4), 3, "y", 2, 150, gap_=1.9, start=0.5, length=3.6); f.books(Frame(-7.6, S0_ - 0.09, 0), 0, 3, w=3.2, seed=66); wall_lamp_free(bx, 3)
# The director: a wide desk, a window over the whole hill, a rug, a stove that no longer burns.
f.thing("deskd", Frame(3.6, -18.0, math.pi / 2), 0, 0, 3, 2.1, 0.95, 0.77, wood_desk); f.swivel(Frame(4.6, -18.0, math.pi / 2), 0, 0, 3, 0.2, cloth="canvas#4a2f22@0.2"); rug(on(2.9, -13.4, 3), Frame(3.0, -13.6, 0), 0, 0, F3, 3.4, 2.6, "carpet#6a2a2c@0.2"); f.sofa(Frame(3.0, -11.6, 0), 0, 0, 3, 2.0, "canvas#4a2f22@0.2"); f.sofa(Frame(0.55, -10.6, math.pi / 2), 0, 0, 3, 1.6, "canvas#4a2f22@0.2"); f.thing("low", Frame(3.0, -13.2, 0), 0, 0, 3, 1.1, 0.6, 0.42, low_table)
for u in (-19.4, -17.2): f.books(Frame(E1 + 0.09, 0, math.pi / 2), u, 3, w=2.1, high=2.3, seed=int(-u * 10), wood=WALNUT)
f.plant(5.95, -20.4, 3, 1.6, 0.24, 2); m = on(3.4, -18.0, 3); m.lathe([(0.02, 0.0), (0.09, 0.05), (0.09, 0.2), (0.03, 0.26)], (3.4, -17.4, F3 + 0.77), "paint#e8c98a@0!0.6", 8); f.lines(*front(east(-20.88, -7.68), "x+"), 3, 800, rows=1); f.notice(Frame(3.2, -7.69, 0), 0.2, 3, "EVERY BED", ("SOMEBODYS", "FIRST HOME"), low=1.3)
f.office(east(-7.52, 1.37), 3, "x+", 37, people=2); f.office(east(1.53, 5.9), 3, "x+", 41); f.office(east(6.06, 10.42), 3, "x+", 43); f.office(east(10.58, 19.25), 3, "x+", 47, people=2)
