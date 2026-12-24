"""Education from outside: blank buff brick over dark ribbons, the pier in the recess and the stair under it, the bicycles on the lawn side."""
import math

import lab
from halls import *  # noqa: F401,F403
from kit import Facade  # noqa: F401
from roofs import downpipes
import pieces as P

BRICK, BRICK2, CONC, CAP, SEAM = "brickTan#cdbb98@0.3", "brickTan#bfab87@0.35", "concrete#cfc5b1@0.35", "stucco#e2d8c2@0.3", "paint#7f7159@0.35"
DARK, IRON, PAVE = "paint#1b1b1c@0.25", "steel#2c2d2f@0.35", "concrete#b9ae99@0.4"
IS = {"top": "steel#2c2d2f@0.3", "bars": IRON, "steel": True}
HP, PI = math.pi / 2, math.pi


def outdoors(p): p.meshes = {(o, False, t): m for (o, _, t), m in p.meshes.items()}; return p


def bay(plain, f, k, i, s0, s1, lo, hi, o, *r):
    """The ribbons run on as one dark line from window to window, the caps are pale, joints cut the blank wall into plates."""
    p = plain(f, k, i, s0, s1, lo, hi, o, *r); m = f.mesh(p); foot = r[-2] if len(r) > 1 and isinstance(r[-2], (int, float)) else lo; low = min(lo, foot)
    if o and not o.get("door") and o["w"] > 2 and o.get("deep", 0) > 0.2:
        c = o.get("at", (s0 + s1) / 2); z0, z1 = lo + o["sill"], lo + o["sill"] + o["h"]
        for a, e in ((s0, c - o["w"] / 2), (c + o["w"] / 2, s1)):
            if e - a > 0.02: m.box((a, 0, z0), (e, 0.012, z1), DARK, "y-")
        m.box((s0, 0, z1), (s1, 0.05, z1 + 0.1), CONC, "y- x- x+")
    if hi in (13.5, 8.95, 4.95, 9.0): m.box((s0, -0.44, hi), (s1, 0.05, hi + 0.06), CAP, "x- x+"); m.box((s0, 0, hi - 0.34), (s1, 0.05, hi), CAP, "x- x+ y-")
    if i and s1 - s0 > 3.5: m.box((s0 - 0.012, 0, low), (s0 + 0.012, 0.004, hi - (0.34 if hi in (13.5, 8.95, 4.95) else 0)), SEAM, "y- z- z+ x- x+")
    if f.name in ("us", "ue", "ux") and k == 0: m.box((s0, 0, lo - 0.3), (s1, 0.035, lo + 0.06), CONC, "y- x- x+")
    if o and o.get("door") and o["w"] > 1.7: c = o.get("at", (s0 + s1) / 2); m.box((c - o["w"] / 2 - 0.16, 0, lo + o["h"]), (c + o["w"] / 2 + 0.16, 0.1, lo + o["h"] + 0.2), CONC, "y-")
    return p


def pier(g):
    p = g["column"]("pier", -5.0, 20.75, -5.4, 3.9, 0, 0.95, BRICK, inside=False); m = p.mesh((-5.0, 20.75, 0)); m.box((-0.56, -0.56, 3.55), (0.56, 0.56, 3.9), CONC, "z+"); m.box((-0.56, -0.56, -5.4), (0.56, 0.56, -4.25), CONC, "z-")


def bicycle(m, x, y, z, turn, tone, lean=0.12):
    """One bicycle against the rail, front wheel to +y."""
    c, s = math.cos(turn), math.sin(turn); at = lambda u, v, w: (x + (u + lean * w) * c - v * s, y + (u + lean * w) * s + v * c, z + w); n = 9; r = 0.33
    for v in (-0.52, 0.52):
        ring = [(v + r * math.cos(2 * PI * i / n), r + r * math.sin(2 * PI * i / n)) for i in range(n)]; inner = [(v + (q - v) * 0.86, r + (w - r) * 0.86) for q, w in ring]
        for i in range(n): j = (i + 1) % n; [m.quad(at(o * 0.012, *ring[i]), at(o * 0.012, *ring[j]), at(o * 0.012, *inner[j]), at(o * 0.012, *inner[i]), "paint#1a1a1b@0.3", (o * c, o * s, 0)) for o in (-1, 1)]
    for a, b in (((-0.52, 0.33), (-0.12, 0.3)), ((-0.12, 0.3), (-0.2, 0.86)), ((-0.12, 0.3), (0.36, 0.8)), ((-0.18, 0.76), (0.36, 0.82)), ((-0.52, 0.33), (-0.18, 0.76)), ((0.52, 0.33), (0.34, 0.98))): m.beam(at(0, *a), at(0, *b), 0.03, 0.03, tone, up=(c, s, 0), caps=False)
    m.beam(at(0, -0.32, 0.88), at(0, -0.08, 0.9), 0.1, 0.05, DARK); m.beam(at(-0.24, 0.32, 0.99), at(0.24, 0.32, 0.99), 0.03, 0.03, DARK)


TONES = ("paint#8a2a26@0.25", "paint#2f5f86@0.25", "paint#c9c5b8@0.25", "paint#3f6b4a@0.25", "paint#c98f2a@0.25", "paint#2a2b2d@0.25", "paint#6f7d86@0.25")


def bare_tree(s, x, y, z, hh, seed):
    """A young tree in December: trunk, five boughs, twigs."""
    import random
    q = random.Random(seed)

    def draw(m, w, d, h):
        b0 = -h / 2; K = "planks#6d6153@0.4"; m.tube((0, 0, b0 - 0.2), (0.05, 0.02, b0 + hh * 0.5), 0.075, K, 7, 0.05); m.tube((0.05, 0.02, b0 + hh * 0.5), (0.0, 0.05, b0 + hh), 0.05, K, 5, 0.012, caps=False)
        for i in range(8):
            a, z0 = i * 2.4 + q.uniform(-0.3, 0.3), b0 + hh * (0.36 + 0.07 * i); l = hh * (0.34 - 0.025 * i); e = (l * math.cos(a), l * math.sin(a), z0 + l * 0.95); m.tube((0.03, 0.02, z0), e, 0.026, K, 4, 0.008, caps=False)
            for k in (-1, 1): t = 0.5; m.beam((e[0] * t, e[1] * t, z0 + (e[2] - z0) * t), (e[0] * t + 0.4 * l * math.cos(a + k), e[1] * t + 0.4 * l * math.sin(a + k), z0 + (e[2] - z0) * t + 0.45 * l), 0.014, 0.014, K, caps=False)
    s.block(x - 0.12, y - 0.12, x + 0.12, y + 0.12, z - 0.2, z + 2.2, "planks#6d6153@0.4", build="woodPost", draw=draw)


def build(g):
    kit, b, s, crew, land, raw, L, F1, F2, F3, RA, PENT, Shell, RED = (g[k] for k in ("kit", "b", "s", "CREW", "land", "raw", "L", "F1", "F2", "F3", "RA", "PENT", "Shell", "RED")); XW, XA, XE, YU, YD, YS, YR = (g[k] for k in ("XW", "XA", "XE", "YU", "YD", "YS", "YR")); r = crew.rnd
    rail = lambda n, a, c, z, st=1, **m: outdoors(b.rail(f"o.{n}", a, c, z, st, 1.05, IS, **m)); look = dict(tread=PAVE, riser=CONC, under=CONC, build="slab", rail=IS)

    def leg(name, x, y, z0, top, w=0.3, tone=CONC): p = kit.panel(name, "column", "concrete", (x, y, (z0 + top) / 2), 0, 0, (w, top - z0, w), 0); p.mesh((x, y, 0)).box((-w / 2, -w / 2, z0), (w / 2, w / 2, top), tone, "z- z+"); return p.name

    # The recess in the south-west: forecourt, the stair down along the wall, a landing on posts.
    for i, (x0, x1) in enumerate(((-5.8, 0.0), (0.0, 4.6), (4.6, 8.8))): s.pad(x0, 12.75 if x0 < 0 else YS, x1, 24.8, L, 0.7, PAVE, CONC)
    z = [max(L + 0.4, raw(9.05, y) + 0.3) for y in (YS + 0.1, 22.6, 25.0)]; s.wall([(9.0, YS + 0.1), (9.0, 22.6), (9.0, 25.0)], L - 0.7, z, 0.32, BRICK2, CAP); s.wall([(9.0, 25.0), (5.6, 25.0)], L - 0.7, [z[-1], max(L + 0.3, raw(5.6, 25.2) + 0.25)], 0.32, BRICK2, CAP)
    ends = [leg(f"os.p{i}", x, y, L - 0.3, F1 - 0.22) for i, (x, y) in enumerate(((-2.1, 13.0), (-2.1, 14.5), (-0.3, 14.5)))]; kit.slab("os.land", -2.3, YD, 0.0, 14.7, F1, 0.22, "slab", 1, PAVE, CONC, edge=CONC, inside=False, supports=",".join(ends)); run = 4.4 / math.tan(math.radians(34))
    outdoors(b.stairs("os.a", (-1.05, 14.7 + run, L), (-1.05, 14.7, F1), 1.7, 0, open_sides=(1, -1), **look)); rail("os1", (-2.25, YD + 0.05), (-2.25, 14.65), F1, supports="os.land"); rail("os2", (-2.25, 14.66), (-1.95, 14.66), F1, supports="os.land")
    z0 = land(-3.4, 26.4); n = max(3, round((L - z0) / 0.17) + 1); s.steps((-3.4, 24.8 + 0.33 * (n - 1), z0), (-3.4, 24.8, L), 4.0, n, CONC, deep=0.5)
    # West porch under its balcony.
    s.pad(-36.6, -4.4, XW, 3.3, L, 0.8, PAVE, CONC); legs = [leg(f"wp.{i}", -36.3, y, L - 0.6, F1 - 0.3, 0.5, BRICK) for i, y in enumerate((-4.1, 3.0))]
    for i, (y0, y1) in enumerate(((-4.8, -0.75), (-0.75, 3.3))): kit.slab(f"wb.{i}", -36.6, y0, XW, y1, F1, 0.3, "slab", 1, PAVE, CONC, edge=CONC, inside=False, supports=f"{legs[i]},vw.0.0")
    n = max(2, round((land(-38.4, 0) - L) / 0.17)); zz = land(-38.4, 0); s.steps((-36.7, 0, L), (-36.7 - 0.32 * n, 0, zz), 3.0, n + 1, CONC); s.wall([(-37.0, -4.55), (XW - 0.1, -4.55)], L - 0.8, [max(L + 0.4, raw(-37, -4.8) + 0.3), raw(-33.8, -5.0) + 0.3], 0.3, BRICK2, CAP); s.wall([(-37.05, -4.5), (-37.05, -1.8)], L - 0.8, [max(L + 0.4, raw(-37.2, -4.5) + 0.3), raw(-37.2, -1.8) + 0.3], 0.3, BRICK2, CAP)
    for i, (a, c) in enumerate((((-36.5, 3.2), (XW - 0.05, 3.2)), ((-36.5, -0.75), (-36.5, 3.2)), ((-36.5, -4.7), (-36.5, -0.75)), ((XW - 0.05, -4.7), (-36.5, -4.7)))): rail(f"wb{i}", a, c, F1, supports=f"wb.{(1, 1, 0, 0)[i]}")
    # Stage door, garden door, east door, side door of the passage.
    z = land(-35.6, -9.6); s.pad(-34.9, -10.7, -33.65, -8.5, F1, 1.0, PAVE, CONC); abs(z - F1) > 0.2 and s.steps((-34.9 - 0.32 * max(1, round(abs(z - F1) / 0.17)), -9.6, z), (-34.9, -9.6, F1), 2.0, max(2, round(abs(z - F1) / 0.17) + 1), CONC)
    x = -28.1; s.pad(x - 1.2, YD, x + 1.2, YD + 1.3, L, 2.6, PAVE, CONC); z = land(x, YD + 4.4); n = max(2, round((L - z) / 0.17) + 1); s.steps((x, YD + 1.3 + 0.3 * (n - 1), z), (x, YD + 1.3, L), 2.0, n, CONC, deep=0.5); [s.pipe_rail((x + o * 0.95, YD + 1.3 + 0.3 * (n - 1), z), (x + o * 0.95, YD + 1.3, L)) for o in (-1, 1)]; [s.pipe_rail((x + o * 1.12, YD + 1.3, L), (x + o * 1.12, YD, L)) for o in (-1, 1)]
    s.pad(XE, 3.4, 38.9, 6.4, F1, 0.5, PAVE, CONC); z = land(40.2, 4.9); n = max(2, round((z - F1) / 0.17) + 1); s.steps((38.9, 4.9, F1), (38.9 + 0.33 * (n - 1), 4.9, z), 2.6, n, CONC) if z - F1 > 0.12 else None
    z = land(18.4, -27.6); s.pad(16.6, -28.6, 17.9, -26.7, F2 + 2.0, 0.9, PAVE, CONC); abs(z - F2 - 2) > 0.22 and s.steps((17.9 + 0.33 * max(1, round(abs(z - F2 - 2) / 0.17)), -27.6, z), (17.9, -27.6, F2 + 2.0), 1.7, max(2, round(abs(z - F2 - 2) / 0.17) + 1), CONC)
    # Stepped beds against the uphill walls: bark, grasses, a concrete edge. They also cover the hollow the rooms behind them need.
    beds = [(XE, y0, XE + 4.6, y0 + 2.68) for y0 in (6.9, 9.58, 12.26, 14.94, 17.62)] + [(XE, -0.0, XE + 4.6, 2.9)] + [(x0, -4.7, x0 + 2.95, 0.0) for x0 in [16.6 + 2.95 * i for i in range(7)]] + [(16.6, y0, 21.2, y0 + 2.6) for y0 in (-17.7, -15.1, -12.5, -9.9, -7.3)] + [(16.6, y0, 21.2, y0 + 2.9) for y0 in (-26.5, -23.6, -20.6)] + [(8.9, -28.9, 13.42, -25.9), (8.9, -25.9, 13.42, -22.75), (12.0, -33.4, 16.6, -28.92), (8.9, -33.4, 12.0, -28.92), (16.6, -33.4, 21.2, -28.7), (XE, -4.7, XE + 4.6, -0.0)] + [(-38.3, y0, -33.66, y0 + 2.45) for y0 in (-18.2, -15.75, -13.2)]
    for i, (x0, y0, x1, y1) in enumerate(beds):
        hs = [raw(x0 + (x1 - x0) * a / 4, y0 + (y1 - y0) * c / 4) for a in range(5) for c in range(5)]; top = sorted(hs)[-4] + 0.06; s.pad(x0, y0, x1, y1, top, top - min(hs) + 0.9, "gravelRoof#6e5a44@0.5", CONC, cut=5.0); m = P.Held(kit.panels[-1])
        for k in range(3): P.tuft(m, r.uniform(x0 + 0.6, x1 - 0.6), r.uniform(y0 + 0.5, y1 - 0.5), top, r.uniform(0.3, 0.5), i * 7 + k)
    lawn(g, rail, leg); roof(g, rail, leg); road(g)
    # Lanterns and pipes.
    for x, y, zz, n in ((-9.3, YU, F2 + 2.7, (0, -1)), (-4.5, YU, F2 + 2.7, (0, -1)), (0.0, 18.9, L + 2.6, (-1, 0)), (4.4, YS, L + 2.7, (0, 1)), (XW, 2.4, L + 2.7, (-1, 0)), (XE, 6.0, F1 + 2.7, (1, 0)), (-28.1 + 1.3, YD, L + 2.7, (0, 1)), (-19.0, 3.327, F2 + 2.7, (0, 1)), (16.585, -26.6, F2 + 4.0, (1, 0))): q = min((w for w in kit.panels if w.kind == "wall"), key=lambda w: math.dist(w.center, (x, y, zz))); P.box_light(P.Held(q), crew, (x, y, zz), n)
    for name, spots, top in (("us", [21.5], RA), ("uw", [16.0], RA), ("un", [18.0], RA), ("ds", [21.0], F2), ("bn", [2.0, 26.0, 44.0], F3), ("bw", [2.0], F3)):
        f = next(w for sh in (g["UP"], g["LA"], g["LD"], g["LB"], g["LV"]) for w in sh.facades if w.name == name)
        for a in spots: px, py, _ = f.point(a, 0.5); downpipes(f, [a], (F2 - 0.2 if name in ("us", "uw") else land(px, py) - 0.1), top - 0.1, kit, "paint#a3977f@0.4")
    q = kit.panels[next(i for i, w in enumerate(kit.panels) if w.name == "bn.1.4")]; m = P.Held(q); q2 = P.Held(next(w for w in kit.panels if w.name == "bn.1.3")); q2.text("EDUCATION", (-2.2, YU - 0.004, F2 + 3.0), 0.46, "steel#5a4a32@0.2", 0.04, right=(-1, 0, 0), fit=4.0)
    q = P.Held(next(w for w in kit.panels if w.name == "us.1.8")); q.text("EDUCATION", (XA + (XE - XA) * 0.85, YR + 0.004, F3 + 2.9), 0.62, "steel#5a4a32@0.2", 0.05, right=(-1, 0, 0), fit=4.2)


def lawn(g, rail, leg):
    """Uphill: a paved strip cut into the lawn, fifty bicycles on a rail, a canopy over the doors."""
    kit, s, crew, F2, YU, raw, land = (g[k] for k in ("kit", "s", "CREW", "F2", "YU", "raw", "land")); r = crew.rnd; xs = (-30.6, -25.8, -21.0, -16.2, -11.4, -6.6, -1.8, 3.0, 7.8, 13.0)
    for x0, x1 in zip(xs, xs[1:]): s.pad(x0, -22.4, x1, YU, F2, 0.6, PAVE, CONC)
    s.wall([(13.0, -22.55), (7.8, -22.55), (3.0, -22.55), (-1.8, -22.55), (-4.6, -22.55)], F2 - 0.6, [raw(x, -22.9) + 0.35 for x in (13, 7.8, 3, -1.8, -4.6)], 0.32, BRICK2, CAP); s.wall([(-9.2, -22.55), (-13.8, -22.55), (-18.4, -22.55), (-23.0, -22.55), (-27.6, -22.55), (-30.8, -22.55)], F2 - 0.6, [raw(x, -22.9) + 0.35 for x in (-9.2, -13.8, -18.4, -23, -27.6, -30.8)], 0.32, BRICK2, CAP)
    z = land(-6.9, -24.4); n = max(2, round((z - F2) / 0.16) + 1); s.steps((-6.9, -22.4, F2), (-6.9, -22.4 - 0.33 * (n - 1), z), 4.2, n, CONC); z = land(-31.9, -20.2)
    if abs(z - F2) > 0.12: s.ramp((-32.6, -20.2, land(-32.6, -20.2)), (-30.6, -20.2, F2), 3.6, PAVE)
    # The rail in four lengths, bicycles both ways round, some gaps where the crowd is thin.
    count = 0
    for a, c in ((-29.6, -21.6), (-20.4, -11.4), (-2.6, 4.2), (5.2, 12.0)):
        l = c - a; p = kit.panel(f"rack.{a}", "rail", "railing", ((a + c) / 2, -21.4, F2 + 0.42), 0, 0, (l, 0.84, 0.08), 1); m = p.mesh(((a + c) / 2, -21.4, F2)); [m.tube((-l / 2, 0, w), (l / 2, 0, w), 0.03, "steel#8e9294@0.2", 6) for w in (0.82, 0.45)]; [m.tube((u, 0, 0), (u, 0, 0.82), 0.035, "steel#8e9294@0.2", 6, caps=False) for u in (-l / 2, -l / 6, l / 6, l / 2)]
        k = round(l / 0.62)
        for i in range(k):
            if count < 50: bicycle(m, -l / 2 + 0.3 + (l - 0.5) * i / (k - 1), -0.32 + r.uniform(-0.06, 0.06) + (0.62 if i % 5 == 4 else 0), 0, r.uniform(-0.1, 0.1) + (PI if i % 5 == 4 else 0), TONES[(i * 5 + int(a)) % 7], r.uniform(0.04, 0.2) * (1 if i % 5 != 4 else -1)); count += 1
    ps = [leg(f"cn.p{i}", x, YU - 2.6, F2 - 0.4, F2 + 3.0, 0.34, BRICK) for i, x in enumerate((-9.7, -4.1))]
    for q in kit.panels:
        if q.name.startswith("cn.p"): q.props["storey"] = 1
    for i, (x0, x1) in enumerate(((-10.2, -6.9), (-6.9, -3.6))): kit.slab(f"canopy.{i}", x0, YU - 3.0, x1, YU, F2 + 3.4, 0.4, "slab", 2, "gravelRoof#b9a894@0.35", CONC, kind="roof", edge=CONC, inside=False, supports=f"{ps[i]},bn.1.{(5, 4)[i]}")
    crew.lamp(-6.9, YU - 1.5, F2 + 2.8, "#ffe2b8", 700, 10, "outside")
    for x in (-20.0, 6.0): s.lamp(x, -19.2, F2, 1, 0, circuit="walk")
    for x in (-15.6, -1.0, 9.6): s.bench(x, -18.75, F2, PI)
    s.bin(-11.0, -18.8, F2) if hasattr(s, "bin") else None


def roof(g, rail, leg):
    kit, b, crew, RA, F2, F3, PENT, Shell, h, RED = (g[k] for k in ("kit", "b", "CREW", "RA", "F2", "F3", "PENT", "Shell", "h", "RED")); door = g["door"]
    pn = g["PN"] = Shell(h, [RA], PENT, BRICK, 0.3, "studBrick", first=5); x0, x1, y0, y1 = 16.9, 28.0, 0.1, 5.4
    pn.run("ps", (x0, y1), (x1, y1), (0,), lambda k, n: lab.fit(n, [4, 7.4], [None, None, door(1.4, 2.2)]) if hasattr(lab, "fit") else [(0, 4, None), (4, 7.4, None), (7.4, n, door(1.4, 2.2))], (1, 1)); pn.run("pe", (x1, y1), (x1, y0), (0,), lambda k, n: [(0, n, None)], (1, 1)); pn.run("pn", (x1, y0), (x0, y0), (0,), lambda k, n: lab.even(n, 3.8), (1, 1)); pn.run("pw", (x0, y0), (x0, y1), (0,), lambda k, n: [(0, n, None)], (1, 1))
    [kit.slab(f"pent.{i}", x0 + i * (x1 - x0) / 3, y0, x0 + (i + 1) * (x1 - x0) / 3, y1, PENT + 0.05, 0.22, "steelDeck", 6, RED, "paint#d9d2c2@0.1", kind="roof", edge=CAP, inside=False) for i in range(3)]
    # Machines low behind the edge, glass over the library, a stair from the terrace to the lawn-side roof.
    for x, y, t in ((33.0, 4.0, 0.0), (33.0, 8.5, 0.0)): P.cooler(crew, x, y, RA, 5, t)
    P.duct(crew, 20.0, 17.6, RA, 9.0, 0.8, 0.7, 5); P.duct(crew, 33.2, 14.0, RA, 5.6, 0.8, 0.7, 5, HP); [P.fan(crew, x, y, RA, 5) for x, y in ((2.0, 4.0), (9.0, 18.6), (30.0, 18.4))]
    for x, y in ((7.6, 9.3), (15.2, 9.3), (22.8, 9.3), (-1.8, 15.4)): m = crew.thing("skylight", x, y, RA, 3.0, 2.0, 0.6, 5, kind="parapet", build="glass", inside=False); m.box((-1.5, -1.0, 0), (1.5, 1.0, 0.25), CAP, "z-"); [m.face([(-1.42, o * 0.92, 0.25), (1.42, o * 0.92, 0.25), (1.42, 0, 0.58), (-1.42, 0, 0.58)], "glass#a9bcc0", (0, o, 2)) for o in (-1, 1)]; [m.face([(u, -0.92, 0.25), (u, 0.92, 0.25), (u, 0, 0.58)], CAP, (u, 0, 0)) for u in (-1.42, 1.42)]
    P.cooler(crew, -27.5, -12.0, F3, 3, 0.0); P.cooler(crew, -27.5, -8.0, F3, 3, 0.0); P.duct(crew, -22.0, -10.0, F3, 6.0, 0.8, 0.7, 3); [P.fan(crew, x, y, F3, 3) for x, y in ((-3.5, -12.0), (6.5, -6.0), (12.5, -12.6), (-14.0, -1.0))]
    y = 4.35; zt = F3 + 0.4; run = (zt - F2) / math.tan(math.radians(36)); xa = -24.6; look = dict(tread="corrugated#6d7070@0.5", riser="steel#4a4d4f@0.45", under="steel#3f4244@0.4", open_sides=(1, -1), build="steelDeck", rail=IS)
    ps = [leg(f"ts.p{i}", x, yy, F2, zt - 0.16, 0.12, IRON) for i, (x, yy) in enumerate(((xa - run - 1.5, y + 0.6), (xa - run - 0.1, y + 0.6), (xa - run - 1.5, y - 0.6), (xa - run - 0.1, y - 0.6)))]
    for q in kit.panels:
        if q.name.startswith("ts.p"): q.props["storey"] = 3
    kit.slab("ts.t", xa - run - 1.6, 3.33, xa - run, y + 0.72, zt, 0.16, "steelDeck", 3, look["tread"], look["under"], edge=IRON, inside=False, supports=",".join(ps)); outdoors(b.stairs("ts.a", (xa, y, F2), (xa - run, y, zt), 1.3, 3, **look)); outdoors(b.rail("ts.r", (xa - run - 1.55, y + 0.68), (xa - run, y + 0.68), zt, 3, 1.05, IS, supports="ts.t")); outdoors(b.rail("ts.q", (xa - run - 1.55, 3.4), (xa - run - 1.55, y + 0.68), zt, 3, 1.05, IS, supports="ts.t"))
    # From the lawn-side roof on to the high one, along its blank north wall.
    y = -0.85; zt = RA + 0.4; zz = F3; xa = -2.6; run = (zt - zz) / math.tan(math.radians(36)); xb = xa + run; ps = [leg(f"tu.p{i}", x, yy, F3, zt - 0.16, 0.12, IRON) for i, (x, yy) in enumerate(((xb + 0.1, y + 0.6), (xb + 1.5, y + 0.6), (xb + 0.1, y - 0.6), (xb + 1.5, y - 0.6)))]
    for q in kit.panels:
        if q.name.startswith("tu.p"): q.props["storey"] = 3
    kit.slab("tu.t", xb, y - 0.72, xb + 1.6, 0.0, zt, 0.16, "steelDeck", 3, look["tread"], look["under"], edge=IRON, inside=False, supports=",".join(ps)); outdoors(b.stairs("tu.a", (xa, y, zz), (xb, y, zt), 1.3, 3, **look)); outdoors(b.rail("tu.r", (xb, y - 0.68), (xb + 1.55, y - 0.68), zt, 3, 1.05, IS, supports="tu.t")); outdoors(b.rail("tu.q", (xb + 1.55, y - 0.68), (xb + 1.55, -0.05), zt, 3, 1.05, IS, supports="tu.t"))
    # Inside each parapet a step down to the roof.
    for i, (x0, y0, x1, y1, z) in enumerate(((xb - 0.1, 0.02, xb + 1.6, 1.0, RA), (-31.4, 2.2, -29.4, 3.3, F3))): q = crew.thing("roofstep", (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, 0.25, 5 if z == RA else 3, kind="floor", build="steelDeck", inside=False); q.box((-(x1 - x0) / 2, -(y1 - y0) / 2, 0), ((x1 - x0) / 2, (y1 - y0) / 2, 0.25), "corrugated#6d7070@0.5", "z-")
    for x, y in ((-24.0, 9.6), (-12.0, 8.6)): crew.s.patio(x, y, F2, 0.4 * x, 3)


def road(g):
    """Downhill: young bare trees on the slope and the round bed in the bend of the road."""
    s, crew, land = (g[k] for k in ("s", "CREW", "land"))
    for i, (x, y) in enumerate(((-30.5, 21.5), (-22.0, 18.6), (-14.5, 23.0), (-9.0, 28.0), (13.5, 26.5), (21.0, 24.6))): bare_tree(s, x, y, land(x, y), 4.6 + 0.4 * (i % 3), i)
    for x, y in ((-3.0, 27.4), (-35.0, 14.6)): s.lamp(x, y, land(x, y), 1, 0, circuit="walk")
    s.bench(2.2, 24.0, g["L"], PI)
    cx, cy, R = -58.0, 48.0, 3.2; zs = [land(cx + R * math.cos(a), cy + R * math.sin(a)) for a in [PI * i / 6 for i in range(12)]]; top = max(zs) + 0.32; ring = [(cx + R * math.cos(PI * i / 6), cy + R * math.sin(PI * i / 6)) for i in range(13)]; s.wall(ring, min(zs) - 0.3, [top] * 13, 0.3, "ashlar#cfc4a8@0.4", CAP)
    def bed(m, w, d, hh):
        z = hh / 2; m.lathe([(R - 0.1, z - 0.06), (R * 0.5, z + 0.1), (0.0, z + 0.2)], (0, 0, 0), "paint#4d3f30@0.5", 14); k = 0
        for q, n in ((2.5, 15), (1.7, 10), (0.9, 5)):
            for i in range(n): a = 2 * PI * i / n + q; x, y = q * math.cos(a), q * math.sin(a); tone = ("paint#8a2f4a@0.15", "paint#d9b23a@0.15", "paint#e6e0d2@0.1")[int(q)]; m.lathe([(0.0, z), (0.17, z + 0.16), (0.1, z + 0.27), (0.0, z + 0.3)], (x, y, 0.06 + 0.04 * (i % 2)), "paint#4f6a3c@0.25", 5); m.lathe([(0.0, z + 0.3), (0.1, z + 0.33), (0.0, z + 0.4)], (x, y, 0.06 + 0.04 * (i % 2)), tone, 5)
    s.block(cx - 2.2, cy - 2.2, cx + 2.2, cy + 2.2, min(zs) - 0.3, top - 0.06, "paint#4d3f30@0.5", build="concrete", draw=bed)
