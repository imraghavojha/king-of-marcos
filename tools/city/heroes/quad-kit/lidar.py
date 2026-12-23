"""Slides a model's roof over the 2017 lidar and says how far apart they are.
python3 tools/city/heroes/quad-kit/lidar.py old-main [reach]"""
import json, math, struct, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[4]
slug, reach = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 5
info = json.loads((ROOT / f"tools/city/heroes/{slug}/hero.json").read_text())
blob = (ROOT / f"tools/city/heroes/{slug}/model.glb").read_bytes()
n = struct.unpack_from("<I", blob, 12)[0]; doc = json.loads(blob[20:20 + n]); data = blob[28 + n:]
def array(i):
    a = doc["accessors"][i]; v = doc["bufferViews"][a["bufferView"]]; k = {"VEC3": 3, "SCALAR": 1}[a["type"]]
    return np.frombuffer(data, {5126: "<f4", 5125: "<u4"}[a["componentType"]], a["count"] * k, v["byteOffset"]).reshape(-1, k)
def turn(q):
    x, y, z, w = q
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
(ox, oy, oz), yaw = info["origin"], info["yaw"]; c, s = math.cos(yaw), math.sin(yaw)
CELL, R = 0.5, 45 if slug == "old-main" else 80
size = int(2 * R / CELL); top = np.full((size, size), -np.inf)
for i in doc["scenes"][0]["nodes"]:
    node = doc["nodes"][i]
    if "children" not in node or node["extras"].get("set"): continue
    M, t = turn(node["rotation"]), np.array(node["translation"])
    for j in node["children"]:
        kid = doc["nodes"][j]
        if kid.get("extras"): continue
        for prim in doc["meshes"][kid["mesh"]]["primitives"]:
            p = (array(prim["attributes"]["POSITION"]) + np.array(kid["translation"])) @ M.T + t
            w = np.stack([p[:, 0] * c + p[:, 2] * s, p[:, 1], -p[:, 0] * s + p[:, 2] * c], 1)
            tri = w[array(prim["indices"])[:, 0]].reshape(-1, 3, 3)
            for a, b, d in tri:
                lo, hi = np.minimum(np.minimum(a, b), d), np.maximum(np.maximum(a, b), d)
                x0, x1, z0, z1 = math.ceil((lo[0] + R) / CELL), math.floor((hi[0] + R) / CELL), math.ceil((lo[2] + R) / CELL), math.floor((hi[2] + R) / CELL)
                if x1 < x0 or z1 < z0 or x0 < 0 or z0 < 0 or x1 >= size or z1 >= size: continue
                det = (b[2] - d[2]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[2] - d[2])
                if abs(det) < 1e-9: continue
                X, Z = np.meshgrid(np.arange(x0, x1 + 1) * CELL - R, np.arange(z0, z1 + 1) * CELL - R)
                u = ((b[2] - d[2]) * (X - d[0]) + (d[0] - b[0]) * (Z - d[2])) / det; v = ((d[2] - a[2]) * (X - d[0]) + (a[0] - d[0]) * (Z - d[2])) / det
                inside = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6); y = u * a[1] + v * b[1] + (1 - u - v) * d[1]
                part = top[z0:z1 + 1, x0:x1 + 1]; part[inside] = np.maximum(part[inside], y[inside])
frame = json.loads((ROOT / "data/geo/frame.json").read_text()); roof = np.load(ROOT / "data/raw/roof.npy", mmap_mode="r")
i0, j0 = int(round(ox - R + 2250)) - reach - 1, int(round(oz - R + 1440)) - reach - 1; w = np.array(roof[j0:j0 + 2 * R + 2 * reach + 4, i0:i0 + 2 * R + 2 * reach + 4], float)
w[~np.isfinite(w) | (w < 1)] = np.nan; w -= frame["elevationOffset"] + oy
ok = np.argwhere(top > 5); X, Z = ok[:, 1] * CELL - R + ox, ok[:, 0] * CELL - R + oz; H = top[ok[:, 0], ok[:, 1]]
best = []
for dx in np.arange(-reach, reach + .01, .5):
    for dz in np.arange(-reach, reach + .01, .5):
        i, j = np.round(X + dx + 2250).astype(int) - i0, np.round(Z + dz + 1440).astype(int) - j0
        L = w[np.clip(j, 0, w.shape[0] - 1), np.clip(i, 0, w.shape[1] - 1)]; good = np.isfinite(L) & (L > 3)
        d = np.abs(H - L)[good]; best.append((float(np.minimum(d, 4).sum() + 4 * (~good).sum()) / len(H), dx, dz, float(np.median(d)), float(np.median((H - L)[good])), good.mean()))
best.sort()
print(slug, "mean miss, shift x, shift z, median, bias, cover"); [print("  ", *(round(float(v), 2) for v in b)) for b in best[:3]]
print("   as placed", *(round(float(v), 2) for v in next(b for b in best if b[1] == 0 and b[2] == 0)))
