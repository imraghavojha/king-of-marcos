"""Things for the rooms of Old Main, drawn with few triangles, and `Rooms`, the kit's rooms with cheaper chairs, spindles and trim.

A `Pen` draws in its own small frame: u along, v out toward the person looking, h up. The kit's meshes use building axes.
A thing that belongs to a set hangs on a panel with that set. `Rooms.rug` is such a panel for a whole corner of a room.
"""

import math
import re

from inside import BOOKS, STEEL, Inside
from kit import NAMES, Mesh, add, mul

IRON, BRASS, WAX, FLAME = "steel#2a2b2e@0.6", "steel#a8874a@0.3", "paint#ece3cc@0.1", "paint#ffc066@0!1"
WOOD, DARKWOOD, LUMBER, CARD = "planks#7b5a3c@0.25", "planks#4a2f1e@0.2", "lumber#a07c50@0.3", "canvas#a98a5f@0.3"
PAPER, INK, LINEN, RED, GOLD = "paint#e6dfcc@0.15", "paint#2c2824@0.1", "canvas#cfc7b4@0.3", "canvas#6f1a24@0.25", "canvas#c99a33@0.15"
WOOLS = ("canvas#5a6b52@0.3", "canvas#7a4038@0.3", "canvas#4a5a72@0.3", "canvas#8d7a55@0.3", "canvas#5b4a63@0.3", "canvas#a08a72@0.3")
MUGS = ("paint#d8d2c4@0.15", "paint#7d2a31@0.15", "paint#3d5468@0.15", "paint#c6a24d@0.15", "paint#54685a@0.15")
T3 = 2 * math.pi


def dice(seed):
    """Numbers from 0 to 1 that are the same on every machine."""
    n = (int(seed) * 7919 + 104729) % 2147483648
    while True:
        n = (n * 1103515245 + 12345) % 2147483648; yield (n >> 8) % 10007 / 10007


# Letters as a person with a broad pen writes them: strokes on a 0.6 by 1 field, two triangles for each.
HAND = {k: [[tuple(int(c) / 8 for c in q) for q in line.split()] for line in v.split(",")] for k, v in {
    "A": "00 28 50,14 43", "B": "00 08 37 25 04,25 42 30 00", "C": "57 28 04 20 51", "D": "00 08 36 42 00", "E": "50 00 08 58,04 44", "F": "00 08 58,04 44", "G": "57 28 04 20 51 44 24", "H": "00 08,50 58,04 54",
    "I": "20 28", "J": "58 52 30 02", "K": "00 08,58 04 50", "L": "08 00 50", "M": "00 08 23 58 50", "N": "00 08 50 58", "O": "28 04 20 54 28", "P": "00 08 47 45 04", "Q": "28 04 20 54 28,32 60", "R": "00 08 47 45 04 50",
    "S": "57 28 06 43 41 20 01", "T": "08 58,28 20", "U": "08 01 30 52 58", "V": "08 20 58", "W": "08 10 24 40 58", "X": "00 58,08 50", "Y": "08 24 58,24 20", "Z": "08 58 00 50",
    "0": "28 04 20 54 28", "1": "06 28 20", "2": "06 28 56 00 50", "3": "08 58 24 42 20 01", "4": "40 48 03 53", "5": "58 08 05 44 42 20 01", "6": "58 03 20 42 24 03", "7": "08 58 10", "8": "24 07 28 57 24 01 20 51 24", "9": "20 55 28 06 24 55",
    ".": "20 21", ",": "21 10", "-": "14 44", ":": "21 22,25 26", "?": "06 28 56 24 23,20 21", "!": "28 23,20 21", "/": "00 58", "'": "28 26", "=": "13 53,15 55", " ": ""}.items() for v in [v]}
HAND[" "] = []


class Pen:
    def __init__(self, m, x, y, z, turn=0.0): self.m, self.o, self.turn, self.c, self.s = m, (x, y, z), turn, math.cos(turn), math.sin(turn)

    def p(self, u, v, h): return (self.o[0] + u * self.c - v * self.s, self.o[1] + u * self.s + v * self.c, self.o[2] + h)
    def d(self, u, v, h): return (u * self.c - v * self.s, u * self.s + v * self.c, h)
    def at(self, u, v, h=0.0, turn=0.0): return Pen(self.m, *self.p(u, v, h), self.turn + turn)

    def face(self, pts, material, toward): self.m.face([self.p(*q) for q in pts], material, self.d(*toward))

    def both(self, pts, material, toward):
        self.face(pts, material, toward); self.face(pts, material, mul(toward, -1))

    def box(self, u0, v0, h0, u1, v1, h1, material, skip="h-", top=None):
        """Sides are named as in the kit, u v h. The bottom is left out unless asked for."""
        u0, u1 = sorted((u0, u1)); v0, v1 = sorted((v0, v1)); f = self.face
        if "u-" not in skip: f([(u0, v0, h0), (u0, v1, h0), (u0, v1, h1), (u0, v0, h1)], material, (-1, 0, 0))
        if "u+" not in skip: f([(u1, v0, h0), (u1, v1, h0), (u1, v1, h1), (u1, v0, h1)], material, (1, 0, 0))
        if "v-" not in skip: f([(u0, v0, h0), (u1, v0, h0), (u1, v0, h1), (u0, v0, h1)], material, (0, -1, 0))
        if "v+" not in skip: f([(u0, v1, h0), (u1, v1, h0), (u1, v1, h1), (u0, v1, h1)], material, (0, 1, 0))
        if "h-" not in skip: f([(u0, v0, h0), (u1, v0, h0), (u1, v1, h0), (u0, v1, h0)], material, (0, 0, -1))
        if "h+" not in skip: f([(u0, v0, h1), (u1, v0, h1), (u1, v1, h1), (u0, v1, h1)], top or material, (0, 0, 1))

    def flat(self, u0, v0, u1, v1, h, material, askew=0.0):
        """A sheet lying on something."""
        a, b, w, d = (u0 + u1) / 2, (v0 + v1) / 2, (u1 - u0) / 2, (v1 - v0) / 2; c, s = math.cos(askew), math.sin(askew)
        self.face([(a + i * w * c - j * d * s, b + i * w * s + j * d * c, h) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], material, (0, 0, 1))

    def pin(self, u0, h0, u1, h1, material, v=0.006, askew=0.0):
        """A sheet on a wall."""
        a, b, w, d = (u0 + u1) / 2, (h0 + h1) / 2, (u1 - u0) / 2, (h1 - h0) / 2; c, s = math.cos(askew), math.sin(askew)
        self.face([(a + i * w * c - j * d * s, v, b + i * w * s + j * d * c) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], material, (0, 1, 0))

    def shape(self, pts, material, v=0.008): self.face([(u, v, h) for u, h in pts], material, (0, 1, 0))
    def ring(self, u, v, h, r, n, turn=0.0): return [(u + r * math.cos(T3 * i / n + turn), v + r * math.sin(T3 * i / n + turn), h) for i in range(n)]
    def disc(self, u, v, h, r, material, n=8): self.face(self.ring(u, v, h, r, n), material, (0, 0, 1))

    def cyl(self, u, v, h0, h1, r, material, n=6, r2=None, top=None, open_=False):
        r2 = r if r2 is None else r2; a, b = self.ring(u, v, h0, r, n), self.ring(u, v, h1, r2, n)
        for i in range(n):
            j = (i + 1) % n; na, nb = (self.d(math.cos(T3 * k / n), math.sin(T3 * k / n), 0) for k in (i, j)); pts = [self.p(*q) for q in ((a[i], a[j], b[j], b[i]) if r2 > 1e-4 else (a[i], a[j], b[j]))]
            self.m.face(pts, material, add(na, nb), [na, nb, nb, na][:len(pts)])
        if r2 > 1e-4 and not open_: self.face(b, top or material, (0, 0, 1))

    def rod(self, a, b, r, material, n=3, r2=None): self.m.tube(self.p(*a), self.p(*b), r, material, n, r2, caps=False)
    def bar(self, a, b, w, h, material, up=(0, 0, 1), caps=False): self.m.beam(self.p(*a), self.p(*b), w, h, material, up=self.d(*up), caps=caps)

    def write(self, words, u, h, high, material=INK, v=0.01, fit=None, thick=0.13, lean=0.12, centre=True, flat=False, wobble=1.0):
        """Handwriting on a wall, or lying on a table when `flat` (then h is a place on the table, and the reader stands on the +v side)."""
        words = words.upper()
        for real, game in NAMES.items():
            if real != game and re.search(rf"\b{re.escape(real)}\b", words): raise ValueError(f"'{words}' shows the real name {real}")
        wide = lambda q: len(q) * 0.86 - 0.2
        if fit: high = min(high, 0.94 * fit / wide(words))
        if high < 0.014: raise ValueError(f"'{words}' does not fit in {fit} m")
        x = -wide(words) / 2 if centre else 0.0; t = thick / 2; roll = dice(len(words) * 31 + ord(words[0]))
        put = (lambda a, b: (u - a, h - b, v)) if flat else (lambda a, b: (u - a, v, h + b))
        n = (0, 0, 1) if flat else (0, 1, 0)
        for ch in words:
            dy = (next(roll) - 0.5) * 0.12 * wobble
            for line in HAND[ch]:
                q = [((x + a + (b - 0.5) * lean) * high, (b + dy) * high) for a, b in line]
                for (a, b), (c, d) in zip(q, q[1:]):
                    l = math.hypot(c - a, d - b); nx, ny = -(d - b) / l * t * high, (c - a) / l * t * high; ex, ey = (c - a) / l * t * high * 0.6, (d - b) / l * t * high * 0.6
                    self.face([put(a - ex + nx, b - ey + ny), put(a - ex - nx, b - ey - ny), put(c + ex - nx, d + ey - ny), put(c + ex + nx, d + ey + ny)], material, n)
            x += 0.86
        return high

    def print(self, words, u, h, high, material=INK, v=0.008, fit=None, font="sans"):
        """Printed capitals of true shape. They cost more, so signs only."""
        self.m.text(words, self.p(u, 0, h), high, material, v, right=self.d(-1, 0, 0), fit=fit, font=font)

    # Small things. All stand on h = 0 of the pen.

    def mug(self, u=0.0, v=0.0, h=0.0, tone=0, n=6): self.cyl(u, v, h, h + 0.095, 0.042, MUGS[tone % len(MUGS)], n, top="paint#2a1c14@0.1")

    def candle(self, u=0.0, v=0.0, h=0.0, tone=0, lit=True, tall=0.09):
        """A candle end in a coffee mug."""
        self.cyl(u, v, h, h + 0.095, 0.045, MUGS[tone % len(MUGS)], 6, top=WAX); self.cyl(u, v, h + 0.095, h + 0.095 + tall, 0.022, WAX, 4)
        if lit: self.cyl(u, v, h + 0.10 + tall, h + 0.17 + tall, 0.014, FLAME, 4, 0.0)

    def bottle(self, u, v, h=0.0, tone="paint#2f4a36@0.05"): self.cyl(u, v, h, h + 0.19, 0.036, tone, 6, open_=True); self.cyl(u, v, h + 0.19, h + 0.25, 0.036, tone, 6, 0.014, open_=True); self.cyl(u, v, h + 0.25, h + 0.31, 0.014, tone, 4)

    def bowl(self, u, v, h=0.0, full=None):
        self.cyl(u, v, h, h + 0.06, 0.05, "steel#8f8f8c@0.3", 7, 0.085, top=full or "steel#5f6062@0.3")

    def loaf(self, u, v, h=0.0, turn=0.0, long=0.30):
        q = self.at(u, v, h, turn); w = 0.065; a = [(-w, 0.0), (-w * 0.9, 0.07), (0, 0.105), (w * 0.9, 0.07), (w, 0.0)]
        for (y0, z0), (y1, z1) in zip(a, a[1:]): q.face([(-long / 2, y0, z0), (long / 2, y0, z0), (long / 2, y1, z1), (-long / 2, y1, z1)], "paint#a56c34@0.3", (0, y0 + y1, 0.08))
        for e in (-1, 1): q.face([(e * long / 2, y, z) for y, z in a], "paint#c99a62@0.2", (e, 0, 0))

    def books(self, u, v, h=0.0, n=3, seed=1, turn=0.0):
        """A pile of books, no two the same."""
        r = dice(seed)
        for _ in range(n):
            t = 0.022 + next(r) * 0.03; w, d = 0.15 + next(r) * 0.08, 0.11 + next(r) * 0.05; q = self.at(u, v, h, turn + (next(r) - 0.5) * 0.7); tone = BOOKS[int(next(r) * 7.99)]
            q.box(-w / 2, -d / 2, 0, w / 2, d / 2, t, tone); q.pin(-w / 2 + 0.004, 0.005, w / 2 - 0.004, t - 0.005, PAPER, d / 2 + 0.0015); h += t
        return h

    def openbook(self, u, v, h=0.0, turn=0.0, w=0.17, ink=True):
        q = self.at(u, v, h, turn)
        for k in (-1, 1):
            q.face([(0, -w * 0.65, 0.012), (k * w * 0.5, -w * 0.65, 0.028), (k * w * 0.5, w * 0.65, 0.028), (0, w * 0.65, 0.012)], PAPER, (0, 0, 1)); q.face([(k * w * 0.5, -w * 0.65, 0.028), (k * w, -w * 0.65, 0.008), (k * w, w * 0.65, 0.008), (k * w * 0.5, w * 0.65, 0.028)], PAPER, (0, 0, 1))
            if ink:
                for i in range(4): q.face([(k * w * 0.55, -w * 0.45 + i * w * 0.26, 0.029), (k * w * 0.94, -w * 0.45 + i * w * 0.26, 0.0135), (k * w * 0.94, -w * 0.37 + i * w * 0.26, 0.0135), (k * w * 0.55, -w * 0.37 + i * w * 0.26, 0.029)], "paint#6a645a@0.1", (0, 0, 1))
        q.flat(-w - 0.01, -w * 0.67, w + 0.01, w * 0.67, 0.004, BOOKS[3])

    def sheets(self, u, v, h=0.0, n=4, seed=1, spread=0.25, lines=True):
        """Loose papers on a table or a floor."""
        r = dice(seed)
        for i in range(n):
            a, b, t = u + (next(r) - 0.5) * 2 * spread, v + (next(r) - 0.5) * 2 * spread, (next(r) - 0.5) * 1.6; q = self.at(a, b, h + 0.002 + i * 0.0015, t); q.flat(-0.105, -0.148, 0.105, 0.148, 0, (PAPER, "paint#dcd6c4@0.15", "paint#ece6d6@0.1")[int(next(r) * 2.99)])
            if lines:
                for k in range(3): q.flat(-0.08, -0.10 + k * 0.06, 0.02 + 0.06 * next(r), -0.085 + k * 0.06, 0.001, "paint#5a5650@0.1")

    def plant(self, u, v, h=0.0, size=0.45, dry=0.6, seed=1, leaves=7):
        """A pot plant. dry 0 stands up, 1 hangs over the rim and has gone brown."""
        r = dice(seed); q = self.at(u, v, h); pot = size * 0.28; q.cyl(0, 0, 0, pot * 1.5, pot * 0.75, "clayTile#a5603f@0.3", 7, pot, top="paint#3a2a1e@0.4"); green = "paint#4d6b3a@0.3" if dry < 0.35 else "paint#7d7a3e@0.35" if dry < 0.75 else "paint#80633c@0.4"
        for i in range(leaves):
            a = T3 * (i + next(r) * 0.5) / leaves; c, s = math.cos(a), math.sin(a); l = size * (0.7 + 0.5 * next(r)); w = size * 0.10; rise = l * (1 - dry); mid, end = (l * 0.35, pot * 1.5 + rise * 0.8 + 0.06), (l * (0.55 + 0.25 * dry), pot * 1.5 + rise - l * 0.62 * dry)
            a0, a1, a2, a3 = (0.0, 0.0, pot * 1.45), (mid[0] * c - w * s, mid[0] * s + w * c, mid[1]), (mid[0] * c + w * s, mid[0] * s - w * c, mid[1]), (end[0] * c, end[0] * s, max(0.01, end[1]))
            for t in ([a0, a1, a2], [a1, a2, a3]): q.both(t, green, (c * 0.3, s * 0.3, 1))
        if dry > 0.5:  # dropped leaves
            for i in range(3): q.flat(pot + 0.02 + i * 0.05, -0.05 + i * 0.04, pot + 0.08 + i * 0.05, -0.02 + i * 0.04, 0.003, "paint#80633c@0.4", i * 1.1)

    def bunch(self, u, v, h, n, r, long, material):
        """Rods standing together in a pail."""
        for i in range(n): a = T3 * i / n; self.rod((u + r * 0.4 * math.cos(a), v + r * 0.4 * math.sin(a), h), (u + r * math.cos(a), v + r * math.sin(a), h + long * (0.85 + 0.15 * (i % 3) / 2)), 0.014, material)

    def coat(self, u, h, tone=0, long=0.95, wide=0.42, v=0.03, material=None):
        """A coat on a hook, on a wall."""
        cloth = material or WOOLS[tone % len(WOOLS)]; w = wide / 2
        rows = [(0.0, 0.05, 0.03), (0.10, 0.72, 0.09), (0.45, 0.80, 0.12), (1.0, 1.0, 0.10)]
        for (t0, a0, d0), (t1, a1, d1) in zip(rows, rows[1:]):
            q = lambda k, t, a, d: (u + k * w * a, v + d * (1 - 0.75 * abs(k)) - 0.02 * (k == 0 and t > 0.5), h - t * long)
            for k0, k1 in ((-1, -0.12), (-0.12, 0.45), (0.45, 1)): self.face([q(k0, t0, a0, d0), q(k1, t0, a0, d0), q(k1, t1, a1, d1), q(k0, t1, a1, d1)], cloth, (0.3 * (k0 + k1), 1, 0.15))
        for k in (-1, 1): self.face([(u + k * w * 0.62, v + 0.05, h - long * 0.10), (u + k * w * 0.95, v + 0.03, h - long * 0.18), (u + k * w * 1.12, v + 0.05, h - long * 0.72), (u + k * w * 0.82, v + 0.10, h - long * 0.72)], cloth, (k * 0.4, 1, 0))
        self.bar((u, 0, h + 0.02), (u, 0.07, h + 0.03), 0.02, 0.02, IRON, caps=True)

    def roll(self, u, v, h=0.0, wide=0.6, r=0.11, tone=0, turn=0.0):
        """A rolled blanket or sleeping bag."""
        q = self.at(u, v, h, turn); pts = [(r * math.cos(T3 * i / 7 + 0.45), r + r * math.sin(T3 * i / 7 + 0.45)) for i in range(7)]; cloth = WOOLS[tone % len(WOOLS)]
        for (a, b), (c, d) in zip(pts, pts[1:] + pts[:1]): q.face([(-wide / 2, a, b), (wide / 2, a, b), (wide / 2, c, d), (-wide / 2, c, d)], cloth, (0, a + c, b + d - 2 * r))
        for e in (-1, 1): q.face([(e * wide / 2, a, b) for a, b in pts], "canvas#3a342c@0.3", (e, 0, 0)); q.bar((e * wide * 0.3, -r - 0.004, r), (e * wide * 0.3, r + 0.004, r), 0.03, 2 * r + 0.01, "canvas#4b3524@0.3")

    def bed(self, u, v, h=0.0, turn=0.0, tone=0, made=False, long=1.85, wide=0.68, seed=1):
        """A mat with a blanket and a pillow on the floor, head toward -u. Slept in, or made."""
        q = self.at(u, v, h, turn); r = dice(seed + 5); cloth = WOOLS[tone % len(WOOLS)]; w, l = wide / 2, long / 2
        q.box(-l, -w, 0, l, w, 0.05, ("canvas#8b8672@0.35", "canvas#6d7580@0.3")[seed % 2]); q.box(-l + 0.05, -0.2, 0.05, -l + 0.36, 0.2, 0.13, LINEN)
        if made: q.box(-l + 0.42, -w - 0.01, 0.0, l + 0.01, w + 0.01, 0.075, cloth); q.flat(-l + 0.42, -w - 0.01, -l + 0.62, w + 0.01, 0.079, LINEN); return
        us = [-l + 0.5 + next(r) * 0.3, 0.1, 0.5, l - 0.05]; vs = [-w - 0.08, -w * 0.4, w * 0.35, w + 0.1]; skew = (next(r) - 0.5) * 0.5
        rows = [[(a + (skew * b if i < 2 else 0), b + (next(r) - 0.5) * 0.1, 0.06 + (next(r) * 0.10 if 0 < j < 3 else -0.045)) for j, b in enumerate(vs)] for i, a in enumerate(us)]
        q.m.grid([[q.p(*c) for c in row] for row in rows], cloth, (0, 0, 1), smooth=False)

    def shroud(self, w, d, h, u=0.0, v=0.0, z=0.0, seed=1, cloth=LINEN, hump=0.0, turn=0.0):
        """Something under a dust sheet: a flat or humped top, and sides that spread a little at the foot."""
        q = self.at(u, v, z, turn); r = dice(seed); n = 8
        edge = lambda k, grow, high, wave: [(max(-1, min(1, 1.42 * math.cos(T3 * (i + 0.5) / n))) * (w / 2 + grow), max(-1, min(1, 1.42 * math.sin(T3 * (i + 0.5) / n))) * (d / 2 + grow), high + (next(r) - 0.5) * wave) for i in range(n)]
        top, low = edge(0, 0, h, 0.05), [(a * (1 + 0.05 * (i % 2)), b * (1 + 0.05 * (i % 2)), 0.02 + 0.05 * next(r)) for i, (a, b, _) in enumerate(edge(0, 0.07, 0, 0))]; mid = (w * 0.08, 0, h + hump)
        for i in range(n):
            j = (i + 1) % n; q.face([top[i], top[j], low[j], low[i]], cloth, (top[i][0] + top[j][0], top[i][1] + top[j][1], 0.05)); q.face([top[i], top[j], mid], cloth, (0, 0, 1))

    def sack(self, u, v, h=0.0, tone="canvas#a5956f@0.45", w=0.42, d=0.30, tall=0.55, turn=0.0):
        q = self.at(u, v, h, turn); lv = [(0.8, 0.0), (1.0, 0.25), (0.9, 0.7), (0.35, 0.9), (0.5, 1.0)]; ring = lambda k, t: [(k * w / 2 * math.cos(T3 * i / 6), k * d / 2 * math.sin(T3 * i / 6), t * tall) for i in range(6)]
        for (a, s), (b, t) in zip(lv, lv[1:]):
            for i in range(6): p0, p1, p2, p3 = ring(a, s)[i], ring(a, s)[(i + 1) % 6], ring(b, t)[(i + 1) % 6], ring(b, t)[i]; q.face([p0, p1, p2, p3], tone, (p0[0] + p1[0], p0[1] + p1[1], (a - b) * 0.3))
        q.face(ring(0.5, 1.0), tone, (0, 0, 1))

    def stick(self, a, b, tone="paint#d9d4c8@0.2", head=0.24):
        """A lacrosse stick from its butt to its head: shaft, frame and net."""
        a, b = self.p(*a), self.p(*b); self.m.tube(a, b, 0.014, tone, 4, caps=False); d = [b[i] - a[i] for i in range(3)]; l = math.sqrt(sum(k * k for k in d)); d = [k / l for k in d]
        side = (-d[1], d[0], 0.0); n = math.hypot(*side[:2]); side = (side[0] / n, side[1] / n, 0.0) if n > 0.05 else (self.c, self.s, 0.0)
        q = lambda t, w: tuple(b[i] + d[i] * t * head + side[i] * w for i in range(3)); ring = [q(0, 0), q(0.35, -0.055), q(0.95, -0.085), q(1.08, 0), q(0.95, 0.085), q(0.35, 0.055)]
        for s, e in zip(ring, ring[1:] + ring[:1]): self.m.tube(s, e, 0.009, tone, 3, caps=False)
        up = (side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0])
        for o in (1, -1): self.m.face(ring, "canvas#cfc7b4@0.4", mul(up, o))

    def boots(self, u, v, h=0.0, turn=0.0, tone="canvas#3b2a20@0.4"):
        for k in (-1, 1): q = self.at(u, v, h, turn + k * 0.08); q.box(k * 0.07 - 0.045, -0.13, 0, k * 0.07 + 0.045, 0.13, 0.08, tone); q.box(k * 0.07 - 0.045, -0.13, 0.08, k * 0.07 + 0.045, -0.02, 0.24, tone)

    def stool(self, u, v, h=0.0, high=0.45, turn=0.0, top=WOOD):
        q = self.at(u, v, h, turn); q.box(-0.17, -0.17, high - 0.035, 0.17, 0.17, high, top, "")
        for a in (-1, 1):
            for b in (-1, 1): q.rod((a * 0.17, b * 0.17, 0), (a * 0.12, b * 0.12, high - 0.03), 0.017, top)

    def heater(self, u, v, h=0.0, turn=0.0):
        """A small radiant heater, off."""
        q = self.at(u, v, h, turn); q.box(-0.24, -0.09, 0.04, 0.24, 0.09, 0.38, "paint#d5cfc0@0.25"); q.pin(-0.2, 0.1, 0.2, 0.34, "steel#3a3b3e@0.3", 0.092)
        for i in range(4): q.pin(-0.2, 0.13 + i * 0.05, 0.2, 0.143 + i * 0.05, "steel#8f8f8c@0.2", 0.096)
        q.bar((0.24, -0.05, 0.05), (0.62, -0.09, 0.006), 0.012, 0.008, INK)

    def desklamp(self, u, v, h=0.0, turn=0.0, tone="paint#2f4a3c@0.1", lit=False):
        q = self.at(u, v, h, turn); q.cyl(0, 0, 0, 0.02, 0.07, tone, 6); q.rod((0, 0, 0.02), (0, -0.06, 0.30), 0.009, BRASS); q.rod((0, -0.06, 0.30), (0, 0.10, 0.38), 0.009, BRASS); q.cyl(0, 0.12, 0.29, 0.38, 0.075, tone, 6, 0.03); q.face(q.ring(0, 0.12, 0.295, 0.07, 6), "paint#fff1d6@0!0.6" if lit else "paint#d9d4c6@0.1", (0, 0, -1))

    def photo(self, u, h=0.0, v=0.0, w=0.13, high=0.17, tone=0, frame=DARKWOOD):
        """A standing photograph of people nobody can name."""
        q = self.at(u, v, h); q.face([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, -0.04, high), (-w / 2, -0.04, high)], frame, (0, 1, 0.2)); q.face([(-w / 2, -0.012, 0), (w / 2, -0.012, 0), (w / 2, -0.045, high), (-w / 2, -0.045, high)], frame, (0, -1, 0))
        g = lambda a, b, c: q.face([(x, 0.004 - 0.235 * z, z) for x, z in a], b, (0, 1, 0.2)); g([(-w / 2 + 0.015, 0.02), (w / 2 - 0.015, 0.02), (w / 2 - 0.015, high - 0.02), (-w / 2 + 0.015, high - 0.02)], ("paint#9fb0ae@0.1", "paint#c3b490@0.1", "paint#a7a39a@0.1")[tone % 3], 0)
        for k in ((-0.022, 0.022) if tone % 2 else (0.0,)): q.face([(k + a * 0.02, 0.007 - 0.235 * z, z) for a, z in ((-1, 0.022), (1, 0.022), (0.8, high * 0.5), (0.45, high * 0.72), (-0.45, high * 0.72), (-0.8, high * 0.5))], ("paint#5a4a44@0.1", "paint#7a3a34@0.1", "paint#3a4a5a@0.1")[(tone + (k > 0)) % 3], (0, 1, 0.2))

    # Things on walls. The pen stands on the wall and looks into the room.

    def river(self, u, h, w=0.86, high=0.58, seed=1, frame=DARKWOOD, lines=None, grey=False, print_=None):
        """One winter of the exhibition: a photograph of the river, in brown or grey, in its frame and mount."""
        r = dice(seed); self.box(u - w / 2, 0, h, u + w / 2, 0.03, h + high, frame, "v-"); a, b, c, d = u - w / 2 + 0.03, h + 0.03, u + w / 2 - 0.03, h + high - 0.03; self.pin(a, b, c, d, PAPER, 0.032)
        a, b, c, d = a + 0.07, b + 0.08, c - 0.07, d - 0.06; k = ("paint#c9b48c@0.1", "paint#8f7650@0.1", "paint#5c4730@0.1", "paint#ab9468@0.1", "paint#3f2f20@0.1") if not grey else ("paint#b9bcbd@0.1", "paint#7f8486@0.1", "paint#4d5254@0.1", "paint#a2a8aa@0.1", "paint#2e3234@0.1")
        x = lambda t: a + (c - a) * t; y = lambda t: b + (d - b) * t; line = 0.45 + 0.2 * next(r); self.pin(a, b, c, d, k[0], 0.034)
        hill = [0.08 + 0.18 * next(r) for _ in range(4)]; self.shape([(x(0), y(line)), (x(1), y(line)), (x(1), y(line + hill[0])), (x(0.66), y(line + hill[1])), (x(0.3), y(line + hill[2])), (x(0), y(line + hill[3]))], k[1], 0.036)
        bank = 0.1 + 0.5 * next(r); self.shape([(x(0), y(0)), (x(bank + 0.3), y(0)), (x(bank * 0.8), y(line * 0.55)), (x(0.2), y(line)), (x(0), y(line))], k[2], 0.037); self.shape([(x(bank + 0.3), y(0)), (x(1), y(0)), (x(1), y(line * 0.9)), (x(0.25), y(line)), (x(bank * 0.8), y(line * 0.55))], k[3], 0.037)
        for _ in range(2 + int(next(r) * 2.9)):  # bare trees on the bank
            t = next(r) * bank * 0.9 + 0.03; top = line + 0.25 + 0.2 * next(r); self.shape([(x(t - 0.008), y(line * 0.7)), (x(t + 0.012), y(line * 0.7)), (x(t + 0.004), y(top))], k[4], 0.039)
            for g in (-1, 1): self.shape([(x(t), y(line + 0.08)), (x(t + 0.012), y(line + 0.08)), (x(t + g * 0.07), y(top - 0.03))], k[4], 0.039)
        if print_: self.write(print_, u, h + 0.05, 0.034, INK, 0.036, fit=w * 0.6)

    def ghost(self, u, h, w=0.86, high=0.58):
        """Where a picture hung: a paler piece of wall, and two hooks."""
        self.pin(u - w / 2, h, u + w / 2, h + high, "paint#efe9dc@0", 0.004)
        for k in (-1, 1): self.bar((u + k * w * 0.3, 0.0, h + high - 0.03), (u + k * w * 0.3, 0.03, h + high - 0.045), 0.012, 0.03, BRASS, caps=True)

    def label(self, u, h, seed=1, w=0.15):
        self.pin(u - w / 2, h, u + w / 2, h + 0.09, "paint#f1ede2@0", 0.006)
        for i in range(3): self.pin(u - w / 2 + 0.012, h + 0.065 - i * 0.022, u + w / 2 - 0.02 - 0.03 * ((seed + i) % 3), h + 0.073 - i * 0.022, INK, 0.008)

    def note(self, u, h, words=(), w=0.21, high=0.28, tone=PAPER, askew=0.03, ink=INK, size=0.05, v=0.006):
        """A sheet pinned or taped up, with words by hand."""
        self.pin(u - w / 2, h, u + w / 2, h + high, tone, v, askew); n = len(words)
        for i, q in enumerate(words): self.write(q, u, h + high - (i + 0.82) * high / (n + 0.35), size, ink, v + 0.003, fit=w * 0.9)
        self.pin(u - 0.012, h + high - 0.025, u + 0.012, h + high + 0.004, "paint#a33a30@0.1", v + 0.004)

    def poster(self, u, h, w, high, field, draw=None, words=(), ink=PAPER, size=0.09, frame=None):
        if frame: self.box(u - w / 2 - 0.025, 0, h - 0.025, u + w / 2 + 0.025, 0.02, h + high + 0.025, frame, "v-")
        self.pin(u - w / 2, h, u + w / 2, h + high, field, 0.022 if frame else 0.006); v = 0.026 if frame else 0.01
        if draw: draw(self, u, h, w, high, v)
        for i, q in enumerate(words): self.write(q, u, h + high * 0.06 + (len(words) - 1 - i) * size * 1.35, size, ink, v + 0.004, fit=w)

    def banner(self, wide, tall, u=0.0, h=0.0, v=0.04, seed=0, sun=True, field=RED, back=True, rows=4):
        """The king's cloth for indoors: field, pale border, swallow tail, sun and waves. h is its top."""
        cols = 6; pos = lambda i, j, o=0.0: (u - wide / 2 + wide * i / cols, v + o + (0.02 + 0.03 * j / rows) * math.sin(i * 1.9 + seed + j * 0.5), h - (tall - tall * 0.12 * (1 - abs(i / cols - 0.5) * 2)) * j / rows)
        for side in (1, -1) if back else (1,): self.m.grid([[self.p(*pos(i, j)) for i in range(cols + 1)] for j in range(rows + 1)], field, self.d(0, side, 0))
        for i in (0, cols - 1):
            for j in range(rows): a, b, c, d = pos(i, j, 0.006), pos(i + 1, j, 0.006), pos(i + 1, j + 1, 0.006), pos(i, j + 1, 0.006); t = 0.22; g = (lambda p, q: tuple(p[k] + (q[k] - p[k]) * t for k in range(3))); self.face([a, g(a, b), g(d, c), d] if i == 0 else [g(b, a), b, c, g(c, d)], "canvas#d9cda9@0.25", (0, 1, 0))
        self.rod((u - wide / 2 - 0.08, v, h + 0.01), (u + wide / 2 + 0.08, v, h + 0.01), 0.022, LUMBER, 5)
        if sun: self.sun(u, h - tall * 0.40, min(wide * 0.8, tall * 0.4), v + 0.055)

    def sun(self, u, h, size, v=0.06, gold=GOLD, wave="canvas#e4dcc4@0.2"):
        r, c = size * 0.19, h + size * 0.16; self.shape([(u + r * math.cos(T3 * i / 12), c + r * math.sin(T3 * i / 12)) for i in range(12)], gold, v)
        for i in range(12): a = T3 * i / 12; l = 1.8 if i % 2 == 0 else 1.45; self.shape([(u + r * 1.1 * math.cos(a - 0.15), c + r * 1.1 * math.sin(a - 0.15)), (u + r * 1.1 * math.cos(a + 0.15), c + r * 1.1 * math.sin(a + 0.15)), (u + r * l * math.cos(a), c + r * l * math.sin(a))], gold, v)
        for k in range(3):
            y = h - size * (0.20 + 0.11 * k)
            for i in range(6): a, b = (-0.36 + 0.12 * i) * size, (-0.24 + 0.12 * i) * size; e, f = (0.02 * size * (1 if i % 2 else -1), 0.02 * size * (-1 if i % 2 else 1)); t = size * 0.024; self.shape([(u + a, y + e - t), (u + b, y + f - t), (u + b, y + f + t), (u + a, y + e + t)], wave, v)


class Rooms(Inside):
    """The kit's rooms with fewer triangles where nobody can see them, and with sets."""

    def __init__(self, *a): super().__init__(*a); self.open = []

    def chair(self, x, y, z, turn=0.0, seat="paint#5b2230@0.2", legs=STEEL, tablet=False, m=None, tip=None):
        q = Pen(m or self.on(x, y, z), x, y, z, turn)
        for h, n in ((0.45, 1), (0.42, -1)): q.face([(-0.22, -0.2, h), (0.22, -0.2, h), (0.22, 0.22, h), (-0.22, 0.22, h)], seat, (0, 0, n))
        q.face([(-0.22, -0.2, 0.42), (0.22, -0.2, 0.42), (0.22, -0.2, 0.45), (-0.22, -0.2, 0.45)], seat, (0, -1, 0))
        for v, n in ((-0.012, -1), (0.012, 1)): q.face([(-0.21, 0.23 + v, 0.48), (0.21, 0.23 + v, 0.48), (0.21, 0.27 + v, 0.86), (-0.21, 0.27 + v, 0.86)], seat, (0, n, 0))
        for a in (-0.19, 0.19):
            for b in (-0.17, 0.19): q.rod((a, b, 0), (a * 0.95, b, 0.43 if b < 0 else 0.6), 0.014, legs)
        if tablet:
            for h, n in ((0.70, 1), (0.685, -1)): q.face([(0.05, -0.42, h), (0.36, -0.42, h), (0.36, -0.12, h), (0.05, -0.12, h)], "planks#a5835c@0.15", (0, 0, n))
            q.rod((0.22, -0.18, 0.44), (0.24, -0.26, 0.68), 0.014, legs)

    def stacked(self, x, y, z, n=5, turn=0.0, seat="paint#5b2230@0.2", m=None):
        """Chairs pushed into one another, the way a caretaker leaves them."""
        q = Pen(m or self.on(x, y, z), x, y, z, turn)
        for i in range(n):
            h, v = 0.09 * i, 0.03 * i; q.box(-0.22, -0.2 + v, h + 0.42, 0.22, 0.22 + v, h + 0.45, seat, "h- v+" if i < n - 1 else "h-")
            q.face([(-0.21, 0.24 + v, h + 0.48), (0.21, 0.24 + v, h + 0.48), (0.21, 0.28 + v, h + 0.86), (-0.21, 0.28 + v, h + 0.86)], seat, (0, -1, 0))
            if i == n - 1: q.face([(-0.21, 0.25 + v, h + 0.48), (0.21, 0.25 + v, h + 0.48), (0.21, 0.29 + v, h + 0.86), (-0.21, 0.29 + v, h + 0.86)], seat, (0, 1, 0))
            if i < 2 or i == n - 1:
                for a in (-0.2, 0.2):
                    for b in (-0.17, 0.2): q.rod((a, b + v, h), (a, b + v, h + 0.44), 0.013, STEEL)

    def banister(self, m, feet, vec, rail):
        """A square foot and a tapering spindle in the place of three turned pieces."""
        up = vec(0, 0, 1); rail = rail or {}; wood, bars, high = rail.get("top", "planks#5a3a24@0.1"), rail.get("bars", "paint#cdbfae@0.1"), rail.get("high", 0.92)
        for i, f in enumerate(feet):
            top = add(f, mul(up, high - 0.05))
            if rail.get("steel"):
                if i % 2 == 0: m.tube(f, top, 0.012, bars, 3, caps=False)
            else: m.tube(f, add(f, mul(up, 0.2)), 0.024, bars, 4, 0.02, caps=False); m.tube(add(f, mul(up, 0.2)), top, 0.021, bars, 4, 0.012, caps=False)
        if len(feet) > 1: m.beam(add(feet[0], mul(up, high)), add(feet[-1], mul(up, high)), 0.07, 0.06, wood, up=up)

    def partition(self, name, a, b, z0, z1, storey, *more, thick=0.16, **kw):
        """As in the kit, without the backs of the trim: they lie against the wall."""
        real = Mesh.box; t = thick / 2
        def box(m, low, high, material, skip=""):
            y0, y1 = sorted((low[1], high[1]))
            if abs(y0 - t) < 1e-6: skip += " y-"
            elif abs(y1 + t) < 1e-6: skip += " y+"
            if abs(min(low[2], high[2]) - z0) < 0.02: skip += " z-"
            real(m, low, high, material, skip)
        face = Mesh.face
        def dot(m, points, *a): face(m, points[::2] if len(points) == 10 else points, *a)  # the round corner blocks of the doors
        Mesh.box, Mesh.face = box, dot
        try: return super().partition(name, a, b, z0, z1, storey, *more, thick=thick, **kw)
        finally: Mesh.box, Mesh.face = real, face

    def board(self, m_at, a, b, z0, z1, **kw):
        """A whiteboard in front of the wooden rail, which would otherwise run across it."""
        n = (-(b[1] - a[1]), b[0] - a[0]); l = math.hypot(*n); o = (n[0] / l * 0.045, n[1] / l * 0.045)
        super().board(m_at, (a[0] + o[0], a[1] + o[1]), (b[0] + o[0], b[1] + o[1]), z0, z1, **kw)

    def classroom(self, *a, board=True, desk=True, **kw):
        """`board=False` where the front wall is all windows, `desk=False` where the teacher's desk has been put to another use."""
        if not board: self.board = lambda *_, **__: None
        if not desk: self.solid = lambda *_, **__: None
        try: super().classroom(*a, **kw)
        finally: self.__dict__.pop("board", None); self.__dict__.pop("solid", None)

    def lamp(self, x, y, z, w=0.6, d=1.2, circuit="room", candela=420, radius=7.5, color="#ffe2bd", hang=0.0, light=True):
        """A flat ceiling panel under a ceiling at z. The light stays where the plan has it, its box is left out where a floor has been cut for a stair."""
        if light: self.kit.light((x, y, z - hang - 0.35), color, candela, radius, circuit)
        if any(abs(top - 0.35 - z) < 0.05 and x0 - w / 2 < x < x1 + w / 2 and y0 - d / 2 < y < y1 + d / 2 for x0, y0, x1, y1, top in self.open): return
        q = Pen(self.above(x, y, z - 2.0), x, y, z - hang); q.box(-w / 2, -d / 2, -0.07, w / 2, d / 2, 0, "paint#e8e6e0@0.05", "h- h+"); q.face([(-w / 2, -d / 2, -0.07), (w / 2, -d / 2, -0.07), (w / 2, d / 2, -0.07), (-w / 2, d / 2, -0.07)], "paint#fff4e0@0!0.35", (0, 0, -1))

    def rail(self, name, a, b, z, storey, high=1.0, rail=None, build="railing", supports=None):
        """As in the kit, with the spindles a little further apart."""
        length = math.dist(a, b); p = self.kit.panel(name, "rail", build, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + high / 2), math.atan2(b[1] - a[1], b[0] - a[0]), 0.0, (length, high, 0.08), storey, supports=supports); n = max(2, round(length / 0.155))
        self.banister(p.mesh(None, True), [(-length / 2 + length * (i + 0.5) / n, 0, -high / 2) for i in range(n)], lambda x, y, zz: (x, y, zz), {**(rail or {}), "high": high - 0.03}); return p

    def shelf(self, name, x0, y0, x1, y1, z, high, storey, material="planks#7d5b3b@0.15", face=(0, 1), seed=1):
        """A bookcase. The books are spines and one line of tops, as in the kit, and a little thicker."""
        along = x1 - x0 > y1 - y0; w, d = (x1 - x0, y1 - y0) if along else (y1 - y0, x1 - x0)
        def fill(m, *_):
            q = Pen(m, 0, 0, -high / 2, math.atan2(-face[0], face[1])); q.box(-w / 2, -d / 2, 0, w / 2, d / 2 - 0.02, high, material); rows = max(2, int(high / 0.36)); r = dice(seed); step = (high - 0.1) / rows
            for e in (-1, 1): q.box(e * (w / 2 - 0.02) - 0.02, d / 2 - 0.02, 0, e * (w / 2 - 0.02) + 0.02, d / 2 + 0.03, high, material, "h- v-")
            for i in range(rows + 1): q.box(-w / 2 + 0.04, d / 2 - 0.02, 0.04 + i * step, w / 2 - 0.04, d / 2 + 0.03, 0.08 + i * step, material, "u- u+ v- h-" if i < rows else "u- u+ v-")
            for i in range(rows):
                h, u = 0.08 + i * step, -w / 2 + 0.05; q.pin(-w / 2 + 0.04, h, w / 2 - 0.04, h + step - 0.04, "paint#241d18@0.2", d / 2 - 0.018)
                while u < w / 2 - 0.09:
                    wide = min(0.055 + next(r) * 0.10, w / 2 - 0.05 - u); tall = min(step - 0.06, 0.19 + next(r) * 0.09); o = d / 2 + 0.024 - 0.02 * next(r); q.pin(u + 0.002, h, u + wide - 0.002, h + tall, BOOKS[int(next(r) * 7.99)], o); q.flat(u + 0.002, d / 2 - 0.018, u + wide - 0.002, o, h + tall, "canvas#b5ab95@0.3"); u += wide + (0.16 if next(r) < 0.1 else 0)
        return self.solid(name, x0, y0, x1, y1, z, z + high, storey, material, fill=fill)

    # Sets.

    def part(self, name, x0, y0, x1, y1, z0, z1, storey, set_=None, build="woodDoor", kind="parapet", **props):
        """A piece of furniture that stops people, and its mesh in building axes. All that lies on it is drawn into the same mesh."""
        p = self.kit.panel(name, kind, build, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), 0.0, 0.0, (x1 - x0, z1 - z0, y1 - y0), storey, set=set_, **props); return p.mesh((0, 0, 0), True)

    def rug(self, name, x0, y0, x1, y1, z, storey, set_="court", material="carpet#5b3a34@0.4", border=None, health=400):
        """A rug on the floor. The loose things of a set round about hang on it."""
        p = self.kit.slab(name, x0, y0, x1, y1, z + 0.022, 0.022, "woodFloor", storey, material, kind="floor", set=set_, health=health, surface="carpet"); m = p.box_mesh(True)
        if border:
            for a, b, c, d in ((x0, y0, x1, y0 + 0.08), (x0, y1 - 0.08, x1, y1), (x0, y0, x0 + 0.08, y1), (x1 - 0.08, y0, x1, y1)): m.face([(a, b, z + 0.024), (c, b, z + 0.024), (c, d, z + 0.024), (a, d, z + 0.024)], border, (0, 0, 1))
        return m

    def wall(self, x, y, z, face, m=None):
        """A pen on a wall that looks along `face`."""
        return Pen(m or self.on(x + face[0] * 0.4, y + face[1] * 0.4, z), x, y, z, math.atan2(-face[0], face[1]))

    def pen(self, x, y, z, turn=0.0, m=None): return Pen(m or self.on(x, y, z), x, y, z, turn)

    def trestle(self, name, x0, y0, x1, y1, z, storey, set_=None, high=0.76, top=WOOD, cloth=None):
        """A board on two trestles. Returns a pen that stands on the middle of its top."""
        m = self.part(name, x0, y0, x1, y1, z, z + high, storey, set_); w, d = (x1 - x0) / 2, (y1 - y0) / 2; q = Pen(m, (x0 + x1) / 2, (y0 + y1) / 2, z)
        if w < d: q = Pen(m, *q.o, math.pi / 2); w, d = d, w
        if cloth: q.box(-w, -d, 0.16, w, d, high, cloth)
        else:
            q.box(-w, -d, high - 0.045, w, d, high, top, "")
            for k in (-1, 1):
                for e in (-1, 1): q.bar((k * (w - 0.28) - 0.1, e * (d - 0.02), 0), (k * (w - 0.28), e * 0.08, high - 0.04), 0.05, 0.05, LUMBER, up=(0, 1, 0)); q.bar((k * (w - 0.28) + 0.1, e * (d - 0.02), 0), (k * (w - 0.28), e * 0.08, high - 0.04), 0.05, 0.05, LUMBER, up=(0, 1, 0))
        return Pen(m, q.o[0], q.o[1], z + high, q.turn)

    def crate(self, name, x0, y0, x1, y1, z, high, storey, set_=None, material="osb#b59468@0.35", mark=None):
        """A box with battens. Returns a pen on its lid."""
        m = self.part(name, x0, y0, x1, y1, z, z + high, storey, set_); q = Pen(m, (x0 + x1) / 2, (y0 + y1) / 2, z); w, d = (x1 - x0) / 2, (y1 - y0) / 2; q.box(-w, -d, 0, w, d, high, material)
        for h in (0.0, high - 0.09):
            for v, s in ((d, 1), (-d, -1)): q.face([(-w, v + 0.008 * s, h), (w, v + 0.008 * s, h), (w, v + 0.008 * s, h + 0.09), (-w, v + 0.008 * s, h + 0.09)], LUMBER, (0, s, 0))
            for u, s in ((w, 1), (-w, -1)): q.face([(u + 0.008 * s, -d, h), (u + 0.008 * s, d, h), (u + 0.008 * s, d, h + 0.09), (u + 0.008 * s, -d, h + 0.09)], LUMBER, (s, 0, 0))
        if mark: Pen(m, *q.p(0, d, 0), 0.0).write(mark, 0, high * 0.42, min(0.12, high * 0.25), INK, 0.004, fit=2 * w); Pen(m, *q.p(0, -d, 0), math.pi).write(mark, 0, high * 0.42, min(0.12, high * 0.25), INK, 0.004, fit=2 * w)
        return Pen(m, q.o[0], q.o[1], z + high)

    def iron(self, name, x, y, z0, z1, storey, tone="steel#3c4a44@0.35"):
        """A cast-iron column of 1903, with a base, a ring and a leafy head."""
        h = z1 - z0; p = self.kit.panel(name, "column", "steelColumn", (x, y, (z0 + z1) / 2), 0, 0, (0.24, h, 0.24), storey); m = p.mesh((0, 0, 0), True); q = Pen(m, x, y, z0)
        q.box(-0.15, -0.15, 0, 0.15, 0.15, 0.12, tone); m.lathe([(0.13, 0.12), (0.10, 0.2), (0.085, 0.3), (0.075, h - 0.55), (0.11, h - 0.5), (0.08, h - 0.44), (0.16, h - 0.14)], (x, y, z0), tone, 8); q.box(-0.18, -0.18, h - 0.14, 0.18, 0.18, h, tone)

    def wainscot(self, a, b, z, high=1.5, m=None, wood="planks#4f3322@0.2", rail="planks#3d2718@0.2", off=0.055):
        """Dark boarding with raised panels along a wall from a to b, seen from its left."""
        l = math.dist(a, b); q = Pen(m or self.on((a[0] + b[0]) / 2 - (b[1] - a[1]) / l * 0.4, (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * 0.4, z), *a, z, math.atan2(b[1] - a[1], b[0] - a[0])); q.pin(0, 0, l, high, wood, off); n = max(1, round(l / 0.75))
        q.box(0, off, high - 0.06, l, off + 0.05, high, rail, "v-"); q.box(0, off, 0, l, off + 0.03, 0.2, rail, "v- h-")
        for i in range(n): u0, u1 = l * i / n + 0.09, l * (i + 1) / n - 0.09; q.box(u0, off, 0.32, u1, off + 0.018, high - 0.2, "planks#5c3c28@0.2", "v- h-")

    def cut(self, rect, z, over, under):
        """Takes a rectangle out of the floor tiles at height z. What is left of a tile keeps its name; further pieces get a letter. Returns the names that changed."""
        x0, y0, x1, y1 = rect; self.open.append((*rect, z)); changed = []
        for f in [f for f in self.floors if abs(f[4] - z) < 0.01 and f[0] < x1 - 1e-3 and f[2] > x0 + 1e-3 and f[1] < y1 - 1e-3 and f[3] > y0 + 1e-3]:
            a, b, c, d, _, p = f; self.floors.remove(f); self.kit.panels.remove(p); self.kit.names.discard(p.name); changed.append(p.name); thick = p.props["size"][2]
            rest = [r for r in ((a, b, c, min(d, y0)), (a, max(b, y1), c, d), (a, max(b, y0), min(c, x0), min(d, y1)), (max(a, x1), max(b, y0), c, min(d, y1))) if r[2] - r[0] > 0.03 and r[3] - r[1] > 0.03]
            for k, r in enumerate(sorted(rest, key=lambda r: -(r[2] - r[0]) * (r[3] - r[1]))):
                q = self.kit.slab(p.name + ("" if k == 0 else "abcd"[k - 1]), *r, z, thick, p.props["build"], p.props["storey"], over, under, edge="paint#d8d0c2@0.2"); self.floors.append((*r, z, q))
        return changed
