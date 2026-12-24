"""Mesh and panel helpers shared by the Arba models. Blender axes: x right, y front, z up, metres."""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from mini import Hero, Matrix, Object, Vector, glyphs  # noqa: E402

SITE = json.loads((HERE / "site.json").read_text())


class M:
    """A growing polygon soup. `at` places whatever is added next."""

    def __init__(self):
        self.v, self.f, self.m, self.s, self.at = [], [], [], [], Matrix()

    def place(self, x=0, y=0, z=0, turn=0.0):
        self.at = Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, "Z")
        return self

    def poly(self, pts, mat, smooth=False):
        n = len(self.v)
        self.v += [self.at @ Vector(p) for p in pts]
        self.f.append(tuple(range(n, n + len(pts))))
        self.m.append(mat)
        self.s.append(smooth)

    def solid(self, pts, faces, mat, smooth=False):
        """Convex shape: every face is turned to look away from the middle."""
        n = len(self.v)
        c = sum((Vector(p) for p in pts), Vector()) / len(pts)
        self.v += [self.at @ Vector(p) for p in pts]
        for f in faces:
            a, b, d = (Vector(pts[i]) for i in (f[0], f[1], f[2]))
            if (b - a).cross(d - a).dot((a + b + d) / 3 - c) < 0:
                f = f[::-1]
            self.f.append(tuple(n + i for i in f))
            self.m.append(mat)
            self.s.append(smooth)

    def box(self, lo, hi, mat, skip=""):
        (a, b, c), (d, e, g) = lo, hi
        a, d, b, e, c, g = min(a, d), max(a, d), min(b, e), max(b, e), min(c, g), max(c, g)
        faces = {"w": [(a, e, c), (a, b, c), (a, b, g), (a, e, g)], "e": [(d, b, c), (d, e, c), (d, e, g), (d, b, g)],
                 "s": [(a, b, c), (d, b, c), (d, b, g), (a, b, g)], "n": [(d, e, c), (a, e, c), (a, e, g), (d, e, g)],
                 "b": [(a, e, c), (d, e, c), (d, b, c), (a, b, c)], "t": [(a, b, g), (d, b, g), (d, e, g), (a, e, g)]}
        for k, pts in faces.items():
            if k not in skip:
                self.poly(pts, mat)

    def rbox(self, lo, hi, r, mat, smooth=True):
        """A box with chamfered, smooth shaded edges, for cushions, cars and casings. 44 triangles."""
        c = [(p + q) / 2 for p, q in zip(lo, hi)]
        h = [abs(q - p) / 2 for p, q in zip(lo, hi)]
        r = min(r, *(x * 0.95 for x in h))
        pts, at = [], {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    for k in range(3):
                        e = [h[i] - (0 if i == k else r) for i in range(3)]
                        at[(sx, sy, sz, k)] = len(pts)
                        pts.append((c[0] + sx * e[0], c[1] + sy * e[1], c[2] + sz * e[2]))
        faces = []
        for k in range(3):
            i, j = [q for q in range(3) if q != k]
            for s in (-1, 1):
                ring = []
                for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    q = [0, 0, 0]
                    q[k], q[i], q[j] = s, a, b
                    ring.append(at[(*q, k)])
                faces.append(tuple(ring))
            for a in (-1, 1):
                for b in (-1, 1):
                    q, p = [0, 0, 0], [0, 0, 0]
                    q[i], q[j], p[i], p[j] = a, b, a, b
                    q[k], p[k] = -1, 1
                    faces.append((at[(*q, i)], at[(*p, i)], at[(*p, j)], at[(*q, j)]))
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    faces.append(tuple(at[(sx, sy, sz, k)] for k in range(3)))
        self.solid(pts, faces, mat, smooth)

    def rod(self, p, q, r, mat, n=8, r2=None, caps=True):
        """A round bar, cone or tube from p to q."""
        p, q = Vector(p), Vector(q)
        d = (q - p).normalized()
        u = d.orthogonal().normalized()
        w = d.cross(u)
        r2 = r if r2 is None else r2
        ring = [math.tau * (i + 0.5) / n for i in range(n)]
        pts = [p + (u * math.cos(a) + w * math.sin(a)) * r for a in ring] + [q + (u * math.cos(a) + w * math.sin(a)) * r2 for a in ring]
        faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        self.solid(pts, faces, mat, n > 5)
        if caps:
            for ends in (range(n), range(n, 2 * n)):
                self.solid(pts, [tuple(ends)], mat)

    def ball(self, c, r, mat, n=8, squash=(1, 1, 1), rough=0.0, seed=0, soft=False):
        """A low sphere, or a boulder when `rough` is above zero."""
        rows, pts, faces = max(3, n // 2), [], []
        for j in range(rows + 1):
            for i in range(n):
                a, b = math.tau * (i + 0.5 * (j % 2)) / n, math.pi * j / rows
                k = r * (1 + rough * (math.sin(seed * 7.1 + i * 2.7 + j * 1.9) + math.sin(seed * 3.3 + i * 5.1 - j * 4.7)) * 0.5)
                pts.append((c[0] + k * math.sin(b) * math.cos(a) * squash[0], c[1] + k * math.sin(b) * math.sin(a) * squash[1], c[2] + k * math.cos(b) * squash[2]))
        for j in range(rows):
            for i in range(n):
                k = (i + 1) % n
                s = j % 2
                p, q, u, w = j * n + i, j * n + k, (j + 1) * n + i, (j + 1) * n + k
                faces += [(p, u, w), (p, w, q)] if s else [(p, u, q), (q, u, w)]
        faces = [f for f in faces if (Vector(pts[f[1]]) - Vector(pts[f[0]])).cross(Vector(pts[f[2]]) - Vector(pts[f[0]])).length > 1e-7]
        self.solid(pts, faces, mat, soft or rough == 0)

    def ring(self, x0, z0, x1, z1, w, y0, y1, mat, back=False):
        """A flat frame around a hole in an upright panel, standing out from y0 to y1."""
        X0, Z0, X1, Z1 = x0 - w, z0 - w, x1 + w, z1 + w
        for a, b, c, d in ((X0, Z0, X1, z0), (X0, z1, X1, Z1), (X0, z0, x0, z1), (x1, z0, X1, z1)):
            self.poly([(c, y1, b), (a, y1, b), (a, y1, d), (c, y1, d)], mat)
        for p, q in (((X0, Z0), (X1, Z0)), ((X1, Z0), (X1, Z1)), ((X1, Z1), (X0, Z1)), ((X0, Z1), (X0, Z0))):
            self.poly([(p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1])], mat)


def text(words, size):
    """Letters as triangles in the x,z plane, read from +y, centred."""
    return glyphs(words, size)


class Place(Hero):
    def __init__(self, folder):
        super().__init__(folder)
        self.info["origin"] = [float(v) for v in self.info["origin"]]
        self.panels, self.order = {}, []
        self.cos, self.sin = math.cos(self.info["yaw"]), math.sin(self.info["yaw"])
        self.places = {}

    # World and hero space
    def world(self, x, y, z=0.0):
        o = self.info["origin"]
        return (o[0] + x * self.cos - y * self.sin, o[1] + z, o[2] - x * self.sin - y * self.cos)

    def local(self, X, Z):
        o = self.info["origin"]
        dx, dz = X - o[0], Z - o[2]
        return (dx * self.cos - dz * self.sin, -(dx * self.sin + dz * self.cos))

    def ground(self, x, y):
        """Terrain height at a hero-space point, relative to the origin."""
        X, _, Z = self.world(x, y)
        u, v = X - SITE["x"], Z - SITE["z"]
        i, j = min(max(int(u), 0), SITE["width"] - 2), min(max(int(v), 0), SITE["height"] - 2)
        a, w, g = SITE["values"], SITE["width"], i + j * SITE["width"]
        u, v = u - i, v - j
        return ((a[g] * (1 - u) + a[g + 1] * u) * (1 - v) + (a[g + w] * (1 - u) + a[g + w + 1] * u) * v) / 100 - self.info["origin"][1]

    def note(self, name, x, y, z, what=""):
        self.places[name] = [round(v, 2) for v in self.world(x, y, z)] + [what]

    def _mesh(self, m, inverse=None):
        v = [inverse @ p for p in m.v] if inverse else m.v
        return [([v[i] for i in f], mat, smooth) for f, mat, smooth in zip(m.f, m.m, m.s)]

    def panel(self, name, m, centre, turn, kind, build, storey, size, tilt=0.0, **props):
        if name in self.panels:
            raise ValueError(f"two panels called {name}")
        obj = Object(name, self._mesh(m))
        obj.matrix = matrix = Matrix.pose(centre, -tilt, turn)
        obj.turn = turn
        self.objects.append(obj)
        for k, v in dict(panel=kind, build=build, storey=storey, size=size, **props).items():
            if v is not None:
                obj[k] = v
        self.panels[name] = dict(obj=obj, matrix=matrix, inverse=matrix.inverted(), centre=Vector(centre), kind=kind, storey=storey, size=size)
        return obj

    def attach(self, name, m, panel, inside=True):
        """Hangs a mesh given in hero space on a panel."""
        if not m.f:
            return None
        p = self.panels[panel]
        obj = Object(name, self._mesh(m, p["inverse"]), p["obj"])
        if inside:
            obj["inside"] = 1
        return obj

    def floor_at(self, x, y, storey):
        best = None
        for name, p in self.panels.items():
            if p["kind"] != "floor" or p["storey"] != storey:
                continue
            q = p["inverse"] @ Vector((x, y, p["centre"].z))
            d = max(abs(q.x) - p["size"][0] / 2, abs(q.y) - p["size"][1] / 2)
            if best is None or d < best[0]:
                best = (d, name)
        return best[1]

    def under(self, x, y, storey, kinds=("wall",), count=3, below=99.0):
        """Names of the nearest carrying panels, for explicit supports."""
        found = sorted(((p["centre"].xy - Vector((x, y))).length, n) for n, p in self.panels.items()
                       if p["storey"] == storey and p["kind"] in kinds and p["centre"].z < below)
        return ",".join(n for _, n in found[:count])

    # Panels
    def wall_panel(self, name, a, b, z0, z1, storey, outer, inner, th=0.25, hole=None, kind="wall", build="studSiding", trim=None, caps=True, **props):
        """From a to b with outdoors on the left. `hole` is x from the middle, z in hero space. `trim(m, w, h, t)` adds to the same mesh."""
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        w, h, t, mid = L / 2, (z1 - z0) / 2, th / 2, (z0 + z1) / 2
        m = M()
        rects = [(-w, -h, w, h)]
        if hole:
            x0, y0, x1, y1 = hole[0], hole[1] - mid, hole[2], hole[3] - mid
            y0, y1 = max(y0, -h), min(y1, h)
            rects = [(-w, -h, x0, h), (x1, -h, w, h), (x0, -h, x1, y0), (x0, y1, x1, h)]
            props["opening"] = [x0, y0, x1, y1]
            for p, q in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
                if math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-3 and not (p[1] == q[1] == -h):
                    m.poly([(p[0], t, p[1]), (q[0], t, q[1]), (q[0], -t, q[1]), (p[0], -t, p[1])], "paint#e6e3da")
        for x0, y0, x1, y1 in rects:
            if x1 - x0 > 1e-4 and y1 - y0 > 1e-4:
                if outer:
                    m.poly([(x1, t, y0), (x0, t, y0), (x0, t, y1), (x1, t, y1)], outer)
                m.poly([(x0, -t, y0), (x1, -t, y0), (x1, -t, y1), (x0, -t, y1)], inner)
        if caps:
            m.poly([(-w, t, -h), (-w, -t, -h), (-w, -t, h), (-w, t, h)], inner)
            m.poly([(w, -t, -h), (w, t, -h), (w, t, h), (w, -t, h)], inner)
        if trim:
            trim(m, w, h, t)
        turn = math.atan2(b[1] - a[1], b[0] - a[0])
        return self.panel(name, m, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, mid), turn, kind, build, storey, [L, z1 - z0, th], **props)

    def fill_panel(self, name, wall, style="sash", frame="paint#2f2e2d", blind=0.0, leaf="paint#e4e1d8", glass=True, slim=False, **props):
        """Glass or a door in a wall's opening."""
        p = self.panels[wall]
        x0, y0, x1, y1 = p["obj"]["opening"]
        w, h, m, f = (x1 - x0) / 2, (y1 - y0) / 2, M(), 0.045
        kind, build = "window", "glass"
        if style == "door":
            kind, build = "door", "woodDoor"
            # `slim`: the leaf one sees comes from the prop library and hides this one, which only shows from afar and when it breaks
            m.box((-w, -0.012 if slim else -0.025, -h), (w, 0.012 if slim else 0.025, h), leaf)
            for z in () if slim else (-h * 0.45, h * 0.42):
                for y in (-0.03, 0.03):
                    m.box((-w + 0.16, y - 0.004, z - h * 0.33), (w - 0.16, y + 0.004, z + h * 0.33), "paint#d6d2c8" if leaf == "paint#e4e1d8" else leaf)
            for y in () if slim else (-0.07, 0.07):
                m.box((w - 0.16, y - 0.015, -0.06), (w - 0.06, y + 0.015, -0.03), "steel#8d8a84")
        else:
            for a, b, c, d in ((-w, -h, w, -h + f), (-w, h - f, w, h), (-w, -h + f, -w + f, h - f), (w - f, -h + f, w, h - f)):
                m.poly([(c, 0.03, b), (a, 0.03, b), (a, 0.03, d), (c, 0.03, d)], frame)
            for a, b, c, d in ((-w, -h, w, -h + f), (-w, h - f, w, h), (-w, -h + f, -w + f, h - f), (w - f, -h + f, w, h - f)):
                m.poly([(a, -0.03, b), (c, -0.03, b), (c, -0.03, d), (a, -0.03, d)], frame)
            bars = {"sash": [(-w, 0.0, w, 0.0)], "slider": [(0, -h, 0, h)], "pair": [(0, -h, 0, h), (-w, 0, w, 0)],
                    "grid": [(-w / 3, -h, -w / 3, h), (w / 3, -h, w / 3, h), (-w, h * 0.45, w, h * 0.45)], "plain": []}[style]
            for a, b, c, d in bars:
                m.box((a - (0.025 if a == c else 0), -0.025, b - (0.025 if b == d else 0)), (c + (0.025 if a == c else 0), 0.025, d + (0.025 if b == d else 0)), frame, skip="tb" if a == c else "we")
            for y, s in ((0.004, 1), (-0.004, -1)) if glass else ():
                pts = [(w - f, y, -h + f), (-w + f, y, -h + f), (-w + f, y, h - f), (w - f, y, h - f)]
                m.poly(pts if s > 0 else pts[::-1], "glass#dfe8ea")
            if blind > 0:
                # White slats, drawn as a few wide steps: near enough at 2 m, cheap at 100 m.
                z, n = h - f, max(2, int(blind * h * 2 / 0.28))
                for i in range(n):
                    a, b = z - i * 0.28, z - (i + 1) * 0.28 + 0.012
                    m.poly([(w - f, -0.05, a), (-w + f, -0.05, a), (-w + f, -0.075, b), (w - f, -0.075, b)][::-1], "paint#d9d6cc")
                    m.poly([(w - f, -0.05, a), (-w + f, -0.05, a), (-w + f, -0.075, b), (w - f, -0.075, b)], "paint#d9d6cc")
        at = p["matrix"] @ Matrix.Translation(((x0 + x1) / 2, 0, (y0 + y1) / 2))
        return self.panel(name, m, tuple(at.to_translation()), p["obj"].turn, kind, build, p["storey"], [2 * w, 2 * h, 0.08], supports=wall, **props)

    def slab(self, name, lo, hi, z, storey, top, under="ceilingTile#dcdad4", th=0.3, build="woodFloor", kind="floor", sides=None, tilt=0.0, turn=0.0, **props):
        w, d, t = (hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, th / 2
        m = M()
        m.poly([(-w, -d, t), (w, -d, t), (w, d, t), (-w, d, t)], top)
        m.poly([(-w, d, -t), (w, d, -t), (w, -d, -t), (-w, -d, -t)], under)
        m.box((-w, -d, -t), (w, d, t), sides or under, skip="tb")
        return self.panel(name, m, ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, z - t * math.cos(tilt)), turn, kind, build, storey, [2 * w, 2 * d, th], tilt=tilt, **props)

    def slope(self, name, points, storey, top, under, th=0.14, build="trussShingle", step=4.2, fascia=None, eave=None, **props):
        """A tilted convex roof plane from 3D points, first two along the eave with outdoors on the left. Cut into strips."""
        a, b = Vector(points[0]), Vector(points[1])
        u = (b - a).normalized()
        n = u.cross(Vector(points[2]) - a).normalized()
        if n.z < 0:
            n = -n
        out = Vector((-u.y, u.x, 0))
        y = (out - n * out.dot(n)).normalized()
        tilt = -math.asin(max(-1, min(1, y.z)))
        flat = [((Vector(p) - a).dot(u), (Vector(p) - a).dot(y)) for p in points]
        x0, x1 = min(p[0] for p in flat), max(p[0] for p in flat)
        count = max(1, math.ceil((x1 - x0) / step))
        made = []
        for i in range(count):
            lo, hi = x0 + (x1 - x0) * i / count, x0 + (x1 - x0) * (i + 1) / count
            part = _clip(_clip(flat, lo, 1), hi, -1)
            if len(part) < 3 or _area(part) < 0.05:
                continue
            if _area(part, True) < 0:
                part = part[::-1]
            cx, cy = (min(p[0] for p in part) + max(p[0] for p in part)) / 2, (min(p[1] for p in part) + max(p[1] for p in part)) / 2
            shape = [(p[0] - cx, p[1] - cy) for p in part]
            m, t = M(), th / 2
            m.poly([(p[0], p[1], t) for p in shape], top)
            m.poly([(p[0], p[1], -t) for p in reversed(shape)], under)
            for p, q in zip(shape, shape[1:] + shape[:1]):
                edge = fascia and abs(p[1] + cy) < 0.01 and abs(q[1] + cy) < 0.01
                m.poly([(p[0], p[1], -t), (q[0], q[1], -t), (q[0], q[1], t), (p[0], p[1], t)], fascia if edge else top)
                if edge:
                    m.box((min(p[0], q[0]), p[1], -t - 0.05), (max(p[0], q[0]), p[1] + 0.11, t - 0.01), fascia)
            c = a + u * cx + y * cy - n * t
            size = [max(p[0] for p in shape) * 2, max(p[1] for p in shape) * 2, th]
            label = f"{name}{i}"
            self.panel(label, m, tuple(c), math.atan2(u.y, u.x), "roof", build, storey, size, tilt=tilt, outline=[v for p in shape for v in p], **props)
            made.append(label)
        return made

    def part(self, name, a, b, z0, z1, storey, doors=(), mat="drywall#d5d2ca", other=None, th=0.12, build="drywall", step=3.6, base=True, cased=True, caps=False, band=None):
        """An inside wall cut into panels, with door holes: (distance from a, width, height)."""
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        spans, at = [], 0.0
        for pos, width, height in sorted(doors):
            lo, hi = max(at, pos - width / 2 - 0.35), min(L, pos + width / 2 + 0.35)
            if lo - at < 0.4:
                lo = at
            if L - hi < 0.4:
                hi = L
            if lo > at:
                spans.append((at, lo, None))
            spans.append((lo, hi, (pos, width, height)))
            at = hi
        if L - at > 1e-3:
            spans.append((at, L, None))
        names = []
        for lo, hi, door in spans:
            n = 1 if door else max(1, math.ceil((hi - lo) / step))
            for i in range(n):
                p, q = lo + (hi - lo) * i / n, lo + (hi - lo) * (i + 1) / n
                mid, hole = (p + q) / 2, None
                if door:
                    hole = (door[0] - door[1] / 2 - mid, z0, door[0] + door[1] / 2 - mid, z0 + door[2])

                def trim(m, w, h, t, hole=hole):
                    if hole and cased:
                        top = hole[3] - (z0 + z1) / 2
                        for s in (1, -1):
                            y0, y1 = (t, t + 0.018) if s > 0 else (-t - 0.018, -t)
                            m.box((hole[0] - 0.07, y0, -h), (hole[0], y1, top + 0.07), "paint#e9e7e0", skip="b")
                            m.box((hole[2], y0, -h), (hole[2] + 0.07, y1, top + 0.07), "paint#e9e7e0", skip="b")
                            m.box((hole[0], y0, top), (hole[2], y1, top + 0.07), "paint#e9e7e0")
                    if band:
                        # Painted dado under a rail on the corridor side
                        s, y = band[0], band[0] * (t + 0.004)
                        for x0, x1 in ([(-w, hole[0] - 0.07), (hole[2] + 0.07, w)] if hole else [(-w, w)]):
                            if x1 - x0 > 0.02:
                                quad = [(x1, y, -h + 0.1), (x0, y, -h + 0.1), (x0, y, -h + 1.02), (x1, y, -h + 1.02)]
                                m.poly(quad if s > 0 else quad[::-1], band[1])
                                m.box((x0, min(s * t, s * (t + 0.022)), -h + 1.02), (x1, max(s * t, s * (t + 0.022)), -h + 1.09), "paint#e9e7e0", skip="we")
                    if base:
                        runs = [(-w, hole[0] - 0.07), (hole[2] + 0.07, w)] if hole else [(-w, w)]
                        for x0, x1 in runs:
                            if x1 - x0 > 0.02:
                                m.poly([(x1, t + 0.012, -h), (x0, t + 0.012, -h), (x0, t + 0.012, -h + 0.1), (x1, t + 0.012, -h + 0.1)], "paint#e9e7e0")
                                m.poly([(x0, -t - 0.012, -h), (x1, -t - 0.012, -h), (x1, -t - 0.012, -h + 0.1), (x0, -t - 0.012, -h + 0.1)], "paint#e9e7e0")

                label = f"{name}.{len(names)}"
                A, B = (a[0] + u[0] * p, a[1] + u[1] * p), (a[0] + u[0] * q, a[1] + u[1] * q)
                self.wall_panel(label, A, B, z0, z1, storey, mat, other or mat, th, hole, "partition", build, trim, caps=caps, inside=1)
                names.append(label)
        return names

    def low(self, name, lo, hi, z, storey, height, m=None, build="woodFloor", **props):
        """Solid furniture: a waist-high partition you can take cover behind. Runs along its longer side."""
        dx, dy = hi[0] - lo[0], hi[1] - lo[1]
        turn = 0.0 if dx >= dy else math.pi / 2
        L, t = max(dx, dy), min(dx, dy)
        c = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, z + height / 2)
        body = M()
        if m:
            inverse = Matrix.pose(c, 0, turn).inverted()
            body = m
            body.v = [inverse @ v for v in body.v]
        props.setdefault("inside", 1)
        return self.panel(name, body, c, turn, "partition", build, storey, [L, height, t], **props)

    def rail(self, name, a, b, z, storey, height=1.07, metal="paint#2b2b2c", gap=0.155, **props):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        w, h, m = L / 2, height / 2, M()
        for lo, hi in ((h - 0.05, h), (-h + 0.06, -h + 0.1)):
            m.box((-w, -0.025, lo), (w, 0.025, hi), metal)
        for x in (-w + 0.025, w - 0.025):
            m.box((x - 0.025, -0.025, -h), (x + 0.025, 0.025, h - 0.05), metal, skip="bt")
        n = max(1, round(L / gap))
        for i in range(1, n):
            x = -w + L * i / n
            for p, q in (((x - 0.009, -0.007), (x + 0.009, -0.007)), ((x + 0.009, -0.007), (x, 0.009)), ((x, 0.009), (x - 0.009, -0.007))):
                m.poly([(p[0], p[1], -h + 0.1), (q[0], q[1], -h + 0.1), (q[0], q[1], h - 0.05), (p[0], p[1], h - 0.05)], metal)
        return self.panel(name, m, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + h), math.atan2(b[1] - a[1], b[0] - a[0]), "rail", "railing", storey, [L, height, 0.05], **props)

    def door_spot(self, a, b, want, width, th=0.12, reach=0.9, clean=False):
        """Moves a doorway along its wall until the soldiers' one-metre path grid runs through it. Returns the distance from a.

        `clean` looks on for a place where no step grazes a jamb. Doors under 1.25 m have none at this angle to the grid."""
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        best = None
        for k in range(int(reach / 0.05) + 1):
            for s in (1, -1) if k else (1,):
                at = want + s * k * 0.05
                if at - width / 2 < 0.12 or at + width / 2 > L - 0.12:
                    continue
                c = (a[0] + u[0] * at, a[1] + u[1] * at)
                if self._crosses(c, u, width, th):
                    if not clean:
                        return at
                    score = self.traps(c, u, width, th) * 10 + self.traps(c, u, width, th, 0.36) + k * 0.05
                    if best is None or score < best[0]:
                        best = (score, at)
        if best is None:
            print(f"no path-grid door near {self.world(a[0] + u[0] * want, a[1] + u[1] * want)}")
            return want
        if best[0] >= 10:
            print(f"a body may hang in the door near {self.world(a[0] + u[0] * best[1], a[1] + u[1] * best[1])}")
        return best[1]

    def traps(self, c, u, width, th, body=0.30):
        """Steps of the path grid through a doorway on which a body of that radius touches a jamb. The game walks a step whose ends have 0.33 m
        and whose middle has 0.26 m, and grows walls by a square, see World.navBlocked and World.blocked."""
        X, _, Z = self.world(*c)
        bx, bz = math.floor(X), math.floor(Z)

        def gap(gx, gz):
            x, y = self.local(gx, gz)
            dx, dy = x - c[0], y - c[1]
            along, across = abs(dx * u[0] + dy * u[1]), abs(-dx * u[1] + dy * u[0])
            return max(across - th / 2, width / 2 - along)
        n = 0
        for i in range(-3, 4):
            for j in range(-3, 4):
                for di, dj in ((1, 0), (0, 1)):
                    P, Q = (bx + i + 0.5, bz + j + 0.5), (bx + i + di + 0.5, bz + j + dj + 0.5)
                    if gap(*P) < 0.32 or gap(*Q) < 0.32 or gap((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2) < 0.25:
                        continue
                    n += min(gap(P[0] + di * t / 20, P[1] + dj * t / 20) for t in range(21)) < body
        return n

    def line(self, level, axis):
        """The nearest level for a wall running along x (axis 1) or y (axis 0) where the one-metre path grid has cells in its doorways."""
        def miss(v):
            worst = 0.0
            for along in (-15, -5, 5, 15):
                c = (along, v) if axis == 1 else (v, along)
                X, _, Z = self.world(*c)
                near = 9.0
                for i in range(-2, 3):
                    for j in range(-2, 3):
                        x, y = self.local(math.floor(X) + i + 0.5, math.floor(Z) + j + 0.5)
                        near = min(near, abs((y if axis == 1 else x) - v))
                worst = max(worst, near)
            return worst
        options = [level + k * 0.02 for k in range(-20, 21)]
        good = [v for v in options if miss(v) < 0.2]
        return round(min(good or [min(options, key=miss)], key=lambda v: abs(v - level)), 3)

    def _crosses(self, c, u, width, th):
        X, _, Z = self.world(*c)
        bx, bz = math.floor(X), math.floor(Z)

        def seen(gx, gz):
            x, y = self.local(gx, gz)
            dx, dy = x - c[0], y - c[1]
            return dx * u[0] + dy * u[1], -dx * u[1] + dy * u[0]

        def shut(gx, gz, r):
            l, n = seen(gx, gz)
            return abs(n) < th / 2 + r and abs(l) > width / 2 - r
        cells = {(i, j) for i in range(-3, 4) for j in range(-3, 4) if not shut(bx + i + 0.5, bz + j + 0.5, 0.335) and abs(seen(bx + i + 0.5, bz + j + 0.5)[0]) < 1.3}
        start = [q for q in cells if seen(bx + q[0] + 0.5, bz + q[1] + 0.5)[1] < -0.5]
        done, stack = set(start), list(start)
        while stack:
            i, j = stack.pop()
            if seen(bx + i + 0.5, bz + j + 0.5)[1] > 0.5:
                return True
            for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (i + di, j + dj)
                if q in cells and q not in done and not shut(bx + i + di / 2 + 0.5, bz + j + dj / 2 + 0.5, 0.322):
                    done.add(q)
                    stack.append(q)
        return False

    def finish(self):
        tris = self.triangles()
        print(f"{self.folder.name}: {len(self.panels)} panels, {tris} triangles")
        import os
        if os.environ.get("COUNT"):
            self.census()
        self.save()

    def census(self):
        """Which families of pieces cost the most triangles."""
        import re
        seen = {}

        def walk(o, inside):
            inside = inside or bool(o.get("inside"))
            n = sum(len(f[0]) - 2 for f in o.faces)
            k = ("in " if inside else "out ") + re.sub(r"[-\d.]+", "#", o.name)
            c = seen.setdefault(k, [0, 0])
            c[0] += n
            c[1] += 1
            for q in o.children:
                walk(q, inside)
        for o in self.objects:
            walk(o, False)
        for side in ("in ", "out "):
            print(side, sum(v[0] for k, v in seen.items() if k.startswith(side)))
        for k, v in sorted(seen.items(), key=lambda t: -t[1][0])[:44]:
            print(f"{v[0]:7d} {v[1]:5d} x {v[0] // v[1]:5d}  {k}")


def _clip(poly, x, side):
    out = []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        a, b = (p[0] - x) * side, (q[0] - x) * side
        if a >= -1e-9:
            out.append(p)
        if a * b < -1e-12:
            t = a / (a - b)
            out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    clean = [p for i, p in enumerate(out) if math.dist(p, out[i - 1]) > 1e-5]
    return clean


def _area(poly, signed=False):
    a = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(poly, poly[1:] + poly[:1])) / 2
    return a if signed else abs(a)
