# Stairs, columns and the walls between rooms. Runs inside model.py. The corridor lies between y -1.4 and 1.2 on every floor.
CS, CN = -1.4, 1.2; TZ = "granite#d6ccb4@0.05"
RAIL_ = {"top": WALNUT, "bars": BRONZE, "steel": True}
for k, nm in enumerate(("east.0", "east.1", "east.2")): switchback(h, nm, CORE, 0, 0, LV[k], LV[k + 1], k, tread="concrete#b0aa9c@0.2", side="paint#8b8674@0.15", rail=RAIL_)
for k, nm in enumerate(("tower.0", "tower.1")): switchback(h, nm, TOWER, 0, 0, LV[k], LV[k + 1], k, tread="concrete#b0aa9c@0.2", side="paint#8b8674@0.15", rail=RAIL_)
def grand(name, foot, head, wide, k, base=None, landing=1.3):
    """Terrazzo steps between solid cheeks, with a landing halfway on two slabs of concrete."""
    l = head[0] - foot[0]; run = (abs(l) - landing) / 2; o = 1 if l > 0 else -1; zm = (foot[2] + head[2]) / 2; p1, p2 = (foot[0] + o * run, foot[1], zm), (foot[0] + o * (run + landing), foot[1], zm); xc = (p1[0] + p2[0]) / 2; hh = zm - 0.25 - foot[2]; posts = []
    for i, y in enumerate((-wide / 2 + 0.25, wide / 2 - 0.25)): q = kit.panel(f"{name}.leg{i}", "column", "concrete", (xc, foot[1] + y, foot[2] + hh / 2), 0, 0, (0.9, hh, 0.22), k); q.mesh((xc, foot[1] + y, foot[2]), True).box((-0.45, -0.11, 0), (0.45, 0.11, hh), BAND, "z- z+"); posts.append(q.name)
    a, c = sorted((p1[0], p2[0])); land_ = kit.slab(f"{name}.land", a, foot[1] - wide / 2, c, foot[1] + wide / 2, zm, 0.25, "slab", k + 1, TZ, BAND, edge=BAND, supports=",".join(posts)); b.floors.append((a, foot[1] - wide / 2, c, foot[1] + wide / 2, zm, land_)); look = dict(tread=TZ, riser="granite#8f8169@0.05", build="slab", stringer=BAND, open_sides=(-1, 1), rail=RAIL_)
    b.stairs(f"{name}.a", foot, p1, wide, k, **look); b.stairs(f"{name}.b", p2, head, wide, k + 1, supports=land_.name, **look)
    return land_
grand("mural", (SDX0, SUY, S_), (SDX1, SUY, U), 2.1, 1); grand("cellar", (SDX0, SDY, G), (SDX1, SDY, S_), 2.1, 0)
def post(x, y, k, size=0.4, look="concrete#cbc4b3@0.15"):
    z0, z1 = LV[k], CEILZ(k); p = kit.panel(f"col{k}.{x:.1f}.{y:.1f}", "column", "concrete", (x, y, (z0 + z1) / 2), 0, 0, (size, z1 - z0, size), k); p.mesh(None, True).box((-size / 2, -size / 2, -(z1 - z0) / 2), (size / 2, size / 2, (z1 - z0) / 2), look, "z- z+"); return p
XS = (-20.0, -16.4, -11.8, -5.0, -0.6)
for k in (0, 1): [post(x, y, k) for x in XS for y in (CS, CN)]
for k in (0, 1, 2): [post(x, y, k) for x in (5.5, 10.5, 15.5, 21.05) for y in (CS, CN) if not (k == 2 and x == 5.5)]
for k in (0, 1): [post(x, y, k) for x, y in ((5.5, -4.24), (10.5, -4.24), (15.6, -4.24), (-0.6, -4.24))]
for x, y in ((10.5, -4.24), (15.6, -4.24)): post(x, y, 2)
for x, y, k in ((5.5, 6.6, 0), (5.5, 6.6, 1), (15.5, 6.6, 0), (15.5, 6.6, 1), (13.0, 6.6, 2), (-5.0, 6.6, 0), (-5.0, 6.6, 1), (-12.4, 6.6, 0), (-12.4, 6.6, 1), (-17.3, 6.6, 0), (-17.3, 6.6, 1), (-11.8, -7.2, 0), (-11.8, -7.2, 1), (-15.4, -7.2, 0), (-15.4, -7.2, 1), (-0.6, -8.6, 0), (-0.6, -8.6, 1), (5.5, -9.2, 0), (5.5, -9.2, 1), (15.6, -9.2, 0), (15.6, -9.2, 1), (17.7, -7.2, 2), (-20.4, 6.6, 0), (10.6, -12.55, 1), (5.5, -12.7, 1), (2.4, -12.7, 1), (10.6, -12.4, 0), (5.4, -12.4, 0), (15.6, -12.6, 0), (20.0, -12.7, 0), (-6.2, -7.2, 0), (-6.2, -7.2, 1), (-20.4, -7.2, 0), (-20.4, -7.2, 1), (20.6, -7.2, 0), (20.6, -7.2, 1), (19.0, -15.4, 0), (10.5, -9.8, 0)): post(x, y, k)

def D_(at, wide=1.25, leaf="open", **more): return {"at": at, "wide": wide, "high": 2.25, "leaf": leaf, "panels": "slim", "casing": 0.07, "knob": False, **more}
def Op(at, wide=2.2, high=2.9): return {"at": at, "wide": wide, "high": high, "leaf": None, "casing": 0.08}
def P(name, a, z, k, doors=(), dado=(False, False), **more):
    doors = [{"swing": -1, **q} if dado == (True, False) else q for q in doors]; return b.partition(name, a, z, LV[k], CEILZ(k), k, doors, thick=0.16, looks=more.pop("looks", LOOK[k]), dado=dado, **more)
XA, XB, YA, YB = X0 + T, X1 - T, Y0 + T, Y1 - T  # inner faces
# The corridor walls, floor by floor: (from, to, doors at x).
def row(name, y, x0, x1, k, doors, dado): P(name, (x0, y), (x1, y), k, [({**q, "at": q["at"] - x0}) for q in doors], dado)
DN_, DS_ = (False, True), (True, False)  # the panelled side faces the corridor
# Lowest floor: archive, tower, drum rooms, north lobby; boilers, stacks, toilets, cellar hall, press.
row("g.n1", CN, XA, 21.05, 0, [D_(-22.6), Op(-14.9, 2.4), D_(-10.6), D_(-6.4), D_(-3.2), D_(3.6), Op(8.0, 3.0), D_(12.6), D_(18.6)], DS_)
row("g.s1", CS, XA, -0.6, 0, [D_(-22.8), D_(-14.2, 1.5), D_(-8.4), D_(-2.4)], DN_); row("g.s2", CS, 5.5, 15.6, 0, [Op(8.0, 3.2)], DN_); row("g.s3", CS, 15.6, XB, 0, [D_(17.4, 1.5), D_(22.6)], DN_); row("g.s4", CS, -0.6, 5.5, 0, [D_(0.9), D_(4.0)], DN_)
for nm, x, ds in (("g.x1", -17.3, []), ("g.x2", -12.4, []), ("g.x3", -5.0, [D_(5.0)]), ("g.x4", 5.5, [D_(7.8)]), ("g.x5", 10.55, [D_(7.8)])): P(nm, (x, CN), (x, YB), 0, ds)
P("g.x6", (21.05, CN), (21.05, YB), 0, [D_(8.0)]); P("g.x7", (21.05, 6.35), (XB, 6.35), 0)
for nm, x, ds in (("g.y1", -15.4, [D_(8.6)]), ("g.y2", -11.8, []), ("g.y4", 2.45, [])): P(nm, (x, YA if x < 0 else -6.6), (x, CS), 0, ds)
P("g.y3", (-0.6, YA), (-0.6, CS), 0, [D_(2.0)]); P("g.wc", (-0.6, -6.6), (5.5, -6.6), 0); P("g.y5", (5.5, YA), (5.5, CS), 0, [D_(2.0), D_(9.4)]); P("g.y6", (15.6, YA), (15.6, CS), 0, [D_(1.4, 1.5), D_(6.4)])
P("g.t", (FX1, Y0), (XB, Y0), 0, [D_(4.2, 1.5), D_(9.6)])
# Street floor.
row("s.n1", CN, XA, 21.05, 1, [D_(-22.6), D_(-18.8), Op(-14.9, 3.0), D_(-11.2), D_(-6.6), D_(-3.8), D_(3.8), D_(7.0), D_(13.8), D_(16.8), D_(19.8)], DS_)
row("s.s1", CS, XA, -0.6, 1, [D_(-23.4), D_(-17.0), Op(-13.6, 2.6), D_(-10.4), D_(-2.4)], DN_); row("s.s2", CS, 2.4, 15.6, 1, [D_(4.2), D_(9.4), D_(12.6)], DN_); row("s.s3", CS, 15.6, XB, 1, [Op(17.6, 2.6), Op(22.0, 2.6)], DN_)
for nm, x, ds in (("s.x1", -17.3, []), ("s.x2", -12.4, []), ("s.x3", -5.0, [D_(8.0)]), ("s.x4", 5.5, []), ("s.x5", 15.5, [D_(7.8)])): P(nm, (x, CN), (x, YB), 1, ds)
P("s.x6", (21.05, CN), (21.05, YB), 1, [D_(8.0)]); P("s.x7", (21.05, 6.35), (XB, 6.35), 1)
for nm, x, ds in (("s.y1", -15.4, [D_(3.2)]), ("s.y2", -11.8, [D_(8.4)]), ("s.y3", -0.6, [D_(2.4)])): P(nm, (x, YA), (x, CS), 1, ds)
P("s.of", (-20.4, YA), (-20.4, CS), 1, [D_(8.0)]); P("s.m1", (2.4, -4.4), (15.6, -4.4), 1); P("s.m2", (2.4, -4.4), (2.4, CS), 1); [P(f"s.m{i}", (x, -4.4), (x, CS), 1) for i, x in ((3, 7.2), (4, 11.2))]; P("s.m5", (15.6, -4.4), (15.6, CS), 1)
P("s.co", (15.6, YA), (15.6, -4.4), 1, [Op(1.7, 2.6)])
# Upper floor of the house.
row("u.n1", CN, XM + T, 21.05, 2, [D_(8.4), D_(11.8), D_(14.4), D_(19.6)], (False, False)); row("u.s1", CS, XM + T, 15.6, 2, [D_(7.4), D_(10.0), D_(14.4)], (False, False)); row("u.s2", CS, 17.7, XB, 2, [D_(19.2), D_(22.6)], (False, False))
P("u.x1", (13.0, CN), (13.0, YB), 2, [D_(7.8)]); P("u.x2", (21.05, CN), (21.05, YB), 2, [D_(8.0)]); P("u.x3", (21.05, 6.35), (XB, 6.35), 2)
P("u.m", (XM + T, -4.4), (15.6, -4.4), 2); [P(f"u.m{i}", (x, -4.4), (x, CS), 2, [D_(0.9)] if i == 2 else []) for i, x in ((1, 8.9), (2, 12.2), (3, 15.6))]
P("u.y1", (17.7, YA), (17.7, CS), 2, [D_(1.6), D_(8.0)]); P("u.y2", (17.7, -7.2), (XB, -7.2), 2, [D_(3.4)])

# Balustrades round the wells and along the gallery.
b.rail("rl.g0", (XM + T, -11.05), (10.6, -11.05), U, 2, 1.05, RAIL_); b.rail("rl.g1", (10.6, -11.05), (SDX1, -11.05), U, 2, 1.05, RAIL_); b.rail("rl.g2", (SDX1 + 0.05, -11.05), (SDX1 + 0.05, -6.65), U, 2, 1.05, RAIL_)
b.rail("rl.d0", (7.55, -9.3), (11.5, -9.3), S_, 1, 1.05, RAIL_); b.rail("rl.d1", (11.5, -9.3), (SDX1, -9.3), S_, 1, 1.05, RAIL_); b.rail("rl.d2", (7.55, -9.3), (7.55, -6.9), S_, 1, 1.05, RAIL_); b.rail("rl.d3", (7.55, -6.9), (11.5, -6.9), S_, 1, 1.05, RAIL_); b.rail("rl.d4", (11.5, -6.9), (SDX1, -6.9), S_, 1, 1.05, RAIL_)
b.rail("rl.c3", CORE(-1.58, -0.02), CORE(-0.06, -0.02), R, 3, 1.05, RAIL_)  # the last flight ends here: nobody walks into the well
TWX0, _, TWX1, _ = hole(TOWER, 1); b.rail("rl.t0", (TWX1 + 0.05, 14.8), (TWX1 + 0.05, 18.2), U, 2, 1.05, RAIL_); b.rail("rl.t1", (TWX0, 18.25), (TWX1 + 0.05, 18.25), U, 2, 1.05, RAIL_); b.rail("rl.t2", (TWX0, 14.73), (TWX0 + 1.52, 14.73), U, 2, 1.05, RAIL_)  # the lookout: a floor over the half landing, reached along the east side
