"""The ground floor: a gallery with its exhibition half taken down, and what the household has done with the rooms since December 29.

What hangs on `b.on(...)` and `b.solid(...)` was here before the king and stays. What hangs on `b.rug`, `b.part` or `b.trestle` with "court"
came with him and goes with him.
"""

import math

from inside import STEEL
from props import BRASS, CARD, DARKWOOD, GOLD, INK, IRON, LINEN, LUMBER, MUGS, PAPER, RED, WAX, WOOD, WOOLS, Pen, dice
from shell import F0, F1, F2

N, S, E, W = (0, -1), (0, 1), (-1, 0), (1, 0)  # the way a wall looks
C = "court"


def ground(kit, b):
    gallery(kit, b); foyer(b); guard(b); kitchen(kit, b); surgeon(b); sleepers(b); quiet(b); arms(b); advising(b); muster(b); newsroom(b); lab(b); stores(b); contractor(kit, b); music(b)


def gallery(kit, b):
    """One Hundred Winters: a photograph of the river for every December since 1927. They were packing it when the term ended."""
    z = F0; here = lambda x, s: b.wall(x, s * 1.5, z, (0, -s))
    p = here(14.65, -1); p.pin(-0.62, 1.25, 0.62, 2.35, "paint#2f4a52@0.1", 0.006); p.print("ONE HUNDRED", 0, 2.08, 0.13, PAPER, 0.009, fit=1.2, font="serif"); p.print("WINTERS", 0, 1.90, 0.13, PAPER, 0.009, fit=1.2, font="serif")
    for i, (words, high) in enumerate((("ONE PICTURE OF THE RIVER", 0.05), ("FOR EVERY DECEMBER", 0.05), ("SINCE 1927", 0.05))): p.write(words, 0, 1.70 - i * 0.09, high, PAPER, 0.009, fit=1.1, lean=0, wobble=0.2)
    shown = {(9.9, -1): 1927, (8.9, -1): 1931, (6.05, -1): None, (5.05, -1): 1944, (2.4, -1): 1951, (1.35, -1): None, (-1.4, -1): None, (-2.45, -1): 1963, (-5.05, -1): 1968, (-6.05, -1): None, (-8.9, -1): None, (-9.9, -1): None, (-12.5, -1): None, (-13.6, -1): 1979,
             (11.8, 1): 1929, (8.65, 1): 1934, (7.75, 1): None, (4.7, 1): None, (3.6, 1): None, (2.5, 1): 1955, (-2.5, 1): 1984, (-3.6, 1): 1991, (-7.0, 1): 2008, (-8.05, 1): None}
    for i, ((x, s), year) in enumerate(shown.items()):
        p = here(x, s)
        if year: p.river(0, 1.38, seed=year, print_=str(year), grey=year > 1975, frame=DARKWOOD if year < 1975 else IRON)
        else: p.ghost(0, 1.38)
        p.label(0.36, 1.24, i)
    # The hundredth: a frame with no picture in it yet.
    p = here(-11.5, 1); p.box(-0.43, 0, 1.38, 0.43, 0.03, 1.96, IRON, "v-"); p.pin(-0.40, 1.41, 0.40, 1.93, PAPER, 0.032); p.pin(-0.33, 1.49, 0.33, 1.87, "paint#dcd6c8@0.05", 0.034); p.write("2026", 0, 1.64, 0.10, "paint#8a8478@0.1", 0.037); p.write("COME BACK IN JANUARY", 0, 1.44, 0.03, INK, 0.036, fit=0.6); p.label(0.36, 1.24, 9)
    # Taken down and not yet packed: leaning in a row, faces to the room, and one in its open crate.
    for k, (x, s, year) in enumerate(((-9.0, -1, 1972), (-9.35, -1, 1958), (5.35, 1, 1940))):
        q = here(x, s); m = q.m; v = 0.12 + 0.05 * k
        for a, c, tone, o in ((0, 0.86, DARKWOOD, 0), (0.03, 0.83, PAPER, 0.004), (0.10, 0.76, "paint#a8916a@0.1", 0.008)):
            q.face([(a - 0.43, v + 0.16 + o, a * 0.7 + 0.01), (c - 0.43, v + 0.16 + o, a * 0.7 + 0.01), (c - 0.43, v + o, 0.58 - a * 0.6), (a - 0.43, v + o, 0.58 - a * 0.6)], tone, (0, 1, 0.3))
        q.shape([(-0.33, 0.12), (0.33, 0.12), (0.33, 0.3), (0.05, 0.26), (-0.33, 0.34)], "paint#5c4730@0.1", v + 0.14)
    lid = b.crate("gallery.crate", -10.45, -1.49, -9.75, -1.10, z, 0.72, 0, mark="WINTERS 41-50"); lid.box(-0.3, -0.13, 0.0, 0.3, 0.02, 0.05, CARD); lid.roll(0.05, 0.08, 0.05, 0.4, 0.06, 5)
    # The caretaker's steps, still open under the last hook.
    q = here(4.55, 1).at(0, 0.32)
    for k in (-1, 1): q.rod((k * 0.22, 0.2, 0), (k * 0.17, 0, 1.25), 0.016, STEEL); q.rod((k * 0.22, -0.2, 0), (k * 0.17, 0, 1.25), 0.016, STEEL)
    for i in range(4): t = 0.2 * (1 - (i + 1) * 0.22); q.box(-0.2, t - 0.05, 0.27 * (i + 1), 0.2, t + 0.04, 0.27 * (i + 1) + 0.03, STEEL, "")
    q.box(-0.18, -0.07, 1.25, 0.18, 0.07, 1.28, "paint#a8322c@0.2"); q.box(-0.1, -0.04, 1.28, 0.02, 0.04, 1.33, "steel#8a7a4a@0.3")
    # A runner from the west arch, and the household's signs.
    m = b.rug("court.hall", 14.2, -0.62, 17.3, 0.62, z, 0, material="carpet#6b2a2c@0.4", border="carpet#b59a5a@0.4")
    s = lambda x, k: b.wall(x, k * 1.5, z, (0, -k), m)
    s(14.75, 1).note(0, 1.35, ("COURT", "UP THE STAIR", "HANDS EMPTY"), 0.62, 0.62, "canvas#cdbb95@0.2", -0.03, RED, 0.12); s(8.35, -1).note(0.05, 2.12, ("SURGEON",), 0.6, 0.2, "canvas#cdbb95@0.2", 0.04, RED, 0.12); s(1.0, -1).note(-0.6, 2.12, ("BEDS", "SPEAK LOW"), 0.5, 0.3, "canvas#cdbb95@0.2", -0.05, RED, 0.10); s(-9.0, -1).note(-0.65, 2.15, ("ALL STICKS HERE",), 0.72, 0.2, "canvas#cdbb95@0.2", 0.03, RED, 0.12); s(2.2, 1).note(0.1, 2.15, ("SOUP",), 0.42, 0.22, "canvas#cdbb95@0.2", 0.05, RED, 0.14)


def foyer(b):
    """The foyer stays as it was photographed. The barricade that stood in the west door has been dragged to one side, and stayed there."""
    z = F0; m = b.part("court.foyer.desk", 21.05, 0.95, 22.45, 1.6, z, z + 0.72, 0, C); q = Pen(m, 21.75, 1.27, z, 0.0)
    q.box(-0.7, 0.2, 0, 0.7, 0.26, 0.72, WOOD, ""); q.box(-0.7, -0.3, 0.02, -0.64, 0.2, 0.68, WOOD, ""); q.box(0.64, -0.3, 0.02, 0.7, 0.2, 0.68, WOOD, ""); q.box(-0.64, -0.3, 0.45, 0.64, 0.2, 0.68, "planks#6a4c30@0.3", "")  # on its side, top to the door
    b.chair(21.4, 1.2, z + 0.7, 2.4, m=m); q.bar((-0.9, -0.2, 0.75), (0.95, 0.3, 0.80), 0.14, 0.035, LUMBER, caps=True); q.bar((0.2, -0.45, 0.01), (1.5, -0.62, 0.02), 0.14, 0.035, LUMBER, caps=True)
    w = b.wall(19.45, 2.74, z, N, m); w.note(0.25, 1.95, ("LEAVE IT OPEN", "- THE KING"), 0.5, 0.3, "canvas#cdbb95@0.2", 0.03, RED, 0.08)


def guard(b):
    """The gallery guard's desk in the cross hall. The king's doorkeeper has used it since."""
    z = F0; b.solid("guard.desk", 1.0, 6.15, 1.72, 7.95, z, z + 0.78, 0, WOOD, top="planks#6d4a2e@0.1"); q = b.pen(1.36, 7.05, z + 0.78, math.pi / 2)
    q.desklamp(0.7, 0.1, 0, 2.6); q.mug(0.45, -0.18, 0, 3); q.books(-0.68, -0.15, 0, 2, 8); q.photo(-0.62, 0, 0.16, tone=1); q.box(-0.25, 0.2, 0, 0.15, 0.24, 0.12, "paint#1f2a33@0.1"); q.pin(-0.22, 0.02, 0.12, 0.10, PAPER, 0.242); q.write("GALLERY 10-4", -0.05, 0.045, 0.04, INK, 0.245, fit=0.32)
    b.chair(1.95 - 0.1, 7.0, z, -math.pi / 2, "paint#2b2b2e@0.1")
    w = b.wall(2.02, 7.6, z, E); w.box(-0.3, 0, 1.3, 0.3, 0.05, 1.8, DARKWOOD, "v-")  # keys on their board; four are gone
    for i in range(12):
        u, h = -0.22 + (i % 4) * 0.147, 1.68 - i // 4 * 0.14; w.pin(u - 0.008, h, u + 0.008, h + 0.012, BRASS, 0.052)
        if i not in (2, 5, 6, 11): w.pin(u - 0.012, h - 0.08, u + 0.012, h, "steel#b0a06a@0.2", 0.056)
    w = b.wall(2.02, 3.0, z, E); w.box(-0.36, 0, 1.35, 0.36, 0.025, 1.85, "steel#8a6c3c@0.3", "v-")
    for i, (t, h) in enumerate((("RAISED BY SUBSCRIPTION", 0.05), ("1903", 0.09), ("THE FIRST CLASS SAT HERE", 0.05), ("ON SOAP BOXES", 0.05))): w.write(t, 0, 1.74 - i * 0.105, h, "steel#2c2216@0.2", 0.028, fit=0.68, lean=0, wobble=0)
    w = b.wall(-2.02, 3.3, z, W); w.poster(0, 1.3, 0.62, 0.9, "paint#d9c9a0@0.1", lambda p, u, h, a, c, v: (p.shape([(u - 0.22, h + 0.3), (u + 0.22, h + 0.3), (u + 0.12, h + 0.78), (u - 0.12, h + 0.78)], "paint#7a2f2a@0.1", v), p.shape([(u - 0.05, h + 0.3), (u + 0.05, h + 0.3), (u + 0.05, h + 0.55), (u - 0.05, h + 0.55)], "paint#d9c9a0@0.1", v + 0.002)), ("STUDENT PLAYS", "FEBRUARY"), INK, 0.055, DARKWOOD)
    m = b.rug("court.guard", -1.1, 5.9, 0.6, 7.9, z, 0, material="carpet#4a4a44@0.4"); q = Pen(m, 1.36, 7.05, z + 0.78, math.pi / 2)
    q.openbook(0.05, -0.08, 0, 0.1, 0.2); q.candle(0.36, 0.12, 0, 1, lit=False, tall=0.03); q.bunch(-0.35, 0.05, 0, 3, 0.03, 0.14, INK)
    w = b.wall(2.02, 5.9 + 0.35, z, E, m); w.note(0, 1.25, ("IN 212", "OUT 197"), 0.42, 0.4, "paint#e2d9c0@0.15", 0.02, INK, 0.10)
    for i, x in enumerate((-1.75, -1.55, -1.38)): Pen(m, x, 7.9 - 0.05 * i, z, 0.3 * i).boots(0, 0, 0, 1.2, ("canvas#3b2a20@0.4", "canvas#5a5348@0.4", "canvas#2c2e33@0.4")[i])
    q = Pen(m, -1.85, 6.2, z, 0); q.cyl(0, 0, 0, 0.5, 0.17, "paint#3b4046@0.3", 8, 0.2, open_=True)
    for i in range(5): a = i * 1.3; q.stick((0.08 * math.cos(a), 0.08 * math.sin(a), 0.02), (0.18 * math.cos(a), 0.16 * math.sin(a), 1.15 + 0.06 * (i % 3)), WOOLS[i])


def kitchen(kit, b):
    """The field kitchen in the south vestibule. Dinner for two hundred was at six; the pot has been scraped."""
    z = F0; b.iron("vestibule.w", 2.6, 10.6, z, F1 - 0.35, 0); b.iron("vestibule.e", -2.6, 10.6, z, F1 - 0.35, 0)
    m = b.part("court.pot", 2.75, 11.35, 3.75, 12.35, z, z + 0.95, 0, C, build="brick"); q = Pen(m, 3.25, 11.85, z)
    for i in range(8):
        a = math.pi * i / 4 + 0.2; q.at(0.40 * math.cos(a), 0.40 * math.sin(a), 0, a + math.pi / 2).box(-0.13, -0.06, 0, 0.13, 0.06, 0.24, ("block#8f867a@0.6", "brickRed#8c5140@0.6")[i % 2])
    q.disc(0, 0, 0.03, 0.34, "charred#2a2421@0.9"); q.cyl(0, 0, 0.24, 0.40, 0.28, "steel#34353a@0.7", 10, 0.40, open_=True); q.cyl(0, 0, 0.40, 0.86, 0.40, "steel#34353a@0.7", 10, 0.42, open_=True)
    q.disc(0, 0, 0.55, 0.39, "paint#6d5230@0.4", 10); q.m.lathe([(0.34, 0.5), (0.41, 0.86)], q.o, "steel#34353a@0.7", 8)
    q.cyl(0, 0, 0.84, 0.88, 0.44, "steel#4a4b50@0.6", 10, open_=True)
    q.rod((0.1, 0.05, 0.5), (0.42, 0.25, 1.12), 0.018, LUMBER, 4)
    for i in range(5): a = i * 1.9; q.rod((0.25 * math.cos(a), 0.25 * math.sin(a), 0.08), (-0.1 * math.cos(a), -0.1 * math.sin(a), 0.14), 0.02, "charred#241f1c@0.9")
    # Firewood: chair legs, tied in bundles.
    for k, (u, v, t) in enumerate(((0.85, 0.3, 0.2), (0.8, -0.15, -0.3))):
        w = q.at(u, v, 0, t)
        for i in range(6): w.rod((-0.24, -0.09 + 0.06 * (i % 3) + 0.02 * (i // 3), 0.03 + 0.055 * (i // 3)), (0.24, -0.08 + 0.055 * (i % 3), 0.03 + 0.055 * (i // 3)), 0.02, ("lumber#a07c50@0.3", "planks#6d4a2e@0.3")[i % 2], r2=0.014)
        w.bar((0, -0.13, 0.06), (0, 0.13, 0.06), 0.03, 0.12, "canvas#8d7a55@0.4")
    t = b.trestle("court.bread", 4.0, 9.0 + 1.75, 4.75, 13.0, z, 0, C); r = dice(3)
    for i in range(7): t.loaf(-0.95 + 0.17 * i, (-0.12, 0.05, -0.08)[i % 3], 0, 1.4 + 0.3 * next(r))
    t.box(0.35, -0.2, 0, 0.75, 0.12, 0.03, LUMBER); t.loaf(0.52, -0.05, 0.03, 0.3, 0.17); t.bar((0.62, 0.16, 0.005), (0.95, 0.10, 0.005), 0.03, 0.006, STEEL); t.sheets(0.95, -0.15, 0, 1, 5, 0.05)
    t = b.trestle("court.bowls", -4.75, 10.95, -4.0, 13.0, z, 0, C)
    for i in range(4):
        for k in range(3 - i % 2): t.bowl(-0.85 + i * 0.21, 0.14 - 0.24 * (i % 2), 0.045 * k)
    for i in range(5): t.mug(0.15 + 0.12 * (i % 3), -0.2 + 0.13 * (i // 3), 0, i)
    t.cyl(0.75, 0.0, 0, 0.30, 0.19, "steel#8f8f8c@0.3", 9, 0.21, top="paint#5f6a66@0.1"); t.at(0.45, 0.2).box(-0.1, -0.06, 0, 0.1, 0.06, 0.03, LINEN)
    # Side doors: shut with desks on end since the first night, as the notes on them say.
    for k in (-1, 1):
        m = b.part(f"court.bar{k}", k * 3.07 - 0.75, 13.62, k * 3.07 + 0.75, 14.3, z, z + 1.45, 0, C); q = Pen(m, k * 3.07, 13.96, z)
        q.box(-0.75, -0.3, 0, 0.75, 0.3, 0.05, WOOD, ""); q.box(-0.75, -0.32, 0.05, 0.75, -0.26, 0.74, WOOD, ""); q.box(-0.7, -0.26, 0.05, -0.64, 0.3, 0.74, WOOD, ""); q.box(0.64, -0.26, 0.05, 0.7, 0.3, 0.74, WOOD, "")
        q.box(-0.7, -0.3, 0.74, 0.72, 0.26, 0.80, "planks#94704a@0.2", ""); q.at(0, 0, 0, 0).box(-0.6, -0.24, 0.80, -0.1, 0.2, 1.42, "planks#7a5a3a@0.3", ""); q.box(0.0, -0.2, 0.80, 0.55, 0.2, 1.1, CARD); b.chair(k * 3.07 + 0.25, 13.95, z + 1.08, 0.5 + k, m=m); q.bar((-0.72, -0.36, 1.2), (0.6, -0.34, 0.3), 0.13, 0.03, LUMBER, up=(0, 1, 0), caps=True)
    for i, (x, y) in enumerate(((4.55, 9.0), (4.6, 9.45), (4.2, 9.1))): m = b.part(f"court.sack{i}", x - 0.2, y - 0.17, x + 0.2, y + 0.17, z, z + 0.5, 0, C, build="concrete"); Pen(m, x, y, z).sack(0, 0, 0, ("canvas#a5956f@0.45", "canvas#c2b48c@0.4", "canvas#9a8a68@0.45")[i], turn=0.4 * i)
    m = b.rug("court.vestibule", -1.9, 9.0, 1.9, 9.9, z, 0, material="carpet#5a4a3a@0.5"); w = b.wall(4.9, 11.95, z, E, m)
    w.box(-0.45, 0, 1.45, 0.45, 0.03, 2.25, DARKWOOD, "v-"); w.pin(-0.41, 1.49, 0.41, 2.21, "paint#25302b@0.2", 0.032)
    for i, t in enumerate(("SOUP", "BREAD", "NO SECONDS", "SORRY - B.")): w.write(t, 0, 2.05 - i * 0.165, 0.10, "paint#d8d8cc@0.1", 0.035, fit=0.78)
    q = Pen(m, -3.75, 9.35, z)  # washing up
    q.cyl(0, 0, 0, 0.32, 0.30, "steel#8f9496@0.3", 10, 0.36, top="paint#8d9890@0.1"); q.bowl(0.1, 0.05, 0.30); q.bowl(-0.12, -0.08, 0.30); q.stool(0.62, 0.1); q.bar((-0.5, 0.35, 0.0), (-0.9, 0.38, 1.3), 0.03, 0.03, LUMBER)
    b.lamp(0, 9.4, F1 - 0.35, 0.6, 1.2, "south", light=False)


def surgeon(b):
    """Room 101, the surgeon's. A sign says who may come in: everybody."""
    z = F0
    for x in (8.2, 8.8): b.stacked(x, -10.6, z, 5, math.pi)
    m = b.rug("court.101", 12.2, -4.0, 14.2, -2.4, z, 0, material="carpet#51606a@0.4")
    for i, y in enumerate((-4.9, -8.1)):
        t = b.trestle(f"court.101.table{i}", 11.6, y - 1.0, 12.35, y + 1.0, z, 0, C, 0.82, cloth=LINEN); t.box(-0.95, -0.24, 0, -0.62, 0.24, 0.09, "canvas#e4dfd2@0.15")
        if i: t.box(-0.35, -0.42, 0.004, 0.95, 0.42, 0.03, WOOLS[2]); t.box(0.1, -0.2, 0.03, 0.5, 0.15, 0.10, "canvas#ddd6c4@0.2")
    t = b.trestle("court.101.tray", 13.7, -7.0 + 0.55, 14.3, -5.1, z, 0, C, 0.8)
    for i in range(6): t.bar((-0.5 + 0.06 * i, -0.12, 0.008), (-0.5 + 0.06 * i, 0.06, 0.008), 0.012, 0.006, "steel#b9bcbd@0.1")
    t.cyl(0.05, 0, 0, 0.09, 0.14, "steel#b9bcbd@0.15", 8, 0.17, top="paint#a8b4b2@0.05"); t.bottle(0.32, -0.12, 0, "paint#5a3a1e@0.05"); t.bottle(0.42, 0.02, 0, "paint#7a8f8c@0.05"); t.roll(0.35, 0.18, 0, 0.12, 0.04, 5); t.roll(0.52, 0.16, 0, 0.12, 0.045, 5); t.candle(-0.05, 0.22, 0, 1)
    for i, x in enumerate((10.0, 12.2, 13.9)): Pen(m, x, -10.25, z).bed(0, 0, 0, math.pi / 2, i + 1, made=i == 1, seed=i)
    w = b.wall(14.77, -4.4, z, E, m); w.note(0, 1.3, ("WHO COMES IN", "EVERYBODY", "WHO IS FIRST", "WHOEVER BLEEDS"), 0.75, 0.62, "canvas#d8d0b8@0.2", 0.02, INK, 0.09); w.coat(1.1, 1.85, 5, material="canvas#dcd8ce@0.2")
    q = Pen(m, 10.75, -4.4, z); q.rod((0, 0, 0), (0, 0, 1.75), 0.016, STEEL, 4); q.bar((-0.18, 0, 0.02), (0.18, 0, 0.02), 0.03, 0.03, STEEL); q.bar((0, -0.18, 0.02), (0, 0.18, 0.02), 0.03, 0.03, STEEL); q.bar((-0.12, 0, 1.75), (0.12, 0, 1.75), 0.02, 0.02, STEEL); q.box(0.05, -0.015, 1.42, 0.17, 0.015, 1.70, "paint#c9d2cf@0.05", "")
    q = Pen(m, 9.2, -5.02, z + 0.78, math.pi / 2); q.openbook(0.1, -0.05, 0, 3.1); q.write("91 SEWN", 0.1, 0.3, 0.05, INK, 0.004, flat=True); q.mug(-0.5, 0.1); q.books(0.6, 0.1, 0, 3, 4)


def sleepers(b):
    """Room 102, the sleeping hall. Everybody was called up an hour ago; one of them made the bed first."""
    z = F0; m = b.rug("court.102", 2.2, -5.4, 5.3, -4.4, z, 0, material="carpet#5a5348@0.5")
    for i, (x, y) in enumerate(((1.35, -10.0), (2.75, -10.05), (4.1, -9.95), (5.5, -10.0), (1.4, -7.3), (2.8, -7.2), (4.2, -7.35), (3.0, -2.95), (4.6, -2.9))):
        q = Pen(m, x, y, z, (math.pi / 2 if y < -5 else -math.pi / 2) + 0.08 * ((i * 5) % 3 - 1)); q.bed(0, 0, 0, 0, i, made=i == 5, seed=i)
        if i % 3 == 0: q.boots(0.7, 0.55, 0, 0.6)
        if i % 3 == 1: q.box(-0.95, 0.42, 0, -0.6, 0.75, 0.28, WOOLS[(i + 2) % 6]); q.books(-0.4, 0.55, 0, 2, i)
    for i in range(3): b.stacked(6.7, -3.2 - i * 0.75, z, 4 + i % 2, -math.pi / 2)
    w = b.wall(0.08, -4.6, z, W, m)
    for i, (u, t) in enumerate(((-0.9, 2), (-0.45, 4), (0.05, 0), (0.9, 3))): w.coat(u, 1.8, t, 0.8 + 0.08 * (i % 3))
    Pen(m, 3.4, -5.0, z).candle(0, 0, 0.02, 0, lit=False, tall=0.02); Pen(m, 3.3, -4.9, z + 0.022).openbook(0.25, 0.05, 0, 0.6)


def quiet(b):
    """Room 103. Nobody has been in here since the last examination."""
    z = F0
    for r in range(4):
        for k in (-1.6, -0.75, 0.75, 1.6): b.chair(-6.2 + 1.9 + r * 1.05, -6.45 + k, z, math.pi / 2, tablet=True)
    w = b.wall(-7.32, -6.45, z, W)
    for i, t in enumerate(("FINAL EXAM", "TWO HOURS. BREATHE.", "THEN GO HOME")): w.write(t, 1.0, 1.95 - i * 0.24, 0.15, "paint#2b3f66@0.05", 0.11, fit=3.0)
    q = b.pen(-4.3 + 1.05, -7.2, z + 0.455, math.pi / 2); q.box(-0.18, -0.12, 0, 0.2, 0.16, 0.10, WOOLS[1]); q.bar((0.1, 0.1, 0.1), (0.25, 0.18, -0.2), 0.12, 0.03, WOOLS[1])  # one scarf left behind
    q = b.pen(-5.6, -5.0, z + 0.78, math.pi / 2); q.sheets(0.2, 0, 0, 5, 3, 0.03); q.mug(-0.4, 0.15, 0, 2); q.cyl(-0.6, 0, 0, 0.12, 0.04, "paint#54685a@0.1", 6); q.bunch(-0.6, 0, 0, 3, 0.03, 0.18, INK)


def arms(b):
    """Room 104. Everyone who comes to court leaves the stick here and gets a number. Tonight the shelves are full: nobody asked for one back."""
    z = F0; m = b.rug("court.104", -12.6, -4.6, -10.0, -2.3, z, 0, material="carpet#4d4a40@0.5")
    for k, (x0, y0, y1) in enumerate(((-9.2, -9.6, -7.2), (-9.2, -6.6, -4.2), (-13.1, -10.2, -8.0))):
        t = b.trestle(f"court.104.table{k}", x0, y0, x0 + 0.8, y1, z, 0, C, 0.72)
        for i in range(8):
            u = -1.0 + i * 0.28; v = 0.04 * ((i * 3) % 4)
            if (i + k) % 4 == 3: t.rod((u, -0.38, 0.03), (u + 0.06, 0.05, 0.035), 0.03, "planks#b08a58@0.2", 5); t.rod((u + 0.06, 0.05, 0.035), (u + 0.09, 0.36, 0.035), 0.018, "planks#b08a58@0.2", 4)
            elif (i + k) % 4 == 1: t.rod((u, -0.45 + v, 0.02), (u, 0.42, 0.02), 0.013, LUMBER, 4); t.bar((u - 0.02, 0.42, 0.02), (u + 0.16, 0.45, 0.02), 0.05, 0.02, INK, caps=True)
            else: t.stick((u, -0.55 + v, 0.03), (u + 0.05, 0.25 + v, 0.03), ("paint#d9d4c8@0.2", "paint#8a2f35@0.2", "paint#3d5468@0.2")[i % 3])
            t.flat(u - 0.03, -0.30 + v, u + 0.03, -0.24 + v, 0.052, PAPER, 0.2)
    w = b.wall(-14.77, -4.8, z, W, m); w.box(-1.3, 0, 1.0, 1.3, 0.04, 1.08, LUMBER, "v-"); w.box(-1.3, 0, 0.35, 1.3, 0.04, 0.43, LUMBER, "v-")
    for i in range(9): u = -1.2 + i * 0.3; w.stick((u, 0.16, 0.02), (u + 0.02 * (i % 3), 0.09, 1.2 + 0.05 * (i % 2)), ("paint#d9d4c8@0.2", "paint#3d5468@0.2", LUMBER)[i % 3]) if i != 5 else w.rod((u, 0.2, 0.0), (u, 0.07, 1.35), 0.016, LUMBER, 4)
    w.note(0, 1.55, ("STICK IN", "NUMBER OUT"), 0.6, 0.36, "canvas#cdbb95@0.2", -0.02, RED, 0.10)
    for x, n in ((-11.6, 4), (-12.7, 3)): Pen(m, x, -10.75, z).cyl(0, 0, 0, 0.55, 0.22, "planks#7a5a3a@0.4", 8, 0.25, open_=True); Pen(m, x, -10.75, z).bunch(0, 0, 0.05, 2 * n, 0.24, 1.3, LUMBER)
    b.stacked(-8.0, -10.7, z, 5, math.pi); b.stacked(-8.6, -10.7, z, 4, math.pi)
    q = Pen(m, -13.0, -4.8 + 1.43, z + 0.78, math.pi / 2)
    for i in range(10): q.flat(-0.55 + (i % 5) * 0.11, -0.12 + i // 5 * 0.14, -0.47 + (i % 5) * 0.11, -0.03 + i // 5 * 0.14, 0.004, PAPER, 0.1 * (i % 3))
    q.openbook(0.35, 0, 0, 0.1, 0.18)


def advising(b):
    """The Advising Center: four people who meant to be back on January 5."""
    z = F0; top = z + 0.75
    # One who grows things. The radiator has been off since the nineteenth.
    q = b.pen(18.2, 7.6, top); q.plant(-0.62, 0.05, 0, 0.5, 0.9, 3); q.plant(-0.35, 0.2, 0, 0.3, 0.6, 5, 5); q.mug(0.35, -0.2, 0, 0); b.pen(17.0, 9.6, z).plant(0, 0, 0, 1.0, 0.75, 9, 9); b.pen(16.9, 7.5, z + 1.08).plant(0, -0.9, 0, 0.45, 0.95, 4); q.write("WATER ME", -0.3, -0.25, 0.035, INK, 0.004, flat=True)
    # One with grandchildren and cold feet.
    q = b.pen(21.6, 7.6, top); [q.photo(-0.66 + i * 0.17, 0, 0.12 - 0.05 * (i % 2), tone=i) for i in range(4)]; q.sheets(0.45, -0.1, 0, 2, 4, 0.06); b.pen(21.0, 8.3, z).heater(0, 0, 0, 0.3); b.pen(21.6, 8.35, z + 0.455).box(-0.2, -0.2, 0, 0.2, 0.2, 0.05, WOOLS[1])
    # One who never threw a paper away.
    q = b.pen(18.2, 11.4, top); [q.books(-0.62 + i * 0.27, -0.08 + 0.1 * (i % 2), 0, 4 + i % 3, i + 2) for i in range(4)]; q.books(0.62, 0.1, 0, 7, 9); [b.pen(17.0, 11.2 + i * 0.4, z).books(0, 0, 0, 8 - i, 20 + i) for i in range(3)]; q.sheets(0.1, -0.2, 0, 4, 8, 0.15)
    # One who left on time: a clear desk, a drawing of a boat, a pen laid straight.
    q = b.pen(21.6, 11.4, top, math.pi); q.bar((0.1, 0.1, 0.006), (0.25, 0.1, 0.006), 0.012, 0.01, INK); q.photo(-0.6, 0, -0.1, tone=0)
    w = b.wall(21.0, 4.93, z, S); w.poster(0, 1.3, 0.66, 0.9, "paint#31536b@0.1", lambda p, u, h, a, c, v: (p.shape([(u - 0.2, h + 0.38), (u + 0.2, h + 0.38), (u + 0.13, h + 0.28), (u - 0.13, h + 0.28)], "paint#e6dfcc@0.1", v), p.shape([(u - 0.01, h + 0.42), (u + 0.17, h + 0.42), (u - 0.01, h + 0.76)], "paint#e6dfcc@0.1", v), p.shape([(u - 0.04, h + 0.42), (u - 0.15, h + 0.42), (u - 0.04, h + 0.68)], "paint#c9a24a@0.1", v)), ("CHANGE COURSE", "UNTIL JAN 20"), PAPER, 0.05, DARKWOOD)
    w = b.wall(18.6, 4.93, z, S); w.coat(0, 1.8, 3, 1.05); w.coat(0.42, 1.8, 0, 0.6); w.note(-0.7, 1.3, ("BIKE GROUP", "SUNDAYS", "NO HILLS"), 0.26, 0.34, "paint#d8c07a@0.12", 0.05); w.note(-1.05, 1.42, ("LOST CAT", "IS NOT LOST"), 0.24, 0.22, "paint#b9ccd0@0.1", -0.06)
    c = b.pen(16.9, 7.5, z + 1.08, math.pi / 2); c.sheets(0.6, 0, 0, 6, 2, 0.05); c.write("NEXT: 64", 0.1, -0.12, 0.07, INK, 0.004, flat=True, fit=0.5); c.cyl(-0.35, 0.1, 0, 0.05, 0.05, BRASS, 7, 0.02)
    # Since the king: his recruiting table never needed more than the counter.
    m = b.rug("court.advising", 19.0, 9.0, 20.8, 10.1, z, 0, material="carpet#5a4a3a@0.4"); c = Pen(m, 16.9, 7.5, z + 1.08, math.pi / 2); w = b.wall(14.93, 9.4, z, W, m); w.note(0, 1.3, ("NAME", "TRADE", "CAN YOU COOK"), 0.55, 0.5, "canvas#cdbb95@0.2", 0.03, RED, 0.10); Pen(m, 19.9, 9.6, z + 0.022).roll(0, 0.1, 0, 0.6, 0.11, 2, 0.4)


def muster(b):
    """The conference room. The rolls of the king's houses, on a table made for budget meetings."""
    z = F0; top = z + 0.76
    m = b.rug("court.muster", 18.4, -8.6, 21.0, -6.9, z, 0, material="carpet#6b2a2c@0.4", border="carpet#b59a5a@0.4"); q = Pen(m, 19.7, -10.4, top)
    for i, u in enumerate((-1.6, -0.8, 0.0, 0.8, 1.6)):
        v = 0.36 if i % 2 else -0.32; q.openbook(u, v, 0, 0.0 if i % 2 else math.pi, 0.24); q.candle(u + 0.4, -v * 0.5, 0, i, lit=i in (1, 2))
        if i != 2: q.write(("COOKS", "PORTERS", "", "SCRIBES", "DRUMS")[i], u, v + (0.27 if i % 2 else 0.2), 0.05, RED, 0.004, flat=True)
    q.mug(-1.2, 0.5, 0, 2); q.bottle(1.25, 0.05); q.cyl(0.25, -0.5, 0, 0.03, 0.03, "paint#8a2020@0.1", 6); q.sheets(0.0, 0.45, 0, 4, 6, 0.2)
    w = b.wall(20.6, -4.93, z, N, m); w.banner(1.5, 2.9, 0, 3.6); w = b.wall(18.0, -4.93, z, N, m)
    for i, (t, n) in enumerate((("COOKS", 14), ("PORTERS", 31), ("ARCHERS", 26), ("DRUMS", 9), ("GONE HOME", 40))): w.write(t, 0.55, 2.2 - i * 0.2, 0.10, INK if i < 4 else RED, 0.03, centre=False, fit=0.9); w.write(str(n), -0.55, 2.2 - i * 0.2, 0.10, INK if i < 4 else RED, 0.03)
    w.pin(-0.85, 1.28, 0.75, 2.42, "canvas#cdbb95@0.25", 0.024, 0.01)


def newsroom(b):
    """The student paper. The last front page was set on the thirtieth and never printed."""
    z = F0; top = z + 0.75; b.iron("news.iron", 8.45, 7.15, z, F1 - 0.35, 0)
    r = dice(12); q = b.pen(7.0, 5.6, top); q.sheets(0.1, -0.2, 0, 5, 1, 0.2); q.mug(0.62, -0.2, 0, 1); q.mug(0.7, -0.05, 0, 3); q.mug(0.55, 0.0, 0, 0)
    q = b.pen(9.9, 5.6, top); q.books(-0.6, 0, 0, 5, 3); q.photo(-0.35, 0, 0.2, tone=1); q = b.pen(12.8, 5.6, top); q.plant(-0.6, 0.1, 0, 0.4, 1.0, 6, 6); q.box(0.35, -0.3, 0, 0.75, -0.02, 0.07, CARD)
    q = b.pen(7.0, 8.6, top, math.pi); q.openbook(0.1, 0.05, 0, 0.2); q.bottle(-0.6, 0.1); q = b.pen(9.9, 8.6, top, math.pi); q.sheets(0.2, 0, 0, 6, 9, 0.22); q = b.pen(12.8, 8.6, top, math.pi); q.write("GONE TO SEE", 0.05, 0.1, 0.07, INK, 0.006, flat=True); q.write("FOR MYSELF", 0.05, 0.0, 0.07, INK, 0.006, flat=True)
    # The page wall: eight pages in thumbnail, the front page large.
    w = b.wall(5.06, 7.15, z, W)
    for i in range(8):
        u, h = -1.75 + (i % 4) * 0.42, 1.95 - i // 4 * 0.58; w.pin(u - 0.17, h, u + 0.17, h + 0.5, PAPER, 0.006, 0.02 * ((i * 3) % 3 - 1)); w.pin(u - 0.14, h + 0.40, u + 0.14, h + 0.46, INK, 0.009); w.pin(u - 0.14 + 0.15 * (i % 2), h + 0.2, u - 0.01 + 0.15 * (i % 2), h + 0.36, "paint#8a867c@0.1", 0.009)
        for k in range(4): w.pin(u - 0.14 + 0.15 * ((i + 1) % 2), h + 0.33 - k * 0.04, u - 0.01 + 0.15 * ((i + 1) % 2), h + 0.345 - k * 0.04, "paint#7a766c@0.1", 0.009); w.pin(u - 0.14, h + 0.15 - k * 0.035, u + 0.14, h + 0.162 - k * 0.035, "paint#7a766c@0.1", 0.009)
    u = 0.75; w.pin(u - 0.5, 1.22, u + 0.5, 2.62, PAPER, 0.006); w.print("THE UNIVERSITY STAB", u, 2.45, 0.09, INK, 0.009, fit=0.95, font="serif"); w.pin(u - 0.46, 2.415, u + 0.46, 2.42, INK, 0.009); w.print("WHO ASKED", u, 2.22, 0.12, INK, 0.009, fit=0.94); w.print("FOR A KING", u, 2.05, 0.12, INK, 0.009, fit=0.94)
    w.pin(u - 0.44, 1.55, u + 0.12, 1.98, "paint#a9a294@0.1", 0.009); w.shape([(u - 0.38, 1.6), (u + 0.06, 1.6), (u + 0.06, 1.72), (u - 0.02, 1.72), (u - 0.02, 1.9), (u - 0.08, 1.72), (u - 0.24, 1.72), (u - 0.30, 1.9), (u - 0.30, 1.72), (u - 0.38, 1.72)][:4], "paint#4a463e@0.1", 0.012)
    for k in (-0.30, -0.02): w.shape([(u + k - 0.06, 1.72), (u + k + 0.06, 1.72), (u + k, 1.93)], "paint#4a463e@0.1", 0.012)
    for k in range(9): w.pin(u + 0.17, 1.95 - k * 0.045, u + 0.44 - 0.05 * (k % 3), 1.965 - k * 0.045, "paint#7a766c@0.1", 0.009); w.pin(u - 0.44, 1.49 - k * 0.03, u - 0.02, 1.50 - k * 0.03, "paint#7a766c@0.1", 0.009); w.pin(u + 0.02, 1.49 - k * 0.03, u + 0.44 - 0.06 * (k % 2), 1.50 - k * 0.03, "paint#7a766c@0.1", 0.009)
    w = b.wall(14.77, 9.3, z, E); w.coat(0, 1.8, 2, 0.8)
    m = b.rug("court.news", 9.2, 2.3, 11.0, 3.3, z, 0, material="carpet#4a4a44@0.4"); w = b.wall(5.06, 7.15, z, W, m); w.note(1.12, 1.18, ("NOT FALSE", "NOT TODAY", "- THE KING"), 0.42, 0.4, "canvas#cdbb95@0.2", -0.06, RED, 0.08, 0.016)


def lab(b):
    """Lab 106. Somebody has covered every screen with a cloth, the way mirrors are covered in a house where one has died."""
    z = F0; r = dice(77); b.iron("lab.iron", -10.15, 2.55, z, F1 - 0.35, 0)
    for k in range(3):
        for i in range(6):
            q = b.pen(-11.2 + k * 2.1, 3.8 + i * 1.02, z + 0.75, math.pi / 2)
            if (k, i) == (1, 4): q.box(-0.26, -0.02, 0.12, 0.26, 0.02, 0.45, "paint#15171a@0.05", ""); q.box(-0.08, -0.1, 0, 0.08, 0.1, 0.13, STEEL)  # one is bare
            else: q.shroud(0.5, 0.10, 0.44, seed=k * 6 + i, cloth=("canvas#cfc7b4@0.3", "canvas#c2bfb4@0.3", "canvas#d6cbb0@0.35")[(i + k) % 3])
            if (i * 5 + k) % 3 == 0: b.chair(-10.55 + k * 2.1, 3.8 + i * 1.02, z, -math.pi / 2 + 0.3 * (next(r) - 0.5), "paint#2b2b2e@0.1")
    w = b.wall(-9.9, 1.66, z, S); w.note(1.0, 1.35, ("106A", "NO DRINKS", "NOT EVEN YOU"), 0.36, 0.4, PAPER, 0.02, INK, 0.07); w.note(-1.6, 1.4, ("POWER CUT", "BY ORDER"), 0.4, 0.26, "paint#d8c07a@0.12", -0.04, RED, 0.07)


def stores(b):
    """The north-east corner: the quartermaster's store, round the foot of the contractor's stair."""
    z = F0
    for k, (y0, y1, seed) in enumerate(((-9.6, -7.6, 2), (-7.2, -5.6, 5))):
        m = b.part(f"court.store{k}", -15.65, y0, -15.05, y1, z, z + 1.95, 0, C); q = Pen(m, -15.35, (y0 + y1) / 2, z, math.pi / 2); w = (y1 - y0) / 2; r = dice(seed)
        for e in (-w + 0.03, w - 0.03):
            for v in (-0.26, 0.26): q.box(e - 0.025, v - 0.025, 0, e + 0.025, v + 0.025, 1.95, STEEL)
        for i, h in enumerate((0.12, 0.70, 1.28, 1.86)):
            q.box(-w, -0.29, h, w, 0.29, h + 0.03, STEEL, ""); u = -w + 0.25
            while u < w - 0.2 and i < 3:
                t = next(r)
                if t < 0.35: q.roll(u, 0.02, h + 0.03, 0.36, 0.12, int(next(r) * 6), math.pi / 2)
                elif t < 0.6: q.box(u - 0.17, -0.2, h + 0.03, u + 0.17, 0.2, h + 0.22 + 0.2 * next(r), CARD)
                elif t < 0.85:
                    for j in range(4): q.cyl(u - 0.1 + 0.2 * (j % 2), -0.1 + 0.2 * (j // 2), h + 0.03, h + 0.16, 0.05, ("steel#b9bcbd@0.2", "paint#8a3a2a@0.2", "paint#c9a24a@0.2")[j % 3], 6)
                u += 0.42
    lid = b.crate("court.store.crate0", -17.9, -7.0, -17.0, -6.3, z, 0.62, 0, C, mark="CANDLES"); lid.box(-0.35, -0.2, 0, 0.0, 0.1, 0.18, CARD); [lid.rod((0.08 + 0.05 * i, -0.12, 0.02), (0.1 + 0.05 * i, 0.14, 0.02), 0.013, WAX, 4) for i in range(5)]
    lid = b.crate("court.store.crate1", -16.9, -13.6, -16.0, -12.7, z, 0.8, 0, C, mark="SOCKS"); lid.box(-0.3, -0.3, 0, 0.3, 0.3, 0.32, CARD); lid.sheets(0.0, 0.0, 0.32, 1, 3, 0.02)
    lid = b.crate("court.store.crate2", -16.9, -12.6, -16.2, -11.9, z, 0.55, 0, C, mark="ROPE")
    q = b.pen(-19.2, -5.6, z)
    for i in range(2): b.stacked(-20.6 - i * 0.6, -5.7, z, 4 + i, 0.0)
    m = b.rug("court.stores", -18.6, -9.6, -16.6, -8.2, z, 0, material="carpet#4d4a40@0.5"); t = b.trestle("court.stores.desk", -19.6, -9.4, -18.9, -7.8, z, 0, C); t.openbook(0.1, 0, 0, 0.05, 0.22); t.candle(0.5, 0.15, 0, 3); t.mug(-0.4, -0.1, 0, 4); t.write("OWED: 60 SOCKS", -0.1, -0.28, 0.05, INK, 0.004, flat=True); Pen(m, -20.0, -8.6, z).stool(0, 0)


def contractor(kit, b):
    """The new fire stair in the north-east corner, half built since the summer: two flights of planks to the second floor, two more to
    the attic. The third way up, and the holes in the floors are the contractor's."""
    plain = {"tread": "lumber#a58a5e@0.35", "riser": "lumber#94784e@0.4", "rail": {"top": LUMBER, "bars": LUMBER, "steel": True}}
    S, R = b.stairs, b.rail; mid = F0 + 2.475
    S("ne.a", (-18.8, -11.95, F0), (-22.4, -11.95, mid), 1.2, 0, steps=14, open_sides=(-1, 1), **plain)
    p = kit.slab("ne.land", -23.75, -13.88, -22.4, -11.32, mid, 0.18, "woodFloor", 1, plain["tread"], LUMBER, edge=LUMBER); b.floors.append((-23.75, -13.88, -22.4, -11.32, mid, p))
    for x in (-23.68, -22.47):
        for y in (-13.81, -11.39): c = kit.panel(f"ne.post{x}{y}", "column", "woodPost", (x, y, (F0 + mid - 0.18) / 2), 0, 0, (0.12, mid - 0.18 - F0, 0.12), 0); c.mesh((0, 0, 0), True).box((x - 0.06, y - 0.06, F0), (x + 0.06, y + 0.06, mid - 0.18), LUMBER, "z- z+")
    R("ne.landr", (-23.7, -13.85), (-23.7, -11.35), mid, 1, rail=plain["rail"])
    S("ne.b", (-22.4, -13.25, mid), (-18.8, -13.25, F1), 1.2, 1, steps=14, open_sides=(-1, 1), supports="ne.land", **plain)
    R("ne.r1", (-22.4, -12.57), (-18.85, -12.57), F1, 1, rail=plain["rail"]); R("ne.r2", (-22.43, -13.95), (-22.43, -12.6), F1, 1, rail=plain["rail"])
    # Second floor to attic: the plain stair of the south-west room, turned about.
    S("ne.c", (-22.9, -5.95, F1), (-18.4, -5.95, 8.41), 1.2, 1, steps=17, open_sides=(-1, 1), **plain)
    for k, y in enumerate((-5.45, -7.75)):
        for x in (-17.1, -18.3): c = kit.panel(f"ne.post2{k}{x}", "column", "woodPost", (x, y, (F1 + 8.21) / 2), 0, 0, (0.14, 8.21 - F1, 0.14), 1); c.mesh((0, 0, 0), True).box((x - 0.07, y - 0.07, F1), (x + 0.07, y + 0.07, 8.21), LUMBER, "z- z+")
    p = kit.slab("ne.land2", -18.4, -7.85, -17.0, -5.35, 8.41, 0.2, "woodFloor", 2, plain["tread"], LUMBER, edge=LUMBER); b.floors.append((-18.4, -7.85, -17.0, -5.35, 8.41, p))
    S("ne.d", (-18.4, -7.25, 8.41), (-22.9, -7.25, F2), 1.2, 2, steps=16, open_sides=(-1, 1), supports="ne.land2", **plain)
    R("ne.r3", (-22.9, -5.32), (-17.0, -5.32), F2, 2, rail=plain["rail"]); R("ne.r4", (-22.9, -7.88), (-17.0, -7.88), F2, 2, rail=plain["rail"]); R("ne.r5", (-16.97, -7.85), (-16.97, -5.35), F2, 2, rail=plain["rail"]); R("ne.r6", (-17.03, -7.85), (-17.03, -5.35), 8.41, 2, rail=plain["rail"])
    w = b.pen(-18.2, -12.6, F0, -math.pi / 2); w.rod((0, 0, 0), (0, 0, 1.35), 0.03, LUMBER, 4); w.box(-0.36, 0.02, 1.0, 0.36, 0.05, 1.5, "paint#e2a62c@0.2", ""); w.write("NEW FIRE STAIR", 0, 1.34, 0.08, INK, 0.056, fit=0.66, lean=0, wobble=0); w.write("OPENS IN MARCH", 0, 1.21, 0.07, INK, 0.056, fit=0.6, lean=0, wobble=0); w.write("WATCH YOUR HEAD", 0, 1.08, 0.07, INK, 0.056, fit=0.6, lean=0, wobble=0)


def music(b):
    """The south-east corner: the music room. The king's drums were borrowed here, and the piano was too heavy to go."""
    z = F0
    def piano(m, w, d, h):
        q = Pen(m, 0, 0, -h / 2, 0.0); q.box(-w / 2, -d / 2, 0, w / 2, d / 2 - 0.28, h, DARKWOOD); q.box(-w / 2, d / 2 - 0.28, 0.55, w / 2, d / 2, 0.72, DARKWOOD, ""); q.flat(-w / 2 + 0.06, d / 2 - 0.2, w / 2 - 0.06, d / 2 - 0.03, 0.724, "paint#e8e2d2@0.1")
        for i in range(22):
            if i % 7 not in (2, 6): q.box(-w / 2 + 0.1 + i * 0.06, d / 2 - 0.2, 0.724, -w / 2 + 0.125 + i * 0.06, d / 2 - 0.10, 0.738, INK)
        for k in (-1, 1): q.box(k * (w / 2 - 0.06) - 0.05, d / 2 - 0.12, 0, k * (w / 2 - 0.06) + 0.05, d / 2 - 0.02, 0.55, DARKWOOD)
        q.face([(-0.3, -0.03, h - 0.42), (0.3, -0.03, h - 0.42), (0.3, -0.06, h - 0.1), (-0.3, -0.06, h - 0.1)], PAPER, (0, 1, 0.1))
        for i in range(5): q.face([(-0.26, -0.025 - 0.0 * i, h - 0.38 + i * 0.05), (0.26, -0.025, h - 0.38 + i * 0.05), (0.26, -0.026, h - 0.372 + i * 0.05), (-0.26, -0.026, h - 0.372 + i * 0.05)], INK, (0, 1, 0))
    b.solid("music.piano", -20.9, 5.0 + 0.02, -19.4, 5.72, z, z + 1.22, 0, DARKWOOD, fill=piano); b.pen(-20.1, 6.15, z).stool(0, 0, 0, 0.5, 0.2, DARKWOOD); b.pen(-19.7, 5.25, z + 1.22).box(-0.05, -0.04, 0, 0.05, 0.04, 0.2, DARKWOOD, top=None)
    r = dice(6)
    for i in range(9):  # stands in two curves, chairs behind them
        a = math.pi * (0.15 + 0.7 * (i % 5 + (0.5 if i > 4 else 0)) / 4.6); R = 2.3 + 1.4 * (i > 4); x, y = -20.0 + R * math.cos(a), 6.9 + R * math.sin(a); q = b.pen(x, y, z, a + math.pi / 2)
        q.rod((0, 0, 0), (0, 0, 0.95), 0.012, INK); [q.rod((0, 0, 0.18), (0.22 * math.cos(k * 2.1), 0.22 * math.sin(k * 2.1), 0.0), 0.009, INK) for k in range(3)]; q.both([(-0.24, 0.02, 0.92), (0.24, 0.02, 0.92), (0.24, -0.10, 1.2), (-0.24, -0.10, 1.2)], INK, (0, 1, 0.3))
        if i % 3 == 0: q.face([(-0.2, 0.03, 0.95), (0.02, 0.03, 0.95), (0.02, -0.08, 1.2), (-0.2, -0.08, 1.2)], PAPER, (0, 1, 0.3)); q.face([(-0.2, 0.025, 0.95), (0.02, 0.025, 0.95), (0.02, -0.085, 1.2), (-0.2, -0.085, 1.2)], PAPER, (0, -1, -0.3))
        if i % 2 == 0: b.chair(x + 0.7 * math.cos(a), y + 0.7 * math.sin(a), z, a - math.pi / 2)
    w = b.wall(-14.93, 8.6, z, E); w.box(-0.5, 0, 1.2, 0.5, 0.03, 1.9, DARKWOOD, "v-"); w.pin(-0.46, 1.24, 0.46, 1.86, "paint#25302b@0.2", 0.032)
    for i, t in enumerate(("SCALES", "ARE NOT", "A PUNISHMENT")): w.write(t, 0, 1.70 - i * 0.18, 0.10, "paint#d8d8cc@0.1", 0.035, fit=0.86)
    for i, x in enumerate((-16.2, -15.55)): b.shelf(f"music.shelf{i}", x - 0.3, 13.75, x + 0.3, 14.1, z, 1.5, 0, face=(0, -1), seed=40 + i)
    q = b.pen(-16.0, 12.6, z)  # two rings in the dust where the kettledrums stood
    for k in (0, 1): q.disc(-0.45 * k, -0.9 * k, 0.004, 0.36, "carpet#8a8276@0.1", 10)

