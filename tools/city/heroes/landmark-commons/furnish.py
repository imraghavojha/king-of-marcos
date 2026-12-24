"""Dresses the rooms of a building that already stands: paint, panelling, floors and ceilings are drawn into the panels that are there, and
furniture is added under names of its own. No panel moves, none is renamed. Used by quad-academic, quad-nueces and quad-brazos.
"""
import math
import random
from contextlib import contextmanager

import pieces as P
from pieces import CREAM, DARK, HP, INK, INOX, INOX2, IRON, OLDWOOD, PAPER, WHITE, WOOD, WOOD2

PI, TAU = math.pi, 2 * math.pi
BRASS, LEAF, LEAF2, POT, SCREEN_ = "steel#b59a4f@0.25", "paint#4d6b3a@0.35", "paint#5f7f45@0.35", "clayTile#a5603f@0.3", "paint#23262a@0.1"
BOOKS = ("canvas#5a2b2b@0.35", "canvas#2e3a4c@0.35", "canvas#6e6040@0.35", "canvas#38493c@0.35", "canvas#a08d62@0.35", "canvas#4a3a50@0.35")


class Rooms:
    def __init__(self, hall, seed=1):
        self.hall, self.kit, self.crew = hall, hall.kit, P.Crew(hall, seed); self.b, self.r = self.crew.b, random.Random(seed)
        self.walls = [p for p in self.kit.panels if p.kind in ("wall", "partition") and not p.tilt and p.props.get("set") is None]
        self.levels = list(self.b.floors)

    @contextmanager
    def occupied(self):
        """Everything made in here belongs to the army. Stops the build if a line of it lands on a panel of the house, where it would stay in peace."""
        house = {p.name: sum(m.triangles for m in p.meshes.values()) for p in self.kit.panels}; self.crew.set = "occupied"; yield
        self.crew.set = None; bad = [p.name for p in self.kit.panels if p.name in house and sum(m.triangles for m in p.meshes.values()) != house[p.name]]
        if bad: raise SystemExit(f"the army has drawn on the house: {bad}")

    def sheet(self, name, x, y, z, face, w, h, wall, storey, field=None, frame=None):
        """A sheet, or bare paint when `field` is None, on a wall and in the set `occupied`. Returns like the kit's `hung`: mesh, at(u, v, off), right."""
        r = (-face[1], face[0], 0.0); at = lambda u, v, o=0.0: (x + r[0] * u + face[0] * o, y + r[1] * u + face[1] * o, z + v)
        m = P.Held(self.kit.panel(name, "rail", "railing", at(0, h / 2, 0.02), math.atan2(face[1], face[0]) - HP, 0, (w, h, 0.04), storey, set="occupied", supports=wall), True)
        for k, tone, e in ((0.03, frame, 0.0), (0.032 if frame else 0.02, field, 0.05 if frame else 0.0)):
            if tone: m.face([at(-w / 2 + e, e, k), at(w / 2 - e, e, k), at(w / 2 - e, h - e, k), at(-w / 2 + e, h - e, k)], tone, (*face, 0))
        return m, at, r

    # ---- Surfaces.
    def faces(self, x0, y0, x1, y1, z0, z1):
        """The pieces of wall round a room: mesh, a function (along, height, off) -> point, the way into the room, ends and hole."""
        for axis, c, lo, hi, n in ((0, x0, y0, y1, 1), (0, x1, y0, y1, -1), (1, y0, x0, x1, 1), (1, y1, x0, x1, -1)):
            along = 1 - axis
            for p in self.walls:
                d = (math.cos(p.yaw), math.sin(p.yaw)); w, h, t = p.props["size"]
                if abs(d[along]) < 0.999: continue
                face = p.center[axis] + n * t / 2; mid = p.center[along]; a, e = max(lo, mid - w / 2), min(hi, mid + w / 2); u, v = max(z0, p.center[2] - h / 2), min(z1, p.center[2] + h / 2)
                if abs(face - c) > 0.13 or e - a < 0.05 or v - u < 0.005: continue
                hole = p.props.get("opening"); g = None
                if hole:
                    q = 0.145 if p.kind == "partition" else 0.03; s = sorted((mid + hole[0] * d[along], mid + hole[2] * d[along])); g = (s[0] - q, p.center[2] + hole[1] - q, s[1] + q, p.center[2] + hole[3] + q)
                at = (lambda k, z, o, face=face: (face + n * o, k, z)) if axis == 0 else (lambda k, z, o, face=face: (k, face + n * o, z))
                yield P.Held(p, True), at, (n, 0, 0) if axis == 0 else (0, n, 0), a, e, g

    def band(self, room, za, zb, tone, proud=0.006, rim=False, gap=True):
        """A strip round the room from height za to zb, open at doors and windows. `rim` gives it a top and a foot."""
        for m, at, n, a, e, g in self.faces(*room[:4], za, zb):
            parts = [(a, e, za, zb)]
            if g and gap and g[1] < zb - 1e-3 and g[3] > za + 1e-3:
                parts = [(a, min(e, g[0]), za, zb), (max(a, g[2]), e, za, zb), (max(a, g[0]), min(e, g[2]), za, g[1]), (max(a, g[0]), min(e, g[2]), g[3], zb)]
            for u, v, s, t in parts:
                if v - u < 0.02 or t - s < 0.01: continue
                m.face([at(u, s, proud), at(v, s, proud), at(v, t, proud), at(u, t, proud)], tone, n)
                if rim: m.face([at(u, t, 0), at(v, t, 0), at(v, t, proud), at(u, t, proud)], tone, (0, 0, 1)); m.face([at(u, s, 0), at(v, s, 0), at(v, s, proud), at(u, s, proud)], tone, (0, 0, -1))

    def paint(self, room, wall=None, dado=None, high=1.0, rail=None, base="paint#3b342c@0.25", crown=None, panels=None, picture=None):
        """`room` is (x0, y0, x1, y1, floor, ceiling), measured to the faces of its walls."""
        z, t = room[4:]
        if wall: self.band(room, z + (high if dado else 0), t, wall)
        if dado: self.band(room, z + 0.16, z + high, dado, 0.024)
        if panels:  # raised fields between stiles
            for m, at, n, a, e, g in self.faces(*room[:4], z + 0.2, z + high):
                k = max(1, round((e - a) / 0.75)); w = (e - a) / k
                for i in range(k):
                    u, v = a + i * w + 0.07, a + (i + 1) * w - 0.07
                    if g and g[1] < z + high and g[2] > u and g[0] < v: continue
                    m.face([at(u, z + 0.24, 0.03), at(v, z + 0.24, 0.03), at(v, z + high - 0.12, 0.03), at(u, z + high - 0.12, 0.03)], panels, n)
        if base: self.band(room, z, z + 0.19, base, 0.056, True)
        if rail: self.band(room, z + high - 0.02, z + high + 0.05, rail, 0.05, True)
        if picture: self.band(room, t - 0.62, t - 0.58, picture, 0.03, True)
        if crown: self.band(room, t - 0.16, t - 0.02, crown, 0.06, True); self.band(room, t - 0.05, t - 0.004, crown, 0.13, True)

    def _under(self, x0, y0, x1, y1, z, above=False):
        for a, c, e, f, h, p in self.levels:
            if (abs(h - z) < 0.06) if not above else (z - 0.05 < h < z + 0.75):
                u = (max(a, x0), max(c, y0), min(e, x1), min(f, y1))
                if u[2] - u[0] > 0.03 and u[3] - u[1] > 0.03 and p.props.get("outline") is None: yield (*u, p.mesh((0, 0, 0), True))

    def floor(self, x0, y0, x1, y1, z, tone, lift=0.005):
        for a, c, e, f, m in self._under(x0, y0, x1, y1, z): m.face([(a, c, z + lift), (e, c, z + lift), (e, f, z + lift), (a, f, z + lift)], tone, (0, 0, 1))

    def checks(self, x0, y0, x1, y1, z, tones, size=0.6, lift=0.005):
        """Every second tile laid on a plain ground."""
        self.floor(x0, y0, x1, y1, z, tones[0], lift); nx, ny = max(1, round((x1 - x0) / size)), max(1, round((y1 - y0) / size)); w, d = (x1 - x0) / nx, (y1 - y0) / ny
        for a, c, e, f, m in self._under(x0, y0, x1, y1, z):
            for i in range(int((a - x0) / w), min(nx, int((e - x0) / w) + 1)):
                for j in range(int((c - y0) / d), min(ny, int((f - y0) / d) + 1)):
                    if (i + j) % 2: continue
                    u, v, s, t = max(a, x0 + i * w), max(c, y0 + j * d), min(e, x0 + (i + 1) * w), min(f, y0 + (j + 1) * d)
                    if s - u > 0.01 and t - v > 0.01: m.face([(u, v, z + lift * 1.6), (s, v, z + lift * 1.6), (s, t, z + lift * 1.6), (u, t, z + lift * 1.6)], tones[1], (0, 0, 1))

    def frame(self, x0, y0, x1, y1, z, tone, w=0.12, inset=0.35, lift=0.009):
        a, c, e, f = x0 + inset, y0 + inset, x1 - inset, y1 - inset
        for r in ((a, c, e, c + w), (a, f - w, e, f), (a, c + w, a + w, f - w), (e - w, c + w, e, f - w)): self.floor(*r, z, tone, lift)

    def rug(self, x0, y0, x1, y1, z, tone="carpet#6d2f30@0.4", edge="carpet#b59a6a@0.4", mark=None):
        self.floor(x0, y0, x1, y1, z, tone, 0.011); self.frame(x0, y0, x1, y1, z, edge, 0.08, 0.1, 0.014)
        if mark:
            n = max(1, round(max(x1 - x0, y1 - y0) / 0.9)); long = x1 - x0 > y1 - y0; mx, my = (x0 + x1) / 2, (y0 + y1) / 2; q = min(0.34, min(x1 - x0, y1 - y0) * 0.22)
            for i in range(n):
                t = (i + 0.5) / n; x, y = (x0 + 0.25 + (x1 - x0 - 0.5) * t, my) if long else (mx, y0 + 0.25 + (y1 - y0 - 0.5) * t); self.b.on(x, y, z).face([(x - q, y, z + 0.015), (x, y - q, z + 0.015), (x + q, y, z + 0.015), (x, y + q, z + 0.015)], mark, (0, 0, 1))

    def beams(self, room, along, n, tone=WOOD, w=0.2, h=0.26):
        """Beams under the ceiling, `along` 0 runs along x."""
        x0, y0, x1, y1, z, t = room
        for i in range(n):
            q = (i + 0.5) / n
            r = (x0, y0 + (y1 - y0) * q - w / 2, x1, y0 + (y1 - y0) * q + w / 2) if along == 0 else (x0 + (x1 - x0) * q - w / 2, y0, x0 + (x1 - x0) * q + w / 2, y1)
            for a, c, e, f, m in self._under(*r, t, True): m.box((a, c, t - h), (e, f, t), tone, "z+")

    def grid(self, room, tone="paint#cfccc2@0.15", step=1.2, w=0.025):
        """The bars of a hung ceiling."""
        x0, y0, x1, y1, z, t = room
        for a, c, e, f, m in self._under(x0, y0, x1, y1, t, True):
            for i in range(1, int((x1 - x0) / step) + 1):
                u = x0 + i * step
                if a + 0.02 < u < e - 0.02: m.face([(u - w / 2, c, t - 0.006), (u + w / 2, c, t - 0.006), (u + w / 2, f, t - 0.006), (u - w / 2, f, t - 0.006)], tone, (0, 0, -1))
            for i in range(1, int((y1 - y0) / step) + 1):
                v = y0 + i * step
                if c + 0.02 < v < f - 0.02: m.face([(a, v - w / 2, t - 0.007), (e, v - w / 2, t - 0.007), (e, v + w / 2, t - 0.007), (a, v + w / 2, t - 0.007)], tone, (0, 0, -1))

    # ---- Things.
    def sofa(self, x, y, z, st, turn=0.0, w=1.9, tone="canvas#5a3a34@0.4", legs=WOOD):
        m = self.crew.thing("sofa", x, y, z, w, 0.85, 0.82, st, turn); a = w / 2; m.box((-a, -0.42, 0.1), (a, 0.4, 0.42), tone, "z-"); m.box((-a, -0.42, 0.42), (a, -0.2, 0.82), tone, "z-"); [m.box((min(s * a, s * a - s * 0.16), -0.42, 0.42), (max(s * a, s * a - s * 0.16), 0.38, 0.62), tone, "z-") for s in (-1, 1)]
        k = max(1, round((w - 0.32) / 0.75)); q = (w - 0.32) / k; [m.box((-a + 0.17 + i * q, -0.19, 0.42), (-a + 0.15 + (i + 1) * q, 0.42, 0.52), tone, "z-") for i in range(k)]; [m.box((s * (a - 0.1) - 0.03, v - 0.03, 0), (s * (a - 0.1) + 0.03, v + 0.03, 0.1), legs, "z- z+") for s in (-1, 1) for v in (-0.35, 0.33)]; return m

    def plant(self, x, y, z, st, h=1.5, pot=POT, solid=True):
        """A leafy pot plant."""
        m = self.crew.thing("plant", x, y, z, 0.5, 0.5, 0.9, st, build="woodPost") if solid else self.crew.on(x, y, z); r = self.r; m.lathe([(0.17, 0), (0.23, 0.38), (0.2, 0.38), (0.2, 0.33), (0.0, 0.33)], (0, 0, 0), pot, 10); m.beam((0, 0, 0.33), (0.03, 0.02, h * 0.6), 0.035, 0.035, WOOD2, caps=False)
        for i in range(16):
            a, s = i * 2.4, h * (0.42 + 0.036 * i); q, d = 0.2 + 0.016 * (16 - i) + r.uniform(0, 0.08), (math.cos(a), math.sin(a)); lift = 0.12 + 0.012 * i; e = (-d[1] * 0.075, d[0] * 0.075)
            for o in (1, -1): m.face([(0, 0, s), (d[0] * q * 0.6 + e[0], d[1] * q * 0.6 + e[1], s + lift), (d[0] * q * 1.3, d[1] * q * 1.3, s + lift * 0.5), (d[0] * q * 0.6 - e[0], d[1] * q * 0.6 - e[1], s + lift)], (LEAF, LEAF2)[i % 2], (0, 0, o))
        return m

    def tree(self, x, y, z, st, h=2.4, gifts=True):
        """The Christmas tree: it is 24 December, and nobody took it down."""
        m = self.crew.thing("tree", x, y, z, 1.1, 1.1, 1.5, st, build="woodPost"); m.tube((0, 0, 0), (0, 0, 0.35), 0.05, WOOD, 7); m.box((-0.2, -0.2, 0), (0.2, 0.2, 0.1), OLDWOOD, "z-"); k = 5
        for i in range(k): s = 0.3 + i * (h - 0.35) / k; q = 0.68 * (1 - i / k) + 0.08; m.lathe([(q, s), (q * 0.2, s + (h - 0.35) / k * 1.35)], (0, 0, 0), ("paint#2f4b33@0.35", "paint#38583a@0.35")[i % 2], 9); m.lathe([(0.0, s + 0.05), (q, s)], (0, 0, 0), "paint#22372a@0.4", 9)
        for i in range(26): a, t = i * 2.4, i / 26; q = 0.7 * (1 - t) + 0.05; s = 0.36 + t * (h - 0.5); m.box((q * math.cos(a) - 0.025, q * math.sin(a) - 0.025, s), (q * math.cos(a) + 0.025, q * math.sin(a) + 0.025, s + 0.05), ("paint#ffd27a@0!1.0", "paint#b3271f@0.05", "paint#ffe9b8@0!1.0", "steel#c9a94e@0.05")[i % 4])
        for o in (1, -1): m.face([(0.13 * math.sin(j * PI / 5) * (1 if j % 2 == 0 else 0.42), 0.01 * o, h + 0.02 + 0.13 * math.cos(j * PI / 5) * (1 if j % 2 == 0 else 0.42)) for j in range(10)], "steel#d8b85a@0!0.3", (0, o, 0))
        if gifts: [(m.box((u - w / 2, v - w / 2, 0), (u + w / 2, v + w / 2, g), t, "z-"), m.box((u - 0.02, v - w / 2 - 0.003, 0), (u + 0.02, v + w / 2 + 0.003, g + 0.003), PAPER, "z-")) for u, v, w, g, t in ((0.42, 0.3, 0.26, 0.18, "canvas#8d2f2c@0.1"), (-0.35, 0.42, 0.2, 0.26, "canvas#2f5a45@0.1"), (0.1, 0.52, 0.18, 0.12, "canvas#c0a052@0.1"))]
        return m

    def lamp_table(self, m, x, y, z, shade="paint#2f6b4c@0.1"):
        """A reading lamp of brass with a green shade."""
        m.lathe([(0.09, 0), (0.08, 0.02), (0.015, 0.03), (0.012, 0.3), (0, 0.3)], (x, y, z), BRASS, 8); m.box((x - 0.16, y - 0.06, z + 0.3), (x + 0.16, y + 0.06, z + 0.37), shade, "z-"); m.face([(x - 0.15, y - 0.055, z + 0.302), (x + 0.15, y - 0.055, z + 0.302), (x + 0.15, y + 0.055, z + 0.302), (x - 0.15, y + 0.055, z + 0.302)], "paint#ffe9b8@0!0.9", (0, 0, -1))

    def desk(self, x, y, z, st, turn=0.0, w=1.5, tone=WOOD2, seed=0, chair=True, screen=True):
        """A desk somebody works at: drawers, screen, papers, cup. Its user sits at +y."""
        m = self.crew.thing("desk", x, y, z, w, 0.75, 0.76, st, turn); a, r = w / 2, random.Random(seed); m.box((-a, -0.37, 0.72), (a, 0.37, 0.76), tone); m.box((-a + 0.03, -0.35, 0.1), (a - 0.03, -0.32, 0.72), tone, "z- z+"); m.box((a - 0.46, -0.32, 0), (a - 0.03, 0.34, 0.72), tone, "z- z+"); m.box((-a + 0.03, -0.32, 0), (-a + 0.07, 0.34, 0.72), tone, "z- z+")
        for i in range(3): m.box((a - 0.44, 0.34, 0.06 + 0.22 * i), (a - 0.05, 0.355, 0.25 + 0.22 * i), tone, "y-"); m.box((a - 0.31, 0.355, 0.15 + 0.22 * i), (a - 0.18, 0.375, 0.17 + 0.22 * i), BRASS, "y-")
        if screen: u = -0.12; m.box((u - 0.27, -0.2, 0.86), (u + 0.27, -0.165, 1.2), SCREEN_); m.box((u - 0.03, -0.24, 0.76), (u + 0.03, -0.2, 1.0), SCREEN_, "z-"); m.box((u - 0.22, 0.05, 0.76), (u + 0.22, 0.2, 0.78), SCREEN_, "z-")
        self.papers(m, -a + 0.25, 0.0, 0.76, r, 3); self.papers(m, a - 0.3, -0.05, 0.76, r, r.randrange(2, 7)); m.lathe([(0.034, 0), (0.038, 0.09), (0.03, 0.09), (0.0, 0.02)], (a - 0.6, 0.2, 0.76), r.choice((WHITE, "paint#7b1f22@0.15", "paint#2b5f86@0.15")), 8)
        if chair: self.swivel(*self.near(x, y, turn, r.uniform(-0.1, 0.1), 0.78), z, turn + r.uniform(-0.35, 0.35))
        return m

    def near(self, x, y, turn, u, v): return x + u * math.cos(turn) - v * math.sin(turn), y + u * math.sin(turn) + v * math.cos(turn)

    def papers(self, m, x, y, z, r, n=4):
        for i in range(n): u, v = x + r.uniform(-0.03, 0.03), y + r.uniform(-0.03, 0.03); m.box((u - 0.105, v - 0.145, z + i * 0.018), (u + 0.105, v + 0.145, z + 0.016 + i * 0.018), r.choice((PAPER, PAPER, WHITE, "canvas#b8955a@0.2", "canvas#7f97a5@0.2")), "z-")

    def swivel(self, x, y, z, turn=0.0, tone="canvas#39434a@0.4"):
        """An office chair, light enough to walk through. It looks along -y of its frame, toward a desk."""
        m = self.crew.on(x, y, z, turn); [m.beam((0, 0, 0.09), (0.27 * math.cos(k * TAU / 5), 0.27 * math.sin(k * TAU / 5), 0.04), 0.04, 0.03, SCREEN_, caps=False) for k in range(5)]; m.tube((0, 0, 0.08), (0, 0, 0.42), 0.025, SCREEN_, 6, caps=False); m.box((-0.23, -0.23, 0.42), (0.23, 0.22, 0.5), tone); m.box((-0.2, 0.2, 0.58), (0.2, 0.26, 1.02), tone); m.box((-0.03, 0.22, 0.44), (0.03, 0.25, 0.6), SCREEN_, "z- z+")

    def files(self, x, y, z, st, turn=0.0, n=2, high=1.32, tone="paint#8d918c@0.3", open_=None):
        m = self.crew.thing("files", x, y, z, 0.47 * n, 0.6, high, st, turn, build="metalSheet"); a = 0.235 * n; k = round(high / 0.33); m.box((-a, -0.3, 0), (a, 0.27, high), tone, "z-")
        for i in range(n):
            for j in range(k):
                out = 0.32 if open_ == (i, j) else 0.0; u, s = -a + 0.47 * i, 0.03 + j * (high - 0.04) / k; m.box((u + 0.015, 0.27, s), (u + 0.455, 0.29 + out, s + high / k - 0.03), tone, "y-"); m.box((u + 0.16, 0.29 + out, s + 0.17), (u + 0.31, 0.31 + out, s + 0.19), INOX2, "y-"); m.box((u + 0.16, 0.29 + out, s + 0.22), (u + 0.31, 0.294 + out, s + 0.27), PAPER, "y-")
        return m

    def stacks(self, x, y, z, st, turn=0.0, w=2.0, high=2.1, kind="boxes", seed=0, deep=0.45):
        """Open steel shelves full of archive boxes, tapes or records."""
        m = self.crew.thing("stacks", x, y, z, w, deep, high, st, turn, build="metalSheet"); a, d, r = w / 2, deep / 2, random.Random(seed); G = "paint#6d7672@0.3"; k = round(high / (0.42 if kind == "boxes" else 0.36)); [m.box((s * (a - 0.02) - 0.02, v - 0.02, 0), (s * (a - 0.02) + 0.02, v + 0.02, high), G, "z-") for s in (-1, 1) for v in (-d + 0.02, d - 0.02)]
        for j in range(k):
            s = 0.08 + j * (high - 0.1) / (k - 1 if k > 1 else 1)
            if s > high - 0.02: s = high - 0.02
            m.box((-a, -d, s - 0.02), (a, d, s), G)
            if s > high - 0.25: continue
            u = -a + 0.05
            while u < a - 0.12:
                if kind == "boxes":
                    q = 0.32 if r.random() < 0.6 else 0.13
                    if u + q > a - 0.04: break
                    if r.random() < 0.9: tone = r.choice(("canvas#8f9b9a@0.25", "canvas#a5a08c@0.25", "canvas#8a7a5c@0.25")); m.box((u, -d + 0.03, s), (u + q - 0.02, d - 0.03, s + 0.29), tone, "z-"); m.face([(u + 0.03, d - 0.026, s + 0.1), (u + q - 0.05, d - 0.026, s + 0.1), (u + q - 0.05, d - 0.026, s + 0.2), (u + 0.03, d - 0.026, s + 0.2)][::-1], PAPER, (0, 1, 0))
                else: q = r.uniform(0.18, 0.4); q = min(q, a - 0.05 - u); m.box((u, -d + 0.04, s), (u + q - 0.004, d - 0.05, s + 0.3 - r.uniform(0, 0.02)), r.choice(BOOKS), "z-"); [m.face([(u + e, d - 0.048, s + 0.01), (u + e + 0.008, d - 0.048, s + 0.01), (u + e + 0.008, d - 0.048, s + 0.29), (u + e, d - 0.048, s + 0.29)][::-1], r.choice((PAPER, "paint#c9a22c@0.2", "paint#8d3b36@0.2")), (0, 1, 0)) for e in (q * 0.2, q * 0.5, q * 0.75)]
                u += q
        return m

    def vending(self, x, y, z, st, turn=0.0, tone="paint#8c2a2a@0.15", words="COLD"):
        m = self.crew.thing("vending", x, y, z, 0.95, 0.8, 1.85, st, turn, build="metalSheet"); m.box((-0.47, -0.4, 0.04), (0.47, 0.36, 1.85), tone, "z-"); m.box((-0.42, 0.36, 0.55), (0.18, 0.37, 1.55), "paint#e9f2f4@0!0.5", "y-"); m.box((-0.42, 0.36, 0.14), (0.42, 0.38, 0.42), SCREEN_, "y-"); m.box((0.24, 0.36, 0.7), (0.42, 0.38, 1.4), SCREEN_, "y-"); m.box((0.28, 0.38, 1.2), (0.38, 0.385, 1.3), "paint#8fe0a0@0!0.7", "y-")
        for j in range(5): m.box((-0.42, 0.37, 0.55 + 0.2 * j), (0.18, 0.378, 0.565 + 0.2 * j), INOX2, "y-"); [m.box((-0.39 + 0.1 * i, 0.371, 0.57 + 0.2 * j), (-0.32 + 0.1 * i, 0.376, 0.7 + 0.2 * j), ("paint#b3271f@0.05", "paint#c9a22c@0.05", "paint#2b6ca3@0.05", "paint#4f7f45@0.05")[(i // 2 + j) % 4], "y-") for i in range(6)]
        P.Turned(m, (0, 0, 0), 0.0).text(words, (0, 0.364, 1.64), 0.14, WHITE, 0.004, right=(-1, 0, 0), fit=0.8); return m

    def post(self, x, y, z): self.crew.on(x, y, z).lathe([(0.17, 0), (0.15, 0.03), (0.025, 0.05), (0.025, 0.92), (0.045, 0.95), (0.0, 1.0)], (0, 0, 0), BRASS, 9)

    def rope(self, pts, z, tone="canvas#7a1f2a@0.3", st=0):
        """Posts with a rope between them, for a queue. People step over; nothing blocks."""
        for x, y in pts: self.post(x, y, z)
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            m = self.b.on((ax + bx) / 2, (ay + by) / 2, z); q = [(ax + (bx - ax) * i / 6, ay + (by - ay) * i / 6, z + 0.88 - 0.22 * math.sin(PI * i / 6)) for i in range(7)]; [m.beam(a, c, 0.04, 0.04, tone, caps=False) for a, c in zip(q, q[1:])]

    def cased(self, x, y, z, st, turn=0.0, w=1.8, high=1.9, seed=0, wood=WOOD, items=None):
        """A lit showcase against a wall; no pane, so that nothing needs glass."""
        m = self.crew.thing("showcase", x, y, z, w, 0.45, high, st, turn); a, r = w / 2, random.Random(seed); m.box((-a, -0.22, 0), (a, 0.22, 0.7), wood, "z-"); m.box((-a, -0.22, 0.7), (a, -0.19, high), "canvas#d8cdb2@0.15"); m.box((-a, -0.22, high - 0.1), (a, 0.22, high), wood); [m.box((s * a - (0.05 if s > 0 else 0), -0.22, 0.7), (s * a + (0.05 if s < 0 else 0), 0.22, high - 0.1), wood, "z- z+") for s in (-1, 1)]; m.box((-a + 0.05, -0.19, 1.24), (a - 0.05, 0.17, 1.26), INOX2); m.face([(-a + 0.05, 0.1, high - 0.102), (a - 0.05, 0.1, high - 0.102), (a - 0.05, 0.16, high - 0.102), (-a + 0.05, 0.16, high - 0.102)], "paint#fff0cf@0!0.8", (0, 0, -1))
        for s in (0.7, 1.26):
            for i in range(int((w - 0.2) / 0.32)):
                u = -a + 0.26 + 0.32 * i; k = r.randrange(5); g = r.choice((BRASS, "steel#9aa0a2@0.2", "paint#7c3a2c@0.2", "canvas#8a7a5c@0.3"))
                if k == 0: m.lathe([(0.05, 0), (0.012, 0.05), (0.02, 0.11), (0.085, 0.17), (0.09, 0.27), (0.0, 0.2)], (u, 0, s), BRASS, 9)
                elif k == 1: m.box((u - 0.09, -0.02, s), (u + 0.09, 0.0, s + 0.24), g); m.box((u - 0.07, 0.0, s + 0.02), (u + 0.07, 0.004, s + 0.22), PAPER, "y-")
                elif k == 2: m.lathe([(0.04, 0), (0.1, 0.1), (0.07, 0.2), (0.045, 0.26), (0.06, 0.29), (0.0, 0.27)], (u, 0, s), g, 9)
                elif k == 3: [m.box((u - 0.1, -0.08, s + 0.035 * j), (u + 0.09, 0.07, s + 0.03 + 0.035 * j), BOOKS[(i + j) % 6]) for j in range(4)]
                else: m.tube((u, -0.02, s + 0.11), (u, 0.02, s + 0.11), 0.11, g, 12)
        return m

    def pair(self, x, y, z, n=3, turn=0.0, seat="canvas#4a5a60@0.35"):
        """A row of joined waiting-room chairs along x of its frame."""
        for i in range(n): self.b.chair(*self.near(x, y, turn, (i - (n - 1) / 2) * 0.62, 0), z, turn, seat=seat)

    def coats(self, x, y, z, face, n=5, seed=0):
        """Hooks with a few forgotten coats and scarves."""
        r = random.Random(seed); m = P.Turned(self.b.on(x + face[0] * 0.3, y + face[1] * 0.3, z), (x, y, z), math.atan2(-face[0], face[1])); w = n * 0.28; m.box((-w / 2, 0, 1.62), (w / 2, 0.03, 1.74), WOOD)
        for i in range(n):
            u = -w / 2 + 0.14 + 0.28 * i; m.beam((u, 0.03, 1.66), (u, 0.1, 1.7), 0.02, 0.02, BRASS)
            if r.random() < 0.6: t = r.choice(("canvas#3a4550@0.4", "canvas#6b3b34@0.4", "canvas#5b5a45@0.4", "canvas#22262b@0.4")); m.lathe([(0.17, 0.72), (0.15, 1.2), (0.13, 1.55), (0.03, 1.69)], (u, 0.13, 0), t, 7)

    def heap(self, x, y, z, w, d, h, tone, seed=0, n=14):
        """A low heap: grain, coal, paper, clothes."""
        r = random.Random(seed); m = self.b.on(x, y, z); ring = lambda q, s, j: [(x + w / 2 * q * math.cos(i * TAU / n) * r.uniform(0.85, 1.1), y + d / 2 * q * math.sin(i * TAU / n) * r.uniform(0.85, 1.1), z + s * r.uniform(0.85, 1.1)) for i in range(n)]; rows = [ring(1, 0.004, 0), ring(0.72, h * 0.55, 1), ring(0.38, h * 0.92, 2)]; [q.append(q[0]) for q in rows]; m.grid(rows, tone, (0, 0, 1)); top = (x, y, z + h)
        for a, c in zip(rows[-1], rows[-1][1:]): m.face([a, c, top], tone, (0, 0, 1))

    def rays(self, x, y, z, top, circuit, color="#ffdcaa", candela=800, radius=8, wide=0.3, shade=IRON): P.pendant(self.crew, x, y, z, top, circuit, wide=wide, candela=candela, radius=radius, color=color, shade=shade)

    def sign(self, x, y, z, face, words, h=0.16, field="paint#22262a@0.1", ink=CREAM, w=None):
        w = w or 0.62 * h * len(words) + 0.2; m, at, r = self.b.hung(x, y, z, face, w, h * 1.9, field, field, 0.03); m.text(words, at(0, h * 0.45, 0.036), h, ink, 0.003, right=r, fit=w - 0.1)
