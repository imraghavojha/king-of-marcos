# The two corners where the wings meet, the two towers beside the lobby, and the stairs at the far ends.
def poly(X, name, ring, k, over, under=WHITE, kind="floor", thick=0.28, open_=()):
    """A floor of any convex shape, in building axes."""
    z = X.L[k]; xs, ys = [p[0] for p in ring], [p[1] for p in ring]; p = kit.slab(f"{X.name}.{name}", min(xs), min(ys), max(xs), max(ys), z, thick, "slab", k, over, None, kind=kind, outline=ring, inside=kind != "roof")
    if k: p.mesh((0, 0, 0), True).face([(x, y, z - thick) for x, y in ring], under, (0, 0, -1))
    for i in open_: a, e = ring[i], ring[(i + 1) % len(ring)]; mx, my = sum(xs) / len(xs), sum(ys) / len(ys); n = (e[1] - a[1], a[0] - e[0]); s_ = 1 if n[0] * (a[0] - mx) + n[1] * (a[1] - my) > 0 else -1; p.mesh((0, 0, 0), True).face([(*a, z - thick), (*e, z - thick), (*e, z), (*a, z)], "paint#d8d0c0@0.15", (n[0] * s_, n[1] * s_, 0))  # an edge that shows
    c = (sum(xs) / len(xs), sum(ys) / len(ys)); b.floors.append((c[0] - 1.4, c[1] - 1.4, c[0] + 1.4, c[1] + 1.4, z, p)); return p

def half(ring, a, c, side):
    """The part of a convex ring on one side of the line a to c."""
    f = lambda p: ((c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0])) * side; out = []
    for p, q in zip(ring, ring[1:] + ring[:1]):
        s0, s1 = f(p), f(q)
        if s0 >= -1e-9: out.append(p)
        if (s0 > 1e-9 and s1 < -1e-9) or (s0 < -1e-9 and s1 > 1e-9): t = s0 / (s0 - s1); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out

def corner(X, Y, name, outer, inner):
    """The room where two wings meet: glass all round its outer side. `outer` runs clockwise, `inner` back again."""
    K = len(X.L) - 1; roof = X.L[-1]; I = Wing(h, name, Frame(), X.L, LOOK); I.faces = []; ring = outer + inner; mid = (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))
    for i, (p, q) in enumerate(zip(ring, ring[1:] + ring[:1])):
        l = math.dist(p, q)
        if i in (len(outer) - 1, len(ring) - 1) or l < 0.3: continue  # the ends of the wings are open
        st = lambda k, i_, l=l, i=i: None if l < 1.9 else dict(w=min(l - 0.8, 2.6), h=2.5 if k == 0 else 1.95, sill=0.5 if k == 0 else 0.55, cols=2, rails=(1.9,) if k == 0 else (), shelf=STONEW, frame=BRONZE if k == 0 else FRAMEW, reveal=RED if k == 0 else BRICK if k < K - 1 else CREAMW)
        f = I.edge(f"w{i}", p, q, 1, range(K), st, lambda k: RED if k == 0 else CREAMW if k == K - 1 else BRICK, foot=-1.2, top=roof + 1.0); I.course(f, X.L[1] - 0.25, 0.3, 0.09, STONEW, 0); I.course(f, X.L[K - 1] - 0.12, 0.2, 0.06, STONEW, K - 1); I.faces.append(f)
    a, c = inner[len(inner) // 2 - 1 if len(inner) > 2 else 0], outer[len(outer) // 2]
    I.parts = [half(ring, a, c, 1), half(ring, a, c, -1)]; I.ring, I.mid = ring, mid
    for k in range(K + 1):
        for j, part in enumerate(I.parts): poly(I, f"f{k}.{j}", part, k, ROOFW if k == K else VINYL if k == 0 else PLANK, kind="roof" if k == K else "floor")
    # Two columns carry the middle, and the walls beside the corridor's mouths close the ends.
    for k in range(K):
        z0, z1 = X.L[k], X.L[k + 1] - 0.28; p = kit.panel(f"{name}.col{k}", "column", "concrete", (*mid, (z0 + z1) / 2), 0, 0, (0.4, z1 - z0, 0.4), k); m = p.mesh((0, 0, 0), True); m.tube((*mid, z0), (*mid, z1), 0.23, PALE, 10, caps=False); m.lathe([(0.27, 0), (0.27, 0.12), (0.23, 0.12)], (*mid, z0), "paint#5a4a3e@0.15", 10)
    return I

NX = lambda u, v: N.F(u, v); EX = lambda u, v: E.F(u, v)
CE = corner(N, E, "ce", [NX(57.05, 12.4), (38.55, 28.08), (41.37, 27.26), (43.58, 26.12), (45.51, 24.0), EX(0, 9.0), EX(0, 12.4)][:6], [EX(0, 0), NX(57.05, 0)])
E.edge("st", (0, 9.0), (0, 12.4), 1, range(6), None, lambda k: RED if k == 0 else CREAMW if k == 5 else BRICK, foot=-1.2, top=CH[-1] + 1.0)
SX, WX = lambda u, v: S.F(u, v), lambda u, v: W.F(u, v)
CW = corner(S, W, "cw", [SX(61.93, 12.2), (-14.85, -38.16), (-17.15, -37.1), (-19.3, -34.9), WX(0, 9.3)], [WX(0, 0), SX(61.93, 0)])
W.edge("st", (0, 9.3), (0, 12.3), 1, range(7), None, lambda k: RED if k == 0 else CREAMW if k == 6 else BRICK, foot=-1.2, top=GA[-1] + 1.0)

def hip(X, name, u0, v0, u1, v1, z, high, storey, over, out=0.6, rests=None):
    """A hipped roof over a rectangle of a wing's frame."""
    u0, v0, u1, v1 = u0 - out, v0 - out, u1 + out, v1 + out; F = X.F; z -= 0.02; r = min(u1 - u0, v1 - v0) / 2
    if u1 - u0 > v1 - v0: a, c = (u0 + r, (v0 + v1) / 2), (u1 - r, (v0 + v1) / 2); sides = [((u0, v0), (u1, v0), c, a), ((u1, v1), (u0, v1), a, c), ((u1, v0), (u1, v1), c), ((u0, v1), (u0, v0), a)]
    else: a, c = ((u0 + u1) / 2, v0 + r), ((u0 + u1) / 2, v1 - r); sides = [((u1, v0), (u1, v1), c, a), ((u0, v1), (u0, v0), a, c), ((u0, v0), (u1, v0), a), ((u1, v1), (u0, v1), c)]
    before = len(kit.panels)
    for i, q in enumerate(sides): kit.slope(f"{X.name}.{name}{i}", [(*F(*p), z if j < 2 else z + high) for j, p in enumerate(q)], "trussTile", storey, over, step=(5, 9))
    if rests: [p.props.update(supports=rests[int(p.name.split(".")[-3][-1])]) for p in kit.panels[before:]]
    p = min((p for p in kit.panels if p.kind == "wall" and not p.tilt), key=lambda p: math.dist(p.center, (*F(u0, (v0 + v1) / 2), z - 1.5))); m = p.mesh((0, 0, 0)); F.box(m, (u0, v0, z - 0.3), (u1, v1, z - 0.02), "paint#6b5a4a@0.25", "z+")

def stair_end(X, sign, v0, v1, long):
    """The block with the stair at the far end of a wing; `sign` is the way it reaches on from there."""
    K = len(X.L) - 1; roof = X.L[-1]; u = X.marks[-1] if sign > 0 else X.marks[0]; far_ = u + sign * long; vm = (v0 + v1) / 2; L = X.L; top = roof + 0.3; wall = lambda k: RED if k == 0 else CREAMW if k == K - 1 else BRICK
    ring = [(u, reach(X, u)), (u, v1), (far_, v1), (far_, v0), (u, v0), (u, 0)]; ring = ring if sign > 0 else ring[::-1]; names = ["a", "b", "c", "d", "e"]
    inner = [None, 1, 2, 3, None]
    for i, (p, q) in enumerate(zip(ring, ring[1:])):
        l = math.dist(p, q); near = 1.0 if sign > 0 else l - 1.0; court = (i == 3 if sign > 0 else i == 1)
        def st(k, j, i=i, l=l, court=court):
            if i in (0, 4): return dict(w=1.2, h=1.5, sill=0.9, cols=2, shelf=STONEW, frame=FRAMEW) if l > 3 and k else None
            if i == 2: return dict(w=2.0, h=2.1, sill=1.6 if k == 0 else 1.0, cols=3, rails=(1.05,), shelf=STONEW, frame=BRONZE)
            if court and k == 0 and j == (1 if sign > 0 else 0): return dict(rel=True, at=(l / 2 - 1.25 if sign > 0 else 1.25), w=1.5, h=2.4, sill=0, open=True, cols=2, frame=BRONZE, reveal=RED, ledge=STONEW)
            return dict(w=1.1, h=1.4, sill=1.1, cols=1, frame=BRONZE, shelf=STONEW) if k and (j == 1) == (sign > 0) else None
        X.edge(f"end{i}", p, q, 2 if i in (1, 3) else 1, range(K), st, wall, foot=-1.2, top=top if i in (1, 2, 3) else roof + 1.0)
    a, c = sorted((u, far_)); X.stair = (u + sign * 1.95, vm, 0 if sign > 0 else math.pi); wide = (v1 - v0) / 2 - 0.38; reach_ = long - 1.95 - 0.32
    for k in range(K):
        X.deck(f"e{k}", *((u, v0 + 0.02, u + 1.95, v1 - 0.02) if sign > 0 else (u - 1.95, v0 + 0.02, u, v1 - 0.02)), k, TERRAZZO, under="paint#cfc8ba@0.15", edge="paint#cfc8ba@0.15" if k else None)
        if k < K - 1: X.switch("es", *X.stair, k, reach_, wide)
        Y = X.at(u, 0, math.pi / 2); lean_wall(h, X.tag("endw"), Y, v0, v1, L[k], L[k + 1] - 0.28, k, [dict(at=7.0, wide=1.15, high=2.12, leaf="open", swing=-1 if sign > 0 else 1, hinge=1, pane=True, wood="paint#6d3030@0.15")], (WARM, WARM), step=4.6)
        X.exit(k, u - sign * 0.35, 7.0, sides=(-1,) if sign > 0 else (1,)); zc = L[k + 1] - 0.28; q = X.F(u + sign * 0.95, vm); kit.light((*q, zc - 0.3), "#f1f0dc", 420, 7, "stairs"); m = X.over(k, u + sign * 0.9, vm); X.F.box(m, (u + sign * 0.95 - 0.5, vm - 0.12, zc - 0.07), (u + sign * 0.95 + 0.5, vm + 0.12, zc), "paint#eef0e6@0.05!0.8", "z+")
    kit.panel  # the top floor has a guard along the open side, and a flat ceiling under the tiles
    X.guard(K - 1, Frame(*X.F(X.stair[0], X.stair[1]), X.F.angle + X.stair[2]), -wide - 0.06, -0.04); X.deck("etop", *((u, v0 + 0.02, far_ - 0.02, v1 - 0.02) if sign > 0 else (far_ + 0.02, v0 + 0.02, u, v1 - 0.02)), K, ROOFW, kind="roof")
    hip(X, "ehip", a, v0, c, v1, top + 0.1, 1.55, K, TILE, 0.45)
stair_end(E, 1, 2.46, 7.97, 7.45); stair_end(S, -1, 2.3, 7.8, 7.2)

def tower(X, u0, u1, v1, stair_u, lift_u, roof_side):
    """The tower beside the lobby: a stair on the court side, two lifts, a common room on the outer side, and a loft with louvres under a dark hip."""
    K = len(X.L) - 1; roof = X.L[-1]; L = X.L; wall = lambda k: RED if k == 0 else CREAMW if k == K - 1 else BRICK; w = 1.55; S_ = (stair_u - w - 0.2, stair_u + w + 0.2); X.tower = (u0, u1, v1, stair_u, lift_u)
    def st(which):
        def f(k, i):
            n = {"o": 3, "i": 2, "s": 4}[which]
            if which == "o": return dict(w=1.9, h=2.4 if k == 0 else 1.9, sill=0.4 if k == 0 else 0.6, cols=2, shelf=STONEW, frame=BRONZE if k == 0 else FRAMEW, reveal=RED if k == 0 else BRICK)
            if which == "i": return dict(w=1.1, h=1.5, sill=1.9 if k == 0 else 1.2, cols=1, frame=BRONZE, shelf=STONEW) if (i == 0) == (stair_u > (u0 + u1) / 2) else None
            return None
        return f
    X.edge("to", (u0, v1), (u1, v1), 3, range(K), st("o"), wall, foot=-1.2, top=roof); X.edge("ti", (u1, 0), (u0, 0), 2, range(K), st("i"), wall, foot=-1.2, top=roof)
    side_u = u0 if roof_side > 0 else u1; other = u1 if roof_side > 0 else u0
    X.side = (side_u, v1); a, c = ((side_u, 0), (side_u, v1)) if side_u == u0 else ((side_u, v1), (side_u, 0)); lob = [0, 6.1, 8.4, v1] if side_u == u0 else [0, v1 - 8.4, v1 - 6.1, v1]
    X.edge("ts", a, c, lob, range(K), lambda k, i: dict(w=1.8, h=2.5, sill=0, open=True, cols=0, reveal=WARM, frame=CASING) if i == 1 and k < 2 else dict(w=1.1, h=1.5, sill=0.95, cols=1, frame=BRONZE, shelf=STONEW) if i == 1 and k > 2 else None, wall, foot=-1.2, top=roof)
    if abs(v1 - reach(X, other)) > 0.05: q = [(other, reach(X, other)), (other, v1)]; X.edge("tr", *(q if (v1 < q[0][1]) == (other == u1) else q[::-1]), 1, range(K), None, wall, foot=-1.2, top=roof + 1.0) if v1 < reach(X, other) else X.edge("tr", *(q if other == u0 else q[::-1]), 1, range(K), None, wall, foot=-1.2, top=roof)
    far_ = 4.42; z = lambda k: L[k + 1] - 0.28
    for k in range(K + 1):
        kd = "floor"; t = "paint#cfc8ba@0.15"; X.deck(f"tc{k}", u0 + (0.02 if other == u1 else 0), X.C0, u1 - (0.02 if other == u0 else 0), X.C1, k, TERRAZZO, t, kind=kd); half_ = (u0 + u1) / 2; X.deck(f"to{k}a", u0 + 0.02, X.C1, half_, v1 - 0.02, k, PLANK if 0 < k < K else TERRAZZO, t); X.deck(f"to{k}b", half_, X.C1, u1 - 0.02, v1 - 0.02, k, PLANK if 0 < k < K else TERRAZZO, t)
        lo, hi = (u0 + 0.02, S_[0]) if stair_u > (u0 + u1) / 2 else (S_[1], u1 - 0.02); X.deck(f"tl{k}", lo, 0.02, hi, X.C0, k, TERRAZZO, t, edge=t if k else None)
        if k == 0: X.deck("ts0", min(S_[0], other), 0.02, max(S_[1], other), X.C0, 0, TERRAZZO)
        else: X.deck(f"ts{k}", S_[0], 4.75, S_[1], X.C0, k, TERRAZZO, t, edge=t)
        if k == K: break
        X.switch("ts", stair_u, 4.75, -math.pi / 2, k, far_, w); Y = X.at(0, X.C0, 0); top = L[k + 1] - 0.28
        lean_wall(h, X.tag("tw"), Y, u0 + (0.3 if other == u1 else 0), u1, L[k], top, k, [dict(at=stair_u, wide=1.5, high=2.12, leaf="open", two=True, swing=-1, pane=True, wood="paint#6d3030@0.15")], ("paint#d9d3c4@0.15", WARM), step=3.0); X.exit(k, stair_u, X.C0 + 0.35, along=False, sides=(1,))
        lean_wall(h, X.tag("tx"), X.at(S_[0] if stair_u > (u0 + u1) / 2 else S_[1], 0, math.pi / 2), 0.3, X.C0 - 0.06, L[k], top, k, (), ("paint#d9d3c4@0.15", "paint#d9d3c4@0.15"), step=3.2)
        for e in (0, 1): lift(h, X.at(0, X.C0, math.pi), -(lift_u + (e - 0.5) * 1.95), -0.02, L[k], (k + 1) if k else 1, going=False)
        q = X.F(stair_u, 5.5); kit.light((*q, top - 0.3), "#f1f0dc", 420, 7, "stairs"); m = X.over(k, stair_u, 5.5); X.F.box(m, (stair_u - 0.5, 5.4, top - 0.07), (stair_u + 0.5, 5.65, top), "paint#eef0e6@0.05!0.8", "z+")
        for u in (u0 + 2.2, u1 - 1.6): X.lamp_row(k, u, f"{X.name}{k}")
        # The common room is open to the corridor through a wide gap.
        lean_wall(h, X.tag("tg"), X.at(0, X.C1, 0), u0 + (0.3 if other == u1 else 0), u1, L[k], top, k, [dict(at=half_, wide=3.4, high=2.35)], (WARM, "paint#c9d0c4@0.12" if k % 2 else "paint#d9c7a6@0.12"), step=3.0)
    X.guard(K, Frame(*X.F(stair_u, 4.75), X.F.angle - math.pi / 2), -w - 0.06, -0.04)
    # The loft: a door on to the roof, a stage of louvres, the hip.
    stages = [(roof, TOWER)] if TOWER - roof < 4 else [(roof, roof + 3.15), (roof + 3.15, TOWER)]; o = 1 if other == u1 else -1
    for n_, (z0, z1) in enumerate(stages):
        for i, (p, q) in enumerate((((u0, v1), (u1, v1)), ((u1, v1), (u1, 0)), ((u1, 0), (u0, 0)), ((u0, 0), (u0, v1)))):
            f = Facade(kit, f"{X.name}.loft{n_}.{i}", X.F(*p), X.F(*q)); top_ = n_ == len(stages) - 1
            for j in range(3):
                s0, s1 = f.length * j / 3, f.length * (j + 1) / 3; c = (s0 + s1) / 2; out_ = n_ == 0 and (p[0] == q[0] == other); v = p[1] + (q[1] - p[1]) * (j + 0.5) / 3; dr = out_ and s0 < (v1 - 5.6 if p[1] > q[1] else 5.6) < s1; dc = (v1 - 5.6 if p[1] > q[1] else 5.6)
                hole = (dc - 0.6, z0 - 0.06, dc + 0.6, z0 + 2.2) if dr else None; pn = f.panel(f"{X.name}.loft{n_}.{i}.{j}", s0, s1, z0 - (0.1 if dr else 0), z1, "brick", 0.3, K + n_, opening=hole); m = f.mesh(pn); arch = Arch(dc, 0.6, z0 + 2.2, "flat") if dr else None; m.pierced(s0, s1, z0, z1, 0, BRICK, arch, z0 + 0.02 if dr else None); m.pierced(s0, s1, z0, z1, -0.3, "paint#cfc4ae@0.3", arch, z0 + 0.02 if dr else None, -1)
                if dr: m.reveal(arch, z0 + 0.02, -0.3, 0, "paint#4a4138@0.2"); ajar_leaves(m, arch, z0 + 0.02, 0.0, dict(h=2.18, cols=1, solid="paint#6d6a60@0.35"))
                if top_:
                    m.box((s0 if j else -0.1, 0, z1 - 0.35), (s1 if j < 2 else f.length + 0.1, 0.1, z1), CREAMW, "y- z+" + (" x-" if j else "") + (" x+" if j < 2 else "")); lz, r = z1 - 1.55, 0.62; cc = c
                    if not (dr and z0 + 2.2 > lz - r):  # no louvre where the door stands
                        m.upright([(cc - r, lz - r), (cc + r, lz - r), (cc + r, lz + r), (cc - r, lz + r)], 0.012, "paint#35322e@0.3"); [m.box((cc + a, 0, lz + e), (cc + a2, 0.06, lz + e2), CREAMW, "y-") for a, e, a2, e2 in ((-r - 0.1, -r - 0.1, -r, r + 0.1), (r, -r - 0.1, r + 0.1, r + 0.1), (-r, r, r, r + 0.1), (-r, -r - 0.1, r, -r))]; [m.face([(cc - r, 0.05, lz - r + 0.1 + e * 0.2), (cc + r, 0.05, lz - r + 0.1 + e * 0.2), (cc + r, 0.012, lz - r + 0.23 + e * 0.2), (cc - r, 0.012, lz - r + 0.23 + e * 0.2)], "paint#7b7364@0.35", (0, 1, 0.5)) for e in range(6)]
                elif i != 9 and not dr and j == 1: pass
    X.deck("lsill", min(other - 0.3 * o, other + 0.02 * o), 4.95, max(other - 0.3 * o, other + 0.02 * o), 6.25, K, "concrete#8d8a83@0.3", kind="floor")  # under the wall, between the loft's floor and the roof
    kit.light((*X.F(half_, 9.0), roof + 2.4), "#ffdca8", 500, 9, "stairs")
    hip(X, "hip", u0, 0, u1, v1, TOWER, 3.05, K + len(stages), HIP, 0.75, [",".join(f"{X.name}.loft{len(stages) - 1}.{i}.{j}" for j in range(3)) for i in (2, 0, 1, 3)])
tower(N, -9.07, 0.0, 13.3, -2.1, -6.6, 1); tower(W, 24.29, 32.29, 12.3, 26.4, 30.3, -1)
