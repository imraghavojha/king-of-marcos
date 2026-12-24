"""The rooms of Taylor-Murphy, the house of history. Upstairs one long panelled reading room walks through the centuries, and ends in the one nobody has written yet.

Nothing here moves a panel of model.py. x is north and y west, so the Quad is at -x. G is the ground floor, U the floor above.
Walls of the rooms: ranges south x -16.8..-5.6, north x 8.8..16.7, east y -16.7..-5.6, west y 8.8..; the corner rooms are L-shaped.
"""

import math

from inside import DARK, STEEL, Looks
from props import BOOKS, BRASS, CARD, DARKWOOD, GOLD, INK, IRON, LINEN, LUMBER, MUGS, PAPER, RED, T3, WOOD, WOOLS, Pen, dice
from things import (BLACK, BRIGHTS, E, GLOW, IVORY, N, OAK, S, W, armchair, basket, bench, bicycle, cabinet, dress, frame, globeofearth, inner, ladder, oval, pendant, portrait, radiator, radio, sconce,
                    standard, stove, suitcase, telephone, typewriter)

G, U = 0.45, 4.1
WALNUT, RAIL, FIELD = "planks#4f3322@0.2", "planks#3d2718@0.2", "planks#5c3c28@0.2"
SLATE, CHALK = "slate#2f3b36@0.2", "paint#d9d8cc@0.1"
LOOKS = Looks("plaster#ddd3bd@0.2", None, None, "planks#5e3f28@0.15", "paint#8f2b22@0.15", "planks#5e3f28@0.15")


def lamps(b):
    """The same lamps in the same places: opal globes on brass stems, where flat office panels were."""
    roof = {(-11, -5): 9.3, (-11, 5.5): 9.3, (-11, 13): 9.3, (-11, -13): 8.65, (13, -13): 8.65, (2, -12): 8.95}
    def lamp(x, y, z, w=0.6, d=1.2, circuit="room", candela=420, radius=7.5, color="#ffdfb2", hang=0.0, light=True):
        if light: b.kit.light((x, y, z - 0.75 if w > 0.5 else z - 0.4), color, candela, radius, circuit)
        r, top, low = (0.17, roof.get((x, y), z) if z > 5 else z, z - 0.62) if w > 0.5 else (0.11, z, z - 0.30)
        q = Pen(b.above(x, y, z - 2.0), x, y, low); q.rod((0, 0, r), (0, 0, top - low), 0.012, BRASS, 4); q.m.lathe([(0.0, -r), (r * 0.8, -r * 0.6), (r, 0.0), (r * 0.8, r * 0.6), (0.05, r)], q.o, GLOW, 8)
    b.lamp = lamp; b.board = lambda *_, **__: None


def rooms(h):
    kit = h.kit; b = dress(h, LOOKS)
    inner(kit, lambda p: p.name.startswith("T.e") and p.name.split(".")[2] == "1" and p.center[0] < -5.7, WALNUT)
    inner(kit, lambda p: p.name.startswith("T.e") and p.name.split(".")[2] == "0" and p.center[0] > 5.9 and p.center[1] > 8.8, "brickOld#a87a62@0.35")
    inner(kit, lambda p: p.name.startswith("T.e") and p.name.split(".")[2] == "0" and p.center[0] > 5.9 and p.center[1] < -8.8, "brickPainted#d6c7a6@0.3")
    tile, a0, a1 = "tileFloor#b9ad98@0.2", -5.6, 8.8  # boards in the rooms, tiles stay in the arcade and the gallery
    for p in kit.panels:
        if p.kind != "floor" or not p.name.startswith("T.f"): continue
        (x, y), (w, d) = p.center[:2], p.props["size"][:2]; x0, x1, y0, y1 = x - w / 2, x + w / 2, y - d / 2, y + d / 2; wood = "woodFloor#86664a@0.4" if p.name.startswith("T.f0") else "woodFloor#6f4c34@0.3"
        if x0 > a0 - 0.05 and x1 < a1 + 0.05 and y0 > a0 - 0.05 and y1 < a1 + 0.05: continue
        if x1 < a0 + 0.05 or x0 > a1 - 0.05 or y1 < a0 + 0.05 or y0 > a1 - 0.05:
            for (_, inside, _t), m in p.meshes.items():
                if tile in m.parts: m.parts[wood] = m.parts.pop(tile)
            continue
        q = Pen(p.mesh((0, 0, 0), True), 0, 0, G if p.name.startswith("T.f0") else U)  # a piece that lies on both sides of the wall gets boards up to the wall
        for u0, v0, u1, v1 in ((x0, y0, min(x1, a0), y1), (max(x0, a1), y0, x1, y1), (max(x0, a0), y0, min(x1, a1), min(y1, a0)), (max(x0, a0), max(y0, a1), min(x1, a1), y1)):
            if u1 - u0 > 0.02 and v1 - v0 > 0.02: q.flat(u0 - 0.012, v0 - 0.012, u1 + 0.012, v1 + 0.012, 0.004, wood)
    entrance(b); trial(b); school(b); river(b); tape(b); easthall(b); dig(b); press(b); common(b); three(b); arcade(b)
    reading(b); unwritten(b); issue(b); seminar(b); castle(b); prints(b); letters(b); night(b); gallery(b)
    for n, q, note in (("The people against the king", (-10.4, -3.4, G), ""), ("School of 1901", (-10.0, 5.4, G), ""), ("The river of 1921", (10.0, 0.8, G), "a flood on the floor"), ("Voices", (-9.0, -11.0, G), "tape room"), ("The dig", (12.8, -10.4, G), ""), ("Printing shop", (12.8, 11.2, G), ""), ("Common room", (4.9, 10.0, G), ""), ("Three professors", (-10.6, 11.0, G), "")): kit.place("Taylor-Murphy, rooms below", n, q, note)
    for n, q, note in (("Reading room, first bay", (-11.3, -10.2, U), "the four bays lie in one line"), ("Reading room, last bay", (-11.3, 11.0, U), "the books nobody has written yet"), ("Issue desk", (-3.2, -6.8, U), ""), ("Seminar", (1.6, -7.0, U), ""), ("Cardboard castle", (12.8, -10.0, U), ""), ("Photographs", (12.6, 0.8, U), ""), ("Letters", (12.8, 11.0, U), ""), ("Night quarters", (4.9, 10.0, U), "")): kit.place("Taylor-Murphy, rooms above", n, q, note)


def slate(w, u, h, wide, high, lines, size=0.15, frame_=OAK):
    w.box(u - wide / 2 - 0.05, 0, h - 0.05, u + wide / 2 + 0.05, 0.03, h + high + 0.05, frame_, "v-"); w.pin(u - wide / 2, h, u + wide / 2, h + high, SLATE, 0.033); w.box(u - wide / 2, 0.03, h - 0.06, u + wide / 2, 0.09, h - 0.03, frame_); n = len(lines)
    for i, t in enumerate(lines): t and w.write(t, u, h + high - (i + 0.75) * high / n, min(size, high / n * 0.6), CHALK, 0.037, fit=wide * 0.92)


def table(b, name, x0, y0, x1, y1, z, storey, high=0.75, top=OAK, legs=WALNUT):
    """A heavy table on turned legs. The pen stands on its top, u along the longer side."""
    m = b.part(name, x0, y0, x1, y1, z, z + high, storey); along = x1 - x0 >= y1 - y0; q = Pen(m, (x0 + x1) / 2, (y0 + y1) / 2, z, 0.0 if along else math.pi / 2); l, d = ((x1 - x0) / 2, (y1 - y0) / 2) if along else ((y1 - y0) / 2, (x1 - x0) / 2)
    q.box(-l, -d, high - 0.05, l, d, high, top, ""); q.box(-l + 0.1, -d + 0.1, high - 0.15, l - 0.1, d - 0.1, high - 0.05, legs, "h- h+")
    for a in ((-1, 1) if l < 1.6 else (-1, 0, 1)):
        for c in (-1, 1): q.cyl(a * (l - 0.14), c * (d - 0.14), 0, high - 0.1, 0.045, legs, 6, 0.055)
    return q.at(0, 0, high)


# Ground floor.

def entrance(b):
    z = G; q = b.pen(-11.3, 0, z); q.flat(-5.4, -0.75, 5.4, 0.75, 0.006, "carpet#7a2f2a@0.4"); [q.flat(-5.4, k * 0.68 - 0.03, 5.4, k * 0.68 + 0.03, 0.008, "carpet#c2a05a@0.4") for k in (-1, 1)]
    s, n = (lambda x: b.wall(x, -1.32, z, S)), (lambda x: b.wall(x, 1.32, z, N))
    r = dice(6)
    for i, y in enumerate(("1776", "1836", "1851", "1899", "1921", "1964", "1980")): w = s(-15.6 + i * 0.62 if i < 6 else -8.9); w.print(y, 0, 2.32 if i % 2 else 2.08, 0.15, "planks#5e3f28@0.15", 0.008, fit=0.55, font="serif")
    for i, x in enumerate((-15.2, -13.9, -12.6)): portrait(s(x), 0, 1.15, 0.62, 0.8, 12 + i)
    portrait(s(-8.2), 0, 1.15, 0.7, 0.9, 19); w = s(-6.8); w.box(-0.5, 0, 0.9, 0.5, 0.03, 2.0, OAK, "v-"); w.pin(-0.46, 0.94, 0.46, 1.96, "canvas#5d6b52@0.4", 0.032); [w.note(-0.3 + 0.3 * (i % 3), 1.5 - 0.42 * (i // 3), (("ROOM 3", "AT 9"), ("WHO HAS", "1848?"), ("LOST:", "AN ERA"), ("PAPER DUE", "YESTERDAY"), ("FREE", "OPINIONS"), ("ASK A", "WITNESS"))[i], 0.24, 0.32, (PAPER, "paint#d8c07a@0.12", "paint#b9ccd0@0.1")[i % 3], 0.08 * (next(r) - 0.5), v=0.036) for i in range(6)]
    w = n(-14.0); w.write("WHOEVER COMES IN", 0, 1.95, 0.20, "planks#5e3f28@0.15", 0.008); w.write("IS A SOURCE", 0, 1.62, 0.20, "planks#5e3f28@0.15", 0.008); bench(b.pen(-14.0, 1.02, z), 0, 0, 1.6, math.pi); b.pen(-14.9, 0.95, z).plant(0, 0, 0, 0.9, 0.3, 4, 9); w = n(-7.6); [w.coat(-0.6 + 0.4 * i, 1.8, i + 2, 0.95) for i in range(4)]; basket(b.pen(-6.3, 1.0, z), 0, 0, 0.2, 0.5)
    for x in (-16.4, -7.4): sconce(s(x), b, 0.0, 2.2, "taylor0", 200, 5)


def trial(b):
    """The people against the king. In session since November; the accused sends his crown."""
    z = G; q = b.pen(-14.9, -3.77, z)  # the teacher's desk is the bench of the judge
    t = q.at(0, 0, 0.78, -math.pi / 2); t.box(-0.12, 0.05, 0, 0.12, 0.2, 0.04, DARKWOOD); t.rod((0.0, 0.1, 0.07), (0.28, 0.2, 0.05), 0.012, OAK, 5); t.cyl(0.0, 0.1, 0.045, 0.11, 0.035, DARKWOOD, 7); t.books(-0.6, 0, 0, 5, 3); t.sheets(0.45, 0, 0, 4, 6, 0.1); q.box(-0.55, -1.0, 0, 0.5, 1.0, 0.02, "carpet#5b2f2a@0.4")
    j = b.pen(-15.85, -3.77, z); armchair(j, 0, 0, -math.pi / 2, "canvas#5b2230@0.3"); w = b.wall(-17.95, -1.9, z, W)
    d = b.pen(-12.6, -7.3, z)  # the dock
    for a, c in (((-0.7, -0.6), (0.7, -0.6)), ((-0.7, -0.6), (-0.7, 0.6)), ((0.7, -0.6), (0.7, 0.6)), ((-0.7, 0.6), (0.0, 0.6))):
        d.bar((*a, 0.95), (*c, 0.95), 0.07, 0.05, WALNUT, caps=True); n = 5; [d.rod((a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n, 0), (a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n, 0.93), 0.018, WALNUT, 4) for i in range(n + 1)]
    b.chair(-12.6, -7.35, z, math.pi, seat="planks#7d5334@0.2"); k = d.at(0, 0.0, 0.47); [k.both([(0.10 * math.cos(T3 * i / 7), 0.10 * math.sin(T3 * i / 7), 0), (0.10 * math.cos(T3 * (i + 1) / 7), 0.10 * math.sin(T3 * (i + 1) / 7), 0), (0.115 * math.cos(T3 * (i + 0.5) / 7), 0.115 * math.sin(T3 * (i + 0.5) / 7), 0.13)], "paint#d8b13c@0.1", (math.cos(T3 * (i + 0.5) / 7), math.sin(T3 * (i + 0.5) / 7), 0)) for i in range(7)]; k.cyl(0, 0, 0, 0.05, 0.10, "paint#d8b13c@0.1", 9, open_=True)
    d.at(0, 0.66).box(-0.3, 0, 0.55, 0.3, 0.01, 0.78, PAPER, ""); d.at(0, 0.675).write("THE ACCUSED", 0, 0.68, 0.055, INK, 0.002, fit=0.52); d.at(0, 0.675).write("SENT A CROWN", 0, 0.59, 0.055, INK, 0.002, fit=0.52)
    for i in range(8): b.chair(-9.6 + 0.62 * (i % 4), -8.35 + 0.95 * (i // 4), z, math.pi / 1.0 + 0.06 * (i % 3 - 1), seat="paint#5b2230@0.2")  # the jury, the front row lower
    b.wall(-8.7, -8.91, z, S).write("JURY", 0, 2.0, 0.16, "planks#5e3f28@0.15", 0.008); r = dice(9)
    for i in range(6): (i != 3) and b.chair(-7.4 + 0.9 * (i // 3), -6.2 + 0.62 * (i % 3) - 0.1, z, math.pi / 2 + 0.15 * (next(r) - 0.5), seat="paint#5b2230@0.2")
    p = table(b, "trial.table", -11.9, -5.3, -11.2, -3.7, z, 0); p.sheets(-0.4, 0, 0, 5, 2, 0.14); p.mug(0.1, 0.15, 0, 3); p.openbook(0.4, 0, 0, 0.2, 0.17); b.chair(-10.75, -4.9, z, math.pi / 2, seat="planks#7d5334@0.2"); b.chair(-10.75, -4.1, z, math.pi / 2 + 0.1, seat="planks#7d5334@0.2")
    slate(b.wall(-5.69, -7.0, z, E), 0, 1.0, 2.4, 1.25, ("THE PEOPLE V. THE KING", "DAY 41", "HE SAYS HE IS", "ONLY BORROWING IT"), 0.16)
    w = b.wall(-14.4, -8.91, z, S); [w.note(-1.5 + 0.55 * i, 1.4, (("EXHIBIT A", "A DOOR"), ("EXHIBIT B", "OUR BREAD"), ("EXHIBIT C", "A PROMISE"), ("EXHIBIT D", "THE SILENCE"))[i], 0.44, 0.36, (PAPER, "paint#d8c07a@0.12")[i % 2], 0.05 * (i - 1.5)) for i in range(4)]; radiator(b.wall(-16.75, -6.6, z, W), 0, 1.2); w = b.wall(-7.6, -1.49, z, N); w.banner(0.9, 1.5, 0, 2.6, 0.03, 5, sun=False, field="canvas#3b5568@0.3"); w.write("FAIR", 0, 2.1, 0.2, "canvas#dcd2b8@0.3", 0.09); w.write("HEARING", 0, 1.8, 0.16, "canvas#dcd2b8@0.3", 0.09)


def school(b):
    """A class of 1901, set up again to the last inkwell. Children come on Tuesdays and are astonished that it was cold."""
    z = G
    for i in range(5):
        for k, y in enumerate((3.7, 6.35)):
            q = b.pen(-12.9 + 1.12 * i, y, z, -math.pi / 2); q.face([(-0.6, -0.22, 0.70), (0.6, -0.22, 0.70), (0.6, 0.22, 0.77), (-0.6, 0.22, 0.77)], OAK, (0, -0.1, 1)); q.box(-0.6, -0.20, 0.56, 0.6, 0.22, 0.70, OAK, "h+"); [q.bar((a, 0.15, 0), (a, 0.05, 0.56), 0.05, 0.14, IRON) for a in (-0.5, 0.5)]
            q.box(-0.6, -0.66, 0.40, 0.6, -0.38, 0.43, OAK, ""); q.box(-0.6, -0.70, 0.52, 0.6, -0.67, 0.80, OAK, ""); [q.bar((a, -0.55, 0), (a, -0.68, 0.8), 0.05, 0.04, IRON) for a in (-0.5, 0.5)]; [q.cyl(a, 0.17, 0.765, 0.785, 0.025, BLACK, 6) for a in (-0.35, 0.35)]
            if (i + k) % 3 != 2: q.box(-0.42, -0.12, 0.735, -0.16, 0.08, 0.755, SLATE, "h-", top=SLATE)
            if (i * 2 + k) % 5 == 1: q.at(0.25, -0.02, 0.745).openbook(0, 0, 0, 0.1, 0.12)
    q = b.pen(-14.9, 7.03, z); t = q.at(0, 0, 0.78, -math.pi / 2); t.box(0.35, -0.1, 0, 0.75, 0.1, 0.03, OAK)  # an abacus, a bell, an apple
    for i in range(5): t.rod((0.36, 0, 0.09 + i * 0.07), (0.74, 0, 0.09 + i * 0.07), 0.004, IRON); [t.cyl(0.40 + 0.035 * j + (0.12 if j > 3 + i % 3 else 0), 0, 0.065 + i * 0.07, 0.115 + i * 0.07, 0.022, (RED, "paint#3f6272@0.1", GOLD)[i % 3], 5) for j in range(6)]
    [t.box(a - 0.012, -0.02, 0.03, a + 0.012, 0.02, 0.45, OAK) for a in (0.35, 0.75)]; t.cyl(-0.1, 0.1, 0, 0.07, 0.05, BRASS, 8, 0.02); t.cyl(-0.45, 0.05, 0, 0.07, 0.04, "paint#a8322a@0.15", 7, 0.035); t.openbook(-0.65, -0.1, 0, 0.1, 0.15); b.chair(-15.75, 7.0, z, -math.pi / 2, seat="planks#7d5334@0.2")
    e = b.pen(-15.2, 4.5, z, -math.pi / 2)  # a slate on an easel, turned to the benches
    [e.bar((a, 0.12, 0), (a * 0.7, 0, 2.1), 0.05, 0.04, OAK) for a in (-0.7, 0.7)]; e.bar((0, -0.6, 0), (0, 0, 2.0), 0.05, 0.04, OAK); slate(e.at(0, 0.05), 0, 0.85, 1.5, 1.05, ("31 DECEMBER 1901", "NEXT YEAR WE WILL", "ALL BE KINDER"), 0.13)
    w = b.wall(-14.4, 9.71, z, N); [w.pin(-1.6 + 0.4 * i, 2.45, -1.24 + 0.4 * i, 2.78, PAPER, 0.006) for i in range(8)]; [w.write(c + " " + c, 1.38 - 0.4 * i, 2.54, 0.13, INK, 0.010, fit=0.3) for i, c in enumerate("ABCDEFGH")]; w.box(-1.5, 0, 1.45, 1.5, 0.05, 1.55, OAK, "v-"); [(w.box(-1.3 + 0.36 * i, 0.05, 1.47, -1.27 + 0.36 * i, 0.11, 1.52, IRON), i % 3 and w.coat(-1.28 + 0.36 * i, 1.48, i * 2, 0.6, 0.28)) for i in range(8)]; stove(b.pen(-6.9, 8.7, z), 0, 0, True, 3.2)
    r = b.wall(-8.0, 1.49, z, S); r.box(-1.0, 0, 2.55, 1.0, 0.06, 2.62, OAK); r.pin(-0.95, 1.1, 0.95, 2.56, "canvas#d8c79a@0.25", 0.03); [r.shape(oval(u, h_, a, c, 9, k), t_, 0.034) for u, h_, a, c, k, t_ in ((-0.45, 1.95, 0.25, 0.3, 0.3, "paint#8a9a62@0.1"), (-0.3, 1.45, 0.14, 0.24, 0, "paint#b58a4a@0.1"), (0.15, 1.9, 0.18, 0.32, 0.2, "paint#a8674a@0.1"), (0.55, 2.0, 0.3, 0.26, 0, "paint#8a9a62@0.1"), (0.7, 1.45, 0.13, 0.1, 0, "paint#b58a4a@0.1"))]; r.write("THE WORLD, AS FAR AS WE KNOW", 0, 1.15, 0.08, INK, 0.036)
    s = b.wall(-5.69, 3.4, z, E); s.write("SIT STRAIGHT. THINK CROOKED.", 0, 1.9, 0.14, "planks#5e3f28@0.15", 0.008, fit=2.5); q = b.pen(-6.3, 9.0 - 6.6, z); q.stool(0, 0, 0, 0.6); q.cyl(0, 0, 0.6, 1.02, 0.13, PAPER, 9, 0.008); portrait(b.wall(-5.69, 8.4, z, E), 0.0, 1.4, 0.55, 0.7, 31); radiator(b.wall(-16.75, 7.0, z, W), 0, 1.2)


def river(b):
    """The night the river came, on the floor, in paper. The seminar moves the water a hand further every week."""
    z = G; mid = lambda y: 12.7 + 0.75 * math.sin(y * 0.55) + 0.35 * math.sin(y * 1.3 + 1); q = b.pen(0, 0, z); q.flat(10.2, -8.4, 15.4, 9.2, 0.005, "canvas#cbb98d@0.35"); n = 22
    for i in range(n):
        y0, y1 = -8.3 + 17.4 * i / n, -8.3 + 17.4 * (i + 1) / n
        for wide, h_, tone in ((1.25, 0.009, "paint#b9ccd0@0.1"), (0.55, 0.013, "paint#5f8fa0@0.1"), (0.22, 0.017, "paint#2f5f78@0.1")): f = 1 + 0.35 * math.sin(y0 * 0.9); g = 1 + 0.35 * math.sin(y1 * 0.9); q.face([(mid(y0) - wide * f, y0, h_), (mid(y0) + wide * f, y0, h_), (mid(y1) + wide * g, y1, h_), (mid(y1) - wide * g, y1, h_)], tone, (0, 0, 1))
    r = dice(21)
    for i in range(46):
        y = -7.6 + 16.0 * i / 46; x = mid(y) + (1 if i % 2 else -1) * (0.75 + 1.5 * next(r)); 
        if (abs(x - 14.8) < 0.8 and 0.6 < y < 3.1) or not 10.3 < x < 15.3 or abs(y) > 8.0: continue
        t = q.at(x, y, 0.006, next(r) * 3); w, d, hh = 0.09 + 0.06 * next(r), 0.09, 0.10 + 0.06 * next(r); t.box(-w, -d, 0, w, d, hh, (PAPER, "paint#d8c07a@0.12", "paint#c98a6a@0.15", "paint#b9ccd0@0.1")[i % 4], "h- h+"); [t.face([(-w, k * d, hh), (w, k * d, hh), (w, 0, hh + 0.08), (-w, 0, hh + 0.08)], "paint#8f3b2e@0.15", (0, k, 1)) for k in (-1, 1)]; [t.face([(k * w, -d, hh), (k * w, d, hh), (k * w, 0, hh + 0.08)], PAPER, (k, 0, 0)) for k in (-1, 1)]
    for y in (-5.0, 0.2, 5.6): t = q.at(mid(y), y, 0); t.bar((-0.95, 0, 0.13), (0.95, 0, 0.13), 0.16, 0.02, OAK); [t.bar((a, k * 0.07, 0.02), (a, k * 0.07, 0.25), 0.015, 0.015, IRON) for a in (-0.5, 0.0, 0.5) for k in (-1, 1)]
    for i, y in enumerate((-6.6, -2.7, 2.6, 4.2, 7.4)): t = q.at(mid(y) + 0.08, y, 0.02, 0.5 * i); t.both([(-0.13, 0, 0.0), (0.13, 0, 0.0), (0.19, 0.0, 0.08), (0, 0, 0.05), (-0.19, 0, 0.08)], PAPER, (0, 1, 0)); t.both([(-0.07, 0, 0.05), (0.07, 0, 0.05), (0, 0, 0.17)], PAPER, (0, 1, 0))
    t = b.pen(14.8, 1.83, z + 0.78, math.pi / 2); t.box(-0.7, -0.25, 0, -0.35, 0.15, 0.22, "steel#4a5254@0.3"); t.cyl(-0.52, 0.25, 0.08, 0.14, 0.04, BLACK, 7); t.cyl(0.0, 0, 0, 0.22, 0.09, "steel#8a8f92@0.3", 8, 0.07, top="paint#5f8fa0@0.1"); t.sheets(0.45, 0, 0, 5, 14, 0.14); t.mug(0.25, 0.25, 0, 2)
    slate(b.wall(8.89, 3.3, z, W), 0, 1.0, 2.9, 1.3, ("THE RIVER, SEPTEMBER 1921", "4 A.M. NOBODY RANG THE BELL", "5 A.M. SOMEBODY DID", "WHO?"), 0.15); w = b.wall(8.89, -1.4, z, W); w.write("PLEASE TAKE OFF YOUR SHOES", 0, 1.9, 0.13, "planks#5e3f28@0.15", 0.008, fit=2.4); w.write("AND WALK ON THE BANKS", 0, 1.68, 0.13, "planks#5e3f28@0.15", 0.008, fit=2.0); p = b.pen(9.25, -1.4, z); [p.boots(0, -0.8 + 0.4 * i, 0, math.pi / 2 + 0.2 * (i % 3 - 1), ("canvas#3b2a20@0.4", "canvas#6a4030@0.4", "canvas#2a2a2e@0.3", "canvas#7a6a4a@0.4", "canvas#3f4a54@0.4")[i]) for i in range(5)]
    for i, y in enumerate((-8.3, -7.4, -6.5)): b.stacked(9.5, y, z, 4 + i % 2, math.pi / 2)
    for i, (x, y) in enumerate(((9.9, 7.4), (15.9, -4.0), (15.9, 5.0), (9.8, -5.0))): b.pen(x, y, z).stool(0, 0, 0, 0.42)
    for y in (8.6, 5.1, -5.1): radiator(b.wall(16.65, y, z, E), 0, 1.2)
    w = b.wall(16.65, 3.4, z, E); frame(w, 0, 1.3, 0.9, 0.62, lambda q, u, h, a, c, v: (q.shape([(u - a / 2, h), (u + a / 2, h), (u + a / 2, h + c * 0.35), (u, h + c * 0.45), (u - a / 2, h + c * 0.3)], "paint#7d7a70@0.1", v), q.shape([(u - 0.2, h + c * 0.3), (u, h + c * 0.3), (u, h + c * 0.6), (u - 0.1, h + c * 0.75), (u - 0.2, h + c * 0.6)], "paint#3a3834@0.1", v + 0.003)), "paint#cfc8b8@0.1"); w = b.wall(16.65, -6.85, z, E); w.note(0, 1.3, ("WATER LINE", "HERE. YES,", "UP HERE."), 0.34, 0.34); w.box(-0.9, 0, 2.05, 0.9, 0.012, 2.09, "paint#5f8fa0@0.1")


def tape(b):
    """People tell what they saw. The room is hung with quilts, because walls answer back."""
    z = G; r = dice(17)
    def quilt(w, u, h, wide, high, seed):
        n, m = round(wide / 0.32), round(high / 0.32); r = dice(seed)
        for i in range(n):
            for j in range(m): w.shape([(u - wide / 2 + wide * (i + a) / n, h + high * (j + c) / m) for a, c in ((0, 0), (1, 0), (1, 1), (0, 1))], (BRIGHTS + ("canvas#a79a80@0.35", "canvas#cdbf9c@0.35"))[int(next(r) * 9.99)], 0.05 + 0.012 * ((i + j) % 2))
        w.rod((u - wide / 2 - 0.08, 0.06, h + high), (u + wide / 2 + 0.08, 0.06, h + high), 0.018, OAK, 5)
    quilt(b.wall(-13.9, -9.09, z, N), 0, 0.75, 2.88, 1.92, 1); quilt(b.wall(-14.05, -16.65, z, S), 0.15, 0.7, 1.9, 1.92, 2); quilt(b.wall(-10.35, -16.65, z, S), 0, 0.7, 1.9, 1.92, 3); quilt(b.wall(-16.75, -14.1, z, W), 0, 0.7, 1.6, 1.92, 4)
    q = b.pen(-13.6, -13.0, z); q.flat(-1.9, -1.7, 1.9, 1.7, 0.006, "carpet#4a5a50@0.4"); m = b.part("tape.table", -14.1, -13.5, -13.1, -12.5, z, z + 0.72, 0); t = Pen(m, -13.6, -13.0, z); t.cyl(0, 0, 0.67, 0.72, 0.52, OAK, 12); t.rod((0, 0, 0), (0, 0, 0.67), 0.06, WALNUT, 6); t.cyl(0, 0, 0, 0.05, 0.3, WALNUT, 8, 0.22); t = t.at(0, 0, 0.72)
    for k in (-1, 1): t.cyl(k * 0.25, 0, 0, 0.02, 0.06, IRON, 7); t.rod((k * 0.25, 0, 0.02), (k * 0.25, 0, 0.24), 0.008, STEEL); t.cyl(k * 0.25, 0, 0.24, 0.34, 0.03, BLACK, 7, 0.036); armchair(q, k * 1.15, 0.05 * k, -k * math.pi / 2 * -1, ("canvas#8a6a44@0.35", "canvas#4c5a56@0.35")[k > 0])
    t.box(-0.09, 0.15, 0, 0.09, 0.3, 0.09, "paint#b9ccd0@0.1"); t.mug(0.05, -0.25, 0, 1); standard(q, b, -1.5, 1.3, "taylor0", 240)
    d = table(b, "tape.desk", -9.0, -16.2, -7.0, -15.4, z, 0); 
    for k in (-0.55, 0.35):  # two machines that turn
        d.box(k - 0.27, -0.25, 0, k + 0.27, 0.12, 0.14, "steel#5b5f62@0.25"); d.face([(k - 0.27, -0.25, 0.14), (k + 0.27, -0.25, 0.14), (k + 0.27, -0.28, 0.55), (k - 0.27, -0.28, 0.55)], "steel#7b7f82@0.2", (0, 1, 0.1)); [(d.at(0, -0.265).shape(oval(k + s * 0.135, 0.36, 0.115, 0.115, 10), "paint#3a2a22@0.1", 0.02), d.at(0, -0.265).shape(oval(k + s * 0.135, 0.36, 0.04, 0.04, 7), IVORY, 0.026)) for s in (-1, 1)]; d.at(0, -0.265).shape(oval(k, 0.21, 0.02, 0.02, 6), "paint#ff5a3c@0!0.8", 0.026)
    q = b.pen(-9.6, -11.7, z); q.flat(-1.5, -0.6, 1.5, 0.6, 0.006, "carpet#5b3a34@0.4"); n = table(b, "tape.listen", -10.6, -12.0, -8.6, -11.4, z, 0, 0.7)  # four people can listen to one old voice
    for i in range(4): k = n.at(-0.75 + 0.5 * i, 0, 0); k.box(-0.09, -0.07, 0, 0.09, 0.07, 0.05, BLACK); [k.cyl(s * 0.08, 0.17, 0.0, 0.05, 0.04, BLACK, 7) for s in (-1, 1)]; k.rod((-0.08, 0.17, 0.03), (0.08, 0.17, 0.03), 0.01, STEEL); b.pen(-10.35 + 0.5 * i, -11.05 if i % 2 else -12.35, z).stool(0, 0)
    b.chair(-8.0, -14.85, z, 0.0, seat="planks#7d5334@0.2"); w = b.wall(-6.9, -16.65, z, S); w.write("DO NOT INTERRUPT", 0, 2.0, 0.12, "planks#5e3f28@0.15", 0.008, fit=1.7); w.write("THE SILENCES", 0, 1.8, 0.12, "planks#5e3f28@0.15", 0.008)
    m = b.part("tape.wall", -8.2, -9.55, -5.75, -9.12, z, z + 2.2, 0); q = Pen(m, -6.98, -9.33, z, math.pi); q.box(-1.22, -0.2, 0, 1.22, 0.05, 2.2, WALNUT)  # six hundred voices in boxes
    for j in range(6): q.box(-1.2, 0.05, 0.08 + 0.35 * j, 1.2, 0.2, 0.11 + 0.35 * j, WALNUT, "v-"); [q.box(-1.16 + 0.097 * i, 0.05, 0.11 + 0.35 * j, -1.16 + 0.097 * i + 0.085, 0.17 - 0.02 * next(r), 0.38 + 0.35 * j, ("paint#c9bfa6@0.15", "paint#a89a7a@0.15", "paint#7f8a84@0.15", "paint#b06a4a@0.15")[int(next(r) * 3.99)], "v- h-") for i in range(24) if (i * 7 + j * 5) % 13]
    w = b.wall(-1.49, -14.3, z, E); [portrait(w, -1.55 + 0.62 * (i % 6), 1.62 - 0.62 * (i // 6), 0.44, 0.5, 70 + i) for i in range(12)]; w.write("THEY SAID IT THEMSELVES", 0, 2.35, 0.13, "planks#5e3f28@0.15", 0.008, fit=2.8); bench(b.pen(-1.95, -14.3, z), 0, 0, 1.8, math.pi / 2); suitcase(b.pen(-2.0, -15.9, z), 0, 0, tone=1); b.pen(-4.0, -16.0, z).plant(0, 0, 0, 1.0, 0.35, 5, 9); radiator(b.wall(-8.6, -16.65, z, S), -1.9, 1.0); b.wall(-5.51, -7.6, z, W).note(0, 1.35, ("TELL IT", "AGAIN,", "SLOWER"), 0.34, 0.34)


def easthall(b):
    z = G; q = b.pen(2.3, -11.4, z); q.flat(-3.4, -0.75, 3.4, 0.75, 0.006, "carpet#7a2f2a@0.4"); t = table(b, "porter", 3.0, -15.6, 4.9, -14.8, z, 0, 0.9); t.cyl(-0.7, 0.1, 0, 0.055, 0.055, BRASS, 8, 0.02); telephone(t, 0.6, 0.0, 0.1); t.openbook(0, 0, 0, 0, 0.2); t.desklamp(-0.3, -0.2, 0, math.pi, lit=True); b.pen(3.9, -16.1, z).stool(0, 0); w = b.wall(3.4, -16.65, z, S); w.write("BACK IN 1885", 0, 2.35, 0.17, "planks#5e3f28@0.15", 0.008)
    q = b.pen(3.9, -7.6, z); q.box(-0.55, -0.35, 0, 0.55, 0.35, 0.9, WALNUT, top="canvas#5a2432@0.25"); q.cyl(0, 0, 0.9, 0.94, 0.1, "canvas#7a3a48@0.25", 10); q.cyl(0, 0, 0.94, 0.955, 0.022, BRASS, 8); [q.rod((a * 0.53, c * 0.33, 0.9), (a * 0.53, c * 0.33, 1.45), 0.012, BRASS) for a in (-1, 1) for c in (-1, 1)]; [q.bar((-0.53, c * 0.33, 1.45), (0.53, c * 0.33, 1.45), 0.02, 0.02, BRASS) for c in (-1, 1)]; [q.bar((c * 0.53, -0.33, 1.45), (c * 0.53, 0.33, 1.45), 0.02, 0.02, BRASS) for c in (-1, 1)]; p = q.at(0, -0.36, 0, math.pi); p.write("OBJECT OF THE WEEK:", 0, 0.62, 0.07, IVORY, 0.01, fit=0.95); p.write("A BUTTON", 0, 0.46, 0.09, IVORY, 0.01)
    w = b.wall(5.91, -14.2, z, E); [w.coat(-0.9 + 0.45 * i, 1.8, i * 3, 1.0) for i in range(5)]; w = b.wall(-1.31, -14.0, z, W); w.box(-1.5, 0, 0.8, 1.5, 0.03, 2.2, OAK, "v-"); w.pin(-1.45, 0.85, 1.45, 2.15, "canvas#5d6b52@0.4", 0.032); r = dice(12); w.write("WHAT HAPPENED TODAY?", 0, 1.98, 0.11, IVORY, 0.036, fit=2.6)
    for i, t_ in enumerate(("SNOW, A LITTLE", "I FOUND BREAD", "TWO SHOTS, WEST", "SHE SAID YES", "NOTHING. GOOD.", "THE BELL AGAIN", "A NEW SONG", "I WAS BRAVE", "SO WAS THE DOG", "TOMORROW: ?")): w.note(-1.1 + 0.55 * (i % 5), 1.45 - 0.48 * (i // 5), (t_,), 0.44, 0.36, (PAPER, "paint#d8c07a@0.12", "paint#b9ccd0@0.1")[i % 3], 0.12 * (next(r) - 0.5), v=0.036)
    b.pen(5.4, -16.1, z).plant(0, 0, 0, 1.0, 0.3, 8, 9); w = b.wall(-0.3, -5.69, z, N); portrait(w, 0, 1.25, 0.8, 1.05, 44)


def dig(b):
    """Finds from the lawn outside. Everything in this town lies one hand deep."""
    z = G; t = b.trestle("dig.table", 7.0, -15.9, 10.6, -14.9, z, 0, high=0.82, top=OAK); r = dice(33)
    for i in range(44): u, v = -1.6 + (i % 11) * 0.3 + 0.1 * next(r), -0.33 + (i // 11) * 0.21; k = t.at(u, v, 0, next(r) * T3); s = 0.03 + 0.04 * next(r); k.face([(-s, -s * 0.7, 0.012), (s, -s, 0.012), (s * 0.8, s, 0.012), (-s * 0.5, s * 0.8, 0.012)], ("tileFloor#a8674a@0.4", "tileFloor#d9cfb8@0.3", "tileFloor#5f7f94@0.3", "stucco#7a6248@0.5")[i % 4], (0, 0, 1)); i % 3 == 0 and k.at(0, -0.10).box(-0.035, -0.02, 0, 0.035, 0.02, 0.004, PAPER)
    t.desklamp(1.2, -0.2, 0, 0.3, lit=True); t.cyl(-1.65, 0.1, 0, 0.12, 0.05, "tileFloor#d9cfb8@0.3", 7)
    q = b.pen(13.6, -13.2, z); x0, y0 = -2.0, -1.5  # the trench, brought in when it began to rain
    [q.box(a, c, 0, d, e, 0.24, LUMBER) for a, c, d, e in ((-2.05, -1.55, 2.05, -1.47), (-2.05, 1.47, 2.05, 1.55), (-2.05, -1.47, -1.97, 1.47), (1.97, -1.47, 2.05, 1.47))]; rows = [[q.p(-1.97 + 0.985 * i, -1.47 + 0.735 * j, 0.16 + (-0.09 if i in (1, 2) and j in (1, 2) else 0.03 * ((i * 3 + j) % 3))) for i in range(5)] for j in range(5)]; q.m.grid(rows, "gravelRoof#8a6a48@0.6", (0, 0, 1)); [q.rod((-2.0 + i, -1.5, 0.27), (-2.0 + i, 1.5, 0.27), 0.004, PAPER) for i in range(1, 4)]; [q.rod((-2.0, -1.5 + i, 0.27), (2.0, -1.5 + i, 0.27), 0.004, PAPER) for i in range(1, 3)]
    k = q.at(-0.4, -0.1, 0.12, 0.4); k.m.lathe([(0.10, 0.0), (0.17, 0.08), (0.16, 0.16), (0.09, 0.22), (0.11, 0.25)], k.o, "tileFloor#a8674a@0.4", 9); k.bar((0.4, 0.2, 0.03), (0.75, 0.3, 0.05), 0.02, 0.02, WOOD); q.at(1.2, 0.9, 0.18).box(-0.09, -0.05, 0, 0.09, 0.05, 0.004, PAPER); q.at(-1.3, 0.8, 0.17, 0.5).rod((0, 0, 0.02), (0.55, 0.15, 0.03), 0.02, "tileFloor#d9cfb8@0.3", 5)
    for i, (u, v) in enumerate(((-2.7, 0.8), (-2.75, 0.2))): q.cyl(u, v, 0, 0.26, 0.13, ("steel#8a8f92@0.35", "paint#7a2a2a@0.2")[i], 8, 0.16, top="gravelRoof#8a6a48@0.6")
    s = q.at(-2.6, -1.0, 0, 0.2); s.box(-0.4, -0.3, 0.7, 0.4, 0.3, 0.8, LUMBER, "h+ h-"); s.flat(-0.38, -0.28, 0.38, 0.28, 0.74, "steel#8a8f92@0.4"); [s.bar((a * 0.36, c * 0.45, 0), (a * 0.36, c * 0.26, 0.72), 0.04, 0.04, LUMBER) for a in (-1, 1) for c in (-1, 1)]; s.m.lathe([(0.35, 0.0), (0.0, 0.3)], s.o, "gravelRoof#8a6a48@0.6", 8)
    m = b.part("dig.shelf", 16.15, -12.0, 16.62, -9.2, z, z + 2.0, 0); q = Pen(m, 16.4, -10.6, z, math.pi / 2); [q.box(-1.4, -0.22, h, 1.4, 0.22, h + 0.03, LUMBER, "") for h in (0.1, 0.7, 1.3, 1.95)]; [q.box(a - 0.03, -0.22, 0, a + 0.03, 0.22, 2.0, LUMBER) for a in (-1.37, 0, 1.37)]; [q.box(-1.28 + 0.44 * i + (0.06 if i > 2 else 0), -0.18, h + 0.03, -0.90 + 0.44 * i + (0.06 if i > 2 else 0), 0.2, h + 0.30 + 0.06 * ((i + j) % 3), CARD) for i in range(6) for j, h in enumerate((0.1, 0.7, 1.3)) if (i + j) % 5 != 4]
    w = b.wall(10.6, -9.09, z, N); slate(w, 0, 1.05, 2.0, 1.1, ("ONE HAND DEEP: 1980", "TWO HANDS: 1900", "AN ARM: 800", "A MAN: WE STOPPED"), 0.12); w = b.wall(8.89, -7.4, z, E); w.note(0, 1.3, ("PLEASE DO", "NOT DUST"), 0.34, 0.26); w = b.wall(12.0 + 1.7, -16.65, z, S); [(w.bar((-0.3 + 0.2 * i, 0.05, 0.2), (-0.3 + 0.2 * i, 0.05, 1.5), 0.03, 0.03, WOOD), w.box(-0.38 + 0.2 * i, 0.03, 0.02, -0.22 + 0.2 * i, 0.06, 0.28, STEEL)) for i in range(3)]; b.pen(6.7, -10.2, z).boots(0, 0, 0, 1.2, "canvas#5a4a34@0.6"); b.pen(6.7, -9.7, z).boots(0, 0, 0, 1.5, "canvas#4a3a2a@0.6")


def press(b):
    """The printing shop: a hand press of iron and a town that has something to say."""
    z = G; m = b.part("press", 10.4, 13.2, 11.8, 14.8, z, z + 1.75, 0, build="steelColumn"); q = Pen(m, 11.1, 14.0, z, math.pi); q.box(-0.55, -0.12, 0, -0.38, 0.12, 1.55, IRON); q.box(0.38, -0.12, 0, 0.55, 0.12, 1.55, IRON); q.box(-0.62, -0.16, 1.45, 0.62, 0.16, 1.72, IRON); q.cyl(0, 0, 1.02, 1.46, 0.08, STEEL, 8); q.box(-0.34, -0.26, 0.95, 0.34, 0.26, 1.03, IRON); q.box(-0.33, -0.75, 0.74, 0.33, 0.78, 0.82, OAK, "", top="paint#1d1d1f@0.2"); q.bar((0.08, 0.05, 1.22), (0.75, 0.55, 1.18), 0.04, 0.04, STEEL, caps=True); [q.box(k * 0.25 - 0.03, -0.75, 0.55, k * 0.25 + 0.03, 0.78, 0.74, IRON) for k in (-1, 1)]; [q.box(-0.3, c - 0.04, 0, 0.3, c + 0.04, 0.55, IRON) for c in (-0.6, 0.62)]; q.flat(-0.24, 0.3, 0.24, 0.7, 0.826, PAPER); q.m.lathe([(0.0, 0.0), (0.10, 0.02), (0.13, 0.14), (0.04, 0.24), (0.0, 0.3)], q.p(0, 0, 1.72), GOLD, 8)
    for k in range(3):  # cases of type
        n = b.part(f"type{k}", 14.0, 10.5 + 1.75 * k, 14.7, 11.9 + 1.75 * k, z, z + 1.02, 0); q = Pen(n, 14.35, 11.2 + 1.75 * k, z, math.pi / 2); q.box(-0.7, -0.33, 0, 0.7, 0.33, 0.86, OAK); [q.pin(-0.65, 0.06 + 0.1 * i, 0.65, 0.14 + 0.1 * i, "planks#6e4c2c@0.2", 0.335) for i in range(8)]; q.face([(-0.7, 0.33, 0.86), (0.7, 0.33, 0.86), (0.7, -0.33, 1.02), (-0.7, -0.33, 1.02)], WALNUT, (0, 0.3, 1)); [q.face([(-0.66 + 0.19 * i, 0.27 - 0.15 * j, 0.892 + 0.0365 * j), (-0.50 + 0.19 * i, 0.27 - 0.15 * j, 0.892 + 0.0365 * j), (-0.50 + 0.19 * i, 0.15 - 0.15 * j, 0.921 + 0.0365 * j), (-0.66 + 0.19 * i, 0.15 - 0.15 * j, 0.921 + 0.0365 * j)], ("steel#8d8f8c@0.35", "steel#6f716e@0.35")[(i + j) % 2], (0, 0.3, 1)) for i in range(7) for j in range(4)]
    words = (("READ THIS", "AND PASS", "IT ON"), ("NO KING", "BUILT", "THIS ROOF"), ("BREAD", "TODAY", "AT NINE"), ("WE ARE", "STILL", "HERE"), ("ASK WHO", "SAYS SO", "?")); fields = (PAPER, "paint#d8c07a@0.12", "paint#c96a4a@0.12", PAPER, "paint#b9ccd0@0.1")
    for j, y in enumerate((11.4, 15.4)):
        q = b.pen(9.6, y, z + 2.75, math.pi); q.bar((-3.2, 0, 0.02), (3.2, 0, 0.02), 0.008, 0.008, LINEN)
        for i in range(7):
            if j == 0 and 4 <= i <= 4: continue
            u, t = -2.7 + 0.9 * i, words[(i * 2 + j) % 5]; q.both([(u - 0.29, 0, 0), (u + 0.29, 0, 0), (u + 0.29, 0.02, -0.82), (u - 0.29, 0.02, -0.82)], fields[(i * 2 + j) % 5], (0, 1, 0)); [q.write(l, u, -0.28 - 0.21 * k, 0.12, INK, 0.028, fit=0.5, thick=0.18) for k, l in enumerate(t)]
    for i, (x, w_) in enumerate(((7.6, 1.0),)): t = table(b, "press.table", 7.0, 13.9, 8.4, 15.6, z, 0, 0.85); t.box(-0.7, -0.4, 0, -0.1, 0.1, 0.22, PAPER, "h-"); t.box(0.1, -0.35, 0, 0.6, 0.0, 0.14, "paint#d8c07a@0.12"); t.box(0.1, 0.12, 0, 0.45, 0.4, 0.02, BLACK); t.cyl(0.62, 0.25, 0, 0.16, 0.05, IRON, 7); t.mug(-0.4, 0.35, 0, 5)
    r = b.wall(16.65, 13.7, z, E); [r.box(-0.8, 0, h, 0.8, 0.3, h + 0.03, OAK, "v-") for h in (0.5, 1.0)]; [r.box(-0.7 + 0.5 * i, 0.03, h + 0.03, -0.3 + 0.5 * i, 0.28, h + 0.16 + 0.07 * ((i + j) % 3), fields[(i + j) % 5]) for i in range(3) for j, h in enumerate((0.5, 1.0))]; [r.cyl(-0.6 + 0.35 * i, 0.15, 0, 0.3, 0.12, (IRON, "paint#7a2a2a@0.2", "paint#2f4a5c@0.2", IRON)[i], 8) for i in range(4)]
    w = b.wall(6.09, 14.6, z, W); w.write("SPELL IT RIGHT. THEN SHOUT.", 0, 2.0, 0.13, OAK, 0.008, fit=2.4); w = b.wall(7.6, 8.89, z, S); w.coat(-0.3, 1.8, 6, 1.0, material="canvas#4a4c50@0.4"); w.coat(0.2, 1.8, 2, 1.0); w = b.wall(10.6, 9.89, z, S); w.poster(0, 1.0, 1.1, 1.4, "paint#c96a4a@0.12", None, ("PRINTED", "BY HAND", "BY MANY"), INK, 0.17, OAK)
    pendant(b, 11.1, 12.4, z + 3.35, 0.75, "taylor0", 420, 6); pendant(b, 13.4, 13.0, z + 3.35, 0.75, "taylor0", 0, 6, light=False)


def common(b):
    z = G; q = b.pen(2.3, 13.2, z); q.flat(-1.9, -0.8, 1.9, 1.2, 0.006, "carpet#4c5a66@0.4")
    s = b.pen(2.3, 14.6, z, math.pi); s.box(-1.0, -0.42, 0.12, 1.0, 0.36, 0.42, "canvas#7a5a4a@0.4"); s.box(-1.0, -0.5, 0.12, 1.0, -0.36, 0.86, "canvas#7a5a4a@0.4"); [s.box(k * 1.0, -0.5, 0.08, k * 1.18, 0.36, 0.62, "canvas#6a4a3c@0.4") for k in (-1, 1)]; s.box(-0.8, -0.3, 0.42, 0.5, 0.25, 0.55, "canvas#5c7048@0.35", "h-"); s.box(0.55, -0.3, 0.42, 0.92, 0.2, 0.55, LINEN); s.at(1.6, 0.3).books(0, 0, 0, 9, 4); armchair(q, -1.5, 0.0, -math.pi / 2, "canvas#8a6a44@0.35")
    m = b.part("chess", 1.9, 12.8, 2.7, 13.6, z, z + 0.6, 0); t = Pen(m, 2.3, 13.2, z); t.box(-0.4, -0.4, 0.55, 0.4, 0.4, 0.6, WALNUT, ""); [t.box(a * 0.34 - 0.03, c * 0.34 - 0.03, 0, a * 0.34 + 0.03, c * 0.34 + 0.03, 0.55, WALNUT) for a in (-1, 1) for c in (-1, 1)]; t = t.at(0, 0, 0.6); [t.flat(-0.32 + 0.08 * i, -0.32 + 0.08 * j, -0.24 + 0.08 * i, -0.24 + 0.08 * j, 0.004, IVORY if (i + j) % 2 else "paint#6a4a34@0.1") for i in range(8) for j in range(8)]
    for i, (a, c, k, h_) in enumerate(((0, 0, 1, 0.10), (3, 1, 1, 0.07), (4, 4, 0, 0.12), (6, 7, 0, 0.09), (2, 6, 0, 0.07), (7, 2, 1, 0.12), (5, 3, 1, 0.06), (1, 5, 0, 0.06), (3, 6, 0, 0.06), (6, 1, 1, 0.06))): t.cyl(-0.28 + 0.08 * a, -0.28 + 0.08 * c, 0.004, h_, 0.026, (BLACK, "paint#e8dcc0@0.1")[k], 6, 0.012)
    k = t.at(-0.48, 0.1, -0.6); k.rod((0, 0, 0.03), (0.1, 0.06, 0.04), 0.028, BLACK, 6); w = b.wall(5.91, 14.1, z, E); w.box(-0.95, 0, 0, 0.95, 0.58, 0.88, "paint#6f7a66@0.2", "v- h-", top=OAK); w.box(-0.7, 0.1, 0.88, -0.2, 0.5, 0.885, STEEL); w.at(0.3, 0.3, 0.88).cyl(0, 0, 0, 0.18, 0.11, "steel#7a2a26@0.2", 8, 0.09); [w.mug(0.55 + 0.11 * i, 0.3, 0.88, i * 3) for i in range(3)]; w.box(-0.9, 0, 1.55, 0.9, 0.24, 1.58, OAK, "v-"); [w.mug(-0.75 + 0.19 * i, 0.12, 1.58, i) for i in range(8)]; w.write("WASH YOUR OWN CENTURY", 0, 1.95, 0.09, "planks#5e3f28@0.15", 0.008, fit=1.7)
    w = b.wall(5.51 - 5.1, 8.89, z, S); w.poster(0.1, 1.05, 0.95, 1.25, "paint#2f3b36@0.1", None, ("CHESS:", "WHITE SINCE 1998", "BLACK THINKS"), PAPER, 0.09, OAK); w = b.wall(-1.31, 14.0, z, W); radio(w.at(0.2, 0.2, 1.0), 0, 0); w.box(-0.7, 0, 0.96, 0.7, 0.34, 1.0, OAK, "v-"); portrait(w, 0, 1.45, 0.6, 0.75, 91); b.pen(-0.8, 14.5, z).plant(0, 0, 0, 1.0, 0.3, 6, 9)


def three(b):
    """One room, three professors, three opinions about paper."""
    z = G; q = b.pen(-11.3, 13.0, z); q.box(-5.4, -3.1, 0, 4.9, 3.24, 0.075, "canvas#8a7a60@0.5")  # felt over the boards: the lawn stands a finger higher here
    t = table(b, "prof.a", -15.4, 12.9, -13.8, 13.8, z, 0); r = dice(8); q = b.pen(-14.6, 13.35, z)  # she keeps everything
    for i in range(15): u, v = -1.9 + (i % 5) * 0.9, (-1.35, 1.6, -1.9)[i // 5]; (abs(u) > 0.4 or i // 5 == 1) and q.at(u, v, 0.075).books(0, 0, 0, 5 + int(next(r) * 7), 40 + i, next(r)); 
    [t.books(-0.6 + 0.3 * i, 0.2 * (i % 2) - 0.1, 0, 6 + 2 * i, 60 + i) for i in range(4)]; t.sheets(0.55, 0, 0, 8, 5, 0.2); t.mug(0.7, -0.3, 0, 1); b.chair(-14.6, 14.4, z + 0.075, 0.0, seat="planks#7d5334@0.2"); b.wall(-14.05, 16.25, z, N).write("I KNOW WHERE IT IS", 0, 2.1, 0.13, "planks#5e3f28@0.15", 0.008, fit=1.6)
    t = table(b, "prof.b", -10.0, 14.6, -8.4, 15.5, z, 0); b.chair(-9.2, 14.1, z + 0.075, math.pi, seat="planks#7d5334@0.2"); t.at(0, 0).plant(0, 0, 0, 0.5, 0.0, 3, 7); w = b.wall(-10.9, 16.25, z, N); w.write("EMERITUS", 0, 2.1, 0.13, "planks#5e3f28@0.15", 0.008); radiator(b.wall(-9.5, 16.25, z, N), 0, 1.2)
    t = table(b, "prof.c", -6.6, 11.2, -5.7, 13.0, z, 0); typewriter(t, -0.1, 0.0, 0); t.desklamp(-0.7, 0.2, 0, 0.0, lit=True); t.sheets(0.55, 0, 0, 5, 9, 0.12); b.chair(-7.1, 12.1, z + 0.075, -math.pi / 2, seat="planks#7d5334@0.2"); q = b.pen(-7.6, 11.0, z + 0.075); [q.m.lathe([(0.0, 0), (0.05, 0.02), (0.06, 0.06), (0.0, 0.10)], q.p(0.9 * next(r), 1.6 * next(r), 0), PAPER, 5) for _ in range(16)]; basket(q, -0.1, 1.2, 0.17, 0.3, PAPER)  # and starts again
    b.shelf("prof.shelf", -9.9, 9.92, -7.0, 10.26, z, 2.3, 0, WALNUT, (0, 1), 12); b.shelf("prof.shelf2", -16.6, 9.92, -13.0, 10.26, z, 2.3, 0, WALNUT, (0, 1), 13); w = b.wall(-1.49, 14.2, z, E); w.box(-0.7, 0, 0.8, 0.7, 0.03, 1.9, OAK, "v-"); [w.note(-0.4 + 0.4 * (i % 3), 1.4 - 0.45 * (i // 3), (("OFFICE HOURS", "WHEN AWAKE"), ("GRADES:", "NO"), ("SEE HER", "NOT ME"), ("SEE HIM", "NOT HER"), ("SEE", "THE PLANT"), ("KNOCK", "LOUDER"))[i], 0.34, 0.36, (PAPER, "paint#d8c07a@0.12")[i % 2], 0.03, v=0.034) for i in range(6)]; bench(b.pen(-3.2, 14.75, z), 0, 0, 1.6, math.pi); b.pen(-4.6, 14.7, z).plant(0, 0, 0, 1.0, 0.3, 7, 9)


def arcade(b):
    """The walk round the court: people wait, argue and leave their bicycles here."""
    z = G; w = b.wall(-5.51, -0.8, z, W); r = dice(3)
    w.box(-1.4, 0, 0.9, 1.0, 0.04, 2.1, OAK, "v-"); w.pin(-1.35, 0.95, 0.95, 2.05, "canvas#5d6b52@0.4", 0.042); [w.note(-1.1 + 0.42 * (i % 5), 1.52 - 0.5 * (i // 5), (("TALK:", "THE FORK"), ("CHOIR", "NEEDS BASS"), ("RIDE TO", "THE RIVER"), ("ROOM FOR", "ONE GOAT"), ("I CAN", "MEND IT"), ("WHO WAS", "ADA?"), ("LATIN,", "SLOWLY"), ("SOUP", "FRIDAYS"), ("LOST: MY", "PATIENCE"), ("FOUND:", "YOURS"))[i], 0.32, 0.36, (PAPER, "paint#d8c07a@0.12", "paint#b9ccd0@0.1", "paint#d9a48a@0.12")[int(next(r) * 3.99)], 0.14 * (next(r) - 0.5), v=0.046) for i in range(10)]
    bicycle(b.pen(8.35, 3.0, z), 0, 0, 0, math.pi / 2, 0); bicycle(b.pen(8.3, -1.4, z), 0, 0, 0, math.pi / 2 + 0.06, 4)
    for i, (x, y) in enumerate(((-5.0, -5.0), (-5.0, 8.2), (8.2, 8.2), (8.2, -5.0))): q = b.pen(x, y, z); q.cyl(0, 0, 0, 0.42, 0.24, "tileFloor#3f66b0@0.15", 8, 0.30, top="gravelRoof#4b3a2b@0.6"); q.rod((0, 0, 0.4), (0.03, 0.02, 1.35), 0.03, "planks#5b4030@0.4", 5); q.m.lathe([(0.0, 0.0), (0.36, 0.12), (0.44, 0.42), (0.28, 0.75), (0.0, 0.9)], q.p(0, 0, 1.15), "gravelRoof#4a5f34@0.4", 9); [q.cyl(0.40 * math.cos(2.4 * j), 0.40 * math.sin(2.4 * j), 1.42 + 0.09 * (j % 4), 1.51 + 0.09 * (j % 4), 0.045, "paint#d9a52f@0.15", 6, 0.03) for j in range(7)]  # lemon trees, in for the winter
    w = b.wall(-2.0 + 5.4, -5.51, z, S); w.poster(0.35, 1.05, 0.8, 1.1, "paint#c96a4a@0.12", None, ("YESTERDAY", "IS A", "PLACE"), INK, 0.12, OAK); portrait(b.wall(-0.6, -5.51, z, S), 0, 1.25, 0.7, 0.9, 52); w = b.wall(8.71, 7.5, z, E); w.note(0, 1.35, ("QUIET PLEASE", "THE PAST IS", "TALKING"), 0.4, 0.36); w = b.wall(8.71, -4.9, z, E);
    q = b.pen(-4.6, 3.8, z); m = b.on(-4.6, 3.8, z); [b.chair(-4.7, 3.7 + 0.7 * i, z, math.pi / 2 * -1 + 0.2 * i, seat=("paint#5b2230@0.2", "paint#3f6272@0.2")[i]) for i in range(2)]; b.pen(-5.1, 4.9, z).stool(0, 0, 0, 0.45); b.pen(-5.1, 4.9, z + 0.45).mug(0, 0, 0, 4)


# The floor above.

def bookcase(b, name, x0, y0, x1, y1, face, seed, high=2.5): b.shelf(name, x0, y0, x1, y1, U, high, 1, WALNUT, face, seed)


def reading(b):
    """One long room of four bays, panelled in walnut. The years are let into the floor, so you read your way from the first bay to the last."""
    z = U; hi = 2.45; m = lambda x, y: b.on(x, y, z)
    pan = lambda a, c, h=hi: b.wainscot(a, c, z, h, off=0.012)
    # panelling on the walls between the bays and toward the gallery, round every door
    gap = 0.72
    for y, d, u0 in ((-9.0, -11.3, -16.75), (-1.4, -10.3, -16.75), (9.8, -11.3, -16.75)):
        for s in (-1, 1):
            for a, c in ((u0, d - gap), (d + gap, -5.68)): pan((a, y + 0.082 * s), (c, y + 0.082 * s)) if s > 0 else pan((c, y + 0.082 * s), (a, y + 0.082 * s))
            q = Pen(m(d, y + 0.4 * s), d, y + 0.08 * s, z, 0 if s > 0 else math.pi); q.box(-0.95, 0.0, 2.42, 0.95, 0.10, 2.56, RAIL, "v-"); [q.box(k * 0.80 - 0.09, 0, 0, k * 0.80 + 0.09, 0.07, 2.42, RAIL, "v- h-") for k in (-1, 1)]
    for a, c in ((-5.6, -3.6 - gap), (-3.6 + gap, 0.4 - gap), (0.4 + gap, 6.4 - gap), (6.4 + gap, 8.75)): pan((-5.682, a), (-5.682, c))
    # The names of the bays, over the way through.
    for y, x, s, t in ((-9.09, -11.3, N, "1800"), (-1.49, -10.3, N, "1900"), (9.71, -11.3, N, "2000"), (-8.91, -11.3, S, "1700"), (-1.31, -10.3, S, "1800"), (9.89, -11.3, S, "1900")): b.wall(x, y, z, s).print(t, 0, 2.66, 0.30, GOLD, 0.012, fit=1.5, font="serif")
    for y, t in ((-15.4, "1700"), (-13.0, "1750"), (-10.4, "1790"), (-7.6, "1821"), (-5.2, "1836"), (-2.8, "1865"), (0.2, "1899"), (2.6, "1921"), (5.0, "1945"), (7.4, "1980")):  # brass figures in the boards
        q = Pen(m(-10.9, y), -10.9, y, z, math.pi); q.flat(-1.1, -0.02, 1.1, 0.02, 0.006, BRASS); q.write(t, 0, -0.12, 0.30, BRASS, 0.007, flat=True, thick=0.12, wobble=0.0, lean=0.0)
    # Two rows of long tables, a green lamp to every second reader.
    r = dice(14); k = 0
    for bay, (y0, y1) in enumerate(((-15.4, -10.3), (-7.9, -2.4), (0.6, 8.4))):
        for row, x in enumerate((-14.3, -8.25)):
            if bay == 0 and row: continue
            t = table(b, f"read{bay}.{row}", x - 0.62, y0, x + 0.62, y1, z, 1, 0.76, "planks#7a4c2c@0.12"); l = (y1 - y0) / 2; n = round(2 * l / 1.3)
            for i in range(n):
                u = -l + 2 * l * (i + 0.5) / n; k += 1; t.cyl(u, 0, 0, 0.03, 0.08, BRASS, 7); t.rod((u, 0, 0.03), (u, 0, 0.36), 0.012, BRASS, 5); t.box(u - 0.17, -0.07, 0.34, u + 0.17, 0.07, 0.42, "paint#2f6a4a@0.05!0.12", ""); t.face([(u - 0.16, -0.06, 0.338), (u + 0.16, -0.06, 0.338), (u + 0.16, 0.06, 0.338), (u - 0.16, 0.06, 0.338)], GLOW, (0, 0, -1))
                if i % 2 == row: b.kit.light((x, (y0 + y1) / 2 + u, z + 1.45), "#ffd9a0", 210, 4.2, "taylor1")
                for s in (-1, 1):
                    c = next(r); b.chair(x + s * (0.95 + 0.25 * (c > 0.8)), (y0 + y1) / 2 + u + 0.05, z, s * math.pi / 2 + (0.5 if c > 0.8 else 0.0), seat="planks#7d5334@0.2", legs=WALNUT)
                    if c < 0.35: t.openbook(u + 0.05, -s * 0.36, 0, 0.0 if s > 0 else math.pi, 0.15)
                    elif c < 0.6: t.books(u, -s * 0.38, 0, 2 + int(c * 7), 20 + k)
                    elif c > 0.85: t.sheets(u, -s * 0.36, 0, 3, k, 0.08)
    # Books: between the windows, and as wings of the cross walls.
    for i, (y0, y1) in enumerate(((-14.8, -13.4), (-11.8, -10.4), (8.0, 9.6))): bookcase(b, f"case.s{i}", -16.72, y0, -16.38, y1, (1, 0), 100 + i)
    for i, (y0, y1) in enumerate(((-2.5, -1.55), (0.9, 2.5))): bookcase(b, f"case.t{i}", -17.9, y0, -17.56, y1, (1, 0), 110 + i)
    for i, (x0, x1, y, s) in enumerate(((-15.9, -12.5, -9.42, -1), (-10.1, -7.6, -9.42, -1), (-15.9, -12.5, -8.93, 1), (-9.0, -7.0, -1.86, -1), (-15.9, -12.0, -1.86, -1), (-15.9, -12.0, -1.32, 1), (-15.9, -12.5, 9.38, -1), (-10.1, -7.3, 9.38, -1))): bookcase(b, f"case.c{i}", x0, y, x1, y + 0.34, (0, s), 120 + i)
    # What people leave here.
    ladder(b.pen(-14.0, -10.05, z), (0, 0, 0), (0, 0.55, 2.4), 0.42, 8); q = b.pen(-6.9, -12.6, z); globeofearth(q, 0, 0, 0.36); armchair(b.pen(-16.0, -12.6, z), 0, 0, -math.pi / 2, "canvas#5b2f2a@0.3"); armchair(b.pen(-17.1, -3.4, z), 0, 0, -math.pi / 2 + 0.2, "canvas#4f5d48@0.35", "canvas#a3483a@0.3"); armchair(b.pen(-17.0, 3.5, z), 0, 0, -math.pi / 2 - 0.2, "canvas#8a6a44@0.35"); b.pen(-17.1, 4.5, z).books(0, 0, 0, 8, 77)
    q = b.pen(-6.2, 4.0, z); [q.books(0, 0.45 * i, 0, 9 + 3 * i % 7, 80 + i) for i in range(2)]; w = b.wall(-5.68, 3.4, z, E); portrait(w, 0, 1.35, 0.9, 1.05, 101); w = b.wall(-5.68, -7.0, z, E); portrait(w, -0.2, 1.35, 0.9, 1.05, 102); w = b.wall(-5.68, -1.6, z, E); w.shape(oval(0, 1.95, 0.27, 0.27, 14), RAIL, 0.06); w.shape(oval(0, 1.95, 0.23, 0.23, 14), IVORY, 0.066); w.bar((0, 0.07, 1.95), (0.03, 0.07, 2.13), 0.014, 0.004, INK, up=(0, 1, 0)); w.bar((0, 0.07, 1.95), (0.0, 0.07, 2.09), 0.02, 0.004, INK, up=(0, 1, 0)); w.write("IT WAS ALWAYS NOW", 0, 1.52, 0.08, GOLD, 0.08, fit=1.0)
    q = b.pen(-11.0, -14.9, z); q.disc(0, 0, 0.004, 1.0, "carpet#5b2f2a@0.4", 14)
    c = b.part("first.case", -11.6, -16.4, -10.4, -15.8, z, z + 1.0, 1); q = Pen(c, -11.0, -16.1, z); q.box(-0.6, -0.3, 0, 0.6, 0.3, 0.9, WALNUT, top="canvas#5a2432@0.25"); q.box(-0.6, -0.3, 0.9, 0.6, 0.3, 0.93, BRASS, "h- h+"); q.at(0, 0, 0.92).openbook(0, 0, 0, math.pi, 0.3); q.at(0, 0.305).write("THE FIRST LINE: WE CAME TO THE SPRINGS", 0, 0.6, 0.06, GOLD, 0.002, fit=1.1)


def unwritten(b):
    """The last bay. The shelves are full, and every book in them is white."""
    z = U; r = dice(26)
    def white(name, x0, y0, x1, y1, face, words):
        along = x1 - x0 > y1 - y0; w, d = (x1 - x0, y1 - y0) if along else (y1 - y0, x1 - x0); m = b.part(name, x0, y0, x1, y1, z, z + 2.5, 1); q = Pen(m, (x0 + x1) / 2, (y0 + y1) / 2, z, math.atan2(-face[0], face[1])); q.box(-w / 2, -d / 2, 0, w / 2, d / 2 - 0.05, 2.5, WALNUT); [q.box(-w / 2, d / 2 - 0.05, h, w / 2, d / 2 + 0.02, h + 0.05, WALNUT, "v-") for h in (0.02, 0.5, 0.98, 1.46, 1.94, 2.45)]; [q.box(e * (w / 2 - 0.025) - 0.025, d / 2 - 0.05, 0, e * (w / 2 - 0.025) + 0.025, d / 2 + 0.02, 2.5, WALNUT, "v-") for e in (-1, 1)]
        for j, h in enumerate((0.07, 0.55, 1.03, 1.51, 1.99)):
            u = -w / 2 + 0.06
            while u < w / 2 - 0.12: t = 0.05 + 0.05 * next(r); q.box(u, d / 2 - 0.05, h, u + t - 0.004, d / 2 + 0.005, h + 0.30 + 0.08 * next(r), ("paint#f1ede2@0.05", "paint#e9e4d6@0.05", "paint#f6f3ea@0.05")[int(next(r) * 2.99)], "v- h-"); u += t
            q.write(words[j % len(words)], 0, h - 0.045, 0.035, GOLD, d / 2 + 0.024)
    years = ("2027", "2028", "2029", "2030", "2031")
    white("blank0", -16.72, 11.9, -16.38, 13.7, (1, 0), years); white("blank1", -14.7, 15.87, -13.6, 16.21, (0, -1), ("2040", "2041", "2042", "2043", "2044")); white("blank2", -11.6, 15.87, -10.5, 16.21, (0, -1), ("2050", "2051", "2052", "2053", "2054")); white("blank3", -8.5, 15.87, -7.4, 16.21, (0, -1), ("2099", "2100", "2101", "2102", "2103")); white("blank4", -9.9, 9.93, -7.0, 10.27, (0, 1), years); white("blank5", -15.9, 9.93, -12.6, 10.27, (0, 1), ("2060", "2061", "2062", "2063", "2064"))
    q = Pen(b.on(-10.9, 11.2, z), -10.9, 11.0, z, math.pi); q.flat(-1.1, -0.02, 1.1, 0.02, 0.006, BRASS); q.write("TODAY", 0, -0.12, 0.30, BRASS, 0.007, flat=True, thick=0.12, wobble=0.0, lean=0.0)
    t = table(b, "today", -11.5, 13.0, -10.1, 13.8, z, 1, 0.76, "planks#7a4c2c@0.12"); t.openbook(0, -0.05, 0, 0.0, 0.24, ink=False); t.cyl(0.5, 0.1, 0, 0.05, 0.035, BLACK, 7); t.rod((0.5, 0.1, 0.05), (0.62, 0.16, 0.24), 0.008, IVORY); t.cyl(-0.5, 0.15, 0, 0.03, 0.08, BRASS, 7); t.rod((-0.5, 0.15, 0.03), (-0.5, 0.15, 0.36), 0.012, BRASS, 5); t.box(-0.67, 0.08, 0.34, -0.33, 0.22, 0.42, "paint#2f6a4a@0.05!0.12", ""); t.face([(-0.66, 0.09, 0.338), (-0.34, 0.09, 0.338), (-0.34, 0.21, 0.338), (-0.66, 0.21, 0.338)], GLOW, (0, 0, -1)); b.kit.light((-10.9, 13.3, z + 1.5), "#ffd9a0", 420, 5.5, "taylor1")
    n = t.at(0.0, -0.31, 0, math.pi); n.flat(-0.24, -0.07, 0.24, 0.09, 0.004, PAPER); n.write("YOUR TURN", 0, -0.03, 0.06, INK, 0.006, flat=True); b.chair(-10.5, 12.35, z, math.pi + 0.5, seat="planks#7d5334@0.2", legs=WALNUT)
    w = b.wall(-11.05, 16.22, z, N); w.write("NOT YET WRITTEN", 0, 2.62, 0.18, GOLD, 0.012, fit=2.0)


def issue(b):
    """Both ends of the long room open to an anteroom. South-east: the desk where books go out and rarely come back."""
    z = U; t = table(b, "issue", -5.0, -13.4, -4.2, -10.6, z, 1, 0.95, "planks#7a4c2c@0.12"); t.desklamp(0.9, 0, 0, math.pi / 2, lit=True); t.books(-0.9, 0, 0, 7, 5); t.books(-0.55, 0.1, 0, 4, 6); t.openbook(0.1, 0, 0, math.pi, 0.2); t.box(0.35, -0.2, 0, 0.6, 0.2, 0.12, OAK); b.pen(-3.6, -12.0, z).stool(0, 0, 0, 0.6)
    cabinet(b, "cards0", -2.0, -15.4, -1.5, -13.0, z, 1, E, 8, 8, 1.5, "planks#6b4a30@0.25"); w = b.wall(-1.49, -8.0, z, E); w.write("SILENCE IS ALSO", 0, 2.05, 0.15, "planks#5e3f28@0.15", 0.008, fit=2.0); w.write("A SOURCE", 0, 1.80, 0.15, "planks#5e3f28@0.15", 0.008); q = b.pen(-1.95, -8.0, z, math.pi / 2); bench(q, 0, 0, 1.6); w = b.wall(-3.4, -16.65, z, S); w.write("DUE BACK:", 0, 2.35, 0.13, "planks#5e3f28@0.15", 0.008); w.write("1974", 0, 2.12, 0.13, RED, 0.008); c = b.pen(-6.9, -15.4, z); [c.box(-0.45, -0.25, h, 0.45, 0.25, h + 0.03, OAK, "") for h in (0.3, 0.75)]; [c.rod((a * 0.43, d * 0.23, 0.05), (a * 0.43, d * 0.23, 1.0), 0.015, IRON) for a in (-1, 1) for d in (-1, 1)]; [c.at(-0.28 + 0.28 * i, 0, h).books(0, 0, 0, 3 + i, 9 + i) for i in range(3) for h in (0.33, 0.78)]
    # South-west: the anteroom of the unwritten.
    q = b.pen(-3.4, 12.6, z); [q.at(k * 0.9, 0.9).rod((0, 0, 0), (0, 0, 0.95), 0.03, BRASS, 6) for k in (-1, 1)]; [q.at(k * 0.9, 0.9).cyl(0, 0, 0, 0.04, 0.16, BRASS, 8) for k in (-1, 1)]; [q.bar((-0.9 + 0.45 * i, 0.9, 0.88 - 0.16 * (1 - (i - 2) ** 2 / 4)), (-0.45 + 0.45 * i, 0.9, 0.88 - 0.16 * (1 - (i - 1) ** 2 / 4)), 0.05, 0.05, "canvas#7a2a2a@0.3") for i in range(4)]; w = b.wall(-1.49, 13.6, z, E); w.write("THE FUTURE IS OPEN", 0, 2.0, 0.14, "planks#5e3f28@0.15", 0.008, fit=2.2); w.write("PLEASE WIPE YOUR FEET", 0, 1.78, 0.09, "planks#5e3f28@0.15", 0.008); b.pen(-4.2, 9.7, z).flat(-0.5, -0.3, 0.5, 0.3, 0.012, "carpet#6f5c40@0.6"); q = b.pen(-3.2, 14.4, z); [q.box(-0.8 + 0.42 * i, -0.2, 0.0, -0.42 + 0.42 * i, 0.2, 0.3 + 0.2 * (i % 2), CARD) for i in range(4)]; w = b.wall(-3.2, 15.15, z, N); w = b.wall(-1.49, 11.0, z, E)


def seminar(b):
    z = U; m = b.part("seminar.table", 1.0, -12.9, 3.6, -10.3, z, z + 0.75, 1); t = Pen(m, 2.3, -11.6, z); t.cyl(0, 0, 0.70, 0.75, 1.3, "planks#7a4c2c@0.12", 16); [t.rod((0.8 * math.cos(T3 * i / 4), 0.8 * math.sin(T3 * i / 4), 0), (0.7 * math.cos(T3 * i / 4), 0.7 * math.sin(T3 * i / 4), 0.7), 0.05, WALNUT, 6) for i in range(4)]; t = t.at(0, 0, 0.75)
    for i in range(9):
        a = T3 * i / 9 + 0.2; b.chair(2.3 + 1.72 * math.cos(a), -11.6 + 1.72 * math.sin(a), z, a - math.pi / 2 + (0.7 if i == 4 else 0), seat=("planks#7d5334@0.2", "paint#5b2230@0.2", "paint#3f6272@0.2")[i % 3]); k = t.at(0.95 * math.cos(a), 0.95 * math.sin(a), 0, a + math.pi / 2); (k.openbook(0, 0, 0, 0, 0.14), k.sheets(0, 0, 0, 2, i, 0.05), k.mug(0.1, 0, 0, i))[0] if i % 3 == 0 else k.mug(0.1, 0, 0, i) if i % 3 == 1 else k.sheets(0, 0, 0, 3, i, 0.06)
    t.box(-0.3, -0.2, 0, 0.25, 0.2, 0.05, OAK); t.loaf(0, 0, 0.05, 0.4); slate(b.wall(-1.31, -14.2, z, W), 0, 1.0, 2.6, 1.35, ("WHO SAYS SO?", "HOW DO THEY KNOW?", "WHO WASN'T ASKED?", "WHO BREWED THE COFFEE?"), 0.15); w = b.wall(5.91, -14.4, z, E); w.write("ARGUE UNTIL IT IS KIND", 0, 2.3, 0.14, "planks#5e3f28@0.15", 0.008, fit=2.6)
    for i in range(6): w.poster(-1.3 + 0.55 * i, 1.2, 0.42, 0.75, ("paint#c96a4a@0.12", "paint#3f6272@0.12", "paint#d8c07a@0.12", "paint#5c7048@0.12", "paint#6b4866@0.12", "paint#b9ccd0@0.1")[i], None, (("1800", "1836", "1865", "1900", "1921", "1969")[i],), PAPER, 0.12, DARKWOOD)
    radiator(b.wall(1.7, -16.65, z, S), 0, 1.2); b.pen(5.3, -16.0, z).plant(0, 0, 0, 1.0, 0.3, 3, 9); w = b.wall(3.4, -5.69, z, N); [w.coat(-0.4 + 0.4 * i, 1.8, i * 2 + 1, 1.0) for i in range(3)]


def castle(b):
    """Lesson one: build a castle. Lesson two: say who carried the stones. Everything here is cardboard, the knights too."""
    z = U; q = b.pen(13.3, -13.3, z); st = "canvas#b59a6c@0.45"; dk = "canvas#8f764e@0.45"; q.flat(-1.9, -1.7, 1.9, 1.7, 0.005, "canvas#6a7a4c@0.4")
    m = b.part("castle", 12.1, -14.5, 14.5, -12.1, z, z + 1.2, 1); k = Pen(m, 13.3, -13.3, z)
    def tower(u, v, r, h, roof=True):
        k.cyl(u, v, 0, h, r, st, 9, top=dk); [k.box(u + (r - 0.02) * math.cos(T3 * i / 6) - 0.05, v + (r - 0.02) * math.sin(T3 * i / 6) - 0.05, h, u + (r - 0.02) * math.cos(T3 * i / 6) + 0.05, v + (r - 0.02) * math.sin(T3 * i / 6) + 0.05, h + 0.09, st) for i in range(6)]
        if roof: k.rod((u, v, h), (u, v, h + 0.5), 0.008, OAK); k.both([(u, v, h + 0.5), (u + 0.24, v, h + 0.42), (u, v, h + 0.34)], ("canvas#8c3b32@0.3", "canvas#3f6272@0.3")[int(u > 0)], (0, 1, 0))
    [tower(a * 1.0, c * 1.0, 0.24, 1.05) for a in (-1, 1) for c in (-1, 1)]; tower(0.1, 0.2, 0.36, 1.35)
    for a, c in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))): k.bar((*a, 0.35), (*c, 0.35), 0.12, 0.7, st); [k.box(a[0] + (c[0] - a[0]) * i / 7 - 0.05, a[1] + (c[1] - a[1]) * i / 7 - 0.05, 0.7, a[0] + (c[0] - a[0]) * i / 7 + 0.05, a[1] + (c[1] - a[1]) * i / 7 + 0.05, 0.79, st) for i in range(2, 6)]
    k.at(0, 1.065).shape([(-0.17, 0), (0.17, 0), (0.17, 0.3), (0, 0.45), (-0.17, 0.3)], "paint#2a1c14@0.2", 0.004); [k.at(0, 1.07).write("NO KINGS", 0, 0.52, 0.09, RED, 0.004)]
    def knight(x, y, turn, tone, shield):
        p = b.pen(x, y, z, turn); [p.box(s * 0.11 - 0.07, -0.06, 0, s * 0.11 + 0.07, 0.07, 0.75, CARD, "h-") for s in (-1, 1)]; p.box(-0.22, -0.11, 0.75, 0.22, 0.12, 1.32, CARD); p.pin(-0.17, 0.78, 0.17, 1.28, tone, 0.124); p.cyl(0, 0, 1.34, 1.66, 0.13, "steel#9a9c98@0.3", 8, 0.11); p.pin(-0.1, 1.5, 0.1, 1.54, BLACK, 0.134); p.rod((0, 0, 1.66), (0.0, -0.12, 1.88), 0.03, tone, 5); [p.box(s * 0.29 - 0.06, -0.06, 0.72, s * 0.29 + 0.06, 0.06, 1.28, CARD) for s in (-1, 1)]; p.at(0.33, 0.12).shape([(-0.19, 0.95), (0.19, 0.95), (0.19, 0.65), (0, 0.42), (-0.19, 0.65)][::-1], shield, 0.01); p.rod((-0.36, 0.1, 0.0), (-0.36, 0.1, 2.0), 0.016, OAK, 5)
    knight(10.6, -9.6, math.pi, "canvas#8c3b32@0.3", "canvas#d3c7a8@0.3"); knight(14.9, -9.6, math.pi, "canvas#3f6272@0.3", "canvas#c08a3a@0.3"); knight(6.6, -14.2, -math.pi / 2, "canvas#5c7048@0.3", "canvas#6b4866@0.3")
    c = b.pen(9.0, -14.0, z, 0.3)  # a catapult, for bread rolls
    [c.bar((-0.7, s * 0.3, 0.12), (0.7, s * 0.3, 0.12), 0.09, 0.1, LUMBER) for s in (-1, 1)]; [c.bar((0.1, s * 0.3, 0.15), (0.1, s * 0.3, 0.85), 0.08, 0.08, LUMBER) for s in (-1, 1)]; c.bar((0.1, -0.34, 0.8), (0.1, 0.34, 0.8), 0.08, 0.08, LUMBER); c.bar((0.35, 0, 0.2), (-0.75, 0, 1.15), 0.08, 0.06, OAK); c.at(-0.78, 0, 1.15).bowl(0, 0); c.at(-0.78, 0, 1.17).loaf(0, 0, 0, 0, 0.18); [c.cyl(s * 0.55, d * 0.38, 0.0, 0.0 + 0.22, 0.02, IRON, 5) for s in (-1, 1) for d in (-1, 1)]; basket(b.pen(8.0, -13.1, z), 0, 0, 0.25, 0.3, "canvas#c08a52@0.4")
    t = b.trestle("castle.table", 7.0, -16.2, 9.8, -15.4, z, 1, high=0.78, top=OAK); [t.flat(-1.2 + 0.5 * i, -0.25, -0.8 + 0.5 * i, 0.2, 0.004 + 0.002 * i, (CARD, st, PAPER)[i % 3], 0.1 * i) for i in range(5)]; t.cyl(1.2, 0.1, 0, 0.14, 0.04, "paint#e6dfcc@0.1", 7); t.bar((0.9, 0.2, 0.01), (1.05, -0.1, 0.01), 0.03, 0.01, STEEL)
    w = b.wall(8.89, -7.4, z, E); w.write("STONES:", 0, 2.0, 0.12, "planks#5e3f28@0.15", 0.008); w.write("40,000 BACKS", 0, 1.8, 0.12, "planks#5e3f28@0.15", 0.008, fit=1.4); [b.wall(16.65, y, z, E).banner(0.8, 1.7, 0, 2.6, 0.04, i, sun=False, field=("canvas#8c3b32@0.3", "canvas#3f6272@0.3")[i]) for i, y in enumerate((-13.7, -10.3))]


def prints(b):
    """Photographs of people nobody can name any more, hung out to be recognised."""
    z = U; r = dice(71)
    for j, y in enumerate((-7.2, -4.9, 3.2, 7.4)):
        q = b.pen(12.7, y, z + 2.2); q.bar((-3.8, 0, 0.02), (3.9, 0, 0.02), 0.006, 0.006, LINEN)
        for i in range(13):
            u = -3.5 + 0.58 * i
            if abs(12.7 + u - 12.8) < 0.45 or (i * 5 + j * 3) % 11 == 0: continue
            q.both([(u - 0.15, 0, 0), (u + 0.15, 0, 0), (u + 0.15, 0.01, -0.40), (u - 0.15, 0.01, -0.40)], "paint#e6e0d0@0.1", (0, 1, 0)); g = ("paint#a39c8c@0.1", "paint#8f8a80@0.1", "paint#b3a88e@0.1")[int(next(r) * 2.99)]; n = 1 + int(next(r) * 2.99)
            for s in (-1, 1):
                k = q.at(0, 0.006, 0, 0) if s > 0 else q.at(2 * u, 0.004, 0, math.pi); k.shape([(u - 0.125, -0.35), (u + 0.125, -0.35), (u + 0.125, -0.03), (u - 0.125, -0.03)], g, 0.004)
                for c in range(n): o = (c - (n - 1) / 2) * 0.075; k.shape([(u + o - 0.04, -0.35), (u + o + 0.04, -0.35), (u + o + 0.03, -0.22), (u + o - 0.03, -0.22)], "paint#3a3632@0.1", 0.007); k.shape(oval(u + o, -0.185, 0.024, 0.032, 6), "paint#d6cab4@0.1", 0.008)
    m = b.part("light.table", 14.3, -2.0, 15.4, 0.6, z, z + 0.86, 1); t = Pen(m, 14.85, -0.7, z, math.pi / 2); t.box(-1.3, -0.55, 0.72, 1.3, 0.55, 0.86, "steel#5b5f62@0.25", ""); t.flat(-1.2, -0.46, 1.2, 0.46, 0.866, "paint#f4f7f8@0!0.55"); [t.box(a * 1.2 - 0.04, c * 0.45 - 0.04, 0, a * 1.2 + 0.04, c * 0.45 + 0.04, 0.72, IRON) for a in (-1, 1) for c in (-1, 1)]; [t.flat(-1.0 + 0.33 * (i % 6), -0.32 + 0.36 * (i // 6), -0.78 + 0.33 * (i % 6), -0.14 + 0.36 * (i // 6), 0.872, ("paint#4a3a34@0.1", "paint#5a5650@0.1", "paint#6a4a3a@0.1")[i % 3], 0.1 * next(r)) for i in range(12)]; t.cyl(0.9, 0.3, 0.868, 0.93, 0.05, BLACK, 8); b.kit.light((14.85, -0.7, z + 1.5), "#eef4ff", 200, 4, "taylor1"); b.pen(13.7, -0.7, z).stool(0, 0, 0, 0.6)
    c = b.pen(11.0, 5.4, z, 2.6); [c.rod((0, 0, 1.25), (0.42 * math.cos(T3 * i / 3), 0.42 * math.sin(T3 * i / 3), 0), 0.018, OAK, 5) for i in range(3)]; c.box(-0.17, -0.15, 1.25, 0.17, 0.12, 1.58, WALNUT, ""); c.box(-0.13, 0.12, 1.29, 0.13, 0.26, 1.54, BLACK, ""); c.cyl(0, 0.0, 1.58, 1.585, 0.01, BRASS, 5); c.rod((0, 0.26, 1.415), (0, 0.38, 1.415), 0.055, BRASS, 8); c.both([(-0.19, -0.16, 1.6), (0.19, -0.16, 1.6), (0.24, -0.42, 1.05), (-0.24, -0.42, 1.05)], BLACK, (0, -1, 0)); k = b.pen(12.6, 2.4 + 5.9, z)
    s = b.wall(16.65, 6.85, z, E); s.pin(-0.85, 0.25, 0.85, 2.7, "canvas#8a8f8a@0.3", 0.03); b.chair(15.9, 6.85, z, -math.pi / 2, seat="planks#7d5334@0.2"); cabinet(b, "negatives", 9.0, -8.7, 9.5, -5.0, z, 1, W, 9, 10, 1.75, "steel#4d574f@0.3"); cabinet(b, "negatives2", 9.0, 7.0, 9.5, 9.5, z, 1, W, 9, 7, 1.75, "steel#565c60@0.3"); w = b.wall(8.89, 3.2, z, W); w.write("DO YOU KNOW HER?", 0, 2.3, 0.16, "planks#5e3f28@0.15", 0.008, fit=2.2); portrait(w, 0, 1.0, 0.9, 1.15, 137); w.note(0.85, 1.3, ("YES", "MY AUNT"), 0.24, 0.2, "paint#d8c07a@0.12"); w = b.wall(8.89, -1.4, z, W); w.write("NAMES FOUND: 212", 0, 1.9, 0.13, "planks#5e3f28@0.15", 0.008, fit=2.0); w.write("NAMES LEFT: ALL THE OTHERS", 0, 1.68, 0.09, "planks#5e3f28@0.15", 0.008, fit=2.0)


def letters(b):
    """Letters that never arrived. Somebody is answering them, one by one."""
    z = U; r = dice(90)
    def field(w, u0, u1, h0, h1, n):
        for i in range(n): u, h = u0 + (u1 - u0) * next(r), h0 + (h1 - h0) * next(r); w.pin(u - 0.10, h, u + 0.10, h + 0.14, ("paint#ece6d6@0.1", "paint#d8c9a2@0.12", "paint#cdb98c@0.12", "paint#dfe3e0@0.1")[i % 4], 0.006 + 0.0012 * (i % 7), 0.5 * (next(r) - 0.5)); i % 3 == 0 and w.pin(u + 0.055, h + 0.09, u + 0.085, h + 0.125, ("paint#a8483a@0.1", "paint#3f6272@0.1")[i % 2], 0.016)
    w = b.wall(6.09, 14.7, z, W); field(w, -1.6, 1.6, 0.7, 2.5, 60); w = b.wall(15.6, 9.89, z, S); field(w, -0.8, 0.8, 0.7, 2.3, 26); w = b.wall(10.2, 9.89, z, S)
    w.pin(-1.3, 0.9, 1.3, 2.55, "canvas#d8c79a@0.25", 0.006); lands = ((-0.8, 1.9, 0.38, 0.4), (-0.55, 1.35, 0.18, 0.3), (0.15, 1.75, 0.25, 0.45), (0.75, 2.0, 0.42, 0.35), (0.95, 1.3, 0.18, 0.13)); [w.shape(oval(u, h, a, c, 9, 0.4), "paint#9aa56e@0.1", 0.010) for u, h, a, c in lands]; home = (-0.72, 1.78)
    for i in range(9): u, h, a, c = lands[(i * 2 + 1) % 5]; e = (u + a * 0.6 * math.cos(i * 2.2), h + c * 0.6 * math.sin(i * 2.2)); w.bar((home[0], 0.02, home[1]), (e[0], 0.02, e[1]), 0.006, 0.003, RED, up=(0, 1, 0)); w.cyl(e[0], 0.02, e[1] - 0.012, e[1] + 0.012, 0.014, RED, 5)
    w.write("HOME IS WHERE IT WAS SENT TO", 0, 0.95, 0.09, INK, 0.014, fit=2.3)
    t = table(b, "letters.desk", 11.2, 13.4, 13.2, 14.3, z, 1); typewriter(t, 0.1, 0.0, 0); [t.box(-0.85 + 0.12 * i, -0.3 + 0.2 * j, 0, -0.75 + 0.12 * i, -0.15 + 0.2 * j, 0.03 + 0.02 * ((i + j) % 3), "paint#d8c9a2@0.12") for i in range(4) for j in range(3)]; t.desklamp(0.8, 0.2, 0, math.pi, lit=True); t.mug(0.6, -0.3, 0, 2); b.chair(12.3, 14.9, z, 0.1, seat="planks#7d5334@0.2"); b.kit.light((12.3, 13.9, z + 1.5), "#ffd39a", 260, 4.5, "taylor1")
    s = b.wall(12.6 + 1.5, 16.65, z, N); s.note(0, 1.25, ("DEAR SIR,", "YOUR LETTER", "OF 1917", "HAS ARRIVED."), 0.55, 0.62, PAPER, 0.03, size=0.07)
    for i, (x, y, tone) in enumerate(((7.6, 15.6, 0), (8.5, 15.8, 1), (7.4, 12.9, 0), (15.6, 12.4, 1), (15.8, 14.6, 0))): q = b.pen(x, y, z, 0.4 * i); q.sack(0, 0, 0, ("canvas#a5956f@0.45", "canvas#8a8f84@0.45")[tone], 0.6, 0.45, 0.75); [q.at(0.1 * k - 0.1, 0.05 * k, 0.70 + 0.03 * k, k).box(-0.1, -0.07, 0, 0.1, 0.07, 0.006, PAPER) for k in range(3)]
    b.pen(12.0, 12.4, z).sheets(0, 0, 0.004, 7, 5, 0.7); q = b.pen(12.3, 13.7, z); q.flat(-1.9, -1.3, 1.9, 1.5, 0.005, "carpet#4c5a66@0.4")
    m = b.part("pigeonholes", 16.24, 12.95, 16.6, 14.45, z, z + 2.1, 1); q = Pen(m, 16.42, 13.7, z, math.pi / 2); q.box(-0.75, -0.18, 0, 0.75, -0.15, 2.1, OAK); [q.box(-0.75 + 0.25 * i - 0.012, -0.15, 0, -0.75 + 0.25 * i + 0.012, 0.18, 2.1, OAK) for i in range(7)]; [q.box(-0.75, -0.15, 0.06 + 0.29 * j, 0.75, 0.18, 0.085 + 0.29 * j, OAK, "u- u+") for j in range(8)]
    for i in range(6):
        for j in range(7): n = int(next(r) * 4); n and q.box(-0.72 + 0.25 * i, -0.1, 0.085 + 0.29 * j, -0.54 + 0.25 * i, 0.12 + 0.05 * next(r), 0.085 + 0.29 * j + 0.05 * n, ("paint#ece6d6@0.1", "paint#d8c9a2@0.12", "paint#cdb98c@0.12")[(i + j) % 3])
    t = b.trestle("letters.sort", 9.4, 14.9, 11.0, 15.7, z, 1, high=0.78, top=OAK); [(t.box(-0.7 + 0.36 * i, -0.3, 0, -0.42 + 0.36 * i, 0.1, 0.08 + 0.07 * (i % 3), "paint#d8c9a2@0.12"), t.write(str(1861 + i * 28), -0.56 + 0.36 * i, 0.26, 0.06, INK, 0.004, flat=True)) for i in range(4)]
    for y in (12.6, 14.9):  # those that came back are hung up to be read aloud
        q = b.pen(10.4, y, z + 2.35, math.pi); q.bar((-4.1, 0, 0.01), (4.2, 0, 0.01), 0.005, 0.005, LINEN); [q.both([(u - 0.09, 0, 0), (u + 0.09, 0, 0), (u + 0.09, 0.01, -0.26), (u - 0.09, 0.01, -0.26)], ("paint#ece6d6@0.1", "paint#d8c9a2@0.12", "paint#dfe3e0@0.1")[i % 3], (0, 1, 0)) for i, u in enumerate([-3.9 + 0.33 * i for i in range(25)]) if (i * 5) % 7 and abs(u + 2.4) > 0.5]


def night(b):
    """The night shift sleeps here, under maps, since the reading room never closes."""
    z = U; q = b.pen(1.1, 13.4, z); q.flat(-2.2, -1.3, 2.4, 1.6, 0.004, "carpet#5a4a5c@0.4"); w = b.wall(-1.31, 10.2, z, W); w.coat(-0.3, 1.8, 3, 1.0); w.coat(0.2, 1.8, 6, 1.0); w = b.wall(5.91, 10.6, z, E); w.box(-0.6, 0, 1.4, 0.6, 0.2, 1.43, OAK, "v-")
    for i in range(4): k = w.at(-0.45 + 0.3 * i, 0.1, 1.43); k.cyl(0, 0, 0.02, 0.05, 0.02, IRON, 4); k.shape(oval(0, 0.12, 0.09, 0.09, 9), (RED, BRASS, "paint#3f6272@0.2", IRON)[i], 0.03); k.shape(oval(0, 0.12, 0.075, 0.075, 9), IVORY, 0.034); k.bar((0, 0.037, 0.12), (0.045 * math.sin(i * 1.7), 0.037, 0.12 + 0.045 * math.cos(i * 1.7)), 0.01, 0.003, INK, up=(0, 1, 0)); k.box(-0.06, -0.03, 0.03, 0.06, 0.028, 0.2, (RED, BRASS, "paint#3f6272@0.2", IRON)[i])
    w.write("NEVER ALL AT ONCE", 0, 1.78, 0.08, "planks#5e3f28@0.15", 0.008, fit=1.1); [b.pen(x, 13.7, z).bed(0, 0, 0, math.pi / 2, i, i == 1, seed=i) for i, x in enumerate((-0.4, 1.1, 2.6))]; [b.pen(x, 12.35, z).boots(0, 0, 0, 0.2 * i, ("canvas#3b2a20@0.4", "canvas#6a4030@0.4", "canvas#2a2a2e@0.3")[i]) for i, x in enumerate((-0.2, 1.3, 2.7))]; [b.pen(x, 14.7, z).books(0, 0, 0, 4 + i, 12 + i) for i, x in enumerate((0.35, 1.85))]
    w = b.wall(5.91, 14.0, z, E); w.box(-0.75, 0, 0.72, 0.75, 0.45, 0.76, OAK, "v-"); [w.box(k * 0.7 - 0.02, 0.38, 0, k * 0.7 + 0.02, 0.43, 0.72, OAK) for k in (-1, 1)]; radio(w.at(-0.4, 0.22, 0.76), 0, 0); w.at(0.1, 0.22, 0.76).cyl(0, 0, 0, 0.16, 0.10, "steel#7a2a26@0.2", 8, 0.08); [w.mug(0.35 + 0.12 * i, 0.22, 0.76, i + 2) for i in range(3)]; w.write("WAKE ME IF SOMETHING HAPPENS", 0, 1.9, 0.10, "planks#5e3f28@0.15", 0.008, fit=2.0); w.write("WAKE ME IF NOTHING HAPPENS", 0, 1.68, 0.10, "planks#5e3f28@0.15", 0.008, fit=2.0)
    w = b.wall(-1.31, 14.0, z, W); w.pin(-0.95, 1.1, 0.95, 2.3, "canvas#c9d3cc@0.25", 0.006); [w.bar((-0.9, 0.010, 1.3 + 0.2 * i), (0.9, 0.010, 1.2 + 0.27 * i), 0.012, 0.003, ("paint#5f8fa0@0.1", "paint#8a5a3a@0.1")[i % 2], up=(0, 1, 0)) for i in range(5)]; q = b.pen(2.3, 11.2, z + 2.3); q.bar((-3.5, 0, 0), (3.4, 0, 0), 0.007, 0.007, LINEN); [q.both([(u - 0.2, 0, 0), (u + 0.2, 0, 0), (u + 0.22, 0.02, -0.6 - 0.1 * (i % 2)), (u - 0.22, 0.02, -0.6 - 0.1 * (i % 2))], (LINEN, BRIGHTS[2], BRIGHTS[4], BRIGHTS[0])[i], (0, 1, 0)) for i, u in enumerate((-2.6, -1.9, -1.2, 0.2))]; suitcase(b.pen(4.2, 14.7, z), 0, 0, tone=2); standard(b.pen(3.6, 14.6, z), b, 0, 0, "taylor1", 200); w = b.wall(1.4, 8.89, z, S); w.poster(0, 1.0, 0.8, 1.1, "paint#3f6272@0.12", None, ("SHIFTS:", "ALL", "OF US"), PAPER, 0.13, OAK)


def gallery(b):
    z = U
    for x0, y0, x1, y1 in ((8.85, -5.72, 16.6, -5.48), (-5.72, 8.85, -5.48, 16.2)): Pen(b.on((x0 + x1) / 2, (y0 + y1) / 2, z), 0, 0, 0).box(x0, y0, 7.36, x1, y1, 7.66, RAIL, "h+")  # a beam under the joint of the two roofs
    for (x0, x1, y, lift), n in (((-16.7, -5.6, 16.2, 0), -1),):  # the ends of the roof stood open to the sky: boards, seen from the room only
        q = Pen(b.on(-11, 15, z), 0, y, 0); q.face([(x0, 0, 7.4), (x1, 0, 7.4), (x1, 0, 7.72), (-11.0, 0, 9.46), (x0, 0, 7.70)], "planks#7a5232@0.2", (0, n, 0)); [q.box(x - 0.02, -0.03, 7.4, x + 0.02, 0, 9.4 - 0.32 * abs(x + 11.0), RAIL, "v+ h+") for x in (-15.0, -13.0, -11.0, -9.0, -7.0)]
    q = Pen(b.on(15, -11, z), 16.6, 0, 0, math.pi / 2); q.face([(-16.7, 0, 7.4), (-5.6, 0, 7.4), (-5.6, 0, 7.72), (-11.0, 0, 9.46), (-16.7, 0, 7.70)], "planks#7a5232@0.2", (0, 1, 0)); [q.box(x - 0.02, 0, 7.4, x + 0.02, 0.03, 9.4 - 0.32 * abs(x + 11.0), RAIL, "v- h+") for x in (-15.0, -13.0, -11.0, -9.0, -7.0)]
    for i, (x, y, f) in enumerate(((-5.51, -1.9, W), (-5.51, 3.6, W), (8.71, 3.3, E), (8.71, -1.4, E), (-0.6, -5.51, S), (3.8, -5.51, S))): portrait(b.wall(x, y, z, f), 0, 1.2, 0.7, 0.9, 200 + i, (DARKWOOD, "steel#a8874a@0.3")[i % 2])
    for i, (x, y) in enumerate(((-5.0, -5.0), (8.2, -5.0), (-5.0, 8.2), (8.2, 8.2))): b.pen(x, y, z).plant(0, 0, 0, 1.0, 0.25, i + 3, 9)
    armchair(b.pen(-4.9, 2.4, z), 0, 0, -math.pi / 2 + 0.2, "canvas#8a6a44@0.35"); b.pen(-5.1, 3.4, z).books(0, 0, 0, 7, 31); bench(b.pen(-0.6, -5.05, z), 0, 0, 1.4); q = b.pen(8.4, 3.3, z); q.at(0, 0, 0, math.pi / 2).box(-0.6, -0.15, 0.4, 0.6, 0.15, 0.44, OAK, ""); [q.box(-0.13, k * 0.5 - 0.02, 0, 0.13, k * 0.5 + 0.02, 0.4, OAK) for k in (-1, 1)]; q.at(0, 0.2, 0.44).books(0, 0, 0, 3, 5); b.wall(-5.51, 7.6, z, W).note(0, 1.35, ("READING ROOM", "1700 TO TODAY", "MIND THE STEP"), 0.42, 0.34)
