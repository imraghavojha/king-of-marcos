"""The water tank beside Jackson Hall. python3 tools/city/heroes/west-tank/model.py

A steel standpipe on a concrete base. The base holds the valve room; a dry shaft with a winding stair goes up through the water to the
roof; an outer stair winds round the shell; a caged ladder runs straight up. Angles are degrees from +x towards +y. What is surveyed and
what is guessed stands in NOTES.md."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent / "west-kit"))
from fit import *  # noqa: E402,F403
from kit import LETTERS, NAMES  # noqa: E402

SHELL, SEAM, RUST, DEEP, BAND, BASE = "paint#d7d7cd@0.3", "paint#c6c6bb@0.35", "rust#9a6a45@0.8", "paint#39534a@0.5", "paint#6b1f2a@0.3", "concrete#b9b3a4@0.5"
GREY, YELLOW, TUBE, GRATE = "paint#7d8486@0.3", "paint#d8a628@0.25", "paint#bfcfc6@0.25", "steel#7c8083@0.4"
h = Hall(HERE, Looks(PLASTER, None, None, "paint#7d8486@0.3", "paint#7d8486@0.3", GREY)); kit, b, s = h.kit, h.inside, h.street; f = Fit(h, "tank", [0.32], [3.35]); land = terrain(HERE)
R, N, G, D, DECK, TOP = 5.75, 24, 0.32, 0.30, 3.85, 18.84; RINGS = [DECK, 7.6, 11.35, 15.1, TOP]; WATER = 7.1; HOLE = 1.6  # shell, its sheets, floors, the surface of 300 tonnes of water, the shaft
rad = math.radians; polar = lambda r, a, z=None: (r * math.cos(rad(a)), r * math.sin(rad(a))) + (() if z is None else (z,)); roofz = lambda r: 19.87 - (19.87 - TOP) * r / 5.95
P_ = lambda p, r, z: (-r * math.sin(p), r * math.cos(p), z)  # in the mesh of a panel that looks outward: angle from its middle, radius, height
wall_at = lambda k, a: f"shell{k}.{int(((a % 360) + 1e-6) // 15)}"


# ---- The base: concrete, two steel doors, three slits, and the sheets of the tank above it.
DOORS, SLITS = {19: 292.5, 10: 157.5}, (2, 6, 14)
def curved(m, r, z0, z1, a0, a1, material, out=1, n=2):
    for i in range(n): p, q = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; m.face([P_(p, r, z0), P_(q, r, z0), P_(q, r, z1), P_(p, r, z1)], material, (0, out, 0), [mul_(u, out) for u in (P_(p, 1, 0), P_(q, 1, 0), P_(q, 1, 0), P_(p, 1, 0))])
mul_ = lambda v, k: tuple(c * k for c in v); half = math.pi / N; r = random.Random(28036)
for i in range(N):
    a = 15 * i + 7.5; c = 2 * R * math.sin(half); hole = [-0.6, -9, 0.6, 9] if i in DOORS else [-0.35, 1.75, 0.35, 2.45] if i in SLITS else None; low = -0.6; mid = (low + DECK) / 2; o = R * math.cos(half) - 0.15
    op = None if not hole else [-0.6, G - 0.1 - mid, 0.6, G + 2.2 - mid] if i in DOORS else [-0.35, G + 1.55 - mid, 0.35, G + 2.25 - mid]
    p = kit.panel(f"base.{i}", "wall", "concrete", (*polar(o, a), mid), rad(a - 90), 0, (c, DECK - low, 0.3), 0, opening=op)
    for m, y, side in ((p.mesh((0, 0, 0)), R * math.cos(half), 1), (p.mesh((0, 0, 0), True), R * math.cos(half) - 0.3, -1)):
        e = y * math.tan(half); mat = BASE if side > 0 else "paint#cfcbb9@0.25"; lo, hi = (low, DECK) if side > 0 else (G, DECK - 0.45)
        if op: x0, x1, z0, z1 = op[0], op[2], op[1] + mid, op[3] + mid; [m.upright(q, y, mat, side) for q in ([(-e, lo), (x0, lo), (x0, hi), (-e, hi)], [(x1, lo), (e, lo), (e, hi), (x1, hi)], [(x0, z1), (x1, z1), (x1, hi), (x0, hi)], [(x0, lo), (x1, lo), (x1, z0), (x0, z0)]) if q[2][1] - q[1][1] > 0.01]
        else: m.upright([(-e, lo), (e, lo), (e, hi), (-e, hi)], y, mat, side)
        if side > 0:
            m.box((-e, y, DECK - 0.35), (e, y + 0.07, DECK - 0.02), BASE, "x- x+ y-")
            if op: [m.quad((x, y - 0.3, z0), (x, y, z0), (x, y, z1), (x, y - 0.3, z1), BASE, (-1 if x > 0 else 1, 0, 0)) for x in (x0, x1)]; m.quad((x0, y - 0.3, z1), (x1, y - 0.3, z1), (x1, y, z1), (x0, y, z1), BASE, (0, 0, -1)); m.quad((x0, y - 0.3, z0), (x1, y - 0.3, z0), (x1, y, z0), (x0, y, z0), BASE, (0, 0, 1))
            if i in DOORS:  # a steel door that stands open outward, its frame, a lamp over it
                m.box((x0 - 0.07, y, z0), (x0, y + 0.03, z1 + 0.07), GREY, "y-"); m.box((x1, y, z0), (x1 + 0.07, y + 0.03, z1 + 0.07), GREY, "y-"); m.box((x0, y, z1), (x1, y + 0.03, z1 + 0.07), GREY, "y-"); t = (math.cos(1.9), math.sin(1.9)); q = [(x0 - 0.02 + t[0] * u, y + 0.03 + t[1] * u) for u in (0, 1.18)]
                for w_, d_ in ((GREY, 1), (GREY, -1)): m.quad((*q[0], z0 + 0.02), (*q[1], z0 + 0.02), (*q[1], z1), (*q[0], z1), w_, (t[1] * d_, -t[0] * d_, 0))
                m.beam((*q[1], z0 + 1.0), (q[1][0] - t[0] * 0.14 + 0.05, q[1][1] - t[1] * 0.14, z0 + 1.0), 0.03, 0.03, STEELY); m.box((-0.16, y, z1 + 0.25), (0.16, y + 0.14, z1 + 0.42), IRON, "y- z-"); m.quad((-0.14, y + 0.01, z1 + 0.25), (0.14, y + 0.01, z1 + 0.25), (0.14, y + 0.13, z1 + 0.25), (-0.14, y + 0.13, z1 + 0.25), "paint#ffe3b0@0!0.8", (0, 0, -1)); kit.light(polar(R + 0.35, a, z1 + 0.1), "#ffd9a0", 260, 6, "tank0")
            if i in SLITS: [m.beam((x, y - 0.1, z0), (x, y - 0.1, z1), 0.02, 0.02, IRON) for x in (-0.18, 0, 0.18)]; m.box((x0 - 0.08, y, z0 - 0.1), (x1 + 0.08, y + 0.08, z0), BASE, "y-")
    for k, (z0, z1) in enumerate(zip(RINGS, RINGS[1:])):
        p = kit.panel(f"shell{k}.{i}", "wall", "metalSheet", (*polar(R * math.cos(half) - 0.05, a), (z0 + z1) / 2), rad(a - 90), 0, (c, z1 - z0, 0.1), k + 1, supports=f"base.{i}" if k == 0 else f"shell{k - 1}.{i}", health=2400, mass=460); m = p.mesh((0, 0, 0)); curved(m, R, z0, z1, -half, half, SHELL)
        curved(m, R + 0.012, z1 - 0.05, z1 - 0.01, -half, half, SEAM, n=2) if k < 3 else None
        if (i + 2 * k) % 4 == 0: u = -half; m.face([P_(u - 0.004, R + 0.01, z0), P_(u + 0.004, R + 0.01, z0), P_(u + 0.004, R + 0.01, z1), P_(u - 0.004, R + 0.01, z1)], SEAM, (0, 1, 0))
        m = p.mesh((0, 0, 0), True)
        for lo, hi, mat in ((z0, min(z1, WATER + 0.6), DEEP), (max(z0, WATER + 0.6), z1, "paint#8d948a@0.5")):
            if hi > lo: curved(m, R - 0.1, lo, hi, -half, half, mat, -1, 1)
    for z0, z1 in ((11.4, 11.7), (13.55, 13.85)): t = next(q for q in kit.panels if q.name == f"shell2.{i}").mesh((0, 0, 0)); curved(t, R + 0.014, z0, z1, -half, half, BAND)
    for _ in range(2):  # rust that ran down from the roof's edge and from a seam
        u, w, l, k = r.uniform(-half, half) * 0.85, r.uniform(0.01, 0.035), r.uniform(0.4, 1.9), r.choice((0, 1, 2, 3)); z = RINGS[k + 1] - 0.05; m = next(q for q in kit.panels if q.name == f"shell{k}.{i}").mesh((0, 0, 0)); m.face([P_(u + w / R * 2, R + 0.006, z), P_(u - w / R * 2, R + 0.006, z), P_(u - w / R * 0.4, R + 0.006, z - l), P_(u + w / R * 0.4, R + 0.006, z - l)], RUST, (0, 1, 0))
# The name, letter by letter round the shell, on the side of the Quad.
name = NAMES["TEXAS STATE"] if "TEXAS STATE" in NAMES else "TEXAS SLATE"; high = 1.35; glyph = LETTERS["sans"]; wide = sum(glyph[c]["w"] + 0.16 for c in name.upper()) * high; at = -85 - math.degrees(wide / 2 / R)
for c in name.upper():
    w = (glyph[c]["w"] + 0.16) * high; a = at + math.degrees(w / 2 / R); at += math.degrees(w / R)
    if c != " ": q = next(q for q in kit.panels if q.name == wall_at(2, a)); m = q.mesh(); n, t = (*polar(1, a), 0), (-math.sin(rad(a)), math.cos(rad(a)), 0); e = q.local((q.center[0] + t[0], q.center[1] + t[1], q.center[2])); m.text(c, q.local(polar(R + 0.03, a, 11.95)), high, BAND, right=e, centre=True, fit=3.0)

# ---- Foundation, floor, the eight legs, the tank's floor.
for i in range(12):
    a0, a1 = 30 * i, 30 * (i + 1); ring = [polar(0.02, a0), polar(5.55, a0), polar(5.55, (a0 + a1) / 2), polar(5.55, a1)]; xs, ys = [q[0] for q in ring], [q[1] for q in ring]
    p = kit.slab(f"floor.{i}", min(xs), min(ys), max(xs), max(ys), G, 0.5, "slab", 0, CONC, None, outline=ring); b.floors.append((min(xs), min(ys), max(xs), max(ys), G, p))
LEGS = [10 + 45 * i for i in range(8)]
for i, a in enumerate(LEGS): p = column(h, f"leg{i}", *polar(4.1, a), G, DECK - 0.45, 0, 0.26, "concrete#a9a393@0.5", build="concrete"); m = p.mesh((*polar(4.1, a), 0), True); m.lathe([(0.27, 0.9), (0.275, 0.91), (0.275, 1.15), (0.27, 1.16)], (0, 0, G), YELLOW, 14); m.lathe([(0.27, 3.0 - G), (0.5, 3.37 - G)], (0, 0, G), "concrete#a9a393@0.5", 14)
decks = []
for i in range(12):
    a0, a1 = 30 * i, 30 * (i + 1); ring = [polar(1.75, a0), polar(5.6, a0), polar(5.6, (a0 + a1) / 2), polar(5.6, a1), polar(1.75, a1)]; xs, ys = [q[0] for q in ring], [q[1] for q in ring]
    p = kit.slab(f"deck.{i}", min(xs), min(ys), max(xs), max(ys), DECK, 0.45, "concrete", 1, DEEP, "concrete#b7b1a2@0.4", outline=ring, supports=",".join([f"leg{j}" for j, l in enumerate(LEGS) if min(abs(l - a0), abs(l - a1)) < 25] + [f"base.{(2 * i + e) % N}" for e in (0, 1)])); decks.append(p.name)
    m = p.mesh((0, 0, 0), True); w = [polar(1.72, a0, WATER), polar(R - 0.1, a0, WATER), polar(R - 0.1, (a0 + a1) / 2, WATER), polar(R - 0.1, a1, WATER), polar(1.72, a1, WATER)]; [m.face(w, "paint#2f5a55@0.02", (0, 0, o)) for o in (1, -1)]
# ---- The shaft: eight sides, a pole, 96 steps, six turns. Round windows look into the tank.
START, STEPS, TURN = 292.5 - 45, 96, 16; levels = [DECK - 0.45, 6.6, 9.8, 13.0, 16.2, roofz(1.7) - 0.12]; Rs = HOLE + 0.12; RISE = (roofz(HOLE) - 0.12 - G) / STEPS
def ring_at(p, r_, z0, z1, mat, out, hole=None):
    m = p.mesh((0, 0, 0), True); y = r_ * math.cos(math.pi / 8); e = y * math.tan(math.pi / 8)
    if not hole: m.upright([(-e, z0), (e, z0), (e, z1), (-e, z1)], y, mat, out); return
    z, q = hole, 0.3; o = [(q * math.cos(t * math.pi / 8), z + q * math.sin(t * math.pi / 8)) for t in range(16)]; box = lambda t: (max(-e, min(e, 9 * math.cos(t))), z + max(-0.5, min(0.5, 9 * math.sin(t))))
    for t in range(16):
        a_, c_ = t * math.pi / 8, (t + 1) * math.pi / 8; g = lambda v: (e * max(-1, min(1, math.cos(v) * 1.4142)), z + 0.45 * max(-1, min(1, math.sin(v) * 1.4142))); m.upright([o[t], g(a_), g(c_), o[(t + 1) % 16]], y, mat, out)
    m.upright([(-e, z0), (e, z0), (e, z - 0.45), (-e, z - 0.45)], y, mat, out); m.upright([(-e, z + 0.45), (e, z + 0.45), (e, z1), (-e, z1)], y, mat, out)
for k, (z0, z1) in enumerate(zip(levels, levels[1:])):
    for i in range(8):
        a = 45 * i + 22.5; o = Rs * math.cos(math.pi / 8) - 0.05; hole = {0: {1: 5.3, 5: 4.75}, 1: {3: 8.0, 7: 8.9}, 2: {1: 11.3}, 3: {5: 14.4}, 4: {}}[k].get(i); p = kit.panel(f"shaft{k}.{i}", "wall", "metalSheet", (*polar(o, a), (z0 + z1) / 2), rad(a - 90), 0, (2 * o * math.tan(math.pi / 8), z1 - z0, 0.1), k + 1, supports=",".join(decks) if k == 0 else f"shaft{k - 1}.{i}", health=900)
        ring_at(p, HOLE, z0, z1, TUBE, -1, hole); ring_at(p, Rs, z0, z1, DEEP if z0 < WATER else "paint#8d948a@0.5", 1, hole); m = p.mesh((0, 0, 0), True); y = HOLE * math.cos(math.pi / 8)
        m.box((-0.6, y - 0.012, z1 - 0.06), (0.6, y, z1), "paint#a9bbb1@0.3", "y+ x- x+")
        if hole:
            wet = hole < WATER; m.face([(0.3 * math.cos(-t * math.pi / 8), y + 0.05, hole + 0.3 * math.sin(-t * math.pi / 8)) for t in range(16)], "glass#6fa596@0.05" if not wet else "paint#3f8f7c@0.02!0.35", (0, -1, 0)); [m.beam((0.33 * math.cos(t * math.pi / 8), y - 0.02, hole + 0.33 * math.sin(t * math.pi / 8)), (0.33 * math.cos((t + 1) * math.pi / 8), y - 0.02, hole + 0.33 * math.sin((t + 1) * math.pi / 8)), 0.05, 0.08, "steel#b89d5b@0.35") for t in range(16)]
            small(m, "WATER" if wet else "EMPTY", (0, y - 0.004, hole - 0.52), 0.07, "paint#4a5a52@0.2", (-1, 0, 0), fit=0.6)
poles = []
for k in range(6): z0, z1 = G + (roofz(0) + 0.9 - G) * k / 6, G + (roofz(0) + 0.9 - G) * (k + 1) / 6; p = column(h, f"pole{k}", 0, 0, z0, z1, k, 0.11, GREY, build="steelColumn", supports=f"pole{k - 1}" if k else None); poles.append((z0, z1, p.name))
for i in range(STEPS):
    a, z = START + i * 360 / TURN, G + RISE * (i + 1); w = [polar(0.1, a - 11.6), polar(1.46, a - 11.6), polar(1.46, a + 11.6), polar(0.1, a + 11.6)]; xs, ys = [q[0] for q in w], [q[1] for q in w]; box = (min(xs), min(ys), max(xs), max(ys)); k = min(5, max(0, int((z - DECK) / 3.2) + 1)) if z > DECK else 0
    p = kit.slab(f"wind{i}", *box, z, 0.05, "steelDeck", k, GRATE, GRATE, kind="stair", outline=w, supports=next(n for z0, z1, n in poles if z0 - 0.1 <= z - 0.05 <= z1 + 0.1)); m = p.mesh((0, 0, 0), True); [m.quad((*w[u], z - 0.05), (*w[v], z - 0.05), (*w[v], z), (*w[u], z), GRATE, (*((w[u][j] + w[v][j]) / 2 - sum(q[j] for q in w) / 4 for j in (0, 1)), 0)) for u, v in ((0, 1), (1, 2), (3, 0))]
    e0, e1 = polar(1.5, a - 11.25, z + 0.95), polar(1.5, a + 11.25, z + 0.95 + RISE)
    if i < STEPS - 3 and i > 0: m.beam(e0, e1, 0.035, 0.035, YELLOW)
    if z < DECK - 0.6 and i % 2 == 0 and i > 0: m.tube(polar(1.42, a, z), polar(1.5, a, z + 0.95 + RISE / 2), 0.012, GREY, 4, caps=False)
    if i % TURN == 9: q = polar(1.5, a + 40, z + 1.75); m.lathe([(0.0, -0.1), (0.09, -0.07), (0.11, 0.04), (0.0, 0.05)], q, "paint#ffe9c4@0!0.8", 8); kit.light(polar(1.25, a + 40, z + 1.75), "#ffe2b5", 170, 4.2, "shaft")
kit.light((-3.6, 0.6, 5.4), "#6fe0c0", 260, 6, "water")

# ---- The roof: a shallow cone of 24 sheets with the open hatch of the shaft in the middle.
for i in range(N):
    a0, a1 = 15 * i, 15 * (i + 1); q = [polar(HOLE + 0.02, a0, roofz(HOLE)), polar(5.95, a0, roofz(5.95)), polar(5.95, a1, roofz(5.95)), polar(HOLE + 0.02, a1, roofz(HOLE))]; kit.slope(f"roof.{i}", q, "steelDeck", 6, SHELL if i % 2 else "paint#d2d2c7@0.35", under="paint#8d948a@0.5", step=(3.4, 4.6), thickness=0.12, back="paint#8d948a@0.5")
    for p in kit.panels:
        if p.name.startswith(f"roof.{i}."): p.props["supports"] = f"shell3.{i},shaft4.{int((a0 + 7.5) // 45)}"; e = [p.local(polar(5.95, v, roofz(5.95) + u)) for v, u in ((a0, 0.01), (a1, 0.01), (a1, -0.22), (a0, -0.22))]; p.mesh().face(e, SEAM); p.mesh().face(e[::-1], SEAM)
exec(compile((HERE / "outside.py").read_text(), "outside.py", "exec"))
