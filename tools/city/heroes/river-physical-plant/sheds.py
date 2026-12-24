# The open houses of the yard: storage, fuel island, cart shed, the canopy before it, the gate. Run by model.py.
SALT, SANDY, MULCH, PEB = "stucco#e6e4de@0.15", "gravelRoof#c0a878@0.4", "planks#5a4330@0.7", "gravelRoof#a8a294@0.5"
WALLB = "concreteWorn#a49c8c@0.6"
# ---- Storage: five bays of concrete blocks under one roof on steel posts, open to the west, lorries drive along it.
CX0, CX1, CY0, CY1, CR = -12.72, -0.32, 38.27, 62.8, 7.6
s.pad(CX0 - 0.6, CY0, CX1, CY1, CS, 1.4, OLDC, FOOT, cut=5.0)
BY = [CY0 + 0.2 + i * (CY1 - CY0 - 0.4) / 5 for i in range(6)]
for i, y in enumerate(BY):
    for t, x in (("a", CX0 + 0.25), ("b", CX1 - 0.35)): post(h, f"cs.p{i}{t}", x, y, CS, CR - 0.75, 0, 0.13, "steel#6d5a4a@0.5")
    m = next(q for q in kit.panels if q.name == f"cs.p{i}a").mesh((0, 0, 0)); girder(m, (CX0 - 0.8, y, CR - 0.27), (CX1 + 0.3, y, CR - 0.27), 0.5, "steel#6d5a4a@0.5", 1.5)
    k = 0
    for x0, x1 in ((-9.6, -5.6), (-5.6, -0.7)): p = kit.panel(f"cs.w{i}{k}", "wall", "concrete", ((x0 + x1) / 2, y, CS + 1.2), 0, 0, (x1 - x0, 2.4, 0.5), 0); p.mesh(None).box((-(x1 - x0) / 2, -0.25, -1.2), ((x1 - x0) / 2, 0.25, 1.2), WALLB, "z-"); [p.mesh(None).box((-(x1 - x0) / 2, o * 0.25 - 0.012, e), ((x1 - x0) / 2, o * 0.25 + 0.012, e + 0.03), FOOT) for o in (-1, 1) for e in (-0.6, 0.0, 0.6)]; k += 1
for i, (y0, y1) in enumerate(zip(BY, BY[1:])):
    if i == 3: continue  # this bay is open at the back: a way through
    for z0, z1, st, mat in ((CS, CS + 2.4, 0, WALLB), (CS + 2.4, CR - 0.8, 1, "corrugated#b9a79c@0.5")): p = kit.panel(f"cs.b{i}{st}", "wall", "concrete" if st == 0 else "metalSheet", (CX1 - 0.3, (y0 + y1) / 2, (z0 + z1) / 2), math.pi / 2, 0, (y1 - y0, z1 - z0, 0.4 if st == 0 else 0.08), st); p.mesh(None).box((-(y1 - y0) / 2, -0.2 if st == 0 else -0.04, -(z1 - z0) / 2), ((y1 - y0) / 2, 0.2 if st == 0 else 0.04, (z1 - z0) / 2), mat, "z-")
made = plate(h, "cs.r", [(CX0 - 0.8, CY0 - 0.3, CX1 + 0.3, CY1 + 0.3)], CR, 0.16, "steelDeck", 2, lambda x, y: "corrugated#b98f82@0.5" if x < -6 else "corrugated#d0c3bc@0.4", "corrugated#a08a80@0.5", kind="roof", shown=True, step=5.2); h.lids.append(([(CX0, CY0), (CX1, CY0), (CX1, CY1), (CX0, CY1)], CR, "corrugated#d0bbb4@0.4")); rest(made, lambda p: nearest(cols_("cs.p"), p, 4), 0.55)
def bay(i, x0, x1, mat, high, seed): heap(h, f"cs.h{i}", [(x0, BY[i] + 0.35), (x1, BY[i] + 0.35), (x1, BY[i + 1] - 0.35), (x0, BY[i + 1] - 0.35)], CS, high, mat, seed=seed, steps=3)
bay(0, -7.4, -0.7, SALT, 2.5, 1); bay(1, -8.2, -0.7, SANDY, 2.2, 2); bay(2, -7.0, -0.7, MULCH, 2.4, 3); bay(4, -6.2, -0.7, PEB, 1.7, 4)
for i, (t, c) in enumerate((("SALT", SALT), ("SAND", SANDY), ("MULCH", MULCH), ("PIPES", PEB), ("GRAVEL", PEB))): m = next(q for q in kit.panels if q.name == f"cs.w{i}0").mesh((0, 0, 0)); m.box((-9.66, BY[i] - 0.4, CS + 1.5), (-9.6, BY[i] + 0.4, CS + 1.95), "paint#e6dfcc@0.2"); small(m, t, (-9.665, BY[i], CS + 1.62), 0.2, "paint#501214@0.1", (0, -1, 0), fit=0.7)
def pipestack(m, w, d, t): [m.tube((-w / 2 + 0.05 * (j % 2), -d / 2 + 0.2 + i * 0.36 + 0.18 * (j % 2), -t / 2 + 0.17 + j * 0.31), (w / 2 - 0.1 * (i % 3), -d / 2 + 0.2 + i * 0.36 + 0.18 * (j % 2), -t / 2 + 0.17 + j * 0.31), 0.17, ("paint#5f8a74@0.3", "concrete#b5ac9b@0.4")[(i + j) % 2], 8) for j in range(3) for i in range(4 - (j % 2))]
outdoor(h, "cs.pipes", -5.0, BY[3] + 1.2, CS, 5.6, 1.6, 1.0, pipestack); s.block(-6.2, BY[4] - 1.3, -4.6, BY[4] - 0.4, CS, CS + 1.1, TIMBER)
pickup(h, "cs.truck", -11.0, BY[1] + 2.4, CS, -math.pi / 2, load="mulch", words="GROUNDS"); tractor(h, "cs.tractor", -10.6, BY[4] + 2.2, CS, math.pi / 2)
way_down(s, land, (CX0 - 0.6, (BY[1] + BY[2]) / 2), (-1, 0), 4.2, CS, always="ramp", slope=6.0); way_down(s, land, (CX0 - 0.6, (BY[3] + BY[4]) / 2), (-1, 0), 4.2, CS, always="ramp", slope=6.0); s.wall([(CX1 + 0.12, BY[4]), (CX1 + 0.12, BY[5])], CS - 0.4, 4.4, 0.25, WALLB)
for i in (1, 4): x, y = CX0 + 1.4, BY[i]; m = next(q for q in kit.panels if q.name == f"cs.p{i}a").mesh((0, 0, 0)); m.lathe([(0.24, 0), (0.06, 0.24), (0.06, 0.34)], (x, y, CR - 1.2), CHAR, 9); m.face([(x + 0.18 * math.cos(k), y + 0.18 * math.sin(k), CR - 1.18) for k in (0, 1.05, 2.1, 3.14, 4.19, 5.24)], "paint#fff1cf@0!1", (0, 0, -1)); kit.light((x, y, CR - 1.4), "#ffe9c8", 1200, 13, "yard")

# ---- Fuel: a terrace above the lower lot, a canopy, two pumps, the tank behind them; stairs up from below.
FX0, FX1, FY0, FY1 = 7.6, 16.4, 20.6, 28.6
s.pad(FX0, FY0, FX1, FY1, FU, 4.4, OLDC, WALLB, cut=4.4); skirt(h, "fu.s", [(FX0, FY1, FU), (12.0, FY1, FU), (FX1, FY1, FU)], [(FX0 - 0.6, 32.6, land(FX0 - 0.6, 32.6) + 0.015), (12.0, 32.6, land(12, 32.6) + 0.015), (FX1, 32.6, land(FX1, 32.6) + 0.015)], OLDC)
s.wall([(FX1 - 0.1, FY0), (FX1 - 0.1, FY1)], FU - 0.5, [6.6, 7.0], 0.3, WALLB); s.steps((FX0 - 7.6, 21.7, land(FX0 - 7.6, 21.7)), (FX0, 21.7, FU), 1.7, 26, OLDC, deep=1.2)
s.pipe_rail((FX0 - 7.6, 20.8, land(FX0 - 7.6, 21.7) + 0.05), (FX0, 20.8, FU)); s.pipe_rail((FX0 + 0.1, FY0 + 0.12, FU), (FX1 - 0.4, FY0 + 0.12, FU)); s.pipe_rail((FX0 + 0.1, 22.7, FU), (FX0 + 0.1, 25.4, FU))
for i, (x, y) in enumerate(((9.6, 22.4), (14.6, 22.4), (9.6, 26.8), (14.6, 26.8))): post(h, f"fu.p{i}", x, y, FU, FU + 3.6, 0, 0.12, "paint#d9d6cb@0.3")
plate(h, "fu.r", [(8.6, 21.0, 15.8, 28.2)], FU + 3.95, 0.35, "steelDeck", 1, "membrane#cdbab2@0.4", "corrugated#d9d9d2@0.2", kind="roof", shown=True, step=3.8, supports="fu.p0,fu.p1,fu.p2,fu.p3"); fm = next(q for q in kit.panels if q.name == "fu.r.0").mesh((0, 0, 0))
[fm.box(lo, hi_, "paint#5a1f22@0.25") for lo, hi_ in (((8.5, 20.9, FU + 3.55), (15.9, 21.0, FU + 4.02)), ((8.5, 28.2, FU + 3.55), (15.9, 28.3, FU + 4.02)), ((8.5, 21.0, FU + 3.55), (8.6, 28.2, FU + 4.02)), ((15.8, 21.0, FU + 3.55), (15.9, 28.2, FU + 4.02)))]; fm.text("FUEL", (12.2, 20.89, FU + 3.64), 0.3, "paint#ece4d0@0.05", 0.01, right=(1, 0, 0), fit=3); fm.text("FUEL", (12.2, 28.31, FU + 3.64), 0.3, "paint#ece4d0@0.05", 0.01, right=(-1, 0, 0), fit=3)
s.pad(10.6, 23.9, 13.8, 25.3, FU + 0.16, 0.3, YELLOW, YELLOW)
def pumpbox(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#dcd8cc@0.25", "z-"); m.box((-w / 2 - 0.01, -d / 2 - 0.01, t / 2 - 0.4), (w / 2 + 0.01, d / 2 + 0.01, t / 2 - 0.12), "paint#5a1f22@0.2"); [m.box((-0.22, o * d / 2 - 0.01, 0.12), (0.22, o * d / 2 + 0.01, 0.4), BLACK) or m.box((w / 2 - 0.02, o * 0.12 - 0.04, -0.2), (w / 2 + 0.08, o * 0.12 + 0.04, 0.12), CHAR) for o in (-1, 1)]; m.tube((w / 2 + 0.04, 0.12, -0.15), (w / 2 + 0.1, 0.25, -0.6), 0.025, BLACK, 5, caps=False)
outdoor(h, "fu.pump0", 11.4, 24.6, FU + 0.16, 0.75, 0.5, 1.6, pumpbox); outdoor(h, "fu.pump1", 13.0, 24.6, FU + 0.16, 0.75, 0.5, 1.6, pumpbox); [s.bollard(x, 24.6, FU + 0.16) for x in (10.8, 13.6)]
def fueltank(m, w, d, t): e = -t / 2; m.tube((-w / 2, 0, e + 0.95), (w / 2, 0, e + 0.95), 0.72, "paint#dfe0da@0.35", 16); [m.box((x - 0.1, -0.6, e), (x + 0.1, 0.6, e + 0.6), CHAR) for x in (-w * 0.3, w * 0.3)]; small(m, "DIESEL 8000 L", (0, -0.725, e + 0.85), 0.24, "paint#a8281e@0.1", (1, 0, 0), fit=2.4); m.tube((0.6, 0, e + 1.6), (0.6, 0, t / 2 + 0.6), 0.05, STEEL, 6); m.tube((-0.7, 0, e + 1.6), (-0.7, 0, e + 1.8), 0.25, CHAR, 10)
outdoor(h, "fu.tank", 15.35, 24.6, FU, 3.6, 1.35, 1.75, fueltank, -math.pi / 2); cart(h, "fu.cart", 9.0, 24.4, FU, 0.1)
kit.light((12.2, 24.6, FU + 3.4), "#f4efe0", 1500, 12, "yard"); fm.box((11.6, 24.4, FU + 3.52), (12.8, 24.8, FU + 3.6), "paint#fff8e8@0!1", "z+")

# ---- The long cart shed: open to the north in its dark half, locked cages in the pale half, open doors to the back.
LX0, LX1, LXM, LY0, LY1, LR = -14.0, 22.7, 5.85, -42.0, -37.72, 1.5
s.pad(LX0, LY0, LX1, LY1, AN, 1.0, OLDC, FOOT, cut=4.6)
LXS = [LX0 + 0.12, -9.1, -4.1, 0.9, LXM, 10.0, 14.2, 18.4, LX1 - 0.12]
for i, x in enumerate(LXS): post(h, f"lo.p{i}", x, LY1 - 0.15, AN, LR - 0.2, 0, 0.09, "steel#5b5f62@0.4")
for i, (a, c) in enumerate(zip(LXS, LXS[1:])):
    if i in (1, 5):  # an open door in the back wall
        parts = ((a, a + 1.4, AN, LR - 0.2), (a + 2.8, c, AN, LR - 0.2)); top_ = (a + 1.4, a + 2.8, AN + 2.3, LR - 0.2)
    else: parts, top_ = ((a, c, AN, LR - 0.2),), None
    for j, (x0, x1, z0, z1) in enumerate(parts): p = kit.panel(f"lo.b{i}{j}", "wall", "metalSheet", ((x0 + x1) / 2, LY0 + 0.1, (z0 + z1) / 2), 0, 0, (x1 - x0, z1 - z0, 0.16), 0); p.mesh(None).box((-(x1 - x0) / 2, -0.08, -(z1 - z0) / 2), ((x1 - x0) / 2, 0.08, (z1 - z0) / 2), "corrugated#7c7f80@0.45" if x0 < LXM - 1 else "corrugated#b9bcb8@0.4", "z-")
    if top_: x0, x1, z0, z1 = top_; p = kit.panel(f"lo.h{i}", "wall", "metalSheet", ((x0 + x1) / 2, LY0 + 0.1, (z0 + z1) / 2), 0, 0, (x1 - x0, z1 - z0, 0.16), 0, supports=f"lo.b{i}0,lo.b{i}1"); p.mesh(None).box((-(x1 - x0) / 2, -0.08, -(z1 - z0) / 2), ((x1 - x0) / 2, 0.08, (z1 - z0) / 2), "corrugated#7c7f80@0.45"); way_down(s, land, ((x0 + x1) / 2, LY0), (0, -1), 1.4, AN, slope=6.0)
for i, x in ((0, LXS[0]), (4, LXM), (8, LXS[8])): p = kit.panel(f"lo.e{i}", "wall", "metalSheet", (x, (LY0 + LY1) / 2 + 0.05, (AN + LR - 0.2) / 2), math.pi / 2, 0, (LY1 - LY0 - 0.3, LR - 0.2 - AN, 0.16), 0); p.mesh(None).box((-(LY1 - LY0 - 0.3) / 2, -0.08, -(LR - 0.2 - AN) / 2), ((LY1 - LY0 - 0.3) / 2, 0.08, (LR - 0.2 - AN) / 2), "corrugated#9a9d9c@0.45", "z-")
made = plate(h, "lo.r", [(LX0 - 0.2, LY0 - 0.2, LXM, LY1 + 0.4), (LXM, LY0 - 0.2, LX1 + 0.2, LY1 + 0.4)], LR, 0.2, "steelDeck", 1, lambda x, y: "membrane#5f6369@0.4" if x < LXM else "membrane#c3c7c6@0.35", "corrugated#8d9088@0.4", kind="roof", shown=True, step=4.8); rest(made, lambda p: nearest(cols_("lo.p"), p, 2) + nearest([q for q in kit.panels if q.name.startswith("lo.b")], p, 2), 0.6); h.lids.append(([(LX0, LY0), (LX1, LY0), (LX1, LY1), (LX0, LY1)], LR, "membrane#8f9396@0.4"))
for i, (x, c) in enumerate(((-12.6, VAN), (-10.8, "paint#5a1f22@0.25"), (-7.6, VAN), (-5.9, VAN), (-2.6, "paint#b59a3a@0.25"), (-0.9, VAN), (2.4, VAN), (4.2, "paint#5a1f22@0.25"))): cart(h, f"lo.cart{i}", x, -39.75, AN, math.pi + (0.06 if i % 3 == 1 else 0), c, bed=i % 2 == 0)
cm = lambda x: stand_on(h, x, -41.0, AN)
for x in (-11.7, -6.7, -1.8, 3.3): m = cm(x); m.box((x - 0.15, LY0 + 0.18, AN + 1.0), (x + 0.15, LY0 + 0.32, AN + 1.45), "paint#3a6b4a@0.2"); m.box((x - 0.05, LY0 + 0.32, AN + 1.32), (x + 0.05, LY0 + 0.325, AN + 1.37), "paint#7be08a@0!0.8"); cable(m, [(x, LY0 + 0.3, AN + 1.0), (x + 0.2, LY0 + 0.5, AN + 0.3), (x + 0.5, LY0 + 1.2, AN + 0.35)], 0.014)
for i in (4, 5, 6, 7):  # cages: a mesh front with an open gate
    a, c = LXS[i], LXS[i + 1]; chain(h, f"lo.g{i}", (a + 0.1, LY1 - 0.2, AN), (c - 1.35, LY1 - 0.2, AN), 2.4)
    if i > 4: chain(h, f"lo.k{i}", (a, LY0 + 0.25, AN), (a, LY1 - 0.3, AN), 2.4) if i != 6 else None
def bottles(m, w, d, t): q = random.Random(3); [m.tube((-w / 2 + 0.15 + i * 0.27, -d / 2 + 0.15 + j * 0.27, -t / 2), (-w / 2 + 0.15 + i * 0.27, -d / 2 + 0.15 + j * 0.27, t / 2 - 0.25), 0.115, c_ := q.choice(("paint#a33a2c@0.3", "paint#3a5a44@0.3", "steel#8b8d8f@0.3", "paint#23292c@0.3")), 8) or m.tube((-w / 2 + 0.15 + i * 0.27, -d / 2 + 0.15 + j * 0.27, t / 2 - 0.25), (-w / 2 + 0.15 + i * 0.27, -d / 2 + 0.15 + j * 0.27, t / 2), 0.05, STEEL, 6) for i in range(int(w / 0.27)) for j in range(2)]
outdoor(h, "lo.gas", 7.4, -41.2, AN, 2.2, 0.6, 1.5, bottles); outdoor(h, "lo.kegs", 12.6, -40.9, AN, 2.4, 0.9, 0.95, lambda m, w, d, t: [drum(m, -0.8 + i * 0.65, 0, -t / 2, c_) for i, c_ in enumerate(("paint#2f5577@0.3", "paint#a33a2c@0.3", "paint#2f5577@0.3"))]); pallet(cm(16.4), N, 15.6, -40.8, AN, "sacks", 1.0, 4); s.block(15.05, -41.3, 16.15, -40.3, AN, AN + 1.1, BLACK, draw=lambda m, w, d, t: None); outdoor(h, "lo.mats", 20.6, -40.9, AN, 2.0, 1.1, 0.8, lambda m, w, d, t: [m.box((-w / 2 + 0.05 * (i % 3), -d / 2, -t / 2 + i * 0.13), (w / 2 - 0.06 * (i % 2), d / 2, -t / 2 + i * 0.13 + 0.11), ("canvas#7a7f82@0.4", "canvas#5f6b52@0.4")[i % 2]) for i in range(6)])
# ---- The dark canopy before it, seen in the aerial picture: vans in the shade.
KX, KY0, KY1, KR = [-12.6, -4.6, 3.4, 11.4, 19.4], -36.0, -30.6, 1.75
for i, x in enumerate(KX): [post(h, f"ky.p{i}{t}", x, y, land(x, y) - 0.2, KR - 0.35, 0, 0.1, "steel#5b5f62@0.4") for t, y in (("a", KY0 + 0.4), ("b", KY1 - 0.4))]; m = next(q for q in kit.panels if q.name == f"ky.p{i}a").mesh((0, 0, 0)); m.beam((x, KY0, KR - 0.27), (x, KY1, KR - 0.27), 0.14, 0.26, "steel#5b5f62@0.4")
made = plate(h, "ky.r", [(KX[0] - 0.7, KY0, KX[4] + 0.7, KY1)], KR, 0.14, "steelDeck", 1, "membrane#3b4654@0.35", "corrugated#8d9088@0.4", kind="roof", shown=True, step=5.4); rest(made, lambda p: nearest(cols_("ky.p"), p, 4), 0.55); h.lids.append(([(KX[0], KY0), (KX[4], KY0), (KX[4], KY1), (KX[0], KY1)], KR, "membrane#3b4654@0.35"))
van(h, "ky.van0", -9.8, -33.2, land(-9.8, -33.2), 0.0); van(h, "ky.van1", -6.6, -33.2, land(-6.6, -33.2), 0.03, words="KEYS"); pickup(h, "ky.t0", -1.4, -33.1, land(-1.4, -33.1), math.pi, load="ladder", words="PLANK"); van(h, "ky.van2", 6.0, -33.2, land(6, -33.2), -0.02, words="PIPES"); pickup(h, "ky.t1", 13.6, -33.0, land(13.6, -33.0), 0.0, "paint#5a1f22@0.3", load="boxes")
for i, (x, y, hh) in enumerate(((21.0, -34.6, 1.0), (21.2, -33.3, 1.9))): s.block(x - 0.6, y - 0.55, x + 0.6, y + 0.55, land(x, y), land(x, y) + hh, TIMBER if i else "canvas#8b6b43@0.4")  # crates to climb by
# ---- The gate house: one room, two doors, a window for the keys.
WX0, WX1, WY0, WY1, WR = -45.7, -39.6, -17.05, -11.95, 1.25
GH = Walls(h, "gh", [("north", (WX0, WY1)), ("east", (WX1, WY1)), ("south", (WX1, WY0)), ("west", (WX0, WY0))], {"north": [win(3.0, 2.4, 1.2, GT + 1.0, 2, 1, frame=CHAR)], "east": [win(1.5, 1.7, 1.15, GT + 1.0, 2, 1, frame=CHAR), way(3.8, GT, 1.15, 2.2, **STEELD)], "south": [way(1.3, GT, 1.15, 2.2, **STEELD), win(4.2, 1.6, 1.15, GT + 1.0, 2, 1, frame=CHAR)], "west": []},
    [(-3.6, WR + 0.35, 0)], [(-3.6, GT + 0.8, CONC, 0.05), (GT + 0.8, WR, "stucco#ddd8c9@0.3", 0.0), (WR, WR + 0.35, MRED, 0.05)], [(GT, WR, PLAST), (WR, WR + 0.35, CHAR)], 0.22, "studStucco", "paint#6d2c2c@0.3", 3.6)
plate(h, "gh.f", [(WX0, WY0, WX1, WY1)], GT, 0.3, "slab", 0, "tileFloor#a79f8c@0.3", None, step=6); flat_roof(h, "gh.r", [(WX0, WY0, WX1, WY1)], WR, 1, "membrane#e6e5dd@0.35", "ceilingTile#d9d6cb@0.12", step=3.4)
desk(h, "gh.desk", E_, *sgn(E_, -40.45, -13.4), GT, 0, on=True, seed=3); cabinet(h, "gh.cab", W_, *sgn(W_, -45.25, -13.2), GT, 0, 2, 1.35, "paint#7d8a80@0.2"); gm = b.on(-43, -14, GT)
gm.box((-45.46, -16.0, GT + 1.0), (-45.4, -14.4, GT + 2.1), "paint#5c4a34@0.2"); q_ = random.Random(1); [gm.box((-45.4, -15.9 + i * 0.12, GT + 1.1 + j * 0.2), (-45.385, -15.86 + i * 0.12, GT + 1.2 + j * 0.2), q_.choice((STEEL, YELLOW, "paint#a8762a@0.2"))) for i in range(12) for j in range(5) if q_.random() < 0.8]
poster(gm, N, -44.2, WY1 - 0.23, GT, ("SIGN FOR", "EVERY KEY"), ("LAST NIGHT SIX", "WERE NOT", "SIGNED FOR"), 0.6, 0.85); clock(gm, S_, *sgn(S_, -44.4, WY0 + 0.23), GT, 2.3); b.lamp(-42.6, -14.4, WR - 0.25, 1.2, 0.3, "gate", 600, 7); basket(gm, -41.2, -16.6, GT); chair(gm, N, -42.6, -15.9, GT, 2.6)
