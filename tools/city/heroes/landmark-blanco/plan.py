# Floors, corridors, joints and stairs: what is needed to walk through the hall.

# ---- Outer walls.
def lower(k, i, first): return k < 2 and i < first
def back(g, first=0): return lambda k, i: None if lower(k, i, first) else window(i * 3 + k * 5)
HIGH = dict(window(1), w=2.3, h=0.86, sill=1.68, cols=2, rows=1, blind=0)  # over the landings, which cross the storeys
def court(g): return lambda k, i: window(i * 3 + k * 5 + 1)
WF = min(land(*W.F(u, -0.6)) for u in range(0, 60, 3)) - 0.9; DEEP = min(WF, -2.1)
low3, all5 = (2, 3, 4), (0, 1, 2, 3, 4)
front("wb", all5, along(W, back(W, 2), 57.48, True), DEEP); front("mb", all5, along(M, lambda k, i: door(1.8, at=0) if k == 0 and i == 8 else window(i * 3 + k * 5 + 2) if i >= 0 else window(4, w=0.9), 57.6, True), DEEP); front("eb", all5, along(E, back(E), 52.3, True), DEEP)
front("ia", all5, lambda k, n: [(0, n, dict(door(1.8), at=n / 2) if k == 0 else dict(big(2.0, 1.7, 0.7), at=n / 2))], DEEP); front("ib", all5, lambda k, n: [(0, n, dict(HIGH, at=n / 2))], DEEP); front("ic", all5, lambda k, n: [(0, n, dict(window(k), at=n / 2))], DEEP)
front("ja", all5, lambda k, n: [(0, 3.4, dict(door(1.8), at=1.75) if k == 0 else dict(big(2.0, 1.7, 0.7), at=1.75)), *[(3.4 + q, 3.4 + e, dict(o, at=3.4 + o["at"])) for q, e, o in even_(n - 3.4, 3.3, lambda i: window(i + k * 3))]], DEEP)
front("jb", all5, lambda k, n: [(0, 1.98, None), (1.98, n - 1.98, dict(HIGH, at=n / 2)), (n - 1.98, n, None)], DEEP); front("jc", all5, lambda k, n: even_(n, 3.3, lambda i: window(i * 2 + k)), DEEP)
def wend(k, n):
    row = [(0, 3.3, None), (3.3, 6.6, None if k < 2 else dict(window(k + 1), at=4.95)), (6.6, 9.9, None if k < 2 else dict(window(k + 5), at=8.25))]
    return row if k < 2 else row + [(9.9, 13.2, dict(window(k + 3), at=11.55)), (13.2, 17.6, dict(window(k + 6), at=15.4)), (17.6, n, dict(door(1.8), at=19.8) if k == 2 else dict(window(k), at=19.8))]
front("wend", low3, lambda k, n: wend(k, n), 0.4)
def eend(k, n):  # from the lawn's corner down to the back
    row = [(0, 4.4, dict(window(k), at=2.2) if k > 1 else None), (4.4, 7.7, dict(window(k + 6), at=6.05) if k > 1 else None), (7.7, 11.2, dict(window(k + 2), at=9.45) if k > 1 else None), (11.2, 14.6, dict(window(k + 3), at=12.9) if k else None), (14.6, 17.9, dict(window(k + 5), at=16.25)), (17.9, n, dict(door(1.8), at=19.8) if k == 0 else dict(window(k), at=19.8))]
    return row
front("eend", all5, eend, DEEP)
COURTFOOT = 0.4
for n_, g, u0 in (("wc", W, 0.0), ("wd", W, NICHE[W][1]), ("mc", M, inv(M.F, PE)[0]), ("md", M, NICHE[M][1]), ("ec", E, -0.9), ("ed", E, NICHE[E][1])): front(n_, low3, along(g, court(g), u0, False), COURTFOOT)
for g, t in ((W, "wn"), (M, "mn"), (E, "en")):
    for j in range(3): front(f"{t}{j}", low3, (lambda k, n: [(0, n, dict(door(1.8), at=n / 2))]) if j == 1 else (lambda k, n: even_(n, 3.0)), COURTFOOT)
for n_ in ("pw", "pe"): front(n_, low3, lambda k, n: [(0, n, None)], COURTFOOT, lambda k, s_: BUFF)
def portals(k, n): e = n / 3; return [(e * i, e * (i + 1), dict(door(2.3, 2.45), at=e * (i + 0.5)) if k == 2 else dict(big(2.3, 2.3, 0.0), at=e * (i + 0.5)) if k == 3 else None) for i in range(3)]
front("pf", low3, portals, COURTFOOT, lambda k, s_: BUFF)
front("qq", low3, lambda k, n: [(0, n, dict(door(2.0), at=n / 2) if k == 2 else dict(big(2.6), at=n / 2))], COURTFOOT, lambda k, s_: BUFF)

# The west end has no lower floors in its first two bays, only earth: its wall goes down to where the ground is.
f_ = FRONTS["wend"][0]
for j, (s0, s1) in enumerate(((0, 6.6), (6.6, 13.2))): p = f_.panel(f"wbase.{j}", s0, s1, DEEP, 0.4, "concrete", T, 0); f_.mesh(p).sweep([(0.04, DEEP), (0.04, 0.4), (0, 0.4)], s0, s1, PLINTH, f_.mitre0 if j == 0 else 0, 0)

# ---- The wall that keeps the hill out of the two lower floors.
HOLD_T = 0.3
def hold(name, a, z, n=None):
    """The hill is on the left of the way from a to z; the corridor sees the right side."""
    l = math.dist(a, z); n = n or max(1, round(l / 6.6)); d = ((z[0] - a[0]) / l, (z[1] - a[1]) / l); yaw = math.atan2(d[1], d[0])
    for k, z0, z1 in ((0, L[0] - 0.7, HI[0]), (1, HI[0], HI[1])):
        for i in range(n):
            s0, s1 = l * i / n, l * (i + 1) / n; mid = (s0 + s1) / 2; q = f"{name}.{k}.{i}"
            p = kit.panel(q, "wall", "concrete", (a[0] + d[0] * mid - d[1] * HOLD_T / 2, a[1] + d[1] * mid + d[0] * HOLD_T / 2, (z0 + z1) / 2), yaw, 0, (s1 - s0, z1 - z0, HOLD_T), k, supports=None if k == 0 else f"{name}.0.{i}")
            m = p.mesh((*a, 0.0), True); lo = L[k]; m.upright([(s0, lo), (s1, lo), (s1, HI[k]), (s0, HI[k])], 0, HOLD, -1); m.upright([(s0, lo), (s1, lo), (s1, lo + 0.12), (s0, lo + 0.12)], -0.008, SKIRT, -1)
            for e in (s0 + 0.9, s1 - 0.9): m.upright([(e - 0.02, lo + 0.12), (e + 0.02, lo + 0.12), (e + 0.02, HI[k]), (e - 0.02, HI[k])], -0.004, "concrete#6f6b63@0.4", -1)  # joints of the pour
            HOLDS.setdefault(k, []).append((q, (a[0] + d[0] * s0, a[1] + d[1] * s0), (a[0] + d[0] * s1, a[1] + d[1] * s1)))
wa, ma, mb_, ea, eb_ = W.runs["a"], M.runs["a"], M.runs["b"], E.runs["a"], E.runs["b"]; wf, m1, m2, e1, e2 = wa[2] + C2, ma[2] + C2, mb_[2] + C2, ea[2] + C2, eb_[2] + C2
hold("hw0", W.F(6.6, T), W.F(6.6, wf), 2); hold("hw1", W.F(6.6, wf), W.F(46.2, wf)); hold("hj1", W.F(46.2, wf), M.F(4.8, m1), 4); hold("hm1", M.F(4.8, m1), M.F(34.5, m1)); hold("hm2", M.F(34.5, m1), M.F(34.5, m2), 1); hold("hm3", M.F(34.5, m2), M.F(57.6, m2))
hold("hj2", M.F(57.6, m2), E.F(-0.5, e1), 3); hold("he1", E.F(-0.5, e1), E.F(25.9, e1)); hold("he2", E.F(25.9, e1), E.F(25.9, e2), 1); hold("he3", E.F(25.9, e2), E.F(52.3 - T, e2))

# ---- The two joints. Each is a hall with the stair at the outer wall, a room on both sides of it and the way into the wings.
def hits(p, a, J, u):
    """Where the line through p in direction a crosses the line u of J."""
    q = inv(J, p); d = a - J.angle; t = (u - q[0]) / math.cos(d); return J(u, q[1] + t * math.sin(d))
def outer_v(J, u):
    """The inner face of the outer wall on the line u of J."""
    v = -9.0
    while True:
        p = J(u, v); q = inv(J, p)
        ins = sum(((a[1] > p[1]) != (z[1] > p[1])) and p[0] < (z[0] - a[0]) * (p[1] - a[1]) / (z[1] - a[1]) + a[0] for a, z in zip(OUTLINE, OUTLINE[1:] + OUTLINE[:1])) % 2
        if ins:
            for a, z in zip(OUTLINE, OUTLINE[1:] + OUTLINE[:1]):
                l = math.dist(a, z); t = ((p[0] - a[0]) * (z[0] - a[0]) + (p[1] - a[1]) * (z[1] - a[1])) / l / l
                if math.dist(p, (a[0] + (z[0] - a[0]) * min(max(t, 0), 1), a[1] + (z[1] - a[1]) * min(max(t, 0), 1))) < T: break
            else: return v
        v += 0.02
class Joint:
    def __init__(self, name, J, S, gl, cl, gr, cr, uL, uR, mid):
        self.name, self.J, self.S, self.gl, self.gr, self.uL, self.uR = name, J, S, gl, gr, uL, uR; ul, ur = gl.u1, gr.u0
        self.bL, self.fL, self.bR, self.fR = gl.F(ul, cl - C2), gl.F(ul, cl + C2), gr.F(ur, cr - C2), gr.F(ur, cr + C2); self.cl, self.cr = cl, cr
        self.kL, self.kR = hits(self.bL, gl.F.angle, J, uL), hits(self.bR, gr.F.angle, J, uR); self.oL, self.oR = J(uL, outer_v(J, uL)), J(uR, outer_v(J, uR))
        self.back = [gl.F(ul, 0), *mid, gr.F(ur, 0), self.fR, self.fL]; a = math.atan2(self.fR[1] - self.fL[1], self.fR[0] - self.fL[0]); self.line = lambda u: hits(self.fL, a, J, u)
H1 = Joint("i", J1, S1, W, wa[2], M, ma[2], -5.2, 7.4, [A37, A39, A40, A42]); H2 = Joint("j", J2, S2, M, mb_[2], E, ea[2], -7.4, 7.4, [A44, A0]); HUBS = (H1, H2)
w_ = wellhole()[2]; CHUTE = (7.47, 5.6, 8.5, 6.6)  # in the axes of J2: a shaft beside the stair hall, from the top floor to the laundry

# ---- Columns.
for g in WINGS:
    for tag, run_ in g.runs.items():
        if len(run_) < 3: continue
        u0, u1, c = run_; n = math.ceil((u1 - u0) / 6.6 - 0.01); us = [min(u0 + 6.6 * i, u1) for i in range(n + 1)]
        for i, u in enumerate(us):
            if (g, tag) == (W, "a") and i == 0: pass
            for k in range(5): column(f"c{g.name}{tag}{i}b{k}", *g.F(u, c - C2 - 0.12), g.F.angle, k)
            for k in (2, 3, 4): column(f"c{g.name}{tag}{i}f{k}", *g.F(u, c + C2 + 0.12), g.F.angle, k)
for J_ in HUBS:
    J = J_.J; vb = SD + 0.22
    for t, u, v in (("a", -w_ - 0.2, vb), ("b", w_ + 0.2, vb), ("c", *inv(J, J_.kL)), ("d", *inv(J, J_.kR))):
        for k in range(5): column(f"c{J_.name}{t}{k}", *J(u, v), J.angle, k)
    for t, u in (("e", -3.2), ("f", 3.2)):
        for k in (2, 3, 4): column(f"c{J_.name}{t}{k}", *J_.line(u), J.angle, k)
LOB = (-6.0, -8.1, 6.0, -0.4)  # the hole in the gallery
for i, (x, y) in enumerate(((-6.35, -8.25), (-2.1, -8.25), (2.1, -8.25), (6.35, -8.25), (-6.35, -3.0), (6.35, -3.0))):
    for k in (2, 3, 4): column(f"clob{i}{k}", x, y, 0, k, 0.5, BUFF)
for k in (2, 3, 4): column(f"cwx{k}", *W.F(6.6, 9.9), W.F.angle, k); column(f"cwv{k}", *W.F(6.6, 15.4), W.F.angle, k); column(f"cwy{k}", *W.F(7.84, 15.4), W.F.angle, k); column(f"cwz{k}", *W.F(13.05, 15.4), W.F.angle, k)
for k in range(5): column(f"cex{k}", *E.F(45.7, eb_[2] - C2 - 0.12), E.F.angle, k)
for k in (2, 3, 4): column(f"cey{k}", *E.F(44.6, 15.4), E.F.angle, k); column(f"cez{k}", *E.F(39.25, 15.4), E.F.angle, k)
for k in range(5): column(f"cmk{k}", *M.F(27.9, 8.48), M.F.angle, k); column(f"cek{k}", *E.F(19.3, 8.28), E.F.angle, k)

# ---- The repair shaft: a stack of bathrooms in the west wing was opened after a pipe burst. The builders' stair in it goes from the bottom to the roof.
def modules(g, tag): u0, u1 = g.runs[tag][:2]; n = math.ceil((u1 - u0) / 6.6 - 0.01); return [(i, u0 + 6.6 * i, min(u0 + 6.6 * (i + 1), u1)) for i in range(n)]
def modframe(g, tag, side, i):
    """Axes of a pair of rooms: x along the corridor, y away from it."""
    _, u0, u1 = modules(g, tag)[i]; c = g.runs[tag][2]; return turned(g.F, u1, c - C2, math.pi) if side == "b" else turned(g.F, u0, c + C2)
def moddepth(g, tag, side): c = g.runs[tag][2]; return (c - C2 if side == "b" else g.D - c - C2) - T
SHAFT = modframe(W, "a", "b", 2); SWIDE, SLAND, SSLOPE = 1.05, 1.15, 37.0; SF = turned(SHAFT, 5.1, 3.3)
SHOLE = hole_in(SF, W.F, well(0, 0, L[0], L[1], SWIDE, SLAND, SSLOPE))

# ---- Slabs of the wings.
def look_floor(k, what): return ROOF if k == 5 else what
def slabs(g):
    F = g.F
    for k, z in enumerate(LV):
        un = CEIL if k else None; low = k < 2; sup = rests(k) if k else None; more = dict(thick=0.5) if k == 0 else {}
        grade = dict(thick=z - 0.58, storey=0, supports=None, under=None, health=4000) if k == 2 else dict(supports=sup, under=un)  # the hill itself carries the lawn side of floor three
        for tag, run_ in g.runs.items():
            u0, u1 = run_[:2]
            if len(run_) == 3:
                c = run_[2]
                for i, a, z_ in modules(g, tag):
                    hole = [SHOLE] if k and g is W and tag == "a" and i == 2 else []
                    cell(f"{g.name}{tag}b{k}{i}", rect(a, 0.02, z_, c - C2), z, k, look_floor(k, PLANK), un, sup, hole, F=F, **more)
                    cell(f"{g.name}{tag}c{k}{i}", rect(a, c - C2, z_, c + C2), z, k, look_floor(k, TILE if k == 0 else CARPET), un, sup, F=F, **more)
                    if not low: cell(f"{g.name}{tag}f{k}{i}", rect(a, c + C2, z_, g.D - 0.02), z, k, look_floor(k, PLANK), F=F, **grade)
            elif tag == "knee":
                lo, hi = (8.6, m1) if g is M else (8.4, e1); deep = NICHE[M][2] - 0.02 if g is M else E.D - 0.02
                cell(f"{g.name}kb{k}", rect(u0, 0.02, u1, lo), z, k, look_floor(k, PLANK), un, sup, F=F, **more); cell(f"{g.name}kc{k}", rect(u0, lo, u1, hi), z, k, look_floor(k, CARPET if k else TILE), un, sup, F=F, **more)
                if not low: cell(f"{g.name}kf{k}", rect(u0, hi, u1, deep), z, k, look_floor(k, CARPET), F=F, **grade)
            else:
                n0, n1, nv = NICHE[g]; c = 9.9 if g is W else 8.4; split = 6.6 if g is W else 45.7
                if g is W:
                    if not low:
                        for j, q in enumerate((rect(0.02, 0.02, 6.6, c), rect(0.02, c, 6.6, g.D - 0.02), rect(6.6, wf, n0, g.D - 0.02), rect(n0, wf, 13.2, nv - 0.02))): cell(f"weo{k}{j}", q, z, k, look_floor(k, PLANK), F=F, **grade)
                    cell(f"web{k}", rect(6.6, 0.02, 13.2, c), z, k, look_floor(k, PLANK), un, sup, F=F, **more); cell(f"wec{k}", rect(6.6, c, 13.2, wf), z, k, look_floor(k, PLANK), un, sup, F=F, **more)
                else:
                    for j, (a, z_) in enumerate(((u0, split), (split, u1 - 0.02))): cell(f"eeb{k}{j}", rect(a, 0.02, z_, c), z, k, look_floor(k, PLANK), un, sup, F=F, **more); cell(f"eec{k}{j}", rect(a, c, z_, e2), z, k, look_floor(k, PLANK), un, sup, F=F, **more)
                    if not low: cell(f"eeg{k}", rect(u0, e2, n1, nv - 0.02), z, k, look_floor(k, PLANK), F=F, **grade); cell(f"eef{k}", rect(n1, e2, u1 - 0.02, g.D - 0.02), z, k, look_floor(k, PLANK), F=F, **grade)

# ---- Slabs of the joints: convex shapes chopped along lines of the joint's own axes.
from kit import clip  # noqa: E402
def chop(poly, J, us=(), vs=()):
    q = [inv(J, p) for p in poly]; q = q if area2(q) > 0 else q[::-1]; out = [q]
    for ax, marks in ((0, us), (1, vs)):
        for m_ in marks:
            nxt = []
            for c in out:
                for sg in (1, -1):
                    piece = clip(c, sg * (1 - ax), sg * ax, sg * m_)
                    if len(piece) > 2 and abs(area2(piece)) > 0.05: nxt.append(piece)
            out = nxt
    return out
def mid_(c): return (sum(p[0] for p in c) / len(c), sum(p[1] for p in c) / len(c))
def jslabs(J_):
    J = J_.J; hole = (-w_, -9, w_, SD)
    for k, z in enumerate(LV):
        un = CEIL if k else None; sup = rests(k) if k else None; more = dict(thick=0.5) if k == 0 else {}; n = 0
        def lay(pieces_, over, tag, **kw):
            nonlocal n
            for c in pieces_:
                u, v = mid_(c)
                if k and hole[0] < u < hole[2] and hole[1] < v < hole[3]: continue
                if k and J_ is H2 and CHUTE[0] - 0.1 < u < CHUTE[2] and CHUTE[1] < v < CHUTE[3]: continue
                cell(f"{J_.name}{tag}{k}{n}", c, z, k, look_floor(k, over), F=J, **{**dict(supports=sup, under=un), **more, **kw}); n += 1
        big_ = J_.back; left = chop(big_, J, (J_.uL, J_.uR))
        for q in left:
            u = mid_(q)[0]
            if u < J_.uL: lay([q], PLANK, "l")
            elif u > J_.uR:
                if J_ is H2: a, *rest = sorted(chop([J(*p) for p in q], J, (CHUTE[2],)), key=lambda c: mid_(c)[0]); lay(chop([J(*p) for p in a], J, (), (CHUTE[1], CHUTE[3])), PLANK, "r"); lay(rest, PLANK, "r")
                else: lay([q], PLANK, "r")
            else: lay(chop([J(*p) for p in q], J, (-w_, w_), (SD,)), TILE, "h")
        if k < 2: continue
        grade = dict(thick=z - 0.58, storey=0, supports=None, under=None, health=4000) if k == 2 else {}
        if J_ is H1:
            yl = lambda x: J_.line(x - J.x); x0, x1 = -6.26, 6.26
            lay([[inv(J, p) for p in q] for q in ([J_.fL, yl(x0), PW, W.F(46.2, W.D)], [yl(x1), J_.fR, M.F(4.8, M.D), PE])], PLANK, "s", **grade)
            mid = chop([yl(x0), yl(x1), (x1, 0.0), (x0, 0.0)], J, (), (LOB[1] - J.y,))
            for q in mid:
                if mid_(q)[1] < LOB[1] - J.y: lay([q], PLANK, "g", **grade)
                elif k != 3: lay(chop([J(*p) for p in q], J, (0.0 - J.x,)), PLANK, "m", **grade)
                else: lay([c for c in chop([J(*p) for p in q], J, (LOB[0] - J.x, LOB[2] - J.x)) if abs(mid_(c)[0] + J.x) > 5.9], PLANK, "m")
        else: lay(chop([J_.fL, J_.fR, E.F(-0.5, E.D), Q2, Q1, M.F(57.6, M.D)], J, (-1.0,)), PLANK, "s", **grade)
for g in WINGS: slabs(g)
for J_ in HUBS: jslabs(J_)

# ---- Stairs: the two wells and the builders' stair.
for J_ in HUBS:
    S, below = J_.S, None
    for k in range(5): below = wellstair(f"s{J_.name}{k}", S, LV[k], LV[k + 1], k, below=below)
    for k in range(1, 6):
        b.rail(f"r{J_.name}m{k}", S(-ST["gap"] / 2, -0.05), S(ST["gap"] / 2, -0.05), LV[k], k, rail=RAIL)
        if k < 5:
            for t, o in (("l", -1), ("r", 1)): b.rail(f"r{J_.name}{t}{k}", S(o * (w_ + 0.05), 0.0), S(o * (w_ + 0.05), SD - 0.5), LV[k], k, rail=RAIL)
PIPE = {"top": "steel#b9a14a@0.3", "bars": "steel#8e9092@0.3", "steel": True}
for k in range(5):
    switchback(h, f"rs{k}", SF, 0, 0, LV[k], LV[k + 1], k, wide=SWIDE, landing=SLAND, slope=SSLOPE, tread="osb#b08d5a@0.4", side="lumber#94754a@0.35", rail=PIPE)
    b.rail(f"rsr{k}", SF(-SWIDE - 0.14, 0.05), SF(-SWIDE - 0.14, 3.0), LV[k + 1], k + 1, rail=PIPE)

# ---- Corridors. Pairs of rooms behind them; `OPEN` says which can be entered and what is in them.
OPEN = {}
def suite(g, tag, side, i, k, kind): OPEN[g, tag, side, i, k] = kind
for k in range(5): suite(W, "a", "b", 2, k, "shaft")
SUITEDOOR = lambda at_, hinge=0, leaf="open": {"at": at_, "wide": 1.1, "high": 2.08, "leaf": leaf, "hinge": hinge, "swing": -1, "angle": 84}
if (HERE / "suites.py").exists(): run(HERE / "suites.py")
SHUT = []  # doors that never open: (frame looking into the corridor, storey, number)
def corridor(g, tag, k):
    u0, u1, c = g.runs[tag]; z, hi = L[k], HI[k]
    for side in ("b", "f") if k > 1 else ("b",):
        for i, a, z_ in modules(g, tag):
            G = modframe(g, tag, side, i); w = z_ - a; kind = OPEN.get((g, tag, side, i, k)); name = f"{g.name}{tag}w{side}{k}{i}"
            if side == "f": p, q = G(0, 0.07), G(w, 0.07); left, right = 1 if kind else 0, 1  # corridor on the right
            else: p, q = G(w, 0.07), G(0, 0.07); left, right = 1, 1 if kind else 0
            flip = (lambda s_: s_) if side == "f" else (lambda s_: w - s_); drs = []
            if kind:
                for x, hg in ((0.68, 0), (w - 0.68, 1)): drs.append({**SUITEDOOR(flip(x), hg if side == "f" else 1 - hg), "swing": 1 if side == "f" else -1})
            made = r.wall(name, p, q, z, hi, k, drs, left=left, right=right, step=6.8)
            if not kind:
                for x in ((0.95, w - 0.95) if w > 4 else (w / 2,)): SHUT.append((turned(G, x, 0.0, math.pi), k, made[0], g, side, i))
def suitewalls(g, tag, side, i, k, kind):
    G = modframe(g, tag, side, i); _, a, z_ = modules(g, tag)[i]; w, deep = z_ - a, moddepth(g, tag, side); z, hi = L[k], HI[k]; n = f"{g.name}{tag}r{side}{k}{i}"
    for t, x, nb in (("a", 0.0, -1), ("z", w, 1)):
        j = i + nb if side == "f" else i - nb; other = OPEN.get((g, tag, side, j, k)); key = (g, tag, side, min(i, j), max(i, j), k)
        if key in SIDES: continue
        SIDES.add(key); knock = KNOCK.get(key)
        r.wall(n + t, G(x, 0.14), G(x, deep), z, hi, k, [{"at": knock - 0.14, "wide": 1.15, "high": 2.0, "leaf": None, "rough": True, "casing": 0.0}] if knock else (), left=1 if t == "z" or other else 0, right=1 if t == "a" or other else 0)
    ROOMS[kind](g, G, w, deep, k, n)
SIDES, KNOCK = set(), dict(globals().get("KNOCKS", {}))
BATH = 3.0
def suite_plain(g, G, w, deep, k, n, divide=True, bath=True):
    z, hi = L[k], HI[k]; W_ = lambda tag, x0, y0, x1, y1, doors=(), **more: r.wall(n + tag, G(x0, y0), G(x1, y1), z, hi, k, doors, **more)
    gap_ = lambda at_: {"at": at_, "wide": 1.25, "high": 2.06, "leaf": None}
    if bath: W_("c", 1.32, 0.14, 1.32, BATH, [gap_(1.95)]); W_("d", w - 1.32, 0.14, w - 1.32, BATH, [gap_(1.95)]); W_("e", 1.32, BATH, w - 1.32, BATH)
    if divide: W_("m", w / 2, BATH, w / 2, deep, [{"at": 5.6 - BATH, "wide": 1.15, "high": 2.0, "leaf": None, "rough": True, "casing": 0.0}] if divide == "hole" else ())
def suite_shaft(g, G, w, deep, k, n):
    pass
ROOMS = {"shaft": suite_shaft, "plain": suite_plain, "hole": lambda *a: suite_plain(*a, divide="hole"), "open": lambda *a: suite_plain(*a, divide=False)}
def nook(side, *more): return more
def joints_(J_):
    n, J, gl, gr = J_.name, J_.J, J_.gl, J_.gr
    for k in range(5):
        z, hi = L[k], HI[k]; ul, ur = gl.u1, gr.u0
        lead = lambda at_: {"at": at_, "wide": 1.0, "high": 2.08, "leaf": "open", "hinge": 0, "swing": -1, "angle": 84}
        d1, d2 = math.dist(J_.kL, J_.oL), math.dist(J_.kR, J_.oR)
        r.wall(f"{n}wa{k}", J_.bL, J_.kL, z, hi, k, [lead(2.0)] if math.dist(J_.bL, J_.kL) > 4 else (), right=1); r.wall(f"{n}wb{k}", J_.kL, J_.oL, z, hi, k, [lead(d1 * 0.4)], right=1)
        r.wall(f"{n}wc{k}", J_.oR, J_.kR, z, hi, k, [lead(1.6)] if J_ is H2 else (), right=1 if J_ is H2 else 0); r.wall(f"{n}wd{k}", J_.kR, J_.bR, z, hi, k, [lead(math.dist(J_.kR, J_.bR) - 1.6)] if J_ is H2 else (), right=1 if J_ is H2 else 0)
        for g, u, c in ((gl, ul, J_.cl), (gr, ur, J_.cr)):
            r.firedoor(f"{n}{g.name}fd{k}", turned(g.F, u, c), C2, z, hi, k); r.wall(f"{n}{g.name}xb{k}", g.F(u, T), g.F(u, c - C2 - 0.3), z, hi, k, left=0 if g is gr else 0, right=1 if g is gl else 0, step=12)
            if k > 1: r.wall(f"{n}{g.name}xf{k}", g.F(u, c + C2 + 0.3), g.F(u, g.D - T), z, hi, k, step=12, left=0 if g is gl else 1, right=1 if g is gl else 0)
        if k < 2 or (J_ is H1 and k == 3): continue
        l = math.dist(J_.fL, J_.fR); a = (J_.fR[0] - J_.fL[0]) / l, (J_.fR[1] - J_.fL[1]) / l; at_ = lambda s_: (J_.fL[0] + a[0] * s_, J_.fL[1] + a[1] * s_)
        wide_ = lambda s_, w=2.4: {"at": s_, "wide": w, "high": 2.2, "leaf": None, "casing": 0.1}
        dr = [wide_(6.0), wide_(15.2, 3.0), wide_(20.5)] if J_ is H1 and k == 2 else [{**wide_(15.2, 1.7), "leaf": "open", "two": True, "panels": "slot", "swing": 1}] if J_ is H1 else [wide_(l * 0.35), wide_(l * 0.65)] if k == 2 else [{**wide_(l * 0.35, 1.7), "leaf": "open", "two": True, "panels": "slot", "swing": 1}, wide_(l * 0.75, 1.0)]
        r.wall(f"{n}wf{k}", at_(0.2), at_(l - 0.2), z, hi, k, dr, step=6.0)
for k in range(5):
    for g in WINGS:
        for tag in g.runs:
            if len(g.runs[tag]) == 3: corridor(g, tag, k)
for J_ in HUBS: joints_(J_)
# Behind every fire door a piece of wall with the notice board stands across the way, so that nobody looks from one wing into the next.
def stubs():
    for J_ in HUBS:
        for g, u, v0, v1 in ((J_.gl, J_.gl.u1 + (5.0 if J_ is H1 else 3.4), J_.cl - C2 + 0.07, J_.cl + (1.25 if J_ is H1 else 1.3)), (J_.gr, J_.gr.u0 - (5.0 if J_ is H1 else 3.4), J_.cr - (1.3 if J_ is H1 else 0.93), J_.cr + (1.1 if J_ is H1 else 1.3))):
            for k in range(5): r.wall(f"{J_.name}{g.name}stub{k}", g.F(u, v0), g.F(u, v1), L[k], HI[k], k, ends=(1, 1))
    for k in range(5):
        r.firedoor(f"mkfd{k}", turned(M.F, 34.5, mb_[2]), C2, L[k], HI[k], k); r.firedoor(f"ekfd{k}", turned(E.F, 25.9, eb_[2]), C2, L[k], HI[k], k)
        if k > 1: r.wall(f"wscreen{k}", W.F(10.4, 9.97), W.F(10.4, 12.1), L[k], HI[k], k, ends=(0, 1))
stubs()
for k in range(5): r.wall(f"jside{k}", J2(-w_ - 0.16, 0.6 + T), J2(-w_ - 0.16, SD + 0.05), L[k], HI[k], k)
for key, kind in OPEN.items(): suitewalls(*key, kind)

# ---- The knees, where the corridor steps aside and nobody sees past, and the rooms at the two ends.
def knees():
    for k in range(5):
        z, hi = L[k], HI[k]; F = M.F; bal = NICHE[M][2] - T; W_ = lambda n, p, q, doors=(), **more: r.wall(f"q{n}{k}", p, q, z, hi, k, doors, **more); d_ = lambda at_, wide=1.0, **m_: {"at": at_, "wide": wide, "high": 2.08, "leaf": "open", "hinge": 0, "swing": -1, "angle": 84, **m_}
        W_("mkb", F(27.9, 8.53), F(34.5, 8.53), [d_(3.3, 1.7, two=True, leaf="shut" if k else "open")] if k == 0 else (), right=1 if k == 0 else 0, step=7)
        W_("mka", F(27.9, 8.6), F(27.9, 11.08), left=0); W_("mkd", F(34.5, m2 + 0.3 if k > 1 else m2 + 0.02), F(34.5, bal if k > 1 else m1), right=0) if k > 1 else None
        if k > 1: W_("mkc", F(27.9, 13.5), F(27.9, bal), left=0)
        if k == 0:
            for t, u in (("l", 27.9), ("r", 34.5)): W_("bike" + t, F(u, T), F(u, 8.46), left=0 if t == "l" else 1, right=1 if t == "l" else 0)
        F = E.F
        W_("ekb", F(19.3, 8.33), F(25.9, 8.33), right=0, step=7); W_("eka", F(19.3, 8.4), F(19.3, 10.88), left=0)
        if k > 1: W_("ekc", F(19.3, 13.3), F(19.3, E.D - T), left=0); W_("ekd", F(25.9, 10.7), F(25.9, E.D - T), right=0)
def ends():
    for k in range(5):
        z, hi = L[k], HI[k]; W_ = lambda n, p, q, doors=(), **more: r.wall(f"q{n}{k}", p, q, z, hi, k, doors, **more); d_ = lambda at_, wide=1.0, **m_: {"at": at_, "wide": wide, "high": 2.08, "leaf": "open", "hinge": 0, "swing": -1, "angle": 84, **m_}
        F = W.F; W_("wxa", F(13.2, T), F(13.2, 9.7), [d_(6.2, leaf=None)] if (W, "a", "b", 0, k) in OPEN else (), right=1 if (W, "a", "b", 0, k) in OPEN else 0); W_("wxd", F(13.2, 10.0), F(13.2, 12.0), [d_(1.0, 1.5, two=True, panels="slot", swing=1)])
        W_("wxm", F(0.4 if k > 1 else 6.62, 9.9), F(13.1, 9.9), [d_(1.9), d_(11.2 if k > 1 else 5.2)] if k > 1 else [d_(3.4)])
        if k > 1: W_("wxb", F(13.2, 12.3), F(13.2, NICHE[W][2] - T), right=0)
        F = E.F; W_("exa", F(39.1, T), F(39.1, 8.1), [d_(5.0, leaf=None)] if (E, "b", "b", 1, k) in OPEN else (), left=1 if (E, "b", "b", 1, k) in OPEN else 0); W_("exd", F(39.1, 8.4), F(39.1, 10.4), [d_(1.0, 1.5, two=True, panels="slot", swing=-1)])
        W_("exm", F(39.2, 8.4), F(52.3 - T, 8.4), [d_(1.9), d_(10.6)])
        if k > 1: W_("exb", F(39.1, 10.7), F(39.1, NICHE[E][2] - T), left=0)
knees(); ends()

# ---- The laundry chute.
for k in range(5):
    x0, y0, x1, y1 = CHUTE; z, hi = L[k], HI[k]
    if k == 0: continue  # it ends under the laundry's ceiling
    for t, p, q, dr in (("a", (x0, y0), (x1, y0), ()), ("b", (x1, y0), (x1, y1), [{"at": 0.5, "wide": 0.72, "high": 1.9, "leaf": None}]), ("c", (x1, y1), (x0, y1), ())): r.wall(f"ch{k}{t}", J2(*p), J2(*q), z, hi, k, dr, thick=0.08, trim=t == "b")

# ---- Balconies: each one shorter than the one below, so that a man on a chest reaches the next.
def balconies():
    for g, t in ((W, "wn"), (M, "mn"), (E, "en")):
        u0, u1, v = NICHE[g]; F = g.F
        for k, deep in ((3, 3.3), (4, 2.1)):
            p = cell(f"bal{g.name}{k}", rect(u0, v, u1, v + deep), L[k], k, CONC, LEDGE, ",".join(f"{t}{j}.{k - 1}.0" for j in range(3)), F=F)[0]; m = p.mesh((0, 0, 0))
            m.quad((*F(u0, v + deep), L[k] - SLAB), (*F(u1, v + deep), L[k] - SLAB), (*F(u1, v + deep), L[k]), (*F(u0, v + deep), L[k]), LEDGE, F.way(0, 1)); m.face([(*F(*q), L[k] - SLAB) for q in ((u0, v), (u1, v), (u1, v + deep), (u0, v + deep))], LEDGE, (0, 0, -1)); m.face([(*F(*q), L[k]) for q in ((u0, v), (u1, v), (u1, v + deep), (u0, v + deep))], CONC, (0, 0, 1))
            c = (u0 + 1.55, u1) if k == 3 else (u0, u1 - 1.55); b.rail(f"balr{g.name}{k}", F(c[0], v + deep - 0.06), F(c[1], v + deep - 0.06), L[k], k, rail=RAIL, supports=p.name)  # 1.5 m of railing are gone, on the left below and on the right above
def chest(name, F, u, v, z, k, w=1.2, d=0.8, hh=1.0, mat="paint#5b6a5c@0.25", **more):
    p = kit.panel(name, "parapet", "woodDoor", (*F(u, v), z + hh / 2), F.angle, 0, (w, hh, d), k, **more); m = p.mesh(None); m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2 - 0.05), mat, "z-"); m.box((-w / 2 - 0.03, -d / 2 - 0.03, hh / 2 - 0.05), (w / 2 + 0.03, d / 2 + 0.03, hh / 2), "paint#46524a@0.25"); return p
balconies()
for g in WINGS:
    u0, u1, v = NICHE[g]; p = cell(f"ter{g.name}", rect(u0, v, u1, g.D + 0.6), L[2] - 0.02, 2, WALK, None, None, F=g.F, thick=L[2] - 0.6, storey=0, health=4000)[0]; m = p.mesh((0, 0, 0)); m.face([(*g.F(*q), L[2] - 0.02) for q in rect(u0, v, u1, g.D + 0.6)], WALK, (0, 0, 1)); a, z_ = g.F(u0, g.D + 0.6), g.F(u1, g.D + 0.6); m.quad((*a, 3.9), (*z_, 3.9), (*z_, L[2] - 0.02), (*a, L[2] - 0.02), KERB, g.F.way(0, 1))
    chest(f"box{g.name}2", g.F, u0 + 0.8, v + 3.3 + 0.62, L[2] - 0.02, 2, hh=1.12, d=0.74); chest(f"box{g.name}3", g.F, u1 - 0.8, v + 2.1 + 0.62, L[3], 3, hh=1.05, d=0.74)

# ---- Roof huts over the stairs.
def hut(name, F, u0, v0, u1, v1, z0, z1, door_side, at_, w=1.3, mat=BUFF, t=0.2):
    c = [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]  # clockwise seen from above
    for i, (p, q) in enumerate(zip(c, c[1:] + c[:1])):
        f = Facade(kit, f"{name}{i}", F(*p), F(*q), 1, 1); n = f.length; o = (at_ - w / 2, z0, at_ + w / 2, z0 + 2.1) if i == door_side else None; row = [(0, n)] if not o else [(0, n)]
        for s0, s1 in row:
            pa = f.panel(f"{name}.{i}", s0, s1, z0, z1, "studStucco", t, 5, opening=o); m = f.mesh(pa); ar = Arch(at_, w / 2, z0 + 2.1, "flat") if o else None
            m.pierced(s0, s1, z0, z1, 0, mat, ar, z0 if o else None); m.pierced(s0 + t, s1 - t, z0, z1, -t, WALL, ar, z0 if o else None, -1)
            if o: m.reveal(ar, z0, -t, 0, TRIM)
            m.sweep([(0, z1 - 0.02), (0.08, z1 - 0.02), (0.08, z1 + 0.12), (-t, z1 + 0.12)], s0, s1, CAP, 1, 1)
    kit.slab(f"{name}.top", *[f_([F(*q)[j] for q in c]) for f_, j in ((min, 0), (min, 1), (max, 0), (max, 1))], z1 + 0.1, 0.2, "steelDeck", 6, ROOF, CEIL, kind="roof", outline=[F(*q) for q in c[::-1]], inside=False)
for J_ in HUBS: hut(f"hut{J_.name}", J_.J, -w_ - 0.35, 0.05, w_ + 0.35, SD + 2.6, TOP, TOP + 2.35, 1, w_ + 0.35)
