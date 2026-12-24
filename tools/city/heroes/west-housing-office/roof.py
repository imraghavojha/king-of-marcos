# The low hall's shell with its columns and roof, the little tower's stair, the skirt of tiles, the lantern, the stair head. Runs inside model.py.
near_wall = lambda x, y, z: min((p for p in kit.panels if p.kind in ("wall", "partition") and abs(p.center[2] - z) < 2.4), key=lambda p: math.dist(p.center[:2], (x, y))).name
# ---- The low hall.
GX, GY = [X1, 13.1, 19.7, HX1 - 0.3], [HY0 + 0.3, -4.9, 1.0, 6.9, 12.9, HY1 - 0.3]
for i, (x0, x1) in enumerate(zip([IX1] + GX[1:], GX[1:])):
    for j, (y0, y1) in enumerate(zip(GY, GY[1:])):
        if j == 4 and i == 2: y1 = TY0 + 0.3
        plate(h, f"g.h{i}{j}", [(x0, y0, x1, y1)], G, 0.5, "slab", 0, lambda x, y: GF, None, step=6.7)
plate(h, "g.tw", [(19.7, TY0 + 0.3, TX1 - 0.3, TY1 - 0.3)], G, 0.5, "slab", 0, GF, None, step=7.4)
def steel_column(name, x, y, z0, z1, k=0, r=0.12, tone="paint#6f8577@0.3"):
    p = kit.panel(name, "column", "steelColumn", (x, y, (z0 + z1) / 2), 0, 0, (2 * r, z1 - z0, 2 * r), k); m = p.mesh((x, y, z0), True); m.box((-r, -r, 0), (r, r, z1 - z0), tone, "z- z+"); m.box((-r - 0.01, -r - 0.01, 0.1), (r + 0.01, r + 0.01, 1.3), YELLOW, "z- z+"); return p.name
HT = {}
for j, y in enumerate(GY[1:5], 1):
    cs = [steel_column(f"col.h{i}{j}", x, y, G, WRF - 0.25) for i, x in ((1, 13.1), (2, 19.7))]
    HT[j] = [truss(f"truss.h{j}{i}", (a, y), (c, y), ",".join(q), 1, 3.55, WRF - 0.25, "paint#6f8577@0.3", 1.6) for i, (a, c, q) in enumerate(((X1, 13.1, (near_wall(WH, y, 1.8), cs[0])), (13.1, 19.7, cs), (19.7, HX1 - 0.3, (cs[1], near_wall(HX1 - 0.15, y, 1.8)))))]
for i, (x0, x1) in enumerate(zip(GX, GX[1:])):
    for j, (y0, y1) in enumerate(zip(GY, GY[1:])):
        sup = [HT[q][i] for q in (j, j + 1) if q in HT]
        if j == 4 and i == 2: x1, y1 = TX0, HY1 - 0.3
        plate(h, f"roof.h{i}{j}", [(x0, y0, x1, y1)], WRF, 0.25, "steelDeck", 1, REDROOF, RU, step=6.7, kind="roof", shown=True, supports=",".join(sup))
plate(h, "roof.h9", [(TX0, 12.9, HX1 - 0.3, TY0)], WRF, 0.25, "steelDeck", 1, REDROOF, RU, step=6.7, kind="roof", shown=True, supports=HT[4][2])
# ---- The little tower: a street door half way up, a flight down to the stores, a flight up to the room over the roof.
TT, UPT = Frame(21.52, 17.9, -math.pi / 2), Frame(26.2, 17.9, -math.pi / 2); CONCS = "concrete#a9a396@0.4"
p = kit.slab("t.land", 20.69, 17.9, 27.04, 19.95, TZ, TZ - G, "concrete", 0, TERRAZZO, None, edge=CONCS); b.floors.append((20.69, 17.9, 27.04, 19.95, TZ, p)); plate(h, "t.sill", [(22.9, 19.95, 24.9, TY1)], TZ, 0.3, "slab", 0, TERRAZZO, None)
Z.flight("t.a", TT, -0.8, 0.8, G, TZ, 2.3, 0, 0, 1); tm = (TZ + WRF) / 2; Z.flight("t.b", UPT, -0.8, 0.8, TZ, tm, 0, 2.3, 0, -1, supports="t.land")
q = [steel_column(f"t.p{i}", x, y, G, tm - 0.2, 0, 0.06) for i, (x, y) in enumerate(((25.4, 15.45), (25.4, 13.7), (26.9, 13.7)))]
p = kit.slab("t.mid", 25.3, 13.59, 27.04, 15.6, tm, 0.2, "slab", 1, STEP, SIDE_ := "paint#77706a@0.2", edge=SIDE_, supports=",".join(q)); b.floors.append((25.3, 13.59, 27.04, 15.6, tm, p))
Z.flight("t.c", Frame(25.3, 14.45, math.pi), -0.78, 0.78, tm, WRF, 0, 2.3, 1, 1, supports="t.mid")
tp = steel_column("t.p9", 25.2, 15.5, G, WRF - 0.3, 0, 0.06)
plate(h, "t.up", [(20.69, 13.59, 23.0, 19.95), (23.0, 15.4, 25.3, 19.95)], WRF, 0.3, "slab", 1, TERRAZZO, CEILP, step=7)
m = b.on(24.5, 17.0, WRF)
for a, c, o in (((23.0, 15.4), (25.3, 15.4), (0, -1, 0)), ((25.3, 15.4), (25.3, 19.95), (1, 0, 0)), ((23.0, 13.59), (23.0, 15.4), (1, 0, 0))): m.quad((*a, WRF - 0.3), (*c, WRF - 0.3), (*c, WRF), (*a, WRF), CEILP, o)
for n, a, c in (("r0", (25.27, 15.4), (25.27, 19.95)), ("r1", (23.05, 15.43), (25.27, 15.43))): b.rail(f"t.{n}", a, c, WRF, 1, 1.02, {"steel": True, "top": WALNUT, "bars": IRONB})
b.rail("t.r2", (22.4, 17.93), (25.3, 17.93), TZ, 0, 1.02, {"steel": True, "top": WALNUT, "bars": IRONB})
def hips(tag, ring, z, slope, sup, e=0.5):
    x0, x1, y0, y1 = ring[0] - e, ring[2] + e, ring[1] - e, ring[3] + e; r = min(x1 - x0, y1 - y0) / 2; zt = z + r * slope; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    A, B = ((x0 + r, cy, zt), (x1 - r, cy, zt)) if x1 - x0 > y1 - y0 else ((cx, y0 + r, zt), (cx, y1 - r, zt)); c = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    for i, f_ in enumerate(([c[0], c[1], B, A], [c[1], c[2], B], [c[2], c[3], A, B], [c[3], c[0], A]) if x1 - x0 > y1 - y0 else ([c[0], c[1], A], [c[1], c[2], B, A], [c[2], c[3], B], [c[3], c[0], A, B])):
        if math.dist(A, B) < 0.12: f_ = f_[:3]
        n = len(kit.panels); kit.slope(f"{tag}.{i}", f_, "trussTile", 4, TILES_, step=(5.4, 5), thickness=0.18, back="planks#8a6a46@0.3")
        for p in since(n): p.props["supports"] = sup
tw = ",".join(p.name for p in kit.panels if p.name.startswith("t.") and p.kind == "wall" and p.center[2] > 4.6); hips("hipT", (TX0, TY0, TX1, TY1), THEAD - 0.02, 0.5, tw)

# ---- The skirt of tiles round the main roof, leaning on a plastered wall, with the cut corner under its own small roof.
SD, SO, SZ0, SZ1 = 3.4, 0.5, RF + 0.02, 15.78
def skirt(tag, a, c):
    """The tiles over the outer wall from a to c (outdoors on the left), mitred at both ends."""
    l = math.dist(a, c); f = Facade(kit, f"sk.{tag}", a, c); s_, e_ = SD, l - SD; n = max(1, round((e_ - s_) / 4.6)); back = []
    for i in range(n):
        s0, s1 = s_ + (e_ - s_) * i / n, s_ + (e_ - s_) * (i + 1) / n; p = f.panel(f"sk.{tag}.b{i}", s0, s1, RF, SZ1 - 0.06, "studStucco", 0.16, 4, out=-SD + 0.16); p.props["panel"] = p.kind = "parapet"; m = f.mesh(p); m.upright([(s0, RF), (s1, RF), (s1, SZ1 - 0.06), (s0, SZ1 - 0.06)], -SD, STUC, -1); m.box((s0 - 0.05, -SD - 0.05, SZ1 - 0.06), (s1 + 0.05, -SD + 0.2, SZ1 + 0.05), STONE, "x- x+"); back.append(p.name)
        if i % 2 == 0:
            c0, w_ = (s0 + s1) / 2, 0.6; m.upright([(c0 - w_, RF + 0.55), (c0 + w_, RF + 0.55), (c0 + w_, RF + 1.15), (c0 - w_, RF + 1.15)], -SD - 0.01, "paint#3f4543@0.4", -1); [m.quad((c0 - w_, -SD - 0.01, RF + 0.72 + j * 0.2), (c0 + w_, -SD - 0.01, RF + 0.72 + j * 0.2), (c0 + w_, -SD - 0.07, RF + 0.6 + j * 0.2), (c0 - w_, -SD - 0.07, RF + 0.6 + j * 0.2), "paint#8f948e@0.35", (0, -1, 0.5)) for j in range(3)]
    n0 = len(kit.panels); kit.slope(f"sk.{tag}.t", [f.point(-SO, SO, SZ0), f.point(l + SO, SO, SZ0), f.point(l - SD, -SD, SZ1), f.point(SD, -SD, SZ1)], "trussTile", 4, TILES_, step=(5.2, 6), thickness=0.18, back="planks#8a6a46@0.3")
    for p in since(n0): p.props["supports"] = ",".join(back)
    return ",".join(back)
SK = {t: skirt(t, a, c) for t, a, c in (("w", (X0, Y0), (X0, Y1)), ("n", (X0, Y1), (X1, Y1)), ("e", (X1, Y1), (X1, Y0)), ("s", (X1, Y0), (X0, Y0)))}
ND = Frame((B1[0] + B2[0]) / 2, (B1[1] + B2[1]) / 2, math.atan2(B1[1] - B2[1], B1[0] - B2[0]))  # u along the cut corner's front, -v into the house
nw = math.dist(B1, B2) / 2 + SO; ns = (SZ1 - SZ0) / (SD + SO); AP = (*ND(0, SO - nw), SZ0 + nw * ns); IN = (*ND(0, -7.0), SZ0 + nw * ns); n0 = len(kit.panels)
kit.slope("sk.c0", [(*ND(-nw, SO), SZ0), (*ND(nw, SO), SZ0), AP], "trussTile", 4, TILES_, step=(7, 6), thickness=0.18, back="planks#8a6a46@0.3")
for o in (1, -1): kit.slope(f"sk.c{o + 2}", [(*ND(o * nw, SO), SZ0), (*ND(o * nw, -5.6), SZ0), IN, AP], "trussTile", 4, TILES_, step=(8, 6), thickness=0.18, back="planks#8a6a46@0.3")
for p in since(n0): p.props["supports"] = "p.b1.3.0,p.b0.3.0,p.b2.3.0"

# ---- The lantern over the court and the head of the brick stair.
LZ = RF + 1.05
def box_walls(tag, x0, y0, x1, y1, top, styles):
    for i, (p, q, n) in enumerate((((x0, y0), (x0, y1), styles[0][0]), ((x0, y1), (x1, y1), styles[1][0]), ((x1, y1), (x1, y0), styles[2][0]), ((x1, y0), (x0, y0), styles[3][0]))): side(f"{tag}{i}", p, q, n, styles[i][1], ks=(4,), foot=None, top=top, inner=CEILP, build="studStucco")
    return ",".join(p.name for p in kit.panels if p.kind == "wall" and p.name.startswith(f"p.{tag}"))
pane = lambda k, i: dict(w=2.7, h=0.62, sill=0.22, cols=3, frame=SASH, reveal=STUC, deep=0.1); pane2 = lambda k, i: dict(w=2.1, h=0.62, sill=0.22, cols=3, frame=SASH, reveal=STUC, deep=0.1)
sup = box_walls("ln", LAN[0] - 0.3, LAN[1] - 0.3, LAN[2] + 0.3, LAN[3] + 0.3, LZ, ((2, pane2), (2, pane), (2, pane2), (2, pane)))
plate(h, "roof.ln", [(LAN[0] - 0.6, LAN[1] - 0.6, LAN[2] + 0.6, LAN[3] + 0.6)], LZ + 0.2, 0.2, "steelDeck", 4, REDROOF, CEILP, step=4, kind="roof", shown=True, supports=sup)
SHX, SHT = E1 - 0.1, RF + 2.5
sup = box_walls("sh", -7.2, S1_ - 0.12, SHX, -8.95, SHT, ((1, None), (3, lambda k, i: dict(w=1.1, h=2.12, sill=0, open=True, cols=1, solid=PDOOR, reveal=STUC) if i == 2 else None), (1, None), (2, lambda k, i: win(1.4, 0.8, 1.2, rails=()))))
plate(h, "roof.sh", [(-7.4, S1_ - 0.32, SHX + 0.2, -8.75)], SHT + 0.2, 0.2, "steelDeck", 4, REDROOF, CEILP, step=4, kind="roof", shown=True, supports=sup)
# The low hall's roof as the staff's terrace: units and a pipe on sleepers, as the aerial shows them.
