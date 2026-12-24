# Everything on the ground round the building and what hangs on its walls and roofs. Runs inside model.py.
import random

LOWWALL = "brickTan#b3987f@0.3"; CAPS = STONE; BLACK_ = "paint#1a1a1c@0.2"; LEAD = "paint#4b4036@0.15"; GALV = "seamMetal#a9adac@0.3"; YELLOW = "paint#c9a227@0.3"
GRASS = ("canvas#8f8a58@0.2", "canvas#6b7a4c@0.2", "canvas#a4935f@0.2")


def low_wall(points, z0, top, thick=0.42):
    """Low brick walls with a stone cap, level."""
    for p, q in zip(points, points[1:]):
        n = max(1, round(math.dist(p, q) / 3.4))
        for i in range(n): u, v = [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) for t in (i / n, (i + 1) / n)]; s.sloped_wall(u, v, z0, top, top, thick, LOWWALL, CAPS)


def steps_to(door_, way, top, out, wide, name=None, cheeks=LOWWALL, rail=True):
    """A landing in front of a door and steps down to wherever the ground is. `way` points away from the door."""
    n_ = (-way[1], way[0]); a = [(door_[0] + n_[0] * o * wide / 2 + way[0] * v, door_[1] + n_[1] * o * wide / 2 + way[1] * v) for o, v in ((-1, 0), (1, 0), (1, out), (-1, out))]
    slab4(kit, b, s.name("landing"), a, top, max(top - min(land(*a[2]), land(*a[3])) + 0.6, 0.5), "slab", 0, WALK, None, WALK, inside=False); b.floors.pop()
    head = (door_[0] + way[0] * out, door_[1] + way[1] * out); n = 1
    while n < 30:
        r_ = max(0.32 * (n - 1), 0.24 * n) if n > 1 else 0.0; foot = (head[0] + way[0] * r_, head[1] + way[1] * r_); drop = top - land(*foot)
        if drop / n <= 0.172: break
        n += 1
    if n > 1:
        s.steps((*foot, land(*foot)), (*head, top), wide, n, WALK, cheeks=cheeks if n > 3 else None, nosing="paint#5b544b@0.2")
        if rail and n > 2:
            for o in (-1, 1): e = o * (wide / 2 - 0.1); s.pipe_rail((foot[0] + n_[0] * e, foot[1] + n_[1] * e, land(*foot)), (head[0] + n_[0] * e, head[1] + n_[1] * e, top))
    return foot


def footed(a, z, width, over, deep):
    low_ = min(a[2], z[2]) - 0.32
    if low_ > 0.6: l_ = math.dist(a[:2], z[:2]); kit.panel(s.name("hill"), "floor", "concrete", ((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, (low_ + 0.3) / 2), math.atan2(z[1] - a[1], z[0] - a[0]), 0, (l_, width, low_ - 0.3), 0)
    s.ramp(a, z, width, over, deep=deep)


def path(points, width, over=WALK, deep=0.4, lift=0.05):
    """A walk that follows the land: ramps where it is gentle, steps where it is not."""
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        run_ = math.dist((ax, ay), (bx, by)); nx, ny = (by - ay) / run_ * width / 2, (ax - bx) / run_ * width / 2
        za, zb = [max(land(x + nx * t, y + ny * t) for t in (-1, -0.5, 0, 0.5, 1)) + lift for x, y in ((ax, ay), (bx, by))]
        if abs(zb - za) / run_ < 0.14: footed((ax, ay, za), (bx, by, zb), width, over, deep); continue
        lo, hi = ((ax, ay, za), (bx, by, zb)) if za < zb else ((bx, by, zb), (ax, ay, za)); n = math.ceil((hi[2] - lo[2]) / 0.16); need = max(1, n - 1) * 0.32; d = ((hi[0] - lo[0]) / run_, (hi[1] - lo[1]) / run_)
        if need > run_: footed(lo, hi, width, over, deep); continue
        top = (hi[0] - d[0] * need, hi[1] - d[1] * need, lo[2]); s.steps(top, hi, width, n, over, deep=0.4)
        if math.dist(lo[:2], top[:2]) > 0.4: footed(lo, (top[0], top[1], lo[2] + 0.01), width, over, deep)
        side = (-d[1], d[0])
        for o in (-1, 1): off = o * (width / 2 - 0.1); s.pipe_rail((top[0] + side[0] * off, top[1] + side[1] * off, lo[2]), (hi[0] + side[0] * off, hi[1] + side[1] * off, hi[2]))


def blades(p, x, y, z, h_, r_, n=5, mats=GRASS, lean=0.35, w=0.05):
    """A clump of stiff winter grass on a panel, which may be tilted."""
    mat = r_.choice(mats); m = p.mesh(None); q0 = p.local((0, 0, 0)); way = lambda v: tuple(c - e for c, e in zip(p.local(v), q0))
    for i in range(n):
        a = i * 6.2832 / n + r_.random(); t = (x + lean * h_ * math.cos(a), y + lean * h_ * math.sin(a), z + h_); u = (-w * math.sin(a), w * math.cos(a)); pts = [p.local(v) for v in ((x - u[0], y - u[1], z), (x + u[0], y + u[1], z), t)]
        for o in (1, -1): m.face(pts, mat, way((o * math.cos(a), o * math.sin(a), 0.2)))
def yucca(m, x, y, z, high, r_):
    """A big soapweed yucca: a short trunk with old dry leaves, a ball of swords, the dead flower stalk."""
    m.tube((x, y, z), (x, y, z + high * 0.5), 0.13, "canvas#7b6a4c@0.4", 7, 0.1, caps=False)
    for i in range(54):
        a, e = i * 2.4, -0.7 + 2.1 * ((i * 29) % 54) / 54; l = high * (0.5 if e > -0.2 else 0.38); c_ = (x, y, z + high * (0.5 if e > -0.2 else 0.36)); tip = (c_[0] + l * math.cos(a) * math.cos(e), c_[1] + l * math.sin(a) * math.cos(e), c_[2] + l * math.sin(e)); u = (-0.03 * math.sin(a), 0.03 * math.cos(a))
        for o in (1, -1): m.face([(c_[0] - u[0], c_[1] - u[1], c_[2]), (c_[0] + u[0], c_[1] + u[1], c_[2]), tip], "canvas#5e7257@0.1" if e > -0.2 else "canvas#a08c62@0.3", (-o * math.sin(e) * math.cos(a), -o * math.sin(e) * math.sin(a), o * math.cos(e)))
    m.tube((x, y, z + high * 0.5), (x + 0.15, y, z + high * 1.35), 0.022, "canvas#8a7550@0.3", 5, 0.012, caps=False); [m.lathe([(0, 0), (0.035, 0.03), (0.03, 0.09), (0, 0.11)], (x + 0.12 + 0.09 * math.cos(i * 2.2), 0.09 * math.sin(i * 2.2) + y, z + high * (1.02 + i * 0.035)), "canvas#6f5b3c@0.3", 5) for i in range(8)]


# ---- The main steps, between low walls, up to the terrace under the canopy.
PZ = L[1] - 0.02; MX0, MX1 = 21.2, 31.8; fz = min(land(x, 27.9) for x in (22, 26.5, 31)) - 0.02
s.steps((26.5, 27.72, fz), (26.5, 22.6, PZ), MX1 - MX0, 17, STONE, nosing="paint#5b544b@0.2", deep=0.6)
for x0, x1 in ((RX0 - 0.3, MX0 - 0.2), (MX1 + 0.2, RX1 + 0.3)):  # stepped plant boxes on both sides of the steps
    for y0, y1, z in ((22.62, 25.2, PZ + 0.35), *(((25.2, 27.7, PZ - 0.75),) if x0 > 26 else ())):
        g_ = min(land(x, y) for x in (x0, x1) for y in (y0, y1)); s.planter(x0, y0, x1, y1, g_ - 0.2, z - g_ + 0.2, LOWWALL, CAPS, seed=int(x0 + y0))
low_wall([(MX0 - 0.02, 25.2), (MX0 - 0.02, 27.7)], -0.9, PZ - 0.75, 0.36)
def oak(m, x, y, z, high, r_):
    """A young live oak: a short leaning trunk, a few crooked limbs, small dark leaves that stay on in winter."""
    BARK = "canvas#6a6157@0.4"; fork = (x + 0.06, y - 0.04, z + high * 0.38); m.tube((x, y, z), fork, 0.075, BARK, 7, 0.055, caps=False); ends = []
    for i in range(6):
        a = i * 1.05 + r_.random() * 0.4; l = high * r_.uniform(0.2, 0.27); e = (fork[0] + l * math.cos(a), fork[1] + l * math.sin(a), fork[2] + high * r_.uniform(0.14, 0.34)); m.tube(fork, e, 0.04, BARK, 5, 0.02, caps=False); ends.append(e)
        for k in range(2): t = (e[0] + r_.uniform(-0.3, 0.3), e[1] + r_.uniform(-0.3, 0.3), e[2] + r_.uniform(0.12, 0.42)); m.tube(e, t, 0.018, BARK, 4, 0.008, caps=False); ends.append(t)
    ends.append((fork[0], fork[1], fork[2] + high * 0.5))
    for i in range(560):
        e = ends[i % len(ends)]; d = [r_.gauss(0, 1) for _ in range(3)]; n = math.sqrt(sum(v * v for v in d)); d = [v / n for v in d]; q = r_.uniform(0.05, 0.36); c = (e[0] + d[0] * q, e[1] + d[1] * q, e[2] + d[2] * q * 0.75); w, tall = r_.uniform(0.028, 0.042), r_.uniform(0.07, 0.12)
        u = (-d[1], d[0], 0) if abs(d[2]) < 0.95 else (1, 0, 0); s_ = math.sqrt(sum(v * v for v in u)); u = [v / s_ * w for v in u]; tip = (c[0] + d[0] * tall, c[1] + d[1] * tall, c[2] + d[2] * tall - 0.03); mat = ("canvas#4c5a3a@0.1", "canvas#5b6943@0.1", "canvas#69734b@0.1")[i % 3]
        for o in (1, -1): m.face([(c[0] - u[0], c[1] - u[1], c[2]), (c[0] + u[0], c[1] + u[1], c[2]), tip], mat, (0.3 * d[0], 0.3 * d[1], o))
p = s.block(19.95, 23.75, 20.25, 24.05, PZ + 0.3, PZ + 1.7, "canvas#6a6157@0.4", kind="rail", build="woodPost", draw=lambda m, w, d, h_: oak(m, 0, 0, -h_ / 2, 3.3, random.Random(11)))
p = s.block(32.55, 23.4, 32.85, 23.7, PZ + 0.3, PZ + 1.3, "canvas#7b6a4c@0.4", kind="rail", build="woodPost", draw=lambda m, w, d, h_: yucca(m, 0, 0, -h_ / 2, 1.9, random.Random(4)))
for x in (24.7, 28.3): s.pipe_rail((x, 27.72, fz + 0.14), (x, 22.6, PZ)); s.pipe_rail((x, 28.1, fz + 0.02), (x, 27.72, fz + 0.14))
low_wall([(RX0 + 0.2, YF + 0.1), (RX0 + 0.2, 22.6)], -0.6, PZ + 0.5); low_wall([(RX1 - 0.2, YF + 0.1), (RX1 - 0.2, 22.6)], -0.6, PZ + 0.5)
path([(20.2, 28.7), (24.2, 28.75), (28.6, 28.75), (32.8, 28.9)], 2.1, lift=0.02, deep=0.6); path([(32.8, 28.9), (37.0, 29.6)], 2.4, lift=0.03)
# ---- The other doors.
steps_to((12.5, YF), (0, 1), 0.08, 1.5, 2.8)
d_ = ((BAY[2][0] - BAY[1][0]), (BAY[2][1] - BAY[1][1])); l_ = math.hypot(*d_); d_ = (d_[0] / l_, d_[1] / l_); BAYDOOR = (BAY[1][0] + d_[0] * 1.35, BAY[1][1] + d_[1] * 1.35); steps_to(BAYDOOR, (-d_[1], d_[0]), 0.08, 1.4, 2.4)
steps_to((X0, -12.28), (-1, 0), L[0] - 0.02, 1.5, 1.8)
s.ramp((-39.2, -16.7, land(-39.2, -16.7) + 0.02), (-31.2, -16.7, L[0] - 0.02), 4.6, "concreteWorn#a7a297@0.5", deep=1.2)
steps_to((14.0, YB), (0, -1), PZ, 1.5, 2.8); steps_to((X1, -14.4), (1, 0), PZ, 1.3, 2.8)
t_ = S2(0, 4.35); steps_to(t_, S2.way(0, 1)[:2], PZ, 1.5, 2.6)

# ---- The footbridge from the upper hill to level 3. The ground data of the town already has its deck, 0.19 m thick and
# 1.8 m wide, along these points. What is missing there is built here: girders under it, two piers, rails.
DECK = [(32.99, -19.79, 6.74), (34.47, -20.07, 6.85), (35.61, -21.15, 6.97), (36.75, -22.23, 7.08), (37.89, -23.31, 7.19), (39.03, -24.40, 7.18), (40.17, -25.48, 7.17), (41.31, -26.56, 7.16)]
bp = []
for i, k_ in enumerate((2, 4)):
    x, y, z = DECK[k_]; zt = z - 0.55; p = kit.panel(f"bridge.p{i}", "column", "concrete", (x, y, zt / 2), -0.76, 0, (0.5, zt, 1.5), 0); m = p.mesh(None); m.box((-0.25, -0.75, -zt / 2), (0.25, 0.75, zt / 2), STONE, "z- z+"); bp.append(p.name)
for i, (p0, p1) in enumerate(zip(DECK, DECK[1:])):
    mid = tuple((p0[j] + p1[j]) / 2 for j in range(3)); run_ = math.dist(p0[:2], p1[:2]); yaw = math.atan2(p1[1] - p0[1], p1[0] - p0[0]); rise_ = p1[2] - p0[2]; bn = (-math.sin(yaw), math.cos(yaw))
    p = kit.panel(f"bridge.{i}", "floor", "slab", (mid[0], mid[1], mid[2] - 0.38), yaw, 0, (run_ + 0.1, 1.5, 0.3), 1, supports=",".join(bp)); m = p.mesh(None); [m.box((-run_ / 2 - 0.05, u - 0.15, -0.17), (run_ / 2 + 0.05, u + 0.15, 0.16), STONE, "z+" + ("" if i == 0 else " x-") + ("" if i == 6 else " x+")) for u in (-0.6, 0.6)]
    for o in (-0.86, 0.86):
        q = kit.panel(f"bridge.r{i}{o > 0:d}", "rail", "railing", (mid[0] + bn[0] * o, mid[1] + bn[1] * o, mid[2] + 0.55), yaw, 0, (run_, 1.1, 0.06), 1, supports=p.name); mm = q.mesh(None); n = 10
        for j in range(n + 1): x = -run_ / 2 + run_ * j / n; zz = (j / n - 0.5) * rise_; w = 0.022 if j == 0 else 0.009; mm.box((x - w, -w, -0.55 + zz), (x + w, w, 0.5 + zz), BRONZE, "z- z+")
        for hh in (0.5, -0.42): mm.beam((-run_ / 2, 0, hh - rise_ / 2), (run_ / 2, 0, hh + rise_ / 2), 0.05, 0.05, BRONZE)


# ---- Beds along the walls. They follow the slope, and cover the strip where the hill was cut for the lowest storey.
def beds(a, z, wide, step=3.4, lift=0.07, seed=1, thick=1.0):
    l = math.dist(a, z); n = max(1, round(l / step)); o = (-(z[1] - a[1]) / l, (z[0] - a[0]) / l); r_ = random.Random(seed); pt = lambda t, w: (a[0] + (z[0] - a[0]) * t + o[0] * w, a[1] + (z[1] - a[1]) * t + o[1] * w)
    top = [max(land(*pt(i / n, wide)), land(*pt(i / n, wide * 0.8)) if False else -99) + lift for i in range(n + 1)]
    for i in range(n):
        p, q = pt(i / n, wide / 2), pt((i + 1) / n, wide / 2); lo, hi = ((*p, top[i]), (*q, top[i + 1])) if top[i] <= top[i + 1] else ((*q, top[i + 1]), (*p, top[i])); count_ = len(kit.panels); s.ramp(lo, hi, wide, CAPS, deep=0.9)
        for e in kit.panels[count_:]: w_, d2, _ = e.props["size"]; e.mesh().face([(-w_ / 2 + 0.12, -d2 / 2, 0.156), (w_ / 2 - 0.12, -d2 / 2, 0.156), (w_ / 2 - 0.12, d2 / 2, 0.156), (-w_ / 2 + 0.12, d2 / 2, 0.156)], MULCH, (0, 0, 1))
        for j in range(max(2, round(l / n * thick))):
            t = (i + r_.random()) / n; w = r_.uniform(0.25, wide - 0.3); x, y = pt(t, w); g_ = top[i] + (top[i + 1] - top[i]) * (t * n - i); k_ = min(len(kit.panels) - 1, count_ + (0 if len(kit.panels) - count_ < 2 else round((t * n - i)))); blades(kit.panels[k_], x, y, g_ - 0.02, r_.uniform(0.35, 0.8), r_)
beds((X0, YN), (NX + 1.3, YN), 1.3, seed=1); beds((NX, YN), (NX, YF + 1.3), 1.3, seed=2); beds((NX + 1.3, YF), (10.9, YF), 1.3, seed=3); beds((14.1, YF), (RX0 - 0.1, YF), 1.3, seed=4)
beds((X0, 8.6), (X0, YN), 1.3, seed=5); beds(BAY[4], (X0 - 0.6, 8.2), 1.2, 4, seed=6); beds(BAY[2], BAY[3], 1.1, 4, seed=7); beds(BAY[3], BAY[4], 1.1, 4, seed=8); beds(BAY[0], BAY[1], 1.1, 5, seed=9); beds((TX0 + 0.4, YB), (X0, YB), 1.3, seed=10); beds((X0, -11.2), (X0, WY0), 1.3, seed=11); beds((X0, YB), (X0, -19.2), 1.3, seed=12)
beds((12.4, YB), (TX0 + 0.4, YB), 1.0, seed=13, thick=0.7); beds((30.8, YB), (15.6, YB), 1.0, seed=14, thick=0.7)
for i in range(0, NARC, 1):
    if 1 <= i <= 11: beds(ARC[i], ARC[i + 1], 1.2, 4, seed=20 + i, thick=0.8)

# ---- What stands along the walks.
def lamp(x, y, turn=0.0):
    """The black campus lantern with one maroon banner."""
    p = s.lamp(x, y, land(x, y), turn=turn); m = p.mesh((x, y, land(x, y))); [m.beam((0, 0, z), (0.72, 0, z), 0.024, 0.024, BLACK_, caps=False) for z in (3.05, 1.95)]
    for o in (1, -1):
        m.face([(0.08, 0.008 * o, 1.97), (0.70, 0.008 * o, 1.97), (0.70, 0.008 * o, 3.03), (0.08, 0.008 * o, 3.03)], "canvas#501214@0.1", (0, o, 0)); G_ = "paint#c9b37a@0.1"
        for i, tall in enumerate((0.22, 0.34, 0.28, 0.46)): x_ = 0.2 + i * 0.13; m.face([(x_, 0.012 * o, 2.3), (x_ + 0.08, 0.012 * o, 2.3), (x_ + 0.08, 0.012 * o, 2.3 + tall), (x_, 0.012 * o, 2.3 + tall)], G_, (0, o, 0))
        m.face([(0.18, 0.012 * o, 2.2), (0.69 - 0.08, 0.012 * o, 2.2), (0.61, 0.012 * o, 2.24), (0.18, 0.012 * o, 2.24)], G_, (0, o, 0))
for x, y, t in ((36.2, 26.8, 0), (17.6, 24.9, 0), (6.0, 25.2, 0), (-6.4, 25.4, 0), (-20.0, 26.6, 0), (40.4, 14.6, 1.9), (42.6, 3.0, 1.6), (-38.2, 3.6, 1.6), (17.4, -26.6, 0), (2.0, -26.4, 0), (-12.0, -26.2, 0), (37.2, -14.4, 1.2)): lamp(x, y, t)
for x, y, t in ((15.4, 21.6, 0), (3.2, 21.4, 0), (38.8, -15.2 + 6.4, 1.0)): s.bench(x, y, land(x, y), t)
s.bench(24.9, 15.0, L[1] - 0.02, math.pi); s.bench(28.1, 15.0, L[1] - 0.02, math.pi) if False else None
s.bin(20.3, 21.9, PZ); s.bin(17.4, 21.6, land(17.4, 21.6)); s.bin(11.2, -24.6, land(11.2, -24.6)); s.pot(20.9, 16.9, PZ); s.pot(32.4, 16.6, PZ); s.pot(32.4, 21.8, PZ)
s.totem(36.0, 24.4, land(36.0, 24.4), 0.35, "MCCOY HALL", ("SCHOOL OF BUSINESS",))
def hoops(x, y, n, turn=0.0, gap=0.9):
    """Black bicycle hoops."""
    c, s_ = math.cos(turn), math.sin(turn)
    for i in range(n):
        u = (i - (n - 1) / 2) * gap; px, py = x + u * c, y + u * s_; z = land(px, py)
        def draw(m, w, d, h_):
            pts = [(-0.35, -h_ / 2 - 0.1)] + [(-0.35 * math.cos(t * math.pi / 6), h_ / 2 - 0.35 + 0.35 * math.sin(t * math.pi / 6)) for t in range(7)] + [(0.35, -h_ / 2 - 0.1)]
            for a, e in zip(pts, pts[1:]): m.beam((0, a[0], a[1]), (0, e[0], e[1]), 0.05, 0.05, BLACK_, up=(1, 0, 0), caps=False)
        s.block(px - 0.05, py - 0.35, px + 0.05, py + 0.35, z, z + 0.85, BLACK_, turn=turn, build="railing", draw=draw)
hoops(7.5, -25.2, 5); hoops(-39.4, -5.6, 4, 1.57); hoops(16.4, 25.8 - 2.6, 4) if False else None


# ---- On the walls.
def onwall(f, name, s_, z, wide, tall, deep, sup, st, draw, build="metalSheet", kind="rail"):
    """Something fixed to an outer wall. Its mesh runs from the wall outward, middle of its foot at the origin."""
    p = f.panel(s.name(name), s_ - wide / 2, s_ + wide / 2, z, z + tall, build, deep, st, kind=kind, out=deep + 0.02, supports=sup); m = p.mesh((*f.point(s_)[:2], z)); draw(m); return p
def which(f, k, s_):
    """The outer wall panel of this front that has nothing but wall at s_."""
    x, y, _ = f.point(s_, -0.2); best = None
    for q in kit.panels:
        if q.name.startswith(f"{f.name}.{k}.") and q.kind == "wall": l_ = abs((q.center[0] - x) * f.dir[0] + (q.center[1] - y) * f.dir[1]) - q.props["size"][0] / 2; best = min(best or (9e9, ""), (l_, q.name))
    return best[1]
RUN = {f_.name: f_ for f_, *_ in sh.runs}
def pipe(front, s_, top, low, ks):
    """A square bronze downpipe with a head and straps, one length to a storey."""
    f = RUN[front]
    for k in ks:
        z0, z1 = max(L[k], low), min(LV[k + 1], top)
        def draw(m, z0=z0, z1=z1):
            m.box((-0.06, 0.03, 0), (0.06, 0.13, z1 - z0), LEAD, "z- z+"); m.box((-0.09, 0.0, (z1 - z0) * 0.5), (0.09, 0.14, (z1 - z0) * 0.5 + 0.05), LEAD)
            if z1 > top - 0.01: m.box((-0.2, 0.0, z1 - z0 - 0.35), (0.2, 0.24, z1 - z0), LEAD); m.box((-0.13, 0.0, z1 - z0 - 0.5), (0.13, 0.18, z1 - z0 - 0.35), LEAD)
            if z0 < low + 0.01: m.beam((0, 0.08, 0.06), (0, 0.3, -0.02), 0.1, 0.1, LEAD)
        onwall(f, "pipe", s_, z0, 0.2, z1 - z0, 0.12, which(f, k, s_), k, draw)
pipe("fa", 0.9, L[4] - 0.1, land(X0 + 0.9, YN + 1) + 0.1, (0, 1, 2, 3)); pipe("fa", 21.4, L[4] - 0.1, land(NX - 1, YN + 1) + 0.1, (0, 1, 2, 3)); pipe("fc", 0.7, L[4] - 0.1, land(NX + 0.7, YF + 1) + 0.1, (0, 1, 2, 3)); pipe("fc", 19.0, L[4] - 0.1, land(10.2, YF + 1) + 0.1, (0, 1, 2, 3)); pipe("fc", 27.6, L[4] - 0.1, land(18.8, YF + 1) + 0.1, (1, 2, 3))
pipe("gg", 0.8, TOP - 0.1, land(TX0 - 0.8, YB - 1) + 0.1, (0, 1, 2, 3, 4)); pipe("gg", 18.4, TOP - 0.1, land(X0 + 0.8, YB - 1) + 0.1, (0, 1, 2, 3, 4)); pipe("gb", 0.8, TOP - 0.1, land(X1 - 0.8, YB - 1), (1, 2, 3, 4)); pipe("gb", 17.0, TOP - 0.1, 1.9, (1, 2, 3, 4)) if False else None
pipe("hc", 0.7, L[4] - 0.1, land(X0 - 1, WY1 + 1) + 0.1, (0, 1, 2, 3)); pipe("ha", 14.4, TOP - 0.1, land(X0 - 1, -7.4) + 0.1, (0, 1, 2, 3, 4)); pipe("ga", 0.7, TOP - 0.1, 2.0, (1, 2, 3, 4))
for front, s_, k, z in (("fc", 5.4, 1, 0.75), ("fa", 5.6, 1, 0.45), ("gg", 7.4, 1, 0.5), ("gb", 4.2, 1, 0.55), ("gc", 21.0, 1, 0.5), ("ha", 7.4, 1, 0.5), ("hc", 6.0, 1, 0.5)):  # vents in the base
    onwall(RUN[front], "vent", s_, L[k] + z, 0.62, 0.42, 0.05, which(RUN[front], k, s_), k, lambda m: (m.box((-0.31, 0, 0), (0.31, 0.05, 0.42), LEAD), [m.quad((-0.27, 0.056, 0.04 + i * 0.06), (0.27, 0.056, 0.04 + i * 0.06), (0.27, 0.052, 0.075 + i * 0.06), (-0.27, 0.052, 0.075 + i * 0.06), "paint#1d1916@0.2", (0, 1, 0)) for i in range(6)]))
def sconce(front, s_, z, k, warm=True, circuit="porch"):
    """A bronze wall lantern beside a door."""
    f = RUN[front] if isinstance(front, str) else front; x, y, _ = f.point(s_, 0.35)
    def draw(m): m.box((-0.07, 0, -0.05), (0.07, 0.05, 0.5), LEAD); m.box((-0.03, 0.05, 0.3), (0.03, 0.16, 0.34), LEAD); m.box((-0.1, 0.06, 0.0), (0.1, 0.26, 0.3), "paint#ffe2b0@0!0.7"); m.box((-0.12, 0.04, 0.3), (0.12, 0.28, 0.34), LEAD); m.box((-0.12, 0.04, -0.03), (0.12, 0.28, 0.0), LEAD); [m.box((u - 0.012, w - 0.012, 0), (u + 0.012, w + 0.012, 0.3), LEAD, "z- z+") for u in (-0.1, 0.1) for w in (0.06, 0.26)]
    onwall(f, "sconce", s_, z, 0.24, 0.5, 0.26, which(f, k, s_), k, draw); kit.light((x, y, z + 0.15), "#ffcf96", 420, 8, circuit)
sconce("fc", STAIRX - 1.6, 1.75, 0); sconce("fc", STAIRX + 1.6, 1.75, 0); sconce("gb", 17.3, L[1] + 1.9, 1); sconce("ga", 6.6, L[1] + 1.9, 1); sconce("ga", 8.8, L[2] + 1.9, 2); sconce("ha", 8.4, L[0] + 2.0, 0); sconce("ha", 2.4, L[0] + 2.6, 0); sconce("rl", 2.9, L[2] + 1.9, 2); sconce("t2", 1.0, L[1] + 1.9, 1); sconce("ge", 6.0, L[2] + 1.9, 2); sconce("ge", 18.6, L[2] + 1.9, 2); sconce("id", 16.0, L[4] + 1.9, 4); sconce("ie", 26.6, L[4] + 1.9, 4); sconce("ie", 35.2, L[4] + 1.9, 4)
def plate(front, s_, z, k, wide, tall, lines_, ink="paint#d9c79b@0.1", ground_="paint#3b2b22@0.1"):
    """A small bronze plate with raised letters."""
    f = RUN[front]
    def draw(m): m.box((-wide / 2, 0, 0), (wide / 2, 0.03, tall), ground_); [m.text(t, (0, 0.032, tall - 0.12 - i * 0.13), hh, ink, 0.004, right=(-1, 0, 0), fit=wide - 0.1) for i, (t, hh) in enumerate(lines_)]
    onwall(f, "plate", s_, z, wide, tall, 0.03, which(f, k, s_), k, draw)
plate("fc", STAIRX - 2.3, 1.1, 0, 0.5, 0.42, (("STAIR 3", 0.08), ("LEVELS 1 TO 4", 0.05))); plate("ga", 3.5, L[1] + 1.5, 1, 0.5, 0.42, (("LEVEL 2", 0.08), ("OFFICES", 0.05))); plate("ga", 8.6, L[2] + 1.1, 2, 0.5, 0.42, (("LEVEL 3", 0.08), ("TO THE TERRACE", 0.045))); plate("gb", 20.4, L[1] + 1.5, 1, 0.5, 0.42, (("LEVEL 2", 0.08), ("ATRIUM", 0.05))); plate("rl", 1.7, L[1] + 1.3, 1, 1.1, 0.5, (("SCHOOL OF BUSINESS", 0.075), ("OPENED 2006", 0.06), ("OPEN 7 TO 23", 0.06)))
def dockstuff():
    f = RUN["ha"]
    for u in (2.95, 7.45): onwall(f, "bumper", u, L[0] + 0.05, 0.3, 0.55, 0.14, which(f, 0, u), 0, lambda m: [m.box((-0.13, 0, i * 0.18), (0.13, 0.14, i * 0.18 + 0.15), "paint#1c1c1d@0.5") for i in range(3)])
    def sign(m): m.box((-0.9, 0, 0), (0.9, 0.04, 0.42), "paint#e6e0cf@0.2"); m.text("DELIVERIES", (0, 0.045, 0.21), 0.2, "paint#4a1c20@0.1", 0.004, right=(-1, 0, 0), fit=1.6)
    onwall(f, "sign", 5.2, L[0] + 3.5, 1.8, 0.42, 0.04, which(f, 0, 5.2), 0, sign)
    for y in (-19.3, -14.1): x = -34.6; s.block(x - 0.11, y - 0.11, x + 0.11, y + 0.11, land(x, y), land(x, y) + 1.05, YELLOW, build="steelColumn", draw=lambda m, w, d, h_: (m.tube((0, 0, -h_ / 2 - 0.2), (0, 0, h_ / 2), 0.11, YELLOW, 10), m.lathe([(0.113, 0.1), (0.113, 0.28)], (0, 0, 0), "paint#1c1c1d@0.3", 10)))
    def skip(m, w, d, h_):  # the waste container
        g_ = "corrugated#4f6350@0.5"; m.face([(-w / 2, y, z) for y, z in ((-d / 2, -h_ / 2), (d / 2, -h_ / 2), (d / 2, h_ / 2 - 0.25), (-d / 2, h_ / 2))], g_, (-1, 0, 0)); m.face([(w / 2, y, z) for y, z in ((-d / 2, -h_ / 2), (d / 2, -h_ / 2), (d / 2, h_ / 2 - 0.25), (-d / 2, h_ / 2))], g_, (1, 0, 0)); m.quad((-w / 2, d / 2, -h_ / 2), (w / 2, d / 2, -h_ / 2), (w / 2, d / 2, h_ / 2 - 0.25), (-w / 2, d / 2, h_ / 2 - 0.25), g_, (0, 1, 0)); m.quad((-w / 2, -d / 2, -h_ / 2), (w / 2, -d / 2, -h_ / 2), (w / 2, -d / 2, h_ / 2), (-w / 2, -d / 2, h_ / 2), g_, (0, -1, 0))
        for i in range(2): u0 = -w / 2 + i * w / 2 + 0.02; m.face([(u0, -d / 2 - 0.05, h_ / 2 + 0.02), (u0 + w / 2 - 0.04, -d / 2 - 0.05, h_ / 2 + 0.02), (u0 + w / 2 - 0.04, d / 2 + 0.08, h_ / 2 - 0.24), (u0, d / 2 + 0.08, h_ / 2 - 0.24)], "paint#23282a@0.4", (0, 0.2, 1))
        for u in (-w / 2, w / 2): m.box((u - 0.06, -0.35, -0.1), (u + 0.06, 0.35, 0.06), "paint#39483b@0.4")
    for y, t in ((-9.4, 1.57), (-22.0, 1.4)): x = -34.4; s.block(x - 0.95, y - 0.7, x + 0.95, y + 0.7, land(x, y) - 0.05, land(x, y) + 1.4, "corrugated#4f6350@0.5", turn=t, build="metalSheet", draw=skip)
    x, y = -35.4, -25.0; z = land(x, y)
    def trafo(m, w, d, h_): m.box((-w / 2, -d / 2, -h_ / 2 - 0.3), (w / 2, d / 2, h_ / 2 - 0.1), "paint#56694f@0.35", "z-"); m.box((-w / 2 - 0.05, -d / 2 - 0.05, h_ / 2 - 0.1), (w / 2 + 0.05, d / 2 + 0.05, h_ / 2), "paint#4d5e47@0.35"); m.box((-0.01, d / 2, -h_ / 2 + 0.1), (0.01, d / 2 + 0.01, h_ / 2 - 0.2), "paint#2e392b@0.3"); m.box((0.15, d / 2, 0.1), (0.45, d / 2 + 0.012, 0.35), "paint#d8b52f@0.2"); [m.box((-w / 2 - 0.02, -d / 2 + 0.2 + i * 0.12, -0.3), (-w / 2, -d / 2 + 0.26 + i * 0.12, 0.35), "paint#3f4d3a@0.3") for i in range(7)]
    s.block(x - 0.95, y - 0.8, x + 0.95, y + 0.8, z, z + 1.55, "paint#56694f@0.35", build="metalSheet", draw=trafo)
dockstuff()
def standpipe(m): m.box((-0.3, 0, 0.0), (0.3, 0.03, 0.32), "steel#a03028@0.2"); [m.tube((u, 0.03, 0.14), (u, 0.2, 0.1), 0.055, "paint#b58b3a@0.2", 10) for u in (-0.14, 0.14)]; [m.tube((u, 0.2, 0.1), (u, 0.24, 0.1), 0.068, "paint#a03028@0.2", 10) for u in (-0.14, 0.14)]
onwall(RUN["fc"], "standpipe", 24.4, L[1] + 0.15 - 1.3, 0.6, 0.35, 0.24, which(RUN["fc"], 1, 24.4), 1, standpipe)

# ---- The entrance: the name on the beam, warm lamps in the ceiling of the canopy and of the recess, posts for the catwalk.
bm = beam_.mesh(next(q for q in kit.panels if q.name == "beam.1")); TITLE = "EMMETT AND MIRIAM MCCOY HALL"
bm.text(TITLE, (7.0, 0.02, 10.42), 0.52, "paint#6b5031@0.15", 0.05, right=(-1, 0, 0), fit=11.6)
for i in range(13):
    t = 2 * math.pi * i / 12; r = 3.75 if i < 12 else 0; x, y = KX + r * math.cos(t + 0.26), KY + r * math.sin(t + 0.26); q = int(((-(t + 0.26)) % (2 * math.pi)) / (math.pi / 2)) % 4; m = next(p for p in kit.panels if p.name == f"canopy.{q}").mesh((0, 0, 0))
    m.lathe([(0.17, 0.0), (0.17, -0.03), (0.12, -0.03), (0.12, 0.02)], (x, y, KZ - 0.5), BRONZE, 12); m.face([(x + 0.12 * math.cos(-j * math.pi / 5), y + 0.12 * math.sin(-j * math.pi / 5), KZ - 0.505) for j in range(10)], "paint#ffe0a8@0!1.6", (0, 0, -1))
for x, y in ((KX - 2.4, KY), (KX + 2.4, KY), (KX, KY + 2.4), (KX, KY - 2.6)): kit.light((x, y, KZ - 0.8), "#ffc98a", 900, 9, "porch")
for i in range(5):
    x = RX0 + 1.8 + i * 2.6; m = next(p for p in kit.panels if p.name.startswith("f3.") and p.kind == "floor" and abs(p.center[0] - x) < p.size[0] / 2 and abs(p.center[1] - 15.7) < p.size[2] / 2) if False else None


# ---- On the roofs.
def roofbox(x, y, z, w, d, h_, draw, turn=0.0, build="metalSheet", st=6):
    p = kit.panel(s.name("unit"), "parapet", build, (x, y, z + h_ / 2), turn, 0, (w, h_, d), st, supports=under(x, y, z).name); m = p.mesh((x, y, z)); draw(m, w, d, h_); return p
def chiller(m, w, d, h_):
    m.box((-w / 2, -d / 2, 0.15), (w / 2, d / 2, h_), GALV, "z-"); [m.box((u - 0.08, -d / 2, 0), (u + 0.08, d / 2, 0.15), "paint#55585a@0.3") for u in (-w / 2 + 0.3, w / 2 - 0.3)]
    for i in range(max(1, round(w / 1.3))):
        u = -w / 2 + w * (i + 0.5) / max(1, round(w / 1.3)); m.lathe([(0.5, h_), (0.5, h_ + 0.14), (0.44, h_ + 0.14), (0.44, h_ + 0.02), (0, h_ + 0.02)], (u, 0, 0), "paint#6d7174@0.3", 14); [m.beam((u - 0.46 * math.cos(a), -0.46 * math.sin(a), h_ + 0.13), (u + 0.46 * math.cos(a), 0.46 * math.sin(a), h_ + 0.13), 0.02, 0.015, "paint#3c3f41@0.3") for a in (0, 1.05, 2.09)]
    for o in (1, -1): [m.quad((-w / 2 + 0.15, o * (d / 2 + 0.006), 0.3 + j * 0.13), (w / 2 - 0.15, o * (d / 2 + 0.006), 0.3 + j * 0.13), (w / 2 - 0.15, o * (d / 2 + 0.006), 0.36 + j * 0.13), (-w / 2 + 0.15, o * (d / 2 + 0.006), 0.36 + j * 0.13), "paint#5c6062@0.35", (0, o, 0)) for j in range(int((h_ - 0.5) / 0.13))]
def fan(m, w, d, h_): m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 0.3), GALV, "z-"); m.lathe([(0.3, 0.3), (0.36, 0.4), (0.52, 0.5), (0.52, 0.62), (0.3, 0.8), (0, 0.84)], (0, 0, 0), "paint#a7abab@0.3", 14)
def duct(m, w, d, h_): m.box((-w / 2, -d / 2, 0.35), (w / 2, d / 2, h_), GALV); [m.box((u - 0.03, -d / 2 - 0.03, 0.32), (u + 0.03, d / 2 + 0.03, h_ + 0.03), "seamMetal#8d9190@0.3") for u in [-w / 2 + 0.05 + i * (w - 0.1) / max(1, round(w / 1.4)) for i in range(max(1, round(w / 1.4)) + 1)]]; [m.box((u - 0.04, -d / 2, 0), (u + 0.04, d / 2, 0.35), "paint#55585a@0.3") for u in (-w / 2 + 0.4, w / 2 - 0.4)]
for x, y, w, d, h_ in ((-26.5, -17.4, 4.2, 2.0, 1.7), (-26.5, -13.6, 4.2, 2.0, 1.7), (17.6, -17.6, 5.4, 2.2, 1.9)): roofbox(x, y, TOP, w, d, h_, chiller)
for x, y, w, d, h_, t in ((-22.6, -15.4, 2.4, 0.7, 1.0, 1.57), (18.0, -13.2, 7.0, 0.8, 1.1, 0), (21.8, -10.2, 5.0, 0.8, 1.1, 1.57)): roofbox(x, y, TOP, w, d, h_, duct, t)
for x, y in ((-14.6, 11.2), (-6.0, 10.6), (3.4, 11.6), (11.6, 10.4), (-5.6, -9.8), (4.6, -10.2), (22.0, 5.4)): roofbox(x, y, TOP, 0.8, 0.8, 0.84, fan)
def dish(m, w, d, h_): m.tube((0, 0, 0), (0, 0, 0.9), 0.05, METAL, 8); rows = [[(0.62 * r * math.cos(a) * 0.8, 0.62 * r * math.sin(a), 1.1 + 0.62 * r * math.cos(a) * 0.6 + 0.0) for a in [2 * math.pi * j / 14 for j in range(15)]] for r in (0.01, 0.5, 1)]; rows = [[(x + 0.22 * (i / 2) ** 2, y, z + 0.16 * (i / 2) ** 2 * -1 + 0.16) for x, y, z in r] for i, r in enumerate(rows)]; m.grid(rows, "paint#d9dad6@0.2", (-0.6, 0, 0.8)); m.grid(rows, "paint#b9bab6@0.2", (0.6, 0, -0.8)); m.beam((0, 0, 1.2), (-0.35, 0, 1.75), 0.03, 0.03, METAL)
for x, y, t in ((27.0, 6.6, 0.4), (25.4, 5.0, 0.2)): roofbox(x, y, TOP, 0.5, 1.2, 1.7, dish, t)
for x0_, y0_, x1_, y1_, z in ((-16.0, 9.6, -13.0, 10.4, TOP), (-12.6, 8.2, 18.8, 9.0, TOP), (18.0, -4.0, 18.8, 8.2, TOP), (18.8, -3.0, 23.6, -2.2, TOP)):  # walkway pads
    c = ((x0_ + x1_) / 2, (y0_ + y1_) / 2); n = max(1, round(max(x1_ - x0_, y1_ - y0_) / 0.95)); wx = x1_ - x0_ > y1_ - y0_
    for i in range(n): t0, t1 = i / n, (i + 0.93) / n; q = ((x0_ + (x1_ - x0_) * t0, y0_), (x0_ + (x1_ - x0_) * t1, y1_)) if wx else ((x0_, y0_ + (y1_ - y0_) * t0), (x1_, y0_ + (y1_ - y0_) * t1)); m = under((q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2, z).mesh((0, 0, 0)); m.box((*q[0], z), (*q[1], z + 0.025), "membrane#5d3a35@0.4", "z-")
# The terrace on the roof of the back rooms, and the one along Comanche Street.
tz = L[2] - 0.001
def onroof(fn, x, y, z, *a, **k):
    """Street furniture on a roof: made as if on the ground, then hung on the floor under it."""
    n = len(kit.panels); fn(x, y, z, *a, **k); k_ = next((j for j in range(5, -1, -1) if z > LV[j] - 0.1), 0)
    for p in kit.panels[n:]: w, h_, d = p.props["size"]; hi = p.center[2] + h_ / 2; p.center = (p.center[0], p.center[1], (z + hi) / 2); p.props.update(size=[w, round(hi - z, 4), d], storey=k_ + 1, supports=under(x, y, z).name)
for x, y, t in ((-8.0, -18.4, 0.3), (-2.0, -19.0, 1.0), (4.2, -18.2, 0.1), (9.4, -19.2, 0.7)): onroof(s.patio, x, y, tz, t)
for i, x0 in enumerate((-11.4, -6.2, -1.0, 4.2)): onroof(lambda x, y, z, i=i, x0=x0: s.planter(x0, YB + 0.42, x0 + 3.6, YB + 1.12, z, 0.5, LOWWALL, CAPS, seed=30 + i), x0 + 1.8, YB + 0.8, tz)
for x, y in ((-11.0, -15.9), (11.6, -15.9)): onroof(s.pot, x, y, tz, 0.55)
onroof(s.bin, 7.4, -15.8, tz); onroof(lambda x, y, z: s.lamp(x, y, z, turn=1.2, circuit="terrace"), 11.4, -20.6, tz); onroof(lambda x, y, z: s.lamp(x, y, z, turn=1.2, circuit="terrace"), -11.2, -20.6, tz)
for x, y, t in ((9.8, 16.55, 0.0), (3.4, 16.55, 0.0)): onroof(s.patio, x, y, L[4], t, 3)
for x, y in ((17.6, 16.6), (-6.0, 16.8), (0.4, 16.9)): onroof(s.pot, x, y, L[4], 0.5)
onroof(s.bench, -14.0, 18.6, L[4], 0.0); onroof(s.bench, -17.4, 21.6, L[4], math.pi)
for x, y, w, d, h_ in ((-26.0, 18.8, 3.6, 1.9, 1.5), (-26.0, 13.2, 3.6, 1.9, 1.5)): p = roofbox(x, y, L[4], w, d, h_, chiller, st=5)
for x, y in ((-23.0, 9.2), (-14.4, 21.4)): roofbox(x, y, L[4], 0.8, 0.8, 0.84, fan, st=5)
for x, y in ((-27.8, 5.6), (-28.4, -4.8)): roofbox(x, y, L[3], 0.8, 0.8, 0.84, fan, st=4)
