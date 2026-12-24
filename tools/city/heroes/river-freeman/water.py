# Freeman: the wet hall with its tanks and catwalks, the water office, the hatching hall. Run by model.py.
from fish import *  # noqa: F403
CAT = "paint#5f7269@0.3"
near = lambda edge, u, e: O.at(edge, u, e)[1].name
z = L
# ---- The step along the west side: a wall, a rail, two short stairs, and the landings at the laboratory doors.
iwall(h, "edge", (-18.52, -9.7), (-18.52, 5.6), [(L, G - 0.02, 0)], [], [(L, G, BASE)], [(L, G, BASE)], 0.16, "concrete", base=None)
gaps = [(-8.35, -6.85), (-4.15, -2.65)]; marks = [-9.6, *sum(map(list, gaps), []), 5.55]
for i in range(0, 6, 2): fence(h, f"edge.r{i}", (-18.55, marks[i], G), (-18.55, marks[i + 1], G), 0, material=YELLOW)
for i, (y0, y1) in enumerate(gaps): stair_to(h, f"edge.s{i}", (-16.85, (y0 + y1) / 2, L), (-18.45, (y0 + y1) / 2, G), 1.45, 0)
for i, (y0, y1, foot, head, w_) in enumerate(((-2.35, -0.6, (-0.15, -1.48, L), (1.5, -1.48, G), 1.5), (-11.8, -10.2, (2.3, -8.55, L), (2.3, -10.2, G), 1.45))):
    for x in (1.6, 2.95): [post(h, f"land{i}.p{x}{t}", x, y, L, G - 0.1, 0, 0.05) for t, y in (("a", y0 + 0.1), ("b", y1 - 0.1))]
    grate(h, f"land{i}", 1.5, y0, 3.08, y1, G, 0, f"land{i}.p1.6a,land{i}.p1.6b,land{i}.p2.95a,land{i}.p2.95b"); stair_to(h, f"land{i}.s", foot, head, w_, 0)
fence(h, "land0.r0", (1.55, -2.32, G), (3.05, -2.32, G), 0, supports="land0.0"); fence(h, "land0.r1", (1.55, -0.63, G), (3.05, -0.63, G), 0, supports="land0.0"); fence(h, "land1.r0", (1.55, -11.77, G), (3.05, -11.77, G), 0, supports="land1.0"); fence(h, "land1.r1", (1.53, -11.75, G), (1.53, -10.25, G), 0, supports="land1.0")

# ---- Catwalks over the tanks: along three walls, a bridge across, one stair.
Yn, Ys, Xe = 4.05, -12.75, 1.65
along = lambda edge, a, c, f, e=1.0: [near(edge, f(a + (c - a) * (i + 0.5) / 3), e) for i in range(3)]
def cat(name, x0, y0, x1, y1, sup): return grate(h, name, x0, y0, x1, y1, U, 1, sup, step=6.0)
n_ = [cat(f"cat.n{i}", a, Yn, c, 5.45, f"{near('north', north((a + c) / 2), 1)},{near('north', north(a + 0.4), 1)}")[0] for i, (a, c) in enumerate(((-14.8, -10.4), (-10.4, -6.0), (-6.0, -1.6), (-1.6, 3.05)))]
wpost = [post(h, f"cat.p{i}", x, y, L, U - 0.1, 0, 0.06) for i, (x, y) in enumerate(((-17.75, 3.65), (-16.65, 3.65), (-17.75, 5.35), (-14.9, 4.15)))]
cat("cat.nw", -17.85, 3.55, -14.8, 5.45, "cat.p0,cat.p1,cat.p2,cat.p3")
stair_to(h, "cat.s", (-17.2, -1.25, L), (-17.2, 3.55, U), 1.15, 0)
e_ = [cat(f"cat.e{i}", Xe, a, 3.05, c, ",".join(q.name for q in nearest([w for w in pieces(h, "mw.0") if w.kind == "wall"], type("P", (), {"center": (3, (a + c) / 2)}), 2)))[0] for i, (a, c) in enumerate(((-14.15, -9.6), (-9.6, -5.0), (-5.0, -0.5), (-0.5, Yn)))]
s_ = [cat(f"cat.s{i}", a, -14.15, c, Ys, f"{near('south', south((a + c) / 2), 1)},{near('south', south(a + 0.4), 1)}")[0] for i, (a, c) in enumerate(((-13.6, -8.6), (-8.6, -3.6), (-3.6, Xe)))]
bp = [post(h, f"cat.b{i}", x, y, L, U - 0.1, 0, 0.06) for i, (x, y) in enumerate(((-12.35, -4.6), (-11.25, -4.6)))]
cat("cat.bs", -12.4, Ys, -11.2, -4.5, f"cat.s0.0,cat.b0,cat.b1"); cat("cat.bn", -12.4, -4.5, -11.2, Yn, "cat.n0.0,cat.b0,cat.b1")
for name, a, c in (("n0", (-14.8, Yn), (-12.4, Yn)), ("n1", (-11.2, Yn), (-6, Yn)), ("n2", (-6, Yn), (Xe, Yn)), ("e0", (Xe, Yn), (Xe, -0.5)), ("e1", (Xe, -0.5), (Xe, -5)), ("e2", (Xe, -5), (Xe, Ys)), ("s0", (-13.6, Ys), (-12.4, Ys)), ("s1", (-11.2, Ys), (-5, Ys)), ("s2", (-5, Ys), (Xe, Ys)), ("s3", (-13.58, -14.1), (-13.58, Ys)), ("bw", (-12.36, Ys), (-12.36, Yn)), ("be", (-11.24, Ys), (-11.24, Yn)), ("nw", (-16.55, 3.59), (-14.8, 3.59)), ("nx", (-14.82, 3.6), (-14.82, Yn)), ("ny", (-17.8, 3.6), (-17.8, 5.4))): fence(h, f"cat.r{name}", (*a, U), (*c, U), 1, material=YELLOW)

# ---- Tanks on beds of gravel, mains overhead, a drop to every tank.
for x0, y0, x1, y1 in ((-16.2, -0.6, 0.6, 3.6), (-15.6, -10.9, 0.6, -6.7)):
    n = round((x1 - x0) / 4.2)
    for i in range(n): a, c = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; m = b.on((a + c) / 2, (y0 + y1) / 2, z); m.face([(a, y0, z + 0.012), (c, y0, z + 0.012), (c, y1, z + 0.012), (a, y1, z + 0.012)], SAND, (0, 0, 1)); m.box((a, y0 - 0.08, z), (c, y0, z + 0.05), BASE, "z-"); m.box((a, y1, z), (c, y1 + 0.08, z + 0.05), BASE, "z-")
TANKS = [(-14.3, 1.5, 1.3, 0.95), (-9.0, 1.4, 1.65, 1.0), (-5.1, 1.5, 1.5, 1.0), (-1.4, 1.5, 1.35, 0.9), (-13.9, -8.7, 1.25, 0.95), (-9.2, -8.8, 1.7, 1.05), (-5.2, -8.8, 1.7, 1.05), (-1.6, -8.9, 1.3, 0.95)]
for i, (x, y, r, t) in enumerate(TANKS):
    p = basin(h, f"tank{i}", x, y, z, r, t, 0, ("paint#3f7f86@0.2", "paint#4c8a72@0.2", "paint#6f8f94@0.25")[i % 3], ("paint#2f5557@0.04", "paint#33594a@0.04")[i % 2]); m = p.mesh((0, 0, 0), True); w = z + t * 0.85; shoal(m, x, y, w, r, (9, 6, 14, 10, 12, 1, 7, 16)[i], i, (0.28, 0.5, 0.2, 0.25, 0.22, 1.9, 0.55, 0.16)[i])
    o = 1 if y > 0 else -1; m.tube((x + 0.25, y, w - 0.05), (x + 0.25, y, z + t + 0.14), 0.05, WHITE, 8); m.box((x - r - 0.04, y - 0.05, z + t), (x + r + 0.04, y + 0.05, z + t + 0.05), "planks#8a7250@0.3") if i in (1, 4, 6) else None
    q = b.on(x, y + o * r, z); hd_ = (2.15, 3.75) if y > 0 else (2.15, -12.4); pipe(q, [(x, hd_[1], hd_[0]), (x, y + o * r * 0.7, hd_[0]), (x, y + o * r * 0.7, z + t + 0.12)], 0.045, PIPE["raw"], 6); wheel(q, (x, y + o * r * 0.7, hd_[0] - 0.75), (0, -o, 0), 0.08, stem=0.1)
    small(m, f"T{i + 1}", (x, y - r - 0.03, z + t * 0.55), 0.2, WHITE, (1, 0, 0), fit=0.6); [q.tube(g, k, 0.014, "paint#dfe5e4@0", 4, caps=False) for g, k in (((x + 0.6 * r, hd_[1] + 0.15 * o, 2.42), (x + 0.6 * r, y + o * r * 0.55, 2.42)), ((x + 0.6 * r, y + o * r * 0.55, 2.42), (x + 0.6 * r, y + o * r * 0.55, z + t - 0.1)))]
for y, o in ((3.75, 1), (-12.4, -1)):
    for a, c in ((-15.2, -10.6), (-10.6, -6), (-6, -1.6), (-1.6, 1.4)): m = b.on((a + c) / 2, y, z); m.tube((a, y, 2.15), (c, y, 2.15), 0.1, PIPE["raw"], 10, caps=False); m.tube((a, y + 0.15 * o, 2.42), (c, y + 0.15 * o, 2.42), 0.045, PIPE["air"], 6, caps=False); m.tube((a, y + 0.3 * o, 2.2), (c, y + 0.3 * o, 2.2), 0.07, PIPE["cold"], 8, caps=False); [m.beam((x, y - 0.12, 2.0), (x, y + 0.55 * o, 2.0), 0.05, 0.05, CHAR) for x in (a + 0.5, c - 0.5)]; [m.beam((x, y + 0.3 * o, 2.0), (x, y + 0.3 * o, U - 0.12), 0.03, 0.03, CHAR, caps=False) for x in (a + 0.5, c - 0.5)]
for i in range(5): a, c = -16.4 + i * 3.7, -16.4 + (i + 1) * 3.7 - 0.02; m = b.on((a + c) / 2, -6.1, z); m.box((a, -6.28, z), (c, -5.92, z + 0.012), "steel#5c5f61@0.4", "z-"); [m.box((a + 0.15 + k * 0.3, -6.25, z + 0.012), (a + 0.2 + k * 0.3, -5.95, z + 0.014), BLACK, "z-") for k in range(12)]
# Sand filters and pumps in the slanted corner, feed and nets along the walls.
for i, (x, y) in enumerate(((-16.4, -10.9), (-15.2, -12.0), (-14.0, -13.1))): vessel(h, f"filter{i}", x, y, z, 0.5, 1.95, 0, "paint#d9c89a@0.25", words=f"F{i + 1}"); m = b.on(x, y, z); pipe(m, [(x, y, z + 1.95), (x, y, 2.3)], 0.06, PIPE["raw"], 6)
pump(h, "pump0", N, -11.8, -13.5, z, 0); pump(h, "pump1", N, -9.8, -13.5, z, 0); m = b.on(-10, -13.5, z); pipe(m, [(-13.4, -13.75, 0.5), (-12.5, -13.75, 0.5), (-12.2, -13.6, 0.2)], 0.07, PIPE["raw"], 6); pipe(m, [(-10.2, -13.4, 0.1), (-10.2, -13.4, 2.15), (-10.2, -12.5, 2.15)], 0.08, PIPE["raw"], 8); pipe(m, [(-12.2, -13.4, 0.1), (-12.2, -13.4, 2.15), (-12.2, -12.5, 2.15)], 0.08, PIPE["raw"], 8)
def drumfilter(m, w, d, t): e = -t / 2; m.box((-w / 2, -d / 2, e + 0.15), (w / 2, d / 2, e + 0.6), "steel#a5aaa8@0.2", "z+"); m.face([(-w / 2 + 0.04, -d / 2 + 0.04, e + 0.52), (w / 2 - 0.04, -d / 2 + 0.04, e + 0.52), (w / 2 - 0.04, d / 2 - 0.04, e + 0.52), (-w / 2 + 0.04, d / 2 - 0.04, e + 0.52)], WATER, (0, 0, 1)); m.tube((-w / 2 + 0.15, 0, e + 0.75), (w / 2 - 0.35, 0, e + 0.75), 0.42, "steel#6f7a78@0.4", 16); [m.tube((x, 0, e + 0.75), (x + 0.05, 0, e + 0.75), 0.44, STEEL, 16) for x in (-w / 2 + 0.15, -0.1, w / 2 - 0.4)]; m.box((w / 2 - 0.3, -0.2, e + 0.6), (w / 2 - 0.02, 0.2, t / 2), PIPE["raw"]); [m.box((x - 0.05, -d / 2 + 0.05, e), (x + 0.05, d / 2 - 0.05, e + 0.15), CHAR, "z- z+") for x in (-w / 2 + 0.2, w / 2 - 0.2)]
solid(h, "drumfilter", N, -6.4, -13.4, z, 2.2, 1.0, 1.25, 0, "metalSheet", draw=drumfilter); rack(h, "feedrack", N, -3.3, -13.85, z, 0, 2.0, 0.55, 1.9, "food", 5)
m = b.on(1.5, -6, z); pallet(m, N, 1.7, -6.7, z, "sacks", 0.75, 4); pallet(m, N, -15.6, -4.6, z, "sacks", 0.45, 7); s.block(1.15, -7.3, 2.25, -6.1, z, z + 0.85, BLACK, draw=lambda m, w, d, t: None)
m = b.on(-7, 5, z)
for i, x in enumerate((-9.6, -9.1, -8.6)): net(m, N, x, 5.46, z, 1.8 + 0.1 * i)
waders(m, N, -12.2, 5.46, z, 5, 3); tools(b.on(-3, 5, z), N, -3.4, 5.47, z, 1.6, 0.9, 8); [b.on(x, 5, z).lathe([(0.13, 0), (0.16, 0.3), (0.15, 0.3), (0.12, 0.03), (0, 0.03)], (x, 5.1, z), c, 9) for x, c in ((-4.4, WHITE), (-4.0, "paint#2f6a94@0.2"), (-2.2, WHITE), (0.2, "paint#c2521d@0.2"))]
board(b.on(2.9, -4, z), E_, *sgn(E_, 3.07, -4.8), z, 1.5, 0.8, ["WET HALL", "DISINFECT BOOTS", "NETS STAY WITH", "THEIR TANK"], WHITE, "paint#1f4f55@0.1", 0.11, 1.5); extinguisher(b.on(2.9, -3, z), E_, *sgn(E_, 3.07, -3.4), z)
def bath(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.02), BLACK, "z-"); m.face([(-w / 2 + 0.04, -d / 2 + 0.04, t / 2 - 0.018), (w / 2 - 0.04, -d / 2 + 0.04, t / 2 - 0.018), (w / 2 - 0.04, d / 2 - 0.04, t / 2 - 0.018), (-w / 2 + 0.04, d / 2 - 0.04, t / 2 - 0.018)], "paint#7a4a2a@0.05", (0, 0, 1))
bath_ = b.on(-0.9, -1.5, z); bath_.box((-1.2, -2.1, z), (-0.35, -0.9, z + 0.03), BLACK, "z-"); bath_.box((-1.14, -2.04, z + 0.03), (-0.41, -0.96, z + 0.034), "paint#7a4a2a@0.05", "z-")
for i, (x, y) in enumerate(((-14.5, -2.2), (-8.2, -3.4), (-3, -3.4), (-14, -7.2), (-7.4, -10.5), (-2.4, -10.5), (-0.5, 0.8))): highbay(h, x, y, ROOF - 0.55, "wethall", 1250, 10, drop=0.35, light=i != 6)
for i, x in enumerate((-16.0, -7.0, 0.8)): tube_lamp(h, x, 4.75, U - 0.2, "wethall", candela=380, radius=6)

# ---- The water office in the pointed corner: a window over the hall, the panel of valves, charts.
OF = iwall(h, "of", (-21.85, 5.7), (-15.2, 5.7), [(G - 0.3, ROOF - 0.25, 0)], [way(1.2, G, 1.15, 2.25, frame=CHAR, solid=GREEN), win(4.7, 2.4, 1.3, 1.25, 3, 1, frame=CHAR, deep=0.05)], [(G, ROOF, PLA)], [(L, ROOF, WET)], 0.16, "drywall", base=None)
z = G; F = Frame(-18.4, 10.1, math.atan2(5.8 - 14.36, -15.0 + 21.75) + math.pi)  # faces away from the slanted wall
def valves(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#7f8f8a@0.15", "z-"); y = -d / 2 - 0.004; q = random.Random(2)
    for i in range(4):
        for j in range(3): x, e = -w / 2 + 0.25 + i * (w - 0.5) / 3, t / 2 - 0.3 - j * 0.28; m.tube((x, y + 0.004, e), (x, y - 0.01, e), 0.08, BLACK, 10); m.tube((x, y - 0.01, e), (x, y - 0.012, e), 0.066, WHITE, 10); a = q.uniform(0.3, 2.6); m.beam((x, y - 0.016, e), (x + 0.05 * math.cos(a), y - 0.016, e + 0.05 * math.sin(a)), 0.008, 0.002, "paint#a8281e@0", up=(0, 1, 0))
    [m.tube((-w / 2 + 0.2 + i * 0.2, y, -t / 2 + 0.75), (-w / 2 + 0.2 + i * 0.2, y - 0.03, -t / 2 + 0.75), 0.03, ("paint#3fae5a@0!0.6", "paint#b02a22@0.1", "paint#d0a21f@0!0.4")[i % 3], 7) for i in range(6)]
solid(h, "office.panel", W_, *sgn(W_, -21.6, 11.2), z, 1.7, 0.45, 1.95, 0, "metalSheet", draw=valves); desk(h, "office.desk", S_, 17.4, -6.35, z, 0, on=True, seed=4)
m = b.on(-20, 7, z); poster(m, W_, *sgn(W_, -21.84, 9.4), z, ("WATER", "LEVELS"), ("SPRING 5.1 M3/S", "HEAD TANK 2.1 M", "ALARM RINGS HERE"), 0.7, 0.95); chair(m, N, -20.6, 8.0, z, 2.4); m.lathe([(0.15, 0), (0.12, 0.3), (0, 0.3)], (-21.4, 12.6, z), "paint#3b4046@0.2", 8)
b.lamp(-19.6, 8.6, ROOF - 0.26, 1.2, 0.3, "wethall", 700, 8, hang=1.2)
for y in (-7.6, 1.5): b.lamp(-20.3, y, ROOF - 0.26, 0.4, 1.2, "wethall", 620, 8, hang=1.0)
for i, (y, n) in enumerate(((2.9, 6),)): lockers(h, f"link.lock{i}", W_, sgn(W_, -21.84, y)[0] - 1.1, sgn(W_, -21.84, y)[0] + 1.1, sgn(W_, -21.84, y)[1], z, 0, colour="paint#4c6f63@0.25", open_=(2,), seed=3)
extinguisher(m, W_, *sgn(W_, -21.84, 1.0), z); exit_sign(m, -20.2, -8.0, z + 2.6, 0.77)

# ---- Hatching hall: eight batteries of jars, the grass tables, the divers' room, the first hatchery on the wall.
HK = Looks("ledgestone#c9c0aa@0.35", None, None, "planks#5d4a35@0.3", OAK, "planks#6d5238@0.4")
P("dive.s", (-28.6, 9.2), (-22.3, 9.2), G, ROOF - 0.5, 0, [door(3.4, wide=1.15, panels="half")], looks=HK); P("dive.w", (-28.6, 9.28), (-28.6, 13.9), G, ROOF - 0.5, 0, [], looks=HK)
for i, (x, y) in enumerate(((-37.0, 0.9), (-34.9, 0.9), (-32.4, 0.9), (-37.0, -3.6), (-34.9, -3.6), (-26.8, 0.9), (-24.6, 0.9) , (-25.4, -4.6))): jarbank(h, f"bank{i}", E_ if i < 7 else N, *(sgn(E_, x, y) if i < 7 else (x, y)), z, 0, 2.6, 8, i) if i not in (0, 3) else jarbank(h, f"bank{i}", E_, *sgn(E_, x - 0.6, y), z, 0, 2.6, 8, i)
for i, (x, y) in enumerate(((-36.4, 7.2), (-32.6, 7.2), (-36.4, 10.0), (-36.4, 12.6))): growtable(h, f"grass{i}", N, x, y, z, 0, 3.0, 1.2, i, i != 3)
for a, c in ((-38.6, -34), (-34, -29.4), (-29.4, -24.8)): m = b.above((a + c) / 2, -1.5, 4); m.tube((a, -1.5, 3.5), (c, -1.5, 3.5), 0.09, PIPE["cold"], 10, caps=False); m.tube((a, -1.25, 3.5), (c, -1.25, 3.5), 0.05, PIPE["air"], 6, caps=False); [m.beam((x, -1.5, 3.5), (x, -1.5, ROOF - 0.4), 0.02, 0.02, STEEL, caps=False) for x in (a + 1, c - 1)]
for x, y in ((-34.9, -0.3), (-32.4, -0.3), (-26.8, -0.3), (-34.9, -2.4)): m = b.above(x, -1, 4); pipe(m, [(x, -1.5, 3.5), (x, y, 3.5), (x, y, 2.0)], 0.04, PIPE["cold"], 6)
def eggs(m, w, d, t):
    q = random.Random(8)
    for i in range(5): x = -w / 2 + 0.35 + i * (w - 0.7) / 4; m.box((x - 0.2, -0.16, t), (x + 0.2, 0.16, t + 0.05), WHITE, "z-"); m.face([(x - 0.18, -0.14, t + 0.051), (x + 0.18, -0.14, t + 0.051), (x + 0.18, 0.14, t + 0.051), (x - 0.18, 0.14, t + 0.051)], q.choice(("paint#c98a3a@0.02", "paint#5a7f78@0.02")), (0, 0, 1))
    m.tube((w / 2 - 0.12, 0.2, t), (w / 2 - 0.12, 0.2, t + 0.45), 0.012, STEEL, 5); m.lathe([(0.1, -0.02), (0.02, 0.06)], (w / 2 - 0.12, 0.05, t + 0.42), GREEN, 8)
lab.workbench(h, "eggbench", N, -31.6, 10.2, -29.2, 10.95, z, 0, stuff=eggs); m = b.on(-30, 9.5, z); [m.lathe([(0.16, 0.5), (0.17, 0.54), (0, 0.54)], (x, 9.65, z), PINE, 9) or [m.beam((x + 0.12 * math.cos(a), 9.65 + 0.12 * math.sin(a), z + 0.5), (x + 0.17 * math.cos(a), 9.65 + 0.17 * math.sin(a), z), 0.025, 0.025, PINE, caps=False) for a in (0.5, 2.6, 4.7)] for x in (-31.0, -29.9)]
m = b.on(-25, 12, z); lockers(h, "dive.lock", N, -27.9, -25.2, 13.9, z, 0, colour="paint#2f5577@0.2", open_=(1, 4), seed=6)
for i in range(7): x = -24.4 + (i % 4) * 0.28; y = 13.65 - (i // 4) * 0.3; m.tube((x, y, z), (x, y, z + 0.6), 0.09, YELLOW if i % 3 else "steel#a9adaf@0.2", 9); m.lathe([(0.09, 0.6), (0.03, 0.68), (0.03, 0.74), (0, 0.74)], (x, y, z), STEEL, 7)
for i in range(4): y = 9.9 + i * 0.55; E_.box(m, (sgn(E_, -22.4, y)[0] - 0.2, sgn(E_, -22.27, y)[1] - 0.14, z + 0.75), (sgn(E_, -22.4, y)[0] + 0.2, sgn(E_, -22.27, y)[1] - 0.02, z + 1.55), "paint#1c2226@0.15"); [E_.box(m, (sgn(E_, -22.4, y)[0] + o * 0.11 - 0.07, sgn(E_, -22.27, y)[1] - 0.13, z + 0.12), (sgn(E_, -22.4, y)[0] + o * 0.11 + 0.07, sgn(E_, -22.27, y)[1] - 0.03, z + 0.75), "paint#1c2226@0.15") for o in (-1, 1)]
def comp(m, w, d, t): e = -t / 2; m.tube((-w / 2 + 0.1, 0, e + 0.35), (w / 2 - 0.1, 0, e + 0.35), 0.24, SAFETY, 12); m.box((-0.3, -0.2, e + 0.6), (0.3, 0.2, t / 2), CHAR); m.tube((0.35, 0, e + 0.8), (0.42, 0, e + 0.8), 0.18, BLACK, 10); [m.box((x - 0.04, -0.2, e), (x + 0.04, 0.2, e + 0.15), CHAR) for x in (-w / 2 + 0.25, w / 2 - 0.25)]
solid(h, "dive.comp", E_, *sgn(E_, -22.75, 12.7), z, 1.2, 0.55, 1.0, 0, "metalSheet", draw=comp); solid(h, "dive.bench", N, -26.6, 11.3, z, 1.9, 0.4, 0.46, 0, draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), PINE), [m.box((x - 0.04, -d / 2 + 0.04, -t / 2), (x + 0.04, d / 2 - 0.04, t / 2 - 0.05), CHAR, "z- z+") for x in (-0.7, 0.7)]))
m = b.on(-39, 2, z); poster(m, W_, *sgn(W_, -38.63, 2.35), z, ("THE FIRST", "HATCHERY"), ("BUILT OF STONE", "FROM THE HILL", "ITS WALLS STAND", "BY THE PONDS"), 0.8, 1.05); fish(m, (-38.5, 5.9, 2.75), (0, 1, 0.05), 1.3, "paint#4d5a44@0.15", whiskers=True); W_.box(m, (sgn(W_, 0, 5.15)[0], sgn(W_, -38.64, 0)[1] - 0.05, 2.35), (sgn(W_, 0, 6.6)[0], sgn(W_, -38.64, 0)[1], 3.1), "planks#4b3527@0.2", "y+")
for x, y in ((-36.4, -1.5), (-32, -4), (-25.4, -1.6), (-30.8, 7.4), (-25.4, 7.2)): b.lamp(x, y, ROOF - 0.42, 1.2, 0.25, "hatching", 620, 8, "#ffe7c0", hang=1.5)
b.lamp(-25.6, 11.4, ROOF - 0.42, 1.2, 0.25, "hatching", 520, 7, hang=1.7)
