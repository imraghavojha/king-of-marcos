"""What stands outdoors: pool deck, fences, sails, grills, courts, carports. Positions come from the 2024 aerial in world metres."""
import math
import random

from lib import M, Vector, text
from rooms import BLACK, CHROME, OAK, STEEL, TEAL, WALNUT, words

DARK, DECKING, COPING = "paint#2c2b2b", "concrete#dcc0a6@0.3", "ashlar#d9ccb4@0.3"
AQUA, WICKER, MULCH = "canvas#8fc3c4@0.15", "canvas#8d857b@0.3", "planks#4b3527@0.6"
SAIL, SAILGREY, GREEN, HEDGE = "canvas#33c3d2@0", "canvas#a8a199@0.2", "carpet#4a6436", "carpet#3f5630"


# The plants as part of the building. They go once the vegetation owner says that plants.json is in the live city.
OLD_PLANTS = True


def bed(b):
    import sys
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "models/vegetation"))
    from planting import Bed
    return Bed(b.info["origin"], b.info["yaw"], b.info["slug"])


def bush(m, x, y, z, r=0.5, c=HEDGE, n=7, seed=0, squash=0.85):
    r2 = random.Random(seed)
    m.ball((x, y, z + r * 0.55), r * 0.9, c, n, (1, 1, squash), 0.3, seed, True)
    for k in range(4):  # Smaller mounds break up the outline
        a = k * 1.7 + seed
        m.ball((x + math.cos(a) * r * 0.55, y + math.sin(a) * r * 0.55, z + r * r2.uniform(0.6, 1.05)), r * r2.uniform(0.34, 0.5), (c, "carpet#5a7040")[k % 2], 5, (1, 1, 0.8), 0.4, seed + k, True)


def hedge(m, a, b, z, w=0.7, h=0.8, seed=0):
    L = math.dist(a, b)
    n = max(2, round(L / 0.7))
    for i in range(n):
        t = (i + 0.5) / n
        bush(m, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z, h * 0.62, (HEDGE, "carpet#4c6438")[i % 2], 6, seed + i)


def grass_tuft(m, x, y, z, seed=0, c="paint#b29a5e@0.2"):
    r = random.Random(seed)
    for i in range(9):
        a, h, o = r.uniform(0, 6.28), r.uniform(0.5, 0.95), r.uniform(0.2, 0.5)
        q, s = math.cos(a), math.sin(a)
        for f in (1, -1):
            m.poly([(x - s * 0.03, y + q * 0.03, z), (x + s * 0.03, y - q * 0.03, z), (x + q * o, y + s * o, z + h)][::f], c)


def myrtle(m, x, y, z, seed=0, s=1.0):
    """Crape myrtle as it stands in December: bare vase of trunks, a few rust leaves and seed heads."""
    r = random.Random(seed)
    bark = "paint#94816c@0.4"
    for i in range(6):
        a = i * 1.05 + r.uniform(-.2, .2)
        p = (x + math.cos(a) * 0.12, y + math.sin(a) * 0.12, z)
        q = (x + math.cos(a) * 0.55 * s, y + math.sin(a) * 0.55 * s, z + 1.7 * s)
        m.rod(p, q, 0.045 * s, bark, 5, 0.03 * s, False)
        for j in range(4):
            b = a + r.uniform(-1, 1)
            e = (q[0] + math.cos(b) * r.uniform(.3, .9) * s, q[1] + math.sin(b) * r.uniform(.3, .9) * s, q[2] + r.uniform(.8, 1.7) * s)
            m.rod(q, e, 0.022 * s, bark, 4, 0.006, False)
            for k in range(3):
                    f = (e[0] + r.uniform(-.3, .3) * s, e[1] + r.uniform(-.3, .3) * s, e[2] + r.uniform(-.35, .2) * s)
                    m.ball(f, r.uniform(0.07, 0.12), ("carpet#6e4a34", "carpet#7d6040", "carpet#5c5238")[(i + j + k) % 3], 4, (1.2, 1.2, 0.6), 0.6, i * 7 + j + k)


def sago(m, x, y, z, s=1.0):
    m.rod((x, y, z), (x, y, z + 0.45 * s), 0.2 * s, "lumber#6b5440@0.5", 8, 0.17 * s)
    for i in range(14):
        a = i * 2.4
        t = 0.55 + (i % 3) * 0.22
        c, d = math.cos(a), math.sin(a)
        p = [(x, y, z + 0.45 * s), (x + c * 0.5 * s, y + d * 0.5 * s, z + (0.55 + t * 0.6) * s), (x + c * 1.0 * s, y + d * 1.0 * s, z + (0.3 + t * 0.55) * s)]
        for u, v, w0, w1 in ((p[0], p[1], 0.04, 0.12), (p[1], p[2], 0.12, 0.02)):
            quad = [(u[0] - d * w0, u[1] + c * w0, u[2]), (u[0] + d * w0, u[1] - c * w0, u[2]), (v[0] + d * w1, v[1] - c * w1, v[2]), (v[0] - d * w1, v[1] + c * w1, v[2])]
            m.poly(quad, "paint#3f6a34@0.1")
            m.poly(quad[::-1], "paint#355a2d@0.1")


def lounger(m):
    """Aqua sling on a wicker frame, 1.9 m long, head at the back."""
    for s in (-1, 1):
        for y0, y1, z0, z1 in ((0.75, 1.95, 0.32, 0.3), (0.1, 0.75, 0.75, 0.32)):
            m.rod((s * 0.31, y0, z0), (s * 0.31, y1, z1), 0.028, WICKER, 5)
        for y in (0.85, 1.7):
            m.rod((s * 0.3, y, 0.33), (s * 0.3, y + 0.1, 0), 0.02, DARK, 5, caps=False)
    m.solid([(-0.29, 0.74, 0.33), (0.29, 0.74, 0.33), (-0.29, 1.94, 0.31), (0.29, 1.94, 0.31), (-0.29, 0.74, 0.42), (0.29, 0.74, 0.42), (-0.29, 1.94, 0.39), (0.29, 1.94, 0.39)],
            [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], AQUA)
    m.solid([(-0.29, 0.08, 0.76), (0.29, 0.08, 0.76), (-0.29, 0.76, 0.33), (0.29, 0.76, 0.33), (-0.29, 0.12, 0.85), (0.29, 0.12, 0.85), (-0.29, 0.79, 0.42), (0.29, 0.79, 0.42)],
            [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], AQUA)
    m.rbox((-0.22, 0.12, 0.8), (0.22, 0.32, 0.93), 0.05, AQUA)


def adirondack(m, c="planks#6a5a4e@0.4"):
    for i in range(5):
        x = -0.24 + i * 0.12
        m.solid([(x - 0.05, 0.1, 0.3), (x + 0.05, 0.1, 0.3), (x - 0.05, -0.18, 1.0), (x + 0.05, -0.18, 1.0), (x - 0.05, 0.13, 0.3), (x + 0.05, 0.13, 0.3), (x - 0.05, -0.15, 1.0), (x + 0.05, -0.15, 1.0)],
                [(0, 1, 3, 2), (4, 5, 7, 6), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], c)
    m.box((-0.3, 0.1, 0.3), (0.3, 0.62, 0.34), c)
    for s in (-1, 1):
        m.box((s * 0.36 - 0.06, -0.05, 0.54), (s * 0.36 + 0.06, 0.68, 0.57), c)
        m.box((s * 0.34 - 0.03, 0.55, 0), (s * 0.34 + 0.03, 0.62, 0.54), c)
        m.box((s * 0.34 - 0.02, -0.1, 0.12), (s * 0.34 + 0.02, 0.55, 0.22), c)


def wicker_chair(m, tall=False):
    h = 0.72 if tall else 0.44
    for x in (-0.22, 0.22):
        for y in (0.05, 0.45):
            m.rod((x, y, 0), (x * 0.95, y, h), 0.02, DARK, 5, caps=False)
    m.box((-0.26, 0.0, h - 0.06), (0.26, 0.5, h), WICKER)
    m.box((-0.26, -0.02, h), (0.26, 0.04, h + 0.5), WICKER)
    m.box((-0.23, 0.05, h), (0.23, 0.48, h + 0.05), "canvas#5f8f92@0.2")


def grill(m):
    """Built-in gas grill, sits in a 0.92 m counter."""
    m.box((-0.42, 0.02, 0.84), (0.42, 0.68, 1.0), STEEL)
    pts, n = [], 7
    for x in (-0.42, 0.42):
        pts += [(x, 0.35 - 0.32 * math.cos(math.pi * i / (n - 1)), 1.0 + 0.27 * math.sin(math.pi * i / (n - 1))) for i in range(n)]
    faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)] + [tuple(range(n)), tuple(range(n, 2 * n))]
    m.solid(pts, faces, STEEL)
    m.rod((-0.3, 0.7, 1.08), (0.3, 0.7, 1.08), 0.014, CHROME, 6)
    for i in range(4):
        m.rod((-0.27 + i * 0.18, 0.68, 0.92), (-0.27 + i * 0.18, 0.72, 0.92), 0.03, BLACK, 8)
    m.box((-0.36, 0.65, 0.18), (0.36, 0.67, 0.74), STEEL)
    m.box((-0.01, 0.67, 0.2), (0.01, 0.675, 0.72), BLACK)


def dome_oven(m):
    for i in range(12):
        a, b = math.pi * i / 12, math.pi * (i + 1) / 12
        p = [(0.44 * math.cos(t), y, 0.94 + 0.46 * math.sin(t)) for t in (a, b) for y in (0.05, 0.68)]
        m.poly([p[0], p[1], p[3], p[2]], "paint#30353a")
    m.poly([(0.44 * math.cos(math.pi * i / 12), 0.68, 0.94 + 0.46 * math.sin(math.pi * i / 12)) for i in range(13)][::-1], STEEL)
    m.poly([(0.27 * math.cos(math.pi * i / 9), 0.69, 0.98 + 0.25 * math.sin(math.pi * i / 9)) for i in range(10)][::-1], "paint#141414")
    m.poly([(0.44 * math.cos(math.pi * i / 12), 0.05, 0.94 + 0.46 * math.sin(math.pi * i / 12)) for i in range(13)], STEEL)
    m.rod((0, 0.36, 1.38), (0, 0.36, 1.9), 0.07, CHROME, 10)
    m.rod((0, 0.36, 1.9), (0, 0.36, 1.98), 0.11, CHROME, 10)


def umbrella(m, c=SAIL):
    m.rod((0, 0, 0), (0, 0, 2.5), 0.025, DARK, 6)
    m.rod((0, 0, 0), (0, 0, 0.06), 0.28, DARK, 10)
    n = 8
    for i in range(n):
        a, b = math.tau * i / n, math.tau * (i + 1) / n
        t = [(0, 0, 2.62), (1.3 * math.cos(a), 1.3 * math.sin(a), 2.2), (1.3 * math.cos(b), 1.3 * math.sin(b), 2.2)]
        m.poly(t, c)
        m.poly([(p[0], p[1], p[2] - 0.015) for p in t[::-1]], c)


def boulder(m, r=0.6, seed=0):
    m.ball((0, 0, r * 0.34), r, "plaster#cfc3aa@0.45", 10, (1.35, 0.85, 0.62), 0.3, seed)


def bin_(m):
    m.rbox((-0.28, -0.28, 0), (0.28, 0.28, 0.85), 0.04, "paint#1f5a44@0.3")
    m.rbox((-0.3, -0.3, 0.85), (0.3, 0.3, 1.05), 0.12, "paint#1f5a44@0.3")
    m.box((-0.18, 0.301, 0.9), (0.18, 0.305, 0.99), BLACK)


def car(m, colour="paint#7e8488", seed=0):
    """A parked saloon, bonnet towards +y, 4.6 m long."""
    prof = [(-2.3, 0.3), (-2.3, 0.78), (-2.2, 0.98), (-1.5, 1.02), (-0.95, 1.42), (0.35, 1.44), (1.15, 1.0), (2.1, 0.86), (2.3, 0.66), (2.3, 0.3)]
    for s in (-1, 1):
        side = [(s * (0.9 if z < 1.03 else 0.72), y, z) for y, z in prof]
        m.poly(side if s < 0 else side[::-1], colour)
        glass = [(s * 0.83, -1.35, 1.05), (s * 0.735, -0.88, 1.37), (s * 0.735, 0.3, 1.38), (s * 0.83, 0.95, 1.05)]
        m.poly(glass if s < 0 else glass[::-1], "paint#15191d@0.1")
        for y in (-1.4, 1.45):
            m.rod((s * 0.7, y, 0.33), (s * 0.93, y, 0.33), 0.33, "paint#1a1a1b@0.5", 12)
            m.rod((s * 0.93, y, 0.33), (s * 0.935, y, 0.33), 0.2, STEEL, 10)
    for (a, za), (b, zb) in zip(prof, prof[1:]):
        w0, w1 = (0.9 if za < 1.03 else 0.72), (0.9 if zb < 1.03 else 0.72)
        window = (za, zb) in ((1.02, 1.42), (1.44, 1.0))
        q = [(w0, a, za), (-w0, a, za), (-w1, b, zb), (w1, b, zb)]
        m.poly(q[::-1] if True else q, "paint#15191d@0.1" if window else colour)
    for s in (-1, 1):
        m.box((s * 0.68 - 0.17, 2.29, 0.62), (s * 0.68 + 0.17, 2.31, 0.74), "paint#e8ecee@0")
        m.box((s * 0.68 - 0.17, -2.31, 0.72), (s * 0.68 + 0.17, -2.29, 0.86), "paint#8e1f1f@0")
    m.box((-0.5, 2.295, 0.34), (0.5, 2.31, 0.55), BLACK)


def stand(b, name, piece, x, y, turn=0.0, solid=None, on=None, z=None, build="woodFloor", **kw):
    """Puts a piece on the ground or the deck, as a panel of its own so nothing floats when the deck breaks."""
    h = b.ground(x, y) if z is None else z
    m = M().place(x, y, h, turn)
    piece(m, **kw)
    if solid:
        w, d0, d1, top = solid
        c, s = math.cos(turn), math.sin(turn)
        cx, cy = x - (d0 + d1) / 2 * s, y + (d0 + d1) / 2 * c
        inv = _pose((cx, cy, h + top / 2), turn).inverted()
        m.v = [inv @ v for v in m.v]
        return b.panel(name, m, (cx, cy, h + top / 2), turn, "partition", build, 0, [w, top, d1 - d0])
    return b.attach(name, m, on, inside=False)


def _pose(p, turn):
    from lib import Matrix
    return Matrix.pose(p, 0, turn)


def post(b, name, x, y, h, w=0.12, mat=DARK, build="steelColumn", low=None):
    z = (b.ground(x, y) if low is None else low) - 0.3
    m = M()
    H = (h - z) / 2
    m.box((-w / 2, -w / 2, -H), (w / 2, w / 2, H), mat, skip="b")
    return b.panel(name, m, (x, y, z + H), 0.0, "column", build, 0, [w, h - z, w])


def fence(b, name, pts, gaps=(), h=1.4, step=3.0, gap=0.125):
    """Black picket fence through points. `gaps` are (x, y, width) openings on it."""
    n = 0
    for a, c in zip(pts, pts[1:]):
        L = math.dist(a, c)
        u = ((c[0] - a[0]) / L, (c[1] - a[1]) / L)
        cuts = []
        for gx, gy, w in gaps:
            t = (gx - a[0]) * u[0] + (gy - a[1]) * u[1]
            off = abs(-(gx - a[0]) * u[1] + (gy - a[1]) * u[0])
            if off < 0.6 and -0.1 < t < L + 0.1:
                cuts.append((max(0, t - w / 2), min(L, t + w / 2)))
        at = 0.0
        for lo, hi in sorted(cuts) + [(L, L)]:
            k = max(1, math.ceil((lo - at) / step))
            for i in range(k):
                p, q = at + (lo - at) * i / k, at + (lo - at) * (i + 1) / k
                if q - p < 0.15:
                    continue
                P, Q = (a[0] + u[0] * p, a[1] + u[1] * p), (a[0] + u[0] * q, a[1] + u[1] * q)
                z = (b.ground(*P) + b.ground(*Q)) / 2
                b.rail(f"{name}.{n}", P, Q, z, 0, h, gap=gap)
                n += 1
            at = hi


def tall_fence(b, name, pts, gaps=(), h=3.0, step=3.4):
    """Black court fence. The mesh is drawn as wires 28 cm apart."""
    n = 0
    for a, c in zip(pts, pts[1:]):
        L = math.dist(a, c)
        u = ((c[0] - a[0]) / L, (c[1] - a[1]) / L)
        k = max(1, round(L / step))
        for i in range(k):
            P, Q = [(a[0] + u[0] * L * t, a[1] + u[1] * L * t) for t in (i / k, (i + 1) / k)]
            mid = ((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2)
            if any(math.dist(mid, g[:2]) < g[2] for g in gaps):
                continue
            z = min(b.ground(*P), b.ground(*Q))
            w = L / k / 2
            m = M()
            for x in (-w, w):
                m.box((x - 0.03, -0.03, -h / 2 - 0.2), (x + 0.03, 0.03, h / 2), DARK, skip="b")
            for y in (-h / 2 + 0.05, h / 2 - 0.03):
                m.box((-w, -0.02, y - 0.02), (w, 0.02, y + 0.02), DARK, skip="we")
            for f in (1, -1):
                for j in range(1, int(2 * w / 0.28)):
                    x = -w + j * 0.28
                    m.poly([(x + 0.004, 0.0, -h / 2), (x - 0.004, 0.0, -h / 2), (x - 0.004, 0.0, h / 2), (x + 0.004, 0.0, h / 2)][::f], DARK)
                for j in range(1, int(h / 0.28)):
                    y = -h / 2 + j * 0.28
                    m.poly([(w, 0.0, y - 0.004), (-w, 0.0, y - 0.004), (-w, 0.0, y + 0.004), (w, 0.0, y + 0.004)][::f], DARK)
            b.panel(f"{name}.{n}", m, (mid[0], mid[1], z + h / 2), math.atan2(u[1], u[0]), "rail", "railing", 0, [2 * w, h, 0.05])
            n += 1


def sail(b, name, pts, colour, sag=0.55):
    """A tensioned cloth between corner heights, with edges pulled in. Hangs on the first post given."""
    n = 7
    V = [Vector(p) for p in pts]
    c = sum(V[1:], V[0]) / len(V)
    m = M()
    if len(V) == 3:
        V = [V[0], V[1], V[2], V[2]]

    def at(u, v):
        p = (V[0] * (1 - u) + V[1] * u) * (1 - v) + (V[3] * (1 - u) + V[2] * u) * v
        e = 4 * max(u * (1 - u), v * (1 - v))
        pull = 0.16 * (1 - 16 * u * (1 - u) * v * (1 - v)) * e
        q = p + (c - p) * pull
        return (q[0], q[1], q[2] - sag * 16 * u * (1 - u) * v * (1 - v) * 0.6)
    for i in range(n):
        for j in range(n):
            q = [at(i / n, j / n), at((i + 1) / n, j / n), at((i + 1) / n, (j + 1) / n), at(i / n, (j + 1) / n)]
            q = [p for k, p in enumerate(q) if (Vector(p) - Vector(q[k - 1])).length > 1e-4]
            if len(q) < 3:
                continue
            up = (Vector(q[1]) - Vector(q[0])).cross(Vector(q[2]) - Vector(q[0]))[2] > 0
            m.poly(q if up else q[::-1], colour, True)
            m.poly([(p[0], p[1], p[2] - 0.012) for p in (q[::-1] if up else q)], colour, True)
    return m


def carport(b, name, a, c, width=5.4, set_=None):
    """White flat roof on steel posts along the line from a to c, given in the model's axes."""
    L = math.dist(a, c)
    u = ((c[0] - a[0]) / L, (c[1] - a[1]) / L)
    v = (-u[1], u[0])
    turn = math.atan2(u[1], u[0])
    n = max(1, round(L / 4.6))
    top = max(b.ground(a[0] + u[0] * L * t, a[1] + u[1] * L * t) for t in (0, 0.5, 1)) + 2.75
    names = []
    for i in range(n + 1):
        t = min(max(L * i / n, 0.25), L - 0.25)
        for s in (-1, 1):
            p = (a[0] + u[0] * t + v[0] * s * (width / 2 - 1.1), a[1] + u[1] * t + v[1] * s * (width / 2 - 1.1))
            post(b, f"{name}p{i}{s}", p[0], p[1], top - 0.16, 0.13, "paint#d8d5cc@0.4")
            names.append(p)
    for i in range(n):
        t = L * (i + 0.5) / n
        w, d = L / n / 2, width / 2
        m = M()
        m.box((-w, -d, -0.07), (w, d, 0.07), "seamMetal#e4e3dc@0.4")
        for y in (-d, d):
            m.box((-w, y - 0.04, -0.2), (w, y + 0.04, 0.08), "paint#d8d5cc@0.4", skip="we")
        b.panel(f"{name}r{i}", m, (a[0] + u[0] * t, a[1] + u[1] * t, top - 0.07), turn, "roof", "steelDeck", 1, [2 * w, 2 * d, 0.14], need=0.5)
    return names


def lamp_post(b, name, x, y, h=6.5, heads=2, turn=0.0, candela=2600):
    z = b.ground(x, y)
    m = M().place(x, y, 0, turn)
    for s in ((-1, 1) if heads > 1 else (1,)):
        m.box((min(0, s * 0.55), -0.04, z + h - 0.12), (max(0, s * 0.55), 0.04, z + h - 0.04), DARK)
        m.box((s * 0.75 - 0.27, -0.2, z + h - 0.16), (s * 0.75 + 0.27, 0.2, z + h - 0.04), DARK)
        m.box((s * 0.75 - 0.22, -0.15, z + h - 0.17), (s * 0.75 + 0.22, 0.15, z + h - 0.16), "paint#f2efe6")
    post(b, name, x, y, z + h, 0.12)
    b.attach(name + "h", m, name, inside=False)
    b.lamp(x, y, z + h - 0.25, candela, 0xffe6c4, 17, name, True, direction=(0, 0, -1), angle=1.15, softness=0.5, far=70)


def sign(m, words_, size, x, y, z, mat="paint#f3f1ea"):
    words(m, words_, size, x, y, z, mat)


def logo(m, x, y, z, s=1.0, mat="paint#f3f1ea"):
    """ARBO with its little sunburst, SAN MARCOS below."""
    words(m, "ARBO", 0.42 * s, x - 0.14 * s, y, z + 0.1 * s, mat)
    words(m, "SAN MARCOS", 0.16 * s, x - 0.02 * s, y, z - 0.17 * s, mat)
    for i in range(8):
        a = math.tau * i / 8
        c, d = math.cos(a), math.sin(a)
        X, Z = x + 0.5 * s, z + 0.1 * s
        pts = [(X + c * 0.05 * s - d * 0.013 * s, y, Z + d * 0.05 * s + c * 0.013 * s), (X + c * 0.05 * s + d * 0.013 * s, y, Z + d * 0.05 * s - c * 0.013 * s), (X + c * 0.14 * s, y, Z + d * 0.14 * s)]
        up = (Vector(pts[1]) - Vector(pts[0])).cross(Vector(pts[2]) - Vector(pts[0]))[1] > 0
        m.poly(pts if up else pts[::-1], mat)
