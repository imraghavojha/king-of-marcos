"""What stands in and round the information booth, and the toll post the army makes of it."""
import math

import plant as pl
import signs
from heraldry import sandbags, standard
from modern import carton, office_chair
from plant import BLACK, BRASS, GREEN, GREY, IRON, PAPER, RED, STEEL, WHITE, WOOD, YELLOW, put
from shell import rnd
from shops import embers, monitor, mug, papers

PI = math.pi; X, Y0, Y1 = 1.32, -1.7, 1.69; MAROON = "paint#6a2329@0.25"


def inside(h, F):
    kit, b = h.kit, h.inside; TOP = F + 0.91
    def counter(m, w, d, hh):
        q = -hh / 2; T = "planks#a5793f@0.25"; m.box((-w / 2, d / 2 - 0.03, q), (w / 2, d / 2, hh / 2 - 0.04), "planks#8a6840@0.3", "z- z+")
        for u in (-w / 2, -0.52, 0.5, w / 2 - 0.03): m.box((u, -d / 2, q), (u + 0.03, d / 2 - 0.03, hh / 2 - 0.04), "planks#8a6840@0.3", "z- z+")
        for k in range(3): z = hh / 2 - 0.08 - (k + 1) * 0.2; m.box((0.54, -d / 2 - 0.015, z), (w / 2 - 0.04, -d / 2, z + 0.185), "planks#96713f@0.3", "y+"); m.box((0.88, -d / 2 - 0.035, z + 0.12), (1.0, -d / 2 - 0.015, z + 0.135), STEEL)
        m.box((0.54, -d / 2 + 0.02, q + 0.05), (w / 2 - 0.04, -d / 2 + 0.03, hh / 2 - 0.68), BLACK)
        m.box((-w / 2 + 0.03, -d / 2 + 0.02, q + 0.42), (-0.52, d / 2 - 0.03, q + 0.44), T); r = rnd(6)
        for z in (q + 0.02, q + 0.44):  # stacks of leaflets
            u = -w / 2 + 0.08
            while u < -0.7: t = 0.08 + 0.16 * next(r); m.box((u, -d / 2 + 0.06, z), (u + 0.15, -d / 2 + 0.28, z + t), (PAPER, "paint#c9d2c0@0.1", "paint#d9c48a@0.1", "paint#c7a29a@0.1")[int(next(r) * 4)], "z-"); m.box((u - 0.002, -d / 2 + 0.058, z + t * 0.4), (u + 0.152, -d / 2 + 0.282, z + t * 0.4 + 0.015), MAROON); u += 0.19
    put(kit, "counter", -0.85, 0.0, 2.7, 0.5, F, 0.91, 0, (1, 0), counter); m = kit.slab("countertop", -1.1, -1.36, -0.57, 1.36, TOP, 0.04, "woodDoor", 0, "planks#a5793f@0.25", "planks#8a6840@0.3", kind="parapet", edge="planks#8a6840@0.3", supports="counter").mesh((0, 0, 0), True); z = TOP
    monitor(m, -0.95, 0.95, z, PI / 2 - 0.25, True); m.box((-0.76, 0.75, z), (-0.62, 1.15, z + 0.02), BLACK, "z-"); mug(m, -0.75, 0.48, z, MAROON); papers(m, -0.82, 0.1, z, 5, 5)
    m.box((-1.02, 1.32, z), (-0.8, 1.46, z + 0.06), "paint#2b2f33@0.2", "z-"); m.tube((-1.0, 1.36, z + 0.075), (-0.82, 1.36, z + 0.075), 0.022, "paint#2b2f33@0.2", 8); [m.box((-0.99 + i * 0.05, 1.41, z + 0.06), (-0.96 + i * 0.05, 1.44, z + 0.066), PAPER) for i in range(4)]
    for j in range(2):  # leaflets for the hand, beside the hatch
        for i in range(4): y = -0.62 - i * 0.13; m.box((-1.08 + j * 0.07, y - 0.055, z + 0.02), (-1.05 + j * 0.07, y + 0.055, z + 0.24 - j * 0.08), ("paint#7d9a5a@0.1", "paint#c9a24a@0.1", "paint#5d7f9a@0.1", MAROON, PAPER)[(i * 2 + j) % 5])
    m.box((-1.1, -1.08, z), (-0.94, -0.55, z + 0.05), "planks#6d4f30@0.25", "z-")
    m.box((-1.0, -1.45, z), (-0.76, -1.2, z + 0.13), "paint#3f5648@0.3", "z-"); m.box((-0.94, -1.35, z + 0.13), (-0.82, -1.3, z + 0.15), STEEL)  # cash box
    m.lathe([(0.05, 0), (0.055, 0.015), (0.045, 0.03), (0.012, 0.05), (0.012, 0.065), (0, 0.065)], (-0.95, -0.28, z), BRASS, 14)
    m.lathe([(0.05, 0), (0.06, 0.07), (0.05, 0.07), (0, 0.06)], (-0.98, 0.28, z), "paint#8a5a40@0.3", 10); [m.lathe([(0.1 - i * 0.022, 0.07 + i * 0.055), (0.0, 0.17 + i * 0.055)], (-0.98, 0.28, z), "canvas#3f6a40@0.2", 9) for i in range(4)]; [m.lathe([(0, -0.012), (0.012, 0), (0, 0.012)], (-0.98 + (0.085 - i * 0.012) * math.cos(i * 2.2), 0.28 + (0.085 - i * 0.012) * math.sin(i * 2.2), z + 0.085 + i * 0.033), ("paint#ff5a3c@0!0.9", "paint#ffc23c@0!0.9")[i % 2], 5) for i in range(6)]
    m.box((-0.98, -1.1, z), (-0.8, -0.82, z + 0.17), "paint#5b3a26@0.25", "z-"); [m.tube((-0.8, -1.03 + i * 0.13, z + 0.09), (-0.795, -1.03 + i * 0.13, z + 0.09), 0.045 if i == 0 else 0.03, GREY, 10) for i in range(2)]; m.tube((-0.95, -0.85, z + 0.17), (-1.0, -0.6, z + 0.5), 0.004, STEEL, 4)
    office_chair(b, -0.28, 0.3, F, 2.7, "canvas#5b2230@0.35")
    # The heater glows in the knee space.
    q = b.on(-0.8, 0, F); q.box((-0.95, -0.2, F + 0.03), (-0.8, 0.22, F + 0.42), "paint#c9c4b4@0.3"); q.box((-0.805, -0.17, F + 0.08), (-0.795, 0.19, F + 0.37), "paint#2a2220@0.3"); [q.tube((-0.788, -0.16, F + 0.13 + i * 0.09), (-0.788, 0.18, F + 0.13 + i * 0.09), 0.009, "paint#ff7a30@0!1.6", 6) for i in range(3)]; [q.tube((-0.775, -0.15 + i * 0.06, F + 0.08), (-0.775, -0.15 + i * 0.06, F + 0.37), 0.003, STEEL, 3, caps=False) for i in range(6)]; kit.light((-0.55, 0.0, F + 0.3), "#ff8a45", 160, 3, "room")
    # The back wall: the map of the campus, keys, a coat; by the doors a clock and the calendar.
    m, at, r = b.hung(1.12, -0.82, F + 1.0, (-1, 0), 1.36, 1.02, MAROON, signs.PAPER); ox, _, oz = kit.info["origin"]; signs.campus_map(m, lambda u, v, o=0.0: at(u, v, o + 0.032), (-1, 0, 0), r, 1.36, 1.02, (ox, oz))
    m = b.on(1, 0, F); m.box((1.095, -0.1, F + 1.15), (1.12, 0.11, F + 1.75), WOOD)
    for j in range(4):
        for i in range(2): y, zz = -0.045 + i * 0.1, F + 1.68 - j * 0.14; m.tube((1.095, y, zz), (1.07, y, zz), 0.004, BRASS, 5); (i * 3 + j) % 4 and (m.box((1.072, y - 0.012, zz - 0.07), (1.077, y + 0.012, zz - 0.005), BRASS), m.box((1.07, y - 0.018, zz - 0.11), (1.079, y + 0.018, zz - 0.07), (RED, YELLOW, GREEN, WHITE)[(i + j) % 4]))
    m.box((1.09, 0.22, F + 0.12), (1.12, 1.38, F + 0.7), WHITE); [m.box((1.06, 0.26 + i * 0.1, F + 0.14), (1.09, 0.33 + i * 0.1, F + 0.68), WHITE) for i in range(11)]; b.clock(-0.55, 1.49, F, (0, -1), high=2.47, r=0.1); b.poster(-0.04, -1.5, F, (0, 1), ("DEC",), ("2026", "26"), 0.2, 0.42, low=1.3)
    m.box((0.2, Y0 + 0.75, F), (1.05, Y0 + 1.25, F + 0.012), "carpet#3d3a36@0.6", "z-"); b.waste(-0.4, 1.3, F); m = b.on(-0.4, -1.2, F); carton(m, -0.38, -1.25, F, 0.34, 0.3, 0.28, 0.1); carton(m, -0.37, -1.25, F + 0.28, 0.3, 0.26, 0.2, -0.15)
    b.lamp(0.1, 0.0, 2.78, 0.3, 1.1, "room", 330, 5)


def outside(h, site, F, PAVE, KERB, f_d, f_b):
    kit, s = h.kit, h.street; g = site.natural; Z = F - 0.015; m = f_d.at(1.7)
    site.fit([(-1.95, -2.9, 2.35, 2.9, Z - 0.13)], 1.0); s.pad(-1.95, -2.9, 0.1, 2.9, Z, 0.9, PAVE, KERB, cut=3.0); s.pad(0.1, -2.9, 2.35, 2.9, Z, 0.9, PAVE, KERB, cut=3.0)
    for y in range(-3, 3): m_ = kit.panels[-1].mesh((0, 0, 0)); m_.box((-1.97, y, Z - 0.16), (-1.952, y + 0.5, Z + 0.003), YELLOW, "x+")
    m.text("INFORMATION", (1.695, 0.052, 2.645), 0.115, MAROON, 0.004, right=(-1, 0, 0), fit=2.6); m = f_b.at(2.5); at, n, r = signs.frame(m, 2.5, 0.0, F + 0.85, (0, 1), 1.2, 0.9, MAROON); signs.rect(m, at, n, -0.555, 0.7, 0.555, 0.855, 0.004, MAROON); m.text("THIS WEEK", at(0, 0.745, 0.004), 0.07, PAPER, 0.002, right=r, fit=1.0)
    for i, (u, v, w, hh, tone, words) in enumerate(((-0.5, 0.36, 0.42, 0.3, "paint#d9c48a@0.1", ("CAMPUS CLOSED", "24 DEC TO 3 JAN")), (-0.02, 0.4, 0.25, 0.25, "paint#b9ccd0@0.1", ("LOST", "ONE CAT")), (0.27, 0.1, 0.26, 0.55, "paint#c7a29a@0.1", ("CAROLS", "OLD MAIN", "19 DEC")), (-0.5, 0.08, 0.32, 0.24, PAPER, ("PARKING", "PERMITS HERE")), (-0.12, 0.08, 0.33, 0.27, "paint#c9d2c0@0.1", ("RIVER TOURS", "ASK INSIDE")))): signs.rect(m, at, n, u, v, u + w, v + hh, 0.004 + i * 0.0004, tone); [m.text(t, at(u + w / 2, v + hh - 0.075 - j * 0.06, 0.006), 0.04, signs.INK, 0.001, right=r, fit=w) for j, t in enumerate(words)]
    for x, y in ((-1.7, -2.65), (-1.7, 2.65), (2.1, 2.65)): s.bollard(x, y, Z)
    s.bin(1.9, 1.95, Z)
    def rack(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), RED, "z-"); m.box((-w / 2 + 0.04, -d / 2 - 0.012, -0.05), (w / 2 - 0.04, -d / 2, hh / 2 - 0.12), "paint#cfd6d4@0.1", "y+"); m.text("STAR", (0, -d / 2 - 0.012, hh / 2 - 0.09), 0.06, WHITE, 0.002, fit=w)
    put(kit, "paperbox", -1.62, 2.0, 0.42, 0.38, Z, 1.05, 0, (-1, 0), rack, build="metalSheet", outside=True); s.totem(-1.65, -2.05, Z, -PI / 2, "VISITORS", ("STOP HERE", "FOR PERMITS")); kit.light((-1.75, 0, 2.5), "#ffe0b0", 260, 6, "walk"); kit.light((1.75, 0, 2.5), "#ffe0b0", 220, 6, "walk"); kit.light((0.6, 2.2, 2.5), "#ffe0b0", 200, 5, "walk")


def army(h, site, F):
    """Set `occupied`: whoever comes to the hill by the drive pays here."""
    kit, s = h.kit, h.street; SET = "occupied"; g = site.natural; Z = F - 0.015
    own = lambda name, x, y, w, d, z, hh, face, fill, **k: put(kit, f"occ.{name}", x, y, w, d, z, hh, 0, face, fill, set_=SET, **{"build": "woodPost", "outside": True, **k})
    zg = min(g(-3, 1.9), g(-7, 1.9)) - 0.05; q0 = zg + 1.05
    def pole(m, w, d, hh):
        q = -hh / 2; n = 7
        for i in range(n): u0, u1 = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n; m.tube((u0, 0, hh / 2 - 0.1), (u1, 0, hh / 2 - 0.1), 0.07, ("canvas#6f1a24@0.3", "canvas#d9cda9@0.35")[i % 2], 10)
        for u in (-w / 2 + 0.5, w / 2 - 0.25): [m.beam((u + o * 0.22, 0.0, q), (u - o * 0.06, 0.0, hh / 2 + 0.05), 0.08, 0.08, WOOD) for o in (-1, 1)]; m.beam((u, -0.3, q + 0.04), (u, 0.3, q + 0.04), 0.09, 0.08, WOOD)
        m.lathe([(0.0, -0.62), (0.17, -0.55), (0.2, -0.38), (0.12, -0.16), (0.03, -0.02), (0, 0)], (-w / 2 + 0.12, 0, hh / 2 - 0.12), "canvas#a68f66@0.5", 10)
        for i in range(9): u = -w / 2 + 1.1 + i * (w - 1.6) / 8; m.tube((u, 0, hh / 2 - 0.1), (u, -0.02, hh / 2 - 0.62), 0.008, IRON, 4); m.lathe([(0, -0.1), (0.03, -0.03), (0.02, 0.0), (0, 0)], (u, -0.02, hh / 2 - 0.62), IRON, 5)
    own("pole", -4.9, 1.9, 5.3, 0.6, zg, 1.15, (0, 1), pole)
    def tolls(m, w, d, hh):
        [m.box((u - 0.04, -0.03, -hh / 2), (u + 0.04, 0.03, hh / 2), WOOD, "z-") for u in (-w / 2 + 0.08, w / 2 - 0.08)]; m.box((-w / 2, -0.06, hh / 2 - 1.0), (w / 2, -0.03, hh / 2 - 0.05), "planks#7a5b3a@0.4")
        for i, t in enumerate(("TOLL", "ON FOOT   1", "HORSE   3", "CART   5", "NO COIN  NO ROAD")): m.text(t, (0, -0.061, hh / 2 - 0.23 - i * 0.18), 0.14 if i == 0 else 0.085, "paint#e4dcc4@0.3", 0.003, fit=w - 0.1)
    own("tolls", -2.35, -2.9, 1.0, 0.14, g(-2.35, -2.9) - 0.1, 1.95, (-0.42, -0.9), tolls)
    def chest(m, w, d, hh): W_ = "planks#6b4a2c@0.4"; q = -hh / 2; m.box((-w / 2, -d / 2, q), (w / 2, d / 2, hh / 2), W_, "z- z+"); [m.box((u - 0.03, -d / 2 - 0.012, q), (u + 0.03, d / 2 + 0.012, hh / 2 + 0.004), IRON, "z-") for u in (-w / 2 + 0.1, w / 2 - 0.1)]; m.face([(-w / 2 + 0.03, -d / 2 + 0.03, hh / 2 - 0.05), (w / 2 - 0.03, -d / 2 + 0.03, hh / 2 - 0.05), (w / 2 - 0.03, d / 2 - 0.03, hh / 2 - 0.05), (-w / 2 + 0.03, d / 2 - 0.03, hh / 2 - 0.05)], "paint#a8893e@0.4", (0, 0, 1)); coins(m, 0, 0, hh / 2 - 0.05, w * 0.4, d * 0.36, 34); m.beam((0, d / 2 + 0.03, hh / 2), (0, d / 2 + 0.17, hh / 2 + 0.42), w, 0.05, W_, up=(0, -0.95, 0.3))
    def coins(m, x, y, z, rx, ry, n, seed=2): r = rnd(seed); [m.lathe([(0.022, 0), (0.022, 0.006), (0, 0.006)], (x + rx * (2 * next(r) - 1), y + ry * (2 * next(r) - 1), z + 0.03 * next(r)), (BRASS, "paint#c9a24a@0.15", STEEL)[i % 3], 8) for i in range(n)]
    own("chest", 1.86, 0.35, 0.8, 0.5, Z, 0.5, (0, -1), chest)
    top = F + 0.91  # on the counter: scales and little piles of coin
    def scales(m, w, d, hh): q = -hh / 2; m.lathe([(0.09, 0), (0.08, 0.02), (0.015, 0.05), (0.012, 0.36), (0, 0.38)], (0, 0, q), BRASS, 12); m.beam((-0.2, 0, q + 0.36), (0.2, 0, q + 0.31), 0.014, 0.014, BRASS); [m.tube((u, 0, zz), (u + o * 0.05, 0, zz - 0.2), 0.002, BRASS, 3, caps=False) for u, zz in ((-0.2, q + 0.36), (0.2, q + 0.31)) for o in (-1, 1)]; [m.lathe([(0, 0), (0.05, 0.008), (0.065, 0.025), (0.06, 0.025), (0, 0.012)], (u, 0, zz - 0.22), BRASS, 12) for u, zz in ((-0.2, q + 0.36), (0.2, q + 0.31))]; coins(m, 0.2, 0, q + 0.1, 0.03, 0.03, 6); coins(m, 0.02, -0.15, q, 0.16, 0.05, 22, 5)
    own("scales", -0.83, -0.02, 0.56, 0.42, top, 0.4, (-1, 0), scales, supports="countertop", outside=False)
    def goods(m, w, d, hh):  # tolls paid in kind
        q = -hh / 2; [(m.box((x, y, q + z), (x + a, y + e, q + z + c), t), m.box((x + a / 2 - 0.08, y + e / 2 - 0.015, q + z + c), (x + a / 2 + 0.08, y + e / 2 + 0.015, q + z + c + 0.03), BLACK)) for x, y, z, a, e, c, t in ((-0.7, -0.25, 0, 0.6, 0.25, 0.45, "canvas#4a5a68@0.35"), (-0.62, 0.05, 0, 0.55, 0.22, 0.62, "paint#7a2e2c@0.3"), (0.0, -0.2, 0, 0.7, 0.45, 0.24, "canvas#74683f@0.4"), (0.08, -0.15, 0.24, 0.5, 0.36, 0.2, "planks#7d5b3b@0.35"))]
        m.lathe([(0.0, 0), (0.17, 0.03), (0.2, 0.16), (0.12, 0.32), (0.13, 0.42), (0.06, 0.52), (0.045, 0.95), (0.06, 1.05), (0, 1.07)], (0.62, 0.22, q), "canvas#2f2d2c@0.3", 10)
    own("goods", 2.0, -1.75, 1.6, 0.6, Z, 0.7, (-1, 0), goods, build="woodDoor")
    def fire(m, w, d, hh): m.lathe([(0.2, hh / 2 - 0.3), (0.34, hh / 2 - 0.08), (0.36, hh / 2), (0.32, hh / 2), (0.28, hh / 2 - 0.1), (0, hh / 2 - 0.12)], (0, 0, 0), IRON, 12); [m.beam((0.33 * math.cos(a), 0.33 * math.sin(a), -hh / 2), (0.2 * math.cos(a), 0.2 * math.sin(a), hh / 2 - 0.15), 0.035, 0.035, IRON) for a in (0.5, 2.6, 4.7)]; embers(m, 0.55, 0.55, hh / 2 - 0.12, 5, 22); [m.lathe([(0.0, 0.0), (0.07, 0.1), (0.04, 0.25), (0, 0.42)], (0.1 * math.cos(a), 0.1 * math.sin(a), hh / 2 - 0.05), "paint#ff8a2a@0!1.6", 7) for a in (0.3, 2.2, 4.3)]
    own("brazier", -2.7, 3.2, 0.7, 0.7, g(-2.7, 3.2), 0.95, (0, -1), fire, build="metalSheet"); kit.light((-2.7, 3.2, g(-2.7, 3.2) + 1.3), "#ff8a3c", 2400, 12, SET)
    sandbags(s, -7.9, 1.6, g(-7.9, 1.6), PI / 2, 2.6); sandbags(s, -3.6, -4.6, g(-3.6, -4.6), 0.1, 2.8); standard(kit, s, (-3.0, -3.6, g(-3.0, -3.6)), 3.8, SET, ground=True)


def places(kit, F, g):
    o = kit.place
    for n, p, t in (("Hatch, outside", (-2.6, 0, g(-2.6, 0)), "the open metre of the window"), ("End door, towards the trees", (0.6, 2.4, F), ""), ("End door, towards the car park", (0.6, -2.5, F), "")): o("Outside", n, p, t)
    o("Booth furniture", "Behind the counter", (0.35, 0, F), "map on the wall, heater under the counter"); o("Occupation: set `occupied`", "Toll pole", (-4.9, 1.0, g(-4.9, 1.0)), "across the drive"); o("Occupation: set `occupied`", "Toll chest", (1.86, 1.0, F), "")
