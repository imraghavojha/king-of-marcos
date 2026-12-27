"""Shapes for the machine shop: boxes with rounded edges, prisms, hoses, turned pieces. Imported by models.py; see there for how to run it.

A model is a list of pieces. Every piece has a palette material ("paint#33373b@0.3"), rounded edges and its own wear.
At the end each corner gets how much sky it sees, so that seams, undersides and the foot of a machine are dark
without a texture of its own. Axes: x right, -y is the side one works at, z up from the floor, metres.
Needs NumPy. Run batch builds through tools/heavy.sh.
"""

import math
import random
import struct
import zlib
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
GRID = 1 / 8192  # corners are stored in whole eighths of a millimetre


def shift(x, y, z):
    m = np.eye(4)
    m[:3, 3] = (x, y, z)
    return m


def spin(axis, a):
    c, s, m = math.cos(a), math.sin(a), np.eye(4)
    i, j = {"X": (1, 2), "Y": (2, 0), "Z": (0, 1)}[axis]
    m[i, i], m[i, j], m[j, i], m[j, j] = c, -s, s, c
    return m


def grow(k):
    m = np.eye(4) * k
    m[3, 3] = 1
    return m


def unit(v):
    n = math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2])
    return v / n if n > 1e-12 else v


def ears(p):
    """Triangles of a flat polygon given as (u, v) points, counter-clockwise or not."""
    n = len(p)
    ids = list(range(n))
    area = sum(p[i][0] * p[(i + 1) % n][1] - p[(i + 1) % n][0] * p[i][1] for i in range(n))
    out = []
    if area < 0:
        ids.reverse()
    cross = lambda a, b, c: (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0])
    while len(ids) > 3:
        for k in range(len(ids)):
            a, b, c = ids[k - 1], ids[k], ids[(k + 1) % len(ids)]
            if cross(a, b, c) <= 1e-12 or any(
                cross(a, b, q) >= -1e-12 and cross(b, c, q) >= -1e-12 and cross(c, a, q) >= -1e-12
                for q in ids
                if q not in (a, b, c)
            ):
                continue
            out.append((a, b, c))
            ids.pop(k)
            break
        else:
            ids.pop(min(range(len(ids)), key=lambda k: abs(cross(ids[k - 1], ids[k], ids[(k + 1) % len(ids)]))))
    out.append(tuple(ids))
    return [t[::-1] for t in out] if area < 0 else out


class Model:
    def __init__(self, name, seed=1, floor=True, folder=HERE):
        self.folder = Path(folder)
        self.name, self.out, self.floor, self.rnd = name, [], floor, random.Random(seed)
        self.at = np.eye(4)

    # ---- pieces
    def _add(self, verts, faces, mat, wear=1.18, sharp=52, gain=1.0, uv=None, edge=()):
        """Takes corners and flat faces that run counter-clockwise from outside. `edge` holds the numbers of the faces that are rounded edges; `wear` is how much paler they are."""
        v = np.asarray(verts, float) @ self.at[:3, :3].T + self.at[:3, 3]
        cut = math.cos(math.radians(sharp))
        near, normal, size = [[] for _ in v], [], []
        for k, f in enumerate(faces):
            q = v[list(f)]
            n = np.zeros(3)
            for i in range(1, len(q) - 1):
                a, b = q[i] - q[0], q[i + 1] - q[0]
                n += (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
            size.append(max(math.sqrt(n @ n) / 2, 1e-7))
            normal.append(unit(n))
            for i in f:
                near[i].append(k)
        for k, f in enumerate(faces):
            corners = []
            me = normal[k]
            for i in f:
                n = np.zeros(3)
                for g in near[i]:
                    if g == k or normal[g] @ me > cut:
                        n += normal[g] * size[g]
                corners.append((v[i], unit(n)))
            if len(f) <= 4:
                tris = [(0, i, i + 1) for i in range(1, len(f) - 1)]
            else:
                x = unit(v[f[1]] - v[f[0]])
                y = np.cross(me, x)
                tris = ears([(v[i] @ x, v[i] @ y) for i in f])
            for t in tris:
                a, b, c = (corners[i][0] for i in t)
                w = np.cross(b - a, c - a)
                if w @ w < 1e-18:
                    continue
                self.out.append(
                    (mat, [corners[i] for i in t], wear if k in edge else 1.0, gain, [uv[i] for i in t] if uv else None)
                )

    def box(self, lo, hi, mat, r=0.006, seg=1, open_="", tilt=None, **more):
        """A box with rounded edges. `open_` names sides nobody sees ("z-"), `tilt` turns it about its middle: (axis, angle)."""
        lo, hi = np.minimum(lo, hi).astype(float), np.maximum(lo, hi).astype(float)
        half, mid = (hi - lo) / 2, (hi + lo) / 2
        r = min(r, min(half) * 0.9)
        skip = open_.split()
        verts, faces, edge, at = [], [], set(), {}

        def put(p):
            key = tuple(round(float(c), 6) for c in p)
            if key not in at:
                at[key] = len(verts)
                verts.append(p)
            return at[key]

        def face(pts, out, rim):
            ids = [put(p) for p in pts]
            ids = [i for k, i in enumerate(ids) if i != ids[k - 1]]
            if len(ids) < 3:
                return
            a, b, c = np.asarray(pts[0]), np.asarray(pts[1]), np.asarray(pts[-1])
            if np.cross(b - a, c - a) @ out < 0:
                ids.reverse()
            if rim:
                edge.add(len(faces))
            faces.append(ids)

        inner = half - r
        if r <= 0 or seg <= 1:
            for k in range(3):
                i, j = (k + 1) % 3, (k + 2) % 3
                for s in (-1, 1):
                    out = np.zeros(3)
                    out[k] = s
                    if "xyz"[k] + ("+" if s > 0 else "-") not in skip:
                        pts = []
                        for u, w in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                            p = np.zeros(3)
                            p[k] = s * half[k]
                            p[i] = u * inner[i]
                            p[j] = w * inner[j]
                            pts.append(p)
                        face(pts, out, False)
                    if r > 0:
                        for t in (-1, 1):  # the edge between sides k and i
                            pts = []
                            for a, w in ((0, -1), (1, -1), (1, 1), (0, 1)):
                                p = np.zeros(3)
                                p[k] = s * (half[k] if a == 0 else inner[k])
                                p[i] = t * (inner[i] if a == 0 else half[i])
                                p[j] = w * inner[j]
                                pts.append(p)
                            out = np.zeros(3)
                            out[k], out[i] = s, t
                            face(pts, out, True)
            if r > 0:
                for s in np.ndindex(2, 2, 2):
                    s = np.array(s) * 2 - 1
                    face([s * (inner + r * np.eye(3)[k]) for k in range(3)], s, True)
        else:
            m = 1 if seg == 2 else 2
            for k in range(3):
                i, j = (k + 1) % 3, (k + 2) % 3
                lines = lambda q: [(-1, a) for a in np.linspace(1, 0, m + 1)] + [(1, a) for a in np.linspace(0, 1, m + 1)]

                def at_(s, u, w):
                    d = np.zeros(3)
                    d[k] = s
                    d[i] = u[0] * math.tan(u[1] * math.pi / 4)
                    d[j] = w[0] * math.tan(w[1] * math.pi / 4)
                    c = np.zeros(3)
                    c[k], c[i], c[j] = s * inner[k], u[0] * inner[i], w[0] * inner[j]
                    return c + unit(d) * r

                for s in (-1, 1):
                    out = np.zeros(3)
                    out[k] = s
                    us = lines(i)
                    for a, (u0, u1) in enumerate(zip(us, us[1:])):
                        for b, (w0, w1) in enumerate(zip(us, us[1:])):
                            flat = a == m and b == m
                            if flat and "xyz"[k] + ("+" if s > 0 else "-") in skip:
                                continue
                            face([at_(s, u0, w0), at_(s, u1, w0), at_(s, u1, w1), at_(s, u0, w1)], out, not flat)
        move = shift(*mid) @ (spin(*tilt) if tilt else np.eye(4))
        verts = np.asarray(verts) @ move[:3, :3].T + move[:3, 3]
        self._add(verts, faces, mat, edge=edge, **more)

    def prism(self, outline, lo, hi, mat, axis="x", r=0.006, seg=1, **more):
        """An outline pushed along an axis. For x the outline is (y, z), for y (x, z), for z (x, y)."""
        put = {"x": lambda p, t: (t, p[0], p[1]), "y": lambda p, t: (p[0], t, p[1]), "z": lambda p, t: (p[0], p[1], t)}[axis]
        lo, hi = min(lo, hi), max(lo, hi)
        p = [np.array(q, float) for q in outline]
        n = len(p)
        if sum(p[i][0] * p[(i + 1) % n][1] - p[(i + 1) % n][0] * p[i][1] for i in range(n)) < 0:
            p.reverse()
        r = min(r, 0.4 * min(np.linalg.norm(p[i] - p[i - 1]) for i in range(n)), (hi - lo) * 0.4)
        ring, rim = [], []
        if r > 0:
            for i in range(n):
                a, b, c = p[i - 1], p[i], p[(i + 1) % n]
                e, f = b + (a - b) / np.linalg.norm(a - b) * r, b + (c - b) / np.linalg.norm(c - b) * r
                steps = [0, 1] if seg == 1 else [0, 0.5, 1]
                for k in steps:
                    ring.append((1 - k) ** 2 * e + 2 * k * (1 - k) * b + k * k * f)
                    rim.append(k < 1)
        else:
            ring, rim = p, [False] * n
        n = len(ring)
        small = []
        for i in range(n):
            a, b, c = ring[i - 1], ring[i], ring[(i + 1) % n]
            u, w = (b - a) / max(np.linalg.norm(b - a), 1e-9), (c - b) / max(np.linalg.norm(c - b), 1e-9)
            q = np.array((-u[1] - w[1], u[0] + w[0]))
            q /= max(np.linalg.norm(q), 1e-9)
            small.append(b + q * r / max(0.5, q @ (-u[1], u[0])))
        verts, faces, edge = [], [], set()
        layers = [(small, lo), (ring, lo + r), (ring, hi - r), (small, hi)] if r > 0 else [(ring, lo), (ring, hi)]
        for pts, t in layers:
            verts += [put(q, t) for q in pts]
        flip = axis == "y"
        way = lambda f: f[::-1] if flip else f
        faces.append(way(list(range(n))[::-1]))
        faces.append(way([len(verts) - n + i for i in range(n)]))
        for l in range(len(layers) - 1):
            for i in range(n):
                if len(layers) == 4 and l != 1 or rim[i]:
                    edge.add(len(faces))
                faces.append(way([l * n + i, l * n + (i + 1) % n, (l + 1) * n + (i + 1) % n, (l + 1) * n + i]))
        self._add(verts, faces, mat, edge=edge, **more)

    def tube(self, path, radius, mat, sides=8, smooth=0, caps=True, **more):
        """A pipe or hose along points. `smooth` puts that many steps of a soft curve between two of them. `radius` may be a list."""
        pts = [np.array(p, float) for p in path]
        if smooth:
            p, out = [pts[0] * 2 - pts[1], *pts, pts[-1] * 2 - pts[-2]], []
            for i in range(1, len(p) - 2):
                for k in range(smooth):
                    t = k / smooth
                    out.append(
                        0.5
                        * (
                            (2 * p[i])
                            + (p[i + 1] - p[i - 1]) * t
                            + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t
                            + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t**3
                        )
                    )
            pts = out + [pts[-1]]
        r = radius if isinstance(radius, (list, tuple)) else [radius] * len(pts)
        verts, faces, up, n = [], [], None, len(pts)
        if smooth and len(r) != n:
            r = [
                r[min(len(r) - 1, i // smooth)]
                + (r[min(len(r) - 1, i // smooth + 1)] - r[min(len(r) - 1, i // smooth)]) * (i % smooth) / smooth
                for i in range(n)
            ]
        for i, q in enumerate(pts):
            d = unit(pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)])
            near = up - d * (up @ d) if up is not None else np.zeros(3)
            up = unit(near) if near @ near > 1e-8 else unit(np.cross(d, (0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0)))
            side = np.cross(d, up)
            verts += [
                q + (up * math.cos(2 * math.pi * k / sides) + side * math.sin(2 * math.pi * k / sides)) * max(r[i], 1e-4)
                for k in range(sides)
            ]
        for i in range(n - 1):
            faces += [
                [i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k]
                for k in range(sides)
            ]
        if caps:
            if r[0] > 0.002:
                faces.append(list(range(sides))[::-1])
            if r[-1] > 0.002:
                faces.append([(n - 1) * sides + k for k in range(sides)])
        self._add(verts, faces, mat, sharp=more.pop("sharp", 62 if sides < 8 else 50), **more)

    def turn(self, profile, at, mat, axis="z", sides=14, **more):
        """Turned on a lathe: (radius, height) pairs about an axis through `at`."""
        way = {"z": lambda c, s, h: (c, s, h), "x": lambda c, s, h: (h, c, s), "y": lambda c, s, h: (s, h, c)}[axis]
        verts, rings, faces = [], [], []
        for rad, h in profile:
            pts = (
                [
                    np.array(at, float) + way(rad * math.cos(2 * math.pi * k / sides), rad * math.sin(2 * math.pi * k / sides), h)
                    for k in range(sides)
                ]
                if rad > 1e-5
                else [np.array(at, float) + way(0, 0, h)]
            )
            rings.append(list(range(len(verts), len(verts) + len(pts))))
            verts += pts
        for a, b in zip(rings, rings[1:]):
            for k in range(sides):
                j = (k + 1) % sides
                if len(a) == 1 and len(b) == 1:
                    break
                faces.append([a[0], b[j], b[k]] if len(a) == 1 else [a[k], a[j], b[0]] if len(b) == 1 else [a[k], a[j], b[j], b[k]])
        self._add(verts, faces, mat, sharp=more.pop("sharp", 40), **more)

    def disc(self, a, b, radius, mat, sides=14, r=0.004, **more):
        """A round piece between two points with a rounded rim: knob, wheel, foot, can."""
        a, b = np.array(a, float), np.array(b, float)
        long = np.linalg.norm(b - a)
        d = (b - a) / long
        r = min(r, long * 0.45, radius * 0.5)
        self.tube([a, a + d * 1e-5 + d * r, b - d * r, b], [radius - r, radius, radius, radius - r], mat, sides, sharp=75, **more)

    def sheet(self, points, mat, gain=1.0, both=False):
        """One flat face, counter-clockwise as seen."""
        for pts in [points, points[::-1]] if both else [points]:
            self._add(pts, [list(range(len(pts)))], mat, gain=gain)

    def print_(self, name, at, w, h, right=(1, 0, 0), up=(0, 0, 1), tint="a0a0a0", gain=1.0):
        """A piece of the sheet of prints on a flat place. `at` is its middle."""
        c, x, y = np.array(at, float), unit(np.array(right, float)) * w / 2, unit(np.array(up, float)) * h / 2
        self._add(
            [c - x - y, c + x - y, c + x + y, c - x + y],
            [[0, 1, 2, 3]],
            f"prints#{tint}@0:{name}",
            gain=gain,
            uv=[(0, 1), (1, 1), (1, 0), (0, 0)],
        )

    def screw(self, at, n, r=0.008, mat="steel#6f7376@0.2"):
        a = np.array(at, float)
        self.tube([a, a + unit(np.array(n, float)) * r * 0.5], [r, r * 0.8], mat, 6)

    # ---- the end
    def finish(self, reach=(0.03, 0.055, 0.09, 0.14, 0.21, 0.31, 0.45, 0.65)):
        """Sky for each corner: the model is filled into cells of 22 mm, and 26 ways out of the corner are walked until one is full."""
        tri = np.array([[c[0] for c in cs] for _, cs, *_ in self.out])
        low = tri[..., 2].min()
        cell = 0.022
        base = tri.reshape(-1, 3).min(0) - 0.7
        full = np.zeros(np.ceil((tri.reshape(-1, 3).max(0) + 0.7 - base) / cell).astype(int) + 1, bool)
        a, b, c = tri[:, 0], tri[:, 1], tri[:, 2]
        steps = np.clip(
            np.ceil(
                np.maximum.reduce([np.linalg.norm(b - a, axis=1), np.linalg.norm(c - b, axis=1), np.linalg.norm(a - c, axis=1)])
                / (cell * 0.8)
            ),
            1,
            200,
        ).astype(int)
        for n in np.unique(steps):
            u, w = np.meshgrid(np.arange(n + 1) / n, np.arange(n + 1) / n)
            keep = u + w <= 1.0001
            u, w = u[keep], w[keep]
            k = steps == n
            for part in np.array_split(np.nonzero(k)[0], max(1, k.sum() * len(u) // 2000000)):
                p = (
                    a[part, None]
                    + (b[part] - a[part])[:, None] * u[None, :, None]
                    + (c[part] - a[part])[:, None] * w[None, :, None]
                )
                full[tuple(((p.reshape(-1, 3) - base) / cell).astype(int).T)] = True
        if self.floor:
            full[:, :, : max(1, int((low - base[2]) / cell))] = True
        rows = [(i, *np.round(p, 4), *np.round(n, 2)) for i, (_, cs, *_) in enumerate(self.out) for p, n in cs]
        _, first, back = np.unique(np.array(rows)[:, 1:], axis=0, return_index=True, return_inverse=True)
        flat = [(p, n) for _, cs, *_ in self.out for p, n in cs]
        P, N = np.array([flat[i][0] for i in first]), np.array([flat[i][1] for i in first])
        rays = 26
        g = math.pi * (3 - math.sqrt(5))
        z = np.sqrt(1 - (np.arange(rays) + 0.5) / rays)
        q = np.sqrt(1 - z * z)
        dome = np.stack([q * np.cos(np.arange(rays) * g), q * np.sin(np.arange(rays) * g), z], 1)
        X = np.cross(N, np.where(np.abs(N[:, 2:]) < 0.9, [[0, 0, 1.0]], [[1.0, 0, 0]]))
        X /= np.linalg.norm(X, axis=1, keepdims=True)
        Y = np.cross(N, X)
        D = dome[None, :, :1] * X[:, None] + dome[None, :, 1:2] * Y[:, None] + dome[None, :, 2:] * N[:, None]
        shut = np.zeros((len(P), rays))
        done = np.zeros((len(P), rays), bool)
        for t in reach:
            at = ((P[:, None] + N[:, None] * 0.024 + D * t - base) / cell).astype(int)
            good = ((at >= 0) & (at < full.shape)).all(2)
            at = np.clip(at, 0, np.array(full.shape) - 1)
            hit = full[at[..., 0], at[..., 1], at[..., 2]] & good & ~done
            shut[hit] = 1 - (t / 0.75) ** 1.5
            done |= hit
        sky = (1 - shut.mean(1))[back.reshape(-1)]
        parts, k = {}, 0
        for mat, cs, shine, gain, uv in self.out:
            v, index, idx = parts.setdefault(mat, ([], {}, []))
            for i, (p, n) in enumerate(cs):
                ao = sky[k]
                k += 1
                foot = max(0.0, 1 - (p[2] - low) / 0.16) if self.floor else 0.0
                grit = random.Random(hash((round(p[0] * 50), round(p[1] * 50), round(p[2] * 50)))).random()
                bright = gain * (1 + (shine - 1) * (0.4 + 1.2 * grit)) * (0.62 + 0.38 * min(1, ao * 1.25)) * (1 - 0.25 * foot)
                row = (
                    *(round(c / GRID) for c in p),
                    *(round(c * 32000) for c in n),
                    round(max(0.16, min(1, ao * 1.12)) * 255),
                    round(min(1, (1 - ao) * 0.55 + foot * 0.35) * 255),
                    round(min(2, bright) * 127),
                    *((round(uv[i][0] * 1000), round(uv[i][1] * 1000)) if uv else (0, 0)),
                )
                if row not in index:
                    index[row] = len(v)
                    v.append(row)
                idx.append(index[row])
        blob = bytearray(struct.pack("<I", len(parts)))
        n = 0
        for mat, (v, _, idx) in parts.items():
            name = mat.encode()
            blob += (
                struct.pack("<BII", len(name), len(v), len(idx))
                + name
                + b"".join(struct.pack("<6h3B2H", *row) for row in v)
                + struct.pack(f"<{len(idx)}H", *idx)
            )
            n += len(idx) // 3
        (self.folder / f"{self.name}.bin").write_bytes(zlib.compress(bytes(blob), 9))
        lo, hi = tri.reshape(-1, 3).min(0), tri.reshape(-1, 3).max(0)
        print(
            f"{self.name:12s} {n:6d} triangles  x {lo[0]:.2f} {hi[0]:.2f}  y {lo[1]:.2f} {hi[1]:.2f}  z {lo[2]:.2f} {hi[2]:.2f}",
            flush=True,
        )
        return n
