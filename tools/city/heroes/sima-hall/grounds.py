"""Step four, the rest: what stands on the terrace, at the gates and behind the house, and the lamps outside and on the stairs."""
import math

from plan import *
from lab import Frame
from props import WARM, bucket, bulbs, cart, gangbox, lengths, sawhorses, scraps, wrapped
from shell import NORTH_CORE, SOUTH_CORE
from yard import level, pad, solid, stack

WHITE = "paint#d9dbd8@0.15"


def foot(x, y, w, d, turn):
    F = Frame(x, y, turn); q = [level(*F(u * w / 2, v * d / 2)) for u in (-1, 0, 1) for v in (-1, 1)]; return min(q), max(q)


def big(name, x, y, turn, size, set_=None, **more):
    """Like solid, but level on ground that is not: it stands on its highest corner and goes down to the lowest."""
    w, d, h = size; lo, hi = foot(x, y, w, d, turn); p, m = solid(name, (x, y), (w, d, h + hi - lo), turn=turn, z=lo, set_=set_, **more); return p, m, hi - lo


def office():
    """A steel box for tools, two toilets: every site has them at the back."""
    p, m, g = big("container", -20.4, -27.3, 0.02, (6.06, 2.44, 2.6), health=900); C = "paint#7a3b2c@0.3"; m.box((-3.03, -1.22, g + 0.1), (3.03, 1.22, g + 2.6), C, "z-")
    for u in (-2.8, 2.8): m.box((u - 0.2, -1.1, 0), (u + 0.2, 1.1, g + 0.1), LUMBER, "z-")
    for s in (-1, 1):
        for i in range(14): u = -2.8 + 0.4 * i; m.upright([(u, g + 0.25), (u + 0.16, g + 0.25), (u + 0.16, g + 2.45), (u, g + 2.45)], 1.224 * s, "paint#5f2d22@0.35", s)
    for v in (-0.6, -0.15, 0.15, 0.6): m.beam((3.06, v, g + 0.2), (3.06, v, g + 2.5), 0.035, 0.035, GALV, up=(0, 1, 0))
    for i, (x, y, c) in enumerate(((-26.2, -27.4, "paint#3b7a86@0.2"), (-27.6, -27.3, "paint#3b7a86@0.25"))):
        p, m, g = big(f"toilet{i}", x, y, 0.03 * i, (1.1, 1.1, 2.2)); m.box((-0.55, -0.55, 0), (0.55, 0.55, g + 2.05), c, "z- z+"); m.box((-0.58, -0.58, g + 2.05), (0.58, 0.58, g + 2.2), WHITE); m.upright([(-0.36, g + 0.15), (0.36, g + 0.15), (0.36, g + 1.95), (-0.36, g + 1.95)], 0.556, WHITE); m.upright([(0.24, g + 1.0), (0.3, g + 1.0), (0.3, g + 1.12), (0.24, g + 1.12)], 0.56, DARK)


def board():
    """The board by the street gate, over the fence."""
    x, y, t = 12.6, 33.7, -0.31; F = Frame(x, y, t); z = level(x, y); p = KIT.panel("siteboard", "rail", "woodDoor", (x, y, z + 3.1), t, 0, (3.8, 1.9, 0.08), 1, supports=pad(x, y).name, need=0.1, health=150); m = p.mesh((x, y, z))
    m.box((-1.9, -0.03, 2.15), (1.9, 0.03, 4.05), WHITE); m.upright([(-1.9, 3.45), (1.9, 3.45), (1.9, 4.05), (-1.9, 4.05)], 0.034, "paint#5b1a22@0.1")
    for u in (-1.6, 1.6): m.box((u - 0.06, -0.12, -0.4), (u + 0.06, -0.03, 4.05), LUMBER, "z-")
    write = lambda words, h, at, ink: m.text(words, (0, 0.036, at), h, ink, 0.002, right=(-1, 0, 0), fit=3.5)
    write("SIMA HALL", 0.36, 3.57, WHITE); write("TEXAS SLATE UNIVERSITY", 0.17, 3.12, DARK); write("OPENS 2027", 0.22, 2.7, DARK)


def mast(name, x, y, turn, circuit="site", candela=2600):
    """A light tower on a trailer: two lamps five metres up."""
    p, m = solid(name, (x, y), (1.5, 1.0, 1.1), turn=turn, health=350); F = Frame(x, y, turn); z = level(x, y); m.box((-0.7, -0.45, 0.35), (0.7, 0.45, 1.1), YELLOW, "z-"); m.tube((0, 0, 1.1), (0, 0, 5.0), 0.045, GALV, 6, caps=False); m.beam((-0.55, 0, 5.0), (0.55, 0, 5.0), 0.05, 0.05, GALV)
    for s in (-1, 1): m.tube((0, s * 0.44, 0.26), (0, s * 0.54, 0.26), 0.26, DARK, 8); m.box((s * 0.4 - 0.2, 0.02, 4.84), (s * 0.4 + 0.2, 0.12, 5.18), DARK, "y+"); m.quad((s * 0.4 - 0.18, 0.122, 4.86), (s * 0.4 + 0.18, 0.122, 4.86), (s * 0.4 + 0.18, 0.122, 5.16), (s * 0.4 - 0.18, 0.122, 5.16), "paint#fff2d2@0!0.9", (0, 1, 0))
    KIT.light((*F(0, 0.5), z + 4.95), "#fff0d0", candela, 24, circuit)


def drums():
    """Orange drums at the gates and concrete barriers where a truck could go wrong."""
    for i, (x, y) in enumerate(((21.4, 33.0), (32.0, 22.7), (0.9, 28.0), (-11.6, -29.0), (28.0, -29.2))):
        p, m = solid(f"drum{i}", (x, y), (0.5, 0.5, 1.0), health=60)
        for a, b, c in ((0, 0.35, ORANGE), (0.35, 0.5, WHITE), (0.5, 0.7, ORANGE), (0.7, 0.85, WHITE), (0.85, 1.0, ORANGE)): m.tube((0, 0, a), (0, 0, b), 0.27 - 0.07 * a, c, 6, 0.27 - 0.07 * b, caps=b == 1.0)
    for i, (x, y, t) in enumerate(((13.0, 27.6, 0.25), (26.4, 22.6, 0.3), (-12.8, -24.0, 0.4), (35.3, -1.6, 1.57))):
        p, m, g = big(f"barrier{i}", x, y, t, (3.0, 0.6, 0.85), build="concrete", health=1500); q = [(-0.3, 0), (-0.3, g + 0.1), (-0.12, g + 0.35), (-0.08, g + 0.85), (0.08, g + 0.85), (0.12, g + 0.35), (0.3, g + 0.1), (0.3, 0)]
        for (a, b), (c, d) in zip(q, q[1:]): m.quad((-1.5, a, b), (1.5, a, b), (1.5, c, d), (-1.5, c, d), CONC, (0, a + c, 0.05))
        for u in (-1.5, 1.5): m.face([(u, a, b) for a, b in q], CONC, (u, 0, 0))


def tracks():
    """Where the loader drives: two darker strips from the gate to the wall."""
    way = [(19.0, 35.0), (17.0, 32.4), (16.2, 28.8), (18.5, 26.6), (24, 25.2), (30, 22.6), (32.4, 18.0), (34.2, 12.0), (34.4, 9.0)]; pts = [(a[0] + (b[0] - a[0]) * i / 4, a[1] + (b[1] - a[1]) * i / 4) for a, b in zip(way, way[1:]) for i in range(4)] + way[-1:]
    p = pad(20, 26); m = p.mesh((0, 0, 0))
    for o in (-0.7, 0.7):
        r = []
        for i, q in enumerate(pts): a, b = pts[max(i - 1, 0)], pts[min(i + 1, len(pts) - 1)]; l = math.dist(a, b); n = (-(b[1] - a[1]) / l, (b[0] - a[0]) / l); r.append([(q[0] + n[0] * (o + e), q[1] + n[1] * (o + e), level(q[0] + n[0] * (o + e), q[1] + n[1] * (o + e)) + 0.03) for e in (-0.17, 0.17)])
        for (a, b), (c, d) in zip(r, r[1:]): m.quad(a, b, d, c, "gravelRoof#86704f@0.5", (0, 0, 1))


def terrace():
    """Paving and planter forms wait on the bare terrace. It is also what you hide behind up there."""
    for i, (x, y, t, kind, h) in enumerate(((31.2, -4.4, 1.57, "stone", 1.1), (30.9, 3.8, 1.5, "stone", 1.2), (22.4, 11.0, -0.2, "stone", 1.1), (13.0, 12.4, 0.05, "board", 1.0), (-1.6, 13.0, 0.0, "stone", 1.2), (-13.6, 11.0, 0.1, "sacks", 1.0), (-4.8, 21.4, 0.7, "steel", 0.7))): stack(f"terrace.s{i}", x, y, t, kind, h, k=3)
    wrapped("terrace.w0", 3, 7.4, 13.0, 0.1, (2.4, 1.2, 1.2)); gangbox("terrace.g0", 3, 4.6, 19.6, 0.3); cart("terrace.c0", 3, -8.4, 12.0, 0.5); sawhorses("terrace.h0", 3, 0.6, 23.0, 0.6); bucket(3, 17.4, 11.4, 3); scraps(3, 2.0, 21.6, 1.4, 10); lengths(3, -20.6, 10.6, 0.0, YELLOW, 6, 2.6, 0.03)


def lamps():
    """Stairs, hall, terrace, yard."""
    for F, tag, k1 in ((NORTH_CORE, "n", 8), (SOUTH_CORE, "s", 8)):
        for k in range(k1):
            x, y = F(0, -1.55 if tag == "n" else -1.4); top = (LOW if k == 7 and tag == "n" else Z[k + 1]) - SLAB; m = floor(k, x, y, shown=False); m.box((x - 0.16, y - 0.06, top - 0.24), (x + 0.16, y + 0.06, top - 0.12), WHITE); m.box((x - 0.13, y - 0.07, top - 0.22), (x + 0.13, y + 0.07, top - 0.14), "paint#fff2d2@0!0.9", "z- z+ x- x+"); m.beam((x, y, top - 0.12), (x, y, top + 0.02), 0.03, 0.03, DARK, caps=False); KIT.light((x, y, top - 0.4), "#fff0d0", 420, 9, "stairs")
    bulbs(2, [(29.0, 10.4), (9.0, 15.6)], "hall", 0.5, 2, 520, 12)
    mast("tower0", 7.2, 27.4, -1.1); mast("tower1", 36.4, 12.6, 2.2); mast("tower2", -14.6, -26.4, 0.2, candela=2000)
    for x, y in ((29.6, -0.2), (12.0, 10.0), (-15.0, 9.9)): m = floor(3, x, y); m.box((x - 0.25, y - 0.2, Z[3]), (x + 0.25, y + 0.2, Z[3] + 0.06), YELLOW, "z-"); m.beam((x, y, Z[3] + 0.06), (x, y, Z[3] + 0.5), 0.04, 0.04, YELLOW); m.box((x - 0.18, y - 0.05, Z[3] + 0.42), (x + 0.18, y + 0.05, Z[3] + 0.68), DARK); m.box((x - 0.16, y - 0.055, Z[3] + 0.44), (x + 0.16, y + 0.055, Z[3] + 0.66), "paint#fff2d2@0!0.9", "x- x+ z- z+"); KIT.light((x, y + 0.4, Z[3] + 0.9), "#fff0d0", 700, 12, "terrace")


def places():
    P = KIT.place; g = lambda x, y: (x, y, level(x, y))
    for n, p, t in (("Street gate", g(19, 33.6), "gap in the fence, the way loaders come in"), ("South gate", g(30, -29), "foot of the barrow ramp to the terrace"), ("West gate", g(-9.6, -29.2), "toward Academy Street"), ("Corner gap, north-east", g(-29.4, 10.6), "")): P("Gates in the fence", n, p, t)
    for n, p, t in (("Hall under the terrace", (26.6, 18.0, level(26.6, 18.0)), "level 1, open between round columns, two storeys high"), ("West sill", (-10.1, -14.6, Z[2]), "level 2, over a low window opening"), ("South sill", (25.4, -11.6, Z[2]), "level 2"), ("North sill", (-25.6, 10.7, Z[2]), "level 2"), ("Barrow ramp, head", (30, -11, Z[3]), "straight up to the terrace, outside"), ("Scaffold stair, foot", g(-28.2, -18.3), "outside, floors 3 to 7 and the lower roof")): P("Ways in", n, p, t)
    for n, F, t in (("North core", NORTH_CORE, "plant room to the lower roof"), ("South core", SOUTH_CORE, "plant room to the upper roof")):
        for k in (0, 1, 7): P("Stairs", f"{n}, floor {k or 'B'}", (*F(0, -0.9), Z[k]), t)
    P("Stairs", "Open stair, foot", (0, 4.0, Z[1]), "in the slot, level 1 to 7"); P("Stairs", "Open stair, head", (0, 4.0, Z[7]), ""); P("Stairs", "Hall ramp, head", (10.2, 10.2, Z[2]), "up to level 2"); P("Stairs", "Steel stair to the plant room", (25.9, 2.5, Z[1]), "through the hole in the floor")
    for k, n, x, y, t in ((0, "Plant room", 18, -1, "dark, few lamps"), (1, "Lobby", 14.6, 4.6, "most finished room"), (2, "Prow over the street", 1.6, 17, "level 2"), (3, "Terrace over the hall", 15, 13.6, ""), (3, "Site office", 22, 6.6, "plans on a table"), (3, "Canteen", 17.6, 5.6, "benches"), (4, "Hoist landing", 15.6, -25.2, "loads come in at this door"), (5, "Store", 11.0, -8.6, "rows of board and pipe"), (6, "Glass store", 24, -7.4, "window units on frames"), (7, "Top floor, middle", 12, -2, "bare"), (8, "Roof", 2.0, 1.0, ""), (8, "Roof, view to Old Main", -6.0, 7.6, "over the parapet toward North Street, 790 m away"), (8, "Lift motor house", 12.0, -18.6, "one door, thick walls, a ladder to its roof")): P("Floors", n, (x, y, Z[k]), t)
    P("For mission 14", "Loading deck in the slot, floor 7", (-1.8, 6.2, Z[7]), "3.1 x 3.1 m, open toward the street: where a crane would set down"); P("For mission 14", "Open run on floor 7", (22.0, 0.0, Z[7]), "24 m to the deck with nothing in the way"); P("For mission 14", "Hoist deck, floor 4", (15.7, -27.6, Z[4]), "")


def everything(): office(); board(); drums(); tracks(); terrace(); lamps(); places()
