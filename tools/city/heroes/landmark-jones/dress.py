"""Jones inside: six counters round the food court, the kitchen behind them, the seating hall with its loft, the end block, the yard floor.

Floors read apart: pale concrete, wood and six colours on the main floor; warm boards and sofas in the loft; green floor, block walls
and orange lines at yard level. Then the army's field kitchen (`occupied`), most of it out under the pergola.
"""
import math

import lab
import pieces as P
from inside import Looks
from kit import add, mul
from pieces import *  # noqa: F401,F403

HP, PI = math.pi / 2, math.pi
OAK, METAL, MINT, SAND = "planks#b98d5e@0.15", "paint#3a3f42@0.2", "paint#7fa08c@0.15", "paint#c9a45a@0.15"
STALLS = (("THE GRILL", "paint#b3372b@0.12", "BURGERS", ["SINGLE   6", "DOUBLE   8", "FRIES   3"]), ("PASTA BAR", "paint#d9a02f@0.12", "PASTA", ["PENNE RED   7", "PENNE WHITE   7", "GARLIC BREAD   2"]), ("GREEN BOWL", "paint#5d8a45@0.12", "SALADS", ["SMALL   5", "LARGE   7", "SOUP   4"]),
          ("NOODLE HOUSE", "paint#2f6f8f@0.12", "NOODLES", ["BEEF BROTH   8", "TOFU BROTH   7", "DUMPLINGS   5"]), ("TACO WINDOW", "paint#d0692c@0.12", "TACOS", ["BRISKET   4", "BEAN   3", "EGG   3"]), ("SWEET CORNER", "paint#8a4a78@0.12", "SWEETS", ["PIE   3", "COBBLER   4", "ICE CREAM   3"]))


def build(g):
    crew = g["CREW"]; rooms(g); court(g); stalls(g); kitchen(g); west(g); hall(g); loft(g); end(g); below(g)
    crew.set = "occupied"; army(g); crew.set = None


def rooms(g):
    b, F, U, L, R, A, ANG, D, IR, PLAIN, RAWL = (g[k] for k in ("b", "F", "U", "L", "R", "A", "ANG", "D", "IR", "PLAIN", "RAWL")); hi = R - 0.3; LOOK = g["LOOK"]
    rail = lambda n, a, c, z, st: b.rail(f"rail.{n}", a, c, z, st, 1.05, IR)
    for t, w in (("a", g["WA"]), ("b", g["WB"])): rail(f"{t}1", (w[0] - 0.05, w[1] + 0.1), (w[0] - 0.05, w[3]), F, 2); rail(f"{t}2", (w[2] + 0.05, w[1] + 0.1), (w[2] + 0.05, w[3]), F, 2); rail(f"{t}3", (w[0] - 0.05, w[3] + 0.05), (w[2] + 0.05, w[3] + 0.05), F, 2)
    # A vestibule at the lawn door, the rooms west of the kitchen.
    split(g, "v1", (-9.0, 9.8), (-9.0, 14.7), F, hi, 1, [D(2.4, 1.3)]); split(g, "v2", (-9.0, 14.7), (-2.12, 14.7), F, hi, 1, [D(4.6, 1.3)], look=LOOK)
    split(g, "d1", (-34.0, 9.8), (-34.0, 36.5), F, hi, 1, [D(3.4, 1.3), D(11.8, 1.8, leaf=None), D(20.6, 1.4)]); split(g, "d2", (-34.0, 19.3), (-24.12, 19.3), F, hi, 1, [D(5.0, 1.6, leaf=None)]); split(g, "d3", (-43.1, 19.3), (-34.0, 19.3), F, hi, 1, [D(6.6, 1.3)]); split(g, "d4", (-43.1, 28.4), (-34.0, 28.4), F, hi, 1, [D(2.7, 1.6, leaf=None), D(7.4, 1.3)])
    # The loft: closed below the glass, a rail toward the light.
    for n, a, c in (("s", (9.35, 16.5), (21.4, 16.5)), ("n", (21.4, 23.5), (9.35, 23.5)), ("w", (9.4, 23.5), (9.4, 16.5))): split(g, f"lo{n}", A(*a), A(*c), U, R - 0.28, 2, look=LOOK, build="studSiding", t=0.14)
    rail("lo", A(21.35, 18.35), A(21.35, 21.65), U, 2)
    # The end block.
    split(g, "e1", A(46.0, 1.0), A(46.0, 26.3), F, hi, 1, [D(4.6, 1.5), D(10.8, 3.6, 2.9, leaf=None), D(17.6, 3.6, 2.9, leaf=None), D(23.2, 1.2)], look=LOOK); split(g, "e2", A(46.1, 9.7), A(53.7, 9.7), F, hi, 1, [D(5.6, 1.4)], look=LOOK); split(g, "e3", A(46.1, 21.9), A(53.7, 21.9), F, hi, 1, [D(1.6, 1.2), D(5.6, 1.2)], look=LOOK); split(g, "e4", A(50.0, 22.0), A(50.0, 26.0), F, hi, 1, [D(3.3, 1.1)])
    # Yard floor: cold stores between the stairs, the long store along the hill.
    cold = Looks("paint#dfe3e2@0.12", None, None, "steel#a9adb0@0.1", "steel#c3c7c8@0.1", "steel#8e9294@0.2"); top = F - 0.3
    split(g, "y1", (-43.1, 24.2), (-2.3, 24.2), L, top, 0, [D(2.7, 1.6), D(9.2, 1.2), D(17.0, 2.6, leaf=None), D(27.0, 2.6, leaf=None), D(37.4, 1.6)], look=RAWL); split(g, "y2", (-37.0, 24.3), (-37.0, 36.5), L, top, 0, [D(9.6, 1.3, panels="none")], look=cold, t=0.2, build="metalSheet"); split(g, "y3", (-31.0, 24.3), (-31.0, 36.5), L, top, 0, [D(2.8, 1.3, panels="none"), D(9.4, 1.3, panels="none")], look=cold, t=0.2, build="metalSheet"); split(g, "y4", (-36.9, 30.4), (-31.1, 30.4), L, top, 0, [D(1.6, 1.2, panels="none")], look=cold, t=0.2, build="metalSheet"); split(g, "y5", (-9.0, 24.3), (-9.0, 36.5), L, top, 0, [D(2.6, 1.8, leaf=None), D(8.6, 1.4)], look=RAWL)


def seat4(g, x, y, z, st, turn=0.0, w=1.1, d=0.8, top=OAK, wood=METAL, seat=None, tidy=0.72, n=4, style="post"):
    crew = g["CREW"]; r = crew.rnd; m = P.table(crew, x, y, z, w, d, st, turn, top, style=style); P.table_things(m, r, w / 2, d / 2, 0.75, min(n, 4), tidy); c, s = math.cos(turn), math.sin(turn); k = n // 2
    for i in range(k):
        for q in (-1, 1):
            if r.random() < 0.06: continue
            u, v = (i - (k - 1) / 2) * min(0.62, w / k), q * (d / 2 + r.uniform(0.2, 0.34)); px, py = x + u * c - v * s, y + u * s + v * c; P.chair(g["b"].on(x, y, z), px, py, z, turn + (0 if q < 0 else PI) + r.uniform(-0.16, 0.16), wood, seat)


def court(g):
    b, F, crew, r = g["b"], g["F"], g["CREW"], g["CREW"].rnd; H = g["R"] - 0.3
    for x in (5.4, 11.6, 17.6, 23.4):
        for i, y in enumerate((11.8, 14.2, 18.4, 23.6, 26.0)):
            if (x, y) in ((11.6, 18.4), (17.6, 18.4)) or (x > 23 and y in (23.6,)): continue
            seat4(g, x, y, F, 1, 0.0 if i % 2 else HP * 0, wood=(METAL, MINT)[(i + int(x)) % 2])
    # Drinks and salt in the middle, trays at the way out of the counters, bins by the exits.
    counter(g, 11.2, 20.3, 18.4, 21.3, F, "y-", 1, body="planks#8a6240@0.2", guard=False); m = crew.on(14.8, 20.85, F, 0, 0.92)
    for i, tone in enumerate(("paint#8a2420", "paint#2f6b46", "paint#b8792f", "paint#35506a", "paint#8a4a78", "paint#d8d2c0")): u = -2.9 + i * 0.44; m.box((u - 0.15, -0.2, 0), (u + 0.15, 0.2, 0.62), DARK, "z-"); m.upright([(u - 0.11, 0.33), (u + 0.11, 0.33), (u + 0.11, 0.56), (u - 0.11, 0.56)], -0.202, tone + "@0!0.25", -1); m.box((u - 0.03, -0.27, 0.16), (u + 0.03, -0.2, 0.28), INOX)
    for i in range(3): m.lathe([(0.15, 0), (0.15, 0.4), (0.05, 0.46), (0.0, 0.47)], (0.2 + i * 0.42, 0, 0), INOX, 10)
    [m.lathe([(0.04, 0), (0.05, 0.3), (0.0, 0.3)], (1.6 + (i % 5) * 0.13, -0.15 + (i // 5) * 0.16, 0), PAPER, 7) for i in range(10)]; [m.box((2.45 + i * 0.28, -0.2, 0), (2.66 + i * 0.28, 0.16, 0.16), "planks#6b4a30@0.2") for i in range(4)]
    for x, y in ((3.6, 27.6), (22.6, 27.9)):
        m = crew.thing("trays", x, y, F, 0.62, 0.5, 1.15, 1, 0, build="metalSheet"); [m.box((s * 0.29 - 0.015, t * 0.22 - 0.015, 0), (s * 0.29 + 0.015, t * 0.22 + 0.015, 0.75), INOX2, "z- z+") for s in (-1, 1) for t in (-1, 1)]; m.box((-0.31, -0.24, 0.72), (0.31, 0.24, 0.75), INOX); [m.box((-0.24, -0.18, 0.75 + i * 0.028), (0.24, 0.18, 0.768 + i * 0.028), "paint#3f4a4e@0.2") for i in range(13)]
    [P.bin_(crew, x, y, F, 1, 1, t) for x, y, t in ((25.4, 30.2, HP), (25.4, 14.2, HP), (3.2, 10.3, 0), (4.0, 10.3, 0))]
    m = crew.thing("trayreturn", -1.45, 11.0, F, 1.9, 0.75, 1.9, 1, -HP, build="metalSheet"); m.box((-0.95, -0.37, 0), (0.95, 0.35, 1.9), INOX, "z-"); [m.box((-0.85, 0.35, 0.3 + i * 0.4), (0.85, 0.36, 0.55 + i * 0.4), DARK, "y-") for i in range(3)]; m.text("TRAYS HERE", (0, 0.362, 1.62), 0.13, "paint#b3372b@0.1", 0.003, right=(-1, 0, 0), fit=1.6)
    for x, y in ((8.4, 13.0), (14.6, 13.0), (20.6, 13.0), (8.4, 24.8), (14.6, 24.8), (20.6, 24.8), (14.8, 18.6)): P.pendant(crew, x, y, F + 2.7, H, "court", 0.55, 1300, 12, shade=("paint#b3372b@0.1", "paint#2f6f8f@0.1", "paint#d9a02f@0.1", "paint#5d8a45@0.1")[int(x + y) % 4])
    m = b.on(12, 18, F)
    for x0, x1, y0, y1 in ((3.0, 25.6, 16.05, 16.35), (3.0, 25.6, 22.6, 22.9)): n = 5; [b.on((x0 + (x1 - x0) * (i + 0.5) / n), y0, F).face([(x0 + (x1 - x0) * i / n, y0, F + 0.004), (x0 + (x1 - x0) * (i + 1) / n, y0, F + 0.004), (x0 + (x1 - x0) * (i + 1) / n, y1, F + 0.004), (x0 + (x1 - x0) * i / n, y1, F + 0.004)], STALLS[i][1], (0, 0, 1)) for i in range(n)]
    P.exit_sign(crew, 25.86, 31.3, F + 2.6, (-1, 0)); P.extinguisher(crew, 25.86, 27.6, F, (-1, 0)); b.clock(14.0, 32.86, F, (0, -1), 3.1); b.cork(25.86, 12.6, F, (-1, 0), 1.6, 1.1, 3)


def stall(g, i, x, y, w, d, face, gear):
    """One counter: fins and a sign band in its colour, serving counter, a menu, its own machines. (x, y) is the middle of the front."""
    b, F, crew = g["b"], g["F"], g["CREW"]; name, tone, title, lines = STALLS[i]; H = g["R"] - 0.3; east = face == "x+"; look = Looks(tone, None, None, DARK, None, None)
    at = (lambda u, v: (x - v, y + u)) if east else (lambda u, v: (x + u, y + v)); turn = -HP if east else PI; out = (1, 0) if east else (0, -1); a = w / 2; fins = []
    for s in (-1, 1):
        n0 = len(g["kit"].panels); split(g, f"st{i}{s}", at(s * a, 0.05), at(s * a, d), F, H, 1, look=look, t=0.14); fins += [p.name for p in g["kit"].panels[n0:]][:1]
    c0, c1 = at(-a + 0.05, 0.12), at(a - 0.05, 0.12); n0 = len(g["kit"].panels); split(g, f"sign{i}", c0, c1, F + 2.35, F + 3.2, 2, look=look, t=0.12, supports=",".join(fins), step=8)
    p = g["kit"].panels[n0]; m = P.Held(p, True); r = (0, 1, 0) if east else (1, 0, 0); q = at(0, 0.055 - 0.01); m.text(name, (*q, F + 2.6), 0.4, CREAM, 0.012, right=r, fit=w - 0.8); st = [at(s, 0.5) for s in (-a + 0.9, a - 0.9)]
    cx = [at(-a + 0.35, 0.35), at(a - 1.35, 1.1)]; counter(g, min(cx[0][0], cx[1][0]), min(cx[0][1], cx[1][1]), max(cx[0][0], cx[1][0]), max(cx[0][1], cx[1][1]), F, face if east else "y-", 1, body=tone.replace("@0.12", "@0.2"), wells=max(3, int(w / 0.95)))
    hx = at(0, d - 0.14 if not east else d - 0.02); menu(g, *at(-w * 0.22, d - 0.14), F + 2.2, out, title, lines, 1.5, 0.95, field=DARK); tone and menu(g, *at(w * 0.22, d - 0.14), F + 2.2, out, "TODAY", lines[::-1], 1.2, 0.95, field=DARK)
    for k, (kind, u, wd) in enumerate(gear):
        px, py = at(u, d - 0.62)
        if kind == "fridge": P.fridge(crew, px, py, F, 1, turn, 1 if wd < 1 else 2, True)
        elif kind == "table": P.steel_table(crew, px, py, F, wd, 0.7, 1, turn, load=P.prep(crew))
        else: P.cooker(crew, px, py, F, 1, turn, wd, kind)
    for u in ([0] if w < 6 else [-w / 4, w / 4]): P.tube_light(crew, *at(u, 1.9), H, 1.3, 1 if east else 0, "court", 900, 7, "#fff4e2")



def stalls(g):
    # Three against the kitchen wall, three against the service way. Their back doors keep free of machines.
    stall(g, 0, 2.0, 18.9, 6.2, 3.9, "x+", (("griddle", -1.4, 1.6), ("fryer", -0.1 - 0.1, 0.8))); stall(g, 1, 2.0, 24.4, 4.4, 3.9, "x+", (("range", -1.0, 1.6), ("table", 1.0, 1.6))); stall(g, 2, 2.0, 29.8, 5.6, 3.9, "x+", (("fridge", 1.9, 1.3), ("table", 0.45, 1.3)))
    stall(g, 3, 7.4, 29.6, 5.6, 3.3, "y-", (("kettle", 1.5, 1.6), ("table", -1.9, 1.2))); stall(g, 4, 13.6, 29.6, 6.0, 3.3, "y-", (("griddle", -1.7, 1.6), ("table", 1.7, 1.6))); stall(g, 5, 19.9, 29.6, 5.6, 3.3, "y-", (("fridge", -1.7, 1.3), ("table", 1.8, 1.3)))


def kitchen(g):
    b, F, crew, r = g["b"], g["F"], g["CREW"], g["CREW"].rnd; H = g["R"] - 0.3; lo = P.prep(crew)
    for x, ts in ((-12.6, HP), (-11.7, -HP)):
        for (k, w), y in zip((("range", 2.4), ("griddle", 1.8), ("fryer", 1.2)) if x < -12 else (("oven", 1.8), ("range", 2.4), ("oven", 1.0)), (18.0, 20.3, 22.0) if x < -12 else (17.8, 20.1, 22.0)): P.cooker(crew, x, y, F, 1, ts, w, k)
    P.hood(crew, -12.15, 19.9, F + 2.05, 2.6, 6.4, H)
    for y, w in ((25.2, 1.95), (27.3, 1.95)): P.cooker(crew, -12.2, y, F, 1, HP, w, "kettle")
    P.hood(crew, -12.2, 26.2, F + 2.05, 2.1, 4.4, H)
    for x, y, w, t in ((-16.8, 18.4, 2.6, HP), (-16.8, 25.4, 2.6, HP), (-5.4, 17.2, 2.4, 0), (-5.6, 21.8, 2.6, HP), (-20.4, 13.0, 2.6, 0), (-13.0, 12.6, 2.6, 0), (-19.8, 33.0, 2.4, 0)): P.steel_table(crew, x, y, F, w, 0.8, 1, t, load=lo)
    for y in (15.8, 17.4, 24.2): P.fridge(crew, -23.4, y, F, 1, -HP, 2)
    P.sink(crew, -14.5, 35.95, F, 1, PI, 3); P.sink(crew, -16.4, 10.4, F, 1, 0, 2); [P.rack(crew, x, 36.1, F, 1, PI, 1.8, load=k) for x, k in ((-17.4, "pans"), (-21.6, "stores"), (-10.6, "plates"))]; [P.rack(crew, x, 10.25, F, 1, 0, 1.8, load=k) for x, k in ((-20.0, "stores"), (-11.4, "pans"))]
    [P.cart(crew, x, y, F, 1, t) for x, y, t in ((-20.0, 22.6, 0.1), (-20.8, 22.7, 0), (-8.8, 27.2, HP))]; [P.bin_(crew, x, y, F, 1) for x, y in ((-15.2, 22.6), (-8.0, 19.4), (-18.0, 30.4))]; P.bucket(b.on(-22.8, 10.6, F), -23.2, 10.6, F)
    tiles(g, (-23.88, 36.4), (-23.88, 9.9), F, 2.1, [(6.7 - 0.8, 7.3 + 0.8 - 0.6), (13.9, 16.9 - 0.6 + 0.4), (23.0, 24.6)]); tiles(g, (-2.12, 14.9), (-2.12, 32.9), F, 2.1, [(4.6, 6.5), (13.1, 14.9)])
    for x, y in ((-20, 12.4), (-13.5, 12.4), (-18.4, 18.0), (-18.4, 25.0), (-8.4, 18.0), (-6.2, 24.6), (-19.5, 31.4), (-12.6, 32.4), (-15.6, 21.8)): P.tube_light(crew, x, y, H, 1.5, 1, "kitchen", 1050, 9)
    b.clock(-23.86, 22.2 + 0.6, F, (1, 0), 2.6); P.extinguisher(crew, -23.86, 14.6, F, (1, 0))
    m = b.on(-14, 20, F); [m.box((x - 0.35, y - 1.1, F + 0.001), (x + 0.35, y + 1.1, F + 0.012), "paint#3f4244@0.4", "z-") for x, y in ((-13.9, 18.4), (-13.9, 21.4), (-10.5, 19.4), (-13.9, 26.2))]
    # The service way behind the three south counters.
    [P.rack(crew, x, 36.15, F, 1, PI, 2.0, load=k) for x, k in ((5.0, "stores"), (9.4, "plates"), (14.6, "stores"), (19.2, "pans"))]; P.cart(crew, 24.6, 35.8, F, 1, 0.0); [P.tube_light(crew, x, 34.8, H, 1.5, 0, "kitchen", 800, 8) for x in (0.0, 6.6, 13.2, 19.8)]; P.bin_(crew, 16.6, 36.1, F, 1)
    # Vestibule at the lawn door.
    b.cork(-2.14, 11.0, F, (-1, 0), 1.3, 1.0, 9); crew.lamp(-5.6, 12.2, F + 2.8, "#ffe6c4", 600, 8, "court"); m = b.on(-5.4, 12, F); m.face([(-6.6, 9.9, F + 0.006), (-4.2, 9.9, F + 0.006), (-4.2, 12.2, F + 0.006), (-6.6, 12.2, F + 0.006)], "carpet#3a3d3f@0.4", (0, 0, 1)); P.plate(crew, -9.0 + 2.5, 14.6, F + 1.6, (0, -1), ["KITCHEN", "STAFF ONLY"], 0.5, 0.26)


def west(g):
    b, F, crew, r = g["b"], g["F"], g["CREW"], g["CREW"].rnd; H = g["R"] - 0.3
    # Dish room: washer with its belts, carts, racks of plates.
    m = crew.thing("washer", -29.0, 17.0, F, 2.6, 1.0, 1.75, 1, 0, build="metalSheet"); m.box((-1.3, -0.5, 0.15), (1.3, 0.5, 1.75), INOX, "z-"); [m.box((u - 0.35, -0.512, 0.55), (u + 0.35, -0.5, 1.5), INOX2) for u in (-0.6, 0.6)]; [m.box((s * 1.3 - 0.01, -0.36, 0.86), (s * 1.3 + 0.01, 0.36, 1.35), DARK) for s in (-1, 1)]; m.tube((0, 0, 1.75), (0, 0, H - F), 0.16, INOX2, 9)
    for x in (-31.4, -26.6):
        m = crew.thing("dishbelt", x, 17.0, F, 2.2, 0.8, 0.92, 1, 0, build="metalSheet"); m.box((-1.1, -0.4, 0.74), (1.1, 0.4, 0.9), INOX); m.face([(-1.05, -0.32, 0.905), (1.05, -0.32, 0.905), (1.05, 0.32, 0.905), (-1.05, 0.32, 0.905)], "paint#2a2d2f@0.3", (0, 0, 1)); [m.box((u - 0.025, v - 0.025, 0), (u + 0.025, v + 0.025, 0.74), INOX2, "z- z+") for u in (-1.0, 1.0) for v in (-0.34, 0.34)]; [m.lathe([(0.1, 0.905), (0.13, 0.97 + 0.02 * (i % 3)), (0.0, 0.95)], (-0.8 + i * 0.4, 0.05 * (i % 2), 0), WHITE, 8) for i in range(5)]
    [P.rack(crew, x, 10.25, F, 1, 0, 1.8, load="plates") for x in (-32.6, -30.6, -28.4)]; [P.cart(crew, x, 13.4, F, 1, 0.05) for x in (-27.4, -28.2)]; P.sink(crew, -25.4, 10.35, F, 1, 0, 2); [P.tube_light(crew, x, 13.6, H, 1.5, 0, "kitchen", 950, 9) for x in (-31.6, -26.6)]; P.bin_(crew, -32.8, 13.0, F, 1)
    # Preparation: vegetables, a slicer, long tables.
    for x, y, t in ((-31.4, 24.8, HP), (-28.4, 24.8, HP), (-28.6, 31.6, 0)): P.steel_table(crew, x, y, F, 2.8, 0.85, 1, t, load=P.prep(crew))
    m = b.on(-26.6, 34.6, F); [P.crate(m, -27.2 + i * 0.66, 35.9, F + 0.29 * k, fill=("paint#6d7d3a@0.15", "paint#a03524@0.15", "paint#b8792f@0.15", "paint#cbb88a@0.15")[(i + k) % 4]) for i in range(4) for k in range(1 + i % 2)]; [P.fridge(crew, x, 36.0, F, 1, PI, 2) for x in (-33.0, -31.4)]; [P.tube_light(crew, x, y, H, 1.5, 1, "kitchen", 950, 9) for x, y in ((-29.9, 22.4), (-29.9, 28.0), (-29.9, 33.6))]; b.poster(-33.86, 34.0, F, (1, 0), ["FOUR BOARDS"], ["GREEN  LEAVES", "RED  MEAT", "BLUE  FISH", "YELLOW  BIRDS"])
    # Staff room.
    for x, y in ((-40.4, 12.0), (-37.6, 12.0)): seat4(g, x, y, F, 1, 0.0, 1.6, 0.8, "paint#d2cdbb@0.15", "paint#4a5a58@0.2", tidy=0.3)
    for i in range(5): m = crew.thing("lockers", -39.8 + i * 1.02, 18.9, F, 1.0, 0.45, 1.85, 1, PI, build="metalSheet"); m.box((-0.5, -0.22, 0), (0.5, 0.2, 1.85), "paint#5d6f74@0.25", "z-"); [m.box((-0.48 + k * 0.33, 0.2, 0.08 + j * 0.88), (-0.18 + k * 0.33, 0.22, 0.9 + j * 0.88), "paint#66797e@0.2", "y-") for k in range(3) for j in range(2)]
    m = crew.thing("sofa", -42.6, 17.4, F, 1.9, 0.85, 0.85, 1, -HP); m.box((-0.95, -0.42, 0.1), (0.95, 0.4, 0.42), "canvas#4a5a58@0.35", "z-"); m.box((-0.95, -0.42, 0.42), (0.95, -0.16, 0.85), "canvas#4a5a58@0.35", "z-"); P.fridge(crew, -35.0, 10.4, F, 1, 0, 1); b.cork(-34.12, 16.6, F, (-1, 0), 1.3, 1.0, 15); [P.tube_light(crew, x, 14.6, H, 1.4, 1, "office", 800, 8, "#fff4e2") for x in (-40.6, -37.0)]; P.bin_(crew, -36.4, 10.4, F, 1)
    # The manager: desk, files, a chalk board with the week.
    m = crew.thing("desk", -40.2, 25.6, F, 1.8, 0.8, 0.76, 1, 0); m.box((-0.9, -0.4, 0.72), (0.9, 0.4, 0.76), WOOD2); [m.box((s * 0.62 - 0.25, -0.36, 0), (s * 0.62 + 0.25, 0.34, 0.72), "paint#6a6f70@0.2", "z-") for s in (-1, 1)]; lab.monitor(Frame(0, 0, PI), m, 0.3, 0.05, 0.76, on=True); m.box((-0.62, -0.2, 0.76), (-0.3, 0.1, 0.83), PAPER, "z-"); P.chair(b.on(-40.2, 24.7, F), -40.2, 24.75, F, 0.2, seat="canvas#3a4148@0.3"); b.shelf("menus", -42.95, 20.6, -42.6, 23.6, F, 2.1, 1, face=(1, 0), seed=8); P.framed(crew, -39.4, 28.3, F + 1.45, (0, -1), 0.9, 0.7, 41); [crew.lamp(-39, y, F + 2.7, "#ffeacb", 700, 8, "office") for y in (22, 26)]; seat4(g, -36.2, 23.4, F, 1, HP, 1.2, 0.8, tidy=0.6, n=2)
    [P.rack(crew, x, 36.1, F, 1, PI, 1.9, load="boxes") for x in (-36.4,)]; P.tube_light(crew, -38.6, 31.0, H, 1.4, 1, "office", 700, 8)


def hall(g):
    b, F, crew, A, ANG, r = g["b"], g["F"], g["CREW"], g["A"], g["ANG"], g["CREW"].rnd; H = g["R"] - 0.3; T = lambda u, v, t=0.0: (*A(u, v), F, 1, ANG + t); PEN = lambda u, v, z, **m: P.pendant(crew, *A(u, v), F + z, H, "hall", **m)
    # Along the windows: high tables; then tables for four, then booths of oak; round tables at the back.
    for i in range(16):
        if i in (4, 10): continue
        u = 46 - 2.875 * (i + 0.5)
        if i % 2: m = crew.thing("hightable", *A(u, 0.85), F, 2.0, 0.5, 1.02, 1, ANG); m.box((-1.0, -0.25, 0.97), (1.0, 0.25, 1.02), OAK); [m.box((s * 0.85 - 0.03, -0.03, 0), (s * 0.85 + 0.03, 0.03, 0.97), METAL, "z- z+") for s in (-1, 1)]; [P.stool(m, v, 0.55, 0, 0.72, 0.17, "planks#8a6240@0.2") for v in (-0.6, 0.05, 0.65)]
    for i, u in enumerate((4.4, 8.2, 12.0, 18.2, 22.0, 25.8, 35.0, 38.8, 42.6)):
        for j, v in enumerate((3.6, 6.4)): seat4(g, *T(u + (0.5 if j else 0), v, 0.0 if (i + j) % 3 else 0.1), w=1.5, d=0.85, wood=(OAK, METAL)[(i // 3 + j) % 2], tidy=0.75)
        if i % 2 == 0: PEN(u + 0.2, 5.0, 2.35, wide=0.42, candela=1000, radius=10, shade="paint#4b3a2e@0.1")
    for i, u in enumerate((11.0, 14.0, 17.0, 20.0, 26.0, 29.0, 32.0, 35.0)):  # booths back to back along the columns
        for s in (-1, 1):
            m = crew.thing("booth", *A(u, 11.4 + s * 1.35), F, 0.95, 2.0, 1.2, 1, ANG); m.box((-0.05, -1.0, 0), (0.05, 1.0, 1.2), "planks#8a6240@0.2", "z-"); [m.box((min(q * 0.05, q * 0.47), -0.98, 0.12), (max(q * 0.05, q * 0.47), 0.98, 0.46), "canvas#5f7f6a@0.25") or m.box((min(q * 0.05, q * 0.13), -0.98, 0.46), (max(q * 0.05, q * 0.13), 0.98, 1.1), "canvas#5f7f6a@0.25", "z-") for q in (-1, 1)]
            if i not in (3, 7): t = P.table(crew, *A(u + 1.5, 11.4 + s * 1.35), F, 0.85, 1.8, 1, ANG, OAK); P.table_things(t, r, 0.42, 0.85, 0.75, 4, 0.7)
        if i in (1, 5): PEN(u + 1.5, 11.4, 2.2, wide=0.5, candela=1100, radius=10, shade="paint#3d6b57@0.1")
    for u, v in ((3.0, 12.6), (3.6, 17.4), (5.2, 22.4), (37.0, 18.6), (41.6, 18.2), (37.6, 23.4), (42.2, 23.0), (42.0, 12.6)):
        m = crew.thing("round", *A(u, v), F, 1.25, 1.25, 0.75, 1); m.lathe([(0.66, 0.71), (0.68, 0.75), (0.0, 0.75)], (0, 0, 0), OAK, 14); m.tube((0, 0, 0.03), (0, 0, 0.71), 0.045, METAL, 7); m.lathe([(0.32, 0), (0.06, 0.05)], (0, 0, 0), METAL, 10); P.table_things(m, r, 0.4, 0.4, 0.75, 4, 0.75); [P.chair(m, 1.0 * math.cos(a), 1.0 * math.sin(a), 0, a + HP + r.uniform(-0.1, 0.1), (METAL, MINT)[k % 2]) for k, a in enumerate(q * 2 * PI / 5 + u for q in range(5))]
        PEN(u, v, 2.45, wide=0.36, candela=650, radius=8, light=v > 17)
    # Under the loft: a fireside with sofas, the shelf of board games.
    for u, v, t in ((12.2, 18.2, 0), (12.2, 21.8, PI), (18.0, 18.2, 0), (18.0, 21.8, PI)):
        m = crew.thing("sofa", *A(u, v), F, 2.1, 0.9, 0.82, 1, ANG + t); c = ("canvas#6e4a36@0.3", "canvas#5f7f6a@0.3")[u > 15]; m.box((-1.05, -0.45, 0.1), (1.05, 0.42, 0.42), c, "z-"); m.box((-1.05, -0.45, 0.42), (1.05, -0.18, 0.82), c, "z-"); [m.box((min(q * 1.05, q * 0.85), -0.45, 0.42), (max(q * 1.05, q * 0.85), 0.42, 0.6), c, "z-") for q in (-1, 1)]
    for u in (12.2, 18.0): m = crew.thing("lowtable", *A(u, 20.0), F, 1.4, 0.8, 0.42, 1, ANG); m.box((-0.7, -0.4, 0.36), (0.7, 0.4, 0.42), OAK); [m.box((s * 0.6 - 0.04, q * 0.32 - 0.04, 0), (s * 0.6 + 0.04, q * 0.32 + 0.04, 0.36), METAL, "z- z+") for s in (-1, 1) for q in (-1, 1)]; m.box((-0.3, -0.15, 0.42), (0.05, 0.12, 0.46), "canvas#8a2f24@0.2"); m.lathe([(0.03, 0.42), (0.045, 0.54), (0.0, 0.44)], (0.35, 0.1, 0), WHITE, 8)
    [crew.lamp(*A(u, 20.0), F + 2.4, "#ffd9a0", 600, 8, "hall") for u in (12.2, 18.0)]
    for u, v in ((24.6, 20.0), (32.6, 17.4), (32.6, 22.6), (1.4, 25.2)):  # trees in tubs where the light falls
        m = crew.thing("tub", *A(u, v), F, 0.9, 0.9, 0.7, 1, build="limestone"); m.lathe([(0.34, 0), (0.46, 0.62), (0.48, 0.7), (0.4, 0.7), (0.38, 0.6), (0.0, 0.6)], (0, 0, 0), "clayTile#8a5a40@0.35", 12); m.tube((0, 0, 0.6), (0.06, 0.03, 2.4), 0.05, "planks#6a553d@0.4", 6)
        for k in range(9): a, z, q = k * 2.4, 1.7 + (k % 5) * 0.3, 0.55 + 0.25 * ((k * 3) % 4) / 3; m.lathe([(0.0, -0.22), (0.42 * q, -0.05), (0.3 * q, 0.2), (0.0, 0.3)], (0.4 * math.cos(a) * q, 0.4 * math.sin(a) * q, z), ("paint#56733f@0.25", "paint#4a6638@0.25", "paint#6a8448@0.25")[k % 3], 6)
    wall_ = lambda u, v, o: (*A(u, v), F, A.way(*o)[:2]); [P.framed(crew, *A(u, 26.98), F + 1.45, A.way(0, -1)[:2], 1.0, 0.72, 60 + int(u)) for u in (24.6, 38.4)]; P.exit_sign(crew, *A(27.0, 26.98), F + 2.7, A.way(0, -1)[:2]); [P.bin_(crew, *A(u, v), F, 1, 1, ANG + t) for u, v, t in ((26.0, 26.5, PI), (45.4, 10.4, HP), (45.4, 5.2 - 1.6, HP))]; P.extinguisher(crew, *A(37.8, 26.98), F, A.way(0, -1)[:2])
    m, at, rt = b.hung(*A(45.9, 14.2), F + 3.0, A.way(-1, 0)[:2], 3.2, 0.5, "planks#6b4a30@0.2", "paint#2a2320@0.1"); m.text("PLEASE STAY A WHILE", at(0, 0.16, 0.034), 0.2, SAND, 0.004, right=rt, fit=3.0)
    [P.pendant(crew, *A(u, 20), F + 4.4, 8.6, "hall", 0.7, 1500, 13, shade="paint#4b3a2e@0.1") for u in (25.4, 30.2)]


def loft(g):
    b, U, crew, A, ANG, r = g["b"], g["U"], g["CREW"], g["A"], g["ANG"], g["CREW"].rnd
    m = crew.thing("billiard", *A(17.6, 20.0), U, 2.5, 1.4, 0.82, 2, ANG); m.box((-1.25, -0.7, 0.62), (1.25, 0.7, 0.8), WOOD, "z+"); m.box((-1.13, -0.58, 0.76), (1.13, 0.58, 0.785), "carpet#2f6a4c@0.1", "z-"); [m.box((-1.25, min(s * 0.7, s * 0.6), 0.8), (1.25, max(s * 0.7, s * 0.6), 0.84), WOOD) or m.box((min(s * 1.25, s * 1.15), -0.6, 0.8), (max(s * 1.25, s * 1.15), 0.6, 0.84), WOOD) for s in (-1, 1)]; [m.box((s * 1.0 - 0.07, q * 0.5 - 0.07, 0), (s * 1.0 + 0.07, q * 0.5 + 0.07, 0.62), WOOD, "z- z+") for s in (-1, 1) for q in (-1, 1)]; [m.lathe([(0.0, 0.785), (0.028, 0.813), (0.0, 0.841)], (-0.7 + (i * 0.618 % 1) * 1.4, -0.4 + (i * 0.37 % 1) * 0.8, 0), ("paint#b3372b@0.05", "paint#d9a02f@0.05", "paint#2f6f8f@0.05", WHITE)[i % 4], 6) for i in range(9)]; m.beam((-0.3, -0.75, 0.86), (0.95, 0.2, 0.86), 0.02, 0.02, OAK)
    for u, v, t in ((12.4, 17.5, 0.0), (10.3, 20.0, -HP)):
        m = crew.thing("sofa", *A(u, v), U, 2.0, 0.9, 0.82, 2, ANG + t); c = "canvas#a0603a@0.3"; m.box((-1.0, -0.45, 0.1), (1.0, 0.42, 0.42), c, "z-"); m.box((-1.0, -0.45, 0.42), (1.0, -0.18, 0.82), c, "z-")
    m = crew.thing("lowtable", *A(12.4, 19.6), U, 1.2, 0.7, 0.42, 2, ANG); m.box((-0.6, -0.35, 0.36), (0.6, 0.35, 0.42), WOOD2); [m.box((s * 0.5 - 0.04, q * 0.28 - 0.04, 0), (s * 0.5 + 0.04, q * 0.28 + 0.04, 0.36), METAL, "z- z+") for s in (-1, 1) for q in (-1, 1)]; m.box((-0.2, -0.14, 0.42), (0.14, 0.12, 0.45), "canvas#2e3a47@0.35")
    m = b.on(*A(14, 20), U); q = [(*A(u, v), U + 0.006) for u, v in ((10.8, 18.2), (13.9, 18.2), (13.9, 21.2), (10.8, 21.2))]; m.face(q, "carpet#7a3f30@0.2", (0, 0, 1)); seat4(g, *A(15.6, 17.6), U, 2, ANG, 0.8, 0.8, WOOD2, WOOD, n=2)
    for i in range(3):  # shelves of borrowed books under the glass
        x, y = A(14.6 + i * 1.5, 23.15); m = crew.thing("bookcase", x, y, U, 1.4, 0.35, 0.74, 2, ANG + PI); m.box((-0.7, -0.17, 0), (0.7, 0.17, 0.74), WOOD, "z- y+"); u = -0.64
        while u < 0.6: w = r.uniform(0.03, 0.06); m.box((u, -0.08, 0.06), (u + w, 0.14, 0.06 + r.uniform(0.42, 0.58)), r.choice(("canvas#7b2a22@0.2", "canvas#35506a@0.2", "canvas#3d5a45@0.2", "canvas#c9a45a@0.2", "canvas#8a6240@0.2")), "z-"); u += w + 0.004
    for u in (12.0, 17.6): P.pendant(crew, *A(u, 20), U + 1.85, 8.4, "loft", 0.45, 850, 9, shade="steel#b08a3c@0.2", chain=False)


def end(g):
    b, F, crew, A, ANG, r = g["b"], g["F"], g["CREW"], g["A"], g["ANG"], g["CREW"].rnd; H = g["R"] - 0.3; W = lambda u, v: A.way(u, v)[:2]
    # The oak room: one long table, a sideboard, dark wood on the walls.
    for v in (3.6, 6.0): seat4(g, *A(50.0, v), F, 1, ANG + HP, 2.3, 1.1, "planks#6b4a30@0.15", WOOD, "canvas#6b2226@0.25", 0.9, 6, "legs")
    m = crew.thing("sideboard", *A(46.55, 7.6), F, 1.9, 0.5, 0.9, 1, ANG - HP); m.box((-0.95, -0.25, 0.06), (0.95, 0.24, 0.86), WOOD, "z-"); m.box((-1.0, -0.27, 0.86), (1.0, 0.27, 0.9), WOOD2); [m.upright([(u + 0.04, 0.14), (u + 0.58, 0.14), (u + 0.58, 0.78), (u + 0.04, 0.78)], 0.245, "planks#7c5a3b@0.2") for u in (-0.94, -0.31, 0.32)]; [m.lathe([(0.05, 0.9), (0.09, 1.05), (0.06, 1.2)], (u, 0, 0), INOX, 9) for u in (-0.5, -0.2)]
    [P.framed(crew, *A(46.1, v), F + 1.4, W(1, 0), 0.8, 1.0, 70 + i) for i, v in enumerate((2.2, 8.7))]; P.pendant(crew, *A(50, 4.8), F + 2.0, H, "end", 0.6, 1300, 10, shade="steel#b08a3c@0.2"); P.plate(crew, *A(45.88, 6.8), F + 1.6, W(-1, 0), ["OAK ROOM"], 0.46, 0.16)
    # Lobby: a desk for lost cards, a bench, a board with the week, coats.
    m = crew.thing("desk", *A(52.6, 13.4), F, 2.2, 0.7, 1.05, 1, ANG + HP); m.box((-1.1, -0.35, 0), (1.1, 0.3, 1.0), "planks#8a6240@0.2", "z-"); m.box((-1.15, -0.4, 1.0), (1.15, 0.36, 1.05), "granite#4a4641@0.1"); lab.monitor(Frame(0, 0, 0), m, -0.5, -0.1, 1.05, 0.2, 0.42, True); P.stool(b.on(*A(53.3, 13.4), F), *A(53.3, 13.4), F, 0.62)
    m = crew.thing("bench", *A(46.6, 14.3), F, 1.9, 0.45, 0.45, 1, ANG - HP); m.box((-0.95, -0.22, 0.4), (0.95, 0.22, 0.45), OAK); [m.box((s * 0.75 - 0.04, -0.2, 0), (s * 0.75 + 0.04, 0.2, 0.4), METAL, "z- z+") for s in (-1, 1)]; b.cork(*A(48.6, 9.82), F, W(0, 1), 1.6, 1.1, 21); menu(g, *A(49.4, 21.78), F + 1.3, W(0, -1), "THIS WEEK", ["MON  CHILI", "TUE  TACOS", "WED  PASTA", "THU  TURKEY", "FRI  FISH"], 1.3, 1.25)
    q = [(*A(u, v), F + 0.006) for u, v in ((50.6, 17.4), (53.8, 17.4), (53.8, 21.0), (50.6, 21.0))]; b.on(*A(52, 19), F).face(q, "carpet#3a3d3f@0.4", (0, 0, 1)); [crew.lamp(*A(50, v), F + 2.8, "#ffe2b8", 800, 9, "end") for v in (12.4, 18.8)]; P.exit_sign(crew, *A(53.66, 21.0), F + 2.7, W(-1, 0))
    # Washrooms: basins, mirrors, stalls.
    for u0, tag in ((46.1, "WOMEN"), (50.1, "MEN")):
        P.plate(crew, *A((48.6, 52.75)[tag == "MEN"], 21.8), F + 1.6, W(0, -1), [tag], 0.36, 0.16); u = u0 + (2.9 if tag == "WOMEN" else 2.9)
        m = crew.thing("basins", *A(u0 + 0.35 if tag == "WOMEN" else 53.35, 23.6), F, 1.7, 0.5, 0.86, 1, ANG + (-HP if tag == "WOMEN" else HP), build="metalSheet"); m.box((-0.85, -0.25, 0.74), (0.85, 0.25, 0.86), "granite#8d8a83@0.1"); [m.lathe([(0.17, 0.865), (0.1, 0.8), (0.0, 0.79)], (v, 0.02, 0), WHITE, 10) or m.tube((v, -0.18, 0.86), (v, -0.1, 1.04), 0.015, INOX, 6) for v in (-0.4, 0.4)]; m.upright([(-0.8, 1.1), (0.8, 1.1), (0.8, 1.75), (-0.8, 1.75)], -0.23, "steel#d5dadb@0.05")
        for k in range(2): m = None
        crew.lamp(*A(u0 + 1.8, 24.0), F + 2.7, "#eef3ff", 500, 6, "end")
    for u in (47.6, 48.7, 51.4, 52.5): m = crew.thing("cubicle", *A(u, 25.45), F, 1.0, 1.05, 1.95, 1, ANG, build="metalSheet"); m.box((-0.5, -0.52, 0.15), (0.5, -0.49, 1.95), "paint#7fa08c@0.15"); [m.box((min(s * 0.5, s * 0.47), -0.52, 0.15), (max(s * 0.5, s * 0.47), 0.5, 1.95), "paint#86a893@0.15") for s in (-1, 1)]; m.box((-0.3, -0.54, 0.95), (-0.24, -0.52, 1.1), INOX2)


def below(g):
    b, L, crew, r = g["b"], g["L"], g["CREW"], g["CREW"].rnd; H = g["F"] - 0.3; on = lambda x, y: b.on(x, y, L)
    for x0, y0, x1, y1 in ((-30.4, 25.2, -9.6, 25.3), (-30.4, 34.6, -9.6, 34.7)): [on((x0 + (x1 - x0) * (i + 0.5) / 5), y0).face([(x0 + (x1 - x0) * i / 5, y0, L + 0.004), (x0 + (x1 - x0) * (i + 1) / 5, y0, L + 0.004), (x0 + (x1 - x0) * (i + 1) / 5, y1, L + 0.004), (x0 + (x1 - x0) * i / 5, y1, L + 0.004)], "paint#c98a2a@0.5", (0, 0, 1)) for i in range(5)]
    def load(x, y, kind, t=0.0):
        m = crew.thing("pallet", x, y, L, 1.2, 1.0, {"boxes": 1.35, "sacks": 0.75, "drums": 1.05, "empty": 0.6}[kind], 0, t, build="woodDoor")
        if kind == "empty": [P.pallet(m, 0, 0, i * 0.135) for i in range(4)]; return
        P.pallet(m, 0, 0, 0)
        if kind == "boxes": [m.box((-0.58 + i * 0.39, -0.48 + j * 0.49, 0.13 + k * 0.4), (-0.58 + i * 0.39 + 0.37, -0.48 + j * 0.49 + 0.47, 0.13 + k * 0.4 + 0.385), CARD if (i + j + k) % 4 else "paint#c9c4b2@0.25", "z-") for i in range(3) for j in range(2) for k in range(3) if k < 2 or r.random() < 0.7]
        elif kind == "sacks": P.sacks(m, 0, 0, 0.13, 5, 0.0); P.sacks(m, 0, 0, 0.36, 3, 0.1)
        else: [m.tube((u, v, 0.13), (u, v, 1.0), 0.27, ("paint#35506a@0.4", "paint#7b2a22@0.4")[(u > 0) ^ (v > 0)], 11) for u in (-0.29, 0.29) for v in (-0.24, 0.24)]
    for x, y, k, t in ((-29.4, 27.6, "boxes", HP), (-29.4, 29.4, "boxes", HP + 0.05), (-29.3, 31.2, "sacks", HP), (-10.2, 32.0, "empty", HP), (-10.3, 28.8, "drums", 0.1), (-19.0, 30.6, "boxes", 0.08), (-17.4, 30.7, "boxes", -0.04), (-25.0, 30.4, "sacks", 0.0)): load(x, y, k, t)
    m = crew.thing("palletjack", -21.4, 28.0, L, 0.7, 1.7, 0.5, 0, 0.9, build="steelColumn"); [m.box((s * 0.24 - 0.09, -0.85, 0.06), (s * 0.24 + 0.09, 0.45, 0.13), "paint#c9782a@0.4") for s in (-1, 1)]; m.box((-0.3, 0.45, 0.05), (0.3, 0.7, 0.45), "paint#c9782a@0.4"); m.beam((0, 0.62, 0.4), (0, 1.0, 1.2), 0.05, 0.05, DARK); m.beam((-0.18, 1.0, 1.2), (0.18, 1.0, 1.2), 0.04, 0.04, DARK)
    m = crew.thing("compactor", -11.6, 25.6, L, 2.2, 1.3, 2.2, 0, 0, build="steelColumn"); m.box((-1.1, -0.65, 0), (1.1, 0.6, 2.2), "paint#3f6a4a@0.45", "z-"); m.box((-0.8, 0.6, 0.7), (0.8, 0.66, 1.8), "steel#6d7274@0.4", "y-"); [m.box((-0.8, 0.66, 0.85 + i * 0.2), (0.8, 0.69, 0.9 + i * 0.2), "steel#8e9294@0.3", "y-") for i in range(5)]; m.box((0.85, 0.6, 1.2), (1.0, 0.65, 1.5), "paint#c9a02a@0.3", "y-")
    for x in (-27.0, -20.0, -13.5): [P.tube_light(crew, x, y, H, 1.5, 0, "yard", 1000, 10, "#e9f0e4") for y in (27.4, 32.6)]
    # Long store: racks on both sides of a way.
    for i, x in enumerate((-35.0, -32.8, -30.0, -22.6, -20.4, -12.4, -10.2, -7.9)): P.rack(crew, x, 20.5, L, 0, 0, 2.1, 0.5, 2.3, load=("stores", "boxes", "pans")[i % 3], tiers=5)
    for x in (-30.0, -21.0, -12.0): P.rack(crew, x, 23.85, L, 0, PI, 2.1, 0.45, 2.1, load="stores")
    [P.tube_light(crew, x, 22.2, H, 1.5, 0, "yard", 700, 8, "#e9f0e4") for x in (-39.5, -32.5, -25.0, -17.0, -9.0, -4.0)]; [P.barrel(on(x, 20.8), x, y, L) for x, y in ((-3.2, 20.8), (-3.9, 20.7), (-3.3, 21.5))]
    # Two cold stores.
    for y0, y1, kind in ((24.4, 30.2, "milk"), (30.6, 36.4, "meat")):
        y = (y0 + y1) / 2; P.tube_light(crew, -34, y, H, 1.4, 1, "cold", 800, 8, "#d8ecff"); m = b.above(-34, y, L); m.box((-36.8, y - 0.5, 0.05), (-36.1, y + 0.5, 0.6), "paint#d5d9d8@0.15", "z+"); [m.box((-36.1, y - 0.42 + k * 0.46, 0.1), (-36.08, y - 0.04 + k * 0.46, 0.54), DARK, "x-") for k in range(2)]
        if kind == "milk": [P.rack(crew, x, y0 + 0.35, L, 0, 0, 1.7, 0.5, 2.1, load="stores") for x in (-35.8,)]; q = on(-34, y1 - 0.6); [q.tube((-33.0 + i * 0.45, y1 - 0.45, L), (-33.0 + i * 0.45, y1 - 0.45, L + 0.55), 0.19, INOX2, 10) for i in range(4)]; [q.tube((-36.4, y0 + 2.6 + (i % 3) * 0.45, L + 0.02 + 0.17 * (i // 3)), (-36.4, y0 + 2.6 + (i % 3) * 0.45, L + 0.17 + 0.17 * (i // 3)), 0.2, "paint#d0a13e@0.1", 11) for i in range(6)]
        else:
            q = b.above(-34, y, L); [q.box((-36.2, yy - 0.03, 0.42), (-31.8, yy + 0.03, 0.5), INOX2) for yy in (32.2, 35.4)]
            for i in range(6): beef(q, -35.6 + (i % 3) * 1.6, (32.2, 35.4)[i // 3], 0.42, i * 0.7)
    # By the stairs: laundry in the west, tools and mops in the east.
    for i in range(3): m = crew.thing("washing", -42.0 + i * 0.85, 24.75, L, 0.78, 0.75, 1.0, 0, 0, build="metalSheet") if i > 5 else None
    for i in range(3): m = crew.thing("washing", -37.55, 25.6 + i * 0.85, L, 0.78, 0.75, 1.0, 0, HP, build="metalSheet"); m.box((-0.39, -0.37, 0), (0.39, 0.36, 1.0), "paint#d9dad6@0.2", "z-"); m.tube((0, 0.36, 0.52), (0, 0.4, 0.52), 0.24, INOX2, 12); m.tube((0, 0.4, 0.52), (0, 0.41, 0.52), 0.18, "paint#26323a@0.1", 12); m.box((-0.34, 0.36, 0.86), (0.34, 0.37, 0.96), DARK, "y-")
    [P.tube_light(crew, x, 27.6, H, 1.4, 0, "yard", 700, 8, "#eef0e4") for x in (-40.4, -5.6)]; P.steel_table(crew, -2.75, 26.4, L, 2.2, 0.7, 0, HP); P.bucket(on(-3.2, 29.0), -3.0, 29.2, L); P.rack(crew, -8.5, 29.0, L, 0, -HP, 1.8, 0.45, load="boxes")


def beef(m, x, y, z, a):
    """Half a cow on a hook."""
    m.beam((x, y, z + 0.05), (x, y, z - 0.2), 0.02, 0.02, INOX2, up=(1, 0, 0)); c, s = math.cos(a), math.sin(a); rows = [[(x + w * math.cos(t) * c - d * math.sin(t) * s, y + w * math.cos(t) * s + d * math.sin(t) * c, zz) for t in [k * PI / 3 for k in range(7)]] for zz, w, d in ((z - 0.2, 0.04, 0.04), (z - 0.45, 0.13, 0.12), (z - 0.8, 0.17, 0.15), (z - 1.25, 0.2, 0.13), (z - 1.6, 0.14, 0.12), (z - 1.8, 0.05, 0.06))]
    for q0, q1 in zip(rows, rows[1:]): [m.quad(q0[k], q0[k + 1], q1[k + 1], q1[k], "paint#8a3a34@0.2" if k in (1, 2) else "paint#d3b79c@0.2", ((q0[k][0] + q1[k + 1][0]) / 2 - x, (q0[k][1] + q1[k + 1][1]) / 2 - y, 0)) for k in range(6)]


def wheel_(m, x, y, z, r, tone=DARK, spokes=10, n=18):
    """A bicycle wheel that serves as a pulley, its axle along x."""
    at = lambda q, a, d=0.0: (x + d, y + q * math.cos(a), z + q * math.sin(a))
    for i in range(n):
        a, b = 2 * PI * i / n, 2 * PI * (i + 1) / n; m.quad(at(r, a, -0.014), at(r, b, -0.014), at(r, b, 0.014), at(r, a, 0.014), tone, (0, math.cos((a + b) / 2), math.sin((a + b) / 2)))
        for o in (-1, 1): m.face([at(r - 0.035, a, o * 0.014), at(r - 0.035, b, o * 0.014), at(r, b, o * 0.014), at(r, a, o * 0.014)], INOX2, (o, 0, 0))
    for i in range(spokes): a = 2 * PI * i / spokes; [m.face([at(0.012, a - 1.2, o * 0.004), at(0.012, a + 1.2, o * 0.004), at(r - 0.03, a, o * 0.004)], INOX, (o, 0, 0)) for o in (-1, 1)]


def chain(m, x, y0, z0, r0, y1, z1, r1):
    """A bicycle chain over two wheels: both runs, seen from either side."""
    l = math.hypot(y1 - y0, z1 - z0); c, s = (y1 - y0) / l, (z1 - z0) / l
    for o in (-1, 1): m.beam((x, y0 - s * r0 * o, z0 + c * r0 * o), (x, y1 - s * r1 * o, z1 + c * r1 * o), 0.02, 0.03, FORGED, up=(1, 0, 0), caps=False)


def ox(m, z, seed):
    """A whole ox on the spit, along x: brown, black where the fire licks it."""
    ring = lambda u, q, k, dz=0.0: [(u, q * math.cos(t), z + dz + k * math.sin(t)) for t in [i * PI / 4 for i in range(9)]]; body = [ring(*q) for q in ((-1.25, 0.05, 0.05), (-1.12, 0.17, 0.2, 0.02), (-0.85, 0.32, 0.38), (-0.35, 0.37, 0.43, -0.03), (0.25, 0.35, 0.41, -0.05), (0.7, 0.34, 0.4, 0.0), (0.98, 0.22, 0.27, 0.05), (1.3, 0.13, 0.15, 0.08), (1.36, 0.05, 0.06, 0.08))]; tone = ("paint#7c4224@0.3", "paint#8f5230@0.25", "charred#3a241a@0.4")
    for i, (a, b) in enumerate(zip(body, body[1:])): [m.quad(a[k], b[k], b[k + 1], a[k + 1], tone[2] if k in (5, 6) else tone[(i + k + seed) % 2], (0, math.cos((k + 0.5) * PI / 4), math.sin((k + 0.5) * PI / 4))) for k in range(8)]
    for u, s in ((-0.8, 1), (-0.8, -1), (0.72, 1), (0.72, -1)): m.beam((u, s * 0.24, z - 0.1), (u + (0.42 if u < 0 else -0.36), s * 0.3, z - 0.42), 0.16, 0.13, tone[1], up=(0, 1, 0)); m.beam((u + (0.42 if u < 0 else -0.36), s * 0.3, z - 0.42), (u + (0.68 if u < 0 else -0.62), s * 0.27, z - 0.34), 0.07, 0.07, PAPER, up=(0, 1, 0))


def spit(crew, x, y, z, turn, k):
    """One ox over its trough. The shaft overhead runs on to the next; a bicycle wheel and a chain bring its turning down to the spit."""
    m = crew.thing("spit", x, y, z, 3.9, 1.3, 1.75, 1, turn, inside=False, build="steelColumn"); S = 1.42; Q = 2.42
    m.box((-1.45, -0.45, 0.02), (1.45, 0.45, 0.06), "corrugated#5a5c5c@0.7"); [m.quad((-1.4, o * 0.45, 0.42), (1.4, o * 0.45, 0.42), (1.4, o * 0.3, 0.06), (-1.4, o * 0.3, 0.06), "corrugated#4a4644@0.75", (0, o, 0)) or m.quad((-1.4, o * 0.45, 0.42), (1.4, o * 0.45, 0.42), (1.4, o * 0.3, 0.06), (-1.4, o * 0.3, 0.06), SOOT, (0, -o, 0)) for o in (-1, 1)]; [m.face([(u, -0.45, 0.42), (u, 0.45, 0.42), (u, 0.3, 0.06), (u, -0.3, 0.06)], "corrugated#4a4644@0.75", (u, 0, 0)) for u in (-1.4, 1.4)]
    m.face([(-1.38, -0.4, 0.3), (1.38, -0.4, 0.3), (1.38, 0.4, 0.3), (-1.38, 0.4, 0.3)], EMBER, (0, 0, 1)); [m.box((-1.2 + i * 0.27, -0.28 + 0.2 * (i % 3), 0.28), (-1.02 + i * 0.27, -0.1 + 0.2 * (i % 3), 0.4), ASH if i % 3 else EMBER, "z-") for i in range(9)]; [m.beam((-1.1 + i * 0.5, -0.35, 0.34), (-0.8 + i * 0.5, 0.3, 0.42), 0.09, 0.09, "charred#2b211c@0.6") for i in range(5)]
    for i in range(12): u, v, w = -1.2 + (i * 0.618 % 1) * 2.4, -0.35 + (i * 0.37 % 1) * 0.7, 0.55 + (i * 0.73 % 1) * 1.5; m.lathe([(0.0, -0.012), (0.009, 0.0), (0.0, 0.014)], (u, v, w), EMBER, 3)
    for s in (-1, 1):
        for o in (-1, 1): m.beam((s * 1.72, o * 0.5, 0), (s * 1.72, 0, S + 0.06), 0.07, 0.07, FORGED, up=(1, 0, 0))
        m.beam((s * 1.72, 0, S), (s * 1.72, 0, Q + 0.08), 0.055, 0.055, FORGED, up=(1, 0, 0)); m.box((s * 1.72 - 0.05, -0.07, S - 0.05), (s * 1.72 + 0.05, 0.07, S + 0.07), FORGED)
    m.tube((-1.95, 0, S), (1.9, 0, S), 0.032, FORGED, 7); m.tube((-2.3, 0, Q), (2.3, 0, Q), 0.03, INOX2, 7); wheel_(m, -1.86, 0, S, 0.33); wheel_(m, -1.86, 0, Q, 0.13, spokes=5, n=10); chain(m, -1.86, 0, S, 0.33, 0, Q, 0.13); ox(m, S, k)
    crew.lamp(x, y, z + 0.8, "#ff8a3a", 620, 11, "occupied", flicker=0.3)


def treadwheel(crew, x, y, z, turn):
    """The one thing nobody else has: a wheel for two men, walked from inside, that turns three oxen through bicycle chains."""
    m = crew.thing("treadwheel", x, y, z, 1.5, 2.5, 2.62, 1, turn, inside=False, build="woodPost"); r, c, n = 1.22, 1.32, 16; at = lambda u, q, a: (u, q * math.cos(a), c + q * math.sin(a)); W = ("lumber#a07a4e@0.35", "lumber#8a6640@0.4")
    for i in range(n):
        a, b = 2 * PI * i / n, 2 * PI * (i + 1) / n; mid = (a + b) / 2; [m.quad(at(-0.5, q, a), at(-0.5, q, b), at(0.5, q, b), at(0.5, q, a), W[i % 2], (0, o * math.cos(mid), o * math.sin(mid))) for q, o in ((r, 1), (r - 0.03, -1))]; m.beam(at(-0.48, r - 0.05, a), at(0.48, r - 0.05, a), 0.04, 0.04, OLDWOOD, up=(0, math.cos(a), math.sin(a)), caps=False)
        for u in (-0.5, 0.5): [m.quad(at(u + o * 0.02, r + 0.03, a), at(u + o * 0.02, r + 0.03, b), at(u + o * 0.02, r - 0.12, b), at(u + o * 0.02, r - 0.12, a), OLDWOOD, (o, 0, 0)) for o in (-1, 1)]
    for u in (-0.53, 0.53): [m.beam(at(u, r - 0.05, k * PI / 3 + 0.2), at(u, r - 0.05, k * PI / 3 + 0.2 + PI), 0.05, 0.08, OLDWOOD, up=(1, 0, 0)) for k in range(3)]
    m.tube((-0.75, 0, c), (0.72, 0, c), 0.045, FORGED, 8)
    for s in (-1, 1): [m.beam((s * 0.68, o * 0.8, 0), (s * 0.68, 0, c + 0.05), 0.1, 0.1, OLDWOOD, up=(1, 0, 0)) for o in (-1, 1)]; m.box((s * 0.68 - 0.06, -0.95, 0), (s * 0.68 + 0.06, 0.95, 0.09), OLDWOOD)
    m.beam((0.68, 0, c), (0.68, 0, 2.52), 0.07, 0.07, FORGED, up=(1, 0, 0)); wheel_(m, 0.8, 0, c, 0.34); wheel_(m, 0.8, 0, 2.42, 0.16, spokes=5, n=10); chain(m, 0.8, 0, c, 0.34, 0, 2.42, 0.16); m.tube((0.66, 0, 2.42), (1.7, 0, 2.42), 0.03, INOX2, 7)


def cauldron(crew, x, y, z, st, k, inside=False):
    """A cut steel tank on three legs over a fire, with a ladle long as an oar."""
    m = crew.thing("cauldron", x, y, z, 1.25, 1.25, 1.35, st, k * 0.9, inside=inside, build="steelColumn"); soup = ("paint#8a5a2a@0.1", "paint#6f7a3a@0.1", "paint#9a3b24@0.1", "paint#b9a878@0.1")[k % 4]
    m.lathe([(0.0, 0.5), (0.34, 0.54), (0.55, 0.75), (0.58, 1.3), (0.62, 1.35), (0.55, 1.35), (0.54, 1.18), (0.0, 1.18)], (0, 0, 0), "steel#46474a@0.65", 13); m.face([(0.54 * math.cos(a), 0.54 * math.sin(a), 1.19) for a in [2 * PI * i / 13 for i in range(13)]], soup, (0, 0, 1)); [m.beam((0.5 * math.cos(a), 0.5 * math.sin(a), 0.85), (0.6 * math.cos(a), 0.6 * math.sin(a), 0), 0.05, 0.05, FORGED, up=(-math.sin(a), math.cos(a), 0)) for a in (0.4, 2.5, 4.6)]
    m.lathe([(0.0, 0.03), (0.5, 0.03), (0.42, 0.1), (0.0, 0.16)], (0, 0, 0), "charred#2b211c@0.6", 9); [m.beam((0.4 * math.cos(a), 0.4 * math.sin(a), 0.1), (0.05, 0, 0.32), 0.08, 0.08, "charred#3a2a22@0.6") for a in (0.2, 1.5, 2.8, 4.1, 5.3)]; m.lathe([(0.0, 0.1), (0.24, 0.14), (0.1, 0.36), (0.0, 0.46)], (0, 0, 0), EMBER, 6); m.beam((0.1, 0.1, 1.0), (0.62, 0.35, 2.05), 0.045, 0.045, OLDWOOD)


def bowls(m, x, y, z, n, tone="planks#8a6240@0.3"): [m.lathe([(0.05, i * 0.035), (0.095, 0.05 + i * 0.035), (0.0, 0.03 + i * 0.035)], (x, y, z), tone, 7) for i in range(n)]


def plank_table(crew, x, y, z, st, turn, w, inside=False):
    m = crew.thing("trestle", x, y, z, w, 0.8, 0.8, st, turn, inside=inside, build="woodPost"); [m.box((-w / 2, -0.4 + i * 0.27, 0.75), (w / 2, -0.15 + i * 0.27, 0.8), ("lumber#a07a4e@0.35", "lumber#8a6640@0.4")[i % 2]) for i in range(3)]; [m.beam((s * (w / 2 - 0.3), o * 0.32, 0), (s * (w / 2 - 0.3), -o * 0.2, 0.75), 0.06, 0.06, OLDWOOD, up=(1, 0, 0)) for s in (-1, 1) for o in (-1, 1)]; return m


def army(g):
    b, kit, crew, A, ANG, F, L, U, land = (g[k] for k in ("b", "kit", "CREW", "A", "ANG", "F", "L", "U", "land")); r = crew.rnd; H = g["R"] - 0.3
    # Under the pergola: wheel, shaft, three spits; then soup on the boards; bowls by the thousand.
    treadwheel(crew, *A(25.6, -4.9), F, ANG); [spit(crew, *A(29.6 + 4.6 * i, -4.9), F, ANG, i) for i in range(3)]
    m = plank_table(crew, *A(42.6, -3.2), F, 1, ANG + HP, 2.2); m.box((-0.8, -0.3, 0.8), (0.1, 0.25, 0.86), "planks#6b4a30@0.3"); m.lathe([(0.0, 0.0), (0.2, 0.04), (0.22, 0.14), (0.0, 0.24)], (-0.35, 0, 0.86), "paint#8f5230@0.25", 8); [m.beam((0.3 + i * 0.16, -0.25, 0.815), (0.34 + i * 0.16, 0.2, 0.815), 0.03, 0.012, INOX) for i in range(3)]
    for i, u in enumerate((3.4, 6.2, 9.0, 11.8)): cauldron(crew, *A(u, -5.2), F, 1, i); (i % 2 == 0) and crew.lamp(*A(u + 1.4, -4.6), F + 0.9, "#ff8a3a", 420, 9, "occupied", flicker=0.3)
    for i, u in enumerate((18.4, 21.0)): m = plank_table(crew, *A(u, -4.6), F, 1, ANG, 2.3); [bowls(m, -0.95 + k * 0.27, -0.12 + 0.24 * (k % 2), 0.8, 5 + (k * 3 + i) % 6) for k in range(7)]
    m = crew.thing("woodpile", *A(23.4, -6.9), F, 1.6, 0.7, 1.0, 1, ANG, inside=False, build="woodPost"); [m.tube((-0.75 + 0.05 * (k % 2), -0.24 + k * 0.17, 0.1 + j * 0.17), (0.75 - 0.04 * (j % 3), -0.24 + k * 0.17, 0.1 + j * 0.17), 0.085, ("planks#6a553d@0.4", "planks#7d6647@0.4", "planks#5b4833@0.4")[(j + k) % 3], 6) for j in range(5) for k in range(4 - j // 3)]
    for i, (u, v) in enumerate(((3.0, -10.6), (6.2, -10.8), (4.6, -13.6))): m = plank_table(crew, *A(u, v), 0.75, 1, ANG + (HP if i < 2 else 0), 2.4); [bowls(m, -0.8 + k * 0.5, 0.15 * (-1) ** k, 0.8, 1) for k in range(4)]
    near = lambda pre, q: min((p for p in kit.panels if p.name.startswith(pre)), key=lambda p: math.dist(p.center[:2], q)).name
    for i, k in enumerate((1, 4, 7)): q = A(0.9 + 5.55 * k, -7.48); P.cloth(kit, f"army.cloth{i}", (*q, F + 3.1), 1.0, 2.2, ANG + PI, f"pg.{k}", 2, False, i)
    # In the light well the king's cloth on two columns, and the count of the day.
    for i, (c, u, v) in enumerate((("ca41", 27.4, 16.72), ("ca42", 27.4, 23.28))): P.cloth(kit, f"army.well{i}", (*A(u, v), H - 0.1), 1.1, 2.0, ANG + (0 if i == 0 else PI), c, 2, True, i + 3)
    m = crew.thing("tally", *A(28.6, 19.9), F, 2.2, 0.7, 2.1, 1, ANG - HP, build="woodPost"); m.box((-1.1, -0.03, 0.55), (1.1, 0.03, 2.05), "paint#25282a@0.35"); [m.beam((s * 0.95, 0.0, 2.1), (s * 0.95, 0.32 * o, 0.0), 0.06, 0.06, OLDWOOD, up=(1, 0, 0)) for s in (-1, 1) for o in (-1, 1)]
    for o in (-1, 1): [m.text(t, (0, o * 0.034, zz), hh, tone, 0.003, right=(-o, 0, 0), fit=2.0) for t, zz, hh, tone in (("TEN THOUSAND BOWLS", 1.76, 0.17, SAND), ("OXEN  9     SALT  4 SACKS", 1.48, 0.12, CREAM), ("SOUP AT DAWN AND AT DARK", 1.24, 0.12, CREAM), ("NO SONG   NO SECONDS", 0.94, 0.14, SAND))]
    [P.fire_basket(crew, *A(u, v), F, 1) for u, v in ((31.6, 20.0), (25.2, 14.6))]
    # Stores heaped in the food court, a cutting line.
    for x, y, n in ((8.6, 15.4 + 1.4, 7), (20.6, 17.4, 9)): m = crew.thing("sacks", x, y, F, 2.0, 0.8, 0.6, 1, 0.1); P.sacks(m, 0, 0, 0, n, 0, seed=n)
    m = b.on(6, 16, F); [P.barrel(m, x, y, F) for x, y in ((22.8, 17.2), (23.5, 17.5), (23.0, 18.0))]
    for x, y, t in ((24.9, 21.9, HP), (24.9, 23.2, HP), (25.0, 20.4, HP + 0.1)): m = crew.thing("bale", x, y, F, 1.1, 0.5, 0.45, 1, t); m.box((-0.55, -0.25, 0), (0.55, 0.25, 0.45), "canvas#b79a55@0.45", "z-"); [m.box((u - 0.01, -0.255, 0), (u + 0.01, 0.255, 0.455), "paint#7b3a2a@0.2", "z-") for u in (-0.25, 0.25)]
    # The tasters' bench in the preparation room: jars with numbers, a cage, cold light.
    m = plank_table(crew, -25.2, 30.0, F, 1, HP, 2.6, True); [m.lathe([(0.05, 0.8), (0.055, 0.95), (0.03, 0.97), (0.03, 0.99), (0.0, 0.99)], (-1.1 + (k % 8) * 0.2, -0.1 + 0.22 * (k // 8), 0), ("paint#a9bcc0@0.05", "paint#8a5a2a@0.05", "paint#9a3b24@0.05", "paint#6f7a3a@0.05")[k % 4], 7) for k in range(16)]; m.box((0.6, -0.25, 0.8), (1.2, 0.25, 0.83), OLDWOOD); [m.beam((0.62 + k * 0.08, o * 0.24, 0.83), (0.62 + k * 0.08, o * 0.24, 1.2), 0.01, 0.01, FORGED, caps=False) for k in range(8) for o in (-1, 1)]; m.box((0.6, -0.25, 1.2), (1.2, 0.25, 1.22), OLDWOOD); P.lab_light(crew, -27.0, 28.9, F, 1, -0.9); P.lab_light(crew, -25.2, 32.4, F, 1, PI, candela=600)
    q, at, rt = b.hung(-24.14, 31.6 - 1.0, F + 1.5, (-1, 0), 1.3, 0.8, OLDWOOD, "paint#25282a@0.35"); [q.text(t, at(0, 0.56 - k * 0.2, 0.034), 0.11, CREAM, 0.003, right=rt, fit=1.2) for k, t in enumerate(("POT 7   ILL", "POT 8   WELL", "POT 9   ASK AGAIN"))]
    # Down in the dock hall the tinker: forge, dented pots, a tank cut open, arms by the door.
    P.forge(crew, -15.6, 33.4, L, 0, PI, 2.0); P.lab_light(crew, -18.8, 34.0, L, 0, PI + 0.5); m = plank_table(crew, -14.2, 30.0, L, 0, 0.1, 2.2, True); [m.lathe([(0.0, 0.8), (0.16, 0.8), (0.17, 1.0), (0.18, 1.0), (0.0, 0.84)], (-0.7 + k * 0.45, 0.05 * (-1) ** k, 0), INOX2, 10) for k in range(4)]
    cauldron(crew, -18.6, 26.8, L, 0, 6, True); P.arms(crew, -26.0, 25.0, L, 0, PI, 7, 2.2); m = crew.thing("sacks", -24.6, 33.0, L, 2.0, 0.8, 0.6, 0, 0.3); P.sacks(m, 0, 0, 0, 7, 0, seed=4)
    # Sleepers in the loft.
    for u, v, t in ((19.6, 22.4, 0.0), (11.4, 22.6, 0.1)): m = crew.thing("bedroll", *A(u, v), U, 1.9, 0.7, 0.2, 2, ANG + t); m.box((-0.95, -0.34, 0), (0.95, 0.34, 0.1), "canvas#6a5a3c@0.4", "z-"); m.box((-0.5, -0.36, 0.1), (0.95, 0.36, 0.16), "canvas#5b2226@0.35", "z-"); m.box((-0.9, -0.22, 0.1), (-0.6, 0.22, 0.19), SACK)
    # Live beasts wait for nobody: hay and a trough in the yard, the wheel's spare chain on the wall.
    for i, (x, y, t) in enumerate(((-37.4, 38.4, 0.1), (-38.6, 38.5, 0.0), (-38.0, 39.2, 0.2))): z = land(x, y); m = crew.thing("bale", x, y, z, 1.1, 0.5, 0.45, 0, t, inside=False); m.box((-0.55, -0.25, -0.1), (0.55, 0.25, 0.45), "canvas#b79a55@0.45", "z-")
