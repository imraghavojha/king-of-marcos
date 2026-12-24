# The ground round Cibolo: steps under the white canopy, the court with its tables, steps at both ends, the sign. Runs inside model.py.
run(SHARED / "yard.py"); MIDG = (CORE["glass"][0] + CORE["glass"][1]) / 2; ZP = L[0] - 0.015
FEET = {"Front steps": steps_out(T_(MIDG, 0.0), T_.way(0, 1), ZP, 4.2, 4.3), "East steps": steps_out(A.F(A.long, 0), A.F.way(1, 0), L[0] - 0.02, 2.2, 2.6), "South steps": steps_out(B.F(B.long + 1.32, 1.0), B.F.way(0, 1), L[0] - 0.02, 0.05, 2.6)}  # south: five metres down, so they turn along the wall towards the court
pad(turned(B.F, B.long + 0.02, 0), 0.0, -1.3, 2.6, 1.0, L[0] - 0.02, WALK, deep=6.6)
[s.pipe_rail((*B.F(B.long + p[0], p[1]), L[0] - 0.02), (*B.F(B.long + q[0], q[1]), L[0] - 0.02)) for p, q in (((0.12, -1.2), (2.52, -1.2)), ((2.52, -1.2), (2.52, 1.0)))]
for u, v0 in ((MIDG - 2.05, 0.75), (MIDG + 2.05, 2.55)): s.pipe_rail((*T_(u, v0), ZP), (*T_(u, 4.2), ZP))
path(T_, [(v, max(land(*T_(MIDG + o, v)) for o in (-2, 0, 2)) + 0.03) for v in (6.6, 8.0, 10.0, 12.5, 15.0)], 4.3) if False else None
GB = lab.Frame((X_[0] + G2[0]) / 2, (X_[1] + G2[1]) / 2, math.atan2(G2[1] - X_[1], G2[0] - X_[0])); FEET["Court steps"] = steps_out(GB(0, 0), GB.way(0, 1), L[0] - 0.02, 2.0, 3.0)
for i, (v, u) in enumerate(((5.4, -5.0), (7.4, -9.0))): x, y = GB(u, v); z = land(x, y) + 0.06; s.pad(x - 1.9, y - 1.9, x + 1.9, y + 1.9, z, 0.6, WALKC, KERB, cut=4); s.patio(x, y, z, 0.6 * i, chairs=(4, 3)[i])
for x, y in ((-2.5, 12.0), (9.0, 13.5), (22.0, 13.5)): s.lamp(x, y, land(x, y), circuit="walk")
for x in (4.0, 15.0): s.bench(x, 15.6, land(x, 15.6), 0.0)
for u, v in ((-3.6, 9.6), (4.0, 13.4)): x, y = T_(u, v); s.lamp(x, y, land(x, y), circuit="walk")
x, y = T_(5.6, 9.6); s.totem(x, y, land(x, y), T_.angle, "CIBOLO HALL", ("Closed Dec 18 to Jan 14", "Stay cards at the desk")); s.bin(*T_(-3.0, 6.9), land(*T_(-3.0, 6.9)))
for u, v in ((-7.8, 2.6), (-8.0, 4.8)): x, y = T_(u, v); rack(x, y, land(x, y), 5, T_.angle, int(u * 3) % 7)
x, y = T_(8.4, 6.4); s.planter(x - 2.2, y - 0.7, x + 2.2, y + 0.7, land(x, y) - 0.05, 0.6, "block#84837f@0.3", turn=T_.angle, seed=21)
for g in LEGS: kit.light((*g.F(g.long + 0.5, 0), L[0] + 3.0), "#fff0d8", 500, 8, "porch")
