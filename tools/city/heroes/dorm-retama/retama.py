"""Retama Hall floor by floor: the lobby with its brick piers and the long counter, the reading hall over it, porch, court and street, and the army."""
import math

import plant as pl
import signs
from common import basket, bicycles, boilers, entry, fountain, lantern, lantern_on, larder, laundry, post, shop, trunks, wash
from dorm import CLOAK, CLOTHS, SET, WARM, library, seat, shield, spears, sword, tile_roof, under
from heraldry import hang, sandbags, standard
from modern import fridge, plant_pot, sofa
from parish import low_table
from plant import BLACK, BRASS, IRON, PAPER, STEEL, WHITE, put
from shell import rnd
from shops import embers, papers

PI = math.pi; D, G, U, E = -1.8, 1.35, 4.85, 8.3; LEVEL = {D: (1.05, 0), G: (4.6, 1), U: (8.18, 2)}
NX0, NX1, SX0, SX1, MX0, MX1 = -18.18, 17.73, -17.72, 17.65, -2.9, 14.34; NY0, NY1, SY0, SY1 = -21.32, -7.8, 7.6, 21.39; NC, SC, C = -14.56, 14.5, -0.2
NB, SB = (NX1 - NX0 - 0.8) / 10, (SX1 - SX0 - 0.8) / 10; nx, sx = lambda i: NX0 + 0.4 + NB * i, lambda i: SX0 + 0.4 + SB * i; YN, YS, X0, X1 = NY1 - 0.3, SY0 + 0.3, MX0 + 0.4, MX1 - 0.4  # walls of the lobby
CREAM, BRICK, BAND, METAL, FIRE = "stucco#e9dfc6@0.3", "brickRed#94503f@0.4", "stucco#d9cdb0@0.3", "seamMetal#6d7a83@0.3", "#ff9a4c"
LEATHER, OAK, STONE, BLUE = "canvas#1d1d1f@0.25", "planks#b98a55@0.25", "granite#3b3f43@0.15", "paint#3a4654@0.2"


def inside(h, dorm, site):
    kit, b = h.kit, h.inside; way = lambda at, wide=1.7, high=2.3: dict(at=at, wide=wide, high=high, leaf=None, number=False); stair = lambda n: None
    def wall(name, a, c, z, doors=(), **k): top, st = LEVEL[z]; return b.partition(name, a, c, z, top, st, doors, thick=k.pop("thick", 0.14), **k)
    def row(tag, y, x0, edge, z, rooms, number, first=0, cuts=None, deep=None, ends=(False, False)):
        """`rooms` from east to west. North of a corridor the wall runs the other way, so the list is turned round. Openings are given as metres west of `edge(0)`."""
        away = tag.endswith("n"); xs = cuts or [edge(first + i) for i in range(len(rooms) + 1)]; a, c = xs[0], xs[-1]; made = []
        for r in rooms:
            if isinstance(r, tuple): f, o = r; r = (f, {**o, "at": (c - o["at"]) if away else (o["at"] - a)})
            made.append(r)
        cu = [c - x for x in xs[::-1]] if away else [x - a for x in xs]
        return dorm.row(f"{tag}{LEVEL[z][1]}", (c, y) if away else (a, y), (a, y) if away else (c, y), deep, z, *LEVEL[z], cu, made[::-1] if away else made, number, {}, ends[::-1] if away else ends)
    nn = dict(edge=nx, x0=0, deep=5.46); ss = dict(edge=sx, x0=0, deep=5.59); through = lambda k: lambda n: entry(n, k)
    N7, S7 = way(8.15), way(8.15); N5, S5 = way(nx(5.5)), way(sx(5.5)); NS, SS = way(nx(6.5), 3.24, 3.0), way(sx(6.5), 3.2, 3.0)

    # ---- North wing.
    row("nn", NC - 0.9, z=G, rooms=["stay", "shut", "shut", "bare", "shut", "shut", "army", "shut", "pack", "shut"], number=101, **nn); row("nn", NC - 0.9, z=U, rooms=["shut", "pack", "shut", "shut", "stay", "shut", "shut", "bare", "shut", "shut"], number=201, **nn)
    row("ns", NC + 0.9, z=G, rooms=["shut", "bare", "shut", "shut", wash, (passage, N5), (stair, NS), (passage, N7), trunks, "shut"], number=111, **nn); row("ns", NC + 0.9, z=U, rooms=["stay", "shut", "shut", "bare", wash, larder, (stair, NS), (passage, N7), trunks, "shut"], number=211, **nn)
    # ---- South wing, with the lower floor under its eastern part.
    row("sn", SC - 0.9, z=G, rooms=["shut", "army", "shut", "bare", wash, (passage, S5), (stair, SS), (passage, S7), post, "shut"], number=121, **ss); row("sn", SC - 0.9, z=U, rooms=["shut", "bare", "shut", "shut", wash, trunks, (stair, SS), (passage, S7), larder, "shut"], number=221, **ss)
    row("ss", SC + 0.9, z=G, rooms=["bare", "shut", "shut", "shut", "stay", "shut", "shut", "shut", "pack", "shut"], number=131, **ss); row("ss", SC + 0.9, z=U, rooms=["shut", "shut", "army", "shut", "shut", "bare", "shut", "stay", "shut", "shut"], number=231, **ss)
    row("dn", SC - 0.9, z=D, rooms=[(laundry, dict(at=sx(0) + 1.2, wide=1.3, leaf=None, number=False)), bicycles, boilers, (stair, SS)], number=None, cuts=[sx(0), sx(2.6), sx(4), sx(6), sx(7)], **ss); row("ds", SC + 0.9, z=D, rooms=["bare", "shut", "stay", "shut", wash, (through(1), way(sx(5.5))), shop], number=1, **ss)
    wall("d.w", (sx(7) - 0.02, SY0 + 0.3), (sx(7) - 0.02, SY1 - 0.4), D, thick=0.2, build="block"); wall("d.n", (sx(4), SY0 + 0.45), (sx(7), SY0 + 0.45), D, thick=0.2, build="block")

    # ---- The middle: walls to the wings, a corridor and four rooms over the lobby.
    for z in (G, U):
        k = LEVEL[z][1]
        for y, five, tag in ((YN, nx(5.5), "n"), (YS, sx(5.5), "s")): wall(f"mid.{tag}{k}", (X0, y), (X1, y), z, [*([dict(at=five - X0, wide=1.9, high=2.4, leaf=None)] if z == G else []), dict(at=8.15 - X0, wide=1.7, high=2.4, leaf=None)], thick=0.2)
    wall("hall.w", (7.25, YN), (7.25, YS), U, [dict(at=2.6, wide=1.7, high=2.3, leaf=None), dict(at=13.2, wide=1.7, high=2.3, leaf=None)]); l = YS - YN; dorm.row("mw2", (9.05, YS), (9.05, YN), X1 - 9.05, U, *LEVEL[U], [l * i / 4 for i in range(5)], ["shut", "bare", "shut", "stay"], 241, {}, (False, False))

    # ---- Corridors.
    c = dorm.corridor
    for z, bn, bs in ((G, ((14.6, 1, 1),), ((14.2, -1, 2),)), (U, ((13.0, 1, 3),), ((30.2, -1, 4),))):
        top, st = LEVEL[z]; c(f"cn{st}", (nx(0), NC), (nx(10), NC), z, top, st, boards=()); c(f"cs{st}", (sx(0), SC), (sx(10), SC), z, top, st, boards=())
        for x, y, tag in ((nx(4) + 1.5, NC, "n"), (sx(4) + 1.5, SC, "s")): dorm.fire_door(f"fire.{tag}{st}", (x, y + 0.83), (x, y - 0.83), z, top, st, tone="paint#3a4654@0.2")
        for x, y in ((nx(0) + 0.6, NC), (nx(5) + 0.1, NC), (nx(9), NC), (sx(0) + 0.6, SC), (sx(5) + 0.1, SC), (sx(10) - 0.6, SC)): dorm.exit(x, y, top, (1, 0))
    c("cm2", (8.15, YN), (8.15, YS), U, *LEVEL[U]); c("cd", (sx(0), SC), (sx(7), SC), D, *LEVEL[D]); dorm.exit(sx(0) + 0.6, SC, LEVEL[D][0], (1, 0)); dorm.exit(sx(5.5), SC, LEVEL[D][0], (1, 0))
    for x, y, z, f in ((nx(5) - 0.5, NC + 0.83, G, (0, -1)), (nx(5) - 0.5, NC + 0.83, U, (0, -1)), (sx(5) - 0.5, SC - 0.83, G, (0, 1)), (sx(5) - 0.5, SC - 0.83, U, (0, 1)), (7.18, 0.5, U, (-1, 0)), (sx(3.2), SC - 0.83, D, (0, 1))): pl.extinguisher(b, x, y, z, f)
    for at, f, z in (((nx(8) - 1.2, NC + 0.83), (0, -1), G), ((sx(8) - 1.2, SC - 0.83), (0, 1), U), ((sx(8) - 1.2, SC - 0.83), (0, 1), G)): fountain(b, at, f, z)
    lobby(h, dorm); reading(h, dorm)


def passage(n):
    """The way between lobby and corridor: pictures on both walls, a lamp."""
    for u, f, k in ((0, 1, 1), (n.w, -1, 4)): n.poster(u, n.deep * 0.35, (f, 0), k, 0.6, 0.85); n.poster(u, n.deep * 0.65, (f, 0), k + 1, 0.6, 0.85)
    n.put("bench", 0.27, n.deep * 0.5, 1.8, 0.4, 0.46, (1, 0), low_table); n.dorm.ceiling(n)


# ---- The lobby.

def piers(kit, z, top, st, xs):
    for i, x in enumerate(xs):
        for j, y in enumerate((-4.3, -0.1, 4.1)): m = kit.panel(f"pier{st}.{i}{j}", "column", "brick", (x, y, (z + top) / 2), 0, 0, (0.62, top - z, 0.62), st).mesh((x, y, z), True); m.box((-0.31, -0.31, 0), (0.31, 0.31, top - z), BRICK, "z- z+"); m.box((-0.36, -0.36, 0), (0.36, 0.36, 0.14), "granite#5b5f63@0.2", "z-"); m.box((-0.37, -0.37, top - z - 0.22), (0.37, 0.37, top - z), "concrete#b7b1a4@0.25", "z+")


def bar(m, w, d, h):
    """The long counter: brick below, a dark stone top, a brass foot rail."""
    m.box((-w / 2 + 0.05, -d / 2 + 0.28, -h / 2), (w / 2 - 0.05, d / 2 - 0.02, h / 2 - 0.06), BRICK, "z-"); m.box((-w / 2, -d / 2, h / 2 - 0.06), (w / 2, d / 2, h / 2), STONE); m.tube((-w / 2 + 0.1, -d / 2 + 0.16, -h / 2 + 0.2), (w / 2 - 0.1, -d / 2 + 0.16, -h / 2 + 0.2), 0.02, BRASS, 7); n = round(w / 1.1)
    for i in range(n + 1): x = -w / 2 + 0.12 + (w - 0.24) * i / n; m.tube((x, -d / 2 + 0.16, -h / 2 + 0.2), (x, -d / 2 + 0.29, -h / 2 + 0.2), 0.013, BRASS, 5); i % 3 == 0 and m.box((x - 0.03, -d / 2 + 0.06, h / 2 - 0.3), (x + 0.03, -d / 2 + 0.28, h / 2 - 0.06), OAK)


def units(m, w, d, h):
    """Kitchen units along the wall under the high windows: drawers, two hobs, two sinks."""
    n = round(w / 0.62); e = w / n; m.box((-w / 2, -d / 2 + 0.05, -h / 2), (w / 2, d / 2, -h / 2 + 0.1), BLACK, "z-"); m.box((-w / 2, -d / 2 + 0.02, -h / 2 + 0.1), (w / 2, d / 2, h / 2 - 0.04), OAK, "z-"); m.box((-w / 2, -d / 2, h / 2 - 0.04), (w / 2, d / 2, h / 2), STONE)
    for i in range(n):
        x = -w / 2 + e * i
        if i in (3, n - 5): m.box((x + 0.01, -d / 2, -h / 2 + 0.12), (x + e - 0.01, -d / 2 + 0.02, h / 2 - 0.05), "paint#25282b@0.15", "y+"); m.box((x + 0.08, -d / 2 - 0.03, h / 2 - 0.2), (x + e - 0.08, -d / 2 - 0.01, h / 2 - 0.18), STEEL); [pl.disc(m, (x + e * (0.28 + 0.44 * (k % 2)), -0.12 + 0.24 * (k // 2), h / 2 + 0.003), (0, 0, 1), 0.08, BLACK, 12) for k in range(4)]
        else: m.box((x + 0.008, -d / 2, -h / 2 + 0.12), (x + e - 0.008, -d / 2 + 0.02, h / 2 - 0.24), "planks#c79a66@0.2", "y+"); m.box((x + 0.008, -d / 2, h / 2 - 0.225), (x + e - 0.008, -d / 2 + 0.02, h / 2 - 0.05), "planks#c79a66@0.2", "y+"); m.box((x + e / 2 - 0.07, -d / 2 - 0.02, h / 2 - 0.15), (x + e / 2 + 0.07, -d / 2, h / 2 - 0.135), STEEL)
        if i in (6, n - 8): m.box((x + 0.05, -0.16, h / 2 - 0.02), (x + e - 0.05, 0.16, h / 2 + 0.004), STEEL, "z-"); m.box((x + 0.09, -0.12, h / 2 + 0.004), (x + e - 0.09, 0.12, h / 2 + 0.006), "steel#7d8486@0.3", "z-"); pl.pipe(m, [(x + e / 2, 0.22, h / 2), (x + e / 2, 0.22, h / 2 + 0.3), (x + e / 2, 0.02, h / 2 + 0.3), (x + e / 2, 0.02, h / 2 + 0.24)], 0.014, STEEL, 6, joints=False)


def barstool(m, w, d, h): m.lathe([(0.2, 0), (0.2, 0.015), (0.025, 0.03), (0.025, h - 0.07)], (0, 0, -h / 2), STEEL, 12); m.lathe([(0.17, h - 0.07), (0.18, h - 0.03), (0.16, h), (0, h)], (0, 0, -h / 2), LEATHER, 14)


def lobby(h, dorm):
    kit, b = h.kit, h.inside; top = LEVEL[G][0]; piers(kit, G, top, 1, (2.7, 8.6)); use = lambda name, *a, **k: put(kit, f"lobby.{name}", *a, **k)
    # The long counter, nine stools, a lamp over every second one, the kitchen behind.
    use("bar", 11.0, 2.0, 9.2, 0.85, G, 1.06, 1, (-1, 0), bar, build="brick"); use("units", X1 - 0.33, 2.3, 9.6, 0.64, G, 0.92, 1, (-1, 0), units); use("fridge1", X1 - 0.4, -3.0, 0.75, 0.74, G, 1.85, 1, (-1, 0), fridge("steel#a9afb1@0.15", True)); m = b.on(11, 2, G)
    for i in range(9): x, y = 10.15 + 0.06 * ((i * 5) % 3), -2.0 + 1.0 * i; use(f"stool{i}", x, y, 0.42, 0.42, G, 0.72, 1, (1, 0), barstool, build="metalSheet") if i != 5 else None
    for i in range(7):
        y = -2.0 + 1.33 * i; q = under(b, 11.0, y, top); z = top - 1.25; q.tube((11.0, y, z + 0.2), (11.0, y, top), 0.007, BLACK, 5, caps=False); q.lathe([(0.17, 0), (0.15, 0.09), (0.05, 0.17), (0.02, 0.22)], (11.0, y, z), BLACK, 16); q.lathe([(0, 0.02), (0.145, 0.02)], (11.0, y, z), "paint#ffe9c4@0!1.0", 16)
        if i % 2 == 0: kit.light((11.0, y, z - 0.1), "#ffd9a6", 520, 6, "main")
    r = rnd(6); z = G + 1.06  # what was left standing on it
    for i in range(7): x, y = 10.85 + 0.3 * next(r), -1.9 + 1.25 * i + 0.4 * next(r); m.lathe([(0.035, 0), (0.04, 0.1), (0.035, 0.1), (0.03, 0.02), (0, 0.02)], (x, y, z), CLOTHS[i % 6], 10)
    m.lathe([(0.1, 0), (0.2, 0.1), (0.19, 0.1), (0.09, 0.02), (0, 0.02)], (11.05, 0.3, z), "paint#e8e2d2@0.15", 16); [pl.ball(m, (11.05 + 0.08 * math.cos(a), 0.3 + 0.08 * math.sin(a), z + 0.08), 0.045, "paint#d9782d@0.15", 9, 5) for a in (0, 2.1, 4.2)]; papers(m, 11.0, 3.6, z, 7, 4); m.box((10.8, 5.0, z), (11.2, 5.45, z + 0.05), STEEL, "z-"); [m.lathe([(0.035, 0), (0.035, 0.02), (0, 0.025)], (10.88 + 0.11 * (i % 3), 5.08 + 0.12 * (i // 3), z + 0.05), "paint#a86f3a@0.2", 8) for i in range(8)]
    # Black leather round a low table, twice; a screen between them.
    for k, (x, y) in enumerate(((0.4, -3.4), (5.6, 3.2))): use(f"sofa{k}a", x, y - 1.65, 2.3, 0.95, G, 0.46, 1, (0, 1), sofa(LEATHER, 3)); use(f"sofa{k}b", x, y + 1.65, 2.3, 0.95, G, 0.46, 1, (0, -1), sofa(LEATHER, 3)); use(f"table{k}", x, y, 1.3, 0.75, G, 0.4, 1, (0, 1), table); q = b.on(x, y, G); papers(q, x - 0.2, y, G + 0.4, 9 + k, 3)
    use("chair0", 0.7, 5.7, 1.0, 0.95, G, 0.46, 1, (-1, 0), sofa(LEATHER, 1)); use("chair1", 0.7, 4.3, 1.0, 0.95, G, 0.46, 1, (-1, 0), sofa(LEATHER, 1)); plant_pot(b, -1.9, -0.1, G, 1.7, 3, "granite#5b5f63@0.2"); plant_pot(b, 4.55, YN + 0.95, G, 1.6, 7, "granite#5b5f63@0.2"); plant_pot(b, 12.8, YN + 0.85, G, 1.5, 9, "granite#5b5f63@0.2"); plant_pot(b, -1.75, YS - 0.8, G, 1.6, 5, "granite#5b5f63@0.2")
    # The desk by the north passage, keys behind it; the notice about the holiday.
    use("desk", 5.9, -5.7, 2.6, 0.75, G, 1.05, 1, (0, 1), desk); use("keys", 6.0, YN + 0.27, 1.9, 0.3, G, 2.0, 1, (0, 1), library(27, 4)); seat(b.on(5.9, -6.5, G), 5.9, -6.6, G, 0.2)
    q, _, r = signs.frame(b.on(4.9, YS - 0.5, G), 5.0, YS - 0.1, G + 1.2, (0, -1), 1.9, 0.85, "paint#3a4654@0.2", "paint#efe9d8@0.1", 0.02); f = b.on(4.9, YS - 0.5, G); f.text("RETAMA", q(0, 0.5, 0.002), 0.2, "paint#94503f@0.1", 0.002, right=r, fit=1.7); f.text("HALLS LOCK AT NOON", q(0, 0.3, 0.002), 0.09, BLACK, 0.001, right=r, fit=1.7); f.text("ALL WHO STAY EAT AT THE LONG TABLE", q(0, 0.13, 0.002), 0.07, BLACK, 0.001, right=r, fit=1.7)
    # Two round ducts under the ceiling; paper stars on strings between the piers.
    for x in (-0.6, 6.2):
        for y0, y1 in ((YN + 0.12, -0.1), (-0.1, YS - 0.12)): under(b, x, (y0 + y1) / 2, top).tube((x, y0, top - 0.32), (x, y1, top - 0.32), 0.16, "corrugated#b3b8ba@0.2", 14, caps=False)
        for y in (-5.5, -1.8, 2.0, 5.6): q = under(b, x, y, top); q.tube((x, y, top - 0.16), (x, y, top), 0.012, STEEL, 5, caps=False); q.box((x - 0.14, y - 0.2, top - 0.5), (x + 0.14, y + 0.2, top - 0.46), STEEL)
    r = rnd(15)
    for (xa, ya), (xb, yb) in (((2.7, -4.3), (8.6, -4.3)), ((2.7, 4.1), (8.6, 4.1)), ((2.7, -4.3), (2.7, 4.1))):
        n = 7; at = lambda t: (xa + (xb - xa) * t, ya + (yb - ya) * t, top - 0.45 - 0.45 * 4 * t * (1 - t) * 0.6)
        for i in range(n): q = under(b, *at((i + 0.5) / n)[:2], top); q.beam(at(i / n), at((i + 1) / n), 0.005, 0.005, WHITE, caps=False); star(q, at((i + 0.5) / n), 0.1 + 0.05 * next(r), (abs(ya - yb) > 0.1, abs(xa - xb) > 0.1))
    for x, y, cd in ((0.0, -3.4, 1300), (5.6, 3.2, 1300), (0.0, 3.8, 900), (5.6, -4.2, 1100), (12.6, 1.6, 900)): kit.light((x, y, top - 0.7), "#ffe6c4", cd, 8, "main"); b.lamp(x, y, top, 0.3, 1.2, "main", 0, 1, light=False)
    # The army: a kitchen at the counter, a rack by the porch doors, a chart on the first table.
    own = lambda name, *a, **k: put(kit, f"occ.lobby.{name}", *a, set_=SET, **k); own("spears", -2.1, 5.2, 1.4, 0.4, G, 1.25, 1, (1, 0), lambda q, w, d, hh: spears(q, w, d, hh, 8, 2.3))
    own("chart", 0.4, -3.4, 1.1, 0.6, G + 0.4, 0.03, 1, (0, 1), lambda q, w, d, hh: (q.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2 - 0.01), "canvas#c9b48a@0.4", "z-"), sword(q, (-0.45, 0.1, hh / 2 + 0.01), (0.9, -0.3, 0), (0, 0, 1))), kind="rail", supports="lobby.table0")
    own("loaves", 11.0, 1.9, 1.8, 0.6, G + 1.06, 0.14, 1, (-1, 0), lambda q, w, d, hh: [q.lathe([(0.02, 0), (0.12, 0.02), (0.14, 0.07), (0.08, 0.13), (0, 0.14)], (-0.7 + 0.28 * i, 0.12 * (i % 2) - 0.05, -hh / 2), "paint#a86f3a@0.35", 12) for i in range(6)], kind="rail", supports="lobby.bar"); own("sacks", 13.6, -4.05, 1.2, 0.6, G, 0.55, 1, (-1, 0), lambda q, w, d, hh: [basket(q, x, 0, -hh / 2, i) for i, x in enumerate((-0.35, 0.3))])
    own("shields", 8.6, -3.75, 0.9, 0.3, G, 0.95, 1, (0, 1), lambda q, w, d, hh: [shield(q, (-0.2 + 0.4 * i, -0.02 - 0.05 * i, -0.06), (0, -1, 0.3), 0.4, (CLOAK, "canvas#8d7a55@0.5")[i]) for i in range(2)]); own("fire", 5.6, 0.1, 0.8, 0.8, G, 0.8, 1, (0, 1), brazier); kit.light((5.6, 0.1, G + 1.5), FIRE, 2000, 10, SET)


def table(m, w, d, h): m.box((-w / 2, -d / 2, h / 2 - 0.05), (w / 2, d / 2, h / 2), OAK); [m.box((x - 0.02, -d / 2 + 0.04, -h / 2), (x + 0.02, d / 2 - 0.04, h / 2 - 0.05), BLACK, "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1)]


def desk(m, w, d, h): m.box((-w / 2, -d / 2 + 0.05, -h / 2), (w / 2, d / 2, h / 2 - 0.05), BRICK, "z-"); m.box((-w / 2 - 0.05, -d / 2, h / 2 - 0.05), (w / 2 + 0.05, d / 2 + 0.04, h / 2), STONE); papers(m, 0.7, 0, h / 2, 3, 3); m.box((-0.7, -0.05, h / 2 + 0.12), (-0.2, -0.02, h / 2 + 0.42), BLACK); m.box((-0.48, -0.06, h / 2), (-0.42, 0.0, h / 2 + 0.12), BLACK, "z-"); m.lathe([(0.05, 0), (0.045, 0.02), (0.02, 0.05), (0, 0.055)], (0.2, -0.15, h / 2), BRASS, 12)


def star(m, at, r, plane):
    u = (1, 0, 0) if plane[1] else (0, 1, 0); P = lambda a, q: (at[0] + u[0] * q * math.cos(a), at[1] + u[1] * q * math.cos(a), at[2] - 0.1 + q * math.sin(a)); n = (u[1], u[0], 0)
    for o in (1, -1):
        for i in range(6): a = PI / 2 + i * PI / 3; m.face([P(a, r), P(a + PI / 6, r * 0.42), (at[0], at[1], at[2] - 0.1), P(a - PI / 6, r * 0.42)], WHITE, (n[0] * o, n[1] * o, 0))


def brazier(q, w, d, h): q.lathe([(0.1, 0.42), (0.34, 0.6), (0.4, 0.78), (0.36, 0.78), (0.28, 0.64), (0, 0.6)], (0, 0, -h / 2), IRON, 14); [q.tube((0.3 * math.cos(a), 0.3 * math.sin(a), -h / 2), (0.16 * math.cos(a), 0.16 * math.sin(a), -h / 2 + 0.55), 0.018, IRON, 6) for a in (0.5, 2.6, 4.7)]; embers(q, 0.5, 0.5, -h / 2 + 0.7, 7, 26)


def reading(h, dorm):
    """The reading hall over the lobby: long tables, green lamps, cases under the windows, a globe. In the set the officers' floor."""
    kit, b = h.kit, h.inside; top = LEVEL[U][0]; piers(kit, U, top, 2, (2.7,)); use = lambda name, *a, **k: put(kit, f"read.{name}", *a, **k)
    for i, y in enumerate((-5.2, -2.0, 2.0, 5.1)):
        use(f"table{i}", 4.8, y, 2.6, 1.0, U, 0.74, 2, (0, 1), long_table); g = b.on(5.0, y, U)
        for x in (4.15, 5.45): g.lathe([(0.08, 0), (0.02, 0.03), (0.02, 0.3), (0, 0.3)], (x, y, U + 0.74), BRASS, 9); g.box((x - 0.17, y - 0.07, U + 1.02), (x + 0.17, y + 0.07, U + 1.1), "paint#2f5a44@0.1!0.25")
        for j in range(6): (i * 3 + j) % 7 not in (2, 5) and seat(g, 3.95 + 0.85 * (j % 3), y + (0.82 if j > 2 else -0.82), U, PI if j > 2 else 0, False)
        i % 2 == 0 and papers(g, 5.1, y + 0.2, U + 0.74, i, 4); kit.light((4.8, y, U + 1.9), "#ffdca8", 480, 6, "stay" if i == 1 else "main")
    for i, y in enumerate((-5.9, -2.0, 1.9, 5.8)): use(f"case{i}", 0.6, y, 2.4, 0.36, U, 1.5, 2, (-1, 0), library(40 + i, 4)); use(f"back{i}", 0.98, y, 2.4, 0.36, U, 1.5, 2, (1, 0), library(50 + i, 4))
    for i, y in enumerate((-4.6, -1.5, 1.6, 4.7)): use(f"arm{i}", -1.75, y, 0.95, 0.9, U, 0.46, 2, (1, 0), sofa(LEATHER, 1))
    def globe(q, w, d, hh): [q.tube((0.24 * math.cos(a), 0.24 * math.sin(a), -hh / 2), (0.1 * math.cos(a), 0.1 * math.sin(a), 0), 0.018, OAK, 6) for a in (0.5, 2.6, 4.7)]; pl.ball(q, (0, 0, hh / 2 - 0.3), 0.29, "paint#7f9fa8@0.2", 18, 10); q.lathe([(0.33, 0), (0.36, 0), (0.36, 0.02), (0.33, 0.02)], (0, 0, hh / 2 - 0.31), OAK, 18)
    use("globe", 2.7, 1.9, 0.7, 0.7, U, 1.1, 2, (1, 0), globe)
    for x, y in ((-0.8, -5.0), (-0.8, 0.0), (-0.8, 5.0), (4.6, -5.0), (4.6, 0.0), (4.6, 5.0)): b.lamp(x, y, top, 0.3, 1.2, "main", 700, 7, light=x < 0)
    q, _, r = signs.frame(b.on(5, YN + 0.5, U), 4.6, YN + 0.1, U + 1.4, (0, 1), 1.9, 0.8, OAK, "paint#3f5a4c@0.2", 0.03); f = b.on(5, YN + 0.5, U); [f.text(t, q(0, 0.52 - 0.2 * i, 0.002), 0.11, PAPER, 0.001, right=r, fit=1.6) for i, t in enumerate(("NO TALK", "NO FOOD", "NO PANIC"))]
    own = lambda name, *a, **k: put(kit, f"occ.read.{name}", *a, set_=SET, **k); own("map", 4.8, -2.0, 1.2, 0.8, U + 0.74, 0.03, 2, (0, 1), lambda q, w, d, hh: (q.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2 - 0.01), "canvas#c9b48a@0.4", "z-"), [q.box((x - 0.03, y - 0.03, hh / 2 - 0.01), (x + 0.03, y + 0.03, hh / 2 + 0.04), t, "z-") for x, y, t in ((-0.3, 0.1, CLOAK), (0.1, -0.2, CLOAK), (0.35, 0.15, "paint#2f5a8c@0.1"))]), kind="rail", supports="read.table1"); own("spears", 6.9, 0.2, 1.4, 0.4, U, 1.25, 2, (-1, 0), lambda q, w, d, hh: spears(q, w, d, hh, 7, 2.3)); hang(kit, "occ.read.flag", (7.12, 0.2, U + 3.0), 1.5, 1.6, PI / 2, "hall.w.1", 2, seed=4)


def long_table(m, w, d, h): m.box((-w / 2, -d / 2, h / 2 - 0.05), (w / 2, d / 2, h / 2), OAK); [m.box((x - 0.04, -d / 2 + 0.12, -h / 2), (x + 0.04, d / 2 - 0.12, h / 2 - 0.05), "planks#8a6238@0.3", "z- z+") for x in (-w / 2 + 0.25, w / 2 - 0.25)]; m.box((-w / 2 + 0.25, -0.03, -h / 2 + 0.15), (w / 2 - 0.25, 0.03, -h / 2 + 0.23), "planks#8a6238@0.3")


# ---- Outside.

def outside(h, dorm, site, front):
    kit, b, s = h.kit, h.inside, h.street; PAVE, KERB, SIDE, BRICKS = "concreteWorn#b9b2a0@0.45", "ashlar#d9cfb4@0.35", "ledgestone#cfc3a4@0.45", "brickOld#93573f@0.45"; T = G - 0.015; PX, P0, P1 = -7.38, NY1, SY0
    # The porch: a raised brick floor, cream posts on brick plinths, a lean-to of dark metal.
    s.pad(PX, P0, MX0, P1, T, 1.9, "tileFloor#8f4a35@0.35", BRICK, cut=3.9); ys = (P0 + 0.32, -5.9, -3.7, -1.25, 1.25, 3.7, 5.9, P1 - 0.32); xc = PX + 0.3; top = 4.02
    for i, y in enumerate(ys): m = kit.panel(f"porch.c{i}", "column", "woodPost", (xc, y, (T + top) / 2), 0, 0, (0.42, top - T, 0.42), 0, supports="").mesh((xc, y, T)); q = top - T; m.box((-0.21, -0.21, 0), (0.21, 0.21, 0.95), BRICK, "z-"); m.box((-0.25, -0.25, 0.95), (0.25, 0.25, 1.03), BAND); m.box((-0.13, -0.13, 1.03), (0.13, 0.13, q - 0.16), CREAM, "z- z+"); m.box((-0.2, -0.2, q - 0.16), (0.2, 0.2, q), BAND)
    for i in range(7): a, c = ys[i], ys[i + 1]; kit.panel(f"porch.b{i}", "wall", "woodPost", (xc, (a + c) / 2, 4.14), 0, 0, (0.24, 0.24, c - a), 0, supports=f"porch.c{i},porch.c{i + 1}").mesh((0, 0, 0)).box((xc - 0.12, a - 0.2 * (i == 0), 4.02), (xc + 0.12, c + 0.2 * (i == 6), 4.26), BLUE)
    made = tile_roof(kit, "lean", [[(PX - 0.6, P0 + 0.02, 4.12), (PX - 0.6, P1 - 0.02, 4.12), (MX0 - 0.02, P1 - 0.02, 4.88), (MX0 - 0.02, P0 + 0.02, 4.88)]], 1, 4.12, METAL, step=(3.9, 9), wood="planks#4b5663@0.3", gutter="steel#55616c@0.3"); [p.props.update(supports=",".join(f"porch.b{i}" for i in range(7))) for p in made]
    for i in (1, 3, 5): y = (ys[i] + ys[i + 1]) / 2; m = kit.panel(f"porch.l{i}", "rail", "metalSheet", (xc, y, 3.72), 0, 0, (0.3, 0.6, 0.3), 0, supports=f"porch.b{i}").mesh((0, 0, 0)); lantern(m, xc, y, 3.45, 4.02); kit.light((xc, y, 3.3), WARM, 650, 8, "walk")
    for i in (0, 2, 3, 4, 6): s.pipe_rail((xc, ys[i] + 0.22, T), (xc, ys[i + 1] - 0.22, T), picket=True)
    for y in (-0.1,): s.bench(-3.35, y, T, PI / 2)
    for i, y in enumerate((-6.9, 6.7, -2.0, 1.9)): put(kit, f"porch.rock{i}", -4.2, y, 0.7, 0.8, T, 0.62, 0, (-1, 0), rocker, outside=True)
    for y in (-7.0, 6.8): s.pot(-6.4, y, T, 0.4)
    # Two curved stairs that come down toward each other.
    R0, R1, n, g = 1.72, 3.44, 9, C; rise = (T - g) / (n + 1)
    for o, tag in ((-1, "n"), (1, "s")):
        cx, cy = PX, o * 2.2; P = lambda a, r: (cx - r * math.sin(a), cy + o * r * math.cos(a))
        for k in range(n):
            a0, a1 = PI / 2 * k / n, PI / 2 * (k + 1) / n; z = T - rise * (k + 1); q = [P(a0, R0), P(a0, R1), P((a0 + a1) / 2, R1), P(a1, R1), P(a1, R0)]; xs, ys_ = [p[0] for p in q], [p[1] for p in q]; mid = ((min(xs) + max(xs)) / 2, (min(ys_) + max(ys_)) / 2); low = -0.75
            p = kit.panel(f"curve.{tag}{k}", "floor", "slab", (*mid, (z + low) / 2), 0, 0, (max(xs) - min(xs), max(ys_) - min(ys_), z - low), 0, outline=[round(v, 4) for e in q for v in (e[0] - mid[0], e[1] - mid[1])]); m = p.mesh((0, 0, 0)); m.face([(*e, z) for e in q], BRICKS, (0, 0, 1)); an = (a0 + a1) / 2
            m.quad((*P(a1, R0), z - rise - (0.3 if k == n - 1 else 0.02)), (*P(a1, R1), z - rise - (0.3 if k == n - 1 else 0.02)), (*P(a1, R1), z), (*P(a1, R0), z), KERB, (-math.cos(a1), -o * math.sin(a1), 0)); m.quad((*P(a0, R0), low + 0.3), (*P(a1, R0), low + 0.3), (*P(a1, R0), z), (*P(a0, R0), z), BRICK, (math.sin(an), -o * math.cos(an), 0))
            for u, v in ((a0, an), (an, a1)): m.quad((*P(u, R1), low + 0.3), (*P(v, R1), low + 0.3), (*P(v, R1), z), (*P(u, R1), z), BRICK, (-math.sin(an), o * math.cos(an), 0))
        for r in (R0 + 0.07, R1 - 0.07):
            for i in range(3): a0, a1 = PI / 2 * i / 3 + 0.02, PI / 2 * (i + 1) / 3 - (0.05 if i == 2 else 0); at = lambda a: (*P(a, r), T - rise * (0.6 + n * a / (PI / 2))); s.pipe_rail(at(a0), at(a1), picket=True)
    # The court: paving, the tree the hall is named after in a round bed, a path and steps to the street through the limestone wall.
    s.pad(-15.9, -4.2, PX, 4.2, g, 0.8, PAVE, SIDE, cut=4.0); retama(kit, s, -13.2, 0.0, g); [s.bench(-14.9, y, g, -PI / 2) for y in (-3.2, 3.2)]
    for o in (-1, 1): m = kit.panel(f"bed{o}", "rail", "railing", (PX - 0.8, o * 2.2, g + 0.3), 0, 0, (1.4, 0.8, 2.6), 0).mesh((PX, o * 2.2, g)); m.face([(-1.6 * math.sin(PI * i / 10), 1.6 * math.cos(PI * i / 10), 0.12) for i in range(11)], "gravelRoof#6f675a@0.5", (0, 0, 1)); [agave(m, x, y, 0.12, 0.45 + 0.1 * k, k) for k, (x, y) in enumerate(((-0.6, 0.8), (-1.0, 0.0), (-0.55, -0.85)))]
    site.apron("path", (-15.9, -1.3), (-15.9, 1.3), 6.5, PAVE, SIDE, step=1.3, lift=0.15); z1 = site.natural(-22.4, -1.5) + 0.12; z0 = site.natural(-24.6, -1.5) + 0.1; k = max(3, round((z1 - z0) / 0.15)); s.steps((-22.4 - 0.36 * (k - 1), 0, z0), (-22.4, 0, z1), 3.0, k, KERB, KERB)
    for o in (-1, 1):
        pts = [(-22.75, o * 1.75), (-22.75, o * 6.6), (-22.75, o * 11.6)]; tops = [site.natural(-22.0, y) + 0.5 for _, y in pts]; s.wall(pts if o > 0 else pts[::-1], -3.2, tops if o > 0 else tops[::-1], 0.42, SIDE, KERB)
        s.block(-23.05, o * 1.98 - 0.32, -22.4, o * 1.98 + 0.32, -3.0, z1 + 1.15, SIDE, KERB, kind="column", build="limestone"); s.lamp(-19.6, o * 2.6, site.natural(-19.6, o * 2.6) + 0.05)
    m = kit.panel("name.street", "rail", "metalSheet", (-22.98, 4.4, site.natural(-22.0, 4.4) + 0.12), 0, 0, (0.06, 0.4, 3.4), 0).mesh((0, 0, 0)); m.text("RETAMA HALL", (-22.98, 4.4, site.natural(-22.0, 4.4) + 0.0), 0.3, IRON, 0.03, right=(0, -1, 0), fit=3.2)
    m = kit.panel("name", "rail", "metalSheet", (xc - 0.14, 0, 4.14), 0, 0, (0.05, 0.24, 1.9), 0, supports="porch.b3").mesh((0, 0, 0)); m.text("RETAMA", (xc - 0.125, 0, 4.05), 0.18, BAND, 0.02, right=(0, -1, 0), fit=1.6)
    # Doors at the ends of the wings, the lower doors, the west door.
    s.pad(NX0 - 1.4, NC - 1.0, NX0, NC + 1.0, T, 1.6, PAVE, SIDE); g1 = site.natural(NX0 - 0.7, NC + 4.0) + 0.04; k = round((T - g1) / 0.165); s.steps((NX0 - 0.7, NC + 1.0 + 0.29 * (k - 1), g1), (NX0 - 0.7, NC + 1.0, T), 1.35, k, PAVE, BRICK); s.pipe_rail((NX0 - 1.36, NC - 0.95, T), (NX0 - 1.36, NC + 1.0, T), picket=True); s.pipe_rail((NX0 - 0.05, NC - 0.95, T), (NX0 - 1.36, NC - 0.95, T), picket=True); s.pipe_rail((NX0 - 1.36, NC + 1.0 + 0.29 * (k - 1), g1), (NX0 - 1.36, NC + 1.0, T), picket=True); lantern_on(kit, b, (NX0, NC - 1.0), G + 2.1, (-1, 0), "ne.1.2")
    s.pad(SX1, SC - 1.0, SX1 + 1.4, SC + 1.0, T, 1.6, PAVE, SIDE); g1 = site.natural(SX1 + 0.7, SC + 3.4) + 0.04; k = round((T - g1) / 0.165); s.steps((SX1 + 0.7, SC + 1.0 + 0.29 * (k - 1), g1), (SX1 + 0.7, SC + 1.0, T), 1.35, k, PAVE, BRICK); s.pipe_rail((SX1 + 1.36, SC - 0.95, T), (SX1 + 1.36, SC + 1.0, T), picket=True); s.pipe_rail((SX1 + 0.05, SC - 0.95, T), (SX1 + 1.36, SC - 0.95, T), picket=True); s.pipe_rail((SX1 + 1.36, SC + 1.0 + 0.29 * (k - 1), g1), (SX1 + 1.36, SC + 1.0, T), picket=True); lantern_on(kit, b, (SX1, SC - 1.0), G + 2.1, (1, 0), "sw.1.2")
    y = -5.875; s.pad(MX1, y - 1.1, MX1 + 1.6, y + 1.1, T, 0.8, PAVE, SIDE); site.apron("walk.w", (MX1 + 1.6, y + 1.0), (MX1 + 1.6, y - 1.0), 2.4, PAVE, SIDE, step=1.0, level=lambda q: T, lift=0.05); lantern_on(kit, b, (MX1, y + 1.05), G + 2.1, (1, 0), "w.1.3")
    T2 = D - 0.015; s.pad(SX0, SC - 0.6, SX0 + 0.4, SC + 0.6, D - 0.003, 0.5, KERB); s.pad(SX0 - 1.6, SC - 1.1, SX0, SC + 1.1, T2, 0.8, PAVE, SIDE); g1 = site.natural(SX0 - 2.8, SC) + 0.04; k = max(2, round((g1 - T2) / 0.16)); s.steps((SX0 - 1.6, SC, T2), (SX0 - 1.6 - 0.32 * (k - 1), SC, g1), 2.0, k, KERB, SIDE) if g1 - T2 > 0.16 else site.apron("walk.se", (SX0 - 1.6, SC - 1.0), (SX0 - 1.6, SC + 1.0), 2.4, PAVE, SIDE, step=1.0, level=lambda q: T2, lift=0.05); lantern_on(kit, b, (SX0, SC + 1.05), D + 2.1, (-1, 0), "se.1.2")
    x = sx(5.5); s.pad(x - 0.62, SY1 - 0.4, x + 0.62, SY1, D - 0.003, 0.5, KERB); s.pad(x - 1.1, SY1, x + 1.1, SY1 + 1.5, T2, 0.8, PAVE, SIDE); site.apron("walk.s", (x - 1.0, SY1 + 1.5), (x + 1.0, SY1 + 1.5), 2.2, PAVE, SIDE, step=1.0, level=lambda q: T2, lift=0.05); lantern_on(kit, b, (x + 1.05, SY1), D + 2.1, (0, 1), "s.1.5")
    # Occupation.
    for o in (-1, 1): sandbags(s, -21.6, o * 2.9, site.natural(-21.6, o * 2.9) - 0.03, PI / 2, 2.4, 4); standard(kit, s, (-12.2, o * 3.7, g), 3.8, SET)
    for i in (2, 4): hang(kit, f"occ.porch{i}", (xc - 0.15, (ys[i] + ys[i + 1]) / 2, 4.05), 1.4, 1.7, PI / 2, f"porch.b{i}", 1, seed=5 + i)
    def fire(q, w, d, hh): q.lathe([(0.16, 0), (0.2, 0.05), (0.08, 0.12), (0.08, 0.5), (0.36, 0.72), (0.42, 0.9), (0.38, 0.9), (0, 0.74)], (0, 0, -hh / 2), IRON, 14); embers(q, 0.6, 0.6, -hh / 2 + 0.82, 5, 34)
    put(kit, "occ.fire", -10.0, 0.0, 0.8, 0.8, g, 0.95, 0, (0, 1), fire, set_=SET, build="metalSheet", outside=True); kit.light((-10.0, 0.0, g + 1.7), FIRE, 3800, 15, SET); kit.light((-5.0, 0.0, T + 2.0), FIRE, 700, 8, SET)
    places(kit)


def rocker(m, w, d, h):
    """A rocking chair of painted wood."""
    t = "planks#e0d6bd@0.35"; [m.beam((x, y0, -h / 2 + z0), (x, y1, -h / 2 + z1), 0.04, 0.05, t) for x in (-0.27, 0.27) for y0, z0, y1, z1 in ((-0.42, 0.09, 0.0, 0.03), (0.0, 0.03, 0.46, 0.12), (-0.24, 0.05, -0.24, 0.62), (0.2, 0.05, 0.34, 1.12), (-0.28, 0.62, 0.28, 0.64))]
    for i in range(5): m.box((-0.25, -0.24 + 0.09 * i, -h / 2 + 0.4), (0.25, -0.17 + 0.09 * i, -h / 2 + 0.425), t)
    for i in range(5): x = -0.2 + 0.1 * i; m.beam((x, 0.24, -h / 2 + 0.45), (x, 0.335, -h / 2 + 1.05), 0.055, 0.015, t, up=(0, 1, 0))
    m.beam((-0.29, 0.345, -h / 2 + 1.1), (0.29, 0.345, -h / 2 + 1.1), 0.03, 0.09, t)


def agave(m, x, y, z, r, seed):
    for i in range(9): a = 2 * PI * i / 9 + seed; c, s = math.cos(a), math.sin(a); w = 0.05; tip = (x + r * c, y + r * s, z + r * (0.75 if i % 2 else 0.4)); [m.face([(x + 0.05 * c - s * w, y + 0.05 * s + c * w, z), tip, (x + 0.05 * c + s * w, y + 0.05 * s - c * w, z)], ("paint#7f957f@0.35", "paint#6f8a78@0.35")[i % 2], (c * o, s * o, -o * 0.8)) for o in (-1, 1)]


def retama(kit, s, x, y, z):
    """The thorn tree the hall is named after: green bark, thin hanging twigs, a few yellow flowers left, lamps wound round the stem."""
    m = kit.panel("tree.bed", "parapet", "limestone", (x, y, z + 0.24), 0, 0, (2.3, 0.48, 2.3), 0).mesh((x, y, z)); m.lathe([(1.2, 0), (1.2, 0.4), (1.25, 0.4), (1.25, 0.48), (0.95, 0.48), (0.95, 0.4)], (0, 0, 0), "ashlar#d9cfb4@0.35", 24); m.lathe([(0.95, 0.4), (0, 0.44)], (0, 0, 0), "gravelRoof#6f675a@0.5", 24); [agave(m, 0.68 * math.cos(a), 0.68 * math.sin(a), 0.42, 0.3, k) for k, a in enumerate((0.4, 2.4, 4.4))]
    t = kit.panel("tree", "column", "woodPost", (x, y, z + 1.5), 0, 0, (0.3, 2.1, 0.3), 0, supports="tree.bed"); m = t.mesh((x, y, z)); r = rnd(77); BARK, LEAF = "paint#6f8448@0.35", ("paint#8a9a4e@0.35", "paint#7a8c46@0.35", "paint#9aa65a@0.35")
    P = [(0, 0, 0.42), (0.06, 0.05, 1.1), (-0.02, 0.1, 1.75), (0.05, 0.02, 2.4)]; [m.tube(a, c, 0.09 - 0.015 * i, BARK, 8, 0.075 - 0.015 * i) for i, (a, c) in enumerate(zip(P, P[1:]))]
    for i in range(9):
        a = 2 * PI * i / 9 + 0.5 * next(r); q = P[1 + i % 3]; l = 1.3 + 0.7 * next(r); e = (q[0] + l * 0.55 * math.cos(a), q[1] + l * 0.55 * math.sin(a), q[2] + 0.75 + 0.45 * next(r)); f = (q[0] + l * math.cos(a), q[1] + l * math.sin(a), e[2] + 0.1); m.tube(q, e, 0.04, BARK, 6, 0.026); m.tube(e, f, 0.026, BARK, 5, 0.012)
        for k in range(9):
            u = 0.15 + 0.85 * next(r); c = [e[j] + (f[j] - e[j]) * u for j in range(3)]; d = a + (next(r) - 0.5) * 2.6; ln = 0.5 + 0.35 * next(r); tip = (c[0] + 0.45 * ln * math.cos(d), c[1] + 0.45 * ln * math.sin(d), c[2] - ln); mid = (c[0] + 0.32 * ln * math.cos(d), c[1] + 0.32 * ln * math.sin(d), c[2] - 0.25 * ln); w = (-0.045 * math.sin(d), 0.045 * math.cos(d))
            for o in (-1, 1): m.face([c, (mid[0] + w[0], mid[1] + w[1], mid[2]), tip, (mid[0] - w[0], mid[1] - w[1], mid[2])], LEAF[k % 3], (o * math.cos(d), o * math.sin(d), 0.4 * o))
            k % 4 == 0 and m.lathe([(0, -0.03), (0.035, 0), (0, 0.03)], mid, "paint#e2b52e@0.1", 6)
    for i in range(26): t_ = i / 26; z_ = 0.5 + 1.9 * t_; a = 9 * 2 * PI * t_ * 0.6; m.box((0.04 + 0.1 * math.cos(a) - 0.014, 0.05 + 0.1 * math.sin(a) - 0.014, z_), (0.04 + 0.1 * math.cos(a) + 0.014, 0.05 + 0.1 * math.sin(a) + 0.014, z_ + 0.035), "paint#ffd692@0!1.7")
    kit.light((x, y, z + 1.9), WARM, 420, 7, "walk")


def places(kit):
    o = kit.place; a, d, g, u, t, e = "Retama Hall: ways in", "Retama Hall: lower floor", "Retama Hall: lobby floor", "Retama Hall: upper floor", "Outside, under cover", "Occupation: set `occupied`"
    for n, p, w in (("West door", (15.2, -5.9, G), "level"), ("North wing door", (-18.9, NC, G), "steps"), ("South wing door", (18.4, SC, G), "steps"), ("Lower door, east", (-18.6, SC, D), ""), ("Lower door, south", (sx(5.5), 22.2, D), "")): o(a, n, p, w)
    o(t, "Porch", (-5.0, -3.0, G), "two curved stairs, two double doors"); o(t, "Court", (-11.4, 2.2, C), "round bed with the retama tree")
    for n, p, w in (("Laundry", (sx(0.35), 12.9, D), "two rows of washers"), ("Bicycle store", (sx(3.0), 12.0, D), ""), ("Boilers", (sx(4.4), 12.6, D), "")): o(d, n, p, w)
    for n, p, w in (("Lobby", (2.9, 1.6, G), "brick piers, black sofas"), ("Long counter", (9.5, 2.0, G), "9 m, nine stools"), ("Kitchen", (12.2, 2.0, G), "behind the counter, open at both ends"), ("Mail room", (sx(8.4), 12.4, G), "")): o(g, n, p, w)
    for n, p, w in (("Reading hall", (2.6, -2.2, U), "over the lobby, two doors"), ("Middle corridor", (8.15, 0.0, U), "joins the wings")): o(u, n, p, w)
    for n, p, w in (("Court post", (-10.0, 1.6, C), "fire basket, standards"), ("Street post", (-21.0, 0.0, -1.0), "sandbags"), ("Lobby fire", (4.4, 0.1, G), "brazier"), ("Officers", (3.2, -3.4, U), "map on the second table")): o(e, n, p, w)
