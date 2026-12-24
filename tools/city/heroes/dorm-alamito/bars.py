# What Alamito and Cibolo share: a bent bar of two legs with a corridor in the middle, seven storeys, and a tower of two grey boxes
# with a stack of dark glass between them. Runs inside the model.py of each hall, which gives LEGS, T_, CORE and MID first.
RENDERS = ("stucco#dcdad4@0.25", "stucco#bcbcb9@0.25", "stucco#989996@0.25"); BASE_, PLINTH = "block#a3a29d@0.3", "block#84837f@0.35"; GREY = "stucco#7d7f80@0.25"
PINK, STRIP, CAP = "membrane#b4655c@0.3", "membrane#b7b2a9@0.3", "seamMetal#8f9294@0.2"
SASH, PANE, DARKPANE = "paint#1d1f21@0.1", "glass#4d5e69@0.6", "glass#27313a@0.6"; BLIND = "paint#dcdad2@0.1"
WALL, SKIRT, TRIM, DOOR, INSET = "paint#e4e2dc@0.06", "paint#55575a@0.1", "paint#6d6f72@0.05", "planks#b99a72@0.06", "paint#a88a63@0.06"
MAROON, BIRCH, WHITETOP = "paint#682630@0.06", "planks#cdb083@0.06", "granite#e9e7e1@0.03"
PLANK, CARPET, STREAK, TILE, CEIL = "woodFloor#8b7f71@0.12", "carpet#2b394b@0.2", "carpet#41566f@0.2", "tileFloor#b5b1a8@0.1", "ceilingTile#e2e0da@0.06"
CONC, WALK, KERB = "concrete#a7a298@0.3", "concrete#b3ab9e@0.35", "concrete#a19a8d@0.35"
halls.WHITEWALL = WALL
r = rooms.Rooms(h, WALL, SKIRT, TRIM, DOOR, INSET); R_ = rooms
L = [0.9, 5.1, 8.65, 12.2, 15.75, 19.3, 22.85]; TOP = 26.4; LV = L + [TOP]; HI = [z - 0.3 for z in LV[1:]]; PAR = 0.8; T = 0.36; C2 = 0.97; TT = 29.0
ground = json.loads((HERE / "ground.json").read_text())
def land(x, y):
    g, st, R = ground["rows"], ground["step"], ground["reach"]; u, v = (x + R) / st, (y + R) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v
def sunk(z, hh):
    """Middle and height of a thing on the lawn: its panel goes down to where the earth surely is."""
    lo = min(z, 0.5); return (z + hh + lo) / 2, z + hh - lo
def turned(F, u, v, a=0.0): return lab.Frame(*F(u, v), F.angle + a)
def by(F, u, v, way): return lab.Frame(*F(u, v), F.angle + {"u+": -math.pi / 2, "u-": math.pi / 2, "v+": 0.0, "v-": math.pi}[way])

# ---- Which floor is under a point? The legs are turned, so boxes round the panels are not enough.
def ring_of(p):
    o = p.props.get("outline"); c = p.center
    if o: return [(c[0] + o[i], c[1] + o[i + 1]) for i in range(0, len(o), 2)]
    w, d = p.props["size"][0] / 2, p.props["size"][2] / 2; return [(c[0] - w, c[1] - d), (c[0] + w, c[1] - d), (c[0] + w, c[1] + d), (c[0] - w, c[1] + d)]
def off_(ring, x, y):
    worst = -99.0
    for a, z in zip(ring, ring[1:] + ring[:1]): l = math.dist(a, z) or 1; worst = max(worst, ((z[1] - a[1]) * (x - a[0]) - (z[0] - a[0]) * (y - a[1])) / l)
    return worst
RINGS = {}
def find_(x, y, some):
    def far_(f):
        if id(f[5]) not in RINGS: q = ring_of(f[5]); RINGS[id(f[5])] = q if area2(q) > 0 else q[::-1]
        return off_(RINGS[id(f[5])], x, y)
    return min(some, key=far_)[5].mesh((0, 0, 0), True)
def on_(x, y, z): level = min(abs(f[4] - z) for f in b.floors); return find_(x, y, [f for f in b.floors if abs(f[4] - z) < level + 0.1])
def above_(x, y, z): level = min(f[4] for f in b.floors if f[4] > z + 1.5); return find_(x, y, [f for f in b.floors if abs(f[4] - level) < 0.1])
b.on, b.above = on_, above_


# ---- Windows and walls.
def glaze(m, arch, sill, y, cols, rows, frame, pane, door=False, blind=0.0, solid=None):
    if door or pane == "clear": return _glaze(m, arch, sill, y, cols, rows, frame, pane, door, blind, solid)
    c, w, top = arch.c, arch.half, arch.top(); f = 0.055; mid = sill + (top - sill) * 0.34; m.upright([(c - w, sill), (c + w, sill), (c + w, top), (c - w, top)], y - 0.05, frame); n = max(1, cols)
    for i in range(n):
        a, e = c - w + 2 * w * i / n, c - w + 2 * w * (i + 1) / n
        for z0, z1 in ((sill + f, mid - 0.02), (mid + 0.02, top - f)): m.upright([(a + f * 0.8, z0), (e - f * 0.8, z0), (e - f * 0.8, z1), (a + f * 0.8, z1)], y - 0.045, pane)
        for u0, z0, u1, z1 in ((a, sill, a + f, top), (e - f, sill, e, top)): m.upright([(u0, z0), (u1, z0), (u1, z1), (u0, z1)], y - 0.055, frame, -1)
    for z0, z1 in ((sill, sill + f), (top - f, top), (mid - 0.025, mid + 0.025)): m.upright([(c - w, z0), (c + w, z0), (c + w, z1), (c - w, z1)], y - 0.056, frame, -1)
    if blind:
        lo = top - (top - sill) * blind
        for o in (1, -1): m.upright([(c - w + f, lo), (c + w - f, lo), (c + w - f, top - f), (c - w + f, top - f)], y - 0.048 + 0.006 * o, BLIND, o)
_glaze, lab.glaze, halls.glaze = lab.glaze, glaze, glaze
def window(seed=0, **more): return {**dict(w=1.2, h=1.8, sill=0.85, cols=1, rows=2, frame=SASH, pane=PANE, deep=0.16, blind=(0, 0.3, 0, 0, 0.66, 0, 0.34, 0, 0.5, 0, 0)[(seed * 7 + 3) % 11]), **more}
def wide(w=2.8, h_=2.3, sill=0.35, pane="clear", cols=3): return dict(w=w, h=h_, sill=sill, cols=cols, rows=2, frame=SASH, pane=pane, deep=0.14)
def door(w=1.8, h_=2.5, **more): return {**dict(w=w, h=h_, door=True, cols=2 if w > 1.5 else 1, rows=1, frame=SASH, pane="clear", deep=0.18), **more}

sh = Shell(h, L, TOP, RENDERS[0], thick=T, build="studStucco"); FRONTS = []; DOORS_OUT = []
def wall(name, a, z, ks, bays, mitre=(1, 1), foot=None, paint=None, low=None, inside=True, last=True):
    """`bays(k, length)` gives (s0, s1, opening) for each storey; `paint(k, s)` its colour."""
    f = Facade(kit, name, a, z, *mitre); keep = sh.wall, sh.build; FRONTS.append((f, ks, foot, paint, bays))
    for n, k in enumerate(ks):
        lo, hi = LV[k], (LV + [TT])[k + 1]; row = bays(k, f.length); base = foot if n == 0 and foot is not None else lo; end = k == 6 and last or low is not None
        for i, (s0, s1, o) in enumerate(row):
            sh.wall = (paint or (lambda k, s: RENDERS[0]))(k, (s0 + s1) / 2); sh.build = "block" if k == 0 else "studStucco"
            p = sh.bay(f, k, i, s0, s1, lo, hi + (PAR if low is None else low) if end else hi, o, end, hi, CAP if end else None, inside, i == 0, i == len(row) - 1, base, PLINTH if k == 0 else None); m = f.mesh(p); e0, e1 = f.mitre0 if i == 0 else 0, f.mitre1 if i == len(row) - 1 else 0
            if k == 1 and not (o or {}).get("wall"): m.sweep([(0, lo - 0.1), (0.05, lo - 0.08), (0.05, lo + 0.04), (0, lo + 0.06)], s0, s1, CAP, e0, e1)
            if o and (o.get("door") or o.get("open")): DOORS_OUT.append((f, o["at"], o["w"], lo))
    sh.wall, sh.build = keep
    return f
def bend(p, q, n):
    """The mitre of a corner that is not square: half the turn, positive on an outside corner."""
    a = math.atan2(n[1] - q[1], n[0] - q[0]) - math.atan2(q[1] - p[1], q[0] - p[0]); return -math.tan(((a + math.pi) % (2 * math.pi) - math.pi) / 2)
def skin(p, q, k, mat, z0=0.0, z1=None):
    """Colour on the inner face of an outer wall that runs from p to q clockwise. Returns a frame that looks into the room and has its middle on it."""
    F = lab.Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, math.atan2(q[1] - p[1], q[0] - p[0]) + math.pi); w = math.dist(p, q) / 2; m = b.on(*F(0, T + 0.4), L[k]); G = turned(F, 0, T + 0.004); r.quadon(m, G, -w, L[k] + z0, w, z1 or HI[k], 0.0, mat); return G, m
def cut(n, step=4.6): c = max(1, math.ceil(n / step)); return [(n * i / c, n * (i + 1) / c, None) for i in range(c)]
def one_(n, o, room=0.3):
    """One opening in the middle of a short wall."""
    w = o["w"] / 2 + room; return [(0, n, {**o, "at": n / 2})] if n < 2 * w + 1.2 or n < 4.4 else [(0, n / 2 - w, None), (n / 2 - w, n / 2 + w, {**o, "at": n / 2}), (n / 2 + w, n, None)]


class Leg:
    """u runs from the bend outwards along the corridor, v to the left. The corridor reaches `ext` further on the long side."""
    def __init__(self, name, F, W, short, ext, notch, n, side, court, pre=(0.0, 0.0), shift=0):
        self.name, self.F, self.W, self.short, self.ext, self.notch, self.n, self.side, self.court, self.pre, self.shift = name, F, W, short, ext, notch, n, side, court, pre, shift
        self.long = short + ext; self.P = short / n; self.st = self.long - T - 0.05 - 1.52
    def H(self, s): return turned(self.F, 0, C2) if s > 0 else turned(self.F, self.long, -C2, math.pi)
    def U(self, s, i): return i * self.P if s > 0 else self.long - (i + 1) * self.P  # where module i begins in H(s)
    def L(self, s): return self.short if s == self.side else self.long
DEEP = lambda g: g.W / 2 - T - C2
def paintleg(g, s):
    """Blocks of white, light grey and mid grey, two or three windows wide and two or three storeys high."""
    def paint(k, at_):
        u = (g.L(s) if s < 0 else g.pre[0]) - at_ if s < 0 else at_ + g.pre[0]; i = int(max(u, 0) / g.P) + g.shift
        if k == 0: return BASE_
        band = 0 if k < 3 else 1 if k < 5 else 2; return RENDERS[int(("010020010200", "002001100102", "100100201000")[band][(i // 2 + (5 if s > 0 else 0)) % 12])]
    return paint
def legwall(g, s, ground, mitre=(1, 1), foot=None):
    """The long front of a leg. `ground(i)` gives the opening of module i on the lowest storey; -1 is the piece before the first module."""
    a, z = g.F(g.pre[0 if s > 0 else 1], s * g.W / 2), g.F(g.L(s), s * g.W / 2); u0 = g.pre[0 if s > 0 else 1]; full = g.L(s)
    def bays(k, n):
        last = g.n if s == g.side else g.n - 1; spots = [(i * g.P, (i + 1) * g.P, ground(i) if k == 0 else window(i * 3 + k * 5 + (s > 0) * 2 + g.shift)) for i in range(last)]
        if u0 < -0.3: spots.insert(0, (u0, 0.0, ground(-1) if k == 0 else wide(min(3.0, -u0 - 0.9), 2.0, 0.7, PANE, 2)))
        if s != g.side: e = spots[-1][1]; spots += [(e, g.long - 3.44, ground(g.n - 1) if k == 0 else window(k * 5 + 1)), (g.long - 3.44, g.long, None)]
        out = [(p - u0, q - u0, dict(o, at=(p + q) / 2 - u0) if o else None) for p, q, o in spots]
        return out if s > 0 else [(n - q, n - p, dict(o, at=n - o["at"]) if o else None) for p, q, o in out[::-1]]
    if s < 0: a, z = z, a
    f = wall(f"{g.name}{'l' if s > 0 else 'r'}", a, z, range(7), bays, mitre, foot, paintleg(g, s)); return f
def endwalls(g, foot, dooring=True):
    """The far end: two steps in the wall, a door on the ground at the end of the corridor and a window over it on every floor."""
    sg = g.side; q = [(g.long, -sg * g.W / 2), (g.long, sg * (g.W / 2 - g.notch)), (g.short, sg * (g.W / 2 - g.notch)), (g.short, sg * g.W / 2)]
    def last_(k, n):  # the corridor's own window stands where the corridor is, not in the middle of the wall
        c = g.W / 2; o = door(1.7) if k == 0 and dooring else window(k, w=1.5, blind=0); e = o["w"] / 2 + 0.3; row = [(0, c - e, None), (c - e, c + e, {**o, "at": c}), (c + e, n, None)]; row = [r_ for r_ in row if r_[1] - r_[0] > 0.05]
        return row
    for i, (p, w_) in enumerate(zip(q, q[1:])):
        if sg > 0: p, w_ = w_, p  # clockwise either way
        bays = last_ if i == 0 else (lambda k, n: cut(n)) if i == 1 else (lambda k, n: one_(n, window(k + 2)) if k else cut(n))
        if sg > 0 and i == 0: bays = lambda k, n: [(n - y, n - x, dict(o_, at=n - o_["at"]) if o_ else None) for x, y, o_ in last_(k, n)[::-1]]
        mit = {0: (1, 1), 1: (1, -1), 2: (-1, 1)}[i]; mit = mit[::-1] if sg > 0 else mit
        wall(f"{g.name}e{i}", g.F(*p), g.F(*w_), range(7), bays, mit, foot, lambda k, s: BASE_ if k == 0 else RENDERS[2 if i != 2 else 0])


# ---- Floors, in the axes of a frame.
def sheet(F, name, ring, z, k, over, under=CEIL, holes=(), thick=0.3, step=7.0, kind="floor", shown=False, build="slab", supports=None):
    made = []
    for i, q in enumerate(cells(ring, step, holes)):
        if abs(area2(q)) < 0.05: continue
        c = [F(*p) for p in q]; c = c if area2(c) > 0 else c[::-1]; xs, ys = [p[0] for p in c], [p[1] for p in c]
        p = kit.slab(f"{name}.{i}", min(xs), min(ys), max(xs), max(ys), z, thick, build, k, over, under, kind=kind, outline=c, inside=not shown, supports=supports); b.floors.append((min(xs), min(ys), max(xs), max(ys), z, p)); made.append(p)
        for hx0, hy0, hx1, hy1 in holes:
            for a, e in zip(q, q[1:] + q[:1]):
                on = (abs(a[0] - e[0]) < 0.01 and min(abs(a[0] - hx0), abs(a[0] - hx1)) < 0.02 and hy0 - 0.02 <= min(a[1], e[1]) and max(a[1], e[1]) <= hy1 + 0.02) or (abs(a[1] - e[1]) < 0.01 and min(abs(a[1] - hy0), abs(a[1] - hy1)) < 0.02 and hx0 - 0.02 <= min(a[0], e[0]) and max(a[0], e[0]) <= hx1 + 0.02)
                if on: g0, g1 = F(*a), F(*e); mx = (sum(t[0] for t in q) / len(q), sum(t[1] for t in q) / len(q)); w = F.way((a[0] + e[0]) / 2 - mx[0], (a[1] + e[1]) / 2 - mx[1]); p.mesh((0, 0, 0), True).quad((*g0, z - thick), (*g1, z - thick), (*g1, z), (*g0, z), "paint#c9c6be@0.2", w)
    return made
rect = lambda u0, v0, u1, v1: [(min(u0, u1), min(v0, v1)), (max(u0, u1), min(v0, v1)), (max(u0, u1), max(v0, v1)), (min(u0, u1), max(v0, v1))]
SW = dict(wide=1.36, landing=1.5, slope=36.0)
def stairframe(g): s = -g.side; return turned(g.F, g.st, s * (C2 + 0.95), 0.0 if s > 0 else math.pi)
def hole_in(G, F, z0, z1):
    q = well(0, 0, z0, z1, SW["wide"], SW["landing"], SW["slope"]); p = [F(*c) if False else ((c[0] - F.x) * F.c + (c[1] - F.y) * F.s, -(c[0] - F.x) * F.s + (c[1] - F.y) * F.c) for c in (G(u, v) for u in (q[0], q[2]) for v in (q[1], q[3]))]
    return (min(t[0] for t in p), min(t[1] for t in p), max(t[0] for t in p), max(t[1] for t in p))
def legfloors(g):
    F, sg = g.F, g.side; w = g.W / 2 - 0.02
    for k, z in enumerate(LV):
        roof = k == 7; n = f"{g.name}f{k}"; un = None if k == 0 else CEIL; more = dict(thick=0.5) if k == 0 else dict(kind="roof", build="steelDeck", step=8.6) if roof else {}
        fl = PINK if roof else PLANK; hc = PINK if roof else TILE if k == 0 else CARPET; hole = [hole_in(stairframe(g), F, L[k - 1], L[k])] if 0 < k < 7 else []
        sheet(F, n + "s", rect(0, sg * C2, g.short - 0.02, sg * w), z, k, fl, un, **more); sheet(F, n + "l", rect(0, -sg * C2, g.long - 0.02, -sg * w), z, k, fl, un, hole, **more); sheet(F, n + "c", rect(0, -C2, g.long - 0.02, C2), z, k, hc, un, **more)
        sheet(F, n + "x", rect(g.short - 0.02, sg * C2, g.long - 0.02, sg * (g.W / 2 - g.notch)), z, k, hc, un, **more)

# ---- Corridors and rooms. A door every 3.5 m on both sides; where two neighbours are open, the bath between them has a door to each.
def suitedoor(leaf, **more): return {"wide": 1.1 if leaf == "open" else 0.94, "high": 2.12, "leaf": leaf, "hinge": 0, "swing": 1, "panels": "none", "faces": (1, -1) if leaf == "open" else (-1,), **more}
def service(at_, leaf="shut", **more): return {"at": at_, "wide": 0.94, "high": 2.12, "leaf": leaf, "panels": "slot", "look": "paint#5c6064@0.08", "faces": (-1,), **more}
STAIRDOOR = lambda at_: {"at": at_, "wide": 1.14, "high": 2.12, "leaf": "open", "panels": "slot", "look": "paint#5c6064@0.08", "hinge": 1, "swing": 1, "angle": 88}
gap = lambda at_, wide=1.6, high=2.4: {"at": at_, "wide": wide, "high": high, "leaf": None, "casing": 0.05}
VB = 2.3; ROOMS = []; BATHS = []; SHUT = []
def corridor(g, k, OPEN, first):
    """`OPEN` is {(side, i): states of the rooms i and i + 1}; `first[side]` modules next to the bend are something else."""
    z, hi = L[k], HI[k]; open_ = {(s, i + d) for (s, i), st in OPEN.items() for d in range(2)}
    for s in (1, -1):
        H = g.H(s); end = g.L(s) - (T if s == g.side else 0.0); lo, hi_u = (first[s] * g.P, end) if s > 0 else (g.long - end, g.long - first[s] * g.P); doors, seen = [], []
        for i in range(first[s], g.n if s == g.side else g.n - 1):
            at_ = g.U(s, i) + 0.8; shut = (s, i) not in open_; doors.append({"at": at_ - lo, **suitedoor("shut" if shut else "open")})
            if shut: SHUT.append((H, at_, k, s, i, g.name))
            else: seen.append((g.U(s, i), g.U(s, i) + g.P))
        if s != g.side:
            u = g.st if s > 0 else g.long - g.st; a = u - 1.52, u + 1.52; seen.append(a); doors.append({**STAIRDOOR(u + 0.72 - lo)}); q = g.long - 3.44 - 0.9; doors.append(service((q if s > 0 else g.long - q) - lo))
            for n_, e in (("i", g.st - 1.55), ("o", g.long - T - 0.02)):
                if n_ == "i": r.wall(f"{g.name}sh{k}", g.F(e, -g.side * (C2 + 0.07)), g.F(e, -g.side * (g.W / 2 - T)), z, hi, k, left=1 if g.side > 0 else 0, right=0 if g.side > 0 else 1)
        inner = lambda x, y, seen=seen, H=H: 1 if any(p - 0.02 < (x - H.x) * H.c + (y - H.y) * H.s < q + 0.02 for p, q in seen) else 0
        r.wall(f"{g.name}w{k}{'l' if s > 0 else 'r'}", H(lo, 0), H(hi_u, 0), z, hi, k, doors, left=inner)
    for (s, i), st in OPEN.items():
        H = g.H(s); G = turned(H, min(g.U(s, i), g.U(s, i + 1)), 0); deep = DEEP(g); n = f"{g.name}p{k}{'l' if s > 0 else 'r'}{i}"; P = g.P
        W = lambda tag, u0, v0, u1, v1, doors=(), left=1, right=1: r.wall(n + tag, G(u0, v0), G(u1, v1), z, hi, k, doors, left=left, right=right)
        W("a", 0, 0.07, 0, deep, left=0); W("b", 2 * P, 0.07, 2 * P, deep, right=0); lean = {"at": 1.13, "wide": 1.1, "high": 2.08, "leaf": "open", "panels": "none", "angle": 84}
        W("c", P, 0.07, P, deep, [{**lean, "hinge": 1, "swing": -1}])
        for m_ in range(2): o = m_ * P; W(f"d{m_}", o + 1.62, 0.07, o + 1.62, VB + 0.07, [{**lean, "hinge": 0, "swing": 1}]); W(f"e{m_}", o + 1.55, VB, o + P - 0.07, VB); ROOMS.append((turned(G, o, 0), P, deep, k, st[m_], len(ROOMS), g.name)); BATHS.append((turned(G, o, 0), P, k, len(BATHS), st[m_]))

def legstart(g, k, sides=(1, -1), look=None):
    """The wall that closes the rooms of a leg toward the middle."""
    for s in sides: r.wall(f"{g.name}st{k}{'l' if s > 0 else 'r'}", g.F(0, s * C2), g.F(0, s * (g.W / 2 - T)), L[k], HI[k], k, left=(look or 1) if s > 0 else (1 if look else 0), right=(look or 1) if s < 0 else (1 if look else 0))
def legstairs(g):
    G = stairframe(g)
    for k in range(6): switchback(h, f"{g.name}s{k}", G, 0, 0, L[k], L[k + 1], k, **SW)
    b.rail(f"{g.name}s.r", G(-1.44, -0.02), G(-0.05, -0.02), L[6], 6, rail=RAILS)
    for k in range(7): x, y = G(0, -0.4); kit.light((x, y, HI[k] - 0.4), "#fff2e0", 420, 7.0, f"hall-{k + 1}"); flatlamp(turned(G, 0, -0.45), k, 1.0, 0.24)
def flatlamp(F, k, w, d, z=None): t = HI[k] - 0.015 if z is None else z; b.above(F.x, F.y, L[k]).face([F(-w / 2, -d / 2, t), F(w / 2, -d / 2, t), F(w / 2, d / 2, t), F(-w / 2, d / 2, t)], "paint#fdf7ea@0!0.6", (0, 0, -1))
def lamp(F, k, w=1.2, d=0.3, cd=520, rad=8.5, circuit=None, light=True, color="#fff0dc"):
    flatlamp(F, k, w, d)
    if light: kit.light((F.x, F.y, HI[k] - 0.42), color, cd, rad, circuit or f"hall-{k + 1}")

# ---- What stands in the rooms. Two beds, two desks, a window between them.
def dressroom(G, P, deep, k, st, i, leg):
    z = L[k]; rnd = random.Random(i * 17 + 5); m = b.on(*G(P / 2, 4.0), z); metal = i % 2 == 0; maple = i % 3 != 1; lone = i % 5 == 2  # some rooms were single
    for q, (u, way) in enumerate(((0.09, "u+"), (P - 0.09, "u-"))):
        if q and lone: continue
        state = {"b": "slats" if (i + q) % 5 == 4 else "bare", "h": "messy" if (i + q) % 2 else "bare", "l": "made" if q == 0 else "bare", "s": "bare"}[st]; keep = st == "l" and q == 0
        r.bed(m, by(G, u, deep - 1.08, way), z, state, metal, i + q); D = by(G, P / 2, deep - 0.06, "v-") if q == 0 and deep < 6.4 else by(G, u, deep - 2.68, way); r.desk(m, D, z, "books laptop lamp mug" if keep else "paper" if st == "h" and q else "", maple, i + q); x, y = D(0.0, 1.0); r.chair(m, lab.Frame(x, y, D.angle + math.pi + rnd.uniform(-0.6, 0.6)), z, R_.MAPLE if maple else "paint#4b4d50@0.1", None if (i + q) % 3 else R_.NAVY)
        if keep: kit.light((*D(0.35, 0.4), z + 1.35), "#ffd19a", 170, 4.0, "rooms")
        if st in "lh" and q == 0 or (st == "b" and (i + q) % 4 == 0): r.poster(m, by(G, u - 0.02 if q == 0 else u + 0.02, deep - 1.2, way), z + 1.35, seed=i + q)
    r.dresser(m, by(G, 2.35, VB + 0.08, "v+"), z, 2 if st == "h" else 0, maple, i)
    if deep > 6.4 and not lone and st not in "sl": r.dresser(m, by(G, 0.09, VB + 0.55, "u+"), z, 0, maple, i + 1)
    if st in "lh" or i % 5 == 0: r.lightstring(m, G(0.1, deep - 0.03, z + 2.9), G(P - 0.1, deep - 0.03, z + 2.9), 10, st == "l", seed=i, fallen=st == "h", out=G.way(0, -1))
    if st == "h": r.suitcase(m, turned(G, P / 2, deep - 1.6, rnd.uniform(-0.5, 0.5)), z, True, i) if i % 2 else r.heap(m, turned(G, P / 2, deep - 1.5), z, i, 3); r.carton(m, by(G, P - 0.12, VB + 0.45, "u-"), z, open_=True, fill=R_.CLOTHS[i % 6])
    if st == "l": r.flat(m, G, 1.1, deep - 2.3, 2.3, deep - 0.5, z + 0.006, ("carpet#6d4a3c@0.2", "carpet#5e6d58@0.2")[i % 2]); r.fridge(m, by(G, 3.06, VB + 0.08, "v+"), z)
    if st == "b" and i % 4 == 1: r.carton(m, by(G, 0.12, VB + 0.2 if lone else deep - 3.6, "u+"), z) if lone else None
    F = turned(G, P / 2, deep - 2.0); flatlamp(F, k, 0.5, 0.5)
    if st in "lh" or i % 3 == 0: kit.light((F.x, F.y, HI[k] - 0.5), "#ffeccf", 380 if st != "b" else 220, 6.0, "rooms")
def dressbath(G, P, k, i, st):
    z = L[k]; m = b.on(*G(2.5, 1.2), z); r.flat(m, G, 1.69, 0.07, P - 0.07, VB - 0.07, z + 0.005, "tileFloor#8f9294@0.08"); r.vanity(m, by(G, 2.52, VB - 0.07, "v-"), z, 1.1, BIRCH, WHITETOP, stuff=i if st in "lh" else 0); r.toilet(m, by(G, 2.05, 0.08, "v+"), z)
    a = G(2.45, 0.07), G(P - 0.07, 0.07), G(P - 0.07, 0.62), G(2.45, 0.62); m.face([(*q, z + 0.05) for q in a], R_.WHITE, (0, 0, 1)); m.quad((*a[3], z), (*a[2], z), (*a[2], z + 0.05), (*a[3], z + 0.05), R_.WHITE, G.way(0, 1)); m.beam((*a[3], z + 1.98), (*a[2], z + 1.98), 0.02, 0.02, R_.CHROME, caps=False)
    if i % 3: c0, c1 = G(2.45, 0.62), G(2.45 + (0.35, 0.9)[i % 2], 0.62); [m.quad((*c0, z + 0.2), (*c1, z + 0.2), (*c1, z + 1.96), (*c0, z + 1.96), ("canvas#c9cfd0@0.1", "canvas#6c7f8b@0.1", "canvas#a9555a@0.1")[i % 3], G.way(0, o)) for o in (1, -1)]
    x, y = G(2.5, 1.2); kit.light((x, y, z + 2.4), "#fff2e2", 160, 3.4, "rooms")
def dresscorridors(g, k, first):
    z = L[k]; F = g.F; rnd = random.Random(k * 5 + len(g.name)); lo = 0.4; n = round((g.long - 1) / 3.4)
    if k:
        for i in range(n * 2):  # streaks in the carpet
            u = 0.6 + (g.long - 2.2) * i / (2 * n); v = rnd.uniform(-0.75, 0.7); r.flat(b.on(*F(u, 0), z), F, u, v, u + rnd.uniform(0.8, 1.7), v + rnd.uniform(0.03, 0.09), z + 0.005, STREAK if i % 3 else "carpet#1f2936@0.2")
    for i in range(int(g.long // 6)): lamp(turned(F, 3.0 + 6.0 * i, 0), k, 1.3, 0.16, 520, 8.0, light=True)
    for u in ((0 if k else 3) * g.P + 1.4, 7 * g.P + 1.4): r.firedoor(f"{g.name}fd{k}{u:.0f}", turned(F, u, 0), 0.9, z, HI[k], k)
    for u in (1.4, g.long - 5.4): r.exit(b.above(*F(u, 0), z), turned(F, u, 0, math.pi / 2), HI[k])
    for s, u in ((s, (first[s] if s == g.side else 6) * g.P + (2.5 if s > 0 else 0.95)) for s in (1, -1)):
        H = turned(F, u, s * (C2 - 0.07), 0 if s < 0 else math.pi); r.cork(b.on(H.x, H.y, z), H, z + 1.15, 1.5, 1.0, seed=k * 3 + (s > 0), title=("FLOOR NEWS", None, "RIDES HOME", None, "LOST: ONE CAT", None, None)[k] if k != 4 else "ONE CAT LOST", fit=1.3)
def dressdoors():
    for H, u, k, s, i, leg in SHUT:
        rr = random.Random(f"{leg}{k}{s}{i}"); q = rr.random(); G = turned(H, u, -0.035, math.pi); m = b.on(*G(0, 0.5), L[k])
        if q < 0.14: r.wreath(m, G, L[k] + 1.62)
        elif q < 0.36: r.quadon(m, G, -0.16, L[k] + 1.45, 0.16, L[k] + 1.72, 0.012, "paint#eef0ee@0.05"); r.quadon(m, G, -0.11, L[k] + 1.56, 0.09, L[k] + 1.6, 0.015, "paint#4a5c8a@0.1")
        elif q < 0.45: r.quadon(m, G, -0.2, L[k] + 1.5, 0.0, L[k] + 1.62, 0.012, R_.CLOTHS[int(q * 100) % 6])
        r.quadon(m, G, -0.72, L[k] + 1.5, -0.6, L[k] + 1.6, 0.0, "paint#5e2029@0.06")

# ---- The tower: two grey boxes and between them a stack of dark glass. T_ looks outwards along +v; its u runs left to right seen from inside.
def tower():
    F = T_; stair, glass, lift, back = CORE["stair"], CORE["glass"], CORE["lift"], CORE["back"]
    for tag, (u0, u1, pr) in (("ts", stair), ("tl", lift)):
        c = [(u0, 0.0), (u0, pr), (u1, pr), (u1, 0.0)]; foot = min(land(*F(*q)) for q in c) - 0.7
        near = [CORE.get("prev") if tag == "ts" and "prev" in CORE else F(u0 - 1, 0), *(F(*q) for q in c), CORE["next"] if tag == "tl" and "next" in CORE else F(u1 + 1, 0)]
        for i, (p, q) in enumerate(zip(c, c[1:])):
            mit = tuple(round(bend(*near[j:j + 3]), 6) for j in (i, i + 1)); bays = lambda k, n: cut(n, 5.2)
            if i == 1: bays = lambda k, n: [(0, n, dict(window(1, w=0.7, h=2.6 if k else 2.9, sill=0.35, blind=0, pane=DARKPANE), at=n * 0.5))] if tag == "tl" and k else cut(n, 5.2)
            if math.dist(p, q) < 0.3: continue
            wall(f"{tag}{i}", F(*p), F(*q), range(7), bays, mit, foot, lambda k, s: GREY, last=False)
        b7 = back - (0.6 if tag == "ts" else 0.0); d = [(u0, b7), (u0, pr), (u1, pr), (u1, b7)]; dr = [None, None, None, {"at": (u1 - u0) / 2, "wide": 1.2}] if tag == "ts" else [None] * 4
        for i, (p, q) in enumerate(zip(d, d[1:] + d[:1])):  # the storey over the roof
            f = Facade(kit, f"{tag}7{i}", F(*p), F(*q), 1, 1); n = f.length; row = [(0, n / 2 - 0.9, None), (n / 2 - 0.9, n / 2 + 0.9, door(1.2, 2.1, pane="glass#30363a@0.6", at=n / 2)), (n / 2 + 0.9, n, None)] if dr[i] else cut(n, 5.2); FRONTS.append((f, (7,), None, lambda k, s: GREY, None)); DOORS_OUT.extend([(f, n / 2, 1.2, TOP)] if dr[i] else []); sh.wall, sh.build = GREY, "studStucco"
            for j, (s0, s1, o) in enumerate(row): sh.bay(f, 7, j, s0, s1, TOP, TT, o, False, TT, None, True, j == 0, j == len(row) - 1, TOP, None); f.mesh(kit.panels[-1 if not o else -2]) if False else None
        o_ = 0.0; made = sheet(F, tag + "roof", rect(u0 + 0.02, b7 + 0.02, u1 - 0.02, pr - 0.02), TT + 0.1, 8, PINK, CEIL, kind="roof", build="steelDeck", shown=False)
    u0, u1 = glass; n = u1 - u0
    def stack(k, n): return [(n * i / 2, n * (i + 1) / 2, door(1.75, 2.6, at=n * (i + 0.5) / 2)) for i in range(2)] if k == 0 else [(n * i / 2, n * (i + 1) / 2, dict(wide(n / 2 - 0.34, 3.0, 0.12, "clear", 2), at=n * (i + 0.5) / 2, wall=GREY)) for i in range(2)]
    wall("tg", F(u0, 0), F(u1, 0), range(7), stack, (-1 if stair[2] else 0, -1 if lift[2] else 0), min(land(*F(u0, 1)), land(*F(u1, 1))) - 0.7, lambda k, s: GREY)
    c = (u0 + u1) / 2; z = L[0] + 3.1; w = n / 2 + 1.6; pr = max(stair[2], lift[2]); y1 = pr + 4.6  # the canopy, flat and white, on two thin posts
    posts = []
    for i, u in enumerate((c - w + 0.6, c + w - 0.6)): g0 = min(land(*F(u, y1 - 0.7)) - 0.2, 0.3); x, y = F(u, y1 - 0.7); q = kit.panel(f"canopy.p{i}", "column", "steelColumn", (x, y, (g0 + z) / 2), F.angle, 0, (0.16, z - g0, 0.16), 0); q.mesh((x, y, 0)).tube((0, 0, g0), (0, 0, z), 0.07, "steel#d9d9d6@0.1", 8, caps=False); posts.append(q.name)
    for i, (a, e) in enumerate(((c - w, c), (c, c + w))):
        ring = [F(a, pr + 0.02), F(e, pr + 0.02), F(e, y1), F(a, y1)]; p = slab4(kit, b, f"canopy.{i}", ring, z + 0.32, 0.32, "steelDeck", 1, "membrane#d8d6d0@0.2", "paint#efeee9@0.05", "paint#f1f0ec@0.05", supports=posts[i], inside=False, kind="roof"); b.floors.pop()
    if pr: ring = [F(u0 + 0.02, 0.02), F(u1 - 0.02, 0.02), F(u1 - 0.02, pr + 0.02), F(u0 + 0.02, pr + 0.02)]; slab4(kit, b, "canopy.in", ring, z + 0.32, 0.32, "steelDeck", 1, "membrane#d8d6d0@0.2", "paint#efeee9@0.05", "paint#f1f0ec@0.05", supports="tg.0.0,tg.0.1", inside=False, kind="roof"); b.floors.pop()
    kit.light((*F(c, pr + 2.2), z - 0.3), "#fff0d8", 1500, 12, "porch"); kit.panels[-1].mesh((0, 0, 0)) if False else None
def core():
    """Stair on one side, two lifts on the other, the landing with the glass between them."""
    F = T_; stair, glass, lift, back = CORE["stair"], CORE["glass"], CORE["lift"], CORE["back"]; us = (stair[0] + stair[1]) / 2; G = turned(F, us, back + 0.95)
    for k, z in enumerate(LV):
        hole = [hole_in(G, F, LV[k - 1], z)] if k else []; roof = k == 7; more = dict(thick=0.5) if k == 0 else {}; un = CEIL if k else None; fl = TILE if k == 0 else "concrete#9c9a94@0.2"
        if roof: fl = "concrete#9c9a94@0.2"
        sheet(F, f"cs{k}", rect(stair[0] + 0.02, back, stair[1], max(stair[2], 0.0) - 0.02), z, k, fl, un, hole, **more); sheet(F, f"cg{k}", rect(glass[0], back, glass[1], -0.02), z, k, PINK if roof else TILE, un, **{**more, **(dict(kind="roof", build="steelDeck") if roof else {})}); sheet(F, f"cl{k}", rect(lift[0], back, lift[1] - 0.02, max(lift[2], 0.0) - 0.02), z, k, fl, un, **more)
    for k in range(7): switchback(h, f"cst{k}", G, 0, 0, LV[k], LV[k + 1], k, **SW)
    b.rail("cst.r", G(-1.44, -0.02), G(-0.05, -0.02), TOP, 7, rail=RAILS)
    lw = lift[1] - lift[0]; lc = (lift[0] + lift[1]) / 2; left_first = stair[0] < lift[0]
    for k in range(7):
        z, hi = L[k], HI[k]; x, y = G(0, -0.45); kit.light((x, y, hi - 0.4), "#fff2e0", 420, 7.0, f"hall-{k + 1}"); flatlamp(turned(G, 0, -0.45), k, 1.0, 0.24)
        r.wall(f"cb{k}s", F(stair[1], back), F(stair[0], back), z, hi, k, [{**STAIRDOOR(stair[1] - us - 0.72 if False else (stair[1] - stair[0]) / 2 - 0.72), "swing": -1, "hinge": 0}], left=MAROON if k == 0 else 1, right=1)
        up = [{"at": lw / 2 + o, "wide": 1.1, "high": 2.2, "leaf": "shut", "two": True, "look": "steel#9fa3a5@0.1", "panels": "none", "knob": False, "build": "metalDoor", "faces": (1,)} for o in (-0.95, 0.95)]; r.wall(f"cb{k}l", F(lift[1], back), F(lift[0], back), z, hi, k, up, left=MAROON if k == 0 else 1, right=0)
        for tag, u, sides in (("gs", glass[0], (1, 1)), ("gl", glass[1], (1, 1))):
            isstair = abs(u - (stair[1] if left_first else stair[0])) < 0.01; lf, rt = (1 if u == glass[1] and isstair or u == glass[0] else 0), 0
            r.wall(f"c{tag}{k}", F(u, back + 0.07), F(u, -T), z, hi, k, left=1 if (u == glass[1] or isstair) else 0, right=1 if (u == glass[0] or isstair) else 0)
        m = b.on(*F(lc, back - 0.3), z); G2 = turned(F, lc, back - 0.075, math.pi); r.quadon(m, G2, -0.09, z + 1.05, 0.09, z + 1.35, 0.01, "steel#c9cccd@0.05"); [m.face([G2(0.03 * math.cos(q * 1.047), 0.016, z + zz + 0.03 * math.sin(q * 1.047)) for q in range(6)], "paint#ffb14a@0!0.6", G2.way(0, 1)) for zz in (1.15, 1.26)]
        if k: sg = turned(F, (glass[0] + glass[1]) / 2, back - 0.0, math.pi); m.text(str(k + 1), turned(F, us + (1.2 if left_first else 1.2), back - 0.075, math.pi)(0, 0.0, z + 1.05), 1.2, "paint#5e2029@0.06", 0.006, right=F.way(1, 0) if False else turned(F, 0, 0, math.pi).way(-1, 0), fit=2.0)

# ---- Roofs of the legs: grey strips and a frame with machines on each.
def rooftops(g):
    F = g.F; z = TOP; m0 = lambda u, v: b.on(*F(u, v), z)
    u = 0.5
    while u < g.short - 3: e = min(u + 5.5, g.short - 2.4); r.flat(m0((u + e) / 2, 0), F, u, -0.45, e, 0.45, z + 0.012, STRIP); u = e
    c = g.short * 0.5; v = 3.6 * g.court
    for a in (c - 5.2, c + 4.6): r.flat(m0(a, v), F, a, min(0.45 * g.court, v + 2.6 * g.court), a + 0.6, max(0.45 * g.court, v + 2.6 * g.court), z + 0.012, STRIP)
    r.flat(m0(c, v), F, c - 5.2, v + 2.0 * g.court - 0.3, c + 5.2, v + 2.0 * g.court + 0.3, z + 0.012, STRIP)
    for i, (o, w) in enumerate(((-2.9, 2.6), (0.1, 2.6), (3.0, 2.2))):
        x, y = F(c + o, v - 0.6 * g.court); p = kit.panel(f"{g.name}unit{i}", "parapet", "metalSheet", (x, y, z + 0.8), F.angle, 0, (w, 1.6, 2.0), 7); q = p.mesh((x, y, z)); q.box((-w / 2, -1.0, 0.1), (w / 2, 1.0, 1.6), "seamMetal#b9bcbb@0.3", "z-")
        for a in (-w / 4, w / 4): q.face([(a + 0.42 * math.cos(j * 0.785), 0.42 * math.sin(j * 0.785), 1.61) for j in range(8)], "paint#33373a@0.2", (0, 0, 1))
        for o_ in (-1, 1): q.upright([(-w / 2 + 0.2, 0.4), (w / 2 - 0.2, 0.4), (w / 2 - 0.2, 1.3), (-w / 2 + 0.2, 1.3)], 1.01 * o_, "paint#8d9192@0.3", o_)
    for i, u in enumerate((g.short * 0.18, g.short * 0.82)): x, y = F(u, -2.4 * g.court); q = m0(u, -2.4 * g.court); q.tube((x, y, z), (x, y, z + 0.9), 0.1, "seamMetal#a9adac@0.3", 6)

# ---- Ground: steps wherever a door stands higher than the land.
def steps_out(door_, way, top, out, wide_, breaks=14, flat=0.0):
    n_ = (-way[1], way[0]); at_ = lambda v, o=0.0: (door_[0] + way[0] * v + n_[0] * o, door_[1] + way[1] * v + n_[1] * o)
    def landing(v0, v1, z): a = [at_(v, o * wide_ / 2) for v, o in ((v0, -1), (v0, 1), (v1, 1), (v1, -1))]; a = a if area2(a) > 0 else a[::-1]; slab4(kit, b, s.name("landing"), a, z, max(z - min(land(*q) for q in a) + 0.6, 0.5), "slab", 0, WALK, None, WALK, inside=False); b.floors.pop()
    v, z = out, top; landing(0, out, top)
    while True:
        n = 1
        while n < breaks and (z - land(*at_(v + 0.32 * (n - 1)))) / n > 0.17: n += 1
        run = max(0.32 * (n - 1), 0.23 * n) if n > 1 else 0.0; done = (z - land(*at_(v + run))) / n <= 0.171; zf = land(*at_(v + run)) if done else z - n * 0.165
        if run > 0.1: s.steps((*at_(v + run), zf), (*at_(v), z), wide_, n, WALK, cheeks=KERB, nosing="paint#5b544b@0.2", deep=max(0.5, zf - min(land(*at_(v + run * q, e * wide_ / 2)) for q in (0, 0.5, 1) for e in (-1, 1)) + 0.5))
        if n > 2:
            for o in (-1, 1): e = o * (wide_ / 2 - 0.12); s.pipe_rail((*at_(v + run, e), zf), (*at_(v, e), z))
        v, z = v + run, zf
        if done: return at_(v + 0.5)
        landing(v, v + 1.4, z); v += 1.4
def thresholds():
    """The floor inside the thickness of an outer wall, so that one steps on something in a doorway."""
    for f, at_, w, lo in DOORS_OUT:
        x, y, _ = f.point(at_, -T / 2); d = 0.44; kit.panel(s.name("sill"), "floor", "slab", (x, y, lo - 0.065), f.yaw, 0, (w, 0.12, d), 0 if lo < 2 else 7 if lo > 26 else round((lo - 5.1) / 3.55) + 1).mesh((x, y, lo - 0.005)).face([(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0)], CONC, (0, 0, 1))

def far(m):
    """The silhouette from more than 300 m: walls in their blocks, rows of windows as one dark stroke each."""
    for f, ks, foot, paint, bays in FRONTS:
        n = f.length
        if n < 1.2: continue
        def side(s0, s1, lo, hi, mat, out=0.0): a, z = f.point(s0, out), f.point(s1, out); m.quad((a[0], a[1], lo), (z[0], z[1], lo), (z[0], z[1], hi), (a[0], a[1], hi), mat, (a[1] - z[1], z[0] - a[0], 0))
        lo, hi = LV[ks[0]] if foot is None else foot, TT if ks[-1] == 7 else TOP + PAR; c = max(1, round(n / 6.9)) if len(ks) > 1 else 1
        for i in range(c):
            for k0, k1 in ((0, 1), (1, 3), (3, 5), (5, 7)) if len(ks) > 1 else ((7, 8),): side(n * i / c, n * (i + 1) / c, lo if k0 in (0, 7) else LV[k0], hi if k1 >= 7 else LV[k1], paint(k0, n * (i + 0.25) / c))
        if len(ks) > 1 and n > 9:
            for k in range(1, 7): e = max(2, round(n / 3.47)); [side(n * (i + 0.5) / e - 0.55, n * (i + 0.5) / e + 0.55, L[k] + 0.85, L[k] + 2.65, "paint#39444c@0.1", 0.05) for i in range(e) if (i + k) % 2 == 0]
    for ring, z in FARROOFS:
        for q in cells(ring, 40): m.face([(*p, z) for p in (q if area2(q) > 0 else q[::-1])], PINK, (0, 0, 1))
def finish():
    for p in kit.panels:  # a doorstep up to 0.2 m high must not close the doorway for a body that still stands in front of it
        o = p.props.get("opening")
        if p.kind == "wall" and p.props["storey"] == 0 and o and abs(p.center[2] + o[1] - L[0]) < 0.05: o = list(o); o[1] = round(o[1] - 0.2, 4); p.props["opening"] = o
    kit.far.append(far); h.finish()
    if "--count" in sys.argv:
        from collections import Counter
        import re
        n = Counter()
        for p in kit.panels:
            for (_, i, tag), m in p.meshes.items(): n[("in " if i else "out ") + re.sub(r"[\d.\-]+.*", "", p.name)] += m.triangles
        print(n.most_common(40)); print(Counter(p.kind for p in kit.panels))
