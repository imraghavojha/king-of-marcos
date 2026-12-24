"""Says which solid things of the model stand inside each other, in a doorway or over a hole. Run it after a change to rooms.py: python3 clash.py"""
import math
import sys

import model  # noqa: F401  builds everything first
from plan import *
from shell import holes


def corners(p, grow_=0.0):
    w, h, t = p.props["size"]; d = t if p.kind not in ("floor", "stair", "roof") else h
    a, b = w / 2 + grow_, d / 2 + grow_; c, s = math.cos(p.yaw), math.sin(p.yaw)
    return [(p.center[0] + x * c - y * s, p.center[1] + x * s + y * c) for x, y in ((-a, -b), (a, -b), (a, b), (-a, b))]


def span(p):
    w, h, t = p.props["size"]; v = (t if p.kind in ("floor", "stair", "roof") else h) / 2
    return p.center[2] - v, p.center[2] + v


def meet(a, b):
    for r in (a, b):
        for (ax, ay), (bx, by) in zip(r, r[1:] + r[:1]):
            n = (by - ay, ax - bx); l = math.hypot(*n); one, two = [[(x * n[0] + y * n[1]) / l for x, y in q] for q in (a, b)]
            if max(one) < min(two) + 0.02 or max(two) < min(one) + 0.02: return False
    return True


solid_ = [p for p in KIT.panels if p.kind == "parapet" and not p.name.startswith(("pallet", "cast", "arch", "skip", "loader", "heap")) and ".p" not in p.name]
hard = [p for p in KIT.panels if p.kind in ("column", "wall", "partition", "parapet", "stair") and not p.name.startswith(("fill", "pier", "pad", "skip", "cast", "arch", "loader"))]
bad = 0
for p in solid_:
    lo, hi = span(p); me = corners(p); k = min(range(9), key=lambda i: abs(Z[i] - lo))
    for q in hard:
        if q is p or q.kind == "parapet" and q.name >= p.name and q in solid_ or math.dist(p.center[:2], q.center[:2]) > 9: continue
        a, b = span(q)
        if q.kind == "stair": a, b = a + 0.4, b
        if b < lo + 0.05 or a > hi - 0.05: continue
        if meet(me, corners(q)):
            o = q.props.get("opening")
            print(f"{p.name} at {p.center[0]:.1f},{p.center[1]:.1f} stands in {q.name} at {q.center[0]:.1f},{q.center[1]:.1f}" + (" (doorway)" if o else "")); bad += 1
        elif q.props.get("opening") and q.props["opening"][1] < -q.props["size"][1] / 2 + 0.4 and meet(corners(p, 0.75), corners(q)):
            c, s = math.cos(q.yaw), math.sin(q.yaw); o = q.props["opening"]; m = (o[0] + o[2]) / 2; w = (o[2] - o[0]) / 2; gate = [(q.center[0] + x * c - y * s, q.center[1] + x * s + y * c) for x, y in ((m - w, -0.85), (m + w, -0.85), (m + w, 0.85), (m - w, 0.85))]
            if meet(me, gate): print(f"{p.name} at {p.center[0]:.1f},{p.center[1]:.1f} blocks the door of {q.name} at {q.center[0]:.1f},{q.center[1]:.1f}"); bad += 1
    if 0 < k and lo > -4:
        for h in holes(k):
            if meet(me, [(h[0], h[1]), (h[2], h[1]), (h[2], h[3]), (h[0], h[3])]) and abs(lo - Z[k]) < 0.3: print(f"{p.name} hangs over a hole {h} on floor {k}"); bad += 1
print(bad, "clashes among", len(solid_), "solid things")
sys.exit(bad > 0)
