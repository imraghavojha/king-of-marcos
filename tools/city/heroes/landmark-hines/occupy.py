# Set `occupied`: the army has billeted its drummers and trumpeters here. Runs inside model.py after outside.py.
RED_, GOLD, HIDE, BRASS = "canvas#8a2a26@0.25", "canvas#c9973a@0.2", "canvas#e3d3b0@0.2", "paint#c9a13d@0.05"
def fire(name, x, y, z, k=0): m = thing(f"fire.{name}", O, x, y, k, 0.55, 0.55, 1.05, kind="column", build="steelColumn", z=z); [m.beam((0.22 * math.cos(a), 0.22 * math.sin(a), 0), (0.12 * math.cos(a), 0.12 * math.sin(a), 0.65), 0.03, 0.03, IRON, caps=False) for a in (0.5, 2.6, 4.7)]; m.lathe([(0.12, 0.62), (0.29, 0.92)], (0, 0, 0), IRON, 8); m.lathe([(0.27, 0.86), (0.1, 1.02), (0.0, 1.05)], (0, 0, 0), EMBER, 7); kit.light((x, y, z + 1.7), "#ff9a4a", 170, 8, "occupied", flicker=0.3)
def tub(m, x, y, z, r, hh, body, n=14):
    """A field drum: hoops, a hide, the zigzag of the cords."""
    m.lathe([(r, 0.05), (r, hh - 0.05)], (x, y, z), body, n); [m.lathe([(r + 0.02, a), (r + 0.02, a + 0.06)], (x, y, z), WOOD, n) for a in (0.0, hh - 0.06)]; m.lathe([(r + 0.02, hh), (0, hh)], (x, y, z), HIDE, n); P = lambda i, zz: (x + (r + 0.012) * math.cos(i * math.pi / 7), y + (r + 0.012) * math.sin(i * math.pi / 7), z + zz)
    [m.beam(P(i, 0.06 if i % 2 else hh - 0.06), P(i + 1, hh - 0.06 if i % 2 else 0.06), 0.012, 0.012, HIDE, caps=False) for i in range(14)]
def drum(name, x, y, k, r=0.3, hh=0.55, body=RED_, z=None, two=True): m = thing(f"drum.{name}", O, x, y, k, 2 * r, 2 * r, hh, kind="column", build="woodPost", z=z); tub(m, 0, 0, 0, r, hh, body); [m.beam((-r * 0.6, o * 0.05, hh + 0.02), (r * 0.7, o * 0.16, hh + 0.02), 0.022, 0.022, WOOD) for o in ((-1, 1) if two else ())]
def greatdrum(name, x, y, k, z, turn=0.0):
    """As tall as a man, on a cradle; the beaters lean on it. Its hide faces -y before `turn`."""
    m = thing(f"great.{name}", O, x, y, k, 1.9, 1.3, 2.1, turn, z=z); r, c = 0.88, 1.18; ring = [(r * math.cos(i * math.tau / 18), r * math.sin(i * math.tau / 18)) for i in range(18)]
    for (a, e), (p, q) in zip(ring, ring[1:] + ring[:1]): m.quad((a, -0.45, c + e), (p, -0.45, c + q), (p, 0.45, c + q), (a, 0.45, c + e), RED_, (a + p, 0, e + q))
    [m.face([(a, o * 0.455, c + e) for a, e in ring], HIDE, (0, o, 0)) for o in (-1, 1)]; [m.face([(a * 0.42, -0.46, c + e * 0.42) for a, e in ring], "paint#8a2a26@0.2", (0, -1, 0)), m.face([(a * 0.3, -0.465, c + e * 0.3) for a, e in ring], HIDE, (0, -1, 0))]; [m.tube((a * 1.02, y_, c + e * 1.02), (p * 1.02, y_, c + q * 1.02), 0.035, WOOD, 5, caps=False) for y_ in (-0.45, 0.45) for (a, e), (p, q) in zip(ring, ring[1:] + ring[:1])]
    for y_ in (-0.35, 0.35): m.beam((-0.95, y_, 0.06), (0.95, y_, 0.06), 0.1, 0.12, WOOD); [m.beam((sx * 0.9, y_, 0.1), (sx * 0.72, y_, 0.75), 0.09, 0.09, WOOD, up=(0, 1, 0)) for sx in (-1, 1)]
    [m.beam((sx * 0.85, -0.62, 0.02), (sx * 0.62, -0.5, 1.05), 0.03, 0.03, WOOD, up=(0, 1, 0)) for sx in (-1, 1)]; [ball(m, sx * 0.62, -0.5, 1.1, 0.08, GOLD, 7) for sx in (-1, 1)]
def trumpet(m, p, d, long=1.15):
    """A long natural trumpet from p along d, with its pennon."""
    e = tuple(p[i] + d[i] * long for i in range(3)); m.tube(p, e, 0.014, BRASS, 6); r0 = 0.015
    for t0, t1, a, c in ((1.0, 1.12, 0.018, 0.035), (1.12, 1.2, 0.035, 0.085)):
        A, B_ = [tuple(p[i] + d[i] * long * t for i in range(3)) for t in (t0, t1)]; u = (-d[1], d[0], 0) if abs(d[2]) < 0.95 else (1, 0, 0); l = math.hypot(*u[:2]) or 1; u = (u[0] / l, u[1] / l, 0); v = (d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]); q = lambda c0, r, i: tuple(c0[j] + r * (u[j] * math.cos(i * math.pi / 4) + v[j] * math.sin(i * math.pi / 4)) for j in range(3))
        for i in range(8): f_ = [q(A, a, i), q(A, a, i + 1), q(B_, c, i + 1), q(B_, c, i)]; nn = tuple(u[j] * math.cos((i + 0.5) * math.pi / 4) + v[j] * math.sin((i + 0.5) * math.pi / 4) for j in range(3)); m.quad(*f_, BRASS, nn); m.quad(*f_, BRASS, tuple(-w for w in nn))
def horns(name, x, y, k, turn=0.0, n=6, z=None):
    m = thing(f"horns.{name}", O, x, y, k, 1.9, 0.6, 1.5, turn, z=z); [m.beam((sx * 0.9, y_, 0), (sx * 0.9, 0, 1.45), 0.06, 0.06, WOOD, up=(1, 0, 0)) for sx in (-1, 1) for y_ in (-0.26, 0.26)]; m.beam((-0.95, 0, 1.4), (0.95, 0, 1.4), 0.07, 0.07, WOOD); m.beam((-0.92, -0.18, 0.4), (0.92, -0.18, 0.4), 0.05, 0.05, WOOD)
    for i in range(n): x_ = -0.75 + 1.5 * i / (n - 1); trumpet(m, (x_, -0.26, 0.42), (0, 0.17, 0.985)); m.face([(x_ + 0.02, -0.1, 1.25), (x_ + 0.2, -0.1, 1.25), (x_ + 0.2, -0.17, 0.75), (x_ + 0.11, -0.16, 0.85), (x_ + 0.02, -0.17, 0.75)], RED_ if i % 2 else GOLD, (0, -1, 0.1)); m.face([(x_ + 0.02, -0.1, 1.25), (x_ + 0.2, -0.1, 1.25), (x_ + 0.2, -0.17, 0.75), (x_ + 0.11, -0.16, 0.85), (x_ + 0.02, -0.17, 0.75)], RED_ if i % 2 else GOLD, (0, 1, -0.1))
def pallet(name, x, y, k, turn=0.0, seed=0):
    """A straw bed: sacking, straw, a red cloak for a blanket, boots."""
    m = thing(f"straw.{name}", O, x, y, k, 0.95, 2.0, 0.24, turn); m.box((-0.46, -0.98, 0), (0.46, 0.98, 0.15), "canvas#b39a5e@0.4", "z-"); m.box((-0.42, -0.95, 0.15), (0.42, 0.3, 0.2), (RED_, "canvas#5a5348@0.3", "canvas#6f5a3a@0.3")[seed % 3], "z-"); m.box((-0.3, 0.5, 0.15), (0.3, 0.88, 0.26), "canvas#c9b88a@0.3", "z-"); r_ = random.Random(seed)
    [m.beam((sx * 0.46, y_, 0.02), (sx * (0.52 + 0.12 * r_.random()), y_ + r_.uniform(-0.14, 0.14), 0.015), 0.02, 0.012, "canvas#cdb673@0.3", caps=False) for sx in (-1, 1) for y_ in (-0.8, -0.4, 0.1, 0.5)]; [m.box((0.2 + i * 0.12, -1.16, 0), (0.29 + i * 0.12, -0.99, 0.22), "canvas#4a3222@0.3", "z-") for i in range(2)]
def hung(name, x, y, z, w, tall, host, seed, turn=0.0): p = kit.panel(f"oc.flag.{name}", "rail", "railing", (x, y, z - tall / 2), turn, 0, (w, tall, 0.05), 2, set=OC, supports=host, surface="cloth", health=50); m = p.mesh((x, y, z), True); banner(m, (0, 0, 0), w, tall, (1, 0, 0), (0, -1, 0), rows=6, belly=0.03, seed=seed)
near = lambda pre, x, y: min((p for p in kit.panels if p.name.startswith(pre)), key=lambda p: math.dist(p.center[:2], (x, y))).name

# The hall: drums in rows below the picture, banners from the gallery, a breastwork towards the glass.
for i in range(5): drum(f"f{i}", 0.7 + i * 0.95, -16.8 + 0.12 * (i % 2), 1, 0.3, 0.55, RED_ if i % 2 else "canvas#31506a@0.2")
[drum(f"g{i}", 4.4 + 0.75 * (i % 2), -11.4 + 0.75 * (i // 2), 1, 0.27, 0.45, GOLD if i % 2 else RED_, two=i != 2) for i in range(3)]
hung("h0", 8.0, -10.93, U - 0.1, 1.7, 2.3, near("rl.g0", 8, -11), 1); hung("h1", 12.6, -10.93, U - 0.1, 1.7, 2.3, near("rl.g1", 12.6, -11), 2); cover("a", O, 11.6, -11.9, 1, 2.4, math.pi); fire("hall", 5.9, -12.1, S_, 1); horns("hall", 14.4, -14.6 + 0.0, 1, -q90) if False else horns("hall", 1.4, -14.9 - 0.2, 1, 0.0, 5) if False else None; horns("hall", 12.3, -11.9 + 1.9, 1, 0.0) if False else None
# The billet: straw in the passage upstairs, in the cellar hall and round the band room; a horn rack at every bed.
[pallet(f"u{i}", 16.25, -9.9 + i * 2.35, 2, math.pi if i % 2 else 0.0, i) for i in range(3)]; [pallet(f"c{i}", 13.0 + 1.15 * i, -3.9, 0, 0.06 * i, i + 1) for i in range(3)]; [pallet(f"b{i}", 19.7, 8.2 + 1.2 * i if i else 7.0, 0, q90, i + 2) for i in range(3)]; horns("cell", 12.2, -11.0 + 0.5, 0, 0.1); fire("cell", 14.6, -6.4 + 0.2, G)
for i in range(4): drum(f"r{i}", 13.8 + 0.8 * i, 10.7, 0, 0.32, 0.6, (RED_, GOLD, "canvas#31506a@0.2", RED_)[i])
horns("band", 11.0, 6.2, 0, -q90); greatdrum("band", 18.0, 10.6, 0, G); arms("s", O, -12.3, -7.4, 1, -q90); drum("v0", -14.8, -3.4, 1, 0.3, 0.55); fire("vest", -14.6, -11.6, S_, 1)
flag("a", lab.Frame(FX0 + T - 0.02, 0, -q90), 16.9, 0.0, 1, 1, 1.4, 2.8, seed=3); flag("b", O, 13.2, CN - 0.09, 2, -1, 1.2, 2.4, seed=4) if False else None; flag("c", lab.Frame(20.97, 0, q90), 8.6, 0, 0, 1, 1.4, 2.6, seed=5); flag("d", O, 1.6, CS + 0.08, 1, 1, 1.2, 2.6, seed=6) if False else None
# Outside: a wall of shields on the forecourt, fires, the great drum on the terrace, trumpeters in the tower.
def shields(name, x, y, z, turn, n, st=0):
    m = thing(f"shield.{name}", O, x, y, st, n * 0.62, 0.7, 1.35, turn, z=z)
    for i in range(n): u = -n * 0.31 + 0.31 + i * 0.62; q = [(u - 0.29, 0.1), (u + 0.29, 0.1), (u + 0.29, 1.2 + 0.05 * (i % 2)), (u, 1.42), (u - 0.29, 1.2 + 0.05 * (i % 2))]; yy = lambda c, d: -0.3 + 0.16 * c + d; [m.face([(a, yy(c, d), c) for a, c in q], mat, (0, o, 0)) for o, d, mat in ((-1, 0, RED_), (1, 0.03, "planks#7a5a3a@0.35"))]; m.face([(u - 0.1, yy(0.75, -0.012), 0.75), (u, yy(0.6, -0.012), 0.6), (u + 0.1, yy(0.75, -0.012), 0.75), (u, yy(0.9, -0.012), 0.9)], GOLD, (0, -1, 0)); m.beam((u, 0.0, 0.95), (u, 0.33, 0.02), 0.05, 0.05, WOOD)
    m.beam((-n * 0.31, 0.02, 0.75), (n * 0.31, 0.02, 0.75), 0.06, 0.06, WOOD)
shields("a", 3.2, -20.0, PZ, 0.0, 5); shields("b", 12.4, -19.9, PZ, 0.0, 4); shields("t", 20.6, -17.75, S_, 0.0, 5, 1); shields("e", 27.6, 3.6, gz(27.6, 3.6) - 0.15, q90, 5); shields("n", 5.0, 15.8, gz(5.0, 15.8) - 0.12, math.pi, 5)
fire("f0", 1.0, -21.0, PZ); fire("f1", 13.6, -21.0, PZ); fire("t", 17.0, -14.9 + 0.4, S_, 1); fire("n", 10.8, 13.2, gz(10.8, 13.2)); fire("s", -27.5, 0.9, PZ); fire("e", 26.9, -2.4, gz(26.9, -2.4)); greatdrum("t", 21.0, -16.4, 1, S_)
horns("tow", -14.6, 19.6, 2, math.pi, z=U); fire("tow", -13.35, 12.7, U, 2); drum("tow", -16.4, 19.2, 2, 0.3, 0.55)
[cover(f"r{i}", O, x, -12.0, 2, 2.4, 0.0) for i, x in enumerate((-19.6, -9.4))]; fire("r", -14.2, -10.6, U, 3)
for nm, x, z, h_ in (("w0", -11.0, 6.4, "ws"), ("w1", -15.9, 6.4, "ws")): flag(nm, O, x, Y0, 1, -1, 1.3, 3.0, z=z, seed=int(-x))
flag("tn", O, -16.45 + 0.05, TY, 1, 1, 0.9, 3.4, z=6.4, seed=8); flag("nn", O, 10.95 + 0.0, Y1, 1, 1, 0.9, 3.4, z=6.2, seed=9) if False else None
