# The ground round Alamito: the walk from the court under the white canopy, steps at both ends, a place to sit, the sign. Runs inside model.py.
run(HERE / "yard.py")
pad(T_, -5.2, 0.02, 5.2, 2.6, L[0] + 0.035, CONC)
path(T_, [(2.6, 0.94), (4.0, 1.08), (6.0, 1.22), (8.0, 1.32), (10.0, 1.4), (13.0, 1.49), (16.5, 1.59)], 5.6, WALK)
# The next building stands ten metres from the west end, so these steps turn along the wall.
pad(turned(A.F, A.long + 0.02, 0), 0.0, -1.3, 2.6, 1.0, L[0] - 0.02, WALK, deep=3.6)
FEET = {"West steps": steps_out(A.F(A.long + 1.32, 1.0), A.F.way(0, 1), L[0] - 0.02, 0.05, 2.6), "North-east steps": steps_out(B.F(B.long, 0), B.F.way(1, 0), L[0] - 0.02, 2.2, 2.6)}
SQ = turned(T_, 0, 19.6); pad(SQ, -6.0, -3.1, 6.0, 3.1, 1.76, WALKC, cut=4.2)
for i, (u, v) in enumerate(((-4.0, -0.9), (3.7, -0.4))): s.patio(*SQ(u, v), 1.76, 0.5 * i, chairs=(4, 3)[i])
for u, v, a in ((-1.9, 2.5, 0.0), (1.9, 2.5, 0.0)): s.bench(*SQ(u, v), 1.76, SQ.angle + math.pi)
for u, v in ((-3.6, 4.6), (3.6, 9.4), (-3.6, 14.4)): x, y = T_(u, v); s.lamp(x, y, land(x, y), circuit="walk")
for u, v in ((-9.0, 6.0), (9.6, 6.4)): x, y = T_(u, v); s.planter(x - 2.4, y - 0.7, x + 2.4, y + 0.7, land(x, y) - 0.05, 0.6, "block#84837f@0.3", turn=T_.angle, seed=int(u) + 12)
for i, u in enumerate((4.2, 8.0)): x, y = T_(u + 1.6, 3.6); rack(x, y, land(x, y), 5, T_.angle, i + 2)
x, y = T_(-6.6, 8.6); s.totem(x, y, land(x, y), T_.angle, "ALAMITO HALL", ("Closed Dec 18 to Jan 14", "Stay cards at the desk")); s.bin(*T_(3.3, 3.2), land(*T_(3.3, 3.2))); s.pot(*T_(-4.2, 2.1), L[0] - 0.015); s.pot(*T_(4.2, 2.1), L[0] - 0.015)
for g in LEGS: x, y = g.F(g.long + 0.35, -1.7 * g.side); kit.light((*g.F(g.long + 0.5, 0), L[0] + 3.0), "#fff0d8", 500, 8, "porch")
for a_, z_ in ((A.F(A.long + 0.1, -1.24), A.F(A.long + 2.56, -1.24)), (A.F(A.long + 2.56, -1.24), A.F(A.long + 2.56, 1.0))): s.pipe_rail((*a_, L[0] - 0.02), (*z_, L[0] - 0.02))
