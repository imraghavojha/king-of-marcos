"""Woods Street garage, what stands. Three levels: one flat bay along the south side and, along West Woods Street, one long bay that slopes: people park on the ramp.
At each end a flat strip joins the two, so the way up is a loop. The upper ramp has no roof.

The model is turned a quarter against the survey: y runs from Talbot Street (west, -49) to North Comanche Street (east, 49), x from West Woods Street (north, -19) to the slope behind (south, 19).
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "landmark-matthews" / "deck"))
from core import *  # noqa: E402,F403
from parts import *  # noqa: E402,F403
from shell import *  # noqa: E402,F403

Z = [0.2, 3.5, 6.8]
XS = [-18.75, 0.0, 18.4]
YS = [round(-48.6 + 97.3 * i / 12, 3) for i in range(13)]
GREEN = "paint#2c5a41@0.35"
G = Garage(HERE, Z, XS, YS, GREEN, name="woods")
N, S, W, E = -19.15, 18.8, -49.0, 49.05  # edges of the decks: N and S are x, W and E are y
LOW, HIGH = YS[2], YS[10]
SKIN, FOOT = "brickTan#ab8560@0.25", "concrete#a39c8d@0.35"
CORE = (18.8, -3.66, 26.4, 7.31)
NW, SW, NE = (N, -43.2, -12.0, -39.6), (11.6, -43.5, S, -39.9), (N, 41.85, -15.55, E)
H = [House(G, "core", Frame(18.8, 7.31, -math.pi / 2), 10.97, 7.6, 0, 2, {"front": "door", "right": "glass", "back": "glass", "left": "solid"}, door=4.7, lifts=((6.3, 4.9, 8.5, 7.25), (8.5, 4.9, 10.7, 7.25)), roof=4.9, face="brickTan#ab8560@0.25", open_lift=(1, 1)),
     House(G, "nw", Frame(-12.0, -43.2, math.pi / 2), 3.6, 7.15, 0, 2, {"front": "door", "right": "solid", "back": "glass", "left": "solid"}, stair=1.8, door=1.8, th=0.2, roof=3.7, face="brickTan#ab8560@0.25"),
     House(G, "sw", Frame(11.6, -39.9, -math.pi / 2), 3.6, 7.2, 0, 2, {"front": "door", "right": "solid", "back": "glass", "left": "solid"}, stair=1.8, door=1.8, th=0.2, roof=3.7, face="brickTan#ab8560@0.25"),
     House(G, "ne", Frame(N, 41.85, 0.0), 3.6, 7.2, 0, 2, {"front": "door", "right": "solid", "back": "glass", "left": "glass"}, stair=1.8, door=1.8, th=0.2, roof=3.7, face="brickTan#ab8560@0.25")]
RECT = (CORE, NW, SW, NE)
IN0 = (-9.6, -2.0)  # the way in from Talbot Street, x


def rects(k): return [(0.0, W, S, E), (N, W, 0.0, LOW), (N, HIGH, 0.0, E)]


def structure():
    for k in range(3):
        blocked = lambda x, y: any(h[0] - 0.35 < x < h[2] + 0.35 and h[1] - 0.35 < y < h[3] + 0.35 for h in RECT[1:])
        for h in H:
            for x, y in h.corners(): G.column(k, x, y, 0.36, 0.36, top=None if k < 2 else Z[2] + 3.0 + SLAB)
        if k < 2:
            for x in XS:
                for y in YS:
                    if blocked(x, y): continue
                    if k == 1 and x == XS[0] and LOW < y < HIGH:  # nothing above the upper ramp: these end under it
                        if y > YS[3]: G.column(k, x, y, top=Z[1] + (Z[2] - Z[1]) * (y - LOW) / (HIGH - LOW) + 0.1)
                    else: G.column(k, x, y)
        for r in rects(k): G.deck(k, [r], list(RECT[1:]), grade=k == 0)
        for h, r in zip(H, RECT): G.deck(k, [r], h.holes(k), over="concrete#8f8b82@0.4", grade=k == 0)
        if k < 2: G.ramp(k, N, 0.0, [(y, Z[k] + (Z[k + 1] - Z[k]) * (y - LOW) / (HIGH - LOW)) for y in YS[2:11]], grade=k == 0)


BANDS = {}


def walls():
    rough = "concreteWorn#8d897e@0.4"; foot = lambda p: ",".join(G.under(-1, *p, most=2, reach=14)) or None; rise = lambda y: Z[0] + (Z[1] - Z[0]) * (y - LOW) / (HIGH - LOW)
    low = lambda y: min(G.land(N - 0.3, y), Z[0]) - 0.6
    slope_band(G, 0, N - 0.2, LOW, HIGH, -1, SKIN, foot=low); slope_band(G, 1, N - 0.2, LOW, HIGH, -1, SKIN)
    for k in range(3):
        gap = [(S + 0.2 - IN0[1], S + 0.2 - IN0[0])] if k == 0 else []; deep = 0.9 if k == 0 else None
        BANDS["w", k] = G.spandrel(k, (S + 0.2, W - 0.2), (N, W - 0.2), SKIN, low=deep, skip=gap, step=6.5); BANDS["n", k] = G.spandrel(k, (N - 0.2, W - 0.2), (N - 0.2, LOW), SKIN, low=deep)
        BANDS["s", k] = G.spandrel(k, (S + 0.2, CORE[1] - 0.4), (S + 0.2, W - 0.2), SKIN, low=deep); G.spandrel(k, (S + 0.2, E + 0.2), (S + 0.2, CORE[3] + 0.4), SKIN, low=deep)
        BANDS["e", k] = G.spandrel(k, (N + 3.8, E + 0.2), (S + 0.2, E + 0.2), SKIN, low=0.6 if k == 0 else None, high=1.45 if k == 0 else 1.07, step=6.5)
        if k: G.spandrel(k, (N - 0.2, HIGH), (N - 0.2, NE[1]), SKIN)
    G.wall("hilln", (N - 0.2, HIGH), (N - 0.2, NE[1]), Z[0] - 0.6, Z[1] - SLAB - BEAM, 0, SKIN, rough, 0.2, held=foot)
    G.wall("end", (N, HIGH), (0.0, HIGH), Z[0] - SLAB, Z[1] - SLAB - 0.02, 0, rough, rough, 0.2, held=foot, step=6.4)  # under the head of the lowest ramp
    G.wall("side", (0.0, HIGH), (0.0, LOW + 0.9), Z[0] - SLAB, lambda t: rise(HIGH - t) - 0.02, 0, rough, rough, 0.18, held=foot, step=8.2)
    for k in range(2): ramp_guards(G, k, 0.0, -1, skip=())
    G.cables(2, (N + 0.3, LOW - 0.15), (-0.4, LOW - 0.15))  # the upper ramp starts one storey below


def ground():
    verge(G, "vn", (N - 0.2, W + 10), (N - 0.2, E + 0.2), 2.9, step=6.0); verge(G, "ve", (N - 0.2, E + 0.2), (S + 0.2, E + 0.2), 2.9, step=6.0); verge(G, "vc", (N - 3.1, E + 0.2), (N - 0.2, E + 0.2), 2.9)
    apron(G, 0, (IN0[0] - 0.5, W - 5.5, IN0[1] + 0.5, W), "s")


L = 9.35  # the lane in the flat bay


def drives():
    round_ = lambda k: [(-9.2, LOW, Z[k]), (-9.2, HIGH, Z[k + 1]), (-8.6, 38, Z[k + 1]), (-4, 44.6, Z[k + 1]), (4, 44.6, Z[k + 1]), (L, 38, Z[k + 1]), (L, -36, Z[k + 1])]
    turn_ = lambda k: [(5, -44.6, Z[k]), (-4, -44.6, Z[k]), (-8.6, -38.5, Z[k])]
    out = [(-7.7, -57, G.land(-7.7, -57)), (-7.7, W, Z[0])]; into = [(-3.8, -57, G.land(-3.8, -57)), (-3.6, W, Z[0]), (-3.6, -41, Z[0]), (-5.6, -36.5, Z[0]), (-8.8, -31, Z[0])]
    G.drives["Talbot Street to the roof"] = {"points": into + round_(0)[1:] + turn_(1) + round_(1)[:-1] + [(L, -30, Z[2])]}
    G.drives["flat bay to the way out"] = {"points": [(L, 30, Z[0]), (L, -29, Z[0]), (5.5, -34.6, Z[0]), (-4, -35, Z[0]), (-8.0, -39, Z[0]), (-8.0, -46, Z[0]), (-8.0, W, Z[0]), out[0]]}
    G.drives["Ramp flat out"] = {"points": [(-9.2, -34, Z[1]), (-9.2, LOW, Z[1]), (-9.2, HIGH, Z[2]), (-9.2, 40, Z[2])], "cruise": 32}


def walks():
    for h, name in zip(H, ("core stair", "north-west stair", "south-west stair", "north-east stair")):
        F = h.F; pts = [(*F(h.door, -3.0), Z[0]), (*F(h.door, 0.9), Z[0])]
        for k in range(2):
            r = (Z[k + 1] - Z[k]) / 2 / math.tan(math.radians(34)); mid = (Z[k] + Z[k + 1]) / 2; a, b = h.stair - 0.81, h.stair + 0.81; pts += [(*F(a, 0.9), Z[k]), (*F(a, h.vs), Z[k]), (*F(a, h.vs + r + 0.8), mid), (*F(b, h.vs + r + 0.8), mid), (*F(b, 0.9), Z[k + 1])]
        G.walks[name] = pts + [(*F(h.door, 0.9), Z[2]), (*F(h.door, -3.0), Z[2])]
    G.walks["Talbot Street in, up both ramps on foot"] = [(-3.8, -56, G.land(-3.8, -56)), (-3.8, -48, Z[0]), (-4, LOW, Z[0]), (-4, HIGH, Z[1]), (-4, 37, Z[1]), (6, 37, Z[1]), (8, -36, Z[1]), (-4, -36, Z[1]), (-4, LOW, Z[1]), (-4, HIGH, Z[2]), (-4, 37, Z[2])]
    G.walks["to the horses"] = [(9, -30, Z[0]), (9, 30, Z[0]), (4, 37, Z[0]), (-4, 41, Z[0])]


def falls():
    c = G.falls; c["one column"] = {"columns": [[0, 0.0, YS[5]]], "least": 0, "most": 16}; c["two side by side"] = {"columns": [[0, 0.0, YS[5]], [0, 0.0, YS[6]]], "least": 4, "most": 60}
    c["the flat bay, row by row"] = {"columns": [[0, x, y] for y in YS[4:10] for x in (0.0, 18.4)], "apart": 0.8, "least": 40, "most": 260}


def far_and_places():
    distant(G, lambda k: [(N, W), (S, W), (S, E), (N, E)] if k < 2 else [(N, W), (S, W), (S, E), (N, E)], H, SKIN, -1.0); common_places(G, H, [("Talbot Street, level 1", (-3.8, -50.5, Z[0]))])


CUTS = [([(N - 3.0, -40.0), (N, -40.0), (N, W - 0.1), (S + 0.1, W - 0.1), (S + 0.1, E + 3.0), (N - 3.0, E + 3.0)], Z[0] - 0.4)]
CLEAR = [box(IN0[0] - 2, -62, IN0[1] + 2, W), box(N - 3.4, W - 1.5, S + 1.6, E + 3.4), box(18.0, -6.0, 28.5, 9.6)]
