# Outer walls, floors, columns, stairs, roofs. Runs inside model.py.
def since(n): return kit.panels[n:]
def outdoors(panels):
    """Pieces drawn by the indoor kit that stand in the open air: what they show indoors joins what they show outside."""
    for p in panels:
        for (o_, in_, t_), m_ in list(p.meshes.items()):
            if not in_: continue
            del p.meshes[o_, in_, t_]; out = p.meshes.get((o_, False, t_))
            if out is None: p.meshes[o_, False, t_] = m_; continue
            for mat, (pos, nor, idx) in m_.parts.items(): q_, r_, i_ = out._part(mat); base = len(q_); q_.extend(pos); r_.extend(nor); i_.extend(base + i for i in idx)
def win(w=1.9, h=1.95, sill=0.85, **m): return dict(w=w, h=h, sill=sill, cols=m.pop("cols", 2), rails=m.pop("rails", (1.3,)), frame=SASH, reveal=m.pop("reveal", STUC), shelf=STONE, deep=0.14, **m)
def tall(w=2.1, **m): return win(w, 2.65, 0.45, rails=(1.55,), cols=3, round=True, n=8, **m)
def low(w=1.6, sill=1.7, high=1.3): return win(w, high, sill, rails=(), reveal=BASE)
skin = lambda k: BASE if k == 0 else STUC
def side(tag, p, q, bays, style, foot=-1.6, ks=(0, 1, 2, 3), inner=OFFICE, wall=skin, build="brick", wing=None, top=None):
    f = (wing or X).edge(tag, p, q, bays, ks, style, wall, foot=foot, inner=inner, build=build, top=top)
    if (wing or X) is X:
        if 0 in ks: X.course(f, F1 - 0.3, 0.3, 0.07, STONE, 0)
        if 1 in ks: X.course(f, F2 - 0.16, 0.16, 0.05, STONE, 1)
        if 3 in ks: X.course(f, RF - 0.42, 0.42, 0.09, STONE, 3)
    return f
up3 = lambda k: tall() if k == 1 else win(1.9, 2.0, 0.8) if k == 2 else win(1.9, 1.7, 0.85)
GRY, PDOOR = "paint#8e9a92@0.3", "paint#5d2a26@0.2"
fw = side("w", (X0, Y0), B3, 8, lambda k, i: (low() if i < 2 else None) if k == 0 else up3(k))
side("b0", B3, B2, 1, lambda k, i: None if k == 0 else tall(2.0) if k == 1 else win(2.6, 2.0, 0.8, cols=3))
fdoor = side("b1", B2, B1, 1, lambda k, i: None if k == 0 else dict(w=2.8, h=2.95, sill=0, open=True, cols=2, frame=BRONZE, reveal=STONE) if k == 1 else win(3.4, 2.0, 0.8, cols=4))
side("b2", B1, B0, 1, lambda k, i: None if k == 0 else tall(2.0) if k == 1 else win(2.6, 2.0, 0.8, cols=3))
fn = side("n", B0, (X1, Y1), 6, lambda k, i: up3(k) if k else None)
# The east side stands over the low hall: its lowest storey is an inner wall there.
EM = [i * (Y1 - Y0) / 9 for i in range(10)]; split = Y1 - HY1
side("e0", (X1, Y1), (X1, HY1), 1, None)
side("e2", (X1, HY0), (X1, Y0), [0, HY0 - (Y1 - EM[7]), HY0 - (Y1 - EM[8]), HY0 - Y0], lambda k, i: None if i == 0 else low() if k == 0 else up3(k))
EB = [0] + [EM[i] - split for i in range(1, 7)] + [HY1 - HY0]
fe = side("e1", (X1, HY1), (X1, HY0), EB, lambda k, i: dict(at=2.3, rel=True, w=1.5, h=2.55, sill=0.43, open=True, cols=1, frame=BRONZE, reveal=STONE) if (k, i) == (1, 4) else up3(k), foot=None, ks=(1, 2, 3))
SDOOR = -1.1
fs = side("s", (X1, Y0), (X0, Y0), 6, lambda k, i: dict(at=X1 - SDOOR, w=1.7, h=2.4, sill=0, open=True, cols=2, solid=PDOOR, reveal=BASE) if (k, i) == (0, 1) else low() if k == 0 else up3(k))
# The low hall and the little tower in its corner.
hb = lambda k: BASE
def hs(k, i): return {0: dict(w=3.7, h=3.5, sill=0, open=True, cols=0, reveal=STONE), 1: dict(w=1.2, h=2.2, sill=0, open=True, cols=1, solid=PDOOR, reveal=BASE), 2: dict(w=3.7, h=3.5, sill=0, cols=1, rails=(0.58, 1.17, 1.75, 2.33, 2.92), solid=GRY, frame=GREY, reveal=STONE), 3: low(2.6, 2.3)}[i]
hstuc = lambda k: STUC
STX = X1 + 2.35  # where the terrace opens to the outer stair
side("n0", (X1, HY1), (STX, HY1), 1, None, wing=Y, ks=(0,), foot=-1.2, inner=BLOCK, wall=hstuc)
q_n = side("n", (STX, HY1), (TX0, HY1), 3, None, wing=Y, ks=(0,), foot=-1.2, inner=BLOCK, wall=hstuc, top=WTOP)
q_e = side("e", (HX1, TY0), (HX1, HY0), 5, lambda k, i: low(2.6, 2.5, 1.2), wing=Y, ks=(0,), foot=-2.4, inner=BLOCK, wall=hstuc, top=WTOP)
q_s = side("s", (HX1, HY0), (X1, HY0), [0, 5.6, 8.6, 14.2, HX1 - X1], hs, wing=Y, ks=(0,), foot=-2.4, inner=BLOCK, wall=hstuc, top=WTOP)
TZ = 1.16  # the landing behind the tower's street door
side("w", (TX0, HY1), (TX0, TY1), 1, None, wing=Z, ks=(0, 1), foot=-1.2, inner=BLOCK, wall=hstuc)
t_n = side("n", (TX0, TY1), (TX1, TY1), 1, lambda k, i: dict(w=1.6, h=2.4, sill=TZ - G, open=True, cols=1, solid=PDOOR, reveal=STONE) if k == 0 else win(3.0, 1.6, 0.7, cols=3), wing=Z, ks=(0, 1), foot=-1.2, inner=BLOCK, wall=hstuc)
t_e = side("e", (TX1, TY1), (TX1, TY0), 1, lambda k, i: low(2.4, 2.9, 1.3) if k == 0 else win(3.0, 1.6, 0.7, cols=3), wing=Z, ks=(0, 1), foot=-2.0, inner=BLOCK, wall=hstuc)
side("s", (TX1, TY0), (HX1, TY0), 1, None, wing=Z, ks=(0, 1), foot=-2.0, inner=BLOCK, wall=hstuc)
side("s1", (HX1, TY0), (TX0, TY0), 1, lambda k, i: win(2.6, 1.6, 0.7, cols=3), wing=Z, ks=(1,), foot=None, inner=BLOCK, wall=hstuc)
side("w1", (TX0, TY0), (TX0, HY1), [0, 2.4, HY1 - TY0], lambda k, i: dict(w=1.2, h=2.15, sill=0, open=True, cols=1, solid=PDOOR, reveal=STONE) if i == 0 else win(1.7, 1.6, 0.7), wing=Z, ks=(1,), foot=None, inner=BLOCK, wall=hstuc)
X.joints(tone=OFFICE); Z.joints(Y, tone=BLOCK)

# ---- Floors, cell by cell of the grid, so that every slab finds a wall under its edge.
XS, YS_ = [IX0, W0, W1, E0, E1, IX1], [IY0, S0_, S1_, KEY, N0, N1, IY1]
SA = (W1, -2.02, -7.88, KEY - 0.24); SB = (-6.92, S1_ + 0.08, E0, -9.18)  # the wells of the two stairs
def nib_ring(d=0.3):
    """The cut corner inside its walls."""
    ux, uy = (B1[0] - B2[0]) / math.dist(B1, B2), (B1[1] - B2[1]) / math.dist(B1, B2); nx, ny = uy, -ux  # along the front, and inward
    a, c = (B2[0] + (ux + nx) * d, B2[1] + (uy + ny) * d), (B1[0] + (nx - ux) * d, B1[1] + (ny - uy) * d); la = (IX0 - a[0]) / nx; lc = (IY1 - c[1]) / ny
    return [(IX0, a[1] + ny * la), a, c, (c[0] + nx * lc, IY1)]
NR = nib_ring()
def floor(k, over, ceiling, void=False, foyer=None):
    z, t = UP[k], 0.3 if k else 0.5
    for i, (x0, x1) in enumerate(zip(XS, XS[1:])):
        for j, (y0, y1) in enumerate(zip(YS_, YS_[1:])):
            if void and i == 2 and j == 3: continue
            holes = [q for q in ((SA,) if k in (1, 2, 3) else ()) + ((SB,) if k else ()) if i == 2 and j == 2]
            sup = foyer if foyer and i <= 1 and j >= 4 else None
            plate(h, f"f{k}.{i}{j}", [(x0, y0, x1, y1)], z, t, "slab", k, over, None if k == 0 else ceiling, holes=[(min(q[0], q[2]), min(q[1], q[3]), max(q[0], q[2]), max(q[1], q[3])) for q in holes], step=5.4, supports=sup)
    plate(h, f"f{k}.nib", [[NR[0], NR[1], NR[2], NR[3], (IX0, IY1)]], z, t, "slab", k, over, None if k == 0 else ceiling, step=9)
LINO, BOARDS, DARKF, REDTILE, CARP, CARP2 = "tileFloor#9da394@0.25", "woodFloor#a9835a@0.2", "concrete#8f938e@0.3", "tileFloor#a5674f@0.25", "carpet#6f6a58@0.25", "carpet#5d6670@0.25"
GF = "concrete#a7a49a@0.3"
def over1(x, y):
    if x > E1: return LINO if y < 6 else CARP
    if x < W0 and y < 10.4: return CARP2
    if y < S0_: return BOARDS
    if y > N1 and x > -9.7: return CARP
    return TERRAZZO
def over2(x, y): return CARP if y > N1 and x > W0 else CARP2 if x < W0 or x > E1 else LINO if y < S0_ else TERRAZZO
def over3(x, y): return CARP2 if y > N1 and x > W0 else BOARDS if x < W0 else CARP if x > E1 or y < S0_ else TERRAZZO
C1, C2 = (-14.6, 15.2), (-9.7, 12.95)
for name, (x, y) in (("col.f1", C1), ("col.f2", C2)): column(h, name, x, y, F1, F2 - 0.3, 1, 0.2, LOB)
floor(0, lambda x, y: GF if x > W0 or y < 2 else DARKF, None); floor(1, over1, CEILP); 
foy = "col.f1,p.w.1.7,p.b0.1.0,p.b2.1.0,p.n.1.0"
floor(2, over2, CEILP, True, foy); floor(3, over3, CEILP, True); 
# The roof over the court hangs from two trusses and has a lantern of upright glass.
LAN = (-10.6, 3.7, -4.1, 8.8)
def truss(name, a, c, sup, k, z0, z1, tone="paint#e2ddd0@0.15", cells=1.5):
    l = math.dist(a, c); yaw = math.atan2(c[1] - a[1], c[0] - a[0]); p = kit.panel(name, "roof", "steelColumn", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, z1 - 0.08), yaw, 0, (l, 0.16, 0.16), k, supports=sup); m = p.mesh(None, True); hh = z1 - z0; n = max(2, round(l / cells)); z_ = 0.08 - hh
    for z in (0.02, z_ + 0.06): m.box((-l / 2, -0.06, z - 0.05), (l / 2, 0.06, z + 0.05), tone, "x- x+")
    for i in range(n): u0, u1 = -l / 2 + l * i / n, -l / 2 + l * (i + 1) / n; w0, w1 = (0, z_ + 0.06) if i % 2 else (z_ + 0.06, 0); m.beam((u0, 0, w0), (u1, 0, w1), 0.06, 0.06, tone, caps=False)
    return p.name
RU = "seamMetal#b9b8ac@0.3"
def rooftop(x, y): return REDROOF
for i, (x0, x1) in enumerate(zip(XS, XS[1:])):
    for j, (y0, y1) in enumerate(zip(YS_, YS_[1:])):
        if i == 2 and j == 3: continue
        plate(h, f"roof.{i}{j}", [(x0, y0, x1, y1)], RF, 0.25, "steelDeck", 4, rooftop, CEILP, holes=[(SB[0], SB[1], SB[2], SB[3])] if (i, j) == (2, 2) else [], step=5.4, kind="roof", shown=True)
plate(h, "roof.nib", [[NR[0], NR[1], NR[2], NR[3], (IX0, IY1)]], RF, 0.25, "steelDeck", 4, rooftop, CEILP, step=9, kind="roof", shown=True)
