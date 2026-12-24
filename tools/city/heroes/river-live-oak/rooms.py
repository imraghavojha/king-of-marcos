# Live Oak: the rooms round the stages. Run by model.py.
from film import *  # noqa: F403
N = Frame()  # things that look to -y have their backs at +y
S_, E_, W_ = Frame(0, 0, math.pi), Frame(0, 0, -math.pi / 2), Frame(0, 0, math.pi / 2)  # looking to +y, to -x (backs at +x), to +x
sgn = lambda F, x, y: (x * F.c + y * F.s, -x * F.s + y * F.c)  # building axes to the frame's own
CL, CU = 3.5, 7.6  # ceilings of the low rooms
UT = ROOF - 0.25

# ---- Walls of the low rooms.
GREYLOOK, REDLOOK = Looks("paint#d5cebf@0.12", None, None, "paint#4a4138@0.15", DARKOAK, "paint#3a3634@0.2"), Looks("paint#4b2327@0.15", None, None, "paint#2a2624@0.15", "paint#7d2a24@0.2", "paint#2a2624@0.2")
x_ = lambda x: x + 14.07
P("g.corr", (-14.07, -1.3), (9.58, -1.3), G, U - 0.3, 0, [gap(x_(-12.24), 2.3), door(x_(-9.0), wide=1.1), door(x_(-4.6), wide=1.1), door(x_(-0.6), wide=1.1), door(x_(2.2), wide=1.1), door(x_(5.6), wide=1.4, panels="half")], looks=GREYLOOK)
for x, d in ((-10.4, []), (-3.4, [door(1.4, wide=1.1)]), (0.8, []), (3.6, [])): P(f"g.x{x}", (x, -5.94), (x, -1.38), G, U - 0.3, 0, d, looks=GREYLOOK)
P("g.leg", (X0 + 0.32, -1.3), (-14.07, -1.3), G, U - 0.3, 0, [door(1.6, "shut", panels="six"), door(5.35, wide=1.5, panels="six")], looks=REDLOOK)
P("g.booth", (X0 + 0.32, -4.4), (-17.2, -4.4), G, U - 0.3, 0, [], looks=REDLOOK); P("g.boothe", (-17.2, -4.32), (-17.2, -1.38), G, U - 0.3, 0, [door(1.5, wide=1.1, panels="six")], looks=REDLOOK)
P("g.stairw", (-14.07, -5.94), (-14.07, -1.38), G, U - 0.3, 0, [], looks=GREYLOOK)
P("u.corr", (-14.07, -1.3), (9.58, -1.3), U, UT, 1, [gap(x_(-12.24), 2.3), door(x_(-8.6), wide=1.1), door(x_(-4.7), wide=1.1), door(x_(-2.2), wide=1.1), door(x_(3.0), wide=1.1), door(x_(6.8), wide=1.4, panels="half")], looks=GREYLOOK)
for x, d in ((-10.4, []), (-3.4, []), (0.8, []), (5.0, [door(1.4, wide=1.1)])): P(f"u.x{x}", (x, -5.94), (x, -1.38), U, UT, 1, d, looks=GREYLOOK)
P("u.stairw", (-14.07, -5.94), (-14.07, -1.38), U, UT, 1, [], looks=GREYLOOK)
SUITE = Looks("paint#56595e@0.12", None, None, "paint#2a2c2f@0.15", DARKOAK, "paint#2a2c2f@0.2")
P("u.leg", (-16.2, Y0 + 0.32), (-16.2, -1.38), U, UT, 1, [door(1.9, wide=1.1, panels="slim"), door(5.4, wide=1.1), door(9.0, wide=1.1), door(12.1, wide=1.1, panels="six")], looks=SUITE)
P("u.legn", (X0 + 0.32, -1.3), (-14.07, -1.3), U, UT, 1, [gap(6.15, 1.6)], looks=SUITE)
for y in (-11.2, -7.6, -4.0): P(f"u.leg{y}", (X0 + 0.32, y), (-16.28, y), U, UT, 1, [], looks=SUITE)

# ---- Stairs. The lobby's own, the closed one behind it, and the rails of every edge.
lab.flight(h, "lobbystair", (-13.55, 11.9, G), (-13.55, GALLERY, U), 1.55, 0, tread="granite#8f8a82@0.12")
switch = lab.switchback(h, "back", Frame(STAIR[0], STAIR[1], math.pi), 0, 0, G, U, 0, wide=1.42, landing=1.5, slope=36.0)
lab.glass_rail(h, "gal.a", (X0 + 0.34, GALLERY - 0.06, U), (-14.4, GALLERY - 0.06, U), 0, 1)
for i, (p, q) in enumerate((((15.52, -12.1), (15.52, -9.6)), ((15.52, -8.1), (15.52, -1.95)), ((15.6, -1.82), (X1 - 0.36, -1.82)))): fence(h, f"mez.r{i}", (*p, U), (*q, U), 1)
gate = kit.panel("mez.gate", "rail", "railing", (15.52, -8.85, U + 0.55), math.pi / 2, 0, (1.4, 1.1, 0.05), 1); g = gate.mesh(None, True); [g.beam((-0.68, 0, e), (0.68, 0, e), 0.04, 0.012, STEEL, caps=False) for e in (-0.45, -0.1, 0.25, 0.5)]
hoist = b.above(17.4, -8.85, 6); hoist.beam((13.6, -8.85, ROOF - 0.42), (20.6, -8.85, ROOF - 0.42), 0.14, 0.26, YELLOW); hoist.box((17.2, -9.05, ROOF - 0.95), (17.6, -8.65, ROOF - 0.55), YELLOW); hoist.tube((17.4, -8.85, 5.9), (17.4, -8.85, ROOF - 0.95), 0.012, STEEL, 5, caps=False); hoist.box((17.34, -8.9, 5.72), (17.46, -8.8, 5.92), RUST)

# ---- Lobby.
on = lambda x, y, z=G: b.on(x, y, z)
def reception(m, w, d, t):
    b_ = -t / 2; m.box((-w / 2, -d / 2, b_), (w / 2, d / 2, t / 2 - 0.05), "planks#4b3a2c@0.12", "z- z+"); m.box((-w / 2 - 0.04, -d / 2 - 0.04, t / 2 - 0.05), (w / 2 + 0.04, d / 2 + 0.04, t / 2), "granite#d8d2c5@0.08")
    for i in range(18): x = -w / 2 + 0.1 + i * (w - 0.2) / 17; m.box((x - 0.02, -d / 2 - 0.03, b_ + 0.06), (x + 0.02, -d / 2, t / 2 - 0.07), "planks#8a6a48@0.12", "z- z+ y+")
    lab.monitor(Frame(0, 0, math.pi), m, -0.5, 0.0, t / 2 - 0.0, 0.2); m.lathe([(0.05, 0), (0.05, 0.16), (0.0, 0.1)], (1.0, 0, t / 2), "paint#a8281e@0.1", 8); m.face([(0.3, -0.2, t / 2 + 0.003), (0.55, -0.24, t / 2 + 0.003), (0.58, 0.05, t / 2 + 0.003), (0.33, 0.09, t / 2 + 0.003)], "paint#e9e4d4@0.1", (0, 0, 1))
solid(h, "lobby.desk", S_, 18.6, -2.9, G, 3.2, 0.75, 1.08, 0, draw=reception); swivel(on(-18.4, 2.0), N, -18.4, 2.1, G, 0.3)
m = on(-18.6, 1.4); F0 = S_
F = Frame(-18.6, -1.22, math.pi)  # the wall of the cinema, seen from the lobby
m = on(-16.9, -0.6)
for x, t, l, f, i, sun in ((-20.3, "THE|WELL", "A STUDENT FILM 2023", "paint#23405a@0.1", "paint#e8dcc0@0.05", "paint#d9a441@0.05"), (-17.5, "NIGHT|BUS", "A STUDENT FILM 2024", "paint#6b1f2a@0.1", "paint#f0e2c4@0.05", None)): film_poster(m, S_, -x, 1.22, G, t, l, f, i, sun=sun)
m.text("SCREENING ROOM", (-15.6, -1.215, G + 2.42), 0.16, "paint#d9a441@0!0.35", 0.012, right=(-1, 0, 0), fit=2.4)
film_poster(on(-12.9, 1.6), E_, *sgn(E_, -12.66, 2.2), G, "OAK|KING", "NOW SHOOTING ON STAGE A", "paint#33402e@0.1", "paint#e8dcc0@0.05", sun="paint#c9a02c@0.05")
sofa(h, "lobby.sofa", S_, 18.9, -11.95, G, 0, 2.2, "canvas#7a1f28@0.2"); sofa(h, "lobby.sofa2", W_, *sgn(W_, -20.55, 6.2), G, 0, 1.9, "canvas#3d4147@0.2")
round_table(N, on(-18.9, 10.4), -18.9, 10.3, G, 0.42, "planks#8a6a48@0.12", 0); plant(on(-20.5, 12.0), -20.5, 11.9, G, 1.9, 0.26, 3); plant(on(-16.4, 11.9), -16.5, 11.95, G, 1.5, 0.22, 5)
def oldcamera(m, w, d, t):  # the reel camera on a plinth
    b_ = -t / 2; m.box((-w / 2, -d / 2, b_), (w / 2, d / 2, b_ + 0.55), "granite#5a554d@0.1", "z-"); c = b_ + 1.35
    for a in range(3): k = a * 2 * math.pi / 3 + 0.5; m.beam((0.1 * math.cos(k), 0.1 * math.sin(k), c - 0.2), (0.38 * math.cos(k), 0.38 * math.sin(k), b_ + 0.55), 0.05, 0.05, "planks#8a5a34@0.2", caps=False)
    m.box((-0.12, -0.3, c - 0.18), (0.12, 0.3, c + 0.16), "planks#3a2c22@0.15"); m.tube((0, -0.3, c), (0, -0.48, c), 0.07, "steel#b08d4a@0.2", 12); [m.tube((-0.05, y, c + 0.33), (0.05, y, c + 0.33), 0.18, BLACK, 16) for y in (-0.19, 0.19)]; m.tube((0.12, 0.1, c), (0.2, 0.1, c), 0.02, STEEL, 6)
solid(h, "lobby.camera", N, -16.0, 7.3, G, 0.95, 0.95, 1.9, 0, "metalSheet", draw=oldcamera); small(on(-16, 6.6), "THE FIRST REEL CAMERA OF THE COLLEGE  1937", (-16.0, 6.823, G + 0.3), 0.05, "paint#d9c9a0@0.05", (1, 0, 0), fit=0.85)
def awards(m, w, d, t):  # a case of prizes under glass
    b_ = -t / 2; m.box((-w / 2, -d / 2, b_), (w / 2, d / 2, b_ + 0.8), "planks#4b3a2c@0.12", "z-"); m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), "planks#4b3a2c@0.12")
    for x in (-w / 2 + 0.02, w / 2 - 0.02):
        for y in (-d / 2 + 0.02, d / 2 - 0.02): m.box((x - 0.02, y - 0.02, b_ + 0.8), (x + 0.02, y + 0.02, t / 2 - 0.05), BLACK, "z- z+")
    for i in range(6): x = -w / 2 + 0.22 + i * (w - 0.44) / 5; m.lathe([(0.07, 0), (0.06, 0.05), (0.015, 0.09), (0.02, 0.22), (0.075, 0.28), (0.08, 0.4), (0.0, 0.32)] if i % 2 else [(0.06, 0), (0.05, 0.06), (0.05, 0.3), (0.0, 0.42)], (x, 0, b_ + 0.8), "steel#c9a550@0.1" if i % 3 else "steel#b9bdbf@0.1", 8)
    m.upright([(-w / 2 + 0.05, t / 2 - 0.16), (w / 2 - 0.05, t / 2 - 0.16), (w / 2 - 0.05, t / 2 - 0.05), (-w / 2 + 0.05, t / 2 - 0.05)], -d / 2 - 0.003, "paint#ffe9bf@0!0.3", -1)
solid(h, "lobby.awards", N, -20.1, -0.98 + 0.2, G, 1.5, 0.45, 1.75, 0, draw=awards, turn=math.pi)
for x, y in ((-19.4, 3.0), (-16.0, 3.0), (-19.4, -0.2), (-16.0, -0.2), (-13.6, 0.4)): b.lamp(x, y, U - 0.3, 0.5, 0.5, "lobby", 520, 7)
for x, y in ((-19.0, 7.4), (-15.6, 7.4), (-19.0, 10.6), (-15.6, 10.6)):
    m = b.above(x, y, 6); m.tube((x, y, 7.2), (x, y, UT), 0.01, BLACK, 4, caps=False); m.lathe([(0.32, 0), (0.32, 0.5), (0.0, 0.5)], (x, y, 6.7), "canvas#d9c9a4@0!0.35", 14); kit.light((x, y, 6.5), "#ffdfb0", 1300, 11, "lobby")
exit_sign(on(-17.6, 8.7), X0 + 0.45, 8.7, G + 3.2, math.pi / 2); exit_sign(on(-14.75, 12), -14.75, Y1 - 0.45, G + 3.2)
b.waste(-16.9, 12.2, G)

# ---- The gallery and the passages: call board, lockers, benches, vending machines.
corr = lambda x, z=G: b.on(x, -0.2, z)
for x in (-8.6, -1.6, 5.0): b.lamp(x, -0.15, U - 0.3, 1.2, 0.3, "passage", 480, 7); b.lamp(x, -0.15, UT, 1.2, 0.3, "passage", 520, 8, hang=0.9)
pins(corr(-6.6), S_, 6.6, 1.38 - 0.16 + 0.0, G, 2.2, 1.2, 4)
board(corr(-6.6), S_, 6.6, 1.22, G, 1.6, 0.22, ["CALL SHEET  DAY 9 OF 14"], "paint#7d2a24@0.1", CREAM, 0.1, 2.35)
lockers(h, "corr.lock", N, -2.6, 1.6, 0.85, G, 0, "paint#4a5a63@0.2", 1.85, ((3, 1), (8, 0)), 5)
vending(h, "corr.vend", N, 9.0 - 0.6, 0.85, G, 0, "snack", False); vending(h, "corr.vend2", N, 7.35, 0.85, G, 0, "drink", False)
for at, t in ((-8.3, "STAGE B"), (4.5, "STAGE A")):
    m = corr(at); m.box((at - 0.75, 0.76, G + 3.05), (at + 0.75, 0.85, G + 3.45), BLACK); m.text(t, (at, 0.758, G + 3.14), 0.2, "paint#e9e2d0@0.05", 0.004, right=(1, 0, 0), fit=1.4)
    m.box((at + 1.35, 0.72, G + 2.35), (at + 1.95, 0.85, G + 2.6), BLACK); m.text("ON AIR", (at + 1.65, 0.718, G + 2.42), 0.11, "paint#ff4a3a@0!0.9" if at > 0 else "paint#5a1a16@0.1", 0.003, right=(1, 0, 0), fit=0.56)
clock(corr(2.6), N, 2.5, 0.85, G); extinguisher(corr(-10.9), N, -10.2, 0.85, G); extinguisher(corr(6.5, U), N, 2.0, 0.85, U)
for x, n, t in ((-9.0, 104, "COSTUME"), (-4.6, 105, "FITTING"), (-0.6, 106, "MAKE-UP"), (2.2, 107, "WC"), (5.6, 108, "GREEN ROOM")): room_sign(corr(x), S_, -x + 0.95, 1.22, G, n, t)
for x, n, t in ((-8.6, 204, "PRODUCTION"), (-4.7, 204, "PRODUCTION"), (-2.2, 205, "CAMERAS"), (3.0, 206, "SOUND"), (6.8, 207, "STORY")): room_sign(corr(x, U), S_, -x + 0.95, 1.22, U, n, t)
for x, t, l, f in ((-6.6, "RIVER|LINE", "A STUDENT FILM 2022", "paint#2e5a5a@0.1"), (0.9, "MILE|NINE", "A STUDENT FILM 2025", "paint#b0703a@0.1"), (5.0, "SPRING|LAKE", "A STUDENT FILM 2024", "paint#3b4d7a@0.1")): film_poster(corr(x, U), S_, -x, 1.22, U, t, l, f, "paint#f0e2c4@0.05")
for x in (-20.4, -18.7): round_table(N, b.on(x, 2.9, U), x + 0.3, 2.7, U, 0.42, "planks#8a6a48@0.12", 2)
sofa(h, "gal.sofa", S_, 19.6, 0.75, U, 1, 2.0, "canvas#3d4147@0.2")
plant(b.on(-21, 0, U), -20.7, 3.6, U, 1.5, 0.22, 8); b.lamp(-18.6, 2.4, UT, 0.5, 0.5, "lobby", 700, 9, hang=1.4)

# ---- Costume room: rails in rows with an aisle, three dummies, a sewing table, hats and boots.
z = G
for i, (x, y, sd, f) in enumerate(((-8.9, -4.75, 1, 1.0), (-8.9, -3.45, 2, 0.95), (-6.35, -4.75, 3, 0.9), (-6.35, -3.45, 4, 1.0))): costumes(h, f"wardrobe{i}", N, x, y, z, 0, 2.0, sd, "army" if i != 2 else "town", f)
m = on(-4.2, -5.0)
for x, y, c, q, hel in ((-6.15, -1.75, "canvas#5a1f22@0.3", "paint#c9a02c@0.2", True), (-5.65, -2.4, "canvas#2f3b52@0.3", "paint#d9d4c4@0.2", True), (-9.95, -2.2, "canvas#6b5a3a@0.3", "paint#7d2a24@0.2", False)): mannequin(on(x, y), N, x, y, z, c, q, True, 0.5 if x > -5 else -1.2, hel)
def sewing(m, w, d, t):
    e = t / 2; m.box((-w / 2, -d / 2, e - 0.04), (w / 2, d / 2, e), "planks#b08a58@0.12"); [m.box((x - 0.03, y - 0.03, -e), (x + 0.03, y + 0.03, e - 0.04), STEEL, "z- z+") for x in (-w / 2 + 0.06, w / 2 - 0.06) for y in (-d / 2 + 0.06, d / 2 - 0.06)]; m.box((-0.55, -0.1, e), (-0.1, 0.1, e + 0.07), "paint#e2ddd0@0.1", "z-"); m.box((-0.2, -0.07, e + 0.07), (-0.1, 0.07, e + 0.3), "paint#e2ddd0@0.1", "z-"); m.box((-0.55, -0.06, e + 0.22), (-0.2, 0.06, e + 0.33), "paint#e2ddd0@0.1"); m.box((0.1, -0.3, e), (0.62, 0.2, e + 0.05), "canvas#5a1f22@0.3", "z-"); [m.lathe([(0.03, 0), (0.03, 0.07), (0.0, 0.07)], (-0.7 + i * 0.09, 0.25, e), c, 6) for i, c in enumerate(("paint#a8281e@0.1", "paint#c9a02c@0.1", "paint#2f5577@0.1"))]
solid(h, "wardrobe.sew", N, -7.2, -1.9, z, 1.6, 0.75, 0.78, 0, draw=sewing); chair(on(-7.2, -2.5), N, -7.1, -2.55, z, math.pi + 0.3)
rack(h, "wardrobe.hats", E_, *sgn(E_, -3.78, -2.35), z, 0, 1.4, 0.5, 2.1, "props", 4)
m = on(-9.9, -5.0); F = W_; q = sgn(W_, -10.31, -4.2); W_.box(m, (q[0] - 0.45, q[1] - 0.03, z + 0.15), (q[0] + 0.45, q[1], z + 1.95), "planks#4b3a2c@0.12"); m.face([W_(q[0] - 0.4, q[1] - 0.032, z + 0.2), W_(q[0] + 0.4, q[1] - 0.032, z + 0.2), W_(q[0] + 0.4, q[1] - 0.032, z + 1.9), W_(q[0] - 0.4, q[1] - 0.032, z + 1.9)], "steel#bfc9ca@0", (1, 0, 0))
for i in range(9): x = -9.8 + i * 0.32; [m.box((x + o, -5.88, z), (x + o + 0.1, -5.6, z + 0.09), "canvas#4a3323@0.4", "z-") or m.box((x + o, -5.88, z + 0.09), (x + o + 0.1, -5.76, z + 0.34 + i % 3 * 0.05), "canvas#4a3323@0.4", "z-") for o in (0, 0.13)]
for x in (-8.6, -5.4): tube_lamp(h, x, -3.7, CL, "wardrobe", candela=620)
board(on(-7, -2), N, -8.1, -1.38, z, 1.1, 0.5, ["SIGN OUT EVERY HELMET", "MAIL SHIRTS LEFT 0 OF 60"], size=0.075)

# ---- Fitting and make-up.
m = on(-1.3, -3.6); wall = 0.72  # the mirrors stand on the wall to the lavatories
for i, y in enumerate((-5.1, -3.85, -2.6)): q = sgn(E_, wall, y); bulbs(h, E_, q[0] - 0.52, q[0] + 0.52, q[1], z, "makeup"); seat(on(-0.4, y), E_, *sgn(E_, -0.45, y), z, turn=(-0.4, 0.25, 0.7)[i])
def vanity(m, w, d, t):
    e = t / 2; m.box((-w / 2, -d / 2, e - 0.05), (w / 2, d / 2, e), "paint#e2ddd0@0.1"); m.box((-w / 2, -d / 2 + 0.05, -e), (w / 2, d / 2, -e + 0.08), CHAR, "z-"); [m.box((x - 0.2, -d / 2 + 0.03, -e), (x + 0.2, d / 2, e - 0.05), "paint#c9c4b8@0.1", "z- z+") for x in (-0.65, 0.65)]; r = random.Random(3)
    for i in range(22): x, y = r.uniform(-w / 2 + 0.1, w / 2 - 0.1), r.uniform(-0.12, 0.18); k = r.uniform(0.018, 0.035); m.lathe([(k, 0), (k, r.uniform(0.04, 0.15)), (0.0, 0.05)], (x, y, e), r.choice(("paint#c98a7a@0.05", "paint#7a3a4a@0.05", "paint#e6d9c4@0.05", BLACK)), 6)
solid(h, "makeup.counter", E_, *sgn(E_, 0.45, -3.85), z, 3.7, 0.5, 0.76, 0, draw=vanity)
for i, y in enumerate((-2.9, -2.4, -1.9)): m.lathe([(0.06, 0), (0.05, 0.1), (0.1, 0.2), (0.1, 0.32), (0.0, 0.4)], (-3.05, y, z + 1.12), "canvas#d9b99a@0.2", 9); m.lathe([(0.11, 0.24), (0.12, 0.34), (0.0, 0.43)], (-3.05, y, z + 1.12), ("canvas#4a2f20@0.3", "canvas#a9823f@0.3", "canvas#6f6a62@0.3")[i], 9)
W_.box(m, (sgn(W_, -3.32, -3.15)[0], sgn(W_, -3.32, 0)[1] - 0.45, z), (sgn(W_, -3.32, -1.65)[0], sgn(W_, -3.32, 0)[1], z + 1.12), "paint#c9c4b8@0.1", "z-")
tube_lamp(h, -1.3, -3.7, CL, "makeup", candela=520)
# ---- Lavatories.
stalls(h, "wc", S_, -3.5, -0.9, 5.9, z, 0, ajar_=0); sinks(h, "wc.sink", E_, *(lambda q: (q[0] - 0.8, q[0] + 0.8))(sgn(E_, 3.52, -2.6)), 3.52, z, 0); tube_lamp(h, 2.2, -3.2, CL, "wc", candela=420)
# ---- Green room: a kitchen for forty people, the long table and the door to the garden.
def kitchen(m, w, d, t):
    e = t / 2; m.box((-w / 2, -d / 2 + 0.03, -e), (w / 2, d / 2, e - 0.04), "paint#6f7a72@0.12", "z- z+"); m.box((-w / 2, -d / 2, e - 0.04), (w / 2, d / 2, e), "planks#b08a58@0.12"); n = round(w / 0.6)
    for i in range(n): x = -w / 2 + w * (i + 0.5) / n; m.box((x - w / n / 2 + 0.01, -d / 2 + 0.01, -e + 0.1), (x + w / n / 2 - 0.01, -d / 2 + 0.03, e - 0.06), "paint#7d8a80@0.12", "y+"); m.box((x - 0.08, -d / 2 - 0.015, e - 0.16), (x + 0.08, -d / 2 + 0.01, e - 0.14), STEEL, "y+")
    m.box((-0.35, -0.18, e - 0.005), (0.25, 0.18, e + 0.004), STEEL); m.tube((-0.05, 0.2, e), (-0.05, 0.2, e + 0.28), 0.014, STEEL, 6); m.tube((-0.05, 0.2, e + 0.28), (-0.05, 0.02, e + 0.24), 0.012, STEEL, 6); m.box((0.7, -0.2, e), (1.0, 0.15, e + 0.36), BLACK, "z-"); m.lathe([(0.08, 0), (0.09, 0.2), (0.0, 0.22)], (0.85, -0.05, e + 0.03), "paint#3a2a20@0.05", 8); [m.lathe([(0.04, 0), (0.045, 0.1), (0.0, 0.03)], (1.2 + i % 3 * 0.12, -0.1 + i // 3 * 0.14, e), ("paint#a8281e@0.1", "paint#e4dfd2@0.1", "paint#2e5266@0.1")[i % 3], 7) for i in range(6)]
solid(h, "green.kitchen", W_, *sgn(W_, 4.0, -3.95), z, 3.4, 0.62, 0.92, 0, draw=kitchen)
def fridge(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "steel#b4b7b8@0.15", "z-"); m.box((-w / 2 + 0.05, -d / 2 - 0.05, -0.1), (-w / 2 + 0.08, -d / 2, 0.7), STEEL); m.upright([(-w / 2, -0.25), (w / 2, -0.25), (w / 2, -0.235), (-w / 2, -0.235)], -d / 2 - 0.002, CHAR, -1); [m.upright([(x, e), (x + 0.14, e), (x + 0.14, e + 0.18), (x, e + 0.18)], -d / 2 - 0.004, c, -1) for x, e, c in ((-0.1, 0.3, "paint#d8c07a@0.1"), (0.1, 0.05, "paint#ece6d6@0.1"), (-0.15, -0.6, "paint#b9ccd0@0.1"))]
solid(h, "green.fridge", W_, *sgn(W_, 4.02, -1.85), z, 0.8, 0.7, 1.9, 0, "metalSheet", draw=fridge)
def longtable(m, w, d, t):
    e = t / 2; m.box((-w / 2, -d / 2, e - 0.045), (w / 2, d / 2, e), OAK); [m.box((x - 0.04, -d / 2 + 0.05, -e), (x + 0.04, d / 2 - 0.05, e - 0.045), CHAR, "z- z+") for x in (-w / 2 + 0.25, w / 2 - 0.25)]; r = random.Random(8)
    for i in range(9): x, y = r.uniform(-w / 2 + 0.2, w / 2 - 0.2), r.uniform(-0.25, 0.25); m.lathe([(0.12, 0), (0.13, 0.015), (0.0, 0.008)] if i % 3 else [(0.04, 0), (0.045, 0.1), (0.0, 0.03)], (x, y, e), ("paint#e4dfd2@0.15", "paint#d9c9a4@0.1")[i % 2], 8)
solid(h, "green.table", N, 7.35, -4.1, z, 2.6, 0.95, 0.75, 0, draw=longtable)
for i, (x, y, t) in enumerate(((6.5, -4.75, math.pi), (7.4, -4.9, math.pi + 0.3), (8.2, -4.7, math.pi - 0.1), (6.6, -3.4, 0.0), (7.5, -3.3, 0.2), (8.3, -3.45, -0.2))): chair(on(x, y), N, x, y, z, t, "paint#7d2a24@0.1")
sofa(h, "green.sofa", N, 8.1, -1.85, z, 0, 2.0, "canvas#6b5a3a@0.25")
for x in (5.6, 8.0): tube_lamp(h, x, -3.8, CL, "green", candela=560)
film_poster(on(9, -5), E_, *sgn(E_, 9.56, -4.9), z, "LONG|ACRE", "A STUDENT FILM 2025", "paint#7a5a3c@0.1", "paint#f0e2c4@0.05")

# ---- Screening room: seats in rows, a screen, speakers, the booth behind.
for j in range(7):
    v = -5.5 - j * 1.12
    for u0, u1 in ((-20.6, -15.9),): seats(on(-18.2, v), N, u0, u1, v, z, "paint#2a2624@0.15", 0.75, 20 + j, "canvas#7a1f28@0.2")
m = on(-17.7, -14.3); yb = Y0 + 0.32; m.box((-20.7, yb, z + 0.75), (-14.7, yb + 0.05, z + 3.05), BLACK, "y-"); m.upright([(-20.6, z + 0.82), (-14.8, z + 0.82), (-14.8, z + 2.98), (-20.6, z + 2.98)], yb + 0.055, "paint#d9d8d2@0.03")
for x in (-20.4, -15.0): m.box((x - 0.28, yb + 0.05, z), (x + 0.28, yb + 0.4, z + 0.7), BLACK, "z-"); m.tube((x, yb + 0.4, z + 0.36), (x, yb + 0.41, z + 0.36), 0.2, CHAR, 14)
foam(on(-20.8, -9), W_, *(lambda a, c: (a, c))(-14.0, -5.0), sgn(W_, X0 + 0.33, 0)[1], z + 0.5, z + 2.9, size=1.5, seed=2); foam(on(-14.6, -9), E_, 5.0, 11.8, sgn(E_, -14.4, 0)[1], z + 0.5, z + 2.9, size=1.6, seed=3)
m = on(-19.2, -4.8); m.upright([(-19.6, z + 2.0), (-18.8, z + 2.0), (-18.8, z + 2.4), (-19.6, z + 2.4)], -4.49, "paint#0c0e10@0", -1)
def projector_(m, w, d, t): e = t / 2; m.box((-w / 2, -d / 2, -e), (w / 2, d / 2, -e + 1.35), CHAR, "z-"); m.box((-w / 2 + 0.05, -d / 2 - 0.1, -e + 1.35), (w / 2 - 0.05, d / 2, e), "paint#5d6163@0.15", "z-"); m.tube((0, -d / 2 - 0.1, -e + 1.6), (0, -d / 2 - 0.3, -e + 1.6), 0.09, BLACK, 12)
solid(h, "booth.projector", N, -19.2, -3.6, z, 0.75, 0.9, 1.9, 0, "metalSheet", draw=projector_); rack(h, "booth.reels", W_, *sgn(W_, X0 + 0.65, -2.4), z, 0, 1.5, 0.45, 2.0, "parts", 6)
for i in range(4): m = on(-17.7, -3.9); m.tube((-17.7 - i * 0.07, -4.0, z + 0.19), (-17.66 - i * 0.07, -4.0, z + 0.19), 0.19, "steel#7e8385@0.2", 16)
for y in (-13.0, -9.6, -6.2):
    for x in (-20.0, -15.4): b.lamp(x, y, CL, 0.25, 0.25, "cinema", 260, 6, "#ffcf9a")
b.lamp(-19.2, -2.9, CL, 0.6, 0.3, "cinema", 300, 5)

# ---- Upstairs. Editing in the leg: three suites and the machine room off a narrow passage.
z = U; WX = X0 + 0.33
for i, (y0, y1) in enumerate(((Y0 + 0.32, -11.2), (-11.2, -7.6), (-7.6, -4.0))):
    y = (y0 + y1) / 2; k = f"edit{i}"; at = y1 - 0.08
    edit_desk(h, k, N, -18.8, at - 0.62, z, 1, 2.3, i, False); foam(b.on(-18.8, y, z), N, -20.6, -16.9, at, z + 1.1, z + 2.3, size=0.62, seed=i)
    sofa(h, f"{k}.sofa", S_, 18.9, -(y0 + 0.58), z, 1, 1.9, ("canvas#3d4147@0.2", "canvas#6a3a33@0.25", "canvas#3a5248@0.2")[i]); b.lamp(-18.7, y, CU, 0.6, 0.6, "editing", 360, 6)
    room_sign(b.on(-15.6, y, z), W_, Y0 + 0.32 + (1.9, 5.4, 9.0)[i] + 0.9, sgn(W_, -16.12, 0)[1], z, 210 + i, ("GRADING", "EDIT 1", "EDIT 2")[i])
def servers(m, w, d, t):
    m.box((-w / 2, -d / 2 + 0.02, -t / 2), (w / 2, d / 2, t / 2), BLACK, "z-")
    for i in range(12):
        e = -t / 2 + 0.12 + i * 0.15; m.upright([(-w / 2 + 0.04, e), (w / 2 - 0.04, e), (w / 2 - 0.04, e + 0.12), (-w / 2 + 0.04, e + 0.12)], -d / 2 + 0.018, ("paint#3b3f43@0.1", "paint#54585c@0.1", "paint#2a2d30@0.1")[i % 3], -1)
        if i % 2: m.upright([(w / 2 - 0.12, e + 0.05), (w / 2 - 0.08, e + 0.05), (w / 2 - 0.08, e + 0.07), (w / 2 - 0.12, e + 0.07)], -d / 2 + 0.015, "paint#3fbf6a@0!0.6", -1)
for i in range(3): solid(h, f"servers{i}", N, -20.6 + i * 0.75, -1.9, z, 0.62, 0.9, 2.0, 1, "metalSheet", draw=servers)
rack(h, "tapes", N, -18.6, -3.65, z, 1, 2.6, 0.45, 2.1, "parts", 9)
m = b.on(-15.2, -8, z); [b.lamp(-15.2, y, CU, 0.3, 1.0, "editing", 380, 6) for y in (-12.6, -7.4, -2.8)]
for i, (y, t, l, f) in enumerate(((-4.6, "THE LAST|FERRY", "A STUDENT FILM 2023", "paint#5a3a5a@0.1"), (-10.0, "TIN|ROOF", "A STUDENT FILM 2022", "paint#7a3a2a@0.1"))): film_poster(m, E_, -y, sgn(E_, -14.4, 0)[1], z, t, l, f, "paint#f0e2c4@0.05")
board(m, W_, -14.0 + 2.3, sgn(W_, -16.12, 0)[1], z, 0.5, 0.18, ["QUIET PLEASE"], "paint#7d2a24@0.1", CREAM, 0.06, 1.9)

# Production office: six desks and the strip board of the whole film.
for i, (x, y, F) in enumerate(((-9.0, -5.1, N), (-7.1, -5.1, N), (-5.2, -5.1, N), (-9.0, -3.2, S_), (-6.6, -3.2, S_))):
    q = sgn(F, x, y); desk(h, f"prod{i}", F, *q, z, 1, screen=i != 3, seed=30 + i, papers=4)
m = b.on(-7, -2, z); x0, x1, w = -7.6, -5.7, -1.38; N.box(m, (x0, w - 0.03, z + 0.95), (x1, w, z + 2.15), BLACK, "y+"); r = random.Random(12)
for i in range(38): x = x0 + 0.05 + i * (x1 - x0 - 0.1) / 38; m.upright([(x, z + 1.0), (x + 0.042, z + 1.0), (x + 0.042, z + 2.0), (x, z + 2.0)], w - 0.033, r.choice(("paint#d9d4c4@0.05", "paint#d8b94a@0.05", "paint#7fae7a@0.05", "paint#7a9fc4@0.05", "paint#c97a6a@0.05")) if i % 6 != 5 else BLACK, -1)
small(m, "OAK KING  14 DAYS", ((x0 + x1) / 2, w - 0.034, z + 2.05), 0.06, WHITE, (1, 0, 0), fit=1.8); cabinet(h, "prod.files", E_, *sgn(E_, -3.48, -3.4), z, 1, 3)
for x in (-8.8, -5.2): tube_lamp(h, x, -3.8, CU, "offices", candela=600)
# Camera room: cases, a cleaning bench, the cage of lenses.
z = U; rack(h, "cam.cases", E_, *sgn(E_, 0.42, -4.6), z, 1, 2.2, 0.55, 2.1, "parts", 14); rack(h, "cam.cases2", W_, *sgn(W_, -3.0, -4.7), z, 1, 2.2, 0.55, 2.1, "stores", 15)
tube_lamp(h, -1.3, -3.4, CU, "offices", candela=520); m = b.on(-1.3, -3, z); stand(m, -2.75, -2.0, z, 1.5, 0.4); stand(m, -2.45, -2.5, z, 1.3, 1.1); apple(m, N, 0.2, -2.6, z, 3)
# Sound: a mixing desk that looks at a wall of cushions.
def mixer(m, w, d, t):
    e = t / 2; m.box((-w / 2, -d / 2, -e), (w / 2, d / 2, -e + 0.7), "planks#4b3a2c@0.12", "z-"); f = [(-w / 2 + 0.03, -d / 2 + 0.05, -e + 0.72), (w / 2 - 0.03, -d / 2 + 0.05, -e + 0.72), (w / 2 - 0.03, d / 2 - 0.1, e), (-w / 2 + 0.03, d / 2 - 0.1, e)]; m.face(f, CHAR, (0, -0.3, 1)); at = lambda u, v, o: tuple(f[0][k] + (f[1][k] - f[0][k]) * u + (f[3][k] - f[0][k]) * v + (0, 0, o)[k] for k in range(3)); m.box((-w / 2, d / 2 - 0.1, -e + 0.7), (w / 2, d / 2, e), "planks#4b3a2c@0.12", "z-"); r = random.Random(6)
    for i in range(24):
        u = 0.03 + i * 0.0395; v = r.uniform(0.12, 0.32); m.face([at(u + a, v + b_, 0.012) for a, b_ in ((0, 0), (0.016, 0), (0.016, 0.06), (0, 0.06))], WHITE if i % 6 else "paint#a8281e@0.05", (0, -0.3, 1))
        for j in range(3): m.face([at(u + a, 0.5 + j * 0.15 + b_, 0.012) for a, b_ in ((0, 0), (0.014, 0), (0.014, 0.05), (0, 0.05))], ("paint#4f86a8@0.05", "paint#c9a02c@0.05", "paint#8d9294@0.05")[j], (0, -0.3, 1))
solid(h, "sound.mixer", N, 2.55, -4.4, z, 2.6, 0.95, 1.0, 1, draw=mixer, turn=math.pi); swivel(b.on(2.9, -3.5, z), N, 2.5, -3.45, z, 0.2); foam(b.on(2, -5, z), S_, -4.9, -3.95, 5.94, z + 0.5, z + 2.3, size=0.6); foam(b.on(1, -4, z), W_, -5.8, -1.6, sgn(W_, 0.88, 0)[1], z + 0.7, z + 2.5, size=0.6, seed=8); [solid(h, f"sound.spk{i}", N, x, -5.6, z, 0.4, 0.4, 1.3, 1, "woodDoor", draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "planks#4b3a2c@0.12", "z-"), [m.tube((0, d / 2, e), (0, d / 2 + 0.006, e), k, BLACK, 12) for e, k in ((-0.25, 0.15), (0.15, 0.1), (0.42, 0.05))])) for i, x in enumerate((1.35, 4.55))]
b.lamp(2.9, -3.5, CU, 0.6, 0.6, "offices", 420, 6)
# Story room: the film pinned up along the walls, a model of the hall on the table.
def model(m, w, d, t):
    e = t / 2; m.box((-w / 2, -d / 2, e - 0.04), (w / 2, d / 2, e), OAK); [m.box((x - 0.03, y - 0.03, -e), (x + 0.03, y + 0.03, e - 0.04), CHAR, "z- z+") for x in (-w / 2 + 0.08, w / 2 - 0.08) for y in (-d / 2 + 0.08, d / 2 - 0.08)]; K = "paint#e2dccb@0.1"
    for a, c in (((-0.5, -0.3), (-0.48, 0.3)), ((-0.5, 0.28), (0.35, 0.3)), ((-0.5, -0.3), (0.35, -0.28))): m.box((*a, e), (*c, e + 0.2), K, "z-")
    m.box((-0.48, -0.28, e), (-0.36, 0.28, e + 0.12), "planks#a5743f@0.1", "z-"); m.box((-0.2, -0.04, e), (0.25, 0.04, e + 0.05), "planks#a5743f@0.1", "z-"); [m.box((x, y, e), (x + 0.015, y + 0.015, e + 0.09), BLACK, "z-") for x, y in ((0.5, -0.1), (0.55, 0.1), (0.45, 0.2))]
solid(h, "story.table", N, 7.4, -3.9, z, 1.9, 1.0, 0.76, 1, draw=model)
for x, y, t in ((6.8, -4.8, math.pi), (8.0, -4.75, math.pi + 0.3), (6.9, -3.0, 0), (8.2, -3.1, -0.3)): chair(b.on(x, y, z), N, x, y, z, t, "paint#50565c@0.1")
m = b.on(8, -2, z); r = random.Random(77)
for x0, n in ((7.72, 4), (5.16, 2)):  # the cards hang on the wall to the passage, either side of the door
    for i in range(n):
        for j in range(3):
            q = lambda a, c, o, mat: m.face([(x0 + i * 0.43 + a[0], -1.38 - o, z + 1.05 + j * 0.42 + c[0]), (x0 + i * 0.43 + a[1], -1.38 - o, z + 1.05 + j * 0.42 + c[0]), (x0 + i * 0.43 + a[1], -1.38 - o, z + 1.05 + j * 0.42 + c[1]), (x0 + i * 0.43 + a[0], -1.38 - o, z + 1.05 + j * 0.42 + c[1])], mat, (0, -1, 0)); a = r.uniform(0.05, 0.2)
            q((0, 0.36), (0, 0.3), 0.004, "paint#ece6d6@0.08"); q((0.03, 0.33), (0.1, 0.27), 0.006, r.choice(("paint#8d8a80@0.1", "paint#6f767a@0.1", "paint#a39a86@0.1"))); q((a, a + 0.09), (0.1, 0.18 + r.uniform(0, 0.06)), 0.008, "paint#2a2c2f@0.1")
tube_lamp(h, 7.4, -3.8, CU, "offices", candela=600)

# ---- Prop store under the mezzanine, the scene shop beside it, and the attic of old productions above.
z = G
for i, (x, y, k, sd) in enumerate(((11.0, -11.8, "props", 41), (13.7, -11.8, "stores", 42), (11.9, -9.9, "props", 43), (11.9, -5.2, "stores", 44))): rack(h, f"props{i}", N, x, y, z, 0, 2.4, 0.6, 2.2, k, sd, colour="paint#6b4a2e@0.25")
m = b.on(13.8, -10, z)
for i in range(5): drum(m, 14.9, -11.0 + i * 0.66, z, "planks#7a5634@0.3", r=0.3, high=0.85)
def throne(m, w, d, t): e = t / 2; m.box((-w / 2, -d / 2, -e), (w / 2, d / 2, -e + 0.5), "planks#5a3a24@0.2", "z-"); m.box((-w / 2, d / 2 - 0.12, -e + 0.5), (w / 2, d / 2, e), "planks#5a3a24@0.2", "z-"); [m.box((s * w / 2 - (0.1 if s > 0 else 0), -d / 2, -e + 0.5), (s * w / 2 + (0.1 if s < 0 else 0), d / 2 - 0.12, -e + 0.78), "planks#5a3a24@0.2", "z-") for s in (-1, 1)]; m.box((-w / 2 + 0.11, -d / 2 + 0.03, -e + 0.5), (w / 2 - 0.11, d / 2 - 0.12, -e + 0.57), "canvas#7a1f28@0.3", "z-"); [m.lathe([(0.05, 0), (0.07, 0.06), (0.0, 0.14)], (s * (w / 2 - 0.06), d / 2 - 0.06, e), "steel#c9a550@0.2", 8) for s in (-1, 1)]
solid(h, "props.throne", E_, *sgn(E_, 14.6, -6.6), z, 0.85, 0.75, 1.6, 0, draw=throne)
def cannon(m, w, d, t): e = -t / 2; [m.tube((x - 0.04, 0.05, e + 0.36), (x + 0.04, 0.05, e + 0.36), 0.36, "planks#6b4a2e@0.3", 14) for x in (-0.36, 0.36)]; m.tube((0, 0.6, e + 0.5), (0, -0.85, e + 0.72), 0.14, "paint#4a4d4c@0.4", 12, 0.1); m.beam((0, 0.05, e + 0.4), (0, 0.95, e + 0.08), 0.22, 0.14, "planks#6b4a2e@0.3"); small(m, "PLASTIC", (0.145, -0.1, e + 0.58), 0.08, WHITE, (0, 1, 0), fit=0.7)
solid(h, "props.cannon", N, 11.2, -7.6, z, 0.9, 1.9, 0.95, 0, "woodPost", draw=cannon)
board(b.on(12, -1, z), N, 11.9, 0.85, z, 1.7, 0.6, ["PROP STORE", "NOTHING HERE IS REAL", "THE HAMMERS ARE"], "paint#33402e@0.1", CREAM, 0.12, 1.6)
def swords(m, w, d, t):  # a weapons cage: rubber blades in a frame
    e = -t / 2; [m.beam((-w / 2, y, e + q), (w / 2, y, e + q), 0.05, 0.05, TIMBER) for y, q in ((-d / 2 + 0.05, 0.3), (d / 2 - 0.05, 0.3), (0, 1.15))]; [m.box((x - 0.03, -d / 2, e), (x + 0.03, d / 2, e + 0.06), TIMBER) or m.box((x - 0.03, -0.03, e), (x + 0.03, 0.03, e + 1.2), TIMBER) for x in (-w / 2 + 0.03, w / 2 - 0.03)]
    for i in range(10):
        x = -w / 2 + 0.15 + i * (w - 0.3) / 9
        if i in (3, 7): continue
        m.box((x - 0.025, -0.05, e + 0.08), (x + 0.025, -0.04, e + 1.02), "steel#9aa0a3@0.15"); m.box((x - 0.1, -0.065, e + 1.02), (x + 0.1, -0.03, e + 1.06), "steel#8a7440@0.2"); m.box((x - 0.018, -0.06, e + 1.06), (x + 0.018, -0.03, e + 1.24), "canvas#3a2a20@0.2")
solid(h, "props.swords", N, 13.4, -3.4, z, 1.7, 0.5, 1.25, 0, "woodPost", draw=swords)
# The shop: saw, benches, timber, paint and flats in the making.
lab.machine(h, "shop.saw", N, 18.9, -9.6, z, 0, "saw"); lab.machine(h, "shop.drill", N, 21.5, -11.7, z, 0, "drill")
def benchtop(m, w, d, e): m.box((-1.0, -0.1, e), (-0.6, 0.18, e + 0.18), "paint#a8281e@0.2", "z-"); m.box((0.3, -0.25, e), (1.1, 0.05, e + 0.04), PLY, "z-"); m.beam((0.4, -0.3, e + 0.06), (0.95, 0.1, e + 0.06), 0.09, 0.02, "steel#a4a7a9@0.1"); m.tube((-0.2, 0, e), (-0.2, 0, e + 0.2), 0.05, YELLOW, 8); m.box((-0.05, -0.2, e), (0.15, -0.05, e + 0.1), BLACK, "z-")
lab.workbench(h, "shop.bench", N, 17.2, -12.0, 19.9, -11.25, z, 0, stuff=benchtop); tools(b.on(18.5, -11.5, z), S_, -18.5, 12.15, z, 2.6, 1.1, 3)
def lumber_rack(m, w, d, t):
    e = -t / 2; [m.box((x - 0.05, -d / 2, e), (x + 0.05, -d / 2 + 0.1, t / 2), YELLOW, "z-") for x in (-w / 2 + 0.3, 0, w / 2 - 0.3)]; r = random.Random(5)
    for k in range(4):
        for x in (-w / 2 + 0.3, 0, w / 2 - 0.3): m.box((x - 0.04, -d / 2 + 0.1, e + 0.25 + k * 0.5), (x + 0.04, d / 2, e + 0.31 + k * 0.5), YELLOW)
        for i in range(5): l = r.uniform(0.75, 1.0) * w; m.box((-w / 2, -d / 2 + 0.12 + i * 0.12, e + 0.31 + k * 0.5), (-w / 2 + l, -d / 2 + 0.22 + i * 0.12, e + 0.36 + k * 0.5 + (0.05 if i % 2 else 0)), ("lumber#b58e5e@0.2", "lumber#a98557@0.25", "lumber#c29b69@0.2")[(i + k) % 3], "z-")
solid(h, "shop.lumber", E_, *sgn(E_, 21.55, -8.8), z, 3.0, 0.8, 2.1, 0, "woodPost", draw=lumber_rack)
rack(h, "shop.paint", N, 16.9, -2.6 + 0.25, z, 0, 2.2, 0.5, 2.0, "paint", 9)
def sawhorse(m, F, u, v, z): [m.beam(F(u - 0.5 + a * 1.0, v + o * 0.28, z), F(u - 0.5 + a * 1.0, v, z + 0.75), 0.05, 0.05, TIMBER, caps=False) for a in (0, 1) for o in (-1, 1)]; F.box(m, (u - 0.62, v - 0.05, z + 0.72), (u + 0.62, v + 0.05, z + 0.81), TIMBER)
m = b.on(18.6, -4.6, z); sawhorse(m, N, 17.6, -4.3, z); sawhorse(m, N, 17.6, -5.7, z)
fl = kit.panel("shop.flat", "parapet", "woodDoor", (17.6, -5.0, z + 0.86), 0, 0, (1.25, 0.1, 2.6), 0, supports=min(b.floors, key=lambda f: abs(f[4] - G) * 99 + max(f[0] - 17.6, 0, 17.6 - f[2]) + max(f[1] + 5, 0, -5 - f[3]))[5].name).mesh(None, True); fl.box((-0.62, -1.3, -0.05), (0.62, 1.3, 0.05), "ashlar#8f897a@0.5"); fl.face([(-0.62, 0.35, 0.052), (0.62, 0.1, 0.052), (0.62, 1.3, 0.052), (-0.62, 1.3, 0.052)], PLY, (0, 0, 1))
[m.lathe([(0.12, 0), (0.13, 0.2), (0.0, 0.17)], (x, y, z), c, 9) for x, y, c in ((18.6, -4.2, "paint#8f897a@0.1"), (18.75, -4.6, "paint#5f5a4e@0.1"), (18.5, -5.4, "paint#d7d3c8@0.1"))]
for x, y in ((12.4, -10.9), (12.4, -7.2), (12.4, -3.4), (14.2, -0.3), (19.5, -0.3)): tube_lamp(h, x, y, U - 0.3, "shop", candela=620)
for x, y in ((19.0, -10.3), (19.0, -6.0)): highbay(h, x, y, UT, "shop", 1900, 13)
z = U
for i, (x, y, k, sd) in enumerate(((10.9, -11.8, "stores", 51), (13.6, -11.8, "props", 52), (12.4, -6.9, "stores", 53), (12.4, -5.0, "props", 54))): rack(h, f"attic{i}", N, x, y, z, 1, 2.4, 0.6, 2.0, k, sd, colour="paint#6b4a2e@0.25")
m = b.on(12, -9.5, z); pallet(m, N, 10.9, -9.4, z, "canvas#8b6b43@0.25", 0.7, 3); mannequin(m, N, 14.4, -10.6, z, "canvas#33402e@0.3", turn=0.4); mannequin(m, N, 13.7, -10.4, z, "canvas#7a7f82@0.4", helmet=False, turn=-0.3)
def telly(m, w, d, t): r = random.Random(3); [m.box((-w / 2 + (i % 3) * w / 3 + 0.03, -d / 2, -t / 2 + i // 3 * 0.48), (-w / 2 + (i % 3 + 1) * w / 3 - 0.03, d / 2, -t / 2 + i // 3 * 0.48 + 0.45), ("planks#5a3a24@0.2", "paint#8d8779@0.2")[i % 2], "z-") or m.upright([(-w / 2 + (i % 3) * w / 3 + 0.08, -t / 2 + i // 3 * 0.48 + 0.08), (-w / 2 + (i % 3 + 0.72) * w / 3, -t / 2 + i // 3 * 0.48 + 0.08), (-w / 2 + (i % 3 + 0.72) * w / 3, -t / 2 + i // 3 * 0.48 + 0.38), (-w / 2 + (i % 3) * w / 3 + 0.08, -t / 2 + i // 3 * 0.48 + 0.38)], -d / 2 - 0.003, "paint#31403c@0.02", -1) for i in range(9)]
solid(h, "attic.tellies", N, 12.4, -2.9, z, 1.8, 0.5, 1.44, 1, "woodDoor", draw=telly)
for x, y in ((12.4, -10.6), (12.4, -4.2), (18.6, -0.6)): tube_lamp(h, x, y, UT, "shop", candela=620, hang=1.2)
