# Butler Hall from outside: portico, brick stair, stoops, beds, roof, lamps, the far model.
P_ = lab.Frame((B3[0] + B2[0]) / 2, (B3[1] + B2[1]) / 2, math.atan2(B3[1] - B2[1], B3[0] - B2[0]))  # +v is out of the lobby doors
if inv(P_, (-29, 39))[1] < 0: P_ = lab.Frame(P_.x, P_.y, P_.angle + math.pi)
exec(compile((HALLS / "portico.py").read_text(), "portico.py", "exec"))
edges([n_ for n_ in WALLS if n_ != "bd"], CREAM)
portico(0, ("BUTLER", "HALL"), "granite#cfc7b4@0.25", BRICK)
VF, gz, zl = grandstair(6, 6, 5.2, ROUGH, BRICK, "concrete#cbbfa6@0.35", run=0.34, build="brick")
def out(f, at_): p = f.point(at_); return lab.Frame(p[0], p[1], f.yaw)
STOOPS = [("ee", MIDE, 0), ("ce", 2.9, 0), ("cs", 7.6, 0), ("ss", MIDS, 0)]; DOORB = [q for q in UNITS if q[0] == "D"]
for nm, a, k in STOOPS:
    stoop(out(WALLS[nm], a), 0, 0.02, L[k], over=ROUGH, side=BRICK); g = out(WALLS[nm], a); q = min((p for p in kit.panels if p.name.startswith(f"{nm}.{k}.") and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], (g.x, g.y)))
    c = g(0, 0.62); kit.slab(s.name("hood"), c[0] - 1.4, c[1] - 0.6, c[0] + 1.4, c[1] + 0.6, L[k] + 2.55, 0.14, "slab", k + 1, "concrete#bdb5a3@0.45", CREAM, outline=[g(-1.4, 0.02), g(1.4, 0.02), g(1.4, 1.25), g(-1.4, 1.25)], edge=CREAM, inside=False, supports=q.name, kind="roof"); doorlamp(g, L[k] + 1.95)
for c, w_, k, S, u0, w, Dp, sd, num in DOORB: stoop(S, u0 + w / 2, Dp + OUT + 0.02, L[k], over=ROUGH, side=BRICK); doorlamp(lab.Frame(*S(u0 + w / 2, Dp + OUT), S.angle), L[k] + 1.95)

# ---- Beds, downpipes, vents.
MULCH = "canvas#6d5a45@0.6"
for a, z in (((-30.03, 6.0), (-30.03, 18.6)), ((-8.4, 41.62), (8.0, 41.62)), ((20.0, 27.4), (6.0, 27.4))): beds(a, z, 1.2, 1, 3.6)
for nm, spots_ in (("sw", (0.6, 21.0, 42.0, 61.4)), ("se", (0.6, 20.8, 41.8)), ("en", (0.6, 23.0, 44.6)), ("es", (0.6, 20.6, 41.8)), ("bw", (0.5,)), ("bn", (11.9,))):
    for a in spots_: spout(WALLS[nm], a, -1.2, TOP - 0.05)
for i in range(4): grille(WALLS["se"], 41.0 + 2.6 * i, L[0] + 0.5, 0.45, 0.35)
# ---- The corner before the stair.
c = P_(6.6, 7.6); s.totem(*c, land(*c), P_.angle, "BUTLER HALL", ("HOUSING AND RESIDENCE LIFE", "BREAK CLOSING DECEMBER 18"))
for x, y in (P_(-4.8, 10.4), P_(4.9, 11.0), (-3.2, 15.4), (38.6, 38.0), (-12.8, -8.0), (-33.0, -20.0), (-26.6, -44.6), (18.0, 25.0)): s.lamp(x, y, land(x, y), 1, 0, 0.0, 0.0, "walk")
c = P_(-6.4, 7.0); s.bench(*c, land(*c), P_.angle + 0.3); c = P_(-8.0, 6.4); s.bin(*c, land(*c)); c = (-4.6, 21.0); s.bench(*c, land(*c), math.pi / 2); c = (-4.4, 19.0); s.bin(*c, land(*c)); c = (-10.0, 16.2); s.bench(*c, land(*c), 0.0)
for i, y in enumerate((8.4, 9.2, 10.1)): bike((-15.2, y), 0.06 * i, ("paint#2f5d78@0.15", "paint#c9b37a@0.15", "paint#7a3140@0.15")[i], land(-15.2, y) + 0.02, 0, lean=0.05)
hoop = kit.panel("bikerack", "rail", "railing", (-15.1, 9.4, land(-15.1, 9.4) + 0.4), math.pi / 2, 0, (3.8, 0.8, 0.1), 0); m = hoop.mesh((-15.1, 9.4, land(-15.1, 9.4)), False)
for i in range(3): x = -1.8 + i * 1.4; pts = [(x, 0, -0.1), (x, 0, 0.65), (x + 0.1, 0, 0.78), (x + 0.5, 0, 0.78), (x + 0.6, 0, 0.65), (x + 0.6, 0, -0.1)]; [m.tube(a, e, 0.025, "steel#8d9092@0.2", 5, caps=False) for a, e in zip(pts, pts[1:])]
import heraldry  # noqa: E402
for o in (-1, 1): c = P_(o * 2.9, VF + 1.1); heraldry.standard(kit, s, (*c, land(*c)), 4.2, "occupied", ground=True)
c = P_(1.4, VF + 3.6); heraldry.sandbags(s, *c, land(*c) - 0.12, P_.angle, 3.0, 4)
for i, u in enumerate((-FW, FW)): heraldry.hang(kit, f"i.colours.{i}", (*P_(u, FD + 0.12), L[2] + 1.4), 1.05, 3.6, P_.angle, fins[i * 2, 1], 1, "occupied", i)
fl = kit.panel("i.queue", "rail", "railing", (*P_(-1.36, 3.1), L[0] + 2.5), P_.angle, 0, (2.0, 0.5, 0.05), 0, set="occupied", supports=f"{fins[0, 0]},{fins[1, 0]}", surface="cloth", health=40); m = fl.mesh(None)  # the notice over the way in
for o in (1, -1): m.upright([(-1.0, -0.25), (1.0, -0.25), (1.0, 0.25), (-1.0, 0.25)], 0.02 * o, "canvas#e6dcc2@0.2", o); m.text("BARBER", (0, 0.024 * o, -0.06), 0.24, "paint#7d2430@0.1", 0.003, right=(-o, 0, 0), fit=1.5); m.text("FORM ONE LINE", (0, 0.024 * o, -0.19), 0.08, "paint#26221e@0.1", 0.003, right=(-o, 0, 0), fit=1.5)

# ---- The flat roof.
laps(FLAT, TOP); [r_drain(x, y, TOP) for x, y in ((-24.2, 21.2), (-10.0, 35.8), (-14.8, 18.6), (-23.6, 31.4))]
for x, y, r, kd, f_, t in ((-19.0, 24.0, 2.4, "damp", 0.5, 0.3), (-14.0, 31.0, 2.8, "dust", 0.7, 0.8), (-20.6, 33.0, 1.8, "damp", 0.6, 1.2), (-12.0, 25.0, 1.7, "damp", 0.5, 0.0)): r_blot(x, y, r, TOP, kd, 0.004, 12, f_, t)
for i, (x, y, w, d) in enumerate(((-22.6, 27.4, 1.8, 1.1), (-13.0, 34.2, 1.2, 1.2), (-17.6, 20.8, 2.2, 0.9))): patch(x, y, TOP, w, d, i)
duct([(-22.0, 22.0), (-22.0, 30.6), (-17.6, 30.8)], TOP, 2); plant(-15.6, 30.8, TOP, 3, 2.4, 1.5); plant(-19.0, 26.6, TOP, 3, 1.6, 1.2, 1.1); r_line([(-24.6, 21.2), (-24.6, 32.4), (-21.2, 36.1), (-9.8, 36.2)], TOP); r_pads([(-11.0, 22.4), (-13.0, 25.6), (-14.8, 29.2)], TOP)
for x, y in ((-20.4, 34.4), (-11.4, 28.0), (-16.6, 23.4)): cowl(x, y, TOP, 0.12)
for i in range(40): x, y = rr.uniform(-24.4, -9.6), rr.uniform(21, 36); leaves(x, y, x, y, 1, TOP, roofmesh(x, y, TOP))
bm = min((p for p in kit.panels if p.name.startswith("pad")), key=lambda p: math.dist(p.center[:2], P_(0, 1.85))); [leaves(P_(u, 1.6)[0] - 0.5, P_(u, 1.6)[1] - 0.5, P_(u, 1.6)[0] + 0.5, P_(u, 1.6)[1] + 0.5, 12, PZ, bm.mesh((0, 0, 0))) for u in (-2.2, 2.2, -0.3)]


def far(m):
    """The hall from more than 300 m."""
    side = farwalls(m, -1.8, TAN)
    fargable(m, lab.Frame(CX, S1[1], math.pi / 2), S6[1] - S1[1], MIDS, TOP, RIDGE, TAN); fargable(m, lab.Frame(B1[0], CY, 0), E2[0] - B1[0], MIDE, TOP, RIDGE, TAN)
    for q in cut(FLAT, 80): m.face([(*v, TOP + 0.05) for v in q], RED, (0, 0, 1))
    x0, y0, x1, y1 = HOUSE; c = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]; [side(a, z, TOP, TOP + 2.7, TAN) for a, z in zip(c, c[1:] + c[:1])]; m.face([(*q, TOP + 2.7) for q in c], RED, (0, 0, 1))
    for u in (-FW, 0, FW): a, z = P_(u, 0), P_(u, FD); [m.quad((*p, -1.2), (*q, -1.2), (*q, TOP + 0.7), (*p, TOP + 0.7), CREAM, P_.way(o, 0)) for p, q, o in ((a, z, 1), (z, a, -1))]
    a, z = P_(-FW, 2.7), P_(FW, 2.7); m.quad((*a, L[1]), (*z, L[1]), (*z, TOP), (*a, TOP), ORANGE, P_.way(0, 1)); a, z = P_(-2.6, VF), P_(2.6, VF); c, d = P_(2.6, 1), P_(-2.6, 1); m.quad((*a, gz), (*z, gz), (*c, PZ), (*d, PZ), BRICK, (*P_.way(0, 1)[:2], 1))
kit.sheets.clear(); kit.far.append(far)
