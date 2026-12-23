"""Clay and paint check in Cycles: blender -b --python preview.py -- out.png model [view...]"""
import json, math, os, sys
import bpy
import numpy as np
root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
a = sys.argv[sys.argv.index('--') + 1:]; out, name, views = a[0], a[1], a[2:] or ['fq', 'rq']
bpy.ops.wm.read_factory_settings(use_empty=True)
f = open(f'{root}/assets/built/vehicles/raw/{name}.raw', 'rb').read(); n = int(np.frombuffer(f, '<u4', 1)[0]); H = json.loads(f[4:4 + n]); o = 4 + n
COL = dict(paint=((.08, .16, .3), .15, 0), paint2=((.6, .58, .5), .2, 0), chrome=((.8, .8, .8), .08, 1), trim=((.02, .02, .02), .5, 0), rubber=((.015, .015, .015), .8, 0), tyre=((.02, .02, .02), .85, 0), alloy=((.6, .6, .62), .3, 1), steel=((.3, .3, .3), .5, .5), cloth=((.18, .17, .15), 1, 0), plastic=((.09, .085, .08), .6, 0), leather=((.25, .2, .14), .5, 0),
           carpet=((.05, .05, .05), 1, 0), headliner=((.4, .38, .34), 1, 0), under=((.02, .02, .02), .9, 0), reflector=((.9, .9, .9), .1, 1), lensRed=((.5, .01, .01), .1, 0), lensAmber=((.7, .2, .01), .1, 0), wood=((.3, .2, .11), .8, 0), woodDark=((.16, .1, .06), .8, 0), iron=((.1, .1, .1), .5, .8), rope=((.4, .32, .2), 1, 0), canvas=((.55, .5, .4), 1, 0), alu=((.7, .7, .7), .35, 1), frit=((.01, .01, .01), .1, 0), decal=((.8, .8, .8), .4, 0), hide=((.3, .2, .12), 1, 0), gold=((.8, .3, .1), .4, 0))
if os.environ.get('MATTE'): COL = {k: (v[0], 1, 0) for k, v in COL.items()}
mats = []
for m in H['mats']:
    M = bpy.data.materials.new(m); M.use_nodes = True; b = M.node_tree.nodes['Principled BSDF']; c, r, me = COL.get(m, ((.8, .8, .8), .3, 0))
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = me
    if m in ('glass', 'lensClear', 'water'): b.inputs['Alpha'].default_value = .16; b.inputs['Roughness'].default_value = .02
    if m == 'lensRed': b.inputs['Alpha'].default_value = .8
    mats.append(M)
V, N, T, MI = [], [], [], []; k = 0
for c in H['chunks']:
    v = np.frombuffer(f, '<f4', c['v'] * 10, o).reshape(-1, 10); o += c['v'] * 40; t = np.frombuffer(f, '<u4', c['t'] * 3, o).reshape(-1, 3); o += c['t'] * 12
    V.append(v[:, :3]); N.append(v[:, 3:6]); T.append(t + k); MI.append(np.full(len(t), c['mat'])); k += c['v']
V, N, T, MI = map(np.vstack, (V, N, T, [m[:, None] for m in MI])); B = lambda q: np.c_[q[:, 0], -q[:, 2], q[:, 1]]
me = bpy.data.meshes.new(name); me.from_pydata(B(V).tolist(), [], T.tolist())
for m in mats: me.materials.append(m)
me.polygons.foreach_set('material_index', MI.ravel().astype(int)); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); me.normals_split_custom_set_from_vertices(B(N).tolist())
ob = bpy.data.objects.new(name, me); S = bpy.context.scene; S.collection.objects.link(ob)
bpy.ops.mesh.primitive_plane_add(size=4000); g = bpy.data.materials.new('g'); g.use_nodes = True; g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.12, .12, .12, 1); bpy.context.object.data.materials.append(g)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; nt = w.node_tree; sky = nt.nodes.new('ShaderNodeTexSky'); sky.sun_elevation = .7; sky.sun_rotation = 2.4; sky.sun_disc = True; nt.links.new(sky.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = .12
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 10; S.render.threads_mode = 'FIXED'; S.render.threads = 4; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 800, 450; S.view_settings.view_transform = 'AgX'
lo, hi = V.min(0), V.max(0); L = max(hi - lo); c = (lo + hi) / 2; cy = c[1]; d = L * 1.25
P = dict(fq=(-.72 * d, cy + .28 * d, -.8 * d), rq=(.7 * d, cy + .3 * d, .8 * d), side=(d * 1.35, cy + .05 * d, 0), front=(0, cy + .1 * d, -d * 1.05), rear=(0, cy + .1 * d, d * 1.05), top=(.01, d * 1.5, 0), low=(-.6 * d, .35, -.62 * d), chase=(.12 * d, 2.3, hi[2] + 3), near=(-1.7, 1.55, lo[2] + .2), nearr=(1.5, 1.9, hi[2] + .9), dash=(.1, V[:, 1].max() - .28, .45), seat=(.55, 1.35 if H['meta'].get('seatY') is None else H['meta']['seatY'], .75))
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.lens = 42
from mathutils import Vector
files = []
for v in views:
    p = Vector((P[v][0], -P[v][2], P[v][1])); tgt = Vector((c[0], -c[2], cy))
    if v == 'chase': tgt = Vector((0, 0, 1.0)); 
    if v == 'nearr': tgt = Vector((.2, -hi[2] + 1.0, .95));
    if v == 'dash': tgt = Vector((-.25, 1.0, .75));
    if v == 'near': tgt = Vector((-.2, -lo[2] - .9, .7)); 
    if v == 'seat': tgt = Vector((-.3, 1.2, .8))
    cam.data.lens = 24 if v in ('seat', 'chase', 'near', 'dash') else 42
    cam.location = p; cam.rotation_euler = (tgt - p).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = f'/tmp/vref/_{name}_{v}.png'; bpy.ops.render.render(write_still=True); files.append(S.render.filepath)
import subprocess
k = len(files); cols = 2 if k > 1 else 1
lay = '|'.join(f'{(i % cols) * 800}_{(i // cols) * 450}' for i in range(k))
subprocess.run(['/opt/homebrew/bin/ffmpeg', '-v', 'error', '-y'] + sum([['-i', q] for q in files], []) + (['-filter_complex', f'xstack=inputs={k}:layout={lay}:fill=black'] if k > 1 else []) + ['-frames:v', '1', out])
