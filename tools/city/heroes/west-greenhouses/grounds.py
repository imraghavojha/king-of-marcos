"""The yard between the houses: the survey's paths, gravel, what stands about in it. The land further out is step 8."""
from glass import *
from hill import small
import growing


def skin(name, ring, material, lift=0.03):
    """A cover on the ground, hung on a small block far below it, so that nothing can shoot it away. Never a `floor`: the simulation forgets the ground above one."""
    x, y = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring); p = KIT.panel(name, "column", "concrete", (x, y, LOW - 0.6), 0.0, 0.0, (0.6, 0.2, 0.6), 0); return lay(land, ring, material, p.mesh((0, 0, 0)), lift)


PATH = "concreteWorn#b9b09d@0.5"


def paths():
    """Along the yard side of House 1 with a spur to every door, on to House 2; round the head house to the street."""
    ribbon = lambda a, b, w: (lambda n: [(a[0] + n[0], a[1] + n[1]), (a[0] - n[0], a[1] - n[1]), (b[0] - n[0], b[1] - n[1]), (b[0] + n[0], b[1] + n[1])])((lambda d, l: (-d[1] / l * w / 2, d[0] / l * w / 2))((b[0] - a[0], b[1] - a[1]), math.dist(a, b)))
    skin("y.gravel0", [(-18.3, -17.2), (15.6, -17.2), (16.6, -7.0), (-18.3, -7.0)], GRAVEL, 0.025); skin("y.gravel1", [(-23.0, -17.2), (-18.3, -17.2), (-18.3, -6.2), (-23.0, -6.2)], GRAVEL, 0.025)
    skin("y.path0", [(-18.2, -7.0), (16.6, -7.0), (16.75, -5.6), (-18.2, -5.6)], PATH, 0.035)
    for i, u in enumerate(DOORS1): x = H1.x + u; skin(f"y.spur{i}", [(x - 0.8, -5.6), (x + 0.8, -5.6), (x + 0.8, -4.95), (x - 0.8, -4.95)], PATH, 0.035)
    skin("y.link", [(-18.25, -5.6), (-14.8, -5.6), (-14.8, 4.6), (-18.25, 4.6)], PATH, 0.035)
    skin("y.link2", [(14.8, -5.6), (17.0, -5.6), (18.05, 6.6), (14.8, 6.6)], PATH, 0.035); skin("y.front", ribbon((-20.2, 6.2), (-20.2, 18.6), 1.6), PATH, 0.035); a, b = H2(37.1, 8.3), H2(43.6, 8.3); skin("y.labway", ribbon(a, b, 1.8), PATH, 0.035); a, b = H2(-0.1, LANE_V), H2(-4.6, LANE_V); skin("y.southway", ribbon(a, b, 2.2), PATH, 0.035)
    # Steps where a floor lies more than one step above the ground outside.
    for i, (F, u, v, w, d, f) in enumerate(((H2, 37.45, 8.35, 1.9, 0.7, F2), (H2, 37.4, 1.65, 1.6, 0.6, F2), (H2, -0.55, LANE_V, 2.4, 0.9, F2), (H2, 20.4, -0.5, 1.8, 0.8, F2), (H2, 31.3, 14.7, 1.7, 0.7, F2), (H2, 5.57, 13.45, 1.8, 0.8, F2), (H2, 24.1, 13.45, 1.8, 0.8, F2), (HEAD, 11.5, 12.5, 1.8, 0.7, FH))):
        x, y = F(u, v); g = min(land(*F(u + a, v + b)) for a in (-d / 2, d / 2) for b in (-w / 2, w / 2)) if F is H2 and i not in (3, 4, 5, 6) else min(land(*F(u + a, v + b)) for a in (-w / 2, w / 2) for b in (-d / 2, d / 2)); along = F is H2 and i not in (3, 4, 5, 6); size = (d, w) if along else (w, d); rise = f - g; n = max(1, math.ceil(rise / 0.2 - 0.2)) - 1
        way = {0: (1, 0), 1: (1, 0), 2: (-1, 0), 3: (0, -1), 4: (0, 1), 5: (0, 1), 6: (0, 1), 7: (0, 1)}[i]
        for k in range(n):
            t = f - rise * (k + 1) / (n + 1); off = 0.32 * k; long = (0.36 if n > 1 else size[0 if along else 1]); uu, vv = (u + way[0] * (off - (d - long) / 2 * 1), v) if along else (u, v + way[1] * (off - (d - long) / 2)); s = (long, w) if along else (w, long)
            p = KIT.panel(f"y.step{i}{k}", "floor", "slab", F(uu, vv, (t + LOW - 0.6) / 2), F.angle, 0.0, (s[0], s[1], t - LOW + 0.6), 0); m = p.mesh((*F(uu, vv), 0)); m.box((-s[0] / 2, -s[1] / 2, g - 0.4), (s[0] / 2, s[1] / 2, t), "concrete#b7b0a0@0.45", "z-")


LANE_V = 6.5


def cistern(x, y):
    g = land(x, y); p, m = planted("y.cistern", (x, y), g - 0.05, (2.3, 2.3, 2.7), "metalSheet", health=900); m.lathe([(1.35, 0.0), (1.35, 0.2), (0.0, 0.2)], (0, 0, 0), BLOCK, 14); m.tube((0, 0, 0.2), (0, 0, 2.35), 1.22, "corrugated#aab0ae@0.45", 16, caps=False); m.lathe([(1.28, 2.35), (1.28, 2.42), (0.25, 2.72), (0.0, 2.72)], (0, 0, 0), GALV, 16)
    m.tube((-1.0, 0.8, 2.6), (-1.0, 2.6, 3.7), 0.055, WHITEPOT, 6); small(m, "RAIN WATER", (0, -1.235, 1.5), 0.2, "paint#2f5a63@0.2", (1, 0, 0)); small(m, "DO NOT DRINK", (0, -1.235, 1.2), 0.12, "paint#8a3a2c@0.2", (1, 0, 0))


def gas(x, y):
    """The propane tank behind the shed. It is only a tank: the game does not blow it up yet."""
    g = land(x, y); p, m = planted("y.gas", (x, y), g, (2.9, 0.95, 1.35), "metalSheet", 0.04, health=1500); w = "paint#e8e8e2@0.35"; m.tube((-1.1, 0, 0.8), (1.1, 0, 0.8), 0.45, w, 12, caps=False)
    for s in (-1, 1): m.tube((s * 1.1, 0, 0.8), (s * 1.34, 0, 0.8), 0.45, w, 12, 0.3, caps=False); m.tube((s * 1.34, 0, 0.8), (s * 1.44, 0, 0.8), 0.3, w, 12, 0.06); m.box((s * 0.75 - 0.12, -0.4, 0), (s * 0.75 + 0.12, 0.4, 0.45), "concrete#b0a999@0.5", "z-")
    m.lathe([(0.16, 0), (0.16, 0.16), (0.0, 0.2)], (0, 0, 1.2), "paint#c9c9c2@0.35", 8); small(m, "FLAMMABLE", (0, -0.452, 0.82), 0.17, "paint#a8322a@0.2", (1, 0, 0))


def heaps():
    """Three compost bays of loose blocks: fresh, half done, done."""
    for i in range(3):
        x, y = -6.4 + 2.5 * i, -15.4; g = land(x, y); p, m = planted(f"y.bay{i}", (x, y - 0.1), g - 0.05, (2.05, 1.7, 0.8), "concrete", health=900); c = ("canvas#7f8a4a@0.6", "carpet#5a4426@0.7", SOIL)[i]; h = (0.95, 0.75, 0.5)[i]
        m.grid([[(-1.03 + 2.06 * a / 5, -0.85 + 1.75 * b / 4, max(0.02, h * math.sin(math.pi * min(1, (a + 0.5) / 5.6)) ** 0.5 * (1 - (b / 4) ** 2 * 0.95) + 0.12 * (roll(i, a, b) - 0.5))) for a in range(6)] for b in range(5)], c, (0, 0, 1))
        for k in (0, 1):
            if k and i < 2: continue
            xx = x - 1.13 + 2.26 * k; q, n = planted(f"y.baywall{i}{k}", (xx, y), g - 0.05, (0.2, 2.0, 1.05), "block"); n.box((-0.1, -1.0, 0), (0.1, 1.0, 1.05), BLOCK, "z-")
        q, n = planted(f"y.bayback{i}", (x, y - 1.05), g - 0.05, (2.06, 0.2, 1.05), "block"); n.box((-1.03, -0.1, 0), (1.03, 0.1, 1.05), BLOCK, "z- x- x+")


def pallets():
    for i, (x, y, n, t, load) in enumerate(((13.2, -9.6, 6, 0.1, 0), (13.4, -11.6, 1, -0.05, 1), (11.6, -13.8, 1, 0.2, 2), (13.9, -13.4, 3, 0.4, 0))):
        g = land(x, y); h = 0.13 * n + (0.75 if load else 0); p, m = planted(f"y.pallet{i}", (x, y), g, (1.2, 1.0, h), "woodDoor", t)
        for k in range(n):
            zz = 0.13 * k; m.box((-0.6, -0.5, zz + 0.09), (0.6, 0.5, zz + 0.125), RAW)
            for yy in (-0.45, 0, 0.45): (m if yy < 0 else p.mesh((x, y, g), True)).box((-0.58, yy - 0.05, zz), (0.58, yy + 0.05, zz + 0.09), RAW, "z- z+")
        b = 0.13 * n
        if load == 1: m.box((-0.52, -0.44, b), (0.52, 0.44, b + 0.72), "paint#d9dcd6@0.35", "z-"); m.box((-0.55, -0.47, b + 0.24), (0.55, 0.47, b + 0.28), GALV); m.lathe([(0.1, 0), (0.1, 0.06), (0, 0.06)], (0, 0, b + 0.72), IRON, 7)
        if load == 2: [m.box((-0.56 + 0.38 * a, -0.45 + 0.46 * c, b + 0.24 * k), (-0.2 + 0.38 * a, -0.02 + 0.46 * c, b + 0.24 * k + 0.23), pick((BLACKPOT, POT, "paint#54594f@0.4"), a, c, k), "z-") for k in range(3) for a in range(3) for c in range(2) if k < 2 or roll(a, c) < 0.5]


def runabout(x, y, t):
    """The gardeners' small electric truck, its bed full of straw."""
    g = land(x, y); p, m = planted("y.truck", (x, y), g, (1.4, 2.9, 1.25), "metalSheet", t, health=600); c = "paint#4f7a4a@0.35"
    for sx in (-0.55, 0.55):
        for sy in (-0.95, 0.95): m.tube((sx - 0.1, sy, 0.27), (sx + 0.1, sy, 0.27), 0.27, "paint#1b1c1c@0.5", 10)
    m.box((-0.66, -1.42, 0.35), (0.66, 1.42, 0.5), IRON); m.box((-0.68, 0.0, 0.62), (0.68, 1.42, 0.66), c)
    for a, b in (((-0.68, 0.0), (-0.64, 1.42)), ((0.64, 0.0), (0.68, 1.42)), ((-0.64, 1.38), (0.64, 1.42)), ((-0.64, 0.0), (0.64, 0.04))): m.box((*a, 0.66), (*b, 0.95), c, "z-")
    m.box((-0.66, -1.42, 0.5), (0.66, -1.15, 0.95), c, "z-"); m.box((-0.6, -0.55, 0.5), (0.6, -0.1, 0.78), "canvas#2b2d2e@0.3", "z-"); m.box((-0.6, -0.12, 0.78), (0.6, -0.02, 1.2), "canvas#2b2d2e@0.3"); m.tube((-0.3, -1.0, 0.8), (-0.3, -0.82, 1.08), 0.02, IRON, 5); m.lathe([(0.17, 0), (0.17, 0.03), (0, 0.03)], (-0.3, -0.8, 1.08), IRON, 9)
    m.grid([[(-0.62 + 0.31 * a, 0.06 + 0.33 * b, 0.86 + 0.2 * roll("st", a, b)) for a in range(5)] for b in range(5)], "canvas#b39a63@0.5", (0, 0, 1), smooth=False)


def sign():
    """At the street, where the path to the lab begins."""
    x, y = H2(43.4, 11.0); g = land(x, y); p, m = planted("y.sign", (x, y), g - 0.2, (2.7, 0.2, 1.75), turn=LONG.angle, low=-3.4)
    for s in (-1.2, 1.2): m.box((s - 0.06, -0.06, -0.3), (s + 0.06, 0.06, 1.7), "steel#5b5f5e@0.3", "z-")
    m.box((-1.14, -0.035, 0.7), (1.14, 0.035, 1.65), "paint#4a1c24@0.2")
    for o, r in ((0.036, (-1, 0, 0)), (-0.036, (1, 0, 0))):
        for t, zz, h in (("RESEARCH GREENHOUSES", 1.38, 0.15), ("TEXAS SLATE UNIVERSITY", 1.17, 0.1), ("DEPARTMENT OF BIOLOGY", 1.0, 0.085), ("VISITORS RING AT THE LAB", 0.82, 0.075))[: 4 if o > 0 else 2]: small(m if zz > 1.3 else p.mesh((x, y, g - 0.2), True), t, (0, o, zz), h, "paint#e6dcc0@0.1", r, fit=2.1)


def lamps():
    """Bulkhead lamps over the doors, and one on a post in the yard."""
    from bulkhead import lamp
    for host, F, u, v, z, way in (("h.s", HEAD, LH - 3.6, 0.0, FH + 3.0, (0, -1)), ("h.e", HEAD, LH, WH / 2, FH + 2.95, (1, 0)), ("h.n", HEAD, 11.5, WH, FH + 2.6, (0, 1)), ("c.e", H2, LAB[3], 8.35, F2 + 2.75, (1, 0))): lamp(host, F, u, v, z, way)
    STREET.lamp(-1.5, -9.2, land(-1.5, -9.2), base=land(-1.5, -9.2) - 1.0)


def clear():
    o = lambda ring, by: grow(ring if area2(ring) > 0 else ring[::-1], by)
    rings = [o(rect(H1, 0, 0, L1, W1), 1.2), o(rect(HEAD, 0, 0, LH, WH), 1.2), o(rect(H2, -1.0, 0, L2, W2), 1.2), o(rect(H2, L2, LAB[0], LAB[3], LAB[1]), 1.2), o(rect(SHADE, 0, 0, SL, SW), 0.8), o(rect(HOOP, 0, -1.4, HL, HW_), 0.8), [(-23.0, -17.4), (17.0, -17.4), (17.0, -4.0), (-23.0, -4.0)]]
    KIT.info["clear"] = [[[round(x, 2), round(y, 2)] for x, y in r] for r in rings]


def everything():
    paths(); cistern(12.9, -7.9 + 0.0); gas(-24.8, -8.6); heaps(); pallets(); runabout(-18.4, -9.6, 0.5); sign(); lamps(); clear()
    x, y = -10.6, -7.6; g = land(x, y); p, m = planted("y.tap", (x, y), g - 0.05, (0.35, 0.35, 1.0), "metalSheet", kind="rail"); m.tube((0, 0, 0), (0, 0, 0.95), 0.035, GALV, 6); m.box((-0.05, -0.12, 0.85), (0.05, 0.05, 0.93), "steel#8a7242@0.3")
    for k in range(3): r = 0.42 - 0.07 * k; c = [(0.55 + r * math.cos(i * 0.6283), -0.35 + r * math.sin(i * 0.6283), 0.09 + 0.04 * k) for i in range(11)]; [m.tube(a, b, 0.018, "paint#3f7a4a@0.3", 4, caps=False) for a, b in zip(c, c[1:])]
