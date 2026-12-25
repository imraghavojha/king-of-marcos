"""Solids for small things: boards, tubes, turned shapes, sheets. The game's own axes and metres: x right, y up, z towards you.

A solid is made in steps of 0 (close) to 2 (far): the same calls, fewer corners. Every face says where on the sheet it lies.
"""
import math

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from sheet import DENSE, RECTS, SIZE

V = lambda *a: np.array(a, float)
# Roughness is on the sheet. Here: how much of it is metal.
METAL = dict(iron=.75, paint=.12, zinc=.8, brass=.85)


def unit(v):
    return v / max(np.linalg.norm(v), 1e-9)


def turned(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    return np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])


class Shape:
    def __init__(self, level, seed):
        self.level = level
        self.r = np.random.default_rng([ord(c) for c in seed])
        self.tris, self.part = [], 0  # each: 3 points, 3 uv, colour, metal, part, crease angle

    # ---- what everything else is made of
    def face(self, pts, uvs, tint, metal, crease=50):
        """A flat or nearly flat polygon, seen from where its corners run left about."""
        for i in range(1, len(pts) - 1):
            a, b, c = pts[0], pts[i], pts[i + 1]
            if np.linalg.norm(np.cross(b - a, c - a)) > 1e-10:
                self.tris.append((np.array([a, b, c]), np.array([uvs[0], uvs[i], uvs[i + 1]]), tint, metal, self.part, crease))

    def on(self, rect, u, v):
        """Place on the sheet: u, v from 0 to 1 inside a patch, two pixels away from its rim."""
        x, y, w, h = RECTS[rect]
        inset = 0 if w == SIZE else 3
        return ((x + inset + u * (w - 2 * inset)) / SIZE, (y + 3 + v * (h - 6)) / SIZE)

    def net(self, p, uv, tint=1., metal=0., out=None, crease=50):
        """Rows of points, rows of places on the sheet. `out`: a point inside, or 'along' to trust the order."""
        p, k = np.asarray(p, float), 0
        if out is not None and not isinstance(out, str):
            for i in range(len(p) - 1):
                for j in range(p.shape[1] - 1):
                    a, b, c, d = p[i, j], p[i, j + 1], p[i + 1, j + 1], p[i + 1, j]
                    n = np.cross(c - a, d - b)
                    k += np.dot(n, (a + b + c + d) / 4 - out)
        turn = k < 0
        for i in range(len(p) - 1):
            for j in range(p.shape[1] - 1):
                q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                if turn:
                    q.reverse()
                self.face([p[a] for a in q], [uv[a[0]][a[1]] for a in q], tint, metal, crease)

    def begin(self):
        self.part += 1
        return self.part

    # ---- wood
    def board(self, at, size, rot=None, strip='plank0', bevel=.004, u=None, tint=None, along=None, cuts=1, bow=0., wane=.0, ends='end0', v=None):
        """A sawn board. Its grain runs along its longest side, or `along` (0, 1, 2). `wane` lets its edges wander."""
        self.begin()
        size, at = np.asarray(size, float), np.asarray(at, float)
        rot = np.eye(3) if rot is None else rot
        a = int(np.argmax(size)) if along is None else along
        b, c = [i for i in range(3) if i != a]
        if size[c] > size[b]:
            b, c = c, b
        L, W, H = size[a] / 2, size[b] / 2, size[c] / 2
        tint = self.r.uniform(.8, 1.08) if tint is None else tint
        u0 = self.r.uniform(0, 1) if u is None else u
        v0 = self.r.uniform(0, 1) if v is None else v
        axes = np.zeros((3, 3))
        axes[a, 0] = axes[b, 1] = axes[c, 2] = 1
        if np.linalg.det(axes) < 0:
            axes[c, 2] = -1
        e = min(bevel, W * .45, H * .45)
        put = lambda s, y, z: at + rot @ (axes @ V(s, y, z + bow * (1 - (s / L) ** 2)))
        x, y, w, h = RECTS[strip]
        long = lambda s: u0 + (s + L) * DENSE / SIZE
        # Broad faces look at the strip as wide as they are, the narrow ones at a part of it.
        room = (h - 8) / DENSE
        def band(half, y=y):
            wide = min(half * 2, room)
            start = v0 * (room - wide)
            return lambda q: (y + 4 + (start + (.5 - q / max(half, 1e-6) * .5) * wide) * DENSE) / SIZE
        if self.level or not bevel:
            ring = [(-W, -H), (W, -H), (W, H), (-W, H)]
            stations = [-L, L]
            shrink = lambda s: 0
        else:
            ring = [(-W + e, -H), (W - e, -H), (W, -H + e), (W, H - e), (W - e, H), (-W + e, H), (-W, H - e), (-W, -H + e)]
            stations = [-L, -L + e] + [(-L + e) + (2 * L - 2 * e) * (i + 1) / (cuts + 1) for i in range(cuts)] + [L - e, L]
            shrink = lambda s: e if abs(s) > L - 1e-9 else 0
        # What is printed on a board is printed on one side of it, the one that looks along +c.
        back = band(W, RECTS['plank2'][1]) if strip == 'print' else None
        metal = METAL.get(strip, 0)
        n = len(ring)
        wander = self.r.normal(0, wane, (len(stations), 2)) if wane and not self.level else np.zeros((len(stations), 2))
        rows = []
        for s, d in zip(stations, wander):
            k = shrink(s)
            rows.append([(s, p * (1 - k / W) + (d[0] if p < 0 else d[1]), q * (1 - k / H)) for p, q in ring])
        flat, thin = band(W), band(H)
        for i in range(len(rows) - 1):
            for j in range(n):
                q = [rows[i][j], rows[i + 1][j], rows[i + 1][(j + 1) % n], rows[i][(j + 1) % n]]
                (y1, z1), (y2, z2) = ring[j], ring[(j + 1) % n]
                broad = abs(y2 - y1) >= abs(z2 - z1) if abs(abs(y2 - y1) - abs(z2 - z1)) > 1e-9 else True
                uv = [(long(s), (back if back and z1 < 0 else flat)(np.clip(yy, -W, W)) if broad else thin(np.clip(zz, -H, H))) for s, yy, zz in q]
                self.face([put(*k) for k in q][::-1], uv[::-1], tint, metal)
        ex, ey, ew, eh = RECTS[ends]
        k = min(DENSE, (ew - 8) / (2 * W), (eh - 8) / (2 * H))
        for s in (0, -1):
            q = rows[s]
            uv = [((ex + 4 + (yy + W) * k) / SIZE, (ey + 4 + (zz + H) * k) / SIZE) for _, yy, zz in q]
            pts = [put(*w_) for w_ in q]
            normal = np.cross(pts[1] - pts[0], pts[2] - pts[0])
            want = rot @ (axes @ V(-1 if s == 0 else 1, 0, 0))
            if np.dot(normal, want) < 0:
                pts, uv = pts[::-1], uv[::-1]
            self.face(pts, uv, tint * .9, metal)

    def nail(self, at, out, size=.006):
        """The head of a nail, a little proud of the wood. Only seen close."""
        if self.level:
            return
        self.begin()
        out = unit(np.asarray(out, float))
        s = unit(np.cross(out, V(.3, .9, .2)))
        t, n = np.cross(out, s), 6
        ring = [np.asarray(at) + size * (math.cos(i * 2 * math.pi / n) * s + math.sin(i * 2 * math.pi / n) * t) for i in range(n)]
        u, v = self.r.random(2)
        uv = [self.on('iron', u + .01 * math.cos(i), .3 + .4 * v + .03 * math.sin(i)) for i in range(n)]
        self.face([p + out * .0012 for p in ring], uv, .8, .6, 80)

    # ---- round things
    def turn(self, profile, around, rect, at=(0, 0, 0), axis=(0, 1, 0), u=(0, 1), v=None, tint=1., metal=None, dent=None, crease=40, start=0.):
        """Turned round `axis`: profile of (radius, height), from the outside bottom to wherever it ends. `v`: place on the patch for each point."""
        self.begin()
        around = max(5, [around, round(around * .6), round(around * .38)][self.level])
        axis, at = unit(np.asarray(axis, float)), np.asarray(at, float)
        s = unit(np.cross(axis, V(0, 0, 1) if abs(axis[2]) < .9 else V(1, 0, 0)))
        t = np.cross(axis, s)
        prof = np.asarray(profile, float)
        if v is None:
            d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))])
            v = 1 - d / max(d[-1], 1e-9)
        rows, uv = [], []
        for (r, y), vv in zip(prof, v):
            row, places = [], []
            for i in range(around + 1):
                a = start + 2 * math.pi * (i % around) / around
                rr, yy = r, y
                if dent:
                    rr, yy = dent(a, r, y)
                row.append(at + rr * (math.cos(a) * s + math.sin(a) * t) + yy * axis)
                places.append(self.on(rect, u[0] + (u[1] - u[0]) * i / around, vv))
            rows.append(row)
            uv.append(places)
        # Profile upwards, around to the left of it: outside.
        rows, uv = np.array(rows), uv
        for i in range(len(rows) - 1):
            for j in range(around):
                q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                self.face([rows[a] for a in q], [uv[a[0]][a[1]] for a in q], tint, METAL.get(rect, 0) if metal is None else metal, crease)

    def line(self, points, r, sides, rect, tint=1., metal=None, v=(0, 1), turns=None, u0=None, caps=True, crease=70, smooth=0):
        """A rod, wire, cord or rope along points. `turns` metres of strip per metre. `r` may be a list."""
        self.begin()
        p = np.asarray(points, float)
        if smooth and self.level < 2 and len(p) > 2:
            p = spline(p, max(1, [smooth, smooth // 2, 1][self.level]))
        sides = max(3, [sides, round(sides * .7), 3][self.level])
        r = np.broadcast_to(np.asarray(r, float), (len(points),)) if np.ndim(r) else np.full(len(p), float(r))
        if len(r) != len(p):
            r = np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(r)), r)
        d = np.gradient(p, axis=0)
        d /= np.maximum(np.linalg.norm(d, axis=1), 1e-9)[:, None]
        n = unit(np.cross(d[0], V(.21, .33, .92)))
        dist = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        k = DENSE / SIZE if turns is None else turns
        u0 = self.r.random() if u0 is None else u0
        rows, uv = [], []
        for i in range(len(p)):
            n = unit(n - np.dot(n, d[i]) * d[i])
            b = np.cross(d[i], n)
            rows.append([p[i] + r[i] * (math.cos(2 * math.pi * j / sides) * n + math.sin(2 * math.pi * j / sides) * b) for j in range(sides)])
            uv.append([self.on(rect, (u0 + dist[i] * k), v[0] + (v[1] - v[0]) * j / sides) for j in range(sides + 1)])
        m = METAL.get(rect, 0) if metal is None else metal
        for i in range(len(p) - 1):
            for j in range(sides):
                q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                self.face([rows[a][c % sides] for a, c in q], [uv[a][c] for a, c in q], tint, m, crease)
        if caps:
            for row, order, place in ((rows[0], -1, uv[0]), (rows[-1], 1, uv[-1])):
                self.face(row[::order], list(place[:sides])[::order], tint * .8, m)


def spline(p, n):
    """Through all points, n steps between two."""
    q, out = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]), []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for k in range(n):
            t = k / n
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [p[-1]])


SKY = []
for i in range(56):
    z = (i + .5) / 56
    SKY.append((math.sqrt(1 - z * z) * math.cos(i * 2.39996), math.sqrt(1 - z * z) * math.sin(i * 2.39996), z))


def finish(s, reach=.16, deep=.78, foot=None):
    """Triangles to arrays: normals that make a bevel look round, and the dark of the corners in the colour. Checks what a picture would show too late."""
    pos = np.array([t[0] for t in s.tris])
    uv, tint = np.array([t[1] for t in s.tris]), np.array([t[2] for t in s.tris], float)
    metal, part, crease = np.array([t[3] for t in s.tris], float), np.array([t[4] for t in s.tris]), np.array([t[5] for t in s.tris], float)
    cross = np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0])
    area = np.linalg.norm(cross, axis=1)
    n = cross / area[:, None]
    near = {}
    for i, t in enumerate(pos):
        for k in range(3):
            near.setdefault((part[i], *np.rint(t[k] * 1e5).astype(int)), []).append(i)
    normal = np.empty_like(pos)
    for i, t in enumerate(pos):
        for k in range(3):
            who = np.array(near[(part[i], *np.rint(t[k] * 1e5).astype(int))])
            who = who[n[who] @ n[i] > math.cos(math.radians(crease[i]))]
            normal[i, k] = unit((n[who] * area[who, None]).sum(0))
    tree = BVHTree.FromPolygons([Vector(p) for p in pos.reshape(-1, 3)], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(pos))], epsilon=0)
    dark, cache = np.empty((len(pos), 3)), {}
    for i, t in enumerate(pos):
        mid = t.mean(0)
        for k in range(3):
            key = (*np.rint(t[k] * 1e4).astype(int), *np.rint(n[i] * 20).astype(int))
            if key not in cache:
                nn = normal[i, k]
                a = unit(np.cross(nn, V(.3, .9, .21)))
                b = np.cross(nn, a)
                # A step into the face, or the edge itself is what the ray meets.
                at = Vector(t[k] + (mid - t[k]) * .06 + n[i] * .0012)
                hits = 0
                for d in SKY:
                    got = tree.ray_cast(at, Vector(d[0] * a + d[1] * b + d[2] * nn), reach)
                    if got[0] is not None:
                        hits += 1 - .7 * got[3] / reach
                cache[key] = 1 - deep * hits / len(SKY)
            dark[i, k] = cache[key]
    # A closed part with less than no volume is inside out.
    wrong = []
    for k in np.unique(part):
        q = pos[part == k] - pos[part == k].mean((0, 1))
        corner = np.rint(q * 1e5).astype(int)
        edges = {}
        for t in corner:
            for i in range(3):
                e = tuple(sorted((tuple(t[i]), tuple(t[(i + 1) % 3]))))
                edges[e] = edges.get(e, 0) + 1
        if min(edges.values()) < 2:
            continue
        if np.einsum('ij,ij->i', q[:, 0], np.cross(q[:, 1], q[:, 2])).sum() < 0:
            wrong.append(int(k))
    colour = np.clip(tint[:, None] * dark, 0, 1.1)
    if foot:
        colour = colour * foot(pos)
    return dict(pos=pos.reshape(-1, 3), normal=normal.reshape(-1, 3), uv=uv.reshape(-1, 2), colour=np.clip(colour, 0, 1).reshape(-1), metal=np.repeat(metal, 3)), wrong
