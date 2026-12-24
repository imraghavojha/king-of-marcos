"""Things of a farm school: turned plots, glasshouse walls, plants in trays and beds, stock gates, a tractor, implements.
Like rooms.py these draw on a Prop that stands on the floor with its back toward +y. Plants are leaves seen from both sides, few to a plant."""
import math

from north import BRASS, DARK, RUBBER, STEEL, WOOD, Dice, Prop, add, mul, sides_for
from rooms import BOX, sub
from kit import Facade

LEAF = ("paint#4c6a43@0.15", "paint#5d7c4c@0.15", "paint#6f8a52@0.15"); SOIL = "gravelRoof#4a3829@0.6"; GALV = "steel#9da19f@0.35"; HAY = "canvas#b89b57@0.4"; TIMBER = "planks#7a6247@0.45"


class Plot:
    """A turned piece of ground. (u, v) are metres along and to the left of its corner; its panels all draw in (u, v, height)."""

    def __init__(self, h, x, y, yaw): self.h, self.x, self.y, self.yaw, self.c, self.s, self.floors, self.roofs = h, x, y, yaw, math.cos(yaw), math.sin(yaw), [], []
    def at(self, u, v, z=0.0): return (self.x + u * self.c - v * self.s, self.y + u * self.s + v * self.c, z)
    def mesh(self, p, inside=False): return p.mesh((self.x, self.y, 0.0), inside)

    def panel(self, name, kind, build, u0, v0, z0, u1, v1, z1, storey, **more):
        size = (u1 - u0, v1 - v0, z1 - z0) if kind in ("floor", "roof") else (u1 - u0, z1 - z0, v1 - v0)
        return self.h.kit.panel(name, kind, build, self.at((u0 + u1) / 2, (v0 + v1) / 2, (z0 + z1) / 2), self.yaw, 0.0, size, storey, **more)

    def floor(self, name, u0, v0, u1, v1, z, deep, over, side=None, storey=0, build="slab", step=4.2, inside=False):
        nu, nv = max(1, math.ceil((u1 - u0) / step - 0.05)), max(1, math.ceil((v1 - v0) / step - 0.05))
        for i in range(nu):
            for j in range(nv):
                a, b, c, d = u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv, u0 + (u1 - u0) * (i + 1) / nu, v0 + (v1 - v0) * (j + 1) / nv
                p = self.panel(f"{name}.{i}.{j}", "floor", build, a, b, z - deep, c, d, z, storey); m = self.mesh(p, inside); m.quad((a, b, z), (c, b, z), (c, d, z), (a, d, z), over, (0, 0, 1)); self.floors.append((a, b, c, d, z, p))
                if side: m.box((a, b, z - deep), (c, d, z), side, "z- z+" + ("" if i == 0 else " x-") + ("" if i == nu - 1 else " x+") + ("" if j == 0 else " y-") + ("" if j == nv - 1 else " y+"))

    def prop(self, u, v, z, turn=0.0, tilt=0.0, inside=True):
        f = min(self.floors, key=lambda f: max(f[0] - u, 0, u - f[2]) + max(f[1] - v, 0, v - f[3]) + abs(f[4] - z)); return Prop(self.mesh(f[5], inside), u, v, z, turn, tilt)

    def solid(self, name, u, v, z, w, d, high, storey, fill, turn=0.0, build="woodPost", kind="parapet", set_=None, inside=True):
        x, y, _ = self.at(u, v); p = self.h.kit.panel(name, kind, build, (x, y, z + high / 2), self.yaw + turn, 0.0, (w, high, d), storey, set=set_); fill(Prop(p.mesh(None, inside), 0, 0, -high / 2)); return p

    def post(self, name, u, v, z0, z1, size=0.22, material=GALV, storey=0, foot=0.4, set_=None):
        x, y, _ = self.at(u, v); low = z0 - foot; p = self.h.kit.panel(name, "column", "steelColumn", (x, y, (low + z1) / 2), self.yaw, 0.0, (size, z1 - low, size), storey, set=set_); m = self.mesh(p); m.box((u - size / 2, v - size / 2, low), (u + size / 2, v + size / 2, z1), material, "z- z+"); return p

    def slope(self, name, quad, storey, over, under=None, step=(4.2, 4.0), thick=0.16, build="trussMetal", each=None):
        """A tilted sheet over four (u, v, z). The panels are kept, so that trusses and lamps can hang from them."""
        made = self.h.kit.slope(name, [self.at(*q) for q in quad], build, storey, over, step=step, thickness=thick, back=under or over, each=each); self.roofs += made; return made

    def hang(self, u, v, z):
        """Draws on the roof panel over a spot, upright, in building axes, in a frame at (u, v)."""
        x, y, _ = self.at(u, v); p = min(self.roofs, key=lambda p: math.dist(p.center[:2], (x, y))); return Hung(p, x, y, z, self.yaw)


class Hung(Prop):
    """A Prop on a panel that is turned and tilted: what it draws stands upright all the same."""
    def __init__(self, p, x, y, z, turn=0.0): super().__init__(p.mesh(None, True), x, y, z, turn); self.p = p
    def way(self, v): w = super().way(v); return tuple(a - b for a, b in zip(self.p.local(add(self.p.center, w)), self.p.local(self.p.center)))
    def at(self, q): return self.p.local(add(self.o, Prop.way(self, q)))


# ---- Glass.
FRAME_, WASH = "paint#e4e5dd@0.25", "paint#e9ebe2@0.3"

def glasswall(h, name, a, b, floor, eave, foot, pitch=2.7, doors=(), base="block#cfc8b6@0.45", storey=0, thick=0.16, dwarf=0.75, wash=0.0, low=None):
    """Glass on a dwarf wall, clockwise with the weather on the left. `doors` are (metres along, wide, high above the floor); `low` is where the ground hides the footing."""
    f = Facade(h.kit, name, a, b); n = max(1, round(f.length / pitch)); r = Dice(int(f.length * 7) + len(name)); made = []; low = foot if low is None else low; marks = [f.length * i / n for i in range(n + 1)]
    for at, w, _ in doors:  # a bay's edge moves away from a door
        for i in range(1, n):
            if abs(marks[i] - at) < w / 2 + 0.12: marks[i] = at + (w / 2 + 0.14) * (1 if marks[i] >= at else -1)
    for i in range(n):
        s0, s1 = marks[i], marks[i + 1]; d = next((q for q in doors if s0 <= q[0] < s1), None); hole = (d[0] - d[1] / 2, floor, d[0] + d[1] / 2, floor + d[2]) if d else None
        p = f.panel(f"{name}.{i}", s0, s1, foot, eave, "curtainWall", thick, storey, opening=hole); m = f.mesh(p); t = thick; z = floor + dwarf; parts = [(s0, s1)] if not d else [(s0, hole[0]), (hole[2], s1)]; made.append(p)
        for u0, u1 in parts:
            if u1 - u0 < 0.03: continue
            m.box((u0, -t, floor), (u1, 0, z), base, "z- z+ x- x+"); m.box((u0, -t - 0.03, z), (u1, 0.05, z + 0.05), FRAME_, "x- x+"); k = max(1, round((u1 - u0) / 0.9))
            for j in range(k):
                a0, a1 = u0 + (u1 - u0) * j / k, u0 + (u1 - u0) * (j + 1) / k; m.quad((a0, -t / 2, z), (a1, -t / 2, z), (a1, -t / 2, eave), (a0, -t / 2, eave), "glass#a9bbb4", (0, 1, 0)); m.box((a0 - 0.022, -t / 2 - 0.03, z), (a0 + 0.022, -t / 2 + 0.03, eave), FRAME_, "z- z+")
                if r() < wash: h0 = z + 0.05; h1 = h0 + (eave - h0) * r(0.35, 0.85); [m.quad((a0 + 0.03, -t / 2 + o * 0.006, h0), (a1 - 0.03, -t / 2 + o * 0.006, h0), (a1 - 0.03, -t / 2 + o * 0.006, h1 + r(-0.1, 0.1)), (a0 + 0.03, -t / 2 + o * 0.006, h1), WASH, (0, o, 0)) for o in (-1, 1)]
            m.box((u0, -t / 2 - 0.03, z + (eave - z) * 0.55), (u1, -t / 2 + 0.03, z + (eave - z) * 0.55 + 0.05), FRAME_, "x- x+")
        if low < floor: m.quad((s0, 0, low), (s1, 0, low), (s1, 0, floor), (s0, 0, floor), base, (0, 1, 0)); m.quad((s0, -t, floor - 0.5), (s1, -t, floor - 0.5), (s1, -t, floor), (s0, -t, floor), base, (0, -1, 0))
        if d:
            m.quad((hole[0], -t / 2, hole[3]), (hole[2], -t / 2, hole[3]), (hole[2], -t / 2, eave), (hole[0], -t / 2, eave), "glass#a9bbb4", (0, 1, 0))
            for u in (hole[0] - 0.05, hole[2]): m.box((u, -t, floor), (u + 0.05, 0.02, eave), FRAME_, "z-")
            m.box((hole[0], -t, hole[3]), (hole[2], 0.02, hole[3] + 0.07), FRAME_)
        for u in (s0, s1): m.box((u - 0.045, -t - 0.02, z), (u + 0.045, 0.03, eave), FRAME_, "z- z+")
        m.box((s0, -t - 0.05, eave - 0.1), (s1, 0.1, eave + 0.02), FRAME_, "x- x+")
    return f


def gable(h, name, a, b, eave, ridge, storey=1, thick=0.1, supports=None):
    """The glass triangle over a wall from a to b, in two halves, clockwise with the weather on the left."""
    f = Facade(h.kit, name, a, b); l = f.length
    for k, (s0, s1, pts) in enumerate(((0, l / 2, [(0, 0), (1, 0), (1, 1)]), (l / 2, l, [(0, 0), (1, 0), (0, 1)]))):
        w, hh = s1 - s0, ridge - eave; p = h.kit.panel(f"{name}.{k}", "wall", "curtainWall", f.point((s0 + s1) / 2, -thick / 2, (eave + ridge) / 2), f.yaw, 0.0, (w, hh, thick), storey, outline=[round(v, 4) for u, z in pts for v in ((u - 0.5) * w, (z - 0.5) * hh)], supports=supports); m = f.mesh(p)
        tri = [(s0 + u * w, -thick / 2, eave + z * hh) for u, z in pts]; m.face(tri, "glass#a9bbb4", (0, 1, 0))
        for i in range(3): p0, p1 = tri[i], tri[(i + 1) % 3]; m.beam(p0, p1, 0.07, 0.06, FRAME_, caps=False)
        for j in (1, 2): t = j / 3; top = hh * (t if k == 0 else 1 - t); m.beam((s0 + w * t, -thick / 2, eave), (s0 + w * t, -thick / 2, eave + top), 0.045, 0.05, FRAME_, up=(0, 1, 0), caps=False)


def glassroof(h, name, corners, storey=2, wash=0.6, seed=1, step=(2.7, 3.2)):
    """A tilted sheet of panes between white bars, whitewashed from below in uneven strokes."""
    r = Dice(seed)
    def each(p, cell):
        m = p.mesh(p.kit_origin if hasattr(p, "kit_origin") else tuple(corners[0])); xs, ys = [q[0] for q in cell], [q[1] for q in cell]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); n = max(1, round((x1 - x0) / 0.9))
        m.face([(q[0], q[1], -0.012) for q in cell], "glass#b4c4bd", (0, 0, -1))
        for i in range(n + 1): u = x0 + (x1 - x0) * i / n; m.box((u - 0.022, y0, -0.05), (u + 0.022, y1, 0.035), FRAME_, "y- y+")
        for v in (y0, y1): m.box((x0, v - 0.03, -0.06), (x1, v + 0.03, 0.04), FRAME_, "x- x+")
        for i in range(n):
            if r() < wash: a, c = x0 + (x1 - x0) * i / n + 0.025, x0 + (x1 - x0) * (i + 1) / n - 0.025; b, d = y0 + 0.04, y0 + 0.04 + (y1 - y0 - 0.08) * (1 if r() < 0.6 else r(0.4, 0.9)); [m.quad((a, b, o), (c, b, o), (c, d, o), (a, d, o), WASH, (0, 0, s)) for o, s in ((0.012, 1), (-0.024, -1))]
    return h.kit.slope(name, corners, "glass", storey, "glass#b4c4bd", step=step, thickness=0.08, back=None, each=each)


# ---- Plants.
def leaf(q, base, tip, wide, tone, lift=0.35):
    """One leaf that bends: two quads seen from both sides."""
    d = tuple(b - a for a, b in zip(base, tip)); l = math.hypot(d[0], d[1]) or 0.01; s = (-d[1] / l * wide / 2, d[0] / l * wide / 2, 0); mid = tuple(a + 0.55 * c for a, c in zip(base, d)); mid = (mid[0], mid[1], mid[2] + lift * math.dist(base, tip) * 0.4)
    q.sheet([base, add(mid, s), tip, add(mid, mul(s, -1))], tone, (-d[0] * d[2], -d[1] * d[2], l * l + 0.001))


def rosette(q, r=0.25, n=8, tones=LEAF, seed=1, up=0.4, wide=0.6):
    d = Dice(seed)
    for i in range(n): a = i * 2.4 + d(0, 0.5); l = r * d(0.65, 1.0); leaf(q, (0, 0, 0.02), (l * math.cos(a), l * math.sin(a), l * up * d(0.5, 1.6)), l * wide, d.pick(tones), 0.6)


def cabbage(q, r=0.22, seed=1, tone=("paint#6d8a76@0.12", "paint#7f9a80@0.12", "paint#5d7c66@0.12")): rosette(q, r, 6, tone, seed, 0.5, 0.95); q.lathe([(r * 0.3, 0.02), (r * 0.42, r * 0.45), (0.0, r * 0.8)], tone[1], sides=6)


def tufts(q, w, d, rows=3, high=0.09, tones=LEAF, seed=1, z=0.0, step=0.1):
    """Rows of seedlings as saw-toothed strips."""
    r = Dice(seed)
    for k in range(rows):
        v = -d / 2 + d * (k + 0.5) / rows; n = max(2, round(w / step)); tone = r.pick(tones)
        for i in range(n):
            if r() < 0.08: continue
            u = -w / 2 + w * i / n; h_ = high * r(0.6, 1.15); q.sheet([(u, v, z), (u + w / n * 0.95, v + r(-0.02, 0.02), z), (u + w / n * r(0.2, 0.8), v + r(-0.03, 0.03), z + h_)], tone, (0, -1, 0.3))


def tray(q, w=0.54, d=0.28, seed=1, high=0.09, tones=LEAF, bare=0.0):
    q.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 0.055), "paint#1f2022@0.3", "z- z+"); q.quad((-w / 2 + 0.01, -d / 2 + 0.01, 0.05), (w / 2 - 0.01, -d / 2 + 0.01, 0.05), (w / 2 - 0.01, d / 2 - 0.01, 0.05), (-w / 2 + 0.01, d / 2 - 0.01, 0.05), SOIL, (0, 0, 1))
    if Dice(seed)() >= bare: tufts(q, w - 0.06, d - 0.06, 3, high, tones, seed, 0.05)


def growbench(q, w, d, high=0.8, load="trays", seed=1):
    """A galvanised bench with trays or pots on it, and what is stored below."""
    r = Dice(seed); q.box((-w / 2, -d / 2, high - 0.05), (w / 2, d / 2, high), GALV); [q.box((u - 0.02, v * (d / 2 - 0.06) - 0.02, 0), (u + 0.02, v * (d / 2 - 0.06) + 0.02, high - 0.05), GALV, "z- z+") for u in [-w / 2 + 0.08 + (w - 0.16) * i / max(1, round(w / 1.8)) for i in range(max(1, round(w / 1.8)) + 1)] for v in (-1, 1)]
    if load == "trays":
        nx, ny = int(w / 0.62), int(d / 0.34)
        for i in range(nx):
            kind = r.pick(((0.05, LEAF), (0.1, LEAF), (0.14, ("paint#7c8f4e@0.15", "paint#8b9a55@0.15")), (0.09, ("paint#6a4a55@0.15", "paint#5d6a48@0.15"))))
            for j in range(ny):
                if r() < 0.12: continue
                tray(sub(q, -w / 2 + (i + 0.5) * w / nx, -d / 2 + (j + 0.5) * d / ny, high, r(-0.04, 0.04)), 0.54, 0.28, int(r(1, 9999)), kind[0], kind[1], 0.08)
    elif load == "pots":
        nx, ny = int(w / 0.34), int(d / 0.34)
        for i in range(nx):
            for j in range(ny):
                if r() < 0.2: continue
                s = sub(q, -w / 2 + (i + 0.5) * w / nx, -d / 2 + (j + 0.5) * d / ny, high, r(0, 3)); a = r(0.07, 0.11); s.lathe([(a * 0.7, 0), (a, a * 1.5), (0, a * 1.35)], r.pick(("concrete#a8664a@0.3", "paint#33302c@0.3", "concrete#a8664a@0.3")), sides=7); rosette(sub(s, 0, 0, a * 1.4), a * r(1.6, 2.4), 5, LEAF, int(r(1, 999)), r(0.6, 1.8))
    for i in range(int(w / 1.1)):
        u = -w / 2 + 0.6 + i * 1.1 + r(-0.15, 0.15); k = r()
        if k < 0.3: q.box((u - 0.27, -0.2, 0.0), (u + 0.27, 0.15, r(0.12, 0.35)), "paint#1f2022@0.3", "z-")
        elif k < 0.55: q.lathe([(0.12, 0), (0.15, 0.28), (0.13, 0.28), (0.11, 0.03)], GALV, (u, -0.05, 0), 9)


def bed(q, w, d, high=0.42, crop="cabbage", seed=1, timber=TIMBER):
    """A raised bed of planks with one crop."""
    r = Dice(seed)
    for lo, hi in (((-w / 2, -d / 2), (w / 2, -d / 2 + 0.05)), ((-w / 2, d / 2 - 0.05), (w / 2, d / 2)), ((-w / 2, -d / 2 + 0.05), (-w / 2 + 0.05, d / 2 - 0.05)), ((w / 2 - 0.05, -d / 2 + 0.05), (w / 2, d / 2 - 0.05))): q.box((*lo, 0), (*hi, high), timber, "z-")
    q.quad((-w / 2 + 0.05, -d / 2 + 0.05, high - 0.07), (w / 2 - 0.05, -d / 2 + 0.05, high - 0.07), (w / 2 - 0.05, d / 2 - 0.05, high - 0.07), (-w / 2 + 0.05, d / 2 - 0.05, high - 0.07), SOIL, (0, 0, 1)); z = high - 0.07; step = {"cabbage": 0.48, "lettuce": 0.36, "chard": 0.42, "onion": 0.24}.get(crop, 0.4)
    if crop == "onion": tufts(sub(q, 0, 0, z), w - 0.3, d - 0.2, max(2, int(d / 0.26)), 0.3, ("paint#6f8f62@0.12", "paint#83a06e@0.12"), seed, step=0.13); return
    if crop == "vine":
        for i in range(int(w / 0.6)): vine(sub(q, -w / 2 + 0.35 + i * 0.6, 0, z), 2.0, seed + i)
        return
    for i in range(int((w - 0.2) / step)):
        for j in range(max(1, int((d - 0.15) / step))):
            if r() < 0.07: continue
            s = sub(q, -w / 2 + 0.1 + step * (i + 0.5) + r(-0.03, 0.03), -d / 2 + 0.08 + (d - 0.16) * (j + 0.5) / max(1, int((d - 0.15) / step)), z, r(0, 6))
            if crop == "cabbage": cabbage(s, step * 0.5 * r(0.8, 1.05), int(r(1, 999)))
            elif crop == "chard": rosette(s, 0.3, 6, ("paint#4d6b3c@0.12", "paint#5d7c44@0.12", "paint#7a3038@0.12"), int(r(1, 999)), 1.5, 0.45)
            else: rosette(s, 0.19, 7, ("paint#8aa05a@0.12", "paint#7a9350@0.12", "paint#6e4046@0.12") if seed % 2 else ("paint#8aa05a@0.12", "paint#97ab66@0.12"), int(r(1, 999)), 0.8, 0.9)


def vine(q, high=2.0, seed=1, fruit="paint#a8402c@0.05"):
    """A tomato on its string."""
    r = Dice(seed); q.tube((0, 0, 0), (0, 0, high + 0.5), 0.012, "paint#7d8a55@0.2", 3, caps=False)
    for i in range(9): a, z = i * 2.4 + r(0, 0.6), 0.25 + high * i / 9; l = r(0.22, 0.36); leaf(q, (0, 0, z), (l * math.cos(a), l * math.sin(a), z + r(-0.12, 0.05)), 0.2, r.pick(LEAF))
    for i in range(3): a, z, t = r(0, 6), 0.4 + i * 0.45 + r(0, 0.2), r(0.035, 0.05); q.lathe([(0, 0), (t, t * 0.9), (0, t * 1.8)], fruit if r() < 0.7 else "paint#8c9a4a@0.05", (0.08 * math.cos(a), 0.08 * math.sin(a), z), 5)


def palm(q, high=2.6, n=8, seed=1, wide=0.42, tub=0.34):
    """A banana or another tall thing with big leaves in a tub."""
    r = Dice(seed); q.lathe([(tub * 0.85, 0), (tub, tub * 1.3), (tub * 0.9, tub * 1.3), (0, tub * 1.2)], "planks#75573a@0.4", sides=10); q.ring((0, 0, tub * 0.4), tub * 0.94, 0.012, DARK, sides=10, tube=3); q.tube((0, 0, tub), (0.05, 0.03, high * 0.55), 0.07, "paint#8a9060@0.3", 7, 0.045)
    for i in range(n): a, e = i * 2.4 + r(0, 0.4), r(0.5, 1.25); l = high * r(0.4, 0.55); b = (0.05, 0.03, high * r(0.42, 0.56)); t = (b[0] + l * math.cos(a) * math.cos(e), b[1] + l * math.sin(a) * math.cos(e), b[2] + l * math.sin(e) * 0.8); leaf(q, b, t, wide, r.pick(LEAF), 0.5)


def cactus(q, high=0.8, seed=1):
    r = Dice(seed); q.lathe([(0.13, 0), (0.17, 0.22), (0, 0.2)], "concrete#a8664a@0.3", sides=9); q.lathe([(0.07, 0.2), (0.1, 0.35), (0.095, 0.2 + high * 0.8), (0, 0.2 + high)], "paint#5b7552@0.25", sides=8)
    if r() < 0.7: q.tube((0.08, 0, 0.2 + high * 0.4), (0.22, 0, 0.2 + high * 0.45), 0.045, "paint#5b7552@0.25", 6); q.lathe([(0.05, 0), (0.055, high * 0.3), (0, high * 0.38)], "paint#5b7552@0.25", (0.22, 0, 0.2 + high * 0.42), 6)


# ---- Stock.
def gate(q, w=3.0, high=1.35, bars=5, tone=GALV):
    """A tubular gate along x at y = 0."""
    for u in (-w / 2 + 0.03, w / 2 - 0.03): q.tube((u, 0, 0.1), (u, 0, high), 0.03, tone, 6)
    for i in range(bars): z = 0.2 + (high - 0.23) * i / (bars - 1); q.tube((-w / 2, 0, z), (w / 2, 0, z), 0.021, tone, 5, caps=False)
    q.tube((0, 0, 0.2), (0, 0, high), 0.02, tone, 5, caps=False)


def bale(q, w=0.95, d=0.46, high=0.4, tone=HAY): q.box((-w / 2, -d / 2, 0), (w / 2, d / 2, high), tone, "z-"); [q.box((u - 0.008, -d / 2 - 0.006, 0), (u + 0.008, d / 2 + 0.006, high + 0.006), "canvas#8f5a3a@0.3", "z- x- x+") for u in (-w * 0.2, w * 0.2)]


def bales(q, nx, ny, nz, seed=1):
    """A stack in bond, a few gone from the top."""
    r = Dice(seed)
    for k in range(nz):
        for j in range(ny):
            for i in range(nx):
                if k == nz - 1 and r() < 0.4: continue
                bale(sub(q, -nx * 0.48 + 0.48 + i * 0.96 + r(-0.02, 0.02), -ny * 0.24 + 0.24 + j * 0.48 + r(-0.02, 0.02), k * 0.41, r(-0.03, 0.03)), tone=r.pick((HAY, "canvas#ad9050@0.45", "canvas#c2a765@0.4")))


def trough(q, w=2.2, d=0.55, high=0.55, water=True): q.box((-w / 2, -d / 2, 0.05), (w / 2, d / 2, high), GALV, "z- z+"); q.quad((-w / 2, -d / 2, high - 0.12), (w / 2, -d / 2, high - 0.12), (w / 2, d / 2, high - 0.12), (-w / 2, d / 2, high - 0.12), "paint#33413d@0.05" if water else HAY, (0, 0, 1)); q.box((-w / 2 - 0.02, -d / 2 - 0.02, high - 0.05), (w / 2 + 0.02, -d / 2 + 0.02, high), GALV); q.box((-w / 2 - 0.02, d / 2 - 0.02, high - 0.05), (w / 2 + 0.02, d / 2 + 0.02, high), GALV); [q.quad((s * (w / 2 - 0.01), -d / 2, high - 0.12), (s * (w / 2 - 0.01), d / 2, high - 0.12), (s * (w / 2 - 0.01), d / 2, high), (s * (w / 2 - 0.01), -d / 2, high), GALV, (-s, 0, 0)) for s in (-1, 1)]


# ---- Machines.
def wheel(q, x, y, r, w, tone, lugs=0, spokes=False):
    """A wheel that rolls along y."""
    n = 18 if r > 0.5 else 12; q.tube((x - w / 2, y, r), (x + w / 2, y, r), r, RUBBER, n)
    for s in (-1, 1): q.tube((x + s * w / 2, y, r), (x + s * (w / 2 + 0.012), y, r), r * 0.62, tone, 12); q.tube((x + s * w / 2, y, r), (x + s * (w / 2 + 0.05), y, r), r * 0.2, DARK, 8)
    for i in range(lugs): a = 2 * math.pi * i / lugs; o = (x + (w * 0.24 if i % 2 else -w * 0.24), y + r * math.cos(a), r + r * math.sin(a)); q.beam((o[0] - w * 0.24, o[1], o[2]), (o[0] + w * 0.24, o[1] - 0.08 * math.sin(a), o[2] + 0.08 * math.cos(a)), 0.05, 0.05, RUBBER, up=(0, math.cos(a), math.sin(a)))


def tractor(q, tone="paint#8c2f24@0.35", rim="paint#d8c9a0@0.35", hood=True):
    """A field tractor of the seventies, its nose toward -y: 2.1 wide, 3.7 long. Without `hood` the engine lies open."""
    for s in (-1, 1): wheel(q, s * 0.8, 0.95, 0.78, 0.42, rim, 18); wheel(q, s * 0.68, -1.25, 0.43, 0.24, rim, 10)
    iron = "paint#3b3a37@0.5"; q.box((-0.2, -1.5, 0.45), (0.2, 1.1, 0.82), iron); q.tube((-0.62, 0.95, 0.78), (0.62, 0.95, 0.78), 0.14, iron, 8, caps=False); q.beam((-0.62, -1.25, 0.43), (0.62, -1.25, 0.43), 0.1, 0.1, iron)
    if hood:
        q.box((-0.29, -1.72, 0.82), (0.29, 0.12, 1.34), tone, "z- z+ y-"); q.quad((-0.29, -1.72, 1.34), (0.29, -1.72, 1.34), (0.29, 0.12, 1.42), (-0.29, 0.12, 1.42), tone, (0, 0, 1)); q.box((-0.25, -1.735, 0.86), (0.25, -1.72, 1.3), DARK); [q.box((-0.25, -1.75, 0.9 + i * 0.08), (0.25, -1.73, 0.93 + i * 0.08), rim, "y+") for i in range(5)]
        for s in (-1, 1): q.box((s * 0.29, -1.5, 1.02), (s * 0.3, -0.1, 1.1), rim); q.tube((s * 0.4, -1.55, 1.15), (s * 0.4, -1.68, 1.15), 0.085, "paint#f0ead6@0.05", 9); q.box((s * 0.28, -1.52, 1.12), (s * 0.42, -1.46, 1.18), iron)
    else:
        q.box((-0.17, -1.3, 0.82), (0.17, -0.1, 1.2), "paint#7d2a20@0.6"); q.box((-0.12, -1.25, 1.2), (0.12, -0.15, 1.3), iron); q.box((-0.27, -1.7, 0.82), (0.27, -1.58, 1.32), iron); [q.tube((0.17, -1.15 + i * 0.3, 1.1), (0.3, -1.15 + i * 0.3, 1.02), 0.03, "steel#80512f@0.5", 6) for i in range(4)]; q.beam((0.31, -1.2, 1.02), (0.31, -0.2, 1.02), 0.07, 0.07, "steel#80512f@0.5"); q.ring((0, -1.5, 1.05), 0.2, 0.012, STEEL, (0, 1, 0), 10); [q.beam((-0.18, -1.5, 1.05), (0.18, -1.5, 1.05), 0.05, 0.01, STEEL), q.beam((0, -1.5, 0.87), (0, -1.5, 1.23), 0.05, 0.01, STEEL, up=(0, 1, 0))]; q.tube((-0.17, -0.9, 0.95), (-0.27, -0.9, 0.95), 0.07, BRASS, 8)
    q.tube((0.2, -0.75, 1.3), (0.2, -0.75, 2.15), 0.032, "steel#80512f@0.5", 7); q.tube((0.2, -0.75, 1.5), (0.2, -0.75, 1.9), 0.055, DARK, 8)
    q.box((-0.27, 0.12, 0.8), (0.27, 0.22, 1.45), iron); q.box((-0.22, 0.225, 1.2), (0.22, 0.235, 1.4), "paint#c9c2ac@0.1", "y-"); q.tube((0, 0.22, 1.35), (0, 0.5, 1.5), 0.018, iron, 5); q.ring((0, 0.52, 1.52), 0.2, 0.017, DARK, (0, 0.5, 0.86), 12)
    q.box((-0.5, 0.15, 0.62), (0.5, 0.65, 0.66), iron); q.box((-0.22, 0.78, 0.98), (0.22, 1.18, 1.08), "canvas#3b332b@0.4"); q.box((-0.22, 1.14, 1.08), (0.22, 1.22, 1.38), "canvas#3b332b@0.4"); q.box((-0.1, 0.85, 0.8), (0.1, 1.1, 0.98), iron)
    for s in (-1, 1):
        pts = [(0.42 * 0 + 0.95 + 0.86 * math.cos(a), 0.78 + 0.86 * math.sin(a)) for a in (2.9, 2.3, 1.75, 1.2, 0.65)]
        for (y0, z0), (y1, z1) in zip(pts, pts[1:]): q.sheet([(s * 0.56, y0, z0), (s * 1.0, y0, z0), (s * 1.0, y1, z1), (s * 0.56, y1, z1)], tone, (0, (y0 + y1) / 2 - 0.95, (z0 + z1) / 2 - 0.78))
        q.face([(s * 0.56, y, z) for y, z in pts] + [(s * 0.56, 1.5, 0.95), (s * 0.56, 0.35, 0.95)], tone, (-s, 0, 0)); q.beam((s * 0.5, 1.25, 0.8), (s * 0.5, 1.3, 2.2), 0.06, 0.06, iron, up=(1, 0, 0)); q.beam((s * 0.3, 1.2, 0.55), (s * 0.36, 1.85, 0.45), 0.05, 0.05, iron)
    q.beam((-0.53, 1.3, 2.2), (0.53, 1.3, 2.2), 0.06, 0.06, iron); q.beam((0, 1.1, 0.5), (0, 1.9, 0.42), 0.12, 0.05, iron); q.box((-0.18, 1.75, 0.55), (0.18, 1.78, 0.8), "paint#c8762c@0.2")


def discs(q, w=2.3, tone="paint#a5762f@0.45"):
    """A disc harrow, two gangs under a frame."""
    q.beam((-w / 2, -0.5, 0.62), (w / 2, -0.5, 0.62), 0.09, 0.09, tone); q.beam((-w / 2, 0.5, 0.62), (w / 2, 0.5, 0.62), 0.09, 0.09, tone); [q.beam((u, -0.5, 0.62), (u, 0.5, 0.62), 0.08, 0.08, tone) for u in (-0.6, 0.6)]; q.beam((0, 0.5, 0.62), (0, -1.3, 0.55), 0.09, 0.09, tone)
    for v, k in ((-0.5, 0.16), (0.5, -0.16)):
        for i in range(8): u = -w / 2 + 0.14 + i * (w - 0.28) / 7; o = v + k * abs(u); q.tube((u - 0.012, o, 0.26), (u + 0.012, o + 0.01, 0.26), 0.26, "steel#8d8a80@0.45", 12)
        for s in (-1, 1): q.beam((s * 0.08, v + k * 0.08, 0.26), (s * w / 2, v + k * w / 2, 0.26), 0.04, 0.04, DARK); q.beam((s * 0.6, v, 0.62), (s * 0.6, v + k * 0.6, 0.26), 0.05, 0.05, tone)


def drill(q, w=2.6, tone="paint#3f5d46@0.4"):
    """A seed drill: a long hopper with a lid ajar, tubes down to the coulters, two wheels."""
    q.face([(-w / 2, -0.35, 1.15), (w / 2, -0.35, 1.15), (w / 2, -0.12, 0.7), (-w / 2, -0.12, 0.7)], tone, (0, -1, -0.4)); q.face([(-w / 2, 0.35, 1.15), (w / 2, 0.35, 1.15), (w / 2, 0.12, 0.7), (-w / 2, 0.12, 0.7)], tone, (0, 1, -0.4)); [q.face([(s * w / 2, -0.35, 1.15), (s * w / 2, 0.35, 1.15), (s * w / 2, 0.12, 0.7), (s * w / 2, -0.12, 0.7)], tone, (s, 0, 0)) for s in (-1, 1)]
    q.sheet([(-w / 2, 0.36, 1.17), (w / 2, 0.36, 1.17), (w / 2, 0.55, 1.75), (-w / 2, 0.55, 1.75)], tone, (0, -1, 0.3)); q.quad((-w / 2, -0.33, 1.08), (w / 2, -0.33, 1.08), (w / 2, 0.33, 1.08), (-w / 2, 0.33, 1.08), "canvas#b59a5b@0.4", (0, 0, 1)); q.text("COUNTY SEED", (0, -0.24, 0.93), 0.13, "paint#d9cfae@0.3", fit=w * 0.6)
    for i in range(10): u = -w / 2 + 0.16 + i * (w - 0.32) / 9; q.tube((u, 0, 0.7), (u, 0.3, 0.2), 0.022, RUBBER, 5, caps=False); q.tube((u - 0.01, 0.34, 0.18), (u + 0.01, 0.34, 0.18), 0.17, "steel#8d8a80@0.45", 9)
    q.beam((-w / 2, 0, 0.55), (w / 2, 0, 0.55), 0.09, 0.09, DARK); [wheel(q, s * (w / 2 + 0.14), 0, 0.42, 0.14, "paint#c9b27a@0.4") for s in (-1, 1)]; q.beam((0, 0, 0.55), (0, -1.4, 0.45), 0.09, 0.09, DARK)


def barrow(q, tone="paint#4d6a58@0.4", load=SOIL):
    """A wheelbarrow, wheel toward -y."""
    top, low = [(-0.3, -0.45, 0.62), (0.3, -0.45, 0.62), (0.34, 0.35, 0.68), (-0.34, 0.35, 0.68)], [(-0.18, -0.25, 0.32), (0.18, -0.25, 0.32), (0.2, 0.2, 0.34), (-0.2, 0.2, 0.34)]
    for i in range(4): j = (i + 1) % 4; q.sheet([top[i], top[j], low[j], low[i]], tone, ((top[i][0] + top[j][0]) / 2, (top[i][1] + top[j][1]) / 2, -0.2))
    q.face([(x * 0.9, y * 0.9, z - 0.08) for x, y, z in top], load, (0, 0, 1)); q.tube((-0.05, -0.62, 0.19), (0.05, -0.62, 0.19), 0.19, RUBBER, 11); [(q.beam((s * 0.08, -0.62, 0.2), (s * 0.27, 0.95, 0.62), 0.035, 0.035, WOOD), q.beam((s * 0.2, 0.25, 0.4), (s * 0.24, 0.35, 0.0), 0.03, 0.03, STEEL, up=(0, 1, 0))) for s in (-1, 1)]


def siege_cart(q):
    """What the tractor pulls: a timber wagon with a counterweight arm, 2.1 wide and 4.2 long, its drawbar toward -y."""
    oak, dark = "planks#6b4e33@0.45", "planks#4e3a28@0.5"; q.box((-0.85, -2.0, 0.72), (0.85, 2.0, 0.86), oak); [q.box((s * 0.75 - 0.09, -2.1, 0.52), (s * 0.75 + 0.09, 2.1, 0.72), dark) for s in (-1, 1)]; [wheel(q, s * 0.98, v, 0.48, 0.13, "planks#5b4128@0.5") for s in (-1, 1) for v in (-1.4, 1.4)]
    for v in (-1.4, 1.4): q.beam((-0.95, v, 0.48), (0.95, v, 0.48), 0.12, 0.12, dark)
    q.beam((0, -2.0, 0.6), (0, -3.1, 0.45), 0.12, 0.1, dark)
    for s in (-1, 1): q.beam((s * 0.6, -0.9, 0.86), (s * 0.5, 0, 2.6), 0.14, 0.14, oak, up=(1, 0, 0)); q.beam((s * 0.6, 0.9, 0.86), (s * 0.5, 0, 2.6), 0.14, 0.14, oak, up=(1, 0, 0)); q.beam((s * 0.56, -0.5, 1.62), (s * 0.56, 0.5, 1.62), 0.1, 0.1, dark)
    q.tube((-0.62, 0, 2.62), (0.62, 0, 2.62), 0.06, "steel#5a5650@0.5", 8); q.beam((0, -0.95, 3.15), (0, 2.1, 1.3), 0.15, 0.18, oak); q.box((-0.36, -1.35, 2.3), (0.36, -0.7, 3.0), dark); [q.box((-0.38, -1.37, z), (0.38, -0.68, z + 0.05), "steel#5a5650@0.5") for z in (2.42, 2.84)]; q.tube((0, 2.1, 1.3), (0, 1.6, 0.95), 0.02, "canvas#a08a5f@0.4", 4); [q.lathe([(0, 0), (0.17, 0.12), (0.13, 0.28), (0, 0.32)], "fieldstone#8f8a7e@0.4", (u, v, 0.86), 7) for u, v in ((-0.4, 1.5), (0.0, 1.62), (0.38, 1.45), (-0.2, 1.2))]
