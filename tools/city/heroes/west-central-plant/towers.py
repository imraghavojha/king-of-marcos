# The cooling towers on the east side: a pump gallery below, four basins behind louvres, a deck with four big fans. Runs inside model.py.
CONCW, RIBC = "concrete#b9b2a2@0.45", "seamMetal#d3d4cb@0.35"; TX, TE = 9.67, 21.99
CELL = [YC + 0.12 + 10.77 * i for i in range(5)]
area = lambda k, i: dict(w=1.6, h=2.25, sill=0, open=True, cols=2, solid=RED, reveal=CONCW) if i == 11 else louver(0, 2.4, 2.3, 0.9) if i % 2 == 0 else None
for tag, p, q, n in (("c0", (9.85, 38.65), (CX1, 38.65), 3), ("c1", (CX1, 38.65), (CX1, YC), 12), ("c2", (CX1, YC), (EX1, YC), 1)):
    side(tag, p, q, n, (area if tag == "c1" else None), ks=(0,), build="concrete", wall=lambda k: CONCW, inner=CW)
    f_ = side(tag + "b", p, q, n, lambda k, i: louver(0, 3.05 if n > 1 else 2.7, 0.75, 2.75), foot=None, ks=(1,), build="concrete", wall=lambda k: CONCW, inner="concrete#8a968b@0.6")
    f_ = side(tag + "c", p, q, n, None, foot=None, ks=(2,), build="metalSheet", wall=lambda k: RIBC, inner="paint#79867d@0.6")
    for (k, i), pn in f_.cells.items():
        w_ = f_.length / n; m = f_.mesh(pn); [m.box((w_ * i + w_ * (j + 0.5) / 4 - 0.06, 0, F2 + 0.02), (w_ * i + w_ * (j + 0.5) / 4 + 0.06, 0.07, RF - 0.45), CASE, "y- z-") for j in range(4)]
        if i in (1, 4, 7, 10) and n == 12: m.box((w_ * i + 0.3, 0.07, F2 + 1.2), (w_ * i + w_ - 0.3, 0.1, F2 + 2.9), BLUE, "y-"); small(m, f"TOWER {4 - i // 3}", (w_ * (i + 0.5), 0.105, F2 + 1.75), 0.75, CREAM, (-1, 0, 0), fit=2.7, bold=0.2)
# The pump gallery: columns under the walls of the cells, the floor of the basins over it.
for i, y in enumerate(CELL[1:4]):
    for j, x in enumerate((13.4, 18.3)): column(h, f"fan.col{i}.{j}", x, y, P0, F1 - 0.4, 0, 0.22, CONCW, square=True)
plate(h, "basin", [(9.55, CELL[0], 21.99, CELL[1]), (9.55, CELL[1], 21.99, CELL[4] + 0.1)], F1, 0.4, "concrete", 1, lambda x, y: "concrete#93a093@0.7" if y < CELL[1] else "paint#4f7d76@0.02", CW, step=5.4)
line("cell1a", ALONG(CELL[1]), TX, 21.99, 1, (), ("concrete#8a968b@0.6", "concrete#8a968b@0.6"), build="concrete", thick=0.2); line("cell1b", ALONG(CELL[1]), TX, 21.99, 2, (), ("paint#79867d@0.6", "paint#79867d@0.6"), build="concrete", thick=0.2)
for i, y in enumerate(CELL[2:4]): line(f"cell{i + 2}", ALONG(y), TX, 21.99, 1, (), ("concrete#8a968b@0.6",) * 2, build="concrete", thick=0.2, z1=RF - 0.25)
# ---- The deck and the fans.
fx, fy = FANS[0]; SQ = (fx - FR, fy - FR, fx + FR, fy + FR); DECKC = "concrete#c3bdae@0.4"
roof("deck", 9.55, -4.46, 21.99, 38.35, [HATCH, SQ], "paint#79867d@0.5", 5.4, DECKC)
for qx, qy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
    a0 = math.atan2(qy, qx) - math.pi / 4; pt = [(fx + FR * math.cos(a0 + j * math.pi / 6), fy + FR * math.sin(a0 + j * math.pi / 6)) for j in range(4)]; c0 = (fx + qx * FR, fy + qy * FR)
    for j in range(3): ring_ = [c0, pt[j], pt[j + 1]]; xs_, ys_ = [p[0] for p in ring_], [p[1] for p in ring_]; kit.slab(f"deck.k{qx}.{qy}.{j}", min(xs_), min(ys_), max(xs_), max(ys_), RF, 0.25, "steelDeck", 3, DECKC, "paint#79867d@0.5", kind="roof", outline=ring_, inside=False)
def fan(i, x, y):
    old = i == 0; skin = "paint#33594a@0.4" if old else "paint#e4e5de@0.3"; blade = "paint#2f4f45@0.35" if old else "paint#d2d6d2@0.25"; names = []; z0, z1 = RF, RF + 2.35
    under = lambda px, py: ",".join(p.name for p in sorted((p for p in kit.panels if p.kind == "roof" and p.name.startswith(("roof.deck", "deck.k"))), key=lambda p: math.dist(p.center[:2], (px, py)))[:3])
    prof = [(0.0, -0.02), (0.25, 0.0), (0.9, 0.0), (1.7, 0.03), (2.35, 0.2)]
    for j in range(12):
        t = (j + 0.5) * math.pi / 6; r = FR * math.cos(math.pi / 12) + 0.14; c = (x + r * math.cos(t), y + r * math.sin(t)); p = kit.panel(f"stack{i}.{j}", "parapet", "metalSheet", (*c, (z0 + z1) / 2), t - math.pi / 2, 0, (2 * r * math.tan(math.pi / 12) + 0.05, z1 - z0, 0.14), 4, supports=under(*c)); names.append(p.name); m = p.mesh((0, 0, 0))
        for e in range(2):
            t0, t1 = t + (e - 1) * math.pi / 12, t + e * math.pi / 12; tm = (t0 + t1) / 2; at = lambda ang, rr, z: (x + rr * math.cos(ang), y + rr * math.sin(ang), z0 + z)
            for (za, da), (zb, db) in zip(prof, prof[1:]):
                for off, o in ((0.17, 1), (0.02, -1)): m.face([at(t0, FR + off + da, za), at(t1, FR + off + da, za), at(t1, FR + off + db, zb), at(t0, FR + off + db, zb)], skin if o > 0 else blade, (o * math.cos(tm), o * math.sin(tm), 0))
            m.face([at(t0, FR + 0.22, 2.35), at(t1, FR + 0.22, 2.35), at(t1, FR + 0.37, 2.35), at(t0, FR + 0.37, 2.35)], skin, (0, 0, 1))
        if j % 3 == 0: m.beam((x + (FR + 0.24) * math.cos(t), y + (FR + 0.24) * math.sin(t), z0), (x + (FR + 0.24) * math.cos(t), y + (FR + 0.24) * math.sin(t), z1), 0.1, 0.1, GREY, caps=False)
    a = 0.35 + i * 0.4; p = kit.panel(f"hub{i}", "roof", "steelColumn", (x, y, z0 + 0.55), 0, 0, (2 * FR, 0.24, 0.24), 4, supports=f"{names[0]},{names[5]},{names[6]},{names[11]}"); m = p.mesh((x, y, z0)); m.box((-FR, -0.12, 0.43), (FR, 0.12, 0.67), GREY); m.box((-FR, -0.55, 0.45), (FR, -0.45, 0.6), GREY, "x- x+")
    m.lathe([(0.0, 0.5), (0.75, 0.55), (0.8, 0.85), (0.72, 1.3), (0.45, 1.5), (0, 1.55)], (0, 0, 0), blade, 18); m.tube((0, 0, 0.55), (FR - 0.4, 0, 0.55), 0.07, YELLOW, 8)
    for q in range(8):
        t = a + q * math.tau / 8; d = (math.cos(t), math.sin(t)); n_ = (-d[1], d[0]); P_ = lambda r_, w_, z_: (d[0] * r_ + n_[0] * w_, d[1] * r_ + n_[1] * w_, z_); A = [P_(0.7, -0.22, 0.98), P_(FR - 0.12, -0.42, 0.98), P_(FR - 0.12, 0.42, 1.24), P_(0.7, 0.24, 1.32)]
        for o in (1, -1): m.face([(e[0], e[1], e[2] + 0.02 * o) for e in A], blade, (0, 0, o))
        m.face([(e[0], e[1], e[2] + v) for e, v in ((A[0], -0.02), (A[1], -0.02), (A[1], 0.02), (A[0], 0.02))], blade, (-n_[0], -n_[1], 0)); m.face([(A[1][0], A[1][1], 0.97), (A[2][0], A[2][1], 1.23), (A[2][0], A[2][1], 1.25), (A[1][0], A[1][1], 0.99)], YELLOW, (*d, 0))
    if not old: m.face([(FR * math.cos(q * math.tau / 24), FR * math.sin(q * math.tau / 24), 0.02) for q in range(24)], "paint#3c4a47@0.6", (0, 0, 1))
    m = next(p for p in kit.panels if p.name == names[7]).mesh((0, 0, 0)); return names
STACKS_ = [fan(i, x, y) for i, (x, y) in enumerate(FANS)]
# ---- The dry cell: the blades overhead, hanging sheets of fill, pipes with nozzles, and a stair up through it to the deck.
n0 = len(kit.panels); G2 = "steel#7f8a84@0.5"
f1 = b.stairs("cell.a", (20.4, -3.6, F1), (15.2, -3.6, F2), 1.25, 1, G2, under=G2, build="steelDeck", stringer=GREY)
posts = []
for i, (x, y) in enumerate(((15.05, -4.2), (15.05, -3.0), (9.95, -2.95), (11.2, -2.95))): posts.append(steel_column(f"cell.p{i}", x, y, F1, F2 - 0.1, 1, 0.06, False).name)
kit.slab("cell.land", 9.68, -4.32, 15.2, -2.9, F2, 0.1, "steelDeck", 2, G2, G2, edge=GREY, supports=",".join(posts)); b.stairs("cell.b", (10.4, -2.9, F2), (10.4, 2.6, RF), 1.25, 2, G2, under=G2, build="steelDeck", stringer=GREY, supports="cell.land")
b.rail("cell.r0", (11.35, -2.94), (15.2, -2.94), F2, 2, 1.05, {"steel": True, "top": YELLOW, "bars": GREY})
def sloped(name, a, c, sup, k=2, colour=YELLOW):
    """A rail of pipe beside a flight, from foot height a to c."""
    l = math.dist(a[:2], c[:2]); lo, hi = min(a[2], c[2]), max(a[2], c[2]); mid = (lo + hi) / 2 + 0.5; p = kit.panel(name, "rail", "railing", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, mid), math.atan2(c[1] - a[1], c[0] - a[0]), 0, (l, 1.0 + hi - lo, 0.05), k, supports=sup, outline=[round(v, 3) for u, z in ((-l / 2, a[2] - mid), (l / 2, c[2] - mid), (l / 2, c[2] - mid + 1), (-l / 2, a[2] - mid + 1)) for v in (u, z)]); m = p.mesh(None, True); L = p.local
    for o in (0.52, 1.0): m.tube(L((a[0], a[1], a[2] + o)), L((c[0], c[1], c[2] + o)), 0.022, colour, 6)
    n = max(1, round(l / 1.3)); [m.tube(L(tuple(a[k_] + (c[k_] - a[k_]) * i / n for k_ in range(3))), L(tuple(a[k_] + (c[k_] - a[k_]) * i / n + (1.0 if k_ == 2 else 0) for k_ in range(3))), 0.018, colour, 5) for i in range(n + 1)]
    return p
sloped("cell.s0", (20.2, -2.95, F1 + 0.1), (15.2, -2.95, F2), "cell.a"); sloped("cell.s1", (11.06, -2.8, F2 + 0.1), (11.06, 2.55, RF), "cell.b")
for i, z in enumerate((5.55,)):  # the water pipes with their nozzles, and the fill that still hangs on one side
    for j, y in enumerate((-1.4, 1.2, 3.8)): p = kit.panel(f"cell.pipe{j}", "roof", "steelColumn", (17.0, y, z), 0, 0, (9.9, 0.2, 0.2), 1, supports=near_wall(21.99, y, 4.4)); m = p.mesh((0, 0, 0), True); m.tube((12.05, y, z), (21.98, y, z), 0.11, "paint#5d8a73@0.5", 10); [m.lathe([(0.05, 0), (0.12, -0.16), (0.0, -0.12)], (x, y, z - 0.1), "rust#8a5a38@0.6", 6) for x in (13, 14.8, 16.6, 18.4, 20.2)]
FILL = "paint#7d9488@0.6"
for j in range(9):
    x = 13.6 + j * 0.95; high = (2.3, 2.1, 1.7, 2.3, 1.2, 2.3, 2.0, 0.9, 2.3)[j]; p = kit.panel(f"cell.fill{j}", "partition", "metalSheet", (x, 2.5, 5.34 - high / 2), 0, 0, (0.06, high, 2.9), 1, supports="cell.pipe1,cell.pipe2"); m = p.mesh((x, 2.5, 5.34), True)
    for r_ in range(max(2, round(high / 0.38))): e0, e1 = -high * r_ / round(high / 0.38), -high * (r_ + 1) / round(high / 0.38); xx = 0.06 if r_ % 2 else -0.06; [m.quad((-xx, -1.45, e0), (-xx, 1.45, e0), (xx, 1.45, e1), (xx, -1.45, e1), FILL, (o, 0, 0)) for o in (1, -1)]
m = b.on(16, 0, F1); [m.quad((x0, y0, F1 + 0.006), (x1, y0, F1 + 0.006), (x1, y1, F1 + 0.006), (x0, y1, F1 + 0.006), c_, (0, 0, 1)) for x0, y0, x1, y1, c_ in ((12.4, -1.8, 21.8, -0.6, "concrete#c9cdbd@0.6"), (17.0, 3.9, 20.6, 5.6, "concrete#5f6f5f@0.8"))]
# The hatch at the head of the stair.
for tag, p, q in (("a", (11.16, -1.5), (11.16, 2.65)), ("b", (9.62, -1.5), (11.16, -1.5))): b.rail(f"hatch.{tag}", p, q, RF, 4, 1.05, {"steel": True, "top": YELLOW, "bars": GREY})
outdoors(kit.panels[-2:])
# ---- A parapet round the deck, low white walls between the roofs.
parapet("c0", (9.85, 38.65), (CX1, 38.65), wall=CONCW, build="concrete"); parapet("c1", (CX1, 38.65), (CX1, YC), wall=CONCW, build="concrete"); parapet("c2", (CX1, YC), (EX1, YC), wall=CONCW, build="concrete")
parapet("d", (WX0 + 0.3, YD + 0.15), (EX1 - 0.3, YD + 0.15), RF + 0.55, gaps=[(5.0, 7.2), (24.0, 26.2), (34.4, 36.0)], wall=BAND, build="studStucco"); parapet("a", (WX0 + 0.3, YA + 0.15), (9.6, YA + 0.15), RF + 0.55, gaps=[(3.0, 5.0), (14.5, 16.5), (25.4, 27.2)], wall=BAND, build="studStucco"); parapet("m", (9.7, 38.3), (9.7, -4.5), RF + 0.55, gaps=[(9.0, 11.0), (22.0, 24.2), (35.5, 42.7)], wall=BAND, build="studStucco")
on_roof = lambda x, y: min((p for p in kit.panels if p.kind == "roof" and p.name.startswith("roof.")), key=lambda p: max(abs(p.center[0] - x) - p.props["size"][0] / 2, abs(p.center[1] - y) - p.props["size"][1] / 2)).name
def topbox(name, x, y, w, d, t, draw, build="metalSheet", turn=0.0, set_=None): p = kit.panel(name, "parapet", build, (x, y, RF + t / 2), turn, 0, (w, t, d), 4, supports=on_roof(x, y), set=set_); draw(p.mesh((x, y, RF)), w, d, t); return p
def ventilator(m, w, d, t): m.box((-0.42, -0.42, 0), (0.42, 0.42, 0.35), GALVA, "z-"); m.lathe([(0.34, 0.35), (0.34, 0.6), (0.62, 0.62), (0.66, 0.78), (0.45, 1.02), (0.0, 1.08)], (0, 0, 0), "paint#e2e3dc@0.25", 14); m.lathe([(0.34, 0.6), (0.62, 0.62)], (0, 0, 0), IRON, 14)
for i, x in enumerate((-14.3, -5.1, 3.1)):
    for j, y in enumerate((20.6, 11.9, 3.4)): topbox(f"vent{i}{j}", x, y, 1.0, 1.0, 1.05, ventilator)
