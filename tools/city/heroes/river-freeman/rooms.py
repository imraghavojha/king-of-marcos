# Freeman: the brick laboratories. Collection, lobby, teaching and research rooms, the preparators, the boats. Run by model.py.
z, CE = G, 3.25
TALL = ROOF - 0.25
LK, DARKL = Looks("paint#d6d3c5@0.14", None, None, "paint#4a4138@0.15", OAK, "paint#38413d@0.2"), Looks("paint#22383d@0.2", None, None, "paint#17272a@0.2", OAK, "paint#17272a@0.2")
xc = lambda x: x - 3.4; xn = lambda x: x - 9.53
P("g.cs", (3.4, -2.7), (37.7, -2.7), G, TALL, 0, [door(xc(7.6), wide=1.15, panels="slim"), door(xc(14.9), wide=1.15), door(xc(21.4), wide=1.15), door(xc(28.6), wide=1.4, panels="six")], looks=LK)
P("g.cn", (9.53, -0.3), (37.7, -0.3), G, TALL, 0, [door(xn(11.3), wide=1.15), gap(xn(20.2), 5.0), door(xn(25.2), wide=1.1), door(xn(31.9), wide=1.1), door(xn(35.2), wide=1.1)], looks=LK)
P("x.lib", (16.0, -0.22), (16.0, 13.9), G, TALL, 0, [door(8.6, wide=1.5, panels="half")], looks=LK); P("x.teach", (23.4, -0.22), (23.4, 13.9), G, TALL, 0, [door(8.6, wide=1.5, panels="half")], looks=LK)
P("y.off", (23.48, 5.2), (37.7, 5.2), G, TALL, 0, [door(11.0, wide=1.1)], looks=LK); P("x.o1", (28.6, -0.22), (28.6, 5.12), G, TALL, 0, [], looks=LK); P("x.o2", (33.4, -0.22), (33.4, 5.12), G, TALL, 0, [door(4.2, wide=1.1)], looks=LK)
P("x.aq", (12.0, -14.18), (12.0, -2.78), G, TALL, 0, [door(8.4, wide=1.15)], looks=LK); P("x.lab", (20.0, -14.18), (20.0, -2.78), G, TALL, 0, [door(4.0, wide=1.15)], looks=LK); P("x.gear", (27.2, -14.18), (27.2, -2.78), G, TALL, 0, [door(8.6, wide=1.3, panels="six")], looks=LK)
on = lambda x, y: b.on(x, y, z)

# ---- Lobby: the sturgeon under the high ceiling, a desk, a case, the way to the water.
m = b.above(19.7, 7, 4)
fish(m, (19.9, 7.2, 3.75), (0.35, 1, 0.12), 3.1, "paint#5d5b4a@0.2", BELLY, 0.115, 0.17, whiskers=True, armour=True, n=12, sides=10); [m.tube((19.9 + o * 0.3, 7.2 + o * 0.86, 3.95 + o * 0.1), (19.9 + o * 0.3, 7.2 + o * 0.86, TALL), 0.008, STEEL, 4, caps=False) for o in (-1, 1)]
def reception(m, w, d, t):
    b_ = -t / 2; m.box((-w / 2, -d / 2, b_), (w / 2, d / 2, t / 2 - 0.05), PINE, "z-"); m.box((-w / 2 - 0.04, -d / 2 - 0.05, t / 2 - 0.05), (w / 2 + 0.04, d / 2, t / 2), "granite#4b5550@0.1"); m.text("FREEMEN", (0, -d / 2 - 0.005, -0.12), 0.24, GREEN, 0.02, right=(1, 0, 0), fit=w - 0.3); G0 = Frame(0, 0, math.pi); lab.monitor(G0, m, -0.5, 0.0, t / 2, 0.1, 0.5, False); m.box((0.5, -0.1, t / 2), (0.8, 0.14, t / 2 + 0.03), WHITE, "z-")
solid(h, "lobby.desk", E_, *sgn(E_, 21.6, 7.9 - 4.6), z, 2.4, 0.75, 1.08, 0, draw=reception); swivel(on(22.5, 3.3), E_, *sgn(E_, 22.55, 3.4), z, 0.2)
def case(m, w, d, t):
    b_ = -t / 2; m.box((-w / 2, -d / 2, b_), (w / 2, d / 2, b_ + 0.75), PINE, "z-"); [m.box((x - 0.02, y - 0.02, b_ + 0.75), (x + 0.02, y + 0.02, t / 2 - 0.05), CHAR, "z- z+") for x in (-w / 2 + 0.02, w / 2 - 0.02) for y in (-d / 2 + 0.02, d / 2 - 0.02)]; m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), CHAR); q = random.Random(5)
    for i in range(5): x = -w / 2 + 0.25 + i * (w - 0.5) / 4; m.box((x - 0.12, -0.1, b_ + 0.75), (x + 0.12, 0.1, b_ + 0.8 + 0.06 * (i % 2)), "canvas#d9d2bf@0.1", "z-"); fish(m, (x, 0, b_ + 0.93 + 0.06 * (i % 2)), (0.3, -1, 0) if i % 2 else (-1, -0.2, 0), 0.17 + 0.02 * i, q.choice((OLIVE, "paint#3f4a4c@0.1", "paint#7a5a34@0.1")), n=6, sides=6)
solid(h, "lobby.case", W_, *sgn(W_, 16.5, 3.5), z, 2.2, 0.55, 1.75, 0, draw=case); sofa(h, "lobby.sofa", W_, *sgn(W_, 16.55, 11.8), z, 0, 2.0, "canvas#3f5a50@0.25"); plant(on(16.7, 13.4), 16.6, 13.4, z, 1.6, 0.24, 5); plant(on(22.9, 13.3), 22.8, 13.3, z, 1.4, 0.22, 7)
aquarium(h, "lobby.tank", E_, *sgn(E_, 23.02, 12.0), z, 0, 1.8, 1, 3, 0.35); poster(on(16.2, 6), W_, *sgn(W_, 16.08, 6.0), z, ("THE", "STURGEON"), ("3.1 METRES", "CAST OF 1931", "PLEASE DO NOT", "TOUCH THE FINS"), 0.7, 1.0); poster(on(23.2, 6.6), E_, *sgn(E_, 23.32, 6.4), z, ("LIFE OF", "THE RIVER"), ("BLIND SALABANDER", "FOUNTAIN DARTER", "RIVER GRASS"), 0.7, 1.0); clock(on(23.2, 2), E_, *sgn(E_, 23.32, 1.4), z, 2.7)
b.lamp(19.8, 4.0, TALL, 0.6, 0.6, "lobby", 900, 10, hang=0.9); b.lamp(19.8, 10.8, TALL, 0.6, 0.6, "lobby", 900, 10, hang=0.9)

# ---- The collection: jars from floor to head height, in an L round the tower. Glass eyes by the hundred.
for i, y in enumerate((8.2, 10.2, 12.2)): jars(h, f"jars{i}", N, 5.4, y, z, 0, 2.6, 2.1, 0.52, i + 1)
for i, (x, y) in enumerate(((10.2, 3.6), (12.1, 3.6))): jars(h, f"jarsb{i}", E_, *sgn(E_, x + 0.2, y), z, 0, 2.6, 2.1, 0.52, 11 + i)
jars(h, "jars.eyes", N, 9.4, 13.6, z, 0, 2.4, 1.9, 0.36, 21, both=False, kind="eyes", wood=PINE); jars(h, "jars.wall", W_, *sgn(W_, 3.78, 7.6), z, 0, 2.4, 1.9, 0.36, 22, both=False, wood=PINE)
def reading(m, w, d, t):
    m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), PINE); [m.box((x - 0.04, y - 0.04, -t / 2), (x + 0.04, y + 0.04, t / 2 - 0.05), PINE, "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1) for y in (-d / 2 + 0.1, d / 2 - 0.1)]; q = random.Random(9)
    m.box((-0.75, -0.3, t / 2), (-0.2, 0.1, t / 2 + 0.03), "paint#e8e2d0@0.08", "z-"); m.box((-0.18, -0.3, t / 2), (0.35, 0.1, t / 2 + 0.025), "paint#e8e2d0@0.08", "z-"); jar(m, 0.75, 0.0, t / 2, 0.08, 0.3, "fish", q, whole=True); jar(m, 0.98, 0.15, t / 2, 0.07, 0.24, "eyes", q, whole=True); scope(m, -1.0, 0.1, t / 2); fish(m, (0.1, 0.33, t / 2 + 0.05), (-1, 0, 0), 0.34, SILVER, n=6, sides=6)
solid(h, "coll.table", N, 12.6, 9.6, z, 2.6, 1.1, 0.76, 0, draw=reading); [chair(on(x, 9), N, x, 8.7, z, t) for x, t in ((12.0, 0.2), (13.2, -0.15))]; [chair(on(x, 10.5), N, x, 10.5, z, math.pi + t) for x, t in ((12.2, 0.3), (13.4, 0.0))]
def types(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#5f6f62@0.2", "z-")
    for i in range(3):
        for j in range(7): x0, e0 = -w / 2 + 0.03 + i * (w - 0.04) / 3, -t / 2 + 0.06 + j * (t - 0.08) / 7; m.box((x0, -d / 2 - 0.012, e0), (x0 + (w - 0.04) / 3 - 0.02, -d / 2, e0 + (t - 0.08) / 7 - 0.02), "paint#6f8072@0.2", "y+"); m.upright([(x0 + 0.1, e0 + 0.06), (x0 + 0.24, e0 + 0.06), (x0 + 0.24, e0 + 0.1), (x0 + 0.1, e0 + 0.1)], -d / 2 - 0.013, WHITE, -1)
solid(h, "coll.types", E_, *sgn(E_, 15.65, 11.7), z, 1.8, 0.5, 1.35, 0, "metalSheet", draw=types); solid(h, "coll.types2", E_, *sgn(E_, 15.65, 4.0), z, 1.8, 0.5, 1.35, 0, "metalSheet", draw=types)
m = on(15.3, 11.7); fish(m, (15.6, 11.7, z + 1.5), (0, 1, 0), 0.8, "paint#6b5d3a@0.2", n=8); m.box((15.5, 11.2, z + 1.35), (15.75, 12.2, z + 1.38), PINE, "z-")
W2 = on(9.8, 5); poster(W2, W_, *sgn(W_, 9.55, 3.4), z, ("EYES", "SORTED"), ("BY THE COLOUR", "OF THE RING"), 0.6, 0.8); room_sign(on(11, -0.6), N, 12.15, -0.36, z, 101, "COLLECTION")
for x, y in ((5.6, 9.2), (5.6, 11.4), (9.2, 9.0), (12.6, 9.6), (12.4, 2.6), (13.6, 12.6)): b.lamp(x, y, TALL, 1.2, 0.3, "collection", 560, 7, "#ffe9c6", hang=1.6)

# ---- Aquarium room: dark walls, lit water.
for i, (F, x, y) in enumerate(((N, 5.4, -7.6), (N, 5.4, -10.4), (N, 9.2, -7.6), (N, 9.2, -10.4))): aquarium(h, f"aq{i}", F, x, y, z, 0, 2.7, 2, i + 10)
aquarium(h, "aq5", S_, *sgn(S_, 8.8, -13.82), z, 0, 2.7, 2, 32)
[kit.light((x, y, z + 1.3), "#8fd0c4", 300, 5, "aquaria") for x, y in ((5.4, -9.0), (9.2, -9.0), (7.3, -12.4), (7.3, -6.0))]
def blower(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#4f86a8@0.25", "z-"); m.tube((-0.2, 0, t / 2), (-0.2, 0, t / 2 + 0.3), 0.05, PIPE["air"], 6)
solid(h, "aq.blower", W_, *sgn(W_, 3.8, -4.4), z, 0.8, 0.55, 0.7, 0, "metalSheet", draw=blower); rack(h, "aq.rack", N, 10.6, -3.1, z, 0, 1.6, 0.5, 1.9, "food", 12)
m = on(6, -3.4); board(m, N, 5.4, -2.78, z, 1.3, 0.6, ["LIGHTS LOW", "THEY ARE AWAKE", "WHEN YOU ARE NOT"], "paint#17272a@0.1", "paint#8fd0c4@0", 0.09, 1.55)

# ---- Research laboratory: two benches, a hood, a cold cabinet, the door to the terrace.
def bench1(m, w, d, t): q = random.Random(int(w * 10)); [scope(m, x, 0.08, t, q.uniform(-0.4, 0.4)) for x in (-w / 2 + 0.5, w / 2 - 0.6)]; glassware(m, 0, 0.0, t, 9, q, w * 0.25); m.box((-0.05, -0.28, t), (0.3, -0.05, t + 0.02), WHITE, "z-"); m.box((-w / 2, -0.03, t + 0.42), (w / 2, 0.03, t + 0.45), STEEL); [m.box((x - 0.02, -0.02, t), (x + 0.02, 0.02, t + 0.42), STEEL, "z- z+") for x in (-w / 2 + 0.03, 0, w / 2 - 0.03)]; glassware(m, 0, 0, t + 0.45, 8, q, w * 0.42)
for i, y in enumerate((-6.6, -9.8)): lab.workbench(h, f"res.b{i}", N, 13.6, y - 0.5, 17.6, y + 0.5, z, 0, top="granite#3f4543@0.1", stuff=bench1); m = on(15, y); [m.lathe([(0.17, 0.6), (0.18, 0.66), (0, 0.66)], (x, y - 0.85, z), BLACK, 9) or m.tube((x, y - 0.85, z + 0.05), (x, y - 0.85, z + 0.6), 0.025, STEEL, 5) or m.lathe([(0.2, 0), (0.03, 0.06)], (x, y - 0.85, z), CHAR, 6) for x in (14.4, 16.4)]
def hood(m, w, d, t):
    b_ = -t / 2; m.box((-w / 2, -d / 2, b_), (w / 2, d / 2, b_ + 0.88), "paint#c9cdc6@0.15", "z-"); m.box((-w / 2, -d / 2, b_ + 0.88), (-w / 2 + 0.1, d / 2, t / 2), "paint#c9cdc6@0.15", "z-"); m.box((w / 2 - 0.1, -d / 2, b_ + 0.88), (w / 2, d / 2, t / 2), "paint#c9cdc6@0.15", "z-"); m.box((-w / 2 + 0.1, -d / 2, t / 2 - 0.45), (w / 2 - 0.1, d / 2, t / 2), "paint#c9cdc6@0.15", "x- x+"); m.upright([(-w / 2 + 0.1, b_ + 0.88), (w / 2 - 0.1, b_ + 0.88), (w / 2 - 0.1, t / 2 - 0.45), (-w / 2 + 0.1, t / 2 - 0.45)], d / 2 - 0.1, "paint#a9aea8@0.2", -1); glassware(m, 0, 0.05, b_ + 0.88, 6, random.Random(3), 0.5); m.box((-w / 2 + 0.1, -d / 2 + 0.02, t / 2 - 0.75), (w / 2 - 0.1, -d / 2 + 0.05, t / 2 - 0.42), "paint#9fb4b6@0.03"); m.tube((0, 0.1, t / 2), (0, 0.1, CE - z - t / 2), 0.13, ZINC, 9, caps=False)
solid(h, "res.hood", W_, *sgn(W_, 12.5, -10.9), z, 1.7, 0.85, 2.25, 0, "metalSheet", draw=hood)
def cold(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), WHITE, "z-"); [m.box((x - 0.02, -d / 2 - 0.05, -0.2), (x + 0.02, -d / 2, 0.35), STEEL) for x in (-0.06, 0.06)]; m.upright([(-0.004, -t / 2 + 0.08), (0.004, -t / 2 + 0.08), (0.004, t / 2 - 0.05), (-0.004, t / 2 - 0.05)], -d / 2 - 0.003, BLACK, -1); small(m, "MINUS 80", (0.35, -d / 2 - 0.004, 0.75), 0.07, "paint#a33a2c@0.1", (1, 0, 0), fit=0.5)
solid(h, "res.cold", E_, *sgn(E_, 19.5, -7.2), z, 1.4, 0.8, 2.0, 0, "metalSheet", draw=cold); sinks(h, "res.sink", E_, sgn(E_, 0, -5.4)[0] - 0.8, sgn(E_, 0, -5.4)[0] + 0.8, 19.9, z, 0); pins(on(19, -3), N, 18.3, -2.78, z, 1.8, 1.0, 4); extinguisher(on(19.8, -12), E_, *sgn(E_, 19.92, -12.4), z)
for x in (14.2, 17.4): tube_lamp(h, x, -8.2, CE, "research", "y", 1.4, 620, 8); tube_lamp(h, x, -4.3, CE, "research", candela=380, radius=6)

# ---- Preparators: casts, bones, skins, a wall of finished fish; the trays of glass eyes stand here too.
def prep(m, w, d, t):
    q = random.Random(4); fish(m, (-0.7, 0.05, t + 0.13), (1, 0, 0), 1.1, "paint#cfc9b8@0.2", "paint#cfc9b8@0.2", n=8); [jar(m, 0.3 + i * 0.22, 0.2, t, 0.075, 0.2, "eyes", q, whole=True) for i in range(4)]; m.box((0.35, -0.3, t), (0.95, -0.05, t + 0.03), PINE, "z-")
    for i in range(12): a = (0.42 + (i % 6) * 0.09, -0.24 + 0.12 * (i // 6)); m.lathe([(0.022, 0.0), (0.02, 0.02), (0.0, 0.028)], (a[0], a[1], t + 0.03), "paint#efeadc@0", 7); m.lathe([(0.012, 0.0265), (0.0, 0.031)], (a[0], a[1], t + 0.03), ("paint#c9962a@0", "paint#4f6d4a@0", "paint#8a5a22@0")[i % 3], 6)
    [m.lathe([(0.03, 0), (0.03, 0.09), (0, 0.09)], (-1.25 + i * 0.08, 0.3, t), c, 6) for i, c in enumerate(("paint#5c6442@0", "paint#a33a2c@0", "paint#c9a243@0", "paint#33496b@0", WHITE))]
lab.workbench(h, "prep.bench", N, 21.6, -9.4, 24.8, -8.4, z, 0, stuff=prep); lab.workbench(h, "prep.side", E_, *sgn(E_, 26.5, -13.8), *sgn(E_, 27.05, -10.6), z, 0, stuff=lambda m, w, d, t: ([m.box((x - 0.12, -0.15, t), (x + 0.12, 0.1, t + 0.16), c, "z-") for x, c in ((-1.2, "paint#cfc9b8@0.3"), (-0.8, PINE), (0.1, "paint#cfc9b8@0.3"))], glassware(m, 0.9, 0, t, 5, random.Random(8), 0.3)))
m = on(23, -3); q = random.Random(12)
for i, (x, e, l, c) in enumerate(((24.0, 1.55, 0.9, OLIVE), (25.3, 1.5, 0.7, SILVER), (24.6, 2.1, 1.2, "paint#4d5a44@0.15"), (26.2, 2.15, 0.8, "paint#7a5a34@0.15"), (23.2, 2.2, 0.6, SILVER), (26.4, 1.45, 0.5, "paint#33496b@0.15"))): m.box((x - l * 0.55, -2.83, z + e - 0.16), (x + l * 0.55, -2.79, z + e + 0.16), "planks#4b3527@0.2", "y+"); fish(m, (x, -2.93, z + e), (-1, 0, 0.05), l, c, whiskers=i == 2, n=8)
rack(h, "prep.rack", W_, *sgn(W_, 20.4, -6.2), z, 0, 2.2, 0.55, 2.0, "paint", 6); rack(h, "prep.casts", S_, *sgn(S_, 23.6, -13.85), z, 0, 2.4, 0.55, 1.05, "props", 14, shelves=2); tools(on(26.9, -12), E_, *sgn(E_, 27.12, -12.2), z, 2.4, 1.1, 5, 1.2); fish(on(23.5, -11.4), (23.4, -11.6, 2.6), (1, 0.1, 0.0), 1.9, "paint#d8d2c0@0.15", "paint#d8d2c0@0.15", 0.1, whiskers=True, armour=True); on(23.5, -11.4).tube((23.4, -11.6, 2.75), (23.4, -11.6, CE), 0.006, STEEL, 4)
for y in (-5.2, -9.0, -12.4): tube_lamp(h, 23.6, y, CE, "prep", candela=600, radius=8)

# ---- Boats and gear: the river boat on its trailer before the roller door, the canoe on the wall, waders, nets, engines.
boat(h, "boat", S_, -32.2, 9.7, z, 0); m = on(32, -8)
def canoe(m, w, d, t): boat_ = [(-w / 2, 0), (-w * 0.32, -0.36), (0, -0.43), (w * 0.32, -0.36), (w / 2, 0), (w * 0.32, 0.36), (0, 0.43), (-w * 0.32, 0.36)]; k = [(x * 0.94, y * 0.55) for x, y in boat_]; [m.quad((*k[i], -0.17), (*k[(i + 1) % 8], -0.17), (*boat_[(i + 1) % 8], 0.17), (*boat_[i], 0.17), "paint#a8412e@0.25", (boat_[i][0] + boat_[(i + 1) % 8][0], (boat_[i][1] + boat_[(i + 1) % 8][1]) * 6, 0)) for i in range(8)]; m.face([(x, y, -0.17) for x, y in k], "paint#a8412e@0.25", (0, 0, -1)); [m.quad((*k[i], -0.15), (*k[(i + 1) % 8], -0.15), (*boat_[(i + 1) % 8], 0.17), (*boat_[i], 0.17), PINE, (-boat_[i][0] - boat_[(i + 1) % 8][0], (-boat_[i][1] - boat_[(i + 1) % 8][1]) * 6, 0)) for i in range(8)]; m.face([(x, y, -0.15) for x, y in k], PINE, (0, 0, 1))
def canoes(m, w, d, t): [m.box((x - 0.04, y - 0.04, -t / 2), (x + 0.04, y + 0.04, t / 2), TIMBER, "z-") for x in (-1.3, 1.3) for y in (-0.42, 0.42)]; [m.box((x - 0.04, -0.46, e - 0.06), (x + 0.04, 0.46, e), TIMBER) for x in (-1.3, 1.3) for e in (-t / 2 + 0.35, -t / 2 + 1.05)]; [(lambda T_: canoe(T_, 4.4, 0.8, 0.34))(Lift(m, (0, 0, -t / 2 + e + 0.17))) for e in (0.35, 1.05)]
class Lift:
    """Draws on another mesh a little way off."""
    def __init__(self, m, d): self.m, self.d = m, d
    def face(self, pts, mat, n=None): self.m.face([add(p, self.d) for p in pts], mat, n)
    def quad(self, a, c, e, g, mat, n=None): self.face([a, c, e, g], mat, n)
solid(h, "canoes", E_, *sgn(E_, 37.1, -9.4), z, 4.4, 1.0, 1.6, 0, "woodPost", draw=canoes); waders(m, W_, *sgn(W_, 27.28, -10.4), z, 6, 4); [net(m, W_, sgn(W_, 0, y)[0], sgn(W_, 27.28, 0)[1], z, 2.0 + 0.1 * i) for i, y in enumerate((-12.9, -12.4, -4.0))]
rack(h, "gear.rack", N, 34.6, -3.1, z, 0, 2.6, 0.6, 2.1, "stores", 17); rack(h, "gear.rack2", S_, *sgn(S_, 36.0, -13.8), z, 0, 2.2, 0.6, 1.9, "parts", 18)
def engines(m, w, d, t): m.box((-w / 2, -0.05, t / 2 - 0.5), (w / 2, 0.05, t / 2 - 0.4), TIMBER); [m.beam((x, -0.3, -t / 2), (x, 0, t / 2 - 0.4), 0.06, 0.09, TIMBER) or m.beam((x, 0.3, -t / 2), (x, 0, t / 2 - 0.4), 0.06, 0.09, TIMBER) for x in (-w / 2 + 0.05, w / 2 - 0.05)]; [m.box((x - 0.14, -0.24, t / 2 - 0.38), (x + 0.14, 0.14, t / 2), c) or m.box((x - 0.05, -0.12, -t / 2 + 0.12), (x + 0.05, -0.03, t / 2 - 0.38), CHAR) for x, c in ((-0.55, "paint#1f2a33@0.15"), (0.1, "paint#a33a2c@0.2"))]
solid(h, "gear.engines", N, 29.4, -13.4, z, 1.6, 0.6, 1.25, 0, "woodPost", draw=engines); m = on(35.8, -6.4); [drum(m, x, y, z, c) for x, y, c in ((36.9, -5.0, "paint#a33a2c@0.3"), (36.9, -5.7, "paint#2f5577@0.3"))]; coil(m, 34.6, -6.2, z, 0.3, "paint#d0a21f@0.2"); [m.lathe([(0.2, 0), (0.24, 0.02), (0.24, 0.3), (0.2, 0.3)], (35.2, -12.0, z), "paint#c2521d@0.3", 10)]
board(on(28, -7), W_, *sgn(W_, 27.28, -7.6), z, 1.2, 0.8, ["BOATS OUT", "ONE  RETURNED", "TWO  --", "THREE  --"], "paint#26332e@0.1", CREAM, 0.1, 1.5)
for x, y in ((30.2, -8), (34.6, -8)): highbay(h, x, y, TALL, "gear", 1300, 11, drop=0.6)

# ---- Teaching laboratory, offices, washrooms, the corridor.
def class_(m, w, d, t): q = random.Random(int(w * 7)); [scope(m, x, o * 0.25, t, 0 if o < 0 else math.pi) for x in (-w / 2 + 0.6, 0, w / 2 - 0.6) for o in (-1, 1)]; [m.box((x - 0.12, o * 0.4 - 0.08, t), (x + 0.12, o * 0.4 + 0.08, t + 0.01), WHITE, "z-") for x in (-w / 2 + 1.1, w / 2 - 1.1) for o in (-1, 1)]; glassware(m, 0.6, 0, t, 4, q, 0.3)
for i, x in enumerate((27.2, 31.2, 35.0)):
    lab.workbench(h, f"class{i}", N, x - 1.5, 8.0, x + 1.5, 9.3, z, 0, top="granite#3f4543@0.1", stuff=class_); m = on(x, 9); [m.lathe([(0.17, 0.58), (0.17, 0.62), (0, 0.62)], (a, y, z), PINE, 8) or [m.beam((a + 0.1 * math.cos(k), y + 0.1 * math.sin(k), z + 0.58), (a + 0.18 * math.cos(k), y + 0.18 * math.sin(k), z), 0.022, 0.022, CHAR, caps=False) for k in (0.5, 2.6, 4.7)] for a in (x - 0.9, x, x + 0.9) for y in (7.6, 9.75)]
board(on(29, 5.6), S_, -29.4, -5.28, z, 3.4, 1.15, ["COUNT THE GILLS", "DRAW WHAT YOU SEE", "NOT WHAT YOU KNOW"], "paint#eef0ec@0.05", "paint#2a4a6a@0.05", 0.16, 1.0); solid(h, "class.lectern", S_, *sgn(S_, 26.2, 6.1), z, 1.8, 0.7, 0.92, 0, draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), PINE, "z-"), scope(m, -0.5, 0, t / 2), glassware(m, 0.4, 0, t / 2, 5, random.Random(3), 0.3)))
aquarium(h, "class.tank", N, 28.3, 13.55, z, 0, 2.4, 1, 41, 0.3); jars(h, "class.jars", E_, *sgn(E_, 37.45, 9.6 + 3.2), z, 0, 1.8, 1.9, 0.36, 42, both=False, wood=PINE); cabinet(h, "class.cab", N, 32.6, 13.55, z, 0, 3, 1.05, "paint#6f8072@0.2"); [plant(on(x, 13), x, 13.4, z, 1.0, 0.18, int(x)) for x in (24.2, 36.6)]
for x in (26.4, 30.6, 34.8): tube_lamp(h, x, 7.6, CE, "teaching", candela=600, radius=8); tube_lamp(h, x, 11.4, CE, "teaching", candela=460, radius=7)
for i, (x0, n, t) in enumerate(((28.6, 108, "RIVER DATA"), (33.4, 109, "KEEPER"))):
    c = x0 + 2.35; desk(h, f"off{i}.desk", W_ if i == 0 else N, *(sgn(W_, x0 + 0.65, 2.6) if i == 0 else (c + 0.2, 4.55)), z, 0, seed=20 + i, on=i == 0); cabinet(h, f"off{i}.cab", E_, *sgn(E_, x0 + 4.55 if i == 0 else 37.45, 1.6), z, 0, 2, 1.35, "paint#7d8a80@0.2") if i else books(h, f"off{i}.books", N, c + 0.2, 4.95, z, 2.0, 2.0, 0, 0.36, 7); room_sign(on(x0 + 2, -0.6), N, (31.9, 35.2)[i] + 0.9, -0.36, z, n, t); tube_lamp(h, c, 2.2, CE, "offices", candela=460, radius=7)
m = on(30, 1); pins(m, W_, *sgn(W_, 28.68, 1.0), z, 1.2, 0.9, 7); basket(m, 29.0, 4.6, z)
stalls(h, "wc", N, 25.9, 28.4, 5.05, z, 0, ajar_=0); sinks(h, "wc.sink", W_, sgn(W_, 0, 3.0)[0] - 0.8, sgn(W_, 0, 3.0)[0] + 0.8, sgn(W_, 23.5, 0)[1], z, 0); tube_lamp(h, 25.8, 2.0, CE, "wc", candela=420)
for x in (6.0, 14.0, 20.2, 27.0, 34.4): tube_lamp(h, x, -1.5, CE, "corridor", candela=420, radius=7)
m = on(10, -1.5); pins(m, S_, -10.6, 2.62, z, 2.2, 1.1, 9)
for x, n, t in ((7.6, 110, "AQUARIA"), (14.9, 111, "RESEARCH"), (21.4, 112, "CASTS"), (28.6, 113, "BOATS")): room_sign(on(x, -2.4), S_, -x + 0.95, 2.62, z, n, t)
room_sign(on(25, -0.6), N, 26.05, -0.36, z, 107, "WC"); extinguisher(on(24, -2.4), S_, -24.6, 2.62, z); vending(h, "cor.vend", S_, -18.2, 2.2, z, 0, "drinks"); exit_sign(on(36.5, -1.5), 36.6, -1.5, z + 2.75, math.pi / 2); books(h, "cor.case", S_, -34.2, 2.42, z, 2.4, 1.2, 0, 0.36, 12)
# The foot of the tower: a store under the stair.
m = on(4.5, 5); tools(m, N, 8.2, 5.76, z, 1.4, 0.9, 3); drum(m, 8.95, 5.3, z, "paint#2f6a94@0.3"); pipe(m, [(3.62, 5.5, z), (3.62, 5.5, TALL)], 0.09, PIPE["raw"]); pipe(m, [(3.95, 5.5, z), (3.95, 5.5, TALL)], 0.07, PIPE["cold"]); wheel(m, (3.62, 5.42, z + 1.2), (0, -1, 0)); board(m, E_, *sgn(E_, 9.26, 3.4), z, 1.2, 0.5, ["HEAD TANK", "11 000 LITRES"], PIPE["raw"], CREAM, 0.1, 1.6); b.lamp(8.7, 3.2, TALL, 0.4, 0.4, "tower", 500, 6, hang=0.8)
