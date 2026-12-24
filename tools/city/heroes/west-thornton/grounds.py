"""Close round the house: planting, the office's sign, bins, cooling units, downpipes. The land further out belongs to step 8."""
from plan import *
from things import *
from hill import small


def shrub(name, x, y, r, high, seed=0):
    """A clipped box: a lumpy ball that hides a kneeling person."""
    z = min(land(x + a * r, y + b * r) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) - 0.06; p, m = planted(name, (x, y), z, (2 * r * 0.85, 2 * r * 0.85, high), "woodPost", health=60)
    leaf = pick(("canvas#41553a@0.5", "canvas#4a5c3c@0.5", "canvas#3a4d38@0.5"), name); n = 9; rows = [[(r * k * (1 + 0.14 * (roll(name, i % n, j) - 0.5)) * math.cos(2 * math.pi * i / n), r * k * (1 + 0.14 * (roll(name, i % n, j) - 0.5)) * math.sin(2 * math.pi * i / n), high * e * (1 + 0.06 * roll(i % n, j, name))) for i in range(n + 1)] for j, (k, e) in enumerate(((0.75, 0.0), (1.02, 0.3), (1.0, 0.62), (0.68, 0.92), (0.05, 1.0)))]
    for a, b in zip(rows, rows[1:]):
        for i in range(n): mid = [(a[i][k] + b[i + 1][k]) / 2 for k in range(3)]; m.quad(a[i], a[i + 1], b[i + 1], b[i], leaf, (mid[0], mid[1], (mid[2] - high * 0.4) * 1.2))


def planting():
    for i, x in enumerate((-10.5, -9.2, -7.9, -6.55, -5.2, -3.85)): shrub(f"y.box{i}", x, 7.35 + 0.1 * (i % 2), 0.58 + 0.08 * roll("r", i), 0.95 + 0.25 * roll("h", i))
    for i, y in enumerate((5.6, 4.2, 2.0, 0.6)): shrub(f"y.side{i}", 12.35, y, 0.52 + 0.08 * roll("s", i), 0.9 + 0.3 * roll("t", i))
    for i, (x, y) in enumerate(((-1.6, 9.95), (-0.4, 10.0), (4.4, 10.0), (5.9, 9.95))): shrub(f"y.porch{i}", x, y, 0.55, 0.9 + 0.2 * roll("p", i))


def sign():
    x, y = 5.4, 19.4; z = land(x, y, False); p, m = planted("y.sign", (x, y), z - 0.3, (2.5, 0.22, 1.95)); wood, field, ink = "planks#7b5734@0.35", "paint#5a1c22@0.2", "paint#e6dcc0@0.1"
    for s in (-1, 1): m.box((s * 1.1 - 0.07, -0.07, 0), (s * 1.1 + 0.07, 0.07, 1.85), "paint#efece2@0.35", "z-"); m.lathe([(0.1, 0), (0.0, 0.12)], (s * 1.1, 0, 1.85), "paint#efece2@0.35", 4)
    m.box((-1.03, -0.03, 0.75), (1.03, 0.03, 1.7), field); m.box((-1.05, -0.04, 1.68), (1.05, 0.04, 1.74), "paint#efece2@0.35")
    for o, r in ((0.031, (-1, 0, 0)), (-0.031, (1, 0, 0))):
        for t, zz, h in (("THORNTON HOUSE", 1.42, 0.17), ("TEXAS SLATE UNIVERSITY", 1.2, 0.1), ("COMMUNITY OFFICES", 1.02, 0.1), ("BUILT 1907", 0.86, 0.075)): small(m, t, (0, o, zz), h, ink, r, fit=1.85)
    STREET.lamp(0.2, 17.6, land(0.2, 17.6, False), base=land(0.2, 17.6, False) - 0.4)
    x, y = -0.9, 19.2; z = land(x, y, False); p, m = planted("y.bookbox", (x, y), z - 0.3, (0.55, 0.45, 1.95)); m.box((-0.05, -0.05, 0), (0.05, 0.05, 1.3), wood, "z-"); m.box((-0.26, -0.2, 1.3), (0.26, 0.2, 1.72), "paint#5b7f86@0.3")
    for s in (-1, 1): m.face([(-0.32, 0, 1.95), (0.32, 0, 1.95), (0.32, 0.27 * s, 1.7), (-0.32, 0.27 * s, 1.7)], "seamMetal#aab0ae@0.4", (0, s, 1)); m.face([(-0.32, 0, 1.945), (0.32, 0, 1.945), (0.32, 0.27 * s, 1.695), (-0.32, 0.27 * s, 1.695)], "seamMetal#aab0ae@0.4", (0, -s, -1)); m.face([(s * 0.26, -0.2, 1.72), (s * 0.26, 0.2, 1.72), (s * 0.26, 0, 1.92)], "paint#5b7f86@0.3", (s, 0, 0))
    m.upright([(-0.21, 1.35), (0.21, 1.35), (0.21, 1.68), (-0.21, 1.68)], 0.203, "paint#241d18@0.2")
    for i in range(8): m.upright([(-0.2 + 0.048 * i, 1.35), (-0.158 + 0.048 * i, 1.35), (-0.158 + 0.048 * i, 1.55 + 0.08 * roll("bk", i)), (-0.2 + 0.048 * i, 1.55 + 0.08 * roll("bk", i))], 0.206, pick(("canvas#7a3b2e@0.3", "canvas#39506a@0.3", "canvas#8f8671@0.3", "canvas#3f5a44@0.3"), "bc", i)) if i != 5 else None
    STREET.bench(-7.0, 11.2, land(-7.0, 11.2), 0.0)


def service():
    """Behind the house: cooling units on concrete pads, bins, a rack with a forgotten bicycle, the meters."""
    for i, x in enumerate((-6.7, -5.2)):
        z = land(x, -8.25); p, m = planted(f"y.unit{i}", (x, -8.3), z - 0.25, (0.95, 0.95, 1.2), "metalSheet"); grey, dark = "paint#b9b5a8@0.35", "steel#3a3d3f@0.4"; m.box((-0.52, -0.52, 0), (0.52, 0.52, 0.31), "concrete#aea594@0.5", "z-"); m.box((-0.42, -0.42, 0.31), (0.42, 0.42, 1.1), dark, "z- z+"); [m.box((a - 0.05, b - 0.05, 0.31), (a + 0.05, b + 0.05, 1.12), grey, "z-") for a in (-0.41, 0.41) for b in (-0.41, 0.41)]
        for k in range(8): m.box((-0.44, -0.44, 0.36 + 0.095 * k), (0.44, 0.44, 0.38 + 0.095 * k), grey, "z-")
        m.box((-0.46, -0.46, 1.1), (0.46, 0.46, 1.15), grey, "z-"); m.lathe([(0.36, 1.152), (0.0, 1.154)], (0, 0, 0), dark, 12); [m.beam((0.36 * math.cos(a), 0.36 * math.sin(a), 1.16), (-0.36 * math.cos(a), -0.36 * math.sin(a), 1.16), 0.015, 0.01, grey) for a in (0, 0.79, 1.57, 2.36)]
    for i, (x, c) in enumerate(((7.4, "paint#2f4a63@0.4"), (8.2, "paint#33463c@0.4"))):
        z = land(x, -8.15); p, m = planted(f"y.bin{i}", (x, -8.15), z - 0.05, (0.6, 0.7, 1.15), "metalSheet", 0.1 * i - 0.05); lo, hi = [(-0.24, -0.25), (0.24, -0.25), (0.24, 0.2), (-0.24, 0.2)], [(-0.29, -0.33), (0.29, -0.33), (0.29, 0.28), (-0.29, 0.28)]
        for j in range(4): a, b = j, (j + 1) % 4; m.quad((*lo[a], 0.06), (*lo[b], 0.06), (*hi[b], 1.0), (*hi[a], 1.0), c, (lo[a][0] + lo[b][0], lo[a][1] + lo[b][1], 0))
        m.box((-0.31, -0.35, 1.0), (0.31, 0.32, 1.06), c); m.box((-0.25, 0.32, 0.96), (0.25, 0.37, 1.02), c); [m.tube((s * 0.27, 0.22, 0.12), (s * 0.22, 0.22, 0.12), 0.11, "paint#141414@0.4", 8) for s in (-1, 1)]
    x, y = -0.6, -8.9; z = land(x, y); p, m = planted("y.rack", (x, y), z - 0.2, (1.9, 0.75, 1.15), "railing", kind="rail")
    for i in range(3): u = -0.75 + 0.75 * i; pts = [(u, -0.3, 0), (u, -0.3, 0.95), (u, 0.3, 0.95), (u, 0.3, 0)]; [m.tube(a, b, 0.024, "steel#8f9496@0.4", 6, caps=False) for a, b in zip(pts, pts[1:])]
    red = "paint#7c3b2f@0.6"
    for v in (-0.52, 0.52): c = [(-0.08, v + 0.33 * math.cos(2 * math.pi * k / 12), 0.55 + 0.33 * math.sin(2 * math.pi * k / 12)) for k in range(13)]; [m.beam(a, b, 0.03, 0.03, "paint#1a1a1a@0.5", caps=False) for a, b in zip(c, c[1:])]
    J = {"h": (-0.08, 0.52, 0.55), "b": (-0.08, 0.05, 0.5), "s": (-0.08, 0.16, 1.0), "f": (-0.08, -0.36, 1.05), "w": (-0.08, -0.52, 0.55)}; [m.tube(J[a], J[b], 0.017, red, 5, caps=False) for a, b in ("hb", "hs", "bs", "sf", "bf", "fw")]; m.box((-0.13, 0.08, 1.05), (-0.03, 0.3, 1.09), "paint#1d1c1b@0.4"); m.beam((-0.33, -0.4, 1.14), (0.17, -0.4, 1.14), 0.025, 0.025, IRON)
    f = Facade(KIT, "meter", (X1, Y0), (X0, Y0)); host = next(p for p in KIT.panels if p.name.startswith("b.") and p.kind == "wall" and abs(p.center[0] - 6.6) < p.props["size"][0] / 2); m = f.mesh(host); s = X1 - 6.6; m.box((s - 0.2, 0, G + 0.9), (s + 0.2, 0.13, G + 1.5), "steel#8f9496@0.4", "y-"); m.tube((s, 0.13, G + 1.28), (s, 0.24, G + 1.28), 0.09, "steel#b5babb@0.2", 12); m.tube((s, 0.06, G + 1.5), (s, 0.06, ATTIC - 0.35), 0.025, "steel#8f9496@0.4", 6)


def pipes():
    """Downpipes from the gutters, with a bend under the eaves and a shoe at the foot."""
    for wallname, f, places in (("f", Facade(KIT, "pf", (X0, Y1), (XP, Y1)), (0.22,)), ("b", Facade(KIT, "pb", (X1, Y0), (X0, Y0)), (0.25, X1 - X0 - 0.25, X1 - 0.75)), ("r", Facade(KIT, "pr", (XB, Y2), (X2, Y2)), (3.05,))):
        for s in places:
            x, y = f.point(s)[:2]; s_ = 0.0; host = None
            for p in [p for p in KIT.panels if p.name.startswith(wallname + ".") and p.kind == "wall" and p.name.count(".") == 1]:
                w = p.props["size"][0]
                if s_ <= s <= s_ + w: host = p
                s_ += w
            m = f.mesh(host); foot = land(x, y + (0.2 if wallname != "b" else -0.2)) + 0.1; top = (CEIL if wallname == "r" else ATTIC) - 0.42; c = "paint#dcd8cc@0.4"; m.tube((s, 0.07, foot), (s, 0.07, top), 0.04, c, 6, caps=False); m.tube((s, 0.07, top), (s, 0.5, top + 0.24), 0.04, c, 6, caps=False); m.tube((s, 0.07, foot), (s, 0.24, foot - 0.05), 0.04, c, 6)


def everything():
    planting(); sign(); service(); pipes()
    KIT.info["clear"] = [[list(p) for p in ring] for ring in (box(X0 - 2.2, Y0 - 2.6, X2 + 2.0, YP + 1.6), box(0.4, 8.0, 3.8, 20.5), [GA(u, v) for u, v in ((-2.2, -2.0), (GW + 0.9, -2.0), (GW + 0.9, GL + 0.9), (-2.2, GL + 0.9))])]
