"""Recorded walking and running for the players: whole takes with their travel, for src/client/characters/motion/moves.ts to choose from.

ARMY_CACHE=... python moves.py <folder with the ACCAD takes> <output folder> [folder with the CMU takes]

Takes come from the Open Motion Project (ACCAD, The Ohio State University, CC BY 3.0). One man walks, runs, starts, stops and turns there.
The fast ones come from subject 127 of the Carnegie Mellon University motion capture database (free to use, mocap.cs.cmu.edu).
Every take is put on the players' bones at 30 pictures a second, its feet are held still while they carry, and it is written with what the
search in the game needs: where the body goes, where the feet are and how fast both move.
"""
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("ARMY_CACHE", "/tmp/army/cache")
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "army"))
from rig import *  # noqa: E402,F401,F403
from rig import C, read_bvh  # noqa: E402

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2]); CMU_SRC = Path(sys.argv[3]) if len(sys.argv) > 3 else None
STORE = 28
BONES = dict(pelvis="Hips", spine1="ToSpine", spine2="Spine", chest="Spine1", neck="Neck", head="Head", clavL="LeftShoulder", upperarmL="LeftArm", forearmL="LeftForeArm", handL="LeftHand", clavR="RightShoulder", upperarmR="RightArm", forearmR="RightForeArm", handR="RightHand", thighL="LeftUpLeg", calfL="LeftLeg", footL="LeftFoot", toeL="LeftToeBase", thighR="RightUpLeg", calfR="RightLeg", footR="RightFoot", toeR="RightToeBase")
# Take, first and last second (None: to the end), and what is in it.
TAKES = [(f"Male2_{n}", None, None) for n in (
    "A1_Stand B1_StandToWalk B2_WalkToStand B3_Walk B9_WalkTurnLeft90 B10_WalkTurnLeft45 B11_WalkTurnLeft135 B12_WalkTurnRight90 B13_WalkTurnRight135 B14_WalkTurnRight45 "
    "B15_WalkTurnAround B16_WalkTurnChange C1_StandToRun C2_RunToStand C3_Run C4_RunToWalk C5_WalkToRun C11_RunTurnLeft90 C12_RunTurnLeft45 C13_RunTurnLeft135 C14_RunTurnRight90 "
    "C15_RunTurnRight45 C16_RunTurnRight135 C16_RunTurnAround C17_RunChangeDirection").split()]
FAST = [(f"127_{n:02d}", None, None) for n in (3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 17, 18, 19, 20)]
AXIS = dict(X=(1, 0, 0), Y=(0, 1, 0), Z=(0, 0, 1))


class Take:
    def __init__(self, name):
        lines = open(SRC / f"{name}.bvh").read().split("\n"); self.rate = 1 / float(next(l for l in lines if "Frame Time" in l).split()[-1])
        self.names, self.parent, self.offset, self.channels, self.data = read_bvh(SRC / f"{name}.bvh"); self.at = {n: i for i, n in enumerate(self.names)}
        step = max(1, round(self.rate / FPS)); self.data = self.data[::step]
        G, P = zip(*(self.glob(r) for r in self.data)); self.G, self.P = np.array(G), np.array(P)

    def glob(self, row):
        G, P, k = [], [], 0
        for i, ch in enumerate(self.channels):
            R, p = I3, self.offset[i].copy()
            for c in ch:
                if c.endswith("position"):
                    p["XYZ".index(c[0])] = row[k]
                else:
                    R = R @ axis_angle(AXIS[c[0]], row[k])
                k += 1
            q = self.parent[i]; G.append(R if q < 0 else G[q] @ R); P.append(p if q < 0 else P[q] + G[q] @ p)
        return np.array(G), np.array(P)


def flat(v):
    return unit(np.array([v[0], 0, v[2]]))


def yaw_of(d):
    return np.arctan2(-d[0], -d[2])


def calibrate():
    """How the players' bones lie on this man's bones while he stands straight, facing where he looks."""
    t = Take("Male2_A1_Stand"); i = 5; G, P = t.G[i], t.P[i] @ C; at = t.at
    across = flat(P[at["RightUpLeg"]] - P[at["LeftUpLeg"]]); ahead = np.array([across[2], 0, -across[0]]); H = axis_angle((0, 1, 0), -np.degrees(yaw_of(ahead)))
    way = lambda a, b: H @ (P[at[b]] - P[at[a]]); fit = {n: I3 for n in BONES}; J = lambda n: REST[INDEX[n]]
    for S, side in (("L", "Left"), ("R", "Right")):
        fit["thigh" + S] = between(J("calf" + S) - J("thigh" + S), way(side + "UpLeg", side + "Leg")); fit["calf" + S] = between(J("foot" + S) - J("calf" + S), way(side + "Leg", side + "Foot"))
        mine, his = J("toe" + S) - J("foot" + S), way(side + "Foot", side + "ToeBase"); fit["foot" + S] = fit["toe" + S] = axis_angle((0, 1, 0), np.degrees(yaw_of(his) - yaw_of(mine)))
        fit["upperarm" + S] = between(J("forearm" + S) - J("upperarm" + S), way(side + "Arm", side + "ForeArm")); fit["forearm" + S] = between(J("hand" + S) - J("forearm" + S), way(side + "ForeArm", side + "Hand")); fit["hand" + S] = fit["forearm" + S]
    legs = lambda q: np.linalg.norm(q[at["LeftUpLeg"]] - q[at["LeftLeg"]]) + np.linalg.norm(q[at["LeftLeg"]] - q[at["LeftFoot"]])
    mine = np.linalg.norm(J("thighL") - J("calfL")) + np.linalg.norm(J("calfL") - J("footL"))
    hips = (P[at["LeftUpLeg"]] + P[at["RightUpLeg"]]) / 2; feet = min(P[at["LeftToeBase"]][1], P[at["RightToeBase"]][1])
    return G, H, fit, mine / legs(t.P[i]), feet, hips


def poses(t, cal):
    G0, H, fit, k, floor, _ = cal; out = []
    for G, P in zip(t.G, t.P @ C):
        p = Pose()
        for n, c in BONES.items():
            i = t.at[c]; p.G[INDEX[n]] = C @ G[i] @ G0[i].T @ C @ H.T @ fit[n]
        for i, n in enumerate(NAMES):
            if n not in BONES:
                p.G[i] = p.G[PARENT[i]]
        hips = (P[t.at["LeftUpLeg"]] + P[t.at["RightUpLeg"]]) / 2 - [0, floor, 0]; hips = hips * k; hips[1] += REST[INDEX["toeL"]][1]
        p.root = hips - p.G[0] @ ((LOCAL[INDEX["thighL"]] + LOCAL[INDEX["thighR"]]) / 2); out.append(p)
    return out


def smoothed(x, n):
    w = np.hanning(2 * n + 3)[1:-1]; w /= w.sum(); y = np.concatenate([np.repeat(x[:1], n, 0), x, np.repeat(x[-1:], n, 0)]); return np.stack([np.convolve(y[:, c], w, "valid") for c in range(x.shape[1])], 1)


HEEL = np.array([0, -0.0723, 0.055]); BALL = np.array([0, -0.0084, 0])


def soles(P):
    r = {}
    for S in "LR":
        a, b = INDEX["foot" + S], INDEX["toe" + S]; X = [p.positions() for p in P]
        r[S] = np.array([[x[a] + p.G[a] @ HEEL, x[b] + p.G[b] @ BALL] for x, p in zip(X, P)])
    return r


def contacts(s):
    """A foot carries while its ball or its heel neither moves nor hangs in the air."""
    down = {}
    for S in "LR":
        v = np.zeros((len(s[S]), 2)); v[1:-1] = np.linalg.norm(s[S][2:] - s[S][:-2], axis=2) * FPS / 2; v[0], v[-1] = v[1], v[-2]
        ball = (v[:, 1] < 0.55) & (s[S][:, 1, 1] < 0.06); heel = (v[:, 0] < 0.45) & (s[S][:, 0, 1] < 0.06); d = ball | heel
        for i in range(1, len(d) - 1):  # single pictures are noise
            if d[i - 1] == d[i + 1] != d[i]:
                d[i] = d[i - 1]
        down[S] = d
    return down


def hold(P, down):
    """The ball of a carrying foot stands still. What that takes away is let go of over the pictures around it."""
    s = soles(P)
    for S in "LR":
        n = len(P); shift = np.zeros((n, 3)); d = down[S]; i = 0; fixed = np.zeros(n, bool)
        while i < n:
            if d[i]:
                j = i
                while j + 1 < n and d[j + 1]:
                    j += 1
                b = s[S][i:j + 1, 1]; low = b[:, 1] < b[:, 1].min() + 0.03; rest = np.median(b[low], 0); shift[i:j + 1] = [rest[0], 0, rest[2]] - b * [1, 0, 1]; shift[i:j + 1, 1] = -np.minimum(b[:, 1], 0); fixed[i:j + 1] = True; i = j + 1
            else:
                i += 1
        known = np.flatnonzero(fixed)
        if not len(known):
            continue
        for i in np.flatnonzero(~fixed):
            a, b = known[known < i], known[known > i]; w = np.zeros(3)
            if len(a):
                w += shift[a[-1]] * (1 - smooth(0, 5, i - a[-1]))
            if len(b):
                w += shift[b[0]] * (1 - smooth(0, 5, b[0] - i))
            shift[i] = w
        for i, p in enumerate(P):
            f = INDEX["foot" + S]; a = p.pos("foot" + S) + shift[i]; F, T = p.G[f].copy(), p.G[f + 1].copy(); knee = p.G[f - 1] @ np.array([0, 0, -1.0]) + p.G[f - 2] @ np.array([0, 0, -1.0]); leg(p, S, a, F, knee); p.G[f + 1] = T
    return P


def build():
    cal = calibrate(); takes = []
    for name, a, b in TAKES + (FAST if CMU_SRC else []):
        P = mocap(CMU_SRC / f"{name}.bvh")[3:] if name[0] == "1" else poses(Take(name), cal)[2:]; name = name if name[0] == "1" else name[6:]; P = P[int((a or 0) * FPS): int(b * FPS) if b else None]; low = np.percentile([min(s[1] for s in x) for x in np.concatenate([soles(P)["L"], soles(P)["R"]], 1)], 3)
        for p in P:
            p.root[1] -= low
        down = contacts(soles(P)); hold(P, down); takes.append((name, P, down))
        root = np.array([p.root for p in P]); v = np.linalg.norm(np.diff(smoothed(root, 6) * [1, 0, 1], axis=0), axis=1) * FPS
        print(f"{name:26s} {len(P) / FPS:5.1f} s  speed start {v[:5].mean():.2f} most {v.max():.2f} end {v[-5:].mean():.2f}  hips {root[:, 1].min():.2f} to {root[:, 1].max():.2f}  steps {sum((np.diff(down[S].astype(int)) == 1).sum() for S in 'LR')}  down {np.mean(down['L']):.2f} {np.mean(down['R']):.2f}")
    return takes


def write(takes):
    OUT.mkdir(parents=True, exist_ok=True); rows, meta, start = [], [], 0
    for name, P, down in takes:
        prev = None; X = np.array([p.root for p in P]) - REST[0] * [1, 0, 1]
        # Where he is and where he faces, without the sway of single steps.
        ground = smoothed(X * [1, 0, 1], 5); face = smoothed(np.array([flat(p.G[0] @ np.array([0, 0, -1.0]) + p.G[INDEX["chest"]] @ np.array([0, 0, -1.0])) for p in P]), 5); yaw = np.unwrap([yaw_of(f) for f in face])
        for i, p in enumerate(P):
            H = axis_angle((0, 1, 0), -np.degrees(yaw[i])); q = p.copy(); q.G = H @ q.G; L = q.local(); r = np.array([quat(L[k]) for k in range(STORE)])
            if prev is not None:
                r = np.where(((r * prev).sum(1) < 0)[:, None], -r, r)
            prev = r; at = H @ (X[i] - ground[i]); at[1] = p.root[1] - REST[0][1]
            rows.append(np.concatenate([r.ravel() * 32767, at * 8192, [down["L"][i] + 2 * down["R"][i]], [0]]))
        meta.append(dict(name=name, start=start, count=len(P), path=[[round(float(g[0]), 4), round(float(g[2]), 4), round(float(y), 4)] for g, y in zip(ground, yaw)])); start += len(P)
    a = np.clip(np.round(np.array(rows)), -32767, 32767).astype("<i2"); (OUT / "moves.bin").write_bytes(a.tobytes()); json.dump(dict(fps=FPS, width=a.shape[1], takes=meta), open(OUT / "moves.json", "w")); print(a.shape, a.nbytes // 1000, "KB")


if __name__ == "__main__":
    write(build())
