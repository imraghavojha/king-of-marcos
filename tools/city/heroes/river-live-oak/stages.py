# Live Oak: the two sound stages, their catwalks, and the hall of plywood. Run by model.py.
UPPER = U
near = lambda edge, x0, x1, tier=0: ",".join(p.name for p in kit.panels if p.kind == "wall" and p.name.startswith(f"{edge}.{tier}.") and p.name.count(".") == edge.count(".") + 2 and p.center[0] + p.props["size"][0] / 2 > x0 and p.center[0] - p.props["size"][0] / 2 < x1)

# ---- Catwalks on brackets along both long walls, a bridge over each stage.
CW = 1.3
def walkway(name, x0, x1, y0, y1, edge):
    n = math.ceil((x1 - x0) / 3.4 - 0.05); return grate(h, name, x0, y0, x1, y1, UPPER, 1, [near(edge, x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n) for i in range(n)])
for name, x0, x1 in (("cwB", -12.35, 1.1), ("cwA", 1.3, 21.98)): walkway(f"{name}.n", x0, x1, 1.15, 1.15 + CW, "along")
walkway("cwB.s", -12.35, 1.1, Y1 - 0.32 - CW, Y1 - 0.32, "o.front"); walkway("cwA.s", 1.3, 16.9, Y1 - 0.32 - CW, Y1 - 0.32, "o.front")
Yn, Ys = 1.15 + CW, Y1 - 0.32 - CW
BRIDGES = {"B": (-5.4, -4.1), "A": (15.6, 16.9)}
for tag, (x0, x1) in BRIDGES.items():
    side = [p.name for p in kit.panels if p.name.startswith(f"cw{tag}.") and p.center[0] - p.props["size"][0] / 2 < x1 and p.center[0] + p.props["size"][0] / 2 > x0]; made_ = grate(h, f"bridge{tag}", x0, Yn, x1, Ys, UPPER, 1, ",".join(side))
    m = made_[0].box_mesh(True); [m.box((x - 0.05, Yn, UPPER - 0.32), (x + 0.05, Ys, UPPER - 0.1), CHAR, "y- y+") for x in (x0 + 0.05, x1 - 0.05)]
    for x in (x0 + 0.04, x1 - 0.04): fence(h, f"bridge{tag}.r{x:.1f}", (x, Yn, UPPER), (x, Ys, UPPER), 1, material=CHAR, supports=made_[1].name)
    for x in (x0 + 0.1, x1 - 0.1):
        for y in (4.4, 8.9): m2 = b.above(x, y, 6); m2.tube((x, y, UPPER), (x, y, ROOF - 0.25), 0.02, STEEL, 5, caps=False)
def rim(name, y, x0, x1, gaps):
    marks = [x0]; [marks.extend(g) for g in gaps]; marks.append(x1)
    for i in range(0, len(marks), 2):
        a, c = marks[i], marks[i + 1]
        if c - a < 0.2: continue
        k = max(1, math.ceil((c - a) / 3.6)); [fence(h, f"{name}.{i}.{j}", (a + (c - a) * j / k, y, UPPER), (a + (c - a) * (j + 1) / k, y, UPPER), 1, material=CHAR) for j in range(k)]
rim("rimBn", Yn - 0.04, -12.3, 1.05, [BRIDGES["B"]]); rim("rimBs", Ys + 0.04, -12.3, 1.05, [BRIDGES["B"]]); rim("rimAn", Yn - 0.04, 1.35, 21.95, [BRIDGES["A"]]); rim("rimAs", Ys + 0.04, 1.35, 16.86, [BRIDGES["A"]])
fence(h, "rimAe", (16.86, Ys, UPPER), (16.86, Y1 - 0.34, UPPER), 1, material=CHAR)
for x in [q for q in PORTALS if q < 21]:  # brackets
    for y0, y1 in ((1.15, Yn), (Y1 - 0.32, Ys)):
        if y1 > 6 and x > 17: continue
        m = b.on(x, (y0 + y1) / 2, UPPER); m.beam((x + 0.2, y0, UPPER - 0.95), (x + 0.2, y1, UPPER - 0.16), 0.06, 0.06, CHAR, up=(1, 0, 0), caps=False)

# ---- The lighting grid: pipes under the girders with lamps on them, a few still lit.
GRID_Z = 7.3
for x0, x1, name in ((-12.2, 1.0, "B"), (1.4, 21.8, "A")):
    for y in (3.3, 5.4, 7.5, 9.6):
        k = round((x1 - x0) / 4.4)
        for i in range(k): a, c = x0 + (x1 - x0) * i / k, x0 + (x1 - x0) * (i + 1) / k; m = b.above((a + c) / 2, y, 6); m.tube((a, y, GRID_Z), (c, y, GRID_Z), 0.03, STEEL, 5, caps=False); m.tube((a + 0.3, y, GRID_Z), (a + 0.3, y, ROOF - 0.25), 0.012, STEEL, 4, caps=False)
    n = round((x1 - x0) / 2.2)
    for i in range(1, n): x = x0 + (x1 - x0) * i / n; [b.above(x, (u + v) / 2, 6).tube((x, u, GRID_Z + 0.06), (x, v, GRID_Z + 0.06), 0.03, STEEL, 5, caps=False) for u, v in ((2.7, 6.5), (6.5, 10.3))]
LAMPS = [((-10.4, 5.4), (-10.5, 11, 1.5), 1), ((-7.6, 7.5), (-9, 12, 1.5), 1), ((-6.2, 9.6), (-9, 12, 1), 0), ((-2.4, 7.5), (-6, 11, 1), 0), ((-3.2, 5.4), (-9, 9, 0), 0), ((-9.4, 3.3), (-11, 9, 0), 0),
         ((14.2, 5.4), (7, 7, 1), 1), ((14.8, 9.6), (7, 6, 1), 1), ((11.6, 7.5), (5, 7, 2), 0), ((9.4, 3.3), (6, 8, 0), 0), ((18.2, 7.5), (12, 7, 0.5), 0), ((9.8, 9.6), (5, 5, 1), 0), ((6.6, 5.4), (5, 9, 1), 1), ((18.4, 3.3), (13, 6, 0), 0)]
for i, ((x, y), to, lit) in enumerate(LAMPS):
    fresnel(b.above(x, y, 6), x, y, GRID_Z - 0.42, to, 0.17 if i % 3 else 0.22, bool(lit), GRID_Z)
    if lit: d = unit((to[0] - x, to[1] - y, to[2] - GRID_Z)); kit.light(add((x, y, GRID_Z - 0.42), mul(d, 0.6)), "#ffe2b4", 2600, 15, "stage-a" if x > 1 else "stage-b")
for x, y, c in ((-9, 7, "stage-b"), (-2, 7, "stage-b"), (4.5, 7, "stage-a"), (18.5, 7, "stage-a")): highbay(h, x, y, ROOF - 0.25, f"{c}-work", 2200, 15, drop=1.1, on=False)
for x0, x1 in ((-12, 0.8), (1.8, 21.5)): m = b.above((x0 + x1) / 2, 11, 6); round_duct(m, [(x0, 10.7, 8.45), (x1, 10.7, 8.45)], 0.32, "paint#2a2c2f@0.2")

# ---- Stage A: the king's hall. Stone from the front, plywood from behind.
z = G; STONE_, STUD = "ashlar#8f897a@0.55", "lumber#b08d5c@0.25"
SX0, SX1, SY0, SY1, SH = 4.4, 14.6, 3.7, 10.5, 4.15
def scenery(name, a, c, doors=(), top=SH, note=None, off=0):
    """A wall of flats: painted stone toward its left side, plywood, studs and braces on its right."""
    l = math.dist(a, c); f = Facade(kit, name, a, c); row = cuts(l, [dict(at=q[0], w=q[1]) for q in doors], 1.3, 0.12); r = random.Random(len(name))
    for i, (s0, s1, o) in enumerate(row):
        q = next((d for d in doors if o and abs(d[0] - o["at"]) < 1e-6), None); hole_ = (q[0] - q[1] / 2, z + (q[3] if len(q) > 3 else 0), q[0] + q[1] / 2, z + q[2]) if q else None
        p = f.panel(f"{name}.{i}", s0, s1, z, z + top, "studSiding", 0.12, 0, kind="partition", opening=hole_); m = f.mesh(p, True)
        for r_ in minus(s0, s1, z, z + top, hole_): g = [(r_[0], r_[2]), (r_[1], r_[2]), (r_[1], r_[3]), (r_[0], r_[3])]; m.upright(g, 0, STONE_); m.upright(g, -0.025, PLY, -1)
        m.box((s0, -0.12, z + top - 0.09), (s1, 0, z + top), STUD, "y+"); bars = [s0 + 0.03, s1 - 0.03] + ([(s0 + s1) / 2] if not q else [q[0] - q[1] / 2 - 0.03, q[0] + q[1] / 2 + 0.03])
        for x in bars: m.box((x - 0.03, -0.12, z), (x + 0.03, -0.025, z + top - 0.09), STUD, "z- y+ z+")
        for e in ((0.05, 2.2) if not q else ()): m.box((s0 + 0.06, -0.12, z + e), (s1 - 0.06, -0.025, z + e + 0.08), STUD, "x- x+ y+")
        if q:
            for s_, n_ in ((hole_[0], 1), (hole_[2], -1)): m.quad((s_, -0.12, hole_[1]), (s_, 0, hole_[1]), (s_, 0, hole_[3]), (s_, -0.12, hole_[3]), STUD, (n_, 0, 0))
            m.quad((hole_[0], -0.12, hole_[3]), (hole_[2], -0.12, hole_[3]), (hole_[2], 0, hole_[3]), (hole_[0], 0, hole_[3]), STUD, (0, 0, -1)); w = 0.2  # a frame of foam blocks painted as dressed stone
            for k in range(6): e = hole_[1] + (hole_[3] - hole_[1]) * k / 6; e1 = hole_[1] + (hole_[3] - hole_[1]) * (k + 1) / 6 - 0.015; d = w + (0.1 if k % 2 else 0); m.box((hole_[0] - d, 0, e), (hole_[0], 0.05, e1), "ashlar#a49b87@0.5", "y-"); m.box((hole_[2], 0, e), (hole_[2] + d, 0.05, e1), "ashlar#a49b87@0.5", "y-")
            for k in range(5): u0, u1 = hole_[0] - 0.25 + (hole_[2] - hole_[0] + 0.5) * k / 5, hole_[0] - 0.25 + (hole_[2] - hole_[0] + 0.5) * (k + 1) / 5 - 0.012; m.box((u0, 0, hole_[3]), (u1, 0.07 if k == 2 else 0.05, hole_[3] + (0.42 if k == 2 else 0.3)), "ashlar#a49b87@0.5", "y-")
        elif i % 2 == off:  # a brace with a sandbag on its foot
            x = s0 + 0.1; m.beam((x, -0.1, z + top * 0.72), (x, -0.85, z + 0.05), 0.045, 0.07, STUD, up=(1, 0, 0)); m.box((x - 0.05, -0.95, z), (x + 0.05, -0.1, z + 0.05), STUD, "z-"); m.box((x - 0.13, -0.92, z + 0.05), (x + 0.13, -0.55, z + 0.19), "canvas#c2622a@0.3", "z-")
        if note and i in note: [small(m, t, ((s0 + s1) / 2, -0.028, z + 1.75 - 0.17 * j), 0.13, BLACK, (-1, 0, 0), fit=(s1 - s0) / 2 - 0.1) for j, t in enumerate(note[i])]
    return f
# Seen from inside, each wall keeps the room on its left: west wall runs north to south, the others follow.
scenery("set.w", (SX0, SY1), (SX0, SY0), [(0.72, 1.1, 5.1, 2.95), (5.75, 1.2, 2.3)], 5.4, {2: ("WALL W", "KEEP DRY"), 3: ("THIS SIDE", "TO WALL")})
scenery("set.s", (SX1, SY1), (SX0, SY1), [(3.1, 1.3, 2.3)], note={0: ("WALL S 1",), 4: ("STONE BY", "SECOND YEARS")}, off=1)
scenery("set.n", (SX0, SY0), (SX1, SY0), [(7.4, 1.3, 2.3)], note={2: ("WALL N 3", "SC 42"), 4: ("WALL N 5",)})
# The gallery of the hall: real timber, with its stair in the dark behind the wall.
GZ = 2.95; TIM = "planks#5d4128@0.3"
for i, y in enumerate((SY0 + 0.25, 5.85, 8.35, SY1 - 0.25)): column(h, f"set.post{i}", SX0 + 1.75, y, z, z + GZ - 0.18, 0, 0.09, TIM, square=True, build="woodPost")
gal = [kit.slab(f"set.gal{i}", SX0 + 0.02, y0, SX0 + 1.9, y1, z + GZ, 0.16, "woodFloor", 1, "planks#7b5a38@0.35", TIM, edge=TIM, supports=f"set.post{i},set.post{i + 1}") for i, (y0, y1) in enumerate(((SY0 + 0.02, 5.85), (5.85, 8.35), (8.35, SY1 - 0.02)))]
for i, p in enumerate(gal): b.floors.append((SX0, (SY0, 5.85, 8.35)[i], SX0 + 1.9, (5.85, 8.35, SY1)[i], z + GZ, p))
def balusters(name, a, c, sup):
    l = math.dist(a, c); p = kit.panel(name, "rail", "woodPost", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, z + GZ + 0.5), math.atan2(c[1] - a[1], c[0] - a[0]), 0, (l, 1.0, 0.09), 1, supports=sup); m = p.mesh(None, True); m.box((-l / 2, -0.06, 0.42), (l / 2, 0.06, 0.5), TIM); m.box((-l / 2, -0.04, -0.42), (l / 2, 0.04, -0.36), TIM); n = max(2, round(l / 0.24))
    for i in range(n): x = -l / 2 + l * (i + 0.5) / n; m.box((x - 0.045, -0.015, -0.36), (x + 0.045, 0.015, 0.42), TIM, "z- z+")
for i, (y0, y1) in enumerate(((SY0 + 0.1, 5.85), (5.85, 8.35), (8.35, SY1 - 0.1))): balusters(f"set.bal{i}", (SX0 + 1.84, y0), (SX0 + 1.84, y1), gal[i].name)

stair_to(h, "set.stair", (3.6, 5.6, z), (3.6, 9.45, z + GZ), 1.15, 0, tread="lumber#a98557@0.35", side="lumber#97764a@0.35", rails=(1,))
for i, (x, y) in enumerate(((3.05, 9.55), (4.15, 9.55), (3.05, 10.4), (4.15, 10.4))): column(h, f"set.lp{i}", x, y, z, z + GZ - 0.12, 0, 0.05, STUD, square=True, build="woodPost")
lp = kit.slab("set.land", 2.95, 9.45, SX0 - 0.13, 10.5, z + GZ, 0.12, "woodFloor", 1, PLY, STUD, edge=STUD, supports="set.lp0,set.lp1,set.lp2,set.lp3"); b.floors.append((2.95, 9.45, SX0, 10.5, z + GZ, lp))
fence(h, "set.landr", (3.0, 9.45, z + GZ), (3.0, 10.45, z + GZ), 1, material=STUD, toe=False, supports=lp.name); fence(h, "set.landq", (3.0, 10.46, z + GZ), (4.2, 10.46, z + GZ), 1, material=STUD, toe=False, supports=lp.name)
# Beams across the hall with its banners and two wheels of candles.
for i, x in enumerate((7.4, 10.0, 12.6)):
    q = kit.panel(f"set.beam{i}", "rail", "woodPost", (x, (SY0 + SY1) / 2, z + SH + 0.14), 0, 0, (0.24, 0.26, SY1 - SY0 + 0.3), 1, supports=",".join(p.name for p in kit.panels if p.name.startswith(("set.s.", "set.n.")) and abs(p.center[0] - x) < 0.9)); m = q.mesh((0, 0, 0), True); m.box((x - 0.12, SY0 - 0.15, z + SH), (x + 0.12, SY1 + 0.15, z + SH + 0.26), TIM)
    if i < 2:
        for y in (5.0, 9.2):  # long banners, a gold oak on red and on green
            c = ("canvas#6b1f24@0.3", "canvas#33402e@0.3")[(i + int(y > 6)) % 2]
            for o in (1, -1): m.face([(x + 0.01 * o, y - 0.45, z + 1.9), (x + 0.01 * o, y, z + 1.6), (x + 0.01 * o, y + 0.45, z + 1.9), (x + 0.01 * o, y + 0.45, z + SH), (x + 0.01 * o, y - 0.45, z + SH)], c, (o, 0, 0)); [m.face([(x + 0.014 * o, y + a * k, z + 3.0 + e * k) for a, e in ((-0.06, -0.9), (0.06, -0.9), (0.05, -0.2), (0.75, 0.2), (0.5, 0.85), (0.0, 1.1), (-0.5, 0.85), (-0.75, 0.2), (-0.05, -0.2))], "canvas#c9a243@0.2", (o, 0, 0)) for k in (0.36,)]
    if i:  # a wheel of candles on a chain
        c = (x, 7.1, z + 2.95); m.tube((x, 7.1, z + 2.95), (x, 7.1, z + SH), 0.012, "steel#3b3a38@0.3", 4, caps=False)
        for k in range(10): a, e = 2 * math.pi * k / 10, 2 * math.pi * (k + 1) / 10; p0, p1 = (x + 0.6 * math.cos(a), 7.1 + 0.6 * math.sin(a), c[2] - 0.1), (x + 0.6 * math.cos(e), 7.1 + 0.6 * math.sin(e), c[2] - 0.1); m.beam(p0, p1, 0.06, 0.09, TIM, caps=False); m.lathe([(0.025, 0.04), (0.025, 0.18), (0.0, 0.18)], p0, "paint#e9dfc4@0.1", 5); m.lathe([(0.0, 0.18), (0.014, 0.21), (0.0, 0.26)], p0, "paint#ffd27a@0!1.0", 4)
        for k in range(3): a = 2 * math.pi * k / 3; m.beam((x + 0.58 * math.cos(a), 7.1 + 0.58 * math.sin(a), c[2] - 0.06), (x, 7.1, z + 3.6), 0.02, 0.02, "steel#3b3a38@0.3", caps=False)
        kit.light((x, 7.1, z + 2.6), "#ffc27a", 900, 9, "set")
# The hearth against the south wall: foam stone, an orange lamp under real logs.
def hearth(m, w, d, t):
    e = -t / 2; Q = "ashlar#a49b87@0.5"
    for s_ in (-1, 1): m.box((s_ * w / 2 - (0.42 if s_ > 0 else 0), -d / 2, e), (s_ * w / 2 + (0.42 if s_ < 0 else 0), d / 2, e + 1.5), Q, "z- y+")
    m.box((-w / 2 - 0.12, -d / 2 - 0.12, e + 1.5), (w / 2 + 0.12, d / 2, e + 1.85), Q, "y+"); f = [(-w / 2, -d / 2, e + 1.85), (w / 2, -d / 2, e + 1.85), (w / 2 - 0.55, d / 2 - 0.1, t / 2), (-w / 2 + 0.55, d / 2 - 0.1, t / 2)]; m.face(f, STONE_, (0, -1, 0.4))
    for s_ in (-1, 1): m.face([(s_ * w / 2, -d / 2, e + 1.85), (s_ * w / 2, d / 2, e + 1.85), (s_ * (w / 2 - 0.55), d / 2, t / 2), (s_ * (w / 2 - 0.55), d / 2 - 0.1, t / 2)], STONE_, (s_, 0, 0.3))
    m.upright([(-w / 2 + 0.42, e), (w / 2 - 0.42, e), (w / 2 - 0.42, e + 1.5), (-w / 2 + 0.42, e + 1.5)], d / 2 - 0.05, "charred#1f1a17@0.6", -1); [m.tube((-0.5 + i * 0.12, -0.1 + 0.14 * (i % 2), e + 0.12 + 0.13 * (i // 3)), (0.45 - i * 0.05, 0.12 - 0.1 * (i % 2), e + 0.13 + 0.14 * (i // 3)), 0.07, "charred#3a2a20@0.5", 7) for i in range(6)]
    for i in range(7): x = -0.4 + i * 0.13; m.face([(x - 0.07, 0.05, e + 0.2), (x + 0.07, 0.05, e + 0.2), (x + 0.02 * (-1) ** i, 0.05, e + 0.55 + 0.1 * (i % 3))], "paint#ff8a2a@0!1.0", (0, -1, 0))
solid(h, "set.hearth", N, 7.0, SY1 - 0.37, z, 2.3, 0.72, 2.9, 0, "drywall", draw=hearth); kit.light((7.0, SY1 - 0.9, z + 0.7), "#ff9a45", 800, 8, "set")
# A dais under the gallery with the king's seat, shields on the wall, tables with a feast of resin, benches, straw.
p = kit.slab("set.dais", SX0 + 0.5, 6.0, SX0 + 3.0, 8.2, z + 0.18, 0.18, "woodFloor", 0, "planks#6b4d31@0.35", None, edge=TIM); b.floors.append((SX0 + 0.5, 6.0, SX0 + 3.0, 8.2, z + 0.18, p))
solid(h, "set.throne", W_, *sgn(W_, SX0 + 1.1, 7.1), z + 0.18, 0.95, 0.8, 1.9, 0, draw=throne, supports=p.name)
def shield(m, F, u, v, e, field, mark):
    q = lambda a, c, o: F(u + a, v - o, e + c); k = [(-0.26, 0.3), (0.26, 0.3), (0.25, 0.0), (0.14, -0.24), (0.0, -0.36), (-0.14, -0.24), (-0.25, 0.0)][::-1]; m.face([q(a, c, 0.06) for a, c in k], field, F.way(0, -1)); m.face([q(a * 1.1, c * 1.1, 0.045) for a, c in k], "steel#6d6a62@0.3", F.way(0, -1)); m.face([q(*c, 0.064) for c in ((-0.05, 0.27), (0.05, 0.27), (0.05, -0.28), (-0.05, -0.28))], mark, F.way(0, -1)); m.face([q(*c, 0.064) for c in ((-0.22, 0.1), (0.22, 0.1), (0.22, 0.0), (-0.22, 0.0))], mark, F.way(0, -1))
RD, GD, GR, BL = "paint#6b1f24@0.3", "paint#c9a243@0.25", "paint#33402e@0.3", "paint#33496b@0.3"
for i, x in enumerate((8.0, 9.4, 13.6)): shield(b.on(x, 4.2, z), S_, -x, -SY0, z + 2.5, (RD, GR, BL)[i], GD if i != 1 else "paint#ddd6c2@0.2")
for i, x in enumerate((9.1, 13.4)): shield(b.on(x, 10, z), N, x, SY1, z + 2.5, (GR, RD)[i], GD)
def feast(m, w, d, t):
    e = t / 2; m.box((-w / 2, -d / 2, e - 0.07), (w / 2, d / 2, e), "planks#6b4d31@0.4"); r = random.Random(17)
    for x in (-w / 2 + 0.4, w / 2 - 0.4): m.box((x - 0.05, -d / 2 + 0.1, -e), (x + 0.05, d / 2 - 0.1, e - 0.07), TIM, "z- z+")
    m.beam((-w / 2 + 0.4, 0, -e + 0.25), (w / 2 - 0.4, 0, -e + 0.25), 0.05, 0.12, TIM, caps=False)
    for i in range(9):
        x, y = -w / 2 + 0.3 + i * (w - 0.6) / 8, (-1) ** i * 0.2 + r.uniform(-0.05, 0.05); k = i % 4
        if k == 0: m.lathe([(0.17, 0), (0.19, 0.025), (0.0, 0.015)], (x, y, e), "steel#8d8a80@0.3", 10); m.lathe([(0.0, 0.02), (0.11, 0.05), (0.09, 0.13), (0.0, 0.16)], (x, y, e), "paint#8a5426@0.2", 8)
        elif k == 1: m.lathe([(0.045, 0), (0.02, 0.05), (0.05, 0.11), (0.055, 0.19), (0.04, 0.12)], (x, y, e), "steel#b08d4a@0.3", 8)
        elif k == 2: m.lathe([(0.07, 0), (0.09, 0.14), (0.05, 0.22), (0.055, 0.26), (0.0, 0.2)], (x, y, e), "clayTile#8b5a3a@0.4", 8)
        else: m.lathe([(0.05, 0), (0.025, 0.03), (0.025, 0.2), (0.04, 0.22), (0.0, 0.22)], (x, 0, e), "steel#5a564e@0.3", 7); m.lathe([(0.02, 0.22), (0.02, 0.36), (0.0, 0.36)], (x, 0, e), "paint#e9dfc4@0.1", 5)
def bench_(m, w, d, t): e = t / 2; m.box((-w / 2, -d / 2, e - 0.06), (w / 2, d / 2, e), "planks#6b4d31@0.4"); [m.box((x - 0.04, -d / 2 + 0.03, -e), (x + 0.04, d / 2 - 0.03, e - 0.06), TIM, "z- z+") for x in (-w / 2 + 0.3, w / 2 - 0.3)]
for i, y in enumerate((5.35, 8.75)):
    solid(h, f"set.table{i}", N, 10.3, y, z, 3.6, 0.85, 0.78, 0, draw=feast)
    for j, o in enumerate((-0.75, 0.75)): solid(h, f"set.bench{i}{j}", N, 10.3 + 0.1 * j, y + o, z, 3.2, 0.32, 0.46, 0, "woodPost", draw=bench_)
r = random.Random(99)
for i in range(90):  # straw on the painted flags, and the flags themselves
    x, y, a = r.uniform(SX0 + 2, SX1 + 0.6), r.uniform(SY0 + 0.3, SY1 - 0.3), r.uniform(0, 3.1); c, e = math.cos(a) * 0.16, math.sin(a) * 0.16; b.on(x, y, z).face([(x - c, y - e, z + 0.008), (x - e * 0.08, y + c * 0.08, z + 0.008), (x + c, y + e, z + 0.008), (x + e * 0.08, y - c * 0.08, z + 0.008)], "paint#c4a863@0.3", (0, 0, 1))
for i in range(5):
    for j in range(3): x, y = SX0 + 0.1 + i * 2.06, SY0 + 0.03 + j * 2.25; b.on(x + 1, y + 1, z).face([(x, y, z + 0.004), (x + 2.04, y, z + 0.004), (x + 2.04, y + 2.23, z + 0.004), (x, y + 2.23, z + 0.004)], "ledgestone#7f7a6e@0.6", (0, 0, 1))
def chest(m, w, d, t): e = -t / 2; m.box((-w / 2, -d / 2, e), (w / 2, d / 2, e + t * 0.65), "planks#5a3a24@0.35", "z-"); m.grid([[(x, d / 2 * math.cos(a), e + t * 0.65 + t * 0.35 * math.sin(a)) for a in [math.pi * k / 5 for k in range(6)]] for x in (-w / 2, w / 2)], "planks#5a3a24@0.35", (0, 0, 1)); [m.face([(s_ * w / 2, d / 2 * math.cos(a), e + t * 0.65 + t * 0.35 * math.sin(a)) for a in [math.pi * k / 5 for k in range(6)]], "planks#5a3a24@0.35", (s_, 0, 0)) for s_ in (-1, 1)]; [m.box((x - 0.03, -d / 2 - 0.01, e), (x + 0.03, -d / 2, e + t * 0.65), "steel#4a4740@0.4", "y+") for x in (-w / 3, 0, w / 3)]
solid(h, "set.chest", N, 12.9, SY1 - 0.35, z, 1.0, 0.5, 0.62, 0, draw=chest); solid(h, "set.gchest", W_, *sgn(W_, SX0 + 0.45, 7.0), z + GZ, 0.9, 0.45, 0.55, 1, draw=chest, supports=gal[1].name)
[drum(b.on(x, y, z), x, y, z, "planks#6b4a2e@0.4", r=0.31) for x, y in ((SX0 + 0.5, 9.9), (SX0 + 0.55, 9.2), (13.9, 4.15))]

# In front of it the people who film: camera on its rails, chairs, screens, lamps, tables.
E_cam = Frame(17.4, 7.1, -math.pi / 2)  # looking to -x, u runs to -y
track(b.on(18, 7, z), E_cam, -2.6, 2.6, 0, z, 0.62); camera(h, "stageA.camera", E_cam, 0.6, 0.0, z + 0.05, 0, 1.5)
m = b.on(19, 5, z)
for i, (y, t) in enumerate(((4.1, "DIRECTOR"), (4.9, "SCRIPT"), (5.7, "PRODUCER"))): director(m, E_, *sgn(E_, 19.4, y), z, (0.15, -0.1, 0.2)[i], t)
def village(m, w, d, t):
    e = -t / 2; m.box((-w / 2, -d / 2, e + 0.1), (w / 2, d / 2, e + 0.9), BLACK, "z-"); [m.tube((x, -d / 2 + 0.05, e + 0.07), (x, -d / 2 + 0.1, e + 0.07), 0.07, CHAR, 8) for x in (-w / 2 + 0.1, w / 2 - 0.1)]; F0 = Frame(0, 0, math.pi); [lab.monitor(F0, m, x, 0.0, e + 0.9, a, 0.6, x < 0) for x, a in ((-0.34, 0.1), (0.34, -0.1))]; m.box((-w / 2, d / 2 - 0.02, e + 0.3), (w / 2, d / 2 + 0.25, e + 0.33), STEEL)
solid(h, "stageA.village", W_, *sgn(W_, 18.35, 4.7), z, 1.4, 0.6, 1.4, 0, "metalSheet", draw=village) 
standing_lamp(b.on(16, 4.1, z), 16.0, 4.2, z, 2.3, (9, 7, 1.2), False, 0.6); standing_lamp(b.on(16, 10, z), 16.2, 9.9, z, 2.6, (8, 7, 1.2), True, 2.0); kit.light((15.9, 9.8, z + 2.5), "#ffe9c4", 1700, 12, "stage-a"); softbox(b.on(15.6, 5.2, z), 15.5, 11.1, z, 2.2, -math.pi / 2 - 0.4, False)
stand(b.on(15.4, 3.4, z), 15.3, 3.3, z, 2.0, 1.0); apple(b.on(16.9, 9.4, z), N, 16.7, 9.0, z, 3, 0.4); apple(b.on(18.9, 8.8, z), N, 18.9, 8.9, z, 2, 1.2); slate(b.on(18.9, 8.8, z), E_, *sgn(E_, 18.9, 8.9), z + 0.3)
def tablet(m, w, d, t):  # the food table
    e = t / 2; m.box((-w / 2, -d / 2, -e), (w / 2, d / 2, e), "canvas#2a2c2f@0.2", "z-"); r = random.Random(5); m.lathe([(0.13, 0), (0.13, 0.35), (0.1, 0.4), (0.0, 0.4)], (-w / 2 + 0.25, 0.05, e), "steel#a9adaf@0.1", 12); [m.lathe([(0.035, 0), (0.045, 0.1), (0.0, 0.02)], (-w / 2 + 0.5 + i % 3 * 0.1, -0.2 + i // 3 * 0.1, e), WHITE, 6) for i in range(8)]; m.box((0.0, -0.2, e), (0.5, 0.15, e + 0.1), "canvas#9c7c50@0.2", "z-"); m.box((0.6, -0.15, e), (0.95, 0.15, e + 0.16), "paint#a8281e@0.1", "z-")
solid(h, "stageA.food", N, 20.0, 1.95, z, 2.2, 0.7, 0.8, 0, draw=tablet); rack(h, "stageA.grip", N, 14.0, 1.75, z, 0, 2.4, 0.6, 1.7, "parts", 61); m = b.on(10, 1.8, z)
for i, x in enumerate((9.2, 9.7, 10.2, 10.7)): stand(m, x, 1.75, z, 1.9 - i * 0.1, 1.2 + i * 0.2, 0.3, bag=False)
for i, x in enumerate((6.6, 7.6)): coil(b.on(x, 1.8, z), x, 1.75, z, 0.28, (BLACK, "paint#c2521d@0.2")[i]); 
for i in range(4): m = b.on(12, 1.6, z); m.box((11.4 + i * 0.07, 1.25 + 0.05 * i, z), (11.45 + i * 0.07, 2.2, z + 2.4), (BLACK, PLY)[i % 2], "z-")
cable(b.on(16, 7, z), [(16.2, 9.9, z + 0.02), (15.2, 10.9, z + 0.02), (13.0, 11.1, z + 0.02)]); cable(b.on(17, 2.9, z), [(16.0, 4.2, z + 0.02), (15.6, 3.1, z + 0.02), (13.2, 2.75, z + 0.02), (13.0, 1.7, z + 0.02)])
def distro(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), YELLOW, "z-"); [m.tube((-w / 2 + 0.12 + i * 0.13, -d / 2, 0.05 - 0.2 * j), (-w / 2 + 0.12 + i * 0.13, -d / 2 - 0.04, 0.05 - 0.2 * j), 0.045, ("paint#a8281e@0.1", "paint#2f5577@0.1")[j], 8) for i in range(5) for j in range(2)]
solid(h, "stageA.power", N, 12.8, 1.5, z, 0.8, 0.5, 0.75, 0, "metalSheet", draw=distro); extinguisher(b.on(21.5, 5.4, z), E_, -5.6, 21.96, z); board(b.on(21.5, 3, z), E_, -4.6, 21.96, z, 1.3, 0.7, ["STAGE A", "RED LIGHT ON", "STAY OUT"], "paint#dedbd2@0.1", "paint#7d2a24@0.1", 0.15, 1.7)
exit_sign(b.on(9.6, 12, z), 9.6, Y1 - 0.5, z + 2.95); exit_sign(b.on(18.5, 1.6, z), 18.5, 1.3, z + 3.0)

# ---- Stage B: the green corner, and what waits beside it.
CYH = 4.0
def cyc(name, a, c):
    n = max(1, round(math.dist(a, c) / 3)); at = lambda t: (a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t)
    for i in range(n):
        p0, p1 = at(i / n), at((i + 1) / n); f = Facade(kit, f"{name}{i}", p0, p1); p = f.panel(f"{name}.{i}", 0, f.length, z, z + CYH, "drywall", 0.1, 0, kind="partition"); m = f.mesh(p, True); m.upright([(0, z + 0.55), (f.length, z + 0.55), (f.length, z + CYH), (0, z + CYH)], 0, GREEN); m.upright([(0, z), (f.length, z), (f.length, z + CYH), (0, z + CYH)], -0.1, PLY, -1); m.quad((0, -0.1, z + CYH), (f.length, -0.1, z + CYH), (f.length, 0, z + CYH), (0, 0, z + CYH), STUD, (0, 0, 1)); m.grid([[(s_, 0.55 - 0.55 * math.sin(k * math.pi / 10), z + 0.004 + 0.55 - 0.55 * math.cos(k * math.pi / 10)) for k in range(6)] for s_ in (0, f.length)], GREEN, (0, 1, 1))
        if i in (0, n - 1): s_ = 0 if i == 0 else f.length; m.quad((s_, -0.1, z), (s_, 0, z), (s_, 0, z + CYH), (s_, -0.1, z + CYH), STUD, (-1 if i == 0 else 1, 0, 0))
CX_, CY_, CR = -12.0, Y1 - 0.62, 1.5
arc_ = [(CX_ + CR - CR * math.sin(k * math.pi / 8), CY_ - CR + CR * math.cos(k * math.pi / 8)) for k in range(5)]
line = [(-6.95, CY_), *arc_, (CX_, 5.6)]
for i, (p, q) in enumerate(zip(line, line[1:])): cyc(f"cyc{i}", p, q)
for x0, x1 in ((-12.0, -9.0), (-9.0, -6.95)):
    for y0, y1 in ((5.6, 8.9), (8.9, CY_)): b.on((x0 + x1) / 2, (y0 + y1) / 2, z).face([(x0, y0, z + 0.003), (x1, y0, z + 0.003), (x1, y1, z + 0.003), (x0, y1, z + 0.003)], GREEN, (0, 0, 1))
def cube(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), GREEN, "z-")
solid(h, "stageB.cube0", N, -9.6, 9.8, z, 1.0, 1.0, 0.95, 0, draw=cube, turn=0.3); solid(h, "stageB.cube1", N, -8.5, 10.3, z, 0.8, 0.8, 0.5, 0, draw=cube, turn=-0.2)
def horse(m, w, d, t):  # the king's horse, as far as the props people got
    e = -t / 2; m.tube((0, -d / 2 + 0.3, e + 1.1), (0, d / 2 - 0.15, e + 1.15), 0.3, GREEN, 10); [m.beam((x, y, e), (x * 0.6, y * 0.9, e + 0.95), 0.08, 0.08, STUD, caps=False) for x in (-0.3, 0.3) for y in (-0.55, 0.6)]; m.beam((0, -d / 2 + 0.35, e + 1.2), (0, -d / 2 + 0.02, e + 1.75), 0.2, 0.3, PLY); m.beam((0, -d / 2 + 0.1, e + 1.72), (0, -d / 2 - 0.35, e + 1.5), 0.17, 0.22, PLY); m.box((-0.24, -0.15, e + 1.38), (0.24, 0.35, e + 1.47), "canvas#4a2f20@0.3")
solid(h, "stageB.horse", W_, *sgn(W_, -7.9, 7.2), z, 0.75, 2.0, 1.85, 0, "woodPost", draw=horse)
camera(h, "stageB.camera", Frame(-4.7, 6.9, math.pi * 0.73 - math.pi / 2 + math.pi), 0, 0, z, 0, 1.55); softbox(b.on(-5.4, 9.2, z), -5.2, 9.9, z, 2.1, -math.pi / 2 - 0.35, True); kit.light((-5.9, 9.8, z + 2.1), "#fff0d4", 1500, 11, "stage-b"); softbox(b.on(-9, 4.4, z), -9.2, 4.3, z, 2.0, math.pi - 0.3, False)
standing_lamp(b.on(-5.6, 4.4, z), -5.9, 4.1, z, 2.4, (-9, 10, 1), False, 0.3)
m = b.on(-1.8, 11.5, z)  # rolls of paper, a rack of flats, the trolley of the electricians
for i, c in enumerate(("paint#d9d4c8@0.1", "paint#6f767a@0.1", GREEN, "paint#33496b@0.1")): m.tube((-3.4 + i * 0.24, 12.35, z), (-3.4 + i * 0.24, 12.42, z + 2.7), 0.09, c, 9)
def cart(m, w, d, t):
    e = -t / 2; [m.box((-w / 2, -d / 2, e + q), (w / 2, d / 2, e + q + 0.04), CHAR) for q in (0.18, 0.75)]; [m.box((x - 0.02, y - 0.02, e + 0.18), (x + 0.02, y + 0.02, t / 2), STEEL, "z- z+") for x in (-w / 2 + 0.02, w / 2 - 0.02) for y in (-d / 2 + 0.02, d / 2 - 0.02)]; [m.tube((x, y - 0.02, e + 0.09), (x, y + 0.02, e + 0.09), 0.09, BLACK, 8) for x in (-w / 2 + 0.12, w / 2 - 0.12) for y in (-d / 2 + 0.06, d / 2 - 0.06)]; r = random.Random(4); stock(m, r, -w / 2 + 0.05, w / 2 - 0.05, -d / 2 + 0.03, d / 2 - 0.03, e + 0.22, 0.4, "parts"); [fresnel(m, x, 0, e + 1.0, (x, -2, e + 0.9), 0.13) for x in (-0.35, 0.05, 0.45)]
solid(h, "stageB.cart", N, -0.9, 11.6, z, 1.4, 0.65, 1.15, 0, "metalSheet", draw=cart); rack(h, "stageB.rack", E_, *sgn(E_, 0.72, 3.6), z, 0, 2.2, 0.6, 1.9, "parts", 71)
for i in range(6): m = b.on(-0.2, 5.5, z); y = 5.25 + i * 0.13; m.box((-1.2, y, z), (0.95, y + 0.05, z + (3.0, 2.6, 3.2, 2.4, 3.0, 2.7)[i]), (PLY, "ashlar#8f897a@0.5", PLY, "paint#d5cebf@0.2", PLY, "brickRed#8a4a38@0.4")[i], "z-")
kit.panel("stageB.flats", "partition", "studSiding", (-0.12, 5.6, z + 1.35), 0, 0, (2.1, 2.7, 0.8), 0)
for x in (-11.4, -10.2): apple(b.on(x, 2.9, z), N, x + 0.2, 3.0, z, 2, x)
coil(b.on(-6.6, 3, z), -6.6, 3.0, z, 0.26); extinguisher(b.on(-10, 1.5, z), S_, 10.4, -1.17, z); exit_sign(b.on(-5.6, 12, z), -5.6, Y1 - 0.5, z + 2.95)
board(b.on(-1.5, 1.5, z), S_, 1.6, -1.17, z, 1.6, 0.75, ["STAGE B", "GREEN SHOES ONLY", "PAST THIS LINE"], "paint#dedbd2@0.1", "paint#2b6b3c@0.1", 0.14, 1.6)
# What the crew kept on the catwalks.
z = UPPER
for x, y in ((-10.5, 12.35), (3.0, 12.35), (20.8, 1.4)): coil(b.on(x, y, z), x, y - 0.25 if y > 5 else y + 0.2, z, 0.2)
for x in (-1.5, 11.0): m = b.on(x, 12.2, z); m.box((x - 0.4, 12.2, z), (x + 0.4, 12.5, z + 0.32), "canvas#2a2c2f@0.2", "z-")
z = G
