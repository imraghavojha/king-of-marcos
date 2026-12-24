# Things inside and round the equipment house, the set, lamps, places, the far model. Runs inside model.py.
rn = random.Random(87); SET = "occupied"; Z = L[0]
def along(n, a, e): return [a + (e - a) * (i + 0.5) / n for i in range(n)]

# ==== The switch room at the east end.
def board(m, w, d, hh):
    """Switchgear: four grey doors, meters, one big lever."""
    m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "paint#7f8784@0.35", "z-"); y = d / 2 + 0.004
    for i, x in enumerate(along(4, -w / 2, w / 2)):
        q = w / 8 - 0.02; [m.box((x - q, d / 2, a), (x + q, d / 2 + 0.02, e), "paint#8c9490@0.3", "y-") for a, e in ((-hh / 2 + 0.1, 0.1), (0.14, hh / 2 - 0.05))]; m.face([(x + 0.09 * math.cos(j * 0.628), y + 0.02, 0.62 + 0.09 * math.sin(j * 0.628)) for j in range(10)], PAPER, (0, 1, 0)); a_ = 2.4 - 0.5 * i; m.beam((x, y + 0.024, 0.6), (x + 0.07 * math.cos(a_), y + 0.024, 0.6 + 0.07 * math.sin(a_)), 0.008, 0.004, HUES[5]); m.box((x - 0.02, d / 2 + 0.02, 0.24), (x + 0.02, d / 2 + 0.05, 0.36), ("paint#a3292b@0.1", "paint#3b6b45@0.1")[i % 2])
        for j in range(5): m.box((x - 0.12, d / 2 + 0.02, -0.75 + j * 0.05), (x + 0.12, d / 2 + 0.024, -0.73 + j * 0.05), "paint#3a3f3d@0.2", "y-")
ob("board", E, 4.55, 1.28, 0, 1.9, 0.45, 1.95, board, math.pi, build="metalSheet")
ob("transformer", E, 4.0, -1.1, 0, 1.0, 0.7, 1.25, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2 + 0.08), (w / 2, d / 2, hh / 2 - 0.1), "paint#5e6f62@0.35", "z-"), [m.box((x - 0.02, d / 2, -hh / 2 + 0.15), (x + 0.02, d / 2 + 0.09, hh / 2 - 0.2), "paint#5e6f62@0.35", "y-") for x in along(9, -w / 2, w / 2)], [m.lathe([(0.0, hh / 2), (0.05, hh / 2), (0.05, hh / 2 - 0.1)], (x, 0, 0), "paint#7a4a30@0.2", 8) for x in (-0.3, 0, 0.3)]), 0.0, build="metalSheet")
m = on(E, 4.7, 0.2, 0); m.box((3.7, 0.35, Z + 0.004), (5.5, 1.0, Z + 0.012), "paint#26282a@0.3", "z-"); [m.box((3.7, y, Z + 0.006), (5.5, y + 0.05, Z + 0.014), YEL, "z-") for y in (0.32, 0.98)]  # rubber mat with a yellow edge

# ==== The main room: what a grounds crew keeps.
def mower(m, w, d, hh):
    R_, t = "paint#a8372a@0.35", -hh / 2; m.box((-0.75, -0.42, t + 0.28), (0.25, 0.42, t + 0.5), R_); m.box((0.1, -0.28, t + 0.45), (0.8, 0.28, t + 0.85), R_); m.box((-0.55, -0.24, t + 0.5), (-0.1, 0.24, t + 0.62), HUES[5]); m.box((-0.62, -0.24, t + 0.6), (-0.5, 0.24, t + 0.98), HUES[5]); m.beam((0.15, 0, t + 0.8), (-0.05, 0, t + 1.0), 0.03, 0.03, IRON); m.box((-0.45, -0.5, t + 0.1), (0.3, 0.5, t + 0.26), "paint#3a3c3e@0.4"); m.tube((-0.05, -0.16, t + 1.0), (-0.05, 0.16, t + 1.0), 0.016, HUES[5], 6)
    for x, r_, y in ((-0.52, 0.27, 0.4), (0.58, 0.18, 0.34)): [m.tube((x, o * y, t + r_), (x, o * (y + 0.14), t + r_), r_, "paint#202123@0.3", 12) for o in (-1, 1)]
ob("mower", E, -5.28, -0.56, 0, 1.75, 1.0, 1.05, mower, math.pi / 2, build="metalSheet")
def tools(m, w, d, hh):
    """Rakes, spades, a fork, brooms on a board of pegs."""
    m.box((-w / 2, -d / 2, 0.42), (w / 2, -d / 2 + 0.03, 0.52), PLY)
    for i, x in enumerate(along(8, -w / 2, w / 2)):
        m.beam((x, -d / 2 + 0.06, -hh / 2 + 0.35), (x, -d / 2 + 0.05, hh / 2 - 0.05), 0.028, 0.028, MAPLE, caps=False)
        if i % 4 == 0: m.box((x - 0.17, -d / 2 + 0.04, -hh / 2 + 0.3), (x + 0.17, -d / 2 + 0.07, -hh / 2 + 0.34), IRON); [m.box((x + e - 0.006, -d / 2 + 0.05, -hh / 2 + 0.2), (x + e + 0.006, -d / 2 + 0.062, -hh / 2 + 0.3), IRON) for e in along(8, -0.17, 0.17)]
        elif i % 4 == 1: m.face([(x - 0.1, -d / 2 + 0.06, -hh / 2 + 0.36), (x + 0.1, -d / 2 + 0.06, -hh / 2 + 0.36), (x + 0.09, -d / 2 + 0.07, -hh / 2 + 0.12), (x, -d / 2 + 0.07, -hh / 2 + 0.05), (x - 0.09, -d / 2 + 0.07, -hh / 2 + 0.12)], ZINC, (0, 1, 0))
        elif i % 4 == 2: m.box((x - 0.18, -d / 2 + 0.03, -hh / 2 + 0.2), (x + 0.18, -d / 2 + 0.09, -hh / 2 + 0.36), ("canvas#b99b5f@0.4", "paint#7a5a34@0.3")[i % 8 == 2])
        else: [m.beam((x + e, -d / 2 + 0.06, -hh / 2 + 0.05), (x + e, -d / 2 + 0.06, -hh / 2 + 0.36), 0.012, 0.012, IRON) for e in (-0.08, -0.03, 0.03, 0.08)]; m.beam((x - 0.09, -d / 2 + 0.06, -hh / 2 + 0.36), (x + 0.09, -d / 2 + 0.06, -hh / 2 + 0.36), 0.015, 0.015, IRON)
ob("tools", E, -1.25, -1.4, 0, 1.4, 0.16, 1.7, tools, 0.0)
bench(E, 2.68, -1.22, 0, 1.1, 0.55, "tools", vise=True)
m = b.above(0, 1.3, Z); [m.tube((-5.8, y, 2.28 + dz), (3.25, y, 2.28 + dz), 0.045, mat, 7, caps=False) for y, dz, mat in ((1.36, 0.0, "steel#a9aaa6@0.35"), (1.24, 0.03, "paint#a3292b@0.3"))]
m = on(E, -3.2, -0.2, 0); [m.face([(x + r_ * math.cos(j * 0.785) * rn.uniform(0.6, 1), y + r_ * math.sin(j * 0.785) * rn.uniform(0.6, 1), Z + 0.005) for j in range(8)], "paint#4a4741@0.5", (0, 0, 1)) for x, y, r_ in ((-4.4, -0.2, 0.3), (-3.6, -0.5, 0.2), (0.6, -0.3, 0.24), (-1.9, 0.2, 0.14))]
for x in (-3.6, 0.6): strip(kit, b, E, x - 0.7, x + 0.7, -0.3, 2.42, "room", 600, 7, 0.0, True)
strip(kit, b, E, 4.0, 5.2, 0.0, 2.42, "room", 450, 5, 0.0, True)

# ==== The set. The diesel ran out on the third day, so the squires pedal: the light of the workshops comes from four bicycles.
SEATS = ((-4.75, "paint#7f2620@0.2"), (-2.85, "paint#2c4a5c@0.2"), (0.62, "paint#c9b37a@0.2"), (2.4, "paint#3f5a3f@0.2"))
for i, (x, tint) in enumerate(SEATS):
    if not fits(E, x, 0.92, 1.7, 0.4, 0): continue
    bike((x, 0.92), 0.0, tint, Z + 0.1, 0, over_ := [f for f in b.floors if f[0] <= x <= f[2] and f[1] <= 0.92 <= f[3]][0][5].name, lean=0.0); kit.panels[-1].props["set"] = SET; m = kit.panels[-1].mesh((x, 0.92, Z), True)
    for u in (-0.52, 0.52): [m.beam((u, o * 0.3, 0), (u, 0, 0.45), 0.04, 0.04, STACK) for o in (-1, 1)]; m.box((u - 0.04, -0.32, 0), (u + 0.04, 0.32, 0.05), STACK, "z-")
    m.lathe([(0.0, 0.1), (0.09, 0.1), (0.09, -0.1), (0.0, -0.1)], (-0.98, 0, 0.3), "steel#8a8c8e@0.35", 9); [m.beam((-0.98, 0.03, 0.3 + o * 0.08), (-0.52, 0.03, 0.44 + o * 0.33), 0.012, 0.03, "paint#1c1c1e@0.3", caps=False) for o in (-1, 1)]; m.box((-1.08, -0.14, 0), (-0.86, 0.14, 0.22), STACK, "z-"); m.tube((-1.0, 0.12, 0.3), (-1.0, 0.44, 0.06), 0.012, "paint#a3292b@0.1", 5, caps=False)
def cells_(m, w, d, hh):
    """A row of car batteries, wired in line."""
    n = round(w / 0.32); m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, -hh / 2 + 0.06), STACK, "z-")
    for i, x in enumerate(along(n, -w / 2, w / 2)): m.box((x - 0.13, -d / 2 + 0.03, -hh / 2 + 0.06), (x + 0.13, d / 2 - 0.03, hh / 2 - 0.03), ("paint#232528@0.25", "paint#2d3a4e@0.25", "paint#3a3b3a@0.3")[i % 3], "z-"); [m.lathe([(0.0, hh / 2), (0.016, hh / 2), (0.016, hh / 2 - 0.03)], (x + o * 0.08, 0, 0), ("paint#a3292b@0.1", ZINC)[o > 0], 6) for o in (-1, 1)]; i < n - 1 and m.beam((x + 0.08, 0, hh / 2), (x + 0.24, 0, hh / 2), 0.014, 0.014, "paint#a3292b@0.1")
ob("cells", E, 5.2, -1.33, 0, 1.25, 0.26, 0.32, cells_, 0.0, SET, build="metalSheet")
def notice(m, w, d, hh):
    m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), PAPER); m.box((-w / 2, d / 2, hh / 2 - 0.17), (w / 2, d / 2 + 0.003, hh / 2 - 0.02), "paint#7d2430@0.1", "y-"); y = d / 2 + 0.005
    m.text("FOUR RIDE. ALL SEE.", (0, y, hh / 2 - 0.125), 0.065, PAPER, 0.003, right=(-1, 0, 0), fit=w * 0.95); [m.text(t, (0, y, hh / 2 - 0.27 - i * 0.1), 0.05, HUES[5], 0.003, right=(-1, 0, 0), fit=w * 0.9) for i, t in enumerate(("1 HOUR EACH", "NO COASTING"))]
for j, (x, y, t) in enumerate(((-3.8, 1.5, math.pi), (1.6, 1.5, math.pi))): p = kit.panel(f"notice.{j}", "rail", "railing", (x, y, Z + 1.28), t, 0, (0.78, 0.5, 0.03), 0, set=SET, supports="n.0.0" if j == 0 else "n.0.4", health=30); notice(p.mesh(None, True), 0.78, 0.03, 0.5)
wire = kit.panel("bulbs", "rail", "railing", (-1.2, 0.45, Z + 2.06), 0, 0, (8.6, 0.16, 0.05), 0, set=SET, supports="n.0.2", health=20); m = wire.mesh((-1.2, 0.45, Z + 2.12), True); X_ = [-4.3 + 8.6 * i / 12 for i in range(13)]; H_ = lambda i: -0.09 * math.sin(math.pi * (i % 4) / 4)
for i in range(12): m.beam((X_[i], 0, H_(i)), (X_[i + 1], 0, H_(i + 1)), 0.01, 0.01, "paint#1c1c1e@0.2", caps=False); i % 2 or m.lathe([(0.0, -0.09), (0.03, -0.06), (0.012, 0.0)], (X_[i + 1], 0, H_(i + 1)), "paint#ffd99a@0!1.6", 7)
for x in (-4.4, -1.2, 2.0): kit.light((x, 0.45, Z + 1.95), "#ffcf8a", 260, 5, "occupied")

# ==== Round the house.
s.pad(-4.7, -3.1, -1.8, -1.83, 0.09, 0.6, WALK, WALK, cut=9); s.pad(0.0, -2.9, 2.2, -1.83, 0.09, 0.6, WALK, WALK, cut=9); s.pad(-1.95, 1.83, 0.0, 2.95, 0.09, 0.5, WALK, WALK, cut=9); s.pad(6.14, -0.9, 7.3, 0.9, 0.09, 0.6, WALK, WALK, cut=9)
def on_wall(f, u): return f.mesh(min((q for q in kit.panels if q.name.startswith(f"{f.name}.0.") and q.kind == "wall"), key=lambda q: math.dist(q.center[:2], f.point(u)[:2])))
for f, u, z in ((WALLS["s"], 6.6, 2.45), (WALLS["n"], 6.2, 2.1), (WALLS["e"], 0.7, 2.1)):
    q = f.point(u, 0.3); kit.light((q[0], q[1], z - 0.1), "#ffd9a6", 360, 8, "yard"); m = on_wall(f, u); m.lathe([(0.0, 0.1), (0.09, 0.08), (0.11, -0.05), (0.0, -0.08)], (u, 0.28, z), "paint#ffe0b0@0!0.8", 8); m.beam((u, 0.28, z + 0.08), (u, 0, z + 0.12), 0.035, 0.035, COPE)
m = on_wall(WALLS["s"], 6.9); m.text("870", (6.95, 0.0, 1.55), 0.2, "paint#4a4038@0.2", 0.012, right=(1, 0, 0), fit=0.7)
def unit(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "paint#c3c0b4@0.4", "z-"); [m.box((-w / 2 + 0.08, -d / 2 - 0.012, z), (w / 2 - 0.08, -d / 2, z + 0.03), "paint#5d6062@0.3", "y+") for z in along(8, -hh / 2 + 0.1, hh / 2 - 0.1)]; m.face([(0.3 * math.cos(i * 0.628), 0.3 * math.sin(i * 0.628), hh / 2 + 0.006) for i in range(10)], "paint#26282a@0.2", (0, 0, 1))
z = land(4.2, -2.5); p = kit.panel("unit", "parapet", "metalSheet", (4.2, -2.5, z + 0.5), 0, 0, (1.1, 1.04, 0.8), 0); unit(p.mesh(None), 1.1, 0.8, 1.0)
z = land(-5.4, -2.6); p = kit.panel("tank", "parapet", "metalSheet", (-5.45, -2.55, z + 0.7), 0, 0, (1.2, 1.44, 0.7), 0); m = p.mesh(None); m.tube((-0.6, 0, 0.12), (0.6, 0, 0.12), 0.36, "paint#c7c3b5@0.45", 12); [m.box((x - 0.05, -0.3, -0.72), (x + 0.05, 0.3, -0.1), IRON, "z-") for x in (-0.4, 0.4)]; m.text("DIESEL", (0, -0.362, 0.07), 0.12, "paint#8c2a22@0.2", 0.004, right=(1, 0, 0), fit=0.9)
m = p.mesh(None); m.box((-0.17, -0.375, -0.12), (0.17, -0.365, -0.02), PAPER, "y+"); m.text("EMPTY", (0, -0.376, -0.095), 0.055, HUES[5], 0.003, right=(1, 0, 0), fit=0.3)

# Pallets stacked behind the house, higher and higher along the wall: the way onto the roof.
for i in range(5):
    x, top_ = -5.9 + 0.78 * (i + 0.5), 0.71 + 0.372 * i; z = land(x, 2.7) - 0.05; hh = top_ - z; p = kit.panel(f"pallets.{i}", "parapet", "woodDoor", (x, 2.69, z + hh / 2), 0, 0, (0.77, hh, 0.95), 0); m = p.mesh(None); n = max(2, round(hh / 0.14)); e = hh / n
    for j in range(n): m.box((-0.38, -0.47, -hh / 2 + j * e + e * 0.72), (0.38, 0.47, -hh / 2 + (j + 1) * e), (TIMBERY, STACK, "lumber#77634a@0.5")[(i + j) % 3]); [m.box((-0.36, v - 0.05, -hh / 2 + j * e), (0.36, v + 0.05, -hh / 2 + j * e + e * 0.72), TIMBERY, "z- z+") for v in (-0.41, 0.0, 0.41)]

pl = kit.place
for n, p, note in (("Roller door", (-3.26, -1.1, Z), "to the service yard, 2.5 wide"), ("Yard door", (1.14, -1.0, Z), ""), ("Hill door", (-1.0, 1.1, Z), "to North Comanche Street"), ("Switch room, end door", (5.4, 0.0, Z), "")): pl("Exterior doors", n, p, note)
pl("Level 1", "Equipment room", (-0.6, -0.4, Z), "mower, tools, bench"); pl("Level 1", "Switch room", (4.7, 0.1, Z), "board and transformer")
pl("Set `occupied`", "The four bicycles", (-2.0, 0.2, Z), "the squires pedal for the light of the workshops; nobody else has this")
pl("Outside", "In front, on the yard", (-0.8, -3.8, land(-0.8, -3.8)), ""); pl("Outside", "Behind, on the hill", (3.0, 3.4, land(3.0, 3.4)), "the roof is within reach from here"); pl("Outside", "On the roof", (0.0, 0.6, z_(0.6)), "up the pallets behind the house")

def far(m):
    c = [A, B, C, D]; up = lambda p: HIGH if p in (A, D) else EAVE; [m.quad((*a, low), (*e, low), (*e, up(e)), (*a, up(a)), WALLB, n) for a, e, n in zip(c, c[1:] + c[:1], ((-1, 0, 0), (0, 1, 0), (1, 0, 0), (0, -1, 0)))]
    m.face([(A[0] - o_, A[1] - o_, z_(A[1] - o_)), (C[0] + o_, A[1] - o_, z_(A[1] - o_)), (C[0] + o_, C[1] + o_, z_(C[1] + o_)), (A[0] - o_, C[1] + o_, z_(C[1] + o_))], DARKTIN, (0, 0, 1))
kit.sheets.clear(); kit.far.append(far)
