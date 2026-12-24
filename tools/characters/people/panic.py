"""Running for one's life. Called by clips.py.

Runs come from two collections, cut to one step cycle with the feet held still: Carnegie Mellon (rig.py mocap) and 100STYLE by Mason, Starke and
Komura (CC BY 4.0, STYLE_BVH), people who walk and run in a hundred manners. Nobody was recorded faster than five metres a second, so faster runs are
made as runners make them: the foot is on the ground for a shorter time and the flight between two steps is longer. Legs that only turn faster whirl.
Starting, falling and being pulled up are keyed.
"""
import os
from pathlib import Path

import motion as M
from motion import *  # noqa: F401,F403

STYLE = Path(os.environ.get("STYLE_BVH", "/tmp/people/style")); FAST = Path(os.environ.get("CMU_FAST", Path(__file__).resolve().parents[3] / "refs/motion/cmu"))
MAN = dict(pelvis="Hips", spine1="Chest", spine2="Chest2", chest="Chest4", neck="Neck", head="Head", clavL="LeftCollar", upperarmL="LeftShoulder", forearmL="LeftElbow", handL="LeftWrist", clavR="RightCollar", upperarmR="RightShoulder", forearmR="RightElbow", handR="RightWrist", thighL="LeftHip", calfL="LeftKnee", footL="LeftAnkle", toeL="LeftToe", thighR="RightHip", calfR="RightKnee", footR="RightAnkle", toeR="RightToe")
ARM = [n + S for S in "LR" for n in ("clav", "upperarm", "forearm", "hand")]


def styled(path, seconds=3.0):
    """The fastest straight stretch of a take from 100STYLE, on our skeleton, thirty poses a second. At nought this man stands with the arms out, looking at +z."""
    names, parent, offset, channels, data = read_bvh(path); data = data[::2]; at = {n: i for i, n in enumerate(names)}; r = data[:, [0, 2]]; n = int(seconds * FPS)
    far = np.array([np.linalg.norm(r[i + n] - r[i]) for i in range(len(r) - n)]); i = int(np.argmax(far)); data = data[i:i + n + 1]; X = dict(X=(1, 0, 0), Y=(0, 1, 0), Z=(0, 0, 1)); out = []
    J = lambda n: REST[INDEX[n]]; k = (np.linalg.norm(J("thighL") - J("calfL")) + np.linalg.norm(J("calfL") - J("footL"))) / (np.linalg.norm(offset[at["LeftKnee"]]) + np.linalg.norm(offset[at["LeftAnkle"]]))
    foot = between(unit((J("toeL") - J("footL")) * [0, 1, 1]), unit(offset[at["LeftToe"]] * [0, 1, -1]))
    for row in data:
        G, P, c0 = [], [], 0
        for j, ch in enumerate(channels):
            R, p = I3, offset[j].copy()
            for c in ch:
                if c.endswith("position"):
                    p["XYZ".index(c[0])] = row[c0] if j == 0 else p["XYZ".index(c[0])]
                else:
                    R = R @ axis_angle(X[c[0]], row[c0])
                c0 += 1
            q = parent[j]; G.append(R if q < 0 else G[q] @ R); P.append(p if q < 0 else P[q] + G[q] @ p)
        pose = Pose()
        for n_, c in MAN.items():
            pose.G[INDEX[n_]] = C @ G[at[c]] @ C @ (foot if n_[:4] in ("foot", "toeL", "toeR") else ALIGN[n_])
        for j, n_ in enumerate(NAMES):
            if n_ not in MAN:
                pose.G[j] = pose.G[PARENT[j]]
        pose.root = C @ ((P[at["LeftHip"]] + P[at["RightHip"]]) / 2 * k) - pose.G[0] @ ((LOCAL[INDEX["thighL"]] + LOCAL[INDEX["thighR"]]) / 2); out.append(pose)
    low = np.percentile([min(p.pos("toeL")[1], p.pos("toeR")[1]) for p in out], 4) - J("toeL")[1]
    for p in out:
        p.root[1] -= low
    return out


def cycle(name, file, **o):
    """One step cycle, left foot down first. Returns poses, metres and seconds, and leaves no clip behind."""
    read, bvh = M.mocap, M.BVH; n = len(CLIPS)
    if "_F" in file:
        M.BVH = STYLE; M.mocap = lambda path, *a: styled(path)
    else:
        M.BVH = FAST if (FAST / f"{file}.bvh").exists() else bvh
    try:
        out = M.gait(name, file, **o)
    finally:
        M.mocap, M.BVH = read, bvh
    if out is None:
        raise SystemExit(f"{name}: no clean cycle in {file}")
    c = CLIPS.pop(); del CLIPS[n:]; z = np.array([p.pos("footL")[2] - p.pos("footR")[2] for p in out]); s = int(np.argmin(z)); return out[s:] + out[:s], c["stride"], c["seconds"]


def on_ground(out, travel):
    down = np.zeros(len(out), bool)
    for S in "LR":
        toe = np.array([p.pos("toe" + S) for p in out]); v = (np.roll(toe[:, 2], -1) - np.roll(toe[:, 2], 1)) / 2; belt = travel / len(out); down |= (toe[:, 1] < np.percentile(toe[:, 1], 8) + 0.03) & (np.abs(v - belt) < belt * 0.7)
    return down


def longer(run, k, toes=0.0, quick=1.0):
    """The same steps, k times as long: a shorter time on the ground, a longer and higher flight. toes: degrees the heel stays up. quick: of the time."""
    out, travel, seconds = run; n = len(out); down = on_ground(out, travel); share = down.mean(); slow = (1 - share / k) / max(1 - share, 0.05)
    # Where each new picture lies in the old time.
    took = np.where(down, 1 / k, slow); at = np.concatenate([[0], np.cumsum(took)]) / took.sum() * n; ring = out + [out[0]]; new = M.resample(ring, np.interp(np.arange(n), at, np.arange(n + 1)))
    air = np.interp(np.arange(n), at, np.arange(n + 1)).astype(int) % n; fly = ~down[air]; i = 0; one = seconds * quick / n
    while i < n:
        j = i
        while j < n and fly[j] == fly[i]:
            j += 1
        if fly[i] and j - i > 1:
            t = (j - i) * one; more = 9.81 * t * t / 8 * (1 - 1 / k ** 2) if k > 1 else 0
            for q in range(i, j):
                new[q].root[1] += more * np.sin(np.pi * (q - i + 0.5) / (j - i))
        i = j
    if toes:
        for p in new:
            for S in "LR":
                f = INDEX["foot" + S]; t = INDEX["toe" + S]; keep = p.G[t].copy(); p.G[f] = axis_angle(p.G[f] @ np.array([1.0, 0, 0]), -toes) @ p.G[f]; p.G[t] = keep
    M.lock(new, travel * k); return new, travel * k, seconds * quick


def dressed(run, other, arms=1.0, back=0.5, wide=0.0):
    """Legs from one run, arms and part of the back from another. Both begin with the left foot. wide: degrees the arms are held out further."""
    out = []
    for p, u in zip(run[0], other[0]):
        L, U = p.local(), u.local()
        for n in ARM + ["spine2", "chest"]:
            i = INDEX[n]; L[i] = mat(slerp(quat(L[i]), quat(U[i]), arms if n in ARM else back))
        q = Pose.from_local(L, p.root)
        for S, s in (("L", -1), ("R", 1)):
            if wide:
                q.spread("upperarm" + S, axis_angle((0, 0, 1), wide * s))
        out.append(q)
    return out, run[1], run[2]


def bowed(run, want, head=0.0):
    """Brings the mean lean of the trunk, hips to neck, to `want` degrees from upright. The head keeps its eyes on the way."""
    out = [p.copy() for p in run[0]]
    for _ in range(3):
        v = np.mean([p.pos("neck") - p.pos("pelvis") for p in out], 0); more = want - np.degrees(np.arctan2(-v[2], v[1]))
        for p in out:
            keep = p.G[INDEX["head"]].copy()
            for b, k in (("spine1", 0.4), ("spine2", 0.3), ("chest", 0.3)):
                p.spread(b, axis_angle((1, 0, 0), -more * k))
            p.G[INDEX["head"]] = keep
    # Where the face points on average: a little below the horizon.
    f = np.mean([p.G[INDEX["head"]] @ np.array([0, 0, -1.0]) for p in out], 0); tilt = np.degrees(np.arctan2(f[1], -f[2]))
    for p in out:
        p.spread("head", axis_angle((1, 0, 0), -6 + head - tilt))
    return out, run[1], run[2]


def put(name, run, **o):
    add(name, run[0], True, run[1], run[2], at="move", **o); return run


def looks_back(run, turn_, side=1, wave=False):
    """Two cycles. In the middle of them the face goes round over the shoulder; with `wave` it stays there and an arm calls the others on."""
    src, travel, seconds = run; two = []; n = 2 * len(src)
    for i in range(n):
        p = src[i % len(src)].copy(); t = i / n; k = 0.85 + 0.15 * np.cos(4 * np.pi * t) if wave else float(smooth(0.10, 0.28, t) * smooth(0.72, 0.52, t))
        for b, s in (("spine2", 0.12), ("chest", 0.20), ("neck", 0.26), ("head", 0.42)):
            p.spread(b, axis_angle((0, 1, 0), -side * turn_ * k * s))
        if wave:
            # From behind the shoulder up and forwards over the head: come on.
            c = p.positions(); mid = (c[INDEX["upperarmL"]] + c[INDEX["upperarmR"]]) / 2; a = 2 * np.pi * (t * 2 % 1); go = 0.5 - 0.5 * np.cos(a)
            grab(p, "R", mid + np.array([0.33 - 0.07 * go, 0.30 + 0.16 * np.sin(a / 2) ** 2, 0.20 - 0.50 * go]), unit(np.array([-0.35, 0.85 - 0.9 * go, 0.25 - 0.9 * go])), np.array([0.9, -0.4, 0.2]), fist=0.1)
        two.append(p)
    return two, travel * 2, seconds * 2


def runs():
    fast = cycle("fast", "127_08", lean=4); sprint = put("sprint", bowed(longer(fast, 1.32), 17)); wild = cycle("wild", "WildArms_FR", lean=2); toes = cycle("toes", "OnToesBentForward_FR", lean=1)
    put("flail", bowed(dressed(longer(fast, 1.25), wild, 0.85, 0.5), 12, 4))
    # No shoes, wet concrete: short quick steps on the ball of the foot, the arms out for balance.
    put("bare", bowed(dressed(longer(cycle("short", "127_13", lean=2), 1.0, toes=13, quick=0.84), toes, 0.6, 0.3, wide=11), 14))
    put("hobble", bowed(longer(cycle("hurt", "LimpLeft_FR", lean=4), 1.7, quick=0.86), 13)); put("hurry", bowed(longer(cycle("late", "Rushed_FW", lean=3), 1.12, quick=0.88), 15))
    back = looks_back(sprint, 72); add("panic", back[0], True, back[1], back[2], at="move"); some = looks_back(cycle("slow", "35_22", lean=5), 58); add("hasten", some[0], True, some[1], some[2], at="move"); call = looks_back(bowed(longer(fast, 1.2), 12), 62, wave=True); add("urge", call[0], True, call[1], call[2], at="move")


DOWN = dict(root=(0, -0.475, 0.20), hips=(0, 74, 0), spine=(0, 8, 0), head=(0, 22, 0), lf=(-0.13, 0.62, 4, 0.05, 66), rf=(0.14, 0.60, -6, 0.05, 66), rp=(0.20, -0.50, -0.14), rd=(-0.9, 0.0, -0.4), re=(0.7, 0.2, 0.6), lp=(-0.20, -0.50, -0.10), ld=(0.9, 0.0, -0.4), le=(-0.7, 0.2, 0.6), rg=0.05, lg=0.05)
FREE = dict(rp=(0.24, -0.50, -0.06), rd=(-0.1, 0.25, -0.95), re=(0.25, -0.2, 1), lp=(-0.24, -0.50, -0.06), ld=(0.1, 0.25, -0.95), le=(-0.25, -0.2, 1), rg=0.35, lg=0.35)
AGHAST = dict(root=(0, -0.045, 0.05), hips=(0, -3, 0), spine=(0, -2, 0), head=(0, -6, 0), lf=(-0.14, -0.10, 9, 0, 0), rf=(0.14, 0.13, -14, 0, 0), rp=(0.24, -0.03, -0.30), rd=(-0.3, 0.9, -0.05), re=(0.6, -0.8, 0.1), lp=(-0.24, -0.09, -0.28), ld=(0.3, 0.9, -0.05), le=(-0.6, -0.8, 0.1), rg=0.12, lg=0.12)


def held(at, key, side):
    """A hand at a place in the world instead of one measured from the shoulders: two people hold on to each other there."""
    p = build({**M.STAND, **key}); c = p.positions(); mid = (c[INDEX["upperarmL"]] + c[INDEX["upperarmR"]]) / 2; return {**key, side + "p": tuple(np.array(at) - mid)}


def frights():
    crouch = dict(root=(0, -0.27, 0.06), hips=(0, 16, 0), spine=(0, 36, 0), head=(0, 30, 0), lf=(-0.15, -0.14, 9, 0, 0), rf=(0.15, 0.20, -14, 0.03, 26), rp=(0.10, 0.24, -0.11), rd=(-0.8, 0.45, 0.3), re=(0.85, -0.2, -0.5), lp=(-0.09, 0.22, -0.12), ld=(0.8, 0.45, 0.3), le=(-0.85, -0.2, -0.5), rg=0.15, lg=0.15)
    keyed("duck", 1.1, [(0, {**FREE, **dict(root=(0, 0, 0), hips=(0, 2, 0), spine=(0, 4, 0), head=(0, 4, 0), lf=(-0.10, 0.01, 9, 0, 0), rf=(0.10, 0.0, -11, 0, 0))}), (0.15, crouch, "out"), (0.42, {**crouch, "root": (0.01, -0.29, 0.06), "head": (8, 32, 0)}), (0.62, {**crouch, "root": (0, -0.24, 0.05), "spine": (0, 28, 0), "head": (0, 2, 0)}), (1, AGHAST, "s")], at="once")
    M.keyed("frozen", 3.0, [(0, AGHAST), (0.3, dict(head=(3, -8, 1))), (0.6, dict(root=(0, -0.05, 0.06), head=(-2, -5, 0))), (1, AGHAST)], loop=True, breathe=2.2, at="stand")
    # The toe catches. Two steps that no longer come under the body, the hands, the knees, and half a metre on them.
    keyed("trip", 1.5, [(0, {**FREE, "root": (0, -0.05, 0), "hips": (0, 12, 0), "spine": (0, 12, 0), "head": (0, -4, 0), "lf": (-0.10, -0.35, 4, 0, 0), "rf": (0.10, 0.45, -4, 0.16, 50)}),
                        (0.14, dict(root=(0, -0.15, -0.02), hips=(0, 34, 0), spine=(0, 20, 0), head=(0, -10, 0), lf=(-0.11, 0.40, 4, 0.10, 45), rf=(0.12, -0.12, -4, 0.02, 0), rp=(0.24, -0.10, -0.42), rd=(-0.6, 0.7, -0.3), re=(0.8, -0.5, 0.2), lp=(-0.26, -0.02, -0.44), ld=(0.6, 0.7, -0.3), le=(-0.8, -0.5, 0.2), rg=0.05, lg=0.05), "lin"),
                        (0.33, dict(root=(0, -0.36, 0.12), hips=(0, 62, 0), spine=(0, 6, 0), head=(0, -4, 0), lf=(-0.13, 0.60, 4, 0.12, 60), rf=(0.13, 0.40, -4, 0.06, 55), rp=(0.21, -0.42, -0.34), lp=(-0.21, -0.40, -0.36)), "in"),
                        (0.47, {**DOWN, "root": (0, -0.50, 0.17), "spine": (0, 12, 0), "rp": (0.21, -0.44, -0.22), "lp": (-0.21, -0.43, -0.24)}, "out"), (0.72, DOWN), (1, {**DOWN, "head": (-74, 4, 0), "hips": (-10, 70, 0)}, "s")], at="once")
    M.keyed("fallen", 3.4, [(0, {**DOWN, "head": (-74, 4, 0), "hips": (-10, 70, 0)}), (0.35, dict(head=(-86, -4, 0))), (0.6, dict(head=(-60, 10, 0), root=(0, -0.485, 0.20))), (1, {**DOWN, "head": (-74, 4, 0), "hips": (-10, 70, 0)})], loop=True, breathe=2.8, at="low")
    # The helper looks at the one on the ground, who is 1 m in front and looks back. Their right and left hands meet at `grip`, for both the same places.
    A = dict(low=(0.05, 0.62, -0.50), mid=(0.05, 0.82, -0.48), up=(0.04, 1.02, -0.48)); B = {k: (-v[0], v[1], -1.0 - v[2]) for k, v in A.items()}
    bend = dict(root=(0, -0.20, 0.14), hips=(0, 34, 0), spine=(0, 26, 0), head=(0, 10, 0), lf=(-0.14, -0.20, 8, 0, 0), rf=(0.15, 0.26, -14, 0.02, 16), lp=(-0.12, -0.44, -0.34), ld=(0.7, 0.2, -0.6), le=(-0.8, -0.3, 0.3), lg=0.6, rd=(-0.7, -0.2, -0.6), re=(0.8, -0.3, 0.4), rg=0.8)
    pull_ = {**bend, "root": (0, -0.14, 0.27), "hips": (0, 12, 0), "spine": (0, 14, 0), "head": (0, 6, 0), "lp": (-0.16, -0.36, -0.36)}; done = {**EVEN_, "root": (0, -0.03, 0.18), "rp": (0.10, -0.38, -0.30), "rg": 0.6}
    keyed("haul", 1.6, [(0, {**bend, **FREE, "root": (0, -0.08, 0.03), "hips": (0, 14, 0), "spine": (0, 14, 0)}), (0.20, held(A["low"], bend, "r"), "out"), (0.52, held(A["mid"], pull_, "r")), (0.78, held(A["up"], {**pull_, "root": (0, -0.08, 0.26), "hips": (0, 2, 0), "spine": (0, 6, 0)}, "r")), (1, done)], at="once")
    half = dict(root=(0, -0.42, 0.10), hips=(0, 40, 0), spine=(0, 18, 0), head=(0, -14, 0), lf=(-0.14, -0.12, 6, 0, 0), rf=(0.14, 0.44, -6, 0.05, 60), lp=(-0.20, -0.40, -0.20), ld=(0.8, 0.0, -0.5), le=(-0.8, 0, 0.5), lg=0.3, rd=(-0.7, 0.4, -0.5), re=(0.8, -0.4, 0.3), rg=0.8)
    rise = {**half, "root": (0, -0.17, 0.02), "hips": (0, 24, 0), "spine": (0, 18, 0), "head": (0, -4, 0), "rf": (0.14, 0.16, -8, 0.02, 14)}; up = {**EVEN_, "root": (0, -0.05, 0.02), "spine": (0, 12, 0), "rp": (0.10, -0.38, -0.30), "rg": 0.6}
    keyed("hauled", 1.6, [(0, {**DOWN, "head": (0, -20, 0)}), (0.20, held(B["low"], {**DOWN, "head": (0, -30, 0), "rd": (-0.7, 0.4, -0.5), "rg": 0.8}, "r"), "out"), (0.52, held(B["mid"], half, "r")), (0.78, held(B["up"], rise, "r")), (1, up)], at="once")
    # Back to something that will not open: the heels out in front, both palms flat on it beside the hips, and the breath.
    w = dict(root=(0, -0.055, 0.04), hips=(0, -6, 0), spine=(0, -4, 0), head=(0, -4, 0), lf=(-0.14, -0.17, 9, 0, 0), rf=(0.14, -0.12, -12, 0, 0), rp=(0.30, -0.49, 0.10), rd=(-0.2, 0.95, 0.1), re=(0.9, -0.1, 0.3), lp=(-0.30, -0.49, 0.10), ld=(0.2, 0.95, 0.1), le=(-0.9, -0.1, 0.3), rg=0.05, lg=0.05)
    M.keyed("against", 4.0, [(0, {**w, "head": (-24, -3, 0)}), (0.3, dict(head=(26, -5, 0))), (0.55, dict(head=(30, -2, 0), root=(0, -0.065, 0.04))), (0.8, dict(head=(-18, -8, 0))), (1, {**w, "head": (-24, -3, 0)})], loop=True, breathe=3.0, at="stand")


EVEN_ = {**FREE, **dict(root=(0, -0.008, 0), hips=(0, 1, 0), spine=(0, 4, 0), head=(0, 0, 0), lf=(-0.10, 0.01, 9, 0, 0), rf=(0.10, -0.02, -11, 0, 0))}
