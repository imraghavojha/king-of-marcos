# Furniture of the common rooms of Alamito and Cibolo: curved desk, curved sofa, hanging tubes of light, kitchen, laundry, post room, floor lounges.
RED, REDDARK, STEELW = "canvas#9c2a30@0.15", "canvas#7d2127@0.2", "steel#a7abad@0.1"; TILEWALL = "tileFloor#6b2730@0.08"
def big(name, F, z, k, w, d, hh, top, body, build="woodDoor", surface=None):
    c = F(0, 0); p = kit.panel(name, "parapet", build, (*c, z + hh / 2), F.angle, 0, (w, hh, d), k, **({"surface": surface} if surface else {})); m = p.mesh((c[0], c[1], z), True)
    if top: m.box((-w / 2, -d / 2, hh - 0.04), (w / 2, d / 2, hh), top); m.box((-w / 2 + 0.05, -d / 2 + 0.05, 0), (w / 2 - 0.05, d / 2 - 0.05, hh - 0.04), body, "z- z+")
    return m
def arc(name, C, R, a0, a1, n, z, k, near, deep, hh, build, draw, surface=None):
    """A thing bent round C in n straight pieces. `near` is its front radius, `deep` how far back it goes (negative: toward C). draw(m, at, i): at(d, side) is the plan point d behind the front."""
    da = (a1 - a0) / n
    for i in range(n):
        a = a0 + da * (i + 0.5); rm = near + deep / 2; x, y = C(rm * math.sin(a), rm * math.cos(a)); yaw = C.angle - a; w = 2 * (max(near, near + deep)) * math.sin(da / 2)
        p = kit.panel(f"{name}.{i}", "parapet", build, (x, y, z + hh / 2), yaw, 0, (w, hh, abs(deep)), k, **({"surface": surface} if surface else {})); m = p.mesh((x, y, z), True)
        def at(d, side, up=0.0): q = near + (d if deep > 0 else -d); return (side * q * math.sin(da / 2), q * math.cos(da / 2) - rm, up)
        draw(m, at, i, n, 1 if deep < 0 else -1)
def desk(name, C, R, a0, a1, n, z, k=0):
    """The reception desk: slats of pale birch under a white top, bent like a bow. People stand outside, the clerk sits inside."""
    def draw(m, at, i, n, o):
        d = 0.74; out, inn = (0, o, 0), (0, -o, 0)
        m.quad(at(0.05, -1, 0.1), at(0.05, 1, 0.1), at(0.05, 1, 1.02), at(0.05, -1, 1.02), BIRCH, out); m.quad(at(0.12, -1, 0), at(0.12, 1, 0), at(0.12, 1, 0.1), at(0.12, -1, 0.1), SKIRT, out); m.quad(at(0.7, -1, 0), at(0.7, 1, 0), at(0.7, 1, 0.72), at(0.7, -1, 0.72), BIRCH, inn)
        a, e = at(0.045, -1), at(0.045, 1)
        for j in range(4): t = (j + 0.5) / 4; u = a[0] + (e[0] - a[0]) * t; m.quad((u - 0.02, a[1], 0.12), (u + 0.02, a[1], 0.12), (u + 0.02, a[1], 1.0), (u - 0.02, a[1], 1.0), "planks#a88a5e@0.06", out)
        m.face([at(0, -1, 1.09), at(0, 1, 1.09), at(0.36, 1, 1.09), at(0.36, -1, 1.09)], WHITETOP, (0, 0, 1)); m.quad(at(0, -1, 1.02), at(0, 1, 1.02), at(0, 1, 1.09), at(0, -1, 1.09), WHITETOP, out); m.quad(at(0.36, -1, 0.74), at(0.36, 1, 0.74), at(0.36, 1, 1.09), at(0.36, -1, 1.09), WHITETOP, inn); m.face([at(0.36, -1, 0.745), at(0.36, 1, 0.745), at(d, 1, 0.745), at(d, -1, 0.745)], WHITETOP, (0, 0, 1))
        for s_, j in ((-1, 0), (1, n - 1)):
            if i == j: s2 = s_ if at(0, 1)[0] > at(0, -1)[0] else -s_; m.face([at(0, s_, 0), at(d, s_, 0), at(d, s_, 0.745), at(0.36, s_, 0.745), at(0.36, s_, 1.09), at(0, s_, 1.09)], WHITETOP, (s2, 0, 0))
    arc(name, C, R, a0, a1, n, z, k, R, -0.74, 1.09, "woodFloor", draw)
def redsofa(name, C, R, a0, a1, n, z, k=0, inward=True):
    """A sofa bent round a low table, or with `inward` False round a column."""
    def draw(m, at, i, n, o):
        f = (0, o, 0); q = lambda d0, z0, d1, z1, mt, w: m.quad(at(d0, -1, z0), at(d0, 1, z0), at(d1, 1, z1), at(d1, -1, z1), mt, w)
        q(0.06, 0.08, 0.0, 0.4, RED, f); q(0.0, 0.4, 0.02, 0.45, RED, f); q(0.02, 0.45, 0.6, 0.42, RED, (0, 0, 1)); q(0.58, 0.42, 0.72, 0.8, RED, (0, o, 0.4)); q(0.72, 0.8, 0.9, 0.8, REDDARK, (0, 0, 1)); q(0.9, 0.08, 0.9, 0.8, REDDARK, (0, -o, 0))
        for s_, j in ((-1, 0), (1, n - 1)):
            s2 = s_ if at(0, 1)[0] > at(0, -1)[0] else -s_
            if i == j: m.face([at(0.06, s_, 0.08), at(0.9, s_, 0.08), at(0.9, s_, 0.8), at(0.72, s_, 0.8), at(0.58, s_, 0.42), at(0.02, s_, 0.45)], REDDARK, (s2, 0, 0))
            else: e = at(0.03, s_, 0.452), at(0.6, s_, 0.424); m.beam(*e, 0.018, 0.006, "canvas#5e171c@0.2", caps=False) if s_ > 0 else None
    arc(name, C, R, a0, a1, n, z, k, R, 0.9 if inward else -0.9, 0.82, "woodFloor", draw, "cloth")
def tubes(spots, k, seed=0, lo=2.15, hi=3.15, lit=True, dark=0.12):
    """Tubes of light on thin cords, each at its own height. A few have gone dark."""
    rr = random.Random(seed); z = L[k]; t = HI[k]
    for x, y in spots:
        m = b.above(x, y, z); a = z + rr.uniform(lo, hi); l_ = rr.choice((0.7, 0.95, 1.2)); e = min(a + l_, t - 0.12); on = lit and rr.random() > dark
        m.tube((x, y, a), (x, y, e), 0.028, "paint#fff0d2@0!0.95" if on else "paint#cfcfca@0.05", 5, caps=False); m.face([(x + 0.028 * math.cos(j * 1.257), y + 0.028 * math.sin(j * 1.257), a) for j in range(5)], "paint#2a2c2e@0.1", (0, 0, -1)); m.tube((x, y, e), (x, y, e + 0.06), 0.032, DARK_, 5); m.beam((x, y, e + 0.06), (x, y, t), 0.008, 0.008, DARK_, up=(1, 0, 0), caps=False)
DARK_ = "paint#2a2c2e@0.1"
def rug(F, u0, v0, u1, v1, z, mat, step=5.0):
    nu, nv = max(1, math.ceil(abs(u1 - u0) / step)), max(1, math.ceil(abs(v1 - v0) / step))
    for i in range(nu):
        for j in range(nv): a, c, d, e = u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv, u0 + (u1 - u0) * (i + 1) / nu, v0 + (v1 - v0) * (j + 1) / nv; r.flat(b.on(*F((a + d) / 2, (c + e) / 2), z), F, a, c, d, e, z + 0.006, mat)
def streaks(F, u0, v0, u1, v1, z, n, seed=0):
    rr = random.Random(seed)
    for i in range(n): a, v = rr.uniform(u0, u1 - 1.6), rr.uniform(v0, v1 - 0.1); r.flat(b.on(*F(a + 0.7, v), z), F, a, v, a + rr.uniform(0.8, 1.6), v + rr.uniform(0.03, 0.1), z + 0.011, (STREAK, "carpet#1f2936@0.2", "carpet#5d7186@0.2")[i % 3])
def column(name, x, y, k, a=0.0, rad=0.2, mat=None, collar=None):
    hh = HI[k] - L[k]; p = kit.panel(name, "column", "concrete", (x, y, L[k] + hh / 2), a, 0, (rad * 2, hh, rad * 2), k); m = p.mesh((x, y, L[k]), True); m.tube((0, 0, 0), (0, 0, hh), rad, mat or "paint#e9e8e3@0.05", 12, caps=False)
    if collar: m.tube((0, 0, 0), (0, 0, 1.1), rad + 0.012, collar, 12, caps=False); m.tube((0, 0, 1.1), (0, 0, 1.12), rad + 0.012, collar, 12)

# ---- Kitchen.
def range_(name, F, z, k=0):
    """A steel range and the hood over it. The back of F is the tiled wall."""
    m = big(name, turned(F, 0, 0.36), z, k, 0.95, 0.7, 0.93, None, None, "metalSheet"); w = 0.475
    m.box((-w, -0.35, 0.08), (w, 0.35, 0.91), STEELW, "z-"); m.box((-w, -0.35, 0.91), (w, -0.3, 1.02), STEELW, "z-"); m.upright([(-0.36, 0.22), (0.36, 0.22), (0.36, 0.62), (-0.36, 0.62)], 0.354, "paint#1a1c1f@0.03", 1); m.beam((-0.38, 0.39, 0.69), (0.38, 0.39, 0.69), 0.025, 0.025, R_.CHROME)
    for i in range(5): u = -0.34 + 0.17 * i; m.upright([(u - 0.025, 0.78), (u + 0.025, 0.78), (u + 0.025, 0.83), (u - 0.025, 0.83)], 0.358, DARK_, 1)
    for u in (-0.23, 0.23):
        for v in (-0.13, 0.17): m.face([(u + 0.13 * math.cos(j * 0.785), v + 0.13 * math.sin(j * 0.785), 0.915) for j in range(8)], "paint#1c1d1f@0.15", (0, 0, 1)); m.beam((u - 0.15, v, 0.935), (u + 0.15, v, 0.935), 0.02, 0.02, "paint#111213@0.2"); m.beam((u, v - 0.14, 0.935), (u, v + 0.14, 0.935), 0.02, 0.02, "paint#111213@0.2")
    t = b.on(*F(0, 0.5), z); q = lambda u, v, h_: F(u, v, z + h_); a = [(-0.6, 0.01), (0.6, 0.01), (0.6, 0.62), (-0.6, 0.62)]; e = [(-0.19, 0.01), (0.19, 0.01), (0.19, 0.33), (-0.19, 0.33)]; top = HI[k] - z
    for lo, hi, z0, z1 in ((a, a, 1.78, 1.88), (a, e, 1.88, 2.22), (e, e, 2.22, top)):
        for i in (1, 2, 3): j = (i + 1) % 4; way = F.way(*((0, 0), (1, 0), (0, 1), (-1, 0))[i], 0.4 if lo is a and hi is e else 0.0); t.quad(q(*lo[i], z0), q(*lo[j], z0), q(*hi[j], z1), q(*hi[i], z1), STEELW, way)
    t.face([q(*p, 1.78) for p in a], "steel#6d7173@0.2", (0, 0, -1)); x, y = F(0, 0.4); kit.light((x, y, z + 1.68), "#fff0d4", 160, 2.6, "commons")
def cabinets(name, F, z, k, w, sink=False, upper=True):
    """Lower cupboards of birch with a white top; the upper ones hang on the tiles."""
    m = big(name, turned(F, 0, 0.33), z, k, w, 0.64, 0.93, None, None, "woodDoor"); a = w / 2; m.box((-a, -0.32, 0.1), (a, 0.28, 0.89), BIRCH, "z- z+"); m.box((-a, -0.32, 0.89), (a, 0.32, 0.93), WHITETOP); n = max(1, round(w / 0.6))
    for i in range(n): u = -a + w * i / n; m.upright([(u + 0.012, 0.13), (u + w / n - 0.012, 0.13), (u + w / n - 0.012, 0.86), (u + 0.012, 0.86)], 0.285, "planks#d3b88b@0.05", 1); m.box((u + w / n - 0.07, 0.285, 0.6), (u + w / n - 0.05, 0.31, 0.8), DARK_, "y-")
    if sink: m.face([(-0.3, -0.18, 0.934), (0.3, -0.18, 0.934), (0.3, 0.2, 0.934), (-0.3, 0.2, 0.934)], "steel#7e8385@0.1", (0, 0, 1)); m.tube((0, -0.24, 0.93), (0, -0.24, 1.2), 0.014, R_.CHROME, 5); m.tube((0, -0.24, 1.2), (0, -0.06, 1.17), 0.012, R_.CHROME, 5)
    if upper:
        t = b.on(*F(0, 0.5), z); F.box(t, (-a, 0.01, z + 1.5), (a, 0.34, z + 2.25), BIRCH)
        for i in range(n): u = -a + w * i / n; r.quadon(t, F, u + 0.012, z + 1.515, u + w / n - 0.012, z + 2.235, 0.344, "planks#d3b88b@0.05")
def icebox(name, F, z, k=0, open_=False):
    m = big(name, turned(F, 0, 0.38), z, k, 0.92, 0.74, 1.95, None, None, "metalSheet"); m.box((-0.46, -0.37, 0.05), (0.46, 0.35, 1.95), STEELW, "z-")
    for u0, u1, h_ in ((-0.45, -0.005, -0.05), (0.005, 0.45, 0.05)): m.upright([(u0, 0.1), (u1, 0.1), (u1, 1.92), (u0, 1.92)], 0.36, "steel#b6babb@0.08", 1); m.box((h_ - 0.012, 0.365, 0.7), (h_ + 0.012, 0.405, 1.5), R_.CHROME, "y-")
    m.upright([(-0.36, 1.3), (-0.12, 1.3), (-0.12, 1.62), (-0.36, 1.62)], 0.364, R_.PAPER, 1); m.upright([(0.2, 1.45), (0.36, 1.45), (0.36, 1.6), (0.2, 1.6)], 0.364, "paint#c9a23f@0.05", 1)
def island(name, F, z, pts, hh=0.95, k=0, shrink=0.8):
    """The angular white stone in the middle of the kitchen: no two sides are parallel and it stands on a smaller foot."""
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]; w, d = 2 * max(map(abs, xs)), 2 * max(map(abs, ys)); c = F(0, 0); p = kit.panel(name, "parapet", "limestone", (*c, z + hh / 2), F.angle, 0, (w, hh, d), k, outline=None); m = p.mesh((*c, z), True); low = [(x * shrink + 0.1, y * shrink * 0.8) for x, y in pts]; n = len(pts)
    m.face([(*q, hh) for q in pts], WHITETOP, (0, 0, 1))
    for i in range(n): j = (i + 1) % n; e = pts[j][1] - pts[i][1], pts[i][0] - pts[j][0]; s_ = 1 if e[0] * (pts[i][0] + pts[j][0]) + e[1] * (pts[i][1] + pts[j][1]) > 0 else -1; o = (e[0] * s_, e[1] * s_, 0); m.quad((*pts[i], hh - 0.12), (*pts[j], hh - 0.12), (*pts[j], hh), (*pts[i], hh), WHITETOP, o); m.quad((*low[i], 0), (*low[j], 0), (*pts[j], hh - 0.12), (*pts[i], hh - 0.12), "granite#dbd8cf@0.05", (o[0], o[1], -0.2))
    return m
def stool(m, F, z, seat=RED): m.lathe([(0.2, 0.0), (0.03, 0.03), (0.025, 0.62), (0.18, 0.64), (0.19, 0.7), (0.0, 0.71)], F(0, 0, z), STEELW if False else DARK_, 7); m.face([F(0.18 * math.cos(j * 0.9), 0.18 * math.sin(j * 0.9), z + 0.715) for j in range(7)], seat, (0, 0, 1))
def longtable(m, F, z, w, d=0.95, top=BIRCH):
    F.box(m, (-w / 2, -d / 2, z + 0.7), (w / 2, d / 2, z + 0.75), top)
    for u in [(-w / 2 + 0.25) + (w - 0.5) * i / max(1, round(w / 2.4)) for i in range(max(1, round(w / 2.4)) + 1)]: F.box(m, (u - 0.04, -d / 2 + 0.1, z), (u + 0.04, d / 2 - 0.1, z + 0.7), R_.BLACKMETAL, "z- z+")
def seats(F, z, w, d, n, seed=0, gone=0.2, seat=None, up=False):
    rr = random.Random(seed)
    for i in range(n):
        for s_ in (-1, 1):
            if rr.random() < gone: continue
            u, v = -w / 2 + w * (i + 0.5) / n + rr.uniform(-0.06, 0.06), s_ * (d / 2 + rr.uniform(0.42, 0.62)); x, y = F(u, v); r.chair(b.on(x, y, z), lab.Frame(x, y, F.angle + (math.pi if s_ > 0 else 0) + rr.uniform(-0.25, 0.25)), z, "paint#2f3236@0.1" if seed % 2 else R_.MAPLE, seat)

# ---- Laundry, post room, floor lounges.
def washrow(name, F, z, k, n, dryers=False, open_=(), seed=0):
    w = 0.72 * n; hh = 1.94 if dryers else 0.96; p = kit.panel(name, "parapet", "metalSheet", (*F(0, 0.39), z + hh / 2), F.angle, 0, (w, hh, 0.76), k); x, y = F(0, 0); m = p.mesh((x, y, z), True)
    for i in range(n): r.washer(m, lab.Frame(-w / 2 + 0.72 * (i + 0.5), 0.0), 0.0, dryers, i in open_)
def laundry(F, u0, u1, v0, v1, k=0):
    """Two rows of white washers face each other over a folding table; dryers stand along the short side."""
    z = L[k]; rug(F, u0, v0, u1, v1, z, "tileFloor#b9bdbb@0.1"); n = int((v1 - v0 - 0.5) / 0.72); vm = (v0 + v1) / 2 + 0.15; washrow(f"wash{F.x:.0f}a", by(F, u0 + 0.04, vm, "u+"), z, k, n, open_=(1, 4)); washrow(f"wash{F.x:.0f}b", by(F, u1 - 0.04, vm, "u-"), z, k, n, open_=(2,))
    T2 = turned(F, (u0 + u1) / 2, vm - 0.2, math.pi / 2); m = b.on(T2.x, T2.y, z); longtable(m, T2, z, 2.6, 0.85, WHITETOP); T2.box(m, (-1.05, -0.24, z + 0.75), (-0.5, 0.2, z + 1.0), "paint#8fa9b8@0.1", "z-"); r.heap(m, turned(T2, -0.75, 0.0), z + 0.98, 3, 3); r.heap(m, turned(T2, 0.55, 0.1), z + 0.75, 5, 2); G = by(F, u0 + 0.03, vm, "u+")
    r.quadon(m, G, -1.5, z + 1.45, 1.5, z + 1.95, 0.0, "paint#5e2029@0.06"); m.text("ONE SOCK IS NOT A LOAD", G(0, 0.004, z + 1.62), 0.17, "paint#efe9dc@0.05", 0.003, right=G.way(-1, 0), fit=2.7)
    for u in ((u0 * 3 + u1) / 4, (u0 + u1 * 3) / 4): lamp(turned(F, u, vm, math.pi / 2), k, 2.4, 0.16, 520, 7.0, "commons", color="#f4f3ea")
def postroom(F, u0, u1, v0, v1, k=0):
    """Small steel doors with numbers, a counter, and the parcels nobody came for."""
    z = L[k]; rug(F, u0, v0, u1, v1, z, "tileFloor#a9a79f@0.1"); G = by(F, u0 + 0.02, (v0 + v1) / 2 + 0.3, "u+"); w = v1 - v0 - 1.2; m = big(f"post{F.x:.0f}", turned(G, 0, 0.21), z, k, w, 0.4, 1.95, None, None, "metalSheet"); m.box((-w / 2, -0.2, 0.0), (w / 2, 0.2, 1.95), "steel#8a8e91@0.15", "z-"); nu = round(w / 0.42)
    for i in range(nu):
        for j in range(7): u, zz = -w / 2 + w * i / nu, 0.12 + 0.26 * j; op = (i * 7 + j * 3) % 23 == 0; m.upright([(u + 0.01, zz + 0.01), (u + w / nu - 0.01, zz + 0.01), (u + w / nu - 0.01, zz + 0.25), (u + 0.01, zz + 0.25)], 0.204, "paint#17181a@0.05" if op else ("steel#b3b7b9@0.1", "steel#a9adaf@0.1")[(i + j) % 2], 1)
    C3 = turned(F, (u0 + u1) / 2 + 0.5, (v0 + v1) / 2 + 0.6, math.pi / 2); q = big(f"post{F.x:.0f}t", C3, z, k, 2.6, 0.8, 0.95, WHITETOP, BIRCH); D = lab.Frame()
    for i, (u, v, zz, a) in enumerate(((-0.9, 0, 0.95, 0.2), (-0.35, 0.1, 0.95, -0.3), (0.3, -0.05, 0.95, 0.5), (-0.85, 0.0, 1.29, 0.6))): r.carton(q, lab.Frame(u, v, a), zz, 0.42 + 0.06 * (i % 2), 0.32, 0.34, open_=i == 2, fill=R_.CLOTHS[i])
    m = b.on(*F(u1 - 0.5, (v0 + v1) / 2), z); W2 = by(F, u1 - 0.03, (v0 + v1) / 2 + 0.6, "u-")
    for s_ in (0.35, 0.95, 1.55): W2.box(m, (-2.0, 0.0, z + s_), (2.0, 0.42, z + s_ + 0.03), BIRCH)
    for i in range(9): u = -1.7 + 0.42 * i; s_ = (0.02, 0.38, 0.98, 0.38, 0.98, 1.58, 0.02, 0.98, 0.38)[i]; r.carton(m, turned(W2, u, 0.03 if False else 0.2, 0.1 * (i % 3 - 1)), z + s_, 0.36, 0.3, (0.3, 0.22, 0.36)[i % 3])
    r.quadon(m, W2, -0.9, z + 2.0, 0.9, z + 2.3, 0.0, MAROON); m.text("HOLD FOR JANUARY", W2(0, 0.004, z + 2.08), 0.14, "paint#efe9dc@0.05", 0.003, right=W2.way(-1, 0), fit=1.6)
    for u in ((u0 * 3 + u1) / 4, (u0 + u1 * 3) / 4): lamp(turned(F, u, (v0 + v1) / 2, math.pi / 2), k, 2.0, 0.16, 480, 7.0, "commons")
def floorlounge(F, k, style, w=9.0, tight=False):
    """What stands by the big windows of floors two to seven. v is the way into the building from the glass."""
    z = L[k]; m = b.on(*F(0, 2.5), z); n = f"fl{k}"; P = lambda u, v, a=0.0: turned(F, u, v, a)
    rug(F, -w / 2, 0.55, w / 2, 5.6, z, ("carpet#6b2f35@0.2", "carpet#50606b@0.2", "carpet#59554a@0.2")[k % 3]); [lamp(P(u, 3.0), k, 0.3, 2.0, 560, 8.5, f"hall-{k + 1}") for u in (-w / 4, w / 4)]
    if style == "tv":
        redsofa(n + "s", P(-1.2, 2.9), 1.55, -1.25, 1.25, 5, z, k); r.lowtable(m, P(-1.2, 2.9), z, 1.0, 0.6, stuff=k); r.screen(m, P(-1.2, 0.62), z, 1.4); r.sofa(n + "t", P(3.3, 4.4, math.pi / 2 + 0.2), z, k, 1.8, "canvas#3f4d5f@0.2", "canvas#8fa3b8@0.2") if not tight else None
        for i, (u, v) in enumerate(((1.7, 2.2), (2.2, 3.0)) if tight else ((2.0, 2.2), (2.6, 3.1), (3.5, 1.8))): m.lathe([(0.3, 0.0), (0.42, 0.2), (0.3, 0.42), (0.0, 0.36)], F(u, v, z), ("canvas#8c6b3a@0.2", "canvas#5f6f5a@0.2", "canvas#7a3b3f@0.2")[i], 7)
    elif style == "study":
        for i, (u, v, a) in enumerate(((-1.6, 2.0, 0.0), (1.6, 2.0, 0.0), (0.2, 4.4, 0.12)) if tight else ((-2.6, 2.2, 0.0), (1.6, 2.2, 0.0), (-0.4, 4.6, 0.12))): G = P(u, v, a); longtable(b.on(G.x, G.y, z), G, z, 2.4, 0.95); seats(G, z, 2.4, 0.95, 3, k * 3 + i, 0.35, R_.NAVY); q = b.on(G.x, G.y, z); r.flat(q, G, -0.6, -0.2, -0.3, 0.2, z + 0.755, R_.PAPER) if i != 1 else G.box(q, (0.2, -0.15, z + 0.75), (0.5, 0.1, z + 0.86), R_.CLOTHS[k % 6], "z-")
    else:  # a game table and a corner for sitting
        G = P(-1.5 if tight else -1.8, 2.9, 0.15); q = big(n + "g", G, z, k, 2.74, 1.52, 0.76, None, None); q.box((-1.37, -0.76, 0.72), (1.37, 0.76, 0.76), "paint#2f5a6b@0.1"); [q.face([(a, c, 0.763), (d, c, 0.763), (d, e, 0.763), (a, e, 0.763)], R_.WHITE, (0, 0, 1)) for a, c, d, e in ((-1.37, -0.01, 1.37, 0.01), (-1.37, -0.76, 1.37, -0.735), (-1.37, 0.735, 1.37, 0.76))]; q.box((-0.01, -0.85, 0.76), (0.01, 0.85, 0.91), "canvas#e0dfd8@0.1", "z-"); [q.box((s_ * 1.0 - 0.04, -0.6, 0), (s_ * 1.0 + 0.04, 0.6, 0.72), R_.BLACKMETAL, "z- z+") for s_ in (-1, 1)]; [q.face([(u + 0.08 * math.cos(j), v + 0.08 * math.sin(j), 0.775) for j in range(6)], "paint#9c2a30@0.1", (0, 0, 1)) for u, v in ((-1.0, 0.4), (0.9, -0.2))]
        g_ = 2.1 if tight else 3.1; redsofa(n + "s", P(g_, 2.7), 1.0, -1.3, 1.3, 4, z, k); r.lowtable(m, P(g_, 2.7), z, 0.7, 0.5, stuff=k + 1)
    if k % 2: a, c = F(-w / 2 + 0.3, 0.45, z + 2.9), F(w / 2 - 0.3, 0.45, z + 2.9); r.lightstring(m, a, c, 18, k != 5, seed=k, out=F.way(0, 1))
def stairfloors(g):
    """Concrete where a stair stands; the boards of the bedrooms stop at its wall."""
    s_ = -g.side; e = g.W / 2 - T; hole = stairframe(g)
    for k in range(7):
        q = well(0, 0, L[k - 1], L[k], SW["wide"], SW["landing"], SW["slope"]) if k else None
        for v0, v1 in ((C2 + 0.07, e),) if k == 0 else ((C2 + 0.07, C2 + 0.94), (C2 + 0.95 + q[3] + 0.02, e)): rug(g.F, g.st - 1.52, s_ * v0, g.st + 1.5, s_ * v1, L[k], "concrete#9c9a94@0.2") if v1 - v0 > 0.1 else None
def bow(C, r0, r1, a0, a1, n, z, mat):
    for i in range(n): e = [a0 + (a1 - a0) * j / n for j in (i, i + 1)]; q = [C(rr_ * math.sin(a), rr_ * math.cos(a)) for rr_, a in ((r0, e[0]), (r1, e[0]), (r1, e[1]), (r0, e[1]))]; b.on(*C((r0 + r1) / 2 * math.sin((e[0] + e[1]) / 2), (r0 + r1) / 2 * math.cos((e[0] + e[1]) / 2)), z).face([(*c, z + 0.005) for c in q], mat, (0, 0, 1))
def deskkit(DC, R, z=L[0]):
    """What the clerk left behind: two chairs, two screens, a box of cards for whoever stays."""
    m = b.on(*DC(0, 0.8), z); r.chair(m, turned(DC, 0.5, 0.9, 0.3), z, "paint#2f3236@0.1", R_.NAVY); r.chair(m, turned(DC, -1.3, 0.6, -0.2), z, "paint#2f3236@0.1", R_.NAVY)
    for a, zz in ((-0.45, 0.75), (0.3, 0.75)): q = turned(DC, (R - 0.55) * math.sin(a), (R - 0.55) * math.cos(a), -a + math.pi); r_m = b.on(q.x, q.y, z); q.box(r_m, (-0.26, -0.02, z + 0.86), (0.26, 0.02, z + 1.2), DARK_); q.box(r_m, (-0.09, -0.06, z + 0.745), (0.09, 0.06, z + 0.87), DARK_, "z-"); r.quadon(r_m, q, -0.24, z + 0.88, 0.24, z + 1.18, 0.023, "paint#22384a@0!0.12")
    q = turned(DC, (R - 0.16) * math.sin(0.72), (R - 0.16) * math.cos(0.72), -0.72); q.box(b.on(q.x, q.y, z), (-0.2, -0.13, z + 1.09), (0.2, 0.13, z + 1.22), "paint#b08d5f@0.2", "z-"); b.on(q.x, q.y, z).text("STAY CARDS", q(0, 0.133, z + 1.13), 0.05, DARK_, 0.002, right=q.way(-1, 0), fit=0.36)
def towerseats():
    """A sofa on every floor behind the stack of dark glass."""
    for k in range(1, 7): r.sofa(f"seat{k}", by(T_, CORE["glass"][k % 2] + (0.09 if k % 2 == 0 else -0.09), -1.75, "u+" if k % 2 == 0 else "u-"), L[k], k, 1.8, *(("canvas#9c2a30@0.15", "canvas#b9898a@0.2") if k % 3 == 0 else ("canvas#3f4d5f@0.2", "canvas#8fa3b8@0.2")))
