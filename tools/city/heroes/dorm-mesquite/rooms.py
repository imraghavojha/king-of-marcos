"""Mesquite Hall floor by floor, the Spanish hall, the front, and what the army leaves there."""
import math

import plant as pl
import signs
from dorm import BLANKET, CARD, CLOAK, CLOTHS, SET, WARM, Nook, Turned, library, seat, shield, spears, splats, tile_roof, under, washers
from heraldry import hang, sandbags, standard
from modern import books, carton, coats, fridge, kitchen, plant_pot, sofa
from parish import low_table, piano
from plant import BLACK, BRASS, IRON, PAPER, RED, STEEL, WHITE, WOOD, put
from shell import rnd
from shops import embers, papers
from stop import bicycle
from spanish import FLAME, MAROON, bags, beams, carpet_of_tiles, cedar, chair, dado, niche, refectory, ring

PI = math.pi; L, G, U, V, E = -2.3, 1.05, 4.25, 6.85, 9.4; LEVEL = {L: (0.75, 0), G: (4.0, 1), U: (6.6, 2), V: (9.3, 3)}
IX, IY, B = 10.1, 19.22, 38.44 / 11; Q = 2.5 * B; CX, WX, N = 4.87, 2.93, 17.33; X, Y = 10.5, 19.62
TERRA, LIME, TRIM, BLOCK = "tileFloor#a5593c@0.35", "ashlar#e6e1d5@0.3", "stucco#d8cfb9@0.35", "block#b9b4a6@0.35"
FIRE = "#ff9a4c"


def inside(h, dorm, site):
    kit, b = h.kit, h.inside
    def wall(name, a, c, z, doors=(), **k): top, st = LEVEL[z]; return b.partition(name, a, c, z, top, st, doors, thick=k.pop("thick", 0.14), **k)
    gap = lambda at, wide=1.3, high=2.2: dict(at=at, wide=wide, high=high, leaf=None)
    door = lambda at, leaf="open", **k: {**dict(at=at, wide=0.95, high=2.08, leaf=leaf, panels="none", swing=1), **k}
    bays = lambda n: [B * i for i in range(n + 1)]
    def room(tag, x0, y0, x1, y1, z, d): top, st = LEVEL[z]; o = {(0, -1): (x0, y1), (0, 1): (x1, y0), (1, 0): (x0, y0), (-1, 0): (x1, y1)}[d]; w, deep = (abs(y1 - y0), abs(x1 - x0)) if d[0] == 0 else (abs(x1 - x0), abs(y1 - y0)); return Nook(dorm, tag, o, d, z, st, w, deep, top)

    # ---- East rooms, on three floors. The corridor wall runs south, the rooms lie on its left.
    def east(z, rooms, number, links): top, st = LEVEL[z]; dorm.row(f"e{st}", (-CX, -IY), (-CX, IY), IX - CX, z, top, st, bays(11), rooms, number, links)
    entry = lambda n: vestibule(n, dorm)
    east(G, ["shut", "stay", "shut", "shut", (entry, dict(wide=1.7, at=4.5 * B, leaf=None, high=2.3, number=False)), "army", wash, larder, "shut", "pack", "shut"], 101, {})
    east(U, ["shut", "shut", "pack", "army", "shut", "shut", "shut", "shut", "stay", "shut", "bare"], 201, {3: 2.3})
    east(V, ["shut", "shut", "bare", "shut", "army", "shut", "stay", "shut", "shut", "pack", "shut"], 301, {})

    # ---- West rooms: three bays at each end on two floors, all eleven under the roof. Here the wall runs north.
    def west(tag, y1, y0, z, rooms, number, ends, links=None): top, st = LEVEL[z]; dorm.row(f"{tag}{st}", (CX, y1), (CX, y0), IX - CX, z, top, st, bays(round((y1 - y0) / B)), rooms, number, links or {}, ends)
    west("wn", -Q, -IY, G, ["shut", "bare", "shut"], 121, (False, False)); west("ws", IY, Q, G, ["shut", trunks, post], 131, (False, False))
    passage = lambda n: None
    west("wn", -Q, -IY, U, [(nook, dict(wide=1.5, at=0.5 * B, leaf=None, high=2.2, number=False)), "stay", "shut"], 221, (False, False)); west("ws", IY, Q, U, ["shut", "bare", (passage, dict(wide=1.5, at=2.5 * B, leaf=None, high=2.2, number=False))], 231, (False, False))
    west("w", IY, -IY, V, ["shut", "shut", "pack", "shut", "shut", "army", "shut", "bare", "shut", "shut", "shut"], 321, (False, False))

    # ---- Walls at both ends of the arcade and of the gallery over it.
    for o, tag in ((-1, "n"), (1, "s")):
        for z, doors in ((G, []), (U, [door(1.5, None, wide=1.1)])): wall(f"end.{tag}{z}", (7.05, o * Q), (IX, o * Q), z, doors, thick=0.2)
        for z in (G, U): wall(f"hall.{tag}{z}", (0.0, o * Q), (7.05, o * Q), z, [dict(at=3.9, wide=1.4, high=2.05, leaf=None, round=True)] if z == G else [], thick=0.2)
        wall(f"hall.{tag}k", (-WX, o * Q), (0.0, o * Q), G, [], thick=0.2); wall(f"hall.{tag}ku", (-WX, o * Q), (0.0, o * Q), U, [], thick=0.2)

    # ---- The core. Stairs open to the east corridor; behind each lies a closet.
    for z in (G, U, V):
        k = LEVEL[z][1]
        for o in (-1, 1):
            a, c = sorted((o * 12.13, o * N)); wall(f"core{o}.e{k}", (-WX, a), (-WX, c), z, [door(2.6, "open" if o < 0 or z != V else "shut", swing=-1)]); wall(f"core{o}.w{k}", (WX, a), (WX, c), z, [])
            wall(f"core{o}.a{k}", (-WX, o * 12.13), (WX, o * 12.13), z); wall(f"core{o}.b{k}", (-WX, o * N), (WX, o * N), z)
            wall(f"core{o}.c{k}", (1.12, min(o * Q, o * 12.13)), (1.12, max(o * Q, o * 12.13)), z); lo, hi = sorted((o * Q, o * 12.13)); wall(f"core{o}.d{k}", (WX, lo), (WX, hi), z, [door(1.7, "shut")])
            if z == V: wall(f"core{o}.q{k}", (-WX, o * Q), (WX, o * Q), z)
    for z in (G, U, V): bath_room = room(f"bath{z}", -WX + 0.07, -N + 0.07, WX - 0.07, -12.2, z, (0, -1)); dorm.washroom(bath_room, 4, 4, 3, 2)
    music(room("music", -WX + 0.07, 12.2, WX - 0.07, N - 0.07, G, (0, -1)), dorm); lounge(room("lounge", -WX + 0.07, 12.2, WX - 0.07, N - 0.07, U, (0, -1)), dorm)

    # Ground floor: office, foyer, cloakroom between the corridor and the hall.
    F = 2.9; wall("foy.e", (-WX, -Q), (-WX, Q), G, [door(2.9, "open", swing=-1), dict(at=Q, wide=2.0, high=2.3, leaf=None), door(2 * Q - 2.6, "shut")]); wall("foy.w", (0.0, Q), (0.0, -Q), G, [dict(at=Q - 5.8, wide=1.1, high=2.0, leaf=None, round=True), dict(at=Q, wide=2.4, high=2.0, leaf=None, round=True), dict(at=Q + 5.8, wide=1.1, high=2.0, leaf=None, round=True)], thick=0.14)
    for o in (-1, 1): wall(f"foy{o}", (-WX, o * F), (0.0, o * F), G)
    office(room("office", -WX + 0.07, -Q + 0.1, -0.07, -F - 0.07, G, (0, -1)), dorm); cloak(room("cloak", -WX + 0.07, F + 0.07, -0.07, Q - 0.1, G, (0, -1)), dorm); foyer(b, dorm)

    # Upstairs: the balcony of the hall. Under the roof: a study, a passage, a sitting room.
    wall("bal", (-WX, -Q), (-WX, Q), U, [dict(at=2.9, wide=1.5, high=2.2, leaf=None), dict(at=2 * Q - 2.2, wide=1.5, high=2.2, leaf=None)])
    for i in range(5): splats(kit, f"balcony{i}", (0.02, -Q + 0.1 + i * (2 * Q - 0.2) / 5), (0.02, -Q + 0.1 + (i + 1) * (2 * Q - 0.2) / 5), U, 2)
    for x, tag in ((-WX, "e"), (WX, "w")): wall(f"top.{tag}", (x, -Q), (x, Q), V, [door(2.9, "open", swing=1 if x > 0 else -1), dict(at=Q, wide=1.6, high=2.2, leaf=None), door(2 * Q - 2.4, "open", swing=1 if x > 0 else -1)])
    for o in (-1, 1): wall(f"top.{o}", (-WX, o * 0.97), (WX, o * 0.97), V)
    study(room("study", -WX + 0.07, -Q + 0.1, WX - 0.07, -1.05, V, (0, -1)), dorm); sitting(room("sitting", -WX + 0.07, 1.05, WX - 0.07, Q - 0.1, V, (0, -1)), dorm)

    # ---- Lower floor: laundry, boilers, bicycles, a workshop, table tennis.
    look = dict(looks=_plain(b)); wall("l.w", (3.02, 1.9), (3.02, IY), L, [], thick=0.2, build="block", **look); wall("l.n", (-IX, 1.82), (3.1, 1.82), L, [], thick=0.2, build="block", **look)
    dorm.row("le", (-CX, 1.92), (-CX, IY), IX - CX, L, 0.75, 0, [0, 6.8, 10.3, 13.8, IY - 1.92], [boilers, bicycles, (passage, dict(wide=1.7, at=12.06, leaf=None, high=2.3, number=False)), shop], None, {})
    wall("l.e1", (-WX, 1.92), (-WX, 8.81), L, [door(1.7, None, wide=1.3), door(5.6, None, wide=1.3)], build="block", **look); wall("l.e2", (-WX, 12.13), (-WX, N), L, [door(2.6, None, wide=1.4)], build="block", **look)
    for y, tag in ((8.81, "a"), (12.13, "b"), (N, "c")): wall(f"l.{tag}", (-WX, y), (2.92, y), L, build="block", **look)
    wall("l.d", (1.12, 8.81), (1.12, 12.13), L, build="block", **look); laundry(room("laundry", -WX + 0.07, 1.92, 2.92, 8.74, L, (0, -1)), dorm); tennis(room("tennis", -WX + 0.07, 12.2, 2.92, N - 0.07, L, (0, -1)), dorm)

    # ---- Corridors.
    mid = (CX + WX) / 2; c = dorm.corridor
    c("ce1", (-mid, -N), (-mid, N), G, 4.0, 1, boards=((3.6, -1, 1), (21.6, -1, 4))); c("ce2", (-mid, -N), (-mid, N), U, 6.6, 2, boards=((3.4, -1, 2),)); c("ce3", (-mid, -N), (-mid, N), V, 9.3, 3, boards=((20.6, -1, 3), (6.0, -1, 5)))
    c("cw3", (mid, -N), (mid, N), V, 9.3, 3, boards=((14.6, 1, 6),)); c("cl", (-mid, 2.2), (-mid, N), L, 0.75, 0)
    for z in (G, U): top, st = LEVEL[z]; c(f"cn{st}", (mid, -N), (mid, -Q), z, top, st); c(f"cs{st}", (mid, Q), (mid, N), z, top, st)
    for z in (G, U, V): top, st = LEVEL[z]; [c(f"cx{st}{o}", (-mid - 0.9, o * (N + IY) / 2), (mid + 0.9, o * (N + IY) / 2), z, top, st) for o in (-1, 1)]
    c("cxl", (-mid, (N + IY) / 2), (2.8, (N + IY) / 2), L, 0.75, 0)
    for z in (G, U, V): top, st = LEVEL[z]; dorm.fire_door(f"fire.e{st}", (-CX + 0.07, -7.4), (-WX - 0.07, -7.4), z, top, st)
    dorm.fire_door("fire.w3", (WX + 0.07, 8.8), (CX - 0.07, 8.8), V, 9.3, 3); dorm.fire_door("fire.l", (-CX + 0.07, 5.5), (-WX - 0.07, 5.5), L, 0.75, 0)
    for x, y, z, along in ((-mid, -16.9, G, (0, 1)), (-mid, -5.2, G, (0, 1)), (-mid, 9.2, G, (0, 1)), (-mid, -8.6, U, (0, 1)), (-mid, 8.6, U, (0, 1)), (mid, 9.4, U, (0, 1)), (-mid, -8.6, V, (0, 1)), (-mid, 8.6, V, (0, 1)), (mid, 0, V, (0, 1)), (-mid, 16.9, L, (0, 1))): dorm.exit(x, y, LEVEL[z][0], along)
    for x, y, z in ((-WX - 0.08, -4.6, G), (-WX - 0.08, 7.6, U), (-WX - 0.08, 7.6, V), (WX + 0.08, 3.4, V)): m = b.on(-mid if x < 0 else mid, y, z); o = -1 if x < 0 else 1; m.box((x, y - 0.13, z + 0.85), (x + o * 0.03, y + 0.13, z + 1.5), "paint#d9d4c6@0.2"); m.lathe([(0.055, 0), (0.06, 0.03), (0.06, 0.36), (0.02, 0.42), (0.02, 0.47), (0, 0.47)], (x + o * 0.09, y, z + 0.92), RED, 10)
    fountain(b, (-WX - 0.07, -13.4), (-1, 0), G); fountain(b, (-WX - 0.07, -13.4), (-1, 0), V)
    great_hall(h, dorm)


class _plain:
    """Painted block walls of the lower floor."""
    def __init__(self, b): self.wall, self.dado, self.rail, self.trim, self.door, self.base, self.dado_top = BLOCK, "paint#7f8f8a@0.35", "paint#4c5a56@0.3", "paint#4c5a56@0.3", b.looks.door, None, 1.1


def fountain(b, at, face, z): m = b.on(at[0] + face[0] * 0.5, at[1], z); x = at[0]; o = face[0]; m.box((x, at[1] - 0.22, z + 0.72), (x + o * 0.3, at[1] + 0.22, z + 0.95), STEEL); m.box((x + o * 0.02, at[1] - 0.18, z + 0.95), (x + o * 0.27, at[1] + 0.18, z + 0.955), "paint#5f6568@0.1"); m.box((x, at[1] - 0.22, z + 0.95), (x + o * 0.05, at[1] + 0.22, z + 1.25), STEEL); pl.pipe(m, [(x + o * 0.06, at[1] + 0.12, z + 0.95), (x + o * 0.06, at[1] + 0.12, z + 1.02), (x + o * 0.12, at[1] + 0.12, z + 1.04)], 0.01, STEEL, 6, joints=False)


def wash(n): n.dorm.washroom(n, 3, 3, 2, 1)


def vestibule(n, dorm):
    """Inside the east door: a mat, a map of the hall, umbrellas."""
    m = n.on(n.w / 2, 2); a, c = n.P(n.w / 2 - 0.8, n.deep - 2.2), n.P(n.w / 2 + 0.8, n.deep - 0.3); m.box((min(a[0], c[0]), min(a[1], c[1]), n.z), (max(a[0], c[0]), max(a[1], c[1]), n.z + 0.012), "carpet#3a3634@0.5", "z-"); n.put("bench", 0.24, n.deep / 2, 1.6, 0.4, 0.45, (1, 0), low_table)
    for i, words in enumerate(("OFFICE  101", "SPANISH HALL", "LAUNDRY BELOW", "LAMPS OUT AT TEN")): x, y = n.T(n.w, 1.6); q, _, r = signs.frame(m, x, y, n.z + 1.75 - i * 0.2, n.way((-1, 0)), 1.1, 0.18, dorm.plate, dorm.plate, 0.015, 0.004); m.text(words, q(0, 0.05, 0.002), 0.08, PAPER, 0.001, right=r, fit=1.0)
    plant_pot(n.dorm.b, *n.P(n.w - 0.4, n.deep - 0.6), 1.3, 4); dorm.ceiling(n)
    coats(n.dorm.b, *n.T(0, 3.9), n.z, n.way((1, 0)), 3, 5)


def larder(n):
    """The hall kitchen, without a window: a counter along the end, a fridge, what the last ones cooked."""
    n.put("counter", n.w / 2, n.deep - 0.32, n.w - 0.9, 0.62, 0.92, (0, -1), kitchen(True, 0.5, -0.8)); n.put("fridge", n.w - 0.36, 2.9, 0.72, 0.68, 1.75, (-1, 0), fridge()); n.put("table", 0.42, 3.0, 1.6, 0.75, 0.74, (1, 0), low_table); m = n.on(1, 3)
    for i in range(3): x, y, z = n.P(0.4, 2.5 + i * 0.45, 0.74); m.lathe([(0.09, 0), (0.1, 0.02), (0.02, 0.01), (0, 0.01)], (x, y, z), ("paint#d8d4c6@0.15", "paint#7f9fa8@0.15")[i % 2], 12)
    x, y, z = n.P(0.3, 3.5, 0.74); carton(m, x, y, z, 0.3, 0.24, 0.2, 0.3); n.dorm.ceiling(n); n.poster(0, 1.7, (1, 0), 3)


def trunks(n):
    """Cases and boxes of those who went home, on racks, each with a paper label."""
    def rack(seed):
        def fill(m, w, d, h):
            q = -h / 2; [m.box((x - 0.02, y - 0.02, q), (x + 0.02, y + 0.02, h / 2), STEEL, "z-") for x in (-w / 2 + 0.02, 0, w / 2 - 0.02) for y in (-d / 2 + 0.02, d / 2 - 0.02)]; r = rnd(seed)
            for z in (0.12, 0.85, 1.55):
                m.box((-w / 2, -d / 2, q + z), (w / 2, d / 2, q + z + 0.03), WOOD); u = -w / 2 + 0.06
                while u < w / 2 - 0.45:
                    a, t = 0.4 + 0.25 * next(r), 0.3 + 0.28 * next(r)
                    if u + a > w / 2 - 0.05: break
                    if next(r) < 0.45: carton(m, u + a / 2, 0, q + z + 0.03, a - 0.04, 0.4, t, 0.05)
                    else: tone = CLOTHS[int(next(r) * 6)]; m.box((u, -0.2, q + z + 0.03), (u + a - 0.04, 0.2, q + z + 0.03 + t), tone, "z-"); [m.box((u + a * e - 0.02, -0.207, q + z + 0.03), (u + a * e + 0.02, 0.2, q + z + 0.037 + t), "canvas#3a2c22@0.4", "z-") for e in (0.22, 0.7)]; m.box((u + a * 0.38, -0.21, q + z + 0.03 + t * 0.5), (u + a * 0.58, -0.2, q + z + 0.03 + t * 0.75), PAPER, "y+")
                    u += a
        return fill
    n.put("rack1", n.w - 0.3, n.deep * 0.56, 3.6, 0.55, 2.1, (-1, 0), rack(5), build="steelDeck"); n.put("rack2", 0.3, n.deep * 0.68, 2.6, 0.55, 2.1, (1, 0), rack(11), build="steelDeck"); n.dorm.ceiling(n)
    m = n.on(1.6, 4.4); [carton(m, *n.P(1.3 + 0.55 * i, n.deep - 0.4), 0.5, 0.4, 0.36, 0.1 * i) for i in range(2)]


def post(n):
    """The mail room: pigeonholes with a few letters, parcels that nobody fetched."""
    def holes(m, w, d, h):
        q = -h / 2; m.box((-w / 2, 0, q), (w / 2, d / 2, h / 2), "planks#7a4f34@0.25", "z-"); nx, nz = 12, 7; r = rnd(9); e, f = w / nx, (h - 0.8) / nz; m.box((-w / 2, -d / 2, q), (w / 2, 0, q + 0.78), "planks#7a4f34@0.25", "z- y+")
        for i in range(nx + 1): m.box((-w / 2 + i * e - 0.008, -d / 2, q + 0.78), (-w / 2 + i * e + 0.008, 0, h / 2), "planks#8f6242@0.2", "y+ z-")
        for j in range(nz + 1): m.box((-w / 2, -d / 2, q + 0.78 + j * f - 0.008), (w / 2, 0, q + 0.786 + j * f), "planks#8f6242@0.2", "y+")
        for i in range(nx):
            for j in range(nz):
                if next(r) < 0.3: x, z = -w / 2 + (i + 0.5) * e, q + 0.79 + j * f; m.beam((x - 0.05, -d / 2 + 0.05, z + 0.01), (x + 0.04, -d / 2 + 0.05, z + 0.1), 0.18, 0.012, (PAPER, "paint#c9b48a@0.1", "paint#b9ccd0@0.1")[(i + j) % 3], up=(0, 0, 1))
    n.put("holes", n.w - 0.2, n.deep * 0.5, 3.2, 0.36, 2.0, (-1, 0), holes)
    def counter(m, w, d, h): m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2 - 0.04), "planks#7a4f34@0.25", "z-"); m.box((-w / 2 - 0.03, -d / 2 - 0.03, h / 2 - 0.04), (w / 2 + 0.03, d / 2 + 0.03, h / 2), MAROON); papers(m, -0.4, 0, h / 2, 5, 5); carton(m, 0.45, 0.05, h / 2, 0.42, 0.3, 0.26, 0.2); carton(m, 0.42, 0.05, h / 2 + 0.26, 0.3, 0.22, 0.14, -0.1)
    n.put("counter", 0.5, n.deep - 1.2, 1.9, 0.6, 1.0, (1, 0), counter); m = n.on(1.5, 4.6); [carton(m, *n.P(1.35 + 0.5 * (i % 3) + 0.1 * (i // 3), n.deep - 0.4, 0.32 * (i // 3)), 0.44, 0.36, 0.32, 0.12 * i, i % 2 == 0) for i in range(5)]; n.dorm.ceiling(n); n.poster(0, 2.2, (1, 0), 4)


def nook(n):
    """Beside the gallery door: two leather chairs, books, a lamp somebody left burning."""
    n.put("case", 0.2, n.deep * 0.45, 1.9, 0.32, 1.95, (1, 0), library(7)); n.put("chair1", n.w - 0.75, n.deep - 1.0, 0.68, 0.66, 0.64, (-0.8, -0.6), chair()); n.put("chair2", n.w - 0.75, n.deep - 2.9, 0.68, 0.66, 0.64, (-0.8, 0.6), chair("canvas#8a6a3a@0.4")); n.put("table", n.w - 0.45, n.deep - 1.95, 0.6, 0.6, 0.5, (-1, 0), low_table)
    m = n.on(n.w - 1, n.deep - 1.5); x, y, z = n.P(n.w - 0.45, n.deep - 1.95, 0.5); m.lathe([(0.08, 0), (0.05, 0.1), (0.015, 0.16), (0.015, 0.3), (0, 0.3)], (x, y, z), BRASS, 10); m.lathe([(0.17, 0.24), (0.1, 0.46), (0, 0.46)], (x, y, z), "canvas#e9cf9a@0.2!0.7", 14); n.light(n.w - 0.45, n.deep - 1.95, 1.1, 600, 6.5, "stay", "#ffc98a"); n.poster(n.w, 1.5, (-1, 0), 5)


def music(n, dorm):
    n.put("piano", 1.2, n.deep - 0.4, 1.5, 0.62, 1.2, (0, -1), piano); n.put("stool", 1.2, n.deep - 1.15, 0.7, 0.35, 0.48, (0, 1), low_table); m = n.on(2.5, 3)
    for i in range(6): x, y, z = n.P(3.0 + 0.62 * (i % 3), 2.2 + 1.1 * (i // 3)); seat(m, x, y, z, n.turn(0.25 * (i % 3 - 1)))
    for i in range(3): x, y, z = n.P(3.0 + 0.62 * i, 4.35); m.tube((x, y, z), (x, y, z + 1.05), 0.011, BLACK, 5); [m.tube((x + 0.2 * math.cos(a), y + 0.2 * math.sin(a), z), (x, y, z + 0.25), 0.009, BLACK, 4, caps=False) for a in (0.3, 2.4, 4.5)]; f = n.way((0, 1)); m.beam((x, y, z + 1.0), (x + f[0] * 0.08, y + f[1] * 0.08, z + 1.28), 0.42, 0.01, BLACK, up=(-f[0], -f[1], 0.3)); i == 1 and m.beam((x - f[0] * 0.01, y - f[1] * 0.01, z + 1.03), (x + f[0] * 0.06, y + f[1] * 0.06, z + 1.29), 0.32, 0.008, PAPER, up=(-f[0], -f[1], 0.3))
    n.put("shelf", n.w - 0.2, 1.4, 1.5, 0.34, 1.7, (-1, 0), library(12, 4)); dorm.ceiling(n); n.poster(n.w, 3.6, (-1, 0), 1); n.poster(0, 3.4, (1, 0), 4)


def lounge(n, dorm):
    """The floor's sitting room: a sofa, a dead screen, a board game broken off."""
    n.put("sofa", 0.5, 3.2, 2.1, 0.9, 0.46, (1, 0), sofa("canvas#6a3230@0.45", 3)); n.put("table", 1.75, 3.2, 1.1, 0.6, 0.42, (1, 0), low_table); n.put("case", n.w - 0.2, 4.4, 1.6, 0.34, 1.7, (-1, 0), library(20, 4))
    def screen(m, w, d, h): m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, -0.2), "planks#5f4030@0.3", "z-"); m.box((-0.62, 0.0, -0.1), (0.62, 0.05, 0.62), BLACK); m.box((-0.15, -0.02, -0.2), (0.15, 0.08, -0.1), BLACK); m.quad((-0.59, -0.003, -0.07), (0.59, -0.003, -0.07), (0.59, -0.003, 0.59), (-0.59, -0.003, 0.59), "paint#22282c@0.02", (0, -1, 0))
    n.put("screen", n.w - 0.3, 2.3, 1.5, 0.42, 1.0, (-1, 0), screen); m = n.on(1.75, 3.2); x, y, z = n.P(1.75, 3.2, 0.42); m.box((x - 0.2, y - 0.2, z), (x + 0.2, y + 0.2, z + 0.01), "paint#d9cfae@0.1", "z-"); [m.lathe([(0.012, 0), (0.008, 0.02), (0, 0.025)], (x - 0.15 + 0.075 * (i % 5), y - 0.13 + 0.11 * (i // 3), z + 0.01), (RED, WHITE, "paint#3e5d63@0.1")[i % 3], 6) for i in range(9)]
    dorm.ceiling(n); n.poster(0, 1.5, (1, 0), 0); plant_pot(dorm.b, *n.P(0.45, n.deep - 0.5), 1.4, 8)


def office(n, dorm):
    """The porter's room. Its window to the hall is an arch without glass."""
    from modern import desk as work, cabinet
    x, y = n.T(2.6, 1.7); work(n.kit, dorm.b, "office.desk", x, y, G, 1, (0, 1), 1.5, 0.7, 4); n.put("cab", 0.32, 0.7, 0.9, 0.46, 1.3, (1, 0), cabinet(2, 4)); m = n.on(1, 1.4)
    x, y = n.T(0.0, 1.9); f = n.way((1, 0)); q, nn, r = signs.frame(m, x, y, G + 1.1, f, 1.0, 0.8, "planks#5f4030@0.3", "planks#8a6a48@0.3", 0.03)
    for i in range(24): u, v = -0.42 + 0.105 * (i % 8) + 0.05, 0.62 - 0.22 * (i // 8); m.tube(q(u, v, 0), q(u, v, 0.03), 0.004, BRASS, 5); i % 5 and m.beam(q(u, v, 0.02), q(u, v - 0.1, 0.02), 0.03, 0.005, (STEEL, BRASS)[i % 2], up=nn)
    dorm.ceiling(n); n.poster(1.0, 0.0, (0, 1), 0, 0.5, 0.7)


def cloak(n, dorm):
    b = dorm.b
    for v in (0.9, 2.0): coats(b, *n.T(0.0, v), G, n.way((1, 0)), 4, int(v * 7))
    n.put("bench", 2.2, 0.28, 1.8, 0.4, 0.45, (0, 1), low_table); n.put("lost", n.w - 0.35, 1.3, 1.1, 0.55, 0.8, (-1, 0), lambda m, w, d, h: (m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2 - 0.12), CARD, "z- z+"), m.grid([[(-w / 2 + 0.02 + (w - 0.04) * i / 6, -d / 2 + 0.02 + (d - 0.04) * j / 4, h / 2 - 0.2 + 0.09 * ((i * 3 + j * 5) % 4) / 2) for i in range(7)] for j in range(5)], CLOTHS[1], (0, 0, 1)), m.text("LOST AND FOUND", (0, -d / 2 - 0.002, -0.1), 0.09, BLACK, 0.002, fit=0.95))); dorm.ceiling(n)


def foyer(b, dorm):
    """Between corridor and hall: brass post boxes on one side, the names of the floors on the other."""
    m = b.on(-1.5, 0, G); d = 2.83
    def boxes(q, w, dd, h):
        q.box((-w / 2, -dd / 2, -h / 2), (w / 2, dd / 2, h / 2), MAROON, "z-"); nx, nz = 12, 7
        for i in range(nx):
            for j in range(nz): x, z = -w / 2 + 0.06 + (i + 0.5) * (w - 0.12) / nx, -h / 2 + 0.62 + (j + 0.5) * (h - 0.72) / nz; a, c = (w - 0.12) / nx / 2 - 0.008, (h - 0.72) / nz / 2 - 0.008; q.box((x - a, -dd / 2 - 0.012, z - c), (x + a, -dd / 2, z + c), BRASS, "y+"); q.box((x - a * 0.5, -dd / 2 - 0.014, z + c * 0.1), (x + a * 0.5, -dd / 2 - 0.012, z + c * 0.6), "paint#40372a@0.2", "y+")
    put(dorm.kit, "postboxes", -1.46, d - 0.16, 2.2, 0.28, G, 1.75, 1, (0, -1), boxes, build="metalSheet"); put(dorm.kit, "foyer.bench", -1.46, -d + 0.24, 1.8, 0.42, G, 0.48, 1, (0, 1), low_table); q, _, r = signs.frame(m, -1.46, -d, G + 1.45, (0, 1), 1.9, 0.75, MAROON, "paint#efe6cf@0.1", 0.03)
    m.text("MESQUITE HALL", q(0, 0.5, 0.002), 0.13, "paint#501214@0.1", 0.002, right=r, fit=1.7); m.text("CLOSED 19 DEC TO 11 JAN", q(0, 0.3, 0.002), 0.075, BLACK, 0.001, right=r, fit=1.6); m.text("IF YOU STAY, SIGN THE BOOK", q(0, 0.14, 0.002), 0.075, BLACK, 0.001, right=r, fit=1.6); b.lamp(-1.46, 0, 4.0, 0.5, 0.5, "main", 900, 7)


def study(n, dorm):
    for k, v in enumerate((1.75, 4.1)): n.put(f"table{k}", n.w / 2 + 0.6, v, 3.2, 0.95, 0.74, (0, -1), low_table)
    m = n.on(n.w / 2, 3)
    for k, v in enumerate((1.75, 4.1)):
        for i in range(3):
            for o in (-1, 1):
                if (i + k + (o > 0)) % 4: x, y, z = n.P(n.w / 2 - 0.4 + i, v + o * 0.78); seat(m, x, y, z, n.turn(0 if o < 0 else PI), False)
        for i in (0, 1): x, y, z = n.P(n.w / 2 - 0.1 + 1.5 * i, v, 0.74); m.lathe([(0.08, 0), (0.02, 0.03), (0.02, 0.3), (0, 0.3)], (x, y, z), BRASS, 9); m.box((x - 0.07, y - 0.17, z + 0.28), (x + 0.07, y + 0.17, z + 0.36), "paint#2f5a44@0.1!0.25"); (k == 0 or i) and papers(m, x + 0.25, y + 0.2, z, i + k, 3)
    n.put("case", n.w - 0.2, n.deep / 2, 3.0, 0.34, 1.95, (-1, 0), library(31)); dorm.ceiling(n); n.light(n.w / 2 + 0.6, 4.1, 1.5, 500, 6, "room")


def sitting(n, dorm):
    n.put("sofa", 5.1, n.deep - 0.55, 2.1, 0.88, 0.46, (0, -1), sofa("canvas#59603f@0.45", 3)); n.put("sofa2", n.w - 0.5, 3.0, 1.6, 0.85, 0.46, (-1, 0), sofa("canvas#7a5a3a@0.45", 2)); n.put("table", 5.1, 3.6, 1.1, 0.65, 0.42, (0, -1), low_table); n.put("case", 0.2, 3.0, 2.2, 0.34, 1.7, (1, 0), library(44, 4)); dorm.ceiling(n); m = n.on(5.1, 3.6); x, y, z = n.P(5.1, 3.6, 0.42); papers(m, x, y, z, 3, 4); n.string([(0.6, n.deep - 0.03, 2.1), (3.2, n.deep - 0.03, 2.0), (n.w - 0.6, n.deep - 0.03, 2.15)], True); n.light(5.1, n.deep - 1.0, 1.8, 450, 6, "stay", "#ffc98a"); plant_pot(dorm.b, *n.P(n.w - 0.5, n.deep - 0.5), 1.5, 3)
    own = lambda name, *a: n.put(f"occ.{name}", *a, set_=SET); own("spears", 1.0, 0.35, 1.4, 0.45, 1.25, (0, 1), lambda q, w, d, h: spears(q, w, d, h, 7, 2.1)); own("chest", 3.6, 0.6, 1.0, 0.55, 0.55, (0, 1), lambda q, w, d, h: (q.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2 - 0.05), WOOD, "z-"), q.box((-w / 2 - 0.02, -d / 2 - 0.02, h / 2 - 0.08), (w / 2 + 0.02, d / 2 + 0.02, h / 2), WOOD), [q.box((x - 0.03, -d / 2 - 0.03, -h / 2), (x + 0.03, d / 2 + 0.03, h / 2 + 0.01), IRON, "z-") for x in (-0.3, 0.3)]))


# ---- Lower floor.

def laundry(n, dorm):
    """Two rows of white washers back to back, dryers along the wall, a folding table, a sock line."""
    m = n.on(n.w / 2, n.deep / 2); tone = "paint#ebeae4@0.2"
    for k, (v, f) in enumerate(((2.62, (0, -1)), (3.36, (0, 1)))): n.put(f"washers{k}", n.w / 2 + 0.45, v, 4.14, 0.7, 0.92, f, washers(6, tone, False, 3 + k), build="metalSheet")
    n.put("dryers", n.w / 2 - 0.05, n.deep - 0.4, 4.83, 0.76, 0.98, (0, -1), washers(7, tone, True, 5), build="metalSheet"); n.put("table", 0.4, 2.99, 1.3, 0.6, 0.86, (1, 0), low_table)
    for i in range(7): x, y, z = n.P(n.w / 2 - 0.05 - 2.07 + 0.69 * (i + 0.5) if i < 6 else 0.2, n.deep - 0.08, 1.3); i < 6 and m.tube((x, y, z), (x, y, n.top - 0.1), 0.055, "corrugated#b8bcbd@0.3", 8, caps=False)
    a, c = n.P(0.1, 2.99, 2.05), n.P(n.w - 0.1, 2.99, 2.05); m.beam(a, c, 0.006, 0.006, "paint#d8d2c0@0.2")
    for i in range(9): t = 0.1 + 0.09 * i; x, y, z = [p + (q - p) * t for p, q in zip(a, c)]; m.box((x - 0.01, y - 0.05, z - 0.3), (x + 0.01, y + 0.05, z), CLOTHS[(i * 5) % 6]); m.box((x - 0.01, y - 0.05, z - 0.36), (x + 0.01, y + 0.13, z - 0.27), CLOTHS[(i * 5) % 6])
    x, y = n.T(n.w / 2, 0.0); q, _, r = signs.frame(m, x, y, L + 1.35, n.way((0, 1)), 1.7, 0.7, "paint#7a2a30@0.2", "paint#efe6cf@0.1", 0.02); [m.text(t, q(0, 0.47 - 0.17 * i, 0.002), s_, BLACK, 0.001, right=r, fit=1.55) for i, (t, s_) in enumerate((("THIS MACHINE EATS SOCKS", 0.1), ("WASH 1.25   DRY 1.00", 0.08), ("COINS IN THE OFFICE", 0.07)))]
    for u, v in ((n.w / 2 - 1.2, 1.4), (n.w / 2 + 1.3, 1.4), (n.w / 2, 4.3)): x, y = n.T(u, v); dorm.b.lamp(x, y, 0.75, 0.3, 1.2, "main", 900, 7, light=u != n.w / 2 + 1.3)
    basket(m, *n.P(1.1 + 0.6, 4.6), 2); basket(m, *n.P(n.w - 0.45, 0.6), 4)


def basket(m, x, y, z, seed): m.lathe([(0.2, 0), (0.27, 0.32), (0.25, 0.32), (0.19, 0.04), (0, 0.04)], (x, y, z), "paint#8fa9b5@0.2", 12); m.lathe([(0.23, 0.24), (0.14, 0.34), (0.05, 0.38), (0, 0.36)], (x, y, z), CLOTHS[seed % 6], 9)


def boilers(n):
    """Two boilers, a tank, pipes under the ceiling. The Commons stand against the outer wall."""
    def boiler(m, w, d, h): m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), "paint#7c8c8c@0.35", "z-"); m.box((-w / 2 + 0.08, -d / 2 - 0.02, -h / 2 + 0.2), (w / 2 - 0.08, -d / 2, 0.1), "paint#5b6a6a@0.35", "y+"); [pl.gauge(m, (x, -d / 2 - 0.03, h / 2 - 0.3), (0, -1, 0), 0.08, x) for x in (-0.2, 0.2)]; m.box((-0.12, -d / 2 - 0.03, -0.35), (0.12, -d / 2 - 0.02, -0.15), BLACK, "y+")
    for i in range(2): n.put(f"boiler{i}", 1.4 + 1.6 * i, n.deep - 0.75, 1.1, 1.2, 1.6, (0, -1), boiler, build="metalSheet")
    n.put("tank", n.w - 0.9, n.deep - 0.9, 1.2, 1.2, 1.9, (0, -1), lambda m, w, d, h: m.lathe([(0.58, 0), (0.6, 0.08), (0.6, h - 0.2), (0.4, h - 0.04), (0, h)], (0, 0, -h / 2), pl.LAG, 18), build="metalSheet"); m = n.on(3, 3)
    for i in range(2): pl.pipe(m, [n.P(1.4 + 1.6 * i, n.deep - 0.4, 1.6), n.P(1.4 + 1.6 * i, n.deep - 0.4, 2.6 - 0.2 * i), n.P(n.w - 0.9, n.deep - 0.4, 2.6 - 0.2 * i), n.P(n.w - 0.9, n.deep - 0.4, 1.8)], 0.06, pl.LAG, 8)
    pl.pipe(m, [n.P(0.3, 1.2, 2.7), n.P(n.w - 0.3, 1.2, 2.7)], 0.09, pl.LAG, 9, 2.0, False); pl.valve(m, n.P(n.w - 0.9, n.deep - 1.8 + 0.1, 1.2), 0.04, n.way((0, -1)) + (0,)); n.dorm.ceiling(n); m.tube(n.P(0.4, n.deep - 0.5, 0), n.P(0.4, n.deep - 0.5, 1.2), 0.02, WOOD, 6); pl.bucket(m, *n.P(0.6, 2.4))


def bicycles(n):
    m = n.on(1.7, 3)
    for i, v in enumerate((2.3, 2.95, 3.6, 4.3)): bicycle(Turned(m, n.P(n.w - 1.0, v), n.turn(0)), 0, 0, ("paint#7a2a30@0.2", "paint#2f5a6a@0.2", "paint#3f5a3a@0.2", "paint#b08a3a@0.2")[i])
    n.dorm.ceiling(n); m.beam(n.P(n.w - 0.05, 1.9, 1.0), n.P(n.w - 0.05, 4.8, 1.0), 0.05, 0.05, STEEL); n.poster(0, 3.0, (1, 0), 5)


def shop(n):
    """The caretaker's workshop."""
    def bench(m, w, d, h):
        m.box((-w / 2, -d / 2, h / 2 - 0.07), (w / 2, d / 2, h / 2), pl.TOP); [m.box((x - 0.05, -d / 2 + 0.05, -h / 2), (x + 0.05, d / 2 - 0.05, h / 2 - 0.07), WOOD, "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1)]; m.box((-w / 2 + 0.1, -d / 2 + 0.1, -h / 2 + 0.2), (w / 2 - 0.1, d / 2, -h / 2 + 0.23), WOOD); m.box((0.5, -0.24, h / 2), (0.72, 0.0, h / 2 + 0.16), "paint#35506b@0.4", "z-"); m.tube((0.61, -0.36, h / 2 + 0.08), (0.61, -0.24, h / 2 + 0.08), 0.02, STEEL, 6); [m.lathe([(0.05, 0), (0.05, 0.12), (0, 0.12)], (-0.8 + 0.14 * i, 0.12, h / 2), (RED, "paint#c9a24a@0.2", STEEL)[i % 3], 8) for i in range(4)]
        m.box((-w / 2, d / 2 - 0.02, h / 2 + 0.25), (w / 2, d / 2, h / 2 + 1.0), "osb#b89a6a@0.3", "y+"); [m.beam((-w / 2 + 0.2 + 0.22 * i, d / 2 - 0.04, h / 2 + 0.85), (-w / 2 + 0.2 + 0.22 * i, d / 2 - 0.04, h / 2 + 0.6 - 0.05 * (i % 3)), 0.03 + 0.02 * (i % 2), 0.012, (STEEL, IRON, WOOD)[i % 3], up=(0, 1, 0)) for i in range(9)]
    n.put("bench", 0.4, n.deep / 2 + 0.3, 2.4, 0.66, 0.9, (1, 0), bench); m = n.on(2, 3); n.put("lock", n.w - 0.3, n.deep - 1.2, 1.2, 0.5, 1.9, (-1, 0), lambda q, w, d, h: (q.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), "paint#6b7a72@0.35", "z-"), [q.box((x - 0.27, -d / 2 - 0.01, -h / 2 + 0.05), (x + 0.27, -d / 2, h / 2 - 0.05), "paint#768679@0.35", "y+") for x in (-0.29, 0.29)]), build="metalSheet"); n.dorm.ceiling(n); [m.beam(n.P(n.w - 0.1, 2.0 + 0.2 * i, 0), n.P(n.w - 0.05, 2.0 + 0.2 * i, 2.2), 0.12, 0.03, pl.TOP) for i in range(4)]


def tennis(n, dorm):
    """Table tennis, and in the set `occupied` the army's kitchen stores."""
    def table(m, w, d, h): m.box((-w / 2, -d / 2, h / 2 - 0.03), (w / 2, d / 2, h / 2), "paint#2f5a4a@0.2"); [m.box((x - 0.03, y - 0.03, -h / 2), (x + 0.03, y + 0.03, h / 2 - 0.03), STEEL, "z- z+") for x in (-w / 2 + 0.3, w / 2 - 0.3) for y in (-d / 2 + 0.2, d / 2 - 0.2)]; m.box((-0.005, -d / 2 - 0.1, h / 2), (0.005, d / 2 + 0.1, h / 2 + 0.15), "canvas#d8d6cc@0.3"); m.box((-w / 2, -0.01, h / 2), (w / 2, 0.01, h / 2 + 0.002), WHITE, "z-"); [m.box((a, c, h / 2), (e, f, h / 2 + 0.002), WHITE, "z-") for a, c, e, f in ((-w / 2, -d / 2, w / 2, -d / 2 + 0.02), (-w / 2, d / 2 - 0.02, w / 2, d / 2))]; [pl.disc(m, (x, y, h / 2 + 0.02), (0, 0, 1), 0.08, RED, 12) or m.box((x - 0.1 - 0.08, y - 0.014, h / 2 + 0.005), (x - 0.07, y + 0.014, h / 2 + 0.025), WOOD) for x, y in ((-0.9, 0.3), (0.8, -0.4))]
    n.put("table", 2.6, 3.2, 2.74, 1.52, 0.76, (1, 0), table); dorm.ceiling(n); n.light(2.6, 3.2, 2.4, 800, 7, "main"); m = n.on(1, 1)
    for i in range(3): x, y, z = n.P(0.35, 3.4 + 0.6 * i); seat(m, x, y, z, n.turn(-PI / 2))
    own = lambda name, *a, **k: n.put(f"occ.{name}", *a, set_=SET, **k); own("sacks", n.w - 0.5, 1.0, 1.5, 0.7, 0.9, (-1, 0), lambda q, w, d, h: [q.grid([[(x + 0.24 * math.cos(a) * s, y + 0.2 * math.sin(a) * s, -h / 2 + z + e) for a in [PI * i / 5 for i in range(11)]] for e, s in ((0, 0.9), (0.15, 1.1), (0.36, 1.0), (0.44, 0.35))], BLANKET, (0, 0, 1)) for x, y, z in ((-0.45, 0, 0), (0.05, 0.05, 0), (0.5, 0, 0), (-0.2, 0, 0.42), (0.3, 0, 0.42))]); own("jars", 0.4, 0.9, 1.0, 0.5, 0.7, (1, 0), lambda q, w, d, h: [q.lathe([(0.08, 0), (0.17, 0.2), (0.15, 0.45), (0.07, 0.58), (0.09, 0.66), (0, 0.62)], (x, 0, -h / 2), "clayTile#a8583a@0.3", 12) for x in (-0.32, 0.03, 0.36)])


# ---- The hall.

def great_hall(h, dorm):
    kit, b = h.kit, h.inside; W = 7.0; bays5 = [-Q + B * (i + 0.5) for i in range(5)]
    beams(b, -WX + 0.07, W, [-7.6, -5.2, -2.6, 0, 2.6, 5.2, 7.6], 6.6, 3)
    for y in (-5.2, 0, 5.2): ring(b, 3.4, y, 4.15, 6.27, 0.95, 12)
    carpet_of_tiles(b, 0.85, -7.35, 6.15, 7.35, G)
    dado(b, (W, -Q + 0.1), (W, Q - 0.1), G, [(y + Q - 0.1 - 0.98, y + Q - 0.1 + 0.98) for y in bays5]); [dado(b, (W, y - 0.98), (W, y + 0.98), G, (), 4) for y in (bays5[1], bays5[3])]
    dado(b, (0.07, Q - 0.1), (0.07, -Q + 0.1), G, [(Q - 0.1 + a - w, Q - 0.1 + a + w) for a, w in ((-5.8, 0.75), (0, 1.4), (5.8, 0.75))])
    dado(b, (0.07, -Q + 0.1), (W, -Q + 0.1), G, [(2.93, 4.73)]); dado(b, (W, Q - 0.1), (0.07, Q - 0.1), G, [(2.2, 4.0)])
    for x, y, f, k in ((1.55, -Q + 0.1, (0, 1), 0), (5.95, -Q + 0.1, (0, 1), 1), (1.55, Q - 0.1, (0, -1), 2), (5.95, Q - 0.1, (0, -1), 1), (0.07, -3.0, (1, 0), 1), (0.07, 3.0, (1, 0), 0)): niche(b, x, y, G + 0.74, f, k, 0.9, 1.75)
    kit.light((5.7, -Q + 0.7, G + 1.8), FIRE, 260, 4, "main"); kit.light((5.7, Q - 0.7, G + 1.8), FIRE, 260, 4, "main")
    use = lambda name, *a, **k: put(kit, f"hall.{name}", *a, **k)
    use("table", 3.4, -2.75, 3.4, 1.05, G, 0.78, 1, (1, 0), refectory)
    for i, (x, y, f) in enumerate(((2.3, -3.8, (1, 0)), (2.3, -2.6, (1, 0.1)), (4.55, -3.4, (-1, 0)), (4.6, -1.9, (-1, 0.25)))): l = math.hypot(*f); use(f"chair{i}", x, y, 0.66, 0.64, G, 0.64, 1, (f[0] / l, f[1] / l), chair(("canvas#7a2a30@0.4", "canvas#8a6a3a@0.4")[i % 2]))
    use("sofa", 1.0, 5.0, 2.2, 0.92, G, 0.46, 1, (1, 0), sofa("canvas#5a2f28@0.45", 3)); use("sofa2", 5.95, 5.25, 2.2, 0.92, G, 0.46, 1, (-1, 0), sofa("canvas#5a2f28@0.45", 3)); use("low", 3.4, 5.1, 1.3, 0.8, G, 0.44, 1, (1, 0), low_table)
    m = b.on(3.4, 5.1, G); papers(m, 3.35, 5.4, G + 0.44, 6, 3); m.lathe([(0.12, 0), (0.15, 0.06), (0.13, 0.06), (0.02, 0.02), (0, 0.02)], (3.45, 4.8, G + 0.44), "clayTile#2f5a8a@0.2", 14)
    use("tree", 1.15, -6.9, 0.62, 0.62, G, 0.9, 1, (0, 1), cedar); kit.light((1.7, -6.3, G + 1.9), WARM, 380, 5, "main"); use("piano", 5.75, -7.75, 1.5, 0.64, G, 1.2, 1, (0, 1), piano)
    m = b.on(1.15, -6.2, G)
    for i in range(4): x, y = 0.75 + 0.35 * i, -6.15 + 0.12 * (i % 2); w, t = 0.12 + 0.03 * (i % 3), 0.14 + 0.05 * (i % 2); m.box((x - w, y - 0.1, G), (x + w, y + 0.1, G + t), ("paint#8a2f25@0.1", "paint#2f5a6a@0.1", "paint#c9a24a@0.1", "paint#3f5a3a@0.1")[i], "z-"); m.box((x - 0.015, y - 0.102, G), (x + 0.015, y + 0.102, G + t + 0.004), PAPER, "z-")
    for i, x in enumerate((1.9, 5.1)): plant_pot(b, x, Q - 0.55, G, 1.5, 5 + i, "clayTile#a8583a@0.3")
    # The balcony over it.
    put(kit, "bal.case", -WX + 0.25, 0, 2.6, 0.34, U, 1.9, 2, (1, 0), library(52)); [put(kit, f"bal.chair{i}", -0.95, y, 0.66, 0.64, U, 0.64, 2, (1, 0), chair(t)) for i, (y, t) in enumerate(((-1.0, "canvas#7a2a30@0.4"), (1.0, "canvas#8a6a3a@0.4")))]; put(kit, "bal.table", -0.95, 0, 0.6, 0.6, U, 0.5, 2, (1, 0), low_table); m = b.on(-1, 0, U); books(m, -1.1, -0.85, U + 0.5, 0.05, 5)
    for y in (-6.4, 6.4): b.lamp(-1.5, y, 6.6, 0.4, 0.4, "main", 500, 6)
    # The army holds council here.
    own = lambda name, *a, **k: put(kit, f"occ.hall.{name}", *a, set_=SET, **k)
    for i, y in enumerate((-5.6, 0.0, 5.6)): hang(kit, f"occ.bal.{i}", (0.16, y, U + 0.85), 1.5, 2.0, -PI / 2, f"balcony{min(4, max(0, int((y + Q) / (2 * Q) * 5)))}", 2, seed=i)
    def plan(q, w, d, hh): q.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2 - 0.008), "canvas#c9b48a@0.4", "z-"); [q.beam((-0.9 + 0.35 * i, -0.3 + 0.1 * (i % 3), hh / 2), (-0.6 + 0.35 * i, 0.25 - 0.12 * (i % 2), hh / 2), 0.012, 0.002, "paint#5a3a26@0.2", caps=False) for i in range(6)]; [q.lathe([(0.03, 0), (0.02, 0.03), (0.012, 0.08), (0, 0.1)], (-0.8 + 0.27 * i, 0.28 * math.sin(i * 1.7), hh / 2), (RED, BRASS)[i % 2], 7) for i in range(7)]
    own("plan", 3.4, -2.75, 2.2, 0.8, G + 0.78, 0.03, 1, (1, 0), plan, kind="rail", supports="hall.table")
    own("shields", 0.45, 6.6 + 0.6, 1.4, 0.4, G, 1.0, 1, (1, 0), lambda q, w, d, hh: [shield(q, (-0.45 + 0.42 * i, -0.02 - 0.05 * i, -0.08), (0, -1, 0.3), 0.4, (CLOAK, "paint#6f1a24@0.35", "canvas#8d7a55@0.5")[i]) for i in range(3)]); own("spears", 6.55, -5.9 + 0.65, 1.2, 0.45, G, 1.25, 1, (-1, 0), lambda q, w, d, hh: spears(q, w, d, hh, 8, 2.3))
    def brazier(q, w, d, hh): q.lathe([(0.1, 0.42), (0.34, 0.6), (0.4, 0.78), (0.36, 0.78), (0.28, 0.64), (0, 0.6)], (0, 0, -hh / 2), IRON, 14); [q.tube((0.3 * math.cos(a), 0.3 * math.sin(a), -hh / 2), (0.16 * math.cos(a), 0.16 * math.sin(a), -hh / 2 + 0.55), 0.018, IRON, 6) for a in (0.5, 2.6, 4.7)]; embers(q, 0.5, 0.5, -hh / 2 + 0.7, 7, 26)
    own("fire", 3.4, 2.2, 0.8, 0.8, G, 0.8, 1, (0, 1), brazier); kit.light((3.4, 2.2, G + 1.5), FIRE, 2200, 11, SET)


# ---- Outside.

def outside(h, dorm, site, arcade, fronts):
    kit, b, s = h.kit, h.inside, h.street; PAVE, KERB, SIDE = "concreteWorn#b9ae98@0.45", "ashlar#d8cfbb@0.4", "ledgestone#c9c0ae@0.45"
    # The gallery: columns, a lintel, iron rails, and the band of tile below it.
    for i in range(6):
        y = max(-Q + 0.2, min(Q - 0.2, -Q + B * i)); p = kit.panel(f"gal.c{i}", "column", "limestone", (10.28, y, (U + 6.6) / 2), 0, 0, (0.34, 6.6 - U, 0.34), 2); m = p.mesh((0, 0, 0)); m.lathe([(0.2, 0.12), (0.17, 0.18), (0.165, 0.9), (0.14, 1.95), (0.165, 1.98), (0.14, 2.02), (0.15, 2.06), (0.2, 2.18)], (10.28, y, U), LIME, 16); m.box((10.08, y - 0.2, U), (10.48, y + 0.2, U + 0.12), LIME, "z-"); m.box((10.06, y - 0.22, U + 2.18), (10.5, y + 0.22, 6.6), LIME, "z+")
    for i in range(5):
        a, c = -Q + B * i, -Q + B * (i + 1); p = kit.panel(f"gal.l{i}", "wall", "limestone", (10.3, (a + c) / 2, 6.725), PI / 2, 0, (B, 0.25, 0.4), 2, supports=f"gal.c{i},gal.c{i + 1}"); q = kit.panel(f"gal.t{i}", "rail", "woodPost", (10.3, (a + c) / 2, 6.62), 0, 0, (0.42, 0.05, B), 2, supports=f"gal.l{i}"); q.mesh((0, 0, 0)).box((10.08, a, 6.595), (10.53, c, 6.85), "planks#6a4a34@0.35"); b.rail(f"gal.r{i}", (10.28, a + 0.2), (10.28, c - 0.2), U, 2, 1.0, {"top": IRON, "bars": IRON, "steel": True}, supports=f"arc.1.{4 - i}")
        tile_roof(kit, f"skirt{i}", [[(11.35, a, U - 0.2), (11.35, c, U - 0.2), (10.42, c, U + 0.16), (10.42, a, U + 0.16)]], 1, U - 0.2, "clayTile#b8694a@0.35", step=(4, 3), supports=f"arc.1.{4 - i}")
        x = 8.7; y = (a + c) / 2; m = under(b, x, y, 4.0)
        if i % 2 == 0: lantern(m, x, y, G + 2.35, 4.0); kit.light((x, y, G + 2.2), WARM, 520, 7, "walk")
        else: lantern(under(b, x, y, 6.6), x, y, U + 1.9, 6.6); kit.light((x, y, U + 1.75), WARM, 320, 6, "walk")
    for i, y in enumerate((-7.0, 0.0 - 3.5, 3.5, 7.0)): put(kit, f"arc.bench{i}", 7.65, y, 1.7, 0.45, G, 0.46, 1, (1, 0), low_table) if i in (1, 2) else None
    for y in (-8.1, 8.1): plant_pot(b, 7.75, y, G, 1.5, int(y + 9), "clayTile#a8583a@0.3")
    bags(b.on(9.6, 0, G), [(9.75, -Q + B * i + (0.3 if i == 0 else -0.3 if i == 5 else 0), G) for i in range(6)]); [bags(b.on(9.6, y, U), [(9.85, y, U)]) for y in (-5.2, -1.7, 1.7, 5.2)]; [put(kit, f"gal.chair{i}", 7.8, y, 0.66, 0.64, U, 0.64, 2, (1, 0), chair("canvas#8a6a3a@0.4")) for i, y in enumerate((-3.6, -2.4, 3.2))]
    # The name over the middle arch.
    p = arcade.panels[1, 2]; m = kit.panel("name", "rail", "metalSheet", (10.56, 0, G + 2.96), PI / 2, 0, (3.3, 0.3, 0.06), 1, supports=p.name).mesh((0, 0, 0)); m.text("MESQUITE HALL", (10.53, 0, G + 2.83), 0.24, "paint#3a2f28@0.2", 0.03, right=(0, 1, 0), fit=3.2)

    # The terrace and the ways up to it.
    T = G - 0.015; s.pad(X, -Q - 0.2, X + 3.0, Q + 0.2, T, 0.75, TERRA, SIDE, cut=3.6); s.steps((12.4, Q + 1.75, 0.38), (12.4, Q + 0.2, T), 1.8, 4, KERB, SIDE)
    site.apron("walk.w", (X + 3.0, 1.9), (X + 3.0, -0.7), 2.4, PAVE, SIDE, level=lambda q: T, step=1.3)
    s.wall([(X + 3.14, -0.9), (X + 3.14, -Q - 0.3)], 0.5, [T + 0.45, 2.35], 0.28, SIDE, KERB); s.wall([(X + 3.14, -Q - 0.3), (X + 0.1, -Q - 0.3)], 0.5, 2.35, 0.28, SIDE, KERB)
    for y in (-6.0, 5.6): s.bench(X + 2.3, y, T, PI / 2)
    for y in (-Q + 0.4, 2.6): s.pot(X + 2.4, y, T)
    # The outside stair to the brown door.
    x, w = 11.3, 1.4; z0 = -0.22; zm = (z0 + U) / 2; top = b.tiled("ost.top", [(X + 0.02, 9.6, 12.05, 11.75)], U, 0.2, "slab", 1, TERRA, TRIM, step=9); f = kit.panels[-1]; f.props["supports"] = "ost.p0,ost.p1"; b.tiled("ost.mid", [(X + 0.02, 14.75, 12.05, 15.85)], zm, zm + 0.5, "slab", 0, TERRA, None, step=9); q = kit.panels[-1]
    for i, y in enumerate((9.75, 11.6)): s.block(X + 0.02, y - 0.15, 12.05, y + 0.15, -0.5, U - 0.2, LIME, name=f"ost.p{i}", kind="wall", build="limestone")
    b.stairs("ost.a", (x, 18.85, z0), (x, 15.85, zm), w, 0, TERRA, LIME, LIME, build="slab"); b.stairs("ost.b", (x, 14.75, zm), (x, 11.75, U), w, 1, TERRA, LIME, LIME, build="slab", supports=q.name)
    for (ya, za), (yb, zb) in (((18.95, z0), (15.85, zm)), ((15.85, zm), (14.75, zm)), ((14.75, zm), (11.75, U))): s.sloped_wall((12.12, ya), (12.12, yb), -0.6, za + 0.95, zb + 0.95, 0.24, LIME, "clayTile#b8694a@0.35")
    for a, c in (((12.02, 11.7), (12.02, 9.65)), ((12.02, 9.65), (X + 0.05, 9.65))): b.rail(f"ost.r{a[1]}{c[0]}", a, c, U, 1, 1.0, {"top": IRON, "bars": IRON, "steel": True}, supports=f.name)
    s.pad(10.6, 18.8, 12.9, 20.3, -0.24, 0.5, PAVE, SIDE); lantern_on(kit, b, (X, 11.4), U + 2.2, (1, 0), "ws.2.2")

    # East door, lower east door, south and north doors.
    y = -Y + 0.4 + B * 4.5; s.pad(-X - 1.5, y - 0.85, -X, y + 0.85, T, 1.9, PAVE, SIDE); g = site.natural(-X - 0.75, y - 3.3) + 0.05; k = round((T - g) / 0.17); s.steps((-X - 0.75, y - 0.85 - 0.29 * (k - 1), g), (-X - 0.75, y - 0.85, T), 1.4, k, PAVE, SIDE); s.pipe_rail((-X - 1.46, y + 0.8, T), (-X - 1.46, y - 0.85, T), picket=True); s.pipe_rail((-X - 1.46, y - 0.85, T), (-X - 1.46, y - 0.85 - 0.29 * (k - 1), g), picket=True); s.pipe_rail((-X - 0.05, y + 0.8, T), (-X - 1.46, y + 0.8, T), picket=True); lantern_on(kit, b, (-X, y + 1.0), G + 2.0, (-1, 0), "e.1.4")
    y = -Y + 0.4 + B * 9.5; T2 = L - 0.015; s.pad(-X, y - 0.58, -X + 0.4, y + 0.58, L - 0.003, 0.5, KERB); s.pad(-X - 1.4, y - 1.0, -X, y + 1.0, T2, 0.9, PAVE, SIDE); g = site.natural(-X - 2.0, y) + 0.05; k = max(1, math.ceil((T2 - g) / 0.17)); s.steps((-X - 1.4 - 0.3 * (k - 1), y, g), (-X - 1.4, y, T2), 1.8, k, PAVE, SIDE) if k > 1 else None; lantern_on(kit, b, (-X, y + 1.0), L + 2.0, (-1, 0), "e.0.9")
    x = -3.9; s.pad(x - 0.58, Y - 0.4, x + 0.58, Y, L - 0.003, 0.5, KERB); s.pad(x - 1.0, Y, x + 1.0, Y + 1.4, T2, 1.3, PAVE, SIDE); g = site.natural(x, Y + 2.4) + 0.05; k = max(2, math.ceil((T2 - g) / 0.17)); s.steps((x, Y + 1.4 + 0.3 * (k - 1), g), (x, Y + 1.4, T2), 1.8, k, PAVE, SIDE); lantern_on(kit, b, (x + 1.0, Y), L + 2.0, (0, 1), "s.0.1")
    s.pad(x - 1.0, -Y - 1.4, x + 1.0, -Y, T, 0.9, PAVE, SIDE); site.apron("walk.n", (x + 1.0, -Y - 1.4), (x - 1.0, -Y - 1.4), 2.4, PAVE, SIDE, level=lambda q: T, step=2); lantern_on(kit, b, (x + 1.0, -Y), G + 2.0, (0, -1), "n.1.4")
    for y in (-13.0, 4.0): s.lamp(15.0, y, site.natural(15.0, y) + 0.05)
    # Occupation.
    sandbags(s, X + 2.6, 4.2, T, PI / 2, 2.6, 4); sandbags(s, X + 2.6, -3.4, T, PI / 2, 2.6, 4)
    for y in (-Q + 1.2, Q - 0.9): standard(kit, s, (X + 1.2, y, T), 3.6, SET, ground=True)
    for i, y in enumerate((-Q + B, Q - B)): hang(kit, f"occ.gal.{i}", (10.52, y, U + 1.0), 1.5, 2.7, -PI / 2, f"gal.r{1 if y < 0 else 3}", 2, seed=4 + i)
    def fire(q, w, d, hh): q.lathe([(0.16, 0), (0.2, 0.05), (0.08, 0.12), (0.08, 0.5), (0.36, 0.72), (0.42, 0.9), (0.38, 0.9), (0, 0.74)], (0, 0, -hh / 2), IRON, 14); embers(q, 0.6, 0.6, -hh / 2 + 0.82, 5, 34)
    put(kit, "occ.fire", X + 1.6, 2.7, 0.8, 0.8, T, 0.92, 0, (0, 1), fire, set_=SET, build="metalSheet", outside=True); kit.light((X + 1.6, 2.7, T + 1.7), FIRE, 3600, 14, SET); kit.light((X + 1.4, -Q + 2.0, T + 2.4), FIRE, 900, 8, SET)
    places(kit)


def lantern(m, x, y, z, top):
    """An iron lantern on a chain."""
    m.box((x - 0.1, y - 0.1, z), (x + 0.1, y + 0.1, z + 0.3), "glass#d8c79a"); m.box((x - 0.05, y - 0.05, z + 0.03), (x + 0.05, y + 0.05, z + 0.2), FLAME); [m.box((x + a * 0.105 - 0.01, y + c * 0.105 - 0.01, z), (x + a * 0.105 + 0.01, y + c * 0.105 + 0.01, z + 0.3), IRON) for a in (-1, 1) for c in (-1, 1)]; m.lathe([(0.17, 0.3), (0.03, 0.42), (0, 0.42)], (x, y, z), IRON, 4); m.box((x - 0.12, y - 0.12, z - 0.02), (x + 0.12, y + 0.12, z), IRON); m.tube((x, y, z + 0.4), (x, y, top), 0.008, IRON, 5, caps=False)


def lantern_on(kit, b, at, z, face, carrier):
    """The same lantern on an arm beside a door."""
    p = kit.panel(f"lantern.{carrier}", "rail", "metalSheet", (at[0] + face[0] * 0.2, at[1] + face[1] * 0.2, z), 0, 0, (0.3, 0.6, 0.3), int(carrier.split(".")[1]), supports=carrier); m = p.mesh((0, 0, 0)); x, y = at[0] + face[0] * 0.24, at[1] + face[1] * 0.24; lantern(m, x, y, z - 0.2, z + 0.28); m.beam((*at, z + 0.28), (x, y, z + 0.28), 0.025, 0.025, IRON); m.beam((*at, z), (x, y, z + 0.28), 0.018, 0.018, IRON); kit.light((x, y, z - 0.25), WARM, 420, 7, "walk")


def places(kit):
    o = kit.place; a, g, u, t, d, e = "Mesquite Hall: ways in", "Mesquite Hall: first floor", "Mesquite Hall: second floor", "Mesquite Hall: third floor", "Mesquite Hall: lower floor", "Occupation: set `occupied`"
    for n, p, w in (("Brown door", (11.2, 10.5, U), "head of the outside stair, second floor"), ("North door", (-3.9, -20.4, G), "level with the slope"), ("East door", (-11.2, -3.5, G), "steps"), ("Lower door, east", (-11.2, 14.0, L), "to the laundry"), ("Lower door, south", (-3.9, 20.3, L), "steps")): o(a, n, p, w)
    o("Outside, under cover", "Arcade", (8.7, 0, G), "five arches, three double doors to the hall"); o("Outside, under cover", "Gallery", (8.7, 0, U), "over the arches, open to the west")
    for n, p, w in (("Spanish hall", (3.4, 0.6, G), "7 by 17.4 m, 5.5 m high"), ("Foyer", (-1.5, 0, G), "post boxes"), ("Office", (-1.5, -5.8, G), "keys"), ("Music room", (-0.4, 14.8, G), ""), ("Mail room", (7.4, 10.5, G), "one way in"), ("Room 102", (-7.4, -14.0, G), "somebody lives here"), ("Room 106", (-7.4, 0.0, G), "quarters in the set"), ("Hall kitchen", (-7.4, 6.6, G), "no window: the Commons stand against the wall")): o(g, n, p, w)
    for n, p, w in (("Balcony", (-1.6, 4.0, U), "over the hall"), ("Reading nook", (7.0, -10.4, U), "gallery to north-west corridor"), ("Sitting room", (0.2, 14.8, U), ""), ("Rooms 203 and 204", (-7.4, -8.7, U), "a door between them")): o(u, n, p, w)
    for n, p, w in (("Study", (-0.6, -4.6, V), "two doors"), ("Top sitting room", (0.0, 4.0, V), "two doors"), ("Middle passage", (0, 0, V), "joins both corridors")): o(t, n, p, w)
    for n, p, w in (("Laundry", (0, 3.2, L), "two rows of washers"), ("Boilers", (-7.4, 4.0, L), ""), ("Bicycle store", (-7.6, 10.2, L), ""), ("Table tennis", (0.2, 13.0, L), "stores in the set"), ("Workshop", (-7.4, 17.2, L), "")): o(d, n, p, w)
    for n, p, w in (("Council", (3.4, -2.75, G), "plan on the long table, banners on the balcony"), ("Hall fire", (3.4, 2.2, G), "brazier"), ("Terrace post", (12.0, 2.7, G - 0.04), "sandbags, fire, two standards")): o(e, n, p, w)
