"""What people left in the car parks, and what the king's men made of them. Everything of the army has set="occupied"; nothing of the building rests on it."""
from core import *
from parts import solid

SET, TIMBER, ROPE, HAY, CHAR, IRONWORK = "occupied", "planks#7a5b3a@0.5", "canvas#a58d62@0.4", "canvas#b79a55@0.6", "charred#2c2622@0.9", "steel#26272a@0.7"
RED, BLUECLOTH, WOOL, FLAME = "canvas#5c1c23@0.35", "canvas#2f4a63@0.3", "canvas#7a6f5c@0.4", "#ff9a4a"
CARD, SHEET = "canvas#a98a5e@0.35", "canvas#8f9aa0@0.3"


def trolley(G, k, x, y, turn, fallen=False, load=False):
    """A shopping trolley from the H-E-C."""
    p, m = solid(G, "trolley", k, (x, y), (0.95, 0.56, 0.5 if fallen else 1.0), "metalSheet", turn, health=60); p.props["surface"] = "metal"
    def R(q): u, v, z = q; return (u, z - 0.5, 0.29 - v) if fallen else q
    b = lambda a, c, w=0.012, mat=GALV: m.beam(R(a), R(c), w, w, mat, up=(0.31, 0.5, 0.8), caps=False)
    lo, hi, top0, top1 = [(-0.3, -0.18, 0.5), (0.38, -0.14, 0.56), (0.38, 0.14, 0.56), (-0.3, 0.18, 0.5)], [(-0.42, -0.27, 0.95), (0.47, -0.2, 0.86), (0.47, 0.2, 0.86), (-0.42, 0.27, 0.95)], 0, 0
    for i in range(4):
        j = (i + 1) % 4; b(lo[i], lo[j]); b(hi[i], hi[j], 0.016); b(lo[i], hi[i]); n = 7 if i % 2 == 0 else 4
        for t in range(1, n): f = t / n; b(tuple(lo[i][q] + (lo[j][q] - lo[i][q]) * f for q in range(3)), tuple(hi[i][q] + (hi[j][q] - hi[i][q]) * f for q in range(3)), 0.007)
        for h in (0.35, 0.7): b(*[tuple(lo[e][q] + (hi[e][q] - lo[e][q]) * h for q in range(3)) for e in (i, j)], 0.007)
    for t in range(1, 5): f = t / 5; b(tuple(lo[0][q] + (lo[1][q] - lo[0][q]) * f for q in range(3)), tuple(lo[3][q] + (lo[2][q] - lo[3][q]) * f for q in range(3)), 0.007)
    b((-0.5, -0.27, 1.0), (-0.5, 0.27, 1.0), 0.035, "paint#b3202a@0.3")
    for s in (-1, 1): b((-0.5, s * 0.26, 1.0), (-0.38, s * 0.22, 0.45), 0.022); b((-0.38, s * 0.22, 0.45), (-0.36, s * 0.24, 0.14), 0.022); b((-0.36, s * 0.24, 0.14), (0.42, s * 0.18, 0.16), 0.022)
    for u, v in ((-0.36, 0.24), (-0.36, -0.24), (0.4, 0.18), (0.4, -0.18)): m.tube(R((u, v - 0.015, 0.06)), R((u, v + 0.015, 0.06)), 0.06, BLACK, 8)
    if load: [m.box(R((a, c, 0.56)), R((a + w, c + d, 0.56 + h)), mat) for a, c, w, d, h, mat in ((-0.28, -0.14, 0.24, 0.26, 0.3, CARD), (0.0, -0.12, 0.3, 0.24, 0.22, SHEET))] if not fallen else None


def cone(G, k, x, y, lying=False, turn=0.0):
    q = G.surface(k, x, y); z = q.z(x, y); m = q.mesh(k == len(G.Z) - 1); o = "paint#d9581f@0.35"
    if lying: c, s = math.cos(turn), math.sin(turn); m.tube((x, y, z + 0.13), (x + 0.6 * c, y + 0.6 * s, z + 0.04), 0.13, o, 8, 0.03); m.tube((x + 0.24 * c, y + 0.24 * s, z + 0.097), (x + 0.4 * c, y + 0.4 * s, z + 0.07), 0.097, WHITE, 8, 0.07, False); return
    m.box((x - 0.19, y - 0.19, z), (x + 0.19, y + 0.19, z + 0.035), BLACK, "z-"); m.tube((x, y, z + 0.03), (x, y, z + 0.68), 0.13, o, 8, 0.03); m.tube((x, y, z + 0.32), (x, y, z + 0.48), 0.091, WHITE, 8, 0.066, False)


def fire_box(G, k, x, y, side=(0, 1), empty=False):
    """A cabinet with an extinguisher on a column."""
    c = min((p for p in G.columns if p.at[0] == k), key=lambda p: math.dist(p.at[1:3], (x, y))); w, d = c.at[3], c.at[4]; z = G.Z[k] + 0.95; F = lab.Frame(c.at[1] + side[0] * w / 2, c.at[2] + side[1] * d / 2, math.atan2(side[1], side[0]) - math.pi / 2); m = c.mesh((0, 0, 0), True); r = "paint#a3241c@0.3"
    F.box(m, (-0.16, 0, z), (0.16, 0.2, z + 0.68), r, "y-"); q = lambda u, v, o: F(u, o, z + v); m.face([q(-0.12, 0.05, 0.203), q(0.12, 0.05, 0.203), q(0.12, 0.63, 0.203), q(-0.12, 0.63, 0.203)], BLACK if empty else "paint#4a1a18@0.2", F.way(0, 1))
    if not empty: a, b = q(0, 0.08, 0.206), q(0, 0.5, 0.206); m.beam(a, b, 0.13, 0.01, "paint#c22d22@0.2", up=F.way(0, 1)); m.beam(b, q(0, 0.6, 0.206), 0.05, 0.01, IRON, up=F.way(0, 1))
    m.text("FIRE", (*F(0, 0.006), z + 0.8), 0.12, "paint#c22d22@0.2", 0.003, right=F.way(-1, 0), fit=min(w if side[1] else d, 0.42))


def bed(G, k, x, y, turn, cloth, i=0, set_=None, base=CARD):
    """A mattress of cardboard or straw, a blanket pushed aside, something for a pillow. Low enough to step on."""
    q = G.piece(k, x, y); z = q.z(x, y); p = G.kit.panel(G.id("bed"), "floor", "woodFloor", (x, y, z + 0.08), turn, 0, (1.95, 0.85, 0.16), max(k, 1), supports=q.name, need=0.4, set=set_); m = p.mesh((x, y, z), True)
    m.box((-0.99, -0.43, 0), (0.95, 0.42, 0.05), base, "z-"); m.box((-0.95, -0.4, 0.05), (0.95, 0.4, 0.13), HAY if set_ else SHEET, "z-")
    row = lambda u, e: [(u + e, v, 0.135 + 0.09 * math.sin(math.pi * (v + 0.42) / 0.84) + 0.02 * math.sin(7 * u + 5 * v + i)) for v in (-0.42, -0.25, -0.08, 0.08, 0.25, 0.42)]
    m.grid([row(u, 0.0) for u in (-0.96, -0.5, -0.05, 0.42)], cloth, (0, 0, 1)); m.tube((0.7, -0.3, 0.21), (0.7, 0.3, 0.21), 0.1, WOOL if i % 2 else RED, 8); return p


def camp(G, k, x, y, turn=0.0, note="behind the last bays"):
    """Where somebody without a home slept before all this: cardboard, a sleeping bag, a tarpaulin on a line, everything they own in a trolley."""
    F = lab.Frame(x, y, turn); bed(G, k, *F(0, 0.5), turn, "canvas#3f5a3c@0.35", 2); q = G.piece(k, *F(0, 0)); z = q.z(*F(0, 0)); m = q.mesh(k == len(G.Z) - 1)
    p, n = solid(G, "tarp", k, F(0.0, 1.35), (2.7, 0.08, 1.15), "woodPost", turn, "rail", health=30); p.props["surface"] = "cloth"; rows = [[(u, 0.02 + 0.05 * math.sin(3 * u + h) + 0.1 * (1.15 - h) * math.sin(5 * u), h) for u in (-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35)] for h in (1.15, 0.6, 0.03)]
    n.grid(rows, "canvas#37597a@0.4", (0, -1, 0)); n.grid(rows, "canvas#2f4c68@0.4", (0, 1, 0)); n.beam((-1.6, 0.02, 1.16), (1.6, 0.02, 1.16), 0.012, 0.012, ROPE, caps=False)
    for u, v, w, d, h, c in ((-1.35, 0.35, 0.42, 0.36, 0.3, CARD), (-1.4, 0.8, 0.34, 0.3, 0.22, CARD)): F.box(m, (u - w / 2, v - d / 2, z), (u + w / 2, v + d / 2, z + h), c, "z-")
    for i, (u, v, r, h, c) in enumerate(((0.95, -0.3, 0.04, 0.11, "paint#b9463a@0.3"), (0.75, -0.4, 0.035, 0.24, "paint#4f7f5c@0.1"), (-0.7, -0.3, 0.09, 0.07, STEEL), (-0.95, -0.42, 0.045, 0.12, "paint#c9b15a@0.3"))): m.tube((*F(u, v), z), (*F(u, v), z + h), r, c, 7)
    for u in (0.2, 0.36): F.box(m, (u, -0.42, z), (u + 0.1, -0.14, z + 0.09), "canvas#4a3a2c@0.5", "z-")  # a pair of shoes
    trolley(G, k, *F(1.75, 0.5), turn + 1.4, load=True); G.kit.place("Traces", "Sleeping place", (*F(0, -0.6), z), note)


# The king's men.

def lantern(m, at):
    x, y, z = at; m.tube((x, y, z), (x, y, z + 0.05), 0.07, IRONWORK, 7); m.tube((x, y, z + 0.05), (x, y, z + 0.2), 0.045, "paint#ffcf8a@0!0.9", 7, caps=False); m.tube((x, y, z + 0.2), (x, y, z + 0.25), 0.07, IRONWORK, 7, 0.03)


def horse(G, k, x, y, turn, coat, mane, cloth, tied=True):
    p, m = solid(G, "o.horse", k, (x, y), (1.9, 0.6, 1.6), "woodPost", turn, health=260, set_=SET); p.props["surface"] = "flesh"; m.figure("horse", (0, 0, 0), 0.0, coat); m.figure("mane", (0, 0, 0), 0.0, mane)
    if tied: m.tube((1.40, 0, 1.26), (1.75, 0, 1.06), 0.012, ROPE, 4, caps=False)
    for a, b in (((1.40, -0.075, 1.36), (1.40, 0.075, 1.36)), ((1.40, 0.075, 1.36), (1.13, 0.085, 1.74)), ((1.40, -0.075, 1.36), (1.13, -0.085, 1.74))): m.beam(a, b, 0.022, 0.012, "canvas#4a3020@0.3", caps=False)
    if cloth:
        arc = [(0.30 * math.sin(a), 1.19 + 0.318 * math.cos(a)) for a in [math.radians(-104 + 26 * j) for j in range(9)]]; m.grid([[(u, v * (1 + 0.1 * abs(u + 0.15)), h + 0.06 * (u + 0.15) ** 2) for v, h in arc] for u in (-0.62, -0.17, 0.28)], cloth, (0, 0, 1))


COATS = (("canvas#6a4530@0.3", "canvas#221a16@0.3", RED), ("canvas#8f8578@0.3", "canvas#4a443d@0.3", None), ("canvas#3a2a20@0.3", "canvas#1d1714@0.3", BLUECLOTH), ("canvas#7d5236@0.3", "canvas#c2a77c@0.3", None))


def straw(G, k, x0, y0, x1, y1, n=22, seed=0):
    for i in range(n):
        u, v, t = x0 + (x1 - x0) * roll("straw", i, seed), y0 + (y1 - y0) * roll(i, "straw", seed), 3 * roll("turn", i, seed); q = G.surface(k, u, v)
        if q.gap(u, v) > 0: continue
        c, s = 0.55 * math.cos(t), 0.55 * math.sin(t); f = lambda a, b: (a, b, q.z(a, b) + 0.018); q.mesh(k == len(G.Z) - 1).face([f(u - c, v - s), f(u + s * 0.7, v - c * 0.7), f(u + c, v + s), f(u - s * 0.7, v + c * 0.7)], HAY, (0, 0, 1))


def bale(G, k, x, y, turn, two=True):
    p, m = solid(G, "o.hay", k, (x, y), (1.1, 1.0, 1.0 if two else 0.5), "woodFloor", turn, set_=SET)
    for z0, d in ((0, 0.0), (0.5, 0.05))[:2 if two else 1]: m.box((-0.55 + d, -0.5, z0), (0.52 + d, 0.48 - d, z0 + 0.49), HAY, "z-"); [m.box((-0.56 + d, v - 0.01, z0), (0.53 + d, v + 0.01, z0 + 0.5), ROPE, "z-") for v in (-0.2, 0.2)]


def stable(G, k, F, n=4, note=""):
    """Horses side by side, heads to a pole on trestles, which stands at v = 0 of the frame; they stand at v < 0."""
    w = 1.75 * n; p, m = solid(G, "o.tether", k, F(0, 0), (w, 0.3, 1.1), "woodPost", F.angle, set_=SET); m.tube((-w / 2, 0, 1.02), (w / 2, 0, 1.02), 0.055, TIMBER, 7)
    for i in range(3):
        u = (i - 1) * (w / 2 - 0.2)
        for s in (-1, 1): m.beam((u, 0, 1.06), (u, s * 0.32, 0), 0.08, 0.05, TIMBER, caps=False)
    for i in range(n): u = -w / 2 + 1.75 * (i + 0.5); horse(G, k, *F(u, -2.2 + 0.1 * math.sin(i * 2.3)), F.angle + math.pi / 2 + 0.05 * math.sin(i * 1.7), *COATS[i % 4])
    a, b = F(-w / 2 - 0.4, -3.8), F(w / 2 + 0.4, 0.9); straw(G, k, min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1]), 9 * n, k)
    p, m = solid(G, "o.trough", k, F(-w / 2 - 1.3, 0.2), (1.5, 0.75, 0.55), "metalSheet", F.angle + 0.1, set_=SET); m.box((-0.75, -0.37, 0), (0.75, 0.37, 0.46), "paint#2456a0@0.3", "z-"); m.box((-0.7, -0.32, 0.46), (0.7, 0.32, 0.465), "granite#27414a@0", "z- x- x+ y- y+")
    for u in (-0.75, 0.75): m.box((u - 0.04, -0.4, 0.4), (u + 0.04, 0.4, 0.55), "paint#2456a0@0.3")
    bale(G, k, *F(w / 2 + 1.2, 0.2), F.angle + 0.2); bale(G, k, *F(w / 2 + 1.35, 1.45), F.angle - 0.1, False); lantern(m, (0.0, 0.0, 0.47)); z = G.height(k, *F(0, 0)); G.kit.light((*F(-w / 2 - 1.3, 0.2), z + 1.2), FLAME, 480, 11, SET); G.kit.light((*F(w / 2 - 0.5, 0.3), z + 1.9), FLAME, 420, 10, SET)
    G.kit.place("Occupation: set `occupied`", "Horses", (*F(0, -2.2), z), note or f"{n}, tied to a pole; trough and hay beside them")


def sacks(G, k, x, y, turn, long=2.6, rows=4):
    import heraldry
    RING = [(-0.5, 0.0), (-0.3, 0.5), (0.3, 0.5), (0.5, 0.0), (0.3, -0.5), (-0.3, -0.5)]; h = 0.26 * rows; p, m = solid(G, "o.sacks", k, (x, y), (long, 0.5, h), "concrete", turn, health=700, set_=SET); n = round(long / 0.65)
    for r in range(rows):
        s = 0.5 if r % 2 else 0.0
        for i in range(n + (1 if s else 0)): a, b = max(-long / 2, -long / 2 + (i - s) * long / n), min(long / 2, -long / 2 + (i + 1 - s) * long / n); heraldry.sack(m, a, b, 0.46, 0.26 * (r + 0.5), 0.26, RING, ("canvas#9a8a68@0.45", "canvas#a39c8c@0.4", "canvas#8b7c5d@0.5")[(i * 5 + r * 3) % 3])


def brazier(G, k, x, y, candela=700):
    p, m = solid(G, "o.brazier", k, (x, y), (0.6, 0.6, 0.9), set_=SET); m.tube((0, 0, 0.05), (0, 0, 0.86), 0.29, "rust#6e4028@0.3", 11, caps=False); m.lathe([(0.27, 0.78), (0.15, 0.84), (0.0, 0.86)], (0, 0, 0), "charred#ff7a2a@0.2!0.7", 9); m.lathe([(0.27, 0.86), (0.27, 0.05)], (0, 0, 0), CHAR, 11); G.kit.light((x, y, G.height(k, x, y) + 1.4), FLAME, candela, 12, SET, flicker=0.3)


def crate(G, k, x, y, turn=0.2, light=False):
    p, m = solid(G, "o.crate", k, (x, y), (0.6, 0.5, 0.5), "woodFloor", turn, set_=SET); m.box((-0.3, -0.25, 0), (0.3, 0.25, 0.5), TIMBER, "z-"); [m.box((-0.31, -0.26, h), (0.31, 0.26, h + 0.06), "planks#5f452c@0.5", "") for h in (0.06, 0.38)]
    if light: lantern(m, (0, 0, 0.5)); G.kit.light((x, y, G.height(k, x, y) + 1.0), FLAME, 380, 10, SET)


def stakes(G, k, x, y, turn, long=2.6):
    """Sharpened posts on a beam: a truck goes round or through, a man climbs."""
    p, m = solid(G, "o.stakes", k, (x, y), (long, 0.8, 1.05), "woodPost", turn, health=220, set_=SET); m.beam((-long / 2, 0, 0.55), (long / 2, 0, 0.55), 0.14, 0.14, TIMBER); n = round(long / 0.42)
    for i in range(n): u, s = -long / 2 + 0.2 + (long - 0.4) * i / (n - 1), 1 if i % 2 else -1; m.beam((u, -s * 0.42, 0.0), (u, s * 0.5, 1.12), 0.08, 0.08, "lumber#b08a5b@0.35", caps=False)


def lookout(G, k, F, note="", banner=True):
    """A post behind sacks that looks along +v of its frame: spyglass, arrows, fire, a banner."""
    sacks(G, k, *F(-1.5, 1.7), F.angle, 2.6); sacks(G, k, *F(2.1, 1.7), F.angle, 1.95); sacks(G, k, *F(3.42, 0.36), F.angle + math.pi / 2, 1.95, 3)
    p, m = solid(G, "o.spyglass", k, F(0.45, 1.2), (0.5, 0.5, 1.4), "woodPost", F.angle, "rail", health=60, set_=SET); q = lambda v: (v[0], v[1], v[2])
    for i in range(3): a = 0.4 + 2.1 * i; m.beam((0, 0, 1.32), (0.45 * math.cos(a), 0.45 * math.sin(a), 0), 0.035, 0.035, TIMBER, caps=False)
    m.tube((0.0, -0.35, 1.45), (0.0, 0.1, 1.42), 0.035, "paint#c9a24a@0.2", 8); m.tube((0.0, 0.1, 1.42), (0.0, 0.6, 1.39), 0.05, "canvas#3a2618@0.3", 8); m.tube((0.0, 0.6, 1.39), (0.0, 0.66, 1.387), 0.055, "paint#c9a24a@0.2", 8)
    brazier(G, k, *F(-1.6, -0.4)); crate(G, k, *F(1.9, -0.6), F.angle + 0.3, True); p, m = solid(G, "o.arrows", k, F(-0.6, 0.9), (1.2, 0.5, 0.55), "woodFloor", F.angle + 0.1, set_=SET); m.box((-0.6, -0.25, 0), (0.6, 0.25, 0.5), TIMBER, "z- z+"); m.box((-0.56, -0.21, 0.3), (0.56, 0.21, 0.32), CHAR, "z- x- x+ y- y+"); [m.beam((-0.5 + 0.1 * i, -0.1 + 0.07 * (i % 4), 0.32), (-0.52 + 0.105 * i, -0.14 + 0.08 * (i % 4), 0.86), 0.02, 0.02, "lumber#b08a5b@0.3") for i in range(11)]
    if banner: flag(G, k, *F(3.35, 1.95), F.angle)
    G.kit.place("Occupation: set `occupied`", "Lookout", (*F(0.4, 0.4), G.height(k, *F(0, 0))), note or "behind sacks, with a spyglass and a fire")


def flag(G, k, x, y, turn, h=4.4):
    p, m = solid(G, "o.flag", k, (x, y), (0.3, 0.3, h), "woodPost", turn, "column", health=120, set_=SET); m.tube((0, 0, 0), (0, 0, h), 0.04, TIMBER, 7, 0.028); [m.beam((0, 0, 0.7), (0.5 * math.cos(a), 0.5 * math.sin(a), 0), 0.05, 0.05, TIMBER, caps=False) for a in (0.3, 2.4, 4.5)]
    for o in (1, -1): m.grid([[(0.05 + 0.42 * j, 0.012 * o + 0.09 * math.sin(1.9 * j + 0.4 * i), h - 0.1 - 0.5 * i - 0.03 * j * j) for j in range(4)] for i in range(4)], RED, (0, o, 0))
