"""Cibolo Hall. python3 tools/city/heroes/dorm-cibolo/model.py

Alamito's sister: the same bars, bent the other way round the same court. The entrance is on the outer corner, between two grey boxes; in the inner corner
stands a low room of glass. What is measured and what is guessed is in NOTES.md; everything both halls share is in ../dorm-alamito.
"""
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent; SHARED = HERE.parent / "dorm-alamito"
sys.path[:0] = [str(HERE), str(HERE.parent / "dorm-san-jacinto"), str(HERE.parent / "science-kit")]
from lab import *  # noqa: E402,F403
import lab  # noqa: E402
import rooms  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
def run(path): exec(compile(path.read_text(), path.name, "exec"), globals())
run(SHARED / "bars.py"); run(SHARED / "commons.py")

# ---- The survey's outline. The east wing lies along x; the south wing leaves it at 104.7 degrees. I_ is the inner corner in the court.
I_ = (-13.73, 18.22); WE, WS, BEND = 14.98, 15.27, math.radians(255.29); A = Leg("a", lab.Frame(-13.73, I_[1] + WE / 2, 0.0), WE, 51.56, 3.3, 5.85, 15, -1, -1, shift=3)
B = Leg("b", lab.Frame(I_[0] + math.sin(BEND) * WS / 2, I_[1] - math.cos(BEND) * WS / 2, BEND), WS, 52.29, 2.85, 5.55, 15, -1, 1, shift=8); LEGS = (A, B)
S0, W1, W5, E0 = B.F(0, -WS / 2), (-33.53, 24.94), (-16.95, 33.2), A.F(0, WE / 2); T_ = lab.Frame(-25.98, 29.96, math.radians(37.4))
CORE = {"stair": (-5.9, -2.1, 0.6), "glass": (-2.1, 2.3), "lift": (2.3, 8.4, 2.4), "back": -5.2, "next": W5}
E1, C0_, C3_ = T_(-9.05, 0), T_(-5.9, 0), T_(8.4, 0); MID = [I_, S0, E1, C0_, T_(-5.9, CORE["back"]), T_(8.4, CORE["back"]), C3_, W5, E0][::-1]
G1, G2 = A.F(2 * A.P, -WE / 2), B.F(2 * B.P, WS / 2)
X_ = (G1[0], G2[1] + (G1[0] - G2[0]) * -math.cos(BEND) / math.sin(BEND)); GLASSROOM = [I_, G2, X_, G1]
FARROOFS = [([g.F(0, -g.W / 2), g.F(g.long, -g.W / 2), g.F(g.long, g.W / 2), g.F(0, g.W / 2)], TOP + 0.3) for g in LEGS] + [([I_, E0, W5, C3_, E1, S0], TOP + 0.3)] + [([T_(u0, CORE["back"]), T_(u1, CORE["back"]), T_(u1, p_), T_(u0, p_)], TT + 0.1) for u0, u1, p_ in (CORE["stair"], CORE["lift"])]
foot = lambda *p: min(land(*q) for q in p) - 0.7
def edgefoot(a, z): n = 8; return min(land(a[0] + (z[0] - a[0]) * i / n, a[1] + (z[1] - a[1]) * i / n) for i in range(n + 1)) - 0.8

GLASS = wide(2.9, 3.2, 0.1); PASS = dict(w=2.8, h=3.1, open=True, deep=0.14)
court = lambda i: PASS if i < 2 else GLASS if i == 2 else window(i * 3)
legwall(A, 1, lambda i: window(i), (bend(W5, E0, A.F(5, WE / 2)), 1), edgefoot(E0, A.F(A.long, WE / 2))); legwall(A, -1, court, (1, bend(A.F(5, -WE / 2), I_, B.F(5, WS / 2))), edgefoot(I_, A.F(A.short, -WE / 2)))
legwall(B, 1, court, (bend(A.F(5, -WE / 2), I_, B.F(5, WS / 2)), 1), edgefoot(I_, B.F(B.long, WS / 2))); legwall(B, -1, lambda i: window(i + 1), (1, bend(B.F(5, -WS / 2), S0, E1)), edgefoot(S0, B.F(B.short, -WS / 2)))
for g in LEGS: endwalls(g, foot(g.F(g.long, g.W / 2), g.F(g.long, 0), g.F(g.short, -g.W / 2), g.F(g.long, -g.W / 2)))
grey = lambda k, s_: BASE_ if k == 0 else GREY; mf_ = foot(S0, E1, C0_, T_(2, 3)) - 0.2; one = lambda n_: (lambda k, n: one_(n, window(k + n_, **(dict(w=1.6, blind=0) if n_ == 3 else {}))))
wall("m0", S0, E1, range(7), one(3), (bend(B.F(5, -WS / 2), S0, E1), bend(S0, E1, C0_)), mf_, grey); wall("m1", E1, C0_, range(7), lambda k, n: cut(n), (bend(S0, E1, C0_), -1), mf_, grey)
wall("m2", C3_, W5, range(7), lambda k, n: cut(n), (bend(T_(8.4, 2.4), C3_, W5), bend(C3_, W5, E0)), mf_, grey); wall("m3", W5, E0, range(7), one(1), (bend(C3_, W5, E0), bend(W5, E0, A.F(5, WE / 2))), mf_, grey)
tower(); core()
for g in LEGS: legfloors(g); legstairs(g); rooftops(g); stairfloors(g)
for k, z in enumerate(LV): sheet(lab.Frame(), f"mf{k}", MID, z, k, PINK if k == 7 else TILE if k == 0 else CARPET, CEIL if k else None, step=6.0, **(dict(thick=0.5) if k == 0 else dict(kind="roof", build="steelDeck") if k == 7 else {}))
# The low room of glass in the inner corner
g3 = lambda k, n: [(n * i / 3, n * (i + 1) / 3, dict(wide(n / 3 - 0.36, 3.2, 0.1), at=n * (i + 0.5) / 3)) for i in range(3)]
g3d = lambda k, n: [(a, e, door(2.0, 2.6, at=o["at"]) if i == 1 else o) for i, (a, e, o) in enumerate(g3(k, n))]
wall("ga", G1, X_, (0,), g3, (-1, bend(G1, X_, G2)), foot(G1, X_), grey, low=0.45); wall("gb", X_, G2, (0,), g3d, (bend(G1, X_, G2), -1), foot(X_, G2), grey, low=0.45)
sheet(lab.Frame(), "gf", GLASSROOM[::-1], L[0], 0, TILE, None, thick=0.6); sheet(lab.Frame(), "groof", GLASSROOM[::-1], L[1], 1, "membrane#8f4a47@0.3", CEIL, kind="roof", build="steelDeck", step=5.0)

FIRST = {A: {1: 2, -1: 3}, B: {1: 3, -1: 2}}  # modules of the ground floor next to the bend that are common rooms
def pairs(text): return {(1 if q[0] == "L" else -1, int(q[1:].split(":")[0])): q.split(":")[1] for q in text.split()}
OPEN = {(A, 0): pairs("L3:bs R4:hb L8:bb R11:lb"), (B, 0): pairs("L4:bl R3:sb R9:bh"),
        (A, 1): pairs("L1:lb R3:bs L6:bh R9:sb L11:bb"), (B, 1): pairs("R1:bb L4:sb R7:hl L10:bb"),
        (A, 2): pairs("R0:hb L3:bb R6:bs L9:lb R12:bb"), (B, 2): pairs("L1:sb R4:bh L8:bb R11:ls"),
        (A, 3): pairs("L2:bb R5:lh L8:sb R10:bb"), (B, 3): pairs("R2:bs L5:hb R8:bb L11:bl R12:sb"),
        (A, 4): pairs("R1:sb L4:bl R8:bb L10:hs"), (B, 4): pairs("L0:bb R3:lb L6:bs R10:hb L12:bb"),
        (A, 5): pairs("L0:bh R3:bb L6:sb R9:bl L12:bb"), (B, 5): pairs("R1:hb L3:sb R6:bb L9:lb"),
        (A, 6): pairs("R2:lb L5:bb R7:hb L9:bs R12:sb"), (B, 6): pairs("L2:bb R5:sb L7:bh R11:bl")}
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
