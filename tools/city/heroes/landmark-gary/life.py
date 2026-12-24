"""Edward Gary Street Garage in use. The town's garage for the Square: the lower levels were full of people who came to eat, and theirs are the cars that stayed. The round ramp is the only way for a car between the levels."""
from frame import *
from paint import *
from paint import H as H_
from use import *
from frame import H  # the round ramp, not paint's heights

GRATE = "paint#4d5250@0.35"


def row(k, line, side, lines, a, b, along, free=()):
    q = [v for v in lines if a - 0.01 <= v <= b + 0.01]
    for u, v in zip(q, q[1:]):
        if not any(c < (u + v) / 2 < d for c, d in free): bays(G, k, line, side, u, v, wide=2.5, along=along)


def driving():
    for k in range(6):
        row(k, -19.15, 1, XS, -20.1, 8.5, "x", [(-20, 1.4)] if k == 0 else ()); row(k, -0.2, -1, XS, -12.9, 1.5, "x"); row(k, 0.2, 1, XS, -12.9, 1.5, "x"); row(k, 19.15, -1, XS, -12.9, 8.5, "x")
        if k in (1, 2): row(k, -35.6, 1, YS, -13.6, 13.6, "y")
        elif k == 0: row(k, -35.6, 1, YS, -5.6, 13.6, "y")
        else: row(k, -27.4, 1, YS, -13.6, 5.6, "y")
        for x in (-10.0, -1.0): arrow(G, k, x, -8.2, 180); arrow(G, k, x, -11.2, 0); arrow(G, k, x, 8.2, 0); arrow(G, k, x, 11.2, 180)
        arrow(G, k, -17.6, 2.0, -90); arrow(G, k, 5.4, -3.0, 90); words(G, k, 5.0, 1.0, "SLOW", 0.9, 0, 2.6); bar(G, k, (8.6, -6.8), (8.6, 6.8), 0.3, WHITE)
        for h in HOUSES: [bar(G, k, h.F(h.door - 1.2 + 0.6 * i, -0.4), h.F(h.door - 1.2 + 0.6 * i, -1.8), 0.32, WHITE) for i in range(5)]
        hatch(G, k, 10.0, 13.0, 15.0, 18.8) if k in (1, 3) else None; hatch(G, k, 16.4, -18.8, 21.4, -13.2) if k in (2, 4) else None
    words(G, 0, -31.0, -7.8, "STOP", 0.8, 180, 2.0)
    for t in range(5): H.arrow(t, 60, 7.1); H.arrow(t, 205, 7.1); H.arrow(t, 300, 9.9, False); H.arrow(t, 120, 9.9, False)


def worn():
    for t, a, b, r in ((0, 40, 150, 7.4), (0, 40, 150, 8.9), (1, 170, 300, 8.0), (1, 170, 300, 9.5), (2, 60, 190, 7.2), (2, 60, 190, 8.7), (3, 200, 320, 8.4), (3, 200, 320, 9.9), (4, 80, 230, 7.6), (4, 80, 230, 9.1)): H.line(t, a, b, r, 0.09, RUBBER, H_["rubber"])
    for k in range(6): tyres(G, k, turn(5.0, 7.6 if k % 2 else -7.6, 3.6, 280 if k % 2 else 80, 350 if k % 2 else 10, 7)); tyres(G, k, turn(-13.4, -5.4, 3.8, 186, 262, 7)) if k % 2 == 0 else None
    tyres(G, 5, [(-2, 9.2), (-8, 9.7), (-13, 9.0)], 0.26);
    for k in range(6):
        for i, (x, y) in enumerate(((-20.1, -5.6), (1.5, 5.6), (-12.9, 13.6), (15.6, -13.6))): drain(G, k, x + 0.9, y + 0.5); (pipe(G, k, x, y, side=(1, 0)) if k < 5 and (i + k) % 2 else None)
    for k, x, y in ((0, -23.0, 3.0), (0, 4.0, 10.6), (1, -15.6, 9.4), (1, 3.6, -10.4), (2, -22.0, -8.0), (2, 12.4, 16.0), (3, -4.0, 9.8), (4, -9.6, -9.8), (0, 20.0, 1.0)): leak(G, k, x, y, k + int(x))
    for i, (x, y, r, s, t) in enumerate(((-9.0, -9.4, 1.9, 1.8, 0.1), (3.0, 9.8, 1.6, 1.7, 0.2), (-18.6, 3.2, 1.5, 1.7, 1.5), (20.0, 15.6, 1.4, 1.9, 0.1), (-24.0, -16.4, 1.3, 1.5, 0.6), (18.0, -16.0, 1.1, 1.6, 0.2))): blot(G, 5, x, y, r * 1.35, STAIN, H_["stain"], 14, i + 40, s, t); blot(G, 5, x, y, r, WATER, H_["water"], 14, i, s, t)
    for i, (k, x, y, r) in enumerate(((3, -31.6, 6.6, 1.5), (0, -33.4, -11.8, 0.9), (0, 20.4, -1.5, 1.6), (0, 12.6, -10.2, 0.9), (0, 27.4, 9.4, 1.1))): blot(G, k, x, y, r, WATER, H_["water"], 13, 3 + i, 1.5, 0.3)
    for i, (k, a, b) in enumerate(((0, (-22, -2), (-14, 5)), (1, (-14, -9), (0, -12)), (2, (-12, 8), (4, 12)), (2, (12, -14), (30, -17)), (3, (-20, -12), (-6, -8)), (4, (-13, 8), (3, 11)), (4, (12, 14), (30, 17)), (5, (-26, -4), (-12, -10)), (5, (-10, 7), (6, 12)), (5, (13, -18), (22, -14)), (5, (-17, 6), (-15, -8)))): crack(G, k, a, b, i + 20, i % 3 != 1)
    for i, (k, x, y) in enumerate(((0, -35.0, 18.4), (1, -35.0, -18.6), (3, -35.0, -18.6), (3, -35.0, 18.4), (5, -26.9, -18.6), (5, 32.0, 18.5), (2, 9.6, 18.4), (0, 31.8, 6.0), (0, 31.9, -10.8), (4, 32.0, 18.5), (5, 9.6, -18.4))): drift(G, k, x, y, 0.75, 20, i + 60)
    for i, (k, x, y) in enumerate(((0, -20.0, -13.4), (1, -23.0, 7.6), (4, -3.0, 12.6), (0, 19.0, -2.6), (2, 27.0, 15.0))): paper(G, k, x, y, 8, 1.1, i + 30)


def lights():
    dead = {(0, -16.5, 9.6): True, (1, -2.1, -9.6): "hanging", (2, 5.0, 9.6): True, (3, -9.3, -9.6): True, (4, -23.7, -9.6): True}
    for k in range(5):
        for j, y in enumerate((-9.6, 9.6)):
            for i, x in enumerate((-31.4, -23.7, -16.5, -9.3, -2.1, 5.0)):
                if k > 2 and x < -28 or x == -23.7 and y > 0: continue
                strip(G, k, x, y, f"l{k}", along="x", lit=(i + j + k) % 2 == 0, dead=dead.get((k, x, y), False), radius=12, candela=950)
        for x, y in ((12.0, 16.3), (28.0, 16.3), (12.0, -16.3), (19.8, -16.3)): strip(G, k, x, y, f"l{k}", along="x", lit=(k + int(x)) % 2 == 0, radius=10, candela=800)
    H.lamps("spiral", dead=((2, 180), (3, 72)))
    for x, y, d in ((-5.7, 0.0, ((0, 1), (0, -1))), (-27.0, 7.4, ((1, -1),)), (-27.0, -15.4, ((1, 1),)), (3.0, 18.6, ((0, -1),)), (3.0, -18.6, ((0, 1),)), (35.2, 0.0, ((-1, 0),))): mast(G, 5, x, y, "roof", d)


def signs():
    for k in range(6):
        if k < 5: hang(G, k, 5.0, 0.0, f"LEVEL {k + 1}   RAMP", (-1, 0), 3.0, both=("EXIT  LEVEL 1" if k else "EXIT  GARY ST")); hang(G, k, -16.5, 7.0, "STAIRS  LIFTS", (0, -1), 3.0, "paint#24140f@0.1", f"LEVEL {k + 1}")
    lettering(BANDS[3, 3], 19.5, Z[3] + 0.1, "EDWARD GARY STREET GARAGE", 0.66, "paint#6b2a18@0.2", 6.4); lettering(BANDS[1, 3], 9.9, Z[1] + 0.34, "PUBLIC PARKING", 0.5, "paint#6b2a18@0.2", 5.0); lettering(BANDS[4, 2], 25.0, Z[4] + 0.1, "EDWARD GARY STREET GARAGE", 0.66, "paint#6b2a18@0.2", 6.4)
    for k, x, y, s, e in ((0, -12.9, -5.6, -1, 0), (0, 1.5, 5.6, 1, 1), (1, -20.1, 5.6, 1, 0), (2, 1.5, -5.6, 1, 0), (3, -12.9, 5.6, -1, 0), (4, 1.5, 5.6, 1, 1)): fire_box(G, k, x, y, (s, 0), bool(e))


def front():
    """The roof of the low front (level 4): gravel, sunk light wells under gratings, two fans. A cable keeps the cars off it."""
    for a, b in ((-19.0, -13.9), (-13.3, -5.9), (-5.3, -0.3), (0.3, 5.3), (5.9, 10.4)): G.cables(3, (-27.55, a), (-27.55, b))
    for y, d in ((-15.4, 2.4), (-9.6, 2.4), (-4.2, 2.4), (3.2, 5.2), (13.4, 3.4)):
        p, m = solid(G, "well", 3, (-32.0, y), (5.2, d, 0.5), "concrete"); u, v = 2.6, d / 2; m.box((-u, -v, 0), (u, v, 0.42), SKIN, "z-"); m.box((-u + 0.2, -v + 0.2, 0.42), (u - 0.2, v - 0.2, 0.43), "paint#1c1f1f@0.3", "z- x- x+ y- y+"); n = round((d - 0.4) / 0.3)
        for i in range(n): w = -v + 0.35 + (d - 0.7) * i / max(1, n - 1); m.beam((-u + 0.15, w, 0.46), (u - 0.15, w, 0.46), 0.05, 0.05, GRATE, caps=False)
    for y in (8.0, -18.0): p, m = solid(G, "fan", 3, (-33.6, y), (1.2, 1.2, 1.1), "metalSheet"); m.box((-0.6, -0.6, 0), (0.6, 0.6, 0.8), GALV, "z-"); m.tube((0, 0, 0.8), (0, 0, 1.08), 0.5, GALV, 12)


def left():
    entrance(G, 0, Frame(-36.0, -9.6, -math.pi / 2), 3.6, (False, True), lift=0.05)
    for k in (0, 2, 5): pay(G, k, -25.9, 10.25, 0.0); pay(G, k, -25.0, 10.25, 0.0, k == 2)
    camp(G, 1, 30.2, 16.6, math.pi / 2, "behind the round ramp on level 2, where no car can come"); trolley(G, 1, 25.6, 17.8, 2.6); trolley(G, 0, 3.0, 17.6, 0.4, True); trolley(G, 2, 13.4, -17.6, 1.0); trolley(G, 4, -24.4, 8.0, 2.9); trolley(G, 0, 21.6, -1.6, 2.2, True)
    for x, y, l, t in ((10.2, 14.4, 0, 0), (12.8, 13.4, 0, 0), (14.6, 15.2, 1, 0.5)): cone(G, 3, x, y, bool(l), t)
    for k, x, y, way, model, flags, note in ((0, -2.1, 2.9, 90, "suv00", 0, ""), (0, 5.0, 16.5, 271, "midsize20", 0, ""), (0, -33.0, 1.4, 0, "compact10", 1, "looted"), (0, -9.3, -2.9, 268, "crossover", 0, ""), (1, -9.3, -16.5, 91, "truck10", 0, ""), (1, -33.0, -9.6, 1, "midsize00", 0, ""), (1, -2.1, 16.5, 270, "estate", 1, "looted"), (1, -9.3, 2.9, 88, "economy", 0, ""),
                                            (2, 5.0, -16.5, 90, "minivan", 0, ""), (2, -33.0, 9.6, 359, "hatch90", 0, ""), (2, -2.1, -2.9, 272, "van", 0, "of a baker"), (3, -16.5, -16.5, 90, "fullsize90", 0, ""), (3, -9.3, 16.5, 269, "coupe", 0, ""), (3, -24.8, -9.6, 0, "suv00", 1, "looted"),
                                            (4, -2.1, 2.9, 90, "crossover", 0, ""), (4, 5.0, 16.5, 270, "compact10", 0, ""), (5, -9.3, -16.5, 92, "truck90", 0, ""), (5, -24.8, -9.6, 2, "midsize20", 0, ""), (5, -9.3, 2.9, 87, "boxcar", 8, "burnt")): G.car(k, x, y, way % 360, model, flags, note, False)


def army():
    stable(G, 0, Frame(-6.2, -17.3, math.pi), 5, "five, in the bays along the south wall on the lowest level, where it is dry"); bed(G, 0, -16.6, -18.2, 0.0, WOOL, 0, SET); bed(G, 0, -16.8, -16.8, 0.06, BLUECLOTH, 1, SET); crate(G, 0, -18.8, -17.8, 0.2, True)
    lookout(G, 5, Frame(-3.0, 17.0, 0.0), "over University Drive, toward the Square and the hill")
    sacks(G, 5, -26.6, -5.6, math.pi / 2, 2.6); brazier(G, 5, -25.7, -3.0, 560); flag(G, 5, -26.8, -7.6, math.pi / 2); stakes(G, 0, -33.6, -7.3, 0.08); G.kit.place("Occupation: set `occupied`", "Guard over Edward Gary Street", (-25.2, -5.6, Z[5]), "sacks and a fire on the roof, over the way in")


def everything(): driving(); worn(); columns(G); lights(); signs(); front(); left(); army()
