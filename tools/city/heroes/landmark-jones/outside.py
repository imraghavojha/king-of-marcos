"""Jones from outside: the pergola and its decks over the stream bed, the wall with the name, steps, the white screen on the roof, the yard."""
import math

from kit import Facade
from lab import *  # noqa: F401,F403
import lab
from roofs import downpipes
import pieces as P

STEEL, SLAT, BOARD, BOARD2, CONC = "steel#4d3a2c@0.4", "paint#5d4735@0.35", "planks#7d5a3c@0.35", "planks#8a6746@0.4", "concrete#bdb4a3@0.45"
STONE, CAP, ROCK = "ashlar#d8cdb2@0.35", "stucco#e4dac2@0.35", ("granite#b9ae98@0.5", "granite#a39a88@0.5", "granite#c9bfa9@0.45")
IS = {"top": "steel#5a4636@0.4", "bars": "steel#4d3a2c@0.4", "steel": True}
HP = math.pi / 2


def bay(plain, f, k, i, s0, s1, lo, hi, o, *r):
    p = plain(f, k, i, s0, s1, lo, hi, o, *r); m = f.mesh(p)
    if hi > 5: m.box((s0, 0, hi - 0.28), (s1, 0.07, hi - 0.06), "stucco#e4dac2@0.35", "x- x+ y-"); m.box((s0, 0, lo - 0.16), (s1, 0.05, lo - 0.02), "stucco#c9a57c@0.35", "x- x+ y-")
    if hi > 5: m.box((s0, -0.42, hi), (s1, 0.05, hi + 0.05), "stucco#e4dac2@0.35", "x- x+")
    if f.name == "fr": m.box((s0 - 0.16, 0, lo - 0.02), (s0 + 0.16, 0.12, hi - 0.28), "stucco#c9a57c@0.35", "y- z-")
    if f.name == "yd" and lo < 0 and o and o.get("build") == "rollDoor": c = (s0 + s1) / 2; [m.box((c + q * 1.62 - 0.1, 0, lo), (c + q * 1.62 + 0.1, 0.14, lo + 3.1), "paint#2b2b2a@0.4", "y-") for q in (-1, 1)]; m.box((c - 1.72, 0, lo + 3.02), (c + 1.72, 0.18, lo + 3.4), "paint#2b2b2a@0.4", "y-")
    return p


def outdoors(p): p.meshes = {(o, False, t): m for (o, _, t), m in p.meshes.items()}; return p


def rock(m, x, y, z, r, seed, flat=0.55):
    """A rounded field stone, five sides by three rings."""
    import random
    q = random.Random(seed); n = 6; rings = [[(x + r * k * (1 + q.uniform(-0.22, 0.22)) * math.cos(a), y + r * k * (1 + q.uniform(-0.22, 0.22)) * math.sin(a), z + r * flat * hh) for a in [2 * math.pi * i / n + seed for i in range(n)]] for k, hh in ((1.0, -0.4), (0.95, 0.35), (0.5, 0.9))]; tone = ROCK[seed % 3]
    for a, b in zip(rings, rings[1:]):
        for i in range(n): j = (i + 1) % n; m.quad(a[i], a[j], b[j], b[i], tone, (a[i][0] + a[j][0] - 2 * x, a[i][1] + a[j][1] - 2 * y, r * 0.6))
    m.face(rings[-1], tone, (0, 0, 1))


def tuft(m, x, y, z, r, seed, tone=("paint#b9a468@0.2", "paint#a48f55@0.2", "paint#8f8a58@0.2")):
    """Ornamental grass: a fountain of blades."""
    n = 11
    for i in range(n):
        a = i * 2.4 + seed; k = 0.55 + 0.45 * ((i * 7 + seed) % 5) / 4; c, s_ = math.cos(a), math.sin(a); w = 0.03; p0, p1, p2 = (x, y, z), (x + c * r * 0.4 * k, y + s_ * r * 0.4 * k, z + r * 1.25 * k), (x + c * r * k, y + s_ * r * k, z + r * (1.5 if i % 3 == 0 else 0.95) * k)
        for o in (1, -1): m.face([(p0[0] - s_ * w, p0[1] + c * w, p0[2]), (p0[0] + s_ * w, p0[1] - c * w, p0[2]), (p1[0] + s_ * w, p1[1] - c * w, p1[2]), p2, (p1[0] - s_ * w, p1[1] + c * w, p1[2])], tone[(i + seed) % 3], (o * c, o * s_, o * 0.3))


def fan(crew, x, y, z, st, set_=None): m = crew.thing("fan", x, y, z, 1.0, 1.0, 1.15, st, kind="parapet", build="metalSheet", inside=False); m.box((-0.5, -0.5, 0), (0.5, 0.5, 0.45), "steel#8f9493@0.35", "z-"); m.lathe([(0.3, 0.45), (0.3, 0.7), (0.56, 0.78), (0.52, 1.0), (0.25, 1.15), (0.0, 1.16)], (0, 0, 0), "steel#c6c8c6@0.2", 12)


def cooler(crew, x, y, z, st, turn=0.0, tone="paint#c9c8bf@0.35"):
    m = crew.thing("cooler", x, y, z, 2.4, 1.7, 1.5, st, turn, kind="parapet", build="metalSheet", inside=False); m.box((-1.2, -0.85, 0.12), (1.2, 0.85, 1.5), tone, "z-"); [m.box((-1.1, min(o * 0.85, o * 0.86), 0.35 + i * 0.22), (1.1, max(o * 0.85, o * 0.86), 0.46 + i * 0.22), "paint#5c5f5c@0.3", "x- x+") for o in (-1, 1) for i in range(5)]; [m.lathe([(0.46, 1.5), (0.46, 1.6), (0.0, 1.55)], (u, 0, 0), "paint#3a3d3c@0.3", 12) for u in (-0.58, 0.58)]


def duct(crew, x, y, z, w, d, h, st, turn=0.0, tone="steel#c6c8c6@0.2"):
    m = crew.thing("duct", x, y, z + 0.25, w, d, h, st, turn, kind="parapet", build="metalSheet", inside=False); m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, h), tone); n = max(1, round(w / 1.4))
    for j in range(n + 1): t = -w / 2 + w * j / n; m.box((t - 0.03, -d / 2 - 0.03, -0.03), (t + 0.03, d / 2 + 0.03, h + 0.03), "steel#8f9493@0.35"); m.box((t - 0.05, -0.05, -0.25), (t + 0.05, 0.05, 0), "steel#8f9493@0.35", "z- z+")


def build(g):
    kit, s, crew, A, T, F, L, R, ANG, land, raw = (g[k] for k in ("kit", "s", "CREW", "A", "T", "F", "L", "R", "ANG", "land", "raw")); UM, UE, VD, V0, YN, YS, XW, XE = (g[k] for k in ("UM", "UE", "VD", "V0", "YN", "YS", "XW", "XE")); b = g["b"]
    gl = lambda u, v: land(*A(u, v)); rail = lambda n, a, c, z, st=1, **m: outdoors(b.rail(f"o.{n}", a, c, z, st, 1.05, IS, **m))

    def leg(name, x, y, top, w=0.16, tone=STEEL, turn=0.0, z0=None):
        z0 = min(land(x, y) - 0.4, 0.3) if z0 is None else z0; p = kit.panel(name, "column", "steelColumn", (x, y, (z0 + top) / 2), turn, 0, (w, top - z0, w), 0); p.mesh((x, y, 0)).box((-w / 2, -w / 2, z0), (w / 2, w / 2, top), tone, "z- z+"); return p.name

    def deck(name, u0, v0, u1, v1, z, step=(4.6, 3.6), tone=BOARD):
        """Boards on a steel frame on legs: the ground shows under it."""
        nu, nv = max(1, round((u1 - u0) / step[0])), max(1, round((v1 - v0) / step[1])); legs = {(i, j): leg(f"{name}.l{i}{j}", *A(u0 + 0.15 + (u1 - u0 - 0.3) * i / nu, v0 + 0.15 + (v1 - v0 - 0.3) * j / nv), z - 0.24, 0.18, turn=ANG) for i in range(nu + 1) for j in range(nv + 1)}
        for i in range(nu):
            for j in range(nv):
                q = [(u0 + (u1 - u0) * (i + a) / nu, v0 + (v1 - v0) * (j + c) / nv) for a, c in ((0, 0), (1, 0), (1, 1), (0, 1))]; p = lab.slab4(kit, b, f"{name}.{i}{j}", [A(*c) for c in q], z, 0.24, "woodFloor", 1, tone if (i + j) % 2 else BOARD2, "steel#3a2d23@0.4", STEEL, inside=False, supports=",".join(legs[i + a, j + c] for a in (0, 1) for c in (0, 1)))

    # The terrace under the pergola: on legs over the low ground, on the cut hill further on.
    deck("d1", 0.7, -7.1, 22.7, 0.0, F, (4.4, 3.55)); g["quad4"]("d2", 22.7, -7.75, UM, 0.0, F, 0.8, "slab", 0, BOARD, None, (4.6, 3.9), BOARD2, inside=False); g["quad4"]("d3", UM, -7.75, 55.4, V0, F, 0.8, "slab", 0, "brickTan#b08c68@0.4", None, (4.7, 4.3), CONC, inside=False)
    deck("dl", 1.0, -15.4, 8.4, -7.8, 0.75, (3.7, 3.8), BOARD2); deck("dh", 13.6, -14.8, 22.6, -7.9, 1.8, (4.5, 3.45), BOARD2)
    s.steps((*A(4.5, -7.8), 0.75), (*A(4.5, -7.1), F), 3.4, 3, BOARD2, STEEL, deep=0.1); s.steps((*A(18, -7.1), F), (*A(18, -7.9), 1.8), 3.4, 4, BOARD2, STEEL, deep=0.1)
    s.ramp((*A(8.4, -12.4), 0.75), (*A(13.6, -12.4), 1.8), 1.7, BOARD, 0.22); [s.pipe_rail((*A(8.4, -12.4 + o * 0.82), 0.75), (*A(13.6, -12.4 + o * 0.82), 1.8)) for o in (-1, 1)]
    zf = gl(-1.7, -4); s.steps((*A(-1.7, -4.0), zf), (*A(0.7, -4.0), F), 4.0, 9, BOARD, STEEL, deep=0.4); [s.pipe_rail((*A(-1.7, -4 + o * 1.9), zf), (*A(0.7, -4 + o * 1.9), F)) for o in (-1, 1)]
    for n, a, c, z in (("a", (0.75, -7.05), (0.75, -6.05), F), ("b", (0.75, -1.95), (0.75, -0.1), F), ("c", (0.75, -7.05), (2.75, -7.05), F), ("d", (6.25, -7.05), (16.25, -7.05), F), ("e", (19.75, -7.05), (22.6, -7.05), F),
                       ("f", (1.05, -7.85), (1.05, -15.35), 0.75), ("g", (1.05, -15.35), (8.35, -15.35), 0.75), ("h", (8.35, -15.35), (8.35, -13.35), 0.75), ("i", (8.35, -11.45), (8.35, -7.85), 0.75), ("j", (13.65, -14.75), (13.65, -13.35), 1.8), ("k", (13.65, -11.45), (13.65, -7.95), 1.8), ("l", (13.65, -14.75), (18.0, -14.75), 1.8)):
        k = max(1, round(math.dist(a, c) / 3.7)); [rail(f"{n}{i}", A(*[a[j] + (c[j] - a[j]) * i / k for j in (0, 1)]), A(*[a[j] + (c[j] - a[j]) * (i + 1) / k for j in (0, 1)]), z) for i in range(k)]
    pergola(g, leg)
    # Stream bed: a string of stones out of the wood, under the lower deck and away along the lawn.
    path = [(19, -25), (13.5, -19), (11, -14), (6.5, -10.6), (1, -10), (-5, -12.5), (-13, -14)]; rr = crew.rnd; k = 0
    for (u0, v0), (u1, v1) in zip(path, path[1:]):
        l = math.dist((u0, v0), (u1, v1)); n = max(2, round(l / 2.2)); du, dv = (u1 - u0) / l, (v1 - v0) / l
        for i in range(n):
            t = l * (i + 0.5) / n; big = rr.uniform(0.35, 0.62); side = rr.choice((-1, 1)) * rr.uniform(0.7, 1.5); u, v = u0 + du * t - dv * side, v0 + dv * t + du * side; x, y = A(u, v); z = land(x, y); p = kit.panel(f"rock.{k}", "parapet", "concrete", (x, y, (min(z, 0.4) - 0.2 + z + big * 0.5) / 2), rr.uniform(0, 3), 0, (big * 1.7, z + big * 0.5 - min(z, 0.4) + 0.2, big * 1.5), 0); m = p.mesh((x, y, z)); rock(m, 0, 0, 0.02, big, k); k += 1
            for j in range(9): e, f = rr.uniform(-1.2, 1.2), rr.uniform(-1.5, 1.5); a, c = A(u0 + du * (t + e) - dv * f, v0 + dv * (t + e) + du * f); rock(m, a - x, c - y, land(a, c) - z, rr.uniform(0.1, 0.24), k * 7 + j, 0.4)
    # The long wall that holds the hill back, and the one with the name.
    us = [23.0 + 3.6 * i for i in range(10)]; tops = [max(F + 0.5, raw(*A(u, -9.2)) + 0.3) for u in us]; s.wall([A(u, -8.0) for u in us], 0.3, tops, 0.42, STONE, CAP, step=3.6)
    zu = raw(*A(57.9, -4.2)); s.steps((*A(55.4, -4.2), F), (*A(57.9, -4.2), zu), 4.2, 8, CONC, deep=0.3); [s.pipe_rail((*A(55.4, -4.2 + o * 2.0), F), (*A(57.9, -4.2 + o * 2.0), zu)) for o in (-1, 1)]; s.wall([A(55.5, -1.6), A(55.5, 0.9)], 0.3, [2.2, 1.9], 0.36, STONE, CAP)
    za = min(raw(*A(58.4, v)) for v in (-1.4, 3.6, 8.6)); top = max(raw(*A(58.4, v)) for v in (-1.4, 3.6, 8.6)) + 0.95; mid = A(58.4, 3.6); p = kit.panel("name.wall", "parapet", "limestone", (*mid, (0.3 + top) / 2), ANG + HP, 0, (10.4, top - 0.3, 0.5), 0); m = p.mesh((*mid, 0)); m.box((-5.2, -0.25, za - 0.5), (5.2, 0.25, top), STONE, "z- z+"); m.box((-5.28, -0.33, top), (5.28, 0.33, top + 0.1), CAP)
    m.text("JONES DINING CENTER", (0, -0.252, top - 0.62), 0.42, "paint#161514@0.1", 0.03, right=(1, 0, 0), fit=9.4); m.text("SIX KITCHENS   ONE ROOF", (0, -0.252, top - 0.82), 0.1, "paint#161514@0.1", 0.01, right=(1, 0, 0), fit=5)
    for i in range(9): u, v = 59.2 + 0.35 * (i % 2), -1.0 + i * 1.15; x, y = A(u, v); q = P.Held(p); tuft(q, x, y, raw(x, y) - 0.03, 0.5 + 0.1 * (i % 3), i)
    for i, (u, v) in enumerate(((56.6, 2.0), (56.9, 4.6), (56.4, 7.4))): x, y = A(u, v); tuft(P.Held(p), x, y, raw(x, y) - 0.03, 0.55, i + 4)
    for i, (u0, u1) in enumerate(((25.0, 27.8), (31.0, 34.6), (41.0, 44.6))): x, y = A((u0 + u1) / 2, -7.35); q = s.planter(x - (u1 - u0) / 2, y - 0.4, x + (u1 - u0) / 2, y + 0.4, F, 0.42, STONE, CAP, turn=ANG, seed=i + 40); [tuft(P.Held(q or kit.panels[-1]), *A(u0 + 0.5 + j * 0.65, -7.35), F + 0.38, 0.5, i * 3 + j) for j in range(int((u1 - u0 - 0.6) / 0.65))]
    for u, v, z, k in ((16.6, -13.0, 1.8, 3), (20.6, -12.4, 1.8, 2), (48.6, -5.6, F, 3), (52.2, -5.8, F, 2)): s.patio(*A(u, v), z, ANG + 0.2 * k, k)
    doors(g, rail, leg); roof(g); yard(g, leg, rail)


def pergola(g, leg):
    kit, crew, A, ANG, F, UM = (g[k] for k in ("kit", "CREW", "A", "ANG", "F", "UM")); n = 8; u0, u1 = 0.8, 45.2; step = (u1 - u0) / n; Z = F + 3.35; posts = [leg(f"pg.{i}", *A(u0 + step * i + (0.1 if i == 0 else -0.1 if i == n else 0), -7.3), Z - 0.3, 0.2, turn=ANG) for i in range(n + 1)]
    fr = [q for q in kit.panels if q.name.startswith("fr.")]
    for i in range(n):
        a, c = u0 + step * i, u0 + step * (i + 1); mid = A((a + c) / 2, -3.72); near = min(fr, key=lambda q: math.dist(q.center[:2], A((a + c) / 2, 0))).name
        p = kit.panel(f"pgroof.{i}", "roof", "steelDeck", (*mid, Z - 0.1), ANG, 0, (step, 7.45, 0.2), 1, supports=f"{posts[i]},{posts[i + 1]},{near}"); m = p.mesh((*mid, 0)); w = step / 2
        for j in range(25): v = -3.6 + 7.2 * j / 24; m.box((-w, v - 0.022, Z - 0.16), (w, v + 0.022, Z), SLAT, "x- x+")
        for t in ([-w + 0.08] if i else [-w + 0.08]) + ([w - 0.08] if i == n - 1 else []): m.box((t - 0.07, -3.95, Z - 0.42), (t + 0.07, 3.68, Z - 0.16), STEEL, "z+")
        m.box((-w, -3.66, Z - 0.42), (w, -3.52, Z - 0.16), STEEL, "x- x+ z+"); m.box((-w, 3.5, Z - 0.36), (w, 3.6, Z - 0.16), STEEL, "x- x+ z+"); m.box((-0.05, -3.6, Z - 0.3), (0.05, 3.6, Z - 0.16), STEEL, "z+ y- y+")
        for j in range(5): t = -w + step * (j + 0.5) / 5; m.tube((t, -1.2, Z - 0.16), (t, -1.2, Z - 0.34), 0.008, P.DARK, 4, caps=False); m.lathe([(0.0, -0.09), (0.04, -0.045), (0.02, 0.0)], (t, -1.2, Z - 0.34), "paint#ffdf9e@0!0.95", 6)
        if i % 2 == 0: crew.lamp(*A((a + c) / 2, -4.9), Z - 0.5, "#ffd9a0", 480, 9, "terrace")


def doors(g, rail, leg):
    kit, s, crew, A, F, L, R, ANG, land, raw = (g[k] for k in ("kit", "s", "CREW", "A", "F", "L", "R", "ANG", "land", "raw")); UE, VD, XE, XW, YN = (g[k] for k in ("UE", "VD", "XE", "XW", "YN")); b = g["b"]; PAVE = "brickTan#b08c68@0.4"
    g["quad4"]("pe", UE, 16.6, UE + 2.6, 21.8, F, 0.8, "slab", 0, PAVE, None, (2.6, 2.6), CONC, inside=False); g["quad4"]("pb", 26.4, VD, 30.4, VD + 1.7, F, 0.8, "slab", 0, PAVE, None, (4, 2), CONC, inside=False)
    x, y = XE, 32.9; s.pad(x, y - 1.7, x + 1.7, y + 1.7, F, 0.9, PAVE, CONC); z = land(x + 2.9, y)
    if F - z > 0.3: s.steps((x + 1.7 + 0.4 * round((F - z) / 0.17), y, z), (x + 1.7, y, F), 3.0, max(2, round((F - z) / 0.17) + 1), CONC)
    x = -5.4; z = land(x, 4.6); s.pad(x - 1.9, YN - 1.6, x + 1.9, YN, F, 1.7, PAVE, CONC); s.steps((x, 5.0, z), (x, YN - 1.6, F), 3.2, 9, CONC, deep=0.5); [s.pipe_rail((x + o * 1.5, 5.0, z), (x + o * 1.5, YN - 1.6, F)) for o in (-1, 1)]; [s.pipe_rail((x + o * 1.85, YN - 1.6, F), (x + o * 1.85, YN, F)) for o in (-1, 1)]
    y = 13.9; z = land(XW - 4.0, y); s.pad(XW - 1.5, y - 1.2, XW, y + 1.2, F, 1.9, CONC, CONC); s.steps((XW - 4.0, y, z), (XW - 1.5, y, F), 2.0, 8, CONC, deep=0.5); [s.pipe_rail((XW - 4.0, y + o * 0.95, z), (XW - 1.5, y + o * 0.95, F)) for o in (-1, 1)]; [s.pipe_rail((XW - 1.45, y + o * 1.15, F), (XW, y + o * 1.15, F)) for o in (-1, 1)]
    # Steel stair along the lawn front up to the roof.
    y = YN - 0.85; x0 = -24.6; z0 = land(x0, y); zt = R + 0.1; zm = (z0 + zt) / 2; run = (zm - z0) / math.tan(math.radians(34)); x1, x2 = x0 - run, x0 - run - 1.3; x3 = x2 - run; look = dict(tread="corrugated#6d7070@0.5", riser="steel#4a4d4f@0.45", under="steel#3f4244@0.4", open_sides=(1, -1), build="steelDeck", rail=IS); out = P_out
    pm = [leg(f"rs.m{i}", px, y + o * 0.6, zm - 0.16, 0.12) for i, (px, o) in enumerate(((x1 - 0.12, -1), (x1 - 0.12, 1), (x2 + 0.12, -1), (x2 + 0.12, 1)))]; pt = [leg(f"rs.t{i}", px, y + o * 0.6, zt - 0.16, 0.12) for i, (px, o) in enumerate(((x3 - 0.12, -1), (x3 - 0.12, 1), (x3 - 1.6, -1), (x3 - 1.6, 1)))]
    for n, a, c, z, sup in (("m", x2, x1, zm, pm), ("t", x3 - 1.75, x3, zt, pt)): kit.slab(f"rs.{n}", a, y - 0.72, c, YN, z, 0.16, "steelDeck", 1, look["tread"], look["under"], edge=STEEL, inside=False, supports=",".join(sup))
    out(b.stairs("rs.a", (x0, y, z0), (x1, y, zm), 1.35, 0, **look)); out(b.stairs("rs.b", (x2, y, zm), (x3, y, zt), 1.35, 1, supports="rs.m", **look)); [out(b.rail(f"rs.r{i}", a, c, z, 1, 1.05, IS, supports=sup)) for i, (a, c, z, sup) in enumerate((((x3 - 1.72, y - 0.7), (x3, y - 0.7), zt, "rs.t"), ((x3 - 1.72, y - 0.7), (x3 - 1.72, YN), zt, "rs.t"), ((x2, y - 0.7), (x1, y - 0.7), zm, "rs.m")))]
    # Lanterns by the doors, pipes from the roof.
    for (px, py), (nx, ny), z in ((A(12.0, 0), A.way(0, -1)[:2], 4.3), (A(35.2, 0), A.way(0, -1)[:2], 4.3), (A(UE, 21.4), A.way(1, 0)[:2], 4.4), (A(UE, 17.0), A.way(1, 0)[:2], 4.4), ((-7.5, YN), (0, -1), 4.3), ((-3.3, YN), (0, -1), 4.3), ((XE, 31.0), (1, 0), 4.3)):
        q = min((w for w in kit.panels if w.kind == "wall" and w.center[2] > -1.5 and w.center[2] < 4), key=lambda w: math.dist(w.center[:2], (px, py))); box_light(P.Held(q), crew, (px, py, z), (nx, ny))
    main, low = g["main"], g["low"]
    for name, at in (("ln", [13.2, 27.6, 41.5]), ("ys", [4.0, 16.0, 27.9]), ("ea", [14.4]), ("ab", [18.0, 31.4]), ("ws", [16.0]), ("yd", [3.4, 20.6, 34.6])):
        f = next(w for sh in (main, low) for w in sh.facades if w.name == name)
        for a in at: px, py, _ = f.point(a, 0.5); downpipes(f, [a], land(px, py) - 0.1, 5.2, kit, "paint#5d4735@0.4")


def box_light(m, crew, at, out, candela=260):
    x, y, z = at; q = (-out[1], out[0]); pt = lambda a, o, zz: (x + q[0] * a + out[0] * o, y + q[1] * a + out[1] * o, z + zz)
    for a0, a1, o0, o1, z0, z1, tone in ((-0.09, 0.09, 0, 0.14, 0, 0.42, "paint#2a2320@0.2"),):
        c = [pt(a0, o1, z0), pt(a1, o1, z0), pt(a1, o1, z1), pt(a0, o1, z1)]; m.face(c, tone, (*out, 0)); [m.face([pt(s_, o0, z0), pt(s_, o1, z0), pt(s_, o1, z1), pt(s_, o0, z1)], tone, (q[0] * s_, q[1] * s_, 0)) for s_ in (a0, a1)]; [m.face([pt(a0, o0, zz), pt(a1, o0, zz), pt(a1, o1, zz), pt(a0, o1, zz)], "paint#ffe2ab@0!0.9", (0, 0, w)) for zz, w in ((z0, -1), (z1, 1))]
    crew.lamp(x + out[0] * 0.4, y + out[1] * 0.4, z - 0.1, "#ffd9a0", candela, 8, "outside")


def P_out(p): return outdoors(p)


def roof(g):
    """White membrane, a perforated screen round the machines, skylights over the food court."""
    kit, crew, R, A, ANG = (g[k] for k in ("kit", "CREW", "R", "A", "ANG")); x0, x1, y0, y1 = -21.0, 9.6, 13.4, 30.2; Hh = 2.2; WH = "paint#eceae2@0.2"
    for tag, a, c in (("n", (x1, y0), (x0, y0)), ("s", (x0, y1), (x1, y1)), ("w", (x0, y0), (x0, y1)), ("e", (x1, y1), (x1, y0))):
        l = math.dist(a, c); n = round(l / 3.8); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); yaw = math.atan2(d[1], d[0])
        for i in range(n):
            if (tag, i) in (("n", 4), ("w", 2), ("e", 1)): continue  # ways through for whoever serves the machines
            t = l * (i + 0.5) / n; w = l / n; mid = (a[0] + d[0] * t, a[1] + d[1] * t); p = kit.panel(f"screen.{tag}{i}", "parapet", "metalSheet", (*mid, R + Hh / 2), yaw, 0, (w, Hh, 0.12), 3); m = p.mesh((*mid, R)); [m.upright([(-w / 2 + 0.03, 0.2), (w / 2 - 0.03, 0.2), (w / 2 - 0.03, Hh), (-w / 2 + 0.03, Hh)], 0.02 * o, WH, o) for o in (1, -1)]; [m.box((u - 0.04, -0.1, 0), (u + 0.04, -0.02, Hh - 0.1), "steel#a9adab@0.2", "z-") for u in (-w / 2 + 0.06, w / 2 - 0.06)]
            for j in range(11):
                for k in range(5): q = 0.045 + 0.03 * ((j * 3 + k * 5 + i) % 4) / 3; u, z = -w / 2 + 0.24 + (w - 0.48) * j / 10, 0.45 + k * 0.38 + 0.19 * (j % 2) * 0.6; m.face([(u - q, 0.024, z), (u, 0.024, z - q), (u + q, 0.024, z), (u, 0.024, z + q)], "paint#4f5250@0.2", (0, 1, 0))
    for x, y, t in ((-16.5, 17.5, 0), (-16.5, 21.5, 0), (-16.5, 25.5, 0), (4.6, 17.0, HP), (4.6, 21.6, HP)): cooler(crew, x, y, R, 3, t)
    for x, y in ((-10.8, 17.0), (-7.2, 17.0), (-10.8, 26.6), (-7.2, 26.6), (0.6, 27.0)): fan(crew, x, y, R, 3)
    duct(crew, -9.0, 21.8, R, 9.5, 0.9, 0.8, 3); duct(crew, 0.2, 18.4, R, 6.0, 0.8, 0.75, 3, HP)
    for x, y in ((14.0, 15.2), (14.0, 20.6), (19.6, 15.2), (19.6, 20.6), (-29.5, 15.5), (-33.0, 28.0)):
        m = crew.thing("skylight", x, y, R, 2.6, 2.0, 0.6, 3, kind="parapet", build="glass", inside=False); m.box((-1.3, -1.0, 0), (1.3, 1.0, 0.25), WH, "z-"); [m.face(q, "glass#a9bcc0", nn) for q, nn in (([(-1.22, -0.92, 0.25), (1.22, -0.92, 0.25), (1.22, 0, 0.58), (-1.22, 0, 0.58)], (0, -1, 2)), ([(-1.22, 0.92, 0.25), (1.22, 0.92, 0.25), (1.22, 0, 0.58), (-1.22, 0, 0.58)], (0, 1, 2)))]; [m.face([(u, -0.92, 0.25), (u, 0.92, 0.25), (u, 0, 0.58)], WH, (u, 0, 0)) for u in (-1.22, 1.22)]
    for u, v in ((6.5, 20.5), (40.0, 12.0)): cooler(crew, *A(u, v), R, 3, ANG)
    for u, v in ((30.0, 8.5), (17.0, 5.0)): fan(crew, *A(u, v), R, 3)


def yard(g, leg, rail):
    kit, s, crew, land, L, F, YS, b, A = (g[k] for k in ("kit", "s", "CREW", "land", "L", "F", "YS", "b", "A")); x0, x1, y1 = -32.4, -7.4, YS + 3.0
    s.pad(x0, YS, x1, y1, L, 2.6, CONC, CONC); pads = [q for q in kit.panels if q.name.startswith("pad.") and abs(q.center[1] - YS - 1.5) < 0.1 and q.center[2] < L]
    m = P.Held(pads[len(pads) // 2]); m.box((x0, y1 - 0.12, L - 0.12), (x1, y1 + 0.02, L + 0.006), "paint#c9a02a@0.45", "z-"); [m.box((-23.0 + 4 * i + o * 1.1 - 0.13, y1, L - 0.6), (-23.0 + 4 * i + o * 1.1 + 0.13, y1 + 0.14, L - 0.12), "paint#1c1c1c@0.4") for i in range(3) for o in (-1, 1)]
    z = land(x0 - 2.3, YS + 1.5); s.steps((x0 - 2.2, YS + 1.5, z), (x0, YS + 1.5, L), 2.4, max(4, round((L - z) / 0.17)), CONC); s.pipe_rail((x0 - 2.2, y1 - 0.2, z), (x0, y1 - 0.2, L)); s.pipe_rail((x0 + 0.1, y1 - 0.06, L), (-26.2, y1 - 0.06, L)); s.pipe_rail((-12.2, y1 - 0.06, L), (x1, y1 - 0.06, L)); z = land(x1 + 2.6, YS + 1.6)
    if abs(z - L) > 0.25: s.ramp((x1 + 2.6, YS + 1.6, z + 0.02), (x1, YS + 1.6, L), 2.6, CONC)
    posts = [leg(f"cn.{i}", x, y1 - 0.25, 0.55, 0.16, z0=L) for i, x in enumerate((-25.2, -19.0, -12.8))]
    for q in kit.panels:
        if q.name.startswith("cn."): q.storey = 1
    for i in range(2): a, c = (-25.6, -19.0, -12.4)[i:i + 2]; kit.slab(f"canopy.{i}", a, YS, c, y1 + 0.9, 0.72, 0.16, "steelDeck", 2, "corrugated#77706a@0.55", "corrugated#8a857c@0.4", kind="roof", edge=STEEL, inside=False, supports=",".join(posts[i:i + 2]) + ",yd.0.4")
    [crew.lamp(x, YS + 1.8, 0.3, "#ffd9a0", 700, 10, "yard") for x in (-22, -15.5)]
    # A trailer at the first door, bins, pallets, bottles of gas behind a fence.
    x, y = -23.0, y1 + 4.1; z = land(x, y)
    def trailer(m, w, d, h):
        b0 = -h / 2; m.box((-w / 2, -d / 2, b0 + 1.12), (w / 2, d / 2, h / 2), "paint#e3e0d6@0.4", "z-"); m.box((-w / 2 + 0.1, -d / 2, b0 + 0.95), (w / 2 - 0.1, d / 2, b0 + 1.12), "paint#2e2f30@0.4"); [m.box((o * (w / 2 + 0.004) - 0.004, -d / 2 + 0.6 + i * 1.2, b0 + 1.2), (o * (w / 2 + 0.004) + 0.004, -d / 2 + 0.64 + i * 1.2, h / 2 - 0.08), "paint#a9a79e@0.4") for o in (-1, 1) for i in range(int(d / 1.2))]
        [m.tube((o * (w / 2 - 0.28), v, b0 + 0.48), (o * w / 2, v, b0 + 0.48), 0.48, "paint#1a1a1b@0.3", 14) for o in (-1, 1) for v in (d / 2 - 1.0, d / 2 - 2.1)]; [m.box((o * 0.7 - 0.06, -d / 2 + 0.9, b0), (o * 0.7 + 0.06, -d / 2 + 1.05, b0 + 0.95), "paint#2e2f30@0.4", "z- z+") for o in (-1, 1)]
        for o in (-1, 1): m.text("HILL COUNTRY PRODUCE", (o * (w / 2 + 0.01), 0, 0.55), 0.42, "paint#3d6b45@0.2", 0.004, right=(0, o, 0), fit=d - 1)
    s.block(x - 1.25, y - 3.9, x + 1.25, y + 3.9, z, z + 3.7, CONC, build="metalSheet", turn=0.02, draw=trailer)
    def dumpster(m, w, d, h, col="paint#37503f@0.5"): z0 = -h / 2; m.box((-w / 2, -d / 2, z0 + 0.12), (w / 2, d / 2, h / 2 - 0.22), col, "z-"); m.box((-w / 2 - 0.04, -d / 2 - 0.04, h / 2 - 0.22), (w / 2 + 0.04, d / 2 + 0.04, h / 2 - 0.12), "paint#2c4033@0.5"); m.face([(-w / 2, -d / 2, h / 2 - 0.12), (w / 2, -d / 2, h / 2 - 0.12), (w / 2, d / 2, h / 2), (-w / 2, d / 2, h / 2)], "paint#1d1f20@0.3", (0, 0, 1)); [m.box((u - 0.04, -d / 2 - 0.05, z0 + 0.12), (u + 0.04, d / 2 + 0.05, h / 2 - 0.22), col, "z-") for u in (-w / 2 + 0.2, 0, w / 2 - 0.2)]
    for i, (x, y, t) in enumerate(((-36.6, 41.0, 0.05), (-39.3, 41.1, -0.06), (-34.2, 43.6, HP + 0.1))): z = land(x, y); s.block(x - 0.95, y - 0.65, x + 0.95, y + 0.65, z, z + 1.45, CONC, turn=t, build="metalSheet", draw=dumpster)
    stack = lambda m, w, d, h: [P.pallet(m, 0, 0, -h / 2 + i * 0.135, 0.03 * (i % 3 - 1)) for i in range(int(h / 0.135))]
    for x, y, hh, t in ((-8.3, YS + 0.7, 0.95, 0.0), (-30.9, YS + 0.65, 0.68, 0.05)): s.block(x - 0.6, y - 0.5, x + 0.6, y + 0.5, L, L + hh, CONC, turn=t, build="woodPost", draw=stack)
    x, y = -3.2, 39.6; z = land(x, y)
    def gas(m, w, d, h): [m.tube((u, 0, -h / 2), (u, 0, h / 2 - 0.45), 0.2, "paint#c9c4b2@0.4", 10) or m.lathe([(0.2, h / 2 - 0.45), (0.1, h / 2 - 0.28), (0.05, h / 2 - 0.18), (0.0, h / 2 - 0.16)], (u, 0, 0), "paint#c9c4b2@0.4", 9) for u in (-0.75, -0.25, 0.25, 0.75)]; [m.box((-w / 2, o * d / 2 - 0.015, zz), (w / 2, o * d / 2 + 0.015, zz + 0.04), STEEL) for o in (-1, 1) for zz in (-0.3, 0.35)]
    s.block(x - 1.05, y - 0.35, x + 1.05, y + 0.35, z, z + 1.65, CONC, build="metalSheet", draw=gas)
    # Lamps and benches along the paths, bins on the terrace.
    for x, y in ((-9.5, 3.2), (-22.0, 3.6), (-36.0, 3.6)): s.lamp(x, y, land(x, y), 1, 0, circuit="walk")
    for u, v in ((60.5, -6.8), (60.5, 14.0)): x, y = A(u, v); s.lamp(x, y, land(x, y), 1, 2, turn=g["ANG"], circuit="walk")
    for x, y, t in ((-14.0, 7.6, 0.0), (-19.0, 7.6, 0.0)): s.bench(x, y, land(x, y), t)
