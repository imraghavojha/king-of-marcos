"""Tells the game's window shader that a pane belongs to an office: off-white blinds, or nothing. No curtains.

The shader (makeGlass in src/client/world/buildings/material.ts) hangs cloth, blinds or nothing behind a pane by a random number made of the panel's
place in the file and the building's number, so a model cannot name the kind. It can say how large its window is, though: dirt 0.85 to 0.95 marks such
a pane, and the colour then holds half its width, its height and its middle. Cloth hangs only beyond a share of `half width + |middle|` from u = 0.
So each pane becomes a node of its own whose u stays within a few centimetres of 0 in a window that claims to reach 5.6 m: the cloth hangs out of
sight, and the blinds, which go by the true height, stay right. The shader takes u and v from the vertices before the node turns and stretches them.

`office(path)` rewrites a finished model.glb in place. The picture of the pane moves nowhere: only the axes in which it is written change.
"""
import json
import math
import struct

HALF, MIDDLE, SHIFT, SPAN = 3.0, 2.6, 64.0, 0.05  # metres the pane claims; the shader's own shift of u and v; how far u may stray


def srgb(v): return round(255 * (12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055))
def dot(a, b): return sum(p * q for p, q in zip(a, b))
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def unit(a): l = math.sqrt(dot(a, a)); return tuple(p / l for p in a)
def spin(q, v): x, y, z, w = q; t = [2 * p for p in cross((x, y, z), v)]; c = cross((x, y, z), t); return tuple(v[i] + w * t[i] + c[i] for i in range(3))


def quaternion(a, b, c):
    """The turn whose columns are a, b, c."""
    m = ((a[0], b[0], c[0]), (a[1], b[1], c[1]), (a[2], b[2], c[2])); t = m[0][0] + m[1][1] + m[2][2]
    if t > 0: s = 2 * math.sqrt(t + 1); return [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]
    i = max(range(3), key=lambda k: m[k][k]); j, k = (i + 1) % 3, (i + 2) % 3; s = 2 * math.sqrt(max(1 + m[i][i] - m[j][j] - m[k][k], 1e-12)); q = [0.0] * 4
    q[i] = s / 4; q[j] = (m[j][i] + m[i][j]) / s; q[k] = (m[k][i] + m[i][k]) / s; q[3] = (m[k][j] - m[j][k]) / s
    return q


def office(path):
    raw = path.read_bytes(); n = struct.unpack("<I", raw[12:16])[0]; doc = json.loads(raw[20:20 + n]); blob = bytearray(raw[28 + n:]); nodes, meshes, mats = doc["nodes"], doc["meshes"], doc["materials"]
    slots = {m["name"]: i for i, m in enumerate(mats)}

    def read(i, count, code): a = doc["accessors"][i]; at = doc["bufferViews"][a["bufferView"]]["byteOffset"]; v = struct.unpack_from(f"<{a['count'] * count}{code}", blob, at); return [v[k:k + count] for k in range(0, len(v), count)] if count > 1 else list(v)

    def store(values, kind, code, component):
        flat = [q for p in values for q in p] if kind == "VEC3" else values; blob.extend(b"\0" * (-len(blob) % 4))
        doc["bufferViews"].append({"buffer": 0, "byteOffset": len(blob), "byteLength": 4 * len(flat)}); blob.extend(struct.pack(f"<{len(flat)}{code}", *flat)); a = {"bufferView": len(doc["bufferViews"]) - 1, "componentType": component, "count": len(values), "type": kind}
        if kind == "VEC3": a["min"], a["max"] = [[g(struct.unpack("<f", struct.pack("<f", p[i]))[0] for p in values) for i in range(3)] for g in (min, max)]
        doc["accessors"].append(a); return len(doc["accessors"]) - 1

    def material(tall):
        name = "glass#%02x%02x%02x@0.9" % (srgb(HALF / 3), srgb(min(tall / 4, 1)), srgb((MIDDLE + 3) / 6))
        if name not in slots: slots[name] = len(mats); mats.append({"name": name})
        return slots[name]
    made = 0
    for panel in range(len(nodes)):
        if "panel" not in nodes[panel].get("extras", {}): continue
        turn = nodes[panel].get("rotation", [0, 0, 0, 1]); back = [-turn[0], -turn[1], -turn[2], turn[3]]; sheets = {}
        for child in list(nodes[panel].get("children", [])):
            node = nodes[child]; mesh = meshes[node["mesh"]]; keep = []
            for prim in mesh["primitives"]:
                if not mats[prim["material"]]["name"].startswith("glass"): keep.append(prim); continue
                pos, nor, idx = read(prim["attributes"]["POSITION"], 3, "f"), read(prim["attributes"]["NORMAL"], 3, "f"), read(prim["indices"], 1, "I")
                for k in range(0, len(idx), 3):
                    face = unit(nor[idx[k]]); sheets.setdefault((tuple(round(q, 2) + 0.0 for q in face), "inside" in node.get("extras", {})), []).append([tuple(p + t for p, t in zip(pos[i], node["translation"])) for i in idx[k:k + 3]])
            if keep: mesh["primitives"] = keep
            else: nodes[panel]["children"].remove(child); node["gone"] = True
        for (face, inside), tris in sheets.items():
            up = spin(back, (0, 1, 0)); face = unit(face); lean = dot(up, face)
            if abs(lean) > 0.97: raise ValueError(f"{nodes[panel]['name']}: glass that lies flat has no window in the game's shader. Use paint")
            b = unit(tuple(u - lean * f for u, f in zip(up, face))); c = tuple(-f for f in face); a = cross(b, c); points = [p for t in tris for p in t]
            us, vs = [dot(p, a) for p in points], [dot(p, b) for p in points]; mid, low, tall = (min(us) + max(us)) / 2, min(vs), max(vs) - min(vs); sx, sy = max((max(us) - min(us)) / 2 / SPAN, 1e-3), max(tall / 4, 1.0)
            deep = dot(points[0], c); at = [mid * a[i] + low * b[i] + deep * c[i] + SHIFT * sx * a[i] + SHIFT * sy * b[i] for i in range(3)]
            local = [((dot(p, a) - mid) / sx - SHIFT, (dot(p, b) - low) / sy - SHIFT, dot(p, c) - deep) for p in points]
            meshes.append({"primitives": [{"attributes": {"POSITION": store(local, "VEC3", "f", 5126), "NORMAL": store([(0.0, 0.0, -1.0)] * len(local), "VEC3", "f", 5126)}, "indices": store(list(range(len(local))), "SCALAR", "I", 5125), "material": material(tall / sy)}]})
            node = {"name": f"{nodes[panel]['name']}:pane{made}", "translation": at, "rotation": quaternion(a, b, c), "scale": [sx, sy, 1.0], "mesh": len(meshes) - 1}
            if inside: node["extras"] = {"inside": 1}
            nodes[panel].setdefault("children", []).append(len(nodes)); nodes.append(node); made += 1
    for node in nodes:  # a mesh node that held nothing but glass: nobody refers to it any more, and a node outside the scene is ignored
        if node.pop("gone", False): node.pop("mesh")
    doc["buffers"][0]["byteLength"] = len(blob) + (-len(blob) % 4); blob.extend(b"\0" * (-len(blob) % 4)); text = json.dumps(doc, separators=(",", ":")).encode(); text += b" " * (-len(text) % 4)
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob)) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
    return made
