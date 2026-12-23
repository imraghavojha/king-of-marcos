"""Gaits and actions for horses and dogs. Imported by motion.py, which packs them with the soldiers' clips.

A gait is a hoof path for every leg: planted feet slide back at exactly the travelling speed, lifted feet swing forward in an
arc. Each leg is solved from the ground up: hoof, cannon angle, then the two upper bones.
"""
import numpy as np

from beasts import DOG, HORSE
from rig import FPS, axis_angle, between, lerp, quat, smooth, unit

LOOP = 32
STORED = [*range(28), 30, 31]
LEGS = {"LF": (7, 8, 9, 10), "RF": (14, 15, 16, 17), "LH": (20, 21, 22, 23), "RH": (24, 25, 26, 27)}
X, Y, Z = np.eye(3)


class Beast:
    def __init__(self, sk):
        self.rest, self.parent, self.k = sk["rest"], sk["parents"], sk["rest"][2][1] / 1.36
        self.local = np.array([self.rest[i] - (self.rest[p] if p >= 0 else 0) for i, p in enumerate(self.parent)])
        self.sole = {l: np.array([self.rest[b[3]][0], 0, self.rest[b[3]][2] - 0.03 * self.k]) for l, b in LEGS.items()}

    def solve(self, root, bend, feet):
        """root is an offset, bend maps bone to a local rotation, feet maps leg to (sole position, hoof pitch, cannon pitch)."""
        L = np.repeat(np.eye(3)[None], 40, 0)
        for b, r in bend.items():
            L[b] = r
        G, P = np.zeros((40, 3, 3)), np.zeros((40, 3))
        for i, p in enumerate(self.parent):
            G[i] = L[i] if p < 0 else G[p] @ L[i]; P[i] = self.rest[0] + root if p < 0 else P[p] + G[p] @ self.local[i]
        for l, (a, b, c, d) in LEGS.items():
            if l not in feet:
                continue
            sole, hoof, cannon = feet[l]; Rh = axis_angle(X, hoof); fet = sole + Rh @ (self.rest[d] - self.sole[l]); top = self.rest[c] - self.rest[d]; Rc = axis_angle(X, cannon); knee = fet + Rc @ top
            hip = P[a]; l1, l2 = np.linalg.norm(self.local[b]), np.linalg.norm(self.local[c]); v = knee - hip; D = np.linalg.norm(v); lim = (l1 + l2) * 0.995
            if D > lim:
                knee = hip + v / D * lim; fet = knee - unit(knee - fet) * np.linalg.norm(top); D = lim
            D = max(D, abs(l1 - l2) + 0.01); x = unit(v); k = (l1 * l1 + D * D - l2 * l2) / (2 * D); h = np.sqrt(max(l1 * l1 - k * k, 0)); pole = Z if l[1] == "F" else -Z; pole = unit(pole - x * (pole @ x)); mid = hip + x * k + pole * h
            G[a] = between(self.rest[b] - self.rest[a], mid - hip); G[b] = between(self.rest[c] - self.rest[b], knee - mid); G[c] = between(self.rest[d] - self.rest[c], fet - knee); G[d] = Rh
        out = np.array([G[i] if p < 0 else G[p].T @ G[i] for i, p in enumerate(self.parent)]); return np.concatenate([[quat(out[i]) for i in STORED], [[*root, 0]]])


def cycle(t, duty):
    """Foot phase to (how far along the stance or swing, is it swinging)."""
    t = t % 1; return (t / duty, False) if t < duty else ((t - duty) / (1 - duty), True)


def gait(B, seconds, stride, duty, phases, lift, bob, pitch, neck, tuck=1.0, reach=0.0, sway=0.0, flex=0.0):
    k, out = B.k, []
    for i in range(LOOP):
        t = i / LOOP; feet = {}
        for l, (ph) in phases.items():
            u, swing = cycle(t + ph, duty); span = stride * duty; front = l[1] == "F"; z0 = B.sole[l][2] + reach * (-1 if front else 1)
            if not swing:
                z = z0 - span / 2 + span * u; y = 0; hoof = -38 * smooth(0.82, 1, u) * (0.6 if front else 0.8); can = lerp(16, -26, u) if front else lerp(20, -20, u)
            else:
                e = u * u * (3 - 2 * u); z = z0 + span / 2 - span * e; y = lift * np.sin(np.pi * u ** 0.85) * (1 if front else 0.85); hoof = -38 * (1 - smooth(0, 0.2, u)) * 0.7 - 65 * np.sin(np.pi * np.clip(u * 1.25, 0, 1)) * tuck; can = (lerp(-26, 16, e) - 62 * np.sin(np.pi * u ** 0.8) * tuck) if front else (lerp(-20, 20, e) - 34 * np.sin(np.pi * u) * tuck)
            feet[l] = (np.array([B.sole[l][0] * (1 - 0.25 * min(1, stride / 5)), y, z]), hoof, can)
        w = 2 * np.pi * t; b1, p1, n1 = bob(t), pitch(t), neck(t); root = np.array([sway * np.sin(w), b1 * k, 0]); f = flex * np.sin(w + 0.6)
        bend = {0: axis_angle(X, p1 - f), 1: axis_angle(X, f), 2: axis_angle(X, f), 3: axis_angle(X, n1 * 0.5 - p1 * 0.6 - f), 4: axis_angle(X, n1 * 0.5), 5: axis_angle(X, -n1 * 0.7), 11: axis_angle(X, 12 + 16 * min(1, stride / 5) + 4 * np.sin(w)), 12: axis_angle(X, -6 + 5 * np.sin(w - 1)), 13: axis_angle(X, -8 + 6 * np.sin(w - 2)), 18: axis_angle(X, 4 * np.sin(w * 2)), 19: axis_angle(X, 4 * np.sin(w * 2 + 1))}
        out.append(B.solve(root, bend, feet))
    return out


def posed(B, seconds, fn, loop=False):
    n = LOOP if loop else int(seconds * FPS); return [B.solve(*fn(i / n if loop else i / (n - 1))) for i in range(n)]


def key(t, *ks):
    """Smooth keyframes for one number: (time, value), ..."""
    for (a, x), (b, y) in zip(ks, ks[1:]):
        if t <= b:
            return lerp(x, y, smooth(a, b, t))
    return ks[-1][1]


def stand(B):
    return {l: (B.sole[l].copy(), 0.0, 0.0) for l in LEGS}


def clips():
    out = []; s = lambda f, k=1, p=0: (lambda t: f * np.sin(2 * np.pi * (k * t + p)))
    def add(name, frames, sk, anim, seconds, loop=False, stride=0.0, **info):
        out.append(dict(name=name, frames=frames, skeleton=sk, anim=anim, seconds=seconds, loop=loop, stride=stride, layer="full", **info))
    H, D = Beast(HORSE), Beast(DOG)
    walk = dict(LH=0.0, LF=0.75, RH=0.5, RF=0.25); trot = dict(LH=0.0, RF=0.0, RH=0.5, LF=0.5); run = dict(LH=0.0, RH=0.88, LF=0.62, RF=0.5)
    add("horse_walk", gait(H, 1.15, 1.75, 0.62, walk, 0.13, s(0.012, 2), s(1.0, 2, 0.1), s(5, 2, 0.2), 0.75, sway=0.012), 1, "walk", 1.15, True, 1.75)
    add("horse_trot", gait(H, 0.72, 2.7, 0.42, trot, 0.2, s(0.035, 2, 0.05), s(0.6, 2), lambda t: 6 + 2 * np.sin(4 * np.pi * t), 1.0), 1, "run", 0.72, True, 2.7, mood="trot")
    add("horse_gallop", gait(H, 0.5, 5.4, 0.24, run, 0.34, s(0.06, 1, 0.35), s(5.5, 1, 0.12), lambda t: -14 + 9 * np.sin(2 * np.pi * t + 2.4), 1.15, 0.05, flex=4), 1, "mountedCharge", 0.5, True, 5.4)
    add("horse_gallop_b", gait(H, 0.53, 5.0, 0.26, dict(RH=0.0, LH=0.88, RF=0.62, LF=0.5), 0.31, s(0.055, 1, 0.35), s(5, 1, 0.12), lambda t: -10 + 9 * np.sin(2 * np.pi * t + 2.4), 1.1, 0.05, flex=4), 1, "mountedCharge", 0.53, True, 5.0)

    def idle(t):
        f = stand(H); f["RH"] = (H.sole["RH"] + [0, 0.02, -0.05], -34.0, -8.0); w = 2 * np.pi * t; n = -4 + 5 * np.sin(w) + 3 * np.sin(2 * w + 1)
        return np.array([0.012 * np.sin(w), -0.012, 0]), {3: axis_angle(X, n * 0.5) @ axis_angle(Y, 5 * np.sin(w + 1)), 4: axis_angle(X, n * 0.5) @ axis_angle(Y, 6 * np.sin(w + 0.6)), 5: axis_angle(X, -n * 0.4), 11: axis_angle(Z, 9 * np.sin(w * 2)), 12: axis_angle(Z, 14 * np.sin(w * 2 - 1)), 13: axis_angle(Z, 18 * np.sin(w * 2 - 2)), 18: axis_angle(X, 14 * np.sin(w * 3)), 19: axis_angle(X, -10 * np.sin(w * 2 + 1))}, f
    add("horse_idle", posed(H, 5.0, idle, True), 1, "idle", 5.0, True)

    def rear(t):
        up = key(t, (0, 0), (0.32, 48), (0.55, 52), (0.86, 0), (1, 0)); a = np.radians(up); f = {l: (H.sole[l] + [0, 0, 0.1 * up / 50], 0.0, -10.0 * up / 50) for l in ("LH", "RH")}; paw = np.sin(t * 24) * up / 50
        for l, sgn in (("LF", 1), ("RF", -1)):
            base = H.sole[l]; f[l] = (np.array([base[0], base[1] + 1.55 * np.sin(a) + 0.16 * paw * sgn, base[2] - 0.12 * np.sin(a) + 0.32 * (1 - np.cos(a))]), -70.0 * up / 50, -75.0 * up / 50 + 20 * paw * sgn)
        return np.array([0, -0.12 * up / 50, 0.16 * up / 50]), {0: axis_angle(X, up), 3: axis_angle(X, -up * 0.22), 4: axis_angle(X, -up * 0.2), 5: axis_angle(X, -up * 0.25), 11: axis_angle(X, -up * 0.4)}, f
    add("horse_rear", posed(H, 1.8, rear), 1, "stagger", 1.8)

    def fall(side):
        def f(t):
            drop = key(t, (0, 0), (0.3, 0.3), (0.62, 1), (0.72, 0.965), (0.82, 1), (1, 1)); roll = key(t, (0, 0), (0.25, 8), (0.62, 84), (0.74, 78), (0.86, 82), (1, 82)) * side; nose = key(t, (0, 0), (0.28, -16), (0.6, -4), (1, 0)); a = np.radians(roll); R = axis_angle(Z, roll); r = np.array([0.55 * np.sin(a) * -1, -0.94 * drop, -0.9 * smooth(0, 0.65, t)]); feet = {}
            for l, ph in (("LF", 0), ("RF", 0.4), ("LH", 0.7), ("RH", 0.2)):
                kick = np.sin(t * 17 + ph * 6) * 0.13 * (1 - smooth(0.6, 1, t)); curl = smooth(0.05, 0.5, t); q = H.sole[l] - H.rest[0]; q = R @ (q + [0, 0.32 * curl, (0.2 if l[1] == "F" else -0.18) * curl + kick]) + H.rest[0] + r; q[1] = max(q[1], 0.03); feet[l] = (q, -45.0 * curl, (-55.0 if l[1] == "F" else 25.0) * curl)
            return r, {0: R @ axis_angle(X, nose), 3: axis_angle(X, -20 * drop + nose), 4: axis_angle(X, -12 * drop), 5: axis_angle(X, 12 * drop), 11: axis_angle(X, 20)}, feet
        return f
    add("horse_death", posed(H, 1.5, fall(1)), 1, "death", 1.5, hold=True, way="left"); add("horse_death_b", posed(H, 1.6, fall(-1)), 1, "death", 1.6, hold=True, way="right")

    add("dog_walk", gait(D, 0.8, 0.85, 0.6, walk, 0.07, s(0.01, 2), s(1, 2), lambda t: -14 + 4 * np.sin(4 * np.pi * t), 0.7), 2, "walk", 0.8, True, 0.85)
    add("dog_run", gait(D, 0.4, 2.7, 0.24, run, 0.16, s(0.06, 1, 0.35), s(9, 1, 0.1), lambda t: -22 + 12 * np.sin(2 * np.pi * t + 2.4), 1.1, 0.03, flex=17), 2, "run", 0.4, True, 2.7)

    def dog_idle(t):
        w = 2 * np.pi * t; return np.array([0, -0.004 + 0.004 * np.sin(w * 4), 0]), {3: axis_angle(X, 3 * np.sin(w)), 4: axis_angle(Y, 18 * np.sin(w)), 5: axis_angle(X, 4 * np.sin(w * 4)) @ axis_angle(Y, 14 * np.sin(w + 0.4)), 11: axis_angle(Z, 14 * np.sin(w * 5)), 12: axis_angle(Z, 18 * np.sin(w * 5 - 0.8))}, stand(D)
    add("dog_idle", posed(D, 3.2, dog_idle, True), 2, "idle", 3.2, True)

    def growl(t):
        w = 2 * np.pi * t; f = stand(D); f["LF"] = (D.sole["LF"] + [0, 0, -0.08], 0.0, 8.0); return np.array([0, -0.075, -0.02 + 0.006 * np.sin(w * 6)]), {0: axis_angle(X, -7), 3: axis_angle(X, -32), 4: axis_angle(X, -10), 5: axis_angle(X, 36 + 1.5 * np.sin(w * 9)), 6: axis_angle(X, -13 - 4 * np.sin(w * 9)), 18: axis_angle(X, -45), 19: axis_angle(X, -45), 11: axis_angle(X, -20)}, f
    add("dog_growl", posed(D, 1.4, growl, True), 2, "brace", 1.4, True)

    def leap(t):
        y = key(t, (0, 0), (0.22, -0.13), (0.5, 0.52), (0.62, 0.55), (1, 0)); z = key(t, (0, 0), (0.22, 0.12), (0.55, -0.9), (1, -1.5)); p = key(t, (0, 0), (0.22, 6), (0.45, 30), (0.7, 4), (0.9, -14), (1, 0)); bite = key(t, (0, 0), (0.35, 0), (0.52, -34), (0.58, 0), (1, 0)); feet = {}; R = axis_angle(X, p)
        for l in LEGS:
            front = l[1] == "F"; q = D.rest[0] + np.array([0, y, z]) + R @ (D.sole[l] - D.rest[0] + [0, 0.12 * smooth(0.25, 0.45, t) * (1 - smooth(0.8, 1, t)), (-0.24 if front else 0.2) * smooth(0.25, 0.45, t) * (1 - smooth(0.75, 1, t))]); air = smooth(0.24, 0.4, t) * (1 - smooth(0.85, 1, t)); planted = D.sole[l] + [0, 0, 0 if t < 0.5 else -1.5]; q = lerp(planted, q, air); q[1] = max(q[1], 0); feet[l] = (q, -60.0 * air, (35.0 if front else -35.0) * air)
        return np.array([0, y, z]), {0: R, 3: axis_angle(X, -p * 0.4 - 6), 4: axis_angle(X, 6), 5: axis_angle(X, 8), 6: axis_angle(X, bite), 11: axis_angle(X, 20)}, feet
    for a in ("attackHigh", "attackLow", "thrust"):
        add("dog_leap" if a == "attackHigh" else f"dog_leap_{a}", posed(D, 0.85, leap), 2, a, 0.85, hit=0.54)

    def drop(t):
        roll = key(t, (0, 0), (0.55, 86), (0.7, 80), (1, 84)); R = axis_angle(Z, roll); a = np.radians(roll); r = np.array([-0.2 * np.sin(a), -0.47 * smooth(0, 0.55, t), -0.35 * smooth(0, 0.6, t)]); feet = {}
        for l in LEGS:
            q = D.rest[0] + r + R @ (D.sole[l] - D.rest[0] + [0, 0.1 * smooth(0, 0.5, t), (0.06 if l[1] == "F" else -0.05) + 0.06 * np.sin(t * 20 + ord(l[0])) * (1 - smooth(0.5, 1, t))]); q[1] = max(q[1], 0.015); feet[l] = (q, -30.0 * smooth(0, 0.5, t), 0.0)
        return r, {0: R, 3: axis_angle(X, -24 * smooth(0, 0.6, t)), 4: axis_angle(X, -10 * smooth(0, 0.6, t))}, feet
    add("dog_death", posed(D, 1.0, drop), 2, "death", 1.0, hold=True)
    return out
