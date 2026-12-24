"""Says which solid things of the model stand inside each other, in a doorway or over a hole. Run it after a change to gear.py, growing.py or camp.py: python3 clash.py"""
import math
import sys

import model  # noqa: F401  builds everything first
from plan import *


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


solid_ = [p for p in KIT.panels if p.kind == "parapet" and True]
hard = [p for p in KIT.panels if p.kind in ("column", "wall", "partition", "parapet", "stair", "rail") and not p.name.startswith(("~",))]
bad = 0
for p in solid_:
    lo, hi = span(p); me = corners(p)
    for q in hard:
        if p.name.startswith("z.bed") and q.name.startswith("cheek") or any(p.name.startswith(k) and q.name.startswith(k) for k in ("o.blind", "z.pipe", "z.spoil", "cheek", "z.stone", "z.bed")): continue  # one thing in several parts
        if q is p or q.kind == "parapet" and q.name >= p.name or math.dist(p.center[:2], q.center[:2]) > 9: continue
        a, b = span(q)
        if q.kind == "stair": a, b = a + 0.4, b
        if b < lo + 0.05 or a > hi - 0.05: continue
        if meet(me, corners(q)): print(f"{p.name} at {p.center[0]:.1f},{p.center[1]:.1f} stands in {q.name} at {q.center[0]:.1f},{q.center[1]:.1f}"); bad += 1
        elif q.props.get("opening") and lo < q.center[2] + q.props["opening"][3] and q.props["opening"][1] < -q.props["size"][1] / 2 + 0.55 and q.props["opening"][3] - q.props["opening"][1] > 1.9:
            c, s = math.cos(q.yaw), math.sin(q.yaw); o = q.props["opening"]; m = (o[0] + o[2]) / 2; w = (o[2] - o[0]) / 2; gate = [(q.center[0] + x * c - y * s, q.center[1] + x * s + y * c) for x, y in ((m - w, -0.85), (m + w, -0.85), (m + w, 0.85), (m - w, 0.85))]
            if meet(me, gate): print(f"{p.name} at {p.center[0]:.1f},{p.center[1]:.1f} blocks the door of {q.name} at {q.center[0]:.1f},{q.center[1]:.1f}"); bad += 1
# The simulation forgets the terrain above a floor, so a floor under the ground is a hole to fall through.
for p in KIT.panels:
    if p.kind in ("floor", "stair") and not p.tilt and not p.name.startswith("footing"):  # a footing has its flight on it
        w, d, t = p.props["size"]; c, s = math.cos(p.yaw), math.sin(p.yaw); top = p.center[2] + t / 2
        deep = max(land(p.center[0] + x * c - y * s, p.center[1] + x * s + y * c) - top for x in (-0.45 * w, 0, 0.45 * w) for y in (-0.45 * d, 0, 0.45 * d))
        if deep > 0.12: print(f"{p.name} at {p.center[0]:.1f},{p.center[1]:.1f} lies {deep:.2f} m under the ground"); bad += 1
print(bad, "clashes among", len(solid_), "solid things")
sys.exit(bad > 0)
