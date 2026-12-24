"""What every car park has: stair houses with glass and lifts that do not run, ways in with a height bar, lamps, signs."""
from core import *
from core import _heroes  # noqa: F401
from lab import Frame, switchback, well

BLOCK, BLOCKIN, FRAME, TILE = "block#a89f8c@0.3", "block#bdb7a8@0.35", "paint#2c2e30@0.2", "clayTile#a9623f@0.35"
TAPE, PAPER, INK, RED, LED = "paint#e2b51d@0.2", "paint#e6e1d2@0.2", "paint#1d1f22@0.1", "paint#a3281f@0.3", "paint#fff3dc@0!0.75"
LAMP = "#ffeccb"


class House:
    """A stair house. In its frame the deck side is v = 0, the far side v = d, and u runs from 0 to w. The stair starts at `vs` and climbs toward the far side.
    `sides`: what each side is made of: 'door' (block wall with a doorway and a pane beside it), 'glass' (brick with a tall pane), 'solid', or None. `lifts`: rectangles in the frame."""

    def __init__(self, G, name, F, w, d, first, last, sides, stair=1.72, vs=1.7, lifts=(), door=None, th=0.4, face="brickRed#8d4a38@0.25", roof=5.4, open_lift=None, lit=True, flat=False):
        self.__dict__.update(flat=flat, G=G, name=name, F=F, w=w, d=d, first=first, last=last, sides=sides, stair=stair, vs=vs, lifts=lifts, door=door if door is not None else w - 1.4, th=th, face=face, roof=roof, open_lift=open_lift, lit=lit)
        self.walls = {}

    def rect(self, r):
        a, b = self.F(r[0], r[1]), self.F(r[2], r[3]); return (round(min(a[0], b[0]), 3), round(min(a[1], b[1]), 3), round(max(a[0], b[0]), 3), round(max(a[1], b[1]), 3))

    def holes(self, k):
        """What the house cuts out of deck k."""
        if not self.first < k <= self.last: return []
        u0, v0, u1, v1 = well(self.stair, self.vs, self.G.Z[k - 1], self.G.Z[k]); return [self.rect((u0, v0, u1, v1))] + [self.rect(r) for r in self.lifts]

    def corners(self):
        """Where its columns stand."""
        e = 0.2; return [self.F(u, v) for u, v in ((e, e), (self.w - e, e), (self.w - e, self.d - e), (e, self.d - e))]

    def side(self, which, k, z0, z1, storey, held=None):
        """One storey of one side."""
        G, F, w, d, t = self.G, self.F, self.w, self.d, self.th; what = self.sides[which]
        if not what or (what == "door" and z0 < G.Z[self.first] - 0.1): return
        a, b = {"front": ((w, 0), (0, 0)), "right": ((w, d), (w, 0)), "back": ((0, d), (w, d)), "left": ((0, 0), (0, d))}[which]
        thick = 0.2 if what == "door" else t; grow = 0 if what == "door" else t; mv = {"front": (0, -1), "right": (1, 0), "back": (0, 1), "left": (-1, 0)}[which]; turn = {"front": (1, 0), "right": (0, 1), "back": (-1, 0), "left": (0, -1)}[which]
        # Outer faces meet at the corners: the front and the back take them, unless the front is the thin wall to the deck.
        p, q = [(x + mv[0] * grow, y + mv[1] * grow) for x, y in (a, b)]
        if which == "back" or (which == "front" and what != "door"): p, q = (p[0] + turn[0] * t, p[1]), (q[0] - turn[0] * t, q[1])
        L = math.dist(p, q); low, high = z0, z1; o = []
        if what == "door" and z0 >= G.Z[self.first] - 0.01:
            s = w - self.door; o = [(s - 0.72, z0, s + 0.72, z0 + 2.2)]; c = w - (self.stair if abs(self.stair - self.door) > 2.3 else 1.0)
            if abs(c - s) > 2.2 and z1 - z0 < 5: o.append((c - 0.95, z0 + 1.0, c + 0.95, z0 + 2.2))
        elif what == "glass" and z0 >= G.Z[self.first] - 0.01:
            m = L / 2 if which in ("front", "back") else L * 0.5; half = min(1.6, L / 2 - 1.1)
            if which == "back": m = t + self.stair
            o = [(m - half, z0 + 0.3, m + half, z1 - 0.42)] if z1 - z0 < 5 else [(m - half, z0 + 0.3, m + half, z0 + 2.7)]
        plain = what == "door"; f, made = G.wall(f"{self.name}.{which}{k}", F(*p), F(*q), low, high, storey, BLOCK if plain else self.face, BLOCKIN, thick, held, step=6.0, build="block" if plain else "studBrick", openings=o)
        self.walls.setdefault((which, k), []).extend(made)
        for i, (s0, a0, s1, a1) in enumerate(o):
            if plain and i == 0: self._doorway(f, made, s0, s1, a0, a1, k, thick, storey); continue
            holder = next(x for x in made if x.props.get("opening") and abs((f.point((s0 + s1) / 2, 0)[0] - x.center[0])) + abs(f.point((s0 + s1) / 2, 0)[1] - x.center[1]) < 0.6)
            g = f.panel(G.id(f"{self.name}.pane"), s0, s1, a0, a1, "glass", 0.05, storey, "window", out=-thick / 2, supports=holder.name); m = f.mesh(g); lab.glaze(m, lab.Arch((s0 + s1) / 2, (s1 - s0) / 2, a1, "flat"), a0, -thick / 2 + 0.02, 2, 3 if not plain else 1, FRAME, "clear")
            if plain: m.upright([(s0 + 0.06, a0 + 0.5), (s1 - 0.06, a0 + 0.5), (s1 - 0.06, a0 + 0.56), (s0 + 0.06, a0 + 0.56)], -0.06, G.colour)
        if not plain and z0 >= G.Z[self.first] - 0.01:  # a course of stone at every floor
            m = f.mesh(made[0]); m.box((0, 0, z0 - 0.3), (L, 0.05, z0 - 0.02), "concrete#b9ad97@0.25")

    def _doorway(self, f, made, s0, s1, z0, z1, k, t, storey):
        G = self.G; h = next(x for x in made if x.props.get("opening")); m = f.mesh(h, True); n = f.mesh(h)
        for s, e in ((s0 - 0.07, s0), (s1, s1 + 0.07)): n.box((s, -t - 0.02, z0), (e, 0.02, z1 + 0.07), G.colour, "z-")
        n.box((s0, -t - 0.02, z1), (s1, 0.02, z1 + 0.07), G.colour, "x- x+")
        m.box((s1 + 0.09, 0.03, z0 + 0.02), (s1 + 1.0, 0.075, z1 - 0.04), G.colour)  # the door itself, hooked back against the wall
        m.box((s1 + 0.62, 0.075, z0 + 1.25), (s1 + 0.82, 0.08, z0 + 1.95), "paint#a9b7b3@0.1"); m.box((s1 + 0.16, 0.075, z0 + 1.0), (s1 + 0.26, 0.12, z0 + 1.05), STEEL)
        lab_ = f"{k + 1}"; c = s0 - 0.95
        if c - 0.55 > 0.1: n.upright([(c - 0.6, z0 + 0.9), (c + 0.6, z0 + 0.9), (c + 0.6, z0 + 2.3), (c - 0.6, z0 + 2.3)], 0.006, G.colour); n.text(lab_, (c, 0.006, z0 + 1.25), 0.85, WHITE, 0.004, right=(-1, 0, 0), fit=1.2); n.text("STAIRS", (c, 0.006, z0 + 1.02), 0.13, WHITE, 0.004, right=(-1, 0, 0), fit=1.1)
        n.box((s0 + 0.1, 0.0, z1 + 0.18), (s1 - 0.1, 0.09, z1 + 0.42), "paint#1f2a22@0.1"); n.text("EXIT", ((s0 + s1) / 2, 0.09, z1 + 0.23), 0.14, "paint#63d47e@0!0.55", 0.003, right=(-1, 0, 0), fit=1.2)

    def build(self):
        """All storeys. Call after the decks: the lobby floors must be there."""
        G, F = self.G, self.F; Z = G.Z; top = Z[self.last] + self.roof; land = min(G.land(*F(u, v)) for u in (0, self.w) for v in (0, self.d)) - 0.6; f = lambda p: ",".join(G.under(self.first - 1, *p, most=2, reach=30)) or None
        if land < Z[self.first] - 0.3:
            for s in self.sides: self.side(s, -1, land, Z[self.first], 0, f)
        for k in range(self.first, self.last + 1):
            hi = Z[k + 1] if k < self.last else Z[k] + 3.0
            for s in self.sides: self.side(s, k, Z[k], hi, k if k else 0, None if land < Z[self.first] - 0.3 and self.sides[s] != "door" or k > self.first and self.sides[s] != "door" else (lambda p, k=k: G.piece(k, *p).name) if self.sides[s] == "door" else f)
        for s in self.sides:
            keep = self.sides[s]; self.sides[s] = "solid" if keep else None; self.side(s, self.last + 1, Z[self.last] + 3.0, top, self.last + 1); self.sides[s] = keep
        self.roofs(top)
        for k in range(self.first, self.last):
            switchback(G.hall, f"{self.name}.st{k}", F, self.stair, self.vs, Z[k], Z[k + 1], k, tread="concrete#8f8c84@0.35", side=G.colour, rail={"top": YELLOW, "bars": IRON, "steel": True})
            zm = (Z[k] + Z[k + 1]) / 2
            if self.lit: self.lamp(k, zm + 2.25)
        k = self.last; u0, v0, u1, v1 = well(self.stair, self.vs, Z[k - 1], Z[k])
        a, b = F(u0 if self.stair < self.w / 2 else u1, v0), F(u0 if self.stair < self.w / 2 else u1, v1); inner = u1 if self.stair < self.w / 2 else u0
        for p, q in (((inner, v0 + 0.05), (inner, v1)), ((u0 + 0.04, v0), (self.stair - 0.02, v0))): G.room.rail(G.id(f"{self.name}.top"), F(*p), F(*q), Z[k], k, 1.05, {"top": YELLOW, "bars": IRON, "steel": True}, supports=G.piece(k, *F(inner + (0.3 if inner == u1 else -0.3), v0 + 0.5)).name)
        for i, r in enumerate(self.lifts): self.lift(i, r)

    def lamp(self, k, z):
        G, F = self.G, self.F; w = self.walls.get(("back", k)) or self.walls.get(("right", k)); p = w[0]
        G.kit.light(F(self.stair, self.d - 0.9, z - 0.3), LAMP, 520, 8, "stairs")
        n = p.mesh(None); a, b, c, e = [p.local(F(self.stair + u, self.d - 0.05, z + v)) for u, v in ((-0.5, 0), (0.5, 0), (0.5, 0.12), (-0.5, 0.12))]; o = p.local((0, 0, 0)); q = p.local((*F.way(0, -1)[:2], 0)); n.face([a, b, c, e], LED, tuple(q[i] - o[i] for i in range(3)))

    def roofs(self, top):
        G, F = self.G, self.F; t = self.th + 0.75; u0, v0, u1, v1 = -t, -0.95, self.w + t, self.d + t; W, D = u1 - u0, v1 - v0; r = min(W, D) / 2; h = r * 0.52; held = ",".join(p.name for s in self.sides for p in self.walls.get((s, self.last + 1), []))
        if self.flat:  # a slab with a low rim, an air vent and a drain
            t = self.th + 0.12; a, b = F(-t, -0.5), F(self.w + t, self.d + t); x0, x1, y0, y1 = min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]), max(a[1], b[1]); p = G.kit.panel(G.id(f"{self.name}.roof"), "roof", "slab", ((x0 + x1) / 2, (y0 + y1) / 2, top + 0.12), 0, 0, (x1 - x0, y1 - y0, 0.24), self.last + 2, supports=held, need=0.4); m = p.mesh((0, 0, 0))
            m.box((x0, y0, top), (x1, y1, top + 0.34), EDGE, "z+"); m.quad((x0 + 0.18, y0 + 0.18, top + 0.24), (x1 - 0.18, y0 + 0.18, top + 0.24), (x1 - 0.18, y1 - 0.18, top + 0.24), (x0 + 0.18, y1 - 0.18, top + 0.24), "gravelRoof#857f73@0.4", (0, 0, 1)); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            for (ax, ay), (bx, by) in zip(box(x0, y0, x1, y1), box(x0, y0, x1, y1)[1:] + box(x0, y0, x1, y1)[:1]): i = lambda x, y: (x + (0.18 if x < cx else -0.18), y + (0.18 if y < cy else -0.18)); m.face([(ax, ay, top + 0.34), (bx, by, top + 0.34), (*i(bx, by), top + 0.34), (*i(ax, ay), top + 0.34)], EDGE, (0, 0, 1)); m.face([(*i(ax, ay), top + 0.24), (*i(bx, by), top + 0.24), (*i(bx, by), top + 0.34), (*i(ax, ay), top + 0.34)], EDGE, (cx - (ax + bx) / 2, cy - (ay + by) / 2, 0))
            m.box((cx - 0.5, cy - 0.4, top + 0.24), (cx + 0.5, cy + 0.4, top + 0.85), GALV, "z-"); m.tube((cx + 1.6, cy, top + 0.2), (cx + 1.6, cy, top + 0.9), 0.08, GALV, 8); self.peak = top + 0.34; self.faces = [[(x0, y0, top + 0.3), (x1, y0, top + 0.3), (x1, y1, top + 0.3), (x0, y1, top + 0.3)]]; return
        ridge = ((u0 + r, v0 + D / 2), (u1 - r, v0 + D / 2)) if W > D else ((u0 + W / 2, v0 + r), (u0 + W / 2, v1 - r)); c = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]; low, up = top - 0.02, top + h
        faces = [(c[0], c[1], ridge[1], ridge[0]), (c[1], c[2], ridge[1]), (c[2], c[3], ridge[0], ridge[1]), (c[3], c[0], ridge[0])] if W > D else [(c[0], c[1], ridge[0]), (c[1], c[2], ridge[1], ridge[0]), (c[2], c[3], ridge[1]), (c[3], c[0], ridge[0], ridge[1])]
        for i, q in enumerate(faces):
            pts = [(*F(*p), up if p in ridge else low) for p in q]; clean = [p for j, p in enumerate(pts) if math.dist(p, pts[j - 1]) > 0.05]; p = G.tilted(G.id(f"{self.name}.roof"), clean, 0.2, "trussTile", self.last + 2, "roof", supports=held, need=0.4); m = Sloped(p, False); m.face(clean, TILE, (0, 0, 1)); m.face([(x, y, z - 0.06) for x, y, z in clean], "planks#8a7458@0.3", (0, 0, -1))
            a, b = clean[0], clean[1]; m.beam((a[0], a[1], a[2] - 0.06), (b[0], b[1], b[2] - 0.06), 0.12, 0.2, "paint#cdbfa4@0.25"); n = max(4, int(math.dist(a, b) / 1.1))
            d = unit(tuple((clean[-1][j] + clean[2][j]) / 2 - (a[j] + b[j]) / 2 for j in range(3))); long = math.dist(a, b)
            for j in range(1, n):  # a few ribs give the tiles their run; the texture does the rest
                s = j / n; e = min(s, 1 - s) * long; reach = min(e / 1.0, math.dist((0, 0, 0), tuple((clean[-1][x] + clean[2][x]) / 2 - (a[x] + b[x]) / 2 for x in range(3)))) * 0.97; o = tuple(a[x] + (b[x] - a[x]) * s for x in range(3)); m.beam((o[0], o[1], o[2] + 0.03), tuple(o[x] + d[x] * reach + (0.03 if x == 2 else 0) for x in range(3)), 0.07, 0.05, TILE, caps=False)
        self.peak = up; self.faces = [[(*F(*p), up if p in ridge else low) for p in q] for q in faces]

    def lift(self, i, r):
        """A shaft with steel doors on every floor. Nothing in it moves."""
        G, F = self.G, self.F; Z = G.Z; u0, v0, u1, v1 = r; c = (u0 + u1) / 2
        for k in range(self.first, self.last + 1):
            hi = Z[k + 1] - SLAB if k < self.last else Z[k] + 3.0; open_ = self.open_lift == (i, k); held = lambda p, k=k: G.piece(k, *p).name; o = [(u1 - c - 0.5 + 0.0, Z[k], u1 - c + 0.5, Z[k] + 2.1)] if open_ else []
            f, made = G.wall(f"{self.name}.lift{i}.{k}", F(u1, v0 - 0.02), F(u0, v0 - 0.02), Z[k], hi, k, BLOCKIN, BLOCKIN, 0.16, held, 9, "block", False, openings=o); m = f.mesh(made[len(made) // 2] if open_ else made[0], True); s = u1 - c
            m.box((s - 0.62, 0, Z[k]), (s - 0.5, 0.05, Z[k] + 2.22), STEEL, "z-"); m.box((s + 0.5, 0, Z[k]), (s + 0.62, 0.05, Z[k] + 2.22), STEEL, "z-"); m.box((s - 0.5, 0, Z[k] + 2.1), (s + 0.5, 0.05, Z[k] + 2.22), STEEL, "x- x+")
            if not open_:
                m.upright([(s - 0.5, Z[k]), (s + 0.5, Z[k]), (s + 0.5, Z[k] + 2.1), (s - 0.5, Z[k] + 2.1)], 0.012, "steel#8d9294@0.25"); m.box((s - 0.006, 0.012, Z[k]), (s + 0.006, 0.016, Z[k] + 2.1), BLACK, "z- z+")
                for a, b in (((s - 0.6, Z[k] + 0.55), (s + 0.6, Z[k] + 1.75)), ((s - 0.6, Z[k] + 1.7), (s + 0.6, Z[k] + 0.6))) if (i + k) % 3 else (((s - 0.6, Z[k] + 1.1), (s + 0.6, Z[k] + 1.02)),): m.beam((a[0], 0.06, a[1]), (b[0], 0.06, b[1]), 0.004, 0.07, TAPE, up=(0, 0, 1), caps=False)
                if (i + k) % 2 == 0 or k == self.first: t = 0.03 * (k % 3 - 1); m.face([(s - 0.21, 0.066, Z[k] + 1.3 - t), (s + 0.21, 0.066, Z[k] + 1.3 + t), (s + 0.21, 0.066, Z[k] + 1.6 + t), (s - 0.21, 0.066, Z[k] + 1.6 - t)], PAPER, (0, 1, 0)); m.text("OUT OF", (s, 0.067, Z[k] + 1.47), 0.075, RED, 0.002, right=(-1, 0, 0), fit=0.4); m.text("ORDER", (s, 0.067, Z[k] + 1.36), 0.075, RED, 0.002, right=(-1, 0, 0), fit=0.4)
            m.box((s - 0.86, 0, Z[k] + 1.0), (s - 0.74, 0.02, Z[k] + 1.3), STEEL); m.box((s - 0.82, 0.02, Z[k] + 1.1), (s - 0.78, 0.025, Z[k] + 1.14), "paint#d8d2c0@0.1")
            m.box((s - 0.24, 0, Z[k] + 2.28), (s + 0.24, 0.05, Z[k] + 2.46), BLACK); 
            for tag, a, b in (("s", F(u0, v0), F(u0, v1)), ("t", F(u1, v1), F(u1, v0)), ("b", F(u0, v1), F(u1, v1))):
                if (tag == "t" and abs(u1 - self.w) < 0.35) or (tag == "s" and u0 < 0.35) or (tag == "b" and abs(v1 - self.d) < 0.35): continue
                if tag == "s" and any(abs(q[2] - u0) < 0.3 for q in self.lifts if q != r): continue
                G.wall(f"{self.name}.lift{i}.{k}{tag}", a, b, Z[k], hi, k, BLOCKIN, "concreteWorn#77736a@0.6", 0.14, held, 9, "block", False)
        if self.open_lift and self.open_lift[0] == i:  # the cabin stopped between two floors with its doors half open
            k = self.open_lift[1]; z = Z[k] - 1.15; q = [F(u0 + 0.1, v0 + 0.16), F(u1 - 0.1, v1 - 0.12)]; x0, x1, y0, y1 = min(q[0][0], q[1][0]), max(q[0][0], q[1][0]), min(q[0][1], q[1][1]), max(q[0][1], q[1][1])
            p = G.kit.panel(G.id(f"{self.name}.cabin"), "partition", "metalSheet", ((x0 + x1) / 2, (y0 + y1) / 2, z + 0.06), 0, 0, (x1 - x0, 0.12, y1 - y0), k, supports=next(n.name for n in reversed(G.kit.panels) if n.name.startswith(f"{self.name}.lift{i}.{k}")), need=0.1); m = p.mesh((0, 0, 0), True)
            m.box((x0, y0, z), (x1, y1, z + 0.12), "tileFloor#5a5652@0.4", "z-"); m.box((x0, y0, z + 2.2), (x1, y1, z + 2.26), "paint#cfcabc@0.2"); m.face([(x0 + 0.3, y0 + 0.3, z + 2.19), (x1 - 0.3, y0 + 0.3, z + 2.19), (x1 - 0.3, y1 - 0.3, z + 2.19), (x0 + 0.3, y1 - 0.3, z + 2.19)], LED, (0, 0, -1)); fw = F.way(0, 1); door = {(0, 1): "y-", (0, -1): "y+", (1, 0): "x-", (-1, 0): "x+"}[(round(fw[0]), round(fw[1]))]
            for a, b, c_, d_, n in ((x0, y0, x1, y0, "y-"), (x1, y0, x1, y1, "x+"), (x1, y1, x0, y1, "y+"), (x0, y1, x0, y0, "x-")):
                if n != door: m.face([(a, b, z), (c_, d_, z), (c_, d_, z + 2.2), (a, b, z + 2.2)], "planks#7c5f44@0.25", ((x0 + x1) / 2 - (a + c_) / 2, (y0 + y1) / 2 - (b + d_) / 2, 0))
            G.kit.light(((x0 + x1) / 2, (y0 + y1) / 2, z + 1.7), "#dfeaff", 160, 4, "stairs", flicker=0.6)


def board(m, at, w, h, right, out, field, lines, ink=WHITE, deep=0.05, back=True):
    """A sign whose lower middle is at `at`. `lines`: (words, height, distance of the baseline from the foot)."""
    p = lambda a, b, o: tuple(at[i] + right[i] * a + (0, 0, 1)[i] * b + out[i] * o for i in range(3)); neg = tuple(-v for v in out)
    m.face([p(-w / 2, 0, deep / 2), p(w / 2, 0, deep / 2), p(w / 2, h, deep / 2), p(-w / 2, h, deep / 2)], field, out)
    if back: m.face([p(-w / 2, 0, -deep / 2), p(w / 2, 0, -deep / 2), p(w / 2, h, -deep / 2), p(-w / 2, h, -deep / 2)], field, neg)
    for a, b, n in ((((-w / 2, 0), (w / 2, 0)), None, (0, 0, -1)), (((-w / 2, h), (w / 2, h)), None, (0, 0, 1)), (((-w / 2, 0), (-w / 2, h)), None, tuple(-v for v in right)), (((w / 2, 0), (w / 2, h)), None, right)): m.face([p(*a[0], -deep / 2), p(*a[1], -deep / 2), p(*a[1], deep / 2), p(*a[0], deep / 2)], field, n)
    for words, high, up in lines: m.text(words, p(0, up, deep / 2), high, ink, 0.004, right=right, fit=w - 0.12)


def hang(G, k, x, y, words, face=(0, -1), w=2.4, field=None, both=None):
    """A sign under the beams of the deck above k, with words on one side or on both."""
    q = above(G, k, x, y)
    if not q: return
    m, top = q.mesh(True), q.z(x, y) - SLAB - BEAM; r = (-face[1], face[0], 0); h = max(0.24, min(0.36, top - 0.02 - G.height(k, x, y) - 2.16)); z = top - h - 0.02; field = field or G.colour; back = both if both is not None else words
    board(m, (x, y, z), w, h, r, (*face, 0), field, [(words, h * 0.58, h * 0.22)])
    if back: m.text(back, (x - face[0] * 0.025, y - face[1] * 0.025, z + h * 0.22), h * 0.58, WHITE, 0.004, right=(-r[0], -r[1], 0), fit=w - 0.12)
    for s in (-1, 1): m.beam((x + r[0] * s * w * 0.4, y + r[1] * s * w * 0.4, z + h), (x + r[0] * s * w * 0.4, y + r[1] * s * w * 0.4, top + BEAM), 0.02, 0.02, GALV, up=(1, 0, 0), caps=False)


def above(G, k, x, y):
    """The deck or ramp over a point of deck k (or of the ramp that leaves it)."""
    on_ramp = G.surface(k, x, y) in G.slopes[k]
    row = [q for q in (G.slopes[k + 1] if on_ramp else G.decks[k + 1] if k + 1 < len(G.Z) else []) if q.gap(x, y) < 0.01] or [q for q in (G.slopes[k + 1] if k + 1 < len(G.Z) else []) if q.gap(x, y) < 0.01]
    return row[0] if row else None


def strip(G, k, x, y, circuit, lit=True, along="y", candela=780, radius=10.5, dead=False, long=1.5):
    """A long lamp in its grey box under the beams. `dead`: the tube is black, or the box hangs by one chain."""
    q = above(G, k, x, y)
    if not q: return
    z = q.z(x, y) - SLAB - BEAM - 0.02; m = q.mesh(True); a, b = (0.08, long / 2) if along == "y" else (long / 2, 0.08)
    if dead == "hanging":
        p0, p1 = (x, y - b, z - 0.05), (x + 0.05, y + b * 0.75, z - 0.95); m.beam(p0, p1, 0.16, 0.1, "paint#a9aaa4@0.4"); m.beam((x, y - b, z), (x, y - b, z + BEAM), 0.012, 0.012, GALV, up=(1, 0, 0), caps=False); return
    m.box((x - a, y - b, z - 0.1), (x + a, y + b, z), "paint#a9aaa4@0.4", "z-"); m.quad((x - a, y - b, z - 0.1), (x + a, y - b, z - 0.1), (x + a, y + b, z - 0.1), (x - a, y + b, z - 0.1), "paint#5d5c56@0.5" if dead else LED, (0, 0, -1))
    if lit and not dead: G.kit.light((x, y, z - 0.4), LAMP, candela, radius, circuit)


def mast(G, k, x, y, circuit="roof", heads=((1, 0), (-1, 0)), h=6.2):
    """A lamp post on the top deck, on its round concrete foot."""
    q = G.piece(k, x, y); z = q.z(x, y); p = G.kit.panel(G.id("mast"), "column", "steelColumn", (x, y, z + h / 2), 0, 0, (0.5, h, 0.5), k, supports=q.name, need=0.4, health=260); m = p.mesh((x, y, z))
    m.tube((0, 0, 0), (0, 0, 0.75), 0.27, "concrete#a9a498@0.35", 12); m.tube((0, 0, 0.75), (0, 0, h), 0.07, "paint#3a3b3c@0.25", 8, 0.05); m.tube((0, 0, 0.45), (0, 0, 0.6), 0.275, YELLOW, 12, caps=False)
    for a, b in heads:
        m.beam((0, 0, h - 0.1), (a * 0.9, b * 0.9, h - 0.05), 0.05, 0.05, "paint#3a3b3c@0.25"); m.box((a * 1.15 - 0.3, b * 1.15 - 0.16, h - 0.08), (a * 1.15 + 0.3, b * 1.15 + 0.16, h + 0.02), "paint#3a3b3c@0.25", "z-"); m.face([(a * 1.15 - 0.26, b * 1.15 - 0.13, h - 0.08), (a * 1.15 + 0.26, b * 1.15 - 0.13, h - 0.08), (a * 1.15 + 0.26, b * 1.15 + 0.13, h - 0.08), (a * 1.15 - 0.26, b * 1.15 + 0.13, h - 0.08)], LED, (0, 0, -1))
    G.kit.light((x, y, z + h - 0.5), "#ffe9c6", 1900, 17, circuit)


def solid(G, name, k, at, size, build="metalSheet", turn=0.0, kind="parapet", up=0.0, health=None, set_=None, ramp=False, shown=False):
    """Something that stands on deck k and stops people, cars and bullets. Returns its panel and a mesh from its foot, turned with it."""
    x, y = at; w, d, h = size; q = G.piece(k, x, y, ramp); z = q.z(x, y); p = G.kit.panel(G.id(name), kind, build, (x, y, z + up + h / 2), turn, 0, (w, h, d), max(k, 1), supports=q.name, need=0.4, health=health, set=set_); return p, p.mesh((x, y, z), not shown)


def pay(G, k, x, y, turn, out=False):
    """A pay station: steel, a dark screen, a slot, a roof of its own."""
    p, m = solid(G, "pay", k, (x, y), (0.62, 0.46, 1.72), "metalSheet", turn, health=260); g = G.colour
    m.box((-0.36, -0.28, 0), (0.36, 0.28, 0.08), "concrete#a9a498@0.35", "z-"); m.box((-0.3, -0.22, 0.08), (0.3, 0.22, 1.62), "paint#c9c7be@0.2", "z-"); m.box((-0.33, -0.25, 1.62), (0.33, 0.27, 1.72), g); m.upright([(-0.3, 1.35), (0.3, 1.35), (0.3, 1.6), (-0.3, 1.6)], 0.222, g); m.text("PAY HERE", (0, 0.222, 1.43), 0.1, WHITE, 0.002, right=(-1, 0, 0), fit=0.56)
    m.upright([(-0.2, 1.05), (0.14, 1.05), (0.14, 1.28), (-0.2, 1.28)], 0.224, "paint#16201f@0.1" if out else "paint#2b5f63@0!0.25"); m.box((0.17, 0.22, 1.08), (0.25, 0.235, 1.25), IRON); m.box((-0.18, 0.22, 0.86), (0.02, 0.24, 0.9), IRON); m.box((0.08, 0.22, 0.84), (0.2, 0.25, 0.96), YELLOW); m.box((-0.12, 0.18, 0.5), (0.12, 0.23, 0.66), BLACK)
    if out: m.face([(-0.17, 0.228, 0.98), (0.15, 0.228, 1.02), (0.13, 0.228, 1.24), (-0.18, 0.228, 1.2)], PAPER, (0, 1, 0)); m.text("CASH ONLY", (-0.015, 0.229, 1.1), 0.05, INK, 0.001, right=(-1, 0, 0), fit=0.3)
    return p


def entrance(G, k, F, half, arm=(True, False), z=None, bar=True, island=True, lift=0.0):
    """A way in. In its frame u runs along the wall, v goes into the garage, 0 is the outer face of the wall. The height bar hangs outside, an island with machine and arms stands behind the wall."""
    kit = G.kit; Z = G.Z[k] if z is None else z; q = G.piece(k, *F(0, 2.5)); turn = F.angle
    if bar:
        h = G.land(*F(0, -1.6)) if z is None else Z; h = min(h, Z); top = Z + 2.2 + lift
        for s in (-1, 1):
            p = kit.panel(G.id("bar.post"), "column", "steelColumn", F(s * (half + 0.25), -1.6, (h + top + 0.75) / 2), turn, 0, (0.16, top + 0.75 - h + 0.3, 0.16), 1, supports=q.name, need=0.1, health=400); m = p.mesh(F(s * (half + 0.25), -1.6, h - 0.3)); m.box((-0.08, -0.08, 0), (0.08, 0.08, top + 1.05 - h), YELLOW, "z-"); [m.box((-0.083, -0.083, 0.5 + 0.5 * i), (0.083, 0.083, 0.75 + 0.5 * i), BLACK, "z- z+") for i in range(4)]
        p = kit.panel(G.id("bar"), "rail", "railing", F(0, -1.6, top + 0.42), turn, 0, (half * 2 + 0.66, 0.6, 0.14), 1, supports=p.name, need=0.1, health=500); m = p.mesh(F(0, -1.6, top)); m.box((-half - 0.33, -0.06, 0.6), (half + 0.33, 0.06, 0.74), YELLOW)
        m.tube((-half + 0.15, 0, 0.09), (half - 0.15, 0, 0.09), 0.085, YELLOW, 8); n = round(half * 2 / 0.6)
        for i in range(n):
            if i % 2: u = -half + 0.15 + (2 * half - 0.3) * i / n; m.tube((u, 0, 0.09), (u + (2 * half - 0.3) / n, 0, 0.09), 0.088, RED, 8, caps=False)
        for u in (-half + 0.6, 0, half - 0.6): m.beam((u, 0, 0.17), (u, 0, 0.6), 0.015, 0.015, GALV, up=(1, 0, 0), caps=False)
        board(m, (0, -0.02, 0.2), 2.6, 0.34, (1, 0, 0), (0, -1, 0), YELLOW, [("CLEARANCE 2.2 M  7 FT 2", 0.16, 0.09)], BLACK, 0.03)
    if not island: return
    # The island: a kerb a wheel can climb, the ticket machine, a post and an arm for each lane.
    a, b = F(-0.45, 0.5), F(0.45, 4.9); x0, x1, y0, y1 = min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]), max(a[1], b[1]); p = kit.slab(G.id("island"), x0, y0, x1, y1, Z + 0.15, 0.15, "slab", max(k, 1), "concrete#aaa496@0.3", None, edge=YELLOW, inside=False, supports=q.name, need=0.4)
    for v, lane in ((1.35, 0), (3.2, 1)):
        s = -1 if lane == 0 else 1; e = kit.panel(G.id("ticket"), "parapet", "metalSheet", F(0, v, Z + 0.8), turn, 0, (0.34, 1.3, 0.44), max(k, 1), supports=q.name, need=0.4, health=200); m = e.mesh(F(0, v, Z + 0.15)); m.box((-0.17, -0.22, 0), (0.17, 0.22, 1.3), G.colour, "z-"); m.box((s * 0.17, -0.12, 0.85), (s * 0.185, 0.12, 1.1), "paint#16201f@0.1"); m.box((s * 0.17, -0.06, 0.7), (s * 0.19, 0.06, 0.74), WHITE)
        o = kit.panel(G.id("gate"), "parapet", "metalSheet", F(0, v + 0.85, Z + 0.72), turn, 0, (0.36, 1.14, 0.36), max(k, 1), supports=q.name, need=0.4, health=200); m = o.mesh(F(0, v + 0.85, Z + 0.15)); m.box((-0.18, -0.18, 0), (0.18, 0.18, 1.0), YELLOW, "z-"); m.box((-0.2, -0.2, 1.0), (0.2, 0.2, 1.14), IRON)
        if arm[lane]: m.beam((s * 0.1, -0.24, 0.95), (s * 0.45, -0.24, 0.95 + 1.35), 0.05, 0.1, WHITE); [m.beam((s * (0.1 + 0.35 * t), -0.243, 0.95 + 1.35 * t), (s * (0.1 + 0.35 * (t + 0.1)), -0.243, 0.95 + 1.35 * (t + 0.1)), 0.052, 0.102, RED, caps=False) for t in (0.2, 0.45, 0.7)]
        else: m.beam((s * 0.1, -0.24, 0.92), (s * 0.55, -0.24, 0.98), 0.05, 0.1, WHITE); m.beam((s * 0.55, -0.24, 0.98), (s * 0.62, -0.28, 0.93), 0.03, 0.06, "lumber#c9ae83@0.2"); m.beam((s * 1.2, 0.35, 0.0 - 0.1), (s * 3.0, 0.9, 0.0 - 0.1), 0.1, 0.05, WHITE)  # broken off; the rest lies in the lane
    for u, v in ((0.0, 0.72), (0.0, 4.68)):
        p = kit.panel(G.id("bollard"), "column", "steelColumn", F(u, v, Z + 0.65), turn, 0, (0.18, 1.0, 0.18), max(k, 1), supports=q.name, need=0.4, health=700); m = p.mesh(F(u, v, Z + 0.15)); m.tube((0, 0, 0), (0, 0, 0.95), 0.09, YELLOW, 9); m.tube((0, 0, 0.95), (0, 0, 1.0), 0.09, YELLOW, 9, 0.03); m.tube((0, 0, 0.6), (0, 0, 0.72), 0.093, WHITE, 9, caps=False)


def lettering(run, at, z, words, high, material=WHITE, fit=None):
    """Raised letters on a band of outer wall (what G.spandrel returned). `at`: metres along it."""
    f, made = run; p, m, s0, s1 = min(made, key=lambda q: abs((q[2] + q[3]) / 2 - at)); m.text(words, (min(max(at, s0 + (fit or 1) / 2), s1 - (fit or 1) / 2), 0, z), high, material, 0.05, right=(-1, 0, 0), fit=fit)


def distant(G, outline, houses, skin, low, roof=TILE, extra=None):
    """The car park from more than 300 metres: bands of wall, dark between them, the top deck, the stair houses. `outline(k)` gives the ring of deck k, anticlockwise."""
    def shape(m):
        for k in range(len(G.Z)):
            ring, z = outline(k), G.Z[k]
            if not ring: continue
            for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
                n = (by - ay, ax - bx, 0); lo, hi = (low if k == 0 or not outline(k - 1) else z - SLAB - BEAM), z + 1.07; m.quad((ax, ay, lo), (bx, by, lo), (bx, by, hi), (ax, ay, hi), skin, n)
                if k + 1 < len(G.Z): l = math.hypot(*n[:2]); i = (-n[0] / l * 0.6, -n[1] / l * 0.6); m.quad((ax + i[0], ay + i[1], hi - 0.1), (bx + i[0], by + i[1], hi - 0.1), (bx + i[0], by + i[1], G.Z[k + 1] - 0.6), (ax + i[0], ay + i[1], G.Z[k + 1] - 0.6), "concrete#4a4843@0.4", n)
            m.face([(x, y, z + (0 if k + 1 == len(G.Z) else 1.0)) for x, y in ring], FLOOR if k + 1 == len(G.Z) else skin, (0, 0, 1))
        for h in houses:
            t = h.th; c = [h.F(u, v) for u, v in ((-t, -0.2), (h.w + t, -0.2), (h.w + t, h.d + t), (-t, h.d + t))]; top = G.Z[h.last] + h.roof; mid = (sum(p[0] for p in c) / 4, sum(p[1] for p in c) / 4)
            for a, b in zip(c, c[1:] + c[:1]):
                n = ((a[0] + b[0]) / 2 - mid[0], (a[1] + b[1]) / 2 - mid[1], 0); m.quad((*a, low), (*b, low), (*b, top), (*a, top), h.face, n)
            for q in h.faces: m.face(q, roof, (0, 0, 1))
        if extra: extra(m)
    G.kit.far.append(shape)


def common_places(G, houses, entries):
    K = G.kit
    for h in houses: K.place("Stairs", h.name, (*h.F(h.door, -1.5), G.Z[h.first]), f"level {h.first + 1} to {h.last + 1}, door on each")
    for h in houses:
        for i, r in enumerate(h.lifts): K.place("Lifts", f"{h.name} {i + 1}", (*h.F((r[0] + r[2]) / 2, r[1] - 0.9), G.Z[h.first]), "does not run" + (f"; stopped between two floors, doors open on level {h.open_lift[1] + 1}" if h.open_lift and h.open_lift[0] == i else ""))
    for name, p in entries: K.place("Ways in", name, p, "height bar 2.2 m, ticket machine, one arm up and one broken off")
    for k, x0, x1, prof in G.runs: K.place("Ramps", f"level {k + 1} to {k + 2}", ((x0 + x1) / 2, prof[0][0], prof[0][1]), f"{100 * abs(prof[-1][1] - prof[0][1]) / abs(prof[-1][0] - prof[0][0]):.1f} %, {x1 - x0:.0f} m wide")
