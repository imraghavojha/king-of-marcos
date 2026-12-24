# Lantana from outside: slab edges, the portico with its fins and clay screens, the long stair, stoops, paths, lamps, the far model.
P_ = lab.Frame((C[0] + D[0]) / 2, (C[1] + D[1]) / 2, math.atan2(C[1] - D[1], C[0] - D[0]))  # +v is out of the lobby doors

# ---- The cream edges of the floors, right round.
def edges(names, mat, high=0.26, proud=0.035, skip0=True):
    for nm in names:
        f = WALLS[nm]
        for p in kit.panels:
            if p.kind != "wall" or not p.name.startswith(nm + ".") or p.props["storey"] == 0 and skip0 and not p.name.startswith(nm + ".1"): continue
            z = min(L, key=lambda q: abs(q - (p.center[2] + p.props["size"][1] / 2 - 2.9))) if False else L[[k for k in range(len(L)) if p.name.startswith(f"{nm}.{k}.") or p.name.split(".")[1] == str(k)][0]]
            c = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; w = p.props["size"][0] / 2; f.mesh(p).box((c - w, -0.01, z - high), (c + w, proud, z), mat, "x- x+ y-")
edges([n_ for n_ in WALLS if n_ != "ld"], CREAM)

# ---- The portico: three fins, and pierced clay between them.
FW, FD, FT = 2.72, 3.3, 0.42; PZ = L[1]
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
PG = min(land(*P_(u, v)) for u in (-3, 0, 3) for v in (0.2, 3.6)) - 0.4
base = s.pad(*[q for q in (P_.x + P_.way(0, 1.85)[0] - 3.1, P_.y + P_.way(0, 1.85)[1] - 1.85, P_.x + P_.way(0, 1.85)[0] + 3.1, P_.y + P_.way(0, 1.85)[1] + 1.85)], PZ, PZ - PG, "granite#cfc7b4@0.25", LIME, turn=P_.angle, cut=9)
fins = {}
for i, u in enumerate((-FW, 0.0, FW)):
    for k, (z0, z1) in enumerate(((PZ, L[2]), (L[2], L[3]), (L[3], TOP + 0.75))):
        p = kit.panel(f"fin.{i}.{k}", "wall", "concrete", (*P_(u, 0.03 + FD / 2), (z0 + z1) / 2), P_.angle + math.pi / 2, 0, (FD, z1 - z0, FT), k + 1); m = p.mesh(None); a, t, q = FD / 2, FT / 2, (z1 - z0) / 2; g = 0.05
        m.box((-a, -t, -q), (a - g, t, q), CREAM, "z- z+ x- x+" if k < 2 else "z- x- x+")  # a fin is a slab with its front arrises cut back
        for o in (1, -1): m.quad((a - g, o * t, -q), (a, o * (t - g), -q), (a, o * (t - g), q), (a - g, o * t, q), CREAM, (1, o, 0))
        m.quad((a, -t + g, -q), (a, t - g, -q), (a, t - g, q), (a, -t + g, q), CREAM, (1, 0, 0)); fins[i, k] = p.name
        if k == 2: m.face([(-a, -t, q), (a - g, -t, q), (a, -t + g, q), (a, t - g, q), (a - g, t, q), (-a, t, q)], CREAM, (0, 0, 1))
for i, (u0, u1) in enumerate(((-FW + FT / 2, -FT / 2), (FT / 2, FW - FT / 2))):
    for k in (2, 3):  # two balconies behind the screens, one over the other
        c = [P_(u0, 0.03), P_(u1, 0.03), P_(u1, 2.62), P_(u0, 2.62)]; sheet(f"log.{i}.{k}", c, L[k], 0.2, "slab", k, "concrete#cbc3b0@0.3", CREAM, shown=True, edge=CREAM, supports=f"{fins[i, k - 2]},{fins[i + 1, k - 2]}", step=9)
    c = [P_(u0, 0.03), P_(u1, 0.03), P_(u1, FD - 0.1), P_(u0, FD - 0.1)]; sheet(f"log.{i}.4", c, TOP + 0.3, 0.22, "slab", 4, "membrane#8d8a82@0.5", CREAM, kind="roof", shown=True, edge=CREAM, supports=f"{fins[i, 2]},{fins[i + 1, 2]}", step=9)
    for k, (z0, z1) in enumerate(((L[2] - 0.2, L[3] - 0.2), (L[3] - 0.2, TOP + 0.08))): clay(f"clay.{i}.{k}", P_, u0, u1, 2.72, z0, z1, k + 2, f"{fins[i, k + 1]},{fins[i + 1, k + 1]}")
# The name, on the edge of the canopy.
q = next(p for p in kit.panels if p.name == "log.0.4.0"); m = q.mesh((0, 0, 0)); r_ = P_.way(-1, 0)
for i, word in enumerate(("LANTANA", "HALL")): u = (FW / 2, -FW / 2)[i]; p = next(p for p in kit.panels if p.name.startswith(f"log.{0 if u < 0 else 1}.4")); p.mesh((0, 0, 0)).text(word, P_(u, FD - 0.1, TOP + 0.115), 0.15, BLACK, 0.012, right=r_, fit=2.2)

# ---- The long stair: 25 steps of rough limestone between low walls.
RISE = 25; FOOT = P_(0, 12.6); gz = land(*FOOT) + 0.03; hs = (PZ - gz) / RISE; zl = gz + hs * 13; W_ = 5.2
s.steps((*P_(0, 12.6), gz), (*P_(0, 12.6 - 12 * 0.33), zl), W_, 13, ROUGH, LIME, deep=0.6)
c = P_(0, 12.6 - 12 * 0.33 - 0.7); s.pad(c[0] - W_ / 2, c[1] - 0.7, c[0] + W_ / 2, c[1] + 0.7, zl, zl - gz + 0.7, ROUGH, LIME, turn=P_.angle, cut=9)
s.steps((*P_(0, 7.24), zl), (*P_(0, 3.7), PZ), W_, 12, ROUGH, LIME, deep=0.6)
for o in (-1, 1):
    w_ = o * (W_ / 2 + 0.27); pts = [(12.9, gz + 0.34), (8.64, zl + 0.42), (7.24, zl + 0.42), (3.6, PZ + 0.42), (0.3, PZ + 0.42)]
    for (v0, z0), (v1, z1) in zip(pts, pts[1:]): s.sloped_wall(P_(w_, v0), P_(w_, v1), gz - 0.7, z0, z1, 0.5, LIME, cap="ashlar#d3c8ae@0.35", build="limestone")
    for v in (12.9,): c = P_(w_, v); s.block(c[0] - 0.36, c[1] - 0.36, c[0] + 0.36, c[1] + 0.36, gz - 0.5, gz + 0.72, LIME, top="ashlar#d3c8ae@0.35", turn=P_.angle)
s.pipe_rail(P_(0, 12.6, gz + 0.02), P_(0, 8.64, zl), posts=1.9, solid=False); s.pipe_rail(P_(0, 7.24, zl), P_(0, 3.75, PZ), posts=1.9, solid=False)

# ---- The other doors.
def out(f, at_): p = f.point(at_); return lab.Frame(p[0], p[1], f.yaw)
STOOPS = [("wk", 2.6, 0), ("nj", 6.2, 0), ("en", 6.77, 0), ("ww", MID, 1)]
for nm, a, k in STOOPS: stoop(out(WALLS[nm], a), 0, 0.02, L[k])
DOORB = [q for q in UNITS if q[0] == "D"]
for c, w_, k, S, u0, w, Dp, sd, num in DOORB: stoop(S, u0 + w / 2, Dp + OUT + 0.02, L[k])
for nm, a, k in [*STOOPS]:  # a thin concrete hood over each
    if k == 0 or nm == "ww": g = out(WALLS[nm], a); q = min((p for p in kit.panels if p.name.startswith(f"{nm}.{k}.") and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], (g.x, g.y))); c = g(0, 0.62); p = kit.slab(s.name("hood"), c[0] - 1.4, c[1] - 0.6, c[0] + 1.4, c[1] + 0.6, L[k] + 2.55, 0.14, "slab", k + 1, "concrete#bdb5a3@0.45", CREAM, outline=[g(-1.4, 0.02), g(1.4, 0.02), g(1.4, 1.25), g(-1.4, 1.25)], edge=CREAM, inside=False, supports=q.name, kind="roof")
