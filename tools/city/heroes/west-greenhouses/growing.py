"""Everything alive: seedlings in December, the violet room, a trial left to dry, the warm house, wild rice, tomatoes, trees in pots.

What must be seen through the walls lies in the outer mesh; single seedlings and tags come only close by."""
from glass import *
from hill import small
import house1
import house2

GREENS = ("canvas#5f8a3c@0.2", "canvas#4d7a38@0.25", "canvas#6f9a48@0.2", "canvas#3f6a34@0.25")
DRY = ("canvas#6f9048@0.25", "canvas#8f9a52@0.3", "canvas#a99a5c@0.35", "canvas#a8874f@0.4", "canvas#8a6a40@0.45")
TOPS = ("canvas#577f3a@0.4", "canvas#6b8f45@0.4", "canvas#4a6e37@0.45", "canvas#7a8a4a@0.45")


def bench(name, F, u, v, z, w, d, fill, turn=0.0, h=0.8):
    """A greenhouse bench: pipe legs, a rim, wire mesh drawn as a pale sheet, and what stands on it."""
    p, m = thing(name, F, u, v, z, (w, d, h + 0.06), "metalSheet", turn); n = p.mesh(F(u, v, z), True); a, b = w / 2, d / 2
    for x in [-a + 0.25 + (w - 0.5) * k / max(1, round(w / 1.9)) for k in range(max(1, round(w / 1.9)) + 1)]:
        for y in (-b + 0.2, b - 0.2): m.box((x - 0.025, y - 0.025, 0), (x + 0.025, y + 0.025, h - 0.04), GALV, "z- z+")
        m.beam((x, -b + 0.2, 0.25), (x, b - 0.2, 0.25), 0.03, 0.03, GALV, caps=False)
    m.box((-a, -b, h - 0.05), (a, b, h), "steel#aeb4b3@0.35"); fill(m, n, a, b, h); return p


def trays(m, n, a, b, h, seed="t", bare=0.1):
    """Seed trays edge to edge: soil, a haze of green, and close by every seedling with its two leaves."""
    W, D = 0.3, 0.56; nx, ny = int((2 * a - 0.1) / (W + 0.03)), max(1, int((2 * b - 0.06) / (D + 0.03))); ox, oy = -nx * (W + 0.03) / 2, -ny * (D + 0.03) / 2
    for i in range(nx):
        for j in range(ny):
            k = roll(seed, i // 3, j); 
            if roll(seed, i, j, "gone") < bare: continue
            x, y = ox + i * (W + 0.03) + 0.01 * roll(i, j), oy + j * (D + 0.03); up = 0.0 if k < 0.2 else 0.02 + 0.07 * k; green = TOPS[int(k * 40) % 4]
            m.box((x, y, h), (x + W, y + D, h + 0.055), BLACKPOT, "z- z+"); m.quad((x, y, h + 0.05), (x + W, y, h + 0.05), (x + W, y + D, h + 0.05), (x, y + D, h + 0.05), SOIL if k < 0.45 else green, (0, 0, 1))
            if not up: continue
            leafy = GREENS[int(k * 40) % 4]
            for c in range(4):
                for r in range(7):
                    q = roll(seed, i, j, c, r)
                    if q < 0.08: continue
                    s = 0.016 + 0.017 * k + 0.01 * q; t = q * 6.28; px, py, pz = x + W * (c + 0.5) / 4, y + D * (r + 0.5) / 7, h + 0.055 + up * (0.7 + 0.5 * q); dx, dy = s * math.cos(t), s * math.sin(t)
                    n.face([(px, py, pz - 0.012), (px + dx - dy * 0.5, py + dy + dx * 0.5, pz + 0.008), (px + dx * 1.7, py + dy * 1.7, pz), (px + dx + dy * 0.5, py + dy - dx * 0.5, pz + 0.008)], leafy, (0, 0, 1)); n.face([(px, py, pz - 0.012), (px - dx - dy * 0.5, py - dy + dx * 0.5, pz + 0.008), (px - dx * 1.7, py - dy * 1.7, pz), (px - dx + dy * 0.5, py - dy - dx * 0.5, pz + 0.008)], leafy, (0, 0, 1))
            if roll(seed, i, j, "tag") < 0.3: n.box((x + 0.02, y + 0.02, h + 0.05), (x + 0.045, y + 0.023, h + 0.15), "paint#eeeade@0.1", "z-")


def pot(m, x, y, z, r, h, material=POT, sides=6):
    """A pot without what nobody sees: its side and the soil."""
    lo, hi = [[(x + q * math.cos(2 * math.pi * i / sides), y + q * math.sin(2 * math.pi * i / sides), zz) for i in range(sides)] for q, zz in ((r * 0.72, z), (r, z + h))]
    for i in range(sides): j = (i + 1) % sides; m.quad(lo[i], lo[j], hi[j], hi[i], material, (lo[i][0] + lo[j][0] - 2 * x, lo[i][1] + lo[j][1] - 2 * y, 0))
    m.face([(px, py, z + h - 0.01) for px, py, _ in hi], SOIL, (0, 0, 1))


def bush(m, x, y, z, high, wide, n, seed, tones, droop=0.3, leafw=0.09):
    """A stem's worth of leaves in a turning ladder."""
    for i in range(n):
        t = (i + 0.6) / n; a = i * 2.4 + 6.28 * roll(seed); e = 0.35 + 0.5 * roll(seed, i); l = wide * (1.1 - 0.55 * t) * (0.75 + 0.5 * roll(i, seed)); blade(m, (x, y, z + high * t * 0.8), (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)), l, leafw * (0.7 + 0.6 * l / max(wide, 0.01)), tones[(i + int(9 * roll(seed))) % len(tones)], droop)


def grid_pots(m, n, a, b, h, seed, step, r, ph, draw, tags=True, material=BLACKPOT):
    nx, ny = max(1, int((2 * a - 0.06) / step)), max(1, int((2 * b - 0.04) / step))
    for i in range(nx):
        for j in range(ny):
            x, y = (i - (nx - 1) / 2) * step, (j - (ny - 1) / 2) * step; pot(m, x, y, h, r, ph, material, 5); draw(x, y, h + ph * 0.86, i, j, nx, ny)
            if tags: n.box((x + r * 0.5, y - r * 0.5, h + ph * 0.7), (x + r * 0.5 + 0.02, y - r * 0.5 + 0.003, h + ph + 0.09), ("paint#eeeade@0.1", "paint#d9b64a@0.1", "paint#c8604a@0.1")[j % 3], "z-")


def spots(i):
    """The benches of one of House 1's four rooms: name, u, v, length, depth, turned."""
    o = ROOM1 * i; return (("n1", o + 3.85, 6.4, 5.0, 1.5), ("n2", o + 3.95, 8.68, 5.2, 1.3), ("s1", o + 2.32, 3.2, 3.6, 1.35), ("s2", o + 2.32, 0.98, 3.6, 1.15))


def house_one():
    z = F1
    for tag, u, v, w, d in spots(0): bench(f"g.a{tag}", H1, u, v, z, w, d, lambda m, n, a, b, h, tag=tag: trays(m, n, a, b, h, tag))
    bench("g.ax", H1, 6.62, 2.1, z, 3.2, 0.95, lambda m, n, a, b, h: trays(m, n, a, b, h, "x", 0.35), math.pi / 2)
    for tag, u, v, w, d in spots(1):  # leafy crops under violet bars
        bench(f"g.b{tag}", H1, u, v, z, w, d, lambda m, n, a, b, h, tag=tag: grid_pots(m, n, a, b, h, tag, 0.55, 0.14, 0.2, lambda x, y, zz, i, j, nx, ny: bush(m, x, y, zz, 0.42, 0.36, 6, f"{tag}{i}{j}", GREENS, leafw=0.13), material=WHITEPOT))
    def thirst(m, n, a, b, h, tag):
        def one(x, y, zz, i, j, nx, ny):
            t = min(4, int(5 * (i + 0.6 * roll(tag, i, j)) / nx)); high = 0.5 - 0.06 * t; bush(m, x, y, zz, high, 0.26 - 0.03 * t, 5, f"{tag}{i}{j}", (DRY[t], DRY[min(4, t + 1)]), 0.25 + 0.2 * t, 0.05)
        grid_pots(m, n, a, b, h, tag, 0.45, 0.12, 0.2, one)
        for j in range(3): y = -b + 0.2 + (2 * b - 0.4) * j / 2; n.tube((-a, y, h + 0.24), (a * 0.2, y, h + 0.23), 0.008, "paint#17181a@0.2", 4, caps=False)
    for tag, u, v, w, d in spots(2): bench(f"g.c{tag}", H1, u, v, z, w, d, lambda m, n, a, b, h, tag=tag: thirst(m, n, a, b, h, tag))
    warm(z)


def bed(name, F, u, v, z, w, d, h=0.42, low=None):
    p, m = thing(name, F, u, v, z, (w, d, h), "block"); a, b = w / 2, d / 2
    m.box((-a, -b, 0), (a, b, h), BLOCK, "z- z+"); m.box((-a, -b, h - 0.01), (a, b, h), "concrete#bdb6a6@0.4", "z- z+")
    for q in (((-a, -b), (a, -b + 0.15)), ((-a, b - 0.15), (a, b)), ((-a, -b + 0.15), (-a + 0.15, b - 0.15)), ((a - 0.15, -b + 0.15), (a, b - 0.15))): m.quad((q[0][0], q[0][1], h), (q[1][0], q[0][1], h), (q[1][0], q[1][1], h), (q[0][0], q[1][1], h), "concrete#bdb6a6@0.4", (0, 0, 1))
    return p, m


def warm(z):
    """The warm house: no benches but beds, bananas and palms up to the glass, a lily pond, a seat. One can hide here."""
    o = ROOM1 * 3; p, m = bed("g.dbed", H1, o + 3.6, 7.95, z, 6.6, 2.9); a, b = 3.3, 1.45; m.quad((-a + 0.15, -b + 0.15, 0.36), (a - 0.15, -b + 0.15, 0.36), (a - 0.15, b - 0.15, 0.36), (-a + 0.15, b - 0.15, 0.36), SOIL, (0, 0, 1))
    for k, (x, y, h) in enumerate(((-2.5, 0.4, 2.3), (-0.4, 0.75, 2.7), (1.9, 0.3, 2.1), (2.7, -0.6, 1.6))):  # bananas
        m.tube((x, y, 0.3), (x + 0.08, y, h * 0.62), 0.09, "canvas#7f8a4e@0.4", 7, 0.06, caps=False)
        for i in range(8): t = i * 0.785 + k; e = 0.5 + 0.55 * (i % 2); blade(m, (x + 0.08, y, h * 0.6), (math.cos(t) * math.cos(e), math.sin(t) * math.cos(e), math.sin(e)), (0.95 + 0.4 * (i % 3) / 2) * h / 2.4, 0.36, ("canvas#6c9a42@0.2", "canvas#5b8a3a@0.25", "canvas#a08a4a@0.35")[2 if i == 7 else i % 2], 0.42)
    for k in range(9): x, y = -2.9 + 0.72 * k, -0.95 + 0.35 * (k % 3); bush(m, x, y, 0.36, 0.5, 0.75, 8, f"fern{k}", ("canvas#4f7f3a@0.25", "canvas#5f8f44@0.2"), 0.45, 0.11)
    p, m = bed("g.dpond", H1, o + 2.3, 1.95, z, 3.5, 3.0, 0.5); a, b = 1.75, 1.5; m.quad((-a + 0.15, -b + 0.15, 0.42), (a - 0.15, -b + 0.15, 0.42), (a - 0.15, b - 0.15, 0.42), (-a + 0.15, b - 0.15, 0.42), "paint#1f3634@0", (0, 0, 1))
    for k in range(15):
        x, y, r = (roll("lx", k) - 0.5) * 2.7, (roll("ly", k) - 0.5) * 2.2, 0.14 + 0.16 * roll("lr", k); t = 6.28 * roll("lt", k); ring = [(x + r * math.cos(t + 0.25 + 5.78 * i / 8), y + r * math.sin(t + 0.25 + 5.78 * i / 8), 0.428 + 0.0015 * k) for i in range(9)]; m.face([(x, y, 0.428 + 0.0015 * k)] + ring, pick(("canvas#567d40@0.2", "canvas#6a8a4a@0.2", "canvas#7a5a48@0.3"), "lc", k), (0, 0, 1))
        if k in (2, 7, 11): [blade(m, (x, y, 0.45), (0.8 * math.cos(i * 1.26), 0.8 * math.sin(i * 1.26), 0.6), 0.14, 0.06, "paint#e8d6dc@0.1", 0) for i in range(5)]
    p, m = bed("g.dbed2", H1, o + 6.55, 1.9, z, 1.1, 3.1); m.quad((-0.4, -1.4, 0.36), (0.4, -1.4, 0.36), (0.4, 1.4, 0.36), (-0.4, 1.4, 0.36), SOIL, (0, 0, 1))
    for k in range(5): bush(m, 0.05 * (k % 2), -1.15 + 0.57 * k, 0.36, 1.1 + 0.5 * (k % 2), 0.6, 10, f"ph{k}", GREENS, 0.3, 0.16)
    for k, u in enumerate((o + 1.4, o + 3.2, o + 5.6)):  # baskets on chains
        m = house1.POSTS[6 + (k > 1)][1].mesh(H1(0, 0, 0)); y = 5.95; zz = 2.45 - 0.12 * k; m.tube((u, y, zz + 0.1), (u, y, 4.4), 0.007, GALV, 4, caps=False); m.lathe([(0.1, -0.06), (0.17, 0.1), (0, 0.08)], (u, y, zz), "canvas#6d5232@0.5", 7)
        for i in range(9): t = i * 0.7; blade(m, (u, y, zz + 0.1), (math.cos(t), math.sin(t), 0.25), 0.5 + 0.2 * (i % 2), 0.09, GREENS[i % 4], 1.0)


def raceway(name, F, u0, u1, v, z, wide=1.95):
    """A tank of moving river water with Texas wild rice: long leaves that all lie the way the water goes."""
    w = u1 - u0; h = 0.78; p, m = thing(name, F, (u0 + u1) / 2, v, z, (w, wide, h), "concrete"); n = p.mesh(F((u0 + u1) / 2, v, z), True); a, b = w / 2, wide / 2; skin = "paint#6f93a0@0.45"
    for x0, y0, x1, y1 in ((-a, -b, a, -b + 0.09), (-a, b - 0.09, a, b), (-a, -b + 0.09, -a + 0.09, b - 0.09), (a - 0.09, -b + 0.09, a, b - 0.09)): m.box((x0, y0, 0), (x1, y1, h), skin, "z-")
    m.quad((-a + 0.09, -b + 0.09, h - 0.14), (a - 0.09, -b + 0.09, h - 0.14), (a - 0.09, b - 0.09, h - 0.14), (-a + 0.09, b - 0.09, h - 0.14), "paint#20403c@0", (0, 0, 1))
    for i in range(round(w / 2)): x = -a + 0.5 + i * 2; m.box((x, -b - 0.03, 0), (x + 0.07, -b, h - 0.05), skin, "z- y+"); m.box((x, b, 0), (x + 0.07, b + 0.03, h - 0.05), skin, "z- y-")
    k = round(w * wide * 3.6)
    for i in range(k):
        q = lambda *s: roll(name, i, *s); x, y, l = -a + 0.25 + (w - 1.5) * q("x"), (wide - 0.4) * (q("y") - 0.5), 0.7 + 0.7 * q("l"); s = 0.03 + 0.02 * q("w"); wob = 0.12 * (q("b") - 0.5); zz = h - 0.137 + 0.00007 * i; x2, x3 = x + l * 0.5, min(x + l, a - 0.12); lo, hi = -b + 0.12, b - 0.12; c = lambda t: max(lo, min(hi, t))
        leafy = pick(("canvas#5f8f3a@0.15", "canvas#7aa648@0.15", "canvas#4a7a36@0.2"), name, i); m.face([(x, c(y), zz), (x2, c(y + wob - s), zz), (x3, c(y + wob * 0.4), zz), (x2, c(y + wob + s), zz)], leafy, (0, 0, 1))
    m.tube((-a + 0.2, -b + 0.3, h + 0.35), (-a + 0.2, -b + 0.3, h - 0.12), 0.045, WHITEPOT, 7); m.tube((-a + 0.2, -b + 0.3, h + 0.35), (-a - 0.12, -b + 0.3, h + 0.35), 0.045, WHITEPOT, 7); m.tube((-a - 0.12, -b + 0.3, 0.05), (-a - 0.12, -b + 0.3, h + 0.35), 0.045, WHITEPOT, 7)
    return p


def vines(name, F, u0, u1, v, z):
    """Tomatoes on strings above a trough: a green wall that hides people and stops nothing."""
    w = u1 - u0; high = 2.3; p, m = thing(name, F, (u0 + u1) / 2, v, z, (w, 0.36, high), "woodDoor", surface="wood", health=40); inner = p.mesh(F((u0 + u1) / 2, v, z), True); a = w / 2; m.box((-a, -0.17, 0), (a, 0.17, 0.3), WHITEPOT, "z-"); m.beam((-a, 0, high + 0.05), (a, 0, high + 0.05), 0.012, 0.012, GALV, caps=False); n = round(w / 0.62)
    for i in range(n):
        x = -a + (i + 0.5) * w / n; m.beam((x, 0, 0.28), (x + 0.06, 0, high), 0.02, 0.02, "canvas#6f7f46@0.3", caps=False)
        for j in range(10):
            q = roll(name, i, j); t = j * 2.4 + 6.28 * roll(i, name); zz = 0.55 + 1.7 * j / 9; blade(m, (x, 0, zz), (math.cos(t), 0.8 * math.sin(t), 0.25), 0.3 + 0.16 * q, 0.2, GREENS[(i + j) % 4] if j > 1 else DRY[2], 0.55)
        for j in range(3):
            q = roll(name, i, j, "f"); t = 6.28 * q; inner.lathe([(0, -0.045), (0.045, 0.0), (0, 0.04)], (x + 0.1 * math.cos(t), 0.17 * (1 if q > 0.5 else -1), 0.75 + 0.42 * j + 0.2 * q), ("paint#c23a26@0.05", "paint#c8702c@0.05", "paint#8d9a46@0.1")[(j + int(q * 2)) % 3], 5)
    return p


def house_two():
    z = F2
    for name, u0, u1, v in (("r0", 1.3, 13.6, 1.5), ("r1", 1.3, 13.6, 4.35), ("r2", 1.3, 4.6, 8.7), ("r3", 6.5, 13.6, 8.7), ("r4", 1.3, 4.6, 11.4), ("r5", 6.5, 13.6, 11.4)): raceway(f"g.{name}", H2, u0, u1, v, z)
    for name, u0, u1, v in (("v0", 16.0, 19.4, 1.1), ("v1", 21.4, 28.6, 1.1), ("v2", 16.0, 19.4, 2.95), ("v3", 21.4, 28.6, 2.95), ("v4", 16.0, 19.4, 4.8), ("v5", 21.4, 28.6, 4.8), ("v6", 16.0, 23.1, 8.25), ("v7", 25.1, 28.6, 8.25), ("v8", 16.0, 23.1, 10.05), ("v9", 25.1, 28.6, 10.05), ("va", 16.0, 23.1, 11.85), ("vb", 25.1, 28.6, 11.85)): vines(f"g.{name}", H2, u0, u1, v, z)


def nursery():
    """Under the shade cloth: young trees in black pots, some wrapped against the frost."""
    F = SHADE; k = 0
    for i in range(6):
        for j, v in enumerate((1.0, 2.1, 4.7)):
            u = 1.0 + 2.0 * i + (0.5 if j == 1 else 0); k += 1
            if (i, j) in ((1, 1), (3, 2), (4, 1), (2, 0), (5, 2)): continue
            x, y = F(u, v); g = land(x, y); h = 1.5 + 1.3 * roll("tree", k); p, m = planted(f"n.tree{k}", (x, y), g - 0.04, (0.5, 0.5, 0.5), "woodPost"); pot(m, 0, 0, 0, 0.25, 0.42, BLACKPOT, 8); m.tube((0, 0, 0.35), (0.05, 0, h), 0.028, "planks#6d5a45@0.5", 5, 0.012, caps=False)
            if k % 5 == 0: m.lathe([(0.12, 0.45), (0.36, 0.9), (0.3, h * 0.9), (0.0, h + 0.15)], (0, 0, 0), "canvas#dcdcd2@0.35", 7)  # frost cloth
            elif k % 3 == 0: [m.beam((0.03, 0, h * (0.45 + 0.09 * b)), (0.03 + 0.5 * math.cos(b * 2.4), 0.5 * math.sin(b * 2.4), h * (0.62 + 0.09 * b)), 0.014, 0.014, "planks#6d5a45@0.5", caps=False) for b in range(6)]  # bare for the winter
            else: bush(m, 0.03, 0, h * 0.35, h * 0.75, 0.62, 13, f"tr{k}", ("canvas#46603a@0.35", "canvas#3b5433@0.4", "canvas#56703f@0.35"), 0.2, 0.2)


def everything(): house_one(); house_two(); nursery()
