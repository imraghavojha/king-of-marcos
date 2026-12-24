"""What Chemistry, the Student Health Center and Hines share: ground heights, bearing, small wall pieces. Runs on quad-kit and science-kit."""
import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "science-kit"))
import lab  # noqa: E402
from lab import *  # noqa: E402,F401,F403


class Land:
    """Surveyed ground round a building, heights from its origin (ground.json, from science-kit/ground.ts)."""

    def __init__(self, folder): g = json.loads((Path(folder) / "ground.json").read_text()); self.rows, self.step, self.reach = g["rows"], g["step"], g["reach"]

    def __call__(self, x, y):
        g, st, r = self.rows, self.step, self.reach; u, v = (x + r) / st, (y + r) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
        return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


def bearing(kit, on_=0.5, hang=0.67):
    """What each slab rests on. Slabs take columns, outer walls and concrete cores, never the light walls between rooms: one wall can
    go, a row of columns cannot. Slabs over nothing hang from their neighbours, ring by ring. Same method as landmark-roy/bearing.py."""
    carries = [p for p in kit.panels if p.kind in ("column", "wall") and p.props.get("set") is None or p.kind == "partition" and p.props["build"] in ("tiltUp", "concrete", "block")]; tops = []
    for p in carries:
        if p.props.get("outline"): continue
        w, hh = p.props["size"][0] / 2, p.props["size"][1] / 2; c, s_ = math.cos(p.yaw), math.sin(p.yaw)
        tops.append((p.name, p.center[2] + hh, p.center[2] - hh, p.props["storey"], [(p.center[0] + c * w * t, p.center[1] + s_ * w * t) for t in (-0.96, -0.5, 0, 0.5, 0.96)]))
    ring = lambda p: [(p.center[0] + p.props["outline"][i], p.center[1] + p.props["outline"][i + 1]) for i in range(0, len(p.props["outline"]), 2)] if p.props.get("outline") else [(p.center[0] + a * p.props["size"][0] / 2, p.center[1] + b * p.props["size"][1] / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    def near(r, x, y, d):
        """Inside a convex ring grown by d."""
        n = len(r); side = 1 if area2(r) > 0 else -1
        for (ax, ay), (bx, by) in zip(r, r[1:] + r[:1]):
            l = math.dist((ax, ay), (bx, by)) or 1
            if side * ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / l < -d: return False
        return True
    levels = {}
    for p in kit.panels:
        if p.kind in ("floor", "roof") and p.props["storey"] > 0 and "supports" not in p.props and abs(p.tilt) < 0.01 and p.yaw == 0: levels.setdefault(round(p.center[2] + p.props["size"][2] / 2, 2), []).append(p)
    for z, slabs in levels.items():
        held, first, rings = {}, [], {p.name: ring(p) for p in slabs}
        for p in slabs:
            under = z - p.props["size"][2]
            on = [n for n, top, low, st, pts in tops if low < under - 1.0 and -0.5 < top - under < 1.7 and any(near(rings[p.name], x, y, 0.32) for x, y in pts)]
            if on: held[p.name] = on; first.append(p)
        def touch(p, q):
            """Shares at least 0.6 m of edge."""
            if p is q: return False
            a, c = rings[p.name], rings[q.name]; pts = [(u[0] + (v[0] - u[0]) * t / 8, u[1] + (v[1] - u[1]) * t / 8, math.dist(u, v) / 8) for u, v in zip(a, a[1:] + a[:1]) for t in range(8)]
            return sum(w for x, y, w in pts if near(c, x, y, 0.06)) > 0.6
        strong = [p for p in first if len(held[p.name]) > 1]
        for p in first:
            if len(held[p.name]) == 1: held[p.name] = held[p.name] + [q.name for q in strong if touch(p, q)][:2]
        done, wait = list(first), [p for p in slabs if p.name not in held]
        while wait:
            ring_ = [(p, [q.name for q in done if touch(p, q)]) for p in wait]; ring_ = [(p, n) for p, n in ring_ if n]
            if not ring_: print("  nothing under", [p.name for p in wait][:8]); break
            for p, n in ring_: held[p.name] = n; done.append(p)
            wait = [p for p in wait if p.name not in held]
        for p in slabs:
            if p.name in held: p.props["supports"] = ",".join(held[p.name]); p.props["need"] = on_ if p in first else hang


def count(kit, n=26):
    """Triangles per kind of thing, to see what a budget went on."""
    import re
    from collections import Counter
    c = Counter()
    for p in kit.panels:
        for (_, i, tag), m in p.meshes.items(): c[("in " if i else "out ") + re.sub(r"[\d.\-]+.*", "", p.name) + ("/" + tag if tag else "")] += m.triangles
    print(c.most_common(n)); print(Counter(p.kind for p in kit.panels))
