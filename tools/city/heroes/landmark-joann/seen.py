"""Which rooms show through the open glass from further off than the game draws rooms? Writes seen.json, which model.py reads. Needs numpy.
   python3 model.py --all-inside && python3 seen.py && python3 model.py
Made after seen.py of landmark-roy. It looks from the places below with a plain depth buffer. The game builds rooms within 20 m of the
camera, so only what lies more than NEAR away counts. Of that it takes the panels that give most picture for their triangles, up to SPEND.
Run it again after moving walls, floors or open windows."""
import json, math, struct
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

HERE, W, H, LEAST, NEAR, SPEND = Path(__file__).resolve().parent, 800, 500, 60, 15.0, 1900
EYES = """62,-30.2,6.6>26,-18,8 52,-30,6.4>26,-18,8 44,-29.6,6.2>26,-18,8 44,-29.6,6.2>25,-16,14 36,-29.5,6>25,-15,8 36,-29.5,6>25,-12,16 31,-28,6>25,-14,6 31,-28,6>24,-12,17
33,-40,4>25,-20,8 33,-40,4>25,-18,16 40,-44,5>25,-20,10 27,-36,1.8>25,-18,3 27,-36,1.8>26,-16,12 30,-31,1.8>24,-14,4 60,-50,7>25,-20,10 48,-38,5>25,-19,9 24,-33,1.8>26,-14,5 31,-27,1.8>24,-10,8 70,-30,7>26,-18,9""".split()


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
    with ProcessPoolExecutor(4) as pool:
        for found in pool.map(look, EYES):
            for name, k in found.items(): most[name] = max(most.get(name, 0), k)
    if not most: raise SystemExit("Nothing seen: build with --all-inside first")
    names, _, O = scene(); cost = dict(zip(names, np.bincount(O[O >= 0], minlength=len(names)))); shown, spent = [], 0
    for name, k in sorted(most.items(), key=lambda q: (-q[1] / cost[q[0]], q[0])):
        if k >= LEAST and spent + cost[name] <= SPEND: shown.append(name); spent += int(cost[name])
    lost = sorted(((k, int(cost[n]), n) for n, k in most.items() if n not in shown and k >= LEAST), reverse=True)
    (HERE / "seen.json").write_text(json.dumps(sorted(shown), indent=0) + "\n"); print(f"{len(shown)} of {len(most)} panels that show at all go outside, {spent} triangles; left out, pixels and triangles:", lost[:25])
