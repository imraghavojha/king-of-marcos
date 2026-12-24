"""The works at yard level and the machine hall above them. Runs inside model.py.

Forge (south part of the high bay), gun bay (north part), testing laboratory, curing room, stores, machine hall."""
HB = NROOF - 0.3  # underside of the roof over the high bay
# ---- Yellow lines keep the ways free, as in every shop.
def way(x0, y0, x1, y1, k=0, w=0.09, mat="paint#c9a53a@0.35"):
    for i in range(max(1, round(max(x1 - x0, y1 - y0) / 4.5))):
        n = max(1, round(max(x1 - x0, y1 - y0) / 4.5)); a, c = i / n, (i + 1) / n; p0, p1 = (x0 + (x1 - x0) * a, y0 + (y1 - y0) * a), (x0 + (x1 - x0) * c, y0 + (y1 - y0) * c); m = b.on((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, L[k]); dx, dy = (0, w / 2) if y0 == y1 else (w / 2, 0)
        m.face([(p0[0] - dx, p0[1] - dy, L[k] + 0.006), (p1[0] + dx, p1[1] - dy if y0 == y1 else p1[1], L[k] + 0.006), (p1[0] + dx, p1[1] + dy, L[k] + 0.006), (p0[0] - dx, p0[1] + dy if y0 == y1 else p0[1], L[k] + 0.006)] if y0 == y1 else [(p0[0] - dx, p0[1], L[k] + 0.006), (p0[0] + dx, p0[1], L[k] + 0.006), (p1[0] + dx, p1[1], L[k] + 0.006), (p1[0] - dx, p1[1], L[k] + 0.006)], mat, (0, 0, 1))
way(-5.6, 19.6, 1.4, 19.6); way(-5.6, 22.9, 1.4, 22.9); way(5.0, 24.8, 5.0, 42.6); way(8.6, 24.8, 8.6, 42.6); way(-14.4, 10.95, 9.0, 10.95); way(-14.4, 13.7, 9.0, 13.7)

# ---- The forge. The furnace stands under the tall flue, a pit of sand in front of it, moulds and patterns round the walls.
FX, FY = FLUE
m = thing("furnace", FX, FY, 2.0, 2.0, 2.0, 0, build="block"); FIREBRICK = "brickOld#8a5b46@0.6"
m.box((-1.0, -1.0, 0), (1.0, 1.0, 0.45), "concrete#8d867a@0.5", "z-"); m.tube((0, 0, 0.45), (0, 0, 1.7), 0.86, FIREBRICK, 14, caps=False); [m.tube((0, 0, v), (0, 0, v + 0.07), 0.89, IRONC, 14) for v in (0.5, 1.05, 1.6)]; m.lathe([(0.86, 1.7), (0.6, 1.95), (0.42, 2.0)], (0, 0, 0), FIREBRICK, 14)
m.box((-0.34, 0.6, 0.72), (0.34, 0.95, 1.3), IRONC); m.quad((-0.25, 0.953, 0.8), (0.25, 0.953, 0.8), (0.25, 0.953, 1.22), (-0.25, 0.953, 1.22), "paint#ff7a2a@0!0.9", (0, 1, 0)); m.beam((-0.3, 0.98, 1.34), (0.3, 0.98, 1.34), 0.05, 0.05, IRONC)
under = m.panel.name
for i, (z0, z1) in enumerate(((2.0, 5.7), (5.7, 10.4))): q = kit.panel(f"flue.in{i}", "column", "steelColumn", (FX, FY, L[0] + (z0 + z1) / 2), 0, 0, (0.84, z1 - z0, 0.84), i + 1, supports=under); q.mesh((FX, FY, L[0]), True).tube((0, 0, z0), (0, 0, z1), 0.42, "steel#6a6661@0.5", 12, caps=False); under = q.name
FP = b.on(FX, FY + 2.4, L[0]); SAND = "gravelRoof#8a7458@0.7"
for i, (x0, y0, x1, y1) in enumerate(((3.6, 18.9, 8.4, 19.05), (3.6, 21.0, 8.4, 21.15), (3.6, 19.05, 3.75, 21.0), (8.25, 19.05, 8.4, 21.0))): q = thing("pit", (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, 0.34, 0, build="concrete"); q.box((-(x1 - x0) / 2, -(y1 - y0) / 2, 0), ((x1 - x0) / 2, (y1 - y0) / 2, 0.34), "concreteWorn#8f887b@0.5", "z-")
b.on(6.0, 20.0, L[0]).face([(3.75, 19.05, L[0] + 0.22), (8.25, 19.05, L[0] + 0.22), (8.25, 21.0, L[0] + 0.22), (3.75, 21.0, L[0] + 0.22)], SAND, (0, 0, 1))
for i, (x, y) in enumerate(((4.5, 19.6), (4.5, 20.5), (5.7, 19.7), (5.9, 20.5))): m = thing("flask", x, y, 0.8, 0.6, 0.62, 0, 0.06 * (i % 3 - 1), build="woodPost"); m.box((-0.4, -0.3, 0.2), (0.4, 0.3, 0.6), "lumber#7a5c3e@0.6", "z- z+"); m.face([(-0.36, -0.26, 0.55), (0.36, -0.26, 0.55), (0.36, 0.26, 0.55), (-0.36, 0.26, 0.55)], SAND, (0, 0, 1)); m.box((-0.43, -0.33, 0.36), (0.43, 0.33, 0.42), IRONC, "z- z+"); m.tube((0.12, 0.05, 0.551), (0.12, 0.05, 0.56), 0.05, "charred#241d1a@0.5", 8)
m = thing("crucible", 7.3, 20.0, 0.7, 0.7, 1.0, 0, build="steelColumn"); m.lathe([(0.2, 0.25), (0.3, 0.45), (0.33, 0.85), (0.28, 0.85), (0.24, 0.6), (0.0, 0.58)], (0, 0, 0), "steel#5a5049@0.6", 12); [m.beam((s_ * 0.33, 0, 0.7), (s_ * 0.36, 0, 1.0), 0.04, 0.04, IRONC, up=(0, 1, 0)) for s_ in (-1, 1)]
m = thing("quench", 9.6, 22.9, 1.6, 0.8, 0.8, 0); m.box((-0.8, -0.4, 0), (0.8, 0.4, 0.78), "rust#6c4a35@0.5", "z- z+"); m.face([(-0.76, -0.36, 0.7), (0.76, -0.36, 0.7), (0.76, 0.36, 0.7), (-0.76, 0.36, 0.7)], "paint#1a2224@0.05", (0, 0, 1)); m.beam((0.4, 0.0, 0.5), (0.7, 0.3, 1.2), 0.04, 0.04, IRONC)
m = thing("hammer", -1.6, 16.6, 1.1, 1.5, 2.4, 0, build="steelColumn"); m.box((-0.5, -0.7, 0), (0.5, 0.7, 0.3), IRONC, "z-"); [m.box((s_ * 0.42 - 0.1, 0.0, 0.3), (s_ * 0.42 + 0.1, 0.45, 2.1), GREENP) for s_ in (-1, 1)]; m.box((-0.52, -0.1, 1.75), (0.52, 0.5, 2.4), GREENP); m.box((-0.2, 0.05, 1.05), (0.2, 0.4, 1.75), STEEL); m.box((-0.25, -0.1, 0.3), (0.25, 0.42, 0.8), IRONC); m.tube((0.0, 0.2, 2.4), (0.0, 0.2, 2.62), 0.14, GREENP, 10)
def anvil(x, y, turn=0.0, set_=None):
    m = thing("anvil", x, y, 0.75, 0.5, 0.88, 0, turn, build="steelColumn", set_=set_); m.tube((0, 0, 0), (0, 0, 0.52), 0.26, "planks#5b432c@0.5", 10); m.box((-0.15, -0.09, 0.52), (0.15, 0.09, 0.7), IRONC); m.box((-0.3, -0.11, 0.7), (0.24, 0.11, 0.86), "steel#55575a@0.4"); m.tube((0.24, 0, 0.79), (0.52, 0, 0.82), 0.07, "steel#55575a@0.4", 7, 0.012); return m
anvil(0.3, 18.2, 0.4); anvil(-0.7, 23.5, -0.7)
bench(-3.85, 15.2, 3.3, 0.8, 0, "steel#6f7173@0.5", stuff=lambda m, w, d, z: ([m.box((-1.5 + 0.38 * i, -0.2, z), (-1.3 + 0.38 * i, 0.2 - 0.05 * (i % 3), z + 0.05 + 0.03 * (i % 4)), IRONC, "z-") for i in range(7)], m.box((1.3, -0.36, z), (1.55, -0.1, z + 0.22), BLUEP, "z-")))
hooks = b.on(-3.0, 15.0, L[0])
hooks.box((-4.6, 14.52, L[0] + 1.75), (-1.4, 14.56, L[0] + 1.95), "planks#6d5136@0.4")
for i in range(9): x = -4.4 + 0.35 * i; l = 0.5 + 0.12 * (i * 5 % 4); hooks.beam((x, 14.6, L[0] + 1.86), (x + 0.02, 14.6, L[0] + 1.86 - l), 0.022, 0.022, IRONC, up=(0, 1, 0)); hooks.box((x - 0.05, 14.57, L[0] + 1.8 - l), (x + 0.07, 14.63, L[0] + 1.88 - l), "steel#55575a@0.4")
cupboard(8.6, 24.25, 1.8, 0.45, 1.95, 0, 0, REDP); mach("tank", 10.8, 15.3, 0)
for i, (x, y) in enumerate(((9.0, 15.2), (9.0, 16.1))): m = thing("ingots", x, y, 1.1, 0.7, 0.5, 0); [m.box((-0.5 + (j % 3) * 0.35, -0.32 + 0.34 * (j // 3 % 2), 0.02 + 0.13 * (j // 6)), (-0.2 + (j % 3) * 0.35, -0.02 + 0.34 * (j // 3 % 2), 0.13 + 0.13 * (j // 6)), "steel#8c8478@0.4" if i else "steel#9a7442@0.4", "z-") for j in range(18 - 3 * i)]
big(-5.68, 18.2, 0, (1, 0), "HOT WORK", 0.42, 3.0, "paint#a3322a@0.2")
# A travelling crane over both halves of the bay: rails on the posts, bridge, chain hoist.
for x in (NX0 + 0.95, BAY - 0.42):
    for i, (y0, y1) in enumerate(((14.6, 19.6), (19.6, 24.0), (25.0, 31.0), (31.0, 37.0), (37.0, 43.0))): b.above(x + (0.8 if x < 0 else -0.8), (y0 + y1) / 2, L[1]).box((x - 0.09, y0, 5.35), (x + 0.09, y1, 5.6), YELLOWP, "")
CR = b.above(2.5, 34.6, L[1])
for d_ in (-0.35, 0.35): CR.box((NX0 + 0.95, 34.6 + d_ - 0.08, 5.6), (BAY - 0.42, 34.6 + d_ + 0.08, 5.95), YELLOWP)
CR.box((1.9, 34.15, 5.95), (3.1, 35.05, 6.25), GRAPH); CR.box((-0.5, 34.24, 5.62), (0.9, 34.26, 5.9), "paint#1d1e20@0.1"); CR.text("5 T", (0.2, 34.238, 5.68), 0.18, "paint#c9a53a@0.1", 0.006, right=(1, 0, 0), fit=1.3)
CR.tube((2.5, 34.6, 3.6), (2.5, 34.6, 5.95), 0.02, STEEL, 5, caps=False); CR.box((2.38, 34.5, 3.3), (2.62, 34.7, 3.62), YELLOWP); CR.tube((2.5, 34.6, 3.1), (2.5, 34.6, 3.3), 0.03, IRONC, 6)
for (x, y, c) in ((-2.0, 19.0, 2300), (7.0, 17.6, 1500), (-2.0, 30.0, 2300), (3.4, 38.5, 2300), (8.0, 31.5, 1200)):
    m = b.above(x, y, L[1]); m.lathe([(0.26, 0), (0.1, 0.22), (0.06, 0.3)], (x, y, HB - 0.75), "paint#4c6275@0.25", 10); m.face([(x + 0.24 * math.cos(i * Q / 2), y + 0.24 * math.sin(i * Q / 2), HB - 0.74) for i in range(8)], "paint#fff0d2@0!0.7", (0, 0, -1)); m.tube((x, y, HB - 0.45), (x, y, HB), 0.012, STEEL, 4, caps=False); kit.light((x, y, HB - 1.0), "#ffe6bf", c, 13, "works")
kit.light((FX, FY + 1.6, L[0] + 1.3), "#ff8a3c", 380, 10, "forge", flicker=0.25)

# ---- Gun bay by peacetime: a wide floor, a marking-out table, bar stock on the wall, a pallet lift.
bench(2.0, 42.5, 3.4, 1.0, 0, "steel#7b7e80@0.3", stuff=lambda m, w, d, z: (m.box((-1.2, -0.3, z), (-0.6, 0.1, z + 0.06), IRONC, "z-"), m.box((0.5, -0.1, z), (0.62, 0.02, z + 0.4), BLUEP, "z-"), m.tube((0.9, 0.0, z + 0.1), (1.5, 0.1, z + 0.1), 0.1, "steel#8d8f90@0.3", 10)))
m = thing("stock", -5.1, 39.3, 0.7, 4.1, 2.2, 0, build="steelColumn")
for y in (-1.8, 0, 1.8): m.box((-0.3, y - 0.05, 0), (-0.2, y + 0.05, 2.2), BLUEP, "z-"); [m.beam((-0.25, y, 0.35 + 0.55 * j), (0.32, y, 0.42 + 0.55 * j), 0.06, 0.06, BLUEP) for j in range(4)]
for j in range(4):
    for i in range(4): m.tube((-0.12 + 0.13 * i, -2.0, 0.47 + 0.55 * j + 0.01 * i), (-0.12 + 0.13 * i, 2.0 - 0.25 * (i * 3 % 4), 0.47 + 0.55 * j + 0.01 * i), 0.03 + 0.006 * j, ("steel#8d8f90@0.3", "steel#6d6a66@0.5", "steel#9a7442@0.4", "rust#7a5138@0.5")[(i + j) % 4], 6)
m = thing("pallet", -3.8, 29.6, 1.2, 1.0, 0.8, 0, 0.12, build="woodPost"); [m.box((-0.6, -0.5 + 0.22 * i, 0.09), (0.6, -0.34 + 0.22 * i, 0.12), "lumber#a08258@0.5") for i in range(5)]; [m.box((u - 0.05, -0.5, 0), (u + 0.05, 0.5, 0.09), "lumber#8f6b47@0.5", "z-") for u in (-0.5, 0, 0.5)]; crate(m, -0.5, -0.42, 0.12, 0.45, 0.4, 0.78)
big(-5.68, 40.2, 0, (1, 0), "BAY 2", 0.5, 3.0)

# ---- Testing laboratory: the tall press, a strong floor with bolt holes, broken cylinders in rows, the control desk behind a screen.
PX, PY = 17.0, 38.6
m = thing("press", PX, PY, 2.2, 1.4, 4.6, 0, build="steelColumn"); m.box((-1.1, -0.7, 0), (1.1, 0.7, 0.5), BLUEP, "z-"); [m.tube((u, v, 0.5), (u, v, 4.1), 0.11, "steel#b3b6b8@0.1", 10, caps=False) for u in (-0.8, 0.8) for v in (-0.42, 0.42)]; m.box((-1.1, -0.65, 3.7), (1.1, 0.65, 4.2), BLUEP); m.box((-1.05, -0.6, 2.35), (1.05, 0.6, 2.8), BLUEP); m.tube((0, 0, 2.8), (0, 0, 3.7), 0.24, STEEL, 12, caps=False); m.tube((0, 0, 1.85), (0, 0, 2.35), 0.3, IRONC, 12); m.tube((0, 0, 0.5), (0, 0, 0.75), 0.34, IRONC, 12); m.tube((0, 0, 0.75), (0, 0, 1.85), 0.2, "concrete#b8b3a6@0.3", 12); m.tube((-0.5, 0.2, 4.2), (-0.5, 0.2, 4.6), 0.12, REDP, 8); m.text("3000 KN", (0, -0.655, 3.84), 0.22, "paint#e8e4d6@0.1", 0.008, right=(1, 0, 0), fit=2.0)
for i in range(-2, 3):
    k_ = PX + 0.0; [b.on(PX + i * 1.0, 34.4 + 0.9 * j, L[0]).face([(PX + i * 1.0 + 0.06 * math.cos(v * math.pi / 3), 34.4 + 0.9 * j + 0.06 * math.sin(v * math.pi / 3), L[0] + 0.006) for v in range(6)], "paint#2b2c2e@0.2", (0, 0, 1)) for j in range(3)]
m = thing("screen", 14.5, 38.6, 0.1, 2.6, 2.1, 0, build="metalSheet"); m.box((-0.03, -1.3, 0), (0.03, 1.3, 0.9), GRAPH, "z-"); [m.box((-0.03, v - 0.03, 0.9), (0.03, v + 0.03, 2.1), GRAPH) for v in (-1.27, 0, 1.27)]; m.box((-0.03, -1.3, 2.04), (0.03, 1.3, 2.1), GRAPH)
desk(12.9, 38.8, 0, -Q, 1.8, 0.8, on=True); scope(b.on(12.9, 38.0, L[0]), 12.95, 38.15, L[0] + 0.74, Q)
for i, (x, y) in enumerate(((20.7, 41.6), (20.7, 40.2), (20.7, 37.2))): m = thing("samples", x, y, 0.9, 1.2, 1.5, 0); [m.box((-0.45, -0.6, 0.1 + 0.48 * j), (0.45, 0.6, 0.14 + 0.48 * j), "lumber#8f7450@0.5") for j in range(3)]; [m.box((u - 0.03, v - 0.03, 0), (u + 0.03, v + 0.03, 1.5), GRAPH, "z-") for u in (-0.42, 0.42) for v in (-0.57, 0.57)]; [m.tube((-0.22 + 0.4 * (n % 2), -0.42 + 0.28 * (n // 2 % 4), 0.14 + 0.48 * j), (-0.22 + 0.4 * (n % 2) + 0.02 * (n % 3), -0.42 + 0.28 * (n // 2 % 4), 0.44 + 0.48 * j - 0.1 * ((n + j + i) % 3 == 0)), 0.075, "concrete#b8b3a6@0.3" if (n + i) % 3 else "concreteBroken#a39d90@0.4", 8) for j in range(3) for n in range(7 - j)]
m = thing("beamtest", 17.2, 30.4, 4.6, 0.9, 1.6, 0, build="concrete"); [m.box((u - 0.18, -0.4, 0), (u + 0.18, 0.4, 0.85), IRONC, "z-") for u in (-1.9, 1.9)]; m.box((-2.25, -0.17, 0.85), (2.25, 0.17, 1.35), "concrete#b4afa2@0.4"); [m.beam((-0.4 + 0.27 * i, -0.175, 0.86), (-0.32 + 0.2 * i, -0.175, 1.2 - 0.05 * (i * 3 % 4)), 0.008, 0.012, "paint#3a3631@0.2", up=(0, 1, 0)) for i in range(5)]; m.box((-0.15, -0.12, 1.35), (0.15, 0.12, 1.6), REDP)
bench(13.0, 28.0, 2.6, 0.8, 0, "steel#7b7e80@0.3"); cupboard(12.1, 42.2, 1.0, 0.45, 2.0, 0, Q)
b.poster(BAY + 0.1, 35.4, L[0], (1, 0), ("STAND BACK",), ("PRESS CLOSES WITH", "300 TONS", "GOGGLES ON"), field="paint#d9b23a@0.1", ink="paint#2a2624@0.1")
lines(12.0, 27.0, 21.2, 43.0, 0, 3, "y", 1300, lit=3); way(14.6, 33.6, 20.0, 33.6)

# ---- Curing room: tanks of green water, shelves of cylinders, and the canoe of concrete the students race with.
for i, y in enumerate((16.6, 19.2)): m = thing("bath", 20.2, y, 1.8, 2.2, 0.95, 0, build="concrete"); m.box((-0.9, -1.1, 0), (0.9, 1.1, 0.95), "concrete#a6a89c@0.4", "z- z+"); [m.box((u0, v0, 0.94), (u1, v1, 0.95), "concrete#a6a89c@0.4", "z-") for u0, v0, u1, v1 in ((-0.9, -1.1, -0.75, 1.1), (0.75, -1.1, 0.9, 1.1), (-0.75, -1.1, 0.75, -0.95), (-0.75, 0.95, 0.75, 1.1))]; m.face([(-0.75, -0.95, 0.8), (0.75, -0.95, 0.8), (0.75, 0.95, 0.8), (-0.75, 0.95, 0.8)], "paint#5f7f72@0.02", (0, 0, 1)); [m.tube((-0.5 + 0.33 * j, 0.5, 0.6), (-0.5 + 0.33 * j, 0.5, 0.86), 0.075, "concrete#8f9486@0.3", 8) for j in range(4)]
m = thing("canoe", 17.2, 20.4, 6.0, 0.9, 1.1, 0, Q, build="concrete"); ribs = [(-2.95, 0.04, 0.5), (-2.2, 0.26, 0.34), (-1.1, 0.4, 0.3), (0, 0.43, 0.29), (1.1, 0.4, 0.3), (2.2, 0.26, 0.34), (2.95, 0.04, 0.5)]
for (u0, w0, d0), (u1, w1, d1) in zip(ribs, ribs[1:]):
    for o in (-1, 1):
        for mat, k_, n in (("concrete#8f3b34@0.3", 1.0, o), ("concrete#c4beb0@0.3", 0.92, -o)): m.quad((u0, o * w0 * k_, 1.1), (u1, o * w1 * k_, 1.1), (u1, o * w1 * 0.55 * k_, 0.72), (u0, o * w0 * 0.55 * k_, 0.72 + d0 * 0.3 - 0.09), mat, (0, n, 0)); m.quad((u0, o * w0 * 0.55 * k_, 0.72 + d0 * 0.3 - 0.09), (u1, o * w1 * 0.55 * k_, 0.72), (u1, 0, 0.66), (u0, 0, 0.66 + d0 * 0.3 - 0.09), mat, (0, 0, -1 if k_ == 1.0 else 1))
[m.box((u - 0.06, -0.35, 0), (u + 0.06, 0.35, 0.66), "lumber#8f6b47@0.4", "z-") for u in (-1.5, 1.5)]
bench(12.3, 21.4, 2.2, 0.8, 0, turn=Q); mach("rack", 14.6, 15.0, 0, math.pi); mach("rack", 17.2, 15.0, 0, math.pi); lines(12.0, 14.8, 21.2, 26.2, 0, 2, "y", 1100)
m = thing("mixer", 12.6, 15.9, 1.0, 1.0, 1.4, 0); m.lathe([(0.2, 0.55), (0.46, 0.75), (0.46, 1.1), (0.26, 1.4)], (0, 0, 0), YELLOWP, 12); [m.beam((0.42 * math.cos(v), 0.42 * math.sin(v), 0), (0.25 * math.cos(v), 0.25 * math.sin(v), 0.6), 0.05, 0.05, IRONC) for v in (0.5, 2.6, 4.7)]

# ---- Stores under the main block: bolts, pumps, the room of the powder lift.
for i, (x, y) in enumerate(((-13.9, 5.0), (-13.9, 7.4), (-11.6, 5.0), (-11.6, 7.4), (-8.9, 3.6), (-5.1, 8.3))): mach("rack", x, y, 0, Q)
lines(-15.0, 2.0, -4.8, 10.4, 0, 2, "x", 800); m = thing("pumps", -0.4, 3.2, 3.8, 1.4, 1.6, 0)
for i in range(3): u = -1.3 + 1.3 * i; m.box((u - 0.35, -0.6, 0), (u + 0.35, 0.6, 0.18), "concrete#8d867a@0.4", "z-"); m.tube((u, -0.5, 0.45), (u, 0.05, 0.45), 0.2, BLUEP, 10); m.tube((u, 0.05, 0.45), (u, 0.4, 0.45), 0.26, GREENP, 10); m.tube((u, 0.25, 0.6), (u, 0.25, 1.6), 0.07, GREENP, 8, caps=False)
PR = b.above(-0.4, 5.0, L[0])
for y, r_, mat in ((3.45, 0.1, GREENP), (4.1, 0.14, REDP), (4.6, 0.09, "steel#9a9d9e@0.3")): PR.tube((-4.4, y, L[1] - 0.75), (3.9, y, L[1] - 0.75), r_, mat, 8, caps=False)
m = thing("boiler", 2.9, 3.0, 1.5, 1.5, 2.5, 0); m.lathe([(0.7, 0.1), (0.74, 0.2), (0.74, 2.1), (0.5, 2.4), (0, 2.5)], (0, 0, 0), "steel#a9acae@0.3", 14); m.box((-0.25, -0.8, 0.5), (0.25, -0.7, 1.0), GRAPH)
lines(-4.4, 2.0, 3.8, 10.4, 0, 1, "x", 900); lines(4.2, 2.0, 11.6, 10.4, 0, 1, "x", 900); lines(-14.6, 10.9, 9.0, 13.8, 0, 1, "x", 1300)
kit.light((-10.0, 12.3, L[1] - 0.9), "#fff1dc", 900, 9, "works"); kit.light((6.0, 12.3, L[1] - 0.9), "#fff1dc", 900, 9, "works")
for i in range(4): cupboard(5.2 + 1.05 * i, 2.35, 1.0, 0.5, 2.1, 0, math.pi, "paint#c9a53a@0.25", 2)
m = thing("scale", 10.4, 8.6, 1.1, 1.1, 1.4, 0); m.box((-0.5, -0.5, 0), (0.5, 0.5, 0.14), GRAPH, "z-"); m.box((-0.05, 0.42, 0.14), (0.05, 0.5, 1.15), STEEL); m.box((-0.2, 0.38, 1.1), (0.2, 0.5, 1.4), CREAM)
for i in range(3): m = thing("drum", 5.0 + 0.75 * i, 9.6, 0.62, 0.62, 0.9, 0, kind="parapet"); m.tube((0, 0, 0), (0, 0, 0.9), 0.3, (BLUEP, "paint#b8752b@0.25", BLUEP)[i], 12); [m.tube((0, 0, v), (0, 0, v + 0.03), 0.315, GRAPH, 12) for v in (0.28, 0.58)]
for x, y, f, w_ in ((-10.4, 10.7, (0, 1), "BOLTS"), (-6.2 + 5.9, 10.7, (0, 1), "PUMPS"), (7.2, 10.7, (0, 1), "STORE 3"), (-17.0, 11.6, (0, 1), "WORKS")): plate(x, y, 0, f, w_, 0.5) if y != 11.6 else None
b.poster(-12.4, 13.88, L[0], (0, -1), ("SAFETY FIRST",), ("BOOTS", "GOGGLES", "NO LOOSE SLEEVES"), field="paint#d9b23a@0.1", ink="paint#2a2624@0.1"); fluebox(-3.0, 10.7, 0, (0, 1)); fluebox(BAY + 0.1, 27.4, 0, (1, 0))
b.waste(-13.9, 13.4, L[0]); m = b.on(-1.0, 13.4, L[0])

# ---- Machine hall, entrance floor: lathes in a row, mills, a big cutting centre, a welding end behind curtains.
for i, y in enumerate((27.2, 30.6, 34.0, 37.4)): mach("lathe", 24.9, y, 1, Q)
for i, y in enumerate((29.6, 33.0, 36.4)): mach("mill", 20.4, y, 1, -Q)
mach("cnc", 14.8, 41.4, 1, 0)
mach("cart", 22.6, 32.4, 1, 0.3); mach("cart", 22.4, 38.6, 1, 1.2); mach("drill", 13.2, 36.4, 1, Q); mach("drill", 13.2, 35.2, 1, Q); mach("saw", 14.4, 32.0, 1); bench(16.6, 28.6, 3.4, 1.0, 1, "steel#7b7e80@0.3", stuff=lambda m, w, d, z: (m.box((-1.4, -0.2, z), (-1.1, 0.15, z + 0.2), BLUEP, "z-"), [m.tube((-0.6 + 0.3 * i, 0.1, z), (-0.6 + 0.3 * i, 0.1, z + 0.1 + 0.03 * i), 0.05, STEEL, 8) for i in range(6)]))
cupboard(26.45, 41.6, 1.6, 0.5, 2.0, 1, -Q, BLUEP); cupboard(26.45, 39.9, 1.6, 0.5, 2.0, 1, -Q, BLUEP); mach("rack", 19.8, 25.1, 1, math.pi)
way(12.6, 25.6, 12.6, 42.0, 1); way(18.0, 25.6, 18.0, 40.0, 1)
for x in (14.6, 19.4, 24.4): lines(x - 0.6, 25.0, x + 0.6, 43.0, 1, 1, "y", 1500, "machine", HB)
big(NX1 - 0.42, 31.2, 1, (-1, 0), "MACHINE HALL", 0.42, 3.4, "paint#4c6275@0.2")
CURT = "canvas#a8402c@0.1"
for i, (x, y) in enumerate(((14.2, 15.6), (14.2, 19.9), (24.6, 16.0))):
    bench(x, y, 1.8, 1.0, 1, "steel#5f6163@0.5", 0.85); mach("tank", x + 1.6, y - 0.1 if i < 2 else y, 1)
    if i < 2:
        m = thing("curtain", x + 0.4, y + 1.7, 3.6, 0.08, 2.1, 1, kind="rail", build="railing"); m.beam((-1.8, 0, 2.05), (1.8, 0, 2.05), 0.04, 0.04, STEEL); [m.beam((u, 0, 0), (u, 0, 2.05), 0.04, 0.04, STEEL, up=(0, 1, 0)) for u in (-1.78, 1.78)]
        for j in range(12): u0, u1 = -1.72 + 0.287 * j, -1.72 + 0.287 * (j + 1); [m.quad((u0, 0.03 * (-1) ** j, 0.25), (u1, 0.03 * (-1) ** (j + 1), 0.25), (u1, 0.03 * (-1) ** (j + 1), 2.02), (u0, 0.03 * (-1) ** j, 2.02), CURT, (0, o, 0)) for o in (1, -1)]
cupboard(20.4, 24.15, 2.0, 0.5, 1.95, 1, 0, REDP); lines(12.0, 14.8, 26.8, 24.2, 1, 2, "x", 1300, "machine", HB); mach("small-cnc", 21.0, 15.4, 1, math.pi)
fluebox(12.4, 24.6, 1, (0, 1)); b.clock(20.0, 24.6, L[1], (0, 1), 3.2)
