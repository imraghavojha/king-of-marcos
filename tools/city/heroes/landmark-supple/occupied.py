# Set `occupied`: the army's surgeons, its brewer and its falconer. Runs inside model.py after dress.py.
# Nothing here carries a permanent part of the building, and every room still makes sense without it.
import heraldry as her  # noqa: E402
SET = "occupied"; COPPER, COPPER2 = "steel#b8703f@0.25", "steel#8f5230@0.35"; CLOTH, STEEL_ = "canvas#d8d2c2@0.25", "steel#aeb4b6@0.12"; LEATHER = "canvas#5d3f28@0.3"
def own(name, F, u, v, w, d, high, k, turn=0.0, build="woodDoor", kind="parapet", z=0.0): G = G_(F, u, v, turn); return solid(G, name, w, d, high, k, build, kind, z, set_=SET)
def lamp_(p, color, candela, radius, **more): kit.light(p, color, candela, radius, SET, **more)
def flag(name, at, wide, tall, yaw, supports, k, seed):  # the kit's banner with fewer folds, for hanging indoors
    x, y, z = at; p = kit.panel(name, "rail", "railing", (x, y, z - tall / 2), yaw, 0, (wide, tall, 0.05), k, set=SET, supports=supports, surface="cloth", health=50); m = p.mesh((x, y, z)); m.beam((-wide / 2 - 0.1, 0.02, 0.03), (wide / 2 + 0.1, 0.02, 0.03), 0.05, 0.05, IRON); her.banner(m, (0, 0.05, 0), wide, tall, (1, 0, 0), (0, 1, 0), rows=4, seed=seed); return p
def cask(m, x, y, z, r=0.3, high=0.8):
    m.lathe([(r * 0.82, 0), (r, high * 0.35), (r, high * 0.65), (r * 0.82, high), (0, high - 0.02)], (x, y, z), "planks#7d5a36@0.3", 9)
    for a in (0.18, 0.76): m.lathe([(r * 0.95, 0), (r * 0.98, 0.05)], (x, y, z + high * a), IRON, 9)
def crate_(name, F, u, v, k, turn=0.0, w=0.9, d=0.6, high=0.6, z=0.0): m = own(name, F, u, v, w, d, high, k, turn, "woodFloor", z=z); m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, high), "planks#8f7148@0.35", "z-"); [m.upright([(-w / 2, a), (w / 2, a), (w / 2, a + 0.09), (-w / 2, a + 0.09)], o * (d / 2 + 0.006), "planks#6f5434@0.35", o) for a in (0.02, high - 0.11) for o in (1, -1)]; return m

# ---- LEVEL 3, the surgeons. A teaching laboratory by the car park, white-blue light.
k = 2; tx, ty = 17.6, -17.85
m = own("operating table", E, tx, ty, 2.05, 0.72, 0.92, k, 0.0, "steelColumn")
m.box((-0.2, -0.16, 0.06), (0.2, 0.16, 0.8), STEEL_, "z- z+"); m.box((-0.45, -0.3, 0), (0.45, 0.3, 0.06), IRON, "z-"); m.box((-1.02, -0.34, 0.8), (1.02, 0.34, 0.86), STEEL_); m.box((-0.98, -0.31, 0.86), (0.98, 0.31, 0.92), "canvas#38424a@0.2", "z-"); m.box((-0.95, -0.26, 0.92), (-0.58, 0.26, 1.0), CLOTH, "z-")
m.face([(-0.3, -0.36, 0.925), (0.99, -0.36, 0.925), (0.99, 0.36, 0.925), (-0.3, 0.36, 0.925)], CLOTH, (0, 0, 1)); [m.face([(-0.3, o * 0.36, 0.925), (0.99, o * 0.36, 0.925), (0.94, o * 0.38, 0.5), (0.35, o * 0.38, 0.42), (-0.22, o * 0.38, 0.56)], CLOTH, (0, o, 0)) for o in (-1, 1)]
for x in (-0.05, 0.6): m.box((x - 0.035, -0.37, 0.93), (x + 0.035, 0.37, 0.945), LEATHER, "z-"); m.box((x - 0.05, 0.365, 0.6), (x + 0.05, 0.385, 0.68), BRASS, "y-")
m = own("lamp stand", E, tx + 0.35, ty - 0.85, 0.5, 0.5, 2.1, k, 0.0, "steelColumn", "column")  # a dish of light on an arm over the table
m.box((-0.25, -0.25, 0), (0.25, 0.25, 0.06), IRON, "z-"); m.tube((0, 0, 0.06), (0, 0, 2.15), 0.025, CHROME, 6); m.beam((0, 0, 2.12), (-0.3, 0.8, 2.25), 0.035, 0.035, CHROME); m.lathe([(0.34, 0), (0.3, 0.09), (0.08, 0.2), (0, 0.2)], (-0.3, 0.82, 2.05), "paint#dfe3e2@0.1", 12); m.face([(-0.3 + 0.32 * math.cos(a * math.pi / 6), 0.82 + 0.32 * math.sin(a * math.pi / 6), 2.052) for a in range(12)], "paint#e6f3ff@0!1", (0, 0, -1))
lamp_((tx, ty, L[k] + 1.95), "#d3e8ff", 3600, 9); lamp_((15.2, -13.4, L[k] + 2.7), "#cfe4ff", 1300, 8); lamp_((20.2, -13.0, L[k] + 2.7), "#cfe4ff", 1100, 8)
# The tray: saws, clamps, a roll of bandage, and three jars of leeches.
m = own("instrument table", E, tx - 0.2, ty + 1.0, 1.1, 0.5, 0.9, k, 0.0, "steelColumn"); m.box((-0.55, -0.25, 0.82), (0.55, 0.25, 0.85), STEEL_); m.box((-0.52, -0.22, 0.3), (0.52, 0.22, 0.32), STEEL_); [m.tube((x, y, 0), (x, y, 0.82), 0.016, CHROME, 4, caps=False) for x in (-0.5, 0.5) for y in (-0.2, 0.2)]
m.face([(-0.5, -0.21, 0.853), (0.08, -0.21, 0.853), (0.08, 0.21, 0.853), (-0.5, 0.21, 0.853)], CLOTH, (0, 0, 1))
for i in range(6): x = -0.44 + i * 0.085; m.beam((x, -0.15, 0.86), (x + 0.01, 0.02, 0.86), 0.016, 0.01, (LEATHER, IRON)[i % 2], caps=False); m.face([(x - 0.012, 0.02, 0.862), (x + 0.02 + (i % 3) * 0.012, 0.03, 0.862), (x + 0.012, 0.17, 0.862), (x, 0.17, 0.862)], STEEL_, (0, 0, 1))
def leeches(m, x, y, z, r=0.085, high=0.26, seed=0):
    ring = [(x + r * math.cos(a * math.pi / 4), y + r * math.sin(a * math.pi / 4)) for a in range(8)]
    for a, c_ in zip(ring, ring[1:] + ring[:1]): n = (a[0] + c_[0] - 2 * x, a[1] + c_[1] - 2 * y, 0); m.quad((*a, z), (*c_, z), (*c_, z + high * 0.8), (*a, z + high * 0.8), "paint#7fae9c@0!0.25", n); m.quad((*a, z + high * 0.8), (*c_, z + high * 0.8), (*c_, z + high), (*a, z + high), CLOTH, n)
    m.face([(*q, z + high) for q in ring], CLOTH, (0, 0, 1))
    for i in range(7):  # black bodies against the glass, all round
        a = i * 0.9 + seed; h0 = z + 0.03 + (i * 5 % 7) * 0.022; t = (-math.sin(a), math.cos(a)); c_ = (x + (r + 0.003) * math.cos(a), y + (r + 0.003) * math.sin(a)); m.face([(c_[0] - t[0] * 0.012, c_[1] - t[1] * 0.012, h0), (c_[0] + t[0] * 0.01, c_[1] + t[1] * 0.01, h0 + 0.01), (c_[0] + t[0] * 0.018, c_[1] + t[1] * 0.018, h0 + 0.06), (c_[0] + t[0] * 0.002, c_[1] + t[1] * 0.002, h0 + 0.07)], "paint#17120f@0", (math.cos(a), math.sin(a), 0))
for i, x in enumerate((0.2, 0.42)): leeches(m, x, 0.05 - i * 0.08, 0.85, seed=i)
# Folding screens of sailcloth, cots, a bucket: cover, and somewhere to lie.
for i, (u, v, t) in enumerate(((15.2, -16.3, 0.5), (20.3, -16.4, -0.45))):
    for j in (-1, 1):
        G = G_(E, u, v, t); H_ = G_(G, j * 0.56, 0.1, -j * 0.35); m = solid(H_, "cloth screen", 1.1, 0.06, 1.75, k, "woodPost", "parapet", set_=SET); m.box((-0.52, -0.01, 0.15), (0.52, 0.01, 1.68), CLOTH, "z- z+ x- x+"); [m.box((x - 0.025, -0.025, 0), (x + 0.025, 0.025, 1.75), PINE, "z-") for x in (-0.53, 0.53)]; m.box((-0.53, -0.02, 1.68), (0.53, 0.02, 1.73), PINE, "x- x+")
for i, (u, v, t) in enumerate(((20.75, -18.0, R9), (15.3, -12.4, 0.0))):
    G = G_(E, u, v, t)
    if not free(rect(G, -1.0, -0.4, 1.0, 0.4), k, 0.9): continue
    m = solid(G, "cot bench", 1.95, 0.72, 0.48, k, "woodPost", set_=SET); take(rect(G, -1.0, -0.4, 1.0, 0.4), k); m.box((-0.95, -0.34, 0.36), (0.95, 0.34, 0.42), "canvas#6b7351@0.3"); [m.beam((x, -0.34, 0), (x, 0.34, 0.38), 0.05, 0.05, PINE, up=(1, 0, 0)) or m.beam((x, 0.34, 0), (x, -0.34, 0.38), 0.05, 0.05, PINE, up=(1, 0, 0)) for x in (-0.75, 0.75)]; m.box((-0.92, -0.28, 0.42), (-0.55, 0.28, 0.5), CLOTH, "z-"); m.box((-0.3, -0.35, 0.42), (0.93, 0.35, 0.46), ("canvas#7a3b32@0.3", "canvas#42536a@0.3")[i], "z-")
m = own("slop bucket", E, tx + 1.35, ty + 0.55, 0.34, 0.34, 0.36, k, 0, "metalSheet"); m.lathe([(0.12, 0), (0.16, 0.34), (0.145, 0.34), (0.135, 0.24), (0, 0.24)], (0, 0, 0), "steel#7f8688@0.4", 9); m.face([(0.05, -0.15, 0.35), (0.17, 0.02, 0.36), (0.19, 0.05, 0.12), (0.1, -0.13, 0.1)], "canvas#b89a88@0.4", (1, -0.6, 0.2))
kit.place("Occupation: set `occupied`", "The surgeons' table", (tx + 0.2, ty + 1.9, L[k]), "teaching lab by the car park, white-blue lamp, leeches; screens and cots give low cover")

# ---- LEVEL 2, the brewer. The one thing nobody else has: a copper still over a ring of gas flames, beside the lobby.
k = 1; sx, sy = 3.75, -4.1
m = own("copper still", E, sx, sy, 1.35, 1.35, 2.75, k, 0.0, "metalSheet"); z = 0.62
for i in range(3): a = i * 2 * math.pi / 3 + 0.5; m.beam((0.62 * math.cos(a), 0.62 * math.sin(a), 0), (0.48 * math.cos(a), 0.48 * math.sin(a), z + 0.12), 0.06, 0.06, IRON, caps=False)
m.lathe([(0.56, z - 0.03), (0.6, z), (0.6, z + 0.05), (0.5, z + 0.05)], (0, 0, 0), IRON, 16)
m.lathe([(0.3, z), (0.55, z + 0.08), (0.62, z + 0.3), (0.62, z + 0.75), (0.5, z + 1.0), (0.24, z + 1.13), (0.2, z + 1.24), (0.34, z + 1.42), (0.33, z + 1.6), (0.17, z + 1.78), (0.1, z + 1.86)], (0, 0, 0), COPPER, 16); m.lathe([(0.63, z + 0.5), (0.64, z + 0.56)], (0, 0, 0), COPPER2, 16); m.lathe([(0.26, z + 1.1), (0.27, z + 1.16)], (0, 0, 0), BRASS, 12)
for i in range(16): a = i * math.pi / 8 + 0.1; m.box((0.625 * math.cos(a) - 0.014, 0.625 * math.sin(a) - 0.014, z + 0.515), (0.625 * math.cos(a) + 0.014, 0.625 * math.sin(a) + 0.014, z + 0.545), BRASS, "z-") if i % 2 == 0 else None
neck = [(0, 0, z + 1.84), (0, 0.1, z + 2.03), (0, 0.45, z + 2.02), (0, 1.0, z + 1.6), (0, 1.55, z + 1.12)]; [m.tube(a, e_, 0.1 - i * 0.013, COPPER, 8, 0.087 - i * 0.013, caps=False) for i, (a, e_) in enumerate(zip(neck, neck[1:]))]
m.face([(0.09 * math.cos(a * math.pi / 4) * 1.0, -0.628, z + 0.42 + 0.09 * math.sin(a * math.pi / 4)) for a in range(8)], "paint#ece6d2@0.05", (0, -1, 0)); m.beam((0, -0.632, z + 0.42), (0.05, -0.632, z + 0.47), 0.012, 0.004, "paint#a3292b@0", caps=False)
m.lathe([(0.34, 0.2), (0.36, 0.24), (0.3, 0.24)], (0, 0, 0), IRON, 14); m.tube((0.34, 0, 0.21), (1.0, 0, 0.21), 0.022, "paint#c98f2c@0.2", 5); m.tube((1.0, 0, 0.21), (2.4, 0.2, 0.06), 0.02, "paint#7a4a24@0.2", 5)
for i in range(12):  # blue flames, orange at the tips
    a = i * math.pi / 6; x, y = 0.33 * math.cos(a), 0.33 * math.sin(a); r = (math.cos(a), math.sin(a)); t = (-r[1] * 0.045, r[0] * 0.045); hi = 0.3 + 0.05 * (i % 3)
    for o in (1, -1): m.face([(x - t[0], y - t[1], 0.24), (x + t[0], y + t[1], 0.24), (x + t[0] * 0.5, y + t[1] * 0.5, 0.24 + hi * 0.7), (x - t[0] * 0.5, y - t[1] * 0.5, 0.24 + hi * 0.7)], "paint#4f9dff@0!1", (o * r[0], o * r[1], 0)); m.face([(x - t[0] * 0.5, y - t[1] * 0.5, 0.24 + hi * 0.7), (x + t[0] * 0.5, y + t[1] * 0.5, 0.24 + hi * 0.7), (x, y, 0.27 + hi)], "paint#ffb25a@0!1", (o * r[0], o * r[1], 0))
m = own("worm tub", E, sx, sy + 1.85, 1.0, 1.0, 1.35, k); m.lathe([(0.46, 0), (0.5, 1.35), (0.45, 1.35), (0.45, 1.22), (0, 1.22)], (0, 0, 0), "planks#7d5a36@0.3", 14); [m.lathe([(0.47 + a * 0.03, 0), (0.475 + a * 0.03, 0.06)], (0, 0, a * 1.3), IRON, 14) for a in (0.1, 0.8)]; m.face([(0.44 * math.cos(a * math.pi / 6), 0.44 * math.sin(a * math.pi / 6), 1.24) for a in range(12)], "paint#3f5a5e@0", (0, 0, 1))
m.tube((0.44, -0.1, 0.42), (0.72, -0.12, 0.36), 0.025, COPPER, 6); m.lathe([(0.17, 0), (0.18, 0.18), (0.05, 0.3), (0.05, 0.34)], (0.74, -0.12, 0), "paint#9fb9a6@0.05", 9)
for i, (u, v, z_) in enumerate(((2.3, -6.9, 0), (3.0, -7.0, 0), (5.0, -1.0, 0))):
    if z_ == 0 and not free(rect(G_(E, u, v), -0.32, -0.32, 0.32, 0.32), k, 0.75): continue
    cask(own("cask rack", E, u, v, 0.62, 0.62, 0.8, k, z=z_), 0, 0, 0)
m = own("malt sacks", E, 2.35, -2.6, 0.9, 1.1, 0.62, k, 0, "concrete"); [m.box((x - 0.4, y - 0.24, z_), (x + 0.4, y + 0.24, z_ + 0.24), c_, "z-") for x, y, z_, c_ in ((0, -0.28, 0, "canvas#b59a68@0.35"), (0.03, 0.26, 0, "canvas#a98d5c@0.35"), (-0.02, 0.0, 0.24, "canvas#bda474@0.35"))]
m = own("bottle counter", E, 6.1, -6.0, 1.7, 0.6, 0.85, k, 0.0); m.box((-0.85, -0.3, 0.78), (0.85, 0.3, 0.85), PINE); [m.beam((x, o * 0.25, 0), (x, -o * 0.25, 0.78), 0.06, 0.04, PINE, up=(1, 0, 0)) for x in (-0.7, 0.7) for o in (1, -1)]; [m.lathe([(0.04, 0), (0.04, 0.17), (0.015, 0.23), (0.015, 0.29)], (-0.7 + i * 0.18, (i % 3 - 1) * 0.13, 0.85), ("paint#6b3d1c@0.05", "paint#3f5f3a@0.05")[i % 2], 5) for i in range(8)]
lamp_((sx, sy - 0.75, L[k] + 0.75), "#ff8a3a", 2400, 9, flicker=0.35); lamp_((sx + 0.75, sy, L[k] + 0.4), "#5fa8ff", 500, 4, flicker=0.2); lamp_((5.6, -5.0, L[k] + 2.6), "#ff9a4a", 1500, 10)
kit.place("Occupation: set `occupied`", "The still", (5.3, -4.4, L[k]), "copper still over blue gas flames, forge-orange light through the door to the lobby; level 2, core room next to it")

# ---- LEVEL 4, the falconer, who keeps birds in the insect room.
k = 3; PER = {"a": ("paint#5b4632@0.2", "paint#d9cdb2@0.2"), "b": ("paint#4a5560@0.2", "paint#d5d2c6@0.2"), "c": ("paint#7d5a3a@0.2", "paint#e2d6ba@0.2")}
def falcon(m, x, y, z, size, turn, which, hood_=True):
    bird(m, x, y, z, size, turn, PER[which], 0.04)
    if hood_: q = In(m, lab.Frame(x, y, turn), z); hd = (0, 0.36 * size, 0.04 + 0.66 * size); q.lathe([(0.135 * size, -0.06 * size), (0.14 * size, 0.06 * size), (0, 0.17 * size)], hd, "canvas#7a2f26@0.2", 6); q.beam((hd[0], hd[1], hd[2] + 0.16 * size), (hd[0], hd[1], hd[2] + 0.3 * size), 0.03 * size, 0.03 * size, BRASS)
for i, (u, v, t) in enumerate(((-3.1, -20.6, 0.4), (-7.9, -17.9, 2.6), (-3.4, -17.6, 1.8))):
    G = G_(E, u, v, t)
    if not free(rect(G, -0.45, -0.35, 0.45, 0.35), k, 0.8): print("no room for perch", i); continue
    take(rect(G, -0.45, -0.35, 0.45, 0.35), k); m = solid(G, "perch stand", 0.9, 0.5, 1.15, k, "woodPost", set_=SET); m.box((-0.3, -0.24, 0), (0.3, 0.24, 0.05), OAK, "z-"); m.box((-0.03, -0.03, 0.05), (0.03, 0.03, 1.1), OAK, "z- z+"); m.tube((-0.42, 0, 1.12), (0.42, 0, 1.12), 0.035, OAK, 6); m.tube((-0.2, 0, 1.12), (0.2, 0, 1.12), 0.045, "canvas#5f7a4a@0.3", 6); falcon(m, 0, -0.05, 1.12, 0.42, 0, "abc"[i], i != 1); m.beam((0.05, 0, 1.1), (0.28, 0.06, 0.62), 0.012, 0.005, LEATHER, caps=False)
    [m.face([(x, y, 0.053), (x + 0.07, y + 0.03, 0.053), (x + 0.02, y + 0.1, 0.053)], "paint#e6e4da@0.05", (0, 0, 1)) for x, y in ((-0.2, 0.05), (0.08, -0.18), (0.12, 0.08))]
G = G_(E, -6.9, -21.0, 0.0)  # the frame on which a falconer's boy carries three birds at once
m = solid(G, "cadge stand", 1.3, 0.7, 0.75, k, "woodPost", set_=SET) if free(rect(G, -0.65, -0.35, 0.65, 0.35), k, 0.7) else None
if m: take(rect(G, -0.65, -0.35, 0.65, 0.35), k); [m.beam((-0.62, y, 0.7), (0.62, y, 0.7), 0.07, 0.07, OAK) for y in (-0.3, 0.3)]; [m.beam((x, -0.3, 0.7), (x, 0.3, 0.7), 0.06, 0.06, OAK) for x in (-0.6, 0.6)]; [m.box((x - 0.03, y - 0.03, 0), (x + 0.03, y + 0.03, 0.67), OAK, "z- z+") for x in (-0.55, 0.55) for y in (-0.3, 0.3)]; [falcon(m, x, -0.32, 0.74, 0.34, 0.2, w) for x, w in ((-0.35, "c"), (0.25, "b"))]
for i, (u, v) in enumerate(((-4.4, -12.2), (-3.3, -12.5))):  # travelling cages, one with its door open
    G = G_(E, u, v, 0.2 * i)
    if not free(rect(G, -0.45, -0.4, 0.45, 0.4), k, 0.75): continue
    m = solid(G, "bird crate", 0.8, 0.7, 0.85, k, "woodPost", set_=SET); m.box((-0.4, -0.35, 0), (0.4, 0.35, 0.1), PINE, "z-"); m.box((-0.4, -0.35, 0.79), (0.4, 0.35, 0.85), PINE); [m.beam((x, y, 0.1), (x, y, 0.79), 0.02, 0.02, PINE, caps=False) for x in (-0.38, -0.13, 0.13, 0.38) for y in (-0.33, 0.33)]
lamp_((-5.4, -18.4, L[k] + 2.2), "#ffb066", 1500, 9, flicker=0.15); lamp_((-5.6, -13.4, L[k] + 2.2), "#ffb066", 700, 7, flicker=0.15)
kit.place("Occupation: set `occupied`", "The falconer's perches", (-5.4, -20.6, L[k]), "insect room on level 4, three perches and a cadge")

# ---- The guard: colours in the lobby and at the porch, sacks at the car park door.
flag("lobby.flag", (-6.3, -6.0, L[2] - 0.12), 1.5, 1.6, R9, ",".join(q.name for q in kit.panels if q.name.startswith("f2.") and math.dist(q.center[:2], (-6.6, -6.0)) < 3.0), 1, 3)
for y in (-11.3, -0.9): her.standard(kit, s, (-13.6, y, CZ), 4.2, SET, ground=True)
her.sandbags(s, 26.2, -36.9, land(26.2, -36.9), R9, 2.6, 3); her.sandbags(s, -13.4, -3.0, CZ, R9, 2.4, 3)
lamp_((-3.4, -6.1, L[1] + 2.4), "#ff9a4a", 1200, 9, flicker=0.2)
kit.place("Occupation: set `occupied`", "Post before the porch", (-14.6, -6.0, CZ), "sandbags and two standards"); kit.place("Occupation: set `occupied`", "Post at the car park door", (27.6, -36.0, land(27.6, -36.0)), "sandbags")
