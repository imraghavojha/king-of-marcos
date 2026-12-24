# The ground round the building: the paved court at the bend, beds along the walls, a landing at every door. Runs inside model.py.
CZ = 4.22  # the court
MULCH = "gravelRoof#5a4636@0.6"
WELL = (-26.2, -3.7, -23.4, -0.9)  # the evergreen that was there before the paving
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
ground_bed(W(14.0, 4.12), W(30.0, 3.86), -2.78, 4.4)
ground_bed(W(29.9, 3.7), W(36.3, 3.7), -2.2, 4.62); ground_bed(W(29.4, 0.45), W(36.27, 0.45), -3.2, 4.6)
ground_bed(W(36.3, 0.5), W(36.3, -14.0), -2.7); ground_bed(W(36.3, -17.2), W(36.3, -18.1), -2.7)
ground_bed(C7, C6, -2.4); ground_bed((-0.23, -35.0), C7, -2.5)
# Landings.
def landing(F, u0, v0, u1, v1, top=0.08): return slab4(kit, b, s.name("landing"), [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)], top, 1.2 if top < 0.5 else top - 0.4, "slab", 0, WALK, None, WALK, inside=False)
landing(W, 36.27, -17.2, 39.0, -14.0); c, e_ = W(39.0, -15.6), W(41.4, -15.6); footed((*c, 0.08), (*e_, land(*e_) + 0.04), 3.2)
landing(W, 11.5, -26.7, 15.4, -24.5); stairs_down((*W(13.4, -26.7), 0.08), W.way(0, -1)[:2], 3.0); c, e_ = W(15.4, -25.6), W(21.0, -25.6); footed((*c, 0.08), (*e_, land(*e_) + 0.04), 2.0)
landing(E, 24.29, -36.6, 27.2, -33.5); stairs_down((27.2, -35.05, 0.08), (1, 0), 2.6); footed((25.75, -33.5, 0.08), (25.75, -27.6, land(25.75, -27.6) + 0.04), 1.9)
footed((15.35, -38.25, 0.08), (18.6, -38.25, land(18.6, -38.25) + 0.04), 4.4)
c = (23.96, 15.54); Fq = lab.Frame(*c, math.atan2(-0.675, 0.738)); landing(Fq, 0.0, -1.1, 1.5, 1.1); stairs_down((*Fq(1.5, 0), 0.08), Fq.way(1, 0)[:2], 2.0, rail=False)
