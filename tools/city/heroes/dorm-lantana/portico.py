# The portico of Lantana and Butler: three fins, pierced clay between them, two balconies behind it, and the stair that climbs to it.
# Runs in outside.py. The model gives P_, a frame in the middle of the lobby doors with +v out of the building.
FW, FD, FT = 2.72, 3.3, 0.42; fins = {}
def edges(names, mat, high=0.26, proud=0.035):
    for nm in names:
        f = WALLS[nm]
        for p in kit.panels:
            if p.kind != "wall" or not p.name.startswith(nm + ".") or p.name.split(".")[1] not in "123": continue
            z = L[int(p.name.split(".")[1])]; c = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; w = p.props["size"][0] / 2; f.mesh(p).box((c - w, -0.01, z - high), (c + w, proud if p.props["storey"] else 0.09, z), mat, "x- x+ y-")
def clay(name, F, u0, u1, v, z0, z1, st, supports, cell=0.3, deep=0.12, mat=ORANGE, build="block"):
    """A screen of pierced blocks: a grid of webs with a lozenge left open in every block. One panel; bullets see a wall, eyes do not."""
    w, hh = u1 - u0, z1 - z0; nu, nz = max(1, round(w / cell)), max(1, round(hh / cell)); cu, cz = w / nu, hh / nz; c = F((u0 + u1) / 2, v)
    p = kit.panel(name, "wall", build, (*c, (z0 + z1) / 2), F.angle, 0, (w, hh, deep), st, supports=supports, health=220); m = p.mesh(None); t = 0.022
    for i in range(nu + 1): x = -w / 2 + cu * i; m.box((max(-w / 2, x - t), -deep / 2, -hh / 2), (min(w / 2, x + t), deep / 2, hh / 2), mat, "z- z+")
    for j in range(nz + 1): z = -hh / 2 + cz * j; m.box((-w / 2, -deep / 2 + 0.004, max(-hh / 2, z - t)), (w / 2, deep / 2 - 0.004, min(hh / 2, z + t)), mat, "x- x+")
    g = 0.34
    for i in range(nu):
        for j in range(nz):
            x, z = -w / 2 + cu * i, -hh / 2 + cz * j
            for a, e, da, de in ((x, z, 1, 1), (x + cu, z, -1, 1), (x + cu, z + cz, -1, -1), (x, z + cz, 1, -1)):
                for o in (1, -1): m.face([(a, o * 0.03, e), (a + da * cu * g, o * 0.03, e), (a, o * 0.03, e + de * cz * g)], mat, (0, o, 0))
    return p
def portico(k0, words, plinth, foot):
    """`k0` is the storey of the doors. Three storeys stand above the platform."""
    global base, PZ; PZ = L[k0]
    PG = min(land(*P_(u, v)) for u in (-3, 0, 3) for v in (0.2, 3.6)) - 0.4
    base = s.pad(*[q for q in (P_.x + P_.way(0, 1.85)[0] - 3.1, P_.y + P_.way(0, 1.85)[1] - 1.85, P_.x + P_.way(0, 1.85)[0] + 3.1, P_.y + P_.way(0, 1.85)[1] + 1.85)], PZ, PZ - PG, plinth, foot, turn=P_.angle, cut=9)
    for i, u in enumerate((-FW, 0.0, FW)):
        for k, (z0, z1) in enumerate(((PZ, L[k0 + 1]), (L[k0 + 1], L[k0 + 2]), (L[k0 + 2], TOP + 0.75))):
            p = kit.panel(f"fin.{i}.{k}", "wall", "concrete", (*P_(u, 0.03 + FD / 2), (z0 + z1) / 2), P_.angle + math.pi / 2, 0, (FD, z1 - z0, FT), k + k0); m = p.mesh(None); a, t, q = FD / 2, FT / 2, (z1 - z0) / 2; g = 0.05
            m.box((-a, -t, -q), (a - g, t, q), CREAM, "z- z+ x- x+" if k < 2 else "z- x- x+")  # a fin is a slab with its front arrises cut back
            for o in (1, -1): m.quad((a - g, o * t, -q), (a, o * (t - g), -q), (a, o * (t - g), q), (a - g, o * t, q), CREAM, (1, o, 0))
            m.quad((a, -t + g, -q), (a, t - g, -q), (a, t - g, q), (a, -t + g, q), CREAM, (1, 0, 0)); fins[i, k] = p.name
            if k == 2: m.face([(-a, -t, q), (a - g, -t, q), (a, -t + g, q), (a, t - g, q), (a - g, t, q), (-a, t, q)], CREAM, (0, 0, 1))
    for i, (u0, u1) in enumerate(((-FW + FT / 2, -FT / 2), (FT / 2, FW - FT / 2))):
        for k in (k0 + 1, k0 + 2):  # two balconies behind the screens, one over the other
            c = [P_(u0, 0.03), P_(u1, 0.03), P_(u1, 2.62), P_(u0, 2.62)]; sheet(f"log.{i}.{k}", c, L[k], 0.2, "slab", k, "concrete#cbc3b0@0.3", CREAM, shown=True, edge=CREAM, supports=f"{fins[i, k - 1 - k0]},{fins[i + 1, k - 1 - k0]}", step=9)
        c = [P_(u0, 0.03), P_(u1, 0.03), P_(u1, FD - 0.1), P_(u0, FD - 0.1)]; sheet(f"log.{i}.top", c, TOP + 0.3, 0.22, "slab", k0 + 3, "membrane#8d8a82@0.5", CREAM, kind="roof", shown=True, edge=CREAM, supports=f"{fins[i, 2]},{fins[i + 1, 2]}", step=9)
        for k, (z0, z1) in enumerate(((L[k0 + 1] - 0.2, L[k0 + 2] - 0.2), (L[k0 + 2] - 0.2, TOP + 0.08))): clay(f"clay.{i}.{k}", P_, u0, u1, 2.72, z0, z1, k + k0 + 1, f"{fins[i, k + 1]},{fins[i + 1, k + 1]}")
    # The name, on the edge of the canopy.
    r_ = P_.way(-1, 0)
    for i, word in enumerate(words): u = (FW / 2, -FW / 2)[i]; p = next(p for p in kit.panels if p.name.startswith(f"log.{0 if u < 0 else 1}.top")); p.mesh((0, 0, 0)).text(word, P_(u, FD - 0.1, TOP + 0.115), 0.15, BLACK, 0.012, right=r_, fit=2.2)
def grandstair(n1, n2, wide, tread, side, cap, run=0.33, build="limestone", top=3.7, rest=1.4):
    """Two flights with a landing between, low walls at their sides. Returns how far out it begins, and the heights of its foot and landing."""
    v2 = top + (n2 - 1) * run; v1 = v2 + rest; v0 = v1 + (n1 - 1) * run; gz = land(*P_(0, v0)) + 0.03; hs = (PZ - gz) / (n1 + n2); zl = gz + hs * n1; W_ = wide
    s.steps((*P_(0, v0), gz), (*P_(0, v1), zl), W_, n1, tread, side, deep=0.6)
    c = P_(0, v1 - rest / 2); s.pad(c[0] - W_ / 2, c[1] - rest / 2, c[0] + W_ / 2, c[1] + rest / 2, zl, zl - gz + 0.7, tread, side, turn=P_.angle, cut=9)
    s.steps((*P_(0, v2), zl), (*P_(0, top), PZ), W_, n2, tread, side, deep=0.6)
    for o in (-1, 1):
        w_ = o * (W_ / 2 + 0.27); pts = [(v0 + 0.3, gz + 0.34), (v1, zl + 0.42), (v2, zl + 0.42), (top - 0.1, PZ + 0.42), (0.3, PZ + 0.42)]
        for (va, za), (ve, ze) in zip(pts, pts[1:]): s.sloped_wall(P_(w_, va), P_(w_, ve), gz - 0.7, za, ze, 0.5, side, cap=cap, build=build)
        c = P_(w_, v0 + 0.3); s.block(c[0] - 0.36, c[1] - 0.36, c[0] + 0.36, c[1] + 0.36, gz - 0.5, gz + 0.72, side, top=cap, turn=P_.angle)
    s.pipe_rail(P_(0, v0, gz + 0.02), P_(0, v1, zl), posts=1.9, solid=False); s.pipe_rail(P_(0, v2, zl), P_(0, top + 0.05, PZ), posts=1.9, solid=False)
    return v0, gz, zl
