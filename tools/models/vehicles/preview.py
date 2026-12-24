"""A look at one vehicle in Cycles, on the processor, with the paint, wear, glass and lamps of the game (preview.osl is material.ts).

blender -b --python preview.py -- out.png model [view...] [name=value...]
  folder=DIR  where single pictures and temporary files go (default: beside out.png)      size=960x600  samples=24
  raw=FILE    another raw mesh than data/raw/vehicles/mesh/<model>.raw, for example one written by unpack.mjs from the finished files
  riders=1    the people of riders.mjs                 hooks=0  the glass as it is without hooks/     parked=1  fog and runs of dirt
  sun=el,az   degrees, az 0 is behind the camera of 'rq'   light=day|low|over|night     wet=0..1   exposure=stops
  mud dust blood burnt fade rust paint=7d1f1b second=... head tail brake turn reverse=0..1   plate=0..15
  open=hood:1.1,doorFL:.6   gone=bumperF,glassBL   crack=glassWS:.6:x:y:z   dents=x:y:z:r,...   steer=-1..1   lod=0|1 shows only the chunks of that detail
views: fq rq side left front rear top low chase near nearr bed cab dash seat gate, or eye:x:y:z:tx:ty:tz[:lens]
"""
import json, math, os, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.abspath(f'{here}/../../..'); sys.path.insert(0, here)
a = sys.argv[sys.argv.index('--') + 1:]; out, name = os.path.abspath(a[0]), a[1]; opt = dict(x.split('=', 1) for x in a[2:] if '=' in x); views = [x for x in a[2:] if '=' not in x] or ['fq', 'rq']
num = lambda k, d: float(opt.get(k, d))
folder = os.path.abspath(opt.get('folder', os.path.dirname(out))); os.makedirs(folder, exist_ok=True); light = opt.get('light', 'day')
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene


def read(path):
    f = open(path, 'rb').read(); n = int(np.frombuffer(f, '<u4', 1)[0]); H = json.loads(f[4:4 + n]); o = 4 + n; out = []
    for c in H['chunks']:
        v = np.frombuffer(f, '<f4', c['v'] * 10, o).reshape(-1, 10).copy(); o += c['v'] * 40; t = np.frombuffer(f, '<u4', c['t'] * 3, o).reshape(-1, 3); o += c['t'] * 12
        out.append((c, v, t))
    return H, out


H, chunks = read(opt.get('raw', f'{root}/data/raw/vehicles/mesh/{name}.raw')); parts = H['parts']; names = [p['name'] for p in parts]
lin = lambda h: [(((h >> s & 255) / 255 + .055) / 1.055) ** 2.4 if (h >> s & 255) > 10 else (h >> s & 255) / 255 / 12.92 for s in (16, 8, 0)]
import re, subprocess
LOOKS = {m[0]: (int(m[1], 16), float(m[2]), float(m[3])) for m in re.findall(r"(\w+): \[0x([0-9a-f]{6}), ([\d.]+), ([\d.]+)\]", open(f'{root}/src/client/vehicles/material.ts').read())}
if os.path.exists(f'{here}/hooks/looks.json'): LOOKS.update({k: (int(v[0], 16), v[1], v[2]) for k, v in json.load(open(f'{here}/hooks/looks.json')).items()})

# ---- parts that stand open, turned or are gone, and dents: what car.ts and the vertex shader do
gone = set(filter(None, opt.get('gone', '').split(','))); swing = {k: float(v) for k, v in (x.split(':') for x in opt.get('open', '').split(',') if x)}
if 'steer' in opt: swing['steering'] = -num('steer', 0) * 3.6 * 1.25
def local(i):
    p = parts[i]; ang, ax = swing.get(p['name'], 0), p['axis']
    if p['name'] in ('wheelFL', 'wheelFR') and 'steer' in opt: ang, ax = -num('steer', 0) * .6, [0, 1, 0]
    q = Vector(p['pivot']); M = Matrix.Translation(q) @ Matrix.Rotation(ang, 4, Vector(ax)) @ Matrix.Translation(-q)
    return (local(names.index(p['parent'])) @ M) if p.get('parent') else M
dents = np.array([[float(k) for k in d.split(':')] for d in opt.get('dents', '').split(',') if d]).reshape(-1, 4)
def crumple(P, N):
    rest = P; push = np.zeros_like(P); bend = np.zeros_like(P)
    for d in dents:
        q = rest - d[:3]; far = np.maximum(np.linalg.norm(q, axis=1), 1e-3); t = np.minimum(far / d[3], 1); inw = np.array([0, .62, np.clip(d[2], -1.1, 1.1)]) - d[:3]; inw /= np.linalg.norm(inw); soft = 1 - t * t
        cr = np.sin(q[:, 0] * 17 + q[:, 1] * 23 + q[:, 2] * 13) * np.sin(q[:, 2] * 31 - q[:, 1] * 11) * .3 + .85; dep = d[3] * .3
        push += inw * (dep * soft * soft * cr)[:, None]; bend += q / far[:, None] * (t * soft * 4 / d[3] * dep * (N @ inw))[:, None] + np.stack([np.sin(q[:, 1] * 29), np.sin(q[:, 2] * 23), np.sin(q[:, 0] * 27)], -1) * (soft * .22)[:, None]
    N = N + bend; return P + push, N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6)
cracks = {x.split(':')[0]: [float(k) for k in x.split(':')[1:]] for x in opt.get('crack', '').split(',') if x}

B = lambda q: np.c_[q[:, 0], -q[:, 2], q[:, 1]]
text = bpy.data.texts.new('preview.osl'); text.write(open(f'{here}/preview.osl').read()); S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.shading_system = True
D = f'{root}/assets/built/vehicles'
finish = json.loads(subprocess.check_output(['node', '--experimental-strip-types', '--no-warnings', '--input-type=module', '-e', f"""
const text = (await import('node:fs')).readFileSync('{root}/src/client/vehicles/paint.ts', 'utf8'); const m = text.match(/HERO_PAINT[^=]*= (\\{{[\\s\\S]*?\\n\\}});/); console.log(JSON.stringify(eval('(' + m[1] + ')')));"""]))
if os.path.exists(f'{here}/hooks/paint.json'): finish.update(json.load(open(f'{here}/hooks/paint.json')))
own = finish.get(name, [[0x5a6470, 0x5a6470, .3, .4, .15]])[int(num('finish', 0))]
paint, second = [int(opt[k], 16) if k in opt else own[i] for i, k in enumerate(('paint', 'second'))]
row = dict(metallic=own[2], fade=num('fade', own[3]), rusty=num('rust', own[4]), mud=num('mud', .25), dusty=num('dust', .35), gore=num('blood', 0), burnt=num('burnt', 0), head=num('head', 0), tail=num('tail', num('head', 0) * .45), brake=num('brake', 0), turn=num('turn', 0), reverse=num('reverse', 0),
           number=num('plate', 4), cabin=num('cabin', 0), tinted=num('tint', .25 if num('hooks', 1) < 1 else .08 if name == 'pickup' else .25), wetness=num('wet', 0), hooks=num('hooks', 1), parked=num('parked', 0))


def material(mat, part):
    c, r, me = LOOKS.get(mat, LOOKS['plastic']); M = bpy.data.materials.new(f'{mat} {part}'); M.use_nodes = True; t = M.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial')
    if mat.startswith('rider'):
        b = t.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = {'riderCloth': (.14, .16, .2, 1), 'riderSkin': (.42, .24, .16, 1), 'riderHair': (.02, .015, .012, 1), 'riderGlass': (.05, .05, .05, 1)}[mat]; b.inputs['Roughness'].default_value = .75; t.links.new(b.outputs[0], o.inputs[0]); return M
    n = t.nodes.new('ShaderNodeScript'); n.script = text; pane = mat in ('glass', 'lensClear', 'lensRed', 'lensAmber', 'water') and not opt.get('shut'); I = n.inputs
    I['detail'].default_value, I['decals'].default_value, I['wood'].default_value, I['crackmap'].default_value = [f'{D}/{x}' for x in ('detail.jpg', 'decals.png', 'wood.jpg', 'crack.jpg')]
    I['mat'].default_value = H['mats'].index(mat) if mat in H['mats'] else 9; I['base'].default_value = (*lin(c), 1); I['baserough'].default_value = r; I['basemetal'].default_value = me; I['pane'].default_value = float(pane)
    I['paint'].default_value = (*lin(paint), 1); I['second'].default_value = (*lin(second), 1)
    for k, v in row.items(): I[k].default_value = v
    if part in cracks: I['statex'].default_value = cracks[part][0]; I['state'].default_value = cracks[part][1:4]
    for k in ('rest', 'nrm', 'info', 'at'): q = t.nodes.new('ShaderNodeAttribute'); q.attribute_name = k; t.links.new(q.outputs['Vector'], I[k])
    O = n.outputs
    if pane:
        tr = t.nodes.new('ShaderNodeBsdfTransparent'); di = t.nodes.new('ShaderNodeBsdfDiffuse'); mx = t.nodes.new('ShaderNodeMixShader'); gl = t.nodes.new('ShaderNodeBsdfGlossy'); fr = t.nodes.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.5; m2 = t.nodes.new('ShaderNodeMixShader'); em = t.nodes.new('ShaderNodeEmission'); ad = t.nodes.new('ShaderNodeAddShader')
        L = t.links.new; L(O['C'], di.inputs[0]); L(O['Alpha'], mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(di.outputs[0], mx.inputs[2]); L(O['Rough'], gl.inputs['Roughness']); L(fr.outputs[0], m2.inputs[0]); L(mx.outputs[0], m2.inputs[1]); L(gl.outputs[0], m2.inputs[2]); L(O['Glow'], em.inputs[0]); L(m2.outputs[0], ad.inputs[0]); L(em.outputs[0], ad.inputs[1])
        ge = t.nodes.new('ShaderNodeNewGeometry'); bk = t.nodes.new('ShaderNodeMixShader'); L(ge.outputs['Backfacing'], bk.inputs[0]); L(ad.outputs[0], bk.inputs[1]); L(tr.outputs[0], bk.inputs[2]); L(bk.outputs[0], o.inputs[0])  # the game draws only the side one looks at
    else:
        b = t.nodes.new('ShaderNodeBsdfPrincipled'); L = t.links.new; L(O['C'], b.inputs['Base Color']); L(O['Rough'], b.inputs['Roughness']); L(O['Metal'], b.inputs['Metallic']); L(O['Alpha'], b.inputs['Alpha']); L(O['Glow'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1
        bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = 1; bu.inputs['Strength'].default_value = 1; L(O['Height'], bu.inputs['Height']); L(bu.outputs[0], b.inputs['Normal']); L(b.outputs[0], o.inputs[0])
    return M


groups = {}
most = int(num('lod', 0)); most = 2 if most == 0 else 1 if most == 1 else 0
for c, v, t in chunks:
    if c['detail'] > most or parts[c['part']]['name'] in gone or parts[c['part']].get('parent') in gone: continue
    groups.setdefault((H['mats'][c['mat']], parts[c['part']]['name']), []).append((v, t, c['part']))
def solid(key, V, T, M, extra=True):
    P, N = V[:, :3].astype(float), V[:, 3:6].astype(float)
    me = bpy.data.meshes.new(str(key)); at = {}
    if len(dents) and key[0] not in ('tyre', 'alloy'): P, N = crumple(P, N)
    if M is not None: R = np.array(M); P = P @ R[:3, :3].T + R[:3, 3]; N = N @ R[:3, :3].T
    me.from_pydata(B(P).tolist(), [], T.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); me.normals_split_custom_set_from_vertices(B(N).tolist())
    for k, q in dict(rest=V[:, :3], nrm=V[:, 3:6], info=np.c_[V[:, 8:10], V[:, 8] * 0], at=np.c_[V[:, 6:8], V[:, 6] * 0]).items(): x = me.attributes.new(k, 'FLOAT_VECTOR', 'POINT'); x.data.foreach_set('vector', q.astype('f4').ravel())
    me.materials.append(material(*key)); ob = bpy.data.objects.new(str(key), me); S.collection.objects.link(ob)
for key, g in groups.items():
    k = 0; V, T = [], []
    for v, t, _ in g: V.append(v); T.append(t + k); k += len(v)
    solid(key, np.vstack(V), np.vstack(T), local(g[0][2]))
if num('riders', 0):
    h, people = read(opt.get('people', f'{root}/data/raw/vehicles/riders/{name}.raw'))
    for i, (c, v, t) in enumerate(people): solid((h['mats'][c['mat']], f'rider{i}'), v, t, None)
A = [v[t.ravel()][:, :3] for (c, v, t) in chunks if parts[c['part']]['name'] not in gone]; A = np.vstack(A); lo, hi = A.min(0), A.max(0)

# ---- ground and light
bpy.ops.mesh.primitive_plane_add(size=600); g = bpy.data.materials.new('ground'); g.use_nodes = True; nt = g.node_tree; b = nt.nodes['Principled BSDF']; ns = nt.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 90; ns.inputs['Detail'].default_value = 6; tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], ns.inputs['Vector']); cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.045, .044, .042, 1); cr.color_ramp.elements[1].color = (.12, .115, .105, 1); nt.links.new(ns.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .9 - .6 * row['wetness']; bpy.context.object.data.materials.append(g)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; el, az = [float(x) for x in opt.get('sun', dict(low='9,40', day='38,50').get(light, '30,50')).split(',')]
if light in ('day', 'low'):
    sky = nt.nodes.new('ShaderNodeTexSky'); sky.sun_elevation = math.radians(el); sky.sun_rotation = math.radians(180 - az); sky.sun_disc = False; nt.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .11 if light == 'day' else .16
    su = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); su.data.energy = 3.2 if light == 'day' else 3.4; su.data.color = (1, .95, .88) if light == 'day' else (1, .68, .42); su.data.angle = .01; S.collection.objects.link(su)
    e, z = math.radians(el), math.radians(az); d = Vector((math.sin(z) * math.cos(e), -math.cos(z) * math.cos(e), math.sin(e))); su.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
else: bg.inputs[0].default_value = (.55, .62, .7, 1) if light == 'over' else (.05, .07, .12, 1); bg.inputs[1].default_value = 1.0 if light == 'over' else .5
W, HH = [int(x) for x in opt.get('size', '960x600').split('x')]
S.cycles.samples = int(num('samples', 24)); S.render.threads_mode = 'AUTO'; S.cycles.use_denoising = True; S.cycles.max_bounces = 6; S.cycles.transparent_max_bounces = 24; S.render.resolution_x, S.render.resolution_y = W, HH; S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = num('exposure', 0); S.cycles.seed = 1
L = max(hi - lo); c = (lo + hi) / 2; cy = c[1]; d = L * 1.25; back, nose = hi[2], lo[2]
P = dict(fq=((-.72 * d, cy + .28 * d, -.8 * d), c, 42), rq=((.7 * d, cy + .3 * d, .8 * d), c, 42), side=((d * 1.35, cy + .05 * d, 0), c, 42), left=((-d * 1.35, cy + .05 * d, 0), c, 42), front=((0, cy + .1 * d, -d * 1.05), c, 42), rear=((0, cy + .1 * d, d * 1.05), c, 42), top=((.01, d * 1.5, 0), c, 42), low=((-.6 * d, .35, -.62 * d), c, 42),
         # the driver's camera of core/camera.ts, a person at 3 m, and somebody who looks in
         chase=((0, 2.65, 5.6), (0, 1.75, -1), 34), chase2=((2.6, 2.3, 5.0), (-.2, 1.3, 0), 34), near=((-1.9, 1.62, nose - 2.2), (0, .9, nose + .8), 34), nearr=((1.9, 1.7, back + 2.3), (0, .95, back - .6), 34), mid=((-3.9, 1.6, -.4), (0, 1.0, -.2), 32), midr=((3.9, 1.65, 1.6), (0, .95, 1.0), 32),
         bed=((.95, 2.35, back + 1.0), (-.1, .75, back - 1.5), 26), gate=((.5, 1.45, back + 1.7), (0, .85, back - .1), 38), cab=((-1.75, 1.62, -.75), (.1, 1.22, .1), 30), dash=((.12, hi[1] - .27, .5), (-.12, 1.12, -.8), 22), seat=((.6, 1.45, -.75), (-.35, 1.2, .4), 22))
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.clip_start = .02; files = []
for i, v in enumerate(views):
    if v.startswith('eye:'): q = [float(x) for x in v.split(':')[1:]]; p, tgt, lens = q[:3], q[3:6], q[6] if len(q) > 6 else 38
    else: p, tgt, lens = P[v]
    p, tgt = Vector((p[0], -p[2], p[1])), Vector((tgt[0], -tgt[2], tgt[1])); cam.data.lens = lens; cam.location = p; cam.rotation_euler = (tgt - p).to_track_quat('-Z', 'Y').to_euler()
    S.render.filepath = f'{folder}/_{name}_{i}.png'; bpy.ops.render.render(write_still=True); files.append(S.render.filepath)
# one sheet, two across
cols = 2 if len(files) > 1 else 1; rows = -(-len(files) // cols); sheet = np.zeros((rows * HH, cols * W, 4), 'f4'); sheet[..., 3] = 1
for i, f in enumerate(files):
    im = bpy.data.images.load(f); q = np.empty(W * HH * 4, 'f4'); im.pixels.foreach_get(q); y, x = rows - 1 - i // cols, i % cols; sheet[y * HH:(y + 1) * HH, x * W:(x + 1) * W] = q.reshape(HH, W, 4); os.remove(f)
im = bpy.data.images.new('sheet', cols * W, rows * HH); im.pixels.foreach_set(sheet.ravel()); im.filepath_raw = out; im.file_format = 'PNG'; im.save(); print('sheet', out, f'{sum(len(t) for c, v, t in chunks if c["detail"] <= most)} triangles in the raw mesh')
