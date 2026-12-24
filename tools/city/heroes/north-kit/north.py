"""Shared pieces of the halls north of the Quad, on top of quad-kit: walls run by run, props that can stand at any angle, ramps, a winter tree,
and the things that lie about in yards and corridors. Building axes as in quad-kit: x right, y front, z up, metres."""
import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "quad-kit"))
from halls import WHITEWALL, Block, Hall, cells, joints  # noqa: E402,F401
import kit as kit_module  # noqa: E402
from kit import NAMES, Facade, add, mul  # noqa: E402,F401
from street import BLACK, CAPSTONE, CONCRETE, CREAMY, MAROON  # noqa: E402,F401

BRONZE, STEEL, DARK, WOOD, OAK = "paint#43382c@0.15", "steel#8b8d8f@0.1", "paint#232326@0.15", "planks#7b5a3c@0.12", "planks#a5835c@0.12"
BRASS, RUBBER, PAPER, RED = "steel#b08a3e@0.1", "paint#1b1b1d@0.3", "paint#ece6d6@0.1", "paint#5b2230@0.2"
UNIVERSITY = NAMES["TEXAS STATE UNIVERSITY"]


class Dice:
    """The same throws every time the model is made."""

    def __init__(self, seed): self.n = seed * 7919 + 17

    def __call__(self, lo=0.0, hi=1.0):
        self.n = (self.n * 1103515245 + 12345) % 2147483648
        return lo + (hi - lo) * ((self.n >> 7) % 10007) / 10007

    def pick(self, things): return things[int(self(0, len(things) - 1e-6))]


def sides_for(r, sides):
    """No more sides than a round thing of radius `r` needs at arm's length."""
    return min(sides, 3 if r < 0.013 else 4 if r < 0.026 else 5 if r < 0.04 else 6 if r < 0.06 else 8 if r < 0.13 else 10 if r < 0.24 else 12)


class Prop:
    """Draws on a mesh in a frame of its own: (x, y, z) is its middle on the floor and `turn` its angle seen from above. Local +y is its back."""

    def __init__(self, m, x=0.0, y=0.0, z=0.0, turn=0.0, tilt=0.0):
        self.m, self.o, self.c, self.s, self.ct, self.st = m, (x, y, z), math.cos(turn), math.sin(turn), math.cos(tilt), math.sin(tilt)

    def way(self, v):
        x, y, z = v; y, z = y * self.ct - z * self.st, y * self.st + z * self.ct
        return (x * self.c - y * self.s, x * self.s + y * self.c, z)

    def at(self, p): return add(self.o, self.way(p))
    def face(self, pts, material, toward=None, normals=None): self.m.face([self.at(p) for p in pts], material, None if toward is None else self.way(toward), [self.way(n) for n in normals] if normals else None)
    def quad(self, a, b, c, d, material, toward=None): self.face([a, b, c, d], material, toward)
    def beam(self, a, b, w, h, material, up=(0, 0, 1), caps=True): self.m.beam(self.at(a), self.at(b), w, h, material, self.way(up), caps and max(w, h) > 0.025)
    def tube(self, a, b, r, material, sides=6, r2=None, caps=True): self.m.tube(self.at(a), self.at(b), r, material, sides_for(max(r, r2 or 0), sides), r2, caps and max(r, r2 or 0) > 0.013)
    def sheet(self, pts, material, toward): self.face(pts, material, toward); self.face(pts, material, mul(toward, -1))  # seen from both sides
    def text(self, words, at, height, material, depth=0.002, right=(1, 0, 0), **more): self.m.text(words, self.at(at), height, material, depth, right=self.way(right), up=self.way((0, 0, 1)), **more)

    def box(self, low, high, material, skip=""):
        (x0, y0, z0), (x1, y1, z1) = [min(a, b) for a, b in zip(low, high)], [max(a, b) for a, b in zip(low, high)]; out = skip.split()
        for name, pts, n in (("x-", ((x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)), (-1, 0, 0)), ("x+", ((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)), (1, 0, 0)),
                             ("y-", ((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)), (0, -1, 0)), ("y+", ((x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)), (0, 1, 0)),
                             ("z-", ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)), (0, 0, -1)), ("z+", ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)), (0, 0, 1))):
            if name not in out: self.face(list(pts), material, n)

    def lathe(self, profile, material, at=(0, 0, 0), sides=12):
        """Upright turned shape. Under a tilt it leans with the prop."""
        sides = sides_for(max(q[0] for q in profile), sides)
        for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
            l = math.hypot(z1 - z0, r0 - r1) or 1; k, w = (z1 - z0) / l, (r0 - r1) / l
            for i in range(sides):
                a, b = 2 * math.pi * i / sides, 2 * math.pi * (i + 1) / sides; p = lambda r, z, t: (at[0] + r * math.cos(t), at[1] + r * math.sin(t), at[2] + z); n = lambda t: (k * math.cos(t), k * math.sin(t), w)
                pts, ns = [p(r0, z0, a), p(r0, z0, b), p(r1, z1, b), p(r1, z1, a)], [n(a), n(b), n(b), n(a)]
                if r0 < 1e-5: pts, ns = pts[1:], ns[1:]
                elif r1 < 1e-5: pts, ns = pts[:3], ns[:3]
                self.face(pts, material, n((a + b) / 2), ns)

    def ring(self, centre, r, thick, material, axis=(0, 0, 1), sides=12, tube=4):
        """A hoop."""
        sides, tube = min(sides, 8 if r < 0.1 else 10 if r < 0.2 else 14), min(tube, 3 if thick < 0.02 else 4)
        u = (1, 0, 0) if abs(axis[0]) < 0.9 else (0, 1, 0); u = tuple(a - b * sum(p * q for p, q in zip(u, axis)) for a, b in zip(u, axis)); l = math.sqrt(sum(a * a for a in u)); u = mul(u, 1 / l); v = (axis[1] * u[2] - axis[2] * u[1], axis[2] * u[0] - axis[0] * u[2], axis[0] * u[1] - axis[1] * u[0])
        p = lambda i: add(centre, add(mul(u, r * math.cos(2 * math.pi * i / sides)), mul(v, r * math.sin(2 * math.pi * i / sides))))
        for i in range(sides): self.tube(p(i), p(i + 1), thick, material, tube, caps=False)


class Walls(Block):
    """Straight outer walls, one run at a time, each with its own storeys. `tiers` are (low, high, storey, foot): foot is how deep the lowest goes."""

    def __init__(self, hall, name, wall, thick=0.4, build="brick", plinth=None, coping=CAPSTONE):
        self.hall, self.kit, self.name, self.wall, self.thick, self.build, self.plinth, self.coping, self.first = hall, hall.kit, name, wall, thick, build, plinth, coping, 0
        self.runs, self.facades = [], {}

    def run(self, name, a, b, tiers, style=lambda k, i, n, s0, s1: None, pitch=3.6, mitre=(1, 1), wall=None, top=None, rooms=True, over=None):
        """`style(tier, bay, bays, s0, s1)` gives an opening or None. `top` is the roof level under a parapet that ends at the last tier's `high`."""
        f = Facade(self.kit, f"{self.name}.{name}", a, b, *mitre); self.facades[name] = f; n = max(1, round(f.length / pitch)); keep = self.wall; self.wall = wall or keep; made = []
        self.runs.append((f, tiers, self.wall))
        for k, (lo, hi, storey, foot) in enumerate(tiers):
            last = k == len(tiers) - 1 and top is not None; self.first = storey - k
            cuts, looks = joints(f.length, n, [style(k, i, n, f.length * i / n, f.length * (i + 1) / n) for i in range(n)])
            for i in range(n):
                p = self.bay(f, k, i, cuts[i], cuts[i + 1], lo, hi, looks[i], last, top if last else hi, self.coping, rooms, i == 0, i == n - 1, foot, self.plinth); p.props["storey"] = storey; made.append(p)
        self.wall = keep
        return f

    def nearest(self, run, s, z):
        """The wall panel at a spot of a run, to hang things on."""
        f = self.facades[run]; p = f.point(s)
        return min((q for q in self.kit.panels if q.name.startswith(f.name + ".") and q.kind == "wall"), key=lambda q: max(abs((q.center[0] - f.a[0]) * f.dir[0] + (q.center[1] - f.a[1]) * f.dir[1] - s) - q.props["size"][0] / 2, 0) * 3 + max(abs(q.center[2] - z) - q.props["size"][1] / 2, 0))

    def on(self, run, s, z): f = self.facades[run]; return f.mesh(self.nearest(run, s, z))  # (along, out, up)

    def far(self, m):
        for f, tiers, wall in self.runs:
            wall = wall[-1] if isinstance(wall, (list, tuple)) else wall; z0, z1 = min(t[3] for t in tiers), tiers[-1][1]; m.quad(f.point(0, 0, z0), f.point(f.length, 0, z0), f.point(f.length, 0, z1), f.point(0, 0, z1), wall, (-f.dir[1], f.dir[0], 0))
            for k, (lo, hi, _, _) in enumerate(tiers):
                if any(p.name.startswith(f"{f.name}.{k}.") and p.kind == "window" for p in self.kit.panels): m.quad(f.point(1, 0.05, lo + 1), f.point(f.length - 1, 0.05, lo + 1), f.point(f.length - 1, 0.05, lo + 2.6), f.point(1, 0.05, lo + 2.6), "paint#4e4a44@0.2", (-f.dir[1], f.dir[0], 0))


def roof(hall, name, rects, z, storey, over, under="ceilingTile#e4e1da@0.1", holes=(), build="steelDeck", step=4.2, thick=0.3):
    """Flat roofs. They join the floors, so that lamps can hang from them."""
    k = 0; made = []
    for x0, y0, x1, y1 in rects:
        for ring in cells([(x0, y0), (x0, y1), (x1, y1), (x1, y0)], step, [q for q in holes]):
            xs, ys = [p[0] for p in ring], [p[1] for p in ring]; box = (min(xs), min(ys), max(xs), max(ys)); p = hall.kit.slab(f"{name}.{k}", *box, z, thick, build, storey, over, under, kind="roof", inside=False); hall.inside.floors.append((*box, z, p)); made.append(p); k += 1
        hall.kit.far.append(lambda m, q=(x0, y0, x1, y1): m.face([(q[0], q[1], z + 0.05), (q[2], q[1], z + 0.05), (q[2], q[3], z + 0.05), (q[0], q[3], z + 0.05)], over, (0, 0, 1)))
    return made


def ramp(hall, name, x0, x1, y0, y1, z0, z1, storey, over, under=None, thick=0.25, build="slab", step=3.4, supports=None):
    """A sloping floor from y0 at z0 to y1 at z1, between x0 and x1. It is a floor like the others: things can stand on it."""
    kit = hall.kit; run = y1 - y0; nx, ny = max(1, round((x1 - x0) / step)), max(1, round(run / step)); up = 1 if z1 > z0 else -1; g = abs(z1 - z0) / run; tilt = math.atan(g); made = []
    for j in range(ny):
        for i in range(nx):
            a, b, c, d = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx, y0 + run * j / ny, y0 + run * (j + 1) / ny; zc, zd = z0 + (z1 - z0) * j / ny, z0 + (z1 - z0) * (j + 1) / ny; long = math.hypot(d - c, zd - zc)
            n = (0, -(z1 - z0) / run * math.cos(tilt), math.cos(tilt)); mid = add(((a + b) / 2, (c + d) / 2, (zc + zd) / 2), mul(n, -thick / 2))
            p = kit.panel(f"{name}.{j}.{i}", "floor", build, mid, math.pi if up > 0 else 0.0, tilt, (b - a, long, thick), storey, supports=supports)
            m = p.mesh(None, True); q = lambda x, y, z: p.local((x, y, z)); up_ = lambda v: tuple(s - t for s, t in zip(p.local(add(p.center, v)), p.local(p.center)))
            m.face([q(a, c, zc), q(b, c, zc), q(b, d, zd), q(a, d, zd)], over, up_(n))
            if under: m.face([q(a, c, zc - thick), q(b, c, zc - thick), q(b, d, zd - thick), q(a, d, zd - thick)], under, up_(mul(n, -1)))
            made.append((a, c, b, d, zc, zd, p))
    return made


def on_ramp(sheets, x, y):
    """The mesh of the sloping panel under a spot, in building axes, and the height there."""
    a, c, b, d, zc, zd, p = min(sheets, key=lambda q: max(q[0] - x, 0, x - q[2]) + max(q[1] - y, 0, y - q[3])); return p, zc + (zd - zc) * (y - c) / (d - c)


def level(kit, p, tag="up"):
    """A mesh on a panel that is turned or tilted, drawn in building axes through a Prop: returns a wrapper with the calls of Mesh."""
    class Straight(Prop):
        def __init__(self): self.m = p.mesh(None, True)
        def at(self, q): return p.local(q)
        def way(self, v): return tuple(s - t for s, t in zip(p.local(add(p.center, v)), p.local(p.center)))
    return Straight()


# ---- Yard.

def tree(street, x, y, z, high=7.5, seed=3, leaves=0.3, bark="planks#6f6254@0.5", leaf=("paint#8a4a2c@0.2", "paint#7a5a30@0.2", "paint#93602f@0.2"), depth=5, name=None):
    """A red oak in the last week of December: bare limbs, a few brown leaves that never fell, and the rest of them on the ground."""
    d = Dice(seed)
    def draw(m, w, dd, h):
        b = -h / 2
        def grow(p, way, long, r, k):
            bends = 3 if k > 2 else 2; q = p
            for i in range(bends):
                way = add(way, (d(-0.22, 0.22), d(-0.22, 0.22), d(-0.05, 0.16))); l = math.sqrt(sum(v * v for v in way)); way = mul(way, 1 / l); e = add(q, mul(way, long / bends)); r2 = r * (0.86 if i < bends - 1 else 0.74)
                m.tube(q, e, r, bark, 8 if k == depth else 6 if k > 2 else 4 if k > 1 else 3, r2, caps=False); q, r = e, r2
            if k <= 2:
                for _ in range(3):
                    if d() < leaves:
                        a = d(0, 6.3); s = d(0.06, 0.1); o = add(q, (d(-0.2, 0.2), d(-0.2, 0.2), d(-0.25, 0.05))); u, v = (s * math.cos(a), s * math.sin(a), d(-0.03, 0.03)), (-s * 0.6 * math.sin(a), s * 0.6 * math.cos(a), -s * 0.7); tone = d.pick(leaf); pts = [add(o, mul(u, -1)), add(o, v), add(o, u), add(o, mul(v, -1))]; n = (math.sin(a), -math.cos(a), 0.8); m.face(pts, tone, n); m.face(pts, tone, mul(n, -1))
            if k > 0:
                turn = d(0, 6.3); n = 3 if k > 2 or d() < 0.4 else 2
                for i in range(n): a = turn + 2 * math.pi * i / n + d(-0.4, 0.4); lean = d(0.55, 0.95); grow(q, add(mul(way, 0.75), (math.cos(a) * lean, math.sin(a) * lean, 0.12)), long * d(0.66, 0.82), r * 0.72, k - 1)
        for i in range(6): a = i * 1.05 + 0.3; m.tube((math.cos(a) * 0.55, math.sin(a) * 0.55, b - 0.1), (math.cos(a) * 0.12, math.sin(a) * 0.12, b + 0.4), 0.05, bark, 5, 0.11, caps=False)  # roots
        grow((0, 0, b), (0, 0, 1), high * 0.30, high * 0.026, depth)
    return street.block(x - 0.25, y - 0.25, x + 0.25, y + 0.25, z, z + high * 0.3, bark, kind="column", build="woodPost", name=name or street.name("tree"), draw=draw)


def litter(m, x0, y0, x1, y1, z, n, seed=1, tones=("paint#8a5a34@0.2", "paint#75502c@0.2", "paint#a0703c@0.2")):
    """Leaves on the ground. `m` is a mesh in building axes."""
    d = Dice(seed)
    for _ in range(n):
        x, y, a, s = d(x0, x1), d(y0, y1), d(0, 6.3), d(0.04, 0.075); c, e = math.cos(a) * s, math.sin(a) * s; m.face([(x - c, y - e, z + 0.006), (x + e * 0.6, y - c * 0.6, z + 0.018), (x + c, y + e, z + 0.008), (x - e * 0.6, y + c * 0.6, z + 0.02)], d.pick(tones), (0, 0, 1))


def rack(street, x, y, z, turn=0.0, hoops=5, bikes=(1, 3), seed=1):
    """Steel hoops in the ground, some with a bicycle locked to them."""
    d = Dice(seed); wide = 0.85 * hoops
    def draw(m, w, dd, h):
        b = -h / 2
        for i in range(hoops):
            u = -w / 2 + 0.42 + i * 0.85; pts = [(u, -0.32, b - 0.1), (u, -0.32, b + 0.62), (u, -0.2, b + 0.78), (u, 0.2, b + 0.78), (u, 0.32, b + 0.62), (u, 0.32, b - 0.1)]
            for p, q in zip(pts, pts[1:]): m.tube(p, q, 0.025, STEEL, 6, caps=False)
            if i in bikes: bicycle(Prop(m, u + 0.16, 0.05, b, math.pi / 2, 0.0), d.pick(("paint#3c5a5e@0.2", "paint#6a2f2a@0.25", "paint#2e2f33@0.2")))
    return street.block(x - wide / 2, y - 0.35, x + wide / 2, y + 0.35, z, z + 0.85, STEEL, turn=turn, build="railing", draw=draw, name=street.name("bikes"))


def bicycle(p, paint):
    for u in (-0.52, 0.52):
        p.ring((u, 0, 0.34), 0.33, 0.014, RUBBER, (0, 1, 0), 16, 3)
        for i in range(8): a = math.pi * i / 4; p.tube((u, 0, 0.34), (u + 0.32 * math.cos(a), 0, 0.34 + 0.32 * math.sin(a)), 0.0025, STEEL, 3, caps=False)
    j = {"rear": (-0.52, 0, 0.34), "front": (0.52, 0, 0.34), "crank": (-0.08, 0, 0.29), "seat": (-0.22, 0, 0.78), "head": (0.36, 0, 0.80), "neck": (0.39, 0, 0.66)}
    for a, b in (("rear", "crank"), ("crank", "seat"), ("seat", "head"), ("crank", "neck"), ("rear", "seat"), ("neck", "front"), ("neck", "head")): p.tube(j[a], j[b], 0.016, paint, 6, caps=False)
    p.tube((-0.22, 0, 0.78), (-0.25, 0, 0.92), 0.012, STEEL, 5, caps=False); p.box((-0.38, -0.06, 0.91), (-0.12, 0.06, 0.96), RUBBER); p.tube((0.36, 0, 0.8), (0.33, 0, 0.98), 0.012, STEEL, 5, caps=False); p.tube((0.33, -0.27, 0.98), (0.33, 0.27, 0.98), 0.013, RUBBER, 5)
    p.ring((-0.08, 0.04, 0.29), 0.09, 0.008, STEEL, (0, 1, 0), 10, 3); p.box((-0.12, 0.05, 0.13), (-0.02, 0.12, 0.15), RUBBER); p.box((-0.12, -0.12, 0.43), (-0.02, -0.05, 0.45), RUBBER)


def skip(street, x, y, z, turn=0.0, paint="paint#4d5a45@0.55", open_=True, seed=2):
    """A steel refuse container on castors, a lid thrown back, bags and flattened boxes in it."""
    d = Dice(seed)
    def draw(m, w, dd, h):
        p = Prop(m, 0, 0, -h / 2); a, b = w / 2, dd / 2
        p.quad((-a, -b, 0.18), (a, -b, 0.18), (a, -b, 1.15), (-a, -b, 1.15), paint, (0, -1, 0)); p.quad((-a, b, 0.18), (a, b, 0.18), (a, b, 1.4), (-a, b, 1.4), paint, (0, 1, 0))
        for s in (-1, 1): p.face([(s * a, -b, 0.18), (s * a, b, 0.18), (s * a, b, 1.4), (s * a, -b, 1.15)], paint, (s, 0, 0)); p.face([(s * (a - 0.03), -b, 0.18), (s * (a - 0.03), b, 0.18), (s * (a - 0.03), b, 1.4), (s * (a - 0.03), -b, 1.15)], "paint#3a3f38@0.6", (-s, 0, 0)); p.box((s * a, -b + 0.2, 0.72), (s * (a + 0.09), b - 0.2, 0.9), paint)
        for v, t, n in ((-b + 0.03, 1.15, 1), (b - 0.03, 1.4, -1)): p.quad((-a, v, 0.18), (a, v, 0.18), (a, v, t), (-a, v, t), "paint#3a3f38@0.6", (0, n, 0))
        p.quad((-a, -b, 0.3), (a, -b, 0.3), (a, b, 0.3), (-a, b, 0.3), "paint#2c2f2b@0.7", (0, 0, 1)); p.box((-a - 0.02, -b - 0.03, 1.12), (a + 0.02, -b + 0.03, 1.19), paint); p.box((-a, -b - 0.012, 0.62), (a, -b, 0.7), paint)
        for i in range(5): u = -a + 0.2 + i * (w - 0.4) / 4; p.box((u - 0.03, -b - 0.045, 0.2), (u + 0.03, -b, 1.12), paint, "y+")
        for u, v in ((-a + 0.15, -b + 0.15), (a - 0.15, -b + 0.15), (-a + 0.15, b - 0.15), (a - 0.15, b - 0.15)): p.tube((u - 0.04, v, 0.09), (u + 0.04, v, 0.09), 0.09, RUBBER, 10); p.box((u - 0.05, v - 0.05, 0.09), (u + 0.05, v + 0.05, 0.19), STEEL)
        for s in (-1, 1):
            u0, u1 = sorted((s * 0.02, s * a))
            if open_ and s > 0: p.sheet([(u0, b, 1.41), (u1, b, 1.41), (u1, b + 0.28, 0.55), (u0, b + 0.28, 0.55)], "paint#2a2c2b@0.4", (0, 1, 0.4))
            else: p.sheet([(u0, -b - 0.05, 1.21), (u1, -b - 0.05, 1.21), (u1, b, 1.45), (u0, b, 1.45)], "paint#2a2c2b@0.4", (0, -0.2, 1))
        for i in range(5): u, v, r = d(0.2, a - 0.25), d(-b + 0.3, b - 0.3), d(0.2, 0.3); p.lathe([(r * 0.8, 0), (r, r * 0.5), (r * 0.8, r), (r * 0.25, r * 1.35), (r * 0.12, r * 1.6)], d.pick(("paint#232427@0.1", "paint#cfcabb@0.2", "paint#2c2d30@0.1")), (u, v, 0.55 + d(0, 0.25)), 9)
        for i in range(3): u = d(0.2, a - 0.5); p.sheet([(u, b - 0.2 - i * 0.1, 0.6), (u + 0.6, b - 0.2 - i * 0.1, 0.62), (u + 0.62, b - 0.1 - i * 0.1, 1.5 + i * 0.07), (u + 0.04, b - 0.1 - i * 0.1, 1.46 + i * 0.07)], "lumber#a98b5f@0.3", (0, -1, 0.1))
        p.text("NO DUMPING", (0, -b - 0.05, 0.42), 0.12, "paint#d8d2c0@0.3", fit=w - 0.5)
    return street.block(x - 0.95, y - 0.6, x + 0.95, y + 0.6, z, z + 1.35, paint, turn=turn, build="metalSheet", draw=draw, name=street.name("skip"))


def condenser(street, x, y, z, turn=0.0, size=(1.1, 1.1, 1.25), pad=True):
    """An outdoor cooling unit: louvres on four sides and a fan under a grille."""
    a, b, t = size[0] / 2, size[1] / 2, size[2]
    def draw(m, w, dd, h):
        p = Prop(m, 0, 0, -h / 2)
        if pad: p.box((-a - 0.15, -b - 0.15, -0.3), (a + 0.15, b + 0.15, 0.08), CONCRETE, "z-")
        p.box((-a + 0.03, -b + 0.03, 0.08), (a - 0.03, b - 0.03, t - 0.02), "paint#4b4d4b@0.4", "z-")
        for u in (-1, 1):
            for v in (-1, 1): p.box((u * a, v * b, 0.08), (u * (a - 0.06), v * (b - 0.06), t), "paint#b8b5a8@0.45", "z-")
        for i in range(9):
            q = 0.16 + i * (t - 0.32) / 8
            for v in (-1, 1): p.quad((-a + 0.05, v * (b - 0.02), q), (a - 0.05, v * (b - 0.02), q), (a - 0.05, v * b, q + 0.05), (-a + 0.05, v * b, q + 0.05), "paint#b8b5a8@0.45", (0, v, 0.4)); p.quad((v * (a - 0.02), -b + 0.05, q), (v * (a - 0.02), b - 0.05, q), (v * a, b - 0.05, q + 0.05), (v * a, -b + 0.05, q + 0.05), "paint#b8b5a8@0.45", (v, 0, 0.4))
        p.box((-a, -b, t - 0.1), (a, b, t), "paint#b8b5a8@0.45", "z-"); r = min(a, b) * 0.8; p.lathe([(0.0, t + 0.004), (r, t + 0.004)], "paint#1f2021@0.3", sides=16)
        for i in range(4): p.ring((0, 0, t + 0.03), r * (i + 1) / 4, 0.008, STEEL, sides=14, tube=3)
        for i in range(4): c, s = math.cos(math.pi * i / 4) * r, math.sin(math.pi * i / 4) * r; p.beam((-c, -s, t + 0.03), (c, s, t + 0.03), 0.015, 0.012, STEEL)
        p.box((a, -0.2, 0.5), (a + 0.09, 0.2, 0.95), "paint#a5a298@0.4"); p.tube((a + 0.04, 0, 0.5), (a + 0.04, 0, -0.1), 0.02, STEEL, 6, caps=False)
    return street.block(x - a, y - b, x + a, y + b, z, z + t, "paint#b8b5a8@0.45", turn=turn, build="metalSheet", draw=draw, name=street.name("cooler"))


def meters(m, s, z, kind="power"):
    """On a wall mesh with (along, out, up): a row of meters with their conduit, or a gas meter with its regulator."""
    grey = "paint#8d8f8b@0.45"
    if kind == "power":
        for i in range(3):
            u = s + i * 0.42; m.box((u - 0.16, 0, z + 1.05), (u + 0.16, 0.13, z + 1.6), grey, "y-"); m.tube((u, 0.13, z + 1.4), (u, 0.2, z + 1.4), 0.09, "paint#c8ccc8@0.1", 12); m.tube((u, 0.06, z + 1.05), (u, 0.06, z + 0.5), 0.02, grey, 6, caps=False)
        m.box((s - 0.1, 0, z + 0.35), (s + 0.95, 0.16, z + 0.52), grey, "y-"); m.tube((s + 0.42, 0.06, z + 1.6), (s + 0.42, 0.06, z + 3.4), 0.03, grey, 6, caps=False); m.box((s + 1.1, 0, z + 0.9), (s + 1.6, 0.18, z + 1.7), grey, "y-"); m.text("DANGER", (s + 1.35, 0.182, z + 1.45), 0.07, "paint#7a2a24@0.1", 0.002, right=(-1, 0, 0), fit=0.46)
    else:
        y = "paint#a88f45@0.45"; m.tube((s, 0.25, z - 0.2), (s, 0.25, z + 0.7), 0.025, y, 6, caps=False); m.tube((s, 0.25, z + 0.7), (s + 0.7, 0.25, z + 0.7), 0.025, y, 6); m.box((s + 0.18, 0.12, z + 0.3), (s + 0.52, 0.38, z + 0.66), "paint#8f938f@0.4"); m.tube((s + 0.7, 0.25, z + 0.7), (s + 0.7, 0.25, z + 1.1), 0.025, y, 6, caps=False); m.tube((s + 0.7, 0.25, z + 1.1), (s + 0.7, 0.0, z + 1.1), 0.025, y, 6, caps=False); m.tube((s + 0.0, 0.32, z + 0.45), (s, 0.4, z + 0.45), 0.07, y, 10)


def notice(street, x, y, z, turn, title, seed=1, set_=None):
    """A glazed board on two posts, papers behind the pane, on both sides."""
    d = Dice(seed)
    def draw(m, w, dd, h):
        q = -h / 2
        for o in (-1, 1): m.box((o * 0.75 - 0.04, -0.04, q - 0.3), (o * 0.75 + 0.04, 0.04, h / 2 + 0.06), BRONZE, "z-")
        m.box((-0.71, -0.05, -0.05), (0.71, 0.05, h / 2), BRONZE); m.box((-0.83, -0.14, h / 2 + 0.06), (0.83, 0.14, h / 2 + 0.1), BRONZE)
        for o in (1, -1):
            r = (-o, 0, 0); m.face([(-0.65, 0.052 * o, 0.0), (0.65, 0.052 * o, 0.0), (0.65, 0.052 * o, h / 2 - 0.2), (-0.65, 0.052 * o, h / 2 - 0.2)], "paint#a98557@0.25", (0, o, 0)); m.text(title, (0, 0.053 * o, h / 2 - 0.15), 0.1, CREAMY, 0.002, right=r, fit=1.36)
            u = -0.6
            while u < 0.42:
                v = h / 2 - 0.24
                while v > 0.24:
                    a, b = d(0.17, 0.25), d(0.2, 0.32)
                    if v - b < 0.02: break
                    if d() < 0.85:
                        k = d(-0.012, 0.012); tone = d.pick((PAPER, "paint#dcd6c4@0.12", "paint#c9b06a@0.12", "paint#a9bcc0@0.1", "paint#c4907c@0.12")); m.face([(u, 0.055 * o, v - b + k), (u + a, 0.055 * o, v - b - k), (u + a, 0.055 * o, v - k), (u, 0.055 * o, v + k)], tone, (0, o, 0))
                        for i in range(3): m.face([(u + 0.02, 0.057 * o, v - 0.06 - i * 0.04), (u + a * d(0.5, 0.85), 0.057 * o, v - 0.06 - i * 0.04), (u + a * 0.5, 0.057 * o, v - 0.045 - i * 0.04), (u + 0.02, 0.057 * o, v - 0.045 - i * 0.04)], "paint#4a4642@0.1", (0, o, 0))
                    v -= b + 0.04
                u += 0.29
    return street.block(x - 0.75, y - 0.05, x + 0.75, y + 0.05, z, z + 1.95, BRONZE, turn=turn, build="steelColumn", set_=set_, draw=draw, name=street.name("notice"))


# ---- On walls. `face` is the way the wall looks and (x, y) a point on it.

def flat(b, x, y, z, face): return b.on(x + face[0] * 0.4, y + face[1] * 0.4, z), lambda u, v, o=0.0: (x - face[1] * u + face[0] * o, y + face[0] * u + face[1] * o, z + v)


def plaque(b, x, y, z, face, words, w=0.32, h=0.16, field=BRONZE, ink=CREAMY, size=0.06, low=1.5):
    """A door sign, or any sheet with a few words."""
    m, at = flat(b, x, y, z + low, face); m.face([at(-w / 2, 0, 0.008), at(w / 2, 0, 0.008), at(w / 2, h, 0.008), at(-w / 2, h, 0.008)], field, (*face, 0)); n = len(words)
    for i, t in enumerate(words): m.text(t, at(0, h - h * (i + 0.5) / n - size * 0.5, 0.008), size, ink, 0.002, right=(-face[1], face[0], 0), fit=w)


def extinguisher(b, x, y, z, face):
    m, at = flat(b, x, y, z, face); c = at(0, 0.75, 0.1); m.lathe([(0.0, 0.0), (0.075, 0.02), (0.075, 0.42), (0.03, 0.5), (0.03, 0.56)], c, "paint#8f2a22@0.15", 10); m.beam(at(0, 1.33, 0.08), at(0, 1.33, 0.2), 0.03, 0.03, DARK); m.tube(at(0.05, 1.3, 0.1), at(0.1, 0.95, 0.12), 0.012, RUBBER, 5)
    m.face([at(-0.09, 1.55, 0.006), at(0.09, 1.55, 0.006), at(0.09, 1.75, 0.006), at(-0.09, 1.75, 0.006)], "paint#8f2a22@0.1", (*face, 0))


def exit_sign(b, x, y, z, along=(1, 0)):
    """Hangs from the ceiling at z; its two faces look across `along`."""
    m = b.above(x, y, z - 2); f = (-along[1], along[0]); at = lambda u, v, o: (x + along[0] * u + f[0] * o, y + along[1] * u + f[1] * o, z + v); m.beam(at(0, 0, 0), at(0, -0.12, 0), 0.03, 0.03, STEEL, up=(1, 0, 0)); a, c = at(-0.17, -0.32, -0.025), at(0.17, -0.12, 0.025); m.box(tuple(map(min, a, c)), tuple(map(max, a, c)), "paint#d9d6cc@0.1")
    for o in (1, -1): m.text("EXIT", at(0, -0.28, 0.026 * o), 0.13, "paint#c2402c@0!0.8", 0.002, right=(-f[1] * -o, f[0] * -o, 0), fit=0.32)


def switchplate(b, x, y, z, face): m, at = flat(b, x, y, z, face); m.box(tuple(map(min, at(-0.04, 1.1), at(0.04, 1.22, 0.01))), tuple(map(max, at(-0.04, 1.1), at(0.04, 1.22, 0.01))), CREAMY)


def pipes(b, points, r=0.05, material="paint#b7b1a2@0.3", hangers=True, ceiling=None):
    """A run of pipe under a ceiling."""
    for p, q in zip(points, points[1:]):
        m = b.above((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2] - 2); m.tube(p, q, r, material, 8, caps=False)
        if hangers and ceiling:
            n = max(1, round(math.dist(p, q) / 2.6))
            for i in range(n): t = (i + 0.5) / n; x, y, zz = (p[k] + (q[k] - p[k]) * t for k in range(3)); m.tube((x, y, zz), (x, y, ceiling), 0.006, STEEL, 3, caps=False)


# ---- Loose things.

def crate(p, w, d, h, wood="planks#8a6a44@0.35", lid=True):
    p.box((-w / 2 + 0.02, -d / 2 + 0.02, 0.02), (w / 2 - 0.02, d / 2 - 0.02, h - 0.02), "planks#6b5236@0.4", "z-")
    for v in (0.0, h - 0.09): p.box((-w / 2, -d / 2, v), (w / 2, d / 2, v + 0.09), wood, "z-" if v == 0 else "")
    for u in (-1, 1):
        for q in (-1, 1): p.box((u * w / 2, q * d / 2, 0.09), (u * (w / 2 - 0.08), q * (d / 2 - 0.08), h - 0.09), wood, "z- z+")


def carton(p, w, d, h, open_=False, tape=True):
    c = "lumber#ab8d63@0.25"; p.box((-w / 2, -d / 2, 0), (w / 2, d / 2, h), c, "z-" + (" z+" if open_ else ""))
    if open_:
        p.quad((-w / 2, -d / 2, h - 0.12), (w / 2, -d / 2, h - 0.12), (w / 2, d / 2, h - 0.12), (-w / 2, d / 2, h - 0.12), "paint#57462f@0.3", (0, 0, 1))
        for v in (-1, 1): p.sheet([(-w / 2, v * d / 2, h), (w / 2, v * d / 2, h), (w / 2, v * (d / 2 + d * 0.35), h + 0.08), (-w / 2, v * (d / 2 + d * 0.35), h + 0.08)], c, (0, -v * 0.2, 1))
    elif tape: p.quad((-w / 2, -0.03, h + 0.002), (w / 2, -0.03, h + 0.002), (w / 2, 0.03, h + 0.002), (-w / 2, 0.03, h + 0.002), "paint#c8b27c@0.1", (0, 0, 1))


def barrel(p, r=0.29, h=0.86, wood="planks#75573a@0.35"):
    p.lathe([(r * 0.84, 0), (r, h * 0.5), (r * 0.84, h)], wood, sides=14); p.lathe([(0.0, h - 0.03), (r * 0.8, h - 0.03), (r * 0.84, h)], wood, sides=14)
    for v in (0.08, 0.3, 0.7, 0.92): q = r * (0.84 + 0.16 * (1 - abs(v - 0.5) * 2)) + 0.006; p.lathe([(q, h * v - 0.02), (q, h * v + 0.02)], "steel#5b5a57@0.45", sides=14)


def sacks(p, n=3, tone="canvas#b1a07c@0.4", seed=1):
    d = Dice(seed)
    for i in range(n): u, v, r = d(-0.3, 0.3) * (n > 1), d(-0.25, 0.25) * (n > 1), d(0.2, 0.27); p.lathe([(r * 0.85, 0), (r, r * 0.6), (r * 0.8, r * 1.5), (r * 0.25, r * 2.0), (r * 0.36, r * 2.25), (0, r * 2.2)], tone, (u, v, 0), 9)


def bedroll(p, blanket="canvas#6b5a45@0.4", straw=True, seed=1):
    """Where somebody slept: straw, a blanket thrown back, a rolled cloak."""
    d = Dice(seed)
    if straw:
        for i in range(46): x, y, a = d(-0.5, 0.5), d(-1.05, 1.0), d(0, 6.3); l = d(0.12, 0.25); p.beam((x, y, 0.02 + d(0, 0.06)), (x + l * math.cos(a), y + l * math.sin(a), 0.02 + d(0, 0.08)), 0.012, 0.006, d.pick(("canvas#b9a25f@0.2", "canvas#a58d4d@0.25", "canvas#c9b577@0.2")), caps=False)
    rows = [[(-0.42 + 0.84 * i / 6, -0.95 + 1.25 * j / 7, 0.09 + 0.05 * math.sin(i * 1.7 + j) + 0.03 * math.sin(j * 2.3 + seed) - (0.07 if i in (0, 6) else 0)) for i in range(7)] for j in range(8)]; p.m.grid([[p.at(q) for q in r] for r in rows], blanket, (0, 0, 1)); p.tube((-0.3, 0.75, 0.13), (0.3, 0.72, 0.13), 0.12, "canvas#4b4a52@0.4", 9)


def candles(p, n=5, spread=0.16, seed=1, wax="paint#e6dcc0@0.1", glow=True):
    """A cluster of burning ends in their own wax. Returns nothing: the lamp for the light is the caller's."""
    d = Dice(seed)
    for i in range(n):
        a = i * 2.4; r = spread * math.sqrt((i + 0.5) / n); h = d(0.06, 0.2); x, y = r * math.cos(a), r * math.sin(a); p.lathe([(0.034, 0), (0.024, 0.015), (0.019, 0.03), (0.018, h), (0.0, h - 0.004)], wax, (x, y, 0), 6)
        if glow: p.lathe([(0.0, h + 0.008), (0.009, h + 0.025), (0.0, h + 0.06)], "paint#ffd08a@0!3", (x, y, 0), 5)


def stand_light(p, high=1.6, n=5, iron="paint#26221e@0.25"):
    """An iron candle stand on three feet."""
    for i in range(3): a = 2 * math.pi * i / 3 + 0.5; p.beam((0.0, 0.0, 0.16), (0.26 * math.cos(a), 0.26 * math.sin(a), 0.01), 0.025, 0.025, iron)
    p.tube((0, 0, 0.12), (0, 0, high), 0.016, iron, 6); p.lathe([(0.03, high - 0.02), (0.17, high), (0.17, high + 0.015), (0.0, high + 0.015)], iron, sides=12); candles(Prop(p.m, *p.at((0, 0, high + 0.015))), n, 0.13)


def _groups(idx):
    """Runs of triangles that share corners: one polygon, or one letter."""
    run, seen = [], set()
    for i in range(0, len(idx), 3):
        t = idx[i:i + 3]
        if run and not seen.intersection(t): yield run; run, seen = [], set()
        run.append(t); seen.update(t)
    if run: yield run


def prune(kit, keep=(), small=7.0, low=1.3, near=0.12):
    """Take away what nobody sees indoors: pieces under `small` square centimetres, undersides less than `low` above their own floor, and backs that
    stand against a wall. `keep` are the first words of panel names that are seen from below (things on steps)."""
    cells_, gone = {}, [0, 0, 0, 0]
    for p in kit.panels:
        if p.kind not in ("wall", "partition", "column") or p.tilt or not any(p.meshes.values()): continue
        w, hh, t = p.props["size"]; c, s_ = abs(math.cos(p.yaw)), abs(math.sin(p.yaw)); rx, ry = (w * c + t * s_) / 2 + 0.1, (w * s_ + t * c) / 2 + 0.1; op = p.props.get("opening"); entry = (p, w / 2 + 0.02, hh / 2 + 0.02, t / 2, op)
        for i in range(math.floor((p.center[0] - rx) / 2), math.floor((p.center[0] + rx) / 2) + 1):
            for j in range(math.floor((p.center[1] - ry) / 2), math.floor((p.center[1] + ry) / 2) + 1): cells_.setdefault((i, j), []).append(entry)
    def buried(q):
        for p, w, hh, t, op in cells_.get((math.floor(q[0] / 2), math.floor(q[1] / 2)), ()):
            x, y, z = p.local(q)
            if abs(x) <= w and abs(y) <= t and abs(z) <= hh and not (op and op[0] < x < op[2] and op[1] < z < op[3]): return True
        return False
    for p in kit.panels:
        c, s_, ct, st = math.cos(p.yaw), math.sin(p.yaw), math.cos(p.tilt), math.sin(p.tilt); turned = lambda v: (v[0] * c - (v[1] * ct + v[2] * st) * s_, v[0] * s_ + (v[1] * ct + v[2] * st) * c, v[2] * ct - v[1] * st); size = p.props["size"]
        ground = p.center[2] + size[2] / 2 if p.kind == "floor" else p.center[2] - size[1] / 2 if p.kind in ("parapet", "wall", "partition") else None; stands = p.name.split(".")[0] not in keep
        for (origin, inside, _), m in p.meshes.items():
            if not inside: continue
            for mat, (pos, nor, idx) in list(m.parts.items()):
                out = []
                for g in _groups(idx):
                    area = 0.0
                    for a, b, d in g: u, v = [pos[b][k] - pos[a][k] for k in range(3)], [pos[d][k] - pos[a][k] for k in range(3)]; area += math.dist((0, 0, 0), (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])) * 5000
                    flat_ = len({tuple(round(x, 3) for x in nor[i]) for t in g for i in t}) == 1; corners = sorted({i for t in g for i in t})
                    letter = any(a <= g[0][0] < b for a, b in getattr(m, 'words', {}).get(mat, ()))
                    if letter: gone[3] += len(g); out.extend(i for t in g for i in t); continue
                    if area < small: gone[0] += len(g); continue
                    if flat_ and area < 60000:
                        n = turned(nor[corners[0]]); world_ = [add(origin, turned(pos[i])) for i in corners]
                        if stands and ground is not None and n[2] < -0.9 and ground - 0.05 < min(q[2] for q in world_) < ground + low: gone[1] += len(g); continue
                        if abs(n[2]) < 0.3 and all(buried(add(q, mul(n, near))) for q in world_): gone[2] += len(g); continue
                    out.extend(i for t in g for i in t)
                m.parts[mat] = (pos, nor, out)
            for mat in [k for k, v in m.parts.items() if not v[2]]: del m.parts[mat]
            for mat, (pos, nor, idx) in list(m.parts.items()):  # corners nobody uses any more
                used = sorted(set(idx)); new = {o: k for k, o in enumerate(used)}; m.parts[mat] = ([pos[i] for i in used], [nor[i] for i in used], [new[i] for i in idx])
    print(f"pruned: {gone[0]} tiny, {gone[1]} undersides, {gone[2]} against walls; letters {gone[3]}")


def finish(h, here, floor_cuts, clear, storeys, probes=None, keep=()):
    """hero.json with the ground lowered under the floors, the plots kept free of plants, and the model."""
    kit = h.kit; cut = lambda *c: {"outline": [list(q) for q in c[0]] if len(c) == 2 else [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]], "top": round(kit.info["origin"][1] + c[-1], 2)}; box = lambda x0, y0, x1, y1: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]  # a cut is (x0, y0, x1, y1, top) or (ring, top)
    info = json.loads((here / "hero.json").read_text()); info.update(storeys=storeys, clear=[[list(q) for q in c] if isinstance(c[0], (tuple, list)) else box(*c) for c in clear], cuts=[cut(*c) for c in floor_cuts])
    if probes: info["probes"] = [{"name": n, "box": list(v)} for n, v in probes.items()]
    (here / "hero.json").write_text(json.dumps(info, indent=1) + "\n"); prune(kit, keep)
    for p in kit.panels:  # furniture on the ground floor stands on the ground, so that it goes down with that storey
        if p.props["storey"] in (1, 2) and p.kind in ("parapet", "wall") and p.center[2] - p.props["size"][1] / 2 <= 0.6 and "supports" not in p.props and any(i for (_, i, _) in p.meshes) and not any(m.parts for (_, i, _), m in p.meshes.items() if not i): p.props["storey"] = 0
    h.finish()


# ---- Lighter versions of what quad-kit's rooms use by the hundred. `light(h)` puts them in place of the kit's own for one building.

def chair(b, x, y, z, turn=0.0, seat="paint#5b2230@0.2", legs=STEEL, tablet=False):
    """The kit's stacking chair in half the triangles: flat bar legs instead of tubes."""
    p = Prop(b.on(x, y, z), x, y, z, turn); f = ((-0.22, -0.2), (0.22, -0.2), (0.22, 0.22), (-0.22, 0.22)); p.face([(*q, 0.45) for q in f], seat, (0, 0, 1)); p.face([(*q, 0.42) for q in f], seat, (0, 0, -1)); p.quad((-0.22, -0.2, 0.42), (0.22, -0.2, 0.42), (0.22, -0.2, 0.45), (-0.22, -0.2, 0.45), seat, (0, -1, 0))
    for o, d in ((1, 0.015), (-1, -0.015)): p.quad((-0.21, 0.23 + d, 0.48), (0.21, 0.23 + d, 0.48), (0.21, 0.27 + d, 0.86), (-0.21, 0.27 + d, 0.86), seat, (0, o, 0))
    p.quad((-0.21, 0.255, 0.86), (0.21, 0.255, 0.86), (0.21, 0.285, 0.86), (-0.21, 0.285, 0.86), seat, (0, 0, 1))
    for u in (-0.19, 0.19):
        for a, c, top in ((-0.17, -0.15, 0.43), (0.21, 0.24, 0.6)): e = 0.012 if u > 0 else -0.012; p.sheet([(u - e, a - 0.012, 0), (u + e, a + 0.012, 0), (u + e, c + 0.012, top), (u - e, c - 0.012, top)], legs, (e, -abs(e), 0))
    if tablet:
        t = [(0.05, -0.42), (0.36, -0.42), (0.36, -0.12), (0.05, -0.12)]; p.face([(*q, 0.70) for q in t], "planks#a5835c@0.15", (0, 0, 1)); p.face([(*q, 0.685) for q in t], "planks#a5835c@0.15", (0, 0, -1)); p.tube((0.22, -0.18, 0.44), (0.24, -0.26, 0.68), 0.014, legs, 3, caps=False)


def shelf(b, name, x0, y0, x1, y1, z, high, storey, material="planks#7d5b3b@0.15", face=(0, 1), seed=1):
    """A bookcase whose books stand in small runs of one binding, as sets and series do."""
    along = x1 - x0 > y1 - y0; turn = math.atan2(-face[0], face[1]) + math.pi; w, d = (x1 - x0, y1 - y0) if along else (y1 - y0, x1 - x0); r = Dice(seed); tones = ("canvas#4a2b28@0.35", "canvas#2e3a47@0.35", "canvas#5e5440@0.35", "canvas#39443a@0.35", "canvas#8f8671@0.35", "canvas#2b2826@0.35", "canvas#6e4a36@0.35", "canvas#a39c8c@0.35")
    def fill(m, *_):
        p = Prop(m, 0, 0, -high / 2); n = max(2, int(high / 0.36)); step = (high - 0.12) / n; p.box((-w / 2, -d / 2 + 0.2, 0), (w / 2, d / 2, high), material, "z- y-"); p.quad((-w / 2, -d / 2 + 0.2, 0), (w / 2, -d / 2 + 0.2, 0), (w / 2, -d / 2 + 0.2, high), (-w / 2, -d / 2 + 0.2, high), "paint#241d18@0.2", (0, -1, 0))
        for s in (-1, 1): p.box((s * w / 2, -d / 2, 0), (s * (w / 2 - 0.035), -d / 2 + 0.2, high), material, "z- y+")
        for k in range(n + 1):
            v = 0.06 + k * step; p.box((-w / 2 + 0.035, -d / 2, v - 0.03), (w / 2 - 0.035, -d / 2 + 0.2, v), material, "y+ x- x+"); u = -w / 2 + 0.05
            while k < n and u < w / 2 - 0.1:
                if r() < 0.14: u += r(0.08, 0.25); continue
                l, t, o = min(r(0.16, 0.5), w / 2 - 0.05 - u), min(r(0.2, 0.3), step - 0.05), r(0.02, 0.06); c = r.pick(tones); p.quad((u, -d / 2 + o, v), (u + l - 0.004, -d / 2 + o, v), (u + l - 0.004, -d / 2 + o, v + t), (u, -d / 2 + o, v + t), c, (0, -1, 0)); p.quad((u, -d / 2 + o, v + t), (u + l - 0.004, -d / 2 + o, v + t), (u + l - 0.004, -d / 2 + 0.2, v + t), (u, -d / 2 + 0.2, v + t), "canvas#b5ab95@0.3", (0, 0, 1))
                if l > 0.16: [p.quad((u + l * q, -d / 2 + o - 0.001, v), (u + l * q + 0.004, -d / 2 + o - 0.001, v), (u + l * q + 0.004, -d / 2 + o - 0.001, v + t), (u + l * q, -d / 2 + o - 0.001, v + t), "paint#1d1814@0.2", (0, -1, 0)) for q in ((0.4,) if l < 0.4 else (0.3, 0.7))]
                u += l
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; return b.solid(name, cx - w / 2, cy - d / 2, cx + w / 2, cy + d / 2, z, z + high, storey, material, fill=fill, yaw=turn)


def cork(b, x, y, z, face, w=1.8, h=1.1, seed=1, low=1.05):
    """A pin board whose papers carry one block of grey writing each."""
    m, at, r = b.hung(x, y, z + low, face, w, h, "planks#7a5a3c@0.15", "paint#a98557@0.3"); d = Dice(seed); u = -w / 2 + 0.1; f = (*face, 0)
    while u < w / 2 - 0.24:
        v = h - 0.1
        while v > 0.24:
            a, c, k = 0.17 + 0.04 * int(d(0, 3)), 0.2 + 0.05 * int(d(0, 3)), d(-0.016, 0.016)
            if v - c < 0.05 or u + a > w / 2 - 0.05: break
            if d() > 0.16:
                m.face([at(u, v - c + k, 0.036), at(u + a, v - c - k, 0.036), at(u + a, v - k, 0.036), at(u, v + k, 0.036)], d.pick(("paint#ece6d6@0.1", "paint#dcd6c4@0.12", "paint#d8c07a@0.12", "paint#b9ccd0@0.1", "paint#d0a08e@0.12")), f)
                for i in range(2): t = v - 0.045 - i * 0.055; m.face([at(u + 0.02, t - 0.026 * (1 + i), 0.038), at(u + a * (0.9 - 0.25 * i), t - 0.026 * (1 + i), 0.038), at(u + a * (0.9 - 0.25 * i), t, 0.038), at(u + 0.02, t, 0.038)], "paint#a39d90@0.1", f)
            v -= c + 0.045
        u += 0.31


def door(b, p, m, q, z0, t, L, storey, name, i, centre):
    """The kit's door with casings of two faces instead of boxes and the leaf's panels drawn once a side."""
    if q.get("round") or q.get("bullseye"): return type(b)._door(b, p, m, q, z0, t, L, storey, name, i, centre)
    s0, s1, top, trim, w = q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q["high"], L.trim or L.wall, q.get("casing", 0.13)
    for s, n in ((s0, 1), (s1, -1)): m.quad((s, -t - 0.035, z0), (s, t + 0.035, z0), (s, t + 0.035, top), (s, -t - 0.035, top), trim, (n, 0, 0))
    m.quad((s0, -t - 0.035, top), (s1, -t - 0.035, top), (s1, t + 0.035, top), (s0, t + 0.035, top), trim, (0, 0, -1))
    for o in (1, -1):
        y0, y = t * o, (t + 0.035) * o
        for s, e in ((s0, -w), (s1, w)): m.quad((s, y, z0), (s + e, y, z0), (s + e, y, top + w), (s, y, top + w), trim, (0, o, 0)); m.quad((s + e, y0, z0), (s + e, y, z0), (s + e, y, top + w), (s + e, y0, top + w), trim, (e, 0, 0))
        m.quad((s0, y, top), (s1, y, top), (s1, y, top + w), (s0, y, top + w), trim, (0, o, 0)); m.quad((s0 - w, y0, top + w), (s1 + w, y0, top + w), (s1 + w, y, top + w), (s0 - w, y, top + w), trim, (0, 0, 1))
    leaf, side, hinge, style = q.get("leaf"), q.get("swing", 1), q.get("hinge", 0), q.get("door", L.door)
    if leaf == "open":
        s = s0 + 0.03 if hinge == 0 else s1 - 0.03; lo, hi = (t, t + q["wide"] - 0.06) if side > 0 else (-t - q["wide"] + 0.06, -t); m.box((s - 0.022, lo, z0 + 0.01), (s + 0.022, hi, top - 0.02), style, "z- z+"); b._panels(m, q, lambda u, v, o: (s + 0.026 * o, lo + u, z0 + v), hi - lo, q["high"], (1, 0, 0), L)
    elif leaf:
        d = b.kit.panel(f"{name}.{i}d", "door", q.get("build", "woodDoor"), (*centre, z0 + q["high"] / 2), p.yaw, 0.0, (q["wide"], q["high"], 0.05), storey); k = d.mesh(None, True); w2, h2 = q["wide"] / 2, q["high"] / 2
        k.box((-w2 + 0.01, -0.022, -h2 + 0.01), (w2 - 0.01, 0.022, h2 - 0.01), style, "z- z+ x- x+"); b._panels(k, q, lambda u, v, o: (-w2 + 0.02 + u, 0.026 * o, -h2 + v), q["wide"] - 0.04, q["high"], (0, 1, 0), L)


def litter_bin(street, x, y, z, set_=None):
    """The campus bin: a drum behind twelve black staves under a rounded lid."""
    def draw(m, w, d, hh):
        for i in range(12):
            a = math.pi * i / 6; c, s = math.cos(a), math.sin(a); p = lambda u, v: (0.3 * c - u * s, 0.3 * s + u * c, v); m.quad(p(-0.045, -hh / 2 + 0.05), p(0.045, -hh / 2 + 0.05), p(0.045, hh / 2 - 0.12), p(-0.045, hh / 2 - 0.12), BLACK, (c, s, 0))
        m.lathe([(0.25, -hh / 2 + 0.02), (0.25, hh / 2 - 0.1)], (0, 0, 0), "paint#3b3b3e@0.4", 10); m.lathe([(0.32, hh / 2 - 0.13), (0.32, hh / 2 - 0.05), (0.24, hh / 2), (0.14, hh / 2), (0.13, hh / 2 - 0.1)], (0, 0, 0), BLACK, 12)
    return street.block(x - 0.3, y - 0.3, x + 0.3, y + 0.3, z, z + 0.95, BLACK, build="metalSheet", set_=set_, draw=draw)


def sandbags(street, x, y, z, turn=0.0, long=3.2, rows=4, set_="occupied"):
    """quad-kit's wall of sacks with six sides to a sack, for buildings that need many of them."""
    from heraldry import sack
    def draw(m, w, d, hh):
        t = hh / rows
        for r in range(rows):
            n = round(w / 0.62); shift = 0.5 if r % 2 else 0.0
            for i in range(n + (1 if shift else 0)):
                a, b = max(-w / 2, -w / 2 + (i - shift) * w / n), min(w / 2, -w / 2 + (i + 1 - shift) * w / n); k = 0.02 * ((i * 7 + r) % 3); sack(m, a, b, d + k, -hh / 2 + t * (r + 0.5), t, [(-0.5, 0.0), (-0.36, 0.48), (0.36, 0.48), (0.5, 0.0), (0.36, -0.48), (-0.36, -0.48)], ("canvas#9a8a68@0.45", "canvas#8b7c5d@0.5", "canvas#a5956f@0.45")[(i * 5 + r * 3) % 3])
    return street.block(x - long / 2, y - 0.25, x + long / 2, y + 0.25, z, z + 0.27 * rows, "canvas#9a8a68@0.45", turn=turn, build="concrete", set_=set_, draw=draw)


def totem(street, x, y, z, turn, title, lines=(), set_=None):
    """The maroon campus sign with plain letters, a tenth of the triangles of the serif ones."""
    def draw(m, w, d, hh):
        b = -hh / 2; first, rest = UNIVERSITY.rsplit(" ", 1); face = w - 0.24
        for s in (-1, 1): m.box((s * (w / 2 - 0.05) - 0.05, -0.06, b - 0.2), (s * (w / 2 - 0.05) + 0.05, 0.06, hh / 2), "paint#6f6455@0.3", "z-")
        m.box((-w / 2 + 0.1, -0.04, b + 0.25), (w / 2 - 0.1, 0.04, hh / 2 - 0.52), "paint#5a1f26@0.15"); m.box((-w / 2 + 0.1, -0.045, hh / 2 - 0.52), (w / 2 - 0.1, 0.045, hh / 2 - 0.04), "paint#ded5c0@0.1")
        for o in (1, -1):
            r = (-o, 0, 0); m.text(first, (0, 0.046 * o, hh / 2 - 0.25), 0.12, "paint#501214@0.1", 0.003, right=r, fit=face); m.text(rest, (0, 0.046 * o, hh / 2 - 0.41), 0.085, "paint#501214@0.1", 0.003, right=r, fit=face); m.text(title, (0, 0.041 * o, hh / 2 - 0.86), 0.20, CREAMY, 0.003, right=r, fit=face)
            for i, line in enumerate(lines): m.text(line, (0, 0.041 * o, hh / 2 - 1.10 - i * 0.12), 0.075, CREAMY, 0.002, right=r, fit=face)
    return street.block(x - 0.6, y - 0.07, x + 0.6, y + 0.07, z, z + 2.35, MAROON, turn=turn, build="metalSheet", set_=set_, draw=draw)


def light(h):
    b = h.inside; b.chair = lambda *a, **k: chair(b, *a, **k); b.shelf = lambda *a, **k: shelf(b, *a, **k); b._door = lambda *a, **k: door(b, *a, **k); b.cork = lambda *a, **k: cork(b, *a, **k); tube = kit_module.Mesh.tube
    lathe = kit_module.Mesh.lathe; kit_module.Mesh.lathe = lambda self, profile, at, material, sides=12: lathe(self, profile, at, material, sides_for(max(q[0] for q in profile), sides))
    h.street.bin = lambda x, y, z, set_=None: litter_bin(h.street, x, y, z, set_)
    text = kit_module.Mesh.text
    def lettering(self, words, at, height, material, *a, **k):  # remembers which corners are letters, so that prune() leaves words whole
        start = len(self.parts.get(material, ((),))[0]); done = text(self, words, at, height, material, *a, **k); self.__dict__.setdefault("words", {}).setdefault(material, []).append((start, len(self.parts[material][0]))); return done
    kit_module.Mesh.text = lettering
    kit_module.Mesh.tube = lambda self, a, b_, r, material, sides=8, r2=None, caps=True: tube(self, a, b_, r, material, sides_for(max(r, r2 or 0), sides) if r < 0.03 else sides, r2, caps and max(r, r2 or 0) > 0.013)


def sill(walls, run, s, w, level, thick=0.4, tone="steel#6f6a60@0.4"):
    """A threshold in the depth of an outer wall, joining the floor indoors to the paving. Walls with deep foundations need one at every door."""
    f = walls.facades[run]; c = f.point(s, -thick / 2); p = walls.kit.panel(f"sill.{walls.name}.{run}.{s:.1f}", "floor", "slab", (c[0], c[1], level - 0.1), f.yaw, 0.0, (w, thick + 0.1, 0.2), 0)
    m = p.mesh(None); m.box((-w / 2, -thick / 2 - 0.05, 0.05), (w / 2, thick / 2 + 0.05, 0.1), tone, "z-"); return p


# ---- The hill.

class Ground:
    """Surveyed heights in building axes, sampled into ground.json by quad-kit/ground.ts."""

    def __init__(self, here): g = json.loads((Path(here) / "ground.json").read_text()); self.x, self.y, self.step, self.rows = g["x0"], g["y0"], g["step"], g["rows"]

    def __call__(self, x, y):
        u, v = min(max((x - self.x) / self.step, 0), len(self.rows[0]) - 1.001), min(max((y - self.y) / self.step, 0), len(self.rows) - 1.001); i, j = int(u), int(v); u, v = u - i, v - j; r = self.rows
        return (r[j][i] * (1 - u) + r[j][i + 1] * u) * (1 - v) + (r[j + 1][i] * (1 - u) + r[j + 1][i + 1] * u) * v


def rooftop(kit, name, x, y, z, w, d, high, storey, draw, build="metalSheet", turn=0.0):
    """Plant standing on a roof."""
    p = kit.panel(name, "parapet", build, (x, y, z + high / 2), turn, 0.0, (w, high, d), storey); draw(Prop(p.mesh(None), 0, 0, -high / 2)); return p


def airbox(q, w, d, high, tone="paint#a9a698@0.45"):
    """An air handler: a grey case on rails, louvres on two sides, a service door and a fan cowl."""
    q.box((-w / 2, -d / 2, 0.2), (w / 2, d / 2, high), tone, "z-"); [q.box((-w / 2, s * d * 0.35 - 0.06, 0), (w / 2, s * d * 0.35 + 0.06, 0.2), DARK, "z- z+") for s in (-1, 1)]; q.box((-w / 2 - 0.05, -d / 2 - 0.05, high), (w / 2 + 0.05, d / 2 + 0.05, high + 0.06), tone)
    for s in (-1, 1):
        q.quad((-w * 0.42, s * (d / 2 + 0.004), 0.45), (w * 0.1, s * (d / 2 + 0.004), 0.45), (w * 0.1, s * (d / 2 + 0.004), high - 0.25), (-w * 0.42, s * (d / 2 + 0.004), high - 0.25), "paint#4b4d4b@0.4", (0, s, 0)); n = max(3, int((high - 0.7) / 0.16))
        for i in range(n): v = 0.47 + i * (high - 0.72) / n; q.quad((-w * 0.42, s * (d / 2 + 0.05), v), (w * 0.1, s * (d / 2 + 0.05), v), (w * 0.1, s * (d / 2 + 0.01), v + 0.09), (-w * 0.42, s * (d / 2 + 0.01), v + 0.09), tone, (0, s, 0.5))
        q.box((w * 0.18, s * d / 2, 0.4), (w * 0.4, s * (d / 2 + 0.03), high - 0.2), tone); q.box((w * 0.2, s * (d / 2 + 0.03), high * 0.5), (w * 0.23, s * (d / 2 + 0.07), high * 0.5 + 0.14), STEEL)
    q.lathe([(0.4, high + 0.06), (0.4, high + 0.3), (0.34, high + 0.3), (0.0, high + 0.12)], "paint#4b4d4b@0.4", (w * 0.2, 0, 0), 12)


def vent(q, high=0.7): q.lathe([(0.16, 0), (0.11, 0.06), (0.11, high - 0.18), (0.24, high - 0.16), (0.2, high - 0.02), (0.0, high)], "steel#8d9091@0.4", sides=9)


def sounds(h, here, which):
    """sounds.json: panels that answer a hit with a note. `which` maps a panel name to its instrument. World position of the middle, half size and yaw."""
    out = []
    for p in h.kit.panels:
        if p.name in which: out.append({"panel": p.name, "instrument": which[p.name], "center": h.kit.world(p.center), "half": [round(v / 2, 3) for v in p.props["size"]], "yaw": round(h.kit.info["yaw"] + p.yaw, 4)})
    (here / "sounds.json").write_text(json.dumps(out, indent=1) + "\n")
