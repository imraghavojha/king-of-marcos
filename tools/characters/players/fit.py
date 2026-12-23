"""Fits the face sliders to the photos in refs/faces/<id>/ by drawing the current head, finding the same landmarks on it and on the photo, and closing the gap.

blender -b --factory-startup --python fit.py -- <id>
The result goes to refs/faces/<id>/fit.json, which is never tracked. No pixels of the photo are used in the game.
"""
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402

import base as B  # noqa: E402

who = sys.argv[sys.argv.index("--") + 1]
folder, tmp = B.REFS / who, B.WORK / "fit" / who
tmp.mkdir(parents=True, exist_ok=True)
tool = B.WORK / "landmarks"
src = B.HERE / "landmarks.swift"
if not tool.exists() or tool.stat().st_mtime < src.stat().st_mtime:
    subprocess.run(["swiftc", "-O", str(src), "-o", str(tool)], check=True)


def marks(paths):
    out = subprocess.run([str(tool), *map(str, paths)], capture_output=True, text=True).stdout
    return {j["file"]: j for j in map(json.loads, out.splitlines())}


KEYS = {"contour": 0.7, "eyeA": 1.6, "eyeB": 1.6, "browA": 0.6, "browB": 0.6, "nose": 1.0, "noseCrest": 0.5, "outerLips": 1.1, "innerLips": 0.4}
flat = lambda m: np.concatenate([np.array(m[k]).reshape(-1, 2) for k in KEYS])
weight = np.concatenate([np.full(n, w) for w, n in zip(KEYS.values(), [17, 6, 6, 6, 6, 8, 6, 14, 6])])

photos = []
for p in sorted(folder.iterdir()):
    if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp", ".heic"):
        q = tmp / f"{p.stem}.png"
        subprocess.run(["sips", "-s", "format", "png", "-Z", "1600", str(p), "--out", str(q)], capture_output=True, check=True)
        photos.append(q)
if not photos:
    raise SystemExit(f"No photos in refs/faces/{who}; the neutral head stays.")
found = marks(photos)
photos = [p for p in photos if p.name in found and all(found[p.name][k] for k in KEYS)]
if not photos:
    raise SystemExit("No face found in the photos.")
print("faces found:", [p.name for p in photos])

START = {"race": (1, 1, 1), "age": 0.5, "weight": 0.45, "muscle": 0.5}
names = [n for n, _, _ in B.SLIDERS]
# What the person was doing with their face when the photo was taken. Fitted, then left out of the game head.
MOODS = {"mood-smile": {"mouth-corner-puller": 1}, "mood-press": {"mouth-compression": 1}, "mood-open": {"mouth-open": 1}, "mood-brows": {"eyebrows-left-up": 1, "eyebrows-right-up": 1}, "mood-squint": {"eye-left-slit": 1, "eye-right-slit": 1}}
D = {n: ((B.detail(lo) if lo else None), (B.detail(hi) if hi else None)) for n, lo, hi in B.SLIDERS}
MEAN = B.macro(0.5, 0.5, 0.45, (1, 1, 1))
D |= {f"type-{i}": (None, B.macro(0.5, 0.5, 0.45, [int(i == j) for j in range(3)]) - MEAN) for i in range(3)}
names += ["type-0", "type-1", "type-2"]
D |= {n: (None, B.units(u)) for n, u in MOODS.items()}
names += list(MOODS)

# ---- a scene that can draw the head from any side
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
faces = [tuple(int(i) for i in f if i >= 0) for f, g in zip(B.FACES, B.FGROUPS) if g == "body"]
ftex = [t for t, g in zip(B.FTEX, B.FGROUPS) if g == "body"]
mesh = bpy.data.meshes.new("head"); mesh.from_pydata([(0, 0, 0)] * len(B.BASE), [], faces)
uv = mesh.uv_layers.new(); uv.data.foreach_set("uv", np.concatenate([B.VT[t[: len(f)]].ravel() for f, t in zip(faces, ftex)]))
mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
eyes = B.Clo("eyes", "high-poly")
emesh = bpy.data.meshes.new("eyes"); emesh.from_pydata([(0, 0, 0)] * len(eyes.idx), [], [tuple(int(i) for i in f if i >= 0) for f in eyes.f])
emesh.uv_layers.new().data.foreach_set("uv", np.concatenate([eyes.vt[t[t >= 0]].ravel() for t in eyes.ft]))
brows = B.Clo("eyebrows", "eyebrow001")
bmesh_ = bpy.data.meshes.new("brows"); bmesh_.from_pydata([(0, 0, 0)] * len(brows.idx), [], [tuple(int(i) for i in f if i >= 0) for f in brows.f])
bmesh_.uv_layers.new().data.foreach_set("uv", np.concatenate([brows.vt[t[t >= 0]].ravel() for t in brows.ft]))


def material(name, image, alpha=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; t = n.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(str(image)); p = n["Principled BSDF"]
    m.node_tree.links.new(t.outputs[0], p.inputs["Base Color"]); p.inputs["Roughness"].default_value = 0.6
    if alpha:
        m.node_tree.links.new(t.outputs[1], p.inputs["Alpha"])
    return m


mesh.materials.append(material("skin", next((B.ASSETS / "skins/young_caucasian_male").glob("*.png"))))
emesh.materials.append(material("eye", B.ASSETS / "eyes/materials/brown_eye.png", True))
bmesh_.materials.append(material("brow", B.ASSETS / "eyebrows/eyebrow001/eyebrow001.png", True))
for m in (mesh, emesh, bmesh_):
    scene.collection.objects.link(bpy.data.objects.new(m.name, m))
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); scene.collection.objects.link(cam); scene.camera = cam
for e, at in ((60, (1, 1, -3)), (40, (-2, 1, -2))):
    l = bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA")); l.data.energy = e; l.data.size = 2; l.location = at
    l.rotation_euler = (Vector((0, 1.6, 0)) - Vector(at)).to_track_quat("-Z", "Y").to_euler(); scene.collection.objects.link(l)
scene.world = bpy.data.worlds.new("w"); scene.world.use_nodes = True; scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.6, 0.6, 0.6, 1)
scene.render.engine = "BLENDER_EEVEE"; scene.view_settings.view_transform = "Standard"
scene.eevee.taa_render_samples = 8


def shape(cfg):
    v, k = B.head_shape(dict(cfg, face={n: a for n, a in cfg["face"].items() if n not in MOODS}))
    for n in MOODS:
        v = v + D[n][1] * k * cfg["face"].get(n, 0)
    return v, k


class View:
    """Camera on the head: angles, then offset. Pixel = f * x / depth."""

    def __init__(self, photo):
        m = found[photo.name]
        self.photo, self.size, self.goal = photo, m["size"], flat(m)
        self.f = 1.5 * max(self.size)
        c = np.array(m["contour"]); self.wide = np.ptp(c[:, 0])
        self.pose = np.array([0, 0, 0, 0, 0, 0.0])  # yaw, pitch, roll, x, y, log depth
        self.depth = self.f * 0.15 / self.wide
        mid = c.mean(0)
        self.pose[3] = (mid[0] - self.size[0] / 2) / self.f * self.depth
        self.pose[4] = -(mid[1] - self.size[1] / 2) / self.f * self.depth

    def matrix(self, pose=None):
        y, p, r, tx, ty, d = self.pose if pose is None else pose
        # Head frame faces -z. The camera looks along its own -z, so the head is turned to face it.
        R = Matrix.Rotation(r, 3, "Z") @ Matrix.Rotation(p, 3, "X") @ Matrix.Rotation(np.pi + y, 3, "Y")
        return np.array(R), np.array([tx, ty, -self.depth * np.exp(d)])

    def project(self, pts, pose=None):
        R, t = self.matrix(pose)
        c = (pts - pivot) @ R.T + t
        return np.stack([self.size[0] / 2 + self.f * c[:, 0] / -c[:, 2], self.size[1] / 2 - self.f * c[:, 1] / -c[:, 2]], 1)

    def draw(self, path):
        R, t = self.matrix()
        M = Matrix.Translation(Vector(t)) @ Matrix(R).to_4x4() @ Matrix.Translation(-Vector(pivot))
        cam.matrix_world = M.inverted()
        w, h = self.size
        cam.data.sensor_width = 36; cam.data.lens = self.f / max(w, h) * 36
        scene.render.resolution_x, scene.render.resolution_y = w, h; scene.render.resolution_percentage = 100
        scene.render.filepath = str(path); bpy.ops.render.render(write_still=True)


pivot = B.J["head"] + np.array([0, 0.06, -0.05])
views = [View(p) for p in photos]
cfg = dict(START, face={n: 0.0 for n in names})
body = B.ids("body")


def put(v):
    W = B.to_world(v.copy())
    for m, x in ((mesh, W), (emesh, B.to_world(eyes.fit(v))), (bmesh_, B.to_world(brows.fit(v)))):
        m.vertices.foreach_set("co", x.ravel()); m.update()
    return W


ROUNDS, PLACE = 16, 6
for step in range(ROUNDS):
    v, k = shape(cfg)
    W = put(v)
    tree = BVHTree.FromPolygons([tuple(p) for p in W[:13380]], faces)
    rows, rhs = [], []
    P = len(names)
    report = []
    # d(vertex)/d(slider) in world metres.
    jac = {}
    for i, n in enumerate(names):
        lo, hi = D[n]
        a = cfg["face"][n]
        d = hi if a >= 0 or lo is None else -lo
        jac[i] = d * k * B.SCALE * np.array([-1, 1, -1])
    for vi, view in enumerate(views):
        path = tmp / f"draw_{view.photo.stem}.png"
        view.draw(path)
        got = marks([path]).get(path.name)
        if not got or not all(got[q] for q in KEYS):
            print("  no face in the drawing", view.photo.name); continue
        have = flat(got)
        R, t = view.matrix()
        eye = pivot - R.T @ t
        dirs = np.stack([(have[:, 0] - view.size[0] / 2) / view.f, -(have[:, 1] - view.size[1] / 2) / view.f, -np.ones(len(have))], 1) @ R
        for i, d in enumerate(dirs):
            hit, nor, face, dist = tree.ray_cast(Vector(eye), Vector(d))
            if hit is None:
                hit, nor, face, dist = tree.find_nearest(Vector(eye + d / np.linalg.norm(d) * view.depth))
            f = faces[face]
            c = W[list(f)]; w = 1 / (np.linalg.norm(c - np.array(hit), axis=1) + 1e-4); w /= w.sum()
            p = w @ c
            base = view.project(p[None])[0]
            row = np.zeros((2, P + 6 * len(views)))
            for q in range(P):
                dp = w @ jac[q][list(f)]
                if np.abs(dp).sum() > 1e-7:
                    row[:, q] = view.project((p + dp * 0.1)[None])[0] - base
            row[:, :P] /= 0.1
            for q in range(6):
                e = view.pose.copy(); e[q] += 1e-3
                row[:, P + 6 * vi + q] = (view.project(p[None], e)[0] - base) / 1e-3
            s = weight[i] / view.wide * (0.12 if i < 17 and step < PLACE + 3 else 1)
            rows.append(row * s); rhs.append((view.goal[i] - have[i]) * s)
        report.append(float(np.sqrt((((view.goal - have) / view.wide) ** 2).sum(1).mean())))
    A, b = np.concatenate(rows), np.concatenate(rhs)
    x0 = np.array([cfg["face"][n] for n in names])
    # Prior: sliders stay near the middle. The first rounds only place the camera.
    lam = np.full(A.shape[1], 1e-6); lam[:P] = 1e6 if step < PLACE else 0.006
    for n in MOODS:
        lam[names.index(n)] = 1e6 if step < PLACE else 0.0015
    # People hold a camera level with the face more often than not.
    lam[P + 1::6] = 0.6
    N = A.T @ A + np.diag(lam)
    g = A.T @ b; g[:P] -= lam[:P] * x0
    for vi, view in enumerate(views):
        g[P + 6 * vi + 1] -= 0.6 * view.pose[1]
    x = np.linalg.solve(N, g)
    print(f"step {step} error {report} of face width; yaw, pitch, roll", [np.round(np.degrees(v.pose[:3]), 1).tolist() for v in views])
    for i, n in enumerate(names):
        cfg["face"][n] = float(np.clip(x0[i] + 0.7 * x[i], 0 if D[n][0] is None else -1, 1))
    for vi, view in enumerate(views):
        view.pose += np.clip(x[P + 6 * vi: P + 6 * vi + 6], -0.35, 0.35)

print({n: round(cfg['face'][n], 2) for n in MOODS})
put(shape(cfg)[0])
for view in views:
    view.draw(tmp / f"final_{view.photo.stem}.png")
cfg["face"] = {n: round(a, 3) for n, a in cfg["face"].items() if abs(a) > 0.01 and n not in MOODS}
# Skin tone: cheeks in the photo against the same place on the CC0 skin.
tones = []
for view in views:
    m = found[view.photo.name]; img = bpy.data.images.load(str(view.photo)); w, h = img.size; px = np.array(img.pixels[:]).reshape(h, w, 4)[::-1, :, :3] * 255; a, b, lip = (np.array(m[k]).mean(0) for k in ("eyeA", "eyeB", "outerLips")); r = max(3, int(np.linalg.norm(a - b) * 0.08))
    for e, other in ((a, b), (b, a)):
        x, y = (e * 0.35 + lip * 0.65 + (e - other) * [0.28, 0]).astype(int); tones.append(np.median(px[y - r: y + r, x - r: x + r].reshape(-1, 3), 0))
# A photo is lit and developed to flatter, so the reading is pulled half way to neutral and down to what skin really reflects.
tone = np.median(tones, 0) / (236, 182, 148); tone = (tone + tone.mean()) / 2; cfg["tone"] = [int(np.clip(255 * 0.93 * t, 40, 255)) for t in tone]; cfg["scalp"] = 0.9
json.dump(cfg, open(folder / "fit.json", "w"), indent=1)
print(json.dumps(cfg["face"]))
