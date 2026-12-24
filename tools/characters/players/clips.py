"""The players' clips. ARMY_CACHE=... python clips.py <folder of CMU .bvh files> <output folder> [names...]

With names, only those takes are made again and put into the motion file that is there; every other take stays as it is, to the byte.

Gaits, falls, rolls and swimming come from CMU motion capture with the army's retargeting. Actions tied to the simulation's timing are keyed.
Arms are mostly left to the game, which holds whatever weapon is in hand with inverse kinematics.
"""
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("ARMY_CACHE", "/tmp/army/cache")
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "army"))
import motion as M  # noqa: E402
from motion import *  # noqa: E402,F401,F403

sys.path.insert(0, str(Path(__file__).resolve().parent))
from settle import settle  # noqa: E402

"""Takes in which more than the soles touch the ground."""
LOW = ("crawl", "revive", "dive", "roll", "getUp", "knockdown", "deathBack", "deathKnees", "deathSide", "deathSpin")

BVH, OUT = Path(sys.argv[1]), Path(sys.argv[2])
M.BVH = BVH
STORE = list(range(28))


def cycle(name, file, span=None, near=None, lean=2.0, sink=0.012, back=False, crouch=0.0, wide=0.0):
    """One clean step cycle. The army's search finds cycles that travel forwards, so backward walks are turned round and back again."""
    before = len(M.CLIPS); out = M.gait(name, file, near=near, sink=sink, lean=lean, span=span, layer="legs")
    if out is None:
        raise SystemExit(f"{name}: no cycle in {file}")
    c = M.CLIPS[before]
    if back:
        # gait() turns travel to -z; a man walking backwards then faces +z. Turn him to face -z and let the stride be negative.
        R = axis_angle((0, 1, 0), 180)
        for p in out:
            p.G = R @ p.G; p.root = R @ p.root
        c["stride"] = -c["stride"]
    # Same left-foot-down moment in every gait, so blends never cross the feet.
    z = np.array([p.pos("footL")[2] - p.pos("footR")[2] for p in out]) * (-1 if back else 1); shift = int(np.argmin(z)); out[:] = out[shift:] + out[:shift]; c["poses"] = out
    if crouch or wide:
        for p in out:
            deep(p, crouch, wide)
    return out


def deep(p, drop, wide=0.0):
    """Lowers the hips and re-solves the legs so the feet stay put."""
    feet = {S: (p.pos("foot" + S), p.G[INDEX["foot" + S]].copy(), p.G[INDEX["toe" + S]].copy()) for S in "LR"}; p.root = p.root - [0, drop, 0]
    for S, (a, f, t) in feet.items():
        a = a + [(-wide if S == "L" else wide), 0, 0]; leg(p, S, a, f, f @ np.array([-0.25 if S == "L" else 0.25, 0, -1.0])); p.G[INDEX["toe" + S]] = t


def reverse(name, src, lean):
    """Running backwards: the forward cycle with time turned round and the lean taken out."""
    c = next(c for c in M.CLIPS if c["name"] == src); out = [p.copy() for p in c["poses"][::-1]]
    for p in out:
        for b, k in (("spine1", 0.4), ("spine2", 0.3), ("chest", 0.3)):
            p.spread(b, axis_angle((1, 0, 0), lean * k))
    z = np.array([p.pos("footL")[2] - p.pos("footR")[2] for p in out]); shift = int(np.argmax(z)); add(name, out[shift:] + out[:shift], True, -c["stride"], c["seconds"], layer="legs")


def gaits():
    cycle("walk", "16_15", lean=1); cycle("jog", "127_03", lean=1); cycle("run", "127_06", lean=1); cycle("sprint", "127_07", lean=6)
    cycle("back", "132_13", back=True, lean=-1); reverse("backRun", "jog", 6)
    cycle("sneak", "16_15", lean=9, crouch=0.27, wide=0.03); cycle("sneakBack", "132_13", back=True, lean=6, crouch=0.27, wide=0.03)


def stances():
    keyed("stand", 4.4, [(0, dict(root=(0.0, -0.006, 0), hips=(-10, 1, 0), spine=(0, 3, 0), head=(0, 0, 0), lf=(-0.105, -0.10, 3, 0, 0), rf=(0.115, 0.10, -12, 0, 0)))], loop=True, breathe=1.0, layer="legs")
    # At ease the weight is on one leg, the other knee is soft and the shoulders tip the other way. The feet are the same in both, so only the hips travel.
    ease_ = dict(lf=(-0.115, -0.045, 7, 0, 0), rf=(0.115, 0.045, -9, 0, 0), rp=(0.222, -0.525, -0.035), rd=(-0.1, 0.25, -0.95), lp=(-0.222, -0.525, -0.035), ld=(0.1, 0.25, -0.95), rg=0.4, lg=0.4, re=(0.12, -0.2, 1), le=(-0.12, -0.2, 1), head=(0, 0, 0))
    keyed("easeR", 4.6, [(0, dict(root=(0.050, 0.004, 0.0), hips=(3, 0, -4.5), spine=(-3, 2, 6), **ease_)), (0.5, dict(root=(0.056, 0.003, 0.004)))  , (1, dict(root=(0.050, 0.004, 0.0)))], loop=True, breathe=1.0, layer="legs")
    keyed("easeL", 5.0, [(0, dict(root=(-0.050, 0.004, 0.004), hips=(-5, 0, 4.5), spine=(4, 3, -6), **ease_)), (0.5, dict(root=(-0.046, 0.003, 0.0))), (1, dict(root=(-0.050, 0.004, 0.004)))], loop=True, breathe=1.0, layer="legs")
    keyed("crouch", 4.0, [(0, dict(root=(0.0, -0.40, 0.03), hips=(-24, 10, 0), spine=(0, 10, 0), head=(0, 0, 0), lf=(-0.14, -0.27, 8, 0, 0), rf=(0.16, 0.25, -30, 0.045, 34)))], loop=True, breathe=0.8, layer="legs")
    air = dict(hips=(-14, 6, 0), spine=(0, 8, 0))
    keyed("jump", 0.34, [(0, dict(root=(0, -0.10, 0), lf=(-0.12, -0.10, 6, 0, 0), rf=(0.14, 0.12, -20, 0, 10), **air)), (0.45, dict(root=(0, 0.02, 0), lf=(-0.11, -0.22, 4, 0.16, 12), rf=(0.12, 0.22, -10, 0.05, 48)), "out"), (1, dict(root=(0, 0.0, 0), lf=(-0.12, -0.24, 4, 0.24, 6), rf=(0.13, 0.16, -10, 0.16, 40)))], hold=True, layer="legs")
    keyed("fall", 1.1, [(0, dict(root=(0, 0, 0), lf=(-0.14, -0.2, 6, 0.2, 14), rf=(0.16, 0.14, -14, 0.12, 34), **air)), (0.5, dict(lf=(-0.15, -0.16, 6, 0.16, 18), rf=(0.17, 0.18, -14, 0.15, 30))), (1, dict(lf=(-0.14, -0.2, 6, 0.2, 14), rf=(0.16, 0.14, -14, 0.12, 34)))], loop=True, layer="legs")
    keyed("land", 0.42, [(0, dict(root=(0, -0.05, 0), hips=(-14, 4, 0), spine=(0, 8, 0), lf=(-0.14, -0.16, 6, 0, 0), rf=(0.16, 0.12, -20, 0, 6))), (0.28, dict(root=(0, -0.24, 0.02), spine=(0, 20, 0)), "out"), (1, dict(root=(0, -0.035, 0), hips=(-20, 1, 0), spine=(0, 3, 0), lf=(-0.12, -0.13, 6, 0, 0), rf=(0.15, 0.13, -34, 0, 0)))], layer="legs")


def actions():
    # Slide: 18 ticks. On the left thigh, right foot leading, weapon still up.
    low = dict(root=(-0.02, -0.72, 0.10), hips=(-32, -34, -10), spine=(22, 26, 4), head=(0, 0, 0), lf=(-0.26, -0.30, 60, 0.02, -20), rf=(0.10, -0.80, 0, 0.05, -52))
    keyed("slide", 0.6, [(0, dict(root=(0, -0.22, 0), hips=(-20, 0, 0), spine=(8, 8, 0), lf=(-0.14, -0.1, 10, 0.06, 0), rf=(0.12, -0.35, -6, 0.06, -20))), (0.22, low, "out"), (0.82, dict(root=(-0.02, -0.70, 0.08))), (1, dict(root=(0, -0.55, 0.04), hips=(-28, -10, -4), spine=(12, 14, 2), lf=(-0.18, -0.2, 30, 0.03, 0), rf=(0.12, -0.5, -4, 0.02, -20)))], hold=True, layer="legs")
    # Vault: 9 ticks up and over a rail on the left hand, legs swinging to the right.
    keyed("vault", 0.34, [(0, dict(root=(0, -0.10, 0.05), hips=(-6, 14, 0), spine=(-4, 14, 0), lf=(-0.12, 0.1, 6, 0.02, 20), rf=(0.13, -0.2, -8, 0.25, 0), lp=(-0.18, -0.38, -0.45), ld=(0.9, 0.1, -0.2), lg=0.1, rp=(0.24, -0.3, -0.24))), (0.45, dict(root=(0.10, 0.10, -0.05), hips=(24, 26, 24), spine=(-14, 10, -14), lf=(0.10, 0.05, -20, 0.50, 20), rf=(0.42, -0.12, -24, 0.56, -10), lp=(-0.26, -0.62, -0.12)), "s"), (1, dict(root=(0.02, -0.05, 0), hips=(0, 6, 0), spine=(0, 10, 0), lf=(-0.10, 0.12, 6, 0.10, 24), rf=(0.14, -0.26, -8, 0.04, -8), lp=(-0.3, -0.35, 0.05)), "s")], layer="full")
    # Mantle: 16 ticks. Hands on the edge, pull, knee up, stand.
    keyed("mantle", 0.56, [(0, dict(root=(0, -0.06, 0.08), hips=(0, 2, 0), spine=(0, -4, 0), head=(0, -20, 0), lf=(-0.12, 0.06, 0, 0, 14), rf=(0.12, 0.04, 0, 0, 14), lp=(-0.2, 0.30, -0.34), ld=(0.9, 0, -0.3), lg=0.3, rp=(0.2, 0.30, -0.34), rd=(-0.9, 0, -0.3), rg=0.3)), (0.35, dict(root=(0, 0.0, 0.02), hips=(0, 20, 0), spine=(0, 18, 0), head=(0, 0, 0), lp=(-0.22, -0.18, -0.38), rp=(0.22, -0.18, -0.38), lf=(-0.12, 0.10, 0, 0.18, 40), rf=(0.14, -0.10, 0, 0.42, 10)), "s"), (0.7, dict(root=(0, -0.28, -0.02), hips=(0, 34, 0), spine=(0, 26, 0), lp=(-0.24, -0.52, -0.22), rp=(0.24, -0.52, -0.22), rf=(0.15, -0.22, 0, 0.0, 0), lf=(-0.13, 0.3, 0, 0.16, 50)), "s"), (1, dict(root=(0, -0.06, 0), hips=(0, 6, 0), spine=(0, 8, 0), lp=(-0.26, -0.42, -0.1), rp=(0.26, -0.42, -0.12), lf=(-0.12, -0.1, 4, 0, 0), rf=(0.14, 0.08, -10, 0, 8)), "s")], layer="full")
    # Dive: flat out, then the roll takes over on landing.
    keyed("dive", 0.47, [(0, dict(root=(0, -0.20, 0), hips=(0, 34, 0), spine=(0, 14, 0), head=(0, 0, 0), lf=(-0.11, 0.05, 4, 0, 20), rf=(0.12, 0.3, -6, 0.04, 40), lp=(-0.2, -0.2, -0.36), rp=(0.2, -0.2, -0.36))), (0.35, dict(root=(0, -0.24, 0), hips=(0, 72, 0), spine=(0, 6, 0), head=(0, 26, 0), lf=(-0.12, 0.72, 0, 0.44, 80), rf=(0.12, 0.80, 0, 0.56, 80), lp=(-0.16, 0.06, -0.52), rp=(0.16, 0.06, -0.52)), "out"), (1, dict(root=(0, -0.55, 0), hips=(0, 88, 0), head=(0, 40, 0), lf=(-0.14, 0.78, 0, 0.32, 85), rf=(0.14, 0.84, 0, 0.44, 85)), "s")], hold=True, layer="full")
    # Melee. hit is the moment it lands.
    g = dict(root=(0, -0.05, 0), hips=(-26, 3, 0), spine=(0, 5, 0), lf=(-0.12, -0.18, 6, 0, 0), rf=(0.16, 0.18, -42, 0, 0), rp=(0.2, -0.26, -0.24), lp=(-0.18, -0.24, -0.3), ld=(0.4, 0.8, -0.3), lg=0.7)
    keyed("shove", 0.5, [(0, g), (0.25, dict(root=(0, -0.08, 0.06), hips=(-36, 0, 0), spine=(-8, 0, 0), lp=(-0.16, -0.14, -0.18)), "s"), (0.5, dict(root=(0, -0.10, -0.16), hips=(4, 12, 0), spine=(12, 14, 0), lp=(-0.05, -0.06, -0.56), rp=(0.10, -0.12, -0.5), lf=(-0.12, -0.42, 4, 0, 0)), "in"), (1, g, "s")], hit=0.5, layer="full")
    keyed("kick", 0.62, [(0, g), (0.3, dict(root=(-0.05, -0.05, 0.05), hips=(-10, -10, 4), spine=(-4, 14, 0), rf=(0.10, -0.10, -10, 0.55, -10)), "s"), (0.48, dict(root=(-0.04, -0.06, -0.08), hips=(10, -22, 6), spine=(0, 22, 0), rf=(0.05, -0.80, -4, 0.62, -60)), "in"), (0.62, dict(rf=(0.08, -0.45, -8, 0.5, -30)), "out"), (1, g, "s")], hit=0.48, layer="full")
    keyed("slash", 0.42, [(0, {**g, "rp": (0.24, -0.2, -0.26), "rd": (-0.1, 0.8, -0.6)}), (0.3, dict(hips=(-44, 2, 0), spine=(-20, 4, 0), rp=(0.42, -0.04, -0.02), rd=(0.6, 0.7, 0.1)), "s"), (0.55, dict(root=(0, -0.10, -0.14), hips=(4, 8, 0), spine=(22, 12, 0), rp=(-0.02, -0.16, -0.54), rd=(-0.7, 0.2, -0.7), lp=(-0.28, -0.2, -0.05)), "in"), (0.7, dict(rp=(-0.24, -0.28, -0.32), rd=(-0.95, -0.2, -0.1)), "out"), (1, {**g, "rp": (0.24, -0.2, -0.26), "rd": (-0.1, 0.8, -0.6)}, "s")], hit=0.5, layer="full")
    pole = {**g, "rp": (0.2, -0.34, -0.02), "rd": (-0.42, 0.42, -0.82), "slide": 0.5, "le": (-0.8, -0.6, -0.2), "re": (0.7, -0.4, 0.6)}
    keyed("poleReady", 2.6, [(0, pole)], "shaft", True, 1.0, layer="full")
    keyed("poleChop", 0.8, [(0, pole), (0.36, dict(root=(0.02, 0, 0.05), hips=(-40, -6, 0), spine=(-16, -10, 0), rp=(0.3, 0.02, 0.16), rd=(-0.1, 0.9, 0.35), slide=0.42, re=(1, -0.1, 0.3), le=(-0.6, 0.2, -0.5)), "s"), (0.54, dict(root=(0, -0.16, -0.2), hips=(4, 16, 0), spine=(14, 26, 0), rp=(0.12, -0.42, -0.24), rd=(-0.12, 0, -1), slide=0.44, lf=(-0.12, -0.46, 4, 0, 0), le=(-0.8, -0.5, 0)), "in"), (0.66, dict(rd=(-0.14, -0.22, -1)), "out"), (1, pole, "s")], "shaft", hit=0.52, layer="full")
    keyed("throw", 0.8, [(0, g), (0.34, dict(root=(0.03, -0.06, 0.07), hips=(-52, -4, 0), spine=(-26, -8, 0), rp=(0.34, 0.08, 0.22), rd=(0.2, 0.9, 0.3), re=(1, 0, 0.4), lp=(-0.16, -0.02, -0.46)), "s"), (0.55, dict(root=(0, -0.10, -0.2), hips=(6, 10, 0), spine=(24, 16, 0), rp=(0.12, 0.18, -0.46), rd=(-0.2, 0.7, -0.7), rg=0.2, lp=(-0.3, -0.3, 0.02), lf=(-0.12, -0.44, 4, 0, 0)), "in"), (0.7, dict(rp=(-0.05, -0.26, -0.46)), "out"), (1, g, "s")], hit=0.55, layer="full")
    # Kneeling over a friend, both hands working.
    kneel = dict(root=(0, -0.50, 0), hips=(-10, 18, 0), spine=(0, 22, 0), head=(0, 30, 0), lf=(-0.15, -0.26, 6, 0, 0), rf=(0.14, 0.34, -10, 0.06, 62), rp=(0.10, -0.48, -0.38), rd=(-0.8, 0.1, -0.5), rg=0.4, lp=(-0.10, -0.48, -0.38), ld=(0.8, 0.1, -0.5), lg=0.4)
    keyed("revive", 1.2, [(0, kneel), (0.5, dict(root=(0, -0.53, -0.03), spine=(0, 27, 0), rp=(0.09, -0.54, -0.40), lp=(-0.09, -0.54, -0.40))), (1, kneel)], loop=True, layer="full")
    sit = dict(root=(0, -0.44, 0.02), hips=(0, -14, 0), spine=(0, 6, 0), head=(0, 0, 0), lf=(-0.14, -0.58, 4, 0.10, -14), rf=(0.12, -0.60, -4, 0.10, -14))
    keyed("drive", 2.2, [(0, {**sit, "rp": (0.17, -0.20, -0.44), "rd": (-0.35, 0.9, 0.2), "lp": (-0.17, -0.20, -0.44), "ld": (0.35, 0.9, 0.2), "lg": 1.0})], loop=True, breathe=0.7, layer="full")
    keyed("ride", 1.0, [(0, dict(root=(0, -0.44, 0.02), hips=(0, 6, 0), spine=(0, 10, 0), head=(0, 0, 0), lf=(-0.30, -0.12, 14, 0.10, -8), rf=(0.30, -0.12, -14, 0.10, -8), rp=(0.10, -0.36, -0.34), rd=(-0.3, 0.8, -0.5), lp=(-0.10, -0.36, -0.34), ld=(0.3, 0.8, -0.5), lg=1.0)), (0.5, dict(root=(0, -0.425, 0.025), spine=(0, 13, 0))), (1, dict(root=(0, -0.44, 0.02), spine=(0, 10, 0)))], loop=True, layer="full")


def flat_foot(S, f, point=30):
    """A foot that lies on its inner edge, toes outwards, at the end of a shin that runs along f. point: how far the toes are stretched."""
    f = unit(f); m = np.array([0, -1.0, 0]); m = unit(m - f * (m @ f)); inner = np.array([1.0 if S == "L" else -1.0, 0, 0]); down = np.array([0, -1.0, 0])
    R = np.column_stack([f, m, np.cross(f, m)]) @ np.column_stack([down, inner, np.cross(down, inner)]).T; toe = R @ np.array([0, 0, -1.0]); return axis_angle(np.cross(toe, f), point) @ R


def eased(p, S, share):
    """A bent knee that lies outwards is turned partly in the hip and partly below the knee. Left to the hip alone, the seat of the trousers goes along."""
    t = INDEX["thigh" + S]; H = p.G[INDEX["pelvis"]]; along = unit(LOCAL[INDEX["calf" + S]]); swing = between(H @ along, p.G[t] @ along) @ H; p.G[t] = mat(slerp(quat(p.G[t]), quat(swing), share))


LAID = {}  # hands that lie on something, see settle.py
CRAWL = 0.60  # metres in one cycle


def crawl():
    """Under fire: belly down, one elbow and the opposite knee go forward together. The leg is drawn up flat beside him, on the inside of knee and foot."""
    out, hands = [], dict(L=[], R=[]); LAID["crawl"] = hands
    for i in range(LOOP):
        t = i / LOOP; way = lambda u: (0.5 - u / 0.5) if u < 0.5 else -0.5 + float(smooth(0, 1, (u - 0.5) / 0.5)); lift = lambda u: 0.0 if u < 0.5 else float(np.sin(np.pi * (u - 0.5) / 0.5)) ** 2
        # way: 0.5 in front, -0.5 behind. On the ground everything moves back at exactly his speed; then it goes forward again.
        a, b = t % 1, (t + 0.5) % 1; side = np.sin(2 * np.pi * (t + 0.08)); p = Pose(); p.root = REST[0] * [1, 0, 1] + [0.022 * side, 0.142, 0.0]; H = euler(7 * side, 85, 0) @ euler(0, 0, 9 * side); p.spread("pelvis", H)
        for bone, k in (("spine1", 0.3), ("spine2", 0.35), ("chest", 0.35)):
            p.spread(bone, axis_angle((1, 0, 0), 17 * k) @ axis_angle((0, 1, 0), -13 * side * k))
        face = euler(-3 * side, 6, 2 * side); B = p.G[INDEX["chest"]].copy(); p.G[INDEX["head"]] = face; p.G[INDEX["neck"]] = mat(slerp(quat(B @ euler(0, 9, 0)), quat(face @ euler(0, 7, 0)), 0.5)); p.G[INDEX["eyeL"]] = p.G[INDEX["eyeR"]] = face
        for S, u in (("L", a), ("R", b)):
            sg = -1 if S == "L" else 1; hip = p.positions()[INDEX["thigh" + S]]; ankle = np.array([sg * (0.21 + 0.05 * way(u)), 0.056 + 0.020 * lift(u), 0.70 - CRAWL / 2 * way(u)]); knee = 0.066 + 0.030 * lift(u); y = -0.1
            # The knee lies on the ground: its direction is turned until its height is right.
            for _ in range(24):
                leg(p, S, ankle, None, np.array([sg, y, -0.15])); K = p.positions()[INDEX["calf" + S]]; y = float(np.clip(y + (knee - K[1]) * 3.0, -2.5, 2.5))
            P = p.positions(); foot = flat_foot(S, P[INDEX["foot" + S]] - P[INDEX["calf" + S]], 34 - 16 * way(u)); leg(p, S, ankle, foot, np.array([sg, y, -0.15])); eased(p, S, 0.35); p.G[INDEX["toe" + S]] = axis_angle(foot @ np.array([1.0, 0, 0]), 10) @ foot
        for S, u in (("L", b), ("R", a)):
            sg = -1 if S == "L" else 1; reach = way(u); p.spread("clav" + S, axis_angle((0, 1, 0), 13 * reach * sg) @ axis_angle((0, 0, 1), 6 * sg)); up = p.positions()[INDEX["upperarm" + S]]; l1, l2 = (np.linalg.norm(LOCAL[INDEX[b_ + S]]) for b_ in ("forearm", "hand"))
            # Elbow first: it stands on the ground and he pulls himself over it. The forearm lies flat in front of it, turned in.
            e = np.array([sg * (0.265 + 0.03 * lift(u)), 0.072 + 0.050 * lift(u), up[2] + 0.02 - CRAWL / 2 * reach * 0.92]); d = e - up; flat = np.sqrt(max(l1 * l1 - d[1] ** 2, 1e-4)); h = d * [1, 0, 1]; over = np.linalg.norm(h); e = up + h * min(1.0, flat / over) + [0, d[1], 0] if over > flat else e
            w = e + unit(np.array([-sg * 0.42, 0.03 + 0.10 * lift(u), -1.0])) * l2; w[1] = max(w[1], 0.050 if S == "L" else 0.062); arm(p, S, w, e - (up + w) / 2)
            curl(p, S, 0.0 if S == "L" else 0.6)
            # The left hand lies on its palm, the right one, which has the pistol, on the edge of a loose fist.
            hands[S].append((0.036 + 0.075 * lift(u), -0.06 + 0.22 * lift(u), 0, -1, 0, 0.045 + 0.055 * lift(u)) if S == "L" else (0.052 + 0.06 * lift(u), -0.05 + 0.2 * lift(u), -1, -0.35, 0, 0.045 + 0.055 * lift(u)))
        out.append(p)
    add("crawl", out, True, CRAWL, 1.4, layer="full")


def low():
    """On the ground, in the water and on a ladder."""
    crawl()
    swim = dict(root=(0, 0.10, 0.1), hips=(0, 52, 0), spine=(0, 4, 0), head=(0, 6, 0), rd=(-0.9, 0.2, -0.2), ld=(0.9, 0.2, -0.2), rg=0.1, lg=0.1)
    keyed("swim", 1.3, [(0, {**swim, "rp": (0.10, 0.04, -0.54), "lp": (-0.10, 0.04, -0.54), "lf": (-0.12, 0.78, 0, 0.36, 60), "rf": (0.12, 0.78, 0, 0.36, 60)}), (0.30, dict(rp=(0.46, -0.06, -0.26), lp=(-0.46, -0.06, -0.26)), "s"), (0.52, dict(rp=(0.18, -0.26, -0.16), lp=(-0.18, -0.26, -0.16), lf=(-0.32, 0.36, 40, 0.42, 30), rf=(0.32, 0.36, -40, 0.42, 30), root=(0, 0.15, 0.1)), "s"), (0.72, dict(rp=(0.08, -0.06, -0.42), lp=(-0.08, -0.06, -0.42), lf=(-0.42, 0.62, 30, 0.34, 40), rf=(0.42, 0.62, -30, 0.34, 40)), "s"), (1, {**swim, "rp": (0.10, 0.04, -0.54), "lp": (-0.10, 0.04, -0.54), "lf": (-0.12, 0.78, 0, 0.36, 60), "rf": (0.12, 0.78, 0, 0.36, 60)}, "s")], loop=True, layer="full")
    tread = dict(root=(0, 0.08, 0), hips=(0, 10, 0), spine=(0, 8, 0), head=(0, 0, 0), rd=(-0.9, 0.1, -0.3), ld=(0.9, 0.1, -0.3), rg=0.1, lg=0.1)
    keyed("tread", 1.6, [(0, {**tread, "rp": (0.40, -0.12, -0.26), "lp": (-0.40, -0.12, -0.26), "lf": (-0.16, -0.16, 6, 0.18, 20), "rf": (0.16, 0.20, -6, 0.22, 46)}), (0.5, dict(root=(0, 0.11, 0), rp=(0.18, -0.16, -0.34), lp=(-0.18, -0.16, -0.34), lf=(-0.16, 0.20, 6, 0.22, 46), rf=(0.16, -0.16, -6, 0.18, 20))), (1, {**tread, "rp": (0.40, -0.12, -0.26), "lp": (-0.40, -0.12, -0.26), "lf": (-0.16, -0.16, 6, 0.18, 20), "rf": (0.16, 0.20, -6, 0.22, 46)})], loop=True, layer="full")
    # Ladder: rungs 30 cm apart, two per cycle and side. Whatever holds on sinks at exactly the climbing speed.
    rise, out = 0.6, []
    for i in range(LOOP):
        t = i / LOOP
        def at(phase, top, reach=0.3):
            u = (t + phase) % 1
            return (top - rise * u / 0.62, 0.0) if u < 0.62 else (top - rise + rise * float(smooth(0, 1, (u - 0.62) / 0.38)), 0.07 * np.sin(np.pi * (u - 0.62) / 0.38))
        (hr, a), (hl, b), (fr, c), (fl, d) = at(0, 0.44), at(0.5, 0.44), at(0.5, 0.66), at(0, 0.66); sway = 0.02 * np.sin(2 * np.pi * t)
        out.append(build({**STAND, "root": (sway, 0.02, 0.12), "hips": (0, 6, sway * 80), "spine": (0, 4, 0), "head": (0, -14, 0), "rp": (0.17, hr - 0.02, -0.40 + a), "rd": (-1, 0, 0), "lp": (-0.17, hl - 0.02, -0.40 + b), "ld": (1, 0, 0), "rg": 1, "lg": 1, "rf": (0.13, -0.20 + c, -6, fr - 0.06, 4), "lf": (-0.13, -0.20 + d, 6, fl - 0.06, 4), "re": (0.8, -0.6, 0.3), "le": (-0.8, -0.6, 0.3)}))
    add("ladder", out, True, rise, 1.0, layer="full")


def captured():
    P = mocap(BVH / "128_11.bvh", 0.42, 1.5); f = P[0].G[0] @ np.array([0, 0, -1.0]); R = heading(f); out = resample(P, np.linspace(0, len(P) - 1, 24)); travel = heading(P[-1].root - P[0].root)
    for p in out:
        p.G = travel @ p.G; p.root = p.root * [0, 1, 0] + REST[0] * [1, 0, 1]
    add("roll", out, False, 0.0, 0.66, layer="full"); del R
    old = len(M.CLIPS); M.BVH = Path("/tmp/army/dl/cmu/bvh"); M.deaths(); M.BVH = BVH; keep = {"death_back": "deathBack", "death_knees": "deathKnees", "death_side": "deathSide", "death_spin": "deathSpin", "get_up": "getUp", "knockdown": "knockdown"}
    M.CLIPS[old:] = [dict(name=keep[c["name"]], poses=c["poses"], loop=False, hold=c.get("hold", False), stride=0.0, seconds=c["seconds"], layer="full") for c in M.CLIPS[old:] if c["name"] in keep]


def seg(name, file, a, b, loop=False, hold=False, floor=True, turn=True, travel=False, **info):
    """A stretch of capture, turned to face -z and centred over its own hips unless it should travel."""
    P = mocap(BVH / f"{file}.bvh", a, b); f = P[0].G[0] @ np.array([0, 0, -1.0]); R = heading(f) if turn else I3; o = P[0].root * [1, 0, 1]
    for p in P:
        p.G = R @ p.G; p.root = R @ (p.root - o)
        if not travel:
            p.root = p.root * [0, 1, 0] + REST[0] * [1, 0, 1]
    add(name, P, loop, 0.0, (b - a), hold=hold, layer="full", **info); return P


def seam(P, n=LOOP):
    """Closes a captured cycle."""
    cyc = resample(P, np.linspace(0, len(P) - 1, n + 1)); L0, L1 = cyc[0].local(), cyc[-1].local(); fix = [quat(L0[k] @ L1[k].T) for k in range(NB)]; d = cyc[-1].root - cyc[0].root; out = []
    for i in range(n):
        t = i / n; L = cyc[i].local(); L = np.array([mat(slerp(np.array([0, 0, 0, 1.0]), fix[k], t)) @ L[k] for k in range(NB)]); out.append(Pose.from_local(L, cyc[i].root - d * t))
    return out


def frames(poses):
    rows, prev = [], None
    for p in poses:
        L = p.local(); r = np.array([quat(L[i]) for i in STORE])
        if prev is not None:
            r = np.where(((r * prev).sum(1) < 0)[:, None], -r, r)
        prev = r; rows.append(np.concatenate([r.ravel(), p.root - REST[0]]))
    return rows


def packed(rows):
    a = np.array(rows, np.float32); q = np.clip(np.round(a[:, :112] * 32767), -32767, 32767).astype("<i2"); pos = np.clip(np.round(a[:, 112:] * 8192), -32767, 32767).astype("<i2"); return np.concatenate([q, pos, np.zeros((len(a), 1), "<i2")], 1)


def replace(names):
    """Puts takes made again into the motion file that is there; they must have as many frames as before. A captured take is not made again but laid on the ground as it is."""
    info = json.load(open(OUT / "motion.json")); data = np.frombuffer((OUT / "motion.bin").read_bytes(), "<i2").reshape(-1, 116).copy(); fresh = {c["name"]: c for c in M.CLIPS}
    for name in names:
        old = next(x for x in info["clips"] if x["name"] == name); span = slice(old["start"], old["start"] + old["count"]); c = fresh.get(name)
        if c:
            poses = c["poses"] if c["poses"] is not None else M.bake(c.pop("job")); assert old["count"] == len(poses), f"{name} had {old['count']} frames, now {len(poses)}"; rows = np.array(frames(poses)); old.update({k: v for k, v in c.items() if k not in ("poses", "job")})
        else:
            rows = np.concatenate([data[span, :112] / 32767, data[span, 112:115] / 8192], 1)
        data[span] = packed(settle(rows, info["parents"], info["rest"], old["loop"], LAID.get(name)) if name in LOW else rows); print("replaced" if c else "laid on the ground:", name)
    for name, blob in (("motion.bin", data.tobytes()), ("motion.json", json.dumps(info).encode())):
        (OUT / ("." + name)).write_bytes(blob); os.replace(OUT / ("." + name), OUT / name)


def write():
    import base as B
    rows, meta, start, rest = [], [], 0, [B.J[n] for n in B.NAMES]
    for c in M.CLIPS:
        if c["poses"] is None:
            c["poses"] = M.bake(c.pop("job"))
        made = frames(c["poses"]); rows += list(settle(made, B.PARENT, rest, c["loop"], LAID.get(c["name"]))) if c["name"] in LOW else made
        # Which feet carry weight, for locking them to the ground.
        info = {k: v for k, v in c.items() if k != "poses"} | dict(start=start, count=len(c["poses"])); start += len(c["poses"]); meta.append(info)
    a = packed(rows); (OUT / "motion.bin").write_bytes(a.tobytes())
    json.dump(dict(names=B.NAMES, parents=B.PARENT, rest=[[round(float(x), 5) for x in B.J[n]] for n in B.NAMES], tips={k: [round(float(x), 5) for x in B.J[k]] for k in ("pinkyL", "pinkyR", "middleL", "middleR", "indexTipL", "indexTipR", "tipL", "tipR", "thumbTipL", "thumbTipR", "top")}, clips=meta), open(OUT / "motion.json", "w"))
    print(len(a), "frames", round((OUT / "motion.bin").stat().st_size / 1e3), "KB")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True); sys.path.insert(0, str(Path(__file__).resolve().parent))
    if sys.argv[3:]:
        actions(); low()
        replace(sys.argv[3:]); sys.exit()
    gaits(); stances(); actions(); low(); captured(); write()
    for c in M.CLIPS:
        if c["stride"]:
            print(c["name"], "stride", c["stride"], "seconds", c["seconds"], "speed", round(c["stride"] / c["seconds"], 2))
