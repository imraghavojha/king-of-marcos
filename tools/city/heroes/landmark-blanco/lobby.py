# The lounge behind the portals, two storeys high in the middle, with the gallery round it. x and y are the building's own.
LEATHER, STOOL, CHEV, TABLETOP = "canvas#5a3a28@0.25", "paint#1c1b1b@0.1", "paint#a5a49f@0.05", "planks#4b3a2d@0.1"
WHITEBOARD = "paint#f1efe8@0.05"
def named_(n): return next(p for p in kit.panels if p.name == n)
def wall_(p, F): c, s_ = math.cos(p.yaw), math.sin(p.yaw); return p.mesh((0, 0, 0), True), lab.Frame(F.x * c + F.y * s_, F.y * c - F.x * s_, F.angle - p.yaw)  # a panel's mesh has the panel's axes: F has to turn with it
def lamp_(F, k, w=1.2, d=0.2, cd=480, rad=8.5, circuit=None, color="#fff0dc", light=True, z=None):
    """A flat lamp in the ceiling over F. Every floor has a circuit of its own, so that the power of one floor can be cut."""
    t = (HI[k] if z is None else z) - 0.015; above_(F.x, F.y, L[k]).face([F(-w / 2, -d / 2, t), F(w / 2, -d / 2, t), F(w / 2, d / 2, t), F(-w / 2, d / 2, t)], "paint#fdf7ea@0!0.6", (0, 0, -1))
    if light: kit.light((F.x, F.y, t - 0.4), color, cd, rad, circuit or f"floor-{k + 1}")
def chevrons(p, F, w, z, hi):
    """Grey chevrons over a white wall."""
    m, F = wall_(p, F); r.quadon(m, F, -w / 2, z + 0.12, w / 2, hi, 0.006, WHITEBOARD); step, amp, thick_ = 0.78, 0.42, 0.13; n = int(w / step); s0 = -n * step / 2; q = z + 0.25
    while q + amp + thick_ < hi - 0.03:
        for i in range(n): a, e = (0, amp) if i % 2 else (amp, 0); u = s0 + step * i; m.face([F(u, 0.01, q + a), F(u + step, 0.01, q + e), F(u + step, 0.01, q + e + thick_), F(u, 0.01, q + a + thick_)], CHEV, F.way(0, 1))
        q += 0.3
def wide_wall(name, G, k):
    """One face over all panels of a wall would hang in the air when one of them goes: each panel gets its own piece."""
    for p in [p for p in kit.panels if p.name.rsplit(".", 1)[0] == name]:
        q = inv(G, p.center[:2]); chevrons(p, lab.Frame(*G(q[0], 0.0), G.angle), p.props["size"][0], L[k], HI[k])
CHW = by(W.F, 46.2 + 0.07, 17.0, "u+")
for k in (2, 3): wide_wall(f"iwxf{k}", CHW, k)

# ---- The gallery's railing.
x0, y0, x1, y1 = LOB
for i, (a, e) in enumerate((((x0 - 0.06, y1 - 0.1), (x0 - 0.06, y0 - 0.06)), ((x0 - 0.06, y0 - 0.06), (0, y0 - 0.06)), ((0, y0 - 0.06), (x1 + 0.06, y0 - 0.06)), ((x1 + 0.06, y0 - 0.06), (x1 + 0.06, y1 - 0.1)))): b.rail(f"gallery{i}", a, e, L[3], 3, rail=RAIL)

# ---- What stands in the lounge. Everything heavy is a panel of its own, to hide behind.
def armchair(name, x, y, a, k=2, set_=None): return r.sofa(name, turned(lab.Frame(x, y, a), 0, -0.42), L[k], k, 0.98, LEATHER, set_=set_, pattern=False)
def couch(name, x, y, a, k=2, w=1.9): return r.sofa(name, turned(lab.Frame(x, y, a), 0, -0.42), L[k], k, w, LEATHER, pattern=False)
def hightable(x, y, k=2, stools=4, turn=0.3, top=TABLETOP):
    z = L[k]; m = on_(x, y, z); m.lathe([(0.0, 1.05), (0.42, 1.05), (0.42, 1.09), (0.0, 1.09)], (x, y, z), top, 14); m.lathe([(0.27, 0), (0.25, 0.03), (0.035, 0.06), (0.035, 1.05)], (x, y, z), STOOL, 8)
    for i in range(stools):
        a = turn + 2 * math.pi * i / stools; u, v = x + 0.78 * math.cos(a), y + 0.78 * math.sin(a); m.lathe([(0.0, 0.7), (0.18, 0.7), (0.18, 0.75), (0.0, 0.75)], (u, v, z), STOOL, 8); [m.beam((u + 0.17 * math.cos(q), v + 0.17 * math.sin(q), z), (u + 0.1 * math.cos(q), v + 0.1 * math.sin(q), z + 0.7), 0.022, 0.022, STOOL, caps=False) for q in (0.4, 2.5, 4.6)]
def pingpong(name, x, y, a, k=2):
    z = L[k]; p = kit.panel(name, "parapet", "woodDoor", (x, y, z + 0.4), a, 0, (2.74, 0.8, 1.52), k); m = p.mesh((x, y, z), True); m.box((-1.37, -0.76, 0.73), (1.37, 0.76, 0.77), "paint#27485e@0.08")
    for u0, v0, u1, v1 in ((-1.37, -0.76, 1.37, -0.74), (-1.37, 0.74, 1.37, 0.76), (-1.37, -0.76, -1.35, 0.76), (1.35, -0.76, 1.37, 0.76), (-1.37, -0.006, 1.37, 0.006)): m.quad((u0, v0, 0.773), (u1, v0, 0.773), (u1, v1, 0.773), (u0, v1, 0.773), R_.WHITE, (0, 0, 1))
    for o in (1, -1): m.quad((0, -0.85, 0.77), (0, 0.85, 0.77), (0, 0.85, 0.92), (0, -0.85, 0.92), "canvas#3a4148@0.1", (o, 0, 0))
    for u in (-0.95, 0.95): [m.box((u - 0.03, v - 0.03, 0), (u + 0.03, v + 0.03, 0.73), STOOL, "z- z+") for v in (-0.6, 0.6)]
def counter(name, F, w, k, d=0.75, hh=1.08, body="planks#6d5644@0.1", top="granite#6d6a66@0.05", set_=None):
    """A desk or a kitchen worktop with its back on v = 0."""
    z = L[k]; c = F(0, d / 2); p = kit.panel(name, "parapet", "woodDoor", (*c, z + hh / 2), F.angle, 0, (w, hh, d), k, set=set_); m = p.mesh((*c, z), True); m.box((-w / 2, -d / 2, 0.1), (w / 2, d / 2, hh - 0.04), body, "z- z+"); m.box((-w / 2 - 0.03, -d / 2, hh - 0.04), (w / 2 + 0.03, d / 2 + 0.03, hh), top); m.box((-w / 2, -d / 2 + 0.05, 0), (w / 2, d / 2 - 0.06, 0.1), R_.DARK, "z- z+")
    n = max(1, round(w / 0.6)); [m.quad((-w / 2 + w * i / n + 0.015, d / 2 + 0.006, 0.14), (-w / 2 + w * (i + 1) / n - 0.015, d / 2 + 0.006, 0.14), (-w / 2 + w * (i + 1) / n - 0.015, d / 2 + 0.006, hh - 0.08), (-w / 2 + w * i / n + 0.015, d / 2 + 0.006, hh - 0.08), "planks#7a6250@0.1", (0, 1, 0)) for i in range(n)]
    return p, m
def lounge():
    z = L[2]
    armchair("arm0", -11.9, -6.6, -math.pi / 2 - 0.2); armchair("arm1", -11.6, -4.7, -math.pi / 2 + 0.25); armchair("arm2", -8.6, -7.0, math.pi / 2 + 0.3); couch("couch0", -10.2, -2.7, math.pi + 0.05); couch("couch1", -8.4, -4.7, math.pi / 2)
    m = on_(-10.1, -5.2, z); r.flat(m, lab.Frame(-10.2, -5.0), -1.9, -1.9, 1.9, 1.7, z + 0.006, "carpet#6b665d@0.2"); r.lowtable(m, lab.Frame(-10.2, -5.1, 0.1), z, 1.2, 0.7, stuff=2)
    hightable(-4.4, -6.6); hightable(-4.7, -2.6, turn=0.9); hightable(2.6, -7.0, stools=3, turn=0.1); pingpong("pingpong", 4.3, -4.2, math.pi / 2 + 0.05)
    p, m = counter("desk", lab.Frame(7.55, -6.6, math.pi / 2 + math.radians(15)), 2.8, 2, 0.8, 1.1); r.flat(m, lab.Frame(), -0.5, -0.1, -0.2, 0.3, 1.105, R_.PAPER); m.box((0.35, -0.2, 1.1), (0.85, -0.15, 1.45), R_.DARK)
    G = turned(M.F, 4.8 - 0.07, 17.0, math.pi / 2); p = min((p for p in kit.panels if p.name.startswith("imxf2.")), key=lambda p: math.dist(p.center[:2], G(0, 0))); q, G = wall_(p, G); q.text("WELCOME HOME", G(0, 0.012, z + 1.75), 0.2, "paint#7d2b33@0.08", 0.006, right=G.way(-1, 0), fit=3.2)
    for x, y in ((-10.5, -4.8), (-10.0, -8.6), (0.0, -9.6), (6.9, -8.6)): lamp_(lab.Frame(x, y), 2, 1.4, 0.25, 520, 8.5, "lobby")
    for x in (-4.0, 0.0, 4.0):  # round lamps on long wires in the high middle
        q = above_(x, -4.3, L[3]); t = HI[3]; q.tube((x, -4.3, t - 1.5), (x, -4.3, t), 0.008, R_.DARK, 4, caps=False); q.lathe([(0.0, 0.0), (0.34, 0.0), (0.34, 0.2), (0.05, 0.24)], (x, -4.3, t - 1.72), "paint#fff1d4@0!0.55", 12); kit.light((x, -4.3, t - 1.9), "#ffe6c0", 900, 11, "lobby")
    # The gallery: armchairs at the rail with a view through the portals over the round lawn.
    for i, (x, y, a) in enumerate(((-3.0, -9.3, 0.15), (0.6, -9.4, -0.1), (4.0, -9.3, 0.0))): armchair(f"garm{i}", x, y, a, 3)
    hightable(-9.6, -4.0, 3); hightable(-9.2, -7.4, 3, 3, 1.2); couch("gcouch", -12.2, -6.2, -math.pi / 2 - 0.26, 3); [lamp_(lab.Frame(x, y), 3, 1.4, 0.25, 480, 8.5, "lobby") for x, y in ((-9.8, -5.5), (0.0, -9.5), (7.4, -5.6))]
    # The top floor over it: a study room with long tables, behind the openwork of the portals.
    for i, x in enumerate((-9.8, -5.4, 0.0, 4.4)):
        m = on_(x, -5.0, L[4]); F = lab.Frame(x, -5.0, math.pi / 2); lab.tables(F, m, 0, 0, L[4], 3.0, 1.0, 0.74, TABLETOP); [r.chair(m, turned(F, u, o * 0.95, math.pi if o > 0 else 0), L[4], "paint#2b2d30@0.1") for u in (-1.0, 0.05, 1.1) for o in (-1, 1) if (i + round(u) + o) % 4]; lamp_(turned(lab.Frame(x, -5.0), 0, 0), 4, 1.4, 0.25, 480, 8.5)
lounge()
