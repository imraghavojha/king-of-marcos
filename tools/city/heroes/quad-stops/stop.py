"""The bus stops of the campus: stone, timber and orange tile, each with an animal in tiles on its back wall. Used by quad-stops and quad-stop-woods.

`Spot` is a place with its own axes: u along the stop, v away from the road, z up from its floor. Every solid is turned with it.
"""
import math

import plant as pl
import signs
from halls import tiled
from heraldry import sack
from modern import PANE
from plant import BLACK, BRASS, GREY, IRON, PAPER, RED, STEEL, WHITE, WOOD, YELLOW
from shell import rnd

PI = math.pi
STONE, CAP, PAVE, KERB = "ashlar#c7b69b@0.35", "stucco#d8cdb4@0.35", "brickRed#a2674f@0.45", "concrete#8f8878@0.5"
TILE, RIDGE, OAK, BEAM, SIGN = "clayTile#bf6f46@0.35", "clayTile#a4573a@0.45", "planks#a5793f@0.3", "planks#6d4b30@0.35", "paint#5a1a20@0.15"


class Spot:
    def __init__(self, hall, site, tag, cx, cy, turn, z):
        self.kit, self.street, self.site, self.tag, self.c, self.turn, self.z, self.cs = hall.kit, hall.street, site, tag, (cx, cy), turn, z, (math.cos(turn), math.sin(turn))

    def T(self, u, v): c, s = self.cs; return self.c[0] + u * c - v * s, self.c[1] + u * s + v * c

    def P(self, u, v, z=0.0): return (*self.T(u, v), self.z + z)

    def g(self, u, v): return self.site.natural(*self.T(u, v)) - self.z

    def way(self, f): c, s = self.cs; return f[0] * c - f[1] * s, f[0] * s + f[1] * c

    def on(self, panel, inside=False): return panel.mesh(self.P(0, 0), inside)

    def named(self, name): return next(p for p in self.kit.panels if p.name == f"{self.tag}.{name}")

    def floor(self, name):
        """Stands in for `Inside` where furniture asks for the mesh of the floor below it."""
        m = self.on(self.named(name), True); return type("Floor", (), {"on": staticmethod(lambda *at: m)})

    def solid(self, name, u0, v0, u1, v1, z0, z1, draw=None, kind="parapet", build="concrete", inside=False, **more):
        """A box between two corners. `draw` is a material or a function of the mesh, whose axes are (u, v, z). Returns the mesh."""
        size = (u1 - u0, v1 - v0, z1 - z0) if kind in ("floor", "roof") else (u1 - u0, z1 - z0, v1 - v0)
        p = self.kit.panel(f"{self.tag}.{name}", kind, build, self.P((u0 + u1) / 2, (v0 + v1) / 2, (z0 + z1) / 2), self.turn, 0.0, size, 0, **more); m = self.on(p, inside)
        if callable(draw): draw(m)
        elif draw: m.box((u0, v0, z0), (u1, v1, z1), draw)
        return m

    def put(self, name, u, v, w, d, z, h, face, fill, **more): return pl.put(self.kit, f"{self.tag}.{name}", *self.T(u, v), w, d, self.z + z, h, 0, self.way(face), fill, **{"outside": True, **more})

    def pad(self, u0, v0, u1, v1, z=0.0, deep=0.6, over=PAVE, side=KERB, cut=4.0):
        x, y = self.T((u0 + u1) / 2, (v0 + v1) / 2); w, d = (u1 - u0) / 2, (v1 - v0) / 2; return self.street.pad(x - w, y - d, x + w, y + d, self.z + z, deep, over, side, self.turn, cut=cut)

    def ring(self, u0, v0, u1, v1): return [self.T(u0, v0), self.T(u1, v0), self.T(u1, v1), self.T(u0, v1)]

    def dig(self, u0, v0, u1, v1, z=0.0): return self.site.slices(self.ring(u0, v0, u1, v1), self.z + z)

    def light(self, u, v, z, candela, radius, circuit="walk", color="#ffdcae"): self.kit.light(self.P(u, v, z), color, candela, radius, circuit)

    def place(self, group, name, u, v, z=0.0, note=""): self.kit.place(group, name, self.P(u, v, z), note)

    def hip(self, name, u0, v0, u1, v1, eave, ridge, inset, carriers, over=TILE):
        """Four sheets of tile round a ridge along u. `carriers` hold the front (low v), the back, the low end and the high end."""
        vm = (v0 + v1) / 2; a, b = (u0 + inset, vm, ridge), (u1 - inset, vm, ridge); q = [(u0, v0, eave), (u1, v0, eave), (u1, v1, eave), (u0, v1, eave)]; made = []
        for key, pts, by in zip("fble", ([q[0], q[1], b, a], [q[2], q[3], a, b], [q[3], q[0], a], [q[1], q[2], b]), carriers):
            made.append(tiled(self.kit, f"{self.tag}.{name}.{key}", [self.P(*p) for p in pts], 0, over=over, step=(5.2, 6)))
            for p in made[-1]: p.props["supports"] = by
        def caps(m):
            for e, t in ((q[0], a), (q[1], b), (q[2], b), (q[3], a)): m.tube((*e[:2], e[2] + 0.03), (*t[:2], t[2] + 0.04), 0.075, RIDGE, 8)
            m.tube((a[0] - 0.06, vm, ridge + 0.04), (b[0] + 0.06, vm, ridge + 0.04), 0.095, RIDGE, 10)
            for e, t in zip(q, q[1:] + q[:1]): m.beam((*e[:2], eave - 0.1), (*t[:2], eave - 0.1), 0.05, 0.2, BEAM)
        self.solid(f"{name}.ridge", a[0], vm - 0.1, b[0], vm + 0.1, ridge - 0.12, ridge + 0.12, caps, "rail", "woodPost", supports=made[0][0].name)
        return made


# ---- The animals. A picture is a function from metres on the wall to a colour, laid in tiles.
def ell(u, v, cx, cy, rx, ry, turn=0.0):
    c, s = math.cos(turn), math.sin(turn); x, y = u - cx, v - cy; return ((x * c + y * s) / rx) ** 2 + ((y * c - x * s) / ry) ** 2


def armadillo(u, v):
    g = 0.2 + 0.03 * math.sin(u * 3); tone = "#e8a552" if v > 0.95 else "#efbf6c" if v > 0.6 else "#f2d596"
    if ell(u, v, -1.12, 0.92, 0.26, 0.26) < 1: tone = "#c9482f"
    if v < 0.42 + 0.12 * math.sin(u * 2.1 + 1): tone = "#8f9a55"
    if v < g: tone = "#6f5a35"
    if any(abs(u - k) < 0.075 and 0.12 < v < 0.42 for k in (-0.36, -0.2, 0.26, 0.42)): tone = "#4d4038"
    if -1.1 < u < -0.4 and abs(v - (0.24 + (u + 1.1) * 0.24)) < 0.02 + (u + 1.1) * 0.1: tone = "#8f7a60" if int((u + 9) / 0.11) % 2 else "#c2ab88"
    if ell(u, v, 0.74, 0.68, 0.06, 0.19, 0.25) < 1 or ell(u, v, 0.9, 0.66, 0.055, 0.17, -0.2) < 1: tone = "#d9917a"
    if ell(u, v, 0.92, 0.42, 0.34, 0.14, -0.38) < 1: tone = "#c2ab88"
    if ell(u, v, 0.02, 0.36, 0.66, 0.6) < 1 and v > 0.3: tone = ("#7d6850", "#d2bc96")[int((u + 9 + 0.12 * (v - 0.4) ** 2) / 0.095) % 2] if abs(u) < 0.42 else "#a89272"
    return "#1f1a18" if ell(u, v, 0.88, 0.48, 0.04, 0.04) < 1 else tone


def turtle(u, v):
    wave = v + 0.05 * math.sin(u * 5) ; tone = ("#1f5f73", "#2a7c8c", "#3796a0", "#56b3b4", "#8fd0c6")[min(4, max(0, int(wave * 3.6)))]
    if v < 0.16 + 0.06 * math.sin(u * 4.3 + 1): tone = "#a99a72"
    if any(abs(u - k - 0.07 * math.sin(v * 7 + k)) < 0.035 and v < h for k, h in ((-1.4, 0.7), (-1.22, 0.5), (1.38, 0.8), (1.2, 0.45))): tone = "#3f7d4a"
    if any(ell(u, v, *p) < 1 for p in ((0.5, 0.36, 0.36, 0.11, -0.75), (-0.5, 0.38, 0.28, 0.1, 0.7), (0.52, 1.02, 0.3, 0.1, 0.6), (-0.52, 0.98, 0.22, 0.09, -0.6), (0.82, 0.76, 0.22, 0.15, 0.15), (-0.75, 0.68, 0.14, 0.05, 0.0))): tone = "#7fa24d"
    e = ell(u, v, 0, 0.7, 0.66, 0.44)
    if e < 1:
        tone = "#5a4428"
        if e < 0.74: k = int((u + 5) / 0.27); w = int((v + 5 + 0.13 * (k % 2)) / 0.27); tone = "#c08a3c" if ((u + 5) / 0.27 % 1) > 0.24 and ((v + 5 + 0.13 * (k % 2)) / 0.27 % 1) > 0.24 else tone; tone = "#d9a94e" if tone == "#c08a3c" and w % 2 else tone
    return "#1d1a16" if ell(u, v, 0.92, 0.81, 0.035, 0.035) < 1 else "#d8c84a" if ell(u, v, 0.92, 0.81, 0.07, 0.07) < 1 else tone


def bat(u, v):
    tone = ("#27365c", "#22305a", "#1c2850", "#171f45")[min(3, int(v * 2.9))]
    if (int((u + 5) / 0.055) * 7 + int(v / 0.055) * 13) % 61 == 0: tone = "#e6dfae"
    if ell(u, v, 0.85, 0.86, 0.38, 0.38) < 1: tone = "#f0dfa0"
    if v < 0.24 + 0.1 * math.sin(u * 2.4) + 0.05 * math.sin(u * 7): tone = "#1f3a35"
    for cx, cy, s in ((-0.25, 0.62, 0.78), (0.85, 0.84, 0.3), (-1.25, 1.1, 0.26), (1.2, 0.5, 0.28), (-1.25, 0.45, 0.24)):
        d = abs(u - cx) / s; y = (v - cy) / s
        if d < 1 and 0.62 * math.sin(PI * d ** 0.8) - 0.12 > y > 0.62 * math.sin(PI * d ** 0.8) * 0.45 - 0.36 * (1 - d) - 0.12 * abs(math.sin(d * PI * 3)) + 0.02: tone = "#5a3a30" if s > 0.5 and int(d * 9) % 3 == 2 else "#3a2622"
        if ell(u, v, cx, cy - 0.02 * s, 0.13 * s, 0.3 * s) < 1 or (d < 0.14 and 0.2 < y < 0.46 and d > 0.05): tone = "#7a5038"
        if s > 0.5 and 0.05 < d < 0.12 and 0.08 < y < 0.2: tone = "#f0c84a"
    return tone


def owl(u, v):
    tone = ("#9fc3c4", "#b5d0c4", "#d3dcb8", "#e6d9a0")[min(3, int((1.36 - v) * 2.6))]
    k = (int((u + 5) / 0.3), int((v + 5) / 0.24))
    if abs(u) > 0.62 + 0.2 * math.sin(v * 4) and ell((u + 5) % 0.3 - 0.15, (v + 5) % 0.24 - 0.12, 0, 0, 0.13, 0.085, k[0] * 1.3 + k[1]) < 1: tone = ("#c65b2c", "#d98a34", "#a8402a", "#8c8a3e")[(k[0] * 3 + k[1] * 5) % 4]
    if abs(v - 0.2 - 0.05 * math.sin(u * 2)) < 0.06: tone = "#5d4430"
    if ell(u, v, 0, 0.64, 0.4, 0.5) < 1: tone = "#8a6238" if (int((u + 5) / 0.11) + int((v + 5) / 0.11)) % 2 else "#a67c48"
    if ell(u, v, 0, 0.5, 0.24, 0.32) < 1: tone = "#e3cfa0" if int((v + 5) / 0.11 + abs(u) * 4) % 2 else "#b98e58"
    if 0.16 < abs(u) < 0.36 and 1.0 < v < 0.94 + abs(u): tone = "#6d4a2c"
    for s in (-1, 1):
        e = ell(u, v, s * 0.19, 0.93, 0.18, 0.18)
        if e < 1: tone = "#e9dcb4" if e > 0.55 else "#e8a52c" if e > 0.17 else "#1c1814"
    return "#d08a2a" if abs(u) < 0.06 and 0.72 < v < 0.86 - abs(u) else tone


def mosaic(m, at, n, w, h, picture, step=0.05, seed=1):
    nu, nv = round(w / step), round(h / step); du, dv = w / nu, h / nv; r = rnd(seed); signs.rect(m, at, n, -w / 2 - 0.05, -0.05, w / 2 + 0.05, h + 0.05, 0.002, "stucco#7d766a@0.3")
    for j in range(nv):
        for i in range(nu):
            if next(r) < 0.004: continue  # one has fallen
            u, v = -w / 2 + (i + 0.5) * du, (j + 0.5) * dv; c = picture(u, v); k = (0.93, 1.0, 1.07)[int(next(r) * 3)]; c = "#" + "".join(f"{min(255, int(int(c[q:q + 2], 16) * k / 8) * 8):02x}" for q in (1, 3, 5))
            m.face([at(u - du / 2 + 0.002, v - dv / 2 + 0.002, 0.006), at(u + du / 2 - 0.002, v - dv / 2 + 0.002, 0.006), at(u + du / 2 - 0.002, v + dv / 2 - 0.002, 0.006), at(u - du / 2 + 0.002, v + dv / 2 - 0.002, 0.006)], f"granite{c}@0.05", n)


# ---- Things that stand at a stop. All look along -y of their own mesh.
def slats(m, w, d, hh):
    """A bench of thick boards on two blocks of stone, with a board to lean on."""
    q = -hh / 2; s = q + 0.44; [m.box((u - 0.12, -d / 2 + 0.06, q), (u + 0.12, d / 2 - 0.04, s - 0.05), STONE, "z-") for u in (-w / 2 + 0.3, w / 2 - 0.3)]
    [m.box((-w / 2, -d / 2 + i * 0.115, s - 0.05), (w / 2, -d / 2 + i * 0.115 + 0.095, s), OAK) for i in range(4)]
    for z in (0.18, 0.32): m.beam((-w / 2, d / 2 - 0.03, s + z), (w / 2, d / 2 - 0.03, s + z), 0.035, 0.1, OAK)
    [m.box((u - 0.03, d / 2 - 0.05, s - 0.1), (u + 0.03, d / 2 - 0.015, s + 0.37), IRON) for u in (-w / 2 + 0.3, w / 2 - 0.3)]


def bicycle(m, x, z, tone, lean=0.12, s=1.0):
    """Side on, front wheel at +x."""
    P = lambda a, h: (x + a * s, h * lean, z + h * s); [(pl.hoop(m, P(a, 0.34), (0, 1, -lean), 0.33 * s, 0.035, BLACK, 16), [m.tube(P(a, 0.34), P(a + 0.31 * math.cos(k * PI / 4), 0.34 + 0.31 * math.sin(k * PI / 4)), 0.003, STEEL, 3, caps=False) for k in range(8)]) for a in (-0.52, 0.52)]
    for a, b in (((-0.52, 0.34), (-0.05, 0.3)), ((-0.05, 0.3), (-0.2, 0.86)), ((-0.52, 0.34), (-0.17, 0.78)), ((-0.17, 0.78), (0.36, 0.8)), ((-0.05, 0.3), (0.38, 0.72)), ((0.52, 0.34), (0.34, 0.95))): m.tube(P(*a), P(*b), 0.017, tone, 6)
    c = P(0.34, 0.97); m.tube((c[0], c[1] - 0.24, c[2]), (c[0], c[1] + 0.24, c[2]), 0.013, BLACK, 6); c = P(-0.2, 0.89); m.box((c[0] - 0.13, c[1] - 0.06, c[2] - 0.03), (c[0] + 0.1, c[1] + 0.06, c[2] + 0.03), BLACK); pl.hoop(m, P(-0.05, 0.3), (0, 1, -lean), 0.09, 0.012, STEEL, 10)


def hoops(n, bikes=()):
    def draw(m, w, d, hh):
        q = -hh / 2
        for i in range(n): u = -w / 2 + (i + 0.5) * w / n; pts = [(u, -d / 2 + 0.05, q - 0.1), (u, -d / 2 + 0.05, q + 0.6), (u, -0.1, q + 0.8), (u, 0.1, q + 0.8), (u, d / 2 - 0.05, q + 0.6), (u, d / 2 - 0.05, q - 0.1)]; pl.pipe(m, pts, 0.024, "paint#3b4a44@0.35", 7)
        for u, tone, lean in bikes: bicycle(m, u, q, tone, lean)
    return draw


def pole(name, line):
    """The flag of a stop at the kerb, to be read from both sides."""
    def draw(m, w, d, hh):
        q = -hh / 2; m.tube((0, 0, q - 0.2), (0, 0, hh / 2), 0.032, "paint#3b4a44@0.35", 8)
        for o in (-1, 1):
            at, n, r = signs.frame(m, 0.27, o * 0.004, hh / 2 - 0.72, (0, o), 0.46, 0.66, "paint#3b4a44@0.35", SIGN, 0.02, 0.02); signs.rect(m, at, n, -0.19, 0.36, 0.19, 0.6, 0.003, "paint#c9a24a@0.1"); m.box((0.13, o * 0.0265, hh / 2 - 0.3), (0.41, o * 0.029, hh / 2 - 0.17), SIGN)
            for u in (-0.09, 0.09): p = at(u, 0.41, 0.004); m.box((p[0] - 0.03, min(p[1], p[1] + o * 0.003), p[2] - 0.025), (p[0] + 0.03, max(p[1], p[1] + o * 0.003), p[2] + 0.03), SIGN)
            m.text("BUS", at(0, 0.22, 0.003), 0.11, PAPER, 0.002, right=r, fit=0.38); m.text(name, at(0, 0.13, 0.003), 0.05, YELLOW, 0.002, right=r, fit=0.38); m.text(line, at(0, 0.06, 0.003), 0.04, PAPER, 0.002, right=r, fit=0.38)
    return draw


def newsbox(tone):
    def draw(m, w, d, hh):
        q = -hh / 2; [m.tube((a, b, q), (a, b, q + 0.4), 0.016, BLACK, 5) for a in (-w / 2 + 0.05, w / 2 - 0.05) for b in (-d / 2 + 0.05, d / 2 - 0.05)]; m.box((-w / 2, -d / 2, q + 0.38), (w / 2, d / 2, hh / 2), tone); m.box((-w / 2 + 0.05, -d / 2 - 0.008, q + 0.55), (w / 2 - 0.05, -d / 2, hh / 2 - 0.1), PAPER, "y+")
        m.text("STAR", (0, -d / 2 - 0.008, hh / 2 - 0.19), 0.065, BLACK, 0.002, fit=w - 0.14); m.text("ARMY AT THE RIVER", (0, -d / 2 - 0.008, hh / 2 - 0.26), 0.035, BLACK, 0.002, fit=w - 0.14); [m.box((-w / 2 + 0.08, -d / 2 - 0.011, hh / 2 - 0.31 - i * 0.03), (w / 2 - 0.08 - 0.05 * (i % 3), -d / 2 - 0.008, hh / 2 - 0.298 - i * 0.03), GREY) for i in range(5)]; m.box((-0.07, -d / 2 - 0.03, q + 0.48), (0.07, -d / 2, q + 0.51), STEEL)
    return draw


def rucksack(m, w, d, hh): m.lathe([(0.0, -hh / 2), (w * 0.46, -hh / 2), (w * 0.5, -hh * 0.1), (w * 0.42, hh * 0.35), (w * 0.15, hh / 2), (0, hh / 2)], (0, 0, 0), "canvas#3f5a6b@0.4", 9); m.box((-w * 0.32, -w * 0.6, -hh * 0.42), (w * 0.32, -w * 0.3, 0.0), "canvas#33485a@0.4"); m.box((-0.05, -w * 0.62, -hh * 0.12), (0.05, -w * 0.58, -hh * 0.08), YELLOW); pl.hoop(m, (0, 0, hh / 2), (0, 1, 0), 0.05, 0.015, BLACK, 8)


def sacks(m, w, d, hh, seed=3):
    """Grain in sacks, two layers across each other."""
    ring = [(-0.5, 0.0), (-0.44, 0.38), (-0.3, 0.5), (0.3, 0.5), (0.44, 0.38), (0.5, 0.0), (0.44, -0.38), (0.3, -0.5), (-0.3, -0.5), (-0.44, -0.38)]; q = -hh / 2; t = hh / 3; n = max(1, round(w / 0.7))
    for k in range(3):
        for i in range(n - (k == 2 and n > 1)): u = -w / 2 + (i + (0.5 if k == 2 and n > 1 else 0)) * w / n; sack(m, u + 0.02, u + w / n - 0.02, d * (0.95 - 0.1 * k), q + t * (k + 0.5), t, ring, ("canvas#b39d6c@0.4", "canvas#a08a5c@0.45", "canvas#c2ad7c@0.4")[(i + k + seed) % 3])


def basket(m, x, y, z, fill, r=0.24):
    m.lathe([(0, 0), (r * 0.78, 0), (r, 0.22), (r * 0.94, 0.22), (r * 0.9, 0.16), (0, 0.17)], (x, y, z), "planks#9a7a45@0.4", 12); q = rnd(int(x * 100) % 97 + 3); [pl.ball(m, (x + r * 0.62 * math.cos(i * 2.4) * math.sqrt(i / 12), y + r * 0.62 * math.sin(i * 2.4) * math.sqrt(i / 12), z + 0.2 + 0.03 * next(q)), 0.05, fill, 7, 4) for i in range(12)]


def jars(m, w, d, hh):
    """Tall jars leaning in a frame of poles."""
    q = -hh / 2; [m.tube((-w / 2, y, q + 0.5), (w / 2, y, q + 0.5), 0.03, WOOD, 6) for y in (-d / 2 + 0.04, d / 2 - 0.04)]; [m.tube((u, y, q), (u, y, q + 0.6), 0.035, WOOD, 6) for u in (-w / 2 + 0.05, w / 2 - 0.05) for y in (-d / 2 + 0.04, d / 2 - 0.04)]; n = round(w / 0.38)
    for i in range(n):
        u = -w / 2 + (i + 0.5) * w / n; m.lathe([(0, 0), (0.05, 0.02), (0.16, 0.4), (0.17, 0.58), (0.07, 0.76), (0.06, 0.9), (0.085, 0.95), (0, 0.95)], (u, 0, q), ("brickRed#b5714d@0.3", "brickRed#a8613f@0.35", "brickRed#c08a62@0.3")[i % 3], 12)
        for s in (-1, 1): pl.pipe(m, [(u + s * 0.06, 0, q + 0.87), (u + s * 0.14, 0, q + 0.82), (u + s * 0.15, 0, q + 0.65)], 0.014, "brickRed#a8613f@0.35", 5)


def cart(m, w, d, hh):
    """Two wheels as high as a man's belt, tipped on its shafts, half unloaded."""
    q = -hh / 2; tilt = 0.12; P = lambda u, v, z: (u, v, q + 0.72 + z - u * tilt)
    for v in (-0.62, 0.62):
        c = (0.1, v, q + 0.62); pl.hoop(m, c, (0, 1, 0), 0.58, 0.07, WOOD, 20); pl.hoop(m, c, (0, 1, 0), 0.62, 0.02, IRON, 20); m.tube((0.1, v - 0.08, q + 0.62), (0.1, v + 0.08, q + 0.62), 0.09, WOOD, 10); [m.tube(c, (0.1 + 0.56 * math.cos(k * PI / 5), v, q + 0.62 + 0.56 * math.sin(k * PI / 5)), 0.02, WOOD, 5, caps=False) for k in range(10)]
    m.tube((0.1, -0.62, q + 0.62), (0.1, 0.62, q + 0.62), 0.035, IRON, 8); [m.beam(P(-0.8 + i * 0.235, -0.5, 0), P(-0.8 + i * 0.235, 0.5, 0), 0.22, 0.03, OAK) for i in range(8)]
    for v in (-0.5, 0.5): m.beam(P(-0.92, v, 0.18), P(0.86, v, 0.18), 0.03, 0.22, OAK); m.beam(P(0.8, v * 0.9, -0.05), (min(w / 2, 2.2), v * 0.9, q + 0.06 + 0.03), 0.07, 0.07, WOOD)
    m.beam(P(-0.9, -0.5, 0.18), P(-0.9, 0.5, 0.18), 0.03, 0.22, OAK, up=(0, 0, 1)); basket(m, -0.45, -0.18, q + 0.8, "paint#d58a2c@0.1"); basket(m, 0.1, 0.2, q + 0.74, "paint#8a3b2c@0.1"); basket(m, -0.5, 0.28, q + 0.8, "paint#7d9a4a@0.1", 0.2)


# ---- One small shelter: eight metres of wall in the hill, two roofs' worth of tile, open to the road and at both ends.
def ground(o): return o.dig(-4.6, -1.5, 4.6, 1.5, -0.02) + o.dig(-4.6, 1.3, 4.6, 2.0, 2.05)


def around(o, front):
    """A gentle way off both ends, and no hill above the paving in front, which is `front` metres deep."""
    made = []
    for g in (-1, 1):
        for i in range(8): a, b = sorted((g * (4.6 + i * 0.5), g * (5.1 + i * 0.5))); made += o.dig(a, -1.5, b, 0.4, 0.04 + 0.11 * i)
    for i in range(12):
        u = -4.6 + i * 9.2 / 12; edge = min(0.3, o.g(u + 0.38, -1.5 - front))
        for k in range(3): made += o.dig(u, -1.5 - front * (k + 1) / 3, u + 9.2 / 12, -1.5 - front * k / 3, edge * (k + 0.5) / 3 - 0.02)
    return made


def shelter(h, o, animal, stop, line, notes, extra=None, seed=1, ends=(True, True)):
    """`o` has its origin in the middle of the floor."""
    tag = o.tag; W, F, B = 4.6, -1.5, 1.5; name = animal.__name__.upper()
    o.pad(-W, F, W, B, cut=4.6); walls = []
    for i, (a, b) in enumerate(((-4.1, -1.7), (-1.7, 1.7), (1.7, 4.1))):
        def draw(m, a=a, b=b, i=i):
            m.box((a, 1.1, -0.4), (b, 1.42, 2.52), STONE, "z-" + (" x+" if i < 2 else "") + (" x-" if i else "")); m.box((a, 1.05, -0.02), (b, 1.1, 0.3), KERB, "z- y+")
        m = o.solid(f"wall{i}", a, 1.1, b, 1.42, -0.4, 2.52, draw, "wall", "limestone"); walls.append(f"{tag}.wall{i}")
        if i == 1: at, n, r = signs.frame(m, 0, 1.1, 0.95, (0, -1), 3.36, 1.5, CAP, "stucco#e0d8c4@0.2", 0.04, 0.05); mosaic(m, lambda u, v, k=0.0: at(u, v + 0.07, k), n, 3.2, 1.36, animal, seed=seed)
        elif i == 0:
            at, n, r = signs.frame(m, -3.45, 1.1, 0.95, (0, -1), 0.95, 1.4); signs.timetable(m, at, n, r, 0.95, 1.4, "BOBCAD SHUTTLE", stop, 5, seed)
            at, n, r = signs.frame(m, -2.3, 1.1, 1.2, (0, -1), 1.05, 0.85); wx, _, wz = h.kit.world(o.P(0, 0)); signs.campus_map(m, at, n, r, 1.05, 0.85, (wx, wz))
        else:
            at, n, r = signs.frame(m, 2.9, 1.1, 1.0, (0, -1), 1.9, 1.2, WOOD, "planks#b08d5c@0.3", 0.04); q = rnd(seed + 7)
            for k, words in enumerate(notes):
                u, v = -0.62 + (k % 3) * 0.62 + 0.06 * next(q), 0.65 - (k // 3) * 0.53 + 0.04 * next(q); signs.rect(m, at, n, u - 0.25, v, u + 0.25, v + 0.44, 0.003 + k * 0.001, (PAPER, "paint#e0c98f@0.1", "paint#c9d6d2@0.1", WHITE)[(k + seed) % 4]); [m.text(t, at(u, v + 0.33 - j * 0.085, 0.004 + k * 0.001), 0.05, ("paint#2e2a28@0.1", "paint#8a2a22@0.1")[k % 2], 0.001, right=r, fit=0.44) for j, t in enumerate(words.split("/"))]; p = at(u, v + 0.42, 0.012); m.lathe([(0, -0.012), (0.012, 0), (0, 0.012)], p, (RED, BRASS, "paint#3f6a8a@0.1")[k % 3], 6)
    posts = []
    for i, u in enumerate((-3.95, -1.35, 1.35, 3.95)):
        def draw(m, u=u): m.box((u - 0.24, -1.42, -0.4), (u + 0.24, -0.94, 0.86), STONE, "z-"); m.box((u - 0.28, -1.46, 0.86), (u + 0.28, -0.9, 0.96), CAP); m.box((u - 0.1, -1.28, 0.96), (u + 0.1, -1.08, 2.42), BEAM, "z-"); [m.beam((u, -1.18, 1.95), (u + s * 0.5, -1.18, 2.42), 0.09, 0.09, BEAM) for s in (-1, 1) if abs(u + s * 0.5) < 4.3]
        o.solid(f"post{i}", u - 0.24, -1.42, u + 0.24, -0.94, -0.4, 2.42, draw, "column", "limestone"); posts.append(f"{tag}.post{i}")
    slope = 1.13 / 1.9; under = lambda v: 3.62 - abs(v + 0.05) * slope
    def beam(m):
        m.box((-4.3, -1.28, 2.42), (4.3, -1.08, 2.62), BEAM); m.box((-2.5, -0.11, 3.4), (2.5, 0.01, 3.58), BEAM)
        for i in range(7): u = -2.4 + i * 0.8; m.beam((u, -1.75, under(-1.75) - 0.08), (u, -0.05, 3.54), 0.07, 0.12, BEAM); m.beam((u, -0.05, 3.54), (u, 1.6, under(1.6) - 0.08), 0.07, 0.12, BEAM)
        [m.beam((u, -1.18, 2.52), (u, 1.12, 2.52), 0.12, 0.16, BEAM) for u in (-3.95, -1.35, 1.35, 3.95)]
        at, n, r = signs.frame(m, 0, -1.28, 2.24, (0, -1), 2.5, 0.42, BEAM, SIGN, 0.05, 0.03); m.text(f"{name} STOP", at(0, 0.16, 0.003), 0.17, PAPER, 0.012, right=r, fit=2.2); m.text(stop + "  " + line, at(0, 0.06, 0.003), 0.06, YELLOW, 0.004, right=r, fit=2.2)
        for u in (-2.6, 2.6): m.tube((u, -0.05, 2.5), (u, -0.05, 2.9), 0.012, BLACK, 5); m.lathe([(0.25, 0.0), (0.21, 0.08), (0.07, 0.17), (0.0, 0.2)], (u, -0.05, 2.32), "paint#3f5b4c@0.3", 14); m.lathe([(0.0, 0.16), (0.07, 0.15), (0.2, 0.07), (0.245, 0.0)], (u, -0.05, 2.32), WHITE, 14); pl.ball(m, (u, -0.05, 2.38), 0.055, "paint#fff0cf@0!0.9", 8, 4)
    o.solid("beam", -4.3, -1.28, 4.3, -1.08, 2.42, 2.62, beam, "rail", "woodPost", supports=",".join(posts)); [o.light(u, -0.05, 2.2, 1500, 11) for u in (-2.6, 2.6)]
    o.hip("roof", -4.75, -1.95, 4.75, 1.85, 2.64, 3.77, 2.05, (posts[1], walls[1], walls[0], walls[2]))
    for i, u in enumerate((-3.95, 3.95)):  # glass against the north wind, a third of the depth
        if ends[i]: m = o.solid(f"screen{i}", u - 0.04, 0.25, u + 0.04, 1.08, 0.0, 2.1, lambda m, u=u: ([m.box((u - 0.04, v, 0), (u + 0.04, v + 0.06, 2.1), BEAM) for v in (0.25, 1.02)], [m.box((u - 0.04, 0.25, k), (u + 0.04, 1.08, k + 0.07), BEAM) for k in (0.35, 1.2, 2.03)], m.box((u - 0.012, 0.28, 0.4), (u + 0.012, 1.05, 2.05), PANE)), "wall", "curtainWall")
    o.put("bench0", -0.0, 0.72, 2.6, 0.46, 0, 0.85, (0, -1), slats); o.put("bench1", 2.75, 0.72, 1.7, 0.46, 0, 0.85, (0, -1), slats)
    h.street.bin(*o.T(-3.45, 0.45), o.z); o.put("pole", 4.25, -1.3, 0.1, 0.1, 0, 2.9, (0, -1), pole(stop, line), build="steelColumn", kind="column")
    if extra: extra(o)
    o.place("Outside", f"{stop.title()} stop, floor", 0, -0.6, 0, f"{name.lower()} in tiles on the back wall"); o.place("Outside", f"{stop.title()} stop, from the road", 0, -6.5, o.g(0, -6.5))


def apron(o, name, a, b, wide, over=PAVE, z=0.0):
    """Paving from an edge at floor height down to the ground, `wide` metres to the left of a to b."""
    return o.site.path(f"{o.tag}.{name}", o.T(*a), o.T(*b), wide, over, lambda x, y: o.z + z)
