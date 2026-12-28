"""One residential block: the surveyed outline, its facades, corridors, stair halls, flats and roof.

Blender axes, metres. The four blocks share this file. See model.py for the block with the roommates' flat.
"""
import math

from lib import M, Place, Vector

PITCH = 3.25
SLAB = 0.4
CLEAR = PITCH - SLAB
WELL = (-9.55, -8.35, 9.55, 8.35)
COR = 10.9  # corridor walls stand at y = -COR and COR
CROSS = 12.05  # and at x = -CROSS and CROSS

SAGE, CREAM, RED = "lapSiding#aaa793@0.25", "boardBatten#d6cfbb@0.25", "boardBatten#80393b@0.3"
STONE, WHITE, DARK = "ledgestone#a18c7b@0.35", "paint#eeeae1@0.35", "paint#2c2b2b"
SHINGLE, SHUTTER = "shingle#82766e@0.4", "paint#7b3336@0.3"
WALL, CEIL, HALL = "drywall#dfdcd4@0", "drywall#efede8@0", "drywall#d8d5cc@0.05"
DADO = "drywall#7f9094@0.15"
VINYL, CARPET, DECK = "woodFloor#a08a72@0.2", "carpet#8f8a80@0.3", "concrete#b9b3a8@0.4"


def snap(ring, least=0.34):
    """Survey ring to right angles, clockwise from above, dropping jogs too small to build."""
    area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(ring, ring[1:] + ring[:1]))
    pts = list(ring) if area < 0 else list(reversed(ring))
    runs = []  # [axis, level, length]
    for p, q in zip(pts, pts[1:] + pts[:1]):
        dx, dy = q[0] - p[0], q[1] - p[1]
        axis = 0 if abs(dx) > abs(dy) else 1
        runs.append([axis, (p[1 - axis] + q[1 - axis]) / 2, max(abs(dx), abs(dy))])
    changed = True
    while changed:
        changed = False
        for i in range(len(runs)):
            a, b, c = runs[i - 1], runs[i], runs[(i + 1) % len(runs)]
            if a[0] == b[0]:
                n = a[2] + b[2]
                runs[i - 1] = [a[0], (a[1] * a[2] + b[1] * b[2]) / n, n]
                runs.pop(i)
                changed = True
                break
            if b[2] < least and a[0] == c[0]:
                n = a[2] + c[2]
                runs[i - 1] = [a[0], (a[1] * a[2] + c[1] * c[2]) / n, n]
                for k in sorted((i, (i + 1) % len(runs)), reverse=True):
                    runs.pop(k)
                changed = True
                break
    out = []
    for i, b in enumerate(runs):
        a = runs[i - 1]
        out.append((b[1], a[1]) if b[0] == 1 else (a[1], b[1]))
    return out


def plain(outer, towers=5.0, bays=(-15.7, 15.7), ends=(-5.7, 5.7), step=0.55):
    """Outline for the two blocks the city drew as a bare twelve-cornered shape: same extent, bays let in."""
    X, x, Y, y = outer  # wing end, waist, long face, notch
    top = [(-X, y + 0.2), (-X + step, y + 0.2), (-X + step, Y - towers), (-X, Y - towers), (-X, Y), (-X + towers, Y), (-X + towers, Y - step)]
    for b in bays:
        top += [(b - 2.45, Y - step), (b - 2.45, Y), (b + 2.45, Y), (b + 2.45, Y - step)]
    top += [(X - towers, Y - step), (X - towers, Y), (X, Y), (X, Y - towers), (X - step, Y - towers), (X - step, y + 0.2)]
    right = [(x, y + 0.2)]
    for b in reversed(ends):
        right += [(x, b + 2.4), (x + 0.7, b + 2.4), (x + 0.7, b - 2.4), (x, b - 2.4)]
    right += [(x, -y - 0.2)]
    half = top[1:] + right
    ring = half + [(-p, -q) for p, q in half]
    return ring


def x_sign(n):
    """Which long side a wall with this outward normal belongs to."""
    return -1 if n[1] < 0 else 1


class Block(Place):
    def __init__(self, folder, ring, levels=4, rows=2, halls=((3.4, 10.05), (-9.74, -3.27)), flats=None, cuts=None, wells=True):
        super().__init__(folder)
        self.ring, self.levels, self.rows, self.halls = ring, levels, rows, halls
        self.flats = flats or {}
        self.cuts = cuts or {}
        self.rich, self.open = set(), set()
        self.lights, self.marks, self.rects = [], [], []
        self.stone = 2 if levels > 3 else 1
        self.cor = {q: abs(self.line(q * COR, 1)) for q in (-1, 1)}
        self.cross = {q: abs(self.line(q * CROSS, 0)) for q in (-1, 1)}
        low = min(self.ground(p[0], p[1]) for p in ring)
        self.base = min(low, self.info["groundMin"] - self.info["origin"][1]) - 0.25

    def run(self, *steps):
        """Runs every stage and reports all that failed, so one turn in the queue finds every mistake."""
        import traceback
        bad = 0
        for step in steps:
            if bad and step == self.finish:
                break  # No point in a slow export of a broken model.
            try:
                step()
            except Exception:
                bad += 1
                print(f"STAGE FAILED {getattr(step, '__name__', step)}")
                traceback.print_exc(limit=-3)
        if bad:
            raise SystemExit(f"{bad} stages failed")

    # Marks for PLACES.md
    def mark(self, group, name, x, y, z, note=""):
        self.marks.append([group, name, [round(v, 2) for v in self.world(x, y, z)], note])

    def lamp(self, x, y, z, candela, colour, radius, panel, grid=True, **more):
        if grid and "face" in more:
            candela = round(candela * 1.9)  # About 400 lux on a table once the walls have done their part
        spec = dict(position=[round(v, 3) for v in self.world(x, y, z)], candela=candela, color=colour, radius=radius, owner=panel, grid=grid, **more)
        if "direction" in more:
            d = more["direction"]
            spec["direction"] = [round(d[0] * self.cos - d[1] * self.sin, 4), d[2], round(-d[0] * self.sin - d[1] * self.cos, 4)]
        self.lights.append(spec)

    # Outline
    def kinds(self):
        """Every edge as (a, b, kind, outward normal)."""
        r, n = self.ring, len(self.ring)
        X, Y = max(abs(p[0]) for p in r), max(abs(p[1]) for p in r)

        def convex(i):
            a, b, c = r[i - 1], r[i], r[(i + 1) % n]
            return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0
        out = []
        for i in range(n):
            a, b = r[i], r[(i + 1) % n]
            L = math.dist(a, b)
            nx, ny = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
            corner = any(abs(p[0]) > X - 1.4 and abs(p[1]) > Y - 1.4 for p in (a, b))
            if L < 1.5:
                kind = "tower" if corner else "jog"
            elif corner and L < 6.4:
                kind = "tower"
            elif convex(i) and convex((i + 1) % n) and L < 7.2:
                kind = "bay" if L < 5.7 else "wall"
            else:
                kind = "wall"
            out.append((a, b, kind, (nx, ny)))
        return out

    def face(self, x, y, axis, sign):
        """Where the outer wall stands: on the long faces for a given x, on the ends for a given y."""
        best = None
        for a, b, _, (nx, ny) in self.edges:
            if axis == 1 and ny * sign > 0.5 and min(a[0], b[0]) - 1e-6 <= x <= max(a[0], b[0]) + 1e-6:
                best = a[1] if best is None or a[1] * sign > best * sign else best
            if axis == 0 and nx * sign > 0.5 and min(a[1], b[1]) - 1e-6 <= y <= max(a[1], b[1]) + 1e-6:
                best = a[0] if best is None or a[0] * sign > best * sign else best
        return best

    def shell(self):
        self.edges = self.kinds()
        self.count = 0
        for i, (a, b, kind, n) in enumerate(self.edges):
            L = math.dist(a, b)
            u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
            hall = self.hall_at(a, b, n)
            for s in range(self.levels):
                cuts, plan = self.divide(a, b, u, L, kind, s, hall, n)
                for (lo, hi), want in zip(zip(cuts, cuts[1:]), plan):
                    A, B = (a[0] + u[0] * lo, a[1] + u[1] * lo), (a[0] + u[0] * hi, a[1] + u[1] * hi)
                    self.bay_panel(f"w{i}.{s}.{round(lo * 10)}", A, B, s, kind, want, n)
            if kind == "bay" and L > 4:
                self.gable(i, a, b, u, n, L)
            if kind == "jog" and i % 2 == 0:
                self.spout(i, a, b, n)

    def within(self, x, y):
        odd = False
        for (a, b), (c, d) in zip(self.ring, self.ring[1:] + self.ring[:1]):
            if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a:
                odd = not odd
        return odd

    def hall_at(self, a, b, n):
        for k, (x0, x1) in enumerate(self.halls):
            sign = -1 if k == 0 else 1
            if n[1] * sign > 0.5 and min(a[0], b[0]) < x1 - 0.4 and max(a[0], b[0]) > x0 + 0.4:
                return x0, x1
        return None

    def divide(self, a, b, u, L, kind, s, hall, n):
        """Cuts one edge into panels and says what each holds."""
        if kind == "jog":
            return [0, L], ["plain"]
        if kind == "bay":
            m = L / 2
            side = 1.3
            return [0, m - side, m + side, L], ["plain", "patio" if s == 0 else "slider", "plain"]
        if kind == "tower":
            return ([0, L], ["plain"]) if L < 2 else ([0, L / 2, L], ["plain", "plain"]) if L < 3.2 else ([0, L / 2 - 1.1, L / 2 + 1.1, L], ["plain", "closed" if s >= self.stone else "window", "plain"])
        stops, plan = [0.0], []
        horizontal = abs(u[0]) > 0.5
        fixed = [0.0, L]
        if hall:
            fixed += [(x - a[0]) * u[0] for x in hall]
        if horizontal:
            fixed += [(x - a[0]) * u[0] for x in self.cuts.get(-1 if n[1] < 0 else 1, ())]
        elif abs(n[0]) > 0.5 and min(a[1], b[1]) < -9.6 < max(a[1], b[1]):
            fixed += [(y - a[1]) * u[1] for y in (-COR, -8.5)]
        if not horizontal and min(a[1], b[1]) < 9.6 < max(a[1], b[1]):
            fixed += [(y - a[1]) * u[1] for y in (COR, 8.5)]
        fixed = sorted(f for f in set(round(f, 3) for f in fixed) if -1e-6 <= f <= L + 1e-3)
        clean = [fixed[0]]
        for f in fixed[1:]:
            if f - clean[-1] > 0.3:
                clean.append(f)
        clean[-1] = L
        for lo, hi in zip(clean, clean[1:]):
            mid = (lo + hi) / 2
            x, y = a[0] + u[0] * mid, a[1] + u[1] * mid
            if hall and hall[0] < x < hall[1]:
                n2 = 1 if s == 0 and x_sign(n) in self.mouths else 2
                what = "mouth" if n2 == 1 else "arch" if s == 0 else "open"
            elif not horizontal and 8.5 < abs(y) < COR and hi - lo < 2.9 and abs(x) < 26:
                n2, what = 1, "exit" if s == 0 else "end"
            else:
                n2 = max(1, round((hi - lo) / 3.35))
                what = "plain" if hi - lo < 1.25 else "square" if hi - lo < 1.9 else "window"
            for k in range(1, n2 + 1):
                stops.append(lo + (hi - lo) * k / n2)
                middle = lo + (hi - lo) * (k - 0.5) / n2
                plan.append("slider" if what == "window" and s and self.extra_balcony(a[0] + u[0] * middle, a[1] + u[1] * middle) else what)
        return stops, plan

    def bay_panel(self, name, a, b, s, kind, want, n):
        z0, z1 = s * PITCH, (s + 1) * PITCH
        low = self.base if s == 0 else z0
        if s == self.levels - 1:
            z1 -= 0.02
        stone = self.stone if kind in ("bay", "tower") else 1
        skin = STONE if s < stone else CREAM if kind == "bay" else RED if kind == "tower" else SAGE
        build = "studStone" if s < stone else "studSiding"
        L = math.dist(a, b)
        band = (s + 1 == stone) and L > 0.05
        hole = {"window": (-0.5, 0.82, 0.5, 2.36), "closed": (-0.42, 0.95, 0.42, 2.25), "square": (-0.36, 1.45, 0.36, 2.15), "patio": (-1.1, 0.0, 1.1, 2.15),
                "slider": (-1.15, 0.0, 1.15, 2.3), "end": (-0.7, 0.75, 0.7, 2.4), "exit": (-0.65, 0.0, 0.65, 2.3), "arch": (-L / 2 + 0.22, 0.0, L / 2 - 0.22, 2.62), "mouth": (-L / 2 + 0.12, 0.0, L / 2 - 0.12, 2.9),
                "open": (-L / 2 + 0.22, 0.0, L / 2 - 0.22, 2.62)}.get(want)
        if hole:
            hole = (hole[0], hole[1] + z0, hole[2], hole[3] + z0)
        mid = (low + z1) / 2
        shutters = want == "window" and 0 < s < self.levels - (1 if self.levels > 3 else 0) and L > 2.2

        def trim(m, w, h, t):
            if band:
                m.box((-w, t, h - 0.24), (w, t + 0.035, h), WHITE, skip="s")
                m.box((-w, t, h - 0.02), (w, t + 0.075, h + 0.03), WHITE, skip="s")
            if kind in ("bay", "tower") and L > 0.6 and s >= stone and not hole:
                pass
            if not hole:
                return
            x0, y0, x1, y1 = hole[0], hole[1] - mid, hole[2], hole[3] - mid
            if want in ("window", "closed", "square", "end"):
                m.ring(x0, y0, x1, y1, 0.1, t, t + 0.035, WHITE)
                m.box((x0 - 0.13, t, y0 - 0.13), (x1 + 0.13, t + 0.07, y0 - 0.08), WHITE)
            elif want in ("slider", "patio", "exit"):
                for p, q in ((x0 - 0.1, x0), (x1, x1 + 0.1)):
                    m.box((p, t, y0), (q, t + 0.035, y1 + 0.1), WHITE, skip="s")
                m.box((x0, t, y1), (x1, t + 0.035, y1 + 0.1), WHITE, skip="s")
            else:
                m.box((-w, t, y1 + 0.02), (w, t + 0.05, y1 + 0.3), WHITE, skip="s")
            if shutters:
                for p, q in ((x0 - 0.52, x0 - 0.13), (x1 + 0.13, x1 + 0.52)):
                    m.box((p, t, y0 - 0.05), (q, t + 0.03, y1 + 0.05), SHUTTER, skip="s")
                    for z in (0.2, 0.78):
                        c = y0 + (y1 - y0) * z
                        m.poly([(q, t + 0.034, c - 0.06), (p, t + 0.034, c - 0.06), (p, t + 0.034, c + 0.06), (q, t + 0.034, c + 0.06)], "paint#64272a@0.3")
            if want == "closed":
                for p, q in ((x0, -0.01), (0.01, x1)):
                    m.box((p + 0.01, t - 0.05, y0), (q - 0.01, t + 0.012, y1), SHUTTER)
        obj = self.wall_panel(name, a, b, low, z1, s, skin, WALL, 0.25, hole, "wall", build, trim, need=0.34)
        self.count += 1
        k = self.count
        if want in ("window", "square", "end"):
            self.fill_panel(name + "g", name, "sash" if want == "window" else "plain" if want == "square" else "pair", blind=[0.0, 0.35, 1.0, 0.6, 1.0][k * 7 % 5] if want == "window" else 0)
        elif want == "patio":
            self.fill_panel(name + "g", name, "slider", blind=0.0 if k % 2 else 1.0)
        elif want == "slider":
            self.slider(name, k, a, b, s, n)
        if want == "slider" or (want == "patio" and kind == "bay"):
            self.balcony(name, a, b, n, s)
        if want == "open":
            L2 = L - 0.44
            u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
            p = (a[0] + u[0] * 0.22, a[1] + u[1] * 0.22)
            self.rail(name + "r", p, (p[0] + u[0] * L2, p[1] + u[1] * L2), z0, s, supports=name)
        return obj

    def slider(self, name, k, a, b, s, n):
        self.fill_panel(name + "g", name, "slider", blind=[0.0, 1.0, 0.0][k % 3])

    def extra_balcony(self, x, y):
        """True where a plain stretch of wall gets a stack of balconies, as the gabled bays have."""
        return False

    def balcony_things(self, name):
        """False where a flat brings its own."""
        return True

    def balcony(self, name, a, b, n, s):
        """Dark steel balcony on brackets, or the little metal canopy over the ground-floor patio."""
        L = math.dist(a, b)
        u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        c = ((a[0] + b[0]) / 2 + n[0] * 0.12, (a[1] + b[1]) / 2 + n[1] * 0.12)
        turn = math.atan2(u[1], u[0])
        if s == 0:
            m = M().place(c[0], c[1], 0, turn)
            m.box((-1.45, 0, -0.35), (1.45, 1.5, 0.05), DECK, skip="b")
            m.poly([(-1.5, 0, 2.72), (-1.5, 0.75, 2.45), (1.5, 0.75, 2.45), (1.5, 0, 2.72)][::-1], "seamMetal#2f2e2e")
            m.poly([(-1.5, 0, 2.66), (-1.5, 0.75, 2.39), (1.5, 0.75, 2.39), (1.5, 0, 2.66)], "seamMetal#2f2e2e")
            self.attach(name + "c", m, name, inside=False)
            return
        z, W, D = s * PITCH, 1.45, 1.35
        at = lambda x, y: (c[0] + u[0] * x + n[0] * y, c[1] + u[1] * x + n[1] * y)
        m = M()
        m.box((-W, -D / 2, -0.08), (W, D / 2, 0.08), DECK)
        m.box((-W - 0.03, D / 2 - 0.02, -0.17), (W + 0.03, D / 2 + 0.05, 0.1), DARK)
        for x in (-W, W):
            m.box((x - 0.03, -D / 2, -0.17), (x + 0.03, D / 2, 0.1), DARK)
            m.solid([(x - 0.04, -D / 2, -0.17), (x + 0.04, -D / 2, -0.17), (x - 0.04, -D / 2, -0.75), (x + 0.04, -D / 2, -0.75), (x - 0.04, D / 2 - 0.15, -0.17), (x + 0.04, D / 2 - 0.15, -0.17)],
                    [(0, 1, 3, 2), (2, 3, 5, 4), (0, 2, 4), (1, 3, 5), (0, 1, 5, 4)], DARK)
        mid = at(0, D / 2)
        deck = name + "d"
        self.panel(deck, m, (mid[0], mid[1], z - 0.08), turn, "floor", "steelDeck", s, [2 * W, D, 0.16], supports=name.replace(f".{s}.", f".{s - 1}."), health=520)
        self.rail(name + "r", at(-W, D - 0.03), at(W, D - 0.03), z, s, supports=deck)
        self.rail(name + "p", at(-W, 0.03), at(-W, D - 0.06), z, s, supports=deck)
        self.rail(name + "q", at(W, D - 0.06), at(W, 0.03), z, s, supports=deck)
        # What stands on it comes from fronts.py

    def spout(self, i, a, b, n):
        p = (a[0] + n[0] * 0.06, a[1] + n[1] * 0.06) if math.dist(a, b) < 1.5 else a
        for s in range(self.levels):
            m = M()
            z0 = self.base + 0.25 if s == 0 else s * PITCH
            m.box((p[0] - 0.05, p[1] - 0.05, z0), (p[0] + 0.05, p[1] + 0.05, (s + 1) * PITCH), DARK, skip="tb")
            wall = next((k for k in self.panels if k.startswith(f"w{i}.{s}.")), None)
            if wall:
                self.attach(f"spout{i}.{s}", m, wall, inside=False)

    def bracket(self, m, x, y, z, out=0.55, drop=0.7):
        """Timber knee brace in a facade's own frame: x along, y outwards."""
        m.box((x - 0.05, y, z - drop), (x + 0.05, y + 0.09, z), WHITE)
        m.box((x - 0.05, y, z - 0.1), (x + 0.05, y + out, z), WHITE)
        m.solid([(x - 0.04, y + 0.08, z - drop + 0.08), (x + 0.04, y + 0.08, z - drop + 0.08), (x - 0.04, y + 0.08, z - drop + 0.22), (x + 0.04, y + 0.08, z - drop + 0.22),
                 (x - 0.04, y + out - 0.05, z - 0.1), (x + 0.04, y + out - 0.05, z - 0.1), (x - 0.04, y + out - 0.17, z - 0.1), (x + 0.04, y + out - 0.17, z - 0.1)],
                [(0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], WHITE)

    def gable(self, i, a, b, u, n, L):
        """The shallow front gable over a balcony bay."""
        z, over, rise = self.levels * PITCH, 0.62, 1.32
        c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        turn = math.atan2(u[1], u[0])
        W = L / 2 + 0.45
        at = lambda x, y, h: (c[0] + u[0] * x + n[0] * y, c[1] + u[1] * x + n[1] * y, h)
        top = next(k for k in self.panels if k.startswith(f"w{i}.{self.levels - 1}.") and self.panels[k]["obj"].get("opening"))
        m = M().place(c[0], c[1], 0, turn)
        h = z + rise * (L / 2) / W
        m.poly([(L / 2, 0.12, z - 0.02), (-L / 2, 0.12, z - 0.02), (0, 0.12, h + 0.12)], CREAM)
        m.box((-L / 2, 0.12, z - 0.14), (L / 2, 0.19, z + 0.12), WHITE)
        for s in (-1, 1):
            self.bracket(m, s * (L / 2 - 0.12), 0.12, z - 0.12)
        self.bracket(m, 0, 0.12, z + rise - 0.2, drop=0.55)
        self.attach(f"gablef{i}", m, top, inside=False)
        names = []
        for s in (-1, 1):
            low, high = z - 0.16, z + rise
            pts = [at(s * W, over, low), at(s * W, -4.6, low), at(0, -4.6, high), at(0, over, high)]
            if s > 0:
                pts = [pts[1], pts[0], pts[3], pts[2]]
            pts = [pts[0], pts[1], pts[2], pts[3]] if s > 0 else [pts[0], pts[1], pts[2], pts[3]]
            if s < 0:
                pts = [at(-W, -4.6, low), at(-W, over, low), at(0, over, high), at(0, -4.6, high)]
            else:
                pts = [at(W, over, low), at(W, -4.6, low), at(0, -4.6, high), at(0, over, high)]
            names += self.slope(f"gable{i}{'a' if s < 0 else 'b'}", pts, self.levels, SHINGLE, WHITE, 0.13, step=6, supports=top)
        rake = M().place(c[0], c[1], 0, turn)
        for s in (-1, 1):
            p, q = (s * W, over, z - 0.16), (0, over, z + rise)
            rake.solid([(p[0], over, p[2] - 0.2), (p[0], over + 0.05, p[2] - 0.2), (p[0], over, p[2] + 0.02), (p[0], over + 0.05, p[2] + 0.02),
                        (0, over, q[2] - 0.2), (0, over + 0.05, q[2] - 0.2), (0, over, q[2] + 0.02), (0, over + 0.05, q[2] + 0.02)],
                       [(1, 3, 7, 5), (0, 2, 6, 4), (0, 1, 5, 4), (2, 3, 7, 6)], WHITE)
        self.attach(f"rake{i}", rake, names[0], inside=False)

    def skirts(self):
        """Small pent roof with braces between the two red storeys of each corner."""
        s = self.stone + 1
        if s >= self.levels:
            return
        for i, (a, b, kind, n) in enumerate(self.edges):
            L = math.dist(a, b)
            if kind != "tower" or L < 2:
                continue
            u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
            for part, name in enumerate([k for k in self.panels if k.startswith(f"w{i}.{s}.") and not k.endswith("g")]):
                p = self.panels[name]
                w, z = p["size"][0] / 2, s * PITCH
                m = M().place(p["centre"].x, p["centre"].y, 0, math.atan2(u[1], u[0]))
                e = 0.5 if part in (0, 2) else 0
                lo, hi = -w - (0.45 if part == 0 else 0), w + (0.45 if part == 2 else 0)
                m.solid([(lo, 0.12, z + 0.12), (hi, 0.12, z + 0.12), (lo, 0.72, z - 0.14), (hi, 0.72, z - 0.14), (lo, 0.12, z - 0.24), (hi, 0.12, z - 0.24), (lo, 0.72, z - 0.24), (hi, 0.72, z - 0.24)],
                        [(0, 1, 3, 2), (2, 3, 7, 6), (4, 5, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], SHINGLE)
                m.box((lo, 0.7, z - 0.27), (hi, 0.75, z - 0.1), WHITE)
                if e:
                    self.bracket(m, (-w + 0.16) if part == 0 else (w - 0.16), 0.12, z - 0.24, 0.5, 0.6)
                self.attach(f"skirt{i}.{part}", m, name, inside=False)

    # Floors and corridors
    def columns(self, sign):
        """x breaks of the band behind one long face."""
        xs = {round(p[0], 3) for a, b, _, n in self.edges if n[1] * sign > 0.5 and abs(a[1]) > 15 for p in (a, b)}
        xs |= {round(v, 3) for v in self.halls[0 if sign < 0 else 1]} | set(self.cuts.get(sign, ()))
        lo, hi = min(xs), max(xs)
        for q in (-1, 1):  # Break where the wings begin, or a tile would stick out into the notch
            waist = round(max((p for p in self.ring if p[0] * q > 0 and abs(p[0]) < 25.2 and 9.5 < p[1] * sign < 13), key=lambda p: abs(p[1]))[0], 3)
            xs = {x for x in xs if abs(x - waist) > 0.72 or x in (lo, hi)} | {waist}
        xs = sorted(xs)
        keep = [lo]
        for x in xs[1:]:
            if x - keep[-1] > 0.7 or x == hi:
                keep.append(x)
        out = [keep[0]]
        for a, b in zip(keep, keep[1:]):
            n = max(1, math.ceil((b - a) / 3.7))
            out += [a + (b - a) * k / n for k in range(1, n + 1)]
        return out

    def floors(self):
        T = 0.13
        for s in range(self.levels + 1):
            z = s * PITCH
            roof = s == self.levels
            kind, build = ("roof", "trussMetal") if roof else ("floor", "slab" if s == 0 else "woodFloor")
            top = "membrane#dcdcd6@0.5" if roof else VINYL
            th = 0.3 if roof or s == 0 else SLAB

            def tile(name, x0, y0, x1, y1, finish=top, under=CEIL, **props):
                if not roof:
                    props["inside"] = 1
                if x1 - x0 < 0.12 or y1 - y0 < 0.12:
                    return
                o = self.slab(name, (x0, y0), (x1, y1), z, s, "membrane#dcdcd6@0.5" if roof else finish, under, th, build, kind, need=0.3, **props)
                o["size"] = [o["size"][0] + 0.03, o["size"][1] + 0.03, o["size"][2]]  # no crack between two slabs, see stair_hall
                self.rects.append((s, x0, y0, x1, y1, name))
            for sign in (-1, 1):
                hall = self.halls[0 if sign < 0 else 1]
                xs = self.columns(sign)
                for i, (x0, x1) in enumerate(zip(xs, xs[1:])):
                    mid = (x0 + x1) / 2
                    in_hall = hall[0] - 0.01 < mid < hall[1] + 0.01
                    if in_hall and not roof:
                        continue
                    out = abs(self.face(mid, 0, 1, sign)) - T
                    # Behind the notch the band starts at the outer wall, not at the corridor.
                    inner = self.cor[sign]
                    if abs(mid) > 24.4:
                        # Walk in from the long face until the outline ends
                        inner = out
                        while inner > 9.5 and all(self.within(x, sign * (inner - 0.05)) for x in (x0 + 0.05, x1 - 0.05)):
                            inner -= 0.05
                        inner += T
                    a, b = x0 + (T if i == 0 else 0), x1 - (T if i == len(xs) - 2 else 0)
                    n = self.rows
                    for k in range(n):
                        lo, hi = inner + (out - inner) * k / n, inner + (out - inner) * (k + 1) / n
                        ys = (lo, hi) if sign > 0 else (-hi, -lo)
                        tile(f"f{s}.{'n' if sign < 0 else 'p'}{i}.{k}", a, ys[0], b, ys[1])
                # Corridor along the band
                end = [abs(self.face(0, sign * 9.6, 0, q)) - T for q in (-1, 1)]
                n = 14
                for k in range(n):
                    x0, x1 = -end[0] + (end[0] + end[1]) * k / n, -end[0] + (end[0] + end[1]) * (k + 1) / n
                    ys = (8.42, self.cor[sign]) if sign > 0 else (-self.cor[sign], -8.42)
                    tile(f"c{s}.{'n' if sign < 0 else 'p'}{k}", x0, ys[0], x1, ys[1], "carpet#5f6468@0.4" if s else "tileFloor#b0a898@0.4")
            for q in (-1, 1):
                for k in range(5):
                    y0, y1 = -8.42 + 16.84 * k / 5, -8.42 + 16.84 * (k + 1) / 5
                    CX = self.cross[q]
                    x = (9.6, CX) if q > 0 else (-CX, -9.6)
                    tile(f"x{s}.{q}.{k}", x[0], y0, x[1], y1, "carpet#5f6468@0.4" if s else "tileFloor#b0a898@0.4")
                    ends = [min(abs(self.face(0, y / 4, 0, q)) for y in range(-33, 34))]
                    out = ends[0] - T
                    for j in range(3):
                        lo, hi = CX + (out - CX) * j / 3, CX + (out - CX) * (j + 1) / 3
                        if j == 2:
                            hi = ends[-1] - T if len(ends) == 1 else out
                        r = (lo, hi) if q > 0 else (-hi, -lo)
                        tile(f"m{s}.{q}.{k}.{j}", r[0], y0, r[1], y1)
                # Floor inside the shallow end bays
                for e, (a, b, kd, n) in enumerate(self.edges):
                    if kd == "bay" and n[0] * q > 0.5 and abs(a[1]) < 9.5:
                        y0, y1 = min(a[1], b[1]) + T, max(a[1], b[1]) - T
                        base = min(abs(self.face(0, y, 0, q)) for y in (y0 - 0.6, y1 + 0.6)) - T
                        r = (base, abs(a[0]) - T) if q > 0 else (-abs(a[0]) + T, -base)
                        ns = ",".join(k for k in self.panels if k.startswith(f"w{e}.{s - 1}.") and not k[-1].isalpha()) if s else None
                        tile(f"b{s}.{e}", r[0], y0, r[1], y1, **({"supports": ns} if ns else {}))

    mouths = ()  # sides whose passage opens in one 6.4 m wide mouth instead of two arches: -1 north, 1 south
    garden_lamp = ""  # "west" or "east": a wall lamp over that garden door
    garden_beds = None
    garden_trees = ((-4.4, -3.6), (-4.4, 3.6), (4.4, -3.6), (4.4, 3.6))

    def garden_door(self, name):
        """Two glazed leaves, thrown open against the wall outside. Nobody runs into them."""
        p = self.panels[name]
        c, turn, m = p["centre"], p["obj"].turn, M()
        ux, uy = math.cos(turn), math.sin(turn)
        nx, ny = -uy, ux
        for s in (-1, 1):
            hx, hy = c.x + ux * s * 1.04 + nx * 0.13, c.y + uy * s * 1.04 + ny * 0.13
            m.place(hx, hy, 0.02, turn + math.radians(14 if s > 0 else 166 - 6))
            for a, b, z0, z1 in ((0, 0.09, 0, 2.28), (0.87, 0.96, 0, 2.28), (0.09, 0.87, 0, 0.24), (0.09, 0.87, 2.16, 2.28), (0.09, 0.87, 1.02, 1.08)):
                m.box((a, -0.022, z0), (b, 0.022, z1), "paint#4c5a5e@0.2")
            m.box((0.09, -0.004, 0.24), (0.87, 0.004, 2.16), "paint#2a3236@0")
            m.box((0.80, -0.06, 0.98), (0.84, 0.06, 1.16), "steel#8d8a84")
        m.place(0, 0, 0, 0)
        self.attach(name + " leaves", m, name, inside=False)

    def wall_lamp(self, name):
        """A caged lamp over a garden door. It runs on a battery: after the power cut it is the one warm light of the court."""
        p = self.panels[name]
        c, turn = p["centre"], p["obj"].turn
        nx, ny = -math.sin(turn), math.cos(turn)
        m = M().place(c.x + nx * 0.11, c.y + ny * 0.11, 0, turn)
        m.box((-0.09, 0, 2.86), (0.09, 0.05, 3.12), "paint#2b2b2c")
        m.box((-0.03, 0.05, 3.04), (0.03, 0.30, 3.08), "paint#2b2b2c")
        m.rod((0, 0.27, 2.98), (0, 0.27, 3.06), 0.15, "paint#2b2b2c", 14, 0.05)
        self.attach(name + " lamp", m, name, inside=False)
        self.lamp(c.x + nx * 0.38, c.y + ny * 0.38, 2.94, 9000, 0xffb066, 20, name, False, direction=(nx * 0.45, ny * 0.45, -0.85), angle=1.2, softness=0.7, far=60, shadow=True, battery=True, face=[0.14, 0.03])

    def well(self):
        """Walls round the open middle, with a window to every bay and a way out at the bottom."""
        x0, y0, x1, y1 = WELL
        # Outdoors is inside the ring here, so walk it the other way round.
        runs = [((x0, y0), (x0, y1)), ((x0, y1), (x1, y1)), ((x1, y1), (x1, y0)), ((x1, y0), (x0, y0))]
        runs = [(b, a) for a, b in runs]
        for i, (a, b) in enumerate(runs):
            L = math.dist(a, b)
            n = 5 if L > 17 else 5
            for s in range(self.levels):
                for k in range(n):
                    p, q = k / n, (k + 1) / n
                    A, B = tuple(a[j] + (b[j] - a[j]) * p for j in (0, 1)), tuple(a[j] + (b[j] - a[j]) * q for j in (0, 1))
                    z0, z1 = s * PITCH, (s + 1) * PITCH
                    door = s == 0 and k == 2 and L < 17
                    hole = (-1.0, 0, 1.0, 2.35) if door else (-0.85, z0 + 0.8, 0.85, z0 + 2.45)
                    mid = ((self.base if s == 0 else z0) + z1) / 2

                    def trim(m, w, h, t, hole=hole, door=door, s=s, mid=mid):
                        m.ring(hole[0], hole[1] - mid, hole[2], hole[3] - mid, 0.09, t, t + 0.03, WHITE)
                        if s == 0:
                            m.box((-w, t, h - 0.24), (w, t + 0.05, h), WHITE, skip="s")
                    name = f"y{i}.{s}.{k}"
                    self.wall_panel(name, A, B, self.base if s == 0 else z0, z1, s, STONE if s == 0 else SAGE, HALL, 0.2, hole, "wall", "studStone" if s == 0 else "studSiding", trim, need=0.34)
                    if not door:
                        self.fill_panel(name + "g", name, "pair", glass=False)  # behind the usual pane lies a painted room; here one looks into the real corridor
                    else:
                        self.garden_door(name)
                        self.mark("Building", f"Garden door {'east' if a[0] > 0 else 'west'}", A[0] + (B[0] - A[0]) / 2, A[1] + (B[1] - A[1]) / 2, 0)
        import random
        import grounds
        if self.garden_lamp:
            self.wall_lamp("y1.0.2" if self.garden_lamp == "east" else "y0.0.2")
        # Which plants stand here. The vegetation draws them: tools/models/vegetation/planted.mjs reads plants.json.
        bed, grow = grounds.bed(self), random.Random(self.info["slug"] + "garden")
        for x, y, kinds in self.garden_beds or ((-6.7, 5.5, ("yaupon", "yaupon", "nandina", "box")), (6.6, -5.4, ("yaupon", "box", "box", "nandina", "yaupon")), (6.8, 4.6, ("nandina", "nandina", "box")), (-6.6, -4.9, ("box", "yaupon", "nandina"))):
            for i, kind in enumerate(kinds):
                a = i * 2.4 + grow.uniform(-0.4, 0.4)
                px, py = x + 0.62 * math.sqrt(i) * math.cos(a), y + 0.62 * math.sqrt(i) * math.sin(a)
                px, py = max(-7.6, min(7.6, px)), max(-6.4, min(6.4, py))
                bed.put(kind, px, py, self.ground(px, py), size=grow.uniform(0.75, 1.1))
            bed.put("drift", x, y - 0.5 * (1 if y > 0 else -1), self.ground(x, y))
        for x, y in self.garden_trees:
            bed.put("myrtle", x, y, self.ground(x, y), size=1.7)
        bed.save(self.folder)

    def corridors(self, skip=()):
        """Corridor walls with a door to every flat, then the walls between flats."""
        self.doors = {}
        for s in range(self.levels):
            z0, z1 = s * PITCH, s * PITCH + CLEAR
            for sign in (-1, 1):
                hall = self.halls[0 if sign < 0 else 1]
                y = sign * self.cor[sign]
                end = [-abs(self.face(0, sign * 9.6, 0, -1)) + 0.13, abs(self.face(0, sign * 9.6, 0, 1)) - 0.13]
                flats = self.bands[sign]
                for part, (x0, x1) in enumerate(((end[0], hall[0]), (hall[1], end[1]))):
                    doors = []
                    for f in flats:
                        if f[0] == hall:
                            continue
                        lo, hi = max(f[0][0], x0), min(f[0][1], x1)
                        if hi - lo < 1.6:
                            continue
                        want = f[1] if x0 < f[1] < x1 else (lo + hi) / 2
                        at = self.door_spot((x0, y), (x1, y), want - x0, 1.14, 0.15, 1.5)
                        doors.append((at, 1.14, 2.15))
                        self.doors[(s, sign, f[0])] = (x0 + at, y)
                    names = self.part(f"h{s}.{sign}.{part}", (x0, y), (x1, y), z0, z1, s, doors, HALL if sign < 0 else WALL, WALL if sign < 0 else HALL, 0.15, band=(-sign, DADO))
                    for name in names:
                        p = self.panels[name]
                        if "opening" not in p["obj"]:
                            continue
                        x = p["centre"].x + (p["obj"]["opening"][0] + p["obj"]["opening"][2]) / 2
                        k = next(i for i, f in enumerate(flats) if f[0][0] <= x <= f[0][1])
                        if (s, sign, k) not in self.open:
                            self.fill_panel(name + "d", name, "door", leaf="paint#4c5a5e", inside=1, slim=True)
                # Between flats
                for f in flats:
                    x = f[0][0]
                    if abs(x) > 29 or x in hall and f[0] == hall and False:
                        continue
                    out = sign * (abs(self.face(x + 0.05, 0, 1, sign)) - 0.13)
                    ends = ((x, out), (x, y + sign * 0.075))
                    self.part(f"p{s}.{sign}.{round(x * 10)}", *ends, z0, z1, s, (), WALL, th=0.18)
                x = flats[-1][0][1]
                if abs(x) < 29:
                    out = sign * (abs(self.face(x - 0.05, 0, 1, sign)) - 0.13)
                    self.part(f"p{s}.{sign}.{round(x * 10)}", (x, out), (x, y + sign * 0.075), z0, z1, s, (), WALL, th=0.18)
            for q in (-1, 1):
                x = q * self.cross[q]
                at = [self.door_spot((x, -8.5), (x, 8.5), w, 1.14, 0.15, 1.5) for w in (3.4, 13.6)]
                for w in at:
                    self.doors[(s, "e" if q > 0 else "w", w)] = (x, -8.5 + w)
                self.part(f"e{s}.{q}", (x, -8.5), (x, 8.5), z0, z1, s, [(w, 1.14, 2.15) for w in at], WALL if q < 0 else HALL, HALL if q < 0 else WALL, 0.15, band=(q, DADO))
                out = q * (abs(self.face(0, 0.0, 0, q)) - 0.13)
                for y, tag in ((-8.5, "a"), (8.5, "b"), (0.0, "c")):
                    self.part(f"r{s}.{q}{tag}", (x + q * 0.075, y), (q * (abs(self.face(0, y, 0, q)) - 0.13) if y else out, y), z0, z1, s, (), WALL, HALL if tag == "a" else WALL, 0.15)

    # Stair halls
    def stairs(self):
        for k, (x0, x1) in enumerate(self.halls):
            self.stair_hall(k, x0, x1, -1 if k == 0 else 1)

    def stair_hall(self, k, x0, x1, sign):
        """A passage from the corridor to an open gallery, and a half-turn stair beside it."""
        W = x1 - x0
        if sign > 0:
            at = lambda u, v: (x1 - u, self.cor[sign] + v)
        else:
            at = lambda u, v: (x0 + u, -self.cor[sign] - v)
        turn = math.pi if sign > 0 else 0.0
        depth = min(abs(self.face(x, 0, 1, sign)) for x in (x0 + 0.3, x1 - 0.3)) - self.cor[sign] - 0.13
        P, run, half = 2.3, 3.3, PITCH / 2
        A, B, C = 2.1, 2.1 + run, 2.1 + run + 2.05
        w = (W - P) / 2
        self.hall_frames = getattr(self, "hall_frames", {})
        self.hall_frames[k] = (at, dict(P=P, A=A, B=B, C=C, w=w, depth=depth, W=W))

        def rect(name, u0, v0, u1, v1, z, s, **kw):
            p, q = at(u0, v0), at(u1, v1)
            lo, hi = (min(p[0], q[0]), min(p[1], q[1])), (max(p[0], q[0]), max(p[1], q[1]))
            o = self.slab(name, lo, hi, z, s, kw.pop("top", DECK), CEIL, kw.pop("th", 0.3), kw.pop("build", "steelDeck"), "floor", **kw)
            # One stands on what is under one's centre, and the packer rounds: slabs that only touch leave a crack. Their boxes overlap, what one sees does not.
            o["size"] = [o["size"][0] + 0.03, o["size"][1] + 0.03, o["size"][2]]
        # The top of a tilted flight ends 5 cm short of the landing above it. The landings reach over the last step; without that, men dropped through (slots.ts).
        LIP = 0.08
        for s in range(self.levels):
            z = s * PITCH
            t = f"s{k}.{s}"
            build = "slab" if s == 0 else "steelDeck"
            below = f"s{k}.{s - 1}"
            # Side walls first: they carry the flights.
            for i, (u, d0, d1) in enumerate(((0.0, 0, depth), (W, 0, depth))):
                pass
            rect(t + "a", 0.09, 0, P, depth / 2, z, s, build=build, need=0.3)
            rect(t + "b", 0.09, depth / 2, P, depth, z, s, build=build, need=0.3)
            rect(t + "l", P, 0, W - 0.09, A + (LIP if s else 0), z, s, build=build, need=0.3, sides="concrete#a9a49a@0.4")
            if C + 0.12 < depth - 0.3:
                rect(t + "g", P, C + 0.06, W - 0.09, depth, z, s, build=build, need=0.3)
            self.part(t + "w", at(P, C), at(W - 0.09, C), z, z + (PITCH if s + 1 < self.levels else CLEAR), s, (), HALL, th=0.12, build="block")
            if s == 0:
                rect(t + "u", P, A, W - 0.09, C + 0.06, z, s, build=build, need=0.3)
            self.attach(t + "exit", self.exit_sign(at(0.12 + P / 2, 0.16), z + 2.5, turn), f"h{s}.{sign}.0.0" if f"h{s}.{sign}.0.0" in self.panels else t + "a")
            if s + 1 < self.levels:
                carry = [n for n in self.panels if n.startswith(f"p{s}.{sign}.{round((x1 if sign < 0 else x0) * 10)}.")] + [t + "w.0"]
                hold = ",".join(carry)
                rect(t + "m", P, B - LIP, W - 0.09, C - 0.06, z + half, s, supports=hold, need=0.3, th=0.22, sides="concrete#a9a49a@0.4")
                angle = math.atan2(half, run)
                size = [w - 0.05, run / math.cos(angle), 0.24]
                for f, (u0, v, h, face) in enumerate(((P + w, (A + B) / 2, z + half / 2, turn), (P, (A + B) / 2, z + half * 1.5, turn + math.pi))):
                    c = at(u0 + w / 2 + (-0.02 if f else -0.02), v)
                    m = M()
                    n = 10
                    L = size[1]
                    m.box((-size[0] / 2, -L / 2, -size[2] / 2), (size[0] / 2, L / 2, -0.06), "concrete#a9a49a@0.4")
                    co, si = math.cos(angle), math.sin(angle)
                    for j in range(n):
                        # Steps are level, so undo the panel's tilt. +y is downhill.
                        d0, d1 = run / 2 - run * j / n, run / 2 - run * (j + 1) / n
                        h0, h1 = -half / 2 + half * j / n, -half / 2 + half * (j + 1) / n
                        put = lambda x, y, hh: (x, y * co - hh * si, y * si + hh * co)
                        for a, b in ((-size[0] / 2, size[0] / 2),):
                            pts = [put(a, d0, h0 - 0.07), put(b, d0, h0 - 0.07), put(b, d0, h1 - 0.02), put(a, d0, h1 - 0.02), put(a, d1, h1 - 0.02), put(b, d1, h1 - 0.02)]
                            pts = [(p[0], p[1], p[2] - 0.0) for p in pts]
                            m.poly([pts[1], pts[0], pts[3], pts[2]], "concrete#a9a49a@0.4")
                            m.poly([pts[3], pts[4], pts[5], pts[2]][::-1], "concrete#b4aea3@0.5")
                            m.poly([put(a, d0 + 0.015, h1 - 0.055), put(b, d0 + 0.015, h1 - 0.055), put(b, d0 + 0.015, h1 - 0.015), put(a, d0 + 0.015, h1 - 0.015)][::-1], "paint#c9a53a@0.6")
                    zc = h - (size[2] / 2) * math.cos(angle)
                    name = t + "f" + str(f)
                    o = self.panel(name, m, (c[0], c[1], zc), face, "stair", "steelDeck", s, size, tilt=angle, supports=t + "m", need=0.5)
                    # The two flights are drawn 5 cm apart. Their boxes meet, or one drops through between them.
                    o["size"] = [w + 0.05, size[1], size[2]]
                    self.handrail(name, at, u0 + (0.03 if f else w - 0.13), A, B, z + (half if f else 0), half * (1 if not f else -1), f, half)
                self.rail(t + "n", at(P, B), at(P, C - 0.06), z + half, s, supports=t + "m")
            if s:
                self.rail(t + "r", at(P + 0.05, A + 0.16), at(P + 0.05, C - 0.06), z, s, supports=f"{t}a,{t}b")
            if s == self.levels - 1:
                self.rail(t + "u", at(P + w, A), at(W - 0.09, A), z, s, supports=t + "l")
            if s == 0:
                self.part(t + "k", at(P, A + 0.16), at(P, C - 0.06), 0, 1.6, 0, (), HALL, th=0.12, cased=False)
            # On the ground floor the first lamp has failed and the second flickers; what one sees by is the grey morning from the open end.
            if s:
                self.lamp(*at(P / 2, 1.2), z + 2.7, 420, 0xffe8c8, 7.5, t + "a", False, direction=(0, 0, -1), angle=1.3, softness=0.4, face=[0.19, -0.065])
            self.lamp(*at(P / 2, depth - 1.6), z + 2.7, 520, 0xffe8c8, 7.0, t + "b", False, direction=(0, 0, -1), angle=1.3, softness=0.4, face=[0.19, -0.065], **({} if s else {"flicker": 0.7}))
            if not s:
                (x0_, y0_), (x1_, y1_) = at(P * 0.7, depth + 2.2), at(P * 0.55, depth - 4.5)
                L = math.dist((x0_, y0_), (x1_, y1_))
                self.lamp(x0_, y0_, z + 2.5, 1500, 0x9db4d6, 13, t + "b", False, direction=((x1_ - x0_) / L, (y1_ - y0_) / L, -0.36), angle=0.62, softness=0.8, battery=True, shadow=True)
            for u, v in ((P / 2, 1.2), (P / 2, depth - 1.6)):
                x, y = at(u, v)
                m = M()
                m.rod((x, y, z + 2.77), (x, y, z + CLEAR), 0.19, "paint#f2efe6", 10, 0.2)
                over = next((n for (q, a, b, c, d, n) in self.rects if q == s + 1 and a <= x <= c and b <= y <= d), None)
                self.attach(f"{t}lamp{v:.0f}", m, over or (f"s{k}.{s + 1}a" if False else t + "a"))
            side = "north" if sign < 0 else "south"
            self.mark("Stairs", f"{side} stair, floor {s + 1} landing", *at(P + w, A / 2), z)
            self.mark("Stairs", f"{side} gallery, floor {s + 1}", *at(P + w, (C + depth) / 2), z)
            self.mark("Stairs", f"{side} passage, floor {s + 1}", *at(P / 2, depth / 2), z)
            if s + 1 < self.levels:
                self.mark("Stairs", f"{side} stair, turn above floor {s + 1}", *at(P + w, (B + C) / 2), z + half)

    def handrail(self, name, at, u, v0, v1, z, rise, f, half):
        m = M()
        low = z if not f else z
        a, b = at(u, v0), at(u, v1)
        za, zb = (low, low + half) if not f else (low + half, low)
        m.rod((a[0], a[1], za + 0.9), (b[0], b[1], zb + 0.9), 0.022, DARK, 6)
        for j in range(5):
            t = (j + 0.5) / 5
            x, y, h = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t
            m.rod((x, y, h), (x, y, h + 0.9), 0.014, DARK, 5, caps=False)
        self.attach(name + "h", m, name)

    def exit_sign(self, p, z, turn):
        m = M().place(p[0], p[1], z, turn)
        m.box((-0.17, -0.03, -0.1), (0.17, 0.03, 0.1), "paint#e6e3da")
        for s in (-1, 1):
            for x in (-0.1, -0.035, 0.035, 0.1):
                m.box((x - 0.022, s * 0.031, -0.055), (x + 0.022, s * 0.034, 0.055), "paint#e02a1e!0.12")
        return m

    def ramps(self):
        """A short concrete slope at every ground exit that stands too far above the yard to step up to."""
        outs = [(q * abs(self.face(0, k * 9.6, 0, q)), k * 9.6, q, 0) for q in (-1, 1) for k in (-1, 1)]
        outs += [((h[0] + 1.2) if k == 0 else (h[1] - 1.2), (-1 if k == 0 else 1) * abs(self.face((h[0] + h[1]) / 2, 0, 1, -1 if k == 0 else 1)), 0, -1 if k == 0 else 1) for k, h in enumerate(self.halls)]
        for i, (x, y, nx, ny) in enumerate(outs):
            drop = -self.ground(x + nx * 1.6, y + ny * 1.6)
            self.mark("Outside", f"Ground exit {i + 1}", x + nx * 1.4, y + ny * 1.4, -drop)
            if drop < 0.2:
                continue
            run = max(1.4, drop * 4.5)
            tilt = math.atan2(drop, run)
            L = run / math.cos(tilt) + 0.2
            m = M()
            m.box((-1.3, -L / 2, -0.1), (1.3, L / 2, 0.1), "concrete#b9b3a8@0.4")
            turn = math.atan2(-nx, ny)
            c = 0.12 + run / 2
            self.panel(f"ramp{i}", m, (x + nx * c, y + ny * c, -drop / 2 - 0.1), turn, "floor", "slab", 0, [2.6, L, 0.2], tilt=tilt)
            # The floor ends inside the wall and the slope begins outside it. A doorstep closes the trench between them (sills.ts): one sees it as part of the
            # slope, one stands on the floor slab behind it, whose box reaches as far. No panel of its own: Mission 1 counts them.
            step = M()
            u, w = (-0.20, 0.10), 1.28
            lo, hi = [(x + nx * u[k] - abs(ny) * w * (1 - 2 * k), y + ny * u[k] - abs(nx) * w * (1 - 2 * k)) for k in (0, 1)]
            step.box((min(lo[0], hi[0]), min(lo[1], hi[1]), -0.24), (max(lo[0], hi[0]), max(lo[1], hi[1]), -0.004), "concrete#b9b3a8@0.4")
            self.attach(f"doorstep{i}", step, f"ramp{i}", inside=False)
            px, py = x - nx * 0.5, y - ny * 0.5
            for p in self.panels.values():
                X, Y = p["size"][0] / 2, p["size"][1] / 2
                if p["kind"] == "floor" and p["storey"] == 0 and abs(p["centre"].z + p["size"][2] / 2) < 0.02 and any(abs(px + abs(ny) * o - p["centre"].x) < X and abs(py + abs(nx) * o - p["centre"].y) < Y for o in (-1.29, 0, 1.29)):
                    grown = list(p["obj"]["size"])
                    grown[0 if nx else 1] += 0.56
                    p["obj"]["size"] = grown

    # Roof
    def roof(self, skirt=4.4, rise=1.32):
        X = max(p[0] for p in self.ring)
        Y = max(p[1] for p in self.ring)
        x = abs(self.face(0, 0.0, 0, 1))
        y = 10.75
        z = self.levels * PITCH
        e = 0.72
        X, Y = X - 0.35, Y - 0.35
        ring = [(-X, Y), (X, Y), (X, y), (x, y), (x, -y), (X, -y), (X, -Y), (-X, -Y), (-X, -y), (-x, -y), (-x, y), (-X, y)]
        n = len(ring)

        def shifted(d):
            out = []
            for i in range(n):
                a, b, c = ring[i - 1], ring[i], ring[(i + 1) % n]
                off = []
                for p, q in ((a, b), (b, c)):
                    L = math.dist(p, q)
                    off.append((-(q[1] - p[1]) / L * d, (q[0] - p[0]) / L * d))
                out.append((b[0] + off[0][0] + off[1][0], b[1] + off[0][1] + off[1][1]))
            return out
        outer, inner = shifted(e), shifted(-skirt)
        base = z + 0.1
        for i in range(n):
            j = (i + 1) % n
            a, b, c, d = outer[i], outer[j], inner[j], inner[i]
            pts = [(*a, base), (*b, base), (*c, base + rise), (*d, base + rise)]
            if math.dist(c, d) < 0.3:
                pts = [(*a, base), (*b, base), ((c[0] + d[0]) / 2, (c[1] + d[1]) / 2, base + rise)]
            names = self.slope(f"roof{i}.", pts, self.levels, SHINGLE, WHITE, 0.16, step=4.4, fascia=DARK, need=0.3)
            back = M()
            back.poly([(*c, base + rise - 0.02), (*d, base + rise - 0.02), (*d, z), (*c, z)], "membrane#cfcfc8")
            back.poly([(*d, base + rise - 0.02), (*c, base + rise - 0.02), (*c, z), (*d, z)], "membrane#cfcfc8")
            if math.dist(c, d) > 0.3:
                self.attach(f"back{i}", back, names[len(names) // 2], inside=False)
        plant = M()
        for i, (px, py) in enumerate(((-15, -13), (-9, -13.4), (2, -13), (9, -13), (15, 13), (8, 13.4), (-4, 13), (-13, 13), (14.6, 3), (14.6, -4), (-15, 4), (-15, -5))):
            plant.rbox((px - 0.55, py - 0.5, z + 0.12), (px + 0.55, py + 0.5, z + 1.05), 0.05, "paint#a7a59c@0.5", False)
            plant.rod((px, py, z + 1.05), (px, py, z + 1.09), 0.4, DARK, 10)
        self.attach("plant", plant, next(r[5] for r in self.rects if r[0] == self.levels), inside=False)

    # Plain flats, seen through windows and holes
    def furnish(self, skip=()):
        import rooms
        for s in range(self.levels):
            for sign in (-1, 1):
                for i, (span, _) in enumerate(self.bands[sign]):
                    if span == self.halls[0 if sign < 0 else 1] or (s, sign, i) in skip:
                        continue
                    rooms.plain(self, s, sign, span, i)
            for q in (-1, 1):
                for i, (y0, y1) in enumerate(((-8.5, 0), (0, 8.5))):
                    rooms.side(self, s, q, y0, y1, i)

    def corridor_lamps(self):
        for s in range(self.levels):
            z = s * PITCH + CLEAR
            spots = [(x, sign * 9.65) for sign in (-1, 1) for x in (-21.5, -16.5, -11, -5.5, 0, 5.5, 11, 16.5, 21.5)] + [(q * 10.8, y) for q in (-1, 1) for y in (-3.2, 3.2)]
            for i, (x, y) in enumerate(spots):
                m = M()
                m.box((x - 0.6, y - 0.15, z - 0.05), (x + 0.6, y + 0.15, z), "paint#c9c7c0")
                m.box((x - 0.57, y - 0.12, z - 0.062), (x + 0.57, y + 0.12, z - 0.05), "paint#f2efe6")
                over = next(r[5] for r in self.rects if r[0] == s + 1 and r[1] <= x <= r[3] and r[2] <= y <= r[4])
                self.attach(f"lampc{s}.{i}", m, over)
                if (s * 7 + i) % 22 == 6:
                    continue  # this one has failed
                self.lamp(x, y, z - 0.12, 1250 if i % 2 else 420, 0xfff4e4, 6.0, over, i % 2 == 1, **({"flicker": 0.55} if (s * 7 + i) % 22 == 4 else {}), direction=(0, 0, -1), angle=1.3, softness=0.35, face=[0.57, 0.052, 0.12])

    def finish(self):
        import json
        # The yard lies a little below the floor. People count as inside a doorway only above its lower edge, so ground doors reach down to the yard.
        for name, p in self.panels.items():
            hole = p["obj"].get("opening")
            if hole and p["storey"] == 0 and p["kind"] == "wall" and abs(p["centre"].z + hole[1]) < 0.03:
                p["obj"]["opening"] = [hole[0], hole[1] - 0.6, hole[2], hole[3]]
        # A balcony hangs on the wall below and on the floor behind it; either will hold it.
        for name, p in self.panels.items():
            if p["kind"] == "floor" and name.startswith("w") and name.endswith("d"):
                x, y = p["centre"].x, p["centre"].y
                near = min((r for r in self.rects if r[0] == p["storey"]), key=lambda r: math.dist((x, y), ((r[1] + r[3]) / 2, (r[2] + r[4]) / 2)))
                p["obj"]["supports"] += "," + near[5]
                p["obj"]["need"] = 0.4
        ids = {name: i for i, name in enumerate(self.panels)}
        for lamp in self.lights:
            lamp["panel"] = ids[lamp.pop("owner")]
        (self.folder / "names.json").write_text(json.dumps(ids, separators=(",", ":")) + "\n")
        import dress
        dress.write(self, ids)
        info = self.info
        data = dict(slug=info["slug"], origin=info["origin"], yaw=info["yaw"], volumes=getattr(self, "volumes", {}), zones=getattr(self, "zones", {}), lights=self.lights)
        (self.folder / "fixtures.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
        (self.folder / "marks.json").write_text(json.dumps(self.marks, indent=0) + "\n")
        super().finish()

    def volume(self, name, low, high, spacing):
        """A probe volume: the world-aligned box round a box in the model's axes."""
        pts = [self.world(x, y, 0) for x in (low[0], high[0]) for y in (low[1], high[1])]
        y = self.info["origin"][1]
        lo, hi = [min(p[0] for p in pts), y + low[2], min(p[2] for p in pts)], [max(p[0] for p in pts), y + high[2], max(p[2] for p in pts)]
        self.volumes = getattr(self, "volumes", {})
        self.volumes[name] = dict(min=[round(v, 2) for v in lo], max=[round(v, 2) for v in hi], spacing=spacing)
