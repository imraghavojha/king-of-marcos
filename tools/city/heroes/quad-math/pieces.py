"""Furniture for Mathematics, Derrick and Comal: light in triangles, solid where a man would hide behind it.

`Pieces(hall, floors, tops)` holds the building. A piece stands on storey k at (x, y) and turns with `turn`; with turn 0 its front looks to -y,
so what stands against the north wall has turn 0. `side` names the wall a thing stands or hangs on: n, s, e, w. `Room` measures from its walls.
Every solid piece is a panel of its own with a name that begins with the prefix, and comes after all older panels, so that their numbers stay.
"""
import math
import random
import re

from kit import NAMES, add, mul, newell

Q = math.pi / 2
TURN = {"n": 0.0, "s": math.pi, "e": -Q, "w": Q}
FACE = {"n": (0, -1), "s": (0, 1), "e": (-1, 0), "w": (1, 0)}
STEEL, GREY, GRAPH, DARK, PAPER = "steel#6d6e70@0.2", "paint#8b8f91@0.2", "paint#33373b@0.2", "paint#1b1c1e@0.1", "paint#ece6d6@0.1"
OAK, WALNUT, PINE, WHITE, SLATE = "planks#9a7850@0.12", "planks#5f432d@0.12", "planks#b9966a@0.12", "paint#dcdad2@0.15", "paint#26332c@0.15"
CHALK, RED, BLUE, GREEN, YELLOW = "paint#e4e7de@0.05", "paint#a8382e@0.1", "paint#3d6a9a@0.1", "paint#5b8a5a@0.1", "paint#d0a63c@0.1"
CLOTHS = {"red": "canvas#7d3330@0.3", "blue": "canvas#3f5670@0.3", "green": "canvas#57664a@0.3", "brown": "canvas#6f523a@0.3", "ochre": "canvas#a87f35@0.3", "grey": "canvas#6a6c6c@0.3", "wine": "canvas#5b2230@0.3"}
SPINES = ("canvas#4a2b28@0.35", "canvas#2e3a47@0.35", "canvas#5e5440@0.35", "canvas#39443a@0.35", "canvas#8f8671@0.35", "canvas#6e4a36@0.35")
LEAF = ("paint#4f6a45@0.1", "paint#5f7a4c@0.1", "paint#3f5a42@0.1")
SCREENS = ("paint#9fc4d8@0!0.45", "paint#c8d8b0@0!0.4", "paint#d8c8a0@0!0.4")

arc = lambda cx, cy, rx, ry, a0=0.0, a1=2 * math.pi, n=11, turn=0.0: [(cx + rx * math.cos(a) * math.cos(turn) - ry * math.sin(a) * math.sin(turn), cy + rx * math.cos(a) * math.sin(turn) + ry * math.sin(a) * math.cos(turn)) for a in (a0 + (a1 - a0) * i / n for i in range(n + 1))]
curve = lambda f, n=11, x0=0.08, x1=0.92: [(x0 + (x1 - x0) * i / n, f(i / n)) for i in range(n + 1)]
# Drawings as lines in a box one wide and one high. The colour is a number: 0 the ink of the sheet, 1 red, 2 blue, 3 green, 4 yellow.
DRAWN = {
    "axes": [(0, [(0.1, 0.92), (0.1, 0.12), (0.94, 0.12)]), (1, curve(lambda t: 0.15 + 0.7 * math.exp(-((t - 0.5) / 0.17) ** 2))), (2, curve(lambda t: 0.2 + 0.55 * t * t))],
    "pythagoras": [(0, [(0.4, 0.42), (0.62, 0.42), (0.4, 0.7), (0.4, 0.42)]), (2, [(0.4, 0.42), (0.4, 0.14), (0.62, 0.14), (0.62, 0.42)]), (3, [(0.4, 0.42), (0.18, 0.42), (0.18, 0.7), (0.4, 0.7)]), (1, [(0.62, 0.42), (0.84, 0.62), (0.62, 0.9), (0.4, 0.7)])],
    "circle": [(0, arc(0.5, 0.5, 0.3, 0.38)), (1, [(0.2, 0.5), (0.8, 0.5)]), (2, [(0.2, 0.5), (0.62, 0.85), (0.8, 0.5)]), (0, [(0.5, 0.5), (0.62, 0.85)])],
    "tree": [(0, [(0.5, 0.88), (0.28, 0.62), (0.16, 0.36)]), (0, [(0.5, 0.88), (0.72, 0.62), (0.6, 0.36)]), (0, [(0.28, 0.62), (0.4, 0.36)]), (0, [(0.72, 0.62), (0.84, 0.36)]), (1, [(0.6, 0.36), (0.52, 0.14)]), (1, [(0.6, 0.36), (0.68, 0.14)])],
    "graph": [(0, [(0.2, 0.25), (0.8, 0.3), (0.65, 0.8), (0.3, 0.75), (0.2, 0.25), (0.65, 0.8)]), (1, [(0.8, 0.3), (0.3, 0.75)]), *[(2, arc(x, y, 0.03, 0.04, n=6)) for x, y in ((0.2, 0.25), (0.8, 0.3), (0.65, 0.8), (0.3, 0.75))]],
    "layers": [(c, curve(lambda t, i=i: 0.16 + 0.15 * i + 0.09 * math.sin(t * 5 + i * 0.7) * (1 - 0.1 * i), 9)) for i, c in enumerate((2, 0, 1, 0, 3))],
    "water": [(0, [(0.08, 0.62), (0.3, 0.8), (0.42, 0.5), (0.92, 0.4)]), (2, curve(lambda t: 0.38 - 0.1 * t, 8)), (2, [(0.55, 0.46), (0.55, 0.2), (0.62, 0.2)]), (1, arc(0.76, 0.8, 0.07, 0.09, n=10))],
    "wind": [(2, arc(0.45, 0.52, 0.12 + 0.09 * i, 0.12 + 0.1 * i, 0.4, 5.4, 12)) for i in range(4)] + [(1, [(0.7, 0.18), (0.82, 0.4), (0.88, 0.7)])],
    "face": [(0, [(0.62, 0.12), (0.6, 0.26), (0.72, 0.3), (0.74, 0.44), (0.82, 0.5), (0.72, 0.64), (0.7, 0.8), (0.5, 0.92), (0.28, 0.84), (0.2, 0.6), (0.3, 0.38), (0.28, 0.12)]), (1, arc(0.45, 0.66, 0.16, 0.16, n=10)), (2, [(0.45, 0.5), (0.45, 0.82)]), (2, [(0.29, 0.66), (0.61, 0.66)])],
    "maze": [(0, [(0.1, 0.1), (0.1, 0.9), (0.9, 0.9), (0.9, 0.1), (0.25, 0.1), (0.25, 0.74), (0.75, 0.74), (0.75, 0.26), (0.42, 0.26), (0.42, 0.56), (0.58, 0.56)]), (1, [(0.17, 0.04), (0.17, 0.82), (0.82, 0.82), (0.82, 0.18), (0.33, 0.18), (0.33, 0.65), (0.66, 0.65), (0.66, 0.4), (0.5, 0.4)])],
    "blot": [(c, [(0.5 + s * u, v) for u, v in ((0.0, 0.2), (0.1, 0.12), (0.16, 0.3), (0.32, 0.26), (0.26, 0.46), (0.4, 0.62), (0.24, 0.66), (0.2, 0.86), (0.08, 0.74), (0.0, 0.8))]) for s, c in ((1, 0), (-1, 0))],
    "cave": [(0, [(0.05, 0.2), (0.12, 0.75), (0.5, 0.92), (0.88, 0.75), (0.95, 0.2), (0.05, 0.2)]), (4, [(0.7, 0.2), (0.74, 0.42), (0.78, 0.2)]), (4, [(0.76, 0.5), (0.72, 0.44)]), (1, [(0.36, 0.2), (0.36, 0.44), (0.42, 0.5)]), (0, [(0.15, 0.24), (0.15, 0.62), (0.22, 0.7)])],
}
INKS = {"dark": (CHALK, "paint#e29a86@0.05", "paint#9cc4e4@0.05", "paint#a4d09a@0.05", "paint#ecd27a@0.05"), "light": ("paint#2a3036@0.05", RED, BLUE, GREEN, YELLOW)}

# Letters drawn with a pen: lines on a grid of three by five, column and row of each point. A fifth of the triangles of true letters.
PEN = {c: [[(int(s[i]) / 2, int(s[i + 1]) / 4) for i in range(0, len(s), 2)] for s in lines.split("_")] for c, lines in (w.split(":") for w in (
    "A:0002142220_0222 B:000414231202_12211000 C:24040020 D:00041423211000 E:24040020_0212 F:240400_0212 G:240400202212 H:0004_2024_0222 I:1014 J:24211001 K:0004_240220 L:040020 M:0004122420 N:00042024 O:0004242000 P:0004242202 Q:0004242000_1120 "
    "R:0004242202_1220 S:240402222000 T:0424_1410 U:04002024 V:041024 W:0400122024 X:0024_0420 Y:041224_1210 Z:04240020 0:0004242000 1:031410 2:042422020020 3:04242000_0222 4:040222_2420 5:240402222000 6:240400202202 7:042410 8:0004242000_0222 9:220204242000 .:1011 ,:1110 ':1413 -:0222 /:0024 +:1113_0222 =:0121_0323 (:14020110 ):14220110 *:0123_0321 <:240220 >:042200 ?:0424221211").split())}

# What people leave on boards. A board takes some of these lines unless it gets its own.
NOTES = {
    "math": ("A2 + B2 = C2", "3X + 7 = 22", "X = 5", "S = N(N+1)/2", "1 + 1/2 + 1/4", "P(A) = 3/8", "DY/DX = 2X", "SIN 30 = 1/2", "LET N BE EVEN", "N2 IS EVEN TOO", "F(X) = X2 - 4", "X1 = 2  X2 = -2"),
    "earth": ("RAIN 860 MM/YEAR", "LIMESTONE 90 M", "FLOW 4.8 M3/S", "22 C ALL YEAR", "SLOPE 1/40", "CLAY OVER CHALK", "FLOOD 1998, 2015", "DEPTH 0 - 11 M", "N 29.9  W 97.9", "WHERE DOES IT GO?"),
}

# Coasts, coarse, as longitude and latitude in tens of degrees.
LANDS = {
    "north": [(-16.6, 6.8), (-14, 7.0), (-11, 6.9), (-9.4, 7.2), (-8.2, 6.8), (-9.4, 6.0), (-8.2, 5.5), (-7.8, 6.2), (-6.4, 6.0), (-5.6, 5.2), (-6.6, 4.4), (-7.6, 3.5), (-8.1, 2.6), (-8.2, 3.0), (-9.0, 3.0), (-9.7, 2.6), (-9.7, 2.0), (-9.0, 2.1), (-8.7, 2.1), (-8.9, 1.6), (-8.3, 1.0), (-7.8, 0.9), (-8.6, 1.1), (-9.6, 1.6), (-10.5, 2.0), (-11.0, 2.4), (-11.7, 3.2), (-12.4, 4.0), (-12.4, 4.8), (-13.2, 5.6), (-15.2, 6.0), (-16.4, 5.6), (-15.8, 5.9), (-16.6, 6.2)],
    "south": [(-7.8, 0.8), (-7.2, 1.2), (-6.1, 1.0), (-5.0, 0.2), (-3.5, -0.6), (-3.9, -1.6), (-4.8, -2.6), (-5.8, -3.6), (-6.4, -4.2), (-6.8, -5.4), (-7.5, -5.0), (-7.3, -3.6), (-7.0, -1.9), (-8.1, -0.6), (-8.0, 0.0)],
    "greenland": [(-7.0, 7.7), (-4.5, 8.2), (-2.0, 7.9), (-2.4, 7.0), (-4.3, 6.0), (-5.3, 6.8)],
    "africa": [(-1.6, 1.5), (-1.7, 2.1), (-0.9, 3.2), (-0.5, 3.6), (1.0, 3.7), (1.1, 3.3), (2.0, 3.1), (3.2, 3.1), (3.7, 2.2), (4.3, 1.2), (5.1, 1.1), (4.0, -0.4), (4.0, -1.5), (3.5, -2.3), (3.2, -2.9), (2.0, -3.5), (1.5, -2.4), (1.2, -1.2), (0.9, 0.0), (0.8, 0.45), (-0.8, 0.45)],
    "asia": [(-0.9, 3.7), (-0.9, 4.3), (-0.1, 4.4), (-0.4, 4.85), (0.8, 5.4), (0.9, 5.7), (1.8, 5.5), (2.2, 6.0), (1.8, 6.3), (2.4, 6.55), (1.9, 6.1), (1.1, 5.9), (0.5, 6.2), (1.4, 6.7), (2.6, 7.1), (4.1, 6.7), (6.8, 6.9), (7.3, 7.2), (10.4, 7.75), (13.0, 7.2), (16.0, 6.95), (18.0, 6.7), (16.3, 6.1), (16.0, 5.3), (15.6, 5.8), (14.2, 5.9), (13.6, 5.4), (14.0, 4.8), (12.8, 4.0), (12.9, 3.5), (12.2, 3.8), (12.1, 3.0), (10.9, 2.1), (10.8, 1.1), (10.2, 1.3), (10.4, 0.2), (9.8, 0.9), (9.8, 1.6), (9.0, 2.2), (8.0, 1.5), (7.7, 0.8), (7.3, 2.0), (6.6, 2.5), (5.7, 2.6), (4.8, 3.0), (5.9, 2.3), (5.2, 1.6), (4.3, 1.3), (3.5, 2.8), (3.6, 3.6), (2.7, 3.7), (2.9, 4.1), (2.3, 4.0), (2.2, 3.7), (1.9, 4.2), (1.3, 4.5), (1.7, 4.0), (1.0, 4.4), (0.3, 4.2), (-0.1, 3.7)],
    "australia": [(11.4, -2.2), (12.2, -1.8), (13.1, -1.2), (13.6, -1.5), (14.0, -1.7), (14.2, -1.1), (14.6, -1.9), (15.3, -2.6), (15.0, -3.7), (14.0, -3.8), (13.5, -3.4), (12.9, -3.2), (11.6, -3.4)],
    "islands": [(9.6, 0.5), (10.4, -0.1), (10.6, -0.6), (10.2, -0.4)], "borneo": [(10.9, 0.1), (11.7, 0.7), (11.7, -0.1), (11.5, -0.4), (11.0, -0.2)], "guinea": [(13.1, -0.1), (14.4, -0.4), (15.0, -1.0), (13.8, -0.8)],
    "japan": [(13.0, 3.3), (14.0, 3.6), (14.1, 4.2), (14.5, 4.35), (14.2, 3.6), (13.6, 3.4)], "britain": [(-0.5, 5.0), (0.1, 5.1), (-0.2, 5.6), (-0.4, 5.85), (-0.5, 5.5)], "madagascar": [(4.4, -1.7), (5.0, -1.4), (4.7, -2.5), (4.4, -2.4)],
}


def ears(poly):
    """Any simple outline, cut into triangles."""
    poly = [p for i, p in enumerate(poly) if p != poly[i - 1]]; area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(poly, poly[1:] + poly[:1])); poly = poly if area > 0 else poly[::-1]; out = []
    turn = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    while len(poly) > 3:
        for i in range(len(poly)):
            a, b, c = poly[i - 1], poly[i], poly[(i + 1) % len(poly)]
            if turn(a, b, c) > 1e-9 and not any(turn(a, b, p) >= 0 and turn(b, c, p) >= 0 and turn(c, a, p) >= 0 for p in poly if p not in (a, b, c)): out.append((a, b, c)); del poly[i]; break
        else: del poly[0]
    return out + [tuple(poly)]


WORLD = [t for land in LANDS.values() for t in ears(land)]; SMALL = sum(len(ears(LANDS[k])) for k in ("north", "south", "greenland", "africa", "asia", "australia"))


from kit import Arch, Facade  # noqa: E402


class Pieces:
    def __init__(self, hall, floors, tops, prefix="x."):
        self.kit, self.b, self.L, self.tops, self.prefix, self.count, self.rnd = hall.kit, hall.inside, floors, tops, prefix, {}, random.Random(2026); self.faces, self.seated, self.hanging, self.about, self.painted, self.low = {}, [], [], "math", {}, 1.145

    def walls(self, side):
        """Every wall whose face looks into a room on that side: from, to, where the face stands, bottom, top, and its opening."""
        if side not in self.faces:
            f = FACE[side]; out = self.faces[side] = []
            for q in self.kit.panels:
                if q.kind not in ("wall", "partition") or q.name.startswith(self.prefix): continue
                w, h, d = q.props["size"]; c, s = math.cos(q.yaw), math.sin(q.yaw)
                if abs(-s * f[0] + c * f[1]) < 0.99: continue
                along = c if f[0] == 0 else s; m = q.center[0] if f[0] == 0 else q.center[1]; face = (q.center[1] if f[0] == 0 else q.center[0]) + (f[0] + f[1]) * d / 2; o = q.props.get("opening"); z = q.center[2]
                out.append((q, (m - w / 2, m + w / 2, face, z - h / 2, z + h / 2, (min(m + along * o[0], m + along * o[2]), max(m + along * o[0], m + along * o[2]), z + o[1], z + o[3]) if o else None)))
        return self.faces[side]

    def check(self):
        """No piece in a wall, in another piece or in a doorway; nothing hung over a window or in the air. Says what is wrong."""
        wrong, corner = [], lambda c, yaw, w, d: [(c[0] + u * math.cos(yaw) - v * math.sin(yaw), c[1] + u * math.sin(yaw) + v * math.cos(yaw)) for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))]
        def deep(a, b):
            best = 9.0
            for r in (a, b):
                for i in (0, 1): e = (r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]); l = math.hypot(*e); A, B = ([(p[0] * e[0] + p[1] * e[1]) / l for p in s] for s in (a, b)); best = min(best, min(max(A), max(B)) - max(min(A), min(B)))
            return best
        shape = lambda q: corner(q.center, q.yaw, q.props["size"][0], q.props["size"][2]); high = lambda q: (q.center[2] - q.props["size"][1] / 2, q.center[2] + q.props["size"][1] / 2)
        new = [q for q in self.kit.panels if q.name.startswith(self.prefix) and q.kind != "floor"]; old = [q for q in self.kit.panels if not q.name.startswith(self.prefix) and q.kind not in ("floor", "roof", "stair")]; doors = []
        for q in self.kit.panels:
            o = q.props.get("opening")
            if o and q.kind in ("wall", "partition") and 1.9 < o[3] - o[1] < 2.7 and o[1] + q.props["size"][1] / 2 < 1.6: m = (o[0] + o[2]) / 2; doors.append((q.name, corner((q.center[0] + m * math.cos(q.yaw), q.center[1] + m * math.sin(q.yaw)), q.yaw, o[2] - o[0], 2.2), q.center[2] + o[1]))
        for i, a in enumerate(new):
            A, (z0, z1) = shape(a), high(a); where = f"{a.name} ({a.center[0]:.1f}, {a.center[1]:.1f}, {z0:.1f})"
            for b in (*old, *new[i + 1:]):
                w = high(b)
                if min(z1, w[1]) - max(z0, w[0]) < 0.08 or math.dist(a.center[:2], b.center[:2]) > 8: continue
                if deep(A, shape(b)) > 0.03: wrong.append(f"{where} stands {deep(A, shape(b)):.2f} in {b.name} ({b.center[0]:.1f}, {b.center[1]:.1f})")
            wrong += [f"{where} stands before the door in {n}" for n, D, z in doors if z0 < z + 1.2 and z1 > z + 0.4 and deep(A, D) > 0.03]
        for x, y, k, t in self.seated:
            z = self.L[k]; R = corner((x, y), t, 0.4, 0.4)
            for b in (*old, *new):
                w = high(b)
                if w[0] < z + 0.6 < w[1] and math.dist((x, y), b.center[:2]) < 8 and deep(R, shape(b)) > (0.24 if b in new else 0.02): wrong.append(f"chair ({x:.1f}, {y:.1f}, {z:.1f}) in {b.name}")
            wrong += [f"chair ({x:.1f}, {y:.1f}, {z:.1f}) before the door in {n}" for n, D, zz in doors if abs(zz - z) < 0.4 and deep(R, D) > 0.1]
        for what, x, y, side, w, z0, z1 in self.hanging:
            f = FACE[side]; u, face = (x, y) if f[0] == 0 else (y, x); held = 0.0
            for q, (a, b, at, lo, hi, hole) in self.walls(side):
                if abs(at - face) > 0.08 or hi < z1 - 0.1 or lo > z0: continue
                held += max(0.0, min(b, u + w / 2) - max(a, u - w / 2))
                if hole and min(hole[1], u + w / 2) - max(hole[0], u - w / 2) > 0.02 and min(hole[3], z1) - max(hole[2], z0) > 0.02: wrong.append(f"{what} ({x:.1f}, {y:.1f}, {z0:.1f}) {side} covers the opening of {q.name} at {hole[0]:.1f} to {hole[1]:.1f}")
            if held < w - 0.05: wrong.append(f"{what} ({x:.1f}, {y:.1f}, {z0:.1f}) {side} hangs in the air, {held:.2f} of {w:.2f} m")
        return wrong

    # ---- Where things go
    def name(self, what): self.count[what] = self.count.get(what, 0) + 1; return f"{self.prefix}{what}{self.count[what]}"
    def on(self, x, y, k): return self.b.on(x, y, self.L[k])

    def thing(self, what, x, y, w, d, high, k, turn=0.0, build="woodPost", kind="parapet", z=0.0, **more):
        """A solid piece; its mesh starts at the middle of its foot. z lifts it off the floor."""
        at = self.L[k] + z; return self.kit.panel(self.name(what), kind, build, (x, y, at + high / 2), turn, 0, (w, high, d), k, **more).mesh((x, y, at), True)

    def loose(self, x, y, k, turn):
        """A frame on the floor's own mesh for things that stop nobody: returns q(right, back, up)."""
        c, s = math.cos(turn), math.sin(turn); z = self.L[k]; return self.on(x, y, k), lambda u, v, h=0.0: (x + u * c - v * s, y + u * s + v * c, z + h)

    @staticmethod
    def block(m, q, a, b, mat, low=False):
        """A box between two corners of a turned frame, without its lower side."""
        (x0, y0, z0), (x1, y1, z1) = a, b; mid = q((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        for f in ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], [(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], [(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], *([[(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)]] if low else [])):
            p = [q(*v) for v in f]; c = tuple(sum(v[i] for v in p) / 4 - mid[i] for i in range(3)); m.face(p, mat, c)

    # ---- Seats and tables
    def chair(self, x, y, k, turn=0.0, seat=CLOTHS["wine"], frame=STEEL):
        """Somebody sits on it looking to -y when turn is 0."""
        m, q = self.loose(x, y, k, turn + self.rnd.uniform(-0.12, 0.12)); self.seated.append((x, y, k, turn)); self.block(m, q, (-0.21, -0.2, 0.42), (0.21, 0.22, 0.46), seat, True)
        for o in (-1, 1): m.face([q(-0.2, 0.2, 0.52), q(0.2, 0.2, 0.52), q(0.2, 0.26, 0.86), q(-0.2, 0.26, 0.86)], seat, tuple(b - a for a, b in zip(q(0, 0), q(0, o, 0))))
        for s in (-0.19, 0.19):
            for o in (-1, 1):
                n = tuple(b - a for a, b in zip(q(0, 0), q(o, 0, 0))); m.face([q(s, -0.17, 0), q(s, -0.11, 0.42), q(s, -0.19, 0.42)], frame, n); m.face([q(s, 0.24, 0), q(s, 0.23, 0.55), q(s, 0.15, 0.42)], frame, n)

    def chairs(self, pts, k, **more): [self.chair(x, y, k, t, **more) for x, y, t in pts]

    def armchair(self, x, y, k, turn=0.0, cloth="brown", w=0.86):
        m = self.thing("armchair", x, y, w, 0.84, 0.95, k, turn); c = CLOTHS.get(cloth, cloth); m.box((-w / 2 + 0.14, -0.42, 0.12), (w / 2 - 0.14, 0.2, 0.42), c, "z-"); m.box((-w / 2, 0.18, 0.1), (w / 2, 0.42, 0.95), c, "z-"); [m.box((s * (w / 2 - 0.07) - 0.07, -0.4, 0.1), (s * (w / 2 - 0.07) + 0.07, 0.18, 0.6), c, "z-") for s in (-1, 1)]; [m.box((u - 0.03, v - 0.03, 0), (u + 0.03, v + 0.03, 0.12), WALNUT, "z- z+") for u in (-w / 2 + 0.08, w / 2 - 0.08) for v in (-0.34, 0.34)]

    def sofa(self, x, y, k, turn=0.0, cloth="green", w=2.0): self.armchair(x, y, k, turn, cloth, w)

    def table(self, x, y, k, w=1.6, d=0.8, turn=0.0, top=OAK, high=0.74, legs=GRAPH, solid=True):
        m = self.thing("table", x, y, w, d, high, k, turn) if solid else None; m.box((-w / 2, -d / 2, high - 0.045), (w / 2, d / 2, high), top, "z-")
        for s in (-1, 1): m.box((s * (w / 2 - 0.12) - 0.03, -d / 2 + 0.06, 0), (s * (w / 2 - 0.12) + 0.03, d / 2 - 0.06, high - 0.045), legs, "z- z+")
        return m

    def round(self, x, y, k, r=0.55, seats=3, top=OAK, seat=CLOTHS["green"]):
        m = self.thing("round", x, y, r * 1.7, r * 1.7, 0.74, k); m.lathe([(r, 0.7), (r, 0.74), (0, 0.74)], (0, 0, 0), top, 12); m.tube((0, 0, 0), (0, 0, 0.7), 0.05, GRAPH, 5, caps=False); m.lathe([(0.3, 0), (0.06, 0.05)], (0, 0, 0), GRAPH, 8)
        for i in range(seats): a = 2 * math.pi * i / seats + 0.4; self.chair(x + (r + 0.32) * math.cos(a), y + (r + 0.32) * math.sin(a), k, a - Q, seat)

    def papers(self, m, x, y, z, n=3, w=0.8, d=0.3, seed=0):
        r = random.Random(seed * 31 + n)
        for i in range(n): u, v, h, t = x + r.uniform(-w / 2, w / 2), y + r.uniform(-d / 2, d / 2), 0.004 + 0.05 * (r.random() > 0.6), r.uniform(-0.4, 0.4); c, s = math.cos(t), math.sin(t); q = lambda a, b, e: (u + a * c - b * s, v + a * s + b * c, z + e); (self.block(m, q, (-0.1, -0.14, 0), (0.1, 0.14, h), r.choice((PAPER, *SPINES))) if h > 0.01 else m.face([q(-0.1, -0.14, h), q(0.1, -0.14, h), q(0.1, 0.14, h), q(-0.1, 0.14, h)], PAPER, (0, 0, 1)))

    def screen(self, m, x, y, z, turn=0.0, on=None, w=0.52):
        c, s = math.cos(turn), math.sin(turn); q = lambda a, b, e: (x + a * c - b * s, y + a * s + b * c, z + e); self.block(m, q, (-w / 2, -0.02, 0.12), (w / 2, 0.03, 0.12 + w * 0.6), DARK, True); m.face([q(-0.1, -0.08, 0.004), q(0.1, -0.08, 0.004), q(0.1, 0.1, 0.004), q(-0.1, 0.1, 0.004)], DARK, (0, 0, 1)); m.face([q(-0.03, 0.03, 0), q(0.03, 0.03, 0), q(0.03, 0.03, 0.14), q(-0.03, 0.03, 0.14)], DARK, (-s, c, 0))
        m.face([q(-w / 2 + 0.02, -0.023, 0.14), q(w / 2 - 0.02, -0.023, 0.14), q(w / 2 - 0.02, -0.023, 0.1 + w * 0.6), q(-w / 2 + 0.02, -0.023, 0.1 + w * 0.6)], SCREENS[on % 3] if on is not None else "paint#11161a@0.03", (s, -c, 0))

    def desk(self, x, y, k, turn=0.0, w=1.6, d=0.75, on=None, seed=1, top=OAK, seat=CLOTHS["blue"], screen=True, chair=True):
        """A desk somebody left. Who works at it sits on the -y side."""
        m = self.thing("desk", x, y, w, d, 0.74, k, turn); m.box((-w / 2, -d / 2, 0.7), (w / 2, d / 2, 0.74), top, "z-"); m.box((-w / 2 + 0.02, d / 2 - 0.05, 0.2), (w / 2 - 0.02, d / 2 - 0.02, 0.7), top, "z+ x- x+"); m.box((w / 2 - 0.44, -d / 2 + 0.04, 0.02), (w / 2 - 0.03, d / 2 - 0.05, 0.7), GREY, "z- z+"); m.box((-w / 2 + 0.02, -d / 2 + 0.06, 0), (-w / 2 + 0.06, d / 2 - 0.05, 0.7), GREY, "z- z+")
        if screen: self.screen(m, -0.15, 0.12, 0.74, 0.0, on); m.box((-0.38, -0.2, 0.74), (0.08, -0.06, 0.76), DARK, "z-")
        self.papers(m, w / 2 - 0.35, -0.02, 0.742, 3, 0.3, 0.4, seed)
        if chair: c, s = math.cos(turn), math.sin(turn); self.chair(x + (d / 2 + 0.3) * s, y - (d / 2 + 0.3) * c, k, turn + math.pi + self.rnd.uniform(-0.5, 0.5), seat)
        return m

    def row(self, x, y, k, turn, n, z=0.0, pitch=0.56, cloth=CLOTHS["wine"], gone=(), on=None):
        """A row of folding seats on one bar, looking to -y. It hides a man who lies down behind it."""
        w = n * pitch; more = {"supports": on} if on else {}; m = self.thing("seats", x, y, w, 0.5, 0.86, k, turn, z=z, **more); m.box((-w / 2 + 0.03, 0.02, 0.36), (w / 2 - 0.03, 0.08, 0.41), GRAPH, "x- x+")
        for i in range(n + 1): u = -w / 2 + pitch * i; [m.face([(u, -0.2, 0.0), (u, 0.2, 0.0), (u, 0.16, 0.62), (u, -0.14, 0.62)], GRAPH, (o, 0, 0)) for o in (-1, 1)]
        for i in range(n):
            u = -w / 2 + pitch * (i + 0.5); a = pitch / 2 - 0.035
            if i in gone: continue
            up = self.rnd.random() < 0.8  # most seats have folded up, some hang down
            if up: m.face([(u - a, 0.0, 0.42), (u + a, 0.0, 0.42), (u + a, 0.05, 0.8), (u - a, 0.05, 0.8)], cloth, (0, -1, 0))
            else: m.face([(u - a, -0.24, 0.45), (u + a, -0.24, 0.45), (u + a, 0.12, 0.43), (u - a, 0.12, 0.43)], cloth, (0, 0, 1)); m.face([(u - a, -0.24, 0.4), (u + a, -0.24, 0.4), (u + a, -0.24, 0.45), (u - a, -0.24, 0.45)], cloth, (0, -1, 0))
            m.face([(u - a, 0.12, 0.42), (u + a, 0.12, 0.42), (u + a, 0.23, 0.86), (u - a, 0.23, 0.86)], cloth, (0, -1, 0)); m.face([(u - a, 0.17, 0.36), (u + a, 0.17, 0.36), (u + a, 0.23, 0.86), (u - a, 0.23, 0.86)], GRAPH, (0, 1, 0))

    def tier(self, x0, y0, x1, y1, k, z, front, over="carpet#4b4742@0.3", edge="planks#5f432d@0.15"):
        """A step of a lecture hall: a solid wooden box from the floor up to z."""
        top = self.L[k] + z; p = self.kit.slab(self.name("tier"), x0, y0, x1, y1, top, z, "woodFloor", k, over); m = p.mesh((0, 0, 0), True); f = FACE[front]; a = {"w": (x0, y0, x0, y1), "e": (x1, y0, x1, y1), "s": (x0, y0, x1, y0), "n": (x0, y1, x1, y1)}
        for s, (u0, v0, u1, v1) in a.items(): m.face([(u0, v0, top - z), (u1, v1, top - z), (u1, v1, top), (u0, v0, top)], edge, (-FACE[s][0], -FACE[s][1], 0))
        return p

    # ---- Against walls
    def books(self, x, y, k, turn=0.0, w=1.8, high=2.1, d=0.34, wood=WALNUT, fill="books", back=False):
        """A bookcase. Books stand in runs of one colour; `fill` can also be boxes, rocks or jars. `back` fills both sides."""
        m = self.thing("shelf", x, y, w, d * (2 if back else 1), high, k, turn, "woodDoor"); n = max(2, int(high / 0.44)); dd = d if back else d / 2; m.box((-w / 2, -dd + 0.03, 0), (w / 2, dd - (0.03 if back else 0), high), wood, "z-"); r = random.Random(self.count["shelf"])
        for o in ((-1, 1) if back else (-1,)):
            f = o * dd
            for j in range(n):
                z0, step = 0.1 + j * (high - 0.12) / n, (high - 0.12) / n; m.quad((-w / 2 + 0.03, o * (dd - 0.026), z0), (w / 2 - 0.03, o * (dd - 0.026), z0), (w / 2 - 0.03, o * (dd - 0.026), z0 + step - 0.04), (-w / 2 + 0.03, o * (dd - 0.026), z0 + step - 0.04), "paint#241d18@0.2", (0, o, 0)); u = -w / 2 + 0.05
                while u < w / 2 - 0.12:
                    a = min(r.uniform(0.3, 0.85) if fill == "books" else r.uniform(0.16, 0.34), w / 2 - 0.05 - u); hh = r.uniform(0.18, 0.27) if fill != "rocks" else r.uniform(0.08, 0.18); mat = {"books": SPINES, "boxes": ("paint#b5925f@0.3", "paint#8f9a92@0.3", "paint#a98557@0.3"), "rocks": ("granite#8d6a5a@0.3", "granite#c9c0a8@0.3", "granite#5f6468@0.3", "granite#a88a5a@0.3"), "jars": ("paint#9ab0a8@0.03", "paint#b8a878@0.03", "paint#a88a78@0.03")}[fill]; c = r.choice(mat); hh = min(hh, step - 0.07)
                    if r.random() < 0.86: m.quad((u, f, z0), (u + a - 0.01, f, z0), (u + a - 0.01, f, z0 + hh), (u, f, z0 + hh), c, (0, o, 0)); None if z0 > 1.1 else m.quad((u, f, z0 + hh), (u + a - 0.01, f, z0 + hh), (u + a - 0.01, o * (dd - 0.03), z0 + hh), (u, o * (dd - 0.03), z0 + hh), "canvas#b5ab95@0.3" if fill == "books" else c, (0, 0, 1))
                    u += a + (0.0 if fill == "books" else 0.05)

    def drawers(self, x, y, k, turn=0.0, w=1.3, d=0.95, high=1.05, n=8, wood=OAK, top=None, what="drawers"):
        """A chest of flat drawers for maps, or with n=3 and a metal colour a filing cabinet."""
        m = self.thing(what, x, y, w, d, high, k, turn, "woodDoor" if wood in (OAK, WALNUT, PINE) else "metalSheet"); m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, high), wood, "z-")
        for j in range(n):
            z = 0.08 + (high - 0.12) * j / n; m.quad((-w / 2 + 0.03, -d / 2 - 0.004, z), (w / 2 - 0.03, -d / 2 - 0.004, z), (w / 2 - 0.03, -d / 2 - 0.004, z + 0.012), (-w / 2 + 0.03, -d / 2 - 0.004, z + 0.012), DARK, (0, -1, 0)); zz = z + (high - 0.12) / n / 2
            for u in ((-w / 4, w / 4) if w > 0.9 else (0,)): m.quad((u - 0.06, -d / 2 - 0.012, zz), (u + 0.06, -d / 2 - 0.012, zz), (u + 0.06, -d / 2 - 0.012, zz + 0.03), (u - 0.06, -d / 2 - 0.012, zz + 0.03), "steel#a8905a@0.2", (0, -1, 0))
        if top: self.papers(m, 0, 0, high + 0.002, top, w * 0.6, d * 0.5, int(x * 7))
        return m

    def files(self, x, y, k, turn=0.0, n=3, mat="paint#8d9288@0.2"):
        m = self.thing("files", x, y, 0.47 * n, 0.6, 1.3, k, turn, "metalSheet"); w = 0.47 * n; m.box((-w / 2, -0.3, 0), (w / 2, 0.3, 1.3), mat, "z-")
        for i in range(n):
            u = -w / 2 + 0.47 * i
            if i: m.quad((u - 0.005, -0.304, 0.05), (u + 0.005, -0.304, 0.05), (u + 0.005, -0.304, 1.28), (u - 0.005, -0.304, 1.28), DARK, (0, -1, 0))
            for j in range(4): m.quad((u + 0.15, -0.306, 0.25 + 0.31 * j), (u + 0.32, -0.306, 0.25 + 0.31 * j), (u + 0.32, -0.306, 0.28 + 0.31 * j), (u + 0.15, -0.306, 0.28 + 0.31 * j), GRAPH, (0, -1, 0))
        for j in range(1, 4): m.quad((-w / 2, -0.304, 0.02 + 0.32 * j), (w / 2, -0.304, 0.02 + 0.32 * j), (w / 2, -0.304, 0.03 + 0.32 * j), (-w / 2, -0.304, 0.03 + 0.32 * j), DARK, (0, -1, 0))

    def lockers(self, x, y, k, turn=0.0, n=6, mat="paint#7a8a86@0.25", high=1.85):
        w = 0.38 * n; m = self.thing("lockers", x, y, w, 0.42, high, k, turn, "metalSheet"); m.box((-w / 2, -0.21, 0), (w / 2, 0.21, high), mat, "z-")
        for i in range(n):
            u = -w / 2 + 0.38 * i; m.quad((u + 0.3, -0.214, 0.95), (u + 0.33, -0.214, 0.95), (u + 0.33, -0.214, 1.08), (u + 0.3, -0.214, 1.08), DARK, (0, -1, 0)); m.quad((u + 0.1, -0.214, high - 0.24), (u + 0.26, -0.214, high - 0.24), (u + 0.26, -0.214, high - 0.17), (u + 0.1, -0.214, high - 0.17), DARK, (0, -1, 0))
            if i: m.quad((u - 0.005, -0.213, 0.05), (u + 0.005, -0.213, 0.05), (u + 0.005, -0.213, high - 0.04), (u - 0.005, -0.213, high - 0.04), DARK, (0, -1, 0))

    def counter(self, x, y, k, turn=0.0, w=2.4, d=0.65, high=0.92, body=PINE, top="granite#3c4147@0.05", sink=False, stuff=None):
        m = self.thing("counter", x, y, w, d, high, k, turn, "woodDoor"); m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, high - 0.04), body, "z- z+"); m.box((-w / 2 - 0.02, -d / 2 - 0.03, high - 0.04), (w / 2 + 0.02, d / 2, high), top); n = max(1, round(w / 0.6))
        for i in range(1, n): u = -w / 2 + w * i / n; m.quad((u - 0.005, -d / 2 - 0.003, 0.08), (u + 0.005, -d / 2 - 0.003, 0.08), (u + 0.005, -d / 2 - 0.003, high - 0.06), (u - 0.005, -d / 2 - 0.003, high - 0.06), DARK, (0, -1, 0))
        if sink: m.quad((-0.28, -0.18, high + 0.003), (0.28, -0.18, high + 0.003), (0.28, 0.18, high + 0.003), (-0.28, 0.18, high + 0.003), "steel#565b5e@0.1", (0, 0, 1)); m.tube((0, 0.24, high), (0, 0.24, high + 0.26), 0.014, STEEL, 5, caps=False); m.beam((0, 0.25, high + 0.26), (0, 0.06, high + 0.24), 0.025, 0.025, STEEL)
        if stuff: stuff(m, high)
        return m

    def island(self, x, y, k, turn=0.0, w=2.6, seed=1):
        m = self.thing("island", x, y, w, 0.7, 0.85, k, turn, "concrete"); m.box((-w / 2, -0.35, 0), (w / 2, 0.35, 0.85), "concrete#b4afa4@0.25", "z- z+"); m.quad((-w / 2, -0.35, 0.8), (w / 2, -0.35, 0.8), (w / 2, 0.35, 0.8), (-w / 2, 0.35, 0.8), "canvas#4b3d30@0.4", (0, 0, 1))
        for o in (1, -1): m.box((-w / 2 + 0.05, min(o * 0.37, o * 0.78), 0.4), (w / 2 - 0.05, max(o * 0.37, o * 0.78), 0.45), OAK); [m.box((u - 0.03, min(o * 0.42, o * 0.72), 0), (u + 0.03, max(o * 0.42, o * 0.72), 0.4), GREY, "z- z+") for u in (-w / 2 + 0.4, w / 2 - 0.4)]
        for i in range(round(w / 0.75)): self.bush(m, -w / 2 + 0.4 + 0.75 * i, 0.07 * (-1) ** i, 0.8, 0.6 + 0.12 * (i % 3), seed + i, 6)

    def seat(self, x, y, k, turn=0.0, w=2.2, wood=OAK):
        m = self.thing("bench", x, y, w, 0.5, 0.85, k, turn); m.box((-w / 2, -0.25, 0.4), (w / 2, 0.16, 0.45), wood); m.box((-w / 2, 0.18, 0.5), (w / 2, 0.23, 0.85), wood); [m.box((s * (w / 2 - 0.2) - 0.03, -0.2, 0), (s * (w / 2 - 0.2) + 0.03, 0.2, 0.4), GRAPH, "z- z+") for s in (-1, 1)]; [m.box((s * (w / 2 - 0.2) - 0.03, 0.15, 0.4), (s * (w / 2 - 0.2) + 0.03, 0.18, 0.84), GRAPH, "z-") for s in (-1, 1)]

    def copier(self, x, y, k, turn=0.0):
        m = self.thing("copier", x, y, 0.75, 0.7, 1.12, k, turn, "metalSheet"); m.box((-0.37, -0.35, 0.03), (0.37, 0.35, 0.95), "paint#c9cac4@0.15", "z-"); m.box((-0.37, -0.3, 0.98), (0.37, 0.35, 1.12), GRAPH); m.box((0.05, -0.42, 0.95), (0.35, -0.3, 1.02), GRAPH); m.quad((0.08, -0.424, 0.96), (0.32, -0.424, 0.96), (0.32, -0.424, 1.01), (0.08, -0.424, 1.01), "paint#9fd0e0@0!0.4", (0, -1, 0))
        for j in range(3): m.quad((-0.33, -0.353, 0.14 + 0.24 * j), (0.33, -0.353, 0.14 + 0.24 * j), (0.33, -0.353, 0.16 + 0.24 * j), (-0.33, -0.353, 0.16 + 0.24 * j), GRAPH, (0, -1, 0))

    def drinks(self, x, y, k, turn=0.0, tone="paint#7a2a2a@0.15"):
        """A machine that sells cans; its front is a light in the dark."""
        m = self.thing("drinks", x, y, 1.0, 0.8, 1.85, k, turn, "metalSheet"); m.box((-0.5, -0.4, 0), (0.5, 0.4, 1.85), tone, "z-"); m.quad((-0.44, -0.404, 0.5), (0.22, -0.404, 0.5), (0.22, -0.404, 1.75), (-0.44, -0.404, 1.75), "paint#f2ead6@0!0.35", (0, -1, 0)); m.quad((-0.44, -0.404, 0.16), (0.22, -0.404, 0.16), (0.22, -0.404, 0.38), (-0.44, -0.404, 0.38), "paint#141414@0.1", (0, -1, 0)); m.quad((0.29, -0.404, 0.95), (0.44, -0.404, 0.95), (0.44, -0.404, 1.35), (0.29, -0.404, 1.35), GRAPH, (0, -1, 0))
        for j in range(4):
            for i in range(5): u, z = -0.4 + 0.125 * i, 0.55 + 0.3 * j; m.quad((u, -0.42, z), (u + 0.08, -0.42, z), (u + 0.08, -0.42, z + 0.17), (u, -0.42, z + 0.17), (RED, BLUE, GREEN, YELLOW, GREY)[(i + 2 * j) % 5], (0, -1, 0))

    def bed(self, x, y, k, turn=0.0, cloth="blue"):
        """A camp bed with a blanket: somebody has slept here."""
        m = self.thing("bed", x, y, 2.0, 0.8, 0.46, k, turn); m.box((-1.0, -0.38, 0.26), (1.0, 0.38, 0.3), CLOTHS["green"]); [m.box((u - 0.02, v - 0.02, 0), (u + 0.02, v + 0.02, 0.26), STEEL, "z- z+") for u in (-0.9, 0, 0.9) for v in (-0.34, 0.34)]; m.box((-0.95, -0.25, 0.3), (-0.55, 0.25, 0.42), "canvas#d8d0bc@0.3", "z-"); m.box((-0.4, -0.39, 0.3), (1.0, 0.37, 0.38), CLOTHS[cloth], "z-"); m.box((-0.42, -0.4, 0.36), (-0.1, 0.2, 0.46), CLOTHS[cloth], "z-")

    # ---- Loose life
    def bush(self, m, x, y, z, high, seed, n=6):
        for i in range(n):
            a = seed * 1.7 + i * 2.4; r = high * (0.35 + 0.12 * ((i * 5 + seed) % 4)); c, s = math.cos(a), math.sin(a); w = 0.055 + 0.02 * (i % 3); p = lambda t, o: (x + c * r * t - s * w * o, y + s * r * t + c * w * o, z + high * (1.5 * t - 0.65 * t * t))
            for o in (1, -1): m.face([p(0.0, -0.3), p(0.0, 0.3), p(0.6, 1), p(1, 0), p(0.6, -1)], LEAF[(i + seed) % 3], (-c * o, -s * o, 0.6 * o))

    def plant(self, x, y, k, seed=1, high=1.0, pot="paint#8a4f38@0.25"):
        m = self.on(x, y, k); z = self.L[k]; m.lathe([(0.15, 0.0), (0.21, 0.38), (0.18, 0.38), (0.17, 0.34), (0.0, 0.34)], (x, y, z), pot, 6); self.bush(m, x, y, z + 0.34, high, seed, 6)

    def rug(self, x, y, k, w, d, mat="carpet#7a3b30@0.3", rim="carpet#c0a878@0.3", turn=0.0):
        m, q = self.loose(x, y, k, turn)
        for i, (g, c) in enumerate(((0.0, rim), (0.14, mat), (0.5, rim), (0.56, mat))):
            if w / 2 - g > 0.2 and d / 2 - g > 0.2: h = 0.008 + 0.003 * i; m.face([q(-w / 2 + g, -d / 2 + g, h), q(w / 2 - g, -d / 2 + g, h), q(w / 2 - g, d / 2 - g, h), q(-w / 2 + g, d / 2 - g, h)], c, (0, 0, 1))

    def boxes(self, x, y, k, turn=0.0, seed=1):
        m = self.thing("boxes", x, y, 1.2, 0.75, 1.1, k, turn); tone = ("paint#a98557@0.35", "paint#b5925f@0.35", "paint#97744a@0.35")
        for i, (u, v, z, w, d, h) in enumerate(((-0.32, 0.0, 0, 0.54, 0.7, 0.42), (0.3, 0.03, 0, 0.56, 0.6, 0.5), (-0.3, -0.04, 0.42, 0.5, 0.5, 0.36), (0.28, 0.0, 0.5, 0.46, 0.46, 0.3), (-0.28, 0.02, 0.78, 0.4, 0.4, 0.32))): m.box((u - w / 2, v - d / 2, z), (u + w / 2, v + d / 2, z + h), tone[(i + seed) % 3], "z-"); None if i < 3 else m.quad((u - 0.03, v - d / 2, z + h + 0.002), (u + 0.03, v - d / 2, z + h + 0.002), (u + 0.03, v + d / 2, z + h + 0.002), (u - 0.03, v + d / 2, z + h + 0.002), PAPER, (0, 0, 1))

    def coats(self, x, y, k, side, n=5, w=1.6):
        """Hooks on a wall, half of them with a coat or a bag."""
        f = FACE[side]; m = self.on(x + f[0] * 0.4, y + f[1] * 0.4, k); r = (-f[1], f[0]); z = self.L[k]; at = lambda u, v, o: (x + r[0] * u + f[0] * o, y + r[1] * u + f[1] * o, z + v); m.beam(at(-w / 2, 1.7, 0.015), at(w / 2, 1.7, 0.015), 0.1, 0.03, WALNUT, up=(*f, 0), caps=False)
        for i in range(n):
            u = -w / 2 + w * (i + 0.5) / n; m.beam(at(u, 1.68, 0.03), at(u, 1.7, 0.1), 0.02, 0.02, STEEL, caps=False)
            if self.rnd.random() < 0.6: c = self.rnd.choice(list(CLOTHS.values())); long = self.rnd.choice((0.5, 0.85, 1.0)); m.face([at(u - 0.2, 1.64 - long, 0.12), at(u + 0.2, 1.64 - long, 0.12), at(u + 0.13, 1.55, 0.14), at(u, 1.68, 0.1), at(u - 0.13, 1.55, 0.14)], c, (*f, 0)); [m.face([at(u + s * 0.2, 1.64 - long, 0.12), at(u + s * 0.13, 1.55, 0.14), at(u + s * 0.06, 1.6, 0.02), at(u + s * 0.12, 1.64 - long, 0.02)], c, (r[0] * s, r[1] * s, 0)) for s in (-1, 1)]

    # ---- On walls. (x, y) is a point of the wall's face
    def strokes(self, m, at, lines, w, h, out, inks, thick=0.012):
        for col, pts in lines:
            pts = [((u - 0.5) * w, v * h) for u, v in pts]
            for a, c in zip(pts, pts[1:]):
                l = math.dist(a, c)
                if l > 1e-4: nx, nz = -(c[1] - a[1]) / l * thick / 2, (c[0] - a[0]) / l * thick / 2; m.quad(at(a[0] + nx, a[1] + nz, 0.004), at(c[0] + nx, c[1] + nz, 0.004), at(c[0] - nx, c[1] - nz, 0.004), at(a[0] - nx, a[1] - nz, 0.004), inks[col], out)

    def sheet(self, x, y, k, side, w, h, low, field, frame="paint#2a2624@0.1", deep=0.03):
        """A framed sheet on a wall of any name: returns the mesh, at(right, up, out) and the wall's direction."""
        f = FACE[side]; self.hanging.append(("sheet", x, y, side, w, self.L[k] + low, self.L[k] + low + h)); m, at, r = self.b.hung(x, y, self.L[k] + low, f, w, h, frame, field, deep); return m, lambda u, v, o=0.0: at(u, v, deep + 0.002 + o), (*f, 0), r

    def picture(self, x, y, k, side, what, w=1.2, h=0.9, low=1.2, dark=False):
        m, at, f, r = self.sheet(x, y, k, side, w, h, low, SLATE if dark else PAPER); self.strokes(m, at, DRAWN[what], w - 0.1, h, f, INKS["dark" if dark else "light"])

    def pen(self, m, at, words, u, v, high, ink, out, fit, centre=True, thick=None):
        """Words in a plain hand. u is their middle, or their beginning when not centred; `fit` is the room they have."""
        words = words.upper()
        for real, game in NAMES.items():
            if real != game and re.search(rf"\b{re.escape(real)}\b", words): raise ValueError(f"'{words}' shows the real name {real}")
        high = min(high, 0.95 * fit / (0.75 * len(words) - 0.2)); w = 0.75 * high; u -= (len(words) * w - 0.2 * high) / 2 if centre else 0
        for i, c in enumerate(words):
            for line in PEN.get(c, ()): self.strokes(m, lambda a, b, o: at(u + w * i + a, v + b, o), [(0, [(0.5 + x * 0.55 * high, y * high) for x, y in line])], 1, 1, out, (ink,), thick or 0.12 * high)

    def board(self, x, y, k, side, w=3.0, h=1.25, low=0.9, drawn=None, rows=5, seed=1, dark=True, stop=None, words=None, about=None):
        """A blackboard (or a white one) as its last user left it: a drawing on the left, lines of work on the right, chalk in the tray."""
        m, at, f, r = self.sheet(x, y, k, side, w, h, low, SLATE if dark else "paint#eceeea@0.04", WALNUT if dark else GREY); inks = INKS["dark" if dark else "light"]; left = -w / 2 + 0.15; q = lambda a, b: tuple(a[i] + b[i] for i in range(3))
        if drawn: s = min(h - 0.2, w * 0.4); self.strokes(m, lambda u, v, o: at(left + s / 2 + u, 0.1 + v, o), DRAWN[drawn], s, s, f, inks, 0.012); left += s + 0.2
        if words: self.pen(m, at, words, 0, h - 0.23, 0.15, inks[0], f, w - 0.3)
        if rows:
            pool = NOTES[about or self.about]; r_ = random.Random(seed); lines = list(rows) if not isinstance(rows, int) else [pool[(seed * 3 + i) % len(pool)] for i in range(min(rows, 3))]; top = h - (0.42 if words else 0.18); step = min(0.34, (top - 0.08) / len(lines)); size = min(0.14, step * 0.62)
            if stop is not None: lines[-1] = lines[-1][:max(2, round(len(lines[-1]) * stop))]
            for i, line in enumerate(lines): self.pen(m, at, line, left + r_.uniform(0, 0.12), top - step * (i + 1) + 0.06, size, inks[0 if (i + seed) % 5 else 4], f, w / 2 - left - 0.2, False)
        a, c = at(-w / 2, -0.02, 0.0), at(w / 2, -0.02, 0.0); m.beam(q(a, mul(f, 0.05)), q(c, mul(f, 0.05)), 0.1, 0.02, WALNUT if dark else GREY); [m.beam(at(u, 0.0, 0.06), at(u + 0.07, 0.0, 0.06), 0.016, 0.016, c_) for u, c_ in ((w * 0.2, inks[0]), (w * 0.26, inks[1]), (-w * 0.3, inks[0]))]
        return m, at, f, r

    def map(self, x, y, k, side, w=2.6, low=0.95, field="paint#a9c3cc@0.12", land=("paint#c8b98a@0.12", "paint#a9b483@0.12", "paint#d2a77c@0.12"), title="THE WORLD"):
        """A map of the world on rollers."""
        h = w * 0.56; m, at, f, r = self.sheet(x, y, k, side, w, h, low, field, "paint#e6dcc0@0.15", 0.012); s = (w - 0.12) / 36.5
        for i, t in enumerate(WORLD): None if w < 3.5 and i > SMALL else m.face([at(a * s, (b + 6.4) * s * 1.18 + 0.05, 0.002) for a, b in t], land[(i // 6) % len(land)], f)
        for lat in (-3, 0, 3, 6): m.quad(*[at(u, (lat + 6.4) * s * 1.18 + 0.05 + v, 0.003) for u, v in ((-w / 2 + 0.05, 0), (w / 2 - 0.05, 0), (w / 2 - 0.05, 0.006), (-w / 2 + 0.05, 0.006))], "paint#7d8f92@0.1", f)
        for v in (-0.02, h + 0.02): m.tube(at(-w / 2 - 0.06, v, 0.01), at(w / 2 + 0.06, v, 0.01), 0.022, WALNUT, 5)
        if title: self.pen(m, lambda u, v, o: at(u, v, 0.003 + o), title, 0, 0.05, 0.07, "paint#4a3a2a@0.1", f, w * 0.5)

    def ground(self, m, at, data, w, d, rise=0.5, base=0.05, tint=None, name="town", river=True, coarse=2):
        """Relief on a mesh: at(right, back, up). Heights come from the survey, stretched so that a hand feels them."""
        g = data[name]; rows = [r[::coarse] for r in g["rows"][::coarse]]; nz, nx = len(rows) - 1, len(rows[0]) - 1; lo, hi = min(map(min, rows)), max(map(max, rows)); up = lambda v: base + rise * (v - lo) / (hi - lo); P = lambda i, j: at(-w / 2 + w * i / nx, d / 2 - d * j / nz, up(rows[j][i]))
        tint = tint or ("paint#7d9460@0.2", "paint#a3a868@0.2", "paint#c2ad74@0.2", "paint#b98d5e@0.2", "paint#9c6b4c@0.2")
        o = at(0, 0, 0); n = tuple(b - a for a, b in zip(o, at(0, 0, 1)))
        for j in range(nz):
            for i in range(nx):
                q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; v = (rows[j][i] + rows[j][i + 1] + rows[j + 1][i + 1] + rows[j + 1][i]) / 4; c = tint[min(len(tint) - 1, int(len(tint) * (v - lo) / (hi - lo + 1)))]
                m.face([q[0], q[1], q[2]], c, n); m.face([q[0], q[2], q[3]], c, n)
        for e in ([P(i, 0) for i in range(nx + 1)], [P(i, nz) for i in range(nx + 1)], [P(0, j) for j in range(nz + 1)], [P(nx, j) for j in range(nz + 1)]):  # the cut edge, brown like a slice of earth
            for a, b in zip(e, e[1:]):
                c = tuple(p - q for p, q in zip(mul(add(a, b), 0.5), at(0, 0, 0))); drop = lambda p: add(p, mul(n, -(sum((p[i] - o[i]) * n[i] for i in range(3))))); m.face([a, b, drop(b), drop(a)], "paint#6b4f38@0.2", tuple(c[i] - n[i] * sum(c[t] * n[t] for t in range(3)) for i in range(3)))
        x0, z0, x1, z1 = g["box"]
        def spot(x, z):
            i, j = min(max((x - x0) / (x1 - x0) * nx, 0), nx - 1e-6), min(max((z - z0) / (z1 - z0) * nz, 0), nz - 1e-6); a, b = int(i), int(j); u, v = i - a, j - b
            h = (rows[b][a] + (rows[b][a + 1] - rows[b][a]) * u + (rows[b + 1][a + 1] - rows[b][a + 1]) * v) if u >= v else (rows[b][a] + (rows[b + 1][a + 1] - rows[b + 1][a]) * u + (rows[b + 1][a] - rows[b][a]) * v); return at(-w / 2 + w * i / nx, d / 2 - d * j / nz, up(h) + 0.006)
        if river:
            for line in data["rivers"]:
                pts = [p for p in line if x0 < p[0] < x1 and z0 < p[1] < z1]
                for a, b in zip(pts, pts[1:]):
                    l = math.dist(a, b)
                    if 1 < l < 400: k = w / (x1 - x0); t = 0.014 / k / l; e = (-(b[1] - a[1]) * t, (b[0] - a[0]) * t); m.face([spot(a[0] + e[0], a[1] + e[1]), spot(b[0] + e[0], b[1] + e[1]), spot(b[0] - e[0], b[1] - e[1]), spot(a[0] - e[0], a[1] - e[1])], "paint#4f8fb0@0.03", n)
        return spot

    def globe(self, x, y, k, r=0.45, high=1.1, turn=0.6, tint="paint#8fb0bc@0.05"):
        """A globe on a stand. The coasts lie on it as they do on the maps."""
        m = self.thing("globe", x, y, r * 1.9, r * 1.9, high + r, k); c = (0, 0, high); m.lathe([(0.0, -r)] + [(r * math.cos(a), r * math.sin(a)) for a in (math.radians(-90 + 180 * i / 6) for i in range(1, 6))] + [(0.0, r)], c, tint, 12)
        def on(lon, lat, q=1.03 if r > 0.6 else 1.07): a, b = math.radians(lon * 10) + turn, math.radians(lat * 10); return (r * q * math.cos(b) * math.cos(a), r * q * math.cos(b) * math.sin(a), high + r * q * math.sin(b))
        for i, t in enumerate(WORLD):
            for (p, q, s) in self.finer(t, 3.0 if r > 0.6 else 7.0): v = [on(*p), on(*q), on(*s)]; n = tuple(sum(e[i_] for e in v) / 3 - c[i_] for i_ in range(3)); m.face(v, ("paint#c8b98a@0.12", "paint#a9b483@0.12", "paint#d2a77c@0.12")[(i // 6) % 3], n)
        m.lathe([(r * 0.7, 0.0), (r * 0.55, 0.05), (0.05, 0.08), (0.05, high - r)], (0, 0, 0), WALNUT, 8)
        ring = [(r * 1.1 * math.cos(a), r * 1.1 * math.sin(a)) for a in (2 * math.pi * i / 12 for i in range(13))]
        for a, b in zip(ring, ring[1:]): m.beam((a[0], 0, high + a[1]), (b[0], 0, high + b[1]), 0.05, 0.012, "steel#a8905a@0.15", up=(a[0] + b[0], 0, a[1] + b[1]), caps=False)

    @staticmethod
    def finer(t, long=4.2):
        """A large triangle on a sphere sinks into it: cut it at its longest side."""
        todo, out = [t], []
        while todo:
            a, b, c = todo.pop(); d = [(math.dist(a, b), a, b, c), (math.dist(b, c), b, c, a), (math.dist(c, a), c, a, b)]; l, p, q, r = max(d)
            if l < long: out.append((a, b, c))
            else: m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); todo += [(p, m, r), (m, q, r)]
        return out

    def plate(self, x, y, k, side, words, tint=GRAPH, w=0.32):
        f = FACE[side]; m = self.on(x + f[0] * 0.4, y + f[1] * 0.4, k); r = (-f[1], f[0]); z = self.L[k]; q = lambda u, v, o: (x + r[0] * u + f[0] * o, y + r[1] * u + f[1] * o, z + 1.5 + v); m.face([q(-w / 2, -0.09, 0.012), q(w / 2, -0.09, 0.012), q(w / 2, 0.1, 0.012), q(-w / 2, 0.1, 0.012)], tint, (*f, 0)); self.pen(m, lambda u, v, o: q(u, v, 0.012 + o), words, 0, -0.035, 0.08, "paint#eee8da@0.05", (*f, 0), w)

    def big(self, x, y, k, side, words, high=0.4, z=1.9, mat="paint#5a4634@0.1", wide=5.0):
        f = FACE[side]; wide = min(wide, len(words) * high * 0.85); self.hanging.append(("letters", x, y, side, wide, self.L[k] + z, self.L[k] + z + high)); m = self.on(x + f[0] * 0.4, y + f[1] * 0.4, k); m.text(words, (x + f[0] * 0.004, y + f[1] * 0.004, self.L[k] + z), high, mat, 0.008, right=(-f[1], f[0], 0), fit=wide)

    # ---- Light
    def line(self, x0, y0, x1, y1, k, circuit, candela=900, radius=9, color="#fff1dc", hang=0.0, light=True, wide=0.1, glow=0.5):
        """A long lamp under the ceiling between two points, with one real light in its middle."""
        z = self.tops[k] - hang; x, y = (x0 + x1) / 2, (y0 + y1) / 2; m = self.b.above(x, y, self.L[k]); a, b = (min(x0, x1), min(y0, y1)), (max(x0, x1), max(y0, y1)); g = wide / 2; along = b[0] - a[0] > b[1] - a[1]
        lo, hi = ((a[0], y - g), (b[0], y + g)) if along else ((x - g, a[1]), (x + g, b[1])); m.box((*lo, z - 0.05), (*hi, z), f"paint#fbf7ee@0!{glow}", "z+" if not hang else "")
        if hang: [m.beam((u, v, z), (u, v, self.tops[k]), 0.012, 0.012, STEEL, up=(1, 0, 0), caps=False) for u, v in (((a[0] + 0.3, y), (b[0] - 0.3, y)) if along else ((x, a[1] + 0.3), (x, b[1] - 0.3)))]
        if light: self.kit.light((x, y, z - 0.4), color, candela, radius, circuit)

    def shade(self, x, y, k, circuit, hang=1.1, r=0.24, tint="paint#3f5a42@0.15", candela=350, radius=6, color="#ffdcae"):
        """A lamp with a shade on a cord: light for one table."""
        top = self.tops[k]; z = top - hang; m = self.b.above(x, y, self.L[k]); m.beam((x, y, z + 0.16), (x, y, top), 0.012, 0.012, DARK, up=(1, 0, 0), caps=False)
        for i in range(6):
            a, b = 2 * math.pi * i / 6, 2 * math.pi * (i + 1) / 6; p = lambda q, t, h: (x + q * math.cos(t), y + q * math.sin(t), h); f = [p(r, a, z), p(r, b, z), p(0.05, b, z + 0.17), p(0.05, a, z + 0.17)]; n = (math.cos((a + b) / 2), math.sin((a + b) / 2), 0.6); m.face(f, tint, n); m.face(f, "paint#f4ead2@0!0.25", mul(n, -1))
        m.face([(x + 0.09 * math.cos(math.pi * i / 3), y + 0.09 * math.sin(math.pi * i / 3), z + 0.04) for i in range(6)], "paint#fff1d6@0!0.8", (0, 0, -1)); self.kit.light((x, y, z - 0.15), color, candela, radius, circuit)

    def lamp(self, x, y, k, circuit, turn=0.0, tint="ochre", candela=220, radius=5):
        """A standing lamp with a cloth shade, beside an armchair."""
        m = self.on(x, y, k); z = self.L[k]; m.lathe([(0.15, 0.0), (0.03, 0.04)], (x, y, z), DARK, 7); m.tube((x, y, z + 0.03), (x, y, z + 1.4), 0.014, DARK, 4, caps=False); m.lathe([(0.2, 1.35), (0.12, 1.62)], (x, y, z), "canvas#e8cf9a@0!0.4", 9); self.kit.light((x, y, z + 1.45), "#ffcf96", candela, radius, circuit)


class Room:
    """Four walls. at(side, c, off): c is the building's own x on the north and south walls and its y on the others, `off` metres into the room."""

    def __init__(self, pieces, k, x0, y0, x1, y1, paint=None, sides="nsew"):
        self.p, self.k, self.x0, self.y0, self.x1, self.y1 = pieces, k, x0, y0, x1, y1
        if paint: self.paint(paint, sides)

    def at(self, side, c, off=0.0): return {"n": (c, self.y1 - off), "s": (c, self.y0 + off), "e": (self.x1 - off, c), "w": (self.x0 + off, c)}[side]

    def put(self, what, side, c, deep=0.0, *more, **named):
        """A piece that stands with its back to a wall; `deep` is half its depth."""
        x, y = self.at(side, c, deep + 0.06); return getattr(self.p, what)(x, y, self.k, TURN[side], *more, **named)

    def hang(self, what, side, c, *more, **named): x, y = self.at(side, c, 0.003); return getattr(self.p, what)(x, y, self.k, side, *more, **named)

    def floor(self, mat, inset=0.0):
        """Another floor covering, wall to wall or, with `inset`, a field with the old floor round it."""
        z, a = self.p.L[self.k] + 0.005, inset; self.p.on((self.x0 + self.x1) / 2, (self.y0 + self.y1) / 2, self.k).face([(self.x0 + a, self.y0 + a, z), (self.x1 - a, self.y0 + a, z), (self.x1 - a, self.y1 - a, z), (self.x0 + a, self.y1 - a, z)], mat, (0, 0, 1))

    def lines(self, n, along, circuit, candela=900, lit=None, **more):
        for i in range(n):
            t = (i + 0.5) / n; on = lit is None or i in lit
            if along == "x": y = self.y0 + (self.y1 - self.y0) * t; self.p.line(self.x0 + 0.8, y, self.x1 - 0.8, y, self.k, circuit, candela, light=on, **more)
            else: x = self.x0 + (self.x1 - self.x0) * t; self.p.line(x, self.y0 + 0.8, x, self.y1 - 0.8, self.k, circuit, candela, light=on, **more)

    def paint(self, mat, sides="nsew", low=None, high=None):
        """Colour on the walls above the dado, on the wall panels themselves, round doors and windows."""
        L = self.p.L[self.k]; top = self.p.tops[self.k] if high is None else L + high; low = L + (self.p.low if low is None else low)
        for side in sides:
            f = FACE[side]; line = {"n": self.y1, "s": self.y0, "e": self.x1, "w": self.x0}[side]; u0, u1 = (self.x0, self.x1) if f[0] == 0 else (self.y0, self.y1)
            for q, (a, b, face, z0, z1, hole) in self.p.walls(side):
                if abs(face - line) > 0.1 or z1 < low + 0.1 or z0 > top - 0.1: continue
                a, b, z0, z1 = max(a, u0), min(b, u1), max(z0, low), min(z1, top)
                if b - a < 0.05: continue
                parts = [(a, b, z0, z1)]; self.p.painted.setdefault(q.name, []).append((side, a, b, z1))
                if hole: h0, h1, k0, k1 = max(hole[0] - 0.03, a), min(hole[1] + 0.03, b), max(hole[2], z0), min(hole[3] + (0.12 if hole[2] < L + 0.1 else 0.0), z1); h0, h1 = (h0 - 0.09, h1 + 0.09) if hole[2] < L + 0.1 else (h0, h1); parts = [(a, h0, z0, z1), (h1, b, z0, z1), (h0, h1, z0, k0), (h0, h1, k1, z1)] if h1 > h0 else parts
                m = q.mesh((0, 0, 0), True); c, s = math.cos(q.yaw), math.sin(q.yaw); at = lambda u, z: (lambda x, y: (x * c + y * s, y * c - x * s, z))(*((u, face + f[1] * 0.004) if f[0] == 0 else (face + f[0] * 0.004, u)))
                for p0, p1, r0, r1 in parts:
                    if p1 - p0 > 0.02 and r1 - r0 > 0.02: m.face([at(p0, r0), at(p1, r0), at(p1, r1), at(p0, r1)], mat, (f[0] * c + f[1] * s, f[1] * c - f[0] * s, 0))


class Plan:
    """New partitions for a shell that had none. They come after every old panel and are called in.*"""

    def __init__(self, pieces, looks=None): self.p, self.looks = pieces, looks or pieces.b.looks

    @staticmethod
    def door(at, leaf="open", **k): return {"at": at, "wide": 1.1, "high": 2.2, "leaf": leaf, "panels": "half", "casing": 0.07, "knob": False, **k}

    @staticmethod
    def gap(at, w=2.4, high=2.6): return {"at": at, "wide": w, "high": high, "leaf": None, "casing": 0.06}

    def wall(self, k, a, z, doors=(), **more): self.p.faces = {}; return self.p.b.partition(self.p.name("wall").replace(self.p.prefix, "in."), a, z, self.p.L[k], self.p.tops[k], k, [self.door(d) if isinstance(d, (int, float)) else d for d in doors], **{"looks": self.looks, **more})

    def glass(self, k, a, z, doors=(), sill=0.0, top=2.6, pitch=2.7, frame=DARK, pane=None):
        """A partition of panes that can be shot out; `doors` are the numbers of the bays with an open doorway. `pane` (material, side) makes a mirror of one face."""
        name = self.p.name("glass").replace(self.p.prefix, "in."); g = Facade(self.p.kit, name, a, z); self.p.faces = {}; n = max(1, round(g.length / pitch)); L, hi = self.p.L[k], self.p.tops[k]; wall = self.looks.wall
        for j in range(n):
            s0, s1 = g.length * j / n, g.length * (j + 1) / n; c = (s0 + s1) / 2; d = j in doors; w = 0.75 if d else (s1 - s0) / 2 - 0.05; z0, z1 = L + (0 if d else sill), L + (2.3 if d else top)
            q = g.panel(f"{name}.{j}", s0, s1, L, hi, "drywall", 0.16, k, kind="partition", out=0.08, opening=(c - w, z0, c + w, z1)); m = g.mesh(q, True); ar = Arch(c, w, z1, "flat"); [m.pierced(s0, s1, L, hi, 0.08 * o, wall, ar, z0, o) for o in (1, -1)]; m.reveal(ar, z0, -0.08, 0.08, frame)
            if d: continue
            q = g.panel(f"{name}.{j}w", c - w, c + w, z0, z1, "glass", 0.06, k, kind="window", out=0.03); m = g.mesh(q, True)
            for u0, u1, v0, v1 in ((c - w, c - w + 0.05, z0, z1), (c + w - 0.05, c + w, z0, z1), (c - w + 0.05, c + w - 0.05, z1 - 0.05, z1), (c - w + 0.05, c + w - 0.05, z0, z0 + 0.05)): m.box((u0, -0.03, v0), (u1, 0.03, v1), frame, "z- z+")
            for o in (1, -1):
                if pane and pane[1] == o: m.upright([(c - w + 0.05, z0 + 0.05), (c + w - 0.05, z0 + 0.05), (c + w - 0.05, z1 - 0.05), (c - w + 0.05, z1 - 0.05)], 0.004 * o, pane[0], o)
                elif not pane: m.upright([(c - w + 0.05, z0 + 1.05), (c + w - 0.05, z0 + 1.05), (c + w - 0.05, z0 + 1.13), (c - w + 0.05, z0 + 1.13)], 0.002 * o, "paint#c3d0cc@0.05", o)  # one sees that there is a pane


def lighten(pieces, flat_doors=()):
    """Takes away what nobody can see: the backs of rails and skirtings that lie flat against their own partition, their undersides
    below the hip, the tops of skirtings, and bare plaster behind paint. On the storeys in `flat_doors` the frames of doors become flat bands, which only somebody with his nose at the wall can tell."""
    for q in pieces.kit.panels:
        if q.kind != "partition" or q.name.startswith(pieces.prefix): continue
        t = q.props["size"][2] / 2; foot = q.center[2] - q.props["size"][1] / 2; c, s = math.cos(q.yaw), math.sin(q.yaw); plaster = pieces.b.looks.wall
        for (origin, inside, _), m in q.meshes.items():
            if not inside or origin == (0, 0, 0): continue
            for mat, (pos, nor, idx) in m.parts.items():
                keep = []
                for i in range(0, len(idx), 3):
                    a = idx[i:i + 3]; y = [pos[j][1] for j in a]; flat = max(y) - min(y) < 1e-6 and abs(abs(y[0]) - t) < 1e-6; n = nor[a[0]]
                    if max(pos[j][2] for j in a) - foot < 1.2 and n[2] < -0.9: continue
                    if flat and n[1] * y[0] < 0: continue
                    if mat == pieces.b.looks.trim and q.props["storey"] in flat_doors and t + 0.02 < max(abs(v) for v in y):
                        if abs(n[1]) < 0.9: continue
                        for j in a: pos[j] = (pos[j][0], math.copysign(t + 0.008, y[0]), pos[j][2])
                    if mat == pieces.b.looks.base and max(pos[j][2] for j in a) - foot < 0.19 and abs(y[0]) < t + 0.05:  # a skirting is a stripe on the wall, not a box
                        if n[2] > 0.9: continue
                        for j in a: pos[j] = (pos[j][0], math.copysign(t + 0.006, y[0]), pos[j][2])
                    if flat and mat == plaster and q.name in pieces.painted and min(pos[j][2] for j in a) - foot > (1.1 if pieces.low > 1 else -0.1):
                        out = (round(-s * n[1]), round(c * n[1])); side = next(k for k, v in FACE.items() if v == out); us = [origin[0] + pos[j][0] * c if out[0] == 0 else origin[1] + pos[j][0] * s for j in a]; top = max(pos[j][2] for j in a)
                        runs = sorted((u, v) for w, u, v, z in pieces.painted[q.name] if w == side and z > top - 0.02); u = min(us)
                        for r0, r1 in runs: u = max(u, r1) if r0 < u + 0.02 else u
                        if u > max(us) - 0.02: continue
                    keep += a
                idx[:] = keep


def plaster(pieces, k, a, b, side, tone=None, bare="paint#d8d2c4@0.15"):
    """Where two blocks of the shell meet, their inner faces stop short of each other and the sky shows. This is the missing plaster between a and b,
    hung on the nearest wall panel, so that it goes when the wall goes. `tone` is the colour of the room above the dado."""
    f = FACE[side]; mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); z0, z1 = pieces.L[k], pieces.tops[k]; far = lambda q: math.hypot(max(0.0, abs((mid[0] - q.center[0]) * math.cos(q.yaw) + (mid[1] - q.center[1]) * math.sin(q.yaw)) - q.props["size"][0] / 2), max(0.0, abs((mid[1] - q.center[1]) * math.cos(q.yaw) - (mid[0] - q.center[0]) * math.sin(q.yaw)) - q.props["size"][2] / 2))
    q = min((q for q in pieces.kit.panels if q.kind == "wall" and abs(q.center[2] - (z0 + z1) / 2) < 1.6), key=far); m = q.mesh((0, 0, 0), True); c, s = math.cos(q.yaw), math.sin(q.yaw); put = lambda p, z: (p[0] * c + p[1] * s, p[1] * c - p[0] * s, z)
    for lo, hi, mat in ((z0, z0 + 1.145, bare), (z0 + 1.145, z1, tone or bare)): m.face([put(a, lo), put(b, lo), put(b, hi), put(a, hi)], mat, (f[0] * c + f[1] * s, f[1] * c - f[0] * s, 0))
