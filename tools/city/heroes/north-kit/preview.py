"""Pictures of a model's geometry without the game: plain colours, one sun with shadows, its own lamps. Good for proportions, gaps, things that
float and faces that look the wrong way. It says nothing about the look in the game: ask for pictures for that.

python3 tools/city/heroes/north-kit/preview.py north-music out.png "x,y,z>x,y,z[@fov]" ["..."]   in the building's axes; several views make a sheet
  --in    lamps instead of sun      --cut 4.2   takes away everything above that height      --no-sets   hides the occupation
"""
import ctypes, json, math, re, struct, subprocess, sys, tempfile
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent


def lib():
    out = Path(tempfile.gettempdir()) / "north-raster.so"; src = HERE / "raster.c"
    if not out.exists() or out.stat().st_mtime < src.stat().st_mtime: subprocess.run(["cc", "-O3", "-march=native", "-shared", "-fPIC", "-o", str(out), str(src), "-lm"], check=True)
    return ctypes.CDLL(str(out))


def load(slug, sets=True, inside=True):
    """Triangles in building axes (x, y, z up), a colour, a glow and a glass flag for each."""
    raw = (HERE.parent / slug / "model.glb").read_bytes(); n = struct.unpack_from("<I", raw, 12)[0]; doc = json.loads(raw[20:20 + n]); blob = raw[28 + n:]
    def read(i, kind, width):
        a = doc["accessors"][i]; v = doc["bufferViews"][a["bufferView"]]; return np.frombuffer(blob, kind, a["count"] * width, v.get("byteOffset", 0)).reshape(-1, width)
    looks = []
    for m in doc["materials"]:
        q = re.match(r"^(\w+?)(?:#([0-9a-fA-F]{6}))?(?:@([\d.]+))?(?:!([\d.]+))?$", m["name"]); c = q[2] or "b4b0a8"; looks.append(([int(c[k:k + 2], 16) / 255 for k in (0, 2, 4)], float(q[4] or 0), q[1] == "glass"))
    tris, cols, glow, glass = [], [], [], []
    def turn(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    def walk(i, R, t):
        k = doc["nodes"][i]; e = k.get("extras", {})
        if k.get("name") == "far" or (e.get("set") and not sets) or (e.get("inside") and not inside): return
        T = t + R @ np.array(k.get("translation", [0, 0, 0])); Q = R @ turn(k["rotation"]) if "rotation" in k else R
        if "mesh" in k:
            for p in doc["meshes"][k["mesh"]]["primitives"]:
                v = read(p["attributes"]["POSITION"], "<f4", 3) @ Q.T + T; v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); f = read(p["indices"], "<u4", 1).ravel(); c, g, gl = looks[p["material"]]
                tris.append(v[f].reshape(-1, 9)); m = len(f) // 3; cols.append(np.tile(c, (m, 1))); glow.append(np.full(m, g)); glass.append(np.full(m, gl))
        for c in k.get("children", []): walk(c, Q, T)
    for i in doc["scenes"][0]["nodes"]: walk(i, np.eye(3), np.zeros(3))
    return np.concatenate(tris).astype("<f4"), np.concatenate(cols), np.concatenate(glow), np.concatenate(glass)


def land(slug):
    """The hill around it, from ground.json, with the model's cuts, as triangles."""
    f = HERE.parent / slug / "ground.json"
    if not f.exists(): return None
    g = json.loads(f.read_text()); info = json.loads((HERE.parent / slug / "hero.json").read_text()); z = np.array(g["rows"], float); s = g["step"]
    fine = 8 if s >= 4 else 4 if s >= 2 else 2; from scipy.ndimage import zoom; h, w = z.shape; z = zoom(z, ((h - 1) * fine + 1) / h, order=1, grid_mode=False) if h == w else zoom(z, (((h - 1) * fine + 1) / h, ((w - 1) * fine + 1) / w), order=1); s /= fine
    y, x = np.mgrid[0:z.shape[0], 0:z.shape[1]]; x = g["x0"] + x * s; y = g["y0"] + y * s
    from plan import within
    for c in info.get("cuts", []): inside = within(x, y, c["outline"]); z = np.where(inside, np.minimum(z, c["top"] - info["origin"][1]), z)
    p = np.stack([x, y, z], -1); a, b, c, d = p[:-1, :-1], p[:-1, 1:], p[1:, 1:], p[1:, :-1]; return np.concatenate([np.concatenate([a, b, c], -1).reshape(-1, 9), np.concatenate([a, c, d], -1).reshape(-1, 9)]).astype("<f4")


def view(L, scene, eye, to, fov, W, H, lamps, cut=None):
    tri, col, glow, glass, nrm, sun, shade = scene; eye, to = np.array(eye, float), np.array(to, float); f = to - eye; f /= np.linalg.norm(f); r = np.cross(f, (0, 0, 1)); r /= np.linalg.norm(r); u = np.cross(r, f); k = 1 / math.tan(math.radians(fov) / 2)
    m = np.array([[*(r * k * H / W), -(r @ eye) * k * H / W], [*(u * k), -(u @ eye) * k], [*f, -(f @ eye)]], "<f4"); depth = np.full((H, W), 1e9, "<f4"); ids = np.full((H, W), -1, "<i4"); world = np.zeros((H, W, 3), "<f4"); P = lambda a: a.ctypes.data_as(ctypes.c_void_p)
    solid = ~glass; idx = np.nonzero(solid)[0]; t = np.ascontiguousarray(tri[idx]); L.raster(P(t), len(t), P(m), W, H, P(depth), P(ids), P(world), 0); hit = ids >= 0; real = np.where(hit, idx[np.clip(ids, 0, None)], 0)
    n = nrm[real]; base = col[real] ** 2.2; pos = world
    # a cheap contact shade: how much of the neighbourhood is nearer than this pixel
    ao = np.ones((H, W)); rng = np.random.default_rng(1)
    for q in range(20):
        a, d = q * 2.4, (q % 5 + 1) / 5; rad = np.clip(0.55 * k * H / 2 / np.maximum(depth, 0.3), 2, 90) * d; ys = np.clip(np.arange(H)[:, None] + (math.sin(a) * rad), 0, H - 1).astype(int); xs = np.clip(np.arange(W)[None, :] + (math.cos(a) * rad), 0, W - 1).astype(int)
        dv = pos[ys, xs] - pos; dist = np.linalg.norm(dv, axis=2) + 1e-6; c = np.clip((dv * n).sum(2) / dist - 0.12, 0, 1) * (dist < 1.0); ao -= c * 1.5 / 20
    ao = np.clip(ao, 0.25, 1)[..., None]
    if lamps:
        light = np.full((H, W, 3), 0.10) * (0.7 + 0.3 * n[..., 2:3])
        near = sorted(lamps, key=lambda l: np.linalg.norm(np.array(l[0]) - (eye + to) / 2))[:40]
        for p, c, i in near:
            v = np.array(p) - pos; d2 = (v * v).sum(2) + 0.05; cosine = np.clip((v * n).sum(2) / np.sqrt(d2), 0, 1) * 0.8 + 0.2; light += (cosine / d2 * i / 700)[..., None] * np.array(c)
    else:
        S = shade["m"]; q = pos + n * 0.06; sx = ((q @ S[0, :3] + S[0, 3]) * .5 + .5) * shade["n"]; sy = (.5 - (q @ S[1, :3] + S[1, 3]) * .5) * shade["n"]; sz = q @ S[2, :3] + S[2, 3]; ok = (sx > 0) & (sy > 0) & (sx < shade["n"]) & (sy < shade["n"]); D = shade["d"][np.clip(sy, 0, shade["n"] - 1).astype(int), np.clip(sx, 0, shade["n"] - 1).astype(int)]
        lit = np.where(ok, sz < D + 0.12, True) * np.clip(n @ sun, 0, 1); light = lit[..., None] * np.array([1.5, 1.35, 1.1]) + (0.34 + 0.16 * n[..., 2:3]) * np.array([0.75, 0.9, 1.15])
    img = base * light * ao + base * glow[real][..., None] * 2.5; img[~hit] = (0.55, 0.68, 0.85)
    if glass.any():  # panes darken and cool what is behind them
        gi = np.nonzero(glass)[0]; t = np.ascontiguousarray(tri[gi]); d2 = depth.copy(); i2 = np.full((H, W), -1, "<i4"); L.raster(P(t), len(t), P(m), W, H, P(d2), P(i2), None, 0); g = i2 >= 0; img[g] = img[g] * 0.62 + np.array([0.06, 0.08, 0.10])
    return Image.fromarray((np.clip(img / (1 + img * 0.18), 0, 1) ** (1 / 2.2) * 255).astype("uint8"))


def main():
    a = sys.argv[1:]; flag = lambda n: n in a and (a.remove(n) or True); indoors, nosets, bare = flag("--in"), flag("--no-sets"), flag("--shell"); cut = None
    if "--cut" in a: i = a.index("--cut"); cut = float(a[i + 1]); del a[i:i + 2]
    size = (960, 600)
    if "--size" in a: i = a.index("--size"); size = tuple(map(int, a[i + 1].split("x"))); del a[i:i + 2]
    slug, out, *views = a; L = lib(); tri, col, glow, glass = load(slug, not nosets, not bare); g = land(slug)
    if g is not None: tri = np.concatenate([tri, g]); col = np.concatenate([col, np.tile([0.47, 0.47, 0.33], (len(g), 1))]); glow = np.concatenate([glow, np.zeros(len(g))]); glass = np.concatenate([glass, np.zeros(len(g), bool)])
    if cut is not None: keep = tri.reshape(-1, 3, 3)[:, :, 2].max(1) < cut; tri, col, glow, glass = tri[keep], col[keep], glow[keep], glass[keep]
    p = tri.reshape(-1, 3, 3); nrm = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
    info = json.loads((HERE.parent / slug / "hero.json").read_text()); (ox, oy, oz), yaw = info["origin"], info["yaw"]; c, s = math.cos(yaw), math.sin(yaw)
    w = np.array([0.45, 0.55, 0.62]); sun = np.array([w[0] * c - w[2] * s, -(w[0] * s + w[2] * c), w[1]]); sun /= np.linalg.norm(sun)  # a winter morning: from the south-east
    r = np.cross((0, 0, 1), sun); r /= np.linalg.norm(r); u = np.cross(sun, r); reach = max(abs(np.array([q for f in info["footprints"] for q in f])).max() + 12, 20); N = 4096
    m = np.array([[*(r / reach), 0], [*(u / reach), 0], [*-sun, 500]], "<f4"); d = np.full((N, N), 1e9, "<f4"); P = lambda x: x.ctypes.data_as(ctypes.c_void_p); t = np.ascontiguousarray(tri[~glass]); L.raster(P(t), len(t), P(m), N, N, P(d), None, None, 1)
    scene = (tri, col, glow, glass, nrm, sun, {"m": m, "d": d, "n": N}); lamps = []
    if indoors:
        f = HERE.parent / slug / "lights.json"
        for l in json.loads(f.read_text())["lights"] if f.exists() else []:
            x, y, z = l["position"]; dx, dz = x - ox, z - oz; h = l["color"].lstrip("#"); lamps.append(((dx * c - dz * s, -(dx * s + dz * c), y - oy), [(int(h[k:k + 2], 16) / 255) ** 2.2 for k in (0, 2, 4)], l["candela"]))
    pics = []
    for v in views:
        q, fov = (v.split("@") + ["62"])[:2]; e, to = [tuple(map(float, k.split(","))) for k in q.split(">")]; pics.append(view(L, scene, e, to, float(fov), *size, lamps if indoors else None))
    cols = 1 if len(pics) == 1 else 2; rows = math.ceil(len(pics) / cols); sheet = Image.new("RGB", (size[0] * cols, size[1] * rows))
    for i, im in enumerate(pics): sheet.paste(im, ((i % cols) * size[0], (i // cols) * size[1]))
    sheet.save(out)


if __name__ == "__main__": sys.path.insert(0, str(HERE)); main()
