"""Brogdon Hall floor by floor: the lobby under its white discs, the maple wall with the steel shutter, the arcade, and what the army leaves there."""
import math

import plant as pl
import signs
from common import basket, bicycles, boilers, entry, fountain, lantern, lantern_on, larder, laundry, lounge, music, post, shop, sitting, study, tennis, trunks, wash
from dorm import CLOAK, SET, WARM, Nook, library, seat, shield, spears, sword, under
from heraldry import hang, sandbags, standard
from modern import fridge, kitchen, plant_pot, sofa
from parish import low_table
from plant import BLACK, IRON, PAPER, RED, STEEL, WHITE, WOOD, put
from shell import rnd
from shops import embers, papers

PI = math.pi; L, G, U, V, E = -2.1, 1.2, 4.5, 7.8, 11.2; LEVEL = {L: (0.9, 0), G: (4.25, 1), U: (7.55, 2), V: (11.08, 3)}
X, XF, Y0, Y1, IX, IF, IY0, IY1 = 10.45, 10.96, -20.82, 18.42, 10.05, 10.56, -20.42, 18.02; B = 38.44 / 11
Q0, Q1, N0, N1, CX, WX = IY0 + 3 * B, IY0 + 8 * B, -18.53, 16.13, 4.87, 2.93; A = (Q1 - Q0) / 4; YC, MID, KX, K0, K1 = -1.2, 3.9, 0.4, -4.6, 2.2; PATH = Q0 + A * 2.5
LIME, TRIM, BLOCK, FIRE = "ashlar#ece8dc@0.25", "stucco#dcd5c3@0.3", "block#c3c0b4@0.35", "#ff9a4c"
MAPLE, MAPLE2, DISC, GLOW, STEELY = "planks#d2a468@0.15", "planks#c8985a@0.15", "paint#f1eee4@0.05!0.22", "paint#fff1d2@0!0.9", "corrugated#a9afb0@0.2"
TEAL, MUSTARD, SMOKE = "canvas#2f6a66@0.4", "canvas#c89a35@0.4", "canvas#55585c@0.45"


def inside(h, dorm, site):
    kit, b = h.kit, h.inside
    def wall(name, a, c, z, doors=(), **k): top, st = LEVEL[z]; return b.partition(name, a, c, z, top, st, doors, thick=k.pop("thick", 0.14), **k)
    door = lambda at, leaf="open", **k: {**dict(at=at, wide=0.95, high=2.08, leaf=leaf, panels="none", swing=1), **k}
    way = lambda at, wide=1.7: dict(at=at, wide=wide, high=2.3, leaf=None, number=False)
    def room(tag, x0, y0, x1, y1, z, d): top, st = LEVEL[z]; o = {(0, -1): (x0, y1), (0, 1): (x1, y0)}[d]; return Nook(dorm, tag, o, d, z, st, abs(y1 - y0), abs(x1 - x0), top)
    def row(tag, p, q, deep, z, rooms, number, ends, cuts=None, **k): n = len(rooms); l = math.dist(p, q); return dorm.row(f"{tag}{LEVEL[z][1]}", p, q, deep, z, *LEVEL[z], cuts or [l * i / n for i in range(n + 1)], rooms, number, {}, ends, **k)
    D = IX - CX; DF = IF - CX

    # ---- East rooms, going south; west rooms, going north.
    row("en", (-CX, IY0), (-CX, Q0), D, G, [trunks, post, "shut"], 101, (False, True)); row("es", (-CX, Q1), (-CX, IY1), D, G, ["stay", "shut", "bare"], 109, (True, False))
    row("en", (-CX, IY0), (-CX, Q0), D, U, ["shut", "bare", (nook, way(2.5 * B))], 201, (False, True)); row("es", (-CX, Q1), (-CX, IY1), D, U, ["pack", "shut", "shut"], 209, (True, False))
    row("em", (-CX, Q0), (-CX, Q1), 8.0 - CX, U, [garden, (lambda n: entry(n, 2), way(2.5 * A, 2.2)), quiet], None, (False, False), cuts=[0, 2 * A, 3 * A, 4 * A])
    row("en", (-CX, IY0), (-CX, Q0), D, V, ["shut", "army", "shut"], 301, (False, True)); row("em", (-CX, Q0), (-CX, Q1), DF, V, ["shut", "stay", "shut", "pack"], 304, (False, False)); row("es", (-CX, Q1), (-CX, IY1), D, V, ["shut", "shut", "shut"], 309, (True, False))
    row("w", (CX, IY1), (CX, IY0), D, G, ["shut", "pack", "shut", wash, larder, "army", "shut", "shut", (lambda n: entry(n, 0), way(8.5 * B)), "bare", "shut"], 121, (False, False))
    row("w", (CX, IY1), (CX, IY0), D, U, ["shut", "stay", "shut", trunks, wash, "shut", "bare", "shut", "army", "shut", "shut"], 221, (False, False))
    row("w", (CX, IY1), (CX, IY0), D, V, ["shut", "shut", "shut", "stay", "shut", "shut", "bare", "shut", "shut", "army", "shut"], 321, (False, False))

    # ---- The core: stairs open to the east corridor, a closet behind each; washrooms at the north end, common rooms at the south end.
    for z in (G, U, V):
        k = LEVEL[z][1]
        for o, q, s_, n_ in ((-1, Q0, Q0 - 3.394, N0), (1, Q1, Q1 + 3.394, N1)):
            wall(f"core{o}.e{k}", (-WX, min(s_, n_)), (-WX, max(s_, n_)), z, [door(2.6, swing=-1)]); wall(f"core{o}.w{k}", (WX, min(s_, n_)), (WX, max(s_, n_)), z); wall(f"core{o}.a{k}", (-WX, s_), (WX, s_), z); wall(f"core{o}.b{k}", (-WX, n_), (WX, n_), z)
            wall(f"core{o}.c{k}", (1.12, min(q, s_)), (1.12, max(q, s_)), z); wall(f"core{o}.d{k}", (WX, min(q, s_)), (WX, max(q, s_)), z, [door(1.7, "shut")]); wall(f"core{o}.q{k}", (-WX, q), (WX, q), z)
        dorm.washroom(room(f"bath{z}", -WX + 0.07, N0 + 0.07, WX - 0.07, Q0 - 3.46, z, (0, -1)), 4, 4, 3, 2)
    s0 = Q1 + 3.464; music(room("music", -WX + 0.07, s0, WX - 0.07, N1 - 0.07, G, (0, -1))); lounge(room("lounge", -WX + 0.07, s0, WX - 0.07, N1 - 0.07, U, (0, -1))); canteen(room("kitchen", -WX + 0.07, s0, WX - 0.07, N1 - 0.07, V, (0, -1)))
    for z, first, second in ((U, study, sitting), (V, cinema, gym)):
        k = LEVEL[z][1]
        for x, tag in ((-WX, "e"), (WX, "w")): sw = 1 if x > 0 else -1; wall(f"mid.{tag}{k}", (x, Q0), (x, Q1), z, [door(2.9, swing=sw), dict(at=Q1 - YC, wide=1.6, high=2.2, leaf=None), door(2 * (Q1 - YC) - 2.4, swing=sw)])
        for o in (-1, 1): wall(f"mid{k}.{o}", (-WX, YC + o * 0.97), (WX, YC + o * 0.97), z)
        first(room(f"mid{k}.a", -WX + 0.07, Q0 + 0.1, WX - 0.07, YC - 1.05, z, (0, -1))); second(room(f"mid{k}.b", -WX + 0.07, YC + 1.05, WX - 0.07, Q1 - 0.1, z, (0, -1)))

    # ---- Lowest floor: laundry and canteen behind the square openings, stores and boilers in the hill.
    plain = _plain(b); look = dict(looks=plain); wall("l.w", (WX + 0.1, Q0), (WX + 0.1, IY1), L, thick=0.2, build="block", **look); wall("l.n", (-IF, Q0 - 0.1), (WX + 0.2, Q0 - 0.1), L, thick=0.2, build="block", **look)
    row("lf", (-CX, Q0), (-CX, Q1), DF, L, [(laundry, dict(wide=1.3, at=1.6, leaf=None, number=False)), (kitchen_below, dict(wide=1.3, at=2 * A + 4.2, leaf=None, number=False))], None, (False, True)); row("le", (-CX, Q1), (-CX, IY1), D, L, ["bare", (lambda n: entry(n, 1), way(1.5 * B)), "shut"], 1, (False, False))
    row("lc", (-WX, Q1), (-WX, Q0), 2 * WX - 0.02, L, [trunks, shop, bicycles, boilers], None, (True, False), cuts=[0, 4.0, 8.5, 12.4, Q1 - Q0], door_at=1.4)
    wall("l.a", (-WX, Q1 + 3.394), (WX, Q1 + 3.394), L, build="block", **look); wall("l.d", (1.12, Q1), (1.12, Q1 + 3.394), L, build="block", **look); wall("l.e", (-WX, Q1 + 3.394), (-WX, N1), L, [door(2.6, None, wide=1.3)], build="block", **look); wall("l.b", (-WX, N1), (WX, N1), L, build="block", **look)
    tennis(room("tennis", -WX + 0.07, s0, WX - 0.02, N1 - 0.07, L, (0, -1)))

    # ---- Corridors.
    c = dorm.corridor
    for z, bo in ((G, ((2.4, 1, 2), (31.6, 1, 4))), (U, ((31.6, 1, 5),)), (V, ((31.6, 1, 6), (3.2, 1, 3)))):
        top, st = LEVEL[z]; c(f"cw{st}", (MID, N0), (MID, N1), z, top, st, boards=((13.6, 1, 7 + st),) if z > G else ())
        if z == G: c("ce1n", (-MID, N0), (-MID, Q0), z, top, st, boards=((2.4, -1, 2),)); c("ce1s", (-MID, Q1), (-MID, N1), z, top, st, boards=((3.8, -1, 4),))
        else: c(f"ce{st}", (-MID, N0), (-MID, N1), z, top, st, boards=((31.0, -1, 5 + st),))
        for y, o in (((IY0 + N0) / 2, -1), ((IY1 + N1) / 2, 1)): c(f"cx{st}{o}", (-MID - 0.9, y), (MID + 0.9, y), z, top, st)
        dorm.fire_door(f"fire.w{st}", (WX + 0.07, Q1 - 1.55), (CX - 0.07, Q1 - 1.55), z, top, st, tone="paint#2f5a50@0.2"); dorm.fire_door(f"fire.e{st}", (-CX + 0.07, Q0), (-WX - 0.07, Q0), z, top, st, tone="paint#2f5a50@0.2")
    dorm.fire_door("fire.es", (-WX - 0.07, Q1), (-CX + 0.07, Q1), G, *LEVEL[G], tone="paint#2f5a50@0.2")
    c("cl", (-MID, Q0 + 0.2), (-MID, N1), L, 0.9, 0); c("cxl", (-MID, (IY1 + N1) / 2), (WX, (IY1 + N1) / 2), L, 0.9, 0); dorm.fire_door("fire.l", (-CX + 0.07, Q1 - 1.55), (-WX - 0.07, Q1 - 1.55), L, *LEVEL[L], tone="paint#2f5a50@0.2")
    for x, y, z, al in ((-MID, N0 + 0.9, G, (0, 1)), (-MID, Q0 - 1.0, G, (0, 1)), (-MID, Q1 + 1.0, G, (0, 1)), (MID, -11.7, G, (0, 1)), (-MID, Q0 - 0.6, U, (0, 1)), (-MID, Q1 + 0.6, U, (0, 1)), (-MID, Q0 - 0.6, V, (0, 1)), (-MID, Q1 + 0.6, V, (0, 1)), (-MID, N1 - 0.6, L, (0, 1)), (-MID, 12.0, L, (0, 1))): dorm.exit(x, y, LEVEL[z][0], al)
    for x, y, z, f in ((-WX - 0.07, Q1 + 3.8, G, (-1, 0)), (WX + 0.07, -6.0, U, (1, 0)), (WX + 0.07, -6.0, V, (1, 0)), (-WX - 0.07, Q1 - 2.0, L, (-1, 0))): pl.extinguisher(b, x, y, z, f)
    for at, f, z in (((-WX - 0.07, -14.6), (-1, 0), G), ((WX + 0.07, -14.6), (1, 0), U), ((-WX - 0.07, -14.6), (-1, 0), V)): fountain(b, at, f, z)
    lobby(h, dorm); kiosk(h, dorm)


class _plain:
    """Painted block walls of the lowest floor."""
    def __init__(self, b): self.wall, self.dado, self.rail, self.trim, self.door, self.base, self.dado_top = BLOCK, "paint#6f8f88@0.35", "paint#3f5a52@0.3", "paint#3f5a52@0.3", b.looks.door, None, 1.1


# ---- Rooms of this hall alone.

def nook(n):
    """Behind the green door at the head of the outside stair: hooks, a bench, wet boots."""
    n.put("bench", 0.32, n.deep / 2, 2.0, 0.42, 0.46, (1, 0), low_table); m = n.on(0.6, 2); a, c = n.P(0.05, 1.2, 1.7), n.P(0.05, 4.0, 1.7); m.beam(a, c, 0.03, 0.12, MAPLE)
    for i in range(7): p = [q + (r - q) * (i + 0.5) / 7 for q, r in zip(a, c)]; f = n.way((1, 0)); m.tube((p[0], p[1], p[2]), (p[0] + f[0] * 0.1, p[1] + f[1] * 0.1, p[2] + 0.03), 0.009, STEEL, 5); i in (1, 2, 5) and m.lathe([(0.02, 0), (0.11, -0.12), (0.17, -0.7), (0.15, -0.72), (0, -0.6)], (p[0] + f[0] * 0.13, p[1] + f[1] * 0.13, p[2]), (TEAL, MUSTARD, SMOKE)[i % 3], 9)
    for i in range(4): u, v = 0.35, 1.5 + 0.55 * i; x, y, z = n.P(u, v); m.box((x - 0.05, y - 0.13, z), (x + 0.05, y + 0.13, z + 0.08), "paint#3a332c@0.4", "z-"); m.lathe([(0.045, 0.08), (0.05, 0.24), (0.035, 0.24)], (x, y - 0.06, z), "paint#3a332c@0.4", 8)
    n.dorm.ceiling(n); n.poster(n.w, 2.6, (-1, 0), 2)


def garden(n):
    """A long room behind the gallery, kept warm for plants while everyone is away."""
    m = n.on(3, 1.5)
    for i in range(3):
        n.put(f"rack{i}", 1.3 + 2.5 * i + (0.3 if i else 0), 0.42, 1.9, 0.5, 0.75, (0, 1), low_table)
        for j in range(3): x, y, z = n.P(0.75 + 2.5 * i + (0.3 if i else 0) + 0.55 * j, 0.42); plant_pot(n.b, x, y, z + 0.75, 0.34 + 0.1 * ((i + j) % 3), 3 * i + j, ("clayTile#b8694a@0.3", "paint#e8e2d2@0.15", "paint#2f6a66@0.15")[(i + 2 * j) % 3])
    n.put("can", 7.7, 0.45, 0.35, 0.3, 0.3, (0, 1), lambda q, w, d, h: (q.lathe([(0.12, 0), (0.12, 0.24), (0.1, 0.24), (0, 0.2)], (0, 0, -h / 2), STEEL, 12), q.tube((0.11, 0, -h / 2 + 0.06), (0.3, 0, h / 2), 0.014, STEEL, 6), q.beam((-0.1, 0, h / 2 - 0.05), (0.1, 0, h / 2 - 0.05), 0.02, 0.02, STEEL)))
    for u in (5.3, 6.2): x, y, z = n.P(u, 2.3); seat(m, x, y, z, n.turn(0.4 * (u - 5.7)))
    q, _, r = signs.frame(m, *n.T(4.6, 0.0), n.z + 1.5, n.way((0, 1)), 1.0, 0.42, "paint#c39a63@0.2", "paint#efe9d8@0.1", 0.02); m.text("WATER ON MONDAY", q(0, 0.24, 0.002), 0.09, "paint#2f5a50@0.1", 0.001, right=r, fit=0.9); m.text("THANK YOU", q(0, 0.1, 0.002), 0.07, "paint#2f5a50@0.1", 0.001, right=r, fit=0.9); n.dorm.ceiling(n); n.light(2.0, 1.5, 2.5, 500, 6, "room")


def quiet(n):
    """Two chairs, a lamp and a chess game at the south end of the gallery."""
    n.put("case", n.w - 0.2, 1.5, 1.7, 0.34, 1.7, (-1, 0), library(17, 4)); n.put("table", 1.7, 1.9, 0.75, 0.75, 0.6, (0, -1), disc_table); m = n.on(1.7, 1.9); x, y, z = n.P(1.7, 1.9, 0.6)
    for i in range(8):
        for j in range(8): (i + j) % 2 and m.box((x - 0.16 + 0.04 * i, y - 0.16 + 0.04 * j, z), (x - 0.12 + 0.04 * i, y - 0.12 + 0.04 * j, z + 0.004), "paint#5a3a28@0.1", "z- x- x+ y- y+")
    for i, (u, v) in enumerate(((0, 1), (2, 2), (5, 3), (6, 6), (3, 5), (1, 6))): m.lathe([(0.013, 0), (0.007, 0.03), (0.011, 0.05), (0, 0.06)], (x - 0.14 + 0.04 * u, y - 0.14 + 0.04 * v, z), (WHITE, BLACK)[i % 2], 7)
    for u, a in ((0.75, -PI / 2), (2.65, PI / 2)): n.seat(u, 1.9, a)
    n.dorm.ceiling(n, light=False); n.light(1.7, 1.9, 1.9, 350, 5, "stay"); n.poster(0, 1.6, (1, 0), 1)


def canteen(n):
    n.put("counter", n.w / 2, n.deep - 0.32, 4.4, 0.62, 0.92, (0, -1), kitchen(True, 0.8, -1.0)); n.put("fridge", n.w - 0.38, n.deep - 0.4, 0.7, 0.7, 1.75, (0, -1), fridge()); n.put("table", 2.9, 2.3, 1.7, 0.85, 0.74, (0, -1), low_table); n.dorm.ceiling(n); n.poster(0, 2.6, (1, 0), 3); n.light(2.9, 2.3, 2.3, 500, 6, "stay")
    for u, v, a in ((2.4, 1.6, 0), (3.3, 1.55, 0.3), (2.6, 3.0, PI)): n.seat(u, v, a)
    m = n.on(2.9, 2.3); [m.lathe([(0.1, 0), (0.11, 0.02), (0.02, 0.01), (0, 0.01)], (x, y, z), WHITE, 11) for x, y, z in (n.P(2.4, 2.1, 0.74), n.P(3.3, 2.2, 0.74))]


def kitchen_below(n):
    """The big kitchen behind the square openings, and the army's stores in it."""
    n.put("counter", n.w - 0.33, 3.3, 4.2, 0.62, 0.92, (-1, 0), kitchen(True, 0.8, -1.0)); n.put("fridge", 0.4, 1.2, 0.72, 0.7, 1.75, (1, 0), fridge()); n.put("fridge2", 0.4, 2.0, 0.72, 0.7, 1.75, (1, 0), fridge("paint#c89a35@0.3", False)); m = n.on(4, 3)
    for i, v in enumerate((2.4, 4.2)):
        n.put(f"table{i}", 3.2, v, 2.4, 0.8, 0.74, (0, -1), low_table)
        for j in range(6): (i * 2 + j) % 5 and seat(m, *n.P(2.4 + 0.8 * (j % 3), v + (0.68 if j > 2 else -0.68)), n.turn(PI if j > 2 else 0))
    for u, v in ((2.4, 2.4), (6.0, 2.6)): n.dorm.b.lamp(*n.T(u, v), n.top, 0.3, 1.2, "main", 800, 7)
    own = lambda name, *a, **k: n.put(f"occ.{name}", *a, set_=SET, **k); own("sacks", 6.6, n.deep - 0.5, 1.8, 0.6, 0.6, (0, -1), lambda q, w, d, h: [basket(q, -0.6 + 0.6 * i, 0, -h / 2, i + 2) for i in range(3)]); own("jars", 0.35, 3.6, 1.2, 0.5, 0.7, (1, 0), lambda q, w, d, h: [q.lathe([(0.08, 0), (0.17, 0.2), (0.15, 0.45), (0.07, 0.58), (0.09, 0.66), (0, 0.62)], (x, 0, -h / 2), "clayTile#a8583a@0.3", 12) for x in (-0.4, 0, 0.4)])


def cinema(n):
    """A white sheet, a projector on a crate of books, sofas dragged together."""
    m = n.on(n.w - 1, 3); a, c, z = n.P(n.w - 0.1, 0.8), n.P(n.w - 0.1, n.deep - 0.8), n.z; t = n.way((-1, 0)); m.quad((a[0], a[1], z + 0.7), (c[0], c[1], z + 0.7), (c[0], c[1], z + 2.75), (a[0], a[1], z + 2.75), "canvas#e9e7df@0.15", (*t, 0)); m.beam((a[0], a[1], z + 2.77), (c[0], c[1], z + 2.77), 0.04, 0.04, WOOD)
    for i, (u, v, tone) in enumerate(((3.55, 1.6, TEAL), (3.6, 4.15, MUSTARD), (1.9, 1.65, SMOKE), (1.95, 4.2, TEAL))): n.put(f"sofa{i}", u, v, 2.1, 0.88, 0.46, (1, 0), sofa(tone, 3))
    def crate(q, w, d, h): q.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), WOOD, "z-"); q.box((-0.16, -0.12, h / 2), (0.16, 0.12, h / 2 + 0.13), "paint#dfe1e0@0.1", "z-"); q.lathe([(0.045, 0), (0.05, 0.04), (0, 0.03)], (0.06, -0.12, h / 2 + 0.07), BLACK, 12)
    n.put("crate", 0.7, 2.9, 0.45, 0.4, 0.75, (1, 0), crate); n.dorm.ceiling(n, light=False); n.light(n.w - 1.2, 2.9, 1.9, 450, 6, "room", "#c9d8ff"); n.poster(0, 1.4, (1, 0), 0); n.poster(0, 4.3, (1, 0), 5)


def gym(n):
    """Mats, a rack of dumb-bells, a treadmill, a mirror."""
    m = n.on(3, 3)
    def mill(q, w, d, h): q.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, -h / 2 + 0.16), "paint#33363a@0.3", "z-"); q.box((-w / 2 + 0.1, -d / 2 + 0.02, -h / 2 + 0.16), (w / 2 - 0.1, d / 2 - 0.3, -h / 2 + 0.17), "canvas#1f2123@0.4", "z-"); [q.tube((o * (w / 2 - 0.05), d / 2 - 0.25, -h / 2 + 0.16), (o * (w / 2 - 0.05), d / 2 - 0.1, h / 2), 0.025, STEEL, 7) for o in (-1, 1)]; q.box((-w / 2, d / 2 - 0.2, h / 2 - 0.12), (w / 2, d / 2 - 0.04, h / 2 + 0.05), "paint#33363a@0.3"); q.quad((-0.2, d / 2 - 0.205, h / 2 - 0.08), (0.2, d / 2 - 0.205, h / 2 - 0.08), (0.2, d / 2 - 0.205, h / 2 + 0.02), (-0.2, d / 2 - 0.205, h / 2 + 0.02), "paint#5fae9a@0!0.4", (0, -1, 0))
    for i in range(2): n.put(f"mill{i}", n.w - 1.1, 1.3 + 1.3 * i, 0.75, 1.7, 1.25, (-1, 0), mill, build="metalSheet")
    def bells(q, w, d, h):
        for k, z in enumerate((0.25, 0.7)): q.box((-w / 2, -d / 2, -h / 2 + z), (w / 2, d / 2, -h / 2 + z + 0.03), STEEL); [(q.tube((x, -0.13, -h / 2 + z + 0.1), (x, 0.13, -h / 2 + z + 0.1), 0.016, STEEL, 6), [q.tube((x, y, -h / 2 + z + 0.1), (x, y + 0.07, -h / 2 + z + 0.1), 0.05 + 0.006 * i, BLACK, 8) for y in (-0.15, 0.08)]) for i in range(6) for x in (-w / 2 + 0.15 + i * (w - 0.3) / 5,)]
        [q.box((x - 0.03, -d / 2, -h / 2), (x + 0.03, d / 2, h / 2), STEEL, "z-") for x in (-w / 2, w / 2)]
    n.put("bells", 4.9, n.deep - 0.3, 1.6, 0.42, 0.85, (0, -1), bells, build="metalSheet"); n.dorm.ceiling(n)
    for i, (u, v, t) in enumerate(((4.3, 1.3, "canvas#2f6a66@0.3"), (4.4, 2.6, "canvas#c89a35@0.3"))): x, y, z = n.P(u, v); m.box((x - 0.32, y - 0.9, z), (x + 0.32, y + 0.9, z + 0.02), t, "z-")
    x, y, z = n.P(0.7, n.deep - 0.8); pl.ball(m, (x, y, z + 0.33), 0.33, "paint#c89a35@0.2", 16, 9); n.poster(0, 3.0, (1, 0), 4)


# ---- The lobby.

def disc_table(m, w, d, h): m.lathe([(w / 2 - 0.02, 0), (w / 2, 0.02), (w / 2, 0.04), (0, 0.04)], (0, 0, h / 2 - 0.04), MAPLE, 24); m.lathe([(0.25, 0), (0.25, 0.015), (0.035, 0.04), (0.03, h - 0.04)], (0, 0, -h / 2), STEEL, 14)


def drum(tone):
    """A round upholstered seat with a round back rest in the middle."""
    def fill(m, w, d, h): r = w / 2; m.lathe([(r - 0.12, 0), (r - 0.12, 0.09)], (0, 0, -h / 2), BLACK, 24); m.lathe([(r - 0.04, 0.09), (r, 0.14), (r, h - 0.05), (r - 0.05, h), (0.42, h)], (0, 0, -h / 2), tone, 28); m.lathe([(0.42, h), (0.34, h + 0.38), (0.29, h + 0.41), (0, h + 0.41)], (0, 0, -h / 2), tone, 22)
    return fill


def stool(tone): return lambda m, w, d, h: (m.lathe([(w / 2 - 0.05, 0), (w / 2, 0.05), (w / 2, h - 0.06), (w / 2 - 0.06, h), (0, h)], (0, 0, -h / 2), tone, 18),)


def lobby(h, dorm):
    kit, b = h.kit, h.inside; top = LEVEL[G][0]; X0, X1 = -7.95, WX
    # Discs: some low, some close to the ceiling, lit from behind so that they seem to float.
    spots = ((-6.4, -7.9, 0.85, 0.42), (-4.4, -6.3, 0.62, 0.7), (-6.7, -5.2, 0.5, 0.3), (-2.6, -7.8, 0.95, 0.35), (-1.0, -5.9, 0.55, 0.62), (-5.1, -3.3, 1.05, 0.38), (-2.4, -3.7, 0.7, 0.75), (-6.8, -1.4, 0.7, 0.62), (-3.6, -0.9, 0.9, 0.32), (-1.1, -2.9, 0.6, 0.3), (-5.6, 1.1, 0.95, 0.5), (-2.3, 1.4, 1.1, 0.7), (-6.6, 3.4, 0.6, 0.35), (-4.2, 3.6, 0.8, 0.62), (-1.2, 3.7, 0.5, 0.36), (-6.2, 5.9, 0.95, 0.66), (-3.4, 6.1, 0.65, 0.3), (-0.9, 6.0, 0.9, 0.55), (1.7, 5.0, 0.7, 0.45), (1.6, -7.3, 0.75, 0.5))
    for x, y, r, low in spots:
        m = under(b, x, y, top); z = top - low; n = 18 if r < 0.6 else 24; m.lathe([(0, 0), (r, 0.005), (r, 0.04)], (x, y, z), DISC, n); m.lathe([(r, 0.04), (0, 0.05)], (x, y, z), GLOW, n)
        for a in (0.5, 2.6, 4.7): m.tube((x + 0.6 * r * math.cos(a), y + 0.6 * r * math.sin(a), z + 0.05), (x + 0.6 * r * math.cos(a), y + 0.6 * r * math.sin(a), top), 0.005, STEEL, 4, caps=False)
    for x, y, cd in ((-5.4, -6.6, 1300), (-2.0, -5.2, 1000), (-5.4, -1.6, 1200), (-2.2, 0.6, 1300), (-5.4, 4.4, 1300), (-1.6, 5.4, 1000)): kit.light((x, y, top - 0.95), "#fff0d8", cd, 8, "main")
    # Columns, round and white.
    for i, y in enumerate((-7.75, -3.38, 0.98, 5.35)): p = kit.panel(f"lobby.col{i}", "column", "concrete", (-4.4, y, (G + top) / 2), 0, 0, (0.46, top - G, 0.46), 1); m = p.mesh((-4.4, y, G)); m.lathe([(0.23, 0), (0.23, top - G)], (0, 0, 0), "plaster#eeebe2@0.12", 20); m.lathe([(0.25, 0), (0.25, 0.1), (0.23, 0.1)], (0, 0, 0), STEEL, 20)
    # The maple wall, the hatch with its counter, the steel shutter half down.
    H0, H1 = -2.75, 0.35; w = b.partition("maple", (KX, K0), (KX, K1), G, top, 1, [dict(at=(H0 + H1) / 2 - K0, wide=H1 - H0, high=2.45, leaf=None, casing=0.0)], thick=0.2)
    for tag, y in (("n", K0), ("s", K1)): b.partition(f"maple.{tag}", (KX - 0.1, y), (WX, y), G, top, 1, [dict(at=1.75, wide=0.95, high=2.08, leaf="open", panels="none", swing=1)] if tag == "s" else [], thick=0.14)
    b.partition("lob.w", (X1, Q0), (X1, Q1), G, top, 1, [dict(at=1.75, wide=1.7, high=2.3, leaf=None), dict(at=(K1 + Q1) / 2 - Q0, wide=1.7, high=2.3, leaf=None)], thick=0.14)
    def clad(y0, y1, z0, z1, k):
        n = max(1, round((y1 - y0) / 0.62)); e = (y1 - y0) / n; m = b.on(KX - 0.6, (y0 + y1) / 2, G)
        for i in range(n): m.box((KX - 0.15, y0 + e * i + 0.006, G + z0), (KX - 0.1, y0 + e * (i + 1) - 0.006, G + z1), (MAPLE, MAPLE2)[(i + k) % 2], "x+")
    clad(K0 - 0.07, H0, 0.0, 1.48, 0); clad(K0 - 0.07, H0, 1.5, top - G, 1); clad(H1, K1 + 0.07, 0.0, 1.48, 1); clad(H1, K1 + 0.07, 1.5, top - G, 0); clad(H0, H1, 2.46, top - G, 1); m = b.on(KX - 0.6, -1.2, G)
    for y in (K0 - 0.07, K1 + 0.07): m.box((KX - 0.15, y - 0.03, G), (KX + 0.1, y + 0.03, top), MAPLE2, "z-")
    def counter(q, w_, d, hh): q.box((-w_ / 2, -d / 2 + 0.06, -hh / 2), (w_ / 2, d / 2, hh / 2 - 0.05), MAPLE, "z-"); q.box((-w_ / 2, -d / 2 - 0.05, hh / 2 - 0.05), (w_ / 2, d / 2 + 0.05, hh / 2), STEEL); [q.box((-w_ / 2 + 0.1 + 0.3 * i, -d / 2 + 0.05, -hh / 2 + 0.12), (-w_ / 2 + 0.12 + 0.3 * i, -d / 2 + 0.06, hh / 2 - 0.12), "planks#a87a45@0.2", "y+") for i in range(10)]; papers(q, 0.9, 0, hh / 2, 5, 3); q.lathe([(0.12, 0), (0.17, 0.09), (0.16, 0.09), (0.1, 0.02), (0, 0.02)], (-0.6, 0, hh / 2), "paint#e8e2d2@0.15", 14)
    put(kit, "hatch.counter", KX, (H0 + H1) / 2, H1 - H0 - 0.02, 0.5, G, 1.06, 1, (-1, 0), counter)
    low = G + 1.72; m.box((KX - 0.17, H0 - 0.06, G + 2.3), (KX + 0.1, H1 + 0.06, G + 2.56), STEEL); n = 9
    for i in range(n): z = low + (G + 2.32 - low) * i / n; m.box((KX - 0.05, H0 + 0.03, z + 0.004), (KX - 0.02, H1 - 0.03, z + (G + 2.32 - low) / n - 0.004), STEELY)
    m.box((KX - 0.07, H0 + 0.03, low - 0.05), (KX, H1 - 0.03, low + 0.01), STEEL); [m.box((KX - 0.08, y - 0.03, G + 1.06), (KX + 0.01, y + 0.03, G + 2.32), STEEL, "z-") for y in (H0 + 0.03, H1 - 0.03)]
    m.text("THE STAND", (KX - 0.152, (H0 + H1) / 2, G + 2.66), 0.26, "paint#2f5a50@0.1", 0.02, right=(0, -1, 0), fit=2.4)
    # Round carpets, round seats.
    m = b.on(-5.6, -1, G)
    for x, y, r, tone in ((-5.9, -1.3, 1.55, "carpet#2f6a66@0.4"), (-1.9, 5.0, 1.7, "carpet#c89a35@0.4"), (-1.9, -7.2, 1.5, "carpet#55585c@0.4")): k = 36; f = b.on(x, y, G); f.face([(x + r * math.cos(2 * PI * i / k), y + r * math.sin(2 * PI * i / k), G + 0.01) for i in range(k)], tone, (0, 0, 1)); [f.quad(*[(x + q * math.cos(2 * PI * j / k), y + q * math.sin(2 * PI * j / k), G + e) for q, j, e in ((r, i, 0.01), (r, i + 1, 0.01), (r + 0.02, i + 1, 0), (r + 0.02, i, 0))], tone, (math.cos(2 * PI * i / k), math.sin(2 * PI * i / k), 0.5)) for i in range(k)]
    use = lambda name, *a, **k: put(kit, f"lobby.{name}", *a, **k)
    use("drum0", -1.9, 5.0, 1.8, 1.8, G, 0.44, 1, (0, -1), drum(MUSTARD)); use("drum1", -1.9, -7.2, 1.7, 1.7, G, 0.44, 1, (0, -1), drum(SMOKE)); use("round", -6.3, -1.3, 0.8, 0.8, G, 0.42, 1, (0, -1), disc_table)
    for i, (x, y) in enumerate(((-7.2, -2.3), (-7.35, -0.5), (-5.7, -2.35))): use(f"stool{i}", x, y, 0.58, 0.58, G, 0.42, 1, (0, -1), stool((TEAL, MUSTARD, TEAL)[i]))
    # Pool table at the south end, the desk by the north door, post boxes and a screen.
    def pool(q, w_, d, hh): q.box((-w_ / 2, -d / 2, hh / 2 - 0.2), (w_ / 2, d / 2, hh / 2 - 0.05), MAPLE2); [q.box((x0, y0, hh / 2 - 0.05), (x1, y1, hh / 2), MAPLE, "z-") for x0, y0, x1, y1 in ((-w_ / 2, -d / 2, w_ / 2, -d / 2 + 0.12), (-w_ / 2, d / 2 - 0.12, w_ / 2, d / 2), (-w_ / 2, -d / 2 + 0.12, -w_ / 2 + 0.12, d / 2 - 0.12), (w_ / 2 - 0.12, -d / 2 + 0.12, w_ / 2, d / 2 - 0.12))]; q.box((-w_ / 2 + 0.12, -d / 2 + 0.12, hh / 2 - 0.05), (w_ / 2 - 0.12, d / 2 - 0.12, hh / 2 - 0.04), "canvas#2f6a5a@0.3", "z-"); [q.box((x - 0.07, y - 0.07, -hh / 2), (x + 0.07, y + 0.07, hh / 2 - 0.2), MAPLE2, "z- z+") for x in (-w_ / 2 + 0.2, w_ / 2 - 0.2) for y in (-d / 2 + 0.18, d / 2 - 0.18)]; [pl.ball(q, (x, y, hh / 2 - 0.012), 0.028, t, 8, 5) for x, y, t in ((-0.5, 0.1, WHITE), (0.3, -0.2, RED), (0.6, 0.15, "paint#c89a35@0.1"), (0.1, 0.3, BLACK), (0.75, -0.05, "paint#2f5a8c@0.1"))]; q.beam((-0.7, -0.35, hh / 2 + 0.01), (0.5, -0.45, hh / 2 + 0.01), 0.02, 0.02, WOOD)
    use("pool", -6.3, 4.3, 2.4, 1.3, G, 0.82, 1, (1, 0), pool)
    def desk(q, w_, d, hh):
        k = 10; P = lambda r, i, z: (r * math.sin(-0.75 + 1.5 * i / k), 0.9 - r * math.cos(-0.75 + 1.5 * i / k), z); lo, hi = -hh / 2, hh / 2
        for i in range(k): n_ = (math.sin(-0.75 + 1.5 * (i + 0.5) / k), -math.cos(-0.75 + 1.5 * (i + 0.5) / k), 0); q.quad(P(1.5, i, lo), P(1.5, i + 1, lo), P(1.5, i + 1, hi), P(1.5, i, hi), (MAPLE, MAPLE2)[i % 2], n_); q.quad(P(0.95, i, lo), P(0.95, i + 1, lo), P(0.95, i + 1, hi), P(0.95, i, hi), MAPLE, (-n_[0], -n_[1], 0)); q.quad(P(1.56, i, hi), P(1.56, i + 1, hi), P(0.9, i + 1, hi), P(0.9, i, hi), "granite#3a3d3f@0.15", (0, 0, 1)); q.quad(P(1.56, i, hi - 0.04), P(1.56, i + 1, hi - 0.04), P(1.56, i + 1, hi), P(1.56, i, hi), "granite#3a3d3f@0.15", n_)
        for i, o in ((0, -1), (k, 1)): q.quad(P(0.95, i, lo), P(1.5, i, lo), P(1.5, i, hi), P(0.95, i, hi), MAPLE, (o, 0.3, 0))
        q.box((-0.24, -0.32, hi + 0.12), (0.24, -0.29, hi + 0.42), BLACK); q.box((-0.03, -0.33, hi), (0.03, -0.28, hi + 0.12), BLACK, "z-")
    use("desk", -6.2, -8.0, 2.1, 1.0, G, 1.04, 1, (0, 1), desk); seat(b.on(-6.2, -9.0, G), -6.2, -9.05, G, 0.1); plant_pot(b, -7.4, -9.3, G, 1.7, 5, "paint#e8e2d2@0.15"); plant_pot(b, -7.35, 6.9, G, 1.9, 8, "paint#e8e2d2@0.15"); plant_pot(b, 2.4, 2.75, G, 1.4, 11, "paint#2f6a66@0.15")
    use("boxes", 1.75, Q1 - 0.24, 2.0, 0.34, G, 1.7, 1, (0, -1), lockers); use("phones", 1.75, Q0 + 0.24, 1.8, 0.34, G, 1.7, 1, (0, 1), lockers); m = b.on(-1.2, Q1 - 0.5, G); m.box((-2.0, Q1 - 0.12, G + 1.2), (-0.3, Q1 - 0.07, G + 2.18), BLACK); m.quad((-1.96, Q1 - 0.122, G + 1.24), (-0.34, Q1 - 0.122, G + 1.24), (-0.34, Q1 - 0.122, G + 2.14), (-1.96, Q1 - 0.122, G + 2.14), "paint#20262b@0.05", (0, -1, 0))
    q, _, r = signs.frame(b.on(-1.2, Q0 + 0.5, G), -1.2, Q0 + 0.07, G + 1.2, (0, 1), 2.0, 0.85, "paint#2f5a50@0.2", "paint#efe9d8@0.1", 0.02); f = b.on(-1.2, Q0 + 0.5, G); f.text("BROGDON", q(0, 0.5, 0.002), 0.2, "paint#2f5a50@0.1", 0.002, right=r, fit=1.8); f.text("BACK ON THE 12TH OF JANUARY", q(0, 0.3, 0.002), 0.085, BLACK, 0.001, right=r, fit=1.8); f.text("NIGHT DESK IN ROOM 109", q(0, 0.13, 0.002), 0.08, BLACK, 0.001, right=r, fit=1.8)
    # The army: arms behind the hatch, a map on the pool table, shields on the maple.
    own = lambda name, *a, **k: put(kit, f"occ.lobby.{name}", *a, set_=SET, **k); own("plan", -6.3, 4.3, 1.9, 0.95, G + 0.82, 0.03, 1, (1, 0), lambda q, w_, d, hh: (q.box((-w_ / 2, -d / 2, -hh / 2), (w_ / 2, d / 2, hh / 2 - 0.01), "canvas#c9b48a@0.4", "z-"), [q.box((x - 0.04, y - 0.03, hh / 2 - 0.01), (x + 0.04, y + 0.03, hh / 2 + 0.05), t, "z-") for x, y, t in ((-0.5, 0.2, CLOAK), (-0.3, 0.1, CLOAK), (0.4, -0.2, "paint#2f5a8c@0.1"), (0.55, 0.1, "paint#2f5a8c@0.1"))], sword(q, (-0.7, -0.3, hh / 2 + 0.01), (0.9, 0.35, 0), (0, 0, 1))), kind="rail", supports="lobby.pool")
    own("spears", -0.05, -3.75, 1.4, 0.4, G, 1.25, 1, (-1, 0), lambda q, w_, d, hh: spears(q, w_, d, hh, 8, 2.3)); own("shields", -0.05, 1.35, 1.3, 0.35, G, 1.0, 1, (-1, 0), lambda q, w_, d, hh: [shield(q, (-0.4 + 0.4 * i, -0.03 - 0.05 * i, -0.08), (0, -1, 0.3), 0.4, (CLOAK, "paint#6f1a24@0.35", "canvas#8d7a55@0.5")[i]) for i in range(3)])
    def brazier(q, w_, d, hh): q.lathe([(0.1, 0.42), (0.34, 0.6), (0.4, 0.78), (0.36, 0.78), (0.28, 0.64), (0, 0.6)], (0, 0, -hh / 2), IRON, 14); [q.tube((0.3 * math.cos(a), 0.3 * math.sin(a), -hh / 2), (0.16 * math.cos(a), 0.16 * math.sin(a), -hh / 2 + 0.55), 0.018, IRON, 6) for a in (0.5, 2.6, 4.7)]; embers(q, 0.5, 0.5, -hh / 2 + 0.7, 7, 26)
    own("fire", -2.1, -2.3, 0.8, 0.8, G, 0.8, 1, (0, 1), brazier); kit.light((-2.1, -2.3, G + 1.5), FIRE, 2000, 10, SET)


def lockers(m, w, d, h):
    """Steel post boxes with small doors, in rows."""
    m.box((-w / 2, -d / 2 + 0.01, -h / 2), (w / 2, d / 2, h / 2), "steel#8b9294@0.25", "z-"); nx, nz = 9, 9; e, f = w / nx, (h - 0.35) / nz; r = rnd(8); y = -d / 2
    for i in range(nx):
        for j in range(nz): x, z = -w / 2 + i * e, -h / 2 + 0.3 + j * f; m.box((x + 0.008, y, z + 0.008), (x + e - 0.008, y + 0.01, z + f - 0.008), ("steel#a9afb0@0.2", "steel#9da4a6@0.25")[(i + j) % 2], "y+ x- x+ z-"); next(r) < 0.5 and m.quad((x + 0.05, y - 0.002, z + 0.05), (x + e - 0.05, y - 0.002, z + 0.05), (x + e - 0.05, y - 0.002, z + 0.08), (x + 0.05, y - 0.002, z + 0.08), PAPER, (0, -1, 0))


def kiosk(h, dorm):
    """Behind the shutter: fridge, shelves of crisps and soap; in the set the arms of the watch."""
    kit, b = h.kit, h.inside; use = lambda name, *a, **k: put(kit, f"kiosk.{name}", *a, **k)
    def shelf(q, w, d, hh):
        r = rnd(12); [q.box((-w / 2, -d / 2, -hh / 2 + z), (w / 2, d / 2, -hh / 2 + z + 0.025), MAPLE) for z in (0.1, 0.55, 1.0, 1.45, 1.9)]; [q.box((x - 0.015, -d / 2, -hh / 2), (x + 0.015, d / 2, hh / 2), MAPLE2, "z-") for x in (-w / 2, 0, w / 2)]; q.box((-w / 2, d / 2 - 0.01, -hh / 2), (w / 2, d / 2, hh / 2), MAPLE2, "y+")
        for z in (0.125, 0.575, 1.025, 1.475):
            u = -w / 2 + 0.08
            while u < w / 2 - 0.2: s_ = 0.09 + 0.1 * next(r); t = ("paint#c23b3a@0.1", "paint#e7c65a@0.1", "paint#2f6f78@0.1", "paint#ece4d0@0.1", "paint#6f8f4a@0.1")[int(next(r) * 5)]; next(r) < 0.7 and q.box((u, -0.1, -hh / 2 + z), (u + s_, 0.08, -hh / 2 + z + 0.12 + 0.2 * next(r)), t, "z- y+"); u += s_ + 0.03
    use("shelf", WX - 0.24, -2.6, 2.6, 0.32, G, 2.0, 1, (-1, 0), shelf); use("fridge", WX - 0.42, -0.6, 0.75, 0.7, G, 1.85, 1, (-1, 0), fridge("paint#a8372a@0.3", False)); kit.light((1.6, -1.2, G + 2.5), "#fff0d8", 700, 5, "main"); b.lamp(1.6, -1.2, LEVEL[G][0], 0.3, 1.2, "main", 0, 1, light=False)
    put(kit, "occ.kiosk.spears", 1.9, K0 + 0.35, 1.3, 0.4, G, 1.25, 1, (0, 1), lambda q, w, d, hh: spears(q, w, d, hh, 7, 2.2), set_=SET)


# ---- Outside.

def outside(h, dorm, site, arcade, upper):
    kit, b, s = h.kit, h.inside, h.street; PAVE, KERB, SIDE, BRICKS = "concreteWorn#b9b2a0@0.45", "ashlar#dcd5c3@0.35", "ledgestone#d0c9b8@0.45", "brickOld#93573f@0.45"; T = G - 0.015; rail = {"top": IRON, "bars": IRON, "steel": True}
    # The gallery over the arches: slender columns, a wooden beam, iron rails.
    xc = -XF + 0.24; ys = [Q0 + 0.24 if i == 0 else Q1 - 0.24 if i == 8 else Q0 + A * i / 2 for i in range(9)]; top = 7.45
    for i, y in enumerate(ys): p = kit.panel(f"gal.c{i}", "column", "limestone", (xc, y, (U + top) / 2), 0, 0, (0.34, top - U, 0.34), 2, supports=f"arc.1.{min(3, i // 2)}"); m = p.mesh((0, 0, 0)); m.lathe([(0.2, 0.12), (0.155, 0.2), (0.15, 1.2), (0.125, 2.35), (0.16, 2.4), (0.12, 2.45), (0.13, 2.5), (0.2, 2.68)], (xc, y, U), LIME, 14); m.box((xc - 0.2, y - 0.2, U), (xc + 0.2, y + 0.2, U + 0.12), LIME, "z-"); m.box((xc - 0.22, y - 0.22, U + 2.68), (xc + 0.22, y + 0.22, top), LIME, "z+")
    for i in range(8):
        a, c = Q0 + A * i / 2, Q0 + A * (i + 1) / 2; p = kit.panel(f"gal.l{i}", "wall", "woodPost", (xc, (a + c) / 2, 7.625), 0, 0, (0.3, 0.35, A / 2), 2, supports=f"gal.c{i},gal.c{i + 1}"); m = p.mesh((0, 0, 0)); m.box((xc - 0.2, a, top), (xc + 0.2, c, 7.8), "planks#6f523c@0.35", "z+"); [m.box((xc - 0.42, y - 0.06, 7.52), (xc - 0.2, y + 0.06, 7.7), "planks#6f523c@0.35", "x+") for y in (a + 0.35 + 0.73 * k for k in range(3))]
        b.rail(f"gal.r{i}", (xc, ys[i] + 0.16), (xc, ys[i + 1] - 0.16), U, 2, 1.0, rail, supports=f"arc.1.{i // 2}")
    for i in range(4): upper.panels[0, i].props["supports"] = f"gal.l{2 * i},gal.l{2 * i + 1}"
    for i in range(4):
        y = Q0 + A * (i + 0.5); lantern(under(b, -9.4, y, 4.25), -9.4, y, G + 2.35, 4.25); kit.light((-9.4, y, G + 2.15), WARM, 620, 7, "walk")
        if i % 2: lantern(under(b, -9.4, y, 7.55), -9.4, y, U + 2.25, 7.55); kit.light((-9.4, y, U + 2.0), WARM, 380, 6, "walk")
    for i in (1, 3): put(kit, f"arc.bench{i}", -8.42, Q0 + A * (i + 0.5), 2.0, 0.44, G, 0.46, 1, (-1, 0), low_table)
    for i, y in enumerate((-6.0, -5.0, 5.1, 6.2)): m = b.on(-9.2, y, U); seat(m, -9.2, y, U, PI / 2 + 0.2 * (i % 2))
    for x, y, z in ((-8.6, Q1 - 0.5, G), (-8.6, Q0 + 0.6, G), (-8.6, -1.0, U), (-10.2, Q0 + 0.6, U), (-8.6, Q1 - 0.5, U)): plant_pot(b, x, y, z, 1.2, int(y + 20), "clayTile#b0714f@0.3")
    # The name, cut into the stone between the arches and the gallery.
    y = Q0 + 2 * A; m = kit.panel("name", "rail", "metalSheet", (-XF - 0.03, y, G + 2.72), 0, 0, (0.06, 0.3, 1.3), 1, supports="arc.1.1").mesh((0, 0, 0)); m.text("BROGDON", (-XF - 0.02, y, G + 2.72), 0.24, "paint#3a3a36@0.2", 0.03, right=(0, -1, 0), fit=1.25); m.text("HALL", (-XF - 0.02, y, G + 2.42), 0.2, "paint#3a3a36@0.2", 0.03, right=(0, -1, 0), fit=1.25)

    # The areaway in front of the square openings, and the bridge over it with the steps down to the brick path.
    W = -1.42; s.pad(-12.75, Q0 - 0.1, -XF, Q1 + 0.9, W, 0.5, BRICKS, SIDE); g0, g1 = site.natural(-12.95, Q0), site.natural(-12.95, PATH - 1.6); g2 = site.natural(-12.95, PATH + 1.6)
    s.wall([(-12.88, Q0 - 0.2), (-12.88, PATH - 1.55)], W - 0.4, [g0 + 0.35, max(g1, -0.6) + 0.35], 0.26, SIDE, KERB); s.wall([(-XF, Q0 - 0.23), (-12.75, Q0 - 0.23)], W - 0.4, g0 + 0.35, 0.26, SIDE, KERB); s.wall([(-12.88, PATH + 1.55), (-12.88, Q1 - 0.8)], W - 0.4, [max(g2, -0.75) + 0.35, W + 0.4], 0.26, SIDE, KERB)
    s.pipe_rail((-12.88, Q0 - 0.1, g0 + 0.36), (-12.88, PATH - 1.6, max(g1, -0.6) + 0.36), picket=True)
    pier = s.block(-13.0, PATH - 1.5, -12.75, PATH + 1.5, W - 0.5, T - 0.22, SIDE, name="bridge.pier", kind="wall", build="limestone"); b.tiled("bridge", [(-13.0, PATH - 1.5, -XF, PATH + 1.5)], T, 0.22, "slab", 1, BRICKS, TRIM, step=9); kit.panels[-1].props["supports"] = "bridge.pier,arc.0.2"
    k = 12; run = 0.3 * (k - 1); g = site.natural(-13.0 - run, PATH) + 0.04; s.steps((-13.0 - run, PATH, g), (-13.0, PATH, T), 2.6, k, BRICKS, BRICKS, cheeks=KERB); site.apron("path", (-13.0 - run, PATH - 1.3), (-13.0 - run, PATH + 1.3), 6.0, BRICKS, SIDE, step=1.3, lift=0.05)
    for e in (-1.42, 1.42): s.pipe_rail((-12.98, PATH + e, T), (-XF - 0.05, PATH + e, T), picket=True); s.pot(-13.5 - run, PATH + e * 1.35, site.natural(-13.5 - run, PATH + e * 1.35))
    # The outside stair to the second floor, along the wall at the north end.
    x, w, y2 = -11.3, 1.4, -12.45; z0 = site.natural(x, -19.9) + 0.04; zm = (z0 + U) / 2; b.tiled("ost.top", [(-12.05, y2, -X - 0.02, -10.6)], U - 0.01, 0.2, "slab", 1, TERRA_, TRIM, step=9); f = kit.panels[-1]; f.props["supports"] = "ost.p0,ost.p1"; b.tiled("ost.mid", [(-12.05, y2 - 4.1, -X - 0.02, y2 - 3.0)], zm, zm + 0.5, "slab", 0, TERRA_, None, step=9); q = kit.panels[-1]
    for i, y in enumerate((y2 + 0.15, -10.75)): s.block(-12.05, y - 0.15, -X - 0.02, y + 0.15, 0.1, U - 0.21, LIME, name=f"ost.p{i}", kind="wall", build="limestone")
    b.stairs("ost.a", (x, y2 - 7.1, z0), (x, y2 - 4.1, zm), w, 0, TERRA_, LIME, LIME, build="slab"); b.stairs("ost.b", (x, y2 - 3.0, zm), (x, y2, U), w, 1, TERRA_, LIME, LIME, build="slab", supports=q.name)
    for (ya, za), (yb, zb) in (((y2 - 7.2, z0), (y2 - 4.1, zm)), ((y2 - 4.1, zm), (y2 - 3.0, zm)), ((y2 - 3.0, zm), (y2, U))): s.sloped_wall((-12.12, ya), (-12.12, yb), 0.2, za + 0.95, zb + 0.95, 0.24, LIME, "clayTile#b8694a@0.35")
    for a, c in (((-12.0, -10.7), (-12.0, y2 + 0.05)), ((-X - 0.05, -10.65), (-12.0, -10.65))): b.rail(f"ost.r{a[0]}", a, c, U, 1, 1.0, rail, supports=f.name)
    s.pad(-12.4, y2 - 8.3, -X, y2 - 7.1, z0 - 0.015, 0.5, PAVE, SIDE); lantern_on(kit, b, (-X, -10.72), U + 2.2, (-1, 0), "en.2.2")
    # Lower east door, west door, north door, and the annex on the south.
    y = Q1 + 1.5 * B; T2 = L - 0.015; s.pad(-X, y - 0.6, -X + 0.4, y + 0.6, L - 0.003, 0.5, KERB); s.pad(-X - 1.5, y - 1.1, -X, y + 1.1, T2, 0.9, PAVE, SIDE); lantern_on(kit, b, (-X, y + 1.05), L + 2.0, (-1, 0), "es.0.1"); site.apron("walk.l", (-X - 1.5, y - 1.0), (-X - 1.5, y + 1.0), 2.4, PAVE, SIDE, step=1.0, level=lambda q: T2, lift=0.05)
    y = Y1 - 0.4 - 8.5 * B; s.pad(X, y - 1.1, X + 1.7, y + 1.1, T, 0.7, PAVE, SIDE); lantern_on(kit, b, (X, y - 1.05), G + 2.1, (1, 0), "w.1.8"); site.apron("walk.w", (X + 1.7, y + 1.0), (X + 1.7, y - 1.0), 2.2, PAVE, SIDE, step=1.0, level=lambda q: T, lift=0.06)
    x = X - 14.1; s.pad(x - 1.1, Y0 - 1.5, x + 1.1, Y0, T, 0.7, PAVE, SIDE); g = site.natural(x, Y0 - 3.0) + 0.04; k = max(2, round((g - T) / 0.16)); s.steps((x, Y0 - 1.5, T), (x, Y0 - 1.5 - 0.3 * (k - 1), g), 2.0, k, KERB, SIDE); lantern_on(kit, b, (x + 1.05, Y0), G + 2.1, (0, -1), "n.1.4")
    annex(h, site, PAVE, SIDE, KERB, BRICKS)
    for x, y in ((-16.9, -9.0), (-17.0, 10.0)): s.lamp(x, y, site.natural(x, y) + 0.05)
    for y in (-3.0, 5.6): s.bench(-15.2, y, site.natural(-15.2, y) + 0.04, PI / 2)
    # Occupation.
    for e in (-2.9, 2.9): sandbags(s, -14.4, PATH + e, site.natural(-14.4, PATH + e) - 0.05, PI / 2, 2.2, 4)
    for i in (0, 3): hang(kit, f"occ.gal{i}", (-XF - 0.02, Q0 + A * (i + 0.5), U + 1.0), 1.5, 2.4, PI / 2, f"gal.r{2 * i}", 2, seed=11 + i)
    standard(kit, s, (-13.6 - run, PATH - 2.6, site.natural(-13.6 - run, PATH - 2.6)), 3.8, SET, ground=True)
    def fire(q, w_, d, hh): q.lathe([(0.16, 0), (0.2, 0.05), (0.08, 0.12), (0.08, 0.5), (0.36, 0.72), (0.42, 0.9), (0.38, 0.9), (0, 0.74)], (0, 0, -hh / 2), IRON, 14); embers(q, 0.6, 0.6, -hh / 2 + 0.82, 5, 34)
    y = PATH + 2.9; z = site.natural(-16.4, y) + 0.06; s.pad(-17.0, y - 0.6, -15.8, y + 0.6, z, 0.6, KERB); put(kit, "occ.fire", -16.4, y, 0.8, 0.8, z, 0.95, 0, (0, 1), fire, set_=SET, build="metalSheet", outside=True); kit.light((-16.4, y, z + 1.7), FIRE, 3600, 14, SET); kit.light((-9.5, PATH, G + 2.0), FIRE, 700, 8, SET)
    places(kit)


TERRA_ = "tileFloor#a5593c@0.35"


def annex(h, site, PAVE, SIDE, KERB, BRICKS):
    """The low building on the south side: deliveries, bins, the last parcels."""
    from shell import Front
    from dorm import stout, window
    kit, b, s = h.kit, h.inside, h.street; X0, X1, YA, YB, top = -4.6, 0.0, Y1, 22.35, 1.15; GREEN, FRAME = "planks#2f5a50@0.25", "paint#33453f@0.25"
    look = dict(thick=0.3, out=LIME, into="block#c3c0b4@0.3"); tiers, st = [-3.6, L, top], [0, 0]
    Front(kit, "ane", (X0, YA), (X0, YB), tiers, st, [0, 3.93], mitre=(0, 1), holes=[dict(at=2.0, w=1.3, sill=L + 1.4, h=1.0, fill=window(2, 2, FRAME, 0.15), ledge=TRIM, lintel=TRIM)], **look); f = Front(kit, "ans", (X0, YB), (X1, YB), tiers, st, [0, 1.15, 3.45, 4.6], mitre=(1, 1), holes=[dict(at=2.3, w=1.5, sill=L, h=2.2, door=True, fill=stout(2, GREEN, FRAME, inset="planks#254a42@0.3"), ledge="granite#8f887a@0.4", lintel=TRIM)], **look); Front(kit, "anw", (X1, YB), (X1, YA), tiers, st, [0, 3.93], mitre=(1, 0), **look)
    b.tiled("an.fl", [(X0 + 0.3, YA, X1 - 0.3, YB - 0.3)], L, 0.4, "slab", 0, "concreteWorn#a5a298@0.4", None); b.tiled("an.top", [(X0, YA, X1, YB)], top + 0.2, 0.2, "slab", 1, "gravelRoof#b9b4a6@0.4", "concrete#b9b6ab@0.3", step=5.0); f.course(top, 0.42, 0.06, KERB)
    for x0, y0, x1, y1 in ((X0, YA, X0 + 0.2, YB), (X1 - 0.2, YA, X1, YB), (X0 + 0.2, YB - 0.2, X1 - 0.2, YB)): s.block(x0, y0, x1, y1, top + 0.2, top + 0.42, KERB)
    x = -3.6; s.pad(x - 0.62, Y1 - 0.4, x + 0.62, Y1, L - 0.003, 0.5, KERB); x = -2.3; s.pad(x - 0.8, YB - 0.3, x + 0.8, YB, L - 0.003, 0.5, KERB); T2 = L - 0.015; s.pad(x - 1.3, YB, x + 1.3, YB + 1.3, T2, 1.0, PAVE, SIDE); g = site.natural(x, YB + 2.5) + 0.04; k = max(2, round((T2 - g) / 0.165)); s.steps((x, YB + 1.3 + 0.3 * (k - 1), g), (x, YB + 1.3, T2), 2.2, k, PAVE, SIDE); lantern_on(kit, b, (x + 1.3, YB), L + 2.1, (0, 1), "ans.1.1")
    def bin_(tone): return lambda q, w, d, hh: (q.box((-w / 2, -d / 2, -hh / 2 + 0.08), (w / 2, d / 2, hh / 2 - 0.1), tone, "z-"), q.box((-w / 2 - 0.03, -d / 2 - 0.05, hh / 2 - 0.1), (w / 2 + 0.03, d / 2, hh / 2), tone), [q.tube((x, d / 2 - 0.05, -hh / 2 + 0.08), (x + 0.06, d / 2 - 0.05, -hh / 2 + 0.08), 0.08, BLACK, 9) for x in (-w / 2, w / 2 - 0.06)])
    for i, t in enumerate(("paint#2f5a8c@0.3", "paint#3f6a45@0.3", "paint#4b4f52@0.3")): put(kit, f"an.bin{i}", -0.75, 18.95 + 0.8 * i, 0.62, 0.7, L, 1.05, 0, (-1, 0), bin_(t), build="metalSheet")
    b.lamp(-2.3, 20.2, top, 0.3, 1.2, "main", 700, 6); m = b.on(-3.9, 21.4, L); basket(m, -3.9, 21.5, L, 3); [m.box((-4.2, 20.2 + 0.55 * i, L), (-3.75, 20.65 + 0.55 * i, L + 0.34), "canvas#b08a5c@0.4", "z-") for i in range(2)]


def places(kit):
    o = kit.place; a, l, g, u, t, e = "Brogdon Hall: ways in", "Brogdon Hall: lowest floor", "Brogdon Hall: lobby floor", "Brogdon Hall: gallery floor", "Brogdon Hall: top floor", "Occupation: set `occupied`"
    for n, p, w in (("Upper green door", (-11.2, -11.7, U), "head of the outside stair"), ("North door", (-3.65, -21.4, G), "steps up to the lawn"), ("West door", (11.2, -11.7, G), ""), ("Lower door, east", (-11.2, Q1 + 1.5 * B, L), "level"), ("Annex door", (-2.3, 23.0, L), "deliveries")): o(a, n, p, w)
    o("Outside, under cover", "Bridge", (-12.0, PATH, G), "brick steps, over the areaway to the arches"); o("Outside, under cover", "Loggia", (-9.6, PATH, G), "four arches, two double doors"); o("Outside, under cover", "Gallery", (-9.6, PATH, U), "over the arches, open to the east"); o("Outside, under cover", "Areaway", (-11.9, -5.6, -1.42), "under the bridge, open to the south")
    for n, p, w in (("Laundry", (-7.6, -4.0, L), "behind the square openings"), ("Big kitchen", (-6.6, 3.0, L), "stores in the set"), ("Table tennis", (0.2, 12.2, L), ""), ("Boilers", (-1.6, -7.4, L), "one way in"), ("Annex", (-2.6, 20.6, L), "bins")): o(l, n, p, w)
    for n, p, w in (("Lobby", (-3.2, -1.2, G), "white discs, maple wall"), ("The stand", (1.6, -1.6, G), "behind the steel shutter"), ("Mail room", (-7.4, -15.6, G), ""), ("Music room", (-0.4, 13.0, G), "")): o(g, n, p, w)
    for n, p, w in (("Winter garden", (-6.2, -6.0, U), "door to the gallery"), ("Chess corner", (-6.4, 5.2, U), "one way in"), ("Study", (-0.6, -5.8, U), ""), ("Sitting room", (0.0, 2.8, U), "")): o(u, n, p, w)
    for n, p, w in (("Cinema", (0.0, -8.6, V), "a sheet and four sofas"), ("Gym", (0.0, 2.8, V), ""), ("Kitchen", (-0.4, 12.4, V), "")): o(t, n, p, w)
    for n, p, w in (("Lobby fire", (-3.2, -2.3, G), "brazier, plan on the pool table"), ("Bridge post", (-15.6, PATH, -0.6), "sandbags, fire, standard")): o(e, n, p, w)
