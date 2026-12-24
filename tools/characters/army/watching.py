"""Men who watch roofs and windows, so that a player who lives up there sees that they have learnt.

Each has to be told from the others at 40 m, by outline alone:
spot    head far back, one hand (or the shield) over the eyes, the body turning slowly along the roofs
point   one straight arm at the roof, then the head round to the man beside him, then at the roof again
"""
from reactions import KIT

STANCE = dict(root=(0, -0.03, 0.02), hips=(-8, 0, 0), lf=(-0.17, -0.1, 12, 0, 0), rf=(0.17, 0.12, -26, 0, 0))
SHADE = dict(lp=(-0.1, 0.27, -0.2), ld=(0.95, 0.25, -0.1), lg=0.02, le=(-0.95, 0.1, -0.2))
ARM = dict(lp=(-0.2, 0.36, -0.5), ld=(-0.05, 0.62, -0.78), lg=0.2, le=(-0.8, -0.4, 0))
ROOF = dict(sc=(-0.1, 0.27, -0.27), sf=(-0.1, 0.62, -0.78), le=(-0.95, 0.1, 0))
LOW = dict(sc=(-0.3, -0.2, -0.2), sf=(-0.7, 0, -0.7), le=(-0.85, -0.5, 0.2))
AIM = dict(rp=(0.2, 0.36, -0.44), rd=(0.0, 0.66, -0.75), re=(0.9, -0.3, 0))


def clips(keyed, guard):
    for cls, (left, _, rest) in KIT.items():
        tag = f"_{cls}" if cls else ""; info = dict(layer="full", **({"cls": cls} if cls else {})); G = {k: v for k, v in {**guard, **rest, **STANCE}.items() if k != "slide"}
        shield = left == "shield"
        # Whoever holds a shaft or a gun lets go with the left hand. A key without `slide` means that.
        hold = {} if shield or "slide" not in rest else dict(rp=rest["rp"])
        s0 = {**G, "spine": (-14, -9, 0), "head": (-20, -28, 0), **hold, **(ROOF if shield else SHADE)}
        keyed(f"spot{tag}", 5.2, [(0, s0), (0.3, dict(spine=(6, -10, 0), head=(4, -32, 3)), "s"), (0.44, {}, "lin"), (0.74, dict(spine=(20, -8, 0), head=(26, -26, -3)), "s"), (0.84, {}, "lin"), (1, s0, "s")], left, True, 0.7, frames=52, beats=2, anim="spot", **info)
        arm = {**LOW, **AIM} if shield else {**hold, **ARM}
        up = dict(arm); key = "rp" if shield else "lp"; up[key] = (arm[key][0], arm[key][1] + 0.05, arm[key][2] - 0.04)
        p0 = {**G, "root": (0, -0.05, -0.05), "spine": (8 if shield else -8, -6, 0), "head": (0, -20, 0), **arm}
        keyed(f"point{tag}", 2.6, [(0, p0), (0.12, up, "in"), (0.24, {**arm}, "s"), (0.4, dict(spine=(2, 0, 0), head=(58, 2, 0)), "s"), (0.64, {}, "lin"), (0.78, dict(spine=(8 if shield else -8, -8, 0), head=(0, -24, 0), **up), "s"), (1, p0, "s")], left, True, 0.8, frames=42, beats=1, anim="point", **info)
