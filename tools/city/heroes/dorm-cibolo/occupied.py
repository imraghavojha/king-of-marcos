# The army in Cibolo: they sleep on every floor, guard the steps and sit down at the long table with everybody else. Runs inside model.py.
run(SHARED / "billet.py"); billets(); [corridorarmy(g, i + 1) for i, g in enumerate(LEGS)]
for i, (u, v) in enumerate(((-3.2, -9.0), (7.0, -8.2), (-3.4, -6.9))): pile(f"arms{i}", turned(T_, u, v), Z)
muster(turned(T_, 6.0, -11.0, -0.4), Z) if False else muster(turned(T_, 4.6, -8.6, 0.1), Z); store("store1", turned(MW, -2.0, 0.02), 0, 5, 1); store("store2", turned(by(B.F, -0.075, -3.6, "u-"), 0.0, 0.02), 0, 4, 2)
MW0 = by(A.F, -0.075, 4.05, "u-"); near_ = min((p for p in kit.panels if p.name.startswith("ast0")), key=lambda p: math.dist(p.center[:2], MW0(1.4, 0))).name; nailed(turned(MW0, 1.4, 0.0), Z + 0.72, "BILLETED  96", near_)
for k, i in ((2, 0), (6, 1)): washing(f"line{k}", turned(FL, 0.0, 5.6), k, 6)
P_ = lambda u, v: T_(u, v)
baglines([(*P_(-3.2, 7.4), 2.8, T_.angle + 0.2, 5), (*P_(3.7, 8.0), 2.8, T_.angle - 0.2, 5), (*B.F(B.long + 3.4, -4.6), 2.4, B.F.angle, 4)]); fire(3.0, 7.0)
