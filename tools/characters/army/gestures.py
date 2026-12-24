"""What people do with their hands and bodies that life.py does not have, and how they get up out of it.

Everything here is made by hand for this game, as curves through poses. No captures, nothing taken from anywhere: CC0.
  python extend.py gestures <folder with motion.bin and motion.json> <output>      adds them to a finished pack, without captures
  ARMY_CACHE=... python gestures_check.py                                         measures them: hands on things, feet on the ground, rhythm

life.py says where a hand is seen from the shoulders. Here a hand that holds a broom or strikes a nail has its place in the world,
because the thing is there and the body moves round it. Metres, -z is forward, the ground is 0. `cls` is the name in
src/sim/gesture.ts and src/client/stage/gestures.ts. Clips with `beat` run by the clock of the stage, so two men stay together.
"""
import numpy as np

import motion as M
from motion import ANKLE
from rig import INDEX, REST, axis_angle, curl, euler, grab, leg, lerp, mat, quat, slerp, unit, Pose

A = np.array
STAND = dict(root=(0, -0.012, 0), hips=(0, 1, 0), spine=(0, 2, 0), head=(0, 3, 0), lf=(-0.13, 0.0, 12, 0, 0), rf=(0.13, 0.02, -14, 0, 0),
             rp=(0.26, -0.46, -0.1), rd=(-0.15, 0.4, -0.9), rg=0.3, re=(0.6, -0.75, 0.35), lp=(-0.26, -0.46, -0.1), ld=(0.15, 0.4, -0.9), lg=0.3, le=(-0.6, -0.75, 0.35))
SIT = dict(root=(0, -0.86, 0.12), hips=(0, -8, 0), spine=(0, 24, 0), head=(0, 14, 0), lf=(-0.2, -0.42, 24, 0, -8), rf=(0.2, -0.36, -28, 0, -6))
KNEES = dict(root=(0, -0.45, 0.02), hips=(0, 2, 0), spine=(0, 10, 0), head=(0, 26, 0), lf=(-0.13, 0.42, 3, 0.085, 62), rf=(0.13, 0.43, -3, 0.085, 62))
# On the right knee, the left foot in front.
KNEE = dict(root=(0, -0.42, 0.04), hips=(0, 4, 0), spine=(0, 18, 0), head=(0, 26, 0), lf=(-0.15, -0.36, 8, 0, 0), rf=(0.13, 0.46, -4, 0.085, 62))


def curve(points, t, loop):
    """Through every point without shooting past it, and without a corner. A value named twice is held."""
    T = [float(p[0]) for p in points]; V = [A(p[1], float) for p in points]
    if len(T) == 1:
        return V[0]
    if loop:
        T = [T[-1] - 1, *T, T[0] + 1]; V = [V[-1], *V, V[0]]
        T = [T[-3] - 1, *T, T[2] + 1]; V = [V[-3], *V, V[2]]
    j = max(0, min(len(T) - 2, sum(1 for q in T if q <= t) - 1))
    def slope(i):
        if i <= 0 or i >= len(T) - 1:
            return np.zeros_like(V[0])
        a, b = (V[i] - V[i - 1]) / max(T[i] - T[i - 1], 1e-6), (V[i + 1] - V[i]) / max(T[i + 1] - T[i], 1e-6); same = a * b > 0
        return np.where(same, 2 * a * b / np.where(same, a + b, 1), 0)
    w = max(T[j + 1] - T[j], 1e-6); u = np.clip((t - T[j]) / w, 0, 1); a, b = slope(j) * w, slope(j + 1) * w
    return V[j] * (2 * u**3 - 3 * u**2 + 1) + a * (u**3 - 2 * u**2 + u) + V[j + 1] * (3 * u**2 - 2 * u**3) + b * (u**3 - u**2)


def solve(k):
    """One pose. R and L are places in the world for the grips, rp and lp the same seen from the middle of the shoulders."""
    p = Pose(); p.root = REST[0] + A(k["root"]); H = k["H"] if "H" in k else euler(*k["hips"]); p.spread("pelvis", H); y, f, r = k["spine"]
    for b, s in (("spine1", 0.3), ("spine2", 0.3), ("chest", 0.4)):
        p.spread(b, H @ euler(y * s, f * s, r * s) @ H.T)
    B = p.G[INDEX["chest"]].copy(); face = (B if k.get("rides") else np.eye(3)) @ euler(*k["head"])
    p.G[INDEX["head"]] = face; p.G[INDEX["neck"]] = mat(slerp(quat(B @ euler(0, 9, 0)), quat(face @ euler(0, 7, 0)), 0.5)); p.G[INDEX["eyeL"]] = p.G[INDEX["eyeR"]] = face
    for S, q, knee in (("L", k["lf"], k.get("lk")), ("R", k["rf"], k.get("rk"))):
        x, z, yaw, lift, pitch = q; foot = euler(yaw, pitch); ankle = A([x, ANKLE + lift, z - 0.0164])
        # The knee of somebody who sits points up, not at his feet.
        if knee is None:
            knee = foot @ A([-0.12 if S == "L" else 0.12, 0, -1.0]) + A([0, 0.9, 0]) * M.smooth(0.05, 0.35, p.pos("thigh" + S)[2] - ankle[2])
        leg(p, S, ankle, foot, knee)
    c = p.positions(); mid = (c[INDEX["upperarmL"]] + c[INDEX["upperarmR"]]) / 2
    for S, at, near, d, g, e in (("R", "R", "rp", "rd", "rg", "re"), ("L", "L", "lp", "ld", "lg", "le")):
        target = A(k[at]) if at in k else mid + A(k[near]); d_ = target - c[INDEX["upperarm" + S]]; s = 1 if S == "R" else -1
        ext = M.smooth(0.42, 0.62, np.linalg.norm(d_)); up = M.smooth(0.0, 0.5, d_[1])
        if not k.get("rides") and "H" not in k:
            p.spread("clav" + S, axis_angle((0, 0, 1), 22 * s * up) @ axis_angle((0, 1, 0), 16 * s * ext * (1 if d_[2] < 0 else -1)))
        p.want = {**getattr(p, "want", {}), S: target}; grab(p, S, target, unit(A(k[d], float)), A(k[e], float), fist=float(k[g]))
    if "tilt" in k:
        p.G = k["tilt"] @ p.G; p.root = k["tilt"] @ p.root; p.want = {S: k["tilt"] @ v for S, v in p.want.items()}
    if "low" in k:  # Lying: whatever is lowest carries him.
        q = p.positions(); up = A([0, k["low"] - min(q[INDEX[n]][1] - r_ for n, r_ in THICK.items()), 0]); p.root = p.root + up; p.want = {S: v + up for S, v in p.want.items()}
    return p


# How far the skin is below a joint.
THICK = dict(pelvis=0.115, chest=0.115, head=0.09, calfL=0.055, calfR=0.055, footL=0.045, footR=0.045, toeL=0.02, toeR=0.02, forearmL=0.05, forearmR=0.05, handL=0.035, handR=0.035, upperarmL=0.07, upperarmR=0.07)


def record(name, seconds, tracks, base=None, loop=True, fps=15, more=None, breathe=0.0, breaths=0, layer="full", **info):
    """tracks: name to [(when 0..1, value)]. more(t, k) may add what follows from the rest."""
    n = max(2, int(round(seconds * fps))) + (0 if loop else 1); poses, base = [], {**STAND, **(base or {})}
    for i in range(n):
        t = i / n if loop else i / (n - 1); k = {**base, **{q: curve(v, t, loop) for q, v in tracks.items()}}
        if breathe:
            s = np.sin(2 * np.pi * t * (breaths or max(1, round(seconds / 3.6)))); k["root"] = A(k["root"], float) + [0, 0.003 * s * breathe, 0]; k["spine"] = A(k["spine"], float) + A([0, -1.1 * s, 0]) * breathe
        if more:
            k = {**k, **more(t, k)}
        poses.append(solve(k))
    cls = info.pop("cls", name.split("_")[0]); M.add("life_" + name if layer == "full" else "arms_" + name, poses, loop, 0.0, seconds, **{**dict(anim="idle", layer=layer, cls=cls, mood="life"), **info})


# ------------------------------------------------------------------ in the water. waterTick keeps the feet 1.24 m below the surface.
SURFACE = 1.24


def water():
    # The breast stroke of somebody who wants to arrive: pull, breathe, draw up the legs, kick, and glide for a third of the time.
    s = lambda x, y, z: (dict(R=(x, y, z)), dict(L=(-x, y, z)))
    hands = [(0.0, (0.07, -0.05, -0.58)), (0.24, (0.07, -0.06, -0.59)), (0.42, (0.43, -0.13, -0.42)), (0.53, (0.37, -0.3, -0.14)), (0.63, (0.1, -0.26, -0.2)), (0.72, (0.07, -0.14, -0.36)), (0.86, (0.07, -0.05, -0.57))]
    palm = [(0.0, (-0.95, 0.1, 0.1)), (0.24, (-0.9, 0.2, 0.2)), (0.42, (-0.2, 0.75, -0.6)), (0.55, (-0.5, 0.7, -0.2)), (0.66, (-0.7, 0.6, 0.1)), (0.86, (-0.95, 0.1, 0.1))]
    feet = [(0.0, (0.1, 0.84, 0, 0.72, 74)), (0.3, (0.1, 0.84, 0, 0.72, 74)), (0.5, (0.12, 0.72, 0, 0.78, 74)), (0.64, (0.2, 0.5, -25, 0.88, 50)), (0.71, (0.38, 0.58, -45, 0.84, 34)), (0.8, (0.36, 0.76, -30, 0.76, 52)), (0.9, (0.13, 0.85, -5, 0.72, 72))]
    left = lambda v: [(t, (-q[0], *q[1:])) for t, q in v]; turned = lambda v: [(t, (-q[0], q[1], -q[2], *q[3:])) for t, q in v]
    record("swim", 1.9, dict(root=[(0.0, (0, 0.02, 0)), (0.3, (0, 0.01, 0)), (0.58, (0, 0.06, 0)), (0.76, (0, 0.04, 0))], hips=[(0.0, (0, 70, 0)), (0.32, (0, 69, 0)), (0.58, (0, 62, 0)), (0.82, (0, 69, 0))],
        spine=[(0.0, (0, -14, 0)), (0.32, (0, -14, 0)), (0.58, (0, -24, 0)), (0.82, (0, -13, 0))], head=[(0.0, (0, 6, 0)), (0.3, (0, 4, 0)), (0.56, (0, -6, 0)), (0.8, (0, 5, 0))],
        rp=hands, lp=left(hands), rd=palm, ld=left(palm), rf=feet, lf=turned(feet)), dict(rg=0.02, lg=0.02, re=(1, 0.25, 0.3), le=(-1, 0.25, 0.3)), fps=20, anim="walk")
    # On his back, ears under water. Nobody lies still: the hands draw small eights beside the hips, the feet keep each other up.
    def scull(t, k):
        a = 2 * np.pi * t * 4; b = 2 * np.pi * t * 5; h = lambda s, q: (s * (0.46 + 0.09 * np.sin(q)), -0.03 + 0.035 * np.sin(2 * q), -0.2 + 0.05 * np.cos(q))
        f = lambda s, q: (s * 0.11, -0.86 + 0.02 * np.sin(q), -s * 10, 0.93 + 0.07 * np.sin(q), -52 + 10 * np.cos(q))
        return dict(rp=h(1, a), lp=h(-1, a + 0.7), rf=f(1, b), lf=f(-1, b + np.pi))
    record("float", 6.4, dict(root=[(0, (0, 0.13, 0)), (0.5, (0, 0.165, 0))], hips=[(0, (0, -83, 0)), (0.5, (3, -80, 0))], spine=[(0, (0, 8, 0)), (0.5, (0, 5, 0))], head=[(0, (0, -62, 0)), (0.3, (0, -64, 0)), (0.5, (12, -60, 4)), (0.68, (12, -60, 4)), (0.85, (0, -62, 0))]),
        dict(rd=(-0.5, 0.3, -0.8), ld=(0.5, 0.3, -0.8), rg=0.05, lg=0.05, re=(0.8, -0.6, 0), le=(-0.8, -0.6, 0)), more=scull, fps=12)


# ------------------------------------------------------------------ hurt
def hurt():
    # On his back, both hands on the wound, one leg drawn up. He cannot find a side to lie on, holds his breath, and lets it go again.
    B = dict(hips=(0, -84, 0), root=(0, -0.84, 0), lf=(-0.14, -0.46, 10, 0.0, -4), rf=(0.17, -0.84, -30, 0.02, -44), rd=(-0.95, 0.1, -0.2), ld=(0.95, 0.2, 0.1), rg=0.35, lg=0.3, re=(0.9, -0.35, 0.1), le=(-0.9, -0.35, 0.1), low=0.0)
    roll = [(0.0, 4), (0.12, -3), (0.24, 16), (0.4, 18), (0.52, -6), (0.66, -12), (0.8, 2)]
    record("hurt", 7.2, dict(spine=[(0, (0, 16, 0)), (0.24, (0, 34, 0)), (0.4, (2, 36, 4)), (0.55, (0, 12, 0)), (0.7, (0, 18, -3)), (0.86, (0, 12, 0))], head=[(0, (0, -58, 0)), (0.22, (8, -26, 6)), (0.4, (12, -28, 8)), (0.52, (-14, -76, -4)), (0.7, (-24, -64, -8)), (0.86, (6, -66, 0))],
        lf=[(0, (-0.14, -0.46, 10, 0, -4)), (0.24, (-0.13, -0.38, 10, 0, -2)), (0.4, (-0.13, -0.38, 10, 0, -2)), (0.55, (-0.15, -0.56, 12, 0, -4)), (0.8, (-0.15, -0.54, 12, 0, -4))],
        rf=[(0, (0.17, -0.84, -30, 0.02, -44)), (0.26, (0.16, -0.72, -26, 0.0, -18)), (0.42, (0.16, -0.72, -26, 0.0, -18)), (0.6, (0.19, -0.85, -34, 0.02, -46))],
        rp=[(0, (0.03, -0.09, -0.4)), (0.5, (0.02, -0.1, -0.38))], lp=[(0, (-0.03, -0.05, -0.36)), (0.5, (-0.02, -0.06, -0.35))]), B, fps=12,
        more=lambda t, k: dict(tilt=axis_angle((0, 0, 1), float(curve(roll, t, True))), spine=A(k["spine"]) + [0, 1.6 * np.sin(2 * np.pi * t * 6), 0]))


# ------------------------------------------------------------------ carrying. Arms only: the legs are his own walk.
def carries():
    sway = lambda v, dy=0.006, dz=0.004: [(0.0, v), (0.25, (v[0], v[1] + dy, v[2] - dz)), (0.5, v), (0.75, (v[0], v[1] - dy, v[2] + dz))]
    def both(name, r, rd, grip, elbow, seconds=3.0):
        record(name, seconds, dict(rp=sway(r), lp=sway((-r[0], *r[1:]))), dict(rd=rd, ld=(-rd[0], *rd[1:]), rg=grip, lg=grip, re=elbow, le=(-elbow[0], *elbow[1:])), layer="arms", cls=name)
    both("tray", (0.2, -0.27, -0.37), (0.05, 0.12, -1), 0.62, (0.55, -0.85, 0.35))
    both("shield", (0.23, -0.2, -0.33), (0.0, 1, 0.06), 0.8, (0.9, -0.55, 0.2))
    both("parcel", (0.17, -0.39, -0.33), (-0.3, 0.05, -1), 0.3, (0.7, -0.6, 0.45))
    # One arm round the knees of him who lies over the shoulder, his wrist in the other hand.
    record("shoulder", 3.0, dict(rp=sway((0.2, -0.17, -0.34)), lp=sway((-0.06, -0.2, -0.33))), dict(rd=(-0.95, 0.2, 0.1), rg=0.45, re=(0.95, -0.4, 0), ld=(0.6, 0.75, -0.1), lg=0.9, le=(-0.8, -0.6, 0.1)), layer="arms", cls="shoulder")
    # And he: folded over the right shoulder, head and arms down the back. He only swings.
    def slung(t, k):
        s = np.sin(2 * np.pi * t); c = np.sin(2 * np.pi * t - 0.9); return dict(H=euler(180, 138 + 2 * s, 0), rp=(-0.12 + 0.02 * c, -0.45, 0.12 + 0.05 * c), lp=(0.12 + 0.02 * c, -0.45, 0.1 + 0.05 * c), lf=(0.3, -0.37 + 0.02 * c, 176, 0.74, 62), rf=(0.13, -0.36 + 0.02 * c, 184, 0.72, 62), spine=(0, 26 + 3 * s, 0), head=(2 * c, 16 + 4 * c, 0))
    record("slung", 2.2, {}, dict(root=(0.2, 0.62, -0.04), rides=True, rd=(0, 0.3, 1), ld=(0, 0.3, 1), rg=0.15, lg=0.15, re=(-0.3, 0.3, 0.9), le=(0.3, 0.3, 0.9), lk=(0, -0.3, -1), rk=(0, -0.3, -1)), more=slung, fps=12)


# ------------------------------------------------------------------ work
BROOM = 1.5, 0.98, 1.28  # length, where the right hand is, where the left hand is, from the bristles up
SAW = 0.42, 0.86, 0.21  # middle of the stroke in front of him, height of the hands, half the stroke
APART = 2.1  # The two at the saw, from middle to middle. The same as in src/sim/gesture.ts.
NAIL = A([0.1, 0.46, -0.53])  # On a box. At a board on the ground nobody could swing.
HANDLE = 0.27


def work():
    # Three strokes across, each a little further on, then he looks where he has been.
    strokes = [(0.0, 0.42, 0.0), (0.2, -0.34, 0.0), (0.245, -0.3, 0.07), (0.33, 0.36, 0.0), (0.53, -0.38, 0.0), (0.575, -0.32, 0.07), (0.66, 0.4, 0.0), (0.86, -0.3, 0.0), (0.93, 0.05, 0.09)]
    foot = [(t, (0.8 * x, y + 0.012, -0.6 - 0.07 * np.cos(x * 2.4))) for t, x, y in strokes]
    def broom(t, k):
        b = curve(foot, t, True); top = A([-0.1 + 0.32 * b[0], 1.44, -0.4]); u = unit(top - b); return dict(R=b + u * BROOM[1], L=b + u * BROOM[2], rd=u, ld=u)
    turn = lambda a, b: [(t, (a * x, b, 0)) for t, x, _ in strokes]
    record("sweep", 5.0, dict(hips=turn(-28, 9), spine=[(t, (-30 * x, 18 + 4 * abs(x), 0)) for t, x, _ in strokes], root=[(t, (0.05 * x, -0.045, -0.015)) for t, x, _ in strokes], head=[(0, (-14, 32, 0)), (0.2, (12, 32, 0)), (0.33, (-12, 32, 0)), (0.53, (12, 32, 0)), (0.66, (-12, 32, 0)), (0.86, (18, 14, 0)), (0.93, (8, 20, 0))]),
        dict(lf=(-0.16, -0.17, 10, 0, 0), rf=(0.17, 0.13, -30, 0, 0), rg=0.95, lg=0.95, re=(0.9, -0.5, 0.35), le=(-0.8, -0.75, 0.2)), more=broom, fps=15, anim="operate")
    # Two at one saw. Whoever does not pull only follows. The back does it, not the arms.
    def saw(shift, mirror):
        def f(t, k):
            c = np.cos(2 * np.pi * (t + shift)); z = -SAW[0] - SAW[2] * c; m = -1 if mirror else 1; lo, hi = A([0.0, SAW[1], z]), A([0.0, SAW[1] + 0.105, z])
            lag = np.cos(2 * np.pi * (t + shift) - 0.35)
            return dict(R=lo if not mirror else hi, L=hi if not mirror else lo, rd=(0, 1, 0), ld=(0, 1, 0), root=(0.0, -0.13 - 0.015 * lag, 0.03 - 0.085 * lag), hips=(-12 * m, 13 + 7 * lag, 0), spine=(4 * m, 15 + 7 * lag, 0), head=(2 * m, 24, 0))
        return f
    for name, shift, mirror in (("saw", 0.0, False), ("sawn", 0.5, True)):
        m = -1 if mirror else 1; near, far = (0.17 * m, 0.27, -42 * m, 0, 0), (-0.14 * m, -0.3, 6 * m, 0, 0)
        record(name, 1.3, {}, dict(rg=1.0, lg=1.0, re=(0.85, -0.45, 0.4), le=(-0.85, -0.45, 0.4), rf=far if mirror else near, lf=near if mirror else far), more=saw(shift, mirror), fps=20, beat=True, anim="operate")
    # On one knee: two taps while the fingers hold the nail, four blows, a stroke with the thumb over it, the next nail out of the mouth.
    blows = [(0.10, 0.35), (0.145, 0.4), (0.225, 0.9), (0.295, 1.0), (0.365, 1.0), (0.435, 0.95)]
    blows = [(round(t * 192) / 192, h) for t, h in blows]  # A blow has to fall on a frame, or nobody sees it land.
    def lift(t):
        """0 on the nail, 1 at the top. Thrown up by the rebound, slower and slower, and then let fall."""
        last = 0.0
        for when, high in blows:
            if t <= when:
                if last == 0.0:
                    return high * (1 - np.clip((t - 0.06) / (when - 0.06), 0, 1) ** 2)
                u = (t - last) / (when - last); return high * (1 - (1 - u / 0.6) ** 2 if u < 0.6 else 1 - ((u - 0.6) / 0.4) ** 2)
            last = when
        return float(curve([(last, 0.0), (0.47, 0.25), (0.6, 0.35), (1, blows[0][1])], t, False))
    def hammer(t, k):
        h = lift(t); a = np.radians(6 + 66 * h); d = unit(A([-0.12, np.sin(a), -np.cos(a)])); base = A([0.0, 0.028, 0.0]) if t < 0.18 or t > 0.9 else A([0.0, 0.028 - 0.024 * np.clip((t - 0.2) / 0.24, 0, 1), 0.0])
        at = NAIL + base + A([0.06, 0.3, 0.1]) * h; return dict(R=at - d * HANDLE, rd=d)
    record("hammer", 8.0, dict(L=[(0.0, tuple(NAIL + [-0.045, 0.012, 0.035])), (0.16, tuple(NAIL + [-0.045, 0.012, 0.035])), (0.21, (-0.22, 0.45, -0.5)), (0.45, (-0.22, 0.45, -0.5)), (0.5, tuple(NAIL + [-0.05, 0.02, 0.05])), (0.56, tuple(NAIL + [-0.02, 0.02, 0.0])), (0.62, (-0.14, 0.62, -0.46)), (0.72, (-0.04, 1.03, -0.3)), (0.78, (-0.04, 1.03, -0.3)), (0.92, tuple(NAIL + [-0.045, 0.012, 0.035]))],
            ld=[(0, (0.6, 0.5, -0.6)), (0.16, (0.6, 0.5, -0.6)), (0.22, (0.9, 0.1, -0.4)), (0.5, (0.7, 0.4, -0.5)), (0.75, (0.6, 0.75, 0.1)), (0.92, (0.6, 0.5, -0.6))], lg=[(0, 0.6), (0.16, 0.6), (0.21, 0.1), (0.5, 0.15), (0.72, 0.6)],
            spine=[(0, (4, 24, 0)), (0.45, (4, 24, 0)), (0.52, (2, 30, 0)), (0.6, (2, 26, 0)), (0.75, (0, 12, 0)), (0.92, (4, 24, 0))], hips=[(0, (4, 14, 0)), (0.5, (4, 16, 0)), (0.75, (0, 6, 0)), (0.92, (4, 14, 0))], head=[(0, (0, 46, 2)), (0.5, (0, 50, 4)), (0.62, (0, 44, 0)), (0.76, (0, 22, 0)), (0.92, (0, 46, 2))]),
        {**KNEE, "rg": 1.0, "re": (0.9, 0.1, 0.4), "le": (-0.9, -0.1, 0.3)}, more=hammer, fps=24, anim="operate")


# ------------------------------------------------------------------ at rest
LEDGE = 0.3  # He stands so far from the edge, facing out.


# Metres to the fist with the chalk. The door is 0.05 further.
DOOR = -0.62


def rest():
    # The seat at the edge, the calves over it. Feet that touch nothing never keep still.
    E = dict(root=(0, -0.85, -LEDGE + 0.11), hips=(0, -4, 0), spine=(0, 14, 0), head=(0, 12, 0), re=(0.7, -0.1, 0.75), le=(-0.7, -0.1, 0.75), rg=0.15, lg=0.15, rd=(-0.35, 0, -1), ld=(0.35, 0, -1))
    def dangle(a, b, turns):
        def f(t, k):
            out = {}
            for S, s, w in (("lf", -1, 0.0), ("rf", 1, 2.1)):
                q = (a if s < 0 else b) * np.sin(2 * np.pi * t * turns + w) + 3; g = np.radians(q); out[S] = (s * 0.13, -LEDGE - 0.375 - 0.40 * np.sin(g) + 0.0164, -s * 8, -0.415 - 0.02 * np.cos(g), 14 + 0.5 * q); out[S[0] + "k"] = (s * 0.1, 0.35, -1)
            return out
        return f
    palms = dict(R=(0.29, 0.045, -0.2), L=(-0.29, 0.045, -0.2))
    record("ledge", 9.6, dict(spine=[(0, (0, 12, 0)), (0.35, (0, 16, 2)), (0.55, (10, 10, 0)), (0.75, (10, 10, 0)), (0.9, (0, 14, 0))], head=[(0, (0, 16, 0)), (0.2, (-8, 24, 0)), (0.36, (-8, 26, 0)), (0.5, (36, 2, 4)), (0.72, (34, 0, 6)), (0.86, (0, 12, 0))]), {**E, **palms}, more=dangle(9, 7, 4), breathe=0.8, fps=10)
    record("ledge_b", 8.0, dict(head=[(0, (6, 40, 0)), (0.45, (2, 44, 4)), (0.6, (-28, 8, 0)), (0.78, (-28, 6, 0)), (0.9, (4, 34, 0))], spine=[(0, (0, 40, 0)), (0.45, (0, 43, 2)), (0.6, (-4, 34, 0)), (0.78, (-4, 34, 0))], rp=[(0, (0.03, -0.35, -0.3)), (0.25, (0.045, -0.35, -0.31)), (0.5, (0.03, -0.35, -0.3))]),
        {**E, "hips": (0, 10, 0), "rd": (-0.8, 0.45, -0.2), "ld": (0.8, 0.45, -0.2), "lp": (-0.035, -0.35, -0.31), "rg": 0.5, "lg": 0.4, "re": (0.9, -0.4, 0.2), "le": (-0.9, -0.4, 0.2)}, more=dangle(4, 12, 3), breathe=1.0, fps=10, cls="ledge")
    # A mug: up, three swallows with the head going further back each time, down, the back of the hand over the mouth.
    low, lip = (0.17, 1.08, -0.3), (0.075, 1.525, -0.225)
    record("drink", 9.0, dict(R=[(0, low), (0.1, (0.18, 1.07, -0.31)), (0.18, lip), (0.24, (0.072, 1.545, -0.215)), (0.3, (0.07, 1.565, -0.205)), (0.36, (0.07, 1.575, -0.195)), (0.42, (0.08, 1.52, -0.24)), (0.52, low), (0.75, (0.19, 1.06, -0.3)), (0.88, low)],
            rd=[(0, (-0.1, 1, 0.05)), (0.15, (-0.1, 1, 0.1)), (0.19, (-0.12, 0.9, 0.4)), (0.27, (-0.12, 0.62, 0.78)), (0.36, (-0.12, 0.3, 0.95)), (0.43, (-0.1, 0.95, 0.2)), (0.52, (-0.1, 1, 0.05))],
            head=[(0, (0, 6, 0)), (0.14, (0, 10, 0)), (0.19, (0, -4, 0)), (0.36, (0, -24, 0)), (0.43, (0, 2, 0)), (0.5, (0, 8, 0)), (0.62, (22, 2, 0)), (0.82, (22, 0, 0)), (0.92, (0, 6, 0))],
            spine=[(0, (0, 4, 0)), (0.19, (0, 0, 0)), (0.36, (0, -9, 0)), (0.48, (0, 3, 0)), (0.65, (6, 5, 0)), (0.85, (6, 5, 0))],
            lp=[(0, (-0.25, -0.46, -0.06)), (0.42, (-0.25, -0.46, -0.06)), (0.5, (-0.05, 0.11, -0.25)), (0.545, (0.04, 0.1, -0.24)), (0.64, (-0.25, -0.44, -0.1))], ld=[(0, (0.1, 0.4, -0.9)), (0.42, (0.1, 0.4, -0.9)), (0.5, (0.85, 0.5, 0)), (0.55, (0.85, 0.5, 0)), (0.64, (0.1, 0.4, -0.9))]),
        dict(root=(0.03, -0.018, 0), hips=(-4, 0, 2), lf=(-0.15, -0.09, 18, 0, 0), rf=(0.13, 0.04, -20, 0, 0), rg=0.85, re=(0.95, -0.45, 0.1), le=(-0.95, -0.35, 0.1)), breathe=0.8, fps=12)
    # Down on one knee, the left boot in front. Cross and pull, the loop, round and through, pull, and once more by the ends.
    K = A([-0.13, 0.15, -0.4]); at = lambda x, y, z: tuple(K + [x, y, z])
    r = [(0, (0.03, 0.03, 0)), (0.06, (-0.03, 0.04, 0)), (0.11, (0.03, 0.03, 0)), (0.17, (0.17, 0.09, 0.02)), (0.21, (0.17, 0.09, 0.02)), (0.28, (0.04, 0.04, 0)), (0.35, (0.05, 0.08, 0.02)), (0.41, (-0.02, 0.07, -0.02)), (0.47, (0.03, 0.03, -0.01)), (0.53, (0.03, 0.03, 0)), (0.59, (0.15, 0.06, 0.02)), (0.64, (0.15, 0.06, 0.02)), (0.7, (0.07, 0.03, 0)), (0.75, (0.14, 0.06, 0.02)), (0.8, (0.14, 0.06, 0.02)), (0.9, (0.05, 0.01, 0.03))]
    l = [(0, (-0.03, 0.03, 0)), (0.06, (0.03, 0.025, 0)), (0.11, (-0.03, 0.03, 0)), (0.17, (-0.15, 0.08, 0.02)), (0.21, (-0.15, 0.08, 0.02)), (0.28, (-0.03, 0.05, 0)), (0.53, (-0.03, 0.045, 0)), (0.59, (-0.13, 0.06, 0.02)), (0.64, (-0.13, 0.06, 0.02)), (0.7, (-0.06, 0.03, 0)), (0.75, (-0.13, 0.06, 0.02)), (0.8, (-0.13, 0.06, 0.02)), (0.9, (-0.04, 0.02, 0.02))]
    record("laces", 7.5, dict(R=[(t, at(*q)) for t, q in r], L=[(t, at(*q)) for t, q in l], head=[(0, (6, 56, 0)), (0.5, (8, 58, 4)), (0.82, (6, 54, 0)), (0.92, (4, 40, 0))], spine=[(0, (6, 44, 0)), (0.17, (6, 41, 0)), (0.3, (6, 46, 0)), (0.6, (6, 42, 0)), (0.72, (6, 46, 0))]),
        {**KNEE, "hips": (4, 38, 0), "root": (-0.02, -0.46, 0.02), "lf": (-0.13, -0.34, 6, 0, 0), "rd": (-0.6, 0.35, -0.7), "ld": (0.6, 0.35, -0.7), "rg": 0.6, "lg": 0.6, "re": (0.9, 0.1, 0.5), "le": (-0.9, 0.0, 0.4)}, breathe=0.5, fps=15)
    # On one knee before something small that he holds up to the light and turns.
    record("tend", 9.0, dict(rp=[(0, (0.06, -0.16, -0.42)), (0.12, (0.06, 0.02, -0.46)), (0.4, (0.05, 0.05, -0.46)), (0.52, (0.06, -0.12, -0.4)), (0.7, (0.05, -0.14, -0.38)), (0.85, (0.07, -0.2, -0.44))], rd=[(0, (-0.3, 0.8, -0.5)), (0.14, (-0.3, 0.9, -0.3)), (0.24, (0.2, 0.95, -0.2)), (0.34, (-0.5, 0.8, -0.2)), (0.5, (-0.4, 0.8, -0.4))],
            lp=[(0, (-0.06, -0.2, -0.4)), (0.12, (-0.2, -0.34, -0.3)), (0.42, (-0.2, -0.34, -0.3)), (0.53, (-0.03, -0.14, -0.41)), (0.58, (-0.03, -0.12, -0.42)), (0.63, (-0.03, -0.15, -0.4)), (0.68, (-0.03, -0.12, -0.42)), (0.74, (-0.04, -0.16, -0.4))],
            head=[(0, (0, 28, 0)), (0.13, (0, 2, 4)), (0.4, (-4, 0, -4)), (0.53, (0, 30, 0)), (0.85, (0, 32, 0))], spine=[(0, (0, 18, 0)), (0.14, (0, 8, 0)), (0.4, (0, 8, 0)), (0.55, (0, 20, 0))]), {**KNEE, "rg": 0.7, "lg": 0.6, "ld": (0.5, 0.7, -0.4), "le": (-0.9, -0.4, 0.1), "re": (0.9, -0.4, 0.1)}, breathe=0.8, fps=10)

    # Chalk on a door: six signs in a row, each one down and across, then half a step's lean back to see whether they are straight.
    r, y = [], 1.47
    for i in range(6):
        t, x = 0.05 + i * 0.105, 0.0 + i * 0.062
        r += [(t, (x, y + 0.045, DOOR)), (t + 0.028, (x - 0.006, y - 0.045, DOOR)), (t + 0.042, (x + 0.004, y, DOOR + 0.035)), (t + 0.056, (x - 0.012, y + 0.006, DOOR)), (t + 0.076, (x + 0.032, y - 0.004, DOOR)), (t + 0.09, (x + 0.045, y + 0.03, DOOR + 0.04))]
    r += [(0.74, (0.3, 1.2, -0.4)), (0.92, (0.29, 1.17, -0.4))]
    record("chalk", 9.0, dict(R=r, root=[(0, (0.02, -0.02, -0.05)), (0.05, (0.0, -0.02, -0.09)), (0.65, (0.08, -0.02, -0.09)), (0.76, (0.04, -0.015, 0.03)), (0.92, (0.03, -0.015, 0.03))], spine=[(0, (0, 6, 0)), (0.05, (6, 9, 0)), (0.65, (-4, 9, 0)), (0.76, (0, -3, 0)), (0.92, (0, -3, 3))],
            head=[(0, (0, 0, 0)), (0.06, (2, -2, 4)), (0.65, (-22, -2, -4)), (0.77, (-12, 0, 8)), (0.86, (-14, 0, -8)), (0.95, (0, 0, 0))]),
        dict(hips=(0, 3, 0), lf=(-0.14, -0.2, 8, 0, 0), rf=(0.14, 0.1, -20, 0, 0), rd=(-0.75, 0.6, -0.25), rg=0.8, re=(0.75, -0.65, 0.2)), breathe=0.6, fps=15)


# ------------------------------------------------------------------ a step back in fright. The simulation moves him by `gone`, the feet hold the ground.
BACK = 0.5, 0.9


def gone(t):
    u = np.clip((t * BACK[1] - 0.07) / 0.6, 0, 1); return BACK[0] * u * u * (3 - 2 * u)


def fright():
    # He throws his weight back before he knows why. The right foot catches it, the left one comes after. Hands first.
    right = [(0, (0.13, 0.02, 0)), (0.08, (0.13, 0.02, 0)), (0.25, (0.15, 0.4, 0.09)), (0.42, (0.16, 0.74, 0)), (1, (0.16, 0.74, 0))]; left = [(0, (-0.13, 0.0, 0)), (0.42, (-0.13, 0.0, 0)), (0.57, (-0.14, 0.18, 0.05)), (0.72, (-0.14, 0.34, 0)), (1, (-0.14, 0.34, 0))]
    def f(t, k):
        a, b = curve(right, t, False), curve(left, t, False); d = gone(t); return dict(rf=(a[0], a[1] - d, -24, a[2], 12 * a[2] / 0.09), lf=(b[0], b[1] - d, 8, b[2], -14 * b[2] / 0.05))
    record("back", BACK[1], dict(root=[(0, (0, -0.012, 0)), (0.12, (0, -0.03, 0.03)), (0.42, (0.02, -0.12, 0.06)), (0.72, (0.02, -0.08, 0.03)), (1, (0.02, -0.06, 0.02))], hips=[(0, (0, 1, 0)), (0.2, (-6, -8, 0)), (0.5, (-12, 2, 0)), (1, (-12, 5, 0))], spine=[(0, (0, 2, 0)), (0.18, (0, -14, 0)), (0.5, (-4, 8, 0)), (1, (-4, 12, 0))], head=[(0, (0, 3, 0)), (0.12, (0, -10, 0)), (0.5, (0, 6, 0)), (1, (0, 4, 0))],
        rp=[(0, STAND["rp"]), (0.2, (0.3, -0.04, -0.36)), (0.5, (0.24, -0.08, -0.4)), (1, (0.25, -0.24, -0.34))], lp=[(0, STAND["lp"]), (0.24, (-0.31, -0.02, -0.33)), (0.5, (-0.25, -0.04, -0.41)), (1, (-0.25, -0.22, -0.34))], rd=[(0, STAND["rd"]), (0.2, (-0.2, 1, 0.1)), (1, (-0.3, 0.9, -0.2))], ld=[(0, STAND["ld"]), (0.24, (0.2, 1, 0.1)), (1, (0.3, 0.9, -0.2))], rg=[(0, 0.3), (0.18, 0.0), (1, 0.2)], lg=[(0, 0.3), (0.2, 0.0), (1, 0.2)]), more=f, loop=False, fps=30, anim="flinch")


# ------------------------------------------------------------------ getting up. Ticks as in src/sim/gesture.ts.
UP = dict(putDown=23, upKnees=24, upKneesFull=38, upGround=33, upGroundFull=47, upLying=51, upLedge=33)
PUTS = 14


def rises():
    end = {q: STAND[q] for q in ("root", "hips", "spine", "head", "lf", "rf", "rp", "lp", "rd", "ld", "rg", "lg", "re", "le")}
    def up(name, keys, base=None):
        """keys: (when, what is different). What a key does not name goes on to the next one that does."""
        keys = [(0, {**STAND, **(base or {}), **keys[0][1]}), *keys[1:-1], (1, {**end, **keys[-1][1]})]
        keys[0] = (0, {q: v for q, v in keys[0][1].items()}); names = {q for _, k in keys for q in k}
        tracks = {q: [(t, k[q]) for t, k in keys if q in k] for q in names}
        for q in ("lf", "rf"):  # A foot that goes somewhere is lifted for it.
            steps = tracks[q]; tracks[q] = [steps[0]]
            for a, b in zip(steps, steps[1:]):
                if a[1][3] == b[1][3] == 0 and np.hypot(a[1][0] - b[1][0], a[1][1] - b[1][1]) > 0.02:
                    m = (A(a[1], float) + A(b[1], float)) / 2; m[3] = 0.05; tracks[q].append(((a[0] + b[0]) / 2, tuple(m)))
                tracks[q].append(b)
        record(name, UP[name] / 30, tracks, loop=False, fps=20, cls=name, anim="getUp")
    lay = dict(rp=(0.26, -0.45, -0.26), rd=(-0.5, 0, -0.85), lp=(0.0, -0.42, -0.3), ld=(0.5, 0, -0.85), rg=0.7, lg=0.6)
    hold = dict(rp=(0.16, -0.3, -0.34), rd=(-0.1, 0.3, -1), rg=0.7, lp=(-0.16, -0.3, -0.34), ld=(0.1, 0.3, -1), lg=0.7)
    # Standing with both hands full: knees and back, let go, up.
    up("putDown", [(0, hold), (0.42, dict(root=(0, -0.34, 0.14), hips=(0, 42, 0), spine=(0, 34, 0), head=(0, 40, 0), rp=(0.18, -0.52, -0.3), lp=(-0.18, -0.52, -0.3), rg=0.7, lg=0.7)), (0.54, dict(root=(0, -0.35, 0.14), hips=(0, 43, 0), spine=(0, 34, 0), head=(0, 20, 0), rp=(0.21, -0.5, -0.26), lp=(-0.21, -0.5, -0.26), rg=0.1, lg=0.1)), (0.78, dict(root=(0, -0.13, 0.06), hips=(0, 16, 0), spine=(0, 12, 0), head=(0, 0, 0))), (1, {})])
    def knees(name, s):
        w = lambda t: s + (1 - s) * t
        keys = [(0, {**KNEES, **(hold if s else dict(rp=(0.045, -0.12, -0.31), rd=(-0.2, 0.97, -0.1), rg=0.05, lp=(-0.045, -0.12, -0.31), ld=(0.2, 0.97, -0.1), lg=0.05))})]
        if s:
            keys += [(s * 0.75, {**KNEES, **lay, "spine": (-10, 38, 0), "hips": (-6, 16, 0), "head": (-8, 40, 0)}), (s, {**KNEES, **lay, "rg": 0.1, "lg": 0.1, "spine": (-6, 28, 0), "hips": (-4, 10, 0), "head": (0, 12, 0)})]
        keys += [(w(0.16), dict(root=(0.06, -0.44, 0.03), hips=(0, 10, 4), rf=KNEES["rf"], lf=(-0.14, 0.08, 6, 0.17, 26))), (w(0.36), dict(root=(0.0, -0.42, -0.04), hips=(0, 24, 0), spine=(0, 20, 0), head=(0, 2, 0), lf=(-0.14, -0.2, 8, 0, 0), rf=(0.13, 0.42, -4, 0.08, 58), lp=(-0.18, -0.36, -0.3), ld=(0.4, 0.1, -0.9), lg=0.1)), (w(0.62), dict(root=(-0.02, -0.2, -0.1), hips=(0, 24, 0), spine=(0, 12, 0), lf=(-0.14, -0.2, 8, 0, 0), rf=(0.13, 0.3, -8, 0.085, 44))), (w(0.82), dict(root=(-0.02, -0.08, -0.08), hips=(0, 10, 0), lf=(-0.14, -0.2, 8, 0, 0), rf=(0.14, 0.0, -12, 0.05, 6))), (1, dict(root=(0, -0.02, -0.03), lf=(-0.14, -0.2, 8, 0, 0), rf=(0.14, 0.06, -20, 0, 0)))]
        up(name, keys)
    knees("upKnees", 0); knees("upKneesFull", PUTS / UP["upKneesFull"])
    def ground(name, s):
        w = lambda t: s + (1 - s) * t; prop = (0.34, 0.03, 0.26)
        keys = [(0, {**SIT, **(hold if s else dict(rp=(0.1, -0.33, -0.28), lp=(-0.1, -0.33, -0.28)))})]
        if s:
            keys += [(s * 0.7, {**SIT, **lay, "spine": (-14, 30, 0)}), (s, {**SIT, **lay, "rg": 0.1, "lg": 0.1, "spine": (-8, 24, 0), "head": (0, 2, 0)})]
        # One hand behind him, the feet under, over the feet, up.
        keys += [(w(0.2), dict(root=(0.03, -0.84, 0.08), hips=(-8, 6, 0), spine=(-6, 30, 0), head=(0, 6, 0), rp=(0.3, -0.5, 0.2), rd=(-0.2, 0.05, -1), rg=0.0, re=(0.8, 0, 0.6), lp=(-0.16, -0.2, -0.42), ld=(0.35, 0.9, -0.1), lg=0.05, lf=(-0.17, -0.24, 14, 0, 0), rf=(0.2, -0.36, -28, 0, 0))), (w(0.42), dict(root=(0.02, -0.62, 0.02), hips=(-4, 34, 0), spine=(0, 30, 0), head=(0, 0, 0), rp=(0.33, -0.4, 0.1), lp=(-0.16, -0.24, -0.44), lf=(-0.17, -0.24, 14, 0, 0), rf=(0.19, -0.12, -24, 0, 0))), (w(0.7), dict(root=(0.0, -0.3, -0.05), hips=(0, 34, 0), spine=(0, 20, 0), head=(0, -2, 0), rp=(0.3, -0.4, -0.16), re=STAND["re"], lp=(-0.26, -0.38, -0.22), lf=(-0.17, -0.24, 14, 0, 0), rf=(0.19, -0.12, -24, 0, 0))), (1, dict(root=(0.01, -0.03, -0.17), lf=(-0.17, -0.24, 14, 0, 0), rf=(0.19, -0.12, -24, 0, 0)))]
        up(name, keys)
    ground("upGround", 0); ground("upGroundFull", PUTS / UP["upGroundFull"])
    # Flat on his back, still half asleep: on the elbow, sitting, a moment, and only then the feet.
    up("upLying", [(0, dict(root=(0, -0.84, 0.1), hips=(0, -80, 0), spine=(0, 6, 0), head=(0, -70, 0), lf=(-0.15, -0.72, 12, 0, -30), rf=(0.15, -0.74, -12, 0, -30), rp=(0.2, -0.05, -0.4), rd=(-0.8, 0.2, -0.4), lp=(-0.26, -0.03, -0.38), ld=(0.35, 0.9, -0.2))),
        (0.1, dict(rp=(0.5, -0.16, -0.12), rd=(-0.3, 0.3, -0.9))),
        (0.22, dict(root=(0, -0.84, 0.08), hips=(-6, -52, 0), spine=(-10, 34, 0), head=(-6, -10, 0), lf=(-0.16, -0.62, 12, 0, -20), rf=(0.17, -0.5, -20, 0, -8), rp=(0.32, -0.32, 0.16), rd=(-0.2, 0.05, -1), re=(0.7, 0, 0.7), rg=0.0, lp=(-0.2, -0.16, -0.4))),
        (0.4, dict(root=(0, -0.85, 0.08), hips=(-4, -10, 0), spine=(-4, 36, 0), head=(0, 26, 0), lf=(-0.17, -0.36, 14, 0, -4), rf=(0.19, -0.4, -26, 0, -4), rp=(0.32, -0.46, 0.18), lp=(-0.03, 0.12, -0.22), ld=(0.8, 0.55, 0))),
        (0.5, dict(root=(0.02, -0.84, 0.07), hips=(-6, 0, 0), spine=(-4, 34, 0), head=(4, 8, 0), lf=(-0.17, -0.24, 14, 0, 0), rf=(0.19, -0.38, -26, 0, 0), rp=(0.32, -0.48, 0.18), lp=(-0.08, -0.05, -0.34))),
        (0.66, dict(root=(0.02, -0.62, 0.02), hips=(-4, 34, 0), spine=(0, 30, 0), head=(0, 4, 0), rp=(0.33, -0.4, 0.1), lp=(-0.16, -0.24, -0.44), ld=(0.35, 0.9, -0.1), lf=(-0.17, -0.24, 14, 0, 0), rf=(0.19, -0.12, -24, 0, 0))),
        (0.84, dict(root=(0.0, -0.3, -0.05), hips=(0, 32, 0), spine=(0, 20, 0), head=(0, 0, 0), rp=(0.3, -0.4, -0.16), re=STAND["re"], lp=(-0.26, -0.38, -0.22), lf=(-0.17, -0.24, 14, 0, 0), rf=(0.19, -0.12, -24, 0, 0))), (1, dict(root=(0.01, -0.03, -0.17), lf=(-0.17, -0.24, 14, 0, 0), rf=(0.19, -0.12, -24, 0, 0)))])
    # From the edge: away from it first, on the hands, then a foot on firm ground.
    seat = -LEDGE + 0.11
    up("upLedge", [(0, dict(root=(0, -0.85, seat), hips=(0, -4, 0), spine=(0, 14, 0), head=(0, 10, 0), lf=(-0.13, seat - 0.5, 8, -0.42, 12), rf=(0.13, seat - 0.5, -8, -0.42, 12), rp=(0.3, -0.48, 0.02), rd=(-0.3, 0, -1), re=(0.7, 0, 0.7), lp=(-0.3, -0.48, 0.02), ld=(0.3, 0, -1), le=(-0.7, 0, 0.7), rg=0.1, lg=0.1)),
        (0.3, dict(root=(0, -0.76, 0.08), hips=(0, -6, 0), spine=(0, 34, 0), head=(0, 14, 0), lf=(-0.16, -0.46, 12, 0.16, -14), rf=(0.16, -0.58, -14, -0.06, -4), rp=(0.32, -0.46, 0.12), lp=(-0.32, -0.46, 0.12), le=(-0.7, 0, 0.7))),
        (0.46, dict(root=(0, -0.74, 0.1), hips=(0, 10, 0), spine=(0, 34, 0), head=(0, 6, 0), lf=(-0.17, -0.2, 14, 0, 0), rf=(0.18, -0.34, -20, 0.12, 0), rp=(0.33, -0.44, 0.12), lp=(-0.24, -0.32, -0.28), ld=(0.35, 0.5, -0.6), le=(-0.8, -0.4, 0.5))),
        (0.62, dict(root=(0, -0.56, 0.04), hips=(0, 36, 0), spine=(0, 28, 0), head=(0, 0, 0), lf=(-0.17, -0.2, 14, 0, 0), rf=(0.18, -0.1, -24, 0, 0), rp=(0.33, -0.36, 0.0), lp=(-0.24, -0.3, -0.34))), (0.82, dict(root=(0, -0.24, -0.06), hips=(0, 26, 0), spine=(0, 14, 0), lf=(-0.17, -0.2, 14, 0, 0), rf=(0.18, -0.1, -24, 0, 0))), (1, dict(root=(0.01, -0.03, -0.14), lf=(-0.17, -0.2, 14, 0, 0), rf=(0.18, -0.1, -24, 0, 0)))])


def mercy():
    """Giving up, to be read from 3 m and from 30: both hands empty, open and far above the head, wider than the shoulders. Thumbs in, so the palms face you."""
    R, RD, RE = (0.34, 0.47, -0.15), (-0.94, 0.3, 0.1), (0.95, -0.25, -0.1)
    left = lambda v: (-v[0], *v[1:])
    HIGH = dict(rp=R, rd=RD, re=RE, rg=0, lp=left(R), ld=left(RD), le=left(RE), lg=0)
    at = lambda x, y, z: dict(rp=(R[0] + x, R[1] + y, R[2] + z), lp=(-R[0] - x, R[1] + y, R[2] + z))
    # The hands open first and are up within a third of a second. His arms come up past the face.
    record("letGo", 0.45, dict(rp=[(0, (0.26, -0.3, -0.3)), (0.35, (0.36, 0.02, -0.4)), (1, R)], lp=[(0, (-0.26, -0.3, -0.3)), (0.35, (-0.36, 0.02, -0.4)), (1, left(R))]),
           {**HIGH}, loop=False, layer="arms", cls="letGo")
    # Walking backwards. At 15 m a man is as tall as a thumb: only great strokes are seen there. A white cloth in his right hand goes over
    # his head from side to side, the left one is flat and wide open. src/client/stage/gestures.ts draws the cloth.
    wave = [(0, (0.2, 0.52, -0.16)), (0.25, (0.62, 0.3, -0.12)), (0.5, (0.2, 0.52, -0.16)), (0.75, (0.02, 0.5, -0.2))]
    record("handsUp", 1.4, dict(rp=wave, rd=[(0, (0.1, 0.99, 0)), (0.25, (0.75, 0.66, 0)), (0.5, (0.1, 0.99, 0)), (0.75, (-0.55, 0.83, 0))], lp=[(0, (-0.44, 0.42, -0.14)), (0.25, (-0.38, 0.47, -0.16)), (0.5, (-0.5, 0.38, -0.14)), (0.75, (-0.56, 0.32, -0.12))]),
           {**HIGH, "rg": 0.9}, layer="arms", cls="handsUp", fps=20)
    # On both knees, leaning back, his face up at whoever stands before him. He shakes his head, and once he bows to the ground and up again.
    up = dict(root=(0, -0.45, 0.04), spine=(0, -8, 0))
    record("beg", 5.2, dict(root=[(0, up["root"]), (0.55, up["root"]), (0.68, (0, -0.465, 0.08)), (0.78, (0, -0.465, 0.08)), (0.9, up["root"])],
           spine=[(0, up["spine"]), (0.2, (5, -8, 0)), (0.36, (-5, -7, 0)), (0.55, up["spine"]), (0.68, (0, 30, 0)), (0.78, (0, 30, 0)), (0.9, up["spine"])],
           head=[(0, (0, -14, 0)), (0.08, (20, -14, 2)), (0.16, (-20, -14, -2)), (0.24, (20, -14, 2)), (0.32, (-20, -14, -2)), (0.42, (0, -16, 0)), (0.55, (0, -16, 0)), (0.68, (0, 8, 0)), (0.78, (0, 6, 0)), (0.9, (0, -16, 0))],
           rp=[(0, R), (0.12, at(0.03, 0.02, -0.06)["rp"]), (0.26, at(0, -0.01, 0)["rp"]), (0.4, at(0.03, 0.02, -0.08)["rp"]), (0.55, R), (0.68, (0.32, 0.3, -0.36)), (0.78, (0.32, 0.3, -0.36)), (0.9, R)],
           lp=[(0, left(R)), (0.12, at(0.0, -0.01, 0)["lp"]), (0.26, at(0.03, 0.02, -0.06)["lp"]), (0.4, at(0, 0, -0.02)["lp"]), (0.55, left(R)), (0.68, (-0.32, 0.3, -0.36)), (0.78, (-0.32, 0.3, -0.36)), (0.9, left(R))]),
           {**KNEES, **HIGH}, breathe=1.8, breaths=4, cls="beg")


# Metres a second, and seconds for two steps. As in src/sim/pastime.ts.
HAUL, TURN = 0.45, 1.3


def idling():
    """What soldiers do of their own accord before they notice anybody. src/sim/pastime.ts says who, when and where."""
    left = lambda v: (-v[0], *v[1:])
    # At a fire: the palms out to it, rubbed against each other, breathed upon, out again. The weight goes from foot to foot.
    out, near, mouth = (0.15, 1.02, -0.45), (0.035, 1.08, -0.32), (0.05, 1.4, -0.24)
    rub = [(0.44 + 0.03 * i, (near[0], near[1], near[2] + (0.045 if i % 2 else -0.045))) for i in range(8)]
    keys = [(0, out), (0.14, (0.17, 1.05, -0.47)), (0.36, out), *rub, (0.72, mouth), (0.82, mouth), (0.94, (0.16, 1.0, -0.43))]
    other = [(t, (-x, y, 2 * near[2] - z if 0.43 < t < 0.66 else z)) for t, (x, y, z) in keys]
    palm = [(0, (-0.95, 0.25, 0)), (0.36, (-0.95, 0.25, 0)), (0.44, (0.05, 0.95, -0.25)), (0.65, (0.05, 0.95, -0.25)), (0.72, (-0.2, 0.95, 0.2)), (0.82, (-0.2, 0.95, 0.2)), (0.94, (-0.95, 0.25, 0))]
    record("warm", 9.0, dict(R=keys, L=other, rd=palm, ld=[(t, left(v)) for t, v in palm], root=[(0, (0.035, -0.025, 0)), (0.3, (0.035, -0.025, 0)), (0.5, (-0.035, -0.025, 0)), (0.85, (-0.035, -0.025, 0))],
           head=[(0, (0, 20, 0)), (0.2, (-14, 14, 0)), (0.36, (-14, 12, 0)), (0.5, (0, 24, 0)), (0.72, (0, 14, 0)), (0.82, (0, 14, 0)), (0.92, (10, 12, 0))], spine=[(0, (0, 9, 0)), (0.5, (0, 12, 0)), (0.75, (0, 14, 0)), (0.92, (0, 8, 0))]),
           dict(hips=(0, 3, 0), rg=0, lg=0, re=(0.85, -0.6, 0.2), le=(-0.85, -0.6, 0.2)), breathe=1.0, fps=15)
    # On one knee before it, a stick in his right hand: he turns a log over, blows, shields his face, looks up at the others.
    poke = [(0, (0.14, 0.48, -0.4)), (0.1, (0.12, 0.44, -0.47)), (0.17, (0.18, 0.48, -0.42)), (0.24, (0.12, 0.44, -0.47)), (0.31, (0.18, 0.48, -0.42)), (0.42, (0.2, 0.46, -0.34)), (0.8, (0.2, 0.46, -0.34))]
    record("stoke", 8.0, dict(R=poke, rd=[(0, (-0.1, -0.35, -0.93)), (0.1, (-0.05, -0.5, -0.86)), (0.2, (-0.25, -0.35, -0.9)), (0.31, (-0.2, -0.3, -0.93)), (0.45, (-0.1, -0.2, -0.97))],
           L=[(0, (-0.2, 0.5, -0.36)), (0.38, (-0.2, 0.5, -0.36)), (0.45, (-0.12, 0.95, -0.42)), (0.56, (-0.12, 0.95, -0.42)), (0.66, (-0.2, 0.5, -0.36))], ld=[(0, (0.6, 0.2, -0.8)), (0.38, (0.6, 0.2, -0.8)), (0.46, (0.9, 0.4, 0)), (0.56, (0.9, 0.4, 0)), (0.66, (0.6, 0.2, -0.8))],
           spine=[(0, (0, 30, 0)), (0.3, (-4, 32, 0)), (0.42, (0, 38, 0)), (0.56, (0, 38, 0)), (0.7, (0, 18, 0)), (0.9, (0, 20, 0))], head=[(0, (0, 40, 0)), (0.42, (0, 34, 0)), (0.56, (0, 34, 0)), (0.7, (24, -6, 0)), (0.84, (-18, -6, 0)), (0.94, (0, 34, 0))]),
           {**KNEE, "rg": 0.9, "lg": 0.1, "re": (0.9, 0.0, 0.4), "le": (-0.9, -0.1, 0.3)}, breathe=0.6, fps=15)
    # Two who are not of one mind, 1.1 m apart. One jabs a finger at the other's chest, counts it out on his hand and throws both arms wide.
    jab = lambda t: [(t, (0.14, 0.02, -0.34)), (t + 0.03, (0.05, 0.0, -0.56)), (t + 0.06, (0.14, 0.03, -0.36))]
    record("argue", 6.4, dict(rp=[(0, (0.2, -0.2, -0.3)), *jab(0.06), *jab(0.15), *jab(0.24), (0.38, (-0.02, -0.12, -0.36)), (0.42, (-0.02, -0.06, -0.36)), (0.46, (-0.02, -0.13, -0.36)), (0.5, (-0.02, -0.06, -0.36)), (0.54, (-0.02, -0.13, -0.36)), (0.64, (0.52, 0.08, -0.3)), (0.78, (0.55, 0.0, -0.26)), (0.9, (0.26, -0.3, -0.22))],
           rd=[(0, (-0.3, 0.6, -0.7)), (0.06, (-0.6, 0.75, -0.2)), (0.3, (-0.6, 0.75, -0.2)), (0.38, (-0.3, 0.95, 0)), (0.55, (-0.3, 0.95, 0)), (0.64, (0.5, 0.75, 0.3)), (0.8, (0.5, 0.75, 0.3))], rg=[(0, 0.4), (0.06, 0.85), (0.55, 0.85), (0.64, 0.0), (0.8, 0.0)],
           lp=[(0, (-0.25, -0.44, -0.08)), (0.32, (-0.25, -0.44, -0.08)), (0.38, (-0.03, -0.2, -0.37)), (0.55, (-0.03, -0.2, -0.37)), (0.64, (-0.52, 0.06, -0.3)), (0.78, (-0.55, -0.02, -0.26)), (0.9, (-0.26, -0.42, -0.1))], ld=[(0, (0.15, 0.4, -0.9)), (0.32, (0.15, 0.4, -0.9)), (0.38, (0.2, 0.1, -1)), (0.55, (0.2, 0.1, -1)), (0.64, (-0.5, 0.75, 0.3)), (0.8, (-0.5, 0.75, 0.3))], lg=[(0, 0.3), (0.38, 0.05), (0.8, 0.0)],
           spine=[(0, (0, 6, 0)), (0.09, (14, 15, 0)), (0.3, (14, 15, 0)), (0.42, (0, 10, 0)), (0.64, (0, -7, 0)), (0.8, (0, -5, 0))], head=[(0, (0, 0, 0)), (0.09, (0, 3, 4)), (0.3, (0, 3, -4)), (0.44, (0, 18, 0)), (0.6, (0, -6, 0)), (0.68, (14, -8, 4)), (0.76, (-14, -8, -4)), (0.86, (6, -4, 0))], root=[(0, (0, -0.02, 0)), (0.09, (0, -0.035, -0.06)), (0.3, (0, -0.035, -0.06)), (0.64, (0, -0.02, 0.03)), (0.8, (0, -0.02, 0.03))]),
           dict(hips=(0, 2, 0), lf=(-0.14, -0.14, 10, 0, 0), rf=(0.15, 0.12, -22, 0, 0), re=(0.85, -0.6, 0.25), le=(-0.85, -0.6, 0.25)), breathe=1.2, fps=20)
    # The other one has his arms folded and looks past him. Then: me? He lays a hand on his chest, and waves it all away.
    fold = dict(rp=(-0.1, -0.26, -0.24), rd=(-0.9, 0.35, -0.2), lp=(0.1, -0.31, -0.2), ld=(0.9, 0.35, -0.2))
    record("answer", 7.7, dict(rp=[(0, fold["rp"]), (0.4, fold["rp"]), (0.48, (0.02, -0.12, -0.21)), (0.58, (0.02, -0.12, -0.21)), (0.66, (0.1, 0.16, -0.38)), (0.72, (0.5, 0.0, -0.36)), (0.78, (0.12, 0.14, -0.4)), (0.84, (0.5, -0.04, -0.34)), (0.93, (0.1, -0.24, -0.27))], rd=[(0, fold["rd"]), (0.4, fold["rd"]), (0.48, (-0.8, 0.6, 0)), (0.58, (-0.8, 0.6, 0)), (0.66, (-0.5, 0.8, -0.2)), (0.84, (0.2, 0.9, -0.3)), (0.93, fold["rd"])],
           lp=[(0, fold["lp"]), (0.42, fold["lp"]), (0.5, (-0.3, -0.3, -0.24)), (0.86, (-0.3, -0.34, -0.2)), (0.94, fold["lp"])], ld=[(0, fold["ld"]), (0.42, fold["ld"]), (0.5, (-0.3, 0.7, -0.6)), (0.86, (-0.2, 0.6, -0.7)), (0.94, fold["ld"])], rg=[(0, 0.5), (0.42, 0.5), (0.48, 0.0), (0.86, 0.0)], lg=[(0, 0.5), (0.42, 0.5), (0.5, 0.0), (0.86, 0.1)],
           head=[(0, (30, -6, 0)), (0.18, (34, -8, 0)), (0.26, (0, 0, 0)), (0.4, (0, -4, 6)), (0.5, (0, 4, -6)), (0.6, (0, -2, 0)), (0.7, (-34, -6, 0)), (0.86, (-30, -4, 0)), (0.95, (18, -4, 0))], spine=[(0, (6, -5, 0)), (0.3, (6, -4, 0)), (0.5, (0, 8, 0)), (0.6, (0, 8, 0)), (0.72, (-14, -3, 0)), (0.86, (-12, -3, 0))]),
           dict(root=(0.03, -0.018, 0.02), hips=(3, 0, 2), lf=(-0.16, -0.1, 16, 0, 0), rf=(0.14, 0.05, -24, 0, 0), re=(0.9, -0.55, 0.1), le=(-0.9, -0.55, 0.1)), breathe=1.0, fps=20)
    # At the window of a car, its side 0.42 m before him: both hands round his eyes against the glass, then twice at the handle, and once more.
    glass = lambda s: (s * 0.12, 1.3, -0.5)
    look = dict(root=(0, -0.07, 0.1), spine=(0, 26, 0), head=(0, 6, 0)); up = dict(root=(0, -0.02, 0.06), spine=(0, 6, 0), head=(0, 20, 0))
    record("peek", 9.0, dict(root=[(0, look["root"]), (0.44, look["root"]), (0.53, up["root"]), (0.72, up["root"]), (0.8, up["root"]), (0.92, look["root"])], spine=[(0, look["spine"]), (0.2, (12, 26, 0)), (0.36, (-12, 26, 0)), (0.44, look["spine"]), (0.53, up["spine"]), (0.6, (0, 0, 0)), (0.64, up["spine"]), (0.7, (0, 0, 0)), (0.8, (10, 2, 0)), (0.92, look["spine"])],
           head=[(0, look["head"]), (0.18, (18, 8, 0)), (0.36, (-18, 6, 0)), (0.46, look["head"]), (0.54, (10, 34, 0)), (0.72, (10, 32, 0)), (0.8, (60, 0, 0)), (0.86, (50, 0, 0)), (0.94, look["head"])],
           R=[(0, glass(1)), (0.44, glass(1)), (0.53, (0.24, 0.97, -0.4)), (0.6, (0.24, 0.98, -0.34)), (0.64, (0.24, 0.97, -0.4)), (0.7, (0.24, 0.98, -0.34)), (0.76, (0.25, 0.95, -0.34)), (0.92, glass(1))], rd=[(0, (-0.35, 0.9, 0.25)), (0.44, (-0.35, 0.9, 0.25)), (0.53, (-0.9, 0.4, 0)), (0.76, (-0.9, 0.4, 0)), (0.92, (-0.35, 0.9, 0.25))], rg=[(0, 0.0), (0.46, 0.0), (0.53, 0.8), (0.74, 0.8), (0.84, 0.0)],
           L=[(0, glass(-1)), (0.44, glass(-1)), (0.54, (-0.24, 1.2, -0.44)), (0.8, (-0.24, 1.2, -0.44)), (0.92, glass(-1))], ld=[(0, (0.35, 0.9, 0.25)), (0.44, (0.35, 0.9, 0.25)), (0.54, (0.8, 0.6, 0.1)), (0.8, (0.8, 0.6, 0.1)), (0.92, (0.35, 0.9, 0.25))]),
           dict(hips=(0, 14, 0), lg=0.0, lf=(-0.14, -0.06, 8, 0, 0), rf=(0.14, 0.14, -16, 0, 0), re=(0.95, -0.4, 0.1), le=(-0.95, -0.4, 0.1)), breathe=0.6, fps=15)
    # A chest with a handle at each end. One goes backwards and pulls, one bends behind it and pushes. They go at HAUL metres a second.
    def steps(way, wide, lift):
        def f(t, k):
            feet = {}
            for S, s, o in (("lf", -1, 0.0), ("rf", 1, 0.5)):
                q = (t + o) % 1; half = HAUL * TURN * 0.62 / 2
                z = half - 2 * half * q / 0.62 if q < 0.62 else -half + 2 * half * float(M.smooth(0, 1, (q - 0.62) / 0.38)); y = 0.0 if q < 0.62 else lift * np.sin(np.pi * (q - 0.62) / 0.38)
                feet[S] = (s * wide, k["at"] + way * z, -s * 12, y, (10 if way > 0 else -8) * y / lift)
            b = np.sin(4 * np.pi * t); return dict(feet, root=A(k["root"]) + [0.02 * np.sin(2 * np.pi * t), 0.012 * b, 0], spine=A(k["spine"]) + [0, 2 * b, 0])
        return f
    # Going backwards the foot on the ground runs forward under him, and the other way round.
    grip = dict(R=(0.13, 0.53, -0.46), L=(-0.13, 0.53, -0.46), rd=(-1, 0.05, 0), ld=(1, 0.05, 0), rg=1.0, lg=1.0, re=(0.7, -0.1, 0.7), le=(-0.7, -0.1, 0.7))
    record("drag", TURN, dict(head=[(0, (0, 14, 0)), (0.5, (6, 16, 0))]), {**grip, "at": 0.0, "root": (0, -0.2, 0.2), "hips": (0, 34, 0), "spine": (0, 22, 0)}, more=steps(1, 0.16, 0.06), fps=24, anim="operate")
    push = dict(R=(0.17, 0.5, -0.52), L=(-0.17, 0.5, -0.52), rd=(-0.9, 0.3, 0.2), ld=(0.9, 0.3, 0.2), rg=0.1, lg=0.1, re=(0.8, -0.1, 0.5), le=(-0.8, -0.1, 0.5))
    record("push", TURN, dict(head=[(0, (0, 10, 0)), (0.5, (-6, 8, 0))]), {**push, "at": 0.34, "root": (0, -0.2, 0.12), "hips": (0, 44, 0), "spine": (0, 18, 0)}, more=steps(-1, 0.14, 0.07), fps=24, anim="operate")



# The hand on a real spear is 0.93 m above its butt, held_spear in kit_gear.py. And from one of the two at a bet to the other, src/sim/pastime.ts.
BUTT, HANDS = 0.93, 1.15


def waiting():
    """Men who have stood in one place for hours. Asleep on the spear, and the friend who puts an end to it, keep their own weapon in the hand."""
    # Both hands on the shaft, the forehead almost on them. The knees give, he catches himself, looks as if nothing had happened, and goes again.
    x, z = 0.05, -0.34; shaft = dict(R=(x, BUTT + 0.02, z), L=(x, BUTT + 0.36, z), rd=(0, 1, 0), ld=(0, 1, 0), rg=1.0, lg=1.0, re=(0.9, -0.5, 0.2), le=(-0.95, -0.2, 0.2))
    gone_, caught = dict(root=(0.02, -0.075, -0.09), spine=(4, 30, 3), head=(6, 50, 8)), dict(root=(0, -0.02, -0.02), spine=(0, 8, 0), head=(0, -4, 0))
    record("doze", 9.0, dict(root=[(0, (0.01, -0.045, -0.06)), (0.3, gone_["root"]), (0.52, (0.03, -0.11, -0.1)), (0.56, caught["root"]), (0.68, caught["root"]), (0.86, (0.01, -0.035, -0.05))],
           spine=[(0, (2, 22, 1)), (0.3, gone_["spine"]), (0.52, (5, 35, 4)), (0.56, caught["spine"]), (0.68, caught["spine"]), (0.86, (2, 17, 0))],
           head=[(0, (4, 36, 5)), (0.3, gone_["head"]), (0.52, (6, 56, 9)), (0.56, caught["head"]), (0.62, (26, -2, 0)), (0.7, (-18, 2, 0)), (0.78, (0, 10, 0)), (0.9, (2, 26, 3))]),
           {**shaft, "lf": (-0.16, -0.05, 14, 0, 0), "rf": (0.16, 0.1, -20, 0, 0)}, breathe=1.6, fps=15)
    # Beside him, 0.9 m away. Is he asleep? A foot back, a good one against the shin, and then he laughs at him with his whole back.
    toe = lambda z, y, p: (0.13, z, -6, y, p); laugh = [(0.56 + 0.055 * i, (0, -6 if i % 2 else 3, 0)) for i in range(7)]
    record("kick", 3.6, dict(rf=[(0, toe(0.05, 0, 0)), (0.12, toe(0.05, 0, 0)), (0.17, toe(0.34, 0.2, -20)), (0.28, toe(-0.62, 0.22, 6)), (0.31, toe(-0.5, 0.2, 4)), (0.42, toe(0.05, 0, 0)), (0.9, toe(0.05, 0, 0))],
           root=[(0, (0, -0.02, -0.03)), (0.12, (-0.05, -0.025, -0.02)), (0.2, (-0.09, -0.04, -0.05)), (0.26, (-0.09, -0.045, 0.05)), (0.42, (0, -0.02, 0.03)), (0.9, (0, -0.02, 0))],
           spine=[(0, (0, 14, 0)), (0.12, (0, 12, 0)), (0.2, (0, 16, 0)), (0.26, (0, -8, 0)), (0.42, (0, -4, 0)), *laugh, (0.96, (0, 10, 0))], head=[(0, (0, 14, 8)), (0.12, (0, 12, -6)), (0.26, (0, 22, 0)), (0.42, (0, 8, 0)), (0.6, (0, -14, 0)), (0.85, (0, -12, 0)), (0.96, (0, 10, 6))]),
           dict(R=(0.34, BUTT + 0.02, -0.2), rd=(0, 1, 0), rg=1.0, re=(0.9, -0.5, 0.2), lp=(-0.27, -0.46, -0.04), ld=(0.1, 0.3, -0.95), lg=0.5, le=(-0.9, -0.3, 0.3), lf=(-0.13, -0.03, 10, 0, 0)), loop=False, fps=24)
    # A bet, face to face: hands on it, three times. Then he counts it into his palm and holds it under the other's nose, and hands again.
    mid = -HANDS / 2; palm = A([-0.12, 1.06, -0.36]); shake = lambda t: [(t + 0.03 * i, (0.0, 1.08 + (0.045 if i % 2 else -0.045), mid)) for i in range(6)]
    coins = [(0.42 + 0.035 * i, tuple(palm + [0.03, 0.045 if i % 2 else 0.14, 0.0])) for i in range(6)]
    record("bet", 7.0, dict(R=[(0, (0.0, 1.08, mid)), *shake(0.03), (0.28, (0.24, 1.02, -0.3)), (0.36, (0.2, 1.1, -0.32)), *coins, (0.68, (0.2, 1.12, -0.34)), (0.74, (0.1, 1.34, -0.44)), (0.79, (0.16, 1.3, -0.4)), (0.84, (0.1, 1.34, -0.44)), (0.95, (0.0, 1.08, mid))],
           rd=[(0, (-0.1, 0.9, -0.35)), (0.2, (-0.1, 0.9, -0.35)), (0.29, (-0.4, 0.7, -0.5)), (0.36, (-0.6, 0.35, -0.6)), (0.43, (-0.7, 0.1, -0.6)), (0.62, (-0.7, 0.1, -0.6)), (0.74, (-0.4, 0.9, 0)), (0.84, (-0.4, 0.9, 0)), (0.95, (-0.1, 0.9, -0.35))], rg=[(0, 0.45), (0.2, 0.45), (0.3, 0.5), (0.42, 0.7), (0.62, 0.7), (0.74, 0.85), (0.84, 0.85), (0.95, 0.35)],
           L=[(0, (-0.27, 0.92, -0.08)), (0.26, (-0.27, 0.92, -0.08)), (0.38, tuple(palm)), (0.63, tuple(palm)), (0.74, (-0.13, 1.12, -0.46)), (0.86, (-0.13, 1.12, -0.46)), (0.96, (-0.27, 0.94, -0.1))], ld=[(0, (0.1, 0.4, -0.9)), (0.24, (0.1, 0.4, -0.9)), (0.4, (-0.85, 0.1, -0.4)), (0.86, (-0.85, 0.1, -0.4)), (0.96, (0.1, 0.4, -0.9))], lg=[(0, 0.4), (0.38, 0.1), (0.86, 0.1)],
           head=[(0, (0, 0, 0)), (0.12, (0, 6, 4)), (0.3, (0, 10, 0)), (0.42, (8, 30, 0)), (0.62, (8, 30, 0)), (0.74, (0, 0, -6)), (0.86, (0, 2, 6))], spine=[(0, (6, 10, 0)), (0.2, (6, 10, 0)), (0.34, (0, 5, 0)), (0.6, (0, 9, 0)), (0.74, (0, 9, 0)), (0.95, (6, 10, 0))]),
           dict(hips=(0, 2, 0), re=(0.85, -0.6, 0.25), le=(-0.85, -0.6, 0.25), lf=(-0.14, -0.1, 10, 0, 0), rf=(0.15, 0.1, -20, 0, 0)), breathe=0.8, fps=20, beat=True)


def clips(keyed=None, guard=None):
    for part in (water, hurt, carries, work, rest, fright, rises, mercy, idling, waiting):
        part()
