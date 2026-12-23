"""Blender driver.  Blender -b --factory-startup -P bake.py -- <weapon|all> [--res 2048] [--look side|port|front...] [--only-shape]

Builds a weapon twice, unwraps the light one, casts the dense one on to it and leaves raw maps plus a bare glb in --work.
finish.py turns the maps into materials, pack.mjs makes the shipped files.
"""
import importlib
import json
import math
import sys
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True
import kit  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:]
opt = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d
WORK = Path(opt('--work', '/tmp/kom-weapons'))
RES = int(opt('--res', '2048'))
FILES = ['pistol', 'pump', 'hunting', 'knife', 'carbine', 'revolver', 'lever', 'double', 'battle', 'autoshot', 'fifty', 'beltfed', 'launcher', 'crossbow', 'poleaxe', 'thrown', 'rounds']


def catalogue():
    out = {}
    for f in FILES:
        if (HERE / (f + '.py')).exists():
            out.update(importlib.import_module(f).META)
    return out


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def join(obs, name):
    """One mesh per moving part."""
    obs = list(kit.flat(obs))
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = name
    return o


def shade(o):
    me = o.data
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=math.radians(62))
    m = o.modifiers.new('w', 'WEIGHTED_NORMAL')
    m.keep_sharp, m.weight, m.mode = True, 90, 'FACE_AREA_WITH_ANGLE'
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier='w')


DIRS = [Vector(d) for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
for d in list(DIRS):  # narrow cones down the bore, the wells and the port
    u = d.orthogonal()
    v = d.cross(u)
    DIRS += [(d + (u * math.cos(k * 1.571) + v * math.sin(k * 1.571)) * t).normalized() for t in (.05, .16, .35) for k in range(4)]
for i in range(60):
    z = 1 - 2 * (i + .5) / 60
    r = math.sqrt(1 - z * z)
    DIRS.append(Vector((r * math.cos(i * 2.39996), r * math.sin(i * 2.39996), z)))


def prune(o):
    """Drop faces no light can reach, judged within the moving part alone. Leaves how open the rest are in `open`."""
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    tree = BVHTree.FromBMesh(bm, epsilon=0)
    lay = bm.faces.layers.float.new('open')
    dead = []
    for f in bm.faces:
        n = f.normal
        if n.length < .5 or f.calc_area() < 1e-13:
            continue
        c = f.calc_center_median()
        free = seen = 0
        # Long faces are often buried at both ends and in plain sight between, so look all along them.
        k = [v.co for v in f.verts]
        m = min(14, int(max((k[i] - k[i - 1]).length for i in range(3)) / .006))
        for p in [c] + [c.lerp(v, .9) for v in k] + [k[0] * (a / m) + k[1] * (b / m) + k[2] * ((m - a - b) / m) for a in range(m) for b in range(m - a) if (a, b) != (0, 0) and m > 2]:
            for d in DIRS:
                if d.dot(n) > .02:
                    seen += 1
                    free += tree.ray_cast(p + n * 3e-5, d)[0] is None
        if not free:
            dead.append(f)
        f[lay] = free / max(seen, 1)
    bmesh.ops.delete(bm, geom=dead, context='FACES')
    bm.to_mesh(o.data)
    bm.free()
    return len(dead)


def build(meta, hi):
    kit.Q.hi = hi
    kit.Q.err, kit.Q.top = meta.get('err', .00011), meta.get('top', 44)
    before = set(bpy.data.objects)
    parts = meta['build']()
    out = {k: join(v, k + ('.hi' if hi else '')) for k, v in parts.items()}
    for o in set(bpy.data.objects) - before - set(out.values()):
        bpy.data.objects.remove(o)
    return out


def weigh(o, k):
    """Give islands that are hard to see fewer texels."""
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(o.data)
    uv, lay = bm.loops.layers.uv.active, bm.faces.layers.float['open']
    left = set(bm.faces)
    while left:
        isle, todo = [], [left.pop()]
        while todo:
            f = todo.pop()
            isle.append(f)
            for l in f.loops:
                g = l.link_loop_radial_next
                if g.face in left and (g[uv].uv - l.link_loop_next[uv].uv).length < 1e-6 and (g.link_loop_next[uv].uv - l[uv].uv).length < 1e-6:
                    left.discard(g.face)
                    todo.append(g.face)
        area = sum(f.calc_area() for f in isle) or 1
        seen = sum(f[lay] * f.calc_area() for f in isle) / area
        w = k * (1 if seen > .3 else .72 if seen > .12 else .42)
        c = sum((l[uv].uv for f in isle for l in f.loops), Vector((0, 0))) / sum(len(f.loops) for f in isle)
        for f in isle:
            for l in f.loops:
                l[uv].uv = c + (l[uv].uv - c) * w
    bm.to_mesh(o.data)
    bm.free()


def unwrap(lo, meta):
    bpy.ops.object.select_all(action='DESELECT')
    for o in lo.values():
        o.select_set(True)
        if not o.data.uv_layers:
            o.data.uv_layers.new(name='UVMap')
    bpy.context.view_layer.objects.active = next(iter(lo.values()))
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(48), island_margin=0, area_weight=.3, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode='OBJECT')
    for k, o in lo.items():
        weigh(o, meta.get('density', {}).get(k, 1))
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, rotate_method='ANY', scale=True, margin_method='FRACTION', margin=.0016, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')


def nodes(mode, meta):
    for name, i in kit.MID.items():
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        t = m.node_tree
        t.nodes.clear()
        N = t.nodes.new
        out = N('ShaderNodeOutputMaterial')
        if mode == 'normal':
            s, b = N('ShaderNodeBsdfDiffuse'), N('ShaderNodeBevel')
            b.samples = 12
            b.inputs['Radius'].default_value = meta.get('round', .00045) * (2.2 if name in ('walnut', 'polymer', 'rubber', 'ash', 'leather', 'tape', 'camo') else 1)
            t.links.new(b.outputs[0], s.inputs['Normal'])
        else:
            s = N('ShaderNodeEmission')
            if mode == 'mask':
                c = N('ShaderNodeCombineColor')
                k = meta.get('unit', 1)
                for ch, inside, dist in (('Red', True, .0013 * k), ('Green', False, .0022 * k), ('Blue', False, .035 * k)):
                    a = N('ShaderNodeAmbientOcclusion')
                    a.inside, a.samples = inside, 12
                    a.inputs['Distance'].default_value = dist
                    t.links.new(a.outputs['AO'], c.inputs[ch])
                t.links.new(c.outputs[0], s.inputs['Color'])
            elif mode == 'pos':
                g, v = N('ShaderNodeNewGeometry'), N('ShaderNodeVectorMath')
                v.operation = 'ADD'
                v.inputs[1].default_value = (4, 4, 4)
                t.links.new(g.outputs['Position'], v.inputs[0])
                t.links.new(v.outputs[0], s.inputs['Color'])
            elif mode == 'id':
                s.inputs['Color'].default_value = ((i + 1) / 64, 0, 0, 1)
            elif mode == 'tangent':
                g, v = N('ShaderNodeTangent'), N('ShaderNodeVectorMath')
                g.direction_type, g.uv_map = 'UV_MAP', 'UVMap'
                v.operation = 'ADD'
                v.inputs[1].default_value = (4, 4, 4)
                t.links.new(g.outputs[0], v.inputs[0])
                t.links.new(v.outputs[0], s.inputs['Color'])
        t.links.new(s.outputs[0], out.inputs['Surface'])


def cycles():
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'METAL'
    p.get_devices()
    for d in p.devices:
        d.use = d.type == 'METAL'
    sc.cycles.device = 'GPU'
    sc.cycles.use_denoising = False
    return sc


def bake(name, meta, lo, hi):
    sc = cycles()
    d = WORK / name
    d.mkdir(parents=True, exist_ok=True)
    for o in hi.values():
        o.hide_render = False
    cage = meta.get('cage', .0004)
    for mode, spp in (('normal', 24), ('mask', 24), ('pos', 1), ('id', 1), ('flat', 1), ('tangent', 1)):
        own = mode in ('flat', 'tangent')
        if mode != 'flat':
            nodes(mode, meta)
        img = bpy.data.images.new(mode, RES, RES, alpha=True, float_buffer=True, is_data=True)
        img.generated_color = (0, 0, 0, 0)
        for m in bpy.data.materials:
            n = m.node_tree.nodes.new('ShaderNodeTexImage')
            n.image = img
            m.node_tree.nodes.active = n
        sc.cycles.samples = spp
        for part, o in lo.items():
            for q in lo.values():
                q.hide_render = q is not o
            for q in hi.values():
                # A part that leaves the gun is shaded alone, everything else where it rests.
                q.hide_render = own or (q is not hi[part] and (mode != 'mask' or part in ('magazinePart', 'shell', *meta.get('alone', ())) or q.name[:-3] in ('magazinePart', 'shell', 'belt')))
            bpy.ops.object.select_all(action='DESELECT')
            if not own:
                hi[part].select_set(True)
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            kw = dict(use_clear=False, margin=0, use_selected_to_active=not own)
            if not own:
                kw.update(cage_extrusion=cage, max_ray_distance=cage * 4)
            if mode in ('normal', 'flat'):
                bpy.ops.object.bake(type='NORMAL', normal_space='OBJECT', **kw)
            else:
                bpy.ops.object.bake(type='EMIT', **kw)
        px = np.empty(RES * RES * 4, np.float32)
        img.pixels.foreach_get(px)
        np.save(d / (mode + '.npy'), px.reshape(RES, RES, 4)[:, :, :3].astype(np.float32))
        bpy.data.images.remove(img)


CLAY = dict(blued=(.02, .025, .035, 1, .3), parkerised=(.05, .05, .05, 1, .5), stainless=(.55, .54, .52, 1, .3), polished=(.6, .6, .6, 1, .2), black_oxide=(.02, .02, .02, 1, .4), cast=(.06, .06, .06, 1, .5), anodised=(.03, .03, .033, .6, .45), alu=(.5, .5, .5, 1, .4),
            polymer=(.02, .02, .02, 0, .5), polymer_smooth=(.02, .02, .02, 0, .35), rubber=(.015, .015, .015, 0, .7), walnut=(.13, .05, .02, 0, .35), ash=(.4, .25, .12, 0, .5), brass=(.7, .5, .2, 1, .3), copper=(.7, .35, .2, 1, .3), hull=(.4, .02, .02, 0, .4), white=(.8, .8, .8, 0, .4),
            red=(.5, .02, .02, 0, .4), olive=(.08, .09, .04, 0, .6), leather=(.12, .05, .02, 0, .6), frame=(.05, .05, .055, 1, .5), casehard=(.25, .22, .2, 1, .4), forged=(.15, .14, .13, 1, .5), edge=(.6, .6, .6, 1, .25), steel_dark=(.08, .08, .08, 1, .35), paper=(.5, .35, .2, 0, .7), cord=(.5, .4, .25, 0, .8), bone=(.6, .5, .35, 0, .5))


def look(name, meta, parts, views, out):
    """Quick studio picture of the shape."""
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    for n in kit.MID:
        m = bpy.data.materials.get(n)
        if not m:
            continue
        m.use_nodes = True
        b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
        r, g, bl, me, ro = CLAY.get(n, (.3, .3, .3, 0, .5))
        r, g, bl = (max(c, .10 if me else .04) for c in (r, g, bl))
        b.inputs['Base Color'].default_value, b.inputs['Metallic'].default_value, b.inputs['Roughness'].default_value = (r, g, bl, 1), me, ro
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    t = w.node_tree
    e = t.nodes.new('ShaderNodeTexEnvironment')
    e.image = bpy.data.images.load(str(HERE.parents[2] / 'refs/weapons/hdri/overcast.hdr'))
    bg = next(n for n in t.nodes if n.type == 'BACKGROUND')
    t.links.new(e.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 1.2
    sc.render.film_transparent = True
    pts = [v.co for o in parts.values() for v in o.data.vertices]
    lo, hi = Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900
    sc.view_settings.view_transform = 'Standard'
    for v in views:
        # name or "az,el,y,z,width"
        std = dict(left=(-90, 0), right=(90, 0), top=(90, 89), threeq=(125, 18), back=(35, 15), leftq=(-125, 15), under=(90, -50))
        c, size = (lo + hi) / 2, max(hi[1] - lo[1], (hi[2] - lo[2]) * 16 / 9) * 1.06
        if v in std:
            az, el = std[v]
        else:
            az, el, y, z, size = map(float, v.split(','))
            c = Vector((0, y, z))
        a, b = math.radians(az), math.radians(el)
        d = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))
        cam.location = c + d * size * 3
        cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        cam.data.sensor_width, cam.data.lens = 36, 36 * 3
        cam.data.clip_start = .001
        sc.render.filepath = f'{out}_{v.replace(",", "_")}.png'
        bpy.ops.render.render(write_still=True)


def main():
    cat = catalogue()
    names = list(cat) if argv[0] == 'all' else argv[0].split(',')
    for name in names:
        t0 = time.time()
        reset()
        meta = cat[name]
        d = WORK / name
        d.mkdir(parents=True, exist_ok=True)
        if '--look' in argv:
            hi = build(meta, '--lo' not in argv)
            for o in hi.values():
                shade(o)
            look(name, meta, hi, opt('--look').split('/'), str(d / 'look'))
            print('LOOK', name, {k: len(o.data.polygons) for k, o in hi.items()}, round(time.time() - t0, 1))
            continue
        lo = build(meta, False)
        gone = sum(prune(o) for o in lo.values())
        for o in lo.values():
            shade(o)
        unwrap(lo, meta)
        tris = {k: len(o.data.polygons) for k, o in lo.items()}
        print('SHAPE', name, sum(tris.values()), tris, 'buried', gone, round(time.time() - t0, 1), flush=True)
        for o in bpy.data.objects:
            o.select_set(o in lo.values())
        bpy.ops.export_scene.gltf(filepath=str(d / 'shape.glb'), use_selection=True, export_materials='NONE', export_yup=True, export_apply=True, export_animations=False)
        (d / 'meta.json').write_text(json.dumps({k: v for k, v in meta.items() if k != 'build'}))
        if '--only-shape' in argv:
            continue
        hi = build(meta, True)
        for o in hi.values():
            shade(o)
        bake(name, meta, lo, hi)
        print('BAKED', name, sum(len(o.data.polygons) for o in hi.values()), round(time.time() - t0, 1), flush=True)


main()
