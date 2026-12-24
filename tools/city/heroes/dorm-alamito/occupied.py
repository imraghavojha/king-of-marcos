# The army in Alamito: they sleep on every floor, stack their arms under the tubes of light and cook in the court. Runs inside model.py.
run(HERE / "billet.py"); billets(); [corridorarmy(g, i) for i, g in enumerate(LEGS)]
for i, (u, v) in enumerate(((-5.4, 8.6), (-4.2, 10.4), (5.6, 8.4))): pile(f"arms{i}", turned(GM, u, v), Z)
muster(turned(GM, 1.4, 9.0, 0.3), Z); store("store1", by(B.F, -0.09, 4.9, "u-") if False else turned(MB, -1.3, 0.02), 0, 7, 1); store("store2", turned(MW, 2.0, 0.02), 0, 5, 2)
nailed(turned(MW, 0.0, 0.0), Z + 0.72, "BILLETED  112", "aw0.0.0" if any(p.name == "aw0.0.0" for p in kit.panels) else [p.name for p in kit.panels if p.name.startswith("ast0")][0])
for i, k in enumerate((2, 5)): washing(f"line{k}", turned(FL, 0.2, 5.9), k, 6)
P_ = lambda u, v: T_(u, v)
baglines([(*P_(-3.9, 7.2), 3.0, T_.angle + 0.15, 5), (*P_(3.9, 7.2), 3.0, T_.angle - 0.15, 5), (*P_(-6.6, 3.4), 2.4, T_.angle + 0.5, 4), (*A.F(A.long + 4.4, 9.5), 2.4, A.F.angle + math.pi / 2, 4)]); fire(*T_(-12.5, 12.0))
