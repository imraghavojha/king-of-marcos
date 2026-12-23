"""Builds the reference body and every head from the CC0 MakeHuman base mesh and its shape targets.

python3 human.py <mpfb data folder> <system assets folder> <cache folder>
"""
import gzip
import json
import sys
from pathlib import Path

import numpy as np

from skeleton import FROM_RIG, INDEX, NAMES

DATA, ASSETS, CACHE = map(Path, sys.argv[1:4])
CACHE.mkdir(parents=True, exist_ok=True)
HEIGHT = 1.76


def read_obj(path):
    v, vt, f, ft, groups, g = [], [], [], [], [], ""
    for line in open(path):
        p = line.split()
        if not p:
            continue
        if p[0] == "v":
            v.append([float(x) for x in p[1:4]])
        elif p[0] == "vt":
            vt.append([float(x) for x in p[1:3]])
        elif p[0] == "g":
            g = p[1]
        elif p[0] == "f":
            c = [q.split("/") for q in p[1:]]
            f.append([int(q[0]) - 1 for q in c])
            ft.append([int(q[1]) - 1 if len(q) > 1 and q[1] else 0 for q in c])
            groups.append(g)
    return np.array(v), np.array(vt), f, ft, groups


_cache = {}
base, vt, faces, ftex, fgroups = read_obj(DATA / "3dobjs/base.obj")


def target(name):
    if name not in _cache:
        d = np.zeros_like(base)
        path = DATA / "targets" / f"{name}.target.gz"
        with gzip.open(path, "rt") as fh:
            for line in fh:
                p = line.split()
                if len(p) == 4 and p[0][0] != "#":
                    d[int(p[0])] = [float(x) for x in p[1:]]
        _cache[name] = d
    return _cache[name]


def macro(male=1.0, age=0.5, muscle=0.5, weight=0.5, race=(1, 0, 0)):
    """Same blend MakeHuman uses. age 0.5 is 25 years, 1 is 90. race is (caucasian, african, asian)."""
    out = np.zeros_like(base)
    old = max(0.0, (age - 0.5) * 2)
    ages = {"young": 1 - old, "old": old}
    sexes = {"male": male, "female": 1 - male}

    def three(x, lo, mid, hi):
        return {lo: max(0, 1 - 2 * x), mid: 1 - abs(2 * x - 1), hi: max(0, 2 * x - 1)}

    m = three(muscle, "minmuscle", "averagemuscle", "maxmuscle")
    w = three(weight, "minweight", "averageweight", "maxweight")
    total = sum(race)
    for sex, a in sexes.items():
        for ag, b in ages.items():
            if a * b == 0:
                continue
            for r, c in zip(("caucasian", "african", "asian"), race):
                if c:
                    out += a * b * c / total * target(f"macrodetails/{r}-{sex}-{ag}")
            for mm, c in m.items():
                for ww, d in w.items():
                    if c * d:
                        out += a * b * c * d * target(f"macrodetails/universal-{sex}-{ag}-{mm}-{ww}")
    return out


def details(spec):
    out = np.zeros_like(base)
    for name, amount in spec.items():
        folder = {"measure": "neck"}.get(name.split("-")[0], name.split("-")[0])
        if folder in ("eye", "ear", "cheek"):
            for s in "lr":
                out += amount * target(f"{folder if folder == 'cheek' else folder + 's'}/{s}-{name}")
        else:
            out += amount * target(f"{folder}/{name}")
    return out


groups = json.load(open(DATA / "mesh_metadata/basemesh_vertex_groups.json"))


def ids(name):
    return np.concatenate([np.arange(a, b + 1) for a, b in groups[name]])


def cube(v, name):
    return v[ids(name)].mean(0)


def to_world(v, scale, floor):
    """Decimetres facing +z to metres facing -z, soles at 0."""
    out = v * scale
    out[:, 1] -= floor
    out[:, 0] *= -1
    out[:, 2] *= -1
    return out


BODY = dict(male=1.0, age=0.56, muscle=0.66, weight=0.5)
ref = base + macro(**BODY)
body_ids = ids("body")
scale = HEIGHT / np.ptp(ref[body_ids][:, 1])
floor = ref[body_ids][:, 1].min() * scale
ref_w = to_world(ref, scale, floor)

# Joints. MakeHuman stores them as small cubes that follow the shape targets.
J = {}
W = ref_w
for s, S in (("l", "L"), ("r", "R")):
    J |= {
        f"clav{S}": cube(W, f"joint-{s}-clavicle"), f"upperarm{S}": cube(W, f"joint-{s}-shoulder"), f"forearm{S}": cube(W, f"joint-{s}-elbow"),
        f"hand{S}": cube(W, f"joint-{s}-hand"), f"thigh{S}": cube(W, f"joint-{s}-upper-leg"), f"calf{S}": cube(W, f"joint-{s}-knee"),
        f"foot{S}": cube(W, f"joint-{s}-ankle"), f"toe{S}": cube(W, f"joint-{s}-foot-1"), f"eye{S}": cube(W, f"joint-{s}-eye"),
        f"thumb{S}": cube(W, f"joint-{s}-finger-1-1"),
        f"fingA{S}": np.mean([cube(W, f"joint-{s}-finger-{n}-1") for n in (2, 3, 4, 5)], 0),
        f"fingB{S}": np.mean([cube(W, f"joint-{s}-finger-{n}-2") for n in (2, 3, 4, 5)], 0),
        f"tip{S}": np.mean([cube(W, f"joint-{s}-finger-{n}-4") for n in (2, 3, 4, 5)], 0),
        f"index{S}": cube(W, f"joint-{s}-finger-2-1"), f"pinky{S}": cube(W, f"joint-{s}-finger-5-1"),
    }
J |= {
    "pelvis": cube(W, "joint-pelvis"), "spine1": cube(W, "joint-spine-4"), "spine2": cube(W, "joint-spine-3"), "chest": cube(W, "joint-spine-2"),
    "neck": cube(W, "joint-neck"), "head": cube(W, "joint-head"), "top": cube(W, "joint-head-2"),
}
hip = J["pelvis"]
J |= {
    "propR": J["handR"] * 0.35 + J["fingAR"] * 0.65, "propL": J["forearmL"] * 0.5 + J["handL"] * 0.5,
    "skirtF": hip + [0, 0.02, -0.12], "skirtB": hip + [0, 0.02, 0.12], "skirtL": hip + [-0.15, 0.02, 0], "skirtR": hip + [0.15, 0.02, 0],
    "cloak1": J["chest"] + [0, 0.16, 0.12], "cloak2": J["chest"] + [0, -0.22, 0.2], "cloak3": J["chest"] + [0, -0.62, 0.24], "loose": J["chest"] + [0, 0, 0.15],
}

# Skin weights, merged to our bones.
rig = json.load(open(DATA / "rigs/standard/weights.game_engine.json"))
rig = rig.get("weights", rig)
weights = np.zeros((len(base), len(NAMES)), np.float32)
for bone, pairs in rig.items():
    if bone in FROM_RIG:
        for vi, w in pairs:
            weights[vi, INDEX[FROM_RIG[bone]]] += w
finger = np.zeros(len(base), np.int8); own = np.zeros(len(base), np.float32)
for bone, pairs in rig.items():
    for k, f in enumerate(("index", "middle", "ring", "pinky"), 1):
        if bone.startswith(f):
            for vi, w in pairs:
                if w > own[vi]:
                    own[vi], finger[vi] = w, k
missing = weights.sum(1) < 1e-4
weights[~missing] /= weights[~missing].sum(1, keepdims=True)
print("vertices without weights:", {k: int(missing[ids(k)].sum()) for k in ("body", "helper-tights", "helper-skirt", "helper-hair")})

EXPRESSIONS = {}
units = DATA / "targets/expression/units/caucasian"
for f in sorted(units.glob("*.gz")):
    EXPRESSIONS[f.name[: -len(".target.gz")]] = f
print("expression units:", " ".join(EXPRESSIONS))

np.savez_compressed(
    CACHE / "human.npz", ref=ref_w, vt=vt, weights=weights, scale=scale, floor=floor,
    faces=np.array([f if len(f) == 4 else f + [-1] for f in faces]), ftex=np.array([f if len(f) == 4 else f + [-1] for f in ftex]), fgroups=np.array(fgroups),
    finger=finger, knuckles=np.array([[[cube(W, f"joint-{s}-finger-{n}-{j}") for j in (1, 2)] for n in (2, 3, 4, 5)] for s in "lr"]),
    thumbs=np.array([[cube(W, f"joint-{s}-finger-1-{j}") for j in (1, 2, 3, 4)] for s in "lr"]),
    joint_names=np.array(list(J)), joints=np.array(list(J.values())),
)
json.dump({k: [round(float(x), 4) for x in v] for k, v in J.items()}, open(CACHE / "joints.json", "w"), indent=0)

# The plain body as an uncompressed mesh, used when baking occlusion.
_f = np.array([f if len(f) == 4 else f + [f[-1]] for f, g in zip(faces, fgroups) if g == "body"])
np.savez(CACHE / "body.npz", p=ref_w.astype(np.float32), tri=np.concatenate([_f[:, [0, 1, 2]], _f[:, [0, 2, 3]]]).astype(np.uint32))
