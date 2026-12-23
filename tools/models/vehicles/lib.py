"""Surface and mesh tools for the vehicle models. Runs inside Blender's Python (numpy, mathutils).

Frame: metres, x right, y up, z back, the vehicle faces -z, origin on the ground between the axles.
A car body is one implicit surface. Every panel is an outline on that surface, triangulated in a 2D chart and
cast back on to it, so gaps are real, normals are exact and neighbouring panels line up.
"""
import json
import math
import os

import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt

MATS = ['paint', 'paint2', 'chrome', 'trim', 'rubber', 'tyre', 'alloy', 'steel', 'cloth', 'plastic', 'carpet', 'headliner',
        'under', 'reflector', 'decal', 'wood', 'iron', 'rope', 'canvas', 'alu', 'bulbHead', 'bulbTail', 'bulbTurn', 'gauge',
        'glass', 'lensClear', 'lensRed', 'lensAmber', 'frit', 'hide', 'woodDark', 'water', 'gold', 'leather', 'bulbReverse']
MID = {n: i for i, n in enumerate(MATS)}
A = lambda v: np.asarray(v, float)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def curve(pts):
    """Monotone cubic through (x, y) pairs."""
    p = A(sorted(pts)); x, y = p[:, 0], p[:, 1]
    if len(x) == 1:
        return lambda t: np.full(np.shape(t), y[0])
    h = np.diff(x); d = np.diff(y) / h
    m = np.empty(len(x)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1):
        m[i] = 0 if d[i - 1] * d[i] <= 0 else 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])

    def f(t):
        t = np.clip(t, x[0], x[-1]); i = np.clip(np.searchsorted(x, t) - 1, 0, len(h) - 1)
        s = (t - x[i]) / h[i]
        return ((1 + 2 * s) * (1 - s) ** 2 * y[i] + s * (1 - s) ** 2 * h[i] * m[i]
                + s * s * (3 - 2 * s) * y[i + 1] + s * s * (s - 1) * h[i] * m[i + 1])
    return f


def rmax(a, b, r, p=2.3):
    """Intersection of two half-spaces with an edge radius r. The power keeps curvature continuous."""
    u, v = np.maximum(a + r, 0), np.maximum(b + r, 0)
    return np.minimum(np.maximum(a, b), -r) + (u ** p + v ** p + 1e-12) ** (1 / p)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def bump(t, a, b, soft):
    """1 inside [a, b], easing to 0 over soft."""
    s = np.clip(np.minimum(t - a, b - t) / soft + 0.5, 0, 1)
    return s * s * (3 - 2 * s)


# ---------------------------------------------------------------- charts
class Surface:
    def __init__(self, f, yc=0.6, zf=-1.3, zr=1.3):
        self.f, self.yc, self.zf, self.zr = f, yc, zf, zr

    def cast(self, o, d, far):
        n = 60
        t = np.linspace(far, 0, n)
        hit = self.f(o[:, None] + d[:, None] * t[None, :, None]) < 0
        i = np.where(hit.any(1), hit.argmax(1), n - 1)
        lo, hi = t[i], t[np.maximum(i - 1, 0)]
        for _ in range(22):
            mid = (lo + hi) / 2
            inside = self.f(o + d * mid[:, None]) < 0
            lo, hi = np.where(inside, mid, lo), np.where(inside, hi, mid)
        return o + d * lo[:, None]

    def normal(self, p, e=0.002):
        g = np.stack([self.f(p + np.eye(3)[i] * e) - self.f(p - np.eye(3)[i] * e) for i in range(3)], -1)
        return unit(g)

    # single points and dense curves, given in the natural view
    def side(self, pts):
        q = A(pts).reshape(-1, 2); o = np.c_[np.zeros(len(q)), q[:, 1], q[:, 0]]
        return self.cast(o, np.tile([1., 0, 0], (len(q), 1)), 2.2)

    def top(self, pts):
        q = A(pts).reshape(-1, 2); o = np.c_[q[:, 0], np.full(len(q), 0.3), q[:, 1]]
        return self.cast(o, np.tile([0, 1., 0], (len(q), 1)), 4.0)

    def front(self, pts, z0=None):
        q = A(pts).reshape(-1, 2); o = np.c_[q, np.full(len(q), self.zf + 1.0 if z0 is None else z0)]
        return self.cast(o, np.tile([0, 0, -1.], (len(q), 1)), 5.0)

    def rear(self, pts, z0=None):
        q = A(pts).reshape(-1, 2); o = np.c_[q, np.full(len(q), self.zr - 1.0 if z0 is None else z0)]
        return self.cast(o, np.tile([0, 0, 1.], (len(q), 1)), 5.0)


class Chart:
    K = 0.85

    def __init__(self, s, kind, z0=None):
        self.s, self.kind, self.z0 = s, kind, z0

    def inv(self, p):
        p = A(p); x, y, z = p[..., 0], p[..., 1], p[..., 2]; s = self.s
        if self.kind == 'section': return np.stack([z, np.arctan2(y - s.yc, x) * self.K], -1)
        if self.kind == 'top': return np.stack([x, z], -1)
        if self.kind in ('front', 'rear'): return np.stack([x, y], -1)
        if self.kind == 'cylF': return np.stack([np.arctan2(x, -(z - s.zf)) * self.K, y], -1)
        return np.stack([np.arctan2(x, z - s.zr) * self.K, y], -1)

    def fwd(self, q):
        s = self.s; n = len(q); u, v = q[:, 0], q[:, 1]
        if self.kind == 'section':
            t = v / self.K
            return s.cast(np.c_[np.zeros(n), np.full(n, s.yc), u], np.c_[np.cos(t), np.sin(t), np.zeros(n)], 2.4)
        if self.kind == 'top': return s.top(q)
        if self.kind == 'front': return s.front(q, self.z0)
        if self.kind == 'rear': return s.rear(q, self.z0)
        a = u / self.K; f = -1 if self.kind == 'cylF' else 1
        return s.cast(np.c_[np.zeros(n), v, np.full(n, s.zf if f < 0 else s.zr)], np.c_[np.sin(a), np.zeros(n), f * np.cos(a)], 2.4)


# ---------------------------------------------------------------- 2D outlines
def resample(p, step=0.03, closed=False):
    p = A(p)
    if closed: p = np.vstack([p, p[:1]])
    out = []
    for a, b in zip(p[:-1], p[1:]):
        n = max(1, int(math.ceil(np.linalg.norm(b - a) / step)))
        out.append(a + (b - a) * (np.arange(n) / n)[:, None])
    if not closed: out.append(p[-1:])
    return np.vstack(out)


def fillet(poly, r, step=0.03):
    """Rounded, resampled closed polygon. r is one radius or one per corner."""
    p = A(poly); n = len(p); r = [r] * n if np.isscalar(r) else list(r); out = []
    for i in range(n):
        a, b, c = p[i - 1], p[i], p[(i + 1) % n]
        u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        u, v = u / max(lu, 1e-9), v / max(lv, 1e-9)
        ang = math.acos(float(np.clip(u @ v, -1, 1)))
        if r[i] <= 0 or ang > 3.05 or ang < .05: out.append(b[None]); continue
        t = min(r[i] / math.tan(ang / 2), lu * 0.48, lv * 0.48)
        k = max(3, int(5 * (math.pi - ang) / 1.5) + 1); s = np.linspace(0, 1, k)[:, None]
        q0, q1 = b + u * t, b + v * t
        out.append((1 - s) ** 2 * q0 + 2 * s * (1 - s) * (b * 0.82 + (q0 + q1) * 0.09) + s * s * q1)
    return resample(np.vstack(out), step, True)


def area2(p):
    x, y = p[:, 0], p[:, 1]
    return 0.5 * np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)


def clean(p, eps=1e-4):
    keep = np.linalg.norm(p - np.roll(p, 1, 0), axis=1) > eps
    return p[keep]


def grow(p, d):
    """Offset a closed polygon outward by d (inward if negative)."""
    e = np.roll(p, -1, 0) - p; e = unit(e); n = np.c_[e[:, 1], -e[:, 0]] * (1 if area2(p) > 0 else -1)
    m = unit(n + np.roll(n, 1, 0)); c = np.clip((m * n).sum(1), 0.5, 1)
    return p + m * (d / c)[:, None]


def shrink(p, d):
    """Inset that drops the loops a plain offset leaves in tight corners."""
    q = grow(p, -d); return q[dist(p, q) > d * 0.97]


def clip_above(p, y0):
    out = []
    for a, b in zip(p, np.roll(p, -1, 0)):
        if a[1] >= y0: out.append(a)
        if (a[1] >= y0) != (b[1] >= y0): out.append(a + (b - a) * (y0 - a[1]) / (b[1] - a[1]))
    return A(out)


def inside(p, q):
    """Points q inside polygon p."""
    x, y = q[:, 0][:, None], q[:, 1][:, None]
    a, b = p[None], np.roll(p, -1, 0)[None]
    c = (a[..., 1] > y) != (b[..., 1] > y)
    with np.errstate(divide='ignore', invalid='ignore'):
        xi = a[..., 0] + (y - a[..., 1]) * (b[..., 0] - a[..., 0]) / (b[..., 1] - a[..., 1])
    return (np.sum(c & (x < xi), 1) % 2) == 1


def dist(p, q):
    """Distance from points q to the closed polyline p."""
    a, b = p, np.roll(p, -1, 0); d = b - a; L = np.maximum((d * d).sum(1), 1e-12); out = np.empty(len(q))
    for s in range(0, len(q), 2000):
        w = q[s:s + 2000, None] - a[None]
        t = np.clip((w * d[None]).sum(-1) / L, 0, 1)
        out[s:s + 2000] = np.linalg.norm(w - t[..., None] * d[None], axis=-1).min(1)
    return out


def triangulate(loops, extra):
    pts = np.vstack(loops + [extra]) if len(extra) else np.vstack(loops)
    edges = []; k = 0
    for l in loops:
        n = len(l); edges += [(k + i, k + (i + 1) % n) for i in range(n)]; k += n
    v, _, f, src, _, _ = delaunay_2d_cdt([Vector(p) for p in pts], edges, [], 0, 1e-6)
    v = np.array([tuple(p) for p in v]); f = np.array([t for t in f if len(t) == 3], int)
    if len(v) != len(pts):  # merged or split points: remap by position
        pass
    c = v[f].mean(1); ok = inside(loops[0], c)
    for h in loops[1:]: ok &= ~inside(h, c)
    f = f[ok]
    e1, e2 = v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]
    ar = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
    f[ar < 0] = f[ar < 0][:, ::-1]
    return v, f[np.abs(ar) > 1e-9]


# ---------------------------------------------------------------- mesh
def follow(chart, lo, hi, grid, turn=8.0):
    """Interior points in rows that bunch up where the surface bends, so highlights run clean along shoulders and creases."""
    swapuv = chart.kind in ('top', 'front', 'rear'); L = hi - lo
    if swapuv: lo, hi, L = lo[::-1], hi[::-1], L[::-1]
    pt = lambda a, b: np.stack([b, a], -1) if swapuv else np.stack([a, b], -1)

    def spots(a, b, axis):  # positions along axis where distance plus turning passes each whole step
        p = chart.fwd(pt(a, b).reshape(-1, 2)); n = chart.s.normal(p).reshape(a.shape + (3,))
        d = np.degrees(np.arccos(np.clip((np.diff(n, axis=axis) * 0 + np.take(n, range(1, n.shape[axis]), axis) * np.take(n, range(n.shape[axis] - 1), axis)).sum(-1), -1, 1)))
        return np.minimum(d, 40)
    k = 80; sm = np.linspace(0, 1, k)
    if chart.kind.startswith('cyl') and L[0] > .5:
        a = lo[0] + L[0] * sm; d = spots(a[None], np.full((1, k), (lo[1] + hi[1]) / 2), 1)[0]
        c = np.r_[0, np.cumsum(d / turn + L[0] / (k - 1) / grid)]; st = np.interp(np.arange(.5, c[-1], 1), c, a)
    else: st = np.arange(lo[0] + min(grid, L[0]) / 2, hi[0], grid)
    if not len(st): return np.zeros((0, 2))
    a = np.repeat(st[:, None], k, 1); b = np.repeat((lo[1] + L[1] * sm)[None], len(st), 0); d = spots(a, b, 1); out = []
    C = np.c_[np.zeros(len(st)), np.cumsum(d / turn + L[1] / (k - 1) / grid, 1)]
    n = max(1, int(round(np.percentile(C[:, -1], 80))))  # the same count in every row keeps the rows aligned
    for i in range(len(st)): out.append(pt(np.full(n, st[i]), np.interp((np.arange(n) + .5) / n * C[i, -1], C[i], b[i])))
    return np.vstack(out)


class Model:
    def __init__(self, name, spec=None):
        self.name, self.spec, self.chunks, self.meta = name, spec, [], {}
        self.parts = [dict(name='body', pivot=[0, 0, 0], axis=[0, 1, 0], parent=None)]

    def part(self, name, pivot=(0, 0, 0), axis=(0, 1, 0), parent=None, **kw):
        for p in self.parts:
            if p['name'] == name: return name
        self.parts.append(dict(name=name, pivot=[round(float(c), 4) for c in pivot], axis=[float(c) for c in axis], parent=parent, **kw))
        return name

    def add(self, pos, nrm, tri, mat, part='body', uv=None, edge=None, detail=0, mirror=False):
        """detail: 0 in every LOD, 1 up to LOD1, 2 only LOD0."""
        pos, nrm, tri = A(pos).reshape(-1, 3), A(nrm).reshape(-1, 3), np.asarray(tri, int).reshape(-1, 3)
        if not len(tri): return
        fn = np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]])
        flip = (fn * nrm[tri].sum(1)).sum(1) < 0
        tri = tri.copy(); tri[flip] = tri[flip][:, ::-1]
        uv = np.zeros((len(pos), 2)) if uv is None else A(uv)
        edge = np.zeros(len(pos)) if edge is None else A(edge)
        self.chunks.append(dict(pos=pos, nrm=unit(nrm), tri=tri, mat=mat, part=part, uv=uv, edge=edge, detail=detail))
        if mirror:
            m = np.array([-1, 1, 1.]); other = swap(part)
            if other != part:
                p = next(q for q in self.parts if q['name'] == part)
                self.part(other, A(p['pivot']) * m, A(p['axis']) * A([1, -1, -1]) if p.get('mirrorAxis', True) else p['axis'],
                          swap(p['parent']) if p['parent'] else None)
            self.chunks.append(dict(pos=pos * m, nrm=unit(nrm) * m, tri=tri[:, ::-1], mat=mat, part=other, uv=uv, edge=edge, detail=detail))

    # ------------------------------------------------ panels on a surface
    def panel(self, chart, loop3, mat='paint', part='body', holes=(), grid=0.07, gap=0.002, lip=0.016, off=0.0, detail=0,
              mirror=False, angle=18, thick=0.0, frame=None, flip=False, hole_lip=None, refine=3, uvbox=None):
        s = chart.s
        outer = clean(chart.inv(loop3));  outer = outer if area2(outer) > 0 else outer[::-1]
        outer = clean(resample(clean(grow(outer, -gap)), .045, True)); loops = [outer]
        for h in holes:
            q = clean(chart.inv(h)); q = q if area2(q) > 0 else q[::-1]
            loops.append(clean(grow(q, gap)))
        if frame: loops.append(clean(grow(outer, -frame)))
        lo, hi = outer.min(0), outer.max(0)
        extra = follow(chart, lo, hi, grid)
        rings = getattr(chart, 'rings', None)
        if rings is not None and len(extra) and grid < .1:
            r = rings[(rings > lo).all(1) & (rings < hi).all(1)]
            if len(r): extra = np.vstack([extra[np.array([np.linalg.norm(r - q, axis=1).min() > .02 for q in extra])], r])

        def keep(q, d):
            if not len(q): return q
            ok = inside(outer, q)
            for h in loops[1:]: ok &= ~inside(h, q)
            q = q[ok]
            for l in loops:
                if len(q): q = q[dist(l, q) > d]
            return q
        extra = keep(extra, min(grid * 0.3, .02)) if len(extra) else extra
        for it in range(refine + 1):
            v, f = triangulate(loops, extra)
            pos = chart.fwd(v); n = s.normal(pos)
            if it == refine: break
            e = np.unique(np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
            turn = np.degrees(np.arccos(np.clip((n[e[:, 0]] * n[e[:, 1]]).sum(1), -1, 1)))
            L = np.linalg.norm(pos[e[:, 0]] - pos[e[:, 1]], axis=1)
            mid = v[e[(turn > angle) & (L > 0.022)]].mean(1)
            if not len(mid): break
            mid = keep(np.unique(np.round(mid, 4), axis=0), 0.006)
            if not len(mid): break
            extra = np.vstack([extra, mid]) if len(extra) else mid
        ed = np.zeros(len(v)); dmin = np.min([dist(l, v) for l in loops], 0)
        ed = np.exp(-dmin / 0.02) if mat not in ('glass',) else np.clip(1 - dmin / 0.25, 0, 1)
        sign = -1 if flip else 1
        P = [pos + n * off]; N = [n * sign]; T = [f]; E = [ed]; k = len(v)
        if thick:  # inner skin, for glass and doors
            P.append(pos + n * (off - thick)); N.append(-n); T.append(f[:, ::-1] + k); E.append(ed); k *= 2
        if lip:
            for li, l in enumerate(loops):
                d = lip if li == 0 or hole_lip is None else hole_lip
                if d <= 0: continue
                p0 = chart.fwd(l); m = s.normal(p0); p0 = p0 + m * off
                tan = unit(np.roll(p0, -1, 0) - np.roll(p0, 1, 0)); out = unit(np.cross(tan, m))
                out = out if li == 0 else -out
                c = p0.mean(0)
                if (out * (p0 - c)).sum() * (1 if li == 0 else -1) < 0: out = -out
                q = len(l); i = np.arange(q); j = (i + 1) % q
                rings = [(p0, m), (p0 + out * 0.0012 - m * 0.0022, unit(out + m)), (p0 + out * 0.0012 - m * d, out)]
                P += [r[0] for r in rings]; N += [r[1] * 1.0 for r in rings]; E += [np.ones(q)] * 3
                for a in (0, 1):
                    b0, b1 = k + a * q, k + (a + 1) * q
                    T += [np.c_[b0 + i, b0 + j, b1 + j], np.c_[b0 + i, b1 + j, b1 + i]]
                k += 3 * q
        uv = None
        if uvbox:
            u0, v0, u1, v1 = uvbox; al = np.vstack([chart.inv(p) for p in P])
            uv = np.c_[(al[:, 0] - lo[0]) / (hi[0] - lo[0]) * (u1 - u0) + u0, (al[:, 1] - lo[1]) / (hi[1] - lo[1]) * (v1 - v0) + v0]
        # Winding follows the normals, so add() can fix triangles from either skin.
        self.add(np.vstack(P), np.vstack(N), np.vstack(T), mat, part, uv, np.concatenate(E), detail, mirror)

    # ------------------------------------------------ primitives
    def grid(self, P, N, mat, part='body', closeu=False, closev=False, uv=None, **kw):
        P = A(P); a, b = P.shape[:2]
        i = np.arange(a if closeu else a - 1)[:, None]; j = np.arange(b if closev else b - 1)[None]
        i, j = np.broadcast_arrays(i, j); i, j = i.ravel(), j.ravel(); i2, j2 = (i + 1) % a, (j + 1) % b
        q = lambda r, c: r * b + c
        T = np.vstack([np.c_[q(i, j), q(i2, j), q(i2, j2)], np.c_[q(i, j), q(i2, j2), q(i, j2)]])
        self.add(P.reshape(-1, 3), A(N).reshape(-1, 3), T, mat, part, None if uv is None else A(uv).reshape(-1, 2), **kw)

    def box(self, c, half, mat, part='body', r=0.01, rot=None, taper=None, seg=1, uvs=1.0, puff=0.0, sub=1, **kw):
        """Rounded box. taper(p) may bend the finished vertices. puff makes a cushion."""
        half = A(half); r = min(r, half.min() * 0.98); core = half - r
        ax = []
        for h, co in zip(half, core):
            arc = [math.sin(t) for t in np.linspace(0, math.pi / 2, seg + 2)][:-1]
            m = np.linspace(-co, co, sub + 1)
            ax.append(m)
        P, N, T, U = [], [], [], []; k = 0
        for d in range(3):
            for sg in (-1, 1):
                a, b = (d + 1) % 3, (d + 2) % 3
                t = np.linspace(-math.pi / 4, math.pi / 4, 2)
                def line(axis):
                    e = np.tan(np.linspace(0, math.pi / 4, seg + 1))  # face to 45 degrees
                    lo = [(-core[axis], -x) for x in e[::-1]]; hi = [(core[axis], x) for x in e]
                    mid = [(m, 0) for m in np.linspace(-core[axis], core[axis], sub + 1)[1:-1]]
                    return A(lo + mid + hi)
                la, lb = line(a), line(b)
                na, nb = len(la), len(lb)
                n = np.zeros((na, nb, 3)); n[..., d] = sg; n[..., a] = la[:, 1][:, None]; n[..., b] = lb[:, 1][None]
                n = unit(n); c0 = np.zeros((na, nb, 3)); c0[..., d] = sg * core[d]; c0[..., a] = la[:, 0][:, None]; c0[..., b] = lb[:, 0][None]
                p = c0 + n * r
                if puff:
                    bul = (1 - (p[..., a] / half[a]) ** 2) * (1 - (p[..., b] / half[b]) ** 2)
                    p[..., d] += sg * puff * bul
                    n[..., a] += 2 * puff * p[..., a] / half[a] ** 2; n[..., b] += 2 * puff * p[..., b] / half[b] ** 2; n = unit(n)
                # wood grain runs along the longest side
                lng, sh = (a, b) if half[a] >= half[b] else (b, a)
                uv = np.stack([p[..., sh] + d * 0.37, p[..., lng] + sg * 0.21], -1) * uvs
                i, j = np.meshgrid(np.arange(na - 1), np.arange(nb - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); q = lambda x, y: k + x * nb + y
                T += [np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]]
                P.append(p.reshape(-1, 3)); N.append(n.reshape(-1, 3)); U.append(uv.reshape(-1, 2)); k += na * nb
        P, N, U = np.vstack(P), np.vstack(N), np.vstack(U)
        if taper: P = taper(P)
        if rot is not None: R = rotm(rot); P, N = P @ R.T, N @ R.T
        self.add(P + A(c), N, np.vstack(T), mat, part, U, np.zeros(len(P)), **kw)

    def lathe(self, c, axis, prof, mat, part='body', seg=20, phase=0, arc=2 * math.pi, uvs=None, **kw):
        """prof: (radius, along axis) pairs; repeated points make a hard edge."""
        prof = A(prof); axis = unit(A(axis)); h = A([0, 1, 0]) if abs(axis[1]) < 0.9 else A([0, 0, 1.])
        u = unit(np.cross(h, axis)); w = np.cross(axis, u); full = arc > 6.28
        t = np.linspace(0, arc, seg + 1) + phase
        d = np.cos(t)[:, None] * u + np.sin(t)[:, None] * w
        runs, cur = [], [prof[0]]
        for a, b in zip(prof[:-1], prof[1:]):
            if np.allclose(a, b): runs.append(cur); cur = [b]
            else: cur.append(b)
        runs.append(cur)
        s0 = 0
        for q in runs:
            q = A(q)
            if len(q) < 2: continue
            tg = np.gradient(q, axis=0); n2 = unit(np.c_[tg[:, 1], -tg[:, 0]])
            P = A(c) + d[:, None] * q[None, :, :1] + axis * q[None, :, 1:]
            N = d[:, None] * n2[None, :, :1] + axis * n2[None, :, 1:]
            L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))] + s0; s0 = L[-1]
            rad = max(q[:, 0].max(), 1e-3)
            uv = np.stack(np.broadcast_arrays((t * rad)[:, None], L[None]), -1)
            self.grid(P, N, mat, part, uv=uv, **kw)

    def cyl(self, a, b, r, mat, part='body', seg=10, r2=None, cap=True, **kw):
        a, b = A(a), A(b); L = np.linalg.norm(b - a); r2 = r if r2 is None else r2
        prof = [(0, 0), (r, 0), (r, 0), (r2, L), (r2, L), (0, L)] if cap else [(r, 0), (r2, L)]
        self.lathe(a, b - a, prof, mat, part, seg, **kw)

    def tube(self, pts, r, mat, part='body', seg=7, step=None, smooth=True, cap=False, **kw):
        p = A(pts)
        if smooth and len(p) > 2: p = spline(p, step or 0.05)
        self.sweep(p, [(r * math.cos(t), r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, seg, endpoint=False)], mat, part, round_=True, cap=cap, **kw)

    def sweep(self, path, prof, mat, part='body', up=None, round_=False, cap=True, closed=False, scale=None, **kw):
        """Sweep a closed 2D profile (side, up) along a 3D path. up may be per-point surface normals."""
        p = A(path); prof = A(prof); n = len(p)
        tan = unit(np.roll(p, -1, 0) - np.roll(p, 1, 0)) if closed else unit(np.gradient(p, axis=0))
        if up is None:
            U = np.zeros_like(p); u = A([0, 1, 0]) if abs(tan[0][1]) < 0.9 else A([0, 0, 1.])
            for i in range(n):
                u = unit(u - tan[i] * (u @ tan[i])); U[i] = u
        else:
            U = np.broadcast_to(A(up), p.shape); U = unit(U - tan * (U * tan).sum(1, keepdims=True))
        S = np.cross(tan, U)
        sc = np.ones(n) if scale is None else A(scale)
        if area2(prof) < 0: prof = prof[::-1]
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        if round_:
            n2 = unit(prof); q = prof
            P = p[:, None] + (S[:, None] * q[None, :, :1] + U[:, None] * q[None, :, 1:]) * sc[:, None, None]
            N = S[:, None] * n2[None, :, :1] + U[:, None] * n2[None, :, 1:]
            uv = np.stack(np.broadcast_arrays(np.linspace(0, 0.3, len(q))[None], L[:, None]), -1)
            self.grid(P, N, mat, part, closeu=closed, closev=True, uv=uv, **kw)
        else:
            m = len(prof); w = 0
            for i in range(m):
                a, b = prof[i], prof[(i + 1) % m]; e = b - a; nn = unit(A([e[1], -e[0]])); q = A([a, b])
                P = p[:, None] + (S[:, None] * q[None, :, :1] + U[:, None] * q[None, :, 1:]) * sc[:, None, None]
                N = np.broadcast_to((S * nn[0] + U * nn[1])[:, None], P.shape)
                l = np.linalg.norm(e); uv = np.stack(np.broadcast_arrays(A([w, w + l])[None], L[:, None]), -1); w += l
                self.grid(P, N, mat, part, closeu=closed, uv=uv, **kw)
        if cap and not closed:
            tri = np.array([(0, i, i + 1) for i in range(1, len(prof) - 1)])
            for i, sg in ((0, -1), (-1, 1)):
                P = p[i] + (S[i] * prof[:, :1] + U[i] * prof[:, 1:]) * sc[i]
                self.add(P, np.tile(tan[i] * sg, (len(P), 1)), tri, mat, part, uv=prof * 1.0, **kw)

    def quad(self, c, right, up, uv, mat='decal', part='body', **kw):
        """Flat card with atlas coordinates (u0, v0, u1, v1), v down."""
        c, r, u = A(c), A(right), A(up); u0, v0, u1, v1 = uv
        self.add([c - r - u, c + r - u, c + r + u, c - r + u], np.tile(np.cross(r, u), (4, 1)), [[0, 1, 2], [0, 2, 3]], mat, part,
                 [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], **kw)

    # ------------------------------------------------ bake and write
    def bake(self, rays=28, reach=1.4, ground=0.0):
        P = np.vstack([c['pos'] for c in self.chunks]); N = np.vstack([c['nrm'] for c in self.chunks]); T = []; k = 0
        for c in self.chunks:
            if c['mat'] not in ('glass', 'lensClear', 'lensRed', 'lensAmber', 'water'): T.append(c['tri'] + k)
            k += len(c['pos'])
        tree = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(int(i) for i in t) for t in np.vstack(T)])
        rng = np.random.default_rng(3); z = (np.arange(rays) + 0.5) / rays; t = np.arange(rays) * 2.39996
        d = np.c_[np.sqrt(1 - z) * np.cos(t), np.sqrt(1 - z) * np.sin(t), np.sqrt(z)]  # cosine weighted
        key = np.round(np.c_[P * 250, N * 3]).astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        out = np.empty(len(first)); cast = tree.ray_cast
        for a, i in enumerate(first):
            n = N[i]; u = unit(np.cross(n, [0.13, 0.9, 0.41] if abs(n[1]) < 0.8 else [1.0, 0.1, 0.1])); w = np.cross(n, u)
            R = d @ np.stack([u, w, n]); o = P[i] + n * 0.004; hit = 0.0; ov = Vector(o)
            for r in R:
                h = cast(ov, Vector(r), reach)[3]
                if h is None and ground is not None and r[1] < -0.02:
                    g = (o[1] - ground) / -r[1]; h = g if g < reach else None
                    if h is not None: hit += 0.75 * (1 - h / reach) ** 0.7; continue
                if h is not None: hit += (1 - h / reach) ** 0.6
            out[a] = 1 - hit / rays
        ao = out[inv.ravel()]; k = 0
        for c in self.chunks: c['ao'] = ao[k:k + len(c['pos'])]; k += len(c['pos'])

    def write(self, folder):
        os.makedirs(folder, exist_ok=True); names = [p['name'] for p in self.parts]; cs = self.chunks
        head = dict(name=self.name, parts=self.parts, meta=self.meta, mats=MATS, chunks=[])
        off = 0
        for c in cs:
            head['chunks'].append(dict(v=len(c['pos']), t=len(c['tri']), mat=MID[c['mat']], part=names.index(c['part']), detail=c['detail']))
        with open(f'{folder}/{self.name}.raw', 'wb') as f:
            j = json.dumps(head).encode(); j += b' ' * (-len(j) % 4); f.write(np.uint32(len(j)).tobytes()); f.write(j)
            for c in cs:
                v = np.c_[c['pos'], c['nrm'], c['uv'], c.get('ao', np.ones(len(c['pos']))), c['edge']].astype('<f4')
                f.write(v.tobytes()); f.write(c['tri'].astype('<u4').tobytes())
        print(f"{self.name}: {sum(len(c['pos']) for c in cs)} verts, {sum(len(c['tri']) for c in cs)} tris, {len(self.parts)} parts", flush=True)


def swap(n):
    if n is None: return None
    for a, b in (('FR', 'FL'), ('RR', 'RL'), ('FL', 'FR'), ('RL', 'RR'), ('Right', 'Left'), ('Left', 'Right')):
        if n.endswith(a): return n[:-len(a)] + b
    return n


def rotm(e):
    x, y, z = e; cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    X = A([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Y = A([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Z = A([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Y @ X @ Z


def spline(p, step=0.05):
    """Centripetal Catmull-Rom through points."""
    p = A(p); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]; n = max(2, int(np.linalg.norm(c - b) / step) + 1); t = (np.arange(n) / n)[:, None]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(out + [p[-1:]])


def mirror_path(p):
    """Right half (x from 0 outward) to a full path from left to right."""
    p = A(p); return np.vstack([(p * [-1, 1, 1])[::-1][:-1] if abs(p[0][0]) < 1e-6 else (p * [-1, 1, 1])[::-1], p])


def wobble(p, amp, scale, seed=0):
    return A([amp * noise.noise(Vector((q[0] * scale + seed, q[1] * scale, q[2] * scale))) for q in p])
