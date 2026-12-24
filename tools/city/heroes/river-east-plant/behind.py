# Behind and above: the red roof with the white mains, the yard with two cooling towers, the generator, the pump shed and its cellar.
# ---- The yard: a paved strip level with the roof, cut into the slope.
YX = -15.6
for q in ((YX, -5.4, -X, 29.2), (-9.6, -21.2, -X, -5.4), (-9.6, -29.2, -X, -21.2)): s.pad(*q, T, 0.5, OLDC, CONC, cut=5.2)
CUT.append(cut_box(kit, YX + 0.4, -5.4, -X - 2.4, 28.8, T - 0.3))
SX = [(-9.55, -5.6), (-9.55, -12.0), (-9.55, -21.3)]
s.wall(SX, T - 0.6, [3.9, 4.9, 4.9], 0.3, CONC); s.wall([(-15.7, -5.5), (-9.7, -5.5)], T - 0.6, [5.2, 4.2], 0.3, CONC); s.wall([(-15.7, -5.3), (-15.7, 6.0), (-15.7, 13.0)], T - 0.6, [5.2, 3.4, 3.3], 0.3, CONC)
# ---- Two cooling towers of three cells. The north one rains; the south one stands dry and open.
SLAT = "corrugated#c4c9c4@0.35"
def tower(tag, y0, y1, wet):
    x0, x1, zt = -14.6, -7.6, T + 4.2; L = y1 - y0; cells = [y0 + L * (i + 0.5) / 3 for i in range(3)]; lv = lambda at: louvres(at, L / 3 - 0.7, 1.5, T + 0.45, solid="paint#8d9a96@0.35")
    W = Walls(h, tag, [("north", (x0, y1)), ("east", (x1, y1)), ("south", (x1, y0)), ("west", (x0, y0))], {"east": [lv(L * (i + 0.5) / 3) for i in range(3)], "west": [lv(L * (i + 0.5) / 3) for i in range(3)], "south": [way(1.4, T, 1.2, 2.2, **STEELD)], "north": [way(5.6, T, 1.2, 2.2, **STEELD)]},
        [(0.35, zt, 0)], [(0.35, T + 0.4, CONC, 0.05), (T + 0.4, zt - 0.35, SLAT, 0.0), (zt - 0.35, zt, "paint#8d9a96@0.35", 0.05)], [(T, T + 2.2, "paint#7d8a86@0.4"), (T + 2.2, zt, "canvas#6f7f74@0.6")], 0.14, "metalSheet", None, 3.9)
    plate(h, f"{tag}.f", [(x0, y0, x1, y1)], T + 0.02, 0.25, "slab", 0, "steel#4f5557@0.4", None, step=5.2); made = plate(h, f"{tag}.d", [(x0, y0, x1, y1)], zt, 0.14, "steelDeck", 1, "steel#8b8f8e@0.4", "planks#6f6a55@0.6", kind="roof", shown=True, step=4.4); rest(made, lambda p: nearest(walls_(f"{tag}."), p, 4), 0.55); h.lids.append(([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], zt, "steel#8b8f8e@0.4"))
    for i, y in enumerate(cells):  # the pool under the grating, the fill, the spray, the fan with its stack
        m = b.on(-11, y, T + 0.02); gx = [(x0 + 1.9, x1 - 1.9)]; m.box((x0 + 1.9, y - L / 6 + 0.35, T + 0.03), (x1 - 1.9, y + L / 6 - 0.35, T + 0.05), "paint#2f4a4a@0.02" if wet else "concreteWorn#8a8474@0.7", "z-"); [m.box((x, y - L / 6 + 0.3, T + 0.05), (x + 0.05, y + L / 6 - 0.3, T + 0.08), STEEL, "z-") for x in (x0 + 2.4, -11.1, x1 - 2.4)]
        [m.box((x0 + 0.3 + k * 0.42, y - L / 6 + 0.2, T + 2.5), (x0 + 0.36 + k * 0.42, y + L / 6 - 0.2, T + 3.3), "canvas#7f8a70@0.6" if wet else "canvas#a59c82@0.6") for k in range(16)]; [m.tube((x0 + 0.3, y + o, T + 3.5), (x1 - 0.3, y + o, T + 3.5), 0.06, "paint#e6e6df@0.4", 6) for o in (-0.9, 0.9)]
        if wet: q = random.Random(i); [m.beam((x_, y_, T + 0.06), (x_ + 0.02, y_, T + 2.45), 0.006, 0.006, "paint#b9d0d4@0!0.15", caps=False) for x_, y_ in ((q.uniform(x0 + 1.9, x1 - 1.9), q.uniform(y - 1.5, y + 1.5)) for _ in range(34))]
        p = kit.panel(f"{tag}.fan{i}", "parapet", "metalSheet", (-11.1, y, zt + 0.45), 0, 0, (2.9, 0.9, 2.9), 2); m = p.mesh((-11.1, y, zt)); m.lathe([(1.45, 0), (1.32, 0.45), (1.42, 0.9), (1.36, 0.9), (1.27, 0.45), (1.3, 0.05)], (0, 0, 0), "paint#d3d6cf@0.3", 18); m.face([(1.28 * math.cos(k * math.pi / 8), 1.28 * math.sin(k * math.pi / 8), 0.3) for k in range(16)], BLACK, (0, 0, 1)); m.tube((0, 0, 0.3), (0, 0, 0.62), 0.2, CHAR, 8)
        for k in range(5): a = k * 2 * math.pi / 5 + i; c, n_ = math.cos(a), math.sin(a); m.quad((0.18 * c - 0.1 * n_, 0.18 * n_ + 0.1 * c, 0.6), (1.22 * c - 0.18 * n_, 1.22 * n_ + 0.18 * c, 0.6), (1.22 * c + 0.18 * n_, 1.22 * n_ - 0.18 * c, 0.48), (0.18 * c + 0.1 * n_, 0.18 * n_ - 0.1 * c, 0.48), "paint#8d9490@0.3", (0, 0, 1))
        [m.beam((1.38 * math.cos(a), 1.38 * math.sin(a), 0.92), (-1.38 * math.cos(a), -1.38 * math.sin(a), 0.92), 0.03, 0.03, CHAR) for a in (0.4, 1.45, 2.5)]
    yo_, yb = (y1 - 0.05, y0 + 0.05) if wet else (y0 + 0.05, y1 - 0.05)  # the outer end, the end at the bridge
    for a, c in (((x0 + 0.05, y0 + 0.05), (x0 + 0.05, y1 - 0.05)), ((x0 + 0.05, yo_), (x1 - 0.05, yo_)), ((x1 - 0.05, y0 + 0.05), (x1 - 0.05, y1 - 0.05)), ((-13.2, yb), (x1 - 0.05, yb))):
        n = max(1, round(math.dist(a, c) / 4.2)); [fence(h, f"{tag}.r{a[0]:.0f}{a[1]:.0f}{c[0]:.0f}{i}", (*(a[k] + (c[k] - a[k]) * i / n for k in (0, 1)), zt), (*(a[k] + (c[k] - a[k]) * (i + 1) / n for k in (0, 1)), zt), 2) for i in range(n)]
    for y in cells:
        for x, o in ((x0 + 0.22, 1), (x1 - 0.22, -1)): m = b.on(x + o, y, T + 0.02); [m.beam((x, y - L / 6 + 0.38, T + 0.52 + k * 0.2), (x, y + L / 6 - 0.38, T + 0.52 + k * 0.2), 0.1, 0.03, "paint#8d9a96@0.4", caps=False) for k in range(8)]; m.box((x - 0.04, y - 0.03, T + 0.45), (x + 0.04, y + 0.03, T + 1.95), CHAR)
    return W
T1 = tower("t1", 15.6, 28.2, True); T2 = tower("t2", -4.4, 8.2, False)
# Two steel stairs in the gap between the towers lead to one bridge from deck to deck.
ZT = T + 4.2; BY = (8.2, 10.7, 13.1, 15.6)
for i, y in enumerate(BY[1:3]): [post(h, f"tb.p{i}{t}", x, y, T, ZT - 0.1, 0, 0.07) for t, x in (("a", -14.5), ("b", -13.4))]
grate(h, "tb.g", -14.6, 8.2, -13.3, 15.6, ZT, 1, ["tb.p0a", "tb.p0b", "tb.p1a", "tb.p1b"], step=8.0)
for i, y in enumerate((10.0, 13.8)): stair_to(h, f"tb.s{i}", (-7.9, y, T), (-13.3, y, ZT), 1.15, 0)
[fence(h, f"tb.r{i}", (-13.34, y0, ZT), (-13.34, y1, ZT), 1, supports="tb.g.0") for i, (y0, y1) in enumerate(((8.2, 9.4), (10.6, 13.2), (14.4, 15.6)))]; fence(h, "tb.w", (-14.56, 8.2, ZT), (-14.56, 15.6, ZT), 1, supports="tb.g.0")
# Two circulating pumps under the bridge and the valves of the headers.
for i, y in enumerate((11.1, 12.7)): pump(h, f"tb.m{i}", N, -10.6, y, T, 0, (COLD, HOT)[i])
# ---- The white mains: out of the towers, over the walk, along the whole roof.
MX, MZ = -2.2, R + 0.62
def run(name, a, c, r, st, supports=None, stands=()):
    along = abs(a[1] - c[1]) > abs(a[0] - c[0]); l = math.dist(a, c); mid = tuple((a[i] + c[i]) / 2 for i in range(3)); p = kit.panel(name, "parapet", "metalSheet", mid, math.pi / 2 if along else 0, 0, (l, 2 * r, 2 * r), st, supports=supports); m = p.mesh(None)
    m.tube((-l / 2, 0, 0), (l / 2, 0, 0), r, PIPEW, 12, caps=False); n = max(1, round(l / 2.4)); [m.tube((-l / 2 + l * k / n - 0.04, 0, 0), (-l / 2 + l * k / n + 0.04, 0, 0), r + 0.05, PIPEW, 12) for k in range(n + 1)]
    for k in stands: m.box((-l / 2 + k - 0.06, -r, -(a[2] - R)), (-l / 2 + k + 0.06, r, -r * 0.8), CHAR, "z-")
for i, (y0, y1) in enumerate(((-32.2, -27.0), (-25.4, -20.2), (-20.2, -15.0), (-15.0, -10.0), (-10.0, -5.0), (-3.4, 1.8), (1.8, 7.0), (7.0, 12.2), (13.8, 19.0), (19.0, 25.2))):
    run(f"rm.{i}", (MX, y0, MZ), (MX, y1, MZ), 0.27, 2, stands=(0.8, y1 - y0 - 0.8))
for i, y in enumerate((-26.2, -4.2, 13.0)):  # where one must cross, the main dives over a stile
    p = kit.panel(f"rs.{i}", "floor", "steelDeck", (MX, y, R + 1.16), 0, 0, (0.9, 1.2, 0.08), 2); m = p.mesh((MX, y, R)); m.box((-0.45, -0.6, 1.12), (0.45, 0.6, 1.2), "steel#5c5f61@0.35"); [m.beam((o * 0.42, q, 0), (o * 0.42, q, 1.14), 0.05, 0.05, YELLOW) for o in (-1, 1) for q in (-0.56, 0.56)]; run(f"rm.x{i}", (MX, y - 0.8, MZ), (MX, y + 0.8, MZ), 0.27, 2)
    p.props["supports"] = f"rm.x{i}"
    for o in (-1, 1): h.inside.stairs(f"rs.{i}{o}", (MX + o * 2.08, y, R), (MX + o * 0.45, y, R + 1.2), 1.1, 2, "steel#6b6e70@0.3", CHAR, under=CHAR, build="steelDeck", stringer=YELLOW)
HZ = T + 2.75
for i, y in enumerate((24.8, 19.4, 5.6, -1.6)):
    q = "t1" if y > 10 else "t2"; near_wall = nearest(walls_(f"{q}.east"), type("o", (), {"center": (-7.6, y, 0)}), 1)[0].name
    post(h, f"rh.p{i}", -4.4, y, R, HZ - 0.3, 2, 0.06); run(f"rh.{i}", (-7.62, y, HZ), (MX - 0.2, y, HZ), 0.24, 3, supports=f"rh.p{i},{near_wall}"); m = b.above(MX, y, R + 0.1); pipe(m, [(MX - 0.25, y, HZ), (MX, y, HZ), (MX, y, MZ + 0.2)], 0.24, PIPEW, 12); wheel(m, (MX, y, HZ + 0.24), (0, 0, 1), 0.2)
roof_ = lambda x, y: nearest([q for q in kit.panels if q.name.startswith("ha.r.")], type("o", (), {"center": (x, y, R)}), 1)[0].name
for p in kit.panels:
    if p.name.startswith("rm."): p.props["supports"] = roof_(*p.center[:2])
# What else grows on a flat roof: two air handlers, hooded vents, the bench of the men on shift with their herbs.
rooftop(h, "rt.a", 2.6, 24.0, R, 2.2, 1.6, 1.3, storey=2); rooftop(h, "rt.b", 2.4, -15.0, R, 2.2, 1.6, 1.3, storey=2, turn=math.pi / 2)
for i, (x, y) in enumerate(((3.4, 10.6), (3.4, 4.0), (0.6, 17.0), (2.6, -22.4))): solid(h, f"rt.v{i}", N, x, y, R, 0.7, 0.7, 0.9, 2, "metalSheet", draw=lambda m, w, d, t: (m.tube((0, 0, -t / 2), (0, 0, t / 2 - 0.25), 0.2, ZINC, 9), m.lathe([(0.36, t - 0.35), (0.36, t - 0.25), (0.0, t)], (0, 0, -t / 2), ZINC, 9)))
picnic(h, "rt.table", 1.6, 29.6, R, 0.2); kit.panels[-1].props["supports"] = roof_(1.6, 29.6)
for i, x in enumerate((-3.4, -2.2, -1.0)):
    solid(h, f"rt.h{i}", N, x, 32.4, R, 1.0, 0.6, 0.5, 2, "metalSheet", draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), ZINC, "z-"),)); m = b.above(x, 32.4, R); plant(m, x - 0.2, 32.4, R + 0.45, 0.45, 0.2, seed=i); plant(m, x + 0.25, 32.4, R + 0.45, 0.35, 0.18, seed=i + 7)
# ---- Generator in its container, transformer behind a fence, a bench for pipes.
def generator(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2 + 0.15), (w / 2, d / 2, t / 2), "paint#c9ccc2@0.3", "z-"); m.box((-w / 2, -d / 2 + 0.05, -t / 2), (w / 2, d / 2 - 0.05, -t / 2 + 0.15), CHAR, "z-"); m.tube((w / 2 - 0.7, 0, t / 2), (w / 2 - 0.7, 0, t / 2 + 0.75), 0.11, RUST, 8)
    for o in (-1, 1): [m.box((x0, o * d / 2 - 0.012, -0.55), (x0 + 0.9, o * d / 2 + 0.012, 0.75), "paint#b4b8ae@0.35", ("y-" if o > 0 else "y+")) for x0 in (-1.9, -0.9, 0.4)]; [m.box((-1.75, o * d / 2 - 0.02, -0.4 + k * 0.15), (-1.15, o * d / 2 + 0.02, -0.33 + k * 0.15), CHAR) for k in range(7)]
    m.text("STANDBY POWER", (0.9, -d / 2 - 0.014, 0.95), 0.2, "paint#a8281e@0.1", 0.0, right=(1, 0, 0), fit=2.0)
solid(h, "yd.gen", E_, *sgn(E_, -8.2, -10.6), T, 4.6, 1.5, 2.2, 0, "metalSheet", draw=generator)
def transformer(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.4), "paint#6f7d6c@0.35", "z-"); [m.box((o * w / 2 - 0.02, -d / 2 + 0.1 + i * 0.16, -t / 2 + 0.25), (o * w / 2 + 0.2 * o, -d / 2 + 0.14 + i * 0.16, t / 2 - 0.6), "paint#64725f@0.35") for o in (-1, 1) for i in range(7)]; [m.lathe([(0.06, 0), (0.1, 0.06), (0.06, 0.12), (0.1, 0.18), (0.06, 0.24), (0.1, 0.3), (0.03, 0.4)], (x, 0, t / 2 - 0.4), "paint#6b3a26@0.1", 8) for x in (-0.4, 0, 0.4)]
solid(h, "yd.tr", N, -8.0, -18.0, T, 1.4, 1.3, 1.7, 0, "metalSheet", draw=transformer)
for i, (a, c) in enumerate((((-9.3, -16.2), (-7.0, -16.2)), ((-7.0, -16.2), (-7.0, -19.9)), ((-7.0, -19.9), (-9.3, -19.9)))): chain(h, f"yd.f{i}", (*a, T), (*c, T), 2.0)
# ---- The pump shed over its cellar: from here the pipes go under the yard to the hall.
QX0, QY0, QX1, QY1, SF = -12.75, -35.6, -6.55, -29.55, 2.52; SE = SF + 2.55
PS = Walls(h, "ps", [("north", (QX0, QY1)), ("east", (QX1, QY1)), ("south", (QX1, QY0)), ("west", (QX0, QY0))], {
    "east": [hole(1.65, 1.6, 2.3, F0), way(2.4, SF, 1.2, 2.2, **STEELD), louvres(4.7, 1.2, 1.0, SF + 1.0)], "north": [way(4.4, SF, 1.2, 2.2, **STEELD)], "south": [win(3.1, 2.0, 0.8, SF + 1.2, 2, 1, frame=CHAR)], "west": []},
    [(-3.4, SF - 0.3, 0), (SF - 0.3, SE, 1)], [(-3.4, SF - 0.02, CONC, 0.04), (SF - 0.02, SE, "brickTan#a98d70@0.35", 0.0)], [(F0, SF - 0.3, OLDC), (SF - 0.3, SE, PLAST)], 0.25, "block", None, 3.2)
plate(h, "ps.b", [(QX0, QY0, QX1, QY1)], F0, 0.3, "slab", 0, OLDC, None, step=6.4); HO = (QX0 + 0.25, -33.75, QX0 + 1.6, -30.65)
[post(h, f"ps.c{i}", x, y, F0, SF - 0.3, 0, 0.11, "concrete#b9b4a6@0.35") for i, (x, y) in enumerate(((-11.0, -32.9), (-11.0, -30.3), (-8.4, -32.6)))]
made = plate(h, "ps.f", [(QX0, QY0, QX1, QY1)], SF, 0.28, "concrete", 1, OLDC, CONC, holes=[HO], step=3.3); rest(made, lambda p: nearest(cols_("ps.c"), p, 2) + nearest(walls_("ps.north.0", "ps.east.0", "ps.south.0", "ps.west.0"), p, 2), 0.55)
made = flat_roof(h, "ps.r", [(QX0 - 0.3, QY0 - 0.3, QX1 + 0.3, QY1 + 0.3)], SE + 0.18, 2, "gravelRoof#c0a79a@0.4", "drywall#d9d6cb@0.2", thick=0.18, step=3.6); rest(made, lambda p: nearest(walls_("ps.north.1", "ps.east.1", "ps.south.1", "ps.west.1"), p, 3), 0.6)
plate(h, "ps.l", [(QX0 + 0.25, QY0 + 0.25, QX0 + 1.65, QY0 + 1.75)], 0.15, 0.2, "concrete", 0, OLDC, CONC, step=3); [post(h, f"ps.lp{i}", x, y, F0, -0.05, 0, 0.09, "concrete#b9b4a6@0.35") for i, (x, y) in enumerate(((-11.2, -34.0), (-12.35, -34.0)))]
stair_to(h, "ps.s0", (-7.5, -34.6, F0), (-11.1, -34.6, 0.15), 1.15, 0, rails=(-1,)); stair_to(h, "ps.s1", (-11.85, -33.85, 0.15), (-11.85, -30.65, SF), 1.15, 0, rails=(-1,)); fence(h, "ps.fe0", (HO[2] + 0.04, HO[1], SF), (HO[2] + 0.04, HO[3], SF), 1); fence(h, "ps.fe1", (HO[0], HO[1] - 0.04, SF), (HO[2], HO[1] - 0.04, SF), 1)
iwall(h, "ps.t0", (-6.6, -32.05), (-5.0, -32.05), [(F0, 0.6, 0)], [], [(F0, 0.6, OLDC)], [(F0, 0.6, CONC)], 0.2, "block", base=None); iwall(h, "ps.t1", (-5.0, -30.35), (-6.6, -30.35), [(F0, 0.6, 0)], [], [(F0, 0.6, OLDC)], [(F0, 0.6, CONC)], 0.2, "block", base=None)
plate(h, "ps.tf", [(-6.6, -32.1, -4.9, -30.3)], F0, 0.25, "slab", 0, OLDC, None, step=6); plate(h, "ps.tr", [(-6.6, -32.1, -4.9, -30.3)], 0.65, 0.2, "concrete", 1, CONC, OLDC, step=6, kind="roof")
# Upstairs three pumps for the towers' make-up water and the dosing cans; below the sump with its float, and a chair.
for i, x in enumerate((-9.9, -8.3)): pump(h, f"ps.m{i}", E_, *sgn(E_, x, -33.7), SF, 1, (COLD, "paint#5b7f6a@0.3")[i])
for i, (x, y) in enumerate(((-7.1, -35.0), (-7.8, -35.0), (-8.5, -35.0))): drum(b.on(x, y, SF), x, y, SF, ("paint#3f78a8@0.2", "paint#e0d9c4@0.2", "paint#3f78a8@0.2")[i])
board(b.on(-9, -30, SF), S_, *sgn(S_, -9.6, QY0 + 0.27), SF, 1.5, 0.6, ["CHLORINE: OPEN THE", "WINDOW FIRST"], "paint#d9b13a@0.1", BLACK, 0.13, 1.7)
basin(h, "ps.sump", -9.3, -32.9, F0, 0.7, 0.55, 0, CONC, "paint#26383a@0.02"); m = b.on(-9, -31, F0); pipe(m, [(-5.2, -31.9, F0 + 2.05), (-9.4, -31.9, F0 + 2.05), (-9.4, -31.9, SF - 0.3)], 0.14, COLD); pipe(m, [(-5.2, -30.55, F0 + 2.05), (-10.0, -30.55, F0 + 2.05), (-10.0, -30.55, SF - 0.3)], 0.14, HOT); wheel(m, (-9.4, -31.9, -0.2), (0, -1, 0), 0.17); wheel(m, (-10.0, -30.55, -0.2), (0, -1, 0), 0.17); chair(m, N, -9.9, -33.0, F0, 0.6)
tube_lamp(h, -9.2, -31.6, SF - 0.3, "shed", candela=360, radius=7); tube_lamp(h, -8.8, -32.4, SE, "shed", candela=420, radius=7)
# ---- Ways up from the car park round both ends: long stairs on the bank, a wall against the hill.
for o in (-1, 1):
    ye, yo = o * (Y + 0.17), o * (Y + 2.27); ym = (ye + yo) / 2; s.steps((5.6, ym, F0), (-4.6, ym, T), 2.1, 28, OLDC, CONC, deep=1.6)
    n = 5; xs = [5.8 - i * 10.6 / n for i in range(n + 1)]; tops = [max(land(x, yo + o * 0.8), F0 + (5.6 - min(x, 5.6)) * 4.85 / 10.2) + 0.45 for x in xs]; s.wall([(x, yo + o * 0.15) for x in xs][::o], F0 - 0.6, tops[::o], 0.28, CONC, None)
    s.pad(-9.6 if o > 0 else -6.4, min(ye, yo), -4.6, max(ye, yo), T, 0.5, OLDC, CONC); s.pad(5.6, min(ye, yo), 8.6, max(ye, yo), F0 - 0.01, 0.5, OLDC, CONC)
s.pad(-9.6, 29.2, -X, Y + 0.17, T, 0.5, OLDC, CONC); s.pad(-6.56, -Y - 0.17, -X, -29.2, T, 0.5, OLDC, CONC)
s.pad(X + 0.1, -Y - 0.17, 8.6, Y + 0.17, F0 - 0.01, 0.5, OLDC, CONC, cut=5.2)
for x0, x1 in ((-12.9, -11.3), (-11.3, -9.7), (-9.7, -8.1), (-8.1, -6.4), (-6.4, -4.4)): s.pad(x0, -38.0, x1, -35.75, max(land(x0, -37.8), land(x1, -37.8)) + 0.04, 0.8, OLDC, CONC)
for i in range(5): y0 = -38.0 + i * 2.2; s.pad(-15.2, y0, -12.9, y0 + 2.2, min(max(land(-15.0, y0), land(-15.0, y0 + 2.2)), SE + 0.1) + 0.04, 0.8, OLDC, CONC)
s.pad(-12.9, -29.56, -9.6, -27.2, max(SF - 0.02, T), 0.8, OLDC, CONC); s.pad(-9.7, -29.56, -6.4, -29.2, T, 0.5, OLDC, CONC)
for ring, e in ((bx(-X, -Y, X, Y), F0), (bx(QX0, QY0, QX1, QY1), F0), (bx(-7.4, NY - 1.4, -4.8, NY + 1.4), F0), (bx(-6.6, -32.1, -4.8, -30.3), F0)): CUT.append(under(kit, land, ring, e))
CUT.append(cut_box(kit, X, -35.4, 8.5, 35.4, F0 - 0.3)); CUT.append(cut_box(kit, -9.2, -28.9, -X, 35.0, T - 0.3))
# ---- Things before the front: pale kerbs, skips of scrap pipe, bikes nobody took; lamps; words.
skip(h, "fr.skip", 7.4, 27.4, F0, math.pi / 2); [cone(b.on(6, 0, F0), 6.4, y, F0) for y in (11.2, 9.2, -2.6)]
m, F = outer(HA, "east", ea(2.6), 3.0); m.text("EAST CHILL PLANT", F(0, 0.0, 2.86), 0.46, "paint#2f3a3c@0.1", 0.07, right=F.way(1, 0), fit=8.6, solid=0.05)
for i in (0, 5, 7, 11): m, F = outer(HA, "east", ea(BAY[i]), 1.4); m.text(str((0, 5, 7, 11).index(i) + 1), F(-2.15, -0.03, 1.15), 0.4, "paint#2f3a3c@0.1", 0.0, right=F.way(1, 0), fit=0.4)
for i in (1, 3, 5, 7, 9, 12): sconce(h, HA, "east", ea(BAY[i]) + 2.0, 1.35, "front")
for e, at in (("east", 2.4), ("north", 4.4)): sconce(h, PS, e, at + 0.9, SF + 2.1, "yard")
for i, (x, y, z_) in enumerate(((-5.8, 14.4, T), (-5.8, -7.0, T), (-9.0, -26.4, T), (8.3, -31.8, F0), (8.3, 31.8, F0))): mast(h, f"yl.{i}", x, y, z_, 4.6, 0, "yard")
kit.light((-11.1, 21.9, T + 1.9), "#bfe0e6", 160, 7, "tower"); kit.light((-11.1, 1.9, T + 1.9), "#ffd9a0", 160, 7, "tower")
