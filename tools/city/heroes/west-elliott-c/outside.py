# The terrace below Elliott B's steps, the patio towards Elliott A, aprons, heat pumps, places, the occupation. Runs inside model.py.
D0 = G - 0.02; cuts = [cut_ring(kit, RING, G - 0.45)]; WALK = ("concrete#c6bca9@0.4", "concrete#bcb19c@0.45"); CAP = "stucco#d6ccb6@0.35"; DECK = ("planks#a98a63@0.35", "planks#a08059@0.35"); X1, Y0, Y1 = 13.42, -5.2, 5.4
# ---- East: a terrace cut into the hill, level with the common room; thirteen steps of Elliott B come down to it.
for i in range(4): y0, y1 = Y0 + (Y1 - Y0) * i / 4, Y0 + (Y1 - Y0) * (i + 1) / 4; kit.slab(f"terrace{i}", 10.45, y0, X1, y1, D0, 0.4, "slab", 0, WALK[i % 2], None, inside=False)
cuts.append(cut_box(kit, 10.4, Y0 - 0.1, X1 + 0.25, Y1 + 0.1, D0 - 0.3))
for a, c in ((Y0 - 0.15, -1.76), (2.05, Y1 + 0.15)): s.sloped_wall((X1 + 0.16, a), (X1 + 0.16, c), D0 - 0.4, land(X1 + 0.3, a) + 0.45, land(X1 + 0.3, c) + 0.45, 0.32, STONE, CAP, build="limestone")
s.sloped_wall((10.65, Y1 + 0.15), (X1, Y1 + 0.15), D0 - 0.4, land(10.6, Y1) + 0.45, land(X1, Y1) + 0.45, 0.3, STONE, CAP, build="limestone"); s.sloped_wall((12.35, Y0 - 0.15), (X1, Y0 - 0.15), D0 - 0.4, land(12.3, Y0) + 0.45, land(X1, Y0) + 0.45, 0.3, STONE, CAP, build="limestone")
footpath(s, land, [(11.45, Y0), (11.9, -7.6), (9.2, -13.7)], 1.5, WALK, cuts=cuts, ends={(11.45, Y0): D0})
def longtable(m, w, d, t):
    for i in range(4): m.box((-w / 2, -0.4 + i * 0.2 + 0.005, t / 2 - 0.05), (w / 2, -0.4 + i * 0.2 + 0.195, t / 2), DECK[i % 2])
    for x in (-w / 2 + 0.35, w / 2 - 0.35): m.box((x - 0.04, -0.34, -t / 2), (x + 0.04, 0.34, t / 2 - 0.05), CHAR, "z-")
def plank(m, w, d, t): m.box((-w / 2, -d / 2, t / 2 - 0.06), (w / 2, d / 2, t / 2), DECK[0]); [m.box((x - 0.03, -d / 2 + 0.04, -t / 2), (x + 0.03, d / 2 - 0.04, t / 2 - 0.06), CHAR, "z-") for x in (-w / 2 + 0.3, w / 2 - 0.3)]
s.block(11.62, 2.35, 12.42, 5.05, D0, D0 + 0.76, OAK, build="woodPost", draw=lambda m, w, d, t: longtable(Raised(m, 0, True), d, w, t))
for x in (11.2, 12.84): s.block(x - 0.17, 2.45, x + 0.17, 4.95, D0, D0 + 0.46, OAK, build="woodPost", draw=lambda m, w, d, t: plank(Raised(m, 0, True), d, w, t))
def grill(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + 0.82), BUFF, "z-"); m.box((-w / 2 - 0.04, -d / 2 - 0.04, -t / 2 + 0.82), (w / 2 + 0.04, d / 2 + 0.04, -t / 2 + 0.9), PRECAST); [m.box((x0, d / 2 - 0.1, -t / 2 + 0.9), (x1, d / 2, t / 2), BUFF, "z-") for x0, x1 in ((-w / 2, w / 2),)]; m.box((-w / 2, -d / 2 + 0.05, -t / 2 + 0.9), (-w / 2 + 0.1, d / 2, t / 2), BUFF, "z-"); m.box((w / 2 - 0.1, -d / 2 + 0.05, -t / 2 + 0.9), (w / 2, d / 2, t / 2), BUFF, "z-")
    m.box((-w / 2 + 0.1, -d / 2 + 0.05, -t / 2 + 0.9), (w / 2 - 0.1, d / 2 - 0.1, -t / 2 + 0.93), "charred#2a2522@0.5", "z-"); [m.beam((-w / 2 + 0.1, y, -t / 2 + 1.08), (w / 2 - 0.1, y, -t / 2 + 1.08), 0.012, 0.012, STEELY) for y in [(-d / 2 + 0.1) + i * 0.055 for i in range(9)]]
s.block(12.55, -4.95, 13.3, -3.55, D0, D0 + 1.35, BUFF, build="brick", draw=lambda m, w, d, t: grill(Raised(m, 0, True), d, w, t)); s.bin(12.95, -3.1, D0)
# Lamps on two cords from the eaves to three posts on the wall
for i, y in enumerate((-3.6, 4.0)):
    p = kit.panel(f"cordpost{i}", "column", "steelColumn", (X1 + 0.16, y, 1.75), 0, 0, (0.1, 2.9, 0.1), 0); m = p.mesh((0, 0, 0)); m.tube((X1 + 0.16, y, 0.6), (X1 + 0.16, y, 3.2), 0.035, CHAR, 8); q = [(X1 + 0.16 + (10.5 - X1 - 0.16) * t, y + (0.2 - y) * t * 0.7, 3.15 - 0.35 * math.sin(math.pi * t)) for t in [j / 6 for j in range(7)]]
    for a, c in zip(q, q[1:]): m.beam(a, c, 0.012, 0.012, IRON); m.lathe([(0.012, 0.0), (0.045, -0.06), (0.03, -0.12), (0, -0.13)][::-1], a, "paint#ffdf9e@0!0.9", 6)
    kit.light((12.0, y * 0.8, 2.7), "#ffcf8a", 300, 6, "terrace")
# ---- West: the patio round the landing of Elliott A's steps, two wings with tables and herb beds.
level_slab(h, "patio.n", [(-10.95, 1.32), (-13.6, 1.32), (-13.2, 5.6), (-10.95, 6.7)], D0, WALK[0], land); level_slab(h, "patio.s", [(-10.95, -7.0), (-13.2, -5.6), (-13.6, -1.92), (-10.95, -1.92)], D0, WALK[0], land); level_slab(h, "patio.m", [(-10.95, -1.92), (-11.8, -1.92), (-11.8, 1.32), (-10.95, 1.32)], D0, WALK[1], land)
cuts += [cut_ring(kit, q, D0 - 0.3) for q in ([(-10.9, 1.3), (-13.6, 1.3), (-13.2, 5.6), (-10.9, 6.7)], [(-10.9, -7.0), (-13.2, -5.6), (-13.6, -1.9), (-10.9, -1.9)], [(-10.9, -1.9), (-11.8, -1.9), (-11.8, 1.3), (-10.9, 1.3)])]
beds = [[(-13.75, 1.5), (-15.0, 2.2), (-14.6, 6.6), (-13.35, 5.7)], [(-13.75, -2.1), (-13.35, -5.7), (-14.7, -7.0), (-15.1, -2.9)]]
for i, q in enumerate(beds): angular_bed(h, f"herbs{i}", q, land, 0.42, seed=31 + i)
def cafe(m, w, d, t): m.lathe([(0.24, -t / 2), (0.22, -t / 2 + 0.03), (0.035, -t / 2 + 0.05), (0.035, t / 2 - 0.03), (0.4, t / 2 - 0.03), (0.4, t / 2), (0, t / 2)], (0, 0, 0), CHAR, 14)
def seat(m, w, d, t): m.box((-0.2, -0.2, 0.02 - t / 2 + 0.42), (0.2, 0.2, -t / 2 + 0.46), DECK[0]); m.box((-0.2, 0.17, -t / 2 + 0.5), (0.2, 0.2, t / 2), DECK[0]); [m.box((x - 0.012, y - 0.012, -t / 2), (x + 0.012, y + 0.012, -t / 2 + (0.44 if y < 0 else 0.8)), CHAR, "z- z+") for x in (-0.18, 0.18) for y in (-0.18, 0.18)]
for x, y, a in ((-12.8, 3.9, math.pi / 2), (-12.75, -4.3, math.pi / 2)):
    s.block(x - 0.4, y - 0.4, x + 0.4, y + 0.4, D0, D0 + 0.74, CHAR, build="metalSheet", draw=cafe)
    for i in range(2): t_ = a + i * math.pi; p = kit.panel(f"patioseat{x}.{y}.{i}", "parapet", "metalSheet", (x + 0.78 * math.cos(t_), y + 0.78 * math.sin(t_), D0 + 0.41), t_ - math.pi / 2, 0, (0.42, 0.82, 0.42), 0); seat(p.mesh(), 0.42, 0.42, 0.82)
# ---- South and north doors: aprons, oak hoods on steel, the name.
for sgn, e in ((-1, 6), (1, 2)):
    y0, y1 = sorted((sgn * 13.15, sgn * 14.75)); kit.slab(f"apron{sgn}", -1.7, y0, 1.7, y1, D0, 0.6, "slab", 0, WALK[1], None, inside=False); cuts.append(cut_box(kit, -1.7, y0, 1.7, y1, D0 - 0.3))
    y0, y1 = sorted((sgn * 13.1, sgn * 14.7)); near_ = next(p.name for p in kit.panels if p.name.startswith(f"A.e{e}.0.") and p.kind == "wall" and abs(p.center[0]) < 1); p = kit.slab(f"hood{sgn}", -1.5, y0, 1.5, y1, 2.94, 0.14, "slab", 0, SHEET, SLAT, kind="roof", inside=False, supports=near_); m = p.mesh((0, 0, 0)); m.box((-1.53, y0 - 0.01, 2.76), (1.53, y1 + 0.02, 2.96), CHAR, "z- z+"); [m.beam((x, sgn * 14.5, 2.95), (x, sgn * 13.15, 4.0), 0.03, 0.03, CHAR) for x in (-1.35, 1.35)]; kit.light((0, sgn * 14.2, 2.6), "#ffdcaa", 260, 5, "terrace")
    fc = A.facades[e]; m = fc.mesh(next(p for p in kit.panels if p.name == near_)); small(m, "ELLIOTT C", ((-1.15 if sgn < 0 else 1.15), sgn * 13.19, 3.09), 0.17, CREAM, (1 if sgn < 0 else -1, 0, 0), fit=2.3)
footpath(s, land, [(0, 14.75), (0, 20.4)], 2.4, WALK, cuts=cuts, ends={(0, 14.75): D0}); footpath(s, land, [(0, -14.75), (0, -16.2)], 2.8, WALK, cuts=cuts, ends={(0, -14.75): D0})
for x, sgn in ((-4.2, 1), (4.4, 1), (-4.4, -1), (4.4, -1)): q = [(x - 1.9, sgn * 13.35), (x + 1.9, sgn * 13.35), (x + 1.5, sgn * 14.25), (x - 1.7, sgn * 14.05)]; angular_bed(h, f"bed{x}{sgn}", q, land, 0.32, seed=int(x * 7 + sgn), thick=0.2); beds.append(q)
s.totem(2.9, 16.0, land(2.9, 16.0), math.pi, "ELLIOTT C", ("COMMON HOUSE", "KITCHEN  WORKSHOP")); s.totem(-14.9, -8.6, land(-14.9, -8.6), -math.pi / 2, "ELLIOTT C", ("COMMON HOUSE", "KITCHEN  WORKSHOP"))
for x, y in ((-12.6, -7.9), (-12.4, 8.2), (12.3, 7.4), (3.4, -15.9), (-2.4, 17.4)): s.lamp(x, y, land(x, y))
for i, y in enumerate((8.8, 10.4)):  # the heat pumps of the renovation behind a slatted screen
    x = 12.2; g = land(x, y); s.block(x - 0.45, y - 0.6, x + 0.45, y + 0.6, g, g + 1.35, CONC, build="metalSheet", draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2 - 0.35), (w / 2, d / 2, -t / 2 + 0.05), CONC, "z-"), vent_unit(Raised(m, -t / 2 + 0.05, True), d, w, t - 0.05)))
g = land(13.2, 9.6); p = kit.panel("screen", "parapet", "woodPost", (13.1, 9.6, g + 0.6), 0, 0, (0.1, 2.2, 3.4), 0); m = p.mesh((0, 0, 0)); [m.box((13.06, 7.9 + i * 0.2, g - 0.2), (13.1, 7.9 + i * 0.2 + 0.15, g + 1.7), DECK[i % 2], "z-") for i in range(17)]; [m.box((13.1, 7.9, g + z), (13.14, 11.25, g + z + 0.08), CHAR) for z in (0.3, 1.3)]
m = A.facades[4].mesh(next(p for p in kit.panels if p.name == "A.e4.0.0")); [m.tube((q[0], 0.06, 0.4), (q[0], 0.06, 2.9), 0.03, GALV, 6) for q in ((0.35,), (0.47,))]
for i in range(3): rack(s, land, -5.4 - i * 0.85, 16.2, math.pi / 2)
bicycle(s, land, -5.85, 16.25, math.pi / 2, "paint#3f6b8a@0.2")

# ---- The army holds it: a mess hall. Set `occupied`.
hold = "occupied"
def kettles(m, w, d, t):
    b_ = -t / 2; m.box((-w / 2, -d / 2, b_ + 0.12), (w / 2, d / 2, b_ + 0.55), ARMYGREEN); [m.beam((x, y, b_), (x, y, b_ + 0.12), 0.05, 0.05, IRON) for x in (-w / 2 + 0.08, w / 2 - 0.08) for y in (-d / 2 + 0.08, d / 2 - 0.08)]
    for i, x in enumerate((-w / 3, 0, w / 3)): m.lathe([(0.24, b_ + 0.55), (0.25, t / 2 - 0.08), (0.2, t / 2 - (0.08 if i == 1 else 0.02)), (0, t / 2 - (0.1 if i == 1 else 0))], (x, 0, 0), STEELY, 12); m.box((x - 0.13, -d / 2 - 0.01, b_ + 0.2), (x + 0.13, -d / 2, b_ + 0.42), "paint#ff8a3a@0!0.6" if i == 1 else "paint#23261e@0.3", "y+")
solid(h, "occ.kettles", Frame(5.6, 2.2, 0), 0, 0, G, 2.0, 0.75, 1.15, 0, build="metalSheet", set_=hold, draw=kettles); solid(h, "occ.table", Frame(5.6, 0.7, 0), 0, 0, G, 2.6, 0.7, 0.78, 0, build="woodDoor", set_=hold, draw=lambda m, w, d, t: (plain_table("planks#7a5b38@0.25", "lumber#7b6340@0.3")(m, w, d, t), [m.lathe([(0.09, 0), (0.1, 0.05), (0.09, 0.05), (0.07, 0.01), (0, 0.01)], (-1.1 + i * 0.28, 0.12 * (i % 2), t / 2), GALV, 8) for i in range(8)]))
crates(h, "occ.c0", wall("x+", XE, 3.6), 0.2, -1.0, G, 0, 6, seed=3); crates(h, "occ.c1", wall("y+", NW - 0.08, -2.9), 0, -0.5, G, 0, 4, seed=8)
for i, (x, y) in enumerate(((2.6, 9.1), (9.0, 8.4))): cot(h, f"occ.cot{i}", Frame(x, y, math.pi / 2), 0, 0, G, 0, seed=i + 2)
map_table(h, "occ.map", Frame(0.5, 5.2, 0.0), 0, 0, F1, 1, w=1.8, d=0.9); radio(h, "occ.radio", Frame(2.4, 5.0, 0.0), 0, 0, F1, 1); kit.light((0.5, 5.2, F1 + 1.8), "#ffb765", 400, 6, hold)
bags(h, 7.6, NBAL + 0.45, F1, 1, 0.0, 1.2, 3); bags(h, 2.2, BAL - 0.42, F1, 1, 0.0, 2.2, 3); bags(h, 11.7, 1.95, D0, 0, 0.0, 1.5, 4); bags(h, -1.9, -16.9, land(-1.9, -16.9), 0, 0.3, 2.2, 4); bags(h, -13.0, 1.75, D0, 0, 0.0, 1.0, 4)
for e, i in ((2, 1), (6, 5)): fc = A.facades[e]; u = 14.5 * (i + 0.5) / 7; q, a_ = fc.point(u, 0.06), (0.0 if e == 6 else math.pi); hang(kit, f"occ.h{e}", (*q[:2], TOP - 0.2), 1.2, 2.5, a_, f"A.e{e}.1.{i}", 1, seed=e)
standard(kit, s, (3.6, 18.6, land(3.6, 18.6)), 4.2, hold, ground=True); standard(kit, s, (-3.6, -17.2, land(-3.6, -17.2)), 4.2, hold, ground=True)

save_info(kit, cuts=cuts, clear=[[[-15.2, -7.4], [-10.8, -7.4], [-10.8, 7.0], [-15.2, 7.0]], [[10.4, -5.5], [13.8, -5.5], [13.8, 5.8], [10.4, 5.8]], [[-7.0, 13.0], [7.0, 13.0], [7.0, 17.0], [-7.0, 17.0]], [[-1.6, 17.0], [1.6, 17.0], [1.6, 20.6], [-1.6, 20.6]], [[-7.0, -17.4], [7.0, -17.4], [7.0, -13.0], [-7.0, -13.0]], [[11.0, -5.2], [12.8, -7.6], [10.2, -14.2], [8.4, -13.4], [10.9, -7.2]], [[11.5, 7.8], [13.3, 7.8], [13.3, 11.4], [11.5, 11.4]]])
for g_, n_, p, note in (("Outside", "Terrace", (12.0, 0.2, D0), "thirteen steps up to Elliott B, a cooking place, a long table"), ("Outside", "Patio", (-11.4, -0.3, D0), "ten steps down to Elliott A"), ("Outside", "South door", (0.0, -14.2, D0), ""), ("Outside", "North door", (0.0, 14.2, D0), ""),
    ("Ground floor", "Common room", (-6.0, 0.2, G), "open to the roof"), ("Ground floor", "The hearth", (0.0, -1.9, G), "round fire under a copper hood"), ("Ground floor", "Kitchen", (-5.6, -7.0, G), "two islands, eight hobs"), ("Ground floor", "Workshop", (5.9, 9.1, G), ""), ("Ground floor", "Piano corner", (-5.6, 11.0, G), "behind the stair"), ("Ground floor", "Men", (4.0, -6.8, G), ""), ("Ground floor", "Women", (4.0, -10.9, G), ""), ("Ground floor", "Coffee bar", (4.0, -3.9, G), "under the gallery"),
    ("Upper floor", "Gallery", (2.0, -4.2, F1), "two flights reach it"), ("Upper floor", "Uphill gallery", (7.9, 0.0, F1), "over the terrace door, sees Elliott B's steps"), ("Upper floor", "Loft", (5.0, 6.4, F1), "bean bags and shelves"), ("Upper floor", "Council room", (-4.6, -6.6, F1), ""), ("Upper floor", "House office", (3.0, -7.0, F1), ""), ("Upper floor", "Window seat", (0.0, 12.0, F1), "the whole north gable")): kit.place(g_, n_, p, note)
h.finish()
