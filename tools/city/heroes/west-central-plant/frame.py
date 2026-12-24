# Floors, roofs, inner walls, columns and trusses, the brick stair, the steel stair outside. Runs inside model.py.
CELLAR = {"south": (14.75, -42.19, 17.85, -15.9), "cellar": (1.0, -15.9, 18.36, -6.0), "north": (3.6, -6.0, 6.8, 30.0), "head": (0.0, 30.0, 9.43, 41.12), "stub": (-8.0, 33.0, 0.0, 36.0)}  # what lies under the plant floor
def outdoors(panels):
    """Pieces drawn by the indoor kit that stand in the open air: what they show indoors joins what they show outside."""
    for p in panels:
        for (o_, in_, t_), m_ in list(p.meshes.items()):
            if not in_: continue
            del p.meshes[o_, in_, t_]; out = p.meshes.get((o_, False, t_))
            if out is None: p.meshes[o_, False, t_] = m_; continue
            for mat, (pos, nor, idx) in m_.parts.items(): q_, r_, i_ = out._part(mat); base = len(q_); q_.extend(pos); r_.extend(nor); i_.extend(base + i for i in idx)
def since(n): return kit.panels[n:]
LIGHTF, DARKF = "concrete#a7a49a@0.25", "concrete#8d9189@0.3"
# ---- The plant floor: on the earth, except over the cellar and the tunnels.
def ground_floor(tag, x0, y0, x1, y1, over): plate(h, f"g.{tag}", [(x0, y0, x1, y1)], P0, 0.55, "slab", 0, over, None, holes=[q for q in CELLAR.values() if q[0] < x1 - 0.02 and q[2] > x0 + 0.02 and q[1] < y1 - 0.02 and q[3] > y0 + 0.02], step=6.2)
REDTILE = "tileFloor#a5674f@0.25"
ground_floor("rear", -18.36, -41.9, 18.36, -18.0, lambda x, y: DARKF if x < -8 else LIGHTF); ground_floor("mid", -18.36, -18.0, 18.36, -4.46, LIGHTF); ground_floor("hall", -18.36, -4.46, 9.55, 28.42, lambda x, y: LIGHTF)
ground_floor("front", -19.27, 28.42, 9.55, 41.12, REDTILE); ground_floor("tower", -16.16, 41.12, -7.55, 43.85, REDTILE); ground_floor("fans", 9.55, -4.46, 21.99, 38.35, DARKF)
for tag, (x0, y0, x1, y1) in CELLAR.items():
    holes = [(6.19, 35.35, 9.43, 41.12)] if tag == "head" else [(10.6, -15.6, 16.0, -12.6)] if tag == "cellar" else []
    plate(h, f"lid.{tag}", [(x0, y0, x1, y1)], P0, 0.3, "concrete", 0, (lambda x, y: REDTILE if y > 28 else LIGHTF), "concrete#a9a396@0.45", holes=holes, step=4.7)
# ---- Upper floors.
SHAFT = (6.19, 35.35, 9.43, 41.12); BOARDS = "tileFloor#b9ad97@0.25"; LINO = "tileFloor#9da394@0.25"
VOID = (-7.12, 34.95, 3.55, 41.12)  # the lobby is two storeys high
CEILP = "paint#e4e0d4@0.15"
plate(h, "f1.front", [(-19.27, 28.42, 9.55, 41.12)], F1, 0.3, "slab", 1, lambda x, y: TERRAZZO if -7.1 < x < 6 else BOARDS if x < -7 else TERRAZZO, "paint#c9c5b8@0.25", holes=[SHAFT], step=5.2)
plate(h, "f2.front", [(-19.27, 28.42, 9.55, 41.12)], F2, 0.3, "slab", 2, lambda x, y: LINO, CEILP, holes=[SHAFT, VOID], step=5.2); plate(h, "f2.bay", [(-12.3, 26.8, 3.65, 28.42)], F2, 0.3, "slab", 2, LINO, HALLW, step=4.0)
for k in (1, 2): plate(h, f"f{k}.tower", [(-16.16, 41.12, -7.55, 43.85)], UP[k], 0.3, "slab", k, BOARDS if k == 1 else LINO, CEILP, step=5.2); plate(h, f"f{k}.rear", [(-18.36, -41.9, -8.0, -18.0)], UP[k], 0.3, "slab", k, LINO if k == 1 else DARKF, CEILP, step=5.2)
# ---- Roofs.
def roof(tag, x0, y0, x1, y1, holes=(), under=None, step=(5, 5), over=REDROOF, supports=None):
    made = plate(h, f"roof.{tag}", [(x0, y0, x1, y1)], RF, 0.25, "steelDeck", 3, over, under or "seamMetal#b9b8ac@0.3", holes=holes, kind="roof", shown=True, step=step, supports=supports); return made
FANS = [(15.9, YC + 5.385 + 10.77 * i) for i in range(4)]; FR = 4.2; HATCH = (9.7, -1.5, 11.12, 2.65)
roof("front", -19.27, 28.42, 9.55, 41.12, [SHAFT], CEILP, 5.2); roof("tower", -16.16, 41.12, -7.55, 43.85, (), CEILP, 5.2)
# ---- The steel of the two halls: columns, lattice trusses along them, the roof on top.
YT_ = [-11.4, -4.8, 1.8, 8.4, 15.0, 21.6]; TZ0, TZ1 = 8.95, 9.93; FRAMEC = "paint#6f8577@0.3"
def steel_column(name, x, y, z0=P0, z1=TZ1, k=0, r=0.15, foot=True):
    p = kit.panel(name, "column", "steelColumn", (x, y, (z0 + z1) / 2), 0, 0, (2 * r, z1 - z0, 2 * r), k); m = p.mesh((x, y, z0), True); H_ = z1 - z0
    for e in (-1, 1): m.box((-r, e * r - (0.03 if e > 0 else 0), 0), (r, e * r + (0.03 if e < 0 else 0), H_), FRAMEC, "z- z+")
    m.box((-0.02, -r + 0.03, 0), (0.02, r - 0.03, H_), FRAMEC, "z- z+ y- y+")
    if foot: m.box((-r - 0.14, -r - 0.14, 0), (r + 0.14, r + 0.14, 0.28), "concrete#a9a698@0.35", "z-"); [m.box((-r - 0.005, e * r - 0.032, 0.28), (r + 0.005, e * r + 0.032, 1.5), YELLOW, "z- z+") for e in (-1, 1)]
    return p
def truss(name, a, c, sup, k=2, z0=TZ0, z1=TZ1):
    l = math.dist(a, c); yaw = math.atan2(c[1] - a[1], c[0] - a[0]); p = kit.panel(name, "roof", "steelColumn", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (z0 + z1) / 2), yaw, 0, (l, 0.16, z1 - z0), k, supports=sup); hh = z1 - z0
    p.props["size"] = [round(l, 4), 0.16, 0.16]; p.center = (p.center[0], p.center[1], z1 - 0.08); m = p.mesh(None, True); n = max(2, round(l / 1.9)); z_ = 0.08 - hh
    for z in (0.02, z_ + 0.06): m.box((-l / 2, -0.07, z - 0.06), (l / 2, 0.07, z + 0.06), FRAMEC, "x- x+")
    for i in range(n):
        u0, u1 = -l / 2 + l * i / n, -l / 2 + l * (i + 1) / n; w0, w1 = (0, z_ + 0.06) if i % 2 else (z_ + 0.06, 0); m.beam((u0, 0, w0), (u1, 0, w1), 0.07, 0.07, FRAMEC, caps=False)
    return p
XC, WIN, WOUT = (-4.6,), -18.36, 9.43
near_wall = lambda x, y, z: min((p for p in kit.panels if p.kind in ("wall", "partition") and abs(p.center[2] - z) < 2.2), key=lambda p: math.dist(p.center[:2], (x, y))).name
exec(compile((HERE / "walls.py").read_text(), "walls.py", "exec"))
TRUSS = {}
for i, y in enumerate(YT_):
    e = 18.36 if y < YC else WOUT; steel_column(f"col.a{i}", -4.6, y); TRUSS[y] = [truss(f"truss.a{i}", (WIN, y), (-4.6, y), f"col.a{i},{near_wall(WX0, y, 8)}"), truss(f"truss.b{i}", (-4.6, y), (WOUT, y), f"col.a{i},{near_wall(9.55, y, 8)}")] if y > YC else None
    if y < YC: steel_column(f"col.m{i}", WOUT, y); TRUSS[y] = [truss(f"truss.a{i}", (WIN, y), (-4.6, y), f"col.a{i},{near_wall(WX0, y, 8)}"), truss(f"truss.b{i}", (-4.6, y), (WOUT, y), f"col.a{i},col.m{i}"), truss(f"truss.c{i}", (WOUT, y), (18.36, y), f"col.m{i},{near_wall(EX1, y, 8)}")]
XR = [-14.7, -1.4, 5.2, 11.8]
for i, x in enumerate((-1.4, 5.2, 11.8)): steel_column(f"col.r{i}", x, -30.0); TRUSS[x] = [truss(f"truss.r{i}", (x, -41.9), (x, -30.0), f"col.r{i},{near_wall(x, YS, 8)}"), truss(f"truss.s{i}", (x, -30.0), (x, -18.1), f"col.r{i},{near_wall(x, YD, 8)}")]
def hung_roof(tag, xs, ys, near, holes=(), over=REDROOF):
    for i, (x0, x1) in enumerate(zip(xs, xs[1:])):
        for j, (y0, y1) in enumerate(zip(ys, ys[1:])): roof(f"{tag}{i}.{j}", x0, y0, x1, y1, holes, None, 9, over, near(x0, y0, x1, y1))
def by_y(x0, y0, x1, y1):
    out = []
    for y in (y0, y1):
        t_ = TRUSS.get(round(y, 2)); out.append((t_[0] if x1 < -4.5 else t_[1] if x1 < 9.7 else t_[2]).name if t_ else near_wall((x0 + x1) / 2, y, 8))
    return ",".join(dict.fromkeys(out))
def by_x(x0, y0, x1, y1):
    out = []
    for x in (x0, x1): t_ = TRUSS.get(round(x, 2)); out.append((t_[0] if y1 < -29.9 else t_[1]).name if t_ else near_wall(x, (y0 + y1) / 2, 8))
    return ",".join(dict.fromkeys(out))
xs = [-19.0 + 0.64, -13.78, -9.19, -4.6, 0.08, 4.75, 9.43]
hung_roof("m", xs, [-18.0, -11.4, -4.8, 1.8, 8.4, 15.0, 21.6, 28.42], by_y); hung_roof("e", [9.43, 13.9, 18.36], [-18.0, -11.4, -4.46], by_y)
hung_roof("r", [-8.0, -1.4, 5.2, 11.8, 18.36], [-41.9, -35.95, -30.0, -24.05, -18.0], by_x); roof("rw", -18.36, -41.9, -8.0, -18.0, (), CEILP, 5.2)

# ---- The brick stair from the cellar to the roof, and the two towers with their tiled hips.
X.joints(tone=HALLW)
S1 = Frame(7.75, 35.35, math.pi / 2); STEP, SIDE = "granite#a59f93@0.25", "paint#77706a@0.2"
for k in (0, 1, 2): X.switch("s1", 7.75, 35.35, math.pi / 2, k, 5.76, 1.5, run=3.5)
def pit(tag, S, z0, z1, run, far, wide, tread=STEP, open_=(1, -1)):
    """Two flights round a half landing between two heights that are no storeys of the wing."""
    zm, g, w = (z0 + z1) / 2, 0.06, wide + 0.06; X.flight(f"{tag}.a", S, -g - wide, -g, z0, zm, 0, run, 0, open_[0], tread); c = S((run + far) / 2, 0); posts = []
    for i, (u, v) in enumerate(((run + 0.12, -w + 0.1), (run + 0.12, w - 0.1), (far - 0.1, -w + 0.1), (far - 0.1, w - 0.1))): q = kit.panel(f"{tag}.p{i}", "column", "steelColumn", (*S(u, v), (z0 + zm - 0.2) / 2), S.angle, 0, (0.1, zm - 0.2 - z0, 0.1), 0); S.box(q.mesh((0, 0, 0), True), (u - 0.05, v - 0.05, z0), (u + 0.05, v + 0.05, zm - 0.2), GREY, "z- z+"); posts.append(q.name)
    p = kit.panel(f"{tag}.l", "floor", "slab", (*c, zm - 0.1), S.angle, 0, (far - run, 2 * w, 0.2), 0, supports=",".join(posts)); m = p.mesh((0, 0, 0), True); tile_(m, S, run, -w, far, w, zm, tread); tile_(m, S, run, -w, far, w, zm - 0.2, SIDE, -1); S.box(m, (run, -w, zm - 0.2), (far, w, zm), SIDE, "z- z+"); b.floors.append((c[0] - 0.7, c[1] - 0.7, c[0] + 0.7, c[1] + 0.7, zm, p))
    X.flight(f"{tag}.b", S, g, g + wide, zm, z1, run, 0, 1, open_[1], tread, supports=p.name)
pit("s0", S1, T, P0, 3.5, 5.76, 1.5)
X.guard(3, S1, -1.62, -0.03)
HEAD = 12.9
def hips(tag, ring, z, slope, sup):
    cx, cy = sum(p[0] for p in ring) / 4, sum(p[1] for p in ring) / 4; e = 0.55; q = [(x + (e if x > cx else -e), y + (e if y > cy else -e)) for x, y in ring]; x0, x1, y0, y1 = min(p[0] for p in q), max(p[0] for p in q), min(p[1] for p in q), max(p[1] for p in q); r = min(x1 - x0, y1 - y0) / 2; zt = z + r * slope
    if x1 - x0 > y1 - y0: A, B = (x0 + r, cy, zt), (x1 - r, cy, zt)
    else: A, B = (cx, y0 + r, zt), (cx, y1 - r, zt)
    c = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    if x1 - x0 > y1 - y0: faces = ([c[0], c[1], B, A], [c[1], c[2], B], [c[2], c[3], A, B], [c[3], c[0], A])
    else: faces = ([c[0], c[1], A], [c[1], c[2], B, A], [c[2], c[3], B], [c[3], c[0], A, B])
    for i, f_ in enumerate(faces):
        if math.dist(A, B) < 0.12: f_ = [p for j, p in enumerate(f_) if not (p == B and A in f_)] if A in f_ else f_
        n = len(kit.panels); kit.slope(f"{tag}.{i}", f_, "trussTile", 4, TILES_, step=(5.4, 5), thickness=0.18, back="planks#8a6a46@0.3")
        for p in since(n): p.props["supports"] = sup
def crown(tag, x0, y0, x1, y1, top, styles, outer=True):
    """The brick walls of a stair head or a lookout above the roof, on all four sides."""
    for i, (p, q) in enumerate((((x1, y1), (x1, y0)), ((x1, y0), (x0, y0)), ((x0, y0), (x0, y1)), ((x0, y1), (x1, y1)))): f = side(f"{tag}{i}", p, q, styles[i][0], styles[i][1], foot=None, ks=(3,), top=top); X.course(f, top - 0.3, 0.3, 0.09, BAND, 3)
    return ",".join(p.name for p in kit.panels if p.kind == "wall" and p.name.startswith(tuple(f"p.{tag}{i}" for i in range(4))))
lookout = lambda k, i: dict(w=1.5, h=1.25, sill=0.85, open=True, cols=0, reveal=BRICK, ledge=BAND)
out_door = dict(w=1.1, h=2.15, sill=0, open=True, cols=1, solid=RED, reveal=BRICK)
w_tower = crown("tw", TX0, TY0, TX1, YT, HEAD, [(3, lookout), (3, lambda k, i: out_door if i == 1 else lookout(k, i)), (3, lookout), (3, lookout)])
w_head = crown("sh", SX0, 33.2, 9.85, YF, HEAD, [(3, lambda k, i: small_(1.0)), (1, lambda k, i: dict(out_door, at=1.2, rel=True)), (3, lambda k, i: small_(1.0) if i else None), (1, lambda k, i: small_(1.7, 0.8, 1.4))])
hips("hipT", [(TX0, TY0), (TX1, TY0), (TX1, YT), (TX0, YT)], HEAD - 0.12, 0.74, w_tower); hips("hipS", [(SX0, 33.2), (9.85, 33.2), (9.85, YF), (SX0, YF)], HEAD - 0.12, 0.74, w_head)
# Tile along the street and the west side, leaning on a plastered wall that stands on the roof.
def skirt(tag, a, c, deep, ends, z0=10.42, z1=12.35):
    """A strip of roof tiles over the outer wall from a to c (outdoors on the left), its back wall `deep` behind."""
    l = math.dist(a, c); f = Facade(kit, f"sk.{tag}", a, c); n = max(1, round(l / 4.4)); back = []
    for i in range(n):
        s0, s1 = l * i / n, l * (i + 1) / n; p = f.panel(f"sk.{tag}.b{i}", s0, s1, RF, z1 - 0.06, "studStucco", 0.16, 4, out=-deep + 0.16); p.props["panel"] = p.kind = "parapet"; m = f.mesh(p); m.upright([(s0, RF), (s1, RF), (s1, z1 - 0.06), (s0, z1 - 0.06)], -deep, BAND, -1); m.box((s0, -deep - 0.05, z1 - 0.06), (s1, -deep + 0.2, z1 + 0.05), BAND, "x- x+"); back.append(p.name)
        c0, w_ = (s0 + s1) / 2, 0.7; m.upright([(c0 - w_, RF + 0.75), (c0 + w_, RF + 0.75), (c0 + w_, RF + 1.6), (c0 - w_, RF + 1.6)], -deep - 0.01, "paint#3f4543@0.4", -1); [m.quad((c0 - w_, -deep - 0.01, RF + 0.8 + j * 0.2), (c0 + w_, -deep - 0.01, RF + 0.8 + j * 0.2), (c0 + w_, -deep - 0.07, RF + 0.68 + j * 0.2), (c0 - w_, -deep - 0.07, RF + 0.68 + j * 0.2), LOUV, (0, -1, 0.5)) for j in range(5)]
    e0, e1 = ends; pt = lambda s_, y, z: f.point(s_, y, z); before = len(kit.panels); kit.slope(f"sk.{tag}.t", [pt(-e0, 0.5, z0), pt(l + e1, 0.5, z0), pt(l + e1, -deep, z1), pt(-e0, -deep, z1)], "trussTile", 4, TILES_, step=(5.2, 6), thickness=0.18, back="planks#8a6a46@0.3")
    for p in since(before): p.props["supports"] = ",".join(back)
    m = f.mesh(next(p for p in kit.panels if p.name == back[0]));
    for e, o in ((0, -1), (l, 1)):
        if (e0, e1)[o > 0]: [m.face([(e, y0, RF), (e, 0.0, RF), (e, 0.0, z0 + 0.2), (e, -deep, z1 - 0.1)] if k_ else [(e, -deep, RF), (e, 0, RF), (e, 0, z0 + 0.2), (e, -deep, z1 - 0.1)], BRICK, (n_, 0, 0)) for k_, y0, n_ in ((0, 0, o), (0, 0, -o))]
skirt("f", (TX1, YF), (SX0, YF), 2.9, (0, 0)); skirt("w", (WX1, YA + 0.15), (WX1, YF - 0.13), 2.9, (0.3, 0.3))
sg = 18.66 + 10.75
parapet("s", (EX1, YS), (WX0, YS), gaps=[(sg, sg + 1.65)]); parapet("w", (WX0, YS), (WX0, YA + 0.15)); parapet("e", (EX1, YC), (EX1, YS))

# ---- The steel stair up the back: yard, crew's rooms, stores, roof.
SE, n0 = Frame(-12.4, -43.9, math.pi), len(kit.panels); STAIRG = "steel#8b8e90@0.4"
level_slab(h, "pad.stair", [(-17.6, -46.2), (-9.6, -46.2), (-9.6, YS - 0.01), (-17.6, YS - 0.01)], P0, "concrete#b3ab9a@0.45", land); s.steps((-11.8, -46.2, P0), (-11.8, -47.2, land(-11.8, -47.2) + 0.05), 2.6, 4, "concrete#b3ab9a@0.45"); W.cut([(-17.6, -46.2), (-9.6, -46.2), (-9.6, YS), (-17.6, YS)], P0 - 0.35)
n0 = len(kit.panels)
for k in (0, 1, 2): X.switch("se", -12.4, -43.9, math.pi, k, 4.35, 1.4, run=2.85, tread=STAIRG)
for k in (1, 2, 3):
    ps = [steel_column(f"se.c{k}.{i}", x, y, UP[k - 1], UP[k] - 0.12, k - 1, 0.07, False).name for i, (x, y) in enumerate(((-10.85, -45.3), (-10.85, -42.45), (-12.3, -45.3)))]
    kit.slab(f"se.d{k}", -12.4, -45.4, -10.75, YS - 0.0, UP[k], 0.12, "steelDeck", k, STAIRG, "steel#7b7e80@0.4", edge=GREY, inside=False, supports=",".join(ps))
    for tag, p, q in (("a", (-10.8, -45.35), (-10.8, YS - 0.06)), ("b", (-12.4, -45.35), (-10.8, -45.35)) if k < 9 else None,): b.rail(f"se.r{k}{tag}", p, q, UP[k], k, 1.05, {"steel": True, "top": YELLOW, "bars": GREY})
X.guard(3, SE, -1.46, -0.03)
for k in (0, 1, 2):  # in the open the half landings show their edges and need rails
    zm = (UP[k] + UP[k + 1]) / 2; m = next(p for p in kit.panels if p.name == f"p.se{k}l").mesh((0, 0, 0)); c_ = [SE(2.85, -1.46), SE(4.35, -1.46), SE(4.35, 1.46), SE(2.85, 1.46)]
    for (a, c), o in zip(zip(c_, c_[1:]), ((0, -1), (1, 0), (0, 1))): m.quad((*a, zm - 0.2), (*c, zm - 0.2), (*c, zm), (*a, zm), "steel#7b7e80@0.4", SE.way(*o)); b.rail(f"se.l{k}{o[0]}{o[1]}", a, c, zm, k, 1.05, {"steel": True, "top": YELLOW, "bars": GREY})
outdoors(since(n0))
