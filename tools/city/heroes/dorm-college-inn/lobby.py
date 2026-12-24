# The basement: the lobby, two storeys high, under the middle of the slab, and the rooms to both sides of it.
D0_, D1_ = -OUT + 0.3, FRONT + OUT - 0.3; CC = F1 - 0.28; L0, L1 = M[4], M[9]; fit = COMMON.f; thing = fit.thing; WHITEC = "paint#eeebe2@0.12"; LIMES = "canvas#9fc02c@0.1"; LIMED = "canvas#86a624@0.12"
QF = X.F; on = lambda k, u, v: b.on(*F(u, v), UP[k]); BLOND = "planks#c9a573@0.08"
def wl(side, at, a): return {"v+": X.at(a, at), "v-": X.at(a, at, math.pi), "u+": X.at(at, a, -math.pi / 2), "u-": X.at(at, a, math.pi / 2)}[side]
def across(name, u, v0, v1, k, doors=(), sides=(WHITE, WHITE), z1=None, **q): return lean_wall(h, f"c.{name}", X.at(u, 0, math.pi / 2), v0, v1, UP[k], z1 or X.ceiling(k), k, doors, sides, **q)
def along(name, v, u0, u1, k, doors=(), sides=(WHITE, WHITE), z1=None, **q): return lean_wall(h, f"c.{name}", X.at(0, v), u0, u1, UP[k], z1 or X.ceiling(k), k, doors, sides, **q)
LEAF = lambda at, w=1.0, **q: dict(at=at, wide=w, high=2.12, leaf="open", **{"swing": 1, "hinge": 1, "pane": True, "wood": "paint#6f7a2c@0.12", **q})

# ---- Walls. The two that close the hall go up both storeys.
across("la", L0, C1 + 0.06, D1_, 0, (), (WHITEC, WARM), z1=F1, base=None); across("lb", L1, C1 + 0.06, D1_, 0, (), (WARM, WHITEC), z1=F1, base=None); party(1, 1, 4, True, (WHITEC, tone_of(1, 1, 3))); party(1, 1, 9, True, (tone_of(1, 1, 9), WHITEC))
across("lc", L0, D0_, C1 + 0.06, 0, [LEAF(1.2, swing=1), dict(at=7.25, **{**FIRE, "swing": 1})], (WHITEC, WARM)); across("ld", L1, D0_, C1 + 0.06, 0, [LEAF(2.6, 1.3, two=True, swing=-1), dict(at=7.25, **{**FIRE, "swing": -1})], (WARM, WHITEC))
for u, o in ((L0 + 0.35, 1), (L1 - 0.35, -1)): X.exit(0, u, 7.25, sides=(o,))
FRONTS = {"bikes": (0, 2), "trunks": (2, 4), "laundry": (9, 11), "games": (11, 13)}
for sd, j0, j1, words, at in ((1, 1, 2, "BICYCLES", 1), (1, 2, 4, "TRUNKS", 3), (1, 9, 11, "LAUNDRY", 9), (1, 11, 13, "GAMES", 11), (-1, 2, 4, "BEDDING", 2), (-1, 9, 11, "KITCHEN", 10), (-1, 12, 13, "WAY OUT", 12)):
    for j in range(j0, j1):
        door = MID(j) + 0.6; X.corridor_bay(0, sd, M[j], M[j + 1], door if j == at else None, None, open_=j == at, opening=1 if sd > 0 else -1); plate(0, sd, j, words, door - 0.95) if j == at else None
across("we", M[1], C0 - 0.06, D1_, 0, (), (WARM, None)); flyers(on(0, M[1] + 0.5, 7.25), wl("u-", M[1] + 0.06, 7.25), 0, B0, 58, 1.3)
for j in STAIRS: X.corridor_bay(0, -1, M[j], M[j + 1], extra=[dict(at=-MID(j), **FIRE)]); [across(f"st{i}", M[i], D0_, C0 - 0.06, 0, (), (WARM, WHITE) if i == j else (WHITE, WARM), z1=F1, step=4.4) for i in (j, j + 1)]; X.exit(0, MID(j), C0 - 0.35, along=False, sides=(1,)); X.exit(0, MID(j) - 1.2, 7.25)
across("pa", M[2], C1 + 0.06, D1_, 0, [LEAF(12.0)], (WHITE, WHITE)); across("pb", M[11], C1 + 0.06, D1_, 0, [LEAF(12.0, 1.3, two=True)], ("paint#a9b98a@0.12", WHITE))
along("ra", 3.3, L0 + 0.06, M[6] - 0.06, 0, [LEAF(15.0, swing=-1)], (WHITE, "paint#b4bd72@0.12")); along("rl", C0, M[6], M[7], 0, (), (None, WHITEC)); across("rs", M[6], D0_, C0 + 0.06, 0, (), (None, WHITEC), z1=F1); across("rt", M[7], D0_, C0 + 0.06, 0, (), (WHITEC, None), z1=F1)
Y = X.at(0, C0, math.pi); [lift(h, Y, -MID(6) + e, 0.0, B0, "B" if e < 0 else 4, going=e < 0) for e in (-1.0, 1.0)]

# ---- White columns: a tall row in the middle of the hall, a lower one that carries the gallery.
def round_column(name, u, v, z0, z1, k, r=0.26):
    p = kit.panel(f"c.{name}", "column", "concrete", (*F(u, v), (z0 + z1) / 2), 0, 0, (2 * r, z1 - z0, 2 * r), k); m = p.mesh((0, 0, 0), True); m.lathe([(r, 0.12), (r, z1 - z0)], (*F(u, v), z0), WHITEC, 14); m.lathe([(r + 0.03, 0), (r + 0.03, 0.12), (r, 0.12)], (*F(u, v), z0), "steel#8b8e90@0.15", 14)
CV = 11.6
for i in (5, 6, 7, 8): round_column(f"ct{i}.0", M[i], CV, B0, F1, 0); round_column(f"ct{i}.1", M[i], CV, F1, UP[2] - 0.28, 1); round_column(f"cg{i}.0", M[i], C1 - 0.14, B0, CC, 0, 0.2); round_column(f"cg{i}.1", M[i], C1 - 0.14, F1, UP[2] - 0.28, 1, 0.2)
for u, tag in ((L0 + 0.3, "a"), (L1 - 0.3, "b")): round_column(f"cg{tag}.0", u, C1 - 0.14, B0, CC, 0, 0.18) if tag == "b" else None
# The flight up to the gallery, and the gallery's glass.
G0 = L0 + 0.12; S = X.at(G0 + 0.79, 0, math.pi / 2); X.flight("c.up", S, -0.79, 0.79, B0, F1, 12.3, C1 + 0.02, 0, -1, "granite#b9b4a6@0.15", WHITEC)
def glass(tag, A, a, c, z, k):
    n = max(1, round((c - a) / 3.4)); w = (c - a) / n
    for i in range(n):
        u0, u1 = a + w * i, a + w * (i + 1); p = kit.panel(f"c.{tag}{i}", "rail", "glass", (*A((u0 + u1) / 2, 0), z + 0.53), A.angle, 0, (w, 1.06, 0.06), k); m = p.mesh((0, 0, 0), True); A.box(m, (u0, -0.04, z + 1.0), (u1, 0.04, z + 1.06), WHITEC, "x- x+"); [sheet(m, A, u0 + 0.05, z + 0.08, u1 - 0.05, z + 0.94, 0.012 * o, GREEN, o) for o in (-1, 1)]; [A.box(m, (u, -0.03, z), (u + 0.05, 0.03, z + 1.0), WHITEC, "z- z+") for u in (u0, u1 - 0.05)]
glass("gal", X.at(0, C1 - 0.05), G0 + 1.64, L1 - 0.07, F1, 1)

# ---- The mural on the east wall, two storeys high: a sun over the hills in the hall's own colours.
def mural():
    A = wl("u+", L1 - 0.075, 0.0); m = on(0, L1 - 0.6, 12.0); z0, z1 = B0 + 0.1, UP[2] - 0.4; f = lambda pts, tone, e: m.face([A(-v, -0.002 * e, z) for v, z in pts], tone, A.way(0, -1)); a, c = C1 + 0.12, 14.3; O = (11.0, B0 + 1.55)
    f([(a, z0), (c, z0), (c, z1), (a, z1)], "paint#ece2c8@0.08", 1); far_ = 9.0; clip_ = lambda q: q
    def ray(t):  # where a ray from the sun leaves the wall
        dx, dz = math.cos(t), math.sin(t); s_ = min([(c - O[0]) / dx if dx > 1e-6 else 1e9, (a - O[0]) / dx if dx < -1e-6 else 1e9, (z1 - O[1]) / dz if dz > 1e-6 else 1e9]); return (O[0] + dx * s_, O[1] + dz * s_)
    n = 22; cut = [math.atan2(z1 - O[1], c - O[0]), math.atan2(z1 - O[1], a - O[0])]
    for i in range(0, n, 2):
        t0, t1 = math.pi * i / n, math.pi * (i + 1) / n; pts = [O, ray(t0)] + [ray(q) for q in cut if t0 < q < t1] + [ray(t1)]; f(pts, ("paint#d98a4a@0.08", "paint#a9bf3a@0.08", "paint#e0b04e@0.08")[(i // 2) % 3], 2)
    for r, tone, e in ((1.75, "paint#ece2c8@0.05", 3), (1.55, "paint#d2622f@0.05", 4), (1.2, "paint#e79a3e@0.05", 5), (0.8, "paint#f2c65a@0.05", 6)): f([(O[0] + r * math.cos(math.pi * i / 16), O[1] + r * math.sin(math.pi * i / 16)) for i in range(17)], tone, e)
    hill = lambda base, amp, ph, w: [(a + (c - a) * i / 14, base + amp * math.sin(ph + w * i / 14)) for i in range(15)]
    for line, tone, e in ((hill(B0 + 1.5, 0.28, 0.4, 5.0), "paint#7f9a34@0.08", 7), (hill(B0 + 1.05, 0.22, 2.2, 6.2), "paint#5d7a34@0.08", 8), (hill(B0 + 0.62, 0.12, 0.2, 9.0), "paint#38544a@0.08", 9)):
        [f([(p[0], z0), (q[0], z0), q, p], tone, e) for p, q in zip(line, line[1:])]
mural()

# ---- Lime green sofas under white globes.
def couch(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2 + 0.12), (w / 2, d / 2, -t / 2 + 0.32), LIMED, "z-"); m.box((-w / 2, d / 2 - 0.22, -t / 2 + 0.32), (w / 2, d / 2, t / 2), LIMES, "z-"); n = max(1, round((w - 0.4) / 0.75)); g = (w - 0.4) / n
    for i in range(n): m.box((-w / 2 + 0.2 + g * i + 0.012, -d / 2, -t / 2 + 0.32), (-w / 2 + 0.2 + g * (i + 1) - 0.012, d / 2 - 0.2, -t / 2 + 0.47), LIMES, "z- y+")
    for x in (-w / 2, w / 2 - 0.2): m.box((x, -d / 2, -t / 2 + 0.32), (x + 0.2, d / 2 - 0.22, -t / 2 + 0.62), LIMES, "z- y+")
    for x in (-w / 2 + 0.08, w / 2 - 0.12):
        for y in (-d / 2 + 0.06, d / 2 - 0.1): m.box((x, y, -t / 2), (x + 0.04, y + 0.04, -t / 2 + 0.12), STEEL2, "z- z+")
def sofa_(F_, u, v, w=2.2, turn=0.0, k=0): thing("lime", F_, u, v, k, w, 0.88, 0.8, couch, turn=turn)
def cocktail(m, w, d, t): m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), WHITEC); [m.box((x - 0.02, y - 0.02, -t / 2), (x + 0.02, y + 0.02, t / 2 - 0.05), STEEL2, "z- z+") for x in (-w / 2 + 0.06, w / 2 - 0.06) for y in (-d / 2 + 0.06, d / 2 - 0.06)]
for i, (u, v) in enumerate(((19.0, 13.5), (28.6, 13.4))):
    g = X.at(u, v); m = on(0, u, v); rug(m, g, 0, 0, B0, 4.2, 3.0, ("carpet#8f8b80@0.2", "carpet#6f7158@0.2")[i], "carpet#d5d0c0@0.15"); sofa_(g, 0, 1.4, 2.6); sofa_(g, -1.95 if i else 1.95, -0.1, 1.5, math.pi / 2 if i else -math.pi / 2); thing("table", g, 0, 0, 0, 1.2, 0.7, 0.4, cocktail); sprig(m, g, 0.3, 0.1, B0 + 0.4, i)
sofa_(X.at(26.6, 9.6), 0, 0, 2.2, math.pi); sofa_(X.at(20.2, 9.6), 0, 0, 2.2, math.pi)
for i in range(3): m = on(0, 28.6, 13.4); g = X.at(28.6, 13.4); g.box(m, (-0.5 + i * 0.06, -0.2, B0 + 0.4 + i * 0.03), (-0.2 + i * 0.06, 0.05, B0 + 0.43 + i * 0.03), CLOTHS[i * 2].replace("canvas", "paint"), "z-")
m = on(0, 19.0, 14.9); g = X.at(19.0, 14.9); m.grid([[g(x, y - 0.12, B0 + 0.49 + 0.05 * ((ix + iy) % 2)) for x, ix in ((-1.0, 0), (-0.3, 1), (0.5, 2))] for y, iy in ((-0.4, 0), (0.2, 1))], "canvas#5b5f45@0.3", (0, 0, 1), smooth=True)  # someone slept here
def globe(u, v, z, r=0.34):
    m = X.over(1, u, v) if z > F1 else X.over(0, u, v); m.lathe([(0.02, -r), (r * 0.72, -r * 0.7), (r, 0), (r * 0.72, r * 0.7), (0.02, r)], (*F(u, v), z), "paint#fff3d6@0!0.95", 12); m.tube(F(u, v, z + r), F(u, v, UP[2] - 0.28), 0.012, IRON, 4, caps=False); kit.light((*F(u, v), z - r - 0.1), "#ffe3b6", 1250, 12, "lobby")
for u, v, z in ((17.4, 13.6, 0.9), (19.6, 10.2, 1.3), (23.27, 13.4, 1.15), (27.1, 10.2, 0.8), (29.6, 13.2, 1.35)): globe(u, v, z)
for k in (0, 1):
    for u in (15.8, 19.2, 23.3, 27.3, 30.8):
        z = X.ceiling(k); m = X.over(k, u, 7.25); F.box(m, (u - 0.3, 7.1, z - 0.06), (u + 0.3, 7.4, z), "paint#f1ead8@0.05!0.7", "z+"); kit.light((*F(u, 7.25), z - 0.25), "#ffe2b8", 420, 7.5, "lobby" if k == 0 else "c1") if k == 0 or u in (19.2, 27.3) else None

# ---- The hill of luggage by the door: what those who left in one night could not carry, with tags on every handle.
def luggage():
    r = random.Random(77); cu, cv = 25.15, 14.55; m = on(0, cu, cv); n = 0
    thing("bags", X.at(cu + 0.35, cv + 0.1), 0, 0, 0, 1.7, 1.5, 0.62, lambda m_, w, d, t: None)
    for lv, (cnt, rad) in enumerate(((11, 1.1), (7, 0.75), (4, 0.4), (1, 0.0))):
        for i in range(cnt):
            a = i * math.tau / cnt + lv * 0.5; u, v = cu + 0.35 + rad * math.cos(a) * r.uniform(0.75, 1.05), cv + 0.1 + rad * 0.85 * math.sin(a) * r.uniform(0.75, 1.0); w, d, t = r.uniform(0.45, 0.72), r.uniform(0.32, 0.46), r.uniform(0.2, 0.3); g = Frame(*F(u, v), a + r.uniform(-0.6, 0.6)); z = B0 + lv * 0.25; c = CLOTHS[r.randrange(7)] if r.random() < 0.75 else ("canvas#2b2d30@0.2", "paint#6d4527@0.15", "paint#a9bf3a@0.1")[r.randrange(3)]
            g.box(m, (-w / 2, -d / 2, z), (w / 2, d / 2, z + t), c, "z-"); sheet(m, g, -w / 2 + 0.06, z + t * 0.45, w / 2 - 0.06, z + t * 0.45 + 0.012, -d / 2 - 0.003, SHADOW); g.box(m, (-0.09, -d / 2 - 0.03, z + t * 0.6), (0.09, -d / 2, z + t * 0.6 + 0.03), IRON, "y+"); n += 1
            if n % 2: m.face([g(0.1, -d / 2 - 0.012, z + 0.02), g(0.17, -d / 2 - 0.012, z + 0.03), g(0.16, -d / 2 - 0.012, z + 0.15), g(0.09, -d / 2 - 0.012, z + 0.14)], "paint#ece6d6@0.1", g.way(0, -1))
luggage(); [suitcase(on(0, u, v), X.at(u, v), 0, 0, B0, t, i) for i, (u, v, t) in enumerate(((27.3, 15.2, 0.4), (24.2, 12.9, 1.2), (22.0, 15.2, -0.4), (21.45, 14.9, 0.2)))]; poster(on(0, 26.6, 15.4), wl("v+", D1_, 26.9), 0, 0, B0, ("LEFT LUGGAGE",), ("WE KEEP IT", "COME BACK"), w=0.9, high=0.7, low=1.3)
for u, sd in ((18.2, 5), (20.2, 6), (29.4, 7)): flyers(on(0, u, 15.2), wl("v+", D1_, u), 0, B0, sd, 1.6, 1.0)
art(on(0, 16.0, 15.2), wl("v+", D1_, 16.2), 0, 0, B0 + 1.1, 3, w=0.9, high=1.2, face_=-1); art(on(0, 31.2, 15.2), wl("v+", D1_, 31.4), 0, 0, B0 + 1.1, 1, w=0.9, high=1.2, face_=-1)

# ---- Reception under the gallery: a white counter with a lime front, the keys behind it, the boxes for letters beside.
def counter(m, w, d, t):
    m.box((-w / 2, -d / 2 + 0.06, -t / 2 + 0.1), (w / 2, d / 2, t / 2 - 0.05), WHITEC, "z- z+"); m.box((-w / 2 + 0.02, -d / 2 + 0.12, -t / 2), (w / 2 - 0.02, d / 2, -t / 2 + 0.1), IRON, "z- z+"); m.box((-w / 2 - 0.05, -d / 2, t / 2 - 0.05), (w / 2 + 0.05, d / 2 + 0.03, t / 2), BLOND)
    n = max(2, round(w / 0.5)); g = w / n
    for i in range(n): m.upright([(-w / 2 + g * i + 0.03, -t / 2 + 0.16), (-w / 2 + g * (i + 1) - 0.03, -t / 2 + 0.16), (-w / 2 + g * (i + 1) - 0.03, t / 2 - 0.11), (-w / 2 + g * i + 0.03, t / 2 - 0.11)], -d / 2 + 0.054, "paint#a9bf3a@0.08" if i % 2 else "paint#c9d06a@0.08", -1)
thing("counter", X.at(18.6, 5.75, math.pi), 0, 0, 0, 4.0, 0.7, 1.08, counter); m = on(0, 18.6, 5.0); T_ = B0 + 1.08
for u in (17.6, 19.6): F.box(m, (u - 0.26, 5.6, T_ + 0.12), (u + 0.26, 5.63, T_ + 0.44), "paint#17181a@0.1"); F.box(m, (u - 0.03, 5.6, T_), (u + 0.03, 5.64, T_ + 0.14), IRON, "z- z+")
m.lathe([(0.05, 0), (0.045, 0.03), (0, 0.055)], F(18.5, 5.9, T_), "steel#c9a53c@0.05", 8); swivel(m, X.F, 17.9, 4.7, B0, 0.4); g = wl("v-", 3.36, 18.6); sheet(m, g, -1.3, B0 + 1.0, 1.3, B0 + 2.2, -0.02, BLOND); r = random.Random(4)
for i in range(16):
    for j in range(5):
        if r.random() < 0.6: x, y = -1.18 + i * 0.157, B0 + 1.15 + j * 0.2; m.face([g(x - 0.02, -0.026, y), g(x + 0.02, -0.026, y), g(x + 0.006, -0.026, y + 0.1), g(x - 0.006, -0.026, y + 0.1)], "steel#c9a53c@0.05" if r.random() < 0.7 else "paint#a3b04a@0.1", g.way(0, -1))
small(m, "THE COLLAGE INN", g(0, -0.012, B0 + 2.32), 0.2, "paint#6f7a2c@0.12", g.way(1, 0), fit=2.6); clock(m, wl("v-", 3.36, 16.7), 0, 0, B0, 2.1)
def boxes(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "steel#a5a7a6@0.12", "z- y+"); n, rows = 7, 9; c, h_ = w / n, (t - 0.1) / rows
    for i in range(n + 1): x = -w / 2 + c * i; m.upright([(x - 0.01, -t / 2), (x + 0.01, -t / 2), (x + 0.01, t / 2), (x - 0.01, t / 2)], -d / 2 - 0.006, "paint#55585a@0.1", -1)
    for j in range(rows + 1): z = -t / 2 + 0.05 + h_ * j; m.upright([(-w / 2, z - 0.007), (w / 2, z - 0.007), (w / 2, z + 0.007), (-w / 2, z + 0.007)], -d / 2 - 0.005, "paint#55585a@0.1", -1)
    for i in range(n):
        for j in range(rows): x, z = -w / 2 + c * (i + 0.8), -t / 2 + 0.05 + h_ * (j + 0.42); m.face([(x - 0.012, -d / 2 - 0.005, z), (x, -d / 2 - 0.005, z - 0.014), (x + 0.012, -d / 2 - 0.005, z), (x, -d / 2 - 0.005, z + 0.014)], "paint#33363a@0", (0, -1, 0))
thing("mail", wl("u+", M[6] - 0.06, 4.8), 0, -0.18, 0, 2.2, 0.34, 1.9, boxes, build="metalSheet")
# The office behind it.
fit.desk(X.F, 16.6, 0.2, 0, seed=3); fit.desk(X.F, 19.2, 0.4, 0, seed=8); fit.cabinet(wl("v-", D0_, 17.6), 0, 0, 3, 1.35); thing("rack", wl("u+", M[6] - 0.06, 1.0), 0, -0.24, 0, 2.6, 0.42, 1.95, shelving(9), build="steelColumn"); flyers(on(0, 18, 3), wl("v+", 3.24, 18.0), 0, B0, 33, 1.8, 1.0); [carton(on(0, 20, 2), X.F, u, v, B0 + e, w, 0.35, t_, q) for u, v, e, w, t_, q in ((19.8, 2.6, 0, 0.5, 0.4, 0.1), (20.0, 2.55, 0.4, 0.4, 0.3, 0.3))]

# ---- The corner by the lifts where those who stayed eat, watch and play.
g7 = X.at((M[7] + M[9]) / 2, D0_); W7, D7 = M[9] - M[7] - 0.12, C0 - D0_; A, B = COMMON.side(g7, W7, -1), COMMON.side(g7, W7, 1); [vending(h, f"c.vend{i}", A, a, -0.02, B0, 0, kd, on=i == 0) for i, (a, kd) in enumerate(((3.0, "snack"), (4.05, "drink")))]; telly(on(0, 27, 0), X.at(27.4, D0_, math.pi), 0, B0, 1.7, True, 1.2)
rug(on(0, 27.4, 0.6), X.F, 27.4, 0.9, B0, 3.0, 2.4, "carpet#6f7158@0.2"); sofa_(X.at(27.4, 2.1), 0, 0, 2.4); thing("table", X.F, 27.4, 0.9, 0, 1.0, 0.55, 0.42, low_table); [fit.round(*F(u, v), 0, 0.5, 3) for u, v in ((31.0, 4.9),)]; sofa_(X.at(30.6, 0.6), 0, 0, 1.5, -math.pi / 2)
fairy_lights(on(0, 27, 0), X.at(0, D0_ + 0.004), M[7] + 0.4, M[9] - 0.4, 0, B0 + 2.45, 3, True, 1); kit.light((*F(27.6, 1.6), B0 + 2.1), "#ffcf96", 520, 7, "lobby"); kit.light((*F(18.6, 4.6), B0 + 2.2), "#ffe2b8", 480, 6.5, "lobby"); kit.light((*F(18, 1), B0 + 2.2), "#ffe2b8", 420, 6, "lobby")

# ---- East: laundry, games, kitchen, the way out past the bins.
room_ = lambda sd, a, c: (X.at((M[a] + M[c]) / 2, D1_, math.pi) if sd > 0 else X.at((M[a] + M[c]) / 2, D0_), M[c] - M[a] - 0.12 - (0.24 if c == 13 or a == 0 else 0), C0 - 0.06 - D0_)
def lamps0(R, d, at=(0.28, 0.72), on_=(1, 1), w=0.0):
    for t, o in zip(at, on_): COMMON.lamp(R, w, d * t, 0, 520, on=bool(o))
R, w, d = room_(1, 9, 11); A, B = COMMON.side(R, w, -1), COMMON.side(R, w, 1); m = on(0, *((M[9] + M[11]) / 2, 12))  # two rows of white washers back to back would hide a man: they stand along the walls
for i in range(8): thing("washer", A if i < 8 else B, 0.6 + i * 0.7, -0.37, 0, 0.68, 0.7, 0.98, lambda m, a, b_, t, i=i: washer(m, a, b_, t, end=i in (0, 7)), build="metalSheet")
for i in range(3): thing("dryer", B, -(0.6 + i * 0.72), -0.39, 0, 0.7, 0.74, 1.75, lambda m, a, b_, t, i=i: (washer(m, a, b_, t, True, i in (0, 2))), build="metalSheet")
for i in range(3): thing("dryer", B, -(5.3 + i * 0.72), -0.39, 0, 0.7, 0.74, 1.75, lambda m, a, b_, t, i=i: (washer(m, a, b_, t, True, i in (0, 2))), build="metalSheet")
for i in range(6): thing("washer", X.at((M[9] + M[11]) / 2 - 0.35, 0, -math.pi / 2), -(10.6 + i * 0.7), 0, 0, 0.68, 0.7, 0.98, lambda m, a, b_, t, i=i: washer(m, a, b_, t, end=i in (0, 5)), build="metalSheet")
thing("folding", X.at((M[9] + M[11]) / 2 + 0.36, 0, math.pi / 2), 12.35, 0, 0, 4.2, 0.66, 0.9, plain_table("paint#d5d2c8@0.1", IRON)); heap(m, X.F, (M[9] + M[11]) / 2 + 0.4, 12.0, B0 + 0.9, 5, 0.26); [F.box(m, ((M[9] + M[11]) / 2 + 0.2, 13.0, B0 + 0.9 + i * 0.05), ((M[9] + M[11]) / 2 + 0.55, 13.3, B0 + 0.95 + i * 0.05), CLOTHS[i], "z-") for i in range(3)]; heap(m, X.F, M[9] + 1.6, 9.2, B0, 9, 0.24); poster(m, wl("v+", D1_, M[9] + 2.4), 0, 0, B0, ("LAUNDRY",), ("ONE LOAD A DAY",), w=0.8, high=0.7, low=1.35); lamps0(R, d)
R, w, d = room_(1, 11, 13); A, B = COMMON.side(R, w, -1), COMMON.side(R, w, 1); q = (M[11] + M[13]) / 2; thing("pool", X.at(q + 1.2, 12.9), 0, 0, 0, 2.6, 1.42, 0.82, pool_table); thing("tennis", X.at(q - 0.4, 9.95), 0.0, 0, 0, 2.74, 1.52, 0.76, tennis); m = on(0, q, 12)
telly(m, wl("v+", D1_, q - 1.2), 0, B0, 1.5, False, 1.2); sofa_(X.at(q - 1.9, 14.6), 0, 0, 1.6, math.pi / 2); flyers(m, wl("v+", D1_, q + 1.6), 0, B0, 41, 1.6, 0.9); g = wl("u+", LONG - 0.3, 10.2); sheet(m, g, -0.5, B0 + 0.6, 0.5, B0 + 1.9, -0.012, "planks#6d4527@0.1"); [m.beam(g(x, -0.04, B0 + 0.62), g(x, -0.04, B0 + 0.62 + l), 0.025, 0.025, "planks#c9a26a@0.1") for x, l in ((-0.38, 1.4), (-0.2, 1.4), (0.18, 1.4), (0.36, 1.1))]; lamps0(R, d, on_=(1, 0))
R, w, d = room_(-1, 9, 11); q = (M[9] + M[11]) / 2; g = X.at(q - 1.6, D0_, math.pi); thing("units", X.at(q, C0 - 0.06), 1.2 - 2.6, -0.33, 0, 2.8, 0.62, 0.92, pantry(sink=0.3, things=("coffee", "kettle", "microwave", "plates"))); thing("fridge", X.at(q, C0 - 0.06), -3.02, -0.36, 0, 0.75, 0.7, 1.75, fridge, build="metalSheet"); m = on(0, q, 2.6)
thing("long", X.F, q + 0.3, 2.3, 0, 4.2, 0.95, 0.75, plain_table("planks#b98d5c@0.1", BLACKW)); [side_chair(m, X.F, q + 0.3 + u, 2.3 + o * 0.85, B0, (0 if o > 0 else math.pi) + t) for u, o, t in ((-1.6, 1, 0.1), (-0.4, 1, -0.2), (0.9, 1, 0.3), (1.8, 1, 0), (-1.3, -1, 0), (0.2, -1, -0.5), (1.5, -1, 0.1))]; [m.lathe([(0.1, 0), (0.13, 0.05), (0, 0.02)], F(q + u, 2.3 + v, B0 + 0.75), "paint#e9e4d8@0.05", 8) for u, v in ((-1.3, 0.25), (0.0, 0.25), (1.2, 0.22), (0.5, -0.25))]; m.lathe([(0.15, 0), (0.15, 0.2), (0, 0.18)], F(q + 0.5, 2.35, B0 + 0.75), "steel#8b8e90@0.15", 9)
g = wl("u+", LONG - 0.3, 3.4); [thing("bins", X.at(LONG - 0.75, v), 0, 0, 0, 0.62, 0.75, 1.1, lambda m, w_, d_, t, c=c: wheelie(m, w_, d_, t, c), turn=-math.pi / 2) for v, c in ((0.6, "paint#3b5a46@0.3"), (1.45, "paint#3b5a46@0.3"), (2.3, "paint#3a4e6b@0.3"))]; m = on(0, LONG - 1.2, 4); [bin_bag(m, X.F, LONG - 0.7 - 0.25 * (i % 2), 3.4 + i * 0.4, B0) for i in range(4)]; lamps0((room_(-1, 12, 13))[0], d); X.exit(0, MID(12), D0_ + 0.4, along=False, sides=(1,))
# The stair's side of the bins' room and its other wall are the stair's own.

# ---- West: bedding, bicycles, trunks.
R, w, d = room_(-1, 2, 4)
q = (M[2] + M[4]) / 2; [thing("pile", X.at(q - 2.6 + i * 1.3, 0.0), 0, 0, 0, 0.94, 2.0, 0.17 * n, mattresses(n, i), build="woodFloor") for i, n in enumerate((9, 11, 6, 3))]; [thing("pile", X.at(q - 1.9 + i * 2.6, 3.6, math.pi / 2), 0, 0, 0, 0.94, 2.0, 0.17 * n, mattresses(n, i + 5), build="woodFloor") for i, n in enumerate((8, 5))]; m = on(0, q, 3); [m.beam(X.F(q + 2.9 + 0.08 * i, 4.4, B0), X.F(q + 3.1 + 0.08 * i, 4.5, B0 + 1.95), 0.09, 0.025, "lumber#c9a878@0.15") for i in range(3)]; lamps0(room_(-1, 2, 4)[0], d, on_=(0, 1))
class Flat:  # what bicycle() and rack() expect of a street, indoors
    kit = kit
    @staticmethod
    def name(t): Flat.n = getattr(Flat, "n", 0) + 1; return f"c.in.{t}{Flat.n}"
below = lambda x, y: B0
for i in range(3): x, y = F(4.1 + i * 0.95, 14.2); rack(Flat, below, x, y, math.pi / 2)
for i, (n_, tone, lean) in enumerate(((0, "paint#8a3f34@0.2", 0.1), (1, "paint#a3b04a@0.2", -0.1), (2, "paint#3f6b8a@0.2", 0.12))): x, y = F(4.3 + n_ * 0.95, 14.3); bicycle(Flat, below, x, y, math.pi / 2, tone, lean)
x, y = F(3.85, 11.2); bicycle(Flat, below, x, y, math.pi / 2, "paint#6d4a7a@0.2", 0.1)
g = wl("u+", M[2] - 0.06, 9.7); thing("bench", g, 0, -0.33, 0, 1.6, 0.6, 0.9, plain_table("planks#7a5b38@0.25", IRON)); m = on(0, 6.2, 9.6); sheet(m, g, -0.8, B0 + 1.15, 0.8, B0 + 2.0, -0.02, "planks#a9875c@0.2"); [m.beam(g(-0.68 + i * 0.22, -0.04, B0 + 1.3), g(-0.68 + i * 0.22, -0.04, B0 + 1.62 + 0.06 * (i % 3)), 0.03, 0.02, STEEL2 if i % 2 else "paint#a8322b@0.1") for i in range(7)]; lamps0(room_(1, 1, 2)[0], d)
q = (M[2] + M[4]) / 2; [thing("rack", X.at(q + e, 15.79), 0, -0.26, 0, 2.2, 0.46, 1.95, shelving(20 + i), build="steelColumn") for i, e in enumerate((-2.2, 0.2, 2.4))]; r = random.Random(9); m = on(0, q, 12)
for i in range(9): u, v = q - 2.9 + (i % 5) * 1.05, 14.3 if i < 5 else 13.55; w_ = r.uniform(0.7, 0.9); thing("trunk", X.at(u, v), 0, 0, 0, w_, 0.5, 0.46, lambda m_, w, d_, t, c=CLOTHS[i % 7].replace("canvas", "paint"): (m_.box((-w / 2, -d_ / 2, -t / 2), (w / 2, d_ / 2, t / 2), c, "z-"), [m_.box((x - 0.02, -d_ / 2 - 0.008, -t / 2), (x + 0.02, d_ / 2 + 0.008, t / 2 + 0.008), "planks#b98d5c@0.15", "z-") for x in (-w / 2 + 0.12, w / 2 - 0.12)], m_.box((-0.04, -d_ / 2 - 0.02, 0.02), (0.04, -d_ / 2, 0.12), "steel#c9a53c@0.1", "y+")), turn=r.uniform(-0.2, 0.2))
[carton(m, X.F, u, v, B0 + e, 0.5, 0.42, 0.38, t) for u, v, e, t in ((q + 3.0, 11.0, 0, 0.1), (q + 2.95, 10.5, 0, -0.2), (q + 3.0, 10.9, 0.38, 0.3))]; lamps0(room_(1, 2, 4)[0], d, on_=(1, 0))
for j in (1, 3, 9, 11): X.lamp_row(0, MID(j), "base", on=j != 3)
X.lamp_row(0, MID(12), "base")
# Boards along the lower corridor.
for u, v, sd, seed_ in ((5.6, C1, 1, 51), (12.6, C1, 1, 52), (36.8, C1, 1, 53), (43.6, C1, 1, 54), (37.2, C0, -1, 55)): Y_ = X.at(0, v, 0 if sd > 0 else math.pi); flyers(on(0, u, 7.25), Frame(*Y_(0, -0.06), Y_.angle), sd * u, B0, seed_, 1.4)

# ---- The first floor beside the gallery: the office of the hall, with a window on the car park.
q = MID(UTIL); fit.desk(X.at(q - 0.3, 1.9), 0, 0, 1, seed=12, on=True); fit.desk(X.at(q - 0.6, 4.1, math.pi / 2), 0, 0, 1, seed=14); fit.cabinet(X.at(q + 0.6, D0_, math.pi), 0, 0, 1, 1.35); fit.books(wl("u-", M[7] + 0.06, 2.2), 0, 1, w=1.4, high=1.95, seed=4); COMMON.lamp(X.at(q, 0), 0, 2.4, 1, 460); flyers(on(1, q, 3), wl("u+", M[8] - 0.06, 3.4), 0, F1, 61, 1.5, 0.9); thing("arm", X.F, q + 1.2, 0.6, 1, 0.8, 0.78, 0.8, lambda m_, w, d_, t: armchair(m_, w, d_, t, LIMES), turn=-math.pi / 2 - 0.3)
