"""The three glasshouses and the potting walk that runs down beside them: seedlings, the warm house with its basin, the kitchen garden."""
from base import *
import shell  # noqa: F401

IRON = "paint#5d6b5a@0.35"
for i, (y0, y1, z) in enumerate(((N1 - 0.02, 19.5, G), (29.3, 30.0, G1), (40.3, 41.0, G2))): p = kit.slab(f"gh.top{i}", -3.75, y0, -2.25, y1, z, 0.2, "steelDeck", 0, GALV, None, edge=GALV); b.floors.append((-3.75, y0, -2.25, y1, z, p))
b.stairs("gh.s0", (-3.0, 20.7, G1), (-3.0, 19.5, G), 1.5, 0, GALV, steps=4, build="steelDeck", open_sides=(-1, 1)); b.stairs("gh.s1", (-3.0, 32.05, G2), (-3.0, 30.0, G1), 1.5, 0, GALV, steps=8, build="steelDeck", open_sides=(-1, 1)); b.stairs("gh.s2", (-3.0, 43.0, G3), (-3.0, 41.0, G2), 1.5, 0, GALV, steps=8, build="steelDeck", open_sides=(-1, 1))
grow = "#ff8fd2"

# ---- The seedling house. Magenta lamps over the benches; from the street at night it is the one pink window of the campus.
for i, x in enumerate((-10.4, -8.15, -5.9, -0.6, 1.65, 3.9)):
    for j, y in enumerate((21.25, 27.05)):
        solid(f"grow.{i}.{j}", x, y, G1, 3.3, 1.35, 0.95, lambda q, i=i, j=j: F.growbench(q, 3.3, 1.35, 0.8, "pots" if (i, j) in ((2, 1), (5, 0)) else "trays", i * 3 + j + 1), math.pi / 2, build="metalSheet")
        if (i + j) % 2 == 0:
            m = b.on(x, y, G1); z = G1 + 2.45; m.box((x - 0.12, y - 1.3, z), (x + 0.12, y + 1.3, z + 0.08), "steel#b9bcb6@0.2"); m.box((x - 0.09, y - 1.25, z - 0.02), (x + 0.09, y + 1.25, z), "paint#ff9ad8@0!1.0", "z+"); [m.tube((x, y + o, z + 0.08), (x, y + o, G1 + 3.25), 0.007, STEEL, 3, caps=False) for o in (-1.1, 1.1)]; lamp_light(x, y, z - 0.25, "grow", 620, 5.5, grow)
for y in (21.25, 27.05):  # the misting line and its nozzles
    m = b.on(0, y, G1); m.tube((-11.3, y, G1 + 2.75), (6.6, y, G1 + 2.75), 0.018, "paint#d8d9d0@0.2", 5); [m.tube((x, y, G1 + 2.75), (x, y, G1 + 2.62), 0.012, BRASS, 4) for x in (-10.4, -8.15, -5.9, -3.2, -0.6, 1.65, 3.9)]
m = b.on(6.4, 28.8, G1); [m.tube((6.9, 28.6 + o, G1), (6.9, 28.6 + o, G1 + 2.75), 0.02, "paint#8b4a35@0.3", 5, caps=False) for o in (0, 0.2)]
q = prop(6.4, 28.4, G1); q.ring((0, 0, 0.09), 0.26, 0.035, "paint#4d7a4e@0.3", sides=12, tube=4); q.ring((0.02, 0.0, 0.16), 0.24, 0.035, "paint#4d7a4e@0.3", sides=12, tube=4); solid("grow.sink", 5.9, 19.6, G1, 1.6, 0.65, 0.9, lambda q: (F.trough(q, 1.6, 0.6, 0.85), q.tube((0, 0.28, 0.85), (0, 0.28, 1.25), 0.016, STEEL, 5), q.tube((0, 0.28, 1.25), (0, 0.05, 1.2), 0.016, STEEL, 5)), 0.0, build="metalSheet")
def fan(x, z, y, turn=0):
    m = b.on(x, y, z); zz = z + 2.55; q = Prop(m, x, y, zz, turn); q.ring((0, 0, 0), 0.42, 0.04, IRON, (1, 0, 0), 14); [q.beam((0, 0.38 * math.cos(a), 0.38 * math.sin(a)), (0.05, 0.05 * math.cos(a + 0.5), 0.05 * math.sin(a + 0.5)), 0.16, 0.012, GALV, up=(1, 0.4, 0)) for a in (0.3, 1.87, 3.44, 5.0)]; q.tube((-0.1, 0, 0), (0.1, 0, 0), 0.07, DARK, 8)
fan(-11.3, G1, 24.2); fan(-7.1, G2, 35.0)

# ---- The warm house: a round basin under bananas, a bed of cacti in the dry corner, a seat to wait out a norther.
bx, by, br = 2.4, 37.6, 1.7
def basin_(m, w, d, e):
    q = Prop(m, 0, 0, -e / 2); q.lathe([(br, 0), (br, 0.44), (br + 0.05, 0.44), (br + 0.05, 0.52), (br - 0.22, 0.52), (br - 0.22, 0.36)], "block#b8b19c@0.45", sides=18); q.lathe([(0, 0.37), (br - 0.22, 0.37)], "paint#2f463f@0.05", sides=18); r = Dice(6)
    for i in range(9): a, l = r(0, 6.28), r(0.3, 1.2); c = (l * math.cos(a), l * math.sin(a), 0.385 + i * 0.001); k = r(0.13, 0.22); t = r(0, 6); q.face([(c[0] + k * math.cos(t + j * 0.8), c[1] + k * math.sin(t + j * 0.8), c[2]) for j in range(8)], r.pick(("paint#5d7a48@0.1", "paint#6f8a4c@0.1")), (0, 0, 1))
    for a, l in ((0.8, 0.5), (3.6, 0.8)): q.lathe([(0.02, 0.38), (0.09, 0.5), (0, 0.44)], "paint#ecdfe0@0.05", (l * math.cos(a), l * math.sin(a), 0), 8)
    q.tube((0, 0, 0.3), (0, 0, 0.75), 0.03, BRASS, 6)
b.solid("warm.basin", bx - 1.25, by - 1.25, bx + 1.25, by + 1.25, G2, G2 + 0.52, 0, "block#b8b19c@0.45", build="concrete", fill=basin_)
for i, (x, y, high, n) in enumerate(((5.5, 39.0, 3.0, 9), (-0.4, 39.2, 2.6, 8), (5.8, 36.6, 2.1, 8), (6.2, 30.8, 2.7, 8), (-0.5, 36.3, 1.8, 7))): solid(f"warm.palm{i}", x, y, G2, 0.6, 0.6, 1.2, lambda q, i=i, high=high, n=n: F.palm(q, high, n, i + 3, 0.5 if i % 2 == 0 else 0.3), 0.7 * i)
def cactus(q, i):
    r, u, v = 0.55 + 0.45 * ((i * 7) % 5) / 4, -3.2 + i * 0.53, 0.4 * math.sin(i * 2.2)
    if i % 3: q.lathe([(0.1 * r, 0.36), (0.2 * r, 0.5), (0.2 * r, 0.38 + 0.9 * r), (0, 0.4 + 1.05 * r)], ("paint#5b7552@0.25", "paint#6f8a68@0.25", "paint#4f6a4e@0.25")[i % 3], (u, v, 0), 7)
    else: F.rosette(R.sub(q, u, v, 0.37), 0.45 * r, 9, ("paint#7f9384@0.2", "paint#93a393@0.2"), i + 5, 0.9, 0.28)
def dry(q):
    for u0, v0, u1, v1 in ((-3.8, -0.95, 3.8, -0.75), (-3.8, 0.75, 3.8, 0.95), (-3.8, -0.75, -3.6, 0.75), (3.6, -0.75, 3.8, 0.75)): q.box((u0, v0, 0), (u1, v1, 0.45), "fieldstone#b0a58c@0.45", "z-")
    q.quad((-3.6, -0.75, 0.38), (3.6, -0.75, 0.38), (3.6, 0.75, 0.38), (-3.6, 0.75, 0.38), "gravelRoof#c0ad86@0.4", (0, 0, 1)); [cactus(q, i) for i in range(13)]
solid("warm.cacti", -5.95, 35.0, G2, 7.6, 1.9, 0.5, dry, math.pi / 2, build="concrete")
for i, (x, y) in enumerate(((1.6, 30.75), (4.1, 30.75))): solid(f"warm.pots{i}", x, y, G2, 2.2, 1.2, 0.95, lambda q, i=i: F.growbench(q, 2.2, 1.2, 0.8, "pots", i + 31), 0.0, build="metalSheet")
solid("warm.seat", -1.0, 33.1, G2, 1.7, 0.55, 0.85, lambda q: ([q.box((-0.85, -0.25 + i * 0.13, 0.42), (0.85, -0.15 + i * 0.13, 0.45), "planks#5f7a5a@0.35") for i in range(4)], [q.box((-0.85, 0.24, 0.52 + i * 0.12), (0.85, 0.27, 0.61 + i * 0.12), "planks#5f7a5a@0.35") for i in range(3)], [q.box((u - 0.03, -0.24, 0), (u + 0.03, 0.27, 0.42), DARK, "z- z+") for u in (-0.7, 0.7)]), 0.0)
for k, x in enumerate((0.6, 2.8, 5.0)):  # baskets on chains
    m = b.on(x, 34.1, G2); z = G2 + 2.3; q = Prop(m, x, 33.0, z); q.lathe([(0.08, -0.16), (0.2, 0.0), (0.19, 0.02), (0, -0.02)], "canvas#7a5a38@0.4", sides=8); [q.tube((0.18 * math.cos(a), 0.18 * math.sin(a), 0), (0, 0, 0.8), 0.006, STEEL, 3, caps=False) for a in (0, 2.1, 4.2)]; F.rosette(q, 0.42, 9, F.LEAF, k + 71, -0.2, 0.3)
m = b.on(3.0, 40.0, G2); m.text("PLEASE CLOSE THE DOOR", (-1.2, 40.32, G2 + 2.0), 0.09, "paint#5d5344@0.1", 0.003, right=(1, 0, 0), fit=1.6)

# ---- The kitchen garden: five beds, vines on strings, a tank.
for i, (x, y, w, d, crop, t) in enumerate(((3.6, 42.0, 5.4, 1.5, "cabbage", 0), (3.6, 44.1, 5.4, 1.2, "onion", 0), (3.8, 47.9, 5.0, 1.4, "lettuce", 0), (3.8, 49.9, 5.0, 1.2, "chard", 0), (-1.55, 47.6, 4.6, 0.9, "vine", 1), (-3.35, 47.6, 4.6, 0.9, "vine", 1))): solid(f"kitchen.bed{i}", x, y, G3, w, d, 0.45, lambda q, w=w, d=d, crop=crop, i=i: F.bed(q, w, d, 0.42, crop, i + 3), math.pi / 2 * t)
q = prop(-0.4, 43.6, G3); q.lathe([(0.12, 0), (0.13, 0.26), (0.05, 0.27)], "steel#8fa39a@0.3", sides=9); q.tube((0.12, 0, 0.05), (0.34, 0, 0.3), 0.018, "steel#8fa39a@0.3", 5); q.lathe([(0.02, 0), (0.05, 0.05)], "steel#8fa39a@0.3", (0.36, 0, 0.3), 7); q.ring((-0.08, 0, 0.26), 0.12, 0.012, "steel#8fa39a@0.3", (0, 1, 0), 9)
for x, y, z, c in ((-7.0, 24.2, G1, "glass"), (3.0, 24.2, G1, "glass"), (-2.0, 35.0, G2, "glass"), (4.6, 35.0, G2, "glass"), (0.4, 45.9, G3, "glass"), (4.6, 45.9, G3, "glass")):
    m = b.on(x, y, z); m.tube((x, y, z + 2.9), (x, y, z + 5.2), 0.008, STEEL, 3, caps=False); m.lathe([(0.26, 2.72), (0.2, 2.86), (0.05, 2.95)], (x, y, z), "paint#5d6b5a@0.2", 11); m.lathe([(0.0, 2.75), (0.2, 2.74)], (x, y, z), "paint#fff0d2@0!0.7", 9); lamp_light(x, y, z + 2.5, c, 520, 7.5, "#ffe2b0")

# ---- The potting walk: work happens on the level pieces, barrows rest on the slopes.
def pots_(q, n=5, seed=1):
    r = Dice(seed)
    for i in range(n):
        a = r(0.09, 0.14); u, v = -0.5 + i * 0.27, r(-0.08, 0.08)
        for k in range(int(r(2, 6))): q.lathe([(a * 0.72, 0), (a, a * 1.6), (a * 1.1, a * 1.6), (a * 1.1, a * 1.95)], "concrete#a8664a@0.35", (u, v, k * a * 0.55), 8)
def pottingbench(q, w=2.6, seed=1):
    q.box((-w / 2, -0.4, 0.84), (w / 2, 0.36, 0.9), "planks#8a6a44@0.45"); q.box((-w / 2, 0.36, 0.84), (w / 2, 0.4, 1.2), "planks#8a6a44@0.45"); R.legs(q, w, 0.76, 0.84, 0.08, "planks#75573a@0.4"); q.box((-w / 2 + 0.1, -0.32, 0.25), (w / 2 - 0.1, 0.32, 0.29), "planks#75573a@0.4"); q.lathe([(0.42, 0), (0.3, 0.1), (0.1, 0.2), (0, 0.22)], F.SOIL, (-0.55, 0, 0.9), 9); pots_(R.sub(q, 0.75, 0.1, 0.9), 3, seed); pots_(R.sub(q, 0.2, 0, 0.29), 6, seed + 3); q.beam((0.2, -0.2, 0.93), (0.42, -0.14, 0.93), 0.03, 0.03, WOOD); q.face([(0.42, -0.17, 0.92), (0.58, -0.13, 0.91), (0.58, -0.08, 0.91), (0.41, -0.1, 0.92)], STEEL, (0, 0, 1)); F.tray(R.sub(q, 0.1, -0.12, 0.9, 0.2), seed=seed, bare=1.0)
solid("walk.bench1", 11.6, 24.7, G1, 2.1, 0.8, 1.1, lambda q: pottingbench(q, 2.1, 4), -math.pi / 2); solid("walk.bench2", 11.6, 34.9, G2, 2.3, 0.8, 1.1, lambda q: pottingbench(q, 2.3, 9), -math.pi / 2)
F.barrow(prop(8.35, 34.1, G2, 0.6)); solid("walk.sacks", 8.3, 19.8, G, 1.0, 0.7, 0.6, lambda q: sacks(q, 7, "canvas#b1a07c@0.4", 5), 0.4); F.barrow(prop(9.2, 45.3, G3, 2.4), "paint#7a3d2c@0.4", F.HAY)
def toolrack(q, n=7):
    q.box((-1.1, -0.04, 1.35), (1.1, 0, 1.45), PINE, "y+"); r = Dice(9)
    for i in range(n):
        u = -0.95 + i * 0.32; q.beam((u, -0.1, 0.25 + 0.02 * (i % 3)), (u, -0.07, 1.6), 0.03, 0.03, WOOD, up=(0, 1, 0)); k = i % 4
        if k == 0: q.face([(u - 0.09, -0.12, 0.3), (u + 0.09, -0.12, 0.3), (u + 0.08, -0.12, 0.02), (u - 0.08, -0.12, 0.02)], "steel#7c7f7c@0.4", (0, -1, 0))
        elif k == 1: [q.beam((u + o, -0.12, 0.3), (u + o, -0.13, 0.0), 0.012, 0.012, "steel#7c7f7c@0.4", up=(0, 1, 0)) for o in (-0.09, -0.03, 0.03, 0.09)]; q.beam((u - 0.1, -0.12, 0.3), (u + 0.1, -0.12, 0.3), 0.02, 0.02, "steel#7c7f7c@0.4")
        elif k == 2: q.beam((u - 0.18, -0.12, 0.24), (u + 0.18, -0.12, 0.24), 0.03, 0.02, "steel#7c7f7c@0.4"); [q.beam((u - 0.16 + j * 0.064, -0.12, 0.24), (u - 0.16 + j * 0.064, -0.18, 0.15), 0.012, 0.012, "steel#7c7f7c@0.4") for j in range(6)]
        else: q.face([(u - 0.1, -0.12, 0.28), (u + 0.1, -0.12, 0.28), (u + 0.08, -0.2, 0.16), (u - 0.08, -0.2, 0.16)], "steel#7c7f7c@0.4", (0, -1, 0.4))
toolrack(prop(14.2, 45.03, G3, math.pi)); solid("walk.table", 14.6, 49.9, G3, 1.8, 0.7, 0.8, lambda q: (q.box((-0.9, -0.35, 0.74), (0.9, 0.35, 0.8), PINE), R.legs(q, 1.8, 0.7, 0.74, 0.06, WOOD), crate(R.sub(q, -0.45, 0, 0.8), 0.6, 0.4, 0.3, lid=False), [F.cabbage(R.sub(q, 0.25 + 0.28 * i, 0.05, 0.8), 0.16, i + 2) for i in range(2)]))
plaque(b, 7.55, 23.4, G1, (1, 0), "SEEDLINGS"); plaque(b, 7.55, 33.5, G2, (1, 0), "WARM HOUSE"); plaque(b, 7.55, 44.7, G3, (1, 0), "KITCHEN GARDEN", w=0.44); extinguisher(b, 12.35, 21.3, G, (-1, 0))
for y, z, top in ((20.0, G, 3.5), (24.8, G1, 3.5), (29.7, -0.9, 3.5), (34.9, G2, 2.15), (40.2, -2.2, 2.15), (47.6, G3, 0.7)): tube(9.9, y, top, 1.5, "walk", 0, 0.5, 620, 8)
tube(14.2, 47.6, 0.7, 1.5, "walk", 0, 0.5, 520, 6.5)

# ---- When the army holds it, this is their kitchen garden.
def basket(q, x, y, z, fill="paint#8aa05a@0.12"): q.lathe([(0.17, 0), (0.24, 0.22), (0.22, 0.22), (0, 0.17)], "canvas#a07c4c@0.4", (x, y, z), 9); [q.lathe([(0, 0), (0.06, 0.05), (0, 0.1)], fill, (x + 0.1 * math.cos(a), y + 0.1 * math.sin(a), z + 0.16), 6) for a in (0, 1.3, 2.6, 3.9, 5.1)]
occ("ky.table", 5.9, 45.9, G3, 1.2, 0.7, 0.8, lambda q: (q.box((-0.6, -0.35, 0.74), (0.6, 0.35, 0.8), "planks#6b4e33@0.45"), R.legs(q, 1.2, 0.7, 0.74, 0.07, "planks#5b4128@0.45"), basket(q, -0.3, 0, 0.8), basket(q, 0.25, 0.05, 0.8, "paint#a8402c@0.1"), q.beam((0.0, -0.22, 0.81), (0.28, -0.2, 0.81), 0.03, 0.012, STEEL)), math.pi / 2)
occ("ky.pot", 1.9, 45.4, G3, 0.8, 0.8, 0.9, lambda q: (q.lathe([(0.0, 0.3), (0.24, 0.34), (0.34, 0.52), (0.3, 0.78), (0.34, 0.8)], "paint#262422@0.5", sides=11), [q.tube((0.36 * math.cos(a), 0.36 * math.sin(a), 0), (0.24 * math.cos(a), 0.24 * math.sin(a), 0.42), 0.02, DARK, 5) for a in (0.5, 2.6, 4.7)], q.lathe([(0, 0.7), (0.29, 0.7)], "paint#8a6a34@0.1", sides=11), [q.beam((0.3 * math.cos(a), 0.3 * math.sin(a), 0.04), (-0.05 * math.cos(a), -0.05 * math.sin(a), 0.12), 0.07, 0.07, "planks#3a2a1e@0.7") for a in (0.2, 1.4, 2.7, 4.0, 5.2)], q.lathe([(0.1, 0.05), (0.05, 0.2), (0, 0.3)], "paint#ffae4a@0!2.2", sides=6)), build="steelColumn")
occ("ky.line", 0.2, 43.7, G3, 0.1, 0.1, 2.3, lambda q: (q.beam((0, 0, 0), (0, 0, 2.3), 0.07, 0.07, "planks#6b4e33@0.45", up=(0, 1, 0)), q.tube((0, 0, 2.2), (0, 4.6, 2.2), 0.008, "canvas#a08a5f@0.3", 3, caps=False), [F.rosette(R.sub(q, 0, 0.5 + i * 0.55, 2.18, 0, math.pi), 0.3, 6, ("paint#6f7f4a@0.2", "paint#7f7a44@0.2", "paint#6a4a55@0.2"), i + 80, 1.6, 0.4) for i in range(7)]), build="woodPost", kind="column")
[occ(f"ky.barrel{i}", x, y, z, 0.6, 0.6, 0.9, lambda q: barrel(q)) for i, (x, y, z) in enumerate(((6.9, 25.9 + 0.7, G1), (6.7, 33.6, G2)))]
