"""Fits a building into the hill. The ground is known every 2 m only, so a floor cut into a slope leaves earth inside the room or a ditch
outside the wall. `Site.fit` lowers no more of those points than the floors need, and `Site.apron` paves over the ditch at the old level.
"""
import json
import math


class Site:
    def __init__(self, kit):
        self.kit = kit; n = json.loads((kit.folder / "nodes.json").read_text()); self.x, self.z, self.step, self.rows = n["x"], n["z"], n["step"], n["rows"]
        self.low = [list(r) for r in self.rows]; (self.ox, _, self.oz), yaw = kit.info["origin"], kit.info["yaw"]; self.c, self.s = math.cos(yaw), math.sin(yaw); self.changed = set()

    def world(self, x, y): return self.ox + x * self.c - y * self.s, self.oz - x * self.s - y * self.c

    def local(self, wx, wz): dx, dz = wx - self.ox, wz - self.oz; return dx * self.c - dz * self.s, -(dx * self.s + dz * self.c)

    def _cell(self, x, y):
        wx, wz = self.world(x, y); u, v = (wx - self.x) / self.step, (wz - self.z) / self.step; i, j = int(u), int(v); a, b = u - i, v - j
        # two triangles, as in src/shared/height.ts
        return [(j, i, 1 - a - b), (j, i + 1, a), (j + 1, i, b)] if a + b <= 1 else [(j + 1, i + 1, a + b - 1), (j + 1, i, 1 - a), (j, i + 1, 1 - b)]

    def natural(self, x, y): return sum(self.rows[j][i] * w for j, i, w in self._cell(x, y))

    def ground(self, x, y): return sum(self.low[j][i] * w for j, i, w in self._cell(x, y))

    @staticmethod
    def slices(ring, top, step=0.5):
        """A floor of any outline as strips for `fit`: (x0, y0, x1, y1, top), each as wide as the outline is anywhere in the strip."""
        ys = [p[1] for p in ring]; n = max(1, math.ceil((max(ys) - min(ys)) / step)); made = []; h = (max(ys) - min(ys)) / n
        for k in range(n):
            y0 = min(ys) + h * k; y1 = y0 + h; xs = [p[0] for p in ring if y0 <= p[1] <= y1]
            for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
                for y in (y0 + 1e-6, y1 - 1e-6):
                    if (ay > y) != (by > y): xs.append(ax + (bx - ax) * (y - ay) / (by - ay))
            if len(xs) > 1: made.append((min(xs), y0, max(xs), y1, top))
        return made

    def fit(self, rects, spare=1.6, most=6.0):
        """`rects` are (x0, y0, x1, y1, top): no earth above `top` there. Points under a floor give way first, by up to `spare` metres, then the points
        beside it as far as they must; no point under a floor ends more than `most` below it, and none beside it below the floor itself."""
        inside, least, spots = {}, {}, []
        for j, row in enumerate(self.rows):
            for i, _ in enumerate(row):
                x, y = self.local(self.x + i * self.step, self.z + j * self.step); tops = [r[4] for r in rects if r[0] <= x <= r[2] and r[1] <= y <= r[3]]
                if tops: inside[j, i] = min(tops); self.low[j][i] = min(self.low[j][i], min(tops))
        for x0, y0, x1, y1, top in rects:
            nx, ny = max(1, round((x1 - x0) / 0.5)), max(1, round((y1 - y0) / 0.5)); spots += [(self._cell(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny), top) for i in range(nx + 1) for j in range(ny + 1)]
        for cell, top in spots:
            for j, i, w in cell: least[j, i] = min(least.get((j, i), 1e9), top)
        for k, top in inside.items(): least[k] = min(least.get(k, 1e9), top) - most
        for turn in range(2000):
            worst = 0
            for cell, top in spots:
                over = sum(self.low[j][i] * w for j, i, w in cell) - top
                if over < 0.004: continue
                worst = max(worst, over); free = [(j, i, w) for j, i, w in cell if (j, i) in inside and self.low[j][i] > inside[j, i] - spare and w > 0.02] or [(j, i, w) for j, i, w in cell if w > 1e-6 and self.low[j][i] > least[j, i] + 1e-6]
                total = sum(w * w for *_, w in free)
                for j, i, w in free: self.low[j][i] = max(self.low[j][i] - over * w / total, least[j, i])
            if worst < 0.004: break
        else: raise ValueError(f"the ground still stands {worst:.2f} m above a floor")
        # The steps above push some points too deep. Every one comes up again as far as the floors around it allow: first those beside the floors, then the deepest.
        reach = {}
        for cell, top in spots:
            for j, i, w in cell:
                if w > 1e-6: reach.setdefault((j, i), []).append((w, cell, top))
        for turn in range(3):
            for j, i in sorted(reach, key=lambda k: (k in inside, self.low[k[0]][k[1]] - self.rows[k[0]][k[1]])):
                high = min(self.rows[j][i], inside.get((j, i), 1e9))
                for w, cell, top in reach[j, i]: high = min(high, (top + 0.004 - sum(self.low[q][k] * v for q, k, v in cell if (q, k) != (j, i))) / w)
                self.low[j][i] = max(self.low[j][i], high)

    def cuts(self):
        """For hero.json: one small square round every point that was lowered."""
        out, oy = [], self.kit.info["origin"][1]
        for j, row in enumerate(self.low):
            for i, h in enumerate(row):
                if h < self.rows[j][i] - 0.005:
                    x, y = self.local(self.x + i * self.step, self.z + j * self.step); out.append({"outline": [[round(x + a, 2), round(y + b, 2)] for a, b in ((-0.4, -0.4), (0.4, -0.4), (0.4, 0.4), (-0.4, 0.4))], "top": round(oy + h, 2)})
        return out

    def apron(self, name, a, b, wide, over, side=None, step=2.6, lift=0.04, level=None, kerb=None, least=None):
        """Paving along a wall from a to b, on the left of that line, `wide` metres broad, at the height the ground had. Sheets are flat, so each is
        laid through three of its corners and the fourth may differ by a few centimetres. `level(s)` fixes the height at the wall instead."""
        l = math.dist(a, b); d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); n = (-d[1], d[0]); k = max(1, round(l / step)); made = []
        at = lambda s, o: (a[0] + d[0] * s + n[0] * o, a[1] + d[1] * s + n[1] * o)
        high = lambda s, o: level(s) if level and o == 0 else max(self.natural(*at(s, o)), -99 if least is None else least) + lift
        for i in range(k):
            s0, s1 = l * i / k, l * (i + 1) / k; q = [(s0, 0), (s1, 0), (s1, wide), (s0, wide)]; h = [high(*p) for p in q]; bend = (h[0] - h[1] + h[2] - h[3]) / 4
            pts = [(*at(*p), z - bend * (1 if j % 2 == 0 else -1)) for j, (p, z) in enumerate(zip(q, h))]
            def skirt(p, cell):
                m = p.mesh(p.frame[0]); ring = p.cell
                for u, v in zip(ring, ring[1:] + ring[:1]): e = (v[1] - u[1], u[0] - v[0], 0); m.quad((*u, -0.55), (*v, -0.55), (*v, 0), (*u, 0), side or over, e)
            if max(z for *_, z in pts) - min(z for *_, z in pts) < 1e-3: pts[0] = (pts[0][0], pts[0][1], pts[0][2] + 0.002); pts[3] = (pts[3][0], pts[3][1], pts[3][2] + 0.002)
            mid = min(z for *_, z in pts)
            sheets = len(self.kit.sheets)
            made += self.kit.slope(f"{name}.{i}", pts, "slab", 0, over, step=(9, 9), thickness=max(0.5, mid - 0.2) if mid > 0.7 else 0.5, kind="floor", back=None, each=skirt)
            del self.kit.sheets[sheets:]
        return made

    def path(self, name, p, q, wide, over, at_doors=None, step=2.2, side="concreteWorn#8d877b@0.65"):
        """An apron at the height the ground had, but level with the sill where `at_doors(x, y)` gives one."""
        l = math.dist(p, q); d = ((q[0] - p[0]) / l, (q[1] - p[1]) / l)
        def level(t): x, y = p[0] + d[0] * t, p[1] + d[1] * t; z = at_doors(x, y); return self.natural(x, y) + 0.08 if z is None else z
        return self.apron(name, p, q, wide, over, side, step, 0.08, level if at_doors else None)

    def write(self, **more):
        path = self.kit.folder / "hero.json"; info = json.loads(path.read_text()); info.update(cuts=self.cuts(), **more); text = json.dumps(info, separators=(", ", ": "))
        for key in ('"slug"', '"name"', '"replaces"', '"origin"', '"yaw"', '"footprints"', '"groundMin"', '"eave"', '"ridge"', '"storeys"', '"cuts"', '"clear"', '"open"'): text = text.replace(f", {key}:", f",\n {key}:", 1)
        path.write_text(text.replace('{"outline"', '\n  {"outline"') + "\n"); print(f"  {len(info['cuts'])} points of the ground lowered")
