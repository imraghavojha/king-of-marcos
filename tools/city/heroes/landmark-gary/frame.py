"""Edward Gary Street Garage, what stands. Six decks: a low front of four along the street, two parking bays behind it, and a round ramp at the east end that a truck can take from the street to the roof.

x runs from North Edward Gary Street (-36) to the chill plant (36), y from the path beside Sterry Hall (-20) to University Drive (20). The ground climbs from -1.9 in the south-west to 2.0 in the east.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "landmark-matthews" / "deck"))
from core import *  # noqa: E402,F403
from helix import *  # noqa: E402,F403
from parts import *  # noqa: E402,F403
from shell import *  # noqa: E402,F403

Z = [round(-1.6 + 3.23 * k, 2) for k in range(6)]
XS = [-35.5, -27.3, -20.1, -12.9, -5.7, 1.5, 8.5, 15.6, 24.0, 32.3, 35.5]
YS = [-19.0, -13.6, -5.6, 0.0, 5.6, 13.6, 19.0]
BRICK = "paint#a8452a@0.35"
G = Garage(HERE, Z, XS, YS, BRICK, strips=[2, 2, 2, 2, 2, 2, 2, 3, 3, 1], base=-3.6, name="gary")
SKIN, FRONT = "concrete#c0b498@0.35", "brickRed#a05a3c@0.3"
EDGE_X, EAST = 8.85, 32.7  # where the decks end and the ramp begins; how far levels 1 and 2 reach, behind that the hill
H = Helix(G, 20.4, 0.0, 5.5, 11.5, EDGE_X, ((8.5, -7.4), (8.5, 7.4)))
HOUSES = [House(G, "tower", Frame(-27.2, 10.7, 0.0), 9.2, 8.35, 0, 5, {"front": "door", "right": "glass", "back": "glass", "left": "glass"}, door=5.4, lifts=((4.6, 5.9, 6.85, 8.15), (6.85, 5.9, 9.0, 8.15)), roof=7.4, face="brickRed#a8593b@0.25", th=0.2, open_lift=(1, 2)),
          House(G, "east", Frame(24.4, -15.4, -math.pi / 2), 3.6, 7.2, 0, 5, {"front": "door", "right": "glass", "back": "solid", "left": "solid"}, stair=1.8, door=1.8, th=0.2, roof=3.6, face="brickRed#a8593b@0.25")]
STREET = (-13.2, -6.0)


def rects(k):
    if k == 0: return [(-35.8, -19.3, EDGE_X, 19.3), (EDGE_X, -19.3, EAST, 19.3)]
    far, near = (EAST if k == 1 else 35.8), (-35.8 if k < 4 else -27.6); return [(near, -19.3, EDGE_X, 19.3), (EDGE_X, 12.3, far, 19.3), (EDGE_X, -19.3, far, -12.3)] + ([(EAST, -12.3, 35.8, 12.3)] if k > 1 else [])


def ring(k): w, e = (-36.0 if k < 4 else -27.8), (32.9 if k < 2 else 36.0); return [(w, -19.5), (e, -19.5), (e, 19.5), (w, 19.5)]


def outside(x, y): return G.land(x if x < 32 else 36.6, max(-22.0, min(22.0, y)))


def structure():
    inside = lambda x, y, h: (lambda r: r[0] - 0.3 < x < r[2] + 0.3 and r[1] - 0.3 < y < r[3] + 0.3)(h.rect((0, 0, h.w, h.d)))
    for k in range(6):
        for h in HOUSES:
            for x, y in h.corners(): G.column(k, x, y, 0.36, 0.36, top=None if k < 5 else Z[5] + 3.0 + SLAB)
        if k < 5:
            for x in XS:
                for y in YS:
                    if any(inside(x, y, h) for h in HOUSES) or x > 9 and abs(y) < 13 and x < 33 or (x, y) == (8.5, 0.0) or k >= 3 and x < -30: continue
                    if x == 35.5 and k == 0: continue
                    if x == 35.5 and k == 1: G.column(1, x, y, top=Z[2]); continue
                    G.column(k, x, y if x != 8.5 or abs(y) != 5.6 else math.copysign(7.4, y))  # clear of the way onto the ramp
        for r in rects(k):
            G.deck(k, [r], [q for h in HOUSES for q in h.holes(k)], grade=k == 0, over="gravelRoof#8b8474@0.4" if k == 3 and r[2] < -27 else FLOOR)
    H.build()


BANDS = {}


def walls():
    door = [(0, (-36.5, STREET[0], -35.5, STREET[1]))]
    for levels in ((0, 1), (2, 3), (4, 5)):
        for (k, e), run in skin(G, ring(levels[0]), outside, SKIN, skip=door, floors=lambda k, x, y, levels=levels: k in levels).items(): BANDS[k, e] = run
    for k in range(1, 6):
        for s in (-1, 1):
            G.cables(k, *(((EDGE_X - 0.07, 7.85), (EDGE_X - 0.07, 12.35)) if s > 0 else ((EDGE_X - 0.07, -12.35), (EDGE_X - 0.07, -7.85))))
            for a, b in ((EDGE_X, 15.2), (16.0, 23.6), (24.4, 31.9)): G.cables(k, (a, s * 12.38), (b, s * 12.38))
        if k > 1: G.cables(k, (EAST + 0.07, -12.3), (EAST + 0.07, -4.2)); G.cables(k, (EAST + 0.07, -4.1), (EAST + 0.07, 4.1)); G.cables(k, (EAST + 0.07, 4.2), (EAST + 0.07, 12.3))


def ground():
    earth, walk = "gravelRoof#7d7460@0.45", "concrete#a39d90@0.4"; land = G.land
    fields(G, "gn", [(-41.6, 19.5, 36.0, 25.6)], land, walk, 3.4); fields(G, "gs", [(-41.6, -25.6, 36.0, -19.5)], land, walk, 3.4); fields(G, "gw", [(-41.6, -19.5, -36.0, STREET[0] - 0.3), (-41.6, STREET[1] + 0.3, -36.0, 19.5)], land, walk, 3.2)
    fields(G, "ge", [(32.9, -19.5, 36.0, 19.5)], lambda x, y: G.land(max(x, 34.5), y), earth, 3.2); drive_way(G, 0, (-41.6, STREET[0] - 0.3, -35.75, STREET[1] + 0.3), "w")


def drives():
    street = [(-52, -11.6, G.land(-52, -11.6)), (-42, -11.6, G.land(-42, -11.6)), (-35.6, -11.6, Z[0]), (-28.0, -11.4, Z[0]), (-22.0, -9.6, Z[0]), (0.0, -9.6, Z[0]), (4.2, -8.0, Z[0]), (6.0, -4.4, Z[0])]; off = lambda k: [(11.6, 0.4, Z[k]), (9.6, 3.2, Z[k]), (5.4, 5.2, Z[k])]
    G.drives["Edward Gary Street up the round ramp to the roof"] = {"points": street + [(9.0, -0.8, Z[0]), (11.4, 1.8, Z[0])] + H.route(8.7, 0, 5)[1:-2] + off(5) + [(2.0, 9.4, Z[5]), (-9.0, 9.4, Z[5]), (-15.6, 7.6, Z[5]), (-17.0, 2.0, Z[5]), (-17.0, -4.0, Z[5]), (-14.0, -9.2, Z[5]), (-2.0, -9.6, Z[5])], "cruise": 12, "round": 14}
    G.drives["Round ramp flat out, roof to level 1"] = {"points": [(2.4, 7.6, Z[5]), (5.4, 5.0, Z[5]), (9.4, 3.0, Z[5]), (11.5, 0.4, Z[5])] + H.route(8.9, 0, 5)[::-1][2:-1] + [(11.2, 1.8, Z[0]), (8.6, -0.8, Z[0]), (5.4, -4.6, Z[0]), (3.0, -8.6, Z[0]), (-2.0, -9.6, Z[0]), (-8.0, -9.6, Z[0])], "cruise": 16, "round": 10, "bend": 12}
    G.drives["Down the round ramp while it falls in behind"] = {**G.drives["Round ramp flat out, roof to level 1"], "bend": 10, "chase": {"after": 4, "columns": H.chase(8.9), "least": 150}}
    G.drives["Level 4, round both bays"] = {"points": [(-16.6, -4.0, Z[3]), (-14.0, -9.0, Z[3]), (-6.0, -9.6, Z[3]), (1.0, -9.4, Z[3]), (5.0, -5.6, Z[3]), (5.0, 5.6, Z[3]), (1.0, 9.4, Z[3]), (-9.0, 9.4, Z[3]), (-15.6, 7.8, Z[3]), (-16.8, 2.0, Z[3])], "cruise": 12, "round": 20}


def walks():
    for h in HOUSES:
        F = h.F; pts = [(*F(h.door, -2.0), Z[0]), (*F(h.door, 0.9), Z[0])]
        for k in range(5):
            r = (Z[k + 1] - Z[k]) / 2 / math.tan(math.radians(34)); mid = (Z[k] + Z[k + 1]) / 2; a, b = h.stair - 0.81, h.stair + 0.81; pts += [(*F(a, 0.9), Z[k]), (*F(a, h.vs), Z[k]), (*F(a, h.vs + r + 0.8), mid), (*F(b, h.vs + r + 0.8), mid), (*F(b, 0.9), Z[k + 1])]
        G.walks[f"stair {h.name}"] = pts + [(*F(h.door, 0.9), Z[5]), (*F(h.door, -2.0), Z[5])]
    G.walks["round ramp on foot"] = [(-44, -11.6, G.land(-44, -11.6)), (-35.6, -11.6, Z[0]), (0, -9.6, Z[0]), (5, -4, Z[0]), (10, 0, Z[0])] + H.route(8.5, 0, 5, 18)[1:] + [(5, 0, Z[5])]


def falls():
    c = G.falls; c["one column"] = {"columns": [[1, -5.7, 0.0]], "least": 0, "most": 20}; c["three in a row"] = {"columns": [[1, x, 0.0] for x in (-12.9, -5.7, 1.5)], "least": 3, "most": 160}


def far_and_places():
    distant(G, ring, HOUSES, SKIN, -3.4); common_places(G, HOUSES, [("North Edward Gary Street, level 1", (-38.5, -11.6, -1.6))])
    for k in range(6): G.kit.place("Round ramp", f"level {k + 1}", (10.6, 0.0, Z[k]), "level for eight metres, up to the north, down to the south")


CUTS = [([(-38.7, -22.6), (36.0, -22.6), (36.0, 22.7), (-38.7, 22.7)], Z[0] - 0.45)]
CLEAR = [box(-36.9, -20.4, 36.4, 20.4), box(-42.0, STREET[0] - 0.8, -35, STREET[1] + 0.8)]
