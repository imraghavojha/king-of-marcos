# The machine hall: four boilers, four chillers, the pumps, the pipe racks, the catwalks round it all. Runs inside model.py.
# Colours of the pipes: green chilled water, grey-green water of the towers, orange heating water, silver steam, yellow gas, blue town water, red fire.
from works import cabinets, gauge, hazard, plinth, pumpset, ring, run, wheel
TWR, IRONB = "paint#73938a@0.3", "paint#33383a@0.3"
f = Fit(h, "plant", UP, [F1 - 0.3, F2 - 0.3, RF - 0.25])
thing = lambda name, x, y, w, d, t, draw, turn=0.0, z=P0, k=0, **m: solid(h, name, Frame(x, y, turn), 0, 0, z, w, d, t, k, build=m.pop("build", "metalDoor"), draw=draw, **m)
aloft = lambda x, y: b.above(x, y, 7.0)  # the roof panel a pipe hangs from
def grail(name, p, q, z, k, sup=None, colour=YELLOW):
    """A steel rail of three pipes and a toe board, long ones in several pieces."""
    n = max(1, round(math.dist(p, q) / 4.6))
    for i in range(n):
        a, c = [tuple(p[j] + (q[j] - p[j]) * t for j in (0, 1)) for t in (i / n, (i + 1) / n)]; l = math.dist(a, c); r = kit.panel(f"{name}.{i}", "rail", "railing", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, z + 0.53), math.atan2(c[1] - a[1], c[0] - a[0]), 0, (l, 1.06, 0.05), k, supports=sup); m = r.mesh(None, True)
        for e, w in ((0.51, 0.045), (0.02, 0.035)): m.box((-l / 2, -w / 2, e - w / 2), (l / 2, w / 2, e + w / 2), colour, "x- x+")
        m.box((-l / 2, -0.008, -0.53), (l / 2, 0.008, -0.41), colour, "x- x+ z-"); j_ = max(1, round(l / 1.5)); [m.box((-l / 2 + l * j / j_ - 0.02, -0.02, -0.53), (-l / 2 + l * j / j_ + 0.02, 0.02, 0.5), colour, "z- z+") for j in range(j_ + 1)]
def walkway(name, x0, y0, x1, y1, z, k, posts=(), step=3.3, z0=None):
    """A deck of steel grating on slim posts."""
    n0 = len(kit.panels)
    for i, (x, y) in enumerate(posts): steel_column(f"{name}.post{i}", x, y, P0 if z0 is None else z0, z - 0.1, k - 1, 0.07, False)
    nx, ny = max(1, round((x1 - x0) / step)), max(1, round((y1 - y0) / step))
    for i in range(nx):
        for j in range(ny): a, c, d, e = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx, y0 + (y1 - y0) * j / ny, y0 + (y1 - y0) * (j + 1) / ny; q = kit.slab(f"{name}.{i}.{j}", a, d, c, e, z, 0.1, "steelDeck", k, GRATE, "steel#5f6364@0.4", edge=GREY); b.floors.append((a, d, c, e, z, q))
# ---- Catwalks on the level of the street door.
walkway("cat.n", -18.36, 26.6, 9.43, 28.30, F1, 1, [(x, 26.7) for x in (-16.8, -12.6, -8.6, -2.6, 1.6, 5.0, 8.0)]); walkway("cat.w", -18.36, -17.88, -16.7, 26.6, F1, 1, [(-16.8, y) for y in (-16.6, -8.4, -3.8, 0.6, 9.2, 13.4, 17.6, 22.0)])
walkway("cat.m", -16.7, 4.4, 9.43, 5.9, F1, 1, [(x, y) for x in (-14.2, -7.6, -1.0, 5.0) for y in (4.5, 5.8)] + [(-10.3, 4.5)]); walkway("cat.e", 7.9, 5.9, 9.43, 26.6, F1, 1, [(8.0, y) for y in (6.0, 10.4, 14.6, 18.8, 23.0)])
walkway("cat.b", -10.9, -14.0, -9.7, 4.4, F1, 1, [(x, y) for x in (-10.82, -9.78) for y in (-13.9, -9.4, -4.6, 0.2)]); walkway("cat.x", -16.7, -14.0, -10.9, -12.8, F1, 1, [(-15.0, -13.9), (-15.0, -12.9)]); walkway("cat.d", -16.7, -17.88, 2.4, -16.5, F1, 1, [(x, -16.6) for x in (-13.0, -9.0, -5.4, -1.6, 2.3)])
for name, p, q in (("m0", (-16.7, 4.42), (-10.9, 4.42)), ("m1", (-9.7, 4.42), (2.24, 4.42)), ("m2", (3.56, 4.42), (9.43, 4.42)), ("m3", (-16.7, 5.88), (7.9, 5.88)), ("w0", (-16.72, -16.5), (-16.72, -14.0)), ("w1", (-16.72, -12.8), (-16.72, 4.4)), ("w2", (-16.72, 5.9), (-16.72, 26.6)), ("n0", (-16.7, 26.62), (-7.26, 26.62)), ("n1", (-5.94, 26.62), (7.9, 26.62)), ("e0", (7.92, 5.9), (7.92, 26.6)),
    ("b0", (-10.88, -12.8), (-10.88, 4.4)), ("b1", (-9.72, -14.0), (-9.72, 4.4)), ("x0", (-16.7, -13.98), (-9.7, -13.98)), ("x1", (-16.7, -12.82), (-10.9, -12.82)), ("d0", (-16.7, -16.52), (2.4, -16.52)), ("d1", (2.38, -17.88), (2.38, -16.5))): grail(f"rl.{name}", p, q, F1, 1)
def steel_stair(name, foot, head, k=0, w=1.25, sides=(1, -1)):
    b.stairs(name, foot, head, w, k, GRATE, under="steel#5f6364@0.4", build="steelDeck", stringer=GREY); d = math.dist(foot[:2], head[:2]); e = ((head[0] - foot[0]) / d, (head[1] - foot[1]) / d)
    for o in sides: off = (-e[1] * o * (w / 2 + 0.03), e[0] * o * (w / 2 + 0.03)); sloped(f"{name}.r{o}", (foot[0] + off[0] + e[0] * 0.2, foot[1] + off[1] + e[1] * 0.2, foot[2] + 0.15), (head[0] + off[0], head[1] + off[1], head[2]), name, k)
steel_stair("st.n", (-6.6, 21.45, P0), (-6.6, 26.6, F1)); steel_stair("st.s", (2.9, -0.75, P0), (2.9, 4.4, F1))

# ---- The boilers. Number 1 is the old one of 1909, bricked in and cold; 2, 3 and 4 lie side by side, and only 3 burns.
def boiler(no, lit):
    """Long side along x, the burner toward -x."""
    def draw(m, w, d, t):
        r, z = 1.5, -t / 2 + 0.35 + 1.5; b0 = -t / 2; m.box((-w / 2 + 0.7, -d / 2, b0), (w / 2, d / 2, b0 + 0.14), "concrete#a9a698@0.35", "z-"); [m.box((-w / 2 + 0.7, o * d / 2 - (0.07 if o > 0 else 0), b0 + 0.14), (w / 2, o * d / 2 + (0 if o > 0 else 0.07), b0 + 0.145), YELLOW, "z- x- x+ y- y+") for o in (-1, 1)]
        blue = "paint#5f7f95@0.3"; [m.box((x - 0.1, -1.1, b0 + 0.14), (x + 0.1, 1.1, z - 1.0), IRONB, "z- z+") for x in (-w * 0.28, 0, w * 0.3)]; x0, x1 = -w / 2 + 0.9, w / 2 - 0.12; m.tube((x0, 0, z), (x1, 0, z), r, blue, 22); [m.tube((x - 0.03, 0, z), (x + 0.03, 0, z), r + 0.015, "steel#b9bcbc@0.2", 22) for x in (-w * 0.24, 0.1, w * 0.26)]
        m.tube((x0 - 0.05, 0, z), (x0 + 0.1, 0, z), r + 0.07, IRONB, 22); m.tube((x0 - 0.1, 0, z), (x0 - 0.05, 0, z), r - 0.12, "paint#4d6b80@0.3", 22)  # the front plate with its ring of bolts
        for q in range(14): a = q * math.tau / 14; m.tube((x0 - 0.1, (r - 0.0) * math.cos(a), z + r * math.sin(a)), (x0 - 0.05, r * math.cos(a), z + r * math.sin(a)), 0.045, STEELY, 6)
        m.tube((x0 - 0.62, 0, z - 0.45), (x0 - 0.1, 0, z - 0.45), 0.46, "paint#3b5f86@0.25", 18); m.box((x0 - 0.86, -0.34, z - 0.74), (x0 - 0.5, 0.34, z - 0.16), RED if no == 3 else GREY); m.tube((x0 - 0.7, 0.34, z - 0.45), (x0 - 0.7, 0.8, z - 0.45), 0.26, GREY, 14); m.tube((x0 - 0.7, 0.8, z - 0.45), (x0 - 0.7, 0.84, z - 0.45), 0.31, IRONB, 14)
        for y_ in (-0.75, 0.75): m.tube((x0 - 0.13, y_, z + 0.55), (x0 - 0.1, y_, z + 0.55), 0.25, IRONB, 14); m.beam((x0 - 0.16, y_ - 0.2, z + 0.55), (x0 - 0.16, y_ + 0.2, z + 0.55), 0.05, 0.04, STEELY)
        m.tube((x0 - 0.2, 0, z + 0.45), (x0 - 0.1, 0, z + 0.45), 0.13, STEELY, 12); m.face([(x0 - 0.205, 0.09 * math.cos(q * math.tau / 12), z + 0.45 + 0.09 * math.sin(q * math.tau / 12)) for q in range(12)], "paint#ff9a3c@0!1.6" if lit else "paint#1d1b1a@0.1", (-1, 0, 0))  # the sight glass
        m.box((x0 - 0.13, -0.5, z + 0.98), (x0 - 0.1, 0.5, z + 1.24), CREAM, "x+"); small(m, f"BOILER {no}", (x0 - 0.135, 0, z + 1.04), 0.15, MAROON, (0, -1, 0), fit=0.9)
        m.box((x0 - 0.42, -1.42, b0 + 0.14), (x0 - 0.12, -0.86, b0 + 1.7), GREY, "z-"); m.box((x0 - 0.43, -1.3, b0 + 1.05), (x0 - 0.42, -0.98, b0 + 1.4), "paint#1d2224@0.05", "x+"); [m.box((x0 - 0.435, -1.28 + q * 0.1, b0 + 0.92), (x0 - 0.42, -1.23 + q * 0.1, b0 + 0.97), c_, "x+") for q, c_ in enumerate(("paint#4fd06a@0!0.8" if lit else IRON, "paint#ff5a3a@0!0.6" if no == 4 else IRON, "paint#d9b23a@0.2"))]
        m.lathe([(0.0, -0.2), (0.32, -0.2), (0.32, 0.12), (0.2, 0.18), (0.2, 0.55)], (0.5, 0, z + r), LAG, 14); m.tube((x0 + 0.9, 0, z + r - 0.05), (x0 + 0.9, 0, z + r + 0.32), 0.07, STEELY, 8); wheel(m, (x0 + 0.9, 0, z + r + 0.42), (0, 0, -1), 0.14); m.tube((w * 0.28, 0, z + r - 0.05), (w * 0.28, 0, z + r + 0.35), 0.09, RED, 8)
        for y_ in (-0.35, 0.0): gauge(m, (x0 - 0.14, y_ - 0.55, z + 0.02), (-1, 0, 0), 0.1)
        m.tube((x0 + 0.5, -r - 0.08, z - 0.3), (x0 + 0.5, -r - 0.08, z + 0.6), 0.03, "paint#c5d6d6@0.05", 8); [m.tube((x0 + 0.5, -r - 0.08, z + q), (x0 + 0.5, -r * 0.9, z + q), 0.025, STEELY, 6) for q in (-0.3, 0.6)]
        e = x1; m.tube((e, 0, z), (e + 0.06, 0, z), r - 0.06, IRONB, 22); m.tube((e + 0.06, 0, z + 0.1), (e + 0.11, 0, z + 0.1), 0.42, STEELY, 14); m.beam((e + 0.12, -0.3, z + 0.1), (e + 0.12, 0.3, z + 0.1), 0.06, 0.04, IRON)
    return draw
BX = {2: -1.4, 3: -7.6, 4: -13.5}; BY, BL, BZ = -9.0, 9.4, P0 + 0.35 + 1.5
for no, x in BX.items(): thing(f"boiler{no}", x, BY, BL, 3.1, 3.36, boiler(no, no == 3), -math.pi / 2)
def old_boiler(m, w, d, t):
    """The first boiler of the campus in its brick setting; the iron front looks toward -y."""
    BR, b0 = "brickRed#8a4f3c@0.5", -t / 2; m.box((-w / 2, -d / 2 + 0.3, b0), (w / 2, d / 2, b0 + 3.3), BR, "z-"); m.box((-w / 2 - 0.06, -d / 2 + 0.24, b0 + 3.3), (w / 2 + 0.06, d / 2 + 0.06, b0 + 3.45), "brickRed#7a4434@0.5", "z-"); m.tube((0, -d / 2 + 0.5, b0 + 3.55), (0, d / 2 - 0.3, b0 + 3.55), 1.0, "rust#5e4436@0.5", 20)
    m.box((-w / 2 + 0.15, -d / 2 + 0.1, b0), (w / 2 - 0.15, -d / 2 + 0.3, b0 + 3.2), IRONB, "y+"); m.tube((0, -d / 2 + 0.08, b0 + 3.2), (0, -d / 2 + 0.3, b0 + 3.2), 1.32, IRONB, 22)
    for x in (-0.95, 0.95):
        m.box((x - 0.55, -d / 2 + 0.05, b0 + 0.75), (x + 0.55, -d / 2 + 0.1, b0 + 1.55), "paint#1c1b1a@0.4", "y+"); m.box((x - 0.62, -d / 2 + 0.03, b0 + 0.66), (x + 0.62, -d / 2 + 0.1, b0 + 0.74), IRON, "y+"); m.box((x - 0.5, -d / 2 + 0.05, b0 + 0.15), (x + 0.5, -d / 2 + 0.1, b0 + 0.5), "paint#1c1b1a@0.4", "y+")
        s_ = 1 if x > 0 else -1; m.box((x + s_ * 0.55 - (0.03 if s_ < 0 else 0), -d / 2 - 0.42, b0 + 0.78), (x + s_ * 0.55 + (0.03 if s_ > 0 else 0), -d / 2 + 0.1, b0 + 1.52), IRONB); [m.beam((x - 0.4 + q * 0.2, -d / 2 + 0.12, b0 + 0.82), (x - 0.4 + q * 0.2, -d / 2 + 0.5, b0 + 0.82), 0.05, 0.05, "rust#7a4a30@0.6") for q in range(5)]
    m.box((-1.5, -d / 2 + 0.06, b0 + 2.05), (1.5, -d / 2 + 0.1, b0 + 2.5), "paint#2a2624@0.2", "y+"); small(m, "NO. 1    1909", (0, -d / 2 + 0.055, b0 + 2.16), 0.26, "steel#c6b27a@0.2", (1, 0, 0), fit=2.7); [gauge(m, (x, -d / 2 + 0.06, b0 + 3.35), (0, -1, 0), 0.2) for x in (-0.45, 0.45)]
    for z in (0.9, 2.1, 3.0): [m.box((-w / 2 - 0.05, y, b0 + z - 0.06), (w / 2 + 0.05, y + 0.1, b0 + z + 0.06), IRONB, "z-") for y in (d * 0.1,)]
thing("boiler1", 6.6, -12.4, 4.4, 5.6, 4.7, old_boiler, math.pi)
# Smoke: a duct behind the boilers to one stack, a second stack over the old one.
SMOKE = "steel#9a9d9b@0.35"; STY = -9.6
def stack(name, x, y, z0):
    m = aloft(x, y); m.tube((x, y, z0), (x, y, RF - 0.2), 0.52, SMOKE, 18); [ring(m, (x, y, z), (0, 0, 1), 0.58, 0.08, STEELY, 18) for z in (z0 + 0.15, 7.0)]
    p = kit.panel(name, "column", "metalSheet", (x, y, (RF + 16.5) / 2), 0, 0, (1.1, 16.5 - RF, 1.1), 4, supports=on_roof(x, y)); m = p.mesh((x, y, RF)); m.lathe([(0.95, 0), (0.95, 0.12), (0.62, 0.45), (0.55, 0.46)], (0, 0, 0), GALVA, 18); m.tube((0, 0, 0), (0, 0, 6.0), 0.53, SMOKE, 18); [ring(m, (0, 0, z), (0, 0, 1), 0.58, 0.09, STEELY, 18) for z in (1.6, 3.2, 4.8)]; m.lathe([(0.0, 6.12), (0.86, 6.1), (0.5, 6.36), (0, 6.42)], (0, 0, 0), STEELY, 16); [m.beam((0.5 * math.cos(a), 0.5 * math.sin(a), 5.9), (0.5 * math.cos(a), 0.5 * math.sin(a), 6.14), 0.03, 0.03, IRON) for a in (0, 2.1, 4.2)]
    for a in (0.8, 2.9, 5.0): e = (3.1 * math.cos(a), 3.1 * math.sin(a)); m.tube((0.55 * math.cos(a), 0.55 * math.sin(a), 4.8), (*e, 0.05), 0.012, IRON, 4, caps=False); m.box((e[0] - 0.12, e[1] - 0.12, 0), (e[0] + 0.12, e[1] + 0.12, 0.1), GALVA, "z-")
stack("flue.a", -1.4, STY, 2.2); stack("flue.b", 6.6, -12.0, 4.2)
for x in (-13.5, -7.6): m = aloft(x, STY); m.tube((x, STY, 2.2), (x, STY, 7.3), 0.42, SMOKE, 16); ring(m, (x, STY, 2.6), (0, 0, 1), 0.48, 0.08, STEELY, 16)
for x0, x1, r_ in ((-13.92, -7.6, 0.42), (-7.6, -1.9, 0.52)): m = aloft((x0 + x1) / 2, STY); m.tube((x0, STY, 7.3), (x1, STY, 7.3), r_, SMOKE, 16); [ring(m, (x0 + (x1 - x0) * q, STY, 7.3), (1, 0, 0), r_ + 0.05, 0.08, STEELY, 16) for q in (0.33, 0.72)]
for x in (-10.6, -4.2): m = aloft(x, STY); [m.tube((x, STY + o, 7.3), (x, STY + o, 9.9), 0.015, IRON, 4, caps=False) for o in (-0.5, 0.5)]

# ---- The chillers: two drums, one on the other, the compressor on top, a board with lamps at the end.
def chiller(no, on):
    def draw(m, w, d, t):
        b0 = -t / 2; body, z0, z1 = "paint#93a49b@0.25", b0 + 0.75, b0 + 1.62; m.box((-w / 2, -d / 2, b0), (w / 2, d / 2, b0 + 0.12), "concrete#a9a698@0.35", "z-")
        for z, r, y in ((z0, 0.48, -0.56), (z0 + 0.1, 0.55, 0.57)): m.tube((-w / 2 + 0.35, y, z), (w / 2 - 0.35, y, z), r, body, 14); [m.tube((e, y, z), (e + o * 0.28, y, z), r + 0.05, IRONB if z == z0 else TWR, 14) for e, o in ((-w / 2 + 0.35, -1), (w / 2 - 0.35, 1))]; [m.tube((x - 0.04, y, z), (x + 0.04, y, z), r + 0.03, "paint#7f9188@0.3", 14) for x in (-w * 0.25, w * 0.25)]
        [m.box((x - 0.1, -d / 2 + 0.12, b0 + 0.12), (x + 0.1, d / 2 - 0.12, b0 + 0.42), IRONB, "z- z+") for x in (-w * 0.3, w * 0.3)]
        m.tube((-0.9, 0, z1 + 0.25), (0.5, 0, z1 + 0.25), 0.42, "paint#7f9188@0.3", 12); [m.tube((-0.9 + q * 0.2, 0, z1 + 0.25), (-0.84 + q * 0.2, 0, z1 + 0.25), 0.46, "paint#7f9188@0.3", 12) for q in range(1, 6)]; m.lathe([(0.2, -0.5), (0.62, -0.3), (0.7, 0.0), (0.62, 0.3), (0.2, 0.42), (0, 0.42)], (1.0, 0, z1 + 0.25), body, 14); m.tube((1.0, 0, z1 + 0.2), (1.7, 0, z1 + 0.2), 0.24, body, 14); m.tube((1.7, 0, z1 + 0.3), (1.7, -0.4, z0 + 0.2), 0.24, body, 14)
        m.box((-w / 2 + 0.7, -d / 2, b0 + 0.95), (-w / 2 + 1.6, -d / 2 + 0.3, b0 + 1.95), "paint#c9cbc2@0.2"); m.box((-w / 2 + 0.8, -d / 2 - 0.006, b0 + 1.45), (-w / 2 + 1.3, -d / 2, b0 + 1.8), "paint#16382c@0.02!0.5" if on else "paint#1d2224@0.05", "y+"); [m.box((-w / 2 + 1.4, -d / 2 - 0.008, b0 + 1.4 + q * 0.13), (-w / 2 + 1.48, -d / 2, b0 + 1.48 + q * 0.13), c_, "y+") for q, c_ in enumerate(("paint#4fd06a@0!0.8" if on else IRON, "paint#d9b23a@0.2", "paint#ff5a3a@0!0.6" if not on else IRON))]; small(m, f"CHILLER {no}", (-w / 2 + 1.15, -d / 2 - 0.006, b0 + 1.1), 0.11, MAROON, (1, 0, 0), fit=0.8)
        for y, c_, z in ((-0.56, GREEN, z0), (0.57, TWR, z0 + 0.1)): m.tube((w / 2 - 0.2, y, z + 0.4), (w / 2 - 0.2, y, t / 2), 0.17, c_, 12); ring(m, (w / 2 - 0.2, y, t / 2 - 0.15), (0, 0, 1), 0.25, 0.07, c_, 12); wheel(m, (w / 2 - 0.2 + 0.32, y, t / 2 - 0.45), (-1, 0, 0), 0.17)
        for y in (-0.56, 0.57): gauge(m, (w / 2 - 0.05, y, z0 + 0.95), (1, 0, 0), 0.09)
    return draw
CH = [(-11.3, 10.6), (-11.3, 17.4), (-0.9, 10.6), (-0.9, 17.4)]; CL, CZ = 6.2, P0 + 2.7
for i, (x, y) in enumerate(CH): thing(f"chiller{i + 1}", x, y, CL, 2.3, 2.7, chiller(i + 1, i == 2))
# ---- The rack over the aisle by the pumps: five pipes along the hall on hung frames, with branches to every machine.
RACK = [(4.0, GREEN, 0.24), (4.72, GREEN, 0.24), (5.55, TWR, 0.3), (6.35, TWR, 0.3), (7.05, ORANGE, 0.17)]; RZ = 5.85; RY = [-3.6, 1.8, 8.4, 15.0, 21.6, 28.3]
for y0, y1 in zip(RY, RY[1:]):
    m = aloft(6.0, (y0 + y1) / 2)
    for x, c_, r_ in RACK: m.tube((x, y0, RZ + r_), (x, y1, RZ + r_), r_, c_, 12, caps=y0 == RY[0]); ring(m, (x, y0 + 0.5, RZ + r_), (0, 1, 0), r_ * 1.35, 0.07, c_, 12)
    for y in (y0 + 0.9, (y0 + y1) / 2 + 0.6): m.box((3.6, y - 0.06, RZ - 0.12), (7.4, y + 0.06, RZ), FRAMEC); [m.tube((x, y, RZ), (x, y, 9.9), 0.014, IRON, 4, caps=False) for x in (3.65, 7.35)]
    xm = 4.36; small(m, "CHILLED WATER", (3.755, (y0 + y1) / 2, RZ + 0.17), 0.17, CREAM, (0, -1, 0), fit=2.0, bold=0.2) if y0 > 0 else None
for i, (x, y) in enumerate(CH):
    e = x + CL / 2 - 0.2
    for yy, c_, r_, tx, z in ((y - 0.56, GREEN, 0.17, 4.0, RZ + 0.24), (y + 0.57, TWR, 0.17, 5.55, RZ - 0.45)):
        m = aloft((e + tx) / 2, y); run(m, [(e, yy, CZ - 1.21), (e, yy, z), (min(3.4, e + 5), yy, z)] if e < 0 else [(e, yy, CZ - 1.21), (e, yy, z)], r_, c_, 12); m2 = aloft(3.0, y); m2.tube((e if e > 0 else min(3.4, e + 5), yy, z), (tx, yy, z), r_, c_, 12); ring(m2, (3.2, yy, z), (1, 0, 0), 0.25, 0.06, c_, 12)
        if c_ == TWR: m2.tube((tx, yy, z), (tx, yy, RZ + 0.2), 0.17, c_, 12)
PUMPS = [(9.0, GREEN), (12.4, GREEN), (15.8, TWR), (19.2, TWR), (22.6, ORANGE)]
for i, (y, c_) in enumerate(PUMPS):
    thing(f"pump{i}", 6.1, y, 2.1, 0.9, 1.4, pumpset(c_, BLUE if i % 2 else GREY), math.pi / 2); tx = {GREEN: 4.72, TWR: 6.35, ORANGE: 7.05}[c_]; r_ = 0.13; run(aloft(6.0, y), [(6.1, y - 0.51, P0 + 1.3), (6.1, y - 0.51, RZ - 0.5), (tx, y - 0.51, RZ - 0.5), (tx, y - 0.51, RZ + 0.1)], r_, c_, 10)
    m = aloft(6.0, y); wheel(m, (6.1 - 0.3, y - 0.51, 1.35), (1, 0, 0), 0.2); m.box((5.95, y - 0.66, 1.2), (6.25, y - 0.36, 1.5), c_)
for i, y in enumerate((6.9, 13.5, 20.2)):  # through the wall to the towers
    m = aloft(7.6, y); run(m, [(6.35, y, RZ + 0.3), (6.35, y, RZ + 1.0), (9.45, y, RZ + 1.0)], 0.26, TWR, 12); m = aloft(8, y); ring(m, (9.35, y, RZ + 1.0), (1, 0, 0), 0.42, 0.1, STEELY, 14)
# Steam: from each boiler up to a silver header, along to the feed tank and down to the tunnel. Gas: yellow, low along the fronts.
SZ, SY = 6.35, -7.0
for no, x in BX.items(): m = aloft(x, SY); run(m, [(x, BY + 1.4, 2.0), (x, BY + 1.4, SZ), (x, SY, SZ)], 0.16, LAG, 12); wheel(m, (x - 0.34, BY + 1.4, 3.4), (1, 0, 0), 0.22); m.box((x - 0.17, BY + 1.23, 3.22), (x + 0.17, BY + 1.57, 3.58), RED)
for x0, x1 in ((-14.0, -9.2), (-9.2, -4.4), (-4.4, 0.2), (0.2, 4.8), (4.8, 9.3), (9.3, 14.0)): m = aloft((x0 + x1) / 2, SY); m.tube((x0, SY, SZ), (x1, SY, SZ), 0.22, LAG, 14, caps=x0 < -13 or x1 > 13); ring(m, (x0 + 0.6, SY, SZ), (1, 0, 0), 0.25, 0.12, "seamMetal#b9bbb6@0.3", 14); [m.tube((x0 + 0.6, SY + o, SZ), (x0 + 0.6, SY + o, 9.9), 0.012, IRON, 4, caps=False) for o in (-0.24, 0.24)]
small(aloft(-2.0, SY), "STEAM", (-2.0, SY + 0.225, SZ - 0.08), 0.2, MAROON, (-1, 0, 0), fit=1.6, bold=0.2)
for x0, x1 in ((-16.4, -9.2), (-9.2, -2.0), (-2.0, 3.4)): m = aloft((x0 + x1) / 2, -3.2); m.tube((x0, -3.2, 3.6), (x1, -3.2, 3.6), 0.08, YELLOW, 8); m.tube((x0 + 1.0, -3.2, 3.6), (x0 + 1.0, -3.2, 9.9), 0.01, IRON, 4, caps=False)
for no, x in BX.items(): m = aloft(x, -3.2); run(m, [(x + 0.6, -3.2, 3.6), (x + 0.6, -3.2, BZ - 0.45), (x + 0.6, -4.7, BZ - 0.45)], 0.05, YELLOW, 8); wheel(m, (x + 0.6, -3.05, 1.2), (0, -1, 0), 0.11, YELLOW)

# ---- The bay east of the old boiler: the feed tank on its legs, two feed pumps under it, the stair to the cellar.
def feed(m, w, d, t): z = t / 2 - 0.95; m.tube((-w / 2 + 0.15, 0, z), (w / 2 - 0.15, 0, z), 0.9, LAG, 22); [m.tube((x - 0.05, 0, z), (x + 0.05, 0, z), 0.93, "steel#b9bcbc@0.2", 22) for x in (-1.3, 1.3)]; m.tube((0.6, 0, z + 0.8), (0.6, 0, t / 2 + 0.55), 0.38, LAG, 16); [m.tube((-1.4 + q * 0.12, -0.92, z - 0.5), (-1.4 + q * 0.12, -0.92, z + 0.5), 0.02, "paint#c5d6d6@0.05", 6) for q in (0,)]; m.box((-0.2, -0.93, z - 0.12), (1.3, -0.9, z + 0.14), MAROON, "y+"); small(m, "FEED WATER", (0.55, -0.935, z - 0.06), 0.15, CREAM, (1, 0, 0), fit=1.3)
q_ = [steel_column(f"feed.leg{i}", x, y, P0, 1.7, 0, 0.1).name for i, (x, y) in enumerate(((12.4, -8.4), (15.8, -8.4), (12.4, -7.2), (15.8, -7.2)))]
solid(h, "feed", Frame(14.1, -7.8, 0), 0, 0, 1.7, 4.6, 1.9, 2.1, 1, build="metalSheet", draw=feed, supports=",".join(q_)); [thing(f"feedpump{i}", x, -7.8, 1.9, 0.8, 1.3, pumpset(ORANGE, GREY)) for i, x in enumerate((13.0, 15.4))]
run(aloft(14, SY), [(14.0, SY, SZ), (14.7, SY, SZ), (14.7, -7.8, SZ - 0.0), (14.7, -7.8, 4.2)], 0.16, LAG, 12); [run(aloft(14, -8), [(x - 0.51 * 0.9, -7.8, 0.1), (x - 0.459, -7.8, 1.9)], 0.09, ORANGE, 10) for x in (13.0, 15.4)]
S2 = Frame(10.6, -14.1, 0.0); pit("s2", S2, T, P0, 2.9, 5.38, 1.38, tread=GRATE); [grail(f"rl.pit{i}", p, q, P0, 0, None) for i, (p, q) in enumerate((((10.6, -12.58), (16.02, -12.58)), ((16.02, -12.58), (16.02, -15.62)), ((10.6, -15.62), (16.02, -15.62))))]

# ---- What stands and hangs about: compressors, vessels, cupboards, tools, drums, a bench.
def compressor(m, w, d, t): b0 = -t / 2; m.tube((-w / 2 + 0.15, 0, b0 + 0.6), (w / 2 - 0.15, 0, b0 + 0.6), 0.4, BLUE, 16); [m.box((x - 0.04, -0.3, b0), (x + 0.04, 0.3, b0 + 0.3), IRONB, "z-") for x in (-w * 0.3, w * 0.3)]; m.box((-0.75, -0.25, b0 + 1.0), (0.75, 0.25, b0 + 1.06), IRONB); m.tube((-0.65, 0, b0 + 1.28), (-0.1, 0, b0 + 1.28), 0.2, GREY, 12); m.box((0.2, -0.18, b0 + 1.06), (0.6, 0.18, b0 + 1.45), IRONB); m.tube((0.4, 0.2, b0 + 1.25), (0.4, 0.26, b0 + 1.25), 0.3, IRON, 16); gauge(m, (0, -0.42, b0 + 0.75), (0, -1, 0))
def vessel(colour, r=0.42):
    return lambda m, w, d, t: (m.lathe([(0.0, 0.14), (r * 0.7, 0.16), (r, 0.36), (r, t - 0.36), (r * 0.7, t - 0.14), (0, t - 0.1)], (0, 0, -t / 2), colour, 18), [m.beam((r * 0.8 * math.cos(a), r * 0.8 * math.sin(a), -t / 2), (r * 0.8 * math.cos(a), r * 0.8 * math.sin(a), -t / 2 + 0.36), 0.07, 0.07, IRONB) for a in (0.5, 2.6, 4.7)], gauge(m, (0, -r - 0.02, 0.2), (0, -1, 0)), m.tube((0, 0, t / 2 - 0.12), (0, 0, t / 2), 0.06, STEELY, 8))
for i, x in enumerate((0.4, 3.0)): thing(f"compressor{i}", x, 23.6, 2.0, 0.9, 1.5, compressor)
for i, x in enumerate((-2.2, -3.3)): thing(f"airtank{i}", x, 23.7, 0.9, 0.9, 2.5, vessel(BLUE if i else "paint#c9c7bb@0.25"))
def exchanger(m, w, d, t): b0 = -t / 2; m.box((-w / 2, -d / 2, b0), (w / 2, d / 2, b0 + 0.12), "concrete#a9a698@0.35", "z-"); [m.box((e - 0.06, -d / 2, b0 + 0.12), (e + 0.06, d / 2, t / 2), GREEN, "z-") for e in (-w / 2 + 0.1, w / 2 - 0.25)]; [m.box((-w / 2 + 0.2 + q * 0.075, -d / 2 + 0.1, b0 + 0.3), (-w / 2 + 0.235 + q * 0.075, d / 2 - 0.1, t / 2 - 0.12), "steel#b9bcbc@0.2", "z-") for q in range(int((w - 0.6) / 0.075))]; [m.tube((-w / 2 + 0.05, y, z), (w / 2 - 0.1, y, z), 0.035, STEELY, 6) for y in (-d / 2 + 0.04, d / 2 - 0.04) for z in (b0 + 0.5, t / 2 - 0.3)]; [m.tube((-w / 2 - 0.15, y, z), (-w / 2 + 0.05, y, z), 0.12, c_, 10) for y, z, c_ in ((-0.25, t / 2 - 0.4, GREEN), (0.25, b0 + 0.5, TWR))]
for i, y in enumerate((23.2,)): thing(f"plates{i}", -11.6, y, 2.4, 1.1, 2.0, exchanger)
thing("expansion", -14.7, 23.4, 1.2, 1.2, 2.9, vessel(GREEN, 0.55))
def bench(m, w, d, t): m.box((-w / 2, -d / 2, t / 2 - 0.07), (w / 2, d / 2, t / 2), DARKOAK); m.box((-w / 2 + 0.05, -d / 2 + 0.08, -t / 2 + 0.15), (w / 2 - 0.05, d / 2, -t / 2 + 0.2), GREY); [m.box((x - 0.04, y - 0.04, -t / 2), (x + 0.04, y + 0.04, t / 2 - 0.07), GREY, "z- z+") for x in (-w / 2 + 0.08, w / 2 - 0.08) for y in (-d / 2 + 0.08, d / 2 - 0.08)]; m.box((w * 0.3, -d / 2 - 0.05, t / 2), (w * 0.3 + 0.2, 0.0, t / 2 + 0.2), BLUE); m.box((-w * 0.35, -0.15, t / 2), (-w * 0.35 + 0.45, 0.1, t / 2 + 0.22), RED); m.beam((-0.1, -0.2, t / 2 + 0.02), (0.35, 0.05, t / 2 + 0.02), 0.05, 0.02, STEELY)
def tools(F, u, z, w=2.0, seed=61, at=None):
    m = at or b.on(*F(u, -0.4), z); F.box(m, (u - w / 2, -0.025, z + 1.3), (u + w / 2, 0, z + 2.2), "planks#a27c50@0.2", "y+"); r = random.Random(seed)
    for i in range(int(w / 0.21)): e = u - w / 2 + 0.15 + i * 0.21; l = r.uniform(0.25, 0.6); F.box(m, (e - 0.015, -0.045, z + 2.05 - l), (e + 0.015, -0.025, z + 2.05), r.choice((STEELY, RED, IRON)), "y+"); F.box(m, (e - 0.04, -0.05, z + 2.05 - l), (e + 0.04, -0.025, z + 2.11 - l), STEELY, "y+")
def cylinder(F, u, z, colour=RED, at=None):
    """A fire extinguisher on its hook under a small red plate."""
    m = at or b.on(*F(u, -0.5), z); c = F(u, -0.13); m.lathe([(0.075, 0.0), (0.08, 0.03), (0.08, 0.42), (0.03, 0.5), (0.03, 0.56)], (*c, z + 0.85), colour, 10); F.box(m, (u - 0.05, -0.2, z + 1.4), (u + 0.05, -0.06, z + 1.43), IRON); F.box(m, (u - 0.13, -0.012, z + 1.62), (u + 0.13, 0, z + 1.9), RED, "y+"); small(m, "FIRE", F(u, -0.015, z + 1.7), 0.08, CREAM, F.way(1, 0), fit=0.22)
SOUTHF, NORTHF = lambda x: wall("y-", YD + 0.12, x), lambda x: wall("y+", YA - 0.12, x)   # the two ends of the hall
WESTF, EASTF = lambda y: wall("x-", WIN, y), lambda y: wall("x+", WOUT, y)
f.thing("bench", WESTF(-2.0), 0, -0.36, 0, 2.6, 0.66, 0.92, bench); tools(WESTF(-2.0), 0, P0, 2.4); f.thing("bench", WESTF(14.0), 0, -0.36, 0, 2.6, 0.66, 0.92, bench); tools(WESTF(14.0), 0, P0, 2.4, 62)
def drums(m, w, d, t): [m.lathe([(0.28, 0), (0.29, 0.02), (0.29, 0.3), (0.3, 0.31), (0.29, 0.32), (0.29, 0.86), (0.27, 0.88), (0, 0.87)], (x, y, -t / 2), c_, 10) for x, y, c_ in ((-0.31, 0, BLUE), (0.31, 0.02, "paint#8a8f8c@0.4"))]
for i, (F, u) in enumerate(((WESTF(1.6), 0), (WESTF(21.5), 0), (EASTF(-3.0), 0), (SOUTHF(-15.6), 0), (NORTHF(-3.6), 0))): F_ = Frame(*F(u, -0.42), F.angle); thing(f"drums{i}", F_.x, F_.y, 1.25, 0.62, 0.9, drums, F_.angle)
for i, (F, n_) in enumerate(((WESTF(7.6), 3), (WESTF(-12.0), 3), (EASTF(17.0), 4), (SOUTHF(-4.6), 5), (NORTHF(5.4), 4))): F_ = Frame(*F(0, -0.32), F.angle); thing(f"panel{i}", F_.x, F_.y, n_ * 0.7, 0.5, 2.1, cabinets(n_, "paint#8d9694@0.25", i != 1), F_.angle, build="metalSheet")
for F, z in ((WESTF(4.0), P0), (EASTF(7.6), P0), (EASTF(24.4), P0), (NORTHF(-10.8), P0), (SOUTHF(-7.6), P0), (SOUTHF(-14.0), F1), (EASTF(6.9), F1), (NORTHF(6.9), F1), (WESTF(19.4), F1)): cylinder(F, 0, z)
for F, u, w_, sub in ((WESTF(5.4), 0, "DANGER", ("HOT PIPES",)), (EASTF(-1.2), 0, "CAUTION", ("WEAR EAR", "PROTECTION")), (NORTHF(-15.6), 0, "NOTICE", ("REPORT EVERY", "LEAK")), (SOUTHF(8.0), 0, "DANGER", ("CONFINED SPACE",)), (WESTF(-7.6), 0, "DANGER", ("GAS",)), (EASTF(10.6), 0, "CAUTION", ("STARTS BY ITSELF",))): hazard(b.on(*F(u, -0.4), P0), F, u, P0 + 1.35, w_, sub)
f.cork(NORTHF(-0.9), 0, 0, 1.6, 1.0, 5); f.clock(SOUTHF(0.6), 0, 0, 2.6); [f.bin(F, 0, -0.35, 0) for F in (WESTF(-4.4), EASTF(4.6), WESTF(11.4))]
# Yellow lines on the floor: the way through the hall, and a drain with a grating down the middle aisle.
for x0, y0, x1, y1 in ((-16.4, 0.9, 1.9, 1.0), (-16.4, -2.6, 9.2, -2.5), (3.1, 6.6, 3.2, 26.2), (7.1, 6.6, 7.2, 26.2), (-16.1, 6.6, -16.0, 26.2)):
    n = max(1, round(max(x1 - x0, y1 - y0) / 4)); [tile_(b.on((a[0] + a[2]) / 2, (a[1] + a[3]) / 2, P0), O, *a, P0 + 0.004, YELLOW) for a in [(x0 + (x1 - x0) * i / n if x1 - x0 > 1 else x0, y0 + (y1 - y0) * i / n if y1 - y0 > 1 else y0, x0 + (x1 - x0) * (i + 1) / n if x1 - x0 > 1 else x1, y0 + (y1 - y0) * (i + 1) / n if y1 - y0 > 1 else y1) for i in range(n)]]
for i in range(8): y0 = 7.0 + i * 2.4; m = b.on(-5.6, y0 + 1.2, P0); tile_(m, O, -5.35, y0, -5.0, y0 + 2.4, P0 + 0.005, "steel#4d5152@0.5")
