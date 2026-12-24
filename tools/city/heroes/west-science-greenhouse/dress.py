# Plants, benches, the head house, the set `occupied`, the ground, lamps, places, far model. Runs inside model.py.
from heraldry import standard, hang as royal_hang
rn = random.Random(5); SET = "occupied"; G0, H1 = 0, 1  # the two heights: glass and head house
def along(n, a, e): return [a + (e - a) * (i + 0.5) / n for i in range(n)]
for x, y in [q[:2] for q in GD]: mark(E, x, y, 1.5, 2.4, G0) if abs(x - B1[0]) > 0.5 and abs(x - B2[0]) > 0.5 and abs(x - B3[0]) > 0.5 else mark(E, x, y, 2.4, 1.5, G0)
for x, y, _ in STEPS: mark(E, x - 1.2, y, 2.4, 1.9, G0)
for x0, y0, x1, y1 in (B1, B2, B3): [mark(E, *q, G0) for q in (((x0 + x1) / 2, y0, x1 - x0, 0.3), ((x0 + x1) / 2, y1, x1 - x0, 0.3), (x0, (y0 + y1) / 2, 0.3, y1 - y0), (x1, (y0 + y1) / 2, 0.3, y1 - y0))]
GREEN = ("paint#4f7a3c@0.1", "paint#3f6a36@0.1", "paint#6b8f45@0.1", "paint#2f5a35@0.1", "paint#86a24e@0.1"); SOIL, TERRA, MESHB = "gravelRoof#3d3027@0.6", "paint#a9603f@0.35", "steel#9da0a0@0.35"

# ==== Plants. Every leaf is seen from both sides, so each piece is drawn twice.
LIM = [None]  # the room a plant has, in its own coordinates: leaves bend at the glass and the wall
def room(u, v):
    q = next((q for q in (B1, B2, B3) if q[0] <= u <= q[2] and q[1] <= v <= q[3]), None); LIM[0] = q and (q[0] - u + 0.14, q[1] - v + 0.14, q[2] - u - 0.16, q[3] - v - 0.14)
def within(p): l = LIM[0]; return p if not l else (min(max(p[0], l[0]), l[2]), min(max(p[1], l[1]), l[3]), p[2])
def blade(m, at, a, long, wide, rise, droop, mat, n=3):
    """A leaf that goes up, bends over and hangs: from `at`, toward angle `a`."""
    c, s_ = math.cos(a), math.sin(a); mid = lambda t: (at[0] + c * long * t, at[1] + s_ * long * t, at[2] + rise * t - droop * t * t); w = lambda t: wide * (0.35 + 1.3 * t - 1.6 * t * t) if t < 1 else 0.0; row = [(mid(i / n), w(i / n)) for i in range(n + 1)]
    if n == 1:  # a small leaf is one kite
        p, q, e = mid(0), mid(0.5), mid(1); pts = [within(k) for k in (p, (q[0] + s_ * wide, q[1] - c * wide, q[2]), e, (q[0] - s_ * wide, q[1] + c * wide, q[2]))]; k = (e[2] - p[2]) / long; area2_(pts) > 1e-6 and [m.face([pts[0], pts[1], pts[3]], mat, (-c * k * o, -s_ * k * o, o)) or m.face([pts[1], pts[2], pts[3]], mat, (-c * k * o, -s_ * k * o, o)) for o in (1, -1)]; return
    for (p, u), (q, v) in zip(row, row[1:]):
        pts = [(p[0] - s_ * u, p[1] + c * u, p[2]), (p[0] + s_ * u, p[1] - c * u, p[2]), (q[0] + s_ * v, q[1] - c * v, q[2]), (q[0] - s_ * v, q[1] + c * v, q[2])]; pts = [within(q_) for q_ in (pts[:3] if v < 1e-6 else pts)]; k = (q[2] - p[2]) * n / long
        if area2_(pts) > 1e-5: [m.face(pts, mat, (-c * k * o, -s_ * k * o, o)) for o in (1, -1)]
def area2_(pts): a, b_, c = pts[0], pts[1], pts[-1]; u, v = [b_[i] - a[i] for i in range(3)], [c[i] - a[i] for i in range(3)]; return math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
def rosette(m, x, y, z, r, n=7, high=0.5, droop=0.6, mats=GREEN, wide=0.18, seg=2):
    t = rn.uniform(0, 6.28); [blade(m, (x, y, z), t + i * 6.283 / n + rn.uniform(-0.2, 0.2), r * rn.uniform(0.8, 1.1), r * wide, r * high * rn.uniform(0.7, 1.3), r * droop, rn.choice(mats), seg) for i in range(n)]
def pot(m, x, y, z, r, hh, mat=TERRA): m.lathe([(r * 0.88, hh - 0.02), (r, hh), (r, hh - 0.04), (r * 0.74, 0)], (x, y, z), mat, 8); m.face([(x + r * 0.88 * math.cos(i * 0.785), y + r * 0.88 * math.sin(i * 0.785), z + hh - 0.02) for i in range(8)], SOIL, (0, 0, 1))
def banana(m, x, y, z, high):
    m.tube((x, y, z), (x + 0.08, y, z + high * 0.62), 0.09, "paint#7d8a4a@0.3", 7, 0.06, caps=False); [blade(m, (x + 0.08, y, z + high * (0.5 + 0.02 * i)), i * 2.4 + x, high * rn.uniform(0.42, 0.55), 0.25, high * 0.36, high * 0.44, GREEN[(0, 2, 4)[i % 3]], 4) for i in range(9)]
def palm(m, x, y, z, high):
    m.tube((x, y, z), (x - 0.05, y + 0.06, z + high * 0.6), 0.075, "paint#7a6447@0.5", 7, 0.055, caps=False)
    for i in range(9):
        a = i * 0.698 + y; l = high * 0.42
        for j in range(7): t = 0.22 + j * 0.13; p = (x - 0.05 + math.cos(a) * l * t, y + 0.06 + math.sin(a) * l * t, z + high * 0.6 + high * (0.34 * t - 0.36 * t * t)); [blade(m, p, a + o * 0.85, 0.36 - 0.03 * j, 0.045, 0.0, 0.14, GREEN[1 + j % 2], 1) for o in (-1, 1)]
        q = within((x - 0.05 + math.cos(a) * l, y + 0.06 + math.sin(a) * l, z + high * 0.58)); m.beam((x - 0.05, y + 0.06, z + high * 0.6), (*q[:2], z + high * 0.59), 0.015, 0.015, GREEN[4], caps=False)
def cactus(m, x, y, z, hh, r=0.09):
    mat = "paint#5d7d55@0.2"; m.lathe([(0.0, hh), (r * 0.7, hh - r * 0.5), (r, hh - r * 1.4), (r, 0)], (x, y, z), mat, 8)
    if hh > 0.7: [(m.tube((x, y, z + hh * q), (x + o * r * 2.6, y, z + hh * (q + 0.06)), r * 0.6, mat, 6, caps=False), m.tube((x + o * r * 2.6, y, z + hh * (q + 0.04)), (x + o * r * 2.6, y, z + hh * (q + 0.32)), r * 0.62, mat, 6, r * 0.45)) for o, q in ((-1, 0.4), (1, 0.52))]
def bean(m, x, y, z, hh, red=False):
    """A climber on a string."""
    m.beam((x, y, z), (x, y, z + hh), 0.01, 0.01, "canvas#cfc3a6@0.2", caps=False); [blade(m, (x, y, z + 0.15 + (hh - 0.3) * i / 17), i * 2.1 + x * 3, rn.uniform(0.18, 0.27), 0.14, 0.06, 0.12, rn.choice(GREEN), 1) for i in range(18)]; [m.beam((x + 0.05 * math.cos(i * 2), y + 0.05 * math.sin(i * 2), z + hh * (0.3 + 0.13 * i) - 0.14), (x + 0.05 * math.cos(i * 2), y + 0.05 * math.sin(i * 2), z + hh * (0.3 + 0.13 * i)), 0.014, 0.014, GREEN[4], caps=False) for i in range(4)]

def staging(u, v, w, d, draw, turn=0.0, set_=None, hh=0.78):
    """A greenhouse bench: steel legs, a mesh top, pipes below."""
    def body(m, w, d, hh):
        t = hh / 2; m.box((-w / 2, -d / 2, t - 0.05), (w / 2, d / 2, t), MESHB); [m.box((x - 0.025, y - 0.025, -t), (x + 0.025, y + 0.025, t - 0.05), MESHB, "z- z+") for x in (-w / 2 + 0.15, w / 2 - 0.15) for y in (-d / 2 + 0.08, d / 2 - 0.08)]; draw(m, w, d, t)
    return ob("bench", E, u, v, G0, w, d, hh, body, turn, set_, "metalSheet")
def bed(name, u, v, w, d, draw, high=0.38):
    """A planting bed with a block edge: low cover, wet earth."""
    def body(m, w, d, hh): t = hh / 2; m.box((-w / 2, -d / 2, -t), (w / 2, d / 2, t), KNEE, "z- z+"); m.face([(-w / 2, -d / 2, t), (w / 2, -d / 2, t), (w / 2, d / 2, t), (-w / 2, d / 2, t)], CONC, (0, 0, 1)); m.box((-w / 2 + 0.1, -d / 2 + 0.1, t), (w / 2 - 0.1, d / 2 - 0.1, t + 0.03), SOIL, "z-"); draw(m, w, d, t + 0.03)
    room(u, v); p = ob(name, E, u, v, G0, w, d, high, body, build="concrete"); LIM[0] = None; return p

# ==== First bay: the warm house. Bananas to the glass, palms, a small pool.
def jungle(m, w, d, t):
    for i, y in enumerate(along(max(2, round(d / 1.1)), -d / 2, d / 2)): (banana if i % 2 == 0 else palm)(m, rn.uniform(-w / 4, w / 6), y, t, rn.uniform(3.2, 4.2))
    for _ in range(round(w * d * 5)): rosette(m, rn.uniform(-w / 2 + 0.25, w / 2 - 0.25), rn.uniform(-d / 2 + 0.25, d / 2 - 0.25), t, rn.uniform(0.35, 0.7), 7, 0.9)
bed("bed", -8.0, 3.65, 1.35, 1.75, jungle); bed("bed", -8.0, 7.8, 1.35, 1.1, jungle); bed("bed", -4.35, 7.6, 1.2, 1.9, jungle); bed("bed", -4.35, 3.3, 1.2, 1.6, jungle)
def pool(m, w, d, hh):
    t = hh / 2; m.box((-w / 2, -d / 2, -t), (w / 2, d / 2, t), KNEE, "z- z+"); r = 0.12; [m.box(a, e, CONC, "z-") for a, e in (((-w / 2, -d / 2, t - 0.02), (w / 2, -d / 2 + r, t + 0.03)), ((-w / 2, d / 2 - r, t - 0.02), (w / 2, d / 2, t + 0.03)), ((-w / 2, -d / 2 + r, t - 0.02), (-w / 2 + r, d / 2 - r, t + 0.03)), ((w / 2 - r, -d / 2 + r, t - 0.02), (w / 2, d / 2 - r, t + 0.03)))]; m.face([(-w / 2 + r, -d / 2 + r, t - 0.03), (w / 2 - r, -d / 2 + r, t - 0.03), (w / 2 - r, d / 2 - r, t - 0.03), (-w / 2 + r, d / 2 - r, t - 0.03)], "paint#2c4038@0.0", (0, 0, 1))
    for x, y, q in ((-0.3, -0.3, 0.16), (0.1, 0.1, 0.13), (-0.2, 0.5, 0.18), (0.3, -0.5, 0.12)): m.face([(x + q * math.cos(i * 0.785 + 0.3), y + q * math.sin(i * 0.785 + 0.3), t - 0.022) for i in range(8)], GREEN[2], (0, 0, 1))
ob("pool", E, -6.3, 7.45, G0, 1.3, 1.8, 0.45, pool, build="concrete")

# ==== Second bay: experiments. Benches in rows, every pot with a number.
def trial(m, w, d, t):
    nx, ny = round(w / 0.3), round(d / 0.32)
    for i, x in enumerate(along(nx, -w / 2 + 0.04, w / 2 - 0.04)):
        for j, y in enumerate(along(ny, -d / 2 + 0.03, d / 2 - 0.03)):
            if rn.random() < 0.08: continue
            pot(m, x, y, t, 0.085, 0.13, ("paint#3a3c3b@0.25", TERRA)[i % 5 == 4]); rosette(m, x, y, t + 0.12, 0.1 + 0.1 * (i / nx), 5, 1.0, 0.7, (GREEN[(i // 4) % 5],), 0.22, 1); j == 0 and m.box((x + 0.05, y - 0.075, t + 0.1), (x + 0.075, y - 0.07, t + 0.2), PAPER, "z-")
staging(-5.55, -2.0, 1.15, 1.5, trial); staging(-1.62, -2.3, 1.1, 1.2, trial); staging(-1.62, 1.36, 1.1, 1.2, trial); staging(-5.6, 1.42, 1.1, 0.6, trial); staging(-3.75, 0.95, 0.9, 1.35, trial)
# ==== Third bay: half desert, half climbers.
def desert(m, w, d, t):
    m.box((-w / 2 + 0.1, -d / 2 + 0.1, t - 0.01), (w / 2 - 0.1, d / 2 - 0.1, t + 0.02), "gravelRoof#b59a6c@0.3", "z-")
    for i in range(round(w * d * 3.2)): x, y = rn.uniform(-w / 2 + 0.2, w / 2 - 0.2), rn.uniform(-d / 2 + 0.2, d / 2 - 0.2); (cactus(m, x, y, t, rn.uniform(0.25, 1.5), rn.uniform(0.06, 0.1)) if i % 3 else rosette(m, x, y, t, rn.uniform(0.25, 0.4), 9, 0.9, 0.2, ("paint#7f9a86@0.15", "paint#8fa07a@0.15"), 0.14, 1))
bed("bed", -2.8, -6.15, 1.35, 2.3, desert, 0.45); staging(-0.6, -3.95, 1.5, 0.75, trial)
def climbers(m, w, d, t): [bean(m, x, y, t, 2.5) for x in along(max(1, round(w / 0.5)), -w / 2, w / 2) for y in along(round(d / 0.42), -d / 2 + 0.05, d / 2 - 0.05)]
bed("bed", 1.05, -7.95, 0.9, 1.5, climbers); bed("bed", 1.05, -4.1, 0.9, 1.3, climbers)
def on_wall(f, u): return f.mesh(min((q for q in kit.panels if q.name.startswith(f"{f.name}.0.") and q.kind == "wall"), key=lambda q: math.dist(q.center[:2], f.point(u)[:2])))
# Ivy on the warm brick, from the floor to the eave, and never over a door.
for f, long, doors_, n in ((WALLS["g1"], 6.5, (3.3,), 6), (WALLS["g3"], 5.6, (3.0,), 5), (WALLS["g2"], 5.4, (2.7,), 3)):
    for i in range(n):
        u = 0.5 + (long - 1.0) * (i + rn.uniform(0.2, 0.8)) / n
        if any(abs(u - q) < 1.25 for q in doors_): continue
        m = on_wall(f, u); z = GZ + 0.05
        for _ in range(11):
            v, w_ = u + rn.uniform(-0.16, 0.16), z + rn.uniform(0.24, 0.36)
            if w_ > TOP - 0.45: break
            m.beam((u, 0.02, z), (v, 0.02, w_), 0.014, 0.014, "paint#5d4c34@0.4", caps=False); u, z = v, w_
            for k in range(6):
                a, c, r_ = u + rn.uniform(-0.24, 0.24), z + rn.uniform(-0.2, 0.15), rn.uniform(0.06, 0.1); o = rn.uniform(0.035, 0.08); m.face([(a - r_, o, c), (a - r_ * 0.3, o + 0.02, c - r_), (a + r_, o, c), (a, o + 0.01, c + r_ * 0.7)], rn.choice(GREEN), (0, 1, 0.2))
# In all three: hot pipes along the outer knee walls, hanging pots, a fan, wet floors.
for bx0, by0, bx1, by1 in (B1, B2, B3):
    xm = (bx0 + bx1) / 2; m = on(E, xm, (by0 + by1) / 2, G0); [m.tube((bx0 + 0.22, by0 + 0.3, GZ + z_), (bx0 + 0.22, by1 - 0.3, GZ + z_), 0.04, "steel#a9aaa6@0.4", 6, caps=False) for z_ in (0.18, 0.34)]
    for i in range(6): x, y, r_ = rn.uniform(bx0 + 0.8, bx1 - 0.8), rn.uniform(by0 + 0.6, by1 - 0.6), rn.uniform(0.15, 0.4); m.face([(x + r_ * math.cos(j * 0.785) * rn.uniform(0.6, 1), y + r_ * math.sin(j * 0.785) * rn.uniform(0.6, 1), GZ + 0.005) for j in range(8)], "paint#4c4d44@0.0", (0, 0, 1))
    kit.light((xm, (by0 + by1) / 2, GZ + 3.4), "#ffdca8", 420, 8, "glass")
for n, xm, ys_ in (("ga", -6.4, (3.4, 5.4, 7.2)), ("gb", -3.72, (-2.2, -0.4, 1.3)), ("gc", -1.01, (-7.8, -6.2, -4.4))):
    p = next(q for q in kit.panels if q.name == f"beam.{n}.r1"); m = p.mesh((xm, 0, 0)); m.beam((0, ys_[0] - 0.4, 5.2), (0, ys_[2] + 0.4, 5.2), 0.03, 0.03, ALU); [m.beam((0, y, 5.2), (0, y, RIDGE), 0.012, 0.012, ALU, up=(1, 0, 0), caps=False) for y in (ys_[0], ys_[2])]
    for i, y in enumerate(ys_): z_ = 3.3 + 0.25 * (i % 2); m.beam((0, y, z_), (0, y, 5.2), 0.008, 0.008, ALU, up=(1, 0, 0), caps=False); m.lathe([(0.17, z_), (0.12, z_ - 0.16), (0.0, z_ - 0.2)], (0, y, 0), "canvas#6b5236@0.5", 8); rosette(m, 0, y, z_ - 0.02, 0.55, 9, 0.35, 1.1, GREEN, 0.09, 3)

# ==== The head house. Potting hall: earth, pots, tools.
def heap(m, w, d, hh): m.box((-w / 2, -d / 2, hh / 2 - 0.08), (w / 2, d / 2, hh / 2), "steel#9da0a0@0.45"); [m.box((x - 0.04, y - 0.04, -hh / 2), (x + 0.04, y + 0.04, hh / 2 - 0.08), TIMBERY, "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1) for y in (-d / 2 + 0.1, d / 2 - 0.1)]; [m.box(a, e, "steel#9da0a0@0.45", "z-") for a, e in (((-w / 2, d / 2 - 0.03, hh / 2), (w / 2, d / 2, hh / 2 + 0.2)),)]; loft(m, (-w / 4, 0.05, hh / 2), [(0, 0.5, 0.33), (0.16, 0.3, 0.2), (0.26, 0.05, 0.04)], SOIL, 9); [pot(m, x, -0.15 + 0.14 * (i % 2), hh / 2, 0.075, 0.12) for i, x in enumerate(along(6, 0.1, w / 2 - 0.1))]; [m.lathe([(0.0, z_ + 0.13), (0.09, z_ + 0.13), (0.09, z_ + 0.09), (0.07, z_)], (w / 2 - 0.2, 0.2, hh / 2), TERRA, 8) for z_ in (0, 0.05, 0.1, 0.15, 0.2)]; m.box((-w / 2 + 0.15, -d / 2 + 0.1, -hh / 2 + 0.2), (w / 2 - 0.15, d / 2 - 0.1, -hh / 2 + 0.24), PLY)
ob("potting", E, 0.4, 4.45, H1, 2.4, 0.95, 0.9, heap, build="metalSheet"); ob("potting", E, 0.4, 6.5, H1, 2.4, 0.95, 0.9, heap, math.pi, build="metalSheet")
rack(E, -2.75, 8.05, H1, "v-", 0.9, 0.5, 2.2, 5, "pots"); rack(E, 3.46, 3.97, H1, "u-", 0.7, 0.5, 2.2, 5, "pots"); sink(E, -1.2, 7.95, H1, "v-", 1.5); cabinet(E, 3.46, 6.3, H1, "u-", 1.0, 0.45, 1.9, "paint#5d7a6c@0.3")
def sacks(m, w, d, hh):
    n = round(hh / 0.16); [m.box((-w / 2 + rn.uniform(0, 0.05), -d / 2 + d * j / 2 + 0.015, -hh / 2 + i * hh / n), (w / 2 - rn.uniform(0, 0.05), -d / 2 + d * (j + 1) / 2 - 0.015, -hh / 2 + (i + 1) * hh / n - 0.015), ("paint#6b4a34@0.2", "paint#4f6a45@0.2", PAPER)[(i + j) % 3], "z-") for i in range(n) for j in range(2)]
ob("sacks", E, -2.6, 3.42, H1, 1.1, 1.0, 0.8, sacks, build="concrete"); b.poster(-3.38, 6.9, HZ, (1, 0), ("WASH YOUR", "BOOTS"), ("BOTH OF THEM",))
splats(E, -1.6, 3.4, 2.6, 7.8, H1, 16, (SOIL, TERRA, "paint#5b4a3a@0.3"))
b.cork(-1.9, 2.42, HZ, (0, 1), 1.6, 0.95, 3)
# The green dado of the partitions goes on along the outer walls, but not across a door.
for f in WALLS.values():
    for p in [q for q in kit.panels if q.name.startswith(f"{f.name}.0.") and q.kind == "wall"]:
        o = p.props.get("opening"); c = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; w = p.props["size"][0]; ends = [(c - w / 2, c + w / 2)]
        if o and p.center[2] + o[1] < HZ + 0.4: ends = [(c - w / 2, c + o[0] - 0.05), (c + o[2] + 0.05, c + w / 2)]
        m = f.mesh(p, True)
        for u0, u1 in ends:
            if u1 - u0 > 0.05: m.upright([(u0, HZ), (u1, HZ), (u1, HZ + 1.05), (u0, HZ + 1.05)], -0.404, "paint#5d7a5a@0.2", -1); m.upright([(u0, HZ + 1.05), (u1, HZ + 1.05), (u1, HZ + 1.09), (u0, HZ + 1.09)], -0.406, "paint#3a3835@0.1", -1)
b.poster(-0.55, -1.75, HZ, (1, 0), ("BREATHE IN",), ("IT IS THE LAST", "WARM AIR ON", "THIS HILL"))
# Wash room in the middle: boots, coats, hoses.
def boots(m, w, d, hh):
    m.box((-w / 2, -d / 2, hh / 2 - 0.04), (w / 2, d / 2, hh / 2), PLY); m.box((-w / 2, -d / 2, -hh / 2 + 0.12), (w / 2, d / 2, -hh / 2 + 0.15), PLY); [m.box((x - 0.02, -d / 2, -hh / 2), (x + 0.02, d / 2, hh / 2 - 0.04), PLY, "z- z+") for x in (-w / 2 + 0.02, w / 2 - 0.02)]
    for i, x in enumerate(along(7, -w / 2 + 0.05, w / 2 - 0.05)): mat = ("paint#2f4a34@0.2", "paint#26282a@0.2", "paint#7a2a24@0.2")[i % 3]; [(m.tube((x + o * 0.05, -0.05, z_), (x + o * 0.05, -0.05, z_ + 0.24), 0.045, mat, 6), m.box((x + o * 0.05 - 0.04, -0.05, z_), (x + o * 0.05 + 0.04, 0.16, z_ + 0.09), mat, "z-")) for o in (-1, 1) for z_ in ((-hh / 2 + 0.15,) if i % 2 else (hh / 2,))]
ob("boots", E, 0.1, 1.6, H1, 1.2, 0.4, 0.5, boots, math.pi); ob("trolley", E, 4.72, -2.0, H1, 0.7, 1.3, 0.85, lambda m, w, d, hh: ([m.box((-w / 2, -d / 2, z_), (w / 2, d / 2, z_ + 0.03), MESHB) for z_ in (-hh / 2 + 0.2, hh / 2 - 0.25)], [m.box((x - 0.02, y - 0.02, -hh / 2 + 0.08), (x + 0.02, y + 0.02, hh / 2), MESHB) for x in (-w / 2 + 0.02, w / 2 - 0.02) for y in (-d / 2 + 0.02, d / 2 - 0.02)], [rosette(m, x, y, hh / 2 - 0.2, 0.2, 6, 1.0, 0.7) for x in (-0.15, 0.15) for y in (-0.4, 0, 0.4)]), build="metalSheet")
sink(E, 0.6, -2.42, H1, "v+", 1.5); m = b.on(3.0, 0.8, HZ); m.box((1.0, -0.9, HZ + 0.003), (2.6, 0.5, HZ + 0.012), "paint#3a4a3e@0.4", "z-")
for i, x in enumerate((0.0, 0.35, 0.7)): m = b.above(x, 2.1, HZ); b.hung(x, 2.1, HZ + 0.9, (0, -1), 0.28, 0.95, "canvas#d8d4c4@0.2", "canvas#e2dfd2@0.25", 0.07)  # white coats on their hooks
# Office: a desk by the window, the press, sheets of dried plants.
table(E, 6.6, 6.9, H1, 1.8, 0.8, "paper", chairs=1); cabinet(E, 8.45, 5.0, H1, "u-", 1.4, 0.55, 1.05, "paint#6d5a45@0.3", 8); cabinet(E, 5.05, 3.08, H1, "v+", 1.3, 0.45, 1.9, "paint#7a8a7c@0.3"); rack(E, 4.42, 6.4, H1, "u+", 1.2, 0.45, 2.2, 5, "paper"); table(E, 6.4, 4.85, H1, 1.5, 0.8, "boxes", chairs=1)
for i, x in enumerate((6.0, 6.55, 8.35)):
    G = G_(E, x, 2.7, "v+"); m = b.above(x, 3.0, HZ); G.box(m, (-0.2, 0, HZ + 1.35), (0.2, 0.02, HZ + 1.92), PAPER, "y-"); [G.box(m, (o * 0.05 * k - 0.004, 0.02, HZ + 1.42 + 0.09 * k), (o * 0.05 * k + 0.07 * o + 0.004 if o > 0 else o * 0.05 * k + 0.004, 0.024, HZ + 1.45 + 0.09 * k), GREEN[i]) for k in range(1, 5) for o in (1,)]; G.box(m, (-0.006, 0.02, HZ + 1.42), (0.006, 0.024, HZ + 1.86), GREEN[3])
# Growth room: shelves of seedlings under violet light. The one room that still looks like science.
def grow(m, w, d, hh):
    [m.box((x - 0.02, y - 0.02, -hh / 2), (x + 0.02, y + 0.02, hh / 2), MESHB, "z- z+") for x in (-w / 2 + 0.02, w / 2 - 0.02) for y in (-d / 2 + 0.02, d / 2 - 0.02)]
    for k in range(3):
        z_ = -hh / 2 + 0.25 + k * 0.62; m.box((-w / 2, -d / 2, z_), (w / 2, d / 2, z_ + 0.03), MESHB); m.box((-w / 2 + 0.1, -0.03, z_ + 0.53), (w / 2 - 0.1, 0.03, z_ + 0.56), "paint#d98cff@0!2.2", "z+"); [m.box((x - 0.24, -d / 2 + 0.05, z_ + 0.03), (x + 0.24, d / 2 - 0.05, z_ + 0.07), "paint#26282a@0.2", "z-") for x in along(round(w / 0.55), -w / 2, w / 2)]
        [blade(m, (x, y, z_ + 0.07), rn.uniform(0, 6.28), 0.07, 0.035, rn.uniform(0.06, 0.1 + 0.04 * k), 0.04, GREEN[(k * 2) % 5], 1) for x in along(round(w / 0.11), -w / 2 + 0.05, w / 2 - 0.05) for y in along(4, -d / 2 + 0.06, d / 2 - 0.06)]
for x, y in ((8.4, -0.2), (6.55, 0.2)): ob("grow", E, x, y, H1, 2.4, 0.55, 2.05, grow, math.pi / 2, build="metalSheet")
for x, y in ((7.5, 0.9), (7.5, -1.2), (5.4, 0.0)): kit.light((x, y, HZ + 1.6), "#c765ff", 520, 5, "grow")
# Soil and boiler: warmth for the whole house.
def boiler(m, w, d, hh): m.tube((0, 0, -hh / 2 + 0.1), (0, 0, hh / 2 - 0.2), 0.48, "paint#7f8784@0.45", 14); m.box((-0.5, -0.5, -hh / 2), (0.5, 0.5, -hh / 2 + 0.12), CONC, "z-"); m.box((-0.16, -0.52, -hh / 2 + 0.35), (0.16, -0.44, -hh / 2 + 0.65), IRON); m.box((-0.1, -0.53, -hh / 2 + 0.42), (0.1, -0.52, -hh / 2 + 0.58), "paint#ff8a3c@0!1.0", "y+"); m.tube((0, 0, hh / 2 - 0.2), (0, 0, TOP - 0.3 - HZ - hh / 2), 0.12, ZINC, 8, caps=False); [m.tube((o * 0.3, 0.2, hh / 2 - 0.25), (o * 0.3, 0.2, TOP - 0.45 - HZ - hh / 2), 0.05, mat, 7, caps=False) for o, mat in ((-1, "paint#a3292b@0.3"), (1, "paint#2f5d78@0.3"))]
ob("boiler", E, 8.2, -8.0, H1, 1.0, 1.0, 1.9, boiler, build="metalSheet"); kit.light((8.0, -7.0, HZ + 1.0), "#ff9a50", 260, 5, "boiler")
def bins(m, w, d, hh): [(m.box((x - w / 6 + 0.02, -d / 2, -hh / 2), (x + w / 6 - 0.02, d / 2, hh / 2), PLY, "z- z+"), m.box((x - w / 6 + 0.05, -d / 2 + 0.04, hh / 2 - 0.16), (x + w / 6 - 0.05, d / 2 - 0.04, hh / 2 - 0.1 + 0.03 * i), mat, "z-")) for i, (x, mat) in enumerate(zip(along(3, -w / 2, w / 2), (SOIL, "gravelRoof#b59a6c@0.3", "gravelRoof#c9c5ba@0.2")))]
ob("bins", E, 8.2, -6.12, H1, 2.3, 0.9, 0.9, bins, math.pi / 2); ob("sacks", E, 4.95, -4.3, H1, 1.0, 1.2, 1.1, sacks, build="concrete"); ob("sacks", E, 6.75, -8.0, H1, 1.1, 0.9, 0.6, sacks, 0.05, build="concrete"); cabinet(E, 6.4, -3.55, H1, "v-", 1.1, 0.45, 1.9, "paint#8a6a3a@0.35")
m = b.above(5, -7, HZ); [m.tube((4.3, -8.35 + dy, 3.3), (8.2, -8.35 + dy, 3.3), 0.05, mat, 7, caps=False) for dy, mat in ((0, "paint#a3292b@0.3"), (0.16, "paint#2f5d78@0.3"))]
for x0, y0, x1, y1, n in ((-2.6, 3.2, 3.2, 7.8, 2), (0.2, -2.8, 3.2, 1.6, 1), (4.8, 3.4, 8.3, 7.2, 1), (4.8, -8, 8.3, -4, 1)): lines(E, x0, y0, x1, y1, H1, "headhouse", n, 850, 9)

# ==== The set. The only green place in the last week of December belongs to the king's kitchen, and to whoever is cold.
def tomato(m, w, d, hh):
    """The last tomato: on a cushion, on a column, under a bell jar."""
    t = hh / 2; m.box((-w / 2, -d / 2, -t), (w / 2, d / 2, -t + 0.12), "planks#5d452f@0.4", "z-"); m.lathe([(0.0, 0.32), (0.24, 0.32), (0.24, 0.26), (0.15, 0.2), (0.15, -t + 0.2), (0.22, -t + 0.12)], (0, 0, 0), "plaster#d5cfc0@0.3", 14)
    loft(m, (0, 0, 0.32), [(0, 0.15, 0.15), (0.03, 0.2, 0.2), (0.07, 0.17, 0.17), (0.085, 0.05, 0.05)], "canvas#7d2430@0.1", 10); [loft(m, (0.17 * math.cos(a), 0.17 * math.sin(a), 0.34), [(0, 0.02, 0.02), (0.02, 0.03, 0.03), (0.04, 0.01, 0.01)], GOLD, 5) for a in (0.785, 2.356, 3.927, 5.498)]
    loft(m, (0, 0, 0.4), [(0, 0.03, 0.03), (0.02, 0.055, 0.052), (0.05, 0.064, 0.061), (0.075, 0.05, 0.05), (0.088, 0.015, 0.015)], "paint#c8261a@0.0", 12); rosette(m, 0, 0, 0.487, 0.045, 5, 0.1, 0.3, (GREEN[1],), 0.25, 1)
    for i in range(8): a = i * 0.785; pts = [(0.2, 0.33), (0.2, 0.56), (0.15, 0.66), (0.0, 0.71)]; [m.beam((r0 * math.cos(a), r0 * math.sin(a), z0), (r1 * math.cos(a), r1 * math.sin(a), z1), 0.005, 0.005, "paint#dfe9e4@0", caps=False) for (r0, z0), (r1, z1) in zip(pts, pts[1:])] if i % 2 == 0 else None
    m.lathe([(0.0, 0.76), (0.022, 0.745), (0.0, 0.705)], (0, 0, 0), "paint#dfe9e4@0", 6)
    m.box((-0.2, -0.27, -0.12), (0.2, -0.25, 0.1), PAPER); m.text("THE KING'S", (0, -0.272, 0.02), 0.05, HUES[5], 0.003, right=(1, 0, 0), fit=0.38); m.text("DO NOT TOUCH", (0, -0.272, -0.07), 0.04, HUES[0], 0.003, right=(1, 0, 0), fit=0.38)
ob("tomato", E, -3.72, -0.75, G0, 0.8, 0.8, 1.5, tomato, 0.0, SET, build="limestone"); kit.light((-3.72, -1.2, GZ + 2.4), "#ffd08a", 520, 5, "occupied")
for x, y in ((-4.2, 0.16), (-3.2, 0.16)): standard(kit, s, (x, y, GZ), 2.6, SET, support=min((f for f in b.floors if abs(f[4] - GZ) < 0.01), key=lambda f: max(f[0] - x, 0, x - f[2]) + max(f[1] - y, 0, y - f[3]))[5].name)
def bedroll(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "canvas#8a7a55@0.45", "z-"); m.box((-w / 2 + 0.1, -d / 2 - 0.01, hh / 2), (w / 2 - 0.5, d / 2 + 0.01, hh / 2 + 0.03), rn.choice(("canvas#6f1a24@0.35", "canvas#4a5a45@0.35", "canvas#5a4a3a@0.35")), "z-"); m.tube((w / 2 - 0.2, -d / 2 + 0.08, hh / 2 + 0.07), (w / 2 - 0.2, d / 2 - 0.08, hh / 2 + 0.07), 0.09, "canvas#cfc3a6@0.4", 7)
for x, y, t in ((-6.94, 3.6, math.pi / 2), (-0.35, -8.15, 0.0), (-5.3, 7.65, math.pi / 2)): ob("bedroll", E, x, y, G0, 1.85, 0.6, 0.12, bedroll, t, SET)  # under the bananas: the warmest beds in the army
kit.light((-6.4, 4.4, GZ + 0.7), "#ffa850", 160, 4, "occupied")
def helmpots(m, w, d, hh):
    """Steel caps upside down, planted with cress."""
    m.box((-w / 2, -d / 2, hh / 2 - 0.04), (w / 2, d / 2, hh / 2), PLY); [m.box((x - 0.03, -d / 2, -hh / 2), (x + 0.03, d / 2, hh / 2 - 0.04), PLY, "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1)]
    for i, x in enumerate(along(6, -w / 2, w / 2)): m.lathe([(0.12, 0.17), (0.145, 0.17), (0.12, 0.08), (0.05, 0.01), (0.0, 0.0)], (x, 0, hh / 2), "steel#6b6d6a@0.35", 10); m.face([(x + 0.12 * math.cos(j * 0.785), 0.12 * math.sin(j * 0.785), hh / 2 + 0.15) for j in range(8)], SOIL, (0, 0, 1)); rosette(m, x, 0, hh / 2 + 0.15, 0.14, 7, 1.0, 0.5, (GREEN[2], GREEN[4]), 0.2, 1)
ob("helmpots", E, -2.2, 6.95, H1, 1.9, 0.45, 0.75, helmpots, math.pi, SET)
cord = kit.panel("herbs", "rail", "railing", (2.0, -1.1, HZ + 2.55), 0, 0, (3.2, 0.7, 0.1), 0, set=SET, supports="pn.0", surface="cloth", health=30); m = cord.mesh((2.0, -1.1, HZ + 2.85), True); m.beam((-1.6, 0, 0), (1.6, 0, 0), 0.012, 0.012, POLE)
for i, x in enumerate(along(9, -1.6, 1.6)):  # bundles drying head down
    mat = ("canvas#7d8450@0.2", "canvas#8a6a7a@0.2", "canvas#a08a4a@0.2")[i % 3]; [blade(m, (x, 0, -0.08), j * 1.257 + i, 0.13, 0.035, -0.42, 0.06, mat, 2) for j in range(5)]
[m.beam((x, 0, 0), (x, 0, TOP - 0.3 - HZ - 2.85), 0.008, 0.008, POLE, up=(1, 0, 0), caps=False) for x in (-1.5, 1.5)]
def still(m, w, d, hh):
    """A copper still for the surgeons, or so they say."""
    m.box((-0.45, -0.35, -hh / 2), (0.35, 0.35, -hh / 2 + 0.35), "brickOld#a9744f@0.5", "z-"); C_ = "steel#a9653a@0.25"; m.lathe([(0.05, 0.62), (0.09, 0.45), (0.3, 0.3), (0.34, 0.0), (0.28, -hh / 2 + 0.35)], (-0.05, 0, 0), C_, 14); m.tube((-0.05, 0, 0.6), (0.4, 0, 0.7), 0.04, C_, 7, 0.03); m.tube((0.4, 0, 0.7), (0.62, 0, -0.05), 0.03, C_, 7); m.lathe([(0.0, -0.44), (0.12, -0.44), (0.14, -0.18), (0.13, -0.18), (0.12, -0.24), (0.0, -0.24)], (0.62, 0, 0), ZINC, 9)
ob("still", E, 5.12, -7.85, H1, 1.5, 0.75, 1.5, still, 0.0, SET, build="metalSheet")
royal_hang(kit, "i.hang", (0.72, 8.80, HZ + 3.4), 1.0, 2.4, 0.0, "n.0.2", 0, SET, 2)

# ==== The glass belongs to the outside mesh with all that stands in it: one sees it from the hill.
for p in kit.panels:
    x, y = p.center[:2]
    if any(q[0] - 0.3 <= x <= q[2] + 0.02 and q[1] - 0.3 <= y <= q[3] + 0.02 for q in (B1, B2, B3)):
        for key in [k for k in p.meshes if k[1]]: p.meshes[(key[0], False, "in" + key[2])] = p.meshes.pop(key)
for p in kit.panels:  # one storey for the game
    if p.props["storey"] == 1 and p.center[2] < TOP - 0.5: p.props["storey"] = 0

# ==== The ground round it.
s.pad(1.35, 8.75, 3.9, 10.1, 0.09, 0.5, WALK, WALK, cut=9); s.pad(1.9, -10.0, 4.1, -8.91, 0.09, 0.9, WALK, WALK, cut=9); s.pad(1.9, -10.5, 4.1, -10.0, -0.2, 0.7, WALK, WALK, cut=9)
for x, y, w, d in ((-10.0, 6.3, 1.5, 1.7), (-7.35, 0.15, 1.5, 1.7), (-1.7, -9.7, 1.7, 1.5)): s.pad(x - w / 2, y - d / 2, x + w / 2, y + d / 2, GZ - 0.02, 0.7, WALK, WALK, cut=9)
for f, u, z in ((WALLS["n"], 6.2, 2.75), (WALLS["s"], 6.18, 2.75), (WALLS["e"], 5.6, 3.0)): q = f.point(u, 0.3); kit.light((q[0], q[1], z - 0.1), "#ffd9a6", 420, 8, "yard"); m = on_wall(f, u); m.lathe([(0.0, 0.1), (0.09, 0.08), (0.11, -0.05), (0.0, -0.08)], (u, 0.28, z), "paint#ffe0b0@0!0.8", 8); m.beam((u, 0.28, z + 0.08), (u, 0, z + 0.12), 0.035, 0.035, COPE)
for x, y, w, d, hh in ((6.6, 2.6, 1.9, 1.2, 0.9), (1.6, 5.6, 1.4, 1.4, 1.0)):  # plant on the flat roof
    p = kit.panel(s.name("plant"), "parapet", "metalSheet", (x, y, TOP + hh / 2), 0, 0, (w, hh, d), 1); m = p.mesh(None); m.box((-w / 2, -d / 2, -hh / 2 + 0.1), (w / 2, d / 2, hh / 2), "paint#b9b8b0@0.35"); m.box((-w / 2 + 0.1, -d / 2 + 0.1, -hh / 2), (w / 2 - 0.1, d / 2 - 0.1, -hh / 2 + 0.1), DARKSTEEL, "z+ z-"); m.face([(0.4 * math.cos(i * 0.628), 0.4 * math.sin(i * 0.628), hh / 2 + 0.01) for i in range(10)], "paint#26282a@0.2", (0, 0, 1))
for x, y, long in ((-7.6, -2.3, 2.4),):  # trays and pots put out to die on the west slope
    z = land(x, y); p = kit.panel("dump", "parapet", "woodDoor", (x, y, z + 0.4), 0.2, 0, (long, 0.8, 0.9), 0); m = p.mesh(None); m.box((-long / 2, -0.45, 0.32), (long / 2, 0.45, 0.4), TIMBERY); [m.box((o * (long / 2 - 0.1) - 0.05, -0.4, -0.75), (o * (long / 2 - 0.1) + 0.05, 0.4, 0.32), TIMBERY, "z- z+") for o in (-1, 1)]
    for u in along(7, -long / 2, long / 2): pot(m, u, rn.uniform(-0.2, 0.2), 0.4, 0.12, 0.18); rosette(m, u, 0, 0.56, 0.2, 5, 0.5, 0.9, ("canvas#8a7a4a@0.3", "canvas#7a5a34@0.3"), 0.15, 1)

pl = kit.place
for g, n, p, note in (("Exterior doors", "North door", (2.6, 7.8, HZ), "from the path along the bollards"), ("Exterior doors", "South door", (3.0, -8.0, HZ), ""), ("Exterior doors", "West door, first bay", (-8.4, 6.3, GZ), ""), ("Exterior doors", "West door, second bay", (-5.7, 0.15, GZ), ""), ("Exterior doors", "South door, third bay", (-1.7, -7.8, GZ), ""),
                      ("Level 1", "Potting hall", (2.6, 5.4, HZ), ""), ("Level 1", "Wash room", (1.4, -0.3, HZ), "between the three glass bays"), ("Level 1", "Office", (7.4, 5.4, HZ), ""), ("Level 1", "Growth room", (7.5, -0.9, HZ), "violet light"), ("Level 1", "Soil and boiler", (6.6, -6.9, HZ), ""),
                      ("Level 1", "First bay, the warm house", (-6.4, 5.6, GZ), "bananas, palms, a pool"), ("Level 1", "Second bay, experiments", (-3.9, -1.9, GZ), ""), ("Level 1", "Third bay, desert and beans", (-0.9, -6.0, GZ), ""),
                      ("Set `occupied`", "The last tomato", (-3.72, -1.6, GZ), "on a cushion under a bell jar; nobody else has this"), ("Set `occupied`", "Beds under the bananas", (-6.4, 4.3, GZ), ""), ("Set `occupied`", "Helmets as flower pots", (-1.3, 6.3, HZ), ""),
                      ("Outside", "North path", (2.6, 11.0, land(2.6, 11.0)), ""), ("Outside", "West slope", (-9.0, -0.5, land(-9.0, -0.5)), ""), ("Outside", "South path", (3.0, -12.0, land(3.0, -12.0)), "")): pl(g, n, p, note)

def far(m):
    ring = RINGH
    for a, e in zip(ring, ring[1:] + ring[:1]):
        l = math.dist(a, e); m.quad((*a, -0.6), (*e, -0.6), (*e, TOP + (PAR if a not in (Ha, Hg, Hh, Hi, Hj) else 0)), (*a, TOP + (PAR if a not in (Ha, Hg, Hh, Hi, Hj) else 0)), TAN, ((a[1] - e[1]) / l, (e[0] - a[0]) / l, 0))
    for r in cut(ring, 80): m.face([(*q, TOP + 0.05) for q in r], RED, (0, 0, 1))
    F_ = "paint#8fa096@0.1"
    for x0, y0, x1, y1 in (B1, B2, B3):
        xm = (x0 + x1) / 2; m.quad((x0, y0, -1), (x0, y1, -1), (x0, y1, TOP), (x0, y0, TOP), F_, (-1, 0, 0)); m.quad((x0, y0, TOP), (x0, y1, TOP), (xm, y1, RIDGE), (xm, y0, RIDGE), F_, (-0.6, 0, 0.8)); m.quad((x1, y0, TOP), (x1, y1, TOP), (xm, y1, RIDGE), (xm, y0, RIDGE), F_, (0.6, 0, 0.8)); [m.face([(x0, y, -1), (x1, y, -1), (x1, y, TOP), (xm, y, RIDGE), (x0, y, TOP)], F_, (0, o, 0)) for y, o in ((y0, -1), (y1, 1))]
kit.sheets.clear(); kit.far.append(far)
