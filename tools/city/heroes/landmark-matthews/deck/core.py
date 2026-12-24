"""Multi-storey car parks: decks, ramps, columns, guards and the outer skin. Shared by the five `landmark-*` car parks; each has its own model.py.

Axes are the model's: ramps climb along y, bays lie side by side along x, z is up. A garage has column lines (`xs`), a grid (`ys`) and levels (`Z`).
Every piece of deck hangs on the four columns round it (`need` 0.6): it stays when one goes and falls when two do. Columns stand on columns.
So decks come down bay by bay, and a ramp falls behind whoever shoots its columns away.
"""
import json
import math
import sys
from pathlib import Path

_heroes = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(_heroes / "science-kit"), str(_heroes / "quad-kit")]
import lab  # noqa: E402,F401
from halls import Hall  # noqa: E402
from kit import Facade, area2, dot, mul, newell, unit  # noqa: E402,F401

SLAB, BEAM = 0.24, 0.42  # deck, and the beams under it
LAP = 0.01  # the collision of neighbouring pieces overlaps: the city file rounds positions to a millimetre, and a wheel in such a crack finds no floor
FLOOR, UNDER, EDGE = "concrete#99958b@0.3", "concrete#a5a197@0.2", "concrete#b0aa9d@0.25"
STEEL, IRON, GALV, YELLOW, WHITE, BLACK = "steel#9a9ea0@0.3", "paint#33363a@0.3", "steel#a3a8ab@0.25", "paint#d8a820@0.35", "paint#d9d8d0@0.35", "paint#222326@0.3"


def roll(*key):
    """The same number between 0 and 1 for the same key, on every machine."""
    n = 2166136261
    for b in "|".join(map(str, key)).encode(): n = (n ^ b) * 16777619 & 0xFFFFFFFF
    n ^= n >> 15; n = n * 2246822519 & 0xFFFFFFFF; n ^= n >> 13; n = n * 3266489917 & 0xFFFFFFFF; n ^= n >> 16
    return n / 4294967296


def inside(ring, x, y):
    odd = False
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: odd = not odd
    return odd


def minus(rects, hole):
    """Rectangles less a rectangle."""
    out, (hx0, hy0, hx1, hy1) = [], hole
    for x0, y0, x1, y1 in rects:
        if hx1 <= x0 + 1e-4 or hx0 >= x1 - 1e-4 or hy1 <= y0 + 1e-4 or hy0 >= y1 - 1e-4: out.append((x0, y0, x1, y1)); continue
        a, b = max(x0, hx0), min(x1, hx1)
        for r in ((x0, y0, a, y1), (b, y0, x1, y1), (a, y0, b, max(y0, hy0)), (a, min(y1, hy1), b, y1)):
            if r[2] - r[0] > 0.02 and r[3] - r[1] > 0.02: out.append(r)
    return out


class Sloped:
    """The mesh of a tilted panel that takes points in building axes, like the mesh of a level one."""

    def __init__(self, panel, inside_): self.p, self.m, self.o = panel, panel.mesh(None, inside_), panel.local((0, 0, 0))
    def way(self, v):
        q = self.p.local(v); return tuple(q[i] - self.o[i] for i in range(3))
    def face(self, pts, material, toward=None, normals=None): self.m.face([self.p.local(q) for q in pts], material, self.way(toward) if toward else None)
    def quad(self, a, b, c, d, material, toward=None): self.face([a, b, c, d], material, toward)
    def beam(self, a, b, w, h, material, up=(0, 0, 1), caps=True): self.m.beam(self.p.local(a), self.p.local(b), w, h, material, self.way(up), caps)
    def tube(self, a, b, r, material, sides=8, r2=None, caps=True): self.m.tube(self.p.local(a), self.p.local(b), r, material, sides, r2, caps)
    def text(self, words, at, height, material, depth=0.01, right=(1, 0, 0), up=(0, 0, 1), **more): return self.m.text(words, self.p.local(at), height, material, depth, self.way(right), self.way(up), **more)
    def box(self, low, high, material, skip=""):
        (x0, y0, z0), (x1, y1, z1) = low, high; skip = skip.split(); P = lambda x, y, z: (x, y, z)
        for name, pts, n in (("x-", ((x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)), (-1, 0, 0)), ("x+", ((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)), (1, 0, 0)), ("y-", ((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)), (0, -1, 0)),
                             ("y+", ((x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)), (0, 1, 0)), ("z-", ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)), (0, 0, -1)), ("z+", ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)), (0, 0, 1))):
            if name not in skip: self.face([P(*q) for q in pts], material, n)


class Piece:
    """One panel of deck or ramp: where it lies, how high it is at a point, and its two meshes in building axes."""

    def __init__(self, panel, rect, z, level): self.panel, self.rect, self.z, self.level, self.name = panel, rect, z, level, panel.name
    def gap(self, x, y): x0, y0, x1, y1 = self.rect; return math.hypot(max(x0 - x, 0, x - x1), max(y0 - y, 0, y - y1))
    def mesh(self, shown=False): return Sloped(self.panel, not shown) if self.panel.tilt or self.panel.yaw else self.panel.mesh((0, 0, 0), not shown)


class Garage:
    def __init__(self, folder, Z, xs, ys, colour, strips=3, halves=2, base=None, name=""):
        self.here = Path(folder).resolve(); self.hall = Hall(folder); self.kit, self.room = self.hall.kit, self.hall.inside
        self.Z, self.xs, self.ys, self.colour, self.strips, self.halves, self.label = Z, xs, ys, colour, strips, halves, name
        self.decks, self.slopes, self.carry, self.runs = {k: [] for k in range(len(Z))}, {k: [] for k in range(-1, len(Z) + 1)}, {k: [] for k in range(-1, len(Z) + 1)}, []
        self.base = base if base is not None else self.kit.info["groundMin"] - self.kit.info["origin"][1] - 0.1
        self._survey(); self.n = 0; self.drives, self.walks, self.falls, self.cars, self.wells = {}, {}, {}, [], {k: [] for k in range(len(Z) + 1)}

    # The ground as surveyed.
    def _survey(self):
        L = json.loads((self.here / "land.json").read_text()); (ox, oy, oz), yaw = self.kit.info["origin"], self.kit.info["yaw"]; c, s = math.cos(yaw), math.sin(yaw); rows = L["rows"]
        def land(x, y):
            u, v = (x * c - y * s + ox - L["x"]) / L["step"], (-x * s - y * c + oz - L["z"]) / L["step"]; i, j = int(u), int(v); u -= i; v -= j
            a, b, d, e = (rows[q][p] / 100 - oy for p, q in ((i, j), (i + 1, j), (i, j + 1), (i + 1, j + 1)))
            return a + (b - a) * u + (d - a) * v if u + v < 1 else e + (d - e) * (1 - u) + (b - e) * (1 - v)
        self.land = land

    def id(self, name):
        self.n += 1; return f"{name}.{self.n}"

    # What carries what.
    def under(self, k, x, y, most=4, reach=9.6):
        """The names of what stands on level k and carries a point above it, the nearest first, at most one in each direction."""
        near = sorted((math.dist((x, y), q[:2]), i) for i, q in enumerate(self.carry[k]) if math.dist((x, y), q[:2]) < reach); out, seen = [], set()
        for d, i in near:
            px, py, name = self.carry[k][i]; way = (px > x, py > y) if d > 0.3 else None
            if way in seen: continue
            seen.add(way); out.append(name)
            if len(out) == most: break
        return out

    def piece(self, k, x, y, ramp=False):
        """The deck (or ramp that starts at level k) under a point."""
        row = self.slopes[k] if ramp else self.decks[k]; return min(row, key=lambda q: q.gap(x, y))

    def surface(self, k, x, y):
        """Deck k, or the ramp from k to k+1 where no deck lies."""
        a = min(self.decks[k], key=lambda q: q.gap(x, y)); b = min(self.slopes[k], key=lambda q: q.gap(x, y), default=None)
        return b if b and b.gap(x, y) < a.gap(x, y) else a

    def height(self, k, x, y): return self.surface(k, x, y).z(x, y)

    # Decks.
    def deck(self, k, rects, holes=(), over=FLOOR, grade=False, reach=None):
        """Level k over some rectangles, cut along the strips of each bay and half the grid. `grade`: it lies on the ground."""
        z = self.Z[k]; xs, ys = self.cuts_x(), self.cuts_y(); self.wells[k] += list(holes)
        for x0, y0, x1, y1 in rects:
            X = [x0] + [x for x in xs if x0 + 0.6 < x < x1 - 0.6] + [x1]; Y = [y0] + [y for y in ys if y0 + 0.6 < y < y1 - 0.6] + [y1]
            for a, b in zip(X, X[1:]):
                for c, d in zip(Y, Y[1:]):
                    parts = [(a, c, b, d)]
                    for h in holes: parts = minus(parts, h)
                    for r in parts: self._flat(k, r, z, over, grade, (x0, y0, x1, y1), holes, reach)

    def cuts_x(self): return sorted({round(a + (b - a) * i / n, 4) for j, (a, b) in enumerate(zip(self.xs, self.xs[1:])) for n in [self.strips if isinstance(self.strips, int) else self.strips[j]] for i in range(n + 1)})
    def cuts_y(self): return sorted({round(a + (b - a) * i / self.halves, 4) for a, b in zip(self.ys, self.ys[1:]) for i in range(self.halves + 1)})

    def _flat(self, k, r, z, over, grade, whole, holes, reach):
        x0, y0, x1, y1 = r; c = ((x0 + x1) / 2, (y0 + y1) / 2); held = self.under(k - 1, *c, reach=reach or 13.5)
        if not held: raise ValueError(f"nothing carries deck {k} at {c}")
        p = self.kit.slab(self.id(f"d{k}"), x0, y0, x1, y1, z, SLAB, "slab", 0 if grade else k, over, None if grade else UNDER, inside=False, supports=",".join(held), need=0.6 if len(held) > 2 else 0.5)
        p.props["size"][:2] = [round(v + LAP, 4) for v in p.props["size"][:2]]
        q = Piece(p, r, lambda x, y: z, k); self.decks[k].append(q); self.room.floors.append((*r, z, p)); m = p.mesh((0, 0, 0)); lo = z - SLAB
        if not grade:
            for y in self.ys:  # beams across the bays; the last row carries the one at its end
                if y0 - 0.01 <= y < y1 - 0.2 or (abs(y - y1) < 0.01 and abs(y1 - whole[3]) < 0.01):
                    a, b = max(y - 0.2, whole[1]), min(y + 0.2, whole[3]); m.quad((x0, a, lo - BEAM), (x1, a, lo - BEAM), (x1, b, lo - BEAM), (x0, b, lo - BEAM), UNDER, (0, 0, -1)); m.quad((x0, a, lo - BEAM), (x1, a, lo - BEAM), (x1, a, lo), (x0, a, lo), UNDER, (0, -1, 0)); m.quad((x0, b, lo - BEAM), (x1, b, lo - BEAM), (x1, b, lo), (x0, b, lo), UNDER, (0, 1, 0))
            if self.ribs: self._ribs(p.mesh((0, 0, 0), True), x0, x1, y0, y1, lambda y: lo)
        for ax, ay, bx, by, n in ((x0, y0, x1, y0, (0, -1)), (x1, y0, x1, y1, (1, 0)), (x1, y1, x0, y1, (0, 1)), (x0, y1, x0, y0, (-1, 0))):  # the raw edge, with its beam
            free = (n[0] and abs(ax - (whole[2] if n[0] > 0 else whole[0])) < 0.01) or (n[1] and abs(ay - (whole[3] if n[1] > 0 else whole[1])) < 0.01)
            hole = any((n[0] and h[1] - 0.02 <= min(ay, by) and max(ay, by) <= h[3] + 0.02 and abs(ax - (h[0] if n[0] > 0 else h[2])) < 0.02) or (n[1] and h[0] - 0.02 <= min(ax, bx) and max(ax, bx) <= h[2] + 0.02 and abs(ay - (h[1] if n[1] > 0 else h[3])) < 0.02) for h in holes)
            if not (free or hole): continue
            deep = lo if hole or grade else lo - BEAM; m.quad((ax, ay, deep), (bx, by, deep), (bx, by, z), (ax, ay, z), EDGE, (*n, 0))
            if deep < lo: i = -0.3; m.quad((ax, ay, deep), (bx, by, deep), (bx + n[0] * i, by + n[1] * i, deep), (ax + n[0] * i, ay + n[1] * i, deep), UNDER, (0, 0, -1)); m.quad((ax + n[0] * i, ay + n[1] * i, deep), (bx + n[0] * i, by + n[1] * i, deep), (bx + n[0] * i, by + n[1] * i, lo), (ax + n[0] * i, ay + n[1] * i, lo), UNDER, (-n[0], -n[1], 0))

    ribs = True

    def _ribs(self, m, x0, x1, y0, y1, low):
        """The deck is cast on ribs that run from beam to beam line across the bay, some 1.3 m apart: seen from below only."""
        grid = sorted({v for a, b in zip(self.ys, self.ys[1:]) for v in (a + (b - a) * i / 6 for i in range(1, 6))})
        for y in grid:
            if y0 + 0.1 < y < y1 - 0.1 or abs(y - y0) < 0.02:
                a, b, d = max(y0, y - 0.07), y + 0.07, 0.27; m.face([(x0, a, low(a) - d), (x1, a, low(a) - d), (x1, b, low(b) - d), (x0, b, low(b) - d)], UNDER, (0, 0, -1))
                for v, n in ((a, -1), (b, 1)): m.face([(x0, v, low(v) - d), (x1, v, low(v) - d), (x1, v, low(v)), (x0, v, low(v))], UNDER, (0, n, 0))

    def tilted(self, name, corners, thickness, build, storey, kind="floor", **props):
        """One panel through three or more points of a plane, any slope."""
        n = unit(newell(list(corners)))
        if n[2] < 0: n = mul(n, -1)
        flat = math.hypot(n[0], n[1]); down = (n[0] / flat, n[1] / flat) if flat > 1e-6 else (0.0, 1.0)
        yaw, tilt = math.atan2(down[1], down[0]) - math.pi / 2, math.acos(max(-1, min(1, n[2])))
        x, y = (math.cos(yaw), math.sin(yaw), 0.0), (down[0] * math.cos(tilt), down[1] * math.cos(tilt), -math.sin(tilt)); o = corners[0]
        poly = [(dot([c[i] - o[i] for i in range(3)], x), dot([c[i] - o[i] for i in range(3)], y)) for c in corners]
        if area2(poly) < 0: poly = poly[::-1]
        u0, u1, v0, v1 = min(p[0] for p in poly), max(p[0] for p in poly), min(p[1] for p in poly), max(p[1] for p in poly); mu, mv = (u0 + u1) / 2, (v0 + v1) / 2
        centre = tuple(o[i] + x[i] * mu + y[i] * mv - n[i] * thickness / 2 for i in range(3)); square = len(poly) == 4 and abs(abs(area2(poly)) - (u1 - u0) * (v1 - v0)) < 1e-3
        return self.kit.panel(name, kind, build, centre, yaw, tilt, (u1 - u0, v1 - v0, thickness), storey, outline=None if square else [round(v, 4) for q in poly for v in (q[0] - mu, q[1] - mv)], **props)

    def ramp(self, k, x0, x1, profile, over=FLOOR, grade=False, strips=None):
        """A sloping deck from level k up to k+1. `profile` is [(y, z), ...]; every stretch becomes one row of panels."""
        n = strips or self.strips; X = [x0 + (x1 - x0) * i / n for i in range(n + 1)]; up = profile[-1][0] > profile[0][0]; self.runs.append((k, x0, x1, profile)); storey = 0 if grade else k
        for (ya, za), (yb, zb) in zip(profile, profile[1:]):
            grid = [y for y in self.ys if min(ya, yb) - 0.01 <= y < max(ya, yb) - 0.2 or abs(y - max(ya, yb)) < 0.01 and abs(y - max(p[0] for p in profile)) < 0.01]
            for a, b in zip(X, X[1:]):
                c = [(a, ya, za), (b, ya, za), (b, yb, zb), (a, yb, zb)]; mid = ((a + b) / 2, (ya + yb) / 2); held = self.under(k, *mid, reach=13.5) if not grade else self.under(k - 1, *mid, reach=13.5) or self.under(k, *mid, reach=13.5)
                p = self.tilted(self.id(f"r{k}"), c, SLAB, "slab", storey, supports=",".join(held), need=0.6 if len(held) > 2 else 0.5); z = lambda x, y, ya=ya, za=za, yb=yb, zb=zb: za + (zb - za) * (y - ya) / (yb - ya)
                p.props["size"][:2] = [round(v + LAP, 4) for v in p.props["size"][:2]]
                q = Piece(p, (a, min(ya, yb), b, max(ya, yb)), z, k); self.slopes[k].append(q); m = q.mesh(True); m.face(c, over, (0, 0, 1))
                if grade: continue
                m.face([(x, y, h - SLAB) for x, y, h in c], UNDER, (0, 0, -1))
                if self.ribs: self._ribs(q.mesh(), a, b, *sorted((ya, yb)), lambda y, z=z: z(0, y) - SLAB)
                for y in grid:
                    e, f = max(y - 0.2, min(p_[0] for p_ in profile)), min(y + 0.2, max(p_[0] for p_ in profile)); h = lambda v: z(0, v) - SLAB; d = h(y) - BEAM
                    m.face([(a, e, d), (b, e, d), (b, f, d), (a, f, d)], UNDER, (0, 0, -1)); m.face([(a, e, d), (b, e, d), (b, e, h(e)), (a, e, h(e))], UNDER, (0, -1, 0)); m.face([(a, f, d), (b, f, d), (b, f, h(f)), (a, f, h(f))], UNDER, (0, 1, 0))
                for x, s in ((x0, -1), (x1, 1)):
                    if (s < 0 and a == x0) or (s > 0 and b == x1): m.face([(x, ya, za - SLAB - 0.2), (x, yb, zb - SLAB - 0.2), (x, yb, zb), (x, ya, za)], EDGE, (s, 0, 0)); m.face([(x, ya, za - SLAB - 0.2), (x, yb, zb - SLAB - 0.2), (x - s * 0.25, yb, zb - SLAB - 0.2), (x - s * 0.25, ya, za - SLAB - 0.2)], UNDER, (0, 0, -1))

    # Columns.
    def footing(self, k, x, y, size=(1.2, 1.2), top=None):
        """Under the ground, below what stands on level k. Never drawn."""
        top = self.Z[k] - SLAB if top is None else top; h = top - self.base; name = self.id("foot")
        self.kit.panel(name, "column", "concrete", (x, y, self.base + h / 2), 0, 0, (size[0], h, size[1]), 0, health=4000); self.carry[k - 1].append((x, y, name)); return name

    def column(self, k, x, y, w=0.5, d=0.7, top=None):
        """From deck k up to the next. It stands on the column below, or on a footing."""
        z0, z1 = self.Z[k], (self.Z[k + 1] if top is None else top) - SLAB; below = [n for a, b, n in self.carry[k - 1] if math.dist((a, b), (x, y)) < 0.6]; below = below[0] if below else self.footing(k, x, y)
        name = self.id(f"c{k}"); p = self.kit.panel(name, "column", "concrete", (x, y, (z0 + z1) / 2), 0, 0, (w, z1 - z0, d), k, supports=below); p.at = (k, x, y, w, d)
        p.mesh((0, 0, 0)).box((x - w / 2, y - d / 2, z0 - SLAB), (x + w / 2, y + d / 2, z1), EDGE, "z- z+"); self.carry[k].append((x, y, name)); self.columns = getattr(self, "columns", []) + [p]; return p

    # Outer skin and guards.
    def spandrel(self, k, a, b, face, back=EDGE, high=1.07, low=None, skip=(), step=None, name="s"):
        """A band of wall along the edge of deck k, from a to b with outdoors on the left, one panel per grid bay. `skip` are stretches (metres from a) left open."""
        f = Facade(self.kit, self.id(name), a, b); z = self.Z[k]; low = SLAB + BEAM if low is None else low; along = [abs((v - a[1]) if abs(f.dir[1]) > 0.5 else (v - a[0])) for v in (self.ys if abs(f.dir[1]) > 0.5 else self.xs) if min(a[abs(f.dir[1]) > 0.5], b[abs(f.dir[1]) > 0.5]) + 1.2 < v < max(a[abs(f.dir[1]) > 0.5], b[abs(f.dir[1]) > 0.5]) - 1.2]
        marks = sorted({0.0, f.length, *along, *[v for s in skip for v in s]}); fine = []
        for p, q in zip(marks, marks[1:]): n = max(1, round((q - p) / (step or 8.0))); fine += [(p + (q - p) * i / n, p + (q - p) * (i + 1) / n) for i in range(n)]
        made = []
        for s0, s1 in fine:
            if s1 - s0 < 0.05 or any(u - 0.01 <= s0 and s1 <= v + 0.01 for u, v in skip): continue
            held = [min(self.decks[k], key=lambda q: q.gap(*f.point(s, -0.3)[:2])).name for s in (s0 + 0.3, s1 - 0.3)]
            p = f.panel(self.id(f"{name}{k}"), s0, s1, z - low, z + high, "concrete", 0.2, k, supports=",".join(dict.fromkeys(held)), need=0.5); m = f.mesh(p); made.append((p, m, s0, s1))
            u, v = s0 + 0.012, s1 - 0.012; m.upright([(u, z - low), (v, z - low), (v, z + high), (u, z + high)], 0, face); m.upright([(s0, z - low), (s1, z - low), (s1, z + high), (s0, z + high)], -0.2, back, -1); m.quad((s0, 0, z + high), (s1, 0, z + high), (s1, -0.2, z + high), (s0, -0.2, z + high), face, (0, 0, 1)); m.quad((s0, 0, z - low), (s1, 0, z - low), (s1, -0.2, z - low), (s0, -0.2, z - low), back, (0, 0, -1))
            for e, d in ((s0, -1), (s1, 1)): m.quad((e, 0, z - low), (e, -0.2, z - low), (e, -0.2, z + high), (e, 0, z + high), back, (d, 0, 0))
            for h in (z - 0.12, z + high - 0.22): m.upright([(u, h), (v, h), (v, h + 0.035), (u, h + 0.035)], 0.002, "concrete#6d675c@0.4")  # two grooves cast in the face
        return f, made

    def wall(self, name, a, b, z0, z1, storey, face="concrete#9d988c@0.3", back=None, thick=0.24, held=None, step=5.5, build="concrete", shown=True, tops=None, openings=()):
        """A wall with outdoors on the left, in panels. `z0`, `z1` may be functions of the metres along it: then the panels have sloping edges. `openings`: (s0, z0, s1, z1)."""
        f = Facade(self.kit, self.id(name), a, b); lo, hi = (z0 if callable(z0) else lambda s: z0), (z1 if callable(z1) else lambda s: z1); back = back or face; made = []
        marks = sorted({0.0, f.length, *[v for o in openings for v in (o[0] - 0.35, o[2] + 0.35) if 0 < v < f.length]}); fine = []
        for p, q in zip(marks, marks[1:]): n = 1 if any(o[0] >= p and o[2] <= q for o in openings) else max(1, math.ceil((q - p) / step - 0.05)); fine += [(p + (q - p) * i / n, p + (q - p) * (i + 1) / n) for i in range(n)]
        for s0, s1 in fine:
            if s1 - s0 < 0.05: continue
            c = (s0 + s1) / 2; pts = [(s0, lo(s0)), (s1, lo(s1)), (s1, hi(s1)), (s0, hi(s0))]; bottom, top = min(p[1] for p in pts), max(p[1] for p in pts); h = (bottom + top) / 2
            if top - bottom < 0.06: continue
            shape = None if abs(lo(s0) - lo(s1)) + abs(hi(s0) - hi(s1)) < 1e-3 else [round(v, 4) for p in pts for v in (p[0] - c, p[1] - h)]; o = next((o for o in openings if o[0] >= s0 and o[2] <= s1), None)
            sup = held(f.point(c, -thick / 2)[:2]) if callable(held) else held
            p = f.panel(self.id(name), s0, s1, bottom, top, build, thick, storey, supports=sup, outline=shape, opening=o); m = f.mesh(p, not shown); made.append(p)
            if o:
                arch = lab.Arch((o[0] + o[2]) / 2, (o[2] - o[0]) / 2, o[3], "flat"); m.pierced(s0, s1, bottom, top, 0, face, arch, o[1]); m.pierced(s0, s1, bottom, top, -thick, back, arch, o[1], -1); m.reveal(arch, o[1], -thick, 0, back)
            else: m.upright(pts, 0, face); m.upright(pts, -thick, back, -1)
            m.quad((s0, 0, hi(s0)), (s1, 0, hi(s1)), (s1, -thick, hi(s1)), (s0, -thick, hi(s0)), tops or face, (0, 0, 1)); m.quad((s0, 0, lo(s0)), (s1, 0, lo(s1)), (s1, -thick, lo(s1)), (s0, -thick, lo(s0)), back, (0, 0, -1))
            for e, d in ((0.0, -1), (f.length, 1)):
                if abs((s0 if d < 0 else s1) - e) < 1e-6: m.quad((e, 0, lo(e)), (e, -thick, lo(e)), (e, -thick, hi(e)), (e, 0, hi(e)), face, (d, 0, 0))
        return f, made

    def curb(self, k, x, y0, y1, side, ramp):
        """The concrete guard on the edge of a ramp: it follows the slope. `side` is where the ramp lies seen from it."""
        at = lambda y: self.piece(k, x + side * 0.2, y, True); a, b = ((x, y0), (x, y1)) if side > 0 else ((x, y1), (x, y0)); go = (1 if side > 0 else -1)
        ys = sorted({y0, y1, *[y for y in self.ys if y0 + 0.5 < y < y1 - 0.5]})
        for c, d in zip(ys, ys[1:]):
            q = at((c + d) / 2); s, e = (c, d) if side > 0 else (d, c); foot = lambda y: q.z(x, y)
            self.wall(f"g{k}", (x + side * 0.16, s), (x + side * 0.16, e), lambda t: foot(s + go * t) - 0.02, lambda t: foot(s + go * t) + 0.86, k, EDGE, EDGE, 0.16, q.name, 99)

    def cables(self, k, a, b, name="w"):
        """Steel posts with five strands on the edge of a level deck."""
        l = math.dist(a, b); z = self.Z[k]; q = [self.piece(k, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t).name for t in (0.1, 0.9)]
        p = self.kit.panel(self.id(f"{name}{k}"), "rail", "railing", ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + 0.54), math.atan2(b[1] - a[1], b[0] - a[0]), 0, (l, 1.08, 0.08), k, supports=",".join(dict.fromkeys(q)), need=0.5); m, n = p.mesh(None, True), max(1, round(l / 2.6)); o = p.mesh(None)
        for i in range(n + 1): u = -l / 2 + 0.06 + (l - 0.12) * i / n; o.box((u - 0.04, -0.04, -0.54), (u + 0.04, 0.04, 0.54), YELLOW, "z-")
        for i in range(5): h = -0.34 + 0.19 * i + (0.02 if roll("cable", self.n, i) > 0.8 else 0); m.beam((-l / 2, 0, h), (l / 2, 0, h), 0.014, 0.014, GALV, caps=False)
        return p

    # Writing.
    def world_way(self, dx, dy):
        """The game's yaw of something that points along (dx, dy): forward is -z at yaw 0."""
        c, s = math.cos(self.kit.info["yaw"]), math.sin(self.kit.info["yaw"]); X, W = dx * c - dy * s, -dx * s - dy * c; return math.atan2(-X, -W)

    def car(self, k, x, y, way, model, flags=0, note="", ramp=False):
        """A place where one of the game's own parked cars should stand. `way`: degrees in the model's axes, 90 looks along +y."""
        z = self.height(k, x, y); a = math.radians(way); self.cars.append({"model": model, "position": self.kit.world((x, y, z)), "yaw": round(self.world_way(math.cos(a), math.sin(a)) % (2 * math.pi), 3), "seed": int(roll(self.label, len(self.cars), "seed") * 65535), "flags": flags, "level": k, "note": note}); return z

    def write(self, clear=(), cuts=()):
        info = self.kit.info; info["cuts"] = [{"outline": [[round(v, 2) for v in p] for p in ring], "top": round(top + info["origin"][1], 2)} for ring, top in cuts]; info["clear"] = [[[round(v, 2) for v in p] for p in ring] for ring in clear]
        (self.here / "hero.json").write_text(json.dumps(info, indent=1) + "\n"); (self.here / "walks.json").write_text(json.dumps(self.walks) + "\n"); (self.here / "drives.json").write_text(json.dumps(self.drives) + "\n"); (self.here / "cars.json").write_text(json.dumps(self.cars, indent=1) + "\n"); (self.here / "falls.json").write_text(json.dumps(self.falls) + "\n"); self.kit.write(); Path(f"/tmp/{info['slug']}-levels.json").write_text(json.dumps(self.Z))
        Path(f"/tmp/{info['slug']}-decks.json").write_text(json.dumps([{"name": q.name, "rect": q.rect, "z": [q.z(q.rect[0], q.rect[1]), q.z(q.rect[2], q.rect[1]), q.z(q.rect[0], q.rect[3])]} for rows in (self.decks, self.slopes) for k in rows for q in rows[k]]))


def box(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
