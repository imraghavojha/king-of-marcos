"""The attic under its beams, the four towers, and what lies on the stairs on the way up.

The climb from the ground floor to the ridge is the last walk of the game. It gets quieter with every floor: at the foot of the east stair
lies everything a guard can put down, on the first landing two people's card game, on the second one person's book, at the attic door a pair
of shoes, on the catwalk a scarf, and after that nothing.
"""

import math

from inside import STEEL
from props import BRASS, CARD, DARKWOOD, GOLD, INK, IRON, LINEN, LUMBER, PAPER, RED, T3, WAX, WOOD, WOOLS, Pen, dice
from second import CLOTHNOTE, LOOSE
from shell import EAVE, F0, F1, F2, T, TX, TY, XC, YC

N, S, E, W = (0, -1), (0, 1), (-1, 0), (1, 0)
C, OAKEN, BRONZE = "court", "planks#5c3c24@0.35", "steel#8a6a3a@0.5"


def upstairs(kit, b, fronts): beams(kit, b); panes(kit, fronts); school(kit, b); works(b); king(kit, b); maps(b); turrets(kit, b); climb(kit, b)


def beams(kit, b):
    """Ties, braces and struts between the posts of 1903, and a row of short posts under the rafters on each side."""
    for x in (-9.9, -3.3, 3.3, 9.9):
        for y in (-4.6, 4.6):
            m = next(p for p in kit.panels if p.name == f"post{x}{'n' if y < 0 else 's'}").mesh((0, 0, 0), True); k = 1 if y > 0 else -1; bar = lambda a, c, w, h, up=(1, 0, 0): m.beam(a, c, w, h, OAKEN, up=up, caps=False)
            bar((x, y, 14.55), (x, 0, 14.55), 0.30, 0.22); bar((x, y - k * 0.1, 13.2), (x, y - k * 1.35, 14.45), 0.16, 0.14); bar((x, y + k * 0.1, 13.6), (x, y + k * 2.35, 15.75), 0.18, 0.16)
            for e in (-1, 1): bar((x + e * 0.1, y, 15.0), (x + e * 1.5, y, 16.75 + 0.15), 0.14, 0.14, (0, 1, 0))
    # Valley beams where the south wing meets the great roof, and boards along its gable: the sky showed through both joints.
    gable = next(p for p in kit.panels if p.name == "gableC.m"); g = gable.mesh(None, True)
    for k in (-1, 1):
        m = next(p for p in kit.panels if p.name == f"post{k * 3.3}s").mesh((0, 0, 0), True); m.beam((k * XC, 11.3, EAVE - 0.30), (0, 1.99, 21.38), 0.42, 0.22, OAKEN, caps=False)
        g.beam(gable.local((k * (XC - 0.12), YC - 0.62, EAVE - 0.1)), gable.local((0, YC - 0.62, 21.25)), 0.16, 0.62, OAKEN, up=(k * (1 if math.cos(gable.yaw) > 0 else -1), 0, 0.6), caps=False)
    for y in (-8.65, 8.65):
        for x in (-13.0, -8.25, -4.95, -1.65, 1.65, 4.95, 8.25, 13.0):
            if y > 0 and abs(x) < 5.5: continue
            top = EAVE + ((11.30 if y > 0 else 11.80) - 8.65) * 0.993 - 0.40; p = kit.panel(f"strut{x}{'n' if y < 0 else 's'}", "column", "woodPost", (x, y, (F2 + top) / 2), 0, 0, (0.16, top - F2, 0.16), 2); p.mesh((0, 0, 0), True).box((x - 0.08, y - 0.08, F2), (x + 0.08, y + 0.08, top), OAKEN, "z- z+")


def panes(kit, fronts):
    """The round windows, seen from inside. Outdoors they are dark, indoors they take the light of the sky."""
    for p in [q for q in kit.panels if q.name.endswith(".m") and (q.name.startswith("dormer") or q.name == "gableC.m")]:
        f = min(fronts.values(), key=lambda f: abs(math.sin(f.yaw - p.yaw)) + abs(math.cos(f.yaw - p.yaw) - 1) + abs((p.center[0] - f.a[0]) * -f.dir[1] + (p.center[1] - f.a[1]) * f.dir[0]))
        s = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; out = 0.02 if p.name == "gableC.m" else 0.05; m = f.mesh(p, True); y = out - 0.415; ring = lambda r, n=12: [(s + r * math.cos(T3 * i / n), 16.24 + r * math.sin(T3 * i / n)) for i in range(n)]
        m.upright(ring(0.42), y, "paint#dfe6ea@0!0.22", -1); o, i_ = ring(0.52), ring(0.40)
        for j in range(12): k = (j + 1) % 12; m.upright([o[j], o[k], i_[k], i_[j]], y - 0.02, "planks#6a452a@0.2", -1)
        for a, c in (((s - 0.4, 16.225), (s + 0.4, 16.255)), ((s - 0.015, 15.84), (s + 0.015, 16.64))): m.upright([(a[0], a[1]), (c[0], a[1]), (c[0], c[1]), (a[0], c[1])], y - 0.02, "planks#6a452a@0.2", -1)


def shaft(m, a, c, r, n, seed):
    """Dust in a beam of light from a window at a to the floor at c: specks, and the bright patch where it lands."""
    q = Pen(m, 0, 0, 0); d = dice(seed)
    for _ in range(n):
        t = 0.06 + 0.9 * next(d); g, h = next(d) * T3, r * math.sqrt(next(d)); p = [a[i] + (c[i] - a[i]) * t for i in range(3)]; p[0] += h * math.cos(g); p[2] += h * math.sin(g); s = 0.006 + 0.007 * next(d)
        q.both([(p[0] - s, p[1], p[2] - s), (p[0] + s, p[1] + s * 0.5, p[2]), (p[0], p[1], p[2] + s * 1.3)], "paint#fff0cf@0!0.35", (0, 1, 0))
    turn = math.atan2(c[1] - a[1], c[0] - a[0]); e = Pen(m, c[0], c[1], c[2], turn)
    for i, (k, tone) in enumerate(((1.35, "woodFloor#b08f63@0.3"), (1.0, "woodFloor#dcbd86@0.15!0.10"))): e.face([(1.7 * k * r * math.cos(T3 * j / 10), k * r * math.sin(T3 * j / 10), 0.006 + 0.004 * i) for j in range(10)], tone, (0, 0, 1))


def bell(q, r, tone=BRONZE):
    q.m.lathe([(r, 0.0), (0.86 * r, 0.22 * r), (0.62 * r, 0.75 * r), (0.55 * r, 1.25 * r), (0.30 * r, 1.45 * r), (0.0, 1.5 * r)], q.o, tone, 10); q.m.lathe([(0.82 * r, 0.3 * r), (0.97 * r, 0.0)], q.o, "steel#4f3e26@0.6", 10)


def school(kit, b):
    """What a school puts in its attic in a hundred and twenty years. Under sheets, along the north side."""
    z = F2
    for i, (x, y, w, d, h, hump, cloth) in enumerate(((13.4, -8.9, 1.9, 0.8, 1.25, 0.0, 0), (9.9, -7.6, 1.1, 1.1, 1.0, 0.35, 1), (5.0, -7.9, 2.3, 1.1, 0.8, 0.12, 0), (1.9, -9.0, 0.9, 0.6, 1.95, 0.05, 2), (-2.2, -8.2, 1.6, 0.9, 1.1, 0.25, 0), (-8.8, -8.0, 2.4, 0.9, 0.95, 0.0, 1), (-13.2, -7.5, 1.0, 2.0, 1.35, 0.1, 0), (13.4, 8.4, 1.7, 0.9, 1.05, 0.2, 2), (-10.1, 9.0, 1.5, 0.9, 1.5, 0.1, 1))):
        m = b.part(f"sheet{i}", x - w / 2, y - d / 2, x + w / 2, y + d / 2, z, z + h, 2, health=120); Pen(m, x, y, z).shroud(w, d, h, seed=i + 3, cloth=(LINEN, "canvas#bdb6a4@0.45", "canvas#d8d0bd@0.3")[cloth], hump=hump)
    m = b.part("oldstack", -6.2, -9.2, -5.1, -8.0, z, z + 1.5, 2)  # the desks of 1903, two and two, seat to seat
    for i in range(4):
        q = Pen(m, -5.92 + 0.55 * (i % 2), -8.6, z + 0.74 * (i // 2), 0.0 if i < 2 else math.pi); q.face([(-0.25, -0.05, 0.66), (0.25, -0.05, 0.66), (0.25, 0.38, 0.72), (-0.25, 0.38, 0.72)], "planks#6d4326@0.35", (0, 0, 1)); q.box(-0.25, -0.05, 0.56, 0.25, 0.38, 0.655, "planks#5a3720@0.35", "h+ h-"); q.box(-0.24, -0.5, 0.38, 0.24, -0.2, 0.42, "planks#6d4326@0.35", "")
        for k in (-0.21, 0.21): q.bar((k, 0.15, 0), (k, 0.15, 0.56), 0.02, 0.26, "steel#2c2f30@0.5", up=(0, 1, 0)); q.bar((k, -0.35, 0), (k, -0.35, 0.38), 0.02, 0.2, "steel#2c2f30@0.5", up=(0, 1, 0))
    # A blackboard on its easel. The last sum on it was never finished.
    q = b.pen(-0.4, -6.2, z, 0.35); [q.rod((k * 0.75, 0.1, 0), (k * 0.55, -0.12, 1.9), 0.025, WOOD, 4) for k in (-1, 1)]; q.rod((0, -0.75, 0), (0, -0.14, 1.85), 0.022, WOOD, 4); q.box(-0.8, -0.07, 0.8, 0.8, -0.03, 1.75, "paint#22282a@0.35", ""); g = q.at(0, -0.03)
    for i, t in enumerate(("122 YEARS", "6 DAYS", "=")): g.write(t, 0.1, 1.52 - i * 0.24, 0.15, "paint#c9cbc2@0.2", 0.004, fit=1.4)
    # Bells. The big one hangs from a tie with its rope made fast; the one it replaced stands cracked on the floor.
    m = next(p for p in kit.panels if p.name == "post3.3s").mesh((0, 0, 0), True); q = Pen(m, 3.3, 2.7, 13.55); bell(q, 0.42); q.box(-0.09, -0.3, 0.60, 0.09, 0.3, 0.90, OAKEN, ""); q.rod((0, 0, -0.10), (0, 0, 0.3), 0.03, IRON, 5); q.rod((0, 0, -0.12), (0.0, 1.72, -0.95), 0.012, "canvas#b7a071@0.4"); q.bar((0, 1.72, -1.05), (0, 1.72, -0.75), 0.05, 0.05, "canvas#b7a071@0.4", up=(1, 0, 0), caps=True)
    m = b.part("oldbell", 4.45, -2.95, 5.55, -1.85, z, z + 0.95, 2, build="woodDoor"); q = Pen(m, 5.0, -2.4, z); [q.box(-0.55, k * 0.4 - 0.06, 0, 0.55, k * 0.4 + 0.06, 0.12, LUMBER) for k in (-1, 1)]; bell(q.at(0, 0, 0.12), 0.52, "steel#6f6040@0.7"); q.shape([(-0.02, 0.13), (0.03, 0.13), (0.06, 0.40), (0.0, 0.62), (0.02, 0.38)][:4], "paint#15120e@0.1", 0.50)
    q = b.pen(11.4, -2.6, z + 1.1); [bell(q.at(-0.35 + i * 0.22, 0.05 * (i % 2)), 0.07 + 0.012 * i, BRASS) for i in range(4)]; [q.rod((-0.35 + i * 0.22, 0.05 * (i % 2), 0.10), (-0.35 + i * 0.22, 0.05 * (i % 2), 0.24), 0.014, DARKWOOD, 4) for i in range(4)]
    # The face of the old clock, leaning, at ten to eight.
    q = b.pen(-12.0, 9.9, z, math.pi - 0.2); a = lambda r, t, o: (r * math.cos(t), -0.35 * (0.62 + r * math.sin(t)) + o + 0.2, 0.62 + r * math.sin(t)); q.face([a(0.62, T3 * i / 16, 0) for i in range(16)], "paint#d8d2bf@0.35", (0, 1, 0.3)); [q.face([a(0.46, t - 0.035, 0.006), a(0.46, t + 0.035, 0.006), a(0.56, t + 0.03, 0.006), a(0.56, t - 0.03, 0.006)], INK, (0, 1, 0.3)) for t in [T3 * i / 12 for i in range(12)]]
    for t, l in ((math.pi / 2 + math.radians(125), 0.32), (math.pi / 2 + math.radians(60), 0.47)): q.face([a(0.0, 0, 0.01), a(l * 0.5, t - 0.07, 0.01), a(l, t, 0.01), a(l * 0.5, t + 0.07, 0.01)], INK, (0, 1, 0.3))
    for x, y, n, s in ((8.9, -9.9, 6, 3), (9.25, -9.85, 4, 4), (-3.9, -9.8, 7, 5)): b.pen(x, y, z).books(0, 0, 0, n, s)


def works(b):
    """What the students left on the screens of the studios: a river, a chair, a face, a black square."""
    for i, x in enumerate((-11.6, -6.6, 0.0, 6.6, 11.6)):
        for s in (-1, 1):
            if (i, s) == (2, 1): continue
            for side in (-1, 1):
                if s > 0 and (i, side) in ((1, 1), (3, -1)): continue  # the king's maps hang there
                for k, y in enumerate((4.6, 6.0, 7.3)):
                    n = (i * 7 + (s + 1) * 5 + side * 3 + k * 4) % 9
                    if n > 5: continue
                    p = b.wall(x + side * 0.062, s * y, F2, (side, 0)); w, h = 0.7 + 0.1 * (n % 3), 0.6 + 0.15 * (k % 2); u, v = 0.0, 1.05
                    if n == 0: p.river(u, v, w, h, 7 + i, WOOD)
                    elif n == 1: p.pin(-0.35, v, 0.35, v + 0.9, "canvas#d8d2c2@0.1"); [p.shape(q, "paint#3a332c@0.1", 0.01) for q in ([(-0.15, 1.4), (0.13, 1.4), (0.15, 1.45), (-0.13, 1.45)], [(-0.15, 1.12), (-0.12, 1.12), (-0.12, 1.4), (-0.15, 1.4)], [(0.10, 1.12), (0.13, 1.12), (0.13, 1.4), (0.10, 1.4)], [(0.12, 1.45), (0.15, 1.45), (0.18, 1.85), (0.15, 1.85)])]
                    elif n == 2: p.pin(-0.3, v, 0.3, v + 0.8, "canvas#4a3a30@0.1"); p.shape([(-0.15, 1.35), (-0.08, 1.22), (0.08, 1.22), (0.15, 1.35), (0.13, 1.62), (0, 1.72), (-0.13, 1.62)], "canvas#c79a78@0.1", 0.01); p.shape([(-0.16, 1.5), (0.16, 1.5), (0.12, 1.72), (-0.06, 1.77)], "canvas#241c18@0.1", 0.012); p.shape([(-0.2, 1.06), (0.2, 1.06), (0.09, 1.24), (-0.09, 1.24)], "canvas#7a3a34@0.1", 0.009)
                    elif n == 3: p.pin(-0.42, v, 0.42, v + 0.84, "canvas#e2dccb@0.1"); p.pin(-0.33, v + 0.09, 0.33, v + 0.75, "canvas#1c1c20@0.1", 0.009)
                    elif n == 4: p.pin(-0.45, v, 0.45, v + 0.6, "canvas#cfa24c@0.1"); p.shape([(-0.45, v), (0.45, v), (0.45, v + 0.22), (0.1, v + 0.32), (-0.45, v + 0.18)], "canvas#a34a35@0.1", 0.009); p.pin(0.08, v + 0.3, 0.13, v + 0.5, "canvas#33261c@0.1", 0.011)
                    else: p.pin(-0.21, v, 0.21, v + 0.3, PAPER); p.pin(-0.21, v + 0.36, 0.21, v + 0.66, PAPER, 0.006, 0.04); p.pin(-0.1, v + 0.1, 0.12, v + 0.2, "paint#8a867c@0.1", 0.009)


def king(kit, b):
    """Where he sleeps: the south wing, under the pair of windows. A school's infirmary bed, made with corners."""
    z = F2; m = b.part("court.bed", -2.45, 11.75, -1.5, 13.75, z, z + 0.58, 2, C); q = Pen(m, -1.975, 12.75, z, math.pi)
    for v, h in ((-0.97, 1.05), (0.97, 0.75)):
        q.rod((-0.45, v, 0), (-0.45, v, h), 0.022, "paint#cfccc0@0.4", 5); q.rod((0.45, v, 0), (0.45, v, h), 0.022, "paint#cfccc0@0.4", 5); [q.bar((-0.45, v, k), (0.45, v, k), 0.03, 0.03, "paint#cfccc0@0.4") for k in (h - 0.02, 0.34)]; [q.rod((-0.3 + 0.15 * i, v, 0.34), (-0.3 + 0.15 * i, v, h - 0.03), 0.008, "paint#cfccc0@0.4") for i in range(5)]
    q.box(-0.44, -0.95, 0.30, 0.44, 0.95, 0.47, "canvas#d9d3c3@0.25", ""); q.box(-0.47, -0.42, 0.28, 0.47, 0.96, 0.50, "canvas#5a6b7a@0.3"); q.box(-0.46, -0.55, 0.47, 0.46, -0.38, 0.515, "canvas#e6e1d4@0.15"); q.box(-0.3, -0.9, 0.47, 0.3, -0.6, 0.57, "canvas#e6e1d4@0.15")
    for i in range(12): q.flat(-0.44 + (i % 4) * 0.22, 0.35 + i // 4 * 0.19, -0.23 + (i % 4) * 0.22, 0.53 + i // 4 * 0.19, 0.504, WOOLS[(i * 5 + i // 4) % 6])  # somebody's grandmother made the quilt
    q.boots(-0.75, 0.2, 0, 1.45, "canvas#6d5238@0.4")
    m = b.rug("court.bedside", -1.35, 11.9, -0.2, 13.5, z, 2, material="carpet#7a6248@0.5"); t = b.crate("court.bedbox", -3.15, 13.05, -2.6, 13.6, z, 0.5, 2, C)
    t.candle(0.12, 0.1, 0, 0, lit=False, tall=0.015); t.cyl(-0.1, 0.12, 0, 0.11, 0.032, "paint#c3d0d2@0.05", 6); t.openbook(-0.03, -0.12, 0, 0.2, 0.12); t.cyl(0.17, -0.12, 0, 0.09, 0.045, "steel#8f8f8c@0.2", 7)
    # On the gable: a drawing, at the height where one sees it lying down. It is not in the set: when the bed is gone it is still there.
    w = b.wall(-1.95, YC - T, z, N); w.pin(-0.25, 0.86, 0.25, 1.22, "paint#f1eee4@0.05", 0.012, 0.03); v = 0.018
    w.pin(-0.24, 0.875, 0.24, 0.93, "paint#5f9a4a@0.05", v, 0.03); w.pin(-0.17, 0.93, 0.05, 1.03, "paint#c4523e@0.05", v); [w.shape([(a - 0.035, 1.03), (a + 0.035, 1.03), (a, 1.12)], "paint#c4523e@0.05", v) for a in (-0.15, 0.03)]; w.pin(-0.075, 0.93, -0.045, 0.98, "paint#3a2a1e@0.05", v + 0.003)
    w.shape([(0.19 + 0.04 * math.cos(T3 * i / 8), 1.17 + 0.03 * math.sin(T3 * i / 8)) for i in range(8)], "paint#f0b92e@0.05", v)
    for a, tone, tall in ((0.12, "paint#3f62a8@0.05", 0.085), (0.18, "paint#c4523e@0.05", 0.05)): w.shape([(a - 0.02, 0.915), (a + 0.02, 0.915), (a, 0.915 + tall)], tone, v + 0.003); w.shape([(a + 0.014 * math.cos(T3 * i / 6), 0.922 + tall + 0.014 * math.sin(T3 * i / 6)) for i in range(6)], "paint#e8b48e@0.05", v + 0.004)
    w.shape([(0.104, 1.015), (0.136, 1.015), (0.14, 1.04), (0.128, 1.026), (0.12, 1.042)], "paint#f0b92e@0.05", v + 0.006); w.shape([(0.104, 1.015), (0.12, 1.026), (0.1, 1.04)], "paint#f0b92e@0.05", v + 0.006); w.write("YOU AND ME", -0.05, 1.145, 0.032, "paint#3f62a8@0.05", v, fit=0.34)
    q = b.pen(3.6, 13.2, z, 2.6, m); q.rod((0, 0, 0), (0, 0, 1.7), 0.022, DARKWOOD, 4); [q.rod((0, 0, 0.16), (0.24 * math.cos(k * 2.1), 0.24 * math.sin(k * 2.1), 0), 0.016, DARKWOOD) for k in range(3)]; q.at(0, 0.02).coat(0, 1.66, 5, 1.1, 0.5, material="canvas#6f1a24@0.3"); q.box(0.3, -0.2, 0, 0.65, 0.05, 0.42, WOOLS[2])  # the king's coat; a student's rucksack, packed
    t = b.trestle("court.kingdesk", 1.7, 11.2, 3.3, 11.95, z, 2, C); t.openbook(0.1, 0.02, 0, 0.05, 0.2); t.bar((0.38, 0.0, 0.006), (0.5, 0.1, 0.006), 0.01, 0.01, INK); t.sheets(-0.5, 0, 0, 4, 9, 0.1); t.candle(0.65, 0.2, 0, 2, lit=False, tall=0.05); t.mug(-0.7, 0.2, 0, 3); t.write("I WILL GIVE IT BACK", 0.1, -0.24, 0.03, INK, 0.006, flat=True); Pen(m, 2.5, 12.45, z).stool(0, 0)
    # The rug that hides three loose boards. Half of it lies on them and goes with them.
    x0, y0, x1, y1 = LOOSE; loose = next(p for p in kit.panels if p.name == "loose.boards").mesh((0, 0, 0), True)
    for a, c, g in ((x0, x0 + 0.62, loose), (x0 - 0.95, x0, b.on(x0 - 0.5, 6.2, z))):
        for s0, s1, tone, h in ((y0 + 0.05, y1 - 0.02, "carpet#6b2a2c@0.45", 0.010), (y0 + 0.17, y0 + 0.25, "carpet#b59a5a@0.4", 0.013), (y1 - 0.22, y1 - 0.14, "carpet#b59a5a@0.4", 0.013)): g.face([(a, s0, z + h), (c, s0, z + h), (c, s1, z + h), (a, s1, z + h)], tone, (0, 0, 1))
    # Morning, through the round window and the pair under it.
    ym = 14.1; shaft(m, (0.0, ym, 16.24), (3.9, 7.2, z), 0.42, 46, 3); shaft(m, (0.55, ym, 13.6), (2.0, 11.0 - 0.4, z), 0.40, 14, 5)
    kit.light((1.9, 10.6, 14.2), "#ffe0a8", 520, 9, C); kit.light((-0.6, 13.0, 13.2), "#ffe8c4", 160, 4, C)


def maps(b):
    """His maps of the campus. The streets are right. The names are his."""
    m = b.rug("court.maps", 4.6, 4.4, 6.2, 7.2, F2, 2, border="carpet#b59a5a@0.4")
    w = b.wall(6.538, 5.85, F2, E, m); w.pin(-1.75, 0.55, 1.75, 2.22, "canvas#d6c79c@0.3", 0.006); w.pin(-1.7, 0.6, 1.7, 2.17, "canvas#dfd2ab@0.2", 0.008); v = 0.012
    for a, c, d, e in ((-1.7, 1.02, 1.7, 1.06), (-0.62, 0.6, -0.57, 2.17), (0.72, 1.06, 0.77, 2.17), (-0.57, 1.62, 0.72, 1.66)): w.pin(a, c, d, e, "canvas#b59a68@0.2", v)
    pts = [(1.45, 2.17), (1.3, 1.8), (1.42, 1.4), (1.22, 1.0), (1.32, 0.6)]; [w.shape([(a - 0.07, h), (a + 0.07, h), (c + 0.07, k), (c - 0.07, k)], "canvas#6f8f9a@0.2", v + 0.002) for (a, h), (c, k) in zip(pts, pts[1:])]
    for i, (u, h, a, c, name) in enumerate(((-1.18, 1.72, 0.36, 0.22, "MY HOUSE"), (0.08, 1.86, 0.34, 0.16, "PAPER TOWER"), (0.1, 1.25, 0.5, 0.2, "THE LONG FIELD"), (-1.15, 1.28, 0.30, 0.16, "ENGINEERS - ASK NICELY"), (-1.2, 0.74, 0.42, 0.14, "NORTH MARCH"), (0.05, 0.74, 0.36, 0.14, "PIE"), (1.02, 1.24, 0.2, 0.2, "DUCKS"), (1.05, 0.72, 0.22, 0.14, "THE SEA"))):
        w.pin(u - a / 2, h, u + a / 2, h + c, ("canvas#a5543f@0.2", "canvas#8f8262@0.2", "canvas#8a9a62@0.2")[(i * 2) % 3 if i else 0], v + 0.003); w.write(name, u, h - 0.105, 0.075, RED, v + 0.004, fit=1.0 if i < 6 else 0.62)
    [w.shape([(-1.18 + k * 0.15 - 0.035, 1.94), (-1.18 + k * 0.15 + 0.035, 1.94), (-1.18 + k * 0.15, 2.05)], "canvas#a5543f@0.2", v + 0.003) for k in (-1, 1)]
    w = b.wall(-6.538, 5.85, F2, W, m); w.pin(-1.1, 0.75, 1.1, 2.2, "canvas#d6c79c@0.3", 0.006, 0.012); w.sun(-0.72, 1.85, 0.34, 0.012)
    for i, (t, high) in enumerate((("THE KINGDOM", 0.13), ("RIVER - GOOD", 0.08), ("HILL - OURS", 0.08), ("TOWN - POLITE", 0.08), ("TOMORROW - ?", 0.08))): w.write(t, 0.95 if i else 0.3, 1.92 - i * 0.23, high, INK if i < 4 else RED, 0.012, centre=not i, fit=1.4)


def turrets(kit, b):
    """The four towers. Each has a use, a floor to stand on at 18.58 and a hatch to the roof."""
    top = F2 + 7.38; at = lambda sx, sy, u, v: (sx * (TX + u), sy * (TY + v))
    m = b.rug("court.tower.sw", *box(at(1, 1, 0.9, 1.15), at(1, 1, 2.0, 2.1)), top, 4, border="carpet#b59a5a@0.4"); q = Pen(m, *at(1, 1, 1.5, 1.6), top); [q.rod((0.35 * math.cos(k * 2.1), 0.35 * math.sin(k * 2.1), 0.02), (0, 0, 1.15), 0.018, DARKWOOD) for k in range(3)]; q.rod((-0.3, -0.1, 1.12), (0.35, 0.1, 1.24), 0.045, BRASS, 7, 0.055); q.stool(-0.75, 0.1, 0.022, 0.42); q.mug(-0.75, 0.1, 0.44, 1)  # the king's own: a telescope toward the town
    m = b.rug("court.tower.nw", *box(at(1, -1, 0.9, 1.15), at(1, -1, 2.0, 2.1)), top, 4); q = Pen(m, *at(1, -1, 1.5, 1.6), top)
    for k in (0, 1):  # the archers': tennis balls by the pail
        q.cyl(-0.3 + 0.55 * k, 0.1 * k, 0.02, 0.32, 0.15, "paint#8f9496@0.3", 8, 0.18, top="paint#3f4245@0.2"); [q.cyl(-0.3 + 0.55 * k + 0.09 * math.cos(i * 1.6), 0.1 * k + 0.09 * math.sin(i * 1.6), 0.30, 0.37, 0.035, "paint#c9d23e@0.2", 5, 0.02) for i in range(4)]
    q.stick((0.7, 0.3, 0.03), (0.75, -0.2, 1.1), WOOLS[2])
    m = b.rug("court.tower.se", *box(at(-1, 1, 0.9, 1.15), at(-1, 1, 2.0, 2.1)), top, 4); q = Pen(m, *at(-1, 1, 1.5, 1.6), top)  # signals: two flags and a shaving mirror for the sun
    for k in (-1, 1): q.rod((k * 0.2, 0.2, 0.03), (k * 0.45, -0.1, 1.3), 0.014, LUMBER, 4); q.both([(k * 0.36, 0.0, 0.88), (k * 0.45, -0.1, 1.28), (k * 0.92, -0.1, 1.15), (k * 0.83, 0.0, 0.76)], (RED, "canvas#e4dcc4@0.2")[k > 0], (0, 1, 0))
    q.rod((0, -0.35, 0.02), (0, -0.35, 0.95), 0.016, STEEL, 4); q.both([(0.13 * math.cos(T3 * i / 10), -0.33, 1.08 + 0.13 * math.sin(T3 * i / 10)) for i in range(10)], "paint#dfe8ec@0", (0, 1, 0))
    q = b.pen(*at(-1, -1, 1.5, 1.6), top); q.roll(0, 0, 0, 0.35, 0.16, 5); q.bar((-1.2, -0.7, 1.95), (0.9, -0.7, 1.95), 0.10, 0.14, LUMBER, caps=True); q.cyl(-0.3, -0.7, 1.70, 1.80, 0.10, IRON, 8); q.rod((-0.3, -0.7, 1.75), (-0.05, -0.1, 0.12), 0.012, "canvas#b7a071@0.4")  # the contractor's hoist
    # The rooms under them.
    z = F2; w = Pen(b.on(*at(1, -1, 3.8, 0.0), z), *at(1, -1, 3.9, -2.2), z, math.pi / 2)  # a target painted on a mattress
    w.box(-0.6, -0.1, 0, 0.6, 0.08, 1.2, LINEN); [w.shape([(r * math.cos(T3 * i / 12), 0.62 + r * math.sin(T3 * i / 12)) for i in range(12)], t, 0.085 + 0.003 * j) for j, (r, t) in enumerate(((0.45, RED), (0.3, "canvas#e4dcc4@0.2"), (0.15, RED)))]
    q = b.pen(*at(-1, -1, 3.0, 0.9), z); [q.sack(0.0 + 0.38 * (i % 2), 0.34 * (i // 2), 0, "canvas#b9b4a6@0.6", turn=i) for i in range(4)]; q = b.pen(*at(-1, 1, 2.6, 0.6), z); [q.roll(0, 0.26 * i, 0, 1.1, 0.12, i + 1) for i in range(3)]


def box(a, c): return min(a[0], c[0]), min(a[1], c[1]), max(a[0], c[0]), max(a[1], c[1])


def climb(kit, b):
    """The stairs. Read from the bottom."""
    # Ground floor, foot of the east stair: the king's own guard, forty people. They put everything down here and went home.
    z = F0; m = b.rug("court.climb0", -16.9, -1.2, -15.5, 1.2, z, 0, material="carpet#6b2a2c@0.4", border="carpet#b59a5a@0.4"); q = Pen(m, -16.35, 2.6, z); r = dice(4)
    for i in range(7): a = next(r) * 1.2 - 0.6; q.stick((-0.6 + 0.2 * i, 0.5 * math.sin(a) - 0.3, 0.03 + 0.016 * i), (-0.5 + 0.2 * i + 0.4 * math.sin(a), 0.7, 0.03 + 0.016 * i), (WOOLS + ("paint#d9d4c8@0.2",))[i % 7])
    q = Pen(m, -16.3, -2.7, z)  # shields: lids of bins, with the sun on them
    for i, (u, v) in enumerate(((0.0, 0.0), (0.35, 0.25), (-0.4, 0.2), (0.05, 0.45))): q.cyl(u, v, 0.012 * i, 0.03 + 0.012 * i, 0.30, "steel#8f8f8c@0.35", 10, 0.27, top=("canvas#6f1a24@0.25", "steel#9a9c9e@0.3")[i % 2]); q.disc(u, v, 0.034 + 0.012 * i, 0.09, GOLD, 8)
    for i in range(5): Pen(m, -17.2 + 0.02 * i, -2.0 - 0.42 * i, z).boots(0, 0, 0, 1.4 + 0.2 * (i % 3), ("canvas#3b2a20@0.4", "canvas#5a5348@0.4", "canvas#2c2e33@0.4")[i % 3])
    b.wall(-14.93, 2.6, z, E, m).note(0, 1.3, ("LEAVE IT HERE", "GO UP LIGHT"), 0.62, 0.4, CLOTHNOTE, 0.02, RED, 0.10); q = Pen(m, -15.2, 3.7, z); q.box(-0.2, -0.3, 0, 0.2, 0.3, 0.35, CARD); [q.cyl(-0.05 + 0.05 * i, -0.1 + 0.09 * i, 0.35, 0.40, 0.08, (RED, WOOLS[1], WOOLS[3])[i], 6, 0.05) for i in range(3)]
    # First landing: two of them, and a game that one was winning.
    z = 3.33; m = b.rug("court.climb1", -23.95, 1.7, -23.0, 2.7, z, 1, material="carpet#5a5348@0.5"); t = b.crate("court.cards", -23.95, 1.95, -23.45, 2.45, z + 0.022, 0.46, 1, C, mark="APPLES"); q = Pen(m, -23.7, 2.2, z + 0.022); q.stool(0, -0.62, 0, 0.42); q.stool(0.02, 0.65, 0, 0.42, 0.3)
    for k in (-1, 1): [t.flat(-0.12 + 0.055 * i, k * 0.17 - 0.035, -0.075 + 0.055 * i, k * 0.17 + 0.035, 0.004 + 0.001 * i, PAPER if k > 0 else "paint#8a2a2a@0.1", 0.1 * (i - 2)) for i in range(4)]
    t.flat(-0.03, -0.04, 0.03, 0.04, 0.008, PAPER, 0.3); t.mug(0.18, -0.15, 0, 1); t.mug(-0.18, 0.14, 0, 3); [t.rod((0.12 + 0.02 * i, -0.02, 0.006), (0.125 + 0.02 * i, 0.04, 0.006), 0.004, LUMBER) for i in range(4)]; q.stick((-0.32, 1.35, 0), (-0.40, 1.3, 1.25), WOOLS[0]); q.stick((-0.32, 1.55, 0), (-0.40, 1.5, 1.2), WOOLS[4])
    # Second floor: the basket of telephones. Each has a name tag.
    z = F1; t = b.trestle("court.phones", -15.6, 2.1, -15.0, 3.6, z, 1, C, 0.74); t.box(-0.3, -0.2, 0, 0.3, 0.2, 0.12, "canvas#a98a5f@0.4", top="canvas#5a4a34@0.4"); r = dice(33)
    for i in range(7): w = t.at(-0.2 + 0.4 * next(r), -0.1 + 0.2 * next(r), 0.12 + 0.01 * i, next(r) * 3); w.box(-0.035, -0.07, 0, 0.035, 0.07, 0.009, (INK, "paint#3d5468@0.1", "paint#d8d2c4@0.1")[i % 3]); w.flat(0.035, -0.02, 0.075, 0.02, 0.006, PAPER)
    m = b.rug("court.climb2", -16.4, 1.75, -15.7, 2.6, z, 1, material="carpet#5a5348@0.5"); b.wall(-14.93, 2.85, z, E, m).note(0, 1.3, ("TAKE YOURS", "CALL HOME"), 0.5, 0.34, CLOTHNOTE, -0.02, INK, 0.09)
    # Second landing: one person, a book, and the window.
    z = 8.76; m = b.rug("court.climb3", -23.9, 1.75, -23.1, 2.75, z, 2, material="carpet#51606a@0.5"); b.chair(-23.35, 2.25, z + 0.022, 2.1, "planks#6d4a2e@0.3", m=m); q = Pen(m, -23.35, 2.25, z + 0.022, 2.1); q.box(-0.2, -0.18, 0.45, 0.2, 0.2, 0.50, WOOLS[1]); q.face([(-0.2, -0.19, 0.5), (0.12, -0.19, 0.5), (0.16, -0.30, 0.04), (-0.24, -0.28, 0.10)], WOOLS[1], (0, -1, 0.2)); q.at(0.55, 0.1).openbook(0, 0, 0, 0.4, 0.13, ink=False); q.mug(0.5, -0.25, 0, 4)
    # The attic door: a pair of shoes, set straight.
    z = F2; m = b.rug("court.climb4", -17.9, -2.55, -17.3, -2.1, z, 2, material="carpet#4a4a44@0.5"); Pen(m, -17.6, -2.32, z + 0.022).boots(0, 0, 0, 0.0, "canvas#6d5238@0.35")
    # The catwalk: a scarf, tied where a hand would hold on.
    rail = next(p for p in kit.panels if p.name == "cat.r11"); m = kit.panel("court.scarf", "rail", "railing", (-4.4, 0.92, 18.25), 0.0, 0.0, (0.3, 0.7, 0.06), 3, set=C, supports=rail.name, surface="cloth", health=30).mesh((0, 0, 0), True); q = Pen(m, -4.4, 0.92, 18.5); q.box(-0.07, -0.05, 0.0, 0.07, 0.05, 0.10, WOOLS[1], "")
    for k in (-1, 1): q.both([(k * 0.02 - 0.05, -0.055, 0.02), (k * 0.02 + 0.05, -0.055, 0.02), (k * 0.07 + 0.05, -0.09, -0.52 - 0.06 * k), (k * 0.07 - 0.05, -0.08, -0.52 - 0.06 * k)], WOOLS[1], (0, -1, 0))
    # The other ways up. West landing, over the door: the night watch. South-west landing: a plate and a candle for whoever came late.
    z = 3.35; m = b.rug("court.watch", 22.95, -3.0, 24.0, -1.9, z, 1, material="carpet#51606a@0.5"); q = Pen(m, 23.5, -2.45, z + 0.022); q.stool(0, 0, 0, 0.45); q.roll(0, -0.62, 0, 0.6, 0.11, 3, 0.2); q.cyl(0.02, 0.02, 0.45, 0.53, 0.09, WOOLS[2], 7, 0.05); q.mug(-0.3, 0.3, 0, 0)
    z = 8.41; m = b.rug("court.late", 17.1, 6.35, 17.6, 6.85, z, 2, material="carpet#5a5348@0.5"); q = Pen(m, 17.35, 6.6, z + 0.022); q.bowl(0, 0, 0); q.candle(0.14, 0.12, 0, 2, lit=False, tall=0.02)
    # What light falls in: less on each landing, and cooler, until the roof opens.
    for p, tone, cd, rad in (((-23.2, 0, 5.6), "#ffdca4", 420, 7), ((-23.2, 0, 10.6), "#ffe6bf", 300, 6.5), ((-17.4, -1.8, 13.2), "#eef0e6", 170, 5.5), ((-6.0, 0, 18.9), "#e4ecf2", 130, 6), ((23.0, 0, 5.7), "#d5e2ec", 260, 6)): kit.light(p, tone, cd, rad, C)
