"""Shared hero construction in Blender axes, in metres."""

import sys, math, json, struct, random
from pathlib import Path
from math import sin, cos, pi, hypot, ceil, atan2
from mathutils import Vector, Matrix
import bpy, bmesh

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "buildings"))
from hero_kit import Hero, ROOT

cream = "stucco#e2d6b7"
white = "paint#e5e3dd"
black = "paint#333239"
steel = "steel#b9bfc1@0.008"
wood = "planks#836042"
oak = "woodFloor#b57943"
stone = "concreteWorn#bcb4a4"
roof = "membrane#b2afa8"
warm = "paint#ffce87!0.09"
cool = "paint#e8faff!0.12"
red = "paint#b32e37"
brass = "paint#d3a04b"
navy = "paint#3d374a"
tile = "tileFloor#b7ac96"


def span(a, b, step=3.5):
    n = ceil(abs(b - a) / step)
    for i in range(n):
        yield a + (b - a) * i / n, a + (b - a) * (i + 1) / n


class Site(Hero):
    def __init__(self, folder):
        super().__init__(folder)
        self.lights = []
        self.places = {}
        self.routes = []
        self.far = []
        self.notes = []
        self.slots = {}
        self.groups = {}
        self.windows = []
        self.actors = []
        self.metal = []
        self.detail = {}
        self.base = self.info["groundMin"] - self.info["origin"][1] - 0.24

    def xyz(self, x, y, h=0):
        a = self.info["yaw"]
        X, H, Z = self.info["origin"]
        return [round(n, 3) for n in (X + x * cos(a) - y * sin(a), H + h, Z - x * sin(a) - y * cos(a))]

    def local(self, X, Z, H):
        a = self.info["yaw"]
        x, h, z = self.info["origin"]
        return ((X - x) * cos(a) - (Z - z) * sin(a), -(X - x) * sin(a) - (Z - z) * cos(a), H - h)

    def mark(self, name, x, y, h=0):
        self.places[name] = self.xyz(x, y, h)

    def route(self, *points):
        self.routes.append([self.xyz(*p) for p in points])

    def light(self, x, y, h, color, cd, r, fl=0, owner=None, grid=True):
        self.lights.append(
            dict(
                position=self.xyz(x, y, h),
                color=int(color, 16),
                candela=cd,
                radius=r,
                flicker=fl,
                owner=owner.name if owner else None,
                grid=grid,
            )
        )

    def rect(self, n, x, y, h, w, d, t, m=stone, k="floor", s=0, b="slab", a=0, **kw):
        return self.flat(
            n, (x - w / 2, y - d / 2), (x + w / 2, y + d / 2), h, b, m, thickness=t, storey=s, kind=k, turn=a, **kw
        )

    def block(self, n, x, y, h, w, d, t, m, b="woodPost", k="column", s=0, a=0, **kw):
        o = self.boxes(
            n,
            [((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), m)],
            None,
            panel=k,
            build=b,
            storey=s,
            size=[w, t, d],
            **kw,
        )
        o.location = (x, y, h + t / 2)
        o.rotation_euler.z = a
        return o

    def add(self, p, x, y, h, w, d, t, m, a=0, bevel=0, inside=False):
        # Batch accessories by owner, preserving individual breakable panels.
        self.detail.setdefault((p, inside), []).append((x, y, h, w, d, t, m, a, bevel))

    def rod(self, p, start, end, r, m, n=8, tip=None, inside=False, capped=True):
        v = Vector(end) - Vector(start)
        mesh = bpy.data.meshes.new("turned")
        bm = bmesh.new()
        bmesh.ops.create_cone(
            bm, cap_ends=capped, segments=n, radius1=r, radius2=r if tip is None else tip, depth=v.length
        )
        bm.to_mesh(mesh)
        bm.free()
        mesh.materials.append(self.material(m))
        o = self._object("turned", mesh, p)
        mesh.transform(
            p.matrix_basis.inverted()
            @ Matrix.Translation((Vector(start) + Vector(end)) / 2)
            @ v.to_track_quat("Z", "Y").to_matrix().to_4x4()
        )
        if inside:
            o["inside"] = 1
        return o

    def label(self, p, text, x, y, h, w, t, m, a=0):
        # Front faces -Y. Positive turn faces +X.
        f = bpy.data.curves.new(text, "FONT")
        f.body = text
        f.align_x = "CENTER"
        f.align_y = "CENTER"
        f.resolution_u = 3
        f.extrude = 0 if t < 0.33 else 0.009
        f.materials.append(self.material(m))
        o = self._object(text, f, None)
        bpy.context.view_layer.update()
        mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(o, do_unlink=True)
        lo = [min(v.co[i] for v in mesh.vertices) for i in range(2)]
        hi = [max(v.co[i] for v in mesh.vertices) for i in range(2)]
        mesh.transform(
            p.matrix_basis.inverted()
            @ Matrix.Translation((x, y, h))
            @ Matrix.Rotation(a, 4, "Z")
            @ Matrix.Rotation(pi / 2, 4, "X")
            @ Matrix.Diagonal((w / (hi[0] - lo[0]), t / (hi[1] - lo[1]), 1, 1))
            @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, 0))
        )
        return self._object(text, mesh, p)

    def bay(
        self,
        n,
        A,
        B,
        z,
        height,
        mat,
        style="",
        s=0,
        frame=black,
        b="studStucco",
        sill=0.54,
        top=2.75,
        bars=(1, 0),
        width=None,
        back="paint#dbcdb3@0.018",
        th=0.24,
    ):
        x, y = [(u + v) / 2 for u, v in zip(A, B)]
        L = math.dist(A, B)
        door = style == "door"
        half = min(width or (2.1 if door else L - 0.44), L - 0.24) / 2
        opening = (-half, 0 if door else sill, half, min(top, height - 0.12)) if style else None
        p = self.wall(n, A, B, z, z + height, b, mat, back, th, s, opening)
        a = p.rotation_euler.z
        if door:
            self.mark(p.name, x, y, z)
            for sign in [-1, 1]:
                u = sign * half
                self.add(p, x + u * cos(a), y + u * sin(a), z + top / 2, 0.08, th + 0.04, top, frame, a)
            self.add(p, x, y, z + top, 2 * half + 0.12, th + 0.04, 0.09, frame, a)
        elif style == "window":
            leaf = self.fill(n + " glass", p, frame=frame, pane="glass#9badb3", bars=bars)
            self.last_leaf = leaf
            if self.info["slug"].startswith("strip-"):
                from refine import clear_window

                clear_window(self, leaf)
        return p

    def slab(self, x0, y0, x1, y1, z, m=tile, s=0, k="floor", step=4, thick=None):
        for u, v in span(x0, x1, step):
            for l, r in span(y0, y1, step):
                yield self.rect(
                    k,
                    (u + v) / 2,
                    (l + r) / 2,
                    z,
                    v - u,
                    r - l,
                    thick or (0.23 if s else max(0.24, z - self.base)),
                    m,
                    k,
                    s,
                    "steelDeck" if k == "roof" else "slab",
                )

    def sign(self, x, y, text, color, h=10, a=0, face=white, light="ffa960"):
        p = self.block("pylon", x, y, self.base, 0.46, 0.56, h - self.base, white, "steelColumn", a=a)
        D = self.add
        D(p, x, y, 0.38, 0.95, 0.95, 0.95, stone, a, 0.06)
        D(p, x, y, h, 5.6, 0.62, 2.25, black, a, 0.075)
        for q in [a, a + pi]:

            def cut(v):
                return x + sin(q) * v, y - cos(q) * v

            D(p, *cut(0.335), h, 5.45, 0.07, 2.1, face, q)
            D(p, *cut(0.384), h - 0.9, 5.45, 0.05, 0.21, color, q)
            self.label(p, text, *cut(0.397), h + 0.12, 4.99, 0.78, color, q)
        self.light(x, y, h - 0.9, light, 380, 13, 0.19, p)
        self.mark("Pole sign", x, y)
        return p

    def save(self):
        if self.folder.name[6:] in {"tapo", "burger", "coffee", "exxen", "stripes", "drive", "chicken"}:
            from access import build

            build(self)
        for (p, inside), parts in self.detail.items():
            bm = bmesh.new()
            slots = {}
            inv = p.matrix_basis.inverted()
            for x, y, h, w, d, t, m, a, bev in parts:
                slot = slots.setdefault(m, len(slots))
                mat = inv @ Matrix.Translation((x, y, h)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Diagonal((w, d, t, 1))
                vs = bmesh.ops.create_cube(bm, size=1, matrix=mat)["verts"]
                for face in {f for v in vs for f in v.link_faces}:
                    face.material_index = slot
                if bev:
                    bmesh.ops.bevel(
                        bm,
                        geom=list({e for v in vs for e in v.link_edges}),
                        offset=min(bev, min(w, d, t) * 0.43),
                        segments=1,
                        affect="EDGES",
                        material=slot,
                    )
            mesh = bpy.data.meshes.new("detail")
            bm.to_mesh(mesh)
            bm.free()
            for m in slots:
                mesh.materials.append(self.material(m))
            o = self._object("detail", mesh, p)
            if inside:
                o["inside"] = 1
        if self.far:
            self.boxes("far", self.far, None)
        from refine import compact

        compact(self)
        super().save()
        file = self.folder / "model.glb"
        raw = file.read_bytes()
        length = struct.unpack_from("<I", raw, 12)[0]
        doc = json.loads(raw[20 : 20 + length])
        nodes = doc["nodes"]
        roots = doc["scenes"][0]["nodes"]
        panels = [i for i in roots if "panel" in nodes[i].get("extras", {})]
        order = self.folder / "panels.json"
        if order.exists():
            for i, n in enumerate(json.loads(order.read_text())):
                self.slots[i] = n
        for slot, name in self.slots.items():
            j = next(j for j, i in enumerate(panels) if nodes[i]["name"] == name)
            panels[slot], panels[j] = panels[j], panels[slot]
        if self.slots:
            roots[:] = panels + [i for i in roots if i not in panels]
            js = json.dumps(doc, separators=(",", ":")).encode()
            js += b" " * (-len(js) % 4)
            tail = raw[20 + length :]
            file.write_bytes(raw[:8] + struct.pack("<II", 20 + len(js) + len(tail), len(js)) + b"JSON" + js + tail)
        ids = {nodes[i]["name"]: j for j, i in enumerate(panels)}
        for l in self.lights:
            l["panel"] = ids.get(l.pop("owner"))
        groups = {k: [ids[v] for v in vs] for k, vs in self.groups.items()}
        (self.folder / "site.json").write_text(
            json.dumps(
                dict(
                    lights=self.lights,
                    groups=groups,
                    places=self.places,
                    routes=self.routes,
                    windows=[[ids[k], *v] for k, *v in self.windows],
                    actors=[[ids[k], *v] for k, *v in self.actors],
                    metal=[[ids[k], *v] for k, *v in self.metal],
                ),
                indent=1,
            )
            + "\n"
        )
        body = [
            "# " + self.info["name"],
            "",
            *self.notes,
            "",
            "World metres in X, Y, Z order. Heights mark walking surfaces unless noted.",
            "",
            "| Place | X | Y | Z |",
            "|---|---:|---:|---:|",
        ]
        for name, pos in self.places.items():
            body.append("| " + name + " | " + " | ".join(map(str, pos)) + " |")
        for k, vs in groups.items():
            body += ["", k + " panels " + ", ".join(map(str, vs)) + "."]
        (self.folder / "PLACES.md").write_text("\n".join(body) + "\n")
