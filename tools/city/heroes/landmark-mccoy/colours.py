# Which floor am I on? Every floor has its own wall colour and a band of its own up to the height of a chair rail, in every
# room and along every outer wall. Runs inside model.py after walls.py, so that nothing takes the band for a thing on the wall.
WALLS = {0: "block#b9b2a4@0.3", 1: WALL, 2: "paint#d3d9c4@0.08", 3: "paint#c6d2d9@0.08", 4: "paint#e6d2b4@0.08"}
RAIL = {0: "paint#a87b30@0.15", 1: "granite#b3a591@0.05", 2: "paint#74906c@0.1", 3: "paint#7f9db8@0.1", 4: "planks#6b4a33@0.1"}
BANDTOP, FLUSH = 1.05, 0.006
def band(m, a, e, z, k, toward, low=0.15):
    """A flat strip between two points of a wall, in the axes of the mesh."""
    m.quad((*a, z + low), (*e, z + low), (*e, z + BANDTOP), (*a, z + BANDTOP), RAIL[k], (*toward, 0))
for p, k, u, v, t, o, z in BANDS: band(p.mesh(None, True), (u, (t + FLUSH) * o), (v, (t + FLUSH) * o), z, k, (0, o))
OUTER = {f.name for f, *_ in sh.runs}
def level(p):
    """The floor a panel belongs to. An outer wall carries it in its name: where the hill holds it up it counts as the ground storey."""
    q = p.name.split("."); return int(q[1]) if q[0] in OUTER and len(q) > 2 else p.props["storey"]
def onfloor(k, q, more): return any(g[0] - more <= q[0] <= g[2] + more and g[1] - more <= q[1] <= g[3] + more and abs(g[4] - L[k]) < 0.05 for g in b.floors)
for f, ks, mat, foot in sh.runs:
    for p in kit.panels:
        if p.kind != "wall" or not p.name.startswith(f.name + ".") or level(p) not in ks or level(p) > 4: continue
        k = level(p); w, hh = p.props["size"][0] / 2, p.props["size"][1] / 2; s_ = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; q = f.point(s_, -0.9)
        if p.center[2] - hh > L[k] + 0.1 or not onfloor(k, q, 0.7): continue
        if not onfloor(k, q, 0.0) and (k == 1 and q[0] < RAKE and q[1] > HALLA or k == 4 and q[0] > 16.0): continue  # the air of a lecture hall
        hole = p.props.get("opening"); top = min(BANDTOP, hole[1] + p.center[2] - L[k] - 0.02) if hole else BANDTOP; m = p.mesh(f.origin, True); y = -0.4 - FLUSH
        for u, v, hi in ([(-w, w, top)] if top > 0.3 else [(-w, hole[0], BANDTOP), (hole[2], w, BANDTOP)]):
            if v - u < 0.05: continue
            for z0, z1, c_ in ((0.0, 0.16, SKIRT), (0.16, hi, RAIL[k])): m.quad((s_ + u, y, L[k] + z0), (s_ + v, y, L[k] + z0), (s_ + v, y, L[k] + z1), (s_ + u, y, L[k] + z1), c_, (0, -1, 0))
for p in kit.panels:
    k = level(p)
    if k > 4 or p.kind in ("floor", "roof", "stair") or p.props.get("set"): continue
    for (_, inside, _), m in p.meshes.items():
        if inside and WALL in m.parts and WALLS[k] != WALL and WALLS[k] not in m.parts: kit.check(WALLS[k]); m.parts[WALLS[k]] = m.parts.pop(WALL)
