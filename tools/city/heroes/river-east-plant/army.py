# The army keeps warm here: mats along the hot main, washing between the pumps, hay in the dry tower, a watch on the red roof.
SET = "occupied"; PINE = "lumber#8b734b@0.4"
for i, (y, w_) in enumerate(((7.0, 1.6), (-12.8, 1.4))): f, _ = HA.at("east", ea(BAY[(3, 9)[i]]), 3.0); hang(kit, f"army.b{i}", (X + 0.26, BAY[(3, 9)[i]] + (0.4 if i == 0 else 2.0), 3.3), w_, 3.0 if i else 2.6, math.pi * 1.5, near_(HA, "east", ea(BAY[(3, 9)[i]]), 3.0), seed=i + 1)
hang(kit, "army.b2", (-7.52, 10.4 + 6.6, T + 3.9), 1.4, 3.2, math.pi * 1.5, near_(T1, "east", 28.2 - 17.0, T + 3), seed=3)
standard(kit, s, (7.0, 35.2, F0), 5.4, SET)
for x, y, z_, t_, l_ in ((7.0, 17.6, F0, 0.1, 2.8), (7.2, -8.0, F0, -0.2, 2.6), (-8.0, 31.6, T, 1.5, 2.2), (-7.6, -26.2, T, 0.1, 2.2)): bags(h, x, y, z_, t_, l_, 3)
for i, y in enumerate((-17.2, -9.9, 2.6)): cot(h, f"army.cot{i}", E_, *sgn(E_, -3.5, y), F0, 0, seed=i) if i != 1 else None
for i, (x, y) in enumerate(((-0.4, 27.2),)): cot(h, f"army.cs{i}", N, x, y, F0, 0, seed=i + 5)
map_table(h, "army.map", N, 2.4, 21.4, F0, 0); radio(h, "army.radio", N, -0.2, 24.3, F0, 0)
for i, (x, y, z_, n, st) in enumerate(((-3.7, 31.1, F0, 4, 0), (2.9, 7.6, F0, 5, 0), (3.4, -20.4, F0, 4, 0), (2.8, -26.4, F0, 3, 0), (-6.0, 23.4, T, 4, 0), (3.6, -28.8, R, 4, 2))): crates(h, f"army.c{i}", N, x, y, z_, st, n, seed=i)
def washing(m, w, d, t):  # tabards on a line
    m.beam((-w / 2, 0, t / 2), (w / 2, 0, t / 2), 0.015, 0.015, "canvas#c9b98f@0.3"); n = round(w / 0.75)
    for i in range(n): x = -w / 2 + 0.38 + i * 0.75; c = ("canvas#8a2a2a@0.4", "canvas#cfc4a4@0.4", "canvas#3f4a5a@0.4")[i % 3]; [m.face([(x - 0.27, 0.01 * o, t / 2), (x + 0.27, 0.01 * o, t / 2), (x + 0.24, 0.05 + 0.01 * o, t / 2 - 0.85 - 0.1 * (i % 2)), (x - 0.24, 0.04 + 0.01 * o, t / 2 - 0.85 - 0.1 * (i % 2))], c, (0, o, 0)) for o in (-1, 1)]
for i, (y0, y1) in enumerate(((-3.6, 1.6),)): p = kit.panel(f"army.wash{i}", "rail", "woodPost", (-1.5, (y0 + y1) / 2, F0 + 1.75), math.pi / 2, 0, (y1 - y0, 0.5, 0.1), 0, set=SET, supports="ha.c5"); washing(p.mesh(None, True), y1 - y0, 0.1, 0.5)
def hay(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "canvas#c9ab5c@0.5", "z-"); [m.box((x - 0.012, -d / 2 - 0.01, -t / 2), (x + 0.012, d / 2 + 0.01, t / 2 + 0.01), "canvas#8a6a3a@0.4") for x in (-w / 4, w / 4)]
for i, (x, y, z_, t_) in enumerate(((-13.6, -3.2, T, 0), (-12.4, -3.3, T, 0.1), (-13.0, -3.2, T + 0.5, 0), (-10.8, -3.6, T, 1.4), (-6.2, 16.4, T, 1.5), (-6.2, 17.7, T, 1.6))): solid(h, f"army.hay{i}", N, x, y, z_, 1.1, 0.6, 0.5, 0 if z_ == T else 1, "woodPost", set_=SET, draw=hay, turn=t_, supports="army.hay0,army.hay1" if i == 2 else None)
def picket(m, w, d, t): e = -t / 2; [drum(m, x, 0, e, "planks#7a5634@0.3") for x in (-w / 2 + 0.35, w / 2 - 0.35)]; m.box((-w / 2, -d / 2, t / 2 - 0.06), (w / 2, d / 2, t / 2), "planks#7a5b38@0.35")
for i, (x, y) in enumerate(((3.7, 28.0), (3.7, -12.0), (3.7, -31.0))): solid(h, f"army.watch{i}", E_, *sgn(E_, x, y), R, 2.4, 0.7, 0.95, 2, "woodPost", set_=SET, draw=picket)
def brazier(m, w, d, t): m.lathe([(0.24, 0.3), (0.3, 0.75), (0.26, 0.75)], (0, 0, -t / 2), RUST, 10); m.face([(0.25 * math.cos(a * math.pi / 5), 0.25 * math.sin(a * math.pi / 5), -t / 2 + 0.7) for a in range(10)], "charred#ff7a2a@0.4!1.6", (0, 0, 1)); [m.beam((0.25 * math.cos(a), 0.25 * math.sin(a), -t / 2), (0.2 * math.cos(a), 0.2 * math.sin(a), 0.0), 0.03, 0.03, CHAR) for a in (0.3, 2.4, 4.5)]
solid(h, "army.fire0", N, 1.8, 26.6, R, 0.6, 0.6, 0.8, 2, "metalSheet", set_=SET, draw=brazier); solid(h, "army.fire1", N, 6.9, 24.0, F0, 0.6, 0.6, 0.8, 0, "metalSheet", set_=SET, draw=brazier); kit.light((1.8, 26.6, R + 1.3), "#ff8a3c", 380, 8, "fires", set_=SET); kit.light((6.9, 24.0, F0 + 1.3), "#ff8a3c", 380, 8, "fires", set_=SET)

PL = kit.place
for n, p, t in (("Car park side", (7.0, 0.0, F0), "thirteen bays"), ("North stair, foot", (6.8, 34.6, F0), "up to the yard"), ("South stair, foot", (6.8, -34.6, F0), ""), ("Yard, north", (-6.4, 22.0, T), ""), ("Between the towers", (-6.6, 11.9, T), "two steel stairs"), ("Yard, south", (-7.4, -23.4, T), "")): PL("Outside", n, p, t)
for n, p, t in (("Workshop", (2.0, 30.6, F0), ""), ("Switch room", (-2.2, 22.0, F0), ""), ("Control room", (0.8, 22.6, F0), "window to the hall"), ("Machine hall, north", (1.6, 15.6, F0), ""), ("Machine hall, middle", (1.6, 0.6, F0), ""), ("Tubes of chiller three", (-2.75, -4.3, F0), ""), ("Behind the last wall", (0.4, -27.4, F0), "way to the shed"), ("Catwalk", (0.0, 4.6, U), "two stairs, two hatches"), ("Niche of the old tunnel", (-5.6, NY, F0), "")): PL("Hall", n, p, t)
for n, p, t in (("Red roof, north", (0.6, 27.6, R), "the table of the shift"), ("Red roof, south", (1.4, -28.0, R), ""), ("Deck of the wet tower", (-8.4, 24.0, ZT), ""), ("Deck of the dry tower", (-8.4, 0.0, ZT), "")): PL("Roof", n, p, t)
for n, p, t in (("Wet tower", (-13.6, 21.9, T), "it rains"), ("Dry tower", (-13.6, 2.0, T), "somebody has lived here"), ("Pump shed", (-7.6, -31.2, SF), ""), ("Cellar of the shed", (-9.0, -31.2, F0), "joined to the hall")): PL("Towers and shed", n, p, t)
save_info(kit, open=daylight(h), cuts=CUT, clear=[[[-15.8, -38.2], [8.8, -36], [8.8, 36], [-9.8, 36], [-15.9, 29.4]]])
