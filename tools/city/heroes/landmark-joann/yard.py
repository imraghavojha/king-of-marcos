# The service yard, the kiln yard and the sculpture yard. Runs inside outside.py. The tan yard wall itself is part of the city's ground.
BRICKK, FIRED, RUSTY, TIMBERY, STACK = "brickOld#a9744f@0.5", "brickRed#8a5a44@0.5", "rust#7a4a30@0.6", "lumber#8b6f4e@0.4", "lumber#b08d5e@0.3"
def solid(name, x, y, z, w, d, h_, mat, draw=None, turn=0.0, build="woodDoor", set_=None, st=0, top=None):
    """Something you can hide behind, drawn round its own middle."""
    p = kit.panel(s.name(name), "parapet", build, (x, y, z + h_ / 2), turn, 0, (w, h_, d), st, set=set_); m = p.mesh(None)
    if draw: draw(m, w, d, h_)
    else: m.box((-w / 2, -d / 2, -h_ / 2), (w / 2, d / 2, h_ / 2), mat, "z-" + (" z+" if top else "")); top and m.box((-w / 2 - 0.02, -d / 2 - 0.02, h_ / 2 - 0.05), (w / 2 + 0.02, d / 2 + 0.02, h_ / 2), top)
    return p
def shed(name, x0, y0, x1, y1, high, fall, open_=(), posts=(), F=E, wall="corrugated#7d776c@0.45", over=DARKTIN, step=4.2, floor=True):
    """Posts, a lean-to roof of dark metal that falls toward +y, thin walls where they are not in `open_` (0 left, 1 far, 2 right, 3 near)."""
    z = min(land(*F(x, y)) for x in (x0, x1) for y in (y0, y1)) + 0.12
    if floor: sheet(name + ".f", [F(x0, y0), F(x0, y1), F(x1, y1), F(x1, y0)], z, 0.5, "slab", 0, "concrete#a9a497@0.6", None, F, shown=True, edge=STONEW)
    c = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]; top = lambda y: z + high - fall * (y - y0) / (y1 - y0)
    for i, (a, e) in enumerate(zip(c, c[1:] + c[:1])):
        l = math.dist(a, e); n = max(1, round(l / step))
        for j in range(n):
            p, q = [(a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t) for t in (j / n, (j + 1) / n)]; za, zb = top(p[1]) - 0.12, top(q[1]) - 0.12
            if i not in open_:
                g = Facade(kit, f"{name}.{i}.{j}", F(*p), F(*q)); hi, w = min(za, zb), g.length; r = g.panel(f"{name}.{i}.{j}", 0, w, z - 0.3, max(za, zb), "metalSheet", 0.08, 0, outline=None if abs(za - zb) < 0.01 else [round(v, 4) for u, zz in ((0, z - 0.3), (w, z - 0.3), (w, zb), (0, za)) for v in (u - w / 2, zz - (z - 0.3 + max(za, zb)) / 2)]); m = g.mesh(r)
                for y, o in ((0, 1), (-0.08, -1)): m.upright([(0, z - 0.3), (w, z - 0.3), (w, zb), (0, za)], y, wall, o)
            r = F(*p); k = kit.panel(f"{name}.p{i}.{j}", "column", "steelColumn", (*r, (z - 0.3 + za) / 2), F.angle, 0, (0.12, za - z + 0.3, 0.12), 0); k.mesh(None).box((-0.06, -0.06, -(za - z + 0.3) / 2), (0.06, 0.06, (za - z + 0.3) / 2), DARKSTEEL, "z- z+")
    o = 0.35; kit.slope(name + ".r", [(*F(x0 - o, y0 - o), top(y0 - o)), (*F(x1 + o, y0 - o), top(y0 - o)), (*F(x1 + o, y1 + o), top(y1 + o)), (*F(x0 - o, y1 + o), top(y1 + o))], "trussMetal", 1, over, step=(4.4, 4.2), thickness=0.12, back="corrugated#8c8980@0.4")
    return z
def pallet(m, x, y, z, w=1.1, d=1.0):
    for k in (-1, 0, 1): m.box((x - w / 2, y + k * (d / 2 - 0.06) - 0.05, z), (x + w / 2, y + k * (d / 2 - 0.06) + 0.05, z + 0.1), TIMBERY, "z-")
    m.box((x - w / 2, y - d / 2, z + 0.1), (x + w / 2, y + d / 2, z + 0.13), TIMBERY)
def bricks(x, y, turn=0.0, high=0.8, mat=FIRED, w=1.1):
    """A pallet of kiln bricks under a loose top course."""
    def draw(m, w_, d, h_):
        pallet(m, 0, 0, -h_ / 2, w_, d); m.box((-w_ / 2 + 0.04, -d / 2 + 0.04, -h_ / 2 + 0.13), (w_ / 2 - 0.04, d / 2 - 0.04, h_ / 2 - 0.1), mat, "z-")
        for i in range(4): m.box((-w_ / 2 + 0.06 + i * 0.25, -d / 2 + 0.08 + (i % 2) * 0.3, h_ / 2 - 0.1), (-w_ / 2 + 0.28 + i * 0.25, -d / 2 + 0.55 + (i % 2) * 0.3, h_ / 2), mat, "z-")
    solid("bricks", x, y, land(x, y), w, 1.0, high, mat, draw, turn, "brick")
def bags(x, y, turn=0.0, rows=5, mat="canvas#b9ab93@0.4"):
    """Clay in paper sacks, 25 kg each."""
    def draw(m, w, d, h_):
        pallet(m, 0, 0, -h_ / 2, w, d); t = (h_ - 0.13) / rows
        for r in range(rows):
            for i in range(2):
                for j in range(3): k = rr.uniform(-0.03, 0.03); a, e = -w / 2 + 0.03 + i * w / 2, -d / 2 + 0.03 + j * d / 3; m.box((a + k, e, -h_ / 2 + 0.13 + r * t), (a + w / 2 - 0.05 + k, e + d / 3 - 0.03, -h_ / 2 + 0.13 + r * t + t - 0.015), mat, "z-" + (" z+" if r < rows - 1 else "") + (" x+" if i == 0 else " x-") + (" y+" if j < 2 else "") + (" y-" if j else ""))
    solid("bags", x, y, land(x, y), 1.1, 1.0, 0.13 + rows * 0.15, mat, draw, turn, "concrete")
def boards(x, y, z, turn=0.0, long=3.4, rows=4, w=1.0, st=0, set_=None):
    def draw(m, w_, d, h_):
        for u in (-w_ * 0.35, w_ * 0.35): m.box((u - 0.05, -d / 2, -h_ / 2), (u + 0.05, d / 2, -h_ / 2 + 0.09), TIMBERY, "z- z+")
        t = (h_ - 0.09) / rows
        for r in range(rows): k = rr.uniform(-0.08, 0.08); m.box((-w_ / 2 + k, -d / 2, -h_ / 2 + 0.09 + r * t), (w_ / 2 + k, d / 2, -h_ / 2 + 0.09 + r * t + t - 0.012), (STACK, "lumber#a5835c@0.3", "lumber#bf9b6b@0.3")[r % 3], "z-")
    return solid("boards", x, y, z, long, w, 0.09 + rows * 0.13, STACK, draw, turn, "woodDoor", set_, st)

# ---- Paving: strips that fall with the yard.
def strip_pave(x0, x1, y0, y1, over="concrete#aaa598@0.6"):
    """One strip in straight ramps, high enough that no grass comes through anywhere."""
    za, zb = [max(land(x, y) for x in (x0, (x0 + x1) / 2, x1)) for y in (y0, y1)]; lift = max(land(x0 + (x1 - x0) * i / 4, y0 + (y1 - y0) * j / 8) - (za + (zb - za) * j / 8) for i in range(5) for j in range(9)) + 0.03
    s.ramp(((x0 + x1) / 2, y0, za + lift), ((x0 + x1) / 2, y1, zb + lift), x1 - x0, over, deep=0.35)
for x0, x1, y0 in ((19.6, 28.2, 25.6), (28.2, 36.6, 25.6), (32.0, 36.6, 19.6), (36.6, 44.8, 21.2)): strip_pave(x0, x1, y0, 33.4 if y0 != 19.6 else 25.6)
for x0, x1 in ((-37.4, -28.0), (-28.0, -18.8), (-18.8, -9.6)): strip_pave(x0, x1, 34.1, 38.6)
strip_pave(-9.6, 0.2, 36.2, 38.8); strip_pave(-47.0, -37.7, 27.6, 38.4)

# ---- The annex with the red roof between the kiln room and the wood shop, and the lumber shed against the wood shop.
AX0, AY0, AX1, AY1 = 12.35, 18.0, 19.4, 27.2; AZ = 3.9; ax = Shell(h, [L[0]], AZ, TAN)
sheet("ax.f", [(AX0, 17.46), (AX0, AY1), (AX1, AY1), (AX1, 17.96)], L[0], 0.45, "slab", 0, FLOOR[0], None)
ax.run("ax.n", (AX0, AY1), (AX1, AY1), (0,), lambda k, n: spots(n, [(1.8, steel(1.2)), (5.0, band(1.8, 0.7, 2.0))]), foot=low); ax.run("ax.e", (AX1, AY1), (AX1, AY0 + 0.4), (0,), lambda k, n: spots(n, [(4.2, roller(3.4, 2.9))]), foot=low)
sheet("ax.r", [(AX0, 17.46), (AX0, AY1), (AX1, AY1), (AX1, 17.96)], AZ, 0.3, "steelDeck", 1, RED, DECKED, kind="roof", shown=True); parapet("ax.p", [(AX0, AY1), (AX1, AY1), (AX1, AY0 + 0.4)], AZ, 1, 0.45)
s.pad(AX0 + 0.8, AY1, AX0 + 2.9, AY1 + 1.3, 0.09, 0.5, WALK, WALK, cut=9); s.pad(AX1, 20.9, AX1 + 1.6, 25.4, 0.09, 0.5, WALK, WALK, cut=9)
kit.light((15.9, 22.6, AZ - 0.7), "#dfe9ee", 500, 8, "yard")
SZ = shed("ls", 21.6, 19.3, 31.6, 25.4, 3.5, 0.7, open_=(1, 3))
for x, y, n in ((23.4, 20.6, 7), (23.4, 23.6, 4), (30.1, 22.6, 6)): boards(x, y, SZ, 0 if x < 29 else math.pi / 2, 3.2, n)
def rackd(m, w, d, h_):  # cantilever rack with long stock
    for x in (-w / 2 + 0.2, 0, w / 2 - 0.2): m.box((x - 0.05, -0.05, -h_ / 2), (x + 0.05, 0.05, h_ / 2), "paint#c2622a@0.35", "z-"); [m.box((x - 0.035, -d / 2, zz), (x + 0.035, d / 2, zz + 0.05), "paint#c2622a@0.35") for zz in (-h_ / 2 + 0.3, -0.05, h_ / 2 - 0.5)]
    for zz in (-h_ / 2 + 0.35, 0.0, h_ / 2 - 0.45):
        for j in range(5): o = (1 if j % 2 else -1); y = o * (0.12 + 0.12 * (j // 2)); m.box((-w / 2 + rr.uniform(-0.1, 0.3), y - 0.05, zz), (w / 2 - rr.uniform(-0.1, 0.4), y + 0.05, zz + rr.uniform(0.04, 0.12)), rr.choice((STACK, TIMBERY, "steel#7d7f80@0.4", "lumber#c7a679@0.3")), "z-")
solid("rack", 26.6, 24.3, SZ, 4.2, 0.9, 2.1, STACK, rackd, build="metalSheet"); kit.light((26.6, 22.2, SZ + 2.7), "#ffe1b4", 420, 8, "yard")
for name, x0, x1 in (("sh1", 23.0, 34.0), ("sh2", 36.6, 43.4)):
    z = shed(name, x0, 43.6, x1, 47.8, 2.9, 0.5, open_=(3,)); kit.light(((x0 + x1) / 2, 45.6, z + 2.2), "#ffe1b4", 260, 6, "yard")
    for i in range(int((x1 - x0) / 2.2)):
        x = x0 + 1.4 + i * 2.2; k = (i + len(name) + (3 if x0 > 30 else 0)) % 4
        if k == 0: bags(x, 46.6, 0, 6)
        elif k == 1: solid("crate", x, 46.7, z, 1.3, 1.1, 1.15, TIMBERY)
        elif k == 2: boards(x, 46.6, z, math.pi / 2, 1.9, 5)
        else: solid("drums", x, 46.7, z, 1.3, 0.7, 0.9, RUSTY, lambda m, w, d, h_: [m.lathe([(0.0, h_ / 2), (0.29, h_ / 2), (0.29, -h_ / 2)], (o * 0.32, 0, 0), ("paint#36536b@0.45", RUSTY)[o > 0], 12) for o in (-1, 1)], build="metalSheet")

# ---- The kiln yard: a wood kiln with a stack, a gas kiln on wheels, raku drums, gas bottles, bricks and clay on pallets.
def anagama(m, w, d, h_):
    """A long brick vault, fired with wood from one end."""
    n = 9; r = d / 2; pts = [(-r, -h_ / 2)] + [(-r * math.cos(math.pi * i / n), -h_ / 2 + 0.75 + (h_ - 0.75) * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(r, -h_ / 2)]
    for (y0, z0), (y1, z1) in zip(pts, pts[1:]): m.face([(-w / 2, y0, z0), (w / 2, y0, z0), (w / 2, y1, z1), (-w / 2, y1, z1)], BRICKK, (0, y0 + y1, z0 + z1 + h_))
    for o in (-1, 1): m.face([(o * w / 2, y, z) for y, z in pts], BRICKK, (o, 0, 0))
    for y0, y1, z0, z1 in ((-0.35, 0.35, 0.05, 0.62), (-0.3, 0.3, 0.75, 1.1)): m.face([(-w / 2 - 0.01, y0, -h_ / 2 + z0), (-w / 2 - 0.01, y1, -h_ / 2 + z0), (-w / 2 - 0.01, y1, -h_ / 2 + z1), (-w / 2 - 0.01, y0, -h_ / 2 + z1)], "paint#0d0b0a@0.2", (-1, 0, 0))
    m.face([(-w / 2 - 0.012, -0.26, -h_ / 2 + 0.05), (-w / 2 - 0.012, 0.26, -h_ / 2 + 0.05), (-w / 2 - 0.012, 0.18, -h_ / 2 + 0.24), (-w / 2 - 0.012, -0.18, -h_ / 2 + 0.24)], "paint#ff7a28@0!0.9", (-1, 0, 0))
    for x in (-w / 4, 0.1, w / 4 + 0.3): m.box((x - 0.05, -r - 0.05, -h_ / 2), (x + 0.05, -r, -h_ / 2 + 0.95), RUSTY, "z-"); m.box((x - 0.05, r, -h_ / 2), (x + 0.05, r + 0.05, -h_ / 2 + 0.95), RUSTY, "z-")
kz = land(-46.0, 32.6); solid("anagama", -46.0, 32.6, kz, 5.4, 2.3, 1.95, BRICKK, anagama, 0, "brick")
p = kit.panel("stack", "column", "brick", (-42.7, 32.6, kz + 2.4), 0, 0, (0.9, 5.2, 0.9), 0); m = p.mesh((-42.7, 32.6, kz)); m.box((-0.45, -0.45, -0.2), (0.45, 0.45, 2.2), BRICKK, "z-"); m.box((-0.36, -0.36, 2.2), (0.36, 0.36, 5.0), BRICKK, "z-"); m.box((-0.42, -0.42, 4.7), (0.42, 0.42, 4.85), RUSTY)
kit.light((-49.4, 32.6, kz + 0.6), "#ff8a3c", 260, 6, "kiln")
def firewood(x, y, turn=0.0, long=3.0, high=1.3, z=None, st=0, set_=None):
    def draw(m, w, d, h_):
        m.box((-w / 2, -d / 2 + 0.04, -h_ / 2), (w / 2, d / 2 - 0.04, h_ / 2 - 0.05), "lumber#5a452f@0.5", "z-")
        for o in (-1, 1):
            for i in range(int(w / 0.2)):
                for j in range(int(h_ / 0.2)):
                    r = 0.085 + rr.uniform(-0.015, 0.012); x_, z_ = -w / 2 + 0.1 + i * 0.2 + (0.05 if j % 2 else -0.02), -h_ / 2 + 0.1 + j * 0.19; m.face([(x_ + r * math.cos(t * math.pi / 2.5 + i), o * d / 2, z_ + r * math.sin(t * math.pi / 2.5 + i)) for t in range(5)], rr.choice(("lumber#c19a68@0.3", "lumber#a9804f@0.35", "lumber#8d6a44@0.4")), (0, o, 0))
    solid("wood", x, y, land(x, y) if z is None else z, long, 0.5, high, TIMBERY, draw, turn, set_=set_, st=st)
firewood(-50.8, 35.6, 0.1); firewood(-46.6, 36.6, 0.0, 3.6, 1.1); firewood(-52.6, 30.4, math.pi / 2 + 0.05, 2.6)
for x, y, t, n in ((-41.6, 36.4, 0.1, 0.8), (-40.1, 36.5, 0.0, 1.1), (-39.6, 28.6, 0.3, 0.7), (-34.6, 37.6, 0, 0.95), (-33.2, 37.5, 0.1, 0.6)): bricks(x, y, t, n, (FIRED, "brickOld#cbb490@0.4")[int(x) % 2])
for x, y, t, n in ((-27.4, 37.6, 0, 6), (-26.0, 37.7, 0.06, 4), (-24.6, 37.5, -0.05, 6), (-17.0, 37.6, 0, 5)): bags(x, y, t, n)
def bottles(m, w, d, h_):
    m.box((-w / 2, -d / 2, -h_ / 2), (w / 2, d / 2, -h_ / 2 + 0.08), DARKSTEEL, "z-")
    for i in range(4): m.lathe([(0.17, -h_ / 2 + 0.08), (0.17, h_ / 2 - 0.35), (0.07, h_ / 2 - 0.16), (0.07, h_ / 2 - 0.03), (0.0, h_ / 2)], (-w / 2 + 0.24 + i * 0.4, 0, 0), ("paint#b9bcb8@0.35", "paint#8a3a2a@0.4")[i % 2], 10)
    m.box((-w / 2, d / 2 - 0.05, h_ / 2 - 0.55), (w / 2, d / 2 - 0.02, h_ / 2 - 0.48), "steel#7d7f80@0.4")
solid("bottles", -4.6, 37.6, land(-4.6, 37.6), 1.75, 0.5, 1.5, STEEL, bottles, build="metalSheet"); solid("bottles", 9.6, 36.7, land(9.6, 36.7), 1.75, 0.5, 1.5, STEEL, bottles, 0.05, "metalSheet")
for i, (x, y) in enumerate(((-9.4, 37.4), (-8.2, 37.0), (-7.6, 38.0))):  # raku: oil drums, one of them still glowing
    z = land(x, y); solid("raku", x, y, z, 0.62, 0.62, 0.72, RUSTY, lambda m, w, d, h_, i=i: (m.lathe([(0.0, h_ / 2 - 0.1), (0.27, h_ / 2 - 0.1)], (0, 0, 0), "paint#ff6a1c@0!1.2" if i == 0 else "charred#1d1a18@0.6", 12), m.lathe([(0.27, h_ / 2 - 0.1), (0.27, h_ / 2), (0.3, h_ / 2), (0.3, -h_ / 2)], (0, 0, 0), RUSTY, 12)), build="metalSheet")
kit.light((-9.4, 37.4, land(-9.4, 37.4) + 1.0), "#ff7a2c", 220, 5, "kiln")
def carkiln(m, w, d, h_):
    m.box((-w / 2, -d / 2, -h_ / 2 + 0.25), (w / 2, d / 2, h_ / 2 - 0.25), "steel#8f918e@0.45"); m.box((-w / 2 + 0.1, -d / 2 + 0.1, h_ / 2 - 0.25), (w / 2 - 0.1, d / 2 - 0.1, h_ / 2), BRICKK, "z-"); [m.box((x - 0.08, -d / 2 + 0.1, -h_ / 2), (x + 0.08, d / 2 - 0.1, -h_ / 2 + 0.25), DARKSTEEL, "z- z+") for x in (-w / 2 + 0.2, w / 2 - 0.2)]
    for x in (-0.55, 0.05): m.box((x, d / 2, -h_ / 2 + 0.3), (x + 0.55, d / 2 + 0.08, h_ / 2 - 0.35), "steel#75787a@0.45", "y-"); m.box((x + 0.42, d / 2 + 0.08, -0.05), (x + 0.48, d / 2 + 0.14, 0.2), DARKSTEEL)
solid("carkiln", -13.0, 37.8, land(-13, 37.8), 1.8, 1.3, 2.1, STEEL, carkiln, math.pi, "metalSheet")
solid("skip", 33.6, 31.4, land(33.6, 31.4) + 0.04, 4.0, 1.9, 1.5, STEEL, lambda m, w, d, h_: (m.box((-w / 2, -d / 2, -h_ / 2 + 0.12), (w / 2, d / 2, h_ / 2 - 0.12), "paint#3a4f5a@0.6", "z- z+"), m.face([(-w / 2, -d / 2, h_ / 2 - 0.35), (w / 2, -d / 2, h_ / 2 - 0.35), (w / 2, d / 2, h_ / 2 - 0.2), (-w / 2, d / 2, h_ / 2 - 0.2)], "planks#7a654b@0.6", (0, 0, 1)), [m.box((-w / 2 - 0.05, o * d / 2 - 0.05, h_ / 2 - 0.12), (w / 2 + 0.05, o * d / 2 + 0.05, h_ / 2), "paint#2a3840@0.5") for o in (-1, 1)], [m.box((o * w / 2 - 0.05, -d / 2, h_ / 2 - 0.12), (o * w / 2 + 0.05, d / 2, h_ / 2), "paint#2a3840@0.5") for o in (-1, 1)]), 0.04, "metalSheet")

# ---- The sculpture yard west of the building: finished things on slabs, unfinished things beside the door.
def plinth(name, x, y, w, d, high=0.22): z = land(x, y) + high; s.pad(x - w / 2, y - d / 2, x + w / 2, y + d / 2, z, high + 0.4, "concrete#d2cdbf@0.35", STONEW, cut=9); return z
z = plinth("p1", -41.4, -10.6, 2.6, 2.6); p = kit.panel("sc.hoops", "column", "steelColumn", (-41.4, -10.6, z + 1.7), 0, 0, (0.7, 3.4, 0.7), 0, supports=None); m = p.mesh((-41.4, -10.6, z))  # rusted arcs that almost close
for j in range(6):
    t0, r_ = j * 0.55, 1.62 - j * 0.16
    for i in range(14): a_, e2 = -1.3 + 4.6 * i / 14, -1.3 + 4.6 * (i + 1) / 14; q = lambda a: (r_ * math.cos(a) * math.cos(t0), r_ * math.cos(a) * math.sin(t0), 1.6 + r_ * math.sin(a)); m.beam(q(a_), q(e2), 0.12, 0.05, RUSTY, up=(-math.sin(t0), math.cos(t0), 0), caps=False)
z = plinth("p2", -41.6, 2.2, 2.2, 2.2)  # three blocks of limestone, one leaning
for k, (dx, dy, w, d, hh, t) in enumerate(((-0.35, 0.1, 0.9, 0.8, 1.5, 0.2), (0.55, -0.3, 0.7, 0.7, 2.3, -0.25))): solid("stone", -41.6 + dx, 2.2 + dy, z, w, d, hh, "limestone" if False else "fieldstone#cfc2a4@0.3", None, t, "limestone")
z = plinth("p3", -41.2, -17.4, 2.0, 2.0); p = solid("head", -41.2, -17.4, z, 1.3, 1.3, 2.0, "plaster#d5cfc0@0.4", lambda m, w, d, h_: (m.lathe([(0.42, -1.0), (0.4, -0.62), (0.52, -0.5), (0.66, -0.1), (0.68, 0.3), (0.55, 0.72), (0.3, 0.94), (0.0, 1.0)], (0, 0, 0), "plaster#d5cfc0@0.4", 14), m.face([(0.62, -0.09, 0.12), (0.62, 0.09, 0.12), (0.84, 0.07, -0.2), (0.84, -0.07, -0.2)], "plaster#d5cfc0@0.4", (1, 0, 0.6)), [m.face([(0.62, -0.09 * o, 0.12), (0.84, -0.07 * o, -0.2), (0.6, -0.1 * o, -0.24)], "plaster#d5cfc0@0.4", (0, -o, 0)) for o in (1, -1)], m.face([(0.84, -0.07, -0.2), (0.84, 0.07, -0.2), (0.6, 0.1, -0.24), (0.6, -0.1, -0.24)], "plaster#c6c0b0@0.4", (0.2, 0, -1)), [m.box((0.52, o * 0.26 - 0.13, 0.08), (0.655, o * 0.26 + 0.13, 0.16), "plaster#a29c8e@0.4") for o in (1, -1)], m.box((0.5, -0.17, -0.46), (0.645, 0.17, -0.41), "plaster#a29c8e@0.4")), 0.5, "concrete")
z = land(-42.0, 9.6)  # a horse of welded scrap on two trestles, not finished
def scrap(m, w, d, h_):
    b_ = -h_ / 2; R1 = RUSTY; m.tube((-0.75, 0, b_ + 1.35), (0.7, 0, b_ + 1.45), 0.34, R1, 8, 0.3); m.tube((0.6, 0, b_ + 1.5), (1.05, 0, b_ + 2.15), 0.2, "steel#7b6b5c@0.5", 7, 0.14); m.tube((1.0, 0, b_ + 2.2), (1.42, 0, b_ + 1.95), 0.15, R1, 7, 0.09)
    for x, k in ((-0.62, -0.12), (-0.5, 0.16), (0.5, -0.1), (0.62, 0.2)):
        for o in ((-1,) if k < 0 else (1,)): m.tube((x, o * 0.2, b_ + 1.25), (x + k, o * 0.22, b_ + 0.7), 0.09, "steel#7b6b5c@0.5", 6, 0.06); m.tube((x + k, o * 0.22, b_ + 0.7), (x + k * 0.4, o * 0.22, b_), 0.05, R1, 6)
    for i in range(7): m.beam((0.62 + i * 0.07, 0, b_ + 1.75 + i * 0.09), (0.5 + i * 0.06, 0, b_ + 1.95 + i * 0.1), 0.02, 0.07, "steel#8a8c8a@0.4")
    for i in range(5): m.beam((-0.95 - i * 0.02, (i - 2) * 0.03, b_ + 1.45), (-1.25, (i - 2) * 0.09, b_ + 0.7), 0.02, 0.02, "steel#8a8c8a@0.4")
solid("horse", -42.0, 9.6, z, 2.7, 0.75, 2.4, RUSTY, scrap, 0.35, "metalSheet")
solid("block", -39.8, -22.4, land(-39.8, -22.4), 1.2, 1.0, 1.1, "fieldstone#cfc2a4@0.3", None, 0.2, "limestone"); boards(-43.8, -21.0, land(-43.8, -21.0), math.pi / 2, 2.6, 5); bricks(-44.2, 4.2, 0, 1.15)  # stacks by the wall, for whoever wants to look over it
for x, y in ((-40.6, -6.6), (-40.8, 13.6)): s.bench(x, y, land(x, y), math.pi / 2)
for x, y in ((-39.2, -13.4), (-39.0, 22.4), (-30, 33.4), (-12, 34.6), (2.6, 35.2), (20.6, 28.8), (38.6, 20.6), (-20.8, -27.2), S(-0.9, -12.9)):  # caged lamps on the wall
    kit.light((x, y, 3.3), "#ffd9a6", 620, 10, "yard")
for x, y, r_ in ((-38, -3.5, 0), (-20.8, 33.6, 0)): leaves(x - 3, y - 3, x + 3, y + 3, 24)
