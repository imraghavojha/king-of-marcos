# Ground, court, passage, dock apron, and everything on the roof. Runs inside model.py.
PAVE, MULCH, LAWN = "brickRed#9b6d5b@0.4", "gravelRoof#4a3626@0.6", "canvas#66683f@0.3"
def quadslab(name, pts, top, over=WALK, deep=0.8, side=WALK, st=0): return slab4(kit, b, s.name(name), pts, top, max(deep, top - 0.3), "slab", st, over, None, side, inside=False)
def beds(a, z, wide, out=1, step=3.0, lift=0.05, over=MULCH):
    """Planting strips along a wall. They close the gap where the hill was cut for the rooms."""
    l = math.dist(a, z); n = max(1, round(l / step)); d = ((z[0] - a[0]) / l, (z[1] - a[1]) / l); o = (-d[1] * out, d[0] * out); made = []
    for i in range(n):
        p, q = [(a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t) for t in (i / n, (i + 1) / n)]; fr = [(v[0] + o[0] * wide, v[1] + o[1] * wide) for v in (p, q)]; top = sum(land(*v) for v in fr) / 2 + lift
        slab4(kit, b, s.name("bed"), [p, q, fr[1], fr[0]], top, max(0.6, top - 0.3), "slab", 0, over, None, WALK, inside=False); made.append((((p[0] + fr[1][0]) / 2, (p[1] + fr[1][1]) / 2), top))
    return made
def shrub(x, y, z, r, seed=0, color=("canvas#4d5b36@0.25", "canvas#5b6440@0.25", "canvas#6d6a45@0.25"), high=1.0):
    """A clipped winter bush: two shells of leaves, 40 triangles."""
    host = min((p for p in kit.panels if p.name.startswith(("bed.", "plaza.")) or p.name.startswith("walk.")), key=lambda p: math.dist(p.center[:2], (x, y))); m = host.mesh((x, y, z), False, "green"); q = random.Random(seed * 31 + int(x * 7)); n = 7
    ring = lambda k, rr, zz: [((rr * r * q.uniform(0.82, 1.12)) * math.cos(2 * math.pi * (i + k * 0.5) / n), (rr * r * q.uniform(0.82, 1.12)) * math.sin(2 * math.pi * (i + k * 0.5) / n), zz * r * high) for i in range(n)]
    rows = [ring(0, 0.75, 0.0), ring(1, 1.0, 0.55), ring(2, 0.72, 1.15)]; tip = (0, 0, 1.42 * r * high); c_ = color[seed % len(color)]
    for a, c in zip(rows, rows[1:]):
        for i in range(n): j = (i + 1) % n; m.face([a[i], a[j], c[i]], c_, (a[i][0] + a[j][0], a[i][1] + a[j][1], 0.3)); m.face([a[j], c[j], c[i]], c_, (c[i][0] + c[j][0], c[i][1] + c[j][1], 0.5))
    for i in range(n): m.face([rows[2][i], rows[2][(i + 1) % n], tip], c_, (rows[2][i][0], rows[2][i][1], 1.0))


# To the Quad: a paved strip that meets the plaza, and the walk's furniture.
for i in range(8): u0, u1 = -2.3 + (UL + 4.3) * i / 8, -2.3 + (UL + 4.3) * (i + 1) / 8; quadslab("walk", [E(u0, -2.4), E(u1, -2.4), E(u1, 0.0), E(u0, 0.0)], B_ - 0.02, PAVE)
quadslab("walk", [E(UL, 0.0), E(UL + 2.0, 0.0), E(UL + 2.0, 5.0), E(UL, 5.0)], B_ - 0.02); quadslab("walk", [E(UL, 5.0), E(UL + 2.0, 5.0), E(UL + 2.0, 9.8), E(UL, 9.8)], B_ - 0.02)
for u in (17.6, 27.9): x, y = E(u, 2.5); s.patio(x, y, B_, E.angle, 4)
x, y = E(23.0, 2.2); s.patio(x, y, B_, E.angle + 0.5, 3)
for u in (3.4, 7.0): x, y = E(u, 3.45); s.bench(x, y, B_, E.angle + math.pi)
x, y = E(9.6, 3.6); s.bin(x, y, B_)
for u in (0.52 + 5.16 * 2.5, 0.52 + 5.16 * 5.5): x, y = E(u, 0.6); s.pot(x, y, B_, 0.5)
for i in range(6):  # lines of light in the soffit
    u = PU[i] + 2.58; m = min((p for p in kit.panels if p.name.startswith("f3w.")), key=lambda p: math.dist(p.center[:2], E(u, 2.4))).mesh((0, 0, 0)); E.box(m, (u - 1.1, 2.3, C_ - 0.46), (u + 1.1, 2.5, C_ - 0.4), "paint#fff1d8@0!0.6", "z+"); kit.light((*E(u, 2.4), C_ - 0.8), "#ffe6bd", 620, 8.5, "walk")

# The passage beside the name tower: a gate that stands open, bricks underfoot, a lamp under the link, steps down to the court.
for v0, v1 in ((0.0, 4.2), (4.2, 8.3), (8.3, 12.4), (12.4, 14.6)): quadslab("walk", [E(-2.24, v0), E(-0.02, v0), E(-0.02, v1), E(-2.24, v1)], B_ - 0.02, PAVE)
kit.light((*E(-1.1, 10.3), C_ - 1.0), "#ffd9a0", 700, 9, "walk"); m = next(p for p in kit.panels if p.name == "f3l.0").mesh((0, 0, 0)); E.box(m, (-1.4, 10.0, C_ - 0.52), (-0.8, 10.6, C_ - 0.4), "paint#fff1d8@0!0.6", "z+")
gate = kit.panel("gate", "rail", "railing", (*E(-0.16, 1.1), B_ + 1.1), E.angle + math.pi / 2, 0, (1.9, 2.2, 0.05), 0, supports=None); m = gate.mesh(None); [m.box((x - 0.012, -0.012, -1.0), (x + 0.012, 0.012, 1.1), "paint#1a1a1c@0.2", "z-") for x in [-0.9 + i * 0.12 for i in range(16)]]; [m.box((-0.93, -0.02, z), (0.93, 0.02, z + 0.05), "paint#1a1a1c@0.2") for z in (-0.95, 0.75)]
x, y = E(-1.13, 14.6); gx_, gy_ = E(-1.13, 19.6); gz = land(gx_, gy_) + 0.03; nn = max(2, math.ceil((B_ - gz) / 0.16)); s.steps((gx_, gy_, gz), (x, y, B_ - 0.02), 2.2, nn, WALK) if nn * 0.3 > 2 else None
beds(E(0, 15.0), E(0, 34.0), 1.9, 1) if False else None
def twobeds(a, z, w1, w2, out=-1):
    """Two strips behind each other, each at the height of the hill there."""
    l = math.dist(a, z); o = (-(z[1] - a[1]) / l * out * w1, (z[0] - a[0]) / l * out * w1); beds((a[0] + o[0], a[1] + o[1]), (z[0] + o[0], z[1] + o[1]), w2, out, over=LAWN); return beds(a, z, w1, out)
for (x, y), top in beds(Q[17], E(0, 14.8), 1.7, -1): shrub(x, y, top, rnd.uniform(0.45, 0.7), int(top * 40) % 3)

# The court door, half a floor below the lobby, and beds along the bar.
DX = -12.0; quadslab("walk", [(DX - 1.5, -2.9), (DX + 1.7, -2.9), (DX + 1.7, -0.44), (DX - 1.5, -0.44)], A_ - 0.02)
s.ramp((DX, -2.9, A_ - 0.02), (DX, -6.6, land(DX, -6.6) + 0.02), 2.6, WALK)
for a, z in (((DX + 1.7, -0.44), (-4.6, -0.48)), ((-23.6, -0.33), (DX - 1.5, -0.44))):
    for (x, y), top in twobeds(a, z, 1.7, 3.0): shrub(x, y, top, rnd.uniform(0.4, 0.75), int(x * 5) % 3)

# State Street: the street door, the dock's apron, beds, and a tank of liquid nitrogen in its cage.
SY, SX = Q[6][1], 14.8
quadslab("walk", [(SX - 1.9, SY), (SX + 1.9, SY), (SX + 1.9, SY + 2.2), (SX - 1.9, SY + 2.2)], A_ - 0.02); gz = land(SX, SY + 5.4)
if abs(gz - A_) > 0.1: s.ramp((SX, SY + 5.6, gz + 0.02), (SX, SY + 2.2, A_ - 0.02), 3.0, WALK)
for a, z in (((SX - 1.9, SY), (-1.6, SY)), ((-8.4, SY), (-13.4, SY)), (Q[6], (SX + 1.9, SY))):
    for (x, y), top in (twobeds(a, z, 2.0, 2.4) if a[0] > 20 or a[0] < -8 else beds(a, z, 2.0, -1)): shrub(x, y, top, rnd.uniform(0.45, 0.85), int(x * 3) % 3)
for (x, y), top in twobeds(E(UL, 9.8), Q[6], 2.2, 2.6): shrub(x, y, top, rnd.uniform(0.5, 0.9), int(x * 3) % 3)
quadslab("walk", [(-23.8, SY), (-13.6, SY), (-13.6, SY + 2.0), (-23.8, SY + 2.0)], G_ - 0.02, "concrete#9d988c@0.6")
for x in (-23.4, -13.9): s.bollard(x, SY + 0.7, land(x, SY + 0.7))
TX, TY = -5.0, SY + 1.9; tz = land(TX, TY + 1.6) + 0.06; quadslab("plaza", [(TX - 3.3, SY), (TX + 3.3, SY), (TX + 3.3, SY + 4.0), (TX - 3.3, SY + 4.0)], tz, "concrete#a9a59b@0.5")
def dewar(m, r, hh, body="paint#e7e8e4@0.2"): m.lathe([(r * 0.3, 0.45), (r * 0.9, 0.62), (r, 0.95), (r, hh - 0.5), (r * 0.85, hh - 0.15), (r * 0.4, hh), (0, hh)], (0, 0, 0), body, 20)
p = kit.panel("ln2", "column", "metalSheet", (TX - 0.6, TY, tz + 2.7), 0, 0, (1.9, 5.4, 1.9), 0); m = p.mesh((TX - 0.6, TY, tz)); dewar(m, 0.95, 5.4); [m.box((0.7 * math.cos(a) - 0.08, 0.7 * math.sin(a) - 0.08, 0), (0.7 * math.cos(a) + 0.08, 0.7 * math.sin(a) + 0.08, 0.9), "paint#c9cac5@0.3", "z-") for a in (0.8, 2.36, 3.93, 5.5)]; m.text("NITROGEN", (0, 0.955, 3.4), 0.22, "paint#274f86@0.1", 0.02, right=(-1, 0, 0), fit=1.3); m.text("-196 C", (0, 0.955, 3.0), 0.2, "paint#274f86@0.1", 0.02, right=(-1, 0, 0), fit=1.1)
m.tube((0.7, 0.2, 0.8), (1.6, 0.2, 0.8), 0.05, "steel#b9bcbd@0.2", 8); m.box((1.3, -0.3, 0.4), (1.9, 0.5, 1.9), "paint#c9cac5@0.3"); m.tube((1.6, -0.3, 1.5), (1.6, -1.9, 1.5), 0.05, "paint#dfe6ea@0.1", 8)
def cage(name, x0, y0, x1, y1, z, high, gate_=None, storey=0, F=O, inside=False, set_=None, mat="steel#8c9092@0.2", sides="abcd"):
    """A cage of flat steel bars. `gate_` names the side that stands open."""
    for tag, a, c in (("a", (x0, y0), (x1, y0)), ("b", (x1, y0), (x1, y1)), ("c", (x1, y1), (x0, y1)), ("d", (x0, y1), (x0, y0))):
        l = math.dist(a, c); A, Z = F(*a), F(*c); w0 = 1.15 if tag == gate_ else 0.0
        if l - w0 < 0.15 or tag not in sides: continue
        t = lambda q: (A[0] + (Z[0] - A[0]) * q / l, A[1] + (Z[1] - A[1]) * q / l); c_ = t(w0 + (l - w0) / 2); w = l - w0; p = kit.panel(f"{name}.{tag}", "rail", "railing", (*c_, z + high / 2), math.atan2(Z[1] - A[1], Z[0] - A[0]), 0, (w, high, 0.05), storey, set=set_); m = p.mesh(None, inside)
        for q in (-w / 2, w / 2): m.box((q - 0.025, -0.025, -high / 2), (q + 0.025, 0.025, high / 2), mat, "z-")
        for zz in (-high / 2 + 0.08, 0.1, high / 2 - 0.03): m.box((-w / 2, -0.015, zz - 0.02), (w / 2, 0.015, zz + 0.02), mat, "x- x+")
        n = max(2, round(w / 0.16))
        for i in range(1, n): q = -w / 2 + w * i / n; [m.upright([(q - 0.006, -high / 2 + 0.08), (q + 0.006, -high / 2 + 0.08), (q + 0.006, high / 2 - 0.03), (q - 0.006, high / 2 - 0.03)], 0, mat, o) for o in (1, -1)]
cage("tank", TX - 3.1, SY + 0.25, TX + 3.1, SY + 3.8, tz, 2.3, "c")
s.lamp(SX - 3.4, SY + 3.0, land(SX - 3.4, SY + 3.0)); x, y = E(-3.2, 17.0); s.lamp(x, y, land(x, y)); s.lamp(-7.0, -3.4, land(-7.0, -3.4)); s.bench(-3.0, -4.4, land(-3.0, -4.4), math.pi)
def walllamp(f, name, c, z, candela=520):
    host = next(p for p in kit.panels if p.name.startswith(name) and p.kind == "wall" and abs((p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1] - c) <= p.props["size"][0] / 2); m = f.mesh(host); m.box((c - 0.09, 0, z), (c + 0.09, 0.14, z + 0.3), "paint#26282a@0.1", "y-"); m.box((c - 0.07, 0.02, z - 0.03), (c + 0.07, 0.12, z), "paint#fff0d0@0!0.8", "z+"); kit.light(f.point(c, 0.5, z - 0.2), "#ffd9a0", candela, 9, "walk")
FN = {f.name: f for f in sh.facades}
walllamp(FN["st0"], "st0.0", 8.2, G_ + 2.75); walllamp(FN["st0"], "st0.0", 0.6, G_ + 3.3); walllamp(FN["cb0"], "cb0.1", 3.0, A_ + 2.5) if "cb0" in FN else None
# Conduit, a hose tap, vents and a sign with the building's number on the street side.
f = FN["st0"]; m = f.mesh(next(p for p in kit.panels if p.name == "st0.0.3")); m.box((11.2, 0, G_ + 0.6), (12.4, 0.08, G_ + 1.3), "paint#77797a@0.4", "y-"); [m.box((11.24, 0.08, G_ + 0.66 + i * 0.09), (12.36, 0.1, G_ + 0.7 + i * 0.09), "paint#565859@0.4", "y- x- x+") for i in range(7)]; m.box((13.0, 0, G_ + 0.2), (13.05, 0.05, G_ + 3.6), "steel#8b8d8f@0.3", "y-")
f = FN["st1"]; m = f.mesh(next(p for p in kit.panels if p.name == "st1.1.4")); m.text(NAME, (20.1, 0, A_ + 2.7), 0.3, "paint#efeadd@0.05", 0.03, right=(-1, 0, 0), fit=4.6); m.text("RECEIVING  STATE STREET", (20.1, 0, A_ + 2.3), 0.13, "paint#efeadd@0.05", 0.03, right=(-1, 0, 0), fit=4.6)
x, y = E(-3.9, -4.6); s.totem(x, y, land(x, y), E.angle + math.pi, NAME, ("STOCKROOM 200", "LECTURE HALL 114"))

# ---- The roof: heads of the two stairs, the screened plant deck with its ducts and fans, white hatches along the edges.
GREYW, DUCT, PIPE = "corrugated#c9c7bf@0.35", "paint#dcdcd6@0.3", "paint#b98f5e@0.3"
def shed(name, F, x0, y0, x1, y1, lo, hi, st_, doorside, at, wall=BRICK, cap=RED):
    ring = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]
    for i in range(4):
        a, z = ring[i], ring[(i + 1) % 4]; g = Facade(kit, f"{name}{i}", F(*a), F(*z), 1, 1); n = g.length; cuts = [0, at - 1.0, at + 1.0, n] if i == doorside else ([0, n / 2, n] if n > 5 else [0, n])
        for j, (s0, s1) in enumerate(zip(cuts, cuts[1:])):
            dr = i == doorside and j == 1; op = (at - 0.62, lo, at + 0.62, lo + 2.2) if dr else None; p = g.panel(f"{name}{i}.{j}", s0, s1, lo, hi, "studBrick", 0.3, st_, opening=op); ar = Arch(at, 0.62, lo + 2.2, "flat") if dr else None
            g.mesh(p).pierced(s0, s1, lo, hi, 0, wall, ar, lo); g.mesh(p, True).pierced(s0, s1, lo, hi, -0.3, WALL, ar, lo, -1); g.mesh(p).sweep([(0, hi - 0.02), (0.05, hi - 0.02), (0.05, hi + 0.08), (-0.35, hi + 0.08)], s0, s1, WHITE, 1 if j == 0 else 0, 1 if j == len(cuts) - 2 else 0)
            if dr: g.mesh(p).reveal(ar, lo, -0.3, 0, FRAME); q = g.panel(f"{name}{i}.d", op[0], op[2], op[1], op[3], "metalDoor", 0.08, st_, kind="door", out=-0.12); lab.glaze(g.mesh(q), ar, lo, -0.12, 1, 1, FRAME, DARKGLASS, True, solid="paint#6d7173@0.3")
    c = [F(*q) for q in ring]; slab4(kit, b, f"{name}.top", c, hi, 0.25, "steelDeck", st_ + 1, cap, "paint#c9c6bd@0.15", WHITE, kind="roof", inside=False)
x0, y0, x1, y1 = west(D_, TOP); shed("head", O, x0 - 0.28, y0 - 0.28, x1 + 0.28, 8.4, TOP, 17.9, 6, 1, 1.4)
SCR = 17.45
def screen(name, F, ring, gaps, hi=SCR):
    """Louvred screens on steel posts, two and a half metres high. `gaps` maps an edge to the middles of its openings."""
    for i, (a, z) in enumerate(zip(ring, ring[1:] + ring[:1])):
        A, Z = F(*a), F(*z); g = Facade(kit, f"{name}{i}", A, Z); n = max(1, round(g.length / 3.4)); wd = g.length / n
        for j in range(n):
            s0, s1 = wd * j, wd * (j + 1)
            if any(s0 < q < s1 for q in gaps.get(i, ())): s0 += 1.5 if wd > 2.8 else wd
            if s1 - s0 < 0.4: continue
            p = g.panel(f"{name}{i}.{j}", s0, s1, TOP, hi, "metalSheet", 0.14, 5, kind="parapet"); m = g.mesh(p)
            for y, o in ((0, 1), (-0.14, -1)): m.upright([(s0, TOP + 0.12), (s1, TOP + 0.12), (s1, hi), (s0, hi)], y, GREYW, o)
            for q in (s0, s1): m.box((q - 0.05, -0.2, TOP), (q + 0.05, 0.05, hi + 0.04), "paint#e2e0d8@0.3", "z-")
            m.box((s0, -0.17, hi), (s1, 0.03, hi + 0.06), WHITE, "x- x+")
SC1 = [(5.0, 7.0), (5.0, 26.2), (26.6, 26.2), (26.6, 7.0)]
screen("scr", E, SC1, {0: (4.0,), 1: (10.0,), 3: (13.0,)}); screen("scs", O, [(-8.4, 1.6), (-8.4, 8.2), (-1.2, 8.2), (-1.2, 1.6)], {1: (3.4,)}, 16.9); screen("scw", O, [(-29.6, 1.4), (-29.6, 7.8), (-18.4, 7.8), (-18.4, 1.4)], {2: (2.0,)}, 16.9)
def unit(name, F, u, v, w, d, hh, turn=0.0, kind=0):
    p = kit.panel(name, "parapet", "metalSheet", (*F(u, v), TOP + hh / 2), F.angle + turn, 0, (w, hh, d), 5); m = p.mesh((*F(u, v), TOP)); m.box((-w / 2, -d / 2, 0.2), (w / 2, d / 2, hh), "paint#cfd0ca@0.35", "z-"); m.box((-w / 2 + 0.1, -d / 2 + 0.1, 0), (w / 2 - 0.1, d / 2 - 0.1, 0.2), "paint#5d6062@0.3", "z- z+"); n = max(2, round(w / 1.1))
    for i in range(n):
        x = -w / 2 + w * (i + 0.5) / n
        for o in (1, -1):
            m.box((x - w / n * 0.42, o * d / 2, 0.45), (x + w / n * 0.42, o * (d / 2 + 0.03), hh - 0.3), "paint#b4b6b1@0.3" if (i + (o > 0)) % 3 else "paint#7f8482@0.4", "y-" if o > 0 else "y+")
            if (i + (o > 0)) % 3 == 0: [m.box((x - w / n * 0.4, o * (d / 2 + 0.03), 0.55 + q * 0.2), (x + w / n * 0.4, o * (d / 2 + 0.07), 0.62 + q * 0.2), "paint#8f9391@0.4", "x- x+") for q in range(int((hh - 0.9) / 0.2))]
    if kind: [m.lathe([(0.52, hh), (0.52, hh + 0.3), (0.42, hh + 0.3), (0.42, hh + 0.12), (0, hh + 0.12)], (x, 0, 0), "paint#5f6365@0.3", 14) for x in [-w / 2 + w * (i + 0.5) / round(w / 1.5) for i in range(round(w / 1.5))]]
    return m
unit("ahu0", E, 10.4, 10.4, 7.0, 2.4, 2.3); unit("ahu1", E, 20.0, 10.4, 6.4, 2.4, 2.3); unit("ahu2", E, 9.4, 22.8, 5.0, 2.4, 2.5, 0, 1); unit("ahu3", E, 21.4, 22.6, 6.0, 2.6, 2.0, 0, 1); unit("ahu4", O, -4.8, 4.6, 3.4, 2.2, 1.5, 0, 1); unit("ahu5", O, -26.0, 4.4, 3.6, 2.2, 1.6, 0, 1); unit("ahu6", O, -21.6, 4.4, 2.6, 2.2, 1.5)
def duct(name, F, pts, w=0.8, hh=0.7, mat=DUCT, z0=None):
    """Square white duct on legs, joint by joint."""
    for i, (a, c) in enumerate(zip(pts, pts[1:])):
        A, C = F(*a[:2], a[2]), F(*c[:2], c[2]); l = math.dist(A, C)
        if abs(a[2] - c[2]) > 0.1: continue
        p = kit.panel(f"{name}.{i}", "parapet", "metalSheet", ((A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (TOP + a[2] + hh) / 2), math.atan2(C[1] - A[1], C[0] - A[0]), 0, (l + w, a[2] + hh - TOP, w), 5); m = p.mesh(((A[0] + C[0]) / 2, (A[1] + C[1]) / 2, a[2])); m.box((-l / 2 - w / 2, -w / 2, 0), (l / 2 + w / 2, w / 2, hh), mat)
        for j in range(1, max(1, round(l / 1.3)) + 1): x = -l / 2 + l * j / (round(l / 1.3) + 1); m.box((x - 0.025, -w / 2 - 0.03, -0.03), (x + 0.025, w / 2 + 0.03, hh + 0.03), "paint#c3c4be@0.3")
        for x in (-l / 2 + 0.1, l / 2 - 0.1): [m.box((x - 0.03, y - 0.03, TOP - a[2]), (x + 0.03, y + 0.03, 0), "paint#6b6e70@0.3", "z- z+") for y in (-w / 2 + 0.05, w / 2 - 0.05)]
Z1 = TOP + 0.9
duct("duct.a", E, [(14.0, 10.4, Z1), (16.6, 10.4, Z1)]); duct("duct.b", E, [(10.4, 12.4, Z1), (10.4, 17.2, Z1), (6.6, 17.2, Z1)]); duct("duct.c", E, [(20.0, 12.4, Z1), (20.0, 16.8, Z1), (24.8, 16.8, Z1)]); duct("duct.d", E, [(12.6, 22.6, Z1), (17.6, 22.6, Z1)]); duct("duct.e", E, [(15.4, 13.2, Z1 + 0.1), (15.4, 19.8, Z1 + 0.1)], 1.0, 0.9)
for i, (u, w) in enumerate(((7.4, 14.4), (13.0, 14.6), (18.0, 19.6), (23.0, 19.2))):  # pipes in tan lagging on sleepers
    A, C = E(u, w), E(u + (4.2 if i % 2 else 3.2), w); l = math.dist(A, C); p = kit.panel(f"pipes.{i}", "parapet", "steelColumn", ((A[0] + C[0]) / 2, (A[1] + C[1]) / 2, TOP + 0.3), E.angle, 0, (l, 0.6, 0.9), 5); m = p.mesh(((A[0] + C[0]) / 2, (A[1] + C[1]) / 2, TOP)); [m.tube((-l / 2, y, 0.42), (l / 2, y, 0.42), r, c_, 8) for y, r, c_ in ((-0.3, 0.11, PIPE), (0.0, 0.11, PIPE), (0.3, 0.07, "paint#5f7f8f@0.3"))]; [m.box((x - 0.08, -0.45, 0), (x + 0.08, 0.45, 0.3), "lumber#7d6a50@0.4", "z-") for x in (-l / 2 + 0.4, l / 2 - 0.4)]
for i, (u, v) in enumerate([(6.6 + 2.5 * (i % 4), 20.0) for i in range(4)] + [(17.4 + 2.4 * i, 13.6) for i in range(4)] + [(24.9, 20.6), (24.9, 24.0)]):  # the fans of the fume hoods, one tall stack each
    p = kit.panel(f"fan.{i}", "column", "metalSheet", (*E(u, v), TOP + 1.9), E.angle, 0, (0.8, 3.8, 0.8), 6); m = p.mesh((*E(u, v), TOP)); top_ = 3.72 + (i % 3) * 0.07; m.box((-0.4, -0.4, 0), (0.4, 0.4, 0.25), "paint#8b8e8c@0.4", "z-"); m.lathe([(0.36, 0.25), (0.46, 0.5), (0.46, 0.95), (0.24, 1.25), (0.2, top_ - 0.4), (0.27, top_ - 0.3), (0.27, top_)], (0, 0, 0), "paint#d8d9d3@0.3", 12); m.face([(0.2 * math.cos(a), 0.2 * math.sin(a), top_ - 0.05) for a in [k * math.pi / 5 for k in range(10)]], "paint#33363a@0.2", (0, 0, 1)); m.box((0.3, -0.18, 0.4), (0.62, 0.18, 0.8), "paint#6f7577@0.3")
for i, (F, u, v) in enumerate(((E, 3.0, 2.6), (E, 13.5, 2.6), (E, 24.0, 2.6), (E, 28.8, 12.0), (E, 28.8, 21.4), (E, 2.2, 14.0), (E, 2.2, 24.0), (O, 9.0, 14.0), (O, -1.0, 14.0), (O, -11.0, 14.0), (O, -21.0, 14.0), (O, -31.0, 4.0))):  # smoke hatches
    p = kit.panel(f"hatch.{i}", "parapet", "metalSheet", (*F(u, v), TOP + 0.3), F.angle, 0, (1.3, 0.6, 1.3), 5); m = p.mesh(None); m.box((-0.65, -0.65, -0.3), (0.65, 0.65, 0.18), "paint#e3e2dc@0.3", "z-"); m.box((-0.7, -0.7, 0.18), (0.7, 0.7, 0.28), "paint#eeeeea@0.2", "z-"); m.box((-0.12, 0.65, 0.0), (0.12, 0.72, 0.12), "steel#8b8d8f@0.2", "y-")
for i, (F, u, v) in enumerate(((E, 9.0, 4.4), (E, 19.4, 4.4), (E, 28.4, 6.6), (O, 4.0, 12.4), (O, -16.0, 12.4), (O, -7.0, 11.0))): p = kit.panel(f"vent.{i}", "column", "steelColumn", (*F(u, v), TOP + 0.45), 0, 0, (0.24, 0.9, 0.24), 6); p.mesh(None).lathe([(0.09, -0.45), (0.09, 0.3), (0.16, 0.32), (0.13, 0.45), (0.0, 0.45)], (0, 0, 0), "steel#9b9ea0@0.3", 9)
for u, v in ((4.0, 5.0), (27.6, 17.0)): kit.light((*E(u, v), TOP + 2.2), "#dfe8ff", 500, 9, "roof")
kit.light((-10.6, 9.6, TOP + 2.0), "#dfe8ff", 500, 9, "roof")

x, y = Q[6]; n1, n2 = E.way(1, 0), (0, 1); c3 = [(x, y), (x + n1[0] * 2.4, y + n1[1] * 2.4), (x + 1.9, y + 3.0), (x, y + 2.4)]; slab4(kit, b, s.name("bed"), c3, land(x + 1.0, y + 1.4) + 0.05, 0.8, "slab", 0, MULCH, None, WALK, inside=False)
