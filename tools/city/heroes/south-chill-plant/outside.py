"""South Chill Plant from outside: brick bays with louvres, tiled pavilions, pipes over the yard, transformers in their cage, fans on the deck."""
import math

import halls
import lab
import pieces as P
from pieces import *  # noqa: F401,F403

HP, PI = math.pi / 2, math.pi
BRICK, STONE, PALE, CONC = "brickTan#b9a284@0.35", "concrete#c6b897@0.55", "concrete#d3c9b0@0.45", "concrete#a9a294@0.45"
STEEL, GALV, SLAT, SLAT2 = "steel#4c5052@0.35", "steel#9aa09d@0.3", "steel#93a19c@0.4", "steel#7e8c87@0.45"
LAGGED, COLD, WARM = "paint#c9ccc4@0.35", "paint#2b6ca3@0.2", "paint#b53a2b@0.2"
DADO = "paint#93aba4@0.3"
YELLOW, TILE = "paint#c9a22c@0.35", "clayTile#b0603d@0.4"


def around(n, spots, most=4.7):
    """Bays round openings that stand where they stand: joints halfway between them, long blank ends cut off."""
    c = [q[0] for q in spots]; cuts = [0.0, *((p + q) / 2 for p, q in zip(c, c[1:])), n]; out = []
    for (at, o), a, z in zip(spots, cuts, cuts[1:]):
        half = o["w"] / 2 + 0.35; lo = a if at - a < most / 2 else at - max(half, 1.6); hi = z if z - at < most / 2 else at + max(half, 1.6)
        if lo - a > 0.02: k = math.ceil((lo - a) / most - 0.02); out += [(a + (lo - a) * i / k, a + (lo - a) * (i + 1) / k, None) for i in range(k)]
        out.append((lo, hi, dict(o, at=at)))
        if z - hi > 0.02: k = math.ceil((z - hi) / most - 0.02); out += [(hi + (z - hi) * i / k, hi + (z - hi) * (i + 1) / k, None) for i in range(k)]
    return out


def slats(f, q, a, c, z0, z1):
    """Tilted blades before a louvre's dark back, on both faces of the wall. They hang on the pane, so they fall with it."""
    n = max(3, round((z1 - z0) / 0.2)); st = (z1 - z0) / n; m, k = f.mesh(q), f.mesh(q, True)
    for i in range(n): z = z0 + st * i; m.face([(a, -0.02, z + 0.01), (c, -0.02, z + 0.01), (c, -0.17, z + st * 0.86), (a, -0.17, z + st * 0.86)], SLAT if i % 5 else SLAT2, (0, 1, 0.6)); m.face([(a, -0.02, z), (c, -0.02, z), (c, -0.02, z + 0.03), (a, -0.02, z + 0.03)], SLAT, (0, 1, 0))
    for i in range(0, n, 2): z = z0 + st * i; k.face([(a, -0.33, z + st * 1.5), (c, -0.33, z + st * 1.5), (c, -0.24, z + 0.02), (a, -0.24, z + 0.02)], SLAT2, (0, -1, 0.5))
    for j in range(1, max(1, round((c - a) / 1.3))): u = a + (c - a) * j / round((c - a) / 1.3); m.box((u - 0.03, -0.18, z0), (u + 0.03, 0.0, z1), STEEL, "y- z- z+")


def bay(plain, f, k, i, s0, s1, lo, hi, o, *r):
    kit = f.kit; before = len(kit.panels); p = plain(f, k, i, s0, s1, lo, hi, o, *r); m = f.mesh(p); at = o.get("at", (s0 + s1) / 2) if o else 0; court = f.name[0] == "c"; wide = s1 - s0
    a, c, z0, z1 = (at - o["w"] / 2, at + o["w"] / 2, lo + o.get("sill", 0) if k or not o.get("door") else lo, lo + o.get("sill", 0) + o["h"]) if o else (0, 0, 0, 0)
    if o and o.get("slats"):
        q = next(q for q in kit.panels[before:] if q.kind in ("window", "door")); slats(f, q, a + 0.05, c - 0.05, z0 + 0.05, z1 - 0.05)
        m.box((a - 0.14, 0, z1), (c + 0.14, 0.05, z1 + 0.2), PALE, "y-"); m.box((a - 0.14, 0, z0 - 0.14), (c + 0.14, 0.1, z0), PALE, "y-")
    elif o and not o.get("open") and not court: m.box((a - 0.12, 0, z1), (c + 0.12, 0.04, z1 + 0.22), PALE, "y-")
    if not court and k < 3 and f.name != "tn":  # inside, paint up to the elbow: green over a dark skirting, a yellow line on top
        q = f.mesh(p, True); d = -f.kit.wall_deep
        for u, v in (((s0, a - 0.02), (c + 0.02, s1)) if o and z0 < lo + 1.3 else ((s0, s1),)):
            if v - u > 0.05: [q.upright([(u, y0), (v, y0), (v, y1), (u, y1)], d - 0.006, tone, -1) for y0, y1, tone in ((lo, lo + 0.14, "paint#4e5654@0.3"), (lo + 0.14, lo + 1.28, DADO), (lo + 1.28, lo + 1.34, "paint#5f7f7a@0.25"))]
        if o and lo + 0.2 < z0 < lo + 1.3: q.upright([(a - 0.02, lo), (c + 0.02, lo), (c + 0.02, z0 - 0.02), (a - 0.02, z0 - 0.02)], d - 0.006, DADO, -1)
    if f.name in ("pe", "te") and hi < 9: return p  # the garage stands before this wall
    # A plinth of stone, a pale band at every floor, brick piers between the bays, a cornice.
    if k == 0:
        base = lo + 0.7; x, y, _ = f.point((s0 + s1) / 2, 0.3, 0); foot = LAND(x, y) - 0.25
        for u, v in (((s0, a - 0.02), (c + 0.02, s1)) if o and z0 < base - 0.02 else ((s0, s1),)):
            if v - u > 0.05: m.box((u, 0, foot), (v, 0.07, base), STONE, "y- z-" + (" x-" if u == s0 else "") + (" x+" if v == s1 else "")); [m.box((u, 0.07, z - 0.008), (v, 0.073, z + 0.008), "concrete#9f9374@0.6", "x- x+ y- z- z+") for z in (lo + 0.02, lo + 0.36)]
        if o and z0 < base - 0.02: m.box((a, 0, foot), (c, 0.07, lo - 0.02), STONE, "y- z- x- x+")
    tall = hi if not (court and k == 2) else hi - 0.35
    for u, v in ((s0, s0 + 0.24), (s1 - 0.24, s1)):
        if wide > 1.6 and not (o and (u < c + 0.05 and v > a - 0.05)): m.box((u, 0, lo + (0.7 if k == 0 else 0)), (v, 0.13, tall), "brickTan#ae9675@0.4" if not court else "concrete#cdbf9f@0.5", "y- z- z+" + (" x-" if u == s0 else " x+"))
    if k and not (o and z0 < lo + 0.05): m.box((s0, 0, lo - 0.16), (s1, 0.16, lo + 0.1), PALE, "y- x- x+")
    top = hi > 11 and (k == 2 or f.name[0] == "t") and not (f.name[0] == "t" and k < 3)
    notch = o and o.get("open") and z1 > hi - 0.1
    if top and not notch: m.box((s0, -0.36, hi - 0.02), (s1, 0.24, hi + 0.12), PALE, "x- x+"); m.box((s0, 0, hi - 0.34), (s1, 0.16, hi - 0.02), PALE, "x- x+ y-"); [m.box((s0 + (j + 0.5) * wide / max(1, round(wide / 0.7)) - 0.07, 0.16, hi - 0.24), (s0 + (j + 0.5) * wide / max(1, round(wide / 0.7)) + 0.07, 0.23, hi - 0.02), PALE, "y- z+") for j in range(max(1, round(wide / 0.7)))]
    if not court: P.drips(m, s0, s1, lo - 0.16, f"{f.name}{k}{s0:.1f}", 0.8, ("brickTan#9c886a@0.8", "brickTan#a59071@0.8")) if k else None
    else: P.courses(m, f, s0, s1, lo + (0.7 if k == 0 else 0.1), tall - 0.05, o and (a - 0.16, z0 - 0.16, c + 0.16, z1 + 0.22), "concrete#a99c7e@0.55"); P.drips(m, s0, s1, tall, f"{f.name}{k}{s0:.1f}", 1.3, hole=o and (a - 0.16, z0 - 0.16, c + 0.16, z1 + 0.22))
    return p


def outdoors(p): p.meshes = {(o, False, t): m for (o, _, t), m in p.meshes.items()}; return p


def pipe(m, points, r, band=None, every=2.2, tone=LAGGED, sides=10):
    """A lagged pipe through points, with coloured rings that say what is in it: blue cold, red warm."""
    for i, (a, c) in enumerate(zip(points, points[1:])):
        l = math.dist(a, c)
        if l < 0.02: continue
        d = tuple((c[j] - a[j]) / l for j in range(3)); e0, e1 = (r * 0.8 if i else 0), (r * 0.8 if i < len(points) - 2 else 0); m.tube(tuple(a[j] - d[j] * e0 for j in range(3)), tuple(c[j] + d[j] * e1 for j in range(3)), r, tone, sides, caps=bool(e0 or e1))
        if band and l > 0.8:
            n = max(1, round(l / every))
            for k in range(n):
                t = l * (k + 0.5) / n
                for o, w in ((0, 0.2), (0.32, 0.06)): m.tube(*(tuple(a[j] + d[j] * (t + o + q) for j in range(3)) for q in (0, w)), r + 0.012, band, sides, caps=False)


def flange(m, at, axis, r, tone="steel#7d8584@0.3"):
    d = (1, 0, 0) if axis == 0 else (0, 1, 0) if axis == 1 else (0, 0, 1); m.tube(tuple(at[i] - d[i] * 0.05 for i in range(3)), tuple(at[i] + d[i] * 0.05 for i in range(3)), r + 0.08, tone, 10)


def valve(m, at, r=0.2, tone="paint#b53a2b@0.25"):
    """A hand wheel on its spindle."""
    x, y, z = at; m.tube((x, y, z), (x, y, z + 0.4), 0.025, GALV, 6); [m.beam((x + r * math.cos(i * PI / 4), y + r * math.sin(i * PI / 4), z + 0.4), (x + r * math.cos((i + 1) * PI / 4), y + r * math.sin((i + 1) * PI / 4), z + 0.4), 0.03, 0.03, tone, caps=False) for i in range(8)]; [m.beam((x - r * co, y - r * si, z + 0.4), (x + r * co, y + r * si, z + 0.4), 0.02, 0.02, tone, caps=False) for co, si in ((1, 0), (0, 1))]


def fence(kit, land, points, high=2.3, first=0, sign=()):
    """Chain link between steel posts, three wires on top."""
    n = first
    for a, c in zip(points, points[1:]):
        l0 = math.dist(a, c); k = max(1, round(l0 / 2.9))
        for i in range(k):
            p, q = [(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t) for t in (i / k, (i + 1) / k)]; x, y, l, t = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, l0 / k, math.atan2(c[1] - a[1], c[0] - a[0]); z = land(x, y); foot = min(z - 0.1, 0.4); h = z + high - foot
            w = kit.panel(f"fence.{n}", "rail", "railing", (x, y, foot + h / 2), t, 0, (l - 0.04, h, 0.06), 0); m = w.mesh((x, y, z)); u = l / 2 - 0.02
            m.tube((-u, 0, -0.2), (-u, 0, high), 0.035, GALV, 6); m.tube((-u, 0, high - 0.35), (u, 0, high - 0.35), 0.02, GALV, 5, caps=False); m.tube((-u, 0, 0.08), (u, 0, 0.08), 0.015, GALV, 5, caps=False); hh = high - 0.43; j = -hh
            [m.beam((-u, 0, high - 0.24 + 0.1 * v), (u, 0, high - 0.24 + 0.1 * v), 0.01, 0.01, GALV, caps=False) for v in range(3)]
            while j < 2 * u:  # the mesh: two families of slanting wires
                s0, s1 = max(0, j), min(2 * u, j + hh); m.quad((s0 - u, 0, 0.08 + s0 - j), (s1 - u, 0, 0.08 + s1 - j), (s1 - u, 0, 0.095 + s1 - j), (s0 - u, 0, 0.095 + s0 - j), GALV, (0, 1, 0)); m.quad((u - s0, 0, 0.08 + s0 - j), (u - s1, 0, 0.08 + s1 - j), (u - s1, 0, 0.095 + s1 - j), (u - s0, 0, 0.095 + s0 - j), GALV, (0, -1, 0)); j += 0.19
            if n in sign:
                for o in (1, -1): m.box((-0.4, min(o * 0.03, o * 0.05), 1.0), (0.4, max(o * 0.03, o * 0.05), 1.6), "paint#e8e4d6@0.2"); m.box((-0.4, min(o * 0.03, o * 0.054), 1.38), (0.4, max(o * 0.03, o * 0.054), 1.6), "paint#b3271f@0.15"); [m.text(w_, (0, o * 0.056, zt), hh_, tone, 0.002, right=(-o, 0, 0), fit=0.74) for w_, zt, hh_, tone in (("DANGER", 1.43, 0.12, "paint#f0ece0@0.1"), ("HIGH VOLTAGE", 1.23, 0.09, "paint#1b1b1c@0.1"), ("KEEP OUT", 1.08, 0.09, "paint#1b1b1c@0.1"))]
            n += 1
    return n


def transformer(crew, x, y, z, k=0):
    """An oil-filled transformer: ribbed tank, cooler fins, three bushings, a conservator on top."""
    m = crew.thing("transformer", x, y, z, 2.0, 1.7, 2.1, 0, build="metalSheet", inside=False); G1, G2 = "paint#6f7f74@0.45", "paint#5f6e64@0.5"
    m.box((-0.75, -0.45, 0.12), (0.75, 0.45, 1.65), G1, "z-"); m.box((-0.8, -0.5, 1.6), (0.8, 0.5, 1.7), G2); m.box((-0.9, -0.55, 0), (0.9, 0.55, 0.12), STEEL, "z-")
    for q in (-1, 1): [m.box((-0.66 + 0.147 * i - 0.02, min(q * 0.47, q * 0.82), 0.35), (-0.66 + 0.147 * i + 0.02, max(q * 0.47, q * 0.82), 1.5), G2) for i in range(10)]
    m.tube((-0.55, 0.18, 2.05), (0.35, 0.18, 2.05), 0.17, G1, 10); m.beam((-0.4, 0.18, 1.7), (-0.4, 0.18, 1.9), 0.06, 0.06, G2); m.beam((0.2, 0.18, 1.7), (0.2, 0.18, 1.9), 0.06, 0.06, G2)
    for i in range(3): u = -0.45 + 0.45 * i; m.lathe([(0.08, 0), (0.08, 0.06), (0.05, 0.08), (0.09, 0.12), (0.05, 0.16), (0.09, 0.2), (0.05, 0.24), (0.09, 0.28), (0.04, 0.33), (0.02, 0.45), (0.0, 0.45)], (u, -0.22, 1.7), "paint#7a4a36@0.15", 9)
    m.box((0.75, -0.3, 0.5), (0.95, 0.3, 1.35), "paint#7d8a80@0.4", "x-"); m.box((0.95, -0.12, 0.8), (0.955, 0.12, 1.05), YELLOW); m.text(f"T{k + 1}", (0, 0.832, 1.0), 0.3, "paint#e8e4d6@0.2", 0.004, right=(-1, 0, 0), fit=0.5); return m


def rotor(m, x, y, z, r=1.42, n=7, turn=0.0):
    """The fan of a cooling tower: seven broad blades on a hub."""
    m.lathe([(0.0, -0.12), (0.26, -0.12), (0.26, 0.12), (0.12, 0.2), (0.0, 0.2)], (x, y, z), STEEL, 10)
    for i in range(n):
        t = turn + i * 2 * PI / n; c, s = math.cos(t), math.sin(t); pt = lambda u, v, w: (x + c * u - s * v, y + s * u + c * v, z + w); ring = [pt(0.2, -0.08, 0.03), pt(r, -0.2, 0.07), pt(r, 0.2, -0.05), pt(0.2, 0.09, -0.05)]; [m.face(ring if o > 0 else ring[::-1], "paint#b9beb6@0.35", (0, 0, o)) for o in (1, -1)]


def build(g):
    kit, b, s, h, crew, land, raw = (g[k] for k in ("kit", "b", "s", "h", "CREW", "land", "raw")); G, M, T, R, TOP, HEAD, W, E, S, N, X8, YS, C0, YC, YT, CT = (g[k] for k in ("G", "M", "T", "R", "TOP", "HEAD", "W", "E", "S", "N", "X8", "YS", "C0", "YC", "YT", "CT")); r = crew.rnd
    roofs(g); ground(g); pipes(g); cage(g); deck(g)
    # The name on the west front, one word to a bay, and small over the corner door.
    for word, y in (("PLANT", -1.24), ("CHILL", 2.56), ("SOUTH", 6.16)):
        p = min((q for q in kit.panels if q.name.startswith("pw.0.") and q.kind == "wall"), key=lambda q: abs(q.center[1] - y)); P.Held(p).text(word, (W - 0.02, y, M - 0.62), 0.42, "paint#ece6d4@0.15", 0.06, right=(0, -1, 0), fit=2.5)
    p = min((q for q in kit.panels if q.name.startswith("ts.1.")), key=lambda q: abs(q.center[0] - 9.9)); P.Held(p).text("CHILL PLANT", (9.9, S - 0.02, M + 0.18), 0.3, "steel#3f4547@0.2", 0.05, right=(1, 0, 0), fit=2.8)
    p = min((q for q in kit.panels if q.name.startswith("ts.0.") and q.kind == "wall"), key=lambda q: abs(q.center[0] - 9.9)); m = P.Held(p); m.box((8.75, S - 1.0, G + 2.75), (11.05, S, G + 2.86), STEEL, "y+"); [m.beam((x, S, G + 3.45), (x, S - 0.95, G + 2.88), 0.04, 0.04, STEEL, caps=False) for x in (8.85, 10.95)]; P.box_light(m, crew, (9.9, S - 0.02, G + 2.6), (0, -1))


def roofs(g):
    kit, b, s, crew = (g[k] for k in ("kit", "b", "s", "CREW")); T, R, TOP, HEAD, W, E, S, N, X8, YS, YT = (g[k] for k in ("T", "R", "TOP", "HEAD", "W", "E", "S", "N", "X8", "YS", "YT")); YN = -1.0
    # Two short walls close the loft under the north pavilion toward the flat roofs.
    for n, x, y, t, l in (("w", X8 + 0.12, (YN + N) / 2, HP, N - YN), ("s", (X8 + E) / 2, YN + 0.12, 0.0, E - X8 - 0.02)): p = kit.panel(f"loft.{n}", "wall", "brick", (x, y, (R + TOP) / 2), t, 0, (l, TOP - R, 0.24), 3); m = p.mesh((x, y, R)); m.box((-l / 2, -0.12, 0), (l / 2, 0.12, TOP - R), BRICK, "z- z+")
    for name, y0, y1, eave, st in (("hn", YN, N, TOP, 3), ("hs", S, YT, HEAD, 4)):
        low, top, _ = lab.hip(kit, name, [(X8, y0), (X8, y1), (E, y1), (E, y0)], [3.5] * 4, eave - 0.28, 0.75, 0.5, st, TILE, "planks#6b4a33@0.35", "planks#7a573a@0.3" if st == 4 else None); z = eave - 0.28 + 4.25 * 0.5; own = [p for p in kit.panels if p.name.startswith(name + ".")]
        [P.ridge(kit, (*low[i], eave - 0.3), (*top[i], z), "clayTile#9d5237@0.45", 0.13, own) for i in range(4)]; P.ridge(kit, ((X8 + E) / 2, y0 + 3.5, z), ((X8 + E) / 2, y1 - 3.5, z), "clayTile#9d5237@0.45", 0.17, own)
        m = P.Held(own[0]); cx, cy = (X8 + E) / 2, (y0 + y1) / 2; m.tube((cx, cy, z), (cx, cy, z + 0.9), 0.03, STEEL, 6); m.lathe([(0.0, -0.09), (0.09, 0.0), (0.0, 0.09)], (cx, cy, z + 0.9), "steel#b59a4f@0.3", 8)
    # Skylight over the hoist, two small ones, exhaust fans, a tank, ducts, a dish nobody uses.
    x0, y0, x1, y1 = g["SKY"]; p = kit.slab("sky.0", x0 - 0.15, y0 - 0.15, x1 + 0.15, y1 + 0.15, R + 0.14, 0.12, "glass", 3, None, None, kind="roof", inside=False, edge=STEEL); m = P.Held(p)
    for o, z in ((1, R + 0.14), (-1, R + 0.02)): m.face([(x0 - 0.15, y0 - 0.15, z), (x1 + 0.15, y0 - 0.15, z), (x1 + 0.15, y1 + 0.15, z), (x0 - 0.15, y1 + 0.15, z)], P.SHEEN if o > 0 else "steel#c3d3da@0.05", (0, 0, o))
    [m.box((x0 - 0.15 + 0.76 * i - 0.03, y0 - 0.15, R - 0.02), (x0 - 0.15 + 0.76 * i + 0.03, y1 + 0.15, R + 0.19), GALV) for i in range(6)]; [m.box((x0 - 0.15, y - 0.03, R - 0.01), (x1 + 0.15, y + 0.03, R + 0.18), GALV) for y in (y0 - 0.12, (y0 + y1) / 2, y1 + 0.12)]
    for x, y in ((-3.6, 3.0), (1.2, 2.2)): m = crew.thing("dome", x, y, R, 1.5, 1.5, 0.45, 3, inside=False, build="metalSheet"); m.box((-0.75, -0.75, 0), (0.75, 0.75, 0.25), GALV, "z- z+"); m.lathe([(1.02, 0.25), (0.8, 0.42), (0.4, 0.5), (0.0, 0.52)], (0, 0, 0), P.SHEEN, 8)
    for x, y in ((-13.6, 5.2), (-13.6, -0.6), (4.9, 5.4)): P.fan(crew, x, y, R, 3)
    for x, y, t in ((5.0, -0.6, 0), (11.6, -5.0, HP), (11.6, -9.0, HP), (11.4, -17.6, 0)): P.cooler(crew, x, y, R, 3, t)
    P.duct(crew, -1.2, -1.6, R, 5.2, 0.6, 0.5, 3); m = crew.thing("tank", 13.6, -13.6, R, 1.5, 1.5, 1.7, 3, inside=False, build="metalSheet"); m.lathe([(0.7, 0.2), (0.72, 0.3), (0.72, 1.45), (0.5, 1.62), (0.0, 1.7)], (0, 0, 0), LAGGED, 14); [m.beam((a * 0.45, c * 0.45, 0), (a * 0.45, c * 0.45, 0.3), 0.07, 0.07, STEEL) for a in (-1, 1) for c in (-1, 1)]; m.tube((0, 0, 1.0), (0, 0, 1.16), 0.735, COLD, 14, caps=False)


def ground(g):
    kit, b, s, crew, land, raw = (g[k] for k in ("kit", "b", "s", "CREW", "land", "raw")); G, W, E, S, N, X8, YS, C0, YC, M = (g[k] for k in ("G", "W", "E", "S", "N", "X8", "YS", "C0", "YC", "M")); r = crew.rnd
    s.pad(-18.4, YC, C0, YS, G - 0.03, 1.2, "concreteWorn#a29b8b@0.55", CONC); s.pad(C0, YC, X8, YS, G - 0.03, 1.0, "gravelRoof#9a9488@0.5", CONC); s.pad(-18.4, YS, W, N + 0.6, G - 0.03, 1.0, "concreteWorn#a29b8b@0.55", CONC)
    z = raw(-23.6, -7.5); s.ramp((-23.6, -7.5, z), (-18.4, -7.5, G - 0.03), 7.6, "concreteWorn#a29b8b@0.55", 0.9)
    m = P.Held(next(p for p in kit.panels if p.kind == "floor" and p.name.startswith("pad") and abs(p.center[0] + 10) < 3 and p.center[1] < -7))
    for i in range(6): m.face([(-12.3 + 0.62 * i, -8.9, G - 0.022), (-12.1 + 0.62 * i, -8.9, G - 0.022), (-12.5 + 0.62 * i, -7.7, G - 0.022), (-12.7 + 0.62 * i, -7.7, G - 0.022)], YELLOW, (0, 0, 1))
    # The lift gate, a letter box for keys, bollards before the big door, steps to all doors that need them.
    p = s.block(-18.2, -4.6, -17.8, -4.2, G - 0.03, G + 1.0, YELLOW, build="metalSheet"); q = kit.panel("barrier", "rail", "railing", (-18.0, -7.6, G + 0.85), HP, 0, (6.0, 0.12, 0.08), 0, supports=p.name); m = q.mesh((-18.0, -7.6, G + 0.85))
    for i in range(10): m.box((-3.0 + 0.6 * i, -0.04, -0.06), (-2.4 + 0.6 * i, 0.04, 0.06), ("paint#e6e2d6@0.3", "paint#b53a2b@0.3")[i % 2], "x- x+" if 0 < i < 9 else "")
    for y in (0.4, 4.9): s.bollard(-17.2, y, G - 0.03)
    for x, y, dx, dy, wide in ((-1.02, N, 0, 1, 1.9), (9.78, N, 0, 1, 1.7), (9.9, S, 0, -1, 2.3), (X8 - 1.05, S, 0, -1, 1.7)): P.down(s, land, x, y, dx, dy, G, wide, CONC, wide / 2 - 0.05, 0.6)
    n = fence(kit, land, [(-18.3, -11.75), (1.2, -11.75)], sign=(2,)); n = fence(kit, land, [(-18.3, -3.9), (-18.3, -0.6)], first=n)
    # Cleaning day for the condensers: hoses, chemical drums on a spill tray, a skip bin, bicycle of the shift.
    m = crew.thing("tray", -13.6, -10.9, G - 0.03, 2.6, 1.0, 1.05, 0, build="metalSheet", inside=False); m.box((-1.3, -0.5, 0), (1.3, 0.5, 0.16), YELLOW, "z-"); [m.lathe([(0.29, 0.16), (0.3, 0.45), (0.29, 0.48), (0.3, 0.75), (0.29, 1.03), (0.0, 1.0)], (-0.95 + 0.63 * i, 0.02, 0), ("paint#2b6ca3@0.3", "paint#2b6ca3@0.35", "paint#4c5a4f@0.4", "paint#b0b4ac@0.35")[i], 11) for i in range(4)]
    P.bin_(crew, -10.4, -11.0, G - 0.03, 0, 1); outside_unit(crew, -5.6, -11.0, G - 0.03)
    for x, y in ((-16.9, -11.0), (-0.4, 9.9), (12.6, -33.6)): s.lamp(x, y, land(x, y))
    s.totem(-20.6, -11.9, land(-20.6, -11.9), HP, "SOUTH CHILL PLANT", ("FACILITIES", "NO PUBLIC ENTRY"))
    # The big door: its curtain rolled up under the lintel, not quite.
    p = next(q for q in kit.panels if q.name.startswith("pw.0.") and q.kind == "wall" and q.props.get("opening") and q.props["opening"][2] - q.props["opening"][0] > 3); m = P.Held(p); y0, y1 = YS + 6.0 - 1.8, YS + 6.0 + 1.8; [m.box((W + 0.12, y0, G + 2.75 + 0.11 * i), (W + 0.16, y1, G + 2.84 + 0.11 * i), "corrugated#93a19c@0.45", "y- y+") for i in range(5)]; [m.box((W + 0.08, y - 0.05, G), (W + 0.2, y + 0.05, G + 3.3), STEEL, "z- z+") for y in (y0 + 0.05, y1 - 0.05)]


def outside_unit(crew, x, y, z):
    """The emergency generator in its box, with exhaust and louvres."""
    m = crew.thing("generator", x, y, z, 4.2, 1.5, 2.3, 0, build="metalSheet", inside=False); m.box((-2.1, -0.75, 0), (2.1, 0.75, 0.25), STEEL, "z-"); m.box((-2.05, -0.7, 0.25), (2.05, 0.7, 2.2), "paint#c0b48e@0.4", "z-"); m.box((-2.1, -0.75, 2.2), (2.1, 0.75, 2.3), "paint#a89c78@0.4")
    for q in (-1, 1): [m.box((-1.9 + 1.0 * i, min(q * 0.7, q * 0.715), 0.45), (-1.05 + 1.0 * i, max(q * 0.7, q * 0.715), 2.0), "paint#b1a57f@0.4") for i in range(3)]; [m.box((1.2, min(q * 0.7, q * 0.72), 0.5 + 0.16 * j), (1.9, max(q * 0.7, q * 0.72), 0.58 + 0.16 * j), P.DARK, "x- x+") for j in range(9)]
    m.tube((-1.4, 0, 2.3), (-1.4, 0, 2.75), 0.09, "steel#6b4a35@0.6", 8); m.tube((-1.4, 0, 2.75), (-1.1, 0, 2.95), 0.09, "steel#6b4a35@0.6", 8); m.text("STANDBY 750 KW", (-0.3, 0.72, 1.65), 0.16, "paint#3a3d3c@0.2", 0.003, right=(-1, 0, 0), fit=1.8)


def pipes(g):
    """Four mains leave the hall over the yard on trestles and follow the wall of the towers: two blue rings, two red."""
    kit, crew = g["kit"], g["CREW"]; G, YS, C0, YC, S = (g[k] for k in ("G", "YS", "C0", "YC", "S")); rows = ((0.18, 5.35, COLD), (0.86, 5.35, COLD), (0.18, 6.15, WARM), (0.86, 6.15, WARM)); legs = []
    for i, y in enumerate((-5.6, -11.0)):
        for x in (-0.32, 1.2): p = kit.panel(f"trestle.{len(legs)}", "column", "steelColumn", (x, y, (G + 6.75) / 2 - 0.1), 0, 0, (0.18, 6.75 - G + 0.2, 0.18), 0); m = p.mesh((x, y, 0)); [m.box((-0.09, q * 0.09 - 0.01, G - 0.1), (0.09, q * 0.09 + 0.01, 6.65), STEEL, "z-") for q in (-1, 1)]; m.box((-0.01, -0.09, G - 0.1), (0.01, 0.09, 6.65), STEEL, "z- z+"); m.box((-0.12, -0.12, G - 0.05), (0.12, 0.12, G + 0.9), YELLOW, "z-"); legs.append(p.name)
        m = P.Held(kit.panels[-1]); [m.box((-0.42, y - 0.08, z - 0.16), (1.3, y + 0.08, z), STEEL) for z in (5.05, 5.85)]
    def run(name, y0, y1, supports, ends):
        p = kit.panel(name, "parapet", "metalSheet", (0.52, (y0 + y1) / 2, 5.75), 0, 0, (1.3, 1.4, y1 - y0), 1, supports=supports); m = P.Held(p); [pipe(m, [(x, y1 if e else y1, z), (x, y0, z)], 0.27, band, 2.3) for x, z, band in rows for e in (0,)]; return m
    m = run("mains.0", YC, YS + 0.05, ",".join(legs), 0); [flange(m, (x, YS - 0.06, z), 1, 0.3) for x, z, _ in rows]
    walls = [p for p in kit.panels if p.name.startswith("cw.1.") and p.kind == "wall"]
    for i, (y0, y1) in enumerate(((-17.6, YC), (-23.6, -17.6), (-29.6, -23.6))):
        m = run(f"mains.{i + 1}", y0, y1, min(walls, key=lambda q: abs(q.center[1] - (y0 + y1) / 2)).name, 0); cy = (-15.0, -21.55, -28.1)[i]
        for x, z, band in rows[1:4:2]: pipe(m, [(x, cy - 0.5 + (z - 5.35), z), (x + 0.2, cy - 0.5 + (z - 5.35), z - 0.0), (C0 + 0.05, cy - 0.5 + (z - 5.35), z)], 0.17, band, 1.0); valve(m, (x - 0.05, cy - 0.5 + (z - 5.35), z + 0.2), 0.16)
        [m.box((-0.1, y - 0.05, z - 0.36), (C0, y + 0.05, z - 0.27), STEEL) for y in (y0 + 1.0, y1 - 1.0) for z in (5.35, 6.15)]; [m.beam((-0.05, y, 5.0), (C0, y, 4.3), 0.06, 0.06, STEEL) for y in (y0 + 1.0, y1 - 1.0)]
    m = P.Held(kit.panels[-1]); [pipe(m, [(x, -29.6, z), (x, -30.0, z)], 0.27) for x, z, _ in rows]


def cage(g):
    kit, b, s, crew, land = (g[k] for k in ("kit", "b", "s", "CREW", "land")); G, X8, YC = g["G"], g["X8"], g["YC"]; z = G - 0.03; flat = lambda x, y: z
    for k, x in enumerate((3.0, 5.35)): transformer(crew, x, -9.4, z, k)
    n = fence(kit, flat, [(1.62, -11.5), (1.62, -5.25)], 2.5, 20, (21,)); n = fence(kit, flat, [(1.62, -5.25), (4.9, -5.25)], 2.5, n, (n,)); fence(kit, flat, [(6.35, -5.25), (7.9, -5.25)], 2.5, n)
    p = kit.panel("cagegate", "rail", "railing", (6.3, -4.55, z + 1.15), HP - 0.1, 0, (1.35, 2.3, 0.06), 0); m = p.mesh((6.3, -4.55, z)); [m.tube(a, c, 0.03, GALV, 6) for a, c in (((-0.66, 0, 0.1), (-0.66, 0, 2.2)), ((0.66, 0, 0.1), (0.66, 0, 2.2)), ((-0.66, 0, 2.2), (0.66, 0, 2.2)), ((-0.66, 0, 0.1), (0.66, 0, 0.1)), ((-0.66, 0, 0.1), (0.66, 0, 2.2)))]; [m.box((-0.66 + 0.11 * i - 0.004, -0.004, 0.1), (-0.66 + 0.11 * i + 0.004, 0.004, 2.2), GALV, "z- z+") for i in range(1, 12)]
    # Bare bars on insulators from the transformers to the wall of the switch rooms.
    bus = kit.panel("bus", "parapet", "steelDeck", (5.4, -9.62, 3.35), 0, 0, (5.0, 0.7, 0.9), 0, supports="transformer.1,transformer.2"); m = P.Held(bus)
    for i in range(3): y = -9.92 + 0.3 * i; m.tube((2.9, y, 3.2 + 0.0 * i), (X8 - 0.05, y, 3.2), 0.035, "steel#a8653a@0.3", 6); [m.beam((x - 0.45 + 0.45 * i, -9.62, z + 2.15), (x - 0.45 + 0.45 * i, y, 3.2), 0.02, 0.02, "steel#a8653a@0.3", caps=False) for x in (3.0, 5.35)]; m.lathe([(0.1, 0), (0.05, 0.05), (0.1, 0.1), (0.05, 0.15), (0.09, 0.2), (0, 0.2)], (X8 - 0.3, y, 3.0), "paint#7a4a36@0.15", 8)
    m.box((X8 - 0.5, -10.1, 2.92), (X8 - 0.02, -9.1, 3.0), STEEL)


def deck(g):
    """The fan deck. Two fans in their stacks; the third is out, and one looks down into the tower through the hole."""
    kit, b, crew = g["kit"], g["b"], g["CREW"]; T = g["T"]; cx = 3.95
    for i, y in enumerate((-15.1, -28.1)):
        m = crew.thing("stack", cx, y, T, 3.5, 3.5, 1.75, 2, build="metalSheet", inside=False); SK = "paint#c6cbc2@0.45"
        m.lathe([(1.72, 0.0), (1.6, 0.35), (1.58, 0.9), (1.74, 1.75), (1.68, 1.75), (1.5, 0.9), (1.5, 0.3)], (0, 0, 0), SK, 20); m.lathe([(1.5, 0.3), (0.0, 0.3)], (0, 0, 0), P.DARK, 16); rotor(m, 0, 0, 1.15, 1.42, 7, 0.3 * i); m.tube((0, 0, 0.3), (0, 0, 1.1), 0.12, STEEL, 8); [m.beam((-1.68, v, 1.76), (1.68, v, 1.76), 0.025, 0.025, GALV, caps=False) for v in (-0.05,)]; [m.beam((1.7 * math.cos(k * PI / 6), 1.7 * math.sin(k * PI / 6), 1.76), (-1.7 * math.cos(k * PI / 6), -1.7 * math.sin(k * PI / 6), 1.76), 0.02, 0.02, GALV, caps=False) for k in range(6)]
        for q in (0.5, 0.95, 1.35): [m.beam((q * math.cos(k * PI / 8), q * math.sin(k * PI / 8), 1.78), (q * math.cos((k + 1) * PI / 8), q * math.sin((k + 1) * PI / 8), 1.78), 0.015, 0.015, GALV, caps=False) for k in range(16)]
        m.tube((0, 0, 1.55), (1.66, 0, 1.55), 0.05, STEEL, 8); m.box((1.58, -0.2, 1.1), (1.75, 0.2, 1.6), "paint#2b6ca3@0.3"); m.text(("CT 3", "CT 1")[i], (0.0, 1.62, 0.95), 0.3, "paint#2b6ca3@0.2", 0.01, right=(-1, 0, 0), fit=0.9); m.text(("CT 3", "CT 1")[i], (1.6, 0.6, 0.55), 0.26, "paint#2b6ca3@0.2", 0.03, right=(0, 1, 0), fit=0.8)
    x0, y0, x1, y1 = g["FAN"]
    for i, (a, c) in enumerate((((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0)))):
        l = math.dist(a, c); p = kit.panel(f"curb.{i}", "parapet", "concrete", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, T + 0.4), math.atan2(c[1] - a[1], c[0] - a[0]), 0, (l + 0.2, 0.8, 0.2), 2); m = p.mesh(((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, T)); m.box((-l / 2 - 0.1, -0.1, 0), (l / 2 + 0.1, 0.1, 0.8), "concreteWorn#a09f97@0.5", "z-"); m.box((-l / 2 - 0.1, -0.12, 0.62), (l / 2 + 0.1, 0.12, 0.7), YELLOW)
    m = b.on(6.4, -24.4, T); crew.lamp(6.8, -16.4, T + 2.4, "#ffe0b0", 420, 9, "yard"); crew.lamp(6.8, -28.6, T + 2.4, "#ffe0b0", 420, 9, "yard")
