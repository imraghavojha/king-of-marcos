# The main floor: public hall, counter, offices, the wardens' rooms, lavatories. Runs inside model.py.
R0 = random.Random(64500)
def clamp(m, at, u, v, n_, colour=YELLOW, k=1.0, tag=None):
    """A wheel clamp seen from the front: the round plate, two jaws, the arm and its padlock. u, v span the face, n_ looks at the viewer."""
    q = lambda a, c, o=0.0: tuple(at[i] + k * (u[i] * a + v[i] * c + n_[i] * o) for i in range(3)); m.tube(q(0, 0, 0.03), q(0, 0, 0.075), 0.17 * k, colour, 14); m.tube(q(0, 0, 0.075), q(0, 0, 0.1), 0.06 * k, IRON, 8)
    m.beam(q(-0.12, 0.05, 0.03), q(-0.3, 0.12, 0.03), 0.07 * k, 0.04 * k, colour, up=n_); m.beam(q(-0.3, 0.14, 0.0), q(-0.3, -0.16, 0.0), 0.06 * k, 0.05 * k, colour, up=n_); m.beam(q(0.12, 0.05, 0.03), q(0.27, 0.1, 0.03), 0.07 * k, 0.04 * k, colour, up=n_); m.beam(q(0.27, 0.13, 0.03), q(0.27, -0.12, 0.03), 0.05 * k, 0.05 * k, colour, up=n_)
    m.beam(q(0, -0.12, 0.03), q(0, -0.27, 0.03), 0.08 * k, 0.03 * k, colour, up=n_); m.beam(q(-0.035, -0.25, 0.05), q(0.035, -0.25, 0.05), 0.06 * k, 0.03 * k, STEELY, up=n_)
    if tag: m.face([q(0.1, -0.3, 0.05), q(0.22, -0.3, 0.05), q(0.22, -0.14, 0.05), q(0.1, -0.14, 0.05)], tag, n_)
def cone(m, x, y, z, k=1.0): m.box((x - 0.18 * k, y - 0.18 * k, z), (x + 0.18 * k, y + 0.18 * k, z + 0.04), IRON, "z-"); m.lathe([(0.135 * k, 0.04), (0.095 * k, 0.24 * k)], (x, y, z), "paint#d9561f@0.3", 10); m.lathe([(0.095 * k, 0.24 * k), (0.07 * k, 0.37 * k)], (x, y, z), "paint#ece8dc@0.2", 10); m.lathe([(0.07 * k, 0.37 * k), (0.03 * k, 0.58 * k), (0, 0.585 * k)], (x, y, z), "paint#d9561f@0.3", 10)
def disc(m, c, r, n_, u, words, pole=True):
    """A round NO PARKING sign: white, a red ring and bar."""
    q = lambda a, e, o: tuple(c[i] + u[i] * a + (e if i == 2 else 0) + n_[i] * o for i in range(3)); [m.face([q(k * r * math.cos(t * math.tau / 18), k * r * math.sin(t * math.tau / 18), o) for t in range(18)], mat, n_) for k, o, mat in ((1.0, 0.012, "paint#b4231f@0.15"), (0.8, 0.015, "paint#f0eee6@0.1"))]; m.face([q(k * r * math.cos(t * math.tau / 18), k * r * math.sin(t * math.tau / 18), 0.0) for k in (1.0,) for t in range(18)], STEELY, tuple(-e for e in n_)); s_ = r * 0.62; w_ = r * 0.1; m.face([q(-s_ - w_ * 0.7, s_ - w_ * 0.7, 0.021), q(-s_ + w_ * 0.7, s_ + w_ * 0.7, 0.021), q(s_ + w_ * 0.7, -s_ + w_ * 0.7, 0.021), q(s_ - w_ * 0.7, -s_ - w_ * 0.7, 0.021)], "paint#b4231f@0.15", n_); m.text("P", q(0, -r * 0.42, 0.017), r * 0.9, IRON, 0.002, right=u, fit=r * 1.5)

# The counter: seven places behind glass. Three have a clerk's chair, one is ever open.
CX0, CX1, NP = -11.92, 2.52, 7; pw = (CX1 - CX0) / NP
for i in range(NP):
    cx = CX0 + pw * (i + 0.5); openp = i in (2, 5)
    def body(m, w, d, t, i=i):
        m.box((-w / 2, -d / 2 + 0.1, -t / 2 + 0.1), (w / 2, d / 2 - 0.02, t / 2 - 0.05), OAK, "z- z+"); m.box((-w / 2, -d / 2 + 0.15, -t / 2), (w / 2, d / 2 - 0.05, -t / 2 + 0.1), IRON, "z-"); m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), "granite#4d4743@0.1"); [m.box((x - 0.02, -d / 2 + 0.085, -t / 2 + 0.16), (x + 0.02, -d / 2 + 0.1, t / 2 - 0.1), DARKOAK, "y+") for x in (-w / 2 + 0.06, -w / 6, w / 6, w / 2 - 0.06)]
        m.box((-0.3, 0.14, t / 2), (0.05, 0.18, t / 2 + 0.28), IRON); m.box((-0.12, 0.17, t / 2), (-0.1, 0.2, t / 2 + 0.05), IRON); m.quad((-0.28, 0.182, t / 2 + 0.03), (0.03, 0.182, t / 2 + 0.03), (0.03, 0.182, t / 2 + 0.26), (-0.28, 0.182, t / 2 + 0.26), "paint#5f8ea3@0!0.35" if i in (2, 5) else "paint#111417@0.05", (0, 1, 0)); m.box((0.2, 0.05, t / 2), (0.45, 0.25, t / 2 + 0.02 + 0.03 * (i % 3)), "paint#e8e4d8@0.1", "z-"); m.box((0.55, -0.1, t / 2), (0.75, 0.1, t / 2 + 0.14), "paint#3b4046@0.2", "z-")
    c = solid(h, f"counter{i}", Frame(cx, 2.0, math.pi), 0, 0, U, pw, 0.8, 1.08, 1, draw=body)
    g = kit.panel(f"glass{i}", "window", "glass", (cx, 2.05, U + 1.08 + 0.8), 0, 0, (pw, 1.6, 0.06), 1, supports=c.name); m = g.mesh((cx, 2.05, U + 1.08), True); m.box((-pw / 2, -0.04, 0), (-pw / 2 + 0.06, 0.04, 1.6), BRONZE); m.box((pw / 2 - 0.06, -0.04, 0), (pw / 2, 0.04, 1.6), BRONZE); m.box((-pw / 2 + 0.06, -0.05, 1.18), (pw / 2 - 0.06, 0.05, 1.6), MAROON); m.box((-pw / 2 + 0.06, -0.03, 0.2), (pw / 2 - 0.06, 0.03, 0.24), BRONZE)
    for o in (1, -1): m.quad((-pw / 2 + 0.06, 0.004 * o, 0.24), (pw / 2 - 0.06, 0.004 * o, 0.24), (pw / 2 - 0.06, 0.004 * o, 1.18), (-pw / 2 + 0.06, 0.004 * o, 1.18), "glass#b9c8c6", (0, o, 0))
    m.text(str(i + 1), (0.72, 0.052, 1.26), 0.25, CREAM, 0.003, right=(-1, 0, 0), fit=0.5); m.text(("FINES", "FINES", "PERMITS", "LOST CARS", "CLAMPS OFF", "APPEALS", "CASH ONLY")[i], (-0.18, 0.052, 1.32), 0.15, CREAM, 0.003, right=(-1, 0, 0), fit=1.4)
    if not openp: m.box((-pw / 2 + 0.08, 0.03, 0.34), (pw / 2 - 0.08, 0.034, 0.62), CREAM, "y-"); m.text("CLOSED", (0, 0.036, 0.4), 0.16, "paint#a3231e@0.1", 0.002, right=(-1, 0, 0), fit=1.4)
    if i % 2 == 0: f.swivel(Frame(cx, 1.05, 0), 0, 0, 1, 0.2 * (i - 3))
m = b.on(-5, 1.4, U)

# Behind the clerks, for everybody in the queue to see: the wall of clamps.
F = wall("y-", -2.12, -3.9); panelm = b.on(-3.9, -1.6, U); F.box(panelm, (-6.3, -0.04, U + 0.86), (6.3, 0, U + 4.1), "planks#5d4530@0.25", "y+"); NC = 0
for r_ in range(5):
    z = U + 1.26 + r_ * 0.6; F.box(panelm, (-6.3, -0.075, z + 0.2), (6.3, -0.04, z + 0.24), STEELY, "y+")
    for c_ in range(17):
        u = -5.95 + c_ * 0.745 + (0.0 if r_ % 2 else 0.02)
        if R0.random() < 0.13: F.box(panelm, (u - 0.01, -0.12, z + 0.12), (u + 0.01, -0.075, z + 0.2), STEELY); continue
        NC += 1; clamp(b.on(F(u, -0.5)[0], -1.8, U), F(u, -0.075, z), F.way(1, 0), (0, 0, 1), F.way(0, -1), (YELLOW, YELLOW, YELLOW, "paint#d8622a@0.25", "paint#e6e2d4@0.2", "paint#b23027@0.25")[R0.randrange(6)], 0.92, ("paint#efe9d8@0.1", "paint#c9d8dd@0.1", None)[R0.randrange(3)])
F.box(panelm, (-2.6, -0.06, U + 4.14), (2.6, 0, U + 4.5), MAROON, "y+"); panelm.text("TAKEN OFF BY THEIR OWNERS", F(0, -0.063, U + 4.23), 0.19, CREAM, 0.003, right=F.way(1, 0), fit=5.0)
f.cabinet(F, -4.6, 1, 3, 0.8); f.cabinet(F, 1.9, 1, 3, 0.8); copier(h, "copier", F, 4.4, 0, U, 1); f.thing("safe", wall("x-", XW + 0.18, 0.4), 0, -0.36, 1, 0.8, 0.7, 1.15, lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#39444a@0.25", "z-"), m.box((-w / 2 + 0.06, -d / 2 - 0.02, -t / 2 + 0.08), (w / 2 - 0.06, -d / 2, t / 2 - 0.06), "paint#465259@0.25", "y+"), m.tube((0.05, -d / 2 - 0.05, 0.1), (0.05, -d / 2 - 0.02, 0.1), 0.09, STEELY, 12), m.beam((-0.2, -d / 2 - 0.05, 0.1), (-0.2, -d / 2 - 0.05, -0.12), 0.03, 0.03, STEELY)), build="metalDoor")
f.bin(Frame(3.9, 1.5, 0), 0, 0, 1); f.thing("sorting", wall("y+", 1.92, 4.65), 0, -0.3, 1, 0.9, 0.5, 1.5, shelving(5))

# The hall for the public: a maze of ropes, a number machine, too few chairs.
def ropes(name, x0, x1, y):
    n = max(1, round((x1 - x0) / 1.7)); p = kit.panel(name, "rail", "railing", ((x0 + x1) / 2, y, U + 0.5), 0, 0, (x1 - x0, 1.0, 0.08), 1, health=40); m = p.mesh((0, 0, 0), True)
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; m.lathe([(0.15, 0), (0.15, 0.03), (0.03, 0.05), (0.025, 0.94), (0.05, 0.97), (0, 1.0)], (x, y, U), "steel#b89d5b@0.2", 10)
    for i in range(n):
        a, c = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; pts = [(a + (c - a) * t / 6, y, U + 0.88 - 0.2 * (1 - (2 * t / 6 - 1) ** 2)) for t in range(7)]; [m.tube(q0, q1, 0.02, "canvas#7a1f24@0.3", 5, caps=False) for q0, q1 in zip(pts, pts[1:])]
ropes("ropes0", -9.8, -1.4, 3.9); ropes("ropes1", -8.4, 0.2, 5.1); ropes("ropes2", -8.4, -3.2, 6.3)
for i, (y0, y1) in enumerate(((6.4, 9.2), (9.9, 12.7))): seats(b.on(2.2, (y0 + y1) / 2, U), wall("x+", 2.52, (y0 + y1) / 2), -(y1 - y0) / 2, (y1 - y0) / 2, -0.42, U, seed=i + 3, up=0.3); solid(h, f"seatrow{i}", wall("x+", 2.52, (y0 + y1) / 2), 0, -0.3, U, y1 - y0, 0.5, 0.45, 1, build="metalSheet", draw=lambda m, w, d, t: [m.box((x - 0.03, -0.2, -t / 2), (x + 0.03, 0.2, t / 2 - 0.06), IRON, "z- z+") for x in (-w / 2 + 0.2, 0, w / 2 - 0.2)])
def snail(m, w, d, t): m.box((-0.2, -0.2, -t / 2), (0.2, 0.2, -t / 2 + 0.05), IRON, "z-"); m.tube((0, 0, -t / 2 + 0.05), (0, 0, 0.25), 0.035, STEELY, 8); m.tube((0, -0.07, 0.42), (0, 0.07, 0.42), 0.2, "paint#c22b22@0.12", 16); m.box((-0.03, -0.24, 0.34), (0.03, -0.1, 0.36), "paint#f2efe4@0.1"); m.text("TAKE ONE", (0, -0.073, 0.46), 0.06, CREAM, 0.002, right=(1, 0, 0), fit=0.36)
f.thing("numbers", Frame(-9.4, 7.9, -0.9), 0, 0, 1, 0.42, 0.42, 1.25, snail, build="metalSheet")
m = b.above(-4.7, 3.0, U); m.box((-6.0, 2.95, T - 1.35), (-3.4, 3.1, T - 0.65), IRON); [m.tube((x, 3.02, T - 0.65), (x, 3.02, T - 0.3), 0.02, IRON, 6, caps=False) for x in (-5.6, -3.8)]; m.text("NOW SERVING", (-4.7, 3.102, T - 0.9), 0.15, CREAM, 0.003, right=(-1, 0, 0), fit=2.2); m.text("417", (-4.7, 3.102, T - 1.27), 0.28, "paint#ff5a2a@0!0.9", 0.003, right=(-1, 0, 0), fit=2.2)
for i, (x, y) in enumerate(((-12.6, 5.2), (-3.0, 14.2))):  # high desks to fill in forms, pens on chains
    f.thing("forms", Frame(x, y, (0.9, 0.0)[i]), 0, 0, 1, 1.5, 0.6, 1.08, lambda m, w, d, t: (m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), OAK), m.box((-w / 2 + 0.1, -0.05, -t / 2), (w / 2 - 0.1, 0.05, t / 2 - 0.05), DARKOAK, "z-"), [m.box((u - 0.11, -0.2, t / 2), (u + 0.11, 0.1, t / 2 + 0.01 + 0.02 * (j % 2)), c_, "z-") for j, (u, c_) in enumerate(((-0.5, "paint#efe9d8@0.1"), (-0.15, "paint#d9e3c8@0.1"), (0.2, "paint#efe9d8@0.1"), (0.52, "paint#ead3cc@0.1")))], m.tube((0.0, 0.2, t / 2), (0.05, 0.26, t / 2 + 0.14), 0.008, IRON, 5)))
F = wall("x+", 2.52, 14.2); f.cork(F, 0, 1, 2.0, 1.1, 8); F = wall("x+", 2.52, 5.0); f.notice(F, -0.35, 1, ("ALL FINES", "ARE FINAL"), ("SO ARE WE",)); f.notice(wall("y+", 15.65, -5.0), -1.0, 1, ("APPEALS",), ("THURSDAY", "14.00 TO 14.15"), w=0.5, high=0.72)

vending(h, "vend0", wall("y+", 15.65, 1.9), 0, -0.42, U, 1, "drink"); f.plant(-14.6, 0.4, 1, 1.7, 0.26, 3); f.plant(-6.0, 14.9, 1, 1.4, 0.24, 5); f.bin(Frame(-11.2, 7.6, 0), 0, 0, 1); f.bench(wall("x-", -15.0, 2.2), 0, -0.3, 1, 2.0); f.clock(wall("x+", 2.52, 11.4), 0, 1)

def lampat(x, y, circuit, candela=760, z=None, r=0.3, storey=1): top = {0: U - 0.4, 1: T - 0.3, 2: H - 0.22}[storey]; pendant(kit, b, x, y, top, z or top - 1.0, r, "paint#7a2a2c@0.2", circuit, candela)
for x, y in ((-12.6, 1.4), (-9.6, 3.2), (-5.4, 3.4), (-1.2, 3.4), (-9.0, 8.8), (-3.4, 9.0), (0.6, 8.8), (-3.0, 13.4), (0.6, 13.6)): lampat(x, y, "hall", 700)
for x in (-9.5, -4.8, 0.0): strip(kit, b, Frame(x, -0.2, 0), -1.5, 1.5, 0, TU, "counter", 800, 8, hang=0.6, wide=0.14)
for x in (-9.0, -3.2, 2.6): strip(kit, b, Frame(x, -3.1, 0), -0.9, 0.9, 0, TU, "park0", 500, 7, hang=0.6, wide=0.12)


# Corridor and the offices on the south.

F = wall("y+", -2.28, -5.4); f.notice(F, 2.6, 1, ("WARDEN", "OF THE MONTH"), ("DECEMBER", "NOBODY YET")); f.cork(F, -1.2, 1, 1.8, 1.0, 11); f.bench(F, 0.9, -0.28, 1, 1.4); f.notice(F, 6.6, 1, ("WEAR YOUR", "VEST"), ("AND SMILE",), w=0.5, high=0.72)
bx = (XW, -10.51, -5.58, -4.08); f.lines(Frame(-8.9, -10.5, 0.0), 6.2, 6.3, 1, 800, rows=1, step=4.2, share=1)  # the director
f.desk(Frame(-8.6, -7.7, 0.0), 0, 0, 1, w=1.9, seed=4, papers=4, on=True); f.chair(Frame(-8.1, -6.3, 0.2), 0, 0, 1); f.chair(Frame(-9.2, -6.3, -0.2), 0, 0, 1); f.sofa(wall("x-", XW + 0.05, -6.4), 0, -0.45, 1, 1.9); f.books(wall("x+", -5.58, -7.6), 0, 1, 2.4, 2.1, seed=6)

f.thing("trophy", wall("y+", -4.08, -7.6), 0, -0.3, 1, 0.6, 0.5, 1.75, lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, -t / 2 + 0.95), DARKOAK, "z-"), clamp(m, (0, 0.05, -t / 2 + 1.35), (1, 0, 0), (0, 0, 1), (0, -1, 0), "steel#d2a93c@0.1", 1.2), m.box((-0.2, -d / 2 - 0.01, 0.0), (0.2, -d / 2, 0.06), "steel#d2a93c@0.1", "y+"), small(m, "10000TH CAR", (0, -d / 2 - 0.012, 0.012), 0.04, IRON, (1, 0, 0), fit=0.36))); f.plant(-11.5, -9.9, 1, 1.4, 0.24, 7)
F = wall("x-", XW + 0.05, -9.2); f.notice(F, 0.0, 1, ("ONE SPACE", "ONE CAR"), ("ONE PERMIT",))
# control room: the wall of pictures from every garage of the campus
F = wall("x+", 0.22, -7.6); m = b.on(-0.5, -7.6, U); F.box(m, (-2.3, -0.08, U + 0.95), (2.3, 0, U + 2.95), "paint#24282b@0.25", "y+")
for i in range(12):
    u, z = -1.72 + (i % 4) * 1.14, U + 1.05 + (i // 4) * 0.63; F.box(m, (u - 0.53, -0.11, z), (u + 0.53, -0.08, z + 0.58), IRON, "y+"); lit_ = i not in (3, 6); m.face([F(u - 0.49, -0.112, z + 0.04), F(u + 0.49, -0.112, z + 0.04), F(u + 0.49, -0.112, z + 0.54), F(u - 0.49, -0.112, z + 0.54)], "paint#50666e@0!0.35" if lit_ else "paint#101315@0.05", F.way(0, -1))
    if lit_:
        r = random.Random(i); m.face([F(u - 0.49, -0.114, z + 0.04), F(u + 0.49, -0.114, z + 0.04), F(u + 0.3, -0.114, z + 0.32), F(u - 0.2, -0.114, z + 0.32)], "paint#7f959a@0!0.35", F.way(0, -1)); [m.face([F(u + a, -0.116, z + c), F(u + a + 0.13, -0.116, z + c), F(u + a + 0.13, -0.116, z + c + 0.06), F(u + a, -0.116, z + c + 0.06)], r.choice(("paint#d9dedb@0!0.4", "paint#a04a40@0!0.35", "paint#2c3a42@0!0.2")), F.way(0, -1)) for a, c in [(r.uniform(-0.4, 0.25), r.uniform(0.08, 0.26)) for _ in range(4)]]
for i, y in enumerate((-8.7, -6.4)): f.desk(Frame(-2.3, y, math.pi / 2), 0, 0, 1, w=1.9, seed=20 + i, on=not i, papers=2)
f.cabinet(wall("y+", -4.08, -4.4), 0, 1, 2, 1.35); f.thing("radios", wall("x-", -5.42, -8.6), 0, -0.25, 1, 1.6, 0.45, 0.95, lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), LAMINATE, "z-"), [(m.box((x - 0.05, -0.12, t / 2), (x + 0.05, 0.0, t / 2 + 0.2), IRON, "z-"), m.beam((x + 0.03, -0.06, t / 2 + 0.2), (x + 0.03, -0.06, t / 2 + 0.36), 0.012, 0.012, IRON), m.box((x - 0.02, -0.125, t / 2 + 0.03), (x + 0.0, -0.12, t / 2 + 0.05), "paint#4fd06a@0!0.8", "y+")) for x in (-0.6, -0.36, -0.12, 0.12, 0.36)])); m = b.on(-5.0, -6.2, U); f.notice(wall("x-", -5.42, -6.0), 0, 1, ("RADIO FIRST",), ("THEN RUN",), w=0.5, high=0.7); f.lines(Frame(-2.6, -10.5, 0), 5.2, 6.3, 1, 420, rows=1, step=4.2, share=1)
# kitchen
f.thing("units", wall("x-", 0.38, -7.6), 0, -0.32, 1, 3.2, 0.6, 0.92, pantry(0.4, "paint#8f3b36@0.15", ("coffee", "kettle", "microwave", "plates"))); f.thing("fridge", wall("x-", 0.38, -9.7), 0, -0.36, 1, 0.7, 0.68, 1.75, fridge, build="metalSheet"); f.round(3.6, -8.2, 1, 0.65, 4); f.round(3.8, -5.9, 1, 0.5, 2); lockers(h, "lock1", wall("x+", 5.92, -8.2), -1.7, 1.7, -0.22, U, 1, seed=3, open_=(2,)); f.lines(Frame(3.1, -10.5, 0), 5.0, 6.3, 1, 700, rows=1, step=4.2, share=1)
# lavatories
for who, x0, x1 in (("W", 6.08, 8.42), ("M", 8.58, 11.5)):
    F = wall("y-", -10.51, (x0 + x1) / 2); w2 = (x1 - x0) / 2; stalls(h, f"wc{who}", F, -w2 + 0.04, w2 - 0.04, 0, U, 1); sinks(h, f"sink{who}", wall("x-" if who == "W" else "x+", x0 if who == "W" else x1, -7.0), -0.8, 0.8, 0, U, 1); strip(kit, b, Frame((x0 + x1) / 2, -7.6, math.pi / 2), -0.6, 0.6, 0, TU, "park0", 380, 6, hang=0.9, wide=0.12)
    f.bin(Frame(x1 - 0.35 if who == "W" else x0 + 0.35, -5.9, 0), 0, 0, 1)
strip(kit, b, Frame(8.8, -4.7, 0), -0.6, 0.6, 0, TU, "park0", 300, 6, hang=0.9, wide=0.12)
for u, w_ in ((7.48 - 0.0, "WOMEN"), (10.18, "MEN")): m = b.on(u, -4.8, U); G = wall("y-", -5.32, u); G.box(m, (-0.25 + 0.95, -0.02, U + 1.5), (0.25 + 0.95, 0, U + 1.72), MAROON, "y+"); small(m, w_, G(0.95, -0.022, U + 1.56), 0.09, CREAM, G.way(1, 0), fit=0.45)

# The wardens: briefing room and the room where the permits are printed.
F = wall("x-", 2.76, 7.6); f.board(F, 1, 1.5); m = b.on(3.4, 7.6, U); [small(m, w_, F(-0.1, -0.035, U + z), 0.15, c_, F.way(1, 0), fit=2.5) for w_, z, c_ in (("LAST WEEK 1904 TICKETS", 1.95, "paint#25407a@0.1"), ("ONE CAR TWICE", 1.65, "paint#25407a@0.1"), ("LOT 9  WATCH THE RED TRUCK", 1.35, "paint#a3231e@0.1"))]
for r_ in range(4):
    for c_ in range(4): x, y = 5.6 + r_ * 1.05, 6.0 + c_ * 0.95 + (0.0 if c_ < 2 else 0.35); f.chair(Frame(x, y, math.pi / 2), 0, 0, 1, R0.uniform(-0.15, 0.15), pad="canvas#7a4038@0.2")
lectern(h, "lectern", Frame(4.4, 5.9, -math.pi / 2), 0, 0, U, 1); lockers(h, "lock0", wall("x+", 11.5, 7.6), -2.3, 2.3, -0.22, U, 1, "paint#50606a@0.2", seed=9, open_=(4, 7)); f.lines(Frame(7.1, 4.83, 0), 8.6, 5.4, 1, 700, rows=1, step=4.4, share=1)
f.thing("vests", wall("y-", 4.83, 8.4), 0, -0.3, 1, 2.6, 0.5, 1.75, lambda m, w, d, t: (m.tube((-w / 2, 0, t / 2 - 0.05), (w / 2, 0, t / 2 - 0.05), 0.02, STEELY, 6), [m.tube((x, 0, -t / 2), (x, 0, t / 2 - 0.05), 0.02, STEELY, 6) for x in (-w / 2, w / 2)], [(m.box((x - 0.03, -0.2, t / 2 - 0.8), (x + 0.03, 0.2, t / 2 - 0.12), "canvas#d8d322@0.4"), m.box((x - 0.034, -0.205, t / 2 - 0.55), (x + 0.034, 0.205, t / 2 - 0.49), "paint#d5d8d6@0.1")) for x in [-w / 2 + 0.15 + i * 0.2 for i in range(12)]], [m.box((x - 0.08, -0.15, -t / 2), (x + 0.02, 0.14, -t / 2 + 0.26), IRON, "z-") for x in (-1.0, -0.8, -0.2, 0.0, 0.7, 0.9)]), build="metalSheet")
def printer(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, 0.1), "paint#c9c7bd@0.2", "z-"); m.box((-w / 2, -d / 2 + 0.25, 0.1), (w / 2 - 0.6, d / 2, t / 2), "paint#5b6468@0.2", "z-"); m.tube((-w / 2 + 0.3, -0.25, 0.28), (w / 2 - 0.9, -0.25, 0.28), 0.17, WHITE, 14); [m.box((-w / 2 + 0.5 + i * 0.32, -0.255, 0.25), (-w / 2 + 0.68 + i * 0.32, -0.42, 0.33), c_) for i, c_ in enumerate((MAROON, "paint#2f6d9e@0.2", "paint#4b8a62@0.2", YELLOW))]; m.quad((w / 2 - 0.55, -d / 2 + 0.1, 0.13), (w / 2 - 0.05, -d / 2 + 0.1, 0.13), (w / 2 - 0.05, d / 2 - 0.1, 0.13), (w / 2 - 0.55, d / 2 - 0.1, 0.13), "paint#e6d9b8@0.1", (0, 0, 1)); m.box((w / 2 - 0.55, d / 2 - 0.12, 0.2), (w / 2 - 0.1, d / 2 - 0.08, 0.5), IRON); m.box((w / 2 - 0.5, d / 2 - 0.125, 0.24), (w / 2 - 0.15, d / 2 - 0.12, 0.46), "paint#6fb0a0@0!0.4", "y+")
f.thing("press", Frame(7.6, 13.2, 0), 0, 0, 1, 2.8, 1.1, 1.3, printer, build="metalSheet")
for i, (u, w_) in enumerate(((-1.9, 1.8), (0.1, 1.8), (2.1, 1.8))): f.thing("rolls", wall("x+", 11.5, 13.1), u if abs(u) < 1.4 else u * 0.95, -0.28, 1, w_, 0.5, 2.1, shelving(30 + i))
f.thing("bench", wall("y-", 10.48, 8.6), 0, -0.4, 1, 3.4, 0.75, 0.92, lambda m, w, d, t: (plain_table()(m, w, d, t), [m.tube((x, 0.1, t / 2), (x, 0.1, t / 2 + 0.12), 0.12, c_, 14) for x, c_ in ((-1.4, MAROON), (-1.1, "paint#2f6d9e@0.2"), (-0.8, YELLOW), (1.2, "paint#4b8a62@0.2"))], [m.box((x, -0.25, t / 2), (x + 0.3, -0.02, t / 2 + 0.06), "paint#efe9d8@0.1", "z-") for x in (-0.3, 0.1, 0.5)])); f.lines(Frame(7.1, 10.5, 0), 8.6, 5.1, 1, 700, rows=1, step=4.4, share=1); f.thing("boxes", wall("x-", 2.76, 13.6), 0, -0.4, 1, 1.8, 0.7, 1.1, lambda m, w, d, t: [m.box((x, -0.3 + 0.02 * j, -t / 2 + j * 0.36), (x + 0.5, 0.3, -t / 2 + j * 0.36 + 0.35), "canvas#a38158@0.35", "z-") for j in range(3) for x in ((-0.85, -0.3, 0.25) if j < 2 else (-0.7, 0.05))]); f.notice(wall("y+", 15.65, 9.0), 0.1, 1, ("PRINT", "FEWER"), ("4000 PERMITS", "900 SPACES"), w=0.5, high=0.72)
