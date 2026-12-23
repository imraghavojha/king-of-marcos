"""Arba clubhouse and the pool courtyard. python3 tools/city/heroes/arba-club/model.py"""
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "arba"))
import grounds as g  # noqa: E402
import rooms  # noqa: E402
from block import Block, snap  # noqa: E402
from lib import M  # noqa: E402
from rooms import BLACK, CHROME, OAK, R, STEEL, WALNUT  # noqa: E402

ring = snap([tuple(p) for p in json.loads((HERE / "hero.json").read_text())["footprints"][0]])
TOP, CEILING = 3.55, 3.3
TAUPE, STONE, WHITE = "stucco#b0a797@0.3", "ledgestone#a18c7b@0.35", "paint#eeeae1@0.35"
GREY, FEATURE, FLOOR = "drywall#d4d1ca@0", "drywall#3d4653@0", "woodFloor#a39a8e@0.2"


class Club(Block):
    def __init__(self):
        super().__init__(HERE, ring, 1)
        self.edges = self.kinds()

    def L(self, X, Z):
        return self.local(X, Z)

    def shell(self):
        k = 0
        for i, (a, b, _, n) in enumerate(self.edges):
            L = math.dist(a, b)
            u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
            count = max(1, round(L / 3.1))
            for j in range(count):
                A, B = [(a[0] + u[0] * L * t, a[1] + u[1] * L * t) for t in (j / count, (j + 1) / count)]
                mid = ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)
                w = L / count
                door = next((d for d in DOORS if math.dist(d[0], mid) < w / 2 + 0.05), None)
                hole = None
                if door:
                    hole = (-door[1] / 2, 0.0, door[1] / 2, 2.35)
                elif w > 2.4:
                    hole = (-0.95, 0.75, 0.95, 2.85)
                elif w > 1.5:
                    hole = (-0.45, 0.75, 0.45, 2.85)
                low = self.base
                mz = (low + TOP) / 2
                k += 1

                def trim(m, W, h, t, hole=hole, door=door, w=w, k=k):
                    spans = [(-W, W)] if not (hole and door) else [(-W, hole[0] - 0.1), (hole[2] + 0.1, W)]
                    for p, q in spans:
                        m.box((p, t, -h), (q, t + 0.05, 0.62 - mz), STONE, skip="bs")
                        m.box((p, t, 0.62 - mz), (q, t + 0.08, 0.7 - mz), WHITE, skip="s")
                    m.box((-W, t, h - 0.26), (W, t + 0.03, h), WHITE, skip="s")
                    if hole:
                        m.ring(hole[0], hole[1] - mz, hole[2], hole[3] - mz, 0.12, t, t + 0.045, WHITE)
                        if not door and w > 2.9 and k % 3 == 0:
                            for s in (-1, 1):
                                x = s * (hole[2] + 0.37)
                                m.box((x - 0.2, t, hole[1] - mz), (x + 0.2, t + 0.035, hole[3] - mz), "paint#7b3336@0.3", skip="s")
                name = f"w{i}.{j}"
                self.wall_panel(name, A, B, low, TOP, 0, TAUPE, GREY, 0.28, hole, "wall", "studStucco", trim, need=0.34)
                if hole and not door:
                    self.fill_panel(name + "g", name, "grid", blind=[0, 0.4, 0, 0.7][k % 4])
                elif door and door[3] == "shut":
                    self.fill_panel(name + "g", name, "slider")
                if door:
                    self.mark("Clubhouse", door[2], *mid, 0.0, f"{door[1]:.1f} m wide")

    def rects_(self):
        """The plan as rectangles, for floors, ceilings and roofs."""
        return [(-15.3, -18.5, -1.5, -12.4), (-15.7, -12.4, 0.4, -6.95), (-15.7, -6.95, -1.6, -3.9), (-15.3, -3.9, 6.68, 10.1), (6.68, -3.6, 9.06, 10.1), (9.06, -7.95, 17.4, 3.85), (9.06, 3.85, 20.3, 10.1), (10.5, 10.1, 20.3, 13.5), (-9.0, 10.1, -1.2, 13.65)]

    def floors(self):
        for r, (x0, y0, x1, y1) in enumerate(self.rects_()):
            nx, ny = max(1, round((x1 - x0) / 3.6)), max(1, round((y1 - y0) / 3.6))
            for i in range(nx):
                for j in range(ny):
                    a, c = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx
                    b, d = y0 + (y1 - y0) * j / ny, y0 + (y1 - y0) * (j + 1) / ny
                    self.slab(f"f{r}.{i}.{j}", (a, b), (c, d), 0.0, 0, FLOOR, th=0.25, build="slab", inside=1)
                    self.slab(f"c{r}.{i}.{j}", (a, b), (c, d), CEILING + 0.2, 1, "insulation#b8a07a", "drywall#efede8@0", 0.2, "drywall", "roof", inside=1, need=0.3)
                    self.rects.append((1, a, b, c, d, f"c{r}.{i}.{j}"))

    def hip(self, name, x0, y0, x1, y1, over=0.7, pitch=0.5, base=None):
        z = (TOP + 0.12) if base is None else base
        x0, y0, x1, y1 = x0 - over, y0 - over, x1 + over, y1 + over
        w, d = x1 - x0, y1 - y0
        h = min(w, d) / 2
        r = z + h * pitch
        lo, hi = (x0, y0), (x1, y1)
        if w >= d:
            p, q = (x0 + h, (y0 + y1) / 2, r), (x1 - h, (y0 + y1) / 2, r)
            faces = [[(x0, y1, z), (x1, y1, z), q, p], [(x1, y1, z), (x1, y0, z), q], [(x1, y0, z), (x0, y0, z), p, q], [(x0, y0, z), (x0, y1, z), p]]
        else:
            p, q = ((x0 + x1) / 2, y0 + h, r), ((x0 + x1) / 2, y1 - h, r)
            faces = [[(x0, y1, z), (x1, y1, z), q], [(x1, y1, z), (x1, y0, z), p, q], [(x1, y0, z), (x0, y0, z), p], [(x0, y0, z), (x0, y1, z), q, p]]
        for i, f in enumerate(faces):
            if math.dist(f[-1], f[-2]) < 0.05:
                f = f[:-1]
            self.slope(f"{name}{i}.", f, 2, "shingle#85776d@0.4", "paint#e4e0d6", 0.16, step=4.5, fascia=WHITE, need=0.2)

    def roof(self):
        self.hip("ra", -15.5, -18.6, -1.3, 10.1)
        self.hip("rb", -15.5, -3.9, 17.4, 10.1, pitch=0.71)
        self.hip("rc", 9.0, -8.0, 17.45, 6.0)
        self.hip("rd", 10.5, 3.9, 20.35, 13.55)
        self.hip("re", -9.05, 6.0, -1.15, 13.7)
        self.hip("rf", -15.7, -12.4, 0.5, -6.9, over=0.7)
        # Covered edge by the pool on narrow dark posts
        for i, x in enumerate((0.9, 3.7, 6.4)):
            g.post(self, f"porch{i}", x, -6.6, 3.0, 0.14, "paint#eeeae1@0.3", low=0)
        m = M()
        self.slope("porchroof", [(7.1, -7.2, 3.02), (0.3, -7.2, 3.02), (0.3, -3.9, 4.0), (7.1, -3.9, 4.0)], 1, "shingle#85776d@0.4", "paint#e4e0d6", 0.14, step=3.6, fascia=WHITE, supports="porch0,porch1,porch2")
        for i, x in enumerate((0.6, 3.4, 6.2, 9.0)):
            g.post(self, f"front{i}", x, 12.6, 3.0, 0.16, "paint#eeeae1@0.3", low=0)
        self.slope("frontroof", [(-1.0, 13.3, 3.02), (10.2, 13.3, 3.02), (10.2, 9.9, 4.1), (-1.0, 9.9, 4.1)], 1, "shingle#85776d@0.4", "paint#e4e0d6", 0.14, step=3.8, fascia=WHITE, supports="front0,front1,front2,front3")

    def inside(self):
        P = lambda name, a, b, doors=(), mat=GREY, other=None, **k: self.part(name, a, b, 0, CEILING, 0, [(self.door_spot(a, b, w, d, 0.14, 0.9), d, 2.35) for w, d in doors], mat, other, 0.14, **k)
        P("i.games", (-15.55, self.line(-7.0, 1)), (-1.6, self.line(-7.0, 1)), ((3.0, 1.6), (11.6, 1.6)))
        P("i.gym", (-15.25, self.line(0.6, 1)), (-3.0, self.line(0.6, 1)), ((9.6, 1.6),), GREY)
        P("i.gymside", (self.line(-3.0, 0), 0.66), (self.line(-3.0, 0), 9.95), ((2.2, 1.5),), "drywall#b9b4a8@0", FEATURE)
        P("i.lounge", (self.line(8.9, 0), -3.45), (self.line(8.9, 0), 9.95), ((2.4, 1.5), (9.6, 1.5)), GREY)
        P("i.study", (9.15, self.line(1.2, 1)), (17.25, self.line(1.2, 1)), ((5.6, 1.4),), GREY)
        P("i.mail", (self.line(13.4, 0), 4.0), (self.line(13.4, 0), 13.4), ((3.0, 1.4),), GREY)
        spots = {"Lounge": (5.4, 0.6), "Games room": (-8.5, -10.4), "Gym": (-9.5, 5.6), "Bar and hall": (-8.0, -3.4), "Computer room": (13.2, -4.2), "Mail room": (17.0, 8.6), "Office": (11.2, 7.6), "Behind the pool doors": (2.6, -1.8)}
        for n, (x, y) in spots.items():
            self.mark("Clubhouse", n, x, y, 0.0)
        self.lounge()
        self.games()
        self.gym()
        self.others()

    def put(self, name, piece, x, y, turn=0.0, solid=None, **k):
        rooms.put(self, name, piece, x, y, 0, turn, solid, **k)

    def down(self, x, y, candela=1500, radius=6.0, colour=0xfff1dc):
        over = next(r[5] for r in self.rects if r[1] <= x <= r[3] and r[2] <= y <= r[4])
        m = M()
        m.rod((x, y, CEILING - 0.02), (x, y, CEILING), 0.11, "paint#f4efe2", 10, 0.13)
        self.attach(f"down{x:.1f},{y:.1f}", m, over)
        self.lamp(x, y, CEILING - 0.1, candela, colour, radius, over, True, direction=(0, 0, -1), angle=1.2, softness=0.4, face=[0.11, 0.08])

    def lounge(self):
        import rooms as r
        m = M()
        x = self.line(-3.0, 0) + 0.075  # Recessed television wall
        m.box((x, 3.6, 0), (x + 0.03, 7.6, CEILING), FEATURE)
        m.box((x + 0.03, 4.1, 1.15), (x + 0.1, 7.1, 2.75), "paint#0e0f11")
        m.poly([(x + 0.105, 4.2, 1.22), (x + 0.105, 7.0, 1.22), (x + 0.105, 7.0, 2.68), (x + 0.105, 4.2, 2.68)], "paint#15171b")
        for y0, y1 in ((1.8, 3.6), (7.6, 9.9)):
            m.box((x, y0, 0.1), (x + 0.02, y1, CEILING), "fieldstone#b9b4aa@0.2")
        self.attach("tvwall", m, "i.gymside.1")
        orange, petrol, slate = "canvas#cf4a22@0.1", "canvas#1f6a72@0.1", "canvas#4a4f5c@0.1"
        self.put("sofa a", r.couch, 1.2, 1.1, 0, (2.2, 0.92, 0.6), w=2.2, cloth=slate, seed=1)
        self.put("sofa b", r.couch, 1.2, 7.9, R["down"], (2.2, 0.92, 0.6), w=2.2, cloth=slate, seed=2)
        self.put("lounge rug", lambda m: r.rug(m, 5.4, 5.0, "canvas#5a6470@0.1", "canvas#b9b2a4@0.1"), 2.0, 2.0)
        self.put("long table", r.table, 7.0, -2.2, 0, None, w=1.1)
        for i, t in enumerate((0, 1.57, 3.14, 4.71)):
            self.put(f"long stool {i}", r.stool, 7.0 + math.sin(t) * 0.85, -2.2 - math.cos(t) * 0.85, t)
        self.put("sofa c", r.couch, -1.0, -3.0, R["right"], (1.6, 0.92, 0.6), w=1.6, cloth=petrol, seed=9)
        self.put("console", r.shelf, 5.2, 9.75, R["down"], (1.4, 0.3, 1.8), w=1.4, seed=11)
        self.put("wing table", r.coffee, 1.2, 4.2, 0, (1.1, 0.55, 0.42))
        for i, (px, py, t, c) in enumerate(((3.6, 2.5, R["left"], orange), (3.6, 4.2, R["left"], orange), (3.6, 6.0, R["left"], orange), (-1.6, 3.0, R["right"] - 0.4, orange), (7.6, 1.6, R["left"], petrol), (7.6, 7.6, R["left"], petrol))):
            self.put(f"armchair {i}", r.couch, px, py, t, (1.0, 0.9, 0.6), w=1.0, cloth=c, seed=i)
        self.put("open shelf", r.shelf, 8.75, 5.0, R["left"], (0.9, 0.3, 1.8), seed=3)
        for i, (px, py) in enumerate(((8.4, 0.2), (8.4, 9.3), (-2.4, 9.4), (-2.3, -3.3))):
            self.put(f"fig {i}", r.plant, px, py, R["left"] if px > 0 else R["right"], seed=i, s=1.5)
        rooms.hang(self, "clock", self.clock, self.line(8.9, 0) - 0.08, 3.3, 0, R["left"])
        for i, (px, py) in enumerate(((0.4, 2.8), (3.2, 5.6), (5.6, 2.6))):
            over = next(q[5] for q in self.rects if q[1] <= px <= q[3] and q[2] <= py <= q[4])
            m = M()
            m.rod((px, py, 2.45), (px, py, CEILING), 0.012, "steel#b08a45", 5)
            for k in range(26):
                a, z = k * 2.4, 1 - 2 * (k + 0.5) / 26
                q = math.sqrt(1 - z * z)
                e = (px + q * math.cos(a) * 0.34, py + q * math.sin(a) * 0.34, 2.4 + z * 0.34)
                m.rod((px, py, 2.4), e, 0.004, "steel#b08a45", 3, caps=False)
                if k % 2:
                    m.ball(e, 0.02, "paint#ffe2ae!0.4", 4)
            self.attach(f"sunburst{i}", m, over)
            self.lamp(px, py, 2.4, 95, 0xffd9a0, 6, over, False)
        self.put("desk front", r.counter, 6.2, 8.3, R["down"], (2.6, 0.62, 0.92), w=2.6, front="paint#4a4f58")
        for px, py in ((-1.2, 1.2), (-1.2, 7.6), (2.4, 0.2), (2.4, 9.0), (6.4, 5.0), (6.6, 9.0), (6.6, -1.4), (1.6, -2.6), (-0.6, 4.4)):
            self.down(px, py)

    def clock(self, m):
        z = 2.2
        for a in range(24):
            p, q = math.tau * a / 24, math.tau * (a + 1) / 24
            for r0, r1 in ((0.5, 0.42), (0.2, 0.16)):
                m.poly([(r0 * math.cos(p), 0.03, z + r0 * math.sin(p)), (r0 * math.cos(q), 0.03, z + r0 * math.sin(q)), (r1 * math.cos(q), 0.03, z + r1 * math.sin(q)), (r1 * math.cos(p), 0.03, z + r1 * math.sin(p))][::-1], OAK)
        for a in range(12):
            t = math.tau * a / 12
            c, s = math.cos(t), math.sin(t)
            m.poly([(c * 0.4 - s * 0.02, 0.03, z + s * 0.4 + c * 0.02), (c * 0.4 + s * 0.02, 0.03, z + s * 0.4 - c * 0.02), (c * 0.22 + s * 0.02, 0.03, z + s * 0.22 - c * 0.02), (c * 0.22 - s * 0.02, 0.03, z + s * 0.22 + c * 0.02)], BLACK)
        m.box((-0.01, 0.03, z), (0.01, 0.04, z + 0.3), BLACK)
        m.box((-0.2, 0.03, z - 0.01), (0, 0.04, z + 0.01), BLACK)

    def games(self):
        r = rooms

        def pool(m):
            m.rbox((-1.25, 0, 0.66), (1.25, 1.4, 0.84), 0.05, "paint#2f3238")
            m.box((-1.12, 0.13, 0.8), (1.12, 1.27, 0.845), "canvas#8d949c@0")
            for x in (-0.75, 0.75):
                m.box((x - 0.12, 0.25, 0), (x + 0.12, 1.15, 0.66), "paint#2a2c31")
            cols = ("paint#d8b02c", "paint#2447a8", "paint#c5302c", "paint#5d2d72", "paint#d8692c", "paint#2e7a44", "paint#7a2020", "paint#151515")
            n = 0
            for i in range(4):
                for j in range(i + 1):
                    m.ball((0.5 + i * 0.052, 0.7 + (j - i / 2) * 0.06, 0.873), 0.028, cols[n % 8], 6)
                    n += 1
            m.ball((-0.6, 0.62, 0.873), 0.028, "paint#efeee8", 6)
            m.rod((-0.9, 0.3, 0.87), (0.35, 0.55, 0.88), 0.012, OAK, 5)

        def pingpong(m):
            m.box((-1.37, 0, 0.72), (1.37, 1.52, 0.76), "paint#24466e")
            for a, b, c, d in ((-1.37, 0, 1.37, 0.02), (-1.37, 1.5, 1.37, 1.52), (-1.37, 0.75, 1.37, 0.765), (-1.37, 0, -1.35, 1.52), (1.35, 0, 1.37, 1.52)):
                m.box((a, b, 0.76), (c, d, 0.762), "paint#e8e8e4", skip="b")
            m.box((-0.01, -0.1, 0.76), (0.01, 1.62, 0.91), "canvas#2a2b2e")
            for x in (-0.9, 0.9):
                for y in (0.15, 1.37):
                    m.box((x - 0.03, y - 0.03, 0), (x + 0.03, y + 0.03, 0.72), "steel#8f97a0")
            m.rod((0.7, 0.5, 0.762), (0.7, 0.5, 0.775), 0.08, "paint#c5302c", 12)
            m.box((0.76, 0.47, 0.762), (0.88, 0.53, 0.78), OAK)
            m.ball((0.5, 0.8, 0.78), 0.02, "paint#f0f0ec", 6)
        self.put("billiards", pool, -8.6, -12.9, 0, (2.5, 1.4, 0.84))
        self.put("table tennis", pingpong, -5.6, -17.5, 0, (2.74, 1.52, 0.76))
        self.put("games sofa", r.couch, -14.0, -15.6, R["right"], (2.3, 0.92, 0.6), w=2.3, cloth="canvas#2f4668", seed=4)
        self.put("games low", r.coffee, -12.6, -15.6, R["right"], (1.1, 0.55, 0.42))
        for i, (px, py) in enumerate(((-13.6, -10.4), (-3.2, -9.4), (-10.0, -17.0))):
            self.put(f"high table {i}", lambda m: (m.rod((0, 0, 1.02), (0, 0, 1.06), 0.38, WALNUT, 14), m.rod((0, 0, 0), (0, 0, 1.02), 0.04, BLACK, 7), m.rod((0, 0, 0), (0, 0, 0.03), 0.26, BLACK, 10)), px, py)
            for k in range(3):
                t = 2.1 * k + i
                self.put(f"bar stool {i}.{k}", lambda m: g.wicker_chair(m, True), px + math.sin(t) * 0.95, py - math.cos(t) * 0.95, t)
        m = M()
        y = self.line(-7.0, 1) - 0.075
        for i in range(2):
            for j in range(2):
                m.box((-9.2 + i * 1.22, y - 0.06, 1.15 + j * 0.72), (-8.0 + i * 1.22, y, 1.85 + j * 0.72), "paint#101114")
        self.attach("games walls", m, "i.games.1")
        for i, (px, py) in enumerate(((-12.6, -9.8), (-8.6, -9.8), (-4.6, -9.8), (-12.6, -13.2), (-8.6, -12.2), (-4.6, -13.2), (-11.0, -16.6), (-6.4, -16.6))):
            over = next(q[5] for q in self.rects if q[1] <= px <= q[3] and q[2] <= py <= q[4])
            m = M()
            for s in (-0.5, 0.5):
                m.rod((px + s, py, 2.72), (px + s, py, CEILING), 0.004, BLACK, 3, caps=False)
            m.box((px - 0.65, py - 0.13, 2.62), (px + 0.65, py + 0.13, 2.72), "steel#8a8c90")
            self.attach(f"trough{i}", m, over)
            self.lamp(px, py, 2.6, 1150, 0xfff0dc, 6.5, over, True, direction=(0, 0, -1), angle=1.3, softness=0.4, face=[0.62, 0.015, 0.11])
        for i, (px, py) in enumerate(((-10.6, -11.6), (-6.6, -11.6), (-3.4, -14.6))):
            over = next(q[5] for q in self.rects if q[1] <= px <= q[3] and q[2] <= py <= q[4])
            m = M()
            m.rod((px, py, 2.85), (px, py, CEILING), 0.02, STEEL, 6)
            m.rod((px, py, 2.72), (px, py, 2.88), 0.12, STEEL, 12)
            for k in range(3):
                a = k * math.tau / 3 + i
                c, s = math.cos(a), math.sin(a)
                q = [(px + c * 0.12 - s * 0.05, py + s * 0.12 + c * 0.05, 2.8), (px + c * 0.12 + s * 0.05, py + s * 0.12 - c * 0.05, 2.8), (px + c * 0.68 + s * 0.08, py + s * 0.68 - c * 0.08, 2.83), (px + c * 0.68 - s * 0.08, py + s * 0.68 + c * 0.08, 2.79)]
                m.poly(q, "paint#5a5c60")
                m.poly(q[::-1], "paint#5a5c60")
            self.attach(f"fan{i}", m, over)

    def gym(self):
        def mill(m):
            m.box((-0.42, 0, 0.05), (0.42, 1.9, 0.2), "paint#26272a")
            m.box((-0.3, 0.1, 0.2), (0.3, 1.85, 0.21), "canvas#3a3b3e")
            for s in (-1, 1):
                m.rod((s * 0.4, 0.25, 0.2), (s * 0.38, 0.12, 1.25), 0.035, "steel#9a9c9e", 6)
                m.rod((s * 0.38, 0.12, 1.02), (s * 0.38, 0.65, 0.98), 0.025, BLACK, 6)
            m.rbox((-0.44, 0.02, 1.15), (0.44, 0.2, 1.5), 0.05, "paint#2b2c30")
            m.poly([(0.22, 0.205, 1.24), (-0.22, 0.205, 1.24), (-0.22, 0.205, 1.44), (0.22, 0.205, 1.44)], "paint#2a4a5a!0.04")

        def bench(m):
            m.box((-0.15, 0, 0.4), (0.15, 1.2, 0.5), "canvas#26272a")
            m.box((-0.04, 0.1, 0), (0.04, 1.1, 0.4), STEEL)
            for s in (-1, 1):
                m.rod((s * 0.55, 0.15, 0), (s * 0.55, 0.15, 1.15), 0.035, BLACK, 6)
                m.rod((s * 0.8, 0.15, 1.12), (s * 0.95, 0.15, 1.12), 0.2, BLACK, 12)
            m.rod((-1.05, 0.15, 1.12), (1.05, 0.15, 1.12), 0.014, CHROME, 6)
        for i in range(4):
            self.put(f"treadmill {i}", mill, -13.6 + i * 1.5, 9.7, R["down"], (0.85, 1.9, 0.4))
        for i in range(2):
            self.put(f"bench {i}", bench, -12.6 + i * 3.0, 3.0, 0, (1.2, 1.2, 0.5))
        self.put("dumbbells", lambda m: [m.box((-1.4, 0, 0.35 + 0.35 * j), (1.4, 0.4, 0.4 + 0.35 * j), BLACK) for j in range(2)] + [m.rod((-1.25 + i * 0.28, 0.06, 0.48 + 0.35 * j), (-1.25 + i * 0.28, 0.34, 0.48 + 0.35 * j), 0.07, "paint#2a2b2e", 6) for i in range(10) for j in range(2)], -15.05, 5.2, R["right"], (2.8, 0.4, 0.95))
        m = M()
        m.box((-15.13, 0.8, 0.0), (-15.11, 9.9, 0.95), "steel#8d9194@0.1")
        m.box((-15.1, 9.93, 0.0), (-3.2, 9.95, 0.95), "steel#8d9194@0.1")
        y = self.line(0.6, 1) + 0.08
        m.box((-13.5, y, 0.4), (-9.0, y + 0.01, 2.4), "steel#cfd6d8@0")
        self.attach("gym walls", m, "i.gym.0")
        for px, py in ((-13.4, 2.6), (-9.8, 2.6), (-5.6, 2.6), (-13.4, 6.4), (-9.8, 6.4), (-5.6, 6.4)):
            self.down(px, py, 1200)

    def others(self):
        r = rooms
        y = self.line(-7.0, 1) + 0.08
        self.put("bar", r.counter, -8.6, y, 0, (4.4, 0.62, 0.92), w=4.4, sink=-1.2, uppers=((-2.2, -0.3), (0.6, 2.2)), front="paint#4a4f58")
        self.put("bar things", lambda m: rooms.groceries(m, 2.4, 0.92, 3), -8.0, y, 0)
        self.put("bar island", r.counter, -8.8, -3.6, 0, (3.4, 0.66, 0.92), w=3.4, front="paint#4a4f58")
        for i in range(4):
            self.put(f"island stool {i}", lambda m: g.wicker_chair(m, True), -10.1 + i * 0.85, -2.4, R["down"])
        for px, py in ((-13.4, -4.8), (-9.4, -4.6), (-5.2, -4.8), (-13.0, -1.2), (-8.6, -1.2), (-4.6, -1.4)):
            self.down(px, py)
        for i in range(3):
            self.put(f"pc {i}", r.desk, 11.0 + i * 1.75, -7.65, 0, (1.4, 0.64, 0.75), w=1.4, screens=1, art=3, seed=i, tower=False)
            self.put(f"pc chair {i}", r.chair, 11.0 + i * 1.75, -6.4, R["down"], gaming=False, colour="canvas#8a6a3a")
        self.put("pc island", r.desk, 13.2, -2.6, 0, (1.6, 0.64, 0.75), w=1.6, screens=2, art=1, seed=8, tower=False)
        self.put("printer", lambda m: (m.box((-0.4, 0, 0), (0.4, 0.5, 0.6), WALNUT), m.rbox((-0.3, 0.04, 0.6), (0.3, 0.46, 0.95), 0.03, "paint#d8d8d4")), 17.0, -0.6, R["left"])
        for px, py in ((11.4, -5.6), (15.2, -5.6), (11.4, -1.4), (15.2, -1.4), (11.2, 5.8), (11.2, 9.0), (15.4, 6.0), (18.4, 6.0), (15.4, 10.6), (18.4, 10.6), (11.4, 2.6), (15.4, 2.6)):
            self.down(px, py, 1100)

        def mail(m):
            m.box((-1.8, 0, 0), (1.8, 0.45, 0.25), BLACK)
            m.box((-1.8, 0, 0.25), (1.8, 0.45, 2.0), "steel#a9a69c@0.1")
            for i in range(15):
                for j in range(7):
                    x, z = -1.74 + i * 0.234, 0.32 + j * 0.235
                    m.box((x, 0.45, z), (x + 0.215, 0.458, z + 0.215), "steel#bdb9ae@0.1", skip="s")
        self.put("mailboxes", mail, 20.1, 8.6, R["left"], (3.6, 0.45, 2.0))
        self.put("parcels", lambda m: [r.boxes(m, 1), m.box((0.4, 0.05, 0), (0.95, 0.5, 0.42), "paint#b08a58"), m.box((-0.95, 0.05, 0), (-0.4, 0.5, 0.3), "paint#a67f4e"), m.box((0.45, 0.1, 0.42), (0.85, 0.45, 0.7), "paint#c79a66")], 16.6, 13.25, R["down"])
        self.put("office desk", r.desk, 10.6, 8.4, R["right"], (1.5, 0.64, 0.75), w=1.5, screens=2, art=3, seed=4)
        self.put("office chair", r.chair, 11.9, 8.4, R["right"], gaming=False)

    # Outdoors
    def yard(self):
        pool_deck(self)
        courts(self)
        furniture(self)
        front(self)


DOORS = [((2.62, -3.93), 2.0, "Pool doors", "open"), ((-1.44, -13.92), 1.6, "Games room door to the pool", "open"), ((2.0, 10.17), 2.0, "Front doors", "open"), ((-15.36, -9.6), 1.6, "West door", "open"),
         ((17.48, -2.1), 1.6, "Computer room door", "open"), ((20.37, 8.7), 1.5, "Mail room door", "shut")]


def world(b, pts):
    return [b.local(3480 + x / 14, -400 + y / 14) for x, y in pts]


# Traced on the aerial at 14 pixels to the metre
POOL = [(655, 690), (672, 730), (705, 775), (740, 803), (780, 815), (815, 812), (848, 800), (880, 815), (908, 848), (935, 880), (965, 880), (988, 865), (1000, 830), (990, 800), (968, 765),
        (942, 742), (905, 735), (870, 737), (846, 722), (838, 690), (842, 655), (828, 625), (795, 607), (760, 608), (735, 628), (705, 640), (675, 655)]
EDGE = [(560, 640), (585, 760), (642, 800), (690, 850), (745, 890), (800, 930), (850, 965), (900, 990), (960, 1010), (1010, 990), (1060, 960), (1090, 905), (1062, 850), (1030, 790),
        (1000, 745), (960, 700), (930, 660), (905, 620), (880, 580), (850, 545), (800, 510), (760, 485), (715, 465), (672, 470), (640, 520), (590, 570), (560, 605)]
SPA, ISLAND = (710, 540), (782, 677)


def pool_deck(b):
    P, Q = world(b, POOL), world(b, EDGE)
    n = len(P)
    c = (sum(p[0] for p in P) / n, sum(p[1] for p in P) / n)
    centre = [b.local(3480 + x / 14, -400 + y / 14) for x, y in ((760, 700), (930, 810))]
    b.info["cuts"] = [{"outline": [[round(v, 2) for v in _grow(P, i, 2.9)] for i in range(n)], "top": round(b.info["origin"][1] - 1.75, 2)}]
    info = json.loads((HERE / "hero.json").read_text())
    info["cuts"] = b.info["cuts"]
    (HERE / "hero.json").write_text(json.dumps(info, indent=1) + "\n")
    # Deck: rings of tiles from the water out
    for i in range(n):
        j = (i + 1) % n
        far = max(math.dist(P[i], Q[i]), math.dist(P[j], Q[j]))
        k = max(1, round(far / 3.0))
        for r in range(k):
            t0, t1 = r / k, (r + 1) / k
            quad = [_mix(P[i], Q[i], t0), _mix(P[j], Q[j], t0), _mix(P[j], Q[j], t1), _mix(P[i], Q[i], t1)]
            for s, shape in enumerate(_convex(quad)):
                tile(b, f"deck{i}.{r}.{s}", shape, 0.04, g.DECKING, wall=(P[i], P[j]) if r == 0 and s == 0 else None)
    # Bottom of the pool, deepest in the middle of the south basin, with a beach at the clubhouse end
    xs, ys = [p[0] for p in P], [p[1] for p in P]
    x0, x1, y0, y1 = min(xs) - 0.4, max(xs) + 0.4, min(ys) - 0.4, max(ys) + 0.4
    beach = y1 - 5.6
    BLUE = "tileFloor#a9d6d8@0.05"
    nx, ny = 5, 7
    for i in range(nx):
        a, d = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx
        for j in range(ny):
            b.slab(f"bed{i}.{j}", (a, y0 + (beach - y0) * j / ny), (d, y0 + (beach - y0) * (j + 1) / ny), -1.2, 0, BLUE, BLUE, 0.2, "slab")
        L = math.hypot(5.2, 1.2)
        m = M()
        w = (d - a) / 2
        m.box((-w, -L / 2, -0.1), (w, L / 2, 0.1), BLUE)
        # Low side towards -y
        b.panel(f"beach{i}", m, ((a + d) / 2, beach + 2.6, -0.73), math.pi, "floor", "slab", 0, [2 * w, L, 0.2], tilt=math.atan2(1.2, 5.2))
    ix, iy = world(b, [ISLAND])[0]
    m = M().place(ix, iy, -1.2)
    m.rod((0, 0, 0), (0, 0, 0.98), 1.95, "tileFloor#e6e8e0@0.05", 24)
    for i in range(20):
        a = math.tau * i / 20
        m.box((math.cos(a) * 1.75 - 0.05, math.sin(a) * 1.75 - 0.05, 0.98), (math.cos(a) * 1.75 + 0.05, math.sin(a) * 1.75 + 0.05, 0.985), "paint#2a4f9a", skip="b")
    b.panel("island", _local(m, (ix, iy, -0.71)), (ix, iy, -0.71), 0, "floor", "slab", 0, [3.0, 3.0, 0.98])
    # Spa on its own raised ring
    sx, sy = world(b, [SPA])[0]
    N, r0, r1 = 14, 2.5, 2.95
    for i in range(N):
        a, c2 = math.tau * i / N, math.tau * (i + 1) / N
        p = [(sx + r * math.cos(t), sy + r * math.sin(t)) for r in (r0, r1) for t in (a, c2)]
        m = M()
        top = 0.5
        m.solid([(q[0], q[1], z) for z in (-0.2, top) for q in p], [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], "ledgestone#a18c7b@0.3")
        cp = [(sx + r * math.cos(t), sy + r * math.sin(t)) for r in (r0 - 0.06, r1 + 0.08) for t in (a, c2)]
        m.solid([(q[0], q[1], z) for z in (top, top + 0.06) for q in cp], [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6)], g.COPING)
        mid = (sx + (r0 + r1) / 2 * math.cos((a + c2) / 2), sy + (r0 + r1) / 2 * math.sin((a + c2) / 2), (top - 0.2) / 2 + 0.03)
        turn = (a + c2) / 2 - math.pi / 2
        inv = g._pose(mid, turn).inverted()
        m.v = [inv @ v for v in m.v]
        b.panel(f"spa{i}", m, mid, turn, "wall", "studStone", 0, [2 * r1 * math.sin(math.pi / N), top + 0.26, r1 - r0])
    b.waters = [dict(kind="spa", centre=[round(v, 2) for v in b.world(sx, sy, 0.4)], radius=r0 + 0.05),
                dict(kind="pool", outline=[[round(v, 2) for v in b.world(*p)[::2]] for p in P], y=round(b.info["origin"][1] - 0.1, 2))]
    b.mark("Courtyard", "Pool, water level", *world(b, [(860, 780)])[0], -0.1, "1.2 m deep, walkable bottom")
    b.mark("Courtyard", "Pool beach, walk in here", (min(xs) + max(xs)) / 2, beach + 4.8, -0.1)
    b.mark("Courtyard", "Spa", sx, sy, 0.0)
    for i in (3, 10, 14, 21):  # Rails
        j = (i + 1) % n
        p = _mix(P[i], P[j], 0.5)
        o = _mix(p, _mix(Q[i], Q[j], 0.5), 0.12)
        q = (2 * p[0] - o[0], 2 * p[1] - o[1])
        m = M()
        dx, dy = (P[j][0] - P[i][0]) * 0.22, (P[j][1] - P[i][1]) * 0.22
        for s in (-1, 1):
            pts = [(o[0] + dx * s, o[1] + dy * s, 0), (o[0] + dx * s, o[1] + dy * s, 0.85), (q[0] + dx * s, q[1] + dy * s, 0.7), (q[0] + dx * s, q[1] + dy * s, -0.7)]
            for u, v in zip(pts, pts[1:]):
                m.rod(u, v, 0.022, CHROME, 6)
        b.attach(f"poolrail{i}", m, f"deck{i}.0.0", inside=False)
    for i, k in ((24, 0.8), (17, 0.9), (13, 0.7), (6, 0.65), (0, 1.0)):
        m = M().place(*_mix(P[i], Q[i], 0.05), -0.05, i)
        g.boulder(m, k, i)
        b.attach(f"boulder{i}", m, f"deck{i}.0.0", inside=False)


def _mix(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def _grow(P, i, d):
    a, b, c = P[i - 1], P[i], P[(i + 1) % len(P)]
    x = [(-(q[1] - p[1]) / math.dist(p, q), (q[0] - p[0]) / math.dist(p, q)) for p, q in ((a, b), (b, c))]
    s = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(P, P[1:] + P[:1]))
    k = d if s < 0 else -d
    nx, ny = x[0][0] + x[1][0], x[0][1] + x[1][1]
    L = math.hypot(nx, ny) or 1
    return (b[0] + nx / L * k, b[1] + ny / L * k)


def _convex(q):
    """The quad itself, or two triangles when it is dented."""
    def turn(a, b, c):
        return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
    t = [turn(q[i - 1], q[i], q[(i + 1) % 4]) for i in range(4)]
    if all(v > 1e-6 for v in t) or all(v < -1e-6 for v in t):
        return [q]
    k = next((i for i in range(4) if (t[i] > 0) != (sum(v > 0 for v in t) >= 2)), 0)
    r = q[k:] + q[:k]
    return [[r[0], r[1], r[2]], [r[0], r[2], r[3]]]


def _local(m, p):
    m.v = [type(v)((v[0] - p[0], v[1] - p[1], v[2] - p[2])) for v in m.v]
    return m


def tile(b, name, shape, z, mat, th=0.3, wall=None, joint=0.985):
    """One convex piece of paving."""
    area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(shape, shape[1:] + shape[:1])) / 2
    if abs(area) < 0.06:
        return
    if area < 0:
        shape = shape[::-1]
    cx, cy = (min(p[0] for p in shape) + max(p[0] for p in shape)) / 2, (min(p[1] for p in shape) + max(p[1] for p in shape)) / 2
    s = [(p[0] - cx, p[1] - cy) for p in shape]
    m = M()
    m.poly([(p[0] * joint, p[1] * joint, th / 2) for p in s], mat)
    m.poly([(p[0], p[1], th / 2 - 0.008) for p in s], "concrete#6f5a4c@0.6")
    for p, q in zip(s, s[1:] + s[:1]):
        m.poly([(p[0], p[1], -th / 2), (q[0], q[1], -th / 2), (q[0], q[1], th / 2 - 0.008), (p[0], p[1], th / 2 - 0.008)], mat)
    if wall:
        a, d = [(w[0] - cx, w[1] - cy) for w in wall]
        # Coping, a band of blue tile, then the plaster below the water
        L = math.dist(a, d)
        nx, ny = -(d[1] - a[1]) / L, (d[0] - a[0]) / L
        if (nx * -a[0] + ny * -a[1]) < 0:
            nx, ny = -nx, -ny
        # Towards the deck: this tile's own middle
        lip = [(p[0] - nx * 0.05, p[1] - ny * 0.05) for p in (a, d)] + [(p[0] + nx * 0.34, p[1] + ny * 0.34) for p in (d, a)]
        m.solid([(p[0], p[1], h) for h in (th / 2 - 0.06, th / 2 + 0.03) for p in lip], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6)], g.COPING)
        for h0, h1, c in ((-0.32, -0.02, "tileFloor#2c4f96@0.05"), (-1.42, -0.32, "tileFloor#b4dcdc@0.05")):
            q = [(a[0], a[1], h0 + 0.11), (d[0], d[1], h0 + 0.11), (d[0], d[1], h1 + 0.11), (a[0], a[1], h1 + 0.11)]
            m.poly(q, c)
            m.poly(q[::-1], c)
    size = [2 * max(abs(p[0]) for p in s), 2 * max(abs(p[1]) for p in s), th]
    b.panel(name, m, (cx, cy, z - th / 2), 0.0, "floor", "slab", 0, size, outline=[v for p in s for v in p])
    b.rects.append((0, cx - size[0] / 2, cy - size[1] / 2, cx + size[0] / 2, cy + size[1] / 2, name))


def deck_at(b, x, y):
    return min((r for r in b.rects if r[5].startswith("deck")), key=lambda r: math.dist((x, y), ((r[1] + r[3]) / 2, (r[2] + r[4]) / 2)))[5]


def courts(b):
    S = [b.local(*p) for p in ((3536.43, -331.21), (3526.96, -341.23), (3517.8, -332.67), (3527.27, -322.64))]
    V = [b.local(*p) for p in ((3551.98, -324.6), (3544.0, -332.62), (3530.13, -318.99), (3538.09, -310.96))]
    level = {}
    for name, C, mat, nx, ny in (("sport", S, "concrete#dcc79c@0.35", 4, 4), ("sand", V, "stucco#dcb18e@0.1", 3, 5)):
        # Clear of every bump of the ground below
        level[name] = max(b.ground(*_mix(_mix(C[0], C[1], u / 12), _mix(C[3], C[2], u / 12), v / 12)) for u in range(13) for v in range(13)) + 0.05
        for i in range(nx):
            for j in range(ny):
                p = [_mix(_mix(C[0], C[1], u), _mix(C[3], C[2], u), v) for u, v in ((i / nx, j / ny), ((i + 1) / nx, j / ny), ((i + 1) / nx, (j + 1) / ny), (i / nx, (j + 1) / ny))]
                tile(b, f"{name}{i}.{j}", p, level[name], mat, 0.4, joint=0.998 if name == "sport" else 1.0)
    at = lambda C, u, v: _mix(_mix(C[0], C[1], u), _mix(C[3], C[2], u), v)
    zs = level["sport"] + 0.006
    m = M()
    up = lambda pts: pts if sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1])) > 0 else pts[::-1]
    quad = lambda C, a, c, z, mat: m.poly([(p[0], p[1], z) for p in up([at(C, a[0], a[1]), at(C, c[0], a[1]), at(C, c[0], c[1]), at(C, a[0], c[1])])], mat)
    for v0, v1 in ((0.05, 0.36), (0.64, 0.95)):
        quad(S, (0.33, v0), (0.67, v1), zs, "concrete#5a3148@0.3")
    W = "paint#efece2@0.4"
    for a, c in (((0.05, 0.05), (0.95, 0.056)), ((0.05, 0.944), (0.95, 0.95)), ((0.05, 0.05), (0.056, 0.95)), ((0.944, 0.05), (0.95, 0.95)), ((0.05, 0.497), (0.95, 0.503)), ((0.33, 0.355), (0.67, 0.361)), ((0.33, 0.64), (0.67, 0.646))):
        quad(S, a, c, zs + 0.004, W)
    b.attach("court lines", m, "sport1.1", inside=False)
    # Hoop at the clubhouse end
    h, k = at(S, 0.5, 0.97), at(S, 0.5, 0.5)
    turn = math.atan2(-(k[0] - h[0]), k[1] - h[1])
    g.post(b, "hoop", *h, zs + 3.1, 0.16)
    m = M().place(*h, zs, turn)
    m.box((-0.9, 0.55, 2.7), (0.9, 0.6, 3.75), "paint#e8e8e4@0.2")
    m.box((-0.3, 0.6, 2.85), (0.3, 0.605, 3.25), "paint#c5302c")
    m.box((-0.05, 0, 2.9), (0.05, 0.55, 3.0), g.DARK)
    for i in range(12):
        a, c = math.tau * i / 12, math.tau * (i + 1) / 12
        m.rod((0.23 * math.cos(a), 0.86 + 0.23 * math.sin(a), 3.05), (0.23 * math.cos(c), 0.86 + 0.23 * math.sin(c), 3.05), 0.01, "paint#d8542c", 4, caps=False)
        m.rod((0.23 * math.cos(a), 0.86 + 0.23 * math.sin(a), 3.05), (0.15 * math.cos(c), 0.86 + 0.15 * math.sin(c), 2.65), 0.004, "paint#e8e8e4", 3, caps=False)
    b.attach("hoop board", m, "hoop", inside=False)
    # Volleyball net, blue tape
    zv = level["sand"]
    p, q = at(V, -0.02, 0.5), at(V, 1.02, 0.5)
    for i, e in enumerate((p, q)):
        g.post(b, f"netpost{i}", *e, zv + 2.55, 0.14, "paint#e8e6df@0.4")
    L = math.dist(p, q)
    turn = math.atan2(q[1] - p[1], q[0] - p[0])
    m = M()
    w = L / 2 - 0.1
    for z0, z1 in ((0.42, 0.5), (-0.5, -0.42)):
        for i in range(10):
            a, c = -w + 2 * w * i / 10, -w + 2 * w * (i + 1) / 10
            s = lambda x: 0.16 * ((x / w) ** 2 - 1)
            for f in (1, -1):
                m.poly([(c, 0, z0 + s(c)), (a, 0, z0 + s(a)), (a, 0, z1 + s(a)), (c, 0, z1 + s(c))][::f], "canvas#1f4fb0@0.1")
    for i in range(int(2 * w / 0.2)):
        x = -w + i * 0.2
        s = 0.16 * ((x / w) ** 2 - 1)
        for f in (1, -1):
            m.poly([(x + 0.004, 0, -0.45 + s), (x - 0.004, 0, -0.45 + s), (x - 0.004, 0, 0.45 + s), (x + 0.004, 0, 0.45 + s)][::f], g.DARK)
    b.panel("net", m, ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, zv + 1.93), turn, "rail", "railing", 0, [2 * w, 1.0, 0.04], supports="netpost0,netpost1", need=0.9, health=60)
    out = lambda C, u, v: at(C, u, v)
    a, c, d, e = out(S, -0.04, -0.04), out(S, 1.04, -0.04), out(S, 1.04, 1.04), out(S, -0.04, 1.04)
    b.court_gates = [_mix(a, e, 0.12), _mix(c, d, 0.5)]
    g.tall_fence(b, "cf", [c, d, e, a, c], gaps=[(*b.court_gates[0], 1.6), (*_mix(a, e, 0.86), 1.6), (*_mix(a, c, 0.5), 1.7)])
    a2, c2, d2, e2 = out(V, -0.09, -0.05), out(V, 1.08, -0.05), out(V, 1.08, 1.05), out(V, -0.09, 1.05)
    g.tall_fence(b, "vf", [a2, e2, d2], gaps=[(*_mix(e2, d2, 0.5), 1.8)])
    m = M()
    for s, t in ((a2, e2), (e2, d2), (d2, c2), (c2, a2)):  # White pipe round the sand
        m.rod((s[0], s[1], zv + 0.02), (t[0], t[1], zv + 0.02), 0.12, "paint#e6e3da@0.5", 8)
    b.attach("pipe", m, "sand1.2", inside=False)
    b.mark("Courtyard", "Sport court", *at(S, 0.5, 0.5), zs)
    b.mark("Courtyard", "Sport court gate, parking side", *_mix(a, e, 0.86), zs)
    b.mark("Courtyard", "Sport court gate, pool side", *_mix(a, c, 0.5), zs)
    b.mark("Courtyard", "Volleyball", *at(V, 0.5, 0.3), zv)
    b.mark("Courtyard", "Volleyball gate, parking side", *_mix(e2, d2, 0.5), zv)
    for i, (x, y) in enumerate((at(S, 1.1, 1.1), at(V, -0.14, 1.1), at(V, -0.14, -0.1))):
        g.lamp_post(b, f"courtlamp{i}", x, y, 6.6, 2, 0.8, 2600)


def furniture(b):
    P, Q = world(b, POOL), world(b, EDGE)
    n = len(P)
    # Loungers face the water, along the clubhouse and the building 4 side
    k = 0
    for i in (0, 1, 2, 3, 4, 5, 6, 13, 14, 15, 16, 17, 18, 19, 20):
        j = (i + 1) % n
        p, q = _mix(P[i], P[j], 0.5), _mix(Q[i], Q[j], 0.5)
        L = math.dist(P[i], P[j])
        t = min(0.92, 3.3 / math.dist(p, q))
        for s in ((-0.45, 0.45) if L > 2.2 else (0,)):
            o = _mix(p, q, t)
            u = ((P[j][0] - P[i][0]) / L, (P[j][1] - P[i][1]) / L)
            x, y = o[0] + u[0] * s, o[1] + u[1] * s
            turn = math.atan2(-(p[0] - q[0]), p[1] - q[1]) + (k % 5 - 2) * 0.03
            m = M().place(x, y, 0.04, turn)
            g.lounger(m)
            b.attach(f"lounger{k}", m, deck_at(b, x, y), inside=False)
            k += 1
    for i, (x, y) in enumerate(world(b, [(820, 575), (932, 645), (672, 795), (727, 852)])):
        g.stand(b, f"umbrella{i}", g.umbrella, x, y, 0, (0.1, -0.05, 0.05, 2.2), z=0.04)
    # Sails over the grill terrace
    posts = {name: world(b, [p])[0] for name, p in dict(a=(850, 862), b=(955, 915), c=(850, 972), d=(1046, 800), e=(990, 890), f=(1102, 915), h=(1050, 1030), k=(965, 988)).items()}
    top = dict(a=4.3, b=3.1, c=4.0, d=4.5, e=3.2, f=3.9, h=3.3, k=3.8)
    for name, (x, y) in posts.items():
        g.post(b, f"mast{name}", x, y, top[name] + 0.15, 0.13)
    for name, keys, c in (("sail1", "abc", g.SAIL), ("sail2", "dfe", g.SAIL), ("sail3", "efhk", g.SAILGREY)):
        m = g.sail(b, name, [(*posts[q], top[q]) for q in keys], c)
        b.attach(name, m, "mast" + keys[0], inside=False)
        b.mark("Courtyard", f"{name}, {'grey' if name == 'sail3' else 'blue'}", *[sum(posts[q][i] for q in keys) / len(keys) for i in (0, 1)], 3.4)
    # Terrace beyond the deck, L-shaped grill counter with granite top
    T = world(b, [(960, 1010), (1010, 990), (1060, 960), (1110, 905), (1150, 960), (1085, 1050), (1010, 1070)])
    c = (sum(p[0] for p in T) / len(T), sum(p[1] for p in T) / len(T))
    TZ = max(0.04, max(b.ground(*_mix(c, t, k / 6)) for t in T for k in range(7)) + 0.04)
    for i in range(len(T)):
        tile(b, f"deckt{i}", [c, T[i], T[(i + 1) % len(T)]], TZ, g.DECKING, 0.4)
    run = world(b, [(1140, 945), (1092, 1042), (1010, 1060)])
    for r, (p, q) in enumerate(zip(run, run[1:])):
        L = math.dist(p, q)
        u = ((q[0] - p[0]) / L, (q[1] - p[1]) / L)
        turn = math.atan2(u[1], u[0])
        side = 1 if (-u[1] * (c[0] - p[0]) + u[0] * (c[1] - p[1])) > 0 else -1
        N = 2
        for i in range(N):
            t = L * (i + 0.5) / N
            x, y = p[0] + u[0] * t, p[1] + u[1] * t

            def bar(m, w=L / N / 2, i=i, r=r):
                m.box((-w, 0, 0), (w, 0.72, 0.86), "stucco#c9ccd2@0.3", skip="b")
                m.box((-w - 0.01, -0.04, 0.86), (w + 0.01, 0.76, 0.92), "granite#b9b4ab@0.2")
                if (i + r) % 2 == 0:
                    g.grill(m)
                elif r == 0:
                    g.dome_oven(m)
            turn2 = turn if side > 0 else turn + math.pi
            g.stand(b, f"grill{r}.{i}", bar, x, y, turn2, (L / N, 0, 0.72, 0.92), z=TZ, build="block")
            b.mark("Courtyard", f"Grill counter {r + 1}.{i + 1}", x + (c[0] - x) * 0.35, y + (c[1] - y) * 0.35, 0.04)
    b.mark("Courtyard", "Grill terrace, under the grey sail", *c, 0.04)
    for i, (x, y) in enumerate(world(b, [(1035, 985), (930, 935), (880, 905)])):
        def dining(m):
            m.box((-0.85, -0.45, 0.68), (0.85, 0.45, 0.73), g.WICKER)
            for sx in (-0.78, 0.78):
                for sy in (-0.38, 0.38):
                    m.box((sx - 0.05, sy - 0.05, 0), (sx + 0.05, sy + 0.05, 0.68), g.WICKER, skip="tb")
        g.stand(b, f"dining{i}", dining, x, y, 0.6 * i, (1.7, -0.45, 0.45, 0.73), z=0.04)
        for k2 in range(4):
            a = 0.6 * i
            ox, oy = (-0.4 if k2 % 2 else 0.4), (-0.85 if k2 < 2 else 0.85)
            m = M().place(x + ox * math.cos(a) - oy * math.sin(a), y + ox * math.sin(a) + oy * math.cos(a), 0.04, a + (0 if k2 < 2 else math.pi))
            g.wicker_chair(m)
            b.attach(f"dining{i}.{k2}", m, f"dining{i}", inside=False)
    # Fire pit with Adirondack chairs, on the clubhouse side
    fx, fy = world(b, [(640, 760)])[0]
    fx, fy = _mix((fx, fy), world(b, [(600, 700)])[0], 0.4)

    def pit(m):
        n2 = 12
        for i in range(n2):
            a, c3 = math.tau * i / n2, math.tau * (i + 1) / n2
            pts = [(r * math.cos(t), r * math.sin(t), z) for z in (0, 0.42) for r in (0.42, 0.72) for t in (a, c3)]
            m.solid(pts, [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6)], "ledgestone#a18c7b@0.4")
        m.rod((0, 0, 0), (0, 0, 0.22), 0.43, "charred#3a3532", 12)
        for i in range(4):
            m.rod((math.cos(i * 1.6) * 0.3, math.sin(i * 1.6) * 0.3, 0.24), (math.cos(i * 1.6 + 2.8) * 0.25, math.sin(i * 1.6 + 2.8) * 0.25, 0.34), 0.045, "charred#4a4038", 6)
    g.stand(b, "fire pit", pit, fx, fy, 0, (1.3, -0.65, 0.65, 0.42), z=0.04, build="block")
    b.mark("Courtyard", "Fire pit", fx + 1.5, fy - 1.9, 0.04)
    b.lamp(fx, fy, 0.55, 45, 0xff8a3c, 6, "fire pit", False, flicker=0.35)
    for i in range(5):
        a = 0.7 + i * 1.05
        m = M().place(fx + math.cos(a) * 1.55, fy + math.sin(a) * 1.55, 0.04, a + math.pi / 2)
        g.adirondack(m)
        b.attach(f"adirondack{i}", m, deck_at(b, fx, fy), inside=False)
    # Beds, hedges and crape myrtles just outside the fence line
    m = M()
    ring = [_grow(Q, i, 0.9) for i in range(n)]
    for i in list(range(4, 9)) + list(range(12, 21)):
        g.hedge(m, ring[i], ring[(i + 1) % n], b.ground(*ring[i]), h=0.85, seed=i * 9)
    b.attach("hedges", m, "deck14.0.0", inside=False)
    m = M()
    for i, (x, y) in enumerate(world(b, [(945, 960), (905, 1000), (1120, 860), (1075, 800), (560, 690), (620, 815), (830, 520), (950, 690), (1030, 760)])):
        z = b.ground(x, y)
        m.rod((x, y, z), (x, y, z + 0.05), 1.15, g.MULCH, 12, 1.05)
        if i % 3 != 1:
            g.myrtle(m, x, y, z, i, 1.05 + (i % 3) * 0.1)
        else:
            g.sago(m, x, y, z, 1.2)
        for k in range(4):
            g.grass_tuft(m, x + math.cos(k * 1.7) * 0.8, y + math.sin(k * 1.7) * 0.8, z, i * 5 + k)
    b.attach("beds", m, "deck6.0.0", inside=False)
    for i, (x, y) in enumerate(world(b, [(655, 505), (905, 975), (1000, 1010), (600, 750)])):
        g.stand(b, f"bin{i}", g.bin_, x, y, 0.7, (0.56, -0.28, 0.28, 1.05), z=0.04)
    # Fence with gates
    F = [_grow(Q, i, 0.25) for i in range(n)]
    gates = {"Pool gate, parking side": _mix(F[6], F[7], 0.5), "Pool gate, building 4 side": _mix(F[14], F[15], 0.5), "Pool gate, building 3 side": _mix(F[11], F[12], 0.5), "Pool gate, street side": _mix(F[21], F[22], 0.5)}
    b.gates = gates
    cut = [(*p, 1.9) for p in gates.values()]
    # The clubhouse closes the west side
    g.fence(b, "pf", F[2:9], cut)
    g.fence(b, "pg", F[10:23], cut)
    for name, (x, y) in gates.items():
        b.mark("Courtyard", name, x, y, b.ground(x, y), "opening 1.9 m, leaves stand open")
        near = min(range(n), key=lambda i: math.dist(F[i], (x, y)))
        a, c3 = F[near], F[(near + 1) % n]
        i0 = {"Pool gate, parking side": 6, "Pool gate, building 4 side": 14, "Pool gate, building 3 side": 11, "Pool gate, street side": 21}[name]
        a, c3 = F[i0], F[i0 + 1]
        L = math.dist(a, c3)
        u = ((c3[0] - a[0]) / L, (c3[1] - a[1]) / L)
        for s in (-1, 1):
            g.post(b, f"{name} post {s}", x + u[0] * s * 1.0, y + u[1] * s * 1.0, b.ground(x, y) + 1.6, 0.09)
    # Hose post on the path between the courts: the latch in the script
    hx, hy = b.local(3529.6, -322.4)
    z = b.ground(hx, hy)
    g.post(b, "hose post", hx, hy, z + 1.0, 0.1, "paint#6a6d6c")
    m = M()
    for i in range(3):
        for j in range(14):
            a, c3 = math.tau * j / 14, math.tau * (j + 1) / 14
            r = 0.2 + i * 0.02
            m.rod((hx + 0.08 + i * 0.03, hy + r * math.cos(a), z + 0.7 + r * math.sin(a)), (hx + 0.08 + i * 0.03, hy + r * math.cos(c3), z + 0.7 + r * math.sin(c3)), 0.012, "paint#2e7a44", 4, caps=False)
    b.attach("hose", m, "hose post", inside=False)
    b.mark("Courtyard", "Hose post and latch", hx, hy, z + 0.8)
    a, d = b.local(3528.2, -321.0), b.local(3531.2, -319.9)
    b.mark("Courtyard", "Path between the courts, parking end", *b.local(3528.9, -321.2), z)
    b.mark("Courtyard", "Path between the courts, pool end", *b.local(3540.0, -333.6), z)
    b.mark("Courtyard", "Deck, middle of the west side", *_mix(P[2], Q[2], 0.5), 0.04)
    b.mark("Courtyard", "Deck, building 4 side", *_mix(P[15], Q[15], 0.6), 0.04)
    b.mark("Courtyard", "Deck, south end", *_mix(P[9], Q[9], 0.5), 0.04)
    # Underwater and landscape lamps
    for i in (4, 12, 20):
        x, y = _mix(P[i], (sum(p[0] for p in P) / n, sum(p[1] for p in P) / n), 0.12)
        b.lamp(x, y, -0.55, 260, 0x7fe6f0, 8, f"deck{i}.0.0", True, far=60)
    for i in (1, 8, 17, 22):
        x, y = Q[i]
        g.lamp_post(b, f"decklamp{i}", x, y, 3.6, 1, i, 700)


def front(b):
    """Sign on the street side and the rules by the pool."""
    x, y = 12.6, 16.6
    z = b.ground(x, y)
    m = M()
    m.box((-1.9, -0.28, -0.3), (1.9, 0.28, 0.5), STONE)
    m.box((-1.75, -0.2, 0.5), (1.75, 0.2, 1.62), "paint#33373d@0.2")
    m.box((-1.95, -0.32, 0.46), (1.95, 0.32, 0.54), g.COPING)
    g.logo(m, 0.05, 0.205, 1.07, 1.35)
    b.panel("monument", _local(m, (0, 0, 0.66)), (x, y, z + 0.66), 0, "wall", "studStone", 0, [3.8, 1.9, 0.56])
    m = M()
    names = [k for k in b.panels if k.startswith("w") and not k.endswith("g")]
    wall = min(names, key=lambda k: math.dist(b.panels[k]["centre"][:2], (11.0, -8.0)))
    c = b.panels[wall]
    p = c["centre"]
    n = (0, -1)
    s = M().place(11.86, -8.16, 1.75, math.pi)
    s.box((-0.4, 0, -0.75), (0.4, 0.03, 0.75), "paint#2b3444@0.1")
    g.logo(s, 0.02, 0.034, 0.48, 0.5)
    for i, w in enumerate(("POOL RULES", "NO GLASS", "NO DIVING", "GATE LOCKS AT TEN")):
        rooms.words(s, w, 0.085 if i == 0 else 0.07, 0, 0.034, 0.12 - i * 0.16, "paint#d8dadd")
    b.attach("rules", s, wall, inside=False)
    s = M().place(6.0, 10.33, 3.35, 0)
    g.logo(s, 0, 0.06, -0.1, 1.3)
    wall = min(names, key=lambda k: math.dist(b.panels[k]["centre"][:2], (6.0, 10.17)))
    b.attach("name", s, wall, inside=False)
    b.mark("Outside", "Clubhouse porch, street side", 2.0, 12.0, b.ground(2.0, 12.0))
    b.mark("Outside", "Monument sign", x, y + 2, z)


b = Club()
b.volume("club", (-15.6, -18.5, 0.3), (20.3, 13.5, 3.1), [1.4, 1.4, 1.4])


b.run(b.shell, b.floors, b.roof, b.inside, b.yard, b.finish)
p = HERE / "fixtures.json"
d = json.loads(p.read_text())
d["waters"] = b.waters
p.write_text(json.dumps(d, separators=(",", ":")) + "\n")
