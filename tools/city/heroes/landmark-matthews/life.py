"""Matthews garage in use: where people drive, park, pay and look for the stairs; what was left at Christmas; what the army does there."""
from frame import *
from paint import *
from use import *

AISLE = (-18.25, 18.6)  # the lanes of the two flat bays
W0, E0 = W + 0.25, lambda k, y: E if k > 1 or y < YS[4] else 27.0


def driving():
    """Bays along both sides of each flat bay, a lane between them, traffic going round anticlockwise as you climb."""
    for k in range(6):
        north, south = (YS[7] - 0.3 if k == 0 else 34.6), -34.6
        gate = [(IN0[0] - 0.4, IN0[1] + 0.4)] if k == 0 else []
        bays(G, k, -27.5, 1, south, north, free=gate)
        a, b = YS[3], YS[7] if k == 0 else YS[8]; bays(G, k, -9.25, -1, a, b, free=[(3.5, 12)] if k == 0 else [])
        if k: bays(G, k, 9.25, 1, a, b); bays(G, k, E if k > 1 else 27.2, -1, (YS[4] + 0.2) if k == 1 else S + 0.6, 28.6 if k > 1 else 39.8, free=[])
        else: bays(G, 0, 9.25, 1, YS[3], YS[7] - 0.4); bays(G, 0, 27.0, -1, YS[1] + 0.3, YS[7] - 0.4)
        bays(G, k, S + 0.2, 1, -21.0, 8.6 if k == 0 else 23.6, along="x", free=[(-9.6, -8.4)])
        if k: bays(G, k, N if k > 1 else 40.7, -1, -20.4, 24.8, along="x", free=[(IN2[0] - 1.8, IN2[1] + 1.6)] if k == 2 else ([(-3, 3)] if k == 5 else []))
        for i, y in enumerate((-24, -8, 8, 24)):
            if k == 0 and y > 9: continue
            arrow(G, k, AISLE[0], y, -90)
            if k: arrow(G, k, AISLE[1], y, 90)
        if k:  # the crossings, and what waits at the head and the foot of the ramps
            arrow(G, k, -13.0, -33.5, 0); arrow(G, k, 13.0, 33.0, 180)
        if k < 5: arrow(G, k, -4.4, LOW - 3.0, 90); words(G, k, -4.4, LOW - 5.4, "UP", 0.8, 90)
        if k: arrow(G, k, 4.4, HIGH + 3.0, -90); words(G, k, 4.4, HIGH + 5.0, "DOWN", 0.8, -90)
    for k in range(5):  # ramps: a yellow line down the middle, SLOW where it matters
        for i in range(9):
            y = LOW + 2.4 + i * 6.1
            if y + 3 < HIGH: bar(G, k, (0, y), (0, y + 3.0), 0.12, YELLOW)
        words(G, k, 4.5, HIGH - 4, "SLOW", 0.9, -90); arrow(G, k, -4.5, 0, 90); arrow(G, k, 4.5, 0, -90)
    for h, r in zip(HOUSES, (SW, NW, NE)):  # a crossing in front of every stair
        for k in range(h.first, 6):
            u = h.door; [bar(G, k, h.F(u - 0.9 + 0.6 * i, -0.4), h.F(u - 0.9 + 0.6 * i, -3.2), 0.32, WHITE) for i in range(4)]


def worn():
    """Rubber where people turn, water where the deck above leaks, drains with stains round them. Heavy at the foot of the ramps, almost nothing in the far bays."""
    for k in range(5):
        tyres(G, k, turn(-9.8, LOW - 1.2, 5.2, 180, 268, 7)); tyres(G, k, [(-4.2, LOW - 1 + 2.4 * i) for i in range(8)]); tyres(G, k, [(4.6, LOW + 6 - 2.4 * i) for i in range(6)])
        if k: tyres(G, k, turn(10.5, HIGH + 1.5, 5.8, 0, 92, 7))
    tyres(G, 5, turn(12.6, 28.0, 7.5, 200, 20, 14), 0.24); tyres(G, 5, turn(12.4, 27.4, 5.9, 250, -10, 14), 0.24)  # somebody made circles on the roof
    grate(G, 0, -8.9, 8.9, LOW - 0.55); grate(G, 2, -8.9, 8.9, HIGH + 0.6)
    for k in range(6):
        for i, (x, y) in enumerate(((-18.25, -15.7), (-18.25, 15.7), (18.6, -23.5), (18.6, 7.9), (0.0, -35.4))):
            if k == 0 and (y > 11 or (x > 9 and y > 7)): continue
            drain(G, k, x + 1.2, y + 0.5)
            if k and i % 2 == k % 2 and k < 5: pipe(G, k, -9.0 if x < 0 else 9.0, y, side=(-1 if x < 0 else 1, 0))
    for k, x, y in ((0, -14.6, -8.6), (1, 14.2, 20.6), (2, -22.4, 24.4), (3, 13.6, -14.2), (4, -13.0, 5.2), (4, 22.8, -20.0)): leak(G, k, x, y, k)
    for i, (x, y, r, s, t) in enumerate(((-20.5, 9.0, 1.7, 1.8, 0.3), (-16.0, -12.4, 1.2, 1.4, 1.2), (12.8, -6.5, 1.9, 1.6, 1.5), (22.5, 14.0, 1.3, 1.9, 0.6), (3.0, 34.8, 1.6, 2.0, 0.1), (-4.5, -36.8, 1.5, 1.7, 2.9), (24.0, -30.0, 1.0, 1.4, 0.0))): blot(G, 5, x, y, r, WATER, H["water"], 14, i, s, t); blot(G, 5, x + 0.2, y, r * 1.35, STAIN, H["stain"], 14, i + 40, s, t)
    blot(G, 0, -5.5, LOW - 2.0, 1.1, WATER, H["water"], 13, 3, 1.8, 0.1); blot(G, 2, 6.0, HIGH + 1.8, 0.9, WATER, H["water"], 13, 5, 2.0, 0.2)
    for i, (k, a, b) in enumerate(((1, (-24, -20), (-11, -12)), (2, (11, 6), (27, 10)), (3, (-26, 12), (-14, 19)), (4, (12, -32), (26, -28)), (5, (-26, -3), (-10, 3)), (5, (10, 18), (29, 15)), (5, (-8, 37), (8, 39)), (3, (11, 22), (24, 24)))): crack(G, k, a, b, i, i % 3 != 0)
    for i, (k, x, y) in enumerate(((0, -26.6, 2.6), (0, -10.0, -42.4), (1, -20.2, 40.0), (2, 24.4, 42.4), (3, -26.6, -34.0), (4, 29.3, 28.0), (5, -20.2, 42.5), (5, 29.4, -42.4), (5, 8.2, LOW - 1.2), (0, 26.4, 10.9))): drift(G, k, x, y, 0.75, 18, i)
    for i, (k, x, y) in enumerate(((0, -25.6, 4.0), (2, 4.6, 40.0), (2, 22.8, 36.0), (3, -20.0, -33.4), (1, -22.6, 34.0))): paper(G, k, x, y, 7, 1.1, i)


def lights():
    """Lamps in lines under the beams, one circuit to a level. Some tubes are dead, one box hangs from its chain."""
    dead = {(0, 18.6, -19.7): True, (1, -18.25, 23.5): True, (2, 18.6, -19.7): True, (3, -18.25, -15.7): True, (3, 18.6, 23.5): "hanging", (4, 18.6, 3.9): True, (4, -18.25, 23.5): True}
    for k in range(5):
        c = f"l{k}"
        for x in AISLE:
            for i, y in enumerate((-31.4, -23.5, -15.7, -7.9, 0.0, 7.9, 15.7, 23.5, 31.4)):
                if k == 0 and (y > 9 or (x > 0 and y < -31)): continue
                gone = next((v for (a, b, d), v in dead.items() if a == k and b == x and abs(d - y) < 4), False) if i % 2 else False; strip(G, k, x, y, c, lit=i % 2 == 0, dead=gone, candela=900, radius=12)
        for x, y in ((0, LOW - 7.8), (0, HIGH + 7.6)):
            if k or y < 0: strip(G, k, x, y, c, along="x", radius=12, candela=900)
        for y in (LOW + 13.7, HIGH - 13.7): strip(G, k, -4.5, y, c, lit=y < 0, radius=12); strip(G, k, 4.5, y, c, lit=y > 0, radius=12)
    for x, y in ((-18.25, -23.5), (-18.25, 23.5), (18.6, -23.5), (18.6, 7.9)): mast(G, 5, x + (4.0 if x < 0 else -4.0), y, "roof")


def signs():
    for k in range(5):
        hang(G, k, 0, LOW - 0.9, f"UP TO LEVEL {k + 2}", (0, -1), 3.4, both="KEEP RIGHT")
        if k: hang(G, k, 0, HIGH + 0.9, f"DOWN TO LEVEL {k}", (0, 1), 3.4, both="KEEP RIGHT")
        if k: hang(G, k, 18.6, 26.9, "STAIRS  LIFTS" if k > 1 else "LEVEL 1", (0, -1), 3.0, "paint#1f2a22@0.1")
        hang(G, k, -18.25, -26.9, "STAIRS", (0, 1), 2.0, "paint#1f2a22@0.1", "EXIT" if k == 0 else None)
        if k: hang(G, k, -18.25, 27.2, "STAIRS", (0, -1), 2.0, "paint#1f2a22@0.1")
    hang(G, 0, -21.0, 7.85, "EXIT  MATTHEWS ST", (1, 0), 3.4, "paint#1f2a22@0.1"); hang(G, 2, 2.3, 34.6, "EXIT  STUDENT CTR DR", (0, -1), 3.6, "paint#1f2a22@0.1")
    f, made = BANDS["w", 1]; s = 7.85 + 35.0; s = s if abs(f.point(s)[1] - 7.85) < 0.1 else f.length - s; lettering(BANDS["w", 1], s, Z[1] - 0.1, "MATTHEWS STREET GARAGE", 0.6, MAROON, 7.2)
    f, made = BANDS["n", 3]; s = 2.3 + 20.9; lettering(BANDS["n", 3], s, Z[3] - 0.1, "MATTHEWS STREET GARAGE", 0.6, MAROON, 5.8)
    for k, x, y, e in ((0, -9, -11.68, 0), (0, 9, -19.5, 1), (1, -9, 19.6, 0), (1, 9, 3.9, 0), (2, 9, 11.7, 0), (2, -9, -11.7, 1), (3, -9, 19.6, 0), (3, 9, -19.5, 0), (4, -9, -3.9, 0), (4, 9, 19.6, 1)): fire_box(G, k, x, y, (-1, 0) if x < 0 else (1, 0), bool(e))


def left():
    """What stood here when nobody came back. Each cluster has its reason; the rest of the decks is empty."""
    entrance(G, 0, Frame(-27.7, 7.84, -math.pi / 2), (IN0[1] - IN0[0]) / 2, (True, False)); entrance(G, 2, Frame(2.3, 43.5, math.pi), (IN2[1] - IN2[0]) / 2, (True, False))
    pay(G, 2, 24.6, 34.5, math.pi / 2, True); pay(G, 2, 24.6, 33.6, math.pi / 2); pay(G, 0, -20.6, -34.4, 0.0); pay(G, 3, 24.6, 34.5, math.pi / 2, True)
    trolley(G, 5, 21.4, 25.2, 2.4, True); trolley(G, 0, -10.7, -41.9, 0.4); trolley(G, 0, -10.3, -40.9, 0.55); trolley(G, 3, 28.6, 27.4, 1.9)
    camp(G, 1, 24.6, 38.6, 0.0, "in the corner behind the last bays, where the hill keeps the wind off")
    for x, y, l, t in ((-7.4, 34.2, 0, 0), (-6.2, 33.6, 0, 0), (-4.6, 34.4, 1, 0.7)): cone(G, 3, x, y, bool(l), t)
    for x, y in ((13.4, 21.8), (15.0, 21.4)): cone(G, 1, x, y)
    for k, x, y, way, model, flags, note in ((0, -24.7, -9.4, 178, "midsize00", 0, "dust on the glass"), (0, -11.8, -14.3, 1, "compact10", 1, "windows broken, seats out"), (0, 11.9, 3.0, 181, "crossover", 0, ""), (1, -24.7, 24.3, 183, "truck90", 0, ""), (1, 24.4, 16.2, 0, "economy", 1, "beside the sleeping place"), (1, 11.8, -13.6, 179, "midsize20", 0, ""),
                                            (2, 27.3, 22.2, 2, "suv00", 0, "near the lifts"), (2, 27.3, 17.2, 0, "hatch90", 0, ""), (2, -11.8, -8.0, 0, "estate", 1, ""), (3, -24.7, -17.4, 181, "fullsize90", 0, ""), (3, 11.8, 8.6, 176, "coupe", 8, "burnt; the deck over it is black"), (4, 27.3, -10.2, 0, "minivan", 0, ""), (4, -24.7, 14.2, 180, "midsize00", 0, "alone on its side"),
                                            (5, 12.0, -22.0, 184, "truck10", 0, "the only one on the roof, under a lamp")): G.car(k, x, y, way, model, flags, note)
    soot(3, 11.8, 8.6)


def soot(k, x, y):
    for q in {id(q): q for dx in (-2, 0, 2) for dy in (-3, -1, 1, 3) for q in [above(G, k, x + dx, y + dy)] if q}.values():
        x0, y0, x1, y1 = q.rect; ring = [(x + 3.1 * math.cos(a / 8 * math.pi) * (0.85 + 0.3 * roll("soot", a)), y + 3.4 * math.sin(a / 8 * math.pi) * (0.85 + 0.3 * roll(a, "soot"))) for a in range(16)]
        for m, n, v in ((1, 0, x0), (-1, 0, -x1), (0, 1, y0), (0, -1, -y1)):
            from kit import clip
            ring = clip(ring, -m, -n, -v)
            if len(ring) < 3: break
        if len(ring) > 2: q.mesh().face([(a, b, q.z(a, b) - SLAB - 0.004) for a, b in ring], "charred#2a2623@0.4", (0, 0, -1))
    blot(G, k, x, y, 2.6, "charred#35302b@0.5", H["stain"], 13, 8, 1.2)


def army():
    """Horses down on deck 0 in the dead end, dry and out of the wind; a post on the roof over Matthews Street; a guard at each way in."""
    stable(G, 0, Frame(18.2, 9.6, 0.0), 4, "four, in the dead end of the lowest deck, where it is dry"); bed(G, 0, 25.0, 2.0, math.pi / 2, WOOL, 0, SET); bed(G, 0, 23.6, 2.1, math.pi / 2, RED, 1, SET); crate(G, 0, 24.3, 3.5, 0.1, True)
    lookout(G, 5, Frame(-23.6, 24.0, math.pi / 2), "on the roof over Matthews Street: it sees the street, the campus slope and the way in"); lookout(G, 5, Frame(23.0, -39.0, math.pi), "second post, over Elm Street and Buckner Street", False)
    stakes(G, 0, -13.2, 0.8, 1.9); sacks(G, 2, -5.2, 38.6, 0.15, 2.6); brazier(G, 2, -5.0, 36.6, 520); stakes(G, 2, 10.6, 39.0, -0.2)


def everything(): driving(); worn(); columns(G); lights(); signs(); left(); army()
