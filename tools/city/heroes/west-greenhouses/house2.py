"""House 2, c23273: one long span toward the lower yard, the teaching lab with its red roof at the street end."""
from glass import *

LABWALL = House(KIT, METALWALL, TRIM, "drywall#d8d6cb@0.25", TRIM, "paint#4d6a5a@0.25")
V0, V1, U0, U1 = LAB; VP = 5.0           # the wall between the lab (west) and the pump room (east)
LANE = 6.5                               # the middle lane


def everything():
    z = F2
    for i in range(6): q = [H2(L2 * i / 6 + (0.1 if i == 0 else 0), 0.1), H2(L2 * (i + 1) / 6, 0.1), H2(L2 * (i + 1) / 6, W2 - 0.1), H2(L2 * i / 6 + (0.1 if i == 0 else 0), W2 - 0.1)]; sheet(f"b.floor{i}", q, z, SLAB, 0)
    f = lambda a, b: Facade(KIT, "b", H2(*a), H2(*b))
    wall(f((L2, 0), (0, 0)), "b.s", z, E2, doors=[(L2 - 20.4, 1.4, 2.3, 1)]); wall(f((0, W2), (L2, W2)), "b.n", z, E2, doors=[(5.57, 1.5, 2.3, 1), (24.1, 1.5, 2.3, -1)])
    wall(f((0, 0), (0, W2)), "b.w", z, E2, R2, doors=[(LANE, 2.0, 2.5, 1)])
    wall(f((L2 / 2, 0.2), (L2 / 2, W2 - 0.2)), "b.x", z, E2, R2 - 0.12, doors=[(LANE - 0.2, 1.8, 2.4, 1)], thick=0.12, low=z - 0.3, bars=0)
    global POSTS
    POSTS = posts = frames(H2, "b", L2, W2, z, E2, R2, 8); roof(H2, "b.r", L2, W2, E2, R2, 8, posts, rows=3, wash=0.6)
    lab()


def sheet(name, ring, z, over, storey, thick=0.3, under=None, inside=True, build="slab", kind="floor", **more):
    """A level floor under a turned house: one panel in the ring's own directions."""
    (ax, ay), (bx, by), (cx, cy), _ = ring; c = ((ax + cx) / 2, (ay + cy) / 2); yaw = math.atan2(by - ay, bx - ax); w, d = math.dist(ring[0], ring[1]), math.dist(ring[1], ring[2])
    p = KIT.panel(name, kind, build, (*c, z - thick / 2), yaw, 0.0, (w, d, thick), storey, **more); m = p.mesh((*c, z), inside); q = [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]
    m.face([(x, y, 0) for x, y in q], over, (0, 0, 1))
    if under: m.face([(x, y, -thick) for x, y in q], under, (0, 0, -1))
    return p


def lab():
    """Two rooms under a red roof: benches and microscopes to the west, pumps and nutrient tanks to the east."""
    z = F2; w = LABWALL; n = 3
    for i in range(n): a, b = V0 + 0.09 + (V1 - V0 - 0.18) * i / n, V0 + 0.09 + (V1 - V0 - 0.18) * (i + 1) / n; sheet(f"c.floor{i}", [H2(U0, a), H2(U1 - 0.09, a), H2(U1 - 0.09, b), H2(U0, b)], z, "tileFloor#b9b4a4@0.35", 0)
    P = lambda u, v: H2(u, v); slope = (R2 - E2) / (W2 / 2); mid = W2 / 2; ea, eb = R2 - slope * (mid - V0), R2 - slope * (V1 - mid); room = lambda s: "drywall#d8d6cb@0.25"
    base = dict(foot=z - 0.25, build="metalSheet"); LL = U1 - U0
    foundation(P, z)
    w.run(Facade(KIT, "c.s", P(U1, V0), P(U0, V0)), "c.s", z, ea, 1, [sash(3.6, 1.4, 1.1, 1.3, pairs=2)], **base)
    w.run(Facade(KIT, "c.n", P(U0, V1), P(U1, V1)), "c.n", z, eb, 1, [leaf(1.6, 1.3, 2.2, glazed=0.5, inset="paint#3f5a4c@0.3"), sash(4.9, 2.2, 1.3, 1.05, pairs=2)], **base)
    f = Facade(KIT, "c.e", P(U1, V1), P(U1, V0)); LV = V1 - V0; top = min(ea, eb)
    w.run(f, "c.e", z, top, 1, [sash(2.2, 2.2, 1.35, 1.0, pairs=2), leaf(5.9, 1.5, 2.25, leaves=2, glazed=0.55, inset="paint#3f5a4c@0.3"), sash(8.9, 1.6, 1.35, 1.0, pairs=2), leaf(12.6, 1.2, 2.2, inset="paint#3f5a4c@0.3")], **base)
    g = Facade(KIT, "c.w", P(U0, V0), P(U0, V1)); d = 0.8
    for tag, a, b in (("c.wa", V0, 0.0), ("c.wb", W2, V1)): w.run(Facade(KIT, tag, P(U0, a), P(U0, b)), tag, z, top, 1, [], **base)
    w.run(Facade(KIT, "c.wm", P(U0, 0.0), P(U0, W2)), "c.wm", z, top, 1, [gap_(LANE, 1.7, 2.4), sash(10.2, 2.4, 1.3, 1.0, pairs=2, bare=True)], build="metalSheet", skin="drywall#cfd3cb@0.3")
    for ff, tag, a in ((f, "c.ge", V1), (g, "c.gw", V0)):  # the two gables above the walls
        peak = abs(a - mid); pts = [(0, top), (LV, top), (LV, eb if ff is g else ea), (peak, R2 - 0.1), (0, ea if ff is g else eb)]; pts = [(s, max(t - 0.1, top) if 0 < i else t) for i, (s, t) in enumerate(pts)]
        for k, ring in enumerate(([(0, top), (peak, top), (peak, R2 - 0.1), (0, max(top, pts[4][1]))], [(peak, top), (LV, top), (LV, max(top, pts[2][1])), (peak, R2 - 0.1)])):
            s0, s1, t0, t1 = min(p[0] for p in ring), max(p[0] for p in ring), top, R2 - 0.1; ring = [p for i, p in enumerate(ring) if p != ring[i - 1]]
            p = ff.panel(f"{tag}{k}", s0, s1, t0, t1, "metalSheet", 0.14, 2, outline=[round(v, 4) for q in ring for v in (q[0] - (s0 + s1) / 2, q[1] - (t0 + t1) / 2)]); ff.mesh(p).upright(ring, 0, METALWALL); ff.mesh(p, True).upright(ring, -0.14, "drywall#d8d6cb@0.3", -1); ff.mesh(p, True).box((s0, -0.2, top - 0.05), (s1, -0.12, top + 0.04), TRIM)
    o = 0.45; A = lambda u, v, zz: (*P(u, v), zz); lo = lambda v: R2 + 0.1 - slope * abs(v - mid)
    for tag, v in (("c.ra", V0 - o), ("c.rb", V1 + o)): KIT.slope(tag, [A(U0 - 0.05, mid, lo(mid)), A(U1 + o, mid, lo(mid)), A(U1 + o, v, lo(v)), A(U0 - 0.05, v, lo(v))], "trussMetal", 3, REDROOF, step=(3.9, 3.8), thickness=0.14, back="paint#d9d6ca@0.3")
    f = Facade(KIT, "c.p", P(U0, VP), P(U1 - 0.09, VP)); w.run(f, "c.p", z, 3.3, 1, [leaf(3.6, 1.1, 2.15, colour="paint#6c7a72@0.25", inset="paint#5f6c65@0.25")], build="drywall", thick=0.12, skin="drywall#d8d6cb@0.3")


def gap_(at, w, h): return dict(at=at, w=w, h=h, sill=0.0, kind="gap")


def foundation(P, z):
    ring = [P(U1, V0), P(U0, V0), P(U0, 0.0)], [P(U0, W2), P(U0, V1), P(U1, V1), P(U1, V0)]
    for j, pts in enumerate(ring):
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            f = Facade(KIT, "c.b", a, b)
            for k, (s0, s1) in enumerate(spread(0, f.length, 4.0)): p = f.panel(f"c.base{j}{i}{k}", s0, s1, LOW - 0.4, z - 0.02, "concrete", 0.2, 0, out=0.03); f.mesh(p).box((s0, -0.17, LOW - 0.4), (s1, 0.03, z - 0.02), BLOCK, "z-")
