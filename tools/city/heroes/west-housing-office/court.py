# The foyer in the cut corner, the court three storeys high, the wall of keys with its catwalks, the galleries. Runs inside model.py.
CL = [F1 - 0.3, F2 - 0.3, F3 - 0.3, RF - 0.25]
f = Fit(h, "hr", UP, CL); on = lambda x, y, k: f.on(k, x, y)
KF = Frame(0, KEY, math.pi)  # the wall of keys, seen from -v; u runs toward -x
TAGS = ("paint#a92d22@0.15", "paint#2f6d9e@0.15", "paint#3f7f5a@0.15", "paint#c8762f@0.15", "paint#dba92a@0.15", "paint#6a4a86@0.15", "paint#e6dfcc@0.12", "paint#2f8a8a@0.15")
HALLS = {1: ("CHAUTAUQUA", "GAILLARDIA", "COLLEGE INN", "TOWER", "JACKSON"), 2: ("BLANCO", "SAN MARCOS", "BEXAR", "SAN JACINTO", "STERRY"), 3: ("BUTLER", "BROGDON", "LANTANA", "LAUREL", "RETAMA")}
def key_boards(k):
    """Five boards a floor, one for each hall: a coloured rail, brass keys on hooks with their tags; the empty hooks are the rooms of those who stayed."""
    r = random.Random(40 + k); z = UP[k]
    for i, name in enumerate(HALLS[k]):
        u0 = 12.45 - 1.66 * i; u1 = u0 - 1.52; mid = (u0 + u1) / 2; m = near_mesh(f"ky{k}", -mid, KEY - 0.12); t = TAGS[(i + 3 * k) % 8]
        sheet(m, KF, -(-u1), z + 0.42, u0, z + 3.05, -0.018, "planks#8d6238@0.12"); KF.box(m, (u1 - 0.02, -0.05, z + 2.86), (u0 + 0.02, -0.018, z + 3.08), t, "y+"); small(m, name, (-mid, KEY + 0.053, z + 2.91), 0.12, IRONB if t == TAGS[6] else CREAM, (-1, 0, 0), fit=1.36, bold=0.16)
        KF.box(m, (u1 - 0.02, -0.04, z + 0.36), (u0 + 0.02, -0.018, z + 0.44), WALNUT, "y+")
        for row in range(12):
            e = z + 2.72 - row * 0.19; sheet(m, KF, u1 + 0.04, e + 0.012, u0 - 0.04, e + 0.024, -0.021, "steel#8d7238@0.2")
            for c in range(11):
                if r.random() < 0.13: continue
                u = u1 + 0.1 + c * 0.132 + r.uniform(-0.004, 0.004); a = r.uniform(-0.012, 0.012); m.face([KF(u - 0.012, -0.026, e + 0.012), KF(u + 0.012, -0.026, e + 0.012), KF(u + 0.012 + a, -0.03, e - 0.075), KF(u - 0.012 + a, -0.03, e - 0.075)], BRASS, KF.way(0, -1)); m.face([KF(u - 0.002 + a, -0.034, e - 0.03), KF(u + 0.04 + a, -0.034, e - 0.036), KF(u + 0.038 + a * 2, -0.034, e - 0.112), KF(u - 0.004 + a * 2, -0.034, e - 0.106)], t if r.random() > 0.06 else TAGS[r.randrange(8)], KF.way(0, -1))
def near_mesh(prefix, x, y):
    return min((p for p in kit.panels if p.name.rsplit(".", 1)[0] == prefix), key=lambda p: math.dist(p.center[:2], (x, y))).mesh((0, 0, 0), True)
for k in (1, 2, 3): key_boards(k)
GRATE = "steel#6f7577@0.35"
for k in (2, 3):  # the slab's edge under the wall, and the catwalk before the keys
    m = near_mesh(f"ky{k}", -7, KEY); sheet(m, KF, 2.1, UP[k] - 0.34, 12.6, UP[k] - 0.02, -0.03, WALNUT)
    sup = ",".join(p.name for p in kit.panels if p.name.startswith(f"ky{k - 1}."))
    for i in range(2): x0 = W1 + 5.25 * i; q = kit.slab(f"cat{k}.{i}", x0, KEY, x0 + 5.25, KEY + 1.25, UP[k], 0.09, "steelDeck", k, GRATE, IRONB, edge=IRONB, supports=sup); b.floors.append((x0, KEY, x0 + 5.25, KEY + 1.25, UP[k], q)); mm = q.mesh((0, 0, 0), True); [mm.beam((x0 + e, KEY + 0.02, UP[k] - 0.75), (x0 + e, KEY + 1.2, UP[k] - 0.1), 0.05, 0.05, IRONB, caps=False) for e in (0.4, 2.6, 4.85)]
    steel = {"steel": True, "top": BRASS, "bars": IRONB}
    for i in range(2): b.rail(f"cat{k}.r{i}", (W1 + 0.05 + 5.2 * i, KEY + 1.22), (W1 + 0.05 + 5.2 * (i + 1), KEY + 1.22), UP[k], k, 1.04, steel)
    for tag, a, c, n in (("w", (W1 + 0.04, KEY + 1.27), (W1 + 0.04, N0), 2), ("e", (E0 - 0.04, KEY + 1.27), (E0 - 0.04, N0), 2), ("n", (W1 + 0.04, N0 - 0.02), (E0 - 0.04, N0 - 0.02), 3)):
        for i in range(n):
            p0, p1 = [(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t) for t in (i / n, (i + 1) / n)]; b.rail(f"gal{k}.{tag}{i}", p0, p1, UP[k], k, 1.04, steel); mx, my = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2; o = {"w": (0.06, 0), "e": (-0.06, 0), "n": (0, -0.04)}[tag]
            m = on(mx - o[0] * 9, my - o[1] * 9, k); q0, q1 = (p0[0] + o[0], p0[1] + o[1]), (p1[0] + o[0], p1[1] + o[1]); wy = (o[0], o[1], 0); i0, i1 = (p0[0] - o[0] * 0.7, p0[1] - o[1] * 0.7), (p1[0] - o[0] * 0.7, p1[1] - o[1] * 0.7)
            for z0, z1, mat in ((UP[k] - 0.34, UP[k] - 0.05, LOB), (UP[k] - 0.05, UP[k] + 0.03, WALNUT)): m.quad((*q0, z0), (*q1, z0), (*q1, z1), (*q0, z1), mat, wy)
            m.quad((*q0, UP[k] - 0.34), (*q1, UP[k] - 0.34), (*i1, UP[k] - 0.3), (*i0, UP[k] - 0.3), LOB, (0, 0, -1)); m.quad((*q0, UP[k] + 0.03), (*q1, UP[k] + 0.03), (*i1, UP[k] + 0.03), (*i0, UP[k] + 0.03), WALNUT, (0, 0, 1))
def ladder(x, k, lean=0.62, top=2.95):
    """A library ladder on a brass rail before the keys."""
    m = on(x, KEY + 0.6, k); z = UP[k]
    for o in (-0.2, 0.2): m.beam((x + o, KEY + 0.1 + lean, z + 0.06), (x + o, KEY + 0.13, z + top), 0.05, 0.03, WALNUT)
    for i in range(1, 10): t = i / 10; m.beam((x - 0.2, KEY + 0.1 + lean * (1 - t), z + 0.06 + (top - 0.06) * t), (x + 0.2, KEY + 0.1 + lean * (1 - t), z + 0.06 + (top - 0.06) * t), 0.05, 0.02, WALNUT, caps=False)
    for x0, x1 in ((-12.5, -3.9),): m.tube((x0, KEY + 0.1, z + 3.13 if k < 3 else z + 3.03), (x1, KEY + 0.1, z + 3.13 if k < 3 else z + 3.03), 0.016, BRASS, 5, caps=False)
ladder(-6.1, 1); ladder(-10.4, 2); ladder(-7.6, 3, 0.55, 2.85)

# ---- The counter: walnut and brass, three places, a bell, the book of rooms.
def counter(m, w, d, t):
    m.box((-w / 2, -d / 2 + 0.1, -t / 2 + 0.1), (w / 2, d / 2 - 0.02, t / 2 - 0.05), WALNUT, "z-"); m.box((-w / 2 + 0.04, -d / 2 + 0.16, -t / 2), (w / 2 - 0.04, d / 2 - 0.06, -t / 2 + 0.1), IRONB, "z- z+"); m.box((-w / 2 - 0.05, -d / 2, t / 2 - 0.05), (w / 2 + 0.05, d / 2, t / 2), "granite#5a4d44@0.1"); n = round(w / 0.62)
    for i in range(n): u0 = -w / 2 + w * i / n; m.box((u0 + 0.05, -d / 2 + 0.075, -t / 2 + 0.2), (u0 + w / n - 0.05, -d / 2 + 0.1, t / 2 - 0.14), "planks#8d6238@0.12", "y+")
    m.box((-w / 2, -d / 2 + 0.06, -t / 2 + 0.1), (w / 2, -d / 2 + 0.1, -t / 2 + 0.14), BRASS, "y+")
CNY = 4.75
ctr = f.thing("counter", Frame(-7.9, CNY, math.pi), 0, 0, 1, 7.6, 0.78, 1.1, counter).name
def on_counter(m, w, d, t):
    for x in (-2.6, 0.1, 2.7):
        m.box((x - 0.27, 0.02, -t / 2 + 0.1), (x + 0.27, 0.06, -t / 2 + 0.42), "paint#26282b@0.1", "z-"); m.box((x - 0.03, 0.03, -t / 2), (x + 0.03, 0.06, -t / 2 + 0.1), IRONB, "z- z+"); m.box((x - 0.22, 0.15, -t / 2), (x + 0.22, 0.3, -t / 2 + 0.02), "paint#d8d6cc@0.1", "z-")
        m.lathe([(0.05, 0.0), (0.045, 0.03), (0.008, 0.045), (0, 0.055)], (x + 0.5, -0.2, -t / 2), BRASS, 8)
    m.box((1.0, -0.26, -t / 2), (1.66, 0.12, -t / 2 + 0.05), "canvas#6b2a2c@0.15", "z-"); [m.box((a, -0.24, -t / 2 + 0.05), (a + 0.3, 0.1, -t / 2 + 0.062), CREAM, "z-") for a in (1.02, 1.34)]
    m.box((-1.75, -0.2, -t / 2), (-1.05, 0.1, -t / 2 + 0.09), "planks#8d6238@0.12", "z-"); [m.box((-1.72 + i * 0.16, -0.17, -t / 2 + 0.09), (-1.6 + i * 0.16, 0.07, -t / 2 + 0.1), TAGS[i], "z-") for i in range(4)]
q = solid(h, "hr.oncounter", Frame(-7.9, CNY, math.pi), 0, 0, F1 + 1.1, 7.4, 0.6, 0.44, 1, "woodFloor", draw=on_counter, supports=ctr); q.kind = "decor"; q.props["kind"] = "decor"
for x in (-10.4, -7.9, -5.3): f.swivel(Frame(x, 3.85, math.pi), 0, 0, 1, 0.3 - x % 0.6)
f.desk(Frame(-11.2, 2.3, 0), 0, 0, 1, w=1.4, seed=4, screen=False)

# ---- The tree of the lost keys: a fir that reaches the first gallery, hung with keys nobody came back for.
TX_, TY_ = -5.0, 8.1
def fir(m, w, d, t):
    r = random.Random(12); b0 = -t / 2; m.lathe([(0.52, 0), (0.6, 0.42), (0.5, 0.46), (0, 0.44)], (0, 0, b0), "canvas#7a2a2c@0.2", 12); m.tube((0, 0, b0 + 0.4), (0, 0, b0 + 1.1), 0.09, "lumber#6a4d33@0.4", 6)
    tiers = [(1.45, 0.75, 1.5), (1.22, 1.6, 1.45), (0.98, 2.45, 1.4), (0.74, 3.25, 1.3), (0.48, 4.0, 1.25)]
    for j, (R0, z0, hh) in enumerate(tiers):
        n = 11; ring_ = [(R0 * (1.0 if i % 2 else 0.78) * math.cos(i * math.pi / n + j), R0 * (1.0 if i % 2 else 0.78) * math.sin(i * math.pi / n + j), b0 + z0 - (0.12 if i % 2 else 0)) for i in range(2 * n)]; tip = (0, 0, b0 + z0 + hh)
        for a, c in zip(ring_, ring_[1:] + ring_[:1]): g = ("canvas#2f4d35@0.3", "canvas#3a5a3e@0.3")[int((a[0] + 5) * 7) % 2]; m.face([a, c, tip], g, (a[0], a[1], 0.6)); m.face([a, c, (0, 0, b0 + z0 + 0.25)], "canvas#22382a@0.4", (0, 0, -1))
        for i in range(14 - 2 * j):
            a = r.uniform(0, math.tau); s_ = r.uniform(0.15, 0.85); R1 = R0 * 0.86 * (1 - s_) + 0.05; z = b0 + z0 + hh * s_ * 0.96; c, s2 = math.cos(a), math.sin(a); px, py = c * (R1 + 0.05), s2 * (R1 + 0.05)
            if i % 3 == 0: m.box((px - 0.022, py - 0.022, z), (px + 0.022, py + 0.022, z + 0.045), "paint#ffdf9e@0!1.0")
            else: m.quad((px + s2 * 0.022, py - c * 0.022, z - 0.13), (px - s2 * 0.022, py + c * 0.022, z - 0.13), (px - s2 * 0.022, py + c * 0.022, z), (px + s2 * 0.022, py - c * 0.022, z), BRASS if i % 3 == 1 else TAGS[r.randrange(8)], (c, s2, 0.2))
    m.lathe([(0.0, -0.16), (0.13, 0.0), (0.0, 0.16)], (0, 0, b0 + 5.35), "paint#ffe3a0@0!0.8", 5)
f.thing("fir", Frame(TX_, TY_, 0), 0, 0, 1, 1.5, 1.5, 5.5, fir, build="woodPost")
rng = random.Random(3)
def parcel(m, w, d, t, c0, c1): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), c0, "z-"); m.box((-0.025, -d / 2 - 0.004, -t / 2), (0.025, d / 2 + 0.004, t / 2 + 0.004), c1, "z-")
for i, (x, y, w_, d_, t_) in enumerate(((-6.3, 8.3, 0.5, 0.4, 0.3), (-5.9, 7.1, 0.4, 0.4, 0.42), (-4.5, 6.75, 0.6, 0.36, 0.24), (-3.8, 8.9, 0.42, 0.42, 0.42))): m = on(x, y, 1); m.box((x - w_ / 2, y - d_ / 2, F1), (x + w_ / 2, y + d_ / 2, F1 + t_), (RED, CREAM, GREEN, BLUE)[i], "z-"); m.box((x - 0.025, y - d_ / 2 - 0.004, F1), (x + 0.025, y + d_ / 2 + 0.004, F1 + t_ + 0.004), (CREAM, RED, YELLOW, CREAM)[i], "z-")

# ---- The floor: a brass key six metres long let into the terrazzo, from the door toward the counter.
def flat(ring, mat, lift=0.006, k=1):
    """A thin inlay, cut where the slabs under it are cut only in so far as it belongs to the slab under its middle."""
    c = (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)); on(*c, k).face([(*p, UP[k] + lift) for p in ring], mat, (0, 0, 1))
AX = Frame(-18.75, 16.35, -math.pi / 4)  # u from the corner door into the house
for i in range(20):
    a0, a1 = math.tau * i / 20, math.tau * (i + 1) / 20
    flat([AX(R * math.cos(a), R * math.sin(a)) for R, a in ((0.95, a0), (1.5, a0), (1.5, a1), (0.95, a1))], "steel#c39c4e@0.1"); flat([AX(R * math.cos(a), R * math.sin(a)) for R, a in ((1.5, a0), (1.62, a0), (1.62, a1), (1.5, a1))], "granite#5a4d44@0.15"); flat([AX(0, 0), AX(0.95 * math.cos(a0), 0.95 * math.sin(a0)), AX(0.95 * math.cos(a1), 0.95 * math.sin(a1))], "granite#8a5a48@0.15")
for i in range(5): u0, u1 = 1.5 + i * 0.94, 1.5 + (i + 1) * 0.94; flat([AX(u0, -0.2), AX(u1, -0.2), AX(u1, 0.2), AX(u0, 0.2)], "steel#c39c4e@0.1")
for u0, u1, v1 in ((4.6, 4.95, 0.85), (5.2, 5.75, 1.0), (5.95, 6.2, 0.7)): flat([AX(u0, 0.2), AX(u1, 0.2), AX(u1, v1), AX(u0, v1)], "steel#c39c4e@0.1")
flat([AX(-4.9, -1.35), AX(-3.05, -1.35), AX(-3.05, 1.35), AX(-4.9, 1.35)], "carpet#3b3a38@0.4", 0.012)
for x0, x1, y0, y1 in ((W1 + 0.1, E0 - 0.1, 5.6, 5.72), (W1 + 0.1, E0 - 0.1, 10.6, 10.72)): [flat([(a, y0), (c, y0), (c, y1), (a, y1)], "granite#5a4d44@0.15") for a, c in zip([x0 + (x1 - x0) * i / 4 for i in range(4)], [x0 + (x1 - x0) * (i + 1) / 4 for i in range(4)])]

# ---- The foyer: a model of the hill with all its halls, seats, notices.
def hill_model(m, w, d, t):
    r = random.Random(5); top = -t / 2 + 0.82; m.box((-w / 2, -d / 2, top - 0.1), (w / 2, d / 2, top), WALNUT); [m.box((x - 0.05, y - 0.05, -t / 2), (x + 0.05, y + 0.05, top - 0.1), WALNUT, "z- z+") for x in (-w / 2 + 0.12, w / 2 - 0.12) for y in (-d / 2 + 0.12, d / 2 - 0.12)]
    steps_ = [(-w / 2 + 0.05, 0.03), (-w / 2 + 0.5, 0.055), (-w / 2 + 0.95, 0.08), (-0.1, 0.105), (0.45, 0.13)]
    for i, (x, zz) in enumerate(steps_): m.box((x, -d / 2 + 0.05 + 0.03 * i, top), (w / 2 - 0.05, d / 2 - 0.05 - 0.04 * i, top + zz), ("paint#8a9a6a@0.2", "paint#93a374@0.2")[i % 2], "z-")
    for i in range(24):
        x, y = -w / 2 + 0.2 + (i % 6) * 0.37 + r.uniform(-0.04, 0.04), -d / 2 + 0.26 + (i // 6) * 0.33 + r.uniform(-0.04, 0.04); zz = max(e for a, e in steps_ if a < x - 0.02); a_, e_, hh = r.uniform(0.09, 0.15), r.uniform(0.07, 0.11), r.uniform(0.07, 0.2)
        m.box((x - a_, y - e_, top + zz), (x + a_, y + e_, top + zz + hh), "paint#e9dfc8@0.1", "z-"); m.box((x - a_ - 0.012, y - e_ - 0.012, top + zz + hh), (x + a_ + 0.012, y + e_ + 0.012, top + zz + hh + 0.02), "paint#b5613c@0.15", "z-")
    m.box((-w / 2, -d / 2 - 0.012, top - 0.09), (-w / 2 + 0.9, -d / 2, top - 0.02), BRASS, "y+")
f.thing("model", Frame(-18.6, 12.3, 0), 0, 0, 1, 2.6, 1.6, 1.15, hill_model)
CL_ = "canvas#5f6d4a@0.2"
f.sofa(Frame(-11.6, 18.72, 0.0), 0, 0, 1, 2.0, CL_); f.sofa(Frame(-10.3, 16.4, -math.pi / 2), 0, 0, 1, 1.9, CL_); f.thing("low", Frame(-12.0, 16.9, 0), 0, 0, 1, 1.1, 0.6, 0.42, low_table); f.plant(-10.2, 18.7, 1, 1.7, 0.24, 7); f.plant(IX0 + 0.45, 10.95, 1, 1.6, 0.24, 9)
flyers(on(-10.2, 15.5, 1), Frame(-9.79, 15.2, -math.pi / 2), 0.9, F1, 11, 1.6, 1.0); f.notice(Frame(-9.79, 15.2, -math.pi / 2), -0.9, 1, "HOME", ("IS A KEY", "AND A NAME"), low=1.25)
A3 = Frame(-17.6, 10.53, math.pi); f.notice(A3, 1.4, 1, "CLOSED", ("FOR THE BREAK", "DEC 20 TO JAN 9"), low=1.25); f.notice(A3, 0.5, 1, "LOST A KEY", ("RING THE BELL",), low=1.25); f.cork(A3, -1.2, 1, 1.7, 1.0, 5)
f.bench(Frame(-20.3, 13.6, math.pi / 2), 0, 0, 1, 1.5); f.clock(Frame(-6.0, N1 - 0.09, 0), 0, 1, 2.55)
f.sofa(Frame(-11.75, 7.7, math.pi / 2), 0, 0, 1, 1.9, "canvas#7a3a34@0.2"); f.thing("low", Frame(-10.5, 7.7, math.pi / 2), 0, 0, 1, 1.0, 0.55, 0.42, low_table); f.bench(Frame(-7.6, 10.2, 0), 0, 0, 1, 1.8)
def hanging(words, x, y, z, w, turn=0.0):
    """A sign on two rods under the first catwalk."""
    m = on(x, KEY + 0.5, 2); F_ = Frame(x, y, turn); F_.box(m, (-w / 2, -0.02, z), (w / 2, 0.02, z + 0.36), IRONB); small(m, words, (*F_(0, -0.024), z + 0.08), 0.19, "paint#e9d9a8@0.05", F_.way(1, 0), fit=w - 0.3, bold=0.17); [m.tube((*F_(u, 0), z + 0.36), (*F_(u, 0), UP[2] - 0.08), 0.01, BRASS, 4, caps=False) for u in (-w / 2 + 0.2, w / 2 - 0.2)]
hanging("KEYS AND ROOMS", -7.9, KEY + 1.18, F1 + 2.72, 3.0, math.pi)
def wainscot(F, u0, u1, k, high=1.05):
    """Walnut boards along a wall seen from -v, with a rail on top."""
    n = max(1, round((u1 - u0) / 3.3))
    for i in range(n):
        a, c = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n; m = on(*F((a + c) / 2, -0.4), k); z = UP[k]; sheet(m, F, a, z, c, z + high, -0.014, WALNUT); F.box(m, (a, -0.04, z + high), (c, 0, z + high + 0.05), "planks#8d6238@0.12", "x- x+ y+")
        for j in range(4): e = a + (c - a) * j / 4; sheet(m, F, e + 0.09, z + 0.2, e + (c - a) / 4 - 0.09, z + high - 0.13, -0.02, "planks#8d6238@0.12")
wainscot(Frame(0, 10.52, math.pi), 14.7, 21.1, 1); wainscot(Frame(-9.78, 0, -math.pi / 2), -19.2, -13.1, 1); wainscot(Frame(0, N1 - 0.08, 0), -6.9, -2.4, 1)
