# Live Oak while the army holds it, and the list of places. Run by model.py. The studios are where it dressed and fed its first companies.
SET = "occupied"; z = G
near_ = lambda edge, u, e=6.0: O.at(edge, u, e)[1].name
for i, (edge, x, y, yaw) in enumerate((("front", -11.2, Y1 + 0.13, 0.0), ("plaza", X0 - 0.06, 1.2, math.pi / 2), ("yard", X1 + 0.12, -8.3, -math.pi / 2))):
    f = O.faces[edge]; u = (x - f.a[0]) * f.dir[0] + (y - f.a[1]) * f.dir[1]; hang(kit, f"army.banner{i}", (x, y, 9.0), 1.7, 4.4, yaw, near_(edge, u), seed=i)
standard(kit, s, (-25.8, 12.2, land(-25.8, 12.2)), 5.4, SET, ground=True); standard(kit, s, (24.2, 13.6, land(24.2, 13.6)), 5.0, SET, ground=True)
sandbags(s, -23.4, 10.6, G, math.pi / 2, 2.6); sandbags(s, -18.4, 13.3, G, 0.0, 2.6, 3); sandbags(s, 25.2, 5.4, G, math.pi / 2, 3.2); sandbags(s, 24.4, -2.0, G, 0.4, 2.6, 3); sandbags(s, 6.7, -10.0, G, 0.1, 2.4, 3)
crates(h, "army.c0", N, -15.6, 9.9, z, 0, 5, seed=1); crates(h, "army.c1", N, -20.4, 3.9, z, 0, 4, seed=2)
# The plywood hall is their map room: the king's table for once in use.
map_table(h, "army.map", W_, *sgn(W_, 15.55, 7.1), z, 0); radio(h, "army.radio", N, 14.9, 4.6 + 0.2, z, 0); crates(h, "army.c2", N, 8.7, 4.3, z, 0, 3, seed=5)
[hang(kit, f"army.hall{i}", (SX0 + 0.06, y, z + 5.2), 0.95, 1.9, -math.pi / 2, "set.w.3", seed=4 + i) for i, y in enumerate((7.9,))]
# Beds on the green floor, kit along the wall of stage B.
for i, (x, y) in enumerate(((-11.0, 7.0), (-11.0, 8.2), (-11.0, 9.4), (-2.1, 9.1), (-2.1, 10.1))): cot(h, f"army.cot{i}", N, x, y, z, 0, seed=i)
crates(h, "army.c3", N, -3.7, 11.6, z, 0, 5, seed=7); crates(h, "army.c4", N, 19.9, 9.9 + 0.8, z, 0, 6, seed=8)
# The costume room has been emptied into heaps: what fitted has gone to the companies.
def heap_(m, w, d, t):
    r = random.Random(3)
    for i in range(16): x, y, a = r.uniform(-w / 2 + 0.2, w / 2 - 0.2), r.uniform(-d / 2 + 0.15, d / 2 - 0.15), r.uniform(0, 3); G_ = Frame(x, y, a); e = -t / 2 + 0.035 * i; G_.box(m, (-0.3, -0.18, e), (0.3, 0.18, e + 0.06), ("canvas#5a1f22@0.4", "canvas#33402e@0.4", "canvas#6b5a3a@0.4", "canvas#7a7f82@0.5")[i % 4], "z-")
solid(h, "army.heap0", N, -6.4, 0.4, z, 1.4, 0.8, 0.6, 0, "woodPost", set_=SET, draw=heap_); solid(h, "army.heap1", N, -2.3, 0.1, z, 1.2, 0.7, 0.6, 0, "woodPost", set_=SET, draw=heap_)
crates(h, "army.c5", N, 14.9, -4.9, z, 0, 4, seed=9); crates(h, "army.c6", N, 17.4, -0.5, U, 1, 3, seed=10)
def picket(m, w, d, t):  # a watch post behind the parapet: planks on barrels
    e = -t / 2; [drum(m, x, 0, e, "planks#7a5634@0.3") for x in (-w / 2 + 0.35, w / 2 - 0.35)]; m.box((-w / 2, -d / 2, t / 2 - 0.06), (w / 2, d / 2, t / 2), "planks#7a5b38@0.35")
solid(h, "army.watch", N, 18.2, 11.4, ROOF, 2.4, 0.7, 0.95, 2, "woodPost", set_=SET, draw=picket); solid(h, "army.watch2", N, -17.6, 11.4, ROOF, 2.4, 0.7, 0.95, 2, "woodPost", set_=SET, draw=picket)

# ---- Places.
PL = kit.place
for n, p, t in (("Terrace, glass doors", (-23.2, 8.7, G), "from Peques Street, steps and ramp"), ("Front doors", (-14.8, 14.6, G), "from the road"), ("Stage B road door", (-5.6, 14.0, G), ""), ("Great door of stage A", (24.6, 9.6, G), "5 by 5 m, slid open"), ("Yard, small door", (23.6, -0.2, G), "to the passage"), ("Shop roller door", (24.2, -5.4, G), ""), ("Garden door", (6.6, -8.4, G), "green room"), ("Prop store door", (8.6, -9.2, G), "from the garden walk"), ("Screening room door", (-13.0, -13.0, G), "from the garden walk"), ("Garden gate", (7.5, -14.3, land(7.5, -13.7) + 0.02), "steps through the low wall"), ("Outside stair, foot", (5.2, SY, G), "to the second floor and the roof")): PL("Ways in", n, p, t)
for n, p, t in (("Lobby", (-17.5, 9.0, G), "two storeys of glass"), ("Reception", (-18.6, 1.6, G), ""), ("Passage", (0.0, -0.2, G), "lobby to shop"), ("Costume room", (-7.6, -4.1, G), "the army took what fitted"), ("Make-up", (-1.6, -3.4, G), ""), ("Green room", (5.4, -5.2, G), ""), ("Screening room", (-15.3, -8.0, G), "46 seats"), ("Projection booth", (-18.2, -2.4, G), ""), ("Stage B, green corner", (-6.6, 5.8, G), ""), ("Stage A, camera side", (19.0, 10.4, G), ""), ("Plywood hall", (13.2, 7.1, G), "the king's hall of the student film"), ("Behind the plywood hall", (2.2, 7.0, G), "studs, braces, sandbags"), ("Prop store", (12.6, -8.4, G), "under the mezzanine"), ("Scene shop", (19.6, -7.0, G), "")): PL("Ground floor", n, p, t)
for n, p, t in (("Gallery over the lobby", (-16.0, 2.0, U), ""), ("Editing passage", (-15.3, -8.0, U), "three suites and the machine room"), ("Production office", (-7.0, -4.1, U), ""), ("Camera room", (-1.6, -4.6, U), "door to the outside stair"), ("Sound", (2.6, -2.2, U), ""), ("Story room", (5.8, -3.9, U), ""), ("Prop attic", (14.7, -5.9, U), "over the prop store"), ("Catwalk, stage B", (-9.0, 1.8, U), ""), ("Bridge over the green corner", (-4.8, 6.6, U), ""), ("Catwalk, stage A", (12.0, 1.8, U), ""), ("Bridge over the camera", (16.2, 7.0, U), "looks into the plywood hall"), ("Minstrels' gallery", (5.4, 5.0, G + GZ), "in the film set")): PL("Second floor", n, p, t)
for n, p, t in (("Roof over the stages", (0.0, 7.0, ROOF), ""), ("Roof, head of the stair", (-10.7, -4.6, ROOF), ""), ("Roof over the shop", (12.0, -5.0, ROOF), "")): PL("Roof", n, p, t)

# ---- The ground: cut level under the floors, the yard and the court; plants kept off the paving.
inner_ = [(x, y) for x, y in ((X0 + 0.1, Y1 - 0.1), (X1 - 0.1, Y1 - 0.1), (X1 - 0.1, -12.37), (9.8, -12.37), (9.8, -6.3), (-14.1, -6.3), (-14.1, Y0 + 0.1), (X0 + 0.1, Y0 + 0.1))]
save_info(kit, open=daylight(h), cuts=[cut_ring(kit, inner_, G - 0.45), cut_box(kit, X1 - 0.1, -9.35, YE - 1.3, 12.2, G - 0.42), cut_box(kit, -14.2, CN - 0.15, 9.9, -6.2, G - 0.42), cut_box(kit, 6.4, CN - 0.7, 8.6, CN, G - 0.42)],
          clear=[[[X0 - 4.5, 17.5], [X1 + 1, 17.5], [X1 + 1, 13], [YE, 13], [YE, -9.6], [X1 + 0.5, -9.6], [X1 + 0.5, -13.2], [9.7, -13.2], [9.0, CN - 2.5], [-14, CN - 2.5], [-14, -16], [X0 - 3.6, -16], [X0 - 4.5, 2]]])
