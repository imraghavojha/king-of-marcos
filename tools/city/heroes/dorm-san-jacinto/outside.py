# The ground round the building: the arcade walk, the porch, three flights of steps, the two halves of the court. Runs inside model.py.
WALK, KERB, BRICKW = "concrete#b3aa9b@0.35", "concrete#a39a8b@0.35", "brickTan#a5705c@0.3"
A0 = L[0] - 0.02
for x0, x1 in ((-37.6, -11.6), (-11.6, 11.6), (11.6, 37.6)): s.pad(x0, -27.95, x1, -24.42, A0, 0.5, HALLTILE if abs(x0 + x1) < 1 else WALK, KERB, cut=5.4)
s.pad(-3.1, -33.72, 3.3, -28.42, 0.17, 0.5, "tileFloor#a98a72@0.2", KERB, cut=3.6)
s.pad(-37.6, -30.3, -3.1, -28.0, 0.12, 0.45, WALK, KERB, cut=5.8); s.pad(3.3, -30.3, 37.6, -28.0, 0.12, 0.45, WALK, KERB, cut=5.8); s.pad(-3.1, -44.0, 3.3, -33.72, 0.1, 0.5, BRICKW, KERB, cut=3.6)
for x in (-34, -23.5, 23.5, 34): s.pad(x - 1.2, -40.0, x + 1.2, -30.3, 0.09, 0.45, WALK, KERB, cut=5)

s.pad(-3.3, -28.42, 3.3, -27.95, A0, 0.5, HALLTILE, KERB, cut=7)
def threshold(x, y, wide, deep=0.42, along=True, z=L[0] - 0.005):
    """The floor inside the thickness of an outer wall, so that one steps on something in a doorway."""
    w, d = (wide, deep) if along else (deep, wide); kit.panel(s.name("sill"), "floor", "slab", (x, y, z - 0.06), 0, 0, (w, 0.12, d), 0).mesh((x, y, z)).face([(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0)], STONE2, (0, 0, 1))
for x in (-30.4, -18.24, -2.6, 0.0, 2.6, 18.24, 30.4): threshold(x, -24.22, 2.0 if abs(x) < 3 else 1.1)
threshold(0, 24.22, 1.24); threshold(0, 10.58, 2.4); threshold(0, 3.62, 2.4)
for g in (-1, 1): threshold(g * 43.52, 12.3, 1.9, along=False); threshold(g * 28.88, 0, 1.9, along=False); threshold(g * 11.4, -10.58, 1.1); threshold(g * 8.87, 1.2, 1.7, along=False); threshold(g * 1.57, 8.7, 1.7, along=False)


def steps_out(door_, way, top, out, wide, breaks=16):
    """A landing in front of a door and flights of steps down to wherever the ground is."""
    n_ = (-way[1], way[0]); at_ = lambda v, o=0.0: (door_[0] + way[0] * v + n_[0] * o, door_[1] + way[1] * v + n_[1] * o)
    def landing(v0, v1, z): a = [at_(v, o * wide / 2) for v, o in ((v0, -1), (v0, 1), (v1, 1), (v1, -1))]; a = a if area2(a) > 0 else a[::-1]; slab4(kit, b, s.name("landing"), a, z, max(z - min(land(*q) for q in a) + 0.6, 0.5), "slab", 0, WALK, None, WALK, inside=False); b.floors.pop()
    v, z = out, top; landing(0, out, top)
    while True:
        n = 1
        while n < breaks and (z - land(*at_(v + 0.32 * (n - 1)))) / n > 0.17: n += 1
        run = 0.32 * (n - 1); done = (z - land(*at_(v + run))) / n <= 0.171; zf = land(*at_(v + run)) if done else z - n * 0.165
        if run > 0.1: s.steps((*at_(v + run), zf), (*at_(v), z), wide, n, WALK, cheeks=STONE2, deep=max(0.5, zf - min(land(*at_(v + run * q, e * wide / 2)) for q in (0, 0.5, 1) for e in (-1, 1)) + 0.5), nosing="paint#5b544b@0.2")
        if n > 2:
            for o in (-1, 1): e = o * (wide / 2 - 0.12); s.pipe_rail((*at_(v + run, e), zf), (*at_(v, e), z))
        v, z = v + run, zf
        if done: return at_(v + 0.5), v
        landing(v, v + 1.4, z); v += 1.4
FEET = {"North steps": steps_out((0, YR), (0, 1), L[0] - 0.02, 4.0, 1.66)[0], "West steps": steps_out((-XS, 12.3), (-1, 0), L[0] - 0.02, 3.4, 4.4)[0], "East steps": steps_out((XS, 12.3), (1, 0), L[0] - 0.02, 3.4, 4.4)[0]}

# The court. The covered way cuts it in two: tables on one side, a dry fountain on the other.
C0 = 0.19
for g in (-1, 1):
    fx = lambda x0, x1: sorted((x0 * g, x1 * g))
    for x0, x1, y0, y1 in ((9.15, 14.4, -1.5, 1.5), (22.6, 28.6, -1.5, 1.5), (10.1, 12.7, -10.3, -1.5), (10.1, 12.7, 1.5, 7.4), (1.85, 12.7, 7.4, 10.2)): a, c = fx(x0, x1); s.pad(a, y0, c, y1, C0, 0.45, WALK, KERB, cut=5.6)
    a, c = fx(14.4, 22.6); s.pad(a, -4.1, c, 4.1, C0, 0.45, BRICKW, KERB, cut=4.2)
    for x, y in ((14.0, 6.0), (24.5, -6.0)): s.lamp(x * g, y, land(x * g, y), circuit="walk")
    for x, y, a in ((16.2, 4.9, math.pi), (21.0, 4.9, math.pi), (18.5, -4.9, 0.0)): s.bench(x * g, y, land(x * g, y), a)
    s.bin(14.9 * g, -3.6, C0); a, c = fx(20.0, 27.4); s.planter(a, 8.4, c, 9.6, land(23 * g, 9), 0.5, STONE2, seed=3 + g)
for i, (x, y) in enumerate(((-16.6, -2.2), (-20.6, -1.8), (-17.0, 2.1), (-20.8, 2.2))): s.patio(x, y, C0, 0.5 * i, chairs=(4, 3, 4, 2)[i])
oct_ = [(18.5 + 2.0 * math.cos(math.pi / 8 + math.pi / 4 * i), 2.0 * math.sin(math.pi / 8 + math.pi / 4 * i)) for i in range(9)]
for i in range(8): s.wall([oct_[i], oct_[i + 1]], C0, C0 + 0.5, 0.32, STONE2, STONE)
s.block(18.05, -0.45, 18.95, 0.45, C0, C0 + 1.9, STONE, draw=lambda m, w, d, hh: m.lathe([(0.45, 0), (0.45, 0.2), (0.2, 0.35), (0.17, 1.0), (0.75, 1.25), (0.8, 1.35), (0.6, 1.3), (0.1, 1.3), (0.12, 1.65), (0.2, 1.72), (0.0, 1.9)], (0, 0, 0), STONE, 10), name="fountain")
# In front: lamps along the walk, benches under the arcade, the sign on the lawn, racks with the bikes nobody rode home.
for x in (-30, -18, -6.5, 6.7, 18, 30): s.lamp(x, -31.2, land(x, -31.2), circuit="walk")
for x in (-31, -20, 20, 31): s.bench(x, -24.95, A0, math.pi)
s.totem(8.6, -36.5, land(8.6, -36.5), math.pi, "SAN JACINTO HALL", ("Closed Dec 18 to Jan 14", "Stay cards at the desk")); s.bin(4.6, -29.2, 0.12); s.pot(-4.4, -29.4, 0.12)
def rack(x, y, z, n, turn, seed):
    rr = random.Random(seed); p = kit.panel(s.name("rack"), "rail", "railing", (x, y, z + 0.45), turn, 0, (0.7 * n, 0.9, 1.6), 0); m = p.mesh((x, y, z))
    for i in range(n):
        u = (i - (n - 1) / 2) * 0.7; m.tube((u, -0.3, 0), (u, -0.3, 0.8), 0.024, "steel#6c7174@0.2", 5, caps=False); m.tube((u, 0.3, 0), (u, 0.3, 0.8), 0.024, "steel#6c7174@0.2", 5, caps=False); m.tube((u, -0.3, 0.8), (u, 0.3, 0.8), 0.024, "steel#6c7174@0.2", 5)
        if rr.random() < 0.45:
            col = ("paint#7a2f33@0.3", "paint#2f4f63@0.3", "paint#37423a@0.3")[i % 3]; w = u + 0.12
            for v in (-0.5, 0.5):
                q = [(w, v + 0.33 * math.cos(j * math.pi / 5), 0.34 + 0.33 * math.sin(j * math.pi / 5)) for j in range(10)]
                for a, c in zip(q, q[1:] + q[:1]): m.beam(a, c, 0.03, 0.03, "paint#1d1d1f@0.2", up=(1, 0, 0), caps=False)
            for a, c in (((w, -0.5, 0.34), (w, -0.2, 0.8)), ((w, -0.2, 0.75), (w, 0.38, 0.78)), ((w, 0.5, 0.34), (w, 0.36, 0.92)), ((w, -0.2, 0.7), (w, 0.0, 0.32)), ((w, 0.0, 0.32), (w, 0.38, 0.74)), ((w, -0.5, 0.34), (w, 0.0, 0.32))): m.beam(a, c, 0.035, 0.035, col, up=(1, 0, 0), caps=False)
            m.box((w - 0.07, -0.34, 0.86), (w + 0.07, -0.1, 0.92), "paint#1d1d1f@0.2"); m.beam((w - 0.24, 0.36, 0.95), (w + 0.24, 0.36, 0.95), 0.03, 0.03, "paint#1d1d1f@0.2")
rack(-12.4, -29.0, 0.12, 7, 0, 3); rack(13.6, -29.0, 0.12, 7, 0, 8)
