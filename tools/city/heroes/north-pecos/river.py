"""The office that measures the river: boats, maps, bottles, pens. Everything here is invented; the stream of blue tile is the mark of the house."""
from base import *
from lab import benchtop, jar, scope, sink
import shell

r = Dice(3); ZG, ZU = shell.ZG, shell.ZU; cell = 0.28
# ---- The river. It falls down the wall behind the stair and runs out over the floor to the south door.
def tone(u, v, seed): return RIVER[int(2.5 + 2.4 * math.sin(u * 2.3 + math.sin(v * 1.4 + seed) * 1.6 + seed)) % 5]
for lo, hi, st in ((G, ZG, 0), (ZG, ZU + 0.2, 1)):  # drawn on the panel of each storey
    for i in range(round(4.2 / cell)):
        for j in range(math.ceil((hi - lo) / cell)):
            u, z0 = -2.1 + i * cell, lo + j * cell; z1 = min(z0 + cell, hi); mid = 0.55 * math.sin(z0 * 0.9) + 0.2 * math.sin(z0 * 2.3); wide = 0.75 + 0.1 * z0 / 4
            if abs(u + cell / 2 - mid) > wide: continue
            m = b.on(0, HN - 0.5, U if st else G); m.quad((u + 0.008, HN - 0.092, z0 + 0.008), (u + cell - 0.008, HN - 0.092, z0 + 0.008), (u + cell - 0.008, HN - 0.092, z1 - 0.008), (u + 0.008, HN - 0.092, z1 - 0.008), tone(u, z0, 1), (0, -1, 0))
for j in range(round((HN - Y0) / cell)):
    y = HN - 0.1 - j * cell; mid = 0.5 * math.sin(y * 0.55) * (1 if y > -6 else 0.4)
    for i in range(-3, 3): u = round(mid / cell) * cell + i * cell; b.on(u, y - 0.1, G).quad((u + 0.008, y - cell + 0.008, G + 0.004), (u + cell - 0.008, y - cell + 0.008, G + 0.004), (u + cell - 0.008, y - 0.008, G + 0.004), (u + 0.008, y - 0.008, G + 0.004), tone(u * 1.3, y, 2), (0, 0, 1))
marks = (("SPRINGS", 7.2), ("DAM", 5.9), ("MILL", 4.75), ("LOW BRIDGE", 3.2), ("GULF", 0.9))
for w, z in marks: m = b.on(0, HN - 0.5, U if z > 4 else G); m.text(w, (1.75, HN - 0.093, z), 0.1, "paint#3b4a50@0.1", 0.004, right=(1, 0, 0), fit=0.6); m.box((1.2, HN - 0.1, z + 0.03), (1.4, HN - 0.09, z + 0.045), "paint#3b4a50@0.1")
for y in (-0.4, 1.4, 3.4): globe(0.0, y, T + 0.98, 2.6 if y != 1.4 else 4.6, 0.19, "hall", 800, 9, level=T + 1.12)
for x, y in ((-3.7, -3.0), (3.7, -3.0), (-3.7, 3.0), (3.7, 3.0), (0, -6.4)): globe(x, y, ZG, 0.55, 0.16, "hall", 520, 6.5)
for x, y in ((-3.7, -3.2), (3.7, -3.2), (-3.7, 3.2), (3.7, 3.2)): globe(x, y, ZU, 0.55, 0.16, "hall", 480, 6.5, level=U)
# The hall below the stair: a porter's window, a bench along the wall, the old current meter in a case.
solid("hall.bench", -4.8, -0.45, G, 2.4, 0.42, 0.45, lambda q: (q.box((-1.2, -0.2, 0.39), (1.2, 0.2, 0.45), OAKY), [q.box((u - 0.03, -0.17, 0), (u + 0.03, 0.17, 0.39), IRON, "z- z+") for u in (-1.0, 0, 1.0)]), math.pi / 2)
def meter_case(q):
    q.box((-0.45, -0.35, 0), (0.45, 0.35, 0.85), OAKY, "z-"); q.box((-0.45, -0.35, 0.85), (0.45, 0.35, 0.88), "paint#4f5b5e@0.15"); q.tube((0, 0, 0.88), (0, 0, 1.45), 0.012, BRASS, 6); q.tube((-0.3, 0, 1.25), (0.05, 0, 1.25), 0.035, BRASS, 8, 0.012); q.sheet([(-0.38, 0, 1.12), (-0.28, 0, 1.25), (-0.38, 0, 1.38), (-0.45, 0, 1.25)], BRASS, (0, 1, 0))
    for i in range(6): a = i * math.pi / 3; q.lathe([(0, -0.03), (0.045, 0), (0, 0.05)], BRASS, (0.14 + 0.09 * math.cos(a), 0.09 * math.sin(a), 1.25), 6); q.beam((0.14, 0, 1.25), (0.14 + 0.09 * math.cos(a), 0.09 * math.sin(a), 1.25), 0.01, 0.006, BRASS)
    for v0, v1, d in (((-0.44, -0.34), (0.44, -0.34), (0, -1, 0)), ((0.44, -0.34), (0.44, 0.34), (1, 0, 0)), ((0.44, 0.34), (-0.44, 0.34), (0, 1, 0)), ((-0.44, 0.34), (-0.44, -0.34), (-1, 0, 0))): q.quad((*v0, 0.88), (*v1, 0.88), (*v1, 1.6), (*v0, 1.6), "glass#c4d3cc", d); q.box((v0[0] - 0.015, v0[1] - 0.015, 0.88), (v0[0] + 0.015, v0[1] + 0.015, 1.62), BRASS, "z-")
    q.quad((-0.44, -0.34, 1.6), (0.44, -0.34, 1.6), (0.44, 0.34, 1.6), (-0.44, 0.34, 1.6), "glass#c4d3cc", (0, 0, 1)); q.text("CURRENT METER 1911", (0, -0.355, 0.7), 0.06, CREAMY, 0.002, fit=0.7)
solid("hall.meter", 4.3, 3.2, G, 0.9, 0.7, 1.62, meter_case, 0.0); b.cork(-5.11, -1.6, G, (1, 0), 1.6, 1.1, 5); b.clock(0, HS + 0.09, G, (0, 1), 3.0, 0.2); extinguisher(b, 5.11, -2.6, G, (-1, 0)); R.flowerpot(prop(-4.6, -3.7, G), 0.26, 1.2, 3); R.flowerpot(prop(4.6, -3.7, G), 0.26, 1.1, 8)
plaque(b, -1.95, HS - 0.09, G, (0, -1), "RIVER OFFICE", w=0.44); m = b.on(-2.0, -7.4, G); [m.text(w, (-2.41, -7.4, z), hh, "paint#4f5b5e@0.1", 0.003, right=(0, 1, 0), fit=1.6) for w, z, hh in (("GROUND", 2.3, 0.1), ("MAPS / WATER LABORATORY", 2.12, 0.07), ("BOATS / PERMITS", 1.98, 0.07), ("UPSTAIRS", 1.72, 0.1), ("DRAWING ROOM / GAUGES", 1.54, 0.07), ("DIRECTOR", 1.4, 0.07))]
R.solid(h, "lobby.stand", 2.1, -7.9, G, 0.3, 0.3, 0.6, 0, lambda q: (q.lathe([(0.13, 0), (0.15, 0.55), (0.13, 0.55), (0.11, 0.03), (0, 0.03)], IRON, sides=9), q.beam((0, 0, 0.05), (0.06, 0.04, 0.85), 0.03, 0.03, "canvas#2e3a47@0.3"), q.beam((0.03, -0.03, 0.05), (-0.06, 0.02, 0.8), 0.03, 0.03, "canvas#6a2f2a@0.3")))

# ---- Boats. Two canoes on brackets, a jon boat on its trailer, waders hanging like men without heads.
def canoe(q, l=4.6, w=0.84, d=0.36, out="paint#3f6f5d@0.25", into="planks#a07a4e@0.25"):
    n, k = 10, 4; pt = lambda i, j, s: (l * (i / n - 0.5), w / 2 * math.sin(math.pi * min(max(i / n, 0.015), 0.985)) ** 0.6 * math.sin(j / k * math.pi / 2) * s, d * (1 - math.cos(j / k * math.pi / 2)) + 0.16 * abs(2 * i / n - 1) ** 3 * (j / k))
    for s_ in (-1, 1):
        for i in range(n):
            for j in range(k):
                c = [pt(i, j, s_), pt(i + 1, j, s_), pt(i + 1, j + 1, s_), pt(i, j + 1, s_)]; o = (0, s_ * (j + 0.6), -(k - j)); q.face(c, out, o); q.face(c, into, tuple(-v for v in o))
        for i in range(n): q.beam(pt(i, k, s_), pt(i + 1, k, s_), 0.035, 0.035, OAKY, caps=False)
    for u in (-1.2, 1.1): q.box((u - 0.12, -0.34, d - 0.08), (u + 0.12, 0.34, d - 0.05), OAKY)
for k, (z, c) in enumerate(((1.05, "paint#3f6f5d@0.25"), (1.95, "paint#8f3a2a@0.25"))):
    canoe(R.sub(prop(-9.0, -3.05, G), 0, 0, z - 0.0), out=c)
    for x in (-10.4, -7.6): m = b.on(x, -3.0, G); m.box((x - 0.03, -3.5, G + z - 0.07), (x + 0.03, -2.6, G + z), IRON); m.beam((x, -2.62, G + z - 0.4), (x, -3.3, G + z - 0.05), 0.04, 0.04, IRON, up=(1, 0, 0))
def jon(q):
    q.sheet([(-1.7, -0.5, 0.62), (1.4, -0.5, 0.55), (1.4, 0.5, 0.55), (-1.7, 0.5, 0.62)], "paint#6f7a5a@0.35", (0, 0, 1)); [q.sheet([(-1.7, s * 0.5, 0.62), (1.4, s * 0.5, 0.55), (1.8, s * 0.55, 0.95), (-1.75, s * 0.62, 1.0)], "paint#6f7a5a@0.35", (0, s, 0)) for s in (-1, 1)]; q.sheet([(1.4, -0.5, 0.55), (1.8, -0.55, 0.95), (1.8, 0.55, 0.95), (1.4, 0.5, 0.55)], "paint#6f7a5a@0.35", (1, 0, -0.5)); q.sheet([(-1.7, -0.5, 0.62), (-1.75, -0.62, 1.0), (-1.75, 0.62, 1.0), (-1.7, 0.5, 0.62)], "paint#6f7a5a@0.35", (-1, 0, 0))
    [q.box((u - 0.14, -0.58, 0.86), (u + 0.14, 0.58, 0.9), OAKY) for u in (-0.9, 0.5)]; q.box((-2.05, -0.12, 0.75), (-1.75, 0.12, 1.25), DARK); q.box((-2.0, -0.05, 0.2), (-1.9, 0.05, 0.75), DARK); [q.beam((-1.6, s * 0.42, 0.5), (1.6, s * 0.3, 0.45), 0.07, 0.07, STEEL) for s in (-1, 1)]; q.beam((1.6, 0, 0.45), (2.5, 0, 0.4), 0.07, 0.07, STEEL); q.beam((1.6, -0.3, 0.45), (1.6, 0.3, 0.45), 0.07, 0.07, STEEL); q.beam((-0.4, -0.75, 0.3), (-0.4, 0.75, 0.3), 0.06, 0.06, STEEL); [F.wheel(R.sub(q, -0.4, s * 0.72, 0, math.pi / 2), 0, 0, 0.28, 0.16, "paint#c9c6bb@0.3") for s in (-1, 1)]; q.beam((2.4, 0, 0.0), (2.4, 0, 0.42), 0.04, 0.04, STEEL, up=(0, 1, 0))
solid("boat.jon", -10.2, -6.3, G, 3.9, 1.3, 1.0, jon, 0.0, build="metalSheet")
def waders(q, tone="canvas#6b6a4a@0.4"): q.lathe([(0.13, 0.75), (0.19, 0.95), (0.2, 1.4), (0.17, 1.42)], tone, sides=8); [(q.tube((s * 0.09, 0, 0.12), (s * 0.08, 0, 0.85), 0.075, tone, 7), q.box((s * 0.09 - 0.06, -0.2, 0), (s * 0.09 + 0.06, 0.07, 0.12), RUBBER), q.beam((s * 0.1, -0.02, 1.4), (s * 0.03, 0.05, 1.75), 0.025, 0.01, DARK)) for s in (-1, 1)]
m = b.on(X0 + 0.2, -5.5, G); m.box((X0, -7.6, G + 1.7), (X0 + 0.06, -3.6, G + 1.8), OAKY); [waders(prop(X0 + 0.24, -7.2 + i * 0.62, G, math.pi / 2, dz=0.1), ("canvas#6b6a4a@0.4", "canvas#4f5a4a@0.4")[i % 2]) for i in range(4)]
[(m.beam((X0 + 0.08, -4.6 + i * 0.2, G + 0.12), (X0 + 0.14, -4.6 + i * 0.2, G + 1.5), 0.03, 0.03, OAKY, up=(0, 1, 0)), m.box((X0 + 0.1, -4.68 + i * 0.2, G + 0.1), (X0 + 0.13, -4.52 + i * 0.2, G + 0.6), ("paint#8f3a2a@0.3", OAKY)[i % 2])) for i in range(4)]
solid("boat.bench", -6.2, -7.9, G, 1.6, 0.7, 0.9, lambda q: R.workbench(q, 1.6, 0.7, seed=5, vice=True), math.pi); R.toolboard(prop(-5.29, -5.9, G, -math.pi / 2), 1.6, 1.0, 1.2, 4); [q.lathe([(0.13, 0.0), (0.14, 0.3), (0.05, 0.38), (0, 0.38)], "paint#c8762c@0.25", sides=8) for q in (prop(-13.0, -3.2, G), prop(-12.7, -3.0, G))]
for x, y in ((-10.6, -5.4), (-7.2, -5.4)): tube(x, y, ZG, 2.4, "work", 0, 0.4, 700, 7.5)

# ---- Maps: flat drawers to the hip, a table with the valley on it, tubes standing like organ pipes.
def flatfile(q, w=1.3, n=9, tone="planks#8a6642@0.15"): q.box((-w / 2, -0.45, 0.06), (w / 2, 0.45, 0.06 + n * 0.1), tone, "z-"); [(q.box((-w / 2 + 0.02, -0.465, 0.07 + i * 0.1), (w / 2 - 0.02, -0.45, 0.15 + i * 0.1), "planks#a5835c@0.15", "y+"), [q.box((u - 0.05, -0.48, 0.1 + i * 0.1), (u + 0.05, -0.465, 0.115 + i * 0.1), BRASS, "y+") for u in (-w * 0.25, w * 0.25)]) for i in range(n)]
for i, x in enumerate((-12.4, -11.0, -9.6)): solid(f"map.file{i}", x, 2.55, G, 1.3, 0.9, 0.98, lambda q, i=i: (flatfile(q), R.papers(q, 0.0, 0.05, 0.96, 3, i + 3, 0.8, 0.6)), 0.0)
def valley(q):
    q.box((-1.5, -0.85, 0.7), (1.5, 0.85, 0.8), OAKY); R.legs(q, 3.0, 1.7, 0.7, 0.08, OAKY); n, k = 12, 7; bed = lambda i: 3.5 + 1.6 * math.sin(i * 0.6); H = lambda i, j: 0.81 + 0.05 * min(abs(j - bed(i)), 3.2) ** 1.2 * (1 + 0.3 * math.sin(i * 1.3 + j)); tones = ("canvas#8a9a62@0.2", "canvas#a39a62@0.2", "canvas#77894f@0.2", "canvas#b3a878@0.2")
    for i in range(n):
        for j in range(k): c = lambda a, d: (-1.4 + 2.8 * a / n, -0.75 + 1.5 * d / k, H(a, d)); q.quad(c(i, j), c(i + 1, j), c(i + 1, j + 1), c(i, j + 1), tones[(i * 3 + j * 5) % 4], (0, 0, 1))
        y = lambda a: -0.75 + 1.5 * bed(a) / k; q.quad((-1.4 + 2.8 * i / n, y(i) - 0.05, 0.835), (-1.4 + 2.8 * (i + 1) / n, y(i + 1) - 0.05, 0.835), (-1.4 + 2.8 * (i + 1) / n, y(i + 1) + 0.05, 0.835), (-1.4 + 2.8 * i / n, y(i) + 0.05, 0.835), RIVER[i % 3], (0, 0, 1))
solid("map.table", -9.5, 0.0, G, 3.0, 1.7, 1.0, valley); [R.stool(prop(x, y, G), 0.66) for x, y in ((-10.6, -1.35), (-8.6, -1.4), (-7.5, 0.4))]
def tubes(q):
    q.box((-0.8, -0.2, 0), (0.8, 0.2, 0.45), OAKY, "z- z+")
    for i in range(8):
        for k in range(2): hh = 0.7 + 0.5 * abs(math.sin(i * 2.1 + k)); q.tube((-0.68 + i * 0.195, -0.09 + 0.18 * k, 0.03), (-0.68 + i * 0.195, -0.09 + 0.18 * k, hh), 0.055, ("paint#d9cba6@0.2", "paint#c9b27f@0.2", "paint#e6e0cf@0.15")[(i + k) % 3], 7)
solid("map.tubes", -13.05, 1.35, G, 1.6, 0.4, 1.2, tubes, math.pi / 2)
m = b.on(-9.6, -2.3, G); m.quad((-11.9, -2.41, G + 1.0), (-7.3, -2.41, G + 1.0), (-7.3, -2.41, G + 3.0), (-11.9, -2.41, G + 3.0), "canvas#d8cfae@0.2", (0, 1, 0)); pts = [(-11.7 + i * 0.3, G + 2.7 - i * 0.1 + 0.12 * math.sin(i * 1.4)) for i in range(15)]
for (a, z0), (c, z1) in zip(pts, pts[1:]): m.quad((a, -2.405, z0 - 0.03), (c, -2.405, z1 - 0.03), (c, -2.405, z1 + 0.03), (a, -2.405, z0 + 0.03), RIVER[0], (0, 1, 0))
for i in (3, 6, 9, 12): (a, z), k = pts[i], (-1) ** i; m.quad((a - 0.015, -2.404, z), (a + 0.3, -2.404, z + k * 0.62), (a + 0.33, -2.404, z + k * 0.6), (a + 0.02, -2.404, z), RIVER[1], (0, 1, 0))
m.text("RIVER AND CREEKS", (-9.6, -2.404, G + 1.14), 0.13, "paint#4a3d2e@0.2", 0.002, right=(-1, 0, 0), fit=2.4); m.box((-11.95, -2.42, G + 2.98), (-7.25, -2.36, G + 3.05), OAKY); b.shelf("map.books", X0, -2.1, X0 + 0.36, 0.6, G, 2.0, 0, OAKY, face=(1, 0), seed=9)
for x in (-11.2, -7.6): tube(x, 0.4, ZG, 2.4, "work", 0, 0.4, 700, 7.5)

# ---- Water: the bottles of this week on the bench, all of last year on the wall.
solid("lab.b1", -9.2, 6.1, G, 5.0, 1.2, 0.9, lambda q: (benchtop(q, 5.0, 1.2, seed=3), sink(q, -1.9, 0.1, 0.9), scope(q, 0.2, -0.2, 0.9, 0.3), scope(q, 1.5, -0.25, 0.9, -0.2), [q.lathe([(0.045, 0), (0.05, 0.12), (0.02, 0.17), (0.02, 0.2), (0, 0.2)], ("glass#9fc3c0", "paint#6f9a9c@0.05", "paint#a59a6a@0.05")[i % 3], (-1.2 + 0.13 * (i % 9), 0.25 + 0.13 * (i // 9), 0.9), 7) for i in range(18)], R.papers(q, 0.9, 0.1, 0.9, 3, 6)))
solid("lab.b2", -6.75, 8.75, G, 2.9, 0.65, 0.9, lambda q: (benchtop(q, 2.9, 0.65, seed=8), q.lathe([(0.2, 0), (0.24, 0.1), (0.24, 0.28), (0.16, 0.34), (0, 0.35)], "paint#d9d6c9@0.1", (-1.1, 0, 0.9), 11), q.box((-0.6, -0.2, 0.9), (0.0, 0.22, 1.35), "paint#d9d6c9@0.1", "z-"), q.box((-0.54, -0.21, 1.0), (-0.2, -0.2, 1.28), DARK, "y+"), sink(q, 0.8, -0.02, 0.9)), 0.0)
def bottles(q, w=4.4):
    q.box((-w / 2, 0.1, 0.3), (w / 2, 0.14, 2.4), OAKY, "z-")
    for k in range(6):
        z = 0.35 + k * 0.34; q.box((-w / 2, -0.08, z - 0.025), (w / 2, 0.1, z), OAKY, "y+")
        for i in range(24): q.lathe([(0.05, 0), (0.05, 0.15), (0.018, 0.19), (0.018, 0.22)], RIVER[(i * 5 + k * 3 + i // 7) % 5].replace("tileFloor", "paint") if (i + 2 * k) % 11 else "paint#a5834a@0.05", (-w / 2 + 0.1 + i * (w - 0.2) / 23, 0.01, z), 6)
bottles(prop(X0 + 0.16, 6.2, G, math.pi / 2)); m = b.on(X0 + 0.5, 6.2, G); m.text("ONE BOTTLE A WEEK", (X0 + 0.02, 6.2, G + 2.55), 0.15, "paint#4f5b5e@0.1", 0.01, right=(0, 1, 0), fit=2.4)
[R.stool(prop(x, y, G), 0.66) for x, y in ((-10.4, 5.1), (-8.4, 5.05), (-7.6, 7.2))]
for x, y in ((-11.0, 6.2), (-7.4, 6.2)): tube(x, y, ZG, 2.4, "lab", 0, 0.4, 760, 7.5)

# ---- Records behind the river wall: card drawers, ledgers, a hatch.
def cards(q, n=6, k=7): w = n * 0.32; q.box((-w / 2, -0.25, 0.25), (w / 2, 0.25, 0.25 + k * 0.16), OAKY, "z-"); R.legs(q, w, 0.5, 0.25, 0.05, OAKY); [(q.box((-w / 2 + i * 0.32 + 0.015, -0.262, 0.265 + j * 0.16), (-w / 2 + i * 0.32 + 0.305, -0.25, 0.4 + j * 0.16), "planks#a5835c@0.15", "y+"), q.box((-w / 2 + i * 0.32 + 0.13, -0.28, 0.32 + j * 0.16), (-w / 2 + i * 0.32 + 0.19, -0.262, 0.335 + j * 0.16), BRASS, "y+")) for i in range(n) for j in range(k)]
solid("rec.cards1", -1.2, 4.95, G, 1.92, 0.5, 1.4, cards, math.pi); solid("rec.cards2", 1.2, 4.95, G, 1.92, 0.5, 1.4, cards, math.pi); b.shelf("rec.a", -4.4, 8.75, -0.9, 9.1, G, 2.2, 0, OAKY, face=(0, -1), seed=21); b.shelf("rec.b", 0.9, 8.75, 4.4, 9.1, G, 0.92, 0, OAKY, face=(0, -1), seed=23)
R.office(h, "rec.o", 0.0, 7.2, G, 0.0, 0, 4, guest=True, cabinet=False); R.low_table(prop(3.6, 6.9, G), 0.8, 0.6); [tube(x, 7.0, ZG, 2.4, "room", 0, 0.4, 700, 7.5) for x in (-2.6, 2.6)]; b.poster(HX - 0.09, 6.2, G, (-1, 0), ("DRY YEAR",), ("1956", "ASK TO SEE IT"))

# ---- Permits: a counter, numbers, people who wait.
def counter(q, l=4.6):
    q.box((-l / 2, -0.3, 0), (l / 2, 0.3, 1.0), "planks#7a5b3b@0.2", "z-"); q.box((-l / 2 - 0.04, -0.36, 1.0), (l / 2 + 0.04, 0.36, 1.05), OAKY); [q.box((-l / 2 + 0.15 + i * l / 6, -0.315, 0.15), (-l / 2 + (i + 1) * l / 6 - 0.05, -0.3, 0.85), "planks#8a6a48@0.15", "y+") for i in range(6)]
    R.papers(q, -1.4, 0, 1.05, 3, 2); R.computer(R.sub(q, 0.9, 0.05, 1.05, math.pi), 4); q.lathe([(0.05, 0), (0.05, 0.02), (0.02, 0.05), (0, 0.06)], BRASS, (-0.4, -0.1, 1.05), 8); q.box((-0.05, -0.34, 1.08), (0.4, -0.3, 1.26), CREAMY); q.text("PERMITS", (0.17, -0.342, 1.14), 0.075, "paint#4f5b5e@0.1", 0.002, fit=0.4)
solid("perm.counter", 9.4, -0.6, G, 4.4, 0.6, 1.05, lambda q: counter(q, 4.4), math.pi)
solid("perm.back", 8.2, -2.15, G, 2.2, 0.45, 1.36, lambda q: [R.filing(R.sub(q, u, 0), seed=i + 3) for i, u in enumerate((-0.8, -0.3, 0.2, 0.7))], math.pi, build="metalSheet"); [b.chair(x, 3.95, G, 0.0, seat="canvas#3f5c66@0.25") for x in (8.0, 8.65, 9.3, 9.95)]; R.low_table(prop(7.0, 3.8, G), 0.7, 0.5); R.papers(prop(7.0, 3.8, G), 0, 0, 0.4, 3, 9)
m = b.on(10.2, 4.3, G); m.box((9.5, 4.36, G + 2.2), (10.9, 4.41, G + 2.75), DARK); m.text("NOW SERVING 41", (10.2, 4.355, G + 2.38), 0.17, "paint#ff9a5a@0!1.2", 0.003, right=(1, 0, 0), fit=1.2); b.cork(12.2, 4.41, G, (0, -1), 1.6, 1.0, 14); [tube(x, 1.6, ZG, 2.4, "room", 0, 0.4, 700, 7.5) for x in (7.2, 11.2)]; tube(9.4, -1.5, ZG, 2.4, "room", 0, 0.4, 600, 6.5)
b.shelf("perm.leaf", X1 - 0.34, -2.3, X1, -0.3, G, 1.5, 0, OAKY, face=(-1, 0), seed=31)

# ---- North-east: four desks; south-east: the ranger's room; closets by the lobby.
for i, (x, y, t) in enumerate(((7.4, 6.2, 0.0), (11.6, 6.2, 0.0), (7.4, 8.2, math.pi), (11.6, 8.2, math.pi))): R.office(h, f"ne.{i}", x, y - 0.0, G, t, 0, i + 5, guest=False, cabinet=i in (1,))
R.flowerpot(prop(9.5, 8.7, G), 0.2, 0.9, 4); [tube(x, 6.9, ZG, 2.4, "room", 0, 0.4, 700, 7.5) for x in (7.4, 11.4)]; b.poster(5.29, 5.6, G, (1, 0), ("FLOAT DAY",), ("FIRST OF MAY",))
R.office(h, "se", 11.4, -5.4, G, math.pi / 2, 0, 12); b.shelf("se.books", 9.2, -8.3, 11.6, -7.96, G, 2.0, 0, OAKY, face=(0, 1), seed=43); tube(11.2, -5.4, ZG, 2.4, "room", 0, 0.4, 700, 7.5); R.coats(prop(8.79, -6.6, G, math.pi / 2), 1.4, 4, 6); tube(6.9, -5.4, ZG, 1.5, "hall", 1, 0.05, 520, 6)
b.cork(5.29, -6.0, G, (1, 0), 1.6, 1.0, 17); solid("ve.bench", 8.3, -5.6, G, 1.6, 0.4, 0.45, lambda q: (q.box((-0.8, -0.2, 0.39), (0.8, 0.2, 0.45), OAKY), [q.box((u - 0.03, -0.17, 0), (u + 0.03, 0.17, 0.39), IRON, "z- z+") for u in (-0.6, 0.6)]), math.pi / 2)
solid("wc.basin", -3.5, -4.72, G, 1.2, 0.56, 0.9, lambda q: (R.basin(q, 1, 1.2), R.mirror(R.sub(q, 0, 0.27, 0.5), 0.8, 0.9)), 0.0); solid("wc.t", -4.3, -7.7, G, 0.44, 0.66, 0.8, R.toilet, math.pi); solid("wc.wall", -3.6, -6.9, G, 0.06, 1.4, 1.9, lambda q: q.box((-0.02, -0.7, 0.15), (0.02, 0.7, 1.9), "paint#8f9a9a@0.2"), 0.0); globe(-3.8, -6.2, ZG, 0.35, 0.13, "room", 380, 5)
solid("cl.rack", 3.6, -8.0, G, 1.9, 0.5, 2.0, lambda q: R.rack(q, 1.9, 0.5, 2.0, 4, 13), math.pi, build="metalSheet"); globe(3.8, -6.2, ZG, 0.35, 0.13, "room", 380, 5); q = prop(4.7, -5.0, G); q.lathe([(0.14, 0), (0.18, 0.3), (0.16, 0.3), (0, 0.05)], "paint#a5823a@0.3", sides=9); q.beam((0.02, 0, 0.1), (0.3, 0.05, 1.5), 0.025, 0.025, OAKY)

# ---- Upstairs west: the drawing room, eight boards under long lamps.
def drafting(q, seed=1):
    q.sheet([(-0.75, -0.45, 0.8), (0.75, -0.45, 0.8), (0.75, 0.45, 1.08), (-0.75, 0.45, 1.08)], "paint#d9d3bf@0.1", (0, -0.3, 1)); q.beam((-0.75, -0.46, 0.8), (0.75, -0.46, 0.8), 0.04, 0.05, OAKY); [q.beam((u, -0.3, 0), (u, 0.0, 0.93), 0.05, 0.05, OAKY, up=(1, 0, 0)) for u in (-0.6, 0.6)]; [q.beam((u, 0.35, 0), (u, 0.0, 0.93), 0.05, 0.05, OAKY, up=(1, 0, 0)) for u in (-0.6, 0.6)]; q.beam((-0.6, 0.02, 0.4), (0.6, 0.02, 0.4), 0.04, 0.04, OAKY); r_ = Dice(seed); s = lambda u, v, o=0.004: (u, v, 0.94 + v * 0.311 + o)
    q.face([s(-0.5, -0.3), s(0.4, -0.3), s(0.4, 0.35), s(-0.5, 0.35)], PAPER, (0, -0.3, 1)); p = [(-0.45 + 0.1 * i, 0.12 * math.sin(i * 0.9 + seed)) for i in range(9)]
    for (a, v0), (c, v1) in zip(p, p[1:]): q.face([s(a, v0 - 0.012, 0.007), s(c, v1 - 0.012, 0.007), s(c, v1 + 0.012, 0.007), s(a, v0 + 0.012, 0.007)], RIVER[seed % 3], (0, -0.3, 1))
    q.beam(s(-0.72, -0.2, 0.015), s(0.72, -0.2, 0.015), 0.05, 0.012, "planks#b58d5a@0.1"); q.tube((0.68, 0.4, 1.08), (0.6, 0.3, 1.5), 0.012, DARK, 4); q.tube((0.6, 0.3, 1.5), (0.25, 0.05, 1.45), 0.012, DARK, 4); q.lathe([(0.08, 1.36), (0.05, 1.46), (0, 1.48)], "paint#3f5c66@0.3", (0.25, 0.05, 0), 8)
for i, (x, y) in enumerate([(x, y) for y in (-7.0, -4.4, -1.8, 0.6) for x in (-11.9, -8.4)]): solid(f"dr.{i}", x, y, U, 1.5, 0.9, 1.1, lambda q, i=i: drafting(q, i + 1), 0.0, 1); R.stool(prop(x + 0.1, y - 0.8, U), 0.72)
solid("dr.files", -6.0, -7.1, U, 1.3, 0.9, 0.98, lambda q: (flatfile(q), R.papers(q, 0, 0, 0.96, 4, 8, 0.8, 0.6)), -math.pi / 2, 1); [tube(x, y, ZU, 2.4, "draw", 0, 0.5, 760, 8, level=U) for x in (-11.4, -7.8) for y in (-6.2, -3.0, 0.4)]; b.clock(-5.29, -4.6, U, (-1, 0), 2.7); b.poster(-5.29, 0.9, U, (-1, 0), ("INK DRIES",), ("SLEEVES UP",))
# North-west: the gauges. Each pen writes one creek; the paper runs over the edge and piles up on the floor.
def gauge(q, k):
    q.box((-0.3, -0.18, 0), (0.3, 0.18, 0.82), "paint#4f6a70@0.25", "z-"); q.box((-0.3, -0.18, 0.82), (0.3, 0.18, 0.86), OAKY); q.box((-0.27, 0.02, 0.86), (0.27, 0.16, 1.35), "paint#3b4a50@0.25"); q.tube((-0.22, -0.06, 1.0), (0.22, -0.06, 1.0), 0.08, PAPER, 10); q.quad((-0.2, 0.015, 0.95), (0.2, 0.015, 0.95), (0.2, 0.015, 1.28), (-0.2, 0.015, 1.28), PAPER, (0, -1, 0))
    p = [(-0.19 + 0.038 * i, 1.1 + 0.07 * math.sin(i * (0.8 + k * 0.17) + k) + (0.09 if i == (k * 3) % 11 else 0)) for i in range(11)]
    for (a, z0), (c, z1) in zip(p, p[1:]): q.quad((a, 0.012, z0 - 0.004), (c, 0.012, z1 - 0.004), (c, 0.012, z1 + 0.005), (a, 0.012, z0 + 0.005), "paint#8f2a2a@0.05" if k % 3 == 0 else "paint#27485f@0.05", (0, -1, 0))
    q.sheet([(-0.2, -0.16, 0.95), (0.2, -0.16, 0.95), (0.2, -0.2, 0.05), (-0.2, -0.2, 0.05)], PAPER, (0, -1, 0)); [q.sheet([(-0.2, -0.2 - 0.12 * (i % 2), 0.02 + i * 0.03), (0.2, -0.2 - 0.12 * (i % 2), 0.02 + i * 0.03), (0.2, -0.32 + 0.12 * (i % 2), 0.05 + i * 0.03), (-0.2, -0.32 + 0.12 * (i % 2), 0.05 + i * 0.03)], PAPER, (0, 0, 1)) for i in range(2 + k % 4)]
    q.text(("BLANCO", "CYPRESS", "ONION", "PLUM", "SINK", "YORK", "HEAD", "MILL", "PURGATORY")[k], (0, 0.017, 1.3), 0.04, CREAMY, 0.002, fit=0.4)
for k in range(9): x = -12.7 + k * 0.72; solid(f"gauge.{k}", x, 8.8, U, 0.6, 0.36, 1.35, lambda q, k=k: gauge(q, k), 0.0, 1, build="metalSheet")
solid("gauge.table", -9.6, 5.4, U, 2.8, 1.1, 0.76, lambda q: (q.box((-1.4, -0.55, 0.71), (1.4, 0.55, 0.76), OAKY), R.legs(q, 2.8, 1.1, 0.71, 0.07, OAKY), [q.sheet([(-1.3 + k * 0.01, -0.35 + 0.35 * k, 0.765), (1.2, -0.35 + 0.35 * k, 0.765), (1.2, -0.08 + 0.35 * k, 0.765), (-1.3, -0.08 + 0.35 * k, 0.765)], PAPER, (0, 0, 1)) for k in range(2)], R.mug(q, 1.0, 0.4, 0.76)), 0.0, 1); [b.chair(x, y, U, t, seat="canvas#3f5c66@0.25") for x, y, t in ((-10.4, 4.5, math.pi), (-8.9, 4.45, math.pi), (-9.5, 6.4, 0.1))]
b.shelf("gauge.rolls", X0, 2.6, X0 + 0.36, 6.4, U, 2.2, 1, OAKY, face=(1, 0), seed=51); [tube(x, 5.6, ZU, 2.4, "draw", 0, 0.5, 760, 8, level=U) for x in (-11.4, -7.4)]; m = b.on(-9.8, 8.6, U); m.text("NINE CREEKS", (-9.8, Y1 - 0.01, U + 2.95), 0.2, "paint#4f5b5e@0.1", 0.01, right=(1, 0, 0), fit=2.6)

# ---- North: the long table; south: the director; east: three rooms.
solid("con.table", 0, 6.9, U, 5.6, 1.3, 0.76, lambda q: (q.box((-2.8, -0.65, 0.7), (2.8, 0.65, 0.76), "planks#6b4b30@0.1"), [q.box((u - 0.3, -0.35, 0), (u + 0.3, 0.35, 0.7), "planks#5b3d28@0.1", "z- z+") for u in (-1.8, 1.8)], q.lathe([(0.07, 0), (0.09, 0.14), (0.05, 0.22), (0.06, 0.25)], "glass#c4d3cc", (0.2, 0.1, 0.76), 9), [R.papers(q, u, -0.35, 0.76, 2, i) for i, u in enumerate((-2.0, -0.7, 1.2, 2.1))]), 0.0, 1)
[b.chair(x, y, U, t, seat="canvas#5a1f26@0.2") for i, x in enumerate((-2.2, -1.1, 0, 1.1, 2.2)) for y, t in ((5.9, math.pi + 0.1 * (i % 3 - 1)), (7.9, 0.1 * (i % 2)))]; R.board(prop(4.0, Y1 - 0.02, U), 1.8, 1.1, 0.95, False, ("LAKE - 71 PERCENT", "GATE 3 STICKS"), 5); [globe(x, 6.9, ZU, 0.8, 0.19, "room", 620, 7, level=U) for x in (-2.4, 0, 2.4)]; b.shelf("con.books", -5.1, 6.6, -4.76, 8.9, U, 1.0, 1, OAKY, face=(1, 0), seed=61)
R.office(h, "dir", 1.2, -6.6, U, math.pi, 1, 9, cloth="canvas#5a1f26@0.2", cabinet=False); R.sofa(prop(-3.3, -4.85, U), 1.9, "canvas#3f5c66@0.25"); R.low_table(prop(-3.3, -6.0, U), 1.0, 0.6); b.shelf("dir.books", 4.76, -8.2, 5.1, -4.6, U, 2.2, 1, OAKY, face=(-1, 0), seed=71); q = prop(-0.2, -6.4, U + 0.004); q.quad((-2.2, -1.3, 0), (2.2, -1.3, 0), (2.2, 1.3, 0), (-2.2, 1.3, 0), "carpet#4a5f66@0.2", (0, 0, 1)); q.quad((-2.0, -1.1, 0.003), (2.0, -1.1, 0.003), (2.0, 1.1, 0.003), (-2.0, 1.1, 0.003), "carpet#6f8a90@0.2", (0, 0, 1)); [globe(x, -6.4, ZU, 0.7, 0.18, "room", 600, 7, level=U) for x in (-2.6, 2.6)]
canoe(R.sub(prop(-1.2, -7.95, U), -2.3, 0.0, 0.62), 1.1, 0.24, 0.11, "planks#8a5a34@0.1") ; solid("dir.side", -3.5, -7.95, U, 1.5, 0.4, 0.62, lambda q: q.box((-0.75, -0.2, 0), (0.75, 0.2, 0.62), OAKY, "z-"), 0.0, 1)
for k, (y0, y1) in enumerate(((3.7, Y1), (-2.6, 3.5), (Y0, -2.8))):
    ym = (y0 + y1) / 2; R.office(h, f"up.{k}", 10.6, ym - 0.2, U, math.pi / 2, 1, k + 15); b.shelf(f"up.books{k}", 6.2, y0 + 0.05, 8.6, y0 + 0.4, U, 2.0, 1, OAKY, face=(0, 1), seed=k + 81); tube(7.6, ym, ZU, 2.4, "room", 1, 0.5, 700, 7.5, level=U); tube(11.4, ym, ZU, 2.4, "room", 1, 0.5, 700, 7.5, level=U); R.flowerpot(prop(13.0, y0 + 0.6, U), 0.18, 0.8, k + 2)
R.office(h, "up.extra", 7.0, 0.9, U, 0.0, 1, 21, guest=False, cabinet=False); solid("gal.case", -4.75, -0.6, U, 2.2, 0.4, 0.95, lambda q: (q.box((-1.1, -0.2, 0), (1.1, 0.2, 0.7), OAKY, "z-"), q.box((-1.1, -0.2, 0.7), (1.1, 0.2, 0.72), "paint#4f5b5e@0.15"), [q.lathe([(0.0, 0), (0.05 + 0.02 * (i % 3), 0.02), (0.04, 0.05), (0, 0.06)], ("fieldstone#8f8a7e@0.4", "fieldstone#a5906a@0.4", "fieldstone#6f6a64@0.4")[i % 3], (-0.95 + 0.21 * i, 0, 0.72), 7) for i in range(10)], q.quad((-1.1, -0.2, 0.95), (1.1, -0.2, 0.95), (1.1, 0.2, 0.95), (-1.1, 0.2, 0.95), "glass#c4d3cc", (0, 0, 1)), q.quad((-1.1, -0.2, 0.72), (1.1, -0.2, 0.72), (1.1, -0.2, 0.95), (-1.1, -0.2, 0.95), "glass#c4d3cc", (0, -1, 0))), math.pi / 2, 1); b.cork(5.11, -0.2, U, (-1, 0), 1.8, 1.1, 24); b.poster(-5.11, 3.3, U, (1, 0), ("THE SPRINGS",), ("NEVER DRY", "SINCE MEASURED"))

# Sheets on the walls: what the boards made last year.
for i, (x, y, z, face, w, hh) in enumerate(((X0, -5.9, U, (1, 0), 1.3, 0.9), (X0, -1.3, U, (1, 0), 1.3, 0.9), (-9.4, 2.21, U, (0, -1), 1.5, 1.0), (-7.4, 2.21, U, (0, -1), 1.1, 0.8), (-7.0, 2.39, U, (0, 1), 1.4, 0.9), (5.29, 6.9 + 0.8, U, (1, 0), 1.2, 0.9), (5.29, -1.6, U, (1, 0), 1.3, 0.9), (9.6, 3.51, U, (0, -1), 1.3, 0.9), (8.4, 3.69, U, (0, 1), 1.2, 0.8), (10.4, -2.61, U, (0, 1), 1.4, 0.9), (10.4, -2.79, U, (0, -1), 1.4, 0.9), (3.0, HS - 0.09, U, (0, -1), 1.3, 0.9), (-1.0 + 4.4, HS + 0.09, U, (0, 1), 1.3, 0.9), (-3.4, HS + 0.09, U, (0, 1), 1.3, 0.9), (2.2, 4.54, U, (0, 1), 1.3, 0.8), (-7.6, 3.19, G, (0, 1), 1.3, 0.9), (-10.2, 3.19, G, (0, 1), 1.3, 0.9), (10.6, -2.41, G, (0, 1), 1.3, 0.9), (13.49, -6.9, G, (-1, 0), 1.0, 0.8), (7.6, 4.59, G, (0, 1), 1.3, 0.9), (13.49, 7.9, G, (-1, 0), 1.0, 0.8))): chart(x, y, z, face, w, hh, i + 1)

# ---- With the army in the house the river maps are what they came for.
occ("war.table", 4.2, -1.5, G, 1.6, 0.9, 0.95, lambda q: (q.box((-0.8, -0.45, 0.76), (0.8, 0.45, 0.8), "planks#6b4e33@0.45"), R.legs(q, 1.6, 0.9, 0.76, 0.07, "planks#5b4128@0.45"), R.papers(q, 0, 0, 0.8, 3, 9, 0.9, 0.6), [q.lathe([(0.02, 0), (0.008, 0.02), (0.02, 0.08), (0, 0.1)], ("paint#8f2a2a@0.1", "paint#2b2826@0.1")[i % 2], (-0.5 + 0.17 * i, 0.12 * math.sin(i * 2), 0.81), 6) for i in range(7)], candles(R.sub(q, 0.65, 0.3, 0.8), 4)), math.pi / 2 + 0.08); lamp_light(4.2, -1.5, 1.6, "fires", 260, 5, "#ffb060")
[occ(f"bed.{i}", x, y, z, 0.9, 2.0, 0.25, lambda q, i=i: bedroll(q, ("canvas#6b5a45@0.4", "canvas#4f5a4a@0.4", "canvas#6a3a30@0.4")[i], seed=i + 4), t, storey=st) for i, (x, y, z, t, st) in enumerate(((-3.6, 3.3, G, math.pi / 2, 0), (-4.4, 2.6, U, 0.0, 1), (4.3, 1.9, U, -0.1, 1)))]
