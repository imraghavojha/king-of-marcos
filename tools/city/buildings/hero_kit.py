"""Blender helpers for hero buildings. Read HERO.md first.

Blender axes here: x right, y away from the front door side's back (local -z in game), z up, metres. In a panel's own
space x runs along it, z is up and +y faces outdoors.
"""

import json
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix

ROOT = Path(__file__).resolve().parents[3]
LAYERS = {layer["name"] for layer in json.loads((ROOT / "src/client/world/buildings/palette.json").read_text())["layers"]}


class Hero:
    def __init__(self, folder):
        self.folder = Path(folder).resolve()
        self.info = json.loads((self.folder / "hero.json").read_text())
        #: Real outlines as lists of (x, y), first the building itself, then anything else it replaces.
        self.footprints = [[tuple(p) for p in ring] for ring in self.info["footprints"]]
        bpy.ops.wm.read_factory_settings(use_empty=True)

    def material(self, spec):
        """'ashlar#c9b896' is a palette material and its colour. 'glass' and 'glass#rrggbb' are panes."""
        found = bpy.data.materials.get(spec)
        if found:
            return found
        name = spec.split("#")[0].split("@")[0]
        if name != "glass" and name not in LAYERS:
            raise ValueError(f"{name} is not in palette.json")
        return bpy.data.materials.new(spec)

    def _object(self, name, mesh, parent):
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.parent = parent
        return obj

    def boxes(self, name, parts, parent, **props):
        """One mesh from ((x0, y0, z0), (x1, y1, z1), material) boxes, in the parent's space."""
        bm, slots = bmesh.new(), {}
        for low, high, spec in parts:
            slot = slots.setdefault(spec, len(slots))
            size = [abs(b - a) for a, b in zip(low, high)]
            mid = [(a + b) / 2 for a, b in zip(low, high)]
            made = bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(mid) @ Matrix.Diagonal((*size, 1)))
            for face in {f for v in made["verts"] for f in v.link_faces}:
                face.material_index = slot
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        for spec in slots:
            mesh.materials.append(self.material(spec))
        obj = self._object(name, mesh, parent)
        for key, value in props.items():
            obj[key] = value
        return obj

    def wall(self, name, a, b, z0, z1, build, outside, inside="drywall#d9d4c8", thickness=0.3, storey=0, opening=None, kind="wall", **props):
        """A wall from a to b. Outdoors is on the left when walking from a to b, so go clockwise round the building.

        `opening` is (x0, z0, x1, z1) with x from the middle of the wall and z from its bottom.
        """
        length = math.hypot(b[0] - a[0], b[1] - a[1])
        h, w, t = (z1 - z0) / 2, length / 2, thickness / 2
        holes = [(-w, -h, w, h)]
        if opening:
            x0, y0, x1, y1 = opening[0], opening[1] - h, opening[2], opening[3] - h
            holes = [(-w, -h, x0, h), (x1, -h, w, h), (x0, -h, x1, y0), (x0, y1, x1, h)]
            props["opening"] = [x0, y0, x1, y1]
        parts = []
        for x0, y0, x1, y1 in holes:
            if x1 - x0 > 1e-4 and y1 - y0 > 1e-4:
                parts.append(((x0, -t + 0.02, y0), (x1, t, y1), outside))
                parts.append(((x0, -t, y0), (x1, -t + 0.02, y1), inside))
        obj = self.boxes(name, parts, None, panel=kind, build=build, storey=storey, size=[length, z1 - z0, thickness], **props)
        obj.location = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z0 + h)
        obj.rotation_euler.z = math.atan2(b[1] - a[1], b[0] - a[0])
        return obj

    def fill(self, name, wall, build="glass", kind="window", frame="paint#e8e4da", pane="glass", depth=0.08, bars=(1, 1), **props):
        """A window or door that fills a wall's opening and breaks on its own."""
        x0, y0, x1, y1 = wall["opening"]
        w, h, f = (x1 - x0) / 2, (y1 - y0) / 2, 0.05
        parts = [((-w, -depth / 2, -h), (-w + f, depth / 2, h), frame), ((w - f, -depth / 2, -h), (w, depth / 2, h), frame),
                 ((-w + f, -depth / 2, -h), (w - f, depth / 2, -h + f), frame), ((-w + f, -depth / 2, h - f), (w - f, depth / 2, h), frame)]
        for i in range(1, bars[0] + 1):
            x = -w + 2 * w * i / (bars[0] + 1)
            parts.append(((x - 0.015, -0.02, -h + f), (x + 0.015, 0.02, h - f), frame))
        for i in range(1, bars[1] + 1):
            z = -h + 2 * h * i / (bars[1] + 1)
            parts.append(((-w + f, -0.02, z - 0.015), (w - f, 0.02, z + 0.015), frame))
        parts.append(((-w + f, -0.004, -h + f), (w - f, 0.004, h - f), pane))
        obj = self.boxes(name, parts, None, panel=kind, build=build, storey=wall["storey"], size=[2 * w, 2 * h, depth], **props)
        obj.matrix_world = Matrix.LocRotScale(wall.location, wall.rotation_euler, None) @ Matrix.Translation(((x0 + x1) / 2, 0, (y0 + y1) / 2))
        return obj

    def flat(self, name, low, high, z, build, top, under="ceilingTile#d8d6d0", thickness=0.25, storey=0, kind="floor", tilt=0.0, turn=0.0, **props):
        """A floor or roof whose upper face passes through height z at its middle.

        `tilt` in radians lowers the +y side, after `turn` radians about the vertical.
        """
        w, d, t = (high[0] - low[0]) / 2, (high[1] - low[1]) / 2, thickness / 2
        parts = [((-w, -d, -t + 0.02), (w, d, t), top), ((-w, -d, -t), (w, d, -t + 0.02), under)]
        obj = self.boxes(name, parts, None, panel=kind, build=build, storey=storey, size=[2 * w, 2 * d, thickness], **props)
        obj.location = ((low[0] + high[0]) / 2, (low[1] + high[1]) / 2, z - t * math.cos(tilt))
        obj.rotation_mode = "XYZ"
        obj.rotation_euler = (-tilt, 0, turn)
        return obj

    def save(self):
        """Writes model.glb next to hero.json, ready for `hero.ts build`."""
        path = self.folder / "model.glb"
        bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", export_extras=True, export_yup=True,
                                  export_apply=True, export_animations=False, export_texcoords=False, export_image_format="NONE")
        print(f"{path.name} {path.stat().st_size / 1e6:.2f} MB")
