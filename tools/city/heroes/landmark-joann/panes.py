"""Runs after model.glb is written. The game's glass shader hangs curtains and blinds behind panes and picks the kind by
chance (makeGlass in src/client/world/buildings/material.ts). It has no kind for offices. A pane that states its size, and
whose place across the window is always near the middle, gets off-white blinds or nothing: the curtains start further out.
So every upright pane becomes a node of its own: 64 m off its origin, which is how a pane says that it states its size, and
squeezed across. Its colour holds half width, height and middle, as `paneLook` in facade.ts writes them."""
import json, math, struct
from pathlib import Path

WIDE, HIGH, MIDDLE, SQUEEZE = 3.0, 1.7, 2.64, 20.0  # the height is shown as 1.7 m at most, so that the room behind stays a room


def coded(v):
    """A plain number as the two digits of a colour that the compiler turns back into that number."""
    return f"{round(255 * (v * 12.92 if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055)):02x}"


def turn(x, y, z):
    """The quaternion for three axes."""
    m = ((x[0], y[0], z[0]), (x[1], y[1], z[1]), (x[2], y[2], z[2])); t = m[0][0] + m[1][1] + m[2][2]
    if t > 0: s = math.sqrt(t + 1) * 2; return [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]
    i = max(range(3), key=lambda k: m[k][k]); j, k = (i + 1) % 3, (i + 2) % 3; s = math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]) * 2; q = [0.0] * 4
    q[i], q[j], q[k], q[3] = s / 4, (m[j][i] + m[i][j]) / s, (m[k][i] + m[i][k]) / s, (m[k][j] - m[j][k]) / s
    return q


def office_panes(path):
    raw = path.read_bytes(); n = struct.unpack_from("<I", raw, 12)[0]; doc = json.loads(raw[20:20 + n]); blob = bytearray(raw[28 + n:]); acc, views, count = doc["accessors"], doc["bufferViews"], 0

    def load(i, size, kind): a = acc[i]; v = struct.unpack_from(f"<{a['count'] * size}{kind}", blob, views[a["bufferView"]]["byteOffset"]); return v if size == 1 else [v[k:k + size] for k in range(0, len(v), size)]

    def store(data, kind, number, component, **more):
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)}); blob.extend(data); acc.append({"bufferView": len(views) - 1, "componentType": component, "count": number, "type": kind, **more}); return len(acc) - 1

    dot = lambda a, b: sum(p * q for p, q in zip(a, b)); slots = {m["name"]: i for i, m in enumerate(doc["materials"])}
    for node in list(doc["nodes"]):
        for child in list(node.get("children", [])):
            at = doc["nodes"][child]; mesh = doc["meshes"][at["mesh"]]
            for prim in list(mesh["primitives"]):
                if not doc["materials"][prim["material"]]["name"].startswith("glass"): continue
                pos, nor, idx = load(prim["attributes"]["POSITION"], 3, "f"), load(prim["attributes"]["NORMAL"], 3, "f"), load(prim["indices"], 1, "I"); faces = []
                for t in zip(*[iter(idx)] * 3):  # corners of one pane stand together
                    if faces and set(t) & faces[-1][0]: faces[-1][0].update(t); faces[-1][1].append(t)
                    else: faces.append((set(t), [t]))
                if any(abs(v[1]) > 0.7 for v in nor): raise ValueError(f"{node['name']}: a pane that lies flat")
                mesh["primitives"].remove(prim)
                for corners, tris in faces:
                    ids = sorted(corners); z = nor[ids[0]]; up = [(1.0 if i == 1 else 0.0) - z[i] * z[1] for i in range(3)]; l = math.sqrt(dot(up, up)); up = [v / l for v in up]
                    x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; s, t = [dot(pos[i], x) for i in ids], [dot(pos[i], up) for i in ids]
                    mid, low, tall = (min(s) + max(s)) / 2, min(t), max(t) - min(t); show = min(tall, HIGH); ky = tall / show; depth = dot(pos[ids[0]], z)
                    p = [(64 + (a - mid) / SQUEEZE, -64 + (b - low) / ky, 0.0) for a, b in zip(s, t)]; order = [ids.index(i) for q in tris for i in q]
                    name = f"glass#{coded(1.0)}{coded(show / 4)}{coded((MIDDLE + 3) / 6)}@0.9"
                    if name not in slots: slots[name] = len(doc["materials"]); doc["materials"].append({"name": name})
                    a = store(struct.pack(f"<{len(p) * 3}f", *[v for q in p for v in q]), "VEC3", len(p), 5126, min=[min(q[i] for q in p) for i in range(3)], max=[max(q[i] for q in p) for i in range(3)])
                    b = store(struct.pack(f"<{len(p) * 3}f", *[0.0, 0.0, 1.0] * len(p)), "VEC3", len(p), 5126); c = store(struct.pack(f"<{len(order)}I", *order), "SCALAR", len(order), 5125)
                    doc["meshes"].append({"primitives": [{"attributes": {"POSITION": a, "NORMAL": b}, "indices": c, "material": slots[name]}]})
                    base = at.get("translation", [0, 0, 0]); made = {"name": f"{at['name']}:pane{count}", "mesh": len(doc["meshes"]) - 1, "rotation": turn(x, up, z), "scale": [SQUEEZE, ky, 1.0], "translation": [base[i] + x[i] * (mid - 64 * SQUEEZE) + up[i] * (low + 64 * ky) + z[i] * depth for i in range(3)]}
                    if "extras" in at: made["extras"] = at["extras"]
                    node["children"].append(len(doc["nodes"])); doc["nodes"].append(made); count += 1
            if not mesh["primitives"]: node["children"].remove(child)
    # A mesh without anything in it is not allowed, and neither is a node that nobody holds.
    keep = [i for i, m in enumerate(doc["meshes"]) if m["primitives"]]; new = {m: i for i, m in enumerate(keep)}; doc["meshes"] = [doc["meshes"][m] for m in keep]
    for node in doc["nodes"]:
        if "mesh" in node:
            if node["mesh"] in new: node["mesh"] = new[node["mesh"]]
            else: del node["mesh"]
    doc["buffers"][0]["byteLength"] = len(blob); text = json.dumps(doc, separators=(",", ":")).encode(); text += b" " * (-len(text) % 4)
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob)) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
    return count
