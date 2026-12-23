"""Finds weapons, shields and hands that pass through their owner.

ARMY_CACHE=... python clash.py <clips pickle from motion.py> [name prefix ...]
Prints the worst depth in centimetres per clip and weapon. The body is padded by the thickness of a mail coat. The first and last
12 cm round each fist are ignored, because hands are supposed to touch what they hold.
"""
import pickle
import sys

import numpy as np

from rig import FIST, INDEX, JOINT, LOCAL, REST, BARREL, unit

# Weapon as segments in the fist's frame: (from, to, radius) along the shaft, plus a sideways offset for heads. y is the shaft, x the edge.
POLE = lambda top: [((0, -0.88, 0), (0, top, 0), 0.02)]
WEAPONS = dict(
    pole=dict(halberd=POLE(1.35), scythe=POLE(0.76) + [((0, 0.74, 0), (0.6, 0.42, 0.05), 0.03), ((0.0, 0.16, 0), (0.15, 0.18, 0), 0.015)], pitchfork=POLE(1.2), flail=POLE(0.7) + [((0, 0.72, 0), (0.1, 1.1, 0.04), 0.03)]),
    spear=dict(spear=POLE(1.65)), staff=dict(staff=POLE(1.0)), standard=dict(banner=POLE(2.1)),
    shield=dict(sword=[((0, -0.07, 0), (0, 0.84, 0), 0.02), ((-0.09, 0.06, 0), (0.09, 0.06, 0), 0.012)], axe=[((0, -0.16, 0), (0, 0.56, 0), 0.018), ((0, 0.5, 0), (0.13, 0.5, 0), 0.05)]),
    great=dict(greatsword=[((0, -0.24, 0), (0, 1.12, 0), 0.022), ((-0.14, 0.07, 0), (0.14, 0.07, 0), 0.012)]),
    aim=dict(crossbow=[((0, -0.26, 0.03), (0, 0.45, 0.03), 0.03), ((-0.34, 0.32, 0.03), (0, 0.45, 0.03), 0.015), ((0, 0.45, 0.03), (0.34, 0.32, 0.03), 0.015)], gun=[((0, -0.37, 0.0), (0, 0.75, 0.04), 0.025)]),
)
WEAPONS["onehand"] = WEAPONS["shield"]
CLASS = {}
# Half width, front and back of the trunk by height, from the reference body, before padding.
Y = np.arange(0.85, 1.5, 0.05); HALF = np.array([0.19, 0.18, 0.172, 0.16, 0.152, 0.146, 0.143, 0.15, 0.163, 0.172, 0.165, 0.17, 0.13]); F = np.array([0.125, 0.126, 0.141, 0.145, 0.147, 0.146, 0.144, 0.146, 0.15, 0.154, 0.144, 0.116, 0.091]); K = np.array([0.077, 0.092, 0.094, 0.078, 0.063, 0.061, 0.07, 0.078, 0.086, 0.091, 0.094, 0.093, 0.074])
PAD = 0.032


def capsule(p, a, b, r):
    d = b - a; t = np.clip((p - a) @ d / max(d @ d, 1e-9), 0, 1)[:, None]; return r - np.linalg.norm(p - a - d * t, axis=1)


def depth(pose, pts, radius, near, own="R", offhand=True):
    """How far each point is inside the body, in metres, and which part it is in."""
    P = pose.positions(); G = pose.G; best = np.full(len(pts), -9.0); where = np.zeros(len(pts), int); names = ["trunk", "head", "neck", "thigh", "calf", "upper arm", "forearm"]
    def put(d, k):
        m = d > best; best[m] = d[m]; where[m] = k
    # The trunk bends: use the frame of whichever spine bone is level with the point.
    for b, lo, hi in (("pelvis", 0.85, 1.02), ("spine1", 1.0, 1.1), ("spine2", 1.07, 1.19), ("chest", 1.15, 1.47)):
        i = INDEX[b]; q = (pts - P[i]) @ G[i] + REST[i]; m = (q[:, 1] >= lo) & (q[:, 1] <= hi); h = np.interp(q[:, 1], Y, HALF) + PAD + radius; f = np.interp(q[:, 1], Y, F) + PAD + radius; k = np.interp(q[:, 1], Y, K) + PAD + radius; zc = (k - f) / 2; zr = (k + f) / 2; e = np.sqrt((q[:, 0] / h) ** 2 + ((q[:, 2] - zc) / zr) ** 2); put(np.where(m, (1 - e) * np.minimum(h, zr), -9), 0)
    i = INDEX["head"]; put(0.108 + radius - np.linalg.norm((pts - P[i]) @ G[i] + REST[i] - [0, 1.668, -0.055], axis=1), 1); put(capsule(pts, P[INDEX["neck"]], P[INDEX["head"]], 0.068 + radius), 2)
    for S in "LR":
        put(capsule(pts, P[INDEX["thigh" + S]] + [0, -0.05, 0], P[INDEX["calf" + S]], 0.085 + radius), 3); put(capsule(pts, P[INDEX["calf" + S]], P[INDEX["foot" + S]], 0.06 + radius), 4)
        far = ~near[S]; put(np.where(far, capsule(pts, P[INDEX["upperarm" + S]], P[INDEX["forearm" + S]], 0.055 + radius), -9), 5); put(np.where(far, capsule(pts, P[INDEX["forearm" + S]], lerp_(P[INDEX["forearm" + S]], P[INDEX["hand" + S]], 0.8), 0.045 + radius), -9), 6)
    return best, where, names


lerp_ = lambda a, b, t: a + (b - a) * t


def weapon_points(pose, cls, segs):
    P = pose.positions(); at = P[INDEX["propR"]]; R = pose.G[INDEX["handR"]]
    if cls == "aim":
        y = BARREL; z = unit(FIST["R"] - y * (FIST["R"] @ y)); x = np.cross(y, z); base = np.stack([x, y, z], 1)
    else:
        y = FIST["R"]; z0 = np.array([0, 0, -1.0]); x = unit(np.cross(z0, y)); z = np.cross(x, y); base = np.stack([z, y, -x], 1) if False else np.stack([x, y, z], 1); c, s = 0.0, 1.0; base = base @ np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    out, rad = [], []
    for a, b, r in segs:
        a, b = np.array(a, float), np.array(b, float); n = max(2, int(np.linalg.norm(b - a) / 0.03)); q = a + (b - a) * np.linspace(0, 1, n)[:, None]; out.append(at + q @ base.T @ R.T); rad.append(np.full(n, r))
    return np.concatenate(out), np.concatenate(rad)


def check(name, poses, cls):
    rows = []; step = max(1, len(poses) // 40)
    for w, segs in WEAPONS.get(cls, {}).items():
        worst = (0, 0, "")
        for k in range(0, len(poses), step):
            p = poses[k]; pts, rad = weapon_points(p, cls, segs); P = p.positions(); near = {S: np.linalg.norm(pts - (P[INDEX["hand" + S]] * 0.35 + P[INDEX["fingA" + S]] * 0.65), axis=1) < 0.18 for S in "LR"}; d, i, names = depth(p, pts, rad, near); d = np.where(near["R"] & (i >= 5), -9, d)
            j = int(np.argmax(d)); low = pts[:, 1].min()
            if d[j] > worst[0]:
                worst = (d[j], k / len(poses), names[i[j]])
            if low < -0.06 and -low > worst[0]:
                worst = (-low, k / len(poses), "ground")
        rows.append((w, *worst))
    if cls in ("shield", "spear"):
        worst = (0, 0, "")
        for k in range(0, len(poses), step):
            p = poses[k]; P = p.positions(); R = p.G[INDEX["propL"]]; c = P[INDEX["propL"]]; from rig import OUT_L, UP_L  # noqa: E702
            side = np.cross(UP_L, OUT_L); g = np.array([c + R @ (OUT_L * 0.075 + UP_L * v + side * u) for v in np.linspace(-0.3, 0.26, 9) for u in np.linspace(-0.22, 0.22, 7)]); no = np.zeros(len(g), bool); d, i, names = depth(p, g, np.full(len(g), 0.006), {"L": ~no, "R": no}); j = int(np.argmax(d))
            if d[j] > worst[0]:
                worst = (d[j], k / len(poses), names[i[j]])
        rows.append(("heater", *worst))
    return rows


if __name__ == "__main__":
    clips = pickle.load(open(sys.argv[1], "rb")); want = sys.argv[2:]; bad = 0; meta = {}
    for name, poses, *info in clips:
        cls = (info[0] or {}).get("stance") or (info[0] or {}).get("cls") if info else None
        if not cls or (want and not any(name.startswith(w) for w in want)):
            continue
        for w, d, t, part in check(name, poses, cls):
            if d > 0.012:
                bad += 1; print(f"{name:20s} {w:11s} {d * 100:5.1f} cm  {part:9s} at {t:.2f}")
    print(bad, "clashes over 1.2 cm")
