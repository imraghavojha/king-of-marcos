"""The ground directly round the building: forecourt, courts, aprons, stairs, planted slopes. Runs inside model.py."""
WHITEPIPE, FLAG, DRYBED = "paint#e4e2da@0.15", "concrete#cdc5b3@0.4", "gravelRoof#8c7c50@0.6"
FLAG2 = "concrete#c6bdaa@0.4"


def white_rail(a, z, high=0.95, posts=1.7, st=0, supports=None, set_=None, foot=None):
    """The white pipe railing of the hill: two pipes on round posts. It may slope."""
    l = math.dist(a[:2], z[:2]); yaw = math.atan2(z[1] - a[1], z[0] - a[0]); mid = [(a[i] + z[i]) / 2 for i in range(3)]; g = min(mid[2], 0.4) if foot is None else foot
    p = kit.panel(s.name("whiterail"), "rail", "railing", (mid[0], mid[1], (g + mid[2] + high) / 2), yaw, 0.0, (l, mid[2] + high - g, 0.06), st, supports=supports, set=set_); m = p.mesh((mid[0], mid[1], mid[2])); zz = lambda u: a[2] + (z[2] - a[2]) * (u / l + 0.5) - mid[2]; n = max(1, round(l / posts))
    for i in range(n + 1): u = -l / 2 + 0.03 + (l - 0.06) * i / n; m.tube((u, 0, zz(u) - 0.1), (u, 0, zz(u) + high), 0.024, WHITEPIPE, 6, caps=False)
    for v in (high, high * 0.52): m.tube((-l / 2, 0, zz(-l / 2) + v), (l / 2, 0, zz(l / 2) + v), 0.024, WHITEPIPE, 6)
    return p


# ---- Forecourt: wide, pale and empty. It falls away gently from the glass.
for i in range(6): y = -32.6 + 3.6 * i; x = 42.0 if i == 0 else 46.0; s.ramp((x, y, 2.2 + (46.0 - x) * 0.016), (28.0, y, 2.49), 3.6, FLAG if i % 2 else FLAG2, 0.6)
for i in range(3): x = 15.85 + 4.8 * i; s.ramp((x, -34.4, 2.32), (x, Y0 - 0.02, 2.49), 4.8, FLAG2 if i % 2 else FLAG, 0.6)

# ---- South court, between the main block and the common room, open to the walk along the south side.
s.pad(LX, Y0, X0, LY0, 2.47, 2.2, FLAG, FLAG); s.steps((-23.4, -28.9, 1.98), (-23.4, Y0, 2.47), 5.8, 4, FLAG, deep=0.6)
s.sloped_wall((LX + 0.1, Y0 + 0.15), (-26.5, Y0 + 0.15), 0.3, 2.95, 2.95, 0.3, SOFTBRICK, COPE); white_rail((LX + 0.2, Y0 + 0.15, 2.95), (-26.6, Y0 + 0.15, 2.95), 0.6)

# ---- Sunken court and the open porch on the yard side of the link.
s.pad(LX, LY1, X0, 11.0, YARD, 0.5, CONC, CONC); s.pad(-22.0, 11.0, X0, 16.4, -2.95, 0.5, CONC, CONC); s.pad(OUT(12.5), 11.0, -22.0, 14.6, -2.8, 0.6, CONC, CONC)
posts = []
for i, x in enumerate((-40.6, -36.0, -31.4, -26.8, -22.2)):
    q = kit.panel(f"porch.p{i}", "column", "brick", (x, 14.2, -1.2), 0, 0, (0.45, 3.4, 0.45), 0, supports=None); q.mesh(None).box((-0.22, -0.22, -1.7), (0.22, 0.22, 1.7), BRICK, "z- z+"); posts.append(q.name)
for i, (x0, x1) in enumerate(((OUT(12.8), -36.0), (-36.0, -31.4), (-31.4, -26.8), (-26.8, -22.0))):
    q = kit.slab(f"porch.r{i}", x0, 11.0, x1, 14.5, 0.55, 0.3, "steelDeck", 1, RED, DECKING, kind="roof", inside=False, edge=COPE, supports=f"{posts[i]},{posts[i + 1]}"); b.floors.append((x0, 11.0, x1, 14.5, 0.55, q))

# A steel stair out of the sunken court to the terrace over the switch room: the second way up there.
YSTEEL = "steel#8d8f90@0.3"; posts = []
for i, (x, y) in enumerate(((-31.8, 0.3), (-30.7, 0.3), (-31.8, 1.8), (-30.7, 1.8))): q = kit.panel(f"cs.p{i}", "column", "steelColumn", (x, y, -0.4), 0, 0, (0.1, 5.4, 0.1), 0); q.mesh(None).box((-0.05, -0.05, -2.7), (0.05, 0.05, 2.7), YSTEEL, "z- z+"); posts.append(q.name)
q = kit.slab("cs.land", -32.0, 0.2, -30.55, 1.95, L[1], 0.12, "steelDeck", 1, YSTEEL, YSTEEL, edge=YSTEEL, inside=False, supports=",".join(posts)); b.floors.append((-32.0, 0.2, -30.55, 1.95, L[1], q))
b.stairs("cs.stair", (-31.25, 10.3, YARD), (-31.25, 1.95, L[1]), 1.3, 1, YSTEEL, under="steel#6c6e70@0.3", build="steelDeck", open_sides=(-1, 1), rail=PIPE, supports="cs.land"); b.rail("cs.r1", (-31.9, 0.25), (-30.6, 0.25), L[1], 1, rail=PIPE, supports="cs.land"); b.rail("cs.r2", (-30.6, 0.25), (-30.6, 1.9), L[1], 1, rail=PIPE, supports="cs.land")

# ---- Aprons in the yard, level with the floor of the works.
s.pad(X0, Y1, NX0, 18.6, L[0] - 0.02, 0.5, CONC, CONC); s.pad(-9.6, 18.6, NX0, NY1, L[0] - 0.02, 0.5, CONC, CONC)

# ---- Comanche Street: steps down to the forge door, a planted slope under the strip of windows, a stair up to the machine hall.
s.pad(NX0, NY1, -1.6, 46.2, L[0] - 0.02, 0.5, CONC, CONC); s.steps((-3.85, 46.2, L[0] - 0.02), (-3.85, 48.3, -2.0), 3.0, 9, FLAG, deep=0.5)
for x, o in ((-5.75, -1), (-1.8, 1)): s.sloped_wall((x, NY1), (x, 48.3), -4.2, 0.1 if o > 0 else -1.6, -1.55, 0.3, SOFTBRICK, COPE)
white_rail((-1.8, 43.8, 0.1), (-1.8, 48.2, -1.55), 0.7)
for i in range(7): x = 0.42 + 4.1 * i; s.ramp((x, 48.2, -2.0), (x, NY1, -0.38), 4.1, DRYBED, 1.6)
land1 = s.pad(19.6, NY1, 22.8, 45.5, 2.47, 0.3, FLAG, FLAG, kind="floor")
for p in land1: p.props["storey"] = 1; p.props["supports"] = "sd.wall0,sd.wall1"
for i, x in enumerate((19.9, 22.3)): q = kit.panel(f"sd.wall{i}", "wall", "brick", (x, 44.6, -0.1), math.pi / 2, 0, (1.8, 4.5, 0.4), 0); q.mesh(None).box((-0.9, -0.2, -2.2), (0.9, 0.2, 2.25), SOFTBRICK, "z-")
zf = land(27.6, 44.5); n_ = math.ceil((2.47 - zf) / 0.155); run_ = (n_ - 1) * 0.29; s.steps((22.8 + run_, 44.55, zf), (22.8, 44.55, 2.47), 1.7, n_, FLAG, deep=0.7)
white_rail((19.65, 45.4, 2.47), (22.8, 45.4, 2.47), foot=2.3, st=1, supports=land1[0].name); white_rail((22.8, 45.4, 2.47), (22.8 + run_, 45.4, zf)); white_rail((19.65, 43.7, 2.47), (19.65, 45.4, 2.47), foot=2.3, st=1, supports=land1[0].name)

# ---- Garden door of the machine hall.
s.pad(NX1, 18.9, NX1 + 1.8, 22.1, 2.47, 2.2, FLAG, FLAG); zg = land(31.3, 20.5); n_ = math.ceil((2.47 - zg) / 0.155); run_ = (n_ - 1) * 0.3
s.steps((NX1 + 1.8 + run_, 20.5, zg), (NX1 + 1.8, 20.5, 2.47), 2.4, n_, FLAG, deep=0.6)
for y in (19.2, 21.8): white_rail((NX1 + 1.8, y, 2.47), (NX1 + 1.8 + run_, y, zg))

# ---- The long stair from the street up the slope. The terrain draws its treads (road class `steps`); rails, grasses and the
# sign beside it are here. The same white pipe goes along the two stairs that come up to the forecourt.
def climb(pts, half, skip=()):
    for i, (a, c) in enumerate(zip(pts, pts[1:])):
        l = math.dist(a, c); n = (-(c[1] - a[1]) / l, (c[0] - a[0]) / l)
        for o in (-1, 1):
            if (i, o) in skip: continue
            p, q = [(v[0] + n[0] * half * o, v[1] + n[1] * half * o) for v in (a, c)]; zs = [land(*v) + 0.16 for v in (a, c)]; white_rail((*p, zs[0]), (*q, zs[1]), 0.98, 1.85, foot=min(zs[0], zs[1], 0.4) - 0.3)
climb([(-53.5, -39.6), (-49.8, -39.4), (-46.1, -39.2), (-42.4, -39.0), (-38.8, -38.8), (-35.1, -38.6), (-31.4, -38.4), (-28.9, -38.25)], 1.26, skip=((5, 1), (6, 1), (6, -1)))  # the twin's bridge comes up beside its head, with rails of its own
climb([(60.1, -22.3), (56.5, -22.8), (52.9, -23.3), (49.3, -23.8), (46.1, -24.25)], 1.26); climb([(46.4, -50.5), (45.7, -46.7), (45.0, -42.9), (44.4, -39.2), (43.75, -35.7)], 1.26)

BLADES = ("paint#b79f63@0.3", "paint#a58c52@0.3", "paint#c9b479@0.3", "paint#8f7a48@0.3")
def tuft(m, x, y, z, high, seed):
    """Tall dry grass: narrow blades leaning out of one foot, some of them with a pale plume."""
    n = seed * 7919 + 11
    for i in range(8):
        n = (n * 1103515245 + 12345) % 2147483648; v, lean, tall = i * 2.4 + (n >> 8) % 50 / 60, 0.16 + (n >> 13) % 30 / 90, high * (0.65 + (n >> 18) % 36 / 100); c, s_ = math.cos(v), math.sin(v); w = 0.022 + 0.012 * (i % 3); foot, tip = (x + c * 0.05, y + s_ * 0.05), (x + c * lean * tall, y + s_ * lean * tall)
        for o in (1, -1): m.face([(foot[0] - s_ * w, foot[1] + c * w, z), (foot[0] + s_ * w, foot[1] - c * w, z), (tip[0], tip[1], z + tall)], BLADES[(n >> 5) % 4], (c * o, s_ * o, 0.2))

def bed(pts, wide, density, high=1.0, seed=1):
    """A planted strip on the slope with tall grasses in loose groups, not in rows."""
    n = seed * 104729
    for a, c in zip(pts, pts[1:]):
        l = math.dist(a, c); za, zc = land(*a) + 0.07, land(*c) + 0.07; before = len(kit.panels); s.ramp((*a, za), (*c, zc), wide, DRYBED, 0.5); m = kit.panels[before].mesh((0, 0, 0)); p0 = kit.panels[before]; nx, ny = -(c[1] - a[1]) / l, (c[0] - a[0]) / l
        if min(za, zc) > 0.5:  # the hill under it
            top = min(za, zc) - 0.12; p0.props["supports"] = kit.panel(s.name("footing"), "floor", "concrete", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (top + 0.3) / 2), p0.yaw, 0, (wide - 0.1, l - 0.1, top - 0.3) if top > 0.35 else (wide - 0.1, l - 0.1, 0.1), 0).name
        for k in range(round(l * density)):
            n = (n * 1103515245 + 12345) % 2147483648; t, o = (n >> 6) % 1000 / 1000, ((n >> 12) % 1000 / 1000 - 0.5) * (wide - 0.5); q = (a[0] + (c[0] - a[0]) * t + nx * o, a[1] + (c[1] - a[1]) * t + ny * o)
            if (n >> 20) % 5 == 0: continue
            BED.append((p0, q, za + (zc - za) * t, high * (0.75 + (n >> 9) % 50 / 100), n % 9973))
BED = []
bed([(-52.4, -36.6), (-48.6, -36.4), (-44.9, -36.2), (-41.2, -36.0), (-37.5, -35.8), (-33.8, -35.6)], 2.4, 1.6, 1.25, 1)
bed([(-50.0, -42.2), (-46.2, -42.0), (-42.4, -41.8), (-38.6, -41.6)], 2.0, 1.1, 1.0, 2)
bed([(57.6, -25.4), (54.0, -25.9), (50.4, -26.4)], 2.0, 1.4, 1.1, 3); bed([(47.6, -12.2), (47.6, -16.4), (47.6, -20.6)], 1.8, 1.4, 1.1, 4)
SLOPE = [p for p in kit.panels if p.name.startswith("ramp") and 44.5 < p.center[1] < 47.5 and p.center[2] < 0.5]; n = 4711
for p in SLOPE:
    for k in range(9):
        n = (n * 1103515245 + 12345) % 2147483648; x, t = p.center[0] - 1.9 + (n >> 6) % 1000 / 1000 * 3.8, 0.12 + (n >> 13) % 1000 / 1000 * 0.8; BED.append((p, (x, 48.2 - t * (48.2 - NY1)), -2.0 + 1.62 * t, 0.8 + (n >> 9) % 40 / 100, n % 9973))
# Blades are drawn in building axes on upright helpers: a tilted panel would lean them with the slope.
for i, (p, q, z, high, seed) in enumerate(BED):
    c = p.local((*q, z)); m = p.mesh(); axes = s.axes(p); up = tuple(axes[k][2] for k in range(3)); ex, ey = tuple(axes[k][0] for k in range(3)), tuple(axes[k][1] for k in range(3))
    class Tilted:
        def face(self, pts, mat, toward): m.face([tuple(c[k] + ex[k] * u + ey[k] * v + up[k] * w for k in range(3)) for u, v, w in pts], mat, tuple(ex[k] * toward[0] + ey[k] * toward[1] + up[k] * toward[2] for k in range(3)))
    tuft(Tilted(), 0, 0, -0.03, high, seed)

# ---- The dark red sign on two grey posts at the foot of the long stair, read from the street.
sx, sy = -52.6, -33.6; zg = land(sx, sy); q = kit.panel("sign", "parapet", "metalSheet", (sx, sy, zg + 1.15), math.pi / 2, 0, (3.0, 2.3, 0.16), 0); m = q.mesh(None); W3 = 1.5
for u in (-W3 + 0.09, W3 - 0.09): m.box((u - 0.08, -0.08, -1.75), (u + 0.08, 0.08, 1.15), "paint#85888a@0.2", "z-")
m.box((-W3 + 0.17, -0.045, -0.35), (W3 - 0.17, 0.045, 1.0), "paint#5a1a1c@0.12")
for o in (1, -1):
    r_ = (-o, 0, 0)
    for words, zz, hh_ in (("ROY F. MITTA", 0.56, 0.24), ("PHYSICS", 0.24, 0.14), ("ENGINEERING TECHNOLOGY", 0.0, 0.14)): m.text(words, (0, o * 0.046, zz), hh_, "paint#ece6d6@0.08", 0.006, right=r_, fit=2.6)
    m.quad((-1.25, o * 0.047, 0.46), (1.25, o * 0.047, 0.46), (1.25, o * 0.047, 0.475), (-1.25, o * 0.047, 0.475), "paint#b08a3c@0.1", (0, o, 0))
