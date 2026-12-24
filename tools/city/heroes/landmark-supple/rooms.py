# Walls between rooms, the columns in the big rooms, and level 4. Runs inside model.py.
N0, N1, S0, S1_ = (CN, 6.957), (CNS, 7.834), (CSN, 9.382), (CSS, 10.54)  # where the corridors turn
def V(name, x, y0, y1, k, doors=()): return P(name, (x, y0), (x, y1), k, [{**d, "at": d["at"] - y0} for d in doors])
def H_(name, y, x0, x1, k, doors=()): return P(name, (x0, y), (x1, y), k, [{**d, "at": d["at"] - x0} for d in doors])
def U_(name, v, u0, u1, k, doors=()): return P(name, (u0, v), (u1, v), k, [{**d, "at": d["at"] - u0} for d in doors], W)
def X_(name, u, v0, v1, k, doors=()): return P(name, (u, v0), (u, v1), k, [{**d, "at": d["at"] - v0} for d in doors], W)
def I(at, **more): return D_(at, None, **more)  # between two rooms: a doorway without a leaf
WEST, MID, OUTX, OUTV = -34.92, -9.3, 21.76, -24.12

for k in (0, 1, 2):
    # Bar: two corridors, joined at the west end and beside the main stair.
    V("cn", CNS, -32.5, N1[1], k, [D_(-28.6), D_(-20.0), O(-13.1, 4.1), O(MID, 2.3), D_(-4.0), D_(3.6)])
    V("cs", CSN, -32.5, S0[1], k, [D_(-27.0, hinge=1), D_(-18.0, hinge=1), D_(-13.1, None), O(MID, 2.3), D_(-2.6, hinge=1), D_(5.2, hinge=1)])
    V("ss", CSS, -29.8, S1_[1], k, [D_(-28.0, swing=-1), D_(-21.4, swing=-1), D_(-18.0, swing=-1), D_(-12.2, swing=-1), D_(-8.8, swing=-1), D_(-3.0, swing=-1), D_(0.4, swing=-1), D_(8.4, swing=-1)])
    H_("we", WEST, 0.2, 15.0, k, [I(3.6, wide=1.6), I(12.2, wide=1.8, high=2.4)]); H_("wi", -32.5, CNS, CSN, k, [D_(6.0)])
    H_("c1", -24.5, CNS, CSN, k, [I(4.2)]); H_("c2", -15.6, CNS, CSN, k, [I(9.5)]); H_("c3", -10.6, CNS, CSN, k, [I(9.5)]); V("lf", 8.2, -15.6, -10.6, k); H_("c4", -8.0, CNS, CSN, k, [D_(8.0)]); H_("c5", 0.0, CNS, CSN, k, [I(4.0)])
    P("cb", N1, S0, k, [I(4.6)]); P("sb", S1_, (OUTX, 12.24), k, [I(2.4)])
    H_("s1", -29.8, CSS, OUTX, k); H_("s0", -33.45, 16.15, OUTX, k)
    for tag, y, x in (("s2", -19.76, 16.0), ("s3", -10.57, 20.2), ("s4", -1.39, 16.0)): H_(tag, y, CSS, OUTX, k, [I(x)])
    # Wing.
    U_("wn", VNS, 4.479, 28.4, k, [D_(7.4, swing=-1), D_(14.0, swing=-1), D_(24.0, swing=-1)]); U_("ws", VSN, -0.932, 28.4, k, [D_(2.6), D_(15.6), D_(22.0)])
    se = [D_(0.4, swing=-1), D_(9.0, swing=-1), D_(13.4, None, wide=1.8, high=2.4) if k == 0 else D_(13.4, swing=-1), D_(17.6, swing=-1), D_(26.4, swing=-1)]
    U_("wo", VSS, -2.092, 28.4, k, se)
    X_("we1", 28.4, VSN, VNS, k, [D_(-10.4)]); X_("we2", 28.4, OUTV, VSS, k, [D_(-19.4)]); X_("w1", 10.0, VSN, VNS, k, [I(-8.8)]); X_("w2", 19.5, VSN, VNS, k, [I(-12.0)])
    X_("fin", 30.45, OUTV, -20.6, k, [O(-22.3, 2.4)]); X_("st", 32.24, -12.5, -4.05 if k == 0 else VN, k, [D_(-5.8, swing=-1)]); U_("sb2", -7.62, 32.24, 35.8, k)
    if k == 0: X_("a1", 11.19, OUTV, VSS, k, [D_(-19.6)]); X_("a2", 15.62, OUTV, VSS, k, [D_(-19.6)])
    else: X_("a1", 6.66, OUTV, VSS, k, [I(-19.6)]); X_("a2", 15.62, OUTV, VSS, k, [I(-22.6)])
    if not k: continue
    # Rooms on the court side, only above the hill.
    V("cc", CN, -34.5, -10.35, k, [D_(-31.0), D_(-24.0), D_(-20.4), D_(-15.0), I(-11.95, wide=1.4)]); V("cd", CN, -1.7, N0[1], k, [D_(1.0)])
    H_("n1", -22.09, -9.44, CN, k, [I(-3.0)]); H_("n2", -13.5, -9.44, CN, k, [D_(-3.4)])
    if k == 1: H_("n3", -10.35, -6.4, CN, k, [D_(-3.2, None, wide=1.4)]); H_("n4", -1.7, -6.4, CN, k, [D_(-3.4, None, wide=1.4)])
    else: H_("n3", -10.35, -9.1, CN, k, [D_(-3.2, None, wide=1.4)]); H_("n4", -1.7, -4.3, CN, k, [D_(-2.6)])
    U_("wn2", VN, 5.838, 29.5, k, [D_(11.4), D_(15.4), D_(23.6), D_(28.0)]); X_("b1", 13.53, VN, 3.62, k, [I(1.6)]); X_("b2", 21.7, VN, 3.5, k, [I(1.6)]); X_("b3", 29.5, VN, 0.4, k, [I(-1.6)]); U_("b4", VN, 29.5, 35.8, k, [D_(34.0)])

for k in (0, 1, 2):
    for x, y in ((6.1, -28.6), (6.1, -20.2), (6.1, -4.0), (6.1, 4.2), (17.6, -24.6), (17.6, -15.2), (17.6, -6.0), (17.6, 3.6), (4.6, -38.0), (10.4, -38.0)): core(x, y, k)
    for u, v in ((5.0, -10.4), (14.8, -10.4), (24.0, -10.4), (2.2, -20.6), (22.0, -20.6)): core(u, v, k, F=W)
    if k:
        for x, y in ((-5.4, -30.6), (-5.4, -26.4), (-5.4, -17.8)): core(x, y, k)
        for u in (17.6, 25.6): core(u, -0.2, k, F=W)
        core(8.0, -0.4, k, F=W)

# Level 4: the insect room, the falconer's stair, a laboratory, and a glasshouse on the roof.
k = 3
V("t1", -1.4, -22.05, -10.9, k, [D_(-19.6), D_(-12.6)]); H_("t2", -16.4, -9.5, -1.4, k, [I(-6.0)]); H_("t3", -15.6, 2.9, 7.95, k); V("t4", 2.9, -22.05, -15.6, k, [D_(-20.2)]); core(-5.4, -19.4, k)
GH = (1.0, -29.6, 7.4, -22.4); GZ, GT = 2.5, 3.9  # eaves and ridge of the glasshouse above its floor
def glasshouse():
    x0, y0, x1, y1 = GH; mid = (x0 + x1) / 2; Z0 = L[3]; ALU = "paint#c8cdc8@0.3"
    walls = (("gh.w", (x0, y1), (x0, y0), 3, ()), ("gh.s", (x0, y0), (x1, y0), 3, (1,)), ("gh.e", (x1, y0), (x1, y1), 3, ()))
    for name, a, z, n, doors in walls:
        a, z = (z, a); f = Facade(kit, name, a, z); w = f.length / n
        for i in range(n):
            s0, s1 = w * i, w * (i + 1); dr = i in doors
            p = f.panel(f"{name}.p{i}", s0, s1, Z0, Z0 + (0.6 if not dr else 0.02), "block", 0.2, 3) if not dr else None
            if p: f.mesh(p).box((s0, -0.2, Z0), (s1, 0, Z0 + 0.6), "block#b9b4a8@0.4", "z-")
            q = f.panel(f"{name}.g{i}", s0, s1, Z0 + (0 if dr else 0.6), Z0 + GZ, "curtainWall", 0.1, 3, kind="wall", opening=((s0 + s1) / 2 - 0.65, Z0, (s0 + s1) / 2 + 0.65, Z0 + 2.2) if dr else None); m = f.mesh(q); b0 = Z0 + (0 if dr else 0.6)
            for s_ in (s0 + 0.03, s1 - 0.03, *(((s0 + s1) / 2 - 0.68, (s0 + s1) / 2 + 0.68) if dr else ((s0 + s1) / 2,))): m.box((s_ - 0.03, -0.1, b0), (s_ + 0.03, 0, Z0 + GZ), ALU, "z- z+")
            m.box((s0, -0.12, Z0 + GZ - 0.08), (s1, 0.02, Z0 + GZ), ALU, "x- x+")
            if dr: m.box(((s0 + s1) / 2 - 0.65, -0.1, Z0 + 2.2), ((s0 + s1) / 2 + 0.65, 0, Z0 + 2.27), ALU, "x- x+")
            c0, c1 = s0 + 0.06, s1 - 0.06
            for a0, a1 in (((c0, (s0 + s1) / 2 - 0.71), ((s0 + s1) / 2 + 0.71, c1)) if dr else ((c0, c1),)): [m.upright([(a0, b0), (a1, b0), (a1, Z0 + GZ - 0.08), (a0, Z0 + GZ - 0.08)], y, "glass#9db3a6", o) for y, o in ((-0.04, 1), (-0.05, -1))]
    for tag, xa in (("a", x0), ("b", x1)):
        n = 3
        for i in range(n):
            ya, yb = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; q = [(xa, ya, Z0 + GZ), (xa, yb, Z0 + GZ), (mid, yb, Z0 + GT), (mid, ya, Z0 + GT)]
            kit.slope(f"gh.r{tag}{i}", q, "glass", 3, ALU, step=(4, 4), thickness=0.08, back=ALU, kind="roof")
glasshouse()
