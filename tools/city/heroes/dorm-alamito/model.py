"""Alamito Hall. python3 tools/city/heroes/dorm-alamito/model.py

Seven floors in a bar 15.6 m deep that bends by 41 degrees round the court it shares with Cibolo Hall. The entrance is on the court side of the bend,
between two grey boxes. What is measured and what is guessed is in NOTES.md; everything both halls share is in bars.py.
"""
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "dorm-san-jacinto"), str(HERE.parent / "science-kit")]
from lab import *  # noqa: E402,F403
import lab  # noqa: E402
import rooms  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
def run(path): exec(compile(path.read_text(), path.name, "exec"), globals())
run(HERE / "bars.py"); run(HERE / "commons.py")

# ---- The survey's outline. The west leg lies along x, the north-east leg is turned by 41.2 degrees; the court is on the inside of the bend.
W_, BEND = 15.57, math.radians(41.2); P1, P2, P4, P5, P6, P7 = (-5.7, -7.73), (8.44, -3.27), (13.54, -18.37), (14.21, -20.52), (1.82, -25.14), (-0.535, -23.3)
A = Leg("a", lab.Frame(-5.7, -15.515, math.pi), W_, 44.99, 2.67, 6.53, 13, -1, -1, pre=(-5.165, 0.0)); m_ = (P2[0] + math.sin(BEND) * W_ / 2, P2[1] - math.cos(BEND) * W_ / 2)
B = Leg("b", lab.Frame(*m_, BEND), W_, 46.26, 3.24, 5.49, 13, 1, 1, shift=5); LEGS = (A, B); Q3 = (17.97, -14.33); B0 = B.F(0, -W_ / 2)
ta = math.atan2(P2[1] - P1[1], P2[0] - P1[0]); T_ = lab.Frame((P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2, ta); TW = math.dist(P1, P2) / 2
CORE = {"stair": (-6.9, -2.3, 1.9), "glass": (-2.3, 2.3), "lift": (2.3, 6.9, 1.9), "back": -3.9}
tin = lambda p: ((p[0] - T_.x) * T_.c + (p[1] - T_.y) * T_.s, -(p[0] - T_.x) * T_.s + (p[1] - T_.y) * T_.c)
A0 = (-5.7, -23.3); MID = [P1, T_(-6.9, 0), T_(-6.9, CORE["back"]), T_(6.9, CORE["back"]), T_(6.9, 0), P2, B0, Q3, P4, P5, P6, P7, A0]
FARROOFS = [([A.F(0, -W_ / 2), A.F(A.long, -W_ / 2), A.F(A.long, W_ / 2), A.F(0, W_ / 2)][::-1], TOP + 0.3), ([B.F(0, -W_ / 2), B.F(B.long, -W_ / 2), B.F(B.long, W_ / 2), B.F(0, W_ / 2)], TOP + 0.3), ([P1, A0, P6, P5, B0, P2], TOP + 0.3), *[([T_(u0, CORE["back"]), T_(u1, CORE["back"]), T_(u1, 1.9), T_(u0, 1.9)], TT + 0.1) for u0, u1 in ((-6.9, -2.3), (2.3, 6.9))]]
foot = lambda *p: min(land(*q) for q in p) - 0.7
def edgefoot(a, z, out=1.0): n = 8; return min(land(a[0] + (z[0] - a[0]) * i / n, a[1] + (z[1] - a[1]) * i / n) for i in range(n + 1)) - 0.8

GLASS = wide(2.95, 3.2, 0.1)
def agr(i): return GLASS if i <= 2 else window(i * 3)
def bgr(i): return GLASS if i <= 2 else window(i * 3 + 1)
E1, E2 = T_(-6.9, 0), T_(6.9, 0)
legwall(A, 1, agr, (bend(P6, P7, A.F(5, W_ / 2)), 1), min(edgefoot(P7, A.F(A.long, W_ / 2)), -2.0)); legwall(A, -1, lambda i: window(i), (1, bend(A.F(5, -W_ / 2), P1, E1)), edgefoot(A.F(0, -W_ / 2), A.F(A.short, -W_ / 2)))
legwall(B, 1, lambda i: window(i + 2), (bend(E2, P2, B.F(5, W_ / 2)), 1), edgefoot(P2, B.F(B.short, W_ / 2))); legwall(B, -1, bgr, (1, bend(B.F(5, -W_ / 2), B0, Q3)), edgefoot(B0, B.F(B.long, -W_ / 2)))
endwalls(A, foot(A.F(A.long, W_ / 2), A.F(A.long, 0), A.F(A.short, -W_ / 2))); endwalls(B, foot(B.F(B.long, -W_ / 2), B.F(B.long, 0), B.F(B.short, W_ / 2)))
big3 = lambda k, n: [(n * i / 4, n * (i + 1) / 4, dict(wide(2.75, 3.2 if k == 0 else 2.4, 0.1 if k == 0 else 0.3), at=n * (i + 0.5) / 4)) for i in range(4)]
bf = foot(P4, P5, P6, P7, Q3) - 0.4; dark = lambda k, s_: BASE_ if k == 0 else GREY
ring_ = [B.F(5, -W_ / 2), B0, Q3, P4, P5, P6, P7, A.F(5, W_ / 2)]; mt = [bend(*ring_[i:i + 3]) for i in range(6)]
wall("m0", B0, Q3, range(7), lambda k, n: cut(n), (mt[0], mt[1]), bf, dark); wall("m1", Q3, P4, range(7), lambda k, n: one_(n, wide(2.75, 3.2 if k == 0 else 2.4, 0.1 if k == 0 else 0.3)), (mt[1], mt[2]), bf, dark); wall("m2", P4, P5, range(7), lambda k, n: cut(n), (mt[2], mt[3]), bf, dark); wall("m3", P5, P6, range(7), big3, (mt[3], mt[4]), bf, dark); wall("m4", P6, P7, range(7), lambda k, n: cut(n), (mt[4], mt[5]), bf, dark)
for tag, p, q in (("m5", P1, E1), ("m6", E2, P2)): wall(tag, p, q, range(7), lambda k, n: cut(n), (bend(A.F(5, -W_ / 2), P1, E1), -1) if tag == "m5" else (-1, bend(E2, P2, B.F(5, W_ / 2))), foot(P1, P2), lambda k, s_: BASE_ if k == 0 else RENDERS[0])
tower(); core()
for g in LEGS: legfloors(g); legstairs(g); rooftops(g); stairfloors(g)
for k, z in enumerate(LV): sheet(lab.Frame(), f"mf{k}", MID, z, k, PINK if k == 7 else TILE if k == 0 else CARPET, CEIL if k else None, step=6.0, **(dict(thick=0.5) if k == 0 else dict(kind="roof", build="steelDeck") if k == 7 else {}))

FIRST = {A: {1: 3, -1: 2}, B: {1: 2, -1: 3}}  # modules of the ground floor next to the bend that are common rooms
OPEN = {(A, 0): {(1, 5): "bs", (-1, 6): "hb"}, (B, 0): {(-1, 6): "bl", (1, 5): "sb"},
        (A, 1): {(1, 1): "bh", (-1, 4): "lb", (1, 8): "sb", (-1, 9): "bb"}, (B, 1): {(1, 2): "bb", (-1, 5): "hb", (1, 9): "bs"},
        (A, 2): {(-1, 1): "bb", (1, 5): "bl", (-1, 8): "hb"}, (B, 2): {(-1, 1): "sb", (1, 6): "bh", (-1, 9): "lb", (1, 10): "bb"},
        (A, 3): {(1, 2): "hb", (-1, 6): "bs", (1, 9): "bb"}, (B, 3): {(1, 1): "lb", (-1, 4): "bb", (1, 7): "bh", (-1, 10): "sb"},
        (A, 4): {(-1, 2): "sb", (1, 4): "bb", (-1, 10): "bl", (1, 9): "hb"}, (B, 4): {(-1, 2): "bb", (1, 5): "sb", (-1, 8): "bh"},
        (A, 5): {(1, 1): "bb", (-1, 5): "bh", (1, 7): "ls"}, (B, 5): {(1, 3): "bs", (-1, 6): "bb", (1, 9): "hb", (-1, 0): "bl"},
        (A, 6): {(-1, 3): "hb", (1, 6): "bb", (-1, 8): "sb", (1, 0): "bl"}, (B, 6): {(1, 0): "bb", (-1, 4): "lb", (1, 7): "bs"}}
for g in LEGS:
    for k in range(7):
        f_ = FIRST[g] if k == 0 else {1: 0, -1: 0}; corridor(g, k, OPEN.get((g, k), {}), f_); dresscorridors(g, k, f_)
        if k: legstart(g, k)
for q in ROOMS: dressroom(*q)
for q in BATHS: dressbath(*q)
dressdoors()
for part in ("middle.py", "outside.py", "occupied.py", "places.py"):
    if (HERE / part).exists(): run(HERE / part)
thresholds(); finish()
