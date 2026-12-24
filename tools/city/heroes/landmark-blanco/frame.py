# The bones of Blanco Hall: outline, outer walls, slabs, columns, the wall that holds the hill back, the stairs.
# Runs inside model.py. u runs along a wing from west to east, v from the back wall (the garage side) toward the lawn.

# ---- Finishes.
CREAM, LEDGE, BUFF, PLINTH = "stucco#ddd0b3@0.22", "paint#f3f0e6@0.12", "brickTan#c3a57c@0.3", "concrete#aca597@0.35"
SASH, PANE, CAP = "paint#2b2723@0.1", "glass#55656b@0.6", "stucco#e6e1d4@0.35"
WALL, SKIRT, TRIM, DOOR, INSET = "paint#e9e1cd@0.08", "paint#8c8272@0.12", "paint#6d6357@0.06", "planks#a77f55@0.08", "paint#946f49@0.06"
ROOF, CARPET, STREAK, TILE, PLANK, CEIL = "gravelRoof#b3786c@0.35", "carpet#4d5560@0.25", "carpet#6b6f73@0.2", "tileFloor#bdb5a5@0.12", "woodFloor#94887a@0.14", "ceilingTile#e4e0d5@0.08"
CONC, WALK, KERB, HOLD = "concrete#a7a298@0.3", "concrete#b9ae9c@0.35", "concrete#a19a8d@0.35", "concrete#9b968b@0.35"
RAIL = {"top": "steel#2c2d2f@0.15", "bars": "steel#35373a@0.15", "steel": True}
halls.WHITEWALL = WALL; halls.COPING = CAP
r = rooms.Rooms(h, WALL, SKIRT, TRIM, DOOR, INSET); R_ = rooms

# ---- Heights. L[2] is level with the lawn and with the middle of the three doors under the portals.
L = [-1.19, 1.67, 4.53, 7.39, 10.25]; TOP = 13.11; LV = L + [TOP]; SLAB = 0.24; HI = [z - SLAB for z in LV[1:]]; PAR = 0.95; T = 0.36; P = 3.3
ground = json.loads((HERE / "ground.json").read_text())
def land(x, y):
    g, st, R = ground["rows"], ground["step"], ground["reach"]; u, v = (x + R) / st, (y + R) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v
def turned(F, u, v, a=0.0): return lab.Frame(*F(u, v), F.angle + a)
def by(F, u, v, way): return lab.Frame(*F(u, v), F.angle + {"u+": -math.pi / 2, "u-": math.pi / 2, "v+": 0.0, "v-": math.pi}[way])
def inv(F, p): x, y = p[0] - F.x, p[1] - F.y; return (x * F.c + y * F.s, -x * F.s + y * F.c)

# ---- Which floor lies under a point? The wings are turned, so boxes round the panels are not enough.
def ring_of(p):
    o = p.props.get("outline"); c = p.center
    if o: return [(c[0] + o[i], c[1] + o[i + 1]) for i in range(0, len(o), 2)]
    w, d = p.props["size"][0] / 2, p.props["size"][2] / 2; return [(c[0] - w, c[1] - d), (c[0] + w, c[1] - d), (c[0] + w, c[1] + d), (c[0] - w, c[1] + d)]
def off_(ring, x, y):
    worst = -99.0
    for a, z in zip(ring, ring[1:] + ring[:1]): l = math.dist(a, z) or 1; worst = max(worst, ((z[1] - a[1]) * (x - a[0]) - (z[0] - a[0]) * (y - a[1])) / l)
    return worst
RINGS = {}
def far_from(f, x, y):
    if id(f[5]) not in RINGS: q = ring_of(f[5]); RINGS[id(f[5])] = q if area2(q) > 0 else q[::-1]
    return off_(RINGS[id(f[5])], x, y)
def panel_at(x, y, z): level = min(abs(f[4] - z) for f in b.floors); return min((f for f in b.floors if abs(f[4] - z) < level + 0.1), key=lambda f: far_from(f, x, y))[5]
def on_(x, y, z): return panel_at(x, y, z).mesh((0, 0, 0), True)
def above_(x, y, z): level = min(f[4] for f in b.floors if f[4] > z + 1.5); return on_(x, y, level)
b.on, b.above = on_, above_

# ---- The three wings and the two joints between them. A stretch is (u0, u1, middle of its corridor, first bay).
class Wing:
    def __init__(self, name, F, D, u0, n, runs): self.name, self.F, self.D, self.u0, self.n, self.runs, self.u1 = name, F, D, u0, n, runs, u0 + n * P
    def U(self, i): return self.u0 + i * P
W = Wing("w", lab.Frame(-62.71, -9.70, math.radians(-15.569)), 21.98, 0.0, 14, {"end": (0.0, 13.2), "a": (13.2, 46.2, 11.0)})
M = Wing("m", lab.Frame(7.66, -24.87, math.radians(15.19)), 22.36, 4.8, 16, {"a": (4.8, 27.9, 12.2), "knee": (27.9, 34.5), "b": (34.5, 57.6, 9.6)})
E = Wing("e", lab.Frame(82.35, 17.93, math.radians(93.154)), 21.8, -0.5, 16, {"a": (-0.5, 19.3, 12.0), "knee": (19.3, 25.9), "b": (25.9, 39.1, 9.4), "end": (39.1, 52.3)})
WINGS = (W, M, E); C2 = 1.0
NICHE = {W: (8.2, 13.2 - 0.36, 16.0), M: (27.9 + 0.36, 34.5 - 0.36, 16.1), E: (39.1 + 0.36, 44.1, 15.9)}  # where the wall steps back and the balconies hang
J1 = lab.Frame(0.2, -25.55, 0.0); J2 = lab.Frame(80.86, -1.52, math.atan2(7.22, 5.34))
A37, A39, A40, A42, A44, A0 = W.F(57.48, 0), (-2.85, -25.57), (3.26, -25.53), M.F(0, 0), (78.19, -5.13), (83.53, 2.09)
def meet(F, v, x): t = (x - F(0, v)[0]) / F.c; return (x, F(t, v)[1])
PW, PE = meet(W.F, W.D, -6.26), meet(M.F, M.D, 6.26)
def niche(g): u0, u1, v = NICHE[g]; return [g.F(u0, g.D), g.F(u0, v), g.F(u1, v), g.F(u1, g.D)]
Q1, Q2 = M.F(58.0, M.D), E.F(-0.9, E.D)
RING = [("wend", W.F(0, 0)), ("wc", W.F(0, W.D)), *zip(("wn0", "wn1", "wn2"), niche(W)), ("wd", niche(W)[3]), ("pw", PW), ("pf", (-6.26, 0.0)), ("pe", (6.26, 0.0)),
        ("mc", PE), *zip(("mn0", "mn1", "mn2"), niche(M)), ("md", niche(M)[3]), ("qq", Q1), ("ec", Q2), *zip(("en0", "en1", "en2"), niche(E)), ("ed", niche(E)[3]), ("eend", E.F(52.3, E.D)),
        ("eb", E.F(52.3, 0)), ("jc", E.F(0, 0)), ("jb", A0), ("ja", A44), ("mb", M.F(57.6, 0)), ("ia", A42), ("ib", A40), ("ic", A39), ("wb", A37)]
OUTLINE = [p for _, p in RING]
if area2(OUTLINE) > 0: raise ValueError("the outline must run clockwise")
def bend(p, q, n):
    """The mitre of a corner that is not square: half the turn, positive on an outside corner."""
    a = math.atan2(n[1] - q[1], n[0] - q[0]) - math.atan2(q[1] - p[1], q[0] - p[0]); return -math.tan(((a + math.pi) % (2 * math.pi) - math.pi) / 2)

# ---- Outer walls. `bays(k, n)` gives (s0, s1, opening or None) along an edge for storey k; storeys that have no room behind them are blind.
FRONTS = {}; DOORS_OUT = []; PIECES = []  # every piece of outer wall, for outside.py to dress
sh = Shell(h, L, TOP, CREAM, thick=T, build="studStucco")
def front(name, ks, bays, foot, paint=None):
    i = next(i for i, q in enumerate(RING) if q[0] == name); a, z = OUTLINE[i], OUTLINE[(i + 1) % len(RING)]
    f = Facade(kit, name, a, z, bend(OUTLINE[i - 1], a, z), bend(a, z, OUTLINE[(i + 2) % len(RING)])); FRONTS[name] = (f, ks, foot, paint or (lambda k, s: CREAM))
    for n, k in enumerate(ks):
        row = bays(k, f.length); lo, hi = L[k], LV[k + 1]; last = k == 4
        for j, (s0, s1, o) in enumerate(row):
            sh.wall = (paint or (lambda k, s: CREAM))(k, (s0 + s1) / 2); sh.build = "studStucco"
            p = sh.bay(f, k, j, s0, s1, lo, hi + PAR if last else hi, o, last, hi, None, True, j == 0, j == len(row) - 1, foot if n == 0 else lo, PLINTH if n == 0 else None)
            PIECES.append((name, f, p, k, s0, s1, lo, hi, o, f.mitre0 if j == 0 else 0, f.mitre1 if j == len(row) - 1 else 0, n == 0))
            if o and (o.get("door") or o.get("open")): DOORS_OUT.append((f, o["at"], o["w"], lo, k))
    return f
def even_(n, step, look=lambda i: None): c = max(1, round(n / step)); return [(n * i / c, n * (i + 1) / c, dict(look(i), at=n * (i + 0.5) / c) if look(i) else None) for i in range(c)]
def window(seed=0, **more): return {**dict(w=1.15, h=1.6, sill=0.72, cols=1, rows=2, frame=SASH, pane=PANE, deep=0.16, blind=(0, 0.34, 0, 0, 0.7, 0, 0.34, 0, 0.5, 0, 1)[(seed * 7 + 3) % 11]), **more}
def big(w=2.2, hh=2.1, sill=0.35, cols=2, **more): return {**dict(w=w, h=hh, sill=sill, cols=cols, rows=2, frame=SASH, pane="clear", deep=0.16), **more}
def door(w=1.8, hh=2.3, **more): return {**dict(w=w, h=hh, door=True, cols=2 if w > 1.4 else 1, rows=1, frame=SASH, pane="clear", deep=0.18), **more}
def along(g, look, s0u, flip):
    """The bays of a wing's front in the axes of its facade. `look(k, i)` is the opening of bay i; a bay that a corner cuts short stays blind if it is narrow."""
    def bays(k, n):
        out = []; ends = (s0u, s0u + n) if not flip else (s0u - n, s0u); cuts = sorted({ends[0], ends[1], *(q for q in (g.U(i) for i in range(-3, g.n + 4)) if ends[0] + 0.7 < q < ends[1] - 0.7)})
        for u0, u1 in zip(cuts, cuts[1:]):
            o = look(k, math.floor(((u0 + u1) / 2 - g.u0) / P)); o = dict(o) if o else None
            if o: o["w"] = min(o["w"], u1 - u0 - 0.5); o["at"] = (u0 + u1) / 2; o = None if o["w"] < 0.7 else o
            q = (u0 - s0u, u1 - s0u) if not flip else (s0u - u1, s0u - u0)
            if o: o["at"] = o["at"] - s0u if not flip else s0u - o["at"]
            out.append((*q, o))
        return out if not flip else out[::-1]
    return bays

# ---- Floors. Every cell names what carries it: columns on the corridor side, outer walls on the other.
def cell(name, ring, z, k, over, under=CEIL, supports=None, holes=(), thick=SLAB, step=30.0, F=None, **more):
    """A sheet given in the axes of F, cut round rectangular holes."""
    F = F or lab.Frame(); made = []; roof = k == 5
    for i, q in enumerate(cells(ring, step, holes)):
        if abs(area2(q)) < 0.05: continue
        c = [F(*p) for p in q]; c = c if area2(c) > 0 else c[::-1]; xs, ys = [p[0] for p in c], [p[1] for p in c]
        sup = supports(c) if callable(supports) else supports
        n = len(sup.split(",")) if sup else 0; need = None if n < 2 else 0.45 if n == 2 else (n - 1.5) / n if n < 5 else 0.6
        p = kit.slab(f"{name}.{i}", min(xs), min(ys), max(xs), max(ys), z, thick, more.get("build", "steelDeck" if roof else "slab"), more.get("storey", k), over, under, kind="roof" if roof else "floor", outline=c, inside=not roof, supports=sup, need=need, health=more.get("health"))
        b.floors.append((min(xs), min(ys), max(xs), max(ys), z, p)); made.append(p)
        for hx0, hy0, hx1, hy1 in holes:
            for a, e in zip(q, q[1:] + q[:1]):
                on = (abs(a[0] - e[0]) < 0.01 and min(abs(a[0] - hx0), abs(a[0] - hx1)) < 0.02 and hy0 - 0.02 <= min(a[1], e[1]) and max(a[1], e[1]) <= hy1 + 0.02) or (abs(a[1] - e[1]) < 0.01 and min(abs(a[1] - hy0), abs(a[1] - hy1)) < 0.02 and hx0 - 0.02 <= min(a[0], e[0]) and max(a[0], e[0]) <= hx1 + 0.02)
                if on: g0, g1 = F(*a), F(*e); mx = (sum(t[0] for t in q) / len(q), sum(t[1] for t in q) / len(q)); w = F.way((a[0] + e[0]) / 2 - mx[0], (a[1] + e[1]) / 2 - mx[1]); p.mesh((0, 0, 0), True).quad((*g0, z - thick), (*g1, z - thick), (*g1, z), (*g0, z), "paint#c9c6be@0.2", w)
    return made
rect = lambda u0, v0, u1, v1: [(min(u0, u1), min(v0, v1)), (max(u0, u1), min(v0, v1)), (max(u0, u1), max(v0, v1)), (min(u0, u1), max(v0, v1))]
COLS = {}  # (storey) -> [(x, y, name)]
def column(name, x, y, a, k, w=0.34, mat=WALL, z0=None, z1=None, under=None, **more):
    z0, z1 = L[k] if z0 is None else z0, HI[k] if z1 is None else z1; low = z0 - 0.3 if k == 0 else z0
    below = under or next((n for cx, cy, n in COLS.get(k - 1, []) if math.dist((cx, cy), (x, y)) < 0.4), None)
    p = kit.panel(name, "column", "concrete", (x, y, (low + z1) / 2), a, 0, (w, z1 - low, w), k, supports=below, **more); COLS.setdefault(k, []).append((x, y, name))
    p.mesh((x, y, 0.0), True).box((-w / 2, -w / 2, z0), (w / 2, w / 2, z1), mat, "z- z+"); return name
HOLDS = {}  # storey -> [(name, a, b)]: the wall that keeps the hill out of the two lower floors
def rests(k):
    """What carries a cell of floor k: the columns round it, at most two outer walls and two pieces of the hill wall."""
    def find(c):
        ring = c if area2(c) > 0 else c[::-1]; cols = [n for d, n in sorted((off_(ring, x, y), n) for x, y, n in COLS.get(k - 1, [])) if d < 0.5]
        hold = [n for n, a, z in HOLDS.get(k - 1, []) if sum(off_(ring, a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t) < 0.4 for t in (0.1, 0.3, 0.5, 0.7, 0.9)) >= 2]
        w = walls_under(k - 1, c); names = cols[:4] + hold[:2] + (w if len(w) < 3 else [w[len(w) // 3], w[2 * len(w) // 3]]); return ",".join(names) or None
    return find
def walls_under(k, c):
    """Outer walls of storey k that a cell touches."""
    ring = c if area2(c) > 0 else c[::-1]; out = []
    for p in kit.panels:
        if p.kind != "wall" or p.name.split(".")[0] not in FRONTS or p.name.split(".")[1] != str(k): continue
        w = p.props["size"][0] / 2
        if sum(off_(ring, p.center[0] + math.cos(p.yaw) * w * t, p.center[1] + math.sin(p.yaw) * w * t) < 0.35 for t in (-0.8, -0.4, 0, 0.4, 0.8)) >= 2: out.append(p.name)
    return out

# ---- The main stairs: two flights round an open well, so that one sees, shoots and falls down the middle.
ST = dict(wide=1.7, gap=1.5, slope=33.5, landing=1.95)
def wellstair(name, F, z0, z1, k, tread="concrete#aaa59a@0.3", side="paint#6b675f@0.2", below=None):
    """Starts at v = 0 on the left, turns on a landing at the outer wall and comes back on the right. Returns the landing's panel."""
    wide, gap = ST["wide"], ST["gap"]; rise = (z1 - z0) / 2; run_ = rise / math.tan(math.radians(ST["slope"])); off = (wide + gap) / 2; zm = z0 + rise; w = gap / 2 + wide
    look = {"tread": tread, "riser": side, "build": "steelDeck", "rail": RAIL}
    b.stairs(f"{name}.a", F(-off, 0, z0), F(-off, run_, zm), wide, k, under=side, open_sides=(-1,), **look)
    posts = []
    for i, (x, y) in enumerate(((-w + 0.1, run_ + 0.12), (w - 0.1, run_ + 0.12), (-w + 0.1, run_ + ST["landing"] - 0.12), (w - 0.1, run_ + ST["landing"] - 0.12))):
        base = below[0] if below else z0; q = kit.panel(f"{name}.p{i}", "column", "steelColumn", (*F(x, y), (base + zm - 0.2) / 2), F.angle, 0, (0.14, zm - 0.2 - base, 0.14), k, supports=below[1] if below else None); posts.append(q.name)
        q.mesh(None, True).box((-0.07, -0.07, -(zm - 0.2 - base) / 2), (0.07, 0.07, (zm - 0.2 - base) / 2), DARKSTEEL, "z- z+")
    c = [F(-w, run_), F(w, run_), F(w, run_ + ST["landing"]), F(-w, run_ + ST["landing"])]; p = slab4(kit, b, f"{name}.land", c, zm, 0.2, "slab", k + 1, tread, side, side, supports=",".join(posts))
    b.stairs(f"{name}.b", F(off, run_, zm), F(off, 0, z1), wide, k + 1, under=side, open_sides=(-1,), supports=p.name, **look)
    b.rail(f"{name}.r", F(-gap / 2 + 0.04, run_ + 0.05), F(gap / 2 - 0.04, run_ + 0.05), zm, k + 1, rail=RAIL, supports=p.name)
    return zm, p.name
def wellhole(): run_ = (L[1] - L[0]) / 2 / math.tan(math.radians(ST["slope"])); w = ST["gap"] / 2 + ST["wide"] + 0.06; return (-w, 0.0, w, run_ + ST["landing"] + 0.02)
SD = wellhole()[3] + T + 0.06; S1, S2 = turned(J1, 0, SD, math.pi), turned(J2, 0, SD, math.pi)
def hole_in(G, F, q):
    p = [inv(F, G(u, v)) for u in (q[0], q[2]) for v in (q[1], q[3])]; return (min(t[0] for t in p), min(t[1] for t in p), max(t[0] for t in p), max(t[1] for t in p))

def thresholds():
    """The floor inside the thickness of an outer wall, so that one steps on something in a doorway."""
    for f, at_, w, lo, k in DOORS_OUT:
        x, y, _ = f.point(at_, -T / 2 + 0.02); d = 0.5; kit.panel(s.name("sill"), "floor", "slab", (x, y, lo - 0.065), f.yaw, 0, (w, 0.12, d), k, supports=None if k == 0 else f"{f.name}.{k}.{SILLS[f.name, k, at_]}").mesh((x, y, lo - 0.005)).face([(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0)], CONC, (0, 0, 1))
SILLS = {}
FARROOFS = []
def far(m):
    """The silhouette from more than 300 m: walls, rows of windows as one dark stroke each, roofs."""
    for name, (f, ks, foot, paint) in FRONTS.items():
        n = f.length
        if n < 1.2: continue
        def side(s0, s1, lo, hi, mat, out=0.0): a, z = f.point(s0, out), f.point(s1, out); m.quad((a[0], a[1], lo), (z[0], z[1], lo), (z[0], z[1], hi), (a[0], a[1], hi), mat, (a[1] - z[1], z[0] - a[0], 0))
        side(0, n, foot, TOP + PAR, paint(ks[-1], n / 2))
        if n > 6:
            for k in ks: e = max(1, round(n / 13)); [side(n * i / e + 0.9, n * (i + 1) / e - 0.9, L[k] + 0.85, L[k] + 2.2, "paint#5a5a56@0.1", 0.05) for i in range(e)]
    for q in cells(OUTLINE, 40): m.face([(*p, TOP) for p in (q if area2(q) > 0 else q[::-1])], ROOF, (0, 0, 1))
def finish():
    for p in kit.panels:  # a doorstep up to 0.2 m high must not close the doorway for a body that still stands in front of it
        o = p.props.get("opening")
        if p.kind == "wall" and o and any(abs(p.center[2] + o[1] - z) < 0.05 for z in L): o = list(o); o[1] = round(o[1] - 0.2, 4); p.props["opening"] = o
    kit.far.append(far); h.finish()
    if "--count" in sys.argv:
        from collections import Counter
        import re
        n, c = Counter(), Counter()
        for p in kit.panels:
            c[re.sub(r"[\d.\-]+.*", "", p.name) + ":" + p.kind] += 1
            for (_, i, tag), m in p.meshes.items(): n[("in " if i else "out ") + re.sub(r"[\d.\-]+.*", "", p.name)] += m.triangles
        print(n.most_common(40)); print(c.most_common(60)); print(Counter(p.kind for p in kit.panels))
