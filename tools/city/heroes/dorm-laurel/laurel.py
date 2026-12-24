"""Laurel Hall floor by floor: the lobby with its copper hood, the round corner, the porch, and what the army leaves there."""
import math

import plant as pl
import signs
from common import basket, bicycles, boilers, entry, fountain, lantern, lantern_on, laundry, music, shop, tennis, trunks, wash
from dorm import CLOAK, SET, WARM, library, seat, shield, spears, sword, tile_roof, under
from heraldry import hang, sandbags, standard
from modern import fridge, kitchen, plant_pot, sofa
from parish import low_table
from plant import BLACK, BRASS, IRON, PAPER, STEEL, WHITE, WOOD, put
from shell import rnd
from shops import embers, papers

PI = math.pi; K, L, M, T, E = -3.3, 0.0, 3.3, 6.95, 10.55; LEVEL = {K: (-0.3, 0), L: (3.05, 1), M: (6.7, 2), T: (10.43, 3)}
PC, PN, PS, PW = 3.736, 3.378, 3.524, 3.303; XE, XW, YN, YS = 7.91, 9.85, 15.13, 17.07; CX, CY = 9.9, 17.3
BRICK, STONE, TRIM, FIRE = "brickOld#8a4f38@0.4", "ashlar#d9cfb8@0.35", "stucco#cfc3a6@0.35", "#ff9a4c"
COPPER, COPPER2, ORANGE, GLOW, TEAK = "steel#b5653a@0.3", "steel#94502f@0.35", "canvas#c4622a@0.4", "paint#ff8a2c@0!1.1", "planks#9a6238@0.2"


def inside(h, dorm, site, plan):
    kit, b = h.kit, h.inside
    def wall(name, a, c, z, doors=(), **k): top, st = LEVEL[z]; return b.partition(name, a, c, z, top, st, doors, thick=k.pop("thick", 0.14), **k)
    door = lambda at, leaf="open", **k: {**dict(at=at, wide=0.95, high=2.08, leaf=leaf, panels="none", swing=1), **k}
    row = lambda tag, p, q, z, cuts, rooms, number, ends, **k: dorm.row(f"{tag}{LEVEL[z][1]}", p, q, 5.57 if abs(p[0] - q[0]) < 0.01 else 5.54, z, *LEVEL[z], cuts, rooms, number, {}, ends, **k)
    bays = lambda n, w: [w * i for i in range(n + 1)]; passage = lambda k: lambda n: entry(n, k); way = lambda w, at: dict(wide=1.7, at=at, leaf=None, high=2.3, number=False)
    # North wing, court side (going south) and North LBJ side (going north).
    row("c", (XE, -20.3), (XE, 9.59), L, bays(8, PC), ["stay", "shut", wash, "shut", "bare", (passage(0), way(1.7, 5.5 * PC)), "shut", "pack"], 101, (True, True))
    row("c", (XE, -9.1), (XE, 9.59), M, bays(5, PC), ["shut", "army", "shut", wash, "shut"], 201, (True, True)); row("ca", (XE, -20.3), (XE, -12.83), T, bays(2, PC), ["shut", "shut"], 301, (True, True)); row("cb", (XE, -9.1), (XE, 9.59), T, bays(5, PC), ["bare", "shut", "stay", wash, "shut"], 303, (True, True))
    row("w", (XW, 14.02), (XW, -20.3), L, [0, 5.2, 8.7, 15.55, 19.15, 25.95, 29.55, 34.32], [tennis, bicycles, laundry, trunks, boilers, shop, music], None, (True, True), door_at=1.0)
    row("w", (XW, 14.02), (XW, -9.1), M, bays(7, PW), ["stay", "shut", "shut", "bare", "shut", "pack", "shut"], 221, (True, True)); row("w", (XW, 14.02), (XW, -23.8), T, [*bays(7, PW), *[23.12 + PC * i for i in (1, 2, 3)], 37.82], ["shut", "pack", "shut", "shut", "army", "shut", "shut", "shut", "stay", "shut", "shut"], 321, (True, False))
    # South wing, court side (going east) and street side (going west).
    row("n", (2.34, YN), (-14.55, YN), L, bays(5, PN), ["shut", "shut", "shut", wash, "shut"], 141, (True, True)); row("n", (2.34, YN), (-14.55, YN), M, bays(5, PN), ["shut", wash, "shut", "army", "shut"], 241, (True, True)); row("n", (2.34, YN), (-14.55, YN), T, bays(5, PN), ["shut", "bare", "shut", "shut", "shut"], 341, (True, True))
    row("n", (2.34, YN), (-14.55, YN), K, [0, 2 * PN, 3 * PN, 4 * PN, 5 * PN], [canteen, "shut", (passage(1), way(1.7, 3.5 * PN)), "shut"], None, (True, True))
    row("s", (-17.9, YS), (6.77, YS), L, bays(7, PS), ["shut", "bare", "shut", "shut", "stay", "shut", "shut"], 161, (False, True)); row("s", (-17.9, YS), (6.77, YS), M, bays(7, PS), ["shut", "stay", "shut", "bare", "shut", "shut", "pack"], 261, (False, True)); row("s", (-17.9, YS), (6.77, YS), T, bays(7, PS), ["army", "shut", "shut", "stay", "shut", "pack", "shut"], 361, (False, True))
    row("s", (-17.9, YS), (6.77, YS), K, bays(7, PS), ["shut", "bare", "shut", "shut", "shut", (passage(2), way(1.7, 5.5 * PS)), "shut"], 61, (False, True))

    # Stairs, corners and ends.
    for z in (K, L, M, T):
        k = LEVEL[z][1]; wall(f"st.a{k}", (2.34, 9.66), (XE, 9.66), z) if z == K else None; wall(f"st.b{k}", (2.34, 10.75), (XE, 10.75), z); wall(f"st.c{k}", (2.34, 14.05), (XE, 14.05), z); wall(f"st.d{k}", (XE, 9.59), (XE, 10.75), z); wall(f"st.e{k}", (XE, 14.05), (XE, YN), z); wall(f"st.f{k}", (XE, YN), (2.34, YN), z)
        if z > K: wall(f"rd.a{k}", (XW, 14.09), (11.85, 14.09), z); wall(f"nst{k}", (2.34, -20.3), (XE, -20.3), z) if z == T else None
    wall("k.w", (9.85, 9.59), (9.85, 17.07), K, thick=0.2, build="block"); wall("k.s", (6.84, 17.1), (9.85, 17.1), K, thick=0.2, build="block")
    wall("l.n", (XW, -23.8), (XW, -20.3), L, [door(1.7, "shut")]); wall("m.office", (XW, -23.8), (XW, -20.3), M, [door(1.2, "open", swing=-1)])

    # Corridors.
    c = dorm.corridor
    for z, boards in ((L, ((14.2, 1, 1),)), (M, ()), (T, ((26.0, 1, 3),))):
        top, st = LEVEL[z]
        if z == M: c("cn2", (8.88, -9.0), (8.88, 14.0), z, top, st, boards=((13.6, 1, 2),)); c("cn2b", (8.88, -23.8), (8.88, -20.4), z, top, st)
        else: c(f"cn{st}", (8.88, -23.8), (8.88, 14.0), z, top, st, boards=boards)
        c(f"cs{st}", (-17.9, 16.1), (6.8, 16.1), z, top, st, boards=((12.55, -1, 4 + st),))
    c("cs0", (-17.9, 16.1), (9.7, 16.1), K, -0.3, 0)
    for z in (K, L, M, T): top, st = LEVEL[z]; dorm.fire_door(f"fire.s{st}", (2.2, YS - 0.07), (2.2, YN + 0.07), z, top, st)
    for z in (L, T): top, st = LEVEL[z]; dorm.fire_door(f"fire.n{st}", (XE + 0.07, -20.35), (XW - 0.07, -20.35), z, top, st)
    for x, y, z, a in ((8.88, -21.0, L, (0, 1)), (8.88, 1.2, L, (0, 1)), (8.88, 9.4, L, (0, 1)), (8.88, 9.4, M, (0, 1)), (8.88, 9.4, T, (0, 1)), (8.88, -21.0, T, (0, 1)), (-13.6, 16.1, L, (1, 0)), (-13.6, 16.1, M, (1, 0)), (-13.6, 16.1, T, (1, 0)), (1.0, 16.1, K, (1, 0)), (-13.6, 16.1, K, (1, 0)), (8.88, -22.2, M, (0, 1))): dorm.exit(x, y, LEVEL[z][0], a)
    for x, y, z, f in ((XE + 0.07, -10.9, L, (1, 0)), (XE + 0.07, 10.2, M, (1, 0)), (XE + 0.07, 10.2, T, (1, 0)), (4.6, YN + 0.07, L, (0, 1)), (4.6, YN + 0.07, T, (0, 1)), (4.6, YN + 0.07, K, (0, 1))): pl.extinguisher(b, x, y, z, f)
    for at, f, z in (((5.4, YN + 0.07), (0, 1), M), ((5.4, YN + 0.07), (0, 1), T), ((XE + 0.07, 14.6), (1, 0), L)): fountain(b, at, f, z)
    for z in (L, M, T): corner(dorm, z)
    lobby(h, dorm); office(h, dorm); lookout(h, dorm)


# ---- Rooms of this hall alone.

def bench_round(m, z, r=2.95, deep=0.5, a0=2.25, a1=-0.65, n=14):
    """A teak bench along the windows of the round corner."""
    P = lambda a, q, e: (CX + q * math.cos(a), CY + q * math.sin(a), z + e)
    for i in range(n):
        a, c = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; m.quad(P(a, r, 0.44), P(c, r, 0.44), P(c, r - deep, 0.44), P(a, r - deep, 0.44), TEAK, (0, 0, 1)); m.quad(P(a, r - deep, 0.38), P(c, r - deep, 0.38), P(c, r - deep, 0.44), P(a, r - deep, 0.44), TEAK, (-math.cos(a), -math.sin(a), 0)); m.quad(P(a, r - deep + 0.08, 0), P(c, r - deep + 0.08, 0), P(c, r - deep + 0.08, 0.38), P(a, r - deep + 0.08, 0.38), "paint#5b5247@0.3", (-math.cos(a), -math.sin(a), 0))
    for a, o in ((a0, 1), (a1, -1)): m.quad(P(a, r, 0), P(a, r - deep, 0), P(a, r - deep, 0.44), P(a, r, 0.44), TEAK, (-math.sin(a) * o, math.cos(a) * o, 0))


def corner(dorm, z):
    """The round corner on each floor: a compass in the floor, a bench along the windows, and one thing in the middle."""
    b = dorm.b; top, st = LEVEL[z]; m = b.on(CX + 0.6, CY + 0.6, z); up = (0, 0, 1)
    for i in range(16):  # compass
        a = 2 * PI * i / 16 + 0.13; r, q = (1.5, z + 0.012) if i % 4 == 0 else (1.1, z + 0.008) if i % 2 == 0 else (0.75, z + 0.004)
        for o in (-1, 1): m.face([(CX, CY, q), (CX + 0.45 * math.cos(a + o * 0.35), CY + 0.45 * math.sin(a + o * 0.35), q), (CX + r * math.cos(a), CY + r * math.sin(a), q)], ("tileFloor#e5dcc4@0.2", "tileFloor#3a3330@0.2")[(o > 0)] if i % 2 == 0 else "tileFloor#c98a4a@0.2", up)
    n = 32; [m.quad(*[(CX + q * math.cos(2 * PI * k / n), CY + q * math.sin(2 * PI * k / n), z + 0.003) for q, k in ((1.62, i), (1.62, i + 1), (1.75, i + 1), (1.75, i))], "tileFloor#3a3330@0.2", up) for i in range(n)]
    bench_round(m, z); globes(b, [(CX + 0.75 * math.cos(a), CY + 0.75 * math.sin(a), 0.7 + 0.25 * i) for i, a in enumerate((0.4, 2.5, 4.6))], top); dorm.kit.light((CX, CY, top - 1.0), "#ffb070", 1300, 8, "main")
    if z == M:
        put(dorm.kit, "corner.table", CX + 0.55, CY + 0.35, 1.0, 1.0, M, 0.74, 2, (0, -1), lambda q, w, d, hh: (q.lathe([(0.5, 0.0), (0.5, 0.04), (0, 0.04)], (0, 0, hh / 2 - 0.04), TEAK, 18), q.lathe([(0.24, 0), (0.05, 0.05), (0.05, hh - 0.04)], (0, 0, -hh / 2), IRON, 12))); g = b.on(CX + 0.5, CY, M); papers(g, CX + 0.5, CY + 0.35, M + 0.74, 3, 4)
        for a in (0.4, 2.0): seat(g, CX + 0.55 + 0.85 * math.cos(a), CY + 0.35 + 0.85 * math.sin(a), M, a + PI / 2)
    if z == T:  # a brass telescope for the view down to the river
        def scope(q, w, d, hh): [q.tube((0.32 * math.cos(a), 0.32 * math.sin(a), -hh / 2), (0, 0, hh / 2 - 0.1), 0.016, TEAK, 6) for a in (0.5, 2.6, 4.7)]; q.tube((0, 0.45, hh / 2 - 0.12), (0, -0.55, hh / 2 + 0.3), 0.045, BRASS, 12); q.tube((0, 0.6, hh / 2 - 0.18), (0, 0.45, hh / 2 - 0.12), 0.028, BLACK, 9); q.tube((0, -0.55, hh / 2 + 0.3), (0, -0.68, hh / 2 + 0.355), 0.06, BRASS, 12)
        put(dorm.kit, "corner.scope", CX + 1.0, CY + 0.8, 0.5, 0.5, T, 1.3, 3, (0.7071, 0.7071), scope); put(dorm.kit, "corner.case", 10.9, 14.35, 1.6, 0.32, T, 1.7, 3, (0, 1), library(61, 4))
    if z == L: put(dorm.kit, "corner.drinks", 10.6, 14.55, 0.95, 0.75, L, 1.85, 1, (0, 1), drinks, build="metalSheet"); put(dorm.kit, "corner.snacks", 11.5, 14.55, 0.8, 0.75, L, 1.85, 1, (0, 1), snacks, build="metalSheet"); dorm.kit.light((10.9, 15.4, 1.4), "#ffd9a6", 300, 4, "main")
    own = lambda name, *a, **k: put(dorm.kit, f"occ.corner.{name}", *a, set_=SET, **k)
    if z == T: own("spears", 8.5, 19.0, 1.0, 0.4, T, 1.2, 3, (0.6, -0.8), lambda q, w, d, hh: spears(q, w, d, hh, 6, 2.2))


def drinks(m, w, d, h):
    m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), "paint#a8372a@0.3", "z-"); y = -d / 2 - 0.004; m.box((-w / 2 + 0.05, y, 0.15), (w / 2 - 0.05, y + 0.004, h / 2 - 0.06), "paint#f3e7cc@0.05!0.35", "y+"); m.text("COLD", (-0.02, y - 0.002, 0.42), 0.2, "paint#a8372a@0.1", 0.002, fit=0.8)
    for i in range(6): m.box((w / 2 - 0.2, y - 0.004, -0.02 - i * 0.09), (w / 2 - 0.08, y, 0.04 - i * 0.09), ("paint#6b3a2a@0.1", "paint#c98a2a@0.1", "paint#4a7a4a@0.1")[i % 3], "y+")
    m.box((-0.3, y - 0.004, -0.75), (0.15, y, -0.5), BLACK, "y+")


def snacks(m, w, d, h):
    m.box((-w / 2, -d / 2 + 0.12, -h / 2), (w / 2, d / 2, h / 2), "paint#4b5257@0.3", "z-"); y = -d / 2; [m.box((x0, y, -h / 2), (x1, y + 0.12, h / 2), "paint#4b5257@0.3", "z- y+") for x0, x1 in ((-w / 2, -w / 2 + 0.06), (w / 2 - 0.2, w / 2))]; m.box((-w / 2 + 0.06, y, -h / 2), (w / 2 - 0.2, y + 0.12, -h / 2 + 0.5), "paint#4b5257@0.3", "z- y+"); r = rnd(5)
    for k in range(5):
        z = -h / 2 + 0.55 + k * 0.25; m.box((-w / 2 + 0.06, y + 0.01, z), (w / 2 - 0.2, y + 0.12, z + 0.015), STEEL, "y+")
        for i in range(4):
            if next(r) < 0.6: x = -w / 2 + 0.12 + i * 0.125; m.box((x - 0.04, y + 0.05, z + 0.015), (x + 0.04, y + 0.1, z + 0.16), ("paint#c98b3a@0.1", "paint#a33a2e@0.1", "paint#4f7a5a@0.1", "paint#d8cfae@0.1")[int(next(r) * 4)], "z- y+")


def globes(b, spots, top, r=0.11):
    """Small orange globes on thin rods: (x, y, how far they hang)."""
    for x, y, hang_ in spots: m = under(b, x, y, top); m.tube((x, y, top - hang_ + r), (x, y, top), 0.008, BRASS, 5, caps=False); pl.ball(m, (x, y, top - hang_), r, GLOW, 12, 6); m.lathe([(0.05, 0), (0.05, 0.06), (0, 0.06)], (x, y, top - hang_ + r - 0.02), BRASS, 9)


def canteen(n):
    """The kitchen the last ones share, and the army's cooks after them."""
    n.put("counter", n.w / 2, n.deep - 0.32, 5.4, 0.62, 0.92, (0, -1), kitchen(True, 1.0, -1.2)); n.put("fridge", n.w - 0.4, n.deep - 0.4, 0.72, 0.7, 1.75, (0, -1), fridge()); n.put("fridge2", 0.4, n.deep - 0.4, 0.72, 0.7, 1.75, (0, -1), fridge("paint#b9b08a@0.3", False)); m = n.on(3, 3)
    for i, u in enumerate((2.3, 4.6)):
        n.put(f"table{i}", u, 2.55, 1.7, 0.85, 0.74, (0, -1), low_table)
        for j in range(4): (i + j) % 4 != 3 and seat(m, *n.P(u - 0.4 + 0.8 * (j % 2), 2.55 + (0.72 if j > 1 else -0.72)), n.turn(PI if j > 1 else 0))
    x, y, z = n.P(2.1, 2.5, 0.74); [m.lathe([(0.1, 0), (0.11, 0.02), (0.02, 0.01), (0, 0.01)], (x + 0.3 * i, y + 0.1 * (i % 2), z), WHITE, 11) for i in range(2)]; n.dorm.ceiling(n); n.poster(0, 2.2, (1, 0), 3); n.light(1.5, 4.0, 2.4, 600, 6, "main")
    own = lambda name, *a, **k: n.put(f"occ.{name}", *a, set_=SET, **k); own("pot", 0.65, 3.6, 0.75, 0.75, 0.9, (1, 0), cauldron); own("sacks", 6.2, 2.3, 1.2, 0.6, 0.55, (-1, 0), lambda q, w, d, hh: [basket(q, x, 0, -hh / 2, i) for i, x in enumerate((-0.35, 0.3))])


def cauldron(q, w, d, h):
    q.lathe([(0.1, 0.18), (0.3, 0.26), (0.36, 0.45), (0.32, 0.68), (0.35, 0.72), (0.31, 0.72), (0.28, 0.6), (0, 0.6)], (0, 0, -h / 2), IRON, 16); embers(q, 0.6, 0.6, -h / 2 + 0.01, 3, 14); [q.tube((0.4 * math.cos(a), 0.4 * math.sin(a), -h / 2), (0.3 * math.cos(a), 0.3 * math.sin(a), -h / 2 + 0.4), 0.02, IRON, 5) for a in (0.4, 2.5, 4.6)]; q.beam((0.1, 0, -h / 2 + 0.6), (0.36, 0.1, h / 2 + 0.25), 0.03, 0.03, WOOD)


def office(h, dorm):
    from modern import cabinet, desk
    b = h.inside; x0, y0 = 9.92, -23.8; desk(h.kit, b, "office.desk", 13.0, -22.2, M, 2, (0, 1), 1.6, 0.75, 4); put(h.kit, "office.cab", 15.1, -21.0, 1.0, 0.48, M, 1.3, 2, (-1, 0), cabinet(2, 4)); put(h.kit, "office.keys", 11.4, -23.62, 1.6, 0.3, M, 1.7, 2, (0, 1), library(23, 4)); b.lamp(12.6, -22, 6.7, 1.2, 0.3, "room", 700, 6); b.clock(13.2, -20.38, M, (0, -1)); plant_pot(b, 15.0, -23.3, M, 1.3, 6)


def lookout(h, dorm):
    """On the top floor the corridor looks over a rail down on the hood and the hearth."""
    b = h.inside; rail = {"top": TEAK, "bars": IRON, "steel": True}
    for i in range(2): b.rail(f"lookout{i}", (XE - 0.03, -12.76 + i * 1.83), (XE - 0.03, -10.93 + i * 1.83), T, 3, 1.0, rail)
    m = b.on(8.5, -11, T); top = 10.43
    for x0, y0, x1, y1, n in ((2.34, -9.2, XE, -9.2, (0, -1, 0)),): m.quad((x0, y0 - 0.02, M + 3.0), (x1, y0 - 0.02, M + 3.0), (x1, y0 - 0.02, top), (x0, y0 - 0.02, top), BRICK, n)
    put(h.kit, "lookout.bench", XW - 0.32, -11.0, 1.8, 0.42, T, 0.46, 3, (-1, 0), low_table)


# ---- The lobby.

def hood(m, z0):
    """The copper hood: cones set into one another, each flaring over the one above it."""
    steps = ((1.38, 0.72, 0.0, 1.05), (0.98, 0.52, 0.98, 1.05), (0.72, 0.4, 1.96, 1.0), (0.54, 0.31, 2.89, 0.95))
    for i, (r0, r1, z, hh) in enumerate(steps):
        a = z0 + z; m.lathe([(r0 - 0.03, 0.02), (r0, 0.0), (r0, 0.11)], (0, 0, a), COPPER2, 28); m.lathe([(r0, 0.11), (r1, hh)], (0, 0, a), COPPER, 28); m.lathe([(r1 - 0.02, hh - 0.02), (r0 - 0.03, 0.02)], (0, 0, a), "steel#4a332a@0.6", 28)
        for k in range(14): t = 2 * PI * k / 14; m.beam((r0 * math.cos(t), r0 * math.sin(t), a + 0.11), (r1 * math.cos(t), r1 * math.sin(t), a + hh), 0.018, 0.018, COPPER2, up=(math.cos(t), math.sin(t), 0.5), caps=False)
    m.lathe([(0.31, 0), (0.31, 2.4)], (0, 0, z0 + 3.8), COPPER, 22)


def lobby(h, dorm):
    kit, b = h.kit, h.inside; X0, X1, Y0, Y1 = 2.34, 15.42, -20.3, -9.1; top = 6.7; m = b.on(8.88, -14.7, M)
    def wall(name, a, c, doors=()): return b.partition(name, a, c, M, top, 2, doors, thick=0.14)
    wall("lob.ne", (X0, Y0), (XE, Y0)); wall("lob.nw", (XW, Y0), (X1, Y0), [dict(at=3.6, wide=0.95, high=2.08, leaf="shut", panels="none")]); wall("lob.se", (XE, Y1), (X0, Y1)); wall("lob.sw", (X1, Y1), (XW, Y1))
    dorm.fire_door("lob.fn", (XE + 0.07, Y0), (XW - 0.07, Y0), M, top, 2); dorm.fire_door("lob.fs", (XW - 0.07, Y1), (XE + 0.07, Y1), M, top, 2)
    dorm.exit(8.88, Y0 + 0.4, top, (0, 1)); dorm.exit(8.88, Y1 - 0.4, top, (0, 1))
    # The brick wall with the hearth, up through the opening to the top floor.
    m = b.on(5.1, -10.5, M); m.quad((X0, Y1 - 0.12, M), (XE, Y1 - 0.12, M), (XE, Y1 - 0.12, M + 3.0), (X0, Y1 - 0.12, M + 3.0), BRICK, (0, -1, 0))
    for i in range(5):  # bricks pushed out of the wall in a slow diagonal
        for j in range(6): x, z = 2.6 + 0.42 * i + 0.1 * (j % 2) if j % 2 else 7.6 - 0.42 * i, M + 0.35 + 0.48 * j; abs(x - 5.1) > 1.0 and m.box((x - 0.1, Y1 - 0.17, z), (x + 0.1, Y1 - 0.12, z + 0.075), "brickOld#9b5c41@0.4", "y+")
    HX, HY = 5.1, -10.62
    def hearth(q, w, d, hh): q.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2 - 0.07), BRICK, "z-"); q.box((-w / 2 - 0.05, -d / 2 - 0.05, hh / 2 - 0.07), (w / 2 + 0.05, d / 2, hh / 2), "granite#6f665c@0.3"); q.lathe([(0.62, 0), (0.66, 0.14), (0.58, 0.14), (0.54, 0.04), (0, 0.04)], (0, 0, hh / 2), IRON, 20); embers(q, 0.9, 0.9, hh / 2 + 0.05, 8, 24); [q.tube((-0.42 * math.cos(a), -0.42 * math.sin(a), hh / 2 + 0.13 + 0.06 * i), (0.42 * math.cos(a), 0.42 * math.sin(a), hh / 2 + 0.17 + 0.06 * i), 0.065, "charred#3a2a20@0.5", 8) for i, a in enumerate((0.3, 1.4, 2.4))]
    put(kit, "lobby.hearth", HX, HY, 3.2, 2.5, M, 0.45, 2, (0, -1), hearth, build="brick"); p = kit.panel("lobby.hood", "parapet", "metalSheet", (HX, HY, M + 1.75 + 1.9), 0, 0, (1.7, 3.8, 1.7), 2, supports="lobby.hearth"); hood(p.mesh((HX, HY, 0.0), True), M + 1.75)
    for a in (0.8, 2.35, 3.95, 5.5): p.mesh((HX, HY, 0.0), True).tube((1.2 * math.cos(a), 1.0 * math.sin(a), M + 0.45), (1.2 * math.cos(a), 1.0 * math.sin(a), M + 1.9), 0.022, IRON, 7)
    kit.light((HX, HY - 0.3, M + 1.2), FIRE, 1500, 9, "stay"); kit.light((HX, HY, M + 5.0), "#ffb070", 900, 8, "main")
    # Floor: brass strips in the terrazzo, a grey carpet before the fire.
    m = b.on(8.88, -14.7, M)
    for x in (X0 + 0.02 + 2.18 * i for i in range(1, 6)): b.on(x, -14.7, M).box((x - 0.006, Y0 + 0.1, M), (x + 0.006, Y1 - 0.12, M + 0.002), BRASS, "z- x- x+ y- y+")
    for y in (Y0 + 2.24 * i for i in range(1, 5)): m.box((X0, y - 0.006, M), (X1, y + 0.006, M + 0.002), BRASS, "z- x- x+ y- y+")
    m = b.on(5, -14.5, M); m.box((2.6, -18.4, M), (7.7, -12.2, M + 0.012), "carpet#77797b@0.45", "z-")
    for i, (x, y) in enumerate(((XE - 0.05, -12.95), (XE - 0.05, -16.5), (XW + 0.05, -12.95), (XW + 0.05, -16.5))): kit.panel(f"lobby.pier{i}", "column", "brick", (x, y, (M + top) / 2), 0, 0, (0.5, top - M, 0.5), 2).mesh((x, y, M), True).box((-0.25, -0.25, 0), (0.25, 0.25, top - M), BRICK, "z- z+")
    use = lambda name, *a, **k: put(kit, f"lobby.{name}", *a, **k)
    use("sofa1", 3.05, -14.3, 2.6, 0.95, M, 0.46, 2, (1, 0), sofa(ORANGE, 4)); use("sofa2", 5.3, -17.75, 2.6, 0.95, M, 0.46, 2, (0, 1), sofa(ORANGE, 4)); use("sofa3", 6.95, -14.45, 1.5, 0.9, M, 0.46, 2, (-1, 0), sofa("canvas#6a5a3a@0.45", 2)); use("low", 5.0, -14.9, 1.5, 0.9, M, 0.4, 2, (0, -1), slab_table)
    g = b.on(5, -14.9, M); papers(g, 4.7, -14.8, M + 0.4, 4, 3); g.lathe([(0.1, 0), (0.17, 0.05), (0.15, 0.06), (0.02, 0.02), (0, 0.02)], (5.35, -15.0, M + 0.4), "clayTile#c4622a@0.2", 16)
    # Record player, silver tree, the counter with its pigeonholes, telephones.
    use("music", 4.0, -20.0, 1.9, 0.46, M, 0.72, 2, (0, 1), console); use("tree", 6.6, -19.4, 0.55, 0.55, M, 0.9, 2, (0, 1), silver_tree); kit.light((6.3, -18.7, M + 1.7), "#ff9a7a", 350, 5, "main")
    use("counter", 12.3, -18.55, 3.4, 0.7, M, 1.06, 2, (0, 1), counter); use("holes", 11.9, -20.05, 2.6, 0.32, M, 2.0, 2, (0, 1), pigeonholes); m = b.on(12, -19.3, M); pl.pipe(m, [(12, -19.3, M), (12, -19.3, M + 0.5)], 0.04, IRON, 8, joints=False); m.lathe([(0.2, 0.5), (0.2, 0.56), (0, 0.58)], (12, -19.3, M), ORANGE, 14)
    use("phones", 14.0, -9.38, 1.6, 0.42, M, 2.05, 2, (0, -1), phones); sunburst(b, 11.6, Y1 - 0.12, M + 2.4); use("wait", 15.0, -14.85, 2.0, 0.46, M, 0.46, 2, (-1, 0), slab_table); plant_pot(b, 11.2, -9.7, M, 1.6, 9, "clayTile#c4622a@0.25"); plant_pot(b, 2.9, -19.6, M, 1.7, 12, "clayTile#c4622a@0.25"); plant_pot(b, 15.0, -19.5, M, 1.4, 14)
    q, _, r = signs.frame(b.on(11, -9.6, M), 11.4, Y1 - 0.07, M + 1.15, (0, -1), 1.7, 0.75, "paint#4d443c@0.3", "paint#c4622a@0.1", 0.02); b.on(11, -9.6, M).text("LAUREL", q(0, 0.42, 0.002), 0.2, PAPER, 0.002, right=r, fit=1.5); b.on(11, -9.6, M).text("CLOSED FOR THE HOLIDAY", q(0, 0.2, 0.002), 0.08, PAPER, 0.002, right=r, fit=1.5)
    globes(b, [(x, y, 0.55 + 0.3 * ((i * 3 + j) % 3)) for i, y in enumerate((-18.9, -17.3, -15.7, -14.1)) for j, x in enumerate((3.6, 5.2, 6.8, 11.0, 12.6, 14.2))], top)
    for x, y, cd in ((5.2, -17.3, 1500), (5.2, -14.4, 900), (12.6, -17.3, 1500), (12.6, -13.2, 1300), (8.88, -14.8, 700)): kit.light((x, y, M + 2.4), "#ffb070", cd, 9, "main")
    # What the army leaves: a meal on the hearth, shields on the brick, a table at the door.
    own = lambda name, *a, **k: put(kit, f"occ.lobby.{name}", *a, set_=SET, **k); own("pot", 7.2, -11.4, 0.8, 0.8, M, 0.9, 2, (0, -1), cauldron); own("spears", 2.65, -11.2, 1.4, 0.45, M, 1.25, 2, (1, 0), lambda q, w, d, hh: spears(q, w, d, hh, 8, 2.3)); own("table", 13.4, -14.85, 1.8, 0.8, M, 0.76, 2, (1, 0), slab_table)
    own("plan", 13.4, -14.85, 1.4, 0.6, M + 0.76, 0.03, 2, (1, 0), lambda q, w, d, hh: (q.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2 - 0.01), "canvas#c9b48a@0.4", "z-"), sword(q, (-0.6, 0.1, hh / 2 + 0.01), (0.6, 0.1, 0), (0, 1, 0))), kind="rail", supports="occ.lobby.table"); own("shields", 12.9, -11.9, 1.4, 0.4, M, 1.0, 2, (0, -1), lambda q, w, d, hh: [shield(q, (-0.45 + 0.42 * i, -0.02 - 0.05 * i, -0.08), (0, -1, 0.3), 0.4, (CLOAK, "paint#6f1a24@0.35", "canvas#8d7a55@0.5")[i]) for i in range(3)])
    for i in range(3): own(f"mat{i}", 4.0 + 1.1 * i, -13.0, 1.9, 0.75, M + 0.012, 0.06, 2, (1, 0), lambda q, w, d, hh: (q.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "canvas#8d7a55@0.5", "z-"), q.tube((-w / 2 + 0.15, -d / 2 + 0.05, hh / 2 + 0.08), (-w / 2 + 0.15, d / 2 - 0.05, hh / 2 + 0.08), 0.09, CLOAK, 9)), kind="rail", build="railing")
    kit.light((HX, HY - 1.0, M + 1.5), FIRE, 1800, 10, SET); hang(kit, "occ.lookout", (XE - 0.12, -11.0, T + 0.85), 1.6, 2.1, PI / 2, "lookout0", 3, seed=3)


def slab_table(m, w, d, h): m.box((-w / 2, -d / 2, h / 2 - 0.05), (w / 2, d / 2, h / 2), TEAK); [m.tube((x, y, -h / 2), (x * 0.9, y * 0.85, h / 2 - 0.05), 0.018, TEAK, 7, 0.026) for x in (-w / 2 + 0.1, w / 2 - 0.1) for y in (-d / 2 + 0.08, d / 2 - 0.08)]; m.box((-w / 2 + 0.12, -d / 2 + 0.1, -0.04), (w / 2 - 0.12, d / 2 - 0.1, -0.02), TEAK)


def console(m, w, d, h):
    """A record player in a teak cabinet, sleeves leaning beside it."""
    m.box((-w / 2, -d / 2 + 0.02, -h / 2 + 0.2), (w / 2, d / 2, h / 2), TEAK); [m.tube((x, y, -h / 2), (x * 0.94, y * 0.8, -h / 2 + 0.2), 0.014, BLACK, 6) for x in (-w / 2 + 0.12, w / 2 - 0.12) for y in (-0.15, 0.15)]; [m.box((x0, -d / 2 + 0.005, -h / 2 + 0.24), (x1, -d / 2 + 0.02, h / 2 - 0.04), "canvas#a08a62@0.35", "y+") for x0, x1 in ((-w / 2 + 0.04, -0.35), (0.35, w / 2 - 0.04))]
    m.box((-0.24, -0.18, h / 2), (0.24, 0.18, h / 2 + 0.07), "paint#3b3632@0.2", "z-"); pl.disc(m, (-0.04, 0, h / 2 + 0.072), (0, 0, 1), 0.155, BLACK, 20); pl.disc(m, (-0.04, 0, h / 2 + 0.074), (0, 0, 1), 0.05, "paint#c4622a@0.1", 12); m.beam((0.19, 0.12, h / 2 + 0.09), (0.07, -0.05, h / 2 + 0.08), 0.01, 0.01, STEEL)
    for i in range(9): m.box((0.42 + 0.03 * i, -0.15, h / 2), (0.428 + 0.03 * i, 0.15, h / 2 + 0.3), ("paint#c23b3a@0.1", "paint#e7c65a@0.1", "paint#2f6f78@0.1", "paint#ece4d0@0.1")[i % 4], "z-")


def silver_tree(m, w, d, h):
    """A tinsel tree of the sixties that comes out of its box every December, with a colour wheel beside it."""
    q = -h / 2; r = rnd(4); SILVER = ("steel#c9ced0@0.1", "steel#b3babd@0.1", "steel#dfe3e4@0.1"); [m.tube((0.26 * math.cos(a), 0.26 * math.sin(a), q), (0, 0, q + 0.22), 0.014, STEEL, 6) for a in (0.5, 2.6, 4.7)]; m.tube((0, 0, q + 0.15), (0, 0, h / 2 + 0.95), 0.016, STEEL, 6)
    for k in range(9):
        z, l0 = q + 0.42 + k * 0.17, 0.62 * (1 - k / 10.5)
        for i in range(9 - k // 2):
            a = 2 * PI * (i + 0.5 * (k % 2)) / (9 - k // 2) + 0.2 * next(r); c, s = math.cos(a), math.sin(a); e = (l0 * c, l0 * s, z + 0.28 * l0 + 0.05); w_ = 0.055
            for o in (1, -1): m.face([(0, 0, z), (0.5 * e[0] - s * w_, 0.5 * e[1] + c * w_, z + 0.16 * l0), e, (0.5 * e[0] + s * w_, 0.5 * e[1] - c * w_, z + 0.16 * l0)], SILVER[(i + k) % 3], (0, 0, o))
            i % 3 == 0 and m.lathe([(0, -0.035), (0.032, 0), (0, 0.035)], (e[0] * 0.95, e[1] * 0.95, e[2] - 0.04), ("paint#c4622a@0.05", "paint#a3261f@0.05", "paint#2f6f78@0.05")[k % 3], 7)
    m.box((0.38, -0.2, q), (0.56, -0.05, q + 0.16), BLACK, "z-"); [m.face([(0.36, -0.12, q + 0.28), *[(0.36, -0.12 + 0.17 * math.cos(t), q + 0.28 + 0.17 * math.sin(t)) for t in (PI / 2 * j, PI / 2 * j + PI / 4, PI / 2 * (j + 1))]], ("paint#c4322a@0.05!0.5", "paint#3a8a5a@0.05!0.5", "paint#e0b83a@0.05!0.5", "paint#3a6aa8@0.05!0.5")[j], (-1, 0, 0)) for j in range(4)]


def counter(m, w, d, h):
    m.box((-w / 2, -d / 2 + 0.1, -h / 2), (w / 2, d / 2, h / 2 - 0.06), BRICK, "z-"); m.box((-w / 2 - 0.06, -d / 2 - 0.02, h / 2 - 0.06), (w / 2 + 0.06, d / 2 + 0.04, h / 2), TEAK); t = h / 2; papers(m, -0.9, 0, t, 7, 4); m.lathe([(0.05, 0), (0.045, 0.02), (0.02, 0.05), (0, 0.055)], (0.2, -0.1, t), BRASS, 12); m.box((0.6, -0.12, t), (0.86, 0.1, t + 0.09), "paint#c4622a@0.15", "z-"); m.beam((0.6, 0, t + 0.13), (0.86, 0, t + 0.13), 0.05, 0.045, "paint#c4622a@0.15"); pl.disc(m, (0.73, -0.122, t + 0.05), (0, -1, 0), 0.03, PAPER, 10); m.box((1.1, -0.2, t), (1.45, 0.05, t + 0.02), "canvas#4a2b28@0.3", "z-"); m.box((1.12, -0.18, t + 0.02), (1.43, 0.03, t + 0.026), PAPER, "z-")


def pigeonholes(m, w, d, h):
    m.box((-w / 2, 0.0, -h / 2), (w / 2, d / 2, h / 2), TEAK, "z-"); m.box((-w / 2, -d / 2, -h / 2), (w / 2, 0, -h / 2 + 0.8), TEAK, "z- y+"); nx, nz = 13, 7; e, f = w / nx, (h - 0.82) / nz; r = rnd(21)
    for i in range(nx + 1): m.box((-w / 2 + i * e - 0.007, -d / 2, -h / 2 + 0.8), (-w / 2 + i * e + 0.007, 0, h / 2), TEAK, "y+ z-")
    for j in range(nz + 1): m.box((-w / 2, -d / 2, -h / 2 + 0.8 + j * f - 0.007), (w / 2, 0, -h / 2 + 0.807 + j * f), TEAK, "y+")
    for i in range(nx):
        for j in range(nz):
            x, z = -w / 2 + (i + 0.5) * e, -h / 2 + 0.81 + j * f
            if next(r) < 0.35: m.beam((x + 0.03, -0.02, z + 0.12), (x + 0.03, -0.03, z + 0.02), 0.05, 0.004, BRASS, up=(0, 1, 0))
            if next(r) < 0.25: m.beam((x - 0.05, -d / 2 + 0.05, z + 0.01), (x + 0.02, -d / 2 + 0.05, z + 0.1), 0.2, 0.01, (PAPER, "paint#c9b48a@0.1")[i % 2], up=(0, 0, 1))


def phones(m, w, d, h):
    """Two pay telephones between teak wings."""
    [m.box((x - 0.02, -d / 2, -h / 2 + 0.7), (x + 0.02, d / 2, h / 2), TEAK) for x in (-w / 2 + 0.02, 0, w / 2 - 0.02)]; m.box((-w / 2, -d / 2, h / 2 - 0.04), (w / 2, d / 2, h / 2), TEAK); m.box((-w / 2, d / 2 - 0.03, -h / 2 + 0.7), (w / 2, d / 2, h / 2), "canvas#c4622a@0.35", "y+"); m.box((-w / 2, -0.12, -h / 2 + 0.9), (w / 2, d / 2, -h / 2 + 0.94), TEAK)
    for x in (-0.4, 0.4): z = 0.1; m.box((x - 0.12, 0.02, z), (x + 0.12, d / 2 - 0.03, z + 0.5), "paint#2b2d30@0.2"); m.box((x - 0.05, 0.012, z + 0.2), (x + 0.09, 0.02, z + 0.38), STEEL, "y+"); m.beam((x - 0.15, 0.03, z + 0.12), (x - 0.15, 0.03, z + 0.36), 0.045, 0.045, BLACK); pl.pipe(m, [(x - 0.15, 0.03, z + 0.12), (x - 0.13, -0.02, z - 0.2), (x - 0.02, 0.05, z + 0.02)], 0.008, STEEL, 5, joints=False)


def sunburst(b, x, y, z):
    """A clock of the sixties: rays of teak and brass."""
    m = b.on(x, y - 0.5, M); [m.beam((x + 0.16 * math.cos(a), y - 0.03, z + 0.16 * math.sin(a)), (x + r * math.cos(a), y - 0.03, z + r * math.sin(a)), 0.02, 0.012, t, up=(0, 1, 0)) for i in range(24) for a, r, t in ((2 * PI * i / 24, 0.42 if i % 2 else 0.3, TEAK if i % 2 else BRASS),)]; pl.disc(m, (x, y - 0.05, z), (0, -1, 0), 0.17, "paint#efe6cf@0.05", 20); [m.beam((x, y - 0.053, z), (x + l * math.cos(a), y - 0.053, z + l * math.sin(a)), 0.012, 0.003, BLACK, up=(0, 1, 0)) for a, l in ((0.9, 0.09), (2.7, 0.14))]


# ---- Outside.

def outside(h, dorm, site, street):
    kit, b, s = h.kit, h.inside, h.street; PAVE, KERB, SIDE, BRICKS = "concreteWorn#b3aa98@0.45", "ashlar#cfc5ac@0.4", "ledgestone#c4b99f@0.5", "brickOld#93573f@0.45"
    # The porch: brick floor, square stone posts, a lean-to of tile.
    P0, P1, PX, F = -20.4, -9.1, 18.75, M - 0.015; s.pad(15.82, P0, PX, P1, F, 1.2, BRICKS, SIDE, cut=3.8); ys = [P0 + 0.25 + (P1 - P0 - 0.5) * i / 5 for i in range(6)]
    for i, y in enumerate(ys): p = kit.panel(f"porch.c{i}", "column", "limestone", (18.4, y, (F + 5.62) / 2), 0, 0, (0.44, 5.62 - F, 0.44), 0); m = p.mesh((18.4, y, F)); q = 5.62 - F; m.box((-0.22, -0.22, 0.3), (0.22, 0.22, q - 0.2), STONE, "z- z+"); m.box((-0.27, -0.27, 0), (0.27, 0.27, 0.3), TRIM, "z-"); m.box((-0.28, -0.28, q - 0.2), (0.28, 0.28, q), TRIM)
    for i in range(5): a, c = ys[i], ys[i + 1]; p = kit.panel(f"porch.b{i}", "wall", "woodPost", (18.4, (a + c) / 2, 5.73), 0, 0, (0.24, 0.22, c - a), 0, supports=f"porch.c{i},porch.c{i + 1}"); p.mesh((0, 0, 0)).box((18.28, a, 5.62), (18.52, c, 5.84), "planks#5b4334@0.35")
    made = tile_roof(kit, "lean", [[(19.25, P0 - 0.4, 5.72), (19.25, P1 + 0.4, 5.72), (15.84, P1 + 0.4, 6.72), (15.84, P0 - 0.4, 6.72)]], 1, 5.72, "clayTile#b8694a@0.35", step=(3.9, 9), wood="planks#5b4334@0.35"); [p.props.update(supports=",".join(f"porch.b{i}" for i in range(5))) for p in made]
    for i in (0, 2, 4): y = (ys[i] + ys[i + 1]) / 2; m = kit.panel(f"porch.l{i}", "rail", "metalSheet", (17.0, y, 5.55), 0, 0, (0.3, 0.6, 0.3), 0, supports=f"porch.b{i}").mesh((0, 0, 0)); lantern(m, 17.0, y, 5.35, 6.25); kit.light((17.0, y, 5.2), WARM, 700, 8, "walk")
    for a, c in ((0, 1), (3, 4), (4, 5)): s.pipe_rail((18.4, ys[a] + 0.25, F), (18.4, ys[c] - 0.25, F), picket=True)
    s.pipe_rail((18.2, P0 + 0.12, F), (15.9, P0 + 0.12, F), picket=True)
    for y in (-14.0, -15.7): s.bench(16.5, y, F, PI / 2)
    for y in (P0 + 0.7, P1 - 0.6): s.pot(16.4, y, F, 0.45)
    # Brick steps: broad ones to the walk, a flight down along the wall at the south end.
    g = site.natural(20.0, (ys[1] + ys[3]) / 2) + 0.04; k = max(2, round((F - g) / 0.15)); s.steps((PX + 0.34 * (k - 1), (ys[1] + ys[3]) / 2, g), (PX, (ys[1] + ys[3]) / 2, F), ys[3] - ys[1] - 0.5, k, BRICKS, BRICKS); site.apron("walk.w", (PX + 0.34 * (k - 1), ys[3] - 0.25), (PX + 0.34 * (k - 1), ys[1] + 0.25), 4.8, PAVE, SIDE, step=1.6, lift=0.05)
    g = site.natural(17.2, P1 + 2.0) + 0.04; k = round((F - g) / 0.165); s.steps((17.2, P1 + 0.3 * (k - 1), g), (17.2, P1, F), 1.9, k, BRICKS, BRICKS, cheeks=KERB); [s.pipe_rail((x, P1 + 0.3 * (k - 1), g), (x, P1, F), picket=True) for x in (16.12, 18.28)]; site.apron("walk.s", (18.2, P1 + 0.3 * (k - 1)), (16.2, P1 + 0.3 * (k - 1)), 2.0, PAVE, SIDE, step=2)
    # A planted bed closes the strip between the hill and the wall.
    for a, c, tag in (((15.88, 14.0), (15.88, P1 + 1.9), "a"),): site.apron(f"bed.{tag}", a, c, 2.0, "gravelRoof#77705f@0.5", SIDE, step=3)
    for i in range(6): y = 12.4 - 3.0 * i; shrub(kit, s, 16.8, y, site.natural(16.8, y) + 0.04, i)
    # North door, court door, door to the south wing's court, street door.
    x = 8.88; s.pad(x - 1.1, -25.7, x + 1.1, -24.22, F, 1.4, PAVE, SIDE); g = site.natural(x, -27.0) + 0.04; k = max(2, round((F - g) / 0.165)); s.steps((x, -25.7 - 0.3 * (k - 1), g), (x, -25.7, F), 1.9, k, BRICKS, BRICKS); lantern_on(kit, b, (x + 1.0, -24.22), M + 2.1, (0, -1), "n.1.3")
    y = -20.3 + 5.5 * PC; s.pad(1.94, y - 0.63, 2.36, y + 0.63, L - 0.003, 0.4, KERB); s.pad(0.4, y - 1.2, 1.94, y + 1.2, L - 0.015, 0.8, PAVE, SIDE); g = site.natural(-1.6, y) + 0.04; k = max(2, round((L - g) / 0.165)); s.steps((0.4 - 0.3 * (k - 1), y, g), (0.4, y, L - 0.015), 2.0, k, KERB, SIDE); [s.pipe_rail((0.4 - 0.3 * (k - 1), y + e, g), (0.4, y + e, L), picket=True) for e in (-1.1, 1.1)]; site.apron("walk.c", (0.4 - 0.3 * (k - 1), y - 1.1), (0.4 - 0.3 * (k - 1), y + 1.1), 2.2, PAVE, SIDE, step=1.1, lift=0.1); lantern_on(kit, b, (1.94, y + 1.1), L + 2.1, (-1, 0), "c.0.6")
    x = 2.34 - 3.5 * PN; s.pad(x - 0.63, 9.19, x + 0.63, 9.6, K - 0.003, 0.4, KERB); s.pad(x - 1.2, 7.6, x + 1.2, 9.19, K - 0.015, 0.8, PAVE, SIDE); g = site.natural(x, 6.4) + 0.05; k = max(2, round((g - K) / 0.165)); s.steps((x, 7.6, K - 0.015), (x, 7.6 - 0.3 * (k - 1), g), 2.0, k, KERB, SIDE); s.pad(x - 1.0, 5.4, x + 1.0, 7.6 - 0.3 * (k - 1), g, 0.6, PAVE, SIDE); [s.block(min(x + e, x + e * 1.2), 6.9, max(x + e, x + e * 1.2), 9.19, K - 0.9, g + 0.12, SIDE) for e in (-1.2, 1.2)]; lantern_on(kit, b, (x + 1.1, 9.19), K + 2.1, (0, -1), "j.0.3")
    x = -17.9 + 5.5 * PS; s.pad(x - 0.63, 22.6, x + 0.63, 23.01, K - 0.003, 0.4, KERB); s.pad(x - 1.3, 23.01, x + 1.3, 24.3, K - 0.015, 1.4, PAVE, SIDE); g = site.natural(x, 25.6) + 0.04; k = max(2, round((K - g) / 0.165)); s.steps((x, 24.3 + 0.3 * (k - 1), g), (x, 24.3, K - 0.015), 2.2, k, BRICKS, BRICKS); lantern_on(kit, b, (x + 1.1, 23.01), K + 2.1, (0, 1), "s.1.5")
    for x, y in ((21.6, -7.6), (21.6, -21.8)): s.lamp(x, y, site.natural(x, y) + 0.05)
    # The name on the edge of the lean-to.
    m = kit.panel("name", "rail", "metalSheet", (19.42, (ys[2] + ys[3]) / 2, 5.95), 0, 0, (0.06, 0.42, 3.2), 1, supports=made[len(made) // 2].name).mesh((0, 0, 0)); y = (ys[2] + ys[3]) / 2; m.text("LAUREL HALL", (19.4, y, 5.8), 0.32, IRON, 0.03, right=(0, 1, 0), fit=3.1, solid=0.03); m.box((19.36, y - 1.55, 5.74), (19.41, y + 1.55, 5.78), IRON)
    # Occupation.
    sandbags(s, 18.0, -17.6, F, PI / 2, 1.8, 4); sandbags(s, 22.2, -12.4, site.natural(22.2, -12.4) + 0.02, PI / 2, 3.2, 4); standard(kit, s, (19.8, -9.4, site.natural(19.8, -9.4)), 3.8, SET, ground=True)
    for i in (1, 3): hang(kit, f"occ.porch{i}", (18.62, (ys[i] + ys[i + 1]) / 2, 5.6), 1.3, 1.5, -PI / 2, f"porch.b{i}", 1, seed=7 + i)
    def fire(q, w, d, hh): q.lathe([(0.16, 0), (0.2, 0.05), (0.08, 0.12), (0.08, 0.5), (0.36, 0.72), (0.42, 0.9), (0.38, 0.9), (0, 0.74)], (0, 0, -hh / 2), IRON, 14); embers(q, 0.6, 0.6, -hh / 2 + 0.82, 5, 34)
    z = site.natural(21.0, -10.2) + 0.06; s.pad(20.4, -10.8, 21.6, -9.6, z, 0.6, KERB); put(kit, "occ.fire", 21.0, -10.2, 0.8, 0.8, z, 0.95, 0, (0, 1), fire, set_=SET, build="metalSheet", outside=True); kit.light((21.0, -10.2, z + 1.7), FIRE, 3600, 14, SET); kit.light((17.2, -14.8, F + 2.0), FIRE, 700, 8, SET)
    places(kit)


def shrub(kit, s, x, y, z, seed):
    """A clipped shrub of sage beside the wall."""
    r = rnd(seed * 3 + 2); m = kit.panel(f"shrub{seed}", "rail", "railing", (x, y, z + 0.4), 0, 0, (1.0, 0.8, 1.0), 0).mesh((x, y, z))
    for k in range(3): a, q = 2.1 * k + seed, 0.24; pl.ball(m, (q * math.cos(a), q * math.sin(a), 0.32 + 0.12 * next(r)), 0.36 + 0.08 * next(r), ("paint#6f7d62@0.45", "paint#7d8a6c@0.45", "paint#5f6f55@0.45")[k], 8, 4)


def places(kit):
    o = kit.place; a, k, g, u, t, e = "Laurel Hall: ways in", "Laurel Hall: lowest floor", "Laurel Hall: court floor", "Laurel Hall: porch floor", "Laurel Hall: top floor", "Occupation: set `occupied`"
    for n, p, w in (("Porch door", (17.0, -11.0, M), "two double doors to the lobby"), ("Porch door, north", (17.0, -18.4, M), ""), ("North door", (8.88, -25.0, M), "steps"), ("Court door", (1.2, 0.25, L), "level with the court"), ("South wing door, court", (-9.5, 8.4, K), "level"), ("Street door", (1.5, 23.7, K), "steps")): o(a, n, p, w)
    for n, p, w in (("Canteen", (-1.0, 12.2, K), "kitchen; cooks in the set"), ("Corridor below", (-5.0, 16.1, K), "")): o(k, n, p, w)
    for n, p, w in (("Laundry", (10.7, 2.0, L), "two rows of washers"), ("Table tennis", (13.6, 9.6, L), ""), ("Boilers", (12.0, -8.4, L), "one way in"), ("Round corner, court floor", (8.9, 16.2, L), "drinks and snacks")): o(g, n, p, w)
    for n, p, w in (("Lobby", (8.88, -13.8, M), "copper hood, orange globes"), ("Hearth", (5.1, -12.6, M), "opening to the top floor over it"), ("Office", (11.0, -21.6, M), ""), ("Round corner", (8.9, 16.2, M), "both corridors meet here")): o(u, n, p, w)
    for n, p, w in (("Lookout", (8.9, -11.0, T), "over the hearth"), ("Round corner, top", (8.9, 16.2, T), "telescope")): o(t, n, p, w)
    for n, p, w in (("Hearth camp", (5.1, -13.4, M), "mats, cauldron, spears"), ("Porch post", (20.6, -12.4, 2.9), "sandbags, fire, standard")): o(e, n, p, w)
