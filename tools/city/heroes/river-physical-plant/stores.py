# The stores: locksmith, painters, electricians, the high racks under the nave, the dock. Run by model.py.
z = G; on = lambda x, y: b.on(x, y, z); CE = 3.1
SK = Looks("paint#cfcdbf@0.18", None, None, "paint#3a3634@0.2", OAK, "paint#38413d@0.2")
P("sa.c", (AX, 1.45), (X0, 1.45), G, ROOF - 0.25, 0, [door(2.6, wide=1.15, panels="half"), glass(5.2, 1.6, 0.95, 1.2), door(10.0, wide=1.3), glass(13.0, 1.8, 0.95, 1.2), door(19.0, wide=1.3), glass(22.0, 1.8, 0.95, 1.2)], looks=SK)
P("sa.x1", (22.2, 1.53), (22.2, 10.7), G, ROOF - 0.25, 0, [door(7.6, wide=1.15)], looks=SK); P("sa.x2", (31.2, 1.53), (31.2, 10.7), G, ROOF - 0.25, 0, [door(7.6, wide=1.15)], looks=SK)
P("sa.e", (X0, -1.2), (X0, 10.7), G, ROOF - 0.25, 0, [gap(1.35, 1.7), door(8.6, wide=1.5)], looks=SK)
# ---- Locksmith: a wall of blanks, the big safe standing open, benches with cutting machines.
m = on(18, 6)
def keywall(m, F, u0, u1, v, seed, rows=7, high=1.9):
    q = random.Random(seed); F.box(m, (u0, v - 0.03, z + 0.7), (u1, v, z + 0.7 + high), "paint#6b5a40@0.2", "y+"); n = int((u1 - u0) / 0.16)
    for j in range(rows):
        for i in range(n):
            if q.random() < 0.8: a, e = F(u0 + 0.1 + i * 0.16, v - 0.034), z + 0.82 + j * (high - 0.1) / rows; r = F.way(1, 0); m.face([(a[0] - r[0] * 0.025, a[1] - r[1] * 0.025, e), (a[0] + r[0] * 0.025, a[1] + r[1] * 0.025, e), (a[0] + r[0] * 0.03, a[1] + r[1] * 0.03, e + 0.13), (a[0] - r[0] * 0.03, a[1] - r[1] * 0.03, e + 0.13)], q.choice((STEEL, "steel#b89a4a@0.1", "steel#8c6f3a@0.1", "paint#a8281e@0.1")), F.way(0, -1))
keywall(on(17, 9), N, 15.7, 20.0, 10.72, 3); keywall(on(21.8, 5), E_, *sorted((sgn(E_, 22.1, 7.2)[0], sgn(E_, 22.1, 2.6)[0])), sgn(E_, 22.1, 0)[1], 5, 6, 1.6)
lab.workbench(h, "sa.b0", N, 16.4, 9.6, 20.0, 10.3, z, 0, stuff=lambda m, w, d, t: [m.box((x - 0.2, -0.15, t), (x + 0.2, 0.15, t + 0.28), "paint#3f6a5a@0.25", "z-") or m.tube((x + 0.2, 0, t + 0.2), (x + 0.3, 0, t + 0.2), 0.07, STEEL, 8) for x in (-1.2, -0.3, 0.9)]); lab.workbench(h, "sa.b1", N, 17.4, 5.3, 20.2, 6.2, z, 0, stuff=lambda m, w, d, t: [m.tube((x, y, t), (x, y, t + 0.05), 0.045, "steel#b89a4a@0.15", 8) for x in (-1.0, -0.8, -0.5, 0.1, 0.4, 0.9) for y in (-0.2, 0.1)] + [m.box((0.2, -0.3, t), (0.7, 0.1, t + 0.02), "paint#e6dfcc@0.1", "z-")])
def safe(m, w, d, t): m.box((-w / 2, -d / 2 + 0.1, -t / 2), (w / 2, d / 2, t / 2), "paint#2d4038@0.25", "z- y-"); m.upright([(-w / 2, -t / 2), (w / 2, -t / 2), (w / 2, t / 2), (-w / 2, t / 2)], -d / 2 + 0.35, BLACK, -1); [m.box((-w / 2, -d / 2 + 0.1, e), (w / 2, -d / 2 + 0.35, e + 0.03), STEEL) for e in (-0.3, 0.1, 0.45)]; [m.box((x, -d / 2 + 0.1, -t / 2), (x + 0.09, -d / 2 + 0.36, t / 2), "paint#2d4038@0.25") for x in (-w / 2, w / 2 - 0.09)]; m.box((w / 2 - 0.02, -d / 2 - 0.8, -t / 2 + 0.05), (w / 2 + 0.14, -d / 2 + 0.1, t / 2 - 0.05), "paint#2d4038@0.25"); m.tube((w / 2 - 0.04, -d / 2 - 0.4, 0.1), (w / 2 - 0.02, -d / 2 - 0.4, 0.1), 0.14, STEEL, 10)
solid(h, "sa.safe", W_, *sgn(W_, 16.2, 6.4), z, 1.2, 0.95, 1.7, 0, "metalDoor", draw=safe); poster(on(16, 3.0), W_, *sgn(W_, 15.47, 3.6), z, ("THE GRAND", "MASTER KEY"), ("OPENS 214 DOORS", "HANGS IN THE SAFE", "ONE WEEK LATE"), 0.7, 0.95)
# ---- Painters and signs: racks of tins, a sign on the table, stencils.
rack(h, "sb.r0", N, 24.0, 10.35, z, 0, 2.6, 0.55, 2.2, "paint", 5); rack(h, "sb.r1", N, 27.2, 10.35, z, 0, 2.6, 0.55, 2.2, "paint", 6)
def signs_(m, w, d, t): m.box((-1.3, -0.5, t), (1.1, 0.3, t + 0.03), "paint#5a1f22@0.1", "z-"); [m.lathe([(0.08, 0), (0.08, 0.19), (0, 0.19)], (1.35, y, t), c, 7) for y, c in ((-0.3, "paint#8c2f27@0.2"), (0.0, WHITE), (0.3, "paint#c9a02c@0.2"))]
lab.workbench(h, "sb.t", N, 24.6, 5.0, 28.0, 6.5, z, 0, stuff=signs_); m = on(30.8, 5)
for i, (y, w_, e, t_, c) in enumerate(((3.0, 1.0, 1.9, "STOP", "paint#a8281e@0.15"), (4.3, 1.1, 1.3, "KEEP OUT", "paint#c9a02c@0.15"), (5.7, 1.3, 1.7, "LIBRARY", "paint#5a1f22@0.15"), (3.6, 1.6, 0.6, "TO THE RIVER", "paint#3a5a44@0.15"))): u, v = sgn(E_, 31.12, y); E_.box(m, (u - w_ / 2, v - 0.04, z + e), (u + w_ / 2, v, z + e + 0.45), c, "y+"); small(m, t_, E_(u, v - 0.045, z + e + 0.14), 0.18, CREAM, E_.way(1, 0), fit=w_ - 0.1)
# ---- Electricians: drums of cable, panels opened, lamps.
rack(h, "sc.r0", N, 33.4, 10.35, z, 0, 2.6, 0.55, 2.2, "parts", 8); rack(h, "sc.r1", N, 36.8, 10.35, z, 0, 2.6, 0.55, 2.2, "stores", 9); lab.workbench(h, "sc.b", N, 33.8, 5.2, 37.6, 6.2, z, 0, stuff=vice)
def reel(m, w, d, t): m.tube((-w / 2, 0, 0), (-w / 2 + 0.05, 0, 0), t / 2, "planks#a5835c@0.4", 14); m.tube((w / 2 - 0.05, 0, 0), (w / 2, 0, 0), t / 2, "planks#a5835c@0.4", 14); m.tube((-w / 2 + 0.05, 0, 0), (w / 2 - 0.05, 0, 0), t * 0.36, BLACK, 12, caps=False)
for i, (x, y) in enumerate(((32.2, 3.0), (32.2, 4.4), (39.4, 9.4))): solid(h, f"sc.reel{i}", W_, *sgn(W_, x, y), z, 0.7, 1.0, 1.0, 0, "woodDoor", draw=reel)
# ---- Lamps of the arm; the passage with notices.
for x, y in ((18.8, 6.0), (26.6, 6.0), (35.6, 6.0)): tube_lamp(h, x, y - 1.6, ROOF - 0.25, "arm", candela=620, radius=8, hang=1.2); tube_lamp(h, x, y + 2.0, ROOF - 0.25, "arm", candela=520, radius=8, hang=1.2)
for x in (18.6, 26.4, 35.0): tube_lamp(h, x, 0.1, ROOF - 0.25, "arm", candela=460, radius=8, hang=1.4)
m = on(24, 0.2); pins(m, N, 28.0, 1.37, z, 1.8, 1.0, 5); [room_sign(on(AX + s_, 0.2), N, AX + s_ + 0.95, 1.37, z, n, t) for s_, n, t in ((2.6, 1, "KEYS"), (10.0, 2, "PAINT"), (19.0, 3, "WIRES"))]; solid(h, "sa.bench", S_, -23.0, 0.85, z, 2.2, 0.4, 0.46, 0, draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), "planks#a07b4f@0.3"), [m.box((x - 0.04, -d / 2 + 0.04, -t / 2), (x + 0.04, d / 2 - 0.04, t / 2 - 0.05), CHAR, "z- z+") for x in (-0.9, 0.9)]))

# ---- The high racks: four rows with a walkway of grating down the middle at the height of a man's reach.
RX = (49.4, 53.2, 58.8, 62.6)
for i, x in enumerate(RX):
    for j, y in enumerate((4.2, 0.8, -4.6, -8.0, -14.8, -18.2, -23.6)):
        if (i, j) in ((0, 2), (3, 4), (1, 6), (2, 0)): continue
        bigrack(h, f"sr.{i}{j}", E_, *sgn(E_, x, y), z, 0, 3.3, 1.05, 3.7, 40 + i * 7 + j, fill=0.72)
for i, (x, y) in enumerate(((49.4, -4.6), (62.6, -14.6), (53.2, -23.0), (58.8, 4.4))): m = on(x, y); pallet(m, N, x, y, z, "canvas#8b6b43@0.3" if i % 2 else "sacks", 0.9, i + 2); solid(h, f"sr.p{i}", N, x, y, z, 1.2, 1.0, 1.05, 0, draw=lambda m, w, d, t: None)
plate(h, "sm", [(47.15, -34.0, 61.4, -29.0)], M, 0.22, "steelDeck", 1, "planks#8a7250@0.45", "corrugated#8d9088@0.3", step=5.0)
for i, x in enumerate((47.4, 52.2, 57.0, 61.2)): post(h, f"sm.p{i}", x, -29.2, G, M - 0.22, 0, 0.1, YELLOW if i in (1, 2) else CHAR); post(h, f"sm.q{i}", x, -33.8, G, M - 0.22, 0, 0.1, CHAR)
rest([p for p in kit.panels if p.name.startswith("sm.") and p.kind == "floor"], lambda p: nearest(cols_("sm.p", "sm.q"), p, 4), 0.55)
for i, y in enumerate((4.3, 0.2, -5.0, -10.2, -15.4, -20.6, -25.4)): post(h, f"sg.p{i}a", 55.35, y, G, M - 0.1, 0, 0.06); post(h, f"sg.p{i}b", 56.65, y, G, M - 0.1, 0, 0.06)
YS = (4.6, 0.2, -5.0, -10.2, -15.4, -20.6, -25.4, -29.0)
for i, (a, c) in enumerate(zip(YS[1:], YS)): sup = ",".join(f"sg.p{k}{t}" for k in (i, min(i + 1, 6)) for t in "ab"); grate(h, f"sg.g{i}", 55.25, a, 56.75, c, M, 1, sup, step=6.0); [fence(h, f"sg.r{i}{o}", (56 + o * 0.72, a, M), (56 + o * 0.72, c, M), 1, supports=f"sg.g{i}.0") for o in (-1, 1) if (i, o) not in ((3, 1), (4, -1))]
stair_to(h, "sg.s", (56.0, 9.0, z), (56.0, 4.6, M), 1.2, 0); stair_to(h, "sm.s", (48.05, -24.4, z), (48.05, -29.0, M), 1.15, 0); fence(h, "sm.r0", (48.75, -29.05, M), (55.2, -29.05, M), 1); fence(h, "sm.r1", (56.8, -29.05, M), (61.4, -29.05, M), 1); fence(h, "sm.r2", (47.2, -29.1, M), (47.2, -33.9, M), 1); fence(h, "sm.r4", (47.2, -33.95, M), (54.3, -33.95, M), 1); fence(h, "sm.r5", (54.3, -33.95, M), (61.3, -33.95, M), 1); fence(h, "sm.r3", (61.35, -29.1, M), (61.35, -33.2, M), 1)
# Gallery office over the dock: planning tables, the board of deliveries.
desk(h, "sm.d0", N, 51.2, -33.0, M, 1, on=True, seed=30, chair=False); rack(h, "sm.r", N, 55.4, -33.5, M, 1, 2.6, 0.5, 1.2, "books", 31, shelves=2); [solid(h, f"sm.box{i}", N, x, y, M, 1.3, 0.9, 0.9, 1, draw=lambda m, w, d, t: m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "canvas#8b6b43@0.3", "z-")) for i, (x, y) in enumerate(((58.4, -33.2), (59.9, -33.1), (60.2, -31.9)))]
# ---- The dock: three doors, levelling plates, a forklift, goods waiting.
m = on(50, -36)
for x in (45.2, 50.6, 56.0): m = on(x, -37); m.box((x - 1.1, -38.0, z), (x + 1.1, -36.0, z + 0.03), "steel#6f7274@0.5", "z-"); [m.box((x + o * 1.25 - 0.06, -37.9, z), (x + o * 1.25 + 0.06, -36.0, z + 0.05), YELLOW, "z-") for o in (-1, 1)]
forklift(h, "st.fork", 47.9, -31.4, z, 0.7); forklift(h, "st.fork2", 60.4, -20.6, z, math.pi, "paint#a8412e@0.3")
for i, (x, y) in enumerate(((53.3, -35.0), (58.0, -31.0), (43.0, -35.6))): solid(h, f"st.wait{i}", N, x, y, z, 1.3, 1.1, 1.2, 0, draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + 0.12), TIMBER), m.box((-w / 2 + 0.05, -d / 2 + 0.05, -t / 2 + 0.12), (w / 2 - 0.05, d / 2 - 0.05, t / 2), "canvas#a89a78@0.3", "z-"), m.box((-w / 2 + 0.03, -0.05, -t / 2 + 0.12), (w / 2 - 0.03, 0.05, t / 2 + 0.01), BLACK, "z-")))
# ---- West rooms: spray booth and drying racks (bump by the yard), receiving desk at the roller door.
P("sp.n", (37.3, -19.6), (46.9, -19.6), G, ROOF - 0.25, 0, [door(5.4, wide=1.3)], looks=SK) ; P("sp.e", (46.9, -28.4), (46.9, -19.6), G, ROOF - 0.25, 0, [gap(7.4, 2.2)], looks=SK)
def booth(m, w, d, t): m.box((-w / 2, d / 2 - 0.5, -t / 2), (w / 2, d / 2, t / 2), "steel#a9adaa@0.3", "z-"); [m.box((-w / 2 + 0.1 + i * (w - 0.1) / 4, d / 2 - 0.53, -t / 2 + 0.3 + j * 1.05), (-w / 2 + (i + 1) * (w - 0.1) / 4, d / 2 - 0.5, -t / 2 + 1.25 + j * 1.05), "canvas#c9b98a@0.4", "y+") for i in range(4) for j in range(2)]
solid(h, "sp.booth", W_, *sgn(W_, 37.65, -25.6), z, 4.4, 0.6, 2.7, 0, "metalSheet", draw=booth); m = on(39.2, -25.6); [m.box((x, -26.8, z + 0.0), (x + 0.05, -26.0, z + 0.9), TIMBER, "z-") for x in (39.0, 40.2)]; m.box((38.8, -27.1, z + 0.9), (40.5, -25.7, z + 0.95), "paint#6b1f2a@0.1"); [m.face([(38.6 + 0.5 * i, -28.0 + 0.7 * (i % 3), z + 0.01), (39.0 + 0.5 * i, -28.1 + 0.7 * (i % 3), z + 0.01), (39.1 + 0.5 * i, -27.7 + 0.7 * (i % 3), z + 0.01), (38.7 + 0.5 * i, -27.6 + 0.7 * (i % 3), z + 0.01)], c, (0, 0, 1)) for i, c in enumerate(("paint#6b1f2a@0.1", "paint#c9a02c@0.1", WHITE, "paint#3a5a44@0.1", "paint#2f5577@0.1"))]
def drying(m, w, d, t): [m.box((x, y, -t / 2), (x + 0.05, y + 0.05, t / 2), STEEL, "z-") for x in (-w / 2, w / 2 - 0.05) for y in (-d / 2, d / 2 - 0.05)]; [m.box((-w / 2 + 0.05, -d / 2 + 0.05, -t / 2 + 0.25 + i * 0.27), (w / 2 - 0.05, d / 2 - 0.05, -t / 2 + 0.29 + i * 0.27), ("paint#6b1f2a@0.1", "paint#d7d3c8@0.1", "paint#3f6a5a@0.1")[i % 3]) for i in range(6)]
solid(h, "sp.dry0", N, 43.4, -27.4, z, 2.2, 1.0, 1.9, 0, draw=drying); rack(h, "sp.r", N, 40.6, -20.0, z, 0, 2.6, 0.5, 2.1, "paint", 12); rack(h, "sp.r2", E_, *sgn(E_, 46.5, -26.8), z, 0, 1.6, 0.5, 2.1, "paint", 13)
solid(h, "st.desk", W_, *sgn(W_, 42.4, -5.6), z, 2.2, 0.75, 1.05, 0, draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.05), "paint#6b7a80@0.3", "z-"), m.box((-w / 2, -d / 2 - 0.04, t / 2 - 0.05), (w / 2, d / 2, t / 2), PLY), lab.monitor(Frame(0, 0, math.pi), m, 0.4, 0, t / 2, 0, 0.5, False))); board(on(43, -14), S_, *sgn(S_, 38.6, -12.95), z, 2.2, 0.9, ["RECEIVING", "RING AND WAIT", "NOBODY CAME ON THE 24TH"], WHITE, "paint#6d2c2c@0.1", 0.14, 1.5)
# ---- East side: long pipes on arms along the wall, the stair up to the hill door, the returns room.
def arms(m, w, d, t): [m.box((x - 0.05, d / 2 - 0.1, -t / 2), (x + 0.05, d / 2, t / 2), "paint#2f5577@0.3", "z-") or [m.box((x - 0.04, -d / 2, e), (x + 0.04, d / 2 - 0.1, e + 0.08), "paint#2f5577@0.3") for e in (-0.9, -0.2, 0.5)] for x in (-w / 2 + 0.4, 0, w / 2 - 0.4)]; q = random.Random(int(w * 10)); [m.tube((-w / 2 + q.uniform(0, 0.4), -d / 2 + 0.1 + i * 0.14, e + 0.14), (w / 2 - q.uniform(0, 0.4), -d / 2 + 0.1 + i * 0.14, e + 0.14), 0.05, q.choice((STEEL, "rust#7a5a44@0.5", WHITE, PIPE["raw"])), 6) for e in (-0.9, -0.2, 0.5) for i in range(5)]
for i, y in enumerate((5.8, -0.8, -7.4, -24.6)): solid(h, f"st.arm{i}", E_, *sgn(E_, 70.65, y), z, 5.4, 0.85, 2.6, 0, "metalSheet", draw=arms)
m = on(69, -18); board(m, E_, *sgn(E_, 71.08, -15.2), z, 1.6, 0.6, ["UP THE HILL"], "paint#3a5a44@0.1", CREAM, 0.18, 1.7)
P("sx.n", (61.9, -38.1), (71.0, -38.1), G, ROOF - 0.25, 0, [gap(3.0, 2.4)], looks=SK); m = on(66, -42)
def chairs_(m, w, d, t):
    q = random.Random(int(w * 100))
    for i in range(round(w / 0.55)):
        x = -w / 2 + 0.28 + i * 0.55; n = q.randint(3, 6)
        for j in range(n): e = -t / 2 + 0.42 + j * 0.13; m.box((x - 0.2, -0.2, e), (x + 0.2, 0.2, e + 0.03), "paint#5a1f22@0.25"); m.box((x - 0.2, 0.18 + j * 0.02, e + 0.03), (x + 0.2, 0.21 + j * 0.02, e + 0.4), "paint#5a1f22@0.25", "z-")
        [m.box((x + a - 0.012, b_ - 0.012, -t / 2), (x + a + 0.012, b_ + 0.012, -t / 2 + 0.42), STEEL, "z- z+") for a in (-0.18, 0.18) for b_ in (-0.18, 0.18)]
solid(h, "sx.ch0", N, 68.6, -45.0, z, 3.8, 0.8, 1.5, 0, draw=chairs_); solid(h, "sx.ch1", N, 67.6, -42.4, z, 2.2, 0.8, 1.4, 0, draw=chairs_); [solid(h, f"sx.desk{i}", N, x, y, z, 1.5, 0.75, 1.5, 0, draw=lambda m, w, d, t: [m.box((-w / 2, -d / 2, -t / 2 + 0.7 + k * 0.76), (w / 2, d / 2, -t / 2 + 0.74 + k * 0.76), OAK) or [m.box((x - 0.03, y - 0.03, -t / 2 + k * 0.76), (x + 0.03, y + 0.03, -t / 2 + 0.7 + k * 0.76), CHAR, "z- z+") for x in (-0.7, 0.7) for y in (-0.33, 0.33)] for k in range(2)]) for i, (x, y) in enumerate(((63.4, -45.0), (65.0, -45.0)))]
for i, (x, y) in enumerate(((51.3, 2.5), (60.7, 2.5), (51.3, -6.5), (60.7, -6.5), (51.3, -16.5), (60.7, -16.5), (51.3, -25), (60.7, -25))): highbay(h, x, y, NR - 0.6, "stores", 1500, 12, drop=0.7, light=i not in (3, 4))
for x, y in ((43.4, 5.0), (43.4, -8.5), (42.6, -24.0), (68.4, 3.0), (68.4, -10.0), (68.4, -26.0), (66.4, -42.0), (44.0, -34.0), (54.0, -35.4)): tube_lamp(h, x, y, ROOF - 0.25 if y > -29 or x > 62 else M - 0.22, "stores", candela=640, radius=9, hang=0.8 if y > -29 or x > 62 else 0)
# Steps of steel from the roof of the arm to the roof of the garage.
stair_to(h, "ga.up", (18.3, 6.0, ROOF), (15.75, 6.0, GTOP + 0.05), 1.2, 2)
