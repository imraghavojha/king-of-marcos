"""What stands on the roofs and hangs on the outer walls: grey pipes, cooling plant, vents, lamps, letters. Runs inside model.py."""
GREY, LIGHTGREY, DARKGREY = "steel#9a9d9e@0.3", "paint#b9bab6@0.25", "paint#55585a@0.2"
STEEL_ = "steel#8d8f90@0.3"


def wall_at(x, y, z):
    """The outer wall panel at a point, to hang something on."""
    def off(p):
        w, hh = p.props["size"][0] / 2, p.props["size"][1] / 2; c, s_ = math.cos(p.yaw), math.sin(p.yaw); dx, dy = x - p.center[0], y - p.center[1]
        return max(abs(dx * c + dy * s_) - w, 0) + max(abs(z - p.center[2]) - hh, 0) + abs(-dx * s_ + dy * c)
    return min((p for p in kit.panels if p.kind == "wall"), key=off)


def pipes(name, points, z, st, n=2, r=0.09, gap_=0.3):
    """A run of parallel grey pipes on low sleepers, turning square corners."""
    for i, (a, c) in enumerate(zip(points, points[1:])):
        l = math.dist(a, c); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); w = (n - 1) * gap_ / 2; parts = max(1, round(l / 6))
        for j in range(parts):
            u0, u1 = l * j / parts, l * (j + 1) / parts; e0, e1 = (w if j == 0 and i else 0), (w if j == parts - 1 and i < len(points) - 2 else 0); u0 -= e0; u1 += e1
            m_ = ((u0 + u1) / 2); x, y = a[0] + d[0] * m_, a[1] + d[1] * m_; q = kit.panel(f"{name}.{i}.{j}", "rail", "railing", (x, y, z + 0.21), math.atan2(d[1], d[0]), 0, (u1 - u0, 0.42, 2 * w + 2 * r), st); m = q.mesh(); half = (u1 - u0) / 2
            for k in range(n): o = -w + gap_ * k; m.tube((-half, o, 0.09), (half, o, 0.09), r, GREY if k % 2 else LIGHTGREY, 7)
            for k in range(max(2, round((u1 - u0) / 2.6))): t = -half + 0.5 + (u1 - u0 - 1.0) * k / max(1, round((u1 - u0) / 2.6) - 1); m.box((t - 0.07, -w - 0.16, -0.21), (t + 0.07, w + 0.16, 0.0), DARKGREY, "z-")


def unit_(name, x0, y0, x1, y1, z, high, st, fans=0, mat=LIGHTGREY, louvres="x", build="metalSheet"):
    """A box of plant on a curb, with louvres on two sides and fans on top."""
    w, d = (x1 - x0) / 2, (y1 - y0) / 2; q = kit.panel(name, "parapet", build, ((x0 + x1) / 2, (y0 + y1) / 2, z + high / 2), 0, 0, (2 * w, high, 2 * d), st); m = q.mesh(); hh = high / 2
    m.box((-w + 0.08, -d + 0.08, -hh), (w - 0.08, d - 0.08, -hh + 0.22), DARKGREY, "z- z+"); m.box((-w, -d, -hh + 0.22), (w, d, hh), mat)
    for o in (-1, 1):
        n = max(3, round((high - 0.7) / 0.16))
        for i in range(n):
            zz = -hh + 0.42 + (high - 0.7) * i / n
            if louvres == "x": m.quad((-w + 0.15, o * (d + 0.012), zz), (w - 0.15, o * (d + 0.012), zz), (w - 0.15, o * (d + 0.012), zz + 0.07), (-w + 0.15, o * (d + 0.012), zz + 0.07), DARKGREY, (0, o, 0))
            else: m.quad((o * (w + 0.012), -d + 0.15, zz), (o * (w + 0.012), d - 0.15, zz), (o * (w + 0.012), d - 0.15, zz + 0.07), (o * (w + 0.012), -d + 0.15, zz + 0.07), DARKGREY, (o, 0, 0))
    r = min(0.62, (d if w > d else w) - 0.12)
    for i in range(fans):
        t = (i + 0.5) / fans * 2 - 1; c = (t * w, 0) if w > d else (0, t * d); m.lathe([(r, hh), (r, hh + 0.18), (r - 0.05, hh + 0.18), (r - 0.05, hh + 0.03)], (*c, 0), DARKGREY, 12); m.face([(c[0] + (r - 0.05) * math.cos(math.pi * k / 6), c[1] + (r - 0.05) * math.sin(math.pi * k / 6), hh + 0.04) for k in range(12)], "paint#2c2e30@0.2", (0, 0, 1))
        for k in range(3): v = math.pi * k / 3; m.beam((c[0] - math.cos(v) * r, c[1] - math.sin(v) * r, hh + 0.19), (c[0] + math.cos(v) * r, c[1] + math.sin(v) * r, hh + 0.19), 0.02, 0.02, STEEL_)
    return q


def vent(name, x, y, z, st, r=0.22, high=0.7):
    q = kit.panel(name, "rail", "steelColumn", (x, y, z + high / 2), 0, 0, (2 * r, high, 2 * r), st); q.mesh((x, y, z)).lathe([(r * 0.7, 0), (r * 0.7, high * 0.7), (r, high * 0.72), (r, high * 0.86), (0, high)], (0, 0, 0), GREY, 10)


def stack(name, x, y, z0, z1, r, st, mat=GREY, supports=None):
    """A flue with a rain cap, in lengths of about three metres that stand on each other."""
    n = max(1, round((z1 - z0) / 3)); under = supports
    for i in range(n):
        a, c = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n; q = kit.panel(f"{name}.{i}", "column", "steelColumn", (x, y, (a + c) / 2), 0, 0, (2 * r, c - a, 2 * r), st, supports=under); m = q.mesh((x, y, 0)); m.tube((0, 0, a), (0, 0, c), r, mat, 12, caps=False); m.tube((0, 0, c - 0.09), (0, 0, c - 0.02), r + 0.03, DARKGREY, 12); under = q.name
    m.lathe([(r + 0.16, z1 + 0.2), (0, z1 + 0.42)], (0, 0, 0), DARKGREY, 12); [m.beam((r * 0.9 * math.cos(v), r * 0.9 * math.sin(v), z1 - 0.05), (r * 0.9 * math.cos(v), r * 0.9 * math.sin(v), z1 + 0.22), 0.03, 0.03, DARKGREY) for v in (0.4, 2.5, 4.6)]


# ---- Main roof: one long run of pipe with branches to the plant at the west end.
Z5, Z2R = TOP, NROOF
pipes("mp.a", [(18.4, -6.0), (-12.6, -6.0), (-12.6, 1.0), (-14.0, 1.0)], Z5, 6, 3); pipes("mp.b", [(-13.6, -6.9), (-13.6, -14.4), (-14.9, -14.4)], Z5, 6, 2); pipes("mp.c", [(4.0, -6.9), (4.0, -20.5), (13.0, -20.5)], Z5, 6, 1, 0.07)
unit_("mu.a", -18.6, -3.2, -16.4, 2.2, Z5, 1.9, 6, 2, louvres="y"); unit_("mu.b", -15.6, -2.4, -14.2, 1.6, Z5, 1.5, 6, 2, louvres="y"); unit_("mu.c", -18.6, -17.6, -15.0, -11.4, Z5, 2.2, 6, 2, louvres="y"); unit_("mu.d", 18.9, -11.6, 21.1, -4.6, Z5, 2.6, 6, 0, "paint#a5a49d@0.25", louvres="y"); unit_("mu.e", 12.9, -21.4, 15.7, -19.4, Z5, 1.3, 6, 1)
for i, (x, y) in enumerate(((-8.5, 6.8), (-2.0, 9.6), (3.0, 7.4), (9.0, 10.4), (-6.0, -17.0), (0.0, -23.0), (20.5, -17.0), (23.5, 6.5))): vent(f"mv.{i}", x, y, Z5, 6, 0.2 + 0.05 * (i % 3), 0.6 + 0.2 * (i % 2))
for i, (x, y) in enumerate(((-9.5, -11.0), (-8.0, -11.0), (-6.5, -11.0))): stack(f"ms.{i}", x, y, Z5, Z5 + 2.6, 0.2, 6)  # fume cupboards below

# ---- Works roof: the big air handler, coolers, pipes along two lines, the tall flue of the forge.
unit_("wu.a", 1.5, 24.0, 9.6, 27.6, Z2R, 2.4, 3, 3); unit_("wu.b", 11.2, 25.2, 18.6, 29.0, Z2R, 2.0, 3, 3, "paint#a5a49d@0.25"); unit_("wu.c", 12.6, 34.0, 16.0, 38.4, Z2R, 1.6, 3, 2, louvres="y"); unit_("wu.d", 17.4, 34.6, 20.8, 38.0, Z2R, 1.6, 3, 2, louvres="y"); unit_("wu.e", 12.6, 15.0, 18.2, 16.8, Z2R, 1.5, 3, 2)
q = kit.panel("wtank", "parapet", "metalSheet", (4.4, 35.4, Z2R + 1.15), 0, 0, (2.6, 2.3, 2.6), 3); q.mesh((4.4, 35.4, Z2R)).lathe([(1.2, 0), (1.3, 0.1), (1.3, 1.95), (1.05, 2.2), (0, 2.32)], (0, 0, 0), LIGHTGREY, 18)
pipes("wp.a", [(10.4, 41.8), (10.4, 21.0), (24.6, 21.0)], Z2R, 3, 3); pipes("wp.b", [(9.5, 30.6), (6.2, 30.6), (6.2, 33.9)], Z2R, 3, 2); pipes("wp.c", [(11.4, 36.0), (12.4, 36.0)], Z2R, 3, 2)
FLUE = (5.5, 16.2); stack("flue", *FLUE, Z2R, 14.6, 0.42, 3, "paint#4a4743@0.35"); 
for i, (x, y) in enumerate(((-3.4, 22.0), (-3.4, 27.0), (-3.4, 32.0), (22.6, 30.0), (24.0, 26.0), (24.6, 40.0))): vent(f"wv.{i}", x, y, Z2R, 3, 0.34 if i < 3 else 0.22, 0.95 if i < 3 else 0.6)

# ---- Link: three round vents and a duct on the grey half of the roof. Low roofs: a cooler on the common room.
for i, x in enumerate((-29.6, -26.4, -23.2)): vent(f"lv.{i}", x, -4.4, LTOP, 6, 0.36, 0.8)
unit_("lu.a", -30.4, -11.0, -24.0, -9.8, LTOP, 0.7, 6, 0); unit_("cu.a", -40.2, -24.6, -37.6, -22.4, NROOF, 1.4, 3, 1); vent("cv.0", -34.6, -24.0, NROOF, 3)

# ---- Shadow joints in the brick, so that the big blank faces have a scale: one line at every floor of the tall block, upright ones between.
JOINTM = "paint#8b7a64@0.3"
for nm, a, z in (("t1", (X1, -0.98), (29.27, -0.98)), ("t2", (29.27, -0.98), (29.27, -12.27)), ("t3", (29.27, -12.27), (27.45, -12.27))):
    l = math.dist(a, z); g = Facade(kit, nm + "j", a, z)
    for p in [p for p in kit.panels if p.kind == "wall" and p.name.startswith(nm + ".")]:
        half = p.props["size"][0] / 2; sc = (p.center[0] - a[0]) * g.dir[0] + (p.center[1] - a[1]) * g.dir[1]; top = p.center[2] + p.props["size"][1] / 2; m = g.mesh(p)
        m.upright([(sc - half, top - 0.03), (sc + half, top - 0.03), (sc + half, top), (sc - half, top)], 0.008, JOINTM)
        if nm == "t2" and sc + half < l - 0.1: m.upright([(sc + half - 0.03, max(p.center[2] - p.props["size"][1] / 2, 0.3)), (sc + half, max(p.center[2] - p.props["size"][1] / 2, 0.3)), (sc + half, top), (sc + half - 0.03, top)], 0.008, JOINTM)

# ---- The name, on the blank block over the forecourt. One letter differs from the real one.
g = Facade(kit, "nameface", (29.27, -12.27), (29.27, -0.98)); LETTERING = "paint#2f2620@0.12"
NAMEAT = [p for p in kit.panels if p.name.startswith("t2.1.")]
for p, words, u in zip(sorted(NAMEAT, key=lambda p: p.center[1]), ("ROY F.", "MITTA", "HALL"), (-0.85, 0.0, 1.15)):
    p.mesh((29.27, p.center[1], 0)).text(words, (u, 0, 5.35), 0.62, LETTERING, 0.05, right=(-1, 0, 0), fit=3.4, solid=0.04)

# ---- Small white lamps on the brick beside the glass fields; bronze ones over the plain doors.
# Things on a wall are drawn in its own axes: along it, out of it, up.
def sconce(x, y, z, n, circuit, white=True, candela=160, light=True):
    m = wall_at(x, y, z).mesh((x, y, z))
    if white: m.beam((0, 0, 0), (0, 0.13, 0), 0.05, 0.05, "paint#d8d6cf@0.1"); m.tube((0, 0.13, -0.17), (0, 0.13, 0.17), 0.085, "paint#f4efe2@0!0.6", 10); [m.tube((0, 0.13, v), (0, 0.13, v + 0.03), 0.1, "paint#eceae3@0.1", 10) for v in (-0.2, 0.17)]
    else: m.box((-0.13, 0, -0.07), (0.13, 0.16, 0.07), BRONZE); m.box((-0.11, 0.02, -0.085), (0.11, 0.14, -0.07), "paint#fff0cf@0!0.7", "z+")
    if light: kit.light((x + n[0] * 0.4, y + n[1] * 0.4, z - (0 if white else 0.2)), "#fff1d8" if white else "#ffdca6", candela, 8, circuit)
for y in (-14.35, -20.67, -27.0): sconce(X1, y, L[1] + 2.75, (1, 0), "front")
for x in (27.55, 21.4, 15.55): sconce(x, Y0, L[1] + 2.75, (0, -1), "front")

def canopy(name, x0, y0, x1, y1, z, st, n):
    """A thin brown metal plate over a door; you can stand on it."""
    at_ = ((x0 + x1) / 2 - n[0] * (x1 - x0) / 2, (y0 + y1) / 2 - n[1] * (y1 - y0) / 2, z); hold = wall_at(*at_).name
    q = kit.slab(name, x0, y0, x1, y1, z, 0.14, "steelDeck", st, "paint#5a4334@0.25", "paint#4a382c@0.2", kind="roof", edge=COPE, inside=False, supports=hold); b.floors.append((x0, y0, x1, y1, z, q)); return q
canopy("can.yard", -19.2, Y1, -15.8, Y1 + 1.5, L[0] + 2.95, 1, (0, 1)); canopy("can.forge", NX0 - 1.4, 15.2, NX0, 17.6, L[0] + 2.95, 1, (-1, 0)); canopy("can.garden", NX1, 19.0, NX1 + 1.4, 22.0, L[1] + 2.95, 3, (1, 0)); canopy("can.street", 19.6, NY1, 22.6, NY1 + 1.4, L[1] + 2.95, 3, (0, 1)); canopy("can.court", X0 - 1.5, -21.8, X0, -18.7, L[1] + 2.95, 3, (-1, 0))
for x, y, z, n, c in ((-17.5, Y1, L[0] + 3.4, (0, 1), "yard"), (NX0, 21.1, L[0] + 5.1, (-1, 0), "yard"), (NX0, 33.3, L[0] + 5.1, (-1, 0), "yard"), (-3.5, NY1, L[0] + 2.9, (0, 1), "yard"), (NX1, 20.5, L[1] + 3.4, (1, 0), "yard"), (X0, -20.25, L[1] + 3.4, (-1, 0), "yard")): sconce(x, y, z, n, c, False, 260)

# ---- Yard side: rain pipes from the red roofs, a louvre for the forge, the gas and water inlets.
for i, (x, y, n, z0, z1) in enumerate(((NX0, 30.8, (-1, 0), L[0], NROOF), (NX0, 42.6, (-1, 0), L[0], NROOF), (-10.4, Y1, (0, 1), L[0], TOP), (NX1, 31.6, (1, 0), 0.4, NROOF))):
    lv = [z for z in LV if z0 < z < z1]
    for a, c in zip([z0, *lv], [*lv, z1]): wall_at(x, y, (a + c) / 2).mesh((x, y, 0)).tube((0, 0.09, a), (0, 0.09, c), 0.055, COPE, 7, caps=False)
def louvre(x, y, z, n, w, high):
    m = wall_at(x, y, z + high / 2).mesh((x, y, z)); m.quad((-w / 2, 0.012, 0), (w / 2, 0.012, 0), (w / 2, 0.012, high), (-w / 2, 0.012, high), "paint#2c2622@0.2", (0, 1, 0))
    for i in range(round(high / 0.14)): v = 0.07 + 0.14 * i; m.beam((-w / 2, 0.05, v), (w / 2, 0.05, v), 0.08, 0.02, BRONZE, up=(0, 0.5, 0.85))
    for u in (-w / 2, w / 2): m.beam((u, 0.05, 0), (u, 0.05, high), 0.05, 0.1, BRONZE, up=(0, 1, 0))
louvre(NX0, 28.6, L[0] + 0.5, (-1, 0), 1.6, 2.2); louvre(-12.6, Y1, L[0] + 2.2, (0, 1), 2.4, 1.2)
m = wall_at(-8.0, Y1, L[0] + 1).mesh((-8.0, Y1, L[0]))
for u, col in ((0, "paint#c9a53a@0.25"), (0.45, "paint#9c3a30@0.25")): m.tube((u, 0.14, 0), (u, 0.14, 1.1), 0.05, col, 8); m.tube((u, 0.0, 1.1), (u, 0.2, 1.1), 0.06, col, 8); m.tube((u, 0.2, 1.1), (u, 0.23, 1.1), 0.1, "steel#8d8f90@0.3", 10)
