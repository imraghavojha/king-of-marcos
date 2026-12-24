# The court with its amphitheatre, the forecourt, every door down to the ground, lamps, places, the occupation.
from heraldry import hang, standard
land = terrain(HERE); D0 = G - 0.02; cuts = []; WALK = ("concrete#c6bca9@0.4", "concrete#bcb19c@0.45"); PAVE = ("concrete#b07f68@0.4", "concrete#a87862@0.45"); ENDS = {}
for X in WINGS.values():  # no hill inside the houses
    for u0, u1, v in X.outer: cuts.append(cut_ring(kit, [X.F(u0, 0.1), X.F(u1, 0.1), X.F(u1, v - 0.1), X.F(u0, v - 0.1)], G - 0.45))
cuts += [cut_ring(kit, [LF(0.1, 0.1), LF(30.3, 0.1), LF(30.3, 16.4), LF(25.5, 16.4), LF(25.5, 24.4), LF(16.4, 28.2), LF(0.1, 28.2)], G - 0.45), cut_ring(kit, [LF(30.3, 2.5), LF(33.4, 2.5), LF(33.4, 13.2), LF(30.3, 13.2)], G - 0.45), cut_ring(kit, CE.ring, G - 0.45), cut_ring(kit, CW.ring, G - 0.45)]
for X in (N, W): u0, u1, v1 = X.tower[:3]; cuts.append(cut_ring(kit, [X.F(u0 + 0.1, 0.1), X.F(u1, 0.1), X.F(u1, v1 - 0.1), X.F(u0 + 0.1, v1 - 0.1)], G - 0.45))
cuts += [cut_ring(kit, [E.F(28.5, 2.5), E.F(35.8, 2.5), E.F(35.8, 7.9), E.F(28.5, 7.9)], G - 0.45), cut_ring(kit, [S.F(0, 2.4), S.F(-7.1, 2.4), S.F(-7.1, 7.7), S.F(0, 7.7)], G - 0.45)]

def outdoor(tag, F, u, v, wide, deep, half=None, always=None):
    """A level slab before a door in the wall at v of a frame, looking out along -v, and the way from its edge to the ground. Returns where that ends."""
    q = [F(u - wide / 2, v - 0.02), F(u + wide / 2, v - 0.02), F(u + wide / 2, v - deep), F(u - wide / 2, v - deep)]; level_slab(h, f"pad.{tag}", q, D0, WALK[0], land); cuts.append(cut_ring(kit, q, D0 - 0.3)); a, out = F(u, v - deep), F.way(0, -1)[:2]; w = half or wide
    kind_, l, g = way_down(s, land, a, out, w, D0, always=always); e = (a[0] + out[0] * l, a[1] + out[1] * l); f = Frame(*e, F.angle); cuts.append(cut_ring(kit, [f(-w / 2, 0), f(w / 2, 0), f(w / 2, l), f(-w / 2, l)], g - 0.25)); return e
flip = lambda X: Frame(X.F.x, X.F.y, X.F.angle + math.pi)  # looks out over a wing's outer side: u and v change sign
nu, su = (N.marks[5] + N.marks[6]) / 2, (S.marks[6] + S.marks[7]) / 2; LFC, LFF, LFS = Frame(*LF(0, 0), LF.angle + math.pi / 2), Frame(*LF(0, 0), LF.angle - math.pi / 2), LF
door_court = outdoor("court", LFC, 20.5, -UE, 7.4, 3.2, 4.4); door_front = outdoor("front", LFF, -20.5, 0.0, 7.4, 3.6, 6.4, "steps"); door_side = outdoor("side", LFF, -6.5, 0.0, 2.6, 1.6, 1.8, "ramp"); door_store = outdoor("store", LF, 19.4, -1.38, 2.6, 1.5, 1.8)
nc = outdoor("nc", N.F, nu, 0.0, 3.4, 1.6, 2.6); ns = outdoor("ns", flip(N), -nu, -reach(N, nu), 3.4, 1.6, 2.6); sc = outdoor("sc", S.F, su, 0.0, 3.4, 1.6, 2.6); so = outdoor("so", flip(S), -su, -reach(S, su), 3.4, 1.6, 2.6)
ee = outdoor("ee", E.F, 28.5 + 1.25, 2.46, 2.4, 1.5, 1.8); se = outdoor("se", S.F, -1.25, 2.3, 2.4, 1.5, 1.8)

# ---- The amphitheatre: an oval floor of stone in the hollow of the court, three tiers round its lower side, red tables on the widest.
AC, PIT, RA, RB = (-15.0, -3.4), -1.13, 5.2, 4.3; ring = [(AC[0] + (RA + 0.05) * math.cos(i * math.tau / 20), AC[1] + (RB + 0.05) * math.sin(i * math.tau / 20)) for i in range(20)]
def pit():
    p = level_slab(h, "pit", ring, PIT, "granite#c4b697@0.4", land, 0.4, border="granite#b9ab8c@0.4"); m = p.mesh((0, 0, 0)); cuts.append(cut_ring(kit, [(AC[0] + (RA + 0.5) * math.cos(i * math.tau / 16), AC[1] + (RB + 0.5) * math.sin(i * math.tau / 16)) for i in range(16)], PIT - 0.35))
    for r, tone in ((0.72, "granite#a8977a@0.4"), (0.62, "granite#d1c5a8@0.35"), (0.2, "granite#a8977a@0.4")): m.face([(AC[0] + RA * r * math.cos(i * math.tau / 20), AC[1] + RB * r * math.sin(i * math.tau / 20), PIT + 0.004 + (0.72 - r) * 0.004) for i in range(20)], tone, (0, 0, 1))
pit()
TIERS = [(0.0, 1.35, PIT + 0.31), (1.35, 1.35, PIT + 0.62), (2.7, 3.3, PIT + 0.92)]
for i, (o, w, z) in enumerate(TIERS): cuts += [cut_ring(kit, q, e) for q, e in tier(h, f"tier{i}", AC, RA + o, RB + o, -152, 22, w, z, 10 + i, land, ("granite#cabd9f@0.4", "granite#c1b394@0.45") if i < 2 else PAVE)]
TOPZ = TIERS[2][2]; oval = lambda deg, o: (AC[0] + (RA + o) * math.cos(math.radians(deg)), AC[1] + (RB + o) * math.sin(math.radians(deg)))
for i, a in enumerate((-138, -108, -78, -48, -20, 8)): x, y = oval(a, 4.55); red_table(h, f"red{i}", x, y, TOPZ, i * 0.7, 4 if i % 3 else 3)
# A low wall behind the tables, open where paths arrive, and beds of winter grass outside it.
for a0, a1 in ((-150, -118), (-98, -62), (-42, -14)): n = 3; [s.wall([oval(a0 + (a1 - a0) * i / n, 6.15), oval(a0 + (a1 - a0) * (i + 1) / n, 6.15)], TOPZ - 0.75, [TOPZ + 0.5, TOPZ + 0.5], 0.28, "ledgestone#c9bb9c@0.35", "granite#d8ccb0@0.3", build="limestone") for i in range(n)]
[s.block(x - 0.75, y - 0.22, x + 0.75, y + 0.22, PIT, PIT + 0.42, "ledgestone#c9bb9c@0.35", turn=t) for x, y, t in ((-17.9, 0.2, 0.55),)]

# ---- The lawn with a ring of paving, the silver loop, the paths. Heights follow the hill.
LC, LX, LY = (25.0, -5.8), 13.6, 9.6; lawn = lambda deg, o=0.0: (LC[0] + (LX + o) * math.cos(math.radians(deg)), LC[1] + (LY + o) * math.sin(math.radians(deg)))
def path(points, wide=2.4, over=WALK, ends=None):
    """A paved walk that lies on the hill, its joints mitred."""
    ends = {tuple(k): v for k, v in (ends or {}).items()}; pts = []
    for a, c in zip(points, points[1:]): n = max(1, round(math.dist(a, c) / 3.4)); pts += [(a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n) for i in range(n)]
    pts.append(tuple(points[-1])); pts = [tuple(q) for q in pts]; line = []
    for i, q in enumerate(pts):
        a, c = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; l = math.dist(a, c); o = (-(c[1] - a[1]) / l * wide / 2, (c[0] - a[0]) / l * wide / 2); line.append((*q, ends.get(q, max(land(*q), land(q[0] + o[0], q[1] + o[1]), land(q[0] - o[0], q[1] - o[1])) + 0.04)))
    path.n = getattr(path, "n", 0) + 1; cuts.extend(cut_ring(kit, q, z) for q, z in way(h, f"path{path.n}", land, line, wide, over, step=9))
path([lawn(a, 0.9) for a in range(180, 545, 28)] + [lawn(188, 0.9)], 1.9, WALK)
loop_ = (5.4, -3.2); z = land(*loop_) + 0.05; level_slab(h, "loopfloor", [(loop_[0] + 3.0 * math.cos(i * math.tau / 10), loop_[1] + 3.0 * math.sin(i * math.tau / 10)) for i in range(10)], z + 0.06, PAVE[0], land, 0.3); cuts.append(cut_ring(kit, [(loop_[0] + 3.0 * math.cos(i * math.tau / 10), loop_[1] + 3.0 * math.sin(i * math.tau / 10)) for i in range(10)], z - 0.25)); metal_loop(h, "loop", *loop_, z + 0.06)
topE, topS = oval(-6, 5.9), oval(-108, 5.9)
path([topE, (loop_[0] - 2.9, loop_[1])], 2.2, PAVE, {topE: TOPZ}); path([(loop_[0] + 2.9, loop_[1]), lawn(172, 1.2)], 2.2, PAVE)
path([door_court, (-22.5, 7.4), (-8.0, 9.2), (4.4, 11.4), (16.0, 9.3), lawn(75, 1.6)], 2.6); path([nc, (4.4, 11.4)], 2.4); path([(4.4, 11.4), (loop_[0], loop_[1] + 2.9)], 2.2, PAVE)
path([door_court, (-23.4, 2.6), oval(148, 0.3)], 2.4, PAVE, {oval(148, 0.3): PIT}); path([sc, lawn(-108, 1.4)], 2.2); path([topS, (-2.0, -17.2), (8.0, -14.6), lawn(212, 1.4)], 2.0, WALK, {topS: TOPZ})
yard = [(47.0, -9.0), (52.6, -11.6), (55.0, -17.6), (47.4, -18.6), (43.6, -13.4)]; zy = max(land(*q) for q in yard) + 0.05; level_slab(h, "yard", yard, zy, PAVE[1], land, 0.3); cuts.append(cut_ring(kit, yard, zy - 0.3)); mid_ = lambda a, c, t=0.5: (a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t)
path([ee, mid_(yard[0], yard[1], 0.8)], 1.8, WALK, {mid_(yard[0], yard[1], 0.8): zy}); path([se, mid_(yard[2], yard[3], 0.2)], 1.8, WALK, {mid_(yard[2], yard[3], 0.2): zy}); path([lawn(-20, 1.6), mid_(yard[3], yard[4], 0.7)], 2.2, WALK, {mid_(yard[3], yard[4], 0.7): zy}); path([mid_(yard[1], yard[2]), (60.0, -18.0), (66.0, -19.0)], 2.4, WALK, {mid_(yard[1], yard[2]): zy})
for i, (x, y) in enumerate(((48.8, -13.2), (51.6, -15.2))): red_table(h, f"redy{i}", x, y, zy, i * 0.9)
# Beds along the foot of the walls, and hedges before the long wing.
for i, (X, a, c, v) in enumerate(((N, 2.0, 11.0, -0.4), (N, 13.0, 21.5, -0.4), (N, 34.5, 43.5, -0.4), (S, 8.0, 16.5, -0.4), (S, 39.0, 48.0, -0.4), (S, 50.0, 57.0, -0.4))): angular_bed(h, f"bed{i}", [X.F(a, v), X.F(a, v - 1.3), X.F(c, v - 1.3), X.F(c, v)], land, 0.35, seed=60 + i, thick=0.25)
for X, a, c in ((S, 17.5, 26.5), (S, 27.0, 28.6), (W, 6.0, 20.0)):
    n = max(1, round((c - a) / 3)); g = min(land(*X.F(u, -1.2)) for u in (a, (a + c) / 2, c)); [s.block(*(lambda q: (q[0] - (c - a) / n / 2, q[1] - 0.4, q[0] + (c - a) / n / 2, q[1] + 0.4))(X.F(a + (c - a) * (i + 0.5) / n, -1.2)), g - 0.3, g + 0.95, "paint#4a5f38@0.6", turn=X.F.angle, build="woodPost") for i in range(n)]
for x, y, t in ((-6.2, 11.3, 0.0), (12.0, 11.6, 0.0), (9.4, -12.2, 2.4), (36.5, 6.6, -0.9)):
    g = land(x, y) + 0.02; f = Frame(x, y, t); p = kit.panel(s.name("seat"), "parapet", "limestone", (x, y, g + 0.2), t, 0, (1.9, 0.52, 0.5), 0); m = p.mesh((0, 0, 0)); f.box(m, (-0.95, -0.25, g + 0.36), (0.95, 0.25, g + 0.46), "planks#a98a63@0.35"); [f.box(m, (u - 0.16, -0.22, g - 0.2), (u + 0.16, 0.22, g + 0.36), "ledgestone#c9bb9c@0.35", "z- z+") for u in (-0.7, 0.7)]
for x, y in ((-25.0, 9.6), (-10.5, 6.7), (1.9, 9.0), (14.4, 11.8), (33.2, 7.8), (-1.2, -9.4), (7.6, -8.4), (24.0, -18.4), (41.8, -7.2), (50.2, -9.2)): post_lamp(s, x, y, land(x, y))

# ---- The forecourt, and what stands along the street and the lane.
fw = lambda u, v: LF(u, v); street_ = (-43.6, 43.4); path([door_front, fw(-12.0, 20.5), street_], 5.6, PAVE); path([door_side, fw(-9.0, 9.0), fw(-12.2, 19.0)], 2.2); path([ns, (nu - 22.0, 37.4)], 3.0); path([so, S.F(su, reach(S, su) + 5.6)], 3.0)
path([fw(-9.6, 25.5), (-33.0, 35.6), (nu - 23.4, 34.4)], 2.8)  # along the front of the wing to its passage
path([door_store, fw(19.4, -7.0)], 2.2)
for i, q in enumerate(([fw(-4.4, 25.4), fw(-8.2, 25.8), fw(-6.4, 31.0), fw(-1.2, 31.0), fw(-1.0, 28.9)], [fw(-4.6, 10.0), fw(-8.6, 11.2), fw(-8.2, 16.2), fw(-4.2, 16.2)], [fw(3.0, 29.0), fw(3.0, 31.6), fw(11.6, 31.6), fw(9.4, 29.2)])): angular_bed(h, f"front{i}", q, land, 0.42, seed=80 + i)
x, y = fw(-9.4, 15.6); s.totem(x, y, land(x, y), LF.angle - math.pi / 2, "CHAUTAUQUA", ("GAILLARDIA HALL",))
for u, v in ((-6.0, 24.9), (-7.4, 17.2), (-13.4, 24.2)): x, y = fw(u, v); post_lamp(s, x, y, land(x, y))
for x, y in ((nu - 24.6, 34.0), (nu - 6.0, 34.0), (S.F(su + 3, 17)), (LF(19.4, -5.0)[0] - 1.6, LF(19.4, -5.0)[1])): post_lamp(s, x, y, land(x, y))
for i in range(5): x, y = N.F(nu + 3.4 + i * 0.85, 14.6 + 1.2); rack(s, land, x, y, math.pi / 2)
x, y = N.F(nu + 3.8, 15.8); bicycle(s, land, x, y, math.pi / 2, "paint#8a3f34@0.2"); x, y = N.F(nu + 6.3, 15.9); bicycle(s, land, x, y, math.pi / 2, "paint#3f6b8a@0.2", 0.3)
for i, (u, v) in enumerate(((23.4, -2.6), (25.6, -2.6))): x, y = LF(u, v); g = land(x, y); solid(h, f"waste{i}", Frame(x, y, LF.angle), 0, 0, g, 1.7, 1.0, 1.3, 0, build="metalSheet", draw=wheelie)
[bin_bag(next(p for p in kit.panels if p.name == "waste0").mesh((0, 0, 0)), Frame(*LF(24.5, -2.5)), i * 0.4, 0.1 * i, land(*LF(24.5, -2.5))) for i in range(2)]

# ---- The army holds the lobby and the court. Set `occupied`.
hold = "occupied"
map_table(h, "occ.map", Frame(*LF(9.0, 18.6), LF.angle), 0, 0, G, 0, w=2.2, d=1.1); radio(h, "occ.radio", Frame(*LF(2.0, 24.0), LF.angle - math.pi / 2), 0, 0, G, 0); kit.light((*LF(9.0, 18.6), G + 1.9), "#ffb765", 420, 6, hold); crates(h, "occ.c0", Frame(*LF(20.4, 23.4), LF.angle), 0, 0, G, 0, 4, seed=3); crates(h, "occ.c1", Frame(*LF(7.6, 14.9), LF.angle), 0, 0, G, 0, 2, seed=5)
[cot(h, f"occ.cot{i}", Frame(*LF(17.0 + i * 0.95, 26.0 if i < 2 else 25.8), LF.angle + math.pi / 2), 0, 0, F1, 1, seed=i + 4) for i in range(2)]
bags(h, *LF(1.2, 17.6), G, 0, LF.angle + math.pi / 2, 1.8, 4); bags(h, *LF(1.2, 23.5), G, 0, LF.angle + math.pi / 2, 1.8, 4); bags(h, *LF(24.6, 18.0), G, 0, LF.angle + math.pi / 2, 1.5, 4)
for a, r_ in ((-60, 0.0), (-30, 0.0), (190, 1.6)): x, y = oval(a, 0.7 if r_ == 0 else r_); g = TIERS[0][2] if r_ == 0 else land(x, y); bags(h, x, y, g, 0, math.radians(a) + math.pi / 2, 1.8, 3)
bags(h, nc[0] + 1.6, nc[1] - 0.8, land(nc[0] + 1.6, nc[1] - 0.8), 0, 0.2, 2.0, 4); bags(h, *S.F(su - 1.9, reach(S, su) + 3.4), land(*S.F(su - 1.9, reach(S, su) + 3.4)), 0, S.F.angle, 2.0, 4)
for i, (u, v, k) in enumerate(((-4.5, 13.36, 3),)): hang(kit, f"occ.h{i}", (*N.F(u, v), UP[5] - 0.4), 2.4, 6.5, 0.0, f"n.to.{k}.1", 3, seed=i)
hang(kit, "occ.h1", (*LF(-0.78, 20.5), 7.7), 1.6, 3.2, LF.angle + math.pi / 2, "q.f2.1.1", 1, seed=4)
standard(kit, s, (*fw(-10.4, 23.8), land(*fw(-10.4, 23.8))), 4.6, hold, ground=True); standard(kit, s, (*oval(200, 0.8), land(*oval(200, 0.8))), 4.2, hold, ground=True)
exec(compile((HERE / "places.py").read_text(), "places.py", "exec"))
