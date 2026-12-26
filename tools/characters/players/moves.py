"""Recorded walking and running for the players: whole takes with their travel, for src/client/characters/motion/moves.ts to choose from.

ARMY_CACHE=... python moves.py <folder with the ACCAD takes> <output folder> [folder with the CMU takes]

Takes come from the Open Motion Project (ACCAD, The Ohio State University, CC BY 3.0). One man walks, runs, starts, stops and turns there.
The fast ones come from subject 127 of the Carnegie Mellon University motion capture database (free to use, mocap.cs.cmu.edu).
Every take is put on the players' bones at 30 pictures a second, its feet are held still while they carry, and it is written with what the
search in the game needs: where the body goes, where the feet are and how fast both move.

ARMY_CACHE=... python -I moves.py --more <ACCAD takes> <100STYLE takes> <CMU takes> <recorded.ts>
Second set, for src/client/characters/motion/recorded.ts: steps to the side and backwards for somebody who aims (100STYLE, Ian Mason and others, CC BY 4.0;
ACCAD, CC BY 3.0), and single strides whose trunk and arms are laid over the legs on stairs and in bends (CMU 143_17, 113_20, 16_54, 127_16).

ARMY_CACHE=... python -I moves.py --struck <ACCAD takes> <struck.ts>
Third set, for src/client/characters/motion/gives.ts: how the same man ducks, slips aside, covers his head and turns a shoulder to a blow (ACCAD, CC BY 3.0).
"""
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("ARMY_CACHE", "/tmp/army/cache")
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "army"))
from rig import *  # noqa: E402,F401,F403
from rig import C, read_bvh  # noqa: E402

MORE = sys.argv[1] == "--more"; STRUCK = sys.argv[1] == "--struck"; sys.argv = sys.argv[1:] if MORE or STRUCK else sys.argv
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


# ---------------------------------------------------------------- the second set
STYLE = dict(pelvis="Hips", spine1="Chest", spine2="Chest2", chest="Chest4", neck="Neck", head="Head", clavL="LeftCollar", upperarmL="LeftShoulder", forearmL="LeftElbow", handL="LeftWrist", clavR="RightCollar", upperarmR="RightShoulder", forearmR="RightElbow", handR="RightWrist", thighL="LeftHip", calfL="LeftKnee", footL="LeftAnkle", toeL="LeftToe", thighR="RightHip", calfR="RightKnee", footR="RightAnkle", toeR="RightToe")
# Seconds of each that are kept. 100STYLE: SR and SW go sideways, BR and BW backwards; the hurried man (Rushed) goes at the pace of somebody who aims, 1.1 to 1.7 metres a second.
SIDES = [("Neutral_SW", 33, 39), ("Rushed_SW", 6, 41), ("Rushed_BW", 6.5, 20), ("Rushed_BR", 7.5, 14)]
BACKS = ["Male2_B4_StandToWalkBackwards", "Male2_C6_StandToRunBackwards", "Male2_C7_RunBackwards", "Male2_C24_QuickSidestepLeft", "Male2_C25_QuickSidestepRight"]
# Name, CMU take, second at which a foot lands, second at which the same foot lands again, is it the left one; made even: the stride and its mirror image, half a stride later, are one.
STRIDES = [("climb", "143_17", 0.3, 1.12, True, True), ("descend", "113_20", 3.55, 4.72, False, True), ("bend", "16_54", 0.3, 0.87, True, False), ("run", "127_16", 0.45, 1.05, True, True)]
KEEP = ["pelvis", "spine1", "spine2", "chest", "clavL", "upperarmL", "forearmL", "clavR", "upperarmR", "forearmR", "thighL", "calfL", "footL", "toeL", "thighR", "calfR", "footR", "toeR"]; PHASES = 24


def spun(axis, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a); R = np.tile(I3, (len(a), 1, 1)); x, y = [(1, 2), (2, 0), (0, 1)][axis]; R[:, x, x] = c; R[:, y, y] = c; R[:, x, y] = -s; R[:, y, x] = s; return R


def forward(parent, offset, channels, data):
    G, P, k = [], [], 0
    for i, ch in enumerate(channels):
        R = np.tile(I3, (len(data), 1, 1)); p = np.tile(offset[i], (len(data), 1))
        for c in ch:
            if c.endswith("position"):
                p = p.copy(); p[:, "XYZ".index(c[0])] = data[:, k] if i == 0 else p[:, "XYZ".index(c[0])]
            else:
                R = R @ spun("XYZ".index(c[0]), data[:, k])
            k += 1
        q = parent[i]; G.append(R if q < 0 else G[q] @ R); P.append(p if q < 0 else P[q] + np.einsum("nij,nj->ni", G[q], p))
    return np.array(G), np.array(P)


def style(path, a, b):
    """100STYLE stands with its arms out when every joint is at zero, so it goes the same way as the CMU takes. 60 pictures a second."""
    names, parent, offset, channels, data = read_bvh(path); at = {n: i for i, n in enumerate(names)}; data = data[int(a * 60):int(b * 60):2]
    P0 = forward(parent, offset, channels, np.zeros((1, data.shape[1])))[1][:, 0]; G, P = forward(parent, offset, channels, data); far = lambda m, n: np.linalg.norm(P0[at[STYLE[m]]] - P0[at[STYLE[n]]])
    k = (np.linalg.norm(LOCAL[INDEX["calfL"]]) + np.linalg.norm(LOCAL[INDEX["footL"]])) / (far("thighL", "calfL") + far("calfL", "footL")); out = []
    for f in range(len(data)):
        p = Pose()
        for n, c in STYLE.items():
            p.G[INDEX[n]] = C @ G[at[c], f] @ C @ ALIGN[n]
        for i, n in enumerate(NAMES):
            if n not in STYLE:
                p.G[i] = p.G[PARENT[i]]
        hips = C @ ((P[at["LeftHip"], f] + P[at["RightHip"], f]) / 2 * k); p.root = hips - p.G[0] @ ((LOCAL[INDEX["thighL"]] + LOCAL[INDEX["thighR"]]) / 2); out.append(p)
    return out


def rows_of(P, down):
    """The same as in write(), but only the joints that are used, and the way as whole numbers."""
    X = np.array([p.root for p in P]) - REST[0] * [1, 0, 1]; ground = smoothed(X * [1, 0, 1], 5); face = smoothed(np.array([flat(p.G[0] @ np.array([0, 0, -1.0]) + p.G[INDEX["chest"]] @ np.array([0, 0, -1.0])) for p in P]), 5); yaw = np.unwrap([yaw_of(f) for f in face]); out, prev = [], None; first = ground[0].copy(); turned = np.round(yaw[0] / (2 * np.pi)) * 2 * np.pi
    for i, p in enumerate(P):
        H = axis_angle((0, 1, 0), -np.degrees(yaw[i])); q = p.copy(); q.G = H @ q.G; L = q.local(); r = np.array([quat(L[INDEX[k]]) for k in KEEP])
        if prev is not None:
            r = np.where(((r * prev).sum(1) < 0)[:, None], -r, r)
        prev = r; at = H @ (X[i] - ground[i]); at[1] = p.root[1] - REST[0][1]; g = ground[i] - first
        out.append(np.concatenate([r.ravel() * 32767, at * 8192, [down["L"][i] + 2 * down["R"][i]], [g[0] * 2048, g[2] * 2048, (yaw[i] - turned) * 4096]]))
    return np.array(out)


def stride(name, take, a, b, left, even):
    """One stride as PHASES pictures, 0 where the left foot lands, seen along the way he goes. The seam is closed over the whole of it."""
    P = mocap(CMU_SRC / f"{take}.bvh"); X = np.array([p.root for p in P]); g = smoothed(X * [1, 0, 1], 8); v = np.gradient(g, axis=0); i0, n = a * FPS, (b - a) * FPS; w = smoothed(v, 6); out = []
    def at(t):
        t = np.clip(t, 0, len(P) - 1.001); i = int(t); f = t - i; H = [axis_angle((0, 1, 0), -np.degrees(yaw_of(flat(w[j])))) for j in (i, i + 1)]; L = [(lambda q: (setattr(q, "G", H[k] @ q.G), q.local())[1])(P[i + k].copy()) for k in (0, 1)]
        return np.array([slerp(quat(L[0][INDEX[k]]), quat(L[1][INDEX[k]]), f) for k in KEEP])
    raw = [at(i0 + n * j / PHASES) for j in range(PHASES + 1)]; mul = lambda p, q: quat(mat(p) @ mat(q)); inv = lambda q: q * [-1, -1, -1, 1]
    def closed(q, first, last, t):
        """Half of what the ends differ by is given to each of them, less and less towards the middle."""
        d = slerp(np.array([0, 0, 0, 1.0]), mul(first, inv(last)), abs(0.5 - t)); return mul(inv(d) if t < 0.5 else d, q)
    out = [np.array([closed(q, first, last, j / PHASES) for q, first, last in zip(raw[j], raw[0], raw[-1])]) for j in range(PHASES)]
    if not left:
        out = out[PHASES // 2:] + out[:PHASES // 2]
    if even:
        other = {k: k[:-1] + ("R" if k[-1] == "L" else "L") if k[-1] in "LR" else k for k in KEEP}; turned = [np.array([o[KEEP.index(other[k])] * [1, -1, -1, 1] for k in KEEP]) for o in out]; out = [np.array([slerp(p, q, 0.5) for p, q in zip(out[j], turned[(j + PHASES // 2) % PHASES])]) for j in range(PHASES)]
    r = np.array(out)
    for j in range(1, PHASES):
        r[j] = np.where(((r[j] * r[j - 1]).sum(1) < 0)[:, None], -r[j], r[j])
    return r


def more(styles, cmu, out):
    import base64
    global CMU_SRC
    CMU_SRC = cmu; cal = calibrate(); takes, rows = [], []
    for name, P in [(f"{n} {a}", style(styles / f"{n}.bvh", a, b)) for n, a, b in SIDES] + [(n[6:], poses(Take(n), cal)[2:]) for n in BACKS]:
        S = soles(P); low = np.percentile([min(s[1] for s in x) for x in np.concatenate([S["L"], S["R"]], 1)], 3)
        for p in P:
            p.root[1] -= low
        down = contacts(soles(P)); hold(P, down); r = rows_of(P, down); rows.append(r); takes.append([name, len(P)]); v = np.linalg.norm(np.diff(r[:, -3:-1] / 2048, axis=0), axis=1) * FPS
        print(f"{name:32s} {len(P) / FPS:5.1f} s  speed median {np.median(v):.2f} most {v.max():.2f}  hips {r[:, -6].min() / 8192:.2f} to {r[:, -6].max() / 8192:.2f}  down {np.mean(down['L']):.2f} {np.mean(down['R']):.2f}")
    a = np.clip(np.round(np.concatenate(rows)), -32767, 32767).astype("<i2"); b = np.clip(np.round(np.concatenate([stride(*s).reshape(PHASES, -1) for s in STRIDES]) * 32767), -32767, 32767).astype("<i2"); text = lambda x: base64.b64encode(x.tobytes()).decode()
    out.write_text("// Made by tools/characters/players/moves.py --more, not by hand. What it is and whose: motion/README.md and SOURCES.md.\n// Steps to the side and backwards: 100STYLE (Ian Mason and others, CC BY 4.0) and the Open Motion Project (ACCAD, The Ohio State University, CC BY 3.0). Strides: CMU motion capture database.\n"
        + f"export const RECORDED = {{ fps: {FPS}, joints: {json.dumps(KEEP)}, takes: {json.dumps(takes)} as [string, number][], phases: {PHASES}, strides: {json.dumps([s[0] for s in STRIDES])},\n  bin: '{text(a)}',\n  laid: '{text(b)}' }};\n"); print(a.shape, a.nbytes // 1000, "KB,", b.nbytes // 1000, "KB")


# Name, take, first and last second. What each picture says is seen from how he stood in the first one.
BLOWS = [("duck", "E22_DuckRight", 0.3, 1.45), ("slip", "E19_DodgeLeft", 0.43, 1.87), ("cover", "E17_BlockMiddleHigh", 0.23, 1.9), ("fend", "E11_BlockLeftHigh", 0.47, 1.6)]


def struck(out):
    """Per picture: metres his hips went across (right), up and ahead; turns of pelvis, chest and head as axis times angle; each hand against its shoulder and the turn of the hand, both in the frame of the chest."""
    import base64
    cal = calibrate(); rows, takes = [], []
    def turn(M):
        q = quat(M); q = -q if q[3] < 0 else q; l = np.linalg.norm(q[:3]); return q[:3] * (2 * np.arctan2(l, q[3]) / l if l > 1e-6 else 2.0)
    for name, take, a, b in BLOWS:
        P = poses(Take(f"Male2_{take}"), cal)[2:][int(a * FPS):int(b * FPS) + 1]; H = axis_angle((0, 1, 0), -np.degrees(yaw_of(flat(P[0].G[0] @ np.array([0, 0, -1.0]))))); X = [p.positions() for p in P]; hips = lambda x: (x[INDEX["thighL"]] + x[INDEX["thighR"]]) / 2; first = [H @ P[0].G[INDEX[k]] for k in ("pelvis", "chest", "head")]
        for p, x in zip(P, X):
            r = list(H @ (hips(x) - hips(X[0]))); G = [H @ p.G[INDEX[k]] for k in ("pelvis", "chest", "head")]
            for g, f in zip(G, first):
                r += list(turn(g @ f.T))
            chest = p.G[INDEX["chest"]]
            for s in "LR":
                r += list(chest.T @ (x[INDEX["hand" + s]] - x[INDEX["upperarm" + s]])) + list(quat(chest.T @ p.G[INDEX["hand" + s]]))
            rows.append(r)
        takes.append([name, len(P)])
    a = np.clip(np.round(np.array(rows) * 8192), -32767, 32767).astype("<i2"); print(a.shape, a.nbytes, "bytes")
    out.write_text("// Made by tools/characters/players/moves.py --struck, not by hand. A man who ducks, slips aside, covers his head and turns a shoulder to a blow: Open Motion Project\n// (ACCAD, The Ohio State University, CC BY 3.0), Male 2, E22, E19, E17, E11. What the columns are: gives.ts.\n"
        + f"export const STRUCK = {{ fps: {FPS}, wide: {a.shape[1]}, takes: {json.dumps(takes)} as [string, number][],\n  bin: '{base64.b64encode(a.tobytes()).decode()}' }};\n")


if __name__ == "__main__":
    if STRUCK:
        struck(OUT)
    elif MORE:
        more(OUT, CMU_SRC, Path(sys.argv[4]))
    else:
        write(build())
