# What stands in Lantana Hall. Runs after furnish.py.
FORCE = {("w", 1, 1, 14): "home", ("e", 2, 0, 3): "home", ("e", 3, 1, 9): "army"}
fill_wing(east, 11, FORCE); fill_wing(west, 23, FORCE)
for wing, o in ((east, 0), (west, 40)):
    for k in wing.plans:
        n0 = 10 if wing is west and k == 0 else wing.n
        corridor(wing, k, o + k * 7 + 3, ((0, (0.3 + 0.1 * k) * n0 * PITCH), (1, wing.long - (0.7 - 0.12 * k) * n0 * PITCH)), (0, n0)); doormats(wing, k, o + k)
        exit_sign(wing.F, 0.35, 0, k, "u-"); exit_sign(wing.F, n0 * PITCH - 0.35, 0, k, "u-"); [exit_sign(wing.F, u + 0.1, 0, k, "u+") or exit_sign(wing.F, u - 0.1, 0, k, "u-") for u in wing.fires[k]]
for c, w_, k, S, u0, w, D_i, sd, num in UNITS:
    if c == "W": laundry(S, u0, w, D_i, k, num)
    elif c == "L": lounge(S, u0, w, D_i, k, num)
    elif c == "S": dome(*S(u0 + PITCH / 2, 1.6), k, "stairs", True, 420, 7) if k < 3 else None
    elif c == "D": dome(*S(u0 + PITCH / 2, 3.4), k, "stairs", True, 380, 7); on(S, u0 + 0.6, 4.0, k); G = G_(S, u0 + 0.09, 3.6, "u+"); art(G, on(S, u0 + 0.6, 3.6, k), 0, L[k] + 1.2, 0.9, 0.7, num, -0.028)

# ==== The lobby. A dark maroon desk before a wall of pigeonholes, white columns, a gallery all round, and the soldiers' tree.
DX, DY = 25.9, -13.75
def frontdesk(m, w, d, hh):
    t = hh / 2; m.box((-w / 2, -d / 2, -t + 0.08), (w / 2, d / 2 - 0.35, t - 0.05), MAROON, "z- z+"); m.box((-w / 2 - 0.05, -d / 2 - 0.05, t - 0.05), (w / 2 + 0.05, d / 2 - 0.3, t), "planks#a8743f@0.1"); m.box((-w / 2 + 0.05, -d / 2 + 0.06, -t), (w / 2 - 0.05, d / 2 - 0.4, -t + 0.08), BLACK, "z- z+"); m.box((-w / 2, -0.1, t - 0.36), (w / 2, d / 2, t - 0.32), "paint#e6dcc2@0.1")
    [m.box((-w / 2 + w * i / 6 - 0.012, -d / 2 - 0.012, -t + 0.1), (-w / 2 + w * i / 6 + 0.012, -d / 2, t - 0.06), "planks#a8743f@0.1", "y+ z- z+") for i in range(7)]; [m.box((o * w / 2 - 0.04, -0.1, -t), (o * w / 2 + 0.04, d / 2, t - 0.36), MAROON, "z-") for o in (-1, 1)]
def desk_things(m, w, d, hh):
    t = hh / 2; T = lab.Frame(0, 0, math.pi)
    for x in (-1.6, 1.1): lab.monitor(lab.Frame(), m, x, 0.05, t - 0.32, 0.0 if x > 0 else 0.15, on=x > 0)
    m.box((-0.5, -0.36, t), (-0.1, -0.1, t + 0.02), PAPER, "z-"); m.tube((0.4, -0.25, t), (0.4, -0.25, t + 0.05), 0.05, "steel#c9b06a@0.1", 8); m.tube((0.4, -0.25, t + 0.05), (0.4, -0.25, t + 0.075), 0.012, "steel#c9b06a@0.1", 5)
    m.box((2.0, -0.38, t), (2.3, -0.1, t + 0.2), "paint#b5452f@0.1", "z- z+"); m.box((2.02, -0.36, t + 0.12), (2.28, -0.12, t + 0.14), "paint#e8d9b0@0.1", "z-")  # a tin with the last of the biscuits
ob("frontdesk", E, DX, DY, 1, 5.6, 0.95, 1.12, lambda m, w, d, hh: (frontdesk(m, w, d, hh), desk_things(m, w, d, hh)), 0, build="woodPost", force=True)
for x in (24.4, 27.2): oak_chair(E, x, DY + 0.95, 1, 0.2, "paint#2a2c2f@0.1", MAROON)
def pigeonholes(m, w, d, hh, cols=14, rows=6):
    a, t = w / 2, hh / 2; q = random.Random(4); m.box((-a, d / 2 - 0.02, -t), (a, d / 2, t), "planks#7d5230@0.15", "y+"); [m.box((-a + w * i / cols - 0.01, -d / 2, -t), (-a + w * i / cols + 0.01, d / 2 - 0.02, t), LAMI, "y+") for i in range(cols + 1)]; [m.box((-a, -d / 2, -t + hh * j / rows - 0.01), (a, d / 2 - 0.02, -t + hh * j / rows + 0.01), LAMI, "y+ x- x+") for j in range(rows + 1)]
    for i in range(cols):
        for j in range(rows):
            x, z = -a + w * (i + 0.5) / cols, -t + hh * j / rows + 0.012
            if q.random() < 0.34: e = q.uniform(0.02, 0.09); m.box((x - 0.1, -d / 2 + 0.03, z), (x + 0.09, d / 2 - 0.05, z + e), q.choice((PAPER, PAPER, CARD, COVERS[2], COVERS[0])), "z- x- x+ y+")
            elif q.random() < 0.25: m.box((x - 0.01, -d / 2 - 0.004, z + 0.1), (x + 0.01, -d / 2, z + 0.17), "steel#c9b06a@0.1", "y+")
ob("pigeonholes", E, DX, YW - 0.08 - 0.16, 1, 4.6, 0.3, 1.5, pigeonholes, 0, z=L[1] + 0.95, force=True, supports=wall_at(DX, YW, L[1] + 1.6))
m = on(E, 25.9, YW - 0.6, 1); m.text("LANTANA HALL", (DX, YW - 0.09, L[1] + 2.2), 0.24, "paint#e9dfc4@0.1", 0.02, right=(1, 0, 0), fit=3.6)
for x in (24.0, 27.8): kit.light((x, DY + 0.2, L[1] + 2.35), "#ffd9a0", 420, 6, "lobby")
fits(E, DX, DY + 1.0, 6.0, 1.0, 1)

# ---- The tree: forty pikes leaned together, the regiment's shields for baubles, a gold sun on top. It stands where the hall is two storeys high.
TX, TY, TH = 25.75, -19.5, 4.55
fits(E, TX, TY, 2.7, 2.7, 1)
for tier, (z0, z1, r0, r1, n, hub) in enumerate(((0.0, 1.85, 1.25, 0.82, 12, 0.0), (1.85, 3.3, 0.82, 0.42, 10, 0.4), (3.3, TH, 0.42, 0.1, 7, 0.9))):  # three rings, each a panel that rests on the one below
    p = kit.panel(f"i.tree.{tier}", "column", "woodPost", (TX, TY, L[1] + (z0 + z1) / 2), 0, 0, (r0 * 1.7, z1 - z0, r0 * 1.7), 1, set=SET, health=150 - 30 * tier, **({"supports": f"i.tree.{tier - 1}"} if tier else {})); m = p.mesh((TX, TY, L[1]), True); q = random.Random(tier + 5)
    for i in range(n):
        a = (i + 0.5 * (tier % 2)) * 6.2832 / n; e = a + 0.22; m.beam((r0 * math.cos(a), r0 * math.sin(a), z0), (r1 * math.cos(e), r1 * math.sin(e), z1 + 0.12), 0.035, 0.035, POLE); tip = (r1 * math.cos(e), r1 * math.sin(e), z1 + 0.12); m.beam(tip, (tip[0] * 0.94, tip[1] * 0.94, tip[2] + 0.24), 0.06, 0.014, "steel#a9adb0@0.2")
    for z, r in ((z0 + (z1 - z0) * 0.12, r0 + (r1 - r0) * 0.12 + 0.03), (z1 - 0.12, r1 + (r0 - r1) * 0.08 + 0.03)):  # rope round the poles
        ring = [(r * math.cos(i * 0.5236), r * math.sin(i * 0.5236), z + 0.03 * math.sin(i * 2)) for i in range(13)]; [m.beam(a, e, 0.045, 0.045, "canvas#b59b6a@0.4", caps=False) for a, e in zip(ring, ring[1:])]
    garland = [((r0 + (r1 - r0) * t + 0.06) * math.cos(t * 9.4 + tier), (r0 + (r1 - r0) * t + 0.06) * math.sin(t * 9.4 + tier), z0 + (z1 - z0) * (0.1 + 0.8 * t)) for t in (i / 18 for i in range(19))]; [m.beam(a, e, 0.07, 0.07, "paint#2f5a3a@0.4", caps=False) for a, e in zip(garland, garland[1:])]
    for i, g in enumerate(garland[1::2]): m.lathe([(0.0, 0.0), (0.03, 0.03), (0.0, 0.06)], (g[0] * 1.05, g[1] * 1.05, g[2] - 0.02), ("paint#ffd27a@0!1.4", "paint#ff6a4a@0!1.2")[i % 2], 4)
    ns = (8, 6, 4)[tier]; rs = (0.34, 0.27, 0.2)[tier]
    for i in range(ns):  # the shields
        a = (i + 0.25 + 0.5 * tier) * 6.2832 / ns; t = (0.5, 0.5, 0.42)[tier] + (0.16 if i % 2 else -0.1); r = r0 + (r1 - r0) * t + 0.08; z = z0 + (z1 - z0) * t; G = lab.Frame(r * math.cos(a), r * math.sin(a), a - math.pi / 2); pts = [(rs * math.cos(j * 0.6283), rs * math.sin(j * 0.6283)) for j in range(10)]
        m.face([G(x, 0.03, z + y) for x, y in pts], (FIELD, FIELD, "paint#8d9092@0.2", "paint#d8b24a@0.2")[(i * 3 + tier) % 4], G.way(0, 1)); [m.quad(G(s0[0], 0.0, z + s0[1]), G(s1[0], 0.0, z + s1[1]), G(s1[0], 0.035, z + s1[1]), G(s0[0], 0.035, z + s0[1]), GOLD, G.way(s0[0] + s1[0], 0, s0[1] + s1[1])) for s0, s1 in zip(pts, pts[1:] + pts[:1])]
        if (i * 3 + tier) % 4 < 2: device(m, lambda u, v, d, G=G, z=z: G(u, 0.032 + d, z + v), rs * 1.35, 0.004)
p = kit.panel("i.tree.sun", "rail", "metalSheet", (TX, TY, L[1] + TH + 0.62), 0, 0, (0.9, 0.9, 0.08), 1, set=SET, supports="i.tree.2", health=40); m = p.mesh(None, True)
for i in range(12):
    a, e = i * 0.5236, (i + 1) * 0.5236; c = (i + 0.5) * 0.5236
    for o in (1, -1): m.face([(0, 0.02 * o, 0), (0.24 * math.cos(a), 0.012 * o, 0.24 * math.sin(a)), (0.24 * math.cos(e), 0.012 * o, 0.24 * math.sin(e))], "paint#ffcf5a@0!0.9", (0, o, 0)); m.face([(0.24 * math.cos(a), 0.01 * o, 0.24 * math.sin(a)), (0.24 * math.cos(e), 0.01 * o, 0.24 * math.sin(e)), ((0.46 if i % 2 else 0.38) * math.cos(c), 0, (0.46 if i % 2 else 0.38) * math.sin(c))], GOLD, (0, o, 0))
m.beam((0, 0, -0.45), (0, 0, -0.2), 0.03, 0.03, POLE)
kit.light((TX, TY - 0.0, L[1] + 5.35), "#ffc65a", 900, 10, SET); [kit.light((TX + 1.7 * math.cos(a), TY + 1.7 * math.sin(a), L[1] + 1.2), "#ffb45a", 330, 6, SET) for a in (0.6, 2.7, 4.8)]
m = on(E, TX, TY, 1); [m.box((TX + 1.45 * math.cos(a) - 0.16, TY + 1.45 * math.sin(a) - 0.12, L[1]), (TX + 1.45 * math.cos(a) + 0.16, TY + 1.45 * math.sin(a) + 0.12, L[1] + e), c, "z-") or m.box((TX + 1.45 * math.cos(a) - 0.03, TY + 1.45 * math.sin(a) - 0.122, L[1]), (TX + 1.45 * math.cos(a) + 0.03, TY + 1.45 * math.sin(a) + 0.122, L[1] + e + 0.002), GOLD, "z-") for a, e, c in ((0.2, 0.2, COVERS[0]), (1.0, 0.14, COVERS[3]), (1.9, 0.26, COVERS[1]), (3.4, 0.18, COVERS[2]), (4.3, 0.22, COVERS[0]), (5.4, 0.12, COVERS[4]))]
for i, (a, e) in enumerate((((21.55, -23.45), (TX - 0.3, TY)), ((29.95, -23.45), (TX + 0.3, TY)), ((29.95, -15.55), (TX + 0.3, TY)), ((21.55, -15.55), (TX - 0.3, TY)))):  # strings of lamps from the gallery to the top
    m = b.above(TX, TY, L[1] + 3.5); pts = [(a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t, L[2] + 0.95 + (TH + 0.55 + L[1] - L[2] - 0.95) * t - 0.7 * math.sin(t * math.pi) * (1 - 0.3 * t)) for t in (j / 9 for j in range(10))]
    [m.beam(q, r, 0.014, 0.014, "paint#2f4a38@0.1", caps=False) for q, r in zip(pts, pts[1:])]; [m.lathe([(0.0, 0.0), (0.035, 0.035), (0.0, 0.075)], (q[0], q[1], q[2] - 0.08), ("paint#ffd27a@0!1.4", "paint#ff6a4a@0!1.2", "paint#7ad0ff@0!1.2")[(j + i) % 3], 4) for j, q in enumerate(pts[1:-1])]

# The floor under it: a compass of maroon and turquoise stone, as laid in 1965.
m = on(E, TX, TY, 1)
for i in range(16):
    a, e = i * 0.3927, (i + 1) * 0.3927; c = (i + 0.5) * 0.3927; m.face([(TX + r * math.cos(t), TY + r * math.sin(t), L[1] + 0.004) for r, t in ((2.75, a), (2.95, a), (2.95, e), (2.75, e))], "granite#4c1520@0.08", (0, 0, 1))
    if i % 2 == 0: m.face([(TX + r * math.cos(t), TY + r * math.sin(t), L[1] + 0.005) for r, t in ((0.9, c - 0.26), (2.7, c), (0.9, c + 0.26))], ("granite#2b8583@0.08", "granite#4c1520@0.08")[i // 2 % 2], (0, 0, 1))

# ---- Where people sit, and what the army has done with it.
OR, TU = "canvas#c9502c@0.2", "canvas#2f7f86@0.2"
m = on(E, 23.0, -26.3, 1); rug(m, E, 23.6, -26.0, L[1], 4.6, 2.6, "canvas#8a3a30@0.2", "canvas#d8cbb2@0.2")
couch(E, 23.6, -27.55, 1, math.pi, OR, 2.6); couch(E, 21.9, -25.9, 1, math.pi / 2, TU, 1.9); couch(E, 25.4, -25.9, 1, -math.pi / 2, TU, 1.9); low_table(E, 23.6, -25.9, 1, 1.2, 0.6, 0, 3)
couch(E, 33.6, -21.4, 1, -math.pi / 2, OR, 2.6); couch(E, 33.6, -15.4, 1, -math.pi / 2, TU, 1.9); low_table(E, 32.3, -18.5, 1, 1.0, 0.6, math.pi / 2, 8); couch(E, 33.6, -18.5, 1, -math.pi / 2, OR, 1.9)
b.cork(15.78, -21.0, L[1], (1, 0), 2.6, 1.1, 77); vend(E, 15.76, -17.4, 1, "u+", "paint#8b2f2a@0.2", 3); tree(E, 28.9, -27.2, 1, 1.2, 9)
poster_on(E, 19.0, -28.12, "v+", 1, 31, 1.6, 1.0, 1.2)
for i, (x, y) in enumerate(((18.2, -26.6), (18.2, -20.8), (31.9, -21.5), (32.6, -14.2), (25.75, -26.0), (18.8, -16.4))): dome(x, y, 1, "lobby", True, 520, 8)
for i in range(3):  # sleeping bags of those who were bussed too late
    G = lab.Frame(17.0 + i * 1.1, -26.9, 1.5 + 0.1 * i)
from heraldry import hang, standard  # noqa: E402
# Sentries' corner at the doors: crates, pikes, a brazier made of a wastebin.
kitbag(E, 30.9, -27.3, 1, 0.3, 1); pikes(E, 28.0, -28.12, 1, "v+", 5); shield_on(E, 27.0, -28.12, "v+", 1, 1.7, 0.42)

# ==== The office. Lost property, keys, one chair pulled out.
desk(E, 23.4, -10.0, 1, 0, "home", 5); oak_chair(E, 23.4, -10.8, 1, math.pi); desk(E, 28.6, -10.0, 1, 0, "packed", 6); oak_chair(E, 28.6, -10.8, 1, math.pi); cabinet(E, 26.0, -9.3, 1, "v-", 1.4, 0.45, 1.9, "paint#8a8d8e@0.2", 4); rack(E, 30.4, -9.3, 1, "v-", 1.2, 0.45, 2.0, 4, "boxes"); [carton(on(E, 26, -10.6, 1), E, x, y, L[1], turn=t) for x, y, t in ((25.4, -10.4, 0.2), (26.3, -10.5, -0.3))]; dome(23.6, -10.4, 1, "rooms", True, 300, 6); dome(28.4, -10.4, 1, "rooms", False)

# ==== Level 1: post, games, boilers.
def mailwall(m, w, d, hh): a, t = w / 2, hh / 2; m.box((-a, -d / 2, -t), (a, d / 2, t), "steel#8f8a78@0.2"); [m.upright([(-a + 0.02 + i * (w - 0.04) / 12 + 0.012, -t + 0.02 + j * (hh - 0.04) / 7 + 0.012), (-a + 0.02 + (i + 1) * (w - 0.04) / 12 - 0.012, -t + 0.02 + j * (hh - 0.04) / 7 + 0.012), (-a + 0.02 + (i + 1) * (w - 0.04) / 12 - 0.012, -t + 0.02 + (j + 1) * (hh - 0.04) / 7 - 0.012), (-a + 0.02 + i * (w - 0.04) / 12 + 0.012, -t + 0.02 + (j + 1) * (hh - 0.04) / 7 - 0.012)], d / 2 + 0.004, ("steel#b3924a@0.15", "steel#a3853f@0.2")[(i * 7 + j * 3) % 5 == 0] if (i, j) != (4, 3) else "paint#17191b@0.1", 1) for i in range(12) for j in range(7)]
ob("mail", E, 23.6, -9.42, 0, 3.0, 0.4, 1.6, mailwall, math.pi, build="metalSheet", z=0.1 + 0.35, force=True); board(E, 23.6, -11.6, 0, 1.8, 0.8, 0, 0, 4, "packed"); m = on(E, 23, -11, 0); [carton(m, E, x, y, L[0], w, d, hh, t) for x, y, w, d, hh, t in ((21.0, -9.8, 0.6, 0.4, 0.5, 0.1), (21.1, -10.6, 0.4, 0.4, 0.3, 0.4), (25.6, -12.6, 0.7, 0.5, 0.4, 0.0), (25.7, -11.9, 0.4, 0.3, 0.3, 0.2))]; dome(23.6, -11.0, 0, "rooms", True, 380, 6)
def boiler(m, w, d, hh): r = d / 2 - 0.1; m.tube((-w / 2 + 0.1, 0, -0.1), (w / 2 - 0.1, 0, -0.1), r, "paint#4f6f86@0.3", 12); m.tube((-w / 2, 0, -0.1), (-w / 2 + 0.1, 0, -0.1), r * 0.8, IRON, 12); [m.box((x - 0.06, -r * 0.8, -hh / 2), (x + 0.06, r * 0.8, -0.1 - r * 0.6), IRON, "z-") for x in (-w / 4, w / 4)]; m.tube((w / 4, 0, -0.1 + r * 0.8), (w / 4, 0, hh / 2 + 0.45), 0.14, ZINC, 8, caps=False); m.tube((-w / 4, 0, -0.1 + r * 0.8), (-w / 4, 0, hh / 2 + 0.45), 0.07, "paint#b5452f@0.2", 6, caps=False)
ob("boiler", E, 29.6, -10.3, 0, 1.9, 1.1, 1.5, boiler, 0, build="metalSheet"); ob("boiler", E, 27.6, -10.3, 0, 1.5, 0.9, 1.5, boiler, 0, build="metalSheet"); rack(E, 26.8, -11.6, 0, "u+", 1.4, 0.45, 2.0, 4, "cans"); m = b.above(29, -11.5, L[0] + 0.5); [m.tube((26.7, y, z), (31.2, y, z), r_, c, 6, caps=False) for y, z, r_, c in ((-11.6, 2.2, 0.08, ZINC), (-11.85, 2.22, 0.05, "paint#b5452f@0.2"), (-12.05, 2.22, 0.05, "paint#2f5d78@0.2"))]; dome(29, -12.4, 0, "rooms", True, 260, 6)
pool(E, 24.0, -21.3, 0, 0.0, 2); pool(E, 28.4, -21.3, 0, 0.0, 5, "canvas#7a2f3a@0.1"); pingpong(E, 28.2, -26.0, 0); board(E, 23.2, -26.2, 0, 1.2, 1.0, 4, 0, 7, "packed"); couch(E, 33.7, -17.2, 0, -math.pi / 2, "canvas#c9973a@0.2", 2.6); couch(E, 33.7, -21.0, 0, -math.pi / 2, "canvas#c9973a@0.2", 1.9)
vend(E, 24.0, -13.49, 0, "v-", "paint#1f4f7a@0.2", 1); vend(E, 25.2, -13.49, 0, "v-", "paint#8b2f2a@0.2", 2); vend(E, 26.4, -13.49, 0, "v-", "paint#d8d4c6@0.2", 7, False); poster_on(E, 28.6, -13.49, "v-", 0, 51, 1.2, 0.8, 1.2); b.cork(34.72, -14.0, L[0], (-1, 0), 1.8, 1.1, 21)
G = G_(E, 21.2, -28.12, "v+"); m = on(E, 21.2, -27, 0); [m.beam(G(-1.5 + i * 0.16, 0.05, L[0] + 0.75), G(-1.5 + i * 0.16, 0.05, L[0] + 2.1), 0.025, 0.025, MAPLE) for i in range(6)]; G.box(m, (-1.6, 0.01, L[0] + 0.7), (-0.55, 0.09, L[0] + 0.76), "planks#6b4a2e@0.15", "y-")
for i, (x, y) in enumerate(((18.0, -25.4), (18.0, -18.0), (24.0, -21.3), (28.4, -21.3), (25.8, -26.0), (32.6, -19.0), (28.6, -15.0))): dome(x, y, 0, "level1", i != 4, 460, 7.5)
rack(E, 15.78, -25.4, 0, "u+", 3.0, 0.6, 2.0, 3, "boxes"); [suitcase(on(E, 18.6, -27.2, 0), E, 17.6 + i * 1.0, -27.4, L[0], 0.1 * i, COVERS[i * 2], i) for i in range(3)]

def mural(F, u, v, k, w, hh, seed=3):
    """Glazed tiles on the gallery: the flower the hall is named after, orange and yellow heads on a turquoise ground. Seen from the lobby too."""
    G = G_(F, u, v, "v-"); m = on(F, u, v - 0.6, k); z0 = L[k] + 0.62; q = random.Random(seed); P = lambda a, z, d: G(a, d, z0 + z)
    G.box(m, (-w / 2 - 0.06, 0.0, z0 - 0.06), (w / 2 + 0.06, 0.03, z0 + hh + 0.06), "planks#6b4a2e@0.1", "y-"); nx, nz = 13, 4
    for i in range(nx):
        for j in range(nz): x, z = -w / 2 + w * i / nx, hh * j / nz; m.face([P(x + 0.01, z + 0.01, 0.034), P(x + w / nx - 0.01, z + 0.01, 0.034), P(x + w / nx - 0.01, z + hh / nz - 0.01, 0.034), P(x + 0.01, z + hh / nz - 0.01, 0.034)], q.choice(("paint#2a8f8c@0.08", "paint#2f9d97@0.08", "paint#237f80@0.08", "paint#3aa79d@0.08")), G.way(0, 1))
    m.face([P(-w / 2 + 0.55 + 0.3 * math.cos(i * 0.6283), hh - 0.42 + 0.3 * math.sin(i * 0.6283), 0.037) for i in range(10)], "paint#f0c64a@0.08", G.way(0, 1))
    for i in range(9):
        x = -w / 2 + w * (i + 0.6) / 9.4; top_ = q.uniform(0.7, 1.4); r = q.uniform(0.16, 0.25); bend = q.uniform(-0.12, 0.12); m.quad(P(x - 0.02, 0, 0.037), P(x + 0.02, 0, 0.037), P(x + bend + 0.015, top_, 0.037), P(x + bend - 0.015, top_, 0.037), "paint#2c4a2c@0.1", G.way(0, 1))
        for o, h_ in ((-1, 0.35), (1, 0.52)): m.face([P(x + bend * h_, top_ * h_, 0.038), P(x + o * 0.13, top_ * h_ + 0.02, 0.038), P(x + o * 0.24, top_ * h_ + 0.16, 0.038), P(x + o * 0.08, top_ * h_ + 0.14, 0.038)], ("paint#3f6b3a@0.1", "paint#5a8a44@0.1")[i % 2], G.way(0, 1))
        for n, rr, c, d in ((9, r, ("paint#d9562a@0.08", "paint#c2412f@0.08")[i % 2], 0.04), (5, r * 0.5, ("paint#f0a83a@0.08", "paint#f2c84e@0.08")[i % 2], 0.044)):
            for j in range(n): a = j * 6.2832 / n + i; cx, cz = x + bend + rr * 0.72 * math.cos(a), top_ + rr * 0.72 * math.sin(a); s_ = rr * (0.36 if n == 9 else 0.5); m.face([P(cx + s_ * math.cos(b_), cz + s_ * math.sin(b_), d) for b_ in (a, a + 1.57, a + 3.14, a + 4.71)], c, G.way(0, 1))
    kit.light((*F(u, v - 1.4), L[k] + 2.35), "#ffdca8", 420, 6, "lobby")

# ==== Level 3: the gallery, a study room, a kitchen everybody shares.
for i, x in enumerate((22.9, 26.2, 29.5)): board(E, x, -26.2, 2, 1.8, 0.85, 4, 0, i + 60, ("home", "packed", "bare")[i])
couch(E, 18.7, -27.5, 2, math.pi, TU, 2.6); couch(E, 33.7, -21.0, 2, -math.pi / 2, TU, 2.6); low_table(E, 32.4, -20.9, 2, 1.0, 0.6, math.pi / 2, 4); couch(E, 33.7, -15.0, 2, -math.pi / 2, OR, 1.9); telly(E, 15.76, -21.2, 2, "u+", 1); couch(E, 18.9, -21.2, 2, -math.pi / 2, OR, 2.6)
board(E, 25.3, -10.1, 2, 1.8, 0.85, 4, 0, 71); board(E, 27.6, -10.1, 2, 1.6, 0.85, 4, 0, 72, "packed")
kitchenette(E, 16.0, -26.2, 2, "u+", 3.0) or mural(E, 26.2, YW - 0.085, 2, 5.2, 1.75); poster_on(E, 21.09, -10.4, "u+", 2, 61, 1.0, 0.7, 1.3)
for i, (x, y) in enumerate(((18.2, -25.6), (18.2, -19.0), (23.0, -26.0), (28.8, -26.0), (32.6, -20.0), (32.6, -14.0), (25.8, -13.4), (23.6, -10.4), (28.6, -10.4))): dome(x, y, 2, "level3", i not in (2,), 430, 7.5)

# ==== Level 4: the regiment sleeps here. Camp beds in rows, a stove, washing on lines.
cots(E, 22.7, -27.0, 5, 1, 3, 1.35, 2.7, math.pi / 2, 1); cots(E, 22.7, -22.4, 2, 1, 3, 1.35, 2.7, math.pi / 2, 8); cots(E, 27.2, -22.0, 2, 1, 3, 1.35, 2.7, math.pi / 2, 5)
cots(E, 22.8, -14.6, 2, 1, 3, 1.35, 2.6, math.pi / 2, 3); cots(E, 27.6, -14.6, 2, 1, 3, 1.35, 2.6, math.pi / 2, 4)
kitbag(E, 26.0, -24.6, 3, 0.2, 1); kitbag(E, 25.6, -17.0, 3, 0.5, 2); kitbag(E, 33.8, -20.4, 3, 0.1, 3); pikes(E, 29.5, -28.12, 3, "v+", 4); pikes(E, 24.4, YW - 0.09, 3, "v-", 4); shield_on(E, 26.2, YW - 0.09, "v-", 3, 1.7, 0.42); shield_on(E, 27.3, YW - 0.09, "v-", 3, 1.7, 0.42)
def stove(m, w, d, hh): t = hh / 2; m.tube((0, 0, -t + 0.12), (0, 0, t - 0.1), 0.26, IRON, 10); m.tube((0, 0, t - 0.1), (0, 0, t - 0.06), 0.3, IRON, 10); [m.beam((0.22 * math.cos(a), 0.22 * math.sin(a), -t), (0.18 * math.cos(a), 0.18 * math.sin(a), -t + 0.14), 0.04, 0.04, IRON) for a in (0.5, 2.6, 4.7)]; m.upright([(-0.1, -t + 0.25), (0.1, -t + 0.25), (0.1, -t + 0.45), (-0.1, -t + 0.45)], -0.262, "paint#ff7a24@0!1.4", -1); m.tube((0, 0.12, t - 0.06), (0, 0.12, t + 1.5), 0.06, IRON, 6, caps=False); m.lathe([(0.12, 0), (0.14, 0.1), (0.05, 0.16)], (0.05, -0.08, t - 0.06), "steel#8f8a78@0.3", 7)
if ob("stove", E, 30.2, -17.4, 3, 0.62, 0.62, 0.95, stove, 0, SET, "metalSheet"): kit.light((30.2, -18.1, L[3] + 0.7), "#ff8a3a", 420, 7, SET)
for y in (-25.0, -16.2):  # shirts and tabards on a line
    p = kit.panel(s.name("i.line"), "rail", "railing", (25.75, y, L[3] + 1.95), 0, 0, (8.0, 0.8, 0.05), 3, set=SET, supports="col.3.21.3.-23.7" if y < -20 else "col.3.21.3.-15.3", surface="cloth", health=40); m = p.mesh(None, True); m.beam((-4.2, 0, 0.4), (4.2, 0, 0.4), 0.012, 0.012, "canvas#b59b6a@0.4", caps=False); q = random.Random(int(-y))
    for i in range(9): x, w, e, c = -3.7 + i * 0.9, q.uniform(0.35, 0.6), q.uniform(0.45, 0.8), q.choice((FIELD, FIELD, KHAKI, "canvas#d9d4c6@0.15", WOOL)); [m.face([(x - w / 2, 0.01 * o, 0.4), (x + w / 2, 0.01 * o, 0.4), (x + w / 2 - 0.02, 0.01 * o, 0.4 - e), (x - w / 2 + 0.02, 0.01 * o, 0.4 - e)], c, (0, o, 0)) for o in (1, -1)]
desk(E, 24.0, -9.9, 3, 0, "home", 9); desk(E, 28.4, -9.9, 3, 0, "packed", 10); [carton(on(E, 26, -10.6, 3), E, x, y, L[3], turn=t) for x, y, t in ((26.0, -10.1, 0.2), (26.4, -10.9, -0.3), (22.1, -9.9, 0.1))]
rack(E, 15.78, -21.2, 3, "u+", 3.0, 0.5, 2.0, 4, "books"); couch(E, 18.4, -27.5, 3, math.pi, OR, 2.6); couch(E, 19.9, -17.4, 3, -math.pi / 2, "canvas#c9973a@0.2", 1.9); tree(E, 16.5, -27.4, 3, 1.5, 6)
for i, (x, y, on_) in enumerate(((18.2, -25.6, 1), (18.2, -19.0, 1), (24.0, -23.8, 0), (28.0, -23.8, 1), (25.8, -17.2, 0), (32.6, -21.0, 1), (32.6, -14.0, 1), (25.8, -10.4, 1))): dome(x, y, 3, "level4", bool(on_), 400, 7.5)
for k in range(4): dome(17.6, -15.4, k, "stairs", True, 420, 7); exit_sign(E, 17.6, -13.75 - 0.6, k, "v-")
for k, x, y, f, w, hh, sd in ((2, 15.76, -23.6, "u+", 0.9, 1.2, 81), (2, 20.2, -28.12, "v+", 0.8, 1.1, 82), (3, 15.76, -23.8, "u+", 1.4, 1.0, 83), (3, 21.21, -14.6, "u-", 1.0, 1.4, 84), (3, 34.74, -23.6, "u-", 0.8, 1.1, 85), (1, 21.09, -10.4, "u+", 0.9, 0.7, 86), (1, 24.6, YW + 0.09, "v+", 0.8, 0.6, 87), (1, 27.0, YW + 0.09, "v+", 1.2, 0.8, 88), (0, 15.76, -20.6, "u+", 1.2, 0.9, 89)): poster_on(E, x, y, f, k, sd, w, hh, 1.25)
rug(on(E, 18.4, -24.4, 2), E, 18.6, -24.2, L[2], 3.4, 2.4, "canvas#3f5f66@0.2", "canvas#d8cbb2@0.2"); low_table(E, 18.7, -25.9, 2, 1.1, 0.6, 0, 91); rug(on(E, 18.4, -25.4, 3), E, 18.4, -25.6, L[3], 3.4, 2.2, "canvas#7a6a3a@0.2", "canvas#8a3a30@0.2"); board(E, 18.4, -21.6, 3, 1.6, 0.9, 4, 0.1, 92, "packed"); board(E, 32.9, -17.0, 3, 1.4, 0.8, 4, math.pi / 2, 93)
