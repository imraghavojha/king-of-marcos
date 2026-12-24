"""Rooms every hall has: laundry, boilers, bicycles, workshop, mail room, music room, study, sitting rooms. Each takes a `dorm.Nook`."""
import math

import plant as pl
import signs
from dorm import BLANKET, CLOTHS, SET, WARM, Turned, library, seat, spears, washers
from modern import carton, damp, fridge, kitchen, plant_pot, sofa
from parish import low_table, piano
from plant import BLACK, BRASS, IRON, PAPER, RED, STEEL, WHITE, WOOD
from shell import rnd
from shops import papers
from stop import bicycle
FLAME, MAROON = "paint#ffd692@0!1.7", "planks#4f1f22@0.3"

PI = math.pi


def fountain(b, at, face, z):
    """A steel water fountain on a wall."""
    t = Turned(b.on(at[0] + face[0] * 0.5, at[1] + face[1] * 0.5, z), (*at, z), math.atan2(face[1], face[0])); t.box((0, -0.22, 0.72), (0.3, 0.22, 0.95), STEEL); t.box((0.02, -0.18, 0.95), (0.27, 0.18, 0.955), "paint#5f6568@0.1", "z-"); t.box((0, -0.22, 0.95), (0.05, 0.22, 1.25), STEEL); pl.pipe(t, [(0.06, 0.12, 0.95), (0.06, 0.12, 1.02), (0.12, 0.12, 1.04)], 0.01, STEEL, 6, joints=False)


def wash(n): n.dorm.washroom(n, 3, 3, 2, 1)


def entry(n, seed=0):
    """A room one only walks through: a mat, a bench against one wall, hooks, a board with what is still lost."""
    m = n.on(n.w / 2, n.deep / 2); a, c = n.P(n.w / 2 - 0.6, n.deep - 1.75, 0), n.P(n.w / 2 + 0.6, n.deep - 0.85, 0); n.deep > 4 and m.box((min(a[0], c[0]), min(a[1], c[1]), n.z), (max(a[0], c[0]), max(a[1], c[1]), n.z + 0.012), "carpet#3d3a36@0.6", "z-")
    n.put("bench", 0.27, n.deep * 0.45, min(2.2, n.deep - 1.4), 0.4, 0.46, (1, 0), low_table); a, c = n.P(0.03, n.deep * 0.45 - 0.9, 1.65), n.P(0.03, n.deep * 0.45 + 0.9, 1.65); m.beam(a, c, 0.03, 0.11, WOOD); f = n.way((1, 0))
    for i in range(6): p = [q + (r - q) * (i + 0.5) / 6 for q, r in zip(a, c)]; m.tube((p[0], p[1], p[2]), (p[0] + f[0] * 0.1, p[1] + f[1] * 0.1, p[2] + 0.03), 0.009, STEEL, 5); (i * 3 + seed) % 5 < 2 and m.lathe([(0.02, 0), (0.1, -0.12), (0.15, -0.62), (0.13, -0.64), (0, -0.55)], (p[0] + f[0] * 0.12, p[1] + f[1] * 0.12, p[2]), CLOTHS[(i + seed) % 6], 9)
    n.poster(n.w, n.deep * 0.35, (-1, 0), (seed + 1) % 6); n.poster(n.w, n.deep * 0.35 + 0.75, (-1, 0), (seed + 4) % 6, 0.4, 0.5, 1.35)
    if n.deep > 4:
        x, y = n.T(n.w - 0.03, n.deep * 0.75); q, _, r = signs.frame(m, x, y, n.z + 1.2, n.way((-1, 0)), 0.9, 0.6, "planks#7a5a3a@0.2", "paint#b98f5f@0.3", 0.02); m.text(("LOST", "FOUND", "NOTES")[seed % 3], q(0, 0.46, 0.002), 0.08, BLACK, 0.001, right=r, fit=0.7); g = rnd(seed + 3)
        for i in range(5): u, v = -0.36 + 0.15 * i, 0.08 + 0.18 * next(g); m.face([q(u, v, 0.003), q(u + 0.12, v, 0.003), q(u + 0.12, v + 0.15, 0.003), q(u, v + 0.15, 0.003)], (PAPER, "paint#e9d27a@0.1", "paint#a9c8d2@0.1")[(i + seed) % 3], (*n.way((-1, 0)), 0))
        x, y, z = n.P(n.w - 0.3, n.deep - 0.5); m.lathe([(0.12, 0), (0.14, 0.5), (0.12, 0.5), (0.1, 0.05), (0, 0.05)], (x, y, z), "paint#4d5b57@0.3", 12); [m.tube((x + 0.04 * i, y, z + 0.06), (x + 0.09 * i, y + 0.05, z + 0.85), 0.02, (BLACK, RED, "paint#2f5a6a@0.2")[i + 1], 6) for i in (-1, 0, 1)]
    n.dorm.ceiling(n)


def larder(n):
    """The hall kitchen, without a window: a counter along the end, a fridge, what the last ones cooked."""
    n.put("counter", n.w / 2, n.deep - 0.32, n.w - 0.9, 0.62, 0.92, (0, -1), kitchen(True, 0.5, -0.8)); n.put("fridge", n.w - 0.36, 2.9, 0.72, 0.68, 1.75, (-1, 0), fridge()); n.put("table", 0.42, 3.0, 1.6, 0.75, 0.74, (1, 0), low_table); m = n.on(1, 3)
    for i in range(3): x, y, z = n.P(0.4, 2.5 + i * 0.45, 0.74); m.lathe([(0.09, 0), (0.1, 0.02), (0.02, 0.01), (0, 0.01)], (x, y, z), ("paint#d8d4c6@0.15", "paint#7f9fa8@0.15")[i % 2], 12)
    x, y, z = n.P(0.3, 3.5, 0.74); carton(m, x, y, z, 0.3, 0.24, 0.2, 0.3); n.dorm.ceiling(n); n.poster(0, 1.7, (1, 0), 3)


def trunks(n):
    """Cases and boxes of those who went home, on racks, each with a paper label."""
    def rack(seed):
        def fill(m, w, d, h):
            q = -h / 2; [m.box((x - 0.02, y - 0.02, q), (x + 0.02, y + 0.02, h / 2), STEEL, "z-") for x in (-w / 2 + 0.02, 0, w / 2 - 0.02) for y in (-d / 2 + 0.02, d / 2 - 0.02)]; r = rnd(seed)
            for z in (0.12, 0.85, 1.55):
                m.box((-w / 2, -d / 2, q + z), (w / 2, d / 2, q + z + 0.03), WOOD); u = -w / 2 + 0.06
                while u < w / 2 - 0.45:
                    a, t = 0.4 + 0.25 * next(r), 0.3 + 0.28 * next(r)
                    if u + a > w / 2 - 0.05: break
                    if next(r) < 0.45: carton(m, u + a / 2, 0, q + z + 0.03, a - 0.04, 0.4, t, 0.05)
                    else: tone = CLOTHS[int(next(r) * 6)]; m.box((u, -0.2, q + z + 0.03), (u + a - 0.04, 0.2, q + z + 0.03 + t), tone, "z-"); [m.box((u + a * e - 0.02, -0.207, q + z + 0.03), (u + a * e + 0.02, 0.2, q + z + 0.037 + t), "canvas#3a2c22@0.4", "z-") for e in (0.22, 0.7)]; m.box((u + a * 0.38, -0.21, q + z + 0.03 + t * 0.5), (u + a * 0.58, -0.2, q + z + 0.03 + t * 0.75), PAPER, "y+")
                    u += a
        return fill
    n.put("rack1", n.w - 0.3, n.deep * 0.56, 3.6, 0.55, 2.1, (-1, 0), rack(5), build="steelDeck"); n.put("rack2", 0.3, n.deep * 0.68, 2.6, 0.55, 2.1, (1, 0), rack(11), build="steelDeck"); n.dorm.ceiling(n)
    m = n.on(1.6, 4.4); [carton(m, *n.P(1.3 + 0.55 * i, n.deep - 0.4), 0.5, 0.4, 0.36, 0.1 * i) for i in range(2)]


def post(n):
    """The mail room: pigeonholes with a few letters, parcels that nobody fetched."""
    def holes(m, w, d, h):
        q = -h / 2; m.box((-w / 2, 0, q), (w / 2, d / 2, h / 2), "planks#7a4f34@0.25", "z-"); nx, nz = 12, 7; r = rnd(9); e, f = w / nx, (h - 0.8) / nz; m.box((-w / 2, -d / 2, q), (w / 2, 0, q + 0.78), "planks#7a4f34@0.25", "z- y+")
        for i in range(nx + 1): m.box((-w / 2 + i * e - 0.008, -d / 2, q + 0.78), (-w / 2 + i * e + 0.008, 0, h / 2), "planks#8f6242@0.2", "y+ z-")
        for j in range(nz + 1): m.box((-w / 2, -d / 2, q + 0.78 + j * f - 0.008), (w / 2, 0, q + 0.786 + j * f), "planks#8f6242@0.2", "y+")
        for i in range(nx):
            for j in range(nz):
                if next(r) < 0.3: x, z = -w / 2 + (i + 0.5) * e, q + 0.79 + j * f; m.beam((x - 0.05, -d / 2 + 0.05, z + 0.01), (x + 0.04, -d / 2 + 0.05, z + 0.1), 0.18, 0.012, (PAPER, "paint#c9b48a@0.1", "paint#b9ccd0@0.1")[(i + j) % 3], up=(0, 0, 1))
    n.put("holes", n.w - 0.2, n.deep * 0.5, 3.2, 0.36, 2.0, (-1, 0), holes)
    def counter(m, w, d, h): m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2 - 0.04), "planks#7a4f34@0.25", "z-"); m.box((-w / 2 - 0.03, -d / 2 - 0.03, h / 2 - 0.04), (w / 2 + 0.03, d / 2 + 0.03, h / 2), MAROON); papers(m, -0.4, 0, h / 2, 5, 5); carton(m, 0.45, 0.05, h / 2, 0.42, 0.3, 0.26, 0.2); carton(m, 0.42, 0.05, h / 2 + 0.26, 0.3, 0.22, 0.14, -0.1)
    n.put("counter", 0.5, n.deep - 1.2, 1.9, 0.6, 1.0, (1, 0), counter); m = n.on(1.5, 4.6); [carton(m, *n.P(1.35 + 0.5 * (i % 3) + 0.1 * (i // 3), n.deep - 0.4, 0.32 * (i // 3)), 0.44, 0.36, 0.32, 0.12 * i, i % 2 == 0) for i in range(5)]; n.dorm.ceiling(n); n.poster(0, 2.2, (1, 0), 4)


def music(n):
    dorm = n.dorm
    n.put("piano", 1.2, n.deep - 0.4, 1.5, 0.62, 1.2, (0, -1), piano); n.put("stool", 1.2, n.deep - 1.15, 0.7, 0.35, 0.48, (0, 1), low_table); m = n.on(2.5, 3)
    for i in range(6): x, y, z = n.P(3.0 + 0.62 * (i % 3), 2.2 + 1.1 * (i // 3)); seat(m, x, y, z, n.turn(0.25 * (i % 3 - 1)))
    for i in range(3): x, y, z = n.P(3.0 + 0.62 * i, 4.35); m.tube((x, y, z), (x, y, z + 1.05), 0.011, BLACK, 5); [m.tube((x + 0.2 * math.cos(a), y + 0.2 * math.sin(a), z), (x, y, z + 0.25), 0.009, BLACK, 4, caps=False) for a in (0.3, 2.4, 4.5)]; f = n.way((0, 1)); m.beam((x, y, z + 1.0), (x + f[0] * 0.08, y + f[1] * 0.08, z + 1.28), 0.42, 0.01, BLACK, up=(-f[0], -f[1], 0.3)); i == 1 and m.beam((x - f[0] * 0.01, y - f[1] * 0.01, z + 1.03), (x + f[0] * 0.06, y + f[1] * 0.06, z + 1.29), 0.32, 0.008, PAPER, up=(-f[0], -f[1], 0.3))
    n.put("shelf", n.w - 0.2, 1.4, 1.5, 0.34, 1.7, (-1, 0), library(12, 4)); dorm.ceiling(n); n.poster(n.w, 3.6, (-1, 0), 1); n.poster(0, 3.4, (1, 0), 4)


def lounge(n):
    """The floor's sitting room: a sofa, a dead screen, a board game broken off."""
    dorm = n.dorm
    n.put("sofa", 0.5, 3.2, 2.1, 0.9, 0.46, (1, 0), sofa("canvas#6a3230@0.45", 3)); n.put("table", 1.75, 3.2, 1.1, 0.6, 0.42, (1, 0), low_table); n.put("case", n.w - 0.2, 4.4, 1.6, 0.34, 1.7, (-1, 0), library(20, 4))
    def screen(m, w, d, h): m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, -0.2), "planks#5f4030@0.3", "z-"); m.box((-0.62, 0.0, -0.1), (0.62, 0.05, 0.62), BLACK); m.box((-0.15, -0.02, -0.2), (0.15, 0.08, -0.1), BLACK); m.quad((-0.59, -0.003, -0.07), (0.59, -0.003, -0.07), (0.59, -0.003, 0.59), (-0.59, -0.003, 0.59), "paint#22282c@0.02", (0, -1, 0))
    n.put("screen", n.w - 0.3, 2.3, 1.5, 0.42, 1.0, (-1, 0), screen); m = n.on(1.75, 3.2); x, y, z = n.P(1.75, 3.2, 0.42); m.box((x - 0.2, y - 0.2, z), (x + 0.2, y + 0.2, z + 0.01), "paint#d9cfae@0.1", "z-"); [m.lathe([(0.012, 0), (0.008, 0.02), (0, 0.025)], (x - 0.15 + 0.075 * (i % 5), y - 0.13 + 0.11 * (i // 3), z + 0.01), (RED, WHITE, "paint#3e5d63@0.1")[i % 3], 6) for i in range(9)]
    dorm.ceiling(n); n.poster(0, 1.5, (1, 0), 0); plant_pot(dorm.b, *n.P(0.45, n.deep - 0.5), 1.4, 8)


def study(n):
    dorm = n.dorm
    for k, v in enumerate((1.75, 4.1)): n.put(f"table{k}", n.w / 2 + 0.6, v, 3.2, 0.95, 0.74, (0, -1), low_table)
    m = n.on(n.w / 2, 3)
    for k, v in enumerate((1.75, 4.1)):
        for i in range(3):
            for o in (-1, 1):
                if (i + k + (o > 0)) % 4: x, y, z = n.P(n.w / 2 - 0.4 + i, v + o * 0.78); seat(m, x, y, z, n.turn(0 if o < 0 else PI), False)
        for i in (0, 1): x, y, z = n.P(n.w / 2 - 0.1 + 1.5 * i, v, 0.74); m.lathe([(0.08, 0), (0.02, 0.03), (0.02, 0.3), (0, 0.3)], (x, y, z), BRASS, 9); m.box((x - 0.07, y - 0.17, z + 0.28), (x + 0.07, y + 0.17, z + 0.36), "paint#2f5a44@0.1!0.25"); (k == 0 or i) and papers(m, x + 0.25, y + 0.2, z, i + k, 3)
    n.put("case", n.w - 0.2, n.deep / 2, 3.0, 0.34, 1.95, (-1, 0), library(31)); dorm.ceiling(n); n.light(n.w / 2 + 0.6, 4.1, 1.5, 500, 6, "room")


def sitting(n):
    dorm = n.dorm
    n.put("sofa", 5.1, n.deep - 0.55, 2.1, 0.88, 0.46, (0, -1), sofa("canvas#59603f@0.45", 3)); n.put("sofa2", n.w - 0.5, 3.0, 1.6, 0.85, 0.46, (-1, 0), sofa("canvas#7a5a3a@0.45", 2)); n.put("table", 5.1, 3.6, 1.1, 0.65, 0.42, (0, -1), low_table); n.put("case", 0.2, 3.0, 2.2, 0.34, 1.7, (1, 0), library(44, 4)); dorm.ceiling(n); m = n.on(5.1, 3.6); x, y, z = n.P(5.1, 3.6, 0.42); papers(m, x, y, z, 3, 4); n.string([(0.6, n.deep - 0.03, 2.1), (3.2, n.deep - 0.03, 2.0), (n.w - 0.6, n.deep - 0.03, 2.15)], True); n.light(5.1, n.deep - 1.0, 1.8, 450, 6, "stay", "#ffc98a"); plant_pot(dorm.b, *n.P(n.w - 0.5, n.deep - 0.5), 1.5, 3)
    own = lambda name, *a: n.put(f"occ.{name}", *a, set_=SET); own("spears", 1.0, 0.35, 1.4, 0.45, 1.25, (0, 1), lambda q, w, d, h: spears(q, w, d, h, 7, 2.1)); own("chest", 3.6, 0.6, 1.0, 0.55, 0.55, (0, 1), lambda q, w, d, h: (q.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2 - 0.05), WOOD, "z-"), q.box((-w / 2 - 0.02, -d / 2 - 0.02, h / 2 - 0.08), (w / 2 + 0.02, d / 2 + 0.02, h / 2), WOOD), [q.box((x - 0.03, -d / 2 - 0.03, -h / 2), (x + 0.03, d / 2 + 0.03, h / 2 + 0.01), IRON, "z-") for x in (-0.3, 0.3)]))


def laundry(n):
    """Two rows of white washers back to back, dryers along the wall, a folding table, a sock line."""
    dorm = n.dorm
    m = n.on(n.w / 2, n.deep / 2); tone = "paint#ebeae4@0.2"
    for k, (v, f) in enumerate(((2.62, (0, -1)), (3.36, (0, 1)))): n.put(f"washers{k}", n.w / 2 + 0.45, v, 4.14, 0.7, 0.92, f, washers(6, tone, False, 3 + k), build="metalSheet")
    n.put("dryers", n.w / 2 - 0.05, n.deep - 0.4, 4.83, 0.76, 0.98, (0, -1), washers(7, tone, True, 5), build="metalSheet"); n.put("table", 0.4, 2.99, 1.3, 0.6, 0.86, (1, 0), low_table)
    for i in range(7): x, y, z = n.P(n.w / 2 - 0.05 - 2.07 + 0.69 * (i + 0.5) if i < 6 else 0.2, n.deep - 0.08, 1.3); i < 6 and m.tube((x, y, z), (x, y, n.top - 0.1), 0.055, "corrugated#b8bcbd@0.3", 8, caps=False)
    a, c = n.P(0.1, 2.99, 2.05), n.P(n.w - 0.1, 2.99, 2.05); m.beam(a, c, 0.006, 0.006, "paint#d8d2c0@0.2")
    for i in range(9): t = 0.1 + 0.09 * i; x, y, z = [p + (q - p) * t for p, q in zip(a, c)]; m.box((x - 0.01, y - 0.05, z - 0.3), (x + 0.01, y + 0.05, z), CLOTHS[(i * 5) % 6]); m.box((x - 0.01, y - 0.05, z - 0.36), (x + 0.01, y + 0.13, z - 0.27), CLOTHS[(i * 5) % 6])
    x, y = n.T(n.w / 2, 0.0); q, _, r = signs.frame(m, x, y, n.z + 1.35, n.way((0, 1)), 1.7, 0.7, "paint#7a2a30@0.2", "paint#efe6cf@0.1", 0.02); [m.text(t, q(0, 0.47 - 0.17 * i, 0.002), s_, BLACK, 0.001, right=r, fit=1.55) for i, (t, s_) in enumerate((("THIS MACHINE EATS SOCKS", 0.1), ("WASH 1.25   DRY 1.00", 0.08), ("COINS IN THE OFFICE", 0.07)))]
    for u, v in ((n.w / 2 - 1.2, 1.4), (n.w / 2 + 1.3, 1.4), (n.w / 2, 4.3)): x, y = n.T(u, v); dorm.b.lamp(x, y, n.top, 0.3, 1.2, "main", 900, 7, light=u != n.w / 2 + 1.3)
    basket(m, *n.P(1.1 + 0.6, 4.6), 2); basket(m, *n.P(n.w - 0.45, 0.6), 4)


def basket(m, x, y, z, seed): m.lathe([(0.2, 0), (0.27, 0.32), (0.25, 0.32), (0.19, 0.04), (0, 0.04)], (x, y, z), "paint#8fa9b5@0.2", 12); m.lathe([(0.23, 0.24), (0.14, 0.34), (0.05, 0.38), (0, 0.36)], (x, y, z), CLOTHS[seed % 6], 9)


def boilers(n):
    """Two boilers, a tank, pipes under the ceiling. The Commons stand against the outer wall."""
    def boiler(m, w, d, h): m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), "paint#7c8c8c@0.35", "z-"); m.box((-w / 2 + 0.08, -d / 2 - 0.02, -h / 2 + 0.2), (w / 2 - 0.08, -d / 2, 0.1), "paint#5b6a6a@0.35", "y+"); [pl.gauge(m, (x, -d / 2 - 0.03, h / 2 - 0.3), (0, -1, 0), 0.08, x) for x in (-0.2, 0.2)]; m.box((-0.12, -d / 2 - 0.03, -0.35), (0.12, -d / 2 - 0.02, -0.15), BLACK, "y+")
    for i in range(2): n.put(f"boiler{i}", 1.4 + 1.6 * i, n.deep - 0.75, 1.1, 1.2, 1.6, (0, -1), boiler, build="metalSheet")
    n.put("tank", n.w - 0.9, n.deep - 0.9, 1.2, 1.2, 1.9, (0, -1), lambda m, w, d, h: m.lathe([(0.58, 0), (0.6, 0.08), (0.6, h - 0.2), (0.4, h - 0.04), (0, h)], (0, 0, -h / 2), pl.LAG, 18), build="metalSheet"); m = n.on(3, 3)
    for i in range(2): pl.pipe(m, [n.P(1.4 + 1.6 * i, n.deep - 0.4, 1.6), n.P(1.4 + 1.6 * i, n.deep - 0.4, 2.6 - 0.2 * i), n.P(n.w - 0.9, n.deep - 0.4, 2.6 - 0.2 * i), n.P(n.w - 0.9, n.deep - 0.4, 1.8)], 0.06, pl.LAG, 8)
    pl.pipe(m, [n.P(0.3, 1.2, 2.7), n.P(n.w - 0.3, 1.2, 2.7)], 0.09, pl.LAG, 9, 2.0, False); pl.valve(m, n.P(n.w - 0.9, n.deep - 1.8 + 0.1, 1.2), 0.04, n.way((0, -1)) + (0,)); n.dorm.ceiling(n); m.tube(n.P(0.4, n.deep - 0.5, 0), n.P(0.4, n.deep - 0.5, 1.2), 0.02, WOOD, 6); pl.bucket(m, *n.P(0.38, 1.25)); damp(n.b, *n.P(0, 1.3, 1.9), n.way((1, 0)), 1.1, 1.5, 7, "e2ddd0")  # the old pipe drips where it goes into the wall


def bicycles(n):
    m = n.on(1.7, 3)
    for i, v in enumerate((2.3, 2.95, 3.6, 4.3)): bicycle(Turned(m, n.P(n.w - 1.0, v), n.turn(0)), 0, 0, ("paint#7a2a30@0.2", "paint#2f5a6a@0.2", "paint#3f5a3a@0.2", "paint#b08a3a@0.2")[i])
    n.dorm.ceiling(n); m.beam(n.P(n.w - 0.05, 1.9, 1.0), n.P(n.w - 0.05, 4.8, 1.0), 0.05, 0.05, STEEL); n.poster(0, 3.0, (1, 0), 5)


def shop(n):
    """The caretaker's workshop."""
    def bench(m, w, d, h):
        m.box((-w / 2, -d / 2, h / 2 - 0.07), (w / 2, d / 2, h / 2), pl.TOP); [m.box((x - 0.05, -d / 2 + 0.05, -h / 2), (x + 0.05, d / 2 - 0.05, h / 2 - 0.07), WOOD, "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1)]; m.box((-w / 2 + 0.1, -d / 2 + 0.1, -h / 2 + 0.2), (w / 2 - 0.1, d / 2, -h / 2 + 0.23), WOOD); m.box((0.5, -0.24, h / 2), (0.72, 0.0, h / 2 + 0.16), "paint#35506b@0.4", "z-"); m.tube((0.61, -0.36, h / 2 + 0.08), (0.61, -0.24, h / 2 + 0.08), 0.02, STEEL, 6); [m.lathe([(0.05, 0), (0.05, 0.12), (0, 0.12)], (-0.8 + 0.14 * i, 0.12, h / 2), (RED, "paint#c9a24a@0.2", STEEL)[i % 3], 8) for i in range(4)]
        m.box((-w / 2, d / 2 - 0.02, h / 2 + 0.25), (w / 2, d / 2, h / 2 + 1.0), "osb#b89a6a@0.3", "y+"); [m.beam((-w / 2 + 0.2 + 0.22 * i, d / 2 - 0.04, h / 2 + 0.85), (-w / 2 + 0.2 + 0.22 * i, d / 2 - 0.04, h / 2 + 0.6 - 0.05 * (i % 3)), 0.03 + 0.02 * (i % 2), 0.012, (STEEL, IRON, WOOD)[i % 3], up=(0, 1, 0)) for i in range(9)]
    n.put("bench", 0.4, n.deep / 2 + 0.3, 2.4, 0.66, 0.9, (1, 0), bench); m = n.on(2, 3); n.put("lock", n.w - 0.3, n.deep - 1.2, 1.2, 0.5, 1.9, (-1, 0), lambda q, w, d, h: (q.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), "paint#6b7a72@0.35", "z-"), [q.box((x - 0.27, -d / 2 - 0.01, -h / 2 + 0.05), (x + 0.27, -d / 2, h / 2 - 0.05), "paint#768679@0.35", "y+") for x in (-0.29, 0.29)]), build="metalSheet"); n.dorm.ceiling(n); [m.beam(n.P(n.w - 0.1, 2.0 + 0.2 * i, 0), n.P(n.w - 0.05, 2.0 + 0.2 * i, 2.2), 0.12, 0.03, pl.TOP) for i in range(4)]


def tennis(n):
    """Table tennis, and in the set `occupied` the army's kitchen stores."""
    dorm = n.dorm
    def table(m, w, d, h): m.box((-w / 2, -d / 2, h / 2 - 0.03), (w / 2, d / 2, h / 2), "paint#2f5a4a@0.2"); [m.box((x - 0.03, y - 0.03, -h / 2), (x + 0.03, y + 0.03, h / 2 - 0.03), STEEL, "z- z+") for x in (-w / 2 + 0.3, w / 2 - 0.3) for y in (-d / 2 + 0.2, d / 2 - 0.2)]; m.box((-0.005, -d / 2 - 0.1, h / 2), (0.005, d / 2 + 0.1, h / 2 + 0.15), "canvas#d8d6cc@0.3"); m.box((-w / 2, -0.01, h / 2), (w / 2, 0.01, h / 2 + 0.002), WHITE, "z-"); [m.box((a, c, h / 2), (e, f, h / 2 + 0.002), WHITE, "z-") for a, c, e, f in ((-w / 2, -d / 2, w / 2, -d / 2 + 0.02), (-w / 2, d / 2 - 0.02, w / 2, d / 2))]; [pl.disc(m, (x, y, h / 2 + 0.02), (0, 0, 1), 0.08, RED, 12) or m.box((x - 0.1 - 0.08, y - 0.014, h / 2 + 0.005), (x - 0.07, y + 0.014, h / 2 + 0.025), WOOD) for x, y in ((-0.9, 0.3), (0.8, -0.4))]
    n.put("table", 2.6, 3.2, 2.74, 1.52, 0.76, (1, 0), table); dorm.ceiling(n); n.light(2.6, 3.2, 2.4, 800, 7, "main"); m = n.on(1, 1)
    for i in range(3): x, y, z = n.P(0.35, 3.4 + 0.6 * i); seat(m, x, y, z, n.turn(-PI / 2))
    own = lambda name, *a, **k: n.put(f"occ.{name}", *a, set_=SET, **k); own("sacks", n.w - 0.5, 1.0, 1.5, 0.7, 0.9, (-1, 0), lambda q, w, d, h: [q.grid([[(x + 0.24 * math.cos(a) * s, y + 0.2 * math.sin(a) * s, -h / 2 + z + e) for a in [PI * i / 5 for i in range(11)]] for e, s in ((0, 0.9), (0.15, 1.1), (0.36, 1.0), (0.44, 0.35))], BLANKET, (0, 0, 1)) for x, y, z in ((-0.45, 0, 0), (0.05, 0.05, 0), (0.5, 0, 0), (-0.2, 0, 0.42), (0.3, 0, 0.42))]); own("jars", 0.4, 0.9, 1.0, 0.5, 0.7, (1, 0), lambda q, w, d, h: [q.lathe([(0.08, 0), (0.17, 0.2), (0.15, 0.45), (0.07, 0.58), (0.09, 0.66), (0, 0.62)], (x, 0, -h / 2), "clayTile#a8583a@0.3", 12) for x in (-0.32, 0.03, 0.36)])


def lantern(m, x, y, z, top):
    """An iron lantern on a chain."""
    m.box((x - 0.1, y - 0.1, z), (x + 0.1, y + 0.1, z + 0.3), "glass#d8c79a"); m.box((x - 0.05, y - 0.05, z + 0.03), (x + 0.05, y + 0.05, z + 0.2), FLAME); [m.box((x + a * 0.105 - 0.01, y + c * 0.105 - 0.01, z), (x + a * 0.105 + 0.01, y + c * 0.105 + 0.01, z + 0.3), IRON) for a in (-1, 1) for c in (-1, 1)]; m.lathe([(0.17, 0.3), (0.03, 0.42), (0, 0.42)], (x, y, z), IRON, 4); m.box((x - 0.12, y - 0.12, z - 0.02), (x + 0.12, y + 0.12, z), IRON); m.tube((x, y, z + 0.4), (x, y, top), 0.008, IRON, 5, caps=False)


def lantern_on(kit, b, at, z, face, carrier):
    """The same lantern on an arm beside a door."""
    p = kit.panel(f"lantern.{carrier}", "rail", "metalSheet", (at[0] + face[0] * 0.2, at[1] + face[1] * 0.2, z), 0, 0, (0.3, 0.6, 0.3), int(carrier.split(".")[1]), supports=carrier); m = p.mesh((0, 0, 0)); x, y = at[0] + face[0] * 0.24, at[1] + face[1] * 0.24; lantern(m, x, y, z - 0.2, z + 0.28); m.beam((*at, z + 0.28), (x, y, z + 0.28), 0.025, 0.025, IRON); m.beam((*at, z), (x, y, z + 0.28), 0.018, 0.018, IRON); kit.light((x, y, z - 0.25), WARM, 420, 7, "walk")
