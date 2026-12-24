"""Measures the clips of gestures.py. ARMY_CACHE=<cache> python gestures_check.py [names...]   Nothing is drawn. Ends with 1 if a number is out of bounds.

grip    how far a hand is from where it is wanted. An arm that is too short shows here
under   how deep the lowest foot, knee or hand is below the ground, and `off` how far the lowest point is above it
slide   how far a foot that stands moves over the ground
jump    the fastest joint in degrees per frame of 1/30 s, and the seam of a loop measured the same way
"""
import sys

import numpy as np

import gestures as G
import motion as M
from rig import FIST, GRIP, INDEX

G.clips(); want = sys.argv[1:]; bad = []; C = {c["name"]: c for c in M.CLIPS}
grip = lambda p, S: p.positions()[INDEX["hand" + S]] + p.G[INDEX["hand" + S]] @ GRIP[S]
fist = lambda p, S: p.G[INDEX["hand" + S]] @ FIST[S]
WET, OVER = ("life_swim", "life_float"), ("life_ledge", "life_ledge_b", "life_slung", "life_upLedge")


def need(ok, name, text):
    if not ok:
        bad.append(f"{name}: {text}")


def turned(a, b):
    La, Lb = a.local(), b.local(); return np.degrees([np.arccos(np.clip((np.trace(x.T @ y) - 1) / 2, -1, 1)) for x, y in zip(La, Lb)])


for name, c in C.items():
    if want and not any(w in name for w in want):
        continue
    P = c["poses"]; per = c["seconds"] * 30 / (len(P) if c["loop"] else len(P) - 1); pairs = list(zip(P, P[1:])) + ([(P[-1], P[0])] if c["loop"] else [])
    jumps = np.array([turned(a, b) / per for a, b in pairs]); seam = jumps[-1].max() if c["loop"] else 0; j = np.unravel_index(jumps.argmax(), jumps.shape); X = np.array([p.positions() for p in P])
    low = np.min([X[:, INDEX[n], 1] - r for n, r in G.THICK.items()], 0); who = min(G.THICK, key=lambda n: (X[:, INDEX[n], 1] - G.THICK[n]).min())
    slide = 0
    for S in "LR":
        t = X[:, INDEX["toe" + S]].copy(); a = X[:, INDEX["foot" + S]].copy()
        if name == "life_back":
            t[:, 2] += [G.gone(i / (len(P) - 1)) for i in range(len(P))]
        for i in range(len(P) - 1):
            if t[i, 1] < 0.012 and t[i + 1, 1] < 0.012 and a[i, 1] < 0.09 and a[i + 1, 1] < 0.09:
                slide = max(slide, np.linalg.norm((t[i + 1] - t[i])[[0, 2]]) / per)
    off = {S: [np.linalg.norm(grip(p, S) - p.want[S]) for p in P] for S in "RL"}; miss = {S: max(v) for S, v in off.items()}; need(max(miss.values()) < 0.02, name, f"a hand misses by {miss['R'] * 100:.1f} (right), {miss['L'] * 100:.1f} cm (left) at {np.argmax(off['R']) / len(P):.2f}, {np.argmax(off['L']) / len(P):.2f}")
    near = {S: np.linalg.norm(X[:, INDEX['hand' + S]] - X[:, INDEX['upperarm' + S]], axis=1) for S in "RL"}; need(min(v.min() for v in near.values()) > 0.13, name, f"a wrist {near['R'].min() * 100:.0f} (right), {near['L'].min() * 100:.0f} cm (left) from its own shoulder")
    print(f"{name:18s} {len(P):4d} frames {c['seconds']:5.2f} s  under {max(0, -low.min()) * 100:5.1f} cm ({who})  off {max(0, low.max()) * 100:5.1f} cm  slide {slide * 1000:5.1f} mm  grip {max(miss.values()) * 100:4.1f} cm  jump {jumps.max():5.1f} ({[*INDEX][j[1]]} at {j[0] / len(P):.2f}) seam {seam:4.1f}")
    if c["layer"] == "full" and name not in WET + OVER:
        need(low.min() > -0.045, name, f"{low.min() * 100:.1f} cm in the ground ({who})"); need(low.max() < 0.05, name, f"hangs {low.max() * 100:.1f} cm in the air"); need(slide < 0.005, name, f"a foot slides {slide * 1000:.1f} mm in a frame")
    need(jumps.max() < (34 if name == "life_back" else 26), name, f"{[*INDEX][j[1]]} turns {jumps.max():.0f} degrees in a frame at {j[0] / len(P):.2f}")
    if c["loop"]:
        need(seam <= np.sort(jumps.max(1))[-2] + 0.5, name, "the seam of the loop shows")

R = lambda n: np.array([grip(p, "R") for p in C[n]["poses"]]); L = lambda n: np.array([grip(p, "L") for p in C[n]["poses"]])
if not want:
    print("\nhands")
    # Things in two hands may not stretch.
    for n, what, most in (("life_sweep", "broom", 0.012), ("life_saw", "handle of the saw", 0.012), ("life_sawn", "handle of the saw", 0.012), ("arms_tray", "tray", 0.012), ("arms_shield", "shield", 0.012), ("arms_parcel", "parcel", 0.012)):
        d = np.linalg.norm(R(n) - L(n), axis=1); print(f"{n}: the {what} is {d.mean():.3f} m between the hands, {np.ptp(d) * 1000:.1f} mm more or less"); need(np.ptp(d) < most, n, "the " + what + " stretches")
    # The bristles: on the ground while they push, off it on the way back.
    r, l = R("life_sweep"), L("life_sweep"); u = (l - r) / np.linalg.norm(l - r, axis=1)[:, None]; b = r - u * G.BROOM[1]; v = np.roll(b, -1, 0) - b; push = v[:, 0] < -0.012; print(f"bristles while pushing {b[push, 1].min() * 100:.1f} to {b[push, 1].max() * 100:.1f} cm, on the way back up to {b[~push, 1].max() * 100:.1f} cm, {np.ptp(b[:, 0]):.2f} m wide")
    need(b[push, 1].max() < 0.045 and b[:, 1].min() > -0.01, "life_sweep", "bristles off the ground")
    # Two at the saw: the blade between the handles keeps its length, and stays level.
    a, z = (R("life_saw") + L("life_saw")) / 2, (R("life_sawn") + L("life_sawn")) / 2; blade = G.APART + a[:, 2] + z[:, 2]; print(f"blade {blade.min():.3f} to {blade.max():.3f} m, stroke {np.ptp(a[:, 2]):.2f} m, {60 / C['life_saw']['seconds']:.0f} strokes to and fro in a minute, height {a[:, 1].min():.2f} to {a[:, 1].max():.2f}")
    need(np.ptp(blade) < 0.02, "life_saw", "the blade stretches"); need(np.ptp(a[:, 1]) < 0.02, "life_saw", "the blade goes up and down")
    # The face of the hammer meets the nail, and meets it fast.
    H = C["life_hammer"]; head = np.array([grip(p, "R") + fist(p, "R") * G.HANDLE for p in H["poses"]]); d = np.linalg.norm(head - G.NAIL, axis=1); n = len(d); hits = [i for i in range(n) if d[i] < 0.04 and d[i] <= d[i - 1] and d[i] < d[(i + 1) % n]]; speed = [float(np.linalg.norm(head[i] - head[i - 1])) * n / H["seconds"] for i in hits]
    print(f"hammer: {len(hits)} blows at {[round(i / n * H['seconds'], 2) for i in hits]} s, {[round(float(d[i]) * 100, 1) for i in hits]} cm from the nail, {[round(v, 1) for v in speed]} m/s"); need(len(hits) == 6 and max(speed[2:]) > 2.0, "life_hammer", "does not strike")
    left = np.linalg.norm(L("life_hammer") - head, axis=1); print(f"the other hand is never closer than {left.min() * 100:.1f} cm to the hammer"); need(left.min() > 0.045, "life_hammer", "strikes his own fingers")
    # The mug at the mouth.
    D = C["life_drink"]; mouth = np.array([p.positions()[INDEX["head"]] + p.G[INDEX["head"]] @ np.array([0, -0.02, -0.105]) for p in D["poses"]]); rim = np.array([grip(p, "R") + fist(p, "R") * 0.05 for p in D["poses"]]); d = np.linalg.norm(rim - mouth, axis=1); n = len(d); at = [i / n for i in range(n) if d[i] < 0.14]; print(f"mug: rim {d.min() * 100:.1f} cm beside the middle of the mouth, there from {at[0] * 9:.1f} to {at[-1] * 9:.1f} s" if at else f"mug never closer than {d.min() * 100:.1f} cm"); need(bool(at) and 1.0 < (at[-1] - at[0]) * 9 < 3.2, "life_drink", "does not drink")
    wipe = np.linalg.norm(L("life_drink") - mouth, axis=1); print(f"back of the hand {wipe.min() * 100:.1f} cm from the mouth"); need(wipe.min() < 0.13, "life_drink", "does not wipe his mouth")
    # Chalk: on one plane while it writes, off it between two strokes, and never through the door.
    c = R("life_chalk"); on = np.abs(c[:, 2] - G.DOOR) < 0.006; print(f"chalk: writes in {on.mean() * 100:.0f} % of the time, signs {np.ptp(c[on, 0]) * 100:.0f} cm wide and {np.ptp(c[on, 1]) * 100:.0f} high, at {c[on, 1].mean():.2f} m"); need(on.mean() > 0.25 and c[:, 2].min() > G.DOOR - 0.01, "life_chalk", "not on the door")
    # The laces: both hands at the boot all the time.
    foot = np.array([p.positions()[INDEX["footL"]] for p in C["life_laces"]["poses"]]) + [0, 0.06, -0.05]; d = [np.linalg.norm(q("life_laces") - foot, axis=1).max() for q in (R, L)]; print(f"laces: hands at most {d[0] * 100:.0f} and {d[1] * 100:.0f} cm from the knot"); need(max(d) < 0.32, "life_laces", "ties the air")
    # In the water: the mouth above it, the hips just below, on his back the face above it.
    for n, seconds in (("life_swim", 1.9), ("life_float", 6.4)):
        X = np.array([p.positions() for p in C[n]["poses"]]) - [0, G.SURFACE, 0]; m = np.array([p.positions()[INDEX["head"]] + p.G[INDEX["head"]] @ np.array([0, -0.02, -0.105]) for p in C[n]["poses"]])[:, 1] - G.SURFACE; print(f"{n}: mouth {m.min() * 100:.0f} to {m.max() * 100:.0f} cm above the water, hips {X[:, 0, 1].min() * 100:.0f} to {X[:, 0, 1].max() * 100:.0f}, chest {X[:, INDEX['chest'], 1].min() * 100:.0f} to {X[:, INDEX['chest'], 1].max() * 100:.0f}, highest toe {X[:, [INDEX['toeL'], INDEX['toeR']], 1].max() * 100:.0f}, highest hand {X[:, [INDEX['handL'], INDEX['handR']], 1].max() * 100:.0f}")
        need(m.max() > 0.04 and X[:, 0, 1].max() < 0.03 and X[:, 0, 1].min() > -0.35, n, "lies wrong in the water")
    # Everybody gets up from where he was, and ends on his feet.
    for n in G.UP:
        q = C["life_" + n]["poses"][-1]; need(abs(q.positions()[0][1] - 0.93) < 0.05, n, "does not end on his feet")
print("\n" + ("\n".join(bad) if bad else "all within bounds")); sys.exit(bool(bad))
