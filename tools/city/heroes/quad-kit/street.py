"""Outdoor pieces of campus: steps, ramps, walls, rails, lamps, benches, pots, signs. Coordinates are building space."""

import math

from kit import NAMES, add, mul

BLACK, CONCRETE, PAVER = "paint#1a1a1c@0.2", "concrete#bdb4a3@0.45", "brickRed#9a6a55@0.4"
MAROON, CREAMY, BRICKWALL, CAPSTONE = "paint#501214@0.15", "paint#e9e2d0@0.1", "brickTan#b79a78@0.35", "stucco#d2c8b2@0.4"


class Street:
    def __init__(self, kit): self.kit, self.count = kit, 0

    def name(self, what):
        self.count += 1
        return f"{what}.{self.count}"

    def block(self, x0, y0, x1, y1, z0, z1, material, top=None, kind="parapet", build="concrete", turn=0.0, name=None, set_=None, draw=None):
        """A solid lump standing on the ground, turned about its own middle."""
        w, d, h = x1 - x0, y1 - y0, z1 - z0; g = min(z0, 0.4)  # on high ground the panel reaches down into the hill
        p = self.kit.panel(name or self.name("block"), kind, build, ((x0 + x1) / 2, (y0 + y1) / 2, (g + z1) / 2), turn, 0.0, (w, z1 - g, d), 0, set=set_)
        m = p.mesh(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
        if draw: draw(m, w, d, h)
        else:
            m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), material, "z-" + (" z+" if top else ""))
            if top: m.box((-w / 2 - 0.03, -d / 2 - 0.03, h / 2 - 0.09), (w / 2 + 0.03, d / 2 + 0.03, h / 2), top)
        return p

    def pad(self, x0, y0, x1, y1, top, deep, over=CONCRETE, side=CONCRETE, turn=0.0, build="slab", set_=None, kind="floor", cut=4.0):
        """A paved level, `deep` thick, in panels."""
        if top - deep > 0.5: deep = top - 0.4
        nx, ny = max(1, math.ceil((x1 - x0) / cut)), max(1, math.ceil((y1 - y0) / cut)); made = []
        cx, cy, c, s = (x0 + x1) / 2, (y0 + y1) / 2, math.cos(turn), math.sin(turn)
        for i in range(nx):
            for j in range(ny):
                a, b = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx; e, f = y0 + (y1 - y0) * j / ny, y0 + (y1 - y0) * (j + 1) / ny
                u, v = (a + b) / 2 - cx, (e + f) / 2 - cy
                p = self.kit.panel(self.name("pad"), kind, build, (cx + u * c - v * s, cy + u * s + v * c, top - deep / 2), turn, 0.0, (b - a, f - e, deep), 0, set=set_)
                m = p.mesh((cx, cy, 0.0)); lo, hi = (a - cx, e - cy, top - deep), (b - cx, f - cy, top)
                m.box(lo, hi, side, "z- z+" + ("" if i == 0 else " x-") + ("" if i == nx - 1 else " x+") + ("" if j == 0 else " y-") + ("" if j == ny - 1 else " y+"))
                m.face([(lo[0], lo[1], top), (hi[0], lo[1], top), (hi[0], hi[1], top), (lo[0], hi[1], top)], over, (0, 0, 1))
                made.append(p)
        return made

    def steps(self, foot, head, width, n, tread=CONCRETE, riser=None, cheeks=None, deep=0.5, set_=None, nosing=None):
        """An outdoor flight between the middles of its lowest and highest edges."""
        riser = riser or tread; rise = head[2] - foot[2]; run = math.dist(foot[:2], head[:2]); long = math.hypot(rise, run)
        if math.degrees(math.atan2(rise, run)) > 38.05: raise ValueError("steps too steep")
        d = ((head[0] - foot[0]) / run, (head[1] - foot[1]) / run); side = (-d[1], d[0])
        yaw, tilt, t = math.atan2(-d[1], -d[0]) - math.pi / 2, math.atan2(rise, run), 0.3
        nrm = (-d[0] * rise / long, -d[1] * rise / long, run / long); mid = tuple((foot[i] + head[i]) / 2 for i in range(3)); made = []
        cuts = max(1, math.ceil(width / 3.6)); h, g, w = rise / n, run / max(n - 1, 1), width / cuts
        footing = None
        if foot[2] - 0.3 > 0.4:  # the hill under it, so that it has something to stand on
            top = foot[2] - 0.12; c = (foot[0] + d[0] * run / 2, foot[1] + d[1] * run / 2)
            footing = self.kit.panel(self.name("footing"), "floor", "concrete", (*c, (top + 0.3) / 2), yaw, 0.0, (width, run, top - 0.3), 0, set=set_).name
        for k in range(cuts):
            off = -width / 2 + w * (k + 0.5)
            c = add(add(mid, (side[0] * off, side[1] * off, 0)), mul(nrm, -t / 2))
            p = self.kit.panel(self.name("steps"), "stair", "concrete", c, yaw, tilt, (w, long, t), 0, set=set_, supports=footing)
            m = p.mesh(); q = lambda s, o, z: p.local((foot[0] + d[0] * s + side[0] * o, foot[1] + d[1] * s + side[1] * o, z))
            axes = self.axes(p); vec = lambda a, b, e: tuple(sum((d[0] * a + side[0] * b, d[1] * a + side[1] * b, e)[i] * ax[i] for i in range(3)) for ax in axes)
            a, b = off - w / 2, off + w / 2
            for i in range(n):
                s, z = g * i, foot[2] + h * i
                m.face([q(s, a, z - (deep if i == 0 else 0)), q(s, b, z - (deep if i == 0 else 0)), q(s, b, z + h), q(s, a, z + h)], riser, vec(-1, 0, 0))
                if i < n - 1:
                    lip = 0.06 if nosing else 0
                    if nosing: m.face([q(s, a, z + h), q(s, b, z + h), q(s + lip, b, z + h), q(s + lip, a, z + h)], nosing, vec(0, 0, 1))
                    m.face([q(s + lip, a, z + h), q(s + lip, b, z + h), q(s + g, b, z + h), q(s + g, a, z + h)], tread, vec(0, 0, 1))
                    for o, edge in ((a, k == 0), (b, k == cuts - 1)):
                        if edge: m.face([q(s, o, foot[2] - deep), q(s + g, o, foot[2] - deep), q(s + g, o, z + h), q(s, o, z + h)], riser, vec(0, o, 0))
            made.append(p)
        if cheeks:
            for o in (-1, 1):
                off = o * (width / 2 + 0.16)
                a, b = (foot[0] + side[0] * off, foot[1] + side[1] * off), (head[0] + side[0] * off, head[1] + side[1] * off)
                self.sloped_wall(a, b, foot[2] - deep, foot[2] + 0.28, head[2] + 0.28, 0.30, cheeks, set_=set_)
        return made

    @staticmethod
    def axes(p):
        c, s = math.cos(p.yaw), math.sin(p.yaw); ct, st = math.cos(p.tilt), math.sin(p.tilt)
        return (c, s, 0), (-s * ct, c * ct, -st), (-s * st, c * st, ct)

    def ramp(self, a, b, width, over=CONCRETE, deep=0.8, set_=None):
        run = math.dist(a[:2], b[:2]); n = max(1, round(run / 3.4)); d = tuple((b[i] - a[i]) for i in range(3))
        for i in range(n):
            p0, p1 = [tuple(a[k] + d[k] * t for k in range(3)) for t in (i / n, (i + 1) / n)]
            low, high = (p0, p1) if p0[2] <= p1[2] else (p1, p0)
            rise, r = high[2] - low[2], math.dist(p0[:2], p1[:2]); e = ((high[0] - low[0]) / r, (high[1] - low[1]) / r); long = math.hypot(r, rise)
            yaw, tilt = math.atan2(-e[1], -e[0]) - math.pi / 2, math.atan2(rise, r); mid = tuple((p0[k] + p1[k]) / 2 for k in range(3))
            nrm = (-e[0] * rise / long, -e[1] * rise / long, r / long)
            p = self.kit.panel(self.name("ramp"), "floor", "slab", add(mid, mul(nrm, -0.15)), yaw, tilt, (width, long, 0.3), 0, set=set_)
            m = p.mesh(); m.box((-width / 2, -long / 2, 0.15 - deep), (width / 2, long / 2, 0.15), over, "z-")

    def sloped_wall(self, a, b, z0, za, zb, thick, material, cap=None, set_=None, build="concrete"):
        """A low wall whose top falls with the steps beside it."""
        l = math.dist(a, b); yaw = math.atan2(b[1] - a[1], b[0] - a[0]); top = max(za, zb)
        p = self.kit.panel(self.name("cheek"), "parapet", build, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (min(z0, 0.4) + (za + zb) / 2) / 2), yaw, 0.0, (l, (za + zb) / 2 - min(z0, 0.4), thick), 0, set=set_)
        m = p.mesh((a[0], a[1], 0)); t = thick / 2
        for y in (-t, t): m.face([(0, y, z0), (l, y, z0), (l, y, zb), (0, y, za)], material, (0, y, 0))
        m.face([(0, -t, za), (l, -t, zb), (l, t, zb), (0, t, za)], cap or material, (0, 0, 1))
        for x, z in ((0, za), (l, zb)): m.face([(x, -t, z0), (x, t, z0), (x, t, z), (x, -t, z)], material, (x - l / 2, 0, 0))
        if cap: m.beam((0, 0, za + 0.03), (l, 0, zb + 0.03), thick + 0.08, 0.08, cap)
        return p

    def wall(self, points, z0, tops, thick, material, cap=None, build="limestone", step=3.0, set_=None):
        """A free-standing wall along a line of points. `tops` is a height or one for each point."""
        tops = tops if isinstance(tops, (list, tuple)) else [tops] * len(points)
        z0s = z0 if isinstance(z0, (list, tuple)) else [z0] * len(points)
        for (p, za, ga), (q, zb, gb) in zip(zip(points, tops, z0s), list(zip(points, tops, z0s))[1:]):
            n = max(1, round(math.dist(p, q) / step))
            for i in range(n):
                at = lambda t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
                self.sloped_wall(at(i / n), at((i + 1) / n), min(ga, gb), za + (zb - za) * i / n, za + (zb - za) * (i + 1) / n, thick, material, cap, set_, build)

    def pipe_rail(self, a, b, posts=1.6, high=0.92, square=False, picket=False, set_=None, solid=True):
        """A black iron rail from a to b, which may slope. `picket` fills it with upright bars."""
        l = math.dist(a[:2], b[:2]); yaw = math.atan2(b[1] - a[1], b[0] - a[0]); mid = tuple((a[i] + b[i]) / 2 for i in range(3))
        g = min(mid[2], 0.4)
        p = self.kit.panel(self.name("rail"), "rail", "railing", (mid[0], mid[1], (g + mid[2] + high) / 2), yaw, 0.0, (l, mid[2] + high - g, 0.06), 0, set=set_)
        m = p.mesh((mid[0], mid[1], mid[2] + high / 2)); z = lambda s: a[2] + (b[2] - a[2]) * (s / l + 0.5) - mid[2] - high / 2
        n = max(1, round(l / posts))
        for i in range(n + 1):
            s = -l / 2 + l * i / n
            if square or picket: m.box((s - 0.025, -0.025, z(s) - 0.12), (s + 0.025, 0.025, z(s) + high + (0.08 if picket else 0)), BLACK)
            else: m.tube((s, 0, z(s) - 0.12), (s, 0, z(s) + high), 0.022, BLACK, 6, caps=False)
        for h in ((high, 0.12, high - 0.16) if picket else (high, high * 0.52)):
            a_, b_ = (-l / 2, 0, z(-l / 2) + h), (l / 2, 0, z(l / 2) + h)
            if square or picket: m.beam(a_, b_, 0.045 if h == high else 0.03, 0.045 if h == high else 0.03, BLACK)
            else: m.tube(a_, b_, 0.022, BLACK, 6)
        if picket:
            k = max(2, round(l / 0.125))
            for i in range(1, k):
                s = -l / 2 + l * i / k; m.box((s - 0.008, -0.008, z(s) + 0.12), (s + 0.008, 0.008, z(s) + high - 0.16), BLACK, "z- z+")
        return p

    def lamp(self, x, y, z, heads=1, banner=0, base=0.0, turn=0.0, circuit="walk", set_=None):
        """The black fluted post with a caged lantern, 4.2 m, sometimes with a pair of maroon banners."""
        p = self.kit.panel(self.name("lamp"), "column", "steelColumn", (x, y, (min(z + base, 0.4) + z + base + 3.8) / 2), turn, 0.0, (0.22, z + base + 3.8 - min(z + base, 0.4), 0.22), 0, set=set_)
        m = p.mesh((x, y, z + base))
        m.lathe([(0.21, -0.02), (0.21, 0.10), (0.17, 0.16), (0.15, 0.50), (0.17, 0.55), (0.10, 0.66), (0.075, 0.74), (0.06, 3.30), (0.09, 3.34), (0.05, 3.42)], (0, 0, 0), BLACK, 12)
        m.lathe([(0.34, -0.35), (0.34, 0.03), (0.31, 0.06), (0.20, 0.06)], (0, 0, 0), CONCRETE, 16)  # cast footing
        spots = [(0.0, 3.42)] if heads == 1 else [(-0.42, 3.42), (0.42, 3.42)]
        if heads == 2:
            m.beam((-0.45, 0, 3.36), (0.45, 0, 3.36), 0.05, 0.05, BLACK)
        for u, h in spots:
            m.lathe([(0.05, 0.0), (0.12, 0.05), (0.13, 0.09)], (u, 0, h), BLACK, 8)
            m.lathe([(0.11, 0.09), (0.17, 0.52)], (u, 0, h), "paint#fff2d8@0!0.5", 8)
            for i in range(8):
                a = math.pi / 4 * i; m.beam((u + 0.115 * math.cos(a), 0.115 * math.sin(a), h + 0.09), (u + 0.18 * math.cos(a), 0.18 * math.sin(a), h + 0.53), 0.018, 0.018, BLACK, caps=False)
            m.lathe([(0.21, 0.52), (0.23, 0.55), (0.12, 0.70), (0.06, 0.74), (0.04, 0.82), (0.0, 0.86)], (u, 0, h), BLACK, 8)
            c, s = math.cos(turn), math.sin(turn)
            self.kit.light((x + u * c, y + u * s, z + base + h + 0.35), "#ffd7a1", 2300 if heads == 1 else 1500, 16, circuit)
        for k in range(banner):
            side = 1 if k == 0 else -1
            m.tube((0, 0, 3.05), (side * 0.72, 0, 3.05), 0.012, BLACK, 5); m.tube((0, 0, 1.95), (side * 0.72, 0, 1.95), 0.012, BLACK, 5)
            a, b = sorted((side * 0.08, side * 0.70))
            for o in (1, -1):
                m.face([(a, 0.008 * o, 1.97), (b, 0.008 * o, 1.97), (b, 0.008 * o, 3.03), (a, 0.008 * o, 3.03)], "canvas#501214@0.1", (0, o, 0))
                # A pair reads as one: the name on the first, the year on the second. The same words on both looked like a printing error.
                [m.text(word, ((a + b) / 2, 0.01 * o, 2.62 - 0.17 * i), 0.13 if k == 0 or i else 0.075, CREAMY, 0.003, right=(-o, 0, 0), fit=b - a, font="serif") for i, word in enumerate(NAMES["TEXAS STATE"].split() if k == 0 else ("SINCE", "1899"))]
        return p

    def bench(self, x, y, z, turn=0.0, set_=None):
        """Black strap metal, curved back, armrest in the middle."""
        def draw(m, w, d, h):
            b = -h / 2
            seat = [(-0.24, 0.40), (-0.10, 0.44), (0.06, 0.43), (0.18, 0.44), (0.25, 0.52), (0.29, 0.66), (0.32, 0.82)]
            for (y0, z0), (y1, z1) in zip(seat, seat[1:]):
                n = max(1, round(math.dist((y0, z0), (y1, z1)) / 0.075))
                for i in range(n):
                    t0, t1 = i / n, (i + 0.72) / n; q = lambda t: (y0 + (y1 - y0) * t, b + z0 + (z1 - z0) * t)
                    (ya, za), (yb, zb) = q(t0), q(t1)
                    for s in (1, -1): m.face([(-w / 2, ya, za), (w / 2, ya, za), (w / 2, yb, zb), (-w / 2, yb, zb)], BLACK, (0, -(zb - za) * s, (yb - ya + 0.001) * s))
            for u in (-w / 2, 0, w / 2):
                m.beam((u, -0.22, b), (u, -0.20, b + 0.62), 0.03, 0.05, BLACK, up=(1, 0, 0)); m.beam((u, 0.24, b), (u, 0.30, b + 0.80), 0.03, 0.05, BLACK, up=(1, 0, 0)); m.beam((u, -0.24, b + 0.62), (u, 0.27, b + 0.62), 0.04, 0.03, BLACK)
        return self.block(x - 0.9, y - 0.3, x + 0.9, y + 0.3, z, z + 0.85, BLACK, turn=turn, build="railing", set_=set_, draw=draw)

    def bin(self, x, y, z, set_=None):
        def draw(m, w, d, h):
            for i in range(18):
                a = 2 * math.pi * i / 18; m.box((0.27 * math.cos(a) - 0.03, 0.27 * math.sin(a) - 0.03, -h / 2 + 0.05), (0.27 * math.cos(a) + 0.03, 0.27 * math.sin(a) + 0.03, h / 2 - 0.12), BLACK, "z- z+")
            m.lathe([(0.24, -h / 2 + 0.02), (0.24, h / 2 - 0.1)], (0, 0, 0), "paint#2b2b2e@0.3", 10); m.lathe([(0.32, h / 2 - 0.13), (0.32, h / 2 - 0.05), (0.24, h / 2), (0.14, h / 2), (0.13, h / 2 - 0.1)], (0, 0, 0), BLACK, 12)
        return self.block(x - 0.3, y - 0.3, x + 0.3, y + 0.3, z, z + 0.95, BLACK, build="metalSheet", set_=set_, draw=draw)

    def pot(self, x, y, z, r=0.62, set_=None):
        """A big rounded cream pot with a spiky plant."""
        def draw(m, w, d, h):
            b = -h / 2; k = r / 0.62
            m.lathe([(0.30 * k, b - 0.1), (0.34 * k, b), (0.56 * k, b + 0.30), (0.62 * k, b + 0.55), (0.55 * k, b + 0.80), (0.47 * k, b + 0.90), (0.52 * k, b + 0.96), (0.46 * k, b + 0.98), (0.42 * k, b + 0.90)], (0, 0, 0), "concrete#d9ccb4@0.4", 14)
            m.face([(0.43 * k * math.cos(2 * math.pi * i / 12), 0.43 * k * math.sin(2 * math.pi * i / 12), b + 0.90) for i in range(12)], "gravelRoof#4b3a2b@0.6", (0, 0, 1))
            for i in range(26):
                a, e = i * 2.4, 0.35 + (i * 37 % 26) / 26 * 1.0; l = 0.62 + (i * 13 % 7) * 0.03
                tip = (l * math.cos(a) * math.cos(e), l * math.sin(a) * math.cos(e), b + 0.92 + l * math.sin(e)); s = (-math.sin(a) * 0.022, math.cos(a) * 0.022, 0)
                o = (0.05 * math.cos(a), 0.05 * math.sin(a), b + 0.90)
                for f in (1, -1): m.face([add(o, s), add(o, mul(s, -1)), tip], "paint#5d7049@0.2", (-math.sin(e) * math.cos(a) * f, -math.sin(e) * math.sin(a) * f, math.cos(e) * f))
        return self.block(x - r * 0.9, y - r * 0.9, x + r * 0.9, y + r * 0.9, z, z + 0.98, CREAMY, set_=set_, draw=draw)

    def patio(self, x, y, z, turn=0.0, chairs=4, set_=None):
        """The round black steel table of the campus terraces with its slatted armchairs."""
        def draw(m, w, d, h):
            b = -h / 2
            m.lathe([(0.03, h - 0.03), (0.56, h - 0.03), (0.58, h - 0.015), (0.56, h), (0.0, h)], (0, 0, b), BLACK, 16); m.lathe([(0.26, 0.0), (0.24, 0.03), (0.045, 0.06), (0.045, h - 0.03)], (0, 0, b), BLACK, 8)
            for k in range(chairs):
                a = 2 * math.pi * (k + 0.5) / chairs + ((k * 7) % 5 - 2) * 0.09; r = 0.98 + (k * 3 % 4) * 0.05; o, s = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
                q = lambda u, v, e: (o[0] * (r + v) + s[0] * u, o[1] * (r + v) + s[1] * u, b + e)
                for i in range(6):
                    v = -0.24 + i * 0.085
                    for up in (1, -1): m.face([q(-0.27, v, 0.43), q(0.27, v, 0.43), q(0.27, v + 0.06, 0.43), q(-0.27, v + 0.06, 0.43)], BLACK, (0, 0, up))
                for i in range(6):
                    u = -0.25 + i * 0.09
                    for out in (1, -1): m.face([q(u, 0.25, 0.45), q(u + 0.055, 0.25, 0.45), q(u + 0.055, 0.36, 0.92), q(u, 0.36, 0.92)], BLACK, (o[0] * out, o[1] * out, 0.2 * out))
                m.beam(q(-0.28, 0.36, 0.92), q(0.28, 0.36, 0.92), 0.04, 0.03, BLACK)
                for e in (-0.29, 0.29): m.beam(q(e, -0.24, 0), q(e, -0.24, 0.64), 0.03, 0.03, BLACK, up=(*o, 0), caps=False); m.beam(q(e, 0.27, 0), q(e, 0.29, 0.70), 0.03, 0.03, BLACK, up=(*o, 0), caps=False); m.beam(q(e, -0.27, 0.65), q(e, 0.29, 0.70), 0.045, 0.02, BLACK)
        return self.block(x - 0.5, y - 0.5, x + 0.5, y + 0.5, z, z + 0.75, BLACK, turn=turn, build="metalSheet", set_=set_, draw=draw)

    def planter(self, x0, y0, x1, y1, z, high, wall=CONCRETE, cap=None, turn=0.0, seed=1, thick=0.22, leaf=("paint#5d7049@0.2", "paint#6f7a48@0.2", "paint#8a7f55@0.25"), set_=None):
        """A raised bed: a low wall round soil, with tufts of grass and low shrubs in winter colours."""
        def draw(m, w, d, h):
            a, b, t = w / 2, d / 2, h / 2; m.box((-a, -b, -t - 0.3), (a, b, t), wall, "z- z+"); i, j = a - thick, b - thick
            for lo, hi in (((-a, -b), (a, -j)), ((-a, j), (a, b)), ((-a, -j), (-i, j)), ((i, -j), (a, j))): m.box((lo[0], lo[1], t - 0.06), (hi[0], hi[1], t + 0.02), cap or wall, "z-")
            m.face([(-i, -j, t - 0.04), (i, -j, t - 0.04), (i, j, t - 0.04), (-i, j, t - 0.04)], "gravelRoof#4b3a2b@0.6", (0, 0, 1)); n = seed * 7919 + 13
            for _ in range(max(3, round(w * d * 1.5))):
                n = (n * 1103515245 + 12345) % 2147483648; px = -i + 0.2 + (n >> 4) % 1000 / 1000 * (2 * i - 0.4); py = -j + 0.2 + (n >> 15) % 1000 / 1000 * (2 * j - 0.4); tone = leaf[(n >> 9) % len(leaf)]; tall = 0.28 + (n >> 12) % 40 / 100
                for k in range(9):
                    g, e = k * 2.4 + n % 7, 0.7 + (k * 5 % 9) / 9 * 0.8; tip = (px + tall * math.cos(g) * math.cos(e), py + tall * math.sin(g) * math.cos(e), t - 0.04 + tall * math.sin(e)); s = (-math.sin(g) * 0.03, math.cos(g) * 0.03)
                    for f in (1, -1): m.face([(px + s[0], py + s[1], t - 0.05), (px - s[0], py - s[1], t - 0.05), tip], tone, (-math.sin(e) * math.cos(g) * f, -math.sin(e) * math.sin(g) * f, math.cos(e) * f))
        return self.block(x0, y0, x1, y1, z, z + high, wall, turn=turn, set_=set_, draw=draw)

    def totem(self, x, y, z, turn, title, lines=(), set_=None):
        """The upright maroon campus sign: cream header with the university, then the building."""
        def draw(m, w, d, h):
            b = -h / 2
            for s in (-1, 1): m.box((s * (w / 2 - 0.05) - 0.05, -0.06, b - 0.2), (s * (w / 2 - 0.05) + 0.05, 0.06, h / 2), "paint#6f6455@0.3", "z-")
            m.box((-w / 2 + 0.1, -0.04, b + 0.25), (w / 2 - 0.1, 0.04, h / 2 - 0.52), "paint#5a1f26@0.15"); m.box((-w / 2 + 0.1, -0.045, h / 2 - 0.52), (w / 2 - 0.1, 0.045, h / 2 - 0.04), "paint#ded5c0@0.1")
            for o in (1, -1):
                r = (-o, 0, 0); first, rest = NAMES["TEXAS STATE UNIVERSITY"].rsplit(" ", 1); face = w - 0.24
                m.text(first, (0, 0.046 * o, h / 2 - 0.25), 0.12, "paint#501214@0.1", 0.003, right=r, fit=face, font="serif"); m.text(rest, (0, 0.046 * o, h / 2 - 0.41), 0.085, "paint#501214@0.1", 0.003, right=r, fit=face, font="serif")
                m.text(title, (0, 0.041 * o, h / 2 - 0.86), 0.20, CREAMY, 0.003, right=r, fit=face)
                for i, line in enumerate(lines): m.text(line, (0, 0.041 * o, h / 2 - 1.10 - i * 0.12), 0.075, CREAMY, 0.002, right=r, fit=face)
        return self.block(x - 0.6, y - 0.07, x + 0.6, y + 0.07, z, z + 2.35, MAROON, turn=turn, build="metalSheet", set_=set_, draw=draw)

    def bollard(self, x, y, z, set_=None):
        return self.block(x - 0.09, y - 0.09, x + 0.09, y + 0.09, z, z + 0.9, BLACK, build="steelColumn", set_=set_, draw=lambda m, w, d, h: m.lathe([(0.085, -h / 2 - 0.2), (0.085, h / 2 - 0.08), (0.06, h / 2 - 0.02), (0.0, h / 2)], (0, 0, 0), BLACK, 16))
