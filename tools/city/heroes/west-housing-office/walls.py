# The inner walls. `line(...)`: a wall along x or y with its doors; sides are (toward -v, toward +v). Runs inside model.py.
ALONG = lambda y: Frame(0, y, 0.0)          # u = x; the first side looks toward -y
UPY = lambda x: Frame(x, 0, math.pi / 2)    # u = y; the first side looks toward +x
D = lambda at, leaf="open", wide=1.0, swing=1, **k: dict(at=at, wide=wide, high=2.15, leaf=leaf, swing=swing, wood=k.pop("wood", WALNUT), **k)
H = lambda at, wide=1.6, high=2.4: dict(at=at, wide=wide, high=high, leaf=None)
BAND_ = {0: ("paint#8a9a86@0.25", 1.3)}
def line(name, F, u0, u1, k, doors=(), sides=(WALLC, WALLC), thick=0.16, build="drywall", z1=None, z0=None, base=None, band=0, **m):
    """`band`: 1 paints the lower part of the +v side, -1 that of the -v side, 2 both: the corridors."""
    a = UP[k] if z0 is None else z0; c = z1 or (UP[k + 1] - (0.25 if k == 3 else 0.3)); tone = BAND_.get(k, ("paint#c3b48f@0.15", 1.15)); t_ = thick / 2 + 0.006
    made = lean_wall(h, name, F, u0, u1, a, c, k, doors, sides, thick=thick, build=build, dado=tone if band in (-1, 2) else None, base=base or "paint#5a4a3e@0.15", step=4.8, trim=m.pop("trim", CASING), **m)
    if band in (1, 2):
        for p in made:
            e = p.props["size"][0] / 2; u = (p.center[0] - F(0, 0)[0]) * F.way(1, 0)[0] + (p.center[1] - F(0, 0)[1]) * F.way(1, 0)[1]; q = [d for d in doors if abs(d["at"] - u) < e]; g_ = p.mesh((0, 0, 0), True)
            for x0, x1 in ([(u - e, q[0]["at"] - q[0]["wide"] / 2 - 0.08), (q[0]["at"] + q[0]["wide"] / 2 + 0.08, u + e)] if q else [(u - e, u + e)]):
                if x1 - x0 > 0.02: sheet(g_, F, x0, a, x1, a + tone[1], t_ + 0.008, tone[0], 1)
    return made
XC, WH = -7.8, X1 - 0.15   # the middle wall of the core; the wall to the low hall
glz = dict(pane=True)
blk = dict(build="block", thick=0.2, trim="paint#6b655a@0.2")
GR, TILEW, KEYW = "paint#8a9a86@0.2", "tileFloor#d9d6c8@0.12", "planks#7a5334@0.12"
# ---- The core, the same on every floor: two stairs, lavatories, the lift, a room behind the keys.
for k in range(4):
    o = blk if k == 0 else {}; A_ = BLOCK if k == 0 else LOB
    line(f"cw{k}", UPY(W1), S1_ + 0.08, -2.1, k, [D(-8.3, wood=GREY), D(-3.0, wood=GREY)], (TILEW, A_), **o, band=1)
    line(f"cs{k}", ALONG(S1_), W1 - 0.08, E0 + 0.08, k, [D(-9.9)], (A_, OFFICE), ends=(True, True), **o, band=-1)
    line(f"ce{k}", UPY(E0), -9.02, KEY, k, [D(-6.3), D(-1.0, **glz)], (A_, OFFICE), **o, band=-1)
    line(f"sa{k}", ALONG(-2.1), W1 - 0.08, XC, k, (), (TILEW, A_), ends=(True, False), **o); line(f"sm{k}", UPY(XC), -9.1, KEY - 0.24, k, (), (OFFICE, A_ if k else BLOCK), **o)
    line(f"sb{k}", ALONG(-9.1), W1, E0 + 0.08, k, (), (A_, TILEW), ends=(False, True), **o); line(f"sc{k}", UPY(-7.0), S1_ + 0.08, -9.18, k, (), (A_, OFFICE), **o)
    line(f"lv{k}", ALONG(-5.6), W1, XC, k, (), (TILEW, TILEW), **o); line(f"lf{k}", ALONG(-5.1), XC, E0, k, (), (OFFICE, None), **o); line(f"lg{k}", ALONG(-2.1), XC, E0, k, (), (None, OFFICE), **o)
    line(f"ky{k}", ALONG(KEY - 0.12), W1 - 0.1, E0 + 0.1, k, [D(-3.05, wood=WALNUT)] if k else (), (OFFICE, KEYW if k else BLOCK), thick=0.24, ends=(True, True), build="brick" if k else "block", z1=UP[k + 1] - (0.25 if k == 3 else 0))
# ---- The four long walls of the ring, and what divides the rooms outside them.
line("ww0", UPY(W0), IY0, IY1, 0, [D(-13.6, wide=1.5, two=True), D(-4.6), D(4.2), D(12.0)], (BLOCK, BLOCK), **blk, band=-1)
line("ws0", ALONG(S0_), W0, -2.75, 0, [D(-9.0, **glz)], (BLOCK, BLOCK), **blk, band=1); line("wn0", ALONG(N1), W0, E1, 0, [D(-10.6, wide=1.5, two=True), D(-1.2, wood=GREY)], (BLOCK, BLOCK), **blk, band=-1)
line("we0", UPY(E1), IY0, IY1, 0, [D(-17.0), H(-8.4, 2.4, 2.7), H(6.4, 2.4, 2.7), D(12.0, wood=GREY)], (BLOCK, BLOCK), **blk, band=1)
line("lw0", UPY(W1), KEY - 0.24, N0 - 0.1, 0, [D(6.2, wide=1.5, two=True)], (BLOCK, BLOCK), **blk); line("le0", UPY(E0), KEY, N0 - 0.1, 0, [D(6.2, wide=1.5, two=True)], (BLOCK, BLOCK), **blk); line("ln0", ALONG(N0), W1 - 0.1, E0 + 0.1, 0, (), (BLOCK, BLOCK), ends=(True, True), **blk)
line("g0", ALONG(-7.63), IX0, W0, 0, [D(-15.5)], (BLOCK, BLOCK), **blk); line("g1", ALONG(1.4), IX0, W0, 0, (), (BLOCK, BLOCK), **blk); line("g2", UPY(-2.75), IY0, S0_ + 0.1, 0, [D(-16.4, **glz)], (BLOCK, BLOCK), **blk); line("g3", UPY(-7.6), IY0, S0_, 0, [D(-19.4)], (BLOCK, BLOCK), **blk)
NB = math.atan2(B0[1] - B3[1], B0[0] - B3[0]); line("g7", Frame(B3[0] + 0.6 * math.sin(NB), B3[1] - 0.6 * math.cos(NB), NB), -0.3, math.dist(B0, B3) + 0.3, 0, (), (BLOCK, BLOCK), **blk)  # closes the tip under the corner door: earth lies behind
line("g4", ALONG(-11.9), E1, IX1, 0, (), (BLOCK, BLOCK), **blk); line("g5", ALONG(10.5), E1, IX1, 0, (), (BLOCK, BLOCK), **blk); line("g6", UPY(-5.55), N1, IY1, 0, [D(14.2)], (BLOCK, BLOCK), **blk)
line("wh", UPY(WH), HY0, HY1, 0, [H(-6.0, 3.2, 3.2), H(5.0, 3.2, 3.2)], (BLOCK, BLOCK), z1=F1, build="brick", thick=0.3, trim=YELLOW)
line("tw", UPY(TX0 + 0.15), TY0, HY1, 0, [H(14.6, 1.9, 2.8)], (BLOCK, BLOCK), z1=WRF, build="brick", thick=0.3); line("ts", ALONG(TY0 + 0.15), TX0, HX1, 0, (), (BLOCK, BLOCK), z1=WRF, build="brick", thick=0.3)
# F1: the foyer takes the corner; a model room, the desk of contracts, the hall of assignments.
line("ww1", UPY(W0), IY0, 10.52, 1, [D(-13.6), D(-4.6, **glz), D(3.0, **glz), H(8.2, 2.9, 2.5)], (LOB, OFFICE), ends=(False, True), band=-1); line("ws1", ALONG(S0_), W0, E1, 1, [D(-11.6, **glz), D(-3.2, **glz)], (OFFICE, LOB), band=1)
line("wn1", ALONG(N1), -9.78, E1, 1, [D(-8.4, wide=1.5, two=True, **glz), D(-1.4, **glz)], (LOB, OFFICE), ends=(True, False), band=-1); line("we1", UPY(E1), IY0, IY1, 1, [D(-13.6), D(-7.2), D(2.0, wide=1.5, two=True, swing=-1, **glz), D(8.2), D(12.0, **glz)], (OFFICE, LOB), band=1)
line("a1", UPY(-9.7), N1 + 0.08, IY1, 1, (), (OFFICE, LOB))
line("a3", ALONG(10.44), IX0, W0, 1, (), (OFFICE, LOB)); line("a4", ALONG(5.92), IX0, W0, 1, (), (OFFICE, OFFICE)); line("a5", ALONG(-7.63), IX0, W0, 1, [D(-20.2)], (OFFICE, OFFICE)); line("a6", ALONG(-12.15), IX0, W0, 1, (), (OFFICE, OFFICE))
line("a7", ALONG(-12.13), E1, IX1, 1, (), (OFFICE, OFFICE)); line("a8", ALONG(-3.08), E1, IX1, 1, [D(2.3)], (OFFICE, OFFICE)); line("a9", ALONG(5.98), E1, IX1, 1, [D(5.76, wide=0.95)], (OFFICE, OFFICE)); line("a10", ALONG(10.5), E1, IX1, 1, (), (OFFICE, OFFICE))
# F2: offices, the night desk, the archive of contracts.
line("ww2", UPY(W0), IY0, IY1, 2, [D(-13.6), D(-5.6), D(-0.6, **glz), D(3.6), D(7.4), D(12.0, wide=1.5, two=True, **glz)], (LOB, OFFICE), band=-1); line("ws2", ALONG(S0_), W0, E1, 2, [D(-12.2), D(-3.2)], (OFFICE, LOB), band=1)
line("wn2", ALONG(N1), W0, E1, 2, [D(-10.9, **glz), D(-1.4, **glz)], (LOB, OFFICE), band=-1); line("we2", UPY(E1), IY0, IY1, 2, [D(-13.6), D(-9.0), D(0.0, **glz), D(7.4), D(12.0)], (OFFICE, LOB), band=1)
for n, y, d in (("b1", -12.15, ()), ("b2", -3.11, [D(-20.2)]), ("b3", 1.4, ()), ("b4", 5.92, ()), ("b5", 10.44, ())): line(n, ALONG(y), IX0, W0, 2, d, (OFFICE, OFFICE))
for n, y, d in (("b6", -12.13, ()), ("b7", -7.6, ()), ("b8", 5.98, [D(5.76, wide=0.95)]), ("b9", 10.5, ())): line(n, ALONG(y), E1, IX1, 2, d, (OFFICE, OFFICE))
# F3: the map room over the street, the director, the call centre.
line("ww3", UPY(W0), IY0, IY1, 3, [D(-13.6), D(-6.0, **glz), D(3.6), D(12.0, wide=1.5, two=True, **glz)], (LOB, OFFICE), band=-1); line("ws3", ALONG(S0_), W0, E1, 3, [D(-12.2, **glz), D(-3.2, **glz)], (OFFICE, LOB), band=1)
line("wn3", ALONG(N1), W0, E1, 3, [D(-10.9), D(-3.6)], (LOB, OFFICE), band=-1); line("we3", UPY(E1), IY0, IY1, 3, [D(-13.6, **glz), D(-4.6), D(3.4), D(8.0), D(12.0)], (OFFICE, LOB), band=1)
for n, y, d in (("c1", -12.15, ()), ("c2", 1.4, [D(-20.2)]), ("c3", 10.44, ())): line(n, ALONG(y), IX0, W0, 3, d, (OFFICE, OFFICE))
for n, y, d in (("c4", -7.6, [D(5.76, wide=0.95)]), ("c5", 1.45, ()), ("c6", 5.98, ()), ("c7", 10.5, ())): line(n, ALONG(y), E1, IX1, 3, d, (OFFICE, OFFICE))
line("c8", UPY(-5.55), N1, IY1, 3, [D(18.0)], (OFFICE, OFFICE)); line("b10", UPY(-7.36), IY0, S0_, 2, (), (OFFICE, OFFICE)); line("a11", UPY(-7.36), IY0, S0_, 1, (), (OFFICE, OFFICE))

# ---- Stairs.
STEP = "granite#a59f93@0.25"; SAF, SBF = Frame(W1 + 0.05, -0.37, 0.0), Frame(E0 - 0.05, -10.86, math.pi)
for k in range(3): X.switch("sa", W1 + 0.05, -0.37, 0.0, k, 4.6, 1.5, run=3.12 if k == 0 else 2.6)
for k in range(4): X.switch("sb", E0 - 0.05, -10.86, math.pi, k, 4.72, 1.5, run=3.12 if k == 0 else 2.6)
X.guard(3, SAF, -1.56, -0.03); X.guard(4, SBF, -1.56, -0.03)

# ---- The roof over the court hangs from two trusses and has a lantern of upright glass.
TR = [truss(f"truss.c{i}", (W0 + 0.1, y), (E1 - 0.1, y), ",".join(p.name for p in kit.panels if p.name.startswith(("ww3", "we3"))), 3, RF - 1.05, RF - 0.25) for i, y in enumerate((LAN[1], LAN[3]))]
for k in (1, 2, 3, 4):  # the slab edges where a stair arrives
    t_ = 0.3 if k < 4 else 0.25
    for x, y0, y1, o in ((W1, -2.02, KEY - 0.24, 1), (E0, S1_ + 0.08, -9.18, -1)):
        if k < 4 or o < 0: m = b.on(x - o * 0.5, (y0 + y1) / 2, UP[k]); m.quad((x, y0, UP[k] - t_), (x, y1, UP[k] - t_), (x, y1, UP[k]), (x, y0, UP[k]), STEP, (o, 0, 0))
kk = ",".join(p.name for p in kit.panels if p.name.startswith("ky3"))
for tag, q in (("s", (W1, KEY, E0, LAN[1])), ("n", (W1, LAN[3], E0, N0)), ("w", (W1, LAN[1], LAN[0], LAN[3])), ("e", (LAN[2], LAN[1], E0, LAN[3]))): plate(h, f"roof.c{tag}", [q], RF, 0.25, "steelDeck", 4, REDROOF, CEILP, step=5.4, kind="roof", shown=True, supports=",".join(TR) + ("," + kk if tag == "s" else ""))
m = b.on(-7.4, 3.0, RF)
for (x0, y0), (x1, y1), o in (((LAN[0], LAN[1]), (LAN[2], LAN[1]), (0, 1, 0)), ((LAN[2], LAN[1]), (LAN[2], LAN[3]), (-1, 0, 0)), ((LAN[2], LAN[3]), (LAN[0], LAN[3]), (0, -1, 0)), ((LAN[0], LAN[3]), (LAN[0], LAN[1]), (1, 0, 0))): m.quad((x0, y0, RF - 0.25), (x1, y1, RF - 0.25), (x1, y1, RF + 0.23), (x0, y0, RF + 0.23), CEILP, o)
