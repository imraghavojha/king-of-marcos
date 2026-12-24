"""Encino Hall, classrooms and offices of three storeys on the hill. python3 tools/city/heroes/west-encino/model.py

x points north-west along the bus loop, y south-west toward North Comanche Street; the round bite looks to -x. What is surveyed and what is
guessed stands in NOTES.md. Levels are heights above the origin, 15.09 m in the world."""
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "west-kit"))
from hill import *  # noqa: E402,F403
from hill import lab  # noqa: E402

G, U, T, ROOF, TOP = 0.2, 4.5, 8.8, 13.1, 13.75
LEVELS = [G, U, T]
h = Hall(HERE, Looks(PLASTER, None, None, "paint#8f8168@0.12", DARKOAK, "paint#4a4138@0.2")); kit, b, s = h.kit, h.inside, h.street
CORRIDOR = Looks(PLASTER, TILEWALL, "paint#6b2a2c@0.15", "paint#8f8168@0.12", DARKOAK, "paint#4a4138@0.2", dado_top=1.15)
CX, CY, R = -24.3, 4.8, 15.45  # the middle of the round court and the reach of its glass wall
polar = lambda t, r=R: (CX + r * math.cos(math.radians(t)), CY + r * math.sin(math.radians(t)))
ARC = list(range(-125, 56, 10))

# ---- Outer walls. Every edge has a name, so that openings can be put where they belong.
RING = [("end", (-34.28, -24.72)), ("stub", (-34.28, round(polar(-125)[1], 3)))]
RING += [(f"arc{t + 5}", tuple(round(v, 3) for v in polar(t))) for t in ARC[:-1]]
RING += [("slant", tuple(round(v, 3) for v in polar(55))), ("court", (-19.57, 12.1)), ("lawn", (-29.4, 12.1)), ("n1", (-29.4, 22.14)), ("n2", (-24.98, 22.14)), ("n3", (-24.98, 26.7)), ("n4", (-20.4, 26.7)), ("comanche", (-20.4, 31.32)),
         ("drive1", (29.2, 31.32)), ("b1", (29.2, 21.8)), ("bump1", (30.08, 21.8)), ("b2", (30.08, 18.26)), ("drive2", (29.2, 18.26)), ("b3", (29.2, -11.82)), ("bump2", (29.95, -11.82)), ("b4", (29.95, -15.24)), ("drive3", (29.2, -15.24)), ("front", (29.2, -24.72))]
NAMES_, POINTS = [n for n, _ in RING], [p for _, p in RING]
BUFF = "brickTan#cfb395@0.25"  # the brick of McCoy next door, with a little more pink than the kit's buff
WIN = dict(w=3.2, h=2.2, sill=0.95, cols=4, rows=2, frame=BRONZE, deep=0.2, shelf=PRECAST, reveal=BUFF)
NARROW = dict(WIN, w=1.5, cols=2)
GLAZED = lambda L: dict(w=L - 0.34, h=3.86, sill=0.06, cols=2, rows=3, frame=BRONZE, deep=0.12, pane="clear", wall=PALE, reveal=PALE)
FRONT = (29.2 + 34.28) / 14  # one bay of the bus-loop front


def style(e, k, i, n, s0, s1):
    name = NAMES_[e]; here = lambda at: s0 <= at < s1
    if name.startswith("arc"):
        t = int(name[3:]); L = s1 - s0
        if -45 < t < 45: return dict(leaf(L / 2, 1.8, 2.5), wall=PALE) if k == 0 and t in (-10, 40) else GLAZED(L)
        if t == -90 and k == 0: return leaf(L / 2, 1.8, 2.45)
        return dict(WIN, w=1.75, cols=2) if -120 <= t <= -50 else None
    if name == "front":
        if k == 0: return leaf(29.2 + 18.41, 2.6, 2.5, reveal=PALE) if i == 10 else shut(29.2 + 27.48, 1.1) if i == 12 else NARROW if i == 13 else dict(WIN) if i else NARROW
        return NARROW if i == 13 else dict(WIN)
    if name == "end": return leaf(11.12, 1.9) if k == 0 and here(11.12) else NARROW if i in (0, 1) or k else None
    if name == "slant": return dict(WIN, w=1.7, cols=2) if i == 0 else None
    if name == "court": return leaf(4.9, 1.9) if k == 0 and here(4.9) else dict(WIN, w=2.4, cols=3)
    if name == "lawn": return leaf(7.6, 1.9) if k == 0 and here(7.6) else NARROW
    if name in ("n2", "n4") or name in ("n1", "n3"): return dict(NARROW, w=1.5) if k or name in ("n2", "n4") else None
    if name == "comanche":
        if k == 0 and i == 4: return leaf(20.4 - 0.1, 1.9)
        return dict(WIN) if i < 9 else dict(WIN) if i == 9 else None
    if name == "drive1": return dict(NARROW) if i == 1 else None
    if name == "drive2": return dict(WIN)
    if name == "bump1": return leaf(1.77, 1.9) if k == 0 else dict(NARROW, w=1.9)
    if name == "bump2": return leaf(1.71, 1.9) if k == 0 else dict(NARROW, w=1.9)
    if name == "drive3": return dict(NARROW) if i == 0 else None
    return None


pitch = {"front": FRONT}
A = h.block("A", POINTS, LEVELS, ROOF, [STONE, BUFF, BUFF], -1.3, style=style, pitch=4.5, thick=0.4, parapet=TOP - ROOF, floors=False, rooftop=None, coping=PRECAST, plinth=STONE, band=(0.07, 0.34, PRECAST))
A.rooftop = "membrane#a5574d@0.45"
FACE = {n: f for n, f in zip(NAMES_, A.facades)}
wall_at = lambda f, k, u: min((p for p in kit.panels if p.name.startswith(f"{f.name}.{k}.") and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], f.point(u)[:2]))
# Piers between the windows, red-brown brick under the upper ones, and a deep pale cornice.
for name in ("front", "comanche", "drive2", "end", "drive1", "drive3"):
    f = FACE[name]; n = max(1, round(f.length / 4.5)); w = f.length / n
    for k, (z0, z1) in enumerate(((G - 0.02, U - 0.34), (U + 0.03, T - 0.34), (T + 0.03, ROOF - 0.35))):
        for i in range(n + 1):
            u = min(max(w * i, 0.45), f.length - 0.45); a = 0.45; m = f.mesh(wall_at(f, k, u)); m.box((u - a, 0, z0), (u + a, 0.09, z1), STONE if k == 0 else BUFF, "y- z- z+")
            if k == 2: m.box((u - a - 0.04, 0, z1), (u + a + 0.04, 0.13, z1 + 0.14), PRECAST, "y-")
        for i in range(n):
            q = wall_at(f, k, w * (i + 0.5)); o = q.props.get("opening")
            if k and o and o[2] - o[0] > 3: m = f.mesh(q); m.box((w * (i + 0.5) - 1.6, 0, z0), (w * (i + 0.5) + 1.6, 0.03, z0 + 0.78), REDBROWN, "y- z-")
for e, f in enumerate(A.facades):
    if f.length < 0.5: continue
    n = max(1, round(f.length / 4.5))
    for i in range(n): f.mesh(wall_at(f, 2, f.length * (i + 0.5) / n)).sweep([(0, ROOF - 0.12), (0.12, ROOF - 0.05), (0.12, ROOF + 0.24), (0, ROOF + 0.3)], f.length * i / n, f.length * (i + 1) / n, PRECAST, f.mitre0 if i == 0 else 0, f.mitre1 if i == n - 1 else 0)
for name, us in (("front", (4.75, 31.5, 58.7)), ("comanche", (13.75, 45.3)), ("drive2", (8.8, 21.3))):  # downpipes beside a pier
    for u in us:
        for k, (z0, z1) in enumerate(((0.1, U), (U, T), (T, ROOF + 0.1))):
            m = FACE[name].mesh(wall_at(FACE[name], k, u)); m.box((u - 0.055, 0.09, z0), (u + 0.055, 0.19, z1), BRONZE, "z- z+"); m.box((u - 0.085, 0.0, z0 + 1.1), (u + 0.085, 0.2, z0 + 1.15), BRONZE)
            if k == 2: m.box((u - 0.16, 0.02, z1 - 0.2), (u + 0.16, 0.24, z1 + 0.05), BRONZE)

# ---- Floors. The gallery stands back from the glass, so that the stair has the bite to itself on all three storeys.
VOID = 3.2; X0 = 0.0
arc = {t: polar(t) for t in ARC}; edge = lambda t: (polar(t)[0] + (VOID if -45 <= t <= 45 else 0), polar(t)[1])
Y55 = round(arc[55][1], 4)  # 17.46, where the south corridor begins
HALLS = {"A": (-12.0, -1.0), "B": (6.46, Y55)}  # y of the two lecture halls, x 0 to 17.2
def bite(level):
    """The floor between the round wall and the lecture halls."""
    parts = [[(-34.28, -12.0), (-33.162, -12.0), (-33.162, arc[-125][1]), (-34.28, arc[-125][1])]]
    for t in ARC[:7]: p, q = arc[t], arc[t + 10]; parts.append([(p[0], -12.0), (q[0], -12.0), q, p])
    x = arc[-55][0]; parts += [(x, -12.0, X0, round(arc[-55][1], 4))]
    for t in ARC[7:-1]:
        open_ = level and -45 <= t < 45; g = edge if level else polar; p, q = (g(t), g(t + 10)); n = max(1, round((X0 - (p[0] + q[0]) / 2) / 4.4))
        if level and t in (-55, 45): p, q = polar(t), polar(t + 10)
        for i in range(n): a, c = i / n, (i + 1) / n; parts.append([(p[0] + (X0 - p[0]) * a, p[1]), (p[0] + (X0 - p[0]) * c, p[1]), (q[0] + (X0 - q[0]) * c, q[1]), (q[0] + (X0 - q[0]) * a, q[1])])
    y = round(arc[55][1], 4); parts += [(-29.4, 12.1, -19.57, y), [(-19.57, 12.1), (arc[55][0], y), (-19.57, y)]]
    return parts
RECTS = [(-34.28, -24.72, 29.2, -15.2), (-34.28, -15.2, 29.2, -12.0), (29.2, -15.24, 29.95, -11.82), (0, -12, 17.2, -1), (0, -1, 17.2, 6.46), (0, 6.46, 17.2, Y55), (17.2, -12, 20.13, Y55), (20.13, -12, 29.2, Y55),
         (-29.4, Y55, 29.2, 22.14), (29.2, 18.26, 30.08, 21.8), (-24.98, 22.14, 29.2, 26.7), (-20.4, 26.7, 29.2, 31.32)]
SA, SB = (-27.48, -16.7), (24.5, 23.3)  # the two closed stairs: the middle of their open edge
WA, WB = well(*SA, G, U, (0, -1)), well(*SB, G, U, (0, 1))
ROWS, RISE, DEEP, FIRST = 13, (U - G) / 14, 0.9, 3.9  # a lecture hall climbs one storey, so its back doors open on the second floor
BACK = FIRST + ROWS * DEEP
VOIDS = {"b": [WA, WB, *[(0.0, y0, BACK, y1) for y0, y1 in HALLS.values()]], "c": [WA, WB]}
HATCH = (SB[0] - 1.62, SB[1], SB[0] - 0.02, SB[1] + 3.35)
def room_floor(x, y):
    if y < -15.2: return CARPET if x < -29.75 or 15.6 < x < 24.67 else TERRAZZO if -29.75 < x < -11.61 else VINYL
    if y < -12 or x < X0 or Y55 < y < 22.0: return TERRAZZO
    if x < 17.2: return "tileFloor#a9a293@0.2" if 2 < y < 6.46 and x > 2.4 else CARPET if not -1 < y < 6.46 else TERRAZZO
    return TERRAZZO if x < 20.13 or -2.36 < x < 2.15 else VINYL
drop = lambda z, high: lambda x, y: None if (x < 0 and -12 < y < Y55) or any(w[0] < x < w[2] and w[1] < y < w[3] for w in (WA, WB)) else (z - (4.3 - high), CEIL)
def low1(x, y):  # the ceiling of the ground floor, except in the gallery and under the raked seats
    return drop(U, 3.4)(x, y)
plate(h, "f0", [*RECTS, *bite(0)], G, 0.4, "slab", 0, room_floor, None)
def inner(level): return [q for q in RECTS] + bite(level)
plate(h, "f1", inner(1), U, 0.3, "slab", 1, lambda x, y: CARPET if y < -15.2 and x > 11 else room_floor(x, y), "paint#d9d3c6@0.15", VOIDS["b"], ceiling=low1)
plate(h, "f2", inner(1), T, 0.3, "slab", 2, lambda x, y: CARPET if (y < -15.2 or (0 < x < 17.2 and not -1 < y < 6.46)) else room_floor(x, y), "paint#d9d3c6@0.15", VOIDS["c"], ceiling=lambda x, y: None if x < 17.2 and (-12 < y < -1 or 6.46 < y < Y55) and x > 0 else drop(T, 3.4)(x, y))
plate(h, "roof", inner(0), ROOF, 0.3, "steelDeck", 3, A.rooftop, "paint#d9d3c6@0.15", [HATCH], kind="roof", shown=True, ceiling=lambda x, y: None if x < 0 and -12 < y < Y55 else drop(ROOF, 3.4)(x, y))
for k, z in ((0, G), (1, U), (2, T)):  # the gallery's posts, a storey at a time
    for t in (-45, -25, 25, 45): x, y = edge(t); column(h, f"post{k}.{t}", x + 0.32, y, z, LEVELS[k + 1] - 0.3 if k < 2 else ROOF - 0.3, k, 0.19)
    for i, (x, y) in enumerate(((-5.2, -9.9), (-5.4, 14.6), (-5.2, 6.15), (-15.5, -11.9))):
        if i != 2: column(h, f"mid{k}.{i}", x, y, z, LEVELS[k + 1] - 0.3 if k < 2 else ROOF - 0.3, k, 0.19)
    column(h, f"mid{k}.9", -20.2, 20.6, z, LEVELS[k + 1] - 0.3 if k < 2 else ROOF - 0.3, k, 0.19)

# ---- The stair in the bite: four flights along the glass, from the ground to the third floor in one curve.
RS, WS, HALF = 17.0, 1.9, 11.2
TREAD, SIDE = "granite#c3b9a6@0.15", "paint#4a4037@0.15"
on = lambda t, z, r=RS: (*polar(t, r), z)
def landing(name, corners, z, storey, posts):
    names = []
    for i, (t, r) in enumerate(posts):
        x, y = polar(t, r); names.append(f"{name}.p{i}"); column(h, names[-1], x, y, G, z - 0.28, 0, 0.085, "paint#4a4037@0.15", build="steelColumn")
    p = slab4(kit, b, name, corners, z, 0.28, "slab", storey, TREAD, "paint#d9d3c6@0.15", SIDE, supports=",".join(names)); p.mesh((0, 0, 0), True); return p
m1, m2 = (G + U) / 2, (U + T) / 2
wedge = lambda t0, t1: [polar(t0, RS - WS / 2), polar(t1, RS - WS / 2), polar(t1, RS + WS / 2), polar(t0, RS + WS / 2)]
L1 = landing("sweep.l1", wedge(4 + HALF + 5, 4 + HALF), m1, 1, ((19.4, 16.2), (16.0, 17.8)))
L2 = landing("sweep.l2", [polar(4, RS - WS / 2), polar(-4, RS - WS / 2), edge(-5), edge(5)], U, 1, ((3.4, 16.2), (-3.4, 16.2), (3.0, 17.9), (-3.0, 17.9)))
L3 = landing("sweep.l3", wedge(-4 - HALF, -4 - HALF - 5), m2, 2, ((-16.0, 16.2), (-19.4, 17.8)))
TH = 4 + HALF + 5 + HALF
L4 = landing("sweep.l4", [polar(-TH, RS - WS / 2), polar(-TH - 7.6, RS - WS / 2), edge(-45), edge(-35)], T, 2, ((-32.4, 16.2), (-38.0, 16.2), (-34.2, 17.8)))
flights = [("a", TH, 4 + HALF + 5, G, m1, 0, None), ("b", 4 + HALF, 4, m1, U, 1, L1), ("c", -4, -4 - HALF, U, m2, 1, L2), ("d", -4 - HALF - 5, -TH, m2, T, 2, L3)]
for tag, t0, t1, z0, z1, st, sup in flights:
    q = b.stairs(f"sweep.{tag}", on(t0, z0), on(t1, z1), WS, st, TREAD, SIDE, under=SIDE, build="steelDeck", stringer=SIDE, supports=sup.name if sup else None)
    for o in (1, -1): glass_rail(h, f"sweep.{tag}{o}", on(t0, z0), on(t1, z1), o * (WS / 2 - 0.05), st, q.name)
for tag, t0, t1, z, sup in (("l1", 4 + HALF + 5, 4 + HALF, m1, L1), ("l3", -4 - HALF, -4 - HALF - 5, m2, L3)):
    for o, r in ((1, RS + WS / 2 - 0.05), (-1, RS - WS / 2 + 0.05)): glass_rail(h, f"sweep.{tag}{o}", on(t0, z, r), on(t1, z, r), 0, 1, sup.name)
glass_rail(h, "sweep.l2o", on(4, U, 16.1), on(-4, U, 16.1), 0, 1, L2.name); glass_rail(h, "sweep.l4o", on(-TH, T, 16.1), on(-TH - 7.6, T, 16.1), 0, 2, L4.name); glass_rail(h, "sweep.l4e", (*polar(-TH - 7.4, 16.1), T), (*edge(-44), T), 0, 2, L4.name)
for k, z in ((1, U), (2, T)):  # the edge of the galleries
    for t in range(-45, 45, 10):
        if (k == 1 and t == -5) or (k == 2 and t == -45): continue
        p, q = edge(t), edge(t + 10); glass_rail(h, f"gal{k}.{t}", (p[0] + 0.08, p[1], z), (q[0] + 0.08, q[1], z), 0, k)
    for t in (-45, 45): p, q = polar(t, 15.9), edge(t); glass_rail(h, f"gal{k}.end{t}", (p[0], p[1] + (0.08 if t > 0 else -0.08), z), (q[0], q[1] + (0.08 if t > 0 else -0.08), z), 0, k)

# ---- Rooms.
P = partitions(h)
def corridor(name, a, c, k, doors=(), flip=False, **more):
    """A wall between a corridor on its left (+y side when it runs along x) and rooms; `flip` turns that round."""
    return P(name, a, c, LEVELS[k], (LEVELS + [ROOF])[k + 1] - 0.3, k, doors, looks=CORRIDOR, dado=(not flip, flip), **more)
def cross(name, a, c, k, doors=(), **more): return P(name, a, c, LEVELS[k], (LEVELS + [ROOF])[k + 1] - 0.3, k, doors, **more)
W_, E_, N_, S_ = -33.88, 28.8, -24.32, 30.92
bay = lambda i: 29.2 - FRONT * i  # x of the pier i bays from the right end of the front
x_ = lambda x: x - W_  # metres along a wall that starts at the west end

# Ground floor, the bus-loop wing: office, stair, lobby, classrooms 104 to 106, the tutoring lab, a way out at the corner.
corridor("g.nw", (W_, -15.2), (bay(12), -15.2), 0, [door(1.6), gap(x_(SA[0]), 2.4)]); corridor("g.ne", (bay(9), -15.2), (E_, -15.2), 0, [door(1.3), door(7.8, "shut"), door(10.4), door(16.8), door(19.4), door(25.9, "shut"), door(28.5), door(34.5), door(38.9)])
for i in (13, 12, 9, 7, 5, 3, 1): cross(f"g.n{i}", (bay(i), N_), (bay(i), -15.2), 0, [door(6.4)] if i in (7, 3) else [])
# The lecture halls stand two storeys high; their upper walls are the inner walls of the second floor.
for tag, (y0, y1) in HALLS.items():
    side = -1 if tag == "A" else 1; quiet = y0 if tag == "A" else y1; other = y1 if tag == "A" else y0
    for k in (0, 1):
        z0, z1 = LEVELS[k], (LEVELS + [ROOF])[k + 1] - (0.3 if k else 0.0)
        ends = [door(1.45 if tag == "A" else 9.55, wide=1.5, panels="half")] if k == 0 else []
        P(f"hall{tag}.front{k}", (0, y0), (0, y1), z0, z1, k, ends, looks=CORRIDOR, dado=(k == 0 and tag == "B", False)); P(f"hall{tag}.c{k}", (0.08, quiet), (17.12, quiet), z0, z1, k, [door(1.7, wide=1.3)] if k == 0 else [], looks=CORRIDOR, dado=(tag == "B", tag == "A"))
        P(f"hall{tag}.p{k}", (0.08, other), (17.12, other), z0, z1, k, [door(1.7, wide=1.3)] if k == 0 and tag == "A" else [], looks=CORRIDOR, dado=(tag == "A", False))
        P(f"hall{tag}.b{k}", (17.2, y0), (17.2, y1), z0, z1, k, [door(3.2, "shut" if tag == "A" else "open", wide=1.2, panels="six")] if k == 0 else [door(1.5, wide=1.3, panels="half"), door(9.5, wide=1.3, panels="half")], looks=CORRIDOR, dado=(False, k == 0))
# Between them a passage, and behind it lifts and lavatories, the same on every storey.
for k, z in enumerate(LEVELS):
    z1 = (LEVELS + [ROOF])[k + 1] - 0.3
    P(f"core{k}.x", (0, 2.0), (0, 6.46), z, z1, k, [], looks=CORRIDOR); P(f"core{k}.n", (0.08, 2.0), (17.2, 2.0), z, z1, k, [door(4.6, "open"), door(8.7, "shut", panels="six"), door(11.2, "open"), door(15.4, "shut", panels="six")], looks=CORRIDOR, dado=(False, True)); P(f"core{k}.e", (17.2, 2.0), (17.2, 6.46), z, z1, k, [], looks=CORRIDOR, dado=(False, True))
    for x in (2.6, 8.0, 9.5, 14.4): P(f"core{k}.w{x}", (x, 2.08), (x, 6.38), z, z1, k, [])
    if k == 2: P("core2.s", (0.08, 6.46), (17.12, 6.46), z, z1, k, [door(1.7)])
# The rooms along the service drive.
for k in range(3):
    corridor(f"e{k}.c", (20.13, -12.0), (20.13, Y55), k, [door(1.4), door(8.4, "open" if k else "shut"), door(11.2), door(18.2, "shut" if k == 1 else "open"), door(21.0), door(28.0)]); corridor(f"e{k}.n", (20.13, -12.0), (E_, -12.0), k, [], flip=True); corridor(f"e{k}.s", (20.13, Y55), (E_, Y55), k, [])
    for i, y in enumerate((-2.2, 7.6)): cross(f"e{k}.x{i}", (20.13, y), (E_, y), k, [door(7.2)] if (i + k) % 2 == 0 else [])
# The Comanche wing.
corridor("g.s", (-15.89, 21.8), (E_, 21.8), 0, [door(1.4), door(7.6), door(11.2), gap(15.79, 2.6), door(19.5), door(25.6, "shut"), door(28.6), door(34.4), gap(40.39, 2.4)], flip=True)
for x, d in ((-15.89, []), (-6.87, [door(7.4)]), (-2.36, []), (2.15, []), (11.17, [door(7.4)]), (20.18, [])): cross(f"g.s{x}", (x, 21.88), (x, S_), 0, d)

# Second floor: classrooms of two bays, the seminar rooms over Comanche, the glazed study at the lawn end.
corridor("u.n", (W_, -15.2), (E_, -15.2), 1, [door(1.6), gap(x_(SA[0]), 2.4), door(10.2), door(16.2, "shut"), door(19.4), door(25.2), door(28.4), door(34.4, "shut"), door(37.6), door(43.4), door(46.6), door(52.5), door(55.6), door(61.4, "shut")])
for i in (13, 12, 10, 8, 6, 4, 2): cross(f"u.n{i}", (bay(i), N_), (bay(i), -15.2), 1, [door(6.4)] if i in (10, 4) else [])
corridor("u.s", (-20.0, 21.8), (E_, 21.8), 1, [door(1.2), door(7.2), door(10.1), door(16.0), door(19.2), door(25.0, "shut"), door(28.2), door(34.1), gap(44.5, 2.4)], flip=True)
for x, d in ((-11.38, []), (-2.36, [door(7.4)]), (6.66, []), (15.68, [door(7.4)]), (20.18, [])): cross(f"u.s{x}", (x, 21.88), (x, S_), 1, d)
# Third floor: offices in a row, a computer room, and under the skylights a reading room and the graduate desks.
corridor("t.n", (W_, -15.2), (E_, -15.2), 2, [door(1.6), gap(x_(SA[0]), 2.4), door(9.7), door(16.2, "shut"), door(18.8), door(25.3), door(27.9, "shut"), door(33.2), door(43.4), door(46.6), door(56.4), door(61.4)])
for i in (13, 12, 11, 10, 9, 8, 7, 4, 1): cross(f"t.n{i}", (bay(i), N_), (bay(i), -15.2), 2, [door(6.4)] if i in (4, 9) else [])
corridor("t.s", (-20.0, 21.8), (E_, 21.8), 2, [door(1.2), door(7.2), door(10.0), door(14.6), door(19.0, "shut"), door(23.6), door(28.2), door(34.1), gap(44.5, 2.4)], flip=True)
for x, d in ((-11.38, []), (-6.87, []), (-2.36, []), (2.15, []), (6.66, []), (15.68, [door(7.4)]), (20.18, [])): cross(f"t.s{x}", (x, 21.88), (x, S_), 2, d)
for tag, (y0, y1) in HALLS.items():
    side = tag == "A"; z = T
    P(f"top{tag}.f", (0, y0), (0, y1), z, ROOF - 0.3, 2, [door(5.5, wide=1.8, panels="half")], looks=CORRIDOR, dado=(True, False)); P(f"top{tag}.c", (0.08, y0 if side else y1), (17.12, y0 if side else y1), z, ROOF - 0.3, 2, [door(12.0)], looks=CORRIDOR, dado=(not side, side)); P(f"top{tag}.b", (17.2, y0), (17.2, y1), z, ROOF - 0.3, 2, [door(5.5, wide=1.8, panels="half")], looks=CORRIDOR, dado=(False, True))
    if side: P("topA.p", (0.08, -1.0), (17.12, -1.0), z, ROOF - 0.3, 2, [], looks=CORRIDOR, dado=(True, False))

exec(compile((HERE / "rooms.py").read_text(), "rooms.py", "exec"))
exec(compile((HERE / "outside.py").read_text(), "outside.py", "exec"))
