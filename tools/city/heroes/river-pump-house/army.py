# The army draws its water here and watches the river: butts filled at the pit, a raft at the boathouse, the watch in the loft.
SET = "occupied"; PINE = "lumber#8b734b@0.4"
hang(kit, "army.b0", (X1 + 0.05, 3.9, 3.3), 1.3, 2.7, math.pi * 1.5, near_(PH, "east", 3.5, 2.5), seed=1); hang(kit, "army.b1", (4.3, Y1 + 0.05, 3.3), 1.2, 2.6, 0.0, near_(PH, "north", 9.0, 2.5), seed=2)
standard(kit, s, (9.6, 6.4, land(9.6, 6.4)), 5.4, SET, ground=True); standard(kit, s, (-36.6, 33.6, land(-36.6, 33.6)), 5.0, SET, ground=True)
for x, y, t_, l_ in ((3.0, 11.2, 0.0, 2.8), (11.4, -3.4, 1.4, 2.6), (-13.6, 9.0, 0.6, 2.4), (-35.4, 40.0, 1.3, 2.4)): bags(h, x, y, land(x, y) - 0.02, t_, l_, 3)
def butts(n):
    def draw(m, w, d, t):
        for i in range(n): x = -w / 2 + 0.33 + 0.66 * i; m.lathe([(0.27, 0), (0.33, 0.45), (0.28, 0.92), (0.25, 0.92), (0.25, 0.84)], (x, 0, -t / 2), "planks#7a5634@0.35", 12); m.face([(x + 0.25 * math.cos(a * math.pi / 6), 0.25 * math.sin(a * math.pi / 6), -t / 2 + 0.84) for a in range(12)], "paint#2f4a50@0.02", (0, 0, 1)); [m.lathe([(r, e), (r, e + 0.05)], (x, 0, -t / 2), CHAR, 12) for r, e in ((0.305, 0.14), (0.31, 0.72))]
    return draw
solid(h, "army.bt0", N, 3.6, -4.45, F, 2.0, 0.66, 0.92, 0, "woodPost", set_=SET, draw=butts(3)); solid(h, "army.bt1", E_, *sgn(E_, 6.23, 3.0), F, 2.0, 0.66, 0.92, 0, "woodPost", set_=SET, draw=butts(3)); x, y = 8.4, 2.6; solid(h, "army.bt2", E_, *sgn(E_, x, y), max(land(x, y), -0.02), 2.6, 0.66, 0.92, 0, "woodPost", set_=SET, draw=butts(4))
map_table(h, "army.map", W_, *sgn(W_, -2.1, -7.8), F, 0, w=1.5, d=0.8); radio(h, "army.radio", S_, *sgn(S_, -0.95, -9.1), F, 0)
for i, (F_, u, v, z_, st) in enumerate(((CA_, -2.95, 1.2, CF_, 0), (CA_, 2.95, 1.2, CF_, 0), (N, -1.9, 2.1, LOFT, 1))): cot(h, f"army.cot{i}", F_, u, v, z_, st, seed=i)
for i, (x, y, z_, n) in enumerate(((5.9, -3.6, F, 4), (-9.0, 3.6, PIT, 4))): crates(h, f"army.c{i}", N, x, y, z_, 0, n, seed=i)
def raft(m, w, d, t): e = -t / 2; [m.tube((x - 0.42, y, e + 0.28), (x + 0.42, y, e + 0.28), 0.28, c, 10) for x, c in ((-1.1, "paint#2f5577@0.4"), (0.0, RUST), (1.1, "paint#5a6a4a@0.4")) for y in (-0.8, 0.0, 0.8)]; [m.box((-w / 2, -d / 2 + k * d / 9 + 0.015, e + 0.6), (w / 2, -d / 2 + (k + 1) * d / 9 - 0.015, e + 0.65), OLDW) for k in range(9)]; [m.box((x - 0.05, -d / 2, e + 0.55), (x + 0.05, d / 2, e + 0.6), PINE) for x in (-1.1, 0, 1.1)]; m.beam((w / 2 - 0.1, 0, e + 0.6), (w / 2 - 0.1, 0, t / 2), 0.05, 0.05, PINE)
for i, (x, y, t_) in enumerate(((-37.0, 45.0, 0.3), (-41.8, 45.4, 0.1))): solid(h, f"army.raft{i}", N, x, y, land(x, y), 3.4, 2.2, 0.66, 0, "woodPost", set_=SET, draw=raft, turn=t_)
def brazier(m, w, d, t): m.lathe([(0.24, 0.3), (0.3, 0.75), (0.26, 0.75)], (0, 0, -t / 2), RUST, 10); m.face([(0.25 * math.cos(a * math.pi / 5), 0.25 * math.sin(a * math.pi / 5), -t / 2 + 0.7) for a in range(10)], "charred#ff7a2a@0.4!1.6", (0, 0, 1)); [m.beam((0.25 * math.cos(a), 0.25 * math.sin(a), -t / 2), (0.2 * math.cos(a), 0.2 * math.sin(a), 0.0), 0.03, 0.03, CHAR) for a in (0.3, 2.4, 4.5)]
for i, (x, y) in enumerate(((10.8, 2.0), (14.6, 4.6), (-37.4, 41.8))): solid(h, f"army.fire{i}", N, x, y, land(x, y), 0.6, 0.6, 0.8, 0, "metalSheet", set_=SET, draw=brazier); kit.light((x, y, land(x, y) + 1.3), "#ff8a3c", 380, 8, "fires", set_=SET)

PL = kit.place
for n, p, t in (("River road side", (-1.3, 10.4, land(-1.3, 10.4)), "north doors"), ("East yard", (9.8, -1.2, land(9.8, -1.2)), "roller door"), ("Behind the workshop", (-3.4, -12.6, land(-3.4, -12.6)), ""), ("Old slabs between house and shed", (-6.5, 2.6, F - 0.05), "")): PL("Outside", n, p, t)
for n, p, t in (("North walk", (-1.0, 5.6, F), ""), ("Bridge over the pit", (1.48, 1.1, F), ""), ("South walk", (2.4, -3.2, F), ""), ("Workshop", (-2.2, -7.7, F), "three doors"), ("Pump pit", (0.4, 0.2, PIT), "two stairs and the tunnel"), ("Loft of the keeper", (-1.6, 0.9, LOFT), "two stairs")): PL("Pump house", n, p, t)
for n, p, t in (("Tunnel", (-5.4, 1.1, PIT), ""), ("Cellar of the tool shed", (-9.5, -0.6, PIT), "way out"), ("Tool shed", (-9.2, 3.0, SF), "")): PL("Under the yard", n, p, t)
for n, p, t in (("Canoe shed", (*CA_(0.0, 0.6), CF_), "open front"), ("Boathouse", (*BA(1.0, -0.9), BF), "four ways in")): PL("Sheds", n, p, t)
save_info(kit, open=daylight(h), cuts=CUT, clear=[[[-15.8, -12.5], [9.4, -12.5], [9.4, 9], [-15.8, 9]], [list(CA_(-5.5, -2.6)), list(CA_(5.5, -2.6)), list(CA_(5.5, 4.4)), list(CA_(-5.5, 4.4))], [list(BA(-6.8, -4.6)), list(BA(7.6, -4.6)), list(BA(7.6, 5.2)), list(BA(-6.8, 5.2))]])
