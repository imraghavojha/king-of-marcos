"""Blanco garage in use, and what the officers made of it: the siege stair from the upper deck to the roof of the hall. Everything of the army is the set `occupied`."""
from frame import *
from frame import H  # the house, not paint's heights
from paint import *
from paint import H as H_
from use import *
from frame import H, lerp, west  # noqa: F811

DEEP = 5.0
WAY = 20.86  # the siege stair: y of its middle, between two rows of columns


def leg_paint(k):
    """Parking bays along both walls of the turned leg."""
    n = 6 if k else 3; wide = math.dist(A0, B0)
    for i in range(ROWS * 3 + 1):
        s = min(max(i / (ROWS * 3), 0.004), 0.993)
        for a, b in ((0.012, DEEP / wide), (1 - DEEP / wide, 0.988)):
            if a < 0.5 and k == 0 and i > ROWS * 3 - 4: continue  # the way in
            if G.piece(k, *leg(s, (a + b) / 2)).__class__ is not Cell: continue
            marks = sorted({a, b, *[0.01 + 0.98 * j / n for j in range(n + 1) if a < 0.01 + 0.98 * j / n < b]})
            for u, v in zip(marks, marks[1:]):
                q = G.piece(k, *leg(s + 0.001, (u + v) / 2)); m = q.mesh(k == 1); d = 0.05 / 84; m.face([(*leg(e, t), Z[k] + 0.011) for e, t in ((s, u), (s, v), (s + 2 * d, v), (s + 2 * d, u))], WHITE, (0, 0, 1))


def driving():
    for k in (0, 1):
        leg_paint(k); south = HIGH + 1.0 if k == 0 else 92.6
        bays(G, k, 0.2, 1, -12.8, 39.0, deep=DEEP, free=[(17.0, 25.0)] if k else []); bays(G, k, 19.8, -1, -12.8, 39.0, deep=DEEP); bays(G, k, 93.1, -1, 7.4, 19.4, deep=DEEP, along="x") if k else hatch(G, 0, 7.6, 91.6, 19.4, 93.0, 0.9)
        for y in (-6.0, 14.0, 32.0): arrow(G, k, 10.0, y, 90 if k == 0 else -90)
        arrow(G, k, 16.2, 52.0, 90); arrow(G, k, 16.2, 72.0, 90); arrow(G, k, 3.8, 50.0, -90); arrow(G, k, 3.8, 74.0, -90)
        for i in range(5): bar(G, k, H.F(H.door - 1.2 + 0.6 * i, -0.4), H.F(H.door - 1.2 + 0.6 * i, -2.0), 0.32, WHITE)
    words(G, 0, 10.0, HIGH + 2.6, "UP", 0.8, -90, 2.0); arrow(G, 0, 10.0, HIGH + 0.9, -90); words(G, 1, 10.0, LOW - 2.4, "SLOW", 0.8, -90, 3.4)


def worn():
    tyres(G, 0, turn(13.2, HIGH + 1.0, 3.2, 8, 90, 6)); tyres(G, 1, turn(13.2, LOW - 1.0, 3.2, 180, 262, 6)); grate(G, 0, 7.4, 12.6, HIGH + 0.3)
    for k in (0, 1):
        for i, (x, y) in enumerate(((7.1, YS[2]), (12.9, YS[5]), (7.1, YS[7]), (19.5, YS[9]))): drain(G, k, x + (0.9 if x < 19 else -0.9), y + 0.5); (pipe(G, k, x, y, side=(1, 0) if x < 19 else (-1, 0)) if k == 0 else None)
    for x, y in ((9.0, 5.0), (15.0, 26.0), (3.6, 58.0)): leak(G, 0, x, y, int(y))
    for i, (x, y, r, s, t) in enumerate(((9.5, 12.0, 1.8, 1.7, 1.3), (16.0, 60.0, 1.4, 1.8, 1.6), (9.8, 34.0, 1.6, 1.5, 0.3), (15.0, 85.0, 1.3, 1.6, 0.1))): blot(G, 1, x, y, r * 1.35, STAIN, H_["stain"], 14, i + 40, s, t); blot(G, 1, x, y, r, WATER, H_["water"], 14, i, s, t)
    for i, (k, a, b) in enumerate(((0, (6, 0), (15, 6)), (1, (2, -8), (13, -2)), (1, (6, 26), (18, 33)), (1, (14, 44), (19, 58)), (1, (1, 62), (6, 72)))): crack(G, k, a, b, i + 20, i % 2 == 0)
    for i, (k, x, y) in enumerate(((1, 0.8, 92.4), (1, 19.0, 92.4), (0, 19.0, 91.8), (1, 19.1, 41.0))): drift(G, k, x, y, 0.75, 18, i + 60)
    paper(G, 0, 5.0, 77.6, 8, 1.1, 30); paper(G, 1, 6.0, 80.0, 6, 1.0, 31)


def lights():
    for i, y in enumerate([YS[j] + BAY / 2 for j in range(0, 14)]):
        for j, x in enumerate((3.8, 16.2)):
            if x < 10 and 77 < y < 87: continue
            strip(G, 0, x, y, "l0", lit=(i + j) % 2 == 0, dead=(i, j) in ((3, 1), (7, 0)), radius=12, candela=900)
    for i in range(ROWS): strip(G, 0, *leg((i + 0.5) / ROWS, 0.3 if i % 2 else 0.7), "l0", radius=12, candela=900, dead=i == 6)
    for x, y, d in ((14.5, -9.0, ((-1, 0), (1, 0))), (14.5, 38.6, ((1, 0), (-1, 0))), (10.0, 84.0, ((1, 0), (-1, 0)))): mast(G, 1, x, y, "roof", d)
    for s in (0.25, 0.6, 0.9): mast(G, 1, *leg(s, 0.735), "roof", ((0.85, -0.5), (-0.85, 0.5)))


def signs():
    hang(G, 0, 10.0, HIGH + 1.4, "UP TO LEVEL 2", (0, 1), 3.2, both="SLOW") if above(G, 0, 10.0, HIGH + 1.4) else None; hang(G, 0, 4.6, 76.4, "STAIRS", (0, -1), 2.2, both="LEVEL 1"); hang(G, 0, 3.8, 71.2, "EXIT", (0, 1), 2.4, both="LEVEL 1")
    e = max((q for q in BANDS if q[0] == 1), key=lambda q: BANDS[q][0].a[0] == 0 and BANDS[q][0].length > 100 and 1 or 0); run = BANDS[e]; s = abs(run[0].a[1] - 52.0); lettering(run, s, Z[1] - 0.12, "BLANCO GARAGE", 0.62, WHITE, 6.4)
    for x, y, s in ((7.1, YS[3], -1), (12.9, YS[6], 1), (19.5, YS[10], -1)): fire_box(G, 0, x, y, (s, 0), y > 60)


def left():
    entrance(G, 0, Frame(0.0, 66.3, -math.pi / 2), 3.2, (True, False)); pay(G, 0, 5.4, 88.4, -math.pi / 2, True); pay(G, 1, 5.4, 88.4, -math.pi / 2)
    trolley(G, 0, 18.6, 78.6, 0.4, True); trolley(G, 1, 14.2, 90.0, 2.0)
    for x, y, l, t in ((9.0, 45.4, 0, 0), (11.4, 45.8, 1, 0.8)): cone(G, 1, x, y, bool(l), t)
    a = math.degrees(math.atan2(-OUT[1], -OUT[0])) % 360
    for k, x, y, way, model, flags, note in ((0, 2.8, 4.1, 1, "midsize00", 0, ""), (0, 17.2, -1.1, 180, "truck10", 0, ""), (0, 17.2, 27.5, 181, "hatch90", 0, ""), (0, 2.8, 30.1, 0, "minivan", 1, "looted"), (0, 2.8, 22.3, 0, "economy", 0, ""), (0, *leg(0.32, 0.86), a + 180, "suv00", 0, ""), (0, *leg(0.59, 0.14), a, "compact10", 0, ""),
                                            (1, 17.2, -1.1, 180, "estate", 0, ""), (1, 2.8, 9.1, 2, "van", 0, "of the crew that mends the hall"), (1, 17.2, 22.3, 179, "midsize20", 0, ""), (1, 2.8, 35.3, 0, "crossover", 0, ""), (1, 17.0, 30.1, 180, "fullsize90", 1, "looted"), (1, *leg(0.4, 0.14), a, "coupe", 0, ""), (1, *leg(0.75, 0.86), a + 180, "truck90", 8, "burnt")): G.car(k, x, y, way % 360, model, flags, note, False)


# The king's men.
ROOF, RAIL_TOP = 32.25 - 16.35, 33.2 - 16.35  # the hall's roof and its parapet, in this model's heights
WALL = -14.7  # the hall's back wall
TOPZ, STEEP, WIDE = RAIL_TOP + 0.32, 5.1, 1.5


def siege_stair():
    """Three flights of planks in one line, on trestles that stand in the service road: from the upper deck over the road onto the parapet of the hall."""
    room, kit = G.room, G.kit; foot = 3.3; rise = (TOPZ - Z[1]) / 3; x, z, prev = foot, Z[1], G.piece(1, foot - 0.3, WAY).name; ropes = []
    for i in range(3):
        a, b = (x, WAY, z), (x - STEEP, WAY, z + rise); end = b[0] - (1.2 if i < 2 else 1.75); legs = []
        for s in (-1, 1):
            px, py = b[0] - 0.45 if i < 2 else WALL + 0.28, WAY + s * (WIDE / 2 + 0.12); deck = px > 0.3; low = Z[1] if deck else G.land(px, py) - 0.3; h = b[2] - 0.14 - low; held = G.piece(1, px, py).name if deck else G.footing(0, px, py, (0.5, 0.5), low + 0.1)
            p = kit.panel(G.id("o.trestle"), "column", "woodPost", (px, py, low + h / 2), 0, 0, (0.3, h, 0.3), 1 if deck else 0, supports=held, set=SET, health=420); m = p.mesh((px, py, low)); legs.append(p.name)
            m.tube((0, 0, 0), (0, 0, h), 0.13, TIMBER, 7, 0.1)
            for e in (-1, 1): m.beam((e * 1.1 if not (i == 2 and e < 0) else 0.0, 0, 0), (0, 0, h * 0.55), 0.1, 0.1, TIMBER, caps=False)  # props along the way
            if s > 0:  # crosses between the two legs, one per four metres
                n = max(1, round(h / 3.6)); w = -2 * (WIDE / 2 + 0.12)
                for j in range(n): lo, hi = h * j / n + 0.3, h * (j + 1) / n - 0.1; m.beam((0.12, 0, lo), (0.12, w, hi), 0.05, 0.12, TIMBER, caps=False); m.beam((-0.12, w, lo), (-0.12, 0, hi), 0.05, 0.12, TIMBER, caps=False); m.tube((0, 0.2, hi), (0, w - 0.2, hi), 0.06, TIMBER, 6); [m.tube((0, v, hi - 0.12), (0, v, hi + 0.12), 0.15, ROPE, 7, caps=False) for v in (0, w)]
        l = kit.panel(G.id("o.landing"), "floor", "woodFloor", ((b[0] + end) / 2, WAY, b[2] - 0.06), 0, 0, (b[0] - end, WIDE + 0.5, 0.12), i + 2, supports=",".join(legs), need=0.6, set=SET); m = l.mesh((0, 0, 0)); n = 6
        for j in range(n): u, v = end + (b[0] - end) * j / n, end + (b[0] - end) * (j + 1) / n - 0.02; o = 0.06 * roll("plank", i, j); m.box((u, WAY - WIDE / 2 - 0.25 - o, b[2] - 0.06), (v, WAY + WIDE / 2 + 0.25 + o / 2, b[2]), ("planks#8a6a45@0.45", "planks#7a5b3a@0.5", "planks#94754e@0.4")[(i + j) % 3])
        for s in (-1, 1): m.beam((end + 0.05, WAY + s * 0.6, b[2] - 0.12), (b[0], WAY + s * 0.6, b[2] - 0.12), 0.12, 0.12, TIMBER)
        f = room.stairs(G.id("o.flight"), a, b, WIDE, i + 2, "planks#8a6a45@0.45", riser="planks#6b5136@0.5", under="planks#5f452c@0.5", build="woodFloor", supports=f"{prev},{l.name}"); f.props["set"] = SET; f.props["need"] = 0.6
        sm = Sloped(f, False); up = lambda t, s, h: (a[0] + (b[0] - a[0]) * t, WAY + s * (WIDE / 2 - 0.03), z + rise * t + h)
        for s in (-1, 1):
            ts = [0.04, 0.35, 0.66, 0.97]; [sm.beam(up(t, s, 0), up(t, s, 1.0), 0.06, 0.06, TIMBER, up=(1, 0, 0)) for t in ts]
            for t, e in zip(ts, ts[1:]): c = (t + e) / 2; sm.beam(up(t, s, 0.96), up(c, s, 0.86), 0.03, 0.03, ROPE, caps=False); sm.beam(up(c, s, 0.86), up(e, s, 0.96), 0.03, 0.03, ROPE, caps=False)
        x, z, prev = end, b[2], l.name; ropes.append((*b, end))
    G.walks["siege stair, from the deck to the hall's roof"] = [(8.0, WAY, Z[1]), (foot + 0.6, WAY, Z[1])] + [p for bx, _, bz, e in ropes for p in ((bx - 0.2, WAY, bz), (e + 0.35, WAY, bz))]
    kit.place("Occupation: set `occupied`", "Foot of the siege stair", (foot + 1.2, WAY, Z[1]), "upper deck; three flights of planks over the service road, 37 degrees"); kit.place("Occupation: set `occupied`", "Head of the siege stair", (x + 0.7, WAY, z), "one step over the parapet of Blanco Hall, 1.3 m above its roof; shoot a trestle and what stands on it comes down")


def army():
    siege_stair(); sacks(G, 1, 6.9, 17.4, 0.25, 2.6); sacks(G, 1, 7.4, 24.2, -0.3, 2.6); brazier(G, 1, 8.6, 20.6, 560); crate(G, 1, 5.0, 24.6, 0.3, True); flag(G, 1, 4.4, 17.2, math.pi)
    lookout(G, 1, Frame(17.0, 48.0, -math.pi / 2), "over the slope south of the garage"); stable(G, 0, Frame(17.4, 13.0, -math.pi / 2), 4, "four, on the ground deck, dry and out of the wind"); bed(G, 0, 17.6, 21.4, math.pi, WOOL, 0, SET); bed(G, 0, 17.6, 22.8, math.pi - 0.06, BLUECLOTH, 1, SET)
    stakes(G, 0, 1.6, 68.3, math.pi / 2, 2.4); stakes(G, 0, *west(0.17, -1.6), math.atan2(A0[1] - A1[1], A0[0] - A1[0]), 2.2); G.kit.place("Occupation: set `occupied`", "Guard at the siege stair", (6.4, WAY, Z[1]), "two walls of sacks and a fire")


def everything(): driving(); worn(); columns(G); lights(); signs(); left(); army()
