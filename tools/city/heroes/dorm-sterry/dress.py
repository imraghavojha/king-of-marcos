# What stands in Sterry Hall. Runs after furnish.py.
PINK, ROSE, PALE = "tileFloor#dc9f9b@0.08", "tileFloor#c07f7e@0.1", "tileFloor#e9d6cc@0.1"
FORCE = {("w", 1, 1, 2): "home", ("e", 2, 1, 2): "home", ("w", 3, 0, 1): "packed", ("e", 3, 1, 4): "army"}
FORCE = {q[1:]: st for q, st in FORCE.items() if q[0] == "w"}, {q[1:]: st for q, st in FORCE.items() if q[0] == "e"}
for wing, o, F_ in ((west, 23, FORCE[0]), (east, 61, FORCE[1])): fill_wing(wing, o, F_, floor=(ROSE, PALE), tile=PINK, stall="paint#ece4da@0.1", band=ROSE, built=False)
for wing, o in ((west, 0), (east, 40)):
    for k in wing.plans:
        corridor(wing, k, o + k * 7 + 5, ((1, 0.22 * wing.long), (1, (0.7 + 0.05 * k) * wing.long))); doormats(wing, k, o + k)
        exit_sign(wing.F, 0.35, 0, k, "u-"); exit_sign(wing.F, wing.long - 0.35, 0, k, "u-"); [exit_sign(wing.F, u + 0.1, 0, k, "u+") or exit_sign(wing.F, u - 0.1, 0, k, "u-") for u in wing.fires[k]]
for c, w_, k, S, u0, w, D_i, sd, num in UNITS:
    if c == "W": laundry(S, u0, w, D_i, k, num, 4)
    elif c == "L": lounge(S, u0, w, D_i, k, num)
    elif c == "S": dome(*S(u0 + PITCH / 2, 1.6), k, "stairs", True, 420, 7) if k < 3 else None
    elif c == "D": dome(*S(u0 + PITCH / 2, 3.4), k, "stairs", True, 380, 7); art(G_(S, u0 + 0.09, 3.6, "u+"), on(S, u0 + 0.6, 3.6, k), 0, L[k] + 1.2, 0.9, 0.7, num, -0.028)
for k in range(4):  # the bays at the ends of the corridors
    for c, y, face in ((CW, 33.0, "v-"), (CE, 33.1, "v-"), (CW, -33.2, "v+"), (CE, -33.2, "v+")): dome(c, y, k, "stairs", (k + (c > 0)) % 3 != 2, 260, 5)
    for i, (x, y) in enumerate(((CW - 2.0, 33.0), (CE + 2.0, 33.2), (CW + 2.0, -33.2), (CE - 1.9, -33.2))): ob("bin", E, x, y, k, 0.55, 0.55, 0.95, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2 - 0.08), ("paint#3f5f49@0.3", "paint#2f4f6f@0.3")[(i + k) % 2], "z-"), m.box((-w / 2 - 0.02, -d / 2 - 0.02, hh / 2 - 0.08), (w / 2 + 0.02, d / 2 + 0.02, hh / 2), "paint#26282a@0.3")), 0.1 * i, build="metalSheet")

# ==== The lobby. Pale terrazzo with red strips that lead from the door to the hall.
TERR, STRIP = "granite#d8d3c6@0.05", "granite#a8473a@0.05"
def floorstrip(x0, y0, x1, y1, mat, up=0.004): m = on(E, (x0 + x1) / 2, (y0 + y1) / 2, 1); m.face([(x0, y0, L[1] + up), (x1, y0, L[1] + up), (x1, y1, L[1] + up), (x0, y1, L[1] + up)], mat, (0, 0, 1))
for i in range(5): x = -19.4 + i * 2.6; [floorstrip(x, DOORY + o * 1.5 - 0.03, x + 2.6, DOORY + o * 1.5 + 0.03, STRIP) for o in (-1, 1)]
for a in range(28):  # a ring of the same red in the floor of the hall
    t0, t1 = a * math.tau / 28, (a + 1) * math.tau / 28; p = lambda r, t: (0.2 + r * math.cos(t), r * math.sin(t), L[1] + 0.005); m = on(E, *p(4.0, (t0 + t1) / 2)[:2], 1); m.face([p(3.95, t0), p(4.07, t0), p(4.07, t1), p(3.95, t1)], STRIP, (0, 0, 1))
def reception(m, w, d, hh):
    t = hh / 2; m.box((-w / 2, -d / 2, -t), (w / 2, d / 2, t - 0.06), REDBRICK, "z- z+"); m.box((-w / 2 - 0.06, -d / 2 - 0.04, t - 0.06), (w / 2 + 0.06, d / 2 + 0.08, t), "granite#e4dfd3@0.05"); lab.monitor(lab.Frame(0, 0, math.pi), m, 1.0, -0.1, t, 0.1, on=True)
    m.box((-0.3, 0.0, t), (0.05, 0.26, t + 0.02), PAPER, "z-"); m.tube((-0.7, 0.1, t), (-0.7, 0.1, t + 0.05), 0.05, "steel#c9b06a@0.1", 8); m.box((0.3, -0.1, t), (0.55, 0.12, t + 0.3), "paint#e9e4d6@0.1", "z-"); m.box((-1.5, -0.15, t), (-1.1, 0.2, t + 0.2), "paint#8f9a94@0.1", "z-")
ob("reception", E, -17.1, -1.55, 1, 3.4, 0.7, 1.1, reception, 0, build="brick", force=True); mark(E, -17.1, -1.55, 3.4, 0.7, 1); oak_chair(E, -17.4, -2.35, 1, 0.2, "paint#2a2c2f@0.1", ORANGE)
m = on(E, -17, -3.0, 1); m.text("STERRY HALL", (-16.0, -3.4 + 0.085, L[1] + 1.75), 0.3, "paint#efe9dc@0.1", 0.03, right=(-1, 0, 0), fit=2.4)
# Two screens of pierced white blocks: one hides the seats at the windows from the draught of the door, one stands before the hall.
clay("screen.a", E, -19.6, -16.0, 4.35, L[1], L[1] + 2.68, 1, None, 0.3, 0.14, WHITE); mark(E, -17.8, 4.35, 3.6, 0.14, 1)
SF = lab.Frame(WX1 - 0.25, 0, math.pi / 2); clay("screen.b", SF, -5.03, -1.97, 0.0, L[1], L[1] + 2.68, 1, None, 0.3, 0.14, WHITE); clay("screen.c", SF, 5.47, 9.4, 0.0, L[1], L[1] + 2.68, 1, None, 0.3, 0.14, WHITE)

# ---- The letters of the university, red, on the floor. One sits on them or hides behind them.
LRED, LH, LW, LD_ = "paint#b4232b@0.08", 1.2, 1.0, 0.5
def letter(ch):
    def draw(m, w, d, hh):
        a, t, y, g = w / 2, hh / 2, d / 2, 0.26; bar = lambda x0, z0, x1, z1: m.box((x0, -y, z0), (x1, y, z1), LRED)
        if ch == "T": bar(-a, t - g, a, t); bar(-g / 2 - 0.02, -t, g / 2 + 0.02, t - g)
        elif ch == "L": bar(-a, -t, -a + g + 0.03, t); bar(-a + g + 0.03, -t, a, -t + g)
        elif ch == "S": bar(-a, t - g, a, t); bar(-a, -g / 2, a, g / 2); bar(-a, -t, a, -t + g); bar(-a, g / 2, -a + g + 0.03, t - g); bar(a - g - 0.03, -t + g, a, -g / 2)
        else:
            for o in (1, -1):
                q = [(-o * a, -t), (-o * (a - 0.33), -t), (o * a, t), (o * (a - 0.33), t)]; f = 0.004 * (o > 0); m.upright([q[0], q[1], q[2], q[3]], y + f, LRED); m.upright([q[0], q[1], q[2], q[3]], -y - f, LRED, -1); m.quad((q[1][0], -y, q[1][1]), (q[2][0], -y, q[2][1]), (q[2][0], y, q[2][1]), (q[1][0], y, q[1][1]), LRED, (o, 0, -0.8)); m.quad((q[0][0], -y, q[0][1]), (q[3][0], -y, q[3][1]), (q[3][0], y, q[3][1]), (q[0][0], y, q[0][1]), LRED, (-o, 0, 0.8)); m.quad((q[3][0], -y, t), (q[2][0], -y, t), (q[2][0], y, t), (q[3][0], y, t), LRED, (0, 0, 1))
    return draw
for ch, y in zip("TXSL", (1.95, 0.65, -0.65, -1.95)): p = kit.panel(f"letter.{ch}", "parapet", "concrete", (-6.0, y, L[1] + LH / 2), -math.pi / 2, 0, (LW, LH, LD_), 1, health=600); letter(ch)(p.mesh(None, True), LW, LD_, LH); mark(E, -6.0, y, LD_, LW, 1)

# ---- The curved bench of orange leather, open toward the letters.
BX, BR, BN = 0.2, 3.25, 8
def benchpiece(m, w, d, hh):
    t, y, k_ = hh / 2, d / 2, 1 - d / BR; wi, wo = w * k_ / 2, w / 2  # narrower on the inner side, which is -y
    ring = lambda ya, yb, z0, z1, mat, skip="": [m.face([(-X(ya), ya, z1), (X(ya), ya, z1), (X(yb), yb, z1), (-X(yb), yb, z1)], mat, (0, 0, 1)), m.quad((-X(ya), ya, z0), (X(ya), ya, z0), (X(ya), ya, z1), (-X(ya), ya, z1), mat, (0, -1, 0)), m.quad((-X(yb), yb, z0), (X(yb), yb, z0), (X(yb), yb, z1), (-X(yb), yb, z1), mat, (0, 1, 0)), *[m.quad((o * X(ya), ya, z0), (o * X(yb), yb, z0), (o * X(yb), yb, z1), (o * X(ya), ya, z1), mat, (o, 0, 0)) for o in (-1, 1)]]
    X = lambda v: wi + (wo - wi) * (v + y) / d
    ring(-y + 0.08, y - 0.04, -t, -t + 0.12, "planks#5a3d28@0.2"); ring(-y, y - 0.16, -t + 0.12, -t + 0.45, ORANGE); ring(y - 0.18, y, -t + 0.12, t, ORANGE)
    for i in (-1, 1): m.quad((i * wi * 0.33 - 0.008, -y, -t + 0.453), (i * wi * 0.33 + 0.008, -y, -t + 0.453), (i * wo * 0.33 + 0.008, y - 0.18, -t + 0.453), (i * wo * 0.33 - 0.008, y - 0.18, -t + 0.453), "canvas#8f4318@0.2", (0, 0, 1))
for i in range(BN):
    a = math.radians(-124 + 248 * (i + 0.5) / BN); w = 2 * (BR + 0.34) * math.tan(math.radians(248 / BN / 2)); ob("bench", E, BX + BR * math.cos(a), BR * math.sin(a), 1, w, 0.68, 0.84, benchpiece, a - math.pi / 2, build="woodPost", force=True); mark(E, BX + BR * math.cos(a), BR * math.sin(a), 1.2, 1.2, 1)

# ==== The set `occupied`: the king's bed. Every mattress of the stripped rooms, one on the other, and he still felt something.
NAVY = ("canvas#1d2742@0.2", "canvas#222e4e@0.2", "canvas#182038@0.2", "canvas#26335a@0.2", "canvas#3a3f4c@0.2")
BH = L[2] - L[1]; NL = 20; LT = BH / NL
def pile(n0, n1):
    def draw(m, w, d, hh):
        q = random.Random(n0 * 7 + 3)
        for i in range(n1 - n0):
            z = -hh / 2 + i * LT; dx, dy, t = q.uniform(-0.07, 0.07), q.uniform(-0.07, 0.07), q.uniform(-0.03, 0.03); F = lab.Frame(dx, dy, t)
            for o in (-1, 1): c = q.choice(NAVY); F.box(m, (o * 0.52 - 0.5, -1.0, z + 0.012), (o * 0.52 + 0.5, 1.0, z + LT), c, "z-" if i else ""); F.box(m, (o * 0.52 - 0.505, -1.005, z + LT * 0.5 - 0.006), (o * 0.52 + 0.505, 1.005, z + LT * 0.5 + 0.006), "canvas#c9c4b4@0.2", "z- z+")
    return draw
for i in range(4): ob("bigbed", E, BX, 0.0, 1, 2.1, 2.05, BH / 4, pile(i * 5, i * 5 + 5), 0.0, SET, "woodPost", z=L[1] + BH / 4 * i, force=True, health=160, **({"supports": kit.panels[-1].name} if i else {}))
m = on(E, BX, -1.4, 1); m.lathe([(0.0, 0.0), (0.09, 0.03), (0.12, 0.12), (0.09, 0.21), (0.0, 0.24)], (BX - 0.55, -1.38, L[1]), "steel#3b3d40@0.3", 10)  # what was under the lowest one: a cannon ball
def royal(m, w, d, hh):
    """His sheets, his crown, a heaven of maroon cloth on four pikes."""
    t = hh / 2; m.box((-1.0, -0.98, -t), (1.0, 0.98, -t + 0.1), "canvas#ece4d0@0.1", "z-"); m.box((-1.03, -1.01, -t + 0.04), (1.03, 0.35, -t + 0.15), "canvas#7d2430@0.15", "z-"); m.box((-1.035, 0.18, -t + 0.045), (1.035, 0.36, -t + 0.156), GOLD, "z-")
    for o in (-1, 1): m.box((o * 0.48 - 0.36, 0.42, -t + 0.1), (o * 0.48 + 0.36, 0.9, -t + 0.27), "canvas#f1e9d6@0.1", "z-"); m.box((o * 0.3 - 0.2, 0.36, -t + 0.18), (o * 0.3 + 0.2, 0.62, -t + 0.33), "canvas#b98a35@0.1", "z-")
    for x in (-1.02, 1.02):
        for y in (-1.0, 1.0): m.tube((x, y, -t - 0.2), (x, y, t - 0.06), 0.03, "planks#6b4a2e@0.3", 6, caps=False); m.lathe([(0.0, 0.0), (0.05, 0.04), (0.03, 0.12), (0.0, 0.22)], (x, y, t - 0.08), GOLD, 6)
    z0, z1 = t - 0.12, t + 0.12; c = [(-1.08, -1.06), (1.08, -1.06), (1.08, 1.06), (-1.08, 1.06)]
    for i in range(4):
        a, e = c[i], c[(i + 1) % 4]; n = ((a[0] + e[0]) / 2, (a[1] + e[1]) / 2)
        for f in (1, -1): m.face([(*a, z0), (*e, z0), (0, 0, z1)], "canvas#7d2430@0.15", (n[0] * f, n[1] * f, f * 2.0))
        for j in range(6):
            p, q = [tuple(a[v] + (e[v] - a[v]) * (j + s_) / 6 for v in (0, 1)) for s_ in (0, 1)]; mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
            for f in (1, -1): m.face([(*p, z0), (*q, z0), (*q, z0 - 0.14), (*mid, z0 - 0.26), (*p, z0 - 0.14)], (GOLD, "canvas#7d2430@0.15")[j % 2], (n[0] * f, n[1] * f, 0))
p = kit.panel(s.name("i.royal"), "parapet", "woodPost", (BX, 0.0, L[2] + 0.14), 0, 0, (2.1, 0.28, 2.05), 2, set=SET, health=120, supports=next(p.name for p in reversed(kit.panels) if "bigbed" in p.name)); royal(p.mesh((BX, 0, L[2] + 0.95), True), 2.1, 2.05, 1.9)
kit.light((BX, 0.0, L[2] + 1.5), "#ffcf8a", 520, 7, SET)
gp = kit.slab(s.name("i.gangplank"), BX + 1.05, -0.42, VOID[2] + 0.35, 0.42, L[2] + 0.06, 0.06, "woodPost", 2, "lumber#a5835c@0.4", "lumber#8f7048@0.4", edge="lumber#8f7048@0.4", set=SET, supports=next(p.name for p in kit.panels if "bigbed" in p.name and p.center[2] > L[2] - 1)); m = gp.mesh((0, 0, 0), True)
for i in range(6): x = BX + 1.3 + i * 0.5; m.box((x - 0.03, -0.42, L[2] + 0.06), (x + 0.03, 0.42, L[2] + 0.085), "lumber#7d6140@0.4", "z-")
b_ = kit.panel(s.name("i.notice"), "parapet", "woodDoor", (-2.9, 2.75, L[1] + 0.62), -math.pi / 2 - 0.5, 0, (0.8, 1.24, 0.5), 1, set=SET, health=40); m = b_.mesh(None, True)
for o in (-1, 1): m.quad((-0.4, o * 0.25, -0.62), (0.4, o * 0.25, -0.62), (0.4, 0.02 * o, 0.62), (-0.4, 0.02 * o, 0.62), "canvas#e6dcc2@0.2", (0, o, 0.4)); m.quad((-0.4, o * 0.235, -0.62), (0.4, o * 0.235, -0.62), (0.4, 0.005 * o, 0.62), (-0.4, 0.005 * o, 0.62), MAPLE, (0, -o, -0.4))
n_ = math.hypot(1.24, 0.23); up_ = (0, 0.23 / n_, 1.24 / n_)
for word, z, hh_, c_ in (("SILENCE", 0.36, 0.13, "paint#7d2430@0.1"), ("THE KING", 0.14, 0.1, "paint#26221e@0.1"), ("SLEPT BADLY", -0.05, 0.085, "paint#26221e@0.1"), ("REWARD FOR THE PEA", -0.33, 0.055, "paint#7d2430@0.1")): y = -(0.02 + 0.23 * (0.62 - z) / 1.24 + 0.006); m.text(word, (0, y, z), hh_, c_, 0.003, right=(1, 0, 0), up=up_, fit=0.66)
for x, y, t in ((-9.4, -4.2, 0.3), (-9.9, 8.4, 1.0)): kitbag(E, x, y, 1, t, 1)
pikes(E, XB_ - 0.09, -3.2, 1, "u-", 4); pikes(E, XB_ - 0.09, 6.4, 1, "u-", 4); shield_on(E, XB_ - 0.09, -4.6, "u-", 1, 1.7, 0.42); shield_on(E, XB_ - 0.09, 7.9, "u-", 1, 1.7, 0.42)
m = on(E, XB_ - 0.8, -6.6, 1); m.text("STERRY", (XB_ - 0.085, -7.2, L[1] + 1.35), 0.62, "paint#efe9dc@0.1", 0.03, right=(0, -1, 0), fit=3.2)

# ---- Seats and what goes with them.
couch(E, -19.1, 6.6, 1, math.pi / 2, ORANGE, 2.6); couch(E, -19.1, 9.3, 1, math.pi / 2, "canvas#5f6b4c@0.2", 1.9); low_table(E, -17.8, 7.4, 1, 1.1, 0.6, math.pi / 2, 3); couch(E, -16.6, 9.9, 1, 0, ORANGE, 1.9); tree(E, -15.6, 5.4, 1, 1.9, 9); board(E, 0.0, 7.9, 1, 1.6, 0.85, 4, 0, 51, "packed"); board(E, 0.2, -7.8, 1, 1.6, 0.85, 4, 0, 52)
couch(E, 10.2, 9.9, 1, 0, ORANGE, 2.6); couch(E, 8.3, 7.6, 1, math.pi / 2, "canvas#5f6b4c@0.2", 1.9); low_table(E, 10.0, 8.3, 1, 1.1, 0.6, 0, 5); vend(E, 11.9, 6.0, 1, "u-", "paint#8f2f2a@0.2", 3); poster_on(E, XB_ + 0.09, 8.9, "u+", 1, 12, 0.9, 1.2, 1.2); rug(on(E, 10, 8.2, 1), E, 9.9, 8.2, L[1], 3.0, 2.2, "canvas#5f6b4c@0.2", "canvas#d8cbb2@0.2")
b.cork(-8.2, 10.35, L[1], (0, -1), 1.6, 1.1, 77); b.cork(-10.4, 10.35, L[1], (0, -1), 1.6, 1.1, 78); poster_on(E, -9.0, -10.41, "v+", 1, 31, 1.6, 1.0, 1.2); poster_on(E, -11.6, -10.41, "v+", 1, 33, 0.8, 1.1, 1.2)
for x, y in ((-17.2, 0.6), (-17.2, 7.6), (-10.2, 1.8), (-10.2, 8.0), (-10.2, -6.6), (10.2, 1.8), (10.2, 8.0)): dome(x, y, 1, "lobby", True, 480, 8)
# The office.
desk(E, -18.2, -6.4, 1, math.pi, "home", 5); oak_chair(E, -18.2, -5.5, 1, 0.1); cabinet(E, -16.4, -6.75, 1, "v+", 1.4, 0.45, 1.9, "paint#8a8d8e@0.2", 4); rack(E, -19.4, -4.4, 1, "u+", 1.3, 0.4, 2.0, 4, "boxes"); b.cork(XC - 0.09, -5.9, L[1], (-1, 0), 1.2, 0.9, 73); dome(-17.2, -5.2, 1, "rooms", True, 380, 6)

# ==== The gallery on level 3.
for x, y, t, c in ((-6.6, -8.8, math.pi, ORANGE), (6.4, 8.9, 0, "canvas#c99a3c@0.2"), (-6.4, 8.9, 0, ORANGE)): couch(E, x, y, 2, t, c, 1.9)
board(E, 0.0, -8.0, 2, 1.8, 0.9, 4, 0, 61, "packed"); board(E, 0.0, 8.0, 2, 1.8, 0.9, 4, 0, 62); board(E, -10.2, -6.2, 2, 1.6, 0.85, 4, math.pi / 2, 63); board(E, -10.2, 6.6, 2, 1.6, 0.85, 4, math.pi / 2, 64, "bare"); rack(E, -8.4, 10.36, 2, "v-", 2.4, 0.35, 2.0, 5, "books") ; poster_on(E, -11.0, -10.41, "v+", 2, 41, 1.6, 1.0, 1.2); pingpong(E, 10.2, 5.4, 2, math.pi / 2); poster_on(E, 9.6, 10.41, "v-", 2, 43, 1.6, 1.0, 1.2); tree(E, 6.6, -8.7, 2, 1.4, 4)
for i, (x, y) in enumerate(((-10.2, -7.2), (-10.2, 0.8), (-10.2, 7.2), (10.2, 0.8), (10.2, 7.2))): dome(x, y, 2, "level3", i != 1, 430, 7.5)

# ==== The lowest storey: a long room for games, bicycles, trunks, boilers.
pool(E, 0.4, 2.8, 0, 0.0, 2); pingpong(E, 0.6, 6.9, 0, 0.0); couch(E, -6.4, 8.9, 0, 0, ORANGE, 2.6); couch(E, -10.4, 9.9, 0, 0, "canvas#5f6b4c@0.2", 1.9); low_table(E, -6.2, 7.6, 0, 1.1, 0.6, 0, 8); board(E, -10.2, -6.0, 0, 1.6, 0.85, 4, math.pi / 2, 71, "packed"); board(E, -10.2, 3.6, 0, 1.6, 0.85, 4, math.pi / 2, 72); vend(E, 6.9, 9.35, 0, "v-", "paint#1f4f7a@0.2", 5); vend(E, 5.8, 9.35, 0, "v-", "paint#8f2f2a@0.2", 6); poster_on(E, -3.0, -2.01, "v+", 0, 21, 1.6, 1.0, 1.2); b.cork(2.0, -2.0, L[0], (0, 1), 1.8, 1.1, 74); poster_on(E, -9.4, 10.41, "v-", 0, 23, 1.4, 1.0, 1.2); rug(on(E, -6.2, 7.6, 0), E, -6.2, 7.4, L[0], 3.4, 2.4, "canvas#8f4318@0.2", "canvas#d8cbb2@0.2")
for i, x in enumerate((-6.6, -5.7, -4.8, -3.6)): bike((x, -7.9), math.pi / 2 + 0.05 * i, ("paint#2f5d78@0.15", "paint#c9b37a@0.15", "paint#7a3140@0.15", "paint#4f7a55@0.15")[i], L[0] + 0.02, 0, lean=0.05)
rack(E, 4.42, -6.6, 0, "u-", 2.4, 0.5, 2.1, 4, "boxes"); rack(E, 0.1, -7.6, 0, "u+", 2.4, 0.5, 2.1, 4, "boxes"); [suitcase(on(E, 2, -8, 0), E, x, y, L[0], t, COVERS[i], i) for i, (x, y, t) in enumerate(((2.0, -8.6, 0.2), (2.7, -8.4, 1.1), (1.6, -7.8, -0.4)))]
ob("boiler", E, 6.2, -7.9, 0, 1.9, 1.1, 1.5, boiler, 0, build="metalSheet"); ob("boiler", E, 6.2, -5.9, 0, 1.5, 0.9, 1.5, boiler, 0, build="metalSheet")
for i, (x, y, on_) in enumerate(((-10.2, -6.6, 1), (-10.2, 1.0, 1), (-10.2, 7.8, 0), (-5.6, 3.6, 1), (0.4, 2.8, 1), (0.6, 7.0, 1), (5.8, 5.0, 0), (10.2, 1.6, 1), (10.2, 7.6, 1), (-4.0, -5.8, 1), (2.3, -5.8, 0), (6.2, -4.2, 1))): dome(x, y, 0, "level1", bool(on_), 420, 7.5)
for k in range(4): exit_sign(E, 9.6, -3.9, k, "v+"); dome(10.0, -2.4, k, "stairs", True, 420, 7)
# The bicycle room and the trunk room: shelves, a bench with a vice, notices.
rack(E, -7.4, -3.4, 0, "u+", 1.9, 0.45, 2.0, 4, "cans"); b.cork(-1.0, -2.2, L[0], (0, -1), 1.8, 1.1, 75); poster_on(E, -0.09, -5.5, "u-", 0, 25, 1.2, 0.9, 1.2)
def workbench(m, w, d, hh): t = hh / 2; m.box((-w / 2, -d / 2, t - 0.07), (w / 2, d / 2, t), "planks#8a6a45@0.4"); [m.box((x - 0.05, y - 0.05, -t), (x + 0.05, y + 0.05, t - 0.07), IRON, "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1) for y in (-d / 2 + 0.08, d / 2 - 0.08)]; m.box((-w / 2 + 0.05, -d / 2 + 0.05, -t + 0.2), (w / 2 - 0.05, d / 2 - 0.05, -t + 0.24), PLY, ""); m.box((w / 2 - 0.45, -d / 2 - 0.12, t), (w / 2 - 0.25, 0.1, t + 0.16), IRON, "z-"); m.box((-0.5, -0.1, t), (-0.1, 0.12, t + 0.2), "paint#a63a2e@0.2", "z-"); m.tube((-0.75, 0.0, t + 0.02), (-0.75, 0.0, t + 0.24), 0.045, "paint#3f5f49@0.3", 7)
ob("workbench", E, -0.5, -7.6, 0, 1.8, 0.65, 0.9, workbench, math.pi / 2, build="woodDoor"); poster_on(E, 0.09, -5.4, "u+", 0, 27, 0.8, 1.1, 1.2); ob("trunk", E, 3.75, -2.6, 0, 1.0, 0.55, 0.55, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "paint#33506b@0.3", "z-"), [m.box((x - 0.03, -d / 2 - 0.006, -hh / 2), (x + 0.03, d / 2 + 0.006, hh / 2 + 0.006), "steel#b08d4e@0.3", "z-") for x in (-0.3, 0.3)]), 0.08)
