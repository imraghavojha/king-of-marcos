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


def slim_doors(room):
    """Door frames without the faces nobody sees: a third of the kit's triangles. Same doors, same leaves."""
    def _door(p, m, q, z0, t, L, storey, name, i, centre):
        if q.get("round") or q.get("bullseye") or q.get("leaf") == "shut": return type(room)._door(room, p, m, q, z0, t, L, storey, name, i, centre)
        s0, s1, top, trim, w, y = q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q["high"], L.trim or L.wall, q.get("casing", 0.13), t + 0.03
        for s, n in ((s0, 1), (s1, -1)): m.quad((s, -y, z0), (s, y, z0), (s, y, top), (s, -y, top), trim, (n, 0, 0)); m.quad((s - w * n, -y, z0), (s - w * n, y, z0), (s - w * n, y, top + w), (s - w * n, -y, top + w), trim, (-n, 0, 0))
        m.quad((s0, -y, top), (s1, -y, top), (s1, y, top), (s0, y, top), trim, (0, 0, -1))
        for o in (1, -1): m.upright([(s0 - w, z0), (s0, z0), (s0, top), (s0 - w, top)], y * o, trim, o); m.upright([(s1, z0), (s1 + w, z0), (s1 + w, top), (s1, top)], y * o, trim, o); m.upright([(s0 - w, top), (s1 + w, top), (s1 + w, top + w), (s0 - w, top + w)], y * o, trim, o)
        if not q.get("leaf"): return
        side, hinge = q.get("swing", 1), q.get("hinge", 0); s = s0 + 0.03 if hinge == 0 else s1 - 0.03; lo, hi = (t, t + q["wide"] - 0.06) if side > 0 else (-t - q["wide"] + 0.06, -t)
        m.box((s - 0.022, lo, z0 + 0.01), (s + 0.022, hi, top - 0.02), q.get("door", L.door), "z-"); room._panels(m, q, lambda u, v, o: (s + 0.026 * o, lo + u, z0 + v), hi - lo, q["high"], (1, 0, 0), L)
    room._door = _door


def carve(folder, land, regions, under=0.22, grow=0.0):
    """Lowers the ground under rooms. The field has a node every 2 m, so grass comes up through a floor unless every node round a spot is
    lowered, the ones outside the wall too. `regions` are (outline, floor height); the result goes to `cuts` in hero.json as small
    squares round rows of nodes. What this opens outside the walls has to be covered by beds or paving: see ground.ts."""
    path = Path(folder) / "hero.json"; info = json.loads(path.read_text()); (ox, oy, oz), c, s = info["origin"], math.cos(info["yaw"]), math.sin(info["yaw"])
    world = lambda x, y: (ox + x * c - y * s, oz - (x * s + y * c)); local = lambda wx, wz: ((wx - ox) * c - (wz - oz) * s, -((wx - ox) * s + (wz - oz) * c))
    need, step = {}, 0.4
    for ring, z in regions:
        w = [world(*p) for p in ring]; x0, x1, y0, y1 = min(p[0] for p in w), max(p[0] for p in w), min(p[1] for p in w), max(p[1] for p in w); n = len(w)
        spots = [(x0 + step * i, y0 + step * j) for i in range(int((x1 - x0) / step) + 2) for j in range(int((y1 - y0) / step) + 2)]
        def within(x, y): return sum((w[i][1] > y) != (w[i - 1][1] > y) and x < (w[i - 1][0] - w[i][0]) * (y - w[i][1]) / (w[i - 1][1] - w[i][1]) + w[i][0] for i in range(n)) % 2 == 1
        spots = [p for p in spots if within(*p)] + [(a[0] + (b[0] - a[0]) * t / 20, a[1] + (b[1] - a[1]) * t / 20) for a, b in zip(w, w[1:] + w[:1]) for t in range(20)]
        for x, y in spots:
            i, j = math.floor(x / 2), math.floor(y / 2)
            for k in ((i, j), (i + 1, j), (i, j + 1), (i + 1, j + 1)): need[k] = min(need.get(k, 99), z)
    rows = {}
    for (i, j), z in need.items():
        if land(*local(2 * i, 2 * j)) > z - under: rows.setdefault((round(z - under, 2), j), []).append(i)
    cuts = []
    for (z, j), row in sorted(rows.items()):
        row = sorted(row); a = row[0]
        for i, nxt in zip(row, row[1:] + [None]):
            if nxt == i + 1: continue
            cuts.append({"outline": [[round(v, 2) for v in local(x, y)] for x, y in ((2 * a - 0.5, 2 * j - 0.5), (2 * i + 0.5, 2 * j - 0.5), (2 * i + 0.5, 2 * j + 0.5), (2 * a - 0.5, 2 * j + 0.5))], "top": round(z + oy, 2)}); a = nxt
    info["cuts"] = cuts; path.write_text(json.dumps(info, indent=1) + "\n"); return len(cuts)


def borrow(into, *files):
    """Takes the furniture of Chemistry (dress.py, furnish.py, outside.py, occupy.py) into another model: its functions and plain constants,
    not what stands in its rooms. They use the caller's kit, b, s, LV, CEILZ and land."""
    import ast
    for name in files:
        path = Path(__file__).resolve().parent / f"{name}.py"; tree = ast.parse(path.read_text()); keep = []
        known = {"math"}
        for n in tree.body:
            if isinstance(n, (ast.FunctionDef, ast.Import, ast.ImportFrom)): keep.append(n)
            elif isinstance(n, ast.Assign) and not any(isinstance(q, (ast.Call, ast.Subscript, ast.GeneratorExp, ast.ListComp)) for q in ast.walk(n.value)) and all(q.id in known for q in ast.walk(n.value) if isinstance(q, ast.Name)):
                keep.append(n); known |= {q.id for t in n.targets for q in ast.walk(t) if isinstance(q, ast.Name)}
        exec(compile(ast.Module(keep, []), str(path), "exec"), into)
