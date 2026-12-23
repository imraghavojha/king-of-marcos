"""Turns two open fonts into flat letter shapes for signs: letters.json.
tools/heavy.sh /Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 --python tools/city/heroes/quad-kit/letters.py

Old Standard and Bebas Neue, SIL Open Font License 1.1. The files and licences are in ../square-fonts.
"""
import json
from pathlib import Path

import bmesh
import bpy

HERE = Path(__file__).resolve().parent
CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'.,-/ "


def shape(text, font, resolution):
    curve = bpy.data.curves.new("t", "FONT"); curve.body, curve.font, curve.resolution_u, curve.size = text, font, resolution, 1.0
    obj = bpy.data.objects.new("t", curve); bpy.context.scene.collection.objects.link(obj); bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get())); bm = bmesh.new(); bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.dissolve_limit(bm, angle_limit=0.02, verts=bm.verts, edges=bm.edges); bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.verts.index_update(); points = [(v.co.x, v.co.y) for v in bm.verts]; faces = [[v.index for v in f.verts] for f in bm.faces]
    bm.free(); bpy.data.objects.remove(obj); bpy.data.curves.remove(curve); bpy.data.meshes.remove(mesh)
    return points, faces


out = {}
for name, file, resolution in (("serif", "OldStandard-Bold.ttf", 2), ("sans", "BebasNeue-Regular.ttf", 2)):
    font = bpy.data.fonts.load(str(HERE.parent / "square-fonts" / file)); tall = max(y for _, y in shape("H", font, 1)[0]); right = max(x for x, _ in shape("H", font, 1)[0]); glyphs = {}
    for ch in CHARS:
        points, faces = shape(ch, font, resolution) if ch != " " else ([], []); advance = max(x for x, _ in shape(ch + "H", font, 1)[0]) - right
        glyphs[ch] = {"w": round(advance / tall, 4), "p": [[round(x / tall, 4), round(y / tall, 4)] for x, y in points], "f": faces}
    out[name] = glyphs; print(name, sum(len(g["f"]) for g in glyphs.values()) / len(glyphs), "triangles a letter")
(HERE / "letters.json").write_text(json.dumps(out, separators=(",", ":")))
