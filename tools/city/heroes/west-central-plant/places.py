# Lamps, the soldiers' set, the places a mission can name and the routes for quad-kit/walk.ts, written with the model so that they always fit it.
# ---- Lamps. The plant still makes heat for the hill: half the hall is lit, one boiler burns, the tunnels have a lamp at every turn.
def tube(x, y, z, k, long=1.3, along="x", circuit="offices", candela=430, radius=7.5, on=True, colour="#ffe6bd"):
    """A lamp under a ceiling at z, over the floor k (a height)."""
    a, c = (long / 2, 0.14) if along == "x" else (0.14, long / 2); m = b.above(x, y, k); m.box((x - a, y - c, z - 0.07), (x + a, y + c, z), "paint#fff4dc@0!0.75" if on else "paint#cfcfc6@0.2", "z+")
    if on: kit.light((x, y, z - 0.3), colour, candela, radius, circuit)
def bay(x, y, z=6.55, on=True, circuit="hall", candela=1050, radius=12, top=RF - 0.3):
    """A round lamp on a long rod over the machines."""
    m = aloft(x, y); m.tube((x, y, z + 0.34), (x, y, top), 0.014, IRON, 4, caps=False); m.lathe([(0.29, 0.0), (0.26, 0.12), (0.1, 0.26), (0.05, 0.36)], (x, y, z), IRONB, 9); m.face([(x + 0.27 * math.cos(-t * math.tau / 9), y + 0.27 * math.sin(-t * math.tau / 9), z + 0.01) for t in range(9)], "paint#fff1d2@0!0.95" if on else "paint#bdbcb2@0.2", (0, 0, -1))
    if on: kit.light((x, y, z - 0.25), "#ffe2b4", candela, radius, circuit)
for i, (x, y, on) in enumerate(((-13.6, 23.4, 1), (-6.4, 19.4, 1), (2.0, 23.4, 1), (-13.6, 14.0, 0), (2.0, 12.4, 1), (-13.6, 5.2, 1), (-4.4, 1.4, 1), (6.6, 1.4, 0), (-10.3, -7.0, 1), (3.0, -8.4, 1), (13.4, -8.4, 1), (-3.4, -15.4, 1))): bay(x, y, on=bool(on))
for i, (x, y, on) in enumerate(((1.9, -22.2, 1), (12.4, -24.6, 1), (-1.4, -31.6, 1), (8.4, -31.0, 1), (-3.8, -38.4, 1), (4.6, -38.6, 0), (14.6, -37.6, 1))): bay(x, y, circuit="generators", on=bool(on))
for x, y in ((-18.0, 11.0), (8.7, 16.2), (-17.4, -8.6)): m = b.on(x, y, F1); kit.light((x, y, F1 + 2.3), "#ffd9a2", 330, 6.5, "hall")
C1, C2, C3 = F1 - 0.3, F2 - 0.3, RF - 0.25
for x, y in ((-13.4, 31.4), (-6.0, 36.6), (1.6, 34.0), (-16.4, 40.6), (7.6, 30.6)): tube(x, y, C1, P0, circuit="water")
for x, y in ((-4.8, 31.4), (1.4, 31.4)): tube(x, y, C2, F1, circuit="lobby", candela=480)
for x in (-4.8, 1.2): m = aloft(x, 38.0); m.tube((x, 38.0, F2 + 1.3), (x, 38.0, RF - 0.3), 0.014, IRON, 4, caps=False); m.lathe([(0.0, -0.3), (0.24, -0.2), (0.3, 0.05), (0.2, 0.28), (0.04, 0.34)], (x, 38.0, F2 + 1.0), "paint#ffe8bd@0!1.0", 12); kit.light((x, 38.0, F2 + 0.7), "#ffdca4", 900, 11, "lobby")
kit.light((2.2, 39.9, F1 + 1.6), "#ffb765", 200, 5, "lobby")
for x, y, on in ((-15.4, 32.2, 1), (-10.0, 31.6, 0), (-12.0, 39.6, 1), (6.6, 31.0, 1), (6.6, 34.3, 1), (4.8, 36.6, 1), (4.8, 39.8, 1)): tube(x, y, C2, F1, on=bool(on))
for x, on in ((-9.6, 1), (-4.3, 1), (1.0, 1)): tube(x, 31.6, C3, F2, 2.0, circuit="control", candela=420)
for x, y, on in ((-1.8, 34.2, 1), (-15.8, 30.4, 1), (-15.8, 34.6, 1), (-9.8, 34.6, 0), (-12.0, 41.8, 1), (6.6, 31.0, 1), (6.6, 34.3, 1), (4.8, 38.4, 1)): tube(x, y, C3, F2, on=bool(on), circuit="offices")
for x, y, on in ((-13.6, -34.0, 1), (-13.6, -39.0, 1), (-13.4, -27.2, 1), (-13.4, -21.3, 1)): tube(x, y, C1, P0, 1.6, on=bool(on), circuit="switch")
for x, y, on in ((-10.6, -38.0, 1), (-16.0, -37.6, 1), (-14.6, -28.6, 1), (-10.6, -26.0, 0), (-13.2, -20.8, 1), (-17.2, -22.6, 0)): tube(x, y, C2, F1, on=bool(on), circuit="crew")
for x, y, on in ((-14.0, -37.0, 1), (-13.6, -25.4, 1)): tube(x, y, C3, F2, on=bool(on), circuit="crew")
def bulkhead(x, y, z, n, circuit="tunnel", candela=300):
    """A caged lamp on a tunnel's wall; n points into the tunnel."""
    m = b.on(x + n[0] * 0.5, y + n[1] * 0.5, T); F_ = Frame(x, y, math.atan2(-n[0], n[1])); F_.box(m, (-0.14, 0, z - 0.09), (0.14, 0.05, z + 0.09), IRONB, "y-"); F_.box(m, (-0.11, 0.05, z - 0.065), (0.11, 0.12, z + 0.065), "paint#ffdf9e@0!0.95", "y-"); kit.light((x + n[0] * 0.5, y + n[1] * 0.5, z - 0.1), "#ffc983", candela, 7, circuit)
for y in (-38.0, -29.0, -20.0): bulkhead(15.0, y, T + 2.5, (1, 0))
for y in (-2.0, 7.0, 16.0, 25.0): bulkhead(3.85, y, T + 2.5, (1, 0))
bulkhead(1.25, -13.0, T + 2.5, (1, 0)); bulkhead(10.4, -6.25, T + 2.5, (0, -1)); bulkhead(18.11, -11.4, T + 2.5, (-1, 0)); bulkhead(0.25, 38.4, T + 2.5, (1, 0)); bulkhead(9.3, 33.2, T + 2.5, (-1, 0)); bulkhead(-2.4, 33.25, T + 2.4, (0, 1))
for z0, z1 in ((T, (P0 + F1) / 2 - 0.2), ((P0 + F1) / 2, (F1 + F2) / 2 - 0.2), ((F1 + F2) / 2, (F2 + RF) / 2 - 0.2), ((F2 + RF) / 2, RF + 2.4)): tube(7.75, 40.0, z1, z0 if z0 > T else (T + P0) / 2, 0.8, circuit="stair", candela=300)
kit.light((-7.6, -1.0, P0 + 1.3), "#ff8a3c", 520, 6.5, "boiler"); kit.light((15.4, -2.4, F1 + 1.9), "#ffd9a2", 340, 7, "tower"); kit.light((-11.9, 39.6, RF + 2.2), "#ffb765", 240, 6, "occupied")

# ---- The army holds the plant, for whoever has the boiler has the hill. Set `occupied`.
hold = "occupied"
map_table(h, "occ.map", Frame(-9.0, 29.0), 0, 0, F2, 2, w=1.7, d=1.0); radio(h, "occ.radio", Frame(-15.0, 42.0, 0.4), 0, 0, RF, 3); crates(h, "occ.c0", Frame(-6.0, 39.6), 0, 0, F1, 1, 4, seed=3); crates(h, "occ.c1", Frame(12.6, -30.0, 0.2), 0, 0, P0, 0, 4, seed=5); crates(h, "occ.c2", Frame(-9.0, 42.6), 0, 0, RF, 3, 3, seed=8); crates(h, "occ.c3", Frame(2.6, 39.2, 0.1), 0, 0, T, 0, 4, seed=9)
for i, (x, y) in enumerate(((-9.6, -30.4), (-9.6, -28.4))): cot(h, f"occ.cot{i}", Frame(x, y, math.pi / 2), 0, 0, F1, 1, seed=20 + i)
for x, y, z, k, t, l_ in ((STREET - 3.0, 44.9, land(STREET - 3, 44.9) + 0.02, 0, 0.1, 2.2), (STREET + 3.2, 45.0, land(STREET + 3.2, 45.0) + 0.02, 0, -0.15, 2.2), (-4.6, 29.6, F1, 1, 0.0, 1.8), (6.0, -44.0, P0 - 0.02, 0, 0.0, 2.4), (12.4, -44.0, P0 - 0.02, 0, 0.1, 2.0), (16.45, -35.0, T, 0, 0.0, 1.2), (4.5, 12.0, T, 0, 0.0, 1.2), (1.0, -40.9, RF, 3, 0.0, 2.4), (13.0, -40.9, RF, 3, 0.0, 2.4)): bags(h, x, y, z, k, t, l_, 4)
hang(kit, "occ.h0", (-11.85, YT + 0.07, RF - 0.1), 2.4, 5.6, 0.0, near_wall(-11.85, YT, 8), 2, seed=2); standard(kit, s, (3.4, 45.8, land(3.4, 45.8)), 4.6, hold, ground=True)

# ---- Places.
P_ = lambda g, n, p, z, note="": kit.place(g, n, (*p, z), note); g_ = lambda *q: [(x, y, land(x, y) + 0.05) for x, y in q]
for n, p, z, note in (("Street door", (STREET, 43.0), ST, "level with the lobby"), ("West door", (-20.2, 21.45), ST, "leads to the catwalks over the hall"), ("Door of the pump gallery", (23.2, -2.8), P0 - 0.02, "steps down, east side"), ("East door", (20.2, -30.44), P0 - 0.02, ""), ("Yard", (4.4, -50.0), land(4.4, -50) + 0.05, "transformers, tanks and pipes inside a fence; the gate stands open to the south"), ("Roller door", (11.66, -43.4), P0 - 0.02, "open, 4 m wide"), ("Tunnel mouth", (16.3, -44.6), T, "at the foot of a ramp, 3 m under the yard"), ("Foot of the steel stair", (-11.6, -45.0), P0, "to the crew's floor, the loft and the roof"), ("Fuel house", Q(7.0, 3.6), QF, "a forklift, sand, tyres"), ("Oil store", Q(11.0, 3.6), QF, "")): P_("Outside", n, p, z, note)
for n, p, z, note in (("Lobby", (STREET, 33.4), F1, "the red flywheel of the first engine; coloured lines lead into the plant"), ("Behind the flywheel", (STREET, 39.6), F1, ""), ("Gallery", (-1.8, 34.2), F2, "over the lobby"), ("Drawing office", (-13.0, 32.4), F1, ""), ("Chief's room", (-14.6, 38.0), F1, "a safe"), ("Classroom", (4.6, 31.6), F1, ""), ("Washroom", (5.0, 37.2), F1, ""), ("Control room", (-4.3, 32.0), F2, "the wall of dials; its windows look over the whole hall"), ("Laboratory", (-12.0, 41.9), F2, ""), ("Archive", (-15.8, 32.4), F2, "drawings of every pipe on the hill"), ("Crew kitchen", (8.4, 32.4), F2, ""), ("Machine room of the computers", (4.4, 38.4), F2, "")): P_("Front", n, p, z, note)
for n, p, z, note in (("Before the boilers", (-7.6, 1.4), P0, "number 3 burns"), ("Behind the boilers", (-10.0, -15.4), P0, ""), ("Old boiler", (6.6, -8.2), P0, "bricked in, from 1909"), ("Chillers", (-5.6, 14.0), P0, "four, between them the pipes of the hill"), ("Catwalk, middle", (-4.4, 5.2), F1, ""), ("Catwalk over the boilers", (-10.3, -8.0), F1, ""), ("Feed pumps", (14.6, -11.0), P0, "the stair to the cellar"), ("Pump gallery", (15.0, 10.0), P0, "under the cooling towers"), ("Dry cell", (18.0, 0.8), F1, "a tower that stands still, its blades overhead"), ("Water room", (-9.0, 36.6), P0, "softeners, salt, the town's main")): P_("Plant", n, p, z, note)
for n, p, z, note in (("Turbine", (2.0, -24.0), P0, ""), ("Under the crane", (4.4, -34.0), P0, "a motor in pieces"), ("Workshop", (-3.6, -39.4), P0, ""), ("Switch room", (-13.6, -33.4), P0, "power for the hill"), ("Store", (-10.6, -26.0), P0, ""), ("Battery room", (-10.0, -21.4), P0, ""), ("Catwalk of the generators", (-7.2, -30.0), F1, ""), ("Lockers", (-9.8, -36.4), F1, ""), ("Showers", (-16.0, -36.2), F1, ""), ("Crew room", (-12.0, -28.0), F1, ""), ("Bunks", (-11.0, -21.6), F1, ""), ("Loft", (-10.0, -35.0), F2, "spare parts, a spare blade")): P_("Rear", n, p, z, note)
for n, p, z, note in (("Pipe cellar", (12.4, -10.6), T, ""), ("South tunnel", (15.8, -30.0), T, "to the yard"), ("North tunnel", (4.8, 14.0), T, ""), ("Tunnel head", (4.4, 33.0), T, "the front stair goes up from here"), ("Barred tunnel", (-3.0, 34.2), T, "to Old Main; the grating is chained")): P_("Below", n, p, z, note)
for n, p, z, note in (("Roof", (-6.0, 8.0), RF, ""), ("Roof of the rear hall", (5.0, -29.0), RF, "sees yard and road"), ("Tower deck", (11.0, 8.0), RF, "between the fans"), ("Lookout", (-10.0, 38.0), RF, "a room of open windows under the tiled hat, over the street")): P_("Roof", n, p, z, note)

# ---- Routes.
WALKS = {}; R_ = lambda z, *q: [(x, y, z) for x, y in q]
def up_front(a, c):
    out = []
    for k in range(a, c): z0, z1 = UP[k], UP[k + 1]; out += [(8.56, 34.6, z0), (8.56, 40.0, (z0 + z1) / 2), (6.94, 40.0, (z0 + z1) / 2), (6.94, 34.6, z1)]
    return out
def up_back(a, c):
    out = []
    for k in range(a, c): z0, z1 = UP[k], UP[k + 1]; out += [(-11.6, -43.14, z0), (-16.0, -43.14, (z0 + z1) / 2), (-16.0, -44.66, (z0 + z1) / 2), (-11.6, -44.66, z1)]
    return out
WALKS["street, lobby, screen, catwalks, west door"] = g_((-3.0, 50.6), (STREET, 46.4)) + R_(ST, (STREET, 43.4)) + R_(F1, (STREET, 40.2), (-4.8, 38.6), (-4.8, 34.0), (STREET, 31.0), (STREET, 27.5), (-12.0, 27.5), (-17.5, 27.4), (-17.5, 21.45)) + R_(ST, (-20.2, 21.45))
WALKS["front stair from the tunnel to the roof, lookout"] = R_(T, (4.8, 24.0), (5.2, 31.4), (6.9, 34.4)) + [(8.56, 34.6, T), (8.56, 39.9, (T + P0) / 2), (6.94, 39.9, (T + P0) / 2), (6.94, 34.6, P0)] + up_front(0, 3) + R_(RF, (8.64, 34.4), (8.64, 32.2), (0.0, 32.0), (-11.85, 33.2), (-11.85, 37.0), (-10.0, 38.0))
WALKS["steel stair at the back from the yard to the roof"] = g_((-9.0, -49.4), (-11.8, -48.0)) + [(-11.8, -45.6, P0), (-10.4, -44.6, P0), (-10.4, -43.14, P0)] + up_back(0, 3) + R_(RF, (-11.6, -40.6), (5.0, -29.0), (6.74, -20.0), (6.74, -16.0), (-2.6, -14.0), (-2.86, 27.0), (-2.86, 30.4), (-11.85, 33.2), (-11.85, 37.0))
WALKS["the plant floor: roller door, generators, boilers, chillers, water room, front stair, lobby"] = R_(P0 - 0.02, (11.66, -44.0)) + R_(P0, (11.66, -40.0), (9.6, -36.0), (4.6, -31.4), (7.0, -24.6), (4.4, -21.0), (3.6, -16.0), (1.0, -6.0), (1.0, 1.4), (-3.8, 2.4), (-6.0, 6.8), (-6.0, 20.0), (-9.2, 20.4), (-9.6, 26.0), (-13.5, 27.2), (-13.5, 30.4), (-9.6, 32.8), (3.0, 32.8), (7.4, 32.0), (8.4, 32.6)) + up_front(0, 1) + R_(F1, (4.6, 34.3), (2.4, 34.3), (0.8, 32.6))
WALKS["tunnel: ramp, cellar, north tunnel, front stair to the water room"] = g_((16.3, -57.6)) + [(16.3, MY + 0.4, MZ), (16.3, -44.0, T)] + R_(T, (15.5, -40.0), (15.5, -20.0), (16.9, -17.0), (17.0, -11.6), (13.0, -10.4), (6.6, -10.4), (5.0, -7.4), (5.6, 9.0), (5.6, 28.6), (5.2, 31.6), (6.9, 34.4)) + [(8.56, 34.6, T), (8.56, 39.9, (T + P0) / 2), (6.94, 39.9, (T + P0) / 2), (6.94, 34.6, P0)] + R_(P0, (8.4, 32.6), (6.6, 31.4), (3.0, 32.8))
WALKS["catwalks round the hall, dry cell, tower deck, roof"] = R_(P0, (2.9, -1.8)) + [(2.9, 4.6, F1)] + R_(F1, (2.9, 5.15), (8.6, 5.15), (10.6, 5.15), (13.0, 2.0), (20.9, -0.8), (21.0, -3.6)) + [(14.6, -3.6, F2)] + R_(F2, (10.4, -3.6)) + [(10.4, 3.2, RF)] + R_(RF, (10.4, 8.0))
WALKS["control room, gallery, laboratory, archive"] = R_(F2, (6.94, 34.3), (4.4, 34.2), (2.7, 34.2), (2.7, 32.4), (1.2, 32.2), (-4.0, 32.2), (-11.2, 32.0), (-11.4, 34.2), (-9.2, 34.7), (-9.2, 37.4), (-9.2, 41.8), (-14.6, 41.8), (-14.7, 38.4), (-15.4, 37.0), (-15.4, 34.8), (-14.6, 34.4), (-14.6, 32.5), (-12.9, 32.4), (-12.9, 31.2), (-11.6, 31.2), (-11.2, 32.0))
WALKS["crew's floor: steel stair, lockers, crew room, bunks, west catwalk"] = R_(P0, (-10.4, -43.14)) + up_back(0, 1) + R_(F1, (-11.6, -40.6), (-9.5, -40.4), (-9.6, -36.0), (-9.6, -32.0), (-11.6, -26.4), (-9.6, -24.4), (-9.6, -22.6), (-16.6, -21.8), (-17.5, -19.0), (-17.5, -17.0), (-17.5, 0.0), (-17.5, 21.45)) + R_(ST, (-20.2, 21.45))
WALKS["generator catwalks: stair, rooms, through the wall to the boilers"] = [(-0.4, -32.4, P0), (-7.1, -32.4, F1)] + R_(F1, (-7.1, -20.4), (-5.0, -18.9), (1.5, -18.9), (1.5, -17.2), (-17.4, -17.2), (-17.4, -13.4), (-10.3, -13.4), (-10.3, 5.15))
WALKS["switch room, store, batteries"] = R_(P0, (-6.6, -33.4), (-9.2, -33.4), (-15.8, -33.2), (-15.8, -31.0), (-16.9, -30.6), (-17.8, -28.0), (-17.4, -25.2), (-12.2, -25.3), (-12.2, -24.0), (-10.4, -23.4), (-10.0, -20.0), (-6.6, -20.0))
WALKS["round the house: street, east drive, yard, west walk"] = [(x, y, z) for x, y, z in g_((STREET, 46.4))] + R_(ST, (STREET, 43.0)) + g_((8.0, 42.9), (11.0, 41.5), (12.0, 39.9), (23.8, 39.9), (23.8, 10.0), (27.6, 0.0), (27.6, -30.0), (27.2, -45.0), (24.0, -49.0), (18.9, -49.2), (18.9, -57.1), (13.2, -57.0), (13.2, -53.4), (7.7, -50.0), (-9.0, -49.4), (-19.8, -47.0))
WALKS["fuel house"] = [(*Q(2.25, 10.6), land(*Q(2.25, 10.6))), (*Q(2.25, 6.3), QF), (*Q(4.4, 5.2), QF), (*Q(7.2, 2.4), QF), (*Q(8.95, 2.0), QF), (*Q(9.8, 2.6), QF), (*Q(9.8, 4.8), QF), (*Q(10.2, 6.2), QF), (*Q(10.6, 10.6), land(*Q(10.6, 10.6)))]
WALKS["cellar stair to the feed pumps, hall, pump gallery, out by the sunk door"] = R_(T, (9.6, -11.4), (9.7, -14.8)) + [(15.2, -14.8, (T + P0) / 2), (15.2, -13.36, (T + P0) / 2), (9.8, -13.36, P0)] + R_(P0, (9.6, -11.9), (12.0, -7.0), (8.2, -4.8), (8.4, 1.0), (11.0, 1.0), (15.4, -1.6), (20.0, -2.6)) + R_(P0 - 0.02, (23.2, -2.8)) + [(26.8, -2.8, land(26.8, -2.8) + 0.05)]
(HERE / "walks.json").write_text(json.dumps({n: [[round(float(e), 2) for e in q] for q in pts] for n, pts in WALKS.items()}, indent=1) + "\n")
