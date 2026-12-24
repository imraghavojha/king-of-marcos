"""Pieces for Commons, Jones and Education on top of science-kit and quad-kit: meshes held by tilted panels, eaves and ridges,
iron, timber, kitchen machines, tables, stores, and the army's things. Lengths in metres, building axes unless a frame is given."""
import math
import random
import sys
from pathlib import Path

HEROES = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(HEROES / "science-kit"), str(HEROES / "quad-kit")]
import halls  # noqa: E402
import lab  # noqa: E402
from kit import Arch, Facade, Mesh, add, area2, mul  # noqa: E402,F401
from lab import Frame, Hall, Shell, even, pieces, slab4, switchback, well  # noqa: E402,F401

IRON, INOX, INOX2, DARK = "paint#1b1b1c@0.25", "steel#b9bcbd@0.12", "steel#8e9294@0.2", "paint#232527@0.2"
WOOD, WOOD2, OLDWOOD = "planks#6b4a30@0.25", "planks#8a6240@0.2", "lumber#6a5540@0.45"
EMBER, FORGED, ASH, SOOT = "paint#ff7a2a@0!1.0", "steel#3a3b3d@0.6", "charred#2a2624@0.6", "charred#1d1a18@0.7"
WHITE, CREAM, PAPER, INK = "paint#e4e3dc@0.1", "paint#e8dfca@0.1", "paint#ece6d6@0.1", "paint#33302c@0.1"
SACK, SACK2, CARD = "canvas#a5956f@0.4", "canvas#8b7c5d@0.45", "canvas#9c7b50@0.25"
HP = math.pi / 2
# Glow 1 on a pane means "office" to the window shader (see Needs from others in STATUS.md). `glass` is for windows and doors only:
# the shader draws a furnished room behind every such face, also behind a lantern or a bottle.
PANE, SHEEN = "glass#93a4ad!1", "steel#9fb2ba@0.1"
halls.GLASS = PANE
GLOW, GLOWCOLD = "paint#ffe2b0@0!0.9", "paint#eef4ff@0!0.8"


class Held(Mesh):
    """Draws in building axes on any panel, tilted ones too. Every shape of Mesh ends in `face`, so only that is turned."""

    def __init__(self, panel, inside=False, tag=""):
        self.panel, self.to = panel, panel.mesh(None, inside, tag); self.kit = panel.kit; self.zero = panel.local((0.0, 0.0, 0.0))

    def way(self, v): p = self.panel.local(v); return tuple(p[i] - self.zero[i] for i in range(3))

    def face(self, points, material, toward=None, normals=None):
        self.to.face([self.panel.local(p) for p in points], material, None if toward is None else self.way(toward), [self.way(n) for n in normals] if normals else None)

    def text(self, words, at, height, material, depth=0.01, right=(1, 0, 0), up=(0, 0, 1), **more): return self.to.text(words, self.panel.local(at), height, material, depth, self.way(right), self.way(up), **more)


class Turned(Mesh):
    """Draws in a frame of its own (foot at `at`, turned by `angle`) on a mesh that has building axes: small things on a floor."""

    def __init__(self, mesh, at, angle=0.0, size=1.0): self.to, self.kit, self.at, self.c, self.s, self.k = mesh, mesh.kit, at, math.cos(angle), math.sin(angle), size
    def way(self, v): return (v[0] * self.c - v[1] * self.s, v[0] * self.s + v[1] * self.c, v[2])
    def point(self, p): return add(self.at, mul(self.way(p), self.k))
    def face(self, points, material, toward=None, normals=None): self.to.face([self.point(p) for p in points], material, None if toward is None else self.way(toward), [self.way(n) for n in normals] if normals else None)
    def text(self, words, at, height, material, depth=0.01, right=(1, 0, 0), up=(0, 0, 1), **more): return self.to.text(words, self.point(at), height * self.k, material, depth, self.way(right), self.way(up), **more)


class Crew:
    """The kits of one building in one hand, with a seeded die."""

    def __init__(self, hall, seed=1):
        self.hall, self.kit, self.b, self.s, self.rnd = hall, hall.kit, hall.inside, hall.street, random.Random(seed); self.set = None; self.count = {}; b = self.b

        def above(x, y, z):
            """The ceiling really over the point, not the nearest stair landing somewhere else in the house."""
            high = [f for f in b.floors if f[4] > z + 1.3]
            if not high: return b.on(x, y, z)
            out = lambda f: max(f[0] - x, 0, x - f[2]) + max(f[1] - y, 0, y - f[3]); return min(high, key=lambda f: (round(out(f), 1), f[4]))[5].mesh((0, 0, 0), True)
        plain = b.on

        def on(x, y, z):
            """The floor really under the point. The kit takes the nearest in height, and a picture at 1.5 m then belongs to some stair landing elsewhere."""
            low = [f for f in b.floors if z - 3.2 < f[4] < z + 0.25]
            if not low: return plain(x, y, z)
            out = lambda f: max(f[0] - x, 0, x - f[2]) + max(f[1] - y, 0, y - f[3]); return min(low, key=lambda f: (round(out(f), 1), z - f[4]))[5].mesh((0, 0, 0), True)
        b.above = above; b.on = on; hung = b.hung

        def slanted(x, y, z, face, w, h, frame, field, deep=0.03):
            """The kit's frame is a box along the axes; on a wall that runs askew its edges are drawn one by one."""
            if min(abs(face[0]), abs(face[1])) < 1e-6: return hung(x, y, z, face, w, h, frame, field, deep)
            m = b.on(x + face[0] * 0.4, y + face[1] * 0.4, z); r = (-face[1], face[0]); at = lambda u, v, o=0.0: (x + r[0] * u + face[0] * o, y + r[1] * u + face[1] * o, z + v); a, e, d = w / 2, 0.035, deep + 0.002
            m.face([at(-a, 0, deep), at(a, 0, deep), at(a, h, deep), at(-a, h, deep)], frame, (*face, 0)); [m.face([at(s * a, 0), at(s * a, 0, deep), at(s * a, h, deep), at(s * a, h)], frame, (r[0] * s, r[1] * s, 0)) for s in (-1, 1)]; [m.face([at(-a, v), at(a, v), at(a, v, deep), at(-a, v, deep)], frame, (0, 0, s)) for v, s in ((0, -1), (h, 1))]
            m.face([at(-a + e, e, d), at(a - e, e, d), at(a - e, h - e, d), at(-a + e, h - e, d)], field, (*face, 0)); return m, at, (*r, 0)
        b.hung = slanted

    def name(self, what): self.count[what] = n = self.count.get(what, 0) + 1; return f"{what}.{n}"

    def on(self, x, y, z, turn=0.0, up=0.0): return Turned(self.b.on(x, y, z), (x, y, z + up), turn)

    def over(self, x, y, z, turn=0.0):
        """The ceiling above a point, drawn from the height z."""
        return Turned(self.b.above(x, y, z), (x, y, z), turn)

    def thing(self, what, x, y, z, w, d, h, storey, turn=0.0, kind="parapet", build="woodDoor", inside=True, set_=None, **more):
        """A solid piece of furniture that stops people and bullets. The mesh starts at its foot, +y is its front."""
        p = self.kit.panel(self.name(what), kind, build, (x, y, z + h / 2), turn, 0, (w, h, d), storey, set=set_ or self.set, **more); m = p.mesh((x, y, z), inside); m.panel = p
        return m

    def lamp(self, x, y, z, color, candela, radius, circuit, **more): self.kit.light((x, y, z), color, candela, radius, circuit, **more)


# ---- Walls and roofs.

def grille(m, c, sill, w, h, off=0.16, bars=6, belly=0.0, material=IRON):
    """A black iron window grille that stands off the wall, on a facade mesh (along, out, up)."""
    a, b = c - w / 2 - 0.1, c + w / 2 + 0.1; lo, hi = sill - 0.12, sill + h + 0.12
    for z in (lo + 0.06, (lo + hi) / 2, hi - 0.06): m.box((a, off - 0.012, z - 0.02), (b, off + 0.012, z + 0.02), material); m.box((a, 0, z - 0.015), (a + 0.03, off, z + 0.015), material, "y- y+"); m.box((b - 0.03, 0, z - 0.015), (b, off, z + 0.015), material, "y- y+")
    for i in range(bars + 1):
        s = a + (b - a) * i / bars; m.box((s - 0.011, off - 0.011, lo), (s + 0.011, off + 0.011, hi), material); m.face([(s - 0.03, off, hi), (s + 0.03, off, hi), (s, off, hi + 0.09)], material, (0, 1, 0)); m.face([(s - 0.03, off, hi), (s + 0.03, off, hi), (s, off, hi + 0.09)], material, (0, -1, 0))
    for i in range(bars):
        s = a + (b - a) * (i + 0.5) / bars; z = (lo + hi) / 2; r = (b - a) / bars * 0.42
        for k in range(6): p, q = [(s + r * math.cos(t * math.pi / 3), off, z + 0.22 + r * math.sin(t * math.pi / 3)) for t in (k, k + 1)]; m.beam(p, q, 0.014, 0.014, material, up=(0, 1, 0), caps=False)


def corbels(m, s0, s1, top, pitch, stone, wall, deep=0.1, high=0.62, n=6):
    """The row of small blind arches under the eaves: a field that stands forward, cut out in little round heads."""
    k = max(1, round((s1 - s0) / pitch)); w = (s1 - s0) / k; r = w * 0.36
    for i in range(k):
        c = s0 + w * (i + 0.5); a = Arch(c, r, top - high + 0.12, "round", n=n); lo = top - high
        m.pierced(s0 + w * i, s0 + w * (i + 1), a.spring - 0.12, top, deep, wall, a, a.spring - 0.12); m.reveal(a, a.spring - 0.12, 0, deep, stone, bottom=stone)
        for x0, x1 in ((s0 + w * i, c - r), (c + r, s0 + w * (i + 1))): m.quad((x0, 0, a.spring - 0.12), (x1, 0, a.spring - 0.12), (x1, deep, a.spring - 0.12), (x0, deep, a.spring - 0.12), stone, (0, 0, -1)); m.face([(x0, 0, lo - 0.16), (x1, 0, lo - 0.16), (x1, deep, lo), (x0, deep, lo)], stone, (0, 1, -0.6))
    m.box((s0, 0, top), (s1, deep + 0.05, top + 0.09), stone, "y- x- x+")


def eaves(rafter, gutter, over, tail=0.62, pitch=0.68):
    """For Kit.slope(each=...): rafters under the overhang and a half-round gutter along the foot of a tiled sheet."""
    def each(p, cell):
        o, x, y, n = p.frame; v1 = max(q[1] for q in cell); foot = [q for q in cell if abs(q[1] - v1) < 0.02]
        if p.name.split(".")[-2] != str(p.last) or len(foot) < 2: return
        a, b = min(q[0] for q in foot), max(q[0] for q in foot); m = p.mesh(o)
        if b - a < 0.15: return
        m.box((a, v1 - 0.03, -0.17), (b, v1 + 0.11, -0.02), gutter)
        for i in range(max(1, round((b - a) / pitch))): u = a + (b - a) * (i + 0.5) / max(1, round((b - a) / pitch)); m.box((u - 0.045, v1 - over - 0.05, -0.34), (u + 0.045, v1 - 0.06, -0.18), rafter, "z+")
        m.face([(a, v1 - over, -0.185), (b, v1 - over, -0.185), (b, v1 - 0.03, -0.185), (a, v1 - 0.03, -0.185)], "planks#5b412c@0.35", (0, 0, -1))
    return each


def sheet(kit, name, corners, storey, over="clayTile#ad5d3e@0.4", hang=0.9, rafter="planks#4b3425@0.3", gutter="paint#6b4230@0.45", step=(3.8, 3.4), back="planks#7a573a@0.25", eave=True, **more):
    """A tiled sheet with rafters at its foot. The first two corners are its lowest edge."""
    from kit import dot, newell, sub, unit
    n = unit(newell(list(corners))); n = mul(n, -1) if n[2] < 0 else n; flat = math.hypot(n[0], n[1]); d = (n[0] / flat, n[1] / flat); t = math.acos(min(1, n[2])); y = (d[0] * math.cos(t), d[1] * math.cos(t), -math.sin(t)); vs = [dot(sub(c, corners[0]), y) for c in corners]
    last = max(1, round((max(vs) - min(vs)) / step[1])) - 1; f = eaves(rafter, gutter, hang) if eave else None
    def each(p, cell): p.last = last; f and f(p, cell)
    return kit.slope(name, corners, "trussTile", storey, over, step=step, thickness=0.18, back=back, each=each, **more)


def ridge(kit, a, b, tile="clayTile#9d5237@0.45", r=0.14, owners=None):
    """A line of round ridge tiles along a ridge or a hip, each length held by the roof panel under it."""
    l = math.dist(a, b); n = max(1, round(l / 2.6)); own = owners or [p for p in kit.panels if p.kind == "roof"]
    for i in range(n):
        p, q = [tuple(a[k] + (b[k] - a[k]) * t for k in range(3)) for t in (i / n, (i + 1) / n)]; mid = tuple((p[k] + q[k]) / 2 for k in range(3))
        h = Held(min(own, key=lambda o: math.dist(o.center, mid))); k_ = max(1, round(math.dist(p, q) / 0.44))
        for j in range(k_): u, v = [tuple(p[k] + (q[k] - p[k]) * t for k in range(3)) for t in (j / k_, (j + 1) / k_)]; h.tube((u[0], u[1], u[2] + 0.12), (v[0], v[1], v[2] + 0.12), r, tile, 7, r * 0.88, caps=j in (0, k_ - 1))


def truss(m, axis, at, lo, hi, z, rise, wood, post=0.0, tie=0.26):
    """An open timber truss across a room on any mesh with building axes: tie beam, king post, braces and rafters. `axis` 0 spans x."""
    P = (lambda u, z_: (u, at, z_)) if axis == 0 else (lambda u, z_: (at, u, z_)); up = (0, 0, 1); side = (0, 1, 0) if axis == 0 else (1, 0, 0); c = (lo + hi) / 2; w = 0.2
    m.beam(P(lo, z), P(hi, z), w, tie, wood, up); m.beam(P(c, z), P(c, z + rise), w, 0.2, wood, up=side, caps=False)
    for a, s in ((lo, 1), (hi, -1)): m.beam(P(a, z + 0.05), P(c, z + rise), w, 0.24, wood, up=up, caps=False); q = a + (c - a) * 0.52; m.beam(P(c - s * 0.05, z + 0.15), P(q, z + rise * 0.52), w * 0.8, 0.16, wood, up=up, caps=False)
    for u, zz in ((c, z), (lo + (c - lo) * 0.04, z + 0.05), (hi - (hi - c) * 0.04, z + 0.05)): m.box(*[tuple(v) for v in zip(*[sorted(q) for q in zip(add(P(u - 0.16, zz - 0.16), mul(side, -w / 2 - 0.012)), add(P(u + 0.16, zz + 0.16), mul(side, w / 2 + 0.012)))])], IRON)


def lantern(m, at, out, circuit=None, crew=None, size=1.0, candela=420, radius=9):
    """A black iron wall lantern on a scroll arm. `out` is the way the wall looks; the mesh has building axes."""
    o = (*out, 0); p = add(at, mul(o, 0.34 * size)); s = size
    m.beam(at, add(at, mul(o, 0.36 * s)), 0.03, 0.03, IRON); m.beam(add(at, (0, 0, -0.26 * s)), add(p, (0, 0, -0.02)), 0.02, 0.02, IRON); m.box(tuple(at[i] - 0.05 * (1 - abs(o[i])) - 0.01 for i in range(3)), tuple(at[i] + 0.05 * (1 - abs(o[i])) + 0.02 for i in range(3)), IRON)
    m.lathe([(0.03, -0.02), (0.13 * s, -0.09 * s), (0.15 * s, -0.12 * s)], p, IRON, 6); m.lathe([(0.08 * s, -0.42 * s), (0.125 * s, -0.12 * s)], p, "paint#fff0cf@0!0.6", 6); m.lathe([(0.0, -0.46 * s), (0.09 * s, -0.42 * s)], p, IRON, 6)
    for i in range(6): a = math.pi / 3 * i; m.beam((p[0] + 0.085 * s * math.cos(a), p[1] + 0.085 * s * math.sin(a), p[2] - 0.42 * s), (p[0] + 0.13 * s * math.cos(a), p[1] + 0.13 * s * math.sin(a), p[2] - 0.12 * s), 0.012, 0.012, IRON, caps=False)
    if crew: crew.lamp(p[0] + o[0] * 0.15, p[1] + o[1] * 0.15, p[2] - 0.35, "#ffd49a", candela, radius, circuit)


def pendant(crew, x, y, z, top, circuit, wide=0.34, candela=900, radius=9, color="#ffdcaa", shade=IRON, light=True, chain=True):
    """A metal shade on a chain. z is the rim, top where it hangs from."""
    m = crew.b.above(x, y, min(z, top) - 1.6); m.lathe([(wide, 0.0), (wide * 0.92, 0.07), (wide * 0.32, 0.22), (0.05, 0.26), (0.0, 0.32)], (x, y, z), shade, 12); m.lathe([(0.0, 0.1), (wide * 0.88, 0.06)], (x, y, z), CREAM, 12); m.lathe([(0.0, -0.05), (0.07, 0.0), (0.05, 0.1)], (x, y, z), "paint#fff0cf@0!0.95", 7)
    if chain: m.beam((x, y, z + 0.3), (x, y, top), 0.018, 0.018, IRON, up=(1, 0, 0), caps=False)
    if light: crew.lamp(x, y, z - 0.3, color, candela, radius, circuit)


def tube_light(crew, x, y, z, long, along, circuit, candela=1100, radius=9, color="#eef3ff", light=True, wide=0.16):
    """A closed strip lamp under a ceiling. `along` 0 runs along x."""
    w, d = (long, wide) if along == 0 else (wide, long); m = crew.b.above(x, y, z - 1.2); m.box((x - w / 2, y - d / 2, z - 0.09), (x + w / 2, y + d / 2, z), INOX2, "z- z+"); m.face([(x - w / 2, y - d / 2, z - 0.09), (x + w / 2, y - d / 2, z - 0.09), (x + w / 2, y + d / 2, z - 0.09), (x - w / 2, y + d / 2, z - 0.09)], GLOWCOLD, (0, 0, -1))
    if light: crew.lamp(x, y, z - 0.45, color, candela, radius, circuit)


# ---- Kitchens. Each machine is drawn from its foot, front to +y, unless it says otherwise.

def steel_table(crew, x, y, z, w, d, storey, turn=0.0, h=0.9, shelf=True, splash=False, load=None, set_=None):
    m = crew.thing("steeltable", x, y, z, w, d, h, storey, turn, build="metalSheet", set_=set_); a, b = w / 2, d / 2
    m.box((-a, -b, h - 0.05), (a, b, h), INOX)
    if splash: m.box((-a, -b, h), (a, -b + 0.03, h + 0.18), INOX)
    if shelf: m.box((-a + 0.05, -b + 0.05, 0.24), (a - 0.05, b - 0.05, 0.27), INOX2)
    for s in (-1, 1):
        for t in (-1, 1): m.box((s * (a - 0.05) - 0.022, t * (b - 0.05) - 0.022, 0), (s * (a - 0.05) + 0.022, t * (b - 0.05) + 0.022, h - 0.05), INOX2, "z- z+")
    r = crew.rnd
    if shelf:
        u = -a + 0.25
        while u < a - 0.3:
            k = r.randrange(5)
            if k == 0: m.lathe([(0.0, 0.27), (0.17, 0.27), (0.19, 0.27 + 0.26), (0.17, 0.27 + 0.26)], (u, 0, 0), INOX2, 9)
            elif k == 1: m.box((u - 0.2, -b + 0.12, 0.27), (u + 0.18, b - 0.12, 0.27 + r.uniform(0.12, 0.3)), r.choice((CARD, "paint#d7d3c6@0.2", "paint#35506a@0.2")), "z-")
            elif k == 2: [m.box((u - 0.2, -0.2, 0.28 + i * 0.045), (u + 0.2, 0.2, 0.30 + i * 0.045), INOX, "z-") for i in range(r.randint(2, 6))]
            u += r.uniform(0.42, 0.7)
    if load: load(m, a, b, h)
    return m


def prep(crew, kind=0):
    """What lies on a steel table: boards, knives, bowls, vegetables, papers."""
    r = crew.rnd
    def load(m, a, b, h):
        u = -a + 0.3
        while u < a - 0.25:
            k = r.randrange(7)
            if k == 0: m.box((u - 0.2, -0.14, h), (u + 0.2, 0.16, h + 0.025), r.choice(("paint#d8d4c6@0.25", "paint#5a7a4c@0.2", "paint#a8433a@0.2")), "z-"); m.box((u - 0.12, 0.0, h + 0.026), (u + 0.12, 0.035, h + 0.03), INOX, "z-"); m.box((u + 0.12, -0.002, h + 0.026), (u + 0.22, 0.036, h + 0.045), DARK, "z-")
            elif k in (1, 2): q = r.uniform(0.11, 0.2); m.lathe([(q * 0.5, h), (q, h + q * 0.7), (q * 0.93, h + q * 0.7), (q * 0.4, h + 0.02), (0, h + 0.02)], (u, r.uniform(-0.1, 0.1), 0), INOX, 10)
            elif k == 3: [m.lathe([(0.0, 0.0), (0.035, 0.015), (0.04, 0.045), (0.02, 0.075), (0.0, 0.08)], (u + r.uniform(-0.16, 0.16), r.uniform(-0.15, 0.15), h), r.choice(("paint#a03524@0.1", "paint#b8792f@0.1", "paint#6d7d3a@0.1", "paint#cbb88a@0.15")), 5) for _ in range(5)]
            elif k == 4: [m.tube((u + i * 0.09, 0.1, h), (u + i * 0.09, 0.1, h + r.uniform(0.14, 0.22)), 0.035, r.choice(("paint#6e5b2e@0.1", "paint#c9c4b2@0.1", "paint#7c2a20@0.1")), 7) for i in range(3)]
            elif k == 5: m.box((u - 0.16, -0.12, h), (u + 0.16, 0.12, h + 0.1), "paint#d9d8d0@0.2", "z-"); m.box((u - 0.14, -0.1, h + 0.1), (u + 0.14, 0.1, h + 0.102), "paint#9a8a5a@0.3", "z-")
            u += r.uniform(0.38, 0.62)
    return load


def cooker(crew, x, y, z, storey, turn=0.0, w=1.8, kind="range", set_=None):
    """Range, griddle, fryer, oven, kettle or tilting pan of a big kitchen."""
    d, h = (0.85, 0.92) if kind in ("range", "griddle", "fryer") else (0.95, 1.95) if kind == "oven" else (0.95, 1.05)
    m = crew.thing(kind, x, y, z, w, d, h, storey, turn, build="metalSheet", set_=set_); a, b = w / 2, d / 2; n = max(1, round(w / 0.6))
    if kind in ("range", "griddle", "fryer"):
        m.box((-a, -b, 0.12), (a, b, h - 0.04), INOX, "z-"); m.box((-a, -b, h - 0.04), (a, b, h), DARK if kind == "range" else INOX2); m.box((-a, -b, h), (a, -b + 0.05, h + 0.35), INOX)
        for i in range(n):
            c = -a + w * (i + 0.5) / n; m.box((c - 0.24, b, 0.2), (c + 0.24, b + 0.015, 0.68), INOX2, "y-"); m.box((c - 0.2, b + 0.015, 0.62), (c + 0.2, b + 0.05, 0.645), DARK, "y-"); [m.tube((c + s, b, 0.8), (c + s, b + 0.04, 0.8), 0.028, DARK, 7) for s in (-0.15, 0, 0.15)]
            if kind == "range":
                for t in (-0.2, 0.17):
                    for i2 in range(2): m.box((c - 0.16, t - 0.09 + i2 * 0.16, h), (c + 0.16, t - 0.075 + i2 * 0.16, h + 0.03), DARK, "z-"); m.box((c - 0.085 + i2 * 0.16, t - 0.16, h), (c - 0.07 + i2 * 0.16, t + 0.16, h + 0.03), DARK, "z-")
            elif kind == "fryer": m.face([(c - 0.2, -0.25, h + 0.002), (c + 0.2, -0.25, h + 0.002), (c + 0.2, 0.25, h + 0.002), (c - 0.2, 0.25, h + 0.002)], "paint#5a3d14@0.1", (0, 0, 1)); m.box((c - 0.15, -0.3, h + 0.02), (c + 0.12, 0.12, h + 0.14), INOX2, "z+"); m.beam((c, 0.12, h + 0.12), (c, 0.42, h + 0.22), 0.025, 0.02, DARK)
        if kind == "range": [m.lathe([(0.0, h + 0.03), (q, h + 0.03), (q, h + 0.03 + q * 1.1), (q * 0.93, h + 0.03 + q * 1.1), (0.0, h + 0.06)], (u, v, 0), INOX, 10) or m.beam((u, v + q, h + 0.03 + q), (u, v + q + 0.14, h + 0.03 + q), 0.02, 0.02, INOX2) for u, v, q in ((-a + 0.3, -0.2, 0.17), (a - 0.3, 0.12, 0.13))]
        if kind == "griddle": m.box((-a + 0.04, -b + 0.1, h), (a - 0.04, b - 0.08, h + 0.02), SOOT, "z-")
    elif kind == "oven":
        m.box((-a, -b, 0.1), (a, b, h), INOX, "z-"); k = 2
        for j in range(k): lo = 0.2 + j * 0.88; m.box((-a + 0.06, b, lo), (a - 0.32, b + 0.03, lo + 0.76), INOX2, "y-"); m.upright([(-a + 0.14, lo + 0.1), (a - 0.4, lo + 0.1), (a - 0.4, lo + 0.62), (-a + 0.14, lo + 0.62)], b + 0.032, "paint#15110d@0.1"); m.box((a - 0.36, b + 0.03, lo + 0.1), (a - 0.33, b + 0.07, lo + 0.66), INOX, "y-"); m.box((a - 0.26, b, lo + 0.1), (a - 0.05, b + 0.01, lo + 0.62), DARK, "y-"); m.upright([(a - 0.22, lo + 0.45), (a - 0.09, lo + 0.45), (a - 0.09, lo + 0.53), (a - 0.22, lo + 0.53)], b + 0.012, "paint#e08a3a@0!0.5")
    else:  # kettle: a steam jacketed pot on a pedestal, one or two
        for i in range(max(1, round(w / 0.95))):
            c = -a + w * (i + 0.5) / max(1, round(w / 0.95)); m.lathe([(0.12, 0.0), (0.12, 0.35), (0.3, 0.42), (0.42, 0.62), (0.44, 0.98), (0.40, 0.98), (0.38, 0.86), (0.0, 0.84)], (c, 0, 0), INOX, 14); m.box((c + 0.42, -0.1, 0.4), (c + 0.5, 0.1, 0.95), INOX2, "z-"); m.tube((c, 0.36, 0.5), (c, 0.55, 0.42), 0.04, INOX, 7); m.lathe([(0.0, 1.06), (0.2, 1.04), (0.43, 0.99)], (c, 0, 0), INOX2, 14) if i % 2 else None
    return m


def hood(crew, x, y, z, w, d, top, storey=1, light=True, circuit="kitchen"):
    """The steel canopy over a cooking line. z is its rim."""
    m = crew.b.above(x, y, z - 0.6); a, b = w / 2, d / 2; r = [(-a, -b), (a, -b), (a, b), (-a, b)]; t = [(-a + 0.35, -b + 0.35), (a - 0.35, -b + 0.35), (a - 0.35, b - 0.35), (-a + 0.35, b - 0.35)]
    for i in range(4):
        j = (i + 1) % 4; n = ((r[i][0] + r[j][0]) / 2, (r[i][1] + r[j][1]) / 2, 0.4); pt = lambda q, zz: (x + q[0], y + q[1], zz)
        m.quad(pt(r[i], z), pt(r[j], z), pt(r[j], z + 0.35), pt(r[i], z + 0.35), INOX, n); m.quad(pt(r[i], z), pt(r[j], z), pt(r[j], z + 0.35), pt(r[i], z + 0.35), INOX2, mul(n, -1)); m.quad(pt(r[i], z + 0.35), pt(r[j], z + 0.35), pt(t[j], min(z + 0.8, top)), pt(t[i], min(z + 0.8, top)), INOX, n)
    m.face([(x + q[0], y + q[1], z + 0.3) for q in r], INOX2, (0, 0, -1)); [m.box((x + s * (a - 0.4) - 0.18, y - 0.18, min(z + 0.8, top)), (x + s * (a - 0.4) + 0.18, y + 0.18, top), INOX, "z- z+") for s in ((-1, 1) if w > 2.4 else (0,)) if top > z + 0.85]
    for i in range(max(1, round(w / 1.6))): u = x - a + w * (i + 0.5) / max(1, round(w / 1.6)); m.box((u - 0.3, y - 0.08, z + 0.24), (u + 0.3, y + 0.08, z + 0.3), "paint#fff3da@0!0.8", "z+")
    if light: crew.lamp(x, y, z - 0.1, "#ffe9c8", 900, 7, circuit)


def fridge(crew, x, y, z, storey, turn=0.0, doors=2, glass=False, set_=None):
    w = 0.72 * doors; m = crew.thing("fridge", x, y, z, w, 0.8, 2.05, storey, turn, build="metalSheet", set_=set_); m.box((-w / 2, -0.4, 0.1), (w / 2, 0.38, 2.05), INOX, "z-"); m.box((-w / 2 + 0.03, -0.36, 0), (w / 2 - 0.03, 0.34, 0.1), DARK, "z- z+")
    for i in range(doors):
        a = -w / 2 + 0.72 * i; m.box((a + 0.02, 0.38, 0.14), (a + 0.7, 0.42, 1.76), INOX2 if not glass else DARK, "y-"); m.box((a + (0.06 if i % 2 else 0.62), 0.42, 0.7), (a + (0.1 if i % 2 else 0.66), 0.47, 1.25), DARK if not glass else INOX, "y-")
        if glass:
            m.upright([(a + 0.08, 0.2), (a + 0.64, 0.2), (a + 0.64, 1.7), (a + 0.08, 1.7)], 0.422, "paint#aebfc6@0!0.18")
            for j in range(4): [m.box((a + 0.11 + k * 0.105, 0.423, 0.26 + j * 0.36), (a + 0.18 + k * 0.105, 0.43, 0.26 + j * 0.36 + (0.2 if (j + k) % 3 else 0.14)), ("paint#a8322b@0!0.1", "paint#2f6b46@0!0.1", "paint#d9d3bf@0!0.1", "paint#c07a26@0!0.1", "paint#2f5f86@0!0.1")[(k + j * 2) % 5], "y-") for k in range(5)]
    m.box((-w / 2 + 0.05, 0.38, 1.82), (w / 2 - 0.05, 0.4, 1.99), DARK, "y-"); m.upright([(-0.07, 1.87), (0.07, 1.87), (0.07, 1.94), (-0.07, 1.94)], 0.402, "paint#7fd08a@0!0.5")
    return m


def sink(crew, x, y, z, storey, turn=0.0, bowls=3, set_=None):
    w = 0.62 * bowls + 0.8; m = crew.thing("sink", x, y, z, w, 0.72, 0.9, storey, turn, build="metalSheet", set_=set_); a = w / 2; m.box((-a, -0.36, 0.86), (-a + 0.4, 0.36, 0.9), INOX); m.box((a - 0.4, -0.36, 0.86), (a, 0.36, 0.9), INOX); m.box((-a, -0.36, 0.9), (a, -0.33, 1.2), INOX)
    for i in range(bowls):
        c = -a + 0.4 + 0.62 * (i + 0.5); m.box((c - 0.31, -0.36, 0.5), (c + 0.31, 0.36, 0.9), INOX, "z+"); m.box((c - 0.27, -0.3, 0.56), (c + 0.27, 0.3, 0.9), INOX2, "z+ z-"); m.face([(c - 0.27, -0.3, 0.6), (c + 0.27, -0.3, 0.6), (c + 0.27, 0.3, 0.6), (c - 0.27, 0.3, 0.6)], INOX2, (0, 0, 1)); m.face([(c - 0.31, -0.33, 0.9), (c + 0.31, -0.33, 0.9), (c + 0.27, -0.3, 0.9), (c - 0.27, -0.3, 0.9)], INOX, (0, 0, 1))
    for s in (-0.31, 0.31): m.tube((s, -0.34, 1.05), (s, -0.22, 1.25), 0.016, INOX, 6); m.tube((s, -0.22, 1.25), (s, -0.05, 1.2), 0.014, INOX, 6)
    m.tube((0, -0.34, 1.1), (0, -0.34, 1.75), 0.014, INOX, 6); m.tube((0, -0.34, 1.75), (0, -0.08, 1.62), 0.02, DARK, 6); [m.box((s * (a - 0.1) - 0.02, t - 0.02, 0), (s * (a - 0.1) + 0.02, t + 0.02, 0.86), INOX2, "z- z+") for s in (-1, 1) for t in (-0.3, 0.3)]
    return m


def rack(crew, x, y, z, storey, turn=0.0, w=1.5, d=0.5, h=1.95, load="stores", set_=None, tiers=4, name="wirerack"):
    """Wire shelves with stores, pans, crockery, linen or archive boxes."""
    m = crew.thing(name, x, y, z, w, d, h, storey, turn, build="metalSheet", set_=set_); r = crew.rnd; a, b = w / 2, d / 2; [m.box((s * (a - 0.02) - 0.016, t * (b - 0.02) - 0.016, 0), (s * (a - 0.02) + 0.016, t * (b - 0.02) + 0.016, h), INOX2, "z- z+") for s in (-1, 1) for t in (-1, 1)]
    for i in range(tiers):
        zz = 0.14 + (h - 0.2) * i / (tiers - 1); m.box((-a, -b, zz - 0.02), (a, b, zz), INOX2, "x- x+" if i == tiers - 1 else "x- x+"); room = (h - 0.2) / (tiers - 1) - 0.06
        if i == tiers - 1: room = 0.3
        u = -a + 0.06
        while u < a - 0.16:
            q = r.uniform(0.2, 0.52); q = min(q, a - 0.05 - u); k = r.random(); c = u + q / 2; tall = min(room, r.uniform(0.14, 0.34))
            if k < 0.18: pass
            elif load == "pans": [m.box((u, -b + 0.04, zz + j * 0.05), (u + q, b - 0.04, zz + 0.012 + j * 0.05), INOX, "z-") for j in range(r.randint(1, max(1, int(room / 0.055))))] if k < 0.6 else m.lathe([(0.0, 0), (q / 2.3, 0), (q / 2.1, tall)], (c, 0, zz), INOX, 8)
            elif load == "plates": [m.lathe([(0.12, 0), (0.12, tall * 0.98), (0.0, tall)], (u + 0.13, v, zz), WHITE, 6) for v in ((-0.12, 0.12) if d > 0.45 else (0,))]; q = 0.27
            elif load == "stores":
                if k < 0.74: m.box((u, -b + 0.03, zz), (u + q - 0.02, b - r.uniform(0.02, 0.1), zz + tall), r.choice((CARD, CARD, "paint#d9d2c0@0.2", "paint#7b2a22@0.2", "paint#3d5a45@0.2", "paint#35506a@0.2")), "z- y-"); m.box((u + 0.03, b - 0.1, zz + 0.04), (u + min(q - 0.05, 0.16), b - 0.015, zz + min(tall - 0.03, 0.11)), PAPER, "z- y- x- x+ z+") if q > 0.34 else None
                else: [m.lathe([(0.064, 0), (0.064, min(room, 0.16)), (0.0, min(room, 0.16))], (u + 0.08 + j * 0.17, b - 0.08, zz), r.choice(("paint#b9b4a6@0.15", "paint#8a2f24@0.15", "paint#c7a14a@0.15", "paint#56704a@0.15")), 5) for j in range(int(q / 0.17))]
            elif load == "boxes": m.box((u, -b + 0.02, zz), (u + 0.32, b - 0.03, zz + min(room, 0.27)), CARD if k < 0.8 else "paint#d6d3ca@0.2", "z- y-"); m.upright([(u + 0.08, zz + 0.08), (u + 0.24, zz + 0.08), (u + 0.24, zz + 0.17), (u + 0.08, zz + 0.17)], b - 0.027, PAPER); q = 0.34
            u += q + r.uniform(0.0, 0.08)
    return m


def crate(m, x, y, z, w=0.6, d=0.4, h=0.28, fill=None, wood="lumber#9a7a52@0.4", turn=0.0):
    t = Turned(m, (x, y, z), turn); n = max(2, round(h / 0.11))
    for i in range(n):
        lo, hi = h * i / n, h * (i + 1) / n - 0.018
        for s in (-1, 1): t.box((-w / 2, s * d / 2 - 0.009, lo), (w / 2, s * d / 2 + 0.009, hi), wood, "z-"); t.box((s * w / 2 - 0.009, -d / 2, lo), (s * w / 2 + 0.009, d / 2, hi), wood, "z-")
    t.face([(-w / 2, -d / 2, 0.03 if not fill else h * 0.72), (w / 2, -d / 2, 0.03 if not fill else h * 0.72), (w / 2, d / 2, 0.03 if not fill else h * 0.72), (-w / 2, d / 2, 0.03 if not fill else h * 0.72)], fill or wood, (0, 0, 1))
    if fill:
        for i in range(int(w * d * 45)): u, v = ((i * 0.618) % 1 - 0.5) * (w - 0.1), ((i * 0.414) % 1 - 0.5) * (d - 0.1); t.lathe([(0.055, 0.0), (0.04, 0.06), (0.0, 0.08)], (u, v, h * 0.7), fill, 4)


def sacks(m, x, y, z, n=5, turn=0.0, tone=SACK, seed=0):
    """Full flour sacks thrown on a heap."""
    ring = [(math.cos(a * math.pi / 4), math.sin(a * math.pi / 4)) for a in range(8)]
    for i in range(n):
        row = 0 if i < (n + 1) // 2 else 1; k = i if row == 0 else i - (n + 1) // 2; u = (k - (((n + 1) // 2 if row == 0 else n // 2) - 1) / 2) * 0.46; t = Turned(m, (x, y, z), turn + ((i * 7 + seed) % 5 - 2) * 0.07); zz = 0.12 + row * 0.2
        rows = [[(u + q * 0.2 * s, v, zz + p * 0.12 * s) for q, p in ring] for v, s in ((-0.36, 0.55), (-0.28, 1.0), (0.28, 1.0), (0.36, 0.55))]
        for r0, r1 in zip(rows, rows[1:]):
            for a in range(8): b = (a + 1) % 8; t.quad(r0[a], r1[a], r1[b], r0[b], tone if i % 2 else SACK2, (ring[a][0] + ring[b][0], 0, ring[a][1] + ring[b][1]))
        t.face(rows[0], tone if i % 2 else SACK2, (0, -1, 0)); t.face(rows[-1], tone if i % 2 else SACK2, (0, 1, 0))


def barrel(m, x, y, z, h=0.9, r=0.3, wood="planks#7a573a@0.35", lid=True): m.lathe([(r * 0.82, 0), (r, h * 0.35), (r, h * 0.65), (r * 0.82, h), (r * 0.74, h), (r * 0.74, h - 0.05), (0.0, h - 0.05)], (x, y, z), wood, 9); [m.lathe([(r * k, zz), (r * k + 0.008, zz + 0.05)], (x, y, z), FORGED, 9) for k, zz in ((1.02, h * 0.33), (1.02, h * 0.6), (0.93, h - 0.16))]


def pallet(m, x, y, z, turn=0.0, wood="lumber#a88658@0.4"):
    t = Turned(m, (x, y, z), turn); [t.box((-0.6, -0.5 + i * 0.18, 0.1), (0.6, -0.39 + i * 0.18, 0.125), wood) for i in range(6)]; [t.box((u - 0.05, -0.5, 0), (u + 0.05, 0.5, 0.1), wood, "z- z+") for u in (-0.55, 0, 0.55)]; return t


# ---- Tables and seats.

def chair(m, x, y, z, turn=0.0, wood=WOOD, seat=None):
    """A square wooden dining chair with a slatted back; it looks along +y of its own frame. 70 triangles."""
    t = Turned(m, (x, y, z), turn); t.box((-0.21, -0.2, 0.42), (0.21, 0.21, 0.455), seat or wood)
    for s in (-0.19, 0.19): t.box((s - 0.018, 0.165, 0), (s + 0.018, 0.2, 0.42), wood, "z- z+"); t.beam((s, -0.19, 0), (s, -0.25, 0.92), 0.036, 0.034, wood, up=(0, 1, 0), caps=False)
    for zz in (0.6, 0.8): t.box((-0.18, -0.245, zz), (0.18, -0.22, zz + 0.09), wood, "x- x+ z-")


def stool(m, x, y, z, h=0.45, r=0.17, top=WOOD, leg=IRON): m.lathe([(r, h - 0.04), (r, h), (0, h)], (x, y, z), top, 9); [m.beam((x + 0.05 * c, y + 0.05 * s, z + h - 0.04), (x + r * c, y + r * s, z), 0.02, 0.02, leg, up=(-s, c, 0), caps=False) for c, s in ((1, 0), (-0.5, 0.87), (-0.5, -0.87))]


def table(crew, x, y, z, w, d, storey, turn=0.0, top=WOOD2, leg=IRON, h=0.75, solid=True, set_=None, style="post"):
    """A dining table you can duck behind. The plate, its edge and two trestles or four legs."""
    m = crew.thing("table", x, y, z, w, d, h, storey, turn, build="woodDoor", set_=set_) if solid else crew.on(x, y, z, turn); a, b = w / 2, d / 2; m.box((-a, -b, h - 0.045), (a, b, h), top)
    if style == "trestle":
        for u in ([-a + 0.35, a - 0.35] if w < 3 else [-a + 0.4, 0, a - 0.4]): m.box((u - 0.05, -b + 0.12, h - 0.13), (u + 0.05, b - 0.12, h - 0.045), leg, "z+"); [m.beam((u, s * (b - 0.2), h - 0.1), (u, -s * (b - 0.16), 0), 0.07, 0.05, leg, up=(1, 0, 0), caps=False) for s in (-1, 1)]
        m.box((-a + 0.35, -0.03, 0.3), (a - 0.35, 0.03, 0.4), leg)
    elif style == "legs": [m.box((s * (a - 0.06) - 0.03, t * (b - 0.06) - 0.03, 0), (s * (a - 0.06) + 0.03, t * (b - 0.06) + 0.03, h - 0.045), leg, "z- z+") for s in (-1, 1) for t in (-1, 1)]
    else: n = 1 if w < 1.1 else 2; [(m.tube((u, 0, 0.03), (u, 0, h - 0.045), 0.035, leg, 7, caps=False), m.box((u - 0.03, -b + 0.14, 0), (u + 0.03, b - 0.14, 0.035), leg, "z-"), m.box((u - 0.22, -0.03, 0), (u + 0.22, 0.03, 0.035), leg, "z-")) for u in ([0] if n == 1 else [-a + 0.35, a - 0.35])]
    return m


def table_things(m, r, a, b, h, seats=4, tidy=0.5):
    """Napkin holder, salt, pepper, and what the last guests left."""
    m.box((-0.07, -0.045, h), (0.07, 0.045, h + 0.13), DARK, "z-"); m.box((-0.055, -0.03, h + 0.13), (0.055, 0.03, h + 0.145), WHITE, "z-"); [m.tube((0.13 + i * 0.06, 0.0, h), (0.13 + i * 0.06, 0.0, h + 0.085), 0.02, c, 6) for i, c in enumerate(("paint#e9e6dc@0.1", "paint#2b2622@0.1"))]
    for i in range(seats):
        if r.random() < tidy: continue
        u, v = (-a * 0.55 if i % 2 else a * 0.55), (b * 0.45 if i < 2 else -b * 0.45); q = r.random()
        if q < 0.45: m.box((u - 0.19, v - 0.13, h), (u + 0.19, v + 0.13, h + 0.018), "paint#6b2226@0.2", "z-"); m.lathe([(0.05, 0.018), (0.1, 0.035), (0.0, 0.03)], (u - 0.05, v, h), WHITE, 9)
        elif q < 0.8: m.lathe([(0.028, 0), (0.04, 0.12), (0.036, 0.12), (0.0, 0.02)], (u, v, h), r.choice((WHITE, "paint#7b1f22@0.15")), 8)
        else: m.box((u - 0.1, v - 0.14, h), (u + 0.1, v + 0.14, h + 0.03), r.choice(("canvas#2e3a47@0.35", "canvas#6e4a36@0.35", "canvas#39443a@0.35")), "z-")


# ---- Signs, notices, small things on walls.

def plate(crew, x, y, z, face, words, w=0.42, h=0.2, field="paint#501214@0.05", ink="paint#eee8da@0.05", size=0.09, font="sans"):
    """A room sign with words, on the wall."""
    m, at, r = crew.b.hung(x, y, z, face, w, h, "paint#2a2624@0.1", field, 0.015); n = len(words)
    for i, t in enumerate(words): m.text(t, at(0, h - (h - 0.04) * (i + 0.72) / n - 0.02, 0.018), min(size, (h - 0.05) / n * 0.62), ink, 0.002, right=r, fit=w - 0.06, font=font)


def exit_sign(crew, x, y, z, face): m, at, r = crew.b.hung(x, y, z, face, 0.36, 0.2, "paint#d9dad6@0.1", "paint#f0efe9@0.05", 0.05); m.text("EXIT", at(0, 0.05, 0.053), 0.11, "paint#d8281e@0!0.7", 0.002, right=r, fit=0.34)


def extinguisher(crew, x, y, z, face): m = Turned(crew.b.on(x + face[0] * 0.3, y + face[1] * 0.3, z), (x + face[0] * 0.1, y + face[1] * 0.1, z), math.atan2(-face[0], face[1])); m.lathe([(0.07, 0.75), (0.075, 0.8), (0.075, 1.18), (0.03, 1.26), (0.03, 1.32)], (0, 0, 0), "paint#b3201c@0.15", 9); m.box((-0.03, -0.02, 1.3), (0.03, 0.09, 1.34), DARK); m.beam((0.05, 0.02, 1.28), (0.09, 0.05, 0.9), 0.018, 0.018, DARK); m.upright([(-0.09, 1.5), (0.09, 1.5), (0.09, 1.72), (-0.09, 1.72)], -0.09, "paint#b3201c@0.1")


def framed(crew, x, y, z, face, w, h, seed=0, frame=WOOD):
    """An old photograph or a print: plain fields that read as sky, building, people from two metres."""
    m, at, r = crew.b.hung(x, y, z, face, w, h, frame, "paint#d8cfb8@0.15", 0.03); q = random.Random(seed); f = (*face, 0); e = 0.09; W_, H_ = w - 2 * e, h - 2 * e
    put = lambda u0, v0, u1, v1, mat, d=0.034: m.face([at(-W_ / 2 + W_ * u0, e + H_ * v0, d), at(-W_ / 2 + W_ * u1, e + H_ * v0, d), at(-W_ / 2 + W_ * u1, e + H_ * v1, d), at(-W_ / 2 + W_ * u0, e + H_ * v1, d)], mat, f)
    tone = q.choice((("paint#a39a84@0.1", "paint#5d5342@0.1", "paint#3a332a@0.1", "paint#c4b99c@0.1"), ("paint#8fa3a8@0.1", "paint#6f6a50@0.1", "paint#8c4a34@0.1", "paint#cfc3a2@0.1"))); put(0, 0, 1, 1, tone[0]); put(0, 0, 1, 0.34, tone[1], 0.036); k = q.uniform(0.1, 0.4); put(k, 0.3, k + 0.45, 0.3 + q.uniform(0.25, 0.45), tone[3], 0.037); put(k + 0.05, 0.3 + 0.3, k + 0.4, 0.3 + 0.36, tone[2], 0.038)
    [put(0.08 + i * 0.12, 0.1, 0.13 + i * 0.12, 0.1 + q.uniform(0.16, 0.24), tone[2], 0.038) for i in range(7) if q.random() < 0.8]; [put(k + 0.06 + i * 0.1, 0.36, k + 0.1 + i * 0.1, 0.5, tone[2], 0.039) for i in range(4)]


def radiator(m, w=1.2, h=0.6): [m.box((-w / 2 + i * 0.1, 0.03, 0.12), (-w / 2 + i * 0.1 + 0.07, 0.15, 0.12 + h), CREAM, "z-") for i in range(int(w / 0.1))]; m.tube((-w / 2, 0.09, 0.18), (w / 2, 0.09, 0.18), 0.025, CREAM, 6)


def bucket(m, x, y, z, mop=True, yellow="paint#c9a22c@0.3"):
    m.box((x - 0.2, y - 0.14, z + 0.06), (x + 0.2, y + 0.14, z + 0.4), yellow, "z+ z-"); m.face([(x - 0.19, y - 0.13, z + 0.3), (x + 0.19, y - 0.13, z + 0.3), (x + 0.19, y + 0.13, z + 0.3), (x - 0.19, y + 0.13, z + 0.3)], "paint#4a4a42@0.2", (0, 0, 1)); m.box((x + 0.06, y - 0.13, z + 0.4), (x + 0.2, y + 0.13, z + 0.62), yellow, "z-")
    if mop: m.beam((x - 0.08, y, z + 0.3), (x - 0.3, y + 0.1, z + 1.55), 0.028, 0.028, WOOD2, up=(0, 1, 0))


def cart(crew, x, y, z, storey, turn=0.0, load=True, set_=None):
    """A steel tray trolley."""
    m = crew.thing("trolley", x, y, z, 0.62, 0.72, 1.65, storey, turn, build="metalSheet", set_=set_); [m.box((s * 0.29 - 0.015, t * 0.34 - 0.015, 0.1), (s * 0.29 + 0.015, t * 0.34 + 0.015, 1.65), INOX, "z-") for s in (-1, 1) for t in (-1, 1)]; [m.tube((s * 0.27, t * 0.32, 0.05), (s * 0.27 + 0.03, t * 0.32, 0.05), 0.05, DARK, 5) for s in (-1, 1) for t in (-1, 1)]; m.box((-0.3, -0.35, 1.62), (0.3, 0.35, 1.65), INOX)
    for i in range(7):
        zz = 0.2 + i * 0.2; [m.box((s * 0.29 - 0.02, -0.34, zz), (s * 0.29 + 0.02, 0.34, zz + 0.012), INOX2, "z-") for s in (-1, 1)]
        if load and crew.rnd.random() < 0.7: m.box((-0.27, -0.33, zz + 0.012), (0.27, 0.33, zz + 0.03), INOX); [m.lathe([(0.08, 0), (0.0, 0.07)], (u, v, zz + 0.03), ("paint#b8863f@0.1", "paint#c9a56a@0.1")[i % 2], 6) for u in (-0.14, 0.12) for v in (0.18,)]
    return m


def bin_(crew, x, y, z, storey, kind=0, turn=0.0):
    if kind == 0: m = crew.thing("wastebin", x, y, z, 0.56, 0.56, 0.78, storey, turn, build="metalSheet"); m.lathe([(0.2, 0.1), (0.27, 0.74), (0.3, 0.74), (0.3, 0.78), (0.25, 0.78), (0.2, 0.3), (0.0, 0.3)], (0, 0, 0), "paint#565b5e@0.3", 12); m.lathe([(0.0, 0.05), (0.24, 0.05), (0.24, 0.09)], (0, 0, 0), DARK, 10); m.lathe([(0.28, 0.6), (0.315, 0.7), (0.29, 0.79)], (0, 0, 0), "paint#17181a@0.05", 12)
    else:
        m = crew.thing("wastebin", x, y, z, 0.62, 0.6, 1.25, storey, turn, build="woodDoor"); m.box((-0.31, -0.3, 0), (0.31, 0.3, 1.2), WOOD, "z-"); m.box((-0.33, -0.32, 1.2), (0.33, 0.32, 1.25), "granite#4a4641@0.1"); m.box((-0.2, 0.3, 0.9), (0.2, 0.306, 1.08), DARK, "y-"); m.text("THANK YOU", (0, 0.302, 0.72), 0.07, CREAM, 0.004, right=(-1, 0, 0), fit=0.5)
    return m


# ---- The army. Everything here wants crew.set to be "occupied".

def fire_basket(crew, x, y, z, storey, light=True, h=1.05):
    m = crew.thing("firebasket", x, y, z, 0.55, 0.55, h, storey, kind="column", build="steelColumn"); k = h - 1.05; [m.beam((0.24 * math.cos(a), 0.24 * math.sin(a), 0), (0.12 * math.cos(a), 0.12 * math.sin(a), 0.65 + k), 0.03, 0.03, FORGED, up=(-math.sin(a), math.cos(a), 0)) for a in (0.5, 2.6, 4.7)]
    m.lathe([(0.12, 0.62 + k), (0.27, 0.8 + k), (0.29, 0.95 + k)], (0, 0, 0), FORGED, 9); m.lathe([(0.0, 0.82 + k), (0.25, 0.86 + k), (0.1, 1.02 + k), (0.0, 1.05 + k)], (0, 0, 0), EMBER, 7)
    if light: crew.lamp(x, y, z + h + 0.55, "#ff9a4a", 170, 8, crew.set or "occupied", flicker=0.3)
    return m


def candles(m, x, y, z, n=3, seed=0, r=0.1):
    """Thick candles standing in their own wax."""
    q = random.Random(seed); m.lathe([(r * 1.3, 0.0), (r, 0.012), (0.0, 0.014)], (x, y, z), "paint#d9cba4@0.1", 8)
    for i in range(n): a = 2 * math.pi * i / max(n, 1); k = r * 0.55 if n > 1 else 0; h = q.uniform(0.08, 0.24); m.tube((x + k * math.cos(a), y + k * math.sin(a), z), (x + k * math.cos(a), y + k * math.sin(a), z + h), 0.022, "paint#e6d9b4@0.05", 6); m.lathe([(0.0, h), (0.011, h + 0.018), (0.0, h + 0.055)], (x + k * math.cos(a), y + k * math.sin(a), z), "paint#ffbf5a@0!1.0", 4)


def forge(crew, x, y, z, storey, turn=0.0, w=2.2, brick="brickOld#7c4b3a@0.7", light=True):
    """A hearth of borrowed bricks with an iron hood, bellows on its left, an anvil and a trough before it."""
    m = crew.thing("forge", x, y, z, w, 1.3, 0.95, storey, turn, build="limestone"); a = w / 2; m.box((-a, -0.65, 0), (a, 0.65, 0.8), brick, "z-"); m.box((-a, -0.65, 0.8), (a, -0.42, 0.95), brick, "z-"); [m.box((s * a, -0.65, 0.8), (s * (a - 0.22), 0.65, 0.95), brick, "z-") for s in (-1, 1)]; m.face([(-a + 0.2, -0.42, 0.84), (a - 0.2, -0.42, 0.84), (a - 0.2, 0.65, 0.82), (-a + 0.2, 0.65, 0.82)], ASH, (0, 0, 1)); m.box((-0.3, 0.65, 0.15), (0.3, 0.655, 0.6), SOOT, "y-")
    for i in range(14): u, v = -0.5 + (i * 0.618 % 1), -0.3 + (i * 0.37 % 1) * 0.6; m.box((u, v, 0.82), (u + 0.12, v + 0.1, 0.92 + (i % 3) * 0.02), EMBER if i % 3 else ASH, "z-")
    for s in (-1, 1): m.beam((s * (a - 0.1), -0.55, 0.95), (s * (a - 0.1), -0.55, 1.9), 0.06, 0.06, FORGED, up=(1, 0, 0))
    q = lambda k, zz: [(-a * k, -0.65 * k, zz), (a * k, -0.65 * k, zz), (a * k, 0.55 * k, zz), (-a * k, 0.55 * k, zz)]; lo, hi = q(1.0, 1.85), q(0.3, 2.7)
    for i in range(4): j = (i + 1) % 4; n = (lo[i][0] + lo[j][0], lo[i][1] + lo[j][1], 0.6); m.quad(lo[i], lo[j], hi[j], hi[i], "steel#4a4440@0.7", n); m.quad(lo[i], lo[j], hi[j], hi[i], SOOT, mul(n, -1))
    m.tube((0, 0, 2.65), (0, 0, 3.4), 0.2, "steel#4a4440@0.7", 9)
    c, s_ = math.cos(turn), math.sin(turn); at = lambda u, v: (x + u * c - v * s_, y + u * s_ + v * c)
    b = crew.thing("bellows", *at(-a - 0.95, 0.0), z, 1.4, 0.8, 0.95, storey, turn, build="woodPost"); [b.quad((-0.65, -0.36, zz), (0.55, -0.1, zz), (0.55, 0.1, zz), (-0.65, 0.36, zz), OLDWOOD, (0, 0, o)) for zz, o in ((0.92, 1), (0.46, -1))]; [b.quad((-0.65, 0.36 * k, 0.46), (0.55, 0.1 * k, 0.46), (0.55, 0.1 * k, 0.92), (-0.65, 0.36 * k, 0.92), "canvas#5a3a26@0.4", (0.2, k, 0)) for k in (-1, 1)]; b.quad((-0.65, -0.36, 0.46), (-0.65, 0.36, 0.46), (-0.65, 0.36, 0.92), (-0.65, -0.36, 0.92), "canvas#5a3a26@0.4", (-1, 0, 0)); b.beam((-0.5, 0, 0.94), (-1.15, 0, 1.3), 0.05, 0.05, OLDWOOD); [b.box((u - 0.05, -0.3, 0), (u + 0.05, 0.3, 0.46), OLDWOOD, "z-") for u in (-0.5, 0.3)]
    v = crew.thing("anvil", *at(0.1, 1.75), z, 0.7, 0.45, 0.85, storey, turn + 0.2, build="steelColumn"); v.tube((0, 0, 0), (0, 0, 0.5), 0.25, "planks#5b432c@0.5", 9); v.box((-0.17, -0.09, 0.5), (0.17, 0.09, 0.68), FORGED); v.box((-0.3, -0.11, 0.68), (0.24, 0.11, 0.82), FORGED); v.tube((0.24, 0, 0.76), (0.48, 0, 0.79), 0.065, FORGED, 6, 0.01); v.box((-0.12, -0.03, 0.825), (0.3, 0.03, 0.85), EMBER)
    t = crew.thing("trough", *at(a + 0.7, 0.5), z, 0.5, 1.2, 0.55, storey, turn, build="woodPost"); t.box((-0.25, -0.6, 0), (0.25, 0.6, 0.5), "planks#5b432c@0.5", "z- z+"); t.face([(-0.2, -0.55, 0.44), (0.2, -0.55, 0.44), (0.2, 0.55, 0.44), (-0.2, 0.55, 0.44)], "paint#1d2a2c@0.1", (0, 0, 1))
    if light: p = at(0, 0.6); crew.lamp(p[0], p[1], z + 1.6, "#ff8a3c", 460, 12, crew.set or "occupied", flicker=0.35)
    return at


def arms(crew, x, y, z, storey, turn=0.0, n=9, w=2.4):
    """A rack of spears and bills against a wall."""
    m = crew.thing("armsrack", x, y, z, w, 0.6, 1.7, storey, turn, build="woodPost"); a = w / 2 - 0.05; [m.beam((-a, v, zz), (a, v, zz), 0.07, 0.07, OLDWOOD) for v, zz in ((0.2, 0.35), (-0.1, 1.35))]; [m.beam((u, 0.25, 0), (u, -0.2, 1.7), 0.07, 0.07, OLDWOOD, up=(1, 0, 0)) for u in (-a, a)]
    for i in range(n):
        u = -a + 0.18 + (2 * a - 0.36) * i / (n - 1); long = 2.0 if i % 3 else 2.5; m.beam((u, 0.3, 0.03), (u, -0.06 - long * 0.06, long), 0.034, 0.034, "lumber#75624c@0.3", up=(1, 0, 0), caps=False)
        for o in (1, -1): m.face([(u - 0.05, -0.06 - long * 0.06, long), (u + 0.05, -0.06 - long * 0.06, long), (u, -0.09 - long * 0.06, long + 0.3)], FORGED, (0, o, 0))


def shield(m, at, right, up, r=0.36, field="paint#6f1a24@0.4", mark="paint#c99a33@0.3"):
    """A round shield on a wall or against a table, as a flat dish with a boss."""
    from kit import cross
    n = cross(right, up); P = lambda a, q, d: add(add(add(at, mul(right, q * math.cos(a))), mul(up, q * math.sin(a))), mul(n, d))
    for i in range(12):
        a, b = math.pi * i / 6, math.pi * (i + 1) / 6; m.face([P(a, 0, 0.09), P(a, r * 0.9, 0.03), P(b, r * 0.9, 0.03)], field if i % 4 < 2 else mark, n); m.quad(P(a, r * 0.9, 0.03), P(a, r, 0.03), P(b, r, 0.03), P(b, r * 0.9, 0.03), FORGED, n); m.face([P(a, 0, -0.0), P(a, r, 0.02), P(b, r, 0.02)], OLDWOOD, mul(n, -1)); m.face([P(a, 0, 0.17), P(a, 0.09, 0.09), P(b, 0.09, 0.09)], FORGED, n)


def chalk(m, at, right, up, words, h=0.16, tone="paint#e8e2d2@0.2", fit=3.0):
    """Words painted by hand on a wall."""
    m.text(words, at, h, tone, 0.004, right=right, up=up, fit=fit, font="serif")


def cloth(kit, name, at, wide, tall, yaw, supports, storey=1, inside=False, seed=0, set_="occupied"):
    """The king's banner from its top middle, lighter than the one in the kit: seven of them hang here. `yaw` 0 looks along +y."""
    import heraldry
    x, y, z = at; p = kit.panel(name, "rail", "railing", (x, y, z - tall / 2), yaw, 0, (wide, tall, 0.05), storey, set=set_, supports=supports, surface="cloth", health=50); m = p.mesh((x, y, z), inside) if inside else p.mesh((x, y, z)); m.beam((-wide / 2 - 0.1, 0.02, 0.03), (wide / 2 + 0.1, 0.02, 0.03), 0.04, 0.04, heraldry.POLE)
    e = wide * 0.07; us = [-wide / 2, -wide / 2 + e, -wide / 4, 0.0, wide / 4, wide / 2 - e, wide / 2]; foot = lambda u: tall - tall * 0.12 * (1 - abs(u) / (wide / 2))
    def pos(u, v, d=0.0): t = v / tall; return (u * (1 - 0.03 * t), 0.05 + 0.07 * math.sin(math.pi * min(t, 1)) + (0.012 + 0.035 * t) * math.sin(u / wide * 9 + seed) + d, -v)
    for s in (1, -1):
        for lo, hi, tone in ((0, 1, heraldry.EDGE), (1, 5, heraldry.FIELD), (5, 6, heraldry.EDGE)): m.grid([[pos(us[i], foot(us[i]) * j / 5, 0.003 * s) for i in range(lo, hi + 1)] for j in range(6)], tone, (0, s, 0))
        heraldry.device(m, lambda u, v, d, s=s: pos(u * s, tall * 0.44 - v, (0.012 + d) * s), min(wide * 0.8, tall * 0.5))
    return p


# ---- Shared by the rooms of all three buildings: `g` is the namespace of the model that asks.

def split(g, name, a, c, z0, z1, st, doors=(), look=None, t=0.16, **m): return g["b"].partition("in." + name, a, c, z0, z1, st, doors, t, looks=look or g["PLAIN"], **m)


def tiles(g, a, c, z, high=2.0, gaps=(), look="tileFloor#dcdcd2@0.18", off=0.012):
    """White tiles on a wall, on the left of the line a-c, seen from that side."""
    l = math.dist(a, c); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); n = (-d[1], d[0]); marks = [0.0] + [v for q in sorted(gaps) for v in q] + [l]
    for s0, s1 in zip(marks[::2], marks[1::2]):
        k = max(1, round((s1 - s0) / 5))
        for i in range(k):
            u, v = s0 + (s1 - s0) * i / k, s0 + (s1 - s0) * (i + 1) / k
            if v - u < 0.03: continue
            p = lambda s, zz, o=off: (a[0] + d[0] * s + n[0] * o, a[1] + d[1] * s + n[1] * o, zz); mid = p((u + v) / 2, z, 0.3); m = g["b"].on(mid[0], mid[1], z)
            m.quad(p(u, z + 0.1), p(v, z + 0.1), p(v, z + high), p(u, z + high), look, (*n, 0)); m.quad(p(u, z), p(v, z), p(v, z + 0.1, off * 1.4), p(u, z + 0.1, off * 1.4), "tileFloor#6f4a3c@0.3", (*n, 0)); m.quad(p(u, z + high), p(v, z + high), p(v, z + high + 0.05, off * 1.4), p(u, z + high + 0.05, off * 1.4), "paint#5a6f66@0.1", (*n, 0))


def counter(g, x0, y0, x1, y1, z, front, st=2, body="planks#7a2c26@0.2", top="granite#4a4641@0.1", wells=0, guard=True, food=True, set_=None, h=0.92):
    """A serving counter. `front` is the way the guests stand: 'y+', 'y-', 'x+', 'x-'."""
    crew = g["CREW"]; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; long, deep = (x1 - x0, y1 - y0) if front[0] == "y" else (y1 - y0, x1 - x0); turn = {"y+": 0, "y-": math.pi, "x+": -HP, "x-": HP}[front]; r = crew.rnd
    m = crew.thing("counter", cx, cy, z, long, deep, h, st, turn, build="limestone", set_=set_); a, b = long / 2, deep / 2; m.box((-a, -b, 0.1), (a, b - 0.04, h - 0.05), body, "z- z+"); m.box((-a + 0.04, -b + 0.04, 0), (a - 0.04, b - 0.1, 0.1), DARK, "z- z+"); m.box((-a - 0.02, -b, h - 0.05), (a + 0.02, b + 0.02, h), top); n = max(1, round(long / 0.9))
    for i in range(n): u0, u1 = -a + long * i / n + 0.05, -a + long * (i + 1) / n - 0.05; m.upright([(u0, 0.18), (u1, 0.18), (u1, h - 0.14), (u0, h - 0.14)], b - 0.036, "planks#8f3a31@0.15" if "7a2c26" in body else body.replace("@0.2", "@0.05"))
    m.box((-a, b, h - 0.12), (a, b + 0.26, h - 0.1), INOX); [m.box((u - 0.015, b, h - 0.2), (u + 0.015, b + 0.24, h - 0.12), INOX2, "y- z+") for u in (-a + 0.3, 0, a - 0.3)]
    for i in range(wells):
        c = -a + long * (i + 0.5) / wells; w = min(0.27, long / wells / 2 - 0.05); m.box((c - w, -0.24, h), (c + w, 0.2, h + 0.012), INOX, "z-"); tone = r.choice(("paint#9a6a2c@0.2", "paint#5d6b34@0.2", "paint#8c3b24@0.2", "paint#c9b88a@0.2", "paint#3b3f40@0.2")) if food else "paint#6e7375@0.2"; m.face([(c - w + 0.03, -0.21, h + 0.014), (c + w - 0.03, -0.21, h + 0.014), (c + w - 0.03, 0.17, h + 0.014), (c - w + 0.03, 0.17, h + 0.014)], tone, (0, 0, 1))
        if i % 2 == 0: m.beam((c + 0.05, 0.0, h + 0.03), (c + 0.15, -0.3, h + 0.2), 0.02, 0.012, INOX)
    if guard:
        for u in ([-a + 0.06, a - 0.06] if long < 2.6 else [-a + 0.06, 0, a - 0.06]): m.box((u - 0.015, b - 0.12, h), (u + 0.015, b - 0.09, h + 0.42), INOX, "z-")
        m.box((-a, b - 0.03, h + 0.19), (a, b - 0.01, h + 0.21), INOX)
        m.box((-a, -b + 0.33, h + 0.44), (a, -b + 0.4, h + 0.48), INOX)
    return m


def menu(g, x, y, z, face, title, lines, w=1.5, h=0.95, field="paint#22262a@0.1", ink="paint#f0ead8@0.05"):
    m, at, r = g["b"].hung(x, y, z, face, w, h, INOX2, field, 0.05); m.text(title, at(0, h - 0.24, 0.053), 0.14, "paint#e0a83a@0!0.25", 0.002, right=r, fit=w - 0.14)
    for i, t in enumerate(lines): m.text(t, at(0, h - 0.42 - i * 0.13, 0.053), 0.07, ink, 0.002, right=r, fit=w - 0.14)


def stack_chairs(m, x, y, z, n): [m.box((x - 0.21, y - 0.21, z + 0.42 + i * 0.09), (x + 0.21, y + 0.2, z + 0.45 + i * 0.09), WOOD) for i in range(n)]; [m.beam((x + s * 0.18, y + 0.18, z), (x + s * 0.18, y + 0.18, z + 0.42), 0.035, 0.035, WOOD, up=(1, 0, 0), caps=False) or m.beam((x + s * 0.18, y - 0.18, z), (x + s * 0.18, y - 0.26, z + 0.82 + n * 0.09), 0.035, 0.035, WOOD, up=(1, 0, 0)) for s in (-1, 1)]; m.box((x - 0.18, y - 0.27, z + 0.5 + n * 0.09), (x + 0.18, y - 0.24, z + 0.8 + n * 0.09), WOOD)


def lab_light(crew, x, y, z, st, turn, circuit="workshop", candela=900):
    """A work light on three legs, with the cold white of the laboratories."""
    m = crew.thing("worklight", x, y, z, 0.5, 0.5, 1.9, st, turn, kind="column", build="steelColumn"); [m.beam((0, 0, 0.7), (0.34 * math.cos(a), 0.34 * math.sin(a), 0), 0.025, 0.025, "paint#c9a02a@0.35", up=(-math.sin(a), math.cos(a), 0), caps=False) for a in (0.5, 2.6, 4.7)]; m.tube((0, 0, 0.5), (0, 0, 1.75), 0.018, INOX2, 6)
    for s in (-1, 1): m.box((s * 0.18 - 0.14, -0.05, 1.68), (s * 0.18 + 0.14, 0.03, 1.9), DARK, "y+"); m.upright([(s * 0.18 - 0.12, 1.7), (s * 0.18 + 0.12, 1.7), (s * 0.18 + 0.12, 1.88), (s * 0.18 - 0.12, 1.88)], 0.032, "paint#dcecff@0!1.0")
    a = turn; crew.lamp(x - 0.35 * math.sin(a), y + 0.35 * math.cos(a), z + 1.8, "#cfe3ff", candela, 10, circuit); return m


def tray(m, at, right, up, w, h, tone="steel#b4b8b9@0.22", bend=0.05):
    """A steel serving tray: a flat plate with a raised rim and its three compartments still in it."""
    from kit import cross
    n = cross(right, up); at_ = lambda u, v, d: add(add(add(at, mul(right, u)), mul(up, v)), mul(n, d)); a, b = w / 2, h / 2; m.quad(at_(-a, -b, 0), at_(a, -b, 0), at_(a, b, 0), at_(-a, b, 0), tone, n); m.quad(at_(-a, -b, -0.004), at_(a, -b, -0.004), at_(a, b, -0.004), at_(-a, b, -0.004), "steel#6f7274@0.4", mul(n, -1))
    for (u0, v0), (u1, v1) in (((-a, -b), (a, -b)), ((a, -b), (a, b)), ((a, b), (-a, b)), ((-a, b), (-a, -b))): m.beam(at_(u0, v0, 0.008), at_(u1, v1, 0.008), 0.018, 0.02, "steel#cfd2d3@0.12", up=n, caps=False)
    for (u0, v0), (u1, v1) in (((-a, b * 0.1), (a, b * 0.1)), ((0, b * 0.1), (0, b))): m.beam(at_(u0, v0, 0.003), at_(u1, v1, 0.003), 0.014, 0.008, "steel#8f9395@0.25", up=n, caps=False)
    for u, v in ((-a + 0.03, -b + 0.03), (a - 0.03, -b + 0.03), (a - 0.03, b - 0.03), (-a + 0.03, b - 0.03)): m.quad(at_(u - 0.011, v - 0.011, 0.02), at_(u + 0.011, v - 0.011, 0.02), at_(u + 0.011, v + 0.011, 0.02), at_(u - 0.011, v + 0.011, 0.02), "steel#b08a3c@0.2", n)


def beds(kit, s, ground, walls, wide=4.6, step=2.9, seed=5, over="gravelRoof#6e5a44@0.5", edge="concrete#b5a99a@0.3"):
    """Stepped planting beds along outer walls [(a, c, height of the floor behind), ...], outdoors on the left of a > c. They stand only where
    the ground is above that floor, and leave out whatever is there already: doors, steps, paving, other beds."""
    r = random.Random(seed); taken = []
    for p in kit.panels:
        if p.kind in ("floor", "stair", "door", "column") and not p.props.get("set") and p.props["storey"] <= 1:
            w, d = p.props["size"][0], p.props["size"][1] if p.kind == "floor" else p.props["size"][2]; q = p.center; reach = p.kind == "door" and 1.3 or 0.02
            if p.kind == "stair": w, d = max(p.props["size"][:2]), max(p.props["size"][:2])
            if q[2] - 3.0 < ground(q[0], q[1]) + 1.0: taken.append((q, math.cos(p.yaw), math.sin(p.yaw), w / 2 + 0.02, d / 2 + reach))
    busy = lambda x, y: any(abs((x - q[0]) * c + (y - q[1]) * k) < a and abs(-(x - q[0]) * k + (y - q[1]) * c) < d for q, c, k, a, d in taken); n = 0
    for a, c, floor in walls:
        long = math.dist(a, c); u = ((c[0] - a[0]) / long, (c[1] - a[1]) / long); v = (-u[1], u[0]); turn = math.atan2(u[1], u[0]); spot = lambda s_, o: (a[0] + u[0] * s_ + v[0] * o, a[1] + u[1] * s_ + v[1] * o)

        def lay(s0, s1, deep):
            nonlocal n
            pts = [spot(s0 + (s1 - s0) * (i + 0.02) / 6.04, 0.04 + (deep - 0.08) * j / 8) for i in range(7) for j in range(9)]
            if any(busy(*q) for q in pts):
                if s1 - s0 > 0.9: lay(s0, (s0 + s1) / 2, deep); lay((s0 + s1) / 2, s1, deep)
                elif deep > 1.6: lay(s0, s1, deep - 1.0)
                return
            hs = sorted(ground(*q) for q in pts)
            if hs[-1] < floor + 0.12: return
            top = hs[-6] + 0.06; m0 = spot((s0 + s1) / 2, deep / 2); s.pad(m0[0] - (s1 - s0) / 2, m0[1] - deep / 2, m0[0] + (s1 - s0) / 2, m0[1] + deep / 2, top, top - hs[0] + 0.9, over, edge, turn=turn, cut=6.0); m = Held(kit.panels[-1]); n += 1; kit.__dict__.setdefault("bed_names", set()).add(kit.panels[-1].name)
            for k in range(round((s1 - s0) * deep / 4.4)): tuft(m, *spot(r.uniform(s0 + 0.4, s1 - 0.4), r.uniform(0.5, deep - 0.5)), top, r.uniform(0.3, 0.5), n * 7 + k)
        many = max(1, round(long / step)); [lay(long * i / many, long * (i + 1) / many, wide) for i in range(many)]
    print(f"  {n} planting beds along the walls")


def dig(h, here, cuts, raw, grid=2.0, dip=0.3):
    """Writes the cuts of hero.json. The game lowers whole corners of a 2 m grid, so earth slopes into a room from the first corner outside
    its outline. Where floors or paving of this building lie over the hollow, the next corners go down too and the slope stays out of sight."""
    import json
    info = json.loads((here / "hero.json").read_text()); ox, oy, oz = info["origin"]; c, s = math.cos(info["yaw"]), math.sin(info["yaw"]); local = lambda X, Z: ((X - ox) * c - (Z - oz) * s, -(X - ox) * s - (Z - oz) * c); world = lambda x, y: (ox + x * c - y * s, oz - x * s - y * c)
    def within(p, ring):
        odd = False
        for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
            if (y0 > p[1]) != (y1 > p[1]) and p[0] < (x1 - x0) * (p[1] - y0) / (y1 - y0) + x0: odd = not odd
        return odd
    slabs = []
    for p in h.kit.panels:
        if p.kind == "floor" and not p.props.get("set"): w, d, deep = p.props["size"]; slabs.append((p.center, math.cos(p.yaw), math.sin(p.yaw), w / 2 + 0.45, d / 2 + 0.45, p.center[2] + deep / 2, deep))
    def hidden(x, y):
        g = raw(x, y)
        for (cx, cy, _), co, si, a, d, top, deep in slabs:
            u, v = (x - cx) * co + (y - cy) * si, -(x - cx) * si + (y - cy) * co
            if abs(u) < a and abs(v) < d and top - deep < g + 3.2: return True
        return any(top < g and within((x, y), ring) for ring, top in cuts)
    more, near = {}, [i * 0.5 - grid for i in range(int(grid * 4) + 1)]
    for ring, top in cuts:
        corners = [world(*q) for q in ring]; X0, X1, Z0, Z1 = min(q[0] for q in corners), max(q[0] for q in corners), min(q[1] for q in corners), max(q[1] for q in corners)
        for j in range(math.floor(Z0 / grid) - 1, math.ceil(Z1 / grid) + 2):
            for i in range(math.floor(X0 / grid) - 1, math.ceil(X1 / grid) + 2):
                X, Z = i * grid, j * grid; q = local(X, Z)
                if within(q, ring) or raw(*q) <= top + 0.05 or more.get((i, j), 1e9) <= top: continue
                around = [(local(X + a, Z + d), (1 - abs(a) / grid) * (1 - abs(d) / grid)) for a in near for d in near]
                if not any(share > 0 and within(p, ring) for p, share in around): continue
                # Where the lawn beside it shows, the corner goes down only so far that nobody sees the dip.
                deep = min((dip / share for p, share in around if share > 0.02 and not hidden(*p)), default=99.0); low = max(top, math.ceil((raw(*q) - deep) * 10) / 10)
                if low < min(raw(*q) - 0.1, more.get((i, j), 1e9)): more[i, j] = low
    out = [(ring, top) for ring, top in cuts]
    for (i, j), top in sorted(more.items(), key=lambda q: (q[1], q[0][1], q[0][0])):
        if out and len(out[-1]) == 3 and out[-1][1] == top and out[-1][2][1] == j and out[-1][2][2] == i - 1: out[-1] = (None, top, (out[-1][2][0], j, i))
        else: out.append((None, top, (i, j, i)))
    ring = lambda q: q[0] or [local(X, Z) for X, Z in ((q[2][0] * grid - 0.2, q[2][1] * grid - 0.2), (q[2][2] * grid + 0.2, q[2][1] * grid - 0.2), (q[2][2] * grid + 0.2, q[2][1] * grid + 0.2), (q[2][0] * grid - 0.2, q[2][1] * grid + 0.2))]
    info["cuts"] = [{"outline": [[round(x, 3), round(y, 3)] for x, y in ring(q)], "top": round(oy + q[1], 3)} for q in out]; (here / "hero.json").write_text(json.dumps(info, indent=1) + "\n"); print(f"  dug {len(more)} more corners under own floors")


def clear(h, here, ground, margin=0.35, skip=()):
    """Writes `clear` of hero.json: paving, steps, decks and the ground before the doors, where no plant of the survey may stand.
    Planting beds are left out, trees may grow there."""
    import json
    info = json.loads((here / "hero.json").read_text()); rings = []; halls_ = [f if isinstance(f[0][0], (int, float)) else f[0] for f in info["footprints"]]

    def within(p, ring):
        odd = False
        for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
            if (y0 > p[1]) != (y1 > p[1]) and p[0] < (x1 - x0) * (p[1] - y0) / (y1 - y0) + x0: odd = not odd
        return odd
    for p in h.kit.panels:
        if p.props.get("set") or p.props["storey"] > 2 or p.name in h.kit.__dict__.get("bed_names", ()) or p.name.startswith(("footing", *skip)): continue
        w, d, t = p.props["size"]; x, y, z = p.center; c, s = math.cos(p.yaw), math.sin(p.yaw); g = ground(x, y)
        if p.kind in ("floor", "stair"):
            t = t if p.kind == "floor" else d * abs(math.sin(p.tilt)); d = d if p.kind == "floor" else d * math.cos(p.tilt)
            if z + t / 2 < g - 1.5 or z - t / 2 > g + 4.0: continue
            edge = margin if z - t / 2 < g + 0.6 else 0.0  # beside a raised deck a tree may stand, under it not
            o = p.props.get("outline"); pts = [(u + math.copysign(edge, u), v + math.copysign(edge, v)) for u, v in (zip(o[::2], o[1::2]) if o else ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)))]
        elif p.kind == "door":
            ahead = (x - s * 1.5, y + c * 1.5)
            if abs(z - d / 2 - ground(*ahead)) > 0.8 or any(within(ahead, f) for f in halls_): continue
            pts = [(-w / 2 - 0.3, 0.0), (w / 2 + 0.3, 0.0), (w / 2 + 0.3, 2.5), (-w / 2 - 0.3, 2.5)]
        else: continue
        ring = [(round(x + u * c - v * s, 2), round(y + u * s + v * c, 2)) for u, v in pts]
        if not any(all(within(q, f) for q in ring) for f in halls_): rings.append(ring)
    size = lambda r: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))); rings.sort(key=size, reverse=True); kept = []
    for r in rings:
        if not any(all(within(q, k) for q in r) for k in kept): kept.append(r)
    info["clear"] = [[list(q) for q in r] for r in kept]; (here / "hero.json").write_text(json.dumps(info, indent=1) + "\n"); print(f"  {len(kept)} outlines kept clear of plants")


COURSES = (0.46, 0.37, 0.52, 0.34, 0.43, 0.49)


def courses(m, f, s0, s1, lo, hi, hole=None, line="concrete#aa9e84@0.5", upright=True):
    """Soft stone: thin joints between courses of uneven height, stones of uneven length, some joints left out. `hole` is (x0, z0, x1, z1)."""
    z, i = -6.0, 0; r = random.Random(f"{f.name}{s0:.2f}{lo:.2f}"); w = 0.009
    while z < hi - 0.12:
        up = COURSES[i % 6]
        if z > lo + 0.1:
            spans = [(s0, s1)] if not hole or not hole[1] - 0.05 < z < hole[3] + 0.05 else [(s0, hole[0]), (hole[2], s1)]
            for a, c in spans:
                if c - a > 0.1: m.upright([(a, z - w), (c, z - w), (c, z + w), (a, z + w)], 0.006, line)
        if upright and z > lo - 0.1:
            u = s0 + r.uniform(0.3, 1.0)
            while u < s1 - 0.25:
                top = min(z + up, hi)
                if r.random() < 0.5 and not (hole and hole[0] - 0.1 < u < hole[2] + 0.1 and z < hole[3] and top > hole[1]): m.upright([(u - w, z), (u + w, z), (u + w, top), (u - w, top)], 0.006, line)
                u += r.uniform(0.7, 1.5)
        z += up; i += 1


def drips(m, a, c, z, seed, long=1.3, tones=("concrete#beb297@0.95", "concrete#b8ab8f@0.95"), hole=None):
    """What rain leaves under a ledge: faint streaks of uneven length, close in colour to the stone, narrower toward the end."""
    r = random.Random(seed); u = a + 0.05
    while u < c - 0.12:
        w = r.uniform(0.03, 0.1); e = z - long * r.uniform(0.25, 1.0) ** 1.6
        if not (hole and hole[0] < u + w and u < hole[2]): m.upright([(u, z), (u + w * 0.3, e), (u + w * 0.7, e), (u + w, z)], 0.008, r.choice(tones))
        u += w + r.uniform(0.05, 0.55)


def sills(h, *shells):
    """A steel threshold in every outer doorway: it closes the slot between the paving outside and the floor inside."""
    kit = h.kit; faces = [(f, w) for sh in shells for f, *_ in sh.runs for w in list(kit.panels) if w.kind == "wall" and w.name.startswith(f"{f.name}.") and w.props.get("opening")]
    for f, w in faces:
        a, z0, c, z1 = w.props["opening"]
        if z1 - z0 < 1.9 or (z0 > -0.5 and not any(q.kind == "door" and q.name == w.name + "d" for q in kit.panels)): continue
        t = w.props["size"][2]; m = (a + c) / 2; x, y = w.center[0] + f.dir[0] * m - f.dir[1] * (t / 2 - 0.13), w.center[1] + f.dir[1] * m + f.dir[0] * (t / 2 - 0.13); z = w.center[2] + z0; p = kit.panel(f"sill.{w.name}", "parapet", "steelDeck", (x, y, z - 0.043), f.yaw, 0, (c - a, 0.1, 0.4), w.props["storey"], supports=w.name); p.mesh((x, y, z)).box((-(c - a) / 2, -0.2, -0.05), ((c - a) / 2, 0.2, 0.007), "steel#6f7274@0.35", "z-")


def far_away(h, *shells, also=()):
    """What stands beyond 300 m: every outer wall as one sheet to a storey with its window bands, every roof as it lies, the tiles."""
    def draw(m):
        for sh in shells:
            tops = [*sh.levels, sh.top]
            for f, ks, wall, foot in sh.runs:
                out = (-f.dir[1], f.dir[0], 0)
                for n, k in enumerate(ks):
                    lo = foot if n == 0 and foot is not None else tops[k]; mat = wall[min(k, len(wall) - 1)] if isinstance(wall, (list, tuple)) else wall; quad = lambda a, c, z0, z1, d, look: m.quad(f.point(a, d, z0), f.point(c, d, z0), f.point(c, d, z1), f.point(a, d, z1), look, out); quad(0, f.length, lo, tops[k + 1], 0, mat)
                    holes = [q for q in h.kit.panels if q.kind in ("window", "door") and q.name.startswith(f"{f.name}.{k}.")]
                    if len(holes) > 1 and f.length > 9: c = [((q.center[0] - f.point(0, 0, 0)[0]) * f.dir[0] + (q.center[1] - f.point(0, 0, 0)[1]) * f.dir[1], q.props["size"][0] / 2, q.center[2], q.props["size"][1] / 2) for q in holes]; quad(min(a - w for a, w, _, _ in c), max(a + w for a, w, _, _ in c), max(z - v for _, _, z, v in c), min(z + v for _, _, z, v in c), 0.05, "paint#2a2c2e@0.1") if max(z - v for _, _, z, v in c) < min(z + v for _, _, z, v in c) else None
        for q in h.kit.panels:
            if q.kind != "roof" and not q.name.startswith(also or "no such panel"): continue
            look = next((k for (_, inside, _), mesh in q.meshes.items() if not inside for k in mesh.parts), None); ring = q.props.get("outline"); w, d, up = (v / 2 for v in q.props["size"]); ring = list(zip(ring[::2], ring[1::2])) if ring else [(-w, -d), (w, -d), (w, d), (-w, d)]; c, s, ct, st = math.cos(q.yaw), math.sin(q.yaw), math.cos(q.tilt), math.sin(q.tilt); out = []
            for x, y in ring: y, z = y * ct + up * st, up * ct - y * st; out.append((q.center[0] + x * c - y * s, q.center[1] + x * s + y * c, q.center[2] + z))
            if look: m.face(out, look, (0, 0, 1))
    h.far = draw


# ---- Outdoors: stones, grass, what stands on flat roofs.

ROCK = ("granite#b9ae98@0.5", "granite#a39a88@0.5", "granite#c9bfa9@0.45")


def down(s, land, x, y, dx, dy, z, wide, tone="concrete#a9a294@0.45", rails=0.0, deep=0.4):
    """Steps from the edge (x, y) of a level z to the ground that way, up or down, as many as it takes."""
    run = 0.6
    for _ in range(6): g = land(x + dx * run, y + dy * run); n = max(1, round(abs(z - g) / 0.16)); run = max(0.35, 0.33 * n)
    if abs(z - g) < 0.1: return
    foot, head = ((x + dx * run, y + dy * run, g), (x, y, z)) if g < z else ((x, y, z), (x + dx * run, y + dy * run, g)); s.steps(foot, head, wide, n + 1, tone, deep=deep)
    if rails: [s.pipe_rail((foot[0] - dy * o * rails, foot[1] + dx * o * rails, foot[2]), (head[0] - dy * o * rails, head[1] + dx * o * rails, head[2])) for o in (-1, 1)]


def rock(m, x, y, z, r, seed, flat=0.55):
    """A rounded field stone, five sides by three rings."""
    import random
    q = random.Random(seed); n = 6; rings = [[(x + r * k * (1 + q.uniform(-0.22, 0.22)) * math.cos(a), y + r * k * (1 + q.uniform(-0.22, 0.22)) * math.sin(a), z + r * flat * hh) for a in [2 * math.pi * i / n + seed for i in range(n)]] for k, hh in ((1.0, -0.4), (0.95, 0.35), (0.5, 0.9))]; tone = ROCK[seed % 3]
    for a, b in zip(rings, rings[1:]):
        for i in range(n): j = (i + 1) % n; m.quad(a[i], a[j], b[j], b[i], tone, (a[i][0] + a[j][0] - 2 * x, a[i][1] + a[j][1] - 2 * y, r * 0.6))
    m.face(rings[-1], tone, (0, 0, 1))


def tuft(m, x, y, z, r, seed, tone=("paint#b9a468@0.2", "paint#a48f55@0.2", "paint#8f8a58@0.2")):
    """Ornamental grass: a fountain of blades."""
    n = 7
    for i in range(n):
        a = i * 2.4 + seed; k = 0.55 + 0.45 * ((i * 7 + seed) % 5) / 4; c, s_ = math.cos(a), math.sin(a); w = 0.03; p0, p1, p2 = (x, y, z), (x + c * r * 0.4 * k, y + s_ * r * 0.4 * k, z + r * 1.25 * k), (x + c * r * k, y + s_ * r * k, z + r * (1.5 if i % 3 == 0 else 0.95) * k)
        for o in (1, -1): m.face([(p0[0] - s_ * w, p0[1] + c * w, p0[2]), (p0[0] + s_ * w, p0[1] - c * w, p0[2]), (p1[0] + s_ * w, p1[1] - c * w, p1[2]), p2, (p1[0] - s_ * w, p1[1] + c * w, p1[2])], tone[(i + seed) % 3], (o * c, o * s_, o * 0.3))


def fan(crew, x, y, z, st, set_=None): m = crew.thing("fan", x, y, z, 1.0, 1.0, 1.15, st, kind="parapet", build="metalSheet", inside=False); m.box((-0.5, -0.5, 0), (0.5, 0.5, 0.45), "steel#8f9493@0.35", "z-"); m.lathe([(0.3, 0.45), (0.3, 0.7), (0.56, 0.78), (0.52, 1.0), (0.25, 1.15), (0.0, 1.16)], (0, 0, 0), "steel#c6c8c6@0.2", 12)


def cooler(crew, x, y, z, st, turn=0.0, tone="paint#c9c8bf@0.35"):
    m = crew.thing("cooler", x, y, z, 2.4, 1.7, 1.5, st, turn, kind="parapet", build="metalSheet", inside=False); m.box((-1.2, -0.85, 0.12), (1.2, 0.85, 1.5), tone, "z-"); [m.box((-1.1, min(o * 0.85, o * 0.86), 0.35 + i * 0.22), (1.1, max(o * 0.85, o * 0.86), 0.46 + i * 0.22), "paint#5c5f5c@0.3", "x- x+") for o in (-1, 1) for i in range(5)]; [m.lathe([(0.46, 1.5), (0.46, 1.6), (0.0, 1.55)], (u, 0, 0), "paint#3a3d3c@0.3", 12) for u in (-0.58, 0.58)]


def duct(crew, x, y, z, w, d, h, st, turn=0.0, tone="steel#c6c8c6@0.2"):
    m = crew.thing("duct", x, y, z + 0.25, w, d, h, st, turn, kind="parapet", build="metalSheet", inside=False); m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, h), tone); n = max(1, round(w / 1.4))
    for j in range(n + 1): t = -w / 2 + w * j / n; m.box((t - 0.03, -d / 2 - 0.03, -0.03), (t + 0.03, d / 2 + 0.03, h + 0.03), "steel#8f9493@0.35"); m.box((t - 0.05, -0.05, -0.25), (t + 0.05, 0.05, 0), "steel#8f9493@0.35", "z- z+")


def box_light(m, crew, at, out, candela=260):
    x, y, z = at; q = (-out[1], out[0]); pt = lambda a, o, zz: (x + q[0] * a + out[0] * o, y + q[1] * a + out[1] * o, z + zz)
    for a0, a1, o0, o1, z0, z1, tone in ((-0.09, 0.09, 0, 0.14, 0, 0.42, "paint#2a2320@0.2"),):
        c = [pt(a0, o1, z0), pt(a1, o1, z0), pt(a1, o1, z1), pt(a0, o1, z1)]; m.face(c, tone, (*out, 0)); [m.face([pt(s_, o0, z0), pt(s_, o1, z0), pt(s_, o1, z1), pt(s_, o0, z1)], tone, (q[0] * s_, q[1] * s_, 0)) for s_ in (a0, a1)]; [m.face([pt(a0, o0, zz), pt(a1, o0, zz), pt(a1, o1, zz), pt(a0, o1, zz)], "paint#ffe2ab@0!0.9", (0, 0, w)) for zz, w in ((z0, -1), (z1, 1))]
    crew.lamp(x + out[0] * 0.4, y + out[1] * 0.4, z - 0.1, "#ffd9a0", candela, 8, "outside")
