"""Puts finished parts into poses, for preview.py and fit.py. Needs neither the motion captures nor the packed army clips.

A pose is written as `legs`, `legs@time` or `legs@time+grip`:
  rest                    the bind pose
  walk@0.2, run@0.6 ...   a captured clip of the players (assets/built/characters/players/motion.*), whose first 28 bones are ours
  stand_pole_a@0.4        a scene of poses.py
  life_wash_a@0.5         a scene of life.py
  walk@0.2+pole:slope     the legs and trunk of a gait with the arms of a grip from poses.G
The cloth bones hang where the pendulums in compute.ts come to rest: no wind, no lag.
"""
import json
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np

import rig
from rig import INDEX, LOCAL, NAMES, PARENT, REST, Pose, between, lerp, mat, unit

ROOT = Path(__file__).resolve().parents[3]
LEFT = dict(pole="auto", shield="shield", spear="shield", onehand="free", great="auto", aim="gun", bow="free", free="free")


@lru_cache(None)
def _motion():
    keep, sys.argv = sys.argv, ["motion.py", ".", "."]
    try:
        import motion
        import poses
        import life
        poses.clips(motion.keyed); life.clips(motion.keyed)
    finally:
        sys.argv = keep
    return motion, poses, {c["name"]: c["job"] for c in motion.CLIPS if c.get("job")}


@lru_cache(None)
def _players():
    at = ROOT / "assets/built/characters/players"; m = json.load(open(at / "motion.json")); return {c["name"]: c for c in m["clips"]}, np.fromfile(at / "motion.bin", "<i2").reshape(-1, 116)


def _scene(name, t):
    motion, _, jobs = _motion(); full, n, loop, breathe, beats, left = jobs[name]
    # bake() makes every frame. One is enough: a clip of two frames whose keys are moved so that the first is the moment wanted.
    j = max(0, min(len(full) - 2, sum(1 for q in full if q[0] <= t) - 1)); a, b = full[j], full[j + 1]; u = motion.EASE[b[2]](np.clip((t - a[0]) / max(b[0] - a[0], 1e-6), 0, 1)); return motion.build({q: lerp(a[1][q], b[1][q], u) for q in a[1]}, left)


def _gait(name, t):
    clips, frames = _players(); c = clips[name]; q = frames[c["start"] + int(round(t * (c["count"] - (0 if c["loop"] else 1)))) % c["count"]]; L = np.repeat(np.eye(3)[None], len(NAMES), 0)
    for i in range(28):
        L[i] = mat(q[i * 4:i * 4 + 4] / 32767.0)
    return Pose.from_local(L, REST[0] + q[112:115] / 8192.0)


def _grip(pose, cls, name):
    """The arms of a grip on whatever trunk is there. Same numbers as motion.build, turned with the chest."""
    motion, poses, _ = _motion(); k = {**{a: np.array(b, float) for a, b in motion.STAND.items()}, **{a: b for a, b in poses.G[cls][name].items()}}; left = LEFT[cls]; P = pose.positions(); mid = (P[INDEX["upperarmL"]] + P[INDEX["upperarmR"]]) / 2
    rp, rd = mid + np.array(k["rp"]), unit(np.array(k["rd"], float))
    if left == "gun":
        rig.point(pose, rp, rd, np.array(k["re"]))
    else:
        rig.grab(pose, "R", rp, rd, np.array(k["re"]), fist=float(k["rg"]))
    if left == "shield":
        rig.shield(pose, mid + np.array(k["sc"]), k["sf"], k["su"], np.array(k["le"]))
    elif left in ("auto", "gun") and poses.G[cls][name].get("slide") is not None:
        rig.grab(pose, "L", rp + rd * k["slide"] - ([0, 0.035, 0] if left == "gun" else [0, 0, 0]), rd, np.array(k["le"]), fist=1.0)
    else:
        rig.grab(pose, "L", mid + np.array(k["lp"]), k["ld"], np.array(k["le"]), fist=float(k["lg"]))
    return pose


def _hang(pose):
    """Where the cloth pendulums of compute.ts settle."""
    P = pose.positions(); G = pose.G; face = G[0] @ np.array([0, 0, -1.0]); face = unit(face * [1, 0, 1]); side = np.cross(face, [0, 1, 0]); back = -face; kl, kr = (P[INDEX["calf" + S]] - P[INDEX["thigh" + S]] for S in "LR"); kl, kr = kl @ face, kr @ face
    for i, name in enumerate(NAMES[32:40]):
        b = 32 + i; p = PARENT[b]; down = 0.36 if i < 4 else 0.42; anchor = P[p] + G[p] @ LOCAL[b]; h = unit(np.array([0, -1, 0.16 if 4 <= i < 7 else 0.0])); home = anchor + G[p] @ h * down
        if i < 4:
            swing = [max(kl, kr), min(kl, kr), kl, kr][i]; home = home + face * swing * 0.92 + (side * (1 if i == 3 else -1) * (0.04 + 0.17 * abs(swing)) if i >= 2 else 0)
        tip = home + np.array([0, -9.8 / (60.0 if i < 4 or i == 7 else 26.0), 0])
        if i < 4:
            d = tip - home; tip = home + d * min(1, 0.125 / max(1e-3, np.linalg.norm(d)))
            if i == 0:
                knee = max((P[INDEX["calfL"]] - anchor) @ face, (P[INDEX["calfR"]] - anchor) @ face); tip = tip + face * max(0, knee + 0.09 - (tip - anchor) @ face)
        if 4 <= i < 7:
            legs = max(P[INDEX["calfL"]] @ back, P[INDEX["calfR"]] @ back) + 0.1; floor = max(anchor @ back - 0.02, legs if i >= 5 else -1e9); tip = tip + back * max(0, floor - tip @ back)
        G[b] = between(home - anchor, tip - anchor) @ G[p]; P[b] = anchor
    return pose


@lru_cache(None)
def pose(text):
    if text == "rest":
        return Pose()
    body, _, grip = text.partition("+"); name, _, t = body.partition("@"); t = float(t or 0)
    p = Pose() if name == "rest" else _scene(name, t) if name.startswith(("stand_", "life_", "arms_")) else _gait(name, t)
    if grip == "close":  # arms hanging as they do when he walks: what a cloak has to fall over
        q = pose("walk@0.2").G
        for i, n in enumerate(NAMES):
            if n.startswith(("upperarm", "forearm", "hand", "fing", "thumb")):
                p.G[i] = q[i]
    elif grip:
        _grip(p, *grip.split(":"))
    return _hang(p)


def bend(v, bones, weights, pose_, normals=None):
    """Linear skinning, as in the vertex shader. bones and weights are (n, k)."""
    if isinstance(pose_, str):
        pose_ = pose(pose_)
    P, G = pose_.positions(), pose_.G; out = np.zeros_like(v, dtype=float); nn = np.zeros_like(out)
    for k in range(bones.shape[1]):
        b, w = bones[:, k].astype(int), weights[:, k][:, None]; out += w * (np.einsum("nij,nj->ni", G[b], v - REST[b]) + P[b])
        if normals is not None:
            nn += w * np.einsum("nij,nj->ni", G[b], normals)
    return out if normals is None else (out, unit(nn))
