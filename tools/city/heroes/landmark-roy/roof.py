"""Roofs: thin brown coping, the blank brick block over stair and lifts, stair heads, the blue roof of the link. Runs inside model.py."""


def parapet(name, a, z, lo_, hi, st, mitre=(1, 1), thick=0.4, wall=BRICK, step=4.4, cope=True, gaps=()):
    """A low wall on the edge of a roof with a thin strip of brown metal on top. `gaps` are metres (from, to) left open."""
    g = Facade(kit, name, a, z, *mitre); spans = []; at = 0.0
    for u, v in [*gaps, (g.length, g.length)]:
        n = max(1, round((u - at) / step)); spans += [(at + (u - at) * i / n, at + (u - at) * (i + 1) / n) for i in range(n)] if u - at > 0.05 else []; at = v
    for j, (s0, s1) in enumerate(spans):
        first, last = s0 < 0.01, s1 > g.length - 0.01; e0, e1 = thick * mitre[0] if first else 0, thick * mitre[1] if last else 0
        p = g.panel(f"{name}.{j}", s0, s1, lo_, hi, "brick", thick, st, kind="parapet"); m = g.mesh(p); m.upright([(s0, lo_), (s1, lo_), (s1, hi), (s0, hi)], 0, wall); m.upright([(s0 + e0, lo_), (s1 - e1, lo_), (s1 - e1, hi), (s0 + e0, hi)], -thick, SOFTBRICK, -1)
        if cope: m.sweep([(-thick - 0.03, hi - 0.05), (-thick - 0.03, hi + 0.05), (0.05, hi + 0.05), (0.05, hi - 0.16), (0, hi - 0.16)], s0, s1, COPE, mitre[0] if first else 0, mitre[1] if last else 0)
        for s_, n_ in ((s0, -1), (s1, 1)):
            if not (first if n_ < 0 else last): continue
            if (mitre[0] if n_ < 0 else mitre[1]) == 0: m.quad((s_, -thick, lo_), (s_, 0, lo_), (s_, 0, hi), (s_, -thick, hi), wall, (n_, 0, 0))


RP = TOP + 0.62
parapet("p.n", (X0, Y1), (X1, Y1), TOP, RP, 5); parapet("p.e", (X1, Y1), (X1, -0.98), TOP, RP, 5, (1, 0)); parapet("p.e2", (X1, -13.9), (X1, Y0), TOP, RP, 5, (0, 1)); parapet("p.s", (X1, Y0), (X0, Y0), TOP, RP, 5); parapet("p.w", (X0, Y0), (X0, Y1), TOP, RP, 5)
parapet("p.nw", (NX0, Y1), (NX0, NY1), NROOF, NROOF + 0.65, 2, (0, 1)); parapet("p.nn", (NX0, NY1), (NX1, NY1), NROOF, NROOF + 0.65, 2); parapet("p.ne", (NX1, NY1), (NX1, Y1), NROOF, NROOF + 0.65, 2, (1, 0))
parapet("p.cs", (LX, Y0), (OUT(Y0), Y0), NROOF, NROOF + 0.65, 2, (1, 0), 0.35); parapet("p.ce", (LX, LY0), (LX, Y0), NROOF, NROOF + 0.65, 2, (0, 1), 0.35)
parapet("p.pn", (OUT(11), 11), (LX, 11), L[1], L[1] + 0.9, 1, (0, 1), 0.35); parapet("p.pe", (LX, 11), (LX, LY1), L[1], L[1] + 0.9, 1, (1, 0), 0.35, gaps=((9.2, 10.6),))


def head(name, ring_, lo_, hi, st, openings, inner=True):
    """Upright walls on a roof round a ring that runs clockwise. `openings` {edge: (middle, wide, high)} are doors."""
    for i, (a, z) in enumerate(zip(ring_, ring_[1:] + ring_[:1])):
        g = Facade(kit, f"{name}{i}", a, z, 1, 1); d = openings.get(i); n = max(1, round(g.length / 3.8)); cuts = [g.length * j / n for j in range(n + 1)]
        if d: cuts = [0.0, max(0.0, d[0] - d[1] / 2 - 0.5), min(g.length, d[0] + d[1] / 2 + 0.5), g.length]
        for j, (s0, s1) in enumerate(zip(cuts, cuts[1:])):
            if s1 - s0 < 0.1: continue
            o = d if d and s0 < d[0] < s1 else None; op = (o[0] - o[1] / 2, lo_, o[0] + o[1] / 2, lo_ + o[2]) if o else None; ar = Arch(o[0], o[1] / 2, op[3], "flat") if o else None
            p = g.panel(f"{name}{i}.{j}", s0, s1, lo_, hi, "studBrick", 0.35, st, opening=op); m = g.mesh(p); m.pierced(s0, s1, lo_, hi, 0, BRICK, ar, lo_); g.mesh(p, True).pierced(s0, s1, lo_, hi, -0.35, BLOCK, ar, lo_, -1)
            m.sweep([(-0.38, hi - 0.05), (-0.38, hi + 0.05), (0.05, hi + 0.05), (0.05, hi - 0.16), (0, hi - 0.16)], s0, s1, COPE, 1 if s0 < 0.01 else 0, 1 if s1 > g.length - 0.01 else 0)
            if o: m.reveal(ar, lo_, -0.35, 0, BRONZE); halls.ajar(m, ar, lo_, -0.12, 1, BRONZE, GLASS, "paint#5b5148@0.2")


# The blank block goes on up to 26 m; its own deck lies a little lower and has a steel stair outside.
TR = [(TX, -12.27), (TX, -0.98), (29.27, -0.98), (29.27, -12.27)]
head("tw", TR, TOP, TOWER, 6, {0: (9.2, 1.2, 2.3)})
P_("tdeck", TR, TOWER, 0.3, "steelDeck", 7, RED, WALL, shown=True, kind="roof", holes=())
parapet("tp.w", TR[0], TR[1], TOWER, 26.0, 7, thick=0.35); parapet("tp.n", TR[1], TR[2], TOWER, 26.0, 7, thick=0.35, gaps=((5.4, 6.7),)); parapet("tp.e", TR[2], TR[3], TOWER, 26.0, 7, thick=0.35); parapet("tp.s", TR[3], TR[0], TOWER, 26.0, 7, thick=0.35)
PIPE = {"top": "paint#d9d8d2@0.2", "bars": "paint#d9d8d2@0.2", "steel": True}
posts = []
for i, (x, y) in enumerate(((26.7, -0.85), (27.8, -0.85), (26.7, 0.45), (27.8, 0.45))):
    q = kit.panel(f"td.p{i}", "column", "steelColumn", (x, y, (TOP + TOWER) / 2 - 0.1), 0, 0, (0.1, TOWER - TOP - 0.2, 0.1), 6); q.mesh(None).box((-0.05, -0.05, -1.6), (0.05, 0.05, 1.6), "steel#8d8f90@0.3", "z- z+"); posts.append(q.name)
p = kit.slab("td.land", 26.6, -0.95, 27.9, 0.55, TOWER, 0.12, "steelDeck", 7, "steel#8d8f90@0.3", "steel#6c6e70@0.3", edge="steel#6c6e70@0.3", inside=False, supports=",".join(posts)); b.floors.append((26.6, -0.95, 27.9, 0.55, TOWER, p))
b.stairs("td.stair", (21.4, -0.25, TOP), (26.6, -0.25, TOWER), 1.2, 7, "steel#8d8f90@0.3", under="steel#6c6e70@0.3", build="steelDeck", open_sides=(1,), rail=PIPE, supports="td.land")
b.rail("td.r1", (26.65, 0.5), (27.85, 0.5), TOWER, 7, rail=PIPE, supports="td.land"); b.rail("td.r2", (27.85, -0.9), (27.85, 0.5), TOWER, 7, rail=PIPE, supports="td.land")
# Head of the stair at the yard end.
SB = [(X0, 5.4), (X0, Y1), (-15.2, Y1), (-15.2, 5.4)]
head("sb.h", SB, TOP, TOP + 2.9, 6, {3: (2.3, 1.2, 2.2)}); P_("sb.top", SB, TOP + 2.75, 0.25, "steelDeck", 7, RED, WALL, shown=True, kind="roof")

# The roof of the link: blue panes over the half toward the twin, a grey deck with vents over the rest.
BLUE, LMID = "paint#3f78b4@0.1", -31.6
LW, LE_ = [(OUT(LY0), LY0), (OUT(LY1), LY1), (LMID, LY1), (LMID, LY0)], [(LMID, LY0), (LMID, LY1), (X0, LY1), (X0, LY0)]
for q in pieces(kit, b, "lroof.g", LW, LTOP, 0.14, "glass", 5, BLUE, None, shown=True, kind="roof", step=2.5):
    x, y, _ = q.center; w, d = q.props["size"][0] / 2, q.props["size"][1] / 2; m = q.mesh((0, 0, 0)); [m.box((x - w, yy - 0.05, LTOP - 0.16), (x + w, yy + 0.05, LTOP + 0.05), "paint#8d9296@0.15", "x- x+") for yy in (y - d + 0.05, y)]; m.box((x - w, y - d, LTOP - 0.16), (x - w + 0.1, y + d, LTOP + 0.05), "paint#8d9296@0.15", "y- y+")
P_("lroof.d", LE_, LTOP, 0.3, "steelDeck", 5, "membrane#a08d86@0.4", WALL, shown=True, kind="roof")
for name, a, z in (("lp.n", (OUT(LY1), LY1), (X0, LY1)), ("lp.s", (X0, LY0), (OUT(LY0), LY0))): parapet(name, a, z, LTOP, LTOP + 0.3, 5, (0, 0), 0.25, BRONZE)
