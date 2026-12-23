"""The skeleton in numbers: rest pose, forward kinematics, two-bone IK and retargeting of CMU motion."""
import json
import os
from pathlib import Path

import numpy as np

from skeleton import INDEX, NAMES, PARENT

CACHE = Path(os.environ["ARMY_CACHE"])
JOINT = {k: np.array(v) for k, v in json.load(open(CACHE / "joints.json")).items()}
REST = np.array([JOINT[n] for n in NAMES])
LOCAL = np.array([REST[i] - (REST[p] if p >= 0 else 0) for i, p in enumerate(PARENT)])
NB = len(NAMES)
FPS = 30
I3 = np.eye(3)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
lerp = lambda a, b, t: a + (b - a) * t


def axis_angle(axis, deg):
    x, y, z = unit(np.asarray(axis, float)); a = np.radians(deg); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def euler(yaw=0, pitch=0, roll=0):
    """yaw turns left, pitch leans forward, roll leans to the figure's right. Degrees."""
    return axis_angle((0, 1, 0), yaw) @ axis_angle((1, 0, 0), -pitch) @ axis_angle((0, 0, 1), -roll)


def between(a, b):
    a, b = unit(np.asarray(a, float)), unit(np.asarray(b, float)); v = np.cross(a, b); c = a @ b
    if c < -0.9999:
        return axis_angle(np.cross(a, [0.3, 1, 0.2]), 180)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return I3 + k + k @ k / (1 + c)


def basis(d, n):
    """Orthonormal frame with x along d and y as close to n as possible."""
    x = unit(np.asarray(d, float)); y = np.asarray(n, float); y = unit(y - x * (y @ x)); return np.stack([x, y, np.cross(x, y)], 1)


def turn(d0, n0, d1, n1):
    return basis(d1, n1) @ basis(d0, n0).T


def quat(R):
    m = R; t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(m[i, i] - m[j, j] - m[k, k] + 1, 1e-12)) * 2; q = [0, 0, 0, (m[k, j] - m[j, k]) / s]; q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s
    q = np.array(q); return q / np.linalg.norm(q)


def mat(q):
    x, y, z, w = q / np.linalg.norm(q)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def slerp(a, b, t):
    if a @ b < 0:
        b = -b
    d = min(a @ b, 1.0)
    if d > 0.9995:
        q = lerp(a, b, t)
    else:
        th = np.arccos(d); q = (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)
    return q / np.linalg.norm(q)


class Pose:
    """Global rotations per bone plus the pelvis position."""

    def __init__(self, G=None, root=None):
        self.G = np.repeat(I3[None], NB, 0) if G is None else G.copy(); self.root = REST[0].copy() if root is None else np.array(root, float)

    def positions(self):
        P = np.zeros((NB, 3)); P[0] = self.root
        for i in range(1, NB):
            P[i] = P[PARENT[i]] + self.G[PARENT[i]] @ LOCAL[i]
        return P

    def pos(self, name):
        return self.positions()[INDEX[name]]

    def local(self):
        return np.array([self.G[i] if p < 0 else self.G[p].T @ self.G[i] for i, p in enumerate(PARENT)])

    @staticmethod
    def from_local(L, root):
        G = np.zeros((NB, 3, 3))
        for i, p in enumerate(PARENT):
            G[i] = L[i] if p < 0 else G[p] @ L[i]
        return Pose(G, root)

    def copy(self):
        return Pose(self.G, self.root)

    def spread(self, name, R):
        """Rotates a bone and everything below it."""
        i = INDEX[name]; kids = {i}
        for j in range(i + 1, NB):
            if PARENT[j] in kids:
                kids.add(j)
        for j in kids:
            self.G[j] = R @ self.G[j]
        return self


FIST = {"R": unit(JOINT["indexR"] - JOINT["pinkyR"]), "L": unit(JOINT["indexL"] - JOINT["pinkyL"])}
HANDF = {S: unit(JOINT["fingA" + S] - JOINT["hand" + S]) for S in "LR"}
_up = {S: unit(JOINT["forearm" + S] - JOINT["upperarm" + S]) for S in "LR"}
_lo = {S: unit(JOINT["hand" + S] - JOINT["forearm" + S]) for S in "LR"}
_nA = {S: unit(np.cross(_up[S], _lo[S])) for S in "LR"}
_th = {S: unit(JOINT["calf" + S] - JOINT["thigh" + S]) for S in "LR"}
_ca = {S: unit(JOINT["foot" + S] - JOINT["calf" + S]) for S in "LR"}
_nL = np.array([1.0, 0, 0])


def two_bone(a, target, l1, l2, pole):
    """Middle joint for a chain from a to target, bending towards pole. Returns (joint, reached end)."""
    d = target - a; L = np.clip(np.linalg.norm(d), abs(l1 - l2) + 1e-3, (l1 + l2) * 0.9985); x = unit(d); k = (l1 * l1 + L * L - l2 * l2) / (2 * L); h = np.sqrt(max(l1 * l1 - k * k, 0)); p = pole - x * (pole @ x); return a + x * k + unit(p) * h, a + x * L


def arm(pose, S, target, pole=None):
    """Bends an arm so the wrist reaches target (model space). pole is the direction the elbow points."""
    P = pose.positions(); s = P[INDEX["upperarm" + S]]; side = -1 if S == "L" else 1; pole = np.array([side * 0.6, -0.75, 0.35]) if pole is None else np.asarray(pole, float)
    l1, l2 = np.linalg.norm(LOCAL[INDEX["forearm" + S]]), np.linalg.norm(LOCAL[INDEX["hand" + S]]); e, w = two_bone(s, np.asarray(target, float), l1, l2, pole); u, f = unit(e - s), unit(w - e); n = np.cross(u, f); n = unit(n) if np.linalg.norm(n) > 1e-3 else unit(np.cross(u, -pole))
    old = pose.G[INDEX["forearm" + S]].copy(); pose.G[INDEX["upperarm" + S]] = turn(_up[S], _nA[S], u, n); new = turn(_lo[S], _nA[S], f, n); pose.G[INDEX["forearm" + S]] = new
    R = new @ old.T
    for b in ("hand", "fingA", "fingB", "thumb", "prop"):
        i = INDEX[b + S]; pose.G[i] = R @ pose.G[i]
    return pose


def set_hand(pose, S, R):
    pose.G[INDEX["hand" + S]] = R
    for b in ("fingA", "fingB", "thumb") + (("prop",) if S == "R" else ()):
        pose.G[INDEX[b + S]] = R
    # Half of the wrist's twist belongs to the forearm, as the radius turns over the ulna.
    f = pose.G[INDEX["forearm" + S]]; d = f @ _lo[S]; rel = R @ (pose.G[INDEX["forearm" + S]].T); a = unit(np.cross(d, [0.13, 0.7, 0.7])); b = rel @ a; b = b - d * (b @ d)
    ang = np.degrees(np.arctan2(np.cross(a, unit(b)) @ d, a @ unit(b))); pose.G[INDEX["forearm" + S]] = axis_angle(d, np.clip(ang, -120, 120) * 0.5) @ f; return pose


def curl(pose, S, amount, thumb=None):
    """Closes the fingers. 0 is relaxed, 1 a fist round a shaft."""
    R = pose.G[INDEX["hand" + S]]; ax = R @ FIST[S] * (1 if S == "R" else -1); a = axis_angle(ax, 66 * amount); b = axis_angle(ax, 152 * amount); pose.G[INDEX["fingA" + S]] = a @ R; pose.G[INDEX["fingB" + S]] = b @ R
    k = np.clip(amount if thumb is None else thumb, 0, 1); pose.G[INDEX["thumb" + S]] = R @ mat(slerp(np.array([0, 0, 0, 1.0]), THUMB[S], k)); return pose


SHOULDER_Y = 1.42


def _thumb(S):
    """The turn that lays the thumb over the closed fingers, on the far side of a shaft."""
    J_ = JOINT["thumb" + S]; grip = JOINT["hand" + S] * 0.35 + JOINT["fingA" + S] * 0.65; back = np.cross(HANDF[S], FIST[S]); back = back if back[1] > 0 else -back; T = np.load(CACHE / "human.npz")["thumbs"]["LR".index(S)]; rest = unit(T[2] - T[0]); return quat(between(rest, unit(grip + FIST[S] * 0.022 + HANDF[S] * 0.0 - back * 0.047 - J_)))


THUMB = {S: _thumb(S) for S in "LR"}
# Crossbows, guns and siphons point along the knuckles, not along the fist.
BARREL = unit(JOINT["fingBR"] - JOINT["handR"]); BARREL_UP = unit(FIST["R"] - BARREL * (FIST["R"] @ BARREL))


def point(pose, at, barrel, pole=None, up=(0, 1, 0)):
    """Right hand on a pistol grip or trigger: the weapon points along `barrel`, its top towards `up`."""
    at, barrel = np.asarray(at, float), unit(np.asarray(barrel, float)); u = np.asarray(up, float); u = u if abs(unit(u) @ barrel) < 0.93 else np.array([0, 0.25, 1.0]); R = turn(BARREL, BARREL_UP, barrel, u); arm(pose, "R", at - R @ GRIP["R"], pole); set_hand(pose, "R", R); return curl(pose, "R", 0.85)


GRIP = {"R": REST[INDEX["propR"]] - REST[INDEX["handR"]], "L": (JOINT["handL"] * 0.35 + JOINT["fingAL"] * 0.65) - JOINT["handL"]}


def grab(pose, S, point, direction, pole=None, back=None, fist=1.0):
    """Puts a fist on a shaft: the grip at `point`, the thumb side along `direction`. The hand turns round the shaft to suit the forearm."""
    point, direction = np.asarray(point, float), unit(np.asarray(direction, float)); wrist = point.copy(); R = I3
    for _ in range(6):
        arm(pose, S, wrist, pole); f = unit(pose.G[INDEX["forearm" + S]] @ _lo[S]) if back is None else np.asarray(back, float); g = f - direction * (f @ direction)
        if np.linalg.norm(g) < 0.05:
            g = np.cross(direction, [1, 0.1, 0])
        R = turn(FIST[S], HANDF[S], direction, g); wrist = point - R @ GRIP[S]
    arm(pose, S, wrist, pole); set_hand(pose, S, R); return curl(pose, S, fist)


def leg(pose, S, ankle, foot=None, knee=None):
    """Plants the ankle at a point. foot is the foot's rotation, knee the direction the knee points."""
    P = pose.positions(); a = P[INDEX["thigh" + S]]; foot = I3 if foot is None else foot; k = foot @ np.array([-0.12 if S == "L" else 0.12, 0, -1.0]) if knee is None else np.asarray(knee, float)
    l1, l2 = np.linalg.norm(LOCAL[INDEX["calf" + S]]), np.linalg.norm(LOCAL[INDEX["foot" + S]]); e, w = two_bone(a, np.asarray(ankle, float), l1, l2, k); u, f = unit(e - a), unit(w - e); n = unit(np.cross(unit(k - u * (k @ u)), u)) * -1
    n = n if n @ (foot @ _nL) > 0 else -n; pose.G[INDEX["thigh" + S]] = turn(_th[S], _nL, u, n); pose.G[INDEX["calf" + S]] = turn(_ca[S], _nL, f, n); pose.G[INDEX["foot" + S]] = foot; pose.G[INDEX["toe" + S]] = foot; return pose


OUT_L = np.cross(HANDF["L"], unit(JOINT["pinkyL"] - JOINT["indexL"])); OUT_L = OUT_L if OUT_L[1] > 0 else -OUT_L; OUT_L = unit(OUT_L - _lo["L"] * (OUT_L @ _lo["L"]))
UP_L = -unit(JOINT["pinkyL"] - JOINT["indexL"]); UP_L = unit(UP_L - OUT_L * (UP_L @ OUT_L))


def shield(pose, centre, facing, up=(0, 1, 0), pole=None):
    """Holds a shield near `centre`, facing `facing`, with the whole forearm lying flat behind it.

    The elbow has to stay on its arc round the shoulder, so of all the slants a forearm can take behind the shield this
    picks the one that needs the least shifting, and lets the shield move the rest of the way.
    """
    facing = unit(np.asarray(facing, float)); up = np.asarray(up, float); up = unit(up - facing * (up @ facing)); across = np.cross(facing, up)
    c = np.asarray(centre, float) - facing * 0.085; s = pose.positions()[INDEX["upperarmL"]]; l1, l2 = np.linalg.norm(LOCAL[INDEX["forearmL"]]), np.linalg.norm(LOCAL[INDEX["handL"]]); best = None
    for a in np.radians(np.arange(-15, 71, 5)):
        f = across * np.cos(a) + up * np.sin(a); e = c - f * l2 * 0.5; miss = abs(np.linalg.norm(e - s) - l1) + 0.0006 * abs(np.degrees(a) - 22) + 0.4 * max(0, (e - s) @ np.array([0, 1, 0]))
        if best is None or miss < best[0]:
            best = (miss, f, s + unit(e - s) * l1)
    _, f, e = best; w = e + f * l2; mid = (s + w) / 2; arm(pose, "L", w, e - mid)
    R = turn(_lo["L"], OUT_L, f, facing); pose.G[INDEX["forearmL"]] = R
    for b in ("handL", "fingAL", "fingBL", "thumbL"):
        pose.G[INDEX[b]] = R
    curl(pose, "L", 1); pose.G[INDEX["propL"]] = basis(up, facing) @ basis(UP_L, OUT_L).T; return pose


# ---------------------------------------------------------------- CMU motion

CMU = dict(pelvis="Hips", spine1="LowerBack", spine2="Spine", chest="Spine1", neck="Neck", head="Head", clavL="LeftShoulder", upperarmL="LeftArm", forearmL="LeftForeArm", handL="LeftHand", clavR="RightShoulder", upperarmR="RightArm", forearmR="RightForeArm", handR="RightHand", thighL="LeftUpLeg", calfL="LeftLeg", footL="LeftFoot", toeL="LeftToeBase", thighR="RightUpLeg", calfR="RightLeg", footR="RightFoot", toeR="RightToeBase")


def read_bvh(path):
    names, parent, offset, channels, stack = [], [], [], [], []; lines = open(path).read().split("\n"); i = 0
    while "MOTION" not in lines[i]:
        p = lines[i].split()
        if p and p[0] in ("ROOT", "JOINT"):
            names.append(p[1]); parent.append(stack[-1] if stack else -1); stack.append(len(names) - 1); offset.append(None); channels.append([])
        elif p and p[0] == "End":
            stack.append(-2)
        elif p and p[0] == "OFFSET" and stack[-1] >= 0:
            offset[stack[-1]] = [float(x) for x in p[1:4]]
        elif p and p[0] == "CHANNELS":
            channels[stack[-1]] = p[2:]
        elif p and p[0] == "}":
            stack.pop()
        i += 1
    n = int(lines[i + 1].split()[1]); data = np.array([[float(x) for x in l.split()] for l in lines[i + 3: i + 3 + n]]); return names, parent, np.array(offset), channels, data


C = np.diag([-1.0, 1, -1])
_tdir = {"L": np.array([-1.0, 0, 0]), "R": np.array([1.0, 0, 0])}
ALIGN = {n: I3 for n in NAMES}
for _S, _y in (("L", np.array([0, -1.0, 0])), ("R", np.array([0, 1.0, 0]))):
    ALIGN["upperarm" + _S] = turn(_up[_S], _nA[_S], _tdir[_S], _y); ALIGN["forearm" + _S] = turn(_lo[_S], _nA[_S], _tdir[_S], _y); ALIGN["hand" + _S] = turn(HANDF[_S], FIST[_S], _tdir[_S], np.array([0, 0, -1.0]))
    ALIGN["thigh" + _S] = between(_th[_S], [0, -1, 0]); ALIGN["calf" + _S] = between(_ca[_S], [0, -1, 0])


def mocap(path, start=None, stop=None):
    """Retargets a BVH clip. Times in seconds. Returns poses at 30 fps, on a floor at 0."""
    names, parent, offset, channels, data = read_bvh(path); T = data[0]; data = data[1:]; a, b = int((start or 0) * 120), int(stop * 120) if stop else len(data); data = data[a:b:4]; X = dict(X=(1, 0, 0), Y=(0, 1, 0), Z=(0, 0, 1))

    def glob(row):
        G, P, k = [], [], 0
        for i, ch in enumerate(channels):
            R, p = I3, offset[i].copy()
            for c in ch:
                if c.endswith("position"):
                    p["XYZ".index(c[0])] = row[k] if i == 0 else p["XYZ".index(c[0])]
                else:
                    R = R @ axis_angle(X[c[0]], row[k])
                k += 1
            if parent[i] < 0:
                G.append(R); P.append(p)
            else:
                G.append(G[parent[i]] @ R); P.append(P[parent[i]] + G[parent[i]] @ p)
        return np.array(G), np.array(P)

    G0, P0 = glob(T); at = {n: i for i, n in enumerate(names)}; leg_c = np.linalg.norm(P0[at["LeftLeg"]] - P0[at["LeftUpLeg"]]) + np.linalg.norm(P0[at["LeftFoot"]] - P0[at["LeftLeg"]]); mine = np.linalg.norm(LOCAL[INDEX["calfL"]]) + np.linalg.norm(LOCAL[INDEX["footL"]]); k = mine / leg_c; out = []
    for row in data:
        G, P = glob(row); pose = Pose()
        for n, c in CMU.items():
            pose.G[INDEX[n]] = C @ G[at[c]] @ G0[at[c]].T @ C @ ALIGN[n]
        for i, n in enumerate(NAMES):
            if n not in CMU:
                pose.G[i] = pose.G[PARENT[i]]
        hips = (P[at["LeftUpLeg"]] + P[at["RightUpLeg"]]) / 2 * k; pose.root = C @ hips; pose.root = pose.root - pose.G[0] @ ((LOCAL[INDEX["thighL"]] + LOCAL[INDEX["thighR"]]) / 2); out.append(pose)
    low = np.percentile([min(p.pos("footL")[1] - REST[INDEX["footL"]][1], p.pos("footR")[1] - REST[INDEX["footR"]][1]) for p in out], 4)
    for p in out:
        p.root[1] -= low
    return out
