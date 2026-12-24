"""What builders leave standing about. Big things are panels, because people hide behind them; small ones are drawn on the floor."""
import math

from plan import *
from lab import Frame
from yard import solid, stack  # noqa: F401

PLASTIC, WRAP, PAPER, RED = "canvas#c9d4d6@0.1", "canvas#dfe3e2@0.1", "canvas#a5825a@0.2", "paint#b3261e@0.15"
WARM = "#ffd9a0"


def bucket(k, x, y, n=1, z=0.0, mat="paint#e4e2da@0.25"):
    m = floor(k, x, y)
    for i in range(n): u, v = x + 0.34 * i, y + 0.1 * (i % 2); m.tube((u, v, Z[k] + z), (u, v, Z[k] + z + 0.36), 0.13, mat if i % 3 else ORANGE, 9, 0.15); m.tube((u, v, Z[k] + z + 0.33), (u, v, Z[k] + z + 0.365), 0.16, mat, 9)


def cans(k, x, y, n=5):
    m = floor(k, x, y)
    for i in range(n): a = 2.4 * i; r = 0.13 * math.sqrt(i); u, v = x + r * math.cos(a) * 1.5, y + r * math.sin(a) * 1.5; m.tube((u, v, Z[k]), (u, v, Z[k] + 0.2), 0.085, STUD, 8); m.tube((u, v, Z[k] + 0.05), (u, v, Z[k] + 0.16), 0.087, ("paint#d9c49a", "paint#6b8f9c", "paint#b7bfb2")[i % 3], 8, caps=False)


def barrel(name, k, x, y, mat=BLUE, n=1, turn=0.0):
    F = Frame(x, y, turn)
    for i in range(n):
        p, m = solid(f"{name}.{i}", F(0.66 * i, 0), (0.58, 0.58, 0.9), turn=turn, k=k); m.tube((0, 0, 0), (0, 0, 0.88), 0.29, mat, 12)
        for z in (0.02, 0.44, 0.86): m.tube((0, 0, z - 0.015), (0, 0, z + 0.015), 0.305, mat, 12, caps=False)
        m.tube((0.15, 0, 0.88), (0.15, 0, 0.9), 0.035, DARK, 6)


def gangbox(name, k, x, y, turn, mat="paint#c9682a@0.25"):
    p, m = solid(name, (x, y), (1.5, 0.75, 0.95), turn=turn, k=k, health=500); m.box((-0.75, -0.37, 0.12), (0.75, 0.37, 0.66), mat); m.box((-0.76, -0.38, 0.68), (0.76, 0.38, 0.95), mat)
    for u in (-0.6, 0.6): m.box((u - 0.05, -0.3, 0), (u + 0.05, 0.3, 0.12), DARK, "z+")
    for u in (-0.4, 0.4): m.box((u - 0.05, 0.37, 0.56), (u + 0.05, 0.4, 0.76), STUD, "y-")
    m.box((-0.35, -0.371, 0.3), (0.35, -0.372, 0.5), "paint#efe9da@0.2", "z- z+ x- x+")


def cart(name, k, x, y, turn, load=0.9):
    """A drywall trolley, loaded."""
    p, m = solid(name, (x, y), (2.0, 0.8, 0.35 + load), "drywall", turn, k=k); m.box((-1.0, -0.35, 0.2), (1.0, 0.35, 0.27), DARK)
    for u in (-0.75, 0.75):
        for v in (-0.28, 0.28): m.tube((u, v - 0.03, 0.09), (u, v + 0.03, 0.09), 0.09, DARK, 8)
    n = 5
    for i in range(n): v = -0.26 + 0.075 * i; m.beam((-1.0, v, 0.27 + load / 2), (1.0 - 0.1 * (i % 2), v, 0.27 + load / 2), 0.05, load, (BOARD, "drywall#cdbfd6@0.1")[i > 2])
    for u in (-0.9, 0.9): m.beam((u, 0.16, 0.25), (u, 0.3, 0.45 + load), 0.04, 0.04, YELLOW)


def spool(name, k, x, y, r=0.55, mat=DARK, turn=0.0):
    p, m = solid(name, (x, y), (r * 1.7, 0.75, r * 2), "woodDoor", turn, k=k)
    for s in (-1, 1): m.tube((0, s * 0.33 - 0.03, r), (0, s * 0.33 + 0.03, r), r, OSB, 14)
    m.tube((0, -0.3, r), (0, 0.3, r), r * 0.72, mat, 12, caps=False); m.tube((0, -0.37, r), (0, 0.37, r), 0.06, DARK, 6)


def sawhorses(name, k, x, y, turn, top=PLY, stuff=True):
    """Two trestles and a sheet: the table every site has."""
    p, m = solid(name, (x, y), (2.4, 1.15, 0.86), "woodDoor", turn, k=k); m.box((-1.2, -0.58, 0.82), (1.2, 0.58, 0.86), top)
    for u in (-0.85, 0.85):
        m.box((u - 0.04, -0.5, 0.72), (u + 0.04, 0.5, 0.82), LUMBER)
        for v in (-0.42, 0.42):
            for s in (-1, 1): m.beam((u, v, 0.75), (u + s * 0.24, v * 1.15, 0), 0.04, 0.08, LUMBER, caps=False)
    if stuff:
        m.box((-0.3, -0.25, 0.86), (0.25, 0.2, 0.94), YELLOW); m.tube((0, -0.03, 1.02), (0, 0.0, 1.02), 0.13, STUD, 12); m.box((0.5, -0.4, 0.86), (0.95, -0.05, 0.875), "paint#e9ecef@0.05"); m.tube((-0.9, 0.3, 0.86), (-0.9, 0.3, 1.0), 0.05, RED, 8); m.beam((0.3, 0.42, 0.88), (1.1, 0.35, 0.88), 0.09, 0.04, LUMBER)


def ladder(k, x, y, turn, h=2.4, z=0.0):
    """A yellow step ladder. Nothing stops at it."""
    m = floor(k, x, y); F = Frame(x, y, turn); z += Z[k]
    for s in (-1, 1): m.beam(F(s * 0.3, -0.5, z), F(s * 0.2, 0, z + h), 0.03, 0.07, YELLOW, up=F.way(0, 1)); m.beam(F(s * 0.3, 0.55, z), F(s * 0.2, 0, z + h), 0.03, 0.05, YELLOW, up=F.way(0, 1))
    n = int(h / 0.3)
    for i in range(1, n): t = i / n; w = 0.3 - 0.1 * t; m.beam(F(-w, -0.5 * (1 - t), z + h * t), F(w, -0.5 * (1 - t), z + h * t), 0.08, 0.025, STUD, caps=False)
    a, b = F(-0.22, -0.08), F(0.22, 0.12); m.face([F(-0.22, -0.1, z + h), F(0.22, -0.1, z + h), F(0.22, 0.12, z + h), F(-0.22, 0.12, z + h)], RED, (0, 0, 1))


def tripod(k, x, y, turn, circuit, candela=1500, radius=13, set_=None):
    """Two floodlights on a stand, with a real lamp."""
    m = floor(k, x, y); F = Frame(x, y, turn); z = Z[k]; m.tube(F(0, 0, z + 0.5), F(0, 0, z + 1.85), 0.02, YELLOW, 6)
    for i in range(3): a = 2.1 * i; m.beam(F(0, 0, z + 0.7), F(0.5 * math.cos(a), 0.5 * math.sin(a), z), 0.025, 0.025, YELLOW, caps=False)
    m.beam(F(-0.3, 0, z + 1.85), F(0.3, 0, z + 1.85), 0.03, 0.03, YELLOW)
    for u in (-0.22, 0.22): F.box(m, (u - 0.13, -0.05, z + 1.76), (u + 0.13, 0.05, z + 1.98), DARK, "y+"); m.face([F(u - 0.12, 0.052, z + 1.77), F(u + 0.12, 0.052, z + 1.77), F(u + 0.12, 0.052, z + 1.97), F(u - 0.12, 0.052, z + 1.97)], "paint#fff2d2@0!0.9", F.way(0, 1))
    KIT.light(F(0, 0.35, z + 1.85), "#fff0d0", candela, radius, circuit)


def bulbs(k, pts, circuit, drop=0.5, lamp=2, candela=420, radius=10):
    """Caged bulbs on a sagging cable under the slab above. Every `lamp`-th one gives light."""
    n = 0
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b); m_ = max(1, round(L / 3.9)); q = [(a[0] + (b[0] - a[0]) * i / m_, a[1] + (b[1] - a[1]) * i / m_) for i in range(m_ + 1)]; top = (LOW if k == 7 and max(a[0], b[0]) < -19.2 else Z[k + 1]) - SLAB
        for p, r in zip(q, q[1:]):
            mid = ((p[0] + r[0]) / 2, (p[1] + r[1]) / 2); m = floor(k + 1, *mid) if k < 8 else floor(k, *mid)
            m.beam((*p, top - 0.03), (*mid, top - drop), 0.018, 0.018, ORANGE if k % 2 else DARK, caps=False); m.beam((*mid, top - drop), (*r, top - 0.03), 0.018, 0.018, ORANGE if k % 2 else DARK, caps=False)
            g = floor(k + 1, *mid, shown=True); g.lathe([(0.0, top - drop - 0.17), (0.045, top - drop - 0.13), (0.03, top - drop - 0.06)], (*mid, 0), "paint#ffe2ae@0!0.95", 5); m.tube((*mid, top - drop - 0.07), (*mid, top - drop + 0.02), 0.032, YELLOW, 6)
            if n % lamp == 0: KIT.light((*mid, top - drop - 0.3), WARM, candela, radius, circuit)
            n += 1


def run(k, a, b, step=3.8):
    """Splits a line under the slab above into lengths, each on the mesh of the slab over it."""
    L = math.dist(a, b); n = max(1, round(L / step))
    for i in range(n): p, q = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in (i / n, (i + 1) / n)]; yield i, n, p, q, floor(k + 1, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2)


def duct(k, a, b, w=0.6, h=0.42, drop=0.55, ends=(True, True), mat="steel#b4babd@0.12"):
    """Square sheet-metal duct on rods, with its flanges."""
    top = Z[k + 1] - SLAB; z = top - drop - h / 2; d = (b[0] - a[0], b[1] - a[1]); l = math.hypot(*d); s = (-d[1] / l, d[0] / l)
    for i, n, p, q, m in run(k, a, b, 1.9):
        m.beam((*p, z), (*q, z), w, h, mat, caps=False); e = (p[0] + d[0] / l * 0.05, p[1] + d[1] / l * 0.05); m.beam((*p, z), (*e, z), w + 0.07, h + 0.07, GALV)
        if i % 2 == 0:
            for o in (-1, 1): r = (p[0] + s[0] * o * (w / 2 + 0.05), p[1] + s[1] * o * (w / 2 + 0.05)); m.beam((*r, z - h / 2 - 0.05), (*r, top), 0.012, 0.012, DARK, up=(1, 0, 0), caps=False)
            m.beam((p[0] - s[0] * (w / 2 + 0.08), p[1] - s[1] * (w / 2 + 0.08), z - h / 2 - 0.05), (p[0] + s[0] * (w / 2 + 0.08), p[1] + s[1] * (w / 2 + 0.08), z - h / 2 - 0.05), 0.04, 0.03, GALV)
    for e, p, o in ((ends[0], a, -1), (ends[1], b, 1)):
        if e: m = floor(k + 1, p[0] - d[0] / l * o * 0.5, p[1] - d[1] / l * o * 0.5); m.beam((p[0] - d[0] / l * o * 0.01, p[1] - d[1] / l * o * 0.01, z), (p[0] + d[0] / l * o * 0.012, p[1] + d[1] / l * o * 0.012, z), w - 0.05, h - 0.05, PLASTIC if roll(k, *a, o) < 0.5 else DARK)


def pipe(k, a, b, r=0.05, drop=0.35, mat=RED, sides=7, hang=True):
    top = Z[k + 1] - SLAB
    for i, n, p, q, m in run(k, a, b):
        m.tube((*p, top - drop), (*q, top - drop), r, mat, sides, caps=False); m.tube((*p, top - drop), (p[0] + (q[0] - p[0]) * 0.03, p[1] + (q[1] - p[1]) * 0.03, top - drop), r * 1.3, mat, sides)
        if hang: m.beam((*p, top - drop), (*p, top), 0.01, 0.01, DARK, up=(1, 0, 0), caps=False)


def tray(k, a, b, w=0.4, drop=0.7, full=True):
    """A ladder tray, with the cables that are already in."""
    top = Z[k + 1] - SLAB; z = top - drop; d = (b[0] - a[0], b[1] - a[1]); l = math.hypot(*d); s = (-d[1] / l, d[0] / l); off = lambda p, o: (p[0] + s[0] * o, p[1] + s[1] * o)
    for i, n, p, q, m in run(k, a, b):
        for o in (-w / 2, w / 2): m.beam((*off(p, o), z), (*off(q, o), z), 0.02, 0.09, GALV, caps=False); m.beam((*off(p, o), z), (*off(p, o), top), 0.012, 0.012, DARK, up=(1, 0, 0), caps=False)
        for j in range(8): t = (j + 0.5) / 8; c = (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); e = (d[0] / l * 0.018, d[1] / l * 0.018); r = [(x + o * e[0], y + o * e[1], z - 0.03) for (x, y), o in ((off(c, -w / 2), -1), (off(c, w / 2), -1), (off(c, w / 2), 1), (off(c, -w / 2), 1))]; m.face(r, GALV, (0, 0, -1)); m.face(r, GALV, (0, 0, 1))
        if full:
            for j, mat in enumerate((DARK, "paint#2456a0", DARK, ORANGE)[:3 + i % 2]): m.beam((*off(p, -w / 3 + j * w / 5), z), (*off(q, -w / 3 + j * w / 5 + 0.02), z), 0.035, 0.035, mat, caps=False)


def lift_table(name, k, x, y, turn, up=1.1):
    """A scissor lift, parked under the duct it was hanging."""
    p, m = solid(name, (x, y), (1.9, 0.85, up + 0.15), turn=turn, k=k, health=700); O = "paint#2b6fb3@0.2"; m.box((-0.9, -0.38, 0.15), (0.9, 0.38, 0.5), O)
    for u in (-0.65, 0.65):
        for s in (-1, 1): m.tube((u, s * 0.36, 0.17), (u, s * 0.42, 0.17), 0.17, DARK, 10)
    n = max(1, round((up - 0.5) / 0.3)); h = (up - 0.55) / n
    for i in range(n):
        for s in (-0.3, 0.3): m.beam((-0.75, s, 0.5 + h * i), (0.75, s, 0.5 + h * (i + 1)), 0.05, 0.07, GALV); m.beam((0.75, s, 0.5 + h * i), (-0.75, s, 0.5 + h * (i + 1)), 0.05, 0.07, GALV)
    m.box((-0.95, -0.42, up - 0.02), (0.95, 0.42, up + 0.12), O)
    for u in (-0.92, 0, 0.92):
        for s in (-0.39, 0.39): m.box((u - 0.02, s - 0.02, up + 0.12), (u + 0.02, s + 0.02, up + 1.2), O, "z-")
    for z in (0.65, 1.2):
        for s in (-0.39, 0.39): m.box((-0.94, s - 0.02, up + z - 0.02), (0.94, s + 0.02, up + z + 0.02), O)
        for u in (-0.92, 0.92): m.box((u - 0.02, -0.39, up + z - 0.02), (u + 0.02, 0.39, up + z + 0.02), O)


def tower(name, k, x, y, turn, h=1.5):
    """A rolling scaffold with one deck: a step up to anything near it."""
    F = Frame(x, y, turn); deck = KIT.panel(f"{name}.deck", "floor", "woodFloor", (*F(0, 0), Z[k] + h - 0.04), turn, 0, (1.9, 0.95, 0.08), k + 1, supports=carriers(k, [(x, y)]), need=0.4); m = deck.mesh((x, y, Z[k]), True)
    for i in range(4): m.box((-0.94, -0.46 + 0.235 * i, h - 0.05), (0.94, -0.24 + 0.235 * i, h), PLY)
    for u in (-0.92, 0.92):
        for v in (-0.45, 0.45): m.tube((u, v, 0.14), (u, v, h + 0.95), 0.024, YELLOW, 6); m.tube((u, v - 0.03, 0.08), (u, v + 0.03, 0.08), 0.08, DARK, 8)
        for z in (0.35, 0.75, 1.12, h + 0.45, h + 0.92): m.beam((u, -0.45, z), (u, 0.45, z), 0.03, 0.03, YELLOW, caps=False)
    for v in (-0.45, 0.45): m.beam((-0.92, v, 0.3), (0.92, v, h - 0.1), 0.025, 0.025, GALV, caps=False)
    m.beam((-0.92, -0.45, h + 0.92), (0.92, -0.45, h + 0.92), 0.03, 0.03, YELLOW, caps=False)


def lengths(k, x, y, turn, mat=STUD, n=6, long=3.0, r=0.045):
    """Loose lengths of stud or pipe on the floor."""
    m = floor(k, x, y); F = Frame(x, y, turn)
    for i in range(n): a = (roll(k, x, i) - 0.5) * 0.14; v = (i - n / 2) * r * 2.4; m.beam(F(-long / 2 + 0.1 * roll(k, y, i), v, Z[k] + r + r * 2 * (i % 3 == 1)), F(long / 2, v + a, Z[k] + r + r * 2 * (i % 3 == 1)), r * 2, r * 2, mat)


def scraps(k, x, y, r=1.2, n=9, z=0.0):
    """Offcuts, dust and a flattened box."""
    m = floor(k, x, y)
    for i in range(n):
        a, q, t = roll(k, x, y, i) * 6.28, r * math.sqrt(roll(k, y, x, i)), roll(k, i, x) * 3; u, v = x + q * math.cos(a), y + q * math.sin(a); w, d = 0.08 + 0.3 * roll(i, x), 0.05 + 0.12 * roll(i, y); c, s = math.cos(t), math.sin(t); e = 0.012 + 0.004 * (i % 3)
        m.face([(u + c * p - s * o, v + s * p + c * o, Z[k] + z + e) for p, o in ((-w, -d), (w, -d), (w, d), (-w, d))], (BOARD, LUMBER, STUD, "paint#d8d2c4@0.3", PAPER)[i % 5], (0, 0, 1))


def crate(name, k, x, y, turn, glass=True, n=4):
    """Window units on an A-frame, waiting to go in."""
    p, m = solid(name, (x, y), (2.6, 1.0, 2.05), "woodDoor", turn, k=k); m.box((-1.3, -0.5, 0.05), (1.3, 0.5, 0.17), LUMBER)
    for u in (-1.15, 0, 1.15):
        for s in (-1, 1): m.beam((u, s * 0.46, 0.17), (u, s * 0.06, 2.0), 0.07, 0.09, LUMBER)
    for s in (-1, 1):
        for i in range(n if s > 0 else n - 2):
            o = s * (0.03 + 0.075 * i); f = lambda u, z: (u, s * (0.44 - 0.2 * z) + o - s * 0.0, z); q = [f(-1.1 + 0.05 * i, 0.2), f(1.1 - 0.04 * i, 0.2), f(1.1 - 0.04 * i, 1.85), f(-1.1 + 0.05 * i, 1.85)]
            m.face(q, "paint#5d7478@0.05" if glass else WRAP, (0, s, 0.2)); m.beam(q[0], q[1], 0.05, 0.06, BRONZE); m.beam(q[3], q[2], 0.05, 0.06, BRONZE); m.beam(q[0], q[3], 0.05, 0.06, BRONZE, up=(1, 0, 0)); m.beam(q[1], q[2], 0.05, 0.06, BRONZE, up=(1, 0, 0))


def mixer(name, k, x, y, turn):
    p, m = solid(name, (x, y), (1.2, 0.8, 1.25), turn=turn, k=k); m.lathe([(0.12, 0.45), (0.36, 0.6), (0.38, 0.95), (0.22, 1.25), (0.2, 1.24)], (0, 0, 0), ORANGE, 12); m.box((-0.5, -0.3, 0.1), (0.5, 0.3, 0.2), DARK); m.beam((-0.45, 0.35, 0.1), (-0.45, 0.0, 0.8), 0.06, 0.06, DARK); m.beam((0.45, 0.35, 0.1), (0.45, 0.0, 0.8), 0.06, 0.06, DARK)
    for s in (-1, 1): m.tube((-0.4, s * 0.34, 0.16), (-0.4, s * 0.4, 0.16), 0.16, DARK, 8)


def lockers(name, k, x, y, turn, n=5):
    p, m = solid(name, (x, y), (n * 0.38, 0.5, 1.85), turn=turn, k=k); w = n * 0.19; m.box((-w, -0.25, 0.02), (w, 0.23, 1.85), "paint#6e7f86@0.25", "z-")
    for i in range(n):
        u = -w + 0.38 * i; m.box((u + 0.01, 0.23, 0.08), (u + 0.37, 0.25, 1.8), ("paint#6e7f86@0.2", "paint#64757c@0.25", "paint#75868c@0.2")[i % 3], "y- z-"); m.box((u + 0.3, 0.25, 0.95), (u + 0.33, 0.27, 1.05), DARK, "y-")
        for j in range(3): m.box((u + 0.1, 0.25, 1.55 + 0.05 * j), (u + 0.28, 0.252, 1.57 + 0.05 * j), DARK, "y- x- x+ z- z+")


def bench(k, x, y, turn, long=2.0, mat=PLY):
    """A plank on two blocks."""
    m = floor(k, x, y); F = Frame(x, y, turn); F.box(m, (-long / 2, -0.15, Z[k] + 0.4), (long / 2, 0.15, Z[k] + 0.45), mat)
    for u in (-long * 0.36, long * 0.36): F.box(m, (u - 0.1, -0.19, Z[k]), (u + 0.1, 0.19, Z[k] + 0.4), "block#a9a49a@0.2", "z-")


def wrapped(name, k, x, y, turn, size=(1.8, 1.0, 1.3), set_=None):
    """Something new under plastic: seats, fittings, a machine nobody has started yet."""
    w, d, h = size; p, m = solid(name, (x, y), size, "woodDoor", turn, k=k, set_=set_); a, b = w / 2, d / 2; e = 0.12
    low, high = [(-a, -b), (a, -b), (a, b), (-a, b)], [(-a + e, -b + e), (a - e, -b + e * 1.4), (a - e * 1.6, b - e), (-a + e, b - e * 1.2)]
    m.face([(*q, h) for q in high], WRAP, (0, 0, 1))
    for i in range(4): j = (i + 1) % 4; m.quad((*low[i], 0), (*low[j], 0), (*high[j], h), (*high[i], h), PLASTIC if i % 2 else WRAP, (low[i][0] + low[j][0], low[i][1] + low[j][1], 0.2))
    m.beam((-a + 0.05, -b - 0.01, h * 0.5), (a - 0.05, -b - 0.01, h * 0.5), 0.03, 0.07, "paint#2f7fc4@0.1")


def machine(name, k, x, y, turn, size, mat, build="metalSheet", grille=True, feet=True, z=None):
    """A plant-room box: air handler, switchboard, chiller."""
    w, d, h = size; p, m = solid(name, (x, y), size, build, turn, k=k, health=900); a, b = w / 2, d / 2; m.box((-a, -b, 0), (a, b, 0.12), CONC, "z-") if feet else None; m.box((-a + 0.04, -b + 0.04, 0.12 if feet else 0), (a - 0.04, b - 0.04, h), mat, "z-"); n = max(1, round(w / 0.95))
    for i in range(n):
        u0, u1 = -a + 0.1 + (w - 0.2) * i / n, -a + 0.1 + (w - 0.2) * (i + 1) / n
        for s in (-1, 1):
            y_ = s * (b - 0.036); m.upright([(u0 + 0.02, 0.22), (u0 + 0.035, 0.22), (u0 + 0.035, h - 0.08), (u0 + 0.02, h - 0.08)], y_, DARK, s)
            if grille and i % 2 == 0:
                for j in range(6): v = h * 0.45 + j * 0.09; m.upright([(u0 + 0.12, v), (u1 - 0.1, v), (u1 - 0.1, v + 0.045), (u0 + 0.12, v + 0.045)], y_, DARK, s)
            else: m.upright([(u1 - 0.14, h * 0.5), (u1 - 0.1, h * 0.5), (u1 - 0.1, h * 0.5 + 0.16), (u1 - 0.14, h * 0.5 + 0.16)], y_ + s * 0.002, STUD, s)
    return p, m


def tank(name, k, x, y, r=0.6, h=2.1, mat="paint#8c9296@0.2"):
    p, m = solid(name, (x, y), (r * 1.7, r * 1.7, h), k=k, health=800); m.lathe([(r * 0.3, 0.2), (r, 0.4), (r, h - 0.25), (r * 0.35, h - 0.03), (0.0, h)], (0, 0, 0), mat, 14); m.tube((0, 0, h - 0.05), (0, 0, h + 0.4), 0.06, mat, 7, caps=False)
    for i in range(3): a = 2.1 * i; m.tube((r * 0.7 * math.cos(a), r * 0.7 * math.sin(a), 0), (r * 0.7 * math.cos(a), r * 0.7 * math.sin(a), 0.45), 0.05, DARK, 6)
    for z in (0.75, h - 0.6): m.tube((0, 0, z - 0.025), (0, 0, z + 0.025), r + 0.012, STUD, 14, caps=False)


def pump(name, k, x, y, turn, mat="paint#2456a0@0.2"):
    p, m = solid(name, (x, y), (1.5, 0.7, 0.95), turn=turn, k=k, health=700); m.box((-0.75, -0.35, 0), (0.75, 0.35, 0.2), CONC, "z-"); m.tube((-0.65, 0, 0.55), (0.1, 0, 0.55), 0.22, mat, 10); m.tube((0.2, 0, 0.55), (0.5, 0, 0.55), 0.3, mat, 12); m.tube((0.35, 0, 0.8), (0.35, 0, 1.3), 0.09, mat, 8); m.tube((0.5, 0, 0.55), (0.72, 0, 0.55), 0.09, mat, 8)
    for i in range(5): m.tube((-0.6 + i * 0.13, 0, 0.55), (-0.57 + i * 0.13, 0, 0.55), 0.24, mat, 10)
