"""Blender: today's drawing (left) beside the new model (right), one picture each. For looking at, nothing in the game uses it.
Blender -b --factory-startup -P view.py -- <built folder> <today.json from today.ts> <folder for pictures> <thing[:azimuth[:level[:zoom on the new one[:height 0 to 1]]]] ...>"""
import bpy, gzip, json, math, sys
from pathlib import Path
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
from pack import values

built, today, pics, *wanted = sys.argv[sys.argv.index('--') + 1:]
raw = gzip.decompress(Path(built, 'things.bin').read_bytes())
n = int.from_bytes(raw[:4], 'little'); head = json.loads(raw[4:4 + n]); raw = raw[4 + n:]
old = json.loads(Path(today).read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'BLENDER_EEVEE'
S.eevee.taa_render_samples = 24
S.render.resolution_x, S.render.resolution_y = 1100, 640
S.view_settings.view_transform = 'AgX'


def material(name, new):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = True
    N, L = m.node_tree.nodes, m.node_tree.links
    b = N['Principled BSDF']
    c, f = N.new('ShaderNodeVertexColor'), N.new('ShaderNodeVertexColor')
    c.layer_name, f.layer_name = 'c', 'f'
    parts = N.new('ShaderNodeSeparateColor'); L.new(f.outputs[0], parts.inputs[0])
    if not new:
        L.new(c.outputs[0], b.inputs['Base Color']); L.new(parts.outputs[0], b.inputs['Roughness']); L.new(parts.outputs[1], b.inputs['Metallic'])
        return m
    def tex(file, data):
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(str(Path(built, 'full', file)))
        if data: t.image.colorspace_settings.name = 'Non-Color'
        return t
    skin, relief = tex('skin.jpg', 0), tex('relief.jpg', 1)
    mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1
    L.new(skin.outputs[0], mul.inputs[6]); L.new(c.outputs[0], mul.inputs[7]); L.new(mul.outputs[2], b.inputs['Base Color'])
    s = N.new('ShaderNodeSeparateColor'); L.new(relief.outputs[0], s.inputs[0])
    inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; L.new(s.outputs[1], inv.inputs[1])
    j = N.new('ShaderNodeCombineColor'); L.new(s.outputs[0], j.inputs[0]); L.new(inv.outputs[0], j.inputs[1]); j.inputs[2].default_value = 1
    nm = N.new('ShaderNodeNormalMap'); L.new(j.outputs[0], nm.inputs[1]); L.new(nm.outputs[0], b.inputs['Normal'])
    r = N.new('ShaderNodeMath'); r.operation = 'MULTIPLY'; L.new(s.outputs[2], r.inputs[0]); L.new(parts.outputs[0], r.inputs[1]); L.new(r.outputs[0], b.inputs['Roughness'])
    L.new(parts.outputs[1], b.inputs['Metallic'])
    return m


looks = material('today', False), material('new', True)


def mesh(name, p, nor, tri, c, f, uv, look, at):
    turn = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)
    m = bpy.data.meshes.new(name); m.from_pydata((turn(p) + (at, 0, 0)).tolist(), [], tri.tolist())
    order = np.array([l.vertex_index for l in m.loops])
    for key, a in (('c', c), ('f', f)):
        k = m.color_attributes.new(key, 'FLOAT_COLOR', 'POINT'); k.data.foreach_set('color', np.hstack([a, np.ones((len(a), 1))]).astype('f').ravel())
    if uv is not None:
        u = m.uv_layers.new(name='uv'); u.data.foreach_set('uv', np.stack([uv[:, 0], 1 - uv[:, 1]], 1)[order].astype('f').ravel())
    m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    m.normals_split_custom_set(turn(nor)[order].tolist())
    m.materials.append(look)
    o = bpy.data.objects.new(name, m); S.collection.objects.link(o)
    return o


ground = bpy.data.meshes.new('ground'); ground.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
g = bpy.data.materials.new('ground'); g.use_nodes = True; g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.16, .145, .125, 1); g.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .9
ground.materials.append(g); S.collection.objects.link(bpy.data.objects.new('ground', ground))
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.6; sun.color = (1, .87, .7); sun.angle = .02
o = bpy.data.objects.new('sun', sun); o.rotation_euler = (.95, .1, .75); S.collection.objects.link(o)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .52, .68, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
cam = bpy.data.cameras.new('cam'); cam.lens = 60; eye = bpy.data.objects.new('cam', cam); S.collection.objects.link(eye); S.camera = eye

for want in wanted:
    name, az, level, zoom, up = [*want.split(':'), '', '', '', ''][:5]
    az, level = float(az or 25), int(level or 0)
    q = old[name]; three = lambda a: np.array(a).reshape(-1, 3)
    p, c = three(q['position']), three(q['color'])
    size = np.array(q['max']) - np.array(q['min']); gap = max(size[0], size[2]) * .72 + .02
    l = head[name][level]; k = l['n']
    get = lambda key, kind, m: np.frombuffer(raw, kind, k * m, l[key]).reshape(-1, m).astype('f')
    low = q['min'][1]
    a = math.radians(az)
    side = np.array((math.cos(a), 0, math.sin(a)))
    both = []
    f = three(q['finish'])
    both.append(mesh('old', p - (0, low, 0) , three(q['normal']), np.array(q['index']).reshape(-1, 3), c, f, None, looks[0], 0))
    ff = get('f', 'u1', 3) / 255; ff[:, 0] *= 2
    both.append(mesh('new', values(raw, l['p'], k * 3, '<i2').reshape(3, -1).T / 16384 - (0, low, 0), get('r', 'i1', 3) / 127, values(raw, l['i'], l['t'] * 3, '<u2').reshape(-1, 3), (get('c', 'u1', 3) / 255) ** 2 * 2, ff, get('uv', '<u2', 2) / 16384, looks[1], 0))
    for o, s in zip(both, (-1, 1)):
        o.location = Vector((math.cos(a), math.sin(a), 0)) * gap * s
    mid = Vector((0, 0, size[1] * .46)); far = max(size[1] * 1.35, gap * 3.4) * 1.9
    far /= float(zoom or 1)
    mid = Vector((math.cos(a), math.sin(a), 0)) * gap * (.9 if zoom else 0) + Vector((0, 0, size[1] * float(up or .46)))
    d = Vector((math.sin(a) * math.cos(.42), -math.cos(a) * math.cos(.42), math.sin(.42)))
    eye.location = mid + d * far; eye.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    o = bpy.data.objects['sun']; o.rotation_euler = (.95, .1, .75 + a)
    S.render.filepath = str(Path(pics, want.replace(':', '-') + '.jpg')); S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 90
    bpy.ops.render.render(write_still=True)
    for o in both:
        bpy.data.objects.remove(o)
