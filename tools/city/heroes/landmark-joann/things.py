# Furniture of an art school, and the book-keeping that keeps it out of doorways. Runs inside model.py.
from heraldry import device, banner as royal, POLE, GOLD, FIELD, EDGE  # noqa: E402

rn = random.Random(41)
PAPER, KRAFT, PLASTER, CLAYW, CLAYR, BISQUE = "paint#ece6d6@0.1", "canvas#b59b72@0.2", "plaster#ddd7c9@0.25", "paint#8d8377@0.4", "paint#9a5b3f@0.35", "paint#c99a78@0.25"
MAPLE, PLY, IRON, ENAMEL, ZINC, SOOT = "planks#b08d5e@0.35", "planks#c4a474@0.25", "steel#3a3c3e@0.4", "paint#5d7a6c@0.35", "steel#9da0a0@0.25", "charred#24211f@0.5"
HUES = ("paint#b5452f@0.15", "paint#d29a35@0.15", "paint#2f5d78@0.15", "paint#4f7a55@0.15", "paint#e3d6ba@0.1", "paint#26262a@0.15", "paint#8a4a6b@0.15", "paint#d9764a@0.15", "paint#7fa3ad@0.15", "paint#6b5237@0.15")
CELL = 0.125; taken = set(); dropped = []


def top(k, x=0, y=0): return LV[k + 1] - (0.35 if k == 3 else 0.34)
def cells(F, u, v, w, d, shrink=0.0):
    w, d = max(w - 2 * shrink, 0.05), max(d - 2 * shrink, 0.05); nu, nv = max(2, math.ceil(w / 0.11) + 1), max(2, math.ceil(d / 0.11) + 1)
    for i in range(nu):
        for j in range(nv): x, y = F(u - w / 2 + w * i / (nu - 1), v - d / 2 + d * j / (nv - 1)); yield round(x / CELL), round(y / CELL)
def mark(F, u, v, w, d, k): taken.update((k, *c) for c in cells(F, u, v, w, d))
def fits(F, u, v, w, d, k, turn=0.0, keep=True):
    """True when nothing stands there and no door opens there. Marks the place."""
    G = lab.Frame(*F(u, v), F.angle + turn)
    if any((k, *c) in taken for c in cells(G, 0, 0, w, d, 0.07)): dropped.append((k, *(round(q, 1) for q in F(u, v)), w, d)); return False
    if keep: mark(G, 0, 0, w, d, k)
    return True
def level(z): return max([i for i in range(4) if L[i] <= z + 0.3], default=0)
for p in kit.panels:  # what the building itself occupies
    if p.kind not in ("wall", "partition", "column", "stair", "rail") or p.name.startswith("beam"): continue
    x, y, z = p.center; w, hh, d = p.props["size"]; k = level(z)
    if p.kind == "stair": k = level(z - 0.5)
    if z - hh / 2 > L[k] + 1.9: continue
    G = lab.Frame(x, y, p.yaw); mark(G, 0, 0, w, d, k); o = p.props.get("opening")
    if o and o[3] - o[1] > 1.8 and z + o[1] < L[k] + 0.4: mark(G, (o[0] + o[2]) / 2, 0, o[2] - o[0] + 0.1, 2.9, k)
for k in range(4): [mark(E, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2, q[2] - q[0], q[3] - q[1] + 2.6, k) for q in (WELLN[k], WELLW[k])]; k < 3 and mark(S, (WELLS[0] + WELLS[2]) / 2, (WELLS[1] + WELLS[3]) / 2, WELLS[2] - WELLS[0], WELLS[3] - WELLS[1] + 2.6, k)
for k, q in VOID.items(): [mark(E, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, k) for x0, y0, x1, y1 in q]


def G_(F, u, v, face): return lab.Frame(*F(u, v), F.angle + {"v+": 0, "u-": math.pi / 2, "v-": math.pi, "u+": -math.pi / 2}[face])
def on(F, u, v, k): return b.on(*F(u, v), L[k])
def ob(name, F, u, v, k, w, d, hh, draw, turn=0.0, set_=None, build="woodDoor", z=None, force=False, **more):
    """A thing of its own that stops people and bullets, drawn round its middle by draw(m, w, d, h)."""
    if not force and not fits(F, u, v, w, d, k, turn): return None
    z = L[k] if z is None else z; p = kit.panel(s.name("i." + name), "parapet", build, (*F(u, v), z + hh / 2), F.angle + turn, 0, (w, hh, d), k, set=set_, **more); draw(p.mesh(None, True), w, d, hh); return p
def loft(m, at, rings, mat, n=8, turn=0.0):
    """A smooth skin over ellipses [(z, half width, half depth, x, y)]."""
    c, s_ = math.cos(turn), math.sin(turn); R_ = []
    for z, a, e, *o in rings:
        ox, oy = o if o else (0, 0); ring = []
        for i in range(n): t = 2 * math.pi * i / n; x, y = ox + a * math.cos(t), oy + e * math.sin(t); nx, ny = math.cos(t) / max(a, 0.01), math.sin(t) / max(e, 0.01); l = math.hypot(nx, ny); ring.append(((at[0] + x * c - y * s_, at[1] + x * s_ + y * c, at[2] + z), ((nx * c - ny * s_) / l, (nx * s_ + ny * c) / l, 0)))
        R_.append(ring)
    tilt = [max(-2, min(2, (a[1] - e[1]) / max(abs(e[0] - a[0]), 0.02))) for a, e in zip(rings, rings[1:])]; lean = [tilt[0], *[(a + e) / 2 if abs(a - e) < 2.2 else None for a, e in zip(tilt, tilt[1:])], tilt[-1]]  # soft over a gentle bend, crisp over an edge
    for i, (r0, r1) in enumerate(zip(R_, R_[1:])):
        lo, hi = lean[i] if lean[i] is not None else tilt[i], lean[i + 1] if lean[i + 1] is not None else tilt[i]
        for j in range(n):
            e = (j + 1) % n; nn = (r0[j][1][0] + r0[e][1][0], r0[j][1][1] + r0[e][1][1], 2 * tilt[i])
            m.face([r0[j][0], r0[e][0], r1[e][0], r1[j][0]], mat, nn, [(v[0] / math.hypot(1, q), v[1] / math.hypot(1, q), q / math.hypot(1, q)) for (_, v), q in ((r0[j], lo), (r0[e], lo), (r1[e], hi), (r1[j], hi))])
def slab(m, F, u, v, z, w, d, t, mat, skip="z-"): F.box(m, (u - w / 2, v - d / 2, z), (u + w / 2, v + d / 2, z + t), mat, skip)


# ---- Pictures. Everything on these walls is our own: fields, hills, heads, tiles, strokes, still lifes.
def art(G, m, a, z, w, hh, seed, d=0.0, frame="paint#2a2624@0.1", style=None):
    """A picture on the wall frame G, its middle at `a` along it and its foot at z. It faces +v of G."""
    r = random.Random(seed); hue = lambda: r.choice(HUES); lay = [d + 0.032]; X = lambda u: a - (u - 0.5) * w; Z_ = lambda v: z + v * hh
    def f(pts, mat): m.face([G(X(min(max(u, 0), 1)), lay[0], Z_(min(max(v, 0), 1))) for u, v in pts], mat, G.way(0, 1))
    def up(): lay[0] += 0.0025
    if frame: G.box(m, (a - w / 2 - 0.03, d, z - 0.03), (a + w / 2 + 0.03, d + 0.03, z + hh + 0.03), frame, "y-")
    st = r.randrange(7) if style is None else style; ground_ = hue(); f([(0, 0), (1, 0), (1, 1), (0, 1)], ground_ if st != 5 else PAPER); up(); disc = lambda u, v, q, mat, n=10, k=1.0: f([(u + q * math.cos(i * 2 * math.pi / n) * hh / w * k, v + q * math.sin(i * 2 * math.pi / n)) for i in range(n)], mat)
    if st == 0:
        v = 0.06
        while v < 0.9: t = r.uniform(0.14, 0.4); f([(0.06 + r.uniform(0, 0.02), v), (0.94, v + r.uniform(0, 0.02)), (0.94, min(v + t, 0.94)), (0.06, min(v + t, 0.94))], hue()); v += t + 0.03
    elif st == 1:
        disc(r.uniform(0.25, 0.75), r.uniform(0.65, 0.8), 0.1, HUES[1]); up()
        for j in range(3): base = 0.62 - j * 0.2; ys = [base + r.uniform(-0.1, 0.1) for _ in range(6)]; mat = hue(); [f([(i / 5, 0), ((i + 1) / 5, 0), ((i + 1) / 5, ys[i + 1]), (i / 5, ys[i])], mat) for i in range(5)]; up()
    elif st == 2:
        skin, dress = r.choice((HUES[7], HUES[9], HUES[8], HUES[4])), hue(); f([(0.12, 0), (0.88, 0), (0.78, 0.26), (0.6, 0.36), (0.4, 0.36), (0.22, 0.26)], dress); up(); f([(0.43, 0.3), (0.57, 0.3), (0.56, 0.5), (0.44, 0.5)], skin); disc(0.5, 0.63, 0.17, HUES[r.choice((5, 9, 0))], 10, 0.85); up(); disc(0.5, 0.58, 0.14, skin, 10, 0.78); up(); [f([(q - 0.05, 0.6), (q + 0.05, 0.6), (q + 0.04, 0.625), (q - 0.04, 0.625)], HUES[5]) for q in (0.42, 0.58)]; f([(0.45, 0.5), (0.55, 0.5), (0.54, 0.515), (0.46, 0.515)], HUES[0])
    elif st == 3:
        n = r.choice((3, 4)); [f([((i + 0.1) / n, (j + 0.1) / n), ((i + 0.9) / n, (j + 0.1 + r.uniform(0, 0.1)) / n), ((i + 0.9 - r.uniform(0, 0.15)) / n, (j + 0.9) / n), ((i + 0.1) / n, (j + 0.9) / n)], hue()) for i in range(n) for j in range(n)]
    elif st == 4:
        for i in range(3):
            for j in range(3): cx, cy = (i + r.randrange(2)) / 3, (j + r.randrange(2)) / 3; sx, sy = 1 if cx < (i + 0.5) / 3 else -1, 1 if cy < (j + 0.5) / 3 else -1; f([(cx, cy)] + [(cx + sx * math.cos(t * math.pi / 10) / 3, cy + sy * math.sin(t * math.pi / 10) / 3) for t in range(6)], hue())
    elif st == 5:
        for _ in range(9):
            u, v, t, q = r.uniform(0.1, 0.8), r.uniform(0.15, 0.85), r.uniform(-1.2, 1.2), r.uniform(0.15, 0.4); c, e = math.cos(t) * q, math.sin(t) * q; f([(u, v), (u + c, v + e), (u + c - 0.01, v + e + 0.03), (u - 0.01, v + 0.025)], HUES[5])
    else:
        f([(0, 0), (1, 0), (1, 0.36), (0, 0.42)], hue()); up(); u = r.uniform(0.2, 0.35); f([(u - 0.08, 0.25), (u + 0.08, 0.25), (u + 0.08, 0.6), (u + 0.03, 0.7), (u + 0.03, 0.85), (u - 0.03, 0.85), (u - 0.03, 0.7), (u - 0.08, 0.6)], HUES[3]); [disc(0.5 + i * 0.13, 0.3 + (i % 2) * 0.05, 0.08, HUES[(0, 1, 7)[i]]) for i in range(3)]
def wall_art(F, u, v, face, k, w, hh, seed, low=None, **more): G = G_(F, u, v, face); art(G, on(F, *([u + (0.5 if face == "u+" else -0.5 if face == "u-" else 0), v + (0.5 if face == "v+" else -0.5 if face == "v-" else 0)]), k), 0, L[k] + (1.55 - hh / 2 if low is None else low), w, hh, seed, **more)
def pins(F, u, v, face, k, long, low=0.75, high=2.35, seed=1, board="canvas#b7ac98@0.25", fill=0.8):
    """A wall to pin work on, with work on it."""
    G = G_(F, u, v, face); q = G(0, 0.5); m = b.on(*q, L[k]); z = L[k]; r = random.Random(seed); G.box(m, (-long / 2, 0, z + low), (long / 2, 0.025, z + high), board, "y-"); a = -long / 2 + 0.12
    while a < long / 2 - 0.35:
        w = r.choice((0.3, 0.42, 0.55)); v_ = low + 0.08
        while v_ < high - 0.35:
            hh = r.choice((0.42, 0.55, 0.62)); hh = min(hh, high - 0.05 - v_)
            if r.random() < fill and a + w < long / 2: j = r.uniform(-0.02, 0.02); m.face([G(a, 0.028, z + v_ + j), G(a + w, 0.028, z + v_ - j), G(a + w, 0.028, z + v_ + hh - j), G(a, 0.028, z + v_ + hh + j)], r.choice((PAPER, PAPER, KRAFT, "paint#dfe3e0@0.1")), G.way(0, 1)); scrawl(m, G, a + w / 2, z + v_ + hh / 2, w * 0.4, hh * 0.4, r)
            v_ += hh + 0.06
        a += w + 0.07
def scrawl(m, G, a, z, w, hh, r, d=0.031, n=4):
    """A drawing seen from two metres: a few strokes of charcoal, or one flat shape."""
    if r.random() < 0.35: m.face([G(a + w * math.cos(t * 1.047) * r.uniform(0.7, 1), d, z + hh * math.sin(t * 1.047) * r.uniform(0.7, 1)) for t in range(6)], r.choice(HUES), G.way(0, 1)); return
    pts = [(r.uniform(-w, w), r.uniform(-hh, hh)) for _ in range(n + 1)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]): m.face([G(a + x0, d, z + y0), G(a + x1, d, z + y1), G(a + x1, d, z + y1 + 0.016), G(a + x0, d, z + y0 + 0.016)], HUES[5], G.way(0, 1))


# ---- Furniture of the studios.
def stool(F, u, v, k, hh=0.62, mat="planks#8a6a44@0.4"):
    m, z = on(F, u, v, k), L[k]; c = F(u, v); m.lathe([(0.0, hh), (0.17, hh), (0.17, hh - 0.05)], (*c, z), mat, 6)
    for i in range(3): t = i * 2.094 + u; x, y, q = math.cos(t), math.sin(t), 0.02; [m.face([(c[0] + 0.2 * x - q * y, c[1] + 0.2 * y + q * x, z), (c[0] + 0.2 * x + q * y, c[1] + 0.2 * y - q * x, z), (c[0] + 0.1 * x + q * y, c[1] + 0.1 * y - q * x, z + hh - 0.03), (c[0] + 0.1 * x - q * y, c[1] + 0.1 * y + q * x, z + hh - 0.03)], IRON, (o * x, o * y, 0)) for o in (1, -1)]
def easel(F, u, v, k, turn=0.0, seed=1, size=(0.75, 0.95), blank=False, style=None, seat=True):
    """The canvas looks along +v of the turned frame, where the painter stands."""
    if not fits(F, u, v, 0.85, 0.7, k, turn): return False
    G = lab.Frame(*F(u, v), F.angle + turn); m, z = on(F, u, v, k), L[k]; W_ = "planks#a07c50@0.4"; w, hh = size
    for a, d0, a1, d1, t in ((-0.32, 0.12, -0.06, -0.06, 1.95), (0.32, 0.12, 0.06, -0.06, 1.95), (0, -0.5, 0, -0.08, 1.7)): m.beam(G(a, d0, z), G(a1, d1, z + t), 0.045, 0.025, W_, up=G.way(0, 1), caps=False)
    G.box(m, (-0.36, 0.0, z + 0.72), (0.36, 0.14, z + 0.75), W_, "x- x+ z-"); G.box(m, (-w / 2, 0.02, z + 0.75), (w / 2, 0.05, z + 0.75 + hh), "canvas#c9bda3@0.3", "y+")
    if blank: m.face([G(o * w / 2, 0.051, z + q) for o, q in ((-1, 0.75), (1, 0.75), (1, 0.75 + hh), (-1, 0.75 + hh))], PAPER, G.way(0, 1))
    else: art(G, m, 0, z + 0.75, w, hh, seed, 0.02, None, style)
    if seat: p = F(u, v); q = G(0.12, 0.85); g = inv(F, q); fits(F, *g, 0.35, 0.35, k) and stool(F, *g, k)
    return True
def ring(F, u, v, k, radii, seed=1, blank=0.25, prop="chair", n0=8, style=None):
    """Easels round a platform, as for a model."""
    def draw(m, w, d, hh):
        m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), MAPLE, "z-")
        if prop == "chair": f = lab.Frame(); f.box(m, (-0.3, -0.3, hh / 2), (0.3, 0.3, hh / 2 + 0.42), "canvas#7a2f33@0.2", "z-"); f.box(m, (-0.3, 0.22, hh / 2 + 0.42), (0.3, 0.34, hh / 2 + 1.05), "canvas#7a2f33@0.2", "z-"); m.grid([[(-0.32 + i * 0.16, -0.34 - 0.03 * (i % 2) - j * 0.12, hh / 2 + 0.44 - j * 0.14) for i in range(5)] for j in range(4)], "canvas#d8cdb4@0.2", (0, -1, 0.4))
        else: table_still(m, hh / 2, w)
    ob("platform", F, u, v, k, 2.4, 2.0, 0.32, draw)
    for j, r in enumerate(radii):
        n = n0 + j * 4
        for i in range(n): t = 2 * math.pi * (i + 0.5 * (j % 2) + 0.2) / n; easel(F, u + r * 1.12 * math.cos(t), v + r * math.sin(t), k, t - math.pi / 2, seed * 100 + j * 20 + i, blank=rn.random() < blank, style=style)
def table_still(m, z, w=1.6):
    """Bottles, fruit, a skull and a cloth."""
    m.box((-0.5, -0.4, z), (0.5, 0.4, z + 0.5), "canvas#d8cdb4@0.25", "z-"); z += 0.5
    for x, y, r_, hh, mat in ((-0.3, 0.1, 0.07, 0.36, "glass#4c6b4a" if False else "paint#3f5f45@0.05"), (-0.08, 0.2, 0.09, 0.26, CLAYR), (0.28, 0.12, 0.1, 0.3, "paint#30506b@0.1")): loft(m, (x, y, z), [(0, r_, r_), (hh * 0.55, r_, r_), (hh * 0.75, r_ * 0.35, r_ * 0.35), (hh, r_ * 0.4, r_ * 0.4)], mat, 7)
    for x, y, mat in ((0.02, -0.14, HUES[1]), (0.14, -0.2, HUES[0]), (-0.14, -0.2, HUES[7])): loft(m, (x, y, z), [(0, 0.02, 0.02), (0.035, 0.05, 0.05), (0.08, 0.03, 0.03)], mat, 6)
def clutter(m, w, d, z, kind, r=rn, n=None):
    """What lies on a bench, by trade."""
    for i in range(n or max(2, int(w * d * 1.2))):
        x, y = r.uniform(-w / 2 + 0.15, w / 2 - 0.15), r.uniform(-d / 2 + 0.12, d / 2 - 0.12)
        if kind == "paper": a, e = 0.21, 0.3; m.box((x - a / 2, y - e / 2, z), (x + a / 2, y + e / 2, z + r.choice((0.004, 0.02, 0.06))), r.choice((PAPER, PAPER, KRAFT, HUES[4])), "z-")
        elif kind == "pots": q = r.uniform(0.05, 0.1); loft(m, (x, y, z), [(0, q * 0.6, q * 0.6), (q * 1.3, q, q), (q * 2.2, q * 0.7, q * 0.7)], r.choice((CLAYR, CLAYW, BISQUE)), 6); m.face([(x + q * 0.7 * math.cos(t * 1.047), y + q * 0.7 * math.sin(t * 1.047), z + q * 2.1) for t in range(6)], "paint#4a3428@0.3", (0, 0, 1))
        elif kind == "cans": q = r.uniform(0.04, 0.07); hh = r.uniform(0.09, 0.16); mat = r.choice(HUES); loft(m, (x, y, z), [(0, q, q), (hh, q, q)], r.choice((ZINC, PAPER)), 6); m.face([(x + q * math.cos(t * 1.047), y + q * math.sin(t * 1.047), z + hh) for t in range(6)], mat, (0, 0, 1))
        elif kind == "tools": t = r.uniform(0, 3.1); l = r.uniform(0.12, 0.24); m.beam((x - l * math.cos(t), y - l * math.sin(t), z + 0.015), (x + l * 0.2 * math.cos(t), y + l * 0.2 * math.sin(t), z + 0.015), 0.025, 0.025, r.choice((ZINC, IRON)), caps=False); m.beam((x + l * 0.2 * math.cos(t), y + l * 0.2 * math.sin(t), z + 0.018), (x + l * math.cos(t), y + l * math.sin(t), z + 0.018), 0.035, 0.035, r.choice((MAPLE, HUES[0], HUES[1])), caps=False)
        elif kind == "wood": t = r.uniform(-0.3, 0.3); m.beam((x - 0.25, y, z + 0.03), (x + 0.25, y + t * 0.2, z + 0.03), 0.09, 0.05, r.choice((PLY, MAPLE, "lumber#a5835c@0.3")))
        else: m.box((x - 0.12, y - 0.09, z), (x + 0.12, y + 0.09, z + r.uniform(0.06, 0.2)), r.choice((KRAFT, *HUES[:3])), "z-")
def bench(F, u, v, k, w=2.2, d=0.9, kind="tools", turn=0.0, hh=0.9, over=MAPLE, body="planks#8a6d48@0.35", vise=False, set_=None):
    """A workbench with an open shelf below: cover up to the chest."""
    def draw(m, w, d, hh):
        t = hh / 2; m.box((-w / 2, -d / 2, t - 0.07), (w / 2, d / 2, t), over); [m.box((x - 0.05, y - 0.05, -t), (x + 0.05, y + 0.05, t - 0.07), body, "z- z+") for x in (-w / 2 + 0.12, w / 2 - 0.12) for y in (-d / 2 + 0.1, d / 2 - 0.1)]; m.box((-w / 2 + 0.1, -d / 2 + 0.08, -t + 0.18), (w / 2 - 0.1, d / 2 - 0.08, -t + 0.22), body)
        clutter(m, w, d, t, kind); clutter(m, w - 0.2, d - 0.2, -t + 0.22, "boxes", n=3)
        if vise: m.box((w / 2 - 0.4, -d / 2 - 0.12, t - 0.12), (w / 2 - 0.2, -d / 2, t + 0.02), IRON); m.beam((w / 2 - 0.3, -d / 2 - 0.3, t - 0.05), (w / 2 - 0.3, -d / 2 - 0.12, t - 0.05), 0.03, 0.03, ZINC)
    return ob("bench", F, u, v, k, w, d, hh, draw, turn, set_)
def rack(F, u, v, k, face, long=2.4, deep=0.5, high=2.1, rows=4, kind="pots", set_=None, frame_=ZINC, build="metalSheet"):
    """Open shelves along a wall. `face` is the side they are used from."""
    turn = {"v+": 0, "u-": math.pi / 2, "v-": math.pi, "u+": -math.pi / 2}[face]
    def draw(m, w, d, hh):
        """Only what is seen from the front and the sides, and a closed back."""
        [m.box((x - 0.02, d / 2 - 0.04, -hh / 2), (x + 0.02, d / 2, hh / 2), frame_, "z- z+ y-") for x in (-w / 2 + 0.02, w / 2 - 0.02)]; [m.upright([(-w / 2, -hh / 2 + 0.05), (w / 2, -hh / 2 + 0.05), (w / 2, hh / 2), (-w / 2, hh / 2)], -d / 2 + 0.01 * (o > 0), frame_, o) for o in (1, -1)]; gap = (hh - 0.15) / rows; near = "z- y-"
        for i in range(rows + (kind != "casts")):
            z = -hh / 2 + 0.1 + i * gap; m.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.03), PLY if kind in ("pots", "casts") else frame_, "y- x- x+")
            if i == rows: continue
            x = -w / 2 + 0.16; z += 0.03
            while x < w / 2 - 0.12:
                q = rn.uniform(0.07, 0.12); y = rn.uniform(-0.05, 0.1)
                if rn.random() < 0.18: x += 0.3; continue
                if kind == "pots": hh_ = rn.uniform(0.14, min(0.34, gap - 0.08)); mat = rn.choice((CLAYR, BISQUE, CLAYW, HUES[2], HUES[4], HUES[8])); loft(m, (x, y, z), [(0, q * 0.7, q * 0.7), (hh_ * 0.5, q, q), (hh_, q * rn.uniform(0.4, 1.0), q * 0.6)], mat, 5); x += 2 * q + 0.17
                elif kind == "jars": hh_ = rn.uniform(0.13, 0.24); w_ = rn.choice((0.12, 0.12, 0.26)); m.box((x - 0.06, y - 0.06, z), (x - 0.06 + w_, y + 0.06, z + hh_), rn.choice(HUES), near + (" x-" if x > 0 else " x+")); x += w_ + 0.07
                elif kind == "paper": hh_ = rn.uniform(0.05, gap - 0.12); m.box((x - 0.12, -d / 2 + 0.05, z), (x + 0.5, d / 2 - 0.05, z + hh_), rn.choice((PAPER, PAPER, KRAFT, "paint#c9cfd0@0.1", HUES[4])), near); x += 0.72
                elif kind == "casts": bust(m, (x + 0.04, 0, z), 0.62, 0, PLASTER); x += 0.44
                elif kind == "canvases": hh_ = rn.uniform(0.5, 0.9) * (gap - 0.05); m.box((x - 0.022, -d / 2 + 0.03, z), (x + 0.022, d / 2 - 0.05, z + hh_), rn.choice(HUES), near + (" x-" if x > 0 else " x+")); x += 0.21
                else: hh_ = rn.uniform(0.14, 0.32); m.box((x - 0.13, -d / 2 + 0.05, z), (x + 0.15, d / 2 - 0.04, z + min(hh_, gap - 0.08)), rn.choice((KRAFT, KRAFT, "paint#8a8d8e@0.2", HUES[2], HUES[3])), near); x += 0.36
    return ob("rack", F, u, v, k, long, deep, high, draw, turn, set_, build)
def bust(m, at, size, turn, mat):
    """Shoulders, neck and head."""
    f = lambda q: [(z * size, a * size, e * size, x * size, y * size) for z, a, e, x, y in q]; loft(m, at, f([(0, 0.13, 0.11, 0, 0), (0.14, 0.25, 0.14, 0, 0), (0.28, 0.24, 0.12, 0, 0), (0.33, 0.08, 0.075, 0, 0.01), (0.4, 0.07, 0.07, 0, 0.015), (0.44, 0.09, 0.11, 0, 0.03), (0.54, 0.1, 0.125, 0, 0.02), (0.64, 0.07, 0.09, 0, 0), (0.67, 0.01, 0.01, 0, 0)]), mat, 6, turn)
def figure(m, at, turn, pose=0, mat=PLASTER, size=1.0, helmet=False):
    """A cast after the antique, a little over life size on its own small base. In the dark it is a person."""
    f = lab.Frame(at[0], at[1], turn); z = at[2]; P_ = lambda x, y, h_: (*f(x * size, y * size), z + h_ * size); limb = lambda a, e, r0, r1: m.tube(P_(*a), P_(*e), r0 * size, mat, 5, r1 * size, caps=False)
    if pose == 3: loft(m, (*f(0, 0), z), [(q * size, a * size, e * size, x * size, y * size) for q, a, e, x, y in ((0, 0.27, 0.22, 0, 0), (0.35, 0.22, 0.18, 0.01, 0), (0.75, 0.2, 0.17, 0.02, 0.02), (1.0, 0.19, 0.14, 0.03, 0))], mat, 8, turn)
    else:
        for o, k_ in ((-1, 0.0), (1, 0.12)): limb((o * 0.09, 0, 0.95), (o * 0.12, k_, 0.5), 0.1, 0.062); limb((o * 0.12, k_, 0.52), (o * 0.13, k_ * 0.4, 0.06), 0.065, 0.045); f.box(m, ((o * 0.13 - 0.05) * size, (k_ * 0.4 - 0.06) * size, z), ((o * 0.13 + 0.05) * size, (k_ * 0.4 + 0.18) * size, z + 0.08 * size), mat, "z-")
    loft(m, (*f(0, 0), z), [(q * size, a * size, e * size, x * size, y * size) for q, a, e, x, y in ((0.86, 0.16, 0.12, 0.0, 0), (0.98, 0.175, 0.125, 0.02, 0), (1.14, 0.14, 0.1, 0.015, 0), (1.32, 0.185, 0.125, 0, 0.01), (1.46, 0.2, 0.11, -0.01, 0), (1.53, 0.07, 0.065, -0.01, 0), (1.6, 0.06, 0.065, -0.01, 0.01), (1.64, 0.075, 0.1, -0.01, 0.025), (1.74, 0.088, 0.112, -0.01, 0.02), (1.83, 0.07, 0.09, -0.01, 0.005), (1.87, 0.01, 0.01, -0.01, 0))], mat, 8, turn)
    arms = {0: [((-0.21, 0, 1.44), (-0.28, -0.02, 1.13), (-0.24, 0.16, 0.9)), ((0.19, 0, 1.44), (0.3, -0.05, 1.18), (0.17, 0.06, 1.0))], 1: [((-0.21, 0, 1.44), (-0.24, -0.03, 1.25), None), ((0.19, 0, 1.44), (0.23, 0.0, 1.3), None)], 2: [((-0.21, 0, 1.44), (-0.42, 0.05, 1.56), (-0.4, 0.12, 1.86)), ((0.19, 0, 1.44), (0.26, -0.02, 1.13), (0.24, 0.12, 0.88))], 3: [((-0.21, 0, 1.44), (-0.27, 0.05, 1.16), (0.02, 0.17, 1.2)), ((0.19, 0, 1.44), (0.25, -0.02, 1.13), (0.22, 0.1, 0.88))]}[pose]
    for a, e, g in arms: limb(a, e, 0.06, 0.047); g and limb(e, g, 0.047, 0.032)
    if helmet: hat(m, P_(-0.01, 0.01, 1.72), turn, size)
def hat(m, at, turn=0.0, size=1.0, mat="steel#6b6d6a@0.35"):
    """The army's steel cap with the gold sun on its brow."""
    loft(m, at, [(z * size, a * size, e * size) for z, a, e in ((-0.02, 0.15, 0.18), (0.02, 0.118, 0.14), (0.12, 0.105, 0.125), (0.18, 0.06, 0.075), (0.2, 0.01, 0.01))], mat, 9, turn); f = lab.Frame(at[0], at[1], turn); m.face([(*f(0.028 * size * math.cos(i * 0.785), 0.142 * size), at[2] + (0.07 + 0.028 * math.sin(i * 0.785)) * size) for i in range(8)], GOLD, f.way(0, 1))
def sink(F, u, v, k, face, long=2.4):
    """A steel trough with taps and a splash of colour behind it."""
    turn = {"v+": 0, "u-": math.pi / 2, "v-": math.pi, "u+": -math.pi / 2}[face]
    def draw(m, w, d, hh):
        t = hh / 2; m.box((-w / 2, -d / 2, t - 0.3), (w / 2, d / 2, t), ZINC, "z+"); m.box((-w / 2 + 0.04, -d / 2 + 0.04, t - 0.05), (w / 2 - 0.04, d / 2 - 0.04, t - 0.045), "steel#7c8080@0.3"); m.box((-w / 2, -d / 2, t), (w / 2, -d / 2 + 0.03, t + 0.5), "tileFloor#d5d8d2@0.3", "z-")
        for x in (-w / 2 + 0.1, w / 2 - 0.1): m.box((x - 0.03, -0.2, -t), (x + 0.03, 0.2, t - 0.3), IRON, "z-")
        for i in range(max(2, round(w / 1.0))): x = -w / 2 + w * (i + 0.5) / max(2, round(w / 1.0)); m.tube((x, -d / 2 + 0.03, t + 0.25), (x, -0.02, t + 0.25), 0.014, ZINC, 5); m.face([(x + 0.12 * math.cos(q * 1.05) * rn.uniform(0.6, 1), 0.02 + 0.1 * math.sin(q * 1.05), t - 0.043) for q in range(6)], rn.choice(HUES), (0, 0, 1))
    return ob("sink", F, u, v, k, long, 0.6, 0.88, draw, turn, build="metalSheet")
def cabinet(F, u, v, k, face, w=1.2, d=0.5, high=1.9, mat="paint#6b7a76@0.3", drawers=0, set_=None):
    turn = {"v+": 0, "u-": math.pi / 2, "v-": math.pi, "u+": -math.pi / 2}[face]
    def draw(m, w, d, hh):
        m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), mat, "z-"); y = d / 2 + 0.004
        if drawers: [(m.upright([(-w / 2 + 0.03, -hh / 2 + hh * i / drawers), (w / 2 - 0.03, -hh / 2 + hh * i / drawers), (w / 2 - 0.03, -hh / 2 + hh * i / drawers + 0.012), (-w / 2 + 0.03, -hh / 2 + hh * i / drawers + 0.012)], y, "paint#222326@0.2", 1), m.upright([(-0.09, -hh / 2 + hh * (i + 0.45) / drawers), (0.09, -hh / 2 + hh * (i + 0.45) / drawers), (0.09, -hh / 2 + hh * (i + 0.45) / drawers + 0.018), (-0.09, -hh / 2 + hh * (i + 0.45) / drawers + 0.018)], y + 0.002, "steel#b5a06a@0.2", 1)) for i in range(1, drawers)]
        else:
            n = max(1, round(w / 0.45)); [m.upright([(-w / 2 + w * i / n - 0.006, -hh / 2 + 0.05), (-w / 2 + w * i / n + 0.006, -hh / 2 + 0.05), (-w / 2 + w * i / n + 0.006, hh / 2 - 0.05), (-w / 2 + w * i / n - 0.006, hh / 2 - 0.05)], y, "paint#222326@0.2", 1) for i in range(1, n)]; [m.box((-w / 2 + w * (i + 0.85) / n - 0.012, y, -0.08), (-w / 2 + w * (i + 0.85) / n + 0.012, y + 0.025, 0.08), ZINC, "y-") for i in range(n)]
    return ob("cabinet", F, u, v, k, w, d, high, draw, turn, set_, "metalSheet")
def table(F, u, v, k, w=1.8, d=0.9, kind="paper", top_=PLY, chairs=2, turn=0.0, hh=0.75):
    """A plain table with work on it and stools on the free sides."""
    if not fits(F, u, v, w, d, k, turn): return False
    G = lab.Frame(*F(u, v), F.angle + turn); m, z = on(F, u, v, k), L[k]; tables(G, m, 0, 0, z, w, d, hh, top_)
    class T_:  # clutter draws in local axes
        def box(self, a, e, mat, skip=""): G.box(m, (a[0], a[1], a[2]), (e[0], e[1], e[2]), mat, skip)
        def beam(self, a, e, w_, d_, mat, **q): m.beam(G(*a), G(*e), w_, d_, mat, **q)
        def face(self, pts, mat, n, ns=None): m.face([G(*p) for p in pts], mat, G.way(*n), ns and [G.way(*q) for q in ns])
    clutter(T_(), w, d, z + hh, kind)
    for i in range(chairs): a = -w / 2 + w * ((i // 2) + 0.5) / max(1, math.ceil(chairs / 2)); q = inv(F, G(a, (d / 2 + 0.35) * (1 if i % 2 else -1))); fits(F, *q, 0.35, 0.35, k) and stool(F, *q, k, 0.46 if hh < 0.8 else 0.65)
    return True
def splats(F, u0, v0, u1, v1, k, n, hues=HUES):
    for _ in range(int(n * 0.65)):
        u, v, r_ = rn.uniform(u0, u1), rn.uniform(v0, v1), rn.uniform(0.04, 0.17); c = F(u, v); on(F, u, v, k).face([(c[0] + r_ * math.cos(t * 1.047) * rn.uniform(0.5, 1), c[1] + r_ * math.sin(t * 1.047) * rn.uniform(0.5, 1), L[k] + 0.006) for t in range(6)], rn.choice(hues), (0, 0, 1))
def lines(F, u0, v0, u1, v1, k, circuit=None, rows=2, candela=1000, radius=9, along="u", tint=None, light=True):
    """Lines of light under a ceiling, one lamp for each."""
    z = top(k) - 0.02
    for i in range(rows):
        t = (i + 0.5) / rows
        if along == "u": strip(kit, b, F, u0, u1, v0 + (v1 - v0) * t, z, circuit or f"level{k + 1}", candela, radius, 0.55, light)
        else: G = lab.Frame(*F(0, 0), F.angle + math.pi / 2); strip(kit, b, G, v0, v1, -(u0 + (u1 - u0) * t), z, circuit or f"level{k + 1}", candela, radius, 0.55, light)

if "--count" in sys.argv:
    COST = {}; depth_ = [0]
    def total(): return sum(m.triangles for p in kit.panels for (_, i, _t), m in p.meshes.items() if i)
