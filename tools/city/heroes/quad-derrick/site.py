"""Pickard Street behind Derrick, closed from 23 November to 12 March: a fence, a hole, a digger, and what the digger found.

The hole itself is `cuts` in hero.json, from the fourth on: the floor, a ramp out to the west in ten strips, and the shaft. land.json holds the
terrain's own nodes (sima-hall/survey.ts 62 quad-derrick), so that earth can lie exactly on the ground mesh, where asphalt would hang down the slopes.
What stands about is in the set `site`; the earth, its buried pads and the grating over the shaft are not, because the hole stays when a mission clears the site."""
import json

from pieces import *  # noqa: F403

LAND = json.loads((HERE / "land.json").read_text()); (OX, OY, OZ), YAW = kit.info["origin"], kit.info["yaw"]; CO, SI = math.cos(YAW), math.sin(YAW); CUTS = kit.info["cuts"][3:]
AMBER, STRIPE, GALV, MUD, NET = "paint#ffb347@0!1.2", "paint#d8d4c8@0.15", "steel#8f9496@0.2", "granite#6e5a44@0.6", "canvas#2f5a46@0.25"


def inside(poly, x, y):
    odd = False
    for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: odd = not odd
    return odd


def nodes():
    out = []
    for j, row in enumerate(LAND["rows"]):
        line = []
        for i, v in enumerate(row):
            dx, dz = LAND["x"] + LAND["step"] * i - OX, LAND["z"] + LAND["step"] * j - OZ; x, y = dx * CO - dz * SI, -(dx * SI + dz * CO); low = v
            for cut in CUTS:
                if inside(cut["outline"], x, y): low = min(low, round(cut["top"] * 100))
            line.append((x, y, low / 100 - OY, low != v))
        out.append(line)
    return out


NODE = nodes()


def level(x, y):
    X_, Z_ = OX + x * CO - y * SI, OZ - x * SI - y * CO; u, v = (X_ - LAND["x"]) / 2, (Z_ - LAND["z"]) / 2; i, j = int(u), int(v); u -= i; v -= j; a, b_, c, d = (q[2] for q in (NODE[j][i], NODE[j][i + 1], NODE[j + 1][i], NODE[j + 1][i + 1]))
    return a + (b_ - a) * u + (c - a) * v if u + v < 1 else d + (c - d) * (1 - u) + (b_ - d) * (1 - v)


SHAFT = [(sum(p[0] for p in q["outline"]) / 4, sum(p[1] for p in q["outline"]) / 4) for q in CUTS][-1]; count = {}
PADS = []
for x, y in ((-10, 45), (-10, 56), (0, 45), (0, 56), (8, 44), (8, 56.5), (18, 45), (18, 55), (26, 45), (26, 54)):
    top = min(level(x + a, y + e) for a in (-1, 0, 1) for e in (-1, 0, 1)) - 0.4; PADS.append((x, y, kit.panel(f"site.pad{len(PADS)}", "column", "concrete", (x, y, (top + min(0.3, top - 0.6)) / 2), 0, 0, (0.8, top - min(0.3, top - 0.6), 0.8), 0, health=65535)))
pad = lambda x, y: min(PADS, key=lambda p: math.dist(p[:2], (x, y)))[2]


def earth():
    for j in range(len(NODE) - 1):
        for i in range(len(NODE) - 1):
            a, b_, c, d = NODE[j][i], NODE[j][i + 1], NODE[j + 1][i], NODE[j + 1][i + 1]
            for t in ((a, c, b_), (b_, c, d)):
                if not any(q[3] for q in t): continue
                lo, hi = min(q[2] for q in t), max(q[2] for q in t); mid = sum(q[2] for q in t) / 3
                if lo < -1: mat = "granite#3c4a4a@0.4"
                elif hi - lo < 0.5: mat = MUD if mid < 0.5 else "gravelRoof#8a7a62@0.4"
                else: mat = "granite#bdb294@0.4" if mid < 1.1 else "granite#a08a62@0.4" if mid < 2.2 else "granite#6e563f@0.45"
                x, y = (sum(q[n] for q in t) / 3 for n in (0, 1)); pad(x, y).mesh((0, 0, 0)).face([(q[0], q[1], q[2] + 0.035) for q in t], mat, (0, 0, 1))


def stand(what, x, y, w, d, hh, turn=0.0, build="metalSheet", kind="parapet", up=0.0, z=None, **more):
    count[what] = count.get(what, 0) + 1; z = level(x, y) if z is None else z
    return kit.panel(f"site.{what}{count[what]}", kind, build, (x, y, z + up + hh / 2), turn, 0, (w, hh, d), 0, supports=pad(x, y).name, need=0.1, set="site", **more).mesh((x, y, z))


FENCE = [(-14, 43.4), (28, 42.8), (28, 56.6), (19, 58), (-1, 60.6), (-14, 60.6)]; GATES = [(-14, 50.2), (28, 49.0), (3.0, 43.1)]


def fence():
    n = 0
    for a, e in zip(FENCE, FENCE[1:] + FENCE[:1]):
        long = math.dist(a, e); m_ = max(1, round(long / 3.6)); d = ((e[0] - a[0]) / long, (e[1] - a[1]) / long); w = long / m_
        for i in range(m_):
            x, y = a[0] + d[0] * w * (i + 0.5), a[1] + d[1] * w * (i + 0.5)
            if min(math.dist((x, y), g) for g in GATES) < 1.9: continue
            n += 1; z0, z1 = level(x - d[0] * w / 2, y - d[1] * w / 2), level(x + d[0] * w / 2, y + d[1] * w / 2); lo, hi = min(z0, z1), max(z0, z1); mid = (lo + hi) / 2 + 0.95
            p = kit.panel(f"site.fence{n}", "rail", "railing", (x, y, mid), math.atan2(d[1], d[0]), 0, (w, 1.9 + hi - lo, 0.05), 0, supports=pad(x, y).name, need=0.1, set="site", outline=None if hi - lo < 0.05 else [-w / 2, z0 - mid, w / 2, z1 - mid, w / 2, z1 - mid + 1.9, -w / 2, z0 - mid + 1.9]); q = p.mesh((x, y, 0)); at = lambda t, u, o=0.0: (-w / 2 + w * t, o, z0 + (z1 - z0) * t + u)
            for t in (0.015, 0.985): q.beam(at(t, 0), at(t, 1.9), 0.05, 0.05, GALV, up=(0, 1, 0), caps=False)
            q.beam(at(0, 1.86), at(1, 1.86), 0.05, 0.05, GALV, caps=False); q.box((-w / 2 - 0.3, -0.12, z0), (-w / 2 + 0.3, 0.12, z0 + 0.14), "concrete#a9a294@0.4", "z- x- x+")
            if n % 4: [q.quad(at(0.02, 0.15, 0.008 * o), at(0.98, 0.15, 0.008 * o), at(0.98, 1.8, 0.008 * o), at(0.02, 1.8, 0.008 * o), NET, (0, o, 0)) for o in (1, -1)]
            else: [q.beam(at(0, h_), at(1, h_), 0.012, 0.012, GALV, caps=False) for h_ in (0.6, 1.2)]


def digger(x, y):
    """It stands as it stood when the ground under its bucket gave way: arm out, nose down."""
    m = stand("tracks", x, y, 3.3, 2.5, 0.85, build="metalDoor"); [m.box((-1.6, o * 0.95 - 0.27, 0.05), (1.6, o * 0.95 + 0.27, 0.8), DARK, "z-") for o in (-1, 1)]
    m = stand("cab", x + 0.25, y, 2.9, 2.3, 1.9, up=0.85, build="metalDoor"); m.box((-1.3, -1.1, 0.95), (1.45, 1.1, 1.75), "paint#d8a02c@0.15"); m.box((-1.3, -1.1, 1.75), (0.05, -0.05, 2.75), "paint#2b3a40@0.05", "z-"); m.box((-1.36, -1.14, 2.75), (0.1, 0.0, 2.83), "paint#d8a02c@0.15"); m.box((0.75, -1.12, 1.05), (1.47, 1.12, 1.95), DARK, "z-"); m.text("LONE STAR", (0.1, -1.1, 1.28), 0.22, DARK, 0.006, fit=1.3)
    m = stand("arm", x - 2.6, y + 0.45, 3.4, 0.5, 1.0, up=2.6, z=level(x, y), build="metalDoor"); ox = 0.0; [m.beam(a, e, 0.42, w, "paint#d8a02c@0.15", up=(0, 0, 1)) for a, e, w in (((1.9, 0, 1.6), (0.4, 0, 3.7), 0.45), ((0.4, 0, 3.7), (-1.7, 0, 3.2), 0.4), ((-1.7, 0, 3.4), (-2.2, 0, 1.25), 0.3))]; m.tube((1.5, 0, 1.3), (-0.4, 0, 3.2), 0.07, STEEL, 5, caps=False)
    m.face([(-2.6, -0.5, 1.4), (-1.8, -0.5, 1.4), (-1.9, -0.5, 0.75), (-2.5, -0.5, 0.7)], DARK, (0, -1, 0)); m.face([(-2.6, 0.5, 1.4), (-1.8, 0.5, 1.4), (-1.9, 0.5, 0.75), (-2.5, 0.5, 0.7)], DARK, (0, 1, 0)); [m.face([(u, -0.5, a), (u, 0.5, a), (v, 0.5, e), (v, -0.5, e)], DARK, (o, 0, 0)) for u, a, v, e, o in ((-1.8, 1.4, -1.9, 0.75, 1), (-2.6, 1.4, -2.5, 0.7, -1))]


def cave():
    """The surprise of the house: under the street there is water, clear and moving. Planks and a grating lie over it, and nothing breaks them."""
    cx, cy = SHAFT; z = level(cx + 2.4, cy) + 0.1; r, g = 2.45, 1.05
    for i, (x0, y0, x1, y1) in enumerate(((-r, -r, r, -g), (-r, g, r, r), (-r, -g, -g, g), (g, -g, r, g))): p = kit.slab(f"site.plate{i}", cx + x0, cy + y0, cx + x1, cy + y1, z, 0.12, "steelDeck", 0, "steel#6f6a60@0.35", None, edge="steel#4a4640@0.3", inside=False, health=65535)
    p = kit.slab("site.grating", cx - g, cy - g, cx + g, cy + g, z, 0.12, "steelDeck", 0, None, None, inside=False, health=65535); m = p.mesh((0, 0, 0))
    for i in range(9): u = -g + 2 * g * (i + 0.5) / 9; m.box((cx + u - 0.025, cy - g, z - 0.05), (cx + u + 0.025, cy + g, z), GALV, "y- y+ z-")
    for v in (-0.5, 0.5): m.box((cx - g, cy + v - 0.03, z - 0.09), (cx + g, cy + v + 0.03, z - 0.04), GALV, "x- x+ z-")
    m.face([(cx - 1.5, cy - 1.5, z - 1.5), (cx + 1.5, cy - 1.5, z - 1.5), (cx + 1.5, cy + 1.5, z - 1.5), (cx - 1.5, cy + 1.5, z - 1.5)], "paint#3fa0b8@0!0.55", (0, 0, 1)); kit.light((cx, cy, z - 0.7), "#7fe0ff", 420, 6, "site"); kit.light((cx, cy, z + 1.2), "#7fe0ff", 90, 5, "site")


def about():
    for x, y, t in ((-15.8, 47.8, Q), (-15.8, 52.3, Q), (29.6, 46.8, Q), (29.6, 51.2, Q)):
        m = stand("barrier", x, y, 2.4, 0.5, 1.0, t, "woodPost"); [m.box((o * 0.9 - 0.04, -0.22, 0), (o * 0.9 + 0.04, 0.22, 1.0), STRIPE, "z-") for o in (-1, 1)]
        for i in range(6): u = -1.2 + 0.4 * i; m.box((u, -0.05, 0.62), (u + 0.4, 0.05, 0.92), (RED, STRIPE)[i % 2], "x- x+")
        m.box((-0.95, -0.07, 1.0), (-0.81, 0.07, 1.2), AMBER, "z-")
    for x, y, t in ((-15.4, 45.4, -Q), (29.0, 53.4, Q)):
        m = stand("sign", x, y, 2.5, 0.12, 2.3, t, "woodPost"); [m.box((o * 1.0 - 0.05, 0.0, 0), (o * 1.0 + 0.05, 0.08, 2.3), "lumber#a5835c@0.3", "z-") for o in (-1, 1)]; m.box((-1.25, -0.06, 1.0), (1.25, 0.0, 2.3), "paint#d9702c@0.15"); at = lambda u, v, o=0.0: (u, -0.062 - o, v)
        for i, (w, hh) in enumerate((("PICKARD STREET", 0.2), ("CLOSED 23 NOV - 12 MAR", 0.17), ("DETOUR OVER THE QUAD", 0.17))): X.pen(m, at, w, 0, 2.0 - 0.36 * i, hh, DARK, (0, -1, 0), 2.3, thick=0.03)
    m = stand("pipes", 23.0, 45.6, 3.0, 2.2, 1.5, 0.05, "concrete")
    for i, (v, w) in enumerate(((-0.7, 0.37), (0.05, 0.37), (0.8, 0.37), (-0.32, 1.0), (0.43, 1.0))): m.tube((-1.5, v, w), (1.5, v, w), 0.36, "concrete#b0a99b@0.35", 8, caps=False); [m.face([(o * 1.5, v + 0.27 * math.cos(a), w + 0.27 * math.sin(a)) for a in (math.pi * q / 3 for q in range(6))], DARK, (o, 0, 0)) for o in (-1, 1)]
    m = stand("heap", 24.2, 52.6, 4.6, 3.6, 1.5, 0.3, "concrete"); ring = [(2.6 * math.cos(a) * (1 + 0.1 * (i % 2)), 2.1 * math.sin(a) * (1 + 0.08 * (i % 3)), -0.45) for i, a in enumerate(2 * math.pi * i / 10 for i in range(10))]; crown = [(p[0] * 0.38, p[1] * 0.35, 1.35 + 0.16 * (i % 3)) for i, p in enumerate(ring)]
    for i in range(10): j = (i + 1) % 10; n = (ring[i][0] + ring[j][0], ring[i][1] + ring[j][1], 1.5); m.face([ring[i], ring[j], crown[j]], "granite#a08a62@0.5", n); m.face([ring[i], crown[j], crown[i]], "granite#8f7a56@0.5", n)
    [m.face([crown[0], crown[i], crown[i + 1]], "granite#a08a62@0.5", (0, 0, 1)) for i in range(1, 9)]
    m = stand("hut", -7.4, 57.4, 6.0, 2.4, 2.6, 0.12, "metalSheet"); m.box((-3, -1.2, 0.1), (3, 1.2, 2.6), "paint#4a6f86@0.2", "z-"); m.quad((-2.4, -1.204, 0.15), (-1.5, -1.204, 0.15), (-1.5, -1.204, 2.2), (-2.4, -1.204, 2.2), "paint#dcd8cc@0.1", (0, -1, 0)); m.quad((0.2, -1.204, 1.1), (1.8, -1.204, 1.1), (1.8, -1.204, 2.0), (0.2, -1.204, 2.0), "paint#ffe0a0@0!0.7", (0, -1, 0)); kit.light((-6.2, 55.6, level(-6.2, 55.6) + 1.8), "#ffd9a0", 160, 6, "site")
    m = stand("drum", 21.8, 56.2, 1.5, 0.8, 1.5, 0.5, "woodPost"); [m.tube((0, v, 0.75), (0, v + 0.09, 0.75), 0.75, PINE, 12) for v in (-0.4, 0.31)]; m.tube((0, -0.31, 0.75), (0, 0.31, 0.75), 0.5, DARK, 8, caps=False)
    m = stand("toilet", 1.2, 58.4, 1.1, 1.1, 2.3, 0.1); m.box((-0.55, -0.55, 0), (0.55, 0.55, 2.2), "paint#3f7a8a@0.15", "z-"); m.quad((-0.4, -0.554, 0.1), (0.4, -0.554, 0.1), (0.4, -0.554, 2.0), (-0.4, -0.554, 2.0), "paint#d6dcd8@0.15", (0, -1, 0))
    for x, y, t in ((18.4, 56.6, -2.2), (-3.4, 45.4, 0.7)):  # floodlights on masts: the hole is lit all night
        m = stand("mast", x, y, 0.3, 0.3, 4.6, 0, "steelColumn", "column"); m.beam((0, 0, 0), (0, 0, 4.5), 0.09, 0.09, GALV, up=(1, 0, 0), caps=False); m.box((-0.5, -0.3, 0), (0.5, 0.3, 0.35), "paint#d8a02c@0.15", "z-"); c, s = math.cos(t), math.sin(t)
        for o in (-0.35, 0.35): u = (o * -s, o * c); m.beam((u[0] - 0.06 * c, u[1] - 0.06 * s, 4.4), (u[0] + 0.06 * c, u[1] + 0.06 * s, 4.32), 0.5, 0.32, DARK); f = [(u[0] + 0.07 * c - s * a, u[1] + 0.07 * s + c * a, 4.32 + e) for a, e in ((-0.21, -0.13), (0.21, -0.13), (0.21, 0.13), (-0.21, 0.13))]; m.face(f, "paint#fff4dc@0!2.2", (c, s, -0.4))
        kit.light((x + 1.0 * c, y + 1.0 * s, level(x, y) + 4.0), "#fff0d6", 1500, 14, "site")


earth(); fence(); cave(); digger(SHAFT[0] + 3.9, SHAFT[1] - 0.45); about()
kit.place("Pickard Street, the site", "The hole", (8.0, 47.4, level(SHAFT[0] + 2.4, SHAFT[1]) + 0.1), "a ramp leads out to the west; nobody can climb the sides"); kit.place("Pickard Street, the site", "Water under the street", (SHAFT[0], SHAFT[1], level(SHAFT[0] + 2.4, SHAFT[1]) + 0.1), "a grating that nothing breaks; the shaft is below"); kit.place("Pickard Street, the site", "Way round", (6.0, 40.6, level(6.0, 40.6)), "between the fence and the house, always free")
