# The gardeners' barn: mowers in front, carts on the bench, seed and flowers behind, hay and nets on the loft. Run by model.py.
z = GR; on = lambda x, y: b.on(x, y, z); LFT = GR + 2.5
for i, (x, y, t_, c) in enumerate(((-39.0, -21.6, math.pi / 2, "paint#a8412e@0.3"), (-39.0, -27.2, math.pi / 2, "paint#3d6b3a@0.35"), (-39.2, -28.6, math.pi / 2 + 0.1, "paint#a8412e@0.3"), (-43.0, -22.0, math.pi / 2, "paint#3d6b3a@0.35"))): mower(h, f"ba.mow{i}", x, y, z, t_, c)
tractor(h, "ba.tractor", -44.4, -31.4, z, math.pi / 2, scoop=False, indoor=True); cart(h, "ba.cart0", -39.2, -40.4, z, math.pi / 2, indoor=True); cart(h, "ba.cart1", -43.4, -44.6, z, 0.0, "paint#5a1f22@0.25", indoor=True)
solid(h, "ba.stand", N, -39.0, -47.4, z, 1.4, 2.6, 0.55, 0, "metalSheet", draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, t / 2 - 0.08), (w / 2, d / 2, t / 2), YELLOW), [m.box((x - 0.06, y - 0.06, -t / 2), (x + 0.06, y + 0.06, t / 2 - 0.08), CHAR, "z-") for x in (-0.55, 0.55) for y in (-1.1, 1.1)])); cart(h, "ba.cart2", -39.0, -47.4, z + 0.55, math.pi, "paint#b59a3a@0.25", bed=False, indoor=True); kit.panels[-1].props["supports"] = "ba.stand"
lab.workbench(h, "ba.b0", N, -45.0, -40.9, -42.2, -40.1, z, 0, stuff=vice)
def batteries(m, w, d, t): [m.box((-w / 2 + 0.03 + i * 0.34, -d / 2 + 0.03 + j * 0.3, -t / 2 + 0.06), (-w / 2 + 0.3 + i * 0.34, -d / 2 + 0.24 + j * 0.3, t / 2), "paint#3a3c3e@0.3", "z-") or m.box((-w / 2 + 0.08 + i * 0.34, -d / 2 + 0.08 + j * 0.3, t / 2), (-w / 2 + 0.12 + i * 0.34, -d / 2 + 0.12 + j * 0.3, t / 2 + 0.03), "paint#a8281e@0.2", "z-") for i in range(int(w / 0.34)) for j in range(int(d / 0.3))]; m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + 0.06), TIMBER, "z-")
solid(h, "ba.bat", N, -46.0, -47.6, z, 1.4, 0.9, 0.36, 0, draw=batteries)
# Seed, fertiliser, bulbs; the red flowers for the president's steps.
for i, (x, y) in enumerate(((-56.4, -46.0), (-56.4, -44.4), (-54.8, -47.6))): solid(h, f"ba.sack{i}", W_, *sgn(W_, x, y), z, 1.3, 1.05, 1.0, 0, draw=lambda m, w, d, t: pallet(m, Frame(), 0, 0, -t / 2, "sacks", 0.8, 3))
rack(h, "ba.r0", N, -51.6, -20.4, z, 0, 2.6, 0.55, 2.1, "stores", 31); rack(h, "ba.r1", W_, *sgn(W_, -57.1, -28.8), z, 0, 2.6, 0.55, 2.1, "stores", 32)
def pots(m, w, d, t):
    q = random.Random(int(w * 10)); m.box((-w / 2, -d / 2, -t / 2 + 0.75), (w / 2, d / 2, -t / 2 + 0.8), "planks#8a7250@0.5"); [m.box((x - 0.05, y - 0.05, -t / 2), (x + 0.05, y + 0.05, -t / 2 + 0.75), TIMBER, "z-") for x in (-w / 2 + 0.1, w / 2 - 0.1) for y in (-d / 2 + 0.1, d / 2 - 0.1)]
    for i in range(int(w / 0.32)):
        for j in range(int(d / 0.34)):
            if q.random() < 0.15: continue
            x, y, e = -w / 2 + 0.18 + i * 0.32, -d / 2 + 0.2 + j * 0.34, -t / 2 + 0.8; m.lathe([(0.07, 0), (0.09, 0.13)], (x, y, e), "clayTile#a5623f@0.3", 7); m.lathe([(0.02, 0.12), (0.17, 0.2), (0.12, 0.3), (0, 0.33)], (x, y, e), q.choice(("canvas#8c1f22@0.1", "canvas#a02a26@0.1", "canvas#3d5a35@0.3")), 6)
for i, y in enumerate((-22.6, -25.4)): solid(h, f"ba.pot{i}", N, -53.6, y, z, 4.2, 1.1, 1.15, 0, draw=pots)
board(on(-55, -49.5), S_, *sgn(S_, -49.4, HY0 + 0.27), z, 2.0, 1.0, ["400 RED ONES", "PRESIDENTS STEPS", "WATER THEM, SOMEBODY"], "paint#26332e@0.1", CREAM, 0.13, 1.4)
def rakes(m, w, d, t): [m.beam((x, d / 2 - 0.12, -t / 2), (x + 0.05, d / 2 - 0.03, t / 2 - 0.1 * (i % 3)), 0.035, 0.035, "lumber#a37b4e@0.3") or m.box((x - (0.18 if i % 2 else 0.1), d / 2 - 0.16, -t / 2 + 0.02), (x + (0.18 if i % 2 else 0.1), d / 2 - 0.1, -t / 2 + (0.1 if i % 2 else 0.35)), CHAR) for i, x in enumerate([-w / 2 + 0.2 + 0.32 * k for k in range(int(w / 0.32))])]
solid(h, "ba.rake", S_, *sgn(S_, -55.6, -49.6), z, 2.4, 0.4, 1.7, 0, draw=rakes)
# The loft along the west half, two stairs.
plate(h, "ba.l", [(-57.5, -40.2, -46.9, -29.8)], LFT, 0.2, "slab", 1, "planks#a5835c@0.4", "planks#8a7250@0.45", step=5.3)
for i, (x, y) in enumerate(((-57.2, -39.9), (-57.2, -30.1), (-57.2, -35.0), (-52.4, -35.0), (-47.2, -35.0))): post(h, f"ba.lp{i}", x, y, z, LFT - 0.2, 0, 0.09, TIMBER)
rest(pieces(h, "ba.l."), lambda p: nearest(cols_("ba.lp", "ba.pa"), p, 1) + nearest([q for q in kit.panels if q.name.startswith(("ba.p0", "ba.p1", "ba.lp"))], p, 4), 0.55)
stair_to(h, "ba.s0", (-43.4, -38.9, z), (-46.9, -38.9, LFT), 1.2, 0); stair_to(h, "ba.s1", (-51.0, -26.2, z), (-51.0, -29.8, LFT), 1.2, 0)
for i, (a, c) in enumerate((((-46.95, -38.2), (-46.95, -34.4)), ((-46.95, -34.4), (-46.95, -29.9)), ((-47.0, -29.85), (-50.3, -29.85)), ((-51.7, -29.85), (-57.3, -29.85)), ((-57.3, -40.15), (-52.0, -40.15)), ((-52.0, -40.15), (-47.0, -40.15)))): fence(h, f"ba.f{i}", (*a, LFT), (*c, LFT), 1, material=TIMBER)
HAY = "planks#b79a55@0.4"
def bales(m, w, d, t): [m.box((-w / 2 + (i % 3) * 0.95 + 0.02 * (i % 2), -d / 2 + (i // 3 % 2) * 0.5, -t / 2 + (i // 6) * 0.42), (-w / 2 + (i % 3) * 0.95 + 0.92, -d / 2 + (i // 3 % 2) * 0.5 + 0.47, -t / 2 + (i // 6) * 0.42 + 0.4), HAY, "z-") for i in range(int(t / 0.42) * 6)]
solid(h, "ba.hay0", N, -55.6, -34.0, LFT, 2.85, 1.0, 1.26, 1, draw=bales); solid(h, "ba.hay1", N, -49.6, -36.6, LFT, 2.85, 1.0, 0.84, 1, draw=bales); solid(h, "ba.goal", N, -53.4, -38.6, LFT, 3.2, 0.7, 0.5, 1, draw=lambda m, w, d, t: [m.tube((-w / 2, -d / 2 + 0.1 + i * 0.18, -t / 2 + 0.12 + 0.2 * (i % 2)), (w / 2, -d / 2 + 0.1 + i * 0.18, -t / 2 + 0.12 + 0.2 * (i % 2)), 0.08, "canvas#3f5a45@0.4", 8) for i in range(4)])
extinguisher(on(-37, -34.5), E_, *sgn(E_, -36.66, -34.2), z)
for i, (x, y) in enumerate(((-41.0, -24.0), (-41.0, -34.0), (-41.0, -45.0), (-53.0, -24.0), (-53.0, -45.0))): highbay(h, x, y, 2.6 if y != -34 else 3.2, "barn", 800, 11, drop=0.6)
tube_lamp(h, -52, -35, LFT - 0.2, "barn", candela=420, radius=8); highbay(h, -52.0, -34.0, 3.5, "barn", 380, 8, drop=0.4)
