"""A round ramp: turn upon turn on two rings of round columns, level where it meets the decks.

The angle runs clockwise seen from above and is 0 in the west, where the decks are. From -36 to 36 degrees the ramp is level with a deck; between, one turn climbs one storey in 16 stretches of 18 degrees.
Each stretch is two triangles, so that neighbours meet without a step. `turn` t runs from deck t up to deck t+1; the columns `t` carry turn t and, at 0 degrees, deck t.
"""
from core import *  # noqa: F401,F403

STEP, LEVEL = 18, 36
LAMP, WHITE_, YELLOW_ = "#ffe9c6", "paint#d8d5c9@0.3", "paint#e0a92c@0.3"


class Helix:
    def __init__(self, G, cx, cy, inner, outer, edge, joins):
        """`edge`: the x of the decks' edge where the level part begins; `joins`: columns of the grid that carry the outer corners of the level parts."""
        self.G, self.cx, self.cy, self.ri, self.ro, self.edge, self.joins = G, cx, cy, inner, outer, edge, joins; self.turns = len(G.Z) - 1; self.posts, self.tops, self.flats, self.bodies = {}, {}, {}, {}

    def at(self, r, a): a = math.radians(a); return (self.cx - r * math.cos(a), self.cy + r * math.sin(a))

    def z(self, t, a):
        """Height of turn t at an angle from -36 (level t) to 396 (level t+1)."""
        Z = self.G.Z; return Z[t] if a <= LEVEL else Z[min(t + 1, len(Z) - 1)] if a >= 360 - LEVEL else Z[t] + (Z[t + 1] - Z[t]) * (a - LEVEL) / (360 - 2 * LEVEL)

    def rim(self, a):
        """The outer corner at an angle; beside the decks it lies on their straight edge."""
        b = (a + 180) % 360 - 180; return self.at(self.ro, a) if abs(b) > LEVEL + 0.1 else (self.edge, self.cy + self.ro * math.sin(math.radians(b)))

    def post(self, t, a, s):
        """What stands under turn t at a multiple of 36 degrees, on the inner or the outer ring. Beside the decks the outer ring is their own columns."""
        if s == "o" and a in (36, 324): j = self.joins[1 if a == 36 else 0]; return min(self.G.carry[t - 1 if a == 36 else t], key=lambda q: math.dist(q[:2], j))[2]
        return self.posts[t, a, s]

    def build(self, over=FLOOR, skirt=2.1):
        G = self.G; Z = G.Z; ring = [(a, r, s) for a in range(36, 360, 36) for r, s in ((self.ri - 0.35, "i"), (self.ro + 0.35, "o")) if s == "i" or 36 < a < 324] + [(0, self.ri - 0.35, "i")]
        for a, r, s in ring:
            x, y = self.at(r, a); below = G.footing(0, x, y, (1.0, 1.0)); G.carry[-1].pop()
            for t in range(0 if a else 1, self.turns if a else self.turns + 1):
                lo = Z[0] if t == 0 or (t == 1 and not a) else self.z(t - 1, a) - 0.12; hi = (self.z(t, a) if a else Z[t]) - 0.12
                if hi - lo < 0.4: self.posts[t, a, s] = below; continue
                n = G.id(f"h{t}"); p = G.kit.panel(n, "column", "concrete", (x, y, (lo + hi) / 2), 0, 0, (0.56, hi - lo, 0.56), t, supports=below); self.posts[t, a, s] = below = n; self.bodies[t, a, s] = p; m = p.mesh((x, y, 0)); m.tube((0, 0, lo), (0, 0, hi), 0.29, EDGE, 12, caps=False)
                m.tube((0, 0, max(lo, (self.z(t - 1, a) if t and a else Z[max(0, t - 1)]) + 0.86) + 0.02), (0, 0, lo + 1.75), 0.293, G.colour, 12, caps=False)
        for t in range(self.turns):
            for a in range(LEVEL, 360 - LEVEL, STEP): self._stretch(t, a, over, skirt)
        for k in range(1, len(Z)):
            for a in range(-LEVEL, LEVEL, STEP): self._level(k, a, over)
        return self

    def _tri(self, name, pts, storey, held, over):
        """One triangle, its collision a finger wider than what is seen."""
        G = self.G; n = unit(newell(list(pts))); n = n if n[2] > 0 else mul(n, -1); s = [math.dist(pts[1][:2], pts[2][:2]), math.dist(pts[2][:2], pts[0][:2]), math.dist(pts[0][:2], pts[1][:2])]; c = [sum(w * p[i] for w, p in zip(s, pts)) / sum(s) for i in (0, 1)]; area = abs((pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1])) / 2
        f = 1 + 0.012 / (2 * area / sum(s)); flat = lambda x, y: pts[0][2] - (n[0] * (x - pts[0][0]) + n[1] * (y - pts[0][1])) / n[2]; wide = [(x, y, flat(x, y)) for x, y in ((c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f) for p in pts)]
        p = G.tilted(G.id(name), wide, SLAB, "slab", storey, supports=",".join(dict.fromkeys(held)), need=0.6 if len(set(held)) > 2 else 0.5); m = Sloped(p, False); m.face(pts, over, (0, 0, 1)); Sloped(p, False).face([(x, y, z - SLAB) for x, y, z in pts], UNDER, (0, 0, -1)); self.tops.setdefault(p.name, (m, flat)); return p, m

    def _stretch(self, t, a, over, skirt):
        G = self.G; b = a + STEP; za, zb = self.z(t, a), self.z(t, b); A, B, C, D = (*self.at(self.ri, a), za), (*self.rim(a), za), (*self.rim(b), zb), (*self.at(self.ri, b), zb); lo, hi = max(36, a // 36 * 36), min(324, (a // 36 + 1) * 36); held = [self.post(t, v, s) for v in (lo, hi) for s in "io"]
        p, m = self._tri(f"t{t}", (A, B, C), t, held, over); q, n = self._tri(f"t{t}", (A, C, D), t, held, over); self.flats[t, a] = ((p, m), (q, n))
        for e, f, own, out in ((B, C, p, 1), (D, A, q, -1)):  # the guards, and under them the edge beams; where the ramp lies low they go down to the floor
            rise = lambda s, e=e, f=f: e[2] + (f[2] - e[2]) * s / math.dist(e[:2], f[:2]); down = t == 0 and min(za, zb) - G.Z[0] < skirt
            G.wall(f"q{t}", e[:2], f[:2], (lambda s: G.Z[0] - 0.05) if down else (lambda s, rise=rise: rise(s) - SLAB - 0.22), lambda s, rise=rise: rise(s) + 0.88, t, EDGE, EDGE, 0.18, own.name, 99)
        mid = lambda v, r, h: (*self.at(r, v), self.z(t, v) + h)
        # Sloping stripes and the line between the lanes lie on both triangles; each is cut along the diagonal by drawing it on the one that is higher there.
        if a % 36 == 0: self.line(t, a + 5, a + 13, (self.ri + self.ro) / 2, 0.06, YELLOW_)
        for r in (self.ri + 0.42, self.ro - 0.42): self.line(t, a, b, r, 0.05, WHITE_)

    def height(self, t, x, y):
        """The surface itself (the triangles), not the ideal screw."""
        a = math.degrees(math.atan2(y - self.cy, self.cx - x)) % 360
        if a <= LEVEL or a >= 360 - LEVEL: return self.z(t, a), None
        g = min(int(a // STEP) * STEP, 360 - LEVEL - STEP); A, B, C = self.at(self.ri, g), self.rim(g), self.rim(g + STEP); side = (C[0] - A[0]) * (y - A[1]) - (C[1] - A[1]) * (x - A[0]); sb = (C[0] - A[0]) * (B[1] - A[1]) - (C[1] - A[1]) * (B[0] - A[0]); p, m = self.flats[t, g][0 if side * sb >= 0 else 1]; return self.tops[p.name][1](x, y), m

    def strip(self, t, pts, material, lift=0.012):
        """A painted band given by pairs of points across it; every piece lies on the triangle under its middle."""
        for (p, q), (r, s) in zip(pts, pts[1:]):
            c = [(p[i] + q[i] + r[i] + s[i]) / 4 for i in (0, 1)]; z, m = self.height(t, *c)
            if m is None: continue
            f = next(self.tops[n][1] for n in self.tops if self.tops[n][0] is m); m.face([(x, y, f(x, y) + lift) for x, y in (p, q, s, r)], material, (0, 0, 1))

    def line(self, t, a, b, r, half, material, lift=0.012, n=None):
        n = n or max(2, round((b - a) / 3)); self.strip(t, [(self.at(r - half, a + (b - a) * i / n), self.at(r + half, a + (b - a) * i / n)) for i in range(n + 1)], material, lift)

    def _level(self, k, a, over):
        G = self.G; b = a + STEP; z = G.Z[k]; A, B, C, D = (*self.at(self.ri, a), z), (*self.rim(a), z), (*self.rim(b), z), (*self.at(self.ri, b), z); c = [A, B, C, D]; south, top = a < 0, k == self.turns; j = self.joins[0 if south else 1]
        held = [self.posts[k, 0, "i"], min(G.carry[k - 1], key=lambda q: math.dist(q[:2], j))[2]] + ([self.posts[k - 1, 324, "i"]] if south else [] if top else [self.posts[k, 36, "i"]])
        m0 = [sum(q[i] for q in c) / 4 for i in (0, 1)]; wide = [(m0[0] + (x - m0[0]) * 1.012, m0[1] + (y - m0[1]) * 1.012, z) for x, y, _ in c]
        p = G.tilted(G.id(f"l{k}"), wide, SLAB, "slab", k, supports=",".join(dict.fromkeys(held)), need=0.6 if len(set(held)) > 2 else 0.5); m = Sloped(p, False); m.face(c, over, (0, 0, 1)); m.face([(x, y, z - SLAB) for x, y, z in c], UNDER, (0, 0, -1))
        lo, hi = (max(A[1], B[1]), min(C[1], D[1])); G.decks[k].append(Piece(p, (self.edge, lo, min(A[0], D[0]), hi) if hi > lo else (self.edge, B[1], self.edge + 0.01, C[1]), lambda x, y: z, k)); G.wall(f"q{k}", D[:2], A[:2], z - SLAB - 0.22, z + 0.88, k, EDGE, EDGE, 0.18, p.name, 99)
        if top and b == LEVEL: G.wall(f"q{k}", C[:2], D[:2], z - SLAB - 0.22, z + 1.0, k, EDGE, EDGE, 0.2, p.name, 99)

    def route(self, r, t0, t1, step=9):
        """Points for a driver from deck t0 to deck t1 at radius r."""
        return [(*self.at(r, a), self.z(t, a)) for t in range(t0, t1) for a in range(step, 361 if t == t1 - 1 else 360, step)]

    def chase(self, r, last=0):
        """What has to go for the ramp to fall in behind a truck on its way down: for each pair of columns their middle and the point of the road above them. Those shared with the decks stay, so the decks do too."""
        out = []
        for t in range(self.turns, last - 1, -1):
            for a in range(324, -1, -36):
                for s, q in (("i", self.ri - 0.35), ("o", self.ro + 0.35)):
                    if (t, a, s) not in self.posts or t == self.turns and a: continue
                    hi = (self.z(t, a) if t < self.turns else self.G.Z[t]) - 0.12; lo = self.G.Z[0] if t == 0 else (self.z(t - 1, a) if a else self.G.Z[t - 1]) - 0.12
                    if hi - lo > 0.4: out.append([*self.at(q, a), (lo + hi) / 2, *self.at(r, a), self.G.Z[t] if t == self.turns else self.z(t, a)])
        return [[round(v, 3) for v in q] for q in out]

    def lamps(self, circuit, angles=(72, 180, 288), dead=(), candela=850):
        """Round lamps on the inner columns, one over each stretch of road."""
        G = self.G
        for t in range(1, self.turns):
            for a in angles:
                p = self.bodies.get((t, a, "i"))
                if not p: continue
                x, y = self.at(self.ri - 0.35, a); z = self.z(t - 1, a) + 2.25; u, v = self.at(1, a); u, v = self.cx - u, self.cy - v; u, v = -u, -v; m = p.mesh((x, y, 0)); lit = (t, a) not in dead; f = lambda d: (u * d, v * d, z)
                m.tube(f(0.27), f(0.36), 0.17, "paint#5f6462@0.3", 10); m.tube(f(0.36), f(0.4), 0.14, "paint#fff3dc@0!0.75" if lit else "paint#8d8a7c@0.2", 10)
                if lit: G.kit.light((x + u * 0.75, y + v * 0.75, z), LAMP, candela, 11, circuit)

    def arrow(self, t, a, r, up=True, long=11):
        d = 1 if up else -1; w = [(0, 0.07), (0.55, 0.07), (0.551, 0.28), (1.0, 0.01)]; self.strip(t, [(self.at(r - h, a + d * long * u), self.at(r + h, a + d * long * u)) for u, h in w], WHITE_)
