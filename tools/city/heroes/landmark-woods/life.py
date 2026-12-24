"""Woods Street garage in use. The bays on the slope fill last; the flat bay is where students left cars over Christmas."""
from frame import *
from paint import *
from paint import H as H_
from use import *
from frame import H  # the houses, not paint's heights


def driving():
    for k in range(3):
        bays(G, k, 0.25, 1, LOW + 0.4, HIGH - 0.4, free=[(LOW, LOW + 1.2)]); bays(G, k, S, -1, -39.6, E - 5.6, free=[(-3.2, 7.0), (4.0, 9.0)] if k else [(-3.4, 9.0)])
        bays(G, k, W, 1, 1.2, 11.2, along="x"); bays(G, k, E, -1, -15.2 if k else 1.0, 18.0, along="x")
        if k < 2:  # on the slope
            bays(G, k, N, 1, LOW + 0.6, HIGH - 0.4) ; bays(G, k, -0.25, -1, LOW + 0.6, HIGH - 0.4)
            for y in (-24, -8, 8, 24): arrow(G, k, -11.0, y, 90)
            words(G, k, -9.4, LOW + 2.6, f"TO LEVEL {k + 2}", 0.7, 90, 5); arrow(G, k, -8.2, HIGH - 5, -90)
        for y in (-28, -10, 9, 27): arrow(G, k, 10.7, y, -90)
        arrow(G, k, 4.0, -44.4, 180, "right"); arrow(G, k, -4.0, 44.6, 0) if k else None
        hatch(G, k, 13.4, -39.4, 18.4, -36.6) if k == 0 else None
        for h in H[1:]: [bar(G, k, h.F(0.9 + 0.6 * i, -0.4), h.F(0.9 + 0.6 * i, -2.6), 0.32, WHITE) for i in range(4)]
        h = H[0]; [bar(G, k, h.F(h.door - 0.9 + 0.6 * i, -0.4), h.F(h.door - 0.9 + 0.6 * i, -5.0), 0.32, WHITE) for i in range(4)]
    words(G, 0, -7.7, -45.5, "STOP", 0.9, -90)


def worn():
    for k in (0, 1):
        tyres(G, k, turn(1.5, -36.0, 8.0, 0, -80, 8)); tyres(G, k, turn(-0.2, -36.6, 8.6, 268, 184, 8)); tyres(G, k, [(-9.0, LOW + 1 + 3 * i) for i in range(6)])
        if k: tyres(G, k, turn(-0.4, 36.4, 8.4, 176, 92, 8)); tyres(G, k, turn(1.0, 36.2, 8.6, 86, 4, 8))
    tyres(G, 2, turn(1.0, 36.2, 8.6, 176, 4, 14)); tyres(G, 2, [(9.4, 22), (9.6, 12), (9.0, 4), (10.4, -4)], 0.26)
    grate(G, 1, -18.6, -0.6, LOW - 0.5); grate(G, 0, -18.6, -0.6, LOW - 0.5)
    for k in range(3):
        for i, (x, y) in enumerate(((9.4, -28.4), (9.4, -4.05), (9.4, 20.3), (-9.0, 44.0))): drain(G, k, x + 0.9, y + 0.4); (pipe(G, k, 0.0, YS[(2, 5, 8, 11)[i]], side=(1, 0)) if k < 2 and (i + k) % 2 else None)
    for k, x, y in ((0, 13.2, 25.0), (0, 5.4, -17.0), (1, 6.6, 8.2), (1, 13.8, -22.5), (0, -13.4, 38.0)): leak(G, k, x, y, k + int(x))
    for i, (x, y, r, s, t) in enumerate(((8.5, 27.0, 1.8, 1.7, 1.4), (12.4, -13.0, 1.4, 1.5, 0.4), (6.0, -43.0, 1.7, 1.9, 0.2), (-7.0, 40.5, 1.5, 1.6, 2.6), (3.4, 5.0, 1.0, 1.7, 1.5))): blot(G, 2, x, y, r * 1.35, STAIN, H_["stain"], 14, i + 40, s, t); blot(G, 2, x, y, r, WATER, H_["water"], 14, i, s, t)
    blot(G, 1, -5.0, LOW - 1.9, 1.2, WATER, H_["water"], 13, 3, 1.9, 0.1); blot(G, 0, -13.0, LOW - 1.7, 0.9, WATER, H_["water"], 13, 4, 1.8, 0.0)
    for i, (k, a, b) in enumerate(((0, (2, -20), (17, -14)), (0, (3, 14), (12, 20)), (1, (2, 31), (17, 26)), (1, (-18, 38), (-6, 45)), (2, (2, -30), (17, -25)), (2, (4, 12), (17, 17)), (1, (-17, -6), (-3, -1)), (1, (-16, 18), (-4, 21)))): crack(G, k, a, b, i + 20, i % 3 != 1)
    for i, (k, x, y) in enumerate(((0, 17.9, 47.9), (0, 17.6, -47.8), (1, -1.0, 48.2), (2, 17.9, 47.8), (2, -18.2, -47.8), (1, 17.8, -5.0), (0, -18.4, LOW - 1.0), (2, 0.9, LOW - 0.9))): drift(G, k, x, y, 0.75, 20, i + 60)
    for i, (k, x, y) in enumerate(((0, -5.0, -44.6), (0, 16.6, 3.0), (2, 16.8, 2.0), (1, -10.6, -41.0))): paper(G, k, x, y, 8, 1.1, i + 30)


def lights():
    dead = {(0, 9.35, 12.15): True, (0, -9.4, 4.05): "hanging", (1, 9.35, -20.3): True, (1, 9.35, 28.4): True, (0, 9.35, -36.5): True}
    for k in (0, 1):
        for i, y in enumerate((-44.6, -36.5, -28.4, -20.3, -12.2, -4.05, 4.05, 12.15, 20.3, 28.4, 36.5, 44.6)): d = dead.get((k, 9.35, y), False); strip(G, k, 9.35, y, f"l{k}", lit=i % 2 == 1, dead=d, radius=12, candela=900)
        for x, y in ((-9.4, -40.0), (-9.4, 44.5)): strip(G, k, x, y, f"l{k}", along="x", radius=12, candela=900)
    for i, y in enumerate((-24.3, -12.2, 4.05, 16.2, 27)): strip(G, 0, -9.4, y, "l0", lit=i % 2 == 0, dead=dead.get((0, -9.4, y), False), radius=12, candela=900)
    for x, y, d in ((9.35, -40.0, ((1, 0), (-1, 0))), (17.9, -16.0, ((-1, 0),)), (17.9, 24.0, ((-1, 0),)), (1.0, 40.6, ((1, 0), (-1, 0)))): mast(G, 2, x if x < 17 else 17.6, y, "roof", d)


def signs():
    for k in (0, 1):
        hang(G, k, -9.4, LOW - 1.0, f"UP TO LEVEL {k + 2}", (0, -1), 3.4, both="WAY OUT AHEAD" if k == 0 else "SLOW"); hang(G, k, 9.35, 9.0, "STAIRS  LIFTS", (0, 1), 3.0, "paint#1f2a22@0.1", "STAIRS  LIFTS"); hang(G, k, 9.35, -33.4, "EXIT  TALBOT ST", (0, 1), 3.2, "paint#1f2a22@0.1", f"LEVEL {k + 1}")
    f, made = BANDS["w", 1]; lettering(BANDS["w", 1], S + 0.2 + 5.8, Z[1] - 0.1, "WOODS STREET GARAGE", 0.62, WHITE, 6.2)
    f, made = BANDS["e", 1]; lettering(BANDS["e", 1], f.length * 0.55, Z[1] - 0.1, "WOODS STREET GARAGE", 0.62, WHITE, 6.2)
    for k, x, y, s, e in ((0, 0.0, -16.1, 1, 0), (0, 18.4, 24.3, -1, 1), (0, -18.7, -48.6, 1, 0), (1, 0.0, 8.1, 1, 0), (1, 18.4, -24.4, -1, 0), (1, 0.0, 40.6, -1, 1)): fire_box(G, k, x, y, (s, 0), bool(e))


def left():
    entrance(G, 0, Frame((IN0[0] + IN0[1]) / 2, W - 0.2, 0.0), (IN0[1] - IN0[0]) / 2, (False, True)); pay(G, 0, 18.1, -1.5, math.pi / 2); pay(G, 0, 18.1, -2.4, math.pi / 2, True); pay(G, 2, 18.1, -1.2, math.pi / 2, True)
    camp(G, 0, 15.2, 46.2, 0.0, "in the last bay of the lowest level, against the slope"); trolley(G, 0, 3.2, 47.4, 2.6); trolley(G, 0, 1.9, 47.6, 2.7); trolley(G, 1, 12.6, -46.6, 0.3, True); trolley(G, 2, 16.9, 37.4, 1.0)
    for x, y, l, t in ((-14.6, LOW + 14, 0, 0), (-14.3, LOW + 16, 0, 0), (-13.4, LOW + 18.3, 1, 0.4)): cone(G, 1, x, y, bool(l), t)
    for k, x, y, way, model, flags, note in ((0, 2.9, -11.0, 1, "midsize00", 0, ""), (0, 15.9, -26.3, 179, "hatch90", 0, ""), (0, 2.9, 20.4, 0, "estate", 1, "looted, doors open"), (0, 15.9, 30.8, 184, "compact10", 0, "two bays from the sleeping place"), (0, -16.3, 3.2, 0, "truck10", 0, "on the slope"),
                                            (1, 2.9, 26.0, 2, "suv00", 0, ""), (1, 15.9, 15.0, 180, "economy", 0, ""), (1, 2.9, -18.8, 181, "boxcar", 1, ""), (1, -16.3, 12.0, 0, "minivan", 0, "on the slope, under the sky"), (1, -3.1, -14.0, 179, "midsize20", 0, "on the slope, under the sky"), (2, 15.9, -30.8, 178, "crossover", 0, ""), (2, 2.9, 10.4, 0, "truck90", 0, "alone")): G.car(k, x, y, (way + 90) % 360, model, flags, note, abs(x) > 0 and x < 0)


def army():
    stable(G, 0, Frame(-8.0, HIGH + 2.0, math.pi), 4, "four, at the dead end under the upper level, heads to the wall that closes the ramp"); bed(G, 0, -2.6, 45.6, 0.0, WOOL, 0, SET); bed(G, 0, -2.7, 46.9, 0.06, BLUECLOTH, 1, SET); crate(G, 0, -4.6, 46.4, 0.2, True)
    lookout(G, 2, Frame(-9.4, 46.0, 0.0), "over North Comanche Street and the corner of West Woods Street")
    sacks(G, 2, 3.4, -46.8, 0.0, 2.6); brazier(G, 2, 4.4, -44.9, 560); flag(G, 2, 1.4, -47.4, math.pi); stakes(G, 0, 4.4, -46.9, 0.15); G.kit.place("Occupation: set `occupied`", "Guard over the way in", (3.0, -45.6, Z[2]), "sacks and a fire on the top deck, over Talbot Street")


def everything(): driving(); worn(); columns(G); lights(); signs(); left(); army()
