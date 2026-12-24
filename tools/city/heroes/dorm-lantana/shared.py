# What the three halls share: corridors with rooms on both sides, pairs of rooms round one bath, stairs, roofs, stoops.
# Runs inside a model.py after landmark-joann/common.py. The model gives h, kit, b, s, L, LV, TOP and the colours below it names.
#
# A wing is a corridor along u with a side frame for each side of it, so that a room only knows one drawing: u along the
# corridor, v from its middle (0) to the outer wall. The plan of a side is a string, one letter for each bay of 3.5 m:
#   x a closed room   PP two open rooms with a bath between them   BB the big bathroom   LL a lounge, open to the corridor
#   D a passage to an outer door   S a stair   H the head of a stair that goes no further   W the laundry (any length)   - wall only, nothing behind it   . no wall at all
PITCH, HALF, TW = 3.5, 0.9, 0.16; VC = HALF + TW / 2  # the corridor is 1.8 m wide between its walls
DOORW, DOORH = 1.1, 2.12; CLOSET = 0.8  # the closets are this deep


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
        self.sides = (F, lab.Frame(*F(self.long, 0), F.angle + math.pi)); self.fire, self.fires, self.gaps_ = fire, {}, {}

    def build(self):
        for k, plan in self.plans.items():
            for sd in (0, 1): self.side(k, sd, plan[sd])
            self.fires[k] = []
            for i, u in enumerate(self.fire):
                if self.plans[k][0][int(u // PITCH)] == ".": continue
                can = lambda u, sd: next((d for d in (1, -1) if all(e <= u + min(0.1 * d, 0.94 * d) or a >= u + max(0.1 * d, 0.94 * d) for a, e in self.spans(k, sd)) and all(e <= u - 0.1 or a >= u + 0.1 for a, e in self.spans(k, sd))), 0)
                u = min((q for q in (u + j * 0.05 * o for j in range(90) for o in (1, -1)) if can(q, 0) and can(q, 1)), key=lambda q: abs(q - u)); self.fires[k].append(u); self.firedoor(f"{self.tag}{k}f{i}", u, k, can(u, 0), can(u, 1))
    def spans(self, k, sd): return [(a - 0.04, e + 0.04) if sd == 0 else (self.long - e - 0.04, self.long - a + 0.04) for a, e in self.gaps_[k, sd]]
    def free(self, k, near, before, after, sides=(0, 1)):
        """The place along the corridor nearest to `near` where no door stands on these sides from u - before to u + after, measured on side 0."""
        spans = [q for sd in sides for q in self.spans(k, sd)]
        return min((u for u in (near + i * 0.05 * o for i in range(260) for o in (1, -1)) if 0.6 < u < self.long - 1.2 and all(e <= u - before or a >= u + after for a, e in spans)), key=lambda u: abs(u - near))

    def side(self, k, sd, plan):
        S, D = self.sides[sd], self.depth[sd]; T = f"{self.tag}{k}{'ab'[sd]}"; doors, i, cuts, gaps = [], 0, set(), []
        assert len(plan) == self.n, (T, len(plan), self.n)
        while i < self.n:
            c = plan[i]; e = i + 1
            if c in "PBLW":
                e = i + 2 if c != "W" else next((j for j in range(i, self.n) if plan[j] != "W"), self.n)
            u0, w = i * PITCH, (e - i) * PITCH; num = next(q[8] for q in UNITS if q[1] is self and q[2] == k and q[7] == sd and q[4] == u0); cuts |= {i, e}
            if c == "x": doors.append(D_(u0 + 0.95 if i % 2 == 0 else u0 + 2.55, "shut", paper=(num * 7 % 5) * (num % 3 == 0)))
            elif c == "P": doors += [D_(u0 + 0.72, hinge=0, swing=1), D_(u0 + w - 0.72, hinge=1, swing=1)]
            elif c == "B": doors += [D_(u0 + 0.8, door=TEAL, swing=1, hinge=0), D_(u0 + w - 0.8, door=TEAL, swing=1, hinge=1)]
            elif c == "L": doors.append(O_(u0 + w / 2, 3.0, 2.3))
            elif c in "SH": doors.append(O_(u0 + w / 2, 2.4, 2.3))
            elif c == "D": doors.append(O_(u0 + w / 2, 1.7, 2.3))
            elif c == "W": doors += [O_(u0 + 1.3, 1.4), O_(u0 + w - 1.3, 1.4)]
            elif c == ".": gaps.append((u0, u0 + w))
            i = e
        self.gaps_[k, sd] = [(q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2) for q in doors] + gaps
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
        c, v0, v1 = u0 + PITCH, VC + TW / 2, D - self.bed; bv = v1 - CLOSET
        if bv - v0 <= 1.3:  # no bath: a door joins the two rooms at the closets
            Pt(f"{T}m", S, (c, v0), (c, D), k, [D_(2.15 - v0, "open", swing=1 if u0 % (4 * PITCH) else -1, hinge=0)]); [Pt(f"{T}{t}", S, (c + o * 2.06, v0), (c + o * 2.06, v0 + (CLOSET if self.bed > 3.8 else 0.48)), k) for o, t in ((-1, "l"), (1, "r"))]; return
        Pt(f"{T}m", S, (c, v1 - 0.02), (c, D), k)
        for o, t in ((-1, "l"), (1, "r")):
            q = (c + o * 2.06, v0), (c + o * 2.06, bv + TW / 2)  # the closet beyond it is open on two sides: one steps round the bed there
            Pt(f"{T}{t}", S, *q, k, [D_(bv - 0.68 - v0, door=TEAL, swing=o * (1 if bv - v0 > 1.5 else 1), hinge=1)] if bv - v0 > 1.3 else ())
        if bv - v0 > 1.3: Pt(f"{T}b", S, (c - 1.98, bv), (c + 1.98, bv), k)
        Pt(f"{T}c", S, (c, bv + 0.08), (c, v1 - 0.1), k)
    def stair(self, S, u0, k):
        if k < len(L) - 1 or self.tag in ROOFSTAIR: lab.switchback(h, f"st.{self.tag}{'' if next(q for q in UNITS if q[0] == 'S' and q[1] is self and q[2] == k)[3:5] == (S, u0) else 'b'}.{k}", *stairframe(S, u0), L[k], LV[k + 1], k)
    def firedoor(self, name, u, k, left=1, right=1):
        """A pair of steel doors across the corridor, held open against its walls."""
        F = self.F; Pt(name, F, (u, HALF), (u, -HALF), k, [O_(HALF, 1.56, 2.14)], FIRE)
        m = b.on(*F(u, 0), L[k])
        for o, d in ((-1, right), (1, left)): x0, x1 = sorted((u + 0.1 * d, u + 0.9 * d)); y0, y1 = sorted((u + 0.62 * d, u + 0.76 * d)); F.box(m, (x0, o * 0.86 - 0.022, L[k] + 0.01), (x1, o * 0.86 + 0.022, L[k] + 2.1), FIREDOOR, "z-"); v = o * 0.835; m.face([F(y0, v, L[k] + 1.1), F(y1, v, L[k] + 1.1), F(y1, v, L[k] + 1.8), F(y0, v, L[k] + 1.8)], "paint#1a1d1f@0.05", F.way(0, -o))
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


def number(k, sd, u0, n): i = round(u0 / PITCH); return (k + 1) * 100 + (2 * i + 1 if sd == 0 else 2 * (n - 1 - i) + 2)  # odd on the left, even on the right, counted from the lobby
def wing_places(title, wing):
    """The rooms one can enter, with their numbers."""
    for c, w_, k, S, u0, w, D, sd, num in UNITS:
        if w_ is not wing: continue
        g, put = f"Level {k + 1}", lambda n, u, v, note="": kit.place(f"Level {k + 1}", n, S(u, v, L[k]), note); r = number(k, sd, u0, wing.n) + wing.hundred
        if c == "P": r2 = number(k, sd, u0 + PITCH, wing.n) + wing.hundred; put(f"Room {r}", u0 + PITCH / 2, D - 1.7, ROOMNOTE.get((wing.tag, k, sd, round(u0 / PITCH)), "")); put(f"Room {r2}", u0 + PITCH * 1.5, D - 1.7); D - wing.bed - CLOSET - VC > 1.4 and put(f"Bath between {r} and {r2}", u0 + PITCH, 1.75)
        elif c in "BLW": put(f"{ {'B': 'Bathroom', 'L': 'Lounge', 'W': 'Laundry'}[c]}, {title}", u0 + w / 2, {"B": 3.2}.get(c, 3.0))
        elif c == "S": put(f"Stair at the end of the {title}", u0 + w / 2, 0.0)
        elif c == "D": put(f"Side door, {title}", u0 + w / 2, D - 0.8)
    for k in wing.plans: kit.place(f"Level {k + 1}", f"Corridor, {title}", wing.F(wing.long / 2, 0, L[k]))


# ==== Outside things of the three halls.
def borrow(path, *names):
    """Takes single functions out of another building's file, without running the rest of it."""
    import ast
    tree = ast.parse(path.read_text()); tree.body = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in names]; assert len(tree.body) == len(names), names; exec(compile(tree, path.name, "exec"), globals())
borrow(JOANN / "outside.py", "roofmesh", "sleeper", "duct", "plant", "cowl", "leaves", "beds", "seat"); borrow(JOANN / "roof.py", "r_convex", "r_lay", "r_blot", "r_drain", "r_pads", "r_line")
GREYPIPE, DARKSTEEL, STONEW, SOFT = "steel#a9aaa6@0.35", "steel#4a4d50@0.3", "concrete#c2bbab@0.4", "stucco#c4ad87@0.35"; STEEL = "steel#8d9092@0.2"
LEAF = ("paint#7a5a34@0.3", "paint#8c6a3c@0.3", "paint#6a4a2c@0.3"); rr = random.Random(7); rnd_ = random.Random(2026)
LAP, PATCHES = "membrane#5b3832@0.6", ("membrane#7f564d@0.35", "membrane#5f3d37@0.4", "membrane#78503f@0.3"); MARK = {"damp": "membrane#5f3b34@0.8", "silt": "membrane#77504a@0.8", "dust": "membrane#775047@0.65"}
def laps(ring, z, every=2.4, along=0):
    """The welded laps of a flat roof."""
    a, e = min(q[along] for q in ring), max(q[along] for q in ring); x = a + every * 0.7; o = 1 - along; k = 0
    while x < e - 0.1:
        lo, hi = min(q[o] for q in ring), max(q[o] for q in ring); P = lambda u, v: (u, v) if along == 0 else (v, u); r_lay([P(x - 0.035, lo), P(x + 0.035, lo), P(x + 0.035, hi), P(x - 0.035, hi)], z, LAP, 0.014)
        if k % 2 == 0: y = lo + (hi - lo) * (0.2 + 0.6 * ((k * 7 % 11) / 11)); r_lay([P(x, y - 0.035), P(x + every, y - 0.035), P(x + every, y + 0.035), P(x, y + 0.035)], z, LAP, 0.014)
        x += every; k += 1
def patch(x, y, z, w, d, i): r_lay([(x - w / 2, y - d / 2), (x + w / 2, y - d / 2), (x + w / 2, y + d / 2), (x - w / 2, y + d / 2)], z, PATCHES[i % 3], 0.018)
def spout(f, at_, z0, z1, mat=None):
    """A downpipe on a wall from the gutter to the ground, kinked at its foot. It hangs on the panels it passes."""
    mat = mat or GUTTER; ps = [p for p in kit.panels if p.name.startswith(f.name + ".") and p.kind in ("wall",)] if hasattr(f, "name") else []
    for p in kit.panels:
        if p.kind != "wall" or not any(p.name.startswith(n_ + ".") and WALLS[n_] is f for n_ in WALLS): continue
        c = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; w, hh = p.props["size"][0] / 2, p.props["size"][1] / 2; lo, hi = max(z0, p.center[2] - hh), min(z1, p.center[2] + hh)
        if abs(c - at_) > w or hi - lo < 0.05: continue
        m = f.mesh(p); m.box((at_ - 0.05, 0.04, lo), (at_ + 0.05, 0.13, hi), mat, "z- z+ y-"); m.box((at_ - 0.08, 0.0, hi - 0.5), (at_ + 0.08, 0.14, hi - 0.45), mat, "y-") if hi - lo > 0.8 else None
def grille(f, at_, z, w=0.4, hh=0.3, mat="steel#8f918e@0.4", stain=True):
    """A louvred vent in a wall, with the streak it has left below it."""
    p = min((q for q in kit.panels if q.kind == "wall" and any(q.name.startswith(n_ + ".") and WALLS[n_] is f for n_ in WALLS)), key=lambda q: math.dist(q.center, (*f.point(at_)[:2], z))); m = f.mesh(p); m.box((at_ - w / 2, 0.0, z), (at_ + w / 2, 0.05, z + hh), mat, "y-")
    for i in range(3): m.quad((at_ - w / 2 + 0.03, 0.053, z + 0.04 + i * hh / 3.4), (at_ + w / 2 - 0.03, 0.053, z + 0.04 + i * hh / 3.4), (at_ + w / 2 - 0.03, 0.053, z + 0.08 + i * hh / 3.4), (at_ - w / 2 + 0.03, 0.053, z + 0.08 + i * hh / 3.4), "paint#1c1d1e@0.1", (0, 1, 0))
def doorlamp(G, z, circuit="walk", side=1.25):
    """A caged lamp beside an outer door. G stands in the door, +v out."""
    c = G(side, 0.0); p = min((q for q in kit.panels if q.kind == "wall"), key=lambda q: math.dist(q.center, (*G(side, -0.1), z))); m = p.mesh((0, 0, 0)); G.box(m, (side - 0.09, 0.0, z), (side + 0.09, 0.1, z + 0.26), "paint#2a2c2e@0.2", "y-"); G.box(m, (side - 0.06, 0.1, z + 0.03), (side + 0.06, 0.15, z + 0.23), "paint#fff0cf@0!1.0", "y-"); kit.light(G(side * 0.6, 0.9, z), "#ffe0ae", 420, 8, circuit)
def drift(points, n, wide=1.0):
    """Dead leaves along a line on the ground, on the nearest thing outside that has a mesh."""
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        for i in range(n):
            t = rr.random(); x, y = ax + (bx - ax) * t + rr.gauss(0, wide / 2), ay + (by - ay) * t + rr.gauss(0, wide / 2); leaves(x, y, x, y, 1, mesh=GROUND(x, y))
def farwalls(m, low_, mats, strips="paint#4d4f50@0.2"):
    """The walls with their rows of windows from more than 300 m."""
    def side(a, z, lo, hi, mat, off=0.0):
        l = math.dist(a, z); n = ((a[1] - z[1]) / l, (z[0] - a[0]) / l, 0); a, z = [(q[0] + n[0] * off, q[1] + n[1] * off) for q in (a, z)]; m.quad((*a, lo), (*z, lo), (*z, hi), (*a, hi), mat, n)
    for name, f in WALLS.items():
        ks = next(q[1] for q in sh.runs if q[0] is f); side(f.a, f.b, low_ if ks[0] == 0 else L[ks[0]] - 1.0, LV[ks[-1] + 1], mats)
        if f.length > 9:
            for k in ks: side(f.point(0.8)[:2], f.point(f.length - 0.8)[:2], L[k] + 1.0, L[k] + 2.3, strips, 0.06)
    return side
def fargable(m, F, long, half, z0, zr, wall_, out=0.55):
    sl = (zr - z0) / half; e, ze = half + out, z0 - out * sl
    for o in (1, -1): m.quad((*F(-0.4, o * e), ze), (*F(long + 0.4, o * e), ze), (*F(long + 0.4, 0), zr), (*F(-0.4, 0), zr), ROOFM, (*F.way(0, o * 0.3), 1) if len(F.way(0, 1)) == 2 else (F.way(0, o * 0.3)[0], F.way(0, o * 0.3)[1], 1))
    for u, d in ((0, -1), (long, 1)): m.face([(*F(u, -half), z0), (*F(u, half), z0), (*F(u, 0), zr)], wall_, F.way(d, 0))


# ---- Walks for quad-kit/walk.ts: the ways a player takes, checked with the game's own movement.
def climb(F, k0, k1):
    """Up a switchback from storey k0 to k1, and round its open edge on every storey."""
    out_ = []
    for k in range(k0, k1): r_ = (LV[k + 1] - L[k]) / 2 / math.tan(math.radians(34)); zm = (L[k] + LV[k + 1]) / 2; out_ += [(*F(-0.4, -0.95), L[k]), (*F(-0.76, -0.3), L[k]), (*F(-0.81, r_ + 0.8), zm), (*F(0.81, r_ + 0.8), zm), (*F(0.76, -0.3), LV[k + 1]), (*F(0.4, -0.95), LV[k + 1])]
    return out_
def walks(ways): (HERE / "walks.json").write_text(json.dumps({n_: [[round(float(v), 2) for v in p] for p in ps] for n_, ps in ways.items()}, indent=1) + "\n")
