"""Pleasant Street garage in use. A garage for visitors: most cars stood near the two ways in; the strip along the slope in the south was always the last to fill, and the horses have it now."""
from frame import *
from paint import *
from paint import H as H_
from use import *
from frame import H  # the houses, not paint's heights


def row(k, line, side, lines, a, b, along, free=()):
    """Bays between the columns of one line, so that no column stands in a bay."""
    q = [v for v in lines if a - 0.01 <= v <= b + 0.01]
    for u, v in zip(q, q[1:]):
        if not any(c < (u + v) / 2 < d for c, d in free): bays(G, k, line, side, u, v, wide=2.5, along=along)


def driving():
    for k in range(3):
        row(k, -26.7, 1, XS, -21.3, 20.7, "x", [(-21.4, -7.0)] if k == 0 else ()); row(k, -7.6, -1, XS, -21.3, 6.6, "x"); row(k, -7.2, 1, XS, -21.3, 6.6, "x"); row(k, 9.95, -1, XS, -14.4, 6.6, "x"); row(k, 10.35, 1, XS, -14.4, 6.6, "x")
        row(k, 28.25, -1, XS, -21.3, 28.8, "x", [(-7.5, -0.3)] if k == 0 else ()); row(k, -34.15, 1, YS, -12.6, 10.2, "y"); bays(G, k, 28.95, -1, 17.9, 22.9)
        for x in (-16.0, 0.0): arrow(G, k, x, 20.6, 0); arrow(G, k, x, 17.6, 180); arrow(G, k, x, -15.4, 180); arrow(G, k, x, -18.6, 0)
        for y in (-7.0, 4.0): arrow(G, k, 22.7, y, 90); arrow(G, k, 26.6, y, -90)
        for x, y, d in ((-10.5, 1.4, 0), (-24.4, -4.0, 90), (9.9, 4.0, -90)): arrow(G, k, x, y, d)
        for h in H: [bar(G, k, h.F(h.door - 1.2 + 0.6 * i, -0.4), h.F(h.door - 1.2 + 0.6 * i, -2.0), 0.32, WHITE) for i in range(5)]
        if k < 2: words(G, k, 18.8, LOW + 3.0, f"TO LEVEL {k + 2}", 0.55, 90, 3.2); arrow(G, k, 18.8, LOW + 5.2, 90); arrow(G, k, 15.0, HIGH - 2.4, -90); [bar(G, k, (16.9, LOW + 1.5 + 3 * i), (16.9, LOW + 3.0 + 3 * i), 0.12, YELLOW) for i in range(7)]
    words(G, 0, -2.4, 26.4, "STOP", 0.8, 90, 2.0); words(G, 1, -31.4, -15.0, "STOP", 0.8, 180, 2.0); [hatch(G, k, -27.3, -26.5, -25.4, -21.6) for k in range(3)]


def worn():
    for k in (0, 1): tyres(G, k, turn(20.8, HIGH + 0.4, 3.7, 178, 92, 8)); tyres(G, k, turn(20.8, LOW - 0.3, 3.7, 182, 268, 8)); tyres(G, k, turn(-17.6, 15.4, 3.6, 92, 178, 7)) if k else None
    tyres(G, 2, turn(13.2, HIGH + 0.6, 4.0, 4, 86, 8)); tyres(G, 2, [(8, 19.0), (0, 18.6), (-8, 19.3), (-14, 19.0)], 0.26); tyres(G, 1, [(-30, -18.6), (-24, -17.8), (-14, -17.2), (-4, -17.0)]); tyres(G, 0, turn(-2.0, 22.4, 3.4, 184, 262, 7))
    grate(G, 0, -7.0, -0.8, 28.0)
    for k in range(3):
        for i, (x, y) in enumerate(((-21.3, -12.6), (-0.4, 5.0), (6.6, 22.9), (-14.4, -21.0), (20.6, 15.4))): drain(G, k, x + 0.9, y + 0.5); (pipe(G, k, x, y, side=(1, 0)) if k < 2 and (i + k) % 2 else None)
    for k, x, y in ((0, -11.0, 2.0), (0, 3.2, -17.4), (0, 24.0, -2.0), (1, -18.0, 7.6), (1, 9.8, 19.4), (1, -24.0, -7.0), (0, -30.4, -5.0)): leak(G, k, x, y, k + int(x))
    for i, (x, y, r, s, t) in enumerate(((-10.0, 1.6, 2.0, 1.9, 0.1), (2.0, -17.4, 1.7, 1.8, 0.0), (24.6, 1.0, 1.5, 1.7, 1.5), (-24.6, 2.4, 1.6, 1.5, 1.4), (10.0, 13.0, 1.2, 1.7, 1.2), (12.0, 19.6, 1.0, 1.6, 0.3))): blot(G, 2, x, y, r * 1.35, STAIN, H_["stain"], 14, i + 40, s, t); blot(G, 2, x, y, r, WATER, H_["water"], 14, i, s, t)
    blot(G, 0, -5.4, 26.0, 0.9, WATER, H_["water"], 13, 3, 1.7, 0.2); blot(G, 1, -32.0, -18.8, 1.0, WATER, H_["water"], 13, 4, 1.8, 0.1); blot(G, 1, 16.6, LOW - 1.4, 0.9, WATER, H_["water"], 13, 5, 1.8, 0.1); blot(G, 0, 3.4, -23.4, 1.1, STAIN, H_["stain"], 13, 6, 1.6, 0.4)
    for i, (k, a, b) in enumerate(((0, (-20, -1), (-6, 4)), (0, (7, 21), (20, 16)), (0, (-30, -16), (-12, -20)), (1, (-13, 18), (2, 22)), (1, (21, -10), (28, 3)), (1, (-6, -4), (6, 1)), (2, (-33, -14), (-15, -19)), (2, (-20, 13), (-2, 17)), (2, (0, -15), (12, -20)), (2, (21, 4), (28, -8)), (2, (-28, 7), (-15, 2)))): crack(G, k, a, b, i + 20, i % 3 != 1)
    for i, (k, x, y) in enumerate(((0, 28.2, 27.6), (0, -33.4, -12.9), (1, -20.8, 27.6), (1, 20.9, -26.0), (2, 28.2, 27.6), (2, -20.8, 27.7), (2, -33.5, 9.4), (0, 21.1, -26.1), (2, 21.1, -26.1), (0, 12.6, LOW + 0.8), (1, 12.6, HIGH - 0.8))): drift(G, k, x, y, 0.75, 20, i + 60)
    for i, (k, x, y) in enumerate(((0, 2.0, 24.4), (1, -29.0, -14.0), (2, 23.0, -16.0), (0, 22.6, -16.6))): paper(G, k, x, y, 8, 1.1, i + 30)


def lights():
    dead = {(0, -17.8, 1.4): True, (0, 9.9, -16.8): "hanging", (1, -3.9, 19.15): True, (1, -24.4, 1.4): True, (0, -30.8, 1.4): True}
    for k in range(2):
        for j, y in enumerate((-16.8, 1.4, 19.15)):
            for i, x in enumerate((-30.8, -24.4, -17.8, -10.9, -3.9, 3.1, 9.9, 16.9, 24.6)):
                if x < -22 and y > 11 or x == 16.9 and y == 1.4: continue
                strip(G, k, x, y, f"l{k}", along="x", lit=(i + j + k) % 2 == 0, dead=dead.get((k, x, y), False), radius=12, candela=900)
        for x, y in ((24.6, -9.9), (24.6, 7.6), (-10.9, -24.2), (9.9, 25.5)): strip(G, k, x, y, f"l{k}", along="x", lit=y != 25.5, radius=11, candela=900)
    for x, y, d in ((-3.9, 10.15, ((0, 1), (0, -1))), (-10.9, -7.4, ((0, 1), (0, -1))), (-33.6, -2.2, ((1, 0),)), (28.4, 15.4, ((-1, 0),)), (28.4, -9.0, ((-1, 0),)), (3.0, 27.7, ((0, -1),))): mast(G, 2, x, y, "roof", d)


def signs():
    for k in range(2):
        hang(G, k, 16.9, LOW - 1.0, f"UP TO LEVEL {k + 2}", (0, -1), 3.4, both="SLOW"); hang(G, k, 24.6, -13.4, "STAIRS  LIFTS", (0, 1), 3.0, "paint#241c10@0.1", f"LEVEL {k + 1}"); hang(G, k, 9.9, 15.9, "EXIT  PLEASANT ST" if k == 0 else "EXIT  LBJ DRIVE", (0, -1), 3.3, "paint#241c10@0.1", f"LEVEL {k + 1}"); hang(G, k, -24.4, -12.0, "STAIRS", (0, 1), 2.4, "paint#241c10@0.1", f"LEVEL {k + 1}")
    lettering(BANDS[2, 2], 17.7, Z[2] - 0.1, "PLEASANT STREET GARAGE", 0.62, "paint#5b4218@0.2", 6.6); lettering(BANDS[1, 2], 17.7, Z[1] + 0.05, "LEVEL 1   IN", 0.5, "paint#5b4218@0.2", 4.6)
    lettering(BANDS[2, 5], 10.2, Z[2] + 0.36, "LEVELS 2-3", 0.55, "paint#5b4218@0.2", 5.0); lettering(BANDS[2, 1], 18.0, Z[2] - 0.1, "PLEASANT STREET GARAGE", 0.62, "paint#5b4218@0.2", 5.4)
    for k, x, y, s, e in ((0, -21.3, -7.4, -1, 0), (0, 13.2, -2.2, -1, 0), (0, 6.6, 10.15, 1, 1), (1, -21.3, -7.4, -1, 1), (1, 20.6, -2.2, 1, 0), (1, 6.6, 10.15, 1, 0)): fire_box(G, k, x, y, (s, 0), bool(e))


def left():
    entrance(G, 0, Frame(-3.9, 28.6, math.pi), 3.2, (True, False), lift=0.12); entrance(G, 1, Frame(-34.5, -16.8, -math.pi / 2), 3.7, (False, True), lift=0.3); entrance(G, 1, Frame(-21.65, 19.15, -math.pi / 2), 3.35, (True, True), lift=0.32)
    for k in (0, 1): pay(G, k, 27.6, -18.95, math.pi); pay(G, k, 26.7, -18.95, math.pi, k == 1)
    camp(G, 0, -31.3, 6.9, math.pi, "in the corner of level 1 that lies deepest in the slope"); trolley(G, 0, -26.6, 8.6, 2.6); trolley(G, 0, 19.4, -24.6, 0.4, True); trolley(G, 1, 12.0, 26.6, 1.0); trolley(G, 2, -32.9, -13.6, 2.9)
    for x, y, l, t in ((-9.6, 22.4, 0, 0), (-10.9, 21.9, 0, 0), (-12.6, 22.8, 1, 0.5)): cone(G, 1, x, y, bool(l), t)
    B = lambda i, a, b, n: a + (b - a) * (i + 0.5) / n
    for k, x, y, way, model, flags, note in ((0, B(1, -14.4, -7.4, 3), 25.6, 90, "crossover", 0, ""), (0, B(1, 6.6, 13.2, 3), 25.6, 271, "midsize20", 0, ""), (0, B(1, -0.4, 6.6, 3), 13.0, 90, "economy", 1, "looted"), (0, B(1, -21.3, -14.4, 3), -4.6, 269, "hatch90", 0, ""), (0, B(1, -0.4, 6.6, 3), -10.2, 92, "truck10", 0, ""),
                                            (1, -31.5, -6.0, 1, "suv00", 0, ""), (1, B(1, -7.4, -0.4, 3), 7.3, 90, "midsize00", 0, ""), (1, B(1, -14.4, -7.4, 3), 13.0, 268, "compact10", 0, ""), (1, B(1, -7.4, -0.4, 3), -24.1, 91, "estate", 1, "looted"), (1, 26.3, 21.1, 180, "minivan", 0, ""),
                                            (2, B(1, -0.4, 6.6, 3), 7.3, 270, "fullsize90", 0, ""), (2, B(1, -14.4, -7.4, 3), -4.6, 89, "coupe", 0, ""), (2, -31.5, B(1, -2.2, 5.0, 3), 0, "truck90", 0, ""), (2, B(1, 13.2, 20.6, 3), 25.6, 90, "boxcar", 8, "burnt"), (2, B(1, -21.3, -14.4, 3), -24.1, 272, "crossover", 1, "looted")): G.car(k, x, y, way % 360, model, flags, note, False)


def army():
    stable(G, 0, Frame(-14.4, -24.75, math.pi), 5, "five, in the bays along the slope on the lowest level, where it is dry"); bed(G, 0, -2.0, -25.8, 0.0, WOOL, 0, SET); bed(G, 0, -2.2, -24.5, 0.06, BLUECLOTH, 1, SET); crate(G, 0, -4.4, -25.4, 0.2, True)
    lookout(G, 2, Frame(-18.0, 26.0, 0.0), "over the crossing of Lyndon B Johnson Drive and Pleasant Street")
    sacks(G, 2, -33.3, -17.4, math.pi / 2, 2.6); brazier(G, 2, -32.4, -15.1, 560); flag(G, 2, -33.6, -19.4, math.pi / 2); stakes(G, 1, -32.6, -13.4, 0.08); G.kit.place("Occupation: set `occupied`", "Guard over LBJ Drive", (-32.2, -17.4, Z[2]), "sacks and a fire on the top deck")


def everything(): driving(); worn(); columns(G); lights(); signs(); left(); army()
