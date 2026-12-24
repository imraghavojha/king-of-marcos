# The gallery walk below the hill, steps to Elliott C, the ends, the back, the roof, the occupation. Runs inside model.py.
land = E.land; D0 = G - 0.02; cuts = []; WALK = ("concrete#c6bca9@0.4", "concrete#bcb19c@0.45"); CAP = "stucco#d6ccb6@0.35"
UP = 8.85  # y of the door of Elliott C across the yard
for i in range(12): kit.slab(f"walk{i}", 5.92, E.line(i), 8.4, E.line(i + 1), D0, 0.4, "slab", 0, WALK[i % 2], None, inside=False)
cuts.append(cut_box(kit, -5.7, -21.7, 8.75, 21.7, D0 - 0.33)); top = lambda y: land(9.2, y) + 0.4
for a, c in ((-21.8, UP - 1.95), (UP + 1.95, 21.8)):  # the wall that holds the hill, low enough to sit on from above
    n = round((c - a) / 2.8)
    for i in range(n): y0, y1 = a + (c - a) * i / n, a + (c - a) * (i + 1) / n; s.sloped_wall((8.58, y0), (8.58, y1), D0 - 0.4, max(top(y0), 1.2), max(top(y1), 1.2), 0.34, STONE, CAP, build="limestone")
rise = land(12.0, UP) + 0.05 - D0; n = round(rise / 0.155); s.steps((8.4, UP, D0), (8.4 + 0.34 * (n - 1), UP, D0 + rise), 3.4, n, WALK[1], cheeks=STONE); head = 8.4 + 0.34 * (n - 1)
cuts += [cut_box(kit, 8.4, UP - 1.9, 9.6, UP + 1.9, D0 - 0.1), cut_box(kit, 9.4, UP - 1.9, 11.0, UP + 1.9, D0 + 0.35), cut_box(kit, 10.8, UP - 1.9, 12.4, UP + 1.9, D0 + 1.05)]; footpath(s, land, [(head, UP), (14.6, UP)], 3.4, WALK, cuts=cuts, ends={(head, UP): D0 + rise})
ramp(s, (7.15, 21.8, D0), (7.15, 25.0, land(7.15, 25.0) + 0.03), 2.4, WALK[0]); ramp(s, (7.15, -21.8, D0), (7.15, -25.6, land(7.15, -25.6) + 0.03), 2.4, WALK[0])
DX = E.x((CORR0 + CORR1) / 2)
for sgn in (1, -1): s.pad(DX - 1.7, 21.88 if sgn > 0 else -23.6, DX + 1.7, 23.6 if sgn > 0 else -21.88, D0, 0.5, WALK[1], STONE); way_down(s, land, (DX, sgn * 23.6), (0, sgn), 3.0, D0, always="steps", over=WALK[1], cheeks=STONE)
ramp(s, (DX + 1.7, 22.75, D0), (5.95, 22.75, land(5.95, 22.75) + 0.02), 1.5, WALK[0])  # the way without steps, round the corner to the walk
s.pipe_rail((DX - 1.6, -21.95, D0), (DX - 1.6, -23.5, D0)); s.pipe_rail((DX - 1.6, 21.95, D0), (DX - 1.6, 23.5, D0))
for sgn in (1, -1):  # flat hoods over the end doors
    y0, y1 = sorted((sgn * 21.87, sgn * 23.3)); F_ = E.north if sgn > 0 else E.south; u = DX + 5.9 if sgn > 0 else 4.3 - DX; p = kit.slab(f"hood{sgn}", DX - 1.3, y0, DX + 1.3, y1, G + 2.95, 0.16, "slab", 0, ROOFING, "stucco#e4dccb@0.25", kind="roof", inside=False, supports=E.near(F_, 0, u).name); p.mesh((0, 0, 0)).box((DX - 1.32, y0 - 0.02, G + 2.77), (DX + 1.32, y1 + 0.02, G + 2.97), PRECAST, "z- z+")
# The back: an air conditioner in the wall under every third window, meters, hedges, condensers, the bins by the drive.
r = random.Random(63)
for k in range(3):
    for i in range(1, 11):
        for o in (0.25, 0.75):
            if r.random() > 0.42: continue
            u = E.bay * (i + o); m = E.back.mesh(E.near(E.back, k, u)); z = E.F[k] + 0.18; m.box((u - 0.33, 0.045, z), (u + 0.33, 0.3, z + 0.42), "paint#b9b5a8@0.45"); [m.quad((u - 0.29, 0.303, z + 0.06 + j * 0.08), (u + 0.29, 0.303, z + 0.06 + j * 0.08), (u + 0.29, 0.303, z + 0.1 + j * 0.08), (u - 0.29, 0.303, z + 0.1 + j * 0.08), "paint#6d6f6b@0.4", (0, 1, 0)) for j in range(4)]
m = E.back.mesh(E.near(E.back, 0, E.bay * 11.7)); u = E.bay * 11.78; m.box((u - 0.35, 0.0, 0.6), (u + 0.1, 0.16, 1.5), "paint#8d9092@0.3"); m.lathe([(0.1, 0), (0.1, 0.12), (0, 0.13)], (u + 0.3, 0.12, 1.1), "paint#5d6264@0.2", 10); m.tube((u + 0.3, 0.1, -0.6), (u + 0.3, 0.1, 1.1), 0.03, GALV, 6)
bed_ring(s, -8.6, -17.5, -7.0, -11.0, land, 0.3, seed=4); bed_ring(s, -8.6, -8.0, -7.0, -1.5, land, 0.3, seed=6); bed_ring(s, -8.6, 1.5, -7.0, 8.0, land, 0.3, seed=8)
for y in (10.6, 13.0): g = land(-7.6, y); s.block(-8.15, y - 0.85, -7.05, y + 0.85, g, g + 1.3, CONC, build="metalSheet", draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2 - 0.3), (w / 2, d / 2, -t / 2 + 0.05), CONC, "z-"), vent_unit(Raised(m, -t / 2 + 0.05, True), d, w, t - 0.05)))
for i, y in enumerate((16.6, 18.2)): g = land(-7.7, y); s.block(-8.3, y - 0.6, -7.1, y + 0.6, g, g + 1.35, IRON, build="metalSheet", draw=lambda m, w, d, t, i=i: wheelie(m, w, d, t, ("paint#3b5a46@0.3", "paint#33507a@0.3")[i]))
for i in range(5): rack(s, land, -2.2, -24.6 - i * 0.85, 0.0)
bicycle(s, land, -2.15, -25.05, 0.0, "paint#3f6b8a@0.2"); bicycle(s, land, -2.2, -26.7, 0.0, "paint#8a3a34@0.25", -0.1)
s.totem(3.4, -25.6, land(3.4, -25.6), 0.0, "ELLIOTT A", ("HOUSING  MAIL  LAUNDRY", "ROOM OF 1963")); s.totem(-3.4, 26.4, land(-3.4, 26.4), math.pi, "ELLIOTT A", ("HOUSING  MAIL  LAUNDRY", "ROOM OF 1963"))
for x, y in ((9.7, -23.4), (9.9, 23.4), (-9.4, -20.5), (-9.4, 0.0), (-9.4, 20.5)): s.lamp(x, y, land(x, y))
for y in (-15.6, -4.8, 15.2): s.bench(7.95, y, D0, -math.pi / 2)
s.bin(8.0, -13.8, D0); s.bin(-3.2, -23.0, land(-3.2, -23.0)); s.pot(7.9, -20.9, D0, 0.5); s.pot(7.9, 20.9, D0, 0.5); s.pot(7.9, 5.9, D0, 0.5)
# The roof: a low plant house (it shows on the aerial picture), vents over the washrooms, an aerial mast.
over = lambda x, y: min((p for p in kit.panels if p.name.startswith("brim")), key=lambda p: math.dist(p.center[:2], (x, y))).name; RZ = E.roof + 0.3
def on_roof(name, x0, y0, x1, y1, high, build, draw): p = kit.panel(name, "parapet", build, ((x0 + x1) / 2, (y0 + y1) / 2, RZ + high / 2), 0, 0, (x1 - x0, high, y1 - y0), 3, supports=over((x0 + x1) / 2, (y0 + y1) / 2)); draw(p.mesh((*p.center[:2], RZ)), x1 - x0, y1 - y0, high)
on_roof("planthouse", -2.4, 11.0, 0.8, 14.6, 0.95, "metalSheet", lambda m, w, d, t: (m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, t), "seamMetal#a9604f@0.4", "z-"), [m.box((-w / 2 - 0.02, -d / 2 + 0.3 + i * 0.8, 0.2), (-w / 2, -d / 2 + 0.8 + i * 0.8, 0.75), "paint#4a3a33@0.3", "x+") for i in range(4)]))
for i, y in enumerate((-9.0, -5.6, 2.0, 8.4, -16.5)): on_roof(f"vent{i}", -3.4, y - 0.2, -3.0, y + 0.2, 0.75, "metalSheet", lambda m, w, d, t: (m.lathe([(0.2, 0), (0.1, 0.1), (0.09, t - 0.25)], (0, 0, 0), GALV, 8), m.lathe([(0.17, t - 0.26), (0.18, t - 0.12), (0, t)], (0, 0, 0), GALV, 8)))

# ---- The army holds it: set `occupied`.
hold = "occupied"
for i, y in enumerate((E.line(3) + 1.8, E.line(8) + 1.8)): hang(kit, f"occ.g{i}", (6.02, y, 7.25), 1.5, 2.9, -math.pi / 2, f"g2.{(3, 8)[i]}", 2, seed=i)
bags(h, 7.65, -19.4, D0, 0, 0.0, 1.3, 4); bags(h, 7.65, 13.4, D0, 0, 0.0, 1.3, 4); bags(h, 5.52, 0.0, E.F[2], 2, math.pi / 2, 2.4, 3); bags(h, 5.52, -18.6, E.F[1], 1, math.pi / 2, 2.0, 3)
standard(kit, s, (10.4, -24.4, land(10.4, -24.4)), 4.2, hold, ground=True); crates(h, "occ.c0", wall("y-", -Y + 0.28, 3.0), 0, -1.6, G, 0, 6, seed=3); crates(h, "occ.c1", wall("y+", Y - 0.28, 1.0), 0, -0.6, E.F[2], 2, 3, seed=8)
map_table(h, "occ.map", Frame(2.4, 19.0, 0.0), 0, 0, E.F[1], 1, w=1.8, d=0.9); radio(h, "occ.radio", Frame(3.85, 18.75, 0.3), 0, 0, E.F[1], 1); kit.light((2.4, 19.0, E.F[1] + 1.8), "#ffb765", 400, 6, hold)
save_info(kit, cuts=cuts, open=[[5.9 - 1.65, y - 0.9, z, 4.5, y + 0.9, z + 2.5] for z in E.F for y in (-20.95, 20.95)] + [[DX - 0.9, sgn * 21.7 - 0.3, G, DX + 0.9, sgn * 21.7 + 0.3, G + 2.5] for sgn in (1, -1)],
    clear=[[[5.8, -27.0], [9.2, -27.0], [9.2, 26.0], [5.8, 26.0]], [[8.6, UP - 2.4], [15.0, UP - 2.4], [15.0, UP + 2.4], [8.6, UP + 2.4]], [[-3.6, 21.8], [5.2, 21.8], [5.2, 29.0], [-3.6, 29.0]], [[-3.6, -28.6], [4.4, -28.6], [4.4, -21.8], [-3.6, -21.8]], [[-9.0, -18.0], [-6.0, -18.0], [-6.0, 19.2], [-9.0, 19.2]]])
for g_, n_, p, note in (("Outside", "Gallery walk", (7.2, -6.0, D0), "a sunken walk; the hill stands behind a wall to sit on"), ("Outside", "Steps to Elliott C", (head + 0.8, UP, D0 + rise), "ten steps up to the patio"), ("Outside", "South end door", (DX, -23.0, D0), ""), ("Outside", "North end door", (DX, 23.0, D0), ""), ("Outside", "Gallery, second floor", (5.2, 0.0, E.F[1]), ""), ("Outside", "Gallery, third floor", (5.2, 0.0, E.F[2]), "sees over Elliott C to the other gallery"),
    ("Ground floor", "Corridor", (-0.2, 0, G), "from one end of the house to the other"), ("Ground floor", "Stair hall, south", (2.2, -19.6, G), ""), ("Ground floor", "Stair hall, north", (2.2, 19.6, G), ""), ("Ground floor", "Room of 1963", (1.3, -16.4, G), "a student's room as it was, behind a cord"), ("Ground floor", "Mail room", (2.2, -12.2, G), ""), ("Ground floor", "Laundry", (-2.0, -16.2, G), ""), ("Ground floor", "Kitchen", (-2.0, -1.9, G), ""),
    ("Second floor", "Corridor, second floor", (-0.2, 0, E.F[1]), ""), ("Third floor", "Corridor, third floor", (-0.2, 0, E.F[2]), ""), ("Third floor", "Training room", (-2.0, 9.2, E.F[2]), ""), ("Occupation: set `occupied`", "Command post", (2.4, 20.1, E.F[1]), "map table, radio"), ("Occupation: set `occupied`", "Post on the third gallery", (4.75, 0.0, E.F[2]), "over the yard")): kit.place(g_, n_, p, note)
E.settle(); h.finish()
