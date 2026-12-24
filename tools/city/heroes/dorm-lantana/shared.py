# What the three halls share: corridors with rooms on both sides, pairs of rooms round one bath, stairs, roofs, stoops.
# Runs inside a model.py after landmark-joann/common.py. The model gives h, kit, b, s, L, LV, TOP and the colours below it names.
#
# A wing is a corridor along u with a side frame for each side of it, so that a room only knows one drawing: u along the
# corridor, v from its middle (0) to the outer wall. The plan of a side is a string, one letter for each bay of 3.5 m:
#   x a closed room   PP two open rooms with a bath between them   BB the big bathroom   LL a lounge, open to the corridor
#   D a passage to an outer door   S a stair   W the laundry (any length)   - wall only, nothing behind it   . no wall at all
PITCH, HALF, TW = 3.5, 0.9, 0.16; VC = HALF + TW / 2  # the corridor is 1.8 m wide between its walls
DOORW, DOORH = 1.1, 2.12


class Dorm(Plain):
    """Flush doors in thin steel frames."""

    def _door(self, p, m, q, z0, t, L_, storey, name, i, centre):
        leaf = q.get("leaf"); super()._door(p, m, {**q, "leaf": "open" if leaf == "open" else None}, z0, t, L_, storey, name, i, centre)
        if leaf != "shut": return
        w2, h2 = q["wide"] / 2, q["high"] / 2; d = kit.panel(f"{name}.{i}d", "door", q.get("build", "woodDoor"), (*centre, z0 + h2), p.yaw, 0, (q["wide"], q["high"], 0.05), storey); k = d.mesh(None, True); col = q.get("door", L_.door)
        k.box((-w2 + 0.005, -0.03, -h2 + 0.01), (w2 - 0.005, 0.03, h2 - 0.005), col, "z- z+ x- x+"); side = q.get("tag", -1)
        k.box((w2 - 0.14, -0.075, -0.09), (w2 - 0.05, 0.075, -0.05), "steel#a9adb0@0.1", "x+"); k.upright([(-0.06, 0.42), (0.06, 0.42), (0.06, 0.5), (-0.06, 0.5)], 0.034 * side, "paint#26282a@0.1", side)
        n = q.get("paper", 0)  # what the people who live there have stuck on it
        for j in range(n): r = random.Random(n * 91 + j * 7 + i + int(centre[0] * 10)); x, z, a, e = r.uniform(-0.32, 0.1), r.uniform(-0.05, 0.32), r.uniform(0.12, 0.24), r.uniform(0.1, 0.22); k.upright([(x, z), (x + a, z + r.uniform(-0.02, 0.02)), (x + a, z + e), (x, z + e)], (0.034 + 0.002 * j) * side, r.choice(HUE), side)
HUE = ("paint#c0453a@0.1", "paint#e0b23e@0.1", "paint#2f6f8f@0.1", "paint#5a8f5a@0.1", "paint#e9e4d6@0.1", "paint#7d4a86@0.1", "paint#e08a4a@0.1", "paint#d98aa0@0.1", "paint#8fc0c4@0.1")


def Pt(name, F, a, z, k, doors=(), look=None, dado=(False, False), thick=TW, top=None, **more):
    """A wall between rooms, in the axes of a frame."""
    return b.partition(name, F(*a), F(*z), L[k], top or LV[k + 1] - 0.3, k, doors, thick=thick, looks=look or LOOK, dado=dado, **{"build": "block", "step": 5.8, "plain": True, **more})
def D_(at, leaf="open", **k_): return {"at": at, "wide": DOORW, "high": DOORH, "leaf": leaf, "casing": 0.05, **k_}
def O_(at, w=1.3, high=2.2): return {"at": at, "wide": w, "high": high, "leaf": None, "casing": 0.05}


UNITS = []  # what is behind each door: (kind, wing, storey, frame of the side, u of its near edge, width, number)
class Wing:
    def __init__(self, tag, F, n, depth, plans, bed=3.0, ends=(False, False), fire=()):
        """`depth` is from the middle of the corridor to the inner face of the outer wall on (left, right)."""
        self.tag, self.F, self.n, self.depth, self.plans, self.bed, self.ends = tag, F, n, depth, plans, bed, ends; self.long = n * PITCH
        self.sides = (F, lab.Frame(*F(self.long, 0), F.angle + math.pi)); self.fire = fire

    def build(self):
        for k, plan in self.plans.items():
            for sd in (0, 1): self.side(k, sd, plan[sd])
            for i, u in enumerate(self.fire): self.firedoor(f"{self.tag}{k}f{i}", u, k)

    def side(self, k, sd, plan):
        S, D = self.sides[sd], self.depth[sd]; T = f"{self.tag}{k}{'ab'[sd]}"; doors, i, cuts, gaps = [], 0, set(), []
        assert len(plan) == self.n, (T, len(plan), self.n)
        while i < self.n:
            c = plan[i]; e = i + 1
            if c in "PBLW":
                e = i + 2 if c != "W" else next((j for j in range(i, self.n) if plan[j] != "W"), self.n)
            u0, w = i * PITCH, (e - i) * PITCH; num = next(q[8] for q in UNITS if q[1] is self and q[2] == k and q[7] == sd and q[4] == u0); cuts |= {i, e}
            if c == "x": doors.append(D_(u0 + 0.95 if i % 2 == 0 else u0 + 2.55, "shut", paper=(num * 7 % 5) * (num % 3 == 0)))
            elif c == "P": doors += [D_(u0 + 0.76, hinge=0, swing=1), D_(u0 + w - 0.76, hinge=1, swing=1)]
            elif c == "B": doors += [D_(u0 + 0.8, door=TEAL, swing=1, hinge=0), D_(u0 + w - 0.8, door=TEAL, swing=1, hinge=1)]
            elif c == "L": doors.append(O_(u0 + w / 2, 3.0, 2.3))
            elif c == "S": doors.append(O_(u0 + w / 2, 2.4, 2.3))
            elif c == "D": doors.append(O_(u0 + w / 2, 1.7, 2.3))
            elif c == "W": doors += [O_(u0 + 1.3, 1.4), O_(u0 + w - 1.3, 1.4)]
            elif c == ".": gaps.append((u0, u0 + w))
            i = e
        # The wall along the corridor, painted to the hip on that side.
        at, j = 0.0, 0
        for g0, g1 in [*gaps, (self.long, self.long)]:
            if g0 - at > 0.05: Pt(f"{T}c{j}", S, (at, VC), (g0, VC), k, [{**q, "at": q["at"] - at} for q in doors if at < q["at"] < g0], CORR[k], (False, True), step=3.6); j += 1
            at = g1
        for i in sorted(cuts):
            if 0 < i < self.n and plan[i - 1] == plan[i] == "." or (i == 0 and not self.ends[sd]) or (i == self.n and not self.ends[1 - sd]): continue
            Pt(f"{T}d{i}", S, (i * PITCH, VC + TW / 2), (i * PITCH, D), k)
        for c, w_, k_, S_, u0, w, D_i, sd_, num in UNITS:
            if w_ is not self or k_ != k or sd_ != sd: continue
            if c == "P": self.pair(f"{T}p{num}", S, u0, D, k)
            elif c == "S": self.stair(S, u0, k)
    def pair(self, T, S, u0, D, k):
        """Two bedrooms at the window. Behind them, toward the corridor, a lobby each, closets that open to the bedroom, and one bath with a door to both."""
        c, v0, v1 = u0 + PITCH, VC + TW / 2, D - self.bed; bv = v1 - 0.66
        Pt(f"{T}m", S, (c, v1 - 0.02), (c, D), k)
        for o, t in ((-1, "l"), (1, "r")):
            q = (c + o * 2.06, v0), (c + o * 2.06, v1)
            Pt(f"{T}{t}", S, *q, k, [D_((v0 + bv) / 2 - v0, door=TEAL, swing=o * (1 if bv - v0 > 1.5 else 1), hinge=1)] if bv - v0 > 1.3 else ())
        if bv - v0 > 1.3: Pt(f"{T}b", S, (c - 1.98, bv), (c + 1.98, bv), k)
        Pt(f"{T}c", S, (c, bv + 0.08), (c, v1 - 0.1), k)
    def stair(self, S, u0, k):
        if k < len(L) - 1 or self.tag in ROOFSTAIR: lab.switchback(h, f"st.{self.tag}.{k}", *stairframe(S, u0), L[k], LV[k + 1], k)
    def firedoor(self, name, u, k):
        """A pair of steel doors across the corridor, held open against its walls."""
        F = self.F; Pt(name, F, (u, HALF), (u, -HALF), k, [O_(HALF, 1.56, 2.14)], FIRE)
        m = b.on(*F(u, 0), L[k])
        for o in (-1, 1): F.box(m, (u + 0.1, o * 0.86 - 0.022, L[k] + 0.01), (u + 0.9, o * 0.86 + 0.022, L[k] + 2.1), FIREDOOR, "z-"); v = o * 0.835; [m.face([F(u + 0.62, v, L[k] + 1.1), F(u + 0.76, v, L[k] + 1.1), F(u + 0.76, v, L[k] + 1.8), F(u + 0.62, v, L[k] + 1.8)], "paint#1a1d1f@0.05", F.way(0, -o))]
    def cells(self, k, a, z):
        """The bays of this wing that lie on an outer wall from a to z, as metres along that wall, with their letters."""
        n = math.dist(a, z); d = ((z[0] - a[0]) / n, (z[1] - a[1]) / n); out = []
        for c, w_, k_, S, u0, w, D, sd, num in UNITS:
            if w_ is not self or k_ != k: continue
            for j in range(round(w / PITCH)):
                p, q = S(u0 + j * PITCH, D + 0.17), S(u0 + (j + 1) * PITCH, D + 0.17)
                if max(abs((r[0] - a[0]) * d[1] - (r[1] - a[1]) * d[0]) for r in (p, q)) > 0.9: continue
                t = sorted((r[0] - a[0]) * d[0] + (r[1] - a[1]) * d[1] for r in (p, q))
                if t[0] > -0.6 and t[1] < n + 0.6: out.append((max(t[0], 0.0), min(t[1], n), c, num, j))
        return sorted(out)


def stairframe(S, u0): return lab.Frame(*S(u0 + PITCH / 2, VC + 0.42), S.angle), 0.0, 0.0
def wells(wing, k):
    """Holes that the stairs of a wing need in floor k."""
    out = []
    for c, w_, k_, S, u0, *_ in UNITS:
        if c == "S" and w_ is wing and k_ == k - 1: F_, u, v = stairframe(S, u0); out.append(shaft(F_, u, v, L[k - 1], LV[k]))
    return out
def plan_units(wing):
    """Reads the letters before anything is built, so that floors and outer walls know them."""
    for k, plan in wing.plans.items():
        for sd in (0, 1):
            i = 0
            while i < wing.n:
                c = plan[sd][i]; e = i + 1 if c not in "PBLW" else i + 2 if c != "W" else next((j for j in range(i, wing.n) if plan[sd][j] != "W"), wing.n)
                UNITS.append((c, wing, k, wing.sides[sd], i * PITCH, (e - i) * PITCH, wing.depth[sd], sd, len(UNITS) + 1)); i = e


def rowof(n, cells_, pitch=4.4):
    """A storey of outer wall: given bays [(s0, s1, opening), ...], plain wall between."""
    out, at = [], 0.0
    for a, z, o in sorted(cells_, key=lambda q: q[0]):
        if a - at > 0.12: k = max(1, math.ceil((a - at) / pitch - 0.1)); out += [(at + (a - at) * i / k, at + (a - at) * (i + 1) / k, None) for i in range(k)]
        elif out and a - at > 1e-6: a = at
        out.append((a if out else (0.0 if a < 0.12 else a), z, {**o, "at": o.get("at_", (a + z) / 2)} if o else None)); at = z
    if n - at > 0.12: k = max(1, math.ceil((n - at) / pitch - 0.1)); out += [(at + (n - at) * i / k, at + (n - at) * (i + 1) / k, None) for i in range(k)]
    elif out: out[-1] = (out[-1][0], n, out[-1][2])
    return out


def stoop(F, u, v, z, wide=2.6, deep=1.5, set_=None, over=None, side=None, rail=True, run=0.3):
    """A landing before an outer door whose sill lies at z, and steps down to the ground. +v of the frame is the way out."""
    over, side = over or WALK, side or WALK; g = min(land(*F(u + o * wide / 2, v + deep)) for o in (-1, 0, 1)); c = F(u, v + deep / 2); drop = z - 0.02 - g
    s.pad(c[0] - wide / 2, c[1] - deep / 2, c[0] + wide / 2, c[1] + deep / 2, z - 0.02, max(0.5, drop + 0.4), over, side, turn=F.angle, cut=9)
    if drop < 0.22: return
    g2, long = g, 0.0
    for _ in range(4): n = max(2, math.ceil((z - 0.02 - g2) / 0.17)); long = max((n - 1) * run, (z - 0.02 - g2) / 0.62); g2 = land(*F(u, v + deep + long))
    if z - 0.02 - g2 > 0.2: s.steps(F(u, v + deep + long, g2), F(u, v + deep, z - 0.02), wide, n, over, side, deep=0.4)
    if rail and drop > 0.6: [s.pipe_rail(F(u + o * (wide / 2 - 0.05), v + 0.1, z), F(u + o * (wide / 2 - 0.05), v + deep, z)) for o in (-1, 1)]


def gable(name, F, long, half, z0, zr, out=0.55, ends=(0.4, 0.4), over=None, storey=None):
    """A low metal roof along u with its ridge over v = 0, standing seams, a gutter, and a boarded underside."""
    over = over or ROOFM; st = storey or len(L); sl = (zr - z0) / half; e = half + out; ze = z0 - out * sl
    def seams(p, cell):
        a, z = min(q[0] for q in cell), max(q[0] for q in cell); c, d = min(q[1] for q in cell), max(q[1] for q in cell); m = p.mesh(p.frame[0]); n = max(2, round((z - a) / 0.9))
        for i in range(n): x = a + (z - a) * (i + 0.5) / n; [m.quad((x - 0.02 * o, c, 0), (x - 0.02 * o, d, 0), (x, d, 0.05), (x, c, 0.05), over, (-o, 0, 0.4)) for o in (1, -1)]
    for t, o in (("a", 1), ("b", -1)):
        cs = [F(-ends[0], o * e, ze), F(long + ends[1], o * e, ze), F(long + ends[1], 0, zr), F(-ends[0], 0, zr)]
        for p in kit.slope(f"{name}.{t}", cs, "trussMetal", st, over, step=(4.6, half + 1.2), thickness=0.16, back=SOFFIT, each=seams):
            m = p.mesh(p.frame[0]); a, z = min(q[0] for q in p.cell), max(q[0] for q in p.cell); d = max(q[1] for q in p.cell); m.box((a, d - 0.02, -0.2), (z, d + 0.11, 0.0), GUTTER, "x- x+")
            m.quad((a, min(q[1] for q in p.cell), 0.03), (z, min(q[1] for q in p.cell), 0.03), (z, min(q[1] for q in p.cell) + 0.2, 0.055), (a, min(q[1] for q in p.cell) + 0.2, 0.055), over, (0, 0, 1))
def gable_end(name, a, z, z0, zr, mat, st):
    g = Facade(kit, name, a, z); return halls.gable_wall(kit, g, name, 0, g.length, z0, zr - 0.18, st, mat, thick=0.34, build="block", coping=None)


def house(name, x0, y0, x1, y1, z, top_, st, F=E, door_=None):
    """The head of a stair above a flat roof."""
    c = [F(x0, y0), F(x0, y1), F(x1, y1), F(x1, y0)]
    for i, (a, e) in enumerate(zip(c, c[1:] + c[:1])):
        g = Facade(kit, f"{name}{i}", a, e, 1, 1); n = g.length
        for j, (s0, s1, o) in enumerate(spots(n, [(door_[1], ajar(1.15, 2.2, solid=door_[2]))]) if door_ and door_[0] == i else row(n, 4.6, None)): p = sh.bay(g, 0, j, s0, s1, z, top_, o, False, top_, None, True, j == 0, False, z, None); p.props["storey"] = st
        for p in kit.panels[-6:]:
            if p.name.startswith(f"{name}{i}."): p.props["storey"] = st
    sheet(f"{name}.top", [F(x0 - 0.15, y0 - 0.15), F(x0 - 0.15, y1 + 0.15), F(x1 + 0.15, y1 + 0.15), F(x1 + 0.15, y0 - 0.15)], top_ + 0.2, 0.22, "steelDeck", st + 1, RED, SOFFIT, kind="roof", shown=True, edge=COPE)
