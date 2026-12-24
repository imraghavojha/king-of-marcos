# The army in Alamito and Cibolo: what stands in the set `occupied`. Nothing here holds up anything that stays when the set is taken away.
OC, WOODC, IRONC, BAGC = "occupied", "lumber#7c6440@0.35", "steel#3a3b3d@0.5", "canvas#8d8060@0.5"
def ocl(x, y, z, color="#ffbf7a", cd=260, rad=5.0, flicker=0.25): kit.light((x, y, z), color, cd, rad, OC, flicker=flicker)
def bags(m, w, d, rows, z=0.0):
    """Sandbags, laid like bricks."""
    for j in range(rows):
        n = max(1, round(w / 0.55)); o = 0.14 * (j % 2)
        for i in range(n): u = -w / 2 + w * i / n; m.box((u + 0.012 + o * (i > 0), -d / 2 + 0.02 * ((i + j) % 2), z + 0.2 * j), (u + w / n - 0.012 + o * (i < n - 1), d / 2 - 0.03 * ((i + j) % 3 == 0), z + 0.2 * j + 0.19), (BAGC, "canvas#9a8c69@0.5", "canvas#7f7356@0.5")[(i * 2 + j) % 3], "z-")
def crates(m, G, n, seed=0):
    rr = random.Random(seed)
def billets():
    """The rooms they sleep in: a crate with a candle beside the bed, a pack on the wall."""
    for n, (G, P, deep, k, st, i, leg) in enumerate(q for q in ROOMS if q[4] == "s"):
        C = by(G, 3.05, VB + 0.09, "v+"); r.cot(f"cot{n}", C, L[k], k, i); r.oc(f"kit{n}", by(G, 0.09, 2.6, "u+"), L[k], k, 0.62, 0.36, 0.66, lambda m, H: r.pack(m, H, 0.0), "woodFloor", health=30)
def pile(name, F, z, k=0):
    """Muskets stacked in a pyramid."""
    def draw(m, G):
        for i in range(4): a = 0.5 + i * math.pi / 2; r.musket(m, G(0.42 * math.cos(a), 0.4 + 0.42 * math.sin(a), 0.0), G(-0.06 * math.cos(a), 0.4 - 0.06 * math.sin(a), 1.42))
    r.oc(name, F, z, k, 0.8, 0.8, 1.45, draw, "woodPost", health=40)
def table(m, G): m.box((-1.4, -0.4, 0.72), (1.4, 0.4, 0.77), WOODC); [m.box((u - 0.05, v - 0.05, 0), (u + 0.05, v + 0.05, 0.72), "lumber#5d4a2e@0.35", "z- z+") for u in (-1.25, 1.25) for v in (-0.3, 0.3)]; m.face([(-0.7, -0.3, 0.775), (0.5, -0.3, 0.775), (0.5, 0.3, 0.775), (-0.7, 0.3, 0.775)], "paint#d9cda9@0.3", (0, 0, 1)); m.lathe([(0.06, 0.0), (0.07, 0.12), (0.03, 0.2), (0.0, 0.24)], (0.9, 0.0, 0.77), "paint#ffcf8a@0!0.8", 6); m.lathe([(0.04, 0.0), (0.045, 0.1), (0.0, 0.09)], (-1.0, 0.1, 0.77), "steel#8b8f90@0.2", 6)
def muster(F, z, k=0): r.oc(f"muster{F.x:.0f}", F, z, k, 2.8, 0.8, 0.8, table); x, y = F(0.9, 0.4); ocl(x, y, z + 1.3, cd=420, rad=6.5)
def nailed(F, z, text, on, k=0):
    """Their own list on a plank, nailed to a wall that is there anyway."""
    p = kit.panel(f"oc.list{k}", "partition", "woodDoor", (*F(0, 0.03), z + 0.21), F.angle, 0, (2.0, 0.42, 0.05), k, set=OC, supports=on); m = p.mesh((*F(0, 0.03), z), True); m.box((-1.0, -0.02, 0.0), (1.0, 0.03, 0.42), "lumber#8a7048@0.35"); m.text(text, (0, 0.032, 0.12), 0.18, "paint#2a2622@0.2", 0.003, right=(-1, 0, 0), fit=1.85)
def washing(name, F, k, n):
    w = n * 0.7; near_ = min((q for q in kit.panels if q.kind == "floor" and q.props["storey"] == k and abs(q.center[2] - L[k]) < 0.4), key=lambda q: math.dist(q.center[:2], F(0, 0))).name; p = kit.panel(f"oc.{name}", "parapet", "woodPost", (*F(0, 0), L[k] + 1.75), F.angle, 0, (w, 0.95, 0.06), k, set=OC, health=10, supports=near_); m = p.mesh((*F(0, 0), L[k]), True)
    m.beam((-w / 2, 0, 2.2), (w / 2, 0, 2.2), 0.012, 0.012, "paint#cfc7b0@0.2", caps=False)
    for i in range(n): u = (i - (n - 1) / 2) * 0.66; hh = 0.75 + 0.2 * (i % 3 == 1); [m.face([(u - 0.24, 0.006 * o, 2.2), (u + 0.24, 0.006 * o, 2.2), (u + 0.22, 0.05 * o, 2.2 - hh), (u - 0.25, 0.04 * o, 2.2 - hh)], ("canvas#c9c2ab@0.3", "canvas#5c5a41@0.4", "canvas#8f3b36@0.3")[i % 3], (0, o, 0)) for o in (1, -1)]
def packs(name, F, k): r.oc(name, F, L[k], k, 1.3, 0.36, 0.66, lambda m, G: [r.pack(m, lab.Frame(*G(u, 0.02), G.angle), 0.0) for u in (-0.36, 0.3)], "woodFloor", health=30)
def store(name, F, k, n, seed): r.oc(name, F, L[k], k, 1.9, 0.55, 0.45 * ((n + 2) // 3), lambda m, G: crates(m, G, n, seed), "woodFloor")
def baglines(spots):
    for i, (x, y, w, a, rows) in enumerate(spots): z = land(x, y) if len(spots[i]) < 6 else 0; p = kit.panel(f"oc.bags{i}", "parapet", "studStone", (x, y, sunk(z, rows * 0.2)[0]), a, 0, (w, sunk(z, rows * 0.2)[1], 0.5), 0, set=OC); bags(p.mesh((x, y, z)), w, 0.5, rows)
def fire(x, y, logs=((1.7, 0.2, 1.7), (-0.8, 1.7, 3.0))):
    z = land(x, y); p = kit.panel("oc.fire", "parapet", "steelColumn", (x, y, sunk(z, 1.2)[0]), 0, 0, (1.3, sunk(z, 1.2)[1], 1.3), 0, set=OC); m = p.mesh((x, y, z))
    [m.beam((0.62 * math.cos(a), 0.62 * math.sin(a), 0), (0, 0, 1.5), 0.04, 0.04, IRONC) for a in (0.3, 2.4, 4.5)]; m.lathe([(0.2, 0.42), (0.27, 0.6), (0.24, 0.78), (0.0, 0.74)], (0, 0, 0), IRONC, 8); m.beam((0, 0, 0.78), (0, 0, 1.45), 0.012, 0.012, IRONC, up=(1, 0, 0), caps=False)
    for i in range(5): a = i * 1.257; m.beam((0.4 * math.cos(a), 0.4 * math.sin(a), 0.05), (0.03 * math.cos(a), 0.03 * math.sin(a), 0.16), 0.09, 0.09, "lumber#3b2a1f@0.5"); m.face([(0.12 * math.cos(a - 0.5), 0.12 * math.sin(a - 0.5), 0.1), (0.12 * math.cos(a + 0.5), 0.12 * math.sin(a + 0.5), 0.1), (0.05 * math.cos(a), 0.05 * math.sin(a), 0.4)], "paint#ff8a3a@0!1.0", (math.cos(a), math.sin(a), 0.3))
    ocl(x, y, z + 0.8, "#ff9a4a", 800, 9.0, 0.5)
    for i, (dx, dy, a) in enumerate(logs): r_ = land(x + dx, y + dy); q = kit.panel(f"oc.log{i}", "parapet", "woodPost", (x + dx, y + dy, sunk(r_, 0.4)[0]), a, 0, (1.6, sunk(r_, 0.4)[1], 0.4), 0, set=OC); q.mesh((x + dx, y + dy, r_)).tube((-0.8, 0, 0.2), (0.8, 0, 0.2), 0.2, "lumber#5a4532@0.4", 7)
def freewall(leg, k, s, u, half):
    """The place nearest to u where something against the wall of side s stands before no door that opens."""
    P, F = leg.P, leg.F; along = lambda p: (p[0] - F.x) * F.c + (p[1] - F.y) * F.s
    shut = [(along(leg.H(q)(min(leg.U(q, i), leg.U(q, i + 1)) + P, 0)) - P, 2 * P) for (q, i) in OPEN.get((leg, k), {}) if q == s] + [(f_ * P + 0.3, 2.2) for f_ in (3, 7)] + ([(leg.st - 1.6, 3.2)] if s == -leg.side else [])
    ok = [q for q in (u + j * 0.35 * o for j in range(60) for o in (1, -1)) if 1.5 * P < q < leg.short - 6 and all(q + half < a or q - half > a + w for a, w in shut)]
    return ok[0] if ok else None
def corridorarmy(leg, seed=0):
    """Packs along the walls, a line of washing on every other floor, a watch by the far stair."""
    for k in range(1, 7):
        rr = random.Random(k * 7 + seed)
        if (k + seed) % 2 and (u := freewall(leg, k, -1, leg.P * (3 + k % 3) + 0.95, 0.75)) is not None: packs(f"packs{leg.name}{k}", by(leg.F, u, -0.88, "v+"), k)
        if (k + seed) % 3 == 1 and (u := freewall(leg, k, 1, leg.P * 6 + 1.9, 1.5)) is not None: washing(f"wash{leg.name}{k}", turned(leg.F, u, 0.62), k, 4)
