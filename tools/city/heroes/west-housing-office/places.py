# Lamps, pictures along the corridors, the soldiers' set, the places a mission can name and the routes for quad-kit/walk.ts, written with the model.
def strip_(x, y, k, along="x", circuit="corridor", on_=True, long=1.2, candela=400, radius=7.5):
    a, c = (long / 2, 0.07) if along == "x" else (0.07, long / 2); m = b.above(x, y, UP[k]); z = CL[k]; m.box((x - a, y - c, z - 0.07), (x + a, y + c, z), "paint#fff4dc@0!0.75" if on_ else "paint#cfcfc6@0.2", "z+")
    if on_: kit.light((x, y, z - 0.3), "#ffe6bd", candela, radius, circuit)
CX_, CXE, CYS, CYN = (W0 + W1) / 2, (E0 + E1) / 2, (S0_ + S1_) / 2, (N0 + N1) / 2
for k in (1, 2, 3):
    for y in (-10.6, -5.6, -0.6, 4.4, 8.6): strip_(CX_, y, k, "y", on_=(k, y) not in ((2, -5.6), (3, 4.4))); strip_(CXE, y, k, "y", on_=(k, y) not in ((2, 4.4), (1, -10.6)))
    for x in (-10.2, -4.6): strip_(x, CYS, k, on_=(k, x) != (3, -4.6)); strip_(x, CYN, k)
    for x, y in ((CX_, CYS), (CXE, CYS), (CXE, CYN)) + (((CX_, CYN),) if k > 1 else ()): exit_sign(b.above(x, y, UP[k]), x, y, CL[k] - 0.3, 0.0)
for x, y in ((-17.8, 17.0), (-12.2, 16.2), (-17.8, 13.2)): m = b.above(x, y, F1); m.lathe([(0.3, -0.12), (0.33, -0.04), (0.3, 0.0)], (x, y, CL[1]), BRASS, 12); m.face([(x + 0.29 * math.cos(-t * math.tau / 12), y + 0.29 * math.sin(-t * math.tau / 12), CL[1] - 0.12) for t in range(12)], "paint#fff1d2@0!0.95", (0, 0, -1)); kit.light((x, y, CL[1] - 0.4), "#ffe2b4", 760, 9, "lobby")
for i, (x, y, z) in enumerate(((-10.2, 8.8, 9.7), (-7.4, 3.7, 10.9), (-10.0, 3.7, 8.7), (-7.6, 8.8, 11.6), (-4.7, 3.7, 9.6))):  # globes on long rods from the two trusses
    m = b.above(x, 2.4, F3 + 0.1); m.tube((x, y, z + 0.25), (x, y, RF - 1.05), 0.011, BRASS, 4, caps=False); m.lathe([(0.0, -0.25), (0.19, -0.16), (0.25, 0.0), (0.19, 0.17), (0.05, 0.25)], (x, y, z), "paint#ffe8bd@0!1.0", 10); kit.light((x, y, z - 0.35), "#ffdca4", 820, 11, "lobby")
kit.light((-7.9, KEY + 0.9, F1 + 2.55), "#ffd9a2", 420, 6.5, "lobby"); kit.light((TX_ + 1.1, TY_ + 1.1, F1 + 1.6), "#ffc983", 260, 5, "tree")
for k, zz in ((0, 0), (1, 1), (2, 2)): kit.light((-8.6, -0.4, UP[k] + 4.0), "#ffe6bd", 300, 6.5, "stair")
for k in range(4): zm = (UP[k] + UP[k + 1]) / 2; m = near_mesh(f"sc{k}", -7.0, -10.9); F_ = Frame(-6.92, -10.9, math.pi / 2); F_.box(m, (-0.3, -0.07, zm + 2.0), (0.3, 0, zm + 2.12), "paint#fff4dc@0!0.75", "y+"); kit.light((-6.5, -10.9, zm + 1.9), "#ffe6bd", 320, 7, "stair")
for x, y, a_ in ((CX_, -9.0, "y"), (CX_, 2.6, "y"), (CX_, 9.4, "y"), (CXE, -11.4, "y"), (CXE, -4.6, "y"), (CXE, 3.4, "y"), (CXE, 9.6, "y"), (-10.0, CYS, "x"), (-5.0, CYS, "x"), (-10.6, CYN, "x"), (-5.6, CYN, "x")): low_lamp(x, y, 0, a_, circuit="corridor", on_=(x, y) not in ((CX_, 2.6), (-5.0, CYS)))
kit.light((-1.2, -10.2, RF + 2.1), "#ffe6bd", 260, 6, "stair")
# ---- Along the corridors: pictures, notices, benches, extinguishers.
WWC, WEC = Frame(W0 + 0.08, 0, math.pi / 2), Frame(E1 - 0.08, 0, -math.pi / 2); CWC, CEC = Frame(W1 - 0.08, 0, -math.pi / 2), Frame(E0 + 0.08, 0, math.pi / 2); SSC, SNC = Frame(0, S0_ + 0.08, math.pi), Frame(0, S1_ - 0.08, 0); NNC = Frame(0, N1 - 0.08, 0)
def picture(F, u, k, seed, w=0.62, high=0.84): m = on(*F(u, -0.4), k); sheet(m, F, u - w / 2 - 0.05, UP[k] + 1.2, u + w / 2 + 0.05, UP[k] + 1.3 + high, -0.012, WALNUT); art(m, F, u, -0.02, UP[k] + 1.25, seed, w, high, face_=-1)
for k in (1, 2, 3):
    for i, (F, u) in enumerate(((WWC, -9.6), (WWC, -0.9 if k != 2 else -3.0), (WEC, 10.8), (WEC, -4.2 if k != 1 else -4.6), (SSC, 7.4), (NNC, -6.2 if k > 1 else -5.0))): picture(F, u, k, k * 7 + i)
    extinguisher(on(CX_, -11.6, k), WWC, -11.4, UP[k]); extinguisher(on(CXE, -1.9, k), CEC, -2.0, UP[k])
    flyers(on(CXE, 9.8, k), WEC, -9.9, UP[k], k + 30, 1.2, 0.85); f.clock(CWC, 5.6, k) if k > 1 else None
F0W = Frame(W0 + 0.1, 0, math.pi / 2); flyers(on(CX_, -8.0, 0), F0W, -8.0, G, 41, 1.4, 0.9); extinguisher(on(CXE, 1.0, 0), Frame(E1 - 0.1, 0, -math.pi / 2), -1.0, G); extinguisher(on(CX_, 6.0, 0), F0W, 8.4, G); picture(Frame(0, S1_ - 0.1, 0), -5.4, 0, 3)

# ---- The quartermaster has moved in: the same board now says which soldier sleeps in whose room. Set `occupied`.
hold = "occupied"
map_table(h, "occ.map", Frame(-1.9, 18.2), 0, 0, F1, 1, w=1.8, d=1.0); radio(h, "occ.radio", Frame(-20.5, 11.3, 0.4), 0, 0, F3, 3); crates(h, "occ.c0", Frame(-11.8, 10.2), 0, 0, F1, 1, 4, seed=3); crates(h, "occ.c1", Frame(8.6, -8.8, 0.2), 0, 0, G, 0, 4, seed=5); crates(h, "occ.c2", Frame(-15.5, 18.3, 1.6), 0, 0, F2, 2, 3, seed=8)
for i, (x, y) in enumerate(((-20.4, -4.6), (-20.4, -2.6), (-16.4, -2.6))): cot(h, f"occ.cot{i}", Frame(x, y, math.pi / 2), 0, 0, F3, 3, seed=20 + i)
for i, (p_, t_, l_) in enumerate(((ND(-2.1, 3.9), ND.angle + 0.1, 1.9), (ND(2.2, 3.9), ND.angle - 0.1, 1.9))): bags(h, *p_, land(*p_) + 0.03, 0, t_, l_, 4)
bags(h, 14.6, -12.6, APR, 0, 0.05, 2.4, 4); bags(h, -8.0, 6.7, F1, 1, 0.0, 1.8, 4); bags(h, 22.0, -5.0, WRF, 1, 0.0, 2.0, 4); hang(kit, "occ.h0", (*ND(0, 0.07), F3 - 0.2), 2.4, 3.0, ND.angle + math.pi, "p.b1.2.0", 2, seed=2); q_ = ND(-4.4, 2.2); standard(kit, s, (*q_, land(*q_)), 4.6, hold, ground=True)

# ---- Places.
P_ = lambda g, n, p, z, note="": kit.place(g, n, (*p, z), note); g_ = lambda *q: [(x, y, land(x, y) + 0.05) for x, y in q]
for n, p, z, note in (("Corner door", ND(0, 1.6), ST, "level with the foyer"), ("Yard door", (SDOOR, -22.6), G - 0.03, "south side, to the stores"), ("Roller door", (23.46, -11.8), APR, "open, a van backs up to it"), ("Side door of the low hall", (19.1, -12.4), APR, ""), ("Yard", (15.0, -14.4), APR, "van, skip, bins"), ("Street door of the little tower", (tx, 21.6), gnd(tx, 21.6), "half way between stores and terrace"), ("Outer stair", (3.6, 20.4), gnd(3.6, 20.4), "to the terrace")): P_("Outside", n, p, z, note)
for n, p, z, note in (("Foyer", (-18.7, 15.4), F1, "on the brass key let into the floor"), ("Model of the hill", (-18.6, 14.0), F1, ""), ("Court", (-8.6, 7.0), F1, "the wall of keys, three storeys, 1,700 of them"), ("Behind the counter", (-7.0, 2.9), F1, "a door in the wall leads to the keepers' room"), ("Tree of lost keys", (-6.9, 6.6), F1, ""), ("Lower catwalk", (-8.8, 2.1), F2, "before the keys"), ("Upper catwalk", (-8.8, 2.1), F3, "before the keys"), ("Keepers' room", (-4.0, -0.4), F1, "a safe")): P_("Court", n, p, z, note)
for n, p, z, note in (("Hall of assignments", (-5.0, 15.0), F1, "a card for every bed on the hill; the drum of the room draw"), ("Model room", (-16.6, 8.4), F1, "a student's room, lit, for parents to see"), ("Contracts", (-16.0, -2.2), F1, ""), ("Class for wardens", (-9.4, -17.6), F1, ""), ("Parcels", (-3.8, -16.4), F1, "for those who had left"), ("Inspectors", (3.4, -13.6), F1, "the shelf of forbidden things"), ("Repairs desk", (1.6, -7.0), F1, ""), ("Staff kitchen", (2.6, 2.6), F1, "door to the terrace"), ("Meeting room", (1.0, 12.4), F1, "")): P_("First floor", n, p, z, note)
for n, p, z, note in (("Corner lounge", (-17.0, 13.6), F2, "sees both streets"), ("Night desk", (2.6, -0.8), F2, "somebody always answers"), ("Office floor", (-6.0, 14.0), F2, ""), ("Files", (-12.6, -15.4), F2, ""), ("Repairs, the head", (-17.6, -14.6), F2, "")): P_("Second floor", n, p, z, note)
for n, p, z, note in (("Board room", (-17.2, 12.4), F3, "over the corner door"), ("Map room", (-9.4, 14.6), F3, "the hill on a wall"), ("Plan library", (-9.4, -15.8), F3, "every floor of every hall"), ("Long room", (-17.4, -4.6), F3, "mats, a piano"), ("Director", (2.0, -15.6), F3, "")): P_("Third floor", n, p, z, note)
for n, p, z, note in (("Mattress hall", (10.0, -4.0), G, "racks to the roof, three aisles"), ("Back aisle", (23.2, 6.0), G, ""), ("Receiving", (3.0, -6.0), G, ""), ("Lost property", (-7.6, 6.2), G, "bicycles, bears, trophies"), ("Locksmith", (-11.2, -16.2), G, "blanks, two machines"), ("Porters", (-4.6, -16.6), G, ""), ("Workshop", (-17.8, -11.4), G, ""), ("Linen", (-17.0, -2.6), G, ""), ("Old contracts", (-15.6, 6.8), G, "every year since the first hall"), ("Menders", (-11.4, 14.6), G, ""), ("Boilers", (-3.0, 14.6), G, ""), ("Drivers", (1.6, -15.4), G, "")): P_("Stores", n, p, z, note)
for n, p, z, note in (("Terrace", (11.6, -0.8), WRF, "tables on the roof of the low hall"), ("Room of the little tower", (22.4, 17.4), WRF, "over the street"), ("Roof", (-7.4, -16.4), RF, "flat, behind the tiles"), ("Behind the lantern", (-7.4, 10.4), RF, "")): P_("Roofs", n, p, z, note)

# ---- Routes.
WALKS = {}; R_ = lambda z, *q: [(x, y, z) for x, y in q]
def up_a(a, c):
    out = []
    for k in range(a, c): z0, z1 = UP[k], UP[k + 1]; out += [(-12.9, -1.18, z0), (-8.4, -1.18, (z0 + z1) / 2), (-8.4, 0.44, (z0 + z1) / 2), (-12.9, 0.44, z1)]
    return out
def up_b(a, c):
    out = []
    for k in range(a, c): z0, z1 = UP[k], UP[k + 1]; out += [(-1.8, -10.05, z0), (-6.4, -10.05, (z0 + z1) / 2), (-6.4, -11.67, (z0 + z1) / 2), (-1.8, -11.67, z1)]
    return out
corner = [(*ND(0, 9.0), gnd(*ND(0, 9.0))), (*ND(0, 2.4), ST)]
WALKS["corner door, foyer, court, counter, keepers' room"] = corner + R_(F1, ND(0, -1.6), (-16.4, 14.4), (-12.9, 10.2), (-12.9, 5.8), (-3.0, 5.6), (-3.05, 3.2), (-3.05, 0.6), (-3.05, -1.0), (-1.1, -1.0))
WALKS["west stair from the stores to the third floor, both catwalks"] = R_(G, (-13.6, 4.0), (-13.6, -1.18)) + up_a(0, 3) + R_(F3, (-13.6, 2.1), (-8.0, 2.35), (-1.1, 2.1), (-1.1, 12.0), (-13.6, 12.0), (-13.6, 2.1))
WALKS["east stair from the stores to the roof, round the lantern"] = R_(G, (-1.1, -13.6), (-1.1, -10.05)) + up_b(0, 4) + R_(RF, (-1.15, -11.2), (-1.15, -7.6), (-4.4, -7.0), (-4.4, -5.0), (-4.4, -3.9), (-2.8, -3.6), (1.6, -3.6), (1.6, 11.0), (-7.4, 11.0), (-15.6, 10.0), (-15.6, 0.0), (-13.0, -6.0), (-9.6, -11.0), (-9.4, -16.4))
WALKS["first floor: the ring and the rooms on it"] = R_(F1, (-13.6, 8.0), (-13.6, -13.6), (-11.6, -13.6), (-11.6, -15.6), (-9.4, -15.6), (-9.4, -15.6), (-11.6, -15.6), (-11.6, -13.6), (-3.2, -13.6), (-3.2, -15.6), (-3.2, -13.6), (-1.1, -13.6), (1.4, -13.6), (-1.1, -13.6), (-1.1, -7.2), (1.4, -7.2), (-1.1, -7.2), (-1.1, 2.0), (1.6, 2.0), (-1.1, 2.0), (-1.1, 12.0), (-1.4, 14.6), (-5.0, 15.0), (-8.4, 14.6), (-8.4, 12.0), (-13.2, 11.4))
WALKS["staff kitchen, terrace, little tower, street"] = R_(F1, (-1.1, 2.0), (1.6, 2.0), (3.4, -0.86), (5.0, -0.86)) + R_(WRF, (6.3, -0.86), (8.8, -0.86), (8.8, 5.4), (15.9, 9.4), (18.2, 14.49), (21.8, 14.49), (22.4, 14.5)) + [(25.6, 14.45, tm), (26.2, 15.0, tm), (26.2, 18.3, TZ), (tx, 18.9, TZ)] + R_(TZ - 0.02, (tx, 20.8)) + R_(TZ, (tx, 22.4))
WALKS["outer stair, terrace, staff kitchen"] = g_((-1.0, 21.0), (3.2, 20.5)) + R_(WRF, (7.6, 20.3), (7.9, 17.0), (10.6, 9.6), (10.6, 5.4), (8.8, 3.4), (8.6, -0.86), (6.3, -0.86)) + R_(F1, (4.8, -0.86), (2.0, 1.6), (-1.1, 2.0))
WALKS["little tower down to the mattress hall, receiving, lost property, west corridor"] = R_(TZ, (tx, 22.4)) + R_(TZ - 0.02, (tx, 20.8)) + [(21.5, 18.6, TZ), (21.5, 15.0, G)] + R_(G, (21.4, 14.5), (17.8, 14.6), (9.6, 14.4), (9.6, 5.0), (6.4, 5.0), (2.6, 5.4), (0.4, 6.4), (-1.1, 6.4), (-3.4, 6.2), (-6.9, 6.2), (-12.0, 6.2), (-13.6, 6.2), (-13.6, 4.2), (-15.4, 4.2), (-15.6, 12.0), (-13.6, 12.0))
WALKS["yard, roller door, aisles, side door"] = g_((14.0, -19.6)) + R_(APR, (18.4, -14.4), (22.1, -13.0), (22.4, -11.6)) + R_(G, (22.6, -9.6), (23.2, -4.0), (23.2, 11.6), (21.8, 12.15), (18.9, 12.15), (17.6, 14.4), (16.4, 6.0), (16.4, -4.0), (14.6, -7.0), (17.0, -9.4), (19.1, -10.0)) + R_(APR, (19.1, -12.2))
WALKS["yard door, porters, locksmith, west rooms of the stores"] = g_((SDOOR, -29.0)) + R_(G, (SDOOR, -22.6), (SDOOR, -17.0), (-1.1, -16.4), (-4.2, -16.4), (-6.4, -19.4), (-8.7, -19.4), (-9.0, -16.4), (-9.0, -13.6), (-13.6, -13.6), (-16.0, -13.6), (-15.5, -10.0), (-15.5, -5.6), (-15.6, -4.6), (-13.6, -4.6))
WALKS["second floor: lounge, offices, night desk, files"] = R_(F2, (-13.6, 0.44), (-13.6, 12.0), (-16.6, 12.6), (-13.6, 12.0), (-10.9, 12.0), (-10.9, 14.2), (-1.4, 14.2), (-1.4, 12.0), (-1.1, 0.0), (1.6, 0.0), (1.8, -6.6), (1.6, 0.0), (-1.1, 0.0), (-1.1, -13.6), (-12.2, -13.6), (-12.2, -15.4), (-12.2, -13.6), (-13.6, -13.6), (-13.6, -5.6), (-15.6, -5.6))
WALKS["third floor: board room, map room, director, plans, long room"] = R_(F3, (-13.6, 0.44), (-13.6, 12.0), (-16.6, 12.4), (-13.6, 12.0), (-10.9, 12.0), (-10.9, 14.6), (-7.0, 15.2), (-5.55, 18.0), (-4.4, 18.0), (-4.0, 14.4), (-3.6, 12.0), (-1.1, 12.0), (-1.1, -4.6), (1.4, -4.6), (-1.1, -4.6), (-1.1, -13.6), (1.2, -13.8), (-1.1, -13.6), (-3.2, -13.6), (-3.2, -15.2), (-9.0, -15.4), (-12.2, -15.4), (-12.2, -13.6), (-13.6, -13.6), (-13.6, -6.0), (-15.6, -6.0))
WALKS["round the house"] = [(*ND(2.9, 1.7), ST)] + g_((-17.6, 23.35), (-15.6, 21.05), (2.4, 21.2), (5.4, 23.0), (19.6, 22.2), (29.0, 22.2), (29.0, -21.8), (17.0, -21.8), (8.3, -22.8), (-23.0, -22.8), (-23.0, 12.0), (-24.9, 14.6)) + [(*ND(-2.8, 1.7), ST)]
(HERE / "walks.json").write_text(json.dumps({n: [[round(float(e), 2) for e in q] for q in pts] for n, pts in WALKS.items()}, indent=1) + "\n")
