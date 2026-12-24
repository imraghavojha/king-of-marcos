"""Parts of the flat-roofed buildings from the sixties on: ribbon windows, glass doors, deep eaves, and office furniture."""
import math

import plant as pl
from halls import FRAME, ajar, cells, glaze
from kit import area2
from plant import BLACK, GREY, PAPER, STEEL, TOP, WHITE, WOOD, put
from shell import rnd
from shops import monitor, mug, papers

PI, PANE = math.pi, "glass#8f9f9c"
BRONZE = "paint#4b3f33@0.3"


def ribbon(cols=3, rows=1, frame=BRONZE, deep=0.16, blinds=True, low=0.0):
    """Metal windows set in the wall, some of them with a blind half down. `low` is the height of a blank panel at the foot."""
    def fill(front, p, arch, box, storey):
        q = front.f.panel(f"{p.name}w", box[0], box[2], box[1], box[3], "glass", 0.08, storey, kind="window", out=-deep); m = front.f.mesh(q); n = len(front.kit.panels)
        glaze(m, arch, box[1], -deep, cols, rows, frame, PANE, blind=(0.0, 0.35, 0.0, 0.6, 0.2)[n % 5] if blinds else 0.0)
        if low: m.box((box[0] + 0.06, -deep - 0.07, box[1] + 0.06), (box[2] - 0.06, -deep - 0.02, box[1] + low), frame, "x- x+")
    return fill


def leaves(cols=2, solid=None, frame=FRAME, deep=0.16):
    return lambda front, p, arch, box, storey: ajar(front.f.mesh(p), arch, box[1], -deep, cols, frame, PANE, solid)


def shut(cols=2, solid=None, frame=FRAME, deep=0.16):
    def fill(front, p, arch, box, storey): q = front.f.panel(f"{p.name}d", box[0], box[2], box[1], box[3], "metalDoor" if solid else "glass", 0.08, storey, kind="door", out=-deep); glaze(front.f.mesh(q), arch, box[1], -deep, cols, 1, frame, PANE, True, solid=solid)
    return fill


def flat(b, name, ring, z, storey, over, soffit, fascia=None, thick=0.3, high=0.34, kind="roof", holes=(), step=4.6, build="steelDeck", inside=False, supports=None, lip=0.08):
    """A level roof or floor over any outline. A roof gets a fascia board round its outer edge."""
    made, ring = [], [tuple(p) for p in ring]; ring = ring if area2(ring) > 0 else ring[::-1]
    def on(p, a, c): l = math.dist(a, c); return abs((c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0])) / l < 0.004 and -0.01 <= ((p[0] - a[0]) * (c[0] - a[0]) + (p[1] - a[1]) * (c[1] - a[1])) / l <= l + 0.01
    for i, r in enumerate(cells(ring, step, holes)):
        xs, ys = [p[0] for p in r], [p[1] for p in r]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        if x1 - x0 < 0.12 or y1 - y0 < 0.12: continue
        square = len(r) == 4 and all(min(abs(p[0] - x0), abs(p[0] - x1)) < 1e-3 and min(abs(p[1] - y0), abs(p[1] - y1)) < 1e-3 for p in r)
        p = b.kit.slab(f"{name}.{i}", x0, y0, x1, y1, z, thick, build, storey, over(sum(xs) / len(xs), sum(ys) / len(ys)) if callable(over) else over, None, kind=kind, outline=None if square else r, inside=inside, supports=supports)
        if soffit: p.mesh((0, 0, 0), True).face([(x, y, z - thick) for x, y in r], soffit, (0, 0, -1))
        m = p.mesh((0, 0, 0)); r = r if area2(r) > 0 else r[::-1]
        for a, c in zip(r, r[1:] + r[:1]):
            edge = any(on(a, q0, q1) and on(c, q0, q1) for q0, q1 in zip(ring, ring[1:] + ring[:1]))
            if edge and fascia:
                n = (c[1] - a[1], a[0] - c[0], 0); top, foot = z + lip, z + lip - high; m.quad((*a, foot), (*c, foot), (*c, top), (*a, top), fascia, n)
                l = math.dist(a, c); q = (-n[0] / l * 0.14, -n[1] / l * 0.14); m.quad((*a, top), (*c, top), (c[0] + q[0], c[1] + q[1], top), (a[0] + q[0], a[1] + q[1], top), fascia, (0, 0, 1)); m.quad((a[0] + q[0], a[1] + q[1], z), (c[0] + q[0], c[1] + q[1], z), (c[0] + q[0], c[1] + q[1], top), (a[0] + q[0], a[1] + q[1], top), fascia, (-n[0], -n[1], 0))
            elif holes and not edge: m.quad((*a, z - thick), (*c, z - thick), (*c, z), (*a, z), "paint#d2cbbb@0.1" if kind == "floor" else fascia or "paint#6b6f69@0.4", (c[1] - a[1], a[0] - c[0], 0))
        b.floors.append((x0, y0, x1, y1, z, p)); made.append(p)
    return made


def grow(ring, out):
    """The outline moved outwards by `out`, or by a list with one distance for each edge."""
    ring = ring if area2(ring) > 0 else ring[::-1]; n = len(ring); out = out if isinstance(out, (list, tuple)) else [out] * n; lines = []
    for i in range(n): a, c = ring[i], ring[(i + 1) % n]; l = math.dist(a, c); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); lines.append(((a[0] + d[1] * out[i], a[1] - d[0] * out[i]), d))
    made = []
    for i in range(n):
        (p, d), (q, e) = lines[i - 1], lines[i]; det = d[0] * e[1] - d[1] * e[0]
        if abs(det) < 1e-6: made.append(q); continue
        t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / det; made.append((p[0] + d[0] * t, p[1] + d[1] * t))
    return made


# ---- Furniture. Solids are drawn round their own middle with the front to -y; hand them to plant.put.

def desk(kit, b, name, x, y, z, storey, face=(0, -1), w=1.6, d=0.75, seed=1, top="planks#a5835c@0.2", screen=True, seat="canvas#2f3a40@0.2"):
    """The person sits on the side that `face` looks at."""
    def fill(m, w, d, h):
        m.box((-w / 2, -d / 2, h / 2 - 0.035), (w / 2, d / 2, h / 2), top); m.box((-w / 2 + 0.03, d / 2 - 0.05, -h / 2 + 0.18), (w / 2 - 0.03, d / 2 - 0.02, h / 2 - 0.035), GREY); s_ = 1 if seed % 2 else -1; m.box((min(s_ * (w / 2 - 0.45), s_ * (w / 2 - 0.03)), -d / 2 + 0.05, -h / 2), (max(s_ * (w / 2 - 0.45), s_ * (w / 2 - 0.03)), d / 2 - 0.05, h / 2 - 0.035), GREY, "z- z+"); c = s_ * (w / 2 - 0.24)
        for k in range(3): m.box((c - 0.19, -d / 2 + 0.035, -h / 2 + 0.06 + k * 0.21), (c + 0.19, -d / 2 + 0.05, -h / 2 + 0.25 + k * 0.21), "paint#8b908d@0.25", "y+"); m.box((c - 0.05, -d / 2 + 0.02, -h / 2 + 0.17 + k * 0.21), (c + 0.05, -d / 2 + 0.035, -h / 2 + 0.185 + k * 0.21), STEEL, "y+")
        m.box((-s_ * (w / 2 - 0.05) - 0.025, -d / 2 + 0.05, -h / 2), (-s_ * (w / 2 - 0.05) + 0.025, d / 2 - 0.05, h / 2 - 0.035), GREY, "z- z+")
        r = rnd(seed); papers(m, -0.55 * s_ - 0.1, -0.25, h / 2, seed, 2 + int(3 * next(r))); mug(m, 0.45 * s_, 0.05, h / 2, ("paint#31506b@0.2", "paint#7b8f94@0.3", "paint#a3261f@0.2", WHITE)[seed % 4])
        if screen: monitor(m, 0.0, 0.12, h / 2, 0.0, seed % 5 == 0)
        if next(r) < 0.6: x = 0.52 * s_; m.tube((x, 0.26, h / 2), (x, 0.26, h / 2 + 0.34), 0.012, BLACK, 6); m.lathe([(0.1, h / 2 + 0.28), (0.05, h / 2 + 0.38), (0, h / 2 + 0.38)], (x - 0.08 * s_, 0.2, 0), BLACK, 10); m.lathe([(0.07, 0), (0.07, 0.015), (0, 0.02)], (x, 0.26, h / 2), BLACK, 10)
    p = put(kit, name, x, y, w, d, z, 0.75, storey, face, fill); r = rnd(seed + 70); office_chair(b, x + face[0] * (d / 2 + 0.42) + 0.1 * next(r), y + face[1] * (d / 2 + 0.42), z, math.atan2(-face[1], -face[0]) - PI / 2 + 0.7 * (next(r) - 0.5), seat); return p


def office_chair(b, x, y, z, turn=0.0, seat="canvas#2f3a40@0.2"):
    """Looks along +y at turn 0."""
    m = b.on(x, y, z); c, s = math.cos(turn), math.sin(turn); q = lambda u, v, h: (x + u * c - v * s, y + u * s + v * c, z + h)
    for i in range(5): a = i * 1.2566; m.beam(q(0, 0, 0.09), q(0.27 * math.cos(a), 0.27 * math.sin(a), 0.055), 0.035, 0.03, BLACK); m.lathe([(0, 0), (0.028, 0.028), (0, 0.056)], q(0.27 * math.cos(a), 0.27 * math.sin(a), 0), BLACK, 6)
    m.tube(q(0, 0, 0.08), q(0, 0, 0.42), 0.025, STEEL, 7); m.beam(q(0, -0.22, 0.455), q(0, 0.23, 0.455), 0.46, 0.07, seat); m.beam(q(0, -0.2, 0.46), q(0, -0.27, 0.66), 0.05, 0.02, BLACK); m.beam(q(0, -0.25, 0.62), q(0, -0.3, 1.0), 0.42, 0.05, seat, up=(-s, c, 0)); [m.beam(q(o * 0.26, -0.12, 0.66), q(o * 0.26, 0.12, 0.66), 0.045, 0.03, BLACK) or m.beam(q(o * 0.26, 0.0, 0.46), q(o * 0.26, 0.0, 0.65), 0.03, 0.02, BLACK) for o in (-1, 1)]


def sofa(color="canvas#5b4a3a@0.45", seats=3, legs=WOOD, buttons=False):
    def fill(m, w, d, h):
        q = -h / 2; [m.box((u - 0.03, v - 0.03, q), (u + 0.03, v + 0.03, q + 0.1), legs, "z- z+") for u in (-w / 2 + 0.08, w / 2 - 0.08) for v in (-d / 2 + 0.08, d / 2 - 0.08)]; m.box((-w / 2, -d / 2 + 0.04, q + 0.1), (w / 2, d / 2, q + 0.28), color); g = (w - 0.36) / seats
        for i in range(seats): a = -w / 2 + 0.18 + i * g; sag = 0.03 * ((i * 2 + 1) % 3); m.grid([[(a + 0.01 + (g - 0.02) * u, -d / 2 + (d - 0.24) * v, q + 0.38 + (0.07 - sag) * math.sin(PI * min(max(u, 0.02), 0.98)) ** 0.5 * math.sin(PI * min(max(v, 0.05), 0.95)) ** 0.4) for u in (0, 0.2, 0.5, 0.8, 1)] for v in (0, 0.2, 0.5, 0.8, 1)], color, (0, 0, 1)); m.box((a + 0.01, -d / 2, q + 0.28), (a + g - 0.01, d / 2 - 0.24, q + 0.385), color, "z- z+"); m.grid([[(a + 0.01 + (g - 0.02) * u, d / 2 - 0.24 - 0.06 * math.sin(PI * min(max(u, 0.02), 0.98)) + 0.08 * v, q + 0.4 + (h - 0.44) * v) for u in (0, 0.25, 0.5, 0.75, 1)] for v in (0, 0.5, 1)], color, (0, -1, 0.1))
        m.box((-w / 2, d / 2 - 0.2, q + 0.28), (w / 2, d / 2, h / 2), color)
        for s in (-1, 1): m.box((min(s * w / 2, s * (w / 2 - 0.17)), -d / 2, q + 0.1), (max(s * w / 2, s * (w / 2 - 0.17)), d / 2 - 0.1, q + 0.56), color); m.tube((s * (w / 2 - 0.085), -d / 2 - 0.005, q + 0.56), (s * (w / 2 - 0.085), d / 2 - 0.1, q + 0.56), 0.095, color, 10)
    return fill


def kitchen(cupboards=True, sink=0.0, stove=None, front="paint#8d9a90@0.35", top="paint#b9b2a0@0.25"):
    """A run of cupboards with a sink, and more cupboards on the wall over it. The solid is the counter alone."""
    def fill(m, w, d, h):
        n = max(1, round(w / 0.6)); m.box((-w / 2, -d / 2 + 0.05, -h / 2), (w / 2, d / 2, -h / 2 + 0.09), BLACK, "z-"); m.box((-w / 2, -d / 2 + 0.03, -h / 2 + 0.09), (w / 2, d / 2, h / 2 - 0.04), front); m.box((-w / 2, -d / 2, h / 2 - 0.04), (w / 2, d / 2, h / 2), top); m.box((-w / 2, d / 2 - 0.02, h / 2), (w / 2, d / 2, h / 2 + 0.5), "tileFloor#d6d2c4@0.25", "y+ z-")
        for i in range(n): a, c = -w / 2 + w * i / n + 0.012, -w / 2 + w * (i + 1) / n - 0.012; z = h / 2 - 0.2; m.box((a, -d / 2 + 0.012, -h / 2 + 0.11), (c, -d / 2 + 0.03, z), front, "y+"); m.box((a, -d / 2 + 0.012, z + 0.015), (c, -d / 2 + 0.03, h / 2 - 0.05), front, "y+"); [m.box((u0, -d / 2 - 0.004, v0), (u1, -d / 2 + 0.012, v1), STEEL, "y+") for u0, u1, v0, v1 in ((c - 0.07, c - 0.05, z - 0.18, z - 0.05), ((a + c) / 2 - 0.05, (a + c) / 2 + 0.05, z + 0.06, z + 0.075))]
        if sink is not None: m.box((sink - 0.38, -0.2, h / 2 - 0.02), (sink + 0.38, 0.2, h / 2 + 0.005), STEEL); [m.box((sink + o - 0.15, -0.16, h / 2 + 0.005), (sink + o + 0.15, 0.13, h / 2 + 0.007), "steel#585a5c@0.35", "z-") for o in (-0.18, 0.18)]; pl.pipe(m, [(sink, 0.23, h / 2), (sink, 0.23, h / 2 + 0.26), (sink, 0.05, h / 2 + 0.26), (sink, 0.05, h / 2 + 0.2)], 0.012, STEEL, 6)
        if stove is not None: m.box((stove - 0.3, -d / 2 - 0.01, -h / 2 + 0.09), (stove + 0.3, -d / 2 + 0.02, h / 2 - 0.1), BLACK, "y+"); m.box((stove - 0.22, -d / 2 - 0.02, -h / 2 + 0.25), (stove + 0.22, -d / 2 - 0.01, h / 2 - 0.28), "paint#23282b@0.05", "y+"); m.tube((stove - 0.22, -d / 2 - 0.05, h / 2 - 0.2), (stove + 0.22, -d / 2 - 0.05, h / 2 - 0.2), 0.012, STEEL, 6); m.box((stove - 0.3, -d / 2, h / 2), (stove + 0.3, d / 2 - 0.05, h / 2 + 0.012), BLACK, "z-"); [pl.hoop(m, (stove + u, v, h / 2 + 0.02), (0, 0, 1), 0.085, 0.008, IRON_, 14) for u in (-0.14, 0.14) for v in (-0.14, 0.12)]; [m.tube((stove - 0.22 + i * 0.147, -d / 2 - 0.035, h / 2 - 0.07), (stove - 0.22 + i * 0.147, -d / 2, h / 2 - 0.07), 0.02, STEEL, 8) for i in range(4)]
        if cupboards: z0, z1 = h / 2 + 0.5, h / 2 + 1.15; m.box((-w / 2, d / 2 - 0.33, z0), (w / 2, d / 2, z1), front); [m.box((-w / 2 + w * i / n + 0.01, d / 2 - 0.348, z0 + 0.01), (-w / 2 + w * (i + 1) / n - 0.01, d / 2 - 0.33, z1 - 0.01), front, "y+") or m.box((-w / 2 + w * (i + (0.85 if i % 2 == 0 else 0.1)) / n, d / 2 - 0.365, z0 + 0.05), (-w / 2 + w * (i + (0.85 if i % 2 == 0 else 0.1)) / n + 0.02, d / 2 - 0.348, z0 + 0.18), STEEL, "y+") for i in range(n)]
    return fill


IRON_ = pl.IRON


def fridge(color="paint#d3cfc3@0.3", notes=True):
    def fill(m, w, d, h):
        m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), color, "z-"); m.box((-w / 2, -d / 2 - 0.006, h * 0.16), (w / 2, -d / 2, h * 0.16 + 0.014), BLACK, "y+"); [m.box((w / 2 - 0.09, -d / 2 - 0.04, z), (w / 2 - 0.06, -d / 2, z + 0.4), STEEL) for z in (h * 0.2, h * 0.16 - 0.5)]
        if notes: [m.box((-0.25 + i * 0.13, -d / 2 - 0.004, 0.02 + (i % 2) * 0.12), (-0.15 + i * 0.13, -d / 2, 0.14 + (i % 2) * 0.12), (PAPER, "paint#d9c57e@0.1", "paint#b9ccd0@0.1")[i], "y+") for i in range(3)]
    return fill


def cabinet(columns=3, drawers=4, color=GREY, face="paint#747b7a@0.35"):
    def fill(m, w, d, h):
        m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), color, "z-"); e, f = w / columns, (h - 0.08) / drawers
        for i in range(columns):
            for k in range(drawers): a, z = -w / 2 + i * e, -h / 2 + 0.05 + k * f; m.box((a + 0.015, -d / 2 - 0.012, z + 0.01), (a + e - 0.015, -d / 2, z + f - 0.01), face, "y+"); m.box((a + e / 2 - 0.05, -d / 2 - 0.03, z + f * 0.66), (a + e / 2 + 0.05, -d / 2 - 0.012, z + f * 0.66 + 0.018), STEEL, "y+"); m.box((a + e / 2 - 0.035, -d / 2 - 0.015, z + f * 0.8), (a + e / 2 + 0.035, -d / 2 - 0.012, z + f * 0.8 + 0.03), PAPER, "y+")
    return fill


def copier(m, w, d, h): m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2 - 0.16), "paint#c8c5ba@0.25", "z-"); m.box((-w / 2 + 0.02, -d / 2 + 0.06, h / 2 - 0.14), (w / 2 - 0.02, d / 2, h / 2), "paint#a7a8a2@0.25"); m.box((-w / 2 + 0.05, -d / 2 - 0.02, h / 2 - 0.2), (w / 2 - 0.3, -d / 2 + 0.05, h / 2 - 0.12), BLACK); m.box((w / 2 - 0.27, -d / 2 - 0.03, h / 2 - 0.19), (w / 2 - 0.04, -d / 2 + 0.06, h / 2 - 0.13), "paint#41566b@0.1"); [m.box((-w / 2 + 0.03, -d / 2 - 0.012, -h / 2 + 0.08 + k * 0.17), (w / 2 - 0.03, -d / 2, -h / 2 + 0.23 + k * 0.17), "paint#b4b2a7@0.25", "y+") for k in range(3)]; m.box((-w / 2 - 0.28, -d / 2 + 0.1, 0.05), (-w / 2, d / 2 - 0.1, 0.08), "paint#a7a8a2@0.25")


def plant_pot(b, x, y, z, high=1.3, seed=1, pot="paint#8a5a40@0.4", leaf=("paint#4f6b3a@0.25", "paint#5d7a45@0.25", "paint#3f5a34@0.25")):
    m = b.on(x, y, z) if hasattr(b, "on") else b; m.lathe([(0.13, 0), (0.18, 0.28), (0.2, 0.3), (0.17, 0.3), (0.16, 0.26), (0, 0.26)], (x, y, z), pot, 12); r = rnd(seed)
    for i in range(15):
        a, e, l = i * 2.4 + next(r), 0.4 + 0.9 * next(r), high * (0.45 + 0.5 * next(r)); base = (x + 0.04 * math.cos(a), y + 0.04 * math.sin(a), z + 0.25); mid = (x + 0.5 * l * math.cos(a) * math.cos(e) * 0.6, y + 0.5 * l * math.sin(a) * math.cos(e) * 0.6, z + 0.25 + 0.65 * l * math.sin(e)); tip = (x + l * math.cos(a) * math.cos(e) * 0.9, y + l * math.sin(a) * math.cos(e) * 0.9, z + 0.25 + 0.75 * l * math.sin(e)); s = (-math.sin(a) * 0.05, math.cos(a) * 0.05, 0)
        for o in (1, -1): m.face([base, tuple(p + q for p, q in zip(mid, s)), tip, tuple(p - q for p, q in zip(mid, s))], leaf[i % 3], (-math.sin(e) * math.cos(a) * o, -math.sin(e) * math.sin(a) * o, math.cos(e) * o))


def books(m, a, b, z, y, seed=1, out=-1, full=0.9):
    """A row of books standing between a and b, spines to `out` along y."""
    r = rnd(seed); u = a
    while u < b - 0.05:
        t, h, d = 0.018 + 0.035 * next(r), 0.18 + 0.12 * next(r), 0.15 + 0.06 * next(r)
        if next(r) < full: m.box((u, min(y, y - out * d), z), (u + t, max(y, y - out * d), z + h), ("canvas#6f2a2a@0.3", "canvas#2f4358@0.3", "canvas#3f5040@0.3", "canvas#a38b5c@0.3", "canvas#d3cab2@0.3", "canvas#3a3330@0.3")[int(next(r) * 6)], "z-")
        else: u += 0.05
        u += t + 0.002


def bookcase(seed=1, shelves=5, wood="planks#7d5b3b@0.2"):
    def fill(m, w, d, h):
        m.box((-w / 2, d / 2 - 0.02, -h / 2), (w / 2, d / 2, h / 2), wood, "z-"); [m.box((u, -d / 2, -h / 2), (u + 0.03, d / 2, h / 2), wood, "z-") for u in (-w / 2, w / 2 - 0.03)]; f = (h - 0.1) / shelves; r = rnd(seed)
        for k in range(shelves + 1): z = -h / 2 + 0.06 + k * f; m.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.025), wood); k < shelves and books(m, -w / 2 + 0.05, -w / 2 + 0.05 + (w - 0.1) * (0.55 + 0.45 * next(r)), z + 0.025, -d / 2 + 0.04, seed * 10 + k)
    return fill


def damp(b, x, y, z, face, w, h, seed, tone="d8d0bb"):
    """Where water comes in: a ragged patch on a wall, from its middle, where the paint has come off. The only place for the peeling layer: a few square metres
    in a house, and always with its cause beside it. Everything else is `paint` with little dirt."""
    r, m, g = (-face[1], face[0]), b.on(x + face[0] * 0.4, y + face[1] * 0.4, z), rnd(seed); n = 22
    p = lambda a, k, o: (x + r[0] * w / 2 * k * math.cos(a) + face[0] * o, y + r[1] * w / 2 * k * math.cos(a) + face[1] * o, z + h / 2 * k * math.sin(a)); ring = [(2 * math.pi * i / n, 0.72 + 0.28 * next(g)) for i in range(n)]
    for grow, o, mat in ((1.12, 0.004, "paint#a89a80@0.3"), (1.0, 0.007, f"plaster#{tone}@0.35")):
        for (a0, k0), (a1, k1) in zip(ring, ring[1:] + ring[:1]): m.face([p(0, 0, o), p(a0, k0 * grow, o), p(a1, k1 * grow, o)], mat, (*face, 0))


# ---- What hangs on walls. (x, y) is a point on the wall, `face` the way it looks.

def drawings(b, x, y, z, face, w=2.4, seed=1, low=1.0, rows=1):
    """Plans of buildings pinned straight to the wall, side by side: walls, rooms, a north arrow, a title in the corner."""
    m = b.on(x + face[0] * 0.4, y + face[1] * 0.4, z); r = (-face[1], face[0]); n = (*face, 0); g = rnd(seed); at = lambda u, v, o=0.004: (x + r[0] * u + face[0] * o, y + r[1] * u + face[1] * o, z + v)
    def sheet(u0, v0, sw, sh):
        tone, ink = (("paint#ece7d8@0.12", "paint#3a4450@0.1"), ("paint#5f83a3@0.15", "paint#e4e9ea@0.05"), ("paint#ece7d8@0.12", "paint#7b3a2c@0.1"))[int(next(g) * 3)]; m.face([at(u0, v0), at(u0 + sw, v0), at(u0 + sw, v0 + sh), at(u0, v0 + sh)], tone, n)
        ln = lambda p, q, t=0.007: m.beam(at(u0 + p[0] * sw, v0 + p[1] * sh, 0.006), at(u0 + q[0] * sw, v0 + q[1] * sh, 0.006), t, 0.001, ink, up=n, caps=False); a, c, d, e = 0.12 + 0.1 * next(g), 0.2 + 0.1 * next(g), 0.62 + 0.2 * next(g), 0.7 + 0.18 * next(g); k = a + (d - a) * (0.35 + 0.3 * next(g)); l = c + (e - c) * (0.35 + 0.3 * next(g))
        for p, q in (((a, c), (d, c)), ((d, c), (d, e)), ((d, e), (a, e)), ((a, e), (a, c))): ln(p, q, 0.011)
        for p, q in (((k, c), (k, l)), ((a, l), (d, l)), (((k + d) / 2, l), ((k + d) / 2, e)), ((0.04, 0.05), (0.96, 0.05)), ((0.96, 0.05), (0.96, 0.95)), ((0.96, 0.95), (0.04, 0.95)), ((0.04, 0.95), (0.04, 0.05)), ((0.7, 0.05), (0.7, 0.14)), ((0.7, 0.14), (0.96, 0.14))): ln(p, q, 0.004)
        for i in range(3): ln((0.73, 0.075 + i * 0.022), (0.86 + 0.07 * next(g), 0.075 + i * 0.022), 0.005)
        for p, q in ((0.03, 0.97), (0.97, 0.97)): m.beam(at(u0 + p * sw, v0 + q * sh, 0.004), at(u0 + p * sw, v0 + q * sh, 0.014), 0.012, 0.012, "paint#a3261f@0.1")
    u = -w / 2
    while u < w / 2 - 0.45: sw = min(0.55 + 0.35 * next(g), w / 2 - u); [sheet(u, low + k * 0.72 + 0.05 * next(g), sw - 0.05, 0.6) for k in range(rows)]; u += sw


def view(b, x, y, z, face, w=0.9, h=0.62, seed=1, low=1.3, tint=0):
    """A framed picture of hills over a river, in one of three moods."""
    sky, far, near, water = (("paint#c9d4d2@0.1", "paint#8fa3a0@0.1", "paint#5e7350@0.1", "paint#7ba0a8@0.1"), ("paint#e8d3a8@0.1", "paint#b98d6a@0.1", "paint#6b5238@0.1", "paint#c8b184@0.1"), ("paint#d8d5cc@0.1", "paint#a5a29a@0.1", "paint#55534e@0.1", "paint#c1beb5@0.1"))[tint]
    m, at, r = b.hung(x, y, z + low, face, w, h, "paint#2a2624@0.1", "paint#efeade@0.1"); n = (*face, 0); g = rnd(seed); a, c, e, f = -w / 2 + 0.1, w / 2 - 0.1, 0.1, h - 0.1; m.face([at(a, e, 0.034), at(c, e, 0.034), at(c, f, 0.034), at(a, f, 0.034)], sky, n)
    for k, (tone, top) in enumerate(((far, 0.62), (near, 0.42))):
        p = next(g) * 6; us = [a + (c - a) * i / 14 for i in range(15)]; v = [e + (f - e) * (top + 0.1 * math.sin(p + 5 * i / 14) + 0.05 * math.sin(p * 2 + 13 * i / 14)) for i in range(15)]; [m.face([at(us[i], e, 0.0355 + k * 0.0015), at(us[i + 1], e, 0.0355 + k * 0.0015), at(us[i + 1], v[i + 1], 0.0355 + k * 0.0015), at(us[i], v[i], 0.0355 + k * 0.0015)], tone, n) for i in range(14)]
    m.face([at(a, e, 0.039), at(c, e, 0.039), at(c * 0.4, e + (f - e) * 0.2, 0.039), at(a * 0.2, e + (f - e) * 0.24, 0.039)], water, n)


def coats(b, x, y, z, face, n=4, seed=1):
    """A board with hooks: coats, a hat, an umbrella."""
    m = b.on(x + face[0] * 0.4, y + face[1] * 0.4, z); r = (-face[1], face[0]); g = rnd(seed); w = n * 0.26; at = lambda u, v, o=0.0: (x + r[0] * u + face[0] * o, y + r[1] * u + face[1] * o, z + v); m.beam(at(-w / 2, 1.72, 0.015), at(w / 2, 1.72, 0.015), 0.03, 0.12, WOOD)
    for i in range(n):
        u = -w / 2 + 0.13 + i * 0.26; m.beam(at(u, 1.7, 0.03), at(u, 1.72, 0.1), 0.016, 0.016, STEEL); k = next(g)
        if k < 0.6: c = ("canvas#39454f@0.3", "canvas#6b3a2c@0.3", "canvas#74683f@0.3", "canvas#2f2d2c@0.3")[int(next(g) * 4)]; s = 0.95 + 0.25 * next(g); m.grid([[at(u + a * (0.1 + 0.09 * t ** 0.5), 1.7 - s * t, 0.03 + (0.06 + 0.06 * min(1, t * 4)) * math.cos(a * 1.35)) for a in (-1.15, -0.8, -0.4, 0, 0.4, 0.8, 1.15)] for t in (0, 0.06, 0.2, 0.5, 1)], c, (*face, 0.2))
        elif k < 0.8: m.lathe([(0.15, 0), (0.09, 0.02), (0.085, 0.1), (0, 0.12)], at(u, 1.68, 0.11), "canvas#8a7448@0.35", 12)


def carton(m, x, y, z, w, d, h, turn=0.0, tape=True):
    c, s = math.cos(turn), math.sin(turn); q = lambda a, b, e: (x + a * c - b * s, y + a * s + b * c, z + e); K = "canvas#a98658@0.35"; m.beam(q(-w / 2, 0, h / 2), q(w / 2, 0, h / 2), d, h, K, up=(0, 0, 1))
    if tape: m.beam(q(-w / 2 - 0.001, 0, h + 0.001), q(w / 2 + 0.001, 0, h + 0.001), 0.05, 0.002, "canvas#cbb186@0.2"); m.face([q(-0.12, -d / 2 - 0.002, h * 0.35), q(0.08, -d / 2 - 0.002, h * 0.35), q(0.08, -d / 2 - 0.002, h * 0.7), q(-0.12, -d / 2 - 0.002, h * 0.7)], PAPER, (s, -c, 0))


def glass_case(fill, base=WOOD):
    """A museum case: plinth, glass, and `fill(m, w, d, z, h)` drawn inside it."""
    def draw(m, w, d, h): q = -h / 2; m.box((-w / 2 + 0.04, -d / 2 + 0.04, q), (w / 2 - 0.04, d / 2 - 0.04, q + 0.08), BLACK, "z-"); m.box((-w / 2, -d / 2, q + 0.08), (w / 2, d / 2, q + 0.8), base); m.box((-w / 2 + 0.03, -d / 2 + 0.03, q + 0.8), (w / 2 - 0.03, d / 2 - 0.03, q + 0.805), "canvas#6b2a2c@0.2", "z-"); [m.beam((a, c, q + 0.8), (a, c, h / 2), 0.022, 0.022, BRASS_) for a in (-w / 2 + 0.012, w / 2 - 0.012) for c in (-d / 2 + 0.012, d / 2 - 0.012)]; [m.beam((-w / 2, c, h / 2 - 0.011), (w / 2, c, h / 2 - 0.011), 0.022, 0.022, BRASS_) for c in (-d / 2 + 0.012, d / 2 - 0.012)]; [m.beam((a, -d / 2, h / 2 - 0.011), (a, d / 2, h / 2 - 0.011), 0.022, 0.022, BRASS_) for a in (-w / 2 + 0.012, w / 2 - 0.012)]; m.box((-w / 2 + 0.015, -d / 2 + 0.015, q + 0.81), (w / 2 - 0.015, d / 2 - 0.015, h / 2 - 0.012), "glass#b9c8c4", "z-"); fill(m, w, d, q + 0.805, h / 2 - q - 0.83)
    return draw


BRASS_ = pl.BRASS


def theodolite(m, x, y, z, s=1.0, body=BRASS_):
    """An old surveyor's instrument on its foot."""
    [m.tube((x, y, z + 0.07 * s), (x + 0.09 * s * math.cos(a), y + 0.09 * s * math.sin(a), z + 0.01), 0.011 * s, body, 6) for a in (0.3, 2.4, 4.5)]; m.lathe([(0.03 * s, 0.06 * s), (0.075 * s, 0.08 * s), (0.08 * s, 0.1 * s), (0.03 * s, 0.11 * s), (0.025 * s, 0.14 * s), (0, 0.14 * s)], (x, y, z), body, 16); [m.beam((x + o * 0.05 * s, y, z + 0.13 * s), (x + o * 0.055 * s, y, z + 0.26 * s), 0.018 * s, 0.014 * s, body) for o in (-1, 1)]; m.tube((x - 0.055 * s, y, z + 0.135 * s), (x + 0.055 * s, y, z + 0.135 * s), 0.01 * s, body, 6); m.tube((x, y - 0.13 * s, z + 0.24 * s), (x, y + 0.12 * s, z + 0.27 * s), 0.02 * s, body, 12); m.tube((x, y - 0.17 * s, z + 0.235 * s), (x, y - 0.12 * s, z + 0.241 * s), 0.027 * s, BLACK, 12); pl.hoop(m, (x + 0.03 * s, y, z + 0.255 * s), (1, 0, 0), 0.062 * s, 0.005 * s, body, 20)
