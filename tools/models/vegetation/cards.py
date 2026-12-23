"""Renders foliage and twig cards from real 3D sprays. Run inside Blender:
Blender -b --factory-startup --python cards.py -- RAW_DIR OUT_DIR [size] [only,names]
Each card is seen from the front, growing from the bottom centre upwards. Colour carries baked occlusion; the second image is the normal."""
import bpy, json, math, random, sys
from mathutils import Vector, Matrix, Quaternion
from pathlib import Path

args = sys.argv[sys.argv.index('--') + 1:]
RAW, OUT = Path(args[0]), Path(args[1])
SIZE = int(args[2]) if len(args) > 2 else 1024
ONLY = args[3].split(',') if len(args) > 3 else None
OUT.mkdir(parents=True, exist_ok=True)
BOXES = json.loads((RAW / 'leafboxes.json').read_text())
R = random.Random(7)


class Spray:
    def __init__(self):
        self.verts, self.faces, self.uvs, self.cols, self.mats = [], [], [], [], []

    def tube(self, pts, r0, r1, col, sides=5):
        n, base = len(pts), len(self.verts)
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
            a = d.cross(Vector((0.3, 0.2, 1))).normalized(); b = d.cross(a)
            r = r0 + (r1 - r0) * i / max(n - 1, 1)
            for k in range(sides):
                t = k / sides * math.tau
                self.verts.append(p + a * math.cos(t) * r + b * math.sin(t) * r)
        for i in range(n - 1):
            for k in range(sides):
                q = (base + i * sides + k, base + i * sides + (k + 1) % sides, base + (i + 1) * sides + (k + 1) % sides, base + (i + 1) * sides + k)
                shade = R.uniform(0.8, 1.15)
                self.faces.append(q); self.uvs.append([(0, 0)] * 4); self.cols.append([c * shade for c in col]); self.mats.append(0)

    def leaf(self, sheet, base, direction, up, length, tint, curl=0.25, width=1.0, pick=None, mat=None):
        info = BOXES[sheet]; box = pick if pick is not None else R.choice(info['boxes'])
        u0, v0, u1, v1 = box
        horizontal = info['stem'] in ('left', 'right')
        bw, bh = (u1 - u0) * info['aspect'], v1 - v0
        ratio = (bh / bw if horizontal else bw / bh) * width
        d = direction.normalized(); side = d.cross(up).normalized(); nrm = side.cross(d).normalized()
        start, rows, cols = len(self.verts), 5, 3
        for i in range(rows):
            t = i / (rows - 1)
            for j in range(cols):
                s = j / (cols - 1) - 0.5
                self.verts.append(base + d * (t * length) + side * (s * ratio * length) + nrm * (-(t ** 2) * curl * length + abs(s) * 0.25 * ratio * length))
        for i in range(rows - 1):
            for j in range(cols - 1):
                quad, uv = [], []
                for (a, b) in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)):
                    quad.append(start + a * cols + b)
                    t, s = a / (rows - 1), b / (cols - 1)
                    if info['stem'] == 'bottom': uv.append((u0 + (u1 - u0) * s, v0 + (v1 - v0) * t))
                    elif info['stem'] == 'right': uv.append((u1 + (u0 - u1) * t, v0 + (v1 - v0) * s))
                    else: uv.append((u0 + (u1 - u0) * t, v0 + (v1 - v0) * s))
                self.faces.append(quad); self.uvs.append(uv); self.cols.append(tint); self.mats.append(mat or sheet)

    def blade(self, pts, w0, w1, col, up=Vector((0, 0, 1)), twist=0.0):
        n, start = len(pts), len(self.verts)
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
            side = Quaternion(d, twist * i / n) @ d.cross(up).normalized()
            t = i / (n - 1); w = (w0 + (w1 - w0) * t) * (1 if t < 0.98 else 0.15)
            self.verts += [p - side * w, p + side * w]
        for i in range(n - 1):
            a = start + i * 2
            self.faces.append((a, a + 1, a + 3, a + 2)); self.uvs.append([(0, 0)] * 4)
            f = R.uniform(0.92, 1.08) * (0.8 + 0.3 * i / n); self.cols.append([c * f for c in col]); self.mats.append(0)


def curve(p, d, length, n, wobble, droop=0.0, planar=0.35):
    pts, d = [p.copy()], d.normalized()
    for _ in range(n):
        d = (d + Vector((R.gauss(0, wobble), R.gauss(0, wobble) - droop, R.gauss(0, wobble) * planar))).normalized()
        p = p + d * (length / n); pts.append(p.copy())
    return pts


def lerp_at(pts, t):
    f = t * (len(pts) - 1); i = min(int(f), len(pts) - 2)
    return pts[i].lerp(pts[i + 1], f - i), (pts[i + 1] - pts[i]).normalized()


def side_dir(d, angle, sgn, z):
    v = Matrix.Rotation(sgn * angle, 3, 'Z') @ d
    return Vector((v.x, v.y, v.z + z)).normalized()


ORIGIN, UP = Vector((0, 0.005, 0)), Vector((0, 1, 0))


def live_oak(seed, sheet='022', length=(0.050, 0.082), tint=(0.42, 0.50, 0.30), density=1.0):
    # Twig tips end on a ragged oval, so a card seen small is a soft tuft and not a hand with fingers.
    R.seed(seed); s = Spray(); bark = (0.20, 0.17, 0.14)
    main = curve(ORIGIN, UP, 0.80, 9, 0.08); s.tube(main, 0.008, 0.003, bark); twigs = [main]
    count = int(30 * density); mid = Vector((0, 0.53, 0))
    for k in range(count):
        a = 2.75 * (2 * ((k * 0.61803) % 1) - 1); reach = R.uniform(0.70, 1.0) if k % 3 else R.uniform(0.35, 0.7)
        end = mid + Vector((math.sin(a) * 0.43, math.cos(a) * 0.43, 0)) * reach; end.z = R.uniform(-0.16, 0.16)
        p, _ = lerp_at(main, min(max((end.y - 0.16) / 0.95, 0.08), 0.92)); way = end - p
        tw = curve(p, way, way.length, 6, 0.09); s.tube(tw, 0.004, 0.0015, bark, 4); twigs.append(tw)
        for q in range(2):
            p2, d2 = lerp_at(tw, 0.4 + 0.3 * q); t2 = curve(p2, side_dir(d2, 0.8, 1 if (q + k) % 2 else -1, R.uniform(-0.4, 0.4)), R.uniform(0.08, 0.15), 3, 0.1); s.tube(t2, 0.002, 0.001, bark, 3); twigs.append(t2)
    for i, tw in enumerate(twigs):
        span = sum((b - a).length for a, b in zip(tw, tw[1:])); n = max(5, int(span / 0.029))
        for k in range(n):
            t = 0.2 + 0.8 * k / (n - 1); p, d = lerp_at(tw, min(t, 1)); sg = 1 if k % 2 else -1
            v = R.uniform(0.62, 1.25); warm = R.uniform(-0.05, 0.10)
            s.leaf(sheet, p, side_dir(d, R.uniform(0.2, 1.2), sg, R.uniform(-0.6, 0.9)), Vector((R.uniform(-0.6, 0.6), R.uniform(-0.4, 0.7), 1)), R.uniform(*length), ((tint[0] + warm) * v, tint[1] * v, tint[2] * v), R.uniform(0.05, 0.5))
    return s


def tufts(seed, sheet, length, tint, n, per):
    # The same foliage seen from further off: one card stands for a whole bough, so leaves are small and there are gaps between tufts.
    R.seed(seed); s = Spray(); bark = (0.16, 0.14, 0.12); main = curve(ORIGIN, UP, 0.75, 9, 0.08); s.tube(main, 0.007, 0.002, bark); spots = []
    for _ in range(4000):
        a = R.uniform(0, math.tau); q = math.sqrt(R.random()) * (0.76 + 0.17 * math.sin(a * 3 + 1) + 0.13 * math.sin(a * 7 + 2.4)); c = Vector((math.cos(a) * 0.42 * q, 0.54 + math.sin(a) * 0.42 * q, R.uniform(-0.2, 0.2) * (1.1 - q)))
        if all((c.xy - o.xy).length > 0.060 for o in spots): spots.append(c)
        if len(spots) >= n: break
    for c in spots:
        p, _ = lerp_at(main, min(max((c.y - 0.12) / 0.95, 0.05), 0.95)); way = c - p; s.tube(curve(p, way, way.length, 5, 0.07), 0.0028, 0.0012, bark, 3); shade = R.uniform(0.75, 1.15); out = (c - Vector((0, 0.3, 0))).normalized()
        for k in range(per):
            d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 0.8))).normalized(); v = shade * R.uniform(0.6, 1.3)
            s.leaf(sheet, c + d * R.uniform(-0.02, 0.050), (d + out * 0.6).normalized(), Vector((R.uniform(-0.6, 0.6), R.uniform(-0.3, 0.8), 1)), R.uniform(*length), tuple(x * v for x in tint), 0.2)
    return s


def juniper(seed):
    # Scale foliage: short dense cords, no visible leaves, dark olive with paler tips.
    R.seed(seed); s = Spray(); bark = (0.20, 0.13, 0.09)
    main = curve(ORIGIN, UP, 0.88, 10, 0.07); s.tube(main, 0.007, 0.003, bark)

    def cords(path, n, size):
        for k in range(n):
            t = 0.12 + 0.88 * k / n; p, d = lerp_at(path, t); sg = 1 if k % 2 else -1
            c = curve(p, side_dir(d, R.uniform(0.35, 0.9), sg, R.uniform(-0.7, 0.7)), size * R.uniform(0.6, 1.2) * (1.1 - 0.5 * t), 4, 0.10)
            g = R.uniform(0.7, 1.25); s.tube(c, 0.0042, 0.0030, (0.085 * g, 0.115 * g, 0.045 * g), 4)
            for q in range(6):
                p2, d2 = lerp_at(c, 0.2 + 0.8 * q / 6); c2 = curve(p2, side_dir(d2, R.uniform(0.4, 0.8), 1 if q % 2 else -1, R.uniform(-0.5, 0.5)), size * 0.38 * R.uniform(0.7, 1.2), 2, 0.08)
                g2 = g * R.uniform(0.95, 1.4); s.tube(c2, 0.0036, 0.0024, (0.105 * g2, 0.135 * g2, 0.05 * g2), 4)
    for k in range(17):
        t = 0.10 + 0.88 * k / 17; p, d = lerp_at(main, t); sg = 1 if k % 2 else -1
        tw = curve(p, side_dir(d, R.uniform(0.5, 0.95), sg, R.uniform(-0.5, 0.5)), R.uniform(0.26, 0.44) * (1.15 - 0.75 * t), 6, 0.08)
        s.tube(tw, 0.004, 0.002, (0.13, 0.10, 0.05), 4); cords(tw, 13, 0.085)
    cords(main, 22, 0.09)
    return s


def bare(seed, col, zig=0.10, spread=(0.45, 0.85), n1=11, n2=6, n3=3, length=0.9, droop=0.0, thick=1.0, leaf=None, tipcol=None, berries=None):
    R.seed(seed); s = Spray()
    main = curve(ORIGIN, UP, length, 14, zig); s.tube(main, 0.0085 * thick, 0.0030 * thick, col)

    def grow(path, n, size, r, depth):
        for k in range(n):
            t = 0.12 + 0.86 * (k + R.random() * 0.6) / n; p, d = lerp_at(path, t); sg = 1 if k % 2 else -1
            c = curve(p, side_dir(d, R.uniform(*spread), sg, R.uniform(-0.6, 0.6)), size * R.uniform(0.6, 1.2) * (1.2 - 0.7 * t), 6 if depth < 2 else 3, zig, droop)
            s.tube(c, r, r * 0.55, tipcol if tipcol and depth == 2 else col, 4)
            if leaf and R.random() < leaf[1]:
                for q in range(leaf[2]):
                    p2, d2 = lerp_at(c, R.uniform(0.35, 1)); v = R.uniform(0.55, 1.2)
                    s.leaf(leaf[0], p2, Vector((d2.x + R.gauss(0, .5), d2.y - R.uniform(0.2, 1.4), R.gauss(0, .6))), Vector((R.gauss(0, .5), R.gauss(0, .3), 1)), R.uniform(*leaf[3]), tuple(x * v for x in leaf[4]), R.uniform(0.2, 0.9))
            if berries and depth == 2 and R.random() < berries[1]:
                for q in range(berries[2]):
                    e = c[-1] + Vector((R.gauss(0, .012), R.gauss(0, .012), R.gauss(0, .01))); s.tube([e, e + Vector((0, 0.010, 0))], 0.0055, 0.0045, berries[0], 5)
            if depth < 2: grow(c, n2 if depth == 0 else n3, size * (0.42 if depth == 0 else 0.45), r * 0.62, depth + 1)
    grow(main, n1, 0.42, 0.0052 * thick, 0)
    return s


def ball_moss():
    R.seed(3); s = Spray(); c = Vector((0, 0.5, 0))
    for _ in range(420):
        a, e = R.uniform(0, math.tau), R.uniform(-1, 1); d = Vector((math.cos(a) * math.sqrt(1 - e * e), math.sin(a) * math.sqrt(1 - e * e), e * 0.8))
        g = R.uniform(0.7, 1.2); s.blade(curve(c + d * 0.05, d, R.uniform(0.25, 0.42), 6, 0.16, planar=1), 0.010, 0.002, (0.30 * g, 0.32 * g, 0.25 * g), Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))))
    return s


def sabal():
    R.seed(4); s = Spray(); s.blade(curve(ORIGIN, UP, 0.42, 5, 0.01), 0.011, 0.007, (0.16, 0.21, 0.08)); hub = Vector((0, 0.42, 0))
    n = 46
    for k in range(n):
        a = math.radians(-128 + 256 * k / (n - 1)); d = Vector((math.sin(a), math.cos(a), R.uniform(-.1, .2))); length = 0.47 * (1 - 0.16 * abs(a) / 2.2) * R.uniform(0.93, 1.03)
        pts = [hub.copy()]; p = hub.copy()
        for i in range(8):
            if i > 4: d = (d + Vector((0, -0.10 - 0.05 * i, -0.05))).normalized()
            p = p + d * length / 8; pts.append(p.copy())
        g = R.uniform(0.75, 1.15); dry = R.random() < 0.10; col = (0.42 * g, 0.34 * g, 0.18 * g) if dry else (0.115 * g, 0.18 * g, 0.075 * g)
        s.blade(pts, 0.016, 0.0035, col, Vector((0.35 if k % 2 else -0.35, 0, 1)))
    return s


def cane():
    R.seed(5); s = Spray(); st = curve(ORIGIN, UP, 0.93, 12, 0.02); s.tube(st, 0.012, 0.004, (0.38, 0.36, 0.18), 6)
    for k in range(21):
        t = 0.06 + 0.92 * k / 21; p, d = lerp_at(st, t); sg = 1 if k % 2 else -1; g = R.uniform(0.7, 1.15); dry = R.random() < 0.38 + 0.3 * (1 - t)
        s.blade(curve(p, side_dir(d, R.uniform(0.5, 0.85), sg, R.uniform(-.4, .4)), R.uniform(0.30, 0.44), 8, 0.03, 0.10), 0.017, 0.002, (0.48 * g, 0.39 * g, 0.22 * g) if dry else (0.20 * g, 0.27 * g, 0.09 * g), Vector((R.uniform(-.5, .5), 0.3, 1)))
    return s


def grass(dry):
    R.seed(6 + dry); s = Spray()
    for _ in range(95 if dry else 110):
        x = R.gauss(0, 0.17); lean = Vector((x * 1.5 + R.gauss(0, 0.22), 1, R.gauss(0, .3))); g = R.uniform(0.7, 1.2); d = R.random() < (0.93 if dry else 0.35)
        s.blade(curve(Vector((x * 0.7, 0, R.gauss(0, .05))), lean, R.uniform(0.45, 0.97), 8, 0.05, 0.03), 0.0065, 0.0010, (0.50 * g, 0.40 * g, 0.24 * g) if d else (0.17 * g, 0.24 * g, 0.07 * g), Vector((R.gauss(0, .6), 0, 1)))
    return s


def litter():
    # 4x4 single leaves: rows are live oak, red oak, pecan leaflet and elm, cypress needles and mixed.
    R.seed(9); s = Spray(); up = Vector((0, 0, 1))
    for r in range(4):
        for c in range(4):
            base = Vector((-0.5 + (c + 0.5) / 4, r / 4 + 0.015, 0)); g = R.uniform(0.75, 1.2)
            if r == 0: s.leaf('022', base, UP, up, 0.21, (0.95 * g, 0.62 * g, 0.42 * g), 0.1)
            elif r == 1: s.leaf('030', base, UP, up, 0.21, (0.75 * g, 0.72 * g, 0.7 * g), 0.1)
            elif r == 2: s.leaf('013' if c < 2 else '008', base, UP, up, 0.21, (1.0 * g, 0.62 * g, 0.5 * g) if c < 2 else (0.55 * g, 0.50 * g, 0.48 * g), 0.1)
            else:
                m = curve(base, UP, 0.20, 5, 0.05); s.tube(m, 0.0025, 0.0015, (0.35 * g, 0.16 * g, 0.07 * g), 4)
                for k in range(30):
                    p, d = lerp_at(m, 0.1 + 0.9 * k / 30); s.blade(curve(p, side_dir(d, 0.9, 1 if k % 2 else -1, 0), 0.05, 2, 0.05), 0.0030, 0.0012, (0.46 * g, 0.21 * g, 0.09 * g))
    return s


CARDS = {
    'liveoak_a': lambda: live_oak(11), 'liveoak_b': lambda: live_oak(23),
    'juniper_a': lambda: juniper(5), 'juniper_b': lambda: juniper(17),
    'redoak_a': lambda: bare(31, (0.19, 0.16, 0.14), 0.09, leaf=('030', 0.55, 2, (0.10, 0.16), (0.62, 0.55, 0.50)), n1=10, n2=5, n3=2),
    'pecan': lambda: bare(41, (0.27, 0.25, 0.225), 0.13, (0.55, 0.95), n1=9, n2=5, n3=2, thick=1.15, tipcol=(0.24, 0.20, 0.17)),
    'elm': lambda: bare(43, (0.23, 0.205, 0.185), 0.10, (0.6, 1.1), n1=15, n2=8, n3=3, droop=0.02, thick=0.85, tipcol=(0.21, 0.165, 0.14)),
    'cypress': lambda: bare(47, (0.27, 0.235, 0.205), 0.05, (0.8, 1.2), n1=17, n2=8, n3=3, thick=0.85, tipcol=(0.30, 0.19, 0.13), berries=((0.27, 0.19, 0.12), 0.10, 1)),
    'mossball': ball_moss,
    'crepe': lambda: bare(53, (0.36, 0.29, 0.235), 0.06, (0.35, 0.6), n1=9, n2=4, n3=2, thick=1.0, berries=((0.17, 0.11, 0.08), 0.75, 5)),
    'sabal': sabal,
    'shrub': lambda: live_oak(61, '001', (0.048, 0.080), (0.52, 0.62, 0.42), 1.2),
    'cane': cane, 'grass_dry': lambda: grass(1), 'grass_green': lambda: grass(0), 'litter': litter,
    'liveoak_far': lambda: tufts(71, '022', (0.024, 0.040), (0.45, 0.50, 0.30), 88, 30),
}


def material(sheet, mode):
    m = bpy.data.materials.new(f'{sheet}_{mode}'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); L = t.links.new
    out, mix, clear, em = (t.nodes.new(x) for x in ('ShaderNodeOutputMaterial', 'ShaderNodeMixShader', 'ShaderNodeBsdfTransparent', 'ShaderNodeEmission'))
    L(clear.outputs[0], mix.inputs[1]); L(em.outputs[0], mix.inputs[2]); L(mix.outputs[0], out.inputs[0]); mix.inputs[0].default_value = 1
    col = t.nodes.new('ShaderNodeVertexColor'); col.layer_name = 'Col'; colour = col.outputs[0]
    if sheet:
        base = RAW / f'ls{sheet}' / f'LeafSet{sheet}_1K-JPG'
        a = t.nodes.new('ShaderNodeTexImage'); a.image = bpy.data.images.load(f'{base}_Opacity.jpg', check_existing=True); a.image.colorspace_settings.name = 'Non-Color'
        gt = t.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.5; L(a.outputs[0], gt.inputs[0]); L(gt.outputs[0], mix.inputs[0])
        c = t.nodes.new('ShaderNodeTexImage'); c.image = bpy.data.images.load(f'{base}_Color.jpg', check_existing=True)
        uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UV'; L(uv.outputs[0], a.inputs[0]); L(uv.outputs[0], c.inputs[0])
        mul = t.nodes.new('ShaderNodeVectorMath'); mul.operation = 'MULTIPLY'; L(c.outputs[0], mul.inputs[0]); L(col.outputs[0], mul.inputs[1]); colour = mul.outputs[0]
    if mode == 'colour':
        ao = t.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = 0.09; ao.samples = 4
        rng = t.nodes.new('ShaderNodeMapRange'); rng.inputs[3].default_value = 0.42; L(ao.outputs['AO'], rng.inputs[0])
        sc = t.nodes.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; L(colour, sc.inputs[0]); L(rng.outputs[0], sc.inputs['Scale']); L(sc.outputs[0], em.inputs[0])
    else:
        g = t.nodes.new('ShaderNodeNewGeometry'); mad = t.nodes.new('ShaderNodeVectorMath'); mad.operation = 'MULTIPLY_ADD'
        L(g.outputs['Normal'], mad.inputs[0]); mad.inputs[1].default_value = (0.5,) * 3; mad.inputs[2].default_value = (0.5,) * 3; L(mad.outputs[0], em.inputs[0])
    return m


def fit(spray):
    # Fill the card without cutting anything off, keeping the stem at the bottom centre.
    xs, ys = max(abs(v.x) for v in spray.verts), max(v.y for v in spray.verts)
    sx, sy = 0.485 / xs, 0.985 / ys; s = min(sx, sy); sx, sy = min(sx, s * 1.25), min(sy, s * 1.25)
    spray.verts = [Vector((v.x * sx, v.y * sy, v.z * s)) for v in spray.verts]


def render(name, spray):
    if name != 'litter': fit(spray)
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    sheets = sorted({m for m in spray.mats if m}); keys = [0] + sheets
    me = bpy.data.meshes.new(name); me.from_pydata(spray.verts, [], spray.faces)
    me.uv_layers.new(name='UV'); me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    uv, col = me.uv_layers['UV'], me.color_attributes['Col']  # adding a layer moves the others, so fetch both afterwards
    for poly, uvs, c, m in zip(me.polygons, spray.uvs, spray.cols, spray.mats):
        poly.use_smooth = True
        for li, u in zip(poly.loop_indices, uvs): uv.uv[li].vector = u; col.data[li].color = (*c, 1)
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1; cam.location = (0, 0.5, 5); sc.collection.objects.link(cam); sc.camera = cam
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 64; sc.cycles.max_bounces = 0
    sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = SIZE
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    for mode in ('colour', 'normal'):
        me.materials.clear()
        for k in keys: me.materials.append(material(k, mode))
        me.polygons.foreach_set('material_index', [keys.index(m) for m in spray.mats])  # clearing materials resets these
        sc.view_settings.view_transform = 'Standard' if mode == 'colour' else 'Raw'
        sc.render.filepath = str(OUT / f'{name}_{mode}.png'); bpy.ops.render.render(write_still=True)


for name, make in CARDS.items():
    if not ONLY or name in ONLY: render(name, make())
