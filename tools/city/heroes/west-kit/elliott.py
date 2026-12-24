"""Elliott Hall A and B, twins of 1963: three storeys, one room deep on each side of a corridor, with an open gallery along the side
that looks down on the low hall between them. A and B mirror each other, so everything here is measured with `v`, from the back wall
(-5.9) to the gallery's edge (+5.9), and `y` along the house; `side` turns v into x."""
from fit import *  # noqa: F401,F403

BACKW, FRONTW, EDGE = -5.9, 4.3, 5.9  # back wall, the wall with the row of doors, the edge of the gallery
CORR0, CORR1 = -0.95, 0.6  # the corridor's walls


class Elliott:
    def __init__(self, folder, side, Y, floors, roof, panel, number, accent, dado, cover, tones=("paint#c8cdbb@0.12", "paint#d9b98a@0.12", "paint#b9c4c6@0.12", "paint#c99a84@0.12")):
        self.dado, self.cover, self.tones = dado, cover, tones; self.h = Hall(folder, Looks(PLASTER, None, None, "paint#6d6455@0.15", OAK, "paint#5b5147@0.2")); self.kit, self.side, self.Y, self.F, self.roof, self.accent, self.number = self.h.kit, side, Y, floors, roof, accent, number
        self.b, self.s = self.h.inside, self.h.street; self.top = floors + [roof]; self.fit = Fit(self.h, f"elliott{number}", floors, [z - 0.25 for z in self.top[1:]]); self.P = partitions(self.h); self.bay = 2 * Y / 12; self.land = terrain(folder); self.panel = panel
        self.shell(); self.plan()

    x = lambda self, v: self.side * v
    at = lambda self, v, y: (self.side * v, y)
    line = lambda self, j: -self.Y + self.bay * j  # y of the party wall before bay j
    def rect(self, v0, y0, v1, y1): a, b_ = sorted((self.x(v0), self.x(v1))); return (a, y0, b_, y1)
    def wallside(self, end): return ("x+" if self.side > 0 else "x-") if end == "gallery" else ("x-" if self.side > 0 else "x+")

    def shell(self):
        h, kit, Y, S = self.h, self.kit, self.Y, self.side; a, b_ = sorted((self.x(BACKW), self.x(FRONTW))); ring = [(a, -Y), (a, Y), (b_, Y), (b_, -Y)]; gallery_edge = 2 if S > 0 else 0; B = self.bay
        def style(e, k, i, n, s0, s1):
            if e in (0, 2):
                y = (s0 + s1) / 2; y = -Y + y if e == 0 else Y - y; j = int((y + Y) / B); first = (y + Y) / B - j < 0.5  # which half of the bay, counted along +y
                if e == gallery_edge:
                    if j in (0, 11): return dict(w=1.5, h=2.4, sill=0.0, door=True, open=True, frame=BRONZE, reveal=PALE) if first == (j == 0) else None
                    if first: return dict(w=0.98, h=2.15, sill=0, door=True, cols=1, rows=1, frame=BRONZE, solid=self.accent, deep=0.1) if (j * 5 + k * 3) % 7 != 2 else dict(w=0.98, h=2.15, sill=0, door=True, open="leaf", cols=1, frame=BRONZE, solid=self.accent, deep=0.1)
                    return dict(w=1.3, h=1.3, sill=0.85, cols=2, rows=1, frame=BRONZE, deep=0.1, blind=(0, 0.35, 0, 0.6, 0)[(j + k * 2) % 5], shelf=PRECAST, reveal=PALE)
                if j in (0, 11): return dict(w=0.8, h=1.9, sill=0.6, cols=1, rows=3, frame=BRONZE, deep=0.12, reveal=BUFF) if first == (j == 0) else None
                return dict(w=1.5, h=1.45, sill=0.85, cols=2, rows=2, frame=BRONZE, deep=0.12, blind=(0.3, 0, 0, 0.55, 0, 0)[(j * 2 + k + first) % 6], reveal=PALE)
            c = self.x((CORR0 + CORR1) / 2); at = (c - a) if e == 1 else (b_ - c); here = s0 <= at < s1
            if not here: return None
            return leaf(at, 1.5, 2.35, reveal=PALE) if k == 0 else dict(at=at, w=1.3, h=2.1, sill=0.45, cols=2, rows=3, frame=BRONZE, deep=0.12, reveal=BUFF)
        A = self.A = h.block("A", ring, self.F, self.roof, [BUFF, BUFF, BUFF], -2.2, style=style, pitch=B / 2, thick=0.28, parapet=0, floors=False, rooftop=None, coping=None, plinth=STONE)
        self.back, self.front = A.facades[0 if S > 0 else 2], A.facades[gallery_edge]; self.north, self.south = A.facades[1], A.facades[3]
        near = lambda f, k, u: min((p for p in kit.panels if p.name.startswith(f"{f.name}.{k}.") and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], f.point(u)[:2])); self.near = near
        # The back is a grid of the floors' pale edges and thin fins with coloured fields under the windows; the ends are plain brick with a stack bond of headers.
        f = self.back
        for k in range(3):
            z0, z1 = self.top[k], self.top[k + 1]
            for i in range(12):
                m = f.mesh(near(f, k, B * (i + 0.5))); m.box((B * i, 0, z1 - 0.3), (B * (i + 1), 0.12, z1 - 0.02), PRECAST, ("" if i == 0 else "x- ") + ("" if i == 11 else "x+")); m.box((B * i - 0.09 if i else 0, 0, z0 - (0.02 if k else 0.4)), (B * i + 0.09, 0.2, z1 - 0.02), PRECAST, "y- z-")
                if i == 11: m.box((f.length - 0.12, 0, z0 - 0.02), (f.length, 0.2, z1 - 0.02), PRECAST, "y- z-")
                if i not in (0, 11): m.box((B * i + 0.09, 0, z0 + (0.02 if k else 0.12)), (B * (i + 1) - 0.09, 0.045, z0 + 0.8), self.panel, "y-"); m.box((B * i + 0.09, 0, z0 + 0.8), (B * (i + 1) - 0.09, 0.09, z0 + 0.85), PRECAST, "y-")
        for f in (self.north, self.south):
            n = len([p for p in kit.panels if p.name.startswith(f"{f.name}.0.") and p.kind == "wall"])
            for k in range(3):
                for i in range(3): u0, u1 = f.length * i / 3, f.length * (i + 1) / 3; f.mesh(near(f, k, (u0 + u1) / 2)).box((u0, 0, self.top[k + 1] - 0.3), (u1, 0.06, self.top[k + 1] - 0.02), PRECAST, "y-" + (" x-" if i else "") + (" x+" if i < 2 else ""))
        # Fins at both ends of the gallery, posts at every bay, slab edges, steel railings.
        for sgn in (-1, 1):
            y = sgn * (Y - 0.14)
            for k in range(3):
                z0, z1 = (self.F[0] - 1.6 if k == 0 else self.F[k] - 0.0), self.top[k + 1] - 0.25; c = self.at((FRONTW + EDGE) / 2, y); p = kit.panel(f"fin{sgn}.{k}", "wall", "brick", (*c, (z0 + z1) / 2), 0, 0, (EDGE - FRONTW, z1 - z0, 0.28), k); p.mesh((*c, 0)).box((-0.8, -0.14, z0), (0.8, 0.14, z1), BUFF, "z- z+"); p.mesh((*c, 0)).box((-0.8, -0.2, self.top[k + 1] - 0.3), (0.8, 0.2, self.top[k + 1] - 0.02), PRECAST); p.mesh((*c, 0)).box((-0.8, -0.139, z1), (0.8, 0.139, self.top[k + 1]), BUFF, "z- z+")
        for k in range(3):
            for i in range(1, 12):
                v, y = EDGE - 0.12, self.line(i); z0, z1 = self.F[k] - (0.9 if k == 0 else 0), self.top[k + 1] - 0.25; p = kit.panel(f"gpost{k}.{i}", "column", "steelColumn", (*self.at(v, y), (z0 + z1) / 2), 0, 0, (0.14, z1 - z0, 0.14), k); p.mesh((*self.at(v, y), 0)).box((-0.07, -0.07, z0), (0.07, 0.07, z1), RAILING, "z- z+")
        ends = ["CORRIDOR"]; self.stairs_at = {j: self.at(CORR0 - 0.05, sgn * (Y - B / 2 - 0.05)) for j, sgn in ((0, -1), (11, 1))}; self.wells = {j: well(*q, self.F[0], self.F[1], (-S, 0)) for j, q in self.stairs_at.items()}
        room = lambda k: lambda x, y: TERRAZZO if abs(y) > Y - B or CORR0 < S * x < CORR1 else (VINYL if self.cover[k][0 if S * x > 0 else 1][int((y + Y) / B) - 1] == "v" else RUGS[k])
        walls = [self.rect(BACKW, -Y, CORR0, Y), self.rect(CORR0, -Y, CORR1, Y), self.rect(CORR1, -Y, FRONTW, Y)]; bays = lambda r: [(r[0], self.line(i), r[2], self.line(i + 1)) for i in range(12)]; parts = [q for r in walls for q in bays(r)]
        plate(h, "f0", parts, self.F[0], 0.4, "slab", 0, room(0), None)
        for k in (1, 2): plate(h, f"f{k}", parts, self.F[k], 0.25, "slab", k, room(k), "paint#ddd7c9@0.15", list(self.wells.values()))
        plate(h, "roof", bays(self.rect(BACKW, -Y, FRONTW, Y)), self.roof, 0.25, "slab", 3, ROOFING, "paint#ddd7c9@0.15", kind="roof", shown=True)
        for p in [p for p in kit.panels if p.name[:2] in ("f1", "f2", "ro")]:  # the floors hang between the outer walls; the light walls between rooms carry nothing
            k = p.props["storey"] - 1; ends_ = [q.name for f in ((self.south,) if p.center[1] < -Y + B else (self.north,) if p.center[1] > Y - B else ()) for q in kit.panels if q.name.startswith(f"{f.name}.{k}.") and q.kind == "wall"]
            p.props["supports"] = ",".join([q.name for f in (self.back, self.front) for q in kit.panels if q.name.startswith(f"{f.name}.{k}.") and q.kind == "wall" and abs(q.center[1] - p.center[1]) < B * 0.6] + ends_)
        g = bays(self.rect(FRONTW, -Y, EDGE, Y))
        for k in range(4):
            made = plate(h, f"g{k}", g, self.top[k], 0.4 if k == 0 else 0.25, "slab", k, (CONC if k < 3 else ROOFING), "stucco#e4dccb@0.25", kind="floor" if k < 3 else "roof", shown=True)
            for i, p in enumerate(made): q = self.at(EDGE, 0)[0]; p.mesh((0, 0, 0)).quad((q + S * 0.01, self.line(i), self.top[k] - (1.6 if k == 0 else 0.3)), (q + S * 0.01, self.line(i + 1), self.top[k] - (1.6 if k == 0 else 0.3)), (q + S * 0.01, self.line(i + 1), self.top[k] + 0.02), (q + S * 0.01, self.line(i), self.top[k] + 0.02), PRECAST, (S, 0, 0))
        # A thin roof that reaches out on every side, with a pale edge.
        over = 0.55; e = [(self.rect(BACKW - over, self.line(i) - (over if i == 0 else 0), EDGE + over, self.line(i + 1) + (over if i == 11 else 0))) for i in range(12)]
        for i, r in enumerate(e):
            p = kit.slab(f"brim{i}", *r, self.roof + 0.3, 0.3, "slab", 3, ROOFING, "stucco#e4dccb@0.25", kind="roof", inside=False, supports=",".join(q.name for q in kit.panels if q.kind == "roof" and q.name[0] in "rg" and abs(q.center[1] - (r[1] + r[3]) / 2) < 0.5)); m = p.mesh((0, 0, 0)); m.box((r[0] - 0.02, r[1] - (0.02 if i == 0 else 0), self.roof), (r[2] + 0.02, r[3] + (0.02 if i == 11 else 0), self.roof + 0.42), PRECAST, "z- z+" + (" y-" if i else "") + (" y+" if i < 11 else "")); m.box((r[0] + 0.12, r[1], self.roof + 0.31), (r[2] - 0.12, r[3], self.roof + 0.42), PRECAST, "z- z+ x- x+ y- y+")
            for lo, hi in ((r[0] - 0.02, r[0] + 0.14), (r[2] - 0.14, r[2] + 0.02)): m.quad((lo, r[1], self.roof + 0.42), (hi, r[1], self.roof + 0.42), (hi, r[3], self.roof + 0.42), (lo, r[3], self.roof + 0.42), PRECAST, (0, 0, 1)); inner = hi if lo < 0 else lo; m.quad((inner, r[1], self.roof + 0.3), (inner, r[3], self.roof + 0.3), (inner, r[3], self.roof + 0.42), (inner, r[1], self.roof + 0.42), PRECAST, (1 if lo < 0 else -1, 0, 0))

    def convector(self, k, F, w):
        m, z = self.b.on(*F(0, -0.3), self.F[k]), self.F[k]; body = "paint#cfc8b6@0.25"; F.box(m, (-w / 2, -0.17, z + 0.08), (w / 2, 0, z + 0.62), body, "y+"); [F.box(m, (-w / 2 + 0.05, -0.176, z + 0.5 + i * 0.035), (w / 2 - 0.05, -0.17, z + 0.515 + i * 0.035), IRON, "y+ x- x+") for i in range(3)]; F.box(m, (-w / 2 + 0.05, -0.176, z + 0.1), (w / 2 - 0.05, -0.17, z + 0.15), IRON, "y+ x- x+")

    def corridor(self):
        """The red sprinkler main, extinguishers, a drinking fountain and smoke heads on every floor."""
        S = self.side
        for k in range(3):
            z, c = self.F[k], self.top[k + 1] - 0.25
            for i in range(12):
                y0, y1 = self.line(i) + (0.3 if i == 0 else 0), self.line(i + 1) - (0.3 if i == 11 else 0); x = self.x(CORR0 + 0.28); m = self.b.above(x, (y0 + y1) / 2, z); m.tube((x, y0, c - 0.16), (x, y1, c - 0.16), 0.035, "paint#8f2b24@0.25", 6, caps=False); y = (y0 + y1) / 2; m.tube((x, y, c - 0.16), (x, y, c - 0.3), 0.014, "steel#b89d5b@0.2", 5); m.box((x - 0.05, y - 0.012, c - 0.02), (x + 0.05, y + 0.012, c), IRON); xx = self.x(0.35)
                if i % 2: m.lathe([(0.0, c - 0.05), (0.06, c - 0.05), (0.075, c)], (xx, y0 + 0.4, 0), "paint#ecebe4@0.1", 10)
            for v, side_, y in ((CORR0 + 0.08, "gallery", self.line(3) - 0.35), (CORR1 - 0.08, "back", self.line(8) + 0.4)):
                F = wall(self.wallside("back") if side_ == "back" else self.wallside("gallery"), self.x(v), y); F = Frame(self.x(v), y, F.angle + math.pi); m = self.b.on(*F(0, -0.3), z); F.box(m, (-0.15, -0.16, z + 0.75), (0.15, 0, z + 1.4), "paint#a5231f@0.2", "y+"); F.box(m, (-0.11, -0.163, z + 0.8), (0.11, -0.16, z + 1.35), "paint#d9dcd8@0.1", "y+ x- x+"); m.lathe([(0.055, z + 0.82), (0.055, z + 1.18), (0.03, z + 1.22), (0.02, z + 1.28)], F(0, -0.175, 0), "paint#b3261f@0.15", 8)
            y = self.line(5) + 0.35; F = wall(self.wallside("back"), self.x(CORR0 + 0.08), y); F = Frame(self.x(CORR0 + 0.08), y, F.angle + math.pi)
            solid(self.h, f"{self.fit.name}.fountain{k}", F, 0, -0.17, z + 0.4, 0.44, 0.32, 0.55, k, "metalSheet", supports=nearest(self.h, *F(0, -0.3), z).name, draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "steel#aeb2b3@0.12"), m.face([(0.13 * math.cos(i * math.pi / 6), 0.1 * math.sin(i * math.pi / 6) - 0.02, t / 2 + 0.002) for i in range(12)], "steel#6e7375@0.15", (0, 0, 1)), m.tube((-0.12, 0.08, t / 2), (-0.1, 0.02, t / 2 + 0.1), 0.012, "steel#d5d8d8@0.05", 6)))

    def settle(self):
        """What stands upstairs stands on its floor, not on the wall or cupboard that happens to be under it."""
        for p in self.kit.panels:
            if p.props["storey"] in (1, 2) and p.kind in ("partition", "door", "parapet") and not p.props.get("supports") and abs(p.center[0]) < 5.6 and abs(p.center[1]) < self.Y - 0.3: p.props["supports"] = nearest(self.h, p.center[0], p.center[1], self.F[p.props["storey"]]).name

    def rails(self, gaps):
        """Steel railings along the gallery; `gaps` are the bays that stay open on the ground floor."""
        S = self.side
        for k in range(3):
            for i in range(12):
                if k == 0 and i in gaps: continue
                y0, y1, z = self.line(i) + (0.28 if i == 0 else 0.07), self.line(i + 1) - (0.28 if i == 11 else 0.07), self.F[k]; c = self.at(EDGE - 0.12, (y0 + y1) / 2); l = y1 - y0
                p = self.kit.panel(f"rail{k}.{i}", "rail", "railing", (*c, z + 0.53), math.pi / 2, 0, (l, 1.06, 0.06), k, supports=f"g{k}.{i}"); m = p.mesh(); m.box((-l / 2, -0.025, 0.48), (l / 2, 0.025, 0.53), RAILING, "x- x+"); m.box((-l / 2, -0.015, -0.43), (l / 2, 0.015, -0.39), RAILING, "x- x+"); n = round(l / 0.14)
                for j in range(n + 1): u = -l / 2 + l * j / n; [m.quad((u - 0.011, 0.011 * o, -0.4), (u + 0.011, 0.011 * o, -0.4), (u + 0.011, 0.011 * o, 0.49), (u - 0.011, 0.011 * o, 0.49), RAILING, (0, o, 0)) for o in (1, -1)]

    def plan(self):
        """Corridor walls, party walls, stairs. `rooms` names what is in each run of bays; walls stand where one run ends."""
        S, Y = self.side, self.Y; self.doors = {}
        for j, q in self.stairs_at.items():
            for k in (0, 1): stair(self.h, f"s{j}.{k}", *q, self.F[k], self.F[k + 1], k, (-S, 0), tread="concrete#a9a294@0.3", side="paint#6d6455@0.2")
            sy = 1 if S < 0 else -1  # which half of the open edge the flight that goes up starts from
            y0 = q[1] + sy * (-S * S) * 0.0; a = q[1] - (-1 if S > 0 else 1) * 0.81 * 1.0
            for p in [a]: self.b.rail(f"s{j}.top", (q[0] + S * 0.03, p - 0.79), (q[0] + S * 0.03, p + 0.79), self.F[2], 2, 1.05, RAIL)
            for k in range(3): self.kit.light((*self.at(1.8, q[1]), self.top[k + 1] - 0.6), "#e8f0ff", 500, 8, "stairs"); m = self.b.above(*self.at(1.8, q[1]), self.F[k]); x, y = self.at(1.8, q[1]); z = self.top[k + 1] - 0.25; m.lathe([(0.2, z - 0.1), (0.2, z)], (x, y, 0), "paint#d6d3ca@0.1", 10); m.face([(x + 0.18 * math.cos(-t * math.pi / 5), y + 0.18 * math.sin(-t * math.pi / 5), z - 0.1) for t in range(10)], "paint#f3f6ff@0!0.6", (0, 0, -1))

    def rooms(self, k, fronts, backs):
        """`fronts` and `backs`: lists of (first bay, last bay, fill, sign, words). fill(box, k) furnishes. A corridor door is in the first bay of each."""
        z0, z1, S = self.F[k], self.top[k + 1] - 0.25, self.side
        for tag, runs, v, near_, far in (("f", fronts, CORR1, CORR1, FRONTW - 0.28), ("b", backs, CORR0, CORR0, BACKW + 0.28)):
            y0, y1 = self.line(1), self.line(11); ds = []
            for a, c, fill, number, words, *more in runs:
                q = self.line(a) + self.bay * 0.5 if tag == "b" else self.line(c + 1) - 0.95; state = more[0] if more else "open"
                if state is not None: ds.append(dict(at=q - y0, wide=0.98, high=2.15, leaf=state, swing=(1 if (S > 0) == (tag == "b") else -1), panels="half" if (a + k) % 4 == 0 else "slim"))
            self.P(f"{tag}c{k}", self.at(v, y0), self.at(v, y1), z0, z1, k, ds, looks=Looks(PLASTER, self.dado, self.accent, "paint#5b5147@0.2", OAK, "paint#5b5147@0.2", dado_top=1.05), dado=(True, False) if (S > 0) == (tag == "f") else (False, True))
            for y in sorted({self.line(a) for a, *_ in runs} | {self.line(11)}): self.P(f"{tag}w{k}.{round(y, 1)}", self.at(v + (0.08 if tag == "f" else -0.08), y), self.at(far, y), z0, z1, k, looks=Looks(self.tones[(round((y + self.Y) / self.bay) + k * 3 + (tag == "f")) % 7 % len(self.tones)] if (round((y + self.Y) / self.bay) * 2 + k) % 3 else PLASTER, None, None, "paint#6d6455@0.15", OAK, "paint#5b5147@0.2"))
            for a, c, fill, number, words, *_ in runs:
                box = self.rect(v + (0.08 if tag == "f" else -0.08), self.line(a) + 0.08, far, self.line(c + 1) - 0.08); q = (self.line(a) + self.bay * 0.5 + 0.85) if tag == "b" else (self.line(c + 1) - 0.95 - 0.85)
                self.fit.sign(self.wallside("gallery") if tag == "f" else self.wallside("back"), self.x(v - 0.08 if tag == "f" else v + 0.08), q, k, number, words); fill(box, k)
                if tag == "f":  # number plates beside the gallery doors
                    for j in range(a, c + 1): u = self.line(j) + self.bay * 0.25 + 0.75; F = wall(self.wallside("back") if False else ("x-" if S > 0 else "x+"), self.x(FRONTW), u); m = min((p for p in self.kit.panels if p.name.startswith(f"g{k}.")), key=lambda p: abs(p.center[1] - u)).mesh((0, 0, 0)); F.box(m, (-0.09, -0.015, z0 + 1.5), (0.09, 0, z0 + 1.66), IRON, "y+"); small(m, f"{k + 1}{j:02d}", F(0, -0.016, z0 + 1.55), 0.065, CREAM, F.way(1, 0), fit=0.17)
        if k == 0: self.corridor()
        for j in range(1, 11):  # a convector of 1963 under every window
            for o in (0.25, 0.75): self.convector(k, wall(self.wallside("back"), self.x(BACKW + 0.28), self.line(j) + self.bay * o), 1.4)
            self.convector(k, wall(self.wallside("gallery"), self.x(FRONTW - 0.28), self.line(j) + self.bay * 0.75), 1.2)
        for i in range(1, 11): F = Frame(*self.at((CORR0 + CORR1) / 2, 0), math.pi / 2); c = self.line(i) + self.bay / 2; strip(self.kit, self.b, F, c - 0.6, c + 0.6, 0, z1, f"{self.fit.name}{k}", 700, 7, hang=0.0, light=i % 3 == 1, wide=0.14)
        for i in range(12): x, y = self.at((FRONTW + EDGE) / 2, self.line(i) + self.bay / 2); m = min((p for p in self.kit.panels if p.name.startswith(f"g{k + 1}.")), key=lambda p: abs(p.center[1] - y)).mesh((0, 0, 0)); m.box((x - 0.13, y - 0.13, z1 - 0.09), (x + 0.13, y + 0.13, z1), "paint#ffe9c4@0!0.6", "z+"); (self.kit.light((x, y, z1 - 0.3), "#ffdca8", 420, 7, "gallery") if i % 2 else None)


RUGS = (CARPET, "carpet#4c5a5c@0.25", "carpet#5e4038@0.25")
RAILING, ROOFING = "paint#33393c@0.25", "membrane#b07f74@0.45"


# ---- What the rooms are used for. Each takes the house, the box of the room and the storey.
def outer(E, box): return E.wallside("gallery") if E.side * (box[0] + box[2]) > 0.2 else E.wallside("back")
def ends(E, box):
    """The two party walls of a room as frames, and the depth between corridor and window."""
    return wall("y-", box[1], (box[0] + box[2]) / 2), wall("y+", box[3], (box[0] + box[2]) / 2), box[2] - box[0]


def washroom(who):
    def fill(E, box, k):
        lo, hi, d = ends(E, box); z = E.F[k]; stalls(E.h, E.fit.tag("wc"), hi, -d / 2 + 0.75, d / 2 - 0.45, 0, z, k, ajar_=k); sinks(E.h, E.fit.tag("sink"), lo, -d / 2 + 0.9, d / 2 - 1.2, 0, z, k); E.fit.bin(lo, d / 2 - 0.6, -0.3, k, "steel#9a9c9e@0.2")
        F, w, dd = front(box, outer(E, box)); E.fit.lines(F, w, dd, k, 700, rows=1, step=3, share=1)
    return fill


def kitchenette(E, box, k):
    lo, hi, d = ends(E, box); f = E.fit; f.thing("kitchen", lo, 0.1, -0.3, k, min(3.0, d - 1.0), 0.6, 0.92, pantry(0.4, "paint#a9b3a4@0.1" if E.side > 0 else "paint#c9a06a@0.12", ("coffee", "kettle", "microwave", "plates"))); f.thing("fridge", hi, d / 2 - 0.9, -0.36, k, 0.7, 0.68, 1.75, fridge, "metalSheet")
    m = f.on(k, *lo(0.1, -0.4)); z = E.F[k]; lo.box(m, (-1.3, -0.34, z + 1.5), (1.5, 0, z + 2.15), "paint#c9c2b0@0.1", "y+"); [lo.box(m, (-1.29 + i * 0.7, -0.36, z + 1.52), (-0.61 + i * 0.7, -0.34, z + 2.13), "paint#d3cdbd@0.1", "y+") for i in range(4)]
    c = ((box[0] + box[2]) / 2, box[3] - 1.15); f.round(*c, k, 0.5, 3); f.cork(hi, -0.8, k, 1.1, 0.8, k + 5); F, w, dd = front(box, outer(E, box)); f.lines(F, w, dd, k, 800, rows=1, step=3, share=1); f.bin(lo, -1.75, -0.35, k)


def lounge(E, box, k, seed=1, cloth="canvas#34454f@0.25"):
    lo, hi, d = ends(E, box); f = E.fit; F, w, dd = front(box, outer(E, box)); f.sofa(hi, 0.1, -0.5, k, 2.0, cloth); f.sofa(Frame(*F(w * 0.28 * (1 if E.side > 0 else -1), dd - 1.0), F.angle + math.pi), 0, 0, k, 1.7, "canvas#7a5a34@0.25"); x, y = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2; f.round(x, y, k, 0.45, 0)
    m = f.on(k, x, y); f.books(lo, 0.2, k, 2.0, 1.2, seed); f.plant(*lo(d / 2 - 0.4, -0.4), k, 1.6, 0.22, seed); f.notice(lo, -1.35, k, ("GAME NIGHT",), ("THURSDAYS AT SEVEN", "BRING YOUR OWN CARDS")); f.lines(F, w, dd, k, 700, rows=1, step=3, share=1)


def store(E, box, k, seed=1):
    lo, hi, d = ends(E, box); f = E.fit
    for F, s_ in ((lo, 1), (hi, 5)): f.thing("rack", F, 0.1, -0.31, k, min(3.4, d - 0.9), 0.55, 2.0, shelving(seed * 9 + s_), "metalSheet")
    F, w, dd = front(box, outer(E, box)); f.lines(F, w, dd, k, 600, rows=1, step=3, share=1); f.thing("ladder box", F, 0, 0.9, k, 0.6, 0.45, 0.4, lambda m, a, e, t: m.box((-a / 2, -e / 2, -t / 2), (a / 2, e / 2, t / 2), "canvas#a38158@0.3", "z-"))


def surrounds(E, name):
    """The name on both end walls, wall lamps at the end doors, notices and benches in the stair halls and corridors."""
    f, S, Y = E.fit, E.side, E.Y
    for F_, sgn in ((E.south, -1), (E.north, 1)):
        a_ = min(E.x(BACKW), E.x(FRONTW)); c = E.x(-3.45) - a_; c = F_.length - c if sgn < 0 else c; m = F_.mesh(E.near(F_, 1, c)); z = E.F[1] + 0.95; m.text("ELLIOTT HALL", (c, 0.06, z), 0.34, "steel#4a4037@0.1", 0.03, right=(-1, 0, 0), fit=3.4, font="serif"); m.text(name, (c, 0.06, z + 0.65), 0.95, E.accent.replace("@0.25", "@0.1"), 0.04, right=(-1, 0, 0), fit=2.0, font="serif")
        u = F_.length - (E.x((CORR0 + CORR1) / 2) - min(E.x(BACKW), E.x(FRONTW))) if sgn < 0 else E.x((CORR0 + CORR1) / 2) - min(E.x(BACKW), E.x(FRONTW))
        for o in (-1.25, 1.25): m = F_.mesh(E.near(F_, 0, u + o)); z = E.F[0] + 2.15; m.box((u + o - 0.1, 0.0, z - 0.2), (u + o + 0.1, 0.2, z + 0.2), BRONZE); m.box((u + o - 0.08, 0.03, z - 0.23), (u + o + 0.08, 0.17, z - 0.2), "paint#ffe3b0@0!0.7", "z+")
        E.kit.light((*F_.point(u, 0.7)[:2], E.F[0] + 2.2), "#ffd9a0", 800, 9, "walk")
        for k in range(3):
            F = wall("y-" if sgn < 0 else "y+", sgn * (Y - 0.28), E.x(2.4)); f.cork(F, 0, k, 1.7, 1.0, 11 + k + sgn) if k != 1 else f.notice(F, 0.3 * sgn, k, ("ELLIOTT " + name,), (f"FLOOR {k + 1}", f"ROOMS {k + 1}01 TO {k + 1}30")); f.bench(Frame(*E.at(2.4, sgn * (Y - 0.6)), 0), 0, 0, k, 1.6); f.bin(Frame(*E.at(3.7, sgn * (Y - 0.6)), 0), 0, 0, k)
            x, y = E.at((CORR0 + CORR1) / 2, sgn * (Y - E.bay)); exit_sign(E.b.above(x, y, E.F[k]), x, y, E.top[k + 1] - 0.55, 0.0)
