"""Blanco garage, what stands. A ground deck level with the service road behind Blanco Hall and one deck above it, in two legs.

The long leg runs along y, from the bend (y -13.5) to the stair house in the east (y 93); x = 0 is the wall toward the hall, x = 20 the wall over the slope. The other leg turns away at the bend and
goes down to the west; `cell(i, j)` counts it from there. The kit in landmark-matthews/deck builds the long leg; it only knows right angles, so the turned leg is made here.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "landmark-matthews" / "deck"))
from core import *  # noqa: E402,F403
from parts import *  # noqa: E402,F403
from shell import *  # noqa: E402,F403

Z = [1.6, 5.85]
XS, BAY = [0.5, 7.1, 12.9, 19.5], 7.57
YS = [round(-13.2 + BAY * i, 3) for i in range(15)]
GREEN = "paint#3f6b4f@0.35"
G = Garage(HERE, Z, XS, YS, GREEN, strips=2, base=-3.2, name="blanco")
SKIN = "concrete#b8ae9a@0.35"
LOW, HIGH = YS[8], YS[12]
WELL = (7.1, LOW, 12.9, HIGH)  # the ramp: it climbs from the stair house toward the bend
H = House(G, "stair", Frame(3.2, 78.6, math.pi / 2), 6.8, 7.2, 0, 1, {"front": "door", "right": "glass", "back": "glass", "left": "glass"}, door=5.0, roof=3.3, flat=True, face="brickTan#b8976c@0.25", th=0.2)
HALL = (-3.8, 78.8, 0.2, 85.2)
A0, A1, B0, B1 = (-1.35, -18.38), (-44.69, -90.85), (20.0, -21.51), (-24.22, -97.63)  # the turned leg: its two long walls
RING = [(0.0, -13.56), A0, A1, B1, B0, (20.0, 93.4), (0.0, 93.4)]
ROWS, LINES = 11, [0.03, 0.27, 0.73, 0.97]
DOOR_E, DOOR_W = (63.1, 69.5), (-44.23, -41.0)  # both from the service road: y in the long wall, x in the slanting one at its west end
OUT = (-0.858, 0.513)  # square to the slanting wall, toward the road


def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def leg(s, t):
    """A point of the turned leg: s from 0 at the bend to 1 at the west end, t from 0 at the wall toward the hall to 1 over the slope."""
    return lerp(lerp(A0, A1, s), lerp(B0, B1, s), t)


class Cell(Piece):
    """A piece of deck with four corners in any direction."""

    def __init__(self, panel, quad, z, level): self.quad = quad; super().__init__(panel, (min(p[0] for p in quad), min(p[1] for p in quad), max(p[0] for p in quad), max(p[1] for p in quad)), lambda x, y: z, level)
    def gap(self, x, y):
        if inside(self.quad, x, y): return 0.0
        out = 99.0
        for a, b in zip(self.quad, self.quad[1:] + self.quad[:1]): l = math.dist(a, b); t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l / l)); out = min(out, math.dist((x, y), lerp(a, b, t)))
        return out


def quad_deck(k, q, beam=True):
    """One piece of deck over four corners. The first edge carries a beam."""
    c = (sum(p[0] for p in q) / 4, sum(p[1] for p in q) / 4); held = G.under(k - 1, *c, reach=11.5); z = Z[k]
    wide = [(x + (x - c[0]) * LAP / math.dist((x, y), c), y + (y - c[1]) * LAP / math.dist((x, y), c)) for x, y in q]  # a little over its neighbours, or a wheel finds the crack
    p = lab.slab4(G.kit, G.room, G.id(f"q{k}"), wide, z, SLAB, "slab", k, FLOOR, UNDER if k else None, EDGE, supports=",".join(held), need=0.6 if len(held) > 2 else 0.5, inside=False)
    if k and beam: a, b = q[0], q[1]; p.mesh((0, 0, 0)).beam((*a, z - SLAB - BEAM / 2), (*b, z - SLAB - BEAM / 2), 0.4, BEAM, UNDER)
    G.decks[k].append(Cell(p, q, z, k))


def post(k, x, y):
    """A round column under the turned leg."""
    foot = G.footing(k, x, y); z0, z1 = Z[k], Z[k + 1] - SLAB; name = G.id(f"p{k}"); G.kit.panel(name, "column", "concrete", (x, y, (z0 + z1) / 2), 0, 0, (0.5, z1 - z0, 0.5), k, supports=foot)
    G.kit.panels[-1].mesh((0, 0, 0)).tube((x, y, z0), (x, y, z1), 0.29, EDGE, 12, caps=False); G.kit.panels[-1].mesh((0, 0, 0)).tube((x, y, z0 + 0.02), (x, y, z0 + 1.1), 0.295, GREEN, 12, caps=False); G.carry[k].append((x, y, name)); return name


def structure():
    for x, y in H.corners(): G.column(0, x, y, 0.36, 0.36, top=None)
    for x, y in H.corners(): G.column(1, x, y, 0.36, 0.36, top=Z[1] + 3.0 + SLAB)
    for x in XS:
        for y in YS:
            if not (x < 4 and 78 < y < 86): G.column(0, x, y)
    for i in range(1, ROWS + 1):
        for t in LINES: post(0, *leg((i - (0.05 if i == ROWS else 0)) / ROWS, t))
    for k in (0, 1):
        G.deck(k, [(0.2, YS[0], 19.8, 93.2)], [WELL] + H.holes(k), grade=k == 0); G.deck(k, [HALL], H.holes(k), over="concrete#8f8b82@0.4", grade=k == 0)
        n = 6 if k else 3
        for j in range(n):  # the bend, then the turned leg
            u, v = 0.01 + 0.98 * j / n, 0.01 + 0.98 * (j + 1) / n; quad_deck(k, [(0.2 + 19.6 * j / n, YS[0]), (0.2 + 19.6 * (j + 1) / n, YS[0]), leg(0, v), leg(0, u)], False)
        m = ROWS * (2 if k else 1)
        for i in range(m):
            for j in range(n): u, v = 0.01 + 0.98 * j / n, 0.01 + 0.98 * (j + 1) / n; s, e = i / m, min((i + 1) / m, 0.9978); quad_deck(k, [leg(s, u), leg(s, v), leg(e, v), leg(e, u)], i % 2 == 0)
    y = [HIGH, 75.3, YS[11], YS[10], YS[9], 49.7, LOW]; z = [0.0, 0.178, 0.973, 2.125, 3.277, 4.072, 4.25]
    G.ramp(0, WELL[0], WELL[2], [(a, Z[0] + b) for a, b in zip(y, z)], grade=True, strips=2)


BANDS = {}
def outside(x, y): return G.land(x, y)


def walls():
    skip = [(0, (-1, DOOR_E[0], 1, DOOR_E[1])), (0, (DOOR_W[0], -95, DOOR_W[1], -80))] + [(k, (-1, 78.4, 1, 85.6)) for k in (0, 1)]
    BANDS.update(skin(G, RING, outside, SKIN, skip=skip)); rough = "concreteWorn#8d897e@0.4"; foot = lambda p: ",".join(G.under(-1, *p, most=2, reach=14)) or None
    x0, y0, x1, y1 = WELL; z = lambda y: G.piece(0, 10, y, True).z(10, y); marks = [HIGH - 1.2, 75.3, YS[11], YS[10], YS[9], 49.7, LOW]
    for u, v in zip(marks, marks[1:]):
        G.wall("side", (x1, u), (x1, v), Z[0] - SLAB, lambda t, u=u: z(u - t) - 0.02, 0, rough, rough, 0.16, held=foot, step=99); G.wall("side", (x0, v), (x0, u), Z[0] - SLAB, lambda t, v=v: z(v + t) - 0.02, 0, rough, rough, 0.16, held=foot, step=99)
    G.wall("end", (x1, LOW), (x0, LOW), Z[0] - SLAB, Z[1] - SLAB - 0.02, 0, rough, rough, 0.2, held=foot, step=99); ramp_guards(G, 0, x0, 1); ramp_guards(G, 0, x1, -1); G.cables(1, (x0 + 0.1, HIGH + 0.15), (x1 - 0.1, HIGH + 0.15))


def west(t, o=0.0):
    """A point of the west way in: t from 0 to 1 along the opening, o metres outside the wall."""
    x, y = lerp(A1, A0, ((DOOR_W[0] + (DOOR_W[1] - DOOR_W[0]) * t) - A1[0]) / (A0[0] - A1[0])); return (x + OUT[0] * o, y + OUT[1] * o)


def slanted_apron():
    for i in range(3):
        a, b = west(i / 3 - 0.03 * (i == 0)), west((i + 1) / 3 + 0.03 * (i == 2)); c, d = (b[0] + OUT[0] * 3.4, b[1] + OUT[1] * 3.4), (a[0] + OUT[0] * 3.4, a[1] + OUT[1] * 3.4); h = G.land((c[0] + d[0]) / 2, (c[1] + d[1]) / 2) + 0.03; q = [(*a, Z[0]), (*b, Z[0]), (*c, h), (*d, h)]
        p = G.tilted(G.id("apron"), q, 0.3, "slab", 0, supports=G.under(-1, *a, most=1, reach=40)[0], need=0.1, health=3000); Sloped(p, False).face(q, "concrete#a29d90@0.35", (0, 0, 1))


def ways():
    """Routes for walk.ts and drive.ts."""
    apron(G, 0, (-3.4, DOOR_E[0] - 0.3, 0.01, DOOR_E[1] + 0.3), "w"); slanted_apron(); h = H; F = h.F; r = (Z[1] - Z[0]) / 2 / math.tan(math.radians(34)); mid = (Z[0] + Z[1]) / 2; a, b = h.stair - 0.81, h.stair + 0.81
    G.walks["stair"] = [(*F(h.door, -3.0), Z[0]), (*F(h.door, 0.9), Z[0]), (*F(a, 0.9), Z[0]), (*F(a, h.vs), Z[0]), (*F(a, h.vs + r + 0.8), mid), (*F(b, h.vs + r + 0.8), mid), (*F(b, 0.9), Z[1]), (*F(h.door, 0.9), Z[1]), (*F(h.door, -3.0), Z[1])]
    turned_ = [leg(s, 0.5) for s in (0.05, 0.35, 0.65, 0.93)]
    G.walks["in from the service road, up the ramp, to the west end"] = [(-3.0, 64.4, Z[0]), (5.4, 64.4, Z[0]), (5.6, 74.5, Z[0]), (5.6, 79.2, Z[0]), (10, 79.0, Z[0]), (10, 74.0, G.height(0, 10, 74.0)), (10, 48.0, Z[1]), (11.2, 40.0, Z[1]), (11.2, -10.0, Z[1]), *[(*p, Z[1]) for p in turned_]]
    G.walks["in at the west end"] = [(*west(0.66, 5.0), G.land(*west(0.66, 5.0))), (*west(0.66, -4.0), Z[0]), (*leg(0.7, 0.5), Z[0])]
    G.walks["ground deck, end to end"] = [(16.2, 90.0, Z[0]), (16.2, 40.0, Z[0]), (10, 36.0, Z[0]), (10, -10.0, Z[0]), *[(*p, Z[0]) for p in turned_]]
    out = west(0.66, 9.0)
    G.drives["west end to the top"] = {"points": [(*out, G.land(*out)), (*west(0.66, 0.0), Z[0]), (*west(0.66, -4.5), Z[0]), (*leg(0.935, 0.45), Z[0]), (*leg(0.87, 0.58), Z[0]), (*leg(0.75, 0.52), Z[0]), (*leg(0.13, 0.5), Z[0]), (10, -17, Z[0]), (10, -8, Z[0]), (10, 30, Z[0]), (10.7, 33.6, Z[0]), (12.9, 36, Z[0]), (15.3, 38.4, Z[0]), (16.2, 42, Z[0]), (16.2, 80, Z[0]), (16.2, 86.0, Z[0]), (12.8, 89.9, Z[0]), (9.4, 86.0, Z[0]), (9.8, 80, Z[0]), (10, HIGH, Z[0]), (10, LOW, Z[1]), (11.2, 34, Z[1]), (11.2, 0, Z[1]), (*leg(0.1, 0.45), Z[1]), (*leg(0.85, 0.45), Z[1])], "cruise": 7, "round": 14}
    G.falls["one column"] = {"columns": [[0, 7.1, YS[4]]], "least": 0, "most": 30}; G.falls["two side by side"] = {"columns": [[0, 7.1, YS[4]], [0, 12.9, YS[4]]], "least": 2, "most": 60}
    G.falls["one leg of the trestle in the road"] = {"columns": [[0, -8.55, 19.99]], "least": 1, "most": 6}


def far_and_places():
    distant(G, lambda k: RING, [H], SKIN, -3.0); w = west(0.66, 2.5); common_places(G, [H], [("Service road behind Blanco Hall", (-2.6, 66.3, Z[0])), ("West end, from the service road", (*w, Z[0]))])


CUTS = [([(0.15, -13.5), (-1.15, -18.4), (-44.4, -90.75), (-24.3, -97.4), (19.8, -21.5), (19.8, 93.2), (0.15, 93.2)], Z[0] - 0.1)]  # only just below the deck: the city cuts its ground on a grid of two metres, a deep cut would tear up the road outside
CLEAR = [box(-4.6, -14.0, 20.6, 94.0), [A0, A1, B1, B0], box(-8.0, DOOR_E[0] - 1, 0.5, DOOR_E[1] + 1), box(-16.0, 18.6, 1.0, 23.2), [west(-0.1, 9), west(-0.1), west(1.1), west(1.1, 9)]]
