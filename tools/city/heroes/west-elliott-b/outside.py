# The gallery walk, the ends, the light well behind the house, the promenade, the roof, the occupation. Runs inside model.py.
land = E.land; D0 = G - 0.02; cuts = []; WALK = ("concrete#c6bca9@0.4", "concrete#bcb19c@0.45"); CAP = "stucco#d6ccb6@0.35"; CY = -4.9  # y of the way across to Elliott C
def nearest_way(x, y):
    """The height of the paving under a point."""
    best = None
    for p in kit.panels:
        if p.kind != "floor" or not p.name.startswith(("prom", "land", "strip", "terrace")) or ".foot" in p.name: continue
        q = p.local((x, y, p.center[2])); w, l = p.props["size"][0] / 2, p.props["size"][1] / 2; o = max(abs(q[0]) - w, 0) + max(abs(q[1]) - l, 0)
        if best is None or o < best[0]: best = (o, p)
    p = best[1]; c, s_ = math.cos(p.yaw), math.sin(p.yaw); v = -(x - p.center[0]) * s_ + (y - p.center[1]) * c; return p.center[2] + 0.15 / math.cos(p.tilt) + v * math.tan(p.tilt) if p.tilt else p.center[2] + p.props["size"][2] / 2
for i in range(12): kit.slab(f"walk{i}", -8.3, E.line(i), -5.91, E.line(i + 1), D0, 0.45, "slab", 0, WALK[i % 2], None, inside=False)
cuts.append(cut_box(kit, -8.3, -21.7, 5.9, 21.7, D0 - 0.33))
for y0, y1 in ((-21.7, CY - 1.7), (CY + 1.7, 21.7)):  # the edge of the walk above the yard: a kerb with planting under it
    n = round((y1 - y0) / 3)
    for i in range(n): a, c = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; s.sloped_wall((-8.42, a), (-8.42, c), -0.9, D0 + 0.42, D0 + 0.42, 0.26, STONE, CAP, build="limestone")
YARD = -1.92; s.steps((-12.38, CY, YARD), (-8.3, CY, D0), 3.2, 13, WALK[1], cheeks=STONE)  # thirteen steps down to the terrace of Elliott C, which is dug into the slope
cuts += [cut_box(kit, -8.3 - 0.68 * (i + 1), CY - 1.75, -8.3 - 0.68 * i, CY + 1.75, D0 - 0.337 * (i + 1) - 0.35) for i in range(6)]
DX = E.x((CORR0 + CORR1) / 2)
for sgn in (1, -1):  # level pads at the end doors; from there the ground climbs north and falls a little south
    s.pad(DX - 1.7, 21.75 if sgn > 0 else -23.6, DX + 1.7, 23.6 if sgn > 0 else -21.75, D0, 0.4, WALK[1], STONE); cuts.append(cut_box(kit, DX - 1.8, 21.7 if sgn > 0 else -23.7, DX + 1.8, 23.7 if sgn > 0 else -21.7, D0 - 0.3))
footpath(s, land, [(DX, 23.6), (DX, 28.6)], 2.6, WALK, cuts=cuts, ends={(DX, 23.6): D0, (DX, 28.6): land(DX, 28.6) + 0.02}); footpath(s, land, [(-7.1, 21.7), (-7.1, 27.6)], 2.4, WALK, cuts=cuts, ends={(-7.1, 21.7): D0, (-7.1, 27.6): land(-7.1, 27.6) + 0.02}); footpath(s, land, [(-7.1, -21.7), (-7.1, -26.0)], 2.4, WALK, cuts=cuts, ends={(-7.1, -21.7): D0, (-7.1, -26.0): land(-7.1, -26.0) + 0.02})
footpath(s, land, [(DX, -23.6), (DX, -26.4)], 2.6, WALK, cuts=cuts, ends={(DX, -23.6): D0, (DX, -26.4): land(DX, -26.4) + 0.02}); footpath(s, land, [(DX + 1.3, -25.6), (7.6, -23.4)], 2.2, WALK, cuts=cuts)
for sgn in (1, -1):
    y0, y1 = sorted((sgn * 21.75, sgn * 23.2)); F_ = E.north if sgn > 0 else E.south; a_ = -4.3; u = DX - a_ if sgn > 0 else 5.9 - DX; p = kit.slab(f"hood{sgn}", DX - 1.3, y0, DX + 1.3, y1, G + 2.95, 0.16, "slab", 0, ROOFING, "stucco#e4dccb@0.25", kind="roof", inside=False, supports=E.near(F_, 0, u).name); p.mesh((0, 0, 0)).box((DX - 1.32, y0 - 0.02, G + 2.77), (DX + 1.32, y1 + 0.02, G + 2.97), PRECAST, "z- z+")
# Behind the house the hill stands higher than the floor: a paved light well, open at the north end.
for i in range(12): kit.slab(f"well{i}", 5.91, E.line(i), 7.5, E.line(i + 1), D0 - 0.05, 0.4, "slab", 0, WALK[(i + 1) % 2], None, inside=False)
cuts.append(cut_box(kit, 5.8, -21.7, 7.75, 21.7, D0 - 0.3))
for i in range(14): a, c = -21.7 + 43.4 * i / 14, -21.7 + 43.4 * (i + 1) / 14; t = lambda y: max(land(7.9, y) + 0.12, D0 + 0.42); s.sloped_wall((7.64, a), (7.64, c), -0.5, t(a), t(c), 0.28, STONE, CAP, build="limestone")
footpath(s, land, [(6.7, 21.7), (6.7, 28.4)], 1.5, WALK, cuts=cuts, ends={(6.7, 21.7): D0 - 0.05, (6.7, 28.4): land(6.7, 28.4) + 0.02}); s.sloped_wall((5.91, -21.6), (7.5, -21.6), -0.5, land(6, -22.4) + 0.2, land(7.5, -22.4) + 0.2, 0.24, STONE, CAP, build="limestone")
for i, y in enumerate((-16.4, -14.2, 7.6)): s.block(5.95, y - 0.85, 6.45, y + 0.85, D0 - 0.05, D0 + 1.15, CONC, build="metalSheet", draw=lambda m, w, d, t: vent_unit(Raised(m, -t / 2, True), d, w, t))
r = random.Random(28)
for k in range(3):
    for i in range(1, 11):
        for o in (0.25, 0.75):
            if r.random() > 0.3 or k == 0: continue
            u = E.bay * (i + o); m = E.back.mesh(E.near(E.back, k, u)); z = E.F[k] + 0.18; m.box((u - 0.33, 0.045, z), (u + 0.33, 0.3, z + 0.42), "paint#b9b5a8@0.45"); [m.quad((u - 0.29, 0.303, z + 0.06 + j * 0.08), (u + 0.29, 0.303, z + 0.06 + j * 0.08), (u + 0.29, 0.303, z + 0.1 + j * 0.08), (u - 0.29, 0.303, z + 0.1 + j * 0.08), "paint#6d6f6b@0.4", (0, 1, 0)) for j in range(4)]
for i in range(5): rack(s, land, -10.4, 6.0 + i * 0.85, 0.0)
bicycle(s, land, -10.35, 6.45, 0.0, "paint#c08a32@0.2"); bicycle(s, land, -10.45, 8.1, 0.0, "paint#33507a@0.25", -0.1)
s.totem(-3.6, -25.4, land(-3.6, -25.4), 0.0, "ELLIOTT B", ("LANGUAGES  HELP DESK", "STUDY ABROAD")); s.totem(3.6, 26.6, land(3.6, 26.6), math.pi, "ELLIOTT B", ("LANGUAGES  HELP DESK", "STUDY ABROAD"))
for x, y in ((-9.6, -23.0), (-9.7, 23.6), (9.4, -8.0), (9.6, 9.0), (3.2, -24.6)): s.lamp(x, y, land(x, y))
for y in (-14.6, 5.6, 12.4): s.bench(-7.95, y, D0, math.pi / 2)
s.bin(-7.95, 7.2, D0); s.pot(-7.8, -20.8, D0, 0.5); s.pot(-7.8, 20.8, D0, 0.5); s.pot(-7.8, -7.6, D0, 0.5)
exec(compile((HERE / "promenade.py").read_text(), "promenade.py", "exec"))
exec(compile((HERE / "plaza.py").read_text(), "plaza.py", "exec"))
# The roof: the plant house of the aerial picture, vents, and the two dishes of the language laboratory.
over = lambda x, y: min((p for p in kit.panels if p.name.startswith("brim")), key=lambda p: math.dist(p.center[:2], (x, y))).name; RZ = E.roof + 0.3
def on_roof(name, x0, y0, x1, y1, high, build, draw): p = kit.panel(name, "parapet", build, ((x0 + x1) / 2, (y0 + y1) / 2, RZ + high / 2), 0, 0, (x1 - x0, high, y1 - y0), 3, supports=over((x0 + x1) / 2, (y0 + y1) / 2)); draw(p.mesh((*p.center[:2], RZ)), x1 - x0, y1 - y0, high)
on_roof("planthouse", 1.4, -5.6, 4.2, -1.8, 0.9, "metalSheet", lambda m, w, d, t: (m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, t), "seamMetal#a9604f@0.4", "z-"), [m.box((-w / 2 - 0.02, -d / 2 + 0.3 + i * 0.8, 0.2), (-w / 2, -d / 2 + 0.8 + i * 0.8, 0.75), "paint#4a3a33@0.3", "x+") for i in range(4)]))
def dish(m, w, d, t): m.tube((0, 0, 0), (0, 0, 0.55), 0.04, GALV, 6); m.box((-0.3, -0.3, 0), (0.3, 0.3, 0.06), CONC, "z-"); rim = [(0.42 * math.cos(i * math.pi / 6), -0.12 - 0.22, 0.75 + 0.42 * math.sin(i * math.pi / 6) + 0.12) for i in range(12)]; [m.face([(0, -0.08, 0.75), rim[i], rim[(i + 1) % 12]][::o], "paint#d6d4cc@0.3", (0, -o, 0)) for i in range(12) for o in (1, -1)]; m.tube((0, -0.1, 0.75), (0, -0.6, 0.95), 0.012, IRON, 4)
for i, (x, y) in enumerate(((-1.6, 14.6), (-0.2, 15.9))): on_roof(f"dish{i}", x - 0.4, y - 0.4, x + 0.4, y + 0.4, 1.1, "metalSheet", dish)
for i, y in enumerate((-13.0, -11.0, -8.0, 1.2, 5.6)): on_roof(f"vent{i}", 3.0, y - 0.2, 3.4, y + 0.2, 0.75, "metalSheet", lambda m, w, d, t: (m.lathe([(0.2, 0), (0.1, 0.1), (0.09, t - 0.25)], (0, 0, 0), GALV, 8), m.lathe([(0.17, t - 0.26), (0.18, t - 0.12), (0, t)], (0, 0, 0), GALV, 8)))

# ---- The army holds it: set `occupied`.
hold = "occupied"
for i, j in enumerate((2, 6, 9)): hang(kit, f"occ.g{i}", (-6.02, E.line(j) + 1.8, E.F[2] - 0.1), 1.5, 2.9, math.pi / 2, f"g2.{j}", 2, seed=i + 3)
bags(h, -7.6, -19.2, D0, 0, 0.0, 1.3, 4); bags(h, -7.6, 15.2, D0, 0, 0.0, 1.3, 4); bags(h, -5.5, -1.6, E.F[2], 2, math.pi / 2, 2.4, 3); bags(h, -5.5, 18.4, E.F[1], 1, math.pi / 2, 2.0, 3); bags(h, 8.6, -32.0, FOOT, 0, 0.45, 2.4, 4)
standard(kit, s, (-10.2, 24.6, land(-10.2, 24.6)), 4.2, hold, ground=True); standard(kit, s, (19.4, -8.0, land(19.4, -8.0)), 4.2, hold, ground=True)
crates(h, "occ.c0", wall("y-", -Y + 0.28, -3.0), 0, -1.6, G, 0, 6, seed=5); crates(h, "occ.c1", wall("y+", Y - 0.28, -1.0), 0, -0.6, E.F[2], 2, 3, seed=9); map_table(h, "occ.map", Frame(-2.4, 18.9, 0.0), 0, 0, E.F[1], 1, w=1.8, d=0.9); radio(h, "occ.radio", Frame(-3.85, 18.75, 0.3), 0, 0, E.F[1], 1); kit.light((-2.4, 19.0, E.F[1] + 1.8), "#ffb765", 400, 6, hold)
cuts += [cut_ring(kit, *q) for q in rings]
save_info(kit, cuts=cuts, open=[[-4.5, y - 0.9, z, -4.2, y + 0.9, z + 2.5] for z in E.F for y in (-20.85, 20.85)] + [[DX - 0.9, sgn * 21.6 - 0.3, G, DX + 0.9, sgn * 21.6 + 0.3, G + 2.5] for sgn in (1, -1)],
    clear=[[[-8.8, -27.0], [-5.8, -27.0], [-5.8, 28.0], [-8.8, 28.0]], [[-11.4, CY - 2], [-8.2, CY - 2], [-8.2, CY + 2], [-11.4, CY + 2]], [[-4.6, 21.7], [4.4, 21.7], [4.4, 29.0], [-4.6, 29.0]], [[-4.6, -27.0], [8.4, -27.0], [8.4, -21.7], [-4.6, -21.7]], [[5.8, -21.8], [8.0, -21.8], [8.0, 28.6], [5.8, 28.6]], [[6.4, -23.0], [10.4, -21.6], [12.0, -28.0], [8.0, -29.8]]] + [[[round(x, 2), round(y, 2)] for x, y in q[0]] for q in rings])
for g_, n_, p, note in (("Outside", "Gallery walk", (-7.0, -12.0, D0), "level with the ground floor, a kerb above the yard of Elliott C"), ("Outside", "Way across to Elliott C", (-12.0, CY, YARD), "thirteen steps down"), ("Outside", "South end door", (DX, -23.0, D0), ""), ("Outside", "North end door", (DX, 23.0, D0), ""), ("Outside", "Light well", (7.0, 2.0, D0 - 0.05), "a paved trench behind the house, way out at the north end"), ("Outside", "Gallery, second floor", (-5.0, 0.0, E.F[1]), ""), ("Outside", "Gallery, third floor", (-5.0, 3.0, E.F[2]), ""),
    ("Outside, promenade", "Top of the promenade", (52.0, 67.6, 9.5), "at the great round bed"), ("Outside, promenade", "Between the beds", (43.6, 38.0, 7.28), ""), ("Outside, promenade", "Below the fourth steps", (33.0, 7.6, 5.95), ""), ("Outside, promenade", "Foot of the promenade", (14.0, -31.0, FOOT), "level with the student centre's platform; its round lamp bed stands in front"), ("Outside, promenade", "Stair to Elliott B", (8.6, -26.2, 2.9), "down to the south door"),
    ("Ground floor", "Corridor", (0.2, 0, G), ""), ("Ground floor", "Stair hall, south", (-2.2, -19.4, G), ""), ("Ground floor", "Stair hall, north", (-2.2, 19.4, G), ""), ("Ground floor", "Study abroad", (-1.4, -13.0, G), "seven clocks, a map of the world with threads"), ("Ground floor", "Darkroom", (2.6, -14.4, G), "red light, baths, prints on a line"), ("Ground floor", "Tutors", (1.6, 12.0, G), ""),
    ("Second floor", "Corridor, second floor", (0.2, 0, E.F[1]), ""), ("Second floor", "Help desk", (1.6, -11.0, E.F[1]), "two rows of booths and a board that counts who waits"), ("Third floor", "Corridor, third floor", (0.2, 0, E.F[2]), ""), ("Third floor", "Senate room", (1.4, 6.0, E.F[2]), ""), ("Occupation: set `occupied`", "Command post", (-2.4, 20.1, E.F[1]), "map table, radio"), ("Occupation: set `occupied`", "Post on the third gallery", (-4.75, -1.6, E.F[2]), "over the yard")): kit.place(g_, n_, p, note)
E.settle(); h.finish()
