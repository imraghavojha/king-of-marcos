# The yard: every threshold, the fence with its holes, heaps, containers, lamps. Run by model.py.
CUT = []
court = lambda x0, y0, x1, y1, e: CUT.append(cut_box(kit, x0, y0, x1, y1, e))
DOCK = ("st.south", "of.cs", "ba.west", "of.cn", "st.end")
def mid4(x, y, n, d0, d1, w): m_ = (d0 + d1) / 2; cx, cy = x + n[0] * m_, y + n[1] * m_; return cx - w / 2, cy - (d1 - d0) / 2, cx + w / 2, cy + (d1 - d0) / 2
def thresholds():
    """Before every outer door: nothing where the ground fits, a ramp or steps where it lies lower, a sunk apron where it lies higher."""
    for p in list(kit.panels):
        o = p.props.get("opening")
        if p.kind != "wall" or not o or o[3] - o[1] < 2.1 or not p.name.startswith(("ga.", "st.", "ca.", "fi.", "tr.", "ba.", "of.", "gh.")) or p.name.startswith(DOCK) or p.name.startswith(("ga.east.0.3", "ca.v", "fi.v")): continue
        e = p.center[2] + o[1]; c, s_ = math.cos(p.yaw), math.sin(p.yaw); u = (o[0] + o[2]) / 2; n = (-s_, c); t = p.props["size"][2] / 2; x, y = p.center[0] + c * u + n[0] * t, p.center[1] + s_ * u + n[1] * t; w = o[2] - o[0] + 0.5; g = land(x + n[0] * 0.3, y + n[1] * 0.3); g2 = land(x + n[0] * 1.6, y + n[1] * 1.6)
        if max(g, g2) > e - 0.015:  # an apron cut into the ground, rising again if it must
            far = 1.7; s.pad(*mid4(x, y, n, 0, far, w), e - 0.005, 0.5, OLDC, FOOT, turn=p.yaw)
            i_ = 0.12; ring = [(x + n[0] * d_ + c * a, y + n[1] * d_ + s_ * a) for d_, a in ((0.0, -w / 2 + i_), (0.0, w / 2 - i_), (far - i_, w / 2 - i_), (far - i_, -w / 2 + i_))]; CUT.append(cut_ring(kit, ring if area2(ring) > 0 else ring[::-1], e - 0.35))
        elif g < e - 0.03:  # a landing first: nobody can climb the last step with a wall before their chest
            far = 0.7 if e - g > 0.3 else 0.0
            if far: s.pad(*mid4(x, y, n, 0, far, w), e, 1.0 + e - g, OLDC, FOOT, turn=p.yaw)
            way_down(s, land, (x + n[0] * far, y + n[1] * far), n, w, e, slope=5.5 if w > 3 else 6.0, always="ramp" if w > 3 else None, over=OLDC)
thresholds()
# The dock: lorries stand with their backs to the doors; the goods door beside them has steps.
for x, k in ((45.2, 0), (50.6, 1)):
    g = land(x, -43) + 0.02
    def lorry_(m, w, d, t, k=k): b_ = -t / 2; q = d / 2; m.box((-w / 2, -q + 1.9, b_ + 1.0), (w / 2, q, t / 2), ("paint#d9d6cb@0.35", "corrugated#8c8f8a@0.35")[k], "y-"); [m.box((s_ * w / 2 - (0.05 if s_ > 0 else 0), q - 0.05, b_ + 1.0), (s_ * w / 2 + (0 if s_ > 0 else 0.05), q, t / 2), CHAR) for s_ in (-1, 1)]; m.quad((-w / 2 + 0.05, -q + 1.95, b_ + 1.02), (w / 2 - 0.05, -q + 1.95, b_ + 1.02), (w / 2 - 0.05, -q + 1.95, t / 2 - 0.02), (-w / 2 + 0.05, -q + 1.95, t / 2 - 0.02), PLY, (0, 1, 0)); m.box((-w / 2 + 0.1, -q, b_ + 0.5), (w / 2 - 0.1, -q + 1.75, b_ + 2.4), ("paint#5a1f22@0.3", "paint#2f5577@0.3")[k], "z-"); m.quad((-w / 2 + 0.2, -q - 0.004, b_ + 1.5), (w / 2 - 0.2, -q - 0.004, b_ + 1.5), (w / 2 - 0.2, -q - 0.004, b_ + 2.25), (-w / 2 + 0.2, -q - 0.004, b_ + 2.25), GLASSY, (0, -1, 0)); m.box((-0.5, -q + 1.75, b_ + 0.6), (0.5, q - 0.1, b_ + 0.95), CHAR); wheels(m, w, (-q + 1.0, q - 1.6), b_, 0.46)
    lump(h, f"yd.lorry{k}", x, -42.35, g, 2.3, 7.6, 3.4, 0.0, lorry_)
# Doors on the drops: decks with stairs along the wall.
s.pad(-59.6, -41.0, -57.78, -37.8, GR, 1.9, OLDC, WALLB); g = land(-58.7, -34.5); n_ = max(2, round((GR - g) / 0.16)); L_ = max(0.5, (n_ - 1) * 0.33); s.steps((-58.7, -37.8 + L_, land(-58.7, -37.8 + L_)), (-58.7, -37.8, GR), 1.5, max(2, round((GR - land(-58.7, -37.8 + L_)) / 0.16)), OLDC, deep=1.0); s.pipe_rail((-59.5, -40.9, GR), (-59.5, -37.9, GR)); s.pipe_rail((-59.5, -40.92, GR), (-57.9, -40.92, GR))
dg = lambda u, v: land(*ZF(u, v))
made = plate(h, "od.deck", [zr(9.6, -28.4, 15.2, -25.92)], AF, 0.2, "steelDeck", 1, "planks#8a7250@0.5", "planks#7d6144@0.4", shown=True, step=9); dk = [post(h, f"od.p{i}", *ZF(u, -28.2), dg(u, -28.2) - 0.2, AF - 0.2, 0, 0.1, "planks#7d6144@0.4") for i, u in enumerate((9.8, 12.4, 15.0))]; rest(made, lambda p: ["od.p0", "od.p1", "od.p2", "of.cs.1.3"], 0.5)

stair_to(h, "od.s", (*ZF(2.4, -27.16), dg(2.4, -27.16)), (*ZF(9.6, -27.16), AF), 1.5, 0); [fence(h, f"od.f{i}", (*ZF(*a), AF), (*ZF(*c), AF), 1, material=CHAR, supports="od.deck.0") for i, (a, c) in enumerate((((9.7, -28.3), (15.1, -28.3)), ((15.1, -28.3), (15.1, -26.0))))]
s.pad(*mid4(*ZF(14.5, -0.7), ZF.way(0, 1), 0, 0.8, 1.8), AF, 2.0, OLDC, FOOT, turn=ZF.angle); a = ZF(14.5, 0.1); way_down(s, land, a, ZF.way(0, 1), 1.8, AF, always="steps", over=OLDC)
# The hill door: a landing and one flight along the wall of the stores.
solid(h, "st.land", N, 70.3, -18.05, G, 1.6, 1.9, 1.62 - G, 0, "slab", draw=lambda m, w, d, t: m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), OLDC, "z-")); stair_to(h, "st.hill", (70.3, -14.7, G), (70.3, -17.1, 1.62), 1.4, 0, rails=(1,))

# ---- The fence. Three gates stand open, two fields are missing, one lies on its face.
FN = 0
def run(points, gaps=()):
    """Chain link along a line of points; `gaps` are lengths along the line (from, to) left open."""
    global FN
    done = 0.0
    for a, c in zip(points, points[1:]):
        l = math.dist(a, c); n = max(1, round(l / 4.3)); at = lambda t: (a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t)
        for i in range(n):
            mid = done + l * (i + 0.5) / n
            if not any(u < mid < v for u, v in gaps): p0, p1 = at(i / n), at((i + 1) / n); chain(h, f"yf.{FN}", (*p0, land(*p0)), (*p1, land(*p1)))
            FN += 1
        done += l
run([(-33.5, 66), (-33.5, 18)], [(11, 14), (30, 33)]); run([(-33.5, 9), (-39.6, -11.7)]); run([(-45.6, -17.2), (-50.0, -19.4)]); run([(-36.2, -50.3), (-31.4, -53.1)]); run([(-22.0, -58.7), (-17.4, -61.4)]); run([(69.6, -64.2), (71.0, -56.6)]); run([(71.4, -50.2), (71.4, -46.1)]); run([(-33.5, 66), (-28, 66)]); run([(-18, 66), (18.5, 66), (18.5, 31.5)], [(22, 26)]); run([(-15.6, 11.3), (-21.0, 14.2)])
def sliding(at, turn, w=6.0): x, y = at; s.block(x - w / 2, y - 0.05, x + w / 2, y + 0.05, land(x, y) + 0.08, land(x, y) + 2.2, CHAR, turn=turn, build="railing", kind="rail", draw=lambda m, w_, d, t: ([m.box((-w_ / 2, -0.03, e), (w_ / 2, 0.03, e + 0.06), CHAR) for e in (-t / 2, -0.1, t / 2 - 0.06)], [m.box((-w_ / 2 + i * w_ / 24 - 0.012, -0.012, -t / 2), (-w_ / 2 + i * w_ / 24 + 0.012, 0.012, t / 2), CHAR, "z- z+") for i in range(25)]))
sliding((-33.9, -51.2), math.atan2(-2.8, 4.8) + 0.0, 5.4); sliding((-31.8, 5.6), 1.35, 5.0)
# ---- Mulch in open heaps on the upper lot, concrete barriers between them, leaves under a sheet.
for i, (x, y, r_, e, c) in enumerate(((-26.0, 56.0, 3.4, 2.1, MULCH), (-26.4, 47.4, 3.0, 1.7, "planks#6d4a30@0.7"), (-25.6, 39.6, 3.2, 1.9, "planks#4a3a2a@0.8"), (-24.8, 31.4, 2.6, 1.3, "planks#7a5a34@0.7"))): heap(h, f"yh.{i}", [(x + r_ * math.cos(k * math.pi / 4) * 1.1, y + r_ * math.sin(k * math.pi / 4)) for k in range(8)], min(land(x - r_, y), land(x + r_, y)) - 0.05, e, c, seed=i + 2, steps=3)
def jersey(m, w, d, t): [m.quad((-w / 2, o * d / 2, -t / 2), (w / 2, o * d / 2, -t / 2), (w / 2, o * 0.09, t / 2), (-w / 2, o * 0.09, t / 2), WORN, (0, o, 0.3)) for o in (-1, 1)]; m.box((-w / 2, -0.09, t / 2 - 0.01), (w / 2, 0.09, t / 2), WORN, "z- y- y+"); [m.face([(o * w / 2, -d / 2, -t / 2), (o * w / 2, d / 2, -t / 2), (o * w / 2, 0.09, t / 2), (o * w / 2, -0.09, t / 2)], WORN, (o, 0, 0)) for o in (-1, 1)]
JB = 0
def barrier(x, y, turn=0.0, w=3.0): global JB; JB += 1; outdoor(h, f"yj.{JB}", x, y, land(x, y) - 0.04, w, 0.6, 0.85, jersey, turn, "concrete")
for x, y, t_ in ((-29.0, 51.8, 0.05), (-25.8, 51.9, -0.03), (-28.8, 43.6, 0.0), (-25.6, 43.5, 0.06), (-28.0, 35.2, 0.0), (-24.8, 35.3, -0.05), (-24.6, -54.6, 0.6), (-28.2, -51.0, 0.3), (30.5, -46.8, 0.1), (62.6, -56.0, 1.3), (62.0, -52.2, 1.7)): barrier(x, y, t_)
# ---- Things left standing in the yard, in rows where rows make sense.
container(h, "yc.0", -23.4, 15.6, land(-23.4, 15.6) + 0.02, 1.2); container(h, "yc.1", -26.6, 1.0, land(-26.6, 1.0) + 0.06, 0.1, colour="corrugated#3f5f6d@0.4"); container(h, "yc.2", 24.0, -16.0, land(24.0, -16.0) + 0.02, math.pi / 2, colour="corrugated#8a7f63@0.45"); container(h, "yc.3", 34.6, -54.6, land(34.6, -54.6) + 0.02, math.pi / 2, colour="corrugated#6d2c2c@0.4")
for i, (k, x, y, t_, a_) in enumerate((("van", -5.6, -21.4, 0.02, "PLANK"), ("pickup", -2.2, -21.2, math.pi, "pipes"), ("van", 1.4, -21.4, -0.03, "GROUNDS"), ("pickup", 8.6, -21.0, 0.0, "ladder"), ("pickup", 12.0, -21.4, 0.04, "boxes"), ("van", 34.0, -20.4, math.pi / 2, "KEYS"), ("pickup", 32.6, -30.0, math.pi / 2, "mulch"), ("van", 6.0, 15.2, math.pi / 2, "PLANK"), ("pickup", -12.8, 16.4, -math.pi / 2, "boxes"), ("pickup", 46.6, -57.6, 0.4, "ladder"), ("van", -11.6, -56.4, 1.45, "PIPES"))):
    g = min(land(x, y), land(x + 2 * math.sin(t_), y - 2 * math.cos(t_)), land(x - 2 * math.sin(t_), y + 2 * math.cos(t_))) + 0.02
    van(h, f"yv.{i}", x, y, g, t_, words=a_) if k == "van" else pickup(h, f"yv.{i}", x, y, g, t_, (TRUCK, "paint#5a1f22@0.3")[i % 2], load=a_ if a_ != "pipes" else "boxes")
tractor(h, "yv.tr", -30.6, -30.0, land(-30.6, -30.0), 0.2); cart(h, "yv.c0", -30.2, -41.2, land(-30.2, -41.2), 0.4); cart(h, "yv.c1", 18.2, -57.0, land(18.2, -57.0), 1.7, "paint#5a1f22@0.25")
skip(h, "yk.0", 28.8, -57.0, land(28.8, -57.0) + 0.01, 0.0)
def drums3(m, w, d, t): m.tube((-w / 2, 0, 0), (-w / 2 + 0.08, 0, 0), t / 2, "planks#a5835c@0.5", 14); m.tube((w / 2 - 0.08, 0, 0), (w / 2, 0, 0), t / 2, "planks#a5835c@0.5", 14); m.tube((-w / 2 + 0.08, 0, 0), (w / 2 - 0.08, 0, 0), t * 0.33, BLACK, 12, caps=False)
for i, (x, y, t_) in enumerate(((27.0, -5.4, 0.2), (28.6, -5.1, 0.0), (30.0, -9.8, 1.2))): outdoor(h, f"yd.reel{i}", x, y, land(x, y), 0.95, 1.7, 1.7, drums3, t_)
def culvert(m, w, d, t): [m.tube((-w / 2, -d / 2 + 0.42 + i * 0.84 + (0.42 if j else 0), -t / 2 + 0.42 + j * 0.73), (w / 2, -d / 2 + 0.42 + i * 0.84 + (0.42 if j else 0), -t / 2 + 0.42 + j * 0.73), 0.42, ("concrete#b5ac9b@0.45", "concreteWorn#a39b8b@0.5")[(i + j) % 2], 12) or m.tube((-w / 2 - 0.004, -d / 2 + 0.42 + i * 0.84 + (0.42 if j else 0), -t / 2 + 0.42 + j * 0.73), (w / 2 + 0.004, -d / 2 + 0.42 + i * 0.84 + (0.42 if j else 0), -t / 2 + 0.42 + j * 0.73), 0.33, BLACK, 12) for j in range(2) for i in range(3 - j)]
outdoor(h, "yd.culv", 24.0, -8.6, land(24, -8.6), 2.4, 2.52, 1.58, culvert, 0.05, "concrete"); outdoor(h, "yd.culv2", -20.4, -34.0, land(-20.4, -34.0), 2.4, 2.52, 1.58, culvert, 1.5, "concrete")
def stackp(m, w, d, t): [pallet(m, Frame(0, 0, 0.05 * ((i * 7) % 5 - 2)), 0, 0, -t / 2 + i * 0.135) for i in range(int(t / 0.135))]
for i, (x, y, e) in enumerate(((40.8, -44.4, 1.08), (42.3, -46.2, 0.68), (-19.4, 7.6, 0.95), (36.6, -62.9, 0.81), (-1.2, -58.8, 0.54), (66.4, -61.6, 0.95))): outdoor(h, f"yd.pal{i}", x, y, land(x, y) + 0.01, 1.25, 1.05, e, stackp, 0.1 * i, "woodPost")
for i, (x, y) in enumerate(((20.4, -60.0), (-3.6, -59.6), (58.0, -62.6))): outdoor(h, f"yd.cones{i}", x, y, land(x, y), 1.4, 0.5, 0.75, lambda m, w, d, t: [cone(m, k, 0.0, -t / 2) for k in (-0.45, 0.0, 0.45)])
for i, (x, y, t_) in enumerate(((-18.6, 3.0, 1.5), (18.4, -11.0, 0.0), (-22.4, -26.0, 1.5), (20.0, -47.4, 0.0), (52.0, -52.0, 0.0), (-19.0, 36.0, 1.5), (-34.6, -56.8, 0.6))): mast(h, f"ym.{i}", x, y, land(x, y), 6.5, t_)
for W_, e_, u, zz in ((GA, "south", gs(-9.6), 5.2), (GA, "south", gs(6.0), 5.2), (GA, "north", gn(-3.0), 4.2), (ST, "arm", ar(31.4), 3.4), (ST, "arm", ar(22.0), 3.4), (ST, "south", so(48.0), 4.2), (ST, "south", so(53.4), 4.2), (CA, "north", sn(5.2), 0.9), (CA, "north", sn(27.8), 0.9), (FI, "north", 51.7 - SXM, 0.9), (BA, "east", gea(-27.9), 1.9), (TR, "north", 6.0, 0.05)): sconce(h, W_, e_, u, zz, "yard")
# Names on the houses: one letter off, like everything in this town.
for W_, e_, u, zz, t, k, w_ in ((GA, "south", gs(12.9), 3.2, "GARAGE", 0.42, 2.6), (ST, "arm", ar(27.0), 3.3, "KEYS AND PAINT", 0.4, 4.0), (ST, "b1w", 4.6, 3.95, "STORES", 0.5, 3.0), (CA, "north", sn(8.0), 0.35, "CARPENTERS", 0.36, 3.0), (FI, "north", 48.8 - SXM, 0.35, "FITTERS", 0.36, 2.6), (BA, "east", gea(-36.6), 1.0, "GROUNDS", 0.36, 2.6), (GH, "east", 3.8, 0.85, "KEYS HERE", 0.2, 1.4)): g_, F_ = outer(W_, e_, u, zz + 0.1); g_.text(t, F_(0, -0.02, zz), k, MAROON if W_ is not ST or e_ == "arm" else CREAM, 0.02, right=F_.way(1, 0), fit=w_)

# ---- The ground under the houses.
CELL = 2.1  # the game's ground is a net of 2 m: a cut reaches one mesh past a wall that has the hill on its other side
def under(ring, e, drop=0.08):
    """Lowers the ground below a floor. Sides with higher ground outside are taken one mesh further out."""
    ring = ring if area2(ring) > 0 else ring[::-1]; n = len(ring); lines = []
    for a, c in zip(ring, ring[1:] + ring[:1]):
        l = math.dist(a, c); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); o = (d[1], -d[0]); k = max(2, round(l / 2)); high = max(land(a[0] + d[0] * l * j / k + o[0] * q, a[1] + d[1] * l * j / k + o[1] * q) for j in range(k + 1) for q in (0.0, 1.0, 2.0)); r = CELL if high > e - 0.03 else -0.12; lines.append(((a[0] + o[0] * r, a[1] + o[1] * r), d))
    out = []
    for (p, d), (q, g) in zip([lines[-1]] + lines[:-1], lines): t = ((q[0] - p[0]) * g[1] - (q[1] - p[1]) * g[0]) / (d[0] * g[1] - d[1] * g[0]); out.append((p[0] + d[0] * t, p[1] + d[1] * t))
    CUT.append(cut_ring(kit, out, e - drop))
bx = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
for r_, e in (((GX0, GY0, GX1, GY1), G), ((AX, -1.43, X0, GY1), G), ((X0, -38.3, X1, GY1), G), ((36.6, -13.2, X0 + 0.3, -3.7), G), ((37.0, -32.4, X0 + 0.3, -19.8), G), ((61.65, -45.86, X1, -38.2), G), ((SX0, -82.8, SXM, -61.3), FC), ((SXM, -85.74, SX1, -64.4), FD), ((-17.17, -72.72, SX0 + 0.3, -61.6), FC), ((HX0, HY0, HX1, HY1), GR), ((WX0, WY0, WX1, WY1), GT), ((CX0 + 1.0, CY0, CX1, CY1), CS), ((LX0, LY0, LX1, LY1), AN)): under(bx(*r_), e)
for r_, e in (((-6.75, 4.7, 5.75, 12.45), AF), ((-3.2, -18.2, 6.0, 4.8), AF), ((5.8, -25.75, 17.95, -0.85), AF), ((-23.25, -11.85, -3.4, 4.55), AL)): under(zr(*r_), e)
CUT.append(cut_box(kit, FX0 + 0.3, FY0 + 0.4, FX1 - 0.3, FY1 - 0.3, FU - 0.1))
# Slabs between the stores and the hill: one steps from them onto the roof.
edges = [AX + 0.1 + i * 1.15 for i in range(8)] + [AX + 8.15 + i * 3.45 for i in range(1, 14)] + [X1, X1 + 4.4]
for x0, x1 in zip(edges, edges[1:]): s.pad(x0, 10.98, x1, GY1 + 4.4, min(max(land(x0, 15.4), land(x1, 15.4), 0.3), 4.9) + 0.04, 1.6, OLDC, WALLB)
for i in range(16): y0, y1 = 11.0 - (i + 1) * 1.706, 11.0 - i * 1.706; s.pad(X1 + 0.02, y0, X1 + 4.4, y1, max(land(75.7, y0), land(75.7, y1)) + 0.03, 1.6, OLDC, WALLB)
s.pad(X1 + 0.02, -28.4, X1 + 4.4, -19.8, land(75.7, -22.0) + 0.03, 1.6, OLDC, WALLB)
# What stands on the upper lot reaches down through the bank with a hidden foot (the game asks that of ground panels).
for p in list(kit.panels):
    if not p.name.startswith(("yf.", "yh.", "yj.", "ym.")): continue
    if p.kind in ("floor", "roof"):
        if p.center[2] - p.props["size"][2] / 2 > 0.45:
            foot = "yh.foot." + p.name.split(".")[1]
            if foot not in kit.names: k = p.name.split(".")[1]; q = [o for o in kit.panels if o.name.startswith(f"yh.{k}.")]; c = [sum(o.center[a] for o in q) / len(q) for a in (0, 1)]; top = min(o.center[2] - o.props["size"][2] / 2 for o in q) - 0.02; kit.panel(foot, "floor", "concrete", (*c, (top + 0.3) / 2), 0, 0, (2.4, 2.4, top - 0.3), 0)
            p.props["supports"] = foot
        continue
    x, y, e = p.center; w, t, d = p.props["size"]
    if e - t / 2 > 0.45: p.center, p.props["size"] = (x, y, (e + t / 2 + 0.35) / 2), (w, e + t / 2 - 0.35, d)
