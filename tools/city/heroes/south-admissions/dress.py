"""South Admissions inside, in its last week. Down in the lobby the carpet is torn out and the counter gone, its outline still on the
wall. In the wing the campus stands at 1:200 under a sheet of plastic that somebody has half pulled away. Brochures lie everywhere: on
pallets, in the bath, down the stairs, by the thousand over the floor of the mail room. Then the king's scribes (`occupied`): they have
made the model their war table and recruit at the door where students used to sign up.
"""
import json
import math
from pathlib import Path

import lab
import pieces as P
from outside import TONES, carton, leaflets
from pieces import *  # noqa: F401,F403

HP, PI = math.pi / 2, math.pi
FOIL, FOIL2, OAKY, GREY, OLD, STEELY = "paint#dfe6e6@0.05", "paint#cbd5d6@0.05", "planks#8a6240@0.3", "paint#8d918c@0.35", "planks#6d4a2f@0.35", "steel#8d9290@0.3"


def build(g):
    crew = g["CREW"]; g["PLAIN"] = g["LOOK"]; lobby(g); back_hall(g); model_room(g); store(g); east_rooms(g); upstairs(g); attic(g); annex_front(g); call_room(g); mail(g); lights(g)
    crew.set = "occupied"; scribes(g); crew.set = None


# ---- Things of a house that moves out.
def rug(g, x0, y0, x1, y1, z, tone, lift=0.006): g["b"].on((x0 + x1) / 2, (y0 + y1) / 2, z).face([(x0, y0, z + lift), (x1, y0, z + lift), (x1, y1, z + lift), (x0, y1, z + lift)], tone, (0, 0, 1))


def litter(g, n, x0, y0, x1, y1, z, size=0.21, thick=None):
    """Loose brochures, each on the floor panel it lies on. `thick` gathers them round a point."""
    r = g["CREW"].rnd
    for _ in range(n):
        x, y = (r.uniform(x0, x1), r.uniform(y0, y1)) if not thick else (min(max(r.gauss(thick[0], thick[2]), x0), x1), min(max(r.gauss(thick[1], thick[2]), y0), y1))
        leaflets(g["b"].on(x, y, z), r, [(x, y)], lambda *_: z, size)


def bundle(m, x, y, z, k, w=0.24, d=0.21, h=0.11, turn=0.0):
    """A hundred brochures in a paper band: white edges, one coloured cover."""
    t = P.Turned(m, (x, y, z), turn); t.box((-w / 2, -d / 2, 0), (w / 2, d / 2, h), "paint#e6e0d0@0.15", "z- z+"); t.face([(-w / 2, -d / 2, h), (w / 2, -d / 2, h), (w / 2, d / 2, h), (-w / 2, d / 2, h)], TONES[k % 6], (0, 0, 1)); t.face([(-0.03, -d / 2, h + 0.002), (0.03, -d / 2, h + 0.002), (0.03, d / 2, h + 0.002), (-0.03, d / 2, h + 0.002)], PAPER, (0, 0, 1))


def skid(crew, x, y, z, st, turn=0.0, tiers=5, k=0, inside=True, wrap=True, set_=None):
    """A pallet of brochures. Only the bundles one can see are drawn, the wrapped ones shine at the edges."""
    h = 0.14 + tiers * 0.11; m = crew.thing("skid", x, y, z, 1.2, 1.0, h, st, turn, build="woodPost", inside=inside, set_=set_); P.pallet(m, 0, 0, 0, 0); r = crew.rnd; top = 0.14 + (tiers - 1) * 0.11
    m.box((-0.58, -0.48, 0.14), (0.58, 0.48, top), "paint#dcd5c3@0.2", "z- z+")
    for i in range(1, tiers): [m.upright([(-0.58, 0.14 + 0.11 * i - 0.006), (0.58, 0.14 + 0.11 * i - 0.006), (0.58, 0.14 + 0.11 * i + 0.006), (-0.58, 0.14 + 0.11 * i + 0.006)], q * 0.481, TONES[(k + i) % 6], q) for q in (-1, 1)]; [m.face([(q * 0.581, -0.48, 0.14 + 0.11 * i - 0.006), (q * 0.581, 0.48, 0.14 + 0.11 * i - 0.006), (q * 0.581, 0.48, 0.14 + 0.11 * i + 0.006), (q * 0.581, -0.48, 0.14 + 0.11 * i + 0.006)], TONES[(k + i) % 6], (q, 0, 0)) for q in (-1, 1)]
    m.face([(-0.58, -0.48, top), (0.58, -0.48, top), (0.58, 0.48, top), (-0.58, 0.48, top)], "paint#d5cdb9@0.2", (0, 0, 1))
    for i in range(4):
        for j in range(4):
            if r.random() < 0.74: bundle(m, -0.435 + 0.29 * i, -0.36 + 0.24 * j, top, k, 0.27, 0.22, 0.11, r.uniform(-0.06, 0.06))
    if wrap: [m.beam((a * 0.585, c * 0.485, 0.14), (a * 0.585, c * 0.485, top), 0.02, 0.02, FOIL, up=(1, 0, 0), caps=False) for a in (-1, 1) for c in (-1, 1)]; [m.box((-0.59, q * 0.487 - 0.002, top - 0.09), (0.59, q * 0.487 + 0.002, top - 0.03), FOIL, "z- z+") for q in (-1, 1)]
    return m


def wall_of_boxes(crew, x, y, z, st, turn, n, tiers, k=0, set_=None):
    """Cartons stacked against a wall: one solid piece, the top row uneven."""
    w = n * 0.46; m = crew.thing("cartons", x, y, z, w, 0.42, tiers * 0.31, st, turn, build="woodDoor", set_=set_); r = crew.rnd
    for i in range(n):
        for j in range(tiers if r.random() < 0.75 else tiers - 1): carton(m, -w / 2 + 0.23 + 0.46 * i, r.uniform(-0.02, 0.02), 0.31 * j, 0.44, 0.38, 0.3, r.uniform(-0.05, 0.05), i + j + k, j == tiers - 1 and r.random() < 0.3)
    return m


def loose(crew, x, y, z, k=0, turn=0.0, n=1, open_=False):
    m = crew.on(x, y, z, turn); [carton(m, 0.04 * (j % 2), 0.02 * j, 0.31 * j, 0.46, 0.38, 0.3, 0.12 * j, k + j, open_ and j == n - 1) for j in range(n)]


def draped(crew, x, y, z, st, w, d, h, turn=0.0, tone="canvas#d8d0bd@0.3", back=0.0, set_=None):
    """Furniture under a dust sheet: soft edges, folds down to the floor. `back` lifts one side like the back of a sofa."""
    m = crew.thing("draped", x, y, z, w, d, h, st, turn, build="woodDoor", set_=set_); n = 8; rows = []
    prof = [(0.5, 0.02, 0.09), (0.5, 0.5, 0.03), (0.47, 0.93, 0.0), (0.3, 1.0, 0.0), (0.0, 1.0, 0.0), (-0.3, 1.0, 0.0), (-0.47, 0.95, 0.0), (-0.5, 0.5, 0.03), (-0.5, 0.02, 0.09)]
    for v, up, out in prof:
        lift = 1.0 + (back if v < -0.25 else 0.0); rows.append([((i / n - 0.5) * (w + out * 1.4 * (1 if out else 0)), v * d + math.copysign(out * (1 + 0.7 * math.sin(i * 2.3 + v * 5)), v), h * up * lift * (1 if out else 0.985 + 0.015 * math.cos(i * 1.9 + v * 9))) for i in range(n + 1)])
    m.grid(rows, tone, (0, 0, 1)); [m.face([(q * w / 2, v * d, h * up * (1 + (back if v < -0.25 else 0)) * 0.985) for v, up, out in prof if not out or up > 0.4] + [(q * w / 2 * 1.05, -0.52 * d, 0.02), (q * w / 2 * 1.05, 0.52 * d, 0.02)], tone, (q, 0, 0)) for q in (-1, 1)]; return m


def cabinet(crew, x, y, z, st, turn=0.0, n=2, out=(), tone=GREY, set_=None):
    """Filing cabinets, some drawers left open and empty."""
    m = crew.thing("cabinet", x, y, z, n * 0.47, 0.62, 1.32, st, turn, build="metalSheet", set_=set_)
    for i in range(n):
        u = -n * 0.235 + 0.235 + 0.47 * i; m.box((u - 0.23, -0.31, 0), (u + 0.23, 0.29, 1.32), tone, "z-")
        for j in range(4):
            e = 0.34 if (i, j) in out else 0.0; z0 = 0.04 + 0.32 * j; m.box((u - 0.2, 0.29 + e, z0), (u + 0.2, 0.31 + e, z0 + 0.29), "paint#9aa09a@0.3", "y-"); m.box((u - 0.06, 0.31 + e, z0 + 0.19), (u + 0.06, 0.33 + e, z0 + 0.21), STEELY, "y-")
            if e: [m.box((u + q * 0.19 - 0.008, 0.29, z0 + 0.02), (u + q * 0.19 + 0.008, 0.29 + e, z0 + 0.2), tone, "y- y+") for q in (-1, 1)]; m.face([(u - 0.19, 0.29, z0 + 0.03), (u + 0.19, 0.29, z0 + 0.03), (u + 0.19, 0.29 + e, z0 + 0.03), (u - 0.19, 0.29 + e, z0 + 0.03)], tone, (0, 0, 1))
    return m


def desk(crew, x, y, z, st, turn=0.0, tone=OAKY, stuff=0, set_=None):
    m = crew.thing("desk", x, y, z, 1.5, 0.75, 0.75, st, turn, set_=set_); m.box((-0.75, -0.375, 0.71), (0.75, 0.375, 0.75), tone); m.box((0.25, -0.33, 0.04), (0.7, 0.33, 0.71), GREY, "z- z+"); m.box((-0.72, 0.28, 0.2), (0.25, 0.31, 0.71), GREY, "z-"); m.box((-0.72, -0.33, 0), (-0.68, 0.31, 0.71), GREY, "z- z+")
    if stuff & 1: carton(m, -0.35, 0.05, 0.75, 0.44, 0.36, 0.28, 0.1, stuff, True)
    if stuff & 2: [bundle(m, 0.15 + 0.26 * i, -0.05, 0.75 + 0.11 * j, stuff + i, turn=0.1 * i) for i in range(2) for j in range(2 - i)]
    if stuff & 4: lab.monitor(lab.Frame(0, 0, 0), m, 0.4, 0.1, 0.75)
    return m


def wire(m, x, y, z, top, k=0):
    """What hangs from a ceiling after the lamp has gone."""
    p = [(x + 0.05 * math.sin(i * 1.3 + k), y + 0.05 * math.cos(i * 1.7 + k), top - (top - z) * i / 4) for i in range(5)]; [m.beam(a, c, 0.012, 0.012, P.DARK, up=(1, 0, 0), caps=False) for a, c in zip(p, p[1:])]


def ghost(g, x0, y0, x1, y1, z0, z1, face, tone="plaster#f3eddd@0.05"):
    """A clean patch on a wall where something hung for thirty years."""
    mx, my = (x0 + x1) / 2 + face[0] * 0.3, (y0 + y1) / 2 + face[1] * 0.3; o = 0.004; g["b"].on(mx, my, z0 - 0.5).face([(x0 + face[0] * o, y0 + face[1] * o, z0), (x1 + face[0] * o, y1 + face[1] * o, z0), (x1 + face[0] * o, y1 + face[1] * o, z1), (x0 + face[0] * o, y0 + face[1] * o, z1)], tone, (*face, 0))


def spray(g, x, y, z, face, words, h=0.3, tone="paint#b3271f@0.1", fit=2.0): r = (-face[1], face[0], 0); g["b"].on(x + face[0] * 0.3, y + face[1] * 0.3, z - 1.0).text(words, (x + face[0] * 0.006, y + face[1] * 0.006, z), h, tone, 0.002, right=r, fit=fit)


# ---- The house.
def panelling(g, a, c, z, gaps=(), high=0.74, tone="planks#6d4a2f@0.35"):
    """Old oak panelling under the window sills, a rail on top. Room on the left of a-c, `gaps` in metres from a."""
    P.tiles(g, a, c, z, high, gaps, tone); l = math.dist(a, c); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); marks = [0.0] + [v for q in sorted(gaps) for v in q] + [l]
    for s0, s1 in zip(marks[::2], marks[1::2]):
        for i in range(max(1, round((s1 - s0) / 0.62))): s = s0 + 0.62 * i; x, y = a[0] + d[0] * s, a[1] + d[1] * s; m = g["b"].on(x - d[1] * 0.3, y + d[0] * 0.3, z); s < s1 - 0.05 and m.quad(*[(x + d[0] * u - d[1] * 0.02, y + d[1] * u + d[0] * 0.02, z + v) for u, v in ((0, 0.12), (0.045, 0.12), (0.045, high - 0.03), (0, high - 0.03))], "planks#55371f@0.35", (-d[1], d[0], 0))


def paper(g, a, c, z0, z1, face, seed, tone="paint#b9c0a6@0.3", stripe="paint#a6ae90@0.3"):
    """Wallpaper that has come loose: striped sheets, each torn off at a height of its own."""
    import random
    q = random.Random(seed); l = math.dist(a, c); n = max(1, round(l / 0.55)); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); o = 0.006
    for i in range(n):
        if q.random() < 0.18: continue
        u, v = l * i / n, l * (i + 1) / n; lo = z0 + (q.uniform(0.1, 1.2) if q.random() < 0.45 else 0); pt = lambda s, z, k=1.0: (a[0] + d[0] * s + face[0] * o * k, a[1] + d[1] * s + face[1] * o * k, z); m = g["b"].on(*pt((u + v) / 2, z0, 60)[:2], z0 - 0.5); w = v - u
        m.face([pt(u, lo + q.uniform(0, 0.12)), pt(u + w * 0.35, lo + q.uniform(-0.02, 0.2)), pt(u + w * 0.7, lo + q.uniform(-0.02, 0.1)), pt(v, lo + q.uniform(0, 0.15)), pt(v, z1), pt(u, z1)], tone, (*face, 0))
        for k in range(3): s = u + w * (k + 0.5) / 3; m.face([pt(s - 0.03, lo + 0.22, 1.6), pt(s + 0.03, lo + 0.22, 1.6), pt(s + 0.03, z1, 1.6), pt(s - 0.03, z1, 1.6)], stripe, (*face, 0))


def hearth(g, y, z, st, tall=1.25, blocked=False):
    """The fireplace in the chimney's foot on the east wall: stone cheeks, a beam, ash."""
    b, crew = g["b"], g["CREW"]; x = g["E"] - 0.35; m = crew.thing("hearth", x - 0.13, y, z, 1.7, 0.26, tall, st, HP, build="limestone"); STONEY = "concrete#b7aa8a@0.55"
    for q in (-1, 1): m.box((min(q * 0.85, q * 0.5), -0.13, 0), (max(q * 0.85, q * 0.5), 0.13, tall - 0.1), STONEY, "z- y-"); [m.box((min(q * 0.853, q * 0.497), -0.13, 0.25 + 0.28 * i), (max(q * 0.853, q * 0.497), 0.133, 0.262 + 0.28 * i), "concrete#93866a@0.6", "y-") for i in range(3)]
    m.box((-0.5, -0.13, tall - 0.38), (0.5, 0.13, tall - 0.1), STONEY, "y- x- x+"); m.box((-0.95, -0.13, tall - 0.1), (0.95, 0.2, tall), "planks#5a3a24@0.3", "y-"); m.upright([(-0.5, 0), (0.5, 0), (0.5, tall - 0.38), (-0.5, tall - 0.38)], -0.1, "osb#b8925c@0.2" if blocked else P.SOOT)
    if not blocked: m.box((-0.5, -0.1, 0), (0.5, 0.12, 0.02), P.ASH, "z-"); [m.beam((-0.25 + 0.1 * i, -0.02, 0.05 + 0.05 * i), (0.25, 0.03 * i, 0.06), 0.06, 0.05, P.SOOT) for i in range(3)]
    return m


def lobby(g):
    kit, b, crew, G, U, W, N = (g[k] for k in ("kit", "b", "CREW", "G", "U", "W", "N")); W += 0.35; r = crew.rnd; yn = N - 0.35; t = U - 0.25
    # Bare boards with stripes of old glue, one strip of carpet left, the rest rolled up by the door.
    for i in range(7): x = W + 0.7 + i * 1.1; x < 4.2 and rug(g, x, 0.2, x + 0.16, yn - 0.3, G, "paint#7d6a4c@0.6", 0.004)
    rug(g, 1.5, 0.0, 3.4, 5.0, G, "carpet#5b2a2f@0.5", 0.012); m = b.on(2.4, 5.0, G); m.tube((1.5, 5.12, G + 0.14), (3.4, 5.12, G + 0.14), 0.14, "carpet#5b2a2f@0.5", 10); [m.tube((-1.6 + 0.0 * i, 0.4 + 0.42 * i, G + 0.2), (0.6, 0.55 + 0.42 * i, G + 0.2), 0.2, ("carpet#5b2a2f@0.5", "carpet#4f262b@0.5")[i % 2], 10) for i in range(2)]
    # The counter: its outline on wall and floor, the bolts, one end of it still standing.
    x = W + 0.012; rug(g, W + 0.02, 1.4, W + 0.75, 5.6, G, "woodFloor#c9ab7c@0.15", 0.005); ghost(g, W, 1.4, W, 5.6, G, G + 1.08, (1, 0), "plaster#cfc6b0@0.4"); [ghost(g, W, y0, W, y1, G + 1.25, G + 2.3, (1, 0), "concrete#d9cfb4@0.25") for y0, y1 in ((1.7, 3.1), (3.5, 4.9))]
    m = crew.thing("counterend", W + 0.42, 5.9, G, 0.62, 1.1, 1.08, 0, 0); m.box((-0.3, -0.52, 0), (0.3, 0.52, 1.02), "paint#5b1f26@0.25", "z-"); m.box((-0.33, -0.55, 1.02), (0.33, 0.55, 1.08), "granite#4a4641@0.15"); m.face([(-0.28, -0.525, 0.05), (0.28, -0.525, 0.05), (0.28, -0.525, 0.98), (-0.28, -0.525, 0.98)], "osb#b8925c@0.2", (0, -1, 0)); bundle(m, 0, 0.1, 1.08, 0); bundle(m, 0.02, 0.36, 1.08, 2)
    # The greeting over the inner door has lost letters; their shadows are still there.
    m = b.on(0.4, 0.2, G)
    for i, (ch, gone) in enumerate(zip("FIND YOUR HILL", (0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0))):
        if ch != " ": m.text(ch, (3.3 - i * 0.37, -0.262, G + 2.62 - (0.14 if i == 10 else 0)), 0.32, "plaster#c9bfa7@0.5" if gone else "paint#5b1f26@0.1", 0.002 if gone else 0.03, right=(-1, 0, 0), fit=0.34)
    top = b.above(1, 3, G); [wire(top, x, y, t - h_, t, i) for i, (x, y, h_) in enumerate(((-0.6, 2.2, 0.9), (2.6, 5.9, 0.6), (3.2, 2.6, 1.1), (-0.8, 5.6, 0.5)))]
    for x0, y0, x1, y1 in ((-1.6, 3.4, -0.1, 4.6), (2.0, 1.2, 3.2, 2.0)): top.face([(x0, y0, t - 0.004), (x1, y0 + 0.1, t - 0.004), (x1 - 0.1, y1, t - 0.004), (x0 + 0.15, y1 - 0.1, t - 0.004)], "lumber#7d6242@0.6", (0, 0, -1)); [top.box((x0 + 0.1, y0 + 0.2 + 0.3 * i, t - 0.012), (x1 - 0.12, y0 + 0.24 + 0.3 * i, t - 0.004), "lumber#a48a60@0.5", "z+") for i in range(int((y1 - y0 - 0.2) / 0.3))]
    draped(crew, -1.5, 6.55, G, 0, 1.7, 0.8, 0.62, 0, back=0.4); wall_of_boxes(crew, 3.1, 0.05, G, 0, 0, 2, 4, 1); loose(crew, 0.3, 6.7, G, 2, 0.2, 2, True); loose(crew, 3.9, 4.0, G, 1, 0.5, 1, True); litter(g, 70, W + 0.3, 0.3, 4.3, yn - 0.2, G, thick=(1.4, 3.0, 1.6))
    m = crew.thing("trolley", 1.4, 6.6, G, 0.62, 0.5, 1.2, 0, 0.5, build="railing"); m.box((-0.3, -0.24, 0.12), (0.3, 0.2, 0.15), P.INOX2); [m.beam((q * 0.24, 0.2, 0.12), (q * 0.24, 0.3, 1.2), 0.03, 0.03, "paint#b3402c@0.4") for q in (-1, 1)]; m.beam((-0.24, 0.3, 1.18), (0.24, 0.3, 1.18), 0.03, 0.03, "paint#b3402c@0.4"); [m.tube((q * 0.27, 0.22, 0.12), (q * 0.33, 0.22, 0.12), 0.12, P.DARK, 9) for q in (-1, 1)]; [carton(m, 0, -0.02, 0.15 + 0.31 * j, 0.44, 0.36, 0.3, 0.05 * j, j) for j in range(3)]
    spray(g, 5.885, 4.6, G + 1.5, (-1, 0), "KEEP STAIR", 0.2); b.poster(5.885, 6.6, G, (-1, 0), ["LAST DAY"], ["FRIDAY", "KEYS TO THE", "GROUND OFFICE"], 0.6, 0.8, "paint#ece6d6@0.1", "paint#7b1f22@0.1"); P.exit_sign(crew, 3.1, yn - 0.01, G + 2.75, (0, -1)); ghost(g, 5.885, 3.4, 5.885, 4.4, G + 1.9, G + 2.55, (-1, 0))
    for a, c, gaps in (((5.88, yn), (W, yn), [(1.85, 3.7)]), ((W, yn), (W, 5.62), ()), ((W, 1.4), (W, -0.26), ()), ((W, -0.27), (3.6, -0.27), [(2.75, 4.95)]), ((5.885, 2.9), (5.885, yn), [(2.0, 3.6)])): panelling(g, a, c, G, gaps)
    # Down the stairs goes what the bearers have dropped.
    st = next(p for p in kit.panels if p.name == "st1"); m = P.Held(st, True); n = round((g["U"] - G) / 0.175)
    for i in range(1, n - 1):
        if r.random() < 0.75: q = i + 0.5; y = 2.7 - 4.8 * i / (n - 1) - 0.12; leaflets(m, r, [(5.16 + r.uniform(-0.45, 0.45), y)], lambda *_, i=i: G + (g["U"] - G) / n * (i + 1), 0.19)


def back_hall(g):
    kit, b, crew, G, S, W, U = (g[k] for k in ("kit", "b", "CREW", "G", "S", "W", "U")); t = U - 0.25
    rug(g, -2.0, S + 0.5, 4.0, -0.7, G, "carpet#4a5560@0.5", 0.008); m = b.on(-1.2, -6.6, G)
    for i, (x, y) in enumerate(((-1.6, -7.2), (-1.0, -7.2), (-0.4, -7.2), (-1.6, -6.4))): m = crew.on(x, y, G, 0.05 * i); [m.box((-0.24, -0.24, 0.42 + 0.08 * j), (0.24, 0.24, 0.47 + 0.08 * j), "canvas#7b2a22@0.35") for j in range(6)]; [m.beam((a * 0.22, c * 0.22, 0), (a * 0.22, c * 0.22, 0.42), 0.025, 0.025, STEELY, caps=False) for a in (-1, 1) for c in (-1, 1)]; m.box((-0.24, 0.2, 0.9), (0.24, 0.24, 1.35), "canvas#7b2a22@0.35")
    for a, c, gaps in (((W + 0.36, -0.44), (W + 0.36, S + 0.36), ()), ((W + 0.36, S + 0.36), (5.88, S + 0.36), [(4.35, 6.65)]), ((3.6, -0.44), (W + 0.36, -0.44), [(1.1, 3.3)])): panelling(g, a, c, G, gaps)
    # Tour signs on sticks, a row of flags of the high schools, a photo wall in which nobody stands any more.
    m = crew.thing("signs", 4.7, -7.5, G, 1.3, 0.35, 1.1, 0, 0, build="woodPost"); m.box((-0.62, -0.16, 0), (0.62, 0.16, 0.42), "canvas#a5814f@0.3", "z-")
    for i, (u, w, tone) in enumerate(((-0.45, "TOUR 3", TONES[0]), (-0.1, "PARENTS", TONES[2]), (0.3, "TOUR 7", TONES[4]))): m.beam((u, 0, 0.3), (u + 0.06 * (i - 1), 0.05, 1.5), 0.03, 0.02, "lumber#c0a06c@0.2"); [m.face([(u - 0.2 + 0.06 * (i - 1), 0.07 + q * 0.012, 1.25), (u + 0.2 + 0.06 * (i - 1), 0.07 + q * 0.012, 1.25), (u + 0.2 + 0.06 * (i - 1), 0.07 + q * 0.012, 1.65), (u - 0.2 + 0.06 * (i - 1), 0.07 + q * 0.012, 1.65)], tone, (0, q, 0)) for q in (1, -1)]; m.text(w, (u + 0.06 * (i - 1), 0.084, 1.41), 0.09, PAPER, 0.002, right=(-1, 0, 0), fit=0.36)
    m = crew.on(1.0, -0.6, G); [m.beam((-2.4 + 0.0 * i, 0.1, 2.75), (2.6, 0.1, 2.75), 0.01, 0.01, P.DARK) for i in range(1)]
    for i in range(12): u = -2.25 + 0.41 * i; i in (4, 9) or [m.face([(u, 0.09, 2.74), (u + 0.36, 0.09, 2.74), (u + 0.18, 0.09, 2.3)], TONES[(i * 5) % 6], (0, q, 0)) for q in (-1, 1)]
    for i, (x, w) in enumerate(((-1.5, 0.8), (-0.4, 0.55), (0.9, 0.55))): ghost(g, x, -0.44, x + w, -0.44, G + 1.2, G + 1.9, (0, -1))
    P.framed(crew, 2.9, -0.44, G + 1.2, (0, -1), 0.9, 0.65, 4); spray(g, 0.3, -0.44, G + 2.05, (0, -1), "WALL OUT", 0.22)
    cabinet(crew, 5.55, -5.2, G, 0, HP, 2, ((0, 2),)); loose(crew, 0.6, -7.3, G, 0, 0.1, 3); draped(crew, 3.9, -3.4, G, 0, 1.2, 0.8, 0.8, 0.2); litter(g, 60, -2.0, S + 0.5, 4.2, -0.7, G, thick=(2.2, -4.0, 1.6)); P.exit_sign(crew, 3.1, S + 0.36, G + 2.75, (0, 1)); [wire(b.above(1, -4, G), x, y, t - 0.7, t, i) for i, (x, y) in enumerate(((-0.8, -3.0), (2.4, -5.6)))]


def model_room(g):
    """The campus at 1:200 in basswood and card, from the real map, and the plastic over it."""
    kit, b, crew, G, W, X0, Y1, lean = (g[k] for k in ("kit", "b", "CREW", "G", "W", "X0", "Y1", "lean")); r = crew.rnd; M = json.loads((Path(__file__).parent / "mini.json").read_text()); cx, cy = -7.4, 3.3; w, d = 5.0, 3.0; H = 0.82
    m = crew.thing("campus", cx, cy, G, w + 0.24, d + 0.24, H + 0.1, 0, 0); a, e = w / 2, d / 2
    m.box((-a - 0.12, -e - 0.12, H - 0.16), (a + 0.12, e + 0.12, H - 0.02), "planks#6d4a2f@0.2"); [m.box((q * (a - 0.35) - 0.3, -e + 0.2, 0), (q * (a - 0.35) + 0.3, e - 0.2, H - 0.16), "paint#5b1f26@0.25", "z- z+") for q in (-1, 1)]; m.box((-a + 0.6, -0.04, 0.0), (a - 0.6, 0.04, H - 0.16), "paint#4a1a20@0.25", "z- z+ x- x+")
    rel = M["relief"]; rows = rel["rows"]; low = min(map(min, rows)); up = lambda q: H + (q - low) / 200 * 1.35; pt = lambda i, j: (-a + rel["dx"] * i, -e + rel["dy"] * j, up(rows[j][i])); ny, nx = len(rows), len(rows[0])
    m.grid([[pt(i, j) for i in range(nx)] for j in range(ny)], "canvas#8f9a78@0.15", (0, 0, 1))
    for j0, sgn in ((0, -1), (ny - 1, 1)): [m.quad((*pt(i, j0)[:2], H - 0.02), (*pt(i + 1, j0)[:2], H - 0.02), pt(i + 1, j0), pt(i, j0), "lumber#c9ab7c@0.1", (0, sgn, 0)) for i in range(nx - 1)]
    for i0, sgn in ((0, -1), (nx - 1, 1)): [m.quad((*pt(i0, j)[:2], H - 0.02), (*pt(i0, j + 1)[:2], H - 0.02), pt(i0, j + 1), pt(i0, j), "lumber#c9ab7c@0.1", (sgn, 0, 0)) for j in range(ny - 1)]
    def hgt(u, v): x, y = min(max(u / rel["dx"], 0), nx - 1.001), min(max(v / rel["dy"], 0), ny - 1.001); i, j = int(x), int(y); x, y = x - i, y - j; return up((rows[j][i] * (1 - x) + rows[j][i + 1] * x) * (1 - y) + (rows[j + 1][i] * (1 - x) + rows[j + 1][i + 1] * x) * y)
    for line in M["roads"]:
        for (u0, v0), (u1, v1) in zip(line, line[1:]):
            l = math.dist((u0, v0), (u1, v1)); k = max(1, round(l / 0.25)); 
            if l < 0.01: continue
            sx, sy = -(v1 - v0) / l * 0.02, (u1 - u0) / l * 0.02
            for i in range(k): p, q = [(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t) for t in (i / k, (i + 1) / k)]; m.face([(p[0] - a + o * sx, p[1] - e + o * sy, hgt(p[0] + o * sx, p[1] + o * sy) + 0.004) for o in (1, -1)] + [(q[0] - a + o * sx, q[1] - e + o * sy, hgt(q[0] + o * sx, q[1] + o * sy) + 0.004) for o in (-1, 1)], "paint#cfc8b4@0.1", (0, 0, 1))
    for q in M["buildings"]:
        ring = [(u - a, v - e) for u, v in q["r"]]; z0, z1 = up(q["g"]) - 0.03, up(q["g"]) + q["h"] / 200 * 1.35; tone = "paint#b3271f@0.1" if q["red"] else "lumber#d9bd8c@0.05" if q["c"] else "paint#ece8dc@0.05"
        if P.area2(ring) < 0: ring = ring[::-1]
        [m.quad((*p, z0), (*n, z0), (*n, z1), (*p, z1), tone, (n[1] - p[1], p[0] - n[0], 0)) for p, n in zip(ring, ring[1:] + ring[:1])]
        for cell in lab.cells([(u, v) for u, v in ring], 9.0): m.face([(*p, z1) for p in cell], "paint#a5503c@0.1" if q["c"] and not q["red"] and q["h"] > 9 else tone, (0, 0, 1))
    for u, v, hh in M["trees"]: z0 = hgt(u, v); m.lathe([(0.028, hh / 200 * 0.6), (0.03, hh / 200 * 1.1), (0.0, hh / 200 * 1.7)], (u - a, v - e, z0), "canvas#55683f@0.15", 5)
    q = next(q for q in M["buildings"] if q["red"]); u, v = q["r"][0][0] - a, q["r"][0][1] - e; zt = up(q["g"]); m.beam((u, v, zt), (u, v, zt + 0.3), 0.006, 0.006, P.DARK, caps=False); [m.face([(u, v, zt + 0.3), (u + 0.16, v, zt + 0.25), (u, v, zt + 0.2)], "paint#b3271f@0.05", (0, o, 0)) for o in (-1, 1)]
    m.text("THE CAMPUS", (0, -e - 0.121, H - 0.12), 0.055, "paint#d9c08a@0.1", 0.003, fit=1.2); m.text("YOU ARE THE RED HOUSE", (a - 0.9, -e - 0.121, H - 0.11), 0.035, "paint#d9c08a@0.1", 0.003, fit=1.4)
    # The plastic sheet lies over the west half, falls over the edges and is thrown back in folds in the middle.
    cu = lambda u, v: max(hgt(min(max(u + a, 0), w), min(max(v + e, 0), d)) + 0.055, H + 0.09); rows_ = []; us = [-a - 0.5, -a - 0.2, -a - 0.1, *[-a + 0.28 * i for i in range(1, 9)]]; vs = [-e - 0.42, -e - 0.17, -e - 0.07, *[-e + 0.375 * i for i in range(1, 8)], e + 0.07, e + 0.17, e + 0.4]
    drop = lambda o: 0 if o < 0.08 else 0.12 if o < 0.18 else 0.55
    for j, v in enumerate(vs):
        row = []
        for i, u in enumerate(us):
            out = max(-a - u, abs(v) - e, 0); z = cu(u, v) - drop(out) + (0.02 * math.sin(i * 2.1 + j * 1.3) if out < 0.05 else 0); row.append((u + (0.07 * math.sin(j * 1.9) if out > 0.18 else 0), v + (0.06 * math.sin(i * 2.3) if out > 0.18 else 0), max(z, 0.05)))
        z0 = row[-1][2]; row += [(-0.18 + 0.05 * math.sin(j * 1.1), v, z0 + 0.14), (-0.02 + 0.07 * math.sin(j * 1.7), v, z0 + 0.1), (0.08 + 0.05 * math.sin(j), v, z0 + 0.01)]; rows_.append(row)
    for o in (1, -1): m.grid(rows_, FOIL if o > 0 else FOIL2, (0, 0, o))
    for j in range(2, len(vs) - 3, 2): m.face([(-a + 0.2, vs[j], cu(-a + 0.2, vs[j]) + 0.05), (-0.4, vs[j] + 0.1, cu(-0.4, vs[j]) + 0.05), (-0.4, vs[j] + 0.13, cu(-0.4, vs[j]) + 0.05), (-a + 0.2, vs[j] + 0.05, cu(-a + 0.2, vs[j]) + 0.05)], "paint#f4f8f8@0", (0, 0, 1))
    rug(g, X0 + 0.5, -0.1, W - 0.05, Y1 - 0.5, G, "carpet#46505a@0.5", 0.006)
    # Round it: rope posts, stools stacked, boards with the plans of what comes next, a projector with its tail cut.
    for i, (x, y) in enumerate(((-10.6, 5.6), (-4.3, 5.7), (-4.3, 0.9), (-10.6, 0.9))): m = crew.on(x, y, G); m.lathe([(0.15, 0), (0.15, 0.03), (0.025, 0.06), (0.025, 0.92), (0.04, 0.95), (0.0, 0.99)], (0, 0, 0), "steel#b59a4f@0.25", 9)
    m = crew.on(-7.45, 5.65, G); [m.beam((-3.15 + 1.26 * i, 0, 0.88 - 0.2 * math.sin(PI * i / 5)), (-3.15 + 1.26 * (i + 1), 0, 0.88 - 0.2 * math.sin(PI * (i + 1) / 5)), 0.035, 0.035, "canvas#6b1f28@0.3", caps=False) for i in range(5)]
    m = b.on(-7.4, 6.4, G); [P.stack_chairs(m, x, 6.35, G, 5) for x in (-11.0, -10.4)]
    m = crew.thing("easel", -3.4, 5.9, G, 1.5, 0.5, 1.75, 0, PI + 0.5, build="woodPost"); m.face([(-0.72, 0.1, 0.65), (0.72, 0.1, 0.65), (0.72, -0.05, 1.7), (-0.72, -0.05, 1.7)], "paint#ece6d6@0.1", (0, 1, 0.1)); m.face([(-0.72, 0.09, 0.65), (0.72, 0.09, 0.65), (0.72, -0.06, 1.7), (-0.72, -0.06, 1.7)], "lumber#b8925c@0.3", (0, -1, -0.1)); m.text("WHAT COMES NEXT", (0, 0.0, 1.5), 0.11, "paint#5b1f26@0.1", 0.004, right=(-1, 0, 0), up=(0, -0.14, 0.99), fit=1.2); [m.face([(u0, 0.105 - (v0 - 0.65) * 0.143, v0), (u1, 0.105 - (v0 - 0.65) * 0.143, v0), (u1, 0.105 - (v1 - 0.65) * 0.143, v1), (u0, 0.105 - (v1 - 0.65) * 0.143, v1)], c, (0, 1, 0.1)) for u0, v0, u1, v1, c in ((-0.6, 0.75, 0.6, 1.4, "paint#7f9a6a@0.1"), (-0.4, 0.85, 0.1, 1.2, "paint#b9b4a5@0.1"), (0.2, 0.95, 0.5, 1.3, "paint#b9b4a5@0.1"))]; [m.beam((q * 0.6, 0.15, 0), (q * 0.35, -0.08, 1.75), 0.04, 0.03, OLD, up=(1, 0, 0)) for q in (-1, 1)]; m.beam((0, -0.3, 0), (0, -0.08, 1.6), 0.04, 0.03, OLD, up=(1, 0, 0))
    for y0, y1 in ((1.0, 2.4), (5.0, 6.2)): ghost(g, W, y0, W, y1, G + 1.3, G + 2.2, (-1, 0), "concrete#d9cfb4@0.25")
    wall_of_boxes(crew, -9.2, 6.42, G, 0, PI, 2, 2, 0); loose(crew, -3.3, 0.6, G, 1, 0.3, 2, True); litter(g, 46, X0 + 0.5, 0, W - 0.5, 6.5, G, thick=(-4.6, 1.4, 1.5)); P.framed(crew, -10.9, -0.17, G + 1.3, (0, 1), 1.0, 0.7, 7); ghost(g, -8.9, -0.18, -7.2, -0.18, G + 1.2, G + 2.2, (0, 1)); [wire(b.on(x, y, G), x, y, 3.2, lean(x) - 0.25, i) for i, (x, y) in enumerate(((-6.0, 2.0),))]


def store(g):
    b, crew, G, W, X0, Y0, S = (g[k] for k in ("b", "CREW", "G", "W", "X0", "Y0", "S")); r = crew.rnd
    for i, (x, y, t, n) in enumerate(((-10.8, -4.9, 0.02, 7), (-10.8, -6.7, -0.03, 5), (-9.3, -6.8, HP, 6), (-7.7, -6.8, 0.04, 4), (-6.2, -6.75, HP + 0.05, 8), (-7.6, -4.6, 0.3, 3))): skid(crew, x, y, G, 0, t, n, i)
    m = crew.thing("rackbro", -2.8, -1.45, G, 1.5, 0.34, 1.75, 0, HP, build="metalSheet"); m.box((-0.75, -0.16, 0), (0.75, -0.12, 1.75), P.INOX2); [m.box((q * 0.73 - 0.02, -0.16, 0), (q * 0.73 + 0.02, 0.16, 1.75), P.INOX2, "z-") for q in (-1, 1)]
    for j in range(5):
        z = 0.16 + 0.32 * j; m.box((-0.73, -0.12, z), (0.73, 0.14, z + 0.015), P.INOX2); [m.face([(-0.7 + 0.2 * i, 0.12, z + 0.02), (-0.54 + 0.2 * i, 0.12, z + 0.02), (-0.54 + 0.2 * i, 0.02, z + 0.27), (-0.7 + 0.2 * i, 0.02, z + 0.27)], TONES[(i + j * 2) % 6], (0, 1, 0.3)) for i in range(7) if r.random() < 0.72]
    # One pallet has gone over: a slope of brochures into the room.
    for _ in range(300): q = r.random() ** 0.7 * 2.6; t = r.uniform(-0.9, 0.9); x, y = -7.3 + q * math.cos(t), -4.4 + q * math.sin(t); m = b.on(x, y, G); z = G + max(0.0, 0.26 * (1 - q / 1.5)); leaflets(m, r, [(x, y)], lambda *_, z=z: z)
    m = b.on(-6.6, -4.4, G); m.lathe([(1.35, 0.0), (0.7, 0.17), (0.0, 0.25)], (-6.9, -4.4, G), "paint#d9d1bd@0.2", 9)
    desk(crew, -4.0, -6.4, G, 0, HP, stuff=3); P.chair(crew.on(-5.0, -6.2, G, 1.9), 0, 0, 0, 0, OLD, "canvas#4a5560@0.4"); wall_of_boxes(crew, -10.4, -0.75, G, 0, PI, 3, 5, 2); litter(g, 90, X0 + 0.5, Y0 + 0.5, W - 0.5, -0.6, G); b.poster(-6.6, -0.44, G, (0, -1), ["BROCHURES"], ["FALL   40,000", "SPRING 40,000", "PULP THE REST"], 0.7, 0.9, "paint#f0e4c0@0.1", "paint#5b1f26@0.1")
    m = crew.thing("jack", -8.7, -2.9, G, 0.6, 1.5, 0.35, 0, 0.7, build="metalSheet"); [m.box((q * 0.2 - 0.08, -0.7, 0.06), (q * 0.2 + 0.08, 0.45, 0.14), "paint#c98a2a@0.4") for q in (-1, 1)]; m.box((-0.25, 0.4, 0.06), (0.25, 0.65, 0.35), "paint#c98a2a@0.4"); m.beam((0, 0.6, 0.3), (0, 0.95, 1.2), 0.04, 0.04, P.IRON); m.beam((-0.15, 0.95, 1.2), (0.15, 0.95, 1.2), 0.03, 0.03, P.IRON)


def east_rooms(g):
    b, crew, G, E, N, S, U = (g[k] for k in ("b", "CREW", "G", "E", "N", "S", "U")); r = crew.rnd
    hearth(g, 3.95, G, 0); panelling(g, (6.06, N - 0.36), (6.06, 0.7), G, [(0.8, 2.6)]); paper(g, (E - 0.355, 6.9), (E - 0.355, 5.0), G + 0.85, G + 3.1, (-1, 0), 4, "paint#c4a98c@0.3", "paint#b0906f@0.3"); paper(g, (6.06, 4.7), (6.06, 1.0), G + 0.85, G + 3.1, (1, 0), 5, "paint#c4a98c@0.3", "paint#b0906f@0.3")
    # The tour room: rows of seats unscrewed and stacked, a screen half down, a lectern on its side, the ceiling fan on the floor.
    ghost(g, 7.0, 0.68, 10.4, 0.68, G + 0.9, G + 2.5, (0, 1), "paint#f4f2ea@0.02"); m = b.on(8.7, 0.9, G); m.box((6.9, 0.7, G + 2.72), (10.5, 0.8, G + 2.82), P.INOX2); m.quad((7.0, 0.76, G + 1.8), (10.4, 0.76, G + 2.0), (10.4, 0.76, G + 2.72), (7.0, 0.76, G + 2.72), WHITE, (0, 1, 0))
    for i, (x, y, t) in enumerate(((7.4, 3.6, 0.1), (9.0, 3.4, -0.15), (10.4, 5.4, HP))):
        m = crew.thing("seats", x, y, G, 1.5, 0.62, 0.92, 0, t, build="woodDoor"); [(m.box((-0.72 + 0.48 * j, -0.28, 0.4), (-0.28 + 0.48 * j, 0.22, 0.46), "canvas#3e5a6b@0.35"), m.box((-0.72 + 0.48 * j, 0.2, 0.46), (-0.28 + 0.48 * j, 0.26, 0.92), "canvas#3e5a6b@0.35")) for j in range(3)]; [m.box((u - 0.02, -0.25, 0), (u + 0.02, 0.25, 0.4), STEELY, "z- z+") for u in (-0.7, 0, 0.7)]
    m = crew.on(8.8, 5.6, G, 0.4); m.lathe([(0.0, 0.02), (0.14, 0.04), (0.14, 0.18), (0.0, 0.22)], (0, 0, 0), "steel#b59a4f@0.3", 9); [m.box((0.14, -0.07, 0.1), (0.75, 0.07, 0.115), OLD) if k == 0 else P.Turned(m, (0, 0, 0), k * TAU / 5).box((0.14, -0.07, 0.1), (0.75, 0.07, 0.115), OLD) for k in range(5)]
    m = crew.thing("lectern", 6.9, 6.5, G, 1.15, 0.55, 0.5, 0, 0.3); m.box((-0.55, -0.26, 0), (0.5, 0.26, 0.48), OAKY, "z-"); m.face([(0.51, -0.26, 0.02), (0.51, 0.26, 0.02), (0.51, 0.26, 0.48), (0.51, -0.26, 0.48)], P.DARK, (1, 0, 0)); loose(crew, 11.0, 1.4, G, 0, 0.1, 3); litter(g, 26, 6.3, 1.0, 11.2, 7.0, G); spray(g, 11.44, 3.3, G + 1.7, (-1, 0), "OK TO DROP", 0.2)
    # The kitchen: units off the wall, tiles with holes, two fridges with tape round them, the sink still dripping into a bucket.
    P.tiles(g, (E - 0.36, S + 0.36), (E - 0.36, -0.2), G, 1.5, [(2.4, 4.0)], "tileFloor#cfd8d0@0.4"); P.tiles(g, (6.1, S + 0.36), (E - 0.36, S + 0.36), G, 1.5, (), "tileFloor#cfd8d0@0.4"); [ghost(g, x, S + 0.375, x + 0.9, S + 0.375, G + 0.1, G + 0.85, (0, 1), "plaster#a99c80@0.6") for x in (7.0, 9.6)]
    m = crew.thing("sinkunit", 8.7, S + 0.68, G, 1.5, 0.6, 0.9, 0, 0); m.box((-0.75, -0.3, 0), (0.75, 0.28, 0.86), "paint#dcd8c8@0.45", "z-"); m.box((-0.77, -0.3, 0.86), (0.77, 0.32, 0.9), P.INOX2); m.box((-0.35, -0.2, 0.9), (0.2, 0.2, 0.905), P.DARK); m.beam((-0.08, -0.26, 0.9), (-0.08, -0.26, 1.15), 0.03, 0.03, P.INOX); m.beam((-0.08, -0.27, 1.14), (-0.08, -0.05, 1.14), 0.03, 0.03, P.INOX); [m.upright([(-0.7 + 0.5 * i, 0.08), (-0.25 + 0.5 * i, 0.08), (-0.25 + 0.5 * i, 0.8), (-0.7 + 0.5 * i, 0.8)], 0.282, "paint#e6e2d2@0.4" if i != 1 else P.DARK, 1) for i in range(3)]
    for i, x in enumerate((6.6, 7.4)): m = crew.thing("fridge", x, S + 0.72, G, 0.7, 0.68, 1.75, 0, 0.03 * i, build="metalSheet"); m.box((-0.35, -0.34, 0), (0.35, 0.34, 1.75), "paint#e2e0d6@0.35", "z-"); m.box((-0.355, -0.345, 1.1), (0.355, 0.345, 1.17), "paint#b89a4a@0.2", "z- z+"); m.box((0.24, 0.34, 0.5), (0.28, 0.38, 1.0), P.INOX2)
    table(crew, 9.4, -3.6, G, 1.5, 0.9, 0, 0.1, "planks#a5835c@0.35", OLD, style="legs"); m = crew.on(9.4, -3.6, G, 0.1); carton(m, -0.35, 0, 0.75, 0.5, 0.4, 0.3, 0.1, 0, True); [m.lathe([(0.04, 0), (0.045, 0.1), (0.0, 0.01)], (0.2 + 0.11 * i, 0.1 * (i % 2), 0.75), (WHITE, TONES[0], TONES[2])[i % 3], 8) for i in range(4)]; P.chair(crew.on(8.3, -3.0, G, 2.2), 0, 0, 0, 0, OLD); [P.bucket(b.on(x, y, G), x, y, G, False) for x, y in ((8.2, -6.7),)]; loose(crew, 6.6, -1.2, G, 1, 0.1, 2, True); litter(g, 14, 6.4, -6.4, 11.0, 0, G)
    m = b.on(8, -4, G); m.face([(8.6, -7.0, G + 0.004), (10.2, -7.1, G + 0.004), (10.6, -5.8, G + 0.004), (9.4, -5.2, G + 0.004), (8.3, -6.0, G + 0.004)], "woodFloor#6d5539@0.6", (0, 0, 1))


TAU = 2 * PI


def upstairs(g):
    b, crew, U, A, W, E, N, S = (g[k] for k in ("b", "CREW", "U", "A", "W", "E", "N", "S")); r = crew.rnd; t = A - 0.2
    # Landing: brochures along the wall to be thrown, a carpet runner, a trail to the chute.
    rug(g, 1.6, -4.4, 3.4, 6.9, U, "carpet#5b2a2f@0.5", 0.008); wall_of_boxes(crew, 1.32, -0.6, U, 1, -HP, 4, 3, 1); loose(crew, 3.7, 6.6, U, 2, 0.2, 2, True); litter(g, 60, 1.3, -4.3, 4.2, 6.9, U, thick=(3.4, 4.0, 1.4)); spray(g, 5.885, -3.3, U + 1.4, (-1, 0), "TO THE CHUTE", 0.2)
    hearth(g, 3.95, U, 1, 1.15, True); paper(g, (6.06, 1.0), (6.06, 3.4), U + 0.2, U + 2.8, (1, 0), 1); paper(g, (11.4, -0.21), (10.4, -0.21), U + 0.2, U + 2.8, (0, 1), 2); paper(g, (9.4, -0.21), (6.1, -0.21), U + 0.2, U + 2.8, (0, 1), 3); paper(g, (0.91, 0.2), (0.91, 4.6), U + 0.2, U + 2.8, (-1, 0), 6, "paint#b7bfc4@0.3", "paint#a2adb4@0.3"); paper(g, (W + 0.36, 0.1), (W + 0.36, 1.2), U + 0.2, U + 2.8, (1, 0), 7, "paint#b7bfc4@0.3", "paint#a2adb4@0.3"); paper(g, (1.09, 1.6), (1.09, 5.4), U + 0.2, U + 2.8, (1, 0), 8, "paint#c9b58f@0.3", "paint#b59f76@0.3")
    for x0, y0, x1, y1, z0, z1, f in ((W + 0.36, 3.2, W + 0.36, 4.0, 1.2, 1.8, (1, 0)), (0.91, 6.4, 0.91, 7.0, 1.2, 1.9, (-1, 0)), (0.91, -2.6, 0.91, -1.4, 1.0, 2.0, (-1, 0)), (6.06, -7.0, 6.06, -5.4, 1.0, 2.1, (1, 0)), (6.06, -2.6, 6.06, -1.7, 1.2, 1.9, (1, 0)), (1.09, -3.4, 1.09, -2.2, 1.1, 1.9, (1, 0)), (5.88, -7.0, 5.88, -6.2, 1.2, 1.9, (-1, 0))): ghost(g, x0, y0, x1, y1, U + z0, U + z1, f, "concrete#d9cfb4@0.25")
    m = b.on(0.5, 5.6, U); m.box((0.86, 5.0, U + 1.72), (0.905, 6.3, U + 1.8), OLD); [m.box((0.8, 5.1 + 0.26 * i, U + 1.7), (0.87, 5.13 + 0.26 * i, U + 1.73), "steel#b59a4f@0.3") for i in range(5)]; m.box((0.72, 5.32, U + 0.95), (0.84, 5.6, U + 1.72), "canvas#4a5560@0.4")
    m = b.on(8, -6, U); [m.text(w, (6.075, -6.9 + 0.0 * i, U + 1.86 - 0.22 * i), 0.13, "paint#5b1f26@0.2", 0.002, right=(0, 1, 0), centre=False, fit=1.4) for i, w in enumerate(("KEEP      2", "PULP   ALL", "ASK  FIRST"))]
    # Front office: one desk nobody wants, a calendar, a dead plant. File room: cabinets with their drawers out.
    desk(crew, -1.4, 5.4, U, 1, HP, stuff=5); P.chair(crew.on(-0.6, 5.2, U, -1.9), 0, 0, 0, 0, OLD, "canvas#3e5a6b@0.4"); cabinet(crew, -1.9, 1.6, U, 1, -HP, 2, ((1, 1), (0, 3))); m = crew.on(0.4, 6.7, U); m.lathe([(0.12, 0), (0.17, 0.3), (0.14, 0.3), (0.0, 0.26)], (0, 0, 0), "clayTile#a5573a@0.4", 9); [m.beam((0, 0, 0.26), (0.25 * math.cos(k * 2.1), 0.25 * math.sin(k * 2.1), 0.75 - 0.08 * k), 0.012, 0.012, "planks#7d6a45@0.5") for k in range(5)]; loose(crew, 0.5, 0.6, U, 0, 0, 3); litter(g, 18, W + 0.6, 0.3, 0.8, 7, U); ghost(g, 0.91, 5.0, 0.91, 6.2, U + 1.1, U + 1.9, (-1, 0))
    for i, y in enumerate((-1.2, -2.3, -5.7, -6.9)): cabinet(crew, -1.9, y, U, 1, -HP, 2, ((i % 2, 2), (1, i % 4)) if i != 2 else ())
    wall_of_boxes(crew, 0.68, -4.95, U, 1, HP, 3, 4, 3); m = b.on(-0.5, -3.5, U); [m.box((x, y, U), (x + 0.3, y + 0.22, U + 0.02 + 0.02 * i), PAPER, "z-") for i, (x, y) in enumerate(((-0.9, -4.1), (-0.3, -4.4), (-0.7, -3.2), (0.1, -3.0)))]
    # Bathroom: the tub is full to the rim.
    P.tiles(g, (1.1, S + 0.36), (5.88, S + 0.36), U, 1.3, (), "tileFloor#e2e0d4@0.4"); rug(g, 1.1, S + 0.4, 5.88, -4.7, U, "tileFloor#8fa39b@0.45", 0.008)
    m = crew.thing("tub", 4.9, -6.1, U, 0.8, 1.75, 0.6, 1, 0, build="metalSheet"); rim = [(0.4 * math.cos(q * PI / 6) * 1.0, 0.86 * math.sin(q * PI / 6)) for q in range(12)]
    for i in range(12): p, q = rim[i], rim[(i + 1) % 12]; m.quad((p[0] * 0.72, p[1] * 0.8, 0.12), (q[0] * 0.72, q[1] * 0.8, 0.12), (*q, 0.58), (*p, 0.58), "paint#ece9df@0.2", (p[0], p[1], 0)); m.quad((*p, 0.58), (*q, 0.58), (q[0] * 0.88, q[1] * 0.93, 0.6), (p[0] * 0.88, p[1] * 0.93, 0.6), "paint#ece9df@0.2", (0, 0, 1))
    m.face([(p[0] * 0.88, p[1] * 0.93, 0.56) for p in rim], "paint#d9d1bd@0.2", (0, 0, 1)); leaflets(m, r, [(r.uniform(-0.27, 0.27), r.uniform(-0.62, 0.62)) for _ in range(70)], lambda x, y: 0.57 + 0.12 * max(0, 1 - (x * x * 6 + y * y * 1.6)), 0.2); [m.tube((a_ * 0.25, c * 0.6, 0), (a_ * 0.25, c * 0.6, 0.16), 0.04, "steel#b59a4f@0.3", 6) for a_ in (-1, 1) for c in (-1, 1)]
    m = crew.thing("basin", 2.0, S + 0.6, U, 0.55, 0.45, 0.85, 1, 0); m.box((-0.27, -0.22, 0.68), (0.27, 0.22, 0.85), "paint#ece9df@0.2"); m.box((-0.09, -0.15, 0), (0.09, 0.1, 0.68), "paint#ece9df@0.2", "z- z+"); litter(g, 30, 3.2, -7.4, 5.6, -4.9, U, thick=(4.3, -5.6, 0.7)); ghost(g, 1.6, S + 0.375, 2.4, S + 0.375, U + 1.3, U + 2.0, (0, 1))
    # The director's room: panelling half off, the window out, and the mouth of the chute.
    m = b.on(8.6, 5, U); cx = W + 11.2; m.box((cx - 0.6, N - 0.36, U + 0.78), (cx + 0.6, N - 0.3, U + 0.82), "lumber#9c7a52@0.4"); [m.box((6.2 + 0.0, y0, U + 0.05), (6.24, y0 + 0.5, U + 1.3), "planks#6d4a2f@0.2") for y0 in (2.4, 3.0, 4.2, 5.4)]; [m.box((6.055, y, U), (6.09, y + 0.05, U + 1.35), "lumber#b89a6a@0.4") for y in (2.2, 3.7, 4.8, 6.0)]
    draped(crew, 10.4, 1.5, U, 1, 1.7, 0.9, 0.78, 0.1); wall_of_boxes(crew, 11.1, 4.4, U, 1, HP, 4, 3, 0); loose(crew, 9.6, 6.6, U, 1, 0.15, 3, True); loose(crew, 7.5, 6.6, U, 2, -0.1, 2); litter(g, 110, 6.4, 0.2, 11.2, 7.0, U, thick=(8.6, 5.8, 1.1)); P.framed(crew, 7.4, -0.21, U + 1.2, (0, 1), 1.0, 0.75, 9)
    m = crew.on(7.0, 1.2, U, 0.4); m.box((-0.5, -0.02, 0), (0.5, 0.02, 0.75), "paint#ece6d6@0.1"); m.text("THANK YOU", (0, -0.022, 0.45), 0.13, "paint#5b1f26@0.1", 0.002, fit=0.9)
    # Sorting room: a long table with six heaps and a list of what goes where.
    table(crew, 8.8, -4.4, U, 3.4, 0.95, 1, 0, "planks#a5835c@0.3", OLD, style="trestle"); m = crew.on(8.8, -4.4, U)
    for i, w in enumerate(("KEEP", "KEEP", "PULP", "PULP", "PULP", "ASK")): u = -1.4 + 0.56 * i; [bundle(m, u + 0.03 * (j % 2), 0.05, 0.75 + 0.11 * j, i, turn=0.1 * j) for j in range((1, 1, 4, 3, 4, 2)[i])]; m.face([(u - 0.1, -0.477, 0.62), (u + 0.1, -0.477, 0.62), (u + 0.1, -0.477, 0.74), (u - 0.1, -0.477, 0.74)], PAPER, (0, -1, 0)); m.text(w, (u, -0.479, 0.655), 0.06, INK, 0.001, fit=0.18)
    [P.stool(b.on(x, y, U), x, y, U) for x, y in ((7.8, -5.4), (9.6, -5.5))]; skid(crew, 10.7, -7.0, U, 1, 0, 4, 2); wall_of_boxes(crew, 7.0, S + 0.62, U, 1, 0, 3, 4, 1); litter(g, 44, 6.4, -7.4, 11.2, -0.6, U); cabinet(crew, 11.05, -1.6, U, 1, HP, 2, ((0, 0),)); b.cork(9.2, -0.39, U, (0, -1), 1.6, 1.0, 5)


def attic(g):
    b, crew, A, rz, S, N, XR = (g[k] for k in ("b", "CREW", "A", "rz", "S", "N", "XR")); r = crew.rnd
    # Rafters, a tie every second pair, and sixty years of what nobody dared to throw away.
    for i, y in enumerate([S + 0.6 + 1.15 * k for k in range(14)]):
        for q in (-1, 1):
            a, c = (XR + q * 6.6, y, rz(XR + 6.6) - 0.24), (XR, y, 9.8); P.Held(min((p for p in g["kit"].panels if p.name.startswith("rw" if q < 0 else "re")), key=lambda p: math.dist(p.center, (XR + q * 3.4, y, 8.5))), True).beam(a, c, 0.06, 0.14, "lumber#8f6f47@0.4", caps=False)
    for i, (x, y, n, k) in enumerate(((1.6, 6.4, 4, 2), (1.6, -6.7, 5, 2), (8.4, 6.5, 4, 2), (8.6, -6.6, 5, 3), (8.6, 0.8, 4, 2))): wall_of_boxes(crew, x, y, A, 2, (PI if y > 0 else 0) if abs(y) > 2 else HP, n, k, i)
    m = crew.thing("trunk", 2.4, 1.2, A, 1.0, 0.55, 0.55, 2, 0.3); m.box((-0.5, -0.27, 0), (0.5, 0.27, 0.42), "planks#4b5a3f@0.45", "z-"); m.box((-0.5, -0.27, 0.42), (0.5, 0.27, 0.55), "planks#43513a@0.45"); [m.box((u - 0.03, -0.28, 0), (u + 0.03, 0.28, 0.56), "steel#7d6a42@0.5", "z-") for u in (-0.35, 0.35)]
    m = crew.on(3.0, 3.6, A, 0.5); m.lathe([(0.16, 0), (0.05, 0.06), (0.03, 0.9), (0.14, 1.0), (0.19, 1.3), (0.14, 1.5), (0.06, 1.58), (0.0, 1.6)], (0, 0, 0), "canvas#c9b891@0.35", 11); m.lathe([(0.2, 1.28), (0.22, 1.5), (0.0, 1.52)], (0, 0, 0), "canvas#5b1f26@0.3", 9)
    draped(crew, 6.6, -5.0, A, 2, 1.5, 0.7, 0.9, 0.2); P.chair(crew.on(3.6, 6.4, A, 2.6), 0, 0, 0, 0, OLD); m = crew.on(6.9, 4.4, A, 0.3); [m.box((-0.5 + 0.02 * i, -0.03 + 0.07 * i, 0), (0.45 + 0.02 * i, -0.01 + 0.07 * i, 0.75 - 0.06 * i), OLD, "z-") for i in range(4)]; litter(g, 34, 1.5, -6.5, 7.8, 6.8, A)
    m = b.on(4.0, -3.2, A); m.text("CLASS OF 1951 SLEPT HERE", (3.4, -4.6, A + 0.006), 0.13, "paint#5b1f26@0.4", 0.001, right=(1, 0, 0), up=(0, 1, 0), fit=2.4)


# ---- The annex.
def annex_front(g):
    b, crew, Q, R = (g[k] for k in ("b", "CREW", "Q", "R")); r = crew.rnd; X0, X1 = -63.0, -51.35
    m = crew.thing("reception", -60.2, -7.0, Q, 3.2, 0.75, 1.08, 0, HP); m.box((-1.6, -0.37, 0), (1.6, 0.37, 1.03), "paint#58807c@0.3", "z-"); m.box((-1.64, -0.41, 1.03), (1.64, 0.41, 1.08), "planks#b98d5e@0.2"); [bundle(m, -1.2 + 0.3 * i, 0.1, 1.08, i) for i in range(5)]; carton(m, 1.1, 0, 1.08, 0.44, 0.36, 0.28, 0.2, 1, True)
    for i, (x, y, t) in enumerate(((-52.0, -6.0, HP), (-52.0, -8.2, HP))): m = crew.thing("bench", x, y, Q, 1.6, 0.6, 0.78, 0, t); m.box((-0.8, -0.28, 0.36), (0.8, 0.28, 0.44), "canvas#c98a2a@0.4"); m.box((-0.8, -0.3, 0.44), (0.8, -0.22, 0.78), "canvas#c98a2a@0.4"); [m.box((u - 0.03, -0.25, 0), (u + 0.03, 0.25, 0.36), STEELY, "z- z+") for u in (-0.7, 0.7)]
    m = b.on(-55, -7, Q); b.poster(-54.4, -9.9, Q, (0, 1), ["MOVED"], ["WELCOME CENTRE", "DOWN THE HILL", "FOLLOW THE CATS"], 0.8, 1.0, "paint#ece6d6@0.1", "paint#58807c@0.1"); rug(g, -57.0, -7.6, -54.0, -5.2, Q, "carpet#3a3d3f@0.4", 0.01); wall_of_boxes(crew, -53.2, -9.55, Q, 0, 0, 1, 4, 1); litter(g, 40, -59.6, -9.6, -52.4, -5.3, Q); P.exit_sign(crew, -55.5, -5.32, Q + 2.65, (0, -1)); b.clock(-61.8, -9.9, Q, (0, 1), 2.3)
    # Corridor: the ceiling half open, boxes with room numbers, one wall already cut.
    top = b.above(-57, -15, Q); z = R - 0.3
    for i, y in enumerate((-12.0, -13.8, -17.0, -19.2)): m = b.above(-57, y, Q); m.face([(-57.6, y, z - 0.005), (-56.4, y, z - 0.005), (-56.4, y + 0.6 + 0.6 * (i % 2), z - 0.005), (-57.6, y + 0.6 + 0.6 * (i % 2), z - 0.005)], P.DARK, (0, 0, -1)); wire(m, -57.1 + 0.2 * (i % 2), y + 0.3, z - 0.8, z, i)
    loose(crew, -57.6, -14.3, Q, 0, 0, 3); loose(crew, -56.3, -17.6, Q, 1, 0, 2, True); litter(g, 60, -57.7, -20.8, -56.2, -10.3, Q); spray(g, -56.08, -16.6, Q + 1.5, (-1, 0), "CUT HERE", 0.22); m = b.on(-56.4, -15.4, Q); [m.box((-56.095, -15.0 + 0.3 * i, Q + 1.2), (-56.088, -14.84 + 0.3 * i, Q + 1.23), "paint#b3271f@0.1") for i in range(6)]
    for x, y, f, w in ((-57.8, -13.6, (1, 0), "2 COUNSELLORS"), (-57.8, -20.2, (1, 0), "4 TRANSFERS"), (-56.08, -13.8, (-1, 0), "1 DATA"), (-56.08, -20.3, (-1, 0), "3 VISITS")): P.plate(crew, x, y, Q + 1.55, f, w.split(" "), 0.42, 0.24, "paint#3a3f42@0.1")
    # Four offices: desks on end, a room of screens, a room of dead tour umbrellas, a bare one.
    desk(crew, -61.0, -13.6, Q, 0, 0.1, stuff=7); m = crew.thing("deskend", -62.4, -11.4, Q, 0.8, 0.8, 1.5, 0, 0); m.box((-0.38, -0.3, 0), (0.38, -0.26, 1.5), OAKY, "z-"); m.box((-0.33, -0.26, 0.9), (0.33, 0.4, 1.35), GREY); [m.box((q * 0.33 - 0.03, 0.3, 0.05), (q * 0.33 + 0.03, 0.36, 0.9), GREY, "z-") for q in (-1, 1)]; cabinet(crew, -58.4, -14.6, Q, 0, HP, 2, ((1, 2),)); ghost(g, -60.4, -15.5, -58.8, -15.5, Q + 1.0, Q + 2.0, (0, 1)); litter(g, 22, -62.8, -15.4, -58.1, -10.2, Q)
    for i, (x, y) in enumerate(((-52.2, -11.2), (-52.2, -12.4), (-52.2, -13.6))): m = crew.thing("screens", x, y, Q, 1.0, 0.7, 0.75, 0, HP); m.box((-0.5, -0.35, 0.7), (0.5, 0.35, 0.75), GREY); [m.box((q * 0.46 - 0.02, -0.3, 0), (q * 0.46 + 0.02, 0.3, 0.7), GREY, "z- z+") for q in (-1, 1)]; [lab.monitor(lab.Frame(0, 0, 0), m, u, 0.12 * j - 0.1, 0.75, 0.2 * j) for j, u in enumerate((-0.2, 0.25))]
    wall_of_boxes(crew, -54.4, -15.25, Q, 0, 0, 4, 2, 2); litter(g, 14, -55.6, -15.2, -51.6, -10.4, Q); m = b.on(-54, -12, Q); [m.beam((-55.2 + 0.5 * i, -10.6, Q + 0.02), (-54.4 + 0.45 * i, -13.0 + 0.4 * i, Q + 0.02), 0.02, 0.02, (P.DARK, "paint#3e5a8b@0.2", "paint#b3402c@0.2")[i % 3]) for i in range(5)]
    m = crew.thing("umbrellas", -62.5, -18.6, Q, 0.6, 0.6, 0.75, 0, 0, build="railing"); m.lathe([(0.24, 0), (0.28, 0.6), (0.26, 0.6), (0.2, 0.04)], (0, 0, 0), P.INOX2, 10); [m.beam((0.1 * math.cos(k), 0.1 * math.sin(k), 0.1), (0.3 * math.cos(k), 0.3 * math.sin(k), 1.0), 0.05, 0.05, TONES[k % 6]) for k in range(8)]; draped(crew, -60.6, -19.6, Q, 0, 1.6, 0.8, 0.75, 0.1); wall_of_boxes(crew, -58.35, -17.4, Q, 0, HP, 3, 3, 0); litter(g, 16, -62.8, -20.8, -58.2, -15.8, Q)
    m = b.on(-53, -18, Q); [m.box((-55.0 + 0.9 * i, -20.6 + 0.0 * i, Q), (-54.3 + 0.9 * i, -19.7, Q + 0.004), "carpet#7d8790@0.3", "z-") for i in range(3)]; loose(crew, -51.8, -20.4, Q, 2, 0.1, 2); P.chair(crew.on(-53.6, -17.2, Q, 0.8), 0, 0, 0, 0, OLD, "canvas#58807c@0.4")


def call_room(g):
    """Forty places where students telephoned with other students; half the screens lie flat, all the cables hang out."""
    b, crew, Q, R = (g[k] for k in ("b", "CREW", "Q", "R")); r = crew.rnd; FELT, FELT2 = "canvas#58706e@0.4", "canvas#6b827f@0.4"
    for i, (x, y) in enumerate(((-61.2, -23.6), (-61.2, -27.4), (-54.8, -23.4), (-54.8, -27.6))):
        n = (3, 3, 2, 3)[i]; long = n * 1.3; m = crew.thing("callrow", x + (0.6 if i > 1 else 0), y, Q, long, 1.3, 0.78, 0, 0); a = long / 2; m.box((-a, -0.65, 0.7), (a, 0.65, 0.74), "paint#c9c5b8@0.3"); [m.box((-a + 1.3 * j - 0.02, -0.6, 0), (-a + 1.3 * j + 0.02, 0.6, 0.7), GREY, "z- z+") for j in range(n + 1)]
        if i != 2: m.box((-a, -0.025, 0.74), (a, 0.025, 1.25), FELT, "z-")
        for j in range(n + 1):
            if (i + j) % 4 != 3: m.box((-a + 1.3 * j - 0.02, -0.6, 0.74), (-a + 1.3 * j + 0.02, 0.6, 1.2), FELT2, "z-")
        for j in range(n):
            for q in (-1, 1):
                u = -a + 1.3 * (j + 0.5); k = r.random()
                if k < 0.55: m.box((u - 0.1, q * 0.42 - 0.1, 0.74), (u + 0.1, q * 0.42 + 0.1, 0.8), P.DARK, "z-"); m.box((u - 0.11, q * 0.42 - 0.03, 0.8), (u + 0.11, q * 0.42 + 0.03, 0.835), "paint#3a3d3f@0.1"); m.beam((u + 0.1, q * 0.42, 0.77), (u + 0.3, q * 0.62, 0.745), 0.012, 0.012, P.DARK)
                elif k < 0.75: bundle(m, u, q * 0.35, 0.74, j + i)
                else: carton(m, u, q * 0.33, 0.74, 0.4, 0.32, 0.26, 0.1, j, True)
        for j in range(2): u = r.uniform(-a + 0.5, a - 0.5); q = r.choice((-1, 1)); P.chair(crew.on(x + u + (0.6 if i > 1 else 0), y + q * 1.05, Q, r.uniform(0, 6)), 0, 0, 0, 0, P.DARK, "canvas#4a5560@0.4")
    m = b.on(-52, -27, Q); [P.Turned(m, (-51.4 + 0.05 * i, -23.0, Q), 0).box((0, -0.7, 0), (0.035, 0.7, 1.25), (FELT, FELT2)[i % 2], "z-") for i in range(5)]
    for i, (x, y) in enumerate(((-59.4, -23.2), (-58.6, -27.6), (-54.2, -25.4), (-52.0, -28.6), (-61.4, -25.5))): m = b.above(x, y, Q); z = R - 0.3; m.face([(x - 0.6, y - 0.3, z - 0.005), (x + 0.6, y - 0.3, z - 0.005), (x + 0.6, y + 0.3, z - 0.005), (x - 0.6, y + 0.3, z - 0.005)], P.DARK, (0, 0, -1)); [wire(m, x + 0.2 * k - 0.2, y + 0.1 * k, z - 0.7 - 0.35 * k, z, i + k) for k in range(3)]
    m = b.on(-60, -21.3, Q); b.board((-60, -22, Q), (-59.4, -21.18), (-62.2, -21.18), Q + 1.0, Q + 2.1); m.text("CALLS TODAY", (-60.8, -21.2, Q + 1.85), 0.12, TONES[2], 0.002, right=(-1, 0, 0), fit=1.6); m.text("0", (-60.8, -21.2, Q + 1.2), 0.45, "paint#b3271f@0.1", 0.002, right=(-1, 0, 0), fit=0.6); m = b.on(-58, -23, Q); m.lathe([(0.06, 0.0), (0.12, 0.1), (0.13, 0.18), (0.0, 0.2)], (-56.0, -21.6, Q), "steel#b59a4f@0.3", 9); litter(g, 120, -62.7, -29.2, -51.2, -21.4, Q)
    m = b.on(-50, -26, Q); [P.Turned(m, (-50.4 + 0.5 * i, -28.9, Q), 0.1 * i).box((-0.2, -0.2, 0), (0.2, 0.2, 0.3), CARD_(i), "z-") for i in range(3)]
    # The copy room behind: two machines under plastic, a third with its flanks off, paper by the ream.
    for i, y in enumerate((-25.0, -27.0)):
        m = crew.thing("copier", -44.0, y, Q, 1.3, 0.75, 1.15, 0, HP, build="metalSheet"); m.box((-0.65, -0.37, 0.05), (0.65, 0.37, 1.0), "paint#c9c8bf@0.3", "z-"); m.box((-0.5, -0.35, 1.0), (0.5, 0.35, 1.13), "paint#5c6164@0.3", "z-"); [m.box((-0.45, 0.37, 0.12 + 0.2 * j), (0.4, 0.385, 0.28 + 0.2 * j), "paint#aeb0a8@0.3", "y-") for j in range(3)]; m.box((0.65, -0.25, 0.75), (0.9, 0.25, 0.78), "paint#aeb0a8@0.3")
        if i: m.grid([[(-0.72 + 0.24 * c, 0.43 * v + 0.02 * math.sin(c * 2.0), (1.16 if abs(v) < 0.9 else 0.62) + 0.03 * math.sin(c * 1.7 + v * 3)) for c in range(7)] for v in (-1.0, -0.88, 0, 0.88, 1.0)], FOIL, (0, 0, 1))
    m = crew.thing("reams", -47.6, -25.4, Q, 1.2, 0.8, 0.9, 0, 0.05, build="woodPost"); P.pallet(m, 0, 0, 0); [m.box((-0.55 + 0.37 * i, -0.38 + 0.39 * j, 0.14), (-0.2 + 0.37 * i, -0.02 + 0.39 * j, 0.14 + 0.055 * (13 - 3 * ((i * 2 + j) % 3))), ("paint#e9e4d4@0.1", "paint#c9d4dc@0.1")[(i + j) % 2], "z-") for i in range(3) for j in range(2)]
    cabinet(crew, -47.7, -28.9, Q, 0, 0, 3, ((1, 3), (2, 1))); litter(g, 24, -48.3, -29.0, -43.4, -24.2, Q); b.poster(-48.5, -27.6, Q, (1, 0), ["PAPER JAM"], ["LEVER B", "THEN A", "THEN PRAY"], 0.6, 0.8, "paint#ece6d6@0.1", "paint#3e6b7f@0.1")


def CARD_(i): return ("canvas#a5814f@0.25", "canvas#b08d5b@0.3", "canvas#967446@0.35")[i % 3]


def mail(g):
    """The mail room: eighty thousand brochures that were never sent."""
    b, crew, Q, R = (g[k] for k in ("b", "CREW", "Q", "R")); r = crew.rnd
    for i, (x, y, t, n) in enumerate(((-59.2, -30.8, 0, 8), (-57.9, -30.8, 0.03, 6), (-52.4, -36.9, 0, 9), (-51.0, -36.9, -0.04, 9), (-49.6, -36.9, 0.02, 7), (-50.4, -35.5, HP, 5), (-50.6, -30.4, 0, 7), (-49.3, -30.4, 0.04, 8), (-49.4, -31.6, -0.03, 6), (-45.0, -31.2, HP, 7), (-43.9, -31.3, HP + 0.05, 5), (-57.0, -37.4, 0.02, 6), (-55.7, -37.4, 0, 8))): skid(crew, x, y, Q, 0, t, n, i)
    # The folding machine and its belt, stopped in the middle of a run.
    m = crew.thing("folder", -58.6, -33.2, Q, 1.6, 0.9, 1.25, 0, 0, build="metalSheet"); m.box((-0.8, -0.45, 0.1), (0.8, 0.45, 0.95), "paint#6f8a86@0.4", "z-"); m.box((-0.5, -0.4, 0.95), (0.3, 0.4, 1.25), "paint#8fa5a1@0.4", "z-"); m.upright([(-0.4, 1.0), (0.1, 1.0), (0.1, 1.2), (-0.4, 1.2)], 0.401, P.DARK, 1); m.box((0.35, 0.4, 0.98), (0.5, 0.46, 1.12), "paint#b3271f@0.2")
    m = crew.thing("belt", -55.8, -33.2, Q, 4.0, 0.7, 0.95, 0, 0, build="metalSheet"); m.box((-2.0, -0.3, 0.82), (2.0, 0.3, 0.88), "paint#2b2d2e@0.3"); [m.box((-2.0, q * 0.33 - 0.03, 0.78), (2.0, q * 0.33 + 0.03, 0.94), "paint#6f8a86@0.4") for q in (-1, 1)]; [m.box((u - 0.03, -0.3, 0), (u + 0.03, 0.3, 0.78), GREY, "z- z+") for u in (-1.8, 0, 1.8)]
    for i in range(16): u = -1.9 + 0.235 * i; m.face([(u, -0.12, 0.885), (u + 0.21, -0.12, 0.885), (u + 0.21, 0.14, 0.892), (u, 0.14, 0.892)], TONES[0 if i % 4 else 1], (0, 0, 1))
    m = crew.thing("hopper", -53.3, -33.3, Q, 0.9, 0.9, 0.7, 0, 0.1, build="woodDoor"); m.box((-0.45, -0.45, 0), (0.45, 0.45, 0.62), CARD_(0), "z- z+"); m.face([(-0.45, -0.45, 0.6), (0.45, -0.45, 0.6), (0.45, 0.45, 0.6), (-0.45, 0.45, 0.6)], "paint#d9d1bd@0.2", (0, 0, 1)); leaflets(m, r, [(r.uniform(-0.38, 0.38), r.uniform(-0.38, 0.38)) for _ in range(40)], lambda x, y: 0.61 + 0.14 * (1 - x * x - y * y))
    # Pigeon holes with the names of states, and the heap in the middle, knee-deep.
    m = crew.thing("pigeon", -52.7, -29.95, Q, 2.6, 0.45, 1.9, 0, PI); m.box((-1.3, -0.22, 0), (1.3, -0.18, 1.9), "planks#a98a62@0.3"); [m.box((-1.3 + 0.52 * i - 0.012, -0.2, 0), (-1.3 + 0.52 * i + 0.012, 0.2, 1.9), "planks#a98a62@0.3", "z-") for i in range(6)]; [m.box((-1.3, -0.2, 0.1 + 0.36 * j - 0.012), (1.3, 0.2, 0.1 + 0.36 * j + 0.012), "planks#a98a62@0.3") for j in range(6)]
    for i in range(5):
        for j in range(5):
            if r.random() < 0.65: bundle(m, -1.04 + 0.52 * i, 0.02, 0.112 + 0.36 * j, i * 3 + j, 0.26, 0.22, r.choice((0.05, 0.11, 0.2)))
            m.face([(-1.14 + 0.52 * i, 0.202, 0.1 + 0.36 * j + 0.012), (-0.94 + 0.52 * i, 0.202, 0.1 + 0.36 * j + 0.012), (-0.94 + 0.52 * i, 0.202, 0.1 + 0.36 * j - 0.03), (-1.14 + 0.52 * i, 0.202, 0.1 + 0.36 * j - 0.03)], PAPER, (0, 1, 0))
    m = b.on(-54, -35.4, Q); m.lathe([(2.1, 0.0), (1.4, 0.2), (0.6, 0.48), (0.0, 0.6)], (-54.0, -35.3, Q), "paint#d3cab4@0.25", 11)
    for _ in range(1700): q = 2.6 * r.random() ** 0.62; t = r.uniform(0, 6.28); x, y = -54.0 + q * math.cos(t), -35.3 + q * math.sin(t); (-60.6 < x < -45.8 and -38.0 < y < -30) and leaflets(b.on(x, y, Q), r, [(x, y)], lambda *_, q=q: Q + max(0, 0.62 * (1 - q / 2.1)))
    litter(g, 520, -60.5, -38.0, -46.2, -29.9, Q); m = crew.on(-54.7, -34.6, Q, 0.4, 0.3); m.beam((0, 0, 0), (0.25, 0.1, 1.15), 0.035, 0.035, "lumber#a88658@0.3"); m.face([(-0.22, -0.05, 0.0), (0.18, -0.05, 0.0), (0.22, 0.02, 0.35), (-0.18, 0.02, 0.35)], P.INOX2, (0, -1, 0.3)); m.face([(-0.22, -0.045, 0.0), (0.18, -0.045, 0.0), (0.22, 0.025, 0.35), (-0.18, 0.025, 0.35)], P.INOX2, (0, 1, -0.3))
    b.poster(-59.6, -38.09, Q, (0, 1), ["POSTAGE"], ["ONE CAT PER", "ENVELOPE"], 0.6, 0.8, "paint#f0e4c0@0.1", "paint#5b1f26@0.1"); P.exit_sign(crew, -45.62, -36.5, Q + 2.7, (-1, 0)); P.extinguisher(crew, -60.68, -34.8, Q, (1, 0)); loose(crew, -47.4, -32.6, Q, 1, 0.2, 2, True); table(crew, -47.0, -37.6, Q, 1.4, 0.8, 0, 0, "planks#a5835c@0.35", OLD, style="legs"); m = crew.on(-47.0, -37.6, Q); m.box((-0.2, -0.2, 0.75), (0.2, 0.15, 0.8), P.INOX2); m.box((-0.05, -0.18, 0.8), (0.05, 0.12, 0.98), "paint#3a3f42@0.2"); [bundle(m, 0.45, 0, 0.75 + 0.11 * j, j) for j in range(2)]


def lights(g):
    b, crew, G, U, A, Q, R = (g[k] for k in ("b", "CREW", "G", "U", "A", "Q", "R")); BULB = "#ffdca6"
    def bulb(x, y, z, drop, circuit, power=620, radius=8): m = b.above(x, y, z - 1.4); m.beam((x, y, z - drop), (x, y, z), 0.012, 0.012, P.DARK, up=(1, 0, 0), caps=False); m.lathe([(0.0, -0.1), (0.045, -0.04), (0.02, 0.02), (0.03, 0.06), (0.0, 0.07)], (x, y, z - drop), "paint#fff0cf@0!0.95", 7); crew.lamp(x, y, z - drop - 0.18, BULB, power, radius, circuit)
    for x, y in ((0.4, 4.2), (3.0, 1.4), (0.8, -3.4), (3.2, -6.4), (8.8, 4.4), (8.8, -3.8)): bulb(x, y, U - 0.25, 0.5, "house")
    for x, y in ((2.6, 2.0), (2.6, -3.6), (-0.7, 3.8), (-0.7, -3.6), (8.8, 4.6), (8.8, -3.9), (3.4, -6.2)): bulb(x, y, A - 0.2, 0.4, "house up", 540, 7)
    for y in (-4.4, 0.6, 5.2):  # the attic lamps hang on a nail in the rafters
        p = min((p for p in g["kit"].panels if p.name.startswith("rw")), key=lambda p: math.dist(p.center, (3.9, y, 9.6))); m = P.Held(p, True); m.beam((4.0, y, 9.2), (4.0, y, 9.6), 0.012, 0.012, P.DARK, up=(1, 0, 0), caps=False); m.lathe([(0.0, -0.1), (0.045, -0.04), (0.02, 0.02), (0.0, 0.05)], (4.0, y, 9.2), "paint#fff0cf@0!0.95", 7); crew.lamp(4.0, y, 9.0, BULB, 420, 6.5, "house up")
    for x, y in ((-9.4, 3.4), (-5.4, 3.4), (-9.0, -3.8), (-5.2, -3.8)):
        z = g["lean"](x) - 0.25; p = min((p for p in g["kit"].panels if p.name.startswith("rl.")), key=lambda p: math.dist(p.center[:2], (x, y))); m = P.Held(p, True); m.beam((x, y, 3.62), (x, y, z), 0.015, 0.015, P.DARK, up=(1, 0, 0), caps=False); m.lathe([(0.24, 0.0), (0.2, 0.08), (0.05, 0.2), (0.0, 0.24)], (x, y, 3.4), "paint#38493f@0.3", 11); m.lathe([(0.0, -0.04), (0.06, 0.0), (0.05, 0.08)], (x, y, 3.4), "paint#fff0cf@0!0.95", 7); crew.lamp(x, y, 3.15, "#ffe2b8", 560, 8, "wing")
    for i, (x, y) in enumerate(((-59.8, -7.4), (-55.2, -7.4), (-57.0, -11.6), (-57.0, -16.2), (-60.4, -12.8), (-60.4, -18.4), (-53.6, -13.0), (-53.6, -18.0))): b.lamp(x, y, R - 0.3, 0.6, 1.2, "annex front", 900, 8, "#f1f2e6")
    for x, y in ((-60.2, -25.4), (-55.2, -25.4), (-50.6, -26.8), (-46.0, -26.8)): b.lamp(x, y, R - 0.3, 0.6, 1.2, "call room", 950, 9, "#f1f2e6")
    for x, y in ((-58.0, -32.0), (-53.2, -34.6), (-49.0, -34.6), (-58.2, -36.2), (-45.4, -32.0)): P.tube_light(crew, x, y, R - 0.3, 1.5, 0, "mail room", 1100, 9)


# ---- The army.
def scribes(g):
    """The king needs names. His scribes sit where the counsellors sat, and the generals move lead soldiers over the campus of card."""
    kit, b, crew, G, U, Q, W, N, A = (g[k] for k in ("kit", "b", "CREW", "G", "U", "Q", "W", "N", "A")); r = crew.rnd; cx, cy, H = -7.4, 3.3, G + 0.82
    camp = next(p for p in kit.panels if p.name.startswith("campus")).name; M = json.loads((Path(__file__).parent / "mini.json").read_text()); low = min(map(min, M["relief"]["rows"]))
    # War table: blocks of soldiers east of the fold, arrows of red wool, candles on the rim, knives stuck in the wood.
    p = kit.panel("wartable", "rail", "railing", (cx + 1.3, cy, H + 0.3), 0, 0, (2.2, 0.4, 2.6), 0, set="occupied", supports=camp); m = p.mesh((cx, cy, G + 0.82), True); up = lambda q: (q - low) / 200 * 1.35
    tops = [(q["r"][0][0] - 2.5, q["r"][0][1] - 1.5, up(q["g"]) + q["h"] / 200 * 1.35) for q in M["buildings"] if q["c"] and q["r"][0][0] > 2.75]
    for i, (u, v, z) in enumerate(tops[::2][:11]): tone = ("paint#6f1a24@0.2", "paint#2b2d2e@0.2")[i % 4 == 3]; m.lathe([(0.03, 0), (0.012, 0.02), (0.02, 0.09), (0.0, 0.12)], (u, v, z), "steel#7d8284@0.4", 6); m.beam((u + 0.03, v, z), (u + 0.03, v, z + 0.26), 0.007, 0.007, P.OLDWOOD, caps=False); [m.face([(u + 0.03, v, z + 0.26), (u + 0.15, v, z + 0.23), (u + 0.13, v, z + 0.2), (u + 0.15, v, z + 0.17), (u + 0.03, v, z + 0.16)], tone, (0, o, 0)) for o in (-1, 1)]
    for a, c in zip([(1.0, -1.3), (1.4, -0.7), (1.2, 0.1)], [(1.4, -0.7), (1.2, 0.1), (0.7, 0.8)]): m.beam((*a, 0.36), (*c, 0.38), 0.02, 0.01, "paint#b3271f@0.3")
    P.candles(m, 2.42, -1.45, 0.0, 4, 1, 0.07); P.candles(m, 2.42, 1.42, 0.0, 3, 5, 0.07); crew.lamp(cx + 2.0, cy - 1.3, H + 0.6, "#ffb45e", 420, 6, "occupied"); crew.lamp(cx + 2.0, cy + 1.3, H + 0.6, "#ffb45e", 360, 5, "occupied")
    P.cloth(kit, "ban.model", (-6.9, -0.17, G + 2.9), 1.5, 2.1, 0, "w1.1", 0, True, 3)
    # Recruiting: a table across the lobby with the list, a chest of coins, the measure for tall and short, a rope that makes a queue.
    m = table(crew, 0.2, 2.9, G, 2.2, 0.8, 0, 0.0, "planks#5f4631@0.4", OLD, style="trestle", set_="occupied"); m.box((-0.5, -0.2, 0.75), (0.0, 0.2, 0.79), PAPER); m.face([(-0.5, -0.2, 0.793), (0.0, -0.2, 0.793), (0.0, 0.2, 0.793), (-0.5, 0.2, 0.793)], "paint#ece0c4@0.1", (0, 0, 1)); [m.box((-0.45, -0.16 + 0.045 * i, 0.794), (-0.45 + r.uniform(0.2, 0.4), -0.15 + 0.045 * i, 0.796), INK) for i in range(7)]; P.candles(m, 0.75, 0.15, 0.75, 3, 2, 0.07); m.box((0.25, -0.2, 0.75), (0.6, 0.08, 0.95), "planks#4b3425@0.4", "z-"); m.lathe([(0.0, 0.03), (0.025, 0.0)], (0.42, -0.06, 0.95), "steel#c9a23a@0.1", 6); m.lathe([(0.03, 0), (0.035, 0.06), (0.0, 0.05)], (-0.8, 0.1, 0.75), P.DARK, 7); crew.lamp(0.9, 2.9, G + 1.3, "#ffb45e", 480, 7, "occupied")
    m = crew.thing("scribe", 0.2, 2.0, G, 0.8, 0.6, 1.25, 0, 0, build="woodDoor"); m.box((-0.35, -0.28, 0.42), (0.35, 0.25, 0.48), "planks#5f4631@0.4"); m.box((-0.35, -0.3, 0.48), (0.35, -0.25, 1.25), "canvas#6f1a24@0.3"); [m.box((a * 0.32 - 0.03, c * 0.24 - 0.03, 0), (a * 0.32 + 0.03, c * 0.24 + 0.03, 0.42), "planks#5f4631@0.4", "z- z+") for a in (-1, 1) for c in (-1, 1)]
    m = crew.thing("measure", 3.95, 6.9, G, 0.3, 0.2, 2.2, 0, 0, build="woodPost"); m.box((-0.06, -0.05, 0), (0.06, 0.05, 2.2), "lumber#b8925c@0.3", "z-"); [m.box((-0.061, -0.056, 0.2 + 0.1 * i), (0.061 if i % 5 == 0 else 0.0, -0.05, 0.212 + 0.1 * i), P.DARK) for i in range(20)]; m.box((-0.1, -0.35, 1.52), (0.1, 0.05, 1.56), "planks#5f4631@0.4"); m.text("PIKES", (0.0, -0.36, 1.6), 0.08, "paint#6f1a24@0.2", 0.002, fit=0.3)
    q = kit.panel("poster.king", "rail", "railing", (W + 0.38, 4.2, G + 1.8), -HP, 0, (0.95, 1.3, 0.05), 0, set="occupied", supports=next(p.name for p in kit.panels if p.name.startswith("mw.0.") and abs(p.center[1] - 5.0) < 2.2 and p.kind == "wall")); m = P.Held(q, True); m.face([(W + 0.37, 3.72, G + 1.15), (W + 0.37, 4.68, G + 1.15), (W + 0.37, 4.68, G + 2.45), (W + 0.37, 3.72, G + 2.45)], "paint#e6d9b8@0.3", (1, 0, 0)); [m.text(w, (W + 0.374, 4.2, G + z), hh, c, 0.002, right=(0, 1, 0), fit=0.86) for w, z, hh, c in (("THE KING", 2.2, 0.17, "paint#6f1a24@0.2"), ("WANTS YOU", 1.98, 0.15, "paint#6f1a24@0.2"), ("BREAD AND BOOTS", 1.72, 0.08, INK), ("A BED IN A DORM", 1.58, 0.08, INK), ("SIGN WITH A CROSS", 1.44, 0.08, INK), ("OR WITH A PAW", 1.3, 0.08, INK))]
    P.cloth(kit, "ban.porch", (1.2, 11.8, U - 0.35), 1.3, 2.2, 0, "balcony.01", 1, False, 2); P.cloth(kit, "ban.porch2", (5.0, 11.8, U - 0.35), 1.3, 2.2, 0, "balcony.11", 1, False, 6)
    # Upstairs: the bed of the captain in the director's room; bowmen at the gable windows; a kettle on a fire of brochures.
    m = crew.thing("bed", 7.4, 2.4, U, 0.95, 2.0, 0.55, 1, 0.1); m.box((-0.45, -0.98, 0.1), (0.45, 0.98, 0.3), "lumber#8f6f47@0.4"); m.box((-0.43, -0.95, 0.3), (0.43, 0.95, 0.45), P.SACK, "z-"); m.box((-0.44, -0.95, 0.45), (0.44, 0.4, 0.5), "canvas#6f1a24@0.35", "z-"); m.box((-0.3, 0.55, 0.45), (0.3, 0.9, 0.57), "canvas#d8cdb4@0.3", "z-")
    for y, t in ((6.3, 0.0), (-6.9, PI)):
        m = crew.thing("arrows", 5.7, y, A, 0.5, 0.4, 0.6, 2, t); m.lathe([(0.13, 0), (0.15, 0.4), (0.13, 0.4), (0.0, 0.3)], (0, 0, 0), "planks#5f4631@0.4", 8); [m.beam((0.08 * math.cos(k), 0.08 * math.sin(k), 0.1), (0.13 * math.cos(k), 0.13 * math.sin(k), 0.78), 0.012, 0.012, "lumber#c0a06c@0.2") for k in range(8)]
    # In the annex the leaflets get a new back side: the king's press, and forty scribes at the telephones that no longer ring.
    m = crew.thing("press", -48.0, -35.6, Q, 1.3, 1.6, 2.0, 0, 0, build="woodPost"); [m.box((q * 0.55 - 0.08, -0.1, 0), (q * 0.55 + 0.08, 0.1, 2.0), "planks#5f4631@0.4", "z-") for q in (-1, 1)]; m.box((-0.62, -0.13, 1.75), (0.62, 0.13, 2.0), "planks#5f4631@0.4"); m.box((-0.6, -0.75, 0.68), (0.6, 0.75, 0.78), "planks#6b4a30@0.4"); m.tube((0, 0, 1.05), (0, 0, 1.75), 0.07, P.FORGED, 9); m.box((-0.4, -0.4, 0.97), (0.4, 0.4, 1.05), "planks#4b3425@0.4"); m.beam((0, 0, 1.35), (0.75, 0.55, 1.35), 0.05, 0.05, P.FORGED); m.face([(-0.35, -0.72, 0.785), (0.35, -0.72, 0.785), (0.35, -0.42, 0.785), (-0.35, -0.42, 0.785)], PAPER, (0, 0, 1)); m.text("OBEY", (0, -0.62, 0.787), 0.14, "paint#6f1a24@0.2", 0.001, right=(1, 0, 0), up=(0, 1, 0), fit=0.5)
    m = crew.thing("lines", -47.4, -33.9, Q, 0.12, 0.12, 2.3, 0, 0, build="woodPost"); m.box((-0.05, -0.05, 0), (0.05, 0.05, 2.3), "lumber#8f6f47@0.4", "z-")
    P.cloth(kit, "ban.annex", (-60.9, -9.89, Q + 3.2), 1.5, 2.2, 0, "c0.0", 0, True, 8); m = table(crew, -55.4, -8.7, Q, 1.8, 0.7, 0, 0, "planks#5f4631@0.4", OLD, style="trestle", set_="occupied"); P.candles(m, 0.5, 0, 0.75, 4, 3, 0.09); m.box((-0.6, -0.2, 0.75), (-0.1, 0.2, 0.84), "canvas#6b4a30@0.4"); crew.lamp(-55.0, -8.4, Q + 1.4, "#ffb45e", 460, 7, "occupied")
    crew.lamp(-48.0, -35.0, Q + 1.9, "#ffb45e", 420, 7, "occupied")
