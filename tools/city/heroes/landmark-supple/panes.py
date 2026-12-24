"""Runs after model.glb is written and tells the game's glass shader what stands behind each window: off-white blinds or
nothing. The shader (makeGlass in src/client/world/buildings/material.ts) draws curtains and blinds by chance and has no
kind for offices. But a pane may state the size of its window, and then two things follow from the shader's own sums:
curtains hang at a share of the window's half width plus its distance from the middle, so a pane that says it is wide and
far off the middle, while its own points stay close to it, never has one; and blinds hang above the lower edge a window
states, so a window that says it begins 3 m up has none. The idea is from landmark-roy/panes.py; this one keeps the panes
of one window together, so that a blind runs behind both, and lets the model choose who may have blinds.
A pane states its size by lying 64 m off its node's origin; the node carries it back. Colour: half width, height, middle."""
import json, math, struct

HALF, MIDDLE, SQUEEZE, SHOWN = 3.0, 3.0, 24.0, 1.7


def _coded(v): return f"{round(255 * (v * 12.92 if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055)):02x}"
def _dot(a, b): return sum(p * q for p, q in zip(a, b))
def _cross(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def _quaternion(x, y, z):
    """From three axes, by way of the largest part, so that no turn divides by nothing."""
    m = list(zip(x, y, z)); four = [1 + m[0][0] - m[1][1] - m[2][2], 1 - m[0][0] + m[1][1] - m[2][2], 1 - m[0][0] - m[1][1] + m[2][2], 1 + m[0][0] + m[1][1] + m[2][2]]; i = four.index(max(four)); r = math.sqrt(four[i]) * 2
    a, b, c, d, e, f = m[1][0] + m[0][1], m[0][2] + m[2][0], m[2][1] + m[1][2], m[2][1] - m[1][2], m[0][2] - m[2][0], m[1][0] - m[0][1]
    return [v / r for v in ((r * r / 4, a, b, d), (a, r * r / 4, c, e), (b, c, r * r / 4, f), (d, e, f, r * r / 4))[i]]


def state_panes(path, blinds):
    """`blinds` is the name of the pane material whose windows may have blinds. Returns how many windows have and have not."""
    raw = path.read_bytes(); n = struct.unpack_from("<I", raw, 12)[0]; doc = json.loads(raw[20:20 + n]); blob = bytearray(raw[28 + n:]); acc, views, count = doc["accessors"], doc["bufferViews"], [0, 0]

    def load(i, size, kind): a = acc[i]; v = struct.unpack_from(f"<{a['count'] * size}{kind}", blob, views[a["bufferView"]].get("byteOffset", 0) + a.get("byteOffset", 0)); return v if size == 1 else [v[k:k + size] for k in range(0, len(v), size)]
    def store(data, kind, number, component, **more): views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)}); blob.extend(data); acc.append({"bufferView": len(views) - 1, "componentType": component, "count": number, "type": kind, **more}); return len(acc) - 1

    slots = {m["name"]: i for i, m in enumerate(doc["materials"])}
    for node in list(doc["nodes"]):
        for child in list(node.get("children", [])):
            at = doc["nodes"][child]
            if "mesh" not in at: continue
            mesh = doc["meshes"][at["mesh"]]
            for prim in list(mesh["primitives"]):
                kind = doc["materials"][prim["material"]]["name"]
                if not kind.startswith("glass"): continue
                if "rotation" in at or "scale" in at: raise ValueError(f"{at['name']}: a turned pane")
                pos, nor, idx = load(prim["attributes"]["POSITION"], 3, "f"), load(prim["attributes"]["NORMAL"], 3, "f"), load(prim["indices"], 1, "I"); mesh["primitives"].remove(prim); windows = []
                for t in zip(*[iter(idx)] * 3):  # what looks the same way, lies in one plane and stands in one column is one window
                    z = nor[t[0]]; up = [0.0, 1.0, 0.0] if abs(z[1]) < 0.7 else [1.0, 0.0, 0.0]; up = [u - _dot(up, z) * v for u, v in zip(up, z)]; l = math.sqrt(_dot(up, up)); up = [u / l for u in up]; x = _cross(up, z); s = [_dot(pos[i], x) for i in t]; d = _dot(pos[t[0]], z)
                    for w in windows:
                        if _dot(w["z"], z) > 0.999 and abs(w["d"] - d) < 0.01 and min(max(s), w["s1"]) - max(min(s), w["s0"]) > 0.02: w["t"].append(t); w["s0"] = min(w["s0"], *s); w["s1"] = max(w["s1"], *s); break
                    else: windows.append({"z": z, "up": up, "x": x, "d": d, "s0": min(s), "s1": max(s), "t": [t]})
                for w in windows:
                    squeeze = SQUEEZE if w["s1"] - w["s0"] < 2.4 else 160.0  # the sums hold only close to the middle
                    ids = sorted({i for t in w["t"] for i in t}); mid = (w["s0"] + w["s1"]) / 2; v = [_dot(pos[i], w["up"]) for i in ids]; low, tall = min(v), max(v) - min(v); shown = min(tall, SHOWN); ky = tall / shown; may = kind == blinds; count[not may] += 1
                    p = [(64 + (_dot(pos[i], w["x"]) - mid) / squeeze, -64 + (h - low) / ky, 0.0) for i, h in zip(ids, v)]; order = [ids.index(i) for t in w["t"] for i in t]; name = f"glass#{_coded(HALF / 3)}{_coded(shown / 4)}{_coded((MIDDLE + 3) / 6)}@0.9" + ("" if may else "!1")
                    if name not in slots: slots[name] = len(doc["materials"]); doc["materials"].append({"name": name})
                    a = store(struct.pack(f"<{len(p) * 3}f", *[c for q in p for c in q]), "VEC3", len(p), 5126, min=[min(q[i] for q in p) for i in range(3)], max=[max(q[i] for q in p) for i in range(3)]); b = store(struct.pack(f"<{len(p) * 3}f", *[0.0, 0.0, 1.0] * len(p)), "VEC3", len(p), 5126); c = store(struct.pack(f"<{len(order)}I", *order), "SCALAR", len(order), 5125)
                    doc["meshes"].append({"primitives": [{"attributes": {"POSITION": a, "NORMAL": b}, "indices": c, "material": slots[name]}]}); base = at.get("translation", [0, 0, 0])
                    made = {"name": f"{at['name']}:pane{sum(count)}", "mesh": len(doc["meshes"]) - 1, "rotation": _quaternion(w["x"], w["up"], w["z"]), "scale": [squeeze, ky, 1.0], "translation": [base[i] + w["x"][i] * (mid - 64 * squeeze) + w["up"][i] * (low + 64 * ky) + w["z"][i] * w["d"] for i in range(3)]}
                    if "extras" in at: made["extras"] = at["extras"]
                    node["children"].append(len(doc["nodes"])); doc["nodes"].append(made)
            if not mesh["primitives"]: node["children"].remove(child); del at["mesh"]
    keep = [i for i, m in enumerate(doc["meshes"]) if m["primitives"]]; new = {m: i for i, m in enumerate(keep)}; doc["meshes"] = [doc["meshes"][m] for m in keep]  # an empty mesh is not allowed
    for node in doc["nodes"]:
        if "mesh" in node: node["mesh"] = new[node["mesh"]]
    doc["buffers"][0]["byteLength"] = len(blob); text = json.dumps(doc, separators=(",", ":")).encode(); text += b" " * (-len(text) % 4); blob += b"\0" * (-len(blob) % 4)
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob)) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(blob), b"BIN\0") + blob); return count
