"""Cuts the downloaded scans to two levels of detail each. Run by build.sh: Blender -b --python scan.py -- <part> <parts>
Every model stands on z = 0, centred, facing +y, in metres. The result is cached per model in /tmp/arba/props."""
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix

HERE = Path(__file__).resolve().parent
SCANS, CACHE = HERE.parents[3] / "refs/materials/polyhaven", Path("/tmp/arba/props")
part, parts = (int(v) for v in sys.argv[sys.argv.index("--") + 1:][:2])
# name -> (triangles near, triangles far, only these nodes, scale). Anything else follows from its size.
SPECIAL = json.loads((HERE / "scans.json").read_text())
names = [n for line in (HERE / "models.txt").read_text().splitlines() for n in line.split("#")[0].split()]


def evaluated(o, ratio):
    mod = None
    if ratio < 1:
        mod = o.modifiers.new("cut", "DECIMATE")
        mod.ratio = ratio
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = e.to_mesh()
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    loops, mats = np.empty(n * 3, np.int32), np.empty(n, np.int32)
    me.loop_triangles.foreach_get("loops", loops)
    me.loop_triangles.foreach_get("material_index", mats)
    vi, co = np.empty(len(me.loops), np.int32), np.empty(len(me.vertices) * 3, np.float32)
    me.loops.foreach_get("vertex_index", vi)
    me.vertices.foreach_get("co", co)
    nor, uv = np.empty(len(me.loops) * 3, np.float32), np.zeros(len(me.loops) * 2, np.float32)
    me.corner_normals.foreach_get("vector", nor)
    if me.uv_layers:
        me.uv_layers[0].uv.foreach_get("vector", uv)
    out = co.reshape(-1, 3)[vi[loops]], nor.reshape(-1, 3)[loops], uv.reshape(-1, 2)[loops], mats
    e.to_mesh_clear()
    if mod:
        o.modifiers.remove(mod)
    return out


def image(node, kind):
    """The file behind a socket of the shader, through whatever sits in between."""
    seen, stack = set(), [l.from_node for l in node.inputs[kind].links]
    while stack:
        n = stack.pop()
        if n in seen:
            continue
        seen.add(n)
        if n.type == "TEX_IMAGE" and n.image:
            return bpy.path.abspath(n.image.filepath)
        stack += [l.from_node for i in n.inputs for l in i.links]
    return ""


def convert(name):
    want = SPECIAL.get(name, {})
    source = SCANS / name / f"{name}.gltf"
    out = CACHE / f"scan-{name}.npz"
    stamp = "3" + json.dumps(want, sort_keys=True)
    if out.exists() and str(np.load(out)["stamp"]) == stamp:
        return
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source), merge_vertices=True)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if "only" in want:
        meshes = [o for o in meshes if any(w in o.name for w in want["only"])]
    if "nodes" in want:
        meshes = [o for i, o in enumerate(sorted(meshes, key=lambda o: o.name)) if i in want["nodes"]]
    keep = set(meshes)
    for o in list(bpy.context.scene.objects):
        o.select_set(o in keep)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    if len(meshes) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.data.transform(o.matrix_world)
    o.matrix_world = Matrix()
    # Scans face -y after import. Ours face +y.
    o.data.transform(Matrix.Rotation(math.pi + math.radians(want.get("turn", 0)), 4, "Z") @ Matrix.Scale(want.get("scale", 1), 4))
    co = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    lo, hi = co.min(0), co.max(0)
    o.data.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    size = float(np.linalg.norm(hi - lo))
    o.data.calc_loop_triangles()
    tris = len(o.data.loop_triangles)
    near = want.get("near") or int(min(3200, max(260, 1500 * size ** 0.7)))
    far = want.get("far") or max(40, near // 6)
    # Clear glass would be drawn as a solid sheet, hiding what lies behind it.
    clear = {m["name"] for m in json.loads(source.read_text()).get("materials", []) if m.get("alphaMode") == "BLEND"} | set(want.get("drop", ()))
    gone = {i for i, m in enumerate(o.data.materials) if m and m.name in clear}
    if gone:
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in gone], context="FACES")
        bm.to_mesh(o.data)
        bm.free()
    # Merge the seams first, or the cut tears the model open.
    data = {"stamp": stamp, "size": (hi - lo).astype(np.float32)}
    for lod, count in enumerate((near, far)):
        data[f"p{lod}"], data[f"n{lod}"], data[f"u{lod}"], data[f"m{lod}"] = evaluated(o, count / max(tris, 1))
    slots = []
    for m in o.data.materials:
        b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if m and m.node_tree else None
        flat = want["flat"] if want.get("flat") and "glass" in m.name else [round(float(v), 4) for v in b.inputs["Base Color"].default_value[:3]] if b else [0.5] * 3
        slots.append(dict(color=image(b, "Base Color") if b else "", normal=image(b, "Normal") if b else "", arm=image(b, "Roughness") if b else "", alpha=image(b, "Alpha") if b else "", flat=flat))
    np.savez_compressed(out, slots=json.dumps(slots), **data)
    print(f"SCAN {name} {tris} -> {len(data['m0'])} / {len(data['m1'])}, {len(slots)} materials", flush=True)


for i, n in enumerate(names):
    if i % parts == part:
        try:
            convert(n)
        except Exception as e:  # noqa: BLE001
            print(f"SCAN {n} FAILED {e}", flush=True)
