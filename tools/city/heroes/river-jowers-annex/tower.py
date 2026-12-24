# The tower: stairs in the south third, lanes east and west of a middle walk; north of it the climbing hall, open to the roof.
TREAD, RAIL = "steel#5c5f61@0.35", PLUMD; LE, LW, WS = 1.3, -1.3, 1.22
stair_to(h, "ts.1", (LE, -6.44, F), (LE, -1.9, U), WS, 0, rails=(1,), tread=TREAD); stair_to(h, "ts.2", (LW, -1.9, U), (LW, -6.3, R), WS, 1, rails=(1,), tread=TREAD); stair_to(h, "ts.3", (LE, -6.3, R), (LE, -2.89, G3), WS, 2, rails=(1,), tread=TREAD); stair_to(h, "ts.4", (LW, -2.89, G3), (LW, -6.3, TR), WS, 3, rails=(1,), tread=TREAD)
xi = X - 0.12
g1 = plate(h, "tg.1", [(-xi, -1.9, xi, YC), (-0.68, Y0 + 0.02, 0.68, -1.9)], U, 0.18, "concrete", 1, "tileFloor#6f6a66@0.3", "paint#c9c4b6@0.2", step=5); g2 = plate(h, "tg.2", [(-xi, Y0 + 0.02, xi, -6.3), (-0.68, -6.3, 0.68, YC)], R, 0.18, "concrete", 2, "tileFloor#6f6a66@0.3", "paint#c9c4b6@0.2", step=6); g3 = plate(h, "tg.3", [(-xi, -2.89, xi, YC)], G3, 0.18, "concrete", 3, "tileFloor#6f6a66@0.3", "paint#c9c4b6@0.2", step=5)
for i, x in enumerate((-0.62, 0.62)): [post(h, f"tp.{k}{i}", x, YC - 0.1, a, c, k, 0.07, PLUMD) for k, (a, c) in enumerate(((F, U - 0.18), (U, R - 0.18), (R, G3 - 0.18)))]
for k, g in enumerate((g1, g2, g3)): rest(g, lambda p, k=k: cols_(f"tp.{k}") + nearest([q for q in walls_("tw.") if q.name.split(".")[2] == str(k)], p, 3), 0.5)
fe_ = lambda n, a, c, z, st: fence(h, n, (*a, z), (*c, z), st, material=RAIL)
fe_("tr.1", (-X + 0.22, YC - 0.03), (X - 0.22, YC - 0.03), U, 1); fe_("tr.2", (-0.66, YC - 0.03), (0.66, YC - 0.03), R, 2); fe_("tr.3", (-X + 0.22, YC - 0.03), (X - 0.22, YC - 0.03), G3, 3)
fe_("tr.1e", (0.65, -6.3), (0.65, -1.92), U, 1); fe_("tr.1w", (-0.65, -6.3), (-0.65, -1.92), U, 1); fe_("tr.2e", (0.65, -6.28), (0.65, YC), R, 2); fe_("tr.2w", (-0.65, -6.28), (-0.65, YC), R, 2); fe_("tr.3s", (-0.66, -2.86), (0.68, -2.86), G3, 3)
# ---- Climbing hall: mats, panels full of holds, big volumes that are steps for anyone who jumps, ropes from the ridge.
plate(h, "ch.mat", [(-X + 0.2, 0.95, X - 0.95, Y1 - 1.5)], F + 0.3, 0.3, "woodFloor", 0, "canvas#3a4a5a@0.3", None, step=3.2, supports="tw.f.0,tw.f.1"); [on(0, y).box((-X + 0.2, y - 0.012, F + 0.301), (X - 0.95, y + 0.012, F + 0.306), BLACK) for y in (2.0, 3.0, 4.0, 5.0)]; on(1, 3).box((X - 0.954, 0.95, F), (X - 0.95, Y1 - 1.5, F + 0.3), PLUM)
CR = random.Random(11); HC = ("paint#c9302a@0.1", "paint#e0a528@0.1", "paint#2f7f5a@0.1", "paint#2f6a94@0.1", "paint#e6e2d6@0.1", "paint#8a4a9a@0.1", "paint#1f2123@0.1")
xw = -X + 0.2
for k, (lo, hi) in enumerate(((F + 0.3, U), (U, R), (R, G3), (G3, 11.9))):  # plywood in big fields, each tier its own shape
    for y0, y1, c, d in ((-0.7 if k else 1.0, 1.9, "osb#c3a272@0.15" if k % 2 else TEAL, 0.05), (1.9, 4.7, LEAF if k % 2 else "osb#c3a272@0.15", 0.09), (4.7, 7.3, "osb#c3a272@0.15" if k % 2 else PLUM, 0.06)):
        f, p = TH.at("west", fw((y0 + y1) / 2), (lo + hi) / 2); m = f.mesh(p, True, "holds"); m.box((fw(y0), -0.2 - d, lo), (fw(y1), -0.2, hi - 0.02), c, "y+")
        for i in range(int((y1 - y0) * (hi - lo) * 1.7)):
            y, z = CR.uniform(y0 + 0.1, y1 - 0.1), CR.uniform(lo + 0.1, hi - 0.15); a, w = CR.uniform(0.04, 0.1), CR.uniform(0.03, 0.07); m.box((fw(y - a), -0.2 - d - CR.uniform(0.04, 0.1), z - w), (fw(y + a), -0.2 - d, z + w), HC[int(y * 1.4 + 3) % 7], "y+")
STEPS = ((5.5, 6.9, 2.0, TEAL), (3.8, 5.0, 3.62, PLUM), (2.1, 3.3, 5.24, LEAF), (0.4, 1.6, 6.8, TEAL))
for i, (y0, y1, top, c) in enumerate(STEPS):
    f, p = TH.at("west", fw((y0 + y1) / 2), top - 0.3); q = kit.panel(f"ch.v{i}", "floor", "woodFloor", (xw + 0.48, (y0 + y1) / 2, top - 0.2), 0, 0, (0.86, y1 - y0, 0.4), 1 if top < R else 2, supports=p.name); m = q.mesh((0, 0, 0)); x1 = xw + 0.9; ym = (y0 + y1) / 2
    m.box((xw + 0.05, y0, top - 0.12), (x1, y1, top), c, "z-"); base = [(xw + 0.06, y0 + 0.15, top - 0.95), (xw + 0.06, y1 - 0.15, top - 0.95)]; m.quad(base[0], base[1], (x1, y1, top - 0.12), (x1, y0, top - 0.12), c, (0.7, 0, -0.6)); [m.face([(xw + 0.06, y, top - 0.12), (x1, y, top - 0.12), e], c, (0, o, -0.2)) for y, e, o in ((y0, base[0], -1), (y1, base[1], 1))]; m.box((x1 - 0.22, ym - 0.3, top), (x1 - 0.1, ym - 0.1, top + 0.05), HC[4], "z-")
for i, (y, c) in enumerate(((1.75, HC[0]), (3.55, HC[3]), (5.25, HC[1]), (6.95, HC[2]))): m = b.above(-0.8, y, 10); m.box((-0.95, y - 0.1, 11.45), (-0.7, y + 0.1, 11.75), CHAR); m.beam((-0.82, y, 11.45), (-0.95, y, 0.9), 0.014, 0.014, c, up=(1, 0, 0), caps=False)
solid(h, "ch.box", N, 1.45, 6.6, F, 0.75, 1.0, 1.0, 0, "woodPost", draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.04), "osb#c3a272@0.2", "z-"), m.box((-w / 2, -d / 2, t / 2 - 0.04), (w / 2, d / 2, t / 2), PLUM), [m.lathe([(0.08, 0), (0.1, 0.1), (0.05, 0.16), (0, 0.16)], (x, y, t / 2), HC[4], 8) for x, y in ((-0.15, -0.2), (0.12, 0.15))]))
def shoes(m, w, d, t):
    e = -t / 2; [m.box((-w / 2, -d / 2, e + 0.12 + 0.36 * k), (w / 2, d / 2, e + 0.15 + 0.36 * k), OAK) for k in range(4)]; [m.box((x - 0.02, -d / 2, e), (x + 0.02, d / 2, t / 2), OAK, "z-") for x in (-w / 2 + 0.02, 0, w / 2 - 0.02)]; r = random.Random(4)
    for k in range(4):
        for i in range(int(w / 0.15)):
            if r.random() < 0.8: x = -w / 2 + 0.1 + i * 0.15; m.box((x - 0.045, -d / 2 + 0.03, e + 0.15 + 0.36 * k), (x + 0.045, d / 2 - 0.05, e + 0.24 + 0.36 * k), r.choice(HC), "z-")
solid(h, "ch.shoes", E_, *sgn(E_, X - 0.4, 1.85), F, 1.3, 0.3, 1.5, 0, "woodPost", draw=shoes); solid(h, "ch.bench", E_, *sgn(E_, X - 0.45, 4.6), F, 1.6, 0.4, 0.45, 0, "woodPost", draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, t / 2 - 0.06), (w / 2, d / 2, t / 2), OAK), [m.box((x - 0.04, -d / 2 + 0.03, -t / 2), (x + 0.04, d / 2 - 0.03, t / 2 - 0.06), CHAR, "z-") for x in (-0.6, 0.6)]))
f, p = TH.at("south", X + 1.0, 1.5); m = on(1.2, -7); poster(m, S_, *sgn(S_, 1.3, Y0 + 0.2), F, ("BEFORE YOU CLIMB",), ("KNOT", "PARTNER", "MAT", "THEN UP"), 0.7, 1.0, CREAM, PLUMD); extinguisher(on(-1.4, -7), W_, *sgn(W_, -X + 0.2, -6.9), F)
# ---- Under the stairs a store; on each gallery something to look at, and a number as tall as a person.
lockers(h, "tl.0", W_, *sorted((sgn(W_, 0, -5.8)[0], sgn(W_, 0, -2.4)[0])), sgn(W_, -X + 0.2, 0)[1], F, 0, PLUM, 1.85, (2, 5), 3)
for i, (z, t_) in enumerate(((F, "0"), (U, "1"), (R, "2"), (G3, "3"))): f, p = TH.at("east", fe(-1.5), z + 1.2); m = f.mesh(p, True, "number"); small(m, t_, (fe(-1.45), -0.204, z + 0.9), 1.3, (PLUM, LEAF, TEAL, PLUM)[i], (1, 0, 0), fit=0.8)
bench_ = lambda n, F_, x, y, z, st, w=1.3: solid(h, n, F_, *sgn(F_, x, y), z, w, 0.4, 0.45, st, "woodPost", draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, t / 2 - 0.06), (w / 2, d / 2, t / 2), OAK), [m.box((x_ - 0.04, -d / 2 + 0.03, -t / 2), (x_ + 0.04, d / 2 - 0.03, t / 2 - 0.06), CHAR, "z-") for x_ in (-w / 2 + 0.15, w / 2 - 0.15)]))
bench_("tb.3", S_, 0.0, -1.2, G3, 3); m = b.on(-1.5, -2, G3); plant(m, -1.6, -1.25, G3, 1.1, 0.2, 4); pins(m, W_, *sgn(W_, -X + 0.2, -2.2), G3, 1.3, 0.9, 3); m = b.on(-1.2, -1.6, U); poster(m, W_, *sgn(W_, -X + 0.2, -1.5), U, ("THE WALL",), ("11 METERS", "84 WAYS UP", "ONE WAY DOWN"), 0.7, 0.9, CREAM, PLUMD)
for x, y, z, c, k in ((0.9, 3.2, 11.6, "climb", 1300), (0.9, 6.2, 11.6, "climb", 1300), (0.0, -1.5, U - 0.2, "stairs", 360), (0.0, -1.5, R - 0.2, "stairs", 360), (0.0, -2.0, G3 - 0.2, "stairs", 360), (0.0, -2.0, 11.9, "stairs", 460), (0.0, -5.2, U - 0.2, "stairs", 320), (0.0, -5.0, R - 0.2, "stairs", 320)): (highbay(h, x, y, z, c, k, 15) if k > 1000 else tube_lamp(h, x, y, z, c, "y", candela=k))
# ---- Tower roof: rails, the winch beam over the street, the machine that breathes for the hall, a bench: the best view to the river.
ra = [(-X + 0.06, Y0 + 0.06), (X - 0.06, Y0 + 0.06), (X - 0.06, Y1 - 0.06), (-X + 0.06, Y1 - 0.06)]
for i, (a, c) in enumerate(zip(ra, ra[1:] + ra[:1])): k = max(1, round(math.dist(a, c) / 3.8)); [fence(h, f"rr.{i}{j}", (*[a[t] + (c[t] - a[t]) * j / k for t in (0, 1)], TR), (*[a[t] + (c[t] - a[t]) * (j + 1) / k for t in (0, 1)], TR), 5, 1.1, RAIL) for j in range(k)]
fence(h, "rr.h0", (-0.65, -6.25, TR), (-0.65, -2.77, TR), 5, material=RAIL); fence(h, "rr.h1", (-X + 0.22, -2.77, TR), (-0.68, -2.77, TR), 5, material=RAIL)
rooftop(h, "rt.ac", 0.4, 1.0, TR, 2.0, 1.3, 1.25, 5); bench_("rt.b", E_, X - 0.6, 5.6, TR, 5, 1.8)
q = kit.panel("rt.beam", "parapet", "steelColumn", (1.25, -5.5, TR + 1.1), 0, 0, (1.2, 2.2, 0.3), 5); m = q.mesh((0.9, -5.5, TR)); [m.beam((x, 0, 0), (x, 0, 2.1), 0.1, 0.1, YELLOW) for x in (-0.15, 0.75)]; m.box((-0.5, -0.07, 2.0), (2.4, 0.07, 2.2), YELLOW); m.box((1.9, -0.12, 1.7), (2.2, 0.12, 2.0), CHAR); m.beam((2.05, 0, 1.7), (2.05, 0, 0.5), 0.015, 0.015, STEEL)
# ---- Names and lamps outside.
m, G_ = outer(TH, "north", X, 11.9); G_.box(m, (-1.9, -0.09, 11.86), (1.9, -0.01, 12.3), PLUMD); small(m, "CLIMB", G_(0, -0.095, 11.93), 0.3, CREAM, G_.way(1, 0), fit=3.0)
for k, ch in enumerate("TOWERS"): m, G_ = outer(TH, "east", fe(-3.1), 11.4 - 1.25 * k); small(m, ch, G_(0.9, -0.03, 11.0 - 1.28 * k), 0.95, PLUMD, G_.way(1, 0), fit=1.0)
sconce(h, TH, "north", X, 2.95, "doors"); sconce(h, TH, "east", fe(-3.2), 2.9, "doors"); sconce(h, TH, "west", fw(0.2), 2.9, "doors")

# A mural on the blind side: three ridges with a sun, painted panel by panel so that a hole takes its piece along.
ridge = lambda pts, q: next(a[1] + (c[1] - a[1]) * (q - a[0]) / (c[0] - a[0]) for a, c in zip(pts, pts[1:]) if a[0] <= q <= c[0])
RIDGES = (([(0, 6.0), (3.0, 9.6), (5.2, 7.2), (9.4, 11.4), (12.4, 8.4), (15.2, 10.2)], "paint#8f7aa8@0.3"), ([(0, 7.6), (2.4, 5.6), (6.4, 9.2), (10.2, 6.2), (13.0, 8.0), (15.2, 6.4)], PLUM), ([(0, 4.6), (4.2, 6.6), (7.6, 4.4), (12.0, 6.0), (15.2, 4.2)], TEAL))
for k, (lo, hi) in enumerate(((3.64, R), (R, G3), (G3, TR - 0.1))):
    for i in range(24):
        a, c = 15.2 * i / 24, 15.2 * (i + 1) / 24; f, p = TH.at("west", (a + c) / 2, (lo + hi) / 2); m = f.mesh(p, False, "mural")
        for j, (line, colour) in enumerate(RIDGES):
            za, zc, o = ridge(line, a), ridge(line, c), 0.006 + 0.004 * j; at = lambda z: a + (c - a) * (z - za) / (zc - za); cut = lambda z: [(at(z), z)] if (za - z) * (zc - z) < 0 else []
            top = [(a, min(za, hi))] * (za > lo) + sorted(cut(lo) + cut(hi)) + [(c, min(zc, hi))] * (zc > lo)
            if len(top) > 1: m.face([(q, o, z) for q, z in ([(a, lo)] * (za > lo) + top + [(c, lo)] * (zc > lo))], colour, (0, 1, 0))
f, p = TH.at("west", 6.2, 10.9); f.mesh(p, False, "mural").face([(6.2 + 0.75 * math.cos(q * math.pi / 9), 0.005, 10.95 + 0.75 * math.sin(q * math.pi / 9)) for q in range(18)], LEAF, (0, 1, 0))
