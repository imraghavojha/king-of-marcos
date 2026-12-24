# The ground round the building: the paved court at the bend, beds along the walls, a landing at every door. Runs inside model.py.
CZ = 4.22  # the court
MULCH = "gravelRoof#5a4636@0.6"
WELL = (-26.2, -3.7, -23.4, -0.9)  # a square of soil; the tree the survey has here would hide the gable (`clear` in hero.json)
COURT = [(-9.632, -10.54), (-12.14, -10.54), (-12.14, -13.52), (-9.89, -13.52), (-9.89, -15.8), (-23.0, -15.8), (-29.5, -8.0), (-30.0, 6.2), W(20.4, 10.9), W(31.0, 10.9), W(31.0, 6.9), W(14.0, 6.9), W(14.0, 4.12), B0]


def paved(name, ring, top, turn=0.0, pitch=2.9, strip_=0.42, holes=(), origin=(0, 0)):
    """Slabs of pale concrete with dark squares of washed pebbles let into them."""
    made = P_(name, ring, top, top - 0.4 if top > 0.9 else 0.5, "slab", 0, WALK, None, holes=holes, shown=True, edge=WALK); G = lab.Frame(*origin, turn)
    for p in made:
        size, c = p.props["size"], p.center; o = p.props.get("outline"); poly = [(c[0] + o[i], c[1] + o[i + 1]) for i in range(0, len(o), 2)] if o else [(c[0] + a * size[0] / 2, c[1] + e_ * size[1] / 2) for a, e_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        loc = [((x - G.x) * G.c + (y - G.y) * G.s, -(x - G.x) * G.s + (y - G.y) * G.c) for x, y in poly]; loc = loc if area2(loc) > 0 else loc[::-1]
        i0, i1 = math.floor(min(q[0] for q in loc) / pitch), math.ceil(max(q[0] for q in loc) / pitch); j0, j1 = math.floor(min(q[1] for q in loc) / pitch), math.ceil(max(q[1] for q in loc) / pitch); m = p.mesh((0, 0, 0))
        for i in range(i0, i1):
            for j in range(j0, j1):
                q = clip(clip(clip(clip(loc, -1, 0, -(i * pitch + strip_ / 2)), 1, 0, (i + 1) * pitch - strip_ / 2), 0, -1, -(j * pitch + strip_ / 2)), 0, 1, (j + 1) * pitch - strip_ / 2)
                if len(q) > 2 and abs(area2(q)) > 0.01: m.face([(*G(*v), top + 0.006) for v in q], PEBBLE, (0, 0, 1))
    return made


def footed(a, z, width, over=WALK, deep=0.4):
    """A ramp, with the hill under it as a block where it lies above the level the building stands on."""
    low_ = min(a[2], z[2]) - 0.32
    if low_ > 0.6: kit.panel(s.name("hill"), "floor", "concrete", ((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, (low_ + 0.3) / 2), math.atan2(z[1] - a[1], z[0] - a[0]), 0, (math.dist(a[:2], z[:2]), width, low_ - 0.3), 0)
    s.ramp(a, z, width, over, deep=deep)


def ground_bed(a, z, wide, tops=None, step=3.0, over=MULCH):
    """Soil along a wall, from a to z with the bed on the left, level with the land at its outer edge."""
    l = math.dist(a, z); n = max(1, round(l / step)); d = ((z[0] - a[0]) / l, (z[1] - a[1]) / l); o = (-d[1], d[0]); made = []
    for i in range(n):
        p, q = [(a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t) for t in (i / n, (i + 1) / n)]; out = [(v[0] + o[0] * wide, v[1] + o[1] * wide) for v in (p, q)]
        top = tops if isinstance(tops, float) else sum(land(v[0] + o[0] * 0.3, v[1] + o[1] * 0.3) for v in out) / 2 + 0.05
        slab4(kit, b, s.name("bed"), [p, out[0], out[1], q], top, max(top - 0.4, 0.5), "slab", 0, over, None, WALK, inside=False); made.append((p, q, out[1], out[0], top))
    return made


def stairs_down(head, way, width, n=None, rail=True):
    """Steps from the middle of an edge down to the land, straight out along `way`."""
    x, y, z = head
    for _ in range(4): n_ = max(2, math.ceil((z - land(x + way[0] * 1.0, y + way[1] * 1.0)) / 0.16)); run = 0.32 * (n_ - 1); foot = (x + way[0] * run, y + way[1] * run); g_ = land(*foot); n_ = max(2, math.ceil((z - g_) / 0.165)); run = 0.32 * (n_ - 1); foot = (x + way[0] * run, y + way[1] * run); g_ = min(land(*foot), z - 0.2); break
    s.steps((*foot, g_ - 0.02), head, width, n_, WALK, deep=0.4); side = (-way[1], way[0])
    if rail: [s.pipe_rail((foot[0] + side[0] * o, foot[1] + side[1] * o, g_), (x + side[0] * o, y + side[1] * o, z)) for o in (width / 2 - 0.08, -width / 2 + 0.08)]
    return foot


paved("court", COURT, CZ, holes=[WELL], origin=(-9.63, -6.07 - 1.45))
# Its edges: gentle aprons to the street side, steps to the lower garden.
for a, z in (((-29.5, -8.0), (-30.0, 6.2)), ((-30.0, 6.2), W(20.4, 10.9))):
    l = math.dist(a, z); d = ((z[0] - a[0]) / l, (z[1] - a[1]) / l); o = (-d[1], d[0]); c = ((a[0] + z[0]) / 2, (a[1] + z[1]) / 2)
    if o[0] * c[0] + o[1] * c[1] < 0: o = (-o[0], -o[1])
    o = o if land(c[0] + o[0] * 30, c[1] + o[1] * 30) > 0 else o; o = o if (c[0] + o[0]) < c[0] or abs(o[0]) < 0.5 else (-o[0], -o[1]); e_ = (c[0] + o[0] * 2.4, c[1] + o[1] * 2.4); footed((*c, CZ), (*e_, max(land(*e_), 3.6) + 0.04), l)
stairs_down((-17.5, -15.8, CZ), (0, -1), 3.0)
c = W(31.0, 8.9); e_ = W(34.0, 8.9); footed((*c, CZ), (*e_, land(*e_) + 0.05), 4.0)
ground_bed(W(14.0, 4.12), W(30.0, 3.86), 1.6, 4.4)
ground_bed(W(29.9, 3.7), W(36.3, 3.7), -2.2, 4.62); ground_bed(W(29.4, 0.45), W(36.27, 0.45), 1.06, 4.62)
ground_bed(W(36.3, 0.5), W(36.3, -14.0), -2.7); ground_bed(W(36.3, -17.2), W(36.3, -18.1), -2.7)
ground_bed(C7, C6, -2.4); ground_bed((-0.23, -35.0), C7, -2.5)
# Landings.
def landing(F, u0, v0, u1, v1, top=0.08): return slab4(kit, b, s.name("landing"), [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)], top, 1.2 if top < 0.5 else top - 0.4, "slab", 0, WALK, None, WALK, inside=False)
landing(W, 36.27, -17.2, 39.0, -14.0); c, e_ = W(39.0, -15.6), W(41.4, -15.6); footed((*c, 0.08), (*e_, land(*e_) + 0.04), 3.2)
landing(W, 11.5, -26.7, 15.4, -24.5); stairs_down((*W(13.4, -26.7), 0.08), W.way(0, -1)[:2], 3.0); c, e_ = W(15.4, -25.6), W(21.0, -25.6); footed((*c, 0.08), (*e_, land(*e_) + 0.04), 2.0)
landing(E, 24.29, -36.6, 27.2, -33.5); stairs_down((27.2, -35.05, 0.08), (1, 0), 2.6); footed((25.75, -33.5, 0.08), (25.75, -27.6, land(25.75, -27.6) + 0.04), 1.9)
footed((15.35, -38.25, 0.08), (18.6, -38.25, land(18.6, -38.25) + 0.04), 4.4)
c = (23.96, 15.54); Fq = lab.Frame(*c, math.atan2(-0.675, 0.738)); landing(Fq, 0.0, -1.1, 1.5, 1.1); stairs_down((*Fq(1.5, 0), 0.08), Fq.way(1, 0)[:2], 2.0, rail=False)

kit.panel("porch.step", "floor", "slab", (-9.75, -6.07, 2.35), 0, 0, (0.5, 8.9, 3.9), 0).mesh((0, 0, 0)).box((-10.0, -10.5, CZ - 0.02), (-9.5, -1.64, L[1] - 0.004), WALK, "z-")
# ---- The court: concrete benches in a zigzag, brick planters with agaves, bicycle hoops, lamps.
import random  # noqa: E402
rnd = random.Random(39)
CAST, LEAFMAT = "concrete#bdb4a2@0.55", ("canvas#8a6a3f@0.4", "canvas#6f4f33@0.4", "canvas#a08247@0.4")
def leaves(x, y, z, n, spread):
    """Brown oak leaves the wind has left in a corner."""
    m = min((q for q in kit.panels if q.kind == "floor" and q.name.startswith(("court.", "landing", "bed"))), key=lambda q: math.dist(q.center[:2], (x, y))).mesh((0, 0, 0))
    for i in range(n): a, r = rnd.random() * 6.28, spread * rnd.random() ** 0.7; px, py, t_ = x + r * math.cos(a), y + r * math.sin(a), rnd.random() * 3.14; c, s_ = 0.07 * math.cos(t_), 0.07 * math.sin(t_); m.face([(px - c, py - s_, z + 0.014), (px + s_ * 0.6, py - c * 0.6, z + 0.03), (px + c, py + s_, z + 0.014), (px - s_ * 0.6, py + c * 0.6, z + 0.018)], LEAFMAT[i % 3], (0, 0, 1))
def heavy_bench(x, y, turn, z=CZ, w=2.5):
    def draw(m, w_, d, h_):
        t = h_ / 2; m.box((-w_ / 2, -d / 2, t - 0.19), (w_ / 2, d / 2, t), CAST); m.box((-w_ / 2 - 0.004, -d / 2 - 0.004, t - 0.05), (w_ / 2 + 0.004, d / 2 + 0.004, t - 0.035), "concrete#8f8778@0.7", "z- z+")
        for x_ in (-w_ / 2 + 0.4, w_ / 2 - 0.4): m.box((x_ - 0.17, -d / 2 + 0.07, -t - 0.02), (x_ + 0.17, d / 2 - 0.07, t - 0.19), CAST, "z- z+")
        for a, l in ((-w_ * 0.3, 0.12), (w_ * 0.12, 0.17), (w_ * 0.36, 0.09)): m.upright([(a, t - 0.19), (a + 0.05, t - 0.19), (a + 0.04, t - 0.06), (a + 0.012, t - 0.06)], -d / 2 - 0.006, STAIN, -1)
    s.block(x - w / 2, y - 0.31, x + w / 2, y + 0.31, z, z + 0.48, CAST, turn=turn, name=s.name("bench"), draw=draw)
for i in range(8): heavy_bench(-28.0 + i * 1.95, 1.7 + (0.62 if i % 2 else -0.62), 0.62 if i % 2 else -0.62)
def agave(m, x, y, z, size=1.0, stalk=0.0, seed=0):
    """Thick grey-green blades in a rosette; `stalk` is the dry flower stem."""
    r_ = random.Random(seed); n = 17
    for i in range(n):
        a, e_ = i * 2.4 + r_.random() * 0.3, 0.28 + 1.05 * i / n; l = size * (0.95 - 0.25 * i / n); c, s_ = math.cos(a), math.sin(a); w_ = 0.085 * size
        at = lambda t, o, up: (x + (0.09 * size + l * t * math.cos(e_ + 0.35 * t)) * c - o * s_, y + (0.09 * size + l * t * math.cos(e_ + 0.35 * t)) * s_ + o * c, z + 0.05 + l * t * math.sin(e_ + 0.35 * t) + up)
        mat = ("paint#6f8574@0.25", "paint#7c9080@0.25", "paint#647a68@0.3")[i % 3]
        for o in (1, -1): m.face([at(0, 0, 0), at(0.4, w_ * o, 0.03 * size), at(1, 0, 0), at(0.4, 0, -0.015 * size)], mat, (-math.sin(e_) * c - o * 0.3 * s_, -math.sin(e_) * s_ + o * 0.3 * c, math.cos(e_)))
        m.face([at(0, 0, -0.02), at(0.4, -w_, 0.02 * size), at(1, 0, 0), at(0.4, w_, 0.02 * size)], "paint#58695b@0.3", (math.sin(e_) * c, math.sin(e_) * s_, -math.cos(e_)))
    if stalk:
        D = "lumber#8d6f4a@0.45"; m.tube((x, y, z), (x + 0.06, y, z + stalk * 0.55), 0.06, D, 7, 0.045, caps=False); m.tube((x + 0.06, y, z + stalk * 0.55), (x + 0.1, y + 0.05, z + stalk), 0.045, D, 6, 0.015)
        for i in range(13):
            h_ = stalk * (0.58 + 0.4 * i / 13); a = i * 2.4; l = 0.62 * (1 - 0.7 * i / 13); p0, p1 = (x + 0.07, y + 0.02, z + h_), (x + 0.07 + l * math.cos(a), y + 0.02 + l * math.sin(a), z + h_ + 0.12); m.beam(p0, p1, 0.022, 0.022, D, caps=False)
            for j in range(3): t = 0.6 + j * 0.2; q = tuple(p0[k_] + (p1[k_] - p0[k_]) * t for k_ in range(3)); m.box((q[0] - 0.045, q[1] - 0.045, q[2]), (q[0] + 0.045, q[1] + 0.045, q[2] + 0.13), "lumber#6e5238@0.5", "z-")
def brick_planter(x0, y0, x1, y1, z, high, plants, turn=0.0, thick=0.32, cap=0.11):
    """A box of the building's brick under thick pale slabs, with soil in it. `plants(mesh, w, d, soil)` fills it, in its own axes."""
    def draw(m, w, d, h_):
        t = h_ / 2; m.box((-w / 2, -d / 2, -t - 0.35), (w / 2, d / 2, t - cap), BUFF, "z- z+"); i, j, g_ = w / 2 - thick, d / 2 - thick, 0.05
        for lo, hi in (((-w / 2 - g_, -d / 2 - g_), (w / 2 + g_, -j)), ((-w / 2 - g_, j), (w / 2 + g_, d / 2 + g_)), ((-w / 2 - g_, -j), (-i, j)), ((i, -j), (w / 2 + g_, j))): m.box((*lo, t - cap), (*hi, t), PALE)
        for k_ in range(1, max(2, round(w / 1.3))): x = -w / 2 + w * k_ / max(2, round(w / 1.3)); m.box((x - 0.008, -d / 2 - g_ - 0.003, t - cap), (x + 0.008, -j, t + 0.002), "paint#6e675a@0.6", "x- x+ z-")
        soil = t - 0.2; m.face([(-i, -j, soil), (i, -j, soil), (i, j, soil), (-i, j, soil)], MULCH, (0, 0, 1))
        for a, b_, n in (((-i, -j), (i, -j), (0, 1, 0)), ((i, -j), (i, j), (-1, 0, 0)), ((i, j), (-i, j), (0, -1, 0)), ((-i, j), (-i, -j), (1, 0, 0))): m.quad((*a, soil), (*b_, soil), (*b_, t), (*a, t), PALE, n)
        plants(m, w, d, soil)
    s.block(x0, y0, x1, y1, z, z + high, BUFF, build="brick", turn=turn, name=s.name("planter"), draw=draw)
def tufts(m, w, d, z, n, seed):
    r_ = random.Random(seed)
    for _ in range(n):
        x, y, h_ = r_.uniform(-w / 2 + 0.45, w / 2 - 0.45), r_.uniform(-d / 2 + 0.45, d / 2 - 0.45), r_.uniform(0.25, 0.55); mat = r_.choice(("canvas#8f8a58@0.2", "canvas#6b7a4c@0.2", "canvas#a4935f@0.2"))
        for i in range(6): a = i * 1.05 + r_.random(); t = (x + 0.45 * h_ * math.cos(a), y + 0.45 * h_ * math.sin(a), z + h_); w_ = (-0.03 * math.sin(a), 0.03 * math.cos(a)); [m.face([(x - w_[0], y - w_[1], z), (x + w_[0], y + w_[1], z), t], mat, (o * math.cos(a), o * math.sin(a), 0.2)) for o in (1, -1)]
brick_planter(-22.4, -14.6, -17.0, -12.0, CZ, 0.62, lambda m, w, d, z: (agave(m, -1.7, 0.1, z, 1.25, 0, 1), agave(m, 0.2, -0.2, z, 1.1, 4.0, 2), agave(m, 1.8, 0.2, z, 0.9, 0, 3), tufts(m, w, d, z, 7, 4)))
brick_planter(-11.6, -1.35, -9.72, 3.0, CZ, 0.85, lambda m, w, d, z: (agave(m, 0, -1.2, z, 0.75, 0, 5), agave(m, 0.05, 1.1, z, 0.85, 0, 6), tufts(m, w, d, z, 5, 7)))
brick_planter(-29.6, 3.2, -27.5, 5.9, CZ, 0.62, lambda m, w, d, z: (agave(m, 0, -0.9, z, 1.0, 0, 8), agave(m, 0.1, 1.0, z, 1.15, 0, 9), tufts(m, w, d, z, 5, 10)))
c = W(17.4, 8.9); brick_planter(c[0] - 1.6, c[1] - 0.8, c[0] + 1.6, c[1] + 0.8, CZ, 0.62, lambda m, w, d, z: (agave(m, -0.7, 0, z, 0.8, 0, 11), agave(m, 0.7, 0, z, 0.95, 0, 12)), turn=W.angle)
x0, y0, x1, y1 = WELL  # a kerb round the bed, low plants in it: the pointed window has to be seen from everywhere in the court
def low_bed(m, w, d, h_): m.face([(-w / 2, -d / 2, h_ / 2), (w / 2, -d / 2, h_ / 2), (w / 2, d / 2, h_ / 2), (-w / 2, d / 2, h_ / 2)], MULCH, (0, 0, 1)); agave(m, -0.5, 0.35, h_ / 2, 0.8, 0, 21); agave(m, 0.6, -0.4, h_ / 2, 0.65, 0, 22); tufts(m, w, d, h_ / 2, 5, 23)
s.block(x0, y0, x1, y1, CZ - 0.5, CZ + 0.05, MULCH, build="concrete", name="well", draw=low_bed)
for a, z in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))): s.sloped_wall(a, z, CZ - 0.6, CZ + 0.16, CZ + 0.16, 0.2, CAST)
def hoop(x, y, turn, z, bike=False):
    def draw(m, w, d, h_):
        pts = [(-0.35, -h_ / 2 - 0.1)] + [(-0.35 * math.cos(t * math.pi / 6), h_ / 2 - 0.35 + 0.35 * math.sin(t * math.pi / 6)) for t in range(7)] + [(0.35, -h_ / 2 - 0.1)]
        for a, e_ in zip(pts, pts[1:]): m.beam((0, a[0], a[1]), (0, e_[0], e_[1]), 0.05, 0.05, "paint#1a1a1c@0.2", up=(1, 0, 0), caps=False)
        if bike:  # somebody's bicycle, left over the holidays, with a flat tyre
            C_, b_ = ("paint#2f5d7c@0.4", "paint#7a2a28@0.4")[int(x * 10) % 2], -h_ / 2; T_ = "paint#17181a@0.3"
            for y_ in (-0.52, 0.52):
                for i in range(12): a, e_ = i * math.pi / 6, (i + 1) * math.pi / 6; m.beam((0.14, y_ + 0.33 * math.cos(a), b_ + 0.34 + 0.33 * math.sin(a)), (0.14, y_ + 0.33 * math.cos(e_), b_ + 0.34 + 0.33 * math.sin(e_)), 0.045, 0.04, T_, up=(1, 0, 0), caps=False)
                for a in (0.4, 1.45, 2.5): m.beam((0.14, y_ + 0.31 * math.cos(a), b_ + 0.34 + 0.31 * math.sin(a)), (0.14, y_ - 0.31 * math.cos(a), b_ + 0.34 - 0.31 * math.sin(a)), 0.008, 0.008, STEEL, up=(1, 0, 0), caps=False)
            q = {"r": (0.14, -0.52, b_ + 0.34), "f": (0.14, 0.52, b_ + 0.34), "p": (0.14, -0.08, b_ + 0.3), "s": (0.14, -0.2, b_ + 0.82), "h": (0.14, 0.4, b_ + 0.86)}
            for a, e_ in (("r", "p"), ("r", "s"), ("p", "s"), ("p", "h"), ("s", "h"), ("h", "f")): m.beam(q[a], q[e_], 0.035, 0.035, C_, up=(1, 0, 0), caps=False)
            m.box((0.08, -0.33, b_ + 0.88), (0.2, -0.08, b_ + 0.94), T_); m.beam((-0.12, 0.42, b_ + 0.98), (0.4, 0.42, b_ + 0.98), 0.03, 0.03, T_); m.beam(q["h"], (0.14, 0.42, b_ + 0.98), 0.03, 0.03, STEEL, up=(1, 0, 0), caps=False)
    s.block(x - 0.05, y - 0.35, x + 0.05, y + 0.35, z, z + 0.85, "paint#1a1a1c@0.2", turn=turn, build="railing", name=s.name("hoop"), draw=draw)
for i in range(6): hoop(-17.3 + i * 0.8, -12.9, 0, CZ, bike=i in (1, 4))
for x, y in ((-24.6, 4.6), (-13.4, 5.4), (-28.2, -8.6)): s.lamp(x, y, CZ)
s.lamp(*W(29.4, 10.4), CZ); s.bin(-13.0, -11.6, CZ); s.bin(-26.8, 4.2, CZ)
for x, y, n, r in ((-10.6, -10.0, 16, 0.7), (-12.4, 2.6, 20, 1.0), (-22.6, 0.2, 22, 1.4), (-15.6, -12.6, 14, 1.0), (-24.2, -5.2, 10, 1.2), (*W(26.0, 7.6), 14, 0.9)): leaves(x, y, CZ + 0.006, n, r)
s.pipe_rail((-23.0, -15.7, CZ), (-19.1, -15.7, CZ)); s.pipe_rail((-15.9, -15.7, CZ), (-10.0, -15.7, CZ))
# Shrubs in the beds under the windows.
for q in [q for q in kit.panels if q.name.startswith("bed.")]: w, d = q.props["size"][0], q.props["size"][1]; m = q.mesh((q.center[0], q.center[1], q.center[2] + q.props["size"][2] / 2)); tufts(m, min(w, 3.4) * 0.8, min(d, 3.4) * 0.8, 0.0, 4, int(q.center[0] * 7) % 97)

# ---- The car park entrance: brick planter walls under thick caps, the ramp behind them, crape myrtles.
def myrtle(x, y, z, seed, high=3.9):
    """Several smooth stems from one foot, forked twice, with last summer's seed heads on the twigs."""
    r_ = random.Random(seed); BARK = ("paint#a8917d@0.25", "paint#b7a28c@0.2", "paint#967c69@0.3")
    p = kit.panel(s.name("myrtle"), "column", "woodPost", (x, y, (min(z, 0.4) + z + 1.6) / 2), 0, 0, (0.34, z + 1.6 - min(z, 0.4), 0.34), 0); m = p.mesh((x, y, z))
    def grow(a, way, tilt, l, r, n):
        b_ = (a[0] + l * math.cos(way) * math.sin(tilt), a[1] + l * math.sin(way) * math.sin(tilt), a[2] + l * math.cos(tilt)); m.tube(a, b_, r, BARK[n % 3], 5 if n < 2 else 3, r * 0.68, caps=False)
        if n == 3:
            for i in range(2): q = tuple(b_[k_] + (r_.random() - 0.5) * 0.14 for k_ in range(3)); m.box(tuple(v - 0.022 for v in q), tuple(v + 0.022 for v in q), "lumber#5b4632@0.5")
            return
        for i in range(3 if n == 1 else 2): grow(b_, way + r_.uniform(-1.0, 1.0) + (i - 0.5) * 1.1, max(0.05, tilt + r_.uniform(-0.18, 0.28)), l * r_.uniform(0.62, 0.8), r * 0.62, n + 1)
    for i in range(5): grow((0.05 * math.cos(i * 1.26), 0.05 * math.sin(i * 1.26), -0.05), i * 1.26 + r_.random() * 0.5, r_.uniform(0.12, 0.32), high * r_.uniform(0.34, 0.42), 0.042, 0)
g0 = min(land(27.4, -27.0), land(29.2, -33.0)) - 0.05
brick_planter(27.25, -33.3, 29.35, -26.9, g0, 1.15, lambda m, w, d, z: tufts(m, w, d, z, 9, 21)); myrtle(28.3, -31.4, g0 + 0.95, 31); myrtle(28.3, -28.5, g0 + 0.95, 32)
g1 = land(23.4, -38.0); brick_planter(20.4, -38.9, 25.6, -36.95, g1, 1.45 - g1, lambda m, w, d, z: tufts(m, w, d, z, 7, 22)); myrtle(24.2, -37.9, 1.25, 33, 3.4)
s.sloped_wall((26.75, -33.5), (26.75, -27.0), g0 - 0.4, 0.82, 0.5, 0.26, BUFF, PALE); s.pipe_rail((24.85, -33.4, 0.08), (24.85, -27.7, land(24.8, -27.7) + 0.04))
s.lamp(30.6, -25.0, land(30.6, -25.0)); s.lamp(30.6, -39.4, land(30.6, -39.4)); s.bin(26.8, -36.3, 0.08)
for y in (-31.0, -28.0, -25.0, -22.0): s.block(31.0, y - 0.95, 31.18, y + 0.95, land(31.1, y), land(31.1, y) + 0.14, "concrete#b9b2a2@0.5", name=s.name("stop"))
leaves(25.4, -36.0, 0.08, 14, 0.8)
# The back path: a lamp, hedge, and on the landing by the aquarium door a condenser one can climb from to the red roof.
s.lamp(*W(17.2, -29.8), land(*W(17.2, -29.8))); s.lamp(*W(43.0, -12.4), land(*W(43.0, -12.4)))
c = Fq(0.75, -1.95); kit.panel("condenser", "parapet", "metalSheet", (*Fq(0.62, -1.75), 0.35), Fq.angle, 0, (1.2, 1.9, 1.1), 0); m = kit.panels[-1].mesh((*Fq(0.62, -1.75), -0.6)); m = kit.panels[-1].mesh(None)
m.box((-0.6, -0.55, -0.95), (0.6, 0.55, -0.45), CAST, "z-"); m.box((-0.56, -0.5, -0.45), (0.56, 0.5, 0.95), "paint#a9aca4@0.4", "z-"); m.lathe([(0.4, 0.95), (0.4, 1.0), (0.0, 0.98)], (0, 0, 0), "paint#2c2f30@0.3", 12)
for o in (1, -1): [m.upright([(-0.48, z), (0.48, z), (0.48, z + 0.07), (-0.48, z + 0.07)], 0.505 * o, "paint#5d6162@0.35", o) for z in (-0.3, -0.12, 0.06, 0.24, 0.42, 0.6)]
# The loading corner: a skip, gas bottles in a cage, bollards.
def skip_(m, w, d, h_): m.box((-w / 2, -d / 2, -h_ / 2 + 0.12), (w / 2, d / 2, h_ / 2 - 0.1), "paint#2f5a41@0.5", "z-"); m.box((-w / 2 - 0.04, -d / 2 - 0.04, h_ / 2 - 0.1), (w / 2 + 0.04, d / 2 + 0.04, h_ / 2), "paint#1f2022@0.3"); [m.box((x_ - 0.04, -d / 2 - 0.05, -h_ / 2 + 0.2), (x_ + 0.04, -d / 2, h_ / 2 - 0.12), "paint#274b36@0.5", "y+") for x_ in (-w / 4, 0, w / 4)]
z = land(17.2, -42.6); s.block(16.0, -43.6, 18.6, -42.0, z, z + 1.45, "paint#2f5a41@0.5", build="metalSheet", name="skip", draw=skip_)
for y in (-40.7, -35.9): s.bollard(18.9, y, land(18.9, y))
