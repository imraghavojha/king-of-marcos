"""Step 8, south of West Woods Street: the ground between Sima Hall's fence and the greenhouses. North of the street it goes on in west-thornton/between.py.

Known from the survey and the aerial: the drive with its paved forecourt, the step in the ground south of the yard with a pale wall on it, a footpath up from the
southern street, a cleared pale lot. Guessed: everything that stands on it. It belongs to the greenhouses (trial, bees, weather) or to Sima Hall's contractor (pipes, stone)."""
import heraldry

from glass import *
from hill import small
import growing
from camp import SET, TIMBER, lantern, sacks
from grounds import PATH, skin

LIME, CAP, HAY, CAST = "fieldstone#b9ad92@0.6", "ashlar#b5aa91@0.55", "canvas#b39a63@0.5", "concrete#b4afa3@0.45"
STEP_X, STEP_W = -24.2, 1.9
g = lambda x, y: land(x, y)


def ribbon(points, w):
    """Convex pieces along a line, each running half a width into the next."""
    made = []
    for a, b in zip(points, points[1:]):
        l = math.dist(a, b); d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); n = (-d[1] * w / 2, d[0] * w / 2); b = (b[0] + d[0] * w * 0.2, b[1] + d[1] * w * 0.2); made.append([(a[0] + n[0], a[1] + n[1]), (a[0] - n[0], a[1] - n[1]), (b[0] - n[0], b[1] - n[1]), (b[0] + n[0], b[1] + n[1])])
    return made


FOOTPATH = [(STEP_X, -30.6), (-27.5, -33.6), (-37.2, -38.4), (-46.5, -46.0), (-53.6, -56.5)]
GAPWAY = [(-38.3, -7.3), (-31.0, -10.4), (-22.8, -11.2)]


def ways():
    drive = "concreteWorn#74716a@0.7"
    for i, ring in enumerate(([(-51.2, 20.4), (-42.2, 20.4), (-40.9, 11.3), (-47.2, 11.0), (-51.2, 15.9)], [(-47.0, 10.9), (-40.9, 11.3), (-35.6, 9.0), (-35.5, 7.3), (-40.7, 7.9)], [(-40.6, 7.8), (-35.5, 7.3), (-35.5, 1.9), (-39.8, 1.9)], [(-39.8, 1.9), (-35.5, 1.9), (-35.5, -5.2), (-40.3, -5.2)])): skin(f"z.drive{i}", ring, drive, 0.03)
    for i, ring in enumerate(ribbon(GAPWAY, 2.4)): skin(f"z.gapway{i}", ring, GRAVEL, 0.04 + 0.004 * i)
    for i, ring in enumerate(ribbon(FOOTPATH, 1.3)): skin(f"z.path{i}", ring, "concreteWorn#8f8570@0.8", 0.03 + 0.004 * i)
    a, b = (-35.2, 9.2), (-35.2, -5.2); n = 5  # a kerb of old sleepers toward the head house
    for i in range(n):
        y = b[1] + (a[1] - b[1]) * (i + 0.5) / n; l = (a[1] - b[1]) / n - 0.25
        if i == 3: continue  # the way to the office door
        z = min(g(a[0], y - l / 2), g(a[0], y + l / 2)); p, m = planted(f"z.kerb{i}", (a[0], y), z, (0.24, l, 0.2), "woodPost"); m.box((-0.12, -l / 2, -0.1), (0.12, l / 2, 0.2), "planks#5f4d3a@0.7", "z-")


def retaining():
    """The old wall that holds the hill off the yard. Its top is as high as the ground two metres up the slope; between them lies a bed."""
    def line(a, b, k): return [(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k) for i in range(k + 1)]
    top = lambda x, y: max(g(x, y - 2.0) + 0.12, g(x, y + 0.4) + 0.82)
    left, right = [(-42.0, -24.2), (-39.8, -26.7)] + line((-37.0, -27.7), (STEP_X - STEP_W / 2 - 0.35, -27.9), 4), line((STEP_X + STEP_W / 2 + 0.35, -27.9), (-12.4, -27.9), 4)
    for part in (left, right): STREET.wall(part, LOW, [top(*q) for q in part], 0.42, LIME, CAP, step=3.6)
    spur = line((-12.4, -27.9), (-10.8, -40.4), 4); STREET.wall(spur, LOW, [g(*q) + 0.62 for q in spur], 0.4, LIME, CAP, step=3.6)
    low = line((17.4, -29.4), (28.6, -30.2), 3); STREET.wall(low, -2.2, [g(q[0], q[1] - 0.5) + 0.55 for q in low], 0.4, LIME, CAP, step=4.0)
    k = 0
    for part in (left[1:], right):
        for a, b in zip(part, part[1:]):
            l = math.dist(a, b); t = math.atan2(b[1] - a[1], b[0] - a[0]); nx, ny = math.sin(t), -math.cos(t); x, y = (a[0] + b[0]) / 2 + nx * 1.1, (a[1] + b[1]) / 2 + ny * 1.1  # south of the wall
            za, zb = top(*a) - 0.16, top(*b) - 0.16; back = [g(q[0] + nx * 2.05, q[1] + ny * 2.05) + 0.03 for q in (a, b)]; flat = min(za, zb, *back)
            p, m = planted(f"z.bed{k}", (x, y), flat - 0.5, (l, 1.8, 0.5), "concrete", t); m.quad((-l / 2, 0.92, za - flat + 0.5), (l / 2, 0.92, zb - flat + 0.5), (l / 2, -0.95, back[1] - flat + 0.5), (-l / 2, -0.95, back[0] - flat + 0.5), "carpet#5b4833@0.8", (0, 0, 1)); mid = ((za + zb) / 2 + sum(back) / 2) / 2 - flat + 0.5
            for i in range(2):
                u = l * (0.45 * i - 0.22 + 0.1 * roll("ag", k, i)); s = 0.42 + 0.25 * roll("as", k, i)
                if (k + i) % 3 == 2: growing.bush(m, u, 0.1, mid, 0.55, 0.42, 9, f"rm{k}{i}", ("canvas#5d6b4c@0.4", "canvas#6a7657@0.4"), 0.1, 0.1); continue
                tone = ("canvas#7f927c@0.25", "canvas#6f8a6a@0.3")[(k + i) % 2]  # agave: thick grey blades from one point
                for j in range(8): w = j * 2.4 + k; e = 0.45 + 0.1 * j; blade(m, (u, 0.1, mid), (math.cos(w) * math.cos(e), math.sin(w) * math.cos(e), math.sin(e)), s * (1.15 - 0.05 * j), 0.15, tone, 0.05)
            k += 1
    # Stone steps through the gap.
    foot, head = g(STEP_X, -27.0), g(STEP_X, -30.6); n = max(2, math.ceil((head - foot) / 0.17)); run = 3.2 / n
    for i in range(n): z = foot + (head - foot) * (i + 1) / n; y = -27.4 - run * (i + 0.5); q = KIT.panel(f"z.step{i}", "floor", "slab", (STEP_X, y, (z + LOW) / 2), 0.0, 0.0, (STEP_W, run, z - LOW), 0); m = q.mesh((STEP_X, y, z)); m.box((-STEP_W / 2, -run / 2, -0.5), (STEP_W / 2, run / 2, 0), CAP, "z- y-")
    for s in (-1, 1): x = STEP_X + s * (STEP_W / 2 + 0.17); STREET.sloped_wall((x, -27.7), (x, -30.6), LOW, foot + 0.75, head + 0.3, 0.34, LIME, CAP, build="limestone")


def trial():
    """Pecan seedlings in tubes, on the slope the greenhouses use as their field. The deer have found the first row."""
    k = 0
    for i in range(6):
        for j in range(4):
            x, y = -32.0 + 3.1 * i + 0.1 * (j % 2), -41.0 - 3.3 * j; k += 1
            if roll("pec", i, j) < 0.13 or math.dist((x, y), (-21.0, -55.6)) < 2.2: continue
            z = g(x, y); eaten = j == 0 and i in (1, 4); p, m = planted(f"z.pecan{k}", (x, y), z, (0.18, 0.18, 1.25), "woodPost", 0.25 * roll("pt", k), kind="rail", health=30); m.box((0.06, -0.02, -0.1), (0.1, 0.02, 1.35), RAW, "z-")
            if eaten: m.tube((0, 0, 0), (0.05, 0.1, 0.5), 0.012, "planks#6d5a45@0.5", 4, caps=False); continue
            m.tube((0, 0, 0), (0, 0, 1.2), 0.06, ("paint#c9d2b4@0.25", "paint#d8d6c4@0.25")[k % 2], 6, caps=False); m.tube((0, 0, 1.1), (0.05, 0.02, 1.62 + 0.3 * roll("ph", k)), 0.011, "planks#6d5a45@0.5", 4, caps=False)
    for j in range(4): y = -41.35 - 3.3 * j; pts = [(-32.6 + 3.3 * i, y) for i in range(6)]; host = next(p for p in KIT.panels if p.name == "z.path0"); m = host.mesh((0, 0, 0), True); [m.beam((*a, g(*a) + 0.05), (*b, g(*b) + 0.05), 0.025, 0.02, "paint#17181a@0.3", caps=False) for a, b in zip(pts, pts[1:])]
    board((-31.8, -38.7), "TRIAL 14  PECAN", ("SET OUT 9 NOV 2026", "DO NOT MOW"), 0.35)


def board(at, title, lines, turn=0.0, field="paint#e6dcc0@0.2", ink="paint#4a1c24@0.2"):
    """A small field sign on two stakes, read from up the hill and from below."""
    z = g(*at); p, m = planted(f"z.sign.{title.split()[0].lower()}", at, z, (1.15, 0.08, 1.2), turn=turn, kind="rail", health=60); n = p.mesh((*at, z), True)
    for s in (-0.45, 0.45): m.box((s - 0.03, -0.03, -0.2), (s + 0.03, 0.03, 1.2), RAW, "z-")
    m.box((-0.56, 0.03, 0.62), (0.56, 0.05, 1.16), field); m.box((-0.56, -0.05, 0.62), (0.56, -0.03, 1.16), field)
    for o, r in ((0.051, (-1, 0, 0)), (-0.051, (1, 0, 0))):
        small(n, title, (0, o, 1.0), 0.09, ink, r, fit=1.05)
        for i, t in enumerate(lines): small(n, t, (0, o, 0.85 - 0.12 * i), 0.06, ink, r, fit=1.02)


def bees():
    """Five hives in the lee of the site fence. They sleep in December, but nobody throws one over twice."""
    for i in range(5):
        x, y = -47.6 + 1.5 * i * 0.56, -36.6 + 1.5 * i * 0.83; z = g(x, y); h = 2 + (i in (1, 3)); p, m = planted(f"z.hive{i}", (x, y), z, (0.55, 0.5, 0.35 + 0.27 * h), "woodDoor", 0.98 + 0.08 * (roll("hv", i) - 0.5), health=60); tone = ("paint#d9d6c4@0.45", "paint#8fa9b0@0.45", "paint#c9b27a@0.45", "paint#b7c0a0@0.45")[(i * 3) % 4]
        for s in (-0.2, 0.2): m.box((s - 0.05, -0.24, -0.15), (s + 0.05, 0.24, 0.24), BLOCK, "z- z+")
        m.box((-0.28, -0.27, 0.24), (0.28, 0.3, 0.29), RAW)
        for k in range(h): m.box((-0.25, -0.22, 0.29 + 0.27 * k), (0.25, 0.22, 0.55 + 0.27 * k), tone if k != 1 else "paint#e2dfd2@0.45", "z-")
        m.box((-0.28, -0.25, 0.29 + 0.27 * h), (0.28, 0.25, 0.35 + 0.27 * h), GALV); m.box((-0.12, -0.226, 0.3), (0.12, -0.22, 0.33), "paint#241d18@0.3", "z- z+ y+")
        if i % 2: m.box((-0.11, -0.08, 0.35 + 0.27 * h), (0.1, 0.09, 0.47 + 0.27 * h), LIME, "z-")
    board((-44.6, -35.0), "BEES", ("KEEP TO THE PATH",), -0.5)


def weather():
    """The station that tells the heaters what the night will be: a mast, the white louvred box, a rain gauge."""
    x, y = -14.4, -33.4; z = g(x, y); p, m = planted("z.weather", (x, y), z, (0.9, 0.9, 1.75), "metalSheet", kind="rail"); w = "paint#e8e8e2@0.3"
    m.tube((-0.5, 0, 0), (-0.5, 0, 3.6), 0.035, GALV, 6, caps=False); m.beam((-0.95, 0, 3.45), (-0.05, 0, 3.45), 0.03, 0.03, GALV)
    n = p.mesh((x, y, z), True)
    for k in range(3): a = k * 2.094; n.beam((-0.95, 0, 3.62), (-0.95 + 0.16 * math.cos(a), 0.16 * math.sin(a), 3.62), 0.012, 0.012, IRON, caps=False); n.lathe([(0, -0.04), (0.045, 0.0), (0, 0.04)], (-0.95 + 0.18 * math.cos(a), 0.18 * math.sin(a), 3.62), IRON, 5)
    m.tube((-0.95, 0, 3.45), (-0.95, 0, 3.64), 0.012, IRON, 4, caps=False); m.tube((-0.05, 0, 3.45), (-0.05, 0, 3.6), 0.012, IRON, 4, caps=False); m.beam((-0.25, 0.05, 3.62), (0.2, -0.05, 3.62), 0.02, 0.1, w)
    m.quad((-0.75, -0.3, 1.9), (-0.25, -0.3, 1.9), (-0.25, 0.0, 2.25), (-0.75, 0.0, 2.25), "paint#1f2b3a@0.1", (0, -1, 1)); m.quad((-0.75, -0.3, 1.89), (-0.75, 0.0, 2.24), (-0.25, 0.0, 2.24), (-0.25, -0.3, 1.89), GALV, (0, 1, -1)); m.box((-0.62, -0.05, 1.2), (-0.38, 0.12, 1.6), w)
    for sx in (0.05, 0.5):
        for sy in (-0.22, 0.22): m.box((sx - 0.02, sy - 0.02, -0.1), (sx + 0.02, sy + 0.02, 1.15), w, "z- z+")
    for k in range(5): m.box((0.02, -0.26, 1.15 + 0.1 * k), (0.54, 0.26, 1.22 + 0.1 * k), w)
    m.box((0.06, -0.21, 1.15), (0.5, 0.21, 1.6), "paint#55585a@0.4", "z- z+"); m.box((-0.03, -0.3, 1.66), (0.59, 0.3, 1.72), w)
    KIT.light((x - 0.5, y - 0.1, z + 1.75), "#ff4a3a", 12, 3, "house")


def lot():
    """Where Sima Hall's contractor keeps what does not fit inside his fence: storm drain pipes, limestone blocks, a heap of spoil, two cabins."""
    r = 0.68; x0, y0, t = 6.2, -41.8, 0.32; c, s = math.cos(t), math.sin(t)
    for i, (u, k) in enumerate(((-1.4, 0), (0.0, 0), (1.4, 0), (-0.7, 1), (0.7, 1))):
        x, y = x0 + u * c, y0 + u * s; z = g(x0, y0) + k * 1.19 - 0.03; p, m = planted(f"z.pipe{i}", (x, y), z, (1.3, 2.5, 1.3), "concrete", t, health=2500) if not k else (lambda q: (q, q.mesh((x, y, z))))(KIT.panel(f"z.pipe{i}", "parapet", "concrete", (x, y, z + 0.68), t, 0.0, (1.0, 1.24, 2.5), 1, supports=f"z.pipe{i - 3}", need=0.5, health=2500))
        ring = lambda q, v: [(q * math.cos(6.2832 * a / 10), v, r + q * math.sin(6.2832 * a / 10)) for a in range(10)]; A, B, C, D = ring(r, -1.25), ring(r, 1.25), ring(r - 0.09, -1.25), ring(r - 0.09, 1.25)
        for a in range(10):
            b = (a + 1) % 10; mid = (A[a][0] + A[b][0], 0, A[a][2] + A[b][2] - 2 * r); m.quad(A[a], A[b], B[b], B[a], CAST, mid); m.quad(C[a], C[b], D[b], D[a], "concrete#8d897e@0.6", tuple(-v for v in mid)); m.quad(A[a], A[b], C[b], C[a], CAST, (0, -1, 0)); m.quad(B[a], B[b], D[b], D[a], CAST, (0, 1, 0))
    for i, (x, y, zz, t) in enumerate(((13.2, -38.6, 0, 0.1), (14.6, -38.3, 0, 0.2), (13.8, -38.5, 1, 0.05), (16.2, -40.4, 0, 1.2), (-1.2, -45.4, 0, 0.7), (-0.2, -47.6, 0, 1.4), (-0.9, -46.4, 1, 1.1), (10.6, -49.8, 0, 0.4))):  # cover every few steps across the lot
        z = g(x, y) + 0.62 * zz - 0.03; size = (1.25, 0.7, 0.62)
        if zz: p = KIT.panel(f"z.stone{i}", "parapet", "limestone", (x, y, z + 0.31), t, 0.0, (1.25, 0.62, 0.7), 1, supports=f"z.stone{i - 1}", need=0.5); m = p.mesh((x, y, z))
        else: p, m = planted(f"z.stone{i}", (x, y), z, size, "limestone", t)
        m.box((-0.62, -0.35, 0.02), (0.62, 0.35, 0.62), pick((LIME, CAP, "ashlar#a89c82@0.6"), "st", i), "z-" if not zz else ""); [m.box((e - 0.05, -0.35, -0.02), (e + 0.05, 0.35, 0.02), RAW, "z- z+") for e in (-0.4, 0.4) if zz]
    x, y = 4.0, -49.6; z = g(x, y); p, m = planted("z.spoil", (x, y), z, (3.6, 2.8, 1.25), "concrete", 0.3, health=4000); planted("z.spoil2", (x, y), z, (5.2, 4.2, 0.6), "concrete", 0.3, health=4000)
    f = lambda a, b: (-3.3 + 6.6 * a / 7, -2.7 + 5.4 * b / 6, -0.12 if a in (0, 7) or b in (0, 6) else 1.75 * (math.sin(math.pi * a / 7) * math.sin(math.pi * b / 6)) ** 0.8 * (0.8 + 0.4 * roll("sp", a, b))); m.grid([[f(a, b) for a in range(8)] for b in range(7)], "carpet#b3a27f@0.9", (0, 0, 1), smooth=False)
    for i in range(2):
        x, y, t = 19.4 + 1.5 * i, -41.6 + 0.3 * i, math.pi + 0.18 + 0.1 * i; z = g(x, y); p, m = planted(f"z.cabin{i}", (x, y), z - 0.02, (1.12, 1.16, 2.25), "metalSheet", t, health=300); q = "paint#3f6f8c@0.35"; m.box((-0.56, -0.58, 0.05), (0.56, 0.58, 2.05), q, "z-"); m.box((-0.6, -0.62, 0.0), (0.6, 0.62, 0.1), "paint#2c2f31@0.4", "z-")
        m.box((-0.44, 0.58, 0.14), (0.44, 0.61, 1.95), "paint#d5d8d2@0.35", "y-"); m.box((0.28, 0.61, 1.0), (0.38, 0.63, 1.12), IRON); m.lathe([(0.8, 0.0), (0.62, 0.12), (0.0, 0.2)], (0, 0, 2.05), "paint#dfe2dc@0.4", 4); p.mesh((x, y, z - 0.02), True).tube((-0.42, -0.4, 2.0), (-0.42, -0.4, 2.5), 0.05, "paint#2c2f31@0.4", 6)
    board((21.8, -36.6), "SIMA HALL SITE", ("PIPE AND STONE STORE", "KEEP OUT"), -0.5, "paint#d9b64a@0.2", "paint#1d1d1d@0.2")


def lane():
    """The drive between the fence and the head house: a trailer of straw, a dumpster, the street's spare barriers."""
    x, y, t = -39.4, 15.3, math.pi / 2 + 0.06; z = g(x, y); p, m = planted("z.trailer", (x, y), z, (5.0, 2.1, 0.72), "metalSheet", t, health=1500); wood = "planks#8a7355@0.6"
    m.box((-2.5, -1.05, 0.55), (2.5, 1.05, 0.7), wood); m.box((-2.52, -1.07, 0.45), (2.52, 1.07, 0.55), IRON, "z+"); m.beam((2.5, 0, 0.5), (3.7, 0, 0.42), 0.12, 0.1, IRON); m.box((3.55, -0.05, -0.05), (3.65, 0.05, 0.45), IRON, "z-")
    for u in (-0.55, 0.35):
        for v in (-1.17, 1.02): m.tube((u, v, 0.33), (u, v + 0.15, 0.33), 0.33, "paint#1b1c1c@0.5", 10)
    q = KIT.panel("z.bales", "parapet", "woodDoor", (*Frame(x, y, t)(-0.3, 0), z + 1.2), t, 0.0, (3.9, 1.0, 1.9), 1, supports="z.trailer", health=500); m = q.mesh((x, y, z + 0.7))
    for k in range(2):
        for i in range(4 - k):
            for j in range(2): a, b = -2.24 + 0.98 * i + 0.45 * k, -0.94 + 0.95 * j; w = 0.02 * roll("ba", i, j, k); m.box((a + w, b + w, 0.5 * k), (a + 0.95 - w, b + 0.92, 0.5 * k + 0.49), pick((HAY, "canvas#a98f58@0.5", "canvas#bda56e@0.5"), "b", i, j, k), "z-")
    x, y = -36.5, -2.6; z = g(x, y); p, m = planted("z.dumpster", (x, y), z, (1.5, 2.0, 1.45), "metalSheet", 0.05, health=1500); c = "paint#3d5a4a@0.5"
    m.box((-0.75, -1.0, 0.12), (0.75, 1.0, 1.2), c, "z-"); m.face([(-0.78, -1.02, 1.2), (0.78, -1.02, 1.2), (0.78, 1.02, 1.42), (-0.78, 1.02, 1.42)], "paint#26292a@0.35", (0, -0.1, 1)); m.box((-0.78, 0.96, 1.18), (0.78, 1.02, 1.42), "paint#26292a@0.35", "z- z+")
    for s in (-1, 1): m.face([(s * 0.75, -1.0, 1.2), (s * 0.75, 1.0, 1.2), (s * 0.75, 1.0, 1.42)], c, (s, 0, 0)); m.box((s * 0.75 - 0.06, -0.5, 0.75), (s * 0.75 + 0.06, 0.5, 0.88), c); [p.mesh((x, y, z), True).box((s * 0.6 - 0.05, e - 0.08, 0), (s * 0.6 + 0.05, e + 0.08, 0.13), IRON, "z- z+") for e in (-0.8, 0.8)]
    for i, (x, y, t) in enumerate(((-50.0, 19.5, 0.03), (-47.1, 19.7, -0.04), (-34.2, 13.4, 1.35))): barrier(KIT, land, f"z.barrier{i}", x, y, t, LOW)


def post():
    """The set `occupied`: whoever takes the lane pays the king. A pole on a drum, a table, and a deer blind on the slope that sees it all."""
    x, y = -37.35, 3.6; z = g(x, y); p, m = planted("o.boom", (x, y), z, (3.4, 0.12, 1.06), "woodPost", 0.0, SET, "rail", health=120); m.tube((-1.6, 0, 1.0), (1.9, 0, 1.02), 0.05, "paint#d8cfb8@0.4", 7); [m.tube((-0.9 + 0.8 * i, 0, 1.005 + 0.005 * i), (-0.55 + 0.8 * i, 0, 1.007 + 0.005 * i), 0.053, "paint#8a2430@0.35", 7, caps=False) for i in range(4)]; m.tube((-1.45, 0, 0), (-1.45, 0, 0.88), 0.29, "rust#7a4a30@0.4", 9); m.box((1.52, -0.05, 0), (1.62, 0.05, 0.97), TIMBER, "z-")
    m.box((-1.62, -0.22, 0.88), (-1.28, 0.22, 1.08), "ashlar#a89c82@0.6")
    small(m, "HALT", (0.1, 0.075, 0.72), 0.2, "paint#8a2430@0.2", (-1, 0, 0)); m.box((-0.6, -0.02, 0.52), (0.8, 0.06, 0.92), "planks#c9b58e@0.4"); small(m, "TOLL FOR THE KING", (0.1, 0.075, 0.58), 0.08, "paint#241d18@0.2", (-1, 0, 0), fit=1.3); small(m, "HALT", (0.1, -0.03, 0.68), 0.2, "paint#8a2430@0.2", (1, 0, 0))
    sacks("o.lanesacks", -33.9, 0.2, g(-33.9, 0.2), 0.1, 1.95, 3, True); F = Frame(-33.6, 2.2, 0.0); z = g(-33.6, 2.2); p, m = planted("o.toll", (-33.6, 2.2), z, (1.2, 0.6, 0.76), "woodDoor", 0.05, SET); m.box((-0.6, -0.3, 0.7), (0.6, 0.3, 0.75), TIMBER); [m.box((a - 0.03, b - 0.03, 0), (a + 0.03, b + 0.03, 0.7), TIMBER, "z- z+") for a in (-0.5, 0.5) for b in (-0.24, 0.24)]
    n = p.mesh((-33.6, 2.2, z), True); n.box((-0.45, -0.18, 0.75), (-0.1, 0.12, 0.93), IRON, "z-")
    for i in range(7): n.tube((0.05 + 0.1 * (i % 4), -0.15 + 0.13 * (i // 4), 0.75), (0.05 + 0.1 * (i % 4), -0.15 + 0.13 * (i // 4), 0.86), 0.038, ("paint#a8432f@0.2", "paint#c9a24a@0.2", "paint#5f7f5a@0.2")[i % 3], 8)
    lantern(m, (0.48, 0.18, 0.75)); KIT.light((-33.2, 2.4, z + 1.3), "#ffb668", 420, 9, SET, flicker=0.15); KIT.place("Occupation: set `occupied`", "Toll post on the lane", (-37.3, 5.4, g(-37.3, 5.4)), "a pole across the drive between Sima Hall's east gap and the street; one can climb over it or walk round its end")
    blind(-34.6, -33.0)


def blind(x, y):
    base = min(g(x + a, y + b) for a in (-1, 1) for b in (-1, 1)); h = g(x, y) + 2.05; W = 1.1; F = Frame(x, y, 0.0); legs = []; camo = ("osb#6f6a4a@0.6", "osb#5a5f42@0.6", "osb#7d7352@0.6")
    for i, (a, b) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        q = (x + a * (W - 0.06), y + b * (W - 0.06)); p, m = planted(f"o.leg{i}", q, base, (0.14, 0.14, h - 0.12 - base), "woodPost", 0.0, SET, "column", health=160); m.box((-0.07, -0.07, -0.2), (0.07, 0.07, h - 0.12 - base), TIMBER, "z- z+"); legs.append(p.name)
        c = (x + (a if b < 0 else a) * (W - 0.06), y); other = (-a * 2 * (W - 0.06), 0) if i % 2 == 0 else (0, -b * 2 * (W - 0.06)); m.beam((0, 0, 0.5), (*other, h - 0.5 - base), 0.05, 0.09, TIMBER, caps=False)
    fl = KIT.panel("o.blindfloor", "floor", "woodFloor", (x, y, h - 0.06), 0.0, 0.0, (2 * W, 2 * W, 0.12), 1, supports=",".join(legs), set=SET); fl.mesh((x, y, h)).box((-W, -W, -0.12), (W, W, 0), RAW)
    def side(name, a, b, z0, z1, k):  # a board wall from a to b
        l = math.dist(a, b); t = math.atan2(b[1] - a[1], b[0] - a[0]); c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); p = KIT.panel(name, "parapet", "woodDoor", (*c, (z0 + z1) / 2), t, 0.0, (l, z1 - z0, 0.05), 1, supports="o.blindfloor", set=SET, health=90); p.mesh((*c, 0)).box((-l / 2, -0.025, z0), (l / 2, 0.025, z1), camo[k % 3]); return p
    w = W - 0.03; n, s, e, o = ((x - w, y + w), (x + w, y + w)), ((x + w, y - w), (x - w, y - w)), ((x + w, y + w), (x + w, y - w)), ((x - w, y - w), (x - w, y - w + 0.75))
    for k, (a, b) in enumerate((n, s, e)): side(f"o.blind{k}", a, b, h, h + 0.95, k); side(f"o.blindtop{k}", a, b, h + 1.6, h + 2.1, k + 1)
    side("o.blind3", *o, h, h + 2.1, 2); side("o.blind4", (x - w, y + w - 0.12), (x - w, y + w), h, h + 2.1, 1)
    q = KIT.panel("o.blindroof", "roof", "metalSheet", (x, y, h + 2.14), 0.0, 0.0, (2.6, 2.6, 0.06), 1, supports=",".join(f"o.blind{k}" for k in range(5)), set=SET); q.mesh((x, y, h + 2.14)).box((-1.3, -1.3, -0.03), (1.3, 1.3, 0.03), "corrugated#7a7f78@0.5")
    for k, (a, b) in enumerate(((-1, 1), (1, 1), (1, -1))): fl.mesh((x, y, h)).box((a * w - 0.04, b * w - 0.04, 0.95), (a * w + 0.04, b * w + 0.04, 1.6), TIMBER, "z- z+")
    # A flight along the hill on its west side.
    yy = y + 0.3; head, run = (x - W, yy, h), 3.0; foot = (x - W - run, yy, g(x - W - run, yy)); made = STREET.steps(foot, head, 1.15, max(3, round((h - foot[2]) / 0.19)), TIMBER, RAW, deep=0.2, set_=SET)
    for p in KIT.panels:
        if p.name.startswith("footing") and p.props.get("set") == SET and math.dist(p.center[:2], (x, y)) < 5 and "low" not in p.__dict__: top = p.center[2] + p.props["size"][2] / 2; p.low = LOW; p.center = (p.center[0], p.center[1], (top + LOW) / 2); p.props["size"][2] = round(top - LOW, 4)
    KIT.place("Occupation: set `occupied`", "Deer blind on the slope", (x, y - 0.2, h), "a hunting blind dragged here: sees the yard, the lane, the east gap in Sima Hall's fence and the steps")


def clear():
    rings = ribbon(FOOTPATH, 2.4) + ribbon(GAPWAY, 3.0) + [[(-51.2, 20.4), (-37.6, 20.4), (-37.6, 11.5), (-47.0, 11.0), (-51.2, 15.9)], [(-47.0, 11.0), (-37.6, 11.5), (-31.8, 9.0), (-31.8, -6.0), (-40.3, -5.2), (-39.8, 1.9), (-40.7, 7.9)], [(-42.0, -24.2), (-36.0, -26.8), (-12.0, -26.8), (-12.0, -31.4), (-36.6, -31.0), (-43.0, -27.6)],
                                                      [(-33.6, -39.8), (-15.4, -39.8), (-15.4, -52.0), (-33.6, -52.0)], [(-49.0, -37.6), (-47.0, -38.2), (-43.0, -32.4), (-45.0, -31.4)], [(2.6, -39.4), (10.4, -39.4), (10.4, -44.6), (2.6, -44.6)], [(0.2, -46.6), (7.8, -46.6), (7.8, -52.8), (0.2, -52.8)], [(12.2, -37.4), (17.4, -37.4), (17.4, -41.6), (12.2, -41.6)], [(18.4, -40.2), (22.2, -40.2), (22.2, -43.0), (18.4, -43.0)], [(-39.4, -31.2), (-33.0, -31.2), (-33.0, -34.6), (-39.4, -34.6)]]
    KIT.info["clear"] += [[[round(x, 2), round(y, 2)] for x, y in r] for r in rings]


def everything():
    ways(); retaining(); trial(); bees(); weather(); lot(); lane(); post(); clear(); P = KIT.place; o = lambda x, y: (x, y, g(x, y))
    for name, p, note in (("Forecourt on West Woods Street", o(-45.5, 18.0), "before Sima Hall's street gate; a trailer of straw to hide behind"), ("Lane behind the head house", o(-37.8, -5.0), "from Sima Hall's east gap to the yard and to the street"), ("Steps through the old wall", o(STEP_X, -25.6), "the wall is 0.8 to 1 m high seen from the yard, a bed behind it"),
                         ("Pecan trial", o(-27.4, -46.0), "thirty seedlings in tubes, no cover"), ("Hives", o(-43.9, -34.0), "five, along the site fence"), ("Contractor's lot", o(8.6, -46.0), "pipes, stone, spoil: cover every few steps"), ("Footpath, lower end", o(-53.0, -55.5), "to the street south of Sima Hall")): P("Between", name, p, note)
