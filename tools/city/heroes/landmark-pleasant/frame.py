"""Pleasant Street garage, what stands. Three decks on a corner that falls from Centennial Hall (south-east, +3.5) to Pleasant Street (north-east, -4.3): level 1 opens to Pleasant Street, level 2 to Lyndon B Johnson Drive.

One straight ramp per level, two lanes wide, in the east; both climb to the north.
x runs from LBJ Drive (-34.5) to Centennial Hall (29.3), y from the back of Comal (-27) to Pleasant Street (28.6). The corner toward the crossing (x < -21.7, y > 10.3) is cut out.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "landmark-matthews" / "deck"))
from core import *  # noqa: E402,F403
from parts import *  # noqa: E402,F403
from shell import *  # noqa: E402,F403

Z = [-2.3, 0.95, 4.1]
XS = [-33.95, -27.6, -21.3, -14.4, -7.4, -0.4, 6.6, 13.2, 20.6, 28.75]
YS = [-26.5, -21.0, -12.6, -7.4, -2.2, 5.0, 10.15, 15.4, 22.9, 28.1]
OCHRE = "paint#b9791f@0.35"
G = Garage(HERE, Z, XS, YS, OCHRE, strips=[2, 2, 2, 2, 2, 2, 2, 3, 3], base=-4.9, name="pleasant")
SKIN = "stucco#cabfa3@0.3"
LOW, HIGH = YS[2], YS[6]
SHAFT = (13.2, LOW, 20.6, HIGH)
RECTS = [(-34.3, -26.85, 29.1, 10.1), (-21.45, 10.1, 29.1, 28.4)]
RING = [(-34.5, -27.05), (29.3, -27.05), (29.3, 28.6), (-21.65, 28.6), (-21.65, 10.3), (-34.5, 10.3)]
FACE = "stucco#b9a67d@0.3"
H = [House(G, "south-east", Frame(28.85, -19.4, math.pi), 7.1, 7.2, 0, 2, {"front": "door", "right": "solid", "back": "glass", "left": "solid"}, door=5.0, lifts=((4.5, 4.75, 6.85, 6.95),), roof=4.6, face=FACE, th=0.2, open_lift=(0, 1)),
     House(G, "south-west", Frame(-28.0, -26.6, math.pi / 2), 3.6, 6.0, 0, 2, {"front": "door", "right": "solid", "back": "glass", "left": "glass"}, stair=1.8, door=1.8, th=0.2, roof=4.2, face=FACE)]
NORTH, WEST, CORNER = (-7.1, -0.7), (-20.5, -13.1), (15.8, 22.5)  # Pleasant Street on level 1; LBJ Drive and the cut-out corner on level 2


def outside(x, y): return G.land(max(-37.5, min(32.5, x)), max(-30.0, y))


def structure():
    inside = lambda x, y, h: (lambda r: r[0] - 0.3 < x < r[2] + 0.3 and r[1] - 0.3 < y < r[3] + 0.3)(h.rect((0, 0, h.w, h.d)))
    for k in range(3):
        for h in H:
            for x, y in h.corners(): G.column(k, x, y, 0.36, 0.36, top=None if k < 2 else Z[2] + 3.0 + SLAB)
        if k < 2:
            for x in XS:
                for y in YS:
                    if x < -22 and y > 11 or any(inside(x, y, h) for h in H): continue
                    G.column(k, x if x != -21.3 or y < 10.2 else -21.1, 9.8 if y == 10.15 and x < -21 else y)
        for r in RECTS: G.deck(k, [r], [SHAFT] + [q for h in H for q in h.holes(k)], grade=k == 0)
        if k < 2: rise = Z[k + 1] - Z[k]; G.ramp(k, SHAFT[0], SHAFT[2], [(LOW, Z[k]), (-10.2, Z[k] + rise * 0.059), (-2.2, Z[k] + rise * 0.4515), (5.0, Z[k] + rise * 0.805), (7.8, Z[k] + rise * 0.942), (HIGH, Z[k + 1])], grade=k == 0, strips=3)


BANDS = {}


def walls():
    skip = [(0, (NORTH[0], 28, NORTH[1], 29)), (1, (-35, WEST[0], -34, WEST[1])), (1, (-22, CORNER[0], -21, CORNER[1]))]
    BANDS.update(skin(G, RING, outside, SKIN, skip=skip)); rough = "concreteWorn#8d897e@0.4"; foot = lambda p: ",".join(G.under(-1, *p, most=2, reach=14)) or None
    x0, _, x1, _ = SHAFT; z = lambda y: G.piece(0, (x0 + x1) / 2, y, True).z(x0 + 1, y)
    for q, p in ((LOW + 1.0, -10.2), (-10.2, -7.4), (-7.4, -2.2), (-2.2, 5.0), (5.0, 7.8), (7.8, HIGH)):
        G.wall("side", (x1, p), (x1, q), Z[0] - SLAB, lambda t, p=p: z(p - t) - 0.02, 0, rough, rough, 0.16, held=foot, step=99); G.wall("side", (x0, q), (x0, p), Z[0] - SLAB, lambda t, q=q: z(q + t) - 0.02, 0, rough, rough, 0.16, held=foot, step=99)
    G.wall("end", (x0, HIGH), (x1, HIGH), Z[0] - SLAB, Z[1] - SLAB - 0.02, 0, rough, rough, 0.2, held=foot, step=99)
    for k in range(2): ramp_guards(G, k, x0, 1); ramp_guards(G, k, x1, -1)
    G.cables(2, (x0 + 0.1, LOW - 0.15), (x1 - 0.1, LOW - 0.15))


def ground():
    earth, walk, road = "gravelRoof#7d7460@0.45", "concrete#a39d90@0.4", "concrete#6b6860@0.45"; land = lambda x, y: G.land(x, y)
    fields(G, "gn", [(-21.65, 28.6, -7.4, 32.4), (-0.4, 28.6, 10.2, 32.4)], land, walk, 3.6); fields(G, "gn", [(-40.4, 32.4, 10.2, 34.4)], land, road, 4.2)
    fields(G, "gw", [(-40.4, -32.9, -34.5, -20.8), (-40.4, -12.8, -34.5, 34.4 - 2.0)], land, walk, 3.4)
    fields(G, "gc", [(-34.5, 10.3, -29.6, 32.4), (-29.6, 10.3, -21.65, 15.5), (-29.6, 22.8, -21.65, 32.4)], land, earth, 3.4)
    fields(G, "gs", [(-34.5, -32.9, 23.0, -27.05), (23.0, -31.0, 35.0, -27.05)], land, earth, 3.6); fields(G, "ge", [(29.3, -27.05, 35.0, 13.0)], land, earth, 3.4)
    drive_way(G, 0, (NORTH[0] - 0.3, 28.35, NORTH[1] + 0.3, 34.4), "n"); drive_way(G, 1, (-40.4, WEST[0] - 0.3, -34.25, WEST[1] + 0.3), "w"); drive_way(G, 1, (-29.6, CORNER[0] - 0.3, -21.4, CORNER[1] + 0.3), "w")


def drives():
    e, r, n, s, w = 24.6, 17.0, 19.1, -17.0, -25.0; up = lambda k: [(17.4, 17.2, Z[k]), (19.4, 19.2, Z[k]), (22.8, 18.6, Z[k]), (e, 14.6, Z[k]), (e, 8.0, Z[k]), (e, -13.0, Z[k]), (21.2, s, Z[k]), (r, -15.6, Z[k]), (r, LOW, Z[k]), (r, HIGH, Z[k + 1]), (r, 14.6, Z[k + 1])]
    G.drives["Pleasant Street to the top"] = {"points": [(-5.7, 41, G.land(-5.7, 41)), (-5.7, 34, G.land(-5.7, 34)), (-5.8, 28.5, Z[0]), (-6.0, 21.6, Z[0]), (-4.4, 18.8, Z[0]), (0.5, 18.6, Z[0]), (15.0, n, Z[0]), *up(0)[:-1], (r, 13.6, Z[1]), *up(1), (r - 3.0, n, Z[2]), (-13.5, n, Z[2]), (-17.9, 15.4, Z[2]), (-17.9, 5.0, Z[2]), (-14, 1.4, Z[2]), (4.0, 1.4, Z[2])], "cruise": 11, "round": 20}
    G.drives["LBJ Drive to the cut-out corner"] = {"points": [(-46, -18.8, G.land(-46, -18.8)), (-41, -18.8, G.land(-41, -18.8)), (-34.4, -18.9, Z[1]), (-26.0, -18.9, Z[1]), (-20.0, -17.6, Z[1]), (6.4, s, Z[1]), (9.9, -13.4, Z[1]), (9.9, 15.0, Z[1]), (5.0, 20.8, Z[1]), (-21.5, 20.9, Z[1]), (-29.7, 20.9, G.land(-29.7, 20.9)), (-35, 20.9, G.land(-35, 20.9))], "cruise": 8, "round": 20}
    G.drives["Up the ramp flat out"] = {"points": [(r, -20.0, Z[0]), (r, LOW, Z[0]), (r, HIGH, Z[1]), (r, 22.0, Z[1])], "cruise": 12}


def walks():
    for h in H:
        F = h.F; pts = [(*F(h.door, -2.4), Z[0]), (*F(h.door, 0.9), Z[0])]
        for k in range(2):
            r = (Z[k + 1] - Z[k]) / 2 / math.tan(math.radians(34)); mid = (Z[k] + Z[k + 1]) / 2; a, b = h.stair - 0.81, h.stair + 0.81; pts += [(*F(a, 0.9), Z[k]), (*F(a, h.vs), Z[k]), (*F(a, h.vs + r + 0.8), mid), (*F(b, h.vs + r + 0.8), mid), (*F(b, 0.9), Z[k + 1])]
        G.walks[f"stair {h.name}"] = pts + [(*F(h.door, 0.9), Z[2]), (*F(h.door, -2.4), Z[2])]
    G.walks["in from Pleasant Street, out to LBJ Drive"] = [(-5.7, 38, G.land(-5.7, 38)), (-5.7, 28.5, Z[0]), (-5.6, 20, Z[0]), (10, 19, Z[0]), (24, 18, Z[0]), (24, -14, Z[0]), (17, -15, Z[0]), (17, LOW, Z[0]), (17, HIGH, Z[1]), (10, 13, Z[1]), (10, -16, Z[1]), (-28, -18.7, Z[1]), (-34.4, -18.7, Z[1]), (-41, -18.7, G.land(-41, -18.7))]


def falls():
    c = G.falls; c["one column"] = {"columns": [[0, -14.4, -7.4]], "least": 0, "most": 20}; c["three in a row"] = {"columns": [[0, x, -7.4] for x in (-14.4, -7.4, -0.4)], "least": 3, "most": 80}
    c["the ramp, pair by pair from its foot"] = {"columns": [[0, x, y] for y in YS[2:7] for x in (13.2, 20.6)], "apart": 0.8, "least": 15, "most": 220}


def far_and_places():
    distant(G, lambda k: RING, H, SKIN, -5.0); common_places(G, H, [("Pleasant Street, level 1", (-5.7, 31.0, G.land(-5.7, 31))), ("LBJ Drive, level 2", (-37.5, -18.8, 1.2)), ("The corner at the crossing, level 2", (-26, 20.9, 1.6))])


CUTS = [([(-37.5, -30), (32.1, -30), (32.1, 27), (10.2, 27), (10.2, 31.5), (-37.5, 31.5)], Z[0] - 0.45)]
CLEAR = [box(-35.3, -28.0, 30.2, 11.0), box(-22.5, 9, 30.2, 29.4), box(-41, WEST[0] - 0.5, -34, WEST[1] + 0.5), box(-37, CORNER[0] - 0.5, -21, CORNER[1] + 0.5), box(NORTH[0] - 0.5, 28, NORTH[1] + 0.5, 34)]
