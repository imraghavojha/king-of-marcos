# The ground round the plant: the street front, the drive down the east side, the yard with transformers and tanks, the fence. Runs inside model.py.
for x0, y0, x1, y1 in ((-18.4, -41.9, 18.4, -4.7), (-18.4, -4.7, 22.0, 28.4), (-19.3, 28.4, 22.0, 38.4), (-19.3, 38.4, 9.6, 41.2), (-16.2, 41.2, -7.5, 43.9)): W.cuts.append(cut_box(kit, x0, y0, x1, y1, P0 - 0.6))
for x0, y0, x1, y1 in CELLAR.values(): W.cuts.append(cut_box(kit, x0 - 0.2, y0, x1 + 0.2, y1, T - 0.35))
W.cut([Q(0.2, 0.2), Q(QL - 0.2, 0.2), Q(QL - 0.2, QD - 0.2), Q(0.2, QD - 0.2)], QF - 0.65)
CO, CO2 = ("concrete#b9b2a3@0.45", "concrete#b0a998@0.45"), ("concrete#c6bca9@0.4", "concrete#bcb19c@0.45")
# ---- In front: a paved strip along the walls, the door's landing, the walk to the street.
NF = Frame(0, YF, math.pi); front_ = W.door("street", Frame(STREET, YF, math.pi), 0, 0, 5.0, 2.0, F1 - 0.02, 3.0)
W.path([front_, (STREET, 47.6), (STREET - 1.4, 52.4)], 2.8, CO2)
for a, c, w in (((-6.95, 43.0), (-4.35, 43.0), 3.0), ((0.75, 43.0), (9.85, 43.0), 3.0)): W.path([a, c], w, CO2)
W.path([(-17.6, 45.6), (-7.0, 45.6)], 2.8, CO2); W.path([(-7.0 + 0.06, 45.6), (-3.36, 45.6)], 2.0, CO2); W.path([(9.95, 40.25), (22.3, 40.25)], 3.1, CO); W.path([(-18.0, 41.4), (-18.0, 44.2)], 3.0, CO2)
# ---- Along the west wall, up to the red door on the catwalks' level.
W.path([(-21.1, 41.3), (-21.1, 28.8)], 3.0, CO2); W.path([(-20.2, 28.8), (-20.2, 23.3)], 2.9, CO2); wd_ = W.door("west", Frame(WX0, 21.45, -math.pi / 2), 0, 0, 2.6, 1.6, F1 - 0.02, 2.0); W.path([(-20.2, 19.6), (-20.2, 8.0), (-20.2, -8.0), (-20.2, -24.0), (-20.2, -42.2)], 2.9, CO2)
W.path([wd_, (-23.4, 21.45)], 2.0, CO2) if wd_[0] > -23 else None
# ---- The drive on the east side, from the street to the yard, and the sunk door of the pump gallery.
W.path([(27.7, 44.0), (27.7, 30.0), (27.7, 10.0), (27.7, -10.0), (27.7, -30.0), (27.4, -44.0), (26.4, -57.6)], 4.6, CO); W.path([(23.85, 38.7), (23.85, 20.0), (23.85, -0.75)], 3.0, CO2)
level_slab(h, "pad.gal", [(CX1 - 0.02, -4.7), (24.2, -4.7), (24.2, -0.8), (CX1 - 0.02, -0.8)], P0 - 0.02, CO[0], land); W.cut([(CX1, -4.7), (25.6, -4.7), (25.6, -0.8), (CX1, -0.8)], P0 - 0.35); zd = land(25.4, -2.8) + 0.05; s.steps((24.2, -2.78, P0 - 0.02), (25.4, -2.78, zd), 3.8, max(3, round((zd - P0) / 0.15)), CO2[0])
for y in (-0.78, -4.78): s.wall([(CX1 - 0.02, y), (25.4, y)], P0 - 0.5, [zd + 0.35, zd + 0.35], 0.18, CONCW, "concrete#c9c2b1@0.4", build="concrete")
e_ = W.door("east", Frame(EX1, YC - 0.0 - 25.86, math.pi / 2), 0, 0, 2.6, 1.6, P0 - 0.02, 2.0); W.path([(20.3, -5.2), (20.3, -28.9)], 3.0, CO2); W.path([(20.3, -32.0), (20.3, -42.3)], 3.0, CO2); W.path([(23.55, -5.0), (23.55, -24.0), (23.55, -42.3)], 3.4, CO)
# ---- The yard. A level apron before the roller doors, then slabs that follow the ground.
APR = P0 - 0.02; level_slab(h, "apron", [(-0.2, -44.6), (14.6, -44.6), (14.6, YS - 0.01), (-0.2, YS - 0.01)], APR, CO[0], land, 0.35); W.cut([(-0.2, -44.6), (14.6, -44.6), (14.6, YS), (-0.2, YS)], APR - 0.35); s.ramp((7.2, -47.6, land(7.2, -47.6) + 0.05), (7.2, -44.6, APR), 14.8, CO[1]); W.cut([(-0.2, -47.6), (14.6, -47.6), (14.6, -44.6), (-0.2, -44.6)], land(7.2, -46) - 0.3)
for x0, x1 in ((-0.2, 4.7), (4.7, 9.6), (9.6, 14.5)): W.path([((x0 + x1) / 2, -47.6), ((x0 + x1) / 2, -57.6)], x1 - x0, CO)
for x0, x1 in ((-9.55, -4.9), (-4.9, -0.25)): W.path([((x0 + x1) / 2, YS - 0.02), ((x0 + x1) / 2, -57.6)], x1 - x0, CO)
W.path([(-13.6, -46.25), (-13.6, -57.6)], 8.0, CO); W.path([(-19.8, -42.3), (-19.8, -57.6)], 4.3, CO); W.path([(21.0, -42.4), (21.0, -57.6)], 6.2, CO); W.path([(16.3, MY), (16.3, -58.0)], 3.4, CO)
gnd = lambda x, y: land(x, y) + 0.05
def trafo(m, w, d, t):
    b0, C_ = -t / 2, "paint#6d7d72@0.3"; m.box((-w / 2 - 0.25, -d / 2 - 0.25, b0 - 0.4), (w / 2 + 0.25, d / 2 + 0.25, b0 + 0.14), CONCW, "z-"); m.box((-w / 2, -d / 2 + 0.35, b0 + 0.14), (w / 2, d / 2 - 0.35, t / 2 - 0.55), C_, "z-"); [m.box((-w / 2 + 0.12 + i * 0.2, o * (d / 2 - 0.175) - 0.175, b0 + 0.4), (-w / 2 + 0.17 + i * 0.2, o * (d / 2 - 0.175) + 0.175, t / 2 - 0.8), C_) for i in range(int((w - 0.1) / 0.2)) for o in (-1, 1)]; m.tube((-w * 0.35, 0.25, t / 2 - 0.3), (w * 0.35, 0.25, t / 2 - 0.3), 0.18, C_, 12)
    for x in (-w * 0.28, 0, w * 0.28): [m.lathe([(0.05, 0), (0.1, 0.03), (0.05, 0.07), (0.1, 0.1), (0.05, 0.14), (0.09, 0.17), (0.04, 0.22), (0.02, 0.5)], (x, -0.2, t / 2 - 0.55), "paint#6d3a2a@0.1", 8)]
    m.box((-0.35, -d / 2 + 0.33, -0.2), (0.35, -d / 2 + 0.35, 0.25), YELLOW, "y+"); small(m, "DANGER", (0, -d / 2 + 0.325, 0.05), 0.12, IRON, (1, 0, 0), fit=0.6)
for i, x in enumerate((-7.4, -3.4)): solid(h, f"trafo{i}", Frame(x, -53.4, math.pi), 0, 0, gnd(x, -53.4), 2.4, 1.9, 2.5, 0, build="metalSheet", draw=trafo); [p.meshes.update({(o_, False, t_): m_ for (o_, i_, t_), m_ in list(p.meshes.items())}) or [p.meshes.pop(k_) for k_ in list(p.meshes) if k_[1]] for p in kit.panels[-1:]]
for x in (-9.4, -5.4, -1.4): s.wall([(x, -55.3), (x, -51.6)], gnd(x, -53) - 0.5, [gnd(x, -53) + 2.7] * 2, 0.24, "block#c2b9a4@0.4", BAND, build="block")
s.wall([(-9.4, -55.4), (-5.4, -55.4), (-1.4, -55.4)], gnd(-5, -55) - 0.5, [gnd(-5, -55) + 2.7] * 3, 0.24, "block#c2b9a4@0.4", BAND, build="block")
def out_thing(name, x, y, w, d, t, draw, turn=0.0, build="metalSheet", set_=None): p = solid(h, name, Frame(x, y, turn), 0, 0, gnd(x, y), w, d, t, 0, build=build, draw=draw, set_=set_); outdoors([p]); return p
def container(colour, words):
    def draw(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2 - 0.1), (w / 2, d / 2, t / 2), colour, "z-"); [m.box((-w / 2 + 0.12 + i * 0.4, o * d / 2 - (0.0 if o > 0 else 0.04), -t / 2 + 0.12), (-w / 2 + 0.32 + i * 0.4, o * d / 2 + (0.04 if o > 0 else 0), t / 2 - 0.12), colour, "z- " + ("y-" if o > 0 else "y+")) for i in range(int((w - 0.2) / 0.4)) for o in (-1, 1)]; [m.tube((w / 2 + 0.03, y, -t / 2 + 0.1), (w / 2 + 0.03, y, t / 2 - 0.1), 0.02, STEELY, 5) for y in (-0.5, -0.2, 0.2, 0.5)]; m.box((-1.1, -d / 2 - 0.06, 0.3), (1.1, -d / 2 - 0.04, 0.85), CREAM, "y+"); small(m, words, (0, -d / 2 - 0.062, 0.44), 0.26, IRON, (1, 0, 0), fit=2.0)
    return draw
out_thing("box.yellow", -14.6, -50.0, 6.1, 2.44, 2.6, container("paint#d0a83a@0.35", "TOOLS"), 0.0); out_thing("box.white", -14.4, -53.6, 6.1, 2.44, 2.6, container("paint#dad9d0@0.35", "VALVES"), math.pi)
def lox(m, w, d, t): m.tube((-w / 2 + 0.2, 0, 0.15), (w / 2 - 0.2, 0, 0.15), d / 2 - 0.1, "paint#dfe0d8@0.3", 18); [m.box((x - 0.12, -d / 2 + 0.15, -t / 2 - 0.2), (x + 0.12, d / 2 - 0.15, -0.35), CONCW, "z-") for x in (-w * 0.3, w * 0.3)]; m.box((-0.9, -d / 2 + 0.07, 0.0), (0.9, -d / 2 + 0.11, 0.36), RED, "y+"); small(m, "DIESEL", (0, -d / 2 + 0.065, 0.08), 0.2, CREAM, (1, 0, 0), fit=1.5); m.tube((w * 0.32, 0, d / 2), (w * 0.32, 0, t / 2 + 0.3), 0.05, YELLOW, 8)
out_thing("dieseltank", 2.6, -53.6, 4.4, 1.9, 2.2, lox, 0.0); out_thing("skip", 20.8, -46.4, 3.4, 1.8, 1.4, lambda m, w, d, t: (m.box((-w / 2 + 0.2, -d / 2, -t / 2), (w / 2 - 0.2, d / 2, t / 2 - 0.1), "paint#4b6a52@0.45", "z- z+"), m.box((-w / 2 + 0.25, -d / 2 + 0.05, -t / 2), (w / 2 - 0.25, d / 2 - 0.05, 0.25), "rust#6b4a38@0.6", "z-"), [m.beam((-0.9 + q * 0.5, -0.5, 0.2), (-0.4 + q * 0.5, 0.5, 0.55), 0.09, 0.09, (GREEN, STEELY, BLUE)[q % 3]) for q in range(4)]), math.pi / 2)
def pipes_(m, w, d, t):
    for i, n_ in enumerate((5, 4, 3)): [m.tube((-w / 2, (j - (n_ - 1) / 2) * 0.42, -t / 2 + 0.22 + i * 0.36), (w / 2, (j - (n_ - 1) / 2) * 0.42, -t / 2 + 0.22 + i * 0.36), 0.2, (STEELY, "rust#8a5a40@0.5")[(i + j) % 2], 9) for j in range(n_)]
out_thing("pipestack", 21.2, -52.4, 5.8, 2.1, 1.25, pipes_, math.pi / 2); out_thing("spool", 11.8, -55.6, 1.5, 0.9, 1.5, lambda m, w, d, t: ([m.tube((0, y - 0.04, 0), (0, y + 0.04, 0), 0.74, "lumber#8b734b@0.4", 18) for y in (-0.4, 0.4)], m.tube((0, -0.4, 0), (0, 0.4, 0), 0.5, IRON, 14)), 0.4, build="woodFloor")
def wheelbin(colour): return lambda m, w, d, t: wheelie(m, w, d, t, colour)
for i in range(3): out_thing(f"bin{i}", 0.6 + i * 0.75, -43.0, 0.6, 0.7, 1.05, wheelbin(("paint#3b5a46@0.3", "paint#2f4c6d@0.3", "paint#3b4046@0.3")[i]), 0.05 * i, build="metalDoor")
# ---- The fence of the yard, its two gates open.
def wire(m, w, t):
    z0, z1 = -t / 2 + 0.06, t / 2 - 0.05; [m.tube((x, 0, -t / 2 - 0.35), (x, 0, t / 2 + 0.05), 0.03, GALVA, 5) for x in (-w / 2, w / 2)]; [m.box((-w / 2, -0.015, z - 0.015), (w / 2, 0.015, z + 0.015), GALVA, "x- x+") for z in (z0, z1)]; H_ = z1 - z0; k_ = 0.36
    for o in (1, -1):
        j = -w / 2 - H_ + 0.1
        while j < w / 2 - 0.05:
            a, c = max(j, -w / 2), min(j + H_, w / 2); p0, p1 = [(u, 0, (z0 + (u - j)) if o > 0 else (z1 - (u - j))) for u in (a, c)]; d_ = 0.004
            if c - a > 0.03: [m.quad((p0[0] - d_, 0, p0[2] + o * d_), (p0[0] + d_, 0, p0[2] - o * d_), (p1[0] + d_, 0, p1[2] - o * d_), (p1[0] - d_, 0, p1[2] + o * d_), GALVA, (0, e, 0)) for e in (1, -1)]
            j += k_
def fence(name, pts, high=2.1):
    n = 0
    for a, c in zip(pts, pts[1:]):
        k_ = max(1, round(math.dist(a, c) / 2.9))
        for i in range(k_): p0, p1 = [tuple(a[j] + (c[j] - a[j]) * t for j in (0, 1)) for t in (i / k_, (i + 1) / k_)]; g = min(land(*p0), land(*p1)); l = math.dist(p0, p1); p = kit.panel(f"{name}.{n}", "rail", "railing", ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, g + high / 2 + 0.05), math.atan2(p1[1] - p0[1], p1[0] - p0[0]), 0, (l, high, 0.06), 0); wire(p.mesh(), l, high); n += 1
fence("fence.w", [(-22.1, -44.0), (-22.1, -57.9), (4.4, -57.9)]); fence("fence.e", [(11.0, -57.9), (24.0, -57.9)]); fence("fence.g", [(-21.9, -44.0), (-18.8, -44.0)])
for name, hx, a, w in (("gate0", 4.5, 250, 3.1), ("gate1", 10.9, 290, 3.1)): a = math.radians(a + 0); q = (hx + math.cos(a) * w / 2 * 1, -57.9 - math.sin(a) * w / 2 * 1); g = max(land(hx, -57.9), land(hx, -55)); p = kit.panel(name, "rail", "railing", (*q, g + 1.12), -a, 0, (w, 2.0, 0.06), 0); wire(p.mesh(), w, 2.0)
# ---- Signs, lamps on the walls, posts, bollards.
def wall_of(f_, u, k): return min((pn for (k_, _), pn in f_.cells.items() if k_ == k), key=lambda p: math.dist(p.center[:2], f_.point(u)[:2]))
def lamp_on(f_, u, z, k, circuit="yard", candela=620):
    m = f_.mesh(wall_of(f_, u, k)); m.box((u - 0.16, 0, z - 0.09), (u + 0.16, 0.1, z + 0.09), IRON, "y-"); m.box((u - 0.13, 0.1, z - 0.065), (u + 0.13, 0.15, z + 0.065), "paint#ffe9c4@0!0.9", "y-"); kit.light(f_.point(u, 0.6, z - 0.15), "#ffe6bd", candela, 11, circuit)
E_ = {f_.name: f_ for f_, *_ in X.edges}; FF, SS, WW_, EE = E_["p.f0"], E_["p.s1"], E_["p.w0"], E_["p.e0"]
for f_, u, z, k in ((FF, STREET - TX1 - 1.75, F1 + 2.4, 1), (FF, STREET - TX1 + 1.75, F1 + 2.4, 1), (SS, 2.33, 2.42, 0), (SS, 11.66, 1.5, 0), (SS, 25.2, 1.6, 0), (WW_, 63.7, F1 + 2.5, 1), (EE, 25.86, 1.4, 0), (EE, 6.0, 1.6, 0), (E_["p.c1"], 41.4, 1.6, 0), (E_["p.c1"], 8.0, 1.6, 0), (E_["p.s0"], 2.35, -0.4, 0)): lamp_on(f_, u, z, k)
m = FF.mesh(FF.cells[1, 1]); m.box((STREET - TX1 - 2.2 + 0.4, 0.0, F1 + 2.98), (STREET - TX1 + 1.8, 0.05, F1 + 3.42), MAROON, "y-"); small(m, "CENTRAL PLANT", (STREET - TX1, 0.055, F1 + 3.1), 0.24, CREAM, (-1, 0, 0), fit=3.2)
m = SS.mesh(SS.cells[1, 1]); [small(m, w_, (4.665 * 2.0 - 2.33 + 0.0, 0.004, F1 + 3.0), 0.3, "paint#e9e2d0@0.3", (-1, 0, 0), fit=2.4, bold=0.2) for w_ in ("RECEIVING",)]
s.totem(-5.6, 48.2, land(-5.6, 48.2), 0.3, "CENTRAL PLANT", ("STEAM AND COLD WATER", "SINCE 1909")); [s.lamp(x, y, land(x, y)) for x, y in ((1.2, 47.8), (24.9, 41.8), (25.0, 14.0), (25.0, -14.0), (24.9, -36.0), (-22.6, 24.4), (-22.0, 2.0), (-22.0, -22.0))]; s.bin(1.6, 45.0, land(1.6, 45.0)); [s.bollard(x, -44.3, APR) for x in (4.9, 9.4, 14.2)]
save_info(kit, cuts=W.cuts, clear=[[[-23.6, -58.4], [31.0, -58.4], [31.0, -42.0], [-23.6, -42.0]], [[18.4, -42.4], [31.0, -42.4], [31.0, 45.0], [18.4, 45.0]], [[-23.0, -42.4], [-18.4, -42.4], [-18.4, 45.0], [-23.0, 45.0]], [[-20.0, 41.0], [10.0, 41.0], [10.0, 47.4], [-20.0, 47.4]], [[-5.4, 47.0], [0.6, 47.0], [0.6, 53.6], [-5.4, 53.6]], [list(Q(-1.5, -1.0)), list(Q(QL + 2.4, -1.0)), list(Q(QL + 2.4, QD + 4.5)), list(Q(-1.5, QD + 4.5))]])
