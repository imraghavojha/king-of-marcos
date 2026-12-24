# Rooms, furniture, lamps, signs. Runs inside model.py after the walls between rooms.
TEAL, STEEL_, SHEET, GREEN_ = "paint#3f8f84@0.08", "steel#b4b9ba@0.1", "canvas#e9ebe6@0.08", "canvas#7fb0a6@0.1"
CLOTHS = ("canvas#7fb0a6@0.1", "canvas#8fa9c4@0.1", "canvas#c9b27a@0.1", "canvas#b98a86@0.1")
def G_(x, y, turn=0.0): return lab.Frame(x, y, turn)
def fix(name, x, y, k, w, d, hh, turn=0.0, build="woodPost", z=None, **more):
    """A thing with a body of its own: returns its mesh, drawn from the floor in its own axes. Its front is -y."""
    zz = LV[k] if z is None else z; p = kit.panel(name, "parapet", build, (x, y, zz + hh / 2), turn, 0, (w, hh, d), k, **more); return p.mesh((x, y, zz), True)
def light(u0, u1, v, k, circuit, candela=900, radius=8, **more): bulbs(O, u0, u1, v, k, circuit, candela, radius, **more)
def light2(v0, v1, u, k, circuit, candela=900, radius=8): bulbs(lab.Frame(0, 0, q90), v0, v1, -u, k, circuit, candela, radius)

# ---- Pieces.
def bed(name, x, y, k, turn=0.0, cover=0, set_=None, z=None, tilt=0.35, sheet=True):
    """A hospital bed, its head at +y: steel frame on wheels, side rails, a raised back, a blanket somebody threw off."""
    m = fix(f"bed.{name}", x, y, k, 0.95, 2.1, 0.95, turn, "steelColumn", z, set=set_); m.box((-0.44, -1.0, 0.42), (0.44, 1.0, 0.5), "paint#cfd3d0@0.1"); m.box((-0.42, -0.98, 0.5), (0.42, 0.3, 0.64), SHEET, "z-"); a = tilt
    m.quad((-0.42, 0.3, 0.64), (0.42, 0.3, 0.64), (0.42, 0.95, 0.64 + a), (-0.42, 0.95, 0.64 + a), SHEET, (0, -0.4, 1)); [m.face([(sx * 0.42, 0.3, 0.5), (sx * 0.42, 0.95, 0.5), (sx * 0.42, 0.95, 0.64 + a), (sx * 0.42, 0.3, 0.64)], SHEET, (sx, 0, 0)) for sx in (-1, 1)]; m.quad((-0.42, 0.95, 0.5), (0.42, 0.95, 0.5), (0.42, 0.95, 0.64 + a), (-0.42, 0.95, 0.64 + a), SHEET, (0, 1, 0))
    for y0, hh in ((-1.02, 0.85), (1.0, 1.05)): m.box((-0.45, y0 - 0.02, 0.36), (0.45, y0 + 0.02, hh), "planks#b89a72@0.08", "z-")
    for sx in (-1, 1):
        m.beam((sx * 0.47, -0.45, 0.78), (sx * 0.47, 0.35, 0.78), 0.025, 0.025, STEEL_, caps=False); [m.beam((sx * 0.47, yy, 0.45), (sx * 0.47, yy, 0.78), 0.02, 0.02, STEEL_, up=(0, 1, 0), caps=False) for yy in (-0.45, -0.05, 0.35)]
        for yy in (-0.85, 0.85): m.beam((sx * 0.36, yy, 0.12), (sx * 0.36, yy, 0.42), 0.05, 0.05, STEEL_, up=(0, 1, 0), caps=False); m.box((sx * 0.36 - 0.025, yy - 0.06, 0), (sx * 0.36 + 0.025, yy + 0.06, 0.12), "paint#26282a@0.1", "z-")
    if sheet: c = CLOTHS[cover % 4]; m.quad((-0.44, -0.96, 0.66), (0.44, -0.96, 0.66), (0.44, -0.1, 0.67), (-0.44, 0.1, 0.67), c, (0, 0, 1)); [m.quad((sx * 0.445, -0.96, 0.66), (sx * 0.445, 0.1 if sx < 0 else -0.1, 0.67), (sx * 0.455, -0.1, 0.4), (sx * 0.455, -0.96, 0.44), c, (sx, 0, 0)) for sx in (-1, 1)]
    m.box((-0.28, 0.55, 0.64 + a * 0.45), (0.28, 0.88, 0.64 + a * 0.98), "canvas#f2f2ec@0.05"); return m
def couch(name, x, y, k, turn=0.0, color="canvas#4f8f86@0.1"):
    """An examination couch with a paper roll, its head at +y, a step in front."""
    m = fix(f"couch.{name}", x, y, k, 0.7, 1.9, 0.85, turn, "woodDoor"); m.box((-0.3, -0.8, 0), (0.3, 0.8, 0.62), "planks#b89a72@0.08", "z- z+"); m.box((-0.35, -0.95, 0.62), (0.35, 0.45, 0.76), color); m.quad((-0.35, 0.45, 0.76), (0.35, 0.45, 0.76), (0.35, 0.95, 1.02), (-0.35, 0.95, 1.02), color, (0, -0.4, 1)); m.quad((-0.35, 0.95, 0.62), (0.35, 0.95, 0.62), (0.35, 0.95, 1.02), (-0.35, 0.95, 1.02), color, (0, 1, 0)); [m.face([(sx * 0.35, 0.45, 0.62), (sx * 0.35, 0.95, 0.62), (sx * 0.35, 0.95, 1.02), (sx * 0.35, 0.45, 0.76)], color, (sx, 0, 0)) for sx in (-1, 1)]
    m.quad((-0.25, -0.955, 0.4), (0.25, -0.955, 0.4), (0.25, -0.955, 0.765), (-0.25, -0.955, 0.765), SHEET, (0, -1, 0)); m.quad((-0.25, -0.95, 0.765), (0.25, -0.95, 0.765), (0.25, 0.45, 0.765), (-0.25, 0.45, 0.765), SHEET, (0, 0, 1)); [m.box((-0.305, -0.6 + i * 0.75, 0.12), (-0.3, 0.1 + i * 0.7, 0.55), "planks#a08258@0.08", "x+") for i in (0, 1)]; m.box((0.4, -0.3, 0), (0.75, 0.2, 0.2), STEEL_, "z-")
def curtain(x0, y0, x1, y1, k, color=0, drawn=1.0, high=2.35):
    """A curtain on a rail under the ceiling, `drawn` over part of its length."""
    m = b.on((x0 + x1) / 2, (y0 + y1) / 2, LV[k]); z = LV[k]; l = math.dist((x0, y0), (x1, y1)); d = ((x1 - x0) / l, (y1 - y0) / l); m.beam((x0, y0, z + high), (x1, y1, z + high), 0.03, 0.03, STEEL_); n = max(3, int(l * drawn / 0.16)); q = [(x0 + d[0] * l * drawn * i / n - d[1] * 0.05 * (-1) ** i, y0 + d[1] * l * drawn * i / n + d[0] * 0.05 * (-1) ** i) for i in range(n + 1)]
    for a, c in zip(q, q[1:]): [m.face([(*a, z + 0.35), (*c, z + 0.35), (*c, z + high - 0.03), (*a, z + high - 0.03)], CLOTHS[color % 4], (-d[1] * o, d[0] * o, 0)) for o in (1, -1)]
def drip(x, y, k, set_=None):
    """A stand on a star foot with a bag and a hose."""
    m = b.on(x, y, LV[k]); z = LV[k]; m.tube((x, y, z + 0.08), (x, y, z + 1.95), 0.013, STEEL_, 5); [m.beam((x, y, z + 0.09), (x + 0.28 * math.cos(a), y + 0.28 * math.sin(a), z + 0.05), 0.03, 0.025, STEEL_) for a in (0.3, 1.55, 2.8, 4.05, 5.3)]; m.beam((x - 0.13, y, z + 1.93), (x + 0.13, y, z + 1.93), 0.015, 0.015, STEEL_); m.box((x + 0.06, y - 0.015, z + 1.6), (x + 0.18, y + 0.015, z + 1.88), "paint#dfe9e4@0.05"); m.beam((x + 0.12, y, z + 1.6), (x + 0.05, y - 0.1, z + 0.85), 0.008, 0.008, "paint#dfe9e4@0.05", caps=False)
def wallkit(F, u, v, k, out):
    """What hangs over every couch: a cuff dial, two scopes, gloves in three sizes, a sharps bin, a small sign."""
    m = on(F, u, v + 0.4 * out, k); z = LV[k]; q = lambda a, c, lo, hi, d, mat: F.box(m, (u + a, v, z + lo), (u + c, v + d * out, z + hi), mat); q(-0.5, 0.45, 1.3, 1.36, 0.03, "paint#d3d5cf@0.08"); m.lathe([(0.09, 0), (0.09, 0.02)], F(u - 0.35, v + 0.05 * out, z + 1.5), "paint#26282a@0.1", 10); q(-0.44, -0.26, 1.42, 1.6, 0.05, "paint#e9e7dc@0.05"); q(-0.4, -0.3, 1.46, 1.56, 0.055, "paint#26282a@0.1")
    [q(-0.18 + i * 0.1, -0.12 + i * 0.1, 1.36, 1.6, 0.07, "paint#2b2d30@0.1") for i in (0, 1)]; [q(0.1 + i * 0.13, 0.21 + i * 0.13, 1.4, 1.62, 0.1, c) for i, c in enumerate(("paint#6f9fc4@0.05", "paint#9b7fb5@0.05", "paint#6fae7f@0.05"))]; q(0.55, 0.72, 1.05, 1.3, 0.14, "paint#c9382c@0.08"); q(0.55, 0.72, 1.3, 1.34, 0.15, "paint#e9e7dc@0.05")
def cupboard(name, x0, y0, x1, y1, k, turn=0.0, seed=0, uppers=True, stuff_="clinic", top="granite#8b908b@0.1"):
    """A run of cupboards against a wall behind +y: sink, soap, jars with swabs, papers; hung cupboards above."""
    G = lab.Frame((x0 + x1) / 2, (y0 + y1) / 2, turn); w = math.dist((x0, y0), (x1, y1)); r_ = random.Random(seed * 3 + 1); z = LV[k]
    def stuff(m, w_, d, t):
        x = -w_ / 2 + 0.45; m.box((x - 0.24, -0.16, t + 0.002), (x + 0.24, 0.16, t + 0.006), "steel#7b8284@0.1", "z-"); m.tube((x, 0.22, t), (x, 0.22, t + 0.26), 0.014, STEEL_, 5); m.beam((x, 0.22, t + 0.25), (x, 0.04, t + 0.22), 0.02, 0.02, STEEL_); m.box((x + 0.3, 0.12, t), (x + 0.38, 0.2, t + 0.18), "paint#6fae7f@0.05", "z-"); x += 0.75
        while x < w_ / 2 - 0.25:
            c = r_.random()
            if c < 0.4: [m.lathe([(0.055, 0), (0.055, 0.13), (0.02, 0.15)], (x + i * 0.13, 0.15, t), ("paint#e9ece8@0.05", "paint#d5e2df@0.05", "paint#c4a86a@0.05")[i], 7) for i in range(3)]; x += 0.5
            elif c < 0.6: m.box((x - 0.1, -0.12, t), (x + 0.18, 0.16, t + 0.02), PAPER, "z-"); m.box((x - 0.08, -0.1, t + 0.02), (x + 0.16, 0.14, t + 0.05), CLOTHS[r_.randrange(4)], "z-"); x += 0.45
            elif c < 0.8: m.box((x - 0.12, 0.0, t), (x + 0.2, 0.22, t + 0.16), "paint#dfe3e0@0.05", "z-"); m.upright([(x - 0.08, t + 0.05), (x + 0.1, t + 0.05), (x + 0.1, t + 0.12), (x - 0.08, t + 0.12)], -0.002, "paint#2f6f8a@0!0.2", -1); x += 0.5
            else: m.box((x - 0.14, -0.06, t), (x + 0.14, 0.18, t + 0.09), ("paint#c9382c@0.05", "paint#4f8fb0@0.05", "paint#e9e7dc@0.05")[r_.randrange(3)], "z-"); x += 0.45
        if uppers:
            m.box((-w_ / 2, 0.02, t + 0.53), (w_ / 2, d / 2 - 0.02, t + 1.18), "paint#e2e3dc@0.08", "y+"); n = max(1, round(w_ / 0.5)); [m.box((-w_ / 2 + w_ * i / n - 0.004, 0.012, t + 0.54), (-w_ / 2 + w_ * i / n + 0.004, 0.02, t + 1.17), "paint#9aa09c@0.1", "y+ z- z+") for i in range(1, n)]; [m.box((-w_ / 2 + w_ * (i + 0.8) / n, 0.0, t + 0.58), (-w_ / 2 + w_ * (i + 0.86) / n, 0.02, t + 0.66), STEEL_, "y+") for i in range(n)]
    return workbench(h, name, G, -w / 2, -0.3, w / 2, 0.3, z, k, top=top, h=0.92, body="planks#b89a72@0.08", stuff=stuff)
def trolley(name, x, y, k, turn=0.0, color="paint#c9382c@0.1"):
    """A drawer trolley on wheels with a tray of instruments."""
    m = fix(f"cart.{name}", x, y, k, 0.7, 0.5, 1.0, turn, "metalSheet"); m.box((-0.33, -0.23, 0.12), (0.33, 0.23, 0.92), color, "z-"); [m.box((-0.3, -0.24, 0.17 + i * 0.15), (0.3, -0.23, 0.29 + i * 0.15), "paint#e2e3dc@0.08", "y+") for i in range(5)]; [m.box((-0.1, -0.255, 0.22 + i * 0.15), (0.1, -0.24, 0.24 + i * 0.15), "steel#6d7375@0.1", "y+") for i in range(5)]; [m.box((sx * 0.28 - 0.03, sy * 0.18 - 0.04, 0), (sx * 0.28 + 0.03, sy * 0.18 + 0.04, 0.12), "paint#26282a@0.1", "z- z+") for sx in (-1, 1) for sy in (-1, 1)]
    m.box((-0.2, -0.12, 0.92), (0.25, 0.15, 0.95), STEEL_, "z-"); [m.beam((-0.12 + i * 0.08, -0.08, 0.96), (-0.1 + i * 0.08, 0.1, 0.96), 0.012, 0.01, "steel#e0e3e3@0.05") for i in range(4)]
def boxes(m, x0, x1, y0, y1, z, r_, high=0.3, colors=("paint#e9e7dc@0.05", "paint#dfe6e4@0.05", "paint#6f9fc4@0.05", "paint#c9584a@0.05", "paint#6fae7f@0.05", "paint#d8bf5a@0.05", "paint#e9e7dc@0.05")):
    """Medicine packets side by side, front at y0."""
    x = x0
    while x < x1 - 0.05:
        w = r_.uniform(0.06, 0.15); hh = r_.uniform(0.09, high)
        if r_.random() < 0.82: c = r_.choice(colors); y = y0 + r_.uniform(0, 0.05); m.box((x, y, z), (min(x + w, x1), y1, z + hh), c, "z- y+ x- x+" if r_.random() < 0.55 else "z- y+"); m.upright([(x + 0.01, z + hh * 0.55), (min(x + w, x1) - 0.01, z + hh * 0.55), (min(x + w, x1) - 0.01, z + hh * 0.8), (x + 0.01, z + hh * 0.8)], y - 0.002, r_.choice(("paint#2f5f86@0.05", "paint#3f8f84@0.05", "paint#8a3b2b@0.05")), -1)
        x += w + 0.012
def pillrack(name, x, y, k, turn=0.0, w=1.8, seed=0, high=2.1, empty=0.0, both=False):
    """Pharmacy shelving, sorted by letters."""
    d = 0.7 if both else 0.36; m = fix(f"rack.{name}", x, y, k, w, d, high, turn, "metalSheet"); r_ = random.Random(seed + 40); W_ = "paint#dfe1da@0.08"; [m.box((s_ * w / 2 - 0.015, -d / 2, 0), (s_ * w / 2 + 0.015, d / 2, high), W_, "z-") for s_ in (-1, 1)]; m.box((-w / 2, -0.01 if both else d / 2 - 0.02, 0.05), (w / 2, 0.01 if both else d / 2, high), W_, "z-")
    for i in range(6):
        zz = 0.08 + i * 0.37; m.box((-w / 2, -d / 2, zz - 0.02), (w / 2, d / 2, zz), W_, "x- x+")
        if i < 5 and r_.random() >= empty: boxes(m, -w / 2 + 0.04, w / 2 - 0.04, -d / 2 + 0.03, 0.0 if both else d / 2 - 0.04, zz, r_, 0.29)
    if both:
        for i in range(5):
            zz = 0.08 + i * 0.37; x_ = -w / 2 + 0.05
            while x_ < w / 2 - 0.1: g = r_.uniform(0.07, 0.15); m.box((x_, 0.02, zz), (x_ + g, d / 2 - 0.03, zz + r_.uniform(0.1, 0.29)), r_.choice(("paint#e9e7dc@0.05", "paint#6f9fc4@0.05", "paint#c9584a@0.05", "paint#6fae7f@0.05")), "z- y- x- x+"); x_ += g + 0.02
def fridge(name, x, y, k, turn=0.0, lit=True):
    m = fix(f"fridge.{name}", x, y, k, 0.7, 0.65, 1.9, turn, "metalSheet"); m.box((-0.35, -0.3, 0), (0.35, 0.32, 1.9), "paint#e2e3dc@0.08", "z- y-"); m.upright([(-0.35, 0), (0.35, 0), (0.35, 1.9), (-0.35, 1.9)], -0.3, "paint#d5dedb@0.05" + ("!0.25" if lit else ""), -1); [m.box((-0.3, -0.312, 0.25 + i * 0.4), (0.3, -0.302, 0.27 + i * 0.4), STEEL_, "y+") for i in range(4)]; r_ = random.Random(int(x * 10)); [boxes(m, -0.28, 0.28, -0.31, -0.301, 0.27 + i * 0.4, r_, 0.2) for i in range(4)]; m.box((0.26, -0.35, 0.8), (0.29, -0.3, 1.3), "steel#6d7375@0.1")
def screen_(m, G, u0, u1, v, z0, z1, mat): m.face([G(u0, v, z0), G(u1, v, z0), G(u1, v, z1), G(u0, v, z1)], mat, G.way(0, -1))
def sign(x, y, k, text, along=0.0, w=1.6, z=None):
    """A sign hanging over a corridor, read from both sides."""
    zz = (LV[k] + 2.75) if z is None else z; m = b.above(x, y, LV[k]); G = G_(x, y, along); G.box(m, (-w / 2, -0.025, zz), (w / 2, 0.025, zz + 0.28), TEAL); [m.text(text, G(0, -0.025 * o, zz + 0.085), 0.12, PAPER, 0.004, right=G.way(o, 0), fit=w - 0.1) for o in (1, -1)]; [G.box(m, (u - 0.01, -0.01, zz + 0.28), (u + 0.01, 0.01, CEILZ(k)), STEEL_, "z- z+") for u in (-w / 2 + 0.15, w / 2 - 0.15)]
def papers(cx, cy, k, n=9, reach=1.2, seed=0):
    r_ = random.Random(seed + 7); m = b.on(cx, cy, LV[k])
    for i in range(n): a, t = r_.uniform(0, 6.28), r_.uniform(0.1, reach); G = G_(cx + t * math.cos(a), cy + t * math.sin(a), r_.uniform(0, 3)); m.face([G(-0.1, -0.14, LV[k] + 0.004 + i * 0.0006), G(0.1, -0.14, LV[k] + 0.004 + i * 0.0006), G(0.1, 0.14, LV[k] + 0.006 + i * 0.0006), G(-0.1, 0.14, LV[k] + 0.006 + i * 0.0006)], PAPER if i % 3 else "paint#c9d4c4@0.1", (0, 0, 1))
def wheelchair(name, x, y, k, turn=0.0, set_=None):
    m = fix(f"wheelchair.{name}", x, y, k, 0.62, 0.95, 0.92, turn, "steelColumn", set=set_); D_K = "canvas#26304a@0.1"; m.box((-0.22, -0.25, 0.46), (0.22, 0.2, 0.5), D_K); m.box((-0.22, 0.19, 0.5), (0.22, 0.22, 0.9), D_K, "z-")
    for sx in (-1, 1):
        n = 12; [m.beam((sx * 0.29, 0.1 + 0.29 * math.cos(i * 2 * math.pi / n), 0.3 + 0.29 * math.sin(i * 2 * math.pi / n)), (sx * 0.29, 0.1 + 0.29 * math.cos((i + 1) * 2 * math.pi / n), 0.3 + 0.29 * math.sin((i + 1) * 2 * math.pi / n)), 0.03, 0.03, "paint#26282a@0.1", up=(1, 0, 0), caps=False) for i in range(n)]; [m.beam((sx * 0.29, 0.1 - 0.28 * math.cos(a), 0.3 - 0.28 * math.sin(a)), (sx * 0.29, 0.1 + 0.28 * math.cos(a), 0.3 + 0.28 * math.sin(a)), 0.01, 0.01, STEEL_, up=(1, 0, 0), caps=False) for a in (0.4, 1.45, 2.5)]
        m.beam((sx * 0.24, -0.3, 0.7), (sx * 0.24, 0.2, 0.7), 0.05, 0.03, "paint#26282a@0.1"); m.beam((sx * 0.24, -0.26, 0.05), (sx * 0.24, -0.26, 0.7), 0.025, 0.025, STEEL_, up=(0, 1, 0), caps=False); m.beam((sx * 0.24, 0.2, 0.46), (sx * 0.24, 0.3, 0.95), 0.025, 0.025, STEEL_, up=(1, 0, 0)); m.box((sx * 0.13 - 0.09, -0.48, 0.1), (sx * 0.13 + 0.09, -0.3, 0.12), "steel#6d7375@0.1")
def armchair(x, y, k, turn=0.0, cloth="canvas#7d8f6a@0.12"): sofa(O, x, y, k, turn, 0.95, cloth)
def lamp_(x, y, k, circuit, candela=260, z=None, shade="canvas#e8d3a6@0.05!0.5"):
    """A standing lamp with a warm shade."""
    m = b.on(x, y, LV[k]); z = LV[k]; m.tube((x, y, z), (x, y, z + 1.4), 0.014, "paint#3c3a36@0.1", 5); m.lathe([(0.14, 0), (0.14, 0.02), (0.02, 0.03)], (x, y, z), "paint#3c3a36@0.1", 9); m.lathe([(0.2, 1.35), (0.13, 1.65)], (x, y, z), shade, 9); kit.light((x, y, z + 1.5), "#ffd9a0", candela, 6.5, circuit)
def rug(x0, y0, x1, y1, k, c0="canvas#8a4b3a@0.1", c1="canvas#d8c394@0.1"):
    m = b.on((x0 + x1) / 2, (y0 + y1) / 2, LV[k]); z = LV[k]; m.box((x0, y0, z), (x1, y1, z + 0.012), c0, "z-"); m.box((x0 + 0.15, y0 + 0.15, z + 0.012), (x1 - 0.15, y1 - 0.15, z + 0.014), c1, "z- x- x+ y- y+"); m.box((x0 + 0.25, y0 + 0.25, z + 0.014), (x1 - 0.25, y1 - 0.25, z + 0.016), c0, "z- x- x+ y- y+")
def mattress(name, x, y, k, turn=0.0, seed=0, set_=None):
    """A bed on the floor: mattress, sleeping bag, a cup, a candle stub."""
    m = fix(f"mat.{name}", x, y, k, 0.85, 1.95, 0.22, turn, "woodPost", set=set_); c = CLOTHS[seed % 4]; m.box((-0.42, -0.97, 0), (0.42, 0.97, 0.14), "canvas#d5d6cd@0.2", "z-"); m.box((-0.38, -0.95, 0.14), (0.36, 0.35, 0.2), c, "z-"); m.box((-0.28, 0.5, 0.14), (0.24, 0.88, 0.25), "canvas#eeeee6@0.1", "z-"); m.lathe([(0.03, 0), (0.03, 0.1)], (0.55, 0.6, 0), "paint#e8dfc0@0.1", 6); m.lathe([(0.0, 0.14), (0.012, 0.115), (0, 0.1)], (0.55, 0.6, 0), "paint#ffb04a@0!1.0", 4); m.lathe([(0.035, 0), (0.04, 0.09)], (0.56, 0.3, 0), "paint#3d6f8f@0.1", 6)

def vending(name, x, y, k, turn=0.0, drink=False):
    """A lit machine: rows of bags or cans behind a pane, a keypad, a flap."""
    m = fix(name, x, y, k, 0.95, 0.8, 1.85, turn, "metalSheet", health=120); c = "paint#8a2b32@0.1" if drink else "paint#2f5f86@0.1"; m.box((-0.47, -0.36, 0.03), (0.47, 0.4, 1.85), c, "z-"); m.upright([(-0.42, 0.45), (0.22, 0.45), (0.22, 1.72), (-0.42, 1.72)], -0.362, "paint#e6ecdf@0!0.45", -1); r_ = random.Random(int(drink))
    for i in range(5):
        m.box((-0.42, -0.375, 0.5 + i * 0.25), (0.22, -0.362, 0.52 + i * 0.25), STEEL_, "y+ x- x+")
        for j in range(6):
            if r_.random() < 0.7: m.box((-0.4 + j * 0.105, -0.372, 0.52 + i * 0.25), (-0.33 + j * 0.105, -0.362, 0.52 + i * 0.25 + (0.13 if drink else 0.17)), r_.choice(("paint#c9584a@0.05", "paint#d8bf5a@0.05", "paint#4f8f5a@0.05", "paint#5f8fb8@0.05", "paint#d98f3e@0.05")), "y+ z-")
    m.box((0.28, -0.375, 1.0), (0.42, -0.36, 1.3), "paint#26282a@0.1", "y+"); m.box((-0.38, -0.372, 0.18), (0.2, -0.36, 0.38), "paint#26282a@0.1", "y+"); m.text("COLD DRINKS" if drink else "SNACKS", (0, -0.36, 1.755), 0.07, PAPER, 0.006, fit=0.8)

# ---- The waiting hall: rows of seats, the fish tank, a corner for children, the counter behind glass.
m = b.on(-5.5, -3, FL)
for y, tn in ((-2.6, 1), (-4.0, 1), (-5.4, 1)): G = G_(-7.9, y); seatrow(G, m, -1.35, 1.35, 0, FL, 0.55, color="paint#3f8f84@0.1"); G = G_(-3.0, y); seatrow(G, m, -1.35, 1.35, 0, FL, 0.55, color=("paint#3f8f84@0.1", "paint#c98a3e@0.1", "paint#3f8f84@0.1")[int(-y) - 2 if y > -5 else 2])
def tank(name, x, y, w=2.6, d=0.75):
    """The fish tank: an oak chest, water with a light in it, weed, a sunken keg, fish that have not heard."""
    m = fix(name, x, y, 0, w, d, 1.95, 0, "glass", health=40); WATER = "paint#2f7f92@0!0.35"; m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 0.8), OAK, "z-"); m.box((-w / 2 - 0.03, -d / 2 - 0.03, 0.8), (w / 2 + 0.03, d / 2 + 0.03, 0.86), "planks#7d5b3b@0.08"); m.box((-w / 2, -d / 2, 1.78), (w / 2, d / 2, 1.95), "paint#26282a@0.1"); [m.box((sx * w / 2 - 0.02 * (sx > 0), sy * d / 2 - 0.02 * (sy > 0), 0.86), (sx * w / 2 + 0.02 * (sx < 0), sy * d / 2 + 0.02 * (sy < 0), 1.78), "paint#26282a@0.1", "z- z+") for sx in (-1, 1) for sy in (-1, 1)]
    m.box((-w / 2 + 0.03, -0.03, 0.86), (w / 2 - 0.03, 0.03, 1.78), WATER, "z- z+ x- x+"); [m.box((sx * (w / 2 - 0.03), -d / 2 + 0.03, 0.86), (sx * (w / 2 - 0.035), d / 2 - 0.03, 1.78), WATER, "z- z+") for sx in (-1, 1)]; m.box((-w / 2 + 0.03, -d / 2 + 0.03, 0.86), (w / 2 - 0.03, d / 2 - 0.03, 0.93), "gravelRoof#b9a27a@0.2", "z-"); r_ = random.Random(3)
    for sy in (-1, 1):
        for i in range(9): px = r_.uniform(-w / 2 + 0.1, w / 2 - 0.1); hh = r_.uniform(0.25, 0.7); py = sy * r_.uniform(0.08, 0.28); [m.face([(px + j * 0.05, py, 0.93), (px + j * 0.05 + 0.05, py, 0.93), (px + j * 0.09 + r_.uniform(-0.06, 0.06), py, 0.93 + hh)], ("canvas#4f8a4a@0.1", "canvas#7a9a3a@0.1")[i % 2], (0, sy, 0)) for j in (-1, 0, 1)]
        for i in range(8): px, pz, py = r_.uniform(-w / 2 + 0.25, w / 2 - 0.25), r_.uniform(1.1, 1.7), sy * r_.uniform(0.12, 0.3); o = 1 if i % 2 else -1; c = ("paint#f08a2a@0!0.3", "paint#e8e4d0@0!0.3", "paint#e2c23a@0!0.3", "paint#d8482f@0!0.3")[i % 4]; l = 0.07 + 0.04 * (i % 3); m.face([(px - l * o, py, pz), (px, py, pz + l * 0.45), (px + l * 0.8 * o, py, pz), (px, py, pz - l * 0.45)], c, (0, sy, 0)); m.face([(px - l * o * 0.8, py, pz), (px - l * 1.5 * o, py, pz + l * 0.4), (px - l * 1.5 * o, py, pz - l * 0.4)], c, (0, sy, 0))
        m.lathe([(0.09, 0), (0.12, 0.1), (0.09, 0.2)], (0.6, 0.2 * sy, 0.95), "planks#7d5b3b@0.2", 8)
    kit.light((x, y, FL + 1.75), "#8fe0ea", 300, 6, "hall")
tank("tank", -5.5, -0.9 - 0.0)
G = G_(-1.9, -9.6); rug(-2.3, -10.7, -1.1, -7.6, 0, "canvas#c98a3e@0.1", "canvas#6f9fc4@0.1"); m = b.on(-1.7, -9, FL)
for i, (x, y, c) in enumerate(((-1.6, -10.2, "paint#c9382c@0.05"), (-1.9, -9.8, "paint#2f5f86@0.05"), (-1.35, -9.9, "paint#d8bf5a@0.05"), (-1.6, -10.2, "paint#6fae7f@0.05"))): m.box((x - 0.12, y - 0.12, FL + 0.016 + (0.24 if i == 3 else 0)), (x + 0.12, y + 0.12, FL + 0.25 + (0.24 if i == 3 else 0)), c, "z-")
m.lathe([(0.35, 0.0), (0.35, 0.42), (0.0, 0.42)], (-1.6, -8.6, FL), "paint#d8bf5a@0.08", 14); [m.lathe([(0.14, 0.0), (0.15, 0.27), (0, 0.27)], (-1.6 + 0.52 * math.cos(a), -8.6 + 0.52 * math.sin(a), FL), c, 9) for a, c in ((0.5, "paint#c9382c@0.08"), (2.6, "paint#2f5f86@0.08"), (4.4, "paint#6fae7f@0.08"))]
for i, y in enumerate((-3.6, -4.7)): vending(f"vending{i}", -9.62, y, 0, q90, bool(i))
plant(O, -9.5, -8.2, 0, 2.0); plant(O, -1.5, -3.2, 0, 1.8); plant(O, -9.5, -1.6, 0, 1.7); binpair(lab.Frame(HW + 0.08, 0, -q90), 7.0, 0, 0, 1)
placard(lab.Frame(HE - 0.08, 0, q90), -2.2, 0, 0, 1, "FLU SHOTS", (1, 1), art=1); notice(lab.Frame(HW + 0.08, 0, -q90), 9.4, 0, 0, 1, 1.8, 3)
m = b.on(-5.5, -5, FL); [m.box((-5.5 + i * 0.32 - 0.12, -5.35 + (i % 2) * 0.2, FL), (-5.5 + i * 0.32 + 0.12, -5.05 + (i % 2) * 0.2, FL + 0.02), ("paint#c9584a@0.1", "paint#6f9fc4@0.1", "paint#e2c23a@0.1")[i % 3], "z-") for i in (0, 1, 2)]; papers(-5.4, -6.3, 0, 12, 1.4, 2)
for x in (-7.6, -3.4): kit.light((x, -5.5, 6.8), "#ffe9c8", 1500, 13, "hall"); m = b.above(x, -5.5, 9) if False else None
for x in (-8.1, -5.5, -2.9):  # three lamps on long rods under the vault
    g = min((p for p in kit.panels if p.name.startswith("vault.")), key=lambda p: math.dist(p.center[:2], (x, -8.0))); top = DS + math.sqrt(max(0.1, DR ** 2 - (x - DC) ** 2)) - 0.2; m = g.mesh(None, True); m.beam(g.local((x, -8.0, 6.7)), g.local((x, -8.0, top)), 0.02, 0.02, "paint#3c3a36@0.1", caps=False)
    [m.quad(*[g.local(q) for q in ((x + 0.28 * math.cos(a), -8 + 0.28 * math.sin(a), 6.45), (x + 0.28 * math.cos(a + 0.785), -8 + 0.28 * math.sin(a + 0.785), 6.45), (x + 0.2 * math.cos(a + 0.785), -8 + 0.2 * math.sin(a + 0.785), 6.8), (x + 0.2 * math.cos(a), -8 + 0.2 * math.sin(a), 6.8))], "canvas#f2e3bd@0!0.7") for a in [i * 0.785 for i in range(8)]]
light(-9, -6.2, -0.4, 0, "hall", 800); light(-4.8, -2, -0.4, 0, "hall", 800)
# The counter: a shelf through the glass, screens, a wall of coloured files.
m = b.on(-5.5, 1.2, FL); m.box((HW + 0.1, 0.3, FL + 1.02), (HE - 0.1, 0.95, FL + 1.06), OAK); m.box((HW + 0.1, 0.52, FL), (HE - 0.1, 0.56, FL + 1.02), TEAL, "z- z+ y+")
for i, x in enumerate((-8.9, -6.6, -4.3, -2.1)): monitor(G_(x, 1.15, math.pi), m, 0, 0.1, FL + 1.06 - 0.32, 0); chair(O, m, x + 0.1, 1.75, FL, 0.3 * (i % 3 - 1), "paint#2b2d30@0.1", "canvas#2b2d30@0.1")
workbench(h, "desk.back", O, HW + 0.2, 0.96, HE - 0.2, 1.3, FL, 0, top=OAK, h=0.74, body="paint#d5d6cd@0.08")
for i in range(5): bookshelf(O, f"files{i}", -9.2 + i * 1.25, 5.92, 0, 0, 1.2, 20 + i, 2.0) if i not in (3,) else None
desk(O, -2.4, 4.6, 0, -q90, 4); desk(O, -8.8, 3.6, 0, q90, 6); light(-9, -2, 3.4, 0, "level0"); papers(-5, 3.6, 0, 14, 1.6, 5)
for x, t in ((-7.8, "CHECK IN"), (-3.2, "RESULTS")): sign(x, 0.1, 0, t, 0, 1.5, FL + 2.62)

# ---- The long corridors.
for x0 in range(-23, 27, 5):
    light(x0, x0 + 2.6, 7.2, 0, "corridor", 620, 7); light(x0, x0 + 2.6, -0.4, 0, "corridor", 620, 7) if not -11 < x0 < 0 and x0 < 20 else None
for x, t in ((-20, "TREATMENT 1-4"), (-3.0, "STAFF DOOR"), (6.5, "TREATMENT 5-7"), (19.5, "WARD")): sign(x, 7.2, 0, t, q90, 1.5)
for x, t in ((-13.5, "REST ROOMS"), (-18.6, "VACCINES"), (2.6, "PHARMACY"), (14.4, "X-RAY"), (20.6, "EMERGENCY")): sign(x, -0.4, 0, t, q90, 1.5)
for i, (x, tx) in enumerate(((-22.6, "1"), (-19.0, "2"), (-15.4, "3"), (-11.8, "4"), (6.6, "5"), (10.2, "6"), (13.8, "7"))): plate(O, x + 0.95, CN1 - 0.08, 0, -1, tx, "TREATMENT")
fire_(O, -13.5, CN1 - 0.08, 0, -1); fire_(O, 19.4, CN1 - 0.08, 0, -1); fire_(O, 0.5, CS0 + 0.08, 0, 1); fire_(O, -22.5, CS1 - 0.08, 0, -1)
G = G_(0, CN0 + 0.08); m = b.on(-14, 6.7, FL); seatrow(G, m, -23.8, -21.6, 0.25, FL, 0.55, color="paint#c98a3e@0.1"); seatrow(G, m, 12.2, 15.5, 0.25, FL, 0.55, color="paint#c98a3e@0.1"); seatrow(G_(0, CS0 + 0.08), b.on(8, -1, FL), 12.0, 13.1, 0.25, FL, 0.55, color="paint#c98a3e@0.1"); seatrow(G_(0, CS1 - 0.08, math.pi), b.on(-13, 0, FL), 13.4, 15.0, 0.25, FL, 0.55, color="paint#c98a3e@0.1")
wheelchair("c1", 21.4, 7.75, 0, 0.4); wheelchair("c2", 26.9, 6.75, 0, 2.6); drip(3.5, 7.8, 0); bed("c1", 20.8, 6.78, 0, q90, 2); trolley("c1", -6.2, 7.8, 0, math.pi, "paint#5f8fb8@0.1"); papers(-17, 7.3, 0, 8, 1.4, 9); papers(9, -0.4, 0, 9, 1.4, 11)
placard(O, -20.8, CN1 - 0.08, 0, -1, "WASH HANDS", (1,), art=1); placard(O, 12.0, CN1 - 0.08, 0, -1, "SLEEP WELL", (1, 1)); placard(O, -5.0 + 2, CN0 + 0.08, 0, 1, "ASK FOR HELP", (1, 1, 1), art=1); placard(O, 6.3, CS0 + 0.08, 0, 1, "EAT GREENS", (1,)); notice(O, -17.2, CN0 + 0.08, 0, 1, 2.4, 1); notice(O, 6.3, CN0 + 0.08, 0, 1, 2.4, 4); notice(O, -12.8, CS1 - 0.08, 0, -1, 1.4, 6)

# ---- Treatment rooms: the same four things, each room in another state.
def treat(n, x0, x1, state, cover):
    c = (x0 + x1) / 2; couch(f"t{n}", x1 - 0.55, 11.35, 0, 0.0, CLOTHS[cover]); wallkit(lab.Frame(x1 - 0.08, 0, q90), 11.3, 0, 0, 1) if True else None; cupboard(f"cup.t{n}", x0 + 0.42, 9.35, x0 + 0.42, 11.55, 0, q90, n); m = b.on(c, 10, FL); m.lathe([(0.16, 0.42), (0.18, 0.5), (0, 0.51)], (c + 0.1, 10.3, FL), "canvas#2b2d30@0.1", 9); m.tube((c + 0.1, 10.3, FL + 0.06), (c + 0.1, 10.3, FL + 0.42), 0.02, STEEL_, 5); [m.beam((c + 0.1, 10.3, FL + 0.07), (c + 0.1 + 0.22 * math.cos(a), 10.3 + 0.22 * math.sin(a), FL + 0.04), 0.03, 0.025, STEEL_) for a in (0, 1.26, 2.5, 3.8, 5.0)]
    light(c - 0.7, c + 0.7, 10.3, 0, "rooms", 760, 6); curtain(x1 - 1.35, 9.9, x1 - 1.35, NI - 0.05, 0, cover, (0.35, 1.0, 0.6)[n % 3])
    placard(O, c - 0.2, CN1 + 0.08, 0, 1, ("THE EAR", "THE HEART", "THE SPINE", "THE EYE")[n % 4], (1,), 0.7, 1.0, 1.1, art=n % 2) if x1 - x0 > 3.4 and n not in (1, 2, 3, 4, 5, 6, 7) else None
    if state == "drip": drip(x1 - 1.1, 11.9, 0)
    if state == "mess": papers(c, 9.7, 0, 10, 0.9, n); m.box((c - 0.5, 9.4, FL), (c - 0.2, 9.7, FL + 0.005), "canvas#7a1f1a@0.3", "z-")
    if state == "cart": trolley(f"t{n}", c - 0.1, 11.9, 0, 0.2)
    if state == "sleep": mattress(f"t{n}", c - 0.25, 10.9, 0, 0.0, n)
treat(1, -24.94, -21.3, "sleep", 0); treat(2, -21.3, -17.7, "cart", 1); treat(3, -17.7, -14.1, "mess", 2); treat(4, -14.1, -10.4, "drip", 3); treat(5, 4.1, 7.8, "cart", 2); treat(6, 7.8, 11.4, "drip", 0); treat(7, 11.4, 15.0, "mess", 1)
# The ward: six places, two beds left. The others stand against the front door.
for i, x in enumerate((16.0, 18.1, 20.2, 22.3, 24.4, 26.6)):
    if i in (1, 4): bed(f"w{i}", x, 11.3, 0, 0, i); drip(x + 0.75, 12.0, 0)
    else: m = b.on(x, 11.3, FL); [m.box((x + sx * 0.36 - 0.03, 11.3 + sy * 0.85 - 0.25, FL), (x + sx * 0.36 + 0.03, 11.3 + sy * 0.85 + 0.05, FL + 0.003), "paint#8f8b7c@0.2", "z-") for sx in (-1, 1) for sy in (-1, 1)]
    m = b.on(x, 12.2, FL); m.box((x - 0.8, NI - 0.06, FL + 1.3), (x + 0.5, NI, FL + 1.48), "paint#d5d6cd@0.08", "y+"); m.lathe([(0.03, 0), (0.03, 0.05)], (x - 0.5, NI - 0.08, FL + 1.36), "paint#6fae7f@0.05", 6); workbench(h, f"night{i}", O, x - 0.98, 11.95, x - 0.6, 12.4, FL, 0, top="planks#b89a72@0.08", h=0.62, body="planks#b89a72@0.08")
    if i: curtain(x - 1.05, 9.9, x - 1.05, 12.4, 0, i, (0.3, 0.9, 0.25, 0.8, 0.3)[i - 1])
light(15.8, 19.2, 10.4, 0, "rooms", 900); light(23.0, 26.4, 10.4, 0, "rooms", 900); cupboard("ward.sink", 18.9, 8.58, 21.9, 8.58, 0, math.pi, 31); papers(21, 10, 0, 8, 1.5, 21); wheelchair("w", 15.6, 9.0, 0, -0.6)

# ---- Linen, the staff door, the cleaner.
for i, y in enumerate((9.6, 11.2, 13.6)): m = fix(f"linen{i}", -9.95 + (0.25 if y > 12.8 else -0.2 + 0.03), y, 0, 1.5, 0.5, 2.0, q90, "metalSheet"); [m.box((-0.75, -0.25, z), (0.75, 0.25, z + 0.03), STEEL_) for z in (0.1, 0.6, 1.1, 1.6, 1.97)]; [m.box((sx * 0.74 - 0.015, sy * 0.24 - 0.015, 0), (sx * 0.74 + 0.015, sy * 0.24 + 0.015, 2.0), STEEL_, "z- z+") for sx in (-1, 1) for sy in (-1, 1)]; r_ = random.Random(i); [m.box((-0.7 + j * 0.36, -0.2, z + 0.03), (-0.38 + j * 0.36, 0.2, z + 0.03 + r_.uniform(0.12, 0.38)), r_.choice((SHEET, SHEET, GREEN_, CLOTHS[1])), "z-") for z in (0.1, 0.6, 1.1, 1.6) for j in range(4) if r_.random() < 0.8 and z < 1.6 or j % 2]
m = fix("linencart", -8.2, 13.6, 0, 0.7, 1.1, 1.0, 0.2, "woodPost"); m.box((-0.33, -0.52, 0.2), (0.33, 0.52, 0.95), "canvas#c9c6b2@0.15", "z- z+"); m.box((-0.3, -0.49, 0.7), (0.3, 0.49, 0.8), SHEET, "z- x- x+ y- y+"); light2(10, 13, -8.4, 0, "rooms", 700)
plant(O, -6.2, 14.5, 0, 1.8); m = b.on(-3, 14.4, FL); m.box((-4.4, 13.6, FL), (-1.6, 15.1, FL + 0.012), "canvas#4a4d4c@0.2", "z-"); lockers(lab.Frame(0.9 - 0.08, 0, q90), "staff.lock", 9.6, 13.6, 0, 0, 1, "paint#5f8fb8@0.1"); notice(lab.Frame(-6.82, 0, -q90), -10.8, 0, 0, 1, 2.6, 2); [m.box((-6.0 + i * 0.5, 14.95, FL + 1.5), (-5.96 + i * 0.5, 15.2, FL + 1.55), STEEL_) for i in range(3)]; [m.box((-6.16 + i * 0.5, 14.9, FL + 0.75), (-5.8 + i * 0.5, 15.12, FL + 1.5), ("canvas#e9ebe6@0.1", "canvas#33506a@0.1", "canvas#e9ebe6@0.1")[i], "") for i in range(3)]; light(-4.2, -1.8, 10.6, 0, "hall", 800); light(-4.2, -1.8, 13.8, 0, "hall", 800)
m = b.on(2.5, 11, FL); workbench(h, "clean", O, 2.2, 14.5, 3.7, 15.1, FL, 0, top=STEEL_, h=0.85, body="paint#d5d6cd@0.08", stuff=sinks); bottlerack(O, "clean.r", 3.55, 11.2, 0, 2.2, -q90, 33); [m.box((1.2 + i * 0.35, 12.0, FL), (1.45 + i * 0.35, 12.3, FL + 0.32), c, "z-") for i, c in enumerate(("paint#d8bf5a@0.1", "paint#c9382c@0.1"))]; m.beam((1.3, 12.1, FL + 0.1), (1.15, 12.9, FL + 1.5), 0.03, 0.03, "lumber#a88a5c@0.1"); m.box((1.25, 9.6, FL), (2.05, 10.2, FL + 0.9), "paint#d8bf5a@0.1", "z-"); light2(10, 13, 2.4, 0, "rooms", 600)

# ---- Middle row: laboratory, nurses, toilets.
wallbench(O, "lab.n", -24.9, 5.5, -21.3, 6.12, 0, 0.0, True, 5); wallbench(lab.Frame(-24.94, 0, q90), "lab.w", 1.2, -0.62, 4.6, 0.0, 0, 0.0, False, 8, instruments); fridge("lab", -19.55, 5.6, 0, -q90); m = b.on(-22, 3.3, FL); island(O, "lab.i", -22.6, 2.3, -21.4, 4.6, 0, 4) if False else None
workbench(h, "lab.mid", G_(-21.9, 3.3), -0.9, -0.45, 0.9, 0.45, FL, 0, top="paint#2d3032@0.05", h=0.92, body="paint#d5d6cd@0.08", stuff=instruments); stool(O, -21.4, 2.5, 0); stool(O, -22.4, 4.1, 0); light(-23.6, -20.6, 3.3, 0, "rooms", 900); plate(O, -22.3, CS1 - 0.08, 0, -1, "8", "LABORATORY")
workbench(h, "nurse", O, -13.4, 5.35, -10.4, 5.95, FL, 0, top=OAK, h=1.05, body=TEAL); desk(O, -11.6, 4.5, 0, math.pi, 3); desk(O, -13.4, 4.5, 0, math.pi, 9); bookshelf(O, "nurse.b", -14.95, 0.95 + 0.6, 0, q90, 1.2, 4); m = b.on(-13, 2, FL); whiteboard(O, m, -14.6, -12.4, CS1 + 0.08, FL, 1); trolley("n", -10.6, 1.5, 0, -q90); light(-14.6, -11.2, 3.2, 0, "rooms", 800); [m.text(t, (-13.5, CS1 + 0.11, FL + 1.75 - i * 0.2), 0.11, "paint#8a2b22@0.1", 0.004, right=(-1, 0, 0), fit=1.9) for i, t in enumerate(("27 HURT UPSTAIRS", "NO LIGHT AT NIGHT", "KNOCK 3 THEN 2"))]
def wc(x0, x1, y0, y1, k=0, seed=0, axis="v"):
    """Two bowls behind partitions, two basins under a mirror."""
    m = b.on((x0 + x1) / 2, (y0 + y1) / 2, LV[k]); z = LV[k]
    for i in (0, 1):
        x = x0 + (x1 - x0) * (0.27 + 0.5 * i); m.lathe([(0.12, 0), (0.14, 0.2), (0.21, 0.4), (0.0, 0.42)], (x, y1 - 0.5, z), "paint#eeeee8@0.05", 10); m.box((x - 0.2, y1 - 0.24, z + 0.36), (x + 0.2, y1 - 0.06, z + 0.8), "paint#eeeee8@0.05", "z- y+")
        if i == 0: m.box((x0 + (x1 - x0) * 0.52 - 0.015, y1 - 1.35, z + 0.15), (x0 + (x1 - x0) * 0.52 + 0.015, y1, z + 1.95), "paint#7d8f95@0.1")
wc(1.58, 4.47, 0.7, 3.3); wc(1.58, 4.47, 3.5, 6.1); wc(-15.27, -12.83, -10.8, -5.5); wc(-12.67, -10.18, -12.2, -6.0)
for i, (x0, x1) in enumerate(((-15.2, -13.6), (-10.95, -10.3))): pass
for nm, G, l in (("a", lab.Frame(-15.27, -5.2, -q90), 1.8), ("b", lab.Frame(-10.18, -5.2, q90), 1.8)):
    workbench(h, f"wc.{nm}", G, -l / 2, 0.02, l / 2, 0.55, FL, 0, top="granite#8b908b@0.1", h=0.85, body="paint#d5d6cd@0.08"); m = b.on(*G(0, 1.0), FL); G.box(m, (-l / 2, 0, FL + 1.15), (l / 2, 0.015, FL + 2.05), "steel#c9d6d8@0.02", "y-"); [G.box(m, (u - 0.2, 0.12, FL + 0.851), (u + 0.2, 0.45, FL + 0.856), "paint#f2f2ec@0.05", "z-") for u in (-0.45, 0.45)]
light(-14.6, -13.4, -4, 0, "rooms", 600, 6); light(-12.2, -10.8, -4, 0, "rooms", 600, 6); light(-14.6, -13.4, -8.8, 0, "rooms", 500, 6); light(-12.2, -10.8, -9.5, 0, "rooms", 500, 6); light(2.4, 3.6, 2, 0, "rooms", 500, 5); light(2.4, 3.6, 4.8, 0, "rooms", 500, 5); light2(1.6, 5.0, 0.3, 0, "corridor", 600)
m = fix("mop", -14.4, -3.0, 0, 0.45, 0.6, 0.7, 0.4); m.box((-0.2, -0.28, 0.08), (0.2, 0.28, 0.5), "paint#d8bf5a@0.1", "z-"); m.beam((0, 0, 0.3), (0.1, 0.35, 1.5), 0.03, 0.03, "lumber#a88a5c@0.1")

# ---- X-ray: the control room with its lead window, the table under the tube, films on a light box; plaster and crutches next door.
workbench(h, "xr.desk", O, 10.6, 1.0, 11.12, 3.4, FL, 0, top="paint#2d3032@0.05", h=0.9, body="paint#d5d6cd@0.08"); m = b.on(10, 2.2, FL); [monitor(G_(10.8, y, -q90), m, 0, 0, FL + 0.9, 0, on=True) for y in (1.5, 2.3)]; m.box((10.65, 2.7, FL + 0.9), (11.0, 3.2, FL + 1.05), "paint#4a4d4c@0.1", "z-"); [m.lathe([(0.02, 0), (0.02, 0.02)], (10.75 + 0.1 * i, 2.8 + 0.1 * j, FL + 1.05), ("paint#c9382c@0!0.5", "paint#6fae7f@0!0.5", "paint#d8bf5a@0!0.3")[(i + j) % 3], 6) for i in range(3) for j in range(3)]; chair(O, m, 9.8, 2.0, FL, q90)
m.box((11.13, 1.3, FL + 1.25), (11.16, 2.9, FL + 2.0), "glass#7fa39a" if False else "paint#9fc0b4@0.02!0.08"); [m.box((8.15, 1.4 + i * 0.75, FL + 1.1), (8.19, 2.05 + i * 0.75, FL + 1.95), "paint#e8f0ec@0!0.55", "x-") for i in range(4)]
for i in range(4):  # films: ribs, a hand, a knee, a skull
    y = 1.725 + i * 0.75; m.box((8.19, y - 0.26, FL + 1.18), (8.194, y + 0.26, FL + 1.87), "paint#1f2c34@0.05", "x-"); W_ = "paint#a9c4cc@0!0.3"; q = lambda a, c, lo, hi: m.box((8.194, y + a, FL + lo), (8.198, y + c, FL + hi), W_, "x- y- y+ z- z+")
    if i == 0: q(-0.02, 0.02, 1.25, 1.8); [q(-0.2, -0.04, 1.32 + j * 0.08, 1.35 + j * 0.08) or q(0.04, 0.2, 1.32 + j * 0.08, 1.35 + j * 0.08) for j in range(6)]
    if i == 1: q(-0.1, 0.1, 1.3, 1.5); [q(-0.12 + j * 0.065, -0.085 + j * 0.065, 1.52, 1.72 + 0.03 * (j % 3)) for j in range(4)]; q(0.13, 0.17, 1.42, 1.6)
    if i == 2: q(-0.06, 0.06, 1.2, 1.48); q(-0.08, 0.08, 1.52, 1.85); q(-0.04, 0.04, 1.48, 1.52)
    if i == 3: q(-0.13, 0.13, 1.5, 1.78); q(-0.08, 0.08, 1.35, 1.47)
light(8.8, 10.4, 4.6, 0, "rooms", 500, 6)
m = fix("xr.table", 14.4, 3.2, 0, 0.85, 2.3, 0.85, 0, "steelColumn"); m.box((-0.25, -0.6, 0), (0.25, 0.6, 0.72), "paint#d5dadb@0.08", "z-"); m.box((-0.42, -1.15, 0.72), (0.42, 1.15, 0.85), "paint#2d3032@0.1"); m.box((-0.3, 0.7, 0.85), (0.3, 1.05, 0.95), "canvas#eeeee6@0.1", "z-")
m = fix("xr.tube", 15.55, 3.2, 0, 0.35, 0.35, 2.7, 0, "steelColumn"); W_ = "paint#e2e6e6@0.08"; m.box((-0.12, -0.14, 0), (0.12, 0.14, 2.7), W_, "z-"); m.box((-1.3, -0.09, 1.95), (-0.1, 0.09, 2.13), W_); m.tube((-1.15, -0.32, 2.0), (-1.15, 0.32, 2.0), 0.16, W_, 10); m.box((-1.33, -0.17, 1.62), (-0.97, 0.17, 1.86), "paint#4a4d4c@0.1"); m.box((-1.28, -0.12, 1.6), (-1.02, 0.12, 1.62), "paint#ffe9a0@0!0.6"); m.box((-1.5, -0.02, 1.72), (-0.8, 0.02, 1.76), STEEL_); m.box((-0.18, -1.9, 0), (0.18, 1.9, 0.03), STEEL_, "z-")
m = b.on(17, 3, FL); m.box((17.2, 4.2, FL + 0.5), (17.42, 5.0, FL + 2.0), W_); m.box((17.18, 4.3, FL + 1.1), (17.2, 4.9, FL + 1.7), "paint#2d3032@0.1", "x+"); m.beam((16.4, 5.95, FL + 1.5), (13.0, 5.95, FL + 1.5), 0.04, 0.04, STEEL_); [m.box((13.3 + i * 0.7, 5.86, FL + 0.45), (13.8 + i * 0.7, 6.02, FL + 1.5), c) for i, c in enumerate(("canvas#33506a@0.1", "canvas#7a2b2b@0.1", "canvas#4f6a4a@0.1", "canvas#33506a@0.1"))]
m.text("X-RAY", (14.4, CS1 - 0.16, FL + 2.68), 0.2, "paint#c9382c@0!0.6", 0.02, right=(1, 0, 0), fit=1.6); light(13, 16, 1.8, 0, "rooms", 700); light(13, 16, 4.8, 0, "rooms", 700)
gate = [p for p in kit.panels if p.name.startswith("xray.s")][0]
g = fix("xr.door", 16.2, CS1 + 0.23, 0, 1.75, 0.12, 2.42, 0, "metalDoor", health=900); g.box((-0.87, -0.05, 0.01), (0.87, 0.05, 2.42), "steel#7f8789@0.15"); [g.box((-0.6, o * 0.05 - 0.004, 1.2), (0.6, o * 0.05 + 0.004, 1.5), "paint#e2b62c@0.1", "") for o in (-1, 1)]; g.box((-0.8, -0.12, 0.9), (-0.7, -0.05, 1.3), "steel#4a4d50@0.1"); m.box((12.0, CS1 + 0.16, FL + 2.45), (17.3, CS1 + 0.3, FL + 2.55), "steel#4a4d50@0.1")
couch("cast", 21.1, 4.8, 0, 0, CLOTHS[1]); cupboard("cast.cup", 18.02, 1.9, 18.02, 4.6, 0, q90, 12); m = b.on(20, 5.5, FL)
for i in range(5): x = 18.3 + i * 0.28; m.beam((x, CN0 - 0.1, FL + 0.4), (x + 0.04, CN0 - 0.12, FL + 1.75), 0.03, 0.03, "lumber#c29a60@0.1", up=(1, 0, 0)); m.beam((x + 0.12, CN0 - 0.1, FL + 0.4), (x + 0.06, CN0 - 0.12, FL + 1.75), 0.03, 0.03, "lumber#c29a60@0.1", up=(1, 0, 0)); m.box((x - 0.02, CN0 - 0.15, FL + 1.74), (x + 0.14, CN0 - 0.08, FL + 1.8), "canvas#8a4b32@0.1") if i != 2 and i < 4 else None
def bones(x, y, k, turn=0.0, hat=True):
    """The skeleton on its stand; somebody gave it a paper crown."""
    G = G_(x, y, turn); m = b.on(x, y, LV[k]); z = LV[k]; B_N = "paint#e6dfc8@0.1"; bm = lambda a, c, w=0.03: m.beam(G(a[0], a[1], z + a[2]), G(c[0], c[1], z + c[2]), w, w, B_N, up=G.way(0, 1), caps=False); m.lathe([(0.22, 0), (0.22, 0.03), (0.02, 0.05)], G(0, 0.12, z), "paint#26282a@0.1", 10); m.tube(G(0, 0.12, z), G(0, 0.12, z + 1.75), 0.012, STEEL_, 5)
    bm((0, 0, 0.95), (0, 0, 1.5), 0.04); [bm((sx * 0.1, 0, 0.95), (sx * 0.12, -0.02, 0.5), 0.035) or bm((sx * 0.12, -0.02, 0.5), (sx * 0.1, 0, 0.1), 0.03) or bm((sx * 0.1, 0.02, 0.09), (sx * 0.11, -0.16, 0.07), 0.04) or bm((0, 0, 1.45), (sx * 0.2, 0, 1.43), 0.025) or bm((sx * 0.2, 0, 1.43), (sx * 0.25, 0.02, 1.13), 0.028) or bm((sx * 0.25, 0.02, 1.13), (sx * 0.24, -0.06, 0.86), 0.022) for sx in (-1, 1)]; [m.lathe([(0.09 + 0.03 * math.sin(i * 0.7 + 0.4), 0), (0.09 + 0.03 * math.sin(i * 0.7 + 0.4), 0.018)], G(0, -0.02, z + 1.14 + i * 0.05), B_N, 8) for i in range(6)]; G.box(m, (-0.13, -0.05, z + 0.92), (0.13, 0.05, z + 1.02), B_N)
    m.lathe([(0.05, 0), (0.085, 0.09), (0.09, 0.16), (0.05, 0.23), (0.0, 0.24)], G(0, -0.01, z + 1.53), B_N, 9); [G.box(m, (sx * 0.035 - 0.018, -0.1, z + 1.65), (sx * 0.035 + 0.018, -0.08, z + 1.69), "paint#26282a@0.1") for sx in (-1, 1)]
    if hat: n = 8; [m.face([G(0.095 * math.cos(i * 0.785), -0.01 + 0.095 * math.sin(i * 0.785), z + 1.72), G(0.095 * math.cos((i + 1) * 0.785), -0.01 + 0.095 * math.sin((i + 1) * 0.785), z + 1.72), G(0.1 * math.cos((i + 0.5) * 0.785), -0.01 + 0.1 * math.sin((i + 0.5) * 0.785), z + 1.86)], "paint#e2b62c@0.05", G.way(math.cos((i + 0.5) * 0.785), math.sin((i + 0.5) * 0.785))) for i in range(n)]
bones(21.4, 1.4, 0, -0.9); light(18.8, 21.0, 3.4, 0, "rooms", 800); papers(19.6, 2.2, 0, 7, 1.0, 13)

# ---- Emergency, next to the ambulance doors.
bed("e1", 24.2, 4.2, 0, 0, 1); bed("e2", 26.6, 4.2, 0, 0, 3); drip(25.0, 5.2, 0); drip(27.3, 5.4, 0); curtain(25.4, 2.6, 25.4, 6.05, 0, 1, 0.5); trolley("e1", 23.2, 5.5, 0, 0); trolley("e2", 25.5, 1.3, 0, 0.6, "paint#5f8fb8@0.1"); cupboard("em.cup", 22.42, 1.3, 22.42, 4.4, 0, q90, 17); gasrow(O, "gas.em", 27.45, 1.4, 0, 4, -q90); m = b.above(25, 3, FL)
for x in (24.2, 26.6): m.lathe([(0.02, 0.5), (0.03, 0.1), (0.3, 0.06), (0.32, 0.0), (0.0, 0.01)], (x, 3.6, FL + 2.3), "paint#e2e6e6@0.05", 12); m.lathe([(0.24, 0.0), (0.0, 0.0)], (x, 3.6, FL + 2.298), "paint#fff4d0@0!0.9", 10); m.beam((x, 3.6, FL + 2.8), (x + 0.4, 3.9, CEILZ(0)), 0.05, 0.05, "paint#e2e6e6@0.05"); kit.light((x, 3.6, FL + 2.2), "#fff2d8", 700, 6, "rooms")
light(23.4, 26.4, -1.8, 0, "rooms", 900); m = b.on(25, -2, FL); m.box((22.6, -4.2, FL), (27.6, -4.0, FL + 0.004), "paint#c9382c@0.2", "z-"); m.box((22.3, -0.7, FL), (27.7, -0.55, FL + 0.004), "paint#c9382c@0.2", "z-"); m.text("EMERGENCY", (25, -1.8, FL + 0.004), 0.5, "paint#c9382c@0.25", 0.004, right=(1, 0, 0), up=(0, 1, 0), fit=4); seatrow(G_(0, -4.15), m, 25.6, 27.4, 0.25, FL, 0.6, color="paint#c98a3e@0.1"); wheelchair("e", 23.0, -3.2, 0, 1.2); papers(25.6, -2.8, 0, 9, 1.2, 15); fire_(lab.Frame(22.08, 0, -q90), 3.0, 0, 0, 1)

# ---- Vaccination and physiotherapy.
fridge("vac1", -24.55, -7.4, 0, q90); fridge("vac2", -24.55, -6.6, 0, q90); m = b.on(-20, -5, FL)
for i, x in enumerate((-22.4, -19.6, -16.8)): desk(O, x, -4.9, 0, math.pi if i % 2 else 0.0, 11 + i, i == 0); chair(O, m, x + 0.9, -5.4, FL, 0.6); wallkit(O, x - 0.6, -7.92, 0, 1); cupboard(f"vac{i}", x - 0.9 + (0.4 if i else 0.9), -7.6, x + 0.7 + (0 if i else 0.6), -7.6, 0, math.pi, 50 + i, False) if i == 1 else None
curtain(-21.0, -7.9, -21.0, -3.6, 0, 0, 0.6); curtain(-18.2, -7.9, -18.2, -3.6, 0, 2, 0.35); m.box((-15.7, -3.6, FL), (-15.45, -3.2, FL + 0.08), STEEL_, "z-"); m.box((-15.5, -3.42, FL), (-15.46, -3.38, FL + 2.0), STEEL_, "z-"); m.box((-15.75, -3.45, FL + 1.35), (-15.45, -3.35, FL + 1.42), "paint#e2e6e6@0.05"); [m.box((-15.445, -2.8, FL + 0.8 + i * 0.1), (-15.44, -2.8 + (0.2 if i % 5 else 0.35), FL + 0.81 + i * 0.1), INK, "x+") for i in range(13)]
placard(O, -21.6, CS0 - 0.08, 0, -1, "ONE SMALL PRICK", (1,), 1.0, art=1); placard(O, -18.6, CS0 - 0.08, 0, -1, "KNOW YOUR COUGH", (1, 1), 1.0); light(-23.8, -21.6, -4.4, 0, "rooms"); light(-19.2, -16.6, -4.4, 0, "rooms"); papers(-19, -3.2, 0, 7, 1, 23)
m = b.on(-20, -12, FL); [m.box((x, y, FL), (x + 1.1, y + 1.95, FL + 0.05), c, "z-") for x, y, c in ((-23.9, -15.9, "canvas#3f8f84@0.1"), (-22.5, -15.9, "canvas#5f8fb8@0.1"), (-21.1, -15.8, "canvas#3f8f84@0.1"))]; [ball(m, x, y, FL + r_, r_, c, 11) for x, y, r_, c in ((-24.4, -9.0, 0.36, "paint#c9584a@0.05"), (-23.6, -8.8, 0.3, "paint#6f9fc4@0.05"), (-24.3, -9.9, 0.3, "paint#d8bf5a@0.05"))]
b_ = fix("bars", -18.6, -12.2, 0, 3.4, 0.8, 0.95, 0, "railing"); [b_.beam((-1.7, sy * 0.33, 0.92), (1.7, sy * 0.33, 0.92), 0.05, 0.05, OAK) for sy in (-1, 1)]; [b_.beam((x, sy * 0.33, 0), (x, sy * 0.33, 0.92), 0.04, 0.04, STEEL_, up=(1, 0, 0), caps=False) for sy in (-1, 1) for x in (-1.5, 0, 1.5)]; b_.box((-1.7, -0.36, 0), (1.7, 0.36, 0.02), "canvas#26304a@0.1", "z-")
def runner(name, x, y, k, turn): m = fix(f"run.{name}", x, y, k, 0.8, 1.8, 1.3, turn, "steelColumn"); m.box((-0.38, -0.85, 0.05), (0.38, 0.75, 0.2), "paint#3c3f42@0.1"); m.box((-0.26, -0.82, 0.2), (0.26, 0.6, 0.205), "canvas#1f2022@0.1", "z-"); [m.beam((sx * 0.35, 0.65, 0.1), (sx * 0.35, 0.8, 1.2), 0.05, 0.06, STEEL_, up=(1, 0, 0)) for sx in (-1, 1)]; m.box((-0.37, 0.7, 1.1), (0.37, 0.85, 1.32), "paint#3c3f42@0.1"); [m.beam((sx * 0.35, 0.2, 0.95), (sx * 0.35, 0.78, 1.05), 0.035, 0.035, STEEL_) for sx in (-1, 1)]
runner("1", -16.4, -9.9, 0, -q90 * 0) if False else runner("1", -21.5, -9.4 - 0.4, 0, 0.0); runner("2", -20.2, -9.8, 0, 0.0); couch("ph", -16.2, -14.9 - 0.6, 0, 0, CLOTHS[0]); m.box((-24.93, -14.8, FL + 0.4), (-24.92, -13.2, FL + 2.2), "steel#c9d6d8@0.02", "x-"); m.beam((-24.85, -14.8, FL + 1.0), (-24.85, -13.2, FL + 1.0), 0.05, 0.05, OAK)
m.box((-17.9, -8.35, FL), (-16.6, -8.1, FL + 0.9), OAK, "z-") if False else None; r_ = random.Random(5); d_ = fix("dumb", -17.6 - 1.6, -16.4, 0, 1.6, 0.45, 0.8, math.pi, "steelColumn"); [d_.box((-0.8, -0.2, z), (0.8, 0.2, z + 0.04), STEEL_) for z in (0.25, 0.65)]; [d_.tube((-0.65 + i * 0.26, -0.15, z + 0.12), (-0.65 + i * 0.26, 0.15, z + 0.12), 0.05 + 0.006 * i, ("paint#c9584a@0.1", "paint#2b2d30@0.1", "paint#5f8fb8@0.1")[i % 3], 7) for z in (0.25, 0.65) for i in range(6)]
light(-23.5, -21, -11.2, 0, "rooms", 1000); light(-19.2, -16.8, -11.2, 0, "rooms", 1000); light(-23.5, -21, -14.8, 0, "rooms", 900); light(-19.2, -16.8, -14.8, 0, "rooms", 900); placard(O, -18.5, -8.08, 0, -1, "STRETCH", (1, 1), art=1)

# ---- The pharmacy: a counter under a half closed shutter, racks behind, the strong cupboard in the store.
f = Facade(kit, "shut", (HE + 0.02, -4.2), (HE + 0.02, -7.8)); n = f.length; p = f.panel("shutter", 0, n, FL + 1.62, FL + 2.6, "rollDoor", 0.08, 0, kind="door", supports="counter.ph"); g = f.mesh(p, True); [g.box((0, -0.03 - 0.02 * (i % 2), FL + 1.62 + i * 0.098), (n, 0.0 + 0.02 * (i % 2), FL + 1.71 + i * 0.098), "corrugated#b7bbb6@0.2", "x- x+") for i in range(10)]; g.box((0, -0.06, FL + 1.58), (n, 0.05, FL + 1.64), "steel#6d7375@0.1")
def pay(m, w, d, t): m.box((-0.9, -0.1, t), (-0.55, 0.15, t + 0.3), "paint#3c3f42@0.1", "z-"); m.box((0.3, -0.15, t), (0.7, 0.15, t + 0.02), PAPER, "z-"); [m.lathe([(0.03, 0), (0.03, 0.07), (0.035, 0.07), (0.035, 0.1)], (1.0 + i * 0.09, 0.05 * (i % 2), t), "paint#d98f3e@0.05", 6) for i in range(5)]; [m.box((-1.5 + i * 0.12, -0.05, t), (-1.41 + i * 0.12, 0.1, t + 0.14), c, "z-") for i, c in enumerate(("paint#6f9fc4@0.05", "paint#c9584a@0.05", "paint#e9e7dc@0.05"))]
workbench(h, "counter.ph", G_(HE + 0.1, -6.0, -q90), -1.78, -0.25, 1.78, 0.25, FL, 0, top=OAK, h=1.05, body=TEAL, stuff=pay)
for i, y in enumerate((-9.6, -7.9, -3.0)): pillrack(f"d{i}", 5.0, y, 0, -q90, 1.5 if y != -3.0 else 1.6, i)
pillrack("d4", 1.0 + 0.1, -10.8, 0, math.pi, 1.7, 4); pillrack("d5", 3.0 + 0.1, -10.8, 0, math.pi, 1.7, 5, empty=0.3); workbench(h, "disp", O, 1.8, -7.4, 3.2, -5.0, FL, 0, top="paint#e2e6e6@0.05", h=0.95, body="planks#b89a72@0.08", stuff=lambda m, w, d, t: [m.box((-0.5, -0.9 + i * 0.6, t), (-0.1, -0.6 + i * 0.6, t + 0.1), ("paint#6f9fc4@0.05", "paint#e9e7dc@0.05", "paint#c9584a@0.05")[i], "z-") for i in range(3)] + [m.lathe([(0.03, 0), (0.03, 0.07), (0.035, 0.1)], (0.2 + 0.1 * (i % 4), -0.8 + 0.13 * i, t), "paint#d98f3e@0.05", 6) for i in range(11)])
m = b.on(1, -2, FL); chair(O, m, 0.4, -3.6, FL, 2.4); light2(-9.5, -6.5, 2.4, 0, "pharmacy", 1000); light2(-5, -2.4, 2.4, 0, "pharmacy", 800); papers(1.2, -8.8, 0, 9, 1, 31); sign(-1.15, -6.0, 0, "PHARMACY", q90, 2.2, FL + 2.72)
for i, y in enumerate((-12.6, -10.4, -8.2)): pillrack(f"s{i}", 7.2, y, 0, 0, 2.2, 10 + i, both=True, empty=(0, 0.2, 0.4)[i])
for i, y in enumerate((-12.4 + 0.2, -5.0)): pillrack(f"e{i}", 11.15 - 0.02, y, 0, -q90, 2.2, 20 + i)
fridge("ph", 5.65, -5.0 + 1.9, 0, q90); g = fix("strong", 10.95, -9.6 + 0.4 - 0.2, 0, 1.2, 0.7, 1.7, -q90, "metalDoor", health=500); g.box((-0.6, -0.33, 0), (0.6, 0.35, 1.7), "paint#4a5650@0.12", "z-"); g.box((-0.004, -0.336, 0.08), (0.004, -0.33, 1.64), "paint#1f2422@0.1", "y+"); [g.lathe([(0.07, 0), (0.07, 0.0)], (0.15, -0.35, 0.95), STEEL_, 8)]; g.box((0.1, -0.38, 0.85), (0.2, -0.33, 1.05), STEEL_); kit.place("Pharmacy", "Strong cupboard", (10.2, -9.4, FL), "steel, 500 health: medicine for the whole group")
m = b.on(8, -14, FL); [m.box((8.6 + (i % 3) * 0.5, -14.9 + (i // 3) * 0.02, FL + (i // 3) * 0.4), (9.05 + (i % 3) * 0.5, -14.5, FL + 0.39 + (i // 3) * 0.4), "planks#b89a6a@0.12", "z-") for i in range(5)]; light2(-13.5, -10.5, 8.8, 0, "pharmacy", 900); light2(-7.5, -3.5, 8.8, 0, "pharmacy", 900); papers(9.3, -11.6, 0, 6, 0.8, 33)

# ---- Teeth, and the room for courses.
g = fix("dent.chair", 15.2, -4.0, 0, 0.75, 1.9, 1.1, 0.5, "steelColumn"); LEA = "canvas#3f8f84@0.08"; g.lathe([(0.3, 0), (0.3, 0.06), (0.1, 0.1), (0.1, 0.45)], (0, 0, 0), STEEL_, 12); g.box((-0.3, -0.3, 0.45), (0.3, 0.3, 0.6), LEA); g.quad((-0.27, -0.3, 0.6), (0.27, -0.3, 0.6), (0.2, -0.95, 0.35), (-0.2, -0.95, 0.35), LEA, (0, -0.4, 1)); g.quad((-0.27, -0.3, 0.48), (0.27, -0.3, 0.48), (0.2, -0.95, 0.25), (-0.2, -0.95, 0.25), LEA, (0, 0, -1)); g.quad((-0.28, 0.3, 0.6), (0.28, 0.3, 0.6), (0.24, 0.85, 1.1), (-0.24, 0.85, 1.1), LEA, (0, -0.6, 1)); g.quad((-0.28, 0.3, 0.45), (0.28, 0.3, 0.45), (0.24, 0.95, 1.05), (-0.24, 0.95, 1.05), LEA, (0, 0.6, -1)); g.box((-0.12, 0.85, 1.05), (0.12, 0.98, 1.28), LEA); g.tube((0.5, 0.2, 0), (0.5, 0.2, 1.9), 0.03, W_, 6); g.beam((0.5, 0.2, 1.88), (0.1, 0.35, 1.75), 0.04, 0.04, W_); g.box((-0.1, 0.22, 1.66), (0.22, 0.44, 1.76), W_); g.box((-0.06, 0.25, 1.655), (0.18, 0.41, 1.66), "paint#fff4d0@0!0.9"); g.box((0.45, -0.45, 0.95), (0.9, -0.05, 0.98), STEEL_); [g.beam((0.5 + i * 0.09, -0.4, 0.99), (0.52 + i * 0.09, -0.1, 0.99), 0.015, 0.015, "steel#e0e3e3@0.05") for i in range(5)]
cupboard("dent.cup", 13.0, -6.12, 16.8, -6.12, 0, math.pi, 61); m = b.on(18, -4, FL); [m.box((21.8, -4.2 + i * 0.7, FL + 1.2), (21.9, -3.65 + i * 0.7, FL + 1.75), "paint#e8f0ec@0!0.5", "x+") for i in range(3)]; [m.box((21.796, -4.15 + i * 0.7 + j * 0.065, FL + 1.32 + 0.2 * t), (21.8, -4.105 + i * 0.7 + j * 0.065, FL + 1.46 + 0.2 * t), "paint#3c4d55@0.05", "x+") for i in range(3) for j in range(7) for t in (0, 1)]; desk(O, 19.9, -2.6, 0, 0, 14); couch("eye", 20.4, -5.2, 0, q90, CLOTHS[2]); light(13.2, 16.4, -3.2, 0, "rooms"); light(18, 21, -3.8, 0, "rooms"); placard(O, 17.4, CS0 - 0.08, 0, -1, "BRUSH TWICE", (1,), art=0)
g = b.on(12.5, -3, FL); g.lathe([(0.0, 0.0), (0.1, 0.01), (0.12, 0.12), (0.17, 0.3), (0.16, 0.42), (0.0, 0.38)], (12.2, -4.6, FL + 0.75), "paint#f0ece0@0.05", 10); [g.lathe([(0.04, 0), (0.02, -0.3), (0, -0.34)], (12.2 + dx, -4.6 + dy, FL + 0.85), "paint#e2cfae@0.05", 6) for dx, dy in ((-0.08, 0), (0.08, 0.05), (0.02, -0.08))]; g.box((11.95, -4.85, FL), (12.45, -4.35, FL + 0.45), OAK, "z-")
m = b.on(16, -11, FL); r_ = random.Random(8)
for r in range(3):
    for i in range(6): chair(O, m, 13.4 + i * 0.85 + r_.uniform(-0.06, 0.06), -8.0 - r * 1.05, FL, math.pi + r_.uniform(-0.25, 0.25) + (1.2 if (r, i) in ((1, 4), (2, 1)) else 0), "paint#3f8f84@0.1", "canvas#33506a@0.1") if (r, i) not in ((0, 3), (2, 5)) else None
for i, x in enumerate((13.2, 15.0, 16.8)):  # practice dummies on mats
    m.box((x - 0.5, -13.6, FL), (x + 0.5, -11.9, FL + 0.04), "canvas#5f8fb8@0.1", "z-"); m.box((x - 0.2, -13.0, FL + 0.04), (x + 0.2, -12.4, FL + 0.24), "canvas#c9584a@0.1", "z-"); m.lathe([(0.05, 0), (0.1, 0.08), (0.09, 0.2), (0, 0.24)], (x, -13.2, FL + 0.04), "paint#d9b394@0.05", 8)
g = fix("screen", 14.2, -14.95 - 0.1, 0, 2.6, 0.1, 2.4, math.pi, "woodPost") if False else None; G = lab.Frame(21.7, 0, q90); whiteboard(G, b.on(21, -9.0, FL), -13.2 + 0.0, -12.1, 0, FL, 1) if False else None
bones(19.2, -13.6, 0, 2.6, False); bookshelf(O, "edu.b", 20.2, -6.75, 0, 0, 1.2, 9); bookshelf(O, "edu.b2", 12.0, -6.75 + 0.0, 0, 0, 0.9, 10) if False else None; placard(O, 13.6, -6.58, 0, -1, "30 AND 2", (1, 1), 1.1, art=1); placard(O, 16.3, -6.58, 0, -1, "STOP THE BLEED", (1, 1, 1), 1.1); light(13, 16, -8.8, 0, "rooms", 900); light(18, 21, -8.8, 0, "rooms", 900); light(13, 16, -12.8, 0, "rooms", 900); light(18, 21, -12.8, 0, "rooms", 900)
m = b.on(20, -11, FL); tables(O, m, 20.5, -11.4, FL, 1.6, 0.7); [m.box((20.0 + i * 0.35, -11.55, FL + 0.74), (20.25 + i * 0.35, -11.3, FL + 0.8 + 0.05 * i), c, "z-") for i, c in enumerate(("paint#c9382c@0.05", PAPER, "paint#6fae7f@0.05"))]
