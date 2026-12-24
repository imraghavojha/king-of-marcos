"""What a man does in the first second after something terrible: flinch, pray, shout, shove, grab, cower.

Each has to be told from the others at 40 m, by outline alone:
flinch  folds back and to one side, weapon or arm across the face        cower  a ball on the ground, arms over the head
pray    upright on both knees, still, weapon planted like a cross         shout  a wide X, chest out, weapon thrown up, then pointed
shove   a long low line, everything behind both hands                     grab   one arm stretched out, the weapon far behind
Numbers mean what they mean in motion.py: metres from the middle of the shoulders, -z is forward.
"""

KNEES = dict(root=(0, -0.45, 0.02), hips=(0, 2, 0), lf=(-0.13, 0.42, 3, 0.03, 62), rf=(0.13, 0.43, -3, 0.03, 62))
SQUAT = dict(root=(0.02, -0.47, 0.03), hips=(-16, 20, 0), lf=(-0.16, -0.12, 10, 0, 0), rf=(0.17, 0.16, -26, 0.05, 42))
LUNGE = dict(root=(0, -0.2, -0.3), lf=(-0.14, -0.56, 4, 0, 0), rf=(0.17, 0.36, -52, 0.03, 34))
BACK = dict(root=(0.04, -0.17, 0.14), hips=(-34, -4, 0), lf=(-0.13, -0.16, 8, 0, 0), rf=(0.22, 0.4, -50, 0, 0))
WIDE = dict(root=(0, -0.04, -0.02), hips=(-6, -4, 0), lf=(-0.24, -0.2, 14, 0, 0), rf=(0.24, 0.16, -30, 0, 0))

# class: (left hand mode, at rest, flinch, pray, shout up, shout point, shove back, shove out, grab back, grab reach, grab pull, cower)
_SH = dict(sc=(-0.09, -0.15, -0.43), sf=(-0.12, 0, -1), le=(-0.9, -0.5, 0.0))
_SHIELD = dict(
    flinch=dict(sc=(0.03, 0.1, -0.36), sf=(0.1, 0.25, -1), le=(-0.9, -0.1, 0.0)), pray=dict(sc=(-0.33, -0.4, -0.16), sf=(-0.8, 0.1, -0.7), le=(-0.8, -0.5, 0.3)),
    up=dict(sc=(-0.42, -0.02, -0.12), sf=(-0.7, 0.1, -0.7), le=(-0.8, -0.4, 0.3)), point=dict(sc=(-0.34, -0.1, -0.24), sf=(-0.5, 0, -1), le=(-0.8, -0.4, 0.3)),
    wind=dict(sc=(-0.03, -0.12, -0.3), sf=(0, 0, -1)), out=dict(sc=(0.03, -0.02, -0.6), sf=(0.02, 0.12, -1), le=(-0.8, -0.4, 0.1)),
    back=dict(sc=(-0.36, -0.12, -0.12), sf=(-0.8, 0, -0.6)), reach=dict(sc=(-0.4, -0.12, 0.02), sf=(-0.9, 0, -0.4)), pull=dict(sc=(-0.12, -0.12, -0.4), sf=(-0.2, 0, -1)),
    cower=dict(sc=(0.0, 0.13, -0.24), sf=(0, 0.75, -0.8), le=(-0.9, 0.0, 0.0)))
_FREE = dict(
    flinch=dict(lp=(-0.04, 0.17, -0.3), ld=(0.9, 0.5, 0.1), lg=0.15, le=(-0.9, 0.1, -0.1)), pray=dict(lp=(-0.035, -0.09, -0.31), ld=(0.35, 0.9, -0.2), lg=0.1, le=(-0.8, -0.8, 0)),
    up=dict(lp=(-0.44, 0.06, -0.08), ld=(-0.4, 0.8, -0.3), lg=0.1), point=dict(lp=(-0.09, 0.14, -0.23), ld=(0.35, 0.9, -0.2), lg=0.25, le=(-0.9, -0.3, 0)),
    wind=dict(lp=(-0.2, -0.16, -0.24), ld=(0.1, 0.95, -0.3), lg=0.0), out=dict(lp=(-0.14, 0.02, -0.63), ld=(0.1, 0.95, -0.3), lg=0.0, le=(-0.8, -0.5, 0)),
    back=dict(lp=(-0.22, -0.08, -0.3), ld=(0.2, 0.3, -0.9), lg=0.1), reach=dict(lp=(-0.02, 0.05, -0.68), ld=(0.5, 0.1, -0.85), lg=0.05, le=(-0.8, -0.4, 0)), pull=dict(lp=(-0.12, -0.16, -0.34), ld=(0.5, 0.2, -0.8), lg=1.0),
    cower=dict(lp=(-0.09, 0.15, -0.13), ld=(0.8, 0.2, 0.5), lg=0.1, le=(-0.9, 0.2, -0.3)))
_SWORD = dict(
    flinch=dict(rp=(0.33, 0.1, -0.2), rd=(-0.75, 0.62, 0.1), re=(0.9, -0.2, 0.1)), pray=dict(rp=(0.03, -0.12, -0.35), rd=(0, -1, -0.1), re=(0.8, -0.7, 0.1)),
    up=dict(rp=(0.32, 0.46, -0.06), rd=(0.2, 1, 0), re=(1, 0, 0.1)), point=dict(rp=(0.2, 0.16, -0.56), rd=(-0.04, 0.22, -1), re=(0.9, -0.4, 0)),
    wind=dict(rp=(0.34, -0.2, 0.1), rd=(0.1, 0.9, -0.3)), out=dict(rp=(0.3, -0.12, 0.12), rd=(0.2, 0.95, 0)),
    back=dict(rp=(0.36, -0.16, 0.16), rd=(0.2, 0.9, 0.3)), reach=dict(rp=(0.43, 0.02, 0.3), rd=(0.3, 0.8, 0.5), re=(1, -0.1, 0.4)), pull=dict(rp=(0.36, -0.1, 0.06), rd=(0.1, 0.9, -0.2)),
    cower=dict(rp=(0.14, 0.13, -0.14), rd=(-0.5, 0.3, 0.8), re=(0.9, 0.1, -0.3)))
_POLE = dict(  # two hands on the shaft, `slide` metres apart
    flinch=dict(rp=(0.3, -0.02, -0.27), rd=(-0.8, 0.6, -0.05), slide=0.5, le=(-0.9, 0.1, -0.1)), pray=dict(rp=(0.02, 0.0, -0.36), rd=(0, 1, 0.04), slide=0.1, le=(-0.8, -0.7, 0), re=(0.8, -0.7, 0)),
    up=dict(rp=(0.33, 0.24, -0.1), rd=(-0.45, 0.88, -0.05), slide=0.46, re=(1, -0.2, 0.1), le=(-0.9, 0.2, -0.2)), point=dict(rp=(0.29, -0.1, -0.12), rd=(-0.12, 0.26, -1), slide=0.46),
    wind=dict(rp=(0.33, -0.14, -0.2), rd=(-1, 0.04, 0), slide=0.62, le=(-0.8, -0.5, 0)), out=dict(rp=(0.33, 0.0, -0.52), rd=(-1, 0.03, 0), slide=0.66, le=(-0.7, -0.6, 0), re=(0.7, -0.6, 0)),
    back=dict(rp=(0.38, -0.2, 0.1), rd=(0.1, 0.75, 0.65)), reach=dict(rp=(0.43, -0.06, 0.24), rd=(0.2, 0.6, 0.77), re=(1, -0.2, 0.4)), pull=dict(rp=(0.38, -0.2, 0.04), rd=(0, 0.9, 0.3)),
    cower=dict(rp=(0.12, 0.0, -0.24), rd=(-0.55, 0.74, 0.38), slide=0.2, le=(-0.9, -0.2, -0.2)))
_SPEAR = {**_SWORD, **dict(flinch=dict(rp=(0.36, -0.1, 0.02), rd=(0.1, 0.98, 0.15)), pray=dict(rp=(0.12, 0.0, -0.33), rd=(0, 1, 0.04), re=(0.8, -0.7, 0)), up=dict(rp=(0.33, 0.4, -0.06), rd=(0.1, 1, 0.05), re=(1, 0, 0.1)), cower=dict(rp=(0.26, 0.02, -0.14), rd=(0.3, 0.74, 0.6)))}
_GUN = dict(
    flinch=dict(rp=(0.26, 0.02, -0.22), rd=(-0.75, 0.6, -0.25), slide=0.36, le=(-0.9, 0, 0)), pray=dict(rp=(0.24, -0.4, -0.2), rd=(-0.92, 0.1, -0.35), slide=0.36, le=(-0.8, -0.5, 0)),
    up=dict(rp=(0.33, 0.36, -0.08), rd=(0.0, 1, 0)), point=dict(rp=(0.2, -0.02, -0.34), rd=(-0.05, 0.12, -1), slide=0.34),
    wind=dict(rp=(0.3, -0.12, -0.3), rd=(-0.95, 0.2, 0), slide=0.42), out=dict(rp=(0.26, 0.0, -0.5), rd=(-1, 0.1, 0), slide=0.46, le=(-0.7, -0.6, 0), re=(0.7, -0.6, 0)),
    back=dict(rp=(0.36, -0.24, 0.08), rd=(0.1, -0.3, -0.95)), reach=dict(rp=(0.42, -0.14, 0.2), rd=(0.2, 0.2, -0.95), re=(1, -0.2, 0.4)), pull=dict(rp=(0.36, -0.24, 0.02), rd=(0.1, -0.2, -0.98)),
    cower=dict(rp=(0.18, -0.12, -0.2), rd=(-0.8, 0.5, 0.1), slide=0.3, le=(-0.9, -0.1, 0)))
_join = lambda a, b: {k: {**a[k], **b[k]} for k in a}
KIT = dict(  # class: left hand mode, whether the left hand is free when one hand lets go, moves, how he stands before
    shield=("shield", _join(_SWORD, _SHIELD), dict(rp=(0.27, -0.2, -0.2), rd=(-0.1, 0.92, 0.1), **_SH)),
    spear=("shield", _join(_SPEAR, _SHIELD), dict(rp=(0.31, -0.24, -0.14), rd=(0.02, 1, -0.05), **_SH)),
    onehand=("free", _join(_SWORD, _FREE), dict(rp=(0.27, -0.2, -0.2), rd=(-0.1, 0.92, 0.1), lp=(-0.24, -0.2, -0.3), lg=0.5)),
    pole=("auto", {k: {**_FREE[k], **v} for k, v in _POLE.items()}, dict(rp=(0.29, -0.34, -0.1), rd=(-0.36, 0.42, -0.83), slide=0.5, le=(-0.8, -0.6, -0.2), re=(0.7, -0.4, 0.6))),
    great=("auto", {**{k: {**_FREE[k], **v} for k, v in _POLE.items()}, "pray": {**_FREE["pray"], **_SWORD["pray"], "rp": (0.03, 0.06, -0.34), "rd": (0, -0.82, -0.57)}, "cower": {**_FREE["cower"], **_SWORD["cower"]}}, dict(rp=(0.15, -0.3, -0.27), rd=(-0.1, 0.75, -0.62), slide=-0.13, le=(-0.6, -0.8, 0.1), re=(0.7, -0.7, 0.2))),
    aim=("gun", {k: {**_FREE[k], **v} for k, v in _GUN.items()}, dict(rp=(0.2, -0.3, -0.24), rd=(-0.4, 0.2, -0.88), slide=0.34)),
)
# Everyone without a class of his own: staffs, lamps, drums, empty hands. The right hand mirrors the left.
_BOTH = {k: {**v, "rp": (-v["lp"][0], v["lp"][1], v["lp"][2]), "rd": (-v["ld"][0], v["ld"][1], v["ld"][2]), "re": tuple(a * b for a, b in zip(v.get("le", (-0.8, -0.6, 0)), (-1, 1, 1))), "rg": max(v["lg"], 0.5)} for k, v in _FREE.items()}
_BOTH["up"].update(_SWORD["up"]); _BOTH["point"].update(_SWORD["point"]); _BOTH["back"].update(_SWORD["back"]); _BOTH["reach"].update(_SWORD["reach"]); _BOTH["pull"].update(_SWORD["pull"])
KIT[None] = ("free", _BOTH, dict(rp=(0.26, -0.3, -0.2), rd=(-0.1, 0.8, -0.5), lp=(-0.24, -0.25, -0.3), lg=0.5))


def clips(keyed, guard):
    for cls, (left, M, rest) in KIT.items():
        tag = f"_{cls}" if cls else ""; info = dict(layer="full", **({"cls": cls} if cls else {})); G = {**guard, **rest}
        # A shield bearer's near hand is strapped in, so he reaches past it with his weapon hand.
        reach = {**M["reach"], **(dict(rp=(0.06, 0.02, -0.66), rd=(0.5, 0.85, 0.1), re=(0.9, -0.3, 0)) if left == "shield" else {})}
        keyed(f"flinch{tag}", 0.5, [(0, G), (0.26, {**BACK, "spine": (-10, 26, 10), "head": (26, 24, 16), **M["flinch"]}, "snap"), (0.62, {}, "lin"), (1, {"spine": (-8, 20, 6), "head": (14, 16, 8)}, "s")], left, anim="flinch", **info)
        p0 = {**KNEES, "spine": (0, 8, 0), "head": (0, 26, 0), **M["pray"]}
        keyed(f"pray{tag}", 4.2, [(0, p0), (0.32, dict(spine=(0, 18, 0), head=(0, 40, 0)), "s"), (0.58, {}, "lin"), (0.8, dict(spine=(0, 2, 0), head=(0, -14, 0)), "s"), (1, p0, "s")], left, True, 0.8, frames=42, beats=2, anim="pray", **info)
        s0 = {**WIDE, "spine": (6, -14, 0), "head": (0, -16, 0), **M["up"]}
        keyed(f"shout{tag}", 1.3, [(0, s0), (0.22, {}, "lin"), (0.46, {"root": (0, -0.1, -0.12), "spine": (12, 16, 0), "head": (0, -6, 0), **M["point"]}, "in"), (0.74, {}, "lin"), (1, s0, "s")], left, True, 0.6, anim="shout", **info)
        keyed(f"shove{tag}", 0.85, [(0, G), (0.32, {"root": (0, -0.16, 0.12), "hips": (-20, 6, 0), "spine": (-6, 14, 0), "head": (4, 4, 0), **M["wind"]}, "s"), (0.56, {**LUNGE, "hips": (-4, 16, 0), "spine": (8, 24, 0), "head": (0, -14, 0), **M["out"]}, "in"), (0.72, {}, "lin"), (1, G, "s")], left, anim="shove", hit=0.56, **info)
        keyed(f"grab{tag}", 0.9, [(0, G), (0.3, {"root": (0, -0.14, 0.06), "hips": (-34, 6, 0), "spine": (-14, 8, 0), **M["back"]}, "s"), (0.56, {**LUNGE, "hips": (-22 if left != "shield" else 8, 14, 0), "spine": (-26 if left != "shield" else 22, 20, 0), "head": (0, -10, 0), **reach}, "in"), (0.66, dict(lg=1.0), "lin"), (1, {**guard, "root": (0, -0.12, 0.1), **M["pull"]}, "s")], left, anim="grab", hit=0.56, hold=True, **info)
        c0 = {**SQUAT, "spine": (4, 48, 0), "head": (4, 44, 6), **M["cower"]}
        keyed(f"cower{tag}", 2.4, [(0, c0), (0.3, dict(root=(0.02, -0.5, 0.03), head=(-12, 46, -4)), "s"), (0.5, dict(root=(0.03, -0.46, 0.03), spine=(8, 42, 2), head=(30, 24, 8)), "s"), (0.66, {}, "lin"), (1, c0, "in")], left, True, 1.4, frames=48, beats=8, anim="cower", **info)
