# Sterry Hall from outside: the long brick stair under its dark canopy, stoops, stains below the sills, roofs with skylights, the far model.
P_ = lab.Frame(WX0, DOORY, math.pi / 2)  # +v is out of the lobby doors, over the lawn
exec(compile((HALLS / "portico.py").read_text(), "portico.py", "exec"))
PZ = L[1]; s.pad(WX0 - 1.95, DOORY - 3.25, WX0 - 0.02, DOORY + 3.25, PZ, 4.4, ROUGH, BRICK, cut=9)
VF, gz, zl = grandstair(10, 10, 5.4, ROUGH, BRICK, "concrete#b7b1a3@0.35", run=0.3, build="brick", top=1.9, rest=1.3)
CZ, CL, CV = L[1] + 3.02, 9.1, 3.75; legs = {}  # the canopy: how high, how long, half how wide
for i, v in enumerate((2.6, 5.7, 8.6)):
    for o in (-1, 1):
        c = P_(o * 3.45, v); g = land(*c) - 0.3; p = kit.panel(f"leg.{i}.{(o + 1) // 2}", "column", "steelColumn", (*c, (g + CZ - 0.3) / 2), P_.angle, 0, (0.18, CZ - 0.3 - g, 0.18), 0); t = (CZ - 0.3 - g) / 2; p.mesh(None).box((-0.09, -0.09, -t), (0.09, 0.09, t), DARKC, "z- z+"); p.mesh(None).box((-0.16, -0.16, -t), (0.16, 0.16, -t + 0.34), CREAM, "z-"); legs[i, o] = p.name
def canopy():
    for i, (v0, v1) in enumerate(((0.02, 4.15), (4.15, 7.15), (7.15, CL))):
        a, e = P_(-CV, v0), P_(CV, v1); x0, x1, y0, y1 = min(a[0], e[0]), max(a[0], e[0]), min(a[1], e[1]), max(a[1], e[1])
        p = kit.slab(f"canopy.{i}", x0, y0, x1, y1, CZ, 0.3, "slab", 2, "membrane#4a4644@0.5", DARKC, kind="roof", edge=DARKC, inside=False, supports=f"{legs[i, -1]},{legs[i, 1]}"); m = p.mesh((0, 0, 0))
        for o in (-1, 1): P_.box(m, (o * CV - 0.05, v0, CZ - 0.42), (o * CV + 0.05, v1, CZ + 0.1), DARKC)  # a deep edge all round
        if i == 2: P_.box(m, (-CV, CL - 0.05, CZ - 0.42), (CV, CL + 0.05, CZ + 0.1), DARKC); m.text("STERRY HALL", P_(0, CL + 0.052, CZ - 0.31), 0.27, "paint#d9d3c2@0.1", 0.02, right=P_.way(-1, 0), fit=5.0)
        for u in (-1.8, 1.8): c = P_(u, (v0 + v1) / 2); P_.box(m, (u - 0.5, (v0 + v1) / 2 - 0.09, CZ - 0.33), (u + 0.5, (v0 + v1) / 2 + 0.09, CZ - 0.3), "paint#fff0cf@0!1.0", "z+"); kit.light((*c, CZ - 0.55), "#ffe2b4", 380, 8, "walk")
        ROOFS.append(("canopy", E, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], CZ, p))
canopy()

def out(f, at_): p = f.point(at_); return lab.Frame(p[0], p[1], f.yaw)
STOOPS = [("wt3", CW - WP0, 0), ("et3", CE - EP0, 0), ("wb3", WP1 - CW, 1), ("eb3", EP1 - CE, 1), ("bt", 7.5, 1), ("bb", EX0, 1)]
def hood(g, k, q): c = g(0, 0.62); kit.slab(s.name("hood"), c[0] - 1.4, c[1] - 1.4, c[0] + 1.4, c[1] + 1.4, L[k] + 2.62, 0.14, "slab", k + 1, "membrane#4a4644@0.5", DARKC, outline=[g(-1.4, 0.02), g(1.4, 0.02), g(1.4, 1.25), g(-1.4, 1.25)], edge=DARKC, inside=False, supports=q, kind="roof"); doorlamp(g, L[k] + 1.95)
def behind(name, k, g): return min((p for p in kit.panels if p.name.startswith(f"{name}.{k}.") and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], (g.x, g.y))).name
for nm, a, k in STOOPS: g = out(WALLS[nm], a); stoop(g, 0, 0.02, L[k], over=ROUGH, side=BRICK); hood(g, k, behind(nm, k, g))
for c, w_, k, S, u0, w, Dp, sd, num in [q for q in UNITS if q[0] == "D" and q[2] == 1]: g = lab.Frame(*S(u0 + w / 2, Dp + OUT), S.angle); stoop(S, u0 + w / 2, Dp + OUT + 0.02, L[k], over=ROUGH, side=BRICK); hood(g, k, behind("ee", k, g)); EASTDOOR = g

# ---- What the rain has done to the render: grey tongues below the ends of the sills, a dark foot, downpipes.
STAIN = ("stucco#8d8975@0.55", "stucco#969280@0.55")
def stains():
    q = random.Random(11)
    for name, f in WALLS.items():
        for p in kit.panels:
            o = p.props.get("opening")
            if p.kind != "wall" or not o or p.name.split(".")[0] != name or q.random() < 0.45: continue
            hh = p.props["size"][1] / 2; at_ = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; sill = p.center[2] + o[1] - 0.14; foot = p.center[2] - hh
            if sill - foot < 0.4: continue
            for x in (o[0] - 0.06, o[2] + 0.06): l = min(sill - foot, q.uniform(0.3, 0.7)); f.mesh(p).upright([(at_ + x - 0.09, sill), (at_ + x + 0.09, sill), (at_ + x + 0.02, sill - l), (at_ + x - 0.04, sill - l)], 0.004, STAIN[q.random() < 0.5])
stains()
for nm, spots_ in (("ww", (0.5, 22.6, 43.6, 64.2)), ("ee", (0.5, 21.6, 42.6, 64.2)), ("wc1", (0.5, 22.1)), ("ec1", (0.6, 22.1)), ("wc2", (0.5, 22.0)), ("ec2", (0.5, 22.0))):
    for a in spots_: spout(WALLS[nm], a, -2.2, TOP - 0.05)
for a in (1.0, 14.1): spout(WALLS["bt"], a, -0.4, L[3] - 0.05); spout(WALLS["bb"], a, -0.4, L[3] - 0.05)
for i in range(4): grille(WALLS["ee"], 15.6 + 3.5 * i, L[0] + 0.45, 0.45, 0.35)

# ---- Beds, a sign, lamps, benches, bicycles.
MULCH = "canvas#6d5a45@0.6"
for a, z in (((-20.35, -20.0), (-20.35, -5.0)), ((-20.35, 9.6), (-20.35, 28.0)), ((2.4, 10.15), (6.4, 10.15)), ((-10.7, -34.4), (-12.35, -34.4)), ((-15.2, -34.4), (-16.8, -34.4)), ((16.7, -34.45), (15.15, -34.45)), ((12.3, -34.45), (10.7, -34.45))): beds(a, z, 1.2, 1, 3.6)
c = P_(6.2, 9.8); s.totem(*c, land(*c), P_.angle, "STERRY HALL", ("CLOSED TO JAN 8",))
for x, y in (P_(-4.9, 11.4), P_(4.9, 11.4), (-22.6, -24.0), (0.0, 24.0), (0.0, -24.0), (22.8, 6.6), (0.0, 39.5)): s.lamp(x, y, land(x, y), 1, 0, 0.0, 0.0, "walk")
for x, y, t in ((-4.4, 16.5, math.pi / 2), (4.4, 16.5, -math.pi / 2), (-4.4, -17.0, math.pi / 2), (4.4, -17.0, -math.pi / 2), (*P_(-6.6, 10.4), P_.angle)): s.bench(x, y, land(x, y), t)
for x, y in ((-4.4, 18.6), (4.4, -15.0), P_(5.2, 9.4)): s.bin(x, y, land(x, y))
for i, y in enumerate((-21.0, -20.2, -19.4, -18.5)): bike((5.9, y), 0.05 * i, ("paint#2f5d78@0.15", "paint#c9b37a@0.15", "paint#7a3140@0.15", "paint#4f7a55@0.15")[i], land(5.9, y) + 0.02, 0, lean=0.05)
hoop = kit.panel("bikerack", "rail", "railing", (5.9, -19.8, land(5.9, -19.8) + 0.4), math.pi / 2, 0, (4.6, 0.8, 0.1), 0); m = hoop.mesh((5.9, -19.8, land(5.9, -19.8)), False)
for i in range(4): x = -2.2 + i * 1.25; pts = [(x, 0, -0.1), (x, 0, 0.65), (x + 0.1, 0, 0.78), (x + 0.5, 0, 0.78), (x + 0.6, 0, 0.65), (x + 0.6, 0, -0.1)]; [m.tube(a, e, 0.025, "steel#8d9092@0.2", 5, caps=False) for a, e in zip(pts, pts[1:])]
import heraldry  # noqa: E402
c = P_(1.5, VF + 3.4); heraldry.sandbags(s, *c, land(*c) - 0.12, P_.angle, 2.4, 4)
for i, o in enumerate((-1, 1)): heraldry.hang(kit, f"i.colours.{i}", (*P_(o * 3.45, 8.75), CZ - 0.4), 0.9, 2.6, P_.angle, legs[2, o], 0, "occupied", i)

# ---- The roofs. Those of the wings lie flat behind their parapets, the one of the block three metres lower, with domes over the coffers.
def skylight(x, y, z, st, w=1.25):
    """A milky dome on a kerb."""
    p = kit.panel(s.name("sky"), "parapet", "metalSheet", (x, y, z + 0.27), 0, 0, (w, 0.54, w), st); m = p.mesh(None); t = w / 2; m.box((-t, -t, -0.27), (t, t, 0.0), "steel#9b9c98@0.3", "z-"); n = 4; r = lambda j: (t - 0.05) * math.cos(j * math.pi / 2 / n) ** 0.6 if j < n else 0.0; hz = lambda j: 0.27 * math.sin(j * math.pi / 2 / n)
    for j in range(n):
        a, e = r(j), r(j + 1); q0, q1 = [(-a, -a), (a, -a), (a, a), (-a, a)], [(-e, -e), (e, -e), (e, e), (-e, e)]
        for i in range(4): u = (i + 1) % 4; mid = ((q0[i][0] + q0[u][0]) / 2, (q0[i][1] + q0[u][1]) / 2); pts = [(*q0[i], hz(j)), (*q0[u], hz(j)), (*q1[u], hz(j + 1)), (*q1[i], hz(j + 1))]; m.face(pts if e > 0.01 else pts[:3], "paint#dfe3df@0.05", (mid[0], mid[1], 0.5))
def roofs():
    for ring in (RW, RE): laps(ring, TOP)
    laps(RB, MID_ROOF)
    for x, y in ((-19.2, -20), (-8.4, 4), (-19.2, 24), (8.3, 22), (19.2, -4), (19.2, 20), (8.3, -26)): r_drain(x, y, TOP)
    for x, y in ((-6.8, 9.0), (6.7, -9.0)): r_drain(x, y, MID_ROOF)
    for x in (-2.35, 2.35):
        for y in (-5.4, -1.8, 1.8, 5.4): skylight(x, y, MID_ROOF, 3)
    for x, ys in ((CW, (-26.0, -14.0, 8.0, 20.0)), (CE, (-24.0, 8.0, 18.0, 27.0))): [skylight(x, y, TOP, 4) for y in ys]
    q = random.Random(4)
    for i in range(14): x, y = (q.uniform(-18.5, -9), q.uniform(-30, 30)) if i % 2 else (q.uniform(9, 18.5), q.uniform(-1, 30)); r_blot(x, y, q.uniform(1.4, 2.8), TOP, ("damp", "dust", "damp")[i % 3], 0.004, 12, q.uniform(0.5, 0.7), q.uniform(0, 1.3))
    for x, y, r in ((-5.6, -5.0, 1.5), (0.2, 7.6, 1.6), (5.6, 3.0, 1.3)): r_blot(x, y, r, MID_ROOF, "damp", 0.004, 12, 0.6, 0.4)
    for i, (x, y, w, d) in enumerate(((-16.6, -8.0, 2.4, 1.1), (-10.4, 14.0, 1.3, 1.6), (17.0, 12.0, 1.8, 1.0), (10.6, 24.4, 1.2, 2.2), (16.4, -18.0, 1.5, 1.5))): patch(x, y, TOP, w, d, i)
    duct([(-17.2, -18.0), (-17.2, -4.0), (-11.0, -3.8)], TOP, 2); duct([(17.4, 4.0), (17.4, 14.6), (11.4, 14.8)], TOP, 2); plant(-10.0, -3.8, TOP, 4, 2.4, 1.5); plant(-16.8, 13.0, TOP, 4, 2.0, 1.3); plant(10.2, 14.6, TOP, 4, 2.4, 1.5); plant(17.0, -9.0, TOP, 4, 2.0, 1.3)
    r_line([(-19.4, -31.0), (-19.4, 31.4)], TOP); r_line([(19.4, 31.4), (19.4, -31.0)], TOP); r_line([(-6.9, -9.0), (6.8, -9.1)], MID_ROOF); r_pads([(12.6, -3.9), (15.4, 0.0), (15.0, 6.0)], TOP); r_pads([(-6.6, 5.2), (-0.2, 0.0), (6.6, 1.75)], MID_ROOF)
    for x, y in ((-16.0, 26.0), (-10.6, -20.0), (-17.0, 4.0), (11.0, 3.0), (17.6, 24.0), (16.6, -26.0)): cowl(x, y, TOP, 0.12)
    for i in range(60): x, y = (q.uniform(-19, -8.5), q.uniform(-31, 31)) if i % 2 else (q.uniform(13, 19), q.uniform(-31, 31)); leaves(x, y, x, y, 1, TOP, roofmesh(x, y, TOP))
    for i in range(26): x, y = q.uniform(-7, 7), q.uniform(-9, 9); leaves(x, y, x, y, 1, MID_ROOF, roofmesh(x, y, MID_ROOF))
roofs()
def roofstair():
    """An iron stair along the wall of the west wing, from the roof of the block over the parapet to the roof of the wing."""
    x, y0, y1, zt = WX1 + 0.7, -8.75, -3.55, TOP + PAR + 0.06; IRONW = "steel#5a5650@0.45"; q = kit.slab("st.roof.land", x - 0.68, y1, x + 0.62, y1 + 1.3, zt, 0.12, "steelDeck", 4, IRONW, IRONW, edge=IRONW, inside=False, supports="st.roof.p0,st.roof.p1")
    for i, y in enumerate((y1 + 0.1, y1 + 1.2)): z0 = MID_ROOF; p = kit.panel(f"st.roof.p{i}", "column", "steelColumn", (x + 0.52, y, (z0 + zt - 0.12) / 2), 0, 0, (0.1, zt - 0.12 - z0, 0.1), 3, supports=min(LIDS, key=lambda l: math.dist(l.center[:2], (x + 0.52, y))).name); t = (zt - 0.12 - z0) / 2; p.mesh(None).box((-0.05, -0.05, -t), (0.05, 0.05, t), IRONW, "z- z+")
    p = b.stairs("st.roof.a", (x, y0, MID_ROOF), (x, y1, zt), 1.2, 3, IRONW, IRONW, under=IRONW, open_sides=(-1,), rail=lab.RAILS, build="steelDeck", supports=q.name); p.meshes = {(a, False, t): m for (a, _, t), m in p.meshes.items()}
    r = kit.panel("st.roof.r", "rail", "railing", (x + 0.6, y1 + 0.65, zt + 0.5), math.pi / 2, 0, (1.3, 1.0, 0.05), 4, supports=q.name); m = r.mesh(None); [m.tube((-0.65, 0, z), (0.65, 0, z), 0.02, IRONW, 5, caps=False) for z in (0.0, 0.48)]; [m.tube((u, 0, -0.5), (u, 0, 0.48), 0.02, IRONW, 5, caps=False) for u in (-0.63, 0.63)]
    p = kit.slab("st.roof.step", WX1 - 0.95, y1 + 0.1, WX1 - 0.36, y1 + 1.2, TOP + 0.3, 0.3, "steelDeck", 4, IRONW, None, edge=IRONW, inside=False)
roofstair()


def far(m):
    """The hall from more than 300 m."""
    side = farwalls(m, -2.8, TAN)
    for ring, z in ((RW, TOP), (RE, TOP), (RB, MID_ROOF)):
        for q in cut(ring, 80): m.face([(*v, z + 0.05) for v in q], RED, (0, 0, 1))
    x0, y0, x1, y1 = HOUSE; c = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]; [side(a, z, TOP, TOP + 2.55, TAN) for a, z in zip(c, c[1:] + c[:1])]; m.face([(*q, TOP + 2.55) for q in c], RED, (0, 0, 1))
    a, e = P_(-CV, 0), P_(CV, CL); c = [(a[0], a[1]), (e[0], a[1]), (e[0], e[1]), (a[0], e[1])]; m.face([(*q, CZ) for q in c], DARKC, (0, 0, 1)); m.face([(*q, CZ - 0.42) for q in c], DARKC, (0, 0, -1))
    for u, v, w, d in ((e[0], a[1], e[0], e[1]), (e[0], a[1], a[0], a[1]), (e[0], e[1], a[0], e[1])): m.quad((u, v, CZ - 0.42), (w, d, CZ - 0.42), (w, d, CZ), (u, v, CZ), DARKC, (-1, 0, 0) if u == w else (0, -1 if v == a[1] else 1, 0))
    a, z, c, d = P_(-2.7, VF), P_(2.7, VF), P_(2.7, 1), P_(-2.7, 1); m.quad((*a, gz), (*z, gz), (*c, PZ), (*d, PZ), BRICK, (*P_.way(0, 1)[:2], 1))
kit.sheets.clear(); kit.far.append(far)
