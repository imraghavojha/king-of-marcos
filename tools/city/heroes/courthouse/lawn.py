# The grounds and what the army has done with them. Runs inside model.py.
TREES = [(27.6, -33.2), (5.7, -38.1), (43.8, -25.4), (41.2, -15.9), (26.6, -11.8), (-17.1, -27.8), (-30.1, -27.0), (30.1, -22.4), (45.7, 1.6), (-41.6, -22.3), (-31.2, -13.7), (-41.0, -32.5), (-9.6, 17.6), (-43.6, 13.3), (33.2, 6.4), (-42.0, -4.1), (24.5, 22.8), (-28.3, 21.3), (37.8, 16.9), (-22.1, 15.3), (33.7, -4.7)]


def free(x, y, r=1.6):
    for a, b in TREES:
        assert math.hypot(x - a, y - b) > r, f"{x},{y} stands on the tree at {a},{b}"
    return x, y


import props as P_  # noqa: E402
BLACKIRON = "paint#1f2b28"
for i, (x, y) in enumerate(((-3.4, -23.0), (3.0, -33.6), (-3.6, -40.0), (-30, -9.6), (29.6, -8.8), (17.2, -4.6), (-18.6, -4.6), (4.9, 17.6), (22.0, 9.0), (-25.0, 8.0), (-34, -36.4), (36.4, -36.4), (36.0, 24.8), (-35.4, 27.0))):
    o = g.stand("lamppost", F.lamp_post, *free(x, y), 0, (.3, .3, 3.5), "steelColumn", "column", h=3.5)
    g.lamp(x, y, g.ground(x, y) + 3.52, "acorn", "#ffe9c8", 1500, 16, .19, "street", o)
for x, y, t in ((2.0, -36.8, pi / 2), (-2.9, -34.0, -pi / 2), (-2.9, -37.4, -pi / 2), (-14.0, -15.6, pi), (12.8, -15.2, pi), (-22.0, -5.0, 0), (21.6, -5.0, 0), (-14.4, 19.4, pi), (12.4, 18.6, pi), (19.0, 12.4, .8)):
    g.stand("bench", F.bench, *free(x, y), t, (1.8, .55, .95))
for x, y, t, w in ((-13.2, -12.75, 0, 4.6), (12.4, -12.75, 0, 4.6), (-7.8, -14.4, 0, 2.8), (7.3, -14.4, 0, 2.8), (17.0, 3.0, pi / 2, 4.0), (17.0, -9.0, pi / 2, 4.0), (6.6, 15.7, 0, 3.0), (-7.4, 15.7, 0, 3.0)):
    g.stand("bed", P_.bed, x, y, t, (w, .8, .4), "limestone", w=w, d=.8, h=.3, wall="ledgestone#b7ad98", cap="ledgestone#c3baa6")
for x, y in ((9.2, -27.5), (13.3, -27.1), (11.2, -30.4)):
    g.stand("flagpole", lambda m: m.lathe((0, 0, 0), [(.9, 0), (.9, .07), (.12, .08), (.1, .3), (.055, .34), (.04, 8.8), (.09, 8.86), (0, 9.0)], "steel#b9bab6", 10), x, y, 0, (.3, .3, 8.8), "steelColumn", "column")


def rider(m):
    """The ranger on horseback, bronze on a stone block."""
    B = "seamMetal#4d4032@0.3"; S = "granite#8f877b"
    m.box((-1.1, -.75, 0), (1.1, .75, 1.35), S).box((-1.25, -.9, 0), (1.25, .9, .3), S).box((-1.18, -.82, 1.35), (1.18, .82, 1.47), S)
    m.box((-.55, -.77, .55), (.55, -.75, 1.0), "steel#8a6c35")
    z = 1.47
    ell = lambda c, r, n=9: m.lathe((c[0], c[1], c[2]), [(max(.001, r[0] * math.cos(t)), r[1] * math.sin(t)) for t in (-1.5, -1.0, -.5, 0, .5, 1.0, 1.5)], B, n, squash=r[2])
    tube = lambda p, rs: m.grid([[(q[0], q[1] + r * math.cos(TAU * k / 8), q[2] + r * math.sin(TAU * k / 8)) for k in range(8)] for q, r in zip(p, rs)], B)
    tube([(-.78, 0, z + 1.25), (-.7, 0, z + 1.25), (-.35, 0, z + 1.2), (.1, 0, z + 1.18), (.5, 0, z + 1.25), (.78, 0, z + 1.32), (.86, 0, z + 1.34)], [.04, .2, .3, .29, .3, .2, .03])
    m.tube([(.6, 0, z + 1.4), (.92, 0, z + 1.75), (1.08, 0, z + 1.98)], .15, B, 7).tube([(1.0, 0, z + 2.05), (1.2, 0, z + 1.95), (1.42, 0, z + 1.75)], .09, B, 6)
    for x, k in ((.62, .16), (.5, -.16)):
        m.tube([(x, k, z + 1.15), (x + .06, k, z + .6), (x, k, z + .05)], .065, B, 6)
    for x, k in ((-.62, .17), (-.5, -.17)):
        m.tube([(x, k, z + 1.2), (x - .13, k, z + .62), (x - .05, k, z + .05)], .075, B, 6)
    m.tube([(-.76, 0, z + 1.35), (-1.0, 0, z + 1.1), (-1.02, 0, z + .55)], .06, B, 5)
    ell((0, 0, z + 1.95), (.2, .36, .75)); ell((.02, 0, z + 2.45), (.11, .14, .95)); m.lathe((.02, 0, z + 2.53), [(.27, 0), (.24, .03), (.13, .04), (.11, .16), (0, .17)], B, 12)
    for s in (-1, 1):
        m.tube([(.02, s * .2, z + 1.65), (.32, s * .34, z + 1.35), (.24, s * .34, z + .85), (.38, s * .34, z + .8)], .085, B, 6).tube([(0, s * .2, z + 2.18), (.18, s * .28, z + 1.88), (.42, s * .1, z + 1.8)], .06, B, 6)


o = g.stand("ranger", rider, *free(18.6, 16.6), -2.2, (2.4, 1.6, 2.9), "limestone", "column"); g.place("Ranger statue", 18.6, 14.0, g.ground(18.6, 14.0))
g.stand("marker", lambda m: m.box((-.45, -.14, 0), (.45, .14, 1.25), "granite#7f4e43").box((-.55, -.25, 0), (.55, .25, .16), "granite#7f4e43"), -15.4, 18.4, 0, (.9, .3, 1.25), "limestone")
# Roof line and paths in warm bulbs, as the county hangs them at Christmas.
g.power = "string"
edge = 14.32
for a, b in (((X0 - .75, PY - 1.35, edge), (AX, PY - 1.35, 16.75)), ((AX, PY - 1.35, 16.75), (X1 + .75, PY - 1.35, edge)), ((-16.9, -12.6, edge), (-10.2, -12.6, edge)), ((9.7, -12.6, edge), (16.6, -12.6, edge)),
             ((16.7, -12.5, edge), (16.7, 6.4, edge)), ((-17.0, -12.5, edge), (-17.0, 6.4, edge)), ((-10.7, 15.55, edge), (-6.0, 15.55, edge)), ((5.4, 15.55, edge), (10.2, 15.55, edge)), ((-5.8, 16.6, edge), (AX, 16.6, 16.25)), ((AX, 16.6, 16.25), (5.0, 16.6, edge))):
    g.string(a, b, 0)
posts = [(-3.4, -23.0), (3.0, -33.6), (-3.6, -40.0)]
for a, b in zip(posts, posts[1:]):
    g.string((*a, g.ground(*a) + 3.35), (*b, g.ground(*b) + 3.35), .5)
for a, b in (((-3.4, -23.0), (-18.6, -4.6)), ((3.0, -33.6), (17.2, -4.6))):
    g.string((*a, g.ground(*a) + 3.35), (*b, g.ground(*b) + 3.35), 1.0)
for x in (AX - 4.75, AX + 4.75):
    g.lamp(x, PY - 1.3, F0 + .25, "none", "#ffcf9a", 900, 12, .05, "street")

# ================================================================ the trial
CLOTH, GOLD, PALE = "canvas#6d1f1e@0.2", "canvas#b8924a@0.15", "canvas#d9cda9@0.2"
TIMBER = "planks#8a6b48"


def device(m, w, z0, z1, y=.012):
    """Our host's sign: a tower with a flame, cut from pale cloth. Belongs to nobody real."""
    c, h = (z0 + z1) / 2, min((z1 - z0) * .4, w * .9)
    for o, col in (([(-.2, -.5), (.2, -.5), (.15, .1), (-.15, .1)], PALE), ([(-.24, .1), (.24, .1), (.24, .24), (.1, .24), (.1, .17), (-.1, .17), (-.1, .24), (-.24, .24)], PALE), ([(0, .27), (.1, .38), (.05, .52), (0, .62), (-.06, .5), (-.1, .38)], GOLD)):
        m.extrude([(x * h, c + z * h) for x, z in o], y, y + .006, col, back=False)


def banner(name, x, y, top, long, w, turn, holds):
    m = M(); n = 8
    for i in range(n):
        a, b = top - long * i / n, top - long * (i + 1) / n; f = lambda q: .07 * math.sin((top - q) * 1.9 + x)
        q = [(-w / 2, f(a), a - top + long / 2), (w / 2, f(a), a - top + long / 2), (w / 2, f(b), b - top + long / 2), (-w / 2, f(b), b - top + long / 2)]
        m.poly(q, CLOTH).poly(q[::-1], CLOTH)
        for s in (-1, 1):
            e = [(s * w * .44, f(a) + .008, a - top + long / 2), (s * w * .38, f(a) + .008, a - top + long / 2), (s * w * .38, f(b) + .008, b - top + long / 2), (s * w * .44, f(b) + .008, b - top + long / 2)]
            m.poly(e if s > 0 else e[::-1], GOLD)
    m.tube([(-w / 2 - .12, .02, long / 2), (w / 2 + .12, .02, long / 2)], .03, TIMBER, 6)
    device(m, w * 1.05, long * .12, long * .42, .1)
    m.poly([(-w / 2, .02, -long / 2), (w / 2, .02, -long / 2), (0, .02, -long / 2 - w * .4)], CLOTH).poly([(0, .02, -long / 2 - w * .4), (w / 2, .02, -long / 2), (-w / 2, .02, -long / 2)], CLOTH)
    return g.add(m, name, loc=(x, y, top - long / 2), rot=(0, 0, turn), panel="rail", build="drywall", storey=2, size=[w, long, .06], supports=holds, health=30)


g.set = "banners"
for i, x in enumerate((AX - 4.75, AX - 1.62, AX + 1.62, AX + 4.75)):
    banner(f"banner{i}", x, PY - .72, 11.0, 6.2, 1.05, pi, shafts[i][2].name)
for i, x in enumerate((AX - 3.95, AX + 3.95)):
    banner(f"bannerN{i}", x, 15.95, 10.6, 5.6, 1.7, 0, f"nshaft{0 if i == 0 else 3}_2")

g.set = "trial"


def platform(name, x0, y0, x1, y1, z, mat=TIMBER):
    """Boards on trestles; solid enough underneath to hide behind."""
    n = max(1, round((x1 - x0) / 2.4))
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        lo = min(.7, *(g.ground(x, y) for x in (a, b) for y in (y0, y1))); m = M(); w, d, t = (b - a) / 2, (y1 - y0) / 2, (z - lo + .25) / 2
        k = round((y1 - y0) / .22)
        for j in range(k):
            p, q = -d + 2 * d * j / k, -d + 2 * d * (j + 1) / k; m.box((-w, p + .006, t - .05), (w, q - .006, t), mat)
        for x in (-w + .06, w - .06):
            for y in (-d + .06, d - .06):
                m.box((x - .06, y - .06, -t), (x + .06, y + .06, t - .05), mat, "zZ")
        for y in (-d, d):
            m.box((-w, y - .03, t - .26), (w, y + .03, t - .05), mat); m.tube([(-w, y, -t + .3), (w, y, t - .2)], .035, mat, 4)
        g.flat_at(a, y0, b, y1, z, g.add(m, f"{name}{i}", loc=((a + b) / 2, (y0 + y1) / 2, z - t), panel="floor", build="woodFloor", storey=0, size=[b - a, y1 - y0, 2 * t]))


# The court sits before the north door, where the roofs of the north side look down on it. Mission 10 places its judge at
# (-2.0, 21.5) and its witness at (-4.5, 24.9); both stand on this low stage.
CX0, CX1, CY0, CY1 = -7.2, 3.4, 19.0, 26.1
SZ = max(g.ground(x, y) for x in (CX0, -2, CX1) for y in (CY0, 22, CY1)) + .06
platform("scaffold", CX0, CY0, CX1, CY1, SZ)
g.floor("scaffoldEdgeE", CX1, CY0, CX1 + .7, CY1, SZ - .28, "woodFloor", TIMBER, TIMBER, SZ - .28 - .45, 0)
g.floor("scaffoldEdgeS", CX0, CY0 - .7, CX1, CY0, SZ - .24, "woodFloor", TIMBER, TIMBER, SZ - .24 - .45, 0)


def fence(name, a, b, z, h=1.1):
    m = M(); L = math.hypot(b[0] - a[0], b[1] - a[1]) / 2
    for q in (-.2, .1, .45):
        m.box((-L, -.03, q), (L, .03, q + .09), TIMBER)
    for x in (-L, 0, L):
        m.box((x - .05, -.05, -h / 2), (x + .05, .05, h / 2 + .05), TIMBER)
    return g.add(m, name, loc=((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + h / 2), rot=(0, 0, math.atan2(b[1] - a[1], b[0] - a[0])), panel="rail", build="woodPost", storey=0, size=[2 * L, h, .1], supports=g.under((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z).name)


# The dock: rails on the street side and at both ends, open towards the judge.
fence("dockN", (-6.2, 26.0), (-2.8, 26.0), SZ); fence("dockW", (-6.2, 23.8), (-6.2, 26.0), SZ); fence("dockE", (-2.8, 26.0), (-2.8, 24.6), SZ)
g.put("lectern", lambda m: m.box((-.3, -.22, 0), (.3, .22, 1.05), F.DARK).poly([(-.36, -.28, 1.05), (.36, -.28, 1.05), (.36, .28, 1.22), (-.36, .28, 1.22)], F.DARK), 1.6, 22.4, SZ, pi / 2, (.6, .45, 1.1), 0, inside=False)
for x in (-5.4, -3.9):
    g.put("clerkseat", F.sofa if x < -5 else F.chair, x, 20.2, SZ, 0, inside=False, **({"w": .95, "mat": "paint#7a2320"} if x < -5 else {}))
g.put("ledgers", F.crate, 2.4, 20.4, SZ, .3, (.6, .45, .4), 0, inside=False); g.put("ledgers2", lambda m: F.goods(m, "books", .6, -.2, .1, .4, .3), 2.4, 20.4, SZ, .3, inside=False)
posts_ = [(-6.9, 4.6), (-3.1, 4.6), (1.5, 4.6), (3.1, 4.6)]
for i, (x, h) in enumerate(posts_):
    m = M(); m.box((-.09, -.09, -h / 2), (.09, .09, h / 2), TIMBER)
    g.add(m, f"post{i}", loc=(x, 19.2, SZ + h / 2), panel="column", build="woodPost", storey=0, size=[.2, h, .2], supports=g.under(x, 19.3, SZ).name)
for i, (a, b) in enumerate(((0, 1), (2, 3))):               # two hung frames leave the courthouse door open between them
    x0, x1 = posts_[a][0], posts_[b][0]; m = M(); m.box((-(x1 - x0) / 2 - .3, -.07, -.09), ((x1 - x0) / 2 + .3, .07, .09), TIMBER)
    g.add(m, f"beam{i}", loc=((x0 + x1) / 2, 19.2, SZ + 4.55), panel="rail", build="woodPost", storey=1, size=[x1 - x0 + .6, .18, .14], supports=f"post{a},post{b}")
    for k in range(3 if i == 0 else 1):
        n = 3 if i == 0 else 1; banner(f"courtBanner{i}{k}", x0 + (x1 - x0) * (k + .5) / n, 19.34, SZ + 4.4, 2.0, .95, 0, f"post{a},post{b}")
g.set = "awning"                                             # hangs over the dock; mission 10 drops it on the guards
for i, (x, y) in enumerate(((-6.9, 22.9), (.2, 22.9), (-6.9, 26.4), (.2, 26.4))):
    h = SZ + (3.7 if y < 24 else 3.2) - g.ground(x, y); g.stand("awningpole", lambda m, h: m.tube([(0, 0, 0), (0, 0, h)], .055, TIMBER, 7), x, y, 0, (.14, .14, h), "woodPost", "column", h=h)
pole = [n for n in g.objects if n.startswith("awningpole")][-4:]
for i in range(4):
    a, b = -7.1 + 7.5 * i / 4, -7.1 + 7.5 * (i + 1) / 4; ys = [22.6, 23.9, 25.2, 26.7]; zs = [SZ + 3.78, SZ + 3.44, SZ + 3.24, SZ + 3.14]; m = M()
    for k in range(2):
        p, q = a + (b - a) * k / 2, a + (b - a) * (k + 1) / 2; c = CLOTH if k else PALE
        rows = [[(p, y, z), (q, y, z)] for y, z in zip(ys, zs)] + [[(p, 26.72, zs[-1] - .3), (q, 26.72, zs[-1] - .3)]]
        for r0_, r1_ in zip(rows, rows[1:]):
            f = [r0_[0], r0_[1], r1_[1], r1_[0]]; m.poly(f, c).poly(f[::-1], c)
    g.slope(f"awning{i}", [(a, 22.6, zs[0]), (b, 22.6, zs[0]), (b, 26.7, zs[-1]), (a, 26.7, zs[-1])], "drywall", mesh=m, storey=1, thickness=.06, supports=",".join(pole), health=40)
g.set = "trial"
# Tiers of looted chairs either side of the walk, facing the scaffold.
SEATS = [lambda m: F.chair(m), lambda m: F.chair(m, F.DARK, "paint#7a2a26"), lambda m: F.stool(m, .5), lambda m: F.chair(m, F.STEEL, "paint#2f4a5f"), lambda m: F.chair(m, "paint#d9d2c0"), lambda m: F.sofa(m, .95, "canvas#56624a")]
for s, xs in ((-1, -9.3), (1, 5.4)):
    base = max(g.ground(xs + s * 2, y) for y in (20.8, 23, 25.8)) + .1
    for r in range(4):
        x0, x1 = sorted((xs + s * 1.0 * r, xs + s * 1.0 * (r + 1)))
        for part_, (y0, y1) in enumerate(((20.6, 23.3), (23.3, 26.0))):
            platform(f"tier{s}{r}{part_}", x0, y0, x1, y1, base + .34 * r)
            for i in range(4):
                if F.rng.random() < .12:
                    continue
                g.put("seat", SEATS[F.rng.randrange(6)], (x0 + x1) / 2, y0 + .4 + (y1 - y0 - .8) * i / 3, base + .34 * r, s * pi / 2 + F.rng.uniform(-.2, .2), inside=False)
g.set = "braziers"
FIRES = [(-3.6, -21.6), (2.8, -21.6), (-6.6, -23.6), (5.8, -23.6), (-7.9, 19.6), (4.6, 20.0), (24.0, -2.0), (-24.4, -2.2), (52.5, 30.5), (-52.0, 31.0), (51.5, -47.5), (-50.8, -46.5)]
for i, (x, y) in enumerate(FIRES):
    o = g.stand("brazier", F.brazier, x, y, 0, (.6, .6, .95), "metalSheet"); g.lamp(x, y, g.ground(x, y) + 1.12, "flame", "#ff9a4a", 260, 11, .24, "fire", o)
g.set = "market"
for i, (x, y, t, load) in enumerate(((-24.0, 2.2, pi, ("jars", "bottles", "boxes")), (-29.5, 1.6, pi, ("cloth", "cloth", "shoes")), (-27.0, -6.8, 0, ("books", "boxes", "jars")), (21.6, 2.4, pi, ("boxes", "bottles", "cloth")), (27.2, 2.2, pi, ("shoes", "minis", "boxes")), (22.0, -9.4, 0, ("jars", "books", "jars")), (12.6, 24.2, pi, ("bottles", "jars", "boxes")), (-16.0, 23.8, pi, ("cloth", "boxes", "shoes")))):
    free(x, y, 2.0)
    g.stand("stall", F.stall, x, y, t, (2.6, .9, .85), cloth=("canvas#7d2b28", "canvas#3c5470", "canvas#5d6b3e", "canvas#8a6a35")[i % 4], load=load)
    g.place(f"Market stall {i + 1}", x, y + (1.9 if abs(t) < 1 else -1.9), g.ground(x, y))
for x, y, k in ((-26.4, 3.4, 0), (-22.0, 3.6, 1), (24.2, 3.8, 0), (29.4, 3.6, 2), (19.6, -10.8, 1), (15.0, 25.0, 0), (-18.6, 25.0, 2), (-29.4, -7.0, 1)):
    g.stand("load", (F.barrel, F.crate, F.sack)[k], x, y, .4, (.6, .6, .8 if k == 0 else .4), "woodPost")
    g.stand("load", F.crate, x + .75, y + .1, .2, (.6, .45, .4), "woodPost")
# A handcart of televisions and a horse trough.
g.stand("cart", lambda m: [m.box((-1.1, -.55, .55), (1.1, .55, .62), TIMBER), m.box((-1.1, -.55, .62), (1.1, -.5, 1.0), TIMBER), m.box((-1.1, .5, .62), (1.1, .55, 1.0), TIMBER),
                           [m.extrude([(x + .42 * math.cos(TAU * i / 14), .42 + .42 * math.sin(TAU * i / 14)) for i in range(14)], y, y + .06, F.DARK) for x in (-.4,) for y in (-.64, .58)], m.tube([(1.1, -.4, .6), (2.1, -.35, .75)], .035, TIMBER, 5), m.tube([(1.1, .4, .6), (2.1, .35, .75)], .035, TIMBER, 5),
                           [F.monitor(m, -.7 + .5 * i, .1, .62) for i in range(3)]], -20.4, -9.4, .5, (2.2, 1.1, 1.0), "woodPost")
g.set = "barricades"
# Lines of stakes across the four street corners, each with a gap wide enough for a cart.
for corner, pts in (("north-west", [(-52, 31.6), (-52, 34.4), (-52, 39.6), (-52, 42.4), (-52, 45.2)]), ("north-east", [(51.6, 32.4), (51.6, 35.2), (51.6, 40.4), (51.6, 43.2), (51.6, 46.0)]),
                    ("south-west", [(-49.0, -48.4), (-49.0, -51.2), (-49.0, -56.4)]), ("south-east", [(50.4, -48.4), (50.4, -51.2), (50.4, -56.4)])):
    s = 1 if pts[0][0] > 0 else -1
    for x, y in pts:
        g.stand("hurdle", F.hurdle, x + s * F.rng.uniform(-.2, .5), y, -s * pi / 2, (2.4, .5, 1.05), "woodPost")
    gy = (pts[1][1] + pts[2][1]) / 2; g.place(f"Barricade gap {corner}", pts[0][0], gy, g.ground(pts[0][0], gy))
    g.stand("spears", F.spears, pts[0][0] - s * 2.4, pts[0][1] + 1.0, pi / 2, (1.4, .6, .9), "woodPost")
g.set = None
P("Judge", -2.0, 21.5, SZ, "spot"); P("Dock", -4.5, 24.9, SZ, "spot"); P("Reader", .6, 22.4, SZ, "spot"); P("Awning, middle", -3.4, 24.6, SZ + 3.4, "mark"); P("Foot of the south steps", AX, -21.4, g.ground(AX, -21.4), "spot")
P("Seats west", -8.4, 23.0, g.ground(-8.4, 23.0)); P("Seats east", 4.7, 23.0, g.ground(4.7, 23.0)); P("North walk", -.3, 28.4, g.ground(-.3, 28.4)); P("South walk", AX, -38.6, g.ground(AX, -38.6)); P("East lawn", 24.6, -2.9, g.ground(24.6, -2.9)); P("West lawn", -25.0, -2.9, g.ground(-25, -2.9))
R_("street to the dock and in at the north door", (-.3, 30.0, g.ground(-.3, 30.0)), (-.3, 27.0, g.ground(-.3, 27.0)), (-.6, 24.0, SZ), (-4.4, 23.4, SZ), (-1.0, 21.0, SZ), (-1.0, 18.0, g.ground(-1.0, 18.0)), (AX, 15.4, F0), (AX, 12.8, F0), (-.1, 6.0, F0))
