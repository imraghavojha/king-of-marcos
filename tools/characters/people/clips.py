"""How people move. python3 clips.py <output folder>   Writes motion.json and motion.bin in the players' format (players/clips.py write()).

Walks, runs, limps and the pair that comforts each other come from Carnegie Mellon captures, the rest is keyed. `at` says what a clip is for:
move (one step cycle), stand, low (on the ground or a kerb), once (played through). hands: which clips leave a hand free to hold something.
"""
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("ARMY_CACHE", "/tmp/army/cache")
HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "army")]
import motion as M  # noqa: E402
from motion import *  # noqa: E402,F401,F403

M.BVH = Path(os.environ.get("CMU_BVH", "/tmp/army/dl/cmu/bvh")); STORE = list(range(28))
# Arms that simply hang. Hands are measured from the middle of the shoulders: x to the right, y up, -z forwards.
HANG = dict(rp=(0.235, -0.535, -0.03), rd=(-0.1, 0.25, -0.95), lp=(-0.235, -0.535, -0.03), ld=(0.1, 0.25, -0.95), rg=0.35, lg=0.35, re=(0.25, -0.2, 1), le=(-0.25, -0.2, 1))
RIGHT = dict(root=(0.048, 0.0, 0.0), hips=(4, 0, -4.5), spine=(-4, 2, 6), lf=(-0.115, -0.07, 14, 0, 0), rf=(0.105, 0.03, -10, 0, 0))   # weight on the right leg
LEFT = dict(root=(-0.048, 0.0, 0.0), hips=(-5, 0, 4.5), spine=(5, 3, -6), lf=(-0.105, 0.03, 10, 0, 0), rf=(0.115, -0.08, -16, 0, 0))
EVEN = dict(root=(0, -0.008, 0), hips=(0, 1, 0), spine=(0, 4, 0), lf=(-0.10, 0.01, 9, 0, 0), rf=(0.10, -0.02, -11, 0, 0))


def hold(name, seconds, keys, loop=True, breathe=1.0, at="stand", **o):
    keyed(name, seconds, keys, loop=loop, breathe=breathe, at=at, **o)


def back(first, *keys):
    """Keys that end where they began."""
    return [(0, first), *keys, (1, first)]


def standing():
    hold("restR", 4.6, back({**RIGHT, **HANG}, (0.5, dict(root=(0.053, 0, 0.004), head=(3, 2, 0)))))
    hold("restL", 5.2, back({**LEFT, **HANG}, (0.45, dict(root=(-0.053, 0, 0.004), head=(-3, 1, 0)))))
    # Arms wrapped round oneself against the cold.
    fold = dict(rp=(-0.10, -0.235, -0.225), rd=(-0.35, 0.92, -0.05), lp=(0.12, -0.275, -0.215), ld=(0.35, 0.92, -0.05), re=(0.75, -0.65, -0.1), le=(-0.75, -0.65, -0.1), rg=0.45, lg=0.45)
    hold("cold", 3.0, back({**RIGHT, **fold, "spine": (-3, 11, 4), "head": (0, 9, 0)}, (0.3, dict(root=(0.03, -0.012, 0), spine=(-1, 13, 3))), (0.6, dict(root=(0.045, -0.004, 0)))), breathe=1.8)
    hold("holdSelf", 4.4, back({**LEFT, **HANG, "rp": (-0.13, -0.27, -0.185), "rd": (0.1, 0.5, -0.8), "re": (0.7, -0.7, 0.1), "rg": 0.6}, (0.5, dict(head=(8, 5, 0)))))
    # Hand before the mouth, the other arm across the belly.
    hold("mouth", 3.8, back({**RIGHT, "rp": (0.035, 0.155, -0.175), "rd": (-0.75, 0.62, 0.1), "re": (0.6, -0.8, -0.1), "rg": 0.12, "lp": (0.14, -0.25, -0.20), "ld": (0.4, 0.9, -0.1), "le": (-0.75, -0.6, 0), "lg": 0.4, "head": (0, 5, 0)}, (0.4, dict(head=(-7, 7, 2), spine=(-6, 7, 6))), (0.7, dict(head=(4, 6, -1)))), breathe=1.7)
    hold("handsHead", 4.0, back({**EVEN, "rp": (0.115, 0.355, 0.015), "rd": (-0.75, 0.5, 0.35), "re": (1, 0.05, -0.35), "lp": (-0.115, 0.355, 0.015), "ld": (0.75, 0.5, 0.35), "le": (-1, 0.05, -0.35), "rg": 0.12, "lg": 0.12, "spine": (0, -2, 0), "head": (0, -4, 0)}, (0.35, dict(hips=(8, 1, 0), head=(9, 0, 2))), (0.7, dict(hips=(-7, 1, 0), head=(-8, -2, -2)))), breathe=1.8)
    # Filming: phone in front of the face, elbows tucked in. It drops a little when he forgets it.
    phone = dict(rp=(0.055, 0.115, -0.395), rd=(-0.92, 0.35, 0.1), re=(0.45, -0.9, 0.0), rg=0.55, lp=(-0.055, 0.075, -0.385), ld=(0.9, 0.35, 0.1), le=(-0.45, -0.9, 0), lg=0.4)
    hold("phoneFilm", 5.6, back({**LEFT, **phone, "head": (0, -2, 0)}, (0.35, dict(rp=(0.065, 0.125, -0.40), lp=(-0.045, 0.085, -0.39), hips=(-9, 0, 4))), (0.62, dict(rp=(0.06, 0.03, -0.35), lp=(-0.05, -0.005, -0.34), head=(4, -7, 0))), (0.85, dict(rp=(0.055, 0.115, -0.395), lp=(-0.055, 0.075, -0.385)))), prop="phone")
    hold("phoneCall", 4.6, back({**RIGHT, **HANG, "rp": (0.115, 0.165, -0.035), "rd": (-0.1, 0.92, 0.25), "re": (0.8, -0.6, -0.2), "rg": 0.6, "head": (-5, 7, 5), "lp": (0.10, -0.27, -0.20), "ld": (0.5, 0.85, 0), "le": (-0.8, -0.6, 0)}, (0.3, dict(hips=(14, 2, -3), head=(8, 9, 5))), (0.65, dict(hips=(-10, 0, -4), head=(-14, 3, 5)))), prop="phone")
    # Talking to somebody, hands half way up.
    say = dict(rp=(0.20, -0.22, -0.32), rd=(-0.55, 0.45, -0.7), re=(0.5, -0.85, 0.2), lp=(-0.21, -0.27, -0.27), ld=(0.55, 0.45, -0.7), le=(-0.5, -0.85, 0.2), rg=0.15, lg=0.2)
    hold("talk", 3.6, back({**LEFT, **say}, (0.18, dict(rp=(0.27, -0.13, -0.33), head=(5, 0, 2))), (0.36, dict(rp=(0.17, -0.27, -0.33), lp=(-0.27, -0.18, -0.30))), (0.58, dict(rp=(0.30, -0.16, -0.27), lp=(-0.19, -0.29, -0.29), head=(-6, 2, -2))), (0.8, dict(rp=(0.18, -0.21, -0.35)))), breathe=1.3)
    hold("point", 3.4, back({**LEFT, **HANG, "rp": (0.13, -0.005, -0.565), "rd": (-0.85, 0.5, 0), "re": (0.6, -0.8, 0), "rg": 0.55, "hips": (12, 2, 3)}, (0.22, dict(rp=(0.14, 0.03, -0.575), head=(0, 0, 0))), (0.45, dict(rp=(0.13, -0.02, -0.55), head=(26, 0, 0))), (0.7, dict(rp=(0.135, 0.03, -0.575), head=(4, 0, 0)))), breathe=1.4, finger=True)
    # "This way": the whole arm sweeps from out in front back over the shoulder.
    hold("waveOn", 1.5, back({**EVEN, **HANG, "hips": (-24, 3, 0), "rp": (0.30, 0.10, -0.46), "rd": (-0.4, 0.8, 0.3), "re": (0.8, -0.6, 0), "rg": 0.1, "head": (14, 0, 0)}, (0.35, dict(rp=(0.24, 0.24, -0.18), rd=(-0.6, 0.6, 0.5), hips=(-30, 1, 0))), (0.55, dict(rp=(0.20, 0.17, -0.06), hips=(-34, 0, 0))), (0.8, dict(rp=(0.33, 0.02, -0.38)))))
    hold("waveHelp", 1.3, back({**EVEN, "rp": (0.26, 0.50, -0.06), "rd": (-0.8, 0.4, 0.1), "re": (1, 0.1, 0), "lp": (-0.26, 0.50, -0.06), "ld": (0.8, 0.4, 0.1), "le": (-1, 0.1, 0), "rg": 0.05, "lg": 0.05, "head": (0, -8, 0)}, (0.5, dict(rp=(0.06, 0.55, -0.12), lp=(-0.06, 0.55, -0.12), root=(0, -0.03, 0)))), breathe=1.2)
    # Coughing: bent over, a fist at the mouth, a hand on the knee.
    bent = dict(root=(0, -0.06, 0.07), hips=(-8, 24, 0), spine=(-4, 24, 0), head=(0, 26, 0), lf=(-0.13, -0.10, 8, 0, 0), rf=(0.14, 0.08, -20, 0, 0), rp=(0.045, 0.06, -0.21), rd=(-0.8, 0.5, 0), re=(0.8, -0.6, 0), rg=0.95, lp=(-0.16, -0.50, -0.20), ld=(0.8, 0.1, -0.5), le=(-0.8, 0, 0.5), lg=0.4)
    hold("cough", 3.2, back(bent, (0.07, dict(spine=(-4, 35, 0), head=(0, 34, 0)), "in"), (0.14, dict(spine=(-4, 25, 0))), (0.21, dict(spine=(-4, 37, 0), head=(0, 36, 0)), "in"), (0.30, dict(spine=(-4, 26, 0), head=(0, 28, 0))), (0.37, dict(spine=(-4, 34, 0)), "in"), (0.55, dict(spine=(-4, 20, 0), head=(0, 18, 0), root=(0, -0.045, 0.06)))), breathe=1.0)
    hold("knees", 3.0, back({**bent, "rp": (0.17, -0.49, -0.21), "rd": (-0.8, 0.1, -0.5), "re": (0.8, 0, 0.5), "rg": 0.4, "head": (0, 14, 0)}, (0.5, dict(spine=(-3, 19, 0)))), breathe=2.6)
    hold("bang", 1.7, back({**EVEN, "lf": (-0.13, -0.14, 6, 0, 0), "rf": (0.15, 0.14, -24, 0, 0), "spine": (0, 8, 0), "lp": (-0.17, 0.02, -0.42), "ld": (0.4, 0.9, -0.1), "le": (-0.6, -0.8, 0), "lg": 0.1, "rp": (0.17, 0.17, -0.29), "rd": (-0.75, 0.6, 0.2), "re": (0.8, -0.6, 0), "rg": 1.0}, (0.13, dict(rp=(0.12, 0.10, -0.47)), "in"), (0.27, dict(rp=(0.17, 0.18, -0.29))), (0.40, dict(rp=(0.12, 0.09, -0.47)), "in"), (0.54, dict(rp=(0.18, 0.18, -0.28))), (0.67, dict(rp=(0.12, 0.10, -0.47), head=(0, -3, 0)), "in")))
    hold("listen", 4.0, back({**EVEN, "spine": (0, 9, 0), "head": (62, 2, 6), "lp": (-0.13, 0.06, -0.40), "ld": (0.3, 0.95, 0), "le": (-0.7, -0.7, 0), "lg": 0.05, "rp": (0.15, -0.02, -0.39), "rd": (-0.3, 0.95, 0), "re": (0.7, -0.7, 0), "rg": 0.05}, (0.5, dict(head=(58, 5, 8)))))
    # A shawl or coat held shut at the breast.
    hold("wrap", 4.2, back({**RIGHT, "rp": (0.025, -0.135, -0.205), "rd": (-0.65, 0.7, -0.1), "re": (0.7, -0.75, 0), "rg": 0.95, "lp": (-0.02, -0.19, -0.215), "ld": (0.65, 0.7, -0.1), "le": (-0.7, -0.75, 0), "lg": 0.95, "spine": (-3, 9, 4), "head": (0, 5, 0)}, (0.4, dict(root=(0.035, -0.008, 0), head=(6, 7, 0)))), breathe=1.6)
    hold("child", 4.4, back({**RIGHT, "spine": (-4, -5, 7), "lp": (-0.02, -0.20, -0.27), "ld": (0.9, 0.35, -0.2), "le": (-0.7, -0.7, 0), "lg": 0.3, "rp": (0.01, 0.0, -0.265), "rd": (-0.5, 0.8, 0), "re": (0.75, -0.65, 0), "rg": 0.12, "head": (8, 8, 6)}, (0.5, dict(root=(0.02, -0.006, 0), hips=(8, 0, -2), head=(3, 5, 5)))), carries="child")
    hold("bag", 4.8, back({**LEFT, **HANG, "rp": (0.245, -0.55, -0.02), "rg": 1.0, "spine": (4, 3, -7)}, (0.5, dict(head=(10, 2, 0)))), carries="bag")
    # Two who hold each other. The second stands turned round, 0.34 m in front of the first.
    hold("hugA", 5.0, back({**EVEN, "spine": (4, 9, 3), "head": (24, 14, 8), "rp": (0.045, -0.05, -0.46), "rd": (-0.9, 0.35, 0.1), "re": (0.9, -0.3, -0.2), "lp": (-0.03, -0.22, -0.45), "ld": (0.9, 0.3, 0.1), "le": (-0.9, -0.4, -0.2), "rg": 0.15, "lg": 0.15}, (0.5, dict(root=(0.02, -0.008, 0), spine=(4, 11, 4)))), pair="hugB", breathe=1.4)
    hold("hugB", 5.0, back({**EVEN, "spine": (-4, 10, 3), "head": (28, 20, 8), "rp": (0.06, -0.17, -0.42), "rd": (-0.9, 0.3, 0.2), "re": (0.8, -0.6, 0), "lp": (-0.06, -0.10, -0.40), "ld": (0.9, 0.3, 0.2), "le": (-0.8, -0.6, 0), "rg": 0.3, "lg": 0.3}, (0.5, dict(root=(-0.02, -0.010, 0), spine=(-4, 12, 3)))), pair="hugA", breathe=2.0)
    hold("armRound", 4.6, back({**RIGHT, **HANG, "lp": (-0.42, -0.01, -0.13), "ld": (-0.2, 0.3, -0.9), "le": (-0.2, -0.95, 0.2), "lg": 0.3, "head": (18, 4, 6)}, (0.5, dict(head=(10, 2, 4)))))


def low():
    sit = dict(root=(0, -0.62, 0.10), hips=(0, -4, 0), spine=(0, 20, 0), head=(0, 6, 0), lf=(-0.14, -0.30, 8, 0, 0), rf=(0.15, -0.34, -10, 0, 0))   # a kerb is 0.17 m high
    arms = dict(rp=(0.13, -0.30, -0.36), rd=(-0.8, 0.0, -0.5), re=(0.9, -0.3, 0.1), lp=(-0.12, -0.31, -0.35), ld=(0.8, 0.0, -0.5), le=(-0.9, -0.3, 0.1), rg=0.35, lg=0.35)
    hold("kerb", 5.0, back({**sit, **arms}, (0.35, dict(head=(12, 12, 0))), (0.7, dict(head=(-14, 2, 0), spine=(-3, 18, 0)))), at="low", breathe=1.4)
    hold("kerbHead", 4.0, back({**sit, "spine": (0, 33, 0), "head": (0, 38, 0), "rp": (0.085, 0.10, -0.23), "rd": (-0.6, 0.7, 0.2), "re": (0.7, -0.7, -0.1), "lp": (-0.085, 0.10, -0.23), "ld": (0.6, 0.7, 0.2), "le": (-0.7, -0.7, -0.1), "rg": 0.15, "lg": 0.15}, (0.5, dict(spine=(3, 36, 0)))), at="low", breathe=2.0)
    hold("kerbWrap", 4.4, back({**sit, "rp": (0.03, -0.12, -0.22), "rd": (-0.65, 0.7, -0.1), "re": (0.7, -0.75, 0), "rg": 0.95, "lp": (-0.02, -0.19, -0.225), "ld": (0.65, 0.7, -0.1), "le": (-0.7, -0.75, 0), "lg": 0.95, "head": (0, 10, 0)}, (0.5, dict(root=(0, -0.62, 0.075), spine=(0, 25, 0)))), at="low", breathe=1.6)
    floor = dict(root=(0, -0.80, 0.16), hips=(0, -16, 0), spine=(0, 22, 0), head=(0, 6, 0), lf=(-0.13, -0.30, 6, 0, 0), rf=(0.14, -0.35, -8, 0, 0))
    hold("floor", 5.0, back({**floor, **arms}, (0.4, dict(head=(18, 10, 0))), (0.75, dict(head=(-12, 4, 0)))), at="low", breathe=1.4)
    hold("floorHug", 4.6, back({**floor, "spine": (0, 36, 0), "head": (0, 30, 0), "rp": (0.02, -0.28, -0.42), "rd": (-0.9, 0.2, -0.1), "re": (0.8, -0.4, 0), "lp": (-0.03, -0.31, -0.40), "ld": (0.9, 0.2, -0.1), "le": (-0.8, -0.4, 0), "rg": 0.5, "lg": 0.5}, (0.5, dict(spine=(0, 39, 0)))), at="low", breathe=2.2)
    chair = dict(root=(0, -0.44, 0.04), hips=(0, -8, 0), spine=(0, 14, 0), head=(0, 6, 0), lf=(-0.13, -0.42, 6, 0, 0), rf=(0.13, -0.44, -7, 0, 0))
    hold("chair", 5.0, back({**chair, "rp": (0.13, -0.38, -0.33), "rd": (-0.5, 0.0, -0.8), "re": (0.8, -0.5, 0.3), "lp": (-0.13, -0.38, -0.33), "ld": (0.5, 0.0, -0.8), "le": (-0.8, -0.5, 0.3), "rg": 0.3, "lg": 0.3}, (0.45, dict(head=(14, 5, 0)))), at="low", breathe=1.2)
    kneel = dict(root=(0, -0.50, 0), hips=(-10, 18, 0), spine=(0, 22, 0), head=(0, 28, 0), lf=(-0.15, -0.26, 6, 0, 0), rf=(0.14, 0.34, -10, 0.06, 62))
    hold("tend", 2.6, back({**kneel, "rp": (0.10, -0.48, -0.38), "rd": (-0.8, 0.1, -0.5), "re": (0.8, -0.5, 0.2), "rg": 0.3, "lp": (-0.10, -0.48, -0.38), "ld": (0.8, 0.1, -0.5), "le": (-0.8, -0.5, 0.2), "lg": 0.3}, (0.3, dict(rp=(0.05, -0.51, -0.42), root=(0, -0.51, -0.02))), (0.6, dict(lp=(-0.16, -0.46, -0.36), rp=(0.12, -0.49, -0.40), head=(10, 14, 0)))), at="low", breathe=1.2)
    hide = dict(root=(0, -0.50, 0.05), hips=(-14, 26, 0), spine=(0, 30, 0), head=(0, -14, 0), lf=(-0.15, -0.20, 8, 0, 0), rf=(0.15, 0.24, -14, 0.045, 40))
    hold("hide", 3.4, back({**hide, "rp": (0.15, -0.10, -0.33), "rd": (-0.4, 0.9, 0), "re": (0.7, -0.7, 0), "rg": 0.2, "lp": (-0.15, -0.38, -0.30), "ld": (0.6, 0.3, -0.7), "le": (-0.8, -0.5, 0), "lg": 0.3}, (0.3, dict(head=(24, -12, 0))), (0.6, dict(head=(-22, -12, 0), root=(0, -0.48, 0.05)))), at="low", breathe=2.4)
    hold("cower", 2.2, back({**hide, "root": (0, -0.58, 0.05), "spine": (0, 40, 0), "head": (0, 36, 0), "rp": (0.10, 0.24, -0.10), "rd": (-0.8, 0.4, 0.3), "re": (0.8, -0.3, -0.6), "lp": (-0.10, 0.24, -0.10), "ld": (0.8, 0.4, 0.3), "le": (-0.8, -0.3, -0.6), "rg": 0.2, "lg": 0.2}, (0.4, dict(root=(0.01, -0.585, 0.05), spine=(0, 42, 0)))), at="low", breathe=2.6)
    hold("yield", 3.4, back({**EVEN, "root": (0, -0.49, 0.06), "hips": (0, 4, 0), "spine": (0, 8, 0), "head": (0, 10, 0), "lf": (-0.13, 0.36, 4, 0.05, 66), "rf": (0.13, 0.37, -4, 0.05, 66), "rp": (0.115, 0.335, 0.02), "rd": (-0.75, 0.5, 0.35), "re": (1, 0.05, -0.35), "lp": (-0.115, 0.335, 0.02), "ld": (0.75, 0.5, 0.35), "le": (-1, 0.05, -0.35), "rg": 0.12, "lg": 0.12}, (0.5, dict(head=(8, 14, 0)))), at="low", breathe=1.8)
    # On the back, one knee up, a hand on the wound.
    lie = dict(root=(0, -0.845, 0.0), hips=(0, -88, 0), spine=(0, 5, 0), head=(18, -76, 0), lf=(-0.12, -0.88, 14, 0.02, -78), rf=(0.17, -0.50, -8, 0.0, -10), rp=(0.04, 0.16, 0.38), rd=(-0.8, 0.0, -0.4), re=(0.9, 0.3, 0.2), rg=0.35, lp=(-0.40, -0.07, 0.24), ld=(0.2, 0.2, -0.9), le=(-0.9, -0.3, 0), lg=0.3)
    hold("lie", 4.0, back(lie, (0.5, dict(head=(-14, -72, 0), rf=(0.15, -0.52, -8, 0, -8)))), at="low", breathe=1.4)


def busy():
    chair = dict(root=(0, -0.44, 0.04), hips=(0, -8, 0), spine=(0, 20, 0), head=(0, 26, 0), lf=(-0.13, -0.42, 6, 0, 0), rf=(0.13, -0.44, -7, 0, 0)); on = dict(re=(0.8, -0.5, 0.3), le=(-0.8, -0.5, 0.3), rd=(-0.6, 0.2, -0.75), ld=(0.6, 0.2, -0.75), rg=0.6, lg=0.3)
    hold("desk", 3.2, back({**chair, **on, "rp": (0.10, -0.26, -0.38), "lp": (-0.13, -0.28, -0.36)}, (0.2, dict(rp=(0.05, -0.25, -0.40))), (0.4, dict(rp=(0.13, -0.27, -0.37))), (0.6, dict(rp=(0.06, -0.26, -0.41), head=(4, 24, 0))), (0.8, dict(lp=(-0.09, -0.27, -0.39)))), at="low")
    hold("work", 2.8, back({**EVEN, **on, "root": (0, -0.03, 0.03), "hips": (0, 13, 0), "spine": (0, 17, 0), "head": (0, 24, 0), "lf": (-0.13, -0.12, 6, 0, 0), "rf": (0.13, 0.08, -14, 0, 0), "rp": (0.12, -0.30, -0.40), "lp": (-0.13, -0.31, -0.38)}, (0.22, dict(rp=(0.05, -0.27, -0.44), lp=(-0.10, -0.33, -0.40))), (0.45, dict(rp=(0.17, -0.31, -0.38), head=(8, 22, 0))), (0.7, dict(rp=(0.07, -0.30, -0.43), lp=(-0.18, -0.29, -0.37), head=(-6, 25, 0)))))
    hold("haul", 3.0, back({**EVEN, "spine": (0, -3, 0), "rp": (0.17, -0.37, -0.28), "rd": (-0.9, 0.1, -0.3), "re": (0.7, -0.5, 0.5), "lp": (-0.17, -0.37, -0.28), "ld": (0.9, 0.1, -0.3), "le": (-0.7, -0.5, 0.5), "rg": 0.8, "lg": 0.8}, (0.5, dict(root=(0.01, -0.012, 0)))))
    # A full bowl: both hands round it, elbows at the ribs, eyes on it. It is the arms that count, the legs walk.
    hold("bowl", 3.6, back({**EVEN, "spine": (0, 6, 0), "head": (0, 20, 0), "rp": (0.082, -0.27, -0.30), "rd": (-0.35, 0.85, -0.35), "re": (0.6, -0.8, 0.3), "lp": (-0.082, -0.27, -0.30), "ld": (0.35, 0.85, -0.35), "le": (-0.6, -0.8, 0.3), "rg": 0.32, "lg": 0.32}, (0.35, dict(head=(4, 12, 0))), (0.55, dict(rp=(0.082, -0.266, -0.302), lp=(-0.082, -0.266, -0.302)))), breathe=0.6)
    hold("pull", 1.8, back({**EVEN, "root": (0, -0.13, 0.12), "hips": (-26, -10, 0), "spine": (-6, -4, 0), "lf": (-0.10, -0.32, 4, 0, 0), "rf": (0.16, 0.22, -44, 0, 0), "rp": (0.05, -0.20, -0.42), "rd": (-0.2, 0.9, -0.2), "re": (0.7, -0.7, 0.2), "rg": 1.0, "lp": (-0.02, -0.17, -0.52), "ld": (0.2, 0.9, -0.2), "le": (-0.7, -0.7, 0), "lg": 1.0}, (0.45, dict(root=(0, -0.16, 0.20), spine=(-10, -10, 0), rp=(0.09, -0.24, -0.28), lp=(0.02, -0.20, -0.37)))))


def water():
    """In the water and out of it. Made by hand, CC0. Place somebody 1.24 m below the surface (gestures.py SURFACE), feet and all: then it closes over the shoulders."""
    import gestures as G
    # The breast stroke of the soldiers.
    n = len(CLIPS); G.water(); mine = CLIPS[n:]; del CLIPS[n:]; add("swim", mine[0]["poses"], True, 0.0, 2.2, at="low")

    def flow(name, seconds, base, more, fps=12, **tracks):
        k = int(seconds * fps); add(name, [G.solve({**G.STAND, **base, **{q: G.curve(v, i / k, True) for q, v in tracks.items()}, **more(2 * np.pi * i / k)}) for i in range(k)], True, 0.0, seconds, at="low")
    # A life jacket holds him by the chest: leaning back, the chin on the collar, the arms lie on the water, and the legs ride a bicycle that is not there.
    def bob(a):
        hand = lambda s, q: (s * (0.52 + 0.05 * np.sin(q)), 0.02 + 0.02 * np.sin(2 * q), -0.2 + 0.08 * np.cos(q)); foot = lambda s, q: (s * 0.13, -0.36 + 0.13 * np.sin(q), s * -8, 0.28 + 0.08 * np.cos(q), 26 + 14 * np.sin(q + 0.8))
        return dict(rp=hand(1, 3 * a), lp=hand(-1, 3 * a + 0.9), rf=foot(1, 4 * a), lf=foot(-1, 4 * a + np.pi))
    flow("afloat", 6.0, dict(rd=(-0.5, 0.3, -0.8), ld=(0.5, 0.3, -0.8), rg=0.08, lg=0.08, re=(0.6, -0.8, 0.2), le=(-0.6, -0.8, 0.2)), bob,
         root=[(0, (0, -0.055, 0.1)), (0.5, (0.01, -0.035, 0.1))], hips=[(0, (0, -54, -2)), (0.5, (4, -51, 2))], spine=[(0, (0, 8, 0)), (0.5, (0, 11, 0))], head=[(0, (0, -26, 0)), (0.3, (14, -23, 3)), (0.55, (4, -28, 0)), (0.8, (-12, -23, -3))])
    # On land in the same jacket: flat on the back and higher in the chest than elsewhere, the head over the collar, one knee up. He breathes as after a long swim.
    def heave(a):
        b = np.sin(6 * a); return dict(spine=(0, -7 - 2.4 * b, 0), rp=(0.06, 0.215 + 0.012 * b, -0.17))
    flow("vest", 5.2, dict(root=(0, -0.812, 0), rd=(-0.85, 0.1, -0.35), ld=(0.25, 0.1, -0.95), rg=0.3, lg=0.25, re=(0.95, -0.1, 0.25), le=(-0.9, -0.2, 0.2), lp=(-0.47, -0.22, -0.2)), heave,
         hips=[(0, (0, -76, 0)), (0.5, (0, -76, 1.5))], head=[(0, (0, -66, 0)), (0.3, (16, -64, 4)), (0.6, (10, -66, 2)), (0.85, (-6, -64, 0))],
         lf=[(0, (-0.15, -0.8, 16, 0, -34)), (0.5, (-0.15, -0.8, 19, 0, -34))], rf=[(0, (0.17, -0.47, -10, 0, -6)), (0.5, (0.15, -0.49, -8, 0, -6))])
    # A parcel under the left arm: the fingers under its edge, the other hand on it, so that nobody takes it from him. Only the arms count, the legs walk.
    hold("parcel", 5.0, back({**EVEN, "spine": (3, 4, -2), "head": (0, 4, 0), "lp": (-0.27, -0.50, -0.13), "ld": (0.5, 0.05, -0.85), "le": (-0.8, 0.1, 0.6), "lg": 0.55, "rp": (-0.125, -0.33, -0.222), "rd": (-0.55, 0.8, 0.15), "re": (0.75, -0.65, 0.1), "rg": 0.14},
                             (0.4, dict(head=(10, 14, 3))), (0.5, dict(rp=(-0.135, -0.31, -0.227))), (0.75, dict(head=(-4, 3, 0)))), carries="parcel")


def clinging():
    """A child on an adult's arm: legs round the waist, arms round the neck, the head on the shoulder."""
    c = dict(root=(0, 0, 0), hips=(0, 6, 0), spine=(0, 8, 0), head=(38, 10, 14), lf=(-0.27, -0.24, 30, 0.42, 20), rf=(0.27, -0.24, -30, 0.42, 20), rp=(0.10, 0.03, -0.38), rd=(-0.9, 0.3, 0.1), re=(0.9, -0.3, 0), lp=(-0.09, -0.01, -0.37), ld=(0.9, 0.3, 0.1), le=(-0.9, -0.3, 0), rg=0.3, lg=0.3)
    hold("cling", 4.2, back(c, (0.5, dict(spine=(0, 10, 0), head=(34, 13, 12)))), at="low", breathe=1.3)


def once():
    f = {**EVEN, **HANG}
    keyed("flinch", 1.1, [(0, f), (0.13, dict(root=(0, -0.10, 0.03), spine=(0, 24, 0), head=(16, 20, 0), rp=(0.14, 0.16, -0.20), rd=(-0.5, 0.8, 0.2), re=(0.8, -0.5, -0.3), lp=(-0.14, 0.13, -0.20), ld=(0.5, 0.8, 0.2), le=(-0.8, -0.5, -0.3)), "out"), (0.45, dict(root=(0, -0.085, 0.03), spine=(0, 20, 0))), (1, f, "s")], at="once")


def step(name, file, like=None, **o):
    out = gait(name, file, at="move", **o)
    if out is None:
        raise SystemExit(f"{name}: no clean cycle in {file}")
    # Left foot down first in every gait, so that one blends into another without crossing the feet.
    c = CLIPS[-1]; z = np.array([p.pos("footL")[2] - p.pos("footR")[2] for p in out]); s = int(np.argmin(z)); c["poses"] = out[s:] + out[:s]; return c["poses"]


def moving():
    step("walk", "16_15", lean=1); step("stroll", "07_01", lean=1); step("limp", "91_16", lean=2); step("drag", "91_25", lean=3); step("holdSide", "91_26", lean=5); step("scared", "91_32", lean=5)
    run = step("run", "09_01", lean=4); fast = step("dash", "35_22", lean=5); step("trot", "16_35", lean=4)
    # Panic: a look back over the shoulder in every second step, arms that no longer keep time. Walking quickly and looking back.
    for name, src, base, turn_, lift in (("panic", fast, "dash", 58, 0.0), ("lookBack", next(c for c in CLIPS if c["name"] == "walk")["poses"], "walk", 74, 0.0)):
        c = next(c for c in CLIPS if c["name"] == base); two = []
        for i in range(2 * len(src)):
            p = src[i % len(src)].copy(); t = i / (2 * len(src)); k = float(smooth(0.10, 0.28, t) * smooth(0.72, 0.52, t)); [p.spread(b, axis_angle((0, 1, 0), turn_ * k * s)) for b, s in (("spine2", 0.12), ("chest", 0.20), ("neck", 0.26), ("head", 0.42))]; two.append(p)
        add(name, two, True, c["stride"] * 2, c["seconds"] * 2 * (0.9 if name == "lookBack" else 1), at="move")


def write(out):
    rows, meta, start = [], [], 0
    for c in CLIPS:
        poses = c["poses"] if c["poses"] is not None else bake(c["job"]); prev = None
        for p in poses:
            L = p.local(); r = np.array([quat(L[i]) for i in STORE]); r = r if prev is None else np.where(((r * prev).sum(1) < 0)[:, None], -r, r); prev = r; rows.append(np.concatenate([r.ravel(), p.root - REST[0]]))
        meta.append({k: v for k, v in c.items() if k in ("name", "loop", "stride", "seconds", "at", "pair", "prop", "carries", "finger")} | dict(start=start, count=len(poses))); start += len(poses)
    a = np.array(rows, np.float32); q = np.clip(np.round(a[:, :112] * 32767), -32767, 32767).astype("<i2"); pos = np.clip(np.round(a[:, 112:] * 8192), -32767, 32767).astype("<i2"); (out / "motion.bin").write_bytes(np.concatenate([q, pos, np.zeros((len(a), 1), "<i2")], 1).tobytes())
    sys.path.insert(0, str(HERE.parent / "players")); import base as B
    json.dump(dict(names=B.NAMES, parents=B.PARENT, rest=[[round(float(x), 5) for x in B.J[n]] for n in B.NAMES], clips=meta), open(out / "motion.json", "w")); print(len(meta), "clips,", len(a), "frames,", (out / "motion.bin").stat().st_size // 1000, "KB"); return a


if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/people/next"); out.mkdir(parents=True, exist_ok=True); CLIPS.clear(); standing(); low(); busy(); water(); clinging(); once(); moving(); write(out)
    for c in CLIPS:
        if c["stride"]:
            print(c["name"], round(c["stride"] / c["seconds"], 2), "m/s")
