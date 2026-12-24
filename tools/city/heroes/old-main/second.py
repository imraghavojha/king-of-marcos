"""The second floor: the great room where the king holds court, and the rooms of people who write, teach and wait.

As on the ground floor: what hangs on "court" came with the king. Room 201 and the corridor stay as they were, because the last class of the
year is held there and the film looks down that corridor.
"""

import math

from inside import DARK, STEEL
from props import BRASS, CARD, DARKWOOD, GOLD, INK, IRON, LINEN, LUMBER, PAPER, RED, T3, WAX, WOOD, WOOLS, Pen, dice
from shell import F1, F2

N, S, E, W = (0, -1), (0, 1), (-1, 0), (1, 0)
C, CEIL = "court", F2 - 0.35
LOOSE = (-4.75, 5.45, -3.35, 7.25)
X0W = 24.2
CLOTHNOTE = "canvas#cdbb95@0.2"


def second(kit, b): loose(kit, b); great(kit, b); gallery(kit, b); corridor(b); room201(b); petitioners(b); scribes(b); tailors(b); council(b); reading(b); drafting(b); assistants(b); deans(b); guards(b); westhall(b)


def loose(kit, b):
    """Three short boards laid over a hole in the attic floor. Shot from either side they go, and the hole stays."""
    x0, y0, x1, y1 = LOOSE; p = kit.slab("loose.boards", *LOOSE, F2, 0.06, "woodFloor", 2, None, "planks#6a5138@0.5", health=60); b.floors.append((*LOOSE, F2, p)); m = p.mesh((0, 0, 0), True)
    for i in range(5):
        a, c = y0 + (y1 - y0) * i / 5 + 0.012, y0 + (y1 - y0) * (i + 1) / 5 - 0.012; m.face([(x0, a, F2), (x1, a, F2), (x1, c, F2), (x0, c, F2)], ("planks#7a5f42@0.5", "planks#8a6e4c@0.5", "planks#6f5539@0.5")[i % 3], (0, 0, 1))
        m.face([(x0, a, F2 - 0.06), (x1, a, F2 - 0.06), (x1, c, F2 - 0.06), (x0, c, F2 - 0.06)], ("planks#6a5138@0.5", "planks#5c452f@0.5")[i % 2], (0, 0, -1))


def great(kit, b):
    """Room 212, the great lecture room. The dean's chair has become a throne and the lacrosse sticks behind it a sun."""
    z = F1
    for i, (x, y) in enumerate(((1.95, 4.1), (-1.95, 4.1), (1.95, 10.4), (-1.95, 10.4))): b.iron(f"great.iron{i}", x, y, z, CEIL - 0.34, 1)
    for y in (4.1, 7.75, 10.4, 13.2):  # dark beams between the walls
        m = b.above(0, y, z); q = Pen(m, 0, y, CEIL); q.face([(-4.9, -0.16, -0.34), (4.9, -0.16, -0.34), (4.9, 0.16, -0.34), (-4.9, 0.16, -0.34)], "planks#4a2f1e@0.2", (0, 0, -1)); [q.face([(-4.9, k * 0.16, -0.34), (4.9, k * 0.16, -0.34), (4.9, k * 0.16, 0), (-4.9, k * 0.16, 0)], "planks#4a2f1e@0.2", (0, k, 0)) for k in (-1, 1)]
    for k in (-1, 1):  # dark boarding between the doors
        b.wainscot(*(((4.90, 1.4), (4.90, 9.0)) if k > 0 else ((-4.90, 9.0), (-4.90, 1.4))), z)
    b.wainscot((-2.6, 1.38), (2.6, 1.38), z, 0.88)
    for i, x in enumerate((4.35, 3.75)): b.stacked(x, 13.9, z, 6, 0.0)
    for i, x in enumerate((-4.35, -3.75)): b.stacked(x, 13.9, z, 5 + i, 0.0)
    # The projector screen on the north wall, pulled down and forgotten; the king's cloth over it.
    w = b.wall(0, 1.38, z, S); w.box(-1.75, 0.10, 4.55, 1.75, 0.22, 4.70, "paint#d9d6cc@0.1", ""); w.pin(-1.6, 2.35, 1.6, 4.56, "paint#f1efe8@0.05", 0.15)
    # The dais. Two pallets, and boards.
    m = kit.slab("court.dais", -1.7, 12.1, 1.7, 14.0, z + 0.2, 0.2, "woodFloor", 1, "planks#6a4a30@0.3", None, edge=LUMBER, set=C, health=500).box_mesh(True)
    q = Pen(m, 0, 13.05, z + 0.2, math.pi)  # looks north, up the room; v grows away from the windows
    kit.panels[-1].props["surface"] = "wood"; throne(b, z + 0.2)
    q.at(0.95, 0.1).stool(0, 0, 0, 0.5); q.candle(0.95, 0.1, 0.5, 1); q.books(0.95, -0.05, 0.5, 1, 4)
    # The carpet of gowns, from the doors to the dais: forty years of doctors.
    m = b.rug("court.gowns", -0.95, 4.7, 0.95, 12.1, z, 1, material="canvas#17171b@0.4", health=900); r = dice(21); HOODS = ("canvas#2f4f7a@0.2", "canvas#c99a33@0.2", "canvas#e4dfd2@0.2", "canvas#7a2331@0.2", "canvas#3f6b4a@0.2", "canvas#6a4a80@0.2", "canvas#c56a2c@0.2")
    for i in range(9):
        q = Pen(m, (next(r) - 0.5) * 0.35, 5.35 + i * 0.76, z + 0.024 + 0.002 * (i % 3), (next(r) - 0.5) * 0.5 + (math.pi if i % 4 == 3 else 0)); g = ("canvas#1d1d23@0.35", "canvas#26262c@0.4", "canvas#141418@0.35", "canvas#33201f@0.35")[int(next(r) * 3.99)]
        f = lambda pts, tone, h: q.face([(a, c, h) for a, c in pts], tone, (0, 0, 1)); f([(-0.2, 0.62), (0.2, 0.62), (0.52, -0.62), (0.0, -0.70), (-0.52, -0.62)], g, 0.0)
        for k in (-1, 1): f([(k * 0.2, 0.62), (k * 0.95, 0.30 + 0.2 * next(r)), (k * 0.88, -0.05), (k * 0.27, 0.25)], g, 0.0005)
        f([(-0.20, 0.62), (-0.09, 0.62), (0.0, 0.18), (0.09, 0.62), (0.20, 0.62), (0.0, -0.06)][:3] + [(0.0, -0.06)], HOODS[i % 7], 0.001); f([(0.20, 0.62), (0.09, 0.62), (0.0, 0.18), (0.0, -0.06)], HOODS[i % 7], 0.001)
        if i % 2: [f([(k * 0.55, 0.36 - j * 0.09), (k * 0.86, 0.26 - j * 0.09), (k * 0.86, 0.22 - j * 0.09), (k * 0.55, 0.32 - j * 0.09)], HOODS[i % 7], 0.0015) for k in (-1, 1) for j in range(2)]
    w = b.wall(0, 1.38, z, S, m); w.banner(2.7, 3.0, 0, 4.62, 0.27, rows=6)
    for k in (-1, 1):
        w = b.wall(k * 4.9, 5.3 if k > 0 else 3.2, z, (-k, 0), m); w.banner(1.3, 2.9, 0, 4.6, seed=k)
    b.wall(4.9, 7.6, z, E, m).banner(1.3, 2.9, 0, 4.6, seed=4)
    # Two long tables. Nobody has cleared them: the drums came in the middle of breakfast.
    for k, x in ((1, 2.95), (-1, -2.65)):
        t = b.trestle(f"court.table{k}", x - 0.4, 4.75, x + 0.4, 9.15, z, 1, C, 0.76, cloth=None); r = dice(8 + k); t.box(-2.2, -0.2, -0.0, 2.2, 0.2, 0.006, "canvas#7a2630@0.35", "h- u- u+ v- v+")
        for i in range(5): t.candle(-1.75 + i * 0.86, 0.04 * (i % 3 - 1), 0.006, i + k, lit=i % 2 == (k > 0), tall=0.03 + 0.09 * next(r))
        for i in range(7):
            u, v = -1.95 + i * 0.6 + 0.1 * next(r), (-0.27, 0.27)[i % 2]; j = int(next(r) * 4)
            if j == 0: t.bowl(u, v, 0, "paint#6d5230@0.4")
            elif j == 1: t.mug(u, v, 0, i)
            elif j == 2: t.loaf(u, v, 0, next(r) * 3, 0.15)
            else: t.bowl(u, v)
        t.cyl(0.33 * k, 0.24, 0, 0.07, 0.10, "paint#c9a24a@0.2", 6, 0.115, open_=True)  # a paper crown, left where its owner sat
        m2 = b.part(f"court.bench{k}", x + k * 0.62 - 0.15, 5.0, x + k * 0.62 + 0.15, 8.9, z, z + 0.44, 1, C); q = Pen(m2, x + k * 0.62, 6.95, z, math.pi / 2); q.box(-1.95, -0.15, 0.40, 1.95, 0.15, 0.44, LUMBER, ""); [q.box(u - 0.15, -0.14, 0, u + 0.15, 0.14, 0.40, CARD) for u in (-1.5, 0, 1.5)]
    # The clerk's desk by the north door: petitions, in order of arrival.
    m = b.rug("court.clerk", 0.7, 3.72, 1.6, 4.4, z, 1); q = Pen(m, 1.43, 3.2, z + 0.78); q.books(-0.55, -0.1, 0, 5, 14); q.sheets(-0.1, -0.05, 0, 6, 15, 0.1); q.candle(0.35, -0.2, 0, 2, lit=False, tall=0.03); q.openbook(0.45, 0.1, 0, 0.2, 0.2)
    # Two candle trees: hat stands from the cloakroom.
    for i, (x, y) in enumerate(((2.35, 12.5), (-2.35, 12.5))):
        m = b.part(f"court.tree{i}", x - 0.12, y - 0.12, x + 0.12, y + 0.12, z, z + 1.75, 1, C, build="woodPost", kind="column", health=60); q = Pen(m, x, y, z); q.rod((0, 0, 0.05), (0, 0, 1.65), 0.028, DARKWOOD, 5)
        for j in range(3): a = T3 * j / 3 + i; q.rod((0, 0, 0.18), (0.24 * math.cos(a), 0.24 * math.sin(a), 0), 0.018, DARKWOOD)
        for j in range(5): a = T3 * j / 5 + i; h = 1.5 if j % 2 else 1.62; q.rod((0, 0, h - 0.14), (0.24 * math.cos(a), 0.24 * math.sin(a), h), 0.012, DARKWOOD); q.candle(0.24 * math.cos(a), 0.24 * math.sin(a), h, j, tall=0.05)
        kit.light((x, y - 0.3, z + 2.0), "#ffb766", 420, 8, "court", flicker=0.25)
    for x in (2.95, -2.65): kit.light((x, 7.0, z + 1.5), "#ffb766", 300, 6, "court", flicker=0.25)


def throne(b, z):
    m = b.part("court.throne", -0.55, 12.75, 0.55, 13.55, z, z + 1.35, 1, C, health=600); q = Pen(m, 0, 13.15, z, math.pi); L, D = "canvas#5a2b22@0.35", "planks#3d2718@0.2"
    q.cyl(0, 0, 0.03, 0.10, 0.30, DARK, 5, 0.06); q.cyl(0, 0, 0.10, 0.36, 0.04, STEEL, 6); q.box(-0.33, -0.28, 0.36, 0.33, 0.34, 0.50, L, "")
    back = [[(u * (0.36 - 0.05 * j), -0.26 - 0.05 * j + (0.07 if abs(u) == 1 else 0), 0.48 + j * 0.27) for u in (-1, -0.35, 0.35, 1)] for j in range(4)]; q.m.grid([[q.p(*c) for c in row] for row in back], L, q.d(0, 1, 0)); q.m.grid([[q.p(c[0], c[1] - 0.09, c[2]) for c in row] for row in back], L, q.d(0, -1, 0))
    for k in (-1, 1): q.box(k * 0.33, -0.26, 0.62, k * 0.43, 0.26, 0.70, D, ""); q.box(k * 0.35, 0.12, 0.40, k * 0.41, 0.18, 0.62, D, "h- h+"); q.face([(k * 0.36, back[0][0][1], 0.48), (k * 0.36, back[0][0][1] - 0.09, 0.48), (k * 0.21, back[3][0][1] - 0.09, 1.29), (k * 0.21, back[3][0][1], 1.29)], L, (k, 0, 0.2))
    q.face([(-0.21, -0.34, 1.29), (0.21, -0.34, 1.29), (0.21, -0.50, 1.29), (-0.21, -0.50, 1.29)], L, (0, 0, 1))
    for i in range(9):  # eleven would not fit through the door
        a = math.pi * (0.08 + 0.84 * i / 8); l = 1.02 if i % 2 == 0 else 0.86; q.stick((0.14 * math.cos(a), -0.40, 0.70 + 0.14 * math.sin(a)), (l * math.cos(a), -0.44, 0.72 + l * math.sin(a)), (GOLD, "paint#d9d4c8@0.2")[i % 2])
    q.box(-0.26, -0.2, 0.50, 0.26, 0.28, 0.55, "canvas#7a2630@0.35"); q.cyl(0.12, 0.05, 0.55, 0.64, 0.105, "steel#b9954a@0.2", 9, 0.12, open_=True)  # he left the crown on the seat
    for i in range(9): a = T3 * i / 9; q.face([(0.12 + 0.12 * math.cos(a - 0.3), 0.05 + 0.12 * math.sin(a - 0.3), 0.64), (0.12 + 0.12 * math.cos(a + 0.3), 0.05 + 0.12 * math.sin(a + 0.3), 0.64), (0.12 + 0.13 * math.cos(a), 0.05 + 0.13 * math.sin(a), 0.70)], "steel#b9954a@0.2", (math.cos(a), math.sin(a), 0))


def gallery(kit, b):
    """The drummers' gallery along the east wall, made of the choir's risers. The three boards in the ceiling over it are loose."""
    z = F1; top = z + 3.55; x0, x1, y0, y1 = -4.9, -3.4, 4.2, 7.7
    for i, (a, c, h) in enumerate(((2.55, 3.38, 1.2), (3.38, y0, 2.4))):
        m = b.part(f"court.riser{i}", x0, a, -3.95, c, z, z + h, 1, C, health=500); q = Pen(m, (x0 - 3.95) / 2, (a + c) / 2, z); w, d = (-3.95 - x0) / 2, (c - a) / 2; q.box(-w, -d, 0, w, d, h, "planks#5f4630@0.3"); [q.box(-w - 0.01, -d - 0.01, h - 0.05 - 1.2 * j, w + 0.01, d + 0.01, h - 1.2 * j, LUMBER, "h- h+") for j in range(1 + i)]
    posts = []
    for x in (x0 + 0.07, x1 - 0.07):
        for y in (y0 + 0.07, (y0 + y1) / 2, y1 - 0.07): p = kit.panel(f"court.gpost{x:.2f}{y:.2f}", "column", "woodPost", (x, y, (z + top - 0.16) / 2), 0, 0, (0.13, top - 0.16 - z, 0.13), 1, set=C); p.mesh((0, 0, 0), True).box((x - 0.065, y - 0.065, z), (x + 0.065, y + 0.065, top - 0.16), LUMBER, "z- z+"); posts.append(p.name)
    p = kit.slab("court.gallery", x0, y0, x1, y1, top, 0.16, "woodFloor", 2, "planks#7a5f42@0.4", LUMBER, edge=LUMBER, set=C, supports=",".join(posts), health=900); q = Pen(p.box_mesh(True), -4.15, 5.95, top)
    for i in range(2): q.m.beam((x1 - 0.07, y0 + 0.07 + 1.68 * i, z + 0.1), (x1 - 0.07, y0 + 1.75 + 1.68 * i, top - 0.3), 0.09, 0.03, LUMBER, up=(1, 0, 0), caps=False)
    for y, r_, h in ((4.95, 0.33, 0.62), (7.25, 0.27, 0.5)):  # the kettledrums from the music room
        d = Pen(q.m, -4.45, y, top); d.cyl(0, 0, 0.12, h - 0.06, r_ * 0.55, "steel#a8743a@0.3", 9, r_, open_=True); d.cyl(0, 0, h - 0.06, h, r_ + 0.012, STEEL, 9, top="canvas#e0d6bf@0.2"); d.cyl(0, 0, 0, 0.12, r_ * 0.3, IRON, 5, r_ * 0.55)
    q.bar((-0.45, -0.95, 0.64), (-0.2, -1.1, 0.64), 0.02, 0.02, LUMBER, caps=True); b.rail("court.grail", (x1 - 0.05, 4.95), (x1 - 0.05, y1 - 0.05), top, 2, 0.75, {"top": LUMBER, "bars": LUMBER, "steel": True}, supports="court.gallery"); kit.panels[-1].props["set"] = C
    box = b.crate("court.gbox", -4.55, 5.95, -3.75, 6.7, top, 0.42, 2, C, mark="DRUMS"); box.mug(0.2, 0.1, 0, 2)
    w = b.wall(-4.9, 6.2, top, W, q.m); w.note(-0.55, 0.85, ("LOOSE BOARDS", "MIND THE KING'S RUG"), 0.62, 0.26, CLOTHNOTE, 0.03, RED, 0.07)


def corridor(b):
    """Notes on doors. The last ones are dated the eighteenth."""
    z = F1; at = lambda x, k: b.wall(x, k * 1.22, z, (0, -k))
    plates = {11.2: "201", 3.75: "202", -3.75: "203", -11.2: "204"}
    for x, t in plates.items(): p = at(x + 0.98, -1); p.pin(-0.11, 1.52, 0.11, 1.64, "paint#501214@0.1", 0.008); p.write(t, 0, 1.55, 0.062, PAPER, 0.011, lean=0, wobble=0)
    for x, t in ((10.0, "211"), (3.4, "212"), (-3.4, "212"), (-10.0, "213")): p = at(x + 0.98, 1); p.pin(-0.11, 1.52, 0.11, 1.64, "paint#501214@0.1", 0.008); p.write(t, 0, 1.55, 0.062, PAPER, 0.011, lean=0, wobble=0)
    at(12.55, -1).note(0, 1.2, ("GRADES ARE IN", "PLEASE STOP", "WRITING TO ME"), 0.25, 0.27); at(2.35, -1).note(0, 1.22, ("OFFICE HOURS", "WERE LOVELY"), 0.24, 0.2, "paint#d8c07a@0.12", -0.05); at(-5.1, -1).note(0, 1.25, ("ROOM SMELLS", "OF TURPENTINE", "NOBODY PAINTS HERE"), 0.27, 0.27, PAPER, 0.04); at(-12.6, -1).note(0, 1.2, ("RETURN THE", "WOLF COSTUME"), 0.25, 0.2, "paint#b9ccd0@0.1", 0.05)
    at(7.4, 1).poster(0, 1.25, 0.6, 0.85, "paint#c9b98c@0.1", lambda p, u, h, a, c, v: [p.shape([(u - 0.22 + 0.11 * i, h + 0.3), (u - 0.14 + 0.11 * i, h + 0.3), (u - 0.14 + 0.11 * i, h + 0.45 + 0.07 * ((i * 3) % 4)), (u - 0.22 + 0.11 * i, h + 0.45 + 0.07 * ((i * 3) % 4))], ("paint#2f4a52@0.1", "paint#7a2f2a@0.1")[i % 2], v) for i in range(4)], ("READ SOMETHING", "LONG"), INK, 0.05, DARKWOOD)
    p = at(-7.4, 1); p.box(-0.62, 0, 1.25, 0.62, 0.03, 1.85, DARKWOOD, "v-"); p.pin(-0.58, 1.29, 0.58, 1.81, "paint#b3a88c@0.1", 0.032)  # the class of 1911, in three rows
    for i in range(24): u, h = -0.49 + (i % 8) * 0.14, 1.36 + i // 8 * 0.13; p.pin(u - 0.035, h - 0.04, u + 0.035, h + 0.03, ("paint#3a342c@0.1", "paint#57503f@0.1")[(i * 5) % 3 % 2], 0.034 + 0.001 * (i % 2)); p.pin(u - 0.018, h + 0.03, u + 0.018, h + 0.075, "paint#d6c8a6@0.1", 0.037)
    b.clock(5.75, -1.22, z, S, 2.55, 0.15)


def room201(b):
    """Room 201 is a classroom and nothing else. It has been swept."""
    z = F1; w = b.wall(14.77, -6.4, z, E); w.poster(0.9, 1.35, 0.7, 0.95, "paint#31536b@0.1", lambda p, u, h, a, c, v: [p.shape([(u - 0.28, h + 0.32 + 0.1 * i), (u - 0.1, h + 0.38 + 0.1 * i), (u + 0.1, h + 0.30 + 0.1 * i), (u + 0.28, h + 0.36 + 0.1 * i), (u + 0.28, h + 0.40 + 0.1 * i), (u + 0.1, h + 0.34 + 0.1 * i), (u - 0.1, h + 0.42 + 0.1 * i), (u - 0.28, h + 0.36 + 0.1 * i)][:4], "paint#a9c0c4@0.1", v) for i in range(5)], ("EVERY RIVER", "IS A SENTENCE"), PAPER, 0.055, DARKWOOD)
    w.note(-0.2, 1.5, ("SPRING LIST", "FULL"), 0.24, 0.3, PAPER, 0.02); b.waste(14.35, -1.95, z)
    q = b.pen(9.2, -4.92, z + 0.78, -math.pi / 2); q.books(-0.62, -0.25, 0, 2, 31)


def ringed(b, x, y, z, r, n, skip=()):
    for i in range(n):
        if i not in skip: a = T3 * i / n; b.chair(x + r * math.cos(a), y + r * math.sin(a), z, a - math.pi / 2, tablet=i % 3 == 0)


def petitioners(b):
    """Room 202: a seminar's circle of chairs, where people have waited with numbers for a word with the king."""
    z = F1; ringed(b, 3.7, -6.6, z, 1.95, 10, (4,)); m = b.rug("court.202", 2.8, -7.4, 4.6, -5.8, z, 1, border="carpet#b59a5a@0.4"); q = Pen(m, 3.7, -6.6, z + 0.022)
    for i in (0, 1, 3, 6, 8): a = T3 * i / 10; q.at(1.95 * math.cos(a), 1.95 * math.sin(a), 0.43, a).flat(-0.09, -0.09, 0.09, 0.09, 0.003, CLOTHNOTE, 0.2 * i)
    q.candle(0, 0, 0, 0, lit=False, tall=0.02); q.box(0.3, -0.35, 0, 0.6, -0.1, 0.24, CARD); q.sheets(-0.4, 0.2, 0, 3, 3, 0.15)
    w = b.wall(0.08, -5.0, z, W, m); w.pin(-1.0, 1.25, 1.0, 2.5, CLOTHNOTE, 0.006, 0.01)
    for i, t in enumerate(("41 A ROOF", "42 HER BROTHER", "43 A GOAT", "44 AN APOLOGY", "45 GOES FIRST")): w.write(t, 0.85, 2.25 - i * 0.21, 0.11, INK if i < 4 else RED, 0.01, centre=False, fit=1.7)
    for i in (1, 3): w.pin(-0.1, 2.28 - i * 0.21, 0.86, 2.295 - i * 0.21, RED, 0.013, 0.01)
    b.wall(3.7, -1.46, z, N, m).coat(1.9, 1.8, 1, 0.9)


def scribes(b):
    """Room 203: the writing office. Every order was copied eleven times by hand, and hung up to dry."""
    z = F1; m = b.rug("court.203", -4.8, -5.2, -2.6, -3.9, z, 1, material="carpet#51606a@0.4")
    for i, (x0, y0) in enumerate(((-4.9, -8.2), (-2.9, -8.2))):
        t = b.trestle(f"court.203.t{i}", x0, y0, x0 + 0.75, y0 + 2.3, z, 1, C); t.sheets(-0.6, 0, 0, 3, i + 2, 0.1); t.sheets(0.5, 0, 0, 5, i + 7, 0.15); t.candle(0, 0.2, 0, i, lit=False); t.cyl(0.12, 0.15, 0, 0.05, 0.03, "paint#1c2a4a@0.05", 6); t.bunch(0.12, 0.15, 0.02, 2, 0.03, 0.15, PAPER); t.at(-1.0, 0.1).books(0, 0, 0, 2, 9 + i)
        for k in (-0.6, 0.6): b.chair(x0 - 0.35 if i else x0 + 1.15, y0 + 1.15 + k, z, (math.pi / 2 if i else -math.pi / 2) * 1.0)
    for j, y in enumerate((-9.6, -4.3)):  # two lines with sheets pegged on them
        q = Pen(m, -3.7, y, z + 2.25); q.bar((-3.5, 0, 0.05), (0, 0, -0.03), 0.008, 0.008, LINEN); q.bar((0, 0, -0.03), (3.5, 0, 0.05), 0.008, 0.008, LINEN)
        for i in range(7):
            u = -2.7 + i * 0.9 + 0.1 * (i % 2)
            if (i + j) % 5: q.both([(u - 0.15, 0, 0), (u + 0.15, 0, 0), (u + 0.15, 0.03, -0.42), (u - 0.15, 0.03, -0.42)], PAPER, (0, 1, 0)); [q.face([(u - 0.11, 0.008 + 0.03 * g / 5, -0.08 - g * 0.06), (u + 0.04 + 0.02 * ((g + i) % 4), 0.008 + 0.03 * g / 5, -0.08 - g * 0.06), (u + 0.04 + 0.02 * ((g + i) % 4), 0.008 + 0.03 * g / 5, -0.095 - g * 0.06), (u - 0.11, 0.008 + 0.03 * g / 5, -0.095 - g * 0.06)], INK, (0, 1, 0)) for g in range(4)]
    q = Pen(m, -5.0, -9.9, z); r = dice(5)
    for i in range(9): u, v, s = next(r) * 2.6, next(r) * 1.8 - 0.3, 0.035 + 0.02 * next(r); q.cyl(u, v, 0, s * 1.4, s, PAPER, 4, s * 0.7)
    b.stacked(-6.7, -10.7, z, 6, math.pi); b.stacked(-0.6, -10.7, z, 4, math.pi)
    w = b.wall(-0.08, -5.0, z, E, m); w.note(0, 1.3, ("I THE KING", "IN MY OWN HAND", "FORBID NOISE", "AFTER TEN"), 0.6, 0.75, "canvas#d8cba6@0.2", 0.02, INK, 0.09); w.sun(0, 1.45, 0.16, 0.012)


def tailors(b):
    """Room 204: the costume store of the student plays, and forty red flags in five days."""
    z = F1
    for j, y in enumerate((-10.5, -3.0)):  # rails of costumes
        x = -9.3 if j else -12.6; q = b.pen(x, y, z); [q.rod((k * 1.05, 0, 0), (k * 1.05, 0, 1.75), 0.018, STEEL, 4) for k in (-1, 1)]; q.rod((-1.05, 0, 1.75), (1.05, 0, 1.75), 0.016, STEEL, 4)
        for i in range(9): u = -0.92 + i * 0.23; long = 0.8 + 0.12 * ((i * 5) % 6); [q.face([(u, -0.03, 1.72), (u + 0.03 * e, -0.24, 1.60), (u + 0.05 * e, -0.26, 1.7 - long), (u + 0.05 * e, 0.26, 1.7 - long), (u + 0.03 * e, 0.24, 1.60), (u, 0.03, 1.72)], (WOOLS + ("canvas#a33a30@0.3", "canvas#c9a24a@0.3", "canvas#d9d2c0@0.3"))[(i * 4 + j) % 9], (e, 0, 0.1)) for e in (-1, 1)]
    for i, (x, y) in enumerate(((-8.2, -8.6), (-8.2, -9.6))):  # dress forms
        q = b.pen(x, y, z); q.rod((0, 0, 0), (0, 0, 0.8), 0.02, DARKWOOD, 4); q.cyl(0, 0, 0, 0.04, 0.16, DARKWOOD, 6); q.m.lathe([(0.15, 0.8), (0.17, 0.95), (0.12, 1.12), (0.16, 1.32), (0.15, 1.45), (0.05, 1.52), (0.05, 1.60)], q.o, ("canvas#c9b894@0.3", "canvas#7a2630@0.3")[i], 8)
    b.solid("tailor.table", -12.2, -7.9, -11.1, -5.4, z, z + 0.86, 1, WOOD, top="planks#94704a@0.2"); q = b.pen(-11.65, -6.65, z + 0.86, math.pi / 2)
    for u in (-0.8, 0.85): q.box(u - 0.2, 0.12, 0, u + 0.2, 0.3, 0.05, "paint#2c3a36@0.1"); q.box(u + 0.10, 0.15, 0.05, u + 0.18, 0.27, 0.26, "paint#2c3a36@0.1"); q.box(u - 0.2, 0.15, 0.20, u + 0.10, 0.27, 0.29, "paint#2c3a36@0.1", ""); q.cyl(u + 0.14, 0.21, 0.29, 0.34, 0.02, "canvas#a33a30@0.2", 5)
    m = b.rug("court.204", -10.6, -7.6, -9.2, -5.6, z, 1, material="canvas#6f1a24@0.25", border="canvas#d9cda9@0.25"); q = Pen(m, -11.65, -6.65, z + 0.86, math.pi / 2)  # a banner on the floor, half its border sewn
    q.box(-0.55, -0.58, -0.45, 0.45, -0.555, 0.006, RED); q.flat(-0.55, -0.55, 0.45, 0.1, 0.006, RED); [q.bar((0.0 + 0.0, 0.42, 0.06 + 0.11 * i), (0.55, 0.40, 0.06 + 0.11 * i), 0.11, 0.11, (RED, "canvas#d9cda9@0.25", GOLD)[i], caps=True) for i in range(3)]
    w = b.wall(-14.77, -5.0, z, W, m); w.note(0, 1.4, ("FLAGS 38 OF 40", "THREAD 0"), 0.6, 0.35, CLOTHNOTE, -0.03, INK, 0.09)


def council(b):
    """Room 211, the council room. The campus on a table, built by people who had only what was in the drawers."""
    z = F1; m = b.part("court.model", 8.3, 4.9, 11.5, 7.3, z, z + 0.80, 1, C); q = Pen(m, 9.9, 6.1, z); q.box(-1.6, -1.2, 0.70, 1.6, 1.2, 0.76, WOOD, ""); [q.box(a * 1.45 - 0.05, c * 1.05 - 0.05, 0, a * 1.45 + 0.05, c * 1.05 + 0.05, 0.70, WOOD) for a in (-1, 1) for c in (-1, 1)]
    q = q.at(0, 0, 0.76); q.flat(-1.56, -1.16, 1.56, 1.16, 0.004, "canvas#7d8a5a@0.3"); q.flat(-0.12, -0.35, 1.2, 0.0, 0.007, PAPER)  # the Quad is a shirt box lid
    river = [(-1.5, -1.1), (-1.25, -0.6), (-1.35, 0.0), (-1.1, 0.5), (-1.2, 1.12)]
    for (a, c), (d, e) in zip(river, river[1:]): q.face([(a - 0.07, c, 0.008), (a + 0.07, c, 0.008), (d + 0.07, e, 0.008), (d - 0.07, e, 0.008)], "canvas#4a6f8a@0.2", (0, 0, 1))
    q.box(-0.55, -0.3, 0, -0.22, 0.02, 0.17, "steel#b0452f@0.2"); [q.cyl(-0.55 + 0.33 * i, -0.3 + 0.32 * j, 0, 0.30, 0.035, "paint#d9d2c0@0.1", 5, 0.0) for i in (0, 1) for j in (0, 1)]  # Old Main is a biscuit tin with four ice-cream cones
    r = dice(17)
    for i, (u, v) in enumerate(((0.2, 0.25), (0.55, 0.3), (0.95, 0.25), (0.1, -0.62), (0.5, -0.65), (0.9, -0.6), (1.25, -0.25), (1.3, 0.55), (0.3, 0.8), (0.8, 0.85), (-0.7, 0.6), (-0.8, -0.8), (-0.2, 0.7))): q.books(u, v, 0.004, 1 + int(next(r) * 4), 40 + i, next(r) * 0.6)
    for i in range(14): u, v = -0.4 + next(r) * 1.7, -0.95 + next(r) * 1.9; q.cyl(u, v, 0, 0.09, 0.022, (RED, INK, PAPER)[i % 3], 5, 0.008)  # chess men and thimbles
    q.rod((1.75, 0.6, -0.74), (1.45, 0.95, 0.75), 0.013, LUMBER, 4)
    m = b.rug("court.211", 6.6, 2.4, 8.2, 3.6, z, 1); w = b.wall(5.06, 4.6, z, W, m); w.pin(-0.95, 1.3, 0.95, 2.6, CLOTHNOTE, 0.006, -0.01)
    for i, t in enumerate(("DAY 1 WE CAME", "DAY 2 THEY LAUGHED", "DAY 3 THEY COOKED", "DAY 4 A WALL")): w.write(t, 0.85, 2.3 - i * 0.24, 0.11, INK, 0.012, centre=False, fit=1.7)
    b.stacked(5.6, 2.1, z, 5, 0.0)
    for i, (x, y, t) in enumerate(((7.7, 5.4, 1.5), (7.8, 6.7, 1.2), (9.2, 7.95, 0.2), (10.6, 7.9, -0.1), (12.1, 6.2, -1.6))): b.chair(x, y, z, t)
    b.pen(14.0, 10.0, z).plant(0, 0, 0, 0.9, 0.7, 12, 8)


def reading(b):
    """Room 213, the reading room. A person has been living behind the last shelf since before the king came, and is not on any list."""
    z = F1
    for i, x in enumerate((-13.0, -10.9, -8.8)): b.shelf(f"read.shelf{i}", x - 0.2, 5.6, x + 0.2, 8.6, z, 2.0, 1, face=(1, 0), seed=60 + i)
    for i, (x, y, t) in enumerate(((-7.4, 3.2, 0.7), (-6.1, 4.6, 2.0))):  # two armchairs and a lamp
        q = b.pen(x, y, z, t); L = ("canvas#5b4030@0.35", "canvas#4a5a4a@0.35")[i]; q.box(-0.36, -0.36, 0.08, 0.36, 0.36, 0.42, L); q.box(-0.42, -0.46, 0.08, 0.42, -0.24, 0.95, L); [q.box(k * 0.32, -0.36, 0.08, k * 0.46, 0.36, 0.60, L) for k in (-1, 1)]
    q = b.pen(-6.3, 3.2, z); q.stool(0, 0, 0, 0.5); q.desklamp(0, 0, 0.5, 2.0); q.mug(0.1, 0.1, 0.5, 4)
    q = b.pen(-14.15, 7.3, z, math.pi / 2); q.bed(0, 0, 0, 0, 2, made=True); q.books(-0.75, -0.4, 0, 7, 71); q.books(-0.5, -0.42, 0, 4, 72); q.bottle(-0.2, -0.42); q.box(0.7, -0.45, 0, 0.95, -0.2, 0.3, WOOLS[3]); q.candle(-0.35, -0.42, 0, 0, lit=False, tall=0.01)
    w = b.wall(-14.77, 7.9, z, W); w.note(0, 0.75, ("DAY 212",), 0.2, 0.16, PAPER, 0.03); [w.pin(-0.35 - i * 0.03, 0.8, -0.345 - i * 0.03, 0.9, INK, 0.008, 0.05) for i in range(9)]
    b.solid("read.desk", -8.0, 9.4, -6.4, 10.1, z, z + 0.76, 1, DARKWOOD, top="planks#5a3a24@0.2"); q = b.pen(-7.2, 9.75, z + 0.76, math.pi); q.desklamp(-0.5, 0); q.books(0.5, 0, 0, 3, 80); q.photo(0.2, 0, 0.1, tone=2); b.wall(-5.06, 3.6, z, E).poster(0, 1.3, 0.62, 0.8, "paint#d9c9a0@0.1", None, ("PLEASE READ", "TO THE END"), INK, 0.07, DARKWOOD)


def drafting(b):
    """The north-east corner, where the contractor's stair comes up: the drawing office of the art school, moved aside for it."""
    z = F1
    for i, (x, y) in enumerate(((-16.3, -6.2), (-16.3, -8.2), (-20.6, -10.2))):
        q = b.pen(x, y, z, (math.pi / 2, math.pi / 2, 0.0)[i]); [q.rod((a * 0.6, c * 0.3, 0), (a * 0.55, c * 0.25, 0.8 + 0.09 * c), 0.02, STEEL) for a in (-1, 1) for c in (-1, 1)]
        for h, k in ((0.0, 1), (-0.03, -1)): q.face([(-0.75, -0.42, 0.74 + h), (0.75, -0.42, 0.74 + h), (0.75, 0.42, 1.02 + h), (-0.75, 0.42, 1.02 + h)], WOOD, (0, -0.3 * k, k))
        g = lambda a, c, d, e, t: q.face([(a, c, 0.745 + (c + 0.42) / 3), (d, c, 0.745 + (c + 0.42) / 3), (d, e, 0.745 + (e + 0.42) / 3), (a, e, 0.745 + (e + 0.42) / 3)], t, (0, -0.3, 1)); g(-0.5, -0.3, 0.45, 0.3, "paint#e9e6da@0.1"); [g(-0.4 + 0.1 * j, -0.2 + 0.09 * j, 0.35 - 0.12 * ((j * i) % 3), -0.19 + 0.09 * j, "paint#4a5a72@0.1") for j in range(5)]
        q.stool(0, -0.75, 0, 0.65)
    q = b.pen(-16.0, -13.2 + 2.6, z); q.cyl(0, 0, 0, 0.55, 0.16, CARD, 7, open_=True); [q.rod((0.08 * math.cos(i * 1.4), 0.08 * math.sin(i * 1.4), 0.03), (0.13 * math.cos(i * 1.4), 0.13 * math.sin(i * 1.4), 0.75 + 0.1 * (i % 3)), 0.03, PAPER, 5) for i in range(5)]
    for i in range(3): q.box(-0.4, 1.05 + 0.02 * i, 0.0 + 0.09 * i, 0.75, 1.25 + 0.02 * i, 0.09 + 0.09 * i, LUMBER)
    w = b.wall(-14.93, -9.6, z, E); w.pin(-0.7, 1.25, 0.7, 2.25, "paint#3c5f86@0.15", 0.006); [w.pin(a, c, d, e, "paint#c9d6de@0.1", 0.009) for a, c, d, e in ((-0.55, 1.45, 0.55, 1.46), (-0.55, 2.0, 0.55, 2.01), (-0.55, 1.45, -0.54, 2.0), (0.54, 1.45, 0.55, 2.0), (-0.2, 1.45, -0.19, 2.0), (0.2, 1.45, 0.21, 2.0))]; w.write("ATTIC, AS FOUND", 0.1, 1.31, 0.06, "paint#c9d6de@0.1", 0.01)


def assistants(b):
    """The south-east corner: four teaching assistants, one heater."""
    z = F1; top = z + 0.75; q = b.pen(-18.0, 7.6, top); [q.books(-0.6 + 0.3 * i, -0.05, 0, 3 + i, 90 + i) for i in range(2)]; q.mug(0.6, -0.2, 0, 1); q.write("DO NOT TIDY", 0.25, -0.28, 0.045, INK, 0.004, flat=True)
    q = b.pen(-21.8, 7.6, top); q.plant(-0.55, 0.1, 0, 0.45, 0.1, 3, 8); q.photo(0.55, 0, 0.1, tone=1); q.sheets(0.0, -0.2, 0, 2, 5, 0.05)  # the one plant that was watered
    q = b.pen(-18.0, 11.2, top, math.pi); q.sheets(0.1, 0.0, 0, 9, 11, 0.28); q.bottle(-0.6, 0.1, 0, "paint#7a8f8c@0.05"); q.bottle(-0.68, -0.05, 0, "paint#7a8f8c@0.05"); b.pen(-18.6, 11.9, z).roll(0, 0, 0, 0.6, 0.11, 0, 0.3)
    q = b.pen(-21.8, 11.2, top, math.pi); q.books(0.5, 0, 0, 2, 97); q.openbook(0, 0.05, 0, 0.1); q.photo(-0.5, 0, 0, tone=2); b.pen(-19.9, 9.4, z).heater(0, 0, 0, 0.5)
    w = b.wall(-14.93, 9.8, z, E); w.coat(0.4, 1.8, 2, 0.9); w.coat(0, 1.8, 4, 1.0); w.note(-0.6, 1.3, ("DAYS SINCE", "SOMEONE CRIED", "0"), 0.34, 0.4, PAPER, 0.02, INK, 0.08); b.waste(-19.9, 12.6, z)


def deans(b):
    """The north-west corner: the dean's offices, with dark boarding. Where the dean's own chair stood there are four dents in the carpet."""
    z = F1; top = z + 0.75; b.wainscot((X0W, -4.93), (17.2, -4.93), z, 1.5, wood="planks#573823@0.2")
    q = b.pen(18.0, -7.6, top); q.desklamp(-0.6, 0.1); q.photo(0.6, 0, 0.1, tone=0); q.photo(0.42, 0, 0.16, tone=1); q.sheets(0, -0.2, 0, 2, 3, 0.04); q.box(-0.35, 0.28, 0, 0.35, 0.32, 0.08, BRASS); q.write("DEAN", 0, 0.018, 0.045, INK, 0.323)
    q = b.pen(18.0, -7.6 + 0.85, z); [q.cyl(0.24 * math.cos(T3 * i / 5), 0.24 * math.sin(T3 * i / 5), 0.0, 0.003, 0.035, "carpet#3f3a34@0.3", 5) for i in range(5)]; q.flat(-0.45, -0.45, 0.45, 0.45, 0.002, "carpet#7d7268@0.1")
    q = b.pen(21.8, -7.6, top); q.books(-0.55, 0, 0, 6, 12); q.mug(0.55, -0.2, 0, 2); q.plant(0.62, 0.15, 0, 0.35, 0.8, 7, 6); q = b.pen(18.0, -11.6, top, math.pi); q.box(-0.75, -0.3, 0, -0.35, 0.05, 0.28, CARD); q.box(-0.3, -0.3, 0, 0.05, 0.05, 0.2, CARD); q.photo(-0.55, 0.28, -0.1, tone=1); q.write("LAST DAY - THANK YOU", 0.35, -0.2, 0.05, INK, 0.004, flat=True, fit=0.7)  # retiring
    q = b.pen(21.8, -11.6, top, math.pi); q.openbook(-0.05, 0.05, 0, 0, 0.16); q.mug(0.5, 0, 0, 1); b.pen(22.6, -12.6, z).heater(0, 0, 0, 2.5); w = b.wall(14.93, -7.6 + 2.0 - 3.6, z, W); w.poster(0.0, 1.55, 0.8, 0.6, "paint#7f95a0@0.1", lambda p, u, h, a, c, v: (p.shape([(u - 0.38, h + 0.02), (u + 0.38, h + 0.02), (u + 0.38, h + 0.2), (u - 0.38, h + 0.26)], "paint#6a7a4c@0.1", v), p.shape([(u - 0.05, h + 0.2), (u + 0.25, h + 0.2), (u + 0.25, h + 0.36), (u + 0.1, h + 0.48), (u - 0.05, h + 0.36)], "paint#b9563f@0.1", v + 0.002)), (), PAPER, 0.05, DARKWOOD)
    w = b.wall(16.2 + 1.6, -4.93, z, N); w.note(0.5, 1.6, ("SKIING", "BACK JAN 5", "ASK NORA"), 0.3, 0.34, PAPER, 0.03, INK, 0.07); m = b.rug("court.dean", 19.3, -7.0, 20.6, -5.6, z, 1, material="carpet#3f4a42@0.4"); q = Pen(m, 18.0, -7.6, top); q.write("CHAIR BORROWED", 0.05, 0.08, 0.05, RED, 0.008, flat=True); q.write("- THE KING", 0.05, 0.0, 0.05, RED, 0.008, flat=True); q.flat(-0.38, -0.05, 0.42, 0.16, 0.006, CLOTHNOTE, 0.02)


def guards(b):
    """The south-west corner, at the foot of the attic stair: the lounge, and since the thirtieth the household guard."""
    z = F1; q = b.pen(20.4, 13.6, z, math.pi); L = "canvas#59645a@0.4"; q.box(-0.95, -0.4, 0.08, 0.95, 0.35, 0.42, L); q.box(-0.95, -0.45, 0.08, 0.95, -0.2, 0.85, L); [q.box(k * 0.95, -0.4, 0.08, k * 1.1, 0.38, 0.6, L) for k in (-1, 1)]
    q = b.pen(20.4, 11.3, z + 0.76); q.mug(-0.8, 0.2, 0, 0); q.mug(1.1, -0.3, 0, 2); q.sheets(0.9, 0.2, 0, 2, 4, 0.1)
    b.solid("lounge.counter", 15.0, 10.6, 15.6, 13.2, z, z + 0.9, 1, "boardBatten#cdbfae@0.1", top="planks#6d4a2e@0.1"); q = b.pen(15.3, 11.9, z + 0.9, -math.pi / 2); q.cyl(-0.8, 0, 0, 0.2, 0.09, "steel#b9bcbd@0.15", 7, 0.07); q.box(-0.4, -0.2, 0, 0.1, 0.12, 0.28, "paint#23262a@0.1"); [q.mug(0.5 + 0.12 * (i % 3), -0.1 + 0.13 * (i // 3), 0, i) for i in range(5)]; b.wall(14.93, 11.9, z, W).note(0, 1.35, ("YOUR MOTHER", "WORKS IN HILL HALL", "WASH UP"), 0.36, 0.3, "paint#d8c07a@0.12", 0.03)
    m = b.rug("court.guards", 19.0, 9.0, 21.6, 10.3, z, 1, border="carpet#b59a5a@0.4"); q = Pen(m, 20.0, 11.3, z + 0.76)  # a game of chess, stopped at the drums
    for i in range(16):
        u, v = -0.2 + (i % 4) * 0.1, -0.2 + (i // 4) * 0.1; q.flat(u, v, u + 0.05, v + 0.05, 0.012, PAPER); q.flat(u + 0.05, v + 0.05, u + 0.1, v + 0.1, 0.012, PAPER)
    q.flat(-0.22, -0.22, 0.22, 0.22, 0.006, DARKWOOD); [q.cyl(u, v, 0.012, 0.07 + 0.02 * (i % 3), 0.016, (DARKWOOD, PAPER)[i % 2], 5, 0.007) for i, (u, v) in enumerate(((-0.12, 0.02), (0.03, 0.08), (0.12, -0.13), (-0.03, -0.03), (0.17, 0.12), (-0.17, -0.17), (0.07, -0.07)))]
    w = b.wall(18.5, 4.93, z, S, m); w.box(-1.1, 0, 1.05, 1.1, 0.05, 1.13, LUMBER, "v-"); [w.stick((-0.95 + 0.38 * i, 0.22, 0.02), (-0.95 + 0.38 * i, 0.09, 1.3), WOOLS[i]) for i in range(6)]; w.note(0, 1.62, ("STICKS STAY HERE", "HE SLEEPS LIGHTLY"), 0.62, 0.32, CLOTHNOTE, 0.02, RED, 0.09)


def westhall(b):
    """The head of the west stair. The founder's portrait has been turned to the wall."""
    z = F1; w = b.wall(16.2 + 1.9, -4.77, z, S); w.box(-0.5, 0, 1.4, 0.5, 0.05, 2.65, "planks#8a6b48@0.3", "v-"); w.bar((-0.45, 0.06, 1.45), (0.45, 0.06, 2.6), 0.05, 0.02, LUMBER, up=(0, 1, 0)); w.bar((-0.4, 0.055, 2.3), (0.4, 0.055, 2.3), 0.01, 0.006, LINEN, up=(0, 1, 0)); w.label(0, 1.2, 4, 0.3)
    b.pen(15.4, 4.3, z).plant(0, 0, 0, 1.0, 0.8, 15, 9); b.solid("west.bench", 15.05, -4.0, 15.5, -2.0, z, z + 0.45, 1, DARKWOOD, top="planks#5a3a24@0.2")
    m = b.rug("court.west", 15.3, -0.8, 18.6, 0.8, z, 1, material="carpet#6b2a2c@0.4", border="carpet#b59a5a@0.4"); b.wall(16.2 + 1.9, -4.77, z, S, m).note(0, 1.8, ("HE NEVER ASKED", "ANYBODY EITHER"), 0.55, 0.4, CLOTHNOTE, 0.05, RED, 0.08, 0.075); q = Pen(m, 15.28, -3.0, z + 0.45); q.at(0, 0).box(-0.15, -0.8, 0, 0.15, -0.45, 0.09, WOOLS[0]); q.bowl(0, 0.3)
