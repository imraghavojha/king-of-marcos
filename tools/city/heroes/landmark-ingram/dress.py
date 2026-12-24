# Furniture, lamps, signs and the occupation. Runs inside model.py, after the walls between rooms and before the ground.
import random

from heraldry import banner  # noqa: E402

rnd = random.Random(14)
Z = L[0]
# What the big arch shows from the street must not wait for the rooms to load: the lobby's shell belongs to the outside mesh.
for p in kit.panels:
    x, y, z = p.center
    core_ = -46.6 < (x + y) * lab.R_ < -41.8 and 12.8 < (y - x) * lab.R_ < 28.2
    if -23 < x < 6.2 and -1 < y < 30.4 and z < 15 or 2.7 < x < 40.8 and 9.0 < y < 24 and z < 5.3 or x > 40.65 and y > 5.7 or -26 < x < -11 and 15 < y < 23 and z < 19.5 or core_:
        p.meshes = {(o, False, tag + "shell" if i else tag): m for (o, i, tag), m in p.meshes.items()}


def at(F, u, v, k): return b.on(*F(u, v), L[k])
def sign(F, u, v, k, out, text, w=0.3, along=1):
    """The little plate beside a door: room number on maroon."""
    m = at(F, u, v + 0.4 * out, k); z = L[k] + 1.5; q = lambda a, c, d: F(u + a, v + d * out, z + c)
    m.face([q(-w / 2, -0.1, 0.012), q(w / 2, -0.1, 0.012), q(w / 2, 0.12, 0.012), q(-w / 2, 0.12, 0.012)], "paint#501214@0.05", F.way(0, out))
    m.text(text, q(0, -0.03, 0.0), 0.085, "paint#eee8da@0.05", 0.016, right=F.way(-out, 0), fit=w)


def classroom(F, box, k, face, rows=5, banks=2, seats=2, circuit=None, second=None, neat=0.9):
    """Long tables in rows, grey chairs, whiteboards on two walls, a lectern with two screens, lines of light."""
    u0, v0, u1, v1 = box; q = math.pi / 2
    G, wide, deep = {"v-": (lab.Frame(*F(u0, v0), F.angle), u1 - u0, v1 - v0), "v+": (lab.Frame(*F(u1, v1), F.angle + math.pi), u1 - u0, v1 - v0), "u-": (lab.Frame(*F(u0, v1), F.angle - q), v1 - v0, u1 - u0), "u+": (lab.Frame(*F(u1, v0), F.angle + q), v1 - v0, u1 - u0)}[face]
    z = L[k]; mid_ = G(wide / 2, 0.6); m = b.on(*mid_, z)
    accent = b.on(*G(wide / 2, 0.5), z); top_ = (LV[k + 1] - 0.3 if k < 4 else 23.4); accent.face([G(0.02, 0.006, z + 0.18), G(wide - 0.02, 0.006, z + 0.18), G(wide - 0.02, 0.006, top_), G(0.02, 0.006, top_)], OLIVE, G.way(0, 1))
    whiteboard(G, m, wide * 0.18, wide * 0.82, 0.0, z, 1)
    gap = 1.95; aisle = 1.4; side = 1.3; run_ = (wide - 2 * side - aisle * (banks - 1)) / banks; n = max(1, int(run_ / 1.55)); w = run_ / n
    for r in range(rows):
        v = 2.9 + r * gap
        if v > deep - 1.1: break
        for a in range(banks):
            for i in range(n):
                u = side + a * (run_ + aisle) + w * (i + 0.5); m = b.on(*G(u, v), z); tables(G, m, u, v, z, w - 0.04)
                for e in range(seats):
                    if rnd.random() < 0.10: continue
                    chair(G, m, u + (e - (seats - 1) / 2) * w / seats, v + 0.52 + (0 if rnd.random() < neat else 0.3), z, 0 if rnd.random() < neat else rnd.uniform(-0.7, 0.7))
    lectern = workbench(h, f"lectern.{k}.{mid_[0]:.0f}.{mid_[1]:.0f}", G, wide * 0.5 - 0.8, 0.75, wide * 0.5 + 0.8, 1.45, z, k, top=TOPS, h=0.95, body="paint#26272a@0.1"); f_ = lab.Frame(); [monitor(f_, lectern.mesh(None, True), s_ * 0.33, 0.0, 0.475, math.pi + s_ * 0.2) for s_ in (-1, 1)]
    for i in (0.27, 0.73): strip(kit, b, G, 1.0, wide - 1.0, deep * i, (LV[k + 1] - 0.3 if k < 4 else 23.4), circuit or f"level{k + 1}", 1500, 10)
    c = G(wide / 2, 3.4); top = LV[k + 1] - 0.3 if k < 4 else 23.4; mm = b.above(*c, z + 1); mm.box((c[0] - 0.2, c[1] - 0.16, top - 0.62), (c[0] + 0.2, c[1] + 0.16, top - 0.45), "paint#e4e4e0@0.1"); mm.tube((*c, top - 0.45), (*c, top), 0.02, STEEL, 6, caps=False)
    return G, wide, deep


def benches(F, box, k, tag, rows=2, hoods=True, stools=True, circuit=None):
    """A teaching or research lab: island benches with a reagent shelf, stools, fume hoods on the wall."""
    u0, v0, u1, v1 = box; z = L[k]; long_ = u1 - u0
    for r in range(rows):
        v = v0 + (v1 - v0) * (r + 0.75) / (rows + 0.6)
        for i, (a, c) in enumerate(((u0 + 1.5, (u0 + u1) / 2 - 0.65), ((u0 + u1) / 2 + 0.65, u1 - 1.5))):
            def stuff(m, w, d, t):
                m.box((-w / 2 + 0.1, -0.13, t + 0.38), (w / 2 - 0.1, 0.13, t + 0.42), "glass#cfdcd9" if False else "paint#cfd4d2@0.05"); [m.box((x - 0.02, -0.1, t), (x + 0.02, 0.1, t + 0.78), STEEL, "z-") for x in (-w / 2 + 0.12, 0, w / 2 - 0.12)]; m.box((-w / 2 + 0.1, -0.13, t + 0.74), (w / 2 - 0.1, 0.13, t + 0.78), "paint#cfd4d2@0.05")
                for j in range(int(w / 0.4)):
                    x = -w / 2 + 0.25 + j * 0.4 + rnd.uniform(-0.05, 0.05); zz = t + (0.42 if j % 2 else 0.78); hh = rnd.uniform(0.1, 0.24)
                    if x < w / 2 - 0.15 and rnd.random() < 0.75: m.box((x - 0.04, -0.04, zz), (x + rnd.uniform(0.02, 0.05), 0.04, zz + hh), ("paint#6b3d1c@0.1", "paint#dfe6e4@0.05", "paint#3d6f8f@0.1", "paint#d9d3bf@0.1")[j % 4], "z- y+" if r % 2 else "z-")
                m.box((w / 2 - 0.62, -0.3, t + 0.001), (w / 2 - 0.2, 0.3, t + 0.006), "steel#7e8284@0.1", "z-"); m.tube((w / 2 - 0.41, 0.0, t), (w / 2 - 0.41, 0.0, t + 0.36), 0.014, STEEL, 6)
                m.box((-w / 4 - 0.2, -d / 2 + 0.12, t), (-w / 4 + 0.2, -d / 2 + 0.42, t + rnd.choice((0.22, 0.32, 0.4))), rnd.choice(("paint#d8d9d4@0.1", "paint#8fa3ad@0.1", "paint#3a3e42@0.1")), "z-")
            workbench(h, f"{tag}.{r}.{i}", F, a, v - 0.75, c, v + 0.75, z, k, top=BLACKTOP, h=0.92, body="paint#b9b3a4@0.1", stuff=stuff)
            if stools:
                for j in range(2):
                    u = a + (c - a) * (j + 0.5) / 2 + rnd.uniform(-0.2, 0.2); p_ = F(u, v - 1.1, z); m = b.on(p_[0], p_[1], z); m.tube((p_[0], p_[1], z + 0.6), (p_[0], p_[1], z + 0.65), 0.18, "paint#26272a@0.1", 6); m.tube(p_, (p_[0], p_[1], z + 0.6), 0.025, STEEL, 3, caps=False); m.face([(p_[0] + 0.2 * math.cos(a), p_[1] + 0.2 * math.sin(a), z + 0.02) for a in (0, 1.257, 2.513, 3.77, 5.027)], STEEL, (0, 0, 1))
    if hoods:
        for i in range(int((long_ - 2) / 2.1)):
            u = u0 + 1.4 + i * 2.1; hood(F, f"{tag}.hood{i}", u, v1 - 0.45, k)
    top = LV[k + 1] - 0.3 if k < 4 else 23.4
    for i in (0.3, 0.72): strip(kit, b, F, u0 + 0.9, u1 - 0.9, v0 + (v1 - v0) * i, top, circuit or f"level{k + 1}", 1500, 10)


def hood(F, name, u, v, k, turn=0.0):
    c = F(u, v); z = L[k]; p = kit.panel(name, "parapet", "metalSheet", (*c, z + 1.2), F.angle + turn, 0, (1.8, 2.4, 0.86), k); m = p.mesh(None, True); W_ = "paint#d6d4cb@0.1"
    m.box((-0.9, -0.43, -1.2), (0.9, 0.43, -0.3), "paint#b9b3a4@0.1", "z- y+"); m.box((-0.9, -0.43, -0.3), (0.9, 0.43, -0.24), BLACKTOP); m.box((-0.9, -0.43, 0.75), (0.9, 0.43, 1.2), W_, "y+"); m.box((-0.9, 0.3, -0.24), (0.9, 0.43, 0.75), W_, "y+")
    for s_ in (-1, 1): m.box((s_ * 0.9, -0.43, -0.24), (s_ * 0.8, 0.43, 0.75), W_)
    m.box((-0.8, -0.4, 0.25), (0.8, -0.37, 0.75), "paint#9fb3b4@0.05"); m.box((-0.8, -0.42, 0.22), (0.8, -0.36, 0.26), STEEL); m.box((-0.3, -0.2, -0.24), (-0.05, 0.1, 0.0), "paint#8a5a2a@0.1", "z-"); m.box((0.6, -0.445, 0.9), (0.8, -0.43, 1.05), "paint#7fd08a@0!0.3", "y+")


def desks(F, box, k, tag, circuit=None):
    """An open office: pairs of desks behind low screens, chairs, shelves."""
    u0, v0, u1, v1 = box; z = L[k]; n = max(1, int((u1 - u0 - 1.6) / 2.4)); r = max(1, int((v1 - v0 - 1.6) / 2.9))
    for i in range(n):
        for j in range(r):
            u, v = u0 + 1.0 + (u1 - u0 - 2.0) * (i + 0.5) / n, v0 + 0.9 + (v1 - v0 - 1.6) * (j + 0.5) / r; m = b.on(*F(u, v), z)
            p = kit.panel(f"{tag}.screen{i}.{j}", "parapet", "drywall", (*F(u, v), z + 0.65), F.angle, 0, (1.7, 1.3, 0.08), k); p.mesh(None, True).box((-0.85, -0.04, -0.65), (0.85, 0.04, 0.65), "canvas#6f7a7c@0.1", "z-")
            for o in (-1, 1): tables(F, m, u, v + o * 0.46, z, 1.6, 0.74); monitor(F, m, u - 0.2, v + o * 0.25, z + 0.74, 0 if o < 0 else math.pi); chair(F, m, u + 0.1, v + o * 1.1, z, rnd.uniform(-0.5, 0.5) + (math.pi if o < 0 else 0), "paint#2b2d30@0.1", "canvas#2b2d30@0.1"); F.box(m, (u + 0.45, v + o * 0.3, z + 0.74), (u + 0.7, v + o * 0.6, z + 0.74 + rnd.uniform(0.03, 0.2)), rnd.choice(("paint#e6e2d6@0.1", "canvas#7a2b2b@0.1", "canvas#33506a@0.1")), "z-")
    top = LV[k + 1] - 0.3 if k < 4 else 23.4; strip(kit, b, F, u0 + 0.8, u1 - 0.8, (v0 + v1) / 2, top, circuit or f"level{k + 1}", 1500, 10)


# ---- The lobby. Timber slats with light between them, white rings, a wall of end-grain oak, round tables.
SLAT, TZ = "lumber#8f7050@0.1", Z4 - 0.35
roofs = [p for p in kit.panels if p.name.startswith("terrace.")]
for i in range(26):
    y = 17.0 + i * 0.44; near = min(roofs, key=lambda p: abs(p.center[1] - y) + abs(p.center[0] + 5)); near.mesh((0, 0, 0), False, "slats").box((-13.0, y - 0.04, TZ - 0.85), (2.3, y + 0.04, TZ - 0.62), SLAT, "x- x+ z+")
    if i % 4 == 2: m = near.mesh((0, 0, 0), False, "slats"); [m.box((x, y + 0.14, TZ - 0.8), (x + 1.5, y + 0.24, TZ - 0.75), "paint#fff6e6@0!0.7") for x in (-12, -8.6, -5.2, -1.8)]
for x, y, r in ((-8.8, 25.0, 1.0), (-4.6, 24.4, 0.75), (-1.0, 25.6, 1.15)):
    near = min(roofs, key=lambda p: math.dist(p.center[:2], (x, y))); m = near.mesh((x, y, 0), False, "ring"); zz = 9.6 + r
    for i in range(24):
        a, c = 2 * math.pi * i / 24, 2 * math.pi * (i + 1) / 24; m.beam((r * math.cos(a), r * math.sin(a), zz), (r * math.cos(c), r * math.sin(c), zz), 0.1, 0.12, "paint#fffaf0@0!0.8", caps=False)
    for i in range(3): a = i * 2.094; m.beam((r * math.cos(a), r * math.sin(a), zz), (0, 0, TZ - 0.9), 0.01, 0.01, STEEL, up=(1, 0, 0), caps=False)
    kit.light((x, y, zz - 0.5), "#fff0da", 2600, 15, "lobby")
for x in (-9.5, -1.5): kit.light((x, 20.0, 4.0), "#ffeccf", 1500, 12, "lobby")
for x, y in ((-9, 13.5), (-2, 9), (-9, 6), (1.5, 13.5)): [b.lamp(x, y, L[k + 1] - 0.3, 1.2, 0.3, "lobby", 1300, 10) for k in (0, 1, 2)]
# Oak wall on the east side of the lobby, with the plaque of the givers and the opening of the makerspace beyond it.
for p in [q for q in kit.panels if q.name.startswith("ms.w.") and q.kind == "partition"]:
    m = p.mesh((6.0, 9.2, 0.0), False, "oak"); w = p.props["size"][0] / 2; c = p.center[1] - 9.2
    if p.props.get("opening"): continue
    for i in range(18): zz = Z + 0.15 + i * 0.27; m.box((c - w, 0.09, zz), (c + w, 0.11 + (i * 7 % 3) * 0.008, zz + 0.262), ("woodFloor#94714d@0.1", "woodFloor#7d5e40@0.1", "woodFloor#a58560@0.1")[(i * 5 + int(c * 2)) % 3], "y-")
m = b.on(4.5, 22, Z)
for x, y in ((-10.6, 26.6), (-7.9, 25.2), (0.4, 26.6), (1.0, 20.5), (4.0, 21.4), (4.2, 16.0), (-10.2, 13.4)): round_table(E, b.on(x, y, Z), x, y, Z, 0.55, "paint#dedcd6@0.05", 4)
desk = workbench(h, "lobby.desk", E, -7.0, 11.0, -3.0, 11.9, Z, 0, top="granite#4a4a4a@0.1", h=1.08, body="planks#a8763f@0.1")
P_board = kit.panel("directory", "partition", "metalSheet", (-1.2, 16.0, Z + 1.05), 0, 0, (1.5, 2.1, 0.14), 0); m = P_board.mesh(None, True); m.box((-0.75, -0.07, -1.05), (0.75, 0.07, 1.05), "paint#501214@0.1", "z-")
for o in (1,):
    m.text("INGRAM HALL", (0, 0.071 * o, 0.78), 0.13, "paint#eee8da@0.05", 0.003 * o, right=(-o, 0, 0), fit=1.4, font="serif")
    for i, line in enumerate(("1 MAKERSPACE  RECEIVING", "2 ENGINEERING  2203", "3 CLASSROOMS  VISTA STREET", "4 CLASSROOMS  TERRACE", "5 RESEARCH LABS")): m.text(line, (0, 0.071 * o, 0.48 - i * 0.24), 0.075, "paint#eee8da@0.05", 0.003 * o, right=(-o, 0, 0), fit=1.4)
# Upper lobbies: sofas and low tables by the rail, plants in square pots, a row of machines with drinks.
def sofa(x, y, k, turn=0.0, w=1.9):
    p = kit.panel(f"sofa.{k}.{x:.0f}.{y:.0f}", "parapet", "woodPost", (x, y, L[k] + 0.4), turn, 0, (w, 0.8, 0.85), k); m = p.mesh(None, True); C_ = "canvas#5b6468@0.1" if (int(x) + k) % 2 else "canvas#6e2f30@0.1"; m.box((-w / 2, -0.42, -0.28), (w / 2, 0.42, 0.05), C_); m.box((-w / 2, 0.2, 0.05), (w / 2, 0.42, 0.4), C_, "z-"); [m.box((s_ * w / 2 - 0.08 * s_, -0.42, 0.05), (s_ * w / 2, 0.2, 0.2), C_, "z-") for s_ in (-1, 1)]; [m.box((s_ * (w / 2 - 0.15) - 0.03, -0.35, -0.4), (s_ * (w / 2 - 0.15) + 0.03, 0.35, -0.28), STEEL, "z- z+") for s_ in (-1, 1)]
def plant(x, y, k):
    p = kit.panel(f"plant.{k}.{x:.0f}.{y:.0f}", "parapet", "woodPost", (x, y, L[k] + 0.7), 0, 0, (0.5, 1.4, 0.5), k); m = p.mesh((x, y, L[k]), True); m.box((-0.24, -0.24, 0), (0.24, 0.24, 0.5), "paint#3c3e40@0.1", "z-")
    for i in range(14): a, e = i * 2.4, 0.5 + (i * 5 % 7) * 0.13; t_ = (0.55 * math.cos(a) * math.cos(e), 0.55 * math.sin(a) * math.cos(e), 0.55 + 0.95 * math.sin(e)); w_ = (-0.05 * math.sin(a), 0.05 * math.cos(a)); [m.face([(-w_[0], -w_[1], 0.5), (w_[0], w_[1], 0.5), t_], "canvas#4c6040@0.1", (o * math.cos(a), o * math.sin(a), 0.2)) for o in (1, -1)]
for k in (1, 2):
    for x, y, t in ((-8.4, 14.6, 0), (-3.0, 14.6, 0), (-0.2, 7.4, -math.pi / 2), (-0.2, 10.0, -math.pi / 2)): sofa(x, y, k, t)
    for x, y in ((-11.0, 12.6), (-1.0, 12.6), (1.6, 1.0), (-14.6, -1.4)): plant(x, y, k)
    for x, y in ((-2.2, 8.7), (-5.8, 12.8)): m = b.on(x, y, L[k]); m.box((x - 0.35, y - 0.35, L[k] + 0.36), (x + 0.35, y + 0.35, L[k] + 0.4), "paint#dedcd6@0.05"); m.box((x - 0.04, y - 0.04, L[k]), (x + 0.04, y + 0.04, L[k] + 0.36), GREY, "z- z+")
    for i in range(3): p = kit.panel(f"vend.{k}.{i}", "parapet", "metalSheet", (0.0 + i * 1.02, 0.55, L[k] + 0.95), 0, 0, (0.95, 1.9, 0.8), k); m = p.mesh(None, True); m.box((-0.47, -0.4, -0.95), (0.47, 0.4, 0.95), ("paint#7a1f22@0.1", "paint#2b2d30@0.1", "paint#274f86@0.1")[i], "z-"); m.upright([(-0.4, -0.5), (0.22, -0.5), (0.22, 0.82), (-0.4, 0.82)], 0.405, "paint#dfe9ee@0!0.35", 1); [m.box((-0.36 + (j % 4) * 0.14, 0.405, -0.42 + (j // 4) * 0.24), (-0.27 + (j % 4) * 0.14, 0.41, -0.26 + (j // 4) * 0.24), ("paint#a33a2a@0.1", "paint#d2a636@0.1", "paint#3d6f8f@0.1")[j % 3], "y-") for j in range(20)]
for x, y in ((-12.4, 20.4), (2.0, 28.0), (-12.6, 1.4), (5.2, 10.0)): plant(x, y, 0)
sofa(2.6, 12.4, 0, -math.pi / 2); sofa(2.6, 9.6, 0, -math.pi / 2)
# Winter break: a tree of circuit boards and LED string, a mop bucket, a notice on the door.
tx, ty = -11.6, 23.4; tree = kit.panel("tree", "parapet", "woodPost", (tx, ty, Z + 1.3), 0, 0, (1.3, 2.6, 1.3), 0); m = tree.mesh((tx, ty, Z), True)
for i in range(6): z0 = 0.35 + i * 0.36; r = 0.72 - i * 0.11; m.lathe([(r, z0), (r * 0.35, z0 + 0.5)], (0, 0, 0), "canvas#2f5136@0.2", 11); [m.box((r * 0.93 * math.cos(a) - 0.04, r * 0.93 * math.sin(a) - 0.04, z0 - 0.03), (r * 0.93 * math.cos(a) + 0.04, r * 0.93 * math.sin(a) + 0.04, z0 + 0.05), ("paint#ffcf6a@0!0.9", "paint#1d6b45@0.1", "paint#c43a31@0!0.5")[(i + j) % 3]) for j, a in enumerate([t * 0.9 + i for t in range(7)])]
m.tube((0, 0, 0), (0, 0, 0.4), 0.05, "planks#5a3a24@0.2", 6); m.lathe([(0.34, 0), (0.3, 0.25)], (0, 0, 0), "paint#501214@0.1", 10); m.box((-0.08, -0.08, 2.55), (0.08, 0.08, 2.75), "paint#e8d9a0@0!0.8")
m = b.on(-1, 27.6, Z); m.box((-1.2, 27.4, Z), (-0.9, 27.7, Z + 0.62), "paint#e0b52c@0.2", "z-")

# ---- Corridors: lines of light, room numbers, notice boards, bins, extinguishers.
for k in range(5):
    top = LV[k + 1] - 0.3 if k < 4 else 23.4; cv = sum(CY[k]) / 2
    for u in (9, 17, 25, 33): strip(kit, b, E, u, u + 5, cv, top, f"level{k + 1}", 1000, 8.5, light=(u in (9, 25)) or k == 0)
    if k: [strip(kit, b, W, u, u + 5, 17.4, top, f"level{k + 1}", 1000, 8.5, light=i % 2 == 0) for i, u in enumerate((-40, -32, -24, -16))]; [strip(kit, b, lab.Frame(29.85, 0, math.pi / 2), v, v + 4, 0, top, f"level{k + 1}", 900, 8.5, light=v != -10) for v in (-18, -10, -2)]; kit.light((*W(-1.8, 26.5), top - 0.6), "#fff1dc", 1200, 10, f"level{k + 1}")
    else: [strip(kit, b, W, u, u + 4, 17.4, top, "level1", 900, 8.5) for u in (-16, -10)]
    kit.light((43, 9, L[k] + 3.2), "#eaf0ff", 700, 8, "stairs"); kit.light((*W(-44, 17, L[k])[:2], L[k] + 3.2), "#eaf0ff", 700, 8, "stairs") if k else None
    if k > 1: kit.light((-8.6, 8.4, L[k] + 3.4), "#eaf0ff", 700, 8, "stairs")
for z in (23.3, DECK): kit.light((43, 8.5, z + 2.4), "#eaf0ff", 600, 7, "stairs"); kit.light((*W(-44, 15.5), z + 2.4), "#eaf0ff", 600, 7, "stairs")
def notice(F, u, v, k, out, w=2.2):
    m = at(F, u, v + 0.5 * out, k); z = L[k]; q = lambda a, c, lo, hi, d, mat: m.face([F(a, v + d * out, lo), F(c, v + d * out, lo), F(c, v + d * out, hi), F(a, v + d * out, hi)], mat, F.way(0, out)); q(u - w / 2, u + w / 2, z + 0.95, z + 2.05, 0.02, "canvas#a07c4f@0.2")
    for i in range(int(w / 0.36)): a = u - w / 2 + 0.1 + i * 0.36; c = z + 1.05 + (i * 5 % 3) * 0.2; q(a, a + 0.25, c, c + 0.34, 0.026 + (i % 2) * 0.004, ("paint#e9e6da@0.05", "paint#d4c04a@0.05", "paint#7fa7bd@0.05", "paint#501214@0.05", "paint#e9e6da@0.05")[i % 5])
def fire(F, u, v, k, out): m = at(F, u, v + 0.3 * out, k); c = F(u, v + 0.12 * out, L[k]); m.lathe([(0.075, 0.6), (0.075, 1.0), (0.03, 1.08), (0.03, 1.16)], c, "paint#b3201c@0.1", 8)
def bins(F, u, v, k, out): m = at(F, u, v + 0.3 * out, k); [F.box(m, (u + i * 0.5 - 0.22, v + 0.03 * out, L[k]), (u + i * 0.5 + 0.22, v + 0.45 * out, L[k] + 0.9), c_, "z-") for i, c_ in enumerate(("paint#3f4245@0.2", "paint#2f5f86@0.2"))]
for k in range(5):
    c0, c1 = CY[k]
    if k: notice(E, 20.5, c1 - 0.1, k, -1); fire(E, 26.0, c1 - 0.1, k, -1); bins(E, 17.2, c0 + 0.1, k, 1); notice(W, -31.5, 18.8, k, -1, 3.0); fire(W, -20.0, 18.8, k, -1); bins(W, -25, 16.0, k, 1); notice(W, -23.5, 16.0, k, 1, 1.6)
    else: notice(E, 26.0, c0 + 0.1, k, 1, 3.0); fire(E, 17.0, c0 + 0.1, k, 1); bins(E, 12.0, c0 + 0.1, k, 1)
num = {1: "2", 2: "3", 3: "4", 4: "5"}
for k in (1, 2, 3, 4):
    n = num[k]; c0, c1 = CY[k]
    for u, t in ((8.4, "101"), (20.0, "102"), (31.6, "103")): sign(E, u + 0.1, c1 - 0.1, k, -1, n + t)
    for u, t in ((8.9, "203"), (15.9, "205"), (25.1, "207"), (37.9, "309")): sign(E, u, c0 + 0.1, k, 1, n + t)
    for u, t in ((-37.9, "310"), (-30.3, "311"), (-24.9, "312"), (-17.3, "313")): sign(W, u, 18.8, k, -1, n + t)
    for u, t in ((-38.3, "315"), (-25.5, "317")): sign(W, u, 16.0, k, 1, n + t)
sign(E, 8.2, 9.1, 0, -1, "1201"); sign(E, 11.6, 6.5, 0, 1, "1308")

# ---- Rooms above.
for k in (1, 2, 3):
    c0, c1 = CY[k]; c = f"level{k + 1}"
    classroom(E, (6.1, c1 + 0.1, 17.3, 23.5), k, "u-", rows=6 if k > 1 else 5, circuit=c); classroom(E, (17.5, c1 + 0.1, 28.9, 23.5), k, "v-" if False else "u+", rows=5, circuit=c)
    if k == 1: classroom(E, (29.1, c1 + 0.1, 40.3, 23.5), k, "u-", rows=5, circuit=c)
    else:
        for u, v in ((32, 14.6), (32, 18.4), (36.6, 13.8), (36.8, 17.4), (34.4, 21.4)): round_table(E, b.on(u, v, L[k]), u, v, L[k], 0.95, "planks#8a817a@0.1", 6)
        whiteboard(E, b.on(35, 12, L[k]), 31.5, 38.5, c1 + 0.1, L[k], 1); [strip(kit, b, E, 30, 39.5, v, LV[k + 1] - 0.3, c, 1500, 10) for v in (14.5, 20)]
    desks(E, (6.2, 0.4, 13.3, c0 - 1.0), k, f"off{k}a", c); desks(E, (13.6, 0.4, 22.3, c0 - 1.2), k, f"off{k}b", c)
    if k == 2:  # computer lab 3309
        for r in range(4):
            v = -5.6 + r * 3.1; m = b.on(36, v, L[k])
            for i in range(4): u = 32.9 + i * 1.75; tables(E, m, u, v, L[k], 1.7, 0.75); [monitor(E, m, u + s_ * 0.42, v - 0.1, L[k] + 0.74, 0, 0.5, on=(i * 3 + r) % 7 == 0) for s_ in (-1, 1)]; [chair(E, m, u + s_ * 0.42, v + 0.62, L[k], rnd.uniform(-0.3, 0.3)) for s_ in (-1, 1)]
        [strip(kit, b, E, 32, 39.8, v, LV[k + 1] - 0.3, c, 1500, 10) for v in (-4, 3)]
    else: classroom(E, (31.4, -7.4, 40.3, c0 - 1.1), k, "v-", rows=6, circuit=c)
    benches(E, (31.6, -20.8, 40.2, -9.0), k, f"lab{k}se", rows=3, hoods=k > 1, circuit=c); benches(E, (20.4, -23.2, 28.2, -10.4), k, f"lab{k}sw", rows=3, hoods=False, circuit=c)
    classroom(E, (20.4 if k < 4 else 16.4, -8.8, 28.2, -0.4), k, "u-", rows=3, circuit=c)
    classroom(W, (-41.6, 19.0, -28.6, 32.2), k, "u-", rows=6, circuit=c); classroom(W, (-15.4, 20.2, -3.8, 32.2), k, "u+", rows=5, circuit=c)
    benches(W, (-28.2, 20.4, -15.8, 32.0), k, f"lab{k}w", rows=3, hoods=False, circuit=c)
    desks(W, (-41.0, 6.4, -28.8, 14.6), k, f"off{k}c", c); benches(W, (-28.0, 2.6, -14.6, 14.6), k, f"lab{k}wb", rows=3, hoods=False, circuit=c)
    for u, v in ((-0.4, 26.6), (-2.2, 29.6), (-1.6, 23.0)): round_table(W, b.on(*W(u, v), L[k]), u, v, L[k], 0.55, "paint#dedcd6@0.05", 4) if False else None
    for u, v in ((-1.0, 27.6), (-2.0, 23.4)): c_ = W(u, v); round_table(E, b.on(*c_, L[k]), *c_, L[k], 0.6, "paint#dedcd6@0.05", 4)
k = 4; c = "level5"
benches(E, (6.3, 11.4, 17.2, 23.3), k, "wet1", rows=3, circuit=c); benches(E, (17.6, 11.4, 28.8, 23.3), k, "wet2", rows=3, circuit=c); benches(E, (29.2, 11.4, 40.2, 23.3), k, "wet3", rows=3, circuit=c)
benches(W, (-41.6, 20.4, -28.6, 32.0), k, "wet4", rows=3, circuit=c); benches(W, (-28.2, 20.4, -15.8, 32.0), k, "wet5", rows=3, circuit=c); benches(W, (-15.4, 20.4, -3.8, 32.0), k, "wet6", rows=3, circuit=c)
benches(W, (-41.0, 6.6, -28.8, 14.6), k, "wet7", rows=2, hoods=False, circuit=c); benches(W, (-28.0, 2.6, -14.6, 14.6), k, "wet8", rows=3, hoods=False, circuit=c)
desks(E, (6.2, -3.6, 13.3, 7.4), k, "off5a", c); desks(E, (13.6, -3.6, 22.3, 7.2), k, "off5b", c); benches(E, (31.6, -7.4, 40.2, 7.2), k, "clean", rows=3, hoods=False, circuit=c); benches(E, (31.6, -20.8, 40.2, -9.0), k, "clean2", rows=3, hoods=False, circuit=c); benches(E, (17.0, -8.6, 28.2, 7.0), k, "opt", rows=3, hoods=False, circuit=c)
# Conference room 3201A: a long table, frosted glass to the lobby.
m = b.on(4, 14, L[2]); tables(E, m, 4.0, 13.9, L[2], 3.0, 1.2, top="planks#8b6a4c@0.05"); [chair(E, m, 4.0 + x, 13.9 + o * 0.95, L[2], math.pi if o < 0 else 0, "canvas#b8a78a@0.1", "canvas#b8a78a@0.1") for x in (-1.1, -0.4, 0.4, 1.1) for o in (-1, 1)]; b.lamp(4, 13.9, L[3] - 0.3, 2.4, 0.2, "level3", 1300, 7)

# ---- The makerspace. Two rows of machines, a clear way down the middle, everything hung from a black ceiling.
MS = lambda kind, u, v, turn=0.0, **more: machine(h, f"ms.{kind}.{u:.0f}.{v:.0f}", E, u, v, Z, 0, kind, turn, **more)
for u in (9.6, 13.4): MS("small-cnc", u, 21.6, math.pi)
for u in (27.0, 31.0): MS("cnc", u, 11.0, math.pi) if u < 30 else None
for u in (14.6, 18.6, 22.8): MS("cnc", u, 10.7, math.pi)
MS("router", 21.6, 18.8); MS("laser", 16.0, 18.6); MS("laser", 13.8, 18.6); MS("lathe", 27.8, 18.0); MS("lathe", 27.8, 20.2); MS("mill", 30.8, 18.4); MS("mill", 30.8, 20.8); MS("drill", 32.6, 11.2); MS("drill", 31.5, 11.2); MS("saw", 24.8, 21.3); MS("tank", 39.6, 10.6)
for i in range(6): MS("printer", 7.2, 15.0 + i * 0.95 + (2.2 if i > 2 else 0), -math.pi / 2)
for u in (35.6, 38.4): MS("rack", u, 23.0, math.pi)
for i, (u, v) in enumerate(((21.6, 14.6), (15.0, 14.6), (28.6, 14.6), (37.0, 13.4))):
    def stuff(m, w, d, t):
        for j in range(7): x = -w / 2 + 0.2 + j * (w - 0.4) / 6; m.box((x - rnd.uniform(0.04, 0.14), -0.15 + rnd.uniform(-0.2, 0.2), t), (x + 0.08, 0.1 + rnd.uniform(0, 0.2), t + rnd.uniform(0.03, 0.2)), rnd.choice(("steel#8b8d8f@0.2", "paint#c2622a@0.2", "paint#2f5f86@0.2", "canvas#8b6b43@0.2", "paint#d9dad6@0.1")), "z-")
        m.box((w / 2 - 0.3, -d / 2 - 0.02, t), (w / 2 - 0.12, -d / 2 + 0.2, t + 0.14), "paint#3f5a78@0.2", "z-")
    workbench(h, f"ms.bench{i}", E, u - 1.2, v - 0.45, u + 1.2, v + 0.45, Z, 0, stuff=stuff)
CZ = L[1] - 0.3
for i in range(7): strip(kit, b, lab.Frame(9.4 + i * 3.7, 0, math.pi / 2), 10.0, 23.0, 0, CZ, "makerspace", 1700, 10, hang=0.9, light=False)
for x in (11.0, 18.0, 25.0, 32.0, 37.5): [kit.light((x, y, 3.7), "#f2f3ff", 1500, 10, "makerspace") for y in (12.4, 20.0)]
def over(x, y): return b.above(x, y, Z)
for y, r, mat in ((12.2, 0.17, "steel#a9acae@0.2"), (19.4, 0.13, "steel#a9acae@0.2"), (16.2, 0.05, "paint#a8322b@0.2"), (16.5, 0.04, "paint#3b6f94@0.2")):  # ducts and pipes
    for x in range(6, 40, 5): over(x + 2.5, y).tube((x, y, CZ - 0.32), (x + 5, y, CZ - 0.32), r, mat, 10, caps=False)
for x, y, d in ((12.5, 13.4, 1), (19.5, 13.4, -1), (26.5, 13.4, 1), (17, 19.6, 1), (24, 19.6, -1), (30, 19.6, 1)):  # exhaust arms
    m = over(x, y); m.tube((x, y, CZ - 0.4), (x, y, CZ - 1.0), 0.07, "paint#e8e6df@0.1", 8); m.tube((x, y, CZ - 1.0), (x + d * 1.3, y, CZ - 1.45), 0.065, "paint#e8e6df@0.1", 8); m.tube((x + d * 1.3, y, CZ - 1.45), (x + d * 1.45, y, CZ - 1.95), 0.05, "paint#e8e6df@0.1", 8, 0.16)
for x, y in ((10.4, 17), (20, 15.4), (30, 15.4)): m = over(x, y); m.tube((x, y, CZ), (x, y, CZ - 0.8), 0.05, STEEL, 6); m.box((x - 0.16, y - 0.09, CZ - 1.15), (x + 0.16, y + 0.09, CZ - 0.8), "paint#e0b52c@0.15"); m.beam((x, y, CZ - 1.15), (x, y, CZ - 2.4), 0.02, 0.02, "paint#c94a22@0.1", up=(1, 0, 0))
m = b.on(21, 12.6, Z)
for y in (12.45, 17.35): m = b.on(20, y, Z); m.box((8, y - 0.04, Z + 0.001), (32.6, y + 0.04, Z + 0.004), "paint#d9b52a@0.4", "z- x- x+ y- y+")
# Ground-floor rooms south of the corridor.
benches(E, (8.8, 0.3, 20.0, 5.4), 0, "comp", rows=1, hoods=False, circuit="level1"); [machine(h, f"rec.rack{i}", E, 33.4 + i * 2.5, -13.6, Z, 0, "rack", math.pi) for i in range(3)]; [machine(h, f"rec.rackb{i}", E, 21.6 + i * 2.6, 0.7, Z, 0, "rack") for i in range(2)]
for i, (x, y) in enumerate(((31, -6), (33.6, -9.4), (30.4, 1.6), (36.6, 3.4), (37.2, -10.4))):
    p = kit.panel(f"crate{i}", "parapet", "woodFloor", (x, y, Z + 0.65), 0.2 * i, 0, (1.2, 1.3, 1.1), 0); m = p.mesh(None, True); m.box((-0.6, -0.55, -0.65), (0.6, 0.55, -0.52), "lumber#a88658@0.3"); m.box((-0.55, -0.5, -0.52), (0.55, 0.5, 0.65 - (i % 2) * 0.3), "canvas#9c7b50@0.2", "z-"); m.box((-0.56, -0.08, -0.52), (0.56, 0.08, 0.66 - (i % 2) * 0.3), "paint#c9b78c@0.1", "z-")
for x, y in ((34, -4), (34, 3), (24, -16), (24, -4), (34, -18)): b.lamp(x, y, CZ, 1.4, 0.3, "level1", 1500, 11)
for x, y in ((21.8, -20.5), (21.8, -14.5), (25.6, -20.5)): p = kit.panel(f"plant{x}{y}", "parapet", "metalSheet", (x, y, Z + 1.1), 0, 0, (1.8, 2.2, 2.6), 0); m = p.mesh(None, True); m.box((-0.9, -1.3, -1.1), (0.9, 1.3, 0.8), "paint#6f8791@0.3", "z-"); m.tube((0, -0.6, 0.8), (0, -0.6, 3.6), 0.22, "steel#a9acae@0.2", 10, caps=False); m.tube((0, 0.7, 0.8), (0, 0.7, 3.6), 0.12, "paint#3b6f94@0.2", 8, caps=False)
for x in (30.5, 34.5, 38.5): p = kit.panel(f"frame{x}", "parapet", "steelColumn", (x, -18.4, Z + 1.5), 0, 0, (0.4, 3.0, 2.6), 0); m = p.mesh(None, True); [m.box((-0.2, y - 0.16, -1.5), (0.2, y + 0.16, 1.5), "paint#2f5f86@0.3", "z-") for y in (-1.14, 1.14)]; m.box((-0.18, -1.3, 1.1), (0.18, 1.3, 1.5), "paint#2f5f86@0.3"); m.tube((0, 0, 1.1), (0, 0, 0.3), 0.1, STEEL, 10); m.box((-0.3, -0.12, -0.05), (0.3, 0.12, 0.3), "concrete#b1aca0@0.3")
benches(W, (-16.6, 20.6, -10.8, 32.0), 0, "energy", rows=3, hoods=False, circuit="level1"); benches(W, (-10.4, 20.6, -4.4, 32.0), 0, "energy2", rows=2, hoods=False, circuit="level1")
for i in range(5): u = -15.4 + i * 1.3; c_ = W(u, 12.4); p = kit.panel(f"server{i}", "parapet", "metalSheet", (*c_, Z + 1.05), W.angle, 0, (0.62, 2.1, 1.0), 0); m = p.mesh(None, True); m.box((-0.31, -0.5, -1.05), (0.31, 0.5, 1.05), "paint#1a1b1d@0.1", "z-"); [m.box((-0.24 + (j * 5 % 4) * 0.13, -0.51, -0.8 + j * 0.13), (-0.21 + (j * 5 % 4) * 0.13, -0.5, -0.78 + j * 0.13), ("paint#5fe07a@0!0.9", "paint#e0a030@0!0.9")[j % 5 == 0], "y+") for j in range(13)]
b.lamp(*W(-12.6, 13.2), CZ, 1.2, 0.3, "level1", 1200, 8)
# Yard: chillers and a gas cage. Porch: bicycles nobody took home. Roof: air handlers, vents, cover on the deck.
for i, (u, v) in enumerate(((-19.5, 38.5), (-15.6, 38.5), (-9.0, 39.4))): p = kit.panel(f"chiller{i}", "parapet", "metalSheet", (*W(u, v), Z + 1.05), W.angle, 0, (2.8, 2.1, 1.7), 0); m = p.mesh(None); m.box((-1.4, -0.85, -1.05), (1.4, 0.85, 1.05), "paint#a7aca9@0.35", "z-"); [m.upright([(x - 0.55, -0.7), (x + 0.55, -0.7), (x + 0.55, 0.7), (x - 0.55, 0.7)], 0.86 * o, "paint#5a5f60@0.4", o) for x in (-0.68, 0.68) for o in (1, -1)]; [m.tube((x, 0, 1.05), (x, 0, 1.18), 0.5, "paint#4a4e50@0.3", 12) for x in (-0.68, 0.68)]
roofspots = [(E, 14, 4, 0), (E, 24, 3, 0), (E, 33, 9, 1), (E, 23, 13, 0), (E, 28, -14, 1), (W, -34, 9, 0), (W, -26, 20, 1), (W, -18, 9, 0), (W, -30, 14, 0), (W, -12, 18, 0)]
for i, (F, u, v, t) in enumerate(roofspots):
    p = kit.panel(f"ahu{i}", "parapet", "metalSheet", (*F(u, v), DECK + 0.95), F.angle + t * math.pi / 2, 0, (3.4, 1.9, 1.9), 6); m = p.mesh(None); m.box((-1.7, -0.95, -0.75), (1.7, 0.95, 0.95), "paint#b9bcb6@0.35"); m.box((-1.5, -0.8, -0.95), (1.5, 0.8, -0.75), DARKSTEEL, "z- z+"); [m.upright([(x - 0.35, -0.5), (x + 0.35, -0.5), (x + 0.35, 0.6), (x - 0.35, 0.6)], 0.96 * o, "paint#7c817f@0.4", o) for x in (-1.1, 0, 1.1) for o in (1, -1)]
for i, (F, u, v) in enumerate(((E, 19, 9), (E, 30, 3), (W, -22, 14), (W, -38, 18), (E, 36, -6))): p = kit.panel(f"vent{i}", "column", "steelColumn", (*F(u, v), DECK + 1.1), 0, 0, (0.7, 2.2, 0.7), 6); p.mesh(None).tube((0, 0, -1.1), (0, 0, 0.7), 0.34, "steel#a9acae@0.3", 12, caps=False); p.mesh(None).lathe([(0.5, 0.7), (0.5, 0.95), (0.1, 1.1)], (0, 0, 0), "steel#8f9294@0.3", 12)

# ---- The occupation: set `workshop`. The Guild's forge stands under the exhaust arms, drawings cover the whiteboards.
WS = "workshop"; EMBER, IRON, ASH = "paint#ff7a2a@0!1.0", "steel#3a3b3d@0.6", "charred#2a2624@0.6"
def thing(name, x, y, w, d, hh, k=0, turn=0.0, kind="parapet", build="woodPost", z=None, F=E, **more):
    c_ = F(x, y); zz = L[k] if z is None else z; p = kit.panel(f"ws.{name}", kind, build, (*c_, zz + hh / 2), F.angle + turn, 0, (w, hh, d), k, set=WS, **more); return p.mesh((*c_, zz), True)
m = thing("forge", 24.6, 16.9, 2.4, 1.5, 1.0, build="limestone"); m.box((-1.2, -0.75, 0), (1.2, 0.75, 0.86), "brickOld#7c4b3a@0.7", "z-"); m.box((-1.2, 0.5, 0.86), (1.2, 0.75, 1.0), "brickOld#7c4b3a@0.7"); m.box((-0.9, -0.5, 0.86), (0.9, 0.45, 0.93), ASH); [m.box((-0.75 + i * 0.17, -0.3 + (i * 7 % 5) * 0.12, 0.92), (-0.63 + i * 0.17, -0.18 + (i * 7 % 5) * 0.12, 1.0), EMBER) for i in range(9)]
m.box((-1.15, 0.2, 2.2), (1.15, 0.75, 2.3), IRON); [m.beam((x, 0.7, 1.0), (x, 0.7, 2.2), 0.05, 0.05, IRON, up=(1, 0, 0)) for x in (-1.1, 1.1)]; kit.light((24.6, 16.6, Z + 1.7), "#ff8a3c", 420, 11, "workshop", flicker=0.3)
m = thing("bellows", 26.9, 17.0, 1.5, 0.9, 0.95); [m.face([(-0.7, -0.4, z), (0.5, -0.12, z), (0.5, 0.12, z), (-0.7, 0.4, z)], "lumber#6a5540@0.4", (0, 0, o)) for z, o in ((0.9, 1), (0.45, -1))]; [m.quad((-0.7, 0.4 * s_, 0.45), (0.5, 0.12 * s_, 0.45), (0.5, 0.12 * s_, 0.9), (-0.7, 0.4 * s_, 0.9), "canvas#5a3a26@0.4", (0.2, s_, 0)) for s_ in (-1, 1)]; m.quad((-0.7, -0.4, 0.45), (-0.7, 0.4, 0.45), (-0.7, 0.4, 0.9), (-0.7, -0.4, 0.9), "canvas#5a3a26@0.4", (-1, 0, 0)); m.beam((-0.6, 0, 0.92), (-1.3, 0, 1.25), 0.05, 0.05, "lumber#6a5540@0.4"); [m.box((x - 0.05, -0.35, 0), (x + 0.05, 0.35, 0.45), "lumber#6a5540@0.4", "z-") for x in (-0.5, 0.3)]
m = thing("anvil", 22.4, 16.7, 0.7, 0.45, 0.85, build="steelColumn"); m.tube((0, 0, 0), (0, 0, 0.5), 0.26, "planks#5b432c@0.5", 10); m.box((-0.18, -0.1, 0.5), (0.18, 0.1, 0.68), IRON); m.box((-0.3, -0.12, 0.68), (0.24, 0.12, 0.83), IRON); m.tube((0.24, 0, 0.77), (0.5, 0, 0.79), 0.07, IRON, 6, 0.01); m.box((-0.1, -0.03, 0.835), (0.3, 0.03, 0.855), EMBER)
m = thing("trough", 22.6, 18.0 - 2.6, 1.3, 0.5, 0.55); m.box((-0.65, -0.25, 0), (0.65, 0.25, 0.5), "planks#5b432c@0.5", "z- z+"); m.face([(-0.6, -0.2, 0.44), (0.6, -0.2, 0.44), (0.6, 0.2, 0.44), (-0.6, 0.2, 0.44)], "paint#1d2a2c@0.1", (0, 0, 1))
def armsrack(name, x, y, k, turn=0.0, F=E, n=9):
    m = thing(name, x, y, 2.4, 0.6, 1.7, k, turn, F=F); [m.beam((-1.15, y_, z_), (1.15, y_, z_), 0.07, 0.07, "lumber#6a5540@0.4") for y_, z_ in ((-0.2, 0.35), (0.1, 1.35))]; [m.beam((x_, -0.25, 0), (x_, 0.2, 1.7), 0.07, 0.07, "lumber#6a5540@0.4", up=(1, 0, 0)) for x_ in (-1.1, 1.1)]
    for i in range(n): x_ = -0.95 + 1.9 * i / (n - 1); long_ = 2.0 if i % 3 else 2.6; m.beam((x_, -0.32, 0.03), (x_, 0.02 + long_ * 0.06, long_), 0.035, 0.035, "lumber#75624c@0.3", up=(1, 0, 0)); m.face([(x_ - 0.05, 0.02 + long_ * 0.06, long_), (x_ + 0.05, 0.02 + long_ * 0.06, long_), (x_, 0.05 + long_ * 0.06, long_ + 0.3)], IRON, (0, -1, 0)); m.face([(x_ - 0.05, 0.02 + long_ * 0.06, long_), (x_ + 0.05, 0.02 + long_ * 0.06, long_), (x_, 0.05 + long_ * 0.06, long_ + 0.3)], IRON, (0, 1, 0))
armsrack("arms1", 12.0, 23.0, 0, math.pi); armsrack("arms2", 0.0, 13.2, 0, math.pi / 2); armsrack("arms3", -11.6, 9.0, 0, -math.pi / 2); armsrack("arms4", 36.5, 14.9, 0)
def drawing(F, u, v, k, out, seed):
    """Parchment pinned over a whiteboard, with the outline of a crossbow, a wheel or a gun in brown ink."""
    host = thing(f"draw{seed}", u, v + 0.05 * out, 1.5, 0.05, 1.05, k, z=L[k] + 1.0, F=F, kind="rail", build="railing", surface="cloth", supports=min((q for q in kit.panels if q.kind == "partition" and not q.props.get("set") and abs(q.center[2] - L[k] - 2.3) < 1.2), key=lambda q: math.dist(q.center[:2], F(u, v))).name); y = 0.03 * out; r_ = random.Random(seed)
    host.upright([(-0.72, 0.02), (0.7, 0.0), (0.72, 1.0), (-0.7, 1.03)], y, "canvas#d9c79c@0.3", out); INK = "paint#4a2c18@0.1"; c_ = (-0.25, 0.52); pts = [(c_[0] + 0.32 * math.cos(t * math.pi / 8), c_[1] + 0.32 * math.sin(t * math.pi / 8)) for t in range(17)]
    for p, q in zip(pts, pts[1:]): host.beam((p[0], y + 0.004 * out, p[1]), (q[0], y + 0.004 * out, q[1]), 0.004, 0.014, INK, up=(0, out, 0), caps=False)
    for t in range(6): a = t * math.pi / 6; host.beam((c_[0] - 0.3 * math.cos(a), y + 0.004 * out, c_[1] - 0.3 * math.sin(a)), (c_[0] + 0.3 * math.cos(a), y + 0.004 * out, c_[1] + 0.3 * math.sin(a)), 0.004, 0.01, INK, up=(0, out, 0), caps=False)
    for t in range(6): host.beam((0.22, y + 0.004 * out, 0.8 - t * 0.09), (0.22 + r_.uniform(0.2, 0.42), y + 0.004 * out, 0.8 - t * 0.09), 0.004, 0.012, INK, up=(0, out, 0), caps=False)
for i, (F, u, v, k, out) in enumerate(((E, 33.5, 16.4, 0, -1), (E, 38.9, 16.4, 0, -1), (E, 34.5, 11.5, 2, 1), (E, 36.5, 11.5, 3, 1), (E, 10.6, 11.5, 1, 1), (W, -13.0, 19.1, 1, 1), (W, -21.8, 19.1, 1, 1))): drawing(F, u, v, k, out, i)
for i, (x, y) in enumerate(((9.4, 16.2), (9.3, 20.0), (17.6, 21.6))): m = thing(f"parts{i}", x, y, 0.8, 0.55, 0.45); m.box((-0.4, -0.27, 0), (0.4, 0.27, 0.4), "lumber#8f6b47@0.5", "z- z+"); [m.box((-0.3 + (j % 4) * 0.16, -0.18 + (j // 4) * 0.16, 0.3), (-0.2 + (j % 4) * 0.16, -0.08 + (j // 4) * 0.16, 0.42 + (j * 5 % 3) * 0.03), ("paint#d65a2a@0.1", "paint#3b6f94@0.1", "paint#d9dad6@0.1")[j % 3], "z-") for j in range(12)]
for i, (x, y, r_) in enumerate(((12.2, 16.4, 0.3), (29.6, 16.4, -0.4), (33.6, 14.6, 0.2), (2.0, 24.8, 0.5), (-3.8, 26.9, 0.0))): m = thing(f"stack{i}", x, y, 1.6, 0.9, 0.95, turn=r_); [m.box((-0.8 + (j % 2) * 0.08, -0.42 + (j % 4) * 0.21, 0.08 + (j // 4) * 0.2), (0.8 - (j % 3) * 0.1, -0.25 + (j % 4) * 0.21, 0.24 + (j // 4) * 0.2), "steel#6d5a4c@0.7" if i % 2 else "planks#7d5b3b@0.4") for j in range(16)]
m = thing("bell", -9.6, 20.0 - 4.6, 1.2, 0.5, 2.1); [m.beam((x, 0, 0), (x * 0.85, 0, 2.1), 0.1, 0.1, "planks#5b432c@0.4", up=(0, 1, 0)) for x in (-0.55, 0.55)]; m.beam((-0.6, 0, 2.05), (0.6, 0, 2.05), 0.12, 0.12, "planks#5b432c@0.4"); m.lathe([(0.24, 1.35), (0.18, 1.5), (0.13, 1.75), (0.04, 1.85), (0.0, 1.95)], (0, 0, 0), "steel#8a6a3a@0.4", 14); m.tube((0, 0, 1.3), (0, 0, 0.9), 0.012, "canvas#c9b78c@0.3", 4)
for i, x in enumerate((-9.2, -1.8)):
    rail_ = min((q for q in kit.panels if q.name.startswith("gal2n.")), key=lambda q: abs(q.center[0] - x)).name; p = kit.panel(f"ws.banner{i}", "rail", "railing", (x, 26.85, 7.6), 0, 0, (2.0, 4.4, 0.05), 2, set=WS, supports=rail_, surface="cloth", health=50); m = p.mesh((x, 26.85, 9.8), True); banner(m, (0, -0.05, 0), 2.0, 4.4, (-1, 0, 0), (0, -1, 0), rows=12, seed=i)
for i, (x, y, k) in enumerate(((-6.0, 14.6, 0), (3.6, 24.2, 0), (10.4, 13.0, 0), (31.6, 16.0, 0), (-10.4, 15.6, 1), (-3.0, 5.0, 2), (-5.4, 22.0, 3))):  # iron baskets of fire
    m = thing(f"fire{i}", x, y, 0.55, 0.55, 1.05, k, kind="column", build="steelColumn"); [m.beam((0.22 * math.cos(a), 0.22 * math.sin(a), 0), (0.12 * math.cos(a), 0.12 * math.sin(a), 0.65), 0.03, 0.03, IRON, up=(0, 0, 1)) for a in (0.5, 2.6, 4.7)]; m.lathe([(0.12, 0.62), (0.27, 0.8), (0.29, 0.95)], (0, 0, 0), IRON, 9); m.lathe([(0.0, 0.82), (0.25, 0.86), (0.1, 1.02), (0.0, 1.05)], (0, 0, 0), EMBER, 7); kit.light((x, y, L[k] + 1.7), "#ff9a4a", 160, 8, "workshop", flicker=0.3)
kit.place("Occupation: set `workshop`", "Forge", (24.6, 15.6, Z), "hearth, bellows, anvil and trough in the middle of the makerspace; lights on circuit `workshop`"); kit.place("Occupation: set `workshop`", "Alarm bell", (-9.6, 16.4, Z), "at the foot of the lobby stair"); kit.place("Occupation: set `workshop`", "Printed parts", (10.6, 16.2, Z), "three crates by the printers")
