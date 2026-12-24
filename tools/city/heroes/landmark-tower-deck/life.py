"""Tower garage in use. Staff from Tower Hall kept the top; the lowest level lies against the slope and is dry, so the horses stand there."""
from frame import *
from paint import *
from paint import H as H_
from use import *
from frame import H  # the house, not paint's heights

WX, EX = -32.65, 31.9


def driving():
    for k in range(4):
        bays(G, k, WX, 1, -12.8 if k == 3 else -18.8, 14.6); bays(G, k, EX, -1, -18.8, 13.9, free=[(-18.8, -13.6)] if k == 1 else [])
        bays(G, k, -14.75, -1, LOW + 0.3, HIGH - 0.4); bays(G, k, 14.75, 1, LOW + 0.3, HIGH - 0.4)
        bays(G, k, 20.5, -1, -26.0, -14.4, along="x"); bays(G, k, 20.4, -1, 14.4, 25.4, along="x")
        if k: bays(G, k, 20.5, -1, -14.4, -6.6, along="x"); bays(G, k, 20.4, -1, 6.5, 14.4, along="x")
        bays(G, k, 2.6, 1, -7.4, 7.4, along="x"); bays(G, k, 2.2, -1, -7.4, 7.4, along="x"); bays(G, k, LOW + 0.1, 1, -7.4, 7.4, along="x", free=[(-0.1, 2.4)] if k == 0 else []); bar(G, k, (-7.4, 2.4), (7.4, 2.4), 0.1)
        for y in (-9.0, 4.0): arrow(G, k, -23.5, y, 90 if k % 2 else -90); arrow(G, k, 23.2, y, -90 if k % 2 else 90)
        for x in (-5.0, 5.0): arrow(G, k, x, -16.4, 0 if k % 2 else 180); arrow(G, k, x, 9.8, 180 if k % 2 == 0 else 0)
        for i in range(5): bar(G, k, H.F(H.door - 1.2 + 0.6 * i, -0.4), H.F(H.door - 1.2 + 0.6 * i, -2.0), 0.32, WHITE)
        if k < 3:  # one shaft goes up from here on the west, the other on the east
            for x, y, d in ((-11.05, HIGH - 2.6, -90), (11.05, LOW + 2.6, 90)): arrow(G, k, x, y, d); words(G, k, x, y - 2.4 * (1 if d < 0 else -1), f"TO LEVEL {k + 2}", 0.6, d, 4.6)
    words(G, 0, -8.4, 18.4, "STOP", 0.8, 90, 2.2); words(G, 3, -18.0, -16.8, "STOP", 0.8, -90, 2.2); hatch(G, 0, -5.8, 10.9, -4.2, 12.2, 0.7); hatch(G, 2, 14.8, -18.9, 17.4, -16.4)


def worn():
    for k in (0, 1, 2): tyres(G, k, turn(-14.2, HIGH + 0.2, 3.4, 78, 8, 7)); tyres(G, k, turn(14.2, HIGH + 0.2, 3.4, 172, 102, 7)) if k else None
    for k in (1, 2, 3): tyres(G, k, turn(-7.9, LOW, 3.3, 188, 262, 7)) if k % 2 else None
    tyres(G, 2, turn(24.2, -18.8, 3.0, 176, 120, 6)); tyres(G, 3, [(-22, -12), (-23.2, -5), (-23.6, 2), (-22.8, 8)], 0.26); tyres(G, 3, turn(2, 7.6, 2.8, 170, 40, 7), 0.24)
    grate(G, 2, 14.9, 23.2, -19.1); grate(G, 0, -13.5, -7.2, 20.2); grate(G, 0, 7.2, 13.5, 20.1)
    for k in range(4):
        for i, (x, y) in enumerate(((-26.2, -6.2), (-26.2, 7.8), (25.5, 0.8), (0.0, -13.2))): drain(G, k, x + 0.9, y + 0.5); (pipe(G, k, x, y, side=(1, 0)) if k < 3 and (i + k) % 2 and x else None)
    for k, x, y in ((0, -22.0, -9.0), (0, 19.8, 5.0), (1, 3.4, -9.6), (1, -24.5, 3.0), (2, 22.5, -3.0), (2, -4.2, 6.0), (0, 21.8, 17.2)): leak(G, k, x, y, k + int(x))
    for i, (x, y, r, s, t) in enumerate(((-21.0, -3.0, 1.7, 1.8, 1.4), (24.4, 6.4, 1.5, 1.6, 1.7), (2.5, -7.0, 1.9, 1.7, 0.2), (0.5, 10.6, 1.2, 2.0, 0.0), (20.8, -11.0, 1.1, 1.5, 0.7))): blot(G, 3, x, y, r * 1.35, STAIN, H_["stain"], 14, i + 40, s, t); blot(G, 3, x, y, r, WATER, H_["water"], 14, i, s, t)
    blot(G, 2, 21.0, -17.6, 1.0, WATER, H_["water"], 13, 5, 1.8, 0.1); blot(G, 1, -11.0, LOW - 1.6, 0.9, WATER, H_["water"], 13, 3, 1.8, 0.1); blot(G, 0, 10.6, 13.2, 0.9, WATER, H_["water"], 12, 4, 1.7, 0.3)
    for i, (k, a, b) in enumerate(((0, (-30, -4), (-16, -9)), (0, (16, 9), (30, 4)), (1, (-7, -8), (6, -3)), (1, (15, -15), (30, -9)), (2, (-31, 6), (-16, 12)), (2, (-6, 9), (7, 12)), (3, (-31, -3), (-15, 4)), (3, (-7, -11), (7, -4)), (3, (15, 2), (30, 9)), (3, (-24, 13), (-12, 19)))): crack(G, k, a, b, i + 20, i % 3 != 1)
    for i, (k, x, y) in enumerate(((0, -31.8, -18.6), (0, 31.0, -18.5), (1, 31.0, 13.4), (2, -31.8, 13.9), (3, 31.0, 13.4), (3, -25.6, 19.9), (3, 6.9, 19.7), (0, 25.0, 19.8), (3, 31.1, -18.6), (1, -6.9, LOW - 0.9))): drift(G, k, x, y, 0.75, 20, i + 60)
    for i, (k, x, y) in enumerate(((0, 2.0, 9.0), (2, 18.0, -14.0), (3, 0.6, 11.0), (1, -20.0, -15.4))): paper(G, k, x, y, 8, 1.1, i + 30)


def lights():
    dead = {(0, -23.5, 4.3): True, (1, 23.2, -9.7): "hanging", (1, 0.0, -9.7): True, (2, -23.5, -9.7): True, (2, 23.2, 11.0): True, (0, 0.0, 10.0): False}
    for k in range(3):
        for i, y in enumerate((-16.2, -9.7, -2.7, 4.3, 11.0, 17.2)):
            for j, x in enumerate((-23.5, 0.0, 23.2)):
                if x == 0.0 and y > 11: continue
                if x == 0.0 and y == 11.0: y = 10.0
                strip(G, k, x, y, f"l{k}", lit=(i + j + k) % 2 == 0, dead=dead.get((k, x, y), False), radius=12, candela=900)
        for x in (-10.4, 10.4): strip(G, k, x, 17.2, f"l{k}", lit=k == 0 or x < 0, radius=11, candela=900)
    for x, y, d in ((0.0, 2.4, ((0, 1), (0, -1))), (-32.2, -2.8, ((1, 0),)), (31.4, -2.8, ((-1, 0),)), (-31.9, 14.5, ((1, -1),)), (31.2, 13.9, ((-1, -1),))): mast(G, 3, x, y, "roof", d)


def signs():
    for k in range(3):
        hang(G, k, -11.05, HIGH + 1.0, f"UP TO LEVEL {k + 2}", (0, 1), 3.2, both="SLOW"); hang(G, k, 11.05, LOW - 1.0, f"UP TO LEVEL {k + 2}", (0, -1), 3.2, both="SLOW"); hang(G, k, -3.0, 9.1, "STAIRS  LIFTS", (0, -1), 3.0, "paint#16202c@0.1", f"LEVEL {k + 1}"); hang(G, k, -23.5, -13.0, "EXIT  GUADALUPE ST" if k else f"LEVEL {k + 1}", (0, 1), 3.4, "paint#16202c@0.1", f"LEVEL {k + 1}")
    for e, at in ((8, 10.0), (4, 10.0)): lettering(BANDS[2, e], at, Z[2] - 0.12, "TOWER GARAGE", 0.62, WHITE, 6.0)
    lettering(BANDS[1, 8], 17.4, Z[1] - 0.02, "OUT", 0.5, WHITE, 1.8); lettering(BANDS[3, 0], 15.0, Z[3] + 0.42, "LEVEL 4   IN", 0.42, WHITE, 5.4)
    for k, x, y, s, e in ((0, -7.9, 0.8, 1, 0), (0, 25.5, 0.8, 1, 1), (1, 7.9, 0.8, -1, 0), (1, -26.2, -6.2, -1, 0), (2, -7.9, 0.8, 1, 0), (2, 25.5, -6.2, 1, 1)): fire_box(G, k, x, y, (s, 0), bool(e))


def left():
    entrance(G, 0, Frame(10.3, 20.8, math.pi), 3.4, (True, False)); entrance(G, 0, Frame(-10.3, 20.9, math.pi), 3.4, (False, True)); entrance(G, 2, Frame(31.0, -21.55, math.pi / 2), 1.62, z=-1.82, island=False)
    for k in (0, 2, 3): pay(G, k, -4.75, 12.0, 0.0, k == 2)
    camp(G, 1, 29.2, -16.6, 0.0, "in the corner of level 2 that lies in the slope"); trolley(G, 1, 25.6, -17.6, 2.6); trolley(G, 0, 21.4, -17.8, 0.4, True); trolley(G, 3, 7.0, -17.9, 1.0); trolley(G, 2, -29.8, 13.4, 2.9)
    for x, y, l, t in ((9.4, -9.2, 0, 0), (12.6, -8.8, 0, 0), (11.3, -7.9, 1, 0.5)): cone(G, 0, x, y - 5.6, bool(l), t)
    for k, x, y, way, model, flags, note in ((0, -30.0, -2.1, 1, "truck10", 0, ""), (0, 29.2, 5.1, 180, "midsize00", 0, ""), (0, -17.4, 1.5, 2, "coupe", 1, "looted"), (0, 23.7, 17.8, 90, "minivan", 0, ""), (1, 17.4, -4.0, 181, "economy", 0, ""), (1, -30.0, 10.76, 0, "suv00", 0, ""), (1, 3.2, 5.2, 268, "compact10", 0, ""), (1, -21.0, 17.9, 91, "hatch90", 1, "looted"),
                                            (2, 29.2, 2.58, 179, "crossover", 0, ""), (2, -30.0, -9.8, 1, "fullsize90", 0, ""), (2, -2.2, -0.4, 90, "midsize20", 0, ""), (2, 17.4, 4.0, 180, "van", 0, "of a painter"), (3, 5.6, 5.2, 271, "estate", 0, ""), (3, 29.2, -4.96, 180, "midsize00", 0, ""), (3, -17.4, -8.6, 0, "boxcar", 1, "looted"), (3, 19.4, 17.8, 92, "truck90", 8, "burnt")): G.car(k, x, y, way % 360, model, flags, note, False)


def army():
    stable(G, 0, Frame(-1.0, -17.35, math.pi), 5, "five, on the lowest level against the slope, where it is dry"); bed(G, 0, -13.0, -17.6, 0.0, WOOL, 0, SET); bed(G, 0, -13.2, -16.3, 0.06, BLUECLOTH, 1, SET); crate(G, 0, -15.2, -17.4, 0.2, True)
    lookout(G, 3, Frame(-20.6, 18.3, 0.0), "over North Guadalupe Street and the corner of West Woods Street")
    sacks(G, 3, 18.6, -18.6, 0.0, 2.6); brazier(G, 3, 21.0, -17.6, 560); flag(G, 3, 16.6, -18.5, math.pi); stakes(G, 2, 16.6, -18.6, 0.1); G.kit.place("Occupation: set `occupied`", "Guard over the way in to level 3", (19.0, -17.2, Z[3]), "sacks and a fire on the top deck, over the cut lane")


def everything(): driving(); worn(); columns(G); lights(); signs(); left(); army()
