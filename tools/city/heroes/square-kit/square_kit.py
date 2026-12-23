"""Shared pieces for the courthouse square. Everything is authored in the block's own axes (x along the street,
+y towards it, z up) and hung on a panel, so trim falls with its wall. HERO.md has the contract."""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import glb  # noqa: E402
import survey  # noqa: E402
from vec import Matrix, Vector, area2, bridge, triangulate  # noqa: E402

ROOT = HERE.parents[3]
LAYERS = {layer["name"] for layer in json.loads((ROOT / "src/client/world/buildings/palette.json").read_text())["layers"]}
FONTS = {"slab": "AlfaSlabOne-Regular", "west": "Rye-Regular", "serif": "OldStandard-Bold", "sans": "BebasNeue-Regular",
         "script": "Lobster-Regular", "fat": "AbrilFatface-Regular"}
TAU = math.tau


def thin(ring, tol):
    """Drops points of a closed outline that move it by less than tol."""
    def walk(p):
        if len(p) < 3:
            return p
        (ax, ay), (bx, by) = p[0], p[-1]; L = math.hypot(bx - ax, by - ay) or 1e-9
        d = [abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L if L > 1e-6 else math.hypot(x - ax, y - ay) for x, y in p[1:-1]]; k = max(range(len(d)), key=d.__getitem__)
        return walk(p[:k + 2])[:-1] + walk(p[k + 1:]) if d[k] > tol else [p[0], p[-1]]
    if len(ring) < 5:
        return ring
    a = max(range(len(ring)), key=lambda i: ring[i][0] + ring[i][1]); r = ring[a:] + ring[:a]; b = max(range(len(r)), key=lambda i: math.hypot(r[i][0] - r[0][0], r[i][1] - r[0][1]))
    return walk(r[:b + 1])[:-1] + walk(r[b:] + r[:1])[:-1]


class M:
    """A mesh under construction: loose polygons with materials, optionally placed by a matrix."""

    def __init__(self):
        self.v, self.f, self.m, self.s, self.at = [], [], [], [], None

    def poly(self, pts, mat, smooth=False):
        if self.at is not None:
            pts = [self.at @ Vector(p) for p in pts]
        i = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.f.append(tuple(range(i, i + len(pts)))); self.m.append(mat); self.s.append(smooth)
        return self

    def box(self, lo, hi, mat, skip=""):
        (a, b, c), (d, e, f) = [min(p, q) for p, q in zip(lo, hi)], [max(p, q) for p, q in zip(lo, hi)]
        for side, pts in (("x", [(a, e, c), (a, b, c), (a, b, f), (a, e, f)]), ("X", [(d, b, c), (d, e, c), (d, e, f), (d, b, f)]),
                          ("y", [(a, b, c), (d, b, c), (d, b, f), (a, b, f)]), ("Y", [(d, e, c), (a, e, c), (a, e, f), (d, e, f)]),
                          ("z", [(a, e, c), (d, e, c), (d, b, c), (a, b, c)]), ("Z", [(a, b, f), (d, b, f), (d, e, f), (a, e, f)])):
            if side not in skip:
                self.poly(pts, mat)
        return self

    def grid(self, rows, mat, close=True, smooth=True):
        """Quads between rings of points; shares vertices so smooth shading works."""
        base, n = len(self.v), len(rows[0])
        for row in rows:
            self.v += [tuple(self.at @ Vector(p)) if self.at is not None else tuple(p) for p in row]
        for j in range(len(rows) - 1):
            for i in range(n if close else n - 1):
                k = (i + 1) % n
                self.f.append((base + j * n + i, base + j * n + k, base + (j + 1) * n + k, base + (j + 1) * n + i))
                self.m.append(mat); self.s.append(smooth)
        return self

    def lathe(self, c, profile, mat, seg=12, smooth=True, a0=0.0, a1=TAU, squash=1.0):
        close = a1 - a0 > TAU - 1e-6
        n = seg if close else seg + 1
        return self.grid([[(c[0] + r * math.cos(a0 + (a1 - a0) * i / seg), c[1] + squash * r * math.sin(a0 + (a1 - a0) * i / seg), c[2] + z)
                           for i in range(n)] for r, z in profile], mat, close, smooth)

    def cyl(self, c, r, h, mat, seg=10, cap=True):
        self.lathe(c, [(r, 0), (r, h)], mat, seg)
        if cap:
            self.poly([(c[0] + r * math.cos(TAU * i / seg), c[1] + r * math.sin(TAU * i / seg), c[2] + h) for i in range(seg)], mat)
        return self

    def tube(self, pts, r, mat, seg=5):
        pts = [Vector(p) for p in pts]
        rows = []
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            u = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).normalized()
            w = u.cross(d)
            rows.append([tuple(p + (u * math.cos(TAU * k / seg) + w * math.sin(TAU * k / seg)) * r) for k in range(seg)])
        return self.grid(rows, mat)

    def extrude(self, outline, y0, y1, mat, side=None, back=True):
        """A flat x,z outline (counter-clockwise seen from +y's far side, i.e. x right, z up from -y) pushed from y0 to y1 > y0."""
        area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(outline, outline[1:] + outline[:1]))
        o = outline if area > 0 else outline[::-1]
        self.poly([(x, y1, z) for x, z in o[::-1]], mat)
        if back:
            self.poly([(x, y0, z) for x, z in o], mat)
        for p, q in zip(o, o[1:] + o[:1]):
            self.poly([(p[0], y0, p[1]), (p[0], y1, p[1]), (q[0], y1, q[1]), (q[0], y0, q[1])][::-1], side or mat)
        return self

    def arch(self, x, z, r, w, y0, y1, mat, seg=10, a0=0.0, a1=math.pi, rise=1.0):
        """Ring of stones over an opening."""
        p = [(x + math.cos(a0 + (a1 - a0) * i / seg) * r, z + math.sin(a0 + (a1 - a0) * i / seg) * r * rise) for i in range(seg + 1)]
        q = [(x + math.cos(a0 + (a1 - a0) * i / seg) * (r + w), z + math.sin(a0 + (a1 - a0) * i / seg) * (r * rise + w)) for i in range(seg + 1)]
        for i in range(seg):
            self.poly([(p[i][0], y1, p[i][1]), (p[i + 1][0], y1, p[i + 1][1]), (q[i + 1][0], y1, q[i + 1][1]), (q[i][0], y1, q[i][1])], mat)
            self.poly([(q[i][0], y0, q[i][1]), (q[i][0], y1, q[i][1]), (q[i + 1][0], y1, q[i + 1][1]), (q[i + 1][0], y0, q[i + 1][1])], mat)
            self.poly([(p[i][0], y1, p[i][1]), (p[i][0], y0, p[i][1]), (p[i + 1][0], y0, p[i + 1][1]), (p[i + 1][0], y1, p[i + 1][1])], mat)
        return self

    def spandrel(self, x0, x1, z0, z1, y0, y1, mat, seg=10):
        """Fills the corners above an arch inside a rectangular hole: the arch springs at z0 and peaks at z1."""
        c, r = (x0 + x1) / 2, (x1 - x0) / 2
        curve = [(c - r * math.cos(math.pi * i / seg), z0 + (z1 - z0) * math.sin(math.pi * i / seg)) for i in range(seg + 1)]
        for (ax, az), (bx, bz) in zip(curve, curve[1:]):
            self.poly([(bx, y1, bz), (ax, y1, az), (ax, y1, z1), (bx, y1, z1)], mat)
            self.poly([(ax, y0, az), (bx, y0, bz), (bx, y0, z1), (ax, y0, z1)], mat)
            self.poly([(ax, y0, az), (ax, y1, az), (bx, y1, bz), (bx, y0, bz)], mat)
        return self


class Obj:
    """A named node: a mesh in its own space, a place, custom properties and what it hangs on."""
    __slots__ = ("name", "mesh", "parent", "location", "rotation_euler", "props", "_world")

    def __init__(self, name, mesh, parent):
        self.name, self.mesh, self.parent, self.location, self.rotation_euler, self.props = name, mesh, parent, (0, 0, 0), (0, 0, 0), {}

    def __getitem__(self, k):
        return self.props[k]

    def __setitem__(self, k, v):
        self.props[k] = v

    def world(self):
        return Matrix.LocRot(self.location, self.rotation_euler)


class Square:
    def __init__(self, folder):
        self.folder = Path(folder).resolve()
        self.info = json.loads((self.folder / "hero.json").read_text())
        self.footprints = [[tuple(p) for p in ring] for ring in self.info["footprints"]]
        self.objects = {}
        self.lights, self.bulbs, self.places, self.routes, self.panes, self.shades, self.mirrors = [], [], [], [], [], [], []
        self.fonts, self.glyphs, self.n, self.power, self.flats, self.set = {}, {}, 0, "shops", [], None
        self.keep, self.furn, self.room = [], {}, None
        self.oy = self.info["origin"][1]

    # ---- basics
    def ground(self, x, y, k="top"):
        return survey.top(*survey.world(self.info, x, y), k) - self.oy

    def world(self, x, y, z):
        wx, wz = survey.world(self.info, x, y)
        return [round(wx, 2), round(z + self.oy, 2), round(wz, 2)]

    def place(self, name, x, y, z, what="spot"):
        self.places.append({"name": name, "kind": what, "at": self.world(x, y, z)})

    def uid(self, name):
        self.n += 1
        return f"{name}.{self.n}"

    def add(self, m, name, parent=None, loc=None, rot=None, **props):
        """Turns a builder into an object. With a parent the points are block coordinates; without one it is a panel."""
        for spec in set(m.m):
            layer = spec.split("#")[0].split("@")[0]
            if layer != "glass" and layer not in LAYERS:
                raise ValueError(f"{layer} is not in palette.json")
        name = self.uid(name) if parent or name in self.objects else name
        obj = self.objects[name] = Obj(name, m, parent)
        if not parent:
            obj.location, obj.rotation_euler = loc, rot or (0, 0, 0)
        if self.set and not parent:
            props.setdefault("set", self.set)
        for key, value in props.items():
            obj[key] = value
        return obj

    @staticmethod
    def matrix(obj):
        return obj.world()

    def light(self, x, y, z, color="#ffb46b", candela=120, radius=7, circuit=None, owner=None, **more):
        c = int(color[1:], 16)
        if (circuit or self.power) in ("shops", "courthouse"):
            candela *= 2.5               # brings rooms to about 400 lux once the light has bounced
        self.lights.append({"position": self.world(x, y, z), "color": c, "candela": candela, "radius": radius,
                            "circuit": circuit or self.power, "panel": owner.name if owner else None, **({"room": self.room} if self.room and (circuit or self.power) in ("shops", "courthouse") else {}), **more})

    # ---- panels
    def wall(self, name, a, b, z0, z1, build, outside, inside="drywall#d9d0bd", thickness=0.32, storey=0, opening=None, kind="wall", reveal=None, **props):
        """Like hero_kit's wall with fewer triangles. A finish can be a list of (up to z, material) bands."""
        length, h, t = math.hypot(b[0] - a[0], b[1] - a[1]), (z1 - z0) / 2, thickness / 2
        w, mid = length / 2, (z0 + z1) / 2
        m, first = M(), lambda f: f if isinstance(f, str) else f[0][1]
        hole = None
        if opening:
            hole = (opening[0], opening[1] - h, opening[2], opening[3] - h)
            props["opening"] = list(hole)
        for finish, y in ((outside, t), (inside, -t)):
            bands = [(1e9, finish)] if isinstance(finish, str) else [(z - mid, mat) for z, mat in finish]
            zs = sorted({-h, h, *(z for z, _ in bands if -h < z < h), *((hole[1], hole[3]) if hole else ())})
            for low, high in zip(zs, zs[1:]):
                if high - low < 1e-4:
                    continue
                mat = next(mt for z, mt in bands if (low + high) / 2 < z)
                cut = hole and low >= hole[1] - 1e-4 and high <= hole[3] + 1e-4
                for x0, x1 in (((-w, hole[0]), (hole[2], w)) if cut else ((-w, w),)):
                    if x1 - x0 > 1e-4:
                        q = [(x0, y, low), (x1, y, low), (x1, y, high), (x0, y, high)]
                        m.poly(q if y < 0 else q[::-1], mat)
        edge = first(outside)
        m.box((-w, -t, -h), (w, t, h), edge, skip="yYz")
        if hole:
            r, (x0, y0, x1, y1) = reveal or edge, hole
            m.poly([(x0, -t, y0), (x0, t, y0), (x0, t, y1), (x0, -t, y1)], r); m.poly([(x1, t, y0), (x1, -t, y0), (x1, -t, y1), (x1, t, y1)], r)
            m.poly([(x0, t, y1), (x1, t, y1), (x1, -t, y1), (x0, -t, y1)], r)
            if y0 > -h + 1e-3:
                m.poly([(x0, -t, y0), (x1, -t, y0), (x1, t, y0), (x0, t, y0)], r)
        return self.add(m, name, loc=((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, mid), rot=(0, 0, math.atan2(b[1] - a[1], b[0] - a[0])),
                        panel=kind, build=build, storey=storey, size=[length, z1 - z0, thickness], **props)

    def pane(self, name, wall, kind="window", build="glass", frame="paint#e8e4da", pane="glass", bars=(1, 1), depth=0.09, f=0.06, set=0.0, arch=0.0, low=0.0, lowmat=None, life=True, wreath=False, **props):
        """Window or door that fills a wall's opening. `arch` is how much of the top is curved, `low` a solid panel at the bottom."""
        x0, y0, x1, y1 = wall["opening"]
        w, h, d = (x1 - x0) / 2, (y1 - y0) / 2, depth / 2
        m = M()
        m.at = Matrix.Translation((0, set, 0))
        b = -h + low
        m.box((-w, -d, -h), (-w + f, d, h - arch), frame, "z").box((w - f, -d, -h), (w, d, h - arch), frame, "z")
        m.box((-w + f, -d, b), (w - f, d, b + f), frame, "xX")
        if arch:
            m.arch(0, h - arch, w - f, f, -d, d, frame, 8, rise=(arch - f) / (w - f))
        else:
            m.box((-w + f, -d, h - f), (w - f, d, h), frame, "xX")
        for i in range(1, bars[0] + 1):
            x = -w + 2 * w * i / (bars[0] + 1)
            m.box((x - 0.02, -0.03, b + f), (x + 0.02, 0.03, h - f), frame, "zZ")
        for i in range(1, bars[1] + 1):
            z = b + (2 * h - low) * i / (bars[1] + 1)
            m.box((-w + f, -0.03, z - 0.025), (w - f, 0.03, z + 0.025), frame, "xX")
        if low:
            m.box((-w + f, -0.03, -h), (w - f, 0.03, b), lowmat or frame, "xXz")
        clear = pane == "glass" and kind == "window"
        if not clear:
            m.poly([(w - f, 0, b), (-w + f, 0, b), (-w + f, 0, h - f / 2), (w - f, 0, h - f / 2)], pane)
        m.at = None
        obj = self.add(m, name, loc=(0, 0, 0), panel=kind, build=build, storey=wall["storey"], size=[2 * w, 2 * h, depth], **props)
        at = self.matrix(wall) @ Matrix.Translation(((x0 + x1) / 2, 0, (y0 + y1) / 2))
        obj.location, obj.rotation_euler = at.to_translation(), wall.rotation_euler
        if clear:                        # square.mjs draws the pane, and a lit room behind some of them after dark
            n = len(self.shades); W = self.world(*(at @ (0, set, 0))); turn = round(self.info["yaw"] + wall.rotation_euler[2], 4)
            self.panes.append({"panel": name, "position": W, "turn": turn, "size": [round(2 * (w - f), 3), round(2 * h - low - f, 3)], **({"arch": round(arch, 2)} if arch else {})})
            self.shades.append({"panel": name, "position": self.world(*(at @ (0, set - .34, 0))), "turn": turn, "size": [round(2 * w, 3), round(2 * h - low, 3)], "lit": (n * 37) % 100})
            if life:
                import props
                t = M(); t.at = at; props.window_life(t, w - f, h - f, None if life is True else life)
                if wreath:
                    props.wreath(t, min(.25, w * .5), h * .1 if arch else h * .42, .05)
                t.at = None; self.add(t, "windowlife", obj)
        return obj

    def floor(self, name, x0, y0, x1, y1, z, build, top, under="drywall#dcd6c8", thickness=0.25, storey=0, kind="floor", edge=None, **props):
        m, w, d, t = M(), (x1 - x0) / 2, (y1 - y0) / 2, thickness / 2
        m.poly([(-w, -d, t), (w, -d, t), (w, d, t), (-w, d, t)], top).poly([(-w, d, -t), (w, d, -t), (w, -d, -t), (-w, -d, -t)], under)
        m.box((-w, -d, -t), (w, d, t), edge or under, "zZ")
        return self.flat_at(x0, y0, x1, y1, z, self.add(m, name, loc=((x0 + x1) / 2, (y0 + y1) / 2, z - t), panel=kind, build=build, storey=storey, size=[2 * w, 2 * d, thickness], **props))

    def flat_at(self, x0, y0, x1, y1, z, obj):
        self.flats.append((x0, y0, x1, y1, z, obj))
        return obj

    def under(self, x, y, z):
        """The floor panel somebody standing at x, y, z stands on."""
        best = min(self.flats, key=lambda f: (max(f[0] - x, x - f[2], 0) + max(f[1] - y, y - f[3], 0)) * 3 + abs(f[4] - z) * 2)
        return best[5]

    def floors(self, name, x0, y0, x1, y1, z, build, top, holes=(), step=(3.6, 4.2), min=0.05, **props):
        """Tiles a rectangle with panels and leaves the holes out. Returns the panels."""
        def cuts(a, b, extra, size):
            c = sorted({a, b, *(e for e in extra if a < e < b)})
            out = [a]
            for p, q in zip(c, c[1:]):
                n = max(1, math.ceil((q - p) / size - 0.15))
                out += [p + (q - p) * i / n for i in range(1, n + 1)]
            return out
        xs, ys = cuts(x0, x1, [h[i] for h in holes for i in (0, 2)], step[0]), cuts(y0, y1, [h[i] for h in holes for i in (1, 3)], step[1])
        made = []
        for i, (a, c) in enumerate(zip(xs, xs[1:])):
            for j, (b, d) in enumerate(zip(ys, ys[1:])):
                mx, my = (a + c) / 2, (b + d) / 2
                if c - a > min and d - b > min and not any(h[0] < mx < h[2] and h[1] < my < h[3] for h in holes):
                    made.append(self.floor(f"{name}_{i}_{j}", a, b, c, d, z, build, top, **props))
        return made

    def stairs(self, name, x, y, turn, width, z0, z1, storey=0, slope=33.0, build="woodFloor", tread="planks#7a5a3c", side="paint#e2dccb", kind="stair", rail=None, solid=False, run=None, **props):
        """A flight climbing from its foot (x, y, z0) in direction `turn` (0 is +y, a quarter turn is -x). Returns the panel and its run."""
        rise = z1 - z0
        run = run or rise / math.tan(math.radians(slope))
        tilt, length = math.atan2(rise, run), math.hypot(rise, run)
        n = max(1, round(rise / 0.175))
        m, w, t = M(), width / 2, 0.24
        back = Matrix.Rotation(-tilt, 4, "X")      # the panel leans by +tilt towards its uphill (+y) end
        m.at = back
        for i in range(n):
            a, b, z = -run / 2 + run * i / n, -run / 2 + run * (i + 1) / n, -rise / 2 + rise * (i + 1) / n
            m.poly([(-w, a, z), (w, a, z), (w, b, z), (-w, b, z)], tread)
            m.poly([(-w, a, z - rise / n), (w, a, z - rise / n), (w, a, z), (-w, a, z)], side)
            low = -rise / 2 - 0.05 if solid else z - rise / n - 0.28
            for s in (-w, w):
                q = [(s, a, low), (s, b, low if solid else low + rise / n), (s, b, z), (s, a, z)]
                m.poly(q if s > 0 else q[::-1], side)
        if not solid:
            m.poly([(-w, run / 2, rise / 2 - 0.3), (w, run / 2, rise / 2 - 0.3), (w, -run / 2, -rise / 2 - 0.3), (-w, -run / 2, -rise / 2 - 0.3)], side)
        m.at = None
        c, s = math.cos(turn), math.sin(turn)
        mid = Vector((x - s * run / 2, y + c * run / 2, (z0 + z1) / 2))
        normal = Vector((s * math.sin(tilt), -c * math.sin(tilt), math.cos(tilt)))
        # Positive rotation about local x raises +y.
        obj = self.add(m, name, loc=mid - normal * t / 2, rot=(tilt, 0, turn), panel=kind, build=build, storey=storey, size=[width, length, t], **props)
        if rail:
            r = M()
            place = Matrix.Translation((x, y, z0)) @ Matrix.Rotation(turn, 4, "Z")
            r.at = place
            for sx in ((-w + 0.05, w - 0.05) if rail[0] == "both" else (-w + 0.05,) if rail[0] == "left" else (w - 0.05,)):
                r.tube([(sx, 0, 0.92), (sx, run, rise + 0.92)], 0.03, rail[1], 5)
                for i in range(0, n + 1, 2):
                    r.box((sx - 0.012, run * i / n - 0.012, rise * i / n), (sx + 0.012, run * i / n + 0.012, rise * i / n + 0.92), rail[2] if len(rail) > 2 else rail[1], "zZ")
            self.add(r, "rail", obj)
        return obj, run

    def approach(self, name, x, y, turn, width, z, storey=0, deck=1.2, top="concrete#b3aea2", side="concreteWorn#a39d90", rail=True, slope=30.0, low=None, build="slab", **props):
        """Landing outside a door and steps down to the ground. `turn` 0 heads for +y. `low` is a fixed level instead of the terrain."""
        d = Vector((-math.sin(turn), math.cos(turn)))
        g = (lambda s: low) if low is not None else (lambda s: self.ground(x + d.x * s, y + d.y * s))
        drop = z - g(deck + 0.3)
        deepest = min(g(s * 0.25) for s in range(0, 9))
        thick = max(0.18, z - deepest + 0.12) if low is None else max(0.12, z - low)
        cx, cy = x + d.x * deck / 2, y + d.y * deck / 2
        w, e = (width, deck) if abs(d.x) < 0.5 else (deck, width)
        base = self.floor(name + "_deck", cx - w / 2, cy - e / 2, cx + w / 2, cy + e / 2, z, build, top, side, thick, storey, edge=side, **props)
        if drop > 0.3:
            t, run = math.tan(math.radians(slope)), 0.3
            while z - g(deck + run) > run * t and run < 8:
                run += 0.05
            foot = Vector((x, y)) + d * (deck + run)
            self.stairs(name + "_steps", foot.x, foot.y, turn + math.pi, width, g(deck + run), z, storey, run=run, build=build, tread=top, side=side, solid=True,
                        rail=("both", "steel#2b2d2f") if rail and drop > 0.6 else None, **props)
        return base

    def solid(self, name, lo, hi, build="studSiding", kind="partition", mat="planks#6b4c31", m=None, storey=0, inside=True, turn=0.0, **props):
        """Furniture you can hide behind: a panel, so it blocks, takes damage and breaks. `m` replaces the plain box and uses block coordinates."""
        sx, sy, sz = [abs(b - a) for a, b in zip(lo, hi)]
        mid = [(a + b) / 2 for a, b in zip(lo, hi)]
        along = sx >= sy
        rot = turn if along else turn + math.pi / 2
        if kind == "floor":
            rot, size = turn, [sx, sy, sz]
        else:
            size = [max(sx, sy), sz, min(sx, sy)]
        base = M()
        if m is None:
            half = (size[0] / 2, size[2] / 2, size[1] / 2) if kind != "floor" else (sx / 2, sy / 2, sz / 2)
            base.box([-v for v in half], half, mat, "z")
        else:
            back = (Matrix.Translation(mid) @ Matrix.Rotation(rot, 4, "Z")).inverted()
            base.v, base.f, base.m, base.s = [tuple(back @ Vector(p)) for p in m.v], m.f, m.m, m.s
        if inside:
            props["inside"] = 1
        return self.add(base, name, loc=mid, rot=(0, 0, rot), panel=kind, build=build, storey=storey, size=size, **props)

    # ---- lettering
    def text(self, m, words, x, y, z, height, mat, font="sans", face=0.0, extrude=0.0, width=None, res=2):
        """Capital letters `height` tall, centred on x, z and facing +y (turned by `face`). Condensed to fit `width`."""
        key = (words, font, res, extrude)
        if key not in self.glyphs:
            self.glyphs[key] = self.shape(words, font, res, extrude)
        pts, polys = self.glyphs[key]
        if pts:
            ys, xs = [p.y for p in pts], [p.x for p in pts]
            k = height / max(1e-6, max(ys) - min(ys))
            kx = min(k, width / max(1e-6, max(xs) - min(xs))) if width else k
            cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
            place = Matrix.Translation((x, y, z)) @ Matrix.Rotation(face, 4, "Z")
            for ids, up in polys:
                if up < (-0.5 if extrude else 0.5):
                    continue
                m.poly([place @ Vector((-(pts[i].x - cx) * kx, pts[i].z + extrude, (pts[i].y - cy) * k)) for i in ids], mat)
        return m

    def shape(self, words, font, res, extrude):
        from fontTools.pens.recordingPen import DecomposingRecordingPen
        from fontTools.ttLib import TTFont
        if font not in self.fonts:
            f = TTFont(str(HERE.parent / "square-fonts" / f"{FONTS[font]}.ttf")); self.fonts[font] = (f, f.getGlyphSet(), f.getBestCmap())
        f, glyphs, cmap = self.fonts[font]
        pts, polys, x, k = [], [], 0.0, 1 / f["head"].unitsPerEm
        for ch in words:
            name = cmap.get(ord(ch), ".notdef"); pen = DecomposingRecordingPen(glyphs); glyphs[name].draw(pen)
            loops, now = [], []
            for op, a in pen.value:
                if op == "moveTo":
                    now = [a[0]]
                elif op == "lineTo":
                    now.append(a[0])
                elif op == "qCurveTo":
                    ctrl = list(a[:-1]); end = a[-1]
                    if end is None:             # a loop with no point on the curve starts halfway between two handles
                        end = ((ctrl[-1][0] + ctrl[0][0]) / 2, (ctrl[-1][1] + ctrl[0][1]) / 2); now = [end]
                    for i, c in enumerate(ctrl):
                        e = end if i == len(ctrl) - 1 else ((c[0] + ctrl[i + 1][0]) / 2, (c[1] + ctrl[i + 1][1]) / 2); s0 = now[-1]
                        for j in range(1, res + 1):
                            t = j / res; now.append(tuple((1 - t) ** 2 * s0[q] + 2 * t * (1 - t) * c[q] + t * t * e[q] for q in (0, 1)))
                elif op == "curveTo":
                    s0 = now[-1]
                    for j in range(1, res + 2):
                        t = j / (res + 1); now.append(tuple((1 - t) ** 3 * s0[q] + 3 * t * (1 - t) ** 2 * a[0][q] + 3 * t * t * (1 - t) * a[1][q] + t ** 3 * a[2][q] for q in (0, 1)))
                elif op in ("closePath", "endPath"):
                    ring = [p for p, q in zip(now, now[1:] + now[:1]) if abs(p[0] - q[0]) + abs(p[1] - q[1]) > 1]
                    ring = thin(ring, f["head"].unitsPerEm * (.0055 if res > 1 else .013))
                    if len(ring) > 2:
                        loops.append([(x + p[0] * k, p[1] * k) for p in ring])
            if loops:
                big = max(loops, key=lambda l: abs(area2(l))); sign = area2(big) > 0
                outer = [l if area2(l) > 0 else l[::-1] for l in loops if (area2(l) > 0) == sign]
                holes = [l if area2(l) < 0 else l[::-1] for l in loops if (area2(l) > 0) != sign]

                def within(p, ring):
                    odd = False
                    for a, b in zip(ring, ring[1:] + ring[:1]):
                        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < a[0] + (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]):
                            odd = not odd
                    return odd
                for o in outer:
                    mine = [h for h in holes if within(h[0], o)]
                    ring = bridge(o, mine) if mine else o
                    base = len(pts); pts += [Vector((*p, extrude)) for p in ring]
                    polys += [((base + a, base + b, base + c), 1) for a, b, c in triangulate(ring)]
                    if extrude:
                        for loop in [o, *mine]:
                            for p, q in zip(loop, loop[1:] + loop[:1]):
                                b = len(pts); pts += [Vector((*p, -extrude)), Vector((*q, -extrude)), Vector((*q, extrude)), Vector((*p, extrude))]; polys.append(((b, b + 1, b + 2, b + 3), 0))
            x += f["hmtx"][name][0] * k
        return pts, polys

    # ---- long pieces
    def run(self, name, a, b, z0, z1, build, outside, inside="drywall#d9d0bd", thickness=0.32, storey=0, holes=(), step=3.8, kind="wall", low=None, cuts=(), **props):
        """A wall from a to b in panels, each with at most one hole. Holes are (t0, z0, t1, z1): metres along from a, block height.
        `low` takes the bottom deeper than z0. Returns the panels; panel["hole"] is the hole's place in the list, or -1."""
        length = math.hypot(b[0] - a[0], b[1] - a[1]); d = ((b[0] - a[0]) / length, (b[1] - a[1]) / length)
        order = sorted(range(len(holes)), key=lambda i: holes[i][0])
        marks = [0.0]
        for p, q in zip(order, order[1:]):
            marks.append((holes[p][2] + holes[q][0]) / 2)
        marks.append(length)
        marks = sorted({*marks, *(c for c in cuts if 0.2 < c < length - 0.2)})
        made, bottom = [], z0 if low is None else low
        for s0, s1 in zip(marks, marks[1:]):
            mine = [i for i in order if s0 - 1e-6 <= (holes[i][0] + holes[i][2]) / 2 <= s1 + 1e-6]
            pieces = [(s0, s1, mine[0] if mine else -1)]
            if mine and s1 - s0 > step * 1.35:      # leave long blank ends to panels of their own
                h, pieces = holes[mine[0]], []
                left, right = max(s0, h[0] - 0.7), min(s1, h[2] + 0.7)
                left, right = s0 if left - s0 < 0.9 else left, s1 if s1 - right < 0.9 else right
                if left > s0:
                    pieces.append((s0, left, -1))
                pieces.append((left, right, mine[0]))
                if right < s1:
                    pieces.append((right, s1, -1))
            for p0, p1, hole in pieces:
                n = 1 if hole >= 0 else max(1, math.ceil((p1 - p0) / step - 0.1))
                for k in range(n):
                    u, v = p0 + (p1 - p0) * k / n, p0 + (p1 - p0) * (k + 1) / n
                    opening = None
                    if hole >= 0:
                        h, mid = holes[hole], (u + v) / 2
                        opening = (h[0] - mid, h[1] - bottom, h[2] - mid, h[3] - bottom)
                    obj = self.wall(f"{name}_{len(made)}", (a[0] + d[0] * u, a[1] + d[1] * u), (a[0] + d[0] * v, a[1] + d[1] * v), bottom, z1, build, outside, inside,
                                    thickness, storey, opening, kind, **props)
                    made.append((obj, hole, u, v))
        return made

    def sweep(self, parent, a, b, z, profile, mat, e0=0, e1=0, face=0.0, cap=True, **props):
        """Pushes a profile of (out, up) points along the outside of a wall from a to b. e0, e1: 1 at an outer corner, -1 at an inner one."""
        length = math.hypot(b[0] - a[0], b[1] - a[1]); d = Vector(((b[0] - a[0]) / length, (b[1] - a[1]) / length, 0)); n = Vector((-d.y, d.x, 0))
        m = M()
        A = [Vector((*a, z + up)) + n * (face + out) - d * (face + out) * e0 for out, up in profile]
        B = [Vector((*b, z + up)) + n * (face + out) + d * (face + out) * e1 for out, up in profile]
        for i in range(len(profile) - 1):
            m.poly([B[i], A[i], A[i + 1], B[i + 1]], mat)
        if cap:
            for end, e, flip in ((A, e0, False), (B, e1, True)):
                if not e:
                    m.poly(end if flip else end[::-1], mat)
        return self.add(m, "sweep", parent, **props) if parent else m

    def slope(self, name, pts, build="trussTile", top="clayTile#b66247", under="planks#6b5a45", thickness=0.22, storey=3, kind="roof", mesh=None, **props):
        """A flat convex polygon in space as one tilted panel. Points go counter-clockwise seen from above."""
        P = [Vector(p) for p in pts]
        n = (P[1] - P[0]).cross(P[2] - P[0]).normalized()
        if n.z < 0:
            P, n = P[::-1], -n
        u = Vector((0, 0, 1)).cross(n)
        u = u.normalized() if u.length > 1e-4 else Vector((1, 0, 0))
        v = n.cross(u)
        xs, ys = [p.dot(u) for p in P], [p.dot(v) for p in P]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        centre = u * cx + v * cy + n * (P[0].dot(n) - thickness / 2)
        flat = [(x - cx, y - cy) for x, y in zip(xs, ys)]
        t, m = thickness / 2, M()
        if mesh is None:
            m.poly([(x, y, t) for x, y in flat], top).poly([(x, y, -t) for x, y in flat[::-1]], under)
            for (ax, ay), (bx, by) in zip(flat, flat[1:] + flat[:1]):
                m.poly([(ax, ay, -t), (bx, by, -t), (bx, by, t), (ax, ay, t)], under)
        rot = (math.atan2(v.z, n.z), 0, math.atan2(u.y, u.x))
        if mesh is not None:
            back = Matrix.LocRot(centre, rot).inverted()
            m.v, m.f, m.m, m.s = [tuple(back @ Vector(p)) for p in mesh.v], mesh.f, mesh.m, mesh.s
        return self.add(m, name, loc=centre, rot=rot, panel=kind, build=build, storey=storey, size=[max(xs) - min(xs), max(ys) - min(ys), thickness],
                        outline=[c for p in flat for c in p], **props)

    def leaf(self, wall, side=1, mat="planks#4d3524", glass=False, swing=1.35, width=None, inside=False, pair=False):
        """Door leaves standing open in a wall's hole, so nothing blocks the way."""
        x0, z0, x1, z1 = wall["opening"]
        w = width or ((x1 - x0) / 2 if pair else x1 - x0) - 0.03
        h = min(z1 - z0, 2.35) - 0.03
        m = M()
        base = self.matrix(wall)
        for s in ((-1, 1) if pair else (side,)):
            m.at = base @ Matrix.Translation(((x0 + 0.03) if s < 0 else (x1 - 0.03), -0.06, z0)) @ Matrix.Rotation(s * swing, 4, "Z")
            q = (lambda lo, hi, mt: m.box((min(-s * lo[0], -s * hi[0]), lo[1], lo[2]), (max(-s * lo[0], -s * hi[0]), hi[1], hi[2]), mt))
            if glass:
                for lo, hi in (((0, -.022, 0), (.1, .022, h)), ((w - .1, -.022, 0), (w, .022, h)), ((.1, -.022, 0), (w - .1, .022, .24)), ((.1, -.022, h - .12), (w - .1, .022, h))):
                    q(lo, hi, mat)
                q((w - .09, .022, .95), (w - .05, .07, 1.25), "steel#8f8a80")
            else:
                q((0, -.022, 0), (w, .022, h), mat)
                for lo, hi in (((.12, 0, .2), (w - .12, .034, .85)), ((.12, 0, 1.0), (w - .12, .034, h - .18))):
                    q(lo, hi, mat)
                q((w - .1, .03, .98), (w - .05, .09, 1.03), "steel#a08a55")
        m.at = None
        return self.add(m, "leaf", wall, **({"inside": 1} if inside else {}))

    def casing(self, wall, mat="planks#5b3f29", w=0.12, d=0.03, both=True, inside=True, head=0.0):
        """Trim round a wall's hole."""
        x0, z0, x1, z1 = wall["opening"]; t = wall["size"][2] / 2
        m = M(); m.at = self.matrix(wall)
        for y0, y1 in ((-t - d, -t),) + (((t, t + d),) if both else ()):
            for lo, hi in (((x0 - w, y0, z0), (x0, y1, z1 + w)), ((x1, y0, z0), (x1 + w, y1, z1 + w)), ((x0, y0, z1), (x1, y1, z1 + w))):
                m.box(lo, hi, mat, "z")
            if head:
                m.box((x0 - w - .06, min(y0, y1) - .03, z1 + w), (x1 + w + .06, max(y0, y1) + .03, z1 + w + head), mat)
        m.at = None
        return self.add(m, "casing", wall, **({"inside": 1} if inside else {}))

    def put(self, name, fn, x, y, z, /, turn=0.0, size=None, storey=None, build="studSiding", sort="partition", inside=True, **more):
        """Furniture from furnish.py. With `size` (width, depth, height) it is a panel that stops bullets; without it hangs on the floor below."""
        m = M()
        m.at = Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, "Z")
        fn(m, **more)
        m.at = None
        floor = self.under(x, y, z)
        flag = {"inside": 1} if inside else {}
        if not size:
            o = self.add(m, name, floor, **flag); self.furn[o.name] = (x, y, x, y, min((p[2] for p in m.v), default=z), z)
            return o
        w, d, h = size
        across = d > w                     # panels run along their longest side
        rot = turn + (math.pi / 2 if across else 0)
        mid = Vector((x, y, z + h / 2))
        back = (Matrix.Translation(mid) @ Matrix.Rotation(rot, 4, "Z")).inverted()
        m.v = [tuple(back @ Vector(p)) for p in m.v]
        o = self.add(m, self.uid(name), loc=mid, rot=(0, 0, rot), panel=sort, build=build, storey=floor["storey"] if storey is None else storey,
                     size=[max(w, d), h, min(w, d)], **flag)
        a, b = (w * abs(math.cos(turn)) + d * abs(math.sin(turn))) / 2, (w * abs(math.sin(turn)) + d * abs(math.cos(turn))) / 2
        self.furn[o.name] = (x - a, y - b, x + a, y + b, z, z)
        return o

    def clear(self, x0, y0, x1, y1, z):
        """Keeps furniture out of a doorway, a stair foot or a breach."""
        self.keep.append((min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1), z))

    def prune(self):
        gone = []
        for name, (a, b, c, d, low, z) in list(self.furn.items()):
            if any(a < k[2] and c > k[0] and b < k[3] and d > k[1] and abs(z - k[4]) < 1.2 for k in self.keep):
                gone.append((a, b, c, d, z)); self.objects.pop(name); self.furn.pop(name)
        for name, (x, y, _, _, low, z) in list(self.furn.items()):        # and what stood on it
            if low > z + .3 and any(a - .05 < x < c + .05 and b - .05 < y < d + .05 and abs(z - q) < .3 for a, b, c, d, q in gone):
                self.objects.pop(name); self.furn.pop(name)
        return len(gone)

    def stand(self, name, fn, x, y, /, turn=0.0, size=(0.4, 0.4, 1.0), build="woodPost", sort="partition", sink=0.0, **more):
        """The same outdoors: stands on the terrain and carries its foot down far enough to count as grounded."""
        z = self.ground(x, y) - sink
        m = M()
        m.at = Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, "Z")
        fn(m, **more)
        m.at = None
        w, d, h = size
        low = min(z - 0.1, 0.5)
        rot = turn + (math.pi / 2 if d > w else 0)
        mid = Vector((x, y, (low + z + h) / 2))
        back = (Matrix.Translation(mid) @ Matrix.Rotation(rot, 4, "Z")).inverted()
        m.v = [tuple(back @ Vector(p)) for p in m.v]
        return self.add(m, self.uid(name), loc=mid, rot=(0, 0, rot), panel=sort, build=build, storey=0, size=[max(w, d), z + h - low, min(w, d)])

    def lamp(self, x, y, z, shape="globe", color="#ffd9a6", candela=700, radius=8, size=0.13, circuit=None, owner=None, **more):
        """A light and the glowing thing you see. square.mjs draws the shape so that it can go dark."""
        self.light(x, y, z, color, candela, radius, circuit, owner, shape=shape, size=size, **more)

    def string(self, a, b, sag=0.5, n=None, circuit="string"):
        """Bulbs on a wire between two points. The wire is part of the light drawing too."""
        A, B = Vector(a), Vector(b)
        n = n or max(2, round((B - A).length / 0.45))
        self.bulbs.append({"circuit": circuit, "points": [self.world(*(A.lerp(B, i / n) - Vector((0, 0, 4 * sag * (i / n) * (1 - i / n))))) for i in range(n + 1)]})

    def far(self, m):
        """A hand-made shape for the skyline."""
        self.objects["far"] = Obj("far", m, None)

    def route(self, name, *points):
        self.routes.append({"name": name, "points": [self.world(*p) for p in points]})

    def save(self):
        cut = self.prune()
        n = glb.write(self.folder / "model.glb", list(self.objects.values()))
        if "--weigh" in sys.argv:
            heavy = {}
            for o in self.objects.values():
                k = o.name.split(".")[0]; q = heavy.setdefault((k, bool(o.props.get("inside") or (o.parent and o.parent.props.get("inside")))), [0, 0]); q[0] += 1; q[1] += sum(len(f) - 2 for f in o.mesh.f)
            for (k, i), (c, t) in sorted(heavy.items(), key=lambda q: -q[1][1])[:26]:
                print(f"  {t:7d} {c:4d} x {k} {'inside' if i else 'near'}")
        print(f"{self.folder.name}: {len(self.objects)} objects, {n} triangles, {cut} pieces kept out of doorways")
        dense = lambda v: json.dumps(v, separators=(",", ":")).replace("},{", "},\n{")
        (self.folder / "fixtures.json").write_text('{"lights":' + dense(self.lights) + ',\n"bulbs":' + dense(self.bulbs) + ',\n"panes":' + dense(self.panes) + ',\n"shades":' + dense(self.shades) + ',\n"mirrors":' + dense(self.mirrors) + "}\n")
        (self.folder / "places.json").write_text('{"places":' + dense(self.places) + ',\n"routes":' + dense(self.routes) + "}\n")
