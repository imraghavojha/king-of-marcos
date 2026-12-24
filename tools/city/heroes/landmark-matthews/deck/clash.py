"""Says which solid things of a car park stand in each other, in a doorway or over a hole, and which stand in a lane that drives.json uses.
python3 deck/clash.py <slug>"""
import json
import math
import runpy
import sys
from pathlib import Path

slug = sys.argv[1]; here = Path(__file__).resolve().parents[2] / slug; sys.path.insert(0, str(here)); G = runpy.run_path(str(here / "model.py"))["G"]; P = G.kit.panels


def corners(p):
    w, h, t = p.props["size"]; a, b = w / 2, t / 2; c, s = math.cos(p.yaw), math.sin(p.yaw); return [(p.center[0] + x * c - y * s, p.center[1] + x * s + y * c) for x, y in ((-a, -b), (a, -b), (a, b), (-a, b))]


def span(p): h = p.props["size"][1] / 2; return p.center[2] - h, p.center[2] + h


def meet(a, b):
    for r in (a, b):
        for (ax, ay), (bx, by) in zip(r, r[1:] + r[:1]):
            n = (by - ay, ax - bx); l = math.hypot(*n); one, two = [[(x * n[0] + y * n[1]) / l for x, y in q] for q in (a, b)]
            if max(one) < min(two) + 0.02 or max(two) < min(one) + 0.02: return False
    return True


things = [p for p in P if p.kind == "parapet" and not p.name[0] in "gdr" or p.name.startswith(("mast", "tarp", "o.", "gate"))]; hard = [p for p in P if p.kind in ("column", "wall", "partition", "parapet", "rail") and not p.name.startswith(("foot", "bed", "island"))]; bad = 0
for p in things:
    lo, hi = span(p); me = corners(p)
    for q in hard:
        if q is p or (q in things and q.name >= p.name) or math.dist(p.center[:2], q.center[:2]) > max(p.props["size"][0], q.props["size"][0]) / 2 + 3: continue
        a, b = span(q)
        if b < lo + 0.05 or a > hi - 0.05: continue
        if meet(me, corners(q)): print(f"{p.name} at {p.center[0]:.1f},{p.center[1]:.1f} stands in {q.name} at {q.center[0]:.1f},{q.center[1]:.1f}"); bad += 1
        elif q.props.get("opening") and q.props["opening"][3] - q.props["opening"][1] > 1.9 and q.props["opening"][1] < -q.props["size"][1] / 2 + 0.5:
            o = q.props["opening"]; m, w = (o[0] + o[2]) / 2, (o[2] - o[0]) / 2; c, s = math.cos(q.yaw), math.sin(q.yaw)
            if meet(me, [(q.center[0] + x * c - y * s, q.center[1] + x * s + y * c) for x, y in ((m - w, -0.9), (m + w, -0.9), (m + w, 0.9), (m - w, 0.9))]): print(f"{p.name} at {p.center[0]:.1f},{p.center[1]:.1f} blocks the door of {q.name}"); bad += 1
    k = min(range(len(G.Z)), key=lambda k: abs(G.Z[k] - lo)); f = G.surface(k, *p.center[:2])
    if f.gap(*p.center[:2]) > 0.05: print(f"{p.name} at {p.center[0]:.1f},{p.center[1]:.1f} stands beside the deck"); bad += 1
C = json.loads((here / "cars.json").read_text()); o, yaw = G.kit.info["origin"], G.kit.info["yaw"]; c, s = math.cos(yaw), math.sin(yaw); rings = []
for q in C:  # the parked cars: about 1.95 by 5
    X, Y, W = q["position"]; x, y = (X - o[0]) * c - (W - o[2]) * s, -(X - o[0]) * s - (W - o[2]) * c; dx, dy = -math.sin(q["yaw"]), -math.cos(q["yaw"]); ux, uy = dx * c - dy * s, -dx * s - dy * c; z = Y - o[1]
    rings.append((q, z, [(x + ux * a - uy * b, y + uy * a + ux * b) for a, b in ((2.5, 0.95), (-2.5, 0.95), (-2.5, -0.95), (2.5, -0.95))], (x, y)))
for q, z, ring, at in rings:
    for p in hard:
        a, b = span(p)
        if b > z + 0.3 and a < z + 1.4 and meet(ring, corners(p)): print(f"car {q['model']} at {at[0]:.1f},{at[1]:.1f} stands in {p.name}"); bad += 1
    for name, d in json.loads((here / "drives.json").read_text()).items():
        for (ax, ay, az), (bx, by, bz) in zip(d["points"], d["points"][1:]):
            l = math.hypot(bx - ax, by - ay) or 1; n = (-(by - ay) / l * 1.3, (bx - ax) / l * 1.3)
            if min(az, bz) - 1 < z < max(az, bz) + 1 and abs(az - bz) < 0.5 and meet(ring, [(ax + n[0], ay + n[1]), (bx + n[0], by + n[1]), (bx - n[0], by - n[1]), (ax - n[0], ay - n[1])]): print(f"car {q['model']} at {at[0]:.1f},{at[1]:.1f} stands in the lane of '{name}'"); bad += 1
print(bad, "clashes among", len(things), "solid things and", len(C), "cars"); sys.exit(bad > 0 or not things)
