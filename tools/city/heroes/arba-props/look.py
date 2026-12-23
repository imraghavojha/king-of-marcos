"""A contact sheet of the library without the game: Blender -b --python look.py -- out.png name,name,..."""
import sys, math, json
import bpy, numpy as np
from mathutils import Vector
from pathlib import Path
out, names = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
names = names.split(","); cols = math.ceil(math.sqrt(len(names) * 1.5)); rows = math.ceil(len(names) / cols)
for i, n in enumerate(names):
    f = next(p for p in (Path(f"/tmp/arba/props/made-{n}.npz"), Path(f"/tmp/arba/props/scan-{n}.npz")) if p.exists())
    d = np.load(f); p = d["p0"]; lo, hi = p.min(0), p.max(0); k = 0.86 / max(hi - lo)
    me = bpy.data.meshes.new(n); me.from_pydata(((p - (lo + hi) / 2) * k).tolist(), [], np.arange(len(p)).reshape(-1, 3).tolist())
    me.normals_split_custom_set(d["n0"].tolist())
    slots = json.loads(str(d["slots"])) if "slots" in d else None
    if slots:
        uv = me.uv_layers.new(name="u"); uv.uv.foreach_set("vector", d["u0"].reshape(-1).tolist())
    specs = json.loads(str(d["specs"])) if "specs" in d else ["#b0a898"] * 9
    for sp in specs:
        m = bpy.data.materials.new(sp); h = sp.split("#")[1][:6] if "#" in sp else "8899aa"; m.diffuse_color = [(int(h[j:j + 2], 16) / 255) ** 2.2 for j in (0, 2, 4)] + [1]; me.materials.append(m)
    for q, m in zip(slots or [], me.materials):
        if q["color"]:
            m.use_nodes = True; t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(q["color"]); m.node_tree.nodes.active = t
    me.polygons.foreach_set("material_index", d["m0"])
    o = bpy.data.objects.new(n, me); s.collection.objects.link(o); o.location = ((i % cols) - (cols - 1) / 2, 0, -(i // cols) + (rows - 1) / 2)
    o.rotation_euler = (math.radians(-24), 0, math.radians(180 - (12 if "front" in sys.argv else 32))); o.rotation_mode = "XYZ"
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); s.collection.objects.link(cam); s.camera = cam
cam.data.type = "ORTHO"; cam.data.ortho_scale = max(cols, rows * 1.0) if cols >= rows else rows; cam.location = (0, -10, 0); cam.rotation_euler = (math.pi / 2, 0, 0)
s.render.engine = "BLENDER_WORKBENCH"; s.display.shading.light = "STUDIO"; s.display.shading.color_type = "TEXTURE" if len(sys.argv) and "front" in sys.argv else "MATERIAL"; s.display.shading.show_cavity = True; s.display.shading.show_shadows = True
s.render.resolution_x, s.render.resolution_y = cols * 300, rows * 300; s.render.filepath = out; bpy.ops.render.render(write_still=True)
