# One thing on each floor that you would tell a friend about. Runs inside model.py after dress.py.
# Level 1: the bank's old vault door. Level 2: the ticker and the wall of screens (dress.py). Level 3: the opening bell.
# Level 4: an abacus as tall as a door, set to the year. Level 5: three hundred coins under the skylight, seen from beside them (dress.py).
IRONW, BRASS, DARKW = "steel#8f9497@0.15", "paint#b88a3a@0.1", "paint#33373a@0.1"

# ---- Level 1. A round door, 2.3 m across and a hand thick, stands open in a steel arch. It has not been shut for years.
Z = L[0]; VX, VR, VZ = 1.6, 1.15, 1.3
arch_ = [(VX + VR * math.cos(math.pi * i / 10), Z + VZ + VR * math.sin(math.pi * i / 10)) for i in range(11)]; m = on(VX, 7.6, 0)
for y, o in ((GN - 0.17, -1), (GN + 0.17, 1)):
    for (x0, z0), (x1, z1) in zip(arch_, arch_[1:]): m.quad((x0, y, z0), (x1, y, z1), (x1, y, Z + 2.85), (x0, y, Z + 2.85), IRONW, (0, o, 0))
    for s_ in (-1, 1): m.quad((VX + s_ * (VR - 0.004), GN - 0.17, Z), (VX + s_ * (VR - 0.004), GN + 0.17, Z), (VX + s_ * (VR - 0.004), GN + 0.17, Z + VZ), (VX + s_ * (VR - 0.004), GN - 0.17, Z + VZ), DARKW, (-s_, 0, 0)) if o > 0 else None; m.quad((VX + s_ * VR, y, Z), (VX + s_ * (VR + 0.35), y, Z), (VX + s_ * (VR + 0.35), y, Z + 2.85), (VX + s_ * VR, y, Z + 2.85), IRONW, (0, o, 0))
    m.box((VX - VR - 0.35, min(y, y - o * 0.02), Z + 2.85), (VX + VR + 0.35, max(y, y - o * 0.02), Z + 2.87), IRONW, "y- y+")
for (x0, z0), (x1, z1) in zip(arch_, arch_[1:]): m.quad((x0, GN - 0.17, z0), (x1, GN - 0.17, z1), (x1, GN + 0.17, z1), (x0, GN + 0.17, z0), DARKW, (VX - (x0 + x1) / 2, 0, Z + VZ - (z0 + z1) / 2))
def vault(m):
    """Drawn with its hinge side at -y, its face with the wheel toward -x, standing on z 0."""
    c = (0.0, 0.0, VZ); m.tube((-0.17, 0, VZ), (0.03, 0, VZ), VR + 0.03, IRONW, 24); m.tube((0.03, 0, VZ), (0.2, 0, VZ), VR - 0.09, "steel#a7abad@0.1", 24)
    ring = lambda r, x, n, i: (x, r * math.cos(2 * math.pi * i / n), VZ + r * math.sin(2 * math.pi * i / n))
    for i in range(12): a, e = ring(VR - 0.12, 0.115, 12, i + 0.5), ring(VR + 0.0, 0.115, 12, i + 0.5); m.tube(a, e, 0.045, BRASS, 6)
    for i in range(16): m.face([ring(0.86, -0.175, 16, i), ring(0.86, -0.175, 16, i + 1), ring(0.94, -0.175, 16, i + 1), ring(0.94, -0.175, 16, i)], BRASS, (-1, 0, 0))
    m.tube((-0.17, 0, VZ), (-0.36, 0, VZ), 0.09, BRASS, 8)
    for i in range(12): m.beam(ring(0.36, -0.33, 12, i), ring(0.36, -0.33, 12, i + 1), 0.035, 0.035, BRASS, up=(1, 0, 0), caps=False)
    for i in range(5): m.beam((-0.33, 0, VZ), ring(0.47, -0.33, 5, i), 0.03, 0.03, BRASS, up=(1, 0, 0))
    m.tube((-0.17, -0.45, VZ + 0.5), (-0.24, -0.45, VZ + 0.5), 0.09, DARKW, 10); m.tube((-0.24, -0.45, VZ + 0.5), (-0.27, -0.45, VZ + 0.5), 0.05, BRASS, 8)
    m.text("CANTU LOCK AND SAFE  1911", (-0.176, 0, VZ - 0.66), 0.075, "paint#2b2e30@0.1", 0.003, right=(0, -1, 0), fit=0.95)
    for z_ in (VZ - 0.55, VZ + 0.55): m.box((-0.12, -VR - 0.3, z_ - 0.16), (0.12, -VR + 0.35, z_ + 0.16), DARKW)
    m.tube((0, -VR - 0.2, VZ - 0.9), (0, -VR - 0.2, VZ + 0.9), 0.08, IRONW, 8)
q_ = kit.panel("vaultdoor", "parapet", "metalSheet", (3.02, GN + 0.4 + VR, Z + 1.24), HP, 0, (2.5, 2.48, 0.4), 0); vault(q_.mesh((3.02, GN + 0.4 + VR, Z), True))
# Deposit boxes along the wall, a few of them pulled out.
dx, m = 10.55, on(10.2, 13.2, 0); y0, y1, z0, z1, NY, NZ = 11.1, 15.7, Z + 0.25, Z + 2.35, 14, 8; qq = lambda y, z, o=0.0: (dx - 0.02 - o, y, z)
m.box((dx - 0.02, y0 - 0.08, Z), (dx + 0.0, y1 + 0.08, z1 + 0.08), "paint#8a7443@0.15", "z- x+")
for i in range(NY + 1): y = y0 + (y1 - y0) * i / NY; m.face([qq(y - 0.008, z0, 0.004), qq(y + 0.008, z0, 0.004), qq(y + 0.008, z1, 0.004), qq(y - 0.008, z1, 0.004)], "paint#3a3122@0.1", (-1, 0, 0))
for j in range(NZ + 1): z = z0 + (z1 - z0) * j / NZ; m.face([qq(y0, z - 0.008, 0.004), qq(y1, z - 0.008, 0.004), qq(y1, z + 0.008, 0.004), qq(y0, z + 0.008, 0.004)], "paint#3a3122@0.1", (-1, 0, 0))
for i in range(NY):
    for j in range(NZ):
        y, z = y0 + (y1 - y0) * (i + 0.5) / NY, z0 + (z1 - z0) * (j + 0.5) / NZ
        if (i * 7 + j * 5) % 23 == 0: m.box((dx - 0.34, y - 0.14, z - 0.1), (dx - 0.02, y + 0.14, z + 0.1), "paint#a08850@0.15", "x+ z+"); m.face([qq(y - 0.13, z + 0.06, 0.0), qq(y + 0.13, z + 0.06, 0.0), qq(y + 0.13, z + 0.06, 0.32), qq(y - 0.13, z + 0.06, 0.32)], "paint#2a241a@0.2", (0, 0, 1))
        else: m.face([qq(y - 0.03, z - 0.04, 0.004), qq(y + 0.03, z - 0.04, 0.004), qq(y + 0.03, z + 0.0, 0.004), qq(y - 0.03, z + 0.0, 0.004)], "paint#d0b06a@0.1", (-1, 0, 0))

# ---- Level 3. The bell on the balcony opens the trading day. Whoever founded a firm that term rings it.
Z = L[2]
def bell(m):
    for o in (-1, 1): m.box((o * 0.5 - 0.05, -0.07, 0), (o * 0.5 + 0.05, 0.07, 1.72), "planks#5d3c28@0.1", "z-"); m.box((o * 0.5 - 0.09, -0.26, 0), (o * 0.5 + 0.09, 0.26, 0.1), "planks#5d3c28@0.1", "z-")
    m.box((-0.62, -0.08, 1.72), (0.62, 0.08, 1.86), "planks#5d3c28@0.1"); m.tube((0, 0, 1.6), (0, 0, 1.72), 0.035, DARKW, 6, caps=False)
    m.lathe([(0.37, 0.86), (0.35, 0.92), (0.27, 1.02), (0.22, 1.2), (0.2, 1.42), (0.13, 1.56), (0.0, 1.6)], (0, 0, 0), BRASS, 16); m.face([(0.33 * math.cos(-i * math.pi / 5), 0.33 * math.sin(-i * math.pi / 5), 0.9) for i in range(10)], "paint#4a3818@0.2", (0, 0, -1)); m.lathe([(0.0, 0.74), (0.06, 0.8), (0.03, 0.9)], (0, 0, 0), DARKW, 6)
    m.tube((0, 0, 0.8), (0.06, -0.1, 0.42), 0.012, "canvas#7a1f24@0.1", 5); m.box((-0.34, 0.081, 1.745), (0.34, 0.09, 1.835), "paint#d0b06a@0.1", "y-"); m.text("FIRST BELL", (0, 0.092, 1.79), 0.055, "paint#2a2018@0.1", 0.002, right=(-1, 0, 0), fit=0.6)
    m.box((-0.34, -0.09, 1.745), (0.34, -0.081, 1.835), "paint#d0b06a@0.1", "y+"); m.text("FIRST BELL", (0, -0.092, 1.79), 0.055, "paint#2a2018@0.1", 0.002, right=(1, 0, 0), fit=0.6)
solid("bell", -5.2, 10.3, 2, 1.24, 0.5, 1.86, bell)

# ---- Level 4. An abacus as tall as a door behind the tall windows. It says 2026, and somebody moves it every New Year.
Z = L[3]; RODS, STEPX, YEAR = 9, 0.38, "000002026"
def abacus(m):
    w = RODS * STEPX / 2 + 0.12; WOOD_4 = "planks#5a3320@0.1"
    for o in (-1, 1): m.box((o * w - 0.07, -0.14, 0), (o * w + 0.07, 0.14, 2.3), WOOD_4, "z-")
    for z0, z1 in ((0.28, 0.42), (1.6, 1.68), (2.16, 2.3)): m.box((-w + 0.07, -0.1, z0), (w - 0.07, 0.1, z1), WOOD_4, "x- x+")
    for i, digit in enumerate(YEAR):
        x = (i - (RODS - 1) / 2) * -STEPX; d = int(digit); m.tube((x, 0, 0.42), (x, 0, 2.16), 0.014, BRASS, 4, caps=False); up = d % 5
        for j in range(4): z = 0.42 + 0.105 + j * 0.2 + (0.35 if j >= 4 - up else 0.0); m.lathe([(0.03, -0.095), (0.165, 0.0), (0.03, 0.095)], (x, 0, z), "paint#8c2f24@0.05" if j >= 4 - up else "paint#2f5673@0.05", 6)
        m.lathe([(0.03, -0.095), (0.165, 0.0), (0.03, 0.095)], (x, 0, 1.68 + 0.1 if d >= 5 else 2.16 - 0.1), "paint#8c2f24@0.05" if d >= 5 else "paint#2f5673@0.05", 6)
solid("abacus", 28.35, 15.2, 3, RODS * STEPX + 0.38, 0.3, 2.3, abacus)
