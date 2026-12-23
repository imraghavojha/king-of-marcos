"""Writes objects as a GLB: position, normal, indices, material names, extras. Blender axes in, glTF axes out."""
import json
import struct
from array import array

from vec import Matrix, area2, triangulate


def flat_triangles(P, n):
    """Splits a flat polygon; convex ones as a fan."""
    if len(P) == 3:
        return [(0, 1, 2)]
    k = max(range(3), key=lambda i: abs(n[i]))
    u, v = ((1, 2), (2, 0), (0, 1))[k]
    q = [(p[u], p[v]) for p in P]
    if n[k] < 0:
        q = [(b, a) for a, b in q]
    if len(P) == 4 or all((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) >= -1e-9 for a, b, c in zip(q, q[1:] + q[:1], q[2:] + q[:2])):
        return [(0, i, i + 1) for i in range(1, len(P) - 1)]
    return triangulate(q) if area2(q) > 0 else [(c, b, a) for a, b, c in triangulate(q[::-1])]


def newell(P):
    x = y = z = 0.0
    for a, b in zip(P, P[1:] + P[:1]):
        x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1])
    k = (x * x + y * y + z * z) ** .5
    return (x / k, y / k, z / k) if k > 1e-14 else None


def write(path, objects):
    blob, views, access, materials, meshes, nodes, mats = bytearray(), [], [], [], [], [], {}

    def push(data, kind, target, count, shape, extra=None):
        while len(blob) % 4:
            blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data) * data.itemsize, "target": target}); blob.extend(data.tobytes())
        access.append({"bufferView": len(views) - 1, "componentType": kind, "count": count, "type": shape, **(extra or {})})
        return len(access) - 1
    index = {id(o): i for i, o in enumerate(objects)}
    tris = 0
    for o in objects:
        m = o.mesh; prims = []
        if m and m.f:
            faces = [[m.v[i] for i in f] for f in m.f]
            normals = [newell(p) for p in faces]
            soft = {}
            for f, n, s in zip(m.f, normals, m.s):
                if s and n:
                    for i in f:
                        a = soft.setdefault(i, [0, 0, 0]); a[0] += n[0]; a[1] += n[1]; a[2] += n[2]
            groups = {}
            for f, p, n, s, mat in zip(m.f, faces, normals, m.s, m.m):
                if n is None:
                    continue
                pos, nor, idx, seen = groups.setdefault(mat, (array("f"), array("f"), array("I"), {}))
                ids = []
                for i, q in zip(f, p):
                    if s:
                        k = seen.get(i)
                        if k is None:
                            a = soft[i]; l = (a[0] ** 2 + a[1] ** 2 + a[2] ** 2) ** .5 or 1
                            k = seen[i] = len(pos) // 3
                            pos.extend((q[0], q[2], -q[1])); nor.extend((a[0] / l, a[2] / l, -a[1] / l))
                    else:
                        k = len(pos) // 3
                        pos.extend((q[0], q[2], -q[1])); nor.extend((n[0], n[2], -n[1]))
                    ids.append(k)
                for t in flat_triangles(p, n):
                    idx.extend((ids[t[0]], ids[t[1]], ids[t[2]]))
            for mat, (pos, nor, idx, _) in groups.items():
                if not idx:
                    continue
                if mat not in mats:
                    mats[mat] = len(materials); materials.append({"name": mat})
                lo = [min(pos[k::3]) for k in range(3)]; hi = [max(pos[k::3]) for k in range(3)]
                n = len(pos) // 3; tris += len(idx) // 3
                prims.append({"attributes": {"POSITION": push(pos, 5126, 34962, n, "VEC3", {"min": lo, "max": hi}), "NORMAL": push(nor, 5126, 34962, n, "VEC3")}, "indices": push(idx, 5125, 34963, len(idx), "SCALAR"), "material": mats[mat]})
        node = {"name": o.name}
        if prims:
            node["mesh"] = len(meshes); meshes.append({"primitives": prims})
        w = o.world() if o.parent is None else o.parent.world().inverted() @ o.world()
        r, t = w.r, w.t
        ax = (0, 2, 1); sg = (1, 1, -1)                 # C M C^-1 for (x, y, z) -> (x, z, -y)
        node["matrix"] = [sg[i] * sg[j] * r[ax[i]][ax[j]] if i < 3 else 0.0 for j in range(3) for i in range(4)] + [t[0], t[2], -t[1], 1.0]
        if o.props:
            node["extras"] = o.props
        nodes.append(node)
    roots = []
    for o in objects:
        if o.parent is None:
            roots.append(index[id(o)])
        else:
            nodes[index[id(o.parent)]].setdefault("children", []).append(index[id(o)])
    doc = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": roots}], "nodes": nodes, "meshes": meshes, "materials": materials, "accessors": access, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4); blob.extend(b"\0" * (-len(blob) % 4))
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(text) + len(blob)) + struct.pack("<II", len(text), 0x4E4F534A) + text + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob))
    return tris
