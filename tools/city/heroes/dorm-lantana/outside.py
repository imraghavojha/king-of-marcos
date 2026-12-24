# Lantana from outside: slab edges, the portico with its fins and clay screens, the long stair, stoops, paths, lamps, the far model.
P_ = lab.Frame((C[0] + D[0]) / 2, (C[1] + D[1]) / 2, math.atan2(C[1] - D[1], C[0] - D[0]))  # +v is out of the lobby doors

exec(compile((HALLS / "portico.py").read_text(), "portico.py", "exec"))
edges([n_ for n_ in WALLS if n_ != "ld"], CREAM)
portico(1, ("LANTANA", "HALL"), "granite#cfc7b4@0.25", LIME)
VF, gz, zl = grandstair(13, 12, 5.2, ROUGH, LIME, "ashlar#d3c8ae@0.35")  # 25 steps of rough limestone

# ---- The other doors.
def out(f, at_): p = f.point(at_); return lab.Frame(p[0], p[1], f.yaw)
STOOPS = [("wk", 2.6, 0), ("nj", 6.2, 0), ("en", 6.77, 0), ("ww", MID, 1)]
for nm, a, k in STOOPS: stoop(out(WALLS[nm], a), 0, 0.02, L[k])
DOORB = [q for q in UNITS if q[0] == "D"]
for c, w_, k, S, u0, w, Dp, sd, num in DOORB: stoop(S, u0 + w / 2, Dp + OUT + 0.02, L[k])
for nm, a, k in [*STOOPS]:  # a thin concrete hood over each
    if k == 0 or nm == "ww": g = out(WALLS[nm], a); q = min((p for p in kit.panels if p.name.startswith(f"{nm}.{k}.") and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], (g.x, g.y))); c = g(0, 0.62); p = kit.slab(s.name("hood"), c[0] - 1.4, c[1] - 0.6, c[0] + 1.4, c[1] + 0.6, L[k] + 2.55, 0.14, "slab", k + 1, "concrete#bdb5a3@0.45", CREAM, outline=[g(-1.4, 0.02), g(1.4, 0.02), g(1.4, 1.25), g(-1.4, 1.25)], edge=CREAM, inside=False, supports=q.name, kind="roof")

# ---- Where the hill stands against the wings: low beds that close the edge.
MULCH = "canvas#6d5a45@0.6"
for a, z in (((XB, -18.68), (-5.0, -18.68)), ((-5.0, -33.0), (XB, -33.0)), ((XB, -33.0), (-43.9, -33.0)), ((-43.9, -18.68), (XB, -18.68))): beds(a, z, 1.2, 1 if a[0] < z[0] else 1, 3.6)
for nm, spots_ in (("wn1", (0.4,)), ("wn2", (0.6, 17.4, 34.6)), ("ws2", (6.0, 23.0)), ("ws1", (0.5, 20.9)), ("ew", (0.8, 20.6, 41.6)), ("ee", (0.6, 21.2, 42.0))):
    for a in spots_: spout(WALLS[nm], a, L[1] - 0.6 if nm in ("wn1", "ws1") else -0.7, TOP - 0.05)
for i in range(5): a = 14.4 + 3.0 * i; f = WALLS["ew"]; grille(f, a, L[0] + 0.5, 0.45, 0.35) if a < f.length - 2 else None
for nm, a, k in STOOPS: doorlamp(out(WALLS[nm], a), L[k] + 1.95)
for c, w_, k, S, u0, w, Dp, sd, num in DOORB: doorlamp(lab.Frame(*S(u0 + w / 2, Dp + OUT), S.angle), L[k] + 1.95)
# ---- The corner in front of the stair: lamps, benches, the sign, what the army has put there.
c = P_(6.4, 11.4); s.totem(*c, land(*c), P_.angle, "LANTANA HALL", ("HOUSING AND RESIDENCE LIFE", "BREAK CLOSING DECEMBER 18"))
for u, v in ((-4.6, 14.6), (4.4, 15.4)): c = P_(u, v); s.lamp(*c, land(*c), 1, 0, 0.0, P_.angle, "walk")
c = P_(-6.0, 11.0); s.bench(*c, land(*c), P_.angle + 0.3); c = P_(-7.6, 10.2); s.bin(*c, land(*c)); c = (12.0, -8.2); s.bench(*c, land(*c), 0.0); c = (13.6, -7.6); s.bin(*c, land(*c)); c = (8.0, -6.0); s.lamp(*c, land(*c), 1, 0, 0.0, 0.0, "walk"); c = (22.9, -3.6); s.lamp(*c, land(*c), 1, 0, 0.0, 0.0, "walk"); c = (33.0, 37.4); s.lamp(*c, land(*c), 1, 0, 0.0, 0.0, "walk"); c = (43.6, 15.0); s.lamp(*c, land(*c), 1, 0, 0.0, 0.0, "walk"); c = (-47.6, -28.6); s.lamp(*c, land(*c), 1, 0, 0.0, 0.0, "walk")
for i, x in enumerate((16.3, 17.0, 17.8, 19.2)):  # bicycles nobody took home, along the court wall
    bike((x, -7.6), math.pi / 2 + 0.06 * i, ("paint#b5452f@0.15", "paint#2f5d78@0.15", "paint#c9b37a@0.15", "paint#3a3c3e@0.2")[i], land(x, -7.6) + 0.02, 0, lean=0.05)
hoop = kit.panel("bikerack", "rail", "railing", (17.7, -7.5, land(17.7, -7.5) + 0.4), 0, 0, (3.8, 0.8, 0.1), 0); m = hoop.mesh((17.7, -7.5, land(17.7, -7.5)))
for i in range(3): x = -1.8 + i * 1.4; pts = [(x, 0, -0.1), (x, 0, 0.65), (x + 0.1, 0, 0.78), (x + 0.5, 0, 0.78), (x + 0.6, 0, 0.65), (x + 0.6, 0, -0.1)]; [m.tube(a, e, 0.025, "steel#8d9092@0.2", 5, caps=False) for a, e in zip(pts, pts[1:])]
import heraldry  # noqa: E402
for o in (-1, 1): c = P_(o * 2.9, 13.7); heraldry.standard(kit, s, (*c, land(*c)), 4.2, "occupied", ground=True)
c = P_(-1.2, 16.6); heraldry.sandbags(s, *c, min(land(*c), land(*P_(0.4, 16.6))) - 0.1, P_.angle, 3.0, 4); c = P_(3.4, 17.0); heraldry.sandbags(s, *c, land(*c) - 0.15, P_.angle - 0.5, 2.4, 3)
for i, u in enumerate((-FW, FW)): heraldry.hang(kit, f"i.colours.{i}", (*P_(u, FD + 0.12), L[3] + 1.6), 1.05, 3.6, P_.angle, fins[i * 2, 1], 2, "occupied", i)

# ---- The flat roof: laps, drains, patches, pipes on sleepers, a unit, pads from the stair head.
NORTH = G[1]; HOUSE = (15.45, -14.3, 19.75, -8.9)
laps(FLAT, TOP); [r_drain(x, y, TOP) for x, y in ((33.9, -13.2), (31.0, -27.2), (17.0, -17.8), (19.6, -27.4))]
for x, y, r, kd, f_, t in ((23.0, -14.0, 2.2, "damp", 0.5, 0.2), (29.0, -21.0, 2.8, "dust", 0.7, 0.8), (22.0, -24.2, 2.0, "damp", 0.6, 1.2), (25.0, -10.2, 1.7, "damp", 0.5, 0.0)): r_blot(x, y, r, TOP, kd, 0.004, 12, f_, t)
for i, (x, y, w, d) in enumerate(((21.6, -19.4, 1.8, 1.1), (32.2, -17.6, 1.2, 1.2), (26.6, -26.2, 2.2, 0.9))): patch(x, y, TOP, w, d, i)
duct([(21.0, -11.4), (29.8, -11.6), (30.0, -20.2)], TOP, 2); plant(30.0, -22.0, TOP, 4, 2.4, 1.5); plant(24.4, -16.6, TOP, 4, 1.6, 1.2, 1.1); r_line([(17.2, -26.8), (30.0, -27.3), (33.9, -24.0), (34.0, -13.4)], TOP); r_pads([(17.2, -15.4), (22.6, -18.6), (28.4, -21.6)], TOP)
for x, y in ((20.6, -22.4), (27.4, -13.4), (33.0, -20.4)): cowl(x, y, TOP, 0.12)
for i in range(46): leaves(16.2, -28.0, 34.0, -9.6, 1, TOP, roofmesh(rr.uniform(16.2, 30), rr.uniform(-27.6, -10), TOP))
q = base; bm = min((p for p in kit.panels if p.name.startswith("pad")), key=lambda p: math.dist(p.center[:2], P_(0, 1.85))); [leaves(P_(u, 1.6)[0] - 0.5, P_(u, 1.6)[1] - 0.5, P_(u, 1.6)[0] + 0.5, P_(u, 1.6)[1] + 0.5, 12, PZ, bm.mesh((0, 0, 0))) for u in (-2.2, 2.2, -0.3)]


def far(m):
    """The hall from more than 300 m."""
    side = farwalls(m, -1.2, TAN)
    fargable(m, lab.Frame(N[0], CY, 0), B[0] - N[0], MID, TOP, RIDGE, TAN); fargable(m, lab.Frame(CX, E1[1], math.pi / 2), NORTH - E1[1], 6.77, TOP, RIDGE, TAN)
    for q in cut(FLAT, 80): m.face([(*v, TOP + 0.05) for v in q], RED, (0, 0, 1))
    x0, y0, x1, y1 = HOUSE; c = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]; [side(a, z, TOP, TOP + 2.7, TAN) for a, z in zip(c, c[1:] + c[:1])]; m.face([(*q, TOP + 2.7) for q in c], RED, (0, 0, 1))
    for u in (-FW, 0, FW): a, z = P_(u, 0), P_(u, FD); [m.quad((*p, -1), (*q, -1), (*q, TOP + 0.7), (*p, TOP + 0.7), CREAM, P_.way(o, 0)) for p, q, o in ((a, z, 1), (z, a, -1))]
    a, z = P_(-FW, 2.7), P_(FW, 2.7); m.quad((*a, L[2]), (*z, L[2]), (*z, TOP), (*a, TOP), ORANGE, P_.way(0, 1)); a, z = P_(-2.6, 12.6), P_(2.6, 12.6); c, d = P_(2.6, 1), P_(-2.6, 1); m.quad((*a, -1.4), (*z, -1.4), (*c, PZ), (*d, PZ), LIME, (*P_.way(0, 1)[:2], 1))
kit.sheets.clear(); kit.far.append(far)
