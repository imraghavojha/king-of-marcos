"""Rooms for campus buildings: partitions with doors, tiled floors, stairs, lamps and furniture.

Everything here is `inside`, except stairs and rails, which are panels in their own right. Loose furniture hangs on the
floor panel under it. Furniture that should stop bullets is a panel of its own (`solid`).
"""

import math

from kit import Kit, add, mul

STEEL, DARK = "steel#6d6e70@0.2", "paint#1d1d1f@0.2"


BOOKS = ("canvas#4a2b28@0.35", "canvas#2e3a47@0.35", "canvas#5e5440@0.35", "canvas#39443a@0.35", "canvas#8f8671@0.35", "canvas#2b2826@0.35", "canvas#6e4a36@0.35", "canvas#a39c8c@0.35")

class Looks:
    """Finishes of one building."""

    def __init__(self, wall, dado=None, rail=None, trim=None, door=None, base=None, dado_top=1.1):
        self.wall, self.dado, self.rail, self.trim, self.door, self.base, self.dado_top = wall, dado, rail, trim, door, base or trim, dado_top


class Inside:
    def __init__(self, kit: Kit, looks: Looks):
        self.kit, self.looks, self.floors = kit, looks, []

    # Floors.

    def tiled(self, name, rects, z, thickness, build, storey, over, under=None, holes=(), step=3.5, ceiling=None):
        """Panels over a set of rectangles, leaving the holes open. `over` and `ceiling` may be functions of the middle."""
        k = 0
        for x0, y0, x1, y1 in rects:
            xs, ys = {x0, x1}, {y0, y1}
            for a, b, c, d in holes:
                xs |= {v for v in (a, c) if x0 < v < x1}; ys |= {v for v in (b, d) if y0 < v < y1}
            def fine(marks):
                marks = sorted(marks); out = [marks[0]]
                for a, b in zip(marks, marks[1:]):
                    n = max(1, math.ceil((b - a) / step - 0.05)); out += [a + (b - a) * (i + 1) / n for i in range(n)]
                return out
            fx, fy = fine(xs), fine(ys)
            for a, c in zip(fx, fx[1:]):
                for b, d in zip(fy, fy[1:]):
                    mx, my = (a + c) / 2, (b + d) / 2
                    if any(h[0] < mx < h[2] and h[1] < my < h[3] for h in holes): continue
                    top = over(mx, my) if callable(over) else over
                    low = under(mx, my) if callable(under) else under
                    edge = "paint#d8d0c2@0.2" if any(abs(v - w) < 1e-6 for h in holes for v, w in ((a, h[2]), (c, h[0]), (b, h[3]), (d, h[1]))) else None
                    p = self.kit.slab(f"{name}.{k}", a, b, c, d, z, thickness, build, storey, top, low, edge=edge)
                    self.floors.append((a, b, c, d, z, p)); k += 1
                    if ceiling:
                        at = ceiling(mx, my)
                        if at: p.mesh((0, 0, 0), True).face([(a, b, at[0]), (c, b, at[0]), (c, d, at[0]), (a, d, at[0])], at[1], (0, 0, -1))

    def on(self, x, y, z):
        """The mesh, in building axes, of the floor panel under a point."""
        level = min((abs(f[4] - z) for f in self.floors), default=0)
        best = min((f for f in self.floors if abs(f[4] - z) < max(0.6, level + 0.3)), key=lambda f: max(f[0] - x, 0, x - f[2]) + max(f[1] - y, 0, y - f[3]))
        return best[5].mesh((0, 0, 0), True)

    def above(self, x, y, z):
        """The mesh of the floor panel that forms the ceiling over a point."""
        over = [f for f in self.floors if f[4] > z + 1.5]
        if not over: return self.on(x, y, z)
        level = min(f[4] for f in over)
        best = min((f for f in over if f[4] < level + 0.6), key=lambda f: max(f[0] - x, 0, x - f[2]) + max(f[1] - y, 0, y - f[3]))
        return best[5].mesh((0, 0, 0), True)

    # Walls between rooms.

    def partition(self, name, a, b, z0, z1, storey, doors=(), thick=0.16, dado=(True, True), build="drywall", kind="partition", step=3.4, looks=None, plain=False, supports=None):
        """A wall from a to b with its left side on +y. `doors` are dicts: at (metres from a), wide, high, and leaf
        ('open', 'shut' or None), plus round=True for an arched head and glass text for the leaf."""
        L = looks or self.looks
        length = math.dist(a, b); d = ((b[0] - a[0]) / length, (b[1] - a[1]) / length); yaw = math.atan2(d[1], d[0])
        point = lambda s, o=0.0: (a[0] + d[0] * s - d[1] * o, a[1] + d[1] * s + d[0] * o)
        doors = sorted(doors, key=lambda q: q["at"])
        cells, s = [], 0.0
        for q in doors:
            lo, hi = max(q["at"] - q["wide"] / 2 - 0.35, s), min(q["at"] + q["wide"] / 2 + 0.35, length)
            if lo - s > 0.02: cells.append((s, lo, None))
            cells.append((lo, hi, q)); s = hi
        if length - s > 0.02: cells.append((s, length, None))
        split = []
        for lo, hi, q in cells:
            n = 1 if q else max(1, math.ceil((hi - lo) / step - 0.05))
            split += [(lo + (hi - lo) * i / n, lo + (hi - lo) * (i + 1) / n, q) for i in range(n)]
        made, t = [], thick / 2
        for i, (lo, hi, q) in enumerate(split):
            c = point((lo + hi) / 2); mid = (lo + hi) / 2; h = (z0 + z1) / 2
            hole = None
            if q: hole = [q["at"] - q["wide"] / 2 - mid, z0 - h, q["at"] + q["wide"] / 2 - mid, z0 + q["high"] - h]
            p = self.kit.panel(f"{name}.{i}", kind, build, (c[0], c[1], h), yaw, 0.0, (hi - lo, z1 - z0, thick), storey, opening=hole, supports=supports)
            m = p.mesh((a[0], a[1], 0.0), True)
            for side in (0, 1):
                out = 1 if side == 0 else -1; y = t * out
                runs = [(lo, hi)] if not q else [(lo, q["at"] - q["wide"] / 2), (q["at"] + q["wide"] / 2, hi)]
                if q: self._head(m, q, lo, hi, z0, z1, y, out, L)
                for u, v in runs:
                    if v - u > 1e-3 and (not q or not q.get("round")): m.upright([(u, z0), (v, z0), (v, z1), (u, z1)], y, L.wall, out)
                    elif v - u > 1e-3: m.upright([(u, z0), (v, z0), (v, z0 + q["high"]), (u, z0 + q["high"])], y, L.wall, out)
                    if v - u <= 0.05: continue
                    if dado[side] and L.dado:
                        m.upright([(u, z0), (v, z0), (v, z0 + L.dado_top), (u, z0 + L.dado_top)], y + 0.02 * out, L.dado, out)
                        m.box((u, min(y, y + 0.05 * out), z0 + L.dado_top), (v, max(y, y + 0.05 * out), z0 + L.dado_top + 0.05), L.rail, "x- x+")
                    if L.base: m.box((u, min(y, y + 0.03 * out), z0), (v, max(y, y + 0.03 * out), z0 + 0.18), L.base, "x- x+ z-")
            if q:
                self._door(p, m, q, z0, t, L, storey, name, i, point(q["at"]))
            for s_, n_ in ((lo, -1), (hi, 1)):
                if s_ in (0.0, length): m.quad((s_, -t, z0), (s_, t, z0), (s_, t, z1), (s_, -t, z1), L.wall, (n_, 0, 0))
            if plain or z1 - z0 < 3.0: m.quad((lo, -t, z1), (hi, -t, z1), (hi, t, z1), (lo, t, z1), L.trim or L.wall, (0, 0, 1))
            made.append(p)
        return made

    def _head(self, m, q, lo, hi, z0, z1, y, out, L):
        s0, s1, top = q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q["high"]
        if not q.get("round"):
            m.upright([(s0, top), (s1, top), (s1, z1), (s0, z1)], y, L.wall, out); return
        r = q["wide"] / 2; n = 14
        arc = [(q["at"] - r * math.cos(math.pi * i / n), top + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
        for a, b in ((lo, s0), (s1, hi)):
            if b - a > 1e-3: m.upright([(a, top), (b, top), (b, z1), (a, z1)], y, L.wall, out)
        for p, r_ in zip(arc, arc[1:]): m.upright([p, r_, (r_[0], z1), (p[0], z1)], y, L.wall, out)

    def _door(self, p, m, q, z0, t, L, storey, name, i, centre):
        s0, s1, top = q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q["high"]
        trim = L.trim or L.wall
        for s, n in ((s0, 1), (s1, -1)): m.quad((s, -t, z0), (s, t, z0), (s, t, top), (s, -t, top), trim, (n, 0, 0))
        if q.get("round"):
            r = q["wide"] / 2; arc = lambda e, k=16: [(q["at"] - (r + e) * math.cos(math.pi * j / k), top + (r + e) * math.sin(math.pi * j / k)) for j in range(k + 1)]
            for out in (1, -1):
                y = t * out
                m.band(arc(0.16), arc(0), min(y, y + 0.04 * out), max(y, y + 0.04 * out), trim, back=True)
                for s, e in ((s0, -0.16), (s1, 0.16)): m.box((s, min(y, y + 0.04 * out), z0), (s + e, max(y, y + 0.04 * out), top), trim)
            inner = arc(0)
            for a, b in zip(inner, inner[1:]): m.quad((a[0], -t, a[1]), (b[0], -t, b[1]), (b[0], t, b[1]), (a[0], t, a[1]), trim, (q["at"] - a[0], 0, top - a[1]))
            return
        m.quad((s0, -t, top), (s1, -t, top), (s1, t, top), (s0, t, top), trim, (0, 0, -1))
        w = q.get("casing", 0.13)
        for out in (1, -1):
            y = t * out; lo, hi = min(y, y + 0.035 * out), max(y, y + 0.035 * out)
            m.box((s0 - w, lo, z0), (s0, hi, top), trim); m.box((s1, lo, z0), (s1 + w, hi, top), trim); m.box((s0, lo, top), (s1, hi, top + w), trim)
            if q.get("bullseye"):  # round corner blocks, on every old door of Old Main
                for s in (s0 - w / 2, s1 + w / 2):
                    m.box((s - w / 2 - 0.01, min(y, y + 0.055 * out), top), (s + w / 2 + 0.01, max(y, y + 0.055 * out), top + w + 0.02), trim)
                    c = (s, y + 0.055 * out, top + w / 2 + 0.01)
                    ring = [(c[0] + 0.045 * math.cos(math.pi * j / 5), c[1] + 0.012 * out, c[2] + 0.045 * math.sin(math.pi * j / 5)) for j in range(10)]
                    m.face(ring, L.rail or trim, (0, out, 0))
        leaf = q.get("leaf")
        if not leaf: return
        side = q.get("swing", 1); hinge = q.get("hinge", 0)  # swing: which side it opens to; hinge: 0 at s0, 1 at s1
        style = q.get("door", L.door)
        if leaf == "open":
            s = s0 + 0.03 if hinge == 0 else s1 - 0.03
            lo, hi = (t, t + q["wide"] - 0.06) if side > 0 else (-t - q["wide"] + 0.06, -t)
            m.box((s - 0.022, lo, z0 + 0.01), (s + 0.022, hi, top - 0.02), style)
            self._panels(m, q, lambda u, v, o: (s + 0.022 * o + 0.004 * o, lo + u, z0 + v), hi - lo, q["high"], (1, 0, 0), L)
        else:
            d = self.kit.panel(f"{name}.{i}d", "door", q.get("build", "woodDoor"), (*centre, z0 + q["high"] / 2), p.yaw, 0.0, (q["wide"], q["high"], 0.05), storey)
            k = d.mesh(None, True); w2, h2 = q["wide"] / 2, q["high"] / 2
            k.box((-w2 + 0.01, -0.022, -h2 + 0.01), (w2 - 0.01, 0.022, h2 - 0.01), style)
            self._panels(k, q, lambda u, v, o: (-w2 + 0.02 + u, 0.026 * o, -h2 + v), q["wide"] - 0.04, q["high"], (0, 1, 0), L)

    def _panels(self, m, q, at, w, h, n, L):
        """Six flat panels, or a slim window, or a frosted pane with lettering."""
        dark, style = q.get("inset", "paint#a08c78@0.1"), q.get("panels", "six")
        for o in (1, -1):
            nn = mul(n, o)
            quad = lambda a, b, c, d, mat: m.face([at(a, b, o), at(c, b, o), at(c, d, o), at(a, d, o)], mat, nn)
            if style == "six":
                for k in range(6):
                    b = 0.16 + k * (h - 0.2) / 6; quad(0.12, b, w - 0.12, b + (h - 0.2) / 6 - 0.09, dark if not (q.get("glass") and k == 3) else "paint#d6dad4@0.05")
            elif style == "slim": quad(w - 0.28, 0.95, w - 0.13, 1.85, "paint#8fa0a6@0.05")
            elif style == "half": quad(0.14, 1.0, w - 0.14, h - 0.18, "paint#8fa0a6@0.05")
            m.box(*[tuple(sorted((at(w - 0.1, 0.98, o)[i], add(at(w - 0.05, 1.10, o), mul(nn, 0.05))[i]))[j] for i in range(3)) for j in (0, 1)], DARK) if q.get("knob", True) else None

    # Stairs.

    def stairs(self, name, foot, head, width, storey, tread, riser=None, under=None, open_sides=(), steps=None, build="woodFloor", rail=None, stringer=None, supports=None):
        """One flight. `foot` and `head` are the middles of its lowest and highest edges, on the walking line."""
        riser, stringer = riser or tread, stringer or riser or tread
        rise = head[2] - foot[2]; run = math.dist(foot[:2], head[:2]); n = steps or round(rise / 0.175)
        slope = math.degrees(math.atan2(rise, run))
        if slope > 38.05: raise ValueError(f"{name} climbs at {slope:.1f} degrees")
        d = ((head[0] - foot[0]) / run, (head[1] - foot[1]) / run); long = math.hypot(run, rise)
        yaw = math.atan2(-d[1], -d[0]) - math.pi / 2; tilt = math.atan2(rise, run); t = 0.22
        mid = tuple((foot[i] + head[i]) / 2 for i in range(3)); nrm = (-d[0] * rise / long, -d[1] * rise / long, run / long)
        p = self.kit.panel(name, "stair", build, add(mid, mul(nrm, -t / 2)), yaw, tilt, (width, long, t), storey, supports=supports)
        m = p.mesh(None, True); side = (-d[1], d[0])
        q = lambda s, o, z: p.local((foot[0] + d[0] * s + side[0] * o, foot[1] + d[1] * s + side[1] * o, z))
        vec = lambda x, o, z: tuple(sum(v[i] * e[i] for i in range(3)) for v in ((d[0] * x + side[0] * o, d[1] * x + side[1] * o, z),) for e in self._axes(p))
        w, h, g = width / 2, rise / n, run / max(n - 1, 1)
        for i in range(n):
            s, z = g * i, foot[2] + h * i
            m.face([q(s, -w, z), q(s, w, z), q(s, w, z + h), q(s, -w, z + h)], riser, vec(-1, 0, 0))
            if i < n - 1:
                m.face([q(s - 0.02, -w, z + h), q(s - 0.02, w, z + h), q(s + g, w, z + h), q(s + g, -w, z + h)], tread, vec(0, 0, 1))
                m.face([q(s - 0.02, -w, z + h), q(s - 0.02, w, z + h), q(s - 0.02, w, z + h - 0.035), q(s - 0.02, -w, z + h - 0.035)], tread, vec(-1, 0, 0))
        low = 0.20
        for o in (-w, w):  # closed strings, stepping with the treads
            for i in range(n - 1):
                s, z = g * i, foot[2] + h * (i + 1)
                m.face([q(s, o, z - h - low if i else foot[2]), q(s + g, o, z - low), q(s + g, o, z), q(s, o, z)], stringer, vec(0, o, 0))
        if under: m.face([q(0.15, -w, foot[2]), q(0.15, w, foot[2]), q(run, w, head[2] - low - 0.05), q(run, -w, head[2] - low - 0.05)], under, vec(rise, 0, -run))
        for o in open_sides:
            self.banister(m, [q(g * i + g / 2, o * (w - 0.06), foot[2] + h * (i + 1)) for i in range(n - 1)], vec, rail)
        return p

    def _axes(self, p):
        c, s = math.cos(p.yaw), math.sin(p.yaw); ct, st = math.cos(p.tilt), math.sin(p.tilt)
        return (c, s, 0), (-s * ct, c * ct, -st), (-s * st, c * st, ct)

    def banister(self, m, feet, vec, rail):
        """Turned spindles and a moulded handrail, or square steel bars."""
        up = vec(0, 0, 1); rail = rail or {}
        wood, bars, high = rail.get("top", "planks#5a3a24@0.1"), rail.get("bars", "paint#cdbfae@0.1"), rail.get("high", 0.92)
        for i, f in enumerate(feet):
            top = add(f, mul(up, high - 0.05))
            if rail.get("steel"):
                if i % 2 == 0: m.tube(f, top, 0.012, bars, 6, caps=False)
            else:
                m.tube(f, add(f, mul(up, 0.18)), 0.022, bars, 4, caps=False); m.tube(add(f, mul(up, 0.18)), add(f, mul(up, 0.45)), 0.012, bars, 6, 0.024, caps=False); m.tube(add(f, mul(up, 0.45)), top, 0.024, bars, 6, 0.012, caps=False)
        if len(feet) > 1: m.beam(add(feet[0], mul(up, high)), add(feet[-1], mul(up, high)), 0.07, 0.06, wood, up=up)

    def newel(self, m, at, high=1.15, bars="paint#cdbfae@0.1", ball=True):
        x, y, z = at
        m.box((x - 0.07, y - 0.07, z), (x + 0.07, y + 0.07, z + high - 0.12), bars, "z-"); m.box((x - 0.09, y - 0.09, z + high - 0.12), (x + 0.09, y + 0.09, z + high - 0.06), bars)
        if ball: m.lathe([(0.03, high - 0.06), (0.075, high), (0.06, high + 0.08), (0.0, high + 0.11)], at, bars, 8)

    def rail(self, name, a, b, z, storey, high=1.0, rail=None, build="railing", supports=None):
        """A level balustrade: a panel, because it stops people."""
        length = math.dist(a, b); yaw = math.atan2(b[1] - a[1], b[0] - a[0])
        p = self.kit.panel(name, "rail", build, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + high / 2), yaw, 0.0, (length, high, 0.08), storey, supports=supports)
        m = p.mesh(None, True); n = max(2, round(length / 0.13))
        self.banister(m, [(-length / 2 + length * (i + 0.5) / n, 0, -high / 2) for i in range(n)], lambda x, y, zz: (x, y, zz), {**(rail or {}), "high": high - 0.03})
        return p

    # Walls. `face` is the way the wall looks; (x, y) is a point on its surface.

    def hung(self, x, y, z, face, w, h, frame, field, deep=0.03):
        """A framed sheet. Returns the mesh and a function from (right, up, out) on it to a point."""
        m = self.on(x + face[0] * 0.4, y + face[1] * 0.4, z); r = (-face[1], face[0]); at = lambda u, v, o=0.0: (x + r[0] * u + face[0] * o, y + r[1] * u + face[1] * o, z + v)
        a, b = at(-w / 2, 0, 0.0), at(w / 2, h, deep); m.box(tuple(min(p, q) for p, q in zip(a, b)), tuple(max(p, q) for p, q in zip(a, b)), frame)
        e = 0.035; m.face([at(-w / 2 + e, e, deep + 0.002), at(w / 2 - e, e, deep + 0.002), at(w / 2 - e, h - e, deep + 0.002), at(-w / 2 + e, h - e, deep + 0.002)], field, (*face, 0)); return m, at, (r[0], r[1], 0)

    def poster(self, x, y, z, face, title, lines=(), w=0.62, h=0.9, field="paint#e6dfcc@0.12", ink="paint#501214@0.1", low=1.15):
        """A framed notice with words that can be read from two metres."""
        m, at, r = self.hung(x, y, z + low, face, w, h, "paint#2a2624@0.1", field); band = 0.24 * h
        m.face([at(-w / 2 + 0.035, h - 0.035 - band, 0.034), at(w / 2 - 0.035, h - 0.035 - band, 0.034), at(w / 2 - 0.035, h - 0.035, 0.034), at(-w / 2 + 0.035, h - 0.035, 0.034)], ink, (*face, 0)); n = len(title)
        for i, words in enumerate(title): m.text(words, at(0, h - 0.035 - band * (i + 0.5) / n - 0.035, 0.035), min(0.1, band / n * 0.62), field, 0.002, right=r, fit=w - 0.1)
        for i, words in enumerate(lines): m.text(words, at(0, h - band - 0.14 - i * 0.09, 0.034), 0.052, ink, 0.002, right=r, fit=w - 0.1)

    def cork(self, x, y, z, face, w=1.8, h=1.1, seed=1, low=1.05):
        """A pin board with papers in several sizes, some of them hanging a little askew."""
        m, at, r = self.hung(x, y, z + low, face, w, h, "planks#7a5a3c@0.15", "paint#a98557@0.3"); n = seed * 7919 + 5; u = -w / 2 + 0.1
        while u < w / 2 - 0.24:
            v = h - 0.1
            while v > 0.24:
                n = (n * 1103515245 + 12345) % 2147483648; a, b = 0.17 + (n >> 6) % 3 * 0.04, 0.2 + (n >> 11) % 3 * 0.05
                if v - b < 0.05 or u + a > w / 2 - 0.05: break
                if (n >> 17) % 6:
                    k = ((n >> 20) % 5 - 2) * 0.008; paper = ("paint#ece6d6@0.1", "paint#dcd6c4@0.12", "paint#d8c07a@0.12", "paint#b9ccd0@0.1", "paint#d0a08e@0.12")[(n >> 23) % 5]
                    m.face([at(u, v - b + k, 0.036), at(u + a, v - b - k, 0.036), at(u + a, v - k, 0.036), at(u, v + k, 0.036)], paper, (*face, 0))
                    for i in range(3 + (n >> 9) % 3): m.face([at(u + 0.02, v - 0.05 - i * 0.032, 0.038), at(u + a * (0.55 + 0.1 * ((n >> (i + 2)) % 4)), v - 0.05 - i * 0.032, 0.038), at(u + a * (0.55 + 0.1 * ((n >> (i + 2)) % 4)), v - 0.038 - i * 0.032, 0.038), at(u + 0.02, v - 0.038 - i * 0.032, 0.038)], "paint#4a4642@0.1", (*face, 0))
                v -= b + 0.045
            u += 0.31

    def clock(self, x, y, z, face, high=2.7, r=0.17):
        m = self.on(x + face[0] * 0.4, y + face[1] * 0.4, z); s = (-face[1], face[0]); at = lambda u, v, o: (x + s[0] * u + face[0] * o, y + s[1] * u + face[1] * o, z + high + v); ring = lambda q, o: [at(q * math.cos(math.pi * i / 10), q * math.sin(math.pi * i / 10), o) for i in range(20)]
        a, b = ring(r, 0.0), ring(r, 0.05)
        for i in range(20): j = (i + 1) % 20; m.quad(a[i], a[j], b[j], b[i], DARK, tuple(b[i][k] - (x, y, z + high)[k] for k in range(3)))
        m.face(b, DARK, (*face, 0)); m.face(ring(r - 0.018, 0.052), "paint#eeebe2@0.05", (*face, 0))
        for i in range(12): c, d = math.cos(math.pi * i / 6), math.sin(math.pi * i / 6); m.beam(at(c * (r - 0.045), d * (r - 0.045), 0.053), at(c * (r - 0.025), d * (r - 0.025), 0.053), 0.008, 0.002, DARK, up=(*face, 0))
        for turn, long, wide in ((0.6, r * 0.5, 0.014), (2.5, r * 0.78, 0.009)): m.beam(at(0, 0, 0.056), at(long * math.cos(turn), long * math.sin(turn), 0.056), wide, 0.002, DARK, up=(*face, 0))

    def waste(self, x, y, z, color="paint#3b4046@0.2"):
        self.on(x, y, z).lathe([(0.13, 0.0), (0.17, 0.38), (0.15, 0.38), (0.12, 0.03), (0.0, 0.03)], (x, y, z), color, 10)

    # Things in rooms.

    def lamp(self, x, y, z, w=0.6, d=1.2, circuit="room", candela=420, radius=7.5, color="#ffe2bd", hang=0.0, light=True):
        """A flat ceiling panel under a ceiling at z."""
        m = self.above(x, y, z - 2.0)
        if hang:
            for s in (-1, 1): m.tube((x + s * (w / 2 - 0.1), y, z - hang), (x + s * (w / 2 - 0.1), y, z), 0.008, STEEL, 4, caps=False)
        zz = z - hang
        m.box((x - w / 2, y - d / 2, zz - 0.07), (x + w / 2, y + d / 2, zz), "paint#e8e6e0@0.05", "z-")
        m.face([(x - w / 2 + 0.03, y - d / 2 + 0.03, zz - 0.071), (x + w / 2 - 0.03, y - d / 2 + 0.03, zz - 0.071), (x + w / 2 - 0.03, y + d / 2 - 0.03, zz - 0.071), (x - w / 2 + 0.03, y + d / 2 - 0.03, zz - 0.071)], "paint#fff4e0@0!0.35", (0, 0, -1))
        if light: self.kit.light((x, y, zz - 0.35), color, candela, radius, circuit)

    def solid(self, name, x0, y0, x1, y1, z0, z1, storey, material, build="woodDoor", kind="parapet", top=None, fill=None, yaw=0.0):
        """Furniture that stops bullets and people. `fill(mesh, w, d, h)` draws it round its own middle."""
        c = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); w, d, h = x1 - x0, y1 - y0, z1 - z0
        p = self.kit.panel(name, kind, build, c, yaw, 0.0, (w, h, d), storey)
        m = p.mesh(None, True)
        if fill: fill(m, w, d, h)
        else:
            m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), material, "z-" + (" z+" if top else ""))
            if top: m.box((-w / 2 - 0.02, -d / 2 - 0.02, h / 2 - 0.04), (w / 2 + 0.02, d / 2 + 0.02, h / 2), top)
        return p

    def table(self, x, y, z, w, d, h=0.74, top="planks#a5835c@0.15", legs=STEEL):
        m = self.on(x, y, z)
        m.box((x - w / 2, y - d / 2, z + h - 0.04), (x + w / 2, y + d / 2, z + h), top)
        for a in (-1, 1):
            for b in (-1, 1): m.box((x + a * (w / 2 - 0.06) - 0.02, y + b * (d / 2 - 0.06) - 0.02, z), (x + a * (w / 2 - 0.06) + 0.02, y + b * (d / 2 - 0.06) + 0.02, z + h - 0.04), legs, "z- z+")

    def chair(self, x, y, z, turn=0.0, seat="paint#5b2230@0.2", legs=STEEL, tablet=False):
        m = self.on(x, y, z); c, s = math.cos(turn), math.sin(turn)
        q = lambda a, b, h: (x + a * c - b * s, y + a * s + b * c, z + h)
        m.face([q(-0.22, -0.2, 0.45), q(0.22, -0.2, 0.45), q(0.22, 0.22, 0.45), q(-0.22, 0.22, 0.45)], seat, (0, 0, 1)); m.face([q(-0.22, -0.2, 0.42), q(0.22, -0.2, 0.42), q(0.22, 0.22, 0.42), q(-0.22, 0.22, 0.42)], seat, (0, 0, -1))
        m.beam(q(0, 0.23, 0.48), q(0, 0.27, 0.86), 0.42, 0.03, seat, up=(-s, c, 0))
        for a in (-0.19, 0.19):
            for b in (-0.17, 0.19): m.tube(q(a, b, 0), q(a * 0.95, b, 0.43), 0.014, legs, 3, caps=False)
        if tablet:
            for h, n in ((0.70, 1), (0.685, -1)): m.face([q(0.05, -0.42, h), q(0.36, -0.42, h), q(0.36, -0.12, h), q(0.05, -0.12, h)], "planks#a5835c@0.15", (0, 0, n))
        if tablet: m.tube(q(0.22, -0.18, 0.44), q(0.24, -0.26, 0.68), 0.014, legs, 3, caps=False)

    def shelf(self, name, x0, y0, x1, y1, z, high, storey, material="planks#7d5b3b@0.15", face=(0, 1), seed=1):
        """A bookcase with rows of books on the side it faces."""
        along_x = x1 - x0 > y1 - y0
        def fill(m, w, d, h):
            m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), material, "z-")
            fx, fy = face; rows = max(2, int(high / 0.36)); n = seed
            for r in range(rows):
                zb = -h / 2 + 0.08 + r * (h - 0.1) / rows; u = -(w if along_x else d) / 2 + 0.05; end = -u
                m_ = lambda a, b, lo, hi, mat: m.box((a, d / 2 * fy, lo) if along_x else (w / 2 * fx, a, lo), (b, (d / 2 + 0.012) * fy, hi) if along_x else ((w / 2 + 0.012) * fx, b, hi), mat)
                m_(u, end, zb, zb + (h - 0.1) / rows - 0.05, "paint#241d18@0.2")
                g0, g1 = ((d if along_x else w) / 2 + 0.013) * (fy if along_x else fx), ((d if along_x else w) / 2 + 0.034) * (fy if along_x else fx)
                put = lambda s, o, v: (s, o, v) if along_x else (o, s, v)
                while u < end - 0.05:  # only the spine and the top edge: nobody sees the rest
                    n = (n * 1103515245 + 12345) % 2147483648; wide = min(0.045 + (n >> 8) % 11 / 100, end - u); tall = 0.19 + (n >> 14) % 9 / 100; o = g1 - (g1 - g0) * ((n >> 11) % 4) / 5
                    look = BOOKS[(n >> 20) % len(BOOKS)]; s0, s1 = u + 0.002, u + wide - 0.002
                    m.quad(put(s0, o, zb), put(s1, o, zb), put(s1, o, zb + tall), put(s0, o, zb + tall), look, (*face, 0)); m.quad(put(s0, g0, zb + tall), put(s1, g0, zb + tall), put(s1, o, zb + tall), put(s0, o, zb + tall), "canvas#b5ab95@0.3", (0, 0, 1))
                    u += wide + (0.0 if (n >> 5) % 11 else 0.14)
        return self.solid(name, x0, y0, x1, y1, z, z + high, storey, material, fill=fill)

    def board(self, m_at, a, b, z0, z1, material="paint#f0f1ee@0.05", frame="paint#8a8c8e@0.1"):
        """A whiteboard between two points of a wall, drawn on the floor panel below. `m_at` is any point in the room."""
        m = self.on(*m_at); n = (-(b[1] - a[1]), b[0] - a[0]); l = math.hypot(*n); n = (n[0] / l, n[1] / l)
        for grow, off, mat in ((0.04, 0.0, frame), (0.0, 0.012, material)):
            d = ((b[0] - a[0]) / l * grow, (b[1] - a[1]) / l * grow)
            m.face([(a[0] - d[0] + n[0] * off, a[1] - d[1] + n[1] * off, z0 - grow), (b[0] + d[0] + n[0] * off, b[1] + d[1] + n[1] * off, z0 - grow), (b[0] + d[0] + n[0] * off, b[1] + d[1] + n[1] * off, z1 + grow), (a[0] - d[0] + n[0] * off, a[1] - d[1] + n[1] * off, z1 + grow)], mat, (n[0], n[1], 0))

    def classroom(self, name, x0, y0, x1, y1, z, storey, front="x-", rows=4, wide=5, circuit=None, ceiling=None, aisle=1.2, seat="paint#5b2230@0.2"):
        """Rows of chairs facing a whiteboard, a heavy teacher's desk, and lamps."""
        horizontal = front[0] == "x"; sign = -1 if front[1] == "-" else 1
        w, d = (y1 - y0, x1 - x0) if horizontal else (x1 - x0, y1 - y0)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        place = lambda u, v: ((x0 if sign < 0 else x1) - sign * v, cy + u) if horizontal else (cx + u, (y0 if sign < 0 else y1) - sign * v)
        turn = {"x-": math.pi / 2, "x+": -math.pi / 2, "y-": 0.0, "y+": math.pi}[front]
        half = min(w / 2 - 0.9, 2.6)
        a, b = place(-half, 0.02), place(half, 0.02)
        if front in ("x-", "y+"): a, b = b, a
        self.board((cx, cy, z), a, b, z + 0.9, z + 2.2)
        dx, dy = place(half * 0.55, 1.7); s = (0.45, 0.85) if horizontal else (0.85, 0.45)
        self.solid(f"{name}.desk", dx - s[0], dy - s[1], dx + s[0], dy + s[1], z, z + 0.78, storey, "planks#7b5a3c@0.15", top="planks#94704a@0.1")
        gap = min(1.05, (d - 4.2) / max(rows - 1, 1)); step = min(0.85, (w - 1.4 - aisle) / max(wide - 1, 1))
        for r in range(rows):
            for k in range(wide):
                u = (k - (wide - 1) / 2) * step + (aisle / 2 if k >= wide / 2 else -aisle / 2)
                if abs(u) > w / 2 - 0.5: continue
                px, py = place(u, 3.2 + r * gap)
                self.chair(px, py, z, turn + (((r * 7 + k * 3) % 5) - 2) * 0.0, seat=seat, tablet=True)
        if ceiling:
            nx, ny = max(1, round((x1 - x0) / 3.6)), max(1, round((y1 - y0) / 3.6))
            for i in range(nx):
                for j in range(ny):
                    self.lamp(x0 + (x1 - x0) * (i + 0.5) / nx, y0 + (y1 - y0) * (j + 0.5) / ny, ceiling, circuit=circuit or name, light=(i + j) % 2 == 0, candela=1700, radius=9)
