"""Measures the clips of water() in clips.py. python3 water_check.py   Needs data/army, no captures. Nothing is drawn. Ends with 1 if a number is out of bounds.

mouth and hands against the surface, what touches the ground, whether a hand gets where it is wanted, how fast a joint turns, and the seam of the loop.
"""
import os
import sys
from pathlib import Path

os.environ.setdefault("ARMY_CACHE", str(Path(__file__).resolve().parents[3] / "data/army")); sys.dont_write_bytecode = True
import clips as K  # noqa: E402
import numpy as np  # noqa: E402

import gestures as G  # noqa: E402
import motion as M  # noqa: E402
from rig import GRIP, INDEX  # noqa: E402

K.CLIPS.clear(); K.water(); bad = []; C = {c["name"]: (c["poses"] if c["poses"] is not None else M.bake(c["job"]), c["seconds"]) for c in K.CLIPS}
assert list(C) == ["swim", "afloat", "vest", "parcel"], list(C)
grip = lambda p, S: p.positions()[INDEX["hand" + S]] + p.G[INDEX["hand" + S]] @ GRIP[S]
MOUTH = np.array([0, 0.035, -0.095])


def need(ok, name, text):
    if not ok:
        bad.append(f"{name}: {text}")


for name, (P, seconds) in C.items():
    X = np.array([p.positions() for p in P]); turn = lambda a, b: max(np.degrees(np.arccos(np.clip((np.trace(x.T @ y) - 1) / 2, -1, 1))) for x, y in zip(a.local(), b.local())) / (seconds * 30 / len(P))
    jumps = [turn(a, b) for a, b in zip(P, P[1:] + P[:1])]; mouth = np.array([(p.positions()[INDEX["head"]] + p.G[INDEX["head"]] @ MOUTH)[1] for p in P]) - G.SURFACE; R = np.array([grip(p, "R") for p in P]); L = np.array([grip(p, "L") for p in P])
    low = np.min([X[:, INDEX[n], 1] - r for n, r in G.THICK.items()], 0); miss = max((np.linalg.norm(grip(p, S) - p.want[S]) for p in P if hasattr(p, "want") for S in "LR"), default=0)
    print(f"{name:8s}{len(P):4d} frames {seconds:4.1f} s  mouth {mouth.min() * 100:6.1f} to {mouth.max() * 100:6.1f} cm over the water  hands {min(R[:, 1].min(), L[:, 1].min()) - G.SURFACE:6.2f} to {max(R[:, 1].max(), L[:, 1].max()) - G.SURFACE:5.2f}  lowest point {low.min() * 100:6.1f} to {low.max() * 100:5.1f} cm  a hand misses by {miss * 100:3.1f} cm  jump {max(jumps):4.1f}, seam {jumps[-1]:4.1f} degrees a frame")
    need(max(jumps) < 26, name, "a joint turns too fast"); need(jumps[-1] <= np.sort(jumps)[-2] + 0.5, name, "the seam of the loop shows"); need(miss < 0.02, name, "a hand does not get there")
    if name in ("swim", "afloat"):
        need(mouth.min() > 0.02, name, "he swallows water"); need(low.min() > 0, name, "a foot is below his place")
    if name == "afloat":
        need(mouth.min() > 0.08 and mouth.max() < 0.3, name, "a jacket holds the mouth 8 to 30 cm over the water"); need(abs(np.r_[R[:, 1], L[:, 1]] - G.SURFACE).max() < 0.09, name, "the hands do not lie on the water"); ch = (X[:, INDEX["upperarmL"], 1] + X[:, INDEX["upperarmR"], 1]) / 2 - G.SURFACE; print(f"        shoulders {ch.min() * 100:.1f} to {ch.max() * 100:.1f} cm"); need(ch.min() > -0.08 and ch.max() < 0.04, name, "the shoulders are not at the surface")
    if name == "vest":
        need(low.min() > -0.02 and low.max() < 0.03, name, "he does not lie on the ground"); c = [min((X[i, INDEX[n], 1] - G.THICK[n]) for n in ("chest",)) for i in range(len(P))]; f = np.array([[p.positions()[INDEX["foot" + S]] for S in "LR"] for p in P]); print(f"        chest {min(c) * 100:.1f} to {max(c) * 100:.1f} cm over the ground, feet {f[:, :, 1].min() * 100:.1f} to {f[:, :, 1].max() * 100:.1f} cm, right hand from the breast bone {np.linalg.norm(R - X[:, INDEX['chest']], axis=1).mean() * 100:.0f} cm")
        need(0.03 < min(c) and max(c) < 0.13, name, "no room for the jacket under him")
    if name == "parcel":
        d = np.array([(p.G[0].T @ (L[i] - R[i])) for i, p in enumerate(P)]); print(f"        from the right hand to the left {np.round(d.mean(0), 3)}, {np.ptp(np.linalg.norm(d, axis=1)) * 100:.1f} cm more or less; left hand {np.round((L - X[:, 0]).mean(0), 3)} from the hips, right {np.round((R - X[:, 0]).mean(0), 3)}, rib side {np.round((X[:, INDEX['chest']] - X[:, 0]).mean(0), 3)}"); need(np.ptp(np.linalg.norm(d, axis=1)) < 0.03, name, "the parcel stretches")
        # Where src/client/stage/gestures.ts draws it: 10 by 26 by 34 cm, its lower edge at UNDER from the middle of the left fingers.
        low = (X[:, INDEX["fingAL"]] + X[:, INDEX["fingBL"]]) / 2 + [0.04, 0.005, 0.07]; box = lambda q: np.max(np.abs(q - low - [0, 0.13, 0]) - [0.05, 0.13, 0.17], axis=1) * 100
        for what, q, least, most in (("right hand", R, -1.5, 5), ("left elbow", X[:, INDEX["forearmL"]], 3, 14), ("middle of the left forearm", (X[:, INDEX["forearmL"]] + X[:, INDEX["handL"]]) / 2, 2, 9), ("ribs, 17 cm from the spine", X[:, INDEX["spine2"]] - [0.17, 0, 0], -2, 6), ("left thigh, 8 cm thick", X[:, INDEX["thighL"]] - [0.08, 0, 0], -3, 9)):
            e = box(q); print(f"        {what}: {e.min():.1f} to {e.max():.1f} cm outside of the parcel"); need(e.min() > least and e.max() < most, name, f"{what} and the parcel are not together")
for b in bad:
    print("BAD", b)
sys.exit(1 if bad else 0)
