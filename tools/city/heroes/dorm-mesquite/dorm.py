"""What the four halls beside the Quad share: rows of rooms along a corridor, their furniture, washrooms, a laundry, fire doors and hipped roofs.
Used by dorm-mesquite, dorm-laurel, dorm-brogdon and dorm-retama.

A row lies on the left of the line p -> q, which is the corridor wall. Inside a room, u runs along the corridor and v from the door to the window.
"""
import math

import plant as pl
import signs
from halls import glaze, tiled
from inside import Inside, Looks
from modern import PANE, books, carton
from plant import BLACK, BRASS, IRON, PAPER, STEEL, WHITE, WOOD, YELLOW, put
from shell import rnd
from shops import mug, papers, shield, spears, sword

PI, SET = math.pi, "occupied"
NAVY, PIPING = "canvas#26304a@0.3", "canvas#3d4a6b@0.25"
MAPLE, MAPLE2, INKY = "planks#c9a06a@0.2", "planks#b58a54@0.25", "paint#25262a@0.25"
CLOTHS = ("canvas#7c3b3a@0.35", "canvas#41566f@0.35", "canvas#5d6a4a@0.35", "canvas#b08a4a@0.35", "canvas#8b8379@0.35", "canvas#4a3b52@0.35")
CARD, RUG = "canvas#a98658@0.35", ("canvas#6b7a83@0.4", "canvas#8a4a35@0.4", "canvas#4f6350@0.4")
CLOAK, LEATHER, BLANKET = "canvas#7a1d26@0.4", "canvas#5a3f2a@0.45", "canvas#8d7a55@0.5"
BULB, WARM = "paint#ffe0a8@0!1.3", "#ffd9a6"


# ---- Furniture. Solids round their own middle, front to -y, for plant.put. The panel is as high as one can stand on; posts may rise above it.

def bed(head=1, frame=INKY, mattress="on", cover=None, pillow=False, seed=1):
    """2.03 long. `head` is the end with the pillow. The mattress lies `on` the slats, `askew`, `half` off them, or is gone (None)."""
    def fill(m, w, d, h):
        q = -h / 2; r = rnd(seed); X, Y = w / 2 - 0.025, d / 2 - 0.025
        for x in (-X, X):
            for y in (-Y, Y): m.box((x - 0.025, y - 0.025, q), (x + 0.025, y + 0.025, q + 0.92), frame, "z-")
            for z in (0.3, 0.62, 0.86): m.box((x - 0.015, -Y, q + z), (x + 0.015, Y, q + z + 0.05), frame, "y- y+")
        for y in (-Y, Y): m.box((-X, y - 0.015, q + 0.3), (X, y + 0.015, q + 0.4), frame, "x- x+")
        if mattress != "on" or not cover:
            for i in range(6): x = -X + 0.15 + i * (2 * X - 0.3) / 5; m.box((x - 0.045, -Y, q + 0.385), (x + 0.045, Y, q + 0.405), MAPLE, "y- y+ z-" if mattress == "on" else "y- y+")
        if not mattress: return
        if mattress == "half": c, s = math.cos(0.5), math.sin(0.5); m.beam((-X * 0.8, -0.12, q + 0.55), (X * 0.9, -0.1, q + 0.55), 0.92, 0.14, NAVY, up=(0, -s, c)); return
        t = 0.0 if mattress == "on" else 0.09; a, b = (-X + 0.05, -t * 0.6, q + 0.48), (X - 0.05, t, q + 0.48); m.beam(a, b, 0.88, 0.15, NAVY)
        for o in (-1, 1): m.beam((a[0], a[1] + o * 0.44, a[2] + 0.075), (b[0], b[1] + o * 0.44, b[2] + 0.075), 0.02, 0.012, PIPING, caps=False)
        if cover:
            lo, hi = sorted((-head * (X - 0.03), head * X * 0.35)); n = 7
            rows = [[(lo + (hi - lo) * i / n, y, q + z + (0.02 + 0.03 * next(r) if 0 < j < 5 else 0)) for i in range(n + 1)] for j, (y, z) in enumerate(((-0.475, 0.32), (-0.465, 0.56), (-0.2, 0.565), (0.05, 0.565), (0.3, 0.565), (0.465, 0.56), (0.475, 0.34)))]
            m.grid(rows, cover, (0, 0, 1)); e = hi if head > 0 else lo; m.box((min(e, e + head * 0.2), -0.45, q + 0.555), (max(e, e + head * 0.2), 0.45, q + 0.605), "canvas#d9d3c2@0.2", "z-")
        if pillow: x = head * (X - 0.3); m.grid([[(x + 0.21 * u, 0.33 * v, q + 0.55 + 0.13 * math.sqrt(max(0, (1 - u ** 4) * (1 - v ** 4)))) for u in (-1, -0.8, 0, 0.8, 1)] for v in (-1, -0.85, 0, 0.85, 1)], "canvas#d6d0c0@0.25", (0, 0, 1))
    return fill


def desk(frame=INKY, stuff=None, seed=1):
    """1.07 by 0.61, one drawer under the top and two beside the knees. `stuff` is None, 'left' (a cup, a cable) or 'full'."""
    def fill(m, w, d, h):
        q, t = -h / 2, h / 2; m.box((-w / 2, -d / 2, t - 0.03), (w / 2, d / 2, t), MAPLE); legs = frame if frame is INKY else MAPLE2
        if frame is INKY: [m.box((x - 0.02, y - 0.02, q), (x + 0.02, y + 0.02, t - 0.03), legs, "z- z+") for x in (-w / 2 + 0.03, w / 2 - 0.03) for y in (-d / 2 + 0.04, d / 2 - 0.03)]
        else: [m.box((x - 0.012, -d / 2 + 0.03, q), (x + 0.012, d / 2 - 0.02, t - 0.03), legs, "z- z+") for x in (-w / 2 + 0.015, w / 2 - 0.015)]
        m.box((-w / 2 + 0.04, d / 2 - 0.04, q + 0.3), (w / 2 - 0.04, d / 2 - 0.025, t - 0.03), MAPLE2); m.box((w / 2 - 0.43, -d / 2 + 0.05, q + 0.16), (w / 2 - 0.05, d / 2 - 0.05, t - 0.03), MAPLE2); m.box((-w / 2 + 0.06, -d / 2 + 0.03, t - 0.13), (w / 2 - 0.45, -d / 2 + 0.05, t - 0.03), MAPLE2)
        for z in (q + 0.18, q + 0.45): m.box((w / 2 - 0.42, -d / 2 + 0.03, z), (w / 2 - 0.06, -d / 2 + 0.05, z + 0.25), MAPLE, "y+"); m.box((w / 2 - 0.3, -d / 2 + 0.015, z + 0.19), (w / 2 - 0.18, -d / 2 + 0.03, z + 0.205), STEEL, "y+")
        r = rnd(seed)
        if stuff == "left": mug(m, -w * 0.3, 0.12, t, CLOTHS[seed % 6]); pl.pipe(m, [(0.1, 0.25, t + 0.006), (0.25, 0.1, t + 0.006), (0.02, 0.0, t + 0.006), (0.18, -0.12, t + 0.006)], 0.005, BLACK, 4, joints=False)
        if stuff == "full":
            m.box((-0.2, -0.1, t), (0.14, 0.13, t + 0.018), "paint#7f8488@0.15", "z-"); m.beam((-0.03, 0.135, t + 0.01), (-0.03, 0.2, t + 0.22), 0.34, 0.012, "paint#6b7074@0.15", up=(0, -1, 0.3)); m.face([(-0.185, 0.128, t + 0.03), (0.125, 0.128, t + 0.03), (0.125, 0.19, t + 0.215), (-0.185, 0.19, t + 0.215)], "paint#22262b@0.05", (0, -1, 0.3))
            books(m, -w / 2 + 0.05, -w / 2 + 0.05 + 0.2 + 0.1 * next(r), t, 0.1, seed, -1, 1.0); mug(m, 0.3, -0.12, t, CLOTHS[(seed + 2) % 6]); papers(m, 0.36, 0.0, t, seed, 3); x = w / 2 - 0.1; m.lathe([(0.07, 0), (0.07, 0.015), (0.01, 0.025), (0.01, 0.3), (0, 0.3)], (x, 0.18, t), BLACK, 9); m.lathe([(0.09, 0.0), (0.04, 0.11), (0, 0.11)], (x - 0.05, 0.1, t + 0.27), YELLOW, 10)
    return fill


def dresser(frame=INKY, open_=None, stuff=False, seed=1):
    """Three drawers. `open_` names one that was left pulled out, with a sleeve hanging from it."""
    def fill(m, w, d, h):
        q, t = -h / 2, h / 2; m.box((-w / 2, -d / 2 + 0.02, q + 0.05), (w / 2, d / 2, t - 0.025), MAPLE2, "z+"); m.box((-w / 2 - 0.01, -d / 2, t - 0.025), (w / 2 + 0.01, d / 2, t), MAPLE); m.box((-w / 2 + 0.03, -d / 2 + 0.05, q), (w / 2 - 0.03, d / 2 - 0.02, q + 0.05), frame, "z- z+"); e = (h - 0.1) / 3
        for k in range(3):
            z, out = q + 0.065 + k * e, 0.24 if k == open_ else 0.0; m.box((-w / 2 + 0.015, -d / 2 - out, z), (w / 2 - 0.015, -d / 2 + 0.02 - out, z + e - 0.015), MAPLE, "y+" if not out else ""); m.box((-0.08, -d / 2 - 0.018 - out, z + e * 0.6), (0.08, -d / 2 - out, z + e * 0.6 + 0.018), STEEL, "y+")
            if out: [m.box((x - 0.008, -d / 2 - out, z + 0.01), (x + 0.008, -d / 2 + 0.02, z + e - 0.06), MAPLE2) for x in (-w / 2 + 0.03, w / 2 - 0.03)]; m.box((-w / 2 + 0.04, -d / 2 - out + 0.02, z + 0.02), (w / 2 - 0.04, -d / 2 + 0.02, z + 0.1), CLOTHS[seed % 6], "z-"); m.grid([[(-0.2 + 0.1 * u, -d / 2 - out - 0.02 - 0.015 * v, z + e - 0.01 - 0.12 * v) for u in range(3)] for v in range(3)], CLOTHS[(seed + 3) % 6], (0, -1, 0.1))
        if stuff: m.box((-0.3, -0.05, t), (-0.1, 0.12, t + 0.12), CLOTHS[seed % 6], "z-"); m.lathe([(0.035, 0), (0.035, 0.12), (0.015, 0.15), (0.015, 0.18), (0, 0.18)], (0.08, 0.05, t), "paint#6f97a3@0.15", 8); m.lathe([(0.03, 0), (0.03, 0.09), (0, 0.09)], (0.18, 0.0, t), "paint#c98b9a@0.15", 8)
    return fill


def library(seed=1, shelves=5, wood="planks#7d5b3b@0.2"):
    """A bookcase of `modern.bookcase`'s kind with thicker books and only the sides that show."""
    def fill(m, w, d, h):
        m.box((-w / 2, d / 2 - 0.02, -h / 2), (w / 2, d / 2, h / 2), wood, "z-"); [m.box((u, -d / 2, -h / 2), (u + 0.03, d / 2, h / 2), wood, "z-") for u in (-w / 2, w / 2 - 0.03)]; f = (h - 0.1) / shelves; r = rnd(seed)
        for k in range(shelves + 1):
            z = -h / 2 + 0.06 + k * f; m.box((-w / 2 + 0.03, -d / 2, z), (w / 2 - 0.03, d / 2 - 0.02, z + 0.025), wood, "x- x+ y+")
            if k == shelves: break
            u, end = -w / 2 + 0.05, -w / 2 + 0.05 + (w - 0.1) * (0.5 + 0.5 * next(r))
            while u < end - 0.06:
                t, e, b = 0.03 + 0.045 * next(r), min(f - 0.05, 0.18 + 0.12 * next(r)), 0.15 + 0.06 * next(r)
                if next(r) < 0.9: m.box((u, -d / 2 + 0.04, z + 0.025), (u + t, -d / 2 + 0.04 + b, z + 0.025 + e), ("canvas#6f2a2a@0.3", "canvas#2f4358@0.3", "canvas#3f5040@0.3", "canvas#a38b5c@0.3", "canvas#d3cab2@0.3", "canvas#3a3330@0.3")[int(next(r) * 6)], "z- y+")
                else: u += 0.07
                u += t + 0.002
    return fill


def closet(clothes=0, seed=1, boxes=False):
    """An open wardrobe: a shelf, a rail, hangers, and what was left on them."""
    def fill(m, w, d, h):
        q, t = -h / 2, h / 2; [m.box((x, -d / 2, q), (x + 0.025, d / 2, t), MAPLE2, "z-") for x in (-w / 2, w / 2 - 0.025)]; m.box((-w / 2, d / 2 - 0.02, q), (w / 2, d / 2, t), MAPLE2, "z-"); [m.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.025), MAPLE2) for z in (q + 0.08, t - 0.36, t - 0.025)]; m.tube((-w / 2 + 0.02, 0, t - 0.45), (w / 2 - 0.02, 0, t - 0.45), 0.014, STEEL, 6, caps=False); r = rnd(seed)
        for i in range(6):
            x = -w / 2 + 0.12 + i * (w - 0.24) / 5; z = t - 0.47; [m.beam((x, o * 0.2, z - 0.12), (x, 0, z), 0.008, 0.012, STEEL, caps=False) for o in (-1, 1)]
            if i < clothes: c, l = CLOTHS[int(next(r) * 6)], 0.65 + 0.4 * next(r); m.grid([[(x + 0.035 * s, y, z - 0.02 - (0.1 if abs(y) > 0.1 else 0) - l * k) for y in (-0.21, -0.08, 0.08, 0.21)] for s, k in ((1, 0), (1.3, 1))], c, (1, 0, 0)); m.grid([[(x + 0.035 * s, y, z - 0.02 - (0.1 if abs(y) > 0.1 else 0) - l * k) for y in (-0.21, -0.08, 0.08, 0.21)] for s, k in ((-1, 0), (-1.3, 1))], c, (-1, 0, 0)); m.box((x - 0.035, -0.215, z - 0.12 - l), (x + 0.035, -0.205, z - 0.12), c, "y+")
        if boxes: carton(m, -0.15, 0, t - 0.335, 0.4, 0.32, 0.24, 0.1); [m.box((0.08 + 0.16 * i, -0.15, q + 0.105), (0.18 + 0.16 * i, 0.13, q + 0.19), CLOTHS[(seed + 1) % 6], "z-") for i in range(2)]
    return fill


def seat(m, x, y, z, turn=0.0, fallen=False):
    """The wooden chair of every hall. Looks along +y at turn 0."""
    c, s = math.cos(turn), math.sin(turn)
    if fallen: P = lambda a, b, e: (x + a * c - (e - 0.4) * s, y + a * s + (e - 0.4) * c, z + 0.24 - b)
    else: P = lambda a, b, e: (x + a * c - b * s, y + a * s + b * c, z + e)
    up = tuple(p - q for p, q in zip(P(0, 0, 1), P(0, 0, 0))); m.beam(P(0, -0.2, 0.44), P(0, 0.22, 0.44), 0.42, 0.03, MAPLE, up=up)
    for o in (-0.19, 0.19): m.beam(P(o, 0.2, 0.0), P(o, 0.17, 0.43), 0.03, 0.04, MAPLE2, up=(c, s, 0)); m.beam(P(o, -0.24, 0.0), P(o, -0.2, 0.84), 0.03, 0.04, MAPLE2, up=(c, s, 0)); m.beam(P(o, -0.24, 0.02), P(o, 0.24, 0.02), 0.03, 0.03, MAPLE2, up=up)
    for e in (0.58, 0.7, 0.81): m.beam(P(-0.19, -0.215, e), P(0.19, -0.215, e), 0.02, 0.06, MAPLE, up=up)


def washers(n, tone="paint#e6e6e0@0.2", dryer=False, seed=1):
    """A row of white machines, each 0.69 wide; a few lids stand open."""
    def fill(m, w, d, h):
        q, t, e = -h / 2, h / 2, w / n; r = rnd(seed)
        for i in range(n):
            a, c = -w / 2 + i * e + 0.01, -w / 2 + (i + 1) * e - 0.01; x = (a + c) / 2; m.box((a, -d / 2 + 0.02, q + 0.06), (c, d / 2, t), tone); m.box((a + 0.03, -d / 2 + 0.06, q), (c - 0.03, d / 2, q + 0.06), BLACK, "z- z+"); m.box((a, d / 2 - 0.14, t), (c, d / 2, t + 0.17), tone, "z-"); m.box((a + 0.03, d / 2 - 0.146, t + 0.05), (c - 0.03, d / 2 - 0.14, t + 0.14), "paint#5b6470@0.15", "y+"); pl.disc(m, (c - 0.12, d / 2 - 0.15, t + 0.095), (0, -1, 0), 0.03, STEEL, 9); m.box((a + 0.06, d / 2 - 0.15, t + 0.07), (a + 0.2, d / 2 - 0.146, t + 0.12), PAPER, "y+")
            if dryer or i % 2 == seed % 2: pl.hoop(m, (x, -d / 2 + 0.01, 0.02), (0, -1, 0), 0.2, 0.025, STEEL, 12); pl.disc(m, (x, -d / 2 + 0.012, 0.02), (0, -1, 0), 0.19, "paint#3b444b@0.05", 16)
            elif next(r) < 0.45: m.beam((x, d / 2 - 0.16, t + 0.02), (x, d / 2 - 0.2, t + 0.5), e - 0.12, 0.02, tone, up=(0, -1, 0)); m.box((a + 0.08, -d / 2 + 0.08, t), (c - 0.08, d / 2 - 0.2, t + 0.004), "paint#4a5055@0.2", "z-"); next(r) < 0.6 and m.box((a + 0.16, -0.12, t), (c - 0.14, 0.12, t + 0.05), CLOTHS[(i + seed) % 6], "z-")
            else: m.box((a + 0.06, -d / 2 + 0.06, t), (c - 0.06, d / 2 - 0.18, t + 0.015), tone, "z-"); m.box((x - 0.08, -d / 2 + 0.05, t + 0.015), (x + 0.08, -d / 2 + 0.08, t + 0.025), STEEL, "z-")
    return fill


def vanity(n, mirror=True):
    """Basins in a counter under a mirror with a lamp over it."""
    def fill(m, w, d, h):
        t, e = h / 2, w / n; m.box((-w / 2, -d / 2, t - 0.05), (w / 2, d / 2, t), "granite#c7c0b2@0.15"); m.box((-w / 2, -d / 2 + 0.02, t - 0.17), (w / 2, -d / 2 + 0.05, t - 0.05), "granite#c7c0b2@0.15"); m.box((-w / 2, d / 2 - 0.05, -h / 2), (w / 2, d / 2, t - 0.05), "tileFloor#d9d6ca@0.2", "z- z+")
        for i in range(n): x = -w / 2 + (i + 0.5) * e; m.lathe([(0.21, 0.004), (0.18, -0.03), (0.05, -0.044), (0, -0.044)], (x, -0.03, t), WHITE, 14); m.lathe([(0.0, 0.006), (0.215, 0.006), (0.225, 0.0)], (x, -0.03, t - 0.001), "paint#f2efe6@0.1", 14); pl.pipe(m, [(x, 0.2, t), (x, 0.2, t + 0.13), (x, 0.06, t + 0.13), (x, 0.06, t + 0.1)], 0.012, STEEL, 6, joints=False); m.tube((x, -0.03, t - 0.35), (x, -0.03, t - 0.05), 0.025, STEEL, 7, caps=False)
        if mirror: m.box((-w / 2 + 0.05, d / 2 - 0.02, t + 0.25), (w / 2 - 0.05, d / 2, t + 1.15), "paint#aebabd@0.02", "y+"); m.box((-w / 2 + 0.2, d / 2 - 0.09, t + 1.2), (w / 2 - 0.2, d / 2, t + 1.28), "paint#fff4e0@0!0.3", "y+")
    return fill


def loo(m, w, d, h): q = -h / 2; m.lathe([(0.12, 0), (0.1, 0.16), (0.19, 0.36), (0.2, 0.4), (0.14, 0.4), (0.1, 0.28), (0, 0.24)], (0, -0.1, q), WHITE, 10); m.box((-0.2, d / 2 - 0.2, q + 0.38), (0.2, d / 2, q + 0.76), WHITE); m.box((-0.03, d / 2 - 0.215, q + 0.66), (0.05, d / 2 - 0.2, q + 0.68), STEEL)


# ---- One room, one row, one corridor.

class Nook:
    """A room with its own axes: u along the corridor, v from the door to the window. `w` by `deep` metres."""

    def __init__(self, dorm, tag, origin, d, z, storey, w, deep, top):
        self.left = self.right = False; self.dorm, self.kit, self.b, self.tag, self.o, self.d, self.z, self.storey, self.w, self.deep, self.top = dorm, dorm.kit, dorm.b, tag, origin, d, z, storey, w, deep, top

    def T(self, u, v): return self.o[0] + self.d[0] * u - self.d[1] * v, self.o[1] + self.d[1] * u + self.d[0] * v

    def P(self, u, v, z=0.0): return (*self.T(u, v), self.z + z)

    def way(self, f): return (round(self.d[0] * f[0] - self.d[1] * f[1], 6), round(self.d[1] * f[0] + self.d[0] * f[1], 6))

    def put(self, name, u, v, w, d, h, face, fill, z=0.0, **more): return put(self.kit, f"{self.tag}.{name}", *self.T(u, v), w, d, self.z + z, h, self.storey, self.way(face), fill, **more)

    def on(self, u, v): return self.b.on(*self.T(u, v), self.z)

    def loose(self, u, v, w, d, h, face, fill, z=0.0):
        """The same drawing without a solid of its own: it hangs on the floor, for rooms nobody can enter yet."""
        x, y = self.T(u, v); f = self.way(face); yaw = math.atan2(f[1], f[0]) + PI / 2; fill(Turned(self.on(u, v), (x, y, self.z + z + h / 2), yaw), w, d, h)

    def turn(self, a): return a + math.atan2(self.d[1], self.d[0])

    def seat(self, u, v, turn=0.0, fallen=False): seat(self.on(u, v), *self.P(u, v), self.turn(turn), fallen)

    def light(self, u, v, z, candela=700, radius=7, circuit="room", color=WARM): self.kit.light(self.P(u, v, z), color, candela, radius, circuit)

    def poster(self, u, v, face, kind, w=0.55, h=0.8, low=1.15, tilt=0.0): art(self.b, *self.T(u, v), self.z + low, self.way(face), w, h, kind, tilt)

    def string(self, points, lit=False, step=0.28, sag=0.1):
        """A string of small lamps between nails."""
        m = self.on(self.w / 2, self.deep / 2); bulb = BULB if lit else "paint#e9dcb8@0.1"
        for a, c in zip(points, points[1:]):
            l = math.dist(a, c); n = max(2, round(l / step)); at = lambda t: self.P(*[p + (q - p) * t for p, q in zip(a, c)][:2], a[2] + (c[2] - a[2]) * t - sag * l * 4 * t * (1 - t) * 0.5)
            for i in range(0, n, 2): m.beam(at(i / n), at(min(1, (i + 2) / n)), 0.006, 0.006, "paint#3a4a38@0.2", caps=False)
            for i in range(n): x, y, z = at((i + 0.5) / n); m.box((x - 0.012, y - 0.012, z - 0.045), (x + 0.012, y + 0.012, z - 0.005), bulb, "z+")


class Turned:
    """A mesh seen through a turn and a shift, so that furniture can be drawn straight onto a floor."""

    def __init__(self, m, at, yaw): self.m, self.at, self.c, self.s = m, at, math.cos(yaw), math.sin(yaw)

    def p(self, q): return (self.at[0] + q[0] * self.c - q[1] * self.s, self.at[1] + q[0] * self.s + q[1] * self.c, self.at[2] + q[2])

    def n(self, q): return (q[0] * self.c - q[1] * self.s, q[0] * self.s + q[1] * self.c, q[2])

    def face(self, points, material, toward=None): self.m.face([self.p(q) for q in points], material, self.n(toward) if toward else None)

    def quad(self, a, b, c, d, material, toward=None): self.face([a, b, c, d], material, toward)

    def box(self, low, high, material, skip=""):
        (x0, y0, z0), (x1, y1, z1) = low, high; skip = skip.split()
        for key, ring, n in (("x-", ((x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)), (-1, 0, 0)), ("x+", ((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)), (1, 0, 0)), ("y-", ((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)), (0, -1, 0)), ("y+", ((x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)), (0, 1, 0)), ("z-", ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)), (0, 0, -1)), ("z+", ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)), (0, 0, 1))):
            if key not in skip: self.face(ring, material, n)

    def beam(self, a, b, width, height, material, up=(0, 0, 1), caps=True): self.m.beam(self.p(a), self.p(b), width, height, material, up=self.n(up), caps=caps)

    def tube(self, a, b, r, material, sides=8, r2=None, caps=True): self.m.tube(self.p(a), self.p(b), r, material, sides, r2, caps)

    def lathe(self, profile, at, material, sides=12): self.m.lathe(profile, self.p(at), material, sides)

    def grid(self, rows, material, toward, smooth=True): self.m.grid([[self.p(q) for q in r] for r in rows], material, self.n(toward), smooth)


def art(b, x, y, z, face, w, h, kind, tilt=0.0):
    """A poster held by tape: 0 hills and a sun, 1 a record sleeve, 2 the planets, 3 a cat, 4 a festival, 5 a mountain range."""
    m = b.on(x + face[0] * 0.4, y + face[1] * 0.4, z); r = (-face[1], face[0]); c, s = math.cos(tilt), math.sin(tilt); n = (*face, 0)
    at = lambda u, v, o=0.0: (x + r[0] * (u * c - (v - h / 2) * s) + face[0] * (0.006 + o), y + r[1] * (u * c - (v - h / 2) * s) + face[1] * (0.006 + o), z + h / 2 + u * s + (v - h / 2) * c)
    def shape(pts, tone, o): m.face([at(u * w, v * h, o) for u, v in pts], tone, n)
    def spot(u, v, q, tone, o, k=14): shape([(u + q * math.cos(2 * PI * i / k), v + q * w / h * math.sin(2 * PI * i / k)) for i in range(k)], tone, o)
    sheet = lambda tone: shape([(-0.5, 0), (0.5, 0), (0.5, 1), (-0.5, 1)], tone, 0)
    say = lambda words, v, size, tone: m.text(words, at(0, v * h, 0.004), size, tone, 0.001, right=(r[0] * c, r[1] * c, s), up=(-r[0] * s, -r[1] * s, c), fit=w * 0.92)
    if kind == 0: sheet("paint#e2a15a@0.1"); spot(0.1, 0.62, 0.2, "paint#f3dfae@0.05", 0.001); [shape(q, t, o) for q, t, o in (([(-0.5, 0), (0.5, 0), (0.5, 0.42), (0.12, 0.34), (-0.5, 0.5)], "paint#a14f38@0.1", 0.002), ([(-0.5, 0), (0.5, 0), (0.5, 0.24), (-0.1, 0.3), (-0.5, 0.18)], "paint#4d3a4a@0.1", 0.003))]; say("THE HILL", 0.06, 0.07, PAPER)
    elif kind == 1: sheet("paint#2a2b33@0.1"); [spot(0, 0.56, 0.36 - 0.08 * i, ("paint#c23b3a@0.1", "paint#e7c65a@0.1", "paint#2f6f78@0.1", "paint#ece4d0@0.1")[i], 0.001 + 0.001 * i, 18) for i in range(4)]; say("THE LIMIT", 0.08, 0.06, PAPER)
    elif kind == 2: sheet("paint#1d2a44@0.1"); [spot(u, v, q, t, 0.001) for u, v, q, t in ((-0.2, 0.75, 0.13, "paint#d9a35a@0.1"), (0.22, 0.6, 0.08, "paint#b5553a@0.1"), (-0.1, 0.42, 0.2, "paint#c9b48a@0.1"), (0.27, 0.27, 0.1, "paint#5f93a8@0.1"))]; shape([(-0.42, 0.38), (0.22, 0.44), (0.22, 0.46), (-0.42, 0.41)], "paint#e6d9b8@0.1", 0.002); say("LIFT", 0.06, 0.08, PAPER)
    elif kind == 3: sheet("paint#d7cdb4@0.1"); spot(0, 0.52, 0.27, "paint#3b3533@0.1", 0.001, 16); [shape([(o * 0.26, 0.55), (o * 0.05, 0.68), (o * 0.24, 0.84)][:: o], "paint#3b3533@0.1", 0.001) for o in (1, -1)]; [spot(o * 0.11, 0.56, 0.055, "paint#d9b83a@0.05", 0.002, 10) or spot(o * 0.11, 0.56, 0.02, BLACK, 0.003, 8) for o in (1, -1)]; say("NAH", 0.1, 0.08, "paint#7a2a30@0.1")
    elif kind == 4: sheet("paint#c9542f@0.1"); [shape([(-0.45 + i * 0.15, 0.3), (-0.33 + i * 0.15, 0.3), (-0.33 + i * 0.15, 0.4 + 0.11 * ((i * 5) % 4)), (-0.45 + i * 0.15, 0.4 + 0.11 * ((i * 5) % 4))], ("paint#f0d27a@0.1", "paint#3e5d63@0.1", "paint#f0e6cf@0.1")[i % 3], 0.001) for i in range(6)]; say("LIVE MAY 1", 0.86, 0.06, PAPER)
    else: sheet("paint#bcd0d2@0.1"); [shape(q, t, 0.001 + 0.001 * i) for i, (q, t) in enumerate((([(-0.5, 0.2), (0.5, 0.2), (0.3, 0.55), (0.05, 0.78), (-0.25, 0.5)], "paint#5d7480@0.1"), ([(-0.09, 0.65), (0.0, 0.66), (0.17, 0.665), (0.05, 0.78)], PAPER), ([(-0.5, 0), (0.5, 0), (0.5, 0.28), (0.0, 0.2), (-0.5, 0.33)], "paint#3c4f42@0.1")))]; say("HIKE IT", 0.06, 0.07, PAPER)
    for u in (-0.44, 0.44): m.beam(at(u * w - 0.03, h - 0.01, 0.005), at(u * w + 0.03, h + 0.005, 0.005), 0.022, 0.001, "paint#ddd3b0@0.1", up=n, caps=False)


class Slim(Inside):
    """`Inside` with door cases and leaves that leave out what nobody sees: a hall has a hundred doors."""

    def _door(self, p, m, q, z0, t, L, storey, name, i, centre):
        if q.get("round") or q.get("bullseye"): return super()._door(p, m, q, z0, t, L, storey, name, i, centre)
        s0, s1, top, trim = q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q["high"], L.trim or L.wall; w, e = q.get("casing", 0.1), 0.03
        for s, n, a in ((s0, 1, s0 - w), (s1, -1, s1 + w)):
            m.quad((s, -t - e, z0), (s, t + e, z0), (s, t + e, top), (s, -t - e, top), trim, (n, 0, 0)); [m.quad((s, o * (t + e), z0), (a, o * (t + e), z0), (a, o * (t + e), top + w), (s, o * (t + e), top + w if s != a else top), trim, (0, o, 0)) or m.quad((a, o * t, z0), (a, o * (t + e), z0), (a, o * (t + e), top + w), (a, o * t, top + w), trim, (-n, 0, 0)) for o in (-1, 1)]
        m.quad((s0, -t - e, top), (s1, -t - e, top), (s1, t + e, top), (s0, t + e, top), trim, (0, 0, -1)); [m.quad((s0, o * (t + e), top), (s1, o * (t + e), top), (s1, o * (t + e), top + w), (s0, o * (t + e), top + w), trim, (0, o, 0)) for o in (-1, 1)]
        leaf, style = q.get("leaf"), q.get("door", L.door)
        if not leaf: return
        if leaf == "open":
            s = s0 + 0.03 if q.get("hinge", 0) == 0 else s1 - 0.03; side = q.get("swing", 1); lo, hi = (t, t + q["wide"] - 0.06) if side > 0 else (-t - q["wide"] + 0.06, -t); m.box((s - 0.022, lo, z0 + 0.01), (s + 0.022, hi, top - 0.02), style, "z-"); y = hi - 0.09 if side > 0 else lo + 0.09; m.box((s - 0.07, y - 0.04, z0 + 1.0), (s + 0.07, y + 0.04, z0 + 1.03), STEEL)
        else:
            d = self.kit.panel(f"{name}.{i}d", "door", q.get("build", "woodDoor"), (*centre, z0 + q["high"] / 2), p.yaw, 0.0, (q["wide"], q["high"], 0.05), storey); k = d.mesh(None, True); w2, h2 = q["wide"] / 2, q["high"] / 2; k.box((-w2 + 0.01, -0.022, -h2 + 0.01), (w2 - 0.01, 0.022, h2 - 0.01), style, "x- x+ z- z+"); k.box((w2 - 0.17, -0.06, -h2 + 1.0), (w2 - 0.07, 0.06, -h2 + 1.03), STEEL, "x-")


STROKES = {"0": "abcda", "1": "xy", "2": "abfedc", "3": "abfcd", "4": "aefb,bc", "5": "baefcd", "6": "baedcfe", "7": "abc", "8": "abcda,ef", "9": "feabcd"}
SPOTS = {"a": (0, 1), "b": (0.5, 1), "c": (0.5, 0), "d": (0, 0), "e": (0, 0.5), "f": (0.5, 0.5), "x": (0.3, 1), "y": (0.3, 0)}


def digits(m, q, number, high, tone=PAPER):
    """Numbers of a few strokes, for the plates beside the doors. `q` is (right, up, out)."""
    t = str(number); w, e = high * 0.75, high * 0.09
    for i, c in enumerate(t):
        x = (i - len(t) / 2) * w + 0.12 * high
        for line in STROKES[c].split(","):
            pts = [(x + SPOTS[k][0] * high, 0.075 + SPOTS[k][1] * high) for k in line]
            for (u0, v0), (u1, v1) in zip(pts, pts[1:]): l = math.hypot(u1 - u0, v1 - v0); a, b = (u1 - u0) / l * e, (v1 - v0) / l * e; m.face([q(u0 - a + b, v0 - b - a, 0.003), q(u1 + a + b, v1 + b - a, 0.003), q(u1 + a - b, v1 + b + a, 0.003), q(u0 - a - b, v0 - b + a, 0.003)], tone, tuple(p - o for p, o in zip(q(0, 0, 1), q(0, 0, 0))))


def splats(kit, name, a, c, z, storey, high=1.0, wood="planks#4f1f22@0.3", gap=0.21, supports=None):
    """A Spanish balustrade of sawn boards between two rails."""
    l = math.dist(a, c); p = kit.panel(name, "rail", "woodPost", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, z + high / 2), math.atan2(c[1] - a[1], c[0] - a[0]), 0.0, (l, high, 0.08), storey, supports=supports); m = p.mesh(None, True); h = high / 2; m.box((-l / 2, -0.05, h - 0.06), (l / 2, 0.05, h), wood); m.box((-l / 2, -0.035, -h + 0.06), (l / 2, 0.035, -h + 0.11), wood)
    n = max(2, round(l / gap)); side = ((0.035, 0.11), (0.035, 0.2), (0.075, 0.36), (0.028, 0.5), (0.06, 0.64), (0.035, 0.8), (0.035, high - 0.06))
    for i in range(n):
        x = -l / 2 + l * (i + 0.5) / n
        for (u0, z0), (u1, z1) in zip(side, side[1:]): [m.quad((x - u0, o * 0.014, z0 - h), (x + u0, o * 0.014, z0 - h), (x + u1, o * 0.014, z1 - h), (x - u1, o * 0.014, z1 - h), wood, (0, o, 0)) for o in (-1, 1)]
    return p


def under(b, x, y, top):
    """The mesh of the floor over a ceiling at `top`; `Inside.above` would also take the half landing of a stair."""
    some = [f for f in b.floors if top - 0.01 <= f[4] < top + 0.5]; return min(some, key=lambda f: max(f[0] - x, 0, x - f[2]) + max(f[1] - y, 0, y - f[3]))[5].mesh((0, 0, 0), True)


class Dorm:
    """`look`: door, trim, wall (of the rooms), frame (of the beds), num (first number of a storey: storey -> 100)."""

    def __init__(self, hall, site, frame=INKY, plate="paint#501214@0.1", seed=1):
        hall.inside.__class__ = Slim; l = hall.inside.looks; self.unseen = Looks(l.wall, trim=l.trim, door=l.door, base=None); self.hall, self.kit, self.b, self.site, self.frame, self.plate, self.seed, self.count = hall, hall.kit, hall.inside, site, frame, plate, seed, {}

    def row(self, tag, p, q, deep, z, top, storey, cuts, rooms, number=None, links=None, ends=(False, False), door_at=0.78, wide=0.92, thick=0.14, colors=None, high=2.08):
        """`rooms` has one entry for each stretch between two cuts: 'shut', 'bare', 'pack', 'stay', 'army', a function of the Nook (an open door), a pair
        (function, door options), or None for no door. `links` maps a cross wall to the place of a door in it, metres from the corridor. Returns the nooks."""
        b, L = self.b, self.b.looks; l = math.dist(p, q); d = ((q[0] - p[0]) / l, (q[1] - p[1]) / l); T = lambda u, v: (p[0] + d[0] * u - d[1] * v, p[1] + d[1] * u + d[0] * v); doors, made = [], []; links = links or {}
        for i, (a, c) in enumerate(zip(cuts, cuts[1:])):
            r = rooms[i]
            if r is None: continue
            more = {}
            if isinstance(r, tuple): r, more = r
            leaf = "shut" if r == "shut" else None if r == "army" else "open"
            doors.append({"at": a + door_at, "wide": wide, "high": high, "leaf": leaf, "panels": "none", "swing": 1, **more})
        made_p = b.partition(f"{tag}.w", p, q, z, top, storey, doors, thick=thick)
        for i, c in enumerate(cuts):
            if (i == 0 and not ends[0]) or (i == len(cuts) - 1 and not ends[1]): continue
            b.partition(f"{tag}.x{i}", T(c, thick / 2), T(c, deep), z, top, storey, [{"at": links[i], "wide": 0.92, "high": high, "leaf": None}] if i in links else [], thick=0.12, looks=self.unseen if all(rooms[k] == "shut" for k in (i - 1, i) if 0 <= k < len(rooms)) else None)
        for i, (a, c) in enumerate(zip(cuts, cuts[1:])):
            r = rooms[i]; k = self.count.get(storey, 0); more = {}
            if isinstance(r, tuple): r, more = r
            n = Nook(self, f"{tag}.r{i}", T(a + 0.06, thick / 2), d, z, storey, c - a - 0.12, deep - thick / 2, top); n.left, n.right = i in links, i + 1 in links; made.append(n); seed = self.seed * 31 + storey * 13 + i * 7 + len(tag)
            if r is None: continue
            if number is not None and more.get("number", True): self.plate_at(T(more.get("at", a + door_at) + more.get("wide", wide) / 2 + 0.26, -thick / 2), (d[1], -d[0]), z, number + i, seed)
            if r == "shut": self.sleeping(n, seed); self.leaf(made_p, a + door_at, seed, d, p)
            elif callable(r): r(n)
            else: getattr(self, r)(n, seed)
        return made

    def leaf(self, panels, s, seed, d, p):
        """On the corridor side of a shut door: a peep hole, a white board or a paper shape."""
        name = min((x for x in self.kit.panels if x.name.startswith(panels[0].name.rsplit(".", 1)[0] + ".") and x.name.endswith("d")), key=lambda x: abs((x.center[0] - p[0]) * d[0] + (x.center[1] - p[1]) * d[1] - s)); m = name.mesh(None, True); y = -0.03; k = seed % 7
        pl.disc(m, (0, y, 0.5), (0, -1, 0), 0.012, BRASS, 8); m.box((-0.44, y - 0.003, -1.02), (0.44, y + 0.004, -0.8), STEEL, "y+")
        tone = ("paint#c98b3a@0.1", "paint#4f8a6a@0.1", "paint#b8493d@0.1", "paint#5a7fa6@0.1")[seed % 4]
        if k < 2: m.face([(-0.17, y - 0.002, 0.12), (0.17, y - 0.002, 0.12), (0.17, y - 0.002, 0.4), (-0.17, y - 0.002, 0.4)], "paint#eceee9@0.05", (0, -1, 0)); [m.beam((-0.12, y - 0.004, 0.33 - i * 0.06), (0.02 + 0.1 * ((seed >> i) % 2), y - 0.004, 0.33 - i * 0.06), 0.001, 0.01, "paint#2f5a8c@0.1", caps=False) for i in range(3)]
        elif k < 4: m.face([((0.17 if j % 2 == 0 else 0.075) * math.sin(j * PI / 5), y - 0.002, 0.28 + (0.17 if j % 2 == 0 else 0.075) * math.cos(j * PI / 5)) for j in (0, 1, 9)], tone, (0, -1, 0)); [m.face([(0, y - 0.002, 0.28), *[((0.17 if j % 2 == 0 else 0.075) * math.sin(j * PI / 5), y - 0.002, 0.28 + (0.17 if j % 2 == 0 else 0.075) * math.cos(j * PI / 5)) for j in (2 * e - 1, 2 * e, 2 * e + 1)]], tone, (0, -1, 0)) for e in range(5)]
        elif k == 4: m.face([(0.12 * math.cos(j * PI / 7) * (1 + 0.1 * (j % 2)), y - 0.002, 0.28 + 0.15 * math.sin(j * PI / 7)) for j in range(14)], tone, (0, -1, 0))

    def plate_at(self, at, face, z, number, seed):
        m = self.b.on(at[0] + face[0] * 0.4, at[1] + face[1] * 0.4, z); r = (-face[1], face[0], 0); q = lambda u, v, o: (at[0] + r[0] * u + face[0] * (0.012 + o), at[1] + r[1] * u + face[1] * (0.012 + o), z + 1.42 + v); m.face([q(-0.085, 0, 0), q(0.085, 0, 0), q(0.085, 0.2, 0), q(-0.085, 0.2, 0)], self.plate, (*face, 0)); digits(m, q, number, 0.055);

    # What a room holds. Beds stand along both walls with their heads to the window, then the desks, then a dresser and the closet by the door.
    def furniture(self, n, seed, left, right, solid=True):
        """`left` and `right` are dicts of bed, desk, dresser and closet, each a drawing or None."""
        D, w = n.deep, n.w; use = n.put if solid else (lambda name, *a: n.loose(*a)); far = D - 0.16 - 1.02
        for side, o, x in ((left, 1, 0.0), (right, -1, w)):
            tag = "l" if o > 0 else "r"
            if side.get("bed"): use(f"bed.{tag}", x + o * 0.5, far, 2.03, 0.96, 0.6, (o, 0), side["bed"])
            through = n.left if o > 0 else n.right
            if side.get("desk") and D > 4.2 and not through: use(f"desk.{tag}", x + o * 0.32, far - 1.02 - 0.12 - 0.54, 1.07, 0.61, 0.76, (o, 0), side["desk"])
            if side.get("dresser") and (o < 0 or D > 4.9) and not (through and o > 0): use(f"dresser.{tag}", x + o * 0.27, far - 1.02 - 0.12 - 1.07 - 0.1 - 0.39 if o > 0 else 1.45, 0.76, 0.5, 0.78, (o, 0), side["dresser"])
            if side.get("closet"): use(f"closet.{tag}", x + o * 0.31, 0.55, 0.95, 0.58, 2.05, (o, 0), side["closet"])

    def ceiling(self, n, lit=True, circuit="room", light=True):
        x, y = n.T(n.w / 2, n.deep * 0.52); m = under(self.b, x, y, n.top); m.lathe([(0.0, -0.1), (0.13, -0.09), (0.18, -0.04), (0.19, 0.0)], (x, y, n.top), "paint#f2ead8@0.05" + ("!0.3" if lit else ""), 16)
        if light: n.light(n.w / 2, n.deep * 0.52, n.top - n.z - 0.35, 750, 7, circuit)

    def heater(self, n):
        """The unit under the window."""
        m = n.on(n.w / 2, n.deep - 0.2); t = Turned(m, n.P(n.w / 2, n.deep - 0.13, 0.28), n.turn(0)); t.box((-0.5, -0.1, -0.28), (0.5, 0.12, 0.28), "paint#c9c5b6@0.25", "z- y+"); [t.box((-0.44, -0.104, 0.1 + i * 0.035), (0.44, -0.1, 0.115 + i * 0.035), "paint#6d6b63@0.2", "y+") for i in range(4)]; t.box((0.3, -0.06, 0.28), (0.44, 0.04, 0.29), BLACK, "z-")

    def sleeping(self, n, seed):
        """Behind a shut door: what the window and a bullet hole show, drawn on the floor and not solid."""
        def cot(m, w, d, h): [m.box((x - 0.03, -d / 2 + 0.02, -h / 2), (x + 0.03, d / 2 - 0.02, -h / 2 + 0.92), self.frame, "z-") for x in (-w / 2 + 0.05, w / 2 - 0.05)]; m.box((-w / 2 + 0.08, -d / 2 + 0.04, -h / 2 + 0.3), (w / 2 - 0.08, d / 2 - 0.04, -h / 2 + 0.55), NAVY, "z- x- x+")
        def block(m, w, d, h): m.box((-w / 2, -d / 2, h / 2 - 0.04), (w / 2, d / 2, h / 2), MAPLE, "z-"); m.box((-w / 2 + 0.02, -d / 2 + 0.06, -h / 2), (w / 2 - 0.02, d / 2, h / 2 - 0.04), MAPLE2, "z- z+ y+")
        self.furniture(n, seed, dict(bed=cot, desk=block), dict(bed=cot, desk=block if seed % 3 else None), False)

    def bare(self, n, seed):
        """Stripped for the break: the furniture, one forgotten poster, a string of lamps."""
        f, k = self.frame, seed % 4; self.furniture(n, seed, dict(bed=bed(1, f, "on", seed=seed), desk=desk(f, "left" if k == 1 else None, seed), dresser=dresser(f, 1 if k == 2 else None, seed=seed)), dict(bed=bed(-1, f, ("askew", "on", "half", None)[k], seed=seed), desk=desk(f, None, seed), dresser=dresser(f), closet=closet(1 if k == 3 else 0, seed)))
        n.seat(1.0, n.deep - 2.9, -PI / 2 + 0.2 * (k - 1)); n.seat(n.w - 1.05, n.deep - 2.85, PI / 2 + 0.25, fallen=k == 0); self.ceiling(n, light=k % 2 == 0); self.heater(n)
        if k in (0, 3): n.poster(0.0, n.deep - 1.5, (1, 0), seed % 6, tilt=0.03 * (k - 1))
        else: n.poster(n.w, n.deep - 1.9, (-1, 0), seed % 6, tilt=-0.02)
        if k in (1, 2): n.string([(0.03, n.deep - 0.4, 1.95), (0.03, n.deep - 1.6, 1.85), (0.03, n.deep - 2.7, 2.0)], False)
        m = n.on(n.w / 2, n.deep / 2); c = n.P(n.w * 0.5, n.deep * 0.45, 0.004); [m.face([(c[0] + (0.05 + 0.035 * i) * math.cos(a + i), c[1] + (0.04 + 0.03 * i) * math.sin(a + i), c[2] + 0.001 * i) for a in (0, 1.6, 3.1, 4.7)], PAPER, (0, 0, 1)) for i in range(2)]

    def pack(self, n, seed):
        """Left in a hurry: boxes half full, a case open on the bed, drawers out."""
        f, k = self.frame, seed % 3; r = rnd(seed); self.furniture(n, seed, dict(bed=bed(1, f, "on", CLOTHS[seed % 6], k == 1, seed), desk=desk(f, "left", seed), dresser=dresser(f, 2, True, seed)), dict(bed=bed(-1, f, "on", seed=seed), desk=desk(f, "full" if k == 0 else "left", seed), dresser=dresser(f, 1, seed=seed + 1), closet=closet(3 + k, seed, True)))
        self.ceiling(n); self.heater(n); n.right or n.seat(n.w - 1.0, n.deep - 2.95, PI / 2 + 0.4); m = n.on(n.w / 2, n.deep / 2)
        def case(q, w, d, h): z = -h / 2; q.box((-0.34, -0.22, z), (0.34, 0.22, z + 0.14), "canvas#39506b@0.35", "z- z+"); q.box((-0.31, -0.19, z), (0.31, 0.19, z + 0.11), CLOTHS[(seed + 2) % 6], "z-"); q.box((-0.2, -0.15, z + 0.11), (0.1, 0.1, z + 0.17), CLOTHS[(seed + 4) % 6], "z-"); q.beam((-0.34, 0.24, z + 0.32), (0.34, 0.24, z + 0.32), 0.06, 0.4, "canvas#39506b@0.35")
        n.loose(n.w - 0.5, n.deep - 1.3, 0.7, 0.45, 0.3, (-1, 0), case, 0.56)
        for i, (u, v, a) in enumerate(((n.w / 2 + 0.05, n.deep - 0.75, 0.2), (1.28, n.deep - 0.55, -0.15))): x, y, z = n.P(u, v); carton(m, x, y, z, 0.48, 0.36, 0.34, n.turn(a), i == 0)
        x, y, z = n.P(n.w / 2 + 0.02, n.deep - 0.78, 0.34); carton(m, x, y, z, 0.42, 0.34, 0.28, n.turn(-0.2))
        for i in range(4):  # clothes on the floor
            u, v = 1.15 + (n.w - 2.3) * next(r), n.deep * 0.35 + 1.5 * next(r); x, y, z = n.P(u, v); m.grid([[(x + (e - 1) * 0.13 + 0.03 * g, y + (g - 1) * 0.15, z + 0.01 + (0.05 * next(r) if e == 1 or g == 1 else 0)) for e in range(3)] for g in range(3)], CLOTHS[int(next(r) * 6)], (0, 0, 1))
        n.poster(0.0, n.deep - 1.4, (1, 0), (seed + 2) % 6); n.right or n.poster(n.w, n.deep - 2.9, (-1, 0), (seed + 4) % 6, 0.45, 0.62, 1.3, -0.12)

    def stay(self, n, seed):
        """Somebody is still living here: one bed made, food, water, candles, a lamp that burns."""
        f = self.frame; self.furniture(n, seed, dict(bed=bed(1, f, "on", CLOTHS[(seed + 1) % 6], True, seed), desk=desk(f, "full", seed), dresser=dresser(f, None, True, seed)), dict(desk=desk(f, None, seed + 1), dresser=dresser(f, None, True, seed + 2), closet=closet(6, seed, True)))
        self.heater(n); self.ceiling(n, False, light=False); m = n.on(n.w / 2, n.deep / 2); c, s = math.cos(n.turn(0)), math.sin(n.turn(0)); x, y, z = n.P(n.w / 2 + 0.1, n.deep - 1.6); rug = lambda a, e, k: m.face([(x + u * c - v * s, y + u * s + v * c, z + k) for u, v in ((-a, -e), (a, -e), (a, e), (-a, e))], RUG[seed % 3] if k < 0.008 else "canvas#d0c3a0@0.4", (0, 0, 1)); rug(0.62, 0.95, 0.006); rug(0.5, 0.8, 0.009)
        n.seat(1.0, n.deep - 2.9, -PI / 2 + 0.15); n.string([(0.03, n.deep - 0.2, 2.0), (0.03, n.deep - 1.3, 1.9), (0.03, n.deep - 2.4, 2.05)], True); n.string([(n.w * 0.12, n.deep - 0.04, 2.2), (n.w * 0.88, n.deep - 0.04, 2.2)], True, 0.22, 0.05)
        def store(q, w, d, h):  # what is left to eat, counted
            z = -h / 2; [q.box((-w / 2, y0, z + e), (w / 2, y1, z + e + 0.03), WOOD) for y0, y1, e in ((-d / 2, d / 2, 0.02), (-d / 2, d / 2, 0.42), (-d / 2, d / 2, 0.82))]; [q.box((u - 0.02, -d / 2, z), (u + 0.02, d / 2, h / 2), WOOD, "z-") for u in (-w / 2 + 0.02, w / 2 - 0.02)]
            for i in range(9): q.lathe([(0.04, 0), (0.04, 0.11), (0, 0.11)], (-w / 2 + 0.12 + (i % 5) * 0.11, -0.05 + 0.1 * (i // 5), z + 0.45), ("paint#b5493a@0.15", "paint#c9a24a@0.15", "paint#54785a@0.15")[i % 3], 7)
            [q.lathe([(0.12, 0), (0.12, 0.26), (0.04, 0.33), (0.04, 0.37), (0, 0.37)], (-w / 2 + 0.2 + i * 0.29, 0, z + 0.05), "paint#7fb0c4@0.05", 8) for i in range(3)]; q.box((-w / 2 + 0.1, -0.12, z + 0.85), (0.0, 0.1, z + 1.08), "paint#c98b3a@0.15", "z-"); [q.lathe([(0.03, 0), (0.03, 0.1 + 0.04 * i), (0, 0.1 + 0.04 * i)], (0.12 + 0.1 * i, 0, z + 0.85), "paint#efe6cf@0.1", 7) for i in range(3)]
        n.put("store", n.w - 0.2, n.deep - 0.75, 1.0, 0.32, 1.1, (-1, 0), store); n.poster(0.0, n.deep - 1.35, (1, 0), (seed + 1) % 6, low=0.98, h=0.72); n.poster(n.w, n.deep - 2.95, (-1, 0), (seed + 3) % 6); n.light(0.9, n.deep - 2.0, 1.5, 420, 6, "stay", "#ffc98a"); m = n.on(1, n.deep - 1); pl.pipe(m, [n.P(1.2, n.deep - 0.35, 0.02), n.P(1.2, n.deep - 0.35, 0.05)], 0.09, "canvas#4f5a45@0.4", 10, joints=False)

    def army(self, n, seed):
        """A stripped room again, and in the set `occupied` the soldiers who sleep in it."""
        f = self.frame; k = seed % 3; self.furniture(n, seed, dict(bed=bed(1, f, "on", seed=seed), dresser=dresser(f, 0, seed=seed)), dict(bed=bed(-1, f, "on", seed=seed))); self.heater(n); self.ceiling(n, light=False); n.poster(n.w, n.deep - 2.6, (-1, 0), seed % 6, tilt=0.2)
        own = lambda name, *a, **e: n.put(f"occ.{name}", *a, **{"set_": SET, **e})
        def cloak(q, w, d, h): r = rnd(seed); q.grid([[(-w / 2 + w * i / 6, -d / 2 + d * j / 4, -h / 2 + 0.03 + 0.05 * next(r)) for i in range(7)] for j in range(5)], CLOAK if k else BLANKET, (0, 0, 1)); q.lathe([(0.11, 0), (0.12, 0.09), (0.09, 0.18), (0.03, 0.22), (0, 0.22)], (w / 2 - 0.25, 0.1, -h / 2 + 0.05), BRASS, 12); q.beam((w / 2 - 0.25, 0.0, -h / 2 + 0.28), (w / 2 - 0.25, 0.22, -h / 2 + 0.24), 0.03, 0.07, CLOAK); sword(q, (-0.6, -0.2, -h / 2 + 0.1), (0.62, 0.08, 0), (0, 1, 0))
        own("cloak", 0.5, n.deep - 1.18, 1.75, 0.86, 0.12, (1, 0), cloak, z=0.56, kind="rail", supports=f"{n.tag}.bed.l"); own("cloak2", n.w - 0.5, n.deep - 1.18, 1.75, 0.86, 0.12, (-1, 0), cloak, z=0.56, kind="rail", supports=f"{n.tag}.bed.r")
        own("spears", 0.27, 1.15 if n.left else n.deep - 2.95, 0.95, 0.5, 1.25, (1, 0), lambda q, w, d, h: spears(q, w, d, h, 4, 2.05))
        def table(q, w, d, h):  # a plank on two boxes: dice, bread, a jug, a lamp
            q.box((-w / 2, -d / 2, h / 2 - 0.05), (w / 2, d / 2, h / 2), WOOD); [q.box((u - 0.16, -d / 2 + 0.05, -h / 2), (u + 0.16, d / 2 - 0.05, h / 2 - 0.05), CARD, "z- z+") for u in (-w / 2 + 0.2, w / 2 - 0.2)]; t = h / 2; q.lathe([(0.05, 0), (0.09, 0.09), (0.05, 0.2), (0.06, 0.24), (0, 0.24)], (-0.3, 0.05, t), "clayTile#a8583a@0.3", 11); q.lathe([(0.1, 0), (0.12, 0.05), (0.06, 0.1), (0, 0.1)], (0.0, 0.08, t), "canvas#b98a4c@0.4", 9); [q.box((0.12 + 0.05 * i, -0.1 + 0.04 * i, t), (0.145 + 0.05 * i, -0.075 + 0.04 * i, t + 0.025), PAPER) for i in range(3)]; q.lathe([(0.05, 0), (0.06, 0.03), (0, 0.035)], (0.35, 0.0, t), "clayTile#8a4630@0.3", 9); q.lathe([(0.012, 0), (0.016, 0.02), (0, 0.06)], (0.4, 0.0, t + 0.03), "paint#ffc04a@0!1.6", 6)
        own("table", n.w - 0.36, n.deep - 2.95, 1.1, 0.5, 0.62, (-1, 0), table); n.light(n.w - 0.6, n.deep - 2.9, 1.1, 500, 6, SET, "#ff9a4c")
        if k != 1: m = own("shield", n.w * 0.5, n.deep - 0.34, 0.8, 0.16, 0.8, (0, -1), lambda q, w, d, h: shield(q, (0, 0, 0), (0, -1, 0.15), 0.38, (CLOAK, "paint#6f1a24@0.35")[k > 1]))

    # Corridors.
    def corridor(self, tag, a, c, z, top, storey, wide=1.8, step=4.4, boards=(), lamps=True, circuit="main"):
        """Lamps along the ceiling, notice boards at `boards` = (metres along, side, seed), and an extinguisher now and then."""
        b = self.b; l = math.dist(a, c); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); s = (-d[1], d[0]); at = lambda u, v: (a[0] + d[0] * u + s[0] * v, a[1] + d[1] * u + s[1] * v); n = max(1, round(l / step))
        for i in range(n if lamps else 0): x, y = at(l * (i + 0.5) / n, 0); b.lamp(x, y, top, 0.3 if abs(d[1]) > 0.5 else 1.2, 1.2 if abs(d[1]) > 0.5 else 0.3, circuit, 900, 7.5, light=i % 2 == 0 or n < 3)
        for u, o, seed in boards: x, y = at(u, o * wide / 2); f = (-o * s[0], -o * s[1]); b.cork(x, y, z, f, 1.05, 0.95, seed, 1.0); m = b.on(*at(u, 0), z); q, _, r = signs.frame(m, x, y, z + 1.99, f, 1.05, 0.14, self.plate, self.plate, 0.015, 0.004); m.text(("FLOOR NEWS", "WINTER BREAK", "HALL COUNCIL", "LOST AND FOUND")[seed % 4], q(0, 0.035, 0.002), 0.07, PAPER, 0.001, right=r, fit=0.95)

    def fire_door(self, tag, a, c, z, top, storey, hold=True, glass=True, tone="paint#6b2a26@0.2"):
        """A wall across a corridor from a to c with a pair of leaves held open against the walls."""
        l = math.dist(a, c); wide = min(1.62, l - 0.12); p = self.b.partition(tag, a, c, z, top, storey, [{"at": l / 2, "wide": wide, "high": 2.12, "leaf": None, "casing": 0.05}], thick=0.12)[0]; m = p.mesh((a[0], a[1], 0.0), True)
        for o in (-1, 1):
            s = l / 2 + o * (wide / 2 - 0.03); lo, hi = 0.07, 0.07 + wide / 2 - 0.04; m.box((s - 0.022, lo, z + 0.01), (s + 0.022, hi, z + 2.1), tone); [m.box((s + k * 0.024 - 0.001, lo + 0.22, z + 1.05), (s + k * 0.024 + 0.001, hi - 0.22, z + 1.85), "paint#9fb0b0@0.05") for k in (-1, 1)]; m.box((s - o * 0.06 - 0.01, lo + 0.1, z + 0.98), (s - o * 0.06 + 0.01, hi - 0.1, z + 1.03), STEEL); m.box((s - 0.026, lo, z + 0.02), (s + 0.026, hi, z + 0.24), STEEL)
        return p

    def exit(self, x, y, top, along, words="EXIT"):
        """A red sign under the ceiling that reads from both ends of the corridor `along` runs in."""
        m = under(self.b, x, y, top); s = (-along[1], along[0]); z = top - 0.3; P = lambda u, v, e: (x + s[0] * u + along[0] * v, y + s[1] * u + along[1] * v, z + e); m.beam(P(-0.17, 0, 0.1), P(0.17, 0, 0.1), 0.05, 0.2, "paint#e9e6dc@0.1"); m.tube(P(0, 0, 0.2), P(0, 0, 0.3), 0.012, STEEL, 5, caps=False)
        for o in (-1, 1): m.text(words, P(0, o * 0.026, 0.035), 0.125, "paint#d8201a@0!0.9", 0.002, right=(s[0] * o, s[1] * o, 0), fit=0.33)

    def washroom(self, n, sinks=3, stalls=3, showers=2, seed=1, tile="tileFloor#dcd8cb@0.2", split="paint#7d8a86@0.3"):
        """Basins on the left wall, stalls on the right, showers across the end."""
        w, D = n.w, n.deep; m = n.on(w / 2, D / 2); e = 0.92; end = D - (1.0 if showers else 0)
        k = min(sinks, int((end - 1.25) / 0.75)); n.put("vanity", 0.28, 1.2 + k * 0.375, k * 0.75, 0.52, 0.86, (1, 0), vanity(k))
        k = min(stalls, int((end - 0.25) / e)); first = end - k * e
        for i in range(k + 1): n.put(f"split{i}", w - 0.74, first + i * e, 1.46, 0.04, 1.75, (0, -1), lambda q, a, c, h: (q.box((-a / 2, -0.015, -h / 2 + 0.25), (a / 2, 0.015, h / 2), split), [q.box((x - 0.02, -0.02, -h / 2), (x + 0.02, 0.02, -h / 2 + 0.25), STEEL, "z- z+") for x in (-a / 2 + 0.05, a / 2 - 0.1)]), build="metalSheet", kind="partition")
        for i in range(k):
            v = first + (i + 0.5) * e; n.loose(w - 0.38, v, 0.45, 0.72, 0.78, (-1, 0), loo); t = Turned(m, n.P(w - 1.48, v), n.turn(PI / 2)); a = (0.25, 1.3, 0.1)[(i + seed) % 3]; t.beam((-e / 2 + 0.03, 0, 0.95), (-e / 2 + 0.03 + (e - 0.1) * math.cos(a), -(e - 0.1) * math.sin(a), 0.95), 0.025, 1.45, split); t.tube((e / 2 - 0.12, -1.42, 0.7), (e / 2 - 0.02, -1.42, 0.7), 0.05, PAPER, 9)
        for i in range(showers):
            u0, u1 = 0.02 + (w - 0.04) * i / showers, 0.02 + (w - 0.04) * (i + 1) / showers; t = Turned(m, n.P((u0 + u1) / 2, D - 0.5), n.turn(0)); g = (u1 - u0) / 2; t.box((-g, -0.5, 0), (g, -0.42, 0.09), tile, "z-"); t.tube((-g, -0.46, 2.0), (g, -0.46, 2.0), 0.012, STEEL, 6, caps=False); t.lathe([(0.05, 0), (0.04, 0.03), (0, 0.04)], (0.2, 0.38, 1.98), STEEL, 9); t.tube((0.2, 0.47, 2.05), (0.2, 0.38, 2.0), 0.01, STEEL, 5); t.box((0.14, 0.46, 1.05), (0.26, 0.49, 1.17), STEEL); a = -g + 0.02; b_ = a + (2 * g - 0.04) * (0.4 if i % 2 else 0.75); q = 9; [t.grid([[(a + (b_ - a) * j / q, -0.46 + 0.035 * (1 if j % 2 else -1), z) for j in range(q + 1)] for z in (0.12, 1.98)], "canvas#d5dad4@0.2", (0, o, 0)) for o in (1, -1)]
            if i: n.put(f"shower{i}", u0, D - 0.5, 0.06, 0.98, 2.05, (0, -1), lambda q, a, c, h: q.box((-a / 2, -c / 2, -h / 2), (a / 2, c / 2, h / 2), tile, "z-"), kind="partition", build="drywall")
        x, y = n.T(w / 2, D * 0.45); self.b.lamp(x, y, n.top, 0.6, 1.2, "main", 800, 7); self.b.waste(*n.T(0.25, 0.95), n.z, STEEL)


# ---- Fronts and roofs.

def stout(cols=1, tone="planks#8c2f28@0.25", frame="paint#4a372b@0.3", deep=0.16, inset=None, rows=4, studs=True):
    """Open wooden leaves with sunk panels, iron straps and a ring to pull."""
    inset = inset or tone
    def fill(front, p, arch, box, storey):
        m, y, c, w, sill, top = front.f.mesh(p), -deep, arch.c, arch.half, box[1], arch.top(); m.band(arch.outline(sill), arch.outline(sill + 0.004, 0.05), y - 0.09, y, frame, back=True); wide = 2 * w / cols - 0.06
        for o in ((-1, 1) if cols > 1 else (-1,)):
            x, z0, z1, y1 = c + o * (w - 0.075), sill + 0.015, top - 0.06 - (arch.top() - arch.spring) * 0.55 * (cols > 1), y + wide; m.box((x - 0.022, y, z0), (x + 0.022, y1, z1), tone, "z-"); h = (z1 - z0 - 0.1) / rows
            for n in (1, -1):
                e, f = x + n * 0.022, x + n * 0.034
                for s0, s1 in ((y, y + 0.09), (y1 - 0.09, y1)): m.box((min(e, f), s0, z0), (max(e, f), s1, z1), tone, "z- " + ("x-" if n > 0 else "x+"))
                for k in range(rows + 1): z = z0 + k * h; m.box((min(e, f), y + 0.09, z), (max(e, f), y1 - 0.09, z + 0.1), tone, "y- y+ " + ("x-" if n > 0 else "x+"))
                for k in range(rows): z = z0 + 0.1 + k * h; a, b, u, v = y + 0.15, y1 - 0.15, z + 0.06, z + h - 0.16; m.quad((x + n * 0.028, a, u), (x + n * 0.028, b, u), (x + n * 0.028, b, v), (x + n * 0.028, a, v), inset, (n, 0, 0)) if v - u > 0.05 else None
                if studs:
                    for z in (z0 + 0.28, z1 - 0.3): m.box((min(f, f + n * 0.006), y, z), (max(f, f + n * 0.006), y1 - 0.16, z + 0.05), IRON, "z-")
                m.box((min(f, f + n * 0.03), y1 - 0.13, z0 + 0.95), (max(f, f + n * 0.03), y1 - 0.07, z0 + 1.12), IRON)
    return fill


def window(cols=2, rows=2, frame="paint#4b3f33@0.3", deep=0.16, blind=0.0):
    """Glass in a frame, with the blind down by a share of the height."""
    def fill(front, p, arch, box, storey): q = front.f.panel(f"{p.name}w", box[0], box[2], box[1], box[3], "glass", 0.08, storey, kind="window", out=-deep); glaze(front.f.mesh(q), arch, box[1], -deep, cols, rows, frame, PANE, blind=blind)
    return fill


BLINDS = (0.95, 0.4, 0.95, 0.0, 0.7, 0.95, 0.25)


def tile_roof(kit, tag, sheets, storey, eave, over, step=(4.4, 3.6), rafters=True, caps=(), cap="clayTile#a9583a@0.4", wood="planks#5f4530@0.35", gutter=None, build=None, supports=None):
    """Sheets given by their corners. Rafter tails show under every edge at the height `eave`; `caps` are ridges and hips as pairs of points."""
    made = []
    for i, corners in enumerate(sheets):
        some = tiled(kit, f"{tag}.{i}", corners, storey, over=over, step=step); made += some
        for p in some:
            if supports: p.props["supports"] = supports
            if build: p.props["build"] = build
            o, x, y, n = p.frame; v1 = max(q[1] for q in p.cell); foot = [q for q in p.cell if abs(q[1] - v1) < 0.02]
            if len(foot) < 2 or abs(o[2] + y[2] * v1 - eave) > 0.03: continue
            a, c = min(q[0] for q in foot), max(q[0] for q in foot); m = p.mesh(o); m.box((a, v1 - 0.03, -0.2), (c, v1, 0.0), wood, "x- x+")
            if gutter: m.box((a, v1, -0.13), (c, v1 + 0.11, -0.01), gutter)
            for j in range(max(1, round((c - a) / 0.75)) if rafters else 0): u = a + (c - a) * (j + 0.5) / max(1, round((c - a) / 0.75)); m.box((u - 0.045, max(min(q[1] for q in p.cell), v1 - 1.15), -0.33), (u + 0.045, v1 - 0.05, -0.18), wood, "z+")
    for a, c in caps:  # tubes of half round tile, a piece on each panel below
        l = math.dist(a, c); k = max(1, round(l / 1.6))
        for i in range(k): u, v = [tuple(p + (q - p) * t for p, q in zip(a, c)) for t in (i / k, (i + 1) / k)]; mid = tuple((p + q) / 2 for p, q in zip(u, v)); p = min(made, key=lambda e: math.dist(e.center, mid)); lift = lambda e: p.local((e[0], e[1], e[2] + 0.05)); p.mesh(None).tube(lift(u), lift(v), 0.11, cap, 8, caps=i in (0, k - 1))
    return made
