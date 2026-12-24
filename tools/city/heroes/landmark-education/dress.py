"""Education inside. Four levels that cannot be mistaken for one another: children's yellow and teal at the bottom; block walls, grey floors
and corridors without a window above it; the oak and orange of 1968 on the lawn level; books under glass at the top. Then the king's prison
(`occupied`): cages and a gate welded from the students' bicycles, a court in the lecture hall, and somebody behind the mirror.
"""
import math

import lab
import pieces as P
from lab import Frame
from outside import TONES, bicycle
from pieces import *  # noqa: F401,F403

HP, PI = math.pi / 2, math.pi
OAK, WAL, STEEL_, ORANGE, TEAL, SUN, GRASS, SKY, BRICKY = "planks#b98d5e@0.15", "planks#6b4a30@0.15", "paint#3a3f42@0.2", "canvas#c4622d@0.25", "paint#4f8f8c@0.12", "paint#e0b43c@0.12", "paint#6f9a4a@0.12", "paint#5f8fb5@0.12", "paint#b8503a@0.12"
RAINBOW = (BRICKY, SUN, GRASS, SKY, "paint#8a5a93@0.12", TEAL)


def build(g):
    g["PLAIN"] = g["LOOK"]; crew = g["CREW"]; lowest(g); first(g); lecture(g); lawn_level(g); finish_lawn(g); library(g); finish_top(g); stairs(g)
    crew.set = "occupied"; prison(g); crew.set = None


# ---- Things that come back.
def lamps(g, spots, z, circuit, w=0.3, d=1.3, power=1100, radius=9, color="#fff0d6", every=1):
    for i, (x, y) in enumerate(spots): g["b"].lamp(x, y, z + 4.1, w, d, circuit, power, radius, color, 0.0, i % every == 0)


def rug(g, x0, y0, x1, y1, z, tone, lift=0.006): g["b"].on((x0 + x1) / 2, (y0 + y1) / 2, z).face([(x0, y0, z + lift), (x1, y0, z + lift), (x1, y1, z + lift), (x0, y1, z + lift)], tone, (0, 0, 1))


SPINES = ("canvas#7b2a22@0.2", "canvas#35506a@0.2", "canvas#3d5a45@0.2", "canvas#c9b891@0.2", "canvas#5a4a42@0.2", "canvas#8a6240@0.2", "canvas#2f3a42@0.2", "canvas#b5512c@0.2")


def shelf(g, name, x0, y0, x1, y1, z, high, st, material, face, seed=1, boxes=False):
    """A bookcase of which only the spines are drawn, and the tops of the books below the eye; `boxes` fills it with grey archive boxes."""
    import random
    crew, q = g["CREW"], random.Random(seed); along = x1 - x0 > y1 - y0; long, deep = (x1 - x0, y1 - y0) if along else (y1 - y0, x1 - x0); turn = {(0, 1): 0, (0, -1): PI, (1, 0): -HP, (-1, 0): HP}[face]
    p = g["kit"].panel(name, "parapet", "woodDoor", ((x0 + x1) / 2, (y0 + y1) / 2, z + high / 2), turn, 0, (long, high, deep), st, set=crew.set); m = p.mesh(((x0 + x1) / 2, (y0 + y1) / 2, z), True); a, d = long / 2, deep / 2; rows = max(2, round(high / 0.38)); step = (high - 0.12) / rows
    m.box((-a, -d, 0), (a, d - 0.2, high), material, "z- y+"); m.upright([(-a, 0.08), (a, 0.08), (a, high - 0.04), (-a, high - 0.04)], d - 0.2, "paint#241d18@0.2"); [m.box((min(s * a, s * (a - 0.03)), d - 0.2, 0), (max(s * a, s * (a - 0.03)), d, high), material, "z- y-") for s in (-1, 1)]; m.box((-a, d - 0.2, high - 0.04), (a, d, high), material, "x- x+ y-")
    for i in range(rows):
        zb = 0.08 + step * i; m.box((-a, d - 0.2, zb - 0.03), (a, d, zb), material, "x- x+ y- z-"); u = -a + 0.04
        while u < a - 0.06:
            if boxes: w, hh, o, tone = 0.3, step - 0.08, d - 0.03, q.choice(("canvas#8d8a7c@0.3", "canvas#7a7f7c@0.3", "canvas#a39a80@0.3"))
            else: w, hh, o, tone = q.uniform(0.07, 0.19), q.uniform(0.2, step - 0.07), d - 0.03 - 0.05 * q.random(), q.choice(SPINES)
            v = min(u + w, a - 0.04)
            if q.random() > 0.07: m.upright([(u + 0.003, zb), (v - 0.003, zb), (v - 0.003, zb + hh), (u + 0.003, zb + hh)], o, tone); zb + hh < 0.95 and m.quad((u, d - 0.2, zb + hh), (v, d - 0.2, zb + hh), (v, o, zb + hh), (u, o, zb + hh), "canvas#b5ab95@0.3", (0, 0, 1)); boxes and q.random() < 0.5 and m.upright([(u + 0.09, zb + 0.1), (v - 0.09, zb + 0.1), (v - 0.09, zb + 0.18), (u + 0.09, zb + 0.18)], o + 0.002, PAPER)
            u = v if q.random() > 0.05 else v + 0.12
    return p


def band(g, a, c, z, high, tone, gaps=()): P.tiles(g, a, c, z, high, gaps, tone)


def desk(crew, x, y, z, st, turn=0.0, screen=True, wood=OAK, papers=True):
    """A teacher's desk; whoever sits there looks along its +y."""
    m = crew.thing("desk", x, y, z, 1.6, 0.75, 0.75, st, turn); m.box((-0.8, -0.375, 0.71), (0.8, 0.375, 0.75), wood); [m.box((s * 0.56 - 0.21, -0.33, 0.04), (s * 0.56 + 0.21, 0.33, 0.71), STEEL_, "z- z+") for s in (-1, 1)]; m.box((-0.35, 0.3, 0.25), (0.35, 0.33, 0.71), STEEL_, "z-")
    if screen: lab.monitor(Frame(0, 0, 0), m, 0.35, 0.05, 0.75, on=False)
    if papers: q = crew.rnd; [m.box((u, -0.2 + 0.04 * i, 0.75), (u + 0.21, 0.09 + 0.04 * i, 0.765 + 0.02 * q.randint(0, 3)), PAPER, "z-") for i, u in enumerate((-0.7, -0.35))]
    P.chair(crew.on(x, y, z, turn), 0, -0.75, 0, 0.15, STEEL_, "canvas#5d4a3a@0.3"); return m


def sofa(crew, x, y, z, st, turn=0.0, w=2.0, tone=ORANGE):
    m = crew.thing("sofa", x, y, z, w, 0.85, 0.75, st, turn); a = w / 2; m.box((-a, -0.42, 0.14), (a, 0.42, 0.42), tone, "z-"); m.box((-a, -0.42, 0.42), (a, -0.2, 0.75), tone, "z-"); [m.box((s * (a - 0.1) - 0.03, t * 0.33 - 0.03, 0), (s * (a - 0.1) + 0.03, t * 0.33 + 0.03, 0.14), WAL, "z- z+") for s in (-1, 1) for t in (-1, 1)]; return m


def low_table(crew, x, y, z, st, turn=0.0, w=1.1, d=0.6, wood=WAL):
    m = crew.thing("lowtable", x, y, z, w, d, 0.42, st, turn); a, b = w / 2, d / 2; m.box((-a, -b, 0.37), (a, b, 0.42), wood); [m.box((s * (a - 0.07) - 0.025, t * (b - 0.07) - 0.025, 0), (s * (a - 0.07) + 0.025, t * (b - 0.07) + 0.025, 0.37), STEEL_, "z- z+") for s in (-1, 1) for t in (-1, 1)]; m.box((-0.3, -0.12, 0.42), (-0.05, 0.16, 0.44), "canvas#35506a@0.2", "z-"); m.lathe([(0.03, 0.42), (0.04, 0.52), (0.0, 0.44)], (0.25, 0.05, 0), WHITE, 7); return m


def lockers(crew, x, y, z, st, turn, n=4, tone="paint#5d6f74@0.25", door="paint#6a7d82@0.2"):
    m = crew.thing("lockers", x, y, z, n * 0.4, 0.42, 1.85, st, turn, build="metalSheet"); a = n * 0.2; m.box((-a, -0.21, 0), (a, 0.19, 1.85), tone, "z- y-")
    for i in range(n): u = -a + i * 0.4; m.box((u + 0.015, 0.19, 0.08), (u + 0.385, 0.21, 1.82), door, "y- z-"); m.box((u + 0.3, 0.21, 0.9), (u + 0.33, 0.225, 1.02), INOX2, "y-")


def lesson(g, x0, x1, y0, y1, z, st, rows, wide, name, top="planks#b89566@0.15", seat="paint#50565c@0.15", board="y+"):
    """A classroom that looks at its board: tables for two with chairs, a desk, notices, lamps. Some chairs stand crooked."""
    b, crew, r = g["b"], g["CREW"], g["CREW"].rnd; cx = (x0 + x1) / 2; s = 1 if board == "y+" else -1; wall = y1 if s > 0 else y0; back = y0 if s > 0 else y1
    a, c = (cx - 2.3, wall - s * 0.02), (cx + 2.3, wall - s * 0.02); b.board((cx, wall - s * 1.0, z), *((c, a) if s > 0 else (a, c)), z + 0.95, z + 2.2); desk(crew, cx + 1.9, wall - s * 1.6, z, st, PI if s > 0 else 0)
    for i in range(rows):
        for k in range(wide):
            x, y = cx + (k - (wide - 1) / 2) * ((x1 - x0 - 1.6) / wide), wall - s * (3.5 + 1.55 * i); m = crew.thing("table", x, y, z, 1.5, 0.6, 0.74, st, 0.0); m.box((-0.75, -0.3, 0.7), (0.75, 0.3, 0.74), top); [m.box((q * 0.62 - 0.02, -0.03, 0.04), (q * 0.62 + 0.02, 0.03, 0.7), STEEL_, "z- z+") or m.box((q * 0.62 - 0.03, -0.27, 0), (q * 0.62 + 0.03, 0.27, 0.04), STEEL_, "z-") for q in (-1, 1)]
            for q in (-0.38, 0.38): b.chair(x + q, y - s * 0.62, z, (PI if s > 0 else 0) + PI + r.uniform(-0.25, 0.25), seat)
            if r.random() < 0.4: m.box((-0.5, -0.12, 0.74), (-0.28, 0.17, 0.76), r.choice((PAPER, "canvas#35506a@0.2", "canvas#7b2a22@0.2")), "z-")
    return cx


# ---- Lowest level: the children.
def lowest(g):
    b, crew, L, KIDS = g["b"], g["CREW"], g["L"], g["KIDS"]; r = crew.rnd; H = L + 4.1; D = g["D"]; w = lambda n, a, c, doors=(), look=KIDS, **m: P.split(g, "a" + n, a, c, L, H, 0, doors, look, step=5.0, **m)
    w("1", (9.0, 6.1), (9.0, 20.0), [D(11.0, 1.3)]); w("2", (27.6, 6.1), (27.6, 20.0), [D(3.4, 1.2)]); w("3", (0.2, 6.1), (0.2, 12.4)); w("4", (-21.0, 6.1), (-21.0, 12.3), [D(4.6, 1.3)]); w("5", (-7.0, 6.1), (-7.0, 12.3), [D(4.4, 1.2)]); w("6", (18.95, 0.35), (18.95, 3.4)); w("7", (27.7, 0.35), (27.7, 3.4)); w("8", (32.2, 0.35), (32.2, 3.4), [D(1.2, 1.1, leaf=None)])
    mirror(g, 23.0, 6.1, 20.0, 10.2, 15.8, L, H, 0, "m0", KIDS, dark=1, door=17.8)
    # The model classroom: half-size furniture, everything named on a card.
    circle = lambda m, x, y, rad, tone, up, n=24: m.face([(x + rad * math.cos(2 * PI * i / n), y + rad * math.sin(2 * PI * i / n), up) for i in range(n)], tone, (0, 0, 1)); m = b.on(19.2, 16.8, L)
    for i, rad in enumerate((1.75, 1.45, 1.15, 0.85, 0.5)): circle(m, 19.2, 16.8, rad, RAINBOW[i].replace("paint", "carpet"), L + 0.006 + i * 0.002)
    for i, (x, y) in enumerate(((11.6, 9.6), (15.0, 8.9), (18.4, 9.8), (12.2, 13.2), (15.9, 12.7))):
        m = crew.thing("tinytable", x, y, L, 1.1, 1.1, 0.5, 0); m.lathe([(0.56, 0.46), (0.58, 0.5), (0.0, 0.5)], (0, 0, 0), OAK, 14); m.tube((0, 0, 0.02), (0, 0, 0.46), 0.05, RAINBOW[i], 7, caps=False); m.lathe([(0.3, 0), (0.05, 0.05)], (0, 0, 0), RAINBOW[i], 9)
        for k in range(4): a = k * HP + 0.4 + r.uniform(-0.25, 0.25); t = P.Turned(m, (0.82 * math.cos(a), 0.82 * math.sin(a), 0), a + HP + r.uniform(-0.3, 0.3), 0.62); P.chair(t, 0, 0, 0, 0, RAINBOW[(i + k) % 6])
        for k in range(5): a = r.uniform(0, 6.28); q = r.uniform(0.1, 0.42); m.box((q * math.cos(a) - 0.04, q * math.sin(a) - 0.04, 0.5), (q * math.cos(a) + 0.04, q * math.sin(a) + 0.04, 0.5 + 0.08 * r.randint(1, 2)), RAINBOW[r.randint(0, 5)], "z-")
        m.box((-0.25, 0.08, 0.5), (0.0, 0.28, 0.505), PAPER, "z-")
    m = crew.thing("tent", 21.3, 18.5, L, 1.7, 1.7, 2.3, 0, build="railing"); ring = [(0.95 * math.cos(PI * i / 4 + PI / 8), 0.95 * math.sin(PI * i / 4 + PI / 8), 0) for i in range(8)]; top = (0, 0, 2.1)
    for i in range(8):
        p, q = ring[i], ring[(i + 1) % 8]; mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0)
        if i in (4, 5): m.face([tuple(p[k] * 0.35 + top[k] * 0.65 for k in range(3)), tuple(q[k] * 0.35 + top[k] * 0.65 for k in range(3)), top], "canvas#e8dcc0@0.2", mid); m.face([tuple(q[k] * 0.35 + top[k] * 0.65 for k in range(3)), tuple(p[k] * 0.35 + top[k] * 0.65 for k in range(3)), top], "canvas#cfc09c@0.2", tuple(-v for v in mid)); continue
        for o in (1, -1): m.face([p, q, top], "canvas#e8dcc0@0.2" if i % 2 else "canvas#c9583a@0.2", tuple(v * o for v in mid))
    [m.tube(p, (-p[0] * 0.12, -p[1] * 0.12, 2.35), 0.02, OAK, 5) for p in ring[::2]]; [m.box((u - 0.22, v - 0.16, 0), (u + 0.22, v + 0.16, 0.14), c, "z-") for u, v, c in ((0.3, 0.3, "canvas#5f8fb5@0.2"), (0.1, -0.35, "canvas#e0b43c@0.2"), (-0.25, 0.1, "canvas#6f9a4a@0.2"))]; crew.lamp(21.2, 18.4, L + 0.9, "#ffcf8a", 160, 3, "children")
    for i, ch in enumerate("ABCDEFGHIJKLMNOPQRSTUVWX"):  # letters along two walls, each on its card
        x, y, f = (9.12, 6.9 + i * 0.72, (1, 0)) if i < 12 else (9.9 + (i - 12) * 1.02, 6.12, (0, 1))
        if i in (12 + 2, 12 + 10) or (i < 12 and abs(y - 17.1) < 0.9): x, y, f = 22.88, 6.8 + (i % 7) * 0.45, (-1, 0)
        n, at, rt = b.hung(x, y, L + 2.35, f, 0.42, 0.5, WHITE, RAINBOW[i % 6], 0.012); n.text(ch, at(0, 0.11, 0.014), 0.3, "paint#fbf6e6@0.02", 0.002, right=rt, fit=0.4)
    m = crew.thing("cubbies", 9.35, 13.2, L, 3.2, 0.4, 1.1, 0, -HP); m.box((-1.6, -0.2, 0), (1.6, 0.1, 1.1), OAK, "z- y+"); m.box((-1.6, 0.0, 1.06), (1.6, 0.2, 1.1), OAK); [m.box((-1.6 + i * 0.4 - 0.012, 0.0, 0), (-1.6 + i * 0.4 + 0.012, 0.2, 1.06), OAK, "z- z+") for i in range(9)]; m.box((-1.6, 0.0, 0.5), (1.6, 0.2, 0.53), OAK); [m.box((-1.52 + i * 0.4, 0.0, 0.53 * (i % 2)), (-1.26 + i * 0.4, 0.17, 0.53 * (i % 2) + 0.3), RAINBOW[i % 6].replace("paint", "canvas"), "z-") for i in range(8) if i != 3]
    a, c = (18.8, 19.98), (14.6, 19.98); b.board((16.7, 19, L), a, c, L + 0.6, L + 1.7, "paint#3f5f4c@0.25", OAK); n = b.on(16.7, 19.4, L); n.text("GOOD MORNING", (16.7, 19.96, L + 1.3), 0.2, "paint#e9e4d2@0.2", 0.002, right=(-1, 0, 0), fit=3.4); n.text("TODAY IS FRIDAY", (16.7, 19.96, L + 0.9), 0.14, "paint#e0b43c@0.2", 0.002, right=(-1, 0, 0), fit=3.4)
    for x in (10.6, 12.2): m = crew.thing("easel", x, 18.6, L, 0.7, 0.5, 1.15, 0, 0.2, build="railing"); [m.face([(-0.32, o * 0.2, 0.3), (0.32, o * 0.2, 0.3), (0.32, o * 0.03, 1.12), (-0.32, o * 0.03, 1.12)], "paint#f3efe2@0.1", (0, o, 0.2)) for o in (1, -1)]; [m.beam((s * 0.33, o * 0.25, 0), (s * 0.33, 0, 1.15), 0.03, 0.03, OAK, up=(1, 0, 0)) for s in (-1, 1) for o in (-1, 1)]; m.box((-0.2, 0.135, 0.62), (0.05, 0.15, 0.85), RAINBOW[int(x) % 6]); m.box((0.0, 0.12, 0.72), (0.18, 0.145, 0.95), RAINBOW[(int(x) + 2) % 6])
    m = crew.thing("toykitchen", 22.6, 8.6, L, 1.7, 0.42, 0.85, 0, HP); m.box((-0.85, -0.2, 0), (0.85, 0.2, 0.6), SUN, "z-"); m.box((-0.85, -0.21, 0.6), (0.85, 0.21, 0.63), WHITE); m.box((-0.85, -0.2, 0.63), (0.85, -0.16, 0.85), TEAL, "z-"); [m.lathe([(0.09, 0.632), (0.0, 0.636)], (u, 0, 0), DARK, 10) for u in (-0.6, -0.3)]; m.box((0.2, 0.2, 0.1), (0.7, 0.21, 0.5), WHITE)
    m = g["CREW"].over(16.0, 10.5, L + 3.0); [m.lathe([(0.0, -0.06), (0.32, 0.0), (0.0, 0.06)], (u, v, 0), RAINBOW[k], 8) or m.beam((u, v, 0.05), (u, v, 1.1), 0.006, 0.006, DARK, caps=False) for k, (u, v) in enumerate(((-4.2, 1.0), (-2.4, -2.0), (0.4, 2.0), (1.6, -1.4), (3.6, 0.8)))]
    lamps(g, [(11.4, 9.2), (15.4, 9.2), (19.6, 9.2), (11.4, 15.6), (15.4, 15.6), (20.2, 15.0)], L, "children", 1.2, 1.2, 1200, 10, "#ffeccb"); plate = lambda x, y, f, words, zz=L, ww=0.5, hh=0.2: P.plate(crew, x, y, zz + 1.6, f, words, ww, hh, "paint#2f3a42@0.08")
    plate(13.0, 5.88, (0, -1), ["MODEL", "CLASSROOM"], hh=0.26); plate(25.9, 5.88, (0, -1), ["OBSERVERS", "QUIET PLEASE"], hh=0.26); plate(34.2, 5.88, (0, -1), ["PLAY ROOM"])
    # Behind the glass: two rows of chairs on a step, a counter for notes, a dim red lamp.
    m = crew.thing("noteshelf", 23.55, 13.0, L, 5.4, 0.42, 0.95, 0, HP); m.box((-2.7, -0.2, 0.9), (2.7, 0.2, 0.95), WAL); [m.box((u - 0.03, -0.18, 0), (u + 0.03, 0.18, 0.9), STEEL_, "z- z+") for u in (-2.5, 0, 2.5)]; [m.box((u, -0.12, 0.95), (u + 0.21, 0.14, 0.965), PAPER, "z-") for u in (-2.0, -0.6, 0.9, 1.9)]; [P.stool(b.on(24.3, y, L), 24.3, y, L, 0.68, 0.17, "canvas#3a4148@0.3") for y in (10.9, 12.1, 13.3, 14.7)]
    m = crew.thing("tapes", 27.2, 14.6, L, 2.4, 0.45, 2.0, 0, HP, build="metalSheet"); m.box((-1.2, -0.22, 0), (1.2, 0.18, 2.0), "paint#2f3538@0.2", "z-"); [m.lathe([(0.0, 0), (0.19, 0), (0.19, 0.02), (0.0, 0.03)], (0, 0, 0), INOX2, 3) for _ in ()]; [m.box((-1.1 + i * 0.75, 0.18, 0.25 + j * 0.62), (-0.45 + i * 0.75, 0.21, 0.75 + j * 0.62), ("paint#55606a@0.15", "paint#7f8a8c@0.15")[(i + j) % 2], "y-") for i in range(3) for j in range(3)]
    for y in (11.8, 14.2): crew.lamp(25.4, y, L + 2.6, "#ff9a70", 240, 6, "observers")
    rows = [(25.6, y) for y in (10.4, 11.3, 12.2, 13.1)]; [b.chair(x, y, L, -HP, "canvas#3a4148@0.3") for x, y in rows]
    # The play room: soft blocks, a slide, hopscotch, a painted hill along the wall.
    m = crew.thing("slide", 34.9, 10.6, L, 1.0, 3.2, 1.7, 0); m.box((-0.5, -1.6, 1.1), (0.5, -0.7, 1.18), TEAL); [m.box((s * 0.45 - 0.04, v - 0.04, 0), (s * 0.45 + 0.04, v + 0.04, 1.7), SUN, "z-") for s in (-1, 1) for v in (-1.56, -0.74)]; [m.quad((-0.36, -0.7, 1.16 + o), (0.36, -0.7, 1.16 + o), (0.36, 1.5, 0.2 + o), (-0.36, 1.5, 0.2 + o), BRICKY, (0, 0, 1 if o >= 0 else -1)) for o in (0.0, -0.03)]; [m.beam((s * 0.38, -0.7, 1.22), (s * 0.38, 1.55, 0.24), 0.05, 0.14, SKY) for s in (-1, 1)]; [m.box((-0.42, -1.62, 0.28 * i), (0.42, -1.58, 0.28 * i + 0.05), OAK) for i in (1, 2, 3)]
    for i, (x, y, a, bb, hh) in enumerate(((29.2, 17.6, 1.2, 0.6, 0.6), (30.6, 18.2, 0.6, 0.6, 1.2), (31.9, 17.4, 1.2, 0.6, 0.6), (29.4, 18.6, 0.6, 0.6, 0.6), (30.5, 9.3, 0.9, 0.9, 0.45))): m = crew.thing("softblock", x, y, L, a, bb, hh, 0, 0.3 * (i % 3), build="woodDoor"); m.box((-a / 2, -bb / 2, 0), (a / 2, bb / 2, hh), RAINBOW[i].replace("paint", "canvas"), "z-")
    for i, (u, v) in enumerate(((0, 0), (0, 1), (-0.5, 2), (0.5, 2), (0, 3), (-0.5, 4), (0.5, 4), (0, 5))): x, y = 32.4 + u * 0.5, 12.0 + v * 0.5; rug(g, x - 0.23, y - 0.23, x + 0.23, y + 0.23, L, RAINBOW[i % 6]); b.on(x, y, L).text(str(i + 1), (x, y - 0.1, L + 0.009), 0.24, WHITE, 0.001, right=(1, 0, 0), up=(0, 1, 0), fit=0.4)
    hill = lambda x: 0.75 + 0.35 * math.sin(x * 0.9) + 0.2 * math.sin(x * 2.1); m = b.on(36.2, 13, L); [m.face([(36.62, y + 0.5, L), (36.62, y, L), (36.62, y, L + hill(y)), (36.62, y + 0.5, L + hill(y + 0.5))], GRASS, (-1, 0, 0)) for y in [6.4 + 0.5 * i for i in range(26)]]; m.face([(36.61, 17.2 + 0.55 * math.cos(-PI * i / 8), L + 2.2 + 0.55 * math.sin(PI * i / 8)) for i in range(16)], SUN, (-1, 0, 0)); [m.box((36.6, y, L + 0.9), (36.625, y + 0.7, L + 1.6), c, "x+") or m.face([(36.6, y + 0.8, L + 1.6), (36.6, y - 0.1, L + 1.6), (36.6, y + 0.35, L + 2.05)], BRICKY, (-1, 0, 0)) for y, c in ((8.4, SUN), (11.6, WHITE), (13.6, SKY))]
    [shelf(g, f"toys.{i}", x, 6.12, x + 1.6, 6.5, L, 1.1, 0, OAK, (0, 1), 40 + i) for i, x in enumerate((28.2, 30.0))]; lamps(g, [(30, 9), (34, 9), (30, 15.6), (34, 15.6)], L, "children", 1.2, 1.2, 1200, 10, "#ffeccb")
    # The lobby at the forecourt: pushchairs, coats in two heights, a board for parents.
    m = b.on(8.2, 12, L); [m.box((8.86, y0, L + h_), (8.9, y1, L + h_ + 0.1), OAK) for y0, y1, h_ in ((7.0, 11.8, 0.95), (7.0, 11.8, 1.6))]; [m.box((8.74, 7.2 + i * 0.4, L + 0.5 + 0.6 * (i % 2)), (8.86, 7.45 + i * 0.4, L + 1.0 + 0.62 * (i % 2)), RAINBOW[i % 6].replace("paint", "canvas"), "") for i in range(11) if i % 4 != 3]
    b.cork(6.9, 19.98, L, (0, -1), 1.8, 1.1, 3); b.poster(0.32, 17.6, L, (1, 0), ["PARENTS"], ["PLEASE WAIT HERE", "CHILDREN OUT AT NOON", "NO DOGS"], 0.7, 0.9, "paint#f0e4c0@0.1", "paint#2f6f6c@0.1"); sofa(crew, 0.75, 15.6, L, 0, -HP, 1.8, "canvas#4f8f8c@0.25"); low_table(crew, 2.1, 15.6, L, 0, HP)
    m = crew.thing("pushchairs", 7.6, 13.4, L, 1.2, 1.6, 1.0, 0, build="railing")
    for k in (-0.35, 0.35): m.face([(k - 0.2, -0.3, 0.45), (k + 0.2, -0.3, 0.45), (k + 0.2, 0.2, 0.4), (k - 0.2, 0.2, 0.4)], "canvas#35506a@0.3", (0, 0, 1)); m.face([(k - 0.2, -0.35, 0.45), (k + 0.2, -0.35, 0.45), (k + 0.2, -0.55, 0.9), (k - 0.2, -0.55, 0.9)], "canvas#35506a@0.3", (0, 1, 0.3)); [m.lathe([(0.11, -0.02), (0.11, 0.02)], (k + s * 0.2, v, 0.11), DARK, 8) for s in (-1, 1) for v in (-0.4, 0.4)]; [m.beam((k + s * 0.2, 0.42, 0.12), (k + s * 0.2, -0.7, 1.0), 0.025, 0.025, INOX2, caps=False) for s in (-1, 1)]
    rug(g, 1.2, 17.6, 3.8, 20.0, L, "carpet#3a3d3f@0.4"); lamps(g, [(5.6, 8.4), (6.0, 13.0), (3.0, 17.6), (6.6, 17.6)], L, "children", 0.6, 1.2, 900, 9); P.exit_sign(crew, 2.4, 19.98, L + 2.7, (0, -1)); P.extinguisher(crew, 8.88, 6.5, L, (-1, 0)); P.bin_(crew, 8.6, 19.6, L, 0, 1)
    # Corridor: one coloured band leads from door to door; pictures by children, hung at their height.
    for x0 in range(-24, 36, 4): rug(g, x0, 4.62, x0 + 4, 4.74, L, RAINBOW[(x0 // 4) % 6], 0.005)
    for i, x in enumerate((-22.6, -20.4, -13.9, -8.0, 1.0, 5.0, 9.0, 13.2)): kidpic(g, x, 3.61, L + 1.15, (0, 1), i, 3)
    for i, x in enumerate((-24.8, -13.6, 15.4, 28.8)): kidpic(g, x, 5.89, L + 1.15, (0, -1), i + 9, 2)
    lamps(g, [(x, 4.75) for x in range(-31, 36, 5)], L, "corridor low", 0.3, 1.3, 850, 8, "#fff0d6"); [P.exit_sign(crew, x, 4.75, L + 2.8, f) for x, f in ((-32.86, (1, 0)),)]; [P.extinguisher(crew, x, 5.88, L, (0, -1)) for x in (-18.4, 22.0)]
    # Porch hall: glass doors west, a bench round a post, a map of the building.
    m, at, rt = b.hung(-28.4, -3.18, L + 1.0, (0, 1), 2.6, 1.5, WAL, "paint#ece6d4@0.1"); [m.face([at(u0, v0, 0.034), at(u1, v0, 0.034), at(u1, v1, 0.034), at(u0, v1, 0.034)], c, (0, 1, 0)) for u0, v0, u1, v1, c in ((-1.0, 0.3, 0.2, 0.5, SUN), (-1.0, 0.5, 0.7, 0.7, SKY), (-0.6, 0.7, 1.0, 0.9, ORANGE), (0.1, 0.9, 1.0, 1.1, GRASS))]; m.text("YOU ARE HERE", at(-0.55, 0.14, 0.035), 0.09, BRICKY, 0.002, right=rt, fit=1.2); m.text("EDUCATION", at(0, 1.24, 0.035), 0.16, DARK, 0.002, right=rt, fit=2.3)
    for x, y in ((-26.2, -1.6), (-26.2, 1.4)): m = crew.thing("bench", x, y, L, 1.8, 0.45, 0.45, 0, HP); m.box((-0.9, -0.22, 0.39), (0.9, 0.22, 0.45), OAK); [m.box((s * 0.7 - 0.04, -0.2, 0), (s * 0.7 + 0.04, 0.2, 0.39), STEEL_, "z- z+") for s in (-1, 1)]
    rug(g, -33.0, -1.8, -30.4, 0.8, L, "carpet#3a3d3f@0.4"); lamps(g, [(-31, -1.4), (-27, -1.4), (-31, 2.2), (-27, 2.2)], L, "corridor low", 1.2, 1.2, 900, 9); lockers(crew, -24.4, -2.2, L, 0, HP, 5, "paint#4f8f8c@0.2", "paint#6aa8a4@0.15"); P.exit_sign(crew, -33.0 + 0.14, -0.6, L + 2.95, (1, 0))
    for a, c, gaps in (((36.6, 19.9), (9.1, 19.9), ()), ((8.9, 19.9), (0.45, 19.9), [(5.5, 7.5)]), ((0.43, 19.8), (0.43, 12.6), ()), ((-7.1, 12.12), (-20.9, 12.12), ()), ((-21.1, 12.12), (-32.8, 12.12), [(6.2, 7.8)]), ((-32.86, 12.1), (-32.86, 1.0), ()), ((-32.86, -1.95), (-32.86, -3.2), ())): band(g, a, c, L, 1.05, "paint#e3b867@0.12", gaps)
    for i, (x, y, f) in enumerate(((18.4, 6.13, (0, 1)), (27.48, 18.6, (-1, 0)), (27.72, 7.4, (1, 0)), (9.12, 19.0, (1, 0)), (8.88, 14.2, (-1, 0)), (-6.88, 8.0, (1, 0)))): kidpic(g, x, y, L + 1.25, f, 30 + i, 3); kidpic(g, x, y, L + 1.68, f, 40 + i, 3)
    b.poster(0.44, 13.8, L, (1, 0), ["LOST"], ["ONE RED BOOT", "ONE BEAR"], 0.6, 0.8, "paint#f0e4c0@0.1", "paint#8c4a3a@0.1")
    workshop_wing(g); washrooms(g, L, 0, "low")


def kidpic(g, x, y, z, face, seed, n):
    """Drawings by five-year-olds: a house, a sun, somebody with very long arms."""
    import random
    q = random.Random(seed); s = (-face[1], face[0]); m = g["b"].on(x + face[0] * 0.5, y + face[1] * 0.5, z - 1); f = (*face, 0)
    for i in range(n):
        at = lambda u, v, d=0.0: (x + s[0] * (i * 0.5 + u) + face[0] * (0.006 + d), y + s[1] * (i * 0.5 + u) + face[1] * (0.006 + d), z + v + 0.03 * (i % 2)); put = lambda pts, c, d: m.face([at(u, v, d) for u, v in pts], c, f); put([(0, 0), (0.42, 0), (0.42, 0.32), (0, 0.32)], PAPER, 0); put([(0.02, 0.02), (0.4, 0.02), (0.4, 0.09), (0.02, 0.09)], GRASS, 0.002); c = q.choice(RAINBOW); u = q.uniform(0.05, 0.16); put([(u, 0.08), (u + 0.14, 0.08), (u + 0.14, 0.19), (u, 0.19)], c, 0.003); put([(u - 0.02, 0.19), (u + 0.16, 0.19), (u + 0.07, 0.27)], q.choice(RAINBOW), 0.003); a, e = 0.34, 0.25; put([(a + 0.04 * math.cos(k), e + 0.04 * math.sin(k)) for k in (0, 1.05, 2.1, 3.14, 4.19, 5.24)], SUN, 0.003)


def workshop_wing(g):
    """Under the terrace: the wood shop, the music room, the boiler and the store of chairs."""
    b, crew, L = g["b"], g["CREW"], g["L"]; r = crew.rnd
    for x in (-31.4, -24.2):
        m = crew.thing("workbench", x, 9.0, L, 2.4, 1.0, 0.88, 0, HP); m.box((-1.2, -0.5, 0.78), (1.2, 0.5, 0.88), "lumber#a47e50@0.4"); [m.box((s * 1.0 - 0.06, t * 0.38 - 0.06, 0), (s * 1.0 + 0.06, t * 0.38 + 0.06, 0.78), "lumber#8a6a44@0.4", "z- z+") for s in (-1, 1) for t in (-1, 1)]; m.box((-1.0, -0.4, 0.2), (1.0, 0.4, 0.24), "lumber#8a6a44@0.4"); m.box((0.9, 0.5, 0.62), (1.15, 0.6, 0.86), "steel#5d6b6e@0.4")
        for i in range(4): u = r.uniform(-0.9, 0.5); m.box((u, -0.35 + 0.17 * i, 0.88), (u + r.uniform(0.3, 0.6), -0.27 + 0.17 * i, 0.91), OAK, "z-")
    m = crew.thing("bandsaw", -22.0, 11.5, L, 0.7, 0.6, 1.8, 0, PI, build="metalSheet"); m.box((-0.3, -0.25, 0), (0.3, 0.25, 0.85), "paint#58705d@0.35", "z-"); m.box((-0.35, -0.3, 0.85), (0.35, 0.3, 0.9), INOX2); m.box((-0.3, -0.2, 0.9), (-0.14, 0.2, 1.4), "paint#58705d@0.35"); m.box((-0.32, -0.22, 1.35), (0.28, 0.22, 1.8), "paint#58705d@0.35"); m.box((0.1, 0, 0.9), (0.11, 0.02, 1.35), INOX)
    m, at, rt = b.hung(-33.1, 9.4, L + 1.0, (1, 0), 3.0, 1.3, "lumber#8a6a44@0.3", "osb#c0a070@0.2"); q = "steel#8f9496@0.3"
    for i in range(9): u = -1.3 + i * 0.32; k = 0.24 + 0.05 * (i * 5 % 4); m.box(*[tuple(f(p, s) for p, s in zip(at(u, 1.1 - k, 0.034), at(u + 0.04, 1.1, 0.06))) for f in (min, max)], OAK if i % 2 else BRICKY); m.box(*[tuple(f(p, s) for p, s in zip(at(u - 0.06, 1.1 - k - 0.1, 0.036), at(u + 0.1, 1.1 - k, 0.055))) for f in (min, max)], q)
    n = crew.thing("lumber", -26.4, 6.45, L, 2.8, 0.55, 1.9, 0, build="woodPost"); [n.box((s * 1.2 - 0.04, -0.27, 0), (s * 1.2 + 0.04, 0.27, 1.9), STEEL_, "z-") for s in (-1, 1)]; [n.box((-1.35 + 0.03 * (i % 3), -0.22, 0.3 + 0.5 * k + 0.05 * (i // 4)), (1.3 - 0.05 * (i % 4), -0.22 + 0.1 * (i % 4 + 1), 0.345 + 0.5 * k + 0.05 * (i // 4)), ("lumber#c0986a@0.3", "lumber#a47e50@0.3")[i % 2]) for k in range(3) for i in range(7)]
    lamps(g, [(-31, 9), (-27, 9), (-23, 9)], L, "wood shop", 0.3, 1.4, 1000, 9, "#eef3ff"); P.plate(crew, -30.6, 5.88, L + 1.6, (0, -1), ["WOOD SHOP"], 0.5, 0.18); P.exit_sign(crew, -28.1, 12.08, L + 2.75, (0, -1)); P.extinguisher(crew, -26.4, 12.08, L, (0, -1))
    # Music: an upright piano, stands in a half circle, small drums, waves of felt on the wall.
    m = crew.thing("piano", -20.5, 9.2, L, 1.5, 0.6, 1.2, 0, -HP); m.box((-0.75, -0.3, 0), (0.75, 0.05, 1.2), "planks#3a2418@0.1", "z-"); m.box((-0.75, 0.05, 0.6), (0.75, 0.32, 0.72), "planks#3a2418@0.1"); m.box((-0.68, 0.1, 0.72), (0.68, 0.29, 0.735), WHITE, "z-"); [m.box((-0.62 + i * 0.09, 0.1, 0.735), (-0.58 + i * 0.09, 0.2, 0.75), DARK, "z-") for i in range(14) if i % 7 not in (2, 6)]; P.stool(b.on(-19.5, 9.2, L), -19.6, 9.2, L, 0.5, 0.2, "canvas#6b2226@0.2")
    for i in range(9):
        a = -1.2 + i * 0.3; x, y = -16.2 + 3.4 * math.cos(a), 9.3 + 2.5 * math.sin(a); b.chair(x, y, L, a - HP, RAINBOW[i % 6])
        if i % 2 == 0: m = b.on(x - 0.6 * math.cos(a), y - 0.6 * math.sin(a), L); u, v = x - 0.62 * math.cos(a), y - 0.62 * math.sin(a); m.tube((u, v, L), (u, v, L + 0.95), 0.012, STEEL_, 4, caps=False); s = (-math.sin(a) * 0.23, math.cos(a) * 0.23); [m.face([(u - s[0], v - s[1], L + 0.92), (u + s[0], v + s[1], L + 0.92), (u + s[0] - 0.1 * math.cos(a), v + s[1] - 0.1 * math.sin(a), L + 1.22), (u - s[0] - 0.1 * math.cos(a), v - s[1] - 0.1 * math.sin(a), L + 1.22)], c, (o * math.cos(a), o * math.sin(a), 0.3)) for o, c in ((1, PAPER), (-1, STEEL_))]
    for i, (x, y, q, hh) in enumerate(((-8.3, 11.3, 0.3, 0.7), (-8.9, 11.8, 0.2, 0.55), (-7.9, 10.5, 0.24, 0.45))): m = crew.thing("drum", x, y, L, 2 * q, 2 * q, hh, 0, build="woodDoor"); m.lathe([(q * 0.8, 0), (q, hh - 0.08), (q, hh), (0, hh)], (0, 0, 0), RAINBOW[i], 12); m.lathe([(q * 0.98, hh + 0.004), (0, hh + 0.004)], (0, 0, 0), "canvas#e6d8bd@0.2", 12)
    for i in range(6): m, at, rt = b.hung(-19.4 + i * 1.5, 12.08, L + 2.6, (0, -1), 1.3, 0.8, RAINBOW[i], RAINBOW[i].replace("paint", "canvas"), 0.06)
    lamps(g, [(-18.4, 9.2), (-14, 9.2), (-9.6, 9.2)], L, "children", 1.2, 1.2, 1100, 10, "#ffeccb"); P.plate(crew, -17.8, 5.88, L + 1.6, (0, -1), ["MUSIC"], 0.4, 0.18)
    # Boiler and stacked chairs.
    m = crew.thing("boiler", -5.2, 11.0, L, 1.6, 1.4, 1.7, 0, PI, build="metalSheet"); m.box((-0.8, -0.7, 0.1), (0.8, 0.7, 1.6), "paint#7a8c78@0.35", "z-"); m.box((-0.5, 0.7, 0.4), (0.5, 0.74, 1.1), "steel#4a4f50@0.4"); m.tube((0, 0, 1.6), (0, 0, 4.0), 0.17, "steel#9a9d9c@0.3", 9); [m.tube((s * 0.6, -0.3, 1.6), (s * 0.6, -0.3, 3.3), 0.06, c, 7) for s, c in ((-1, BRICKY), (1, SKY))]; m = b.on(-1.2, 11.4, L); [P.stack_chairs(m, -2.9 + i * 0.62, 11.8, L, 5 + i % 2) for i in range(4)]; P.rack(crew, -0.25, 8.4, L, 0, HP, 2.0, load="boxes"); lamps(g, [(-3.6, 9.2)], L, "wood shop", 0.3, 1.4, 700, 8, "#eef3ff"); P.plate(crew, -4.1, 5.88, L + 1.6, (0, -1), ["STAFF ONLY"], 0.44, 0.16)


def mirror(g, x, y0, y1, m0, m1, z, top, st, name, look, dark=1, door=None):
    """A wall along y with a one-way mirror in it: from the bright side a mirror, from the dark side (`dark` = +1 for +x) a window."""
    b, kit = g["b"], g["kit"]; D = g["D"]; a = P.split(g, name + "a", (x, y0), (x, m0), z, top, st, [], look); doors = [D(door - m1, 1.1)] if door else []; c = P.split(g, name + "b", (x, m1), (x, y1), z, top, st, doors, look); low = b.partition(f"in.{name}c", (x, m0), (x, m1), z, z + 0.92, st, [], 0.16, looks=look, step=6, plain=True); k = 2 if m1 - m0 > 4 else 1; l = (m1 - m0) / k
    for i in range(k):
        yy = m0 + l * (i + 0.5); p = kit.panel(f"in.{name}.glass{i}", "window", "glass", (x, yy, z + 1.62), HP, 0, (l, 1.4, 0.06), st, supports=low[0].name); q = p.mesh((x, yy, z), True); e = l / 2 - 0.04; q.upright([(-e, 0.98), (e, 0.98), (e, 2.28), (-e, 2.28)], dark * 0.02, "steel#a9b9bd@0.0", dark); q.upright([(-e, 0.98), (e, 0.98), (e, 2.28), (-e, 2.28)], -dark * 0.02, "glass#5b6a70", -dark); [q.box((min(s * l / 2, s * e), -0.09, 0.92), (max(s * l / 2, s * e), 0.09, 2.32), WAL) for s in (-1, 1)]; [q.box((-l / 2, -0.09, v), (l / 2, 0.09, v + 0.05), WAL) for v in (0.92, 2.27)]
    b.partition(f"in.{name}d", (x, m0), (x, m1), z + 2.32, top, st, [], 0.16, looks=type(look)(look.wall, None, None, look.trim, look.door, None), step=6, supports=f"{a[-1].name},{c[0].name}")


def washrooms(g, z, st, circuit):
    """Off the east stair, the same on three floors: two tiled rooms, and a cupboard at the other end."""
    b, crew = g["b"], g["CREW"]
    for x0, x1, tag, s in ((27.8, 32.1, "WOMEN", 1), (32.3, 36.65, "MEN", -1)):
        P.plate(crew, (28.7, 35.7)[s < 0], 3.61, z + 1.6, (0, 1), [tag], 0.36, 0.15); xx = x0 + 0.9 if s > 0 else x1 - 0.9; P.tiles(g, (x0, 0.31), (x1, 0.31), z, 1.9)
        m = crew.thing("basins", xx, 0.62, z, 1.5, 0.5, 0.86, st, 0, build="metalSheet"); m.box((-0.75, -0.25, 0.74), (0.75, 0.25, 0.86), "granite#8d8a83@0.1"); [m.lathe([(0.17, 0.865), (0.1, 0.8), (0.0, 0.79)], (v, 0.02, 0), WHITE, 9) or m.tube((v, -0.18, 0.86), (v, -0.1, 1.04), 0.015, INOX, 5) for v in (-0.36, 0.36)]; m.upright([(-0.7, 1.1), (0.7, 1.1), (0.7, 1.8), (-0.7, 1.8)], -0.27, "steel#a9b9bd@0.0")
        for k in range(2): u = (31.6 - k * 1.05) if s > 0 else (32.85 + k * 1.05); m = crew.thing("cubicle", u, 0.95, z, 0.98, 1.2, 1.95, st, 0, build="metalSheet"); m.box((-0.49, 0.57, 0.15), (0.49, 0.6, 1.95), TEAL); [m.box((min(q * 0.49, q * 0.46), -0.58, 0.15), (max(q * 0.49, q * 0.46), 0.57, 1.95), "paint#6aa8a4@0.15") for q in (-1, 1)]; m.box((-0.3, 0.6, 0.95), (-0.24, 0.62, 1.1), INOX2)
        crew.lamp((x0 + x1) / 2, 2.0, z + 3.0, "#eef3ff", 420, 6, circuit)
    m = b.on(17.6, 1.4, z); P.bucket(m, 17.2, 1.0, z); P.rack(crew, 18.6, 1.6, z, st, HP, 1.7, load="stores"); crew.lamp(17.7, 2.2, z + 3.0, "#ffe9c8", 260, 5, circuit)


def stairs(g):
    """Rails round the wells, a number on every landing."""
    b, crew, IR = g["b"], g["CREW"], g["IR"]; F1, F2, F3 = g["F1"], g["F2"], g["F3"]; H1, H2, H3 = g["H1"], g["H2"], g["H3"]
    for k, z in ((1, F1), (2, F2), (3, F3)):
        x0, y0, x1, y1 = H1; rail = lambda n, a, c: b.rail(f"well.{k}{n}", a, c, z, k, 1.05, IR); rail("a", (x0 - 0.05, y0 + 0.25), (x0 - 0.05, y1)); rail("b", (x1 + 0.05, y0 + 0.25), (x1 + 0.05, y1)); rail("c", (x0 - 0.05, y1 + 0.05), (x1 + 0.05, y1 + 0.05))
    for i, (a, c) in enumerate((((H3[0] - 0.05, H3[1]), (H3[0] - 0.05, H3[3])), ((H3[2] + 0.05, H3[1]), (H3[2] + 0.05, H3[3])), ((H3[0], H3[3] + 0.05), (H3[2], H3[3] + 0.05)))): b.rail(f"well.h{i}", a, c, F2, 1, 1.05, dict(top="planks#a87c50@0.1", bars="steel#2c2d2f@0.35", steel=True))
    for k, z in enumerate((g["L"], F1, F2, F3)):
        m, at, rt = b.hung(26.4, 0.32, z + 1.5, (0, 1), 0.8, 0.8, DARK, (SUN, "paint#6f8a78@0.15", ORANGE, BRICKY)[k], 0.02); m.text(str(k + 1), at(0, 0.18, 0.022), 0.45, WHITE, 0.003, right=rt, fit=0.4); crew.lamp(25.6, 1.9, z + 3.2, "#fff0d6", 700, 8, "stairs"); crew.lamp(2.1, 8.6, z + 3.2, "#fff0d6", 500, 7, "stairs")


# ---- First level: no daylight in the middle.
def first(g):
    b, crew, F1, QUIET, BLOCKY = g["b"], g["CREW"], g["F1"], g["QUIET"], g["BLOCKY"]; r = crew.rnd; H = F1 + 4.1; D = g["D"]; w = lambda n, a, c, st=0, doors=(), look=QUIET, **m: P.split(g, "b" + n, a, c, F1, H, st, doors, look, step=5.0, **m); OPEN = dict(leaf=None)
    # The maze: a loop of corridors round the interview rooms, the studio, the archive.
    w("1", (-24.0, -3.3), (-24.0, 3.4), 0, [D(4.4, 1.4)]); w("2", (-13.4, -3.3), (-13.4, 3.4), 0, [D(5.4, 1.2)]); w("3", (-13.3, -4.3), (-6.6, -4.3)); w("4", (-6.6, -18.0), (-6.6, -4.3), 0, [D(12.0, 1.3)]); w("5", (-4.4, -7.1), (-4.4, 3.4), 0, [D(2.4, 1.2)]); w("6", (-4.4, -7.1), (16.4, -7.1), 0, [D(6.2, 1.2), D(10.4, 1.2), D(17.6, 1.2)]); w("7", (-6.5, -9.4), (16.4, -9.4), 0, [D(4.6, 1.3), D(12.6, 1.3), D(20.6, 1.3)]); w("8", (2.5, -18.0), (2.5, -9.5), 0, [D(3.0, 1.2)]); w("9", (8.0, -7.0), (8.0, 3.4), 0, [D(8.4, 1.2)]); w("k", (-13.3, -18.05), (-13.3, -4.4))
    mirror(g, 4.0, -7.0, 3.4, -4.4, 0.6, F1, H, 0, "m1", QUIET, dark=1)
    # South rooms and the low wing.
    w("s1", (4.2, 6.1), (4.2, 20.0), 1, [D(9.6, 1.3)], BLOCKY); w("s2", (13.6, 6.1), (13.6, 20.0), 1, [D(1.6, 1.2)], BLOCKY); w("s3", (22.8, 6.1), (22.8, 20.0), 1, [D(3.0, 1.3)], BLOCKY); w("s4", (0.2, 6.1), (0.2, 12.4), 1, look=BLOCKY); [w(f"d{i}", (x, 6.1), (x, 12.3), 1, [D(5.2, 1.1)], BLOCKY) for i, x in enumerate((-26.6, -19.6, -12.4))]
    w("e1", (18.95, 0.35), (18.95, 3.4), 1, look=BLOCKY); w("e2", (27.7, 0.35), (27.7, 3.4), 1, look=BLOCKY); w("e3", (32.2, 0.35), (32.2, 3.4), 1, [D(1.2, 1.1, **OPEN)], BLOCKY); washrooms(g, F1, 1, "first")
    # Corridors: a grey-green band at hip height, lamps far apart, one line on the floor to follow.
    lamps(g, [(x, 4.75) for x in range(-32, 36, 7)], F1, "corridor", 0.3, 1.3, 620, 7, "#e6f0e4"); lamps(g, [(-5.5, -1.0), (-5.5, -6.6), (0.6, -8.25), (7.0, -8.25), (13.6, -8.25)], F1, "corridor", 1.3, 0.3, 520, 7, "#e6f0e4")
    for a in range(-32, 36, 4): rug(g, a, 4.6, a + 4, 4.9, F1, "paint#c9a45a@0.3", 0.005)
    for a in (-8.9, -5.0, -1.1): rug(g, -5.65, a, -5.35, a + 3.9, F1, "paint#8c4a3a@0.3", 0.005)
    for a in range(-5, 15, 5): rug(g, a, -8.4, a + 5, -8.1, F1, "paint#8c4a3a@0.3", 0.005)
    for x, f, t in ((-21.2, -1, 4), (-4.9 - 6.4, -1, 3), (10.2, -1, 4), (15.6, 1, 0)): t and lockers(crew, x, 5.68, F1, 1, PI, t)
    # Numbers instead of names: eleven doors that look the same.
    for i, (x, y, f, words) in enumerate(((-20.8, 3.62, (0, 1), ["READING CLINIC"]), (0.3, 3.62, (0, 1), ["INTERVIEW", "1.14"]), (5.8, 3.62, (0, 1), ["1.15"]), (-3.1, -9.28, (0, 1), ["SOUND"]), (5.0, -9.28, (0, 1), ["ARCHIVE"]), (13.0, -9.28, (0, 1), ["ARCHIVE"]), (4.6, 5.88, (0, -1), ["1.20"]), (24.7, 5.88, (0, -1), ["PRINT SHOP"]), (-28.7, 5.88, (0, -1), ["1.30"]), (-14.9, 5.88, (0, -1), ["1.32"]))): P.plate(crew, x, y, F1 + 1.6, f, words, 0.44, 0.15 * len(words) + 0.03, "paint#2f3a42@0.08")
    [P.exit_sign(crew, x, y, F1 + 2.8, f) for x, y, f in ((36.72, 3.8, (-1, 0)), (-33.0, -1.4, (1, 0)), (0.32, 12.6, (1, 0)))]; [P.extinguisher(crew, x, y, F1, f) for x, y, f in ((15.0, 5.88, (0, -1)), (-6.4, -7.4, (1, 0)), (-26.0, 5.88, (0, -1)))]; b.clock(10.4, 3.62, F1, (0, 1)); [b.cork(x, 5.89, F1, (0, -1), 1.8, 1.1, i + 20) for i, x in enumerate((-18.2, 17.6, 29.6))]
    # The interview room: one table, three chairs, a microphone, a mirror four people wide. Quiet on purpose.
    m = P.table(crew, -0.6, -1.9, F1, 1.6, 0.9, 0, 0, "planks#8a6a48@0.15", STEEL_, style="legs"); m.tube((0.3, 0.1, 0.75), (0.24, 0.05, 1.05), 0.012, DARK, 5); m.lathe([(0.06, 0.75), (0.05, 0.77), (0.0, 0.78)], (0.3, 0.1, 0), DARK, 8); m.box((-0.45, -0.2, 0.75), (-0.22, 0.1, 0.765), PAPER, "z-"); [b.chair(x, y, F1, t, "canvas#4a5a58@0.25") for x, y, t in ((-1.0, -2.8, 0.1), (-0.2, -2.8, -0.15), (-0.6, -1.0, PI + 0.1))]
    rug(g, -2.6, -3.9, 1.6, 0.2, F1, "carpet#4f5d60@0.2"); m = crew.thing("cabinet", -4.05, 1.6, F1, 1.2, 0.5, 1.3, 0, -HP, build="metalSheet"); m.box((-0.6, -0.25, 0), (0.6, 0.23, 1.3), "paint#6f7a76@0.2", "z-"); [m.box((-0.57 + 0.6 * i, 0.23, 0.05 + 0.42 * j), (-0.03 + 0.6 * i, 0.25, 0.43 + 0.42 * j), "paint#7f8a86@0.2", "y-") for i in (0, 1) for j in range(3)]; P.framed(crew, -1.4, 3.38, F1 + 1.4, (0, -1), 0.9, 0.66, 31); b.lamp(-0.6, -1.8, H, 0.6, 1.2, "interview", 900, 8, "#fff0d6"); b.lamp(1.6, 2.0, H, 0.6, 1.2, "interview", 900, 8, light=False); P.bin_(crew, 3.6, 2.9, F1, 0)
    # The watching room: no lamp but the machine's; a shelf along the glass.
    m = crew.thing("noteshelf", 4.5, -1.9, F1, 4.8, 0.45, 0.88, 0, HP); m.box((-2.4, -0.22, 0.83), (2.4, 0.22, 0.88), WAL); [m.box((u - 0.03, -0.2, 0), (u + 0.03, 0.2, 0.83), STEEL_, "z- z+") for u in (-2.2, 0, 2.2)]; m.box((-0.5, -0.15, 0.88), (0.1, 0.2, 1.05), "paint#3f4548@0.2", "z-"); [m.lathe([(0.0, 1.06), (0.11, 1.06), (0.11, 1.075), (0.0, 1.075)], (u, 0.02, 0), INOX2, 12) for u in (-0.36, -0.05)]; m.box((-1.6, -0.1, 0.88), (-1.38, 0.18, 0.9), PAPER, "z-"); m.lathe([(0.035, 0.88), (0.045, 0.98), (0.0, 0.9)], (-1.1, 0.05, 0), WHITE, 7)
    [P.stool(b.on(5.4, y, F1), 5.4, y, F1, 0.66, 0.18, "canvas#3a4148@0.3") for y in (-3.4, -2.2, -0.6)]; crew.lamp(5.2, -1.7, F1 + 2.0, "#ff8a5a", 120, 4, "interview"); P.rack(crew, 7.65, -1.0, F1, 0, HP, 2.0, load="boxes")
    # Group room: a ring of armchairs, a box of paper tissues, a plant that did not make it.
    for i in range(7): a = 2 * PI * i / 7 + 0.2; b.chair(12.4 + 1.6 * math.cos(a), -2.2 + 1.6 * math.sin(a), F1, a - HP, "canvas#5f7f6a@0.25")
    low_table(crew, 12.4, -2.2, F1, 0, 0.3, 0.7, 0.7); rug(g, 10.0, -4.4, 14.8, 0.0, F1, "carpet#6b7a5a@0.2"); [b.lamp(x, -2.2, H, 0.6, 1.2, "interview", 900, 8, "#ffe2bd") for x in (10.8, 14.4)]; b.board((15, -2, F1), (16.36, -4.2), (16.36, -0.6), F1 + 0.95, F1 + 2.1); m = crew.thing("tub", 15.8, 2.7, F1, 0.5, 0.5, 0.5, 0, build="limestone"); m.lathe([(0.18, 0), (0.25, 0.45), (0.2, 0.45), (0.0, 0.4)], (0, 0, 0), "clayTile#8a5a40@0.35", 10); [m.beam((0, 0, 0.4), (0.3 * math.cos(a), 0.3 * math.sin(a), 0.9 + 0.1 * a), 0.02, 0.012, "planks#7d6a45@0.4") for a in (0.4, 2.2, 3.9, 5.3)]
    # Clinic: pairs of desks between screens, eye charts for readers.
    for i, x in enumerate((-22.4, -19.4, -16.4)): t = P.table(crew, x, -2.2, F1, 1.4, 0.8, 0, 0, OAK, STEEL_, style="legs"); [b.chair(x + s * 0.3, -1.5, F1, PI + 0.2 * s, RAINBOW[i]) for s in (-1, 1)]; i and (lambda m: m.box((-0.03, -0.7, 0.1), (0.03, 0.7, 1.6), "canvas#9a7f5a@0.3", "z-"))(crew.thing("screen", x - 1.5, -2.6, F1, 0.1, 1.4, 1.6, 0))
    for i, (x, words) in enumerate(((-22.4, ("B D", "P Q B", "D B P Q")), (-19.4, ("THE CAT", "SAT ON", "THE MAT")), (-16.4, ("SHIP", "SHOP", "SHEEP")))): m, at, rt = b.hung(x, -3.19, F1 + 1.25, (0, 1), 0.8, 1.0, OAK, WHITE); [m.text(t, at(0, 0.68 - k * 0.26, 0.034), 0.17 - 0.03 * k, DARK, 0.002, right=rt, fit=0.66) for k, t in enumerate(words)]
    [shelf(g, f"clinic.{i}", x, 2.95, x + 1.5, 3.3, F1, 1.5, 0, OAK, (0, -1), 60 + i) for i, x in enumerate((-23.4, -17.6))]; lamps(g, [(-21.4, 0), (-16.4, 0)], F1, "first", 0.6, 1.2, 950, 9)
    # Under the big stair and behind it: cupboards for projectors; the sound studio; the archive.
    [P.rack(crew, x, -17.75, F1, 0, 0, 2.0, load="boxes") for x in (-11.0,)]; [P.rack(crew, -12.9, y, F1, 0, -HP, 2.0, load=k) for y, k in ((-14.6, "boxes"), (-9.4, "stores"))]; m = b.on(-9, -9, F1); [P.stack_chairs(m, -10.6 + i * 0.6, -5.0, F1, 6) for i in range(4)]
    for x, y in ((-8.6, -13.6), (-8.4, -11.4)): m = crew.thing("projector", x, y, F1, 0.6, 0.9, 1.25, 0, 0.2, build="metalSheet"); m.box((-0.3, -0.42, 0.75), (0.3, 0.42, 0.8), INOX2); [m.box((s * 0.27 - 0.015, t * 0.38 - 0.015, 0.05), (s * 0.27 + 0.015, t * 0.38 + 0.015, 0.75), INOX2, "z- z+") for s in (-1, 1) for t in (-1, 1)]; m.box((-0.2, -0.3, 0.8), (0.2, 0.25, 1.0), "paint#77705f@0.25", "z-"); m.tube((0, 0.25, 0.9), (0, 0.36, 0.9), 0.05, DARK, 8)
    lamps(g, [(-10, -14.4), (-9.6, -8.4)], F1, "archive", 0.3, 1.3, 600, 8, "#eef3ff")
    P.tiles(g, (-6.48, -9.6), (-6.48, -17.9), F1, 2.6, look="canvas#6b4a3a@0.3"); P.tiles(g, (2.4, -17.9), (2.4, -16.0), F1, 2.6, look="canvas#6b4a3a@0.3"); m = crew.thing("mixer", -2.0, -12.4, F1, 2.6, 0.9, 0.95, 0, PI); m.box((-1.3, -0.45, 0), (1.3, 0.2, 0.7), WAL, "z-"); m.quad((-1.3, 0.42, 0.74), (1.3, 0.42, 0.74), (1.3, -0.45, 0.95), (-1.3, -0.45, 0.95), "paint#33383a@0.2", (0, 0.2, 1)); m.quad((-1.3, 0.42, 0.74), (1.3, 0.42, 0.74), (1.3, 0.2, 0.7), (-1.3, 0.2, 0.7), WAL, (0, 0.3, -1)); m.quad((-1.3, -0.45, 0.7), (1.3, -0.45, 0.7), (1.3, -0.45, 0.95), (-1.3, -0.45, 0.95), WAL, (0, -1, 0))
    for i in range(16): u, v = -1.15 + i * 0.15, 0.1 + 0.18 * (i * 7 % 3) / 2; zz = 0.74 + (0.42 - v) / 0.87 * 0.21; m.box((u, v - 0.02, zz), (u + 0.04, v + 0.03, zz + 0.03), (WHITE, BRICKY, SUN)[i % 3], "z-")
    b.chair(-2.0, -11.3, F1, 0, "canvas#3a4148@0.3"); [(lambda m: (m.box((-0.2, -0.18, 0), (0.2, 0.18, 1.2), DARK, "z-"), None, m.upright([(-0.15, 0.55), (0.15, 0.55), (0.15, 1.1), (-0.15, 1.1)], 0.185, "canvas#4a4642@0.3")))(crew.thing("speaker", x, -15.6, F1, 0.4, 0.36, 1.2, 0, t)) for x, t in ((-4.0, -0.4), (0.2, 0.4))]; b.lamp(-2.0, -13.4, H, 0.6, 0.6, "studio", 500, 8, "#ffcf9a"); b.lamp(-3.8, -10.8, H, 0.6, 0.6, "studio", 300, 6, "#ffcf9a"); P.exit_sign(crew, -1.9, -9.5, F1 + 2.75, (0, -1))
    m = b.on(-1.9, -17.6, F1); [m.box((-6.3 + i * 0.62, -17.96, F1 + 0.3 + 0.62 * k), (-5.74 + i * 0.62, -17.9 + 0.08 * ((i + k) % 2), F1 + 0.86 + 0.62 * k), ("canvas#8a5a3a@0.3", "canvas#a87048@0.3")[(i + k) % 2], "y-") for i in range(14) for k in range(4)]
    for i, x in enumerate((3.6, 5.4, 7.2, 10.4, 12.2, 14.0, 15.8)): shelf(g, f"arch.{i}", x - 0.25, -17.2, x + 0.25, -12.0, F1, 2.2, 0, "paint#5d6b66@0.25", (-1 if i % 2 else 1, 0), 80 + i, True)
    lamps(g, [(4.5, -14), (9.0, -14), (13.1, -14), (9.0, -10.4)], F1, "archive", 0.3, 1.3, 560, 8, "#eef3ff")
    # Two classrooms with daylight, one with the chairs up, and the print shop.
    lesson(g, 4.3, 13.5, 6.1, 20.0, F1, 1, 4, 3, "a"); lamps(g, [(6.6, 9.4), (11.2, 9.4), (6.6, 15.6), (11.2, 15.6)], F1, "first", 0.6, 1.2, 1100, 10); lesson(g, 13.7, 22.7, 6.1, 20.0, F1, 1, 3, 3, "b", "paint#d2cdbb@0.15", "paint#7b4a34@0.15"); lamps(g, [(16, 9.4), (20.6, 9.4), (16, 15.6), (20.6, 15.6)], F1, "first", 0.6, 1.2, 1100, 10)
    b.poster(13.5 - 0.02, 13.6, F1, (-1, 0), ["ASK WHY"], ["ASK AGAIN", "THEN LISTEN"], 0.7, 0.95, "paint#e6dfcc@0.12", "paint#8c4a3a@0.1"); b.poster(13.72, 14.6, F1, (1, 0), ["A PLAN"], ["GOAL", "STEPS", "WHAT IF", "HOW DO WE KNOW"], 0.7, 0.95, "paint#dfe6d8@0.1", "paint#3f5663@0.1"); b.cork(22.68, 14.4, F1, (-1, 0), 1.8, 1.1, 33); b.cork(4.32, 10.0, F1, (1, 0), 1.8, 1.1, 34)
    for i, x in enumerate((25.0, 28.2)):
        m = crew.thing("press", x, 14.4, F1, 1.5, 2.6, 1.35, 1, 0.0, build="metalSheet"); T_ = ("paint#5d7a80@0.3", "paint#7a6a50@0.3")[i]; m.box((-0.75, -1.0, 0), (0.75, 1.0, 0.9), T_, "z-"); m.box((-0.6, -0.5, 0.9), (0.6, 0.5, 1.35), T_, "z-"); [m.lathe([(0.0, 0), (0.16, 0), (0.16, 0.02), (0, 0.03)], (0, 0, 0), INOX, 3) for _ in ()]; m.box((-0.5, 1.0, 0.5), (0.5, 1.3, 0.56), INOX2); m.box((-0.4, 1.02, 0.56), (0.4, 1.28, 0.72), PAPER, "z-"); m.box((-0.5, -1.3, 0.6), (0.5, -1.0, 0.66), INOX2); m.box((-0.4, -1.28, 0.66), (0.4, -1.02, 0.95), PAPER, "z-"); m.box((-0.77, 0.1, 0.3), (-0.75, 0.7, 0.7), "paint#33383a@0.2")
    m = crew.thing("cutter", 34.8, 17.6, F1, 1.8, 1.1, 1.0, 1, 0); m.box((-0.9, -0.55, 0.9), (0.9, 0.55, 0.96), INOX2); m.box((-0.8, -0.45, 0), (0.8, 0.45, 0.9), "paint#5d6b66@0.3", "z- z+"); m.box((-0.8, -0.08, 0.96), (0.8, 0.02, 1.0), INOX); [P.rack(crew, 36.4, y, F1, 1, HP, 2.0, load="boxes") for y in (8.6, 11.4)]; m = b.on(31.8, 18.6, F1); [m.box((x, 18.9, F1), (x + 0.6, 19.5, F1 + hh), CARD if hh < 0.8 else PAPER, "z-") for x, hh in ((30.4, 0.6), (31.1, 0.9), (31.8, 0.45), (32.5, 0.75))]
    for i in range(5): m, at, rt = b.hung(22.92, 11.2 + i * 1.5, F1 + 1.2, (1, 0), 1.0, 1.4, DARK, ("paint#e8c547@0.1", "paint#c9583a@0.1", "paint#e6dfcc@0.1", "paint#4f8f8c@0.1", "paint#2f3a42@0.1")[i], 0.012); m.text(("TEACH", "READ", "LOUDER", "WHY NOT", "OPEN")[i], at(0, 0.6, 0.014), 0.2, (DARK, WHITE, BRICKY, WHITE, SUN)[i], 0.002, right=rt, fit=0.85)
    lamps(g, [(25.6, 9.2), (30, 9.2), (34.4, 9.2), (25.6, 16), (30, 16), (34.4, 16)], F1, "workshop", 0.3, 1.4, 1000, 9, "#eef3ff")
    # The low wing: four small rooms with ribbons of light: staff, art, maths, a room for the king of naps.
    for x, y in ((-31.6, 8.8), (-28.4, 10.6)): desk(crew, x, y, F1, 1, 0 if y > 9 else PI)
    shelf(g, "staff.0", -33.05, 10.9, -32.7, 12.2, F1, 2.0, 1, WAL, (1, 0), 95); rug(g, -32.4, 7.4, -27.4, 11.4, F1, "carpet#6b5a4a@0.2")
    for i, (x, y) in enumerate(((-24.6, 9.0), (-21.6, 9.6))): m = P.table(crew, x, y, F1, 1.9, 1.1, 1, 0.05 * i, "lumber#b08a58@0.5", STEEL_, style="legs"); [m.lathe([(0.04, 0.75), (0.05, 0.87), (0.0, 0.78)], (u, 0.2 * (-1) ** k, 0), RAINBOW[k], 7) for k, u in enumerate((-0.6, -0.2, 0.3, 0.6))]; m.box((-0.3, -0.45, 0.75), (0.15, -0.1, 0.756), PAPER, "z-"); [P.stool(b.on(x + u, y + v, F1), x + u, y + v, F1, 0.5, 0.17, OAK) for u, v in ((-0.5, 0.95), (0.5, 0.95), (0, -0.95))]
    kidpic(g, -26.48, 10.3, F1 + 1.3, (1, 0), 77, 3); kidpic(g, -26.48, 10.3, F1 + 1.75, (1, 0), 78, 3)
    for i, (x, y) in enumerate(((-17.8, 9.0), (-14.6, 9.6))): m = P.table(crew, x, y, F1, 1.5, 1.0, 1, 0, WHITE, STEEL_); [m.box((u, v, 0.75), (u + 0.1, v + 0.1, 0.75 + 0.1 * (1 + (k * 3 + i) % 3)), RAINBOW[(k + i) % 6], "z-") for k, (u, v) in enumerate(((-0.5, -0.2), (-0.38, -0.2), (-0.5, -0.08), (0.2, 0.1), (0.32, 0.1), (0.2, 0.22)))]; [b.chair(x + u, y + v, F1, 0 if v > 0 else PI, TEAL) for u, v in ((-0.4, 0.85), (0.4, 0.85), (-0.4, -0.85), (0.4, -0.85))]
    b.cork(-13.6, 6.12, F1, (0, 1), 1.6, 1.1, 35)
    m = crew.thing("model", -6.4, 9.4, F1, 2.4, 1.4, 0.95, 1); m.box((-1.2, -0.7, 0), (1.2, 0.7, 0.75), WHITE, "z-"); [m.box((u0, v0, 0.75), (u1, v1, 0.75 + hh), "planks#d9bf94@0.1", "z-") for u0, v0, u1, v1, hh in ((-0.9, -0.4, 0.2, 0.0, 0.06), (0.2, -0.3, 0.9, 0.35, 0.18), (-0.9, 0.0, -0.1, 0.2, 0.1))]; m.lathe([(0.12, 0.76), (0.0, 0.78)], (-0.8, 0.5, 0), GRASS, 10); sofa(crew, -11.6, 9.4, F1, 1, -HP, 1.8, "canvas#5f7f6a@0.25"); low_table(crew, -10.3, 9.4, F1, 1, HP); P.framed(crew, 0.08, 9.4, F1 + 1.4, (-1, 0), 1.2, 0.8, 41); P.framed(crew, -2.6, 6.12, F1 + 1.4, (0, 1), 0.9, 0.7, 42); desk(crew, -2.0, 10.4, F1, 1, PI)
    lamps(g, [(-30, 9.2), (-23, 9.2), (-16, 9.2), (-9.6, 9.2), (-3.6, 9.2)], F1, "first", 0.6, 1.2, 950, 9)
    for a, c, gaps in (((36.6, 19.9), (0.45, 19.9), ()), ((-0.2, 12.12), (-32.8, 12.12), ()), ((36.64, 6.2), (36.64, 19.8), ())): band(g, a, c, F1, 0.9, "block#a9a07f@0.2", gaps)
    for i, (x, y, f, w_) in enumerate(((36.6, 16.2, (-1, 0), 1.6), (28.0, 6.14, (0, 1), 1.8), (17.4, 6.14, (0, 1), 1.6), (8.8, 6.14, (0, 1), 1.6), (-22.6, 6.14, (0, 1), 1.4), (-19.72, 9.0, (-1, 0), 1.2), (-12.52, 9.0, (-1, 0), 1.2), (-32.8, 8.2, (1, 0), 1.4))): (b.cork(x, y, F1, f, w_, 1.1, 70 + i) if i % 5 == 0 else P.framed(crew, x, y, F1 + 1.3, f, w_ * 0.7, 0.8, 70 + i))
    m = P.table(crew, 31.0, 9.4, F1, 3.2, 1.3, 1, 0, WHITE, STEEL_, style="legs"); [m.box((u, v, 0.75), (u + 0.42, v + 0.3, 0.75 + hh), c, "z-") for u, v, hh, c in ((-1.4, -0.4, 0.1, PAPER), (-0.8, 0.1, 0.05, SUN), (0.1, -0.45, 0.14, PAPER), (0.8, 0.05, 0.04, BRICKY))]; m = P.table(crew, 26.2, 9.2, F1, 2.6, 1.2, 1, 0, OAK, STEEL_, style="legs"); [m.lathe([(0.09, 0.75), (0.09, 0.93), (0.0, 0.94)], (u, 0.2, 0), c, 9) for u, c in ((-0.8, BRICKY), (-0.5, SUN), (-0.2, SKY), (0.1, DARK))]
    for i in range(6): m, at, rt = b.hung(33.0 + (i % 3) * 0.9 - 0.3, 6.14, F1 + 1.0 + 0.95 * (i // 3), (0, 1), 0.7, 0.85, DARK, RAINBOW[i], 0.012); m.text(("NO", "YES", "MAYBE", "NOW", "SOON", "WHY")[i], at(0, 0.36, 0.014), 0.16, WHITE, 0.002, right=rt, fit=0.6)
    # The west hall by the balcony: benches, a case with old slates and a bell.
    m = crew.thing("showcase", -28.6, -2.85, F1, 2.4, 0.5, 2.0, 0, 0); m.box((-1.2, -0.25, 0), (1.2, 0.25, 0.6), WAL, "z-"); m.box((-1.2, -0.25, 1.92), (1.2, 0.25, 2.0), WAL); [m.box((s * 1.17 - 0.03, 0.19, 0.6), (s * 1.17 + 0.03, 0.25, 1.92), WAL, "z- z+") for s in (-1, 1)]; m.box((-1.17, -0.24, 0.6), (1.17, -0.2, 1.92), "canvas#7b2a22@0.2", "y- z- z+"); m.upright([(-1.14, 0.6), (1.14, 0.6), (1.14, 1.92), (-1.14, 1.92)], 0.22, "glass#c4d2d2"); [m.box((u, -0.1, 0.62), (u + 0.34, -0.06, 0.9), "slate#3a4042@0.2") for u in (-1.0, -0.5)]; m.lathe([(0.14, 0.62), (0.1, 0.72), (0.07, 0.84), (0.0, 0.86)], (0.3, 0, 0), "steel#b08a3c@0.2", 10); m.box((0.6, -0.1, 0.62), (0.9, 0.12, 0.68), "canvas#35506a@0.3")
    lamps(g, [(-31, -0.4), (-27, -0.4)], F1, "corridor", 1.2, 1.2, 800, 9); [(lambda m: (m.box((-0.9, -0.22, 0.39), (0.9, 0.22, 0.45), OAK), [m.box((s * 0.7 - 0.04, -0.2, 0), (s * 0.7 + 0.04, 0.2, 0.39), STEEL_, "z- z+") for s in (-1, 1)]))(crew.thing("bench", -26.6, y, F1, 1.8, 0.45, 0.45, 0, HP)) for y in (-1.6, 2.2 - 0.6)]


def lecture(g):
    """Two hundred seats on a brown rake that climbs from the platform to the doors on the lawn level."""
    b, crew, F1, F2 = g["b"], g["CREW"], g["F1"], g["F2"]; r = crew.rnd; seat = "canvas#b5512c@0.25"; H = g["F3"] - 0.3
    for i, (x, z) in enumerate(g["RAKE"][1:14], 1):
        for y0, y1 in ((-16.9, -11.7), (-9.9, -4.75)):
            n = 9; l = y1 - y0; m = crew.thing("seats", x + 0.56, (y0 + y1) / 2, z, l, 0.5, 0.84, 1, HP, build="woodDoor"); m.box((-l / 2, -0.24, 0.6), (l / 2, -0.2, 0.84), WAL)
            for k in range(n): u = -l / 2 + l * (k + 0.5) / n; m.box((u - 0.24, -0.2, 0.42), (u + 0.24, 0.2, 0.48), seat, "z- x- x+") if (i * 5 + k) % 7 else m.box((u - 0.24, -0.2, 0.46), (u + 0.24, -0.13, 0.84), seat, "z-"); (i * 5 + k) % 7 and m.box((u - 0.24, -0.2, 0.52), (u + 0.24, -0.15, 0.82), seat, "z- y- x- x+")
            [m.box((u - 0.03, -0.16, 0), (u + 0.03, 0.02, 0.42), STEEL_, "z- z+") for u in (-l / 2 + 0.6, l / 2 - 0.6)]
    # Platform: lectern, a long demonstration table, three sliding blackboards.
    m = crew.thing("lectern", -30.4, -14.2, F1, 0.6, 0.7, 1.15, 0, HP * 3); m.box((-0.28, -0.2, 0), (0.28, 0.2, 1.0), WAL, "z-"); m.quad((-0.34, -0.3, 1.02), (0.34, -0.3, 1.02), (0.34, 0.3, 1.18), (-0.34, 0.3, 1.18), WAL, (0, -0.3, 1)); m.box((-0.16, -0.2, 1.06), (0.12, 0.05, 1.1), PAPER)
    m = crew.thing("demo", -30.6, -10.9, F1, 3.4, 0.85, 0.92, 0, HP); m.box((-1.7, -0.42, 0.86), (1.7, 0.42, 0.92), "slate#33383a@0.2"); m.box((-1.6, -0.36, 0), (1.6, 0.36, 0.86), WAL, "z- z+"); m.lathe([(0.12, 0.92), (0.14, 1.1), (0.0, 1.32)], (0.9, 0, 0), SKY, 10)
    for i, (y0, y1, dz) in enumerate(((-17.6, -14.4, 0.0), (-14.3, -11.6, 0.9)[:3], (-7.6, -5.0, 0.3))): b.board((-32.0, (y0 + y1) / 2, F1), (-33.22, y1), (-33.22, y0), F1 + 0.95 + dz, F1 + 2.4 + dz, "paint#2f4a3e@0.3", WAL)
    m = b.on(-32.4, -16, F1); m.text("THE QUESTION IS", (-33.19, -16.0, F1 + 1.85), 0.22, "paint#e9e4d2@0.2", 0.002, right=(0, 1, 0), fit=2.8); m.text("WHO IS ASKING", (-33.19, -16.0, F1 + 1.35), 0.22, "paint#e9e4d2@0.2", 0.002, right=(0, 1, 0), fit=2.8)
    # Baffles of oak under the roof, warm lamps between them, rails at the aisles, a projector's box at the back.
    for i in range(7): x = -31.5 + i * 2.6; m = crew.over(x, -10.8, H - 0.9 * i); m.box((-0.7, -6.6, 0.25), (0.7, 6.6, 0.33), "planks#a87c50@0.12"); [m.beam((s * 0.6, v, 0.33), (s * 0.6, v, 0.9), 0.015, 0.015, STEEL_, caps=False) for s in (-1, 1) for v in (-5.5, 5.5)]
    for x in (-30.2, -25.0, -19.8, -15.8): [crew.lamp(x, y, H - 1.2, "#ffd9a0", 1100, 11, "lecture") for y in (-14.4, -7.2)]
    m = crew.thing("projbox", -14.4, -10.8, F2, 1.2, 1.6, 1.3, 1, 0); m.box((-0.6, -0.8, 0), (0.6, 0.8, 1.05), WAL, "z-"); m.box((-0.45, -0.25, 1.05), (0.3, 0.25, 1.3), STEEL_, "z-"); m.tube((-0.45, 0, 1.18), (-0.6, 0, 1.18), 0.07, DARK, 9)
    [P.exit_sign(crew, x, y, z + 2.75, f) for x, y, z, f in ((-13.52, -15.2, F2, (-1, 0)), (-13.52, -6.2, F2, (-1, 0)), (-30.3, -3.52, F1, (0, -1)))]; [P.framed(crew, x, -3.52 if y else -18.0, z, (0, -1 if y else 1), 1.4, 1.0, 50 + i) for i, (x, y, z) in enumerate(((-24.6, 1, 3.9), (-20.0, 1, 5.4), (-24.6, 0, 3.9), (-18.2, 0, 5.9)))]


# ---- The lawn level: oak and orange.
def lawn_level(g):
    b, crew, F2, LOOK, QUIET = g["b"], g["CREW"], g["F2"], g["LOOK"], g["QUIET"]; r = crew.rnd; H = F2 + 4.1; D = g["D"]; w = lambda n, a, c, st=2, doors=(), look=LOOK, **m: P.split(g, "c" + n, a, c, F2, H, st, doors, look, step=5.0, **m); OPEN = dict(leaf=None)
    # Entrance hall: a mat, the porter's desk, sunken-looking circle of sofas, a globe lamp cluster, words in oak on the end wall.
    rug(g, -11.6, -18.0, -9.0, -15.6, F2, "carpet#3a3d3f@0.4"); rug(g, -8.6, -18.0, -5.8, -15.6, F2, "carpet#3a3d3f@0.4"); m = crew.thing("counter", -12.0, -10.6, F2, 3.2, 0.8, 1.05, 1, -HP); m.box((-1.6, -0.4, 0), (1.6, 0.34, 0.98), "planks#8a6240@0.12", "z-"); m.box((-1.66, -0.44, 0.98), (1.66, 0.4, 1.05), "granite#4a4641@0.1"); [m.box((u - 0.02, 0.34, 0.06), (u + 0.02, 0.37, 0.95), WAL, "y-") for u in [-1.5 + 0.25 * i for i in range(13)]]; lab.monitor(Frame(0, 0, PI), m, -0.7, -0.1, 1.05, on=True); m.text("ASK", (0.6, 0.375, 0.42), 0.26, SUN, 0.004, right=(-1, 0, 0), fit=1.2); P.stool(b.on(-12.9, -10.6, F2), -12.9, -10.6, F2, 0.62)
    q = [(-9.0 + 1.75 * math.cos(2 * PI * i / 20), -8.6 + 1.75 * math.sin(2 * PI * i / 20), F2 + 0.007) for i in range(20)]; b.on(-9, -8.6, F2).face(q, "carpet#a8512a@0.2", (0, 0, 1)); [sofa(crew, -9.0 + 1.6 * math.cos(a), -8.6 + 1.6 * math.sin(a), F2, 1, a + HP, 1.6) for a in (0.75, 2.4, 5.5)]; low_table(crew, -9.0, -8.6, F2, 1, 0.4, 0.8, 0.8)
    for x, y, dz, c in ((-9.0, -8.6, 2.7, 900), (-9.7, -9.4, 3.1, 0), (-8.3, -9.1, 2.95, 0), (-8.8, -13.2, 2.9, 900), (-9.6, -14.0, 3.2, 0), (-11.6, 1.2, 2.9, 600), (-6.2, -3.4, 2.9, 700)): m = crew.over(x, y, F2 + dz); m.lathe([(0.0, -0.2), (0.14, -0.14), (0.2, 0), (0.14, 0.14), (0.0, 0.2)], (0, 0, 0), "paint#ffe9c4@0!0.7", 10); m.beam((0, 0, 0.18), (0, 0, H - F2 - dz), 0.012, 0.012, DARK, caps=False); c and crew.lamp(x, y, F2 + dz - 0.4, "#ffd9a0", c, 9, "lawn hall")
    m, at, rt = b.hung(-13.28, -10.7, F2 + 2.0, (1, 0), 4.6, 0.9, WAL, "planks#8a6240@0.12", 0.05); m.text("LEARN SLOWLY", at(0, 0.4, 0.053), 0.3, "steel#c9a45a@0.15", 0.01, right=rt, fit=4.2); m.text("SINCE 1968", at(0, 0.14, 0.053), 0.12, "steel#c9a45a@0.15", 0.006, right=rt, fit=4.2)
    b.cork(-4.62, -13.6, F2, (-1, 0), 2.0, 1.2, 51); b.cork(-4.62, -7.0, F2, (-1, 0), 2.4, 1.2, 52); P.framed(crew, -13.28, -2.6, F2 + 1.4, (1, 0), 1.6, 1.1, 53); b.clock(-13.28, -13.4, F2, (1, 0), 2.9, 0.24); [P.exit_sign(crew, x, -18.04 + 0.05, F2 + 2.85, (0, 1)) for x in (-9.8, -6.8)]; [P.bin_(crew, x, y, F2, 1, k) for k, (x, y) in enumerate(((-5.0, -17.6), (-13.0, -4.6)))]; P.extinguisher(crew, -4.62, -4.6, F2, (-1, 0))
    # The lounge: a fireplace of brick in the round, low chairs in orange and green, a shelf of games, a view over the terrace.
    m = crew.thing("hearth", -27.4, -0.2, F2, 1.9, 1.9, 0.5, 1, build="brick"); m.lathe([(0.95, 0), (0.95, 0.42), (1.0, 0.46), (0.55, 0.46), (0.5, 0.3), (0.0, 0.3)], (0, 0, 0), "brickRed#8c4a36@0.4", 14); [m.tube((-0.35, v, 0.36), (0.35, v + 0.1, 0.36), 0.06, "planks#5a4030@0.6", 6) for v in (-0.15, 0.1)]; m2 = crew.over(-27.4, -0.2, F2 + 1.7); m2.lathe([(0.85, 0.0), (0.24, 0.75), (0.2, 0.8), (0.2, H - F2 - 1.7)], (0, 0, 0), "steel#2c2d2f@0.3", 14); m2.lathe([(0.2, 0.75), (0.83, 0.01)], (0, 0, 0), "steel#1d1e20@0.5", 14)
    for x, y, a, c in ((-29.7, 1.0, -HP - 0.4, "canvas#6b7a45@0.25"), (-29.6, -1.5, -HP + 0.4, ORANGE), (-25.2, 1.0, HP + 0.4, ORANGE), (-25.2, -1.5, HP - 0.4, "canvas#6b7a45@0.25")): sofa(crew, x, y, F2, 1, a, 1.9, c)
    for x, y, a in ((-21.0, -1.9, 0.2), (-17.4, -1.8, 0.0)): m = P.table(crew, x, y, F2, 1.2, 1.2, 1, a, WAL, STEEL_); P.table_things(m, r, 0.6, 0.6, 0.75, 4, 0.5); [P.chair(b.on(x, y, F2), x + 0.95 * math.cos(a + k * HP), y + 0.95 * math.sin(a + k * HP), F2, a + k * HP + HP, OAK, ORANGE) for k in range(4)]
    P.framed(crew, -23.4, -3.28, F2 + 1.3, (0, 1), 1.5, 1.0, 55); P.framed(crew, -30.4, -3.28, F2 + 1.3, (0, 1), 1.5, 1.0, 56); [P.pendant(crew, x, y, F2 + 2.2, H, "lounge", 0.55, 900, 9, shade=("paint#c4622d@0.12", "paint#6b7a45@0.12")[i % 2], chain=False) for i, (x, y) in enumerate(((-31.4, -0.2), (-21.0, -1.9), (-17.4, -1.8)))]; rug(g, -31.0, -2.9, -24.0, 2.6, F2, "carpet#6d4a3f@0.25", 0.007); m = crew.thing("counter", -15.2, 2.7, F2, 2.2, 0.6, 0.95, 1, PI); m.box((-1.1, -0.3, 0), (1.1, 0.26, 0.9), WAL, "z-"); m.box((-1.14, -0.32, 0.9), (1.14, 0.3, 0.95), WHITE); m.box((-0.8, -0.2, 0.95), (-0.35, 0.15, 1.35), INOX2, "z-"); [m.lathe([(0.035, 0.95), (0.045, 1.05), (0, 0.97)], (0.1 + 0.13 * i, 0.05, 0), WHITE, 7) for i in range(5)]
    # The gallery along the lawn windows, then the passage north.
    for x in (-2.6, 3.8, 11.0): m = crew.thing("bench", x, -17.6, F2, 2.2, 0.45, 0.45, 1, 0); m.box((-1.1, -0.22, 0.38), (1.1, 0.22, 0.45), OAK); [m.box((s * 0.9 - 0.04, -0.2, 0), (s * 0.9 + 0.04, 0.2, 0.38), STEEL_, "z- z+") for s in (-1, 1)]
    lamps(g, [(-1.6, -16.6), (4.4, -16.6), (10.6, -16.6), (15, -20.6), (15, -25)], F2, "lawn hall", 1.2, 0.3, 750, 8, "#ffe6c4"); [P.framed(crew, x, -15.42, F2 + 1.35, (0, -1), 1.1, 0.8, 57 + i) for i, x in enumerate((-2.6, 4.2, 12.0))]; b.cork(13.58, -21.4, F2, (1, 0), 2.0, 1.2, 58); P.exit_sign(crew, 16.4, -28.2 + 0.9, F2 + 4.0, (-1, 0))
    # The hall of tables: single desks in ranks for examinations, a clock, a dais.
    for i in range(6):
        for k in range(7):
            x, y = -2.2 + k * 2.55, -12.8 + i * 2.45
            if (i in (2, 3) and k in (0,)) or abs(x - 2.5) < 0.5 and abs(y + 9.3) < 0.7 or i == 5 and k in (6,): continue
            m = b.on(x, y, F2); m = crew.thing("examdesk", x, y, F2, 0.75, 0.55, 0.74, 1, 0) if (i + k) % 3 == 0 else P.Turned(m, (x, y, F2)); m.box((-0.37, -0.27, 0.7), (0.37, 0.27, 0.74), "planks#b89566@0.15"); [m.box((s * 0.33 - 0.015, -0.24, 0), (s * 0.33 + 0.015, 0.24, 0.7), STEEL_, "z- z+ y- y+") for s in (-1, 1)]; b.chair(x, y - 0.6, F2, PI, "paint#50565c@0.15")
    m = b.on(15.8, -6, F2); b.board((15.0, -6.0, F2), (16.36, -8.6), (16.36, -3.4), F2 + 0.95, F2 + 2.3); m.text("NO TALKING", (16.33, -6.0, F2 + 1.75), 0.26, "paint#8c2a20@0.1", 0.002, right=(0, -1, 0), fit=4.4); m.text("9.00 TO 12.00", (16.33, -6.0, F2 + 1.25), 0.24, "paint#2f3a42@0.1", 0.002, right=(0, -1, 0), fit=4.4); b.clock(16.4, -1.8, F2, (-1, 0), 2.8, 0.26)
    lamps(g, [(x, y) for x in (-1.6, 4.4, 10.4, 14.8) for y in (-12.6, -7.0, -1.4)], F2, "tables", 0.3, 1.4, 1000, 10, "#fff4e2", 2); lockers(crew, 7.2, 3.15, F2, 1, PI, 6); P.extinguisher(crew, 2.6, 3.38, F2, (0, -1))
    # Offices back to back, the second corridor, the seminar rooms.
    w("1", (0.3, 6.1), (0.3, 11.5)); w("2", (0.3, 11.5), (3.9, 11.5)); w("3", (3.9, 11.5), (3.9, 21.3), 2, [D(2.2, 1.3)]); w("4", (-5.7, 6.0), (0.3, 6.0), 2, [D(3.0, 1.4)]); w("5", (7.0, 6.1), (7.0, 12.6)); w("6", (7.0, 12.6), (30.3, 12.6), 2, [D(2.6, 1.1), D(8.6, 1.1), D(17.6, 1.1), D(21.2, 1.1)], QUIET); w("7", (30.3, 6.1), (30.3, 12.6)); [w(f"o{i}", (x, 6.1), (x, 12.5), 2, look=QUIET) for i, x in enumerate((12.0, 15.2, 20.6, 26.4))]
    w("8", (4.0, 14.8), (36.7, 14.8), 2, [D(2.6, 1.2), D(7.4, 1.2), D(12.0, 1.2), D(18.0, 1.2), D(23.0, 1.2), D(29.6, 1.3)], QUIET); [w(f"p{i}", (x, 14.9), (x, 21.3), 2, [D(5.4, 1.1)]) for i, x in enumerate((13.0, 22.8, 30.4))]; w("9", (33.0, 6.1), (33.0, 14.7), 2, [D(4.0, 1.2)]); w("e1", (18.95, 0.35), (18.95, 3.4)); w("e2", (27.7, 0.35), (27.7, 3.4)); w("e3", (32.2, 0.35), (32.2, 3.4), 2, [D(1.2, 1.1, **OPEN)]); washrooms(g, F2, 2, "lawn")
    for i, (x0, x1) in enumerate(((7.0, 12.0), (12.0, 15.2), (15.2, 20.6), (20.6, 26.4), (26.4, 30.3))):
        cx = (x0 + x1) / 2; big = x1 - x0 > 4; desk(crew, cx + (0.6 if big else 0.2), 10.7 if i != 1 else 8.6, F2, 2, (PI, HP, PI, PI, HP)[i] if i != 1 else HP * 0, True, (OAK, WAL)[i % 2]); shelf(g, f"office.{i}", x0 + 0.12, 7.4, x0 + 0.45, 10.6, F2, 2.1, 2, (WAL, OAK)[i % 2], (1, 0), 100 + i); rug(g, x0 + 0.7, 7.2, x1 - 0.5, 11.6, F2, ("carpet#6d4a3f@0.25", "carpet#4f5d60@0.2", "carpet#7a5a2f@0.25", "carpet#56603f@0.25", "carpet#6d4a3f@0.25")[i]); big and sofa(crew, x1 - 0.65, 8.2, F2, 2, HP, 1.5, (ORANGE, ORANGE, "canvas#6b7a45@0.25", "canvas#4a5a68@0.25")[min(i, 3)]); P.framed(crew, x1 - 0.12, 10.2 if big else 9.0, F2 + 1.45, (-1, 0), 0.8, 0.6, 110 + i); b.lamp(cx, 9.4, H, 0.6, 1.2, "offices", 900, 8, "#ffe6c4")
    lamps(g, [(x, 4.75) for x in range(-3, 36, 6)], F2, "lawn hall", 0.3, 1.3, 700, 8, "#ffe6c4"); lamps(g, [(x, 13.7) for x in (5.4, 11.4, 17.4, 23.4, 29.4, 34.8)], F2, "offices", 0.3, 1.3, 520, 7, "#e6f0e4"); lamps(g, [(5.4, 9.2), (31.7, 9.2)], F2, "offices", 0.3, 1.3, 520, 7)
    for i, (x0, x1) in enumerate(((4.0, 13.0), (13.0, 22.8), (22.8, 30.4), (30.4, 36.7))):  # seminar tables: one oval, one square of tables, one with sewing machines for the teachers' course, one storeroom of gowns
        cx, cy = (x0 + x1) / 2, 18.1
        if i < 2:
            long = 4.6 if i == 0 else 3.8; m = P.table(crew, cx, cy, F2, long, 1.5, 2, 0, (WAL, OAK)[i], STEEL_, style="trestle"); [P.chair(b.on(cx, cy, F2), cx + u, cy + s * 1.1, F2, (PI if s < 0 else 0) + PI + r.uniform(-0.2, 0.2), (OAK, WAL)[i], (ORANGE, "canvas#6b7a45@0.25")[i]) for u in [(-long / 2 + 0.6) + k * (long - 1.2) / 3 for k in range(4)] for s in (-1, 1)]; [m.box((u, v, 0.75), (u + 0.21, v + 0.29, 0.765), PAPER, "z-") for u, v in ((-1.4, 0.2), (-0.2, -0.5), (1.1, 0.15))]
        elif i == 2: [(lambda m: (m.box((-0.2, -0.1, 0.75), (0.24, 0.08, 0.79), DARK, "z-"), m.box((0.1, -0.06, 0.79), (0.22, 0.06, 1.02), DARK), m.box((-0.2, -0.05, 0.96), (0.2, 0.05, 1.05), DARK), m.lathe([(0.03, 1.05), (0.03, 1.12), (0, 1.13)], (0.05, 0, 0), RAINBOW[k], 6)))(P.table(crew, 24.6 + 2.0 * (k % 3), 16.8 + 2.4 * (k // 3), F2, 1.1, 0.6, 2, 0, OAK, STEEL_, style="legs")) or b.chair(24.6 + 2.0 * (k % 3), 16.8 + 2.4 * (k // 3) - 0.6, F2, PI, TEAL) for k in range(6)]
        else: [(lambda m: (m.tube((-0.9, 0, 1.7), (0.9, 0, 1.7), 0.02, INOX2, 6), [m.tube((s * 0.9, 0, 0), (s * 0.9, 0, 1.7), 0.02, INOX2, 6, caps=False) or m.box((s * 0.9 - 0.02, -0.25, 0), (s * 0.9 + 0.02, 0.25, 0.04), INOX2) for s in (-1, 1)], [m.box((-0.82 + 0.17 * j, -0.2, 0.55), (-0.72 + 0.17 * j, 0.2, 1.66), ("canvas#2a2a2c@0.2", "canvas#6b2226@0.2", "canvas#2a2a2c@0.2")[j % 3], "z+") for j in range(10)]))(crew.thing("gowns", cx, y, F2, 1.9, 0.5, 1.75, 2, 0, build="railing")) for y in (16.6, 18.0, 19.4)]
        lamps(g, [(cx - 1.8, cy), (cx + 1.8, cy)] if i < 3 else [(cx, cy)], F2, "offices", 0.6, 1.2, 900, 9)
    b.board((13.6, 18, F2), (13.12, 19.2), (13.12, 16.6), F2 + 0.95, F2 + 2.1); b.cork(12.88, 17.6, F2, (-1, 0), 1.8, 1.1, 61); b.poster(22.68, 17.8, F2, (-1, 0), ["ONE VOICE"], ["AT A TIME"], 0.7, 0.9); b.cork(30.28, 17.4, F2, (-1, 0), 1.6, 1.1, 62)
    sofa(crew, -5.2, 16.0, F2, 2, -HP, 2.2); sofa(crew, -3.0, 13.2, F2, 2, 0, 2.0, "canvas#6b7a45@0.25"); low_table(crew, -3.4, 16.0, F2, 2, HP); m = P.table(crew, 1.6, 18.6, F2, 1.6, 1.0, 2, 0, WAL, STEEL_); P.table_things(m, r, 0.8, 0.5, 0.75, 4, 0.3); [P.chair(b.on(1.6, 18.6, F2), 1.6 + u, 18.6 + s * 0.85, F2, 0 if s < 0 else PI, OAK, ORANGE) for u in (-0.4, 0.4) for s in (-1, 1)]; shelf(g, "common.0", 3.4, 15.4, 3.78, 18.2, F2, 2.1, 2, WAL, (-1, 0), 120); P.fridge(crew, 3.4, 20.6, F2, 2, HP, 1); lamps(g, [(-3.2, 9), (-3.2, 15.6), (1.6, 17.6)], F2, "offices", 1.2, 1.2, 900, 9, "#ffe2bd"); shelf(g, "common.1", -5.7, 7.2, -5.35, 9.8, F2, 2.1, 2, WAL, (1, 0), 121); desk(crew, -2.2, 9.6, F2, 2, PI); P.framed(crew, 0.18, 8.2, F2 + 1.4, (-1, 0), 1.2, 0.9, 122)
    [P.plate(crew, x, y, F2 + 1.6, f, words, 0.44, 0.15 * len(words) + 0.03, "paint#7a3f22@0.08") for x, y, f, words in ((12.6, 3.62, (0, 1), ["HALL OF", "TABLES"]), (11.2, 5.88, (0, -1), ["DEAN"]), (18.2, 5.88, (0, -1), ["3.12"]), (25.4, 5.88, (0, -1), ["3.14"]), (5.6, 14.68, (0, -1), ["3.21"]), (17.0, 14.68, (0, -1), ["3.23"]), (28.0, 14.68, (0, -1), ["SEWING"]), (-13.28, -4.9, (1, 0), ["LECTURE", "HALL"]), (-13.28, 2.2, (1, 0), ["LOUNGE"]))]; P.exit_sign(crew, -5.76, 5.4 - 0.4, F2 + 2.8, (1, 0)); P.extinguisher(crew, 13.0, 5.88, F2, (0, -1)); lockers(crew, 28.6, 5.68, F2, 2, PI, 5)


# ---- The top: books under glass.
def finish_lawn(g):
    """The oak goes on along the outer walls; pictures and notices where a wall would be blank."""
    b, crew, F2 = g["b"], g["CREW"], g["F2"]; dado = "planks#a87c50@0.12"
    for a, c, gaps in (((-13.5, 2.9), (-32.8, 2.9), [(8.1, 9.9)]), ((36.6, 21.2), (-5.4, 21.2), ()), ((-5.44, 21.1), (-5.44, 6.2), ()), ((36.64, 6.1), (36.64, 21.1), ()), ((-13.2, -17.8), (-11.0, -17.8), ()), ((-4.2, -17.8), (13.2, -17.8), ()), ((16.2, 3.3), (16.2, -15.2), ()), ((-32.86, 2.8), (-32.86, -3.2), ())): band(g, a, c, F2, 0.88, dado, gaps)
    for i, (x, y, f, w_) in enumerate(((36.6, 18.2, (-1, 0), 1.4), (33.12, 12.4, (1, 0), 1.0), (24.6, 14.92, (0, 1), 1.6), (19.4, 14.92, (0, 1), 1.6), (7.0, 14.92, (0, 1), 1.4), (30.18, 10.4, (-1, 0), 0.9), (17.0, 6.12, (0, 1), 0.8), (23.4, 12.48, (0, -1), 1.0), (9.0, 3.38, (0, -1), 1.6), (14.0, 3.38, (0, -1), 1.4), (1.6, -15.18, (0, 1), 1.6), (12.4, -15.18, (0, 1), 1.5), (-4.38, -5.0, (1, 0), 1.4))): (b.cork(x, y, F2, f, w_, 1.1, 90 + i) if i % 6 == 2 else P.framed(crew, x, y, F2 + 1.35, f, w_, w_ * 0.68, 90 + i))
    for x, y, a in ((-3.6, 7.4, 0.3), (34.9, 8.2, 0.0), (12.8, -16.0, 0.6)): m = crew.thing("tub", x, y, F2, 0.6, 0.6, 0.55, 2 if y > 0 else 1, a, build="limestone"); m.lathe([(0.22, 0), (0.3, 0.5), (0.25, 0.5), (0.0, 0.45)], (0, 0, 0), ORANGE.replace("canvas", "clayTile"), 10); [m.face([(0.02 * math.cos(k), 0.02 * math.sin(k), 0.45), (0.35 * math.cos(k + 0.25), 0.35 * math.sin(k + 0.25), 1.15), (0.6 * math.cos(k), 0.6 * math.sin(k), 1.3 - 0.1 * (j % 3)), (0.35 * math.cos(k - 0.25), 0.35 * math.sin(k - 0.25), 1.15)], "paint#56733f@0.2", (o * math.cos(k), o * math.sin(k), -o)) for j, k in enumerate([0.7 * n for n in range(9)]) for o in (1, -1)]


def finish_top(g):
    """The library's outer walls: low green cases, and prints of plants above them."""
    b, crew, F3 = g["b"], g["CREW"], g["F3"]; tone = "paint#3d6b57@0.12"
    for a, c in (((36.6, 21.2), (4.1, 21.2)), ((3.8, 21.2), (-5.4, 21.2)), ((36.64, 3.6), (36.64, 21.1)), ((-5.44, 21.1), (-5.44, 0.4)), ((-5.4, 0.43), (16.4, 0.43))): band(g, a, c, F3, 1.1, tone)
    for i in range(9):
        x, y, f = ((6.4 + 3.2 * i, 21.18, (0, -1)) if i < 7 else (36.62, 5.0 + 4.0 * (i - 7), (-1, 0))); m, at, rt = b.hung(x, y, F3 + 1.35, f, 0.8, 1.1, WAL, "paint#ece6d4@0.1"); leaf = GRASS if i % 2 else TEAL; [m.face([at(0, 0.2 + 0.18 * k, 0.034), at(0.24 * o, 0.34 + 0.18 * k, 0.034), at(0.1 * o, 0.38 + 0.18 * k, 0.034)], leaf, (*f, 0)) for k in range(3) for o in (-1, 1)]; m.face([at(-0.01, 0.12, 0.034), at(0.01, 0.12, 0.034), at(0.01, 0.9, 0.034), at(-0.01, 0.9, 0.034)], WAL, (*f, 0)); i % 3 == 0 and m.face([at(0.09 * math.cos(n * PI / 4), 0.88 + 0.09 * math.sin(n * PI / 4), 0.035) for n in range(8)], RAINBOW[i % 5], (*f, 0))


def library(g):
    b, crew, F3, LOOK, BOOKS = g["b"], g["CREW"], g["F3"], g["LOOK"], g["BOOKS"]; r = crew.rnd; H = F3 + 4.1; D = g["D"]; w = lambda n, a, c, doors=(), look=BOOKS, **m: P.split(g, "f" + n, a, c, F3, H, 3, doors, look, step=5.0, **m)
    w("1", (3.9, 11.6), (3.9, 21.3), [D(2.0, 1.4), D(8.0, 1.2)]); w("2", (-5.7, 11.6), (3.9, 11.6), [D(2.4, 1.3)]); w("3", (-5.7, 3.5), (16.5, 3.5), [D(3.0, 1.4), D(18.6, 1.4)]); w("e1", (18.95, 0.35), (18.95, 3.4)); w("e2", (27.7, 0.35), (27.7, 3.4)); w("e3", (32.2, 0.35), (32.2, 3.4), [D(1.2, 1.1, leaf=None)]); washrooms(g, F3, 3, "library")
    # Shelves in ranks to both sides of a light well of tables under the skylights.
    ends = []
    for i, x in enumerate((8.0, 11.2, 14.4, 17.6, 20.8, 24.0, 27.2)):
        for f, o in ((-1, -0.2), (1, 0.2)): shelf(g, f"stack.{i}{f}", x + min(o, 0) - (0.02 if f < 0 else 0), 13.4, x + max(o, 0) + (0.02 if f > 0 else 0), 18.8, F3, 1.95, 3, OAK, (f, 0), 130 + i * 2 + f) if (i, f) not in ((3, 1), (0, -1), (6, 1)) else None
        m, at, rt = b.hung(x, 13.39, F3 + 1.4, (0, -1), 0.36, 0.42, RAINBOW[i % 6], WHITE, 0.012); m.text("ABCDEFG"[i], at(0, 0.12, 0.014), 0.22, DARK, 0.002, right=rt, fit=0.4)
    for i, x in enumerate((7.6, 15.2, 22.8)):
        for y in (8.4, 10.4): m = P.table(crew, x, y, F3, 2.4, 1.1, 3, 0, OAK, STEEL_, style="legs"); m.tube((0, 0, 0.75), (0, 0, 1.1), 0.015, INOX2, 5); m.box((-0.5, -0.09, 1.08), (0.5, 0.09, 1.14), "paint#3d6b57@0.1"); [P.chair(b.on(x, y, F3), x + u, y + s * 0.85, F3, 0 if s < 0 else PI, OAK, "canvas#3d6b57@0.25") for u in (-0.6, 0.6) for s in (-1, 1) if r.random() < 0.85]; [m.box((u, -0.3 + 0.1 * k, 0.75), (u + 0.24, 0.0 + 0.1 * k, 0.75 + 0.04 * (1 + k)), r.choice(("canvas#7b2a22@0.2", "canvas#35506a@0.2", "canvas#3d5a45@0.2")), "z-") for k, u in enumerate((-0.9, 0.55)) if r.random() < 0.7]
        crew.lamp(x, 9.4, F3 + 3.4, "#dfe9f2", 1000, 11, "library")
        m = crew.over(x, 9.3, H - 0.9); [m.box((min(s * 1.5, s * 1.44), -1.0, 0.55), (max(s * 1.5, s * 1.44), 1.0, 0.9), WHITE, "z+") for s in (-1, 1)]; [m.box((-1.5, min(s * 1.0, s * 0.94), 0.55), (1.5, max(s * 1.0, s * 0.94), 0.9), WHITE, "z+") for s in (-1, 1)]; m.face([(-1.42, -0.92, 0.88), (1.42, -0.92, 0.88), (1.42, 0.92, 0.88), (-1.42, 0.92, 0.88)], "paint#dcecf6@0!0.8", (0, 0, -1))
    # Picture books in boats and boxes, floor cushions, a wooden whale to sit in; machines for microfilm; the desk.
    for i, (x, y) in enumerate(((31.6, 9.4), (34.4, 9.4), (31.6, 12.2))): m = crew.thing("bookbox", x, y, F3, 1.4, 0.9, 0.7, 3, 0.1 * i); m.box((-0.7, -0.45, 0.1), (0.7, 0.45, 0.62), RAINBOW[i], "z-"); [m.box((-0.6 + 0.2 * k, -0.35 + 0.42 * j, 0.5), (-0.57 + 0.2 * k, -0.02 + 0.42 * j, 0.84), RAINBOW[(k + j + i) % 6], "z-") for k in range(7) for j in range(2)]
    m = crew.thing("whale", 33.8, 16.0, F3, 3.0, 1.3, 1.0, 3, 0.25)
    pts = [(-1.5, 0.15), (-1.3, 0.7), (-0.6, 1.0), (0.3, 0.9), (0.9, 0.55), (1.3, 0.75), (1.5, 1.1), (1.35, 0.4), (0.9, 0.12), (0.0, 0.0), (-1.0, 0.0)]
    for y0 in (-0.6, 0.54):
        for o in (0, 0.06): [m.face([(pts[i][0], y0 + o, pts[i][1]), (pts[i + 1][0], y0 + o, pts[i + 1][1]), (-0.2, y0 + o, 0.45)], "planks#5f8fb5@0.2", (0, 1 if o else -1, 0)) for i in range(len(pts) - 1)]
    m.box((-1.0, -0.54, 0.3), (0.8, 0.54, 0.38), "canvas#35506a@0.25"); [b.on(x, y, F3).lathe([(0.34, 0.0), (0.38, 0.12), (0.2, 0.2), (0.0, 0.2)], (x, y, F3), RAINBOW[i].replace("paint", "canvas"), 10) for i, (x, y) in enumerate(((31.2, 15.0), (31.9, 18.4), (33.4, 19.4), (35.6, 18.6), (30.9, 17.0)))]; rug(g, 30.4, 14.2, 36.4, 20.6, F3, "carpet#4f8f8c@0.2")
    m = crew.thing("counter", 28.6, 6.6, F3, 3.6, 0.8, 1.05, 3, PI); m.box((-1.8, -0.4, 0), (1.8, 0.34, 0.99), OAK, "z-"); m.box((-1.85, -0.44, 0.99), (1.85, 0.4, 1.05), WHITE); lab.monitor(Frame(0, 0, PI), m, 0.8, -0.1, 1.05, on=True); m.text("LIBRARY", (-0.3, 0.345, 0.45), 0.24, DARK, 0.004, right=(-1, 0, 0), fit=2.2); [m.box((-1.5 + 0.02 * k, -0.2, 1.05 + 0.05 * k), (-1.2 + 0.02 * k, 0.05, 1.1 + 0.05 * k), ("canvas#7b2a22@0.2", "canvas#35506a@0.2", "canvas#c9a45a@0.2")[k], "z-") for k in range(3)]; P.stool(b.on(28.6, 7.6, F3), 28.6, 7.6, F3, 0.62)
    # Reading room in the west: armchairs, a big globe, silence.
    for i, (x, y, a) in enumerate(((-4.6, 14.0, -HP - 0.3), (-4.6, 16.4, -HP), (-4.6, 18.8, -HP + 0.3), (-1.6, 20.4, PI), (0.8, 20.4, PI))): sofa(crew, x, y, F3, 3, a, 0.95, ("canvas#3d5a45@0.25", "canvas#6b2226@0.25")[i % 2])
    m = crew.thing("globe", -1.2, 16.4, F3, 1.1, 1.1, 1.5, 3); m.lathe([(0.0, 0.42), (0.3, 0.5), (0.5, 0.72), (0.56, 0.95), (0.5, 1.18), (0.3, 1.4), (0.0, 1.48)], (0, 0, 0), "paint#5f8fb5@0.25", 14); [m.box((0.5 * math.cos(a) - 0.12, 0.5 * math.sin(a) - 0.12, 0.8 + 0.1 * k), (0.5 * math.cos(a) + 0.12, 0.5 * math.sin(a) + 0.12, 1.1 + 0.1 * k), "paint#b8a45a@0.25") for k, a in enumerate((0.4, 2.2, 4.1))]; [m.beam((0.5 * math.cos(a), 0.5 * math.sin(a), 0), (0.42 * math.cos(a), 0.42 * math.sin(a), 0.7), 0.05, 0.05, WAL, caps=False) for a in (0.5, 2.6, 4.7)]; rug(g, -3.6, 13.6, 2.4, 19.4, F3, "carpet#5a2f2f@0.25"); [shelf(g, f"quiet.{i}", x, 11.72, x + 1.9, 12.06, F3, 2.1, 3, WAL, (0, 1), 150 + i) for i, x in enumerate((-1.6, 0.6))]; b.poster(3.78, 17.0, F3, (-1, 0), ["SILENCE"], ["IS ALSO", "AN ANSWER"], 0.7, 0.9, "paint#e6dfcc@0.12", "paint#5a2f2f@0.1"); [P.pendant(crew, x, y, F3 + 2.5, H, "library", 0.5, 700, 9, shade="paint#3d6b57@0.1", chain=False) for x, y in ((-3.0, 16.4), (1.2, 16.4))]
    # The old textbooks in a narrow room without a window; the hall before the stair.
    [shelf(g, f"old.{i}", -5.5 + i * 3.4, 0.55, -2.3 + i * 3.4, 0.9, F3, 2.2, 3, WAL, (0, 1), 160 + i) for i in range(6)]; m = crew.thing("steps", 6.6, 1.4, F3, 0.5, 0.8, 0.75, 3); [m.box((-0.25, -0.4 + 0.27 * i, 0), (0.25, -0.13 + 0.27 * i, 0.25 * (3 - i)), OAK, "z-") for i in range(3)]; lamps(g, [(-3, 2.2), (3, 2.2), (9, 2.2), (14.4, 2.2)], F3, "library", 1.3, 0.3, 500, 7, "#ffe2bd"); lamps(g, [(x, 4.75) for x in (-3, 5, 12, 19, 26, 33)] + [(x, y) for x in (9.6, 16, 22.4, 28.8) for y in (16.2,)] + [(33.4, 11), (33.4, 17.4)], F3, "library", 0.3, 1.3, 850, 9, "#fff4e2"); [b.chair(x, 7.4, F3, 0, "canvas#3d6b57@0.25") for x in (-4.4, -3.4)]; m = P.table(crew, -3.4, 8.6, F3, 3.0, 0.8, 3, 0, OAK, STEEL_, style="legs"); [m.box((u - 0.22, -0.2, 0.75), (u + 0.22, 0.2, 1.25), "paint#8d8a78@0.2", "z-") or m.upright([(u - 0.17, 0.85), (u + 0.17, 0.85), (u + 0.17, 1.18), (u - 0.17, 1.18)], -0.205, "paint#2f3a38@0.05", -1) for u in (-1.0, 0.0)]; b.cork(-3.0, 11.48, F3, (0, -1), 2.0, 1.1, 170); P.exit_sign(crew, 26.6, 5.0 - 1.38, F3 + 2.8, (0, 1)); P.extinguisher(crew, 18.4, 3.62, F3, (0, 1)); P.framed(crew, 13.0 - 2.0, 3.62, F3 + 1.4, (0, 1), 1.4, 1.0, 171)


# ---- The king's prison.
RUST = ("corrugated#7a4630@0.7", "steel#54483f@0.7", "paint#8a2a26@0.55", "paint#2f5f86@0.55", "paint#b0802a@0.55", "paint#5d6b60@0.55")


def bike_wall(crew, x0, y0, x1, y1, z, st, high=2, gaps=(), supports=None):
    """Bars out of bicycles: frames welded wheel to wheel, two high, between uprights of scaffold tube."""
    l = math.dist((x0, y0), (x1, y1)); a = math.atan2(y1 - y0, x1 - x0); n = max(1, round(l / 1.72)); step = l / n; q = crew.rnd
    for i in range(n):
        if i in gaps: continue
        u = (i + 0.5) / n; hh = 1.03 * high + 0.12; m = crew.thing("bikebars", x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, z, step, 0.16, hh, st, a, kind="partition", build="railing", supports=supports)
        for k in range(high): bicycle(m, 0.0 + 0.05 * (k % 2), 0, 0.03 + 1.02 * k, HP * (1 if (i + k) % 2 else -1) + q.uniform(-0.02, 0.02), RUST[(i * 2 + k * 3) % 6], 0.0)
        [m.box((s * step / 2 - 0.025, -0.03, 0), (s * step / 2 + 0.025, 0.03, hh), "steel#54483f@0.6", "z-") for s in (-1, 1)]; [m.box((-step / 2, -0.025, v), (step / 2, 0.025, v + 0.045), "steel#54483f@0.6", "x- x+") for v in (0.0, hh - 0.045)]


def bunk(crew, x, y, z, st, turn=0.0, k=0):
    m = crew.thing("bunk", x, y, z, 1.95, 0.8, 1.6, st, turn); [m.box((s * 0.95 - 0.04, t * 0.36 - 0.04, 0), (s * 0.95 + 0.04, t * 0.36 + 0.04, 1.6), "lumber#8a6a44@0.6", "z-") for s in (-1, 1) for t in (-1, 1)]
    for i, h in enumerate((0.35, 1.15)): m.box((-0.95, -0.38, h), (0.95, 0.38, h + 0.05), "lumber#a47e50@0.5"); m.box((-0.9, -0.34, h + 0.05), (0.9, 0.34, h + 0.13), "canvas#b5a585@0.6", "z-"); m.box((-0.3 + 0.1 * i, -0.36, h + 0.13), (0.88, 0.36, h + 0.19), ("canvas#6a6f5a@0.5", "canvas#5a4a42@0.5", "canvas#7a7468@0.5")[(k + i) % 3], "z-")


def bucket(m, x, y, z): m.lathe([(0.11, 0), (0.15, 0.28), (0.13, 0.28), (0.1, 0.03), (0.0, 0.03)], (x, y, z), "steel#7d8284@0.5", 9)


def prison(g):
    b, crew, kit, L, F1, F2, F3 = (g[k] for k in ("b", "CREW", "kit", "L", "F1", "F2", "F3")); r = crew.rnd
    # The gate across the entrance hall, two bicycles high, one leaf standing open; the clerk who counts heads.
    bike_wall(crew, -13.2, -5.4, -10.0, -5.4, F2, 1); bike_wall(crew, -8.2, -5.4, -4.7, -5.4, F2, 1); bike_wall(crew, -8.2, -5.3, -7.7, -3.6, F2, 1); m = P.table(crew, -11.8, -14.6, F2, 1.8, 0.8, 1, 0.2, "lumber#8a6a44@0.6", "lumber#6e5236@0.6", style="trestle"); m.box((-0.5, -0.25, 0.75), (0.1, 0.2, 0.8), "canvas#6b2226@0.4"); P.candles(m, 0.6, 0.1, 0.75, 3, 3); crew.lamp(-11.4, -14.4, F2 + 1.3, "#ffb060", 260, 5, "candles"); P.fire_basket(crew, -5.6, -7.2, F2, 1)
    # Three cages in the hall of tables, desks pushed together as beds; the tables outside belong to the guard.
    for i, (x0, y0, x1, y1) in enumerate(((5.6, -14.9, 10.8, -10.2), (11.2, -4.6, 16.2, 0.6))):
        bike_wall(crew, x0, y1 if i == 0 else y0, x1, y1 if i == 0 else y0, F2, 1, gaps=(1,)); bike_wall(crew, x0, y0, x0, y1, F2, 1); bike_wall(crew, x1, y0, x1, y1, F2, 1) if i == 0 else bike_wall(crew, x0, y1, x1, y1, F2, 1, gaps=())
    # Bunks along the lounge wall for the guard; prisoners' straw and buckets in the cages.
    for i, x in enumerate((-20.6, -18.2)): bunk(crew, x, 2.4, F2, 1, 0, i)
    for x, y, a in ((9.9, -13.9, 0.0), (15.3, -0.1, 0.0), (15.4, -3.9, 0.1)): m = crew.thing("straw", x, y, F2, 1.4, 0.8, 0.2, 1, a); m.lathe([(0.75, 0), (0.6, 0.14), (0.3, 0.2), (0.0, 0.2)], (0, 0, 0), "canvas#b39a5a@0.6", 9); m.box((-0.5, -0.3, 0.18), (0.4, 0.3, 0.22), "canvas#5a4a42@0.5", "z-"); bucket(m, 0.85, 0.35, 0)
    P.lab_light(crew, 4.6, -9.6, F2, 1, -0.6); P.lab_light(crew, 10.0, -5.2, F2, 1, -1.9)
    # The court in the lecture hall: the bench on the demonstration table, a cage as dock, the king's cloth over the blackboards.
    bike_wall(crew, -31.4, -7.4, -28.6, -7.4, F1, 0); bike_wall(crew, -28.5, -7.4, -28.5, -5.6, F1, 0); m = crew.thing("throne", -32.4, -10.9, F1, 0.9, 0.8, 1.9, 0, -HP); m.box((-0.45, -0.4, 0), (0.45, 0.3, 0.5), WAL, "z-"); m.box((-0.45, -0.4, 0.5), (0.45, -0.28, 1.9), "canvas#6f1a24@0.3", "z-"); [m.box((min(s * 0.45, s * 0.35), -0.3, 0.5), (max(s * 0.45, s * 0.35), 0.28, 0.75), WAL, "z-") for s in (-1, 1)]; P.shield(m, (0, -0.27, 1.6), (-1, 0, 0), (0, 0, 1), 0.22)
    wall = [p for p in kit.panels if p.name.startswith("bw.1")]; near = min(wall, key=lambda p: abs(p.center[1] + 10.4)).name
    cloth(kit, "kingcloth.1", (-33.15, -9.8, F2 + 1.9), 2.2, 3.0, -HP, near, 1, True, 5); m = b.on(-30.0, -13.0, F1); P.fire_basket(crew, -29.0, -16.6, F1, 0)
    # The interrogation: a chair under the laboratory lamp, facing the mirror; behind the glass a clerk with candle and list, a crossbow in the corner.
    P.lab_light(crew, -2.9, 0.6, F1, 0, -2.4, power(g)); m = crew.thing("prisoner", 1.5, -1.9, F1, 0.6, 0.6, 1.0, 0, -HP); P.chair(m, 0, 0, 0, 0, "lumber#6e5236@0.6"); [m.box((s * 0.21 - 0.03, -0.1, 0.62), (s * 0.21 + 0.03, 0.16, 0.66), "canvas#4a3a2a@0.5") for s in (-1, 1)]; m.tube((0.25, -0.2, 0.05), (0.55, -0.5, 0.02), 0.025, "steel#54483f@0.6", 5)
    m = b.on(5.0, -3.2, F1); P.candles(m, 4.55, -3.6, F1 + 0.88, 3, 8, 0.07); crew.lamp(4.8, -3.5, F1 + 1.3, "#ffb060", 130, 3.5, "candles"); m.box((4.4, -3.1, F1 + 0.88), (4.66, -2.7, F1 + 0.9), "canvas#d8c9a0@0.4", "z-"); P.arms(crew, 6.6, 3.0, F1, 0, PI, 6, 1.6)
    for i, words in enumerate((("NAMES", "PLACES"), ("AGAIN",))): m, at, rt = b.hung(-4.28, -4.6 + i * 1.3, F1 + 1.3, (1, 0), 0.6, 0.8, "lumber#6e5236@0.6", "canvas#d8c9a0@0.4", 0.015); [m.text(t, at(0, 0.5 - 0.22 * k, 0.018), 0.13, "paint#4a1a18@0.2", 0.002, right=rt, fit=0.5) for k, t in enumerate(words)]
    # Where the bars are made: the print shop. A forge, half a bicycle on the anvil, wheels in a heap, sparks and cold light.
    P.forge(crew, 26.6, 18.6, F1, 1, PI, 2.0); m = crew.thing("anvil", 28.6, 17.2, F1, 0.7, 0.35, 0.75, 1, 0.4, build="steelColumn"); m.box((-0.16, -0.14, 0), (0.16, 0.14, 0.45), "planks#6d6153@0.5", "z-"); m.box((-0.3, -0.1, 0.45), (0.3, 0.1, 0.72), "steel#3f4345@0.4"); m.beam((-0.4, 0, 0.75), (0.3, 0.05, 0.78), 0.03, 0.03, "steel#c4622d@0!0.8")
    for i in range(14): a = i * 0.7; m = b.on(31.0, 16.4, F1); wheel(m, 31.0 + 0.5 * math.cos(a) * (0.4 + 0.05 * i), 16.4 + 0.5 * math.sin(a) * (0.4 + 0.05 * i), F1 + 0.05 + 0.045 * i, 0.12 * math.sin(i * 1.7), RUST[i % 2])
    m = crew.thing("halfbike", 32.4, 13.6, F1, 0.6, 1.7, 1.0, 1, 0.5, build="railing"); bicycle(m, 0, 0, 0.0, 0.0, RUST[3], 0.2); m = crew.thing("halfbike", 33.2, 14.6, F1, 0.6, 1.7, 1.0, 1, 0.9, build="railing"); bicycle(m, 0, 0, 0.0, 0.0, RUST[4], -0.2); P.lab_light(crew, 34.2, 12.4, F1, 1, 0.9); P.lab_light(crew, 23.9, 16.6, F1, 1, -1.2); P.arms(crew, 34.0, 6.5, F1, 1, 0, 8, 2.2)
    # A cage at the end of the long corridor, watched from a stool; children's room turned guard room; straw in the archive.
    m = P.table(crew, 6.2, 9.0, L, 1.7, 0.8, 0, HP, "lumber#8a6a44@0.6", "lumber#6e5236@0.6", style="trestle"); P.candles(m, 0.4, 0.1, 0.75, 3, 4); crew.lamp(6.2, 9.4, L + 1.3, "#ffb060", 240, 5, "candles"); m.box((-0.5, -0.2, 0.75), (-0.2, 0.15, 0.95), "canvas#6f1a24@0.4", "z-"); [P.stool(b.on(6.2, 9.0, L), 6.2 + u, 9.0 + v, L, 0.46, 0.17, "lumber#8a6a44@0.6") for u, v in ((-0.8, 0.3), (0.8, -0.3))]
    m = crew.thing("weaponpile", 13.9, 15.9, L, 1.1, 0.8, 0.8, 0, 0.3); P.barrel(m, -0.25, 0, 0, 0.75, 0.26); [m.beam((-0.25 + 0.05 * i, 0.04 * (-1) ** i, 0.3), (-0.4 + 0.16 * i, 0.12 * (-1) ** i, 1.7), 0.025, 0.025, "planks#6d5338@0.5") for i in range(5)]; m.box((0.1, -0.3, 0), (0.55, 0.3, 0.3), "lumber#8a6a44@0.6", "z-")
    for x, y in ((9.4 + 0.5, -11.0), (3.4, -10.6)): m = crew.thing("straw", x, y, F1, 1.4, 0.8, 0.2, 0, 0.1); m.lathe([(0.75, 0), (0.6, 0.14), (0.3, 0.2), (0.0, 0.2)], (0, 0, 0), "canvas#b39a5a@0.6", 9)
    # Upstairs the lookout: a telescope on the reading table and a map weighed down with books.
    m = b.on(15.2, 8.4, F3); m.face([(14.2, 7.95, F3 + 0.756), (15.0, 7.95, F3 + 0.756), (15.0, 8.8, F3 + 0.756), (14.2, 8.8, F3 + 0.756)], "canvas#d8c9a0@0.4", (0, 0, 1)); P.candles(m, 15.9, 8.7, F3 + 0.75, 3, 9); crew.lamp(15.6, 8.6, F3 + 1.4, "#ffb060", 220, 5, "candles"); bunk(crew, 12.8, 20.5, F3, 3, 0, 2)


def power(g): return "workshop"


def wheel(m, x, y, z, tilt, tone):
    n = 10; ring = lambda q, d: [(x + q * math.cos(2 * PI * i / n), y + q * math.sin(2 * PI * i / n), z + q * tilt * math.cos(2 * PI * i / n) + d) for i in range(n)]; a, c = ring(0.33, 0.0), ring(0.28, 0.0)
    for i in range(n): j = (i + 1) % n; m.quad(a[i], a[j], c[j], c[i], "paint#1a1a1b@0.4", (0, 0, 1)); m.quad(a[i], a[j], c[j], c[i], "paint#1a1a1b@0.4", (0, 0, -1))
    [m.beam(c[i], c[(i + 5) % n], 0.008, 0.008, tone, caps=False) for i in range(3)]
