# What stands in the lobby block. Walls are named by the side they stand on in the lobby's frame: "v+" is a wall the room looks at toward greater v.
def wl(side, at, a): return {"v+": Frame(*LF(a, at), LF.angle), "v-": Frame(*LF(a, at), LF.angle + math.pi), "u+": Frame(*LF(at, a), LF.angle - math.pi / 2), "u-": Frame(*LF(at, a), LF.angle + math.pi / 2)}[side]
on = lambda k, u, v: Q.b.on(*LF(u, v), Q.L[k]); thing = fit.thing; TEAL = "canvas#3f6a70@0.15"; z0, z1 = Q.L[0], Q.L[1]; QF = Frame(LF.x, LF.y, LF.angle); HON = "planks#c08a48@0.08"

# ---- The atrium: a tall tree in the curve of the stair, with the presents of those who left in a hurry under it.
tx, tv_ = 12.5, 23.45; m = on(0, tx, tv_); c = LF(tx, tv_)
m.lathe([(0.24, 0), (0.28, 0.4), (0, 0.4)], (*c, z0), "paint#7a5a34@0.15", 8); m.tube((*c, z0 + 0.4), (*c, z0 + 0.95), 0.06, "planks#5b3a22@0.3", 5, caps=False); r = random.Random(12)
for i in range(6): lo = 0.85 + i * 0.62; w = 0.92 - i * 0.135; m.lathe([(w * 0.35, lo + 0.05), (w, lo), (w * 0.3, lo + 0.78)], (*c, z0), ("paint#2f4a30@0.3", "paint#36543a@0.3")[i % 2], 9)
for i in range(34): j = i % 6; lo = 0.85 + j * 0.62; w = 0.92 - j * 0.135; t = r.uniform(0.08, 0.6); a = i * 2.4; q = w - (w * 0.7) * t / 0.78 + 0.025; n = (math.cos(a), math.sin(a), 0.4); e = (-n[1] * 0.04, n[0] * 0.04); x, y, zz = c[0] + n[0] * q, c[1] + n[1] * q, z0 + lo + t; m.face([(x - e[0], y - e[1], zz), (x, y, zz - 0.05), (x + e[0], y + e[1], zz), (x, y, zz + 0.05)], ("paint#ffdf9e@0!1.6", "paint#b3322a@0.02", "paint#ffdf9e@0!1.6", "paint#c9a53c@0.02")[i % 4], n)
star = z0 + 4.95; [m.face([(c[0] + 0.02 * o * LF.c, c[1] + 0.02 * o * LF.s, star - 0.02), LF(tx + 0.02 * o, tv_ - 0.12, star - 0.05), LF(tx + 0.02 * o, tv_, star + 0.22), LF(tx + 0.02 * o, tv_ + 0.12, star - 0.05)], "paint#ffe6a8@0!1.8", LF.way(o, 0)) for o in (-1, 1)]; kit.light((*c, z0 + 2.4), "#ffcf8a", 700, 9, "lobby")
for i, (u, v, w, d, t, c_) in enumerate(((-0.55, -0.62, 0.42, 0.3, 0.2, "paint#a8322b@0.05"), (0.35, -0.8, 0.3, 0.3, 0.32, "paint#c9a53c@0.05"), (0.85, -0.1, 0.4, 0.26, 0.16, "paint#2f5a4a@0.05"), (-0.95, 0.1, 0.28, 0.24, 0.24, "paint#d9d3c4@0.05"))):
    g = Frame(*LF(tx + u, tv_ + v), LF.angle + i * 0.7); g.box(m, (-w / 2, -d / 2, z0), (w / 2, d / 2, z0 + t), c_, "z-"); tile_(m, g, -0.02, -d / 2, 0.02, d / 2, z0 + t + 0.003, "paint#ece6d6@0.05"); sheet(m, g, -0.02, z0, 0.02, z0 + t, -d / 2 - 0.003, "paint#ece6d6@0.05")
# Sitting groups on rugs, dull blue and russet, one of them slept on.
for i, (u, v, t) in enumerate(((5.0, 19.7, 0), (18.4, 19.4, 0), (22.6, 21.6, math.pi))):
    g = Frame(*LF(u, v), LF.angle + t); m = on(0, u, v); rug(m, g, 0, 0, z0, 3.2, 2.6, ("carpet#7a4a3a@0.2", "carpet#4a5b6b@0.2", "carpet#6b6a48@0.2")[i]); thing("sofa_", g, 0, 1.2, 0, 2.2, 0.85, 0.8, lambda m, w, d, t_: armchair(m, w, d, t_, TEAL if i != 1 else "canvas#a9553a@0.15")); thing("table", g, 0, 0, 0, 1.1, 0.6, 0.42, low_table)
    [thing("arm", g, o * 1.0, -1.15, 0, 0.8, 0.78, 0.8, lambda m, w, d, t_: armchair(m, w, d, t_, "canvas#a9553a@0.15" if i != 1 else TEAL), turn=math.pi + 0.25 * o) for o in (-1, 1)]
m = on(0, 5, 20.6); m.grid([[LF(4.1 + x * 1.5, 20.7 + y * 0.6, z0 + 0.47 + 0.05 * ((ix + iy) % 2)) for x, ix in ((0, 0), (0.5, 1), (1, 2))] for y, iy in ((0, 0), (1, 1))], "canvas#39566b@0.2", (0, 0, 1), smooth=True)
# The banner under the bridge, for those who came back in through the court.
m = on(1, 2.6, 20.5); g = Frame(*LF(2.97, 20.5), LF.angle + math.pi / 2); sheet(m, g, -2.4, 3.2, 2.4, 3.95, -0.0, "canvas#6d2a2c@0.12"); sheet(m, g, -2.4, 3.2, 2.4, 3.95, 0.01, "canvas#6d2a2c@0.12", 1); small(m, "SAFE TRAVELS HOME", g(0, -0.004, 3.45), 0.28, "paint#efe6cf@0.05", g.way(1, 0), fit=4.4); small(m, "HAPPY NEW YEAR", g(0, 0.014, 3.45), 0.28, "paint#efe6cf@0.05", g.way(-1, 0), fit=4.4)

# ---- Reception in the north aisle: a long counter of honey-coloured wood, keys behind it, a bell nobody answers.
def counter(m, w, d, t):
    m.box((-w / 2, -d / 2 + 0.06, -t / 2), (w / 2, d / 2, t / 2 - 0.05), HON, "z- z+"); m.box((-w / 2 - 0.05, -d / 2, t / 2 - 0.05), (w / 2 + 0.05, d / 2 + 0.03, t / 2), "granite#4d4842@0.08"); m.box((-w / 2, -d / 2 + 0.1, -t / 2), (w / 2, -d / 2 + 0.12, -t / 2 + 0.12), IRON, "z- z+ y+ x- x+")
    for i in range(1, 5): x = -w / 2 + w * i / 5; m.upright([(x - 0.01, -t / 2 + 0.12), (x + 0.01, -t / 2 + 0.12), (x + 0.01, t / 2 - 0.05), (x - 0.01, t / 2 - 0.05)], -d / 2 + 0.058, WHITEF, -1)
thing("counter", QF, 5.6, 25.4, 0, 4.6, 0.7, 1.08, counter); m = on(0, 5.6, 26.4); f_ = z0 + 1.08
[ (QF.box(m, (u - 0.26, 25.45, f_ + 0.12), (u + 0.26, 25.48, f_ + 0.44), "paint#17181a@0.1"), QF.box(m, (u - 0.03, 25.46, f_), (u + 0.03, 25.5, f_ + 0.14), IRON, "z- z+")) for u in (4.4, 6.6)]; m.lathe([(0.05, 0), (0.045, 0.03), (0, 0.055)], LF(5.5, 25.2, f_), "steel#c9a53c@0.05", 8); sprig(m, QF, 7.6, 25.35, f_, 2); swivel(m, QF, 4.6, 26.5, z0, math.pi - 0.4)
K_ = wl("v+", 28.0, 5.05); sheet(m, K_, -0.75, z0 + 1.0, 0.75, z0 + 2.2, -0.02, "planks#7a5a3c@0.15"); r = random.Random(4)
for i in range(9):
    for j in range(5):
        if r.random() < 0.55: x, y = -0.62 + i * 0.155, z0 + 1.15 + j * 0.2; m.face([K_(x - 0.02, -0.026, y), K_(x + 0.02, -0.026, y), K_(x + 0.006, -0.026, y + 0.1), K_(x - 0.006, -0.026, y + 0.1)], "steel#c9a53c@0.05" if r.random() < 0.7 else "paint#a8322b@0.1", K_.way(0, -1))
fit.cabinet(wl("v+", 28.0, 1.7), 0, 0, 2, 1.0); thing("arm", QF, 13.9, 26.9, 0, 0.8, 0.78, 0.8, lambda m, w, d, t_: armchair(m, w, d, t_, TEAL)); thing("arm", QF, 15.2, 26.6, 0, 0.8, 0.78, 0.8, lambda m, w, d, t_: armchair(m, w, d, t_, TEAL), turn=-0.4)
[thing("case", QF, u, 25.4, 0, 0.5, 0.32, 0.7, lambda m, w, d, t_, c_=c_: (m.box((-w / 2, -d / 2, -t_ / 2 + 0.05), (w / 2, d / 2, t_ / 2), c_, "z-"), m.box((-0.12, -0.02, t_ / 2), (0.12, 0.02, t_ / 2 + 0.05), IRON, "z-")), turn=t) for u, c_, t in ((10.2, CLOTHS[1], 0.2), (10.85, CLOTHS[0], -0.3))]

# ---- The pool room: two tables under long lamps, cues, a dark screen, machines.
for i, v in enumerate((9.6, 13.0)):
    thing("pool", QF, 5.0, v, 0, 2.6, 1.42, 0.82, pool_table); m = Q.over(0, 5.0, v); z_ = z0 + 1.85; QF.box(m, (3.9, v - 0.16, z_), (6.1, v + 0.16, z_ + 0.16), "paint#2f6b4a@0.1", "z-"); m.face([LF(3.9, v - 0.16, z_ + 0.01), LF(6.1, v - 0.16, z_ + 0.01), LF(6.1, v + 0.16, z_ + 0.01), LF(3.9, v + 0.16, z_ + 0.01)], "paint#ffe9bd@0!1.0", (0, 0, -1)); [m.beam(LF(u, v, z_ + 0.16), LF(u, v, CC), 0.015, 0.015, IRON, caps=False) for u in (4.2, 5.8)]; kit.light((*LF(5.0, v), z_ - 0.1), "#ffe0ae", 520, 6, "lobby")
g = wl("u+", 8.94, 12.6); m = on(0, 8.2, 12.6); sheet(m, g, -0.5, z0 + 0.6, 0.5, z0 + 1.9, -0.012, "planks#6d4527@0.1"); [m.beam(g(x, -0.04, z0 + 0.62), g(x, -0.04, z0 + 0.62 + l), 0.025, 0.025, "planks#c9a26a@0.1") for x, l in ((-0.38, 1.4), (-0.2, 1.4), (0.18, 1.4), (0.36, 1.1))]; telly(m, g, 2.6, z0, 1.7, low=1.4)
g = wl("u-", 0.3, 0); [vending(h, f"q.vend{i}", g, a, -0.02, z0, 0, kd, on=i == 0) for i, (a, kd) in enumerate(((13.6, "snack"), (14.65, "drink")))]; m = on(0, 1.0, 9.5); flyers(m, wl("v-", 7.56, 6.0), 0, z0, 21, 1.6, 0.9); fit.bench(wl("u+", 8.94, 9.2), 0, -0.3, 0, 1.8)

# ---- The mail room: eleven columns of grey boxes, a counter for parcels, what was never fetched.
def boxes(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "steel#9a9c9e@0.15", "z- y+"); n = 11; c = w / n; r = random.Random(3)
    for i in range(n + 1): x = -w / 2 + c * i; m.upright([(x - 0.012, -t / 2), (x + 0.012, -t / 2), (x + 0.012, t / 2), (x - 0.012, t / 2)], -d / 2 - 0.008, "paint#4b4e51@0.1", -1)
    rows = 11; h_ = (t - 0.12) / rows
    for j in range(rows + 1): z = -t / 2 + 0.06 + h_ * j; m.upright([(-w / 2, z - 0.007), (w / 2, z - 0.007), (w / 2, z + 0.007), (-w / 2, z + 0.007)], -d / 2 - 0.007, "paint#4b4e51@0.1", -1)
    for i in range(n):  # a lock on every door; one stands open, a few have mail that sticks out
        for j in range(rows): x, z = -w / 2 + c * (i + 0.82), -t / 2 + 0.06 + h_ * (j + 0.4); m.face([(x - 0.012, -d / 2 - 0.006, z), (x, -d / 2 - 0.006, z - 0.014), (x + 0.012, -d / 2 - 0.006, z), (x, -d / 2 - 0.006, z + 0.014)], "paint#33363a@0", (0, -1, 0))
    for i, j in ((2, 6), (7, 4), (8, 8), (4, 3)): x, z = -w / 2 + c * i + 0.03, -t / 2 + 0.06 + h_ * j; m.box((x, -d / 2 - 0.07, z + 0.03), (x + c * 0.6, -d / 2, z + 0.05), "paint#ece6d6@0.1", "y+")
    x, z = -w / 2 + c * 5, -t / 2 + 0.06 + h_ * 7; m.upright([(x + 0.015, z + 0.01), (x + c - 0.015, z + 0.01), (x + c - 0.015, z + h_ - 0.01), (x + 0.015, z + h_ - 0.01)], -d / 2 - 0.009, "paint#17181a@0.1", -1); m.box((x, -d / 2 - c, z + 0.01), (x + 0.012, -d / 2, z + h_ - 0.01), "steel#9a9c9e@0.15", "y+")
thing("mail", wl("v-", 7.56, 12.4), 0.4, -0.18, 0, 4.4, 0.34, 2.05, boxes, build="metalSheet"); m = on(0, 12.6, 9.5); small(m, "MAIL", wl("v-", 7.56, 12.4)(0.4, -0.004, z0 + 2.32), 0.3, "paint#4a3a2a@0.15", wl("v-", 7.56, 12.4).way(1, 0))
g = wl("u-", 9.06, 11.6); thing("parcel", g, 0, -0.75, 0, 2.6, 0.6, 1.0, counter); thing("rack", g, 0.2, -0.26, 0, 2.2, 0.36, 1.9, shelving(6), build="steelColumn"); r = random.Random(5); [m.face([LF(u, v, z0 + 0.005 + i * 0.001), LF(u + 0.22, v + 0.03, z0 + 0.005 + i * 0.001), LF(u + 0.2, v + 0.14, z0 + 0.005 + i * 0.001), LF(u - 0.02, v + 0.11, z0 + 0.005 + i * 0.001)], ("paint#ece6d6@0.1", "paint#d8c07a@0.12")[i % 2], (0, 0, 1)) for i, (u, v) in enumerate((r.uniform(10.8, 14.6), r.uniform(8.3, 9.6)) for _ in range(9))]
basket(m, *LF(15.9, 8.3), z0, "paint#3a5a6b@0.2"); [carton(m, QF, u, v, z0 + e, w, 0.35, t, q) for u, v, e, w, t, q in ((15.8, 13.0, 0, 0.5, 0.4, 0.1), (15.8, 13.6, 0, 0.45, 0.35, -0.2), (15.8, 13.1, 0.4, 0.4, 0.3, 0.3))]

# ---- The office of the halls, the store with its door to the lane, the kitchen where those who stayed eat together.
fit.desk(QF, 6.4, 3.4, 0, seed=3); fit.desk(QF, 9.0, 1.4, 0, seed=8); fit.cabinet(wl("v-", -1.0, 6.0), 0, 0, 3, 1.35); thing("shelf", wl("u+", 12.3, 1.4), 0, -0.24, 0, 2.6, 0.42, 1.95, shelving(9), build="steelColumn"); flyers(on(0, 6, 5), wl("v+", 5.54, 7.0), 0, z0, 33, 1.8, 1.0); thing("arm", QF, 1.3, 3.6, 0, 0.8, 0.78, 0.8, lambda m, w, d, t_: armchair(m, w, d, t_, TEAL), turn=math.pi / 2)
for i, u in enumerate((13.6, 14.75)): thing("pile", QF, u, 0.4, 0, 0.94, 2.0, 1.36, mattresses(8, i)); 
m = on(0, 17.0, 1.0); thing("bins", QF, 17.0, -0.55, 0, 0.62, 0.75, 1.1, lambda m, w, d, t: wheelie(m, w, d, t)); thing("bins", QF, 16.2, -0.5, 0, 0.62, 0.75, 1.1, lambda m, w, d, t: wheelie(m, w, d, t, "paint#3a4e6b@0.3")); thing("rack", wl("u+", 20.3, 2.0), 0, -0.26, 0, 2.4, 0.42, 1.9, shelving(14), build="steelColumn")
g = wl("v-", -1.0, 25.6); thing("units", g, 0, -0.33, 0, 3.4, 0.62, 0.92, pantry(sink=0.3, things=("coffee", "kettle", "microwave", "plates"))); thing("fridge", g, 2.15, -0.36, 0, 0.75, 0.7, 1.75, fridge, build="metalSheet"); thing("long", QF, 24.9, 2.6, 0, 3.6, 0.95, 0.75, plain_table("planks#b98d5c@0.1", BLACKW)); m = on(0, 25, 2.6)
[side_chair(m, QF, u, 2.6 + o * 0.85, z0, (0 if o > 0 else math.pi) + t) for u, o, t in ((23.7, 1, 0.1), (24.9, 1, -0.2), (26.2, 1, 0.3), (23.9, -1, 0), (25.4, -1, -0.5))]; [m.lathe([(0.1, 0), (0.13, 0.05), (0, 0.02)], LF(u, v, z0 + 0.75), "paint#e9e4d8@0.05", 8) for u, v in ((23.7, 2.85), (24.9, 2.9), (24.0, 2.35))]; m.lathe([(0.15, 0), (0.15, 0.2), (0, 0.18)], LF(25.4, 2.65, z0 + 0.75), "steel#8b8e90@0.15", 9)
poster(m, wl("v+", 5.54, 26.4), 0, 0, z0, ("DINNER AT 7",), ("BRING A PLATE",), w=0.8, high=0.6, low=1.35); fairy_lights(m, wl("v+", 5.535, 25.0), -2.6, 0.6, -0.004, z0 + 2.9, 3, True, -1)

# ---- The big room behind the mail room: a piano, chairs in a heap, soldiers' beds. Upstairs the reading room and the balcony.
def piano(m, w, d, t):
    k = "planks#3b2417@0.08"; m.box((-w / 2, 0, -t / 2), (w / 2, d / 2, t / 2), k, "z-"); m.box((-w / 2, -d / 2, -0.02), (w / 2, 0, 0.08), k, "y+"); m.box((-w / 2 + 0.05, -d / 2 + 0.03, 0.08), (w / 2 - 0.05, -0.08, 0.1), "paint#ece8dc@0.05", "z- y+"); [m.box((-w / 2 + 0.1 + i * 0.085, -d / 2 + 0.12, 0.1), (-w / 2 + 0.14 + i * 0.085, -0.08, 0.112), "paint#121212@0.05", "z- y+") for i in range(15) if i % 7 not in (2, 6)]; [m.box((x, -d / 2 + 0.03, -t / 2), (x + 0.07, -d / 2 + 0.1, -0.02), k, "z- z+") for x in (-w / 2, w / 2 - 0.07)]
thing("piano", wl("u+", 30.1, 11.0), 0, -0.36, 0, 1.5, 0.62, 1.2, piano); m = on(0, 25, 11); QF.box(m, (28.65, 10.6, z0 + 0.42), (28.95, 11.4, z0 + 0.48), "canvas#26282a@0.1"); [QF.box(m, (28.68, v, z0), (28.92, v + 0.05, z0 + 0.42), IRON, "z- z+") for v in (10.65, 11.3)]
for i in range(3): cot(h, f"q.cot{i}", QF, 21.4 + i * 2.35, 8.4, z0, 0, set_=None, seed=i + 2)
[side_chair(m, QF, u, v, z0 + e, t) for u, v, e, t in ((20.6, 13.0, 0, 1.5), (20.6, 13.7, 0, 1.6), (20.6, 14.4, 0, 1.4), (26.5, 12.6, 0, 0.4), (25.2, 13.0, 0, -0.3))]; telly(m, wl("u-", 19.46, 12.6), 0, z0, 1.6)
fit.books(wl("v-", 7.56, 24.6), 0, 1, w=2.6, high=2.0, seed=41); fit.books(wl("v-", 7.56, 27.4), 0, 1, w=2.6, high=2.0, seed=42); m = on(1, 24.5, 11)
for i, u in enumerate((22.6, 26.6)): thing("table", QF, u, 11.4, 1, 1.9, 1.0, 0.75, plain_table("planks#b98d5c@0.1", BLACKW)); [side_chair(m, QF, u + a, 11.4 + o * 0.85, z1, (0 if o > 0 else math.pi) + t) for a, o, t in ((-0.4, 1, 0.1), (0.5, -1, 0.4 * i))]; m.tube(LF(u, 11.4, z1 + 0.75), LF(u, 11.4, z1 + 1.05), 0.015, IRON, 4, caps=False); m.lathe([(0.12, 0.28), (0.07, 0.4), (0, 0.4)], LF(u, 11.4, z1 + 0.75), "paint#f3d9a4@0.05!0.8", 8)
for i, (u, v, t) in enumerate(((4.4, 27.0, 0.3), (6.0, 27.1, -0.2), (8.8, 27.0, 0.2), (18.0, 25.7, -0.3))): thing("arm", QF, u, v, 1, 0.8, 0.78, 0.8, lambda m, w, d, t_: armchair(m, w, d, t_, (TEAL, "canvas#a9553a@0.15")[i % 2]), turn=t)
rug(on(1, 6, 26.6), QF, 6.4, 26.4, z1, 5.4, 1.8, "carpet#7a4a3a@0.2")
squares(Frame(*LF(0, 7.5), LF.angle), 0, (20.3, 21.4, 24.0, 25.1, 26.2), 1.7); squares(Frame(*LF(16.4, 0), LF.angle + math.pi / 2), 0, (9.0, 10.1, 11.2), 1.35)
