"""Tower garage, what stands. Four decks in the slope below Tower Hall; the top one lies level with the lane to the south, so from there it is only a car park.

Two shafts, each with a stack of single ramps. In the west one every ramp climbs to the south, in the east one to the north: whoever goes up takes them in turn and never has to turn round.
x runs from West Woods Street (-33) toward the east (32), y from the lane behind Tower Hall (-20) to North Guadalupe Street (21).
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "landmark-matthews" / "deck"))
from core import *  # noqa: E402,F403
from parts import *  # noqa: E402,F403
from shell import *  # noqa: E402,F403

Z = [-6.6, -3.6, -0.6, 2.4]
XS = [-32.3, -26.2, -14.2, -7.9, 7.9, 14.2, 25.5, 31.6]
YS = [-19.1, -13.2, -6.2, 0.8, 7.8, 14.1, 20.3]
BLUE = "paint#24507d@0.35"
G = Garage(HERE, Z, XS, YS, BLUE, strips=[2, 3, 2, 4, 2, 3, 2], base=-8.6, name="tower")
SKIN = "concrete#b5ab97@0.35"
LOW, HIGH = YS[1], YS[4]
WEST, EAST = (-14.2, LOW, -7.9, HIGH), (7.9, LOW, 14.2, HIGH)
RECTS = [(-32.65, -19.42, -6.37, 14.1), (-6.37, -19.42, 6.17, 12.3), (6.17, -19.42, 31.9, 14.35), (-26.4, 14.1, -6.37, 20.7), (6.17, 14.35, 25.72, 20.6), (-32.65, 14.1, -26.4, 15.0)]
RING = [(-32.85, -19.62), (32.1, -19.62), (32.1, 14.55), (25.92, 14.55), (25.92, 20.8), (5.97, 20.8), (5.97, 12.5), (-6.17, 12.5), (-6.17, 20.9), (-26.6, 20.9), (-26.6, 15.2), (-32.85, 15.2)]
H = House(G, "stair", Frame(-3.9, 12.5, 0.0), 7.1, 7.4, 0, 3, {"front": "door", "right": "glass", "back": "glass", "left": "glass"}, door=5.0, lifts=((4.5, 4.9, 6.85, 7.15),), roof=3.3, flat=True, face="concrete#a99f8b@0.35", th=0.2)
HALL = (-3.9, 12.3, 3.2, 19.9)
DOOR_W, DOOR_E, DOOR_S, DOOR_T = (-13.7, -6.9), (6.9, 13.7), (14.7, 23.4), (-23.4, -16.6)  # Guadalupe Street twice, the lane in the south-east on level 3, the lane in the south-west on top


def outside(x, y):
    """The ground round the walls. The survey blurs the top deck into its surroundings, so near the walls the height comes from a line a few metres out on each open side, the nearer line counting more."""
    if y < -19: return G.land(x, min(y, -20.6)) if x < 9 else G.land(max(x, 14.0), min(y, -20.6))
    if x < -37.5 or x > 35.5 or y > 27: return G.land(x, y)
    side = [(G.land(-37.5, y), x + 37.5)] if x < -26 else []
    if x > 25.5: side.append((G.land(35.5, y), 35.5 - x))
    if y > 12: side.append((G.land(max(-1.5, min(1.5, x)) if abs(x) < 6.3 else x, 27.0 if abs(x) > 6.3 else 22.0), abs(27.0 - y)))
    w = [1 / (d + 0.05) ** 2 for _, d in side]; return sum(h * q for (h, _), q in zip(side, w)) / sum(w)


def structure():
    here = lambda x, y: not (y > 15 and abs(x) > 26 or (y > 14.05 and x > 31))
    for k in range(4):
        for x, y in H.corners(): G.column(k, x, y, 0.36, 0.36, top=None if k < 3 else Z[3] + 3.0 + SLAB)
        if k < 3:
            for x in XS:
                for y in YS:
                    if here(x, y): G.column(k, x if abs(x) != 7.9 or y < 14 else math.copysign(6.45, x), y)  # clear of the doors to Guadalupe Street
        for r in RECTS: G.deck(k, [r], [WEST, EAST], grade=k == 0)
        G.deck(k, [HALL], H.holes(k), over="concrete#8f8b82@0.4", grade=k == 0)
        if k < 3:
            up = [0.0, 0.055, 0.35, 0.5, 0.65, 0.945, 1.0]; along = [HIGH, 5.5, 0.8, -2.7, -6.2, -10.9, LOW]; rise = Z[k + 1] - Z[k]
            G.ramp(k, WEST[0], WEST[2], [(y, Z[k] + rise * u) for y, u in zip(along, up)], grade=k == 0, strips=2); G.ramp(k, EAST[0], EAST[2], [(LOW + HIGH - y, Z[k] + rise * u) for y, u in zip(along, up)], grade=k == 0, strips=2)


BANDS = {}


def walls():
    skip = [(0, (DOOR_W[0], 20, DOOR_W[1], 21.5)), (0, (DOOR_E[0], 20, DOOR_E[1], 21.5)), (2, (DOOR_S[0], -20, DOOR_S[1], -19)), (3, (DOOR_T[0], -20, DOOR_T[1], -19))] + [(k, (-4.15, 12, 3.45, 13)) for k in range(4)]
    BANDS.update(skin(G, RING, outside, SKIN, skip=skip)); rough = "concreteWorn#8d897e@0.4"; foot = lambda p: ",".join(G.under(-1, *p, most=2, reach=14)) or None
    for (x0, y0, x1, y1), climb in ((WEST, -1), (EAST, 1)):
        z = lambda y, x=(x0 + x1) / 2: G.piece(0, x, y, True).z(x, y); a, b = (YS[3], LOW) if climb < 0 else (YS[2], HIGH)  # the lowest ramp lies on the ground, its sides are closed
        for u, v in zip((HIGH - 1.0, 5.5, 0.8, -6.2, -10.9), (5.5, 0.8, -6.2, -10.9, LOW)):
            u, v = (u, v) if climb < 0 else (LOW + HIGH - u, LOW + HIGH - v)
            p, q = max(u, v), min(u, v); G.wall("side", (x1, p), (x1, q), Z[0] - SLAB, lambda t, p=p: z(p - t) - 0.02, 0, rough, rough, 0.16, held=foot, step=99); G.wall("side", (x0, q), (x0, p), Z[0] - SLAB, lambda t, q=q: z(q + t) - 0.02, 0, rough, rough, 0.16, held=foot, step=99)
        end = LOW if climb < 0 else HIGH; G.wall("end", *(((x1, end), (x0, end)) if climb < 0 else ((x0, end), (x1, end))), Z[0] - SLAB, Z[1] - SLAB - 0.02, 0, rough, rough, 0.2, held=foot, step=99)
        for k in range(3): ramp_guards(G, k, x0, 1); ramp_guards(G, k, x1, -1)
        open_end = HIGH + 0.15 if climb < 0 else LOW - 0.15; G.cables(3, (x0 + 0.1, open_end), (x1 - 0.1, open_end))


def ground():
    earth, lane = "gravelRoof#7d7460@0.45", "concrete#a39d90@0.4"
    fields(G, "gw", [(-39.0, -19.62, -32.85, 27.1), (-32.85, 15.2, -26.6, 27.1)], outside, earth); fields(G, "gn", [(-26.6, 20.9, -17.0, 27.0), (-17.0, 20.9, -13.6, 31.0), (-6.17, 20.1, 5.97, 27.0), (-6.17, 27.0, -1.0, 31.0), (14.3, 20.8, 25.92, 27.0), (5.97, 20.8, 6.7, 27.0)], outside, earth, 3.2)
    fields(G, "gc", [(-6.17, 12.5, -4.1, 20.1), (3.4, 12.5, 5.97, 20.1)], outside, earth, 3.8); fields(G, "ge", [(25.92, 14.55, 32.1, 27.0)], outside, earth); fields(G, "gr", [(32.1, -19.62, 38.1, 27.0)], outside, "concrete#6b6860@0.45")
    trench = lambda x, y: Z[2] - 0.04 + min(0.0, (23.6 - x) * 0.135)
    fields(G, "gs", [(-39.0, -25.6, 13.2, -19.62)], lambda x, y: G.land(min(x, 8.0), y), lane, 3.0); fields(G, "gt", [(13.2, -23.4, 38.1, -19.62)], trench, lane, 3.0); fields(G, "gu", [(13.2, -25.6, 38.1, -23.4)], lambda x, y: G.land(x, -26.0 if y < -24 else -24.4), earth, 3.0)
    for (a, b), k in ((DOOR_T, 3), (DOOR_S, 2)): fields(G, "sill", [(a, -19.63, b, -19.41)], lambda x, y, k=k: Z[k] - 0.04, lane, 4.0)
    foot = lambda p: ",".join(G.under(-1, *p, most=1, reach=30)); G.wall("trench", (13.3, -19.7), (13.3, -23.6), -1.4, 3.3, 0, SKIN, EDGE, 0.2, held=foot); G.wall("trench", (13.2, -23.5), (30.0, -23.5), lambda t: -1.4 - t * 0.11, lambda t: 2.9 - t * 0.13, 0, SKIN, EDGE, 0.2, held=foot, step=4.2)
    apron(G, 0, (DOOR_W[0] - 0.3, 20.7, DOOR_W[1] + 0.33, 31.0), "n"); apron(G, 0, (DOOR_E[0] - 0.3, 20.6, DOOR_E[1] + 0.3, 28.0), "n")


def drives():
    """Turns are driven wide round the columns at the ends of the shafts, as one must."""
    w, e, n, aw, ae = -11.05, 11.05, 11.0, -23.5, 23.2; inn, out = 8.4, -8.4
    down_w, up_w = [(w, 10.3, Z[0]), (w, 6.0, Z[0]), (w, LOW, Z[1]), (w, -15.6, Z[1])], [(w, n, Z[2]), (w, 6.0, Z[2]), (w, LOW, Z[3]), (w, -15.6, Z[3])]
    east = lambda k: [(e, -15.6, Z[k]), (e, -11.5, Z[k]), (e, HIGH, Z[k + 1]), (e, n, Z[k + 1])]
    G.drives["North Guadalupe Street to the top and out to the lane"] = {"points": [(inn, 38, G.land(inn, 38)), (inn, 29, G.land(inn, 29)), (inn, 20.6, Z[0]), (8.6, 14.0, Z[0]), (8.8, 11.4, Z[0]), (5.8, 9.9, Z[0]), (-6.0, 9.9, Z[0]), *down_w, (-8.0, -17.2, Z[1]), (8.0, -17.2, Z[1]), *east(1),
                                                                       (14.4, 11.2, Z[2]), (ae, 10.6, Z[2]), (ae, -14.5, Z[2]), (18, -16.6, Z[2]), (-18, -16.6, Z[2]), (aw, -14.5, Z[2]), (aw, 10.6, Z[2]), (-14.6, 11.2, Z[2]), *up_w, (-14.4, -16.6, Z[3]), (aw, -14.6, Z[3]), (aw, 6.0, Z[3])], "cruise": 10, "round": 14}
    G.drives["Lane behind Tower Hall to the way out"] = {"points": [(37, -21.7, G.land(37, -21.7)), (28, -21.7, -1.2), (23.4, -21.95, Z[2]), (21.0, -21.2, Z[2]), (20.4, -18.4, Z[2]), (21.0, -14.6, Z[2]), (ae, -9.6, Z[2]), (ae, 10.0, Z[2]), (14.6, 11.0, Z[2]), *reversed(east(1)), (14.4, -16.8, Z[1]), (ae, -14.6, Z[1]), (ae, 10.6, Z[1]), (13.0, 11.2, Z[1]), (4, 9.8, Z[1]), (-5, 9.8, Z[1]), (-15.0, 11.2, Z[1]), (aw, 10.4, Z[1]), (aw, -14.6, Z[1]), (-14.4, -16.8, Z[1]), *reversed(down_w[1:]), (w, 9.8, Z[0]), (-9.2, 12.6, Z[0]), (out, 15.4, Z[0]), (out, 20.7, Z[0]), (out, 31, G.land(out, 31)), (out, 38, G.land(out, 38))], "cruise": 9, "round": 14}
    G.drives["Top deck from the lane"] = {"points": [(-21.9, -27, G.land(-21.9, -27)), (-21.9, -19.6, Z[3]), (-21.9, -14.0, Z[3]), (aw, 9.6, Z[3]), (-14, 10.8, Z[3]), (-7, 9.8, Z[3]), (7, 9.8, Z[3]), (14, 10.8, Z[3]), (ae, 9.6, Z[3]), (ae, -15, Z[3])]}
    G.drives["West ramp flat out"] = {"points": [(w, 13.6, Z[0]), (w, HIGH, Z[0]), (w, LOW, Z[1]), (w, -17.2, Z[1])], "cruise": 13}  # at 16 m/s it takes off over the crest, by 18 cm


def walks():
    h = H; F = h.F; pts = [(*F(h.door, -3.0), Z[0]), (*F(h.door, 0.9), Z[0])]
    for k in range(3):
        r = (Z[k + 1] - Z[k]) / 2 / math.tan(math.radians(34)); mid = (Z[k] + Z[k + 1]) / 2; a, b = h.stair - 0.81, h.stair + 0.81; pts += [(*F(a, 0.9), Z[k]), (*F(a, h.vs), Z[k]), (*F(a, h.vs + r + 0.8), mid), (*F(b, h.vs + r + 0.8), mid), (*F(b, 0.9), Z[k + 1])]
    G.walks["stair"] = pts + [(*F(h.door, 0.9), Z[3]), (*F(h.door, -3.0), Z[3])]
    G.walks["both ramps on foot"] = [(8.4, 34, G.land(8.4, 34)), (8.4, 18, Z[0]), (8.4, 12, Z[0]), (4, 10, Z[0]), (-11, 9.5, Z[0]), (-11, LOW - 1, Z[1]), (-9, -16, Z[1]), (11, -16, Z[1]), (11, LOW, Z[1]), (11, HIGH + 1, Z[2]), (0, 10, Z[2]), (-11, 9.5, Z[2]), (-11, LOW - 1, Z[3]), (-21.9, -13, Z[3]), (-21.9, -24, G.land(-21.9, -24))]
    G.walks["from the east lane"] = [(34, -21.6, G.land(34, -21.6)), (24, -21.6, -0.65), (19.5, -20.5, -0.6), (18.5, -16, Z[2]), (0, -16, Z[2]), (-5, -5.4, Z[2])]


def falls():
    c = G.falls; c["one column"] = {"columns": [[1, 7.9, 0.8]], "least": 0, "most": 30}; c["two side by side"] = {"columns": [[1, 7.9, 0.8], [1, 14.2, 0.8]], "least": 4, "most": 90}
    c["the west ramps, row by row"] = {"columns": [[0, x, y] for y in YS[4:0:-1] for x in (-14.2, -7.9)], "apart": 0.8, "least": 30, "most": 330}


def far_and_places():
    distant(G, lambda k: RING, [H], SKIN, -8.0); common_places(G, [H], [("North Guadalupe Street, in, level 1", (8.55, 24.0, Z[0])), ("North Guadalupe Street, out, level 1", (-8.55, 24.0, Z[0])), ("Lane behind Tower Hall, level 3", (17.5, -21.4, Z[2])), ("Lane behind Tower Hall, top", (-20, -21.5, 2.35))])


CUTS = [([(-36, -22.6), (35, -22.6), (35, 24), (-3.4, 24), (-3.4, 28.2), (-16.4, 28.2), (-16.4, 24), (-36, 24)], Z[0] - 0.45)]
CLEAR = [box(-33.4, -20.4, 32.6, 15.6), box(-27.0, 14, 26.4, 21.4), box(DOOR_W[0] - 1, 20, DOOR_W[1] + 0.5, 34), box(DOOR_E[0] - 0.5, 20, DOOR_E[1] + 1, 34)]
