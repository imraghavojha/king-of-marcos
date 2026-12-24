"""One body per person: sex, age, build and face from the CC0 sliders, brought onto the players' skeleton.

The players share one male body. Here every person gets a trunk, limbs and head of their own, while every joint stays where the clips and the
garments expect it. Proportions (height, shoulders, head, hands) are bone scales in the game, see cast.py.
Import this before anything that makes clothes; call set_body() before the first garment.
"""
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
os.environ.setdefault("ARMY_CACHE", "/tmp/army/cache")
os.environ["PLAYERS_WORK"] = os.environ.get("PEOPLE_WORK", "/tmp/people")
sys.path[:0] = [str(HERE), str(HERE.parent / "players"), str(HERE.parent / "army")]
import numpy as np  # noqa: E402

import base as B  # noqa: E402

REF0 = B.REF.copy()  # the players' body, which every mask on a face is written for
TRUNK = ["pelvis", "spine1", "spine2", "chest", "neck", "clavL", "clavR"]
LIMBS = [("upperarm", "forearm"), ("forearm", "hand"), ("thigh", "calf"), ("calf", "foot")]


def macro(sex="f", age=30, muscle=0.5, weight=0.5, race=(1, 1, 1), cup=0.5, firm=0.5, belly=0.0):
    """Everything the large sliders do. age in years, 18 to 80. weight 0 thin, 0.5 average, 1 heavy, up to 1.6 very heavy. race is (caucasian, african, asian)."""
    out = np.zeros_like(B.BASE); old = float(np.clip((age - 25) / 65, 0, 1)); s = "female" if sex == "f" else "male"
    three = lambda x, a, b, c: {a: max(0, 1 - 2 * x), b: 1 - abs(2 * x - 1), c: max(0, 2 * x - 1)}
    m, w, c = three(muscle, "minmuscle", "averagemuscle", "maxmuscle"), three(weight, "minweight", "averageweight", "maxweight"), three(cup, "mincup", "averagecup", "maxcup"); fi = three(firm, "minfirmness", "averagefirmness", "maxfirmness")
    # Below 18 the sliders for a child take over, 10 years old at their full strength, and below that a little of the smallest.
    ages = [("young", 1 - old), ("old", old)] if age >= 18 else [("young", max(0, (age - 10) / 8)), ("child", 1 - abs(np.clip((age - 10) / 8, 0, 1)) - max(0, (10 - age) / 9)), ("baby", max(0, (10 - age) / 9))]
    for ag, b in ages:
        if b < 1e-3:
            continue
        for r, k in zip(("caucasian", "african", "asian"), race):
            if k:
                out += b * k / sum(race) * B.target(f"macrodetails/{r}-{s}-{ag}")
        for mm, km in m.items():
            for ww, kw in w.items():
                k = b * km * kw
                if abs(k) < 1e-3:
                    continue
                out += k * B.target(f"macrodetails/universal-{s}-{ag}-{mm}-{ww}")
                if sex == "f":
                    for cc, kc in c.items():
                        for ff, kf in fi.items():
                            name = f"breast/female-{ag}-{mm}-{ww}-{cc}-{ff}"
                            if abs(k * kc * kf) > 1e-3 and (B.DATA / "targets" / f"{name}.target.gz").exists():
                                out += k * kc * kf * B.target(name)
    return out + belly * B.target("stomach/stomach-pregnant-incr")


def _turn(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + k + k @ k / (1 + c)


def fitted(P):
    """A body of any proportions laid on the shared joints. Limbs turn and stretch along their bones, the trunk keeps its depth and width."""
    P = B.to_world(P.copy()); A, R = B.joints(P), B.J; k = (R["neck"][1] - R["pelvis"][1]) / (A["neck"][1] - A["pelvis"][1]); W = B.WEIGHTS
    line = ["pelvis", "spine1", "spine2", "chest", "neck", "head"]; ya, yr = (np.array([j[n][1] for n in line]) for j in (A, R)); za, zr = (np.array([j[n][2] for n in line]) for j in (A, R))
    ya = np.concatenate([[ya[0] - 1], ya, [ya[-1] + 1]]); yr = np.concatenate([[yr[0] - k], yr, [yr[-1] + k]]); za, zr = (np.concatenate([[z[0]], z, [z[-1]]]) for z in (za, zr))
    y = np.interp(P[:, 1], ya, yr); trunk = np.stack([P[:, 0] * k, y, (P[:, 2] - np.interp(P[:, 1], ya, za)) * k + np.interp(y, yr, zr)], 1)
    out = np.zeros_like(P); total = np.zeros(len(P)); index = B.INDEX

    def give(names, q):
        w = W[:, [index[n] for n in names if n in index]].sum(1); out[:] += q * w[:, None]; total[:] += w
    give(TRUNK, trunk)
    for S in "LR":
        for a, b in LIMBS:
            a0, a1, r0, r1 = A[a + S], A[b + S], R[a + S], R[b + S]; d = a1 - a0; L = np.linalg.norm(d); d = d / L; T = _turn(d, r1 - r0); v = P - a0; along = v @ d; stretch = np.linalg.norm(r1 - r0) / L
            q = (d * (along * stretch)[:, None] + (v - np.outer(along, d)) * k) @ T.T + r0; give({"upperarm": ["upperarm" + S, "rootarm" + S], "forearm": ["forearm" + S, "twist" + S]}.get(a, [a + S]), q)
    # Hands and feet stay those the clips, the gloves and the shoes were made for. The game makes them smaller. The head comes with the face.
    rest = np.clip(1 - total, 0, 1)[:, None]; return out + REF0 * rest + (0 if total.max() <= 1.001 else 0)


NOW = {}


def set_body(p):
    """Puts this person's body under everything that is sewn from now on."""
    import cloth
    import head
    import kitlib
    body = {k: p[k] for k in ("sex", "age", "muscle", "weight", "race", "cup", "firm", "belly") if k in p}; full = B.BASE + macro(**body); S = fitted(full)
    lo = B.WEIGHTS.sum(1) < 0.5; S[lo] = np.where(np.isfinite(S[lo]), S[lo], REF0[lo]); NOW.update(full=full, S=S, p=p)
    for m in (B, kitlib, cloth, head):
        m.REF = S
    kitlib.BODY_BVH = cloth.BODY_BVH = kitlib.make_bvh(S, kitlib._bf); kitlib._env = None; kitlib._bvhs.clear()
    cloth.remember = lambda *a, **k: None  # folds that follow a bent arm are for the four who fill the screen all game
    B.head_shape = head_shape


def head_shape(cfg):
    """This person's head on this person's neck and shoulders, in MakeHuman units. Same contract as base.head_shape."""
    p, S = NOW["p"], NOW["S"]; ref = np.stack([-S[:, 0], S[:, 1] + B.FLOOR, -S[:, 2]], 1) / B.SCALE; full = NOW["full"] + B.sliders(cfg.get("face", {})); b = B.ids("body")
    size = lambda v: v[b][:, 1].max() - B.cube(v, "joint-neck")[1]
    k = size(B._ref) / size(full) * cfg.get("head", 1.0); at = B.cube(B._ref, "joint-head"); moved = (full - B.cube(full, "joint-head")) * k + at; neck = B.WEIGHTS[:, [B.INDEX["neck"], B.INDEX["head"]]].sum(1); y0 = B.cube(B._ref, "joint-neck")[1]
    t = np.clip((B._ref[:, 1] - (y0 - 0.25)) / 0.7, 0, 1); t = (t * t * (3 - 2 * t))[:, None]; t = np.where((neck > 0.02)[:, None] | (np.arange(len(ref)) >= 13380)[:, None], t, 0); return ref * (1 - t) + moved * t, t * k
