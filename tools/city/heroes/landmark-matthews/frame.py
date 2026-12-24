"""Matthews garage, what stands: six decks in a hill that falls 12 m, five ramps on top of each other in the middle bay, and the walls in the ground.

Deck 0 opens on Matthews Street in the west, deck 2 on Student Center Drive in the north. Both lie level with their streets, as the survey has them.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / "deck"))
from core import *  # noqa: E402,F403
from parts import *  # noqa: E402,F403

Z = [-2.75, 1.2, 5.25, 8.37, 11.49, 14.6]
XS = [-27.1, -9.0, 9.0, 29.7]
YS = [round(-42.8 + 85.7 * i / 11, 3) for i in range(12)]
MAROON = "paint#6e1f2c@0.35"
G = Garage(HERE, Z, XS, YS, MAROON, name="matthews")
W, E, S, N = -27.5, 30.15, -43.2, 43.3  # the edge of the decks
LOW, HIGH = YS[2], YS[9]  # where every ramp begins and ends
SKIN = "stucco#b9ab92@0.3"  # cast panels the colour of the campus

SW, NW, NE = (-27.5, -43.2, -21.4, -35.0), (-27.5, 35.0, -20.9, 43.2), (25.4, 29.2, 33.9, 43.3)  # the three stair houses

HOUSES = [House(G, "sw", Frame(SW[2], SW[3], math.pi), 6.1, 8.2, 0, 5, {"front": "door", "right": "glass", "back": "glass", "left": "solid"}, roof=6.0),
          House(G, "nw", Frame(NW[0], NW[1], 0.0), 6.6, 8.2, 1, 5, {"front": "door", "right": "solid", "back": "glass", "left": "glass"}, roof=6.0),
          House(G, "ne", Frame(NE[0], NE[3], -math.pi / 2), 14.1, 8.5, 2, 5, {"front": "door", "right": "glass", "back": "glass", "left": "solid"}, door=5.4, lifts=((7.7, 5.9, 10.0, 8.3), (10.0, 5.9, 12.3, 8.3)), roof=5.6, open_lift=(0, 3))]


def core_holes(k):
    return [SW] + ([NW] if k else []) + ([NE] if k > 1 else [])


def standing(k):
    """Where columns stand on deck k."""
    for x in XS:
        for j, y in enumerate(YS):
            if k == 0 and (j > 7 or x > 20): continue
            if k == 1 and (j == 11 or (x > 20 and j > 4)): continue
            if any(h[0] - 0.3 < x < h[2] + 0.3 and h[1] - 0.3 < y < h[3] + 0.3 for h in core_holes(k)): continue
            yield x, y


def rects(k):
    mid = [(-9.0, S, 9.0, LOW), (-9.0, HIGH, 9.0, N)]
    if k == 0: return [(W, S, -9.0, YS[7]), (-9.0, S, 9.0, LOW), (9.0, YS[1], 27.2, YS[7])]
    if k == 1: return [(W, S, -9.0, 40.7), (-9.0, S, 9.0, LOW), (-9.0, HIGH, 9.0, 40.7), (9.0, S, E, YS[4]), (9.0, YS[4], 27.2, 40.7)]
    return [(W, S, -9.0, N), *mid, (9.0, S, E, N)]


def corners(k):
    """The corners of the stair houses carry deck k as well."""
    for i, (x0, y0, x1, y1) in enumerate((SW, NW, NE)):
        first = (0, 1, 2)[i]
        if k < first: continue
        for x, y in ((x0 + 0.2, y0 + 0.2), (x1 - 0.2, y0 + 0.2), (x1 - 0.2, y1 - 0.2), (x0 + 0.2, y1 - 0.2)): yield x, y


def structure():
    for k in range(6):
        if k < 5:
            for x, y in standing(k): G.column(k, x, y)
            if k == 0:
                for y in YS[1:8]: G.column(0, 26.95, y)  # half columns in the wall that holds the hill
            if k == 1:
                for y in YS[8:10]: G.footing(1, 26.8, y)
            for x, y in corners(k): G.column(k, x, y, 0.4, 0.4)
        else:  # the corners go on to carry the roofs of the stair houses
            for x, y in corners(k): G.column(k, x, y, 0.4, 0.4, top=Z[5] + 3.6 + SLAB)
        for r in rects(k):
            if k == 1 and r[1] < YS[7] < r[3] and r[2] != 9.0:  # south of here deck 0 lies underneath, north of here the hill
                G.deck(k, [(r[0], r[1], r[2], YS[7])], core_holes(k)); G.deck(k, [(r[0], YS[7], r[2], r[3])], core_holes(k), grade=True)
            else: G.deck(k, [r], core_holes(k), grade=k == 0 or (k == 1 and r[1] > 0))
        for h, r in zip(HOUSES, (SW, NW, NE)):  # the lobbies, with the wells of stairs and lifts
            if h.first <= k <= h.last: G.deck(k, [r], h.holes(k), over="concrete#8f8b82@0.4", grade=k == h.first)
        if k < 5: G.ramp(k, -9.0, 9.0, [(y, Z[k] + (Z[k + 1] - Z[k]) * (y - LOW) / (HIGH - LOW)) for y in (YS[2:10] if k else YS[2:10])])


def in_the_ground():
    """Walls that hold the hill back, and the plinth where the ground falls away."""
    foot = lambda k: lambda p: ",".join(G.under(k, *p, most=2, reach=14)) or None
    rough, face = "concreteWorn#8d897e@0.4", "concrete#9a9488@0.35"
    G.wall("hill0e", (27.2, YS[1]), (27.2, YS[7]), Z[0] - SLAB, Z[1] - SLAB, 0, rough, rough, held=foot(-1))
    G.wall("hill0s", (9.0, YS[1]), (27.2, YS[1]), Z[0] - SLAB, Z[1] - SLAB, 0, rough, rough, held=foot(-1))
    G.wall("hill0c", (9.0, S), (9.0, YS[1]), Z[0] - SLAB, Z[1] - SLAB, 0, rough, rough, held=foot(-1))
    for a, b in ((W, -9.16), (9.16, 27.2)): G.wall("hill0n", (b, YS[7]), (a, YS[7]), Z[0] - SLAB, Z[1] - SLAB, 0, rough, rough, held=foot(-1))
    G.wall("hill1e", (27.2, YS[4]), (27.2, 40.7), Z[1] - SLAB, Z[2] - SLAB, 1, rough, rough, held=foot(0))
    G.wall("hill1j", (27.2, YS[4]), (E, YS[4]), Z[1] - SLAB, Z[2] - SLAB, 1, rough, rough, held=foot(0))
    G.wall("hill1n", (27.2, 40.7), (-20.9, 40.7), Z[1] - SLAB, Z[2] - SLAB, 1, rough, rough, held=foot(0))
    rise = lambda y: Z[0] + (Z[1] - Z[0]) * (y - LOW) / (HIGH - LOW)
    for s in (-1, 1):  # the lowest ramp lies on the ground: a wall closes its side as far as deck 0 goes, and holds deck 1's ground beyond
        a, b = (s * 9.08, LOW + 1.0), (s * 9.08, YS[7]); a, b = (a, b) if s < 0 else (b, a); y = (lambda t: LOW + 1.0 + t) if s < 0 else (lambda t: YS[7] - t)
        G.wall("side0", a, b, Z[0] - SLAB, lambda t, y=y: rise(y(t)) - 0.02, 0, rough, rough, 0.16, held=foot(-1), step=8)
        a, b = (s * 9.0, YS[7]), (s * 9.0, HIGH); a, b = (a, b) if s < 0 else (b, a); y = (lambda t: YS[7] + t) if s < 0 else (lambda t: HIGH - t)
        G.wall("side1", b, a, lambda t, y=y, l=HIGH - YS[7]: rise(y(l - t)) - 0.4, Z[1] - SLAB, 1, rough, rough, 0.2, held=foot(0), step=8)
    def plinth(name, a, b, k, step=7.9):
        l = math.dist(a, b); at = lambda t: (a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l); top = Z[k] - SLAB - BEAM
        n = max(1, round(l / step))
        for i in range(n):
            t0, t1 = l * i / n, l * (i + 1) / n; ground = min(G.land(*at(t)) for t in (t0, (t0 + t1) / 2, t1))
            if ground < top - 0.02: G.wall(name, at(t0), at(t1), ground - 0.5, top, 0, face, rough, 0.3, held=foot(k - 1), step=99)
    plinth("pw0", (-27.7, S), (-27.7, YS[7]), 0); plinth("pw1", (-27.7, YS[7]), (-27.7, 34.8), 1); plinth("ps0", (9.0, -43.4), (-27.7, -43.4), 0); plinth("ps1", (30.35, -43.4), (9.0, -43.4), 1)
    plinth("pe1", (30.35, YS[4]), (30.35, -43.4), 1); plinth("pe2", (30.35, 29.0), (30.35, YS[4]), 2)


IN0, IN2 = (YS[6] + 0.35, YS[7] - 0.35), (-1.6, 6.2)  # the two ways in: y on the west side, x on the north side


BANDS = {}


def guards():
    for k in range(6):
        if k == 0: G.spandrel(0, (-27.7, -35.0), (-27.7, YS[7]), SKIN, skip=[(IN0[0] + 35.0, IN0[1] + 35.0)]); G.spandrel(0, (9.0, -43.4), (-21.4, -43.4), SKIN)
        else:
            BANDS['w', k] = G.spandrel(k, (-27.7, -35.0), (-27.7, 35.0), SKIN); G.spandrel(k, (30.35, -43.4), (-21.4, -43.4), SKIN)
            G.spandrel(k, (30.35, 29.2 if k > 1 else YS[4]), (30.35, -43.4), SKIN)
        if k > 1: BANDS['n', k] = G.spandrel(k, (-20.9, 43.5), (25.4, 43.5), SKIN, skip=[(IN2[0] + 20.9, IN2[1] + 20.9)] if k == 2 else [])
    for k in range(5):
        for s in (-1, 1): G.curb(k, s * 9.0, YS[3] if k else YS[7] if k == 0 else YS[3], YS[8], -s, k) if k else None
    for k in range(1, 6):
        for s in (-1, 1):
            for a, b in zip(YS[3 if k < 5 else 2:9], YS[4 if k < 5 else 3:9]):  # open where the ramp is a step away
                if k == 1 and a > YS[6]: continue
                if k < 5 or a >= LOW: G.cables(k, (s * 9.18, a + 0.36), (s * 9.18, b - 0.36))
        if k == 5: G.cables(5, (-8.7, LOW - 0.15), (8.7, LOW - 0.15))


def drives():
    """Lines for deck/drive.ts: into the garage, up all ramps, once round and out again."""
    e, w, south, north = 18.6, -18.3, -33.0, 35.0
    up = lambda k, x: [(0, LOW, Z[k]), (0, HIGH, Z[k + 1]), (0, north - 3, Z[k + 1]), (x, north - 3, Z[k + 1]), (x, south + 3, Z[k + 1]), (0, south + 3, Z[k + 1])]
    start = [(-40, 5.8, G.land(-40, 5.8)), (-27.6, 5.8, Z[0]), (w, 5.8, Z[0]), (w, south + 3, Z[0]), (0, south + 3, Z[0])]
    spiral = start + [p for k in range(5) for p in up(k, w if k % 2 else e)]
    G.drives["Matthews Street to the roof"] = {"points": spiral}
    G.drives["Student Center Drive to Matthews Street"] = {"points": [(0.2, 58, G.land(0.2, 58)), (0.2, 43.4, Z[2]), (0.2, 36, Z[2]), (0, 27.3, Z[2]), (0, LOW, Z[1]), (0, south + 3, Z[1]), (w, south + 3, Z[1]), (w, 32, Z[1]), (0, 32, Z[1]), (0, HIGH, Z[1]), (0, LOW, Z[0]), (0, south + 3, Z[0]), (w, south + 3, Z[0]), (-17, 0, Z[0]), (-15.4, 5, Z[0]), (-16.6, 9.9, Z[0]), (-40, 9.9, G.land(-40, 9.9))]}
    G.drives["Roof, round both sides"] = {"points": [(e, south + 3, Z[5]), (e, north - 3, Z[5]), (w, north - 3, Z[5]), (w, south + 3, Z[5]), (12, south + 3, Z[5])]}
    G.drives["Ramp flat out"] = {"points": [(0, -38, Z[3]), (0, LOW, Z[3]), (0, HIGH, Z[4]), (0, 36, Z[4])], "cruise": 32}


def cuts():
    ramp = Z[0] + (Z[1] - Z[0]) * (YS[7] - LOW) / (HIGH - LOW)
    return [([(-27.6, -43.3), (9.0, -43.3), (9.0, -37.9), (30.1, -37.9), (30.1, 14.6), (-27.6, 14.6)], Z[0] - 0.4), (box(-11.9, 14.6, 11.9, 30.2), ramp - 0.55), (box(-27.6, -14.5, 30.1, 43.6), Z[1] - 0.4), (box(-30.4, 32.6, -18.0, 46.1), Z[1] - 0.4), (box(-10.0, 36.0, 33.9, 43.4), Z[2] - 0.4)]


def verge(name, a, b, wide, material="gravelRoof#8a7f6b@0.4", step=4.0, lift=0.05):
    """Ground put back beside a wall in the hill, at its surveyed height. a to b runs along the wall with the open side on the left."""
    l = math.dist(a, b); d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); n = (-d[1], d[0]); k = max(1, round(l / step)); out = []
    for i in range(k):
        t0, t1 = l * i / k, l * (i + 1) / k; q = [(a[0] + d[0] * t + n[0] * o, a[1] + d[1] * t + n[1] * o) for t, o in ((t0, 0), (t1, 0), (t1, wide), (t0, wide))]; h = [G.land(*p) + lift for p in q]; mid = sum(h) / 4; along, across = (h[1] + h[2] - h[0] - h[3]) / 4, (h[2] + h[3] - h[0] - h[1]) / 4
        c = [(*p, mid + along * e + across * f) for p, (e, f) in zip(q, ((-1, -1), (1, -1), (1, 1), (-1, 1)))]; m0 = (sum(p[0] for p in q) / 4, sum(p[1] for p in q) / 4)
        p = G.tilted(G.id(name), c, 0.3, "slab", 1, supports=",".join(G.under(0, *m0, most=1, reach=40) or G.under(-1, *m0, most=1, reach=40)), need=0.1, health=2500); m = Sloped(p, False); m.face(c, material, (0, 0, 1)); low = [(x, y, z - 0.45) for x, y, z in c]
        for j in range(4): e = (j + 1) % 4; m.face([c[j], c[e], low[e], low[j]], material, (c[j][0] + c[e][0] - 2 * m0[0], c[j][1] + c[e][1] - 2 * m0[1], 0))
        out.append((p, m, c))
    return out


def ground():
    verge("ve", (30.35, 28.9), (30.35, -17.6), 2.9); verge("vn", (-6.5, 43.5), (IN2[0] - 0.4, 43.5), 3.2, step=2.5); verge("vn", (IN2[1] + 0.4, 43.5), (25.4, 43.5), 3.2)
    for x0, y0, x1, y1, z0, z1, kind in ((-33.6, IN0[0] - 0.6, -27.5, IN0[1] + 0.6, None, Z[0], "w"), (IN2[0] - 0.4, 43.2, IN2[1] + 0.4, 47.4, Z[2], None, "n")):  # concrete aprons at the two ways in
        n = 3
        for i in range(n):
            if kind == "w": ya, yb = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; ym = (ya + yb) / 2; h = G.land(x0, ym) + 0.03; c = [(x0, ya, h), (x1, ya, z1), (x1, yb, z1), (x0, yb, h)]
            else: xa, xb = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; xm = (xa + xb) / 2; h = G.land(xm, y1) + 0.03; c = [(xa, y0, z0), (xb, y0, z0), (xb, y1, h), (xa, y1, h)]
            p = G.tilted(G.id("apron"), c, 0.3, "slab", 0 if kind == "w" else 2, supports=G.under(-1 if kind == "w" else 1, (c[0][0] + c[1][0]) / 2, (c[0][1] + c[2][1]) / 2, most=1, reach=40)[0], need=0.1, health=3000); m = Sloped(p, False); m.face(c, "concrete#a29d90@0.35", (0, 0, 1)); low = [(x, y, z - 0.5) for x, y, z in c]
            for j in range(4): e = (j + 1) % 4; m.face([c[j], c[e], low[e], low[j]], EDGE, (c[j][0] + c[e][0] - c[0][0] - c[2][0], c[j][1] + c[e][1] - c[0][1] - c[2][1], 0))


def walks():
    """Routes for walk.ts, on foot: from both streets up every stair, and over the ramps."""
    for h, name in zip(HOUSES, ("south-west stair", "north-west stair", "north-east stair")):
        F, k = h.F, h.first; pts = [(*F(h.door, -3.0), Z[k]), (*F(h.door, 0.9), Z[k])]
        for k in range(h.first, h.last):
            r = (Z[k + 1] - Z[k]) / 2 / math.tan(math.radians(34)); mid = (Z[k] + Z[k + 1]) / 2; a, b = h.stair - 0.81, h.stair + 0.81; pts += [(*F(a, 0.9), Z[k]), (*F(a, h.vs), Z[k]), (*F(a, h.vs + r + 0.8), mid), (*F(b, h.vs + r + 0.8), mid), (*F(b, 0.9), Z[k + 1])]
        G.walks[name] = pts + [(*F(h.door, 0.9), Z[5]), (*F(h.door, -3.0), Z[5])]
    G.walks["Matthews Street in, up the first ramp, out to Student Center Drive"] = [(-38, 5.8, G.land(-38, 5.8)), (-27, 5.8, Z[0]), (-18, 4, Z[0]), (-18, -33, Z[0]), (4, -33, Z[0]), (4, LOW, Z[0]), (4, HIGH, Z[1]), (4, 34, Z[1]), (-12, 34, Z[1]), (-12, -33, Z[1]), (-4, -33, Z[1]), (-4, LOW, Z[1]), (-4, HIGH, Z[2]), (-0.3, 36, Z[2]), (-0.3, 52, G.land(-0.3, 52))]
    G.walks["to the horses"] = [(4, -34, Z[0]), (18, -30, Z[0]), (18, 2, Z[0])]; G.walks["lookouts"] = [(0, 36, Z[5]), (-12, 30, Z[5]), (-21, 23.6, Z[5]), (-12, 20, Z[5]), (-12, -33, Z[5]), (12, -34, Z[5]), (22.6, -36.6, Z[5])]


def falls():
    """What fall.ts shoots away."""
    c = G.falls; c["one column"] = {"columns": [[2, -9, YS[5]]], "least": 0, "most": 30}; c["two side by side"] = {"columns": [[2, -9, YS[5]], [2, -9, YS[6]]], "least": 6, "most": 170}
    c["the ramps fall in from below, one row after the other"] = {"columns": [[2, x, y] for y in YS[2:9] for x in (-9, 9)], "apart": 0.8, "least": 80, "most": 560}
    c["a corner of the roof"] = {"columns": [[4, 29.7, YS[1]], [4, 29.7, YS[2]]], "least": 3, "most": 40}


def far_and_places():
    ring = lambda k: [] if k == 0 else [(W, S), (E, S), (E, N), (W, N)] if k > 1 else [(W, S), (E, S), (E, YS[4]), (27.2, YS[4]), (27.2, 40.7), (W, 40.7)]
    distant(G, ring, HOUSES, SKIN, -7.0)
    common_places(G, HOUSES, [("Matthews Street, level 1", (-29.5, 5.8, Z[0])), ("Student Center Drive, level 3", (-0.3, 45.0, Z[2]))])


CLEAR = [box(-39.5, 2.5, -27.5, 13.0), box(-4.0, 43.0, 8.6, 53.0), box(-31.0, -46.5, 34.0, 46.0)]
