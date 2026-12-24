"""South Admissions: the old house and its annex, being cleared out. python3 tools/city/heroes/south-admissions/model.py

Axes: x east, y north, z up from the origin in hero.json. The house has a stone ground floor, a boarded upper floor and an attic under
a gable that runs north to south; a lower wing leans on its west side, built against the old outside wall. The annex stands fifty metres
to the south-west, a flat office box cut into the hill on one side and over a loading dock on the other. Outlines, heights and roof
shapes come from the survey, the rest is guessed: NOTES.md.
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "science-kit"), str(HERE), str(HERE.parent / "landmark-commons")]
from lab import *  # noqa: E402,F403
import lab  # noqa: E402
sys.path.remove(str(HERE)); sys.path.insert(0, str(HERE))
import pieces as P  # noqa: E402
from pieces import sheet, ridge  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
from inside import Looks  # noqa: E402

STONE, SIDING, TRIM, BRICK, GREEN = "concrete#c9bd9f@0.55", "lapSiding#d9d5c8@0.5", "paint#e6e2d6@0.4", "brickTan#b79a78@0.35", "paint#38493f@0.4"
SHINGLE, WHITE, BARE, BOARDS, LINO = "shingle#a19a91@0.45", "membrane#b4b6b2@0.35", "woodFloor#a5885f@0.45", "woodFloor#8a6542@0.35", "tileFloor#b3ab98@0.35"
WALL, WALLA, STEEL, OSB = "plaster#e4ddcb@0.3", "paint#dcdcd2@0.2", "steel#4c5052@0.3", "osb#b8925c@0.2"
b.looks = LOOK = Looks(WALL, None, None, "paint#efebe0@0.3", "planks#6a4a32@0.25", "paint#efebe0@0.3")
OFFICE = Looks(WALLA, None, None, "paint#7d8280@0.2", "planks#a98a62@0.2", "paint#55595a@0.2")
WOODEN = {"top": "planks#5a3a24@0.2", "bars": "paint#e3ddce@0.25"}
IS = {"top": "steel#5a5e60@0.4", "bars": "steel#4c5052@0.4", "steel": True}
halls.WHITEWALL = WALL
G, U, A, TOP = 0.75, 4.15, 7.2, 7.0  # ground floor, upper floor, attic, top of the house walls
W, E, S, N, X0, Y0, Y1, XR = -2.6, 11.8, -8.2, 7.52, -12.02, -7.9, 7.1, 4.6  # house, wing, line of the ridge
K = 0.415; rz = lambda x: 10.04 - K * abs(x - XR); lean = lambda x: 5.22 + (x - W) * 0.142  # upper faces of the two roofs
Q, R, TOPA = 4.45, 8.45, 8.9  # floor, roof and edge of the annex
ANNEX = [(-63.3, -29.5), (-63.3, -3.6), (-57.1, -3.6), (-57.1, -5.0), (-54.0, -5.0), (-54.0, -4.2), (-51.05, -4.2), (-51.05, -21.0), (-48.45, -21.0), (-48.45, -23.8), (-42.9, -23.8), (-42.9, -33.0), (-46.6, -33.0), (-46.6, -34.5), (-45.3, -34.5), (-45.3, -38.4), (-61.0, -38.4), (-61.0, -34.4), (-60.0, -34.4), (-60.0, -29.5)]
ground = json.loads((HERE / "ground.json").read_text())


def raw(x, y):
    g, st, r = ground["rows"], ground["step"], ground["reach"]; u, v = (x + r) / st, (y + r) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


def inside_of(p, ring):
    odd = False
    for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
        if (y0 > p[1]) != (y1 > p[1]) and p[0] < (x1 - x0) * (p[1] - y0) / (y1 - y0) + x0: odd = not odd
    return odd


CUTS = [([(-63.0, -21.0), (-63.0, -3.9), (-51.3, -4.5), (-51.3, -21.0)], Q - 0.2), ([(-62.8, -3.9), (-62.8, -1.6), (-51.0, -1.6), (-51.0, -4.5)], Q - 0.1)]


def land(x, y):
    g = raw(x, y)
    for ring, top in CUTS:
        if inside_of((x, y), ring): g = min(g, top)
    return g


CREW = P.Crew(h, 39)
import outside  # noqa: E402

# ---- Openings. Some windows on the ground floor are boarded up already.
sash = dict(w=1.05, h=1.75, sill=0.8, cols=2, rows=4, frame=TRIM, deep=0.12, trim=TRIM, ring=0.11, proud=0.03, shelf=TRIM)
low_ = dict(sash, sill=1.3, h=1.25, rows=2); board = dict(sash, solid=OSB, build="woodDoor", cols=1, rows=1)
door = lambda w=1.3, hh=2.25, look=TRIM, **m: dict(w=w, h=hh, door=True, cols=1 if w < 1.6 else 2, rows=1, frame=look, deep=0.14, trim=TRIM, ring=0.12, proud=0.03, **m)
gap = lambda w, hh, **m: dict(w=w, h=hh, open=True, reveal=TRIM, **m)
band = dict(w=3.1, h=1.45, sill=1.05, cols=3, rows=1, frame="steel#8d9290@0.3", deep=0.1, shelf="concrete#b9b2a2@0.4"); bandb = dict(band, solid=OSB, build="woodDoor", cols=2)
roll = dict(w=2.7, h=2.8, door=True, build="rollDoor", solid="corrugated#a7a59c@0.45", cols=1, rows=1, frame="paint#3f4442@0.35", deep=0.18)
fit = lambda n, marks, looks: [(p, q, o) for (p, q), o in zip(zip([0.0, *marks], [*marks, n]), looks)]
at = lambda n, *spots: outside.around(n, spots)
main = Shell(h, [G, U], TOP, [STONE, SIDING], 0.35, "limestone", first=0); wing = Shell(h, [G], 3.9, STONE, 0.35, "limestone", first=0); gab = Shell(h, [TOP], 9.0, SIDING, 0.25, "studSiding", first=2); ann = Shell(h, [Q], TOPA, BRICK, 0.3, "brick", first=0)
outside.LAND = raw
for sh in (main, wing, ann, gab): sh.bay = (lambda plain: lambda f, k, i, s0, s1, lo, hi, o, *r: outside.bay(plain, f, k, i, s0, s1, lo, hi, o, *r))(sh.bay)

# ---- The house, clockwise. Its old west wall stands inside the wing now, with the stone showing.
main.run("mw", (W, S), (W, N), (0, 1), lambda k, n: fit(n, [0.65, 4.6, 7.2, 8.4, 11.9, 14.9], [None, gap(2.2, 2.6), None, None, gap(2.6, 2.7), None, None]) if k == 0 else at(n, (2.4, low_), (6.0, low_), (9.7, low_), (13.3, low_)), (1, 1), foot=-0.3)
main.run("mn", (W, N), (E, N), (0, 1), lambda k, n: at(n, (1.7, board), (5.7, door(1.5, 2.3)), (8.0, sash), (11.2, board)) if k == 0 else at(n, (1.7, sash), (5.7, door(1.3, 2.2)), (8.0, sash), (11.2, dict(sash, open=True))), (1, 1), foot=-0.8)
main.run("me", (E, N), (E, S), (0, 1), lambda k, n: at(n, (2.0, sash), (5.2, sash), (12.6, door(1.2, 2.2, GREEN)), (14.4, dict(sash, w=0.9, h=1.2, sill=1.2))) if k == 0 else at(n, (2.0, sash), (5.2, sash), (11.2, sash), (14.0, sash)), (1, 1), foot=-1.4)
main.run("ms", (E, S), (W, S), (0, 1), lambda k, n: at(n, (1.8, sash), (4.2, board), (8.7, door(1.8, 2.3)), (12.2, sash)) if k == 0 else at(n, (1.8, sash), (4.2, sash), (7.4, sash), (9.9, dict(sash, w=0.8, h=1.0, sill=1.3)), (12.6, sash)), (1, 1), foot=-1.2)
wing.run("wn", (X0, Y1), (W, Y1), (0,), lambda k, n: at(n, (2.4, sash), (4.7, sash), (7.0, sash)), (1, 0), foot=-0.2)
wing.run("ww", (X0, Y0), (X0, Y1), (0,), lambda k, n: at(n, (1.7, board), (4.2, board), (6.4, door(1.3, 2.25, GREEN)), (9.4, sash), (12.4, sash)), (1, 1), foot=-0.2)
wing.run("ws", (W, Y0), (X0, Y0), (0,), lambda k, n: at(n, (2.2, sash), (4.7, sash), (7.2, board)), (0, 1), foot=-0.5)


def fill(name, ring, y, out, thick, look, back, st, build="studSiding", z0=0.0):
    """A piece of outer wall between a level top and a roof: `ring` in (x, z), its face at y, looking along `out` (1 north, -1 south)."""
    xs, zs = [p[0] for p in ring], [p[1] for p in ring]; cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2; k = -out
    p = kit.panel(name, "wall", build, (cx, y - out * thick / 2, cz), 0.0 if out > 0 else math.pi, 0, (max(xs) - min(xs), max(zs) - min(zs), thick), st, outline=[round(v, 4) for x, z in ring for v in ((x - cx) * out, z - cz)])
    m = P.Held(p); m.face([(x, y, z) for x, z in ring], look, (0, out, 0)); q = P.Held(p, True); q.face([(x, y - out * thick, z) for x, z in ring], back, (0, -out, 0)); return p


FRAMED = "lumber#9c7a52@0.35"
for tag, y, out in (("n", N, 1), ("s", S, -1)):  # gables: a window in the middle, triangles beside and above it
    g0, g1, zt = XR - 1.3, XR + 1.3, 9.0; under = lambda x: rz(x) - 0.2; fill(f"gab.{tag}l", [(W, TOP), (g0, TOP), (g0, under(g0)), (W, under(W))], y, out, 0.25, SIDING, FRAMED, 2); fill(f"gab.{tag}r", [(g1, TOP), (E, TOP), (E, under(E)), (g1, under(g1))], y, out, 0.25, SIDING, FRAMED, 2); fill(f"gab.{tag}t", [(g0, zt), (g1, zt), (g1, under(g1)), (XR, under(XR)), (g0, under(g0))], y, out, 0.25, SIDING, FRAMED, 2)
    a, c = ((g0, y), (g1, y)) if out > 0 else ((g1, y), (g0, y)); gab.run(f"g{tag}", a, c, (0,), lambda k, n: [(0, n, dict(sash, w=1.2, h=1.25, sill=0.55, rows=2))])
for tag, y, out in (("n", Y1, 1), ("s", Y0, -1)): fill(f"lean.{tag}", [(X0, 3.9), (W, 3.9), (W, lean(W) - 0.2), (X0, max(3.91, lean(X0) - 0.2))], y, out, 0.3, SIDING, WALL, 1)

# ---- Roofs.
e = 0.6; RT = sheet(kit, "rw", [(W - e, S - 0.5, rz(W - e)), (W - e, N + 0.5, rz(W - e)), (XR, N + 0.5, 10.04), (XR, S - 0.5, 10.04)], 3, SHINGLE, hang=0.5, rafter=TRIM, gutter=TRIM, back=FRAMED) + sheet(kit, "re", [(E + e, N + 0.5, rz(E + e)), (E + e, S - 0.5, rz(E + e)), (XR, S - 0.5, 10.04), (XR, N + 0.5, 10.04)], 3, SHINGLE, hang=0.5, rafter=TRIM, gutter=TRIM, back=FRAMED)
ridge(kit, (XR, S - 0.5, 9.98), (XR, N + 0.5, 9.98), SHINGLE, 0.12, owners=RT)
sheet(kit, "rl", [(X0 - 0.5, Y0 - 0.4, lean(X0 - 0.5)), (X0 - 0.5, Y1 + 0.4, lean(X0 - 0.5)), (W, Y1 + 0.4, lean(W)), (W, Y0 - 0.4, lean(W))], 1, SHINGLE, hang=0.45, rafter=TRIM, gutter=TRIM, back="planks#d8d1bf@0.25")

# ---- Floors. The stairs of the house lie over one another along the east side of the hall.
P_ = lambda name, x0, y0, x1, y1, z, t, build, st, over, under, **more: pieces(kit, b, name, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z, t, build, st, over, under, **more)
HOLE, HOLE2 = (4.4, -2.1, 5.88, 2.45), (4.4, -1.95, 5.88, 2.5); CEIL = "plaster#e2dbca@0.4"
P_("g", W + 0.05, S + 0.05, 5.95, N - 0.05, G, 1.4, "slab", 0, BARE, None)
P_("gn", 5.95, 0.6, E - 0.05, N - 0.05, G, 1.9, "slab", 0, BOARDS, None); P_("gk", 5.95, S + 0.05, E - 0.05, 0.6, G, 1.9, "slab", 0, LINO, None); P_("gw", X0 + 0.05, Y0 + 0.05, W + 0.05, Y1 - 0.05, G, 1.4, "slab", 0, "concrete#a9a294@0.45", None)
P_("u", W + 0.3, S + 0.3, E - 0.3, N - 0.3, U, 0.25, "woodFloor", 1, BOARDS, CEIL, holes=[HOLE], step=4.4); P_("a", W + 0.3, S + 0.2, E - 0.3, N - 0.2, A, 0.2, "woodFloor", 2, "planks#9b7c55@0.45", CEIL, holes=[HOLE2], step=4.4)
RL = dict(tread="planks#6d4a2f@0.3", riser="paint#e3ddce@0.3", under="paint#d9d2c2@0.2", rail=WOODEN, open_sides=(1,))
b.stairs("st1", (5.16, 2.7, G), (5.16, -2.1, U), 1.4, 0, **RL); b.stairs("st2", (5.16, 2.5, U), (5.16, -1.9, A), 1.4, 1, **RL)
b.rail("rail.u1", (4.36, -2.1), (4.36, 2.45), U, 1, 1.0, WOODEN); b.rail("rail.a1", (4.36, -1.95), (4.36, 2.5), A, 2, 0.95, WOODEN); b.rail("rail.a2", (4.36, 2.54), (5.9, 2.54), A, 2, 0.95, WOODEN); [b.newel(b.on(4.2, y, z), (4.36, y, z), 1.12, "planks#5a3a24@0.2") for y, z in ((-2.14, U), (2.5, U), (2.54, A), (-1.98, A))]; b.newel(b.on(4.3, 2.9, G), (4.5, 2.84, G), 1.2, "planks#5a3a24@0.2")

# ---- Walls and posts that carry the upper floor.
D = lambda at_, wide=1.2, high=2.15, leaf="open", **m: dict(at=at_, wide=wide, high=high, leaf=leaf, **{"inset": "planks#55371f@0.3", **m})
DA = lambda *a, **m: D(*a, **{"panels": "slim", **m})
wall = lambda name, a, c, z0, z1, st, doors=(), t=0.16, look=LOOK, kind="partition", **m: b.partition(name, a, c, z0, z1, st, doors, t, looks=look, kind=kind, **m)
UG, AG = U - 0.25, A - 0.2
wall("h1", (5.97, S + 0.35), (5.97, N - 0.35), G, UG, 0, [D(3.4, 1.3), D(13.2, 1.3, leaf=None)], kind="wall"); wall("h2", (6.05, 0.6), (E - 0.35, 0.6), G, UG, 0, [D(3.2)])
wall("h3", (W + 0.02, -0.35), (3.6, -0.35), G, UG, 0, [D(4.0, 1.8, 2.4, leaf=None)]); wall("w1", (X0 + 0.35, -0.35), (W - 0.01, -0.35), G, 3.95, 0, [D(7.6, 1.4, leaf=None)])
fill("w1t", [(X0 + 0.35, 3.95), (W - 0.01, 3.95), (W - 0.01, lean(W) - 0.2), (X0 + 0.35, max(3.96, lean(X0 + 0.35) - 0.2))], -0.27, 1, 0.16, WALL, WALL, 1, "drywall")
POST = "paint#e0dacb@0.4"


def post(name, x, y, z0, z1, st, w=0.24, look=POST, build="woodPost", cap=True, **more):
    p = kit.panel(name, "column", build, (x, y, (z0 + z1) / 2), 0, 0, (w, z1 - z0, w), st, **more); m = p.mesh((x, y, 0), True); m.box((-w / 2, -w / 2, z0), (w / 2, w / 2, z1), look, "z- z+")
    if cap: m.box((-w / 2 - 0.05, -w / 2 - 0.05, z0), (w / 2 + 0.05, w / 2 + 0.05, z0 + 0.22), look, "z-"); m.box((-w / 2 - 0.05, -w / 2 - 0.05, z1 - 0.14), (w / 2 + 0.05, w / 2 + 0.05, z1), look, "z+")
    return p


for i, y in enumerate((-4.4, 3.4)): post(f"post.{i}", 1.1, y, G, UG, 0)
m = b.above(1.1, 3.4, 2.0); m.box((0.96, -0.2, UG - 0.22), (1.24, N - 0.35, UG), "planks#5f4631@0.3", "z+"); m = b.above(1.1, -4, 2.0); m.box((0.96, S + 0.35, UG - 0.22), (1.24, -0.45, UG), "planks#5f4631@0.3", "z+")
wall("u1", (1.0, S + 0.35), (1.0, N - 0.35), U, AG, 1, [D(1.3), D(4.2), D(10.4)]); wall("u2", (5.97, S + 0.35), (5.97, N - 0.35), U, AG, 1, [D(4.4), D(12.4, leaf=None)]); wall("u3", (W + 0.35, 0.0), (0.92, 0.0), U, AG, 1, [D(1.7)]); wall("u4", (6.05, -0.3), (E - 0.35, -0.3), U, AG, 1, [D(4.0, leaf=None)]); wall("u5", (1.08, -4.6), (5.89, -4.6), U, AG, 1, [D(1.0)])

# ---- The annex.
halls.WHITEWALL = WALLA
runs = [("an", (0, 1), lambda n: at(n, (2.0, band), (5.6, bandb), (9.2, band), (12.8, band), (16.4, bandb), (20.0, band), (23.6, band)), -0.2), ("ao", (1, 2), lambda n: at(n, (3.1, band)), 0), ("ap", (2, 3), None, 0), ("aq", (3, 4), lambda n: at(n, (1.55, door(1.9, 2.4, "steel#8d9290@0.3"))), 0), ("ar", (4, 5), None, 0), ("as", (5, 6), None, 0),
        ("at", (6, 7), lambda n: at(n, (2.4, band), (6.0, band), (9.6, bandb), (14.2, door(1.3, 2.3, GREEN))), 0), ("au", (7, 8), None, 0), ("av", (8, 9), None, 0), ("aw", (9, 10), lambda n: at(n, (2.8, band)), 0), ("ax", (10, 11), lambda n: at(n, (2.6, band), (6.4, band)), 0), ("ay", (11, 12), None, 0), ("az", (12, 13), None, 0), ("ba", (13, 14), None, 0),
        ("bb", (14, 15), lambda n: at(n, (2.0, door(1.3, 2.3, GREEN))), 0), ("bc", (15, 16), lambda n: at(n, (2.6, bandb), (6.4, band), (10.2, band), (13.6, dict(band, w=2.0, cols=2))), 0), ("bd", (16, 17), lambda n: at(n, (2.1, roll)), 0), ("be", (17, 18), None, 0), ("bf", (18, 19), None, 0), ("bg", (19, 0), None, 0)]
turns = []
for i in range(len(ANNEX)): a, c, d = ANNEX[i - 1], ANNEX[i], ANNEX[(i + 1) % len(ANNEX)]; turns.append(1 if (c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0]) < 0 else -1)
for name, (i, j), looks, _ in runs:
    a, c = ANNEX[i], ANNEX[j]; foot = min(raw(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t) for t in (0, 0.5, 1)) - 0.8; ann.run(name, a, c, (0,), lambda k, n, looks=looks: looks(n) if looks else [(0, n, None)], (turns[i], turns[j]), foot=min(foot, 0.4))
inner = lambda x0, y0, x1, y1, look, name: P_(name, x0, y0, x1, y1, Q, 2.6, "slab", 0, look, None, step=4.6)
CARPET, MAIL = "carpet#6b7580@0.4", "concrete#a3a096@0.4"
inner(-63.25, -9.9, -51.1, -5.0, LINO, "fa"); inner(-63.25, -5.0, -57.1, -3.65, LINO, "fb"); inner(-54.0, -5.0, -51.1, -4.25, LINO, "fc"); inner(-63.25, -29.45, -51.1, -9.9, CARPET, "fd"); inner(-51.1, -29.45, -42.95, -23.85, CARPET, "fe"); inner(-51.1, -23.85, -48.5, -21.05, CARPET, "ff")
inner(-59.95, -32.95, -42.95, -29.45, MAIL, "fg"); inner(-59.95, -34.45, -46.65, -32.95, MAIL, "fh"); inner(-60.95, -38.35, -45.35, -34.45, MAIL, "fi")
pieces(kit, b, "ra", ANNEX, R, 0.3, "steelDeck", 1, WHITE, "ceilingTile#dcdad0@0.3", step=4.6, kind="roof", shown=True); kit.slab("porch.roof", -57.1, -5.0, -54.0, -3.6, R, 0.25, "steelDeck", 1, WHITE, "paint#e2dfd4@0.3", kind="roof", inside=False, edge="paint#e2dfd4@0.3", supports="aq.0.0,ap.0.0")
RA = R - 0.3
wall("c0", (-62.98, -10.0), (-51.35, -10.0), Q, RA, 0, [DA(3.6), DA(6.05, 1.5, 2.4, leaf=None), DA(10.0)], look=OFFICE); wall("c1", (-57.9, -21.0), (-57.9, -10.08), Q, RA, 0, [DA(2.6), DA(8.4)], look=OFFICE); wall("c2", (-56.0, -21.0), (-56.0, -10.08), Q, RA, 0, [DA(2.6, leaf=None), DA(8.4)], look=OFFICE)
wall("c3", (-62.98, -15.6), (-57.98, -15.6), Q, RA, 0, [DA(1.4)], look=OFFICE); wall("c4", (-55.92, -15.6), (-51.35, -15.6), Q, RA, 0, [DA(3.6)], look=OFFICE); wall("c5", (-62.98, -21.08), (-57.82, -21.08), Q, RA, 0, [DA(4.2)], look=OFFICE); wall("c6", (-56.08, -21.08), (-48.8, -21.08), Q, RA, 0, look=OFFICE)
RAWL = Looks("block#b9b4a5@0.35", None, None, "paint#6a6d6c@0.3", "paint#6b5a3a@0.3", None)
wall("d0", (-59.7, -29.6), (-43.2, -29.6), Q, RA, 0, [DA(4.0, 1.8, 2.5, leaf=None), DA(13.6)], look=RAWL, build="block", kind="wall", t=0.2); wall("d1", (-48.6, -29.5), (-48.6, -24.1), Q, RA, 0, [DA(3.4)], look=OFFICE)
for i, (x, y) in enumerate(((-57.0, -25.3), (-52.4, -25.3), (-57.0, -34.0), (-52.4, -34.0), (-48.0, -34.0))): post(f"acol.{i}", x, y, Q, RA, 0, 0.2, "steel#8d9290@0.3", "steelColumn", False)

# ---- Places.
YD, GF, UP, AN = "Outside", "House, ground floor", "House, upstairs", "Annex"; pl = lambda grp, name, x, y, z, note="": kit.place(grp, name, (x, y, z), note)
for grp, name, x, y, z, note in (
    (YD, "front porch", 3.1, 9.0, G, "under the balcony, four steps up from the car park"), (YD, "south terrace", 0.0, -10.4, G, "stone paving over the lawn"), (YD, "balcony", 2.0, 9.6, U - 0.02, "over the front door"), (YD, "annex dock", -62.6, -36.4, Q, "roll-up door toward the street"),
    (GF, "stripped lobby", 1.9, 5.2, G, "carpet torn out, a counter gone"), (GF, "back hall", 1.6, -2.4, G, "chairs, signs, the terrace door"), (GF, "model room", -10.6, 3.4, G, "the campus at 1:200 under a plastic cover"), (GF, "brochure store", -7.2, -2.2, G, "pallets of them"), (GF, "tour room", 8.6, 2.0, G, ""), (GF, "kitchen", 8.4, -2.6, G, "back door to the east"),
    (UP, "landing", 2.6, -0.4, U, ""), (UP, "front office", -0.8, 2.6, U, ""), (UP, "file room", -0.8, -2.0, U, ""), (UP, "director", 8.4, 1.6, U, "the chute starts at its window"), (UP, "sorting room", 8.8, -3.2, U, ""), (UP, "bathroom", 2.1, -5.6, U, "a tub full of brochures"), (UP, "attic", 3.4, 4.8, A, "a window in each gable"), (UP, "attic south", 3.4, -5.6, A, ""),
    (AN, "annex lobby", -55.6, -7.6, Q, "from the north, in a recess"), (AN, "corridor", -57.0, -15.0, Q, ""), (AN, "north-west office", -60.4, -12.6, Q, ""), (AN, "west office", -60.4, -17.2, Q, ""), (AN, "north-east office", -53.6, -12.0, Q, ""), (AN, "east office", -53.6, -18.2, Q, "door to the wood"), (AN, "call room", -59.6, -24.6, Q, "forty telephones"), (AN, "copy room", -45.8, -26.6, Q, ""), (AN, "mail room", -55.6, -31.0, Q, "brochures by the thousand"), (AN, "back stair", -46.2, -36.5, Q, "steel steps down to the wood"),
): pl(grp, name, x, y, z, note)
outside.build(globals())
if "--bare" not in sys.argv:
    import dress
    dress.build(globals())
# Roof panels of the annex that no wall touches hang on the two nearest columns.
for p in [p for p in kit.panels if p.name.startswith("ra.")]:
    x, y = p.center[:2]; w, d = p.props["size"][:2]; near = sorted((q for q in kit.panels if q.name.startswith("acol.")), key=lambda q: math.dist(q.center[:2], (x, y)))
    if not any(q.kind == "wall" and q.name[:2] in {r[0] for r in runs} | {"d0"} and abs(q.center[0] - x) < w / 2 + q.props["size"][0] * abs(math.cos(q.yaw)) / 2 + 0.2 and abs(q.center[1] - y) < d / 2 + q.props["size"][0] * abs(math.sin(q.yaw)) / 2 + 0.2 for q in kit.panels): p.props["supports"] = ",".join(q.name for q in near[:2])
P.beds(kit, s, raw, [((-63.3, -29.5), (-63.3, -3.6), Q)], wide=2.0)
P.dig(h, HERE, CUTS, raw)
P.clear(h, HERE, raw)
P.sills(h, main, wing, ann)
P.far_away(h, main, wing, ann)
h.finish()
