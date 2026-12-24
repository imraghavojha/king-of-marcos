# What stands in Butler Hall. Runs after furnish.py.
FORCE = {("s", 1, 0, 2): "home", ("e", 1, 0, 1): "home", ("s", 0, 1, 2): "packed", ("e", 2, 1, 1): "army"}
fill_wing(south, 31, FORCE, built=False); fill_wing(east, 47, FORCE, built=False)
for wing, o in ((south, 0), (east, 40)):
    for k in wing.plans:
        corridor(wing, k, o + k * 7 + 5, ((0, (0.3 + 0.1 * k) * wing.long), (1, (0.35 + 0.12 * k) * wing.long))); doormats(wing, k, o + k)
        exit_sign(wing.F, 0.35, 0, k, "u-"); exit_sign(wing.F, wing.long - 0.35, 0, k, "u-"); [exit_sign(wing.F, u + 0.1, 0, k, "u+") or exit_sign(wing.F, u - 0.1, 0, k, "u-") for u in wing.fires[k]]
for c, w_, k, S, u0, w, D_i, sd, num in UNITS:
    if c == "W": laundry(S, u0, w, D_i, k, num, 4)
    elif c == "L": lounge(S, u0, w, D_i, k, num)
    elif c == "S": dome(*S(u0 + PITCH / 2, 1.6), k, "stairs", True, 420, 7) if k < 2 else None
    elif c == "D": dome(*S(u0 + PITCH / 2, 3.4), k, "stairs", True, 380, 7); art(G_(S, u0 + 0.09, 3.6, "u+"), on(S, u0 + 0.6, 3.6, k), 0, L[k] + 1.2, 0.9, 0.7, num, -0.028)

# ==== The lobby: white tiles with a maroon border, the maroon wall with the name, a desk of pale wood.
WTILES, GROUT = "tileFloor#f0f0ea@0.05", "tileFloor#5a1a26@0.08"
def floorstrip(x0, y0, x1, y1, mat, up=0.004): m = on(E, (x0 + x1) / 2, (y0 + y1) / 2, 0); m.face([(x0, y0, L[0] + up), (x1, y0, L[0] + up), (x1, y1, L[0] + up), (x0, y1, L[0] + up)], mat, (0, 0, 1))
for a in ((-24.6, 24.0, -24.35, 32.4), (-24.6, 23.9, -16.2, 24.15), (-10.95, 24.2, -10.7, 36.1), (-21.2, 35.85, -10.95, 36.1)): floorstrip(*a, GROUT)
for i in range(5):
    for j in range(4):
        x, y = -21.8 + i * 2.4, 26.2 + j * 2.4
        if (i, j) != (0, 3): m = on(E, x, y, 0); m.face([(x - 0.34, y, L[0] + 0.005), (x, y - 0.34, L[0] + 0.005), (x + 0.34, y, L[0] + 0.005), (x, y + 0.34, L[0] + 0.005)], (GROUT, "tileFloor#1f8a89@0.05")[(i + j) % 2], (0, 0, 1))
DX, DY = -13.9, YW + 1.95
def frontdesk(m, w, d, hh):
    t = hh / 2; m.box((-w / 2, -d / 2 + 0.3, -t + 0.08), (w / 2, d / 2, t - 0.05), "planks#b98f5e@0.1", "z- z+"); m.box((-w / 2 - 0.05, -d / 2 + 0.25, t - 0.05), (w / 2 + 0.05, d / 2 + 0.05, t), MAROON); m.box((-w / 2 + 0.05, -d / 2 + 0.35, -t), (w / 2 - 0.05, d / 2 - 0.06, -t + 0.08), BLACK, "z- z+"); m.box((-w / 2, -d / 2, t - 0.36), (w / 2, 0.1, t - 0.32), "paint#e6dcc2@0.1")
    n = 18; [m.box((-w / 2 + w * (i + 0.5) / n - 0.03, d / 2, -t + 0.12), (-w / 2 + w * (i + 0.5) / n + 0.03, d / 2 + 0.03, t - 0.08), "planks#a57c4c@0.1", "y- z- z+") for i in range(n)]; [m.box((o * w / 2 - 0.03, -d / 2, -t), (o * w / 2 + 0.03, 0.1, t - 0.36), "planks#b98f5e@0.1", "z-") for o in (-1, 1)]
    lab.monitor(lab.Frame(0, 0, math.pi), m, 0.9, 0.05, t - 0.32, 0.1, on=True); m.box((0.3, 0.05, t), (0.62, 0.28, t + 0.02), PAPER, "z-"); m.tube((-0.2, 0.18, t), (-0.2, 0.18, t + 0.05), 0.05, "steel#c9b06a@0.1", 8); m.box((-1.4, 0.0, t), (-1.05, 0.3, t + 0.16), "paint#b5452f@0.1", "z-"); m.box((1.1, 0.0, t), (1.32, 0.2, t + 0.3), "paint#e9e4d6@0.1", "z-")
ob("frontdesk", E, DX, DY, 0, 3.6, 0.95, 1.12, frontdesk, 0, build="woodPost", force=True); mark(E, DX, DY, 3.6, 0.95, 0); oak_chair(E, DX - 0.4, DY - 0.9, 0, 0.3, "paint#2a2c2f@0.1", MAROON)
m = on(E, DX, YW + 0.6, 0); m.text("BUTLER", (DX + 0.1, YW + 0.085, L[0] + 1.62), 0.62, "paint#e9dfc4@0.1", 0.03, right=(-1, 0, 0), fit=3.0); m.box((-15.4, YW + 0.08, L[0] + 1.42), (-11.9, YW + 0.1, L[0] + 1.45), "paint#e9dfc4@0.1", "y-")
def keys(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "planks#6b4a2e@0.15", "y-"); [m.box((-w / 2 + 0.08 + i * 0.11, d / 2, hh / 2 - 0.16 - j * 0.15), (-w / 2 + 0.11 + i * 0.11, d / 2 + 0.012, hh / 2 - 0.06 - j * 0.15), "steel#c9b06a@0.1", "y-") for i in range(12) for j in range(4) if (i * 5 + j * 3) % 7 > 1]
ob("keys", E, -14.2, YW + 0.11, 0, 1.45, 0.06, 0.66, keys, 0, z=L[0] + 0.72, force=True, supports=wall_at(-14.2, YW, L[0] + 1.0))
for x in (-14.8, -12.6): kit.light((x, YW + 1.2, L[0] + 2.4), "#ffd9a0", 420, 6, "lobby")

# ==== The alcove: teal tiles, a white tiled floor, a long bench. The set `occupied` has made it the king's barber shop.
AC = (XA + AX) / 2, (AY0 + AY1) / 2; floorstrip(XA + 0.1, AY0 + 0.08, AX, AY1 - 0.08, WTILES, 0.006)
for i in range(1, 8): x = XA + 0.1 + i * 0.46; floorstrip(x - 0.01, AY0 + 0.08, x + 0.01, AY1 - 0.08, "tileFloor#a9b5b3@0.1", 0.008)
for i in range(1, 14): y = AY0 + i * 0.457; floorstrip(XA + 0.1, y - 0.01, AX, y + 0.01, "tileFloor#a9b5b3@0.1", 0.008)
G = lab.Frame(AX - 0.02, AC[1], math.pi / 2); m = on(E, AX - 0.5, AC[1], 0)  # its back wall: +v looks into the lobby
wallquad(m, G, -3.1, 3.1, L[0], L[0] + 2.42, "tileFloor#1f8a89@0.05", 0.0); [wallquad(m, G, -3.1, 3.1, L[0] + z, L[0] + z + 0.05, WTILES, 0.006) for z in (0.95, 2.1)]
for u in (-2.0, 0.0, 2.0):
    mirror(m, G, u - 0.55, u + 0.55, L[0] + 1.05, L[0] + 2.0); [G.box(m, (u + o * 0.64 - 0.03, 0.0, L[0] + 1.1), (u + o * 0.64 + 0.03, 0.06, L[0] + 1.95), "paint#fff3d8@0!1.0", "y-") for o in (-1, 1)]; G.box(m, (u - 0.6, 0.0, L[0] + 0.86), (u + 0.6, 0.24, L[0] + 0.9), "granite#e9e6dc@0.05", "y-")
    [m.tube(G(u + a, 0.12, L[0] + 0.9), G(u + a, 0.12, L[0] + 0.9 + q), 0.03, c, 6) for a, q, c in ((-0.45, 0.16, HUE[1]), (-0.36, 0.2, HUE[2]), (0.3, 0.12, "paint#eeeeea@0.1"), (0.42, 0.22, HUE[0]))]; kit.light(G(u, 0.9, L[0] + 2.0), "#fff0d6", 260, 5, SET)
def barberchair(m, w, d, hh):
    t = hh / 2; m.tube((0, 0, -t), (0, 0, -t + 0.05), 0.3, CHROME, 10); m.tube((0, 0, -t + 0.05), (0, 0, -t + 0.42), 0.07, CHROME, 7, caps=False); m.box((-0.27, -0.28, -t + 0.42), (0.27, 0.26, -t + 0.56), "canvas#6d1f2b@0.1"); m.quad((-0.27, 0.22, -t + 0.56), (0.27, 0.22, -t + 0.56), (0.25, 0.4, t - 0.18), (-0.25, 0.4, t - 0.18), "canvas#6d1f2b@0.1", (0, -1, 0.3)); m.quad((-0.27, 0.28, -t + 0.5), (0.27, 0.28, -t + 0.5), (0.25, 0.46, t - 0.18), (-0.25, 0.46, t - 0.18), CHROME, (0, 1, -0.3)); m.box((-0.13, 0.36, t - 0.18), (0.13, 0.47, t), "canvas#6d1f2b@0.1")
    [m.box((o * 0.31 - 0.04, -0.24, -t + 0.72), (o * 0.31 + 0.04, 0.24, -t + 0.77), CHROME) or m.box((o * 0.31 - 0.02, -0.02, -t + 0.5), (o * 0.31 + 0.02, 0.04, -t + 0.72), CHROME, "z- z+") for o in (-1, 1)]; m.box((-0.2, -0.56, -t + 0.14), (0.2, -0.3, -t + 0.18), CHROME); m.beam((0, -0.28, -t + 0.46), (0, -0.45, -t + 0.18), 0.04, 0.04, CHROME, caps=False)
def hairs(m, x, y, z, r, n, seed, mats=("paint#3a2a1c@0.4", "paint#6b4a2a@0.4", "paint#8d8a84@0.4", "paint#b98a4a@0.4", "paint#1c1a18@0.4")):
    q = random.Random(seed)
    for i in range(n): a, k_ = q.uniform(0, 6.28), r * math.sqrt(q.random()); u, v, t, l_ = x + k_ * math.cos(a), y + k_ * math.sin(a), q.uniform(0, 3), q.uniform(0.05, 0.11); m.face([(u, v, z), (u + l_ * math.cos(t), v + l_ * math.sin(t), z + 0.012), (u + l_ * math.cos(t + 0.5), v + l_ * math.sin(t + 0.5), z)], mats[(i + seed) % 5], (0, 0, 1))
m = on(E, *AC, 0)
for i, dy in enumerate((-2.0, 0.0, 2.0)): ob("barberchair", E, AX - 1.25, AC[1] + dy, 0, 0.72, 0.95, 1.25, barberchair, math.pi / 2 + (0.0, 0.5, -0.15)[i], SET, "metalSheet"); hairs(m, AX - 1.2, AC[1] + dy, L[0] + 0.012, 0.75, 26, i)
heap(m, -9.5, AY1 - 0.62, L[0], 0.42, 0.5, "paint#4a3524@0.6", 3, 9); hairs(m, -9.5, AY1 - 0.8, L[0] + 0.014, 0.9, 30, 7); m.beam((-9.95, AY1 - 0.45, L[0] + 0.05), (-9.8, AY1 - 0.12, L[0] + 1.45), 0.03, 0.03, MAPLE); m.box((-10.12, AY1 - 0.52, L[0] + 0.01), (-9.76, AY1 - 0.4, L[0] + 0.12), "canvas#b59b6a@0.4", "z-")  # what he has swept up in three days
def moustache(m, P, a, z, w, mat):
    """The one the king wears, turned up at the ends."""
    for o in (-1, 1): pts = [(0.0, 0.02), (0.18, 0.1), (0.34, 0.03), (0.5, 0.16), (0.42, -0.02), (0.22, -0.1), (0.0, -0.05)]; m.face([P(a + o * x * w, z + y * w) for x, y in pts], mat, P.out)
class Wallp:
    def __init__(self, G, d): self.G, self.d, self.out = G, d, G.way(0, 1)
    def __call__(self, a, z): return self.G(a, self.d, z)
def stock(m, w, d, hh):
    """The regulation moustache in five sizes and one colour, a peg for each man."""
    m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "planks#7a5230@0.2", "y-"); m.box((-w / 2 + 0.05, d / 2, -hh / 2 + 0.05), (w / 2 - 0.05, d / 2 + 0.004, hh / 2 - 0.05), "canvas#d8cbb2@0.2", "y-"); P = Wallp(lab.Frame(), d / 2 + 0.012)
    for i in range(9):
        for j in range(7): x, z = -w / 2 + 0.2 + i * (w - 0.4) / 8, -hh / 2 + 0.15 + j * (hh - 0.5) / 6; m.box((x - 0.006, d / 2, z + 0.03), (x + 0.006, d / 2 + 0.03, z + 0.045), "steel#c9b06a@0.1", "y-"); (i * 7 + j * 4) % 11 > 2 and moustache(m, P, x, z, 0.17 + 0.012 * j, "paint#17120e@0.3")
    m.text("BY ORDER OF THE KING", (0, d / 2 + 0.006, hh / 2 - 0.2), 0.1, "paint#7d2430@0.1", 0.004, right=(-1, 0, 0), fit=w - 0.5)
ob("moustaches", E, -8.4, AY0 + 0.12, 0, 2.6, 0.06, 1.5, stock, 0, SET, z=L[0] + 0.75, force=True, supports=wall_at(-8.4, AY0, L[0] + 1.4))
kit.light((-8.4, AY0 + 1.2, L[0] + 2.2), "#ffe2b0", 260, 5, SET)
def pole(m, w, d, hh):
    """The pole at the door, in the king's colours."""
    t = hh / 2; m.tube((0, 0, -t), (0, 0, -t + 0.12), 0.2, GOLD, 10); m.tube((0, 0, t - 0.22), (0, 0, t - 0.12), 0.15, GOLD, 10); m.lathe([(0.0, 0.0), (0.1, 0.06), (0.0, 0.2)], (0, 0, t - 0.14), GOLD, 8); n, r = 10, 0.11
    for i in range(n):
        for j in range(12): a, e = i * 6.2832 / n + j * 0.42, (i + 1) * 6.2832 / n + j * 0.42; z0, z1 = -t + 0.12 + j * (hh - 0.34) / 12, -t + 0.12 + (j + 1) * (hh - 0.34) / 12; m.quad((r * math.cos(a), r * math.sin(a), z0), (r * math.cos(e), r * math.sin(e), z0), (r * math.cos(e + 0.42), r * math.sin(e + 0.42), z1), (r * math.cos(a + 0.42), r * math.sin(a + 0.42), z1), ("paint#8e2030@0.1", "paint#efe6cf@0.1", "paint#d8b24a@0.1", "paint#efe6cf@0.1", "paint#8e2030@0.1")[i % 5], (math.cos((a + e) / 2 + 0.2), math.sin((a + e) / 2 + 0.2), 0))
ob("barberpole", E, XA - 0.55, AY0 + 0.0, 0, 0.42, 0.42, 1.9, pole, 0, SET, "metalSheet")
def waiting(m, w, d, hh):  # a bench of those who wait, their helmets keep the places
    t = hh / 2; m.box((-w / 2, -d / 2, t - 0.06), (w / 2, d / 2, t), "lumber#a5835c@0.35"); [m.box((x - 0.04, -d / 2 + 0.04, -t), (x + 0.04, d / 2 - 0.04, t - 0.06), "lumber#8f7048@0.4", "z- z+") for x in (-w / 2 + 0.3, 0, w / 2 - 0.3)]; [hat(m, (x, 0.0, t), x * 2) for x in (-1.4, -0.85, -0.3, 0.3, 1.3)]
ob("waiting", E, -12.2, 29.8, 0, 3.4, 0.42, 0.46, waiting, math.pi / 2, SET, "woodPost")
b_ = kit.panel(s.name("i.price"), "parapet", "woodDoor", (-11.7, 33.7, L[0] + 0.62), 2.2, 0, (0.7, 1.24, 0.5), 0, set=SET, health=40); m = b_.mesh(None, True)
for o in (-1, 1): m.quad((-0.35, o * 0.25, -0.62), (0.35, o * 0.25, -0.62), (0.35, 0.02 * o, 0.62), (-0.35, 0.02 * o, 0.62), "paint#20272a@0.2", (0, o, 0.4)); m.quad((-0.35, o * 0.235, -0.62), (0.35, o * 0.235, -0.62), (0.35, 0.005 * o, 0.62), (-0.35, 0.005 * o, 0.62), MAPLE, (0, -o, -0.4))
n_ = math.hypot(1.24, 0.23); up_ = (0, -0.23 / n_, 1.24 / n_)
for i, (word, hh_) in enumerate((("HAIR  FREE", 0.1), ("BEARD  FREE", 0.1), ("MOUSTACHE", 0.1), ("COMPULSORY", 0.1))): z = 0.36 - i * 0.2; y = 0.02 + 0.23 * (0.62 - z) / 1.24 + 0.006; b_.mesh(None, True).text(word, (0, y, z), hh_, "paint#e9e4d6@0.1", 0.003, right=(-1, 0, 0), up=up_, fit=0.56)

# ---- Where people sat before.
OR, TU = "canvas#8e2f3a@0.2", "canvas#2f7f86@0.2"
couch(E, -24.45, 28.9, 0, math.pi / 2, TU, 2.6); couch(E, -24.45, 25.6, 0, math.pi / 2, TU, 1.9); low_table(E, -23.1, 27.4, 0, 1.1, 0.6, math.pi / 2, 3); couch(E, -16.4, 36.0, 0, 0, OR, 2.6); couch(E, -12.9, 36.0, 0, 0, OR, 1.9); low_table(E, -15.0, 34.8, 0, 1.1, 0.6, 0, 5)
b.cork(-19.3, 17.75, L[0], (0, 1), 2.2, 1.1, 77); vend(E, -17.2, 17.72, 0, "v+", "paint#1f4f7a@0.2", 3); tree(E, -22.0, 23.2, 0, 1.7, 9); poster_on(E, XW - 0.09, 20.6, "u-", 0, 31, 1.6, 1.0, 1.2); poster_on(E, -7.6, AY1 + 0.09, "v+", 0, 33, 1.4, 1.0, 1.2); poster_on(E, -8.3, AY0 - 0.09, "v-", 0, 36, 1.4, 0.9, 1.3)
for x, y in ((-22.6, 21.0), (-22.8, 29.8), (-18.3, 29.8), (-18.3, 34.9), (-12.9, 34.9), (-12.9, 28.0), (-8.4, 24.9), (-18.4, 21.0)): dome(x, y, 0, "lobby", True, 520, 8)
kitbag(E, -23.4, 30.9, 0, 0.3, 1); pikes(E, -20.4, 36.63, 0, "v-", 4)
# ---- The office.
desk(E, -14.6, 18.4, 0, math.pi, "home", 5); oak_chair(E, -14.6, 19.3, 0, 0.1); desk(E, -12.2, 18.4, 0, math.pi, "packed", 6); cabinet(E, -15.2, 21.4, 0, "u+", 1.4, 0.45, 1.9, "paint#8a8d8e@0.2", 4); rack(E, -10.5, 20.4, 0, "u-", 1.6, 0.4, 2.0, 4, "boxes"); [carton(on(E, -13, 21, 0), E, x, y, L[0], turn=t) for x, y, t in ((-13.4, 21.2, 0.2), (-13.0, 20.6, -0.3))]; dome(-12.9, 20.4, 0, "rooms", True, 380, 6); poster_on(E, -13.4, 17.72, "v+", 0, 34, 0.8, 0.6, 1.5); b.cork(XW + 0.09, 19.0, L[0], (1, 0), 1.6, 1.1, 73); poster_on(E, -12.0, YW - 0.09, "v-", 0, 37, 0.6, 0.8, 1.35); cabinet(E, -11.3, 18.05, 0, "v+", 0.95, 0.42, 1.3, "paint#6f7a66@0.2", 7); rug(on(E, -13, 20.4, 0), E, -13.2, 19.7, L[0], 2.6, 1.6, "canvas#5a1a26@0.3", "canvas#c9b98f@0.3")

# ==== Level 2: games, a study room, a corner with the television, pool under a green lamp.
pool(E, -18.4, 29.8, 1, 0.0, 2); pingpong(E, -13.0, 30.6, 1, math.pi / 2); couch(E, -24.45, 29.6, 1, math.pi / 2, TU, 2.6); board(E, -23.2, 22.6, 1, 1.6, 0.85, 4, math.pi / 2, 61); board(E, -18.6, 20.4, 1, 1.6, 0.85, 4, 0, 62, "packed"); kitchenette(E, -18.6, 17.72, 1, "v+", 3.0)
board(E, -13.6, 21.0, 1, 1.8, 0.9, 4, 0, 63, "packed"); board(E, -12.2, 18.8, 1, 1.4, 0.8, 2, 0, 64); rack(E, -10.35, 19.6, 1, "u-", 2.4, 0.35, 2.0, 5, "books"); b.cork(-14.2, YW - 0.09, L[1], (0, -1), 1.7, 1.1, 71)
couch(E, -8.3, 27.4, 1, math.pi, OR, 2.6); low_table(E, -8.3, 28.9, 1, 1.1, 0.6, 0, 8); poster_on(E, -13.0, YW + 0.09, "v+", 1, 41, 1.3, 0.9, 1.25); poster_on(E, -22.0, 26.69, "v+", 1, 42, 0.7, 1.0, 1.2); tree(E, -20.4, 36.0, 1, 1.4, 4); couch(E, -14.6, 36.0, 1, 0, OR, 2.6); rug(on(E, -8.3, 29.4, 1), E, -8.3, 29.0, L[1], 3.2, 2.4, "canvas#3f5f66@0.2", "canvas#d8cbb2@0.2")
for i, (x, y) in enumerate(((-22.8, 22.4), (-18.4, 21.0), (-22.8, 30.6), (-18.4, 29.8), (-13.0, 30.6), (-13.0, 20.6), (-8.4, 24.6), (-8.4, 30.6), (-15.6, 35.0))): dome(x, y, 1, "level2", i not in (1, 7), 430, 7.5)

# ==== Level 3: camp beds of the regiment, a stove, washing on a line.
cots(E, -19.6, 28.3, 6, 1, 2, 1.35, 2.7, math.pi / 2, 1); cots(E, -18.4, 35.4, 2, 1, 2, 2.6, 2.7, 0.0, 6); cots(E, -19.8, 20.0, 3, 1, 2, 1.35, 2.7, math.pi / 2, 4); cots(E, -14.6, 19.0, 3, 1, 2, 1.35, 2.7, math.pi / 2, 9)
def stove(m, w, d, hh): t = hh / 2; m.tube((0, 0, -t + 0.12), (0, 0, t - 0.1), 0.26, IRON, 10); m.tube((0, 0, t - 0.1), (0, 0, t - 0.06), 0.3, IRON, 10); [m.beam((0.22 * math.cos(a), 0.22 * math.sin(a), -t), (0.18 * math.cos(a), 0.18 * math.sin(a), -t + 0.14), 0.04, 0.04, IRON) for a in (0.5, 2.6, 4.7)]; m.upright([(-0.1, -t + 0.25), (0.1, -t + 0.25), (0.1, -t + 0.45), (-0.1, -t + 0.45)], -0.262, "paint#ff7a24@0!1.4", -1); m.tube((0, 0.12, t - 0.06), (0, 0.12, t + 1.5), 0.06, IRON, 6, caps=False); m.lathe([(0.12, 0), (0.14, 0.1), (0.05, 0.16)], (0.05, -0.08, t - 0.06), "steel#8f8a78@0.3", 7)
if ob("stove", E, -15.0, 31.9, 2, 0.62, 0.62, 0.95, stove, 0, SET, "metalSheet"): kit.light((-15.0, 31.0, L[2] + 0.7), "#ff8a3a", 420, 7, SET)
p = kit.panel(s.name("i.line"), "rail", "railing", (-15.6, 34.0, L[2] + 1.95), 0, 0, (9.0, 0.8, 0.05), 2, set=SET, supports="col.2.-15.6.33.0", surface="cloth", health=40); m = p.mesh(None, True); m.beam((-5.0, 0, 0.4), (5.0, 0, 0.4), 0.012, 0.012, "canvas#b59b6a@0.4", caps=False); q = random.Random(8)
for i in range(10): x, w, e, c = -4.2 + i * 0.92, q.uniform(0.35, 0.6), q.uniform(0.45, 0.8), q.choice((FIELD, FIELD, KHAKI, "canvas#d9d4c6@0.15", WOOL)); [m.face([(x - w / 2, 0.01 * o, 0.4), (x + w / 2, 0.01 * o, 0.4), (x + w / 2 - 0.02, 0.01 * o, 0.4 - e), (x - w / 2 + 0.02, 0.01 * o, 0.4 - e)], c, (0, o, 0)) for o in (1, -1)]
kitbag(E, -23.4, 25.4, 2, 0.2, 1); kitbag(E, -12.0, 31.8, 2, 0.5, 2); pikes(E, -13.2, YW + 0.09, 2, "v+", 4); shield_on(E, -16.2, 26.69, "v+", 2, 1.7, 0.42); shield_on(E, -15.1, 26.69, "v+", 2, 1.7, 0.42)
couch(E, -24.45, 29.6, 2, math.pi / 2, TU, 2.6); board(E, -23.2, 21.6, 2, 1.6, 0.85, 4, math.pi / 2, 81, "bare"); couch(E, -8.3, 27.4, 2, math.pi, OR, 2.6); board(E, -8.4, 30.8, 2, 1.4, 0.8, 4, 0, 82, "packed"); poster_on(E, -8.0, 26.51, "v-", 2, 44, 1.2, 0.9, 1.2); poster_on(E, XW - 0.09, 22.6, "u-", 2, 45, 0.8, 1.1, 1.2)
for i, (x, y, on_) in enumerate(((-22.9, 22.4, 1), (-18.2, 21.6, 0), (-22.8, 30.6, 1), (-17.0, 30.4, 1), (-12.9, 34.8, 1), (-13.0, 20.6, 0), (-8.4, 24.6, 1), (-8.4, 30.6, 1))): dome(x, y, 2, "level3", bool(on_), 400, 7.5)
for k in range(3): exit_sign(E, -8.0, 22.3, k, "v+")
