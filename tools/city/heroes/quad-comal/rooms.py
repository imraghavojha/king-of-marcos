"""Psychology and philosophy, storey by storey. Runs inside model.py after everything older, so that the old panels keep their numbers.

Ground floor: the mirrors. Second: psychology. Third: philosophy. A corridor runs from end to end (y) and one into the wing (x). The shell never
had stairs; the philosophers have drawn their own conclusions from that (STAIRS below)."""
from pieces import *  # noqa: F403
from halls import switchback  # noqa: E402

TOPS = [z - 0.3 for z in (*L[1:], ROOF)]; X = Pieces(h, L, TOPS); X.low = 0.18; SAGE = "paint#6f8570@0.2"; N = Plan(X, Looks(WHITEWALL, None, None, SAGE, SAGE, "paint#4a4a46@0.2")); T = lambda k: f"comal{k}"; G = N.gap
XW, XE, XN, XV, YS, YN = -14.05, 4.05, 3.75, 17.15, -25.35, 25.95; W2, E1 = -6.08, -3.52  # inner faces of the walls; the corridor lies between W2 and E1
OFF, DUSK, NIGHT, ROSE, FERN, CLAY, HONEY, SKY, ASH, LILAC, MOSS = ("plaster#e4dccb@0.2", "plaster#5f6a80@0.2", "plaster#2e3444@0.2", "plaster#c79a92@0.2", "plaster#8fa083@0.2", "plaster#b0705a@0.2", "plaster#d3b36c@0.2", "plaster#9db7c0@0.2", "plaster#8c8a86@0.2", "plaster#a596b0@0.2", "plaster#66734f@0.2")
WOOD, PALE, DARKWOOD, CARB, CARG, CARR, CARS, LINO = "planks#8a6844@0.15", "planks#b0946c@0.15", "planks#5c4330@0.15", "carpet#46506a@0.35", "carpet#55614e@0.35", "carpet#6a3a34@0.35", "carpet#8a8070@0.35", "tileFloor#a9a598@0.2"
INK, LETTER, MIRROR = "paint#3e4a4a@0.1", "paint#e6e1d4@0.1", "steel#b4c2c6@0.03"


def note(x, y, k, side, lines, w=0.42, h=0.55, low=1.2, ink=DARK, paper=PAPER):
    m, at, f, u = X.sheet(x, y, k, side, w, h, low, paper, paper, 0.008); [X.pen(m, at, t, 0, h - 0.13 - (h - 0.1) / len(lines) * i, min(0.075, 0.6 * h / len(lines)), ink, f, w - 0.05) for i, t in enumerate(lines)]


def clock(x, y, k, side, low=2.4): X.b.clock(x, y, L[k], FACE[side], low)


def lit(x, y, k, hang=1.3, tint=SAGE, c=420, r=6.5, color="#ffdcae"): X.shade(x, y, k, T(k), hang, 0.3, tint, c, r, color)


def ring(cx, cy, k, r, n, seat, skip=(), start=0.3): X.chairs([(cx + r * math.cos(a), cy + r * math.sin(a), a - Q) for i, a in ((i, start + 2 * math.pi * i / n) for i in range(n)) if i not in skip], k, seat=seat)


def person(m, x, y, z, hh, mat, arms=0.0):
    """A small wooden figure."""
    w = hh * 0.16; m.box((x - w, y - w * 0.6, z), (x + w, y + w * 0.6, z + hh * 0.75), mat, "z-"); m.lathe([(0.0, hh * 0.76), (hh * 0.13, hh * 0.86), (0.0, hh)], (x, y, z), mat, 6)


def frame(k, cuts=(), east=(), wing=(True, True), ends=(True, True), wdoors=(), edoors=(), sd=2.0, nd=2.0):
    """Corridor walls and the cross walls that stand on the piers. `cuts` and `east` are the cross walls west and east."""
    y0, y1 = -20.9, 21.25; N.wall(k, (-6.0, y0), (-6.0, y1), [d if isinstance(d, dict) else d - y0 for d in wdoors]); N.wall(k, (-3.6, y0), (-3.6, 4.1), [d if isinstance(d, dict) else d - y0 for d in edoors if (d["at"] + y0 if isinstance(d, dict) else d) < 4.1]); N.wall(k, (-3.6, 6.3), (-3.6, y1), [d - 6.3 for d in edoors if not isinstance(d, dict) and d > 6.3])
    N.wall(k, (XW, y0), (XE, y0), [9.25]); N.wall(k, (XW, y1), (XN, y1), [9.25]); [N.wall(k, (XW, y), (-6.0, y), d) for y, d in cuts]; [N.wall(k, (-3.6, y), (XE if y < 0 else XN, y), d) for y, d in east]


def wingwalls(k, south, north, sx=8.9, nx=8.6):
    N.wall(k, (-3.6, -1.8), (4.5, -1.8)); N.wall(k, (-3.6, 4.1), (XV, 4.1), [v + 3.6 for v in south]); N.wall(k, (-3.6, 6.3), (XV, 6.3), [v + 3.6 for v in north]); N.wall(k, (-3.6, 12.2), (4.2, 12.2))
    if sx: N.wall(k, (sx, -1.55), (sx, 4.1))
    if nx: N.wall(k, (nx, 6.3), (nx, 12.05))


def lane(k, tone, lines, words):
    """The corridors: a painted line on the floor that never quite goes straight, lamps, and a question here and there."""
    z = L[k] + 0.006; m = X.on(-4.8, 0, k); pts = [(-4.8 + 0.55 * math.sin(i * 0.9 + k), -20.4 + 1.0 * i) for i in range(42)]; [m.quad((a[0] - 0.05, a[1], z), (a[0] + 0.05, a[1], z), (b_[0] + 0.05, b_[1], z), (b_[0] - 0.05, b_[1], z), tone, (0, 0, 1)) for a, b_ in zip(pts, pts[1:])]
    [X.line(-4.8, y - 1.2, -4.8, y + 1.2, k, T(k), 520, 8, light=i % 2 == 0) for i, y in enumerate((-18, -13, -8, -3, 2.6, 7.8, 13, 18))]; [X.line(x - 1.2, 5.2, x + 1.2, 5.2, k, T(k), 480, 7, light=i != 1) for i, x in enumerate((0.0, 5.0, 10.0, 15.0))]
    [X.pen(X.on(*p, k), lambda u, v, o, p=p, s_=1 if side == "e" else -1: (p[0] - s_ * (0.004 + o), p[1] - s_ * u, L[k] + v), t, 0, 2.75, 0.36, INK, (-1 if side == "e" else 1, 0, 0), 4.6) for p, side, t in words]  # the letters of the signs have no question mark


def stairhall(k):
    """Where every other house has its stairs."""
    r = Room(X, k, E1, -11.42, XE, -6.73, (HONEY, ROSE, SKY)[k]); lit(-2.4, -9.0, k, 1.3)
    if STAIRS:
        if k == 0: stairwell()
        return
    if k == 0:
        r.floor(PALE); r.hang("big", "n", 0.6, "THERE IS NO SECOND FLOOR", 0.28, 2.5, INK, 5.6); r.hang("board", "s", 0.2, 4.6, 1.4, 0.9, None, ("1. A FLOOR IS SOMETHING ONE REACHES.", "2. NOBODY HAS EVER REACHED IT.", "3. THEREFORE", "BUT WHO MOVES THE CHAIRS UP THERE"), 3)
        m = X.thing("twosteps", 2.4, -8.6, 1.5, 0.9, 0.6, k, -Q, "woodPost"); [m.box((-0.75, -0.45 + 0.3 * i, 0), (0.75, -0.15 + 0.3 * i, 0.2 * (i + 1)), PINE, "z-") for i in range(3)]; X.chairs([(-0.6, -9.6, 0), (0.4, -9.4, 0.2), (-0.1, -8.5, 0)], k, seat=CLOTHS["ochre"])
    else:
        r.floor(PALE); X.armchair(1.0, -9.0, k, 0, "green"); X.sofa(3.4, -9.0, k, -Q, "ochre"); r.hang("big", "n", 0.6, "HOW DID YOU GET UP HERE" if k == 1 else "AND NOW DOWN", 0.28, 2.5, INK, 5.0); X.rug(1.4, -9.0, k, 3.4, 2.4); X.plant(-3.0, -11.0, k, 3 + k, 1.4)


def stairwell():
    """STAIRS = True: a well and two double flights. Two old tiles a floor keep name, number and size, but only a strip of each is left
    (`outline`, convex as the game wants it); two new strips close the gaps."""
    x0, x1, y0, y1 = -0.85, 3.95, -9.9333, -6.73; by = {p.name: p for p in kit.panels}; FLOOR, CEIL, EDGE = "tileFloor#c9c2b2@0.25", "ceilingTile#e4e1da@0.1", "paint#6e6a62@0.2"
    def body(p, a, b, c, d, z): m = p.box_mesh(True); m.quad((a, b, z), (c, b, z), (c, d, z), (a, d, z), FLOOR, (0, 0, 1)); m.quad((a, b, z - 0.3), (c, b, z - 0.3), (c, d, z - 0.3), (a, d, z - 0.3), CEIL, (0, 0, -1)); m.box((a, b, z - 0.299), (c, d, z - 0.001), EDGE, "z- z+")
    for k in (1, 2):
        for i, (a, b, c, d) in ((23, (-3.1, y0, x0, -5.9667)), (24, (0.7, y1, 4.5, -5.9667))):
            p = by[f"A.f{k}.{i}"]; cx, cy = p.center[:2]; p.props["outline"] = [round(v, 4) for q in ((a, b), (c, b), (c, d), (a, d)) for v in (q[0] - cx, q[1] - cy)]; p.meshes.clear(); body(p, a, b, c, d, L[k])
            X.b.floors[:] = [f for f in X.b.floors if f[5] is not p]; X.b.floors.append((a, b, c, d, L[k], p))
        for n, (a, b, c, d) in enumerate(((x1, y0, 4.5, y1), (x0, y1, 0.7, -5.9667))): p = kit.slab(f"in.well{k}.{n}", a, b, c, d, L[k], 0.3, "slab", k); p.meshes.clear(); body(p, a, b, c, d, L[k]); X.b.floors.append((a, b, c, d, L[k], p))
        IR = {"top": "steel#4a4c50@0.2", "bars": "steel#4a4c50@0.2", "steel": True}; X.b.rail(f"in.rail{k}.0", (x0, y0 - 0.05), (x1, y0 - 0.05), L[k], k, 1.0, IR)
    for k in range(2): switchback(h, f"in.stair{k}", x0, (y0 + y1) / 2, L[k], L[k + 1], k, (1, 0), slope=33.7)


# ---------------------------------------------------------------- Ground floor
def ground():
    k, z = 0, L[0]
    frame(k, [(-15.4, []), (-10.2, []), (-4.9, []), (0.3, []), (5.5, []), (10.8, []), (16.0, [])], [(-16.3, []), (-11.5, []), (-6.65, [])], wdoors=(-18.2, -11.4, G(-7.55 + 20.9, 3.4), -1.2, 2.6, 8.0, 13.4, 18.6), edoors=(-18.6, -13.2, G(-9.2 + 20.9, 2.0), -4.2, 13.1, 14.95, 19.8)); wingwalls(k, (1.0, 11.4), (0.4, 11.0)); stairhall(k)
    lane(k, "paint#b0463a@0.15", 0, [((W2 + 0.16, 5.5), "w", "ARE YOU SURE?"), ((E1 - 0.16, -15.6), "e", "WHO IS ASKING?")]); X.seat(-4.0, -15.0, k, -Q, 2.0); X.seat(-5.6, 10.6, k, Q, 2.2); X.lockers(-3.99, 9.4, k, -Q, 8, SAGE); X.coats(-5.917, -13.4, k, "w", 5, 1.8); X.plant(16.7, 5.8, k, 2, 1.5); X.seat(6.4, 4.5, k, math.pi, 2.2); X.picture(3.4, 6.216, k, "n", "face", 0.9, 1.1, 1.2); X.picture(5.0, 6.216, k, "n", "face", 0.9, 1.1, 1.2); X.picture(6.6, 6.216, k, "n", "blot", 0.9, 1.1, 1.2)
    # The hall. The first thing one meets here is oneself
    r = Room(X, k, XW, -10.12, W2, -4.98, FERN); r.floor("tileFloor#c4bba6@0.2"); m, at, f, u = X.sheet(-9.6, -4.983, k, "n", 2.0, 2.3, 0.2, MIRROR, OAK, 0.05); r.hang("big", "n", -9.6, "KNOW THYSELF", 0.24, 2.6, INK, 3.0); r.hang("big", "s", -9.6, "OR ASK UPSTAIRS", 0.24, 2.6, INK, 3.4); X.rug(-10.0, -7.5, k, 4.6, 2.2, "carpet#5a6f5c@0.3"); X.armchair(-12.8, -9.4, k, math.pi - 0.4, "green"); X.armchair(-11.4, -9.5, k, math.pi + 0.3, "ochre"); m = X.counter(-8.4, -9.5, k, math.pi, 2.4, 0.6, 1.05, OAK); X.papers(m, 0.2, 0, 1.052, 4, 1.4, 0.3, 2); X.plant(-13.5, -5.5, k, 4, 1.6); X.lamp(-12.1, -9.75, k, T(k)); [lit(x, -7.55, k, 1.1, HONEY.replace("plaster", "paint")) for x in (-12.0, -8.4)]
    # The mirrors. Whoever sits in the armchairs sees himself. Behind the glass somebody writes down what he does. And behind that glass
    dark = r = Room(X, k, E1, 16.36, XN, 21.17, OFF); m1 = N.glass(k, (-3.6, 16.28), (XN, 16.28), (), 0.9, 2.35, 2.45, pane=(MIRROR, 1)); m2 = N.glass(k, (-3.6, 13.92), (XN, 13.92), (), 0.9, 2.1, 2.45, pane=(MIRROR, 1))
    r.floor(CARB); X.armchair(-0.9, 18.6, k, math.pi / 2 + 0.3, "wine", 0.95); X.armchair(1.5, 18.6, k, -math.pi / 2 - 0.3, "wine", 0.95); X.round(0.3, 19.6, k, 0.35, 0); X.rug(0.3, 18.7, k, 4.0, 2.8); X.lamp(3.2, 20.7, k, T(k)); r.hang("picture", "n", 0.4, "blot", 1.4, 1.1, 1.2); X.plant(3.2, 16.9, k, 8, 1.3); lit(0.3, 18.7, k, 1.0, "paint#e6e1d4@0.1", 520); note(-3.517, 17.6, k, "w", ("PLEASE WAIT", "NOBODY IS", "WATCHING"), 0.5, 0.5)
    r = Room(X, k, E1, 14.0, XN, 16.2, NIGHT); [X.armchair(-1.6 + 1.5 * i, 14.6, k, math.pi, ("green", "brown", "green")[i], 0.8) for i in range(3)]; m = X.table(3.1, 15.1, k, 0.7, 1.4, 0, OAK); X.papers(m, 0, 0, 0.742, 5, 0.4, 1.0, 4); r.hang("board", "e", 15.1, 1.5, 1.2, 1.0, None, ("14.02 COMES IN", "14.03 LOOKS ROUND", "14.04 SITS. SMILES.", "14.09 KNOWS"), 5); X.kit.light((0.2, 15.0, z + 2.2), "#ff9a6a", 90, 4, T(k)); m = X.b.above(0.2, 15.0, z); m.box((0.05, 14.9, TOPS[k] - 1.7), (0.35, 15.2, TOPS[k] - 1.55), "paint#ff8a5a@0!0.8"); m.beam((0.2, 15.05, TOPS[k] - 1.55), (0.2, 15.05, TOPS[k]), 0.012, 0.012, DARK, up=(1, 0, 0), caps=False)
    r = Room(X, k, E1, 12.28, XN, 13.84, NIGHT); X.chair(0.6, 12.8, k, math.pi, seat=CLOTHS["grey"]); m = X.table(1.7, 12.8, k, 0.7, 0.5, 0, PINE); X.papers(m, 0, 0, 0.742, 3, 0.4, 0.3, 6); X.kit.light((1.6, 13.0, z + 1.6), "#ffc27a", 60, 3, T(k)); m.lathe([(0.05, 0), (0.015, 0.03), (0.015, 0.24), (0.09, 0.26), (0.05, 0.36)], (0.2, 0.05, 0.742), "paint#ffd8a0@0!0.6", 7); note(1.7, 12.283, k, "s", ("THEY THINK", "THEY ARE THE", "OBSERVERS", "DAY 1 104"), 0.7, 0.6, 1.3); [X.thing("broom", 3.3 - 0.25 * i, 12.5, 0.12, 0.12, 1.5, k).beam((0, 0, 0.0), (0, -0.1, 1.5), 0.025, 0.025, (PINE, RED, BLUE)[i], up=(1, 0, 0)) for i in range(3)]
    [X.plate(-3.683, y, k, "e", t, GRAPH, 0.6) for y, t in ((14.0, "BROOMS"), (15.85, "OBSERVERS"), (18.7, "WAITING"))]
    # The same room as next door, only the other way up
    r = Room(X, k, XW, -4.82, W2, 0.22, ROSE); m = X.b.above(-10, -2.3, z); t = TOPS[k]; cx, cy = -10.2, -2.3
    m.quad((cx - 2.2, cy - 1.5, t - 0.008), (cx + 2.2, cy - 1.5, t - 0.008), (cx + 2.2, cy + 1.5, t - 0.008), (cx - 2.2, cy + 1.5, t - 0.008), "carpet#7a3b30@0.3", (0, 0, -1)); m.box((cx - 0.8, cy - 0.45, t - 0.46), (cx + 0.8, cy + 0.45, t - 0.4), WALNUT); [m.box((cx + a - 0.04, cy + e - 0.04, t - 0.4), (cx + a + 0.04, cy + e + 0.04, t), WALNUT, "z- z+") for a in (-0.7, 0.7) for e in (-0.35, 0.35)]
    for sx in (-1, 1):  # two armchairs on the ceiling
        q = cx + sx * 1.7; m.box((q - 0.42, cy - 0.42, t - 0.42), (q + 0.42, cy + 0.42, t - 0.1), CLOTHS["green"]); m.box((q + sx * 0.28 - 0.13, cy - 0.42, t - 0.95), (q + sx * 0.28 + 0.13, cy + 0.42, t - 0.42), CLOTHS["green"], "z+"); [m.box((q - 0.42, cy + e - 0.08, t - 0.62), (q + 0.42, cy + e + 0.08, t - 0.42), CLOTHS["green"], "z+") for e in (-0.34, 0.34)]
    m.lathe([(0.16, -0.0), (0.02, -0.04), (0.02, -1.3), (0.26, -1.3), (0.15, -1.65)][::-1], (-7.0, -0.6, t), "paint#d8b878@0.2", 8); m.box((cx - 0.3, cy - 0.12, t - 0.5), (cx - 0.05, cy + 0.12, t - 0.46), RED); m = X.on(cx, cy, k); m.beam((cx, cy, z), (cx, cy, z + 1.0), 0.03, 0.03, DARK, up=(1, 0, 0), caps=False); m.lathe([(0.02, 1.0), (0.32, 1.22), (0.3, 1.22)], (cx, cy, z), "paint#c0622f@0.15", 10); m.lathe([(0.0, 1.21), (0.28, 1.21)], (cx, cy, z), "paint#ffe6b8@0!1.0", 10); kit.light((cx, cy, z + 1.4), "#ffdcae", 520, 7, T(k))
    m, at, f, u = X.sheet(-10.2, 0.217, k, "n", 1.6, 1.1, 2.1, PAPER, WALNUT); [m.quad(*[at(a, e, 0.004) for a, e in ((x - 0.12, y0_), (x + 0.12, y0_), (x + 0.12, y0_ + hh), (x - 0.12, y0_ + hh))], mt, f) for x, y0_, hh, mt in ((-0.4, 0.4, 0.55, BLUE), (0.4, 0.4, 0.55, RED), (-0.4, 0.22, 0.14, OAK), (0.4, 0.22, 0.14, OAK))]; note(-6.083, -3.6, k, "e", ("PLEASE", "WALK ON THE", "CEILING"), 0.55, 0.5)
    # What the eye makes of it
    r = Room(X, k, XW, 0.38, W2, 5.42, ASH); r.floor("tileFloor#d8d4c8@0.15"); m = X.on(-10, 2.9, k)
    for i in range(8):
        for j in range(5): (i + j) % 2 and m.quad(*[(XW + 0.1 + (i + a) * 0.99, 0.4 + (j + e) * 1.0, z + 0.009) for a, e in ((0, 0), (1, 0), (1, 1), (0, 1))], "tileFloor#3a3c40@0.15", (0, 0, 1))
    m, at, f, u = X.sheet(-10.4, 5.417, k, "n", 2.0, 1.7, 0.8, WHITE, DARK)  # a grid whose crossings flicker
    [m.quad(at(-0.95 + 0.32 * i, 0.06 + 0.32 * j, 0.004), at(-0.69 + 0.32 * i, 0.06 + 0.32 * j, 0.004), at(-0.69 + 0.32 * i, 0.32 + 0.32 * j, 0.004), at(-0.95 + 0.32 * i, 0.32 + 0.32 * j, 0.004), DARK, f) for i in range(6) for j in range(5)]
    m, at, f, u = X.sheet(-7.6, 5.417, k, "n", 1.7, 1.7, 0.8, WHITE, DARK); [m.face([at(rr * math.cos(a), 0.85 + rr * math.sin(a), 0.003 + 0.002 * i) for a in (2 * math.pi * j / 16 for j in range(16))], (DARK, WHITE)[i % 2], f) for i, rr in enumerate((0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1))]
    m, at, f, u = X.sheet(-9.4, 0.383, k, "s", 4.2, 1.5, 0.9, WHITE, DARK); [m.quad(at(-2.0, 0.12 + 0.3 * j, 0.004), at(2.0, 0.12 + 0.3 * j, 0.004), at(2.0, 0.15 + 0.3 * j, 0.004), at(-2.0, 0.15 + 0.3 * j, 0.004), RED, f) for j in range(5)]; [m.quad(at(-1.9 + 0.3 * i + 0.1 * s_, 0.0 + 0.3 * j + 0.03, 0.005), at(-1.86 + 0.3 * i + 0.1 * s_, 0.03 + 0.3 * j, 0.005), at(-1.86 + 0.3 * i - 0.1 * s_, 0.24 + 0.3 * j, 0.005), at(-1.9 + 0.3 * i - 0.1 * s_, 0.24 + 0.3 * j, 0.005), DARK, f) for j in range(5) for i in range(13) for s_ in ((1, -1)[j % 2],)]
    for i, (u_, hh) in enumerate(((-12.6, 1.9), (-11.4, 1.5), (-10.4, 1.15), (-9.6, 0.88), (-9.0, 0.66))): m = X.thing("arch", u_, 2.9, 0.16, 1.5 * hh, hh * 1.1, k, 0, "woodPost"); [m.box((-0.08, e * 0.75 * hh - 0.09, 0), (0.08, e * 0.75 * hh + 0.09, hh * 1.1), (RED, WHITE)[i % 2], "z-") for e in (-1, 1)]; m.box((-0.08, -0.75 * hh, hh * 0.98), (0.08, 0.75 * hh, hh * 1.1), (RED, WHITE)[i % 2])  # a passage that is much shorter than it looks
    X.line(-12.6, 2.9, -8.0, 2.9, k, T(k), 620, 8)
    # Children, and those who watch how they share
    r = Room(X, k, XW, 5.58, W2, 10.72, HONEY); r.floor("carpet#5f7f8f@0.3"); X.rug(-10.6, 8.2, k, 3.4, 3.0, "carpet#b0463a@0.3", "carpet#d8c070@0.3")
    for x, y in ((-12.6, 6.8), (-8.6, 9.6)): m = X.table(x, y, k, 1.2, 0.8, 0.2, "paint#d0a63c@0.1", 0.48); [m.box((-0.45 + 0.22 * i, -0.1, 0.485), (-0.3 + 0.22 * i, 0.05, 0.485 + 0.1 * (1 + i % 3)), (RED, BLUE, GREEN, WHITE)[i], "z-") for i in range(4)]; [X.on(x, y, k).lathe([(0.0, 0.3), (0.17, 0.3), (0.12, 0.0)][::-1], (x + a, y + e, z), (BLUE, RED, GREEN)[i], 7) for i, (a, e) in enumerate(((-0.8, 0.1), (0.8, 0.0), (0.0, 0.75)))]
    r2 = random.Random(3); m = X.on(-10.6, 8.2, k); [m.box((x, y, z), (x + 0.16, y + 0.16, z + 0.16), (RED, BLUE, YELLOW, GREEN, WHITE)[i % 5], "z-") for i, (x, y) in enumerate((r2.uniform(-12, -9.4), r2.uniform(7.0, 9.4)) for _ in range(14))]; m = X.thing("tower", -10.3, 8.4, 0.5, 0.5, 1.5, k, 0.2); [m.box((-0.2 + 0.03 * (i % 2), -0.2 + 0.02 * (i % 3), 0.21 * i), (0.2, 0.2, 0.21 * i + 0.2), (RED, BLUE, YELLOW, GREEN)[i % 4]) for i in range(7)]; r.put("books", "n", -12.0, 0.17, w=2.6, high=1.1, fill="boxes", wood=PINE); r.hang("picture", "s", -10.8, "tree", 1.0, 0.8, 0.9); r.hang("picture", "s", -9.4, "face", 0.8, 0.8, 0.9); r.hang("picture", "s", -8.2, "cave", 1.0, 0.8, 0.9); note(-7.4, 10.717, k, "n", ("ONE SWEET NOW", "OR TWO LATER?"), 0.8, 0.4, 1.3); [lit(x, 8.2, k, 1.0, "paint#b0463a@0.15") for x in (-12.2, -8.8)]
    # The question of the points: five or one. The lever is polished by many hands
    r = Room(X, k, XW, 10.88, W2, 15.92, CLAY); r.floor(WOOD); m = X.table(-10.2, 13.4, k, 4.4, 1.7, 0, "canvas#6a7f56@0.4", 0.8)
    def rail(a, e): d = math.dist(a, e); s_ = (-(e[1] - a[1]) / d * 0.06, (e[0] - a[0]) / d * 0.06); [m.beam((a[0] + v * s_[0], a[1] + v * s_[1], 0.83), (e[0] + v * s_[0], e[1] + v * s_[1], 0.83), 0.02, 0.03, "steel#8a8c90@0.15", caps=False) for v in (-1, 1)]; [m.box((a[0] + (e[0] - a[0]) * i / 8 - 0.015, a[1] + (e[1] - a[1]) * i / 8 - 0.1, 0.802), (a[0] + (e[0] - a[0]) * i / 8 + 0.015, a[1] + (e[1] - a[1]) * i / 8 + 0.1, 0.815), DARKWOOD, "z-") for i in range(8)]
    rail((-2.1, -0.4), (-0.3, -0.4)); rail((-0.3, -0.4), (2.1, -0.4)); rail((-0.3, -0.4), (0.5, 0.4)); rail((0.5, 0.4), (2.1, 0.4)); m.box((-1.9, -0.52, 0.86), (-1.35, -0.28, 1.14), RED); m.box((-1.85, -0.525, 0.99), (-1.4, -0.275, 1.09), PAPER, "z- z+"); [person(m, 1.0 + 0.13 * i, -0.4, 0.84, 0.2, PINE) for i in range(5)]; person(m, 1.3, 0.4, 0.84, 0.2, WALNUT); m.beam((-0.3, -0.75, 0.8), (-0.22, -0.72, 1.2), 0.025, 0.025, "steel#c9a95c@0.08", caps=False); m.lathe([(0.0, 0.0), (0.05, 0.05), (0.0, 0.1)], (-0.22, -0.72, 1.18), RED, 7)
    r.hang("board", "s", -10.2, 5.2, 1.3, 0.9, None, ("DO NOTHING    5    I II III IIII", "PULL          1    I II III IIII I", "LEFT THE ROOM      I II"), 2); X.chairs([(-11.6, 11.7, math.pi), (-8.9, 11.7, math.pi), (-10.4, 15.2, 0)], k, seat=CLOTHS["green"]); r.put("books", "n", -8.6, 0.17, w=3.0); r.put("files", "n", -12.6, 0.3, 3); [lit(x, 13.4, k, 1.5) for x in (-11.4, -9.0)]
    # The office, where time is given out in portions of fifty minutes
    r = Room(X, k, XW, 16.08, W2, 21.17, SKY); X.desk(-11.6, 18.4, k, Q, 1.8, 0.85, on=0, seed=5); X.desk(-8.4, 17.0, k, math.pi, 1.6, 0.75, seed=9, screen=False); r.put("files", "n", -12.4, 0.3, 5); r.put("copier", "n", -9.6, 0.36); r.put("books", "s", -11.8, 0.17, w=2.4, high=1.2); X.b.cork(-7.6, 21.167, z, FACE["n"], 1.8, 1.1, 23); clock(-6.084, 20.4, k, "e", 2.4); X.plant(-13.5, 20.6, k, 7, 1.3); [X.line(x, 17.4, x, 19.8, k, T(k), 520, 7) for x in (-12.0, -8.4)]; X.chairs([(-10.0, 18.6, -Q)], k)
    # Books of the philosophers. The stove is real, the certainty is not
    r = Room(X, k, XW, 21.33, XN, YN, MOSS, "se"); r.floor(DARKWOOD); r.put("books", "s", -11.8, 0.17, w=3.6, high=2.5); r.put("books", "s", -8.0, 0.17, w=3.0, high=2.5); r.put("books", "s", 0.8, 0.17, w=4.6, high=2.5); X.rug(-10.0, 23.8, k, 4.4, 2.6, "carpet#7a3b30@0.3"); X.armchair(-11.2, 23.9, k, Q, "brown", 0.95); X.armchair(-8.8, 23.9, k, -Q, "brown", 0.95); m = X.table(-10.0, 23.8, k, 0.7, 0.7, 0, WALNUT, 0.55); [m.box((-0.28 + 0.07 * i, -0.28 + 0.07 * j, 0.552), (-0.21 + 0.07 * i, -0.21 + 0.07 * j, 0.556), (PAPER, DARK)[(i + j) % 2], "z-") for i in range(8) for j in range(8)]; m.lathe([(0.03, 0), (0.012, 0.03), (0.02, 0.1), (0, 0.13)], (0.02, 0.09, 0.556), PAPER, 6)  # one king, alone
    m = X.thing("stove", 2.9, 24.4, 0.7, 0.7, 1.1, k, -Q, "metalSheet"); m.lathe([(0.3, 0.08), (0.34, 0.15), (0.3, 0.95), (0.36, 1.0), (0.1, 1.1)], (0, 0, 0), DARK, 9); m.tube((0, 0, 1.05), (0, 0, TOPS[k] - z), 0.08, DARK, 8, caps=False); m.quad((-0.14, -0.335, 0.4), (0.14, -0.335, 0.4), (0.14, -0.325, 0.65), (-0.14, -0.325, 0.65), "paint#ff8a3a@0!1.4", (0, -1, 0)); kit.light((2.3, 24.4, z + 0.6), "#ff9a4a", 160, 5, T(k)); X.sofa(0.2, 24.6, k, 0.2, "green", 2.2); X.round(-4.4, 24.0, k, 0.8, 5, WALNUT, CLOTHS["wine"]); [lit(x, 23.8, k, 1.6, "paint#3f5a42@0.15") for x in (-10.0, -4.4)]; X.lamp(1.8, 25.4, k, T(k))
    # Sleep: five beds, and one who has slept since Tuesday
    r = Room(X, k, XW, YS, XE, -20.98, NIGHT, "nwe"); r.floor(CARB)
    for i in range(5): X.bed(-12.6 + 3.3 * i, -23.9, k, 0, ("blue", "blue", "grey", "blue", "blue")[i]); m = X.thing("reader", -11.6 + 3.3 * i, -24.6, 0.4, 0.4, 1.3, k, 0, "metalSheet"); m.box((-0.2, -0.2, 0), (0.2, 0.2, 1.3), "paint#cfcabb@0.2", "z-"); m.face([(-0.17, 0.204, 0.95), (0.17, 0.204, 0.95), (0.17, 0.204, 1.2), (-0.17, 0.204, 1.2)], DARK, (0, 1, 0)); [m.beam((-0.15 + 0.06 * j, 0.208, 1.05 + 0.05 * math.sin(j * 2 + i)), (-0.09 + 0.06 * j, 0.208, 1.05 + 0.05 * math.sin(j * 2 + 2 + i)), 0.006, 0.01, "paint#7fe08a@0!1.0", caps=False) for j in range(5)]; i % 2 == 0 and kit.light((-11.6 + 3.3 * i, -24.0, z + 1.3), "#8ab4ff", 110, 4.5, T(k))
    r.hang("big", "n", -9.0, "PLEASE DREAM QUIETLY", 0.26, 2.2, LETTER, 5.0); r.put("drawers", "n", 1.4, 0.4, 2.4, 0.7, 1.1, 6, GREY); note(-1.6, -20.983, k, "n", ("BED 3", "SINCE TUESDAY", "LET HIM"), 0.6, 0.5, 1.2)
    # Learning: pigeons, rats and first-year students
    r = Room(X, k, XW, -20.82, W2, -15.48, FERN); r.floor(LINO); m = X.table(-10.4, -18.2, k, 2.6, 1.8, 0, PINE, 0.7); rr = random.Random(8); [m.box((-1.2 + 0.4 * i, -0.8 + 0.4 * j - 0.015, 0.705), (-0.8 + 0.4 * i, -0.8 + 0.4 * j + 0.015, 0.86), WHITE, "z-") if rr.random() < 0.5 else m.box((-1.2 + 0.4 * i - 0.015, -0.8 + 0.4 * j, 0.705), (-1.2 + 0.4 * i + 0.015, -0.4 + 0.4 * j, 0.86), WHITE, "z-") for i in range(6) for j in range(4)]; m.lathe([(0.0, 0), (0.035, 0.03), (0.0, 0.06)], (0.62, 0.2, 0.71), GREY, 6); m.box((1.02, 0.6, 0.71), (1.12, 0.7, 0.76), YELLOW, "z-")
    for i in range(6): m = X.thing("cage", -12.9 + 1.0 * i, -20.4, 0.9, 0.6, 1.7, k, math.pi, "metalSheet"); [(m.box((-0.42, -0.28, 0.1 + 0.55 * j), (0.42, 0.28, 0.14 + 0.55 * j), STEEL), m.quad((-0.4, -0.285, 0.16 + 0.55 * j), (0.4, -0.285, 0.16 + 0.55 * j), (0.4, -0.285, 0.58 + 0.55 * j), (-0.4, -0.285, 0.58 + 0.55 * j), "paint#5d6460@0.2", (0, -1, 0)), [m.box((-0.36 + 0.18 * q, -0.3, 0.14 + 0.55 * j), (-0.345 + 0.18 * q, -0.285, 0.6 + 0.55 * j), STEEL, "z- z+ y+") for q in range(5)]) for j in range(3)]
    r.hang("board", "n", -10.6, 4.0, 1.3, 0.9, "graph", ("RAT 7 IS FASTER", "THAN THE DEAN"), 4); X.chairs([(-10.8, -16.8, 0)], k); X.desk(-7.4, -16.4, k, -Q, 1.4, 0.7, seed=11, screen=False, chair=False); r.lines(2, "y", T(k), 520)
    # Tell me more
    r = Room(X, k, XW, -15.32, W2, -10.28, LILAC); r.floor(CARS); X.rug(-10.4, -12.8, k, 3.6, 2.6, "carpet#5a4a6a@0.3"); m = X.thing("couch", -10.8, -11.4, 2.0, 0.85, 0.5, k, 0, "woodPost"); m.box((-1.0, -0.42, 0.18), (1.0, 0.42, 0.45), CLOTHS["wine"], "z-"); m.face([(-1.0, -0.42, 0.45), (-1.0, 0.42, 0.45), (-0.98, 0.42, 0.85), (-0.98, -0.42, 0.85)], CLOTHS["wine"], (-1, 0, 0)); m.face([(-0.45, -0.42, 0.45), (-0.45, 0.42, 0.45), (-0.98, 0.42, 0.85), (-0.98, -0.42, 0.85)], CLOTHS["wine"], (1, 0, 1)); [m.box((a - 0.03, e - 0.03, 0), (a + 0.03, e + 0.03, 0.18), WALNUT, "z- z+") for a in (-0.9, 0.9) for e in (-0.35, 0.35)]; X.armchair(-12.7, -12.2, k, Q, "brown", 0.95); X.armchair(-9.4, -13.9, k, math.pi - 0.3, "green", 0.9); X.lamp(-13.3, -11.0, k, T(k)); r.put("books", "s", -11.8, 0.17, w=3.2); r.put("books", "s", -8.0, 0.17, w=2.6, high=1.2); r.hang("picture", "n", -8.0, "blot", 1.1, 0.9, 1.2); r.hang("picture", "n", -13.0, "water", 0.9, 0.7, 1.3); X.plant(-6.7, -14.6, k, 5, 1.5); lit(-9.8, -12.8, k, 1.1, "paint#6e5a80@0.15"); clock(-6.084, -12.6, k, "e")
    # Heads: brains in jars, and a hat for each of them
    r = Room(X, k, E1, -20.82, XE, -16.38, ROSE); r.floor(LINO); r.put("books", "n", -0.2, 0.17, w=4.2, high=2.3, fill="jars", wood=OAK)
    for i in range(3): m = X.counter(-1.4 + 1.8 * i, -18.8, k, 0, 1.3, 0.7, 0.95, WALNUT, "paint#a9c0c4@0.05"); m.lathe([(0.1, 0), (0.12, 0.06), (0.02, 0.1), (0.02, 0.16)], (0, 0, 0.95), DARK, 7); [m.lathe([(0.0, -0.17), (0.17, -0.1), (0.21, 0.02), (0.15, 0.14), (0.0, 0.18)], (0.0 + 0.09 * v, 0.03 * v, 1.28), (ROSE, "paint#c98f88@0.4", CLAY)[i].replace("plaster", "paint"), 8) for v in (-1, 1)]
    r.hang("board", "s", 0.4, 3.0, 1.2, 0.9, "face", ("LEFT - SUMS", "RIGHT - SONGS", "MIDDLE - LUNCH"), 7, False); r.lines(2, "x", T(k), 460)
    # Memory: forty things on a table, one minute, then the cloth
    r = Room(X, k, E1, -16.22, XE, -11.58, DUSK); r.floor(CARG); m = X.table(0.2, -14.0, k, 3.0, 1.2, 0, OAK); rr = random.Random(14); [m.box((-1.4 + 0.36 * i, -0.45 + 0.34 * j, 0.742), (-1.4 + 0.36 * i + rr.uniform(0.06, 0.2), -0.45 + 0.34 * j + rr.uniform(0.05, 0.16), 0.742 + rr.uniform(0.03, 0.2)), rr.choice((RED, BLUE, YELLOW, GREEN, WHITE, DARK, OAK)), "z-") for i in range(8) for j in range(3)]; X.chairs([(-0.8, -15.1, math.pi), (0.8, -15.1, math.pi), (0.0, -12.9, 0)], k, seat=CLOTHS["red"]); r.put("drawers", "n", 0.4, 0.4, 3.6, 0.8, 1.2, 10, OAK); r.hang("board", "s", 0.0, 3.2, 1.2, 0.9, None, ("KEY  SPOON  CLOCK", "SPOON  STAMP  ...", "THERE WAS A CLOCK"), 9); lit(0.2, -14.0, k, 1.2); X.kit.light((2.6, -12.6, z + 2), "#ffdcae", 160, 4, T(k))
    # Waiting. It is part of the treatment
    r = Room(X, k, E1, -6.57, XE, -1.88, HONEY); r.floor(PALE); X.chairs([(-2.4 + 0.75 * i, -2.4, 0) for i in range(6)], k, seat=CLOTHS["blue"]); X.chairs([(-1.6 + 0.75 * i, -6.05, math.pi) for i in range(5)], k, seat=CLOTHS["blue"]); m = X.table(0.2, -4.2, k, 1.3, 0.7, 0.1, OAK, 0.42); X.papers(m, 0, 0, 0.422, 6, 1.0, 0.5, 8); X.coats(-1.8, -1.883, k, "n", 6, 2.0); clock(1.4, -1.883, k, "n"); r.hang("picture", "s", -0.6, "water", 1.6, 0.9, 1.3); X.plant(3.4, -2.6, k, 11, 1.6); X.drinks(3.5, -6.1, k, math.pi, "paint#5f7f6a@0.15"); lit(0.2, -4.2, k)
    # The cave: whoever sits here sees shadows, and takes them for the town
    r = Room(X, k, E1, -1.72, 8.82, 4.02, "plaster#4a3f38@0.4"); r.floor("slate#5a5048@0.3"); [X.seat(0.4 + 1.3 * i, 0.8, k, -Q, 2.8, DARKWOOD) for i in range(3)]
    m, at, f, u = X.sheet(-3.517, 1.2, k, "w", 5.0, 2.6, 0.3, "paint#d8a868@0!0.35", "paint#4a3f38@0.4", 0.02); D = "paint#241c18@0.3"  # light on the wall, and shadows in it
    for a, sc, bits in ((-1.6, 1.0, "man"), (-0.5, 1.15, "horse"), (0.7, 0.9, "man"), (1.7, 1.2, "tree")):
        q = lambda x, y: at(a + x * sc, 0.25 + y * sc, 0.006)
        if bits == "man": m.face([q(-0.13, 0), q(0.13, 0), q(0.2, 1.0), q(-0.2, 1.0)], D, f); m.face([q(0.13 * math.cos(t), 1.17 + 0.15 * math.sin(t)) for t in (math.pi * i / 4 for i in range(8))], D, f); m.face([q(0.18, 0.95), q(0.5, 1.45), q(0.44, 1.5), q(0.12, 1.0)], D, f)
        elif bits == "horse": m.face([q(-0.4, 0.5), q(0.35, 0.5), q(0.35, 0.85), q(-0.4, 0.85)], D, f); m.face([q(0.25, 0.7), q(0.4, 0.8), q(0.62, 1.25), q(0.45, 1.25)], D, f); m.face([q(0.42, 1.12), q(0.78, 1.02), q(0.78, 1.14), q(0.5, 1.3)], D, f); [m.face([q(v, 0), q(v + 0.08, 0), q(v + 0.1, 0.55), q(v - 0.02, 0.55)], D, f) for v in (-0.38, -0.2, 0.12, 0.26)]
        else: m.face([q(-0.06, 0), q(0.06, 0), q(0.05, 0.8), q(-0.05, 0.8)], D, f); m.face([q(0.38 * math.cos(t), 1.05 + 0.42 * math.sin(t)) for t in (math.pi * i / 5 for i in range(10))], D, f)
    m = X.thing("wall", 5.6, 1.2, 0.3, 3.6, 1.3, k, 0, "brick", "wall"); m.box((-0.15, -1.8, 0), (0.15, 1.8, 1.3), "fieldstone#7a6a58@0.4", "z-")
    for i, (v, t) in enumerate(((-1.3, 0), (-0.4, 1), (0.5, 0), (1.3, 2))): m.beam((0.0, v, 1.3), (0.0, v, 1.7), 0.02, 0.02, PINE, up=(1, 0, 0), caps=False); (person(m, 0, v, 1.65, 0.42, DARKWOOD) if t == 0 else m.box((-0.02, v - 0.22, 1.7), (0.02, v + 0.22, 1.95), DARKWOOD) if t == 1 else m.lathe([(0.0, 0), (0.18, 0.2), (0.0, 0.42)], (0, v, 1.65), DARKWOOD, 7))
    m = X.on(7.2, 1.2, k); m.lathe([(0.45, 0.0), (0.5, 0.18), (0.36, 0.2), (0.0, 0.12)], (7.2, 1.2, z), "fieldstone#6a6058@0.4", 9); [m.face([(7.2 + 0.24 * math.cos(a), 1.2 + 0.24 * math.sin(a), z + 0.14), (7.2 + 0.24 * math.cos(a + 1.2), 1.2 + 0.24 * math.sin(a + 1.2), z + 0.14), (7.2 + 0.05 * math.cos(a), 1.2, z + 0.75 - 0.08 * i)], ("paint#ff8a3a@0!1.6", "paint#ffc24a@0!1.6")[i % 2], (math.cos(a + 0.6), math.sin(a + 0.6), 0.3)) for i, a in enumerate(1.05 * j for j in range(6))]; kit.light((7.0, 1.2, z + 0.9), "#ff9a4a", 520, 9, T(k)); kit.light((-1.6, 1.2, z + 1.6), "#ffb468", 220, 5, T(k)); r.hang("big", "n", 5.0, "THE EXIT IS BEHIND YOU", 0.26, 2.3, "paint#d8a868@0.2", 5.4)
    # Twelve chairs in a circle, and one stays empty
    r = Room(X, k, 8.98, -1.5, 17.1, 4.02, SKY, "wn"); r.floor(CARS); ring(13.0, 1.2, k, 1.9, 12, CLOTHS["ochre"]); X.rug(13.0, 1.2, k, 2.2, 2.2, "carpet#5a6f5c@0.3"); m = X.table(13.0, 1.2, k, 0.4, 0.4, 0, OAK, 0.45); m.box((-0.12, -0.06, 0.45), (0.12, 0.06, 0.55), WHITE, "z-"); r.hang("board", "w", 1.4, 2.4, 1.2, 0.95, None, ("TODAY, ANGER", "TOMORROW,", "SORRY"), 3, False); X.plant(16.4, -0.9, k, 6, 1.5); X.plant(9.6, -0.9, k, 12, 1.2); lit(13.0, 1.2, k, 1.3, "paint#5a7f8f@0.15", 520); r.put("counter", "n", 15.0, 0.33, 2.2, 0.6, 0.9, PINE)
    # The common room, where psychology and philosophy share one kettle and nothing else
    r = Room(X, k, E1, 6.38, 8.52, 12.12, FERN); r.floor(WOOD); r.put("counter", "n", 0.2, 0.33, 4.2, 0.65, 0.92, PINE, sink=True); X.round(-1.2, 8.8, k, 0.65, 4, seat=CLOTHS["blue"]); X.round(1.6, 9.2, k, 0.65, 4, seat=CLOTHS["red"]); X.sofa(7.0, 8.0, k, -Q, "ochre", 2.2); X.armchair(5.2, 10.6, k, math.pi - 2.6, "green"); X.rug(5.2, 8.8, k, 2.6, 2.8); X.table(5.2, 8.6, k, 0.7, 1.2, 0, WALNUT, 0.42); m = X.on(0.2, 8.0, k); m.quad((0.15, 6.5, z + 0.012), (0.25, 6.5, z + 0.012), (0.25, 11.3, z + 0.012), (0.15, 11.3, z + 0.012), WHITE, (0, 0, 1)); X.drinks(8.05, 11.0, k, -Q); [lit(x, y, k) for x, y in ((-1.2, 8.8), (1.6, 9.2), (5.2, 8.8))]; note(2.6, 12.117, k, "n", ("LEFT OF THE LINE", "PSYCHOLOGY", "RIGHT - THE REST"), 0.9, 0.5, 1.4)
    # For and against
    r = Room(X, k, 8.68, 6.38, 17.1, 12.0, CLAY, "ws"); r.floor(DARKWOOD)
    for i, (x, tone, w_) in enumerate(((9.7, BLUE, "YES"), (16.0, RED, "NO"))): m = X.thing("lectern", x, 9.2, 0.7, 0.5, 1.15, k, (Q, -Q)[i]); m.box((-0.33, -0.2, 0), (0.33, 0.2, 1.0), tone, "z-"); m.quad((-0.35, -0.25, 1.0), (0.35, -0.25, 1.0), (0.35, 0.25, 1.15), (-0.35, 0.25, 1.15), OAK, (0, -0.2, 1))
    X.big(8.684, 9.2, k, "w", "YES", 0.5, 2.0, LETTER, 2.0); X.chairs([(12.2 + 0.75 * i, 7.4, math.pi) for i in range(4)] + [(11.6 + 0.75 * i, 11.0, 0) for i in range(4)], k, seat=CLOTHS["wine"]); X.rug(12.8, 9.2, k, 4.0, 1.6); lit(12.8, 9.2, k, 1.2, "paint#b0463a@0.15", 520)


exec(compile((HERE / "upper.py").read_text(), str(HERE / "upper.py"), "exec"))
for storey in (ground, minds, thoughts): storey()
lighten(X, (1, 2))
for n_, p_, t_ in (("Entrance hall", (-9.0, -7.5), "from the Quad porch; the big mirror"), ("Room with the mirror", (0.3, 17.5), "two armchairs"), ("Behind the mirror", (-2.9, 15.6), "the observers; door from the corridor"), ("Behind the observers", (-0.8, 13.2), "door marked BROOMS"), ("Upside-down room", (-8.2, -1.4), "furniture on the ceiling"), ("The cave", (4.4, 3.3), "shadows, fire behind a wall"), ("Points and lever", (-8.0, 11.7), "five or one"), ("Library of the philosophers", (-6.6, 22.6), "stove, armchairs"), ("Sleep laboratory", (-9.4, -21.8), "five beds"), ("Common room", (3.4, 7.4), "in the wing")): kit.place("Comal, ground floor", n_, (*p_, L[0]), t_)
if STAIRS: [kit.place("Comal, upper floors", n_, (-4.8, 0.0, L[k_]), "corridor") for k_, n_ in ((1, "Second floor, psychology"), (2, "Third floor, philosophy"))]
wrong_ = X.check(); print(f"  {len(wrong_)} things stand wrong"); [print("   ", w) for w in wrong_]
