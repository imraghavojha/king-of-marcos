# The army has made a drum of the tank and a beacon of its roof. Then the places.
SET = "occupied"; PINE = "lumber#8b734b@0.4"
for i, (k, t) in enumerate(((2, 0.0), (0, 0.8), (11, 0.0))): x, y = side(k, t, 0.06); hang(kit, f"army.b{i}", (x, y, 8.3), 1.7, 4.4, k * A18 - math.pi / 2, near_(SH, f"s{k}", 2.375 + t, 7), seed=i + 1)
hang(kit, "army.b3", (*side(5, 0, -0.18), 8.2), 1.6, 4.0, 5 * A18 + math.pi / 2, near_(SH, "s5", 2.375, 7), seed=5)
standard(kit, s, (*side(1, 2.6, 6.0), land(*side(1, 2.6, 6.0))), 5.6, SET, ground=True); standard(kit, s, (-1.8, 1.4, RT), 5.2, SET, support="rf.d.0")
for k, t, o, turn, l_ in ((1, -3.6, 4.2, 0.2, 2.8), (3, 2.0, 5.6, -0.1, 2.8), (10, -3.0, 4.6, 0.1, 2.6), (15, 2.4, 4.0, 0.0, 2.2)): x, y = side(k, t, o); bags(h, x, y, land(x, y) - 0.03, k * A18 - math.pi / 2 + turn, l_, 3)
RED_, HIDE = "paint#8a2a2a@0.35", "canvas#d9c9a0@0.35"
def bigdrum(m, w, d, t):  # on a cradle, its skins to both sides
    e, r = -t / 2, min(d, t) / 2 - 0.12; m.tube((-w / 2 + 0.12, 0, 0.1), (w / 2 - 0.12, 0, 0.1), r, RED_, 18, caps=False)
    for o in (-1, 1): x = o * (w / 2 - 0.12); m.tube((x - 0.05, 0, 0.1), (x + 0.05, 0, 0.1), r + 0.03, OAK, 18, caps=False); m.face([(x + 0.04 * o, r * math.cos(a * math.pi / 9), 0.1 + r * math.sin(a * math.pi / 9)) for a in range(18)], HIDE, (o, 0, 0))
    [m.beam((x, y, e), (x, -y * 0.2, 0.0), 0.08, 0.08, PINE) for x in (-w / 3, w / 3) for y in (-d / 2 + 0.05, d / 2 - 0.05)]
for i, (x, y, w, d, t, a) in enumerate(((2.9, 4.9, 1.3, 1.7, 1.75, 0.6), (-2.6, -6.4, 1.1, 1.3, 1.4, 2.2), (1.2, -7.6, 0.9, 1.1, 1.2, 1.4))): solid(h, f"army.drum{i}", N, x, y, F, w, d, t, 0, "woodPost", set_=SET, draw=bigdrum, turn=a)
def rows(m, w, d, t): e = -t / 2; m.box((-w / 2, -d / 2, t / 2 - 0.06), (w / 2, d / 2, t / 2), PINE); [m.box((x - 0.04, -d / 2 + 0.03, e), (x + 0.04, d / 2 - 0.03, t / 2 - 0.06), PINE, "z-") for x in (-w / 2 + 0.25, w / 2 - 0.25)]
for i, (x, y, a) in enumerate(((-6.6, 5.0, 0.35), (-6.0, 7.0, 0.35))): solid(h, f"army.row{i}", N, x, y, F, 2.6, 0.34, 0.45, 0, "woodPost", set_=SET, draw=rows, turn=a)
def beacon(m, w, d, t):
    e = -t / 2; [m.beam((0.5 * math.cos(a), 0.5 * math.sin(a), e), (0.42 * math.cos(a), 0.42 * math.sin(a), 0.1), 0.05, 0.05, CHAR) for a in (0.2, 1.77, 3.34, 4.91)]; m.lathe([(0.3, 0.75), (0.55, 1.2), (0.6, 1.45), (0.55, 1.45), (0.28, 0.8), (0, 0.8)], (0, 0, e), RUST, 12); [m.beam((0.4 * math.cos(a), 0.4 * math.sin(a), e + 1.0), (-0.12 * math.cos(a), -0.12 * math.sin(a), e + 1.75), 0.08, 0.08, "charred#ff7a2a@0.4!1.2" if i % 2 else "charred#2a2320@0.8") for i, a in enumerate([k * 0.9 for k in range(7)])]
solid(h, "army.beacon", N, 3.6, 2.4, zr(4.3) - 0.03, 1.1, 1.1, 1.7, 3, "metalSheet", set_=SET, draw=beacon); kit.light((3.6, 2.4, zr(4.3) + 2.4), "#ff8a3c", 1600, 22, "fires", set_=SET)
def logs(m, w, d, t): [m.tube((-w / 2 + 0.05 * (i % 2), y, z_), (w / 2 - 0.04 * (i % 3), y, z_), 0.09, "planks#6b4d31@0.5", 7) for i, (y, z_) in enumerate([(-d / 2 + 0.1 + 0.19 * j, -t / 2 + 0.09 + 0.17 * k) for k in range(3) for j in range(4)])]
solid(h, "army.logs", N, 5.6, 4.1, zr(6.9) - 0.03, 1.2, 0.8, 0.55, 3, "woodPost", set_=SET, draw=logs, turn=0.8); solid(h, "army.logs1", N, *side(1, -1.6, 2.6), land(*side(1, -1.6, 2.6)), 1.6, 0.8, 0.55, 0, "woodPost", set_=SET, draw=logs, turn=0.5)
def picket(m, w, d, t): e = -t / 2; [drum(m, x, 0, e, "planks#7a5634@0.3") for x in (-w / 2 + 0.35, w / 2 - 0.35)]; m.box((-w / 2, -d / 2, t / 2 - 0.06), (w / 2, d / 2, t / 2), "planks#7a5b38@0.35")
for i, k in enumerate((1.5, 5.0, 8.2, 12.0)): x, y = pol(14.1, k * A18); g = Frame(0, 0, k * A18 - math.pi / 2); solid(h, f"army.w{i}", g, *sgn(g, x, y), zr(14.1) - 0.03, 2.3, 0.65, 0.95, 3, "woodPost", set_=SET, draw=picket)
for i, (x, y, a) in enumerate(((11.0, 3.8, 0.5), (12.2, -3.4, 1.2))): cot(h, f"army.cot{i}", Frame(0, 0, a), *sgn(Frame(0, 0, a), x, y), F, 0, seed=i)
map_table(h, "army.map", N, 6.0, -5.4, F, 0); radio(h, "army.radio", vn, *vq(vn, 1.55, 0.6), F, 0); crates(h, "army.c0", N, 8.6, 3.4, F, 0, 4, seed=1); crates(h, "army.c1", N, -9.4, -9.4, F, 0, 5, seed=2); crates(h, "army.c2", N, -3.4, -5.0, zr(6), 3, 3, seed=3)

PL = kit.place
for n, p, t in (("Yard", (*side(2, 0, 3.6), land(*side(2, 0, 3.6))), "from the road"), ("Foot of the round stair", (*side(0, -3.2, 1.2), land(*side(0, -3.2, 1.2))), ""), ("West steps", (*side(10, 0, 5.0), land(*side(10, 0, 5.0))), "over the courts"), ("Hill side", (*side(15, 0, 3.0), land(*side(15, 0, 3.0))), "")): PL("Outside", n, p, t)
for n, p, t in (("New half", (8.4, 0.9, F), ""), ("Old half", (-4.6, 8.8, F), "it echoes"), ("Under the scaffold", (-4.2, -1.2, F), ""), ("Upper deck", (-6.4, 0.9, L2), "from both sides"), ("Gangway", (0.0, 0.0, L2), ""), ("East landing", (11.7, 0.7, L1), "")): PL("Drum", n, p, t)
PL("Valve house", "Valve house", (*vp(0.3, 1.8), F), "two doors and the way into the drum")
for n, p, t in (("Lookout", (1.4, 1.2, RT), "sees courts, road, hill"), ("Roof, valley side", (0.0, 12.8, zr(12.8)), ""), ("Roof at the stair", (*pol(12.8, 17.5 * A18), zr(12.8)), ""), ("Open plate", (*pol(12.6, 10.4 * A18), zr(12.6)), "down the scaffold")): PL("Roof", n, p, t)
save_info(kit, open=daylight(h), cuts=CUT, clear=[[list(pol(19.5, k * A18)) for k in range(20)], [list(side(1, 6, 1)), list(side(1, 6, 9)), list(side(3, -6, 12)), list(side(4, -4, 6))]])
