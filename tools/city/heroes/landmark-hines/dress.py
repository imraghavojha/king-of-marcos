# The lowest and the street floor: furniture, lamps, the mural. Runs inside model.py after rooms.py.
STEEL_, INKY, CONC = "steel#b4b9ba@0.1", "paint#2b2a28@0.05", "concrete#bdb6a6@0.15"
TWEED, OCHRE, OLIVE, RUST, SLATE = "canvas#8a7a5c@0.15", "canvas#c98f2e@0.1", "canvas#6d7340@0.1", "canvas#a8512e@0.1", "canvas#46586b@0.1"
def ribs(x0, x1, y0, y1, k, step=1.75, deep=0.42, mat=WAFFLE):
    """Concrete ribs under the ceiling, across a room."""
    n = max(1, round((x1 - x0) / step)); cuts = max(1, math.ceil((y1 - y0) / 5.3))
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n
        for j in range(cuts): a, c = y0 + (y1 - y0) * j / cuts, y0 + (y1 - y0) * (j + 1) / cuts; b.above(x, (a + c) / 2, LV[k] + 1).box((x - 0.09, a, CEILZ(k) - deep), (x + 0.09, c, CEILZ(k)), mat, "z+ y- y+")
def lampx(x0, x1, y, k, circuit, candela=900, radius=9, hang=0.75): light(x0, x1, y, k, circuit, candela, radius, hang=hang)
def tablet(F, u, v, k, turn=0.0, shell="planks#a8743f@0.1"):
    """The writing chair of an old classroom: bent wood on steel, a board for the right arm. It looks toward -v."""
    G = lab.Frame(*F(u, v), F.angle + turn); z = LV[k]; m = b.on(*G(0, 0), z); G.box(m, (-0.21, -0.2, z + 0.43), (0.21, 0.2, z + 0.46), shell); m.face([G(-0.2, 0.2, z + 0.52), G(0.2, 0.2, z + 0.52), G(0.18, 0.28, z + 0.88), G(-0.18, 0.28, z + 0.88)], shell, G.way(0, -1, 0.2)); m.face([G(-0.2, 0.21, z + 0.52), G(0.2, 0.21, z + 0.52), G(0.18, 0.29, z + 0.88), G(-0.18, 0.29, z + 0.88)], shell, G.way(0, 1, -0.2))
    G.box(m, (-0.36, -0.42, z + 0.68), (-0.12, 0.02, z + 0.7), shell); m.beam(G(-0.24, 0.1, z + 0.45), G(-0.24, -0.1, z + 0.68), 0.025, 0.025, STEEL_, caps=False); [m.beam(G(sx * 0.18, sy * 0.18, z + 0.43), G(sx * 0.2, sy * 0.24, z), 0.025, 0.025, STEEL_, caps=False) for sx in (-1, 1) for sy in (-1, 1)]
def board(F, u0, u1, v, k, out, words=(), color="slate#2f4a3c@0.1"):
    """A green chalkboard in a wooden frame, with what the last lecture left on it."""
    m = on(F, (u0 + u1) / 2, v + 0.4 * out, k); z = LV[k]; q = lambda a, c, lo, hi, d, mat: m.face([F(a, v + d * out, z + lo), F(c, v + d * out, z + lo), F(c, v + d * out, z + hi), F(a, v + d * out, z + hi)], mat, F.way(0, out)); q(u0 - 0.07, u1 + 0.07, 0.88, 2.27, 0.02, WALNUT); q(u0, u1, 0.95, 2.2, 0.026, color); F.box(m, (u0, min(v, v + 0.1 * out), z + 0.85), (u1, max(v, v + 0.1 * out), z + 0.89), WALNUT); F.box(m, (u0 + 0.3, min(v + 0.03 * out, v + 0.09 * out), z + 0.89), (u0 + 0.48, max(v + 0.03 * out, v + 0.09 * out), z + 0.93), "canvas#3a3a36@0.2")
    for i, w in enumerate(words): m.text(w, F((u0 + u1) / 2, v + 0.028 * out, z + 1.9 - i * 0.3), 0.17, "paint#e8e4d4@0.05", 0.002, right=F.way(-out, 0), fit=(u1 - u0) * 0.85)
def lectern(name, x, y, k, turn=0.0): m = fix(f"lectern.{name}", x, y, k, 0.62, 0.5, 1.15, turn, "woodDoor"); m.box((-0.3, -0.2, 0), (0.3, 0.2, 1.0), WALNUT, "z- z+"); m.quad((-0.31, -0.25, 1.0), (0.31, -0.25, 1.0), (0.31, 0.25, 1.15), (-0.31, 0.25, 1.15), "planks#8a5c38@0.08", (0, -0.3, 1)); m.box((-0.31, 0.2, 0.95), (0.31, 0.25, 1.15), WALNUT); m.quad((-0.2, -0.15, 1.05), (0.2, -0.15, 1.05), (0.2, 0.15, 1.135), (-0.2, 0.15, 1.135), PAPER, (0, -0.3, 1))
def pcrow(x0, x1, y, k, turn=0.0, seed=0, lit=2):
    """A row of computers on a long table; the sitters face +y before `turn`."""
    n = max(1, round((x1 - x0) / 1.05)); w = (x1 - x0) / n; z = LV[k]; p = kit.panel(f"pc.{k}.{x0:.0f}.{y:.1f}", "parapet", "woodDoor", ((x0 + x1) / 2, y, z + 0.37), 0, 0, (x1 - x0, 0.74, 0.7), k); m = p.mesh((0, 0, 0), True); m.box((x0, y - 0.35, z + 0.7), (x1, y + 0.35, z + 0.74), "planks#c8b48c@0.08"); m.box((x0 + 0.05, y - 0.02, z + 0.2), (x1 - 0.05, y + 0.02, z + 0.7), "paint#6b6a62@0.1", "z+"); [m.box((x - 0.03, y - 0.32, z), (x + 0.03, y + 0.32, z + 0.7), "paint#3a3a36@0.1", "z- z+") for x in (x0 + 0.05, x1 - 0.05)]; o = -1 if abs(turn) < 1 else 1; r_ = random.Random(seed)
    for i in range(n):
        x = x0 + w * (i + 0.5); G = G_(x, y, turn); lab.monitor(G, m, 0, 0.12, z + 0.74, 0, 0.5, i % 5 == lit); G.box(m, (-0.2, -0.24, z + 0.74), (0.2, -0.1, z + 0.76), "paint#23252a@0.1", "z-"); chair(G, m, r_.uniform(-0.1, 0.1), -0.75, z, math.pi + r_.uniform(-0.5, 0.5), "paint#3a4a5c@0.1", SLATE)
def studytable(x, y, k, turn=0.0, w=2.2, seats=2, lampy=True, seed=0):
    m = b.on(x, y, LV[k]); G = G_(x, y, turn); z = LV[k]; tables(G, m, 0, 0, z, w, 1.0, 0.74, "planks#8a5c38@0.08"); r_ = random.Random(seed); [chair(G, m, -w / 2 + w * (i + 0.5) / seats, o * 0.82, z, (0 if o > 0 else math.pi) + r_.uniform(-0.3, 0.3), "planks#a8743f@0.1", (OCHRE, OLIVE, RUST)[(i + seed) % 3]) for i in range(seats) for o in (-1, 1)]
    if lampy: c = G(0, 0); m.lathe([(0.09, 0), (0.09, 0.02), (0.012, 0.03), (0.012, 0.34)], (*c, z + 0.74), "paint#a8873c@0.1", 8); G.box(m, (-0.2, -0.07, z + 1.08), (0.2, 0.07, z + 1.16), "paint#2f6a4a@0!0.25"); G.box(m, (-0.18, -0.05, z + 1.07), (0.18, 0.05, z + 1.08), "paint#fff1c8@0!0.9", "z+")
    for i in range(3): a = r_.uniform(-w / 2 + 0.2, w / 2 - 0.4); e = r_.uniform(-0.35, 0.1); G.box(m, (a, e, z + 0.74), (a + 0.26, e + 0.2, z + 0.78 + 0.03 * (i % 2)), BOOKS[(i + seed) % 8], "z-")
def vitrine(name, x, y, k, w, turn=0.0, stuff_=None):
    m = fix(f"vitrine.{name}", x, y, k, w, 0.45, 2.1, turn, "glass"); m.box((-w / 2, -0.22, 0), (w / 2, 0.22, 0.75), WALNUT, "z-"); m.box((-w / 2, -0.22, 2.0), (w / 2, 0.22, 2.1), WALNUT); m.box((-w / 2, 0.19, 0.75), (w / 2, 0.22, 2.0), "canvas#d8cdb0@0.05", "z- z+"); [m.box((sx * w / 2 - (0.03 if sx > 0 else 0), -0.22, 0.75), (sx * w / 2 + (0.03 if sx < 0 else 0), 0.19, 2.0), BRONZE, "z- z+") for sx in (-1, 1)]; m.box((-w / 2 + 0.03, -0.2, 1.96), (w / 2 - 0.03, 0.1, 2.0), "paint#fff1d8@0!0.7", "z+"); stuff_ and stuff_(m, w); return m
def cone(m, x, y, z, r, hh, mat, n=9): m.lathe([(r, 0), (0, hh)], (x, y, z), mat, n)

# ---- The mural: ten metres wide, two storeys high, over the terrazzo stair. A hill with a red roofed tower, a river, a book whose pages fly off.
MX0, MX1, MY, MZ0, MZ1 = 5.62, 15.32, -4.5, S_ + 0.14, CEILZ(2) - 0.25
def mural():
    lowm, upm = b.on(10.4, -4.8, S_), b.on(16.2, -4.9, U); c0 = (MX0 + MX1) / 2; TILE = lambda c: f"paint#{c}@0.12"
    def q(pts, col, d, m=None): (m or upm).face([(x, MY - d, z) for x, z in pts], TILE(col), (0, -1, 0))
    q([(MX0, MZ0), (MX1, MZ0), (MX1, MZ1), (MX0, MZ1)], "e3b65a", 0.0); sx, sz = 8.3, 9.0
    for i in range(18): a, w = i * math.tau / 18, 0.09; pts = [(sx + 1.35 * math.cos(a - w), sz + 1.35 * math.sin(a - w)), (sx + 6 * math.cos(a - w), sz + 6 * math.sin(a - w)), (sx + 6 * math.cos(a + w), sz + 6 * math.sin(a + w)), (sx + 1.35 * math.cos(a + w), sz + 1.35 * math.sin(a + w))]; pts = clip(pts, MX0, MZ0 + 3.2, MX1, MZ1); len(pts) > 2 and q(pts, "efcf86", 0.006)
    for r, c, d in ((1.35, "e58a3a", 0.012), (1.05, "d9632f", 0.016), (0.7, "f3d58a", 0.02)): q([(sx + r * math.cos(i * math.tau / 24), sz + r * math.sin(i * math.tau / 24)) for i in range(24)], c, d)
    ridge = lambda pts, c, d: q([(MX0, MZ0), *[(MX0 + (MX1 - MX0) * a, e) for a, e in pts], (MX1, MZ0)][::-1], c, d)
    for i in range(6): a, c = MX0 + (MX1 - MX0) * i / 6, MX0 + (MX1 - MX0) * (i + 1) / 6; h_ = lambda x, p, f, base: base + p * math.sin((x - MX0) * f + 0.6)
    def hills(base, amp, freq, ph, col, d, n=14):
        X = [MX0 + (MX1 - MX0) * i / n for i in range(n + 1)]; Z = [base + amp * math.sin((x - MX0) * freq + ph) for x in X]; [q([(X[i], MZ0), (X[i + 1], MZ0), (X[i + 1], Z[i + 1]), (X[i], Z[i])], col, d) for i in range(n)]
    hills(7.3, 0.55, 0.75, 0.4, "a9a24c", 0.024); hills(6.5, 0.6, 0.62, 2.2, "6f7f45", 0.028); hills(5.5, 0.5, 0.8, 4.1, "3f6a55", 0.032)
    T0 = 12.6  # the hall on the hill: three towers with cone roofs
    for dx, w, z1, r1 in ((-1.35, 0.42, 8.3, 9.3), (0, 0.6, 9.0, 10.4), (1.35, 0.42, 8.3, 9.3)): q([(T0 + dx - w, 6.6), (T0 + dx + w, 6.6), (T0 + dx + w, z1), (T0 + dx - w, z1)], "ecdcb4", 0.044); q([(T0 + dx - w - 0.12, z1), (T0 + dx + w + 0.12, z1), (T0 + dx, r1)], "a8372a", 0.048); [q([(T0 + dx - 0.1, z0), (T0 + dx + 0.1, z0), (T0 + dx + 0.1, z0 + 0.5), (T0 + dx, z0 + 0.62), (T0 + dx - 0.1, z0 + 0.5)], "4a3a2c", 0.05) for z0 in (6.95, 7.6)]
    q([(T0 - 1.8, 6.5), (T0 + 1.8, 6.5), (T0 + 1.8, 7.7), (T0 - 1.8, 7.7)], "d9c48f", 0.038); q([(T0 - 1.95, 7.7), (T0 + 1.95, 7.7), (T0 + 1.5, 8.2), (T0 - 1.5, 8.2)], "b8452f", 0.04)
    RV = [(7.4, 6.2, 0.2), (7.9, 5.6, 0.34), (7.2, 5.0, 0.5), (8.2, 4.3, 0.75), (9.6, 3.7, 0.95), (9.0, 3.0, 1.25), (10.2, MZ0, 1.6)]
    for (x0, z0, w0), (x1, z1, w1) in zip(RV, RV[1:]): q([(x0 - w0, z0), (x1 - w1, z1), (x1 + w1, z1), (x0 + w0, z0)], "3f8fa0", 0.052); q([(x0 - w0 * 0.3, z0), (x1 - w1 * 0.45, z1), (x1 - w1 * 0.2, z1), (x0 - w0 * 0.05, z0)], "8fc4c4", 0.056)
    for x, z, hh in ((6.1, 4.9, 2.6), (6.75, 4.6, 2.0), (10.6, 5.1, 2.2), (14.7, 4.7, 2.9), (15.0, 4.4, 1.8), (11.15, 4.9, 1.5)): q([(x - 0.05, z), (x + 0.05, z), (x + 0.05, z + 0.6), (x - 0.05, z + 0.6)], "5a3a24", 0.058); [q([(x - 0.42 + j * 0.09, z + 0.35 + j * hh * 0.24), (x + 0.42 - j * 0.09, z + 0.35 + j * hh * 0.24), (x, z + 0.35 + hh * (0.45 + j * 0.24))], ("24523f", "2f6a4a", "3f7f55")[j], 0.06 + j * 0.003) for j in range(3)]
    for i, (x, z, r) in enumerate(((6.3, 8.4, 0.34), (7.0, 9.7, 0.42), (9.6, 10.0, 0.3), (10.4, 9.3, 0.38), (6.6, 7.6, 0.26), (10.9, 10.3, 0.24), (9.0, 7.6, 0.3))): q([(x, z), (x - r, z + r * 0.62), (x - r * 0.25, z + r * 0.2)], "f4ecd4", 0.062); q([(x, z), (x + r * 0.25, z + r * 0.2), (x + r, z + r * 0.75)], "f4ecd4", 0.062)  # pages that became birds
    q([(12.4, 4.0), (13.4, 3.6), (13.4, 5.0), (12.4, 5.35)], "f4ecd4", 0.064); q([(13.4, 3.6), (14.4, 4.0), (14.4, 5.35), (13.4, 5.0)], "e4d6ae", 0.064); [q([(12.55 + 0.05 * (i % 2), 4.95 - i * 0.2), (13.2, 4.72 - i * 0.2), (13.2, 4.78 - i * 0.2), (12.55 + 0.05 * (i % 2), 5.01 - i * 0.2)], "4a3a2c", 0.067) for i in range(4)]; q([(12.3, 3.86), (13.4, 3.44), (14.5, 3.86), (14.5, 4.0), (13.4, 3.6), (12.3, 4.0)], "a8372a", 0.063)
    for x0, z0, x1, z1 in ((MX0 - 0.1, MZ0 - 0.06, MX0, MZ1 + 0.1), (MX1, MZ0 - 0.06, MX1 + 0.1, MZ1 + 0.1)): (upm if True else lowm).box((x0, MY - 0.07, z0), (x1, MY + 0.02, z1), BRONZE, "y+")
    upm.box((MX0, MY - 0.07, MZ1), (MX1, MY + 0.02, MZ1 + 0.1), BRONZE, "y+"); m = b.on(5.9, -5.0, S_); m.box((5.66, MY - 0.09, 3.35), (6.3, MY - 0.06, 3.7), "paint#b8903f@0.1", "y+"); m.text("THE HILL READS", (5.98, MY - 0.09, 3.56), 0.07, INKY, 0.002, fit=0.56); m.text("1967", (5.98, MY - 0.09, 3.42), 0.07, INKY, 0.002, fit=0.3)
def clip(pts, x0, z0, x1, z1):
    """A polygon cut to a rectangle."""
    for ax, lim, s_ in ((0, x0, 1), (0, x1, -1), (1, z0, 1), (1, z1, -1)):
        out = []
        for p, c in zip(pts, pts[1:] + pts[:1]):
            dp, dc = (p[ax] - lim) * s_, (c[ax] - lim) * s_
            if dp >= 0: out.append(p)
            if dp * dc < 0: t = dp / (dp - dc); out.append((p[0] + (c[0] - p[0]) * t, p[1] + (c[1] - p[1]) * t))
        pts = out
        if len(pts) < 3: return []
    return pts
mural()
for x in (7.2, 10.4, 13.6): kit.light((x, -7.6, 9.4), "#ffe0a8", 900, 9.5, "hall"); m = b.above(x, -9, U); m.beam((x, -8.6, CEILZ(2)), (x, -8.6, CEILZ(2) - 0.7), 0.03, 0.03, BRONZE, up=(0, 1, 0)); m.lathe([(0.11, -0.95), (0.13, -0.6), (0.05, -0.55)], (x, -8.6, CEILZ(2)), BRONZE, 9)
# Three great globes of milk glass hang in the hall.
for i, (x, y, z) in enumerate(((8.2, -9.6, 8.4), (10.8, -10.2, 7.3), (13.2, -9.7, 8.9))): m = b.above(x, y, U); ball(m, x, y, z, 0.36, "paint#fff0d0@0!0.75", 14); m.beam((x, y, z + 0.34), (x, y, CEILZ(2)), 0.018, 0.018, BRONZE, up=(1, 0, 0), caps=False); kit.light((x, y, z - 0.5), "#ffe6bd", 700, 9, "hall")

# ---- Foyer and hall: information desk, benches round the columns, portraits of nobody in particular, a lounge under the low roof.
ribs(FX0 + 0.4, FX1 - 0.4, FY + 0.45, Y0 + 0.1, 1, 1.5, 0.35); ribs(-0.5, 5.3, Y0 + 0.2, -4.5, 1, 1.5, 0.35)
for x0, x1 in ((1.0, 3.6), (5.2, 7.8), (9.4, 12.0)): lampx(x0, x1, -15.6, 1, "foyer", 850, 8.5, 0.5)
lampx(0.6, 4.4, -9.8, 1, "foyer", 800, 8.5, 0.5); lampx(0.6, 4.4, -6.2, 1, "foyer", 700, 8, 0.5)
F = lab.Frame(10.6, -15.0, 0.0); wallbench(F, "info", -1.5, -0.35, 1.5, 0.35, 1, math.pi, False, 5, lambda m, w, d, t: (m.box((-1.2, -0.2, t), (-0.7, 0.15, t + 0.12), PAPER, "z-"), m.box((0.3, -0.05, t), (0.8, 0.0, t + 0.36), "paint#17181a@0.1", "z-"), m.lathe([(0.05, 0), (0.05, 0.03), (0.0, 0.06)], (0.0, -0.2, t), "paint#c9a13d@0.1", 9)), top="granite#4a4640@0.05"); chair(O, b.on(10.6, -14.2, S_), 10.7, -14.2, S_, 0.4, "paint#3a3a36@0.1", OCHRE); sign(10.6, -15.0, 1, "QUESTIONS", 0.0, 1.8, S_ + 2.95)
for x, y in ((2.4, -13.9), (7.6, -13.7)): m = b.on(x, y, S_); m.lathe([(0.95, 0.12), (0.95, 0.4), (1.0, 0.4), (1.0, 0.46), (0.3, 0.46)], (x, y, S_), OCHRE if x < 5 else RUST, 12); m.lathe([(0.8, 0.0), (0.8, 0.12)], (x, y, S_), INKY, 12); m.lathe([(0.34, 0.46), (0.4, 0.85), (0.34, 0.85)], (x, y, S_), CONC, 10); [m.face([(x + 0.05 * math.cos(i * 2.4 + 1.6), y + 0.05 * math.sin(i * 2.4 + 1.6), S_ + 0.8), (x - 0.05 * math.cos(i * 2.4 + 1.6), y - 0.05 * math.sin(i * 2.4 + 1.6), S_ + 0.8), (x + (0.35 + 0.05 * (i % 4)) * math.cos(i * 2.4), y + (0.35 + 0.05 * (i % 4)) * math.sin(i * 2.4), S_ + 1.35 + 0.14 * (i % 5))], ("canvas#4c6040@0.1", "canvas#5c7348@0.1")[i % 2], (math.cos(i * 2.4 + 1.6) * o, math.sin(i * 2.4 + 1.6) * o, 0.2)) for i in range(14) for o in (1, -1)]
seat = lambda x, y, t, c, w=1.9: sofa(O, x, y, 1, t, w, c); seat(1.0, -11.2, q90 * 0 + math.pi, OLIVE); seat(3.6, -11.2, math.pi, OLIVE); seat(1.0, -7.0, 0, OCHRE); seat(3.6, -7.0, 0, OCHRE); rug(0.0, -10.2, 4.7, -8.0, 1, "canvas#7a3f2a@0.1", "canvas#d9a441@0.1"); m = b.on(2.3, -9.1, S_); m.box((1.5, -9.45, S_ + 0.32), (3.1, -8.75, S_ + 0.38), WALNUT); [m.box((x - 0.03, y - 0.03, S_), (x + 0.03, y + 0.03, S_ + 0.32), BRONZE, "z- z+") for x in (1.6, 3.0) for y in (-9.35, -8.85)]; [m.box((1.7 + i * 0.35, -9.3 + 0.1 * (i % 2), S_ + 0.38), (1.95 + i * 0.35, -8.95 + 0.1 * (i % 2), S_ + 0.4 + 0.02 * i), BOOKS[i], "z-") for i in range(3)]
W0 = lab.Frame(-0.52, 0, -q90)  # the west wall of the lounge: u runs along -y
for i, u in enumerate((7.9, 9.0, 10.1)):  # portraits: a coat, a face, a painted background
    m = on(W0, u, 0.5, 1); z = S_ + 1.35; f_ = lambda pts, d, mat: m.face([W0(u + a, d, z + c) for a, c in pts], mat, W0.way(0, 1)); f_([(-0.36, 0), (0.36, 0), (0.36, 0.95), (-0.36, 0.95)], 0.02, "paint#b8903f@0.1"); f_([(-0.3, 0.06), (0.3, 0.06), (0.3, 0.89), (-0.3, 0.89)], 0.026, ("paint#4a3a2c@0.1", "paint#33453f@0.1", "paint#3f3a4f@0.1")[i]); f_([(-0.26, 0.06), (0.26, 0.06), (0.2, 0.36), (0.07, 0.44), (-0.07, 0.44), (-0.2, 0.36)], 0.03, ("paint#1f2a3a@0.1", "paint#6a2a2a@0.1", "paint#2b2b28@0.1")[i]); f_([(0.11 * math.cos(t * 0.785), 0.56 + 0.14 * math.sin(t * 0.785)) for t in range(8)], 0.034, ("paint#c99a78@0.05", "paint#8a5a40@0.05", "paint#d9b090@0.05")[i]); f_([(-0.12, 0.6), (0.12, 0.6), (0.1, 0.73), (-0.1, 0.73)], 0.036, ("paint#8f8a80@0.1", "paint#2b2420@0.1", "paint#b5a58a@0.1")[i])
plant(O, 0.0, -5.0, 1, 1.9); plant(O, 12.8, -13.4, 1, 1.9); binpair(O, 4.9, -4.48, 1, -1); vending("s1", -0.15, -5.95, 1, -q90 + math.pi, True) if False else None; papers(9.0, -11.6, 1, 8, 1.6, 3); [placard(lab.Frame(FX1 - T, 0, q90), -13.4 - i * 1.1 - 1.2 * (i > 1), 0, 1, 1, t, (1, 1), 0.9, art=i % 2) for i, t in enumerate(("CHESS CLUB", "FINALS WEEK"))]

# ---- The strip behind the mural: two rest rooms and the copying room.
def stalls(x0, x1, y0, y1, k):
    """Three cubicles on the west side, basins and a mirror on the east."""
    z = LV[k]; m = b.on((x0 + x1) / 2, (y0 + y1) / 2, z); n = max(1, int((y1 - y0) / 0.95)); d = (y1 - y0) / n
    for i in range(n):
        y = y0 + d * (i + 0.5); m.lathe([(0.12, 0), (0.1, 0.18), (0.2, 0.36), (0.2, 0.4), (0.12, 0.4)], (x0 + 0.5, y, z), "paint#eeeeea@0.03", 10); m.box((x0 + 0.02, y - 0.2, z + 0.4), (x0 + 0.2, y + 0.2, z + 0.78), "paint#eeeeea@0.03", "x-")
        if i: q = kit.panel(f"stall.{k}.{x0:.0f}.{i}", "parapet", "metalSheet", (x0 + 0.75, y0 + d * i, z + 1.1), 0, 0, (1.5, 1.8, 0.04), k); q.mesh(None, True).box((-0.75, -0.02, -0.9), (0.75, 0.02, 0.9), "paint#8a5c38@0.1")
    m.box((x1 - 0.5, y0 + 0.25, z + 0.78), (x1 - 0.01, y1 - 0.25, z + 0.84), "granite#5c564c@0.05"); m.face([(x1 - 0.012, y0 + 0.3, z + 1.1), (x1 - 0.012, y1 - 0.3, z + 1.1), (x1 - 0.012, y1 - 0.3, z + 2.0), (x1 - 0.012, y0 + 0.3, z + 2.0)], "glass#a9bcc0" if False else "steel#b9c4c6@0.02", (-1, 0, 0)); [(m.lathe([(0.1, 0.84), (0.2, 0.95), (0.175, 0.95), (0.08, 0.86), (0, 0.86)], (x1 - 0.26, y0 + (y1 - y0) * t, z), "paint#e9e9e4@0.03", 12), m.tube((x1 - 0.05, y0 + (y1 - y0) * t, z + 0.84), (x1 - 0.05, y0 + (y1 - y0) * t, z + 1.04), 0.015, STEEL_, 6), m.beam((x1 - 0.05, y0 + (y1 - y0) * t, z + 1.04), (x1 - 0.2, y0 + (y1 - y0) * t, z + 1.02), 0.025, 0.02, STEEL_)) for t in (0.33, 0.67)]
stalls(2.5, 7.1, -4.3, CS - 0.1, 1); stalls(7.3, 11.1, -4.3, CS - 0.1, 1); lampx(3.6, 6.2, -2.9, 1, "rooms", 420, 6, 0.1); lampx(8.2, 10.4, -2.9, 1, "rooms", 420, 6, 0.1); lampx(12.2, 14.8, -2.9, 1, "rooms", 500, 6, 0.1)
for x, sd in ((12.0, 1), (14.6, 2)): m = fix(f"copy{sd}", x, -3.7, 1, 1.1, 0.7, 1.15, math.pi, "metalSheet"); m.box((-0.5, -0.33, 0.05), (0.5, 0.33, 0.9), "paint#d5d2c4@0.1"); m.box((-0.5, -0.2, 0.92), (0.5, 0.33, 1.12), "paint#4a4a46@0.1"); m.box((-0.75, -0.2, 0.6), (-0.5, 0.2, 0.63), PAPER); m.box((0.1, -0.34, 0.92), (0.45, -0.2, 1.0), "paint#2f6f8a@0!0.35")
papers(13.3, -2.6, 1, 14, 1.0, 5); m = b.on(13.3, -4.0, S_); [m.box((12.75 + 0.28 * i, -4.25, S_), (13.0 + 0.28 * i, -3.95, S_ + 0.25 + 0.25 * (i % 2)), PAPER, "z-") for i in range(4)]; [plate(O, x, CS + 0.08, 1, 1, t) for x, t in ((3.2, "MEN"), (8.4, "WOMEN"), (11.6, "COPIES"))]

# ---- Commons: study tables between hall and terrace.
ribs(16.0, 24.2, Y0 + 0.5, CS - 0.1, 1, 1.75); [studytable(x, y, 1, q90, 2.2, 2, True, i) for i, (x, y) in enumerate(((17.6, -5.2), (20.6, -4.6), (23.2, -4.8), (18.8, -8.8), (22.6, -8.8)))]; [lampx(16.6, 23.8, y, 1, "commons", 900, 10, 0.75) for y in (-4.6, -9.2)]
wallbench(O, "coffee", 16.0, -5.9 + 1.4, 16.62, -2.4, 1, q90, False, 61, pantry, top="granite#4a4640@0.05"); notice(lab.Frame(XB, 0, q90), -11.9, 0, 1, 1, 1.0, 4) if False else None; sofa(O, 23.9, -11.6, 1, -q90, 1.7, RUST); plant(O, 16.2, -12.0, 1, 1.9); plant(O, 24.0, -2.0, 1, 1.7); placard(lab.Frame(15.68, 0, -q90), 7.6, 0, 1, 1, "QUIET PLEASE", (1,), 1.0, art=1); placard(O, 20.0, CS - 0.08, 1, -1, "TUTORS", (1, 1, 1), 1.0); fire_(O, 19.2, CS - 0.08, 1, -1)
m = b.on(20.6, -2.2, S_); [m.box((20.0 + i * 0.5, -2.0, S_ + 0.0), (20.4 + i * 0.5, -1.6, S_ + 0.5 + 0.2 * (i % 2)), "planks#8a5c38@0.1", "z-") for i in range(2)]

# ---- North side: computer room, seminar, three classrooms.
ribs(5.7, 15.4, CN + 0.1, YB, 1); [pcrow(7.2, 13.6, y, 1, t, i, i % 4) for i, (y, t) in enumerate(((3.6, 0), (4.35, math.pi), (7.4, 0), (8.15, math.pi)))]; [lampx(7.0, 13.8, y, 1, "computers", 850, 9, 0.75) for y in (3.0, 6.2, 9.4)]; whiteboard(lab.Frame(15.42, 0, q90), b.on(15, 4, S_), 2.6, 5.4, 0, S_, 1); m = b.on(9, 10.8, S_); [desk(O, x, 10.6, 1, math.pi, 30 + i, True, WALNUT) for i, x in enumerate((6.8, 14.2))]
m = fix("rack1", 6.0, 6.0, 1, 0.8, 0.7, 2.0, q90, "metalSheet"); m.box((-0.4, -0.33, 0), (0.4, 0.35, 2.0), "paint#23252a@0.1", "z-"); [m.box((-0.34, -0.35, 0.15 + i * 0.22), (0.34, -0.33, 0.32 + i * 0.22), "paint#33373c@0.1", "y+") for i in range(8)]; [m.box((-0.3 + 0.07 * (i % 5), -0.355, 0.22 + 0.22 * (i % 8)), (-0.27 + 0.07 * (i % 5), -0.35, 0.25 + 0.22 * (i % 8)), ("paint#5fe08a@0!1.2", "paint#e0a53a@0!1.2")[i % 3 == 0], "y+") for i in range(16)]; placard(lab.Frame(5.58, 0, -q90), -9.0, 0, 1, 1, "SAVE OFTEN", (1,), 1.0, art=1); notice(O, 10.4, CN + 0.08, 1, 1, 2.2, 6)
ribs(15.7, 20.9, CN + 0.1, YB, 1); m = b.on(18.3, 6.4, S_); studytable(18.3, 5.4, 1, q90, 2.4, 3, False, 7); studytable(18.3, 7.85, 1, q90, 2.4, 3, False, 8); board(lab.Frame(15.58, 0, -q90), -8.4 + 1.6, -4.0 + 1.0, 0, 1, 1, ("WHO OWNS A RIVER", "READ BY MONDAY")) if False else board(O, 16.6 + 1.0, 19.0, CN + 0.08, 1, 1, ("READ BY MONDAY",)); [lampx(16.6, 20.0, y, 1, "rooms", 700, 8) for y in (4.6, 8.6)]; bookshelf(lab.Frame(15.58, 0, -q90), "sem.b", -10.3 + 0.0, 0.19, 1, math.pi, 1.6, 71)
def classroom(x0, x1, k, seed, words, east=False, circuit="rooms", rows=4):
    """Chalkboard on the end wall, writing chairs in curved rows, a lectern, maps."""
    ribs(x0, x1, CN + 0.1, YB, k); r_ = random.Random(seed); F = lab.Frame(x1 - 0.0, 0, q90) if east else lab.Frame(x0, 0, -q90); o = 1 if east else -1; bx = x1 if east else x0; board(F, *((4.4, 8.4) if east else (-8.4, -4.4)), 0, k, 1, words); lectern(f"{k}.{seed}", bx - o * 1.5, 4.4, k, -q90 * o); n = int((x1 - x0 - 3.2) / 1.05)
    for i in range(n):
        for j in range(7):
            if r_.random() < 0.13: continue
            x = bx - o * (2.9 + i * 1.05 + 0.05 * (j - 3) ** 2); y = 3.0 + j * 1.02
            if x0 + 0.4 < x < x1 - 0.4: tablet(O, x + r_.uniform(-0.08, 0.08), y + r_.uniform(-0.06, 0.06), k, q90 * o + r_.uniform(-0.25, 0.25))
    [lampx(x0 + 0.9, x1 - 0.9, y, k, circuit, 850, 9) for y in (4.0, 8.2)]; m = b.on((x0 + x1) / 2, 6, LV[k]); papers((x0 + x1) / 2, 6.0, k, 7, 1.8, seed); notice(O, x1 - 1.6 if not east else x0 + 1.4, CN + 0.08, k, 1, 1.5, seed) if x1 - x0 < 9 and seed % 2 else None
classroom(-24.72, -17.38, 1, 1, ("FRENCH VERBS", "ALLER  VENIR  FUIR"), True); classroom(-12.32, -5.08, 1, 2, ("SUPPLY AND DEMAND", "WHO PAYS")); classroom(-4.92, 5.42, 1, 3, ("THE FALL OF ROME", "476  OR LATER"), True)
def bigmap(F, u, v, k, out, w=2.4, hh=1.5, low=1.0):
    """A pull-down map of a continent nobody knows."""
    m = on(F, u, v + 0.5 * out, k); z = LV[k] + low; q = lambda pts, d, mat: m.face([F(u + a, v + d * out, z + c) for a, c in pts], mat, F.way(0, out)); q([(-w / 2, 0), (w / 2, 0), (w / 2, hh), (-w / 2, hh)], 0.02, "canvas#a9c8cc@0.1"); F.box(m, (u - w / 2 - 0.05, min(v, v + 0.07 * out), z + hh), (u + w / 2 + 0.05, max(v, v + 0.07 * out), z + hh + 0.07), WALNUT)
    for i, (cx, cy, rx, ry) in enumerate(((-0.5, 0.85, 0.5, 0.45), (0.35, 0.8, 0.45, 0.5), (0.1, 0.35, 0.3, 0.22), (-0.75, 0.3, 0.2, 0.14))): q([(cx + rx * (0.8 + 0.2 * math.sin(t * 2.7 + i)) * math.cos(t * 0.628), cy + ry * (0.8 + 0.2 * math.cos(t * 1.9 + i)) * math.sin(t * 0.628)) for t in range(10)], 0.024 + i * 0.002, ("paint#d9b46a@0.1", "paint#a9b46a@0.1", "paint#c98a6a@0.1", "paint#c9a4b4@0.1")[i])
bigmap(O, -21.5 + 0.3, CN + 0.08, 1, 1, 1.9); bigmap(O, 0.5, CN + 0.08, 1, 1, 2.8); bigmap(lab.Frame(-12.32, 0, -q90), -10.2, 0, 1, 1, 1.6); bookshelf(lab.Frame(-4.92, 0, -q90), "cl3.b", -5.4, 0.19, 1, math.pi, 1.6, 72)
[plate(O, x, CN - 0.08, 1, -1, t, n) for x, t, n in ((-23.6, "201", None), (-10.2, "203", None), (-7.6, "203", None), (-2.8, "205", None), (4.8, "205", None), (8.0, "207", "COMPUTERS"), (17.8, "209", None))]

# ---- South-west: the way in from the street, offices, the reading room.
ribs(-15.3, -11.9, Y0 + 0.5, CS - 0.1, 1, 1.7); lampx(-14.6, -12.6, -10.4, 1, "corridor", 700, 8); lampx(-14.6, -12.6, -5.0, 1, "corridor", 700, 8); b.on(-13.6, -11.6, S_).box((-14.8, -12.4, S_ + 0.002), (-12.4, -10.9, S_ + 0.012), "carpet#3a3a34@0.3", "z-")
def relics(m, w): [m.box((x - 0.12, -0.08, 0.75), (x + 0.12, 0.12, 0.75 + hh), c, "z-") for x, hh, c in ((-0.8, 0.5, "paint#8a8f86@0.1"), (-0.35, 0.3, "planks#6b4630@0.1"), (0.6, 0.62, "paint#5b6a70@0.1"))]; m.lathe([(0.14, 0), (0.14, 0.04), (0.03, 0.06), (0.03, 0.3), (0.16, 0.44), (0.12, 0.44)], (0.15, 0, 0.75), "paint#c9a13d@0.1", 10); [m.lathe([(0.17, 0), (0.17, 0.03)], (-0.35, 0.02, 1.06 + i * 0.05), "paint#3a3f45@0.1", 10) for i in range(4)]; m.box((-0.95, -0.205, 0.8), (0.95, -0.2, 0.9), PAPER, "y+")
vitrine("a", -15.05, -8.6, 1, 2.2, q90, relics); vitrine("b", -15.05, -5.6 - 0.3, 1, 2.2, q90, relics); lockers(O, "lock.s", -12.6, -12.6 + 0.0, 0, 1, 1, "x") if False else None; m = b.on(-12.2, -8, S_); sofa(O, -12.35, -10.6, 1, -q90, 1.6, OCHRE); placard(lab.Frame(-11.88, 0, q90), -6.6, 0, 1, 1, "FIRST COMPUTER 1968", (1, 1), 1.0)
for x0, x1, sd in ((-24.72, -20.48, 1), (-20.32, -15.48, 2)):
    ribs(x0, x1, Y0 + 0.5, CS - 0.1, 1, 1.7); [lampx(x0 + 0.8, x1 - 0.8, y, 1, "rooms", 700, 8) for y in (-4.4, -9.6)]; xm = (x0 + x1) / 2; desk(O, xm - 0.7, -10.6, 1, math.pi, sd * 3, True, WALNUT); desk(O, xm + 0.9, -10.6, 1, math.pi, sd * 3 + 1, True, WALNUT); desk(O, xm, -7.2, 1, 0, sd * 3 + 2, False, WALNUT); papers(xm, -5.0, 1, 9, 1.2, sd); rug(xm - 1.4, -5.6, xm + 1.4, -3.4, 1, ("canvas#5f6f3f@0.1", "canvas#8a4b3a@0.1")[sd - 1])
    armchair(xm + 1.2, -3.0, 1, 0.2, (OCHRE, SLATE)[sd - 1]); plant(O, x0 + 0.4, -12.1, 1, 1.6)
[bookshelf(lab.Frame(-24.72, 0, -q90), f"o1.b{i}", 6.6 + i * 1.75, 0.19, 1, math.pi, 1.4, 80 + i) for i in (0, 2)]; [bookshelf(lab.Frame(-15.48, 0, q90), f"o2.b{i}", -4.2 - i * 1.3, 0.19, 1, math.pi, 1.2, 84 + i) for i in range(3)]; pic(lab.Frame(-20.32, 0, -q90), 7.0, 0, 1, 1, 1.4, 0.8); m = b.on(-17.8, -3.0, S_); wallbench(O, "mail", -19.9, -2.2, -18.0, -1.55, 1, 0.0, False, 63, None, top=WALNUT)
# The reading room: stacks across the middle, tables by the windows, a ladder on a rail.
ribs(-11.7, -0.7, Y0 + 0.5, CS - 0.1, 1); [lampx(-10.8, -1.6, y, 1, "library", 800, 10) for y in (-3.4, -6.4, -10.4)]
for i, x in enumerate((-10.6, -8.9, -7.2, -5.2, -3.5)): bookshelf(lab.Frame(x, 0, q90), f"st{i}a", -6.1, 0.18, 1, math.pi, 2.6, 130 + i, 2.3); bookshelf(lab.Frame(x, 0, q90), f"st{i}b", -6.1, -0.18, 1, 0, 2.6, 140 + i, 2.3)
[studytable(x, -10.6, 1, 0, 2.4, 2, True, 20 + i) for i, x in enumerate((-9.6, -6.2, -2.9))]; [bookshelf(lab.Frame(-0.68, 0, q90), f"rr.e{i}", -8.3 + i * 1.3, 0.19, 1, 0 + math.pi if False else math.pi, 1.2, 150 + i, 2.2) for i in range(3)]; F = lab.Frame(-1.7, -2.9, q90); m = b.on(-6, -2.2, S_); wallbench(O, "loans", -7.6, -3.2, -5.0, -2.6, 1, 0.0, False, 64, lambda m, w, d, t: (m.box((-0.9, -0.2, t), (-0.5, 0.1, t + 0.25), BOOKS[1], "z-"), m.box((0.4, -0.05, t), (0.9, 0.0, t + 0.36), "paint#17181a@0.1", "z-"), m.lathe([(0.05, 0), (0.05, 0.03), (0, 0.06)], (0.05, -0.15, t), "paint#c9a13d@0.1", 8)), top=WALNUT); m = b.on(-4, -4.4, S_); [m.box((-4.4 + 0.3 * i, -4.5 + 0.12 * (i % 3), S_ + 0.0), (-4.15 + 0.3 * i, -4.3 + 0.12 * (i % 3), S_ + 0.05 + 0.03 * (i % 2)), BOOKS[i % 8], "z-") for i in range(7)]; sign(-10.4, CS - 0.4, 1, "READING ROOM", 0.0, 2.0, S_ + 2.7) if False else None; plate(O, -9.2, CS + 0.08, 1, 1, "202", "READING ROOM"); plate(O, -3.6, CS + 0.08, 1, 1, "202", "READING ROOM"); plate(O, -22.2, CS + 0.08, 1, 1, "200"); plate(O, -15.9 - 0.0, CS + 0.08, 1, 1, "200")
# The tower lobby on the street floor: lockers, a drinking fountain, a bench.
lockers(lab.Frame(-17.22, 0, -q90), "lk.t0", -10.6, -6.9, 0, 1, 1, "paint#c98f2e@0.12"); lockers(lab.Frame(-17.22, 0, -q90), "lk.t1", -6.2, -2.6, 0, 1, 1, "paint#a8512e@0.12"); m = b.on(-12.8, 6, S_); m.box((-13.0, 3.0, S_ + 0.4), (-12.6, 6.0, S_ + 0.46), WALNUT); [m.box((-12.95, y - 0.05, S_), (-12.65, y + 0.05, S_ + 0.4), BRONZE, "z- z+") for y in (3.3, 5.7)]; notice(lab.Frame(-12.48, 0, q90), 8.6, 0, 1, 1, 2.6, 5); lampx(-15.6, -14.2, 4.0, 1, "stairs", 600, 7, 0.2); lampx(-15.6, -14.2, 9.4, 1, "stairs", 600, 7, 0.2); lampx(-15.5, -14.3, 13.3, 1, "stairs", 500, 6, 0.2)

# ---- The long corridor.
for x0, x1 in ((-23.6, -20.6), (-17.0, -14.0), (-10.4, -7.4), (-3.8, -0.8), (3.0, 6.0), (9.4, 12.4), (15.8, 18.8), (21.6, 23.6)): lampx(x0, x1, -0.1, 1, "corridor", 700, 8.5, 0.35)
[seatrow(G_(x, y, t), b.on(x, y, S_), -1.2, 1.2, 0, S_, 0.6, color="planks#a8743f@0.1") for x, y, t in ((-20.8, -1.05, 0), (1.0, 0.85, math.pi), (14.4 - 3.6, 0.85, math.pi))]; notice(O, -20.4, CS + 0.08, 1, 1, 2.2, 7); notice(O, -1.0 + 1.6, CN - 0.08, 1, -1, 2.2, 8); [placard(O, x, y, 1, o, t, (1, 1), 0.9, art=a) for x, y, o, t, a in ((-7.0 + 0.4, CS + 0.08, 1, "DEBATE NIGHT", 0), (11.4 - 1.0, CN - 0.08, -1, "FREE COUCH", 1), (14.4 - 0.2, CS + 0.08, 1, "RIDE HOME", 0))]; fire_(O, -11.95, CN - 0.08, 1, -1); fire_(O, 14.9, CN - 0.08, 1, -1); binpair(O, 6.0, CS + 0.08, 1, 1); papers(-6, 0, 1, 7, 1.0, 9); papers(13, 0, 1, 7, 1.0, 10)
sign(-14.0, -0.1, 1, "STATE STREET", 0.0 if False else q90, 1.9, S_ + 2.8); sign(3.4, -0.1, 1, "HALL", q90, 1.2, S_ + 2.8); sign(20.0, -0.1, 1, "STAIRS", q90, 1.4, S_ + 2.8); lampx(21.8, 23.6, 4.0, 1, "stairs", 600, 7, 0.1); bookshelf(O, "st.b", 22.6, 11.25, 1, 0, 1.4, 160); lampx(21.8, 23.6, 9.0, 1, "rooms", 500, 6, 0.4); desk(O, 22.8, 9.2, 1, 0, 40, True, WALNUT)
# ---- Colour: every room has a floor and a painted band of its own.
def tone(x0, y0, x1, y1, k, wall, floor=None, hh=1.05, rail=None, border=None, sides="nesw"): band(x0, y0, x1, y1, wall, hh, rail, k, sides); floor and floor_(x0, y0, x1, y1, floor, border, k)
CKN = CN + 0.08; CKS = CS - 0.08; HI = 2.45
tone(-24.72, CKN, -17.38, YB, 1, "paint#7f9f8a@0.1", "tileFloor#8d9a80@0.2", HI, WALNUT); tone(-17.22, CKN, -12.48, YB, 1, "paint#d9b25a@0.1", None, HI, WALNUT, None, "e"); tone(-12.32, CKN, -5.08, YB, 1, "paint#b5714a@0.1", "tileFloor#a58a6a@0.2", HI, WALNUT); tone(-4.92, CKN, 5.42, YB, 1, "paint#7d92a8@0.1", "tileFloor#8b8f8f@0.2", HI, WALNUT)
tone(5.58, CKN, 15.42, YB, 1, "paint#4f6274@0.1", "carpet#6b6f70@0.15", HI, "paint#c98f2e@0.1"); tone(15.58, CKN, 20.97, YB, 1, "paint#8c8a4e@0.1", "carpet#7a6a4a@0.15", HI, WALNUT); tone(21.13, 6.43, XB, YB, 1, "paint#b5714a@0.1", "carpet#6b5a4a@0.15")
tone(-24.72, YA, -20.48, CKS, 1, "planks#8a5c38@0.08", "carpet#77734f@0.15", 1.1, "planks#5a3a24@0.08"); tone(-20.32, YA, -15.48, CKS, 1, "planks#8a5c38@0.08", "carpet#5a6a70@0.15", 1.1, "planks#5a3a24@0.08"); tone(-15.32, YA, -11.88, CKS, 1, "paint#b5714a@0.1", None, HI, WALNUT, None, "ew"); tone(-11.72, YA, -0.68, CKS, 1, "paint#3f5a4c@0.1", "carpet#5c5a44@0.15", HI, WALNUT)
tone(15.68, YA, XB, CKS, 1, "paint#d9b25a@0.1", "tileFloor#a8927a@0.2", 1.05, WALNUT); tone(-0.52, YA, 5.3, -4.5, 1, "planks#8a5c38@0.08", None, HI, "planks#5a3a24@0.08", None, "w")
[tone(x0, -4.32, x1, CKS, 1, c, "tileFloor#cfc9b8@0.1", 1.5, WHITE) for x0, x1, c in ((2.48, 7.12, "tileFloor#6f8f9a@0.05"), (7.28, 11.12, "tileFloor#c08a5a@0.05"), (11.28, 15.52, "paint#8c8a4e@0.1"))]
floor_(-24.6, CS + 0.55, 24.2, CN - 0.55, "granite#a8927a@0.06", None, 1) if False else [floor_(a, -0.75, a + 5.3, 0.55, "granite#a5907a@0.06", None, 1) for a in (-24.4, -19.1, -13.8, -8.5, -3.2, 2.1, 7.4, 12.7, 18.0)]  # a darker strip of terrazzo down the corridor
floor_(6.0, -12.1, 15.2, -9.9, "granite#a5907a@0.06", "granite#5f5345@0.06", 1); floor_(0.4, -17.4, 12.4, -13.4, "granite#a5907a@0.06", "granite#5f5345@0.06", 1)
# The west wall of the foyer: walnut, and a board of little brass plates for everyone who gave money.
tone(FX0 + T, FY + 0.5, FX1 - T, Y0 - 0.1, 1, "planks#8a5c38@0.08", None, HI, "planks#5a3a24@0.08", None, "ew"); W1 = lab.Frame(FX0 + T + 0.03, 0, -q90); m = on(W1, 14.6, 0.5, 1)
W1.box(m, (13.5, 0.0, S_ + 0.95), (15.7, 0.04, S_ + 2.25), "planks#4a2f1e@0.08", "y-")
for i in range(9):
    for j in range(7): (i * 5 + j * 3) % 11 and m.face([W1(13.62 + i * 0.22 + a, 0.045, S_ + 1.05 + j * 0.13 + c) for a, c in ((0, 0), (0.18, 0), (0.18, 0.08), (0, 0.08))], ("paint#b8903f@0.05", "paint#a8842f@0.1")[(i + j) % 2], W1.way(0, 1))
m.text("WITH THANKS", W1(14.6, 0.045, S_ + 2.08), 0.11, "paint#c9a13d@0.05", 0.002, right=W1.way(-1, 0), fit=1.6)
bigmap(lab.Frame(FX0 + T + 0.03, 0, -q90), 0, 0, 1, 1, 0.01) if False else None
