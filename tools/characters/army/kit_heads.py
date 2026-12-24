"""Heads with eyes, teeth, lashes and brows, plus hair and beards that fit any head. blender -b --python run.py -- heads [names...]

Skin coordinates point into the skin atlas made by textures.py, hair coordinates into the hair atlas.
Morph order: blink, fear, effort, pain, shout, talk.
"""
import json

from kitlib import *
from kitlib import _bf

PARTS = {}
HD = np.load(CACHE / "heads.npz")
NAMES_H = [str(n) for n in HD["names"]]
EXPR = ["blink", "fear", "effort", "pain", "shout", "talk"]
MEAN = np.mean([HD[f"{n}/base"] for n in NAMES_H[:16]], 0)
FT = H["ftex"][FGROUPS == "body"]
SKULL = A3(0, 1.672, -0.05)

ATLAS = np.array([1024, 1408.0])


def skin_uv(uv):
    """MakeHuman's full-body layout to our atlas: head on the left, hands and feet in the right column, plain skin elsewhere."""
    px = np.asarray(uv) * 2048; x, y = px[:, 0], 2048 - px[:, 1]; out = np.tile([896.0, 1270.0], (len(px), 1))
    head = (x >= 1280) & (y >= 360) & (y <= 1760) & ~((y > 1628) & (x < 1575) & (y > 1628))
    out[head] = np.stack([x[head] - 1280, y[head] - 360], 1)
    hand = (x >= 778) & (x < 1562) & (y >= 1628) & ~head
    out[hand] = np.stack([768 + (y[hand] - 1628) * 256 / 420, (x[hand] - 778) * 478 / 784], 1)
    foot = (x < 742) & (y >= 1756)
    out[foot] = np.stack([768 + (y[foot] - 1756) * 256 / 284, 490 + (x[foot] - 40) * 633 / 702], 1)
    return out / ATLAS


def beard_mask(v):
    """0..1 where a beard grows, from the mean face."""
    a = np.degrees(np.arctan2(np.abs(v[:, 0]), -(v[:, 2] - SKULL[2]))); y = v[:, 1]
    top = np.interp(a, [0, 14, 30, 48, 66, 84], [1.607, 1.606, 1.594, 1.6, 1.622, 1.648])
    m = smooth(0.004, -0.006, y - top) * smooth(96, 82, a) * smooth(1.505, 1.535, y) * smooth(-0.03, -0.055, v[:, 2])
    mouth = (np.abs(v[:, 0]) / 0.029) ** 2 + ((y - 1.5835) / 0.0085) ** 2
    return m * smooth(0.7, 1.3, mouth)


def scalp_mask(v):
    a = np.degrees(np.arctan2(np.abs(v[:, 0]), -(v[:, 2] - SKULL[2])))
    line = np.interp(a, [0, 30, 50, 66, 80, 100, 130, 180], [1.722, 1.72, 1.706, 1.69, 1.672, 1.655, 1.605, 1.575])
    return smooth(-0.004, 0.006, v[:, 1] - line)


def make_head(i):
    n = NAMES_H[i]; base = HD[f"{n}/base"]; morphs = np.stack([HD[f"{n}/base/{e}"] for e in EXPR], 1)

    def build(p):
        m = (REF[:, 1] > 1.435) & (np.abs(REF[:, 0]) < 0.115) & (WEIGHTS[:, [INDEX["neck"], INDEX["head"]]].sum(1) + (REF[:, 1] > 1.47) > 0.02)
        sel = m[_bf].all(1); seen, P, U, W, F2, src = {}, [], [], [], [], []
        for q, t in zip(_bf[sel], FT[sel]):
            f = []
            for a, b in zip(q, t):
                if a < 0:
                    continue
                if (a, b) not in seen:
                    seen[(a, b)] = len(P); P.append(base[a]); U.append(H["vt"][b]); W.append(WEIGHTS[a]); src.append(a)
                f.append(seen[(a, b)])
            F2.append(f)
        src = np.array(src); c = Chunk(P, F2, skin_uv(U), mat="skin", slot="skin", w=np.array(W), sharp=180); c.morph = morphs[src]; c.wear = beard_mask(MEAN[src]); p.add(c)
        # Eyeballs: the front of a sphere. Texture coordinates are the direction from the centre, so the shader can paint an iris.
        e = HD[f"{n}/eyes"]
        for s, S in ((-1, "L"), (1, "R")):
            q = e[np.sign(e[:, 0]) == s]; c0 = (q.max(0) + q.min(0)) / 2; r = np.ptp(q[:, 1]) / 2 * 0.985; c0[2] = q[:, 2].max() - np.ptp(q[:, 1]) / 2; rows = []
            for th in np.radians([0.5, 9, 17, 24, 29, 36, 48, 64, 84]):
                a = np.linspace(0, 2 * np.pi, 18, endpoint=False); rows.append(np.stack([np.cos(a) * np.sin(th), np.sin(a) * np.sin(th), np.full(18, -np.cos(th))], 1))
            d = np.array(rows); bulge = 1 + 0.045 * smooth(-0.86, -0.97, d[:, :, 2]); g = outward(grid(c0 + d * (r * bulge)[:, :, None], close=True, mat="eye", slot="white", sharp=180), c0); g.uv = ((g.v - c0) / r)[:, :2]; g.bind("eye" + S); p.add(g)
        for acc, mat, slot, ratio in (("teeth", "teeth", "white", 0.16), ("tongue", "teeth", "blood", 0.5)):
            v = HD[f"{n}/{acc}"]; me = bpy.data.meshes.new("t"); f = HD[f"acc/{acc}/f"]; me.from_pydata([tuple(x) for x in v], [], [[int(x) for x in q if x >= 0] for q in f]); ob = bpy.data.objects.new("t", me); bpy.context.scene.collection.objects.link(ob)
            mod = ob.modifiers.new("d", "DECIMATE"); mod.ratio = ratio; ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh(); vv = np.array([x.co for x in em.vertices]); ff = [list(x.vertices) for x in em.polygons]; ev.to_mesh_clear(); bpy.data.objects.remove(ob)
            near = np.array([np.argmin(((v - x) ** 2).sum(1)) for x in vv]); c = Chunk(vv, ff, vv[:, :2], mat=mat, slot=slot, sharp=60).bind("head"); c.morph = np.stack([HD[f"{n}/{acc}/{x}"][near] for x in EXPR], 1); p.add(c)
        brow = "brow3" if i in (1, 5, 7, 16, 17, 22, 24, 25) else "brow2" if i in (13, 14, 23) else "brow1"
        for acc, box_ in (("lashes", (1792, 1024, 256)), (brow, {"brow1": (1024, 1024, 256), "brow2": (1280, 1024, 256), "brow3": (1536, 1024, 256)}[brow])):
            v = HD[f"{n}/{acc}"].astype(float)
            if acc == "lashes":
                # Full-length lashes merge into a black line at any distance. Most of a man's are not seen at all.
                skin_ = make_bvh(base, _bf[sel]); near = np.array([np.array(skin_.find_nearest(Vector(x))[0]) for x in v]); v = near + (v - near) * 0.42
            p.add(card_mesh(v, acc, box_, [HD[f"{n}/{acc}/{x}"] for x in EXPR]))
    return build


HAIR_ATLAS = 2048.0


def card_mesh(v, acc, box_, morphs=None, puff=0.0):
    """An accessory with its own texture square placed at (x, y, size) in the hair atlas."""
    f, ft, vt = HD[f"acc/{acc}/f"], HD[f"acc/{acc}/ft"], HD[f"acc/{acc}/vt"]; seen, P, U, W, F2, src = {}, [], [], [], [], []
    w = HD[f"acc/{acc}/w"]
    for q, t in zip(f, ft):
        face = []
        for a, b in zip(q, t):
            if a < 0:
                continue
            if (a, b) not in seen:
                seen[(a, b)] = len(P); P.append(v[a]); U.append(((box_[0] + vt[b][0] * box_[2]) / HAIR_ATLAS, (box_[1] + (1 - vt[b][1]) * box_[2]) / HAIR_ATLAS)); src.append(a)
            face.append(seen[(a, b)])
        F2.append(face)
    c = Chunk(P, F2, U, mat="hair", slot="hair", sharp=180).bind("head")
    if morphs is not None:
        c.morph = np.stack([m[src] for m in morphs], 1)
    return c


for _i in range(len(NAMES_H)):
    PARTS[f"head_{_i:02d}"] = make_head(_i)


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


HEAD_F = _bf[(REF[_bf[:, 0], 1] > 1.40) & (np.abs(REF[_bf[:, 0], 0]) < 0.16)]
TREE = make_bvh(MEAN, HEAD_F)


def roots(mask, count, seed, least=0.3):
    g = np.random.default_rng(seed); t = tris_of(HEAD_F); m = mask(MEAN)[t].min(1); t = t[m > least]; a, b, c = MEAN[t[:, 0]], MEAN[t[:, 1]], MEAN[t[:, 2]]; area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    k = g.choice(len(t), count, p=area / area.sum()); u = g.random((count, 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; pts = a[k] + (b - a)[k] * u[:, :1] + (c - a)[k] * u[:, 1:]; n = unit(np.cross(b - a, c - a)[k])
    n = np.where(((pts - SKULL) * n).sum(1)[:, None] < 0, -n, n); return pts, n


def strands(p, pts, nrm, flow, length, width, seed, stiff=0.5, lift=0.004, gravity=0.6, steps=6, clump=0.0, shell=0.0, wave=0.0, bind=None, part_=0.0):
    """Hair cards: strips that leave the skin along `flow`, stay outside the head and hang."""
    g = np.random.default_rng(seed); V, F, U, N, src = [], [], [], [], []
    for i, (q, n) in enumerate(zip(pts, nrm)):
        L = length(q) * g.uniform(0.75, 1.15); w = width * g.uniform(0.75, 1.3); d = flow(q, n); d = unit(unit(d - n * (d @ n)) + n * stiff + g.normal(0, 0.12, 3)); x = q + n * 0.0005; path = [x]; ph = g.uniform(0, 6)
        for s in range(steps):
            t = (s + 1) / steps; x = x + d * L / steps; hit, hn, _, dist = TREE.find_nearest(Vector(x)); hit, hn = np.array(hit), np.array(hn); side = (x - hit) @ hn; need = lift + shell * t + 0.002 * (i % 3)
            if side < need and dist < 0.06:
                x = hit + hn * need
            if part_:
                # Combed off the face: below the hairline nothing may hang in front of the cheeks.
                r = np.hypot(x[0], x[2] + 0.05); az = np.arctan2(x[0], -(x[2] + 0.05)); lim = np.radians(part_) * smooth(1.735, 1.695, x[1]); side = np.sign(q[0]) if abs(q[0]) > 0.004 else (1 if i % 2 else -1)
                if abs(az) < lim or np.sign(az) != side and abs(az) < 1.6 and lim > 0.2:
                    x = np.array([np.sin(lim * side) * r, x[1], -0.05 - np.cos(lim) * r]); x = x + unit(x - SKULL) * 0.003
            d = unit(lerp(d, np.array([0, -1.0, 0]), gravity * t) + n * 0.02 + np.cross(d, n) * wave * np.sin(t * 7 + ph)); path.append(x)
        path = np.array(path); T = unit(np.gradient(path, axis=0)); strip = g.integers(0, 6); k = len(V)
        for s in range(steps + 1):
            t = s / steps; hit, hn, _, _ = TREE.find_nearest(Vector(path[s])); nn = unit(lerp(np.array(hn), unit(path[s] - SKULL), 0.5)); side = unit(np.cross(T[s], nn)); ww = w * (1 - clump * t) / 2
            for sg in (-1, 1):
                V.append(path[s] + side * ww * sg); N.append(unit(nn + side * sg * 0.45)); U.append(((1024 + 16 + (strip + (0.04 if sg < 0 else 0.96)) * 165) / HAIR_ATLAS, (1310 + t * 720) / HAIR_ATLAS)); src.append(q)
        F += [[k + s * 2, k + s * 2 + 1, k + s * 2 + 3, k + s * 2 + 2] for s in range(steps)]
    c = Chunk(V, F, U, mat="hair", slot="hair", sharp=180); c.normals = np.array(N); c.bind("head")
    if bind:
        bind(c, np.array(src))
    p.add(c)


def follow_jaw(c, src):
    """Beards ride the face's expressions."""
    use = np.unique(HEAD_F[HEAD_F >= 0]); m = np.mean([[HD[f"{n}/base/{e}"] for e in EXPR] for n in NAMES_H[:16]], 0); near = np.array([use[np.argmin(((MEAN[use] - q) ** 2).sum(1))] for q in src[::14]]); c.morph = np.repeat(m[:, near].transpose(1, 0, 2), 14, 0)[: len(c.v)]


def hang(c, src):
    t = smooth(1.55, 1.46, c.v[:, 1])[:, None] * 0.6; c.w = rigid(len(c.v), "head") * (1 - t) + rigid(len(c.v), "neck") * t


crown = A3(0, 1.758, 0.0)
away = lambda q, n: (q - crown) * [1.3, 0.3, 0.6] + [0, -0.01, 0.05 if q[2] < -0.06 else 0.012]


def cap(name, box_):
    v = np.mean([HD[f"{n}/{name}"] for n in NAMES_H[:16]], 0); return card_mesh(v, name, box_)


@part
def hair_cropped(p):
    p.add(cap("short01", (0, 0, 1024)))


@part
def hair_short(p):
    p.add(cap("short02", (1024, 0, 1024)))
    a, n = roots(lambda v: scalp_mask(v) * smooth(1.75, 1.72, v[:, 1]), 90, 4); strands(p, a, n, away, lambda q: 0.045, 0.017, 5, 0.35, 0.011, 0.5, 4)


@part
def hair_receding(p):
    p.add(cap("short04", (0, 1024, 1024)))


@part
def hair_long(p):
    a, n = roots(scalp_mask, 330, 11)
    # Parted in the middle: over the crown it runs sideways, everywhere else it simply hangs, a little to the back.
    def fall(q, n):
        top = smooth(1.70, 1.758, q[1]); return np.array([(np.sign(q[0]) or 1) * (0.25 + 1.1 * top), -1.0 + 0.85 * top, 0.5 * smooth(0.0, -0.13, q[2]) + 0.12])
    strands(p, a, n, fall, lambda q: 0.13 + (q[1] - 1.58) * 0.62, 0.023, 12, 0.06, 0.004, 0.95, 9, 0.3, 0.007, 0.05, bind=hang, part_=70)


@part
def hair_tonsure(p):
    a, n = roots(lambda v: scalp_mask(v) * smooth(1.728, 1.718, v[:, 1]), 260, 21); strands(p, a, n, lambda q, n: np.array([q[0] * 0.6, -1, 0.0]), lambda q: 0.032, 0.015, 22, 0.32, 0.004, 0.5, 4, 0.2, 0.004)


BEARD = lambda q, n: np.array([q[0] * 1.5, -1.0, -0.35])


@part
def beard_moustache(p):
    a, n = roots(lambda v: beard_mask(v) * smooth(0.036, 0.03, np.abs(v[:, 0])) * smooth(1.587, 1.592, v[:, 1]), 110, 31, 0.15); strands(p, a, n, lambda q, n: np.array([np.sign(q[0]) * (0.7 + abs(q[0]) * 30), -0.75, 0.0]), lambda q: 0.026, 0.0052, 32, 0.35, 0.002, 0.5, 4, 0.4, bind=follow_jaw)


@part
def beard_short(p):
    beard_moustache(p); a, n = roots(beard_mask, 700, 41); strands(p, a, n, BEARD, lambda q: 0.02, 0.0042, 42, 0.5, 0.002, 0.4, 3, 0.3, bind=lambda c, s: follow_jaw3(c, s, 8))


@part
def beard_full(p):
    beard_moustache(p); a, n = roots(beard_mask, 640, 51); strands(p, a, n, BEARD, lambda q: 0.036 + 0.048 * smooth(1.6, 1.545, q[1]), 0.0054, 52, 0.55, 0.003, 0.55, 5, 0.35, 0.006, 0.06, bind=lambda c, s: follow_jaw3(c, s, 12))


@part
def beard_long(p):
    beard_moustache(p); a, n = roots(beard_mask, 560, 61); strands(p, a, n, BEARD, lambda q: 0.045 + 0.17 * smooth(1.605, 1.545, q[1]) * smooth(0.075, 0.02, abs(q[0])), 0.0062, 62, 0.5, 0.003, 0.8, 7, 0.55, 0.008, 0.08, bind=lambda c, s: follow_jaw3(c, s, 16))


def follow_jaw3(c, src, per):
    use = np.unique(HEAD_F[HEAD_F >= 0]); m = np.mean([[HD[f"{n}/base/{e}"] for e in EXPR] for n in NAMES_H[:16]], 0); q = src[::per]; near = np.array([use[np.argmin(((MEAN[use] - x) ** 2).sum(1))] for x in q]); c.morph = np.repeat(m[:, near].transpose(1, 0, 2), per, 0)


follow_jaw = lambda c, src: follow_jaw3(c, src, 10)  # noqa: E731  moustache strips have 5 rows of 2


def fits():
    """Per head: scale and offset that carry hair and beards from the mean head onto it. Two sets, skull and jaw."""
    use = np.unique(HEAD_F[HEAD_F >= 0]); out = []
    for n in NAMES_H:
        b = HD[f"{n}/base"]; row = []
        for m in (scalp_mask(MEAN)[use] > 0.5, beard_mask(MEAN)[use] > 0.4):
            x, y = MEAN[use][m], b[use][m]
            for k in range(3):
                A = np.column_stack([x[:, k], np.ones(len(x))]); s, t = np.linalg.lstsq(A, y[:, k], rcond=None)[0]; row += [float(s), float(t)]
        out.append(row)
    json.dump(out, open(CACHE / "head_fit.json", "w"))


fits()
