"""Heads: skin, eyes, brows, lashes, hair, glasses, hats. Runs inside Blender."""
import skin as SHEET
from cloth import *  # noqa: F401,F403

SKULL = A3(0, 1.672, -0.05)
FT = B.FTEX[B.FGROUPS == "body"]
BF = B.FACES[B.FGROUPS == "body"]
NECK_HEAD = [B.INDEX["neck"], B.INDEX["head"]]


def skin_uv(uv):
    """MakeHuman's texture coordinates to our own sheet, see skin.py."""
    return SHEET.place(uv)


def beard_mask(v):
    a = np.degrees(np.arctan2(np.abs(v[:, 0]), -(v[:, 2] - SKULL[2]))); y = v[:, 1]
    top = np.interp(a, [0, 14, 30, 48, 66, 84], [1.607, 1.606, 1.594, 1.6, 1.622, 1.648])
    m = smooth(0.004, -0.006, y - top) * smooth(96, 82, a) * smooth(1.505, 1.535, y) * smooth(-0.03, -0.055, v[:, 2])
    return m * smooth(0.7, 1.3, (np.abs(v[:, 0]) / 0.029) ** 2 + ((y - 1.5835) / 0.0085) ** 2)


def hairline(v):
    """Metres above the line where hair begins, all round the head."""
    a = np.degrees(np.arctan2(np.abs(v[:, 0]), -(v[:, 2] - SKULL[2]))); x = v[:, 0]
    # Nobody's hair begins on a drawn line: over the forehead it goes in and out by up to five millimetres, not alike on both sides, and at the temples it goes back.
    wave = (0.0024 * np.sin(x * 135 + 0.8) + 0.0017 * np.sin(x * 330 + 2.1) + 0.0010 * np.sin(x * 760 + 4.0)) * smooth(74, 58, a)
    return v[:, 1] - wave - np.interp(a, [0, 26, 42, 54, 64, 70, 75, 79, 87, 91, 104, 116, 130, 150, 180], [1.719, 1.723, 1.725, 1.715, 1.693, 1.674, 1.652, 1.634, 1.634, 1.652, 1.656, 1.640, 1.603, 1.583, 1.576])


def scalp_mask(v):
    return smooth(-0.006, 0.008, hairline(v))


def skin_mesh(points, sel, tone=(255, 255, 255), shade=None, fine=False):
    """A piece of the base body. fine: every face cut in four and rounded, for what a lens comes close to. carry() takes any array over
    the base's points to this piece."""
    if fine:
        F, over = B.subdivide(BF[sel], len(points)); T, tex = B.subdivide(FT[sel], len(B.VT)); V, W0, U0 = over(points), np.maximum(over(B.WEIGHTS, True), 0), tex(skin_uv(B.VT), True)
    else:
        F, T, V, W0, U0 = BF[sel], FT[sel], points, B.WEIGHTS, skin_uv(B.VT)
    seen, src, corner, F2 = {}, [], [], []
    for q, t in zip(F, T):
        f = []
        for a, b in zip(q, t):
            if a < 0:
                continue
            if (a, b) not in seen:
                seen[(a, b)] = len(src); src.append(a); corner.append(b)
            f.append(seen[(a, b)])
        F2.append(f)
    src = np.array(src); c = Chunk(V[src], F2, U0[corner], mat="skin", slot=tone, w=W0[src] / np.maximum(W0[src].sum(1, keepdims=True), 1e-6), sharp=180); c.src = src; c.carry = (lambda x, sharp=False: over(x, sharp)[src]) if fine else (lambda x, sharp=False: np.asarray(x)[src]); return c


class Head:
    def __init__(self, cfg):
        self.cfg = cfg; self.raw, self.scale = B.head_shape(cfg); self.raw = self.raw + B.units(B.CALM) * self.scale; self.v = B.to_world(self.raw.copy())
        # Every morph as offsets of the whole base mesh, for the skin and for whatever rides on it.
        self.moods = [self.raw + B.units(e) * self.scale for e in B.EXPR.values()]; self.shift = np.array([B.to_world(m.copy()) - self.v for m in self.moods])
        self.bvh = BVHTree.FromPolygons([tuple(p) for p in self.v], [[int(i) for i in f if i >= 0] for f in BF])

    def out(self, origin, d, far=0.35, miss=0.09):
        d = unit(np.asarray(d, float)); o = np.asarray(origin, float); h = self.bvh.ray_cast(Vector(o + d * far), Vector(-d), far); return far - h[3] if h[0] is not None else miss

    def skin(self, neck=1.44, wide=0.125):
        m = (B.REF[:, 1] > neck) & (np.abs(B.REF[:, 0]) < wide) & (B.WEIGHTS[:, NECK_HEAD].sum(1) + (B.REF[:, 1] > neck + 0.03) > 0.02)
        c = skin_mesh(self.v, m[BF].all(1), fine=True); base = c.carry(B.to_world(B._ref.copy())); c.wear = beard_mask(base)
        c.colors = np.repeat(np.array([self.cfg.get("tone", (255.0, 255, 255))], float), len(c.v), 0); hair = smooth(-0.011, 0.015, hairline(base))[:, None] * self.cfg.get("scalp", 0.94)
        # Two centimetres before the line the skin darkens already: roots under it, hairs too short to be drawn.
        c.colors = c.colors * (1 - 0.34 * smooth(-0.020, 0.0, hairline(base))[:, None] * (1 - hair)); c.colors = c.colors * (1 - hair) + np.array([19.0, 16, 15]) * hair
        # The scalp sits a little under its hair, and well under a hat.
        c.v = c.v - unit(c.v - SKULL) * hair * (0.011 if self.cfg.get("hat") else 0.002)
        # Below the hairline at the neck the clippers leave a shadow that thins out downwards. It is drawn like stubble.
        a = np.degrees(np.arctan2(np.abs(base[:, 0]), -(base[:, 2] - SKULL[2]))); nape = smooth(1.553, 1.600, base[:, 1]) * smooth(98, 118, a) + smooth(1.632, 1.668, base[:, 1]) * smooth(70, 78, a) * smooth(104, 94, a); c.wear = np.clip(np.maximum(c.wear * self.cfg.get("beard", 0.7), nape * 0.95), 0, 1)
        # Where lid meets eye it is always wet. Kept in the slot that says how freely cloth creases.
        wet = np.zeros(len(c.v)); [np.maximum(wet, smooth(0.0019, 0.0004, np.abs(np.linalg.norm(c.v - e, axis=1) - r)) * (c.v[:, 2] < e[2] - 0.004), out=wet) for e, r in self.eye.values()]; c.fold = wet * 0.6
        c.morph = np.array([c.carry(self.v + d) for d in self.shift]) - c.carry(self.v); n0 = weld_normals(c); c.morph_normals = np.array([weld_normals(Chunk(c.v + m, c.f, c.uv)) - n0 for m in c.morph]); self.fine = c; return c

    def settle(self, c, clear):
        """Lays brows and beard on the rounded skin, at least `clear` above it, and lets them move exactly as it does. The coarse face under
        it lies up to two millimetres deeper in places, and a brow would sink in as soon as it moved."""
        s = self.fine; n = weld_normals(s); at = np.where(s.v[:, 1] > 1.52)[0]; tree = KDTree(len(at)); [tree.insert(s.v[i], k) for k, i in enumerate(at)]; tree.balance(); w = np.zeros((len(c.v), 6)); near = np.zeros((len(c.v), 6), int)
        for k, p in enumerate(c.v):
            for m, (_, j, d) in enumerate(tree.find_n(Vector(p), 6)):
                near[k, m] = at[j]; w[k, m] = 1 / (d + 0.0008) ** 2
        w /= w.sum(1, keepdims=True); mean = lambda x: (x[near] * w[:, :, None]).sum(1); up = unit(mean(n)); high = ((c.v - mean(s.v)) * up).sum(1); c.v = c.v + up * np.maximum(clear - high, 0)[:, None]; c.morph = np.array([mean(m) for m in s.morph]); c.morph_normals = np.zeros_like(c.morph); return c

    def ride(self, c, src=None):
        """Lets a chunk follow the face: by base vertex, or by the nearest skin."""
        if src is None:
            tree = KDTree(len(self.v[:13380])); [tree.insert(q, i) for i, q in enumerate(self.v[:13380])]; tree.balance(); src = np.array([tree.find(q)[1] for q in c.v])
        c.morph = self.shift[:, src]; n0 = weld_normals(c); c.morph_normals = np.zeros_like(c.morph)
        if c.mat == "skin":
            for i in range(FACES):
                d = Chunk(c.v + c.morph[i], c.f, c.uv); c.morph_normals[i] = weld_normals(d) - n0
        return c

    def teeth(self):
        """Teeth, gums and tongue, in their own colours, darker the deeper they lie. The upper row shows a little under the lip as soon as the
        mouth opens, and the tongue lies in the lower jaw and goes down with it. Their wear says which they are: 1 and 0.5."""
        T, G = B.Clo("teeth", "teeth_base"), B.Clo("tongue", "tongue01"); jaw = list(B.EXPR).index("jaw"); at = lambda a, m: B.to_world(a.fit(m, self.raw)); t, g = at(T, self.raw), at(G, self.raw); tm, gm = [np.array([at(a, m) - v for m in self.moods]) for a, v in ((T, t), (G, g))]
        # Which jaw each point belongs to, by how far it goes down with it.
        low = np.clip(-tm[jaw][:, 1] / 0.012, 0, 1); part = np.arange(len(t))
        for _ in range(60):
            for q in ([int(i) for i in q if i >= 0] for q in T.f):
                part[q] = part[q].min()
        gum = part == np.bincount(part).argmax(); front = ~gum & (t[:, 2] < t[:, 2].min() + 0.012)
        # The edge of the upper lip with the mouth open: the upper end of the largest gap in the middle of the face.
        lips = self.v[:13380] + self.shift[jaw][:13380]; m = lips[(np.abs(lips[:, 0]) < 0.0025) & (lips[:, 2] < t[:, 2].min() + 0.012) & (lips[:, 1] > t[:, 1].min() - 0.03) & (lips[:, 1] < t[:, 1].max() + 0.004)][:, 1]; m = np.sort(m); lip_, below = m[np.argmax(np.diff(m)) + 1], m[np.argmax(np.diff(m))]
        edge = t[front & (low < 0.3)][:, 1].min(); drop = np.clip(edge - (lip_ - 0.0026), -0.001, 0.005); row = front & (low > 0.7); sink = np.clip((t[row] + tm[jaw][row])[:, 1].max() - below - 0.0008, 0.002, 0.012); t = t - np.outer(lerp(drop, sink, low), [0, 1, 0]); bite = t[front & (low > 0.7)]; carried = tm[:, front & (low > 0.7)].mean(1)
        # The tongue: its tip behind the lower teeth, its back where it always was.
        k = smooth(g[:, 2].max() - 0.012, g[:, 2].min() + 0.012, g[:, 2])[:, None]; g = g + k * [0, bite[:, 1].max() - 0.0035 - np.quantile(g[g[:, 2] < g[:, 2].min() + 0.012][:, 1], 0.95), max(0, bite[:, 2].max() + 0.0015 - g[:, 2].min())]; gm = k[None] * carried[:, None, :]
        deep = lambda v: lerp(1.0, 0.04, smooth(t[:, 2].min() + 0.003, t[:, 2].min() + 0.036, v[:, 2]))[:, None]; enamel = lerp(A3(186, 174, 152), A3(160, 138, 108), smooth(0.6, 1.0, np.abs(t[:, 1] - np.where(low > 0.5, bite[:, 1].max(), t[front & (low < 0.3)][:, 1].min())) / 0.0085)[:, None]); furrow = smooth(0.0016, 0.0002, np.abs(g[:, 0]))[:, None]
        dusk = lambda v: deep(v) ** (0.6 * A3(0.72, 1.15, 1.2))  # deep in the mouth what light is left has gone through flesh
        out = []
        # Every tooth is thinned out by itself: at rest the rows overlap, and a point must not learn its way from the other row.
        for f, v, mm, keep, wear, tint, own in ((T.f, t, tm, 0.45, 1.0, np.where(gum[:, None], A3(150, 82, 78), enamel) * dusk(t), part), (G.f, g, gm, 0.5, 0.5, A3(168, 92, 88) * (1 - 0.25 * furrow) * dusk(g), np.zeros(len(g), int))):
            V, F, N = [], [], []; quads = [[int(i) for i in q if i >= 0] for q in f]
            for one in np.unique(own):
                ids_ = np.where(own == one)[0]; back = {int(i): k for k, i in enumerate(ids_)}; me = bpy.data.meshes.new("t"); me.from_pydata([tuple(x) for x in v[ids_]], [], [[back[i] for i in q] for q in quads if own[q[0]] == one]); ob = bpy.data.objects.new("t", me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new("d", "DECIMATE"); m.ratio = keep; ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh(); vv = np.array([x.co for x in em.vertices]); F += [[i + len(V) for i in x.vertices] for x in em.polygons]; bpy.data.objects.remove(ob); V += list(vv); N += [ids_[np.argmin(((v[ids_] - x) ** 2).sum(1))] for x in vv]
            near = np.array(N); c = Chunk(np.array(V), F, np.tile((0.0, 0.78), (len(V), 1)), mat="eye", slot=(92, 82, 66), sharp=60); head_rigid(c); c.colors = tint[near]; c.wear = np.full(len(V), wear); c.morph = mm[:, near]; c.morph_normals = np.zeros_like(c.morph); out.append(c)
        return out

    def eyes(self):
        e = B.to_world(B.Clo("eyes", "high-poly").fit(self.raw)); out = []; self.eye = {}
        for s, S in ((-1, "L"), (1, "R")):
            q = e[np.sign(e[:, 0]) == s]; fit = np.linalg.lstsq(np.c_[2 * q, np.ones(len(q))], (q ** 2).sum(1), rcond=None)[0]; c0 = fit[:3]; r = float(np.sqrt(fit[3] + c0 @ c0)) * 0.972; c0 = c0 + [0, 0, 0.0007]; self.eye[S] = (c0, r); rows = []
            for th in np.radians([0.5, 5, 10, 15, 19.5, 23.5, 27, 30.5, 36, 44, 56, 70, 86]):
                a = np.linspace(0, 2 * np.pi, 40, endpoint=False); rows.append(np.stack([np.cos(a) * np.sin(th), np.sin(a) * np.sin(th), np.full(40, -np.cos(th))], 1))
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
    """Random points on the head, dense where field is high. Returns points and normals.

    Every root is asked by itself how dense the hair is where it stands. The triangles of the head are up to 15 mm wide: asked as a whole they gave a hairline
    with their own edges, and one of them by itself in front of the ear became a floating tuft."""
    g = np.random.default_rng(seed); t = tris_of([[int(i) for i in q if i >= 0] for q in BF]); base = B.to_world(B._ref.copy()); f = field(base); n = normals(h.v, [[int(i) for i in q if i >= 0] for q in BF])
    area = np.linalg.norm(np.cross(h.v[t[:, 1]] - h.v[t[:, 0]], h.v[t[:, 2]] - h.v[t[:, 0]]), axis=1); mid = np.concatenate([base[t], base[t].mean(1)[:, None], (base[t] + base[t[:, [1, 2, 0]]]) / 2], 1); own = len(field(mid[:, 0])) == len(mid)
    high = np.stack([field(mid[:, k]) for k in range(mid.shape[1])], 1).max(1) * 1.15 if own else f[t].mean(1); p = area * np.where(high > least, high, 0); p = p / p.sum()
    if own:
        # A narrow band covers little of its triangles, so it goes on until there are enough.
        got, left = [], count
        for _ in range(60):
            i = g.choice(len(t), count * 4, p=p); w = g.dirichlet((1, 1, 1), len(i)); here = field(np.einsum("ij,ijk->ik", w, base[t[i]])); stay = np.nonzero((here > least) & (g.random(len(i)) * high[i] < here))[0][:left]; got.append((i[stay], w[stay], here[stay])); left -= len(stay)
            if left <= 0:
                break
        i, w, here = (np.concatenate(x) for x in zip(*got))
    else:
        i = g.choice(len(t), count, p=p); w = g.dirichlet((1, 1, 1), count); here = (w * f[t[i]]).sum(1)
    return np.einsum("ij,ijk->ik", w, h.v[t[i]]), unit(np.einsum("ij,ijk->ik", w, n[t[i]])), here, t[i][:, 0], g


def locks(h, field, count, seed, flow, length, width, lift=0.35, gravity=0.35, steps=3, color=(30, 26, 25), keep=None, curl=0.0, columns=(0, 8), least=0.12, clear=0.0015, press=0.7, stray=0.16, wild=0.24):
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
        way = np.array(way); T = unit(np.gradient(way, axis=0)); col = g.integers(*(columns(p) if callable(columns) else columns)); j = len(V); a = (col + 0.03) / 8, (col + 0.97) / 8; tilt = g.normal(0, wild)
        if g.random() < 0.5:
            a = a[::-1]
        for s in range(steps + 1):
            q, hn, _, _ = h.bvh.find_nearest(Vector(way[s])); nn = unit(np.array(hn) * 0.6 + unit(way[s] - SKULL) * 0.4); side = unit(np.cross(T[s], nn)); side = unit(side * np.cos(tilt) + nn * np.sin(tilt)); ww = w * (1 - 0.25 * s / steps) / 2
            for e in (-1, 1):
                V.append(way[s] + side * ww * e); NN.append(unit(nn + side * e * 0.18)); U.append((a[0] if e < 0 else a[1], (0.02 + 0.96 * s / steps) * 0.5)); S.append(src[i])
        F += [[j + s * 2, j + s * 2 + 1, j + s * 2 + 3, j + s * 2 + 2] for s in range(steps)]
    c = Chunk(V, F, U, mat="hair", slot=color, sharp=180); c.normals = np.array(NN); head_rigid(c); shade = g.uniform(0.94, 1.07, len(V) // (2 * steps + 2)).repeat(2 * steps + 2); c.colors = np.clip(np.array(color, float)[None] * shade[:, None], 0, 255); c.src = np.array(S); return c


def off_ear(v):
    """0 on the ear and just above where it begins. Hairs rooted there lay across it. Behind it the hair goes on down to the neck."""
    return 1 - smooth(0.0705, 0.0735, np.abs(v[:, 0])) * smooth(1.684, 1.674, v[:, 1]) * smooth(-0.084, -0.075, v[:, 2]) * smooth(-0.002, -0.013, v[:, 2])


def before_ear(p):
    """1 on the strip in front of the ear and just above it. What grows there hangs straight down and is cut short, or it lies over the ear."""
    return smooth(1.692, 1.676, p[1]) * smooth(-0.112, -0.096, p[2]) * smooth(-0.030, -0.050, p[2])


CROWN = A3(0.012, 1.775, 0.018)
CUTS = {"crop": (0.034, 0.42), "wave": (0.046, 0.34), "swept": (0.052, 0.30)}  # length on top in metres, and how far it stands off


SWEEP = {"crop": 0.35, "wave": -0.8, "swept": 0.9}  # which way the first rows over the forehead lie


def wander(p, size, seed):
    """A slow random number in -1..1 over the head, the same for neighbouring hairs."""
    g = np.random.default_rng(seed); k, a = g.normal(size=(5, 3)), g.uniform(0, 6.28, 5); return float(np.sin((k * p).sum(1) / size + a).mean() * 1.6)


def cropped_hair(h, style, color, count=1500, seed=3, hat=False, bed=False):
    """A short cut of several thousand fine cards in three layers: a dark one on the skin, the cut itself, and loose hairs that break
    the outline. bed: slept on. One side is flat, the crown stands up, tufts go their own way."""
    side = lambda p: smooth(1.755, 1.68, p[1]); o = np.array([0, 1.675, -0.045]); front = lambda p: smooth(-0.02, -0.10, p[2]); top, high = CUTS[style]; back = lambda p: smooth(0.0, 0.06, p[2]) * smooth(1.68, 1.74, p[1]); flat = lambda p: smooth(0.035, 0.075, p[0]) * smooth(1.63, 1.68, p[1]) * smooth(1.765, 1.715, p[1])

    def flow(p, n):
        d = (p - CROWN) * [1.0, 0.6, 1.0]; whorl = np.exp(-(np.linalg.norm(d) / 0.022) ** 2); d = d + np.cross(n, d) * 1.4 * whorl + np.array([0.5, 0, -0.8]) * 0.02 * whorl; d = d / max(np.linalg.norm(d), 0.02)
        # Combed forward in front of the crown. Straight away from it, the two halves of the head parted along a ridge from front to back.
        ahead = smooth(0.012, -0.030, p[2]) * (1 - side(p)); d = d * [1 - 0.72 * ahead, 1, 1] + [0, 0, -0.55 * ahead]; d = d * (1 - 0.75 * side(p)) + [0, -0.10 - 1.25 * side(p), (0.35 * (1 - before_ear(p)) - 0.30 * before_ear(p)) * side(p) * smooth(0.0, -0.06, p[2])]; top_ = front(p) * (1 - side(p))
        if style == "swept":
            d = d + np.array([0.85, 0.1, 0.0]) * top_
        if style == "wave":
            d = d + np.array([-0.5 * np.sign(p[0] + 0.02), 0.05, -0.3]) * top_
        if style == "crop":
            d = d + np.array([0.25, 0.0, -0.2]) * top_
        turn = (wander(p, 0.030, seed) * (0.8 if bed else 0.45) + 0.35 * wander(p, 0.011, seed + 21)) * (1 - 0.6 * side(p)); x = np.cross(n, d); d = d * np.cos(turn) + x * np.sin(turn)
        # All combed forward, the tips of the first rows ended side by side: a fringe cut along a bowl. At the line every lock goes its own way, one down over the forehead, the next to the side or up. All of them up showed the row of roots, which is a line again.
        e = rise(p)
        if e > 0:
            w_ = wander(p, 0.009, seed + 41); d = lerp(d / max(np.linalg.norm(d), 1e-6), unit(np.array([0.75 * SWEEP[style] + 0.55 * w_, -0.12 + 0.60 * wander(p, 0.007, seed + 43), -0.22])), 0.62 * e)
        if bed:
            d = d + np.array([0.0, -0.5, 0.45]) * flat(p) + np.array([0, 0.35, 0.25]) * back(p) * (0.6 + 0.6 * wander(p, 0.02, seed + 5))
        return d
    length = lambda p, k: lerp(top, 0.021, side(p)) * lerp(1, 0.45, smooth(1.690, 1.582, p[1])) * (1 + 0.22 * wander(p, 0.02, seed + 9)) * (1 - 0.45 * before_ear(p)); length = (lambda p, k: 0.017 * lerp(1, 0.6, smooth(1.63, 1.585, p[1]))) if hat else length; width = lambda p: lerp(0.0066, 0.0050, side(p)) * (0.75 if hat else 1)
    # Full only a finger's breadth behind the line. Before it stands a fringe of short, fine, single hairs, further apart towards the skin.
    thick = lambda v: smooth(-0.003, 0.017, hairline(v)) * (1 - 0.55 * ahead_of(v) * smooth(0.020, 0.004, hairline(v))); fringe = lambda v: off_ear(v) * smooth(-0.017, -0.001, hairline(v)) * smooth(0.020, 0.006, hairline(v)); down = lambda v: off_ear(v) * smooth(-0.013, -0.002, hairline(v)) * smooth(0.010, 0.002, hairline(v))
    # The dark layer on the skin begins behind that over the forehead, or its broad cards end in a cut edge like a cap. At the nape it goes down to the line, or the skin shows.
    ahead_of = lambda v: smooth(-0.045, -0.085, v[:, 2])
    below = lambda v: lerp(thick(v) * 0.92 * off_ear(v), smooth(0.006, 0.030, hairline(v)) * 0.92 * off_ear(v), ahead_of(v))
    # At the line a hair is half as long as behind it, and at the forehead it stands up a little, so that one sees where it grows.
    rise = lambda p: smooth(0.024, 0.002, float(hairline(np.asarray(p)[None])[0])) * smooth(-0.045, -0.085, p[2]) * smooth(1.690, 1.708, p[1])
    field = lambda v: (scalp_mask(v) if hat else thick(v)) * 0.92 * off_ear(v) + 0.10 * smooth(1.565, 1.60, v[:, 1]) * smooth(100, 125, np.degrees(np.arctan2(np.abs(v[:, 0]), -(v[:, 2] - SKULL[2])))); keep = None
    if hat and getattr(h, "rim", None) is not None:
        rim = h.rim; ra = np.arctan2(rim[:, 0], -(rim[:, 2] - o[2])); k = np.argsort(ra); keep = lambda p: p[1] < np.interp(np.arctan2(p[0], -(p[2] - o[2])), ra[k], rim[k, 1], period=2 * np.pi) + 0.001

    def lift(p):
        a = lerp(high, 0.10, side(p))
        if bed:
            a = a * (1 - 0.55 * flat(p)) * (1 + 1.1 * max(0, wander(p, 0.024, seed + 2))) + 0.55 * back(p) * max(0, wander(p, 0.02, seed + 5) + 0.35)
        return a * (0.25 if hat else 1 + 0.45 * rise(p))
    # The last locks before the skin are thin ones. A full card there is a dark square from three metres, where its picture has become one grey spot.
    lane = lambda p: (6, 7) if float(hairline(np.asarray(p)[None])[0]) < 0.010 + 0.004 * wander(p, 0.006, seed + 51) else (0, 6)
    dark = tuple(int(c * 0.90) for c in color); curl = 0.9 if style == "wave" else 0.35; n = int(count * (4.6 if hat else 1.9))
    # Together no more cards than the pack keeps near by (31,000 triangles). There were twice as many, every second one was thrown away by chance, and the skin showed in the gaps.
    parts = [locks(h, field if hat else below, int(count * (2.5 if hat else 1.2)), seed + 1, flow, lambda p, k: length(p, k) * 0.62, lambda p: width(p) * 1.55, lift=0.06, gravity=0.3, steps=2, color=dark, keep=keep, columns=lane),
             locks(h, field, n, seed, flow, length if hat else (lambda p, k: length(p, k) * (1 - rise(p) * (0.22 + 0.50 * wander(p, 0.0045, seed + 31)))), width, lift=lift, press=0.95 if not hat else 1.3, gravity=0.42, steps=3, color=color, keep=keep, curl=curl, columns=lane, stray=0.13, wild=0.15)]
    if not hat:
        parts.append(locks(h, field, int(count * 0.5), seed + 3, flow, lambda p, k: length(p, k) * 1.12, lambda p: 0.0070, lift=lambda p: lift(p) * 1.5 + 0.12, press=0.75, gravity=0.38, steps=3, color=color, keep=keep, curl=1.3, columns=(6, 7), stray=0.40))
        soft = tuple(int(c * 1.10 + 4) for c in color); parts.append(locks(h, fringe, count, seed + 17, flow, lambda p, k: 0.0105, lambda p: 0.0050, lift=0.14, gravity=0.35, steps=1, color=soft, keep=keep, curl=0.9, columns=(6, 7), least=0.04, stray=0.36))
        # Before those the finest: single hairs six millimetres long that go every way.
        parts.append(locks(h, down, int(count * 0.9), seed + 23, flow, lambda p, k: 0.0065, lambda p: 0.0036, lift=0.22, gravity=0.25, steps=1, color=tuple(int(c * 1.2 + 8) for c in color), keep=keep, curl=1.2, columns=(7, 8), least=0.04, stray=0.62))
    else:
        # Under a hat only the nape and the strip before the ear are seen. They end in single hairs as well, not in a line.
        for f_, much, long_, wide_, lane, s_ in ((fringe, 1.0, 0.0085, 0.0046, (6, 7), 17), (down, 0.9, 0.0060, 0.0036, (7, 8), 23)):
            parts.append(locks(h, f_, int(count * much), seed + s_, flow, lambda p, k, L=long_: L, lambda p, w=wide_: w, lift=0.12, gravity=0.3, steps=1, color=tuple(int(c * 1.1 + 5) for c in color), keep=keep, columns=lane, least=0.04, stray=0.45))
    # Over the forehead one looks along the hair onto the skin, so it stands closer there.
    if not hat:
        parts.append(locks(h, lambda v: scalp_mask(v) * np.exp(-(np.linalg.norm((v - [0, 1.765, -0.085]) * [0.7, 1, 1], axis=1) / 0.042) ** 2), int(count * 0.6), seed + 13, flow, lambda p, k: top * 0.8, lambda p: 0.0080, lift=lambda p: lift(p) * 1.25 + 0.10, press=0.8, gravity=0.38, steps=3, color=color, curl=curl, columns=(0, 6), least=0.10))
    # Hair combed to one side leaves the corner it is combed away from bare.
    if style == "swept" and not hat:
        parts.append(locks(h, lambda v: scalp_mask(v) * np.exp(-(np.linalg.norm(v - [-0.052, 1.738, -0.105], axis=1) / 0.034) ** 2), int(count * 0.3), seed + 11, flow, lambda p, k: 0.026, lambda p: 0.0085, lift=0.12, gravity=0.3, steps=2, color=dark, columns=(0, 6), least=0.10))
    # The hair turns round the crown. Without more of it there the skin shows.
    if not hat:
        parts.append(locks(h, lambda v: np.exp(-(np.linalg.norm(v - CROWN, axis=1) / 0.03) ** 2), int(count * 0.2), seed + 7, flow, lambda p, k: top * 0.6, lambda p: 0.009, lift=0.10, gravity=0.3, steps=2, color=dark, columns=(0, 6)))
    # Loose ends along the hairline, the neck and in front of the ears.
    edge = lambda v: np.exp(-((scalp_mask(v) - 0.35) / 0.28) ** 2) * off_ear(v); parts.append(locks(h, edge, int(count * (0.7 if hat else 0.45)), seed + 2, flow, lambda p, k: 0.0095 + 0.006 * front(p), lambda p: 0.0055, lift=0.12, gravity=0.35, steps=2 if hat else 1, color=color, keep=keep, columns=(6, 7), least=0.22)); return parts


def brows(h, card, color, seed=21, count=260):
    """Single hairs over a brow card: upwards at the nose, then along the brow, so its edge is made of hairs."""
    q = card.v; x = np.abs(q[:, 0]); at = np.linspace(x.min(), x.max(), 9); mid = np.array([(q[np.abs(x - a) < 0.006][:, 1].max() + q[np.abs(x - a) < 0.006][:, 1].min()) / 2 for a in at]); tall = np.array([np.ptp(q[np.abs(x - a) < 0.006][:, 1]) / 2 for a in at]); lo, hi = x.min() + 0.004, x.max() - 0.005

    def field(_):
        a = np.abs(h.v[:, 0]); return np.exp(-((h.v[:, 1] - np.interp(a, at, mid)) / np.maximum(np.interp(a, at, tall) * 0.42, 0.0018)) ** 2) * smooth(lo - 0.002, lo + 0.003, a) * smooth(hi + 0.002, hi - 0.006, a) * (h.v[:, 2] < -0.09)
    flow = lambda p, n: (lambda u: np.array([np.sign(p[0]) * smooth(0.0, 0.3, u), lerp(1.0, 0.25, smooth(0.05, 0.4, u)) - 0.8 * smooth(0.6, 0.95, u), 0.15]))((abs(p[0]) - lo) / (hi - lo)); return h.settle(locks(h, field, count, seed, flow, lambda p, k: 0.0080, lambda p: 0.0034, lift=0.08, gravity=0.0, steps=2, color=color, columns=(7, 8), least=0.2, clear=0.0008, stray=0.18), 0.0008)


def beard(h, color, count=2600, length=0.0024, seed=9):
    # Two days old: hairs of two millimetres. At four they lay on each other in tufts, and by day the jaw was blotched.
    flow = lambda p, n: np.array([p[0] * 0.5, -1.0, 0.25]); c = locks(h, lambda v: beard_mask(v) ** 1.5, count, seed, flow, lambda p, k: length * (0.6 + 0.6 * k), lambda p: 0.0034, lift=0.45, gravity=0.1, steps=1, color=color, columns=(7, 8), least=0.15, clear=0.0004, stray=0.45); return h.settle(c, 0.0004)


def far_hair(c):
    """The old one-piece shell of hair, for distances where strands are finer than a pixel."""
    c.far = True; return c


def head_rigid(c):
    c.w = np.zeros((len(c.v), len(B.NAMES))); c.w[:, B.INDEX["head"]] = 1; return c


def cap(h, color=(37, 40, 47), layer="indigo", tilt=1):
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
    ids_ = [B.INDEX[b + S] for b in ("hand", "fingA", "fingB", "thumb", "thumb2", "thumb3", "indexA", "indexB", "indexC", "midA", "midB", "midC", "ringA", "ringB", "ringC", "pinkA", "pinkB", "pinkC", "forearm", "twist") for S in "LR"]; v = B.REF; m = (B.WEIGHTS[:, ids_].sum(1) > 0.9) & (sleeve_t(v) > 1 - cuff); c = skin_mesh(v, m[BF].all(1), fine=True)
    c.slot = tone or (255, 255, 255)
    if glove:
        n = weld_normals(c); g = np.sin(c.v[:, 0] * 160) * np.sin(c.v[:, 1] * 170 + c.v[:, 2] * 120); c.v = c.v + n * (0.0026 + 0.0006 * g)[:, None]; c.mat, c.slot = glove; c.uv = np.stack([c.v[:, 0] + c.v[:, 2], c.v[:, 1]], 1)
    return c


def upper_t(v):
    """0 at the shoulder, 1 at the elbow, more beyond it."""
    out = np.zeros(len(v))
    for S in "LR":
        a, b = J["upperarm" + S], J["forearm" + S]; t = (v - a) @ (b - a) / ((b - a) @ (b - a)); e, h = J["forearm" + S], J["hand" + S]; far = (v - e) @ (h - e) / ((h - e) @ (h - e)); m = (v[:, 0] < 0) == (S == "L"); out = np.where(m, np.where(far > 0, 1 + np.maximum(far, 0), t), out)
    return out


def bare_arms(tone, top=0.35):
    """Arms from inside a short sleeve down to the fingertips."""
    v = B.REF; arm = B.WEIGHTS[:, [i for i, n in enumerate(B.NAMES) if n[:-1] in ("upperarm", "rootarm", "forearm", "twist", "hand") or n[:4] in ("fing", "thum", "inde", "midA", "midB", "midC", "ring", "pink")]].sum(1); m = (arm > 0.75) & (np.abs(v[:, 0]) > 0.2) & (upper_t(v) > top); c = skin_mesh(v, m[BF].all(1), tone, fine=True); return c


def bare_feet(tone):
    v = B.REF; m = (v[:, 1] < 0.20) & (np.abs(v[:, 0]) < 0.3); return skin_mesh(v, m[BF].all(1), tone, fine=True)
