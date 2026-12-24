"""Fitting out rooms: walls, lamps, desks, books, notices and signs of one building, from a room's four corners and the side its board or window is on."""
from hill import *  # noqa: F401,F403
from hill import lab

TURN = {"x-": math.pi / 2, "x+": -math.pi / 2, "y-": math.pi, "y+": 0.0}


def wall(side, at, a):
    """A frame on a wall of a room: its back is the wall, -v looks into the room, u runs along it from the point `a`."""
    return Frame(at, a, TURN[side]) if side[0] == "x" else Frame(a, at, TURN[side])


def front(box, side):
    """A frame on one wall of a room, v running away from it. Returns it with the room's width and depth."""
    x0, y0, x1, y1 = box; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return {"x-": (Frame(x0, cy, -math.pi / 2), y1 - y0, x1 - x0), "x+": (Frame(x1, cy, math.pi / 2), y1 - y0, x1 - x0), "y-": (Frame(cx, y0, 0.0), x1 - x0, y1 - y0), "y+": (Frame(cx, y1, math.pi), x1 - x0, y1 - y0)}[side]


def wood_desk(m, w, d, t):
    m.box((-w / 2, -d / 2, t / 2 - 0.04), (w / 2, d / 2, t / 2), OAK); m.box((-w / 2 + 0.04, d / 2 - 0.06, -t / 2), (w / 2 - 0.04, d / 2 - 0.03, t / 2 - 0.04), DARKOAK, "z- z+")
    for x in (-w / 2 + 0.03, w / 2 - 0.07): m.box((x, -d / 2 + 0.04, -t / 2), (x + 0.04, d / 2 - 0.06, t / 2 - 0.04), DARKOAK, "z- z+")


def plain_table(top=OAK, legs=DARKOAK):
    def draw(m, w, d, t):
        m.box((-w / 2, -d / 2, t / 2 - 0.045), (w / 2, d / 2, t / 2), top)
        for x in (-w / 2 + 0.08, w / 2 - 0.08):
            for y in (-d / 2 + 0.08, d / 2 - 0.08): m.box((x - 0.03, y - 0.03, -t / 2), (x + 0.03, y + 0.03, t / 2 - 0.045), legs, "z- z+")
    return draw


def shelving(seed, frame=GALV):
    """A steel rack with boxes on it."""
    def draw(m, w, d, t):
        r = random.Random(seed); [m.box((x - 0.02, y - 0.02, -t / 2), (x + 0.02, y + 0.02, t / 2), frame, "z-") for x in (-w / 2 + 0.02, w / 2 - 0.02) for y in (-d / 2 + 0.02, d / 2 - 0.02)]; n = max(2, round(t / 0.5))
        for i in range(n):
            z0 = -t / 2 + 0.1 + i * (t - 0.15) / n; m.box((-w / 2, -d / 2, z0), (w / 2, d / 2, z0 + 0.03), frame); x = -w / 2 + 0.06
            while x < w / 2 - 0.3:
                e = r.uniform(0.2, 0.42); (m.box((x, -d / 2 + r.uniform(0.02, 0.1), z0 + 0.03), (x + e, d / 2 - 0.05, z0 + 0.03 + r.uniform(0.12, (t - 0.15) / n - 0.08)), ("canvas#a38158@0.3", "canvas#8f6d47@0.3", "paint#5a6a70@0.2", "paint#d9d3c4@0.2", "paint#7a3a34@0.2")[r.randrange(5)], "z-") if r.random() < 0.85 else None); x += e + r.uniform(0.02, 0.12)
    return draw


def pantry(sink=0.3, colour="paint#c9c2b0@0.1", things=("coffee", "kettle")):
    """Kitchen units with a stone top, a sink and what stands on it."""
    def draw(m, w, d, t):
        m.box((-w / 2, -d / 2 + 0.02, -t / 2 + 0.08), (w / 2, d / 2, t / 2 - 0.04), colour, "z-"); m.box((-w / 2 + 0.03, -d / 2 + 0.06, -t / 2), (w / 2 - 0.03, d / 2, -t / 2 + 0.08), IRON, "z-"); m.box((-w / 2, -d / 2, t / 2 - 0.04), (w / 2, d / 2, t / 2), "granite#4d4842@0.08"); n = max(1, round(w / 0.62)); k = w / n
        for i in range(n): x = -w / 2 + k * i; m.box((x + 0.015, -d / 2, -t / 2 + 0.11), (x + k - 0.015, -d / 2 + 0.02, t / 2 - 0.07), colour, "y+"); m.box((x + k - 0.12, -d / 2 - 0.02, t / 2 - 0.16), (x + k - 0.04, -d / 2, t / 2 - 0.145), STEELY, "y+")
        if sink is not None: m.box((sink - 0.25, -0.18, t / 2), (sink + 0.25, 0.16, t / 2 + 0.008), "steel#8d9092@0.1", "z-"); m.box((sink - 0.21, -0.15, t / 2 + 0.008), (sink + 0.21, 0.13, t / 2 + 0.01), "steel#55595c@0.1", "z-"); m.tube((sink, 0.2, t / 2), (sink, 0.2, t / 2 + 0.24), 0.014, STEELY, 6); m.tube((sink, 0.2, t / 2 + 0.23), (sink, 0.04, t / 2 + 0.2), 0.012, STEELY, 6)
        if "coffee" in things: x = -w / 2 + 0.35; m.box((x - 0.14, -0.1, t / 2), (x + 0.14, 0.22, t / 2 + 0.36), "paint#26282b@0.1", "z-"); m.lathe([(0.05, 0.02), (0.07, 0.14), (0.05, 0.16)], (x, -0.16, t / 2), "paint#3a2c22@0.1", 8)
        if "kettle" in things: m.lathe([(0.09, 0), (0.08, 0.16), (0.03, 0.2), (0, 0.2)], (-w / 2 + 0.72, 0.05, t / 2), STEELY, 8)
        if "microwave" in things: x = w / 2 - 0.4; m.box((x - 0.25, -0.12, t / 2), (x + 0.25, 0.24, t / 2 + 0.3), "paint#2a2c2f@0.1", "z-"); m.upright([(x - 0.22, t / 2 + 0.04), (x + 0.1, t / 2 + 0.04), (x + 0.1, t / 2 + 0.26), (x - 0.22, t / 2 + 0.26)], -0.122, "paint#111214@0.05", -1)
        if "plates" in things: [m.lathe([(0.11, 0.0), (0.12, 0.015), (0, 0.01)], (0.95 if w > 2.6 else 0.7, 0.05, t / 2 + 0.018 * i), "paint#e9e4d8@0.05", 8) for i in range(4)]
    return draw


def fridge(m, w, d, t):
    m.box((-w / 2, -d / 2 + 0.03, -t / 2), (w / 2, d / 2, t / 2), "paint#d9d8d2@0.12", "z-")
    for z0, z1 in ((-t / 2 + 0.05, t * 0.18), (t * 0.18 + 0.02, t / 2)): m.box((-w / 2 + 0.005, -d / 2, z0), (w / 2 - 0.005, -d / 2 + 0.03, z1), "paint#e4e3dd@0.1", "y+"); m.box((w / 2 - 0.09, -d / 2 - 0.03, z0 + 0.08 if z1 > t * 0.3 else z1 - 0.45), (w / 2 - 0.06, -d / 2, z0 + 0.45 if z1 > t * 0.3 else z1 - 0.08), STEELY, "y+")


class Fit:
    """`floor(k)` is the height of a storey, `ceiling(k)` of its ceiling, `name` starts the lamps' circuits."""
    def __init__(self, h, name, floors, ceilings): self.h, self.kit, self.b, self.name, self.floors, self.ceilings, self.n = h, h.kit, h.inside, name, floors, ceilings, 0
    def tag(self, what): self.n += 1; return f"{what}{self.n}"
    def on(self, k, x, y): return self.b.on(x, y, self.floors[k])
    def lines(self, F, w, d, k, candela=1100, rows=2, step=3.2, share=2):
        z = self.ceilings[k]; n = max(1, round(d / step)); half = min(1.2, w / rows / 2 - 0.25)
        for i in range(n):
            for j in range(rows): c = (j - (rows - 1) / 2) * w / rows; strip(self.kit, self.b, F, c - half, c + half, d * (i + 0.5) / n, z, f"{self.name}{k}", candela, 8, hang=0.0, light=(i + j) % share == 0, wide=0.16)
    def sign(self, side, at, a, k, number, words=None): F = wall(side, at, a); room_sign(self.on(k, *F(0, -0.5)), F, 0, 0, self.floors[k], number, words)
    def notice(self, F, u, k, title, lines=(), low=1.2, **more): poster(self.on(k, *F(u, -0.4)), F, u, 0, self.floors[k], title, lines, low=low, **more)
    def cork(self, F, u, k, w=1.6, high=1.0, seed=1, low=1.2): pins(self.on(k, *F(u, -0.4)), F, u, 0, self.floors[k], w, high, seed, low)
    def bin(self, F, u, v, k, colour="paint#3b4046@0.2"): basket(self.on(k, *F(u, v)), *F(u, v), self.floors[k], colour)
    def thing(self, what, F, u, v, k, w, d, t, draw, build="woodFloor", **more): return solid(self.h, self.tag(what), F, u, v, self.floors[k] + more.pop("up", 0), w, d, t, k, build, draw=draw, **more)
    def desk(self, F, u, v, k, **more): desk(self.h, self.tag("desk"), F, u, v, self.floors[k], k, **more)
    def books(self, F, u, k, w=1.8, high=2.0, seed=1, **more): books(self.h, self.tag("shelf"), F, u, 0, self.floors[k], w, high, k, seed=seed, **more)
    def cabinet(self, F, u, k, n=2, high=1.35, colour="paint#8b8a80@0.2"): cabinet(self.h, self.tag("cab"), F, u, 0, self.floors[k], k, n, high, colour)
    def plant(self, x, y, k, high=1.3, r=0.2, seed=1): plant(self.on(k, x, y), x, y, self.floors[k], high, r, seed)
    def sofa(self, F, u, v, k, w=1.9, cloth="canvas#6a3a33@0.25"): sofa(self.h, self.tag("sofa"), F, u, v, self.floors[k], k, w, cloth)
    def chair(self, F, u, v, k, turn=0.0, **more): chair(self.on(k, *F(u, v)), F, u, v, self.floors[k], turn, **more)
    def swivel(self, F, u, v, k, turn=0.0, **more): swivel(self.on(k, *F(u, v)), F, u, v, self.floors[k], turn, **more)
    def round(self, x, y, k, r=0.6, seats_=4, top=OAK): round_table(Frame(0, 0, 0), self.on(k, x, y), x, y, self.floors[k], r, top, seats_)
    def board(self, F, k, half=1.4): whiteboard(F, self.on(k, *F(0, 0.8)), -half, half, 0.0, self.floors[k], 1)
    def clock(self, F, u, k, high=2.5): clock(self.on(k, *F(u, -0.4)), F, u, 0, self.floors[k], high)
    def bench(self, F, u, v, k, w=1.6, cloth=None): self.thing("bench", F, u, v, k, w, 0.42, 0.46, lambda m, a, d, t: (m.box((-a / 2, -d / 2, t / 2 - 0.07), (a / 2, d / 2, t / 2), cloth or OAK), [m.box((x - 0.04, -d / 2 + 0.03, -t / 2), (x + 0.04, d / 2 - 0.03, t / 2 - 0.07), IRON, "z- z+") for x in (-a / 2 + 0.25, a / 2 - 0.25)]))

    def office(self, box, k, window, seed, people=1, visitors=1, lit=True):
        """Desks near the window wall, books, a cabinet, a chair for a visitor, something of their own."""
        F, w, d = front(box, window); r = random.Random(seed); side = 1 if seed % 2 else -1; S = Frame(*F(side * w / 2, 0), F.angle - side * math.pi / 2); O = Frame(*F(-side * w / 2, 0), F.angle + side * math.pi / 2)
        for i in range(people): c = (i - (people - 1) / 2) * w / people; self.desk(Frame(*F(c - side * 0.15 * (people == 1), min(1.55, d * 0.42)), F.angle + (math.pi if seed % 3 == 0 else 0)), 0, 0, k, w=min(1.5, w / people - 0.35), seed=seed * 7 + i, on=(seed + i) % 9 == 0, papers=2 + seed % 3)
        for i in range(visitors): self.chair(F, side * (w / 2 - 0.55) - side * 0.65 * i, d - 0.75, k, math.pi + r.uniform(-0.3, 0.3), pad="canvas#6b3b35@0.2")
        if d > 2.6: self.books(S, side * -(d - 1.15), k, w=min(1.5, d - 1.6), high=1.9, seed=seed + 5) if seed % 4 else self.cork(S, side * -(d - 1.4), k, 1.2, 0.9, seed)
        self.cabinet(O, side * min(d - 0.6, 2.9), k, 1 + seed % 2, 1.0 + 0.35 * (seed % 2), ("paint#8b8a80@0.2", "paint#6d6455@0.2", "paint#4f5a5c@0.2")[seed % 3])
        self.notice(O, side * 1.5, k, [("RIVERS", "OF TEXAS"), ("READ",), ("FIELD DAY",), ("HILL COUNTRY",), ("NIGHT SKY",), ("STATE FAIR",), ("KEEP GOING",)][seed % 7], [("COLORADO", "GUADALUPE", "BLANCO"), ("EVERY DAY",), ("OCTOBER 9",), ("WILDFLOWERS",), ("OBSERVATORY", "FRIDAYS"), ("BRING A FRIEND",), ()][seed % 7], w=0.5, high=0.72) if seed % 2 else None
        self.bin(F, -side * (w / 2 - 0.3), 0.45, k); (self.plant(*F(side * (w / 2 - 0.35), 0.4), k, 0.9 + 0.2 * (seed % 3), 0.15, seed) if seed % 3 != 1 else None); self.lines(F, w, d, k, 800, rows=1, step=4.2, share=1 if lit else 9)

    def meeting(self, box, k, side, seed=1, screen_=True):
        F, w, d = front(box, side); z = self.floors[k]; long = d - 2.4; r = random.Random(seed); self.board(F, k, min(1.5, w / 2 - 0.4)); self.thing("table", Frame(*F(0, 1.5 + long / 2), F.angle + math.pi / 2), 0, 0, k, long, min(1.3, w - 2.0), 0.75, plain_table()); e = min(1.3, w - 2.0) / 2 + 0.32
        for i in range(max(1, int(long / 0.8))): [self.swivel(F, o * (e + r.uniform(0, 0.12)), 1.95 + i * 0.8, k, -o * math.pi / 2 + r.uniform(-0.3, 0.3), cloth="canvas#5b2f2f@0.2") for o in (1, -1)]
        self.lines(F, w, d, k, 1000, rows=1, share=1)
