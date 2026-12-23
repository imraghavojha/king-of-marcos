"""Siege engines as GLB files with named moving nodes and one animation each.

SCANS=<ambientCG folder> SIEGE_OUT=<output folder> blender -b --factory-startup --python run.py -- siege [names...]
Metres, y up, front towards -z, on the ground at y 0. Occlusion is baked into the vertex colours.
"""
from pathlib import Path

from kitlib import *

PARTS = {}
SCANS, SIEGE_OUT = Path(os.environ.get("SCANS", ".")), Path(os.environ.get("SIEGE_OUT", "."))
WOOD, IRON, ROPE, HIDE = dict(mat="wood", slot="wood"), dict(mat="iron", slot="metal"), dict(mat="rope", slot="rope"), dict(mat="leather", slot="leather")
g = np.random.default_rng(17)
FPS = 30


def part(fn):
    def run(_):
        made = fn()
        export(fn.__name__, *(made if isinstance(made, tuple) else (made,)))
    PARTS[fn.__name__] = run
    return fn


def beam(a, b, w=0.16, h=None, up=(0, 1, 0), wobble=0.006, **k):
    """A hewn timber from a to b."""
    a, b = np.asarray(a, float), np.asarray(b, float); h = h or w; n = max(3, int(np.linalg.norm(b - a) / 0.5) + 2); d = unit(b - a); u = np.asarray(up, float); u = u if abs(u @ d) < 0.95 else np.array([0, 0, 1.0]); x = unit(np.cross(u, d)); y = np.cross(d, x); c = min(w, h) * 0.12; rows = []
    prof = [(-w / 2 + c, -h / 2), (w / 2 - c, -h / 2), (w / 2, -h / 2 + c), (w / 2, h / 2 - c), (w / 2 - c, h / 2), (-w / 2 + c, h / 2), (-w / 2, h / 2 - c), (-w / 2, -h / 2 + c)]
    for t in np.linspace(0, 1, n):
        j = g.normal(0, wobble, 2); rows.append([lerp(a, b, t) + x * (px + j[0]) + y * (py + j[1]) for px, py in prof])
    ch = outward(grid(np.array(rows), close=True, sharp=32, **{**WOOD, **k})); L = np.linalg.norm(b - a); ch.uv = np.stack([ch.uv[:, 1], ch.uv[:, 0] + g.uniform(0, 3)], 1)
    for q, s in ((rows[0], -1), (rows[-1], 1)):
        i = len(ch.v); ch.v = np.concatenate([ch.v, q]); ch.uv = np.concatenate([ch.uv, [(px, py) for px, py in prof]]); ch.wear = np.concatenate([ch.wear, np.ones(8)]); f = list(range(i, i + 8)); nn = np.cross(np.array(q[1]) - q[0], np.array(q[2]) - q[0]); ch.f.append(f if nn @ (d * s) > 0 else f[::-1])
    return ch


def planks(origin, along, up, width, height, board=0.22, t=0.045, gap=0.008, **k):
    out = []; along, up = unit(np.asarray(along, float)), unit(np.asarray(up, float)); n = int(width / board); face = np.cross(along, up)
    for i in range(n):
        o = np.asarray(origin, float) + along * ((i + 0.5) * width / n); out.append(beam(o + up * g.uniform(-0.02, 0.0), o + up * (height + g.uniform(-0.07, 0.03)), width / n - gap, t, up=face, wobble=0.003, **k))
    return out


def lash(c, axis, r, turns=4, thick_=0.018):
    R = frame(axis); return [tube([np.asarray(c, float) + R @ np.array([np.cos(a) * r, (i - turns / 2) * thick_ * 1.9 + 0.004 * np.sin(a * 2), np.sin(a) * r]) for a in np.linspace(0, 2 * np.pi, 14, endpoint=False)], thick_, 6, closed=True, **ROPE) for i in range(turns)]


def wheel(r, w=0.12, spokes=0):
    """About the x axis, centred on the origin."""
    R = rot((0, 0, 1), 90); ch = []
    if spokes:
        ch.append(revolve([(r * 0.84, -w / 2), (r, -w / 2), (r, w / 2), (r * 0.84, w / 2), (r * 0.84, -w / 2)], 28, sharp=30, **WOOD)); ch.append(revolve([(0.02, -w * 0.9), (r * 0.17, -w * 0.8), (r * 0.2, 0), (r * 0.17, w * 0.8), (0.02, w * 0.9)], 14, **WOOD))
        ch += [beam((np.cos(a) * r * 0.12, 0, np.sin(a) * r * 0.12), (np.cos(a) * r * 0.88, 0, np.sin(a) * r * 0.88), 0.06, 0.05) for a in np.linspace(0, 2 * np.pi, spokes, endpoint=False)]
    else:
        ch.append(revolve([(0.01, -w / 2), (r, -w / 2), (r * 1.0, w / 2), (0.01, w / 2)], 24, sharp=30, **WOOD)); ch += [beam((-r * 0.62, s * w * 0.55, z), (r * 0.62, s * w * 0.55, z), 0.1, 0.03, up=(0, 1, 0)) for s in (-1, 1) for z in (-r * 0.4, r * 0.4)]
    ch.append(revolve([(r * 1.0, -w * 0.52), (r * 1.025, -w * 0.5), (r * 1.025, w * 0.5), (r * 1.0, w * 0.52)], 28, **IRON)); ch.append(revolve([(0.01, -w * 1.1), (0.06, -w), (0.06, w), (0.01, w * 1.1)], 10, **IRON))
    return [outward(c, (0, 0, 0)).move(rot=R) if i == 0 and not spokes else c.move(rot=R) for i, c in enumerate(ch)]


def hides(rows, **k):
    """Overlapping raw hides nailed over a frame. rows is a grid of corner points."""
    out = []; P = np.asarray(rows, float)
    for i in range(len(P) - 1):
        for j in range(P.shape[1] - 1):
            a, b, c, d = P[i, j], P[i, j + 1], P[i + 1, j + 1], P[i + 1, j]; n = unit(np.cross(b - a, d - a)); q = []
            for u in np.linspace(-0.06, 1.1, 9):
                q.append([lerp(lerp(a, b, v), lerp(d, c, v), u) + n * (0.075 + 0.03 * np.sin(np.pi * np.clip(u, 0, 1)) * np.sin(np.pi * v) + 0.012 * np.sin(v * 9 + i * 3 + j) * u + 0.012 * u) for v in np.linspace(-0.05, 1.05, 9)])
            out.append(thick(grid(np.array(q), sharp=80, **{**HIDE, **k}), 0.008))
    return out


# ---------------------------------------------------------------- export

_mats = {}
_tint = dict(wood=(0.62, 0.5, 0.38), iron=(0.35, 0.34, 0.33), rope=(0.75, 0.62, 0.42), leather=(0.42, 0.3, 0.2), hide=(0.55, 0.42, 0.3), sign=(0.6, 0.6, 0.62), bone=(0.6, 0.55, 0.45))


def material(name):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new("siege_" + name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; scan = dict(wood="Wood051", rope="Rope001", leather="Leather037", iron="Metal032").get(name); m.use_backface_culling = False
    b.inputs["Metallic"].default_value = 1.0 if name in ("iron", "sign") else 0.0; b.inputs["Roughness"].default_value = dict(iron=0.62, sign=0.4).get(name, 0.85)
    col = nt.nodes.new("ShaderNodeVertexColor"); col.layer_name = "Color"
    if scan:
        def img(kind, data):
            i = bpy.data.images.load(next(str(x) for x in (SCANS / scan).glob(f"*_{kind}.jpg")), check_existing=True); i.scale(512, 512); i.pack(); t = nt.nodes.new("ShaderNodeTexImage"); t.image = i; i.colorspace_settings.name = "Non-Color" if data else "sRGB"; return t
        c = img("Color", False); mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1; nt.links.new(c.outputs["Color"], mix.inputs[6]); nt.links.new(col.outputs["Color"], mix.inputs[7]); nt.links.new(mix.outputs[2], b.inputs["Base Color"])
        n = img("NormalGL", True); nm = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(n.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs[0], b.inputs["Normal"])
    else:
        nt.links.new(col.outputs["Color"], b.inputs["Base Color"])
    _mats[name] = m; return m


SCALE = dict(wood=0.8, iron=1.2, rope=7.0, leather=1.1, sign=1, bone=1)
ALBEDO = dict(wood=(2.6, 2.3, 2.0), iron=(0.5, 0.42, 0.36), rope=(1.0, 0.95, 0.85), leather=(0.62, 0.98, 1.05), sign=(0.55, 0.56, 0.58), bone=(0.6, 0.55, 0.45))


def export(name, nodes, seconds=0.0, poses=None, clip="fire"):
    """nodes maps a name to (parent or None, pivot, chunks). poses(t) returns {node: (move, rotation matrix)} in the game's axes."""
    A = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float); occ_v, occ_f, base = [], [], 0
    for _, (_, _, ch) in nodes.items():
        for c in ch:
            occ_v.append(c.v); occ_f += [[i + base for i in q] for q in c.f]; base += len(c.v)
    bvh = make_bvh(np.concatenate(occ_v), occ_f); dirs = [unit(np.array([np.cos(i * 2.4) * np.sqrt((i + 0.5) / 20), np.sin(i * 2.4) * np.sqrt((i + 0.5) / 20), np.sqrt(1 - (i + 0.5) / 20)])) for i in range(20)]; obs = {}; tris = 0
    for node, (parent, pivot, ch) in nodes.items():
        pivot = np.asarray(pivot, float); me = bpy.data.meshes.new(node); V, F, U, M, C, k = [], [], [], [], [], 0; used = []
        for c in ch:
            n = weld_normals(c); ao = []
            for q, nn in zip(c.v, n):
                x = unit(np.cross(nn, [0.3, 1, 0.2])); y = np.cross(nn, x); o = 0
                for d in dirs:
                    h = bvh.ray_cast(Vector(q + nn * 0.012), Vector(x * d[0] + y * d[1] + nn * d[2]), 1.4); o += 1 if h[0] is None else min(1, h[3] / 1.4) ** 0.6
                ao.append(o / 20)
            if c.mat not in used:
                used.append(c.mat)
            V.append((c.v - pivot) @ A.T); F += [[i + k for i in q] for q in c.f]; M += [used.index(c.mat)] * len(c.f); U.append(c.uv * SCALE[c.mat]); shade = g.uniform(0.82, 1.12); a = np.clip(np.array(ao) ** 1.2, 0.12, 1)[:, None] * np.array(ALBEDO[c.mat])[None] * shade * (1 - 0.35 * smooth(0.5, 0, c.v[:, 1]))[:, None]; C.append(np.clip(a, 0, 1)); k += len(c.v)
        V, U, C = np.concatenate(V), np.concatenate(U), np.concatenate(C); me.from_pydata(V.tolist(), [], F); [me.materials.append(material(x)) for x in used]; me.polygons.foreach_set("material_index", M); me.polygons.foreach_set("use_smooth", [True] * len(F)); li = np.zeros(len(me.loops), int); me.loops.foreach_get("vertex_index", li); uv = me.uv_layers.new(name="UVMap"); uv.data.foreach_set("uv", U[li].astype(np.float32).ravel()); co = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT"); co.data.foreach_set("color", np.column_stack([C, np.ones(len(C))]).astype(np.float32).ravel())
        me.set_sharp_from_angle(angle=np.radians(38)); ob = bpy.data.objects.new(node, me); bpy.context.scene.collection.objects.link(ob); obs[node] = ob; pp = np.zeros(3) if parent is None else np.asarray(nodes[parent][1], float); ob.location = A @ (pivot - pp); ob.rotation_mode = "QUATERNION"; tris += sum(len(q) - 2 for q in F)
        if parent:
            ob.parent = obs[parent]
    if poses:
        from mathutils import Matrix
        rest = {n: o.location.copy() for n, o in obs.items()}; n = int(seconds * FPS)
        for i in range(n + 1):
            for node, (move, R) in poses(i / n).items():
                o = obs[node]; o.location = rest[node] + Vector(A @ np.asarray(move, float)); o.rotation_quaternion = Matrix((A @ R @ A.T).tolist()).to_quaternion(); o.keyframe_insert("location", frame=i); o.keyframe_insert("rotation_quaternion", frame=i)
        for o in obs.values():
            if o.animation_data and o.animation_data.action:
                o.animation_data.action.name = clip
        bpy.context.scene.frame_start, bpy.context.scene.frame_end = 0, n; bpy.context.scene.render.fps = FPS; bpy.context.scene.frame_set(0)
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in obs.values()]; SIEGE_OUT.mkdir(parents=True, exist_ok=True); path = SIEGE_OUT / f"{name}.glb"
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True, export_yup=True, export_animations=bool(poses), export_animation_mode="SCENE", export_vertex_color="ACTIVE", export_image_format="WEBP", export_image_quality=82)
    merge_clips(path, clip)
    print(f"PART {name} {tris} tris, {path.stat().st_size / 1e6:.2f} MB, nodes {' '.join(obs)}"); [bpy.data.objects.remove(o) for o in list(obs.values())]


def merge_clips(path, clip):
    """The exporter writes one animation per node. The game wants one per engine."""
    import json
    import struct
    b = path.read_bytes(); n = struct.unpack_from("<I", b, 12)[0]; j = json.loads(b[20: 20 + n]); rest = b[20 + n:]; channels, samplers = [], []
    for a in j.get("animations", []):
        channels += [{**c, "sampler": c["sampler"] + len(samplers)} for c in a["channels"]]; samplers += a["samplers"]
    if channels:
        j["animations"] = [dict(name=clip, channels=channels, samplers=samplers)]
    t = json.dumps(j, separators=(",", ":")).encode(); t += b" " * (-len(t) % 4); path.write_bytes(struct.pack("<4sII", b"glTF", 2, 20 + len(t) + len(rest)) + struct.pack("<I4s", len(t), b"JSON") + t + rest)


@part
def siege_trebuchet():
    base, y0 = [], 4.5
    for s in (-1, 1):
        x = s * 0.95; base += [beam((x, 0.22, -2.6), (x, 0.22, 2.9), 0.34, 0.32), beam((x, 0.3, -1.9), (x * 0.92, y0 + 0.15, -0.08), 0.26), beam((x, 0.3, 1.9), (x * 0.92, y0 + 0.15, 0.08), 0.26), beam((x, 0.35, 0), (x * 0.92, y0 - 0.15, 0), 0.24), beam((x, 1.9, -1.25), (x, 1.9, 1.25), 0.18), beam((s * 2.35, 0.22, 0.0), (x, 3.0, 0), 0.2), box((0.42, 0.34, 0.5), 0.04, **IRON).move((x * 0.92, y0 + 0.05, 0))]
        base += [q for z in (-1.2, 1.2) for q in lash((x, 1.9, z), (0, 1, 0), 0.19, 5, 0.022)]
    base += [beam((-2.6, 0.2, 0), (2.6, 0.2, 0), 0.3), beam((-1.2, 0.2, -2.3), (1.2, 0.2, -2.3), 0.28), beam((-1.2, 0.2, 2.6), (1.2, 0.2, 2.6), 0.28), beam((-0.95, 3.0, 0.62), (0.95, 3.0, 0.62), 0.14)] + planks((-0.45, 0.42, 2.7), (1, 0, 0), (0, 0, -1), 0.9, 5.0, 0.22, 0.05)
    wind = [revolve([(0.17, -0.8), (0.17, 0.8)], 14, **WOOD).move(rot=rot((0, 0, 1), 90)).move((0, 0.95, 2.35))] + [beam((s * 0.88, 0.95, 2.35), (s * 0.88, 0.95 + 0.62 * np.sin(a), 2.35 + 0.62 * np.cos(a)), 0.06) for s in (-1, 1) for a in np.linspace(0, 2 * np.pi, 4, endpoint=False)] + lash((0, 0.95, 2.35), (1, 0, 0), 0.19, 12, 0.02)
    base += [beam((s * 0.95, 0.3, 2.35), (s * 0.95, 1.12, 2.35), 0.18) for s in (-1, 1)]
    a0 = np.radians(-38); d = np.array([0, np.sin(a0), np.cos(a0)]); piv = np.array([0, y0, 0]); tip = piv + d * 6.4; but = piv - d * 1.7
    armc = [beam(but, lerp(but, tip, 0.45), 0.4, 0.46, wobble=0.01), beam(lerp(but, tip, 0.4), tip, 0.26, 0.3, wobble=0.012), revolve([(0.11, -1.15), (0.11, 1.15)], 12, **IRON).move(rot=rot((0, 0, 1), 90)).move(piv), tube([tip, tip + d * 0.22 + [0, 0.05, 0]], [0.035, 0.02], 7, **IRON)] + [q for t in (0.08, 0.3, 0.42, 0.6, 0.78) for q in lash(lerp(but, tip, t), d, 0.3 - 0.13 * t, 5, 0.024)]
    wt = [beam(but + [s * 0.34, 0.05, 0], but + [s * 0.34, -1.0, 0], 0.1) for s in (-1, 1)]; c = but + [0, -1.55, 0]; wt += planks(c + [-0.75, -0.65, -0.62], (1, 0, 0), (0, 1, 0), 1.5, 1.25) + planks(c + [0.75, -0.65, 0.62], (-1, 0, 0), (0, 1, 0), 1.5, 1.25) + planks(c + [-0.75, -0.65, 0.62], (0, 0, -1), (0, 1, 0), 1.24, 1.25) + planks(c + [0.75, -0.65, -0.62], (0, 0, 1), (0, 1, 0), 1.24, 1.25) + planks(c + [-0.75, -0.62, -0.62], (1, 0, 0), (0, 0, 1), 1.5, 1.24)
    wt += [outward(soft_stone(0.24 + 0.1 * g.random()).move(c + [g.uniform(-0.5, 0.5), 0.5 + g.uniform(-0.1, 0.12), g.uniform(-0.4, 0.4)])) for _ in range(14)] + [beam(c + [-0.8, y, z], c + [0.8, y, z], 0.1, 0.05, mat="iron", slot="metal") for y in (-0.4, 0.35) for z in (-0.67, 0.67)]
    end = np.array([0, 0.62, 0.9]); sl = [tube([tip + [s * 0.04, 0, 0], lerp(tip, end, 0.5) + [s * 0.1, -0.1, 0], end + [s * 0.2, 0.05, 0.2]], 0.022, 6, **ROPE) for s in (-1, 1)] + [thick(grid(np.array([[end + [x * 0.24, -0.1 + 0.18 * x * x + 0.1 * z * z, z * 0.36] for x in np.linspace(-1, 1, 7)] for z in np.linspace(-1, 1, 7)]), sharp=80, **HIDE), 0.02)]
    st = [outward(soft_stone(0.24).move(end + [0, 0.12, 0]))]

    def poses(t):
        T = t * 3.2; a = np.interp(T, [0, 0.12, 0.5, 0.78, 0.95, 1.25, 1.6, 2.0, 2.5, 3.2], [0, 6, 52, 118, 146, 158, 146, 152, 148, 149]); s = np.interp(T, [0, 0.15, 0.55, 0.78, 0.95, 1.3, 1.8, 2.4, 3.2], [0, 8, 70, 175, 235, 215, 175, 190, 186]); w = np.interp(T, [0, 0.3, 0.7, 1.1, 1.5, 1.9, 2.4, 3.2], [0, -4, -14, 22, -14, 9, -5, 0]); R = lambda q: rot((1, 0, 0), -q)
        return {"arm": ((0, 0, 0), R(a)), "weight": ((0, 0, 0), R(-a + w)), "sling": ((0, 0, 0), R(s - a)), "winch": ((0, 0, 0), rot((1, 0, 0), np.interp(T, [0, 0.8, 3.2], [0, 700, 720])))}
    return {"base": (None, (0, 0, 0), base), "winch": ("base", (0, 0.95, 2.35), wind), "arm": ("base", piv, armc), "weight": ("arm", but, wt), "sling": ("arm", tip, sl), "stone": ("sling", end, st)}, 3.2, poses


def soft_stone(r):
    c = revolve([(0.001, -r)] + [(np.cos(a) * r, np.sin(a) * r) for a in np.linspace(-1.3, 1.3, 8)] + [(0.001, r)], 12, mat="bone", slot="white", sharp=50); q = g.uniform(0, 6, 3); n = unit(c.v + 1e-6); c.v = c.v + n * (r * 0.12 * np.sin(c.v[:, 0] * 11 / r * 0.24 + q[0]) * np.sin(c.v[:, 1] * 13 / r * 0.24 + q[1]) + r * 0.06 * np.sin(c.v[:, 2] * 25 / r * 0.24 + q[2]))[:, None]; return c


@part
def siege_ballista():
    base = [beam((s * 0.62, 0.12, 1.15), (0, 1.12, 0.1), 0.15) for s in (-1, 1)] + [beam((0, 0.1, -1.0), (0, 1.15, 0.05), 0.17), beam((-0.7, 0.1, 1.15), (0.7, 0.1, 1.15), 0.15), beam((0, 0.1, -1.05), (0, 0.1, 1.15), 0.15), revolve([(0.12, 1.05), (0.13, 1.25), (0.1, 1.28)], 14, **IRON)]
    head = [beam((0, 1.42, -1.15), (0, 1.42, 1.35), 0.2, 0.2), beam((-0.62, 1.76, -0.72), (0.62, 1.76, -0.72), 0.2, 0.12), beam((-0.62, 1.2, -0.72), (0.62, 1.2, -0.72), 0.2, 0.12)] + [beam((x, 1.2, -0.72), (x, 1.76, -0.72), 0.1, 0.18) for x in (-0.6, -0.22, 0.22, 0.6)] + [q for s in (-1, 1) for q in lash((s * 0.41, 1.48, -0.72), (0, 1, 0), 0.075, 12, 0.02)] + [revolve([(0.12, -0.02), (0.12, 0.03), (0.05, 0.05)], 12, **IRON).move((s * 0.41, y, -0.72)) for s in (-1, 1) for y in (1.84, 1.12)] + [revolve([(0.09, -0.32), (0.09, 0.32)], 12, **WOOD).move(rot=rot((0, 0, 1), 90)).move((0, 1.42, 1.25))] + [beam((s * 0.34, 1.42, 1.25), (s * 0.34, 1.42 + 0.34 * np.sin(a), 1.25 + 0.34 * np.cos(a)), 0.04) for s in (-1, 1) for a in np.linspace(0.4, 0.4 + 2 * np.pi, 4, endpoint=False)]
    arms = {}
    for s, n in ((-1, "armL"), (1, "armR")):
        p = np.array([s * 0.41, 1.48, -0.72]); e = p + np.array([s * 0.62, 0, 0.62]); arms[n] = ("head", p, [tube([p - (e - p) * 0.12, p, lerp(p, e, 0.5), e], [0.045, 0.055, 0.045, 0.028], 8, **WOOD)] + lash(e, e - p, 0.034, 3, 0.012)); arms["string" + n[-1]] = (n, e, [tube([e, (0, 1.545, 1.0)], 0.011, 6, **ROPE)])
    slide = [beam((0, 1.545, -1.1), (0, 1.545, 1.05), 0.09, 0.05), box((0.09, 0.09, 0.14), 0.012, **IRON).move((0, 1.58, 1.03))]; bolt = [tube([(0, 1.6, -0.75), (0, 1.6, 0.98)], 0.022, 8, **WOOD), revolve([(0.034, 0), (0.03, 0.09), (0.001, 0.26)], 4, **IRON).move(rot=rot((1, 0, 0), -90)).move((0, 1.6, -0.75))] + [thick(grid(np.array([[(np.cos(a) * r, 1.6 + np.sin(a) * r, z) for r in (0.02, 0.085)] for z in (0.6, 0.72, 0.9)]), mat="leather", slot="leather"), 0.004) for a in (0.5, 2.64)]

    def poses(t):
        T = t * 1.6; f = np.interp(T, [0, 0.05, 0.11, 0.17, 0.26, 0.4, 1.6], [0, 0.7, 1.08, 0.95, 1.02, 1, 1]); out = {"slider": ((0, 0, 0), np.eye(3)), "bolt": ((0, 0, -min(60, max(0, (T - 0.03) * 75))), np.eye(3)), "head": ((0, 0, 0), rot((1, 0, 0), np.interp(T, [0, 0.12, 0.22, 0.4, 1.6], [0, 1.6, -0.8, 0, 0])))}
        for s, n in ((-1, "armL"), (1, "armR")):
            a = 78 * f * s; R = rot((0, 1, 0), a); p = np.array([s * 0.41, 1.48, -0.72]); e = p + np.array([s * 0.62, 0, 0.62]); e2 = p + R @ (e - p); c1 = np.array([0, 1.545, lerp(1.0, -0.72 - 0.42, f)]); want = unit(c1 - e2); have = unit(R @ (np.array([0, 1.545, 1.0]) - e)); ax = np.cross(have, want); an = np.degrees(np.arctan2(np.linalg.norm(ax), have @ want)); S = rot(ax if np.linalg.norm(ax) > 1e-6 else (0, 1, 0), an); out[n] = ((0, 0, 0), R); out["string" + n[-1]] = ((0, 0, 0), R.T @ S @ R)
        return out
    return {"base": (None, (0, 0, 0), base), "head": ("base", (0, 1.25, 0.05), head), **arms, "slider": ("head", (0, 1.545, 0), slide), "bolt": ("head", (0, 1.6, 0), bolt)}, 1.6, poses


@part
def siege_ram():
    b = [beam((s * 0.95, 0.55, -2.4), (s * 0.95, 0.55, 2.4), 0.24) for s in (-1, 1)]; zs = (-2.2, -0.75, 0.75, 2.2)
    for z in zs:
        b += [beam((s * 0.95, 0.55, z), (0, 3.0, z), 0.18) for s in (-1, 1)] + [beam((-1.0, 0.55, z), (1.0, 0.55, z), 0.18)]
    b.append(beam((0, 3.0, -2.75), (0, 3.0, 2.6), 0.2))
    for s in (-1, 1):
        rows = [[(s * lerp(0.05, 1.22, t), lerp(3.12, 0.72, t), z) for z in np.linspace(-2.7 * s, 2.55 * s, 6)] for t in np.linspace(0, 1, 5)]; b += planks((s * 1.02, 0.72, -2.55 * s * -1 if s > 0 else -2.55), (0, 0, -1 if s > 0 else 1), (-s * 0.42, 1, 0), 5.0, 2.45, 0.3, 0.04); b += hides(rows)
    log = [tube([(0, 1.35, z) for z in np.linspace(-3.1, 2.3, 9)], [0.27, 0.275, 0.27, 0.262, 0.265, 0.258, 0.25, 0.25, 0.245], 14, **WOOD), revolve([(0.29, 0), (0.31, 0.25), (0.26, 0.4), (0.12, 0.52), (0.001, 0.56)], 14, **IRON).move(rot=rot((1, 0, 0), -90)).move((0, 1.35, -2.95))] + [q for z in (-2.1, -0.75, 0.75, 1.9) for q in lash((0, 1.35, z), (0, 0, 1), 0.29, 5, 0.022)] + [tube([(s * 0.2, 1.5, z), (0, 2.95, z)], 0.026, 6, **ROPE) for z in (-0.75, 0.75) for s in (-1, 1)] + [tube([(s * 0.3, 1.3, z), (s * 0.5, 1.28, z)], 0.028, 6, **WOOD) for z in (-1.4, 0.0, 1.35) for s in (-1, 1)]
    N = {"base": (None, (0, 0, 0), b), "log": ("base", (0, 2.95, 0), log)}
    for n, x, z in (("wheelFL", -1.2, -1.75), ("wheelFR", 1.2, -1.75), ("wheelBL", -1.2, 1.75), ("wheelBR", 1.2, 1.75)):
        N[n] = ("base", (x, 0.46, z), [c.move((x, 0.46, z)) for c in wheel(0.45, 0.13)])

    def poses(t):
        a = np.interp(t, [0, 0.42, 0.62, 0.68, 1], [0, -17, 13, 11, 0]); z = 1.6 * np.sin(np.radians(a)); return {"log": ((0, 1.6 * (1 - np.cos(np.radians(a))), -z), np.eye(3))}
    return N, 2.4, poses, "swing"


@part
def siege_tower():
    b, H = [], 8.4; X, Z = 1.6, 1.7
    top = lambda y: 1 - 0.16 * y / H
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.append(beam((sx * X, 0.5, sz * Z), (sx * X * top(H), H + 0.9, sz * Z * top(H)), 0.26))
    for y in (0.62, 2.7, 4.7, 6.6):
        k = top(y); b += [beam((-X * k, y, s * Z * k), (X * k, y, s * Z * k), 0.2) for s in (-1, 1)] + [beam((s * X * k, y, -Z * k), (s * X * k, y, Z * k), 0.2) for s in (-1, 1)] + planks((-X * k, y + 0.12, -Z * k), (1, 0, 0), (0, 0, 1), 2 * X * k * (0.72 if y > 1 else 1), 2 * Z * k, 0.28, 0.05)
        if y < 6:
            for s in (-1, 1):
                b.append(beam((s * X * k, y + 0.1, -Z * k), (s * X * top(y + 2), y + 1.9, Z * top(y + 2)), 0.13))
            lx = X * k - 0.42; b += [beam((lx - w, y - (0.0 if y < 1 else 0), Z * 0.2), (lx - w - 0.05, y + 2.35, Z * 0.55), 0.07) for w in (0, 0.42)] + [beam((lx - 0.44, y + h, Z * (0.2 + 0.15 * h)), (lx, y + h, Z * (0.2 + 0.15 * h)), 0.05) for h in np.arange(0.3, 2.2, 0.32)]
    ys = np.linspace(0.75, 6.45, 6); b += hides([[(x * X * top(y) * 1.04, y, -Z * top(y) - 0.14) for x in np.linspace(1, -1, 4)] for y in ys[::-1]])
    for s in (-1, 1):
        b += hides([[(s * (X * top(y) + 0.14), y, z * Z * top(y)) for z in (np.linspace(-1, 0.55, 3) * (1 if s < 0 else 1))][:: (1 if s < 0 else -1)] for y in ys[::-1]])
    k = top(8.0); b += planks((-X * k, 7.45, Z * k), (1, 0, 0), (0, 1, 0), 2 * X * k, 1.5, 0.3, 0.05) + [q for s in (-1, 1) for q in planks((s * X * k, 6.75, -Z * k), (0, 0, 1), (0, 1, 0), 2 * Z * k, 2.1, 0.32, 0.05)] + [beam((0.2, 7.6, Z * k - 0.1), (0.2, 11.4, Z * k - 0.1), 0.07)]
    kk = top(6.7); hinge = np.array([0, 6.78, -Z * kk - 0.12]); br = planks(hinge + [-X * kk * 0.86, 0, 0], (1, 0, 0), (0, 1, 0), 2 * X * kk * 0.86, 2.7, 0.3, 0.07) + [beam(hinge + [-X * kk * 0.86, h, -0.07], hinge + [X * kk * 0.86, h, -0.07], 0.12, 0.07) for h in (0.3, 1.35, 2.4)] + [tube([hinge + [x, 2.68, 0], hinge + [x, 2.85, 0.0], hinge + [x, 2.88, 0.14]], [0.03, 0.026, 0.006], 6, **IRON) for x in (-0.9, 0.0, 0.9)]
    N = {"base": (None, (0, 0, 0), b), "bridge": ("base", hinge, br)}
    for n, x, z in (("wheelFL", -1.86, -1.25), ("wheelFR", 1.86, -1.25), ("wheelBL", -1.86, 1.25), ("wheelBR", 1.86, 1.25)):
        N[n] = ("base", (x, 0.62, z), [c.move((x, 0.62, z)) for c in wheel(0.6, 0.18)])
    return N, 1.8, lambda t: {"bridge": ((0, 0, 0), rot((1, 0, 0), -np.interp(t, [0, 0.12, 0.5, 0.58, 0.68, 0.76, 1], [0, 5, 94, 86, 93, 90.5, 91])))}, "drop"


@part
def siege_mantlet():
    b = planks((-1.1, 0.28, -0.32), (1, 0, 0), (0, 1, 0.16), 2.2, 1.75, 0.26, 0.06) + [beam((-1.12, y, -0.32 + 0.16 * (y - 0.28) + 0.07), (1.12, y, -0.32 + 0.16 * (y - 0.28) + 0.07), 0.14, 0.08) for y in (0.55, 1.65)] + [beam((s * 0.8, 1.5, -0.08), (s * 0.8, 0.32, 1.05), 0.1) for s in (-1, 1)] + [beam((s * 0.8, 0.35, -0.3), (s * 0.8, 0.35, 1.25), 0.12) for s in (-1, 1)] + [beam((-0.95, 0.35, 0.2), (0.95, 0.35, 0.2), 0.1), box((0.5, 0.1, 0.02), 0.004, mat="iron", slot="dark").move((0.15, 1.35, -0.175))]; N = {"base": (None, (0, 0, 0), b)}
    for n, x in (("wheelL", -1.02), ("wheelR", 1.02)):
        N[n] = ("base", (x, 0.32, 0.2), [c.move((x, 0.32, 0.2)) for c in wheel(0.31, 0.09, 6)])
    return N


@part
def siege_cartRam():
    # Two shopping carts lashed nose to tail under a street-light pole.
    b = []; W = dict(mat="sign", slot="metal")
    for z0 in (-0.75, 0.55):
        for y, w, l in ((0.95, 0.29, 0.5), (0.8, 0.275, 0.47), (0.65, 0.255, 0.44), (0.5, 0.235, 0.41)):
            b.append(tube([(-w, y, z0 - l), (w, y, z0 - l), (w * 1.06, y, z0 + l * 0.8), (-w * 1.06, y, z0 + l * 0.8)], 0.006 if y < 0.9 else 0.011, 6, closed=True, **W))
        for t in np.linspace(-1, 1, 9):
            b += [tube([(s * lerp(0.235, 0.29, 0), 0.5, z0 + t * 0.38), (s * 0.29, 0.95, z0 + t * 0.46 - 0.02)], 0.0035, 4, **W) for s in (-1, 1)]; b.append(tube([(t * 0.235, 0.5, z0 - 0.41), (t * 0.29, 0.95, z0 - 0.5)], 0.0035, 4, **W)); b.append(tube([(t * 0.235, 0.5, z0 - 0.41), (t * 0.24, 0.5, z0 + 0.33)], 0.0035, 4, **W))
        b += [tube([(s * 0.24, 0.16, z0 - 0.42), (s * 0.25, 0.2, z0 + 0.3), (s * 0.28, 0.62, z0 + 0.45), (s * 0.3, 1.02, z0 + 0.52)], 0.013, 7, **W) for s in (-1, 1)] + [tube([(-0.3, 1.02, z0 + 0.52), (0.3, 1.02, z0 + 0.52)], 0.017, 8, mat="leather", slot="dark")]
    pole = [tube([(0, 1.08, z) for z in np.linspace(-2.9, 1.9, 6)], np.linspace(0.075, 0.1, 6), 14, **W), revolve([(0.11, 0), (0.14, 0.05), (0.14, 0.42), (0.05, 0.5), (0.001, 0.5)], 14, mat="bone", slot="white").move(rot=rot((1, 0, 0), -90)).move((0, 1.08, -2.85))] + [q for z in (-1.15, -0.4, 0.2, 0.95) for q in lash((0, 1.03, z), (0, 0, 1), 0.15, 5, 0.014)]
    N = {"base": (None, (0, 0, 0), b), "pole": ("base", (0, 1.08, 0), pole)}
    for i, (x, z) in enumerate([(s * 0.235, z0 + q) for z0 in (-0.75, 0.55) for q in (-0.4, 0.28) for s in (-1, 1)]):
        N[f"wheel{i}"] = ("base", (x, 0.065, z), [revolve([(0.001, -0.014), (0.06, -0.014), (0.064, 0), (0.06, 0.014), (0.001, 0.014)], 14, mat="leather", slot="dark").move(rot=rot((0, 0, 1), 90)).move((x, 0.065, z))])
    return N


@part
def siege_ladder():
    b = [beam((s * 0.24, 0, 0.0), (s * 0.2, 5.6, 0.0), 0.075, 0.065) for s in (-1, 1)] + [beam((-0.25, y, 0), (0.25, y, 0), 0.045, 0.04) for y in np.arange(0.35, 5.5, 0.34)] + [tube([(s * 0.2, 5.55, 0), (s * 0.2, 5.78, 0.0), (s * 0.2, 5.8, -0.2), (s * 0.2, 5.62, -0.26)], [0.02, 0.02, 0.016, 0.004], 7, **IRON) for s in (-1, 1)] + [q for y in (0.35, 2.73, 5.1) for s in (-1, 1) for q in lash((s * 0.22, y, 0), (0, 1, 0), 0.05, 4, 0.01)]
    return ({"base": (None, (0, 0, 0), b)},)
