"""Step 8, north of West Woods Street: the lawn between Thornton House and the street. South of the street it goes on in west-greenhouses/between.py.

Known from the survey: the slope, the sidewalks, the big trees. Guessed: the low street wall, the stones across the lawn, tables, the shuttle stop, the marker."""
from camp import CANDLE, FLAME, SET, TIMBER, lantern, sacks
from plan import *
from things import *
from hill import small

FIELD, INK, POSTW = "paint#5a1c22@0.2", "paint#e6dcc0@0.1", "planks#7b5734@0.35"
WALL_X, GATE = 29.6, (12.0, 14.3)                   # the street wall and the gap the stones lead to
STONES = [(3.4, 18.6), (11.0, 16.4), (19.5, 14.3), (29.4, 13.1), (31.2, 13.1)]


def near(p, at): return p.mesh(at, True)


def street_wall():
    """Dry stone, knee high from the lawn and chest high for somebody who kneels on the sidewalk."""
    for a, b in (((WALL_X, 1.5), (WALL_X, GATE[0])), ((WALL_X, GATE[1]), (WALL_X, 24.8)), ((WALL_X, 24.8), (21.6, 25.1))):
        n = max(1, round(math.dist(a, b) / 3.4)); line = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]; STREET.wall(line, [land(*q) - 0.8 for q in line], [land(*q) + 0.78 for q in line], 0.42, STONE, "ashlar#b0a58b@0.55", step=3.6)
    for y in GATE: z = land(WALL_X, y); p, m = planted(f"b.pier{y}", (WALL_X, y), z - 0.6, (0.6, 0.6, 1.65), "limestone"); m.box((-0.3, -0.3, 0), (0.3, 0.3, 1.57), STONE, "z-"); m.box((-0.36, -0.36, 1.57), (0.36, 0.36, 1.68), "ashlar#b0a58b@0.55")


def stones():
    """Flat stones across the grass: the short cut everybody took to the shuttle."""
    host = KIT.panel("b.stones", "column", "concrete", (14.0, 15.0, -6.5), 0.0, 0.0, (0.6, 0.2, 0.6), 0); m = host.mesh((0, 0, 0)); k = 0; left = 0.0  # never a `floor`: the simulation forgets the ground above one
    for a, b in zip(STONES, STONES[1:]):
        l = math.dist(a, b); d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); s = left
        while s < l:
            x, y = a[0] + d[0] * s - d[1] * 0.13 * (roll("sw", k) - 0.5), a[1] + d[1] * s + d[0] * 0.13 * (roll("sw", k) - 0.5); r = 0.42 + 0.1 * roll("sr", k); t = 6.28 * roll("st", k)
            lay(land, [(x + r * (0.85 + 0.3 * roll("sq", k, i)) * math.cos(t + 1.0472 * i), y + r * (0.85 + 0.3 * roll("sq", k, i)) * math.sin(t + 1.0472 * i)) for i in range(6)], pick(("ashlar#a89f8a@0.6", "ashlar#9b937f@0.65", "ashlar#b3a88f@0.55"), "sc", k), m, 0.03); s += 0.98; k += 1
        left = s - l


def table(name, x, y, t):
    z = land(x, y); wood = "planks#8a7a62@0.6"; p, m = planted(name, (x, y), z - 0.02, (1.9, 0.8, 0.78), turn=t)
    for v in (-0.3, 0.0, 0.3): m.box((-0.95, v - 0.13, 0.73), (0.95, v + 0.13, 0.77), wood)
    for s in (-1, 1):
        q, n = planted(f"{name}.b{s}", (x - math.sin(t) * 0.72 * s, y + math.cos(t) * 0.72 * s), z - 0.02, (1.9, 0.28, 0.46), turn=t); n.box((-0.95, -0.14, 0.42), (0.95, 0.14, 0.46), wood)
        for u in (-0.7, 0.7): m.beam((u, s * 0.2, 0.73), (u, s * 0.66, -0.1), 0.05, 0.09, wood, up=(1, 0, 0), caps=False)
    for u in (-0.7, 0.7): m.box((u - 0.025, -0.84, 0.33), (u + 0.025, 0.84, 0.42), wood)
    return p, m


def shuttle():
    """The stop on West Woods Street: a roof on four posts, a bench, a timetable that ends on the nineteenth of December."""
    x, y = 30.75, 18.6; z = land(x, y) + 0.02; steel, high = "steel#3b4a45@0.3", 2.35
    for i, (a, b) in enumerate(((-0.55, -1.6), (0.55, -1.6), (0.55, 1.6), (-0.55, 1.6))): p, m = planted(f"b.stop{i}", (x + a, y + b), z - 0.4, (0.09, 0.09, high + 0.4), "steelColumn", kind="column", health=250); m.box((-0.045, -0.045, 0), (0.045, 0.045, high + 0.4), steel, "z- z+")
    p = KIT.panel("b.stoproof", "roof", "metalSheet", (x + 0.08, y, z + high + 0.05), 0.0, 0.0, (1.6, 3.7, 0.1), 0, supports="b.stop0,b.stop1,b.stop2,b.stop3", need=0.5); p.mesh((x, y, z + high)).box((-0.72, -1.85, 0), (0.88, 1.85, 0.1), "seamMetal#5a2a2a@0.35")
    p, m = planted("b.stopback", (x - 0.55, y), z - 0.05, (0.06, 3.1, 1.15), "metalSheet"); m.box((-0.03, -1.55, 0.3), (0.03, 1.55, 1.2), "paint#55615c@0.35"); m.beam((0, -1.55, 1.9), (0, 1.55, 1.9), 0.04, 0.04, steel, caps=False)
    p, m = planted("b.stopbench", (x - 0.25, y - 0.2), z - 0.02, (0.4, 2.2, 0.48)); m.box((-0.2, -1.1, 0.42), (0.2, 1.1, 0.48), POSTW); [m.box((-0.15, s - 0.03, 0), (0.15, s + 0.03, 0.42), steel, "z- z+") for s in (-0.9, 0.9)]
    KIT.light((x, y, z + high - 0.15), "#ffe0b0", 260, 7, "walk"); p.mesh((x, y, z), True).box((-0.1, -0.5, high - 0.04), (0.1, 0.5, high), "paint#ffe9c4@0!0.8", "z+")
    x, y = 31.35, 21.6; z = land(x, y); p, m = planted("b.stopsign", (x, y), z - 0.3, (0.5, 0.1, 2.9), "metalSheet", kind="rail", health=80); m.tube((0, 0, 0), (0, 0, 2.9), 0.03, steel, 6); m.box((0.03, -0.012, 2.2), (0.55, 0.012, 2.85), FIELD); m.box((-0.03, -0.045, 1.35), (0.33, -0.03, 1.85), "paint#e6dcc0@0.2"); n = near(p, (x, y, z - 0.3))
    for o, r in ((0.013, (-1, 0, 0)), (-0.013, (1, 0, 0))): small(n, "SHUTTLE", (0.29, o, 2.62), 0.1, INK, r, fit=0.46); small(n, "STOP 4", (0.29, o, 2.38), 0.1, INK, r, fit=0.4)
    for i, t in enumerate(("CAMPUS LOOP", "LAST BUS 19 DEC", "NEXT BUS 18 JAN")): small(n, t, (0.15, -0.046, 1.72 - 0.12 * i), 0.045, "paint#2b2118@0.1", (1, 0, 0), fit=0.32)


def marker():
    """A cast plate by the gap, for whoever wonders about the house."""
    x, y = 28.7, 15.6; z = land(x, y); t = math.pi / 2; p, m = planted("b.marker", (x, y), z - 0.3, (0.8, 0.1, 2.05), "metalSheet", t, kind="rail"); m.tube((0, 0, 0), (0, 0, 1.3), 0.04, "steel#6d7370@0.3", 7, caps=False); m.box((-0.38, -0.025, 1.3), (0.38, 0.025, 2.02), "paint#3a3f3c@0.25"); m.box((-0.42, -0.03, 2.02), (0.42, 0.03, 2.06), "paint#a9ada6@0.3"); n = near(p, (x, y, z - 0.3))
    for i, (w, h) in enumerate((("THORNTON HOUSE", 0.075), ("BUILT 1907 AS A FAMILY HOME", 0.045), ("ON THE HILL ABOVE THE TOWN", 0.045), ("SINCE THEN IT HAS LOST ITS", 0.045), ("BEDS AND GAINED ITS DESKS", 0.045))): small(n, w, (0, -0.027, 1.88 - 0.115 * i), h, "paint#d5d8d0@0.2", (1, 0, 0), fit=0.7)


def lawn():
    p, m = table("b.table0", 17.4, 10.2, 0.25); table("b.table1", 10.2, 20.8, -0.1); table("b.table2", 23.6, 19.6, 1.35)
    for k, y in enumerate((16.9, 22.6)):  # washer boxes: the lunch hour's sport
        x = 15.4 + 0.2 * k; z = land(x, y); q, n = planted(f"b.washer{k}", (x, y), z - 0.02, (0.6, 0.6, 0.13), turn=0.05); n.box((-0.3, -0.3, 0), (0.3, 0.3, 0.13), "paint#5a1c22@0.45", "z- z+"); n.box((-0.26, -0.26, 0.04), (0.26, 0.26, 0.05), "canvas#a39a83@0.7", "z- x- x+ y- y+"); n.tube((0, 0, 0.04), (0, 0, 0.12), 0.06, "steel#8f9496@0.4", 8, caps=False)
    STREET.lamp(21.2, 12.6, land(21.2, 12.6), base=land(21.2, 12.6) - 0.6); STREET.bin(28.7, 16.9, land(28.7, 16.9))
    for i, (x, y, t) in enumerate(((31.0, 4.2, math.pi / 2), (31.05, 7.0, math.pi / 2 + 0.05))): barrier(KIT, land, f"b.barrier{i}", x, y, t, -0.7)


def spikes(name, x, y, t):
    """A beam with stakes through it. Two hands move it, a car does not."""
    z = land(x, y); p, m = planted(name, (x, y), z - 0.02, (2.6, 0.9, 0.95), "woodPost", t, SET, "rail", health=220); m.box((-1.3, -0.08, 0.42), (1.3, 0.08, 0.58), TIMBER)
    for i in range(6):
        u = -1.1 + 0.44 * i
        for s in (-1, 1): m.tube((u, -0.48 * s, 0.0), (u, 0.42 * s, 0.98), 0.035, "lumber#a8865c@0.4", 5, 0.008, caps=False)


def watch():
    """The set `occupied`: the king's men hold the crossing from behind the street wall, and dry their coats on the lawn."""
    x, y = 28.2, 22.6; sacks("o.sacks4", x + 0.9, y, land(x + 0.9, y) - 0.04, 0, math.pi / 2, 2.6, 4, False); sacks("o.sacks5", x - 0.4, y + 1.6, land(x - 0.4, y + 1.6) - 0.04, 0, 0.05, 2.0, 4, False)
    spikes("o.spikes0", 31.3, 10.0, math.pi / 2); spikes("o.spikes1", 31.7, 25.4, 0.5); x, y = 22.6, 23.0; z = land(x, y)  # a kettle on three legs
    p, m = planted("o.kettle", (x, y), z - 0.03, (0.9, 0.9, 1.0), "metalSheet", set_=SET, health=120)
    for i in range(3): a = 0.5 + 2.094 * i; m.tube((0.62 * math.cos(a), 0.62 * math.sin(a), 0), (0, 0, 1.7), 0.022, TIMBER, 5, caps=False)
    m.tube((0, 0, 0.92), (0, 0, 1.66), 0.008, IRON, 4, caps=False); m.lathe([(0.1, 0.42), (0.24, 0.52), (0.26, 0.78), (0.2, 0.86), (0.0, 0.8)], (0, 0, 0), "charred#2c2622@0.9", 10)
    for i in range(7): a = 0.9 * i; m.lathe([(0.1, 0), (0.08, 0.1), (0, 0.13)], (0.5 * math.cos(a), 0.5 * math.sin(a), 0), "fieldstone#8f8874@0.6", 5)
    for i in range(4): a = 1.6 * i; m.face([(0.16 * math.cos(a), 0.16 * math.sin(a), 0.06), (0.16 * math.cos(a + 0.9), 0.16 * math.sin(a + 0.9), 0.06), (0.03, 0, 0.36 + 0.1 * (i % 2))], "paint#ffb04a@0!1", (math.cos(a + 0.4), math.sin(a + 0.4), 0.3))
    KIT.light((x, y, z + 0.9), FLAME, 700, 12, SET, flicker=0.4)
    a, b = (6.6, 23.4), (13.4, 24.2); za, zb = land(*a), land(*b); d = ((b[0] - a[0]), (b[1] - a[1])); L = math.hypot(*d); t = math.atan2(d[1], d[0])
    for i, (q, zz) in enumerate(((a, za), (b, zb))): p, m = planted(f"o.linepost{i}", q, zz - 0.3, (0.12, 0.12, 2.4), "woodPost", set_=SET, kind="rail"); m.box((-0.05, -0.05, 0), (0.05, 0.05, 2.4), TIMBER, "z-")
    m = next(p for p in KIT.panels if p.name == "o.linepost0").mesh((*a, 0)); at = lambda s: (d[0] * s, d[1] * s, za + 2.0 + (zb - za) * s - 0.9 * s * (1 - s)); [m.beam(at(i / 6), at((i + 1) / 6), 0.012, 0.012, "lumber#c9b58e@0.4", caps=False) for i in range(6)]
    for i, (s, w, h, c) in enumerate(((0.12, 0.8, 1.05, 0), (0.27, 0.8, 1.0, 1), (0.42, 1.3, 1.2, 2), (0.62, 0.8, 1.05, 0), (0.78, 0.5, 0.6, 3), (0.88, 0.5, 0.65, 3))):  # coats, a blanket, shirts
        p0, p1 = at(s - w / L / 2), at(s + w / L / 2); sway = 0.12 * (roll("sway", i) - 0.3); nx, ny = -d[1] / L * sway, d[0] / L * sway; cloth = ("canvas#6f1a24@0.3", "canvas#7a2630@0.35", "canvas#6a6450@0.5", "canvas#cfc6ae@0.4")[c]; q = [p0, p1, (p1[0] + nx, p1[1] + ny, p1[2] - h), (p0[0] + nx, p0[1] + ny, p0[2] - h)]; m.face(q, cloth); m.face(q[::-1], cloth)
    KIT.place("Occupation: set `occupied`", "Watch at the crossing", (27.6, 22.4, land(27.6, 22.4)), "sacks behind the street wall; sees Sima Hall's street gate and the greenhouses' forecourt"); KIT.place("Occupation: set `occupied`", "Kettle on the lawn", (21.4, 22.0, land(21.4, 22.0)), "a small fire; coats dry on a line behind it")


def everything():
    street_wall(); stones(); shuttle(); marker(); lawn(); watch(); P = KIT.place; o = lambda x, y: (x, y, land(x, y))
    for name, p, note in (("Gap in the street wall", o(30.4, 13.1), "stones lead from here across the lawn to the porch"), ("Shuttle stop", o(31.9, 18.4), "a roof, a bench, no bus before January"), ("Lawn below the house", o(20.0, 16.2), "three tables, a big tree, a wall to kneel behind; otherwise open")): P("Between", name, p, note)
    KIT.info["clear"] += [[[round(x, 2), round(y, 2)] for x, y in r] for r in (box(28.6, 1.0, 32.2, 25.6), box(21.0, 24.3, 30.4, 25.8), [(3.4, 17.6), (11.0, 15.4), (28.8, 12.0), (28.8, 14.3), (11.0, 17.4), (3.4, 19.6)], box(15.8, 8.8, 19.0, 11.6), box(8.6, 19.4, 11.8, 22.2), box(22.2, 18.0, 25.0, 21.2), box(21.6, 22.0, 23.6, 24.0))]
