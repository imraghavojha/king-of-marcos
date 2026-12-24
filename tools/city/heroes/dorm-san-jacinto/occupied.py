# The set `occupied`: a company of the army is billeted here. They took the beds nobody slept in, and nailed their own list under the board.
# Everything here carries set="occupied" and holds up nothing that stays when the set is taken away.
OC, WOODC, IRONC, BAGC = "occupied", "lumber#7c6440@0.35", "steel#3a3b3d@0.5", "canvas#8d8060@0.5"
def ocl(x, y, z, color="#ffbf7a", cd=260, rad=5.0, flicker=0.25): kit.light((x, y, z), color, cd, rad, OC, flicker=flicker)
def bags(m, w, d, rows, z=0.0):
    """Sandbags, laid like bricks."""
    for j in range(rows):
        n = max(1, round(w / 0.55)); o = 0.14 * (j % 2)
        for i in range(n): u = -w / 2 + w * i / n; m.box((u + 0.012 + o * (i > 0), -d / 2 + 0.02 * ((i + j) % 2), z + 0.2 * j), (u + w / n - 0.012 + o * (i < n - 1), d / 2 - 0.03 * ((i + j) % 3 == 0), z + 0.2 * j + 0.19), (BAGC, "canvas#9a8c69@0.5", "canvas#7f7356@0.5")[(i * 2 + j) % 3], "z-")
def crates(m, G, n, seed=0):
    rr = random.Random(seed)
    for i in range(n): u, zz = (i % 3) * 0.62 - 0.6, 0.45 * (i // 3); G.box(m, (u, 0.02, zz), (u + 0.58, 0.5, zz + 0.43), (WOODC, "lumber#6a5636@0.35")[(i + seed) % 2], "z-"); [G.box(m, (u + a, 0.0, zz), (u + a + 0.05, 0.52, zz + 0.435), "lumber#5d4a2e@0.35", "z- z+") for a in (0.06, 0.47)]
# The rooms they sleep in
n_ = 0
for F, ub, um, v0, v1, k, st, i, row in ROOMS:
    if st != "s": continue
    sg = 1 if um > ub else -1; toward = "u+" if sg > 0 else "u-"; n_ += 1; G = by(F, ub + 0.03 * sg, v1 - (2.95 if i % 5 == 3 else 2.5), toward); r.cot(f"cot{n_}", G, L[k], k, i); x, y = G(0, 0.3); ocl(x, y, L[k] + 0.95, "#ffb46a", 170, 4.0)
# The hall: arms in a pyramid, a long table, their own list
def pile(name, x, y, z, k=0):
    def draw(m, G):
        for i in range(4): a = 0.5 + i * math.pi / 2; r.musket(m, (0.42 * math.cos(a), 0.42 * math.sin(a), 0.0), (-0.06 * math.cos(a), -0.06 * math.sin(a), 1.42))
    r.oc(name, lab.Frame(x, y - 0.4, 0), z, k, 0.8, 0.8, 1.45, lambda m, G: draw(m, G), "woodPost", health=40)
ZH = L[0]
for i, (x, y) in enumerate(((-6.6, -0.2), (-5.2, 0.6), (3.4, -13.0))): pile(f"arms{i}", x, y, ZH)
r.oc("store", lab.Frame(-3.4, -17.98, 0), ZH, 0, 1.9, 0.55, 1.3, lambda m, G: crates(m, G, 8, 1), "woodFloor"); r.oc("store2", lab.Frame(-0.9, -17.98, 0), ZH, 0, 1.9, 0.55, 0.9, lambda m, G: crates(m, G, 5, 2), "woodFloor")
def table(m, G): m.box((-1.4, -0.4, 0.72), (1.4, 0.4, 0.77), WOODC); [m.box((u - 0.05, v - 0.05, 0), (u + 0.05, v + 0.05, 0.72), "lumber#5d4a2e@0.35", "z- z+") for u in (-1.25, 1.25) for v in (-0.3, 0.3)]; m.face([(-0.7, -0.3, 0.775), (0.5, -0.3, 0.775), (0.5, 0.3, 0.775), (-0.7, 0.3, 0.775)], "paint#d9cda9@0.3", (0, 0, 1)); m.lathe([(0.06, 0.0), (0.07, 0.12), (0.03, 0.2), (0.0, 0.24)], (0.9, 0.0, 0.77), "paint#ffcf8a@0!0.8", 6); m.lathe([(0.04, 0.0), (0.045, 0.1), (0.0, 0.09)], (-1.0, 0.1, 0.77), "steel#8b8f90@0.2", 6)
r.oc("muster", lab.Frame(-5.4, -14.9, 0), ZH, 0, 2.8, 0.8, 0.8, table); ocl(-4.5, -14.5, ZH + 1.4, cd=420, rad=6.5)
def nailed(m, G):
    m.box((-1.0, -0.02, 0.0), (1.0, 0.03, 0.42), "lumber#8a7048@0.35"); m.text("BILLETED  41", (0, 0.032, 0.12), 0.18, "paint#2a2622@0.2", 0.003, right=(-1, 0, 0), fit=1.85)
F = lab.Frame(-8.7, -7.78, -math.pi / 2); p = kit.panel("oc.list", "partition", "woodDoor", (*F(0, 0.03), ZH + 0.62), F.angle, 0, (2.0, 0.42, 0.05), 0, set=OC, supports="pw.0.0"); nailed(p.mesh((*F(0, 0.03), ZH + 0.41), True), None)
# Corridors: washing on a line, packs along the wall, a watch at the head of each stair
def washing(name, x0, y, k, n):
    def draw(m, G):
        m.beam((-n * 0.35, 0, 2.2), (n * 0.35, 0, 2.2), 0.012, 0.012, "paint#cfc7b0@0.2", caps=False)
        for i in range(n): u = (i - (n - 1) / 2) * 0.66; hh = 0.75 + 0.2 * (i % 3 == 1); [m.face([(u - 0.24, 0.006 * o, 2.2), (u + 0.24, 0.006 * o, 2.2), (u + 0.22, 0.05 * o, 2.2 - hh), (u - 0.25, 0.04 * o, 2.2 - hh)], ("canvas#c9c2ab@0.3", "canvas#5c5a41@0.4", "canvas#8f3b36@0.3")[i % 3], (0, o, 0)) for o in (1, -1)]
    p = kit.panel(f"oc.{name}", "parapet", "woodPost", (x0, y, L[k] + 1.75), 0, 0, (n * 0.7, 0.95, 0.06), k, set=OC, health=10, supports=min((q for q in kit.panels if q.kind == "floor" and q.props["storey"] == k and abs(q.center[2] - L[k]) < 0.4), key=lambda q: math.dist(q.center[:2], (x0, y))).name); draw(p.mesh((x0, y, L[k]), True), None)
for i, (x, y, k, a) in enumerate(((-30.6, -18.13, 1, math.pi), (16.9, -19.93, 2, 0.0), (-27.2, 18.13, 2, 0.0), (8.0, 19.93, 1, math.pi), (30.8, 18.13, 3, 0.0), (-9.6, -19.93, 3, 0.0))): r.oc(f"packs{i}", lab.Frame(x, y, a), L[k], k, 1.3, 0.36, 0.66, lambda m, G: [r.pack(m, lab.Frame(*G(u, 0.02), G.angle), 0.0) for u in (-0.36, 0.3)], "woodFloor", health=30)
# Outside: bags across the porch, a post in the court, a pot over a fire
for i, (x, y, w, a, rows) in enumerate(((-4.9, -36.6, 3.0, 0.2, 5), (5.1, -36.6, 3.0, -0.2, 5), (-9.0, -30.9, 2.4, 0.0, 4), (9.6, -31.0, 2.4, 0.1, 4))): z = land(x, y); p = kit.panel(f"oc.bags{i}", "parapet", "studStone", (x, y, z + rows * 0.1), a, 0, (w, rows * 0.2, 0.5), 0, set=OC); bags(p.mesh((x, y, z)), w, 0.5, rows)
z = land(-24.6, 5.4)
p = kit.panel("oc.fire", "parapet", "steelColumn", (-24.6, 5.4, z + 0.6), 0, 0, (1.3, 1.2, 1.3), 0, set=OC); m = p.mesh((-24.6, 5.4, z)); [m.beam((0.62 * math.cos(a), 0.62 * math.sin(a), 0), (0, 0, 1.5), 0.04, 0.04, IRONC) for a in (0.3, 2.4, 4.5)]; m.lathe([(0.2, 0.42), (0.27, 0.6), (0.24, 0.78), (0.0, 0.74)], (0, 0, 0), IRONC, 8); m.beam((0, 0, 0.78), (0, 0, 1.45), 0.012, 0.012, IRONC, up=(1, 0, 0), caps=False)
for i in range(5): a = i * 1.257; m.beam((0.4 * math.cos(a), 0.4 * math.sin(a), 0.05), (0.03 * math.cos(a), 0.03 * math.sin(a), 0.16), 0.09, 0.09, "lumber#3b2a1f@0.5"); m.face([(0.12 * math.cos(a - 0.5), 0.12 * math.sin(a - 0.5), 0.1), (0.12 * math.cos(a + 0.5), 0.12 * math.sin(a + 0.5), 0.1), (0.05 * math.cos(a), 0.05 * math.sin(a), 0.4)], "paint#ff8a3a@0!1.0", (math.cos(a), math.sin(a), 0.3))
ocl(-24.6, 5.4, z + 0.8, "#ff9a4a", 800, 9.0, 0.5)
for i, (x, y, a) in enumerate(((-22.9, 5.6, 1.7), (-25.4, 7.1, 3.0))): r_ = land(x, y); p = kit.panel(f"oc.log{i}", "parapet", "woodPost", (x, y, r_ + 0.2), a, 0, (1.6, 0.4, 0.4), 0, set=OC); p.mesh((x, y, r_)).tube((-0.8, 0, 0.2), (0.8, 0, 0.2), 0.2, "lumber#5a4532@0.4", 7)
washing("wash1", -15.0, -14.6, 0, 5); washing("wash2", 42.4, 22.4, 1, 4)
