"""The CC0 MakeHuman base mesh, its shape sliders, accessories and skin weights, in the game's frame (metres, y up, facing -z)."""
import gzip
import json
import os
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path[:0] = [str(HERE), str(HERE.parent / "army")]
from skeleton import FROM_RIG  # noqa: E402
import skeleton as ARMY  # noqa: E402

WORK = Path(os.environ.get("PLAYERS_WORK", "/tmp/players"))
DATA = Path(os.environ.get("MPFB_DATA", "/tmp/army/dl/mpfb/x/src/mpfb/data"))
ASSETS = Path(os.environ.get("MH_ASSETS", "/tmp/army/dl/mhassets/x"))
REFS = ROOT / "refs/faces"
OUT = ROOT / "assets/built/characters/players"

# The army's bones first, in their order. Ours are appended: trigger fingers, twist bones and things that swing.
EXTRA = [
    ("indexAL", "handL"), ("indexBL", "indexAL"), ("thumb2L", "thumbL"), ("indexAR", "handR"), ("indexBR", "indexAR"), ("thumb2R", "thumbR"),
    ("twistL", "forearmL"), ("twistR", "forearmR"), ("pack", "chest"), ("hood", "chest"), ("holster", "pelvis"), ("tail", "chest"),
]
# Whole fingers, so that each can close on its own part of a grip, and the top of the upper arm, which swings but does not twist.
for _S in "LR":
    EXTRA += [(f"indexC{_S}", f"indexB{_S}"), (f"thumb3{_S}", f"thumb2{_S}")] + [(f"{f}{b}{_S}", f"{f}{a}{_S}" if a else f"hand{_S}") for f in ("mid", "ring", "pink") for a, b in (("", "A"), ("A", "B"), ("B", "C"))] + [(f"rootarm{_S}", f"clav{_S}")]
BONES = ARMY.BONES + EXTRA
NAMES = [b[0] for b in BONES]
INDEX = {n: i for i, n in enumerate(NAMES)}
PARENT = [-1 if p is None else INDEX[p] for _, p in BONES]
RIG = dict(FROM_RIG)
for s, S in (("l", "L"), ("r", "R")):
    RIG |= {f"index_01_{s}": f"indexA{S}", f"index_02_{s}": f"indexB{S}", f"index_03_{s}": f"indexC{S}", f"thumb_02_{s}": f"thumb2{S}", f"thumb_03_{s}": f"thumb3{S}"}
    RIG |= {f"{long}_0{i + 1}_{s}": f"{short}{'ABC'[i]}{S}" for long, short in (("middle", "mid"), ("ring", "ring"), ("pinky", "pink")) for i in range(3)}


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
    pad = lambda a: np.array([q if len(q) == 4 else q + [-1] for q in a])
    return np.array(v), np.array(vt), pad(f), pad(ft), np.array(groups)


BASE, VT, FACES, FTEX, FGROUPS = read_obj(DATA / "3dobjs/base.obj")
GROUPS = json.load(open(DATA / "mesh_metadata/basemesh_vertex_groups.json"))
ids = lambda name: np.concatenate([np.arange(a, b + 1) for a, b in GROUPS[name]])
cube = lambda v, name: v[ids(name)].mean(0)


@lru_cache(None)
def target(name):
    d = np.zeros_like(BASE)
    with gzip.open(DATA / "targets" / f"{name}.target.gz", "rt") as fh:
        for line in fh:
            p = line.split()
            if len(p) == 4 and p[0][0] != "#":
                d[int(p[0])] = [float(x) for x in p[1:]]
    return d


def macro(age=0.5, muscle=0.5, weight=0.5, race=(1, 1, 1)):
    out, old = np.zeros_like(BASE), max(0.0, (age - 0.5) * 2)
    three = lambda x, a, b, c: {a: max(0, 1 - 2 * x), b: 1 - abs(2 * x - 1), c: max(0, 2 * x - 1)}
    m, w = three(muscle, "minmuscle", "averagemuscle", "maxmuscle"), three(weight, "minweight", "averageweight", "maxweight")
    for ag, b in (("young", 1 - old), ("old", old)):
        if not b:
            continue
        for r, c in zip(("caucasian", "african", "asian"), race):
            if c:
                out += b * c / sum(race) * target(f"macrodetails/{r}-male-{ag}")
        for mm, c in m.items():
            for ww, d in w.items():
                if c * d:
                    out += b * c * d * target(f"macrodetails/universal-male-{ag}-{mm}-{ww}")
    return out


# Face sliders the photo fit may move. Each is (name, negative end, positive end).
def _pair(name, lo="decr", hi="incr"):
    return name, f"{name}-{lo}", f"{name}-{hi}"


SLIDERS = [_pair(n) for n in (
    "head-scale-horiz", "head-scale-vert", "head-fat", "chin-height", "chin-width", "chin-bones", "chin-prominent", "chin-jaw-drop", "chin-prognathism",
    "forehead-scale-vert", "forehead-temple", "nose-scale-vert", "nose-scale-horiz", "nose-scale-depth", "nose-width1", "nose-width2", "nose-width3", "nose-point-width", "nose-flaring", "nose-hump", "nose-greek", "nose-volume",
    "mouth-scale-horiz", "mouth-scale-vert", "mouth-lowerlip-height", "mouth-upperlip-height", "mouth-lowerlip-volume", "mouth-upperlip-volume", "mouth-cupidsbow",
    "cheek-bones", "cheek-volume", "cheek-inner", "eye-height1", "eye-height2", "eye-height3", "eye-scale")]
SLIDERS += [_pair("nose-trans", "down", "up"), _pair("nose-base", "down", "up"), _pair("nose-point", "down", "up"), _pair("mouth-trans", "down", "up"), _pair("mouth-angles", "down", "up"), _pair("eye-trans", "down", "up"),
            ("eye-apart", "eye-trans-in", "eye-trans-out"), _pair("eye-corner1", "down", "up"), _pair("eye-corner2", "down", "up"), _pair("eyebrows-trans", "down", "up"), _pair("eyebrows-angle", "down", "up")]
SLIDERS += [("head-oval", None, "head-oval"), ("head-square", None, "head-square"), ("head-round", None, "head-round"), ("head-rectangular", None, "head-rectangular"), ("head-triangular", None, "head-triangular"), ("head-invertedtriangular", None, "head-invertedtriangular")]
SIDES = {n: (lo, hi) for n, lo, hi in SLIDERS}


@lru_cache(None)
def detail(name):
    folder = {"measure": "neck"}.get(name.split("-")[0], name.split("-")[0])
    if folder in ("eye", "ear", "cheek"):
        folder = {"eye": "eyes", "ear": "ears"}.get(folder, folder)
        return target(f"{folder}/l-{name}") + target(f"{folder}/r-{name}")
    return target(f"{folder}/{name}")


def sliders(amounts):
    out = np.zeros_like(BASE)
    for n, a in amounts.items():
        if n.startswith("type-"):
            out += a * (macro(0.5, 0.5, 0.45, [int(n[-1] == str(j)) for j in range(3)]) - macro(0.5, 0.5, 0.45, (1, 1, 1)))
            continue
        lo, hi = SIDES.get(n, (None, n))
        t = hi if a >= 0 else lo
        if t:
            out += abs(a) * detail(t)
    return out


def units(spec):
    return sum(a * target(f"expression/units/caucasian/{n}") for n, a in spec.items())


# Face morphs the game blends, in this order. Compressing and drawing back the lips lifts their corners, and a man who strains or suffers then seems to
# laugh. Depression pulls them down again. Only relief may smile. MOOD goes up when these change, so that the game knows what a body can do.
MOOD = 2
EXPR = {
    "blink": {"eye-left-closure": 1, "eye-right-closure": 1},
    "effort": {"eyebrows-left-down": 0.7, "eyebrows-right-down": 0.7, "nose-compression": 0.4, "eye-left-slit": 0.45, "eye-right-slit": 0.45, "mouth-compression": 0.45, "mouth-retraction": 0.4, "mouth-depression": 0.95, "mouth-parling": 0.25},
    "pain": {"eyebrows-left-inner-up": 0.7, "eyebrows-right-inner-up": 0.7, "eyebrows-left-down": 0.4, "eyebrows-right-down": 0.4, "eye-left-slit": 0.85, "eye-right-slit": 0.85, "mouth-open": 0.22, "mouth-upward-retraction": 0.35, "mouth-retraction": 0.55, "mouth-depression": 0.75},
    "shout": {"eyebrows-left-down": 0.45, "eyebrows-right-down": 0.45, "mouth-open": 1.0, "mouth-upward-retraction": 0.3, "nose-left-elevation": 0.35, "nose-right-elevation": 0.35, "neck-platysma": 0.6},
    "relief": {"eyebrows-left-inner-up": 0.35, "eyebrows-right-inner-up": 0.35, "eye-left-slit": 0.25, "eye-right-slit": 0.25, "mouth-corner-puller": 0.75, "mouth-parling": 0.35, "mouth-open": 0.12},
    # From here on single muscles, for acting and speech. Appended, because the game and the films know the first five by number.
    "browsUp": {"eyebrows-left-up": 1, "eyebrows-right-up": 1},
    "browsDown": {"eyebrows-left-down": 1, "eyebrows-right-down": 1},
    "worry": {"eyebrows-left-inner-up": 1, "eyebrows-right-inner-up": 1},
    "squint": {"eye-left-slit": 1, "eye-right-slit": 1},
    "wide": {"eye-left-opened-up": 1, "eye-right-opened-up": 1},
    "jaw": {"mouth-open": 0.8, "mouth-upward-retraction": 0.28},
    "stretch": {"mouth-retraction": 0.9, "mouth-depression": 0.3, "mouth-parling": 0.35},
    "round": {"mouth-protusion": 0.8, "mouth-pursing": 0.6, "mouth-open": 0.22},
    "press": {"mouth-compression": 0.8, "mouth-depression": 1.0},
    "part": {"mouth-parling": 0.55, "mouth-open": 0.07},
}
# What a face does when nothing is wrong. The base head frowns a little, so it is lifted.
CALM = {"eyebrows-left-up": 0.3, "eyebrows-right-up": 0.3, "eyebrows-left-inner-up": 0.35, "eyebrows-right-inner-up": 0.35, "mouth-corner-puller": 0.10}


def subdivide(F, count):
    """One Catmull-Clark step on quads and triangles (-1 fills a triangle). Returns the new quads and a function that carries any
    per-vertex array over. Two topologies with the same faces in the same order, such as points and texture corners, stay in step."""
    F = np.asarray(F); poly = [[int(i) for i in q if i >= 0] for q in F]; edge, faces_of, ends = {}, [], []
    for fi, q in enumerate(poly):
        for a, b in zip(q, q[1:] + q[:1]):
            k = (min(a, b), max(a, b))
            if k not in edge:
                edge[k] = len(ends); ends.append(k); faces_of.append([])
            faces_of[edge[k]].append(fi)
    ends = np.array(ends); nf, ne = len(poly), len(ends); size = np.array([len(q) for q in poly]); fr = np.repeat(np.arange(nf), size); fc = np.concatenate(poly); inner = np.array([len(x) == 2 for x in faces_of]); f2 = np.array([x if len(x) == 2 else [x[0], x[0]] for x in faces_of]); rim = np.zeros(count, bool); rim[ends[~inner].ravel()] = True; valence = np.bincount(ends.ravel(), minlength=count); used = np.zeros(count, bool); used[fc] = True

    def carry(x, sharp=False):
        """sharp: straight subdivision, for texture corners and weights."""
        x = np.asarray(x, float); two = x.ndim == 1; x = x[:, None] if two else x; fp = np.zeros((nf, x.shape[1])); np.add.at(fp, fr, x[fc]); fp /= size[:, None]; mid = x[ends].mean(1)
        if sharp:
            out = np.concatenate([x, mid, fp])
        else:
            ep = np.where(inner[:, None], (x[ends].sum(1) + fp[f2].sum(1)) / 4, mid); q, m = np.zeros_like(x), np.zeros_like(x); np.add.at(q, fc, fp[fr]); np.add.at(m, ends[:, 0], mid); np.add.at(m, ends[:, 1], mid); n = np.maximum(valence, 1)[:, None]; soft = (q / n + 2 * m / n + (n - 3) * x) / n; b = np.zeros_like(x); np.add.at(b, ends[~inner][:, 0], mid[~inner]); np.add.at(b, ends[~inner][:, 1], mid[~inner]); out = np.concatenate([np.where(used[:, None], np.where(rim[:, None], x / 2 + b / 4, soft), x), ep, fp])
        return out[:, 0] if two else out
    new = [[q[i], count + edge[(min(q[i], q[(i + 1) % len(q)]), max(q[i], q[(i + 1) % len(q)]))], count + ne + fi, count + edge[(min(q[i - 1], q[i]), max(q[i - 1], q[i]))]] for fi, q in enumerate(poly) for i in range(len(q))]
    return np.array(new), carry


class Clo:
    """A MakeHuman accessory: every vertex rides on three base vertices plus a scaled offset."""

    def __init__(self, folder, name):
        path = ASSETS / folder / name
        scale, idx, w, off, mode, obj = {}, [], [], [], "", None
        for line in open(next(path.glob("*.mhclo")), errors="replace"):
            p = line.split()
            if not p or p[0][0] == "#":
                continue
            if p[0] in ("x_scale", "y_scale", "z_scale"):
                scale["xyz".index(p[0][0])] = (int(p[1]), int(p[2]), float(p[3]))
            elif p[0] == "obj_file":
                obj = p[1]
            elif p[0] == "verts":
                mode = "v"
            elif p[0] in ("weights", "delete_verts", "z_depth", "max_pole"):
                mode = ""
            elif mode == "v" and p[0].isdigit():
                full = len(p) >= 9
                idx.append([int(x) for x in p[:3]] if full else [int(p[0])] * 3)
                w.append([float(x) for x in p[3:6]] if full else [1, 0, 0]); off.append([float(x) for x in p[6:9]] if full else [0, 0, 0])
        self.scale, self.idx, self.w, self.off = scale, np.array(idx), np.array(w), np.array(off)
        v, self.vt, self.f, self.ft, _ = read_obj(path / obj)
        self.path = path

    def fit(self, base, size=None):
        """size: the base mesh its size is taken from. Teeth must not grow when the lips that measure them open."""
        size = base if size is None else size; s = np.array([abs(size[self.scale[k][0], k] - size[self.scale[k][1], k]) / self.scale[k][2] if k in self.scale else 1 for k in range(3)])
        return (base[self.idx] * self.w[:, :, None]).sum(1) + self.off * s


# One reference body for all four, so every clip and garment fits everyone; heads differ, builds are bone scales in the game.
HEIGHT = 1.76
_ref = BASE + macro(age=0.56, muscle=0.66, weight=0.5, race=(1, 0, 0))
_b = _ref[ids("body")]
SCALE = HEIGHT / np.ptp(_b[:, 1])
FLOOR = _b[:, 1].min() * SCALE


def to_world(v):
    out = v * SCALE
    out[:, 1] -= FLOOR
    out[:, 0] *= -1
    out[:, 2] *= -1
    return out


REF = to_world(_ref)


def joints(W):
    J = {}
    for s, S in (("l", "L"), ("r", "R")):
        f = lambda n, k: cube(W, f"joint-{s}-finger-{n}-{k}")
        J |= {f"clav{S}": cube(W, f"joint-{s}-clavicle"), f"upperarm{S}": cube(W, f"joint-{s}-shoulder"), f"forearm{S}": cube(W, f"joint-{s}-elbow"), f"hand{S}": cube(W, f"joint-{s}-hand"),
              f"thigh{S}": cube(W, f"joint-{s}-upper-leg"), f"calf{S}": cube(W, f"joint-{s}-knee"), f"foot{S}": cube(W, f"joint-{s}-ankle"), f"toe{S}": cube(W, f"joint-{s}-foot-1"), f"eye{S}": cube(W, f"joint-{s}-eye"),
              f"thumb{S}": f(1, 1), f"thumb2{S}": f(1, 2), f"thumbTip{S}": f(1, 4), f"indexA{S}": f(2, 1), f"indexB{S}": f(2, 2), f"indexTip{S}": f(2, 4),
              f"fingA{S}": np.mean([f(n, 1) for n in (3, 4, 5)], 0), f"fingB{S}": np.mean([f(n, 2) for n in (3, 4, 5)], 0), f"tip{S}": np.mean([f(n, 4) for n in (3, 4, 5)], 0), f"pinky{S}": f(5, 1), f"middle{S}": f(3, 1)}
        J |= {f"indexC{S}": f(2, 3), f"thumb3{S}": f(1, 3), f"rootarm{S}": J[f"upperarm{S}"].copy()} | {f"{n}{'ABC'[k - 1]}{S}": f(i, k) for n, i in (("mid", 3), ("ring", 4), ("pink", 5)) for k in (1, 2, 3)} | {f"{n}Tip{S}": f(i, 4) for n, i in (("mid", 3), ("ring", 4), ("pink", 5))}
        J[f"twist{S}"] = J[f"forearm{S}"] * 0.45 + J[f"hand{S}"] * 0.55
    J |= {"pelvis": cube(W, "joint-pelvis"), "spine1": cube(W, "joint-spine-4"), "spine2": cube(W, "joint-spine-3"), "chest": cube(W, "joint-spine-2"), "neck": cube(W, "joint-neck"), "head": cube(W, "joint-head"), "top": cube(W, "joint-head-2")}
    hip, chest = J["pelvis"], J["chest"]
    J |= {"propR": J["handR"] * 0.35 + J["fingAR"] * 0.65, "propL": J["forearmL"] * 0.5 + J["handL"] * 0.5,
          "skirtF": hip + [0, 0.08, -0.12], "skirtB": hip + [0, 0.08, 0.12], "skirtL": hip + [-0.15, 0.08, 0], "skirtR": hip + [0.15, 0.08, 0],
          "cloak1": chest + [0, 0.16, 0.12], "cloak2": chest + [0, -0.22, 0.2], "cloak3": chest + [0, -0.62, 0.24], "loose": chest + [0, 0, 0.15], "pack": chest + [0, 0.05, 0.14], "hood": J["neck"] + [0, 0, 0.05], "holster": np.array([0.215, 0.985, 0.0]), "tail": np.array([0.0, 1.235, -0.15])}
    return J


J = joints(REF)
CONTRACT = ROOT / "assets/built/characters/army/motion.json"
if CONTRACT.exists():
    _c = json.load(open(CONTRACT))
    J |= {n: np.array(r) for n, r in zip(_c["names"], _c["rest"]) if not n.startswith("fing") and n in J}; J |= {f"rootarm{S}": J[f"upperarm{S}"].copy() for S in "LR"}


def shoulder(v, w, S):
    """Gives the top half of the upper arm to the bone that does not twist, so a sleeve turns gradually instead of wringing at the seam."""
    a, b = J[f"upperarm{S}"], J[f"forearm{S}"]; t = np.clip((v - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); k = 1 - np.clip((t - 0.05) / 0.7, 0, 1); k = k * k * (3 - 2 * k); u = w[:, INDEX[f"upperarm{S}"]].copy(); w[:, INDEX[f"rootarm{S}"]] += u * k; w[:, INDEX[f"upperarm{S}"]] = u * (1 - k); return w


def rig_weights():
    rig = json.load(open(DATA / "rigs/standard/weights.game_engine.json"))
    rig = rig.get("weights", rig)
    w = np.zeros((len(BASE), len(NAMES)), np.float32)
    for bone, pairs in rig.items():
        if bone in RIG:
            for vi, a in pairs:
                w[vi, INDEX[RIG[bone]]] += a
    ok = w.sum(1) > 1e-4
    w[ok] /= w[ok].sum(1, keepdims=True)
    # Spread the turn of the hand along the forearm instead of wringing the wrist.
    for S in "LR":
        a, b = J[f"forearm{S}"], J[f"hand{S}"]
        t = np.clip((REF - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
        fa = w[:, INDEX[f"forearm{S}"]].copy()
        w[:, INDEX[f"twist{S}"]] = fa * np.clip((t - 0.25) / 0.6, 0, 1)
        w[:, INDEX[f"forearm{S}"]] = fa * (1 - np.clip((t - 0.25) / 0.6, 0, 1))
        w = shoulder(REF, w, S)
    return w


WEIGHTS = rig_weights()


def head_shape(cfg):
    """Base vertices with this person's face on the shared body. Works in MakeHuman units."""
    full = BASE + macro(cfg.get("age", 0.5), cfg.get("muscle", 0.55), cfg.get("weight", 0.45), cfg.get("race", (1, 1, 1))) + sliders(cfg.get("face", {}))
    b = ids("body")
    size = lambda v: v[b][:, 1].max() - cube(v, "joint-neck")[1]
    k = size(_ref) / size(full) * cfg.get("head", 1.0)
    moved = (full - cube(full, "joint-head")) * k + cube(_ref, "joint-head")
    neck = WEIGHTS[:, [INDEX["neck"], INDEX["head"]]].sum(1)
    y0 = cube(_ref, "joint-neck")[1]
    t = np.clip((_ref[:, 1] - (y0 - 0.25)) / 0.7, 0, 1)
    t = (t * t * (3 - 2 * t))[:, None]
    t = np.where((neck > 0.02)[:, None] | (np.arange(len(_ref)) >= 13380)[:, None], t, 0)
    return _ref * (1 - t) + moved * t, t * k
