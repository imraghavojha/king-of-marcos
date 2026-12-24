"""Builds every animation clip. ARMY_CACHE=... python motion.py <folder of CMU .bvh files> <output folder>

Gaits come from CMU motion capture, cut to one clean cycle with the feet locked to the ground. Combat is keyed by hand as
targets for hips, spine, feet, weapon and shield, and solved with inverse kinematics so hands never leave what they hold.
"""
import json
import os
import sys
from pathlib import Path

from rig import *

STORED = [i for i in range(NB) if i < 28 or NAMES[i] in ("propR", "propL")]
LOOP = 32
CLIPS = []
FL, FR = INDEX["footL"], INDEX["footR"]
ANKLE = REST[FL][1]


def add(name, poses, loop=False, stride=0.0, seconds=None, **info):
    CLIPS.append(dict(name=name, poses=poses, loop=loop, stride=round(float(stride), 3), seconds=round(seconds if seconds else len(poses) / FPS, 3), **label(info)))


def label(info):
    if "unit" in info:  # Specialists get a class of their own, so nobody else picks their moves by accident.
        info["stance"] = info.get("cls", "free")
        if info["stance"] in ("pole", "aim", "onehand", "free", "shield"):
            info["cls"] = info["unit"]
    return info


def heading(d):
    """The turn about the vertical that brings direction d round to -z."""
    a = np.arctan2(-d[0], -d[2]); return axis_angle((0, 1, 0), -np.degrees(a))


# ---------------------------------------------------------------- gaits from motion capture

def resample(poses, times):
    out = []
    for t in times:
        i = int(np.clip(np.floor(t), 0, len(poses) - 2)); f = t - i; a, b = poses[i], poses[i + 1]; p = Pose(); p.root = lerp(a.root, b.root, f)
        for k in range(NB):
            p.G[k] = mat(slerp(quat(a.G[k]), quat(b.G[k]), f))
        out.append(p)
    return out


def gait(name, file, near=None, sink=0.015, lean=2.0, arms=1.0, span=None, **info):
    P = mocap(BVH / f"{file}.bvh", *(span or (None, None))); root = np.array([p.root for p in P]); toe = {S: np.array([p.pos("toe" + S) for p in P]) for S in "LR"}
    # A step lands when the foot is furthest ahead of the hips along the direction of travel.
    def direction(a, b):
        d = (root[b] - root[a]) * [1, 0, 1]; return d / max(np.linalg.norm(d), 1e-6)
    pairs = []
    for S in "LR":
        ahead = np.array([(toe[S][i] - root[i]) @ direction(max(0, i - 8), min(len(P) - 1, i + 8)) for i in range(len(P))]); peaks = [i for i in range(1, len(P) - 1) if ahead[i] == ahead[max(0, i - 6): i + 7].max() and ahead[i] > 0.1]; pairs += list(zip(peaks, peaks[1:]))
    best = None
    for a, b in pairs:
        if not 12 <= b - a <= 60:
            continue
        d = direction(a, b); mid = direction(a, (a + b) // 2); turning = 1 - d @ mid; diff = np.mean([np.abs(P[a].local()[k] - P[b].local()[k]).mean() for k in range(28)]); travel = np.linalg.norm((root[b] - root[a]) * [1, 0, 1]); cost = diff * 4 + turning * 8 + (abs(a / len(P) - near) if near is not None else 0) + (0.5 if travel < 0.35 else 0)
        if best is None or cost < best[0]:
            best = (cost, a, b, d, travel)
    if best is None:
        print("no clean cycle in", file, name); return None
    _, a, b, d, travel = best; seconds = (b - a) / FPS; turn_ = heading(d); cyc = resample(P[a: b + 1], np.linspace(0, b - a, LOOP + 1))
    for p in cyc:
        p.G = turn_ @ p.G; p.root = turn_ @ (p.root - root[a] * [1, 0, 1])
    # Close the loop: spread the difference between the last and first frame over the whole cycle.
    end, first = cyc[LOOP].copy(), cyc[0].copy(); L0, L1 = first.local(), end.local(); fix = [quat(L0[k] @ L1[k].T) for k in range(NB)]; drift = (end.root - first.root) * [1, 1, 0]; out = []
    for i in range(LOOP):
        t = i / LOOP; L = cyc[i].local(); L = np.array([mat(slerp(np.array([0, 0, 0, 1.0]), fix[k], t)) @ L[k] for k in range(NB)]); r = cyc[i].root - drift * t; r[2] += travel * t; out.append(Pose.from_local(L, r))
    mean = np.mean([p.root for p in out], 0)
    for p in out:
        p.root -= [mean[0], sink, mean[2]]
        for b, k in (("spine1", 0.4), ("spine2", 0.3), ("chest", 0.3)):
            p.spread(b, axis_angle((1, 0, 0), -lean * k))
    lock(out, travel); add(name, out, True, travel, seconds, **info); return out


def lock(out, travel):
    """In place, a planted foot must slide back at exactly the walking speed. Fits each stance to that line and solves the leg."""
    n = len(out)
    for S in "LR":
        toe = np.array([p.pos("toe" + S) for p in out]); floor = np.percentile(toe[:, 1], 8); v = np.array([(toe[(i + 1) % n, 2] - toe[i - 1, 2] + (0 if 0 < i < n - 1 else 0)) / 2 for i in range(n)]); belt = travel / n; down = (toe[:, 1] < floor + 0.028) & (np.abs(v - belt) < belt * 0.7)
        i0 = next((i for i in range(n) if not down[i]), 0); w = np.zeros(n); goal = toe.copy(); run = []
        for k in range(n + 1):
            i = (i0 + k) % n
            if k < n and down[i]:
                run.append(i); continue
            if len(run) >= 3:
                order = np.arange(len(run)); z = toe[run, 2]; off = np.median(z - order * belt); x = np.median(toe[run, 0])
                for j, r in zip(order, run):
                    goal[r] = [x, REST[INDEX["toeL"]][1], off + j * belt]; w[r] = 1
                for e in (1, 2, 3):
                    for r, j in ((run[0] - e, -e), ((run[-1] + e) % n, len(run) - 1 + e)):
                        if w[r] < 1 - e * 0.25:
                            goal[r] = [x, max(toe[r][1] - (floor - REST[INDEX["toeL"]][1]), REST[INDEX["toeL"]][1]), off + j * belt]; w[r] = 1 - e * 0.25
            run = []
        for i, p in enumerate(out):
            f = p.G[INDEX["foot" + S]]; raised = toe[i].copy(); raised[1] = max(toe[i][1] - (floor - REST[INDEX["toeL"]][1]), REST[INDEX["toeL"]][1]); t = lerp(raised, goal[i], w[i]); ankle = t - f @ LOCAL[INDEX["toe" + S]]; ankle[1] = max(ankle[1], ANKLE * 0.93); knee = p.G[INDEX["calf" + S]] @ np.array([0, 0, -1.0]); keep = p.G[INDEX["toe" + S]].copy(); leg(p, S, ankle, f, knee); p.G[INDEX["toe" + S]] = keep


# ---------------------------------------------------------------- keyed poses

SHOULDERS = np.array([0, 1.42, -0.02])
STAND = dict(root=(0, 0, 0), hips=(0, 0, 0), spine=(0, 0, 0), head=(0, 0, 0), lf=(-0.13, 0.0, 12, 0, 0), rf=(0.13, 0.02, -14, 0, 0), rp=(0.27, -0.42, -0.14), rd=(-0.15, 0.55, -0.8), lp=(-0.27, -0.45, -0.1), ld=(0.15, 0.5, -0.8), sc=(-0.24, -0.22, -0.3), sf=(-0.5, 0, -1), su=(0, 1, 0), slide=0.45, two=0.0, rg=1.0, lg=0.6, re=(0.6, -0.75, 0.35), le=(-0.6, -0.75, 0.35))


def build(k, left="free"):
    """One pose from its targets. Hand targets are measured from the middle of the shoulders, in world axes."""
    p = Pose(); p.root = REST[0] + np.array(k["root"]); H = euler(*k["hips"]); p.spread("pelvis", H)
    y, f, r = k["spine"]
    for b, s in (("spine1", 0.3), ("spine2", 0.3), ("chest", 0.4)):
        p.spread(b, H @ euler(y * s, f * s, r * s) @ H.T)
    hy, hp, hr = k["head"]; B = p.G[INDEX["chest"]].copy(); up = euler(0, 0, 0)
    face = euler(hy, hp, hr); p.G[INDEX["head"]] = face; p.G[INDEX["neck"]] = mat(slerp(quat(B @ euler(0, 9, 0)), quat(face @ euler(0, 7, 0)), 0.5)); p.G[INDEX["eyeL"]] = p.G[INDEX["eyeR"]] = face
    for S, q in (("L", k["lf"]), ("R", k["rf"])):
        x, z, yaw, lift, pitch = q; leg(p, S, np.array([x, ANKLE + lift, z - 0.0164]), euler(yaw, pitch))
    c = p.positions(); mid = (c[INDEX["upperarmL"]] + c[INDEX["upperarmR"]]) / 2
    for S in "LR":
        reach = mid + np.array(k["rp" if S == "R" else "lp"]); s0 = c[INDEX["upperarm" + S]]; d = reach - s0; ext = smooth(0.42, 0.62, np.linalg.norm(d)); up_ = smooth(0.0, 0.5, d[1]); sh = axis_angle((0, 0, 1), (22 if S == "R" else -22) * up_) @ axis_angle((0, 1, 0), (16 if S == "R" else -16) * ext * (1 if d[2] < 0 else -1)); p.spread("clav" + S, sh)
    rp, rd = mid + np.array(k["rp"]), unit(np.array(k["rd"], float))
    if left == "gun":
        point(p, rp, rd, np.array(k["re"]))
    else:
        grab(p, "R", rp, rd, np.array(k["re"]), fist=k["rg"])
    if left in ("auto", "gun"):
        # One hand or two: `two` slides between a grip on the shaft and the free hand's own target.
        two = float(k["two"]); at = rp + rd * k["slide"] - ([0, 0.035, 0] if left == "gun" else [0, 0, 0]); free, fd = mid + np.array(k["lp"]), unit(np.array(k["ld"], float)); grab(p, "L", lerp(free, at, two), lerp(fd, rd if rd @ fd > -0.95 else rd + [0.1, 0, 0], two), np.array(k["le"]), fist=lerp(float(k["lg"]), 1.0, two)); return p
    if left == "shield":
        shield(p, mid + np.array(k["sc"]), k["sf"], k["su"], np.array(k["le"]))
    elif left == "shaft":
        grab(p, "L", rp + rd * k["slide"], rd, np.array(k["le"]), fist=1.0)
    else:
        grab(p, "L", mid + np.array(k["lp"]), k["ld"], np.array(k["le"]), fist=k["lg"])
    return p


EASE = {"s": lambda t: t * t * (3 - 2 * t), "in": lambda t: t * t, "out": lambda t: 1 - (1 - t) ** 2.4, "lin": lambda t: t, "snap": lambda t: 1 - (1 - t) ** 4}


def keyed(name, seconds, keys, left="free", loop=False, breathe=0.0, base=None, stride=0.0, frames=None, beats=1, **info):
    """keys is [(time 0..1, changes, ease)]. Each key starts from the one before, so only what moves is written down."""
    full, cur = [], {**STAND, **(base or {})}
    for t, change, *e in keys:
        if left in ("auto", "gun") and "rp" in change:  # naming a slide means both hands hold on
            change = {**change, "two": 1.0 if change.get("slide") is not None else 0.0, "slide": change.get("slide") or cur["slide"]}
        cur = {**cur, **change}; full.append((t, {a: np.array(b, float) for a, b in cur.items()}, e[0] if e else "s"))
    n = frames or (LOOP if loop else max(2, int(round(seconds * FPS)))); CLIPS.append(dict(name=name, poses=None, job=(full, n, loop, breathe, beats, left), loop=loop, stride=round(float(stride), 3), seconds=round(seconds, 3), **label(info)))


def bake(job):
    full, n, loop, breathe, beats, left = job; poses = []
    for i in range(n):
        t = i / n if loop else i / (n - 1); j = max(0, min(len(full) - 2, sum(1 for q in full if q[0] <= t) - 1)); a, b = full[j], full[min(j + 1, len(full) - 1)]; u = np.clip((t - a[0]) / max(b[0] - a[0], 1e-6), 0, 1); u = EASE[b[2]](u); k = {q: lerp(a[1][q], b[1][q], u) for q in a[1]}
        if breathe:
            s = np.sin(2 * np.pi * t * beats); c = np.sin(2 * np.pi * t * beats + 0.9); k["root"] = k["root"] + [0.004 * np.sin(2 * np.pi * t * beats + 2), 0.004 * s * breathe, 0]; k["spine"] = k["spine"] + np.array([0.6 * c, -1.1 * s, 0.4 * c]) * breathe; k["rp"] = k["rp"] + np.array([0.002, 0.007 * s, 0]) * breathe; k["lp"] = k["lp"] + np.array([-0.002, 0.007 * s, 0]) * breathe; k["sc"] = k["sc"] + np.array([0, 0.006 * s, 0]) * breathe; k["head"] = k["head"] + np.array([(1.5 if beats == 1 else 0.6) * np.sin(2 * np.pi * t * beats + 1), 0.6 * c, 0]) * breathe
        poses.append(build(k, left))
    return poses


# Stances. Left foot forward, weight low, the way a man stands who expects to be hit.
GUARD = dict(root=(0.0, -0.055, -0.01), hips=(-22, 3, 0), spine=(-6, 6, 0), head=(4, 2, 0), lf=(-0.12, -0.21, 6, 0, 0), rf=(0.16, 0.2, -48, 0, 0))
SWORD_UP = dict(rp=(0.27, -0.2, -0.2), rd=(-0.1, 0.92, 0.1)); SHIELD_ON = dict(sc=(-0.09, -0.15, -0.43), sf=(-0.12, 0, -1), le=(-0.9, -0.5, 0.0))
POLE = dict(rp=(0.29, -0.34, -0.1), rd=(-0.36, 0.42, -0.83), slide=0.5, le=(-0.8, -0.6, -0.2), re=(0.7, -0.4, 0.6)); LEVEL = dict(rp=(0.135, 0.045, -0.31), rd=(-0.04, -0.01, -1), slide=0.3, le=(-0.45, -0.95, 0.0), re=(0.85, -0.6, 0.2))
GREAT = dict(rp=(0.15, -0.3, -0.27), rd=(-0.1, 0.75, -0.62), slide=-0.13, le=(-0.6, -0.8, 0.1), re=(0.7, -0.7, 0.2))


def overlays():
    """Arms only: what each kind of kit does while the legs do something else. carry is at ease, ready expects trouble."""
    o = lambda cls, mood, left, k, body={}: keyed(f"arms_{cls}_{mood}", 2.6, [(0, {**body, **k})], left, True, 0.8, layer="arms", cls=cls, mood=mood)
    o("standard", "carry", "shaft", dict(rp=(0.12, -0.44, -0.24), rd=(0.02, 1, 0.04), slide=0.42, le=(-0.7, -0.7, 0), re=(0.8, -0.6, 0.2))); o("standard", "ready", "shaft", dict(rp=(0.12, -0.36, -0.27), rd=(-0.05, 1, -0.16), slide=0.4, le=(-0.7, -0.7, 0), re=(0.8, -0.6, 0.2)))
    o("staff", "carry", "free", dict(rp=(0.33, -0.17, -0.25), rd=(0.0, 1, 0.0), lp=(-0.12, -0.34, -0.24), ld=(0.8, 0.2, -0.3), lg=0.3, re=(0.7, -0.8, 0.1))); o("staff", "ready", "free", dict(rp=(0.3, -0.05, -0.32), rd=(-0.05, 1, -0.1), lp=(-0.33, 0.12, -0.3), ld=(0.2, 0.9, -0.1), lg=0.05))
    o("falcon", "carry", "free", dict(rp=(0.25, -0.44, -0.1), rd=(0, 0.3, -1), rg=0.3, lp=(-0.29, -0.13, -0.32), ld=(0.35, 0.95, -0.1), lg=0.9, le=(-0.5, -0.85, 0.1))); o("falcon", "ready", "free", dict(rp=(0.24, -0.3, -0.25), rd=(0, 0.6, -0.7), lp=(-0.27, -0.02, -0.38), ld=(0.3, 0.95, -0.1), lg=0.9, le=(-0.5, -0.85, 0.1)))
    for mood in ("carry", "ready"):
        n = []
        for i in range(LOOP):
            t = i / LOOP; r, l = np.abs(np.sin(np.pi * t * 4)) ** 0.7, np.abs(np.sin(np.pi * t * 4 + 0.9)) ** 0.7; n.append(build({**STAND, "rp": (0.2, -0.36 + 0.13 * r, -0.33), "rd": (-0.55, -0.35 + 0.8 * r, -0.62), "lp": (-0.22, -0.36 + 0.13 * l, -0.33), "ld": (0.4, -0.35 + 0.8 * l, -0.62), "lg": 1, "re": (0.9, -0.4, 0.3), "le": (-0.9, -0.4, 0.3)}))
        add(f"arms_drum_{mood}", n, True, 0, 1.2 if mood == "ready" else 1.9, layer="arms", cls="drum", mood=mood)
    o("lamp", "carry", "free", dict(rp=(0.24, -0.27, -0.3), rd=(-0.3, 0.2, -0.95), lp=(-0.27, -0.46, -0.06), lg=0.35)); o("lamp", "ready", "free", dict(rp=(0.18, -0.02, -0.42), rd=(-0.4, 0.2, -0.9), lp=(-0.2, -0.25, -0.28), ld=(0.4, 0.4, -0.8), lg=0.8))
    o("porter", "carry", "shield", dict(rp=(0.24, -0.27, -0.36), rd=(-0.9, 0.3, 0.1), rg=0.7, sc=(-0.02, -0.2, -0.46), sf=(0, 0, -1), le=(-0.9, -0.4, 0.1))); o("porter", "ready", "shield", dict(rp=(0.24, -0.14, -0.4), rd=(-0.9, 0.3, 0.1), rg=0.7, sc=(0.0, -0.08, -0.5), sf=(0, 0.05, -1), le=(-0.9, -0.4, 0.1)))
    o("net", "carry", "free", dict(rp=(0.2, -0.38, -0.26), rd=(-0.8, 0.1, -0.5), lp=(-0.14, -0.4, -0.28), ld=(0.8, 0.1, -0.5), lg=0.9)); o("net", "ready", "free", dict(rp=(0.34, -0.02, 0.02), rd=(-0.3, 0.8, -0.3), lp=(-0.14, -0.22, -0.34), ld=(0.8, 0.2, -0.5), lg=0.9, re=(0.9, 0.1, 0.4)))
    o("censer", "carry", "free", dict(rp=(0.22, -0.05, -0.36), rd=(-0.8, 0.4, -0.3), lp=(-0.12, -0.24, -0.22), ld=(0.6, 0.6, -0.2), lg=0.2)); o("censer", "ready", "free", dict(rp=(0.28, 0.04, -0.4), rd=(-0.8, 0.4, -0.3), lp=(-0.16, -0.16, -0.26), ld=(0.5, 0.8, -0.2), lg=0.1))


def idles():
    A = dict(anim="idle", layer="body")
    keyed("idle_a", 4.2, [(0, dict(root=(0.02, -0.012, 0), hips=(-5, 1, 2), spine=(3, 2, -2), head=(3, 3, 0), lf=(-0.15, -0.05, 20, 0, 0), rf=(0.12, 0.05, -16, 0, 0)))], loop=True, breathe=1.0, **A)
    keyed("idle_b", 4.8, [(0, dict(root=(-0.035, -0.02, 0.01), hips=(8, 2, -4), spine=(-4, 5, 4), head=(-6, 6, 2), lf=(-0.12, 0.04, 14, 0, 0), rf=(0.2, -0.07, -28, 0, 0))), (0.45, dict(root=(-0.02, -0.018, 0), head=(12, 2, 0))), (0.75, dict(head=(14, 3, 0))), (1, dict(root=(-0.035, -0.02, 0.01), head=(-6, 6, 2)))], loop=True, breathe=1.0, **A)
    keyed("idle_tired", 3.6, [(0, dict(root=(0, -0.045, 0.02), hips=(3, 9, 0), spine=(2, 17, 3), head=(2, 12, 2), lf=(-0.17, -0.04, 16, 0, 0), rf=(0.18, 0.06, -20, 0, 0)))], loop=True, breathe=2.6, **A)
    keyed("idle_watch", 5.2, [(0, dict(root=(0.015, -0.015, 0), hips=(-8, 0, 2), spine=(-6, 1, -1), head=(-24, 0, 0), lf=(-0.14, -0.1, 14, 0, 0), rf=(0.14, 0.08, -30, 0, 0))), (0.4, dict(spine=(-4, 1, -1), head=(-20, -3, 0))), (0.55, dict(spine=(8, 0, 0), head=(30, -2, 0))), (0.88, dict(spine=(7, 1, 0), head=(26, 2, 0))), (1, dict(spine=(-6, 1, -1), head=(-24, 0, 0)))], loop=True, breathe=1.0, **A)
    keyed("guard_a", 2.4, [(0, GUARD)], loop=True, breathe=1.5, anim="brace", layer="body")
    keyed("guard_b", 2.8, [(0, {**GUARD, "root": (0.02, -0.07, -0.03), "hips": (-28, 5, 0), "spine": (-2, 10, 0)}), (0.5, dict(root=(-0.02, -0.055, 0.02))), (1, dict(root=(0.02, -0.07, -0.03)))], loop=True, breathe=1.5, anim="brace", layer="body")
    keyed("afraid", 1.3, [(0, dict(root=(0, -0.075, 0.05), hips=(-14, 10, 0), spine=(-3, 18, 0), head=(6, -4, 0), lf=(-0.14, -0.12, 8, 0, 0), rf=(0.17, 0.16, -34, 0, 0))), (0.3, dict(root=(0.012, -0.08, 0.055), head=(-12, -4, 0))), (0.6, dict(root=(-0.01, -0.072, 0.05), head=(16, -2, 0))), (1, dict(root=(0, -0.075, 0.05), head=(6, -4, 0)))], loop=True, breathe=2.4, anim="idle", mood="afraid", layer="body")
    # Overlapping shields at one height: the wall locks because everyone uses the same numbers.
    W = {**GUARD, "root": (0.0, -0.11, -0.06), "hips": (-30, 6, 0), "spine": (6, 14, 0), "head": (6, -2, 0), "lf": (-0.13, -0.29, 4, 0, 0), "rf": (0.17, 0.26, -55, 0, 0)}
    for i, (s, r) in enumerate((((-0.02, -0.18, -0.45), dict(rp=(0.27, 0.0, -0.08), rd=(-0.05, 0.35, -0.9), re=(0.9, -0.1, 0.4))), ((-0.02, -0.16, -0.45), dict(rp=(0.3, -0.3, -0.05), rd=(-0.1, 0.2, -1))))):
        keyed(f"wall_{'ab'[i]}", 2.2, [(0, {**W, **r, "sc": s, "sf": (0.03, 0.06, -1), "le": (-0.9, -0.5, 0)}), (0.5, dict(root=(0.0, -0.118, -0.075))), (1, dict(root=(0.0, -0.11, -0.06)))], "shield", True, 1.3, anim="shieldWall", cls="shield", layer="full")
    keyed("wall_spear", 2.4, [(0, {**W, "rp": (0.23, 0.02, 0.06), "rd": (-0.04, -0.03, -1), "re": (0.9, -0.1, 0.4), "sc": (-0.02, -0.18, -0.45), "sf": (0.03, 0.06, -1), "le": (-0.9, -0.5, 0)})], "shield", True, 1.3, anim="shieldWall", cls="spear", layer="full")
    # A spear with its butt under the back foot, for stopping horses and cars.
    keyed("brace_pole", 2.4, [(0, {**W, "root": (0.0, -0.22, -0.02), "spine": (4, 20, 0), "head": (4, -6, 0), "rp": (0.3, -0.46, 0.14), "rd": (-0.16, 0.5, -0.85), "slide": 0.52, "lf": (-0.13, -0.36, 4, 0, 0), "rf": (0.18, 0.34, -60, 0, 0)})], "shaft", True, 1.3, anim="brace", cls="pole", layer="full")


def attacks():
    g = GUARD; sh = {**g, **SWORD_UP, **SHIELD_ON}
    hi = [(0, sh), (0.32, dict(root=(0.03, -0.03, 0.05), hips=(-44, -4, 0), spine=(-22, -8, 3), rp=(0.36, 0.2, 0.08), rd=(0.25, 0.6, 0.75), re=(1, 0.1, 0.3), sc=(-0.16, -0.14, -0.4)), "s"), (0.5, dict(root=(-0.02, -0.11, -0.2), hips=(8, 10, 0), spine=(22, 20, 0), rp=(0.02, -0.1, -0.56), rd=(-0.25, 0.1, -1), re=(0.8, -0.4, 0.2), lf=(-0.12, -0.46, 4, 0, 0), sc=(-0.24, -0.2, -0.3)), "in"), (0.62, dict(rp=(-0.14, -0.42, -0.42), rd=(-0.6, -0.7, -0.5), spine=(30, 24, 0)), "out"), (1, sh, "s")]
    keyed("cut_high", 0.95, hi, "shield", anim="attackHigh", cls="shield", hit=0.48, layer="full"); keyed("cut_high_free", 0.95, [(t, {**k, **({"lp": (-0.26, -0.2, -0.22), "ld": (0.5, 0.6, -0.4)} if t in (0, 1) else {"lp": (-0.32, -0.05, -0.15)} if t < 0.4 else {"lp": (-0.36, -0.3, 0.1)})}, *e) for t, k, *e in hi], "free", anim="attackHigh", cls="onehand", hit=0.48, layer="full")
    lo = [(0, sh), (0.34, dict(root=(0.03, -0.08, 0.05), hips=(-46, 4, 0), spine=(-26, 6, -4), rp=(0.42, -0.16, 0.14), rd=(0.75, 0.25, 0.6), re=(1, -0.2, 0.3)), "s"), (0.52, dict(root=(-0.02, -0.15, -0.17), hips=(6, 10, 0), spine=(18, 16, 0), rp=(0.12, -0.28, -0.54), rd=(-0.15, -0.1, -1), lf=(-0.12, -0.42, 4, 0, 0)), "in"), (0.64, dict(rp=(-0.26, -0.24, -0.36), rd=(-1, 0.0, -0.3), spine=(34, 14, 0)), "out"), (1, sh, "s")]
    keyed("cut_low", 0.95, lo, "shield", anim="attackLow", cls="shield", hit=0.5, layer="full"); keyed("cut_low_free", 0.95, [(t, {**k, **({"lp": (-0.26, -0.2, -0.22)} if t in (0, 1) else {"lp": (-0.36, -0.2, 0.0)})}, *e) for t, k, *e in lo], "free", anim="attackLow", cls="onehand", hit=0.5, layer="full")
    keyed("stab", 0.85, [(0, sh), (0.35, dict(root=(0.02, -0.06, 0.06), hips=(-42, 4, 0), spine=(-18, 6, 0), rp=(0.32, -0.2, 0.12), rd=(-0.1, 0.05, -1), re=(0.8, -0.2, 0.7)), "s"), (0.52, dict(root=(0, -0.13, -0.2), hips=(2, 10, 0), spine=(20, 14, 0), rp=(0.1, -0.06, -0.62), rd=(-0.06, 0.05, -1), lf=(-0.12, -0.46, 4, 0, 0)), "snap"), (0.66, {}, "lin"), (1, sh, "s")], "shield", anim="thrust", cls="shield", hit=0.5, layer="full")
    sp = {**g, "rp": (0.24, -0.02, 0.0), "rd": (-0.06, -0.04, -1), "re": (0.9, -0.1, 0.3), **SHIELD_ON}
    keyed("spear_stab", 0.9, [(0, sp), (0.36, dict(root=(0.02, -0.05, 0.07), hips=(-44, 2, 0), spine=(-20, 0, 0), rp=(0.33, 0.08, 0.18), rd=(-0.1, -0.08, -1)), "s"), (0.52, dict(root=(0, -0.13, -0.2), hips=(0, 12, 0), spine=(20, 16, 0), rp=(0.12, 0.0, -0.5), rd=(-0.04, -0.12, -1), lf=(-0.12, -0.46, 4, 0, 0)), "snap"), (0.66, {}, "lin"), (1, sp, "s")], "shield", anim="thrust", cls="spear", hit=0.5, layer="full")
    pl = {**g, **POLE}
    keyed("pole_chop", 1.15, [(0, pl), (0.36, dict(root=(0.02, 0.0, 0.05), hips=(-40, -6, 0), spine=(-16, -10, 0), rp=(0.3, 0.02, 0.16), rd=(-0.1, 0.9, 0.35), slide=0.42, re=(1, -0.1, 0.3), le=(-0.6, 0.2, -0.5)), "s"), (0.54, dict(root=(0, -0.16, -0.2), hips=(4, 16, 0), spine=(14, 26, 0), rp=(0.33, -0.38, -0.26), rd=(-0.12, 0.0, -1), slide=0.44, lf=(-0.12, -0.46, 4, 0, 0), le=(-0.8, -0.5, 0)), "in"), (0.66, dict(rd=(-0.14, -0.22, -1)), "out"), (1, pl, "s")], "shaft", anim="attackHigh", cls="pole", hit=0.52, layer="full")
    keyed("pole_sweep", 1.15, [(0, pl), (0.36, dict(root=(0.04, -0.08, 0.05), hips=(-54, 6, 0), spine=(-34, 8, 0), rp=(0.3, -0.36, 0.22), rd=(0.72, 0.1, -0.5), slide=0.5), "s"), (0.56, dict(root=(-0.02, -0.15, -0.14), hips=(14, 12, 0), spine=(26, 16, 0), rp=(0.32, -0.34, -0.24), rd=(-0.55, -0.1, -0.85), lf=(-0.14, -0.42, 4, 0, 0)), "in"), (0.68, dict(rd=(-0.95, 0.0, -0.4), spine=(36, 14, 0)), "out"), (1, pl, "s")], "shaft", anim="attackLow", cls="pole", hit=0.52, layer="full")
    keyed("pole_thrust", 0.95, [(0, pl), (0.35, dict(root=(0.02, -0.07, 0.08), hips=(-42, 4, 0), spine=(-16, 4, 0), rp=(0.33, -0.28, 0.24), rd=(-0.2, 0.08, -1), slide=0.5), "s"), (0.52, dict(root=(0, -0.14, -0.2), hips=(-2, 14, 0), spine=(16, 18, 0), rp=(0.27, -0.24, -0.22), rd=(-0.1, 0.06, -1), slide=0.36, lf=(-0.12, -0.46, 4, 0, 0)), "snap"), (0.66, {}, "lin"), (1, pl, "s")], "shaft", anim="thrust", cls="pole", hit=0.5, layer="full")
    gr = {**g, **GREAT}
    keyed("great_high", 1.1, [(0, gr), (0.36, dict(root=(0.02, 0.0, 0.05), hips=(-38, -6, 0), spine=(-12, -12, 0), rp=(0.19, 0.33, 0.0), rd=(0.22, 0.5, 0.84), re=(0.9, 0.2, 0.2), le=(-0.9, 0.2, 0)), "s"), (0.54, dict(root=(0, -0.13, -0.2), hips=(4, 12, 0), spine=(12, 24, 0), rp=(0.03, -0.12, -0.5), rd=(-0.08, 0.1, -1), lf=(-0.12, -0.46, 4, 0, 0), re=(0.8, -0.6, 0.1), le=(-0.8, -0.6, 0.1)), "in"), (0.66, dict(rp=(-0.08, -0.46, -0.36), rd=(-0.35, -0.6, -0.75)), "out"), (1, gr, "s")], "shaft", anim="attackHigh", cls="great", hit=0.52, layer="full")
    keyed("great_low", 1.1, [(0, gr), (0.36, dict(root=(0.03, -0.06, 0.05), hips=(-50, 2, 0), spine=(-30, 2, 0), rp=(0.32, -0.02, 0.1), rd=(0.7, 0.5, 0.55), re=(1, 0, 0.3), le=(-0.4, -0.3, -0.8)), "s"), (0.55, dict(root=(-0.02, -0.14, -0.17), hips=(10, 12, 0), spine=(22, 16, 0), rp=(0.05, -0.26, -0.5), rd=(-0.35, -0.05, -0.95), lf=(-0.12, -0.44, 4, 0, 0), le=(-0.8, -0.5, 0.2)), "in"), (0.68, dict(rp=(-0.24, -0.2, -0.34), rd=(-0.95, 0.15, 0.1), spine=(36, 12, 0)), "out"), (1, gr, "s")], "shaft", anim="attackLow", cls="great", hit=0.53, layer="full")
    keyed("great_thrust", 0.95, [(0, gr), (0.35, dict(root=(0.02, -0.06, 0.08), hips=(-44, 2, 0), spine=(-18, 4, 0), rp=(0.24, -0.12, 0.02), rd=(-0.12, 0.05, -1)), "s"), (0.52, dict(root=(0, -0.13, -0.22), hips=(0, 12, 0), spine=(16, 18, 0), rp=(0.06, -0.12, -0.54), rd=(-0.05, 0.03, -1), lf=(-0.12, -0.46, 4, 0, 0)), "snap"), (0.66, {}, "lin"), (1, gr, "s")], "shaft", anim="thrust", cls="great", hit=0.5, layer="full")


def ranged():
    st = dict(root=(0, -0.05, 0), hips=(-34, 2, 0), spine=(8, 6, 0), head=(0, 4, -8), lf=(-0.12, -0.2, -4, 0, 0), rf=(0.16, 0.18, -58, 0, 0)); aim = {**st, **LEVEL}
    keyed("aim_shoot", 1.1, [(0, {**aim, "rp": (0.17, -0.18, -0.24), "rd": (-0.12, -0.2, -1), "head": (0, 2, 0)}), (0.4, {**aim, "head": (0, 3, -13)}, "s"), (0.6, {}, "lin"), (0.64, dict(rp=(0.137, 0.055, -0.27), rd=(-0.04, 0.09, -1), slide=0.3, spine=(6, 2, 0)), "snap"), (0.85, aim, "s"), (1, {}, "lin")], "gun", anim="shoot", cls="aim", hit=0.62, layer="full")
    # Stirrup on the ground, foot in it, straighten the back to span the bow.
    down = dict(root=(0, -0.24, 0.02), hips=(-4, 36, 0), spine=(0, 38, 0), head=(0, 46, 0), rp=(0.06, -0.33, -0.36), rd=(-0.02, -1, -0.06), slide=0.16, lf=(-0.09, -0.24, 6, 0, 0), rf=(0.14, 0.12, -22, 0, 0), re=(0.9, 0.1, 0.3), le=(-0.9, 0.1, 0.3))
    keyed("aim_reload", 4.0, [(0, aim), (0.14, down, "s"), (0.22, dict(root=(0, -0.27, 0.02), spine=(0, 46, 0)), "s"), (0.46, dict(root=(0, -0.14, 0.05), spine=(0, 20, 0), hips=(-4, 22, 0)), "in"), (0.54, dict(spine=(0, 16, 0)), "out"), (0.72, {**st, "head": (6, 30, 0), "rp": (0.2, -0.3, -0.24), "rd": (-0.4, 0.2, -0.88), "slide": 0.18, "re": (0.85, -0.6, 0.2), "le": (-0.45, -0.95, 0.0)}, "s"), (0.82, dict(rp=(0.2, -0.3, -0.24), rd=(-0.4, 0.2, -0.88), slide=0.28), "s"), (1, aim, "s")], "gun", anim="reload", cls="aim", layer="full")
    b0 = dict(root=(0, -0.03, 0), hips=(-62, 0, 0), spine=(-10, 2, 0), head=(2, -4, 0), lf=(-0.08, -0.17, -48, 0, 0), rf=(0.1, 0.18, -78, 0, 0), lp=(-0.14, -0.2, -0.42), ld=(0.2, 0.95, -0.1), lg=1.0, rp=(0.06, -0.14, -0.4), rd=(-0.2, 0.95, 0), rg=0.75, re=(0.9, -0.2, 0.4))
    draw_ = dict(lp=(-0.1, 0.13, -0.62), ld=(0.12, 0.85, 0.42), rp=(0.17, 0.11, -0.02), rd=(-0.1, 0.9, 0.4), spine=(-14, -8, 0), head=(4, -16, 0), re=(1, 0.25, 0.4))
    keyed("bow_shoot", 1.6, [(0, b0), (0.5, draw_, "s"), (0.66, dict(rp=(0.18, 0.115, 0.0)), "lin"), (0.69, dict(rp=(0.27, 0.13, 0.16), rg=0.2, lp=(-0.11, 0.12, -0.64), ld=(0.1, 0.7, 0.7)), "snap"), (0.82, {}, "lin"), (1, b0, "s")], "free", anim="shoot", cls="bow", hit=0.68, layer="full")
    keyed("bow_nock", 1.3, [(0, b0), (0.3, dict(rp=(0.27, 0.12, 0.2), rd=(0, 0.8, 0.5), rg=0.8, re=(1, 0.5, 0.2)), "s"), (0.62, dict(rp=(0.08, -0.12, -0.4), rd=(-0.2, 0.95, 0), head=(4, 18, 0)), "s"), (1, b0, "s")], "free", anim="reload", cls="bow", layer="full")
    w = {**GUARD, "rp": (0.26, -0.2, -0.25), "rd": (-0.1, 0.9, -0.1), "lp": (-0.22, -0.2, -0.3), "lg": 0.4}
    keyed("throw", 1.05, [(0, w), (0.38, dict(root=(0.03, -0.05, 0.11), hips=(-50, -6, 0), spine=(-24, -14, 0), rp=(0.36, 0.12, 0.3), rd=(0.2, 0.9, 0.3), re=(1, 0.1, 0.4), lp=(-0.22, 0.16, -0.46), ld=(0.4, 0.8, 0)), "s"), (0.55, dict(root=(0, -0.1, -0.2), hips=(8, 12, 0), spine=(26, 18, 0), rp=(0.18, 0.28, -0.48), rd=(-0.1, 0.6, -0.8), lf=(-0.12, -0.46, 4, 0, 0), lp=(-0.36, -0.28, 0.05), rg=0.2), "in"), (0.7, dict(rp=(-0.12, -0.3, -0.44), spine=(34, 26, 0)), "out"), (1, {**w, "rg": 0.6}, "s")], "free", anim="throw", hit=0.54, layer="full")


def bodies():
    G = {**GUARD, **SWORD_UP, "lp": (-0.24, -0.2, -0.3), "lg": 0.5}
    keyed("hit_front", 0.7, [(0, G), (0.18, dict(root=(0, -0.09, 0.14), hips=(-20, -10, 0), spine=(-4, -20, 0), head=(0, -24, 0), rp=(0.42, -0.16, -0.05), rd=(0.6, 0.6, -0.4), lp=(-0.42, -0.12, -0.1), rf=(0.18, 0.34, -40, 0, 0)), "snap"), (0.45, dict(root=(0, -0.12, 0.12), spine=(-2, 14, 0), head=(0, 10, 0), lp=(-0.1, -0.24, -0.2)), "s"), (1, G, "s")], anim="stagger", way="front", layer="full")
    keyed("hit_left", 0.75, [(0, G), (0.18, dict(root=(0.1, -0.09, 0.05), hips=(-36, 0, 12), spine=(-26, 6, 20), head=(-20, 4, 16), rp=(0.44, -0.3, -0.05), rd=(0.6, 0.4, -0.6), lp=(-0.1, -0.1, -0.24), rf=(0.32, 0.16, -40, 0, 0)), "snap"), (0.5, dict(root=(0.08, -0.13, 0.04), spine=(-12, 18, 8), head=(-4, 12, 0)), "s"), (1, G, "s")], anim="stagger", way="left", layer="full")
    keyed("hit_right", 0.75, [(0, G), (0.18, dict(root=(-0.09, -0.09, 0.05), hips=(-4, 0, -12), spine=(24, 6, -20), head=(18, 4, -16), rp=(0.1, -0.28, -0.3), rd=(-0.6, 0.4, -0.6), lp=(-0.42, -0.2, -0.05), lf=(-0.3, -0.12, 14, 0, 0)), "snap"), (0.5, dict(root=(-0.07, -0.13, 0.04), spine=(10, 18, -8), head=(4, 12, 0)), "s"), (1, G, "s")], anim="stagger", way="right", layer="full")
    keyed("hit_leg", 0.9, [(0, G), (0.25, dict(root=(0.05, -0.3, -0.02), hips=(-24, 16, 10), spine=(-8, 30, 8), head=(0, 6, 0), rp=(0.34, -0.42, -0.2), rd=(0.2, 0.2, -1), lp=(-0.02, -0.5, -0.2), rf=(0.17, 0.3, -30, 0.05, 55)), "out"), (0.55, dict(root=(0.04, -0.26, 0)), "s"), (1, G, "s")], anim="stagger", way="leg", layer="full")
    kn = dict(root=(0, -0.44, 0.02), hips=(-6, 4, 0), spine=(0, 14, 0), head=(0, 22, 0), lf=(-0.14, -0.24, 4, 0, 0), rf=(0.12, 0.36, -4, 0.03, 62), rp=(0.18, -0.24, -0.34), rd=(-0.1, -0.98, 0.0), lp=(-0.1, -0.22, -0.36), ld=(0.5, -0.8, -0.1), lg=1)
    keyed("kneel", 3.2, [(0, {**GUARD, "rp": (0.2, -0.3, -0.3), "rd": (-0.1, 0.2, -0.9)}), (0.3, kn, "s"), (1, dict(spine=(0, 18, 0), head=(0, 30, 0)))], breathe=0.8, anim="kneel", layer="full", hold=True)
    keyed("surrender", 2.6, [(0, {**GUARD, "rg": 0.6}), (0.3, {**kn, "spine": (0, 6, 0), "head": (0, 10, 0), "lf": (-0.13, 0.36, 4, 0.03, 62), "rp": (0.3, 0.12, -0.12), "rd": (-0.2, 0.95, 0.1), "lp": (-0.3, 0.12, -0.12), "ld": (0.2, 0.95, 0.1), "rg": 0, "lg": 0}, "s"), (1, dict(head=(0, 18, 0)))], breathe=1.6, anim="kneel", layer="full", hold=True, cls="free")
    keyed("cheer", 1.5, [(0, dict(rp=(0.3, 0.1, -0.12), rd=(0, 1, 0), head=(0, -8, 0))), (0.35, dict(root=(0, 0.01, 0), spine=(0, -8, 0), rp=(0.28, 0.44, -0.06), rd=(0.05, 1, -0.1), re=(1, 0, 0.1), head=(0, -20, 0)), "out"), (0.6, dict(rp=(0.3, 0.26, -0.1)), "s"), (0.8, dict(rp=(0.28, 0.44, -0.06)), "out"), (1, dict(rp=(0.3, 0.1, -0.12), spine=(0, 0, 0), root=(0, 0, 0), head=(0, -8, 0)), "s")], anim="cheer", loop=True, layer="full")
    keyed("operate", 2.2, [(0, dict(root=(0, -0.1, -0.02), hips=(-10, 10, 0), spine=(0, 20, 0), head=(0, 12, 0), lf=(-0.15, -0.26, 6, 0, 0), rf=(0.17, 0.2, -36, 0, 0), rp=(0.17, -0.1, -0.5), rd=(-1, 0, 0), lp=(-0.17, -0.1, -0.5), ld=(1, 0, 0), lg=1)), (0.5, dict(root=(0, -0.24, 0.12), spine=(0, 34, 0), rp=(0.17, -0.42, -0.24), lp=(-0.17, -0.42, -0.24)), "s"), (1, dict(root=(0, -0.1, -0.02), spine=(0, 20, 0), rp=(0.17, -0.1, -0.5), lp=(-0.17, -0.1, -0.5)), "s")], anim="operate", loop=True, layer="full")
    keyed("dig", 1.5, [(0, {**GUARD, **POLE, "slide": 0.3, "rp": (0.18, -0.3, -0.14), "rd": (-0.2, 0.7, -0.6)}), (0.4, dict(root=(0, -0.02, 0.04), spine=(-12, -12, 0), rp=(0.24, 0.1, 0.04), rd=(0.1, 0.7, 0.75), slide=0.26, re=(1, 0, 0.2), le=(-0.6, 0, -0.4)), "s"), (0.62, dict(root=(0, -0.18, -0.08), spine=(6, 42, 0), rp=(0.31, -0.36, -0.42), rd=(-0.1, -0.1, -1), slide=0.3), "in"), (1, {**GUARD, **POLE, "slide": 0.3, "rp": (0.18, -0.3, -0.14), "rd": (-0.2, 0.7, -0.6)}, "s")], "shaft", anim="operate", cls="pole", loop=True, layer="full")
    keyed("horn_blow", 2.4, [(0, dict(rp=(0.2, -0.3, -0.25), rd=(-0.3, 0.6, -0.6))), (0.25, dict(spine=(0, -10, 0), head=(0, -14, 0), rp=(0.1, 0.1, -0.24), rd=(0.15, 0.5, -0.85), re=(1, 0, 0), lp=(-0.12, 0.08, -0.3), ld=(0.5, 0.8, 0), le=(-1, 0, 0)), "s"), (0.8, dict(spine=(0, -4, 0)), "lin"), (1, dict(rp=(0.2, -0.3, -0.25), rd=(-0.3, 0.6, -0.6), spine=(0, 0, 0), head=(0, 0, 0)), "s")], anim="operate", cls="horn", layer="full")
    ride = dict(root=(0, 0, 0), hips=(0, 2, 0), spine=(0, 4, 0), head=(0, 0, 0), lf=(-0.34, -0.12, 10, 0.46, -8), rf=(0.34, -0.12, -10, 0.46, -8), rp=(0.26, -0.24, -0.16), rd=(0, 0.95, -0.25), sc=(-0.3, -0.2, -0.22), sf=(-0.75, 0, -0.7), le=(-0.8, -0.6, 0.2)); L = dict(root=(0, 0.03, 0)); D = dict(root=(0, -0.01, 0.01))
    keyed("ride", 1.0, [(0, {**ride, **D}), (0.25, {**L, "spine": (0, 6, 0)}), (0.5, {**D, "spine": (0, 3, 0)}), (0.75, {**L, "spine": (0, 6, 0)}), (1, {**D, "spine": (0, 4, 0)})], "shield", True, anim="mounted", layer="full")
    couch = {**ride, "hips": (-8, 10, 0), "spine": (-4, 18, 0), "head": (6, -8, 0), "rp": (0.23, -0.2, 0.0), "rd": (-0.13, 0.05, -1), "re": (1, -0.2, 0.5), "sc": (-0.16, -0.12, -0.38), "sf": (-0.3, 0, -1)}
    keyed("ride_charge", 0.5, [(0, {**couch, "root": (0, 0.0, -0.02)}), (0.5, dict(root=(0, 0.045, -0.05), spine=(-4, 22, 0))), (1, dict(root=(0, 0.0, -0.02), spine=(-4, 18, 0)))], "shield", True, anim="mountedCharge", layer="full")


def signatures():
    """One recognisable action for each specialist. `unit` marks who it belongs to."""
    pl = {**GUARD, **POLE}
    keyed("hook_pull", 1.5, [(0, pl), (0.28, dict(root=(0, -0.08, -0.12), hips=(-6, 8, 0), spine=(4, 4, 0), rp=(0.3, -0.02, -0.36), rd=(-0.05, 0.42, -0.9), slide=0.42, lf=(-0.12, -0.42, 4, 0, 0), re=(1, -0.1, 0.2), le=(-0.7, -0.2, -0.4)), "out"), (0.4, dict(rd=(0.1, 0.3, -0.95)), "s"), (0.66, dict(root=(0, -0.2, 0.2), hips=(-30, -16, 0), spine=(-14, -14, 0), rp=(0.34, -0.3, 0.16), rd=(0.02, 0.24, -1), slide=0.5), "in"), (1, pl, "s")], "shaft", anim="thrust", cls="pole", unit="hookman", hit=0.45, layer="full")
    n0 = {**GUARD, "rp": (0.28, -0.28, 0.02), "rd": (-0.4, 0.6, -0.5), "lp": (-0.12, -0.3, -0.34), "ld": (0.8, 0.2, -0.5), "lg": 0.9}; swing = [(0, n0)]
    for i in range(5):
        a = i / 4 * 2 * np.pi; swing.append((0.12 + i * 0.09, dict(rp=(0.3 + 0.13 * np.cos(a), 0.3, 0.02 + 0.16 * np.sin(a)), rd=(np.cos(a) * 0.7, 0.4, np.sin(a) * 0.7), re=(1, 0.2, 0.2), root=(0.01, -0.04, 0.05)), "lin"))
    keyed("net_throw", 1.5, swing + [(0.66, dict(root=(0, -0.1, -0.2), hips=(6, 10, 0), spine=(24, 16, 0), rp=(0.16, 0.14, -0.58), rd=(-0.2, 0.3, -0.9), rg=0.05, lp=(-0.18, -0.02, -0.5), lg=0.05, lf=(-0.12, -0.46, 4, 0, 0)), "in"), (0.8, {}, "lin"), (1, {**n0, "rg": 0.6}, "s")], anim="throw", cls="net", unit="netter", hit=0.64, layer="full")
    keyed("falcon_loose", 1.3, [(0, dict(lp=(-0.29, -0.13, -0.32), ld=(0.35, 0.95, -0.1), lg=0.9, le=(-0.5, -0.85, 0.1), rg=0.3)), (0.3, dict(root=(0, -0.09, 0.03), spine=(-8, 10, 0), lp=(-0.24, -0.34, -0.3), head=(10, 6, 0)), "s"), (0.5, dict(root=(0, 0, -0.05), spine=(-14, -10, 0), lp=(-0.22, 0.34, -0.42), ld=(0.2, 0.9, 0.3), le=(-0.8, 0.1, 0), head=(8, -26, 0)), "out"), (0.78, {}, "lin"), (1, dict(root=(0, 0, 0), spine=(0, 0, 0), lp=(-0.29, -0.13, -0.32), le=(-0.5, -0.85, 0.1), head=(0, -8, 0)), "s")], anim="throw", cls="falcon", unit="falconer", hit=0.5, layer="full")
    sp = {**GUARD, **LEVEL, "root": (0, -0.09, -0.02), "spine": (2, 12, 0), "rp": (0.2, -0.28, -0.22), "rd": (-0.06, 0.03, -1)}
    keyed("siphon_spray", 2.4, [(0, sp), (0.15, dict(root=(0, -0.13, 0.03), rp=(0.2, -0.28, -0.22), rd=(0.16, 0.05, -1), slide=0.3, hips=(-30, 6, 0)), "s"), (0.5, dict(hips=(-16, 8, 0), spine=(8, 14, 0), rp=(0.2, -0.28, -0.22), rd=(-0.22, 0.0, -1), slide=0.3), "s"), (0.85, dict(hips=(-32, 6, 0), spine=(-4, 12, 0), rp=(0.2, -0.28, -0.22), rd=(0.18, 0.04, -1), slide=0.3), "s"), (1, sp, "s")], "gun", anim="shoot", cls="aim", unit="siphoneer", hit=0.15, layer="full")
    cen = [(i / 4, dict(rp=(0.26 + 0.1 * np.sin(i * np.pi / 2), -0.02, -0.38 + 0.08 * np.cos(i * np.pi / 2)), rd=(-0.8, 0.4 + 0.3 * np.cos(i * np.pi / 2), -0.3), spine=(4 * np.sin(i * np.pi / 2), 3, 0), lp=(-0.12, -0.22, -0.24), ld=(0.6, 0.6, -0.2), lg=0.2)) for i in range(5)]
    keyed("censer_swing", 2.2, cen, anim="operate", cls="censer", unit="censer", loop=True, layer="full")
    en = dict(root=(0, 0, 0), hips=(-40, 0, 0), spine=(-12, -2, 0), head=(30, -4, 0), lf=(-0.08, -0.16, -10, 0, 0), rf=(0.12, 0.16, -80, 0, 0), rp=(0.12, -0.02, -0.52), rd=(0.02, 0.12, -1), re=(0.8, -0.5, 0.2), lp=(-0.3, 0.12, 0.24), ld=(0.2, 0.9, 0.2), le=(-0.9, 0.1, 0.4), lg=0.2)
    keyed("duel_guard", 2.0, [(0, en), (0.5, dict(root=(0.01, -0.02, -0.02), rd=(-0.05, 0.16, -1))), (1, en)], anim="brace", cls="onehand", unit="duelist", loop=True, breathe=0.8, layer="full")
    keyed("duel_salute", 1.8, [(0, en), (0.25, dict(rp=(0.05, 0.02, -0.25), rd=(0, 1, 0.02), root=(0, 0.01, 0.02), hips=(-10, 0, 0), spine=(0, -3, 0), head=(0, 0, 0), lf=(-0.09, -0.02, 14, 0, 0), rf=(0.1, 0.04, -14, 0, 0)), "s"), (0.55, dict(head=(0, 12, 0), spine=(0, 8, 0)), "s"), (0.75, dict(rp=(0.34, -0.2, -0.4), rd=(0.5, -0.5, -0.7), head=(0, -2, 0), spine=(0, 0, 0)), "out"), (1, en, "s")], anim="cheer", cls="onehand", unit="duelist", layer="full")
    keyed("duel_lunge", 0.8, [(0, en), (0.25, dict(rp=(0.18, -0.08, -0.3), root=(0, -0.04, 0.05)), "s"), (0.48, dict(root=(0, -0.2, -0.34), hips=(-26, 14, 0), spine=(4, 8, 0), rp=(0.05, 0.04, -0.64), rd=(0, 0.03, -1), lf=(-0.08, -0.74, -4, 0, 0), rf=(0.13, 0.36, -78, 0, 0), lp=(-0.34, -0.12, 0.42)), "snap"), (0.62, {}, "lin"), (1, en, "s")], anim="thrust", cls="onehand", unit="duelist", hit=0.46, layer="full")
    keyed("lamp_flash", 1.2, [(0, dict(rp=(0.18, -0.2, -0.34), rd=(-0.4, 0.2, -0.9), lp=(-0.2, -0.25, -0.28), ld=(0.4, 0.4, -0.8))), (0.28, dict(root=(0, -0.06, -0.04), spine=(6, -4, 0), rp=(0.1, 0.16, -0.5), rd=(-0.6, 0.1, -0.8), re=(1, -0.1, 0.1), lp=(-0.04, 0.12, -0.42), head=(0, 14, 0)), "out"), (0.7, {}, "lin"), (1, dict(root=(0, 0, 0), spine=(0, 0, 0), rp=(0.18, -0.2, -0.34), lp=(-0.2, -0.25, -0.28), head=(0, 0, 0)), "s")], anim="shoot", cls="lamp", unit="lantern", hit=0.3, layer="full")
    sh = dict(GUARD, rp=(0.24, -0.14, -0.4), rd=(-0.9, 0.3, 0.1), rg=0.7, sc=(0.0, -0.08, -0.5), sf=(0, 0.05, -1), le=(-0.9, -0.4, 0.1), root=(0, -0.1, -0.05), spine=(4, 18, 0))
    keyed("porter_bash", 1.1, [(0, sh), (0.35, dict(root=(0, -0.16, 0.12), hips=(-30, 2, 0), spine=(-16, 4, 0), sc=(-0.02, -0.14, -0.36), rp=(0.24, -0.2, -0.26)), "s"), (0.52, dict(root=(0, -0.14, -0.3), hips=(6, 20, 0), spine=(14, 24, 0), sc=(0.02, 0.0, -0.56), rp=(0.2, -0.06, -0.5), lf=(-0.14, -0.5, 4, 0, 0)), "snap"), (0.68, {}, "lin"), (1, sh, "s")], "shield", anim="attackHigh", cls="porter", unit="porter", hit=0.5, layer="full")
    keyed("porter_hurl", 1.6, [(0, sh), (0.4, dict(root=(0.02, -0.12, 0.12), hips=(-70, -4, 0), spine=(-40, 0, 0), head=(-20, 0, 0), sc=(-0.34, -0.02, 0.1), sf=(-0.8, 0.1, 0.3), rp=(0.1, -0.1, -0.3)), "s"), (0.6, dict(root=(0, -0.12, -0.24), hips=(24, 12, 0), spine=(34, 18, 0), head=(0, 0, 0), sc=(0.0, 0.1, -0.56), sf=(0.1, 0.2, -1), lf=(-0.14, -0.5, 4, 0, 0)), "in"), (0.76, {}, "lin"), (1, sh, "s")], "shield", anim="throw", cls="porter", unit="porter", hit=0.6, layer="full")
    k = dict(root=(0, -0.5, 0.06), hips=(-6, 14, 0), spine=(0, 34, 0), head=(0, 40, 0), lf=(-0.14, -0.26, 4, 0, 0), rf=(0.12, 0.36, -4, 0.03, 62), rp=(0.1, -0.46, -0.42), rd=(-0.3, -0.7, -0.6), lp=(-0.1, -0.48, -0.4), ld=(0.5, -0.3, -0.8), lg=0.3)
    keyed("surgeon_treat", 2.0, [(0, k), (0.25, dict(rp=(0.06, -0.5, -0.46), lp=(-0.08, -0.52, -0.38))), (0.5, dict(rp=(0.16, -0.38, -0.36), spine=(4, 30, 0), head=(4, 34, 0))), (0.75, dict(rp=(0.05, -0.5, -0.45))), (1, k)], anim="operate", cls="free", unit="surgeon", loop=True, layer="full")
    g = dict(GUARD, spine=(-4, 16, 0)); keyed("loot_grab", 1.1, [(0, g), (0.45, dict(root=(0, -0.42, -0.02), hips=(-10, 44, 0), spine=(4, 42, 0), head=(-20, 30, 0), rp=(0.06, -0.62, -0.32), rd=(0.75, 0.12, -0.6), rg=0.1, lp=(-0.28, -0.3, 0.05)), "s"), (0.58, dict(rg=1.0), "lin"), (1, g, "s")], anim="operate", cls="onehand", unit="looter", hit=0.56, layer="full")
    keyed("drag_body", 1.4, [(0, dict(root=(0, -0.24, 0.05), hips=(0, 40, 0), spine=(0, 26, 0), head=(30, -10, 0), rp=(0.17, -0.52, -0.24), rd=(-1, 0, 0), lp=(-0.17, -0.52, -0.24), ld=(1, 0, 0), lg=1, lf=(-0.15, -0.16, 6, 0, 0), rf=(0.15, 0.22, -10, 0, 0))), (0.25, dict(root=(0, -0.2, 0.1), rf=(0.15, 0.03, -10, 0, 0), lf=(-0.15, -0.35, 6, 0.0, 0))), (0.5, dict(root=(0, -0.24, 0.05), lf=(-0.15, 0.22, 6, 0, 0), rf=(0.15, -0.16, -10, 0, 0))), (0.75, dict(root=(0, -0.2, 0.1), lf=(-0.15, 0.03, 6, 0, 0), rf=(0.15, -0.35, -10, 0, 0))), (1, dict(root=(0, -0.24, 0.05), lf=(-0.15, -0.16, 6, 0, 0), rf=(0.15, 0.22, -10, 0, 0)))], anim="carry", cls="free", unit="surgeon", loop=True, stride=-0.76, layer="full")


LIE_BACK = dict(root=(0, -0.83, 0.75), hips=(0, -88, 0), spine=(0, -4, 0), head=(14, -72, 0))


def get_up():
    """From his back to his feet. The elbows need hints of their own (le, re): with those of a standing man they turn over within a frame."""
    keyed("get_up", 1.9, [(0, {**LIE_BACK, "root": (0, -0.83, 0.3), "lf": (-0.17, -0.55, 12, 0, -40), "rf": (0.17, -0.55, -12, 0, -40), "rp": (0.36, -0.1, 0.12), "lp": (-0.36, -0.1, 0.12), "rg": 0.6, "le": (-0.42, 0.77, -0.47), "re": (-0.41, 0.06, 0.91)}), (0.28, dict(root=(0, -0.74, 0.22), hips=(-26, -30, -10), spine=(-10, 20, 0), head=(-6, 10, 0), rf=(0.16, -0.12, -20, 0, 0), rp=(0.3, -0.5, 0.18), lp=(-0.2, -0.2, -0.3), le=(-0.67, -0.7, 0.23), re=(0.93, 0.08, 0.36)), "s"), (0.55, dict(root=(0, -0.46, 0.08), hips=(-24, 20, 0), spine=(0, 34, 0), lf=(-0.14, -0.18, 6, 0, 0), rf=(0.15, 0.24, -30, 0.03, 55), rp=(0.22, -0.5, -0.24), lp=(-0.12, -0.44, -0.3), le=(-0.79, 0.6, 0.07), re=(0.48, 0.53, 0.7)), "s"), (1, {**GUARD, "le": STAND["le"], "re": STAND["re"]}, "s")], anim="getUp", layer="full")


def deaths():
    G = {**GUARD, **SWORD_UP, "lp": (-0.24, -0.2, -0.3), "lg": 0.4}; D = dict(anim="death", layer="full", hold=True)
    flat = mocap(BVH / "90_18.bvh", 0.45, 2.1); add("death_back", face(flat), seconds=1.65, **D, way="back"); add("knockdown", face(flat), seconds=1.5, anim="knockdown", layer="full", hold=True)
    keyed("death_knees", 1.9, [(0, G), (0.12, dict(root=(0, -0.1, 0.08), spine=(0, -14, 0), head=(0, -20, 0)), "snap"), (0.42, dict(root=(0, -0.5, 0.0), hips=(0, 4, 0), spine=(4, 18, 6), head=(4, 34, 6), lf=(-0.13, 0.34, 2, 0.03, 62), rf=(0.13, 0.36, -4, 0.03, 62), rp=(0.3, -0.46, -0.1), rd=(0.2, -0.3, -0.9), lp=(-0.1, -0.24, -0.2), rg=0.3), "in"), (0.58, dict(spine=(6, 26, 8)), "s"), (0.82, dict(root=(0.03, -0.82, -0.35), hips=(10, 84, 8), spine=(6, 4, 0), head=(50, 82, 0), lf=(-0.15, 0.62, 10, 0.02, 80), rf=(0.17, 0.64, -16, 0.02, 80), rp=(0.42, 0.04, -0.34), rd=(-0.2, 0.1, -1), lp=(-0.24, -0.06, 0.2), re=(1, 0, 0), le=(-1, 0, 0)), "in"), (1, {}, "lin")], way="front", **D)
    keyed("death_side", 1.35, [(0, G), (0.15, dict(root=(0.06, -0.12, 0.05), spine=(-14, 6, 18), head=(-10, 6, 24), rg=0.3), "snap"), (0.5, dict(root=(0.2, -0.5, 0.05), hips=(-20, 14, 30), spine=(-10, 26, 24), rp=(0.42, -0.3, -0.16), lp=(0.0, -0.24, -0.24), lf=(-0.12, 0.06, 0, 0.03, 40), rf=(0.12, 0.2, -30, 0.03, 50)), "in"), (0.78, dict(root=(0.42, -0.8, 0.05), hips=(-16, 10, 82), spine=(-4, 18, 6), head=(-10, 10, 92), rp=(0.3, 0.14, -0.34), rd=(0.3, 0, -1), lp=(-0.02, -0.18, -0.36), lf=(-0.12, 0.05, -6, 0.1, 40), rf=(-0.02, 0.34, -20, 0.02, 60)), "in"), (1, dict(root=(0.42, -0.805, 0.05)), "lin")], way="left", **D)
    keyed("death_spin", 1.5, [(0, G), (0.2, dict(root=(0.02, -0.08, 0.08), hips=(40, 0, 4), spine=(40, -4, 8), head=(60, 0, 0), rp=(0.3, 0.02, -0.3), lp=(-0.44, 0.0, 0.1), rg=0.2), "snap"), (0.5, dict(root=(0.0, -0.42, 0.1), hips=(120, 16, 0), spine=(24, 24, 0), head=(140, 20, 0), lf=(0.1, -0.12, 90, 0, 20), rf=(-0.05, 0.22, 100, 0.03, 50)), "in"), (0.78, dict(root=(-0.1, -0.83, 0.42), hips=(172, 86, 0), spine=(6, 2, 0), head=(140, 84, 0), lf=(0.16, -0.34, 170, 0.02, 82), rf=(-0.12, -0.3, 188, 0.02, 82), rp=(-0.4, 0.06, 0.2), lp=(0.32, 0.05, 0.3), re=(-1, 0, 0), le=(1, 0, 0)), "in"), (1, {}, "lin")], way="back", **D)
    keyed("death_sit", 2.4, [(0, G), (0.1, dict(root=(0, -0.08, 0.12), spine=(0, 20, 0), head=(0, 10, 0), rp=(0.08, -0.26, -0.24), lp=(-0.06, -0.3, -0.24), rg=0.3), "snap"), (0.38, dict(root=(0, -0.78, 0.34), hips=(0, -10, 0), spine=(0, 24, 0), head=(0, 26, 0), lf=(-0.2, -0.3, 14, 0, -16), rf=(0.18, -0.36, -14, 0, -20)), "in"), (0.62, dict(spine=(4, 30, 4), head=(6, 40, 6)), "s"), (0.86, dict(root=(0.02, -0.84, 0.36), hips=(4, -84, 0), spine=(0, -4, 2), head=(26, -70, 0), rp=(0.34, 0.02, 0.1), lp=(-0.2, -0.24, 0.1), re=(1, 0, 0)), "in"), (1, {}, "lin")], way="back", **D)
    keyed("death_thrown", 1.05, [(0, G), (0.25, dict(root=(0, 0.12, 0.5), hips=(6, -48, 6), spine=(0, 20, 0), head=(0, 10, 0), lf=(-0.2, -0.25, 8, 0.45, -30), rf=(0.22, -0.1, -10, 0.3, -20), rp=(0.42, 0.1, -0.3), lp=(-0.42, 0.1, -0.3), rg=0.1), "out"), (0.6, {**LIE_BACK, "root": (0.03, -0.82, 1.35), "hips": (10, -86, 6), "lf": (-0.22, 0.5, 14, 0.05, -60), "rf": (0.2, 0.62, -24, 0.22, -20), "rp": (0.46, 0.1, 0.3), "lp": (-0.42, 0.18, 0.12), "re": (1, 0, 0), "le": (-1, 0, 0)}, "in"), (0.75, dict(root=(0.03, -0.8, 1.6), rf=(0.24, 0.78, -30, 0.02, -60)), "out"), (1, dict(root=(0.03, -0.83, 1.68), lf=(-0.22, 0.85, 14, 0.02, -70)), "out")], way="thrown", **D)
    get_up()


def face(poses):
    """Turns a clip so its first pose looks along -z and starts over the origin."""
    f = poses[0].G[0] @ np.array([0, 0, -1.0]); R = heading(f); o = poses[0].root * [1, 0, 1]
    for p in poses:
        p.G = R @ p.G; p.root = R @ (p.root - o)
        for S in "LR":
            curl(p, S, 0.45)
    return poses


def climbing():
    P = face(mocap(BVH / "13_33.bvh", 1.7, 6.4)); r = np.array([p.root for p in P]); hand = np.array([p.pos("handR")[1] - p.root[1] for p in P]); k = [i for i in range(4, len(P) - 4) if hand[i] == hand[max(0, i - 9): i + 10].max()]; a, b = (k[0], k[1]) if len(k) > 1 else (0, len(P) - 1); cyc = resample(P[a: b + 1], np.linspace(0, b - a, LOOP + 1)); rise = cyc[LOOP].root[1] - cyc[0].root[1]; L0, L1 = cyc[0].local(), cyc[LOOP].local(); fix = [quat(L0[j] @ L1[j].T) for j in range(NB)]; out = []
    for i in range(LOOP):
        t = i / LOOP; L = cyc[i].local(); L = np.array([mat(slerp(np.array([0, 0, 0, 1.0]), fix[j], t)) @ L[j] for j in range(NB)]); q = Pose.from_local(L, cyc[i].root * 1.0); q.root = np.array([(q.root - cyc[0].root)[0] * (1 - t), 0.86 + (cyc[i].root[1] - cyc[0].root[1]) - rise * t, 0.0]); [curl(q, S, 0.8) for S in "LR"]; out.append(q)
    add("climb", out, True, abs(rise), (b - a) / FPS, anim="climb", layer="full", vertical=True)


def flee(name, src, **info):
    """A run with a look over the shoulder and arms that have stopped being useful."""
    out = []
    for i, p in enumerate(src):
        q = p.copy(); t = 2 * np.pi * i / LOOP
        for b, k in (("spine1", 3), ("spine2", 4), ("chest", 5)):
            q.spread(b, axis_angle((1, 0, 0), -k))
        out.append(q)
    c = CLIPS[[k["name"] for k in CLIPS].index(info.pop("like"))]; add(name, out, True, c["stride"], c["seconds"] * 0.92, anim="flee", layer="body", **info)


def pack(out):
    from beasts import DOG, HORSE
    from motion_beasts import clips
    meta, rows, start = [], [], 0
    def put(frames, info):
        nonlocal start
        prev = None
        for r in frames:
            q = r[:-1]; q = q if prev is None else np.where(((q * prev).sum(1) < 0)[:, None], -q, q); prev = q; rows.append(np.concatenate([q, r[-1:]]))
        meta.append({**info, "start": start, "count": len(frames)}); start += len(frames)
    for c in CLIPS:
        put([np.concatenate([[quat(L[i]) for i in STORED], [[*(p.root - REST[0]), 0]]]) for p in c["poses"] for L in [p.local()]], {k: v for k, v in c.items() if k != "poses"})
    for c in clips():
        put(c["frames"], {k: v for k, v in c.items() if k != "frames"})
    a = np.array(rows, np.float32); q16 = np.clip(np.round(a[:, :-1] * 32767), -32767, 32767).astype(np.int16); pos = a[:, -1, :].astype(np.float32); frames = np.concatenate([q16.reshape(len(a), -1).view(np.uint8), pos.view(np.uint8).reshape(len(a), -1)], 1); assert frames.shape[1] == 256, frames.shape
    r5 = lambda R: [[round(float(x), 5) for x in v] for v in R]; skeletons = [dict(name="soldier", names=NAMES, parents=PARENT, rest=r5(REST))] + [dict(name=n, names=s["names"], parents=s["parents"], rest=r5(s["rest"])) for n, s in (("horse", HORSE), ("dog", DOG))]
    (out / "motion.bin").write_bytes(frames.tobytes()); json.dump(dict(bones=[NAMES[i] for i in STORED], names=NAMES, parents=PARENT, rest=r5(REST), skeletons=skeletons, fist={S: [round(float(x), 5) for x in FIST[S]] for S in "LR"}, clips=meta), open(out / "motion.json", "w")); print(len(meta), "clips", len(a), "frames", f"{len(a) * 256 / 1e3:.0f} KB")


def gaits():
    W = dict(anim="walk", layer="body")
    gait("walk_a", "07_01", **W); gait("walk_b", "08_01", **W); gait("walk_c", "35_01", **W); gait("walk_d", "16_15", **W); gait("walk_e", "104_02", **W); gait("march", "20_06", mood="march", sink=0.01, lean=0, **W); gait("march_b", "20_07", mood="march", sink=0.01, lean=0, **W)
    gait("walk_limp", "91_16", mood="limp", **W); gait("walk_limp_b", "77_19", mood="limp", **W); gait("walk_sneak", "77_33", mood="sneak", sink=0.0, **W); gait("walk_scared", "91_32", mood="afraid", **W); gait("walk_tired", "91_26", mood="tired", **W)
    R = dict(anim="run", layer="body")
    a = gait("run_a", "09_01", lean=4, **R); b = gait("run_b", "35_17", lean=4, **R); gait("run_c", "16_35", lean=5, **R); c = gait("run_d", "35_22", lean=4, **R); gait("run_e", "09_03", lean=4, **R)
    flee("flee_a", a, like="run_a"); flee("flee_b", c, like="run_d"); gait("carry", "70_05", sink=0.02, lean=2, anim="carry", layer="body")


if __name__ == "__main__":
    BVH, OUT = Path(sys.argv[1]), Path(sys.argv[2])
    for f in ((lambda: None) if os.environ.get("ONLY") else gaits, idles, overlays, lambda: __import__("poses").clips(keyed), attacks, ranged, bodies, signatures, deaths, lambda: __import__("reactions").clips(keyed, GUARD), lambda: __import__("watching").clips(keyed, GUARD), lambda: __import__("life").clips(keyed), lambda: __import__("gestures").clips(keyed), (lambda: None) if os.environ.get("ONLY") else climbing):
        f()
    from multiprocessing import Pool
    if os.environ.get("ONLY"):  # for tuning: just these, no output files
        CLIPS[:] = [c for c in CLIPS if c["name"].startswith(tuple(os.environ["ONLY"].split(",")))]
    todo = [c for c in CLIPS if c["poses"] is None]
    with Pool(3) as pool:
        for c, poses in zip(todo, pool.map(bake, [c.pop("job") for c in todo], chunksize=2)):
            c["poses"] = poses
    if not os.environ.get("ONLY"):
        pack(OUT)
    if len(sys.argv) > 3:
        import pickle
        pickle.dump([(c["name"], c["poses"], {k: v for k, v in c.items() if k != "poses"}) for c in CLIPS], open(sys.argv[3], "wb"))
    for c in CLIPS:
        if c["stride"]:
            print(c["name"], "stride", c["stride"], "seconds", c["seconds"], "speed", round(c["stride"] / c["seconds"], 2))
