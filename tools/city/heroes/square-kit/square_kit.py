"""Shared pieces for the courthouse square. Everything is authored in the block's own axes (x along the street,
+y towards it, z up) and hung on a panel, so trim falls with its wall. HERO.md has the contract."""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parents[1] / "buildings"), str(HERE)]
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402
from hero_kit import Hero  # noqa: E402
import survey  # noqa: E402

FONTS = {"slab": "AlfaSlabOne-Regular", "west": "Rye-Regular", "serif": "OldStandard-Bold", "sans": "BebasNeue-Regular",
         "script": "Lobster-Regular", "fat": "AbrilFatface-Regular"}
TAU = math.tau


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


class Square(Hero):
    def __init__(self, folder):
        super().__init__(folder)
        self.lights, self.places, self.fonts, self.n, self.power = [], [], {}, 0, "shops"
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
        mesh = bpy.data.meshes.new(name)
        slots = list(dict.fromkeys(m.m))
        mesh.from_pydata(m.v, [], m.f)
        for s in slots:
            mesh.materials.append(self.material(s))
        index = {s: i for i, s in enumerate(slots)}
        mesh.polygons.foreach_set("material_index", [index[s] for s in m.m])
        mesh.polygons.foreach_set("use_smooth", m.s)
        mesh.update()
        obj = self._object(self.uid(name) if parent else name, mesh, parent)
        if parent:
            obj.matrix_parent_inverse = self.matrix(parent).inverted()
        else:
            obj.location, obj.rotation_euler = loc, rot or (0, 0, 0)
        for key, value in props.items():
            obj[key] = value
        return obj

    @staticmethod
    def matrix(obj):
        return Matrix.LocRotScale(obj.location, obj.rotation_euler, None)

    def light(self, x, y, z, color="#ffb46b", candela=120, radius=7, circuit=None, owner=None, **more):
        c = int(color[1:], 16)
        self.lights.append({"position": self.world(x, y, z), "color": c, "candela": candela, "radius": radius,
                            "circuit": circuit or self.power, "panel": owner.name if owner else None, **more})

    # ---- panels
    def wall(self, name, a, b, z0, z1, build, outside, inside="plaster#d9d0bd", thickness=0.32, storey=0, opening=None, kind="wall", reveal=None, **props):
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

    def pane(self, name, wall, kind="window", build="glass", frame="paint#e8e4da", pane="glass", bars=(1, 1), depth=0.09, f=0.06, set=0.0, arch=0.0, low=0.0, lowmat=None, **props):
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
        m.poly([(w - f, 0, b), (-w + f, 0, b), (-w + f, 0, h - f / 2), (w - f, 0, h - f / 2)], pane)
        m.at = None
        obj = self.add(m, name, loc=(0, 0, 0), panel=kind, build=build, storey=wall["storey"], size=[2 * w, 2 * h, depth], **props)
        at = self.matrix(wall) @ Matrix.Translation(((x0 + x1) / 2, 0, (y0 + y1) / 2))
        obj.location, obj.rotation_euler = at.to_translation(), wall.rotation_euler
        return obj

    def floor(self, name, x0, y0, x1, y1, z, build, top, under="plaster#cfc8b8", thickness=0.25, storey=0, kind="floor", edge=None, **props):
        m, w, d, t = M(), (x1 - x0) / 2, (y1 - y0) / 2, thickness / 2
        m.poly([(-w, -d, t), (w, -d, t), (w, d, t), (-w, d, t)], top).poly([(-w, d, -t), (w, d, -t), (w, -d, -t), (-w, -d, -t)], under)
        m.box((-w, -d, -t), (w, d, t), edge or under, "zZ")
        return self.add(m, name, loc=((x0 + x1) / 2, (y0 + y1) / 2, z - t), panel=kind, build=build, storey=storey, size=[2 * w, 2 * d, thickness], **props)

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
        if font not in self.fonts:
            self.fonts[font] = bpy.data.fonts.load(str(HERE.parent / "square-fonts" / f"{FONTS[font]}.ttf"))
        curve = bpy.data.curves.new("text", "FONT")
        curve.body, curve.font, curve.resolution_u, curve.extrude, curve.align_x = words, self.fonts[font], res, extrude, "CENTER"
        obj = bpy.data.objects.new("text", curve)
        bpy.context.scene.collection.objects.link(obj)
        bpy.context.view_layer.update()
        made = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        pts = [v.co.copy() for v in made.vertices]
        if pts:
            ys, xs = [p.y for p in pts], [p.x for p in pts]
            k = height / max(1e-6, max(ys) - min(ys))
            kx = min(k, width / max(1e-6, max(xs) - min(xs))) if width else k
            cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
            place = Matrix.Translation((x, y, z)) @ Matrix.Rotation(face, 4, "Z")
            for p in made.polygons:
                if not extrude and p.normal.z < 0.5:
                    continue
                if extrude and p.normal.z < -0.5:
                    continue
                q = [place @ Vector((-(pts[i].x - cx) * kx, pts[i].z * 1.0 + extrude, (pts[i].y - cy) * k)) for i in p.vertices]
                m.poly(q, mat)
        bpy.data.objects.remove(obj)
        bpy.data.curves.remove(curve)
        return m

    def save(self):
        super().save()
        (self.folder / "lights.json").write_text(json.dumps(self.lights, separators=(",", ":")).replace("},{", "},\n{") + "\n")
        (self.folder / "places.json").write_text(json.dumps(self.places, indent=0) + "\n")
