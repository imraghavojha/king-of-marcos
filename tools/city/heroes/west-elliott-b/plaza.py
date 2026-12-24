# The plaza at the foot of the promenade, between the student centre and the library, where mission 13 begins. Runs at the end of outside.py.
# From the photographs of October 2024 and the aerial: tan brick walls to sit on hold the bank under the student centre, a broad flight climbs through
# it to the entrance, oaks stand in beds with angular walls. Then the army: a hitching rail, a cart, straw, the spot where they cooked.
# Everything here is written in world metres (x east, z south) and turned into this house's axes by `here`.
_o, _yaw = h.kit.info["origin"], h.kit.info["yaw"]; _c, _s = math.cos(_yaw), math.sin(_yaw)
def here(X, Z): dx, dz = X - _o[0], Z - _o[2]; return dx * _c - dz * _s, -(dx * _s + dz * _c)
low = lambda X, Z: land(*here(X, Z))
turned = lambda a: a - _yaw  # a direction in the world, counter-clockwise from east, in this house's axes
BRICKTAN, SEAT = STONE, CAP

# The wall at the foot of the bank. Gaps let people through; the big one is the flight.
FOOTWALL = [[(-478.6, 49.3), (-473.4, 47.6)], [(-472.0, 47.2), (-466.4, 45.6)], [(-465.0, 45.2), (-458.6, 43.4)], [(-457.2, 43.0), (-451.4, 41.4)]]
for k, run_ in enumerate(FOOTWALL):
    for (x0, z0), (x1, z1) in zip(run_, run_[1:]):
        n = max(1, round(math.dist((x0, z0), (x1, z1)) / 3))
        for i in range(n):
            a, c = [(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) for t in (i / n, (i + 1) / n)]; ya, yc = low(*a), low(*c)
            s.sloped_wall(here(*a), here(*c), min(ya, yc) - 0.9, ya + 0.62, yc + 0.62, 0.38, BRICKTAN, SEAT, build="limestone")
# Half way up a second, lower one, so the bank reads as two planted steps.
for (x0, z0), (x1, z1) in (((-477.0, 44.6), (-470.6, 42.7)), ((-468.4, 42.0), (-461.6, 40.6))):
    n = 3
    for i in range(n): a, c = [(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) for t in (i / n, (i + 1) / n)]; ya, yc = low(*a), low(*c); s.sloped_wall(here(*a), here(*c), min(ya, yc) - 0.9, ya + 0.40, yc + 0.40, 0.34, BRICKTAN, SEAT, build="limestone")
# The broad flight to the student centre's entrance.
foot, head = (-483.2, 50.4), (-484.6, 43.6); f0, f1 = low(*foot) + 0.02, low(*head) + 0.02; n = max(4, round((f1 - f0) / 0.15))
s.steps((*here(*foot), f0), (*here(*head), f1), 6.4, n, PAVES[1], cheeks=BRICKTAN)
for off in (-3.0, 0.0, 3.0): ux, uz = math.cos(0.2), math.sin(0.2); s.pipe_rail((*here(head[0] + off * ux, head[1] + off * uz), f1), (*here(foot[0] + off * ux, foot[1] + off * uz), f0))

# Beds round the oaks that grow in the plaza.
def bed_round(name, X, Z, r, seed, high=0.48):
    q = random.Random(seed); ring = [here(X + r * q.uniform(0.85, 1.2) * math.cos(t), Z + r * q.uniform(0.85, 1.2) * math.sin(t)) for t in (0.4, 1.5, 2.9, 4.1, 5.3)]
    angular_bed(h, name, ring, land, high, seed=seed)
bed_round("plaza.oak0", -476.4, 73.5, 2.5, 131); bed_round("plaza.oak1", -462.4, 66.8, 2.0, 132)
bed_round("plaza.bed2", -473.0, 58.6, 1.5, 133, 0.55); bed_round("plaza.bed3", -456.4, 53.6, 1.3, 134, 0.55)

# What stands on any campus.
# The opening film of mission 13 looks from (-461, 52.6) west along z = 52: nothing tall within 4 m of that line.
for X, Z in ((-458.0, 46.6), (-481.6, 62.4), (-468.8, 63.4), (-482.6, 70.2)): s.lamp(*here(X, Z), low(X, Z), base=0.0, circuit="promenade")
for X, Z, a in ((-475.6, 50.6, 0.32), (-468.6, 48.6, 0.29), (-461.4, 46.6, 0.27), (-471.4, 55.6, 2.2), (-465.6, 61.4, -0.5)): s.bench(*here(X, Z), low(X, Z), turned(a))
for X, Z in ((-472.3, 50.0), (-464.7, 47.6), (-467.0, 62.6)): s.bin(*here(X, Z), low(X, Z))
for i in range(6): rack(s, land, *here(-459.6 + i * 0.12, 60.6 + i * 0.85), turned(0.14))
bicycle(s, land, *here(-459.5, 61.0), turned(0.14), "paint#8c2f2f@0.25"); bicycle(s, land, *here(-459.3, 62.8), turned(0.14), "paint#3a5a6a@0.25", -0.1); bicycle(s, land, *here(-459.1, 64.4), turned(1.0), "paint#c9b27a@0.3", 0.9)

# On ground this high the panel of a rack has to reach down into the hill, or the compiler finds nothing that carries it.
for p in kit.panels:
    if p.name.startswith(("rack.", "bicycle.")) and p.center[2] > 1.0:
        top = p.center[2] + p.props["size"][1] / 2; w_, _, d_ = p.props["size"]; p.center = (p.center[0], p.center[1], (0.4 + top) / 2); p.props["size"] = [w_, top - 0.4, d_]

# Two weeks of the king's cavalry. In the set "occupied", like everything the army brought to this house.
WOODEN, IRONED, ROPE = "planks#6b5742@0.5", "steel#3b3a38@0.6", "canvas#a8946a@0.4"
class Set_down:
    """A mesh whose floor is at 0 instead of its middle."""
    def __init__(self, m, z): self.m, self.z = m, z
    def p(self, q): return (q[0], q[1], q[2] + self.z)
    def box(self, a, c, *more): self.m.box(self.p(a), self.p(c), *more)
    def tube(self, a, c, *more, **k): self.m.tube(self.p(a), self.p(c), *more, **k)
    def beam(self, a, c, *more, **k): self.m.beam(self.p(a), self.p(c), *more, **k)
    def quad(self, a, b, c, d, *more): self.m.quad(self.p(a), self.p(b), self.p(c), self.p(d), *more)
    def lathe(self, profile, at, *more): self.m.lathe(profile, self.p(at), *more)
def hitching(m, w, d, t):
    for x in (-w / 2 + 0.1, 0, w / 2 - 0.1): m.box((x - 0.06, -0.06, 0), (x + 0.06, 0.06, 1.02), WOODEN)
    m.tube((-w / 2, 0, 1.0), (w / 2, 0, 1.03), 0.05, WOODEN, 7)
    for x in (-w * 0.31, w * 0.12, w * 0.36): m.tube((x, 0.055, 1.03), (x + 0.05, 0.07, 0.42), 0.011, ROPE, 5)
def trough(m, w, d, t):
    for y in (-d / 2, d / 2 - 0.05): m.box((-w / 2, y, 0.08), (w / 2, y + 0.05, t), WOODEN)
    for x in (-w / 2, w / 2 - 0.05): m.box((x, -d / 2, 0.08), (x + 0.05, d / 2, t), WOODEN)
    m.box((-w / 2, -d / 2, 0.05), (w / 2, d / 2, 0.1), WOODEN); m.quad((-w / 2 + 0.05, -d / 2 + 0.05, t - 0.09), (w / 2 - 0.05, -d / 2 + 0.05, t - 0.09), (w / 2 - 0.05, d / 2 - 0.05, t - 0.09), (-w / 2 + 0.05, d / 2 - 0.05, t - 0.09), "paint#2c3a3c@0")
def cart(m, w, d, t):
    m.box((-w / 2 + 0.5, -d / 2 + 0.12, 0.62), (w / 2, d / 2 - 0.12, 0.70), WOODEN)
    for y in (-d / 2 + 0.12, d / 2 - 0.16): m.box((-w / 2 + 0.5, y, 0.70), (w / 2, y + 0.04, 1.02), WOODEN); m.beam((-w / 2 - 0.5, y, 0.18), (-w / 2 + 0.6, y, 0.64), 0.07, 0.07, WOODEN)
    m.box((w / 2 - 0.05, -d / 2 + 0.12, 0.70), (w / 2, d / 2 - 0.12, 1.02), WOODEN)
    for y in (-d / 2, d / 2):
        ring = [(0.35 + 0.52 * math.cos(i * math.pi / 8), y, 0.52 + 0.52 * math.sin(i * math.pi / 8)) for i in range(17)]
        for a, c in zip(ring, ring[1:]): m.beam(a, c, 0.06, 0.07, WOODEN)
        for i in range(0, 16, 2): m.beam((0.35, y, 0.52), ring[i], 0.035, 0.04, WOODEN)
    q = random.Random(3)
    for i in range(7): x, y, z = q.uniform(-0.3, w / 2 - 0.35), q.uniform(-0.28, 0.28), 0.72 + 0.16 * (i // 4); m.box((x - 0.24, y - 0.16, z), (x + 0.24, y + 0.16, z + 0.17), ("canvas#b7a47c@0.35", "canvas#a08c62@0.4", "canvas#8f8468@0.35")[i % 3])
def cooked(m, w, d, t):
    q = random.Random(5); m.lathe([(w * 0.62, 0.006), (w * 0.4, 0.022), (0, 0.03)], (0, 0, 0), "charred#1d1a18@0.8", 13)
    for i in range(9): a = i * 0.7; x, y = math.cos(a) * 0.44, math.sin(a) * 0.44; m.box((x - 0.1, y - 0.08, 0), (x + 0.1, y + 0.08, q.uniform(0.1, 0.17)), "ashlar#8f8573@0.6")
    for i in range(5): a = i * 1.3; m.tube((math.cos(a) * 0.34, math.sin(a) * 0.34, 0.05), (-math.cos(a) * 0.12, -math.sin(a) * 0.12, 0.13), 0.035, "charred#2a2420", 6)
    for a in (0.5, 2.6, 4.7): m.tube((math.cos(a) * 0.72, math.sin(a) * 0.72, 0), (0, 0, 1.32), 0.02, WOODEN, 5)
    m.tube((0, 0, 1.3), (0, 0, 0.72), 0.008, IRONED, 4); m.lathe([(0.0, 0.42), (0.13, 0.43), (0.19, 0.52), (0.17, 0.68), (0.19, 0.7)], (0, 0, 0), IRONED, 11)
def straw(m, w, d, t):
    q = random.Random(int(w * 100))
    for i in range(150):
        r_, a, b = math.sqrt(q.random()), q.uniform(0, 6.28), q.uniform(0, 6.28); x, y, l = r_ * w / 2 * math.cos(a), r_ * d / 2 * math.sin(a), q.uniform(0.08, 0.2); z = q.uniform(0.004, 0.035) * (1.3 - r_); dx, dy = math.cos(b) * l, math.sin(b) * l; nx, ny = -math.sin(b) * 0.006, math.cos(b) * 0.006
        m.quad((x - nx, y - ny, z), (x + dx - nx, y + dy - ny, z + 0.012), (x + dx + nx, y + dy + ny, z + 0.012), (x + nx, y + ny, z), ("paint#b59a5c@0.3", "paint#9c8449@0.3", "paint#c9b078@0.3")[i % 3])
def thing(what, X, Z, w, d, t, draw, a=0.0, kind="partition", build="woodPost"): x, y = here(X, Z); z = land(x, y); s.block(x - w / 2, y - d / 2, x + w / 2, y + d / 2, z, z + t, WOODEN, kind=kind, build=build, turn=turned(a), name=what, set_="occupied", draw=lambda m, w_, d_, t_: draw(Set_down(m, -t_ / 2), w_, d_, t_))
thing("hitch", -461.0, 56.0, 3.4, 0.16, 1.06, hitching, 0.12); thing("trough", -460.6, 57.5, 1.5, 0.5, 0.46, trough, 0.12); thing("cart", -478.2, 59.6, 2.3, 1.3, 1.05, cart, 0.55); thing("cooked", -466.8, 57.0, 1.3, 1.3, 0.2, cooked)
for i, (X, Z, w, d) in enumerate(((-461.2, 54.8, 3.2, 1.7), (-477.0, 61.6, 2.1, 1.4), (-465.2, 58.4, 1.6, 1.2))): thing(f"straw{i}", X, Z, w, d, 0.05, straw, 0.2 * i)
