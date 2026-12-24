"""The players' truck. Everything a camera three metres away can see, on top of what carbody.py does for any car.
What real ones look like, and what is a guess: pickup.md."""
import math

import bpy
import numpy as np

import atlas
from carbody import Car
from lib import A, Chart, area2, clean, curve, fillet, grow, inside, resample, spline, unit

TAU = 2 * math.pi


def gradnormal(P, out):
    """Normals of a grid of points, on the side of `out`."""
    n = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); n = unit(n)
    return n * np.where((n * A(out)).sum(-1, keepdims=True) < 0, -1, 1)


class Pickup(Car):
    def __init__(self, *a):
        super().__init__(*a); round_box = self.m.box
        def box(c, half, mat, part='body', r=.01, rot=None, taper=None, seg=1, sub=1, puff=0.0, **kw):
            """What is too thin for anyone to see its round edges gets twelve triangles in place of a hundred."""
            if taper or puff or seg > 1 or sub > 1 or r > .0065 or min(half) > .0125 or mat == 'paint': return round_box(c, half, mat, part, r=r, rot=rot, taper=taper, seg=seg, sub=sub, puff=puff, **kw)
            from lib import rotm
            q = A([[-1, -1], [1, -1], [1, 1], [-1, 1]]); P, N = [], []
            for d in range(3):
                for sg in (-1, 1): p = np.empty((4, 3)); p[:, d] = sg; p[:, (d + 1) % 3] = q[:, 0]; p[:, (d + 2) % 3] = q[:, 1]; n = np.zeros((4, 3)); n[:, d] = sg; P.append(p); N.append(n)
            P, N = np.vstack(P) * A(half), np.vstack(N); uv = P[:, [0, 1]] + P[:, 2:]; M = np.eye(3) if rot is None else rotm(rot)
            self.m.add(P @ M.T + A(c), N @ M.T, [[k * 4 + a, k * 4 + b, k * 4 + e] for k in range(6) for a, b, e in ((0, 1, 2), (0, 2, 3))], mat, part, uv, **kw)
        self.m.box = box

    # ------------------------------------------------ tools
    def surf(self, P, out, mat, part='body', **kw): P = A(P); self.m.grid(P, gradnormal(P, out), mat, part, **kw)

    def ink(self, name, dx, dy, n):
        """One solid colour of the atlas, for things whose colour no material has."""
        r = atlas.sticker(name); return np.tile([r[0] + (r[2] - r[0]) * dx, r[1] + (r[3] - r[1]) * dy], (n, 1))

    def inked(self, k, name, dx, dy):
        """Everything added since chunk k takes that colour."""
        for c in self.m.chunks[k:]: c['mat'] = 'decal'; c['uv'] = self.ink(name, dx, dy, len(c['pos']))

    def dent(self, parts, c, r, push, mats=None):
        """Pushes the sheet metal in around a point. push is a vector, r how far the bruise reaches."""
        c, push = A(c), A(push)
        for k in self.m.chunks:
            if k['part'] not in parts or mats and k['mat'] not in mats: continue
            q = k['pos'] - c; t = np.linalg.norm(q, axis=1) / r; w = t < 1
            if not w.any(): continue
            f = np.where(w, (1 - np.minimum(t, 1) ** 2) ** 2, 0)
            slope = np.where(w, 4 * t * (1 - np.minimum(t, 1) ** 2) / r, 0)[:, None] * (k['nrm'] @ push)[:, None]
            k['nrm'] = unit(k['nrm'] + q / np.maximum(t * r, 1e-6)[:, None] * slope); k['pos'] = k['pos'] + push * f[:, None]

    def wear(self, P, name, part='body', off=.0022, keep=None, surf=None, detail=2, flipu=False, flipv=False):
        """A worn patch that follows the surface: P is a grid of points on it, first axis along the picture, second down."""
        P = A(P); a, b = P.shape[:2]; n = (surf or self.s).normal(P.reshape(-1, 3)); u0, v0, u1, v1 = atlas.wear(name); e = 1.5 / 2048
        u, v = np.meshgrid(np.linspace(0, 1, a), np.linspace(0, 1, b), indexing='ij'); u = 1 - u if flipu else u; v = 1 - v if flipv else v
        uv = np.stack([u0 + e + (u1 - u0 - 2 * e) * u, v0 + e + (v1 - v0 - 2 * e) * v], -1).reshape(-1, 2)
        i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); q = lambda x, y: x * b + y
        T = np.vstack([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]])
        if keep is not None: T = T[keep(P.reshape(-1, 3))[T].all(1)]
        self.m.add(P.reshape(-1, 3) + n * off, n, T, 'decal', part, uv, detail=detail)

    def sidegrid(self, z, y, sx=1): return self.s.side([(a, b) for a in z for b in y]).reshape(len(z), len(y), 3) * [sx, 1, 1]
    def topgrid(self, x, z): return self.s.top([(a, b) for a in x for b in z]).reshape(len(x), len(z), 3)

    def polar(self, ax, a0, a1, r0, r1, n, k, sx=1):
        """Round a wheel arch: angle from straight back over the top, then outward."""
        t = np.radians(np.linspace(a0, a1, n)); r = np.linspace(r0, r1, k); p = 2 / self.S['archp']; c, s = np.cos(t), np.sin(t)
        c, s = np.sign(c) * np.abs(c) ** p, np.sign(s) * np.abs(s) ** p
        q = np.stack([ax + c[:, None] * r, self.S['tyre'] + s[:, None] * r], -1)
        return self.s.side(q.reshape(-1, 2)).reshape(n, k, 3) * [sx, 1, 1]

    def text(self, words, height, depth):
        """Letters as solid meshes, centred, in x and y, rising in z."""
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = words; cu.size = 1; cu.extrude = depth / 2; cu.resolution_u = 2; cu.space_character = 1.18
        cu.align_x = 'CENTER'; o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o)
        me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
        v = A([tuple(p.co) for p in me.vertices]); f = np.array([tuple(t.vertices) for t in me.loop_triangles]); bpy.data.objects.remove(o); bpy.data.curves.remove(cu)
        k = height / (v[:, 1].max() - v[:, 1].min()); v[:, :2] *= k; v[:, 1] -= (v[:, 1].max() + v[:, 1].min()) / 2; v[:, 2] += depth / 2
        p = v[f].reshape(-1, 3); n = unit(np.cross(p[1::3] - p[::3], p[2::3] - p[::3])); keep = n[:, 2] > -.5  # nobody sees the backs
        return p.reshape(-1, 3, 3)[keep].reshape(-1, 3), np.repeat(n[keep], 3, 0)

    def emboss(self, words, c, right, up, height, depth, mat, part, detail=1):
        r, u = unit(A(right)), unit(A(up)); n = np.cross(r, u); p, m = self.text(words, height, depth); M = np.stack([r, u, n])
        self.m.add(p @ M + A(c), m @ M, np.arange(len(p)).reshape(-1, 3), mat, part, detail=detail)

    def ribbon(self, path, width, up, name='WEB', part='body', detail=2):
        """Webbing: a strap along a path, its picture running with it."""
        p = resample(A(path), .06); t = unit(np.gradient(p, axis=0)); u = np.broadcast_to(A(up), p.shape); u = unit(u - t * (u * t).sum(1, keepdims=True)); s = np.cross(t, u) * width / 2
        u0, v0, u1, v1 = atlas.wear(name); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; w = np.abs((L / (width * 2)) % 2 - 1) * .94 + .03
        for side in (1, -1): self.m.grid(np.stack([p - s, p + s], 1) + u[:, None] * .0008 * side, np.repeat(u[:, None] * side, 2, 1), 'decal', part, uv=np.stack([np.repeat((u0 + (u1 - u0) * w)[:, None], 2, 1), np.tile([v0 + .001, v1 - .001], (len(p), 1))], -1), detail=detail)

    def lens(self, grid, mat, part, ribs, amp=.32, mirror=True, off=0.0, edge=0.0, normal=None):
        """Moulded glass: ribs in the normals, so the lamp behind it breaks up. grid(u, v) gives points for u, v in 0..1."""
        n = ribs * 2 + 1; u, v = np.meshgrid(np.linspace(0, 1, n), [0, .5, 1], indexing='ij'); P = grid(u.ravel(), v.ravel()).reshape(n, 3, 3)
        N = normal(P.reshape(-1, 3)).reshape(P.shape) if normal else gradnormal(P, [0, 0, 1]); t = unit(np.gradient(P, axis=0))
        N2 = unit(N + t * (amp * np.where(np.arange(n) % 2, 1, -1))[:, None, None])
        self.m.grid(P + N * off, N2, mat, part, mirror=mirror, detail=0, edge=np.full(n * 3, edge))

    def shards(self, rim, n, mat, part):
        """What stays in the frame when the glass is gone. Hidden by it until then."""
        rng = np.random.default_rng(int(abs(rim[0]).sum() * 1e4)); c = rim.mean(0); k = len(rim); V, T = [], []
        for i in range(k):
            if rng.random() < .45: continue
            a, b = rim[i], rim[(i + 1) % k]; d = (c - (a + b) / 2) * rng.uniform(.12, .5); b_ = len(V); V += [a, b, (a + b) / 2 + d + (b - a) * rng.uniform(-.4, .4)]; T.append([b_, b_ + 1, b_ + 2])
        if V: N = np.tile(unit(A(n).mean(0)), (len(V), 1)); self.m.add(A(V) - N * .007, N, T, mat, part, mirror=True, detail=2)

    def reflector(self, c, w, h, deep, face, part, mirror=True, n=9, mat='reflector'):
        """A pressed bowl with a rectangular mouth. face is where it looks: -1 forward, 1 back."""
        u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing='ij'); d = deep * (1 - .42 * u ** 2 - .42 * v ** 2)
        P = np.stack([c[0] + u * w, c[1] + v * h, c[2] - face * d], -1); N = gradnormal(P, [0, 0, face]); self.m.grid(P, N, mat, part, mirror=mirror, detail=1)
        for a, b, o in (((-1, -1), (1, -1), (0, 1, 0)), ((-1, 1), (1, 1), (0, -1, 0)), ((-1, -1), (-1, 1), (1, 0, 0)), ((1, -1), (1, 1), (-1, 0, 0))):  # walls from the bowl to the glass
            t = np.linspace(0, 1, n)[:, None]; q = A(a) + (A(b) - A(a)) * t; dd = deep * (1 - .42 * q[:, 0] ** 2 - .42 * q[:, 1] ** 2)
            W = np.stack([np.c_[c[0] + q[:, 0] * w, c[1] + q[:, 1] * h, np.full(n, c[2])], np.c_[c[0] + q[:, 0] * w, c[1] + q[:, 1] * h, c[2] - face * dd]], 1)
            self.m.grid(W, np.tile(A(o, ), (n, 2, 1)), mat, part, mirror=mirror, detail=1)

    def bulb(self, c, face, r, mat, part, edge=0.0, mirror=True, shield=False):
        c = A(c); k = len(self.m.chunks)
        self.m.lathe(c, [0, 0, face], [(r * .8, 0), (r, r * .8), (r, r * 2.6), (r * .6, r * 3.3), (0, r * 3.5)], mat, part, seg=10, mirror=mirror, detail=0)
        for q in self.m.chunks[k:]: q['edge'][:] = edge
        self.m.lathe(c, [0, 0, face], [(r * 1.5, -.012), (r * 1.4, .003), (r * .8, .003)], 'steel', part, seg=10, mirror=mirror, detail=2)
        if shield: self.m.lathe(c + A([0, 0, face * r * 2.9]), [0, 0, face], [(r * 1.25, 0), (r * 1.2, r * .9), (0, r * 1.1)], 'chrome', part, seg=10, mirror=mirror, detail=2)

    # ------------------------------------------------ nose
    def lamp(self, chart, uv, part, lens, bulbs, *a, **k):
        if chart.kind != 'cylF': return super().lamp(chart, uv, part, lens, bulbs, *a, **k)
        m, s = self.m, self.s; uv = clean(uv); lo, hi = uv.min(0), uv.max(0); P = chart.fwd(uv); q0, q1 = P.min(0), P.max(0); zf = P[:, 2].min()
        pane = m.part('glassHeadFR', (.72, .888, -3.0), (0, 1, 0), 'body', kind='glass')  # breaks like a window: paneAt() finds it round this point, half a metre before the lamp, so that only a hit on the lamp counts
        span = lambda u, v: chart.fwd(np.c_[lo[0] + .008 + (hi[0] - lo[0] - .016) * u, lo[1] + .006 + (hi[1] - lo[1] - .012) * v])
        nn = s.normal(P); m.sweep(P - nn * .004, [(-.008, -.01), (.004, -.01), (.004, .006), (-.002, .009), (-.008, .006)], 'chrome' if lens == 'lensClear' else 'trim', part, up=nn, closed=True, mirror=True, detail=1)
        if lens == 'lensClear':
            # Two bowls in one housing: dipped beam outside with its cap, high beam inside, the wall between them.
            zb = q0[2] + .016; mid = q0[0] + (q1[0] - q0[0]) * .5; cy = (q0[1] + q1[1]) / 2; h = (q1[1] - q0[1]) / 2 - .012
            for x0, x1, high in ((q0[0] + .012, mid - .004, 1), (mid + .004, q1[0] - .012, 0)):
                c = [(x0 + x1) / 2, cy, zb]; self.reflector(c, (x1 - x0) / 2, h, .095, -1, pane); self.reflector([c[0], cy, zb + .004], (x1 - x0) / 2 + .003, h + .003, .1, -1, part, n=4, mat='under'); self.bulb([c[0], cy, zb + .078], -1, .0115, 'bulbHead', pane, float(high), shield=not high)
            m.box([mid, cy, zb + .03], [.005, h, .034], 'reflector', part, r=.003, mirror=True, detail=1)
            self.lens(span, lens, pane, 17, normal=s.normal, off=-.001)
            # A seam in the glass between the two and a moulded frame, as on real sealed units.
            u = np.linspace(0, 1, 7); q = span(np.full(7, .5), u); m.sweep(q + s.normal(q) * .001, [(-.0035, -.002), (.0035, -.002), (.0025, .003), (-.0025, .003)], 'trim', pane, up=s.normal(q), mirror=True, detail=2)
            self.shards(P, nn, 'lensClear', part)
        else:
            c = P.mean(0); m.add(np.vstack([P - nn * .045, c - nn.mean(0) * .06]), np.tile(unit(nn.mean(0)), (len(P) + 1, 1)), [(i, (i + 1) % len(P), len(P)) for i in range(len(P))], 'reflector', part, mirror=True, detail=1)
            m.grid(np.stack([P - nn * .003, P - nn * .045], 1), np.stack([unit(c - P)] * 2, 1), 'reflector', part, closeu=True, mirror=True, detail=1)
            self.bulb(c - nn.mean(0) * .05, -1, .011, 'bulbTurn', pane); self.shards(P, nn, 'lensAmber', part); self.lens(span, lens, pane, 8, normal=s.normal, off=-.001)

    def grille(self, ch, uv, part, bars):
        m, s = self.m, self.s; P = ch.fwd(clean(uv)); lo, hi = P.min(0), P.max(0); zf = P[:, 2].min(); w, cy, h = hi[0], (lo[1] + hi[1]) / 2, (hi[1] - lo[1]) / 2
        if h < .05:  # the slot in the valance
            m.box([0, cy, zf + .06], [w, h, .004], 'under', part, r=.002, detail=1)
            for x in np.linspace(-w + .05, w - .05, 9): m.box([x, cy, zf + .02], [.006, h, .012], 'trim', part, r=.003, detail=1)
            return
        # radiator far behind, its fins as a dark weave, then the bars in the light
        m.box([0, cy, zf + .13], [w, h, .006], 'under', part, r=.002, detail=0)
        for y in np.linspace(cy - h + .02, cy + h - .02, 9): m.box([0, y, zf + .118], [w - .02, .003, .004], 'iron', part, r=.001, detail=2)
        for sy in (-1, 1): m.box([0, cy + sy * (h - .002), zf + .06], [w, .004, .07], 'trim', part, r=.002, detail=1)
        for sx in (-1, 1): m.box([sx * (w - .002), cy, zf + .06], [.004, h, .07], 'trim', part, r=.002, detail=1)
        nn = s.normal(P); m.sweep(P + nn * .003, [(-.016, -.012), (.006, -.012), (.008, .004), (.0, .013), (-.012, .008), (-.018, -.004)], 'chrome', part, up=nn, closed=True, detail=0)
        rows = np.linspace(cy - h, cy + h, 8)[1:-1]; blade = [(-.011, -.03), (.011, -.03), (.007, .002), (.001, .005), (-.007, .002)]
        for i, y in enumerate(rows):
            if i in (2, 3): continue
            gone = (.1, .27) if i == 1 else None  # one blade lost its middle to somebody's knee
            for a, b in (((-w + .004, gone[0]), (gone[1], w - .004)) if gone else ((-w + .004, w - .004),)):
                x = np.linspace(a, b, 8); m.sweep(np.c_[x, np.full(8, y), zf + .02 + .02 * (x / w) ** 2], blade, 'trim', part, up=(0, 0, -1), detail=1)
        for x in np.linspace(-w, w, 11)[1:-1]: m.box([x, cy, zf + .042], [.004, h, .012], 'trim', part, r=.002, detail=1)
        y = (rows[2] + rows[3]) / 2; x = np.linspace(-w + .002, w - .002, 12)  # the wide bar with the maker's name, small
        m.sweep(np.c_[x, np.full(12, y), zf + .012 + .012 * (x / w) ** 2], [(-.024, -.03), (.024, -.03), (.024, -.004), (.018, .004), (-.018, .004), (-.024, -.004)], 'chrome', part, up=(0, 0, -1), detail=1)
        m.box([0, y, zf + .004], [.15, .0165, .005], 'trim', part, r=.004, seg=2, detail=1)
        self.emboss('CHEVROLOT', [0, y, zf - .001], [-1, 0, 0], [0, 1, 0], .017, .003, 'alu', part, detail=2)

    def bumper(self, end, y0, y1, prof, ar):
        super().bumper(end, y0, y1, prof, ar); m = self.m; next(p for p in m.parts if p['name'] == 'bumper' + end)['pivot'] = [.62 if end == 'F' else -.62, round((y0 + y1) / 2, 3), round(float(self.bz[end][1]), 3)]  # one bracket holds when the other lets go
        bs, z0 = self.bz[end]; pn = 'bumper' + end; yc = (y0 + y1) / 2
        if end == 'F':
            m.box([0, y1 - .004, z0 + .05], [.8, .006, .05], 'trim', pn, r=.005, detail=1)
            m.box([0, yc, z0 + .1], [.72, .07, .02], 'under', pn, r=.01, detail=1)
            for sx in (-1, 1):  # tow hooks, brackets
                m.tube([(sx * .43, y0 - .03, z0 + .16), (sx * .43, y0 - .045, z0 + .03), (sx * .43, y0 - .02, z0 - .012), (sx * .43, y0 + .012, z0 + .004), (sx * .43, y0 - .002, z0 + .035)], .011, 'iron', seg=7, step=.03, detail=1)
                m.box([sx * .43, y0 + .02, z0 + .16], [.03, .05, .1], 'iron', r=.008, detail=1)
            m.box([0, y0 - .06, z0 + .1], [.74, .055, .008], 'trim', r=.006, taper=lambda p: p + np.c_[p[:, 0] * 0, p[:, 0] * 0, .12 * (p[:, 0] / .74) ** 2], sub=6, detail=1)
        else:
            m.box([0, y1 - .006, z0 - .062], [.86, .006, .05], 'trim', pn, r=.004, detail=1)
            for sx in (-1, 1):
                for k in range(5): m.box([sx * .5, y1 + .003, z0 - .1 + k * .018], [.27, .003, .005], 'rubber', pn, r=.002, detail=1)
                m.box([sx * .43, y0 + .04, z0 - .14], [.028, .045, .12], 'iron', r=.008, detail=1)
            # receiver under it, ball on it, chain loops, the plug for the trailer's lights
            m.box([0, y0 - .012, z0 - .1], [.42, .026, .026], 'iron', r=.008, detail=1); m.box([0, y0 - .012, z0 - .06], [.033, .033, .075], 'iron', r=.006, detail=1)
            m.box([0, y0 - .012, z0 + .0145], [.024, .024, .002], 'under', r=.001, detail=1)
            for sx in (-1, 1): m.tube([(sx * .07, y0 - .02, z0 - .02), (sx * .1, y0 - .03, z0 + .01), (sx * .13, y0 - .02, z0 - .02)], .006, 'iron', seg=6, step=.03, detail=2)
            m.lathe([0, y1, z0 - .06], [0, 1, 0], [(.028, 0), (.028, .008), (.013, .012), (.012, .03), (.018, .036), (.0245, .05), (.0245, .058), (.017, .07), (0, .074)], 'steel', pn, seg=14, detail=1)
            m.cyl([.2, y0 - .015, z0 - .06], [.2, y0 - .015, z0 + .0], .022, 'trim', seg=10, detail=2)
            for sx in (-1, 1): m.box([sx * .115, yc + .072, z0 + .006], [.03, .01, .01], 'trim', pn, r=.004, detail=2)

    def plate(self, end, y0, y1, part):
        """Nobody has straightened them for years: the front one hangs on one screw."""
        m = self.m; f = -1 if end == 'F' else 1; surf = self.bz[end][0]; yc = self.S['plateF'] if f < 0 else (y0 + y1) / 2 - .004
        roll = -.2 if f < 0 else .055; q = (surf.front if f < 0 else surf.rear)([(0, yc)])[0] + A([0, 0, f * .012]); r0, u0 = A([f, 0, 0.]), A([0, 1., 0])
        r = r0 * math.cos(roll) + u0 * math.sin(roll); u = u0 * math.cos(roll) - r0 * math.sin(roll); piv = q + r0 * -.115 + u0 * .06; c = piv + r * .115 - u * .06; n = np.cross(r, u)
        m.box(q, [.165, .085, .005], 'trim', part, r=.004, detail=2)
        N = 9; a, b = np.meshgrid(np.linspace(-1, 1, N), np.linspace(-1, 1, 5), indexing='ij'); bend = .012 * np.maximum(a - .35, 0) ** 2 * (1 - b) * 1.6 + .0015 * np.sin(a * 5 + b * 2)  # a corner folded by a tow hook
        P = c + a[..., None] * r * .1525 + b[..., None] * u * .0762 + (n * (.0115 + bend[..., None])); u0_, v0_, u1_, v1_ = atlas.PLATE
        UV = np.stack([u0_ + (u1_ - u0_) * (a + 1) / 2, v1_ + (v0_ - v1_) * (b + 1) / 2], -1); m.grid(P, gradnormal(P, n), 'decal', part, uv=UV, detail=1); m.grid(P - n * .004, -gradnormal(P, n), 'steel', part, detail=2)
        for sx in ((-1,) if f < 0 else (-1, 1)): m.lathe(c + r * .115 * sx + u * .06 + n * .0125, n, [(.008, 0), (.007, .004), (0, .005)], 'steel', part, seg=8, detail=2)

    # ------------------------------------------------ doors
    def doorholes(self, tag, z0, z1):
        z, y = z1 - .15, self.S['handleY']; self.cup = fillet([(z - .095, y - .034), (z + .095, y - .034), (z + .095, y + .034), (z - .095, y + .034)], .014, .02)
        return [self.s.side(self.cup)]

    def doorkit(self, nm, tag, o, z0, z1, w):
        S, m, s = self.S, self.m, self.s; belt, yrk = S['belt'], S['rocker']; kw = dict(mirror=True)
        P = s.side(self.cup); n = s.normal(P); c = P.mean(0); k = len(P)
        m.sweep(P + n * .001, [(-.006, -.004), (.004, -.004), (.003, .003), (-.004, .003)], 'trim', nm, up=n, closed=True, detail=1, **kw)
        back = P * [0, 1, 1] + [c[0] - .034, 0, 0]; back = back.mean(0) + (back - back.mean(0)) * .93
        m.grid(np.stack([P, back], 1), np.stack([unit((c - P) * [0, 1, 1])] * 2, 1), 'trim', nm, closeu=True, detail=1, **kw)
        m.add(np.vstack([back, back.mean(0)]), np.tile([1., 0, 0], (k + 1, 1)), [(i, (i + 1) % k, k) for i in range(k)], 'under', nm, detail=1, **kw)
        m.box([c[0] - .008, c[1] + .006, c[2] - .022], [.006, .02, .062], 'chrome', nm, r=.005, seg=2, rot=(0, 0, -.22), detail=1, **kw)  # the paddle
        m.lathe([c[0] - .03, c[1], c[2] + .07], [1, 0, 0], [(.015, 0), (.015, .026), (.0115, .03), (0, .03)], 'chrome', nm, seg=12, detail=2, **kw); m.box([c[0] + .0005, c[1], c[2] + .07], [.0008, .006, .0014], 'under', nm, r=.0005, detail=2, **kw)
        # rubber in the gap, hinges at the front edge, the striker at the back
        L = s.side(self.even(clean(o), .12)); ln = s.normal(L); m.sweep(L - ln * .013, [(-.009, -.006), (.009, -.006), (.007, .004), (-.007, .004)], 'rubber', up=ln, closed=True, detail=1, **kw)
        for y in (yrk + .13, belt - .13):
            x = float(s.side([(z0, y)])[0][0]) - .045
            m.box([x, y, z0 + .03], [.012, .035, .035], 'paint', nm, r=.004, detail=2, **kw); m.cyl([x + .012, y - .045, z0 + .012], [x + .012, y + .045, z0 + .012], .009, 'steel', nm, seg=7, detail=2, **kw)
            m.box([x, y, z0 - .025], [.012, .03, .03], 'paint', r=.004, detail=2, **kw)
        x = float(s.side([(z1, .92)])[0][0]) - .05; m.box([x, .92, z1 + .006], [.02, .025, .004], 'steel', r=.002, detail=2, **kw); m.cyl([x, .92, z1 - .002], [x, .92, z1 - .03], .007, 'chrome', seg=7, detail=2, **kw)
        # inside: armrest, cloth, pull, winder, speaker, a pocket stuffed with paper
        xi = float(s.side([(z1 - .3, .85)])[0][0]) - .085; ym = .88; zm = (z0 + z1) / 2
        m.box([xi - .025, ym, zm + .12], [.032, .024, .2], 'plastic', nm, r=.02, seg=2, detail=2, **kw); m.box([xi + .004, ym + .09, zm + .04], [.008, .055, .36], 'cloth', nm, r=.007, detail=2, **kw)
        m.box([xi - .004, ym + .1, z0 + .42], [.01, .012, .045], 'chrome', nm, r=.006, detail=2, **kw)
        m.box([xi - .012, yrk + .14, zm - .1], [.022, .06, .26], 'plastic', nm, r=.012, detail=2, **kw); m.box([xi - .012, yrk + .2, zm - .16], [.006, .05, .11], 'headliner', nm, r=.003, rot=(.1, 0, 0), detail=2, **kw)
        q = A([xi - .012, ym - .03, z0 + .34]); m.lathe(q, [-1, 0, 0], [(.024, 0), (.022, .012), (0, .014)], 'chrome', nm, seg=10, detail=2, **kw); m.tube([q + [-.012, 0, 0], q + [-.022, -.05, .06], q + [-.022, -.06, .1]], .006, 'chrome', nm, seg=6, detail=2, **kw); m.cyl(q + [-.02, -.06, .1], q + [-.052, -.06, .1], .011, 'plastic', nm, seg=8, detail=2, **kw)
        m.lathe([xi - .004, yrk + .17, z0 + .19], [-1, 0, 0], [(.07, 0), (.068, .008), (.05, .004), (0, .002)], 'trim', nm, seg=16, detail=2, **kw)

    # ------------------------------------------------ behind the cab
    def bedpart(self, Bcurve, bltop, y0b, xb, ch, arR):
        S, m, s = self.S, self.m, self.s; mirr = lambda q: q * [-1, 1, 1]; y0, y1 = S['bumpR']; z0, z1 = S['bed']; rail = S['railY']; ft = S['floorBed']; bp = 'body'
        rc = Chart(s, 'rear', self.zin); hw = np.vstack([bltop, Bcurve]); wt = float(bltop[0][1]) - .062
        win = s.rear(fillet([(-.69, y0b + .035), (.69, y0b + .035), (.605, wt), (-.605, wt)], .05), self.zin)
        m.panel(rc, np.vstack([mirr(hw)[1:], hw[::-1]]), 'paint', bp, holes=[win], gap=.0005, grid=.1, hole_lip=.03)
        m.panel(rc, np.vstack([mirr(hw)[1:], hw[::-1]]), 'headliner', bp, holes=[win], gap=.004, grid=.3, off=-.032, lip=0, flip=True, refine=1, detail=1)
        self.glass('glassBL', rc, win, None, trim=True); wn = s.normal(win); m.sweep(win + wn * .002, [(-.012, -.006), (.012, -.006), (.007, .007), (-.007, .007)], 'rubber', bp, up=wn, closed=True, detail=1)
        for x in (-.235, .235): q = s.rear([(x, y0b + .045), (x, (y0b + wt) / 2), (x, wt - .008)], self.zin); m.sweep(q + s.normal(q) * .001, [(-.008, -.012), (.008, -.012), (.006, .004), (-.006, .004)], 'trim', bp, up=s.normal(q), detail=1)  # the sliding middle pane
        q = s.rear([(.215, 1.4)], self.zin)[0]; m.box(q + [0, 0, -.012], [.008, .022, .006], 'trim', bp, r=.004, detail=2)
        zc = S['cabEnd']; xw = float(s.side([(zc, .8)])[0][0]) - .004
        m.box([0, (y0b + S['botY']) / 2, zc - .025], [xw - .02, (y0b - S['botY']) / 2 - .02, .022], 'paint', bp, r=.006)
        # third brake lamp, let into the back edge of the roof
        q = s.rear([(0, wt + .036)], self.zin)[0]; m.box(q + [0, 0, .004], [.135, .017, .012], 'trim', bp, r=.006, seg=2, detail=1); m.box(q + [0, 0, .0135], [.1, .0095, .004], 'reflector', bp, r=.002, detail=2)
        self.lens(lambda u, v: np.c_[q[0] - .1 + .2 * u, q[1] - .01 + .02 * v, np.full(len(u), q[2] + .021)], 'lensRed', bp, 12, mirror=False, edge=1.0); self.bulb([q[0], q[1], q[2] + .0136], 1, .003, 'bulbTail', bp, 1.0, mirror=False)
        # outer box side, cut away at the back corner for the lamps
        zt = z1 - .005; ly0, ly1, lz = .735, 1.055, zt - .125; arc = self.arch(S['axR'], S['botY'] + .06, S['botY'] + .06); zl = np.linspace(z0, zt, 30); sc = self.C['section']
        loop = np.vstack([self.sv([(z0, S['botY'] + .06), (z0, rail - .05)]), s.side(np.c_[zl, np.full(30, rail - .045)]), self.sv([(zt, rail - .05), (zt, ly1), (lz, ly1), (lz, ly0), (zt, ly0), (zt, S['botY'] + .1), tuple(arc[0])]), s.side(arc), self.sv([tuple(arc[-1]), (z0, S['botY'] + .06)])[1:-1]])
        m.part('bedSide', (0, .8, 1.8)); m.panel(sc, loop, 'paint', bp, gap=.001, grid=.07, mirror=True, lip=.05)
        xo = float(s.side([(1.9, rail - .045)])[0][0]) - .012; xl = float(s.side([(zt - .05, .9)])[0][0]); xg = xo - .1
        self.taillamp(xg + .008, xl, zt, lz, ly0, ly1); self.S['seamR'] = zt - .02
        for y_, h_ in ((rail - .012 + ly1, rail - .012 - ly1), (ly0 + S['botY'] + .1, ly0 - S['botY'] - .1)): m.box([(xg + xo) / 2, y_ / 2, zt - .012], [(xo - xg) / 2, h_ / 2, .012], 'paint', bp, r=.006, seg=2, mirror=True, detail=1)
        # rails under a plastic cap that has gone grey, with its stake pockets
        m.box([xo - .037, rail - .026, (z0 + zt) / 2], [.05, .027, (zt - z0) / 2], 'paint', bp, r=.018, seg=3, sub=4, mirror=True)
        zz = np.linspace(z0 + .012, zt - .012, 14); m.sweep(np.c_[np.full(14, xo - .043), np.full(14, rail), zz], [(-.046, -.03), (-.046, .003), (-.04, .008), (.034, .008), (.042, .002), (.044, -.014), (.038, -.016)], 'trim', bp, up=(0, 1, 0), mirror=True, detail=1)
        for z in (z0 + .3, 1.67, zt - .22): m.box([xo - .044, rail + .0082, z], [.02, .0012, .036], 'under', bp, r=.001, mirror=True, detail=2)
        # the liner: ribbed walls, tubs, a ribbed floor that stays flat to a boot
        xi = xo - .092; n = 34; zz = np.linspace(z0 + .01, zt - .036, n); rib = np.where(np.arange(n) % 4 < 2, 0, .008)
        self.surf(np.stack([np.c_[np.full(n, xi) - rib, np.full(n, y), zz] for y in np.linspace(ft, rail + .002, 3)], 1), [-1, 0, 0], 'plastic', bp, mirror=True)
        ax = S['axR']; m.box([xi - .105, ft + .1, ax], [.115, .13, .43], 'plastic', bp, r=.06, seg=3, sub=2, mirror=True)
        k = 14; w = np.linspace(-xi, xi, k * 4 + 1); h = np.where((np.arange(k * 4 + 1) % 4) < 2, .7, .692); zz = np.linspace(z0 + .01, zt - .035, 6)
        self.surf(np.stack([np.c_[w, h, np.full(len(w), z)] for z in zz], 1), [0, 1, 0], 'plastic', bp); m.box([0, ft - .03, (z0 + zt) / 2], [xi, .02, (zt - z0) / 2 - .02], 'under', bp, r=.004, detail=0)
        m.box([0, (rail + ft) / 2, z0 + .012], [xi, (rail - ft) / 2, .012], 'plastic', bp, r=.004, sub=2)
        for sx in (-1, 1): m.lathe([sx * .7, .7, z0 + .3], [0, 1, 0], [(.03, 0), (.028, .003), (.02, .001), (0, .001)], 'steel', bp, seg=10, detail=2)
        self.gate(xg, ft, rail, zt); self.cargo(xi, ft, rail, z0, zt)
        self.bumper('R', y0, y1, [(0.6, zt - .02)], arR); self.plate('R', y0, y1, 'bumperR')
        for y_, h_, mt in S.get('mould', []): self.strip(np.linspace(z0 + .01, ax - S['arch'] - .03, 12), y_, h_, mt, bp); self.strip(np.linspace(ax + S['arch'] + .03, zt - .16, 8), y_, h_, mt, bp)

    def taillamp(self, x0, x1, zt, lz, y0, y1):
        """Four rooms behind one moulding that wraps the corner: tail, brake, indicator, reverse."""
        m = self.m; r = .03; pane = m.part('glassTailRR', ((x0 + x1) / 2, (y0 + y1) / 2, 3.45), (0, 1, 0), 'body', kind='glass'); a = np.linspace(0, math.pi / 2, 7); path = np.vstack([[(x0, zt + .004)], np.c_[x1 - r + np.sin(a) * r, zt + .004 - r + np.cos(a) * r], [(x1, lz)]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
        at = lambda u: np.c_[np.interp(u * L[-1], L, path[:, 0]), np.interp(u * L[-1], L, path[:, 1])]; inner = lambda p, d: p - np.c_[np.where(p[:, 0] > x0 + .001, d * .9, 0) * np.clip((p[:, 0] - x0) / .04, 0, 1), np.full(len(p), d) * np.clip((p[:, 1] - lz) / .04, 0, 1)]
        cut = [y0, y0 + .07, y0 + .135, y0 + .215, y1]; kinds = [('lensClear', 'bulbReverse', 0.0), ('lensAmber', 'bulbTurn', 0.0), ('lensRed', 'bulbTail', 1.0), ('lensRed', 'bulbTail', 0.0)]; u = np.linspace(0, 1, 12)
        for (lo, hi), (glass, lit, e) in zip(zip(cut[:-1], cut[1:]), kinds):
            q = at(u); b = inner(q, .055); dark = inner(q, .061); col = lambda p, y: np.c_[p[:, 0], np.full(len(p), y), p[:, 1]]; mid = unit(np.c_[q[:, 0] - b[:, 0], np.zeros(12), q[:, 1] - b[:, 1]] + 1e-6)
            m.grid(np.stack([col(b, lo + .006), col(b, (lo + hi) / 2) - mid * .008, col(b, hi - .006)], 1), np.stack([unit(mid + [0, .5, 0]), mid, unit(mid - [0, .5, 0])], 1), 'reflector', pane, mirror=True, detail=1)
            m.grid(np.stack([col(dark, lo), col(dark, hi)], 1), np.stack([mid, mid], 1), 'under', mirror=True, detail=1)  # what is left when it is broken
            for y, sy in ((lo + .003, 1), (hi - .003, -1)): m.grid(np.stack([col(q, y), col(b, y)], 1), np.tile([0., sy, 0], (12, 2, 1)), 'reflector', pane, mirror=True, detail=1)
            self.bulb([(x0 + x1) / 2 + .004, (lo + hi) / 2, zt - .048], 1, .0105, lit, pane, e)
            self.lens(lambda a_, v: np.c_[at(a_)[:, 0], lo + .003 + (hi - lo - .006) * v, at(a_)[:, 1]], glass, pane, 14, .36, edge=e, normal=lambda P: unit(np.c_[np.clip((P[:, 0] - (x1 - r)) / r, 0, 1), np.zeros(len(P)), np.clip((P[:, 2] - (zt + .004 - r)) / r, 0, 1)] + 1e-6))
        ring = np.vstack([np.c_[at(u)[:, 0], np.full(12, cut[2] + .004), at(u)[:, 1]], np.c_[at(u)[:, 0], np.full(12, y1 - .004), at(u)[:, 1]][::-1]]); self.shards(ring, np.tile([.5, 0, .5], (24, 1)), 'lensRed', 'body')
        edge = at(np.linspace(0, 1, 14)); up = unit(np.c_[np.clip((edge[:, 0] - (x1 - r)) / r, 0, 1), np.zeros(14), np.clip((edge[:, 1] - (zt + .004 - r)) / r, 0, 1)] + 1e-6)
        for y in cut: w = .006 if y in (y0, y1) else .0025; m.sweep(np.c_[edge[:, 0], np.full(14, y), edge[:, 1]] + up * .0005, [(-w, -.01), (w, -.01), (w * .7, .003), (-w * .7, .003)], 'trim', up=up, mirror=True, detail=1)
        for q, n in (((x0, zt + .004), (0, 0, 1)), ((x1, lz), (1, 0, 0))): m.sweep([(q[0], y0 - .005, q[1]), (q[0], y1 + .005, q[1])], [(-.006, -.05), (.006, -.05), (.004, .003), (-.004, .003)], 'trim', up=n, mirror=True, detail=1)

    def gate(self, xg, ft, rail, zt):
        """The tailgate: a pressed skin with a field, a name in it and a history."""
        m = self.m; pn = 'tailgate'; m.part(pn, (0, ft, zt - .01), (1, 0, 0)); y0, y1 = ft + .004, rail - .004; z = zt + .023; w = xg - .003
        sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); band = lambda t, a, b, s: sm((t - a) / s + .5) * sm((b - t) / s + .5)
        dents = [(.36, .83, .19, .026), (-.52, .97, .13, .015), (.62, 1.05, .1, .013), (-.08, .76, .1, .01), (.12, 1.1, .12, .012)]
        def depth(x, y):
            f = band(np.abs(x), -1, w - .1, .022) * band(y, y0 + .055, y1 - .085, .02); d = f * .011  # the pressed field
            e = np.minimum(np.minimum(w - np.abs(x), y - y0), y1 - y); d = d + .012 * (1 - np.sqrt(np.clip(1 - (1 - np.clip(e / .014, 0, 1)) ** 2, 0, 1)))
            d = d + .006 * band(y, y0 + .012, y0 + .034, .012) * band(np.abs(x), -1, w - .05, .02)
            for cx, cy, r, k in dents: t = np.hypot((x - cx) * .8, y - cy) / r; d = d + k * np.where(t < 1, (1 - np.minimum(t, 1) ** 2) ** 2, 0) * (1 + .25 * np.sin(x * 41 + y * 23))
            return d
        near = lambda a, b, c, k: np.linspace(b - c, b + c, k); X = [np.linspace(-w, w, 61)]; Y = [np.linspace(y0, y1, 23)]
        for e in (w - .1,): X += [near(0, sx * e, .013, 4) for sx in (-1, 1)]
        for e in (.003, .008, .014): X += [A([sx * (w - e)]) for sx in (-1, 1)]; Y += [A([y0 + e, y1 - e])]
        Y += [near(0, y0 + .055, .012, 4), near(0, y1 - .085, .012, 4)]; uniq = lambda v: (lambda q: q[np.r_[True, np.diff(q) > .0025]])(np.sort(np.concatenate(v)))
        x, y = np.meshgrid(uniq(X), uniq(Y), indexing='ij'); self.gateskin = lambda x, y, o=0: np.stack([x, y, z - depth(x, y) + o], -1); P = self.gateskin(x, y)
        e = np.exp(-np.minimum(np.minimum(w - np.abs(x), y - y0), y1 - y) / .02); m.grid(P, gradnormal(P, [0, 0, 1]), 'paint', pn, edge=e.ravel())
        # sides, inner skin with the liner's panel, rubber lip along the top
        for sx in (-1, 1): m.box([sx * (w - .006), (y0 + y1) / 2, zt - .012], [.006, (y1 - y0) / 2, .024], 'paint', pn, r=.003, detail=0)
        for yy, h in ((y0 + .004, .004), (y1 - .005, .005)): m.box([0, yy, zt - .012], [w, h, .024], 'paint', pn, r=.004, sub=4, detail=0)
        k = 41; v = np.linspace(-w + .01, w - .01, k); rib = np.where(np.arange(k) % 4 < 2, 0, .006); self.surf(np.stack([np.c_[v, np.full(k, q), zt - .036 - rib] for q in (y0 + .004, (y0 + y1) / 2, y1 - .012)], 1), [0, 0, -1], 'plastic', pn)
        m.sweep(np.c_[np.linspace(-w, w, 8), np.full(8, y1), np.full(8, zt - .009)], [(-.03, -.012), (-.03, .003), (-.024, .007), (.024, .007), (.032, .002), (.032, -.012)], 'trim', pn, up=(0, 1, 0), detail=1)
        # latch, name, hinges, straps that hold it when it is down
        c = A([0, y1 - .048, z - .0]); m.box(c, [.115, .028, .006], 'trim', pn, r=.005, seg=2, detail=1); m.box(c + [0, -.004, .004], [.085, .017, .0025], 'under', pn, r=.002, detail=2); m.box(c + [0, .004, .009], [.08, .013, .004], 'trim', pn, r=.004, seg=2, rot=(-.2, 0, 0), detail=1); m.lathe(c + [.099, 0, .006], [0, 0, 1], [(.008, 0), (.007, .002), (0, .002)], 'chrome', pn, seg=9, detail=2)
        p, n = self.text('CHEVROLOT', .045, .006); p = p + [-.0, (y0 + y1) / 2 - .01, 0]; p[:, 2] += z - depth(p[:, 0], p[:, 1]) - .0008; m.add(p, n, np.arange(len(p)).reshape(-1, 3), 'paint', pn, edge=np.full(len(p), .55), detail=1)
        for sx in (-1, 1):
            m.cyl([sx * (w - .02), ft - .004, zt - .01], [sx * (xg + .03), ft - .004, zt - .01], .013, 'steel', seg=8, detail=2); m.sweep([(sx * (xg - .012), y1 - .03, zt - .045), (sx * (xg - .02), .93, zt - .07), (sx * (xg - .012), .74, zt - .05)], [(-.01, -.0015), (.01, -.0015), (.01, .0015), (-.01, .0015)], 'steel', up=(1, 0, 0), detail=2)

    def cargo(self, xi, ft, rail, z0, zt):
        m = self.m; fl = .7
        # toolbox across the rails, tight behind the cab: diamond plate, two latches, one of them open
        y0, y1, za, zb = .87, rail + .075, z0 + .014, z0 + .215; zc, hz = (za + zb) / 2, (zb - za) / 2; W = xi - .016
        m.box([0, (y0 + y1 - .03) / 2, zc], [W, (y1 - .03 - y0) / 2, hz], 'alu', r=.006, detail=0); m.box([0, y1 - .012, zc], [xi + .055, .018, hz + .004], 'alu', r=.007, seg=2, detail=0)
        u0, v0, u1, v1 = atlas.wear('TREAD')
        for i in range(5):
            x = (i - 2) * (xi + .05) * .4; hw = (xi + .05) * .2 - .0005; m.quad([x, y1 + .0068, zc], [hw, 0, 0], [0, 0, -hz + .004], (u0 + .001, v0 + .001, u1 - .001, v1 - .001), detail=1)
        for i in range(4): x = (i - 1.5) * W * .5; m.quad([x, (y0 + y1) / 2 - .02, zb + .001], [W * .25 - .001, 0, 0], [0, (y1 - y0) / 2 - .026, 0], (u0 + .001, v0 + .001, u1 - .001, v1 - .001), detail=1)
        for sx in (-1, 1): m.box([sx * .5, y1 - .05, zb + .004], [.045, .03, .004], 'chrome', r=.004, detail=2); m.box([sx * .5, y1 - .052, zb + .012], [.03, .008, .005], 'steel', r=.003, rot=(0, 0, .5 if sx > 0 else 0), detail=2)
        m.quad([-.16, y1 - .1, zb + .0022], [.06, 0, 0], [0, .0375, 0], atlas.sticker('RADIO'), detail=2)
        # spare wheel, strapped upright to the left wall between the tub and the gate
        from carbody import wheel
        k = len(m.chunks); wheel(m, 'spare', [0, 0, 0], self.S['tyre'] - .008, self.S['tyreW'] * .86, 'steel', self.S['rimR'], mirror=False, seg=26); m.add(*self.tread(self.S['tyre'], self.S['tyreW'] * .43), 'tyre', 'spare', detail=2); m.parts = [p for p in m.parts if p['name'] != 'spare']; keep = []
        lean = .06; c = A([-xi + self.S['tyreW'] * .43 + .022, fl + self.S['tyre'] - .004, zt - .036 - self.S['tyre'] - .012])
        for q in m.chunks[k:]:
            q['part'] = 'body'; q['detail'] = max(q['detail'], 1) if q['mat'] != 'tyre' else q['detail']
            R = np.array([[math.cos(lean), -math.sin(lean), 0], [math.sin(lean), math.cos(lean), 0], [0, 0, 1]]); q['pos'] = q['pos'] @ R.T + c; q['nrm'] = q['nrm'] @ R.T
            if q['mat'] != 'iron' or len(q['pos']) < 200: keep.append(q)
        m.chunks[k:] = keep; x = c[0] + self.S['tyreW'] * .43 + .012
        self.ribbon(spline(A([(-xi + .012, 1.0, c[2]), (-xi + .018, 1.36, c[2]), (c[0] - .06, 1.445, c[2]), (x - .03, 1.435, c[2]), (x + .006, 1.36, c[2]), (x + .013, 1.07, c[2]), (x + .02, .84, c[2]), (x + .05, .703, c[2])]), .05), .045, [.8, .6, 0])
        m.box([x + .024, 1.07, c[2]], [.012, .055, .028], 'steel', r=.005, detail=2); m.box([x + .036, 1.085, c[2]], [.006, .045, .02], 'rubber', r=.004, detail=2)
        # crate in the right back corner: slats, and what they still have
        cx, cz, hx, hzc = xi - .125, zt - .235, .108, .165
        for y in (fl + .045, fl + .125, fl + .205):
            for sx in (-1, 1): m.box([cx + sx * hx, y, cz], [.007, .032, hzc], 'wood', r=.002, detail=1)
            for sz in (-1, 1): m.box([cx, y, cz + sz * (hzc - .007)], [hx - .007, .032, .007], 'wood', r=.002, detail=1)
        for sx in (-1, 1):
            for sz in (-1, 1): m.box([cx + sx * (hx - .018), fl + .125, cz + sz * (hzc - .026)], [.011, .118, .011], 'woodDark', r=.002, detail=2)
        m.box([cx, fl + .02, cz], [hx - .008, .008, hzc - .01], 'woodDark', r=.002, detail=1); m.box([cx - .01, fl + .11, cz + .07], [.085, .075, .07], 'canvas', r=.04, seg=2, puff=.02, rot=(0, .2, .1), detail=1)
        for x, z, h in ((-.055, -.1, .29), (.035, -.11, .27), (-.02, -.04, .28)): m.lathe([cx + x, fl + .03, cz + z], [0, 1, 0], [(.034, 0), (.036, .01), (.036, h * .62), (.014, h * .8), (.0125, h * .95), (.0125, h * .95), (.014, h * .96), (.013, h), (0, h)], 'water' if x > 0 else 'iron' if x < -.05 else 'chrome', seg=12, detail=2)
        # jumper cables thrown over the right tub, red with black, copper teeth
        ty = ft + .238; k = len(m.chunks)
        def coil(cx, cz, r, ph, turns, lift): t = np.linspace(0, TAU * turns, int(16 * turns)); return np.c_[cx + np.cos(t + ph) * r * .62 * (1 + .1 * np.sin(t * 1.3)), ty + lift + .006 + .0035 * t / TAU * 2 + .004 * np.sin(t * 3), cz + np.sin(t + ph) * r * (1 + .12 * np.cos(t * .7))]
        red = np.vstack([coil(xi - .1, 1.6, .12, 0, 2.3, .002), [(xi - .2, ty - .02, 1.78), (xi - .235, ty - .1, 1.84), (xi - .25, fl + .02, 1.88)]]); m.tube(red, .0055, 'rubber', seg=5, step=.03, detail=2); self.inked(k, 'MESS', .06, .56)
        k = len(m.chunks); m.box([xi - .252, fl + .016, 1.915], [.012, .01, .045], 'rubber', r=.004, rot=(0, .3, 0), detail=2); m.box([xi - .17, ty + .022, 1.52], [.012, .01, .045], 'rubber', r=.004, rot=(0, 1.0, .2), detail=2); self.inked(k, 'MESS', .06, .56)
        m.tube(coil(xi - .115, 1.62, .13, 2.2, 2.6, .008), .0055, 'rubber', seg=5, step=.03, detail=2); m.box([xi - .2, ty + .02, 1.7], [.012, .01, .045], 'trim', r=.004, rot=(0, -.6, 0), detail=2)
        # a loose strap on the floor, flat, and a shovel lying along the wall
        t = np.linspace(0, 1, 16); self.ribbon(np.c_[.3 + .22 * np.sin(t * 5), np.full(16, .7022), 1.25 + t * .9 + .1 * np.sin(t * 9)], .04, [0, 1, 0])
        sx = -xi + .05; m.cyl([sx, ft + .265, 1.2], [sx + .012, ft + .265, 2.06], .0135, 'wood', seg=7, detail=1); m.box([sx + .03, ft + .275, 1.17], [.085, .006, .12], 'steel', r=.004, seg=1, rot=(.05, 0, .25), detail=1)
        # leaves where the wind leaves them
        rng = np.random.default_rng(11); u0, v0, u1, v1 = atlas.wear('LEAF'); du = (u1 - u0) / 3; P, N, T, U = [], [], [], []
        def drop(x, y, z):
            a, s, k = rng.uniform(0, TAU), rng.uniform(.022, .04), rng.integers(0, 3); r = A([math.cos(a), 0, math.sin(a)]); f = A([-math.sin(a), 0, math.cos(a)]); up = A([rng.uniform(-.35, .35), 1, rng.uniform(-.35, .35)]); lift = rng.uniform(.004, .012); b = len(P) * 3
            P.append(A([[x, y + .003, z] + r * o * s + f * h * s * .5 + [0, lift * abs(h) + abs(o) * lift * .5, 0] for h in (-1, 0, 1) for o in (-1, 1)])); N.append(np.tile(unit(up), (6, 1))); U.append(A([[u0 + du * (k + (o + 1) / 2 * .96 + .02), v0 + (v1 - v0) * (h + 1) / 2] for h in (-1, 0, 1) for o in (-1, 1)])); b = (len(P) - 1) * 6
            T.extend([[b, b + 1, b + 3], [b, b + 3, b + 2], [b + 2, b + 3, b + 5], [b + 2, b + 5, b + 4]])
        for cx_, cz_, sx_, sz_, n in ((-xi + .1, zb + .06, .1, .05, 13), (xi - .1, zb + .05, .1, .05, 11), (0, zt - .07, .5, .025, 16), (xi - .29, zt - .1, .05, .05, 8), (-xi + .3, zt - .1, .05, .05, 7), (0, 1.6, .55, .5, 8)):
            for _ in range(n): drop(np.clip(cx_ + rng.normal() * sx_, -xi + .03, xi - .03), fl, np.clip(cz_ + rng.normal() * sz_, zb + .02, zt - .06))
        m.add(np.vstack(P), np.vstack(N), T, 'decal', uv=np.vstack(U), detail=2)
        # the liner's own scars, dirt along its edges
        flat = lambda x, z, y: A([[(a, y, b) for b in z] for a in x]); up = type('F', (), {'normal': staticmethod(lambda p: np.tile([0, 1., 0], (len(p), 1)))})
        for x0, x1, a, b in ((-.5, .02, 1.2, 1.62), (.1, .56, 1.75, 2.2), (-.3, .3, 2.35, 2.75)): self.wear(flat([x0, x1], [a, b], .7008), 'RUB', off=0, surf=up)
        for sgn, z in ((1, zt - .04), (-1, zb + .003)): self.wear(flat([-.55, 0, .55], [z - sgn * .13, z], .7014), 'FILM', off=0, surf=up)

    # ------------------------------------------------ wheels
    def tread(self, R, h):
        """Blocks on a bare tyre: two ribs in the middle, lugs over the shoulder. Axis x."""
        P, N, T = [], [], []
        def block(x0, x1, a0, a1, r1, skew, r0=R - .012):
            b = len(P) * 4; q = lambda x, a, r: [x, math.sin(a) * r, math.cos(a) * r]; v = [[(x0, a0), (x1, a0 + skew), (x1, a1 + skew), (x0, a1)]][0]; top = A([q(x, a, r1 if abs(x) < h * .8 else r1 - .012) for x, a in v]); low = A([q(x, a, r0 if abs(x) < h * .8 else r0 - .012) for x, a in v]); mid = top.mean(0)
            P.append(top); N.append(np.tile(unit(mid * [0, 1, 1]), (4, 1))); T.extend([[b, b + 1, b + 2], [b, b + 2, b + 3]])
            for i in range(4):
                j = (i + 1) % 4; f = A([top[i], top[j], low[j], low[i]]); fn = unit(np.cross(top[j] - top[i], low[i] - top[i])); fn = fn if fn @ (f.mean(0) - mid * [1, .98, .98]) > 0 else -fn; b2 = len(P) * 4; P.append(f); N.append(np.tile(fn, (4, 1))); T.extend([[b2, b2 + 1, b2 + 2], [b2, b2 + 2, b2 + 3]])
        n = 30; st = TAU / n
        for i in range(n):
            a = i * st
            for sx in (-1, 1): block(sx * h * .52, sx * h * .97, a + (sx > 0) * st / 2, a + (sx > 0) * st / 2 + st * .62, R, .05)
            block(-h * .4, h * .02, a, a + st * .7, R, .06); block(h * .1, h * .42, a + st / 2, a + st * 1.2, R, -.05)
        return np.vstack(P), np.vstack(N), np.array(T)

    def wheels(self):
        from carbody import wheel
        S, m = self.S, self.m; R, w, rr = S['tyre'], S['tyreW'], S['rimR']; h = w / 2
        for tag, ax in (('F', S['axF']), ('R', S['axR'])):
            nm = 'wheel' + tag + 'R'; c = A([S['track'] / 2, R, ax]); k = len(m.chunks); wheel(m, nm, c, R - .006, w, 'steelcap', rr, seg=32)
            m.parts[[p['name'] for p in m.parts].index(nm)]['radius'] = R; m.parts[[p['name'] for p in m.parts].index(nm[:-1] + 'L')]['radius'] = R
            P, N, T = self.tread(R, h); m.add(P + c, N, T, 'tyre', nm, detail=2, mirror=True)
            # trim ring, dirt behind the slots, a drum or disc is there already
            zf = h * .55; m.lathe(c, [1, 0, 0], [(rr + .004, h * .84), (rr + .001, h * .9), (rr - .012, h * .86), (rr - .026, zf + .012), (rr - .034, zf - .02)], 'chrome', nm, seg=32, detail=1, mirror=True)
            for i in range(6): a = i / 6 * TAU + .26; q = c + A([zf + .002, math.sin(a) * rr * .5, math.cos(a) * rr * .5]); m.lathe(q, [1, 0, 0], [(.0115, 0), (.0105, .012), (.006, .018), (0, .019)], 'steel', nm, seg=6, detail=2, mirror=True)
            # raised letters nobody can read any more, as a ring of small bars
            if tag == 'F':  # front left lost its cap and ring on a kerb
                m.chunks = m.chunks[:k] + [q for q in m.chunks[k:] if not (q['part'] == 'wheelFL' and q['mat'] == 'chrome')]; cl = c * [-1, 1, 1]
                m.lathe(cl, [-1, 0, 0], [(rr * .36, zf - .022), (rr * .34, zf + .006), (rr * .2, zf + .02), (0, zf + .022)], 'iron', 'wheelFL', seg=14, detail=1)
            for sz in (1,): zfl = ax + S['arch'] + .012; m.box([c[0] + .005, .32, zfl], [w * .62, .16, .004], 'rubber', r=.003, rot=(.06, 0, 0), mirror=True, detail=1); m.box([c[0] + .005, .19, zfl + .003], [w * .55, .018, .003], 'steel', r=.002, rot=(.06, 0, 0), mirror=True, detail=2)

    # ------------------------------------------------ inside
    def cabin(self):
        S, m, s, b = self.S, self.m, self.s, self.b; belt = S['belt']; yf = .6; W = S['W']; st = self.spec['steering']; wc = A(st['center']); tilt = st['tilt']; wr = st['radius']; z1 = S['cabEnd'] - .06; hw = float(b.gw(belt, -.7)) - .045
        m.box([0, yf - .02, .0], [W - .15, .02, z1 + .01], 'carpet', r=.01, detail=0); m.box([0, yf + .035, -.35], [.17, .06, .6], 'carpet', r=.05, seg=2, detail=1)
        m.box([0, .82, -1.04], [W - .17, .25, .02], 'under', r=.01, detail=0)
        for sx in (-1, 1): m.box([sx * .47, yf + .008, -.42], [.24, .008, .2], 'rubber', r=.006, detail=2)
        # dash: one long moulding, cracked by the sun, with a hood over the instruments
        prof = spline(A([(-1.02, 1.075), (-.93, 1.105), (-.82, 1.112), (-.765, 1.095), (-.752, 1.06), (-.775, 1.02), (-.79, .93), (-.785, .86), (-.83, .815), (-.98, .8)]), .03); x = np.linspace(-hw, hw, 9)
        self.surf(A([[(a, y, z + .05 * (a / hw) ** 4) for z, y in prof] for a in x]), [0, .5, .85], 'plastic', detail=0)
        gx = wc[0]; u = np.linspace(-1, 1, 11); hood = A([[(gx + a * .225, 1.1 + .172 * (1 - abs(a) ** 5) * k, -.9 + (.155 + .02 * (1 - a * a)) * t) for t, k in ((0, .25), (.4, .82), (.85, 1), (1, .97), (1, .9), (.9, .86))] for a in u]); self.surf(hood, [0, 1, .2], 'plastic', detail=1)
        up = unit(A([0, .93, -.36])); gc = A([gx, 1.178, -.79]); m.box(gc - unit(np.cross([1, 0, 0], up)) * .012 - up * .02, [.205, .085, .008], 'trim', r=.006, rot=(-.37, 0, 0), detail=1); m.quad(gc, [.172, 0, 0], up * .0605, atlas.GAUGE[S.get('gauge', 0)], 'gauge', detail=1)
        # middle: vents, radio, three knobs, ashtray; right: glovebox with its lock
        zd = -.768; m.box([.02, .965, zd - .012], [.135, .115, .014], 'trim', r=.008, rot=(-.08, 0, 0), detail=1); m.quad([.02, .955, zd + .006], [.092, 0, 0], [0, .029, .002], atlas.RADIO, 'gauge', detail=2)
        for i in range(3): m.lathe([-.05 + i * .07, .893, zd - .002], [0, 0, 1], [(.02, 0), (.018, .016), (.015, .02), (0, .02)], 'plastic', seg=12, detail=2); m.box([-.05 + i * .07, .9, zd + .019], [.0015, .008, .001], 'headliner', r=.0008, detail=2)
        for x_ in (-.03, .075, hw - .1, -hw + .07):
            m.box([x_, 1.04, zd + .01], [.047, .026, .006], 'under', r=.003, detail=2)
            for k in range(4): m.box([x_, 1.022 + k * .012, zd + .016], [.043, .002, .007], 'trim', r=.001, rot=(.4, 0, 0), detail=2)
        m.box([.47, .945, zd - .008], [.2, .062, .01], 'plastic', r=.006, detail=2); m.box([.47, .985, zd + .006], [.03, .009, .006], 'chrome', r=.003, detail=2); self.emboss('CHEVROLOT', [.6, 1.01, zd + .006], [1, 0, 0], [0, 1, 0], .009, .002, 'alu', 'body', detail=2)
        # column, wheel, stalks, pedals
        ax = A([0, math.sin(tilt), math.cos(tilt)]); uu = A([0, math.cos(tilt), -math.sin(tilt)]); rt = A([1., 0, 0]); m.part('steering', wc, (0, math.sin(tilt), math.cos(tilt)))
        t = np.linspace(0, TAU, 41)[:-1]; ring = wc + np.cos(t)[:, None] * rt * wr + np.sin(t)[:, None] * uu * wr; c8 = [(.0145 * math.cos(a), .0145 * math.sin(a)) for a in np.linspace(0, TAU, 8, endpoint=False)]
        m.sweep(ring, c8, 'leather', 'steering', up=np.tile(ax, (40, 1)), round_=True, closed=True, detail=1); m.box(wc - ax * .024, [.075, .058, .02], 'plastic', 'steering', r=.018, seg=2, rot=(-tilt, 0, 0), detail=1); m.box(wc - ax * .0035, [.026, .01, .0025], 'chrome', 'steering', r=.002, rot=(-tilt, 0, 0), detail=2)
        for a in (.12, math.pi - .12, -1.05, -2.09): d = math.cos(a) * rt + math.sin(a) * uu; m.sweep([wc - ax * .022 + d * .05, wc - ax * .012 + d * wr * .7, wc + d * wr], [(-.017, -.005), (.017, -.005), (.012, .006), (-.012, .006)], 'plastic', 'steering', up=ax, detail=1)
        m.cyl(wc - ax * .045, wc - ax * .3, .036, 'plastic', seg=12, detail=1); m.cyl(wc - ax * .07, wc - ax * .07 - rt * .15 + uu * .015, .006, 'plastic', seg=6, detail=2); m.cyl(wc - ax * .08, wc - ax * .05 + rt * .17 + uu * .07, .006, 'chrome', seg=6, detail=2); m.lathe(wc - ax * .05 + rt * .17 + uu * .07, rt, [(0, -.01), (.011, 0), (.011, .012), (0, .02)], 'plastic', seg=8, detail=2)
        m.cyl(wc - ax * .12 + rt * .03, wc - ax * .12 + rt * .056, .009, 'chrome', seg=8, detail=2); m.box(wc - ax * .12 + rt * .075 - uu * .012, [.002, .024, .008], 'steel', r=.001, detail=2)  # the key is in it
        for x_, w_ in ((-.13, .035), (.03, .05), (.15, .028)): m.box([gx + x_, yf + .13, -.86], [w_, .042, .008], 'rubber', r=.004, rot=(-.5, 0, 0), detail=2); m.cyl([gx + x_, yf + .15, -.88], [gx + x_, .85, -.98], .007, 'iron', seg=6, detail=2)
        # two seats of a split bench. Low backs without headrests: the people in front of the back window are to be seen
        for sx in (-1, 1): self.seat(sx * .4, .925, S['hipZ'] + .01, w=.335, back=.47, lean=.3, rest=False, mat='cloth')
        m.box([0, .9, .22], [.05, .05, .2], 'cloth', r=.03, seg=2, detail=2); m.box([.0, 1.08, .37], [.052, .17, .05], 'cloth', r=.035, seg=2, rot=(.3, 0, 0), detail=2); m.box([-.4, 1.12, .262], [.03, .09, .002], 'alu', r=.001, rot=(.3, 0, .3), detail=2)
        for sx in (-1, 1):  # belts: from the pillar over the seat back, buckle by the hip
            zb = S['doors'][1]; xb = float(b.gw(belt + .4, zb)) - .062; path = [(sx * xb, 1.56, zb + .04), (sx * (xb - .03), 1.38, zb - .06), (sx * (xb - .06), 1.05, zb - .02), (sx * (xb + .0), .72, zb + .06)]
            m.sweep(spline(path, .1), [(-.023, -.001), (.023, -.001), (.023, .001), (-.023, .001)], 'headliner', up=(sx, 0, .3), detail=1); m.box([sx * xb, 1.57, zb + .04], [.01, .022, .03], 'trim', r=.006, detail=2); m.box([sx * (xb - .062), 1.07, zb - .03], [.006, .035, .026], 'chrome', r=.004, detail=2); m.box([sx * .09, .96, .18], [.012, .035, .018], 'trim', r=.006, rot=(-.3, 0, 0), detail=2)
        # mirror with what hangs from it, visors, a photo in the sun flap, dome lamp
        yt = S['ws'][1][1] - .085; zt = float(b.zws(yt)) + .1; m.box([.0, yt - .02, zt], [.12, .032, .013], 'plastic', r=.012, seg=2, rot=(0, .12, .05), detail=1); m.box([0, yt - .02, zt + .0125], [.108, .025, .002], 'reflector', r=.0015, rot=(0, .12, .05), detail=1); m.cyl([0, yt - .01, zt - .01], [0, yt + .05, zt - .05], .007, 'trim', seg=6, detail=2)
        m.cyl([.012, yt - .05, zt], [.012, yt - .15, zt + .004], .0012, 'rope', seg=4, detail=2); k = len(m.chunks); tree = A([(0, .05), (.022, .018), (.012, .02), (.03, -.012), (.016, -.01), (.036, -.042), (.007, -.042), (.007, -.056), (-.007, -.056), (-.007, -.042), (-.036, -.042), (-.016, -.01), (-.03, -.012), (-.012, .02), (-.022, .018)]); q = np.c_[tree, np.zeros(len(tree))]; q = np.vstack([q, [[0, -.01, 0]]]) @ A([[.9, 0, .44], [0, 1, 0], [-.44, 0, .9]]) + [.012, yt - .195, zt + .004]
        for sg in (1, -1): m.add(q + A([.44, 0, -.9]) * -.001 * sg, np.tile(A([-.44, 0, .9]) * sg, (len(q), 1)), [(i, (i + 1) % 15, 15) for i in range(15)], 'decal', uv=self.ink('PERIMETER' if False else 'PERMIT', .04, .92, len(q)), detail=2)
        yv = S['ws'][1][1] - .02; zv = S['ws'][1][0] + .085
        for sx in (-1, 1): m.box([sx * .38, yv, zv], [.17, .007, .07], 'headliner', r=.006, rot=(.1, 0, 0), detail=1)
        m.quad([-.33, yv - .0095, zv + .01], [.05, 0, 0], [0, .003, -.024], atlas.wear('PHOTO'), detail=2); c = m.chunks[-1]; c['nrm'] = -c['nrm']; c['tri'] = c['tri'][:, ::-1]; c['pos'][:, 1] -= .001
        # what has gathered on the dash, against the glass
        def sheet(c, w, h, turn, uv, lift=.0): a = A([math.cos(turn), 0, math.sin(turn)]); f = A([math.sin(turn), .12, -math.cos(turn)]); m.quad(A(c) + [0, .004 + lift, 0], a * w, f * h, uv, detail=2)
        sheet([.18, 1.108, -.9], .05, .1, .5, atlas.wear('PAPER')); sheet([.3, 1.112, -.88], .11, .11, -.25, atlas.wear('MAP'), .002); sheet([-.68, 1.112, -.86], .038, .019, .3, atlas.wear('NOTE'))
        m.lathe([.66, 1.108, -.86], [0, 1, 0], [(.03, 0), (.039, .098), (.041, .1), (.041, .104), (.03, .106), (0, .106)], 'headliner', seg=14, detail=2); m.lathe([.66, 1.135, -.86], [0, 1, 0], [(.0345, 0), (.0375, .045)], 'leather', seg=14, detail=2)
        g = A([.02, 1.135, -.83]);  # sunglasses, folded open, looking out
        for sx in (-1, 1): t_ = np.linspace(0, TAU, 11)[:-1]; q = np.c_[g[0] + sx * .033 + np.cos(t_) * .026, g[1] + np.sin(t_) * .019, np.full(10, g[2])]; m.add(np.vstack([q, q.mean(0)]), np.tile([0, 0, 1.], (11, 1)), [(i, (i + 1) % 10, 10) for i in range(10)], 'frit', detail=2); m.add(np.vstack([q, q.mean(0)]), np.tile([0, 0, -1.], (11, 1)), [(i, (i + 1) % 10, 10) for i in range(10)], 'frit', detail=2); m.tube(np.vstack([q, q[:1]]), .0022, 'gold', seg=4, smooth=False, detail=2); m.tube([(g[0] + sx * .06, g[1] + .01, g[2]), (g[0] + sx * .062, g[1] + .004, g[2] + .06), (g[0] + sx * .06, g[1] - .018, g[2] + .1)], .002, 'gold', seg=4, detail=2)
        # a cap, thrown there on the first day
        cp = A([.46, 1.115, -.86]); th = np.linspace(0, TAU, 15); ph = np.linspace(0, math.pi / 2, 5); k = len(m.chunks); D = A([[(cp[0] + math.cos(a) * math.cos(p) * .082, cp[1] + .07 * math.sin(p) ** .75, cp[2] + math.sin(a) * math.cos(p) * .098) for p in ph] for a in th]); self.surf(D, [0, 1, 0], 'cloth', detail=2)
        c = m.chunks[-1]; c['nrm'] = unit((c['pos'] - cp) * [1, 1.1, 1]); a = np.linspace(-1.1, 1.1, 8) + math.pi / 2 - .5; self.surf(A([[(cp[0] + math.cos(q) * r * (.082 if r <= 1 else .1), cp[1] + .008 - (r - 1) * .02, cp[2] + math.sin(q) * r * .098) for r in (.95, 1.3, 1.62)] for q in a]), [0, 1, 0], 'cloth', detail=2); self.inked(k, 'BOBCAD', .05, .1)
        # behind the seats: a blanket, a first aid tin
        m.box([.35, .78, .67], [.28, .1, .08], 'canvas', r=.06, seg=2, puff=.02, detail=2); m.box([-.4, .76, .68], [.13, .09, .06], 'headliner', r=.012, detail=2)
        self.engine()

    def engine(self):
        """Under the bonnet: radiator and its hoses, a V8 with the lid of its air filter, battery, brake servo, washer bottle."""
        S, m = self.S, self.m; z = S['axF']; y = float(self.b.topc(z)) - .15; kw = dict(detail=2); zr = S['nose'][0][1] + .2
        m.box([0, y - .16, zr], [.38, .2, .02], 'iron', r=.006, detail=2); m.box([0, y + .04, zr], [.4, .018, .032], 'trim', r=.01, **kw); m.lathe([.03, y - .15, zr + .05], [0, 0, 1], [(.2, -.02), (.21, .02), (.2, .03)], 'trim', seg=20, **kw)
        for i in range(6): a = i * TAU / 6; m.box([.03 + math.cos(a) * .1, y - .15 + math.sin(a) * .1, zr + .055], [.085, .025, .003], 'trim', r=.002, rot=(.4 * math.cos(a), .4 * math.sin(a), a), **kw)
        m.box([0, y - .2, z + .02], [.17, .14, .27], 'iron', r=.03, **kw)
        for sx in (-1, 1): m.box([sx * .2, y - .1, z + .02], [.055, .04, .26], 'gold' if S.get('coverMat') == 'gold' else 'iron', r=.02, seg=2, rot=(0, 0, -sx * .6), **kw); m.tube([(sx * .28, y - .2, z - .15), (sx * .33, y - .26, z + .05), (sx * .3, y - .36, z + .3)], .025, 'iron', seg=7, **kw)
        m.lathe([0, y - .055, z], [0, 1, 0], [(.06, 0), (.18, .012), (.185, .02), (.185, .062), (.185, .062), (.18, .07), (.05, .078), (.02, .078)], 'chrome', seg=22, **kw); m.lathe([0, y + .02, z], [0, 1, 0], [(.014, 0), (.012, .012), (0, .014)], 'steel', seg=6, **kw)
        m.box([.5, y - .12, z - .42], [.09, .09, .12], 'trim', r=.01, **kw); m.box([.5, y - .02, z - .42], [.085, .012, .115], 'trim', r=.004, **kw); k = len(m.chunks); m.lathe([.45, y - .01, z - .49], [0, 1, 0], [(.014, 0), (.014, .02), (0, .022)], 'rubber', seg=8, **kw); m.tube([(.45, y, z - .49), (.36, y + .015, z - .42), (.27, y - .06, z - .2)], .008, 'rubber', seg=5, **kw); self.inked(k, 'MESS', .06, .56)
        m.tube([(.12, y - .02, zr + .03), (.14, y + .0, zr + .14), (.08, y - .04, z - .27)], .024, 'rubber', seg=8, **kw); m.tube([(-.2, y - .28, zr + .03), (-.24, y - .26, zr + .14), (-.1, y - .24, z - .25)], .024, 'rubber', seg=8, **kw)
        m.lathe([-.45, y - .09, z + .46], [0, 0, -1], [(0, 0), (.1, .01), (.115, .05), (.1, .1), (.03, .12)], 'iron', seg=16, **kw); m.box([-.45, y - .06, z + .3], [.025, .035, .06], 'iron', r=.01, **kw); m.box([-.52, y - .1, z - .42], [.08, .09, .08], 'headliner', r=.02, **kw)
        for i in range(8): sx = -1 if i % 2 else 1; m.tube([(.0, y - .03, z + .2), (sx * .13, y + .015, z + .1 - i * .05), (sx * .24, y - .08, z + .18 - i * .055)], .005, 'rubber', seg=4, step=.08, **kw)
        for sx in (-1, 1): m.box([sx * .72, y - .1, z + .08], [.02, .14, .62], 'paint', r=.01, detail=2)
        m.box([0, y - .4, z - .05], [.72, .03, .5], 'under', r=.02, detail=1)

    # ------------------------------------------------ last things
    def fittings(self, y0w, xw):
        super().fittings(y0w, xw); S, m, s = self.S, self.m, self.s
        for i in range(9):  # air slots in the cowl
            for sx in (-1, 1): q = s.top([(sx * (.14 + i * .055), S['ws'][0][0] - .045)])[0]; m.box(q + [0, -.003, 0], [.016, .002, .013], 'under', r=.001, detail=2)
        for sx in (-1, 1): q = s.top([(sx * .3, S['ws'][0][0] - .13)])[0]; m.box(q + [0, .005, 0], [.011, .006, .009], 'trim', 'hood', r=.004, detail=2)
        # rubber under the edges of the bonnet
        hx = curve(S['hoodX']); z = np.linspace(S['nose'][0][1] + .06, S['ws'][0][0] - .1, 16); q = s.top(np.c_[hx(z), z]); n = s.normal(q); m.sweep(q - n * .016, [(-.012, -.006), (.012, -.006), (.01, .004), (-.01, .004)], 'rubber', up=n, mirror=True, detail=1)
        # tag on the windscreen, as the law of the state wants it
        q = s.front([(-xw * .86 if xw > 0 else xw * .86, y0w + .09)], self.zin)[0]; n = s.normal(q[None])[0]; r = unit(np.cross([0, 1, 0], n)); m.quad(q - n * .016, r * .03, np.cross(n, r) * .019, atlas.sticker('PERMIT'), part='glassWS', detail=2)
        self.history(y0w)

    def history(self, y0w):
        """Eighteen years and one bad week, in the order they happened."""
        S, s, m = self.S, self.s, self.m; F, R = S['axF'], S['axR']; ar = S['arch']; d1, d2 = S['doors'][:2]; rk = S['rocker']; both = (1, -1)
        # dents first: what lies on the skin follows
        x = lambda z, y: float(s.side([(z, y)])[0][0])
        self.dent({'doorFR'}, [x(-.05, .72), .72, -.05], .24, [-.024, 0, 0], {'paint', 'trim'}); self.dent({'doorFL'}, [-x(.2, .85), .85, .2], .15, [.014, 0, 0], {'paint'}); self.dent({'fenderFL'}, [-x(-2.15, .86), .86, -2.15], .26, [.035, 0, .012], {'paint'}); self.dent({'body'}, [x(2.4, .68), .68, 2.42], .26, [-.03, 0, 0], {'paint', 'trim'}); self.dent({'body'}, [-x(1.05, .86), .86, 1.08], .17, [.016, 0, 0], {'paint'})
        self.dent({'bumperF'}, [-.56, .56, self.bz['F'][1]], .3, [0, 0, .042]); self.dent({'bumperR'}, [.62, .55, self.bz['R'][1]], .26, [0, .01, -.036], {'chrome'}); self.dent({'hood'}, [.28, 1.08, -1.75], .24, [0, -.013, 0]); self.dent({'hood'}, [-.35, 1.08, -1.35], .14, [0, -.007, 0])
        # rust lip round every arch, along the sills, at the cab corners and the feet of the front wings
        for sx in both:
            for ax, part, a0, a1 in ((F, 'fenderF' + ('R' if sx > 0 else 'L'), 4, 158), (R, 'body', 4, 176)): self.wear(self.polar(ax, a1, a0, ar + .085, ar + .002, 30, 3, sx), 'LIP', part, flipu=sx < 0)
            dn = 'doorF' + ('R' if sx > 0 else 'L'); self.wear(self.sidegrid(np.linspace(d1 + .02, d2 - .02, 8), [rk + .062, rk + .004], sx), 'LIP', dn, flipu=sx > 0); self.wear(self.sidegrid(np.linspace(d1 + .02, S['cabEnd'] - .01, 9), [rk - .008, S['botY'] + .012], sx), 'LIP', flipu=sx < 0)
            self.wear(self.sidegrid(np.linspace(d2 + .06, d2 + .3, 4), [rk + .22, rk + .11, rk], sx), 'BLISTER', flipu=sx < 0); self.wear(self.sidegrid(np.linspace(d1 - .19, d1 - .03, 3), [.66, .55, .45], sx), 'BLISTER', 'fenderF' + ('R' if sx > 0 else 'L'), flipu=sx > 0)
            self.wear(self.sidegrid(np.linspace(S['bed'][0] + .02, R - ar - .02, 4), [.53, .465], sx), 'LIP')
            # mud, thrown up and back by each wheel
            self.wear(self.polar(F, 40, -34, ar + .004, ar + .66, 12, 12, sx), 'MUD', 'fenderF' + ('R' if sx > 0 else 'L'), .0028, lambda p: (p[:, 2] < d1 - .004) & (p[:, 1] > S['botY'] + .01)); self.wear(self.polar(F, 40, -34, ar + .004, ar + .66, 12, 12, sx), 'MUD', dn, .0028, lambda p: (p[:, 2] > d1 + .004) & (p[:, 1] > rk + .004))
            self.wear(self.polar(R, 40, -26, ar + .004, ar + .56, 12, 8, sx), 'MUD', 'body', .0028, lambda p: (p[:, 1] > S['botY'] + .09) & (p[:, 2] < S['bed'][1] - .01) & ~((p[:, 1] > .725) & (p[:, 2] > S['bed'][1] - .135)))
        # a wall, a key, stones, hail and sun
        self.wear(self.sidegrid(np.linspace(1.98, 2.7, 9), [.9, .82, .74, .69], 1), 'SCRAPE', off=.0024, keep=lambda p: (p[:, 1] < .72) | (p[:, 2] < 2.73)); self.wear(self.sidegrid(np.linspace(-.35, .42, 9), [.8, .72, .64], 1), 'SCRAPE', 'doorFR', .0024, flipu=True); self.wear(self.sidegrid(np.linspace(-.55, .2, 8), [.98, .9], -1), 'KEY', 'doorFL', .0024); self.wear(self.sidegrid(np.linspace(-2.32, -1.95, 6), [.95, .87, .79], -1), 'SCRAPE', 'fenderFL', .0024)
        for x0 in (-.68, -.2, .28): self.wear(self.topgrid(np.linspace(x0, x0 + .4, 5), np.linspace(-2.2, -2.36, 3)), 'CHIPS', 'hood')
        self.wear(self.topgrid(np.linspace(-.34, .16, 6), np.linspace(-1.75, -1.35, 5)), 'PEEL', 'hood'); self.wear(self.topgrid(np.linspace(.22, .62, 5), np.linspace(-1.5, -1.2, 4)), 'PEEL', 'hood', flipu=True); self.wear(self.topgrid(np.linspace(-.5, .05, 6), np.linspace(-.2, .28, 5)), 'PEEL'); self.wear(self.topgrid(np.linspace(.1, .55, 5), np.linspace(.12, .5, 5)), 'PEEL', flipv=True)
        # tailgate: rust run from the latch and the letters, a scrape, mud off the bumper
        g = lambda x, y: self.gateskin(*np.meshgrid(x, y, indexing='ij')); back = type('F', (), {'normal': staticmethod(lambda p: np.tile([0, 0, 1.], (len(p), 1)))}); y0, y1 = S['floorBed'] + .004, S['railY'] - .004
        self.wear(g(np.linspace(.16, .62, 8), np.linspace(y1 - .1, y0 + .06, 6)), 'SCRAPE', 'tailgate', .0024, surf=back); self.wear(g(np.linspace(-.14, .14, 4), np.linspace(y1 - .08, y1 - .2, 4)), 'DRIP', 'tailgate', surf=back); self.wear(g(np.linspace(-.84, -.62, 4), np.linspace(y0 + .2, y0 + .01, 4)), 'BLISTER', 'tailgate', surf=back); self.wear(g(np.linspace(.66, .85, 4), np.linspace(y0 + .15, y0 + .01, 4)), 'BLISTER', 'tailgate', surf=back, flipu=True)
        for a, b in ((-.85, 0), (0, .85)): self.wear(g(np.linspace(a, b, 10), np.linspace(y0 + .085, y0 + .004, 4)), 'FILM', 'tailgate', .0026, surf=back)
        # dirt against the foot of the windscreen, out of reach of the wipers
        for a, b in ((-.74, -.02), (.02, .74)): self.wear(s.front([(p, q) for p in np.linspace(a, b, 8) for q in np.linspace(y0w + .06, y0w + .008, 3)], self.zin).reshape(8, 3, 3), 'FILM', 'glassWS', .003)
        m.meta['keepDecals'] = True
        # sheet metal rots from its low edges: a wider rim there than the one the panels carry
        for c in m.chunks:
            if c['mat'] != 'paint' or c['part'] not in ('body', 'fenderFR', 'fenderFL', 'doorFR', 'doorFL'): continue
            p = c['pos']; out = np.abs(p[:, 0]) > .85; a = np.minimum(np.abs(np.hypot(p[:, 2] - F, np.maximum(p[:, 1] - S['tyre'], 0)) - ar), np.abs(np.hypot(p[:, 2] - R, np.maximum(p[:, 1] - S['tyre'], 0)) - ar)); c['edge'] = np.maximum(c['edge'], np.where(out, .8 * np.exp(-np.minimum(a, np.maximum(p[:, 1] - .42, 0)) / .055), 0))
