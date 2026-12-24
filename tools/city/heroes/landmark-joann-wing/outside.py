# The ground round the tower, its lamps, places, the far model. Runs inside model.py.
s.pad(4.66, -1.8, 6.2, 1.9, 0.09, 0.6, WALK, WALK, cut=9); s.pad(1.0, 4.52, 2.9, 5.7, 0.09, 0.6, WALK, WALK, cut=9); s.pad(2.0, -5.7, 4.0, -4.52, 0.09, 0.7, WALK, WALK, cut=9)
# Down pipes on the low side, a lamp over each door. Drawn in the axes of the wall: along, out, up.
def on_wall(f, k, u): return f.mesh(min((q for q in kit.panels if q.name.startswith(f"{f.name}.{k}.") and q.kind == "wall"), key=lambda q: math.dist(q.center[:2], f.point(u)[:2])))
for f, u in ((WALLS["w"], 0.4), (WALLS["w"], 8.6)):
    for k in range(N): on_wall(f, k, u).box((u - 0.05, 0.05, L[k] if k else low + 0.4), (u + 0.05, 0.15, LV[k + 1]), COPE, "z-")
for f, u, z in ((WALLS["e"], 6.9, 3.4), (WALLS["s"], 3.0, 2.9), (WALLS["n"], 5.5, 2.9)):
    q = f.point(u, 0.35); kit.light((q[0], q[1], z - 0.1), "#ffd9a6", 480, 9, "yard"); m = on_wall(f, 0, u); m.lathe([(0.0, 0.12), (0.1, 0.1), (0.13, -0.05), (0.0, -0.09)], (u, 0.35, z), "paint#ffe0b0@0!0.8", 8); m.beam((u, 0.35, z + 0.1), (u, 0, z + 0.16), 0.04, 0.04, COPE)
if HIGH:  # the arm of the hoist over the loading door
    f, u, z, Y_ = WALLS["e"], C[1] - HY, L[2] + 2.95, "paint#c2902f@0.35"; m = on_wall(f, 2, u); m.box((u - 0.07, 0, z), (u + 0.07, 1.45, z + 0.2), Y_, "y-"); m.beam((u, 0.02, z - 0.55), (u, 0.95, z), 0.08, 0.08, Y_); m.tube((u, 1.2, z), (u, 1.2, z - 0.75), 0.012, "steel#9da0a0@0.3", 5); m.tube((u, 1.2, z - 0.75), (u, 1.2, z - 0.92), 0.06, DARKSTEEL, 6)

pl = kit.place
for n, p, note in (("Roller door to the yard", (3.6, -0.1, L[0]), "level 1, 3.2 wide"), ("South door", (2.98, -3.7, L[0]), "level 1"), ("North door", (1.92, 3.7, L[0]), "level 1, toward the kilns")): pl("Exterior doors", n, p, note)
if HIGH:
    pl("Exterior doors", "Loading door of the hoist", (3.6, HY, L[2]), "level 3; the army's planks lead from it to the low roof of the west block")
    for k in range(N - 1): pl("Stairs", f"Tower stair, level {k + 1} to {k + 2}: foot", (-3.45, -1.6, L[k])); pl("Stairs", f"Tower stair, level {k + 1} to {k + 2}: head", (-1.85, -1.6, L[k + 1]))
for k, (n, p, note) in enumerate((("Clay and glaze", (1.0, 1.0), "ochre"), ("Archive of drawings", (3.1, 1.2), "brick red"), ("Hoist loft", (2.0, 0.4), "blue-green"), ("Drawing room", (1.7, -1.4), "moss green, windows on four sides"))[:N]): pl(f"Level {k + 1}", n, (*p, L[k]), note)
if HIGH:
    for n, p, note in (("The pigeon post", (2.6, 2.4, L[3]), "sent 14, back 14, answers 0; nobody else has this"), ("Roll of arms", (1.7, -2.75, L[1]), "every company, three fields empty"), ("Plank bridge, middle", (10.0, HY, 9.7), "over the yard, 9 m up"), ("Plank bridge, end on the low roof", (17.2, HY, 9.12), "on Joann Cole Mitte")): pl("Set `occupied`", n, p, note)
pl("Outside", "Yard before the roller door", (7.4, 0.0, land(7.4, 0.0)), "between tower and west block")


def far(m):
    def side(a, z, lo, hi, mat, off=0.0): l = math.dist(a, z); n = ((a[1] - z[1]) / l, (z[0] - a[0]) / l, 0); a, z = [(q[0] + n[0] * off, q[1] + n[1] * off) for q in (a, z)]; m.quad((*a, lo), (*z, lo), (*z, hi), (*a, hi), mat, n)
    for f in WALLS.values():
        side(f.a, f.b, low, TOP + 0.2, TAN); a, z = f.point(1.0), f.point(f.length - 1.0)
        for k in range(1, N): side(a[:2], z[:2], L[k] + 1.1, L[k] + 2.6, "paint#4d4a45@0.2", 0.06)
    m.face([(A[0] - o_, A[1] - o_, TOP + 0.23), (B[0] - o_, B[1] + o_, TOP + 0.23), (C[0] + o_, C[1] + o_, TOP + 0.23), (D[0] + o_, D[1] - o_, TOP + 0.23)], DARKTIN, (0, 0, 1))
kit.sheets.clear(); kit.far.append(far)
