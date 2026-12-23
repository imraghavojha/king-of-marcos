"""Heads: skin, eyes, brows, lashes, hair, glasses, hats. Runs inside Blender."""
from cloth import *  # noqa: F401,F403

SKULL = A3(0, 1.672, -0.05)
FT = B.FTEX[B.FGROUPS == "body"]
BF = B.FACES[B.FGROUPS == "body"]
NECK_HEAD = [B.INDEX["neck"], B.INDEX["head"]]


def skin_uv(uv):
    """MakeHuman's full-body layout to our atlas of 1024 x 1408: head on the left, hands in the right column. A little overshoot is pulled to the edge, the rest of the body to a spot of plain skin."""
    px = np.asarray(uv) * 2048; x, y = px[:, 0], 2048 - px[:, 1]; hx, hy = np.clip(x, 1281, 2047), np.clip(y, 361, 1620); ax, ay = np.clip(x, 779, 1561), np.clip(y, 1629, 2047); head = np.hypot(x - hx, y - hy) <= np.hypot(x - ax, y - ay)
    far = np.minimum(np.hypot(x - hx, y - hy), np.hypot(x - ax, y - ay)) > 60; hx, hy, head = np.where(far, 1664, hx), np.where(far, 1764, hy), head | far
    return np.where(head[:, None], np.stack([hx - 1280, hy - 360], 1), np.stack([768 + (ax - 778) * 256 / 784, (ay - 1628) * 137 / 420], 1)) / [1024, 1408]


def beard_mask(v):
    a = np.degrees(np.arctan2(np.abs(v[:, 0]), -(v[:, 2] - SKULL[2]))); y = v[:, 1]
    top = np.interp(a, [0, 14, 30, 48, 66, 84], [1.607, 1.606, 1.594, 1.6, 1.622, 1.648])
    m = smooth(0.004, -0.006, y - top) * smooth(96, 82, a) * smooth(1.505, 1.535, y) * smooth(-0.03, -0.055, v[:, 2])
    return m * smooth(0.7, 1.3, (np.abs(v[:, 0]) / 0.029) ** 2 + ((y - 1.5835) / 0.0085) ** 2)


def scalp_mask(v):
    a = np.degrees(np.arctan2(np.abs(v[:, 0]), -(v[:, 2] - SKULL[2])))
    return smooth(-0.006, 0.008, v[:, 1] - np.interp(a, [0, 30, 50, 66, 80, 100, 130, 180], [1.722, 1.72, 1.706, 1.69, 1.672, 1.655, 1.605, 1.575]))


def skin_mesh(points, sel, tone=(255, 255, 255), shade=None):
    seen, P, U, W, F2, src = {}, [], [], [], [], []
    for q, t in zip(BF[sel], FT[sel]):
        f = []
        for a, b in zip(q, t):
            if a < 0:
                continue
            if (a, b) not in seen:
                seen[(a, b)] = len(P); P.append(points[a]); U.append(B.VT[b]); W.append(B.WEIGHTS[a]); src.append(a)
            f.append(seen[(a, b)])
        F2.append(f)
    c = Chunk(P, F2, skin_uv(U), mat="skin", slot=tone, w=np.array(W), sharp=180); c.src = np.array(src); return c


class Head:
    def __init__(self, cfg):
        self.cfg = cfg; self.raw, self.scale = B.head_shape(cfg); self.raw = self.raw + B.units(B.CALM) * self.scale; self.v = B.to_world(self.raw.copy())
        # Every morph as offsets of the whole base mesh, for the skin and for whatever rides on it.
        self.moods = [self.raw + B.units(e) * self.scale for e in B.EXPR.values()]; self.shift = np.array([B.to_world(m.copy()) - self.v for m in self.moods])
        self.bvh = BVHTree.FromPolygons([tuple(p) for p in self.v], [[int(i) for i in f if i >= 0] for f in BF])

    def out(self, origin, d, far=0.35, miss=0.09):
        d = unit(np.asarray(d, float)); o = np.asarray(origin, float); h = self.bvh.ray_cast(Vector(o + d * far), Vector(-d), far); return far - h[3] if h[0] is not None else miss

    def skin(self, neck=1.44):
        m = (B.REF[:, 1] > neck) & (np.abs(B.REF[:, 0]) < 0.125) & (B.WEIGHTS[:, NECK_HEAD].sum(1) + (B.REF[:, 1] > neck + 0.03) > 0.02)
        c = skin_mesh(self.v, m[BF].all(1)); base = B.to_world(B._ref.copy())[c.src]; c.wear = beard_mask(base)
        c.colors = np.repeat(np.array([self.cfg.get("tone", (255.0, 255, 255))], float), len(c.v), 0); hair = scalp_mask(base)[:, None] * self.cfg.get("scalp", 0.85)
        c.colors = c.colors * (1 - hair) + np.array([34.0, 29, 28]) * hair
        # The scalp sits a little under its hair, and well under a hat.
        c.v = c.v - unit(c.v - SKULL) * hair * (0.011 if self.cfg.get("hat") else 0.002)
        # Below the hairline at the neck the clippers leave a shadow that thins out downwards. It is drawn like stubble.
        a = np.degrees(np.arctan2(np.abs(base[:, 0]), -(base[:, 2] - SKULL[2]))); nape = smooth(1.553, 1.600, base[:, 1]) * smooth(98, 118, a) + smooth(1.632, 1.668, base[:, 1]) * smooth(70, 78, a) * smooth(104, 94, a); c.wear = np.clip(np.maximum(c.wear * self.cfg.get("beard", 0.7), nape * 0.95), 0, 1); return self.ride(c, c.src)

    def ride(self, c, src=None):
        """Lets a chunk follow the face: by base vertex, or by the nearest skin."""
        if src is None:
            tree = KDTree(len(self.v[:13380])); [tree.insert(q, i) for i, q in enumerate(self.v[:13380])]; tree.balance(); src = np.array([tree.find(q)[1] for q in c.v])
        c.morph = self.shift[:, src]; n0 = weld_normals(c); c.morph_normals = np.zeros_like(c.morph)
        if c.mat == "skin":
            for i in range(MOODS):
                d = Chunk(c.v + c.morph[i], c.f, c.uv); c.morph_normals[i] = weld_normals(d) - n0
        return c

    def teeth(self):
        a = B.Clo("teeth", "teeth_base"); v = B.to_world(a.fit(self.raw)); me = bpy.data.meshes.new("t"); me.from_pydata([tuple(x) for x in v], [], [[int(i) for i in q if i >= 0] for q in a.f]); ob = bpy.data.objects.new("t", me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new("d", "DECIMATE"); m.ratio = 0.14; ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh(); vv = np.array([x.co for x in em.vertices]); ff = [list(x.vertices) for x in em.polygons]; bpy.data.objects.remove(ob)
        c = Chunk(vv, ff, np.tile([0.0, 0.78], (len(vv), 1)), mat="eye", slot=(60, 50, 40), sharp=60); head_rigid(c); near = np.array([np.argmin(((v - x) ** 2).sum(1)) for x in vv]); c.morph = np.array([(B.to_world(a.fit(m)) - v)[near] for m in self.moods]); c.morph_normals = np.zeros_like(c.morph); return c

    def eyes(self):
        e = B.to_world(B.Clo("eyes", "high-poly").fit(self.raw)); out = []; self.eye = {}
        for s, S in ((-1, "L"), (1, "R")):
            q = e[np.sign(e[:, 0]) == s]; fit = np.linalg.lstsq(np.c_[2 * q, np.ones(len(q))], (q ** 2).sum(1), rcond=None)[0]; c0 = fit[:3]; r = float(np.sqrt(fit[3] + c0 @ c0)) * 0.972; c0 = c0 + [0, 0, 0.0007]; self.eye[S] = (c0, r); rows = []
            for th in np.radians([0.5, 7, 13, 19, 24, 29, 36, 48, 64, 84]):
                a = np.linspace(0, 2 * np.pi, 24, endpoint=False); rows.append(np.stack([np.cos(a) * np.sin(th), np.sin(a) * np.sin(th), np.full(24, -np.cos(th))], 1))
            d = np.array(rows); bulge = 1 + 0.045 * smooth(-0.86, -0.97, d[:, :, 2]); g = outward(grid(c0 + d * (r * bulge)[:, :, None], close=True, mat="eye", slot=self.cfg.get("iris", (74, 46, 28)), sharp=180), c0); g.uv = ((g.v - c0) / r)[:, :2]; g.w = np.zeros((len(g.v), len(B.NAMES))); g.w[:, B.INDEX["eye" + S]] = 1; out.append(g)
        return out

    def cards(self, folder, name, box, color, keep=None, tuck=None):
        """Alpha cards from a CC0 accessory. box is (x, y, w, h) in the hair atlas, 0..1, y down."""
        a = B.Clo(folder, name); v0 = B.to_world(a.fit(self.raw)); shifts = np.array([B.to_world(a.fit(m)) - v0 for m in self.moods]); v = v0; v, gone = (v, np.zeros(len(v), bool)) if tuck is None else tuck(v); f = [[int(i) for i in q if i >= 0] for q in a.f]; ft = [[int(i) for i in q if i >= 0] for q in a.ft]
        seen, P, U, F2, src = {}, [], [], [], []
        for q, t in zip(f, ft):
            if any(gone[i] for i in q):
                continue
            o = []
            for i, j in zip(q, t):
                if (i, j) not in seen:
                    seen[(i, j)] = len(P); src.append(i); P.append(v[i]); U.append((box[0] + a.vt[j][0] * box[2], box[1] + (1 - a.vt[j][1]) * box[3]))
                o.append(seen[(i, j)])
            F2.append(o)
        P = np.array(P); c = Chunk(P, F2, U, mat="hair", slot=color, sharp=180); c.w = np.zeros((len(P), len(B.NAMES))); c.w[:, B.INDEX["head"]] = 1
        # Cards borrow the skull's own normals so a head of hair is lit as one volume.
        n = weld_normals(c); r = unit(c.v - SKULL); n = n * np.sign((n * r).sum(1))[:, None]; c.normals = unit(n * 0.45 + r * 0.55); c.morph = shifts[:, src]; c.morph_normals = np.zeros_like(c.morph); return c

    def hood_of(self, rows, seg, offset, origin=None, power=2.0):
        """A shell over the skull: rays out from its middle, smoothed, then moved out by offset(polar, azimuth)."""
        o = np.array([0, 1.675, -0.045]) if origin is None else origin; a = np.linspace(0, 2 * np.pi, seg, endpoint=False); R = np.zeros((len(rows), seg)); D = np.zeros((len(rows), seg, 3))
        for i, t in enumerate(rows):
            for j, q in enumerate(a):
                D[i, j] = [np.sin(q) * np.sin(t), np.cos(t), -np.cos(q) * np.sin(t)]; R[i, j] = self.out(o, D[i, j])
        ears = R.copy()
        for _ in range(5):
            P = np.pad(R, ((1, 1), (0, 0)), "edge"); R = (np.roll(R, 1, 1) + np.roll(R, -1, 1) + P[:-2] + P[2:] + 2 * R) / 6
        top = np.asarray(rows)[:, None] < 1.22
        for _ in range(6):
            R = np.where(top, np.maximum(R, ears + 0.002), R); P = np.pad(R, ((1, 1), (0, 0)), "edge"); R = (np.roll(R, 1, 1) + np.roll(R, -1, 1) + P[:-2] + P[2:] + 2 * R) / 6
        R = np.minimum(R, np.median(ears, 1)[:, None] * 1.35)
        return o + D * (R + np.array([[offset(t, q) for q in a] for t in rows]))[:, :, None], a


def roots(h, field, count, seed, least=0.12):
    """Random points on the head, dense where field is high. Returns points and normals."""
    g = np.random.default_rng(seed); t = tris_of([[int(i) for i in q if i >= 0] for q in BF]); base = B.to_world(B._ref.copy()); f = field(base); k = f[t].mean(1); area = np.linalg.norm(np.cross(h.v[t[:, 1]] - h.v[t[:, 0]], h.v[t[:, 2]] - h.v[t[:, 0]]), axis=1); p = area * np.where(k > least, k, 0); i = g.choice(len(t), count, p=p / p.sum()); r = np.sqrt(g.random(count)); s = g.random(count); w = np.stack([1 - r, r * (1 - s), r * s], 1); n = normals(h.v, [[int(i) for i in q if i >= 0] for q in BF])
    return np.einsum("ij,ijk->ik", w, h.v[t[i]]), unit(np.einsum("ij,ijk->ik", w, n[t[i]])), (w * f[t[i]]).sum(1), t[i][:, 0], g


def locks(h, field, count, seed, flow, length, width, lift=0.35, gravity=0.35, steps=3, color=(30, 26, 25), keep=None, curl=0.0, columns=(0, 8), least=0.12, clear=0.0015, press=0.7, stray=0.16):
    """Small cards of strands combed along `flow`. Each has its own root, so the edge of the hair breaks up instead of ending in a line."""
    P, N, F_, src, g = roots(h, field, count, seed, least); V, NN, U, F, S = [], [], [], [], []
    for i, (p, n, k) in enumerate(zip(P, N, F_)):
        if keep is not None and not keep(p):
            continue
        d = np.asarray(flow(p, n), float); d = d - n * (d @ n); d = unit(d + stray * (g.random(3) - 0.5) * 2); L = length(p, k) * g.uniform(0.75, 1.2); w = width(p) * g.uniform(0.8, 1.25); x = p.copy(); way = [x]; up = lift(p) if callable(lift) else lift; dd = unit(d + n * up)
        for s in range(steps):
            t = (s + 1) / steps; x = x + dd * L / steps; hit, hn, _, dist = h.bvh.find_nearest(Vector(x)); hit, hn = np.array(hit), np.array(hn); out = (x - hit) @ hn; low = clear + 0.0028 * t * g.random()
            if out < low and dist < 0.05:
                x = hit + hn * low
            way.append(x); dd = unit(dd - hn * up * press * t + np.array([0, -gravity * t, 0]) + np.cross(d, hn) * curl * (g.random() - 0.5)); 
        way = np.array(way); T = unit(np.gradient(way, axis=0)); col = g.integers(*columns); j = len(V); a = (col + 0.03) / 8, (col + 0.97) / 8; tilt = g.normal(0, 0.24)
        if g.random() < 0.5:
            a = a[::-1]
        for s in range(steps + 1):
            q, hn, _, _ = h.bvh.find_nearest(Vector(way[s])); nn = unit(np.array(hn) * 0.6 + unit(way[s] - SKULL) * 0.4); side = unit(np.cross(T[s], nn)); side = unit(side * np.cos(tilt) + nn * np.sin(tilt)); ww = w * (1 - 0.25 * s / steps) / 2
            for e in (-1, 1):
                V.append(way[s] + side * ww * e); NN.append(unit(nn + side * e * 0.5)); U.append((a[0] if e < 0 else a[1], (0.02 + 0.96 * s / steps) * 0.5)); S.append(src[i])
        F += [[j + s * 2, j + s * 2 + 1, j + s * 2 + 3, j + s * 2 + 2] for s in range(steps)]
    c = Chunk(V, F, U, mat="hair", slot=color, sharp=180); c.normals = np.array(NN); head_rigid(c); shade = g.uniform(0.8, 1.25, len(V) // (2 * steps + 2)).repeat(2 * steps + 2); c.colors = np.clip(np.array(color, float)[None] * shade[:, None], 0, 255); c.src = np.array(S); return c


CROWN = A3(0.012, 1.775, 0.018)


def cropped_hair(h, style, color, count=1500, seed=3, hat=False):
    """A short cut: clipped at the neck and round the ears, longer on top."""
    side = lambda p: smooth(1.755, 1.68, p[1]); o = np.array([0, 1.675, -0.045]); front = lambda p: smooth(-0.02, -0.10, p[2])
    top = {"crop": 0.026, "wave": 0.038, "swept": 0.046}[style]
    def flow(p, n):
        d = (p - CROWN) * [1.0, 0.6, 1.0] + [0, -0.012, 0]
        if style == "swept":
            d = d + np.array([0.10, 0.02, 0.0]) * front(p) * (1 - side(p))
        if style == "wave":
            d = d + np.array([-0.05 * np.sign(p[0] + 0.02), 0.01, -0.03]) * front(p) * (1 - side(p))
        return d
    length = lambda p, k: lerp(top, 0.020, side(p)) * lerp(1, 0.45, smooth(1.645, 1.585, p[1])); width = lambda p: lerp(0.017, 0.012, side(p)); length = (lambda p, k: 0.012 * lerp(1, 0.6, smooth(1.63, 1.585, p[1]))) if hat else length; field = lambda v: scalp_mask(v) * 0.92 + 0.10 * smooth(1.565, 1.60, v[:, 1]) * smooth(100, 125, np.degrees(np.arctan2(np.abs(v[:, 0]), -(v[:, 2] - SKULL[2])))) + 0.0
    keep = None
    if hat and getattr(h, "rim", None) is not None:
        rim = h.rim; ra = np.arctan2(rim[:, 0], -(rim[:, 2] - o[2])); k = np.argsort(ra); keep = lambda p: p[1] < np.interp(np.arctan2(p[0], -(p[2] - o[2])), ra[k], rim[k, 1], period=2 * np.pi) + 0.012
    high = {"crop": 0.22, "wave": 0.24, "swept": 0.18}[style]; lift = lambda p: lerp(high, 0.10, side(p)) * (0.25 if hat else 1); parts = [locks(h, field, int(count * (2.2 if hat else 1)), seed, flow, length, width, lift=lift, press=1.3, gravity=0.30, color=color, keep=keep, curl=0.9 if style == "wave" else 0.12, columns=(0, 6)), locks(h, field, int(count * (0.9 if hat else 0.45)), seed + 1, flow, lambda p, k: length(p, k) * 0.7, width, lift=0.05, gravity=0.3, steps=2, color=tuple(int(c * 0.8) for c in color), keep=keep, columns=(0, 6))]
    # Loose ends along the neck and in front of the ears.
    edge = lambda v: np.exp(-((scalp_mask(v) - 0.35) / 0.28) ** 2) * smooth(-0.085, -0.06, v[:, 2]); parts.append(locks(h, edge, int(count * 0.35), seed + 2, flow, lambda p, k: 0.008, lambda p: 0.008, lift=0.12, gravity=0.35, steps=2, color=color, keep=keep, columns=(6, 8), least=0.25)); return parts


def beard(h, color, count=1500, length=0.0055, seed=9):
    flow = lambda p, n: np.array([p[0] * 0.5, -1.0, 0.25]); c = locks(h, lambda v: beard_mask(v) ** 1.5, count, seed, flow, lambda p, k: length * (0.6 + 0.6 * k), lambda p: 0.0058, lift=0.4, gravity=0.1, steps=1, color=color, columns=(6, 8), least=0.15, clear=0.0004, stray=0.25); return h.ride(c)


def far_hair(c):
    """The old one-piece shell of hair, for distances where strands are finer than a pixel."""
    c.far = True; return c


def head_rigid(c):
    c.w = np.zeros((len(c.v), len(B.NAMES))); c.w[:, B.INDEX["head"]] = 1; return c


def cap(h, color=(34, 42, 66), layer="indigo", tilt=1):
    """A soft washed baseball cap with a curved peak."""
    seg = 72; rows = np.radians([0.5, 7, 15, 24, 33, 43, 53, 62, 69, 75, 80]); o = np.array([0, 1.676, -0.045]); out = []; lean = rot((1, 0, 0), tilt * 0.6); thread = tuple(int(c * 1.15 + 6) for c in color)

    def off(t, q):
        front = max(0, np.cos(q)) ** 1.5; seam = (q * 6 / (2 * np.pi)) % 1; seam = min(seam, 1 - seam); slump = 0.0018 * np.sin(q * 5 + t * 6) * np.sin(t * 5 + 1) * np.sin(t)
        return 0.0075 + 0.010 * front * np.exp(-((t - 0.95) / 0.42) ** 2) + 0.003 * np.sin(t) - 0.0015 * np.exp(-(seam / 0.03) ** 2) + slump - 0.0075 * smooth(1.0, 1.38, t)
    P, a = h.hood_of(rows, seg, off, o); P = (P - o) @ lean.T + o; c = outward(grid(P, close=True, mat=layer, slot=color, sharp=180), o); c.fold = 0.3; out.append(c); rim = P[-1]
    out.append(grid([rim, rim + (o - rim) * [0.035, 0, 0.035] + [0, 0.004, 0], rim + (o - rim) * [0.05, 0, 0.05] + [0, 0.022, 0]], close=True, mat="canvas", slot=(30, 32, 38), sharp=80))
    for k in range(6):
        j = int(round(k * seg / 6)) % seg; line = P[1:, j]; n = unit(line - o); s = unit(np.cross(n, np.gradient(line, axis=0)))
        for e in (-0.003, 0.003):
            q = line + n * 0.0008 + s * e; out.append(grid([q - s * 0.0006, q + s * 0.0006], uv=np.array([[(x, l) for l in np.linspace(0, 0.13, len(q))] for x in (-0.001, 0.001)]), mat="stitch", slot=thread, sharp=80))
        if k % 1 == 0:
            i = 4; e_ = P[i, (j + seg // 12) % seg]; m = unit(e_ - o); d = frame(m); g = tube([e_ + d @ np.array([np.cos(q) * 0.0032, 0.0006, np.sin(q) * 0.0032]) for q in np.linspace(0, 2 * np.pi, 10, endpoint=False)], 0.0009, 5, closed=True, mat="stitch", slot=thread); out.append(g)
    b = revolve([(0.0075, 0), (0.0072, 0.003), (0.004, 0.0052), (0.0004, 0.006)], 14, mat=layer, slot=color, sharp=70); b.v = b.v @ lean.T + P[0].mean(0) - [0, 0.0005, 0]; out.append(outward(b, P[0].mean(0)))
    # The peak grows out of the band: its back edge is tucked inside the crown so no gap can open.
    ang = np.radians(np.linspace(-58, 58, 33)); at = lambda ring_, q: np.array([np.interp(q % (2 * np.pi), np.append(a, 2 * np.pi), np.append(ring_[:, i], ring_[0, i])) for i in range(3)]); L = []
    for u in (-0.10, 0.0, 0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92, 1.0):
        row = []
        for q in ang:
            p = at(rim, q); x = np.sin(q) / np.sin(ang[-1]); reach = 0.066 * np.sqrt(max(0, 1 - abs(x) ** 2.8)); k = max(u, 0); row.append(p + (o - p) * [1, 0, 1] * (0.06 if u < 0 else 0) + np.array([x * 0.003 * k, 0.003 + (0.004 if u < 0 else 0) - -0.002 * k + 0.008 * k * k - 0.017 * x * x * k ** 0.7, -reach * k]))
        L.append(row)
    L = np.array(L); g = outward(grid(L, mat=layer, slot=color, sharp=60), L.mean((0, 1)) - [0, 0.2, 0]); out.append(thick(g, 0.003))
    for r in (3, 4, 5, 6, 7, 8):
        q = L[r, 1:-1] + [0, 0.0009, 0]; d = unit(np.gradient(q, axis=0)); s = unit(np.cross(d, [0, 1, 0])); ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); out.append(outward(grid([q - s * 0.0005, q + s * 0.0005], uv=np.array([[(x, l) for l in ln] for x in (-0.001, 0.001)]), mat="stitch", slot=thread, sharp=80), q.mean(0) - [0, 0.3, 0]))
    h.rim = rim; h.crown = lambda v: tuck_under(v, rim, o)
    for c in out:
        head_rigid(c)
    return out


def tuck_under(v, rim, o):
    """Presses hair flat where a hat covers it, instead of cutting it off."""
    a = np.arctan2(v[:, 0], -(v[:, 2] - o[2])); ra = np.arctan2(rim[:, 0], -(rim[:, 2] - o[2])); k = np.argsort(ra); y = np.interp(a, ra[k], rim[k, 1], period=2 * np.pi); t = smooth(-0.004, 0.014, v[:, 1] - y)[:, None]; hidden = v[:, 1] > y + 0.03; rim_r = np.interp(a, ra[k], np.hypot(rim[k, 0], rim[k, 2] - o[2]), period=2 * np.pi); flat = (v - o) * [1, 0, 1]; r = np.hypot(flat[:, 0], flat[:, 2]); squeeze = smooth(y - 0.055, y - 0.004, v[:, 1]); want = np.minimum(r, rim_r * 0.975); v = v + flat * ((lerp(r, want, squeeze) / np.maximum(r, 1e-6) - 1))[:, None]; return v * (1 - t) + (o + (v - o) * 0.80) * t, hidden


def beanie(h, color=(70, 66, 58)):
    o = np.array([0, 1.675, -0.045]); rows = np.radians([0.5, 10, 20, 30, 41, 52, 63, 73, 82, 88]); P, a = h.hood_of(rows, 56, lambda t, q: 0.010 + 0.018 * np.exp(-(t / 0.5) ** 2) + 0.004 * max(0, -np.cos(q)) + 0.0014 * np.sin(q * 9 + 2 * np.sin(q * 3)) * np.sin(t * 2), o)
    P = (P - o) @ rot((1, 0, 0), 9).T + o; top = grid(P, close=True, mat="rib", slot=color, sharp=180); top.uv = np.array([(x * 0.5, y) for x, y in top.uv]); out = [outward(top, o)]
    r = P[-3:]; c = r.mean((0, 1)); cuff = []
    for u, e in ((0, 0.001), (0.02, 0.0062), (0.5, 0.0072), (0.97, 0.0066), (1.02, 0.0)):
        p = r[0] + (r[2] - r[0]) * (0.1 + u * 1.05); cuff.append(p + unit((p - c) * [1, 0, 1]) * e)
    out.append(outward(grid(cuff, close=True, mat="rib", slot=tuple(int(x * 0.94) for x in color), sharp=70), c)); rim = np.array(cuff[-1]); out.append(grid([rim, rim + (c - rim) * [0.05, 0, 0.05] + [0, 0.012, 0]], close=True, mat="rib", slot=color, sharp=80))
    h.rim = rim; h.crown = lambda v: tuck_under(v, rim, o)
    return [head_rigid(c) for c in out]


def glasses(h, r=0.0245, metal=(196, 164, 118)):
    """Thin round metal frames with real lenses."""
    out, rings = [], {}; bridge = h.v[BF[BF >= 0]]; near = bridge[(np.abs(bridge[:, 0]) < 0.006) & (np.abs(bridge[:, 1] - (h.eye["L"][0][1] + 0.002)) < 0.012)]; zb = near[:, 2].min() - 0.003
    for s, S in ((-1, "L"), (1, "R")):
        c0, _ = h.eye[S]; c = np.array([c0[0] * 1.02, c0[1] - 0.003, min(zb - 0.002, c0[2] - 0.026)]); n = unit(np.array([s * 0.07, -0.1, -1.0])); x = unit(np.cross([0, 1, 0], n)); y = np.cross(n, x); a = np.linspace(0, 2 * np.pi, 28, endpoint=False)
        p = c + (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y * 0.96) * r; out.append(tube(p, 0.0010, 6, closed=True, mat="metal", slot=metal, sharp=80)); rings[S] = (c, x, y)
        lens = [c + (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y * 0.96) * r * k + n * 0.0022 * (1 - k * k) for k in (0.02, 0.5, 0.97)]; g = outward(grid(lens, close=True, mat="glass", slot=(235, 240, 240), sharp=180), c - n * 0.1); out.append(g)
        outer = c + np.array([s * r * 0.98, 0.006, 0.0]); ear = np.array([s * 0.074, c0[1] + 0.003, 0.0]); side = [outer, outer + [s * 0.004, 0.0005, 0.004]]
        for z in np.linspace(outer[2] + 0.02, -0.035, 6):
            face = h.out((0, c0[1] + 0.004, z), (s, 0, 0), miss=0.07); side.append(np.array([s * min(max(face, abs(outer[0]) + 0.002) + 0.002, 0.084), c0[1] + 0.004, z]))
        e = side[-1]; side += [e + [0, -0.006, 0.014], e + [-s * 0.002, -0.022, 0.024]]
        out.append(tube(side, 0.0010, 5, mat="metal", slot=metal, sharp=80)); out.append(tube(side[-3:], 0.0017, 6, mat="plastic", slot=(40, 34, 30), sharp=80))
        pad = tube([c + np.array([-s * r * 0.86, -0.006, 0.002]), c + np.array([-s * (r + 0.002), -0.009, 0.010])], 0.0016, 5, mat="glass", slot=(230, 225, 215)); out.append(pad)
    (cl, xl, yl), (cr, xr, yr) = rings["L"], rings["R"]; a, b = cl + [r * 0.93, 0.006, 0], cr + [-r * 0.93, 0.006, 0]; out.append(tube([a, a * 0.7 + b * 0.3 + [0, 0.0035, -0.002], a * 0.3 + b * 0.7 + [0, 0.0035, -0.002], b], 0.0011, 6, mat="metal", slot=metal, sharp=80))
    return [head_rigid(c) for c in out]


def hands(cuff=0.14, glove=None, tone=None):
    """Bare hands with the skin's own texture, or work gloves."""
    ids_ = [B.INDEX[b + S] for b in ("hand", "fingA", "fingB", "thumb", "thumb2", "indexA", "indexB", "forearm", "twist") for S in "LR"]; v = B.REF; m = (B.WEIGHTS[:, ids_].sum(1) > 0.9) & (sleeve_t(v) > 1 - cuff); c = skin_mesh(v, m[BF].all(1))
    c.slot = tone or (255, 255, 255)
    if glove:
        n = weld_normals(c); g = np.sin(c.v[:, 0] * 160) * np.sin(c.v[:, 1] * 170 + c.v[:, 2] * 120); c.v = c.v + n * (0.0026 + 0.0006 * g)[:, None]; c.mat, c.slot = glove; c.uv = np.stack([c.v[:, 0] + c.v[:, 2], c.v[:, 1]], 1)
    return c
