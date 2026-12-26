"""Geometry kit for Old Main and the Quad. Writes model.glb for `hero.ts build` without starting Blender.

Axes are the ones in HERO.md: x right, y toward the front, z up, metres. A panel's own space has x along it, z up and
+y outdoors. Meshes are authored in a frame parallel to their panel but with a shared origin (a facade, a roof plane or
the building), because texture coordinates follow mesh space: brick courses then run on from panel to panel.
"""

import json
import math
import re
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
LAYERS = {layer["name"] for layer in json.loads((ROOT / "src/client/world/buildings/palette.json").read_text())["layers"]}


def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def mul(a, k): return (a[0] * k, a[1] * k, a[2] * k)
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def unit(a):
    n = math.sqrt(dot(a, a))
    return (a[0] / n, a[1] / n, a[2] / n) if n > 1e-12 else (0.0, 0.0, 1.0)


def newell(points):
    x = y = z = 0.0
    for (ax, ay, az), (bx, by, bz) in zip(points, points[1:] + points[:1]):
        x += (ay - by) * (az + bz); y += (az - bz) * (ax + bx); z += (ax - bx) * (ay + by)
    return (x, y, z)


def clip(poly, a, b, c):
    """The part of a 2D polygon where a*x + b*y <= c."""
    out = []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        dp, dq = a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c
        if dp <= 1e-9: out.append(p)
        if (dp < -1e-9 and dq > 1e-9) or (dp > 1e-9 and dq < -1e-9):
            t = dp / (dp - dq)
            out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    clean = []
    for p in out:
        if not clean or math.hypot(p[0] - clean[-1][0], p[1] - clean[-1][1]) > 1e-4: clean.append(p)
    if len(clean) > 1 and math.hypot(clean[0][0] - clean[-1][0], clean[0][1] - clean[-1][1]) < 1e-4: clean.pop()
    return clean


def area2(poly):
    return sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(poly, poly[1:] + poly[:1])) / 2


class Arch:
    """The head of an opening. `at(w)` is its curve moved inwards by w, left to right."""

    def __init__(self, c, half, spring, kind="round", rise=0.0, n=12):
        self.c, self.half, self.spring, self.kind, self.n = c, half, spring, kind, n
        self.rise = half if kind == "round" else rise

    def top(self, w=0.0): return max(p[1] for p in self.at(w))

    def at(self, w=0.0):
        c, h, zs, r, n = self.c, self.half, self.spring, self.rise, self.n
        if self.kind == "flat": return [(c - h + w, zs - w), (c + h - w, zs - w)]
        if self.kind == "round":
            return [(c - (h - w) * math.cos(math.pi * i / n), zs + (h - w) * math.sin(math.pi * i / n)) for i in range(n + 1)]
        if self.kind == "seg":
            big = (h * h + r * r) / (2 * r); zc = zs + r - big; q = big - w; a = math.asin(min(1, (h - w) / q))
            return [(c + q * math.sin(a * (2 * i / n - 1)), zc + q * math.cos(a * (2 * i / n - 1))) for i in range(n + 1)]
        if self.kind == "gothic":
            big = (h * h + r * r) / (2 * h); q = big - w; a = math.acos((big - h) / q); m = n // 2
            left = [(c - h + big - q * math.cos(a * i / m), zs + q * math.sin(a * i / m)) for i in range(m + 1)]
            return left + [(2 * c - x, z) for x, z in reversed(left[:-1])]
        if self.kind == "super":  # squared shoulders, like the stone hoods over the ground-floor windows
            out = []
            for i in range(n + 1):
                t = math.pi * i / n; k, s = math.cos(t), math.sin(t)
                out.append((c - (h - w) * math.copysign(abs(k) ** 0.55, k), zs + (r - w) * abs(s) ** 0.75))
            return out
        raise ValueError(self.kind)

    def outline(self, bottom, w=0.0):
        """Closed round the opening from the bottom left, up, over and down."""
        pts = self.at(w)
        return [(self.c - self.half + w, bottom), *pts, (self.c + self.half - w, bottom)]


class Mesh:
    def __init__(self, kit): self.kit, self.parts, self.shades, self.spots = kit, {}, {}, {}  # shades: corner -> (occlusion, dirt or -1, brightness); spots: corner -> place on the sheet of prints

    def _part(self, material):
        self.kit.check(material)
        return self.parts.setdefault(material, ([], [], []))

    @property
    def triangles(self): return sum(len(p[2]) // 3 for p in self.parts.values())

    def face(self, points, material, toward=None, normals=None):
        """A flat convex polygon. `toward` says which side is seen; without it the points run counter-clockwise."""
        points = [tuple(map(float, p)) for p in points]
        n = newell(points)
        if dot(n, n) < 1e-14: return
        n = unit(n)
        if toward is not None and dot(n, toward) < 0:
            points, n = points[::-1], mul(n, -1)
            if normals: normals = normals[::-1]
        pos, nor, idx = self._part(material)
        base = len(pos)
        pos.extend(points); nor.extend(normals or [n] * len(points))
        for i in range(2, len(points)): idx.extend((base, base + i - 1, base + i))

    def quad(self, a, b, c, d, material, toward=None): self.face([a, b, c, d], material, toward)

    def box(self, low, high, material, skip=""):
        """Sides are named by axis and sign: 'x-', 'z+'."""
        (x0, y0, z0), (x1, y1, z1) = [min(a, b) for a, b in zip(low, high)], [max(a, b) for a, b in zip(low, high)]
        sides = {
            "x-": ([(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], (-1, 0, 0)), "x+": ([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], (1, 0, 0)),
            "y-": ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (0, -1, 0)), "y+": ([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], (0, 1, 0)),
            "z-": ([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], (0, 0, -1)), "z+": ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1)),
        }
        left_out = skip.split()
        for name, (pts, n) in sides.items():
            if name not in left_out: self.face(pts, material, n)

    def beam(self, a, b, width, height, material, up=(0, 0, 1), caps=True):
        """A square bar between two points, `height` measured along `up`."""
        d = unit(sub(b, a)); side = unit(cross(d, up)) if abs(dot(d, up)) < 0.999 else (1, 0, 0); top = cross(side, d)
        s, t = mul(side, width / 2), mul(top, height / 2)
        ring = lambda p: [add(add(p, mul(s, i)), mul(t, j)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        p, q = ring(a), ring(b)
        for i, n in enumerate((mul(top, -1), side, top, mul(side, -1))):
            j = (i + 1) % 4
            self.face([p[i], p[j], q[j], q[i]], material, n)
        if caps: self.face(p, material, mul(d, -1)); self.face(q, material, d)

    def tube(self, a, b, r, material, sides=8, r2=None, caps=True):
        r2 = r if r2 is None else r2
        d = unit(sub(b, a)); u = unit(cross((0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0), d)); v = cross(d, u)
        ring = [(math.cos(2 * math.pi * i / sides), math.sin(2 * math.pi * i / sides)) for i in range(sides)]
        n = [add(mul(u, c), mul(v, s)) for c, s in ring]
        for i in range(sides):
            j = (i + 1) % sides
            self.face([add(a, mul(n[i], r)), add(a, mul(n[j], r)), add(b, mul(n[j], r2)), add(b, mul(n[i], r2))], material, add(n[i], n[j]), [n[i], n[j], n[j], n[i]])
        if caps:
            if r > 0.004: self.face([add(a, mul(m, r)) for m in n], material, mul(d, -1))
            if r2 > 0.004: self.face([add(b, mul(m, r2)) for m in n], material, d)

    def lathe(self, profile, at, material, sides=12):
        """Turns (radius, height) pairs, bottom to top, about the vertical through `at`."""
        for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
            slope = unit((z1 - z0, 0, r0 - r1))
            for i in range(sides):
                t0, t1 = 2 * math.pi * i / sides, 2 * math.pi * (i + 1) / sides
                pt = lambda r, z, t: (at[0] + r * math.cos(t), at[1] + r * math.sin(t), at[2] + z)
                nn = lambda t: (slope[0] * math.cos(t), slope[0] * math.sin(t), slope[2])
                pts, ns = [pt(r0, z0, t0), pt(r0, z0, t1), pt(r1, z1, t1), pt(r1, z1, t0)], [nn(t0), nn(t1), nn(t1), nn(t0)]
                if r0 < 1e-5: pts, ns = pts[1:], ns[1:]
                elif r1 < 1e-5: pts, ns = pts[:3], ns[:3]
                self.face(pts, material, nn((t0 + t1) / 2), ns)

    def grid(self, rows, material, toward, smooth=True):
        """A curved sheet through rows of points."""
        h, w = len(rows), len(rows[0])
        cell = [[newell([rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]) for j in range(w - 1)] for i in range(h - 1)]
        flip = sum(dot(c, toward) for r in cell for c in r) < 0
        def normal(i, j):
            n = (0.0, 0.0, 0.0)
            for a in (i - 1, i):
                for b in (j - 1, j):
                    if 0 <= a < h - 1 and 0 <= b < w - 1: n = add(n, unit(cell[a][b]))
            return unit(mul(n, -1) if flip else n)
        for i in range(h - 1):
            for j in range(w - 1):
                pts = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]
                ns = [normal(i, j), normal(i, j + 1), normal(i + 1, j + 1), normal(i + 1, j)] if smooth else None
                n = cell[i][j]
                self.face(pts, material, mul(n, -1) if flip else n, ns)

    def figure(self, name, at, turn, material, level=0, size=1.0):
        """A sculpture from sculpted/, turned about the vertical. Level 1 is its silhouette for the distance."""
        data = (Path(__file__).resolve().parent / f"sculpted/{name}.bin").read_bytes(); o = 4
        for _ in range(level + 1): v, f = struct.unpack_from("<2I", data, o); start = o + 8; o = start + v * 24 + f * 12
        p, n, i = (struct.unpack_from(f"<{k}{t}", data, q) for k, t, q in ((v * 3, "f", start), (v * 3, "f", start + v * 12), (f * 3, "I", start + v * 24)))
        c, s = math.cos(turn), math.sin(turn); pos, nor, idx = self._part(material); base = len(pos)
        pos.extend((at[0] + (p[k] * c - p[k + 1] * s) * size, at[1] + (p[k] * s + p[k + 1] * c) * size, at[2] + p[k + 2] * size) for k in range(0, v * 3, 3))
        nor.extend((n[k] * c - n[k + 1] * s, n[k] * s + n[k + 1] * c, n[k + 2]) for k in range(0, v * 3, 3)); idx.extend(base + k for k in i)

    # Upright work. Coordinates are (along, out, up): the wall plane is y = const and +y is outdoors.

    def upright(self, points, y, material, out=1): self.face([(s, y, z) for s, z in points], material, (0, out, 0))

    def pierced(self, s0, s1, z0, z1, y, material, arch=None, sill=None, out=1):
        """A wall face with an arched hole that starts at `sill`."""
        if not arch: return self.upright([(s0, z0), (s1, z0), (s1, z1), (s0, z1)], y, material, out)
        pts = arch.at(); left, right = pts[0][0], pts[-1][0]
        if left - s0 > 1e-4: self.upright([(s0, z0), (left, z0), (left, z1), (s0, z1)], y, material, out)
        if s1 - right > 1e-4: self.upright([(right, z0), (s1, z0), (s1, z1), (right, z1)], y, material, out)
        if sill - z0 > 1e-4: self.upright([(left, z0), (right, z0), (right, sill), (left, sill)], y, material, out)
        for p, q in zip(pts, pts[1:]):
            if z1 - max(p[1], q[1]) > 1e-4: self.upright([p, q, (q[0], z1), (p[0], z1)], y, material, out)

    def reveal(self, arch, sill, y0, y1, material, bottom=None):
        """The inside faces of a hole between two depths."""
        pts = arch.outline(sill)
        mid = (arch.c, (sill + arch.spring) / 2)
        for p, q in zip(pts, pts[1:]):
            if math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-5: continue
            m = (mid[0] - (p[0] + q[0]) / 2, 0, mid[1] - (p[1] + q[1]) / 2)
            self.quad((p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1]), material, m)
        self.quad((pts[0][0], y0, sill), (pts[-1][0], y0, sill), (pts[-1][0], y1, sill), (pts[0][0], y1, sill), bottom or material, (0, 0, 1))

    def band(self, outer, inner, y0, y1, material, joints=0, gap=0.012, ends=True, back=False):
        """A strip between two matching curves, standing from y0 out to y1. `joints` cuts it into stones."""
        n = len(outer) - 1
        cuts = [(0, n)] if not joints else [(round(n * i / joints), round(n * (i + 1) / joints)) for i in range(joints)]
        lerp = lambda p, q, t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
        for first, last in cuts:
            if first == last: continue
            o, i = list(outer[first:last + 1]), list(inner[first:last + 1])
            if joints:
                for line in (o, i):
                    if first > 0:
                        l = math.dist(line[0], line[1]); line[0] = lerp(line[0], line[1], min(0.4, gap / 2 / max(l, 1e-6)))
                    if last < n:
                        l = math.dist(line[-1], line[-2]); line[-1] = lerp(line[-1], line[-2], min(0.4, gap / 2 / max(l, 1e-6)))
            for a, b, c, d in zip(o, o[1:], i[1:], i):
                self.upright([a, b, c, d], y1, material)
                if back: self.upright([a, b, c, d], y0, material, -1)
                if math.dist(a, b) > 1e-5:
                    m = ((a[0] + b[0] - c[0] - d[0]), 0, (a[1] + b[1] - c[1] - d[1]))
                    self.quad((*a[:1], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]), material, m)
                    self.quad((d[0], y0, d[1]), (c[0], y0, c[1]), (c[0], y1, c[1]), (d[0], y1, d[1]), material, mul(m, -1))
            if ends or joints:
                for p, q, r in ((o[0], i[0], o[1]), (o[-1], i[-1], o[-2])):
                    self.quad((p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1]), material, (p[0] - r[0], 0, p[1] - r[1]))

    def sweep(self, profile, s0, s1, material, mitre0=0, mitre1=0, caps=False):
        """Runs a cornice along a wall. `profile` is (out, up) from the bottom at the wall to the top at the wall.
        A mitre of 1 meets the next wall round an outside corner, -1 in an inside corner."""
        for (y0, z0), (y1, z1) in zip(profile, profile[1:]):
            if math.hypot(y1 - y0, z1 - z0) < 1e-5: continue
            pts = [(s0 - mitre0 * y0, y0, z0), (s1 + mitre1 * y0, y0, z0), (s1 + mitre1 * y1, y1, z1), (s0 - mitre0 * y1, y1, z1)]
            self.face(pts, material, (0, z1 - z0, y0 - y1))
        if caps:
            for s, m, n in ((s0, -mitre0, -1), (s1, mitre1, 1)): self.face([(s + m * y, y, z) for y, z in profile], material, (n, 0, 0))

    def text(self, words, at, height, material, depth=0.01, right=(1, 0, 0), up=(0, 0, 1), centre=True, fit=None, font="sans", solid=0.0):
        """Flat capitals of true letter shape. `at` is the baseline, its middle when centred. `fit` is the width of the face
        they stand on: they shrink to leave 5% free at each end, and a sign that cannot hold its words is an error."""
        depth = abs(depth)  # always in front of the face, whichever way it looks: letters level with it flicker
        if fit is None: raise ValueError(f"say how wide the face under '{words}' is")
        words = words.upper()
        for real, game in NAMES.items():
            if real != game and re.search(rf"\b{re.escape(real)}\b", words): raise ValueError(f"'{words}' shows the real name {real}")
        glyphs = LETTERS[font]; loose = 0.05 if font == "sans" else 0.09
        wide = sum(glyphs[c]["w"] + loose for c in words) - loose; height = min(height, 0.9 * fit / wide)
        if height < 0.015: raise ValueError(f"'{words}' does not fit in {fit} m")
        n = cross(right, up); x = -wide / 2 if centre else 0.0; pos, nor, idx = self._part(material)
        for c in words:
            g = glyphs[c]; put = lambda p, d: add(add(add(at, mul(right, (x + p[0]) * height)), mul(up, p[1] * height)), mul(n, d))
            base = len(pos); pos.extend(put(p, depth) for p in g["p"]); nor.extend([n] * len(g["p"])); idx.extend(base + i for f in g["f"] for i in f)
            if solid:
                base = len(pos); pos.extend(put(p, depth - solid) for p in g["p"]); nor.extend([mul(n, -1)] * len(g["p"])); idx.extend(base + i for f in g["f"] for i in f[::-1])
                edges = {(f[i], f[(i + 1) % 3]) for f in g["f"] for i in range(3)}
                for i, j in edges:
                    if (j, i) not in edges: self.quad(put(g["p"][i], depth), put(g["p"][i], depth - solid), put(g["p"][j], depth - solid), put(g["p"][j], depth), material)
            x += g["w"] + loose
        return height


def _names():
    """The one list of changed names, content/names.ts."""
    text = (ROOT / "content/names.ts").read_text()
    found = {a or b or k: c or d for a, b, k, c, d in re.findall(r"""^  (?:'([^']+)'|"([^"]+)"|(\w+)): (?:'([^']+)'|"([^"]+)"),$""", text, re.M)}
    lines = len(re.findall(r"^  [^\s/].*,$", text, re.M))
    if len(found) != lines: raise ValueError(f"read {len(found)} of {lines} names in content/names.ts")
    return found


NAMES, LETTERS = _names(), json.loads((Path(__file__).resolve().parent / "letters.json").read_text())


class Panel:
    """One breakable piece. `center` is in building space; `yaw` turns it about the vertical and `tilt` lowers its +y side."""

    def __init__(self, kit, name, kind, build, center, yaw, tilt, size, storey, **props):
        self.kit, self.name, self.kind, self.center, self.yaw, self.tilt = kit, name, kind, tuple(center), yaw, tilt
        self.props = {"panel": kind, "build": build, "storey": storey, "size": [round(v, 4) for v in size]}
        self.props.update({k: v for k, v in props.items() if v is not None})
        self.meshes = {}

    def local(self, p):
        """Building space to this panel's space."""
        x, y, z = sub(p, self.center); c, s = math.cos(self.yaw), math.sin(self.yaw)
        x, y = x * c + y * s, y * c - x * s
        c, s = math.cos(self.tilt), math.sin(self.tilt)
        return (x, y * c - z * s, y * s + z * c)

    def mesh(self, origin=None, inside=False, tag=""):
        """A mesh whose axes are this panel's and whose origin is a point of the building."""
        origin = self.center if origin is None else tuple(origin)
        return self.meshes.setdefault((origin, inside, tag), Mesh(self.kit))

    def box_mesh(self, inside=False):
        """Building axes for unturned panels: origin at the building's own."""
        return self.mesh((0, 0, 0), inside)


class Facade:
    """A straight outer wall from a to b, walked clockwise seen from above, so outdoors is on the left.
    Mesh coordinates are (metres from a, metres out, height)."""

    def __init__(self, kit, name, a, b, mitre0=0, mitre1=0):
        self.kit, self.name, self.a, self.b, self.mitre0, self.mitre1 = kit, name, a, b, mitre0, mitre1
        self.length = math.hypot(b[0] - a[0], b[1] - a[1])
        self.dir = ((b[0] - a[0]) / self.length, (b[1] - a[1]) / self.length)
        self.yaw = math.atan2(self.dir[1], self.dir[0])
        self.origin = (a[0], a[1], 0.0)

    def point(self, s, d=0.0, z=0.0): return (self.a[0] + self.dir[0] * s - self.dir[1] * d, self.a[1] + self.dir[1] * s + self.dir[0] * d, z)

    def panel(self, name, s0, s1, z0, z1, build, thickness, storey, kind="wall", out=0.0, opening=None, **props):
        """`opening` is (s0, z0, s1, z1) in the facade's own coordinates. The outer face stands at `out`."""
        c, h = (s0 + s1) / 2, (z0 + z1) / 2
        if opening: props["opening"] = [round(v, 4) for v in (opening[0] - c, opening[1] - h, opening[2] - c, opening[3] - h)]
        return self.kit.panel(name, kind, build, self.point(c, out - thickness / 2, h), self.yaw, 0.0, (s1 - s0, z1 - z0, thickness), storey, **props)

    def mesh(self, panel, inside=False, tag=""): return panel.mesh(self.origin, inside, tag)


class Kit:
    def __init__(self, folder):
        self.folder = Path(folder).resolve()
        self.info = json.loads((self.folder / "hero.json").read_text())
        self.panels, self.names, self.far, self.lights, self.places, self.sheets = [], set(), [], [], [], []
        self._ok = set()

    def check(self, material):
        if material in self._ok: return
        name = material.split("#")[0].split("@")[0].split("!")[0]
        if name != "glass" and name not in LAYERS: raise ValueError(f"{name} is not in palette.json")
        self._ok.add(material)

    # Places in the world, for lights, spawns and PLACES.md.
    def world(self, p):
        (ox, oy, oz), yaw = self.info["origin"], self.info["yaw"]
        c, s = math.cos(yaw), math.sin(yaw); x, z = p[0], -p[1]
        return (round(ox + x * c + z * s, 2), round(oy + p[2], 2), round(oz - x * s + z * c, 2))

    def light(self, p, color, candela, radius, circuit, **more):
        self.lights.append({"position": self.world(p), "color": color, "candela": candela, "radius": radius, "circuit": circuit, **more})

    def place(self, group, name, p, note=""): self.places.append((group, name, self.world(p), note))

    def panel(self, name, kind, build, center, yaw=0.0, tilt=0.0, size=(1, 1, 0.1), storey=0, **props):
        if name in self.names: raise ValueError(f"two panels are called {name}")
        if min(size) < 0.02: raise ValueError(f"{name} has no size: {size}")
        self.names.add(name)
        p = Panel(self, name, kind, build, center, yaw, tilt, size, storey, **props)
        self.panels.append(p)
        return p

    def slab(self, name, x0, y0, x1, y1, top, thickness, build, storey, over=None, under=None, kind="floor", outline=None, edge=None, inside=True, **props):
        """A level floor whose upper face is at `top`. Meshes use building coordinates."""
        c = ((x0 + x1) / 2, (y0 + y1) / 2, top - thickness / 2)
        if outline: props["outline"] = [round(v, 4) for p in outline for v in (p[0] - c[0], p[1] - c[1])]
        p = self.panel(name, kind, build, c, 0.0, 0.0, (x1 - x0, y1 - y0, thickness), storey, **props)
        m = p.box_mesh(inside)
        ring = outline or [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        if over: m.face([(x, y, top) for x, y in ring], over, (0, 0, 1))
        if under: m.face([(x, y, top - thickness) for x, y in ring], under, (0, 0, -1))
        if edge:
            for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
                n = (by - ay, ax - bx, 0) if area2(ring) > 0 else (ay - by, bx - ax, 0)
                m.quad((ax, ay, top - thickness), (bx, by, top - thickness), (bx, by, top), (ax, ay, top), edge, n)
        return p

    def slope(self, name, corners, build, storey, over, under=None, step=(3.4, 3.2), thickness=0.2, kind="roof", back="lumber#8f6b47", each=None, drop=()):
        """Cuts a flat, tilted, convex sheet into panels. `corners` are points in space on the upper face, any order round it.
        Mesh coordinates are (along, down the slope, out) from the first corner. `drop` names cells to leave open."""
        n = unit(newell(list(corners)))
        if n[2] < 0: n = mul(n, -1)
        self.sheets.append((list(corners), over, n))
        flat = math.hypot(n[0], n[1])
        down = (n[0] / flat, n[1] / flat)  # the way it falls, seen from above
        yaw = math.atan2(down[1], down[0]) - math.pi / 2
        tilt = math.acos(max(-1, min(1, n[2])))
        x = (math.cos(yaw), math.sin(yaw), 0.0); y = (down[0] * math.cos(tilt), down[1] * math.cos(tilt), -math.sin(tilt))
        o = corners[0]
        poly = [(dot(sub(c, o), x), dot(sub(c, o), y)) for c in corners]
        if area2(poly) < 0: poly = poly[::-1]
        u0, u1 = min(p[0] for p in poly), max(p[0] for p in poly); v0, v1 = min(p[1] for p in poly), max(p[1] for p in poly)
        nu, nv = max(1, round((u1 - u0) / step[0])), max(1, round((v1 - v0) / step[1]))
        made = []
        for j in range(nv):
            for i in range(nu):
                a, b, c, d = u0 + (u1 - u0) * i / nu, u0 + (u1 - u0) * (i + 1) / nu, v0 + (v1 - v0) * j / nv, v0 + (v1 - v0) * (j + 1) / nv
                cell = clip(clip(clip(clip(poly, -1, 0, -a), 1, 0, b), 0, -1, -c), 0, 1, d)
                if len(cell) < 3 or abs(area2(cell)) < 0.04 or (i, j) in drop: continue
                a, b = min(p[0] for p in cell), max(p[0] for p in cell); c, d = min(p[1] for p in cell), max(p[1] for p in cell)
                mu, mv = (a + b) / 2, (c + d) / 2
                centre = add(add(add(o, mul(x, mu)), mul(y, mv)), mul(n, -thickness / 2))
                full = len(cell) == 4 and abs(area2(cell) - (b - a) * (d - c)) < 1e-3
                p = self.panel(f"{name}.{j}.{i}", kind, build, centre, yaw, tilt, (b - a, d - c, thickness), storey,
                               outline=None if full else [round(v, 4) for q in cell for v in (q[0] - mu, q[1] - mv)])
                m = p.mesh(o)
                m.face([(q[0], q[1], 0) for q in cell], over, (0, 0, 1))
                if back: m.face([(q[0], q[1], -0.02) for q in cell], back, (0, 0, -1))  # keeps the sun and the sky out
                p.cell, p.frame = cell, (o, x, y, n)
                if each: each(p, cell)
                made.append(p)
        return made

    def write(self):
        """model.glb, plus lights.json when there are lamps."""
        blob, views, accessors, meshes, nodes, materials, slots = bytearray(), [], [], [], [], [], {}

        def store(data, kind, count, component, low=None, high=None):
            while len(blob) % 4: blob.append(0)
            views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)}); blob.extend(data)
            a = {"bufferView": len(views) - 1, "componentType": component, "count": count, "type": kind}
            if low: a["min"], a["max"] = low, high
            accessors.append(a)
            return len(accessors) - 1

        def export(mesh):
            prims = []
            for spec, (pos, nor, idx) in mesh.parts.items():
                shade, spot = mesh.shades.get(spec), mesh.spots.get(spec)
                if spec not in slots: slots[spec] = len(materials); materials.append({"name": spec})
                p = [(x, z, -y) for x, y, z in pos]; n = [(x, z, -y) for x, y, z in nor]
                flat = [v for q in p for v in q]
                at = store(struct.pack(f"<{len(flat)}f", *flat), "VEC3", len(p), 5126, [min(q[i] for q in p) for i in range(3)], [max(q[i] for q in p) for i in range(3)])
                nt = store(struct.pack(f"<{len(n) * 3}f", *[v for q in n for v in q]), "VEC3", len(n), 5126)
                it = store(struct.pack(f"<{len(idx)}I", *idx), "SCALAR", len(idx), 5125)
                named = {"POSITION": at, "NORMAL": nt}
                if shade: named["_SHADE"] = store(struct.pack(f"<{len(p) * 3}f", *[v for i in range(len(p)) for v in shade.get(i, (1.0, -1.0, 1.0))]), "VEC3", len(p), 5126)
                if spot: named["_PRINT"] = store(struct.pack(f"<{len(p) * 2}f", *[v for i in range(len(p)) for v in spot.get(i, (0.0, 0.0))]), "VEC2", len(p), 5126)
                prims.append({"attributes": named, "indices": it, "material": slots[spec]})
            meshes.append({"primitives": prims})
            return len(meshes) - 1

        roots = []
        for p in self.panels:
            cz, sz, cx, sx = math.cos(p.yaw / 2), math.sin(p.yaw / 2), math.cos(-p.tilt / 2), math.sin(-p.tilt / 2)
            q = (cz * sx, sz * sx, sz * cx, cz * cx)  # turn about z, then tilt about its own x
            node = {"name": p.name, "translation": [p.center[0], p.center[2], -p.center[1]], "rotation": [q[0], q[2], -q[1], q[3]], "extras": p.props, "children": []}
            me = len(nodes); nodes.append(node); roots.append(me)
            for k, ((origin, inside, _), mesh) in enumerate(p.meshes.items()):
                if not mesh.parts: continue
                x, y, z = p.local(origin)
                child = {"name": f"{p.name}:{k}", "translation": [x, z, -y], "mesh": export(mesh)}
                if inside: child["extras"] = {"inside": 1}
                node["children"].append(len(nodes)); nodes.append(child)
            if not node["children"]: del node["children"]
        far = Mesh(self)
        for build in self.far: build(far)
        if far.parts: roots.append(len(nodes)); nodes.append({"name": "far", "mesh": export(far)})
        doc = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": roots}], "nodes": nodes, "meshes": meshes, "materials": materials,
               "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}
        text = json.dumps(doc, separators=(",", ":")).encode()
        text += b" " * (-len(text) % 4); blob.extend(b"\0" * (-len(blob) % 4))
        out = self.folder / "model.glb"
        out.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob)) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
        if self.lights: (self.folder / "lights.json").write_text(json.dumps({"lights": self.lights}, indent=1) + "\n")
        if self.places: self.write_places()
        count = lambda inside: sum(m.triangles for p in self.panels for (_, i, _), m in p.meshes.items() if i == inside)
        print(f"{self.info['slug']}: {len(self.panels)} panels, {count(False)} triangles outside, {count(True)} inside, far {far.triangles}, {out.stat().st_size / 1e6:.1f} MB")

    def write_places(self):
        """PLACES.md for people and /tmp/<slug>-places.json for walk.ts."""
        Path(f"/tmp/{self.info['slug']}-places.json").write_text(json.dumps(self.places))
        head = self.folder / "NOTES.md"; lines = [f"# {self.info['name'] or self.info['slug']}: places", "", "World coordinates in metres: x east, y up, z south. y is the floor you stand on.", ""]
        for group in dict.fromkeys(p[0] for p in self.places):
            lines += [f"## {group}", "", "| Place | x | y | z | Note |", "|---|---|---|---|---|"]
            lines += [f"| {n} | {p[0]} | {p[1]} | {p[2]} | {note} |" for g, n, p, note in self.places if g == group] + [""]
        circuits = {}
        for l in self.lights: circuits[l["circuit"]] = circuits.get(l["circuit"], 0) + 1
        if circuits: lines += ["## Light circuits", "", "`lights.json` lists every lamp. Switch power by circuit.", "", ", ".join(f"`{k}` {v}" for k, v in sorted(circuits.items())), ""]
        if head.exists(): lines += [head.read_text()]
        (self.folder / "PLACES.md").write_text("\n".join(lines))
