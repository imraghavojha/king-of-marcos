"""Puts the models of models.py on panels and gives walls and floors their wear. Plain Python: model.py runs without Blender."""

import json
import math
import struct
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
PLACES = json.loads((HERE.parents[2] / "buildings/prints.json").read_text())
GRID, PRINT = 1 / 8192, "prints#a0a0a0@0"
_made = {}


def model(name, folder=HERE):
    """{material: (corners, triangles)}; a corner is x y z, normal, occlusion, dirt, brightness, place on its print."""
    path = Path(folder) / f"{name}.bin"
    if path in _made:
        return _made[path]
    if not path.exists() and path.parent == HERE:
        # A clean source checkout can build just the parts a house uses.
        import runpy
        makers = runpy.run_path(str(HERE / "models.py"))["ALL"]
        makers[name]()
    raw = zlib.decompress(path.read_bytes())
    n, o, out = *struct.unpack_from("<I", raw, 0), 4, {}
    for _ in range(n):
        k, v, t = struct.unpack_from("<BII", raw, o)
        o += 9
        mat = raw[o : o + k].decode()
        o += k
        rows = [
            (x * GRID, y * GRID, z * GRID, a / 32000, b / 32000, c / 32000, ao / 255, d / 255, g / 127, pu / 1000, pv / 1000)
            for x, y, z, a, b, c, ao, d, g, pu, pv in struct.iter_unpack("<6h3B2H", raw[o : o + v * 19])
        ]
        o += v * 19
        out[mat] = (rows, struct.unpack_from(f"<{t}H", raw, o))
        o += t * 2
    _made[path] = out
    return out


def stamp(m, name, at=(0, 0, 0), turn=0.0, mirror=False, size=1.0, swap=None, gain=1.0, dirt=0.0, tip=0.0, folder=HERE):
    """Adds a model to a mesh. `swap` gives other materials for some of its own, `tip` leans it about its x axis."""
    c, s, ct, st, f, swap = math.cos(turn), math.sin(turn), math.cos(tip), math.sin(tip), -1 if mirror else 1, swap or {}

    def way(x, y, z):
        x *= f
        y, z = y * ct - z * st, y * st + z * ct
        return (x * c - y * s, x * s + y * c, z)

    for mat, (rows, idx) in model(name, folder).items():
        spot = None
        if mat.startswith("prints#"):
            mat, key = mat.split(":")
            spot = PLACES[key]
        mat = swap.get(mat, mat)
        pos, nor, out = m._part(mat)
        base = len(pos)
        shade = m.shades.setdefault(mat, {})
        own = 0.0 if spot else float(mat.split("@")[1].split("!")[0]) if "@" in mat else 0.3
        for i, (x, y, z, a, b, d, ao, dd, g, pu, pv) in enumerate(rows):
            q = way(x * size, y * size, z * size)
            pos.append((at[0] + q[0], at[1] + q[1], at[2] + q[2]))
            nor.append(way(a, b, d))
            shade[base + i] = (ao, 0.0 if spot else min(1, own + dirt + dd), g * gain)
            if spot:
                m.spots.setdefault(mat, {})[base + i] = (
                    (spot[0] + spot[2] * (1 - pu if mirror else pu)) / 256,
                    (spot[1] + spot[3] * pv) / 256,
                )
        out.extend(
            base + i for t in range(0, len(idx), 3) for i in ((idx[t], idx[t + 2], idx[t + 1]) if mirror else idx[t : t + 3])
        )


def quad(m, points, material, toward, shade):
    """A flat face whose corners have their own (occlusion, dirt, brightness)."""
    n0 = len(m._part(material)[0])
    m.face(points, material, toward)
    pos = m.parts[material][0]
    at = {tuple(map(float, p)): v for p, v in zip(points, shade)}
    for i in range(n0, len(pos)):
        m.shades.setdefault(material, {})[i] = at[pos[i]]


def poster(m, name, at, w, right, up=(0, 0, 1), out=0.004, h=None, gain=1.0):
    """A print on a wall: `at` is its middle on the wall, `w` its width in metres; the height follows from the print."""
    x, y, pw, ph = PLACES[name]
    h = h or w * ph / pw
    n = (right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0])
    pos, nor, idx = m._part(PRINT)
    k = len(pos)
    for (a, b), (u, v) in zip(((-1, -1), (1, -1), (1, 1), (-1, 1)), ((x, y + ph), (x + pw, y + ph), (x + pw, y), (x, y))):
        pos.append(tuple(at[i] + right[i] * a * w / 2 + up[i] * b * h / 2 + n[i] * out for i in range(3)))
        nor.append(n)
        m.shades.setdefault(PRINT, {})[len(pos) - 1] = (0.9, 0.0, gain)
        m.spots.setdefault(PRINT, {})[len(pos) - 1] = (u / 256, v / 256)
    idx.extend((k, k + 1, k + 2, k, k + 2, k + 3))


def wear(panel, step, look):
    """Cuts the large faces of a panel's meshes into cells no longer than `step` and asks `look(point, normal, material)`, in the axes of the
    building, for (occlusion, dirt or -1, brightness[, material]) at each corner. None leaves a face as it is. Splitting depends only on an edge, so neighbours fit."""
    c, s = math.cos(panel.yaw), math.sin(panel.yaw)
    for (origin, *_), m in panel.meshes.items():
        world = lambda p: (origin[0] + p[0] * c - p[1] * s, origin[1] + p[0] * s + p[1] * c, origin[2] + p[2])
        for mat in list(m.parts):
            pos, nor, idx = m.parts[mat]
            old = m.shades.get(mat, {})
            if mat in m.spots:
                continue
            fresh, seen = {}, {}

            def put(p, n, name, sh):
                part = fresh.setdefault(name, ([], [], [], {}))
                key = (name, *(round(v, 4) for v in p), *(round(v, 2) for v in n))
                if key not in seen:
                    seen[key] = len(part[0])
                    part[0].append(p)
                    part[1].append(n)
                    part[3][seen[key]] = sh
                part[2].append(seen[key])

            for t in range(0, len(idx), 3):
                ids = idx[t : t + 3]
                tri = [pos[i] for i in ids]
                n = nor[ids[0]]
                wn = (n[0] * c - n[1] * s, n[0] * s + n[1] * c, n[2])
                mid = world(tuple(sum(p[k] for p in tri) / 3 for k in range(3)))
                base = look(mid, wn, mat)
                if base is None:
                    for i in ids:
                        put(pos[i], nor[i], mat, old.get(i, (1.0, -1.0, 1.0)))
                    continue
                todo = [tri]
                while todo:
                    a, b, d = todo.pop()
                    cut = [math.dist(p, q) > step for p, q in ((a, b), (b, d), (d, a))]
                    if any(cut):
                        # Turn it until the first edge is cut and, with two cut, the last one is whole.
                        while not cut[0] or (sum(cut) == 2 and cut[2]):
                            a, b, d = b, d, a
                            cut = cut[1:] + cut[:1]
                        h = lambda p, q: (
                            tuple((p[k] + q[k]) / 2 for k in range(3)) if p <= q else tuple((q[k] + p[k]) / 2 for k in range(3))
                        )
                        e = h(a, b)
                        if sum(cut) == 1:
                            todo += [[a, e, d], [e, b, d]]
                        elif sum(cut) == 2:
                            g = h(b, d)
                            todo += [[a, e, g], [e, b, g], [a, g, d]]
                        else:
                            g, i = h(b, d), h(d, a)
                            todo += [[a, e, i], [e, b, g], [i, g, d], [e, g, i]]
                        continue
                    for p in (a, b, d):
                        got = look(world(p), wn, mat) or (1.0, -1.0, 1.0)
                        put(p, n, base[3] if len(base) > 3 else mat, got[:3])
            del m.parts[mat]
            m.shades.pop(mat, None)
            for name, (pp, nn, ii, ss) in fresh.items():
                q = m._part(name)
                k = len(q[0])
                q[0].extend(pp)
                q[1].extend(nn)
                q[2].extend(k + i for i in ii)
                m.shades.setdefault(name, {}).update({k + i: v for i, v in ss.items()})


def noise(x, y, seed=0):
    """Smooth 0..1 with features of about one metre."""

    def h(i, j):
        v = math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453
        return v - math.floor(v)

    i, j = math.floor(x), math.floor(y)
    u, v = x - i, y - j
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v
