"""Hands that really hold each weapon. Closes every finger on the weapon's own mesh until it touches, and stores the result for the game.

blender -b --factory-startup --python grips.py -- <folder of weapon meshes as json> <output json> [weapon...]
The meshes come from guns.mjs. Frame: the game's weapon frame, metres, y up, muzzle towards -z, origin in the right palm.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np  # noqa: E402
from mathutils import Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402

import base as B  # noqa: E402

unit = lambda v: v / max(np.linalg.norm(v), 1e-9)
FINGERS = {"index": "index", "mid": "mid", "ring": "ring", "pink": "pink"}
BF = B.FACES[B.FGROUPS == "body"]


def rot(axis, deg):
    x, y, z = unit(np.asarray(axis, float)); a = np.radians(deg); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def frame(d, n):
    x = unit(np.asarray(d, float)); y = np.asarray(n, float); y = unit(y - x * (y @ x)); return np.stack([x, y, np.cross(x, y)], 1)


def quat(m):
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(m[i, i] - m[j, j] - m[k, k] + 1, 1e-12)) * 2; q = [0, 0, 0, (m[k, j] - m[j, k]) / s]; q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s
    return [round(float(x), 5) for x in np.array(q) / np.linalg.norm(q)]


class Hand:
    """One hand as phalanges with their own points. Rest frame is the body's, moved so the wrist is the origin."""

    def __init__(self, S):
        J = {k: v - B.J["hand" + S] for k, v in B.J.items()}; self.S, self.J = S, J; self.sign = 1 if S == "R" else -1
        self.fist = unit(J["indexA" + S] - J["pinkA" + S]); self.fwd = unit((J["midA" + S] + J["ringA" + S]) / 2); self.back = unit(np.cross(self.fwd, self.fist)) * self.sign
        self.bones = ["hand" + S] + [f"{f}{p}{S}" for f in FINGERS for p in "ABC"] + ["thumb" + S, "thumb2" + S, "thumb3" + S]; W = B.WEIGHTS[:, [B.INDEX[b] for b in self.bones]]; body = np.unique(BF[BF >= 0]); keep = body[W[body].sum(1) > 0.55]; self.ids = keep; self.v = B.REF[keep] - B.J["hand" + S]; self.w = W[keep] / W[keep].sum(1, keepdims=True); self.own = self.w.argmax(1); back = np.full(len(B.REF), -1); back[keep] = np.arange(len(keep)); f = BF[(back[BF] >= 0).all(1)]; self.f = [[int(back[i]) for i in q] for q in f]
        mid_ = (J["thumb" + S] * 0.35 + J["thumb2" + S] * 0.15 + J["indexA" + S] * 0.5); near = np.linalg.norm(self.v - mid_, axis=1); self.web = np.argsort(near)[:14]
        # Which side of each phalanx is the pad.
        self.pad = (self.v - np.array([J[b] for b in self.bones])[self.own]) @ self.back < 0.001
        self.axis = {}
        for f in FINGERS:
            d = unit(J[f"{f}C{S}"] - J[f"{f}A{S}"]); self.axis[f] = unit(np.cross(d, self.back)) * 1.0
            # Positive angles close the hand.
            if (rot(self.axis[f], 30) @ d) @ self.back > d @ self.back:
                self.axis[f] = -self.axis[f]
        self.parent = {b: self.bones.index(b[:-2] + {"B": "A", "C": "B"}[b[-2]] + S) if b[-2] in "BC" else 0 for b in self.bones if b[:-2] in FINGERS}; self.parent |= {"thumb" + S: 0, "thumb2" + S: self.bones.index("thumb" + S), "thumb3" + S: self.bones.index("thumb2" + S)}

    def pose(self, L):
        """Global rotation and place of every bone from local rotations."""
        G, P = [np.eye(3)], [np.zeros(3)]
        for b in self.bones[1:]:
            i = self.parent[b]; o = self.J[b] - (self.J[self.bones[i]] if i else 0); G.append(G[i] @ L.get(b, np.eye(3))); P.append(P[i] + G[i] @ o)
        return np.array(G), np.array(P)

    def skin(self, L, R=np.eye(3), t=np.zeros(3), only=None):
        G, P = self.pose(L); v, w = (self.v, self.w) if only is None else (self.v[only], self.w[only]); at = np.array([self.J[b] for b in self.bones]); at[0] = 0; m = np.einsum("bij,vbj->vbi", G, v[:, None] - at[None]) + P[None]; return (m * w[:, :, None]).sum(1) @ R.T + t


class Solid:
    def __init__(self, parts):
        self.trees = [BVHTree.FromPolygons([tuple(p) for p in v], [list(map(int, q)) for q in f]) for v, f in parts]

    def depth(self, pts, far=0.03):
        """Distance to the surface, negative inside, at most `far`."""
        out = np.full(len(pts), far)
        for t in self.trees:
            for i, p in enumerate(pts):
                q, n, _, d = t.find_nearest(Vector(p), far)
                if q is None:
                    continue
                inside = (Vector(p) - q).dot(n) < 0 and d < 0.02
                out[i] = min(out[i], -d if inside else d)
        return out


OPEN, SKIN = 0.0004, 0.0012
LIMIT = {"A": 88, "B": 104, "C": 66}


def close(h, solid, R, t, L, which=("mid", "ring", "pink", "index"), start=0.0, tight=1.0):
    """Curls fingers until each phalanx touches. Whatever has not touched yet goes on closing."""
    L = dict(L)
    for f in which:
        a = {p: start * LIMIT[p] * 0.3 for p in "ABC"}; free = {"A", "B", "C"}; ids = {p: np.flatnonzero((h.own == h.bones.index(f"{f}{p}{h.S}")) & h.pad) for p in "ABC"}
        for p in ids:
            ids[p] = ids[p][:: max(1, len(ids[p]) // 14)]

        def put():
            for p in "ABC":
                L[f"{f}{p}{h.S}"] = rot(h.axis[f], a[p])
        put()
        for _ in range(60):
            if not free:
                break
            for p in list(free):
                a[p] = min(a[p] + LIMIT[p] / 34, LIMIT[p] * tight)
                if a[p] >= LIMIT[p] * tight:
                    free.discard(p)
            put()
            for p, below in (("A", "A"), ("B", "AB"), ("C", "ABC")):
                if len(ids[p]) and solid.depth(h.skin(L, R, t, ids[p])).min() < SKIN:
                    free -= set(below)
    return L


def thumb(h, solid, R, t, L, rng, want=None, tries=260, across_to=None):
    """Finds where the thumb lies best: pad on the surface, pointing along `want`."""
    S = h.S; d = unit(h.J["thumb3" + S] - h.J["thumb" + S]); ids = np.flatnonzero(np.isin(h.own, [h.bones.index(b + S) for b in ("thumb", "thumb2", "thumb3")])); tip = np.flatnonzero(h.own == h.bones.index("thumb3" + S)); ids = ids[:: max(1, len(ids) // 40)]; across = unit(np.cross(d, h.back)); best = None
    for i in range(tries):
        a, b, c, e = (0, 0, 10, 10) if i == 0 else (rng.uniform(-60, 95), rng.uniform(-60, 60), rng.uniform(-8, 45), rng.uniform(-5, 60)) if best is None or i < tries * 0.6 else tuple(np.array(best[2]) + rng.normal(0, 7, 4)); M = {**L, "thumb" + S: rot(h.fist, -a * h.sign) @ rot(h.fwd, b * h.sign), "thumb2" + S: rot(across, c), "thumb3" + S: rot(across, e)}
        q = solid.depth(h.skin(M, R, t, ids)); u = solid.depth(h.skin(M, R, t, tip[::4])); G, P = h.pose(M); w = R @ (G[h.bones.index("thumb3" + S)] @ d); s = np.exp(-(np.clip(u, 0, None).min() / 0.004) ** 2) * 2 + (q < 0.004).mean() * 1.6 - np.clip(-q - 0.0015, 0, None).sum() * 260 - (abs(a) + abs(b)) * 0.002 - (0 if across_to is None else 90 * max(0, float(((R @ np.zeros(3)) + h.skin(M, R, t, tip[::4]).mean(0)) @ across_to) + 0.006)) + (0 if want is None else 1.1 * (w @ unit(np.asarray(want, float))))
        if best is None or s > best[0]:
            best = (s, M, (a, b, c, e))
    return best[1]


def score(h, solid, R, t, L, prior, web):
    ids = np.arange(0, len(h.v), 3); d = solid.depth(h.skin(L, R, t, ids)); pad = h.pad[ids]; turn = np.degrees(np.arccos(np.clip((np.trace(prior.T @ R) - 1) / 2, -1, 1))); s = (np.abs(d[pad]) < 0.0035).mean() * 7 - np.clip(-d - 0.002, 0, None).sum() * 70 - turn * 0.018
    if web:
        # The fold between thumb and forefinger sits against the back of the grip.
        s += 3.2 * np.exp(-(max(solid.depth(h.skin(L, R, t, h.web)).min(), 0) / 0.006) ** 2)
    return s


def settle(h, solid, R0, centre, rng, tries=90, which=("mid", "ring", "pink", "index"), spread=14, slide=0.010, web=False, room=0.016, spot=None, hold=5):
    """Tries changes of the hand around a sensible hold, then smaller ones around the best, and keeps the one with most skin on the weapon."""
    grip = lambda R: centre - R @ (h.fwd * 0.076 - h.back * room); best = None; palm = np.flatnonzero((h.own == 0) & h.pad); palm = palm[:: max(1, len(palm) // 40)]
    for i in range(tries):
        late = i > tries * 0.5; k = 1.0 if not late else 0.35
        if i == 0:
            R, t = R0, grip(R0)
        elif late:
            R = rot(rng.normal(size=3), rng.normal(0, spread * k)) @ best[1]; t = best[2] + rng.normal(0, slide * k, 3)
        else:
            R = rot(rng.normal(size=3), rng.normal(0, spread)) @ R0; t = grip(R) + rng.normal(0, slide, 3)
        n = R @ h.back; t = t + n * 0.05
        # Bring the palm in from outside until it touches.
        for _ in range(70):
            if solid.depth(h.skin({}, R, t, palm), 0.06).min() < OPEN:
                break
            t = t - n * 0.0015
        L = close(h, solid, R, t, {}, which); s = score(h, solid, R, t, L, R0, web) - np.linalg.norm(t - grip(R)) * hold
        if spot is not None:
            # The forefinger must reach the trigger half bent.
            far = np.linalg.norm(R @ h.J["indexA" + h.S] + t - spot); s -= max(0, far - 0.082) * 55 + max(0, 0.055 - far) * 55
        if best is None or s > best[0]:
            best = (s, R, t, L)
    return best


def trigger(h, solid, R, t, L, spot, rng):
    """The index finger's pad on the trigger."""
    S = h.S; tip = np.flatnonzero((h.own == h.bones.index("indexC" + S)) & h.pad); ax = h.axis["index"]; best = None; others = np.flatnonzero(np.isin(h.own, [h.bones.index(f"index{p}{S}") for p in "ABC"]))[::3]
    for i in range(760):
        a, b, c, s = (rng.uniform(0, 75), rng.uniform(5, 90), rng.uniform(5, 55), rng.uniform(-16, 16)) if i < 400 else np.array(best[3]) + rng.normal(0, 5, 4); M = {**L, "indexA" + S: rot(h.back, s) @ rot(ax, a), "indexB" + S: rot(ax, b), "indexC" + S: rot(ax, c)}; p = h.skin(M, R, t, tip); near = np.linalg.norm(p.mean(0) - spot); q = -near * 90 - abs(s) * 0.004
        if best is None or q > best[0] - 0.4:
            q -= np.clip(-solid.depth(h.skin(M, R, t, others)) - 0.002, 0, None).sum() * 45
        if best is None or q > best[0]:
            best = (q, M, near, (a, b, c, s))
    return best[1], best[2]


def main():
    args = sys.argv[sys.argv.index("--") + 1:]; folder, out = Path(args[0]), Path(args[1]); sockets = json.load(open(B.ROOT / "src/client/combat/sockets.json")); names = args[2:] or list(sockets); result = json.load(open(out)) if out.exists() else {}
    right, left = Hand("R"), Hand("L")
    for name in names:
        g = json.load(open(folder / f"{name}.json")); rng = np.random.default_rng(5); parts = {k[:-2]: (np.array(p["v"]), p["t"]) for k, p in g["parts"].items() if k.endswith("_2" if name == "beltFed" and k.startswith("belt_") else "_1") and "glass" not in k and not k.startswith(("shell", "bolt_") if name != "huntingRifle" else ("shell",))}; whole = Solid(parts.values()); frame_ = Solid([p for k, p in parts.items() if k != "trigger"]); long, short, hand = kind(name)
        k = SLOPE.get(name, 0); fist, fwd = ((0, 0, -1), (-0.55, -0.35, 0.05)) if hand else ((-0.04, 0.95 - 0.42 * k, -0.3 - 0.55 * k), (-0.42, -0.12 - 0.5 * k, -1)); R0 = frame(fist, fwd) @ frame(right.fist, right.fwd).T; three = ("mid", "ring", "pink") if "trigger" in parts else ("mid", "ring", "pink", "index")
        spot = None
        if "trigger" in parts:
            v = parts["trigger"][0]; low = v[v[:, 1] < np.percentile(v[:, 1], 45)]; spot = np.array([0.0, low[:, 1].mean(), low[:, 2].min() - 0.006])
        s, R, t, L = settle(right, frame_, R0, np.zeros(3), rng, which=three, web=not hand, room=0.016 if hand else 0.027, spot=spot, hold=14); L = thumb(right, frame_, R, t, L, rng, want=(-0.1, 0.05, -1) if not hand else None, across_to=None if hand else np.array([1.0, 0, 0])); entry = {}
        if "trigger" in parts:
            on, near = trigger(right, frame_, R, t, L, spot, rng); rest = {**L, "indexAR": rot(right.back, -7) @ rot(right.axis["index"], 14), "indexBR": rot(right.axis["index"], 12), "indexCR": rot(right.axis["index"], 8)}; entry["trigger"] = {b: quat(on[b]) for b in ("indexAR", "indexBR", "indexCR")}; L = rest; print(f"{name}: trigger pad {near * 1000:.1f} mm from the trigger")
        entry["main"] = dict(q=quat(R), p=[round(float(x), 5) for x in t], fingers={b: quat(L[b]) for b in right.bones[1:] if b in L})
        rest = g["sockets"].get("left")
        if rest and name not in ("grenade", "dynamite", "knife"):
            c = np.array(rest); taken = whole
            if short:
                # Second hand over the first: fingers wrap its fingers, thumbs lie one above the other along the frame.
                mine = right.skin(L, R, t); taken = Solid([*parts.values(), (mine, right.f)]); R1 = frame((0.05, 0.86, -0.5), (0.62, -0.22, -0.74)) @ frame(left.fist, left.fwd).T; c = np.array([-0.006, -0.018, -0.030]); s2, R2, t2, L2 = settle(left, taken, R1, c, rng, spread=10, slide=0.008); L2 = thumb(left, taken, R2, t2, L2, rng, want=(0, 0.05, -1))
            elif hand:
                R1 = frame((0, 0, -1), (0.4, -0.75, 0.0)) @ frame(left.fist, left.fwd).T; s2, R2, t2, L2 = settle(left, whole, R1, c, rng); L2 = thumb(left, whole, R2, t2, L2, rng)
            else:
                v = np.concatenate([p[0] for p in parts.values()]); near = v[np.abs(v[:, 2] - c[2]) < 0.045]; low_ = near[near[:, 1] < c[1] + 0.05]; near = low_ if len(low_) > 8 else near if len(near) > 8 else v[np.argsort(np.abs(v[:, 2] - c[2]))[:60]]; tall = min(near[:, 1].max(), near[:, 1].min() + 0.075) - near[:, 1].min(); c = np.array([0, near[:, 1].min() + tall * 0.45, c[2]]); holds = []
                # Under a slim fore-end the fingers go round. Under a deep one the palm carries it and they go up the side.
                for fwd_ in ((0.85, 0.42, -0.35), (0.70, 0.70, -0.25), (0.95, 0.15, -0.30)):
                    holds.append(settle(left, whole, frame((-0.10, 0.10, -1), fwd_) @ frame(left.fist, left.fwd).T, c, rng, room=max(0.014, tall * 0.42), tries=70, spread=11))
                s2, R2, t2, L2 = max(holds, key=lambda q: q[0]); L2 = thumb(left, whole, R2, t2, L2, rng, want=(0.05, 0.45, -0.9))
            entry["support"] = dict(q=quat(R2), p=[round(float(x), 5) for x in t2], fingers={b: quat(L2[b]) for b in left.bones[1:] if b in L2}); touch = np.abs(taken.depth(left.skin(L2, R2, t2)))
            print(f"{name}: support score {s2:.2f}, skin within 3 mm {int((touch < 0.003).sum())} of {len(left.v)} points")
        touch = whole.depth(right.skin(L, R, t)); print(f"{name}: main score {s:.2f}, skin within 3 mm {int((np.abs(touch) < 0.003).sum())}, deepest {touch.min() * 1000:.1f} mm"); result[name] = entry; json.dump(result, open(out, "w"))


SLOPE = {"revolver": 0.15, "pumpShotgun": 0.75, "doubleBarrel": 1, "autoShotgun": 0.1, "huntingRifle": 0.8, "leverAction": 1, "carbine": 0.05, "battleRifle": 0.05, "fiftyCal": 0.1, "beltFed": 0.05, "grenadeLauncher": 0.3, "crossbow": 0.3}


def kind(name):
    short = name in ("pistol", "revolver"); hand = name in ("knife", "grenade", "dynamite", "propane", "firework", "poleaxe"); return not short and not hand, short, hand


main()
