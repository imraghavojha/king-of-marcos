"""Step five: the set `occupied`, the king's men in an unfinished house. Every panel here carries set="occupied" and nothing of the building rests on it.

Hidden, the building site is whole again: the skip is a skip, the hall is empty, the top floor is bare.
"""
import math

import heraldry
from plan import *
from lab import Frame
from shell import carriers
from yard import level, pad, solid

SET, TIMBER, ROPE, HAY, CHAR, IRON = "occupied", "planks#7a5b3a@0.5", "canvas#a58d62@0.4", "canvas#b79a55@0.6", "charred#2c2622@0.9", "steel#26272a@0.7"
RED, BLUECLOTH, WOOL = "canvas#5c1c23@0.35", "canvas#2f4a63@0.3", "canvas#7a6f5c@0.4"
FLAME = "#ff9a4a"
RING = [(-0.5, 0.0), (-0.3, 0.5), (0.3, 0.5), (0.5, 0.0), (0.3, -0.5), (-0.3, -0.5)]


def sacks(name, k, x, y, turn, long=2.6, rows=4):
    """A breastwork of cement sacks from the pallets downstairs."""
    h = 0.26 * rows; p, m = solid(name, (x, y), (long, 0.5, h), "concrete", turn, k=k, set_=SET, health=700); n = round(long / 0.65)
    for r in range(rows):
        s = 0.5 if r % 2 else 0.0
        for i in range(n + (1 if s else 0)):
            a, b = max(-long / 2, -long / 2 + (i - s) * long / n), min(long / 2, -long / 2 + (i + 1 - s) * long / n); heraldry.sack(m, a, b, 0.46, 0.26 * (r + 0.5), 0.26, RING, ("canvas#9a8a68@0.45", "canvas#a39c8c@0.4", "canvas#8b7c5d@0.5")[(i * 5 + r * 3) % 3])


def lantern(m, at, candela=260, radius=8):
    x, y, z = at; m.tube((x, y, z), (x, y, z + 0.05), 0.07, IRON, 7); m.tube((x, y, z + 0.05), (x, y, z + 0.2), 0.045, "paint#ffcf8a@0!0.9", 7, caps=False); m.tube((x, y, z + 0.2), (x, y, z + 0.25), 0.07, IRON, 7, 0.03)


def bed(i, k, x, y, turn, cloth):
    """Straw on an insulation board, a blanket, a rolled coat for a pillow. Low enough to step on."""
    p = KIT.panel(f"o.bed{i}", "floor", "woodFloor", (x, y, Z[k] + 0.09), turn, 0, (1.95, 0.85, 0.18), k, supports=carriers(k, [(x, y)]), need=0.4, set=SET); m = p.mesh((x, y, Z[k]), True)
    m.box((-0.97, -0.42, 0), (0.97, 0.42, 0.08), "canvas#d9a3b0@0.2", "z-"); m.box((-0.95, -0.4, 0.08), (0.95, 0.4, 0.15), HAY, "z-")
    row = lambda u, e: [(u + e, v, 0.155 + 0.09 * math.sin(math.pi * (v + 0.42) / 0.84) + 0.02 * math.sin(7 * u + 5 * v + i)) for v in (-0.42, -0.25, -0.08, 0.08, 0.25, 0.42)]
    m.grid([row(u, 0.0) for u in (-0.96, -0.5, -0.05, 0.42)], cloth, (0, 0, 1)); m.tube((0.7, -0.3, 0.23), (0.7, 0.3, 0.23), 0.1, WOOL if i % 2 else RED, 8)
    if i % 3 == 0: m.box((-1.0, 0.5, 0), (-0.5, 0.85, 0.3), TIMBER, "z-")  # a box at the foot
    if i % 3 == 1: m.lathe([(0.1, 0.0), (0.17, 0.12), (0.16, 0.3), (0.06, 0.42), (0.08, 0.46)], (0.75, 0.62, 0), "canvas#6b5a3e@0.4", 8)  # a bundle by the head


def horse(i, x, y, turn, coat, mane, cloth):
    z = Z[1]; p, m = solid(f"o.horse{i}", (x, y), (1.9, 0.6, 1.6), "woodPost", turn, k=1, set_=SET, health=260); p.props["surface"] = "flesh"
    m.figure("horse", (0, 0, 0), 0.0, coat); m.figure("mane", (0, 0, 0), 0.0, mane); m.tube((1.40, 0, 1.26), (1.75, 0, 1.06), 0.012, ROPE, 4, caps=False)
    for a, b in (((1.40, -0.075, 1.36), (1.40, 0.075, 1.36)), ((1.40, 0.075, 1.36), (1.13, 0.085, 1.74)), ((1.40, -0.075, 1.36), (1.13, -0.085, 1.74))): m.beam(a, b, 0.022, 0.012, "canvas#4a3020@0.3", caps=False)
    if cloth:
        arc = [(0.30 * math.sin(a), 1.19 + 0.318 * math.cos(a)) for a in [math.radians(-104 + 26 * j) for j in range(9)]]
        m.grid([[(u, v * (1 + 0.1 * abs(u + 0.15)), h + 0.06 * (u + 0.15) ** 2) for v, h in arc] for u in (-0.62, -0.17, 0.28)], cloth, (0, 0, 1))


def stable():
    """Three horses under the terrace, in the dry end of the hall, tied to a pole between trestles."""
    y = 11.0
    for i, (x, t, a, b, c) in enumerate(((10.4, 0.04, "canvas#6a4530@0.3", "canvas#221a16@0.3", RED), (12.0, -0.05, "canvas#8f8578@0.3", "canvas#4a443d@0.3", None), (13.6, 0.02, "canvas#3a2a20@0.3", "canvas#1d1714@0.3", BLUECLOTH))): horse(i, x, y + 2.2, -math.pi / 2 + t, a, b, c)
    p, m = solid("o.tether", (12.0, y), (4.8, 0.3, 1.1), "woodPost", k=1, set_=SET); m.tube((-2.4, 0, 1.02), (2.4, 0, 1.02), 0.055, LUMBER, 7)
    for u in (-2.2, 0, 2.2):
        for s in (-1, 1): m.beam((u, 0, 1.06), (u, s * 0.32, 0), 0.08, 0.05, LUMBER, caps=False)
    p, m = solid("o.hay0", (7.0, 12.6), (1.1, 1.0, 1.0), "woodFloor", 0.2, k=1, set_=SET)
    for z0, d in ((0, 0.0), (0.5, 0.05)): m.box((-0.55 + d, -0.5, z0), (0.52 + d, 0.48 - d, z0 + 0.49), HAY, "z-"); [m.box((-0.56 + d, v - 0.01, z0), (0.53 + d, v + 0.01, z0 + 0.5), ROPE, "z-") for v in (-0.2, 0.2)]
    p, m = solid("o.trough", (15.6, 12.4), (1.5, 0.75, 0.55), "metalSheet", 0.1, k=1, set_=SET); m.box((-0.75, -0.37, 0), (0.75, 0.37, 0.46), "paint#2456a0@0.3", "z-"); m.box((-0.7, -0.32, 0.46), (0.7, 0.32, 0.465), "paint#27414a@0", "z- x- x+ y- y+")
    for u in (-0.75, 0.75): m.box((u - 0.04, -0.4, 0.4), (u + 0.04, 0.4, 0.55), "paint#2456a0@0.3")
    f = floor(1, 11.2, 13.4)
    for i in range(14): u, v, t = 8.4 + 5.6 * roll("straw", i), 11.4 + 3.2 * roll(i, "straw"), 3 * roll("turn", i); c, s = 0.5 * math.cos(t), 0.5 * math.sin(t); f.face([(u - c, v - s, Z[1] + 0.014), (u + s * 0.7, v - c * 0.7, Z[1] + 0.014), (u + c, v + s, Z[1] + 0.014), (u - s * 0.7, v + c * 0.7, Z[1] + 0.014)], HAY, (0, 0, 1))
    lantern(m, (0.0, 0.34, 0.5)); KIT.light((15.6, 12.9, Z[1] + 1.1), FLAME, 420, 10, SET)
    KIT.place("Occupation: set `occupied`", "Horses", (12.0, 15.0, Z[1]), "three, tied under the terrace in the hall; trough and hay beside them")


def breastworks():
    """The hall can be held against the street: pallets on edge between the round columns."""
    for i, (x, y, t) in enumerate(((16.1, 15.9, -0.24), (22.3, 14.3, -0.36))):
        p, m = solid(f"o.pallets{i}", (x, y), (2.5, 0.35, 1.15), "woodPost", t, k=1, set_=SET)
        for u in (-0.63, 0.63):
            for v in (-0.12, 0.1):
                for j in range(5): m.box((u - 0.6, v - 0.012, 0.03 + 0.225 * j), (u + 0.6, v + 0.012, 0.15 + 0.225 * j), LUMBER, "")
            for e in (-0.5, 0, 0.5): m.box((u + e - 0.05, -0.11, 0), (u + e + 0.05, 0.09, 1.12), LUMBER, "z-")


def fire():
    """The blue skip in the yard has become the kitchen: a fire on the rubble, an iron pot over it."""
    x, y = 20.6, 30.4; z = level(x, y) + 0.75; p = KIT.panel("o.fire", "parapet", "woodPost", (x, y, z + 0.75), -0.06, 0, (1.7, 1.5, 1.3), 1, supports=pad(x, y).name, need=0.1, set=SET); m = p.mesh((x, y, z + 0.75), True)
    for i in range(7): a = i * 0.9; m.tube((0.75 * math.cos(a), 0.55 * math.sin(a), -0.05), (-0.1 * math.cos(a), -0.1 * math.sin(a), 0.34), 0.06, CHAR, 6)
    m.lathe([(0.62, 0.0), (0.4, 0.13), (0.0, 0.18)], (0, 0, 0), "charred#ff7a2a@0.2!0.7", 9)
    for i in range(5): a = i * 1.26; r = 0.2; m.face([(r * math.cos(a), r * math.sin(a), 0.12), (r * math.cos(a + 0.9), r * math.sin(a + 0.9), 0.12), (0.06 * math.cos(a), 0.06 * math.sin(a), 0.55 + 0.12 * (i % 2))], "paint#ffb04a@0!1", (math.cos(a + 0.4), math.sin(a + 0.4), 0.3))
    m.tube((0, -1.2, 1.16), (0, 1.2, 1.16), 0.03, STUD, 6); m.tube((0, 0, 0.86), (0, 0, 1.16), 0.012, IRON, 4, caps=False); m.lathe([(0.0, 0.42), (0.17, 0.45), (0.25, 0.6), (0.24, 0.76), (0.28, 0.82), (0.2, 0.8)], (0, 0, 0), IRON, 10)
    KIT.light((x, y, z + 1.7), FLAME, 950, 14, SET, flicker=0.4)
    for i, (u, v, t) in enumerate(((20.8, 28.0, 0.05), (24.2, 29.6, 1.35))):  # planks on blocks to sit on
        p, m = solid(f"o.seat{i}", (u, v), (2.4, 0.4, 0.45), "woodFloor", t, set_=SET); m.box((-1.2, -0.18, 0.38), (1.2, 0.18, 0.45), PLY); [m.box((e - 0.12, -0.19, -0.1), (e + 0.12, 0.19, 0.38), "block#a9a49a@0.2", "z-") for e in (-0.8, 0.8)]
    KIT.place("Occupation: set `occupied`", "Cooking fire", (19.6, 27.6, level(19.6, 27.6)), "burns in the blue skip in the front yard; its light flickers")


def quarters():
    """Third floor: two rooms of beds, away from the windows to the street."""
    clothes = (WOOL, "canvas#6d2a30@0.4", "canvas#4f5a44@0.4", BLUECLOTH, "canvas#8a7a58@0.4")
    for i, (x, y, t) in enumerate([(-10.6 + 1.25 * i, -9.65, math.pi / 2) for i in range(5)] + [(-18.3, 7.4, math.pi / 2), (-17.05, 7.45, math.pi / 2), (-14.4, 7.4, math.pi / 2), (-13.1, 7.35, math.pi / 2)]): bed(i, 3, x, y, t + 0.06 * (roll("bed", i) - 0.5), clothes[i * 3 % 5])
    for x, y in ((-8.0, -11.6), (-15.7, 7.6)): p, m = solid(f"o.crate{x}", (x, y), (0.5, 0.5, 0.5), "woodFloor", 0.2, k=3, set_=SET); m.box((-0.25, -0.25, 0), (0.25, 0.25, 0.5), TIMBER, "z-"); lantern(m, (0, 0, 0.5)); KIT.light((x, y, Z[3] + 1.0), FLAME, 380, 10, SET)
    p, m = solid("o.washing", (-11.0, -12.9), (3.4, 0.05, 1.0), "woodPost", 0.03, "rail", 0.95, k=3, set_=SET, health=20); p.props["surface"] = "cloth"; m.beam((-1.7, 0, 1.98), (1.7, 0, 1.98), 0.012, 0.012, ROPE, caps=False)
    for u, w, h, c in ((-1.2, 0.7, 0.8, WOOL), (-0.35, 0.6, 0.55, "canvas#d8cfb8@0.3"), (0.35, 0.5, 0.95, "canvas#4f5a44@0.4"), (1.15, 0.8, 0.75, "canvas#d8cfb8@0.3")):
        for o in (1, -1): m.face([(u - w / 2, 0.012 * o, 1.98), (u + w / 2, 0.012 * o, 1.98), (u + w * 0.47, 0.03 * o, 1.98 - h), (u - w * 0.48, 0.02 * o, 1.98 - h * 0.96)], c, (0, o, 0))
    KIT.place("Occupation: set `occupied`", "Sleeping places, west room", (-8.0, -12.4, Z[3]), "five beds in a row"); KIT.place("Occupation: set `occupied`", "Sleeping places, east room", (-15.6, 3.0, Z[3]), "four beds under the windows")


def watch():
    """Top floor: a post at the west windows, over James Street, and one at the south-east corner over the street. The middle stays free."""
    k = 7
    sacks("o.sacks0", k, -10.4, -13.4, 0.0, 2.6); sacks("o.sacks1", k, -7.0, -13.0, math.pi / 2, 1.95, 3); sacks("o.sacks2", k, 23.6, 6.4, -0.5, 2.6); sacks("o.sacks3", k, 20.4, 6.6, 1.57, 1.95, 3)
    q = KIT.panel("o.spyglass", "rail", "woodPost", (-10.2, -14.8, Z[k] + 0.7), 0, 0, (0.5, 1.4, 0.5), k, supports=carriers(k, [(-10.2, -14.8)]), need=0.4, set=SET, health=60); m = q.mesh((-10.2, -14.8, Z[k]), True)
    for i in range(3): a = 0.4 + 2.1 * i; m.beam((0, 0, 1.32), (0.45 * math.cos(a), 0.45 * math.sin(a), 0), 0.035, 0.035, TIMBER, caps=False)
    m.tube((0.0, 0.35, 1.45), (0.0, -0.1, 1.42), 0.035, "paint#c9a24a@0.2", 8); m.tube((0.0, -0.1, 1.42), (0.0, -0.6, 1.39), 0.05, "canvas#3a2618@0.3", 8); m.tube((0.0, -0.6, 1.39), (0.0, -0.66, 1.387), 0.055, "paint#c9a24a@0.2", 8)
    p, m = solid("o.brazier", (-13.2, -13.2), (0.6, 0.6, 0.9), k=k, set_=SET); m.tube((0, 0, 0.05), (0, 0, 0.86), 0.29, "rust#6e4028@0.3", 11, caps=False); m.lathe([(0.27, 0.78), (0.15, 0.84), (0.0, 0.86)], (0, 0, 0), "charred#ff7a2a@0.2!0.7", 9); m.lathe([(0.27, 0.86), (0.27, 0.05)], (0, 0, 0), CHAR, 11); KIT.light((-13.2, -13.2, Z[k] + 1.4), FLAME, 700, 12, SET, flicker=0.3)
    p, m = solid("o.arrows", (22.0, 8.0), (1.2, 0.5, 0.55), "woodFloor", 0.0, k=k, set_=SET); m.box((-0.6, -0.25, 0), (0.6, 0.25, 0.5), TIMBER, "z- z+"); m.box((-0.56, -0.21, 0.3), (0.56, 0.21, 0.32), CHAR, "z- x- x+ y- y+"); [m.beam((-0.5 + 0.1 * i, -0.1 + 0.07 * (i % 4), 0.32), (-0.52 + 0.105 * i, -0.14 + 0.08 * (i % 4), 0.86), 0.02, 0.02, LUMBER) for i in range(11)]; lantern(m, (0.0, 0.33, 0.0)); KIT.light((21.6, 7.2, Z[k] + 1.0), FLAME, 380, 10, SET)
    KIT.place("Occupation: set `occupied`", "Watch post, west", (-9.0, -14.6, Z[k]), "spyglass at the window, over James Street and the hill"); KIT.place("Occupation: set `occupied`", "Watch post, south-east", (24.6, 7.6, Z[k]), "over the front yard and North Street")


def cloth(m, w, h, both, seed):
    """The king's cloth from its top middle at the origin, with a pale border and one point at the foot. Fewer folds than heraldry.banner, for the long view."""
    us = [-w / 2, -w / 2 + 0.12, -w / 6, w / 6, w / 2 - 0.12, w / 2]; foot = lambda u: h * (1 - 0.1 * abs(u) / (w / 2))
    at = lambda u, v, d=0.0: (u, 0.04 + (0.03 + 0.06 * v / h) * math.sin(u * 5.5 + seed + v * 0.6) + d, -v)
    for s in (1, -1):
        for i in range(5): m.grid([[at(u, foot(u) * j / 5, 0.004 * s) for u in us[i:i + 2]] for j in range(6)], heraldry.EDGE if i in (0, 4) else heraldry.FIELD, (0, s, 0))
        if s > 0 or both: heraldry.device(m, lambda u, v, d, s=s: at(-u * s, min(w * 0.62, h * 0.42) - v, (0.03 + d) * s), min(w * 0.9, h * 0.5))


def banners():
    """A long cloth on each green side wall of the slot, and a standard on the terrace. The slot itself stays open: from the street one must see who moves on its floors."""
    for i, (x, k, tall, side) in enumerate(((-3.28, 6, 7.0, -1), (3.28, 6, 7.0, 1))):
        y = 6.75; z = Z[k] + 2.6; p = KIT.panel(f"o.banner{i}", "rail", "railing", (x, y, z - tall / 2), side * math.pi / 2, 0, (2.3, tall, 0.05), k, set=SET, supports=("rn" if side < 0 else "rs") + f".{k}.0", need=0.1, surface="cloth", health=50); m = p.mesh((x, y, z)); m.tube((-1.25, 0.0, 0.03), (1.25, 0.0, 0.03), 0.025, TIMBER, 6); cloth(m, 2.3, tall, False, i)
    x, y, z = -7.4, 19.4, Z[3]; p = KIT.panel("o.standard", "column", "woodPost", (x, y, z + 2.6), 0, 0, (0.1, 5.2, 0.1), 3, supports=carriers(3, [(x, y)]), need=0.4, set=SET, health=90); m = p.mesh((x, y, z)); m.tube((0, 0, 0), (0, 0, 5.2), 0.045, TIMBER, 7); m.tube((-0.72, 0, 4.95), (0.72, 0, 4.95), 0.028, TIMBER, 6)
    m.lathe([(0.0, 5.2), (0.09, 5.32), (0.0, 5.52)], (0, 0, 0), "paint#c9a24a@0.2", 6); n = p.mesh((x, y + 0.02, z + 4.93)); cloth(n, 1.3, 2.3, True, 3)
    KIT.place("Occupation: set `occupied`", "Banners in the slot", (0.0, 6.6, Z[3]), "on its two side walls, floors 5 and 6; the opening is free"); KIT.place("Occupation: set `occupied`", "Standard", (-7.0, 17.8, Z[3]), "on the terrace, over North Street")


def everything(): stable(); breastworks(); fire(); quarters(); watch(); banners()
