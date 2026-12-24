"""Which rooms show through the doors that stand open, from further off than the game draws rooms? Writes seen.json of a hall, which finish.py reads.
   python3 model.py --all-inside && python3 ../dorm-lantana/seen.py <slug> [triangles to spend] && python3 model.py
Needs numpy. The same as landmark-joann/seen.py, but the places to look from come from the model: 17 and 28 m before every open door, from three sides.
Run it again after moving walls, floors or open doors."""
import json, math, struct, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

HERE, W, H, LEAST, NEAR, SPEND = Path(__file__).resolve().parent.parent / sys.argv[1], 640, 400, 40, 15.0, int(sys.argv[2]) if len(sys.argv) > 2 else 4000
EYES = json.loads(Path(f"/tmp/{sys.argv[1]}-eyes.json").read_text())


def scene():
    b = (HERE / "model.glb").read_bytes(); n = struct.unpack_from("<I", b, 12)[0]; J, B = json.loads(b[20:20 + n]), b[28 + n:]; T, O = [], []

    def load(i): a = J["accessors"][i]; k = {"VEC3": 3, "SCALAR": 1}[a["type"]]; return np.frombuffer(B, np.float32 if a["componentType"] == 5126 else np.uint32, a["count"] * k, J["bufferViews"][a["bufferView"]]["byteOffset"]).reshape(-1, 3)
    def turn(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    put = lambda P, N: (P * np.array(N.get("scale", [1, 1, 1]))) @ turn(N.get("rotation", [0, 0, 0, 1])).T + np.array(N.get("translation", [0, 0, 0]))
    names = []
    for r in J["scenes"][0]["nodes"]:
        N = J["nodes"][r]
        if N["name"] == "far": continue
        names.append(N["name"])
        for c in N.get("children", []):
            K = J["nodes"][c]
            for p in J["meshes"][K["mesh"]]["primitives"]:
                P = put(put(load(p["attributes"]["POSITION"]).astype(float), K), N); T.append(np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)[load(p["indices"])]); O.append(np.full(len(T[-1]), len(names) - 1 if K.get("extras", {}).get("inside") else -1))
    return names, np.concatenate(T), np.concatenate(O)


def look(eye_):
    eye, aim = [np.array([float(v) for v in q.split(",")]) for q in eye_.split(">")]; names, T, O = scene(); f = W / 2 / math.tan(math.radians(35)); w = aim - eye; w /= np.linalg.norm(w); r = np.cross(w, [0, 0, 1]); r /= np.linalg.norm(r); u = np.cross(r, w)
    keep = ((eye - T[:, 0]) * np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])).sum(1) > 0; T, O = T[keep] - eye, O[keep]; V = np.stack([T @ r, T @ u, T @ w], -1); keep = (V[:, :, 2] > 0.15).all(1); V, O = V[keep], O[keep]
    X, Y, D = W / 2 + f * V[:, :, 0] / V[:, :, 2], H / 2 - f * V[:, :, 1] / V[:, :, 2], 1 / V[:, :, 2]; who, deep = np.full((H, W), -1), np.zeros((H, W))
    x0, x1, y0, y1 = [np.clip(q, 0, m).astype(int) for q, m in ((np.floor(X.min(1)), W), (np.ceil(X.max(1)) + 1, W), (np.floor(Y.min(1)), H), (np.ceil(Y.max(1)) + 1, H))]
    for i in np.nonzero((x1 > x0) & (y1 > y0))[0]:
        (a, b, c), (d, e, g) = X[i], Y[i]; det = (e - g) * (a - c) + (c - b) * (d - g)
        if abs(det) < 1e-9: continue
        yy, xx = np.mgrid[y0[i]:y1[i], x0[i]:x1[i]] + 0.5; p = ((e - g) * (xx - c) + (c - b) * (yy - g)) / det; q = ((g - d) * (xx - c) + (a - c) * (yy - g)) / det; m = (p >= 0) & (q >= 0) & (p + q <= 1); z = p * D[i, 0] + q * D[i, 1] + (1 - p - q) * D[i, 2]
        s = deep[y0[i]:y1[i], x0[i]:x1[i]]; m &= z > s; s[m] = z[m]; who[y0[i]:y1[i], x0[i]:x1[i]][m] = O[i]
    ids, n = np.unique(np.where(deep < 1 / NEAR, who, -1), return_counts=True); return {names[a]: int(k) for a, k in zip(ids, n) if a >= 0}


if __name__ == "__main__":
    most = {}
    with ProcessPoolExecutor(2) as pool:
        for found in pool.map(look, EYES):
            for name, k in found.items(): most[name] = max(most.get(name, 0), k)
    if not most: raise SystemExit("Nothing seen: build with --all-inside first")
    names, _, O = scene(); cost = dict(zip(names, np.bincount(O[O >= 0], minlength=len(names)))); shown, spent = [], 0
    for name, k in sorted(most.items(), key=lambda q: (-q[1] / cost[q[0]], q[0])):
        if k >= LEAST and spent + cost[name] <= SPEND: shown.append(name); spent += int(cost[name])
    lost = sorted(((k, int(cost[n]), n) for n, k in most.items() if n not in shown and k >= LEAST), reverse=True)
    (HERE / "seen.json").write_text(json.dumps(sorted(shown), indent=0) + "\n"); print(f"{len(shown)} of {len(most)} panels that show at all go outside, {spent} triangles; left out, pixels and triangles:", lost[:25])
