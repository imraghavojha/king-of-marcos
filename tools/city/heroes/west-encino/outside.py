# The round court, the ways in, the roof, lamps, cuts and cleared ground of Encino. Runs inside model.py, after rooms.py.
land = terrain(HERE); D0 = G - 0.02; CREAMCONC, BRICKY, SEAT = "concrete#cabf9f@0.4", "brickRed#a0614c@0.4", "stucco#d6ccb6@0.35"
OPEN = []
def paving(name, ring, z=D0, over=BRICKY, deep=0.45):
    xs, ys = [p[0] for p in ring], [p[1] for p in ring]; return kit.slab(name, min(xs), min(ys), max(xs), max(ys), z, deep, "slab", 0, over, None, kind="floor", outline=ring, inside=False)

# ---- The round court: a paved ring round the great oak, with a wall to sit on, open to the lawn on the far side.
BED, OUT = 5.3, 12.6
def reach(t):
    t = t % 360
    if 55 <= t <= 125: return 7.28 / math.sin(math.radians(t))
    return OUT if 125 < t < 235 else R - 0.02
n = 0
for t in range(-125, 235, 10):
    a, c = t, t + 10; e = 1e-3; bands = 3 if min(reach(a + e), reach(c - e)) > 9 else 1
    for i in range(bands):
        r0 = [BED + (reach(q) - BED) * i / bands for q in (a + e, c - e)]; r1 = [BED + (reach(q) - BED) * (i + 1) / bands for q in (a + e, c - e)]
        paving(f"court.{n}", [polar(a, r0[0]), polar(a, r1[0]), polar(c, r1[1]), polar(c, r0[1])], over=CREAMCONC if ((t + 125) // 10) % 3 == 0 else BRICKY); n += 1
class Turned:
    """Draws on a turned panel with points and directions of the building."""
    def __init__(self, p, m): self.p, self.m = p, m
    def quad(self, a, b_, c, d, material, n): t = self.p.yaw; self.m.quad(*[self.p.local(q) for q in (a, b_, c, d)], material, (n[0] * math.cos(t) + n[1] * math.sin(t), -n[0] * math.sin(t) + n[1] * math.cos(t), n[2]))
def low_wall(name, t0, t1, r, z0, z1, thick, build="limestone", back=False):
    """A curved wall to sit on, with a smooth cream cap and a shadow gap under it."""
    k = max(1, round(abs(t1 - t0) / 12))
    for i in range(k):
        a, c = t0 + (t1 - t0) * i / k, t0 + (t1 - t0) * (i + 1) / k; p, q = polar(a, r), polar(c, r); l = math.dist(p, q); yaw = math.atan2(q[1] - p[1], q[0] - p[0]); w = kit.panel(f"{name}.{i}", "parapet", build, ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (z0 + z1) / 2), yaw, 0, (l, z1 - z0, thick), 0); M = w.mesh(); m = Turned(w, M)
        f = [[polar(e, r + o) for e in (a, (a + c) / 2, c)] for o in (-thick / 2, thick / 2)]; g = [[polar(e, r + o) for e in (a, (a + c) / 2, c)] for o in (-thick / 2 - 0.05, thick / 2 + 0.05)]; mid = polar((a + c) / 2)
        for j in range(2):
            for o, sign_ in ((0, -1), (1, 1)): x, y = f[o][j], f[o][j + 1]; dx, dy = x[0] - CX, x[1] - CY; m.quad((*x, z0), (*y, z0), (*y, z1 - 0.12), (*x, z1 - 0.12), STONE, (dx * sign_, dy * sign_, 0)); x, y = g[o][j], g[o][j + 1]; m.quad((*x, z1 - 0.09), (*y, z1 - 0.09), (*y, z1), (*x, z1), SEAT, (dx * sign_, dy * sign_, 0)); m.quad((*x, z1 - 0.09), (*y, z1 - 0.09), (*f[o][j + 1], z1 - 0.12), (*f[o][j], z1 - 0.12), "paint#5d564a@0.3", (0, 0, -1))
            m.quad((*g[0][j], z1), (*g[0][j + 1], z1), (*g[1][j + 1], z1), (*g[1][j], z1), SEAT, (0, 0, 1))
        for e, d in ((0, -1), (2, 1)):
            if (i == 0 and d < 0) or (i == k - 1 and d > 0): m.quad((*f[0][e], z0), (*f[1][e], z0), (*f[1][e], z1), (*f[0][e], z1), STONE, (math.cos(yaw) * d, math.sin(yaw) * d, 0)); m.quad((*g[0][e], z1 - 0.12), (*g[1][e], z1 - 0.12), (*g[1][e], z1), (*g[0][e], z1), SEAT, (math.cos(yaw) * d, math.sin(yaw) * d, 0))
low_wall("bed", -170, 190, BED - 0.12, -0.5, D0 + 0.46, 0.46)
for i, (a, c) in enumerate(((128, 138), (152, 172), (190, 233))): low_wall(f"rim{i}", a, c, OUT - 0.02, -1.5, D0 + 0.47, 0.42)
def radial(t, wide, kind):
    a = polar(t, OUT); o = (math.cos(math.radians(t)), math.sin(math.radians(t))); return way_down(s, land, a, o, wide, D0, always=kind, slope=7.0, over=CREAMCONC, cheeks=STONE if kind == "steps" else None)
OPEN.append(radial(181, 3.7, "steps")); OPEN.append(radial(145, 2.5, "ramp"))
for t in (-8, 28, 215): x, y = polar(t, 11.0); s.lamp(x, y, D0, base=0.0, circuit="court")
for t in (-30, -58, 20, 246): x, y = polar(t, 14.1 if t != 246 else 13.4); s.bench(x, y, D0, math.radians(t - 90))
s.bin(*polar(-20, 14.2), D0); s.bin(*polar(205, 11.4), D0); s.patio(-17.4, -3.4, D0, 0.4); s.patio(-18.0, 9.0, D0, 2.2)
# The stone at the foot of the oak, with the name of the house and its tree.
s.block(CX + 2.6, CY - 4.5, CX + 4.2, CY - 3.9, -0.3, 0.95, STONE, turn=0.75, build="limestone", draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "fieldstone#b9ac92@0.4", "z-"), [m.text(a, (0, -d / 2 - 0.002, e), k, "paint#4a3f30@0.2", 0.003, right=(1, 0, 0), fit=1.4, font="serif") for a, e, k in (("ENCINO", 0.36, 0.2), ("QUERCUS FUSIFORMIS", 0.17, 0.09), ("OLDER THAN THE TOWN", 0.03, 0.08))]))
# Ferns between the roots.
green = next(p for p in kit.panels if p.name == "court.0").mesh((0, 0, 0)); r_ = random.Random(3)
for k in range(9):
    t = 200 + k * 34; x, y = polar(t, r_.uniform(3.4, 4.5)); z0 = land(x, y) - 0.02
    if math.dist((x, y), (CX + 3.4, CY - 4.2)) < 1.1: continue
    for j in range(14):
        a, l, e = j * 2.4 + k, r_.uniform(0.45, 0.7), r_.uniform(0.15, 0.55); c, d = math.cos(a), math.sin(a); mid = (x + c * l * 0.6, y + d * l * 0.6, z0 + e)
        for o in (1, -1): green.face([(x - d * 0.03, y + c * 0.03, z0), (x + d * 0.03, y - c * 0.03, z0), (mid[0] + d * 0.05, mid[1] - c * 0.05, mid[2]), (x + c * l, y + d * l, z0 + e * 0.8), (mid[0] - d * 0.05, mid[1] + c * 0.05, mid[2])], ("paint#66744a@0.2", "paint#56663f@0.2")[j % 2], (0, 0, o))

# ---- The ways in. Every one reaches the ground by a ramp or by steps; no door hangs in the air.
def stoop(name, x0, y0, x1, y1, a, out, wide, kind=None, slope=9.0, over=CREAMCONC, cheeks=None):
    ring = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; paving(name, ring, over=over); OPEN.append(way_down(s, land, a, out, wide, D0, slope=slope, always=kind, over=CREAMCONC, cheeks=cheeks))
# The bus-loop front: a broad landing under a concrete canopy that carries the name.
MX = -18.41
for i, x in enumerate((MX - 4.4, MX - 1.47, MX + 1.47)): paving(f"front.{i}", [(x, -28.1), (x + 2.93, -28.1), (x + 2.93, -24.74), (x, -24.74)], over=(BRICKY, CREAMCONC, BRICKY)[i])
OPEN.append(way_down(s, land, (MX, -28.1), (0, -1), 5.0, D0, slope=11.0, over=CREAMCONC)); OPEN.append(way_down(s, land, (MX + 4.4, -26.4), (1, 0), 1.9, D0, always="ramp", slope=9.0, over=CREAMCONC))
for x in (MX - 3.9, MX + 3.9):
    p = kit.panel(s.name("pylon"), "column", "concrete", (x, -27.5, (3.35 - 0.6) / 2), 0, 0, (0.62, 3.95, 0.62), 0); p.mesh((x, -27.5, 0)).box((-0.31, -0.31, -0.6), (0.31, 0.31, 3.35), STONE, "z- z+"); p.mesh((x, -27.5, 0)).box((-0.35, -0.35, D0), (0.35, 0.35, D0 + 0.35), PRECAST, "z-")
for i in range(3):
    x0 = MX - 4.7 + 9.4 * i / 3; x1 = x0 + 9.4 / 3; p = kit.slab(f"canopy{i}", x0, -28.3, x1, -24.74, 3.85, 0.5, "slab", 1, "membrane#8f8a80@0.4", "stucco#e4dccb@0.2", kind="roof", inside=False, supports=",".join([q.name for q in kit.panels if q.name.startswith("pylon")] + [wall_at(FACE["front"], 0, 29.2 - (x0 + x1) / 2).name])); m = p.mesh((0, 0, 0))
    m.box((x0, -28.36, 3.3), (x1, -28.24, 3.95), PRECAST, "z-" + (" x-" if i else "") + (" x+" if i < 2 else "")); [m.box((x - 0.06, -28.36, 3.3), (x + 0.06, -24.74, 3.95), PRECAST, "z-") for x in ((x0,) if i == 0 else (x1,) if i == 2 else ())]
    m.box(((x0 + x1) / 2 - 0.25, -26.8, 3.31), ((x0 + x1) / 2 + 0.25, -26.3, 3.35), "paint#fff0d0@0!0.6", "z+"); kit.light(((x0 + x1) / 2, -26.5, 3.0), "#ffdfb0", 900, 9, "walk")
    if i == 1: m.text("ENCINO HALL", (MX, -28.362, 3.44), 0.38, "steel#4a4037@0.1", 0.03, right=(1, 0, 0), fit=8.0, font="serif")
stoop("exit", -28.5, -26.9, -26.45, -24.74, (-27.48, -26.9), (0, -1), 2.0, slope=8.0)
stoop("end", -36.2, -14.9, -34.3, -12.3, (-36.2, -13.6), (-1, 0), 2.4, "steps", cheeks=STONE)
stoop("lawnpad", -31.4, 18.2, -29.42, 21.2, (-31.4, 19.7), (-1, 0), 2.8, slope=9.0)
for i, x in enumerate((-2.1, 0.0)): paving(f"com.{i}", [(x, 31.34), (x + 2.05, 31.34), (x + 2.05, 33.6), (x, 33.6)], over=(BRICKY, CREAMCONC)[i])
OPEN.append(way_down(s, land, (-0.05, 33.6), (0, 1), 3.4, D0, slope=10.0, over=CREAMCONC))
stoop("b1", 30.1, 18.4, 31.9, 21.6, (31.9, 20.0), (1, 0), 2.6, "ramp", 9.0); stoop("b2", 29.97, -15.0, 31.7, -12.0, (31.7, -13.5), (1, 0), 2.6, "ramp", 9.0)
def hood(name, x0, y0, x1, y1, w):  # a small steel roof over a side door
    p = kit.slab(name, x0, y0, x1, y1, 3.32, 0.14, "metalSheet", 0, BRONZE, "stucco#e4dccb@0.2", kind="roof", inside=False, supports=w.name); p.mesh((0, 0, 0)).box((x0, y0, 3.12), (x1, y1, 3.32), BRONZE, "z- z+")
hood("hood.com", -1.6, 31.34, 1.5, 32.7, wall_at(FACE["comanche"], 0, 20.3)); hood("hood.b1", 30.1, 18.6, 31.3, 21.4, wall_at(FACE["bump1"], 0, 1.77)); hood("hood.b2", 29.97, -14.9, 31.2, -12.1, wall_at(FACE["bump2"], 0, 1.71)); hood("hood.lawn", -30.7, 18.3, -29.42, 21.1, wall_at(FACE["lawn"], 0, 7.6)); hood("hood.end", -35.6, -15.0, -34.3, -12.2, wall_at(FACE["end"], 0, 11.12)); hood("hood.exit", -28.4, -25.9, -26.55, -24.74, wall_at(FACE["front"], 0, 29.2 + 27.48))
def wall_lamp(f, u, z, k=0, circuit="walk"):
    m = f.mesh(wall_at(f, k, u)); m.box((u - 0.11, 0.08, z - 0.2), (u + 0.11, 0.26, z + 0.2), BRONZE); m.box((u - 0.08, 0.1, z - 0.23), (u + 0.08, 0.24, z - 0.2), "paint#ffe3b0@0!0.7", "z+"); m.box((u - 0.03, 0.0, z - 0.05), (u + 0.03, 0.1, z + 0.05), BRONZE); kit.light((*f.point(u, 0.5)[:2], z - 0.3), "#ffd9a0", 700, 9, circuit)
for n, u in (("front", FRONT * 1), ("front", FRONT * 5), ("front", FRONT * 8), ("front", FRONT * 13), ("comanche", 18.1), ("comanche", 36.0), ("comanche", 45.0), ("drive2", 4.4), ("drive2", 17.0), ("drive2", 25.8), ("lawn", 5.3), ("court", 2.6), ("end", 14.0)): wall_lamp(FACE[n], u, 2.95)

# ---- What stands about: bicycles at the bus loop, benches, a sign where the walk forks, beds along the walls.
def racks(x, y, n, turn=0.0):
    F = Frame(x, y, turn)
    for i in range(n):
        c = F((i - (n - 1) / 2) * 0.9, 0); g = land(*c); p = kit.panel(s.name("rack"), "rail", "railing", (*c, g + 0.42), turn + math.pi / 2, 0, (0.8, 0.84, 0.06), 0); m = p.mesh((*c, g)); pts = [(-0.35, 0, -0.1), (-0.35, 0, 0.6), (-0.22, 0, 0.8), (0.22, 0, 0.8), (0.35, 0, 0.6), (0.35, 0, -0.1)]; [m.tube(a, e, 0.026, GALV, 6, caps=False) for a, e in zip(pts, pts[1:])]
def bicycle(x, y, turn, colour, lean=0.12):
    g = land(x, y); p = kit.panel(s.name("bicycle"), "rail", "railing", (x, y, g + 0.5), turn, 0, (1.7, 1.0, 0.1), 0); m = p.mesh((x, y, g)); T_ = lambda u, z: (u, z * lean, z)
    for u in (-0.52, 0.52):
        ring = [T_(u + 0.33 * math.cos(i * math.pi / 7), 0.34 + 0.33 * math.sin(i * math.pi / 7)) for i in range(14)]; [m.tube(ring[i], ring[(i + 1) % 14], 0.02, "paint#17181a@0.3", 4, caps=False) for i in range(14)]; [m.tube(T_(u, 0.34), ring[i], 0.004, STEELY, 3, caps=False) for i in range(0, 14, 2)]
    for a, e in (((-0.52, 0.34), (-0.12, 0.3)), ((-0.12, 0.3), (0.38, 0.78)), ((-0.24, 0.78), (0.38, 0.8)), ((-0.12, 0.3), (-0.26, 0.86)), ((-0.24, 0.78), (-0.52, 0.34)), ((0.36, 0.92), (0.52, 0.34))): m.tube(T_(*a), T_(*e), 0.017, colour, 5, caps=False)
    m.box((-0.38, 0.05, 0.86), (-0.14, 0.17, 0.91), IRON); m.beam((0.38, -0.15, 0.95), (0.38, 0.37, 0.95), 0.025, 0.025, IRON)
racks(-5.4, -27.6, 6); racks(-33.4, 24.4, 4, math.pi / 2)
for x, c, l in ((-7.3, "paint#3f6b8a@0.2", 0.1), (-4.6, "paint#8a3a34@0.25", -0.1), (-3.6, "paint#cfcabd@0.2", 0.12)): bicycle(x, -27.62, math.pi / 2, c, l)
s.totem(-12.4, -28.9, land(-12.4, -28.9), 0.0, "ENCINO HALL", ("LECTURE HALLS 101 102", "ROUND COURT BEHIND"))
def bed(x0, y0, x1, y1, seed): g = min(land(x, y) for x in (x0, x1) for y in (y0, y1)); s.planter(x0, y0, x1, y1, g, D0 + 0.42 - g, STONE, SEAT, seed=seed, thick=0.3)
bed(-11.0, -26.5, -6.8, -25.0, 3); bed(0.8, -26.4, 5.4, -25.0, 5); bed(12.6, -26.4, 18.4, -25.0, 7); bed(3.4, 31.7, 8.6, 33.0, 9); bed(-14.0, 31.7, -8.6, 33.0, 11)
for x, y, t in ((8.8, -27.4, 0.0), (22.0, -27.2, 0.0), (-6.0, 33.2, math.pi), (11.4, 33.0, math.pi)): s.bench(x, y, land(x, y), t)
s.bin(-13.2, -27.2, land(-13.2, -27.2)); s.bin(2.6, 34.4, land(2.6, 34.4)); s.lamp(-9.4, -29.6, land(-9.4, -29.6)); s.lamp(14.4, -29.2, land(14.4, -29.2)); s.lamp(-6.0, 35.6, land(-6.0, 35.6)); s.lamp(-36.8, 17.0, land(-36.8, 17.0))
# The service side: the transformer, the gas meter, two bins on wheels, vents of the plant room.
def transformer(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2 + 0.12), (w / 2, d / 2, t / 2), "paint#5d6f5c@0.3", "z-"); m.box((-w / 2 - 0.15, -d / 2 - 0.15, -t / 2 - 0.4), (w / 2 + 0.15, d / 2 + 0.15, -t / 2 + 0.12), CONC, "z-"); m.box((w / 2, -0.01, -t / 2 + 0.2), (w / 2 + 0.012, 0.01, t / 2 - 0.1), IRON); m.box((w / 2, -0.35, 0.1), (w / 2 + 0.012, -0.1, 0.32), "paint#e0b23a@0.1"); small(m, "DANGER", (w / 2 + 0.013, -0.225, 0.2), 0.05, IRON, (0, 1, 0), fit=0.24)
g = land(32.6, 4.0); s.block(31.6, 3.0, 33.4, 4.9, g, g + 1.55, CONC, build="metalSheet", draw=transformer)
for i, y in enumerate((8.4, 10.0)): g = land(31.0, y); s.block(30.4, y - 0.6, 31.6, y + 0.6, g, g + 1.35, "paint#3b5a46@0.3", build="metalSheet", draw=lambda m, w, d, t, i=i: (m.upright([(-w / 2 + 0.08, -t / 2 + 0.18), (w / 2 - 0.08, -t / 2 + 0.18), (w / 2, t / 2 - 0.12), (-w / 2, t / 2 - 0.12)], -d / 2, ("paint#3b5a46@0.3", "paint#33507a@0.3")[i], -1), m.upright([(-w / 2 + 0.08, -t / 2 + 0.18), (w / 2 - 0.08, -t / 2 + 0.18), (w / 2, t / 2 - 0.12), (-w / 2, t / 2 - 0.12)], d / 2, ("paint#3b5a46@0.3", "paint#33507a@0.3")[i], 1), [m.face([(o * (w / 2 - 0.08), -d / 2, -t / 2 + 0.18), (o * (w / 2 - 0.08), d / 2, -t / 2 + 0.18), (o * w / 2, d / 2, t / 2 - 0.12), (o * w / 2, -d / 2, t / 2 - 0.12)], ("paint#3b5a46@0.3", "paint#33507a@0.3")[i], (o, 0, 0)) for o in (-1, 1)], m.box((-w / 2 - 0.03, -d / 2 - 0.03, t / 2 - 0.12), (w / 2 + 0.03, d / 2 + 0.03, t / 2), "paint#26282b@0.3"), [m.tube((x, y_ - 0.05, -t / 2 + 0.09), (x, y_ + 0.05, -t / 2 + 0.09), 0.09, IRON, 8) for x in (-0.45, 0.45) for y_ in (-0.45, 0.45)]))
f = FACE["drive2"]
for u in (11.0, 15.4): m = f.mesh(wall_at(f, 0, u)); m.box((u - 0.7, 0.02, 0.5), (u + 0.7, 0.07, 0.62), GALV); [m.box((u - 0.7, 0.02, 0.62 + i * 0.1), (u + 0.7, 0.06 - 0.01 * (i % 2), 0.66 + i * 0.1), GALV) for i in range(3)]
m = f.mesh(wall_at(f, 0, 19.6)); m.tube((19.6, 0.16, -0.3), (19.6, 0.16, 0.9), 0.03, "paint#c9a13a@0.3", 6); m.tube((19.6, 0.16, 0.9), (20.1, 0.16, 0.9), 0.03, "paint#c9a13a@0.3", 6); m.box((19.85, 0.04, 0.55), (20.2, 0.3, 0.95), "paint#8d9092@0.3")

# ---- The roof: white domes in rows over the core (they show on the aerial picture), plant, ducts, the hatch.
under = lambda x, y: min((p for p in kit.panels if p.name.startswith("roof.")), key=lambda p: math.dist(p.center[:2], (x, y))).name
def roof_box(name, x0, y0, x1, y1, high, build, draw, z=ROOF): p = kit.panel(name, "parapet", build, ((x0 + x1) / 2, (y0 + y1) / 2, z + high / 2), 0, 0, (x1 - x0, high, y1 - y0), 3, supports=under((x0 + x1) / 2, (y0 + y1) / 2)); draw(p.mesh((*p.center[:2], z)), x1 - x0, y1 - y0, high); return p
def dome(m, w, d, t):
    m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, t * 0.55), "paint#dad8d0@0.35", "z- z+"); rings = [[(sx * w / 2 * k, sy * d / 2 * k, z) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for k, z in ((1.03, t * 0.55), (0.92, t * 0.8), (0.55, t * 0.97))]
    for a, c in zip(rings, rings[1:]): [m.quad(a[i], a[(i + 1) % 4], c[(i + 1) % 4], c[i], "paint#f1f1ea@0.15!0.05", (a[i][0] + a[(i + 1) % 4][0], a[i][1] + a[(i + 1) % 4][1], 0.6)) for i in range(4)]
    m.face(rings[-1], "paint#f1f1ea@0.15!0.05", (0, 0, 1))
DOMES = [(x, y) for x in (4.4, 8.6, 12.8) for y in (-9.4, -6.5, -3.6, 9.2, 12.0, 14.8)] + [(-2.2, -3.0), (-2.2, 5.0), (-2.4, 12.6), (18.66, -8.4), (18.66, 0.0), (18.66, 9.0)]
for i, (x, y) in enumerate(DOMES):
    roof_box(f"dome{i}", x - 0.6, y - 0.6, x + 0.6, y + 0.6, 0.55, "drywall", dome); m = b.above(x, y, T); m.box((x - 0.5, y - 0.5, ROOF - 0.62), (x + 0.5, y + 0.5, ROOF - 0.3), "paint#efece4@0.1", "z- z+"); m.face([(x - 0.46, y - 0.46, ROOF - 0.6), (x + 0.46, y - 0.46, ROOF - 0.6), (x + 0.46, y + 0.46, ROOF - 0.6), (x - 0.46, y + 0.46, ROOF - 0.6)], "paint#dfe9f0@0!0.35", (0, 0, -1))
def unit(m, w, d, t):
    m.box((-w / 2, -d / 2, 0.0), (w / 2, d / 2, 0.22), IRON, "z-"); m.box((-w / 2, -d / 2, 0.22), (w / 2, d / 2, t), "paint#c9c7bd@0.4", "z-")
    for i in range(round(w / 0.9)): x = -w / 2 + 0.1 + i * 0.9; m.box((x, -d / 2 - 0.015, 0.35), (x + 0.75, -d / 2, t - 0.15), "paint#a9a89f@0.4", "y+"); [m.box((x + 0.05, -d / 2 - 0.03, 0.45 + j * 0.16), (x + 0.7, -d / 2 - 0.015, 0.5 + j * 0.16), "paint#6d6f70@0.4", "y+") for j in range(int((t - 0.6) / 0.16)) if i % 2 == 0]
    for x in (-w / 4, w / 4): m.lathe([(0.5, t), (0.5, t + 0.12), (0.44, t + 0.12), (0.4, t + 0.02), (0, t + 0.03)], (x, 0, 0), IRON, 12); [m.beam((x - 0.42 * math.cos(a), -0.42 * math.sin(a), t + 0.09), (x + 0.42 * math.cos(a), 0.42 * math.sin(a), t + 0.09), 0.08, 0.02, "paint#8f9294@0.3") for a in (0.4, 1.97)]
for i, (x, y) in enumerate(((22.6, -6.0), (22.6, 4.2), (-9.0, -17.6), (4.6, 24.6), (13.0, -18.6))): roof_box(f"plant{i}", x - 1.8, y - 0.95, x + 1.8, y + 0.95, 1.5, "metalSheet", unit)
def duct(m, w, d, t):
    m.box((-w / 2, -d / 2, 0.35), (w / 2, d / 2, t), GALV); n = max(2, int(d / 1.5))
    for i in range(n): y = -d / 2 + 0.3 + i * (d - 0.6) / (n - 1); m.box((-w / 2 - 0.02, y - 0.03, 0.0), (w / 2 + 0.02, y + 0.03, 0.35), IRON, "z-"); m.box((-w / 2 - 0.02, y - 0.02, 0.35), (w / 2 + 0.02, y + 0.02, t + 0.02), IRON, "z-")
roof_box("duct0", 22.3, -5.0, 22.9, 3.2, 0.85, "metalSheet", duct); roof_box("duct1", 4.3, 18.6, 4.9, 23.6, 0.85, "metalSheet", duct)
for i, (x, y) in enumerate(((7.0, 3.4), (12.4, 3.4), (12.4, 5.2), (2.2, 28.6), (-14.2, 24.4), (-22.0, -19.6), (24.6, 12.6))): roof_box(f"vent{i}", x - 0.22, y - 0.22, x + 0.22, y + 0.22, 0.9, "metalSheet", lambda m, w, d, t: (m.lathe([(0.24, 0), (0.13, 0.1), (0.12, t - 0.3)], (0, 0, 0), GALV, 10), m.lathe([(0.2, t - 0.32), (0.22, t - 0.16), (0.12, t), (0, t)], (0, 0, 0), GALV, 10), m.lathe([(0.12, t - 0.3), (0.2, t - 0.32)], (0, 0, 0), IRON, 10)))
def lift_house(m, w, d, t): m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, t), BUFF, "z-"); m.box((-w / 2 - 0.08, -d / 2 - 0.08, t - 0.18), (w / 2 + 0.08, d / 2 + 0.08, t + 0.02), PRECAST); m.box((w / 2, -0.4, 0.6), (w / 2 + 0.03, 0.4, 1.3), IRON)
roof_box("lifthouse", 0.1, 2.1, 2.7, 6.4, 1.5, "brick", lift_house)
# The way out on to the roof: the head of stair B, with a steel door left open.
hx0, hy0, hx1, hy1 = HATCH; HT = ROOF + 2.45
def side(name, a, c, opening=None):
    l = math.dist(a, c); yaw = math.atan2(c[1] - a[1], c[0] - a[0]); p = kit.panel(name, "wall", "metalSheet", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (ROOF + HT) / 2), yaw, 0, (l, HT - ROOF, 0.12), 3, opening=opening, supports=under((a[0] + c[0]) / 2, (a[1] + c[1]) / 2)); m = p.mesh((*p.center[:2], ROOF)); mi = p.mesh((*p.center[:2], ROOF), True); q = HT - ROOF
    for o, g, mat in ((-1, m, "corrugated#8f8f86@0.35"), (1, mi, "paint#cfcabd@0.2")):
        for u0, u1, z0, z1 in ([(-l / 2, l / 2, 0, q)] if not opening else [(-l / 2, opening[0], 0, q), (opening[2], l / 2, 0, q), (opening[0], opening[2], 2.12, q)]): g.upright([(u0, z0), (u1, z0), (u1, z1), (u0, z1)], 0.06 * o, mat, o)
    return p, m
a0, a1, c0, c1 = hx0 - 0.1, hx1 + 0.1, hy0 - 0.85, hy1 + 0.1
w0, w1 = a1 - a0, c1 - c0
side("hut.w", (a0, c1), (a0, c0)); side("hut.e", (a1, c0), (a1, c1)); side("hut.s", (a1, c1), (a0, c1)); p, m = side("hut.n", (a0, c0), (a1, c0), [-0.6, -1.225, 0.6, 2.12 - 1.225])
for x in (-0.64, 0.6): m.box((x, -0.09, 0), (x + 0.04, 0.09, 2.16), IRON, "z-")
m.box((-0.64, -0.09, 2.12), (0.64, 0.09, 2.16), IRON); m.box((0.62, -1.2, 0.02), (0.67, -0.07, 2.1), "paint#6b2a2c@0.3"); m.box((0.55, -1.1, 1.0), (0.62, -1.0, 1.15), STEELY); small(m, "ROOF", (0, -0.092, 2.22), 0.12, CREAM, (1, 0, 0), fit=1.0)
p = kit.slab("hut.roof", a0 - 0.12, c0 - 0.4, a1 + 0.12, c1 + 0.12, HT + 0.12, 0.12, "metalSheet", 3, "membrane#8f8a80@0.4", "paint#cfcabd@0.2", kind="roof", inside=False, supports="hut.w,hut.e,hut.s"); kit.light(((a0 + a1) / 2, c0 + 0.9, HT - 0.4), "#e8f0ff", 400, 7, "stairs"); kit.light(((a0 + a1) / 2, c0 - 0.7, HT - 0.3), "#ffd9a0", 500, 9, "walk"); m.box((-0.12, -0.2, 2.35), (0.12, -0.06, 2.42), "paint#ffe3b0@0!0.6")

# Where the corridors' lower ceilings meet the high gallery, a plain bulkhead closes the step.
for k in range(3):
    z0, z1 = CEILING(k), (LEVELS + [ROOF])[k + 1] - 0.3
    for a, c, n_, cells in (((-33.2, -12.0), (0.0, -12.0), (0, 1, 0), 8), ((-29.4, Y55), (0.0, Y55), (0, -1, 0), 7), ((0.0, -1.0), (0.0, 2.0), (-1, 0, 0), 1)):
        for i in range(cells): p_, q_ = [(a[0] + (c[0] - a[0]) * e / cells, a[1] + (c[1] - a[1]) * e / cells) for e in (i, i + 1)]; m = b.above(p_[0] * 0.5 + q_[0] * 0.5 + n_[0] * 0.3, (p_[1] + q_[1]) / 2 + n_[1] * 0.3, LEVELS[k]); m.quad((*p_, z0), (*q_, z0), (*q_, z1), (*p_, z1), PLASTER, n_); m.quad((*p_, z0), (*q_, z0), (q_[0] + n_[0] * 0.03, q_[1] + n_[1] * 0.03, z0 + 0.08), (p_[0] + n_[0] * 0.03, p_[1] + n_[1] * 0.03, z0 + 0.08), OAK, n_)

# What the glass wall shows from the court belongs to the outside of the house.
for p in kit.panels:
    x, y, _ = p.center
    if x < 0.3 and math.dist((x, y), (CX, CY)) > R - 1 and -12.5 < y < Y55 + 0.3 and x > -14: p.meshes = {(o, False, tag_ + "shell" if i else tag_): m for (o, i, tag_), m in p.meshes.items()}

# ---- Ground, plants, and the openings that are meant to be open.
inset = [(-33.9, -24.35), (28.85, -24.35), (28.85, 30.95), (-20.0, 30.95), (-20.0, 26.3), (-24.6, 26.3), (-24.6, 21.8), (-29.0, 21.8), (-29.0, 12.5), (-19.8, 12.5), *[polar(t, R + 0.4) for t in range(50, -126, -12)], (-33.9, -8.2)]
circle = lambda r, step=20: [[round(v, 2) for v in polar(t, r)] for t in range(0, 360, step)]
yard = [polar(t, reach(t + 1e-3)) for t in range(-125, 235, 10)]
box = lambda x0, y0, x1, y1: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
save_info(kit, cuts=[cut_ring(kit, inset, G - 0.55), cut_ring(kit, yard, -0.14), cut_box(kit, MX - 4.4, -28.0, MX + 4.4, -24.6, 0.0), cut_box(kit, 30.1, 18.4, 31.9, 21.6, -0.1), cut_box(kit, 29.97, -15.0, 31.7, -12.0, -0.1)],
    open=[[round(v, 2) for v in q] for q in [[min(a[0], c[0]) - 0.35, min(a[1], c[1]) - 0.1, G - 0.1, max(a[0], c[0]) + 0.35, max(a[1], c[1]) + 0.1, ROOF - 0.2] for a, c in ((polar(t), polar(t + 10)) for t in range(-45, 45, 10))] + [[MX - 1.4, -25.0, G - 0.1, MX + 1.4, -24.2, 2.9], [-34.6, -14.7, G - 0.1, -33.8, -12.5, 2.9], [-25.4, -11.0, G - 0.1, -23.2, -10.2, 2.9], [-25.6, 11.8, G - 0.1, -23.4, 12.6, 2.9], [-29.7, 18.6, G - 0.1, -29.0, 20.8, 2.9], [-1.2, 30.8, G - 0.1, 1.0, 31.6, 2.9], [29.6, 18.9, G - 0.1, 30.3, 21.1, 2.9], [29.5, -14.6, G - 0.1, 30.2, -12.4, 2.9], [hx0, hy0 - 1.1, ROOF - 0.1, hx1, hy0 - 0.7, HT]]],
    clear=[[circle(16.5), circle(4.4)], box(-24.6, -36.0, -10.0, -24.4), box(20.5, 31.2, 42.0, 47.0), box(29.1, 21.6, 42.0, 31.4), box(-29.0, -29.6, -26.0, -24.4), box(-43.0, -15.6, -34.0, -11.6), box(-37.6, 17.4, -29.2, 22.0), box(-3.0, 31.0, 3.0, 40.0), box(29.8, 11.0, 36.0, 22.4), box(29.8, -15.6, 35.4, -11.4), box(-9.0, -28.8, 6.0, -24.4), box(12.0, -28.0, 24.0, -24.4), box(3.0, 31.2, 13.0, 34.0), box(-15.0, 31.2, -5.0, 34.0), box(-42.5, 9.5, -33.0, 15.5), box(30.0, 2.0, 34.0, 11.0), box(-34.8, 21.6, -32.0, 27.0)])
for g_, n, p, note in (
    ("Outside", "Round court", (-17.0, 2.0, D0), "the oak in the middle, the glass wall and its stair beside you"), ("Outside", "Steps from the court to the lawn", (*polar(181, 13.6), -0.3), ""), ("Outside", "Ramp from the court to the lawn", (*polar(145, 14.5), -0.2), ""), ("Outside", "Bus-loop landing", (MX, -27.0, D0), "canopy with the name, ramp and front to the walk"), ("Outside", "Bicycle racks", (-9.4, -28.0, land(-9.4, -28.0)), ""), ("Outside", "Comanche door", (-0.05, 33.0, D0), "toward McCoy"), ("Outside", "Service drive, upper door", (31.0, 20.0, D0), ""), ("Outside", "Service drive, lower door", (31.0, -13.5, D0), ""), ("Outside", "Lawn door", (-30.6, 19.7, D0), ""), ("Outside", "West end door", (-35.4, -13.6, D0), ""),
    ("Ground floor", "Lobby", (-18.4, -17.0, G), "information desk, sofas, vending machines"), ("Ground floor", "Glass gallery and the oak mural", (-4.0, -6.0, G), ""), ("Ground floor", "Foot of the sweeping stair", (*polar(33, 17.0), G), "one curve from the ground to the third floor"), ("Ground floor", "Lift lobby", (-1.4, 4.2, G), ""), ("Ground floor", "The Acorn, coffee counter", (-18.4, 25.6, G), ""), ("Ground floor", "Lockers by hall 101", (9.4, -13.6, G), ""), ("Ground floor", "Back corridor", (18.6, 3.0, G), "stores under both halls"), ("Ground floor", "Classroom 104", (-3.0, -16.4, G), ""),
    ("Second floor", "Gallery", (-4.0, 0.0, U), ""), ("Second floor", "Back doors of the halls", (18.6, -6.0, U), "you come out above the last row"), ("Second floor", "Quiet study", (-23.0, 20.0, U), ""), ("Third floor", "Reading room", (8.0, -6.5, T), "under nine roof domes"), ("Third floor", "Graduate desks", (4.4, 9.2, T), ""), ("Third floor", "Staff room", (-16.0, 26.4, T), ""), ("Outside, on the roof", "Head of the back stair", ((hx0 + hx1) / 2, hy0 - 1.2, ROOF), "the only way up here"), ("Outside, on the roof", "Above the court", (-7.0, 4.8, ROOF), "")): kit.place(g_, n, p, note)
h.finish()
