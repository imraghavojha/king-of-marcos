"""The recital hall: raked floor, curved rows of folding seats, balcony, stage with the grand piano, choir risers and the organ."""
from base import *
import band

HALLCARPET, STAGEWOOD = "carpet#5b2b31@0.25", "woodFloor#b98a55@0.1"
rake = ramp(h, "hall.rake", -11.15, 11.15, 2.2, 17.0, G, PIT, 0, HALLCARPET)
b.tiled("hall.flat", [(-11.15, 17.0, 11.15, 19.2)], PIT, 0.4, "slab", 0, HALLCARPET)
b.tiled("hall.stage", [(-11.45, 19.2, 11.45, 31.5)], STAGE, 1.0, "woodFloor", 0, STAGEWOOD, step=3.8)
slope = (PIT - G) / 14.8
height = lambda y: G if y < 2.2 else PIT if y > 17 else G + slope * (y - 2.2)
for i in range(6):  # the front of the stage: walnut boards with a brass line and footlights
    x0, x1 = -11.15 + i * 22.3 / 6, -11.15 + (i + 1) * 22.3 / 6; m = b.on((x0 + x1) / 2, 19.6, STAGE); m.quad((x0, 19.19, PIT), (x1, 19.19, PIT), (x1, 19.19, STAGE), (x0, 19.19, STAGE), WALNUT, (0, -1, 0)); m.box((x0, 19.14, STAGE - 0.06), (x1, 19.3, STAGE + 0.012), WALNUT); m.box((x0, 19.17, STAGE - 0.14), (x1, 19.19, STAGE - 0.12), BRASS, "y+")
    for k in range(9): u = x0 + (k + 0.5) * (x1 - x0) / 9; m.box((u - 0.012, 19.16, PIT), (u + 0.012, 19.19, STAGE - 0.14), "planks#53341f@0.1", "y+ z-")
for o in (-1, 1): b.stairs(f"hall.up{o}", (10.0 * o, 17.72, PIT), (10.0 * o, 19.2, STAGE), 1.5, 0, STAGEWOOD, WALNUT, steps=6)

# Seats. Centre block of three pieces and a block at each side; the rows bend round the stage.
ROWS = 12
for r in range(ROWS):
    y0 = 4.1 + r * 1.1; R = (25.5 - y0) * 1.5
    for k, (x, n) in enumerate(((-8.75, 7), (-3.45, 6), (0.0, 6), (3.45, 6), (8.75, 7))):
        if r == 0 and k in (0, 4): continue
        y = y0 + x * x / (2 * R) * (0.85 if k in (0, 4) else 1); turn = math.atan(x / R); z = height(y); w = 3.42 if k in (1, 2, 3) else 3.9
        if k in (0, 4) and y > 16.4: continue  # room to walk to the steps of the stage
        p = b.solid(f"seats.{r}.{k}", x - w / 2, y - 0.17, x + w / 2, y + 0.17, z - 0.06, z + 0.92, 0, WALNUT, build="woodDoor", yaw=turn, fill=lambda m, a, c, e: band.seat_row(m, a, c, e, n, RED, r * 7 + k))
    if r % 2 == 0:
        for x in (-5.05, 5.05): m, zz = on_ramp(rake, x, y0 + x * x / 2 / R); level(kit, m).box((x - 0.03, y0 + x * x / 2 / R - 0.1, zz + 0.18), (x + 0.03, y0 + x * x / 2 / R + 0.02, zz + 0.24), "paint#ffdfa0@0!0.7")
        for x in (-6.5, 6.5): lamp_light(x * 0.92, y0, height(y0) + 0.35, "hall", 14, 2.2)

# Balcony: four steps on six columns, a walnut front.
rows_ = [(3.85, 5.0, U), (5.0, 6.15, U - 0.3), (6.15, 7.3, U - 0.6), (7.3, 8.5, U - 0.9)]
cols = []
for i, x in enumerate((-9.6, -5.05, -1.7, 1.7, 5.05, 9.6)):
    zz = height(7.0); p = kit.panel(f"hall.col{i}", "column", "steelColumn", (x, 7.0, (zz + U - 1.2) / 2), 0, 0, (0.2, U - 1.2 - zz + 0.1, 0.2), 0); m = p.mesh((x, 7.0, 0), True); m.tube((0, 0, zz - 0.05), (0, 0, U - 1.2), 0.1, "steel#a08a5a@0.1", 14, caps=False); m.lathe([(0.2, zz), (0.2, zz + 0.08), (0.11, zz + 0.12)], (0, 0, 0), WALNUT, 14); cols.append((x, p.name))
for k, (y0, y1, z) in enumerate(rows_):
    for i in range(6):
        a, c = -11.15 + i * 22.3 / 6, -11.15 + (i + 1) * 22.3 / 6; t = 0.42 if k < 3 else 0.3
        near = [n for x, n in cols if a - 2.2 < x < c + 2.2]; p = kit.slab(f"balcony.{k}.{i}", a, y0, c, y1, z, t, "slab", 2, HALLCARPET, "plaster#d9cfba@0.1", supports=",".join(near)); b.floors.append((a, y0, c, y1, z, p)); m = p.mesh((0, 0, 0), True); m.quad((a, y1, z - t), (c, y1, z - t), (c, y1, z), (a, y1, z), "plaster#d9cfba@0.1", (0, 1, 0))
        if k: m.quad((a, y0, z - t), (c, y0, z - t), (c, y0, z), (a, y0, z), "plaster#d9cfba@0.1", (0, -1, 0))
        if k < 3: m.box((a, y1 - 0.03, z - 0.02), (c, y1 + 0.005, z + 0.006), BRASS, "z- y-")
        if k == 3:
            q = kit.panel(f"balcony.front.{i}", "rail", "woodDoor", ((a + c) / 2, 8.46, z + 0.36), 0, 0, (c - a, 1.02, 0.12), 2, supports=p.name); g = q.mesh((0, 0, 0), True); g.box((a, 8.4, z - 0.42), (c, 8.5, z + 0.84), WALNUT); g.box((a, 8.34, z + 0.84), (c, 8.56, z + 0.9), OAKW)
            for j in range(8): u = a + (j + 0.5) * (c - a) / 8; g.box((u - 0.16, 8.5, z - 0.3), (u + 0.16, 8.525, z + 0.72), BIRCH if j % 2 else "planks#b08a58@0.08", "y-")
    if k in (1, 2):
        for i, (x, n) in enumerate(((-8.9, 7), (-3.9, 5), (0.3, 5), (8.9, 7))):
            if k == 1 and i in (1, 2): continue  # the sound desk stands here
            w = n * 0.555; b.solid(f"seatsb.{k}.{i}", x - w / 2, y0 + 0.12, x + w / 2, y0 + 0.44, z, z + 0.95, 2, WALNUT, fill=lambda m, a, c, e: band.seat_row(m, a, c, e, n, RED, k * 5 + i))
z = U - 0.3
def desk(p):
    p.box((-1.3, -0.4, 0.68), (1.3, 0.4, 0.74), WALNUT); [p.box((u, -0.36, 0), (u + 0.06, 0.36, 0.68), WALNUT, "z- z+") for u in (-1.2, 1.14)]; p.box((-1.2, 0.3, 0), (1.2, 0.36, 0.68), WALNUT)
    p.face([(-0.75, -0.3, 0.78), (0.75, -0.3, 0.78), (0.75, 0.3, 0.92), (-0.75, 0.3, 0.92)], "paint#2f3135@0.15", (0, -0.2, 1)); p.box((-0.75, 0.28, 0.74), (0.75, 0.32, 0.92), DARK); p.face([(-0.75, -0.3, 0.74), (0.75, -0.3, 0.74), (0.75, -0.3, 0.78), (-0.75, -0.3, 0.78)], DARK, (0, -1, 0))
    for i in range(22):
        u = -0.7 + i * 0.066; v = -0.22 + ((i * 7) % 5) * 0.03; zz = 0.78 + (v + 0.3) * 0.233; p.box((u - 0.012, v - 0.018, zz), (u + 0.012, v + 0.018, zz + 0.02), "paint#d8d4c8@0.1" if i % 8 else "paint#a8322a@0.1", "z-")
        for j in range(2): p.box((u - 0.01, 0.02 + j * 0.09, 0.857 + j * 0.014), (u + 0.01, 0.04 + j * 0.06, 0.875 + j * 0.014), ("paint#c9a24a@0.1", "paint#5f86a0@0.1", "paint#8fa06a@0.1", "paint#d8d4c8@0.1")[j], "z-")
    p.box((0.85, -0.05, 0.74), (1.2, 0.0, 1.1), DARK); p.quad((0.87, -0.055, 0.77), (1.18, -0.055, 0.77), (1.18, -0.055, 1.08), (0.87, -0.055, 1.08), "paint#4d6f7c@0!0.25", (0, -1, 0)); p.tube((-1.05, 0.2, 0.74), (-1.05, 0.1, 1.12), 0.012, DARK, 5); p.tube((-1.05, 0.1, 1.12), (-0.88, 0.0, 1.06), 0.03, BRASS, 7, 0.05)
solid("balcony.desk", -3.0, 5.62, z, 2.6, 0.8, 0.95, 2, desk); b.chair(-3.2, 5.2, z, math.pi, seat=DARK); lamp_light(-3.6, 5.7, z + 1.3, "hall", 60, 3)

# ---- Side walls: walnut below, birch folded above it, with light standing in the folds.
for side, o in (("w", -1), ("e", 1)):
    inner = 0.15 * o; sign = 1 if inner > 0 else -1; put = lambda s_, d, z_: (s_, inner + sign * d, z_)
    for i in range(39):  # wainscot, boards 0.76 m wide up to a rail that follows the floor
        s0 = 0.2 + i * 0.78; y = 0.3 + s0; level_ = STAGE if y > 18.9 else height(y); fall = slope * 0.78 if 2.2 < y < 16.6 else 0; top = level_ + 2.05; m = wallmesh(f"H{side}0", s0 + 0.39, 1)
        if 20.65 < y + 0.78 and y < 23.15: continue  # the stage door
        m.quad(put(s0, 0.02, level_ - 0.2), put(s0 + 0.76, 0.02, level_ - 0.2 + fall), put(s0 + 0.76, 0.02, top + fall), put(s0, 0.02, top), WALNUT, (0, sign, 0)); m.beam(put(s0, 0.03, top + 0.03), put(s0 + 0.78, 0.03, top + 0.03 + fall), 0.06, 0.06, OAKW)
    n = 18
    for i in range(n):  # folds
        s0, s1 = 1.0 + i * 1.62, 1.0 + (i + 0.78) * 1.62; s2 = 1.0 + (i + 1) * 1.62; lo = STAGE + 2.75 if i > 10 else height(0.3 + s0) + 2.55 if i > 4 else U + 0.9
        for tag, za, zb in (("0", lo, U - 0.3), ("2", max(lo, U - 0.3), T - 0.3), ("3", T - 0.3, 11.9 - 0.1 * i)):
            if zb - za < 0.1: continue
            m = wallmesh(f"H{side}{tag}", (s0 + s1) / 2 + (2.9 if tag != "0" else 0), (za + zb) / 2); k = 2.9 if tag != "0" else 0
            m.quad(put(s0 + k, 0.05, za), put(s1 + k, 0.44, za), put(s1 + k, 0.44, zb), put(s0 + k, 0.05, zb), BIRCH, (-0.3, sign, 0)); m.quad(put(s1 + k, 0.44, za), put(s2 + k, 0.05, za), put(s2 + k, 0.05, zb), put(s1 + k, 0.44, zb), "planks#a9814f@0.08", (0.8, sign, 0))
            if za == lo: m.face([put(s0 + k, 0.05, za), put(s1 + k, 0.44, za), put(s2 + k, 0.05, za)], OAKW, (0, 0, -1)); m.box(tuple(map(min, put(s2 + k - 0.05, 0.03, za + 0.2), put(s2 + k + 0.02, 0.06, zb))), tuple(map(max, put(s2 + k - 0.05, 0.03, za + 0.2), put(s2 + k + 0.02, 0.06, zb))), "paint#ffd9a0@0!0.5")
            if tag == "3": m.face([put(s0 + k, 0.05, zb), put(s1 + k, 0.44, zb), put(s2 + k, 0.05, zb)], OAKW, (0, 0, 1))
        if i in (1, 4, 7, 10, 14): lamp_light(o * 10.3, 0.3 + s2, 5.2, "hall", 420, 7)

for tag, z0, z1, floor in (("Hs0", G + 0.0, 4.0, 0), ("Hs2", U + 0.05, 8.0, 1), ("Hs3", T, 11.6, 2)):  # the back wall: upright slats
    for i in range(48):
        u = 0.2 + i * 0.465
        if abs(abs(u - 11.15) - 6.0) < 1.15 and floor < 2: continue
        m = wallmesh(tag, u, z0 + 2); y = 0.15; m.box((u - 0.07, y, z0), (u + 0.07, y + 0.05, z1), BIRCH if (i * 7) % 5 else OAKW, "y- z-")

# ---- Ceiling: hung shells of birch, a lighting bridge, and long quiet lamps between them.
for j, (y, z, pitch) in enumerate(((6.4, 10.9, 0.10), (10.6, 10.5, 0.14), (14.8, 10.1, 0.18), (19.0, 9.8, 0.24), (23.2, 9.6, 0.3))):
    for i, x in enumerate((-7.0, 0.0, 7.0)):
        m = b.above(x, y, 9); at = lambda u, v, d=0.0: (x + u, y + v, z + v * -pitch * (1 if j > 2 else -0.4) + 0.32 * (u / 3.2) ** 2 * (1 if i == 1 else 0.6) + (0.1 * u * (1 if i == 2 else -1 if i == 0 else 0)) * 0.6 + d)
        for d, n in ((0.0, -1),): m.grid([[at(-3.2 + 6.4 * a / 5, -1.6 + 3.2 * c, d) for a in range(6)] for c in (0, 1)], BIRCH if n < 0 else "planks#8a6a44@0.3", (0, 0, n))
        for v in (-1.6, 1.6): [m.quad(at(-3.2 + 6.4 * a / 5, v), at(-3.2 + 6.4 * (a + 1) / 5, v), at(-3.2 + 6.4 * (a + 1) / 5, v, 0.05), at(-3.2 + 6.4 * a / 5, v, 0.05), OAKW, (0, v, 0)) for a in range(5)]
        for u in (-2.6, 2.6): m.tube(at(u, 0, 0.05), (x + u, y, ROOF - 0.3), 0.012, STEEL, 4, caps=False)
def spot(m, x, y, z, aim): e = add((x, y, z), mul(aim, 0.34)); m.tube((x, y, z), e, 0.07, DARK, 6, 0.1); m.face([add(e, (0.085 * math.cos(math.pi * k / 3), 0, 0.085 * math.sin(math.pi * k / 3))) for k in range(6)], "paint#ffe9c4@0!1.2", aim); m.tube((x, y, z + 0.05), (x, y, z + 0.2), 0.012, DARK, 4)
for y, aimy in ((12.7, 0.75), (17.0, 0.6), (21.2, 0.15)):
    for i in range(6): x0 = -10.8 + i * 3.6; m = b.above(x0 + 1.8, y, 9); [m.tube((x0, y + d, 9.2 + e), (x0 + 3.6, y + d, 9.2 + e), 0.025, DARK, 3, caps=False) for d, e in ((-0.2, 0), (0.2, 0), (0, 0.32))]; [m.beam((x0 + k * 0.9, y - 0.2 if k % 2 else y + 0.2, 9.2), (x0 + (k + 1) * 0.9, y, 9.52), 0.02, 0.02, DARK, caps=False) for k in range(4)]; m.tube((x0 + 1.8, y, 9.5), (x0 + 1.8, y, ROOF - 0.3), 0.015, STEEL, 4, caps=False); [spot(m, x0 + k, y, 8.98, (0.12 * (-1) ** i, aimy * 0.8, -0.8)) for k in (0.7, 2.6)]
for x, y in ((-6, 22.0), (0, 21.0), (6, 22.0), (-4, 26.5), (4, 26.5)): lamp_light(x, y, 8.4, "stage", 2600, 13, "#ffe6c0")
for x in (-7, 0, 7):
    for y in (8.5, 12.7): lamp_light(x, y, 8.6, "hall", 1300, 12)
for x in (-7.5, 0, 7.5):
    q = b.above(x, 5.5, 2.0); q.lathe([(0.0, -0.05), (0.16, -0.05), (0.18, 0.0)], (x, 5.6, U - 0.72), "paint#fff0d2@0!0.6", 12); lamp_light(x, 5.6, U - 1.1, "hall", 520, 7)

# ---- The stage: risers, chairs and stands of a choir with chamber orchestra, the grand piano at the front.
for k, (y0, y1, z) in enumerate(((24.6, 25.75, STAGE + 0.28), (25.75, 26.9, STAGE + 0.56), (26.9, 31.1, STAGE + 0.84))):
    for i in range(4):
        a, c = -7.2 + i * 3.6, -7.2 + (i + 1) * 3.6; p = kit.slab(f"riser.{k}.{i}", a, y0, c, y1, z, z - STAGE, "woodFloor", 1, STAGEWOOD, None); b.floors.append((a, y0, c, y1, z, p)); m = p.mesh((0, 0, 0), True); m.quad((a, y0, z - 0.28), (c, y0, z - 0.28), (c, y0, z), (a, y0, z), WALNUT, (0, -1, 0)); m.box((a, y0, z - 0.02), (c, y0 + 0.04, z + 0.005), BRASS, "z-")
        for u, n in ((a, -1), (c, 1)):
            if i == (0 if n < 0 else 3): m.quad((u, y0, STAGE), (u, y1, STAGE), (u, y1, z), (u, y0, z), WALNUT, (n, 0, 0))
    if k < 2:
        for i in range(12):
            x = -6.6 + i * 1.2
            if (i * 5 + k * 3) % 11 != 4: b.chair(x, (y0 + y1) / 2 + 0.12, z, 0.0, seat="paint#23262b@0.2")
            if (i + k) % 3 == 0: band.music_stand(prop(x + 0.1, y0 + 0.22, z, math.pi), 1.15, 1)
solid("piano.grand", -0.7, 21.7, STAGE, 1.54, 2.76, 1.02, 1, band.grand, turn=-math.pi / 2); band.piano_bench(prop(-2.95, 21.7, STAGE, math.pi / 2)); band.music_stand(prop(1.9, 20.5, STAGE, math.pi - 0.3), 1.25, 2); band.viol(prop(2.75, 21.0, STAGE, 0.25, -0.18), pin=0.02); b.chair(2.6, 21.55, STAGE, 0.2, seat="paint#23262b@0.2")
for i, (x, y, r) in enumerate(((-5.4, 23.4, 0.36), (-6.35, 22.75, 0.33), (-7.1, 21.95, 0.30))): solid(f"timpani.{i}", x, y, STAGE, 2 * r, 2 * r, 0.84, 1, lambda p, r=r: band.kettledrum(p, r, i == 2), turn=i * 0.4)
band.microphone(prop(-9.3, 27.2, STAGE, 1.0), 1.9, 0.5); band.microphone(prop(9.2, 27.6, STAGE, -1.0), 1.9, 0.5)
solid("organ.console", 8.7, 24.2, STAGE, 1.9, 1.5, 1.3, 1, band.console, turn=0.5)

# ---- The organ: a walnut case, five fields of pipes, towers at the ends and in the middle.
z0, y = STAGE + 0.84, 30.85
for i in range(5):
    a, c = -7.0 + i * 2.8, -7.0 + (i + 1) * 2.8
    def base_(m, w, d, e, i=i):
        m.box((-w / 2, -d / 2, -e / 2), (w / 2, d / 2, e / 2), WALNUT, "z-"); m.box((-w / 2 - 0.02, -d / 2 - 0.06, e / 2 - 0.1), (w / 2 + 0.02, d / 2, e / 2 + 0.03), OAKW)
        for k in range(2):
            u0, u1 = -w / 2 + 0.12 + k * (w / 2 - 0.04), -w / 2 + 0.12 + k * (w / 2 - 0.04) + w / 2 - 0.2; m.quad((u0, -d / 2 - 0.004, -e / 2 + 0.2), (u1, -d / 2 - 0.004, -e / 2 + 0.2), (u1, -d / 2 - 0.004, e / 2 - 0.25), (u0, -d / 2 - 0.004, e / 2 - 0.25), "paint#2a1d15@0.2" if i % 2 else "planks#7d5232@0.08", (0, -1, 0))
            if i % 2: [m.box((u0 + 0.03 + j * 0.09, -d / 2 - 0.03, -e / 2 + 0.2), (u0 + 0.065 + j * 0.09, -d / 2, e / 2 - 0.25), WALNUT, "y+ z- z+") for j in range(int((u1 - u0) / 0.09))]
    b.solid(f"organ.base{i}", a, 30.3, c, 31.4, z0, z0 + 1.9, 2, WALNUT, fill=base_, kind="wall"); tower = i % 2 == 0; n = 7 if tower else 11; low = z0 + 1.9
    def pipes_(m, w, d, e, i=i, tower=tower, n=n):
        q = -e / 2
        for k in range(n):
            u = (k - (n - 1) / 2) / ((n - 1) / 2); r = (0.17 - 0.035 * abs(u)) if tower else 0.105 - 0.03 * abs(u + (0.4 if i == 1 else -0.4)); x = u * (w / 2 - 0.2)
            tall = (e - 0.5) * (1 - 0.13 * abs(u) ** 1.3) if tower else (e - 0.6) * (0.62 + 0.24 * (u * (-1 if i == 1 else 1)) ** 1) ; v = -0.12 - 0.32 * (1 - u * u) if tower else -0.05
            band.organ_pipe(m, x, v, q + (0.12 if tower else 0.12 + 0.1 * abs(u)), r, tall, foot=0.5 + 0.12 * abs(u) + (0.0 if tower else 0.25 * (1 - abs(u))))
        for k in range(n if not tower else 0): u = (k - (n - 1) / 2) / ((n - 1) / 2); band.organ_pipe(m, u * (w / 2 - 0.25), 0.22, q + 0.1, 0.07, e * 0.55, "steel#8f8a7c@0.15", 0.4)
        for o in (-1, 1): m.box((o * w / 2 - 0.05, -0.1, q), (o * w / 2 + 0.05, 0.45, q + e * (0.96 if tower else 0.9)), WALNUT, "z-")
        m.box((-w / 2, 0.42, q), (w / 2, 0.46, q + e * 0.92), "planks#4d3222@0.1", "z-"); zc = q + e * (0.42 if tower else 0.36); m.beam((-w / 2, -0.2 - (0.28 if tower else 0), zc), (w / 2, -0.2 - (0.28 if tower else 0), zc), 0.05, 0.09, WALNUT); m.box((-w / 2 - 0.05, -0.15, q + e * (0.96 if tower else 0.9)), (w / 2 + 0.05, 0.48, q + e * (0.99 if tower else 0.93)), OAKW)
    high = (6.6, 5.2, 7.6, 5.2, 6.6)[i]; b.solid(f"organ.pipes{i}", a, 30.4, c, 31.35, low, low + high, 3, WALNUT, build="metalSheet", fill=pipes_, kind="wall")
for x in (-9.3, 9.3):  # tall folded screens beside it
    m = b.on(x, 31, STAGE)
    for k in range(4): u0, u1 = x - 1.8 + k * 0.9, x - 0.9 + k * 0.9; d0, d1 = (0.12, 0.5) if k % 2 == 0 else (0.5, 0.12); m.quad((u0, 31.5 - d0, STAGE), (u1, 31.5 - d1, STAGE), (u1, 31.5 - d1, 8.2), (u0, 31.5 - d0, 8.2), BIRCH if k % 2 else "planks#b08a58@0.08", (0, -1, 0))
for x in (-6.0, 6.0): exit_sign(b, x, 0.9, U - 0.3); exit_sign(b, x, 4.3, T)
extinguisher(b, -8.4, 0.46, G, (0, 1)); extinguisher(b, 8.4, 0.46, G, (0, 1))
for x in (-2.2, 2.2):  # programmes on a table at the back wall
    solid(f"hall.programmes{x}", x, 0.72, G, 1.5, 0.45, 0.9, 1, lambda p: (p.box((-0.75, -0.22, 0.84), (0.75, 0.22, 0.9), OAKW), [p.box((u, v, 0), (u + 0.05, v + 0.05, 0.84), OAKW, "z- z+") for u in (-0.72, 0.67) for v in (-0.2, 0.15)], [p.box((-0.6 + i * 0.32, -0.12, 0.9), (-0.4 + i * 0.32, 0.14, 0.92 + 0.03 * ((i * 5) % 4)), PAPER if i % 2 else "paint#c9a86a@0.1", "z-") for i in range(4)]), turn=math.pi)
