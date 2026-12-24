# Stairs, furniture, signs, lamps and the occupation of Encino. Runs inside model.py, after the walls between rooms.
rnd = random.Random(1987)
TURN = {"x-": math.pi / 2, "x+": -math.pi / 2, "y-": math.pi, "y+": 0.0}
def wall(side, at, a):
    """A frame on a wall of a room: its back is the wall, -v looks into the room, u runs along it from the point `a`."""
    return Frame(at, a, TURN[side]) if side[0] == "x" else Frame(a, at, TURN[side])
def room(x0, y0, x1, y1, front):
    """A frame on the front wall of a room, v running away from it. Returns it with the room's width and depth."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return {"x-": (Frame(x0, cy, -math.pi / 2), y1 - y0, x1 - x0), "x+": (Frame(x1, cy, math.pi / 2), y1 - y0, x1 - x0), "y-": (Frame(cx, y0, 0.0), x1 - x0, y1 - y0), "y+": (Frame(cx, y1, math.pi), x1 - x0, y1 - y0)}[front]
at_ = lambda k: (lambda x, y: b.on(x, y, LEVELS[k]))
CEILING = lambda k: LEVELS[k] + 3.4
count = {"n": 0}
def tag(what): count["n"] += 1; return f"{what}{count['n']}"
def lines(F, w, d, k, circuit, candela=1300, rows=2, step=3.2, high=None, on_=True):
    """Lines of light hung under the ceiling, across the way people look."""
    z = high or CEILING(k); n = max(1, round(d / step))
    for i in range(n):
        for j in range(rows):
            c = (j - (rows - 1) / 2) * w / rows; strip(kit, b, F, c - min(1.2, w / rows / 2 - 0.3), c + min(1.2, w / rows / 2 - 0.3), d * (i + 0.5) / n, z, circuit, candela, 9, hang=0.0, light=on_ and (i + j) % 2 == 0, wide=0.16)

def classroom(box, k, front, number, rows=4, cols=3, words=None, circuit=None, down=False, seed=1, clear=1.2):
    x0, y0, x1, y1 = box; F, w, d = room(*box, front); z = LEVELS[k]; m = at_(k); mid = m(*F(0, 1.0))
    whiteboard(F, mid, -min(2.9, w / 2 - 0.6), min(2.9, w / 2 - 0.6), 0.0, z, 1); (screen(mid, Frame(*F(0, 0), F.angle + math.pi), 0, 0, z) if down else None); projector(b.above(*F(0, 3.2), z), F, 0, 3.2, CEILING(k))
    G_ = Frame(*F(w * 0.3, 1.5), F.angle + math.pi); solid(h, tag("tdesk"), G_, 0, 0, z, 1.5, 0.7, 0.76, k, draw=lambda q, a, e, t: (q.box((-a / 2, -e / 2, t / 2 - 0.04), (a / 2, e / 2, t / 2), OAK), q.box((-a / 2 + 0.04, e / 2 - 0.06, -t / 2), (a / 2 - 0.04, e / 2 - 0.03, t / 2 - 0.04), DARKOAK, "z- z+"), q.box((a / 2 - 0.42, -e / 2 + 0.04, -t / 2), (a / 2 - 0.04, e / 2 - 0.06, t / 2 - 0.04), DARKOAK, "z- z+"), q.box((-a / 2 + 0.03, -e / 2 + 0.04, -t / 2), (-a / 2 + 0.07, e / 2 - 0.06, t / 2 - 0.04), DARKOAK, "z- z+"), q.box((-0.5, -0.1, t / 2), (-0.14, 0.14, t / 2 + 0.02), "paint#26282b@0.1", "z-")))
    dv = min(1.55, (d - 3.9) / max(rows - 1, 1)); du = (w - 1.4 - clear) / cols + 0.02
    tables(m, F, -(cols - 1) * du / 2 - (clear - 0.9) / 2, 3.1, z, rows, cols, du, dv, min(1.5, du - 0.45), seed, top=(LAMINATE, OAK)[seed % 2])
    side = Frame(*F(-w / 2, 0), F.angle + math.pi / 2)
    clock(mid, Frame(*F(w / 2 - 1.0, 0.0), F.angle + math.pi), 0, 0, z); lines(F, w, d, k, circuit or f"encino{k}")
    basket(mid, *F(-w / 2 + 0.4, 0.5), z); basket(mid, *F(-w / 2 + 0.75, 0.45), z, "paint#33507a@0.2")
    return F, w, d

def office(box, k, wallside, seed, shelf=True, guests=2, on_=False, occupied=False, hang=None):
    """One person's room: desk under the window wall, books, cabinets, two chairs for visitors, something of their own."""
    x0, y0, x1, y1 = box; F, w, d = room(*box, wallside); z = LEVELS[k]; r = random.Random(seed); q = lambda u, v: F(u, v); m = at_(k)
    D = Frame(*F(w * 0.12 * (1 if seed % 2 else -1), 2.2), F.angle + (0 if seed % 3 else math.pi / 2)); desk(h, tag("desk"), D, 0, 0, z, k, seed=seed, on=on_, papers=2 + seed % 4)
    for i in range(guests): chair(m(*F(0, 3.6)), F, (i - 0.5) * 0.8 + r.uniform(-0.1, 0.1), 3.7 + r.uniform(-0.1, 0.2), z, r.uniform(-0.4, 0.4), pad="canvas#6b3b35@0.2")
    side = 1 if seed % 2 else -1; S = Frame(*F(side * w / 2, 0), F.angle - side * math.pi / 2)
    if shelf:
        books(h, tag("shelf"), S, side * -(d - 2.2), 0, z, 1.9, 2.05, k, seed=seed + 3, full=0.6)
    cabinet(h, tag("cab"), Frame(*F(-side * w / 2, 0), F.angle + side * math.pi / 2), side * (d - 1.5), 0, z, k, 2, 1.0 + 0.35 * (seed % 2), ("paint#8b8a80@0.2", "paint#6d6455@0.2", "paint#4f5a5c@0.2")[seed % 3])
    plant(m(*F(side * -1.0, 0.7)), *F(-side * (w / 2 - 0.45), 0.6), z, 1.0 + 0.3 * (seed % 3), 0.17, seed) if seed % 3 != 1 else None
    way = F.way(-side, 0); poster(m(*F(side * w / 4, hang or 1.6)), Frame(*F(side * w / 2, hang or 1.6), math.atan2(way[0], -way[1])), 0, 0, z, [("RIVERS", "OF TEXAS"), ("READ",), ("FIELD DAY",), ("HILL COUNTRY",), ("NIGHT SKY",)][seed % 5], [("COLORADO", "GUADALUPE", "BLANCO"), ("EVERY DAY",), ("OCTOBER 9",), ("WILDFLOWERS",), ("OBSERVATORY", "FRIDAYS")][seed % 5]) if not shelf or seed % 2 else cork(*F(side * w / 2, hang or 1.3), z, (round(way[0]), round(way[1])), 1.0, 0.8, seed)
    strip(kit, b, F, -0.6, 0.6, d * 0.32, CEILING(k), f"encino{k}", 800, 7, 0.0, seed % 2 == 0, 0.16); strip(kit, b, F, -0.6, 0.6, d * 0.72, CEILING(k), f"encino{k}", 800, 7, 0.0, False, 0.16)

def notice(x, y, z, face, title, lines=()): poster(b.on(x + face[0] * 0.4, y + face[1] * 0.4, z), Frame(x, y, math.atan2(face[0], -face[1])), 0, 0, z, title, lines, low=1.26)
def cork(x, y, z, face, w=1.8, high=1.1, seed=1):
    F = Frame(x, y, math.atan2(face[0], -face[1])); pins(b.on(x + face[0] * 0.4, y + face[1] * 0.4, z), F, 0, 0, z, w, high, seed, low=1.26)
def sign(side, at, a, k, number, words=None): F = wall(side, at, a); room_sign(at_(k)(*F(0, -0.5)), F, 0, 0, LEVELS[k], number, words)
def bank(side, at, a0, a1, k, **more):
    """Lockers along a wall between two marks."""
    c = (a0 + a1) / 2; w = abs(a1 - a0); lockers(h, tag("lockers"), wall(side, at, c), -w / 2, w / 2, 0, LEVELS[k], k, seed=count["n"], **more)
def bench(F, k, w=1.8, cloth=None):
    def draw(m, a, d, t): m.box((-a / 2, -d / 2, t / 2 - 0.07), (a / 2, d / 2, t / 2), cloth or OAK); [m.box((x - 0.04, -d / 2 + 0.03, -t / 2), (x + 0.04, d / 2 - 0.03, t / 2 - 0.07), IRON, "z- z+") for x in (-a / 2 + 0.25, a / 2 - 0.25)]
    solid(h, tag("bench"), F, 0, 0, LEVELS[k], w, 0.42, 0.46, k, draw=draw)

# ---- The two closed stairs, one of them on to the roof.
for k, (z0, z1) in enumerate(((G, U), (U, T))): stair(h, f"sa{k}", *SA, z0, z1, k, (0, -1), tread="concrete#a9a294@0.3", side="paint#8f8168@0.2"); stair(h, f"sb{k}", *SB, z0, z1, k, (0, 1), tread="concrete#a9a294@0.3", side="paint#8f8168@0.2")
stair(h, "sb2", *SB, T, ROOF, 2, (0, 1), tread="concrete#a9a294@0.3", side="paint#8f8168@0.2")
for name, w, k, z in (("sa", WA, 1, U), ("sa", WA, 2, T), ("sb", WB, 1, U), ("sb", WB, 2, T)):
    for j, x in enumerate((w[0] - 0.05, w[2] + 0.05)): b.rail(f"{name}{k}.r{j}", (x, w[1]), (x, w[3]), z, k, 1.05, RAIL)
    y = w[1] - 0.05 if name == "sa" else w[3] + 0.05; b.rail(f"{name}{k}.r2", (w[0], y), (w[2], y), z, k, 1.05, RAIL)
for k in range(3):
    for (x, y, d) in ((SA[0], -15.12, 0.0), (SB[0], 21.72, 0.0)):
        m = b.on(x, y, LEVELS[k]); exit_sign(m, x, y, LEVELS[k] + 2.95, d)
        F = Frame(x + 1.75, y, 0.0 if y > 0 else math.pi); m.text(("GROUND", "SECOND FLOOR", "THIRD FLOOR")[k], (x, y - 0.13 if y > 0 else y + 0.13, LEVELS[k] + 3.03), 0.1, MAROON, 0.002, right=(1 if y > 0 else -1, 0, 0), fit=2.0)
for x, y in (SA, SB): kit.light((x, y, U + 3.5), "#e8f0ff", 500, 8, "stairs"); kit.light((x, y, G + 3.2), "#e8f0ff", 500, 8, "stairs"); kit.light((x, y, T + 3.2), "#e8f0ff", 500, 8, "stairs")

# ---- The lecture halls: thirteen rows that climb a storey, with a way out at the top on the second floor.
def lecture(tag_, y0, y1, number, seed):
    F = Frame(0.08, (y0 + y1) / 2, -math.pi / 2); w = y1 - y0 - 0.16; a = w / 2  # u runs along the rows, v up the hall
    mirror = 1 if tag_ == "A" else -1; CARPETS = "carpet#5b3135@0.25" if tag_ == "A" else "carpet#34454f@0.25"; RUNNER = "carpet#7d4f44@0.25" if tag_ == "A" else "carpet#6f8288@0.25"
    third = w / 3; rakers = []
    for i in range(3):  # walls under the upper rows, each under one row
        for r in range(8, ROWS):
            if i == 2 or r == 10: continue
            top = G + RISE * (r + 1) - 0.32; u = -a + third * (i + 1); c = F(u, FIRST + DEEP * (r + 0.5)); q = kit.panel(f"rake{tag_}.{i}.{r}", "partition", "block", (*c, (G + top) / 2), F.angle + math.pi / 2, 0, (DEEP, top - G, 0.2), 0); m = q.mesh(None, True)
            m.box((-DEEP / 2, -0.1, -(top - G) / 2), (DEEP / 2, 0.1, (top - G) / 2), "block#b9b2a2@0.3", "z- z+")
    for r in range(ROWS):
        z = G + RISE * (r + 1); v0, v1 = FIRST + DEEP * r, FIRST + DEEP * (r + 1); deep = z - G if r < 8 else 0.32
        for i in range(3):
            u0, u1 = -a + third * i, -a + third * (i + 1); xs = sorted((F(u0, v0), F(u1, v1))); p0, p1 = F(u0, v0), F(u1, v1); bx = (min(p0[0], p1[0]), min(p0[1], p1[1]), max(p0[0], p1[0]), max(p0[1], p1[1]))
            p = kit.slab(f"tier{tag_}.{r}.{i}", *bx, z, deep, "concrete" if r < 8 else "slab", 0 if r < 8 else 1, CARPETS, None if r < 8 else "block#aaa392@0.3", kind="floor"); b.floors.append((*bx, z, p)); m = p.mesh((0, 0, 0), True)
            m.face([F(u0, v0, z - RISE), F(u1, v0, z - RISE), F(u1, v0, z), F(u0, v0, z)], "paint#6d6455@0.2", F.way(0, -1)); m.face([F(u0, v0 - 0.001, z - 0.035), F(u1, v0 - 0.001, z - 0.035), F(u1, v0 - 0.001, z), F(u0, v0 - 0.001, z)], "steel#a39c8c@0.2", F.way(0, -1))
        for u0, u1 in ((-a, -a + 1.15), (a - 1.15, a), (-0.6, 0.6)):  # half steps in the three aisles, with a small light in every other one
            m = b.on(*F((u0 + u1) / 2, v0 - 0.2), z - RISE); F.box(m, (u0, v0 - 0.42, z - RISE), (u1, v0, z - RISE / 2), CARPETS, "z-")
            # One runner up the whole aisle: over every tread and down every riser without a gap, a bronze edge on each step.
            e, w0, w1 = 0.006, u0 + 0.13, u1 - 0.13; q = b.on(*F((u0 + u1) / 2, v0 + 0.3), z); half = z - RISE / 2; end = v1 - 0.42 if r < ROWS - 1 else v1
            for g, v, z0, z1 in ((m, v0 - 0.42 - e, z - RISE + (e if r else 0), half + e), (q, v0 - e, half + e, z + e)): g.face([F(w0, v, z0), F(w1, v, z0), F(w1, v, z1), F(w0, v, z1)], RUNNER, F.way(0, -1)); F.box(g, (w0, v - 0.006, z1 - 0.022), (w1, v + 0.03, z1 + 0.003), "steel#8d7448@0.2", "x- x+ y+ z-")
            for g, z_, va, vb in ((m, half + e, v0 - 0.42 - e, v0 - e), (q, z + e, v0 - e, end - e)): g.face([F(w0, va, z_), F(w1, va, z_), F(w1, vb, z_), F(w0, vb, z_)], RUNNER, (0, 0, 1))
            if r % 2: F.box(m, ((u0 + u1) / 2 - 0.12, v0 - 0.436, z - RISE + 0.05), ((u0 + u1) / 2 + 0.12, v0 - 0.42, z - RISE + 0.09), "paint#ffdca0@0!0.6")
        for side in (-1, 1):
            lo, hi = (0.62, a - 1.17); c = side * (lo + hi) / 2; m = b.on(*F(c, v0 + 0.5), z)
            def counter(q, W, d, t):
                q.box((-W / 2, -d / 2 - 0.01, t / 2 - 0.03), (W / 2, d / 2 + 0.13, t / 2), LAMINATE); q.box((-W / 2, -d / 2, -t / 2), (W / 2, -d / 2 + 0.03, t / 2 - 0.03), DARKOAK, "z- z+")
                for e in (-W / 2, W / 2 - 0.03): q.box((e, -d / 2, -t / 2), (e + 0.03, d / 2, t / 2 - 0.03), DARKOAK, "z- z+")
            solid(h, f"row{tag_}.{r}.{side}", Frame(*F(c, v0 + 0.09), F.angle), 0, 0, z, hi - lo, 0.17, 0.74, 0 if r < 8 else 1, draw=counter)
            seats(m, F, side * lo, side * hi, v0 + 0.62, z, seed=seed * 50 + r * 2 + side)
    m = at_(0)(*F(0, 1.2)); z = G; whiteboard(F, m, -3.4, 3.4, 0.0, z, 1); screen(m, Frame(*F(0, 0), F.angle + math.pi), 0, 0, z + 1.1, 4.4, 2.3, 4.4); lectern(h, f"lectern{tag_}", Frame(*F(2.4 * mirror, 1.9), F.angle), 0, 0, z, 0)
    desk(h, f"stage{tag_}", Frame(*F(-1.9 * mirror, 1.6), F.angle + math.pi), 0, 0, z, 0, w=2.0, d=0.7, seed=seed, chair=False)
    for u in (-3.9, 3.9): exit_sign(m, *F(u, 0.05), z + 2.75, F.angle)
    top = T - 0.3
    for v in (2.4, 6.6, 10.8, 15.0):  # a boarded ceiling in steps, for the sound
        for u in (-3.4, 0, 3.4): g = b.above(*F(u, v), U + 1.0); F.box(g, (u - 1.5, v - 1.7, top - 0.5 + 0.06 * v / 2), (u + 1.5, v + 1.5, top - 0.42 + 0.06 * v / 2), OAK); F.box(g, (u - 0.2, v - 0.2, top - 0.53 + 0.06 * v / 2), (u + 0.2, v + 0.2, top - 0.5 + 0.06 * v / 2), "paint#fff4dc@0!0.6", "z+"); (kit.light(F(u, v, top - 0.9), "#ffe0b4", 1500, 10, "lecture") if u == 0 or v in (6.6,) else None)
    projector(b.above(*F(0, 7.0), U + 1.0), F, 0, 7.0, top)
    for side in (-1, 1):  # felt panels along the sides
        for v in range(1, 16, 3):
            zz = max(G + 2.7, G + RISE * max(0, (v + 1.8 - FIRST) / DEEP) + 2.3); g = b.on(*F(side * (a - 0.4), v + 0.9), max(G, zz - 2.2)); F.box(g, (side * a - side * 0.04, v, zz), (side * a, v + 2.2, min(zz + 1.7, top - 0.3)), "canvas#7a5a4a@0.25" if (v // 3) % 2 else "canvas#93765a@0.25")
    kit.place("Lecture halls", f"Hall {number}, front", F(0, 2.9, G), "13 rows climb from here to the second floor"); kit.place("Lecture halls", f"Hall {number}, last row", (*F(-a + 0.6, BACK - 0.4), G + RISE * ROWS), "the doors behind it open on the second floor"); kit.place("Lecture halls", f"Under hall {number}", F(-a / 2 - 1.0, 13.0, G), "store below the upper rows, door on the back corridor")
    # Below the upper rows: a store for old lecture-hall chairs, screens and boxes.
    for i, (u, v) in enumerate(((a - 0.8, 12.2), (a - 0.8, 14.4))): solid(h, f"store{tag_}.{i}", Frame(*F(u, v), F.angle - math.pi / 2), 0, 0, G, 1.9, 0.6, 1.9 if v > 13 else 1.5, 0, "metalSheet", draw=shelving(i + seed))
    crates(h, f"old{tag_}", Frame(*F(1.0, 14.9), F.angle), 0, 0, G, 0, 4, None, 3); kit.light(F(-1, 14.3, G + 2.9), "#ffe0b4", 500, 7, "lecture"); g = at_(0)(*F(0, 13)); F.box(g, (-1.2, 14.2, G + 3.35), (-0.8, 14.4, G + 3.42), "paint#fff4dc@0!0.5")
    wall_ = P(f"under{tag_}", F(-a, FIRST + DEEP * 8 + 0.08), F(a, FIRST + DEEP * 8 + 0.08), G, G + RISE * 9 - 0.33, 0, plain=True, build="block")
def shelving(seed):
    def draw(m, w, d, t):
        r = random.Random(seed); [m.box((x - 0.02, y - 0.02, -t / 2), (x + 0.02, y + 0.02, t / 2), GALV, "z-") for x in (-w / 2 + 0.02, w / 2 - 0.02) for y in (-d / 2 + 0.02, d / 2 - 0.02)]; n = max(2, round(t / 0.5))
        for i in range(n):
            z0 = -t / 2 + 0.1 + i * (t - 0.15) / n; m.box((-w / 2, -d / 2, z0), (w / 2, d / 2, z0 + 0.03), GALV); x = -w / 2 + 0.06
            while x < w / 2 - 0.3:
                e = r.uniform(0.2, 0.42); m.box((x, -d / 2 + r.uniform(0.02, 0.1), z0 + 0.03), (x + e, d / 2 - 0.05, z0 + 0.03 + r.uniform(0.12, (t - 0.15) / n - 0.08)), ("canvas#a38158@0.3", "canvas#8f6d47@0.3", "paint#5a6a70@0.2", "paint#d9d3c4@0.2", "paint#7a3a34@0.2")[r.randrange(5)], "z-") if r.random() < 0.85 else None; x += e + r.uniform(0.02, 0.12)
    return draw
lecture("A", *HALLS["A"], 101, 2); lecture("B", *HALLS["B"], 102, 5)

# ---- Lifts and lavatories between the halls, the same on every storey but for what stands about.
LIFT = wall("x+", -0.08, 0.0)
for k in range(3):
    z = LEVELS[k]
    for j, y in enumerate((3.15, 5.3)): lift(h, LIFT, -y, 0, z, 1 if j == 0 else (2, 1, 3)[k], k != 1 or j == 0)
    b.on(-0.5, 4.2, z).text("LIFTS", (-0.085, 4.23, z + 2.72), 0.16, MAROON, 0.004, right=(0, -1, 0), fit=2.2)
    for x0, x1, who in ((2.68, 7.92, "W"), (9.58, 14.32, "M")):
        stalls(h, f"wc{k}{who}", Frame(0, 6.38, 0.0), x0 + 0.05, x1 - (0.1 if who == "W" else 1.0), 0, z, k, ajar_=k + (who == "M")); sinks(h, f"sink{k}{who}", Frame(0, 2.08, math.pi), *((-7.75, -5.4) if who == "W" else (-14.2, -11.95)), 0, z, k)
        strip(kit, b, Frame(0, 0, 0), x0 + 1.4, x1 - 1.4, 3.6, CEILING(k), f"encino{k}", 700, 6, 0.0, True, 0.16); basket(at_(k)(x1 - 0.3, 4.4), x1 - 0.3, 4.4, z, "steel#9a9c9e@0.2"); sign("y+", 1.92, (3.62 if who == "W" else 10.2), k, f"{k + 1}0{4 if who == 'W' else 6}", "WOMEN" if who == "W" else "MEN")
    m = at_(k)(8.7, 4); m.lathe([(0.16, 0), (0.18, 0.32), (0.16, 0.32), (0.15, 0.04), (0, 0.04)], (8.6, 3.2, z), "paint#c9a13a@0.2", 10); m.beam((8.6, 3.2, z + 0.1), (9.2, 3.5, z + 1.4), 0.03, 0.03, CRATE); Frame(0, 0, 0).box(m, (8.1, 5.9, z + 0.9), (9.4, 6.36, z + 0.94), GALV); [Frame(0, 0, 0).box(m, (8.15 + i * 0.24, 6.0, z + 0.94), (8.32 + i * 0.24, 6.3, z + 1.2), ("paint#d9d3c4@0.2", "paint#3a5f86@0.2")[i % 2], "z-") for i in range(5)]
    solid(h, f"panel{k}", wall("x+", 17.08, 4.2), 0, -0.13, z, 2.6, 0.24, 2.0, k, "metalSheet", draw=lambda m, w, d, t: [m.box((-w / 2 + 0.88 * i, -d / 2, -t / 2 + 0.25), (-w / 2 + 0.88 * i + 0.8, d / 2, t / 2), "paint#8f979a@0.2") or m.box((-w / 2 + 0.88 * i + 0.68, -d / 2 - 0.02, 0.1), (-w / 2 + 0.88 * i + 0.72, -d / 2, 0.25), IRON) or m.face([(-w / 2 + 0.88 * i + 0.32, -d / 2 - 0.002, 0.5), (-w / 2 + 0.88 * i + 0.48, -d / 2 - 0.002, 0.5), (-w / 2 + 0.88 * i + 0.4, -d / 2 - 0.002, 0.64)], "paint#e0b23a@0.1", (0, -1, 0)) for i in range(3)])
    notice(15.6 + 0.9, 1.92, z, (0, -1), ("IN CASE", "OF FIRE"), ("USE THE STAIRS", "NOT THE LIFTS")); strip(kit, b, Frame(0, 0, 0), 3.0, 5.4, 0.5, CEILING(k), f"encino{k}", 800, 8, 0.0, True, 0.16); strip(kit, b, Frame(0, 0, 0), 10.6, 13.0, 0.5, CEILING(k), f"encino{k}", 800, 8, 0.0, True, 0.16)

# ---- Corridors: lockers in long banks, cork boards, benches, drinking fountains, lines of light.
def fountain(side, at, a, k):
    F = wall(side, at, a)
    solid(h, tag("fountain"), F, 0, -0.18, LEVELS[k] + 0.35, 0.95, 0.36, 0.6, k, "metalSheet", supports=nearest(h, *F(0, -0.3), LEVELS[k]).name, draw=lambda m, w, d, t: [m.box((x - 0.22, -d / 2, -t / 2 + o), (x + 0.22, d / 2, t / 2 - 0.12 + o), "steel#a9abac@0.12") or m.lathe([(0, -0.0), (0.12, 0.004), (0.13, 0.012)], (x, -0.02, t / 2 - 0.12 + o), "steel#6d7072@0.1", 10) or m.tube((x + 0.12, 0.08, t / 2 - 0.12 + o), (x + 0.1, 0.02, t / 2 - 0.04 + o), 0.012, STEELY, 6) for x, o in ((-0.24, 0.0), (0.24, 0.12))])
    F.box(at_(k)(*F(0, -0.4)), (-0.5, -0.02, LEVELS[k] + 1.1), (0.5, 0, LEVELS[k] + 1.5), "steel#b5b7b8@0.1", "y+")
for k in range(3):
    z = LEVELS[k]
    for i, x in enumerate(range(-30, 28, 6)): strip(kit, b, Frame(0, 0, 0), x - 1.2, x + 1.2, -13.6, CEILING(k), f"encino{k}", 900, 9, 0.0, i % 2 == 0, 0.16)
    for i, x in enumerate(range(-13 if k else -25, 28, 6)): strip(kit, b, Frame(0, 0, 0), x - 1.2, x + 1.2, 19.7, CEILING(k), f"encino{k}", 900, 9, 0.0, i % 2 == 0, 0.16)
    for i, y in enumerate((-8.5, -2.5, 8.5, 14.0)): strip(kit, b, Frame(18.66, 0, math.pi / 2), y - 1.2, y + 1.2, 0, CEILING(k), f"encino{k}", 900, 9, 0.0, i % 2 == 0, 0.16)
# On the ground floor the red banks stand along the lecture halls, where whole classes wait.
bank("y+", -12.08, 3.4, 9.1, 0, open_=((3, 1), (4, 0))); bank("y+", -12.08, 9.4, 15.4, 0); bank("y-", Y55 + 0.08, 3.4, 9.6, 0, open_=((9, 1),)); bank("y-", Y55 + 0.08, 10.0, 15.6, 0)
bank("y-", -15.12, -8.9, -4.9, 0); bank("y-", -15.12, 1.0, 3.8, 0); bank("y+", 21.72, 5.3, 8.9, 0)
bank("x+", 20.05, -9.8, -5.0, 0, colour="paint#3f4a45@0.2")
bank("y-", -15.12, -21.6, -18.6, 1, colour="paint#3f4a45@0.2"); bank("y+", -12.08, 1.0, 7.0, 1, colour="paint#3f4a45@0.2", open_=((6, 0),)); bank("y+", -12.08, 9.0, 15.0, 1, colour="paint#3f4a45@0.2"); bank("y-", Y55 + 0.08, 1.0, 7.0, 1); bank("y-", Y55 + 0.08, 9.0, 15.0, 1)
for k, side, at, a in ((0, "y+", 1.92, 7.2), (1, "y+", 1.92, 7.2), (2, "y+", 1.92, 7.2), (0, "y-", -15.12, 13.4), (1, "y+", 21.72, 6.7)): fountain(side, at, a, k)
for i, (k, x, y, face, w) in enumerate(((0, 17.28, -10.4, (1, 0), 1.8), (0, 17.28, 8.05, (1, 0), 1.8), (0, 1.9, 21.72, (0, -1), 1.2), (1, -7.0, -15.12, (0, 1), 1.8), (1, 17.28, -5.0, (1, 0), 2.0), (1, 12.0, 21.72, (0, -1), 1.8), (2, -3.6, -15.12, (0, 1), 1.8), (2, 17.28, -9.4, (1, 0), 1.6), (2, 9.6, Y55 + 0.08, (0, 1), 2.2), (2, 6.0, -12.08, (0, -1), 2.2), (0, -12.9, 21.72, (0, -1), 1.0))): cork(x, y, LEVELS[k], face, w, 1.1, i + 3)
for k, side, at, a in ((0, "y+", -12.36, -9.0), (1, "x-", 17.5, 9.5), (1, "x-", 17.5, -1.9), (2, "y+", -12.36, 11.0), (2, "y-", 17.8, 5.2), (2, "x-", 17.5, 9.0)): bench(Frame(*((at + 0.1, a) if side[0] == "x" else (a, at)), 0.0 if side[0] == "y" else math.pi / 2), k)
for t in (-115, -105, -75, -65):  # window seats in the round wall
    for k in (0, 1, 2):
        x, y = polar(t, R + 0.75); (bench(Frame(x, y, math.radians(t - 90)), k, 1.9, "canvas#6a3a33@0.25") if (t + k * 10) % 20 else None)
for k, x, y in ((0, -33.0, -12.6), (0, 17.6, -11.6), (1, 17.6, 17.1), (2, -14.6, 17.9), (0, 19.8, 17.1), (2, 19.7, -11.6), (1, -14.0, -11.6)): basket(at_(k)(x, y), x, y, LEVELS[k], "steel#8b8d8f@0.2"); basket(at_(k)(x, y), x + 0.45, y, LEVELS[k], "paint#33507a@0.2")
for x, y, d, k in ((29.3, -13.5, math.pi / 2, 0), (-33.8, -13.6, math.pi / 2, 0), (29.3, 20.0, math.pi / 2, 0), (-28.95, 19.7, math.pi / 2, 0), (-0.1, 21.9, 0.0, 0), (-18.41, -24.2, 0.0, 0), (-24.3, -11.05, 0.0, 0), (-24.6, 12.55, 0.0, 0)): exit_sign(b.above(x, y, LEVELS[k]), x, y, G + 3.4, d)

# ---- Ground floor.
# The lobby: a desk of pale oak before the east wall, the directory, sofas, a mat inside the doors.
z = G; m = at_(0)(-18, -20); Fr = Frame(0, 0, 0)
Fr.box(m, (-20.2, -24.1, z), (-16.6, -21.6, z + 0.012), "carpet#3c3835@0.4", "z-"); Fr.box(at_(0)(-15, -18), (-14.9, -21.2, z), (-12.0, -17.2, z + 0.008), "carpet#6b5a50@0.2", "z-")
def reception(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2 + 0.08), (w / 2, -d / 2 + 0.12, t / 2 - 0.04), OAK, "z-"); m.box((-w / 2 + 0.03, -d / 2 + 0.03, -t / 2), (w / 2 - 0.03, d / 2, -t / 2 + 0.08), IRON, "z-"); m.box((-w / 2, -d / 2 + 0.12, -t / 2 + 0.08), (-w / 2 + 0.06, d / 2, t / 2 - 0.3), OAK); m.box((w / 2 - 0.06, -d / 2 + 0.12, -t / 2 + 0.08), (w / 2, d / 2, t / 2 - 0.3), OAK); m.box((-w / 2 - 0.04, -d / 2 - 0.06, t / 2 - 0.04), (w / 2 + 0.04, -d / 2 + 0.3, t / 2), "granite#4d4842@0.08"); m.box((-w / 2, -d / 2 + 0.12, t / 2 - 0.34), (w / 2, d / 2, t / 2 - 0.3), LAMINATE)
    for i in range(1, 6): x = -w / 2 + w * i / 6; m.upright([(x - 0.006, -t / 2 + 0.1), (x + 0.006, -t / 2 + 0.1), (x + 0.006, t / 2 - 0.05), (x - 0.006, t / 2 - 0.05)], -d / 2 - 0.002, DARKOAK, -1)
    m.text("INFORMATION", (0, -d / 2 - 0.003, 0.12), 0.17, MAROON, 0.004, right=(1, 0, 0), fit=2.4); m.box((-0.9, 0.05, t / 2 - 0.3), (-0.4, 0.08, t / 2 + 0.05), "paint#17181a@0.1"); m.box((0.5, 0.0, t / 2 - 0.3), (0.82, 0.24, t / 2 - 0.27), "paint#e6e1d4@0.1", "z-")
solid(h, "reception", wall("x+", -13.9, -19.2), 0, 0, z, 3.4, 0.8, 1.12, 0, draw=reception); swivel(at_(0)(-13, -19), wall("x-", -13.1, -19.3), 0, 0, z, 0.4)
def directory(x, y, side, k):
    F = wall(side, x, y) if side[0] == "x" else wall(side, y, x); m = at_(k)(*F(0, -0.4)); z = LEVELS[k]; F.box(m, (-0.95, -0.05, z + 0.9), (0.95, 0, z + 2.3), BRONZE, "y+"); m.face([F(-0.9, -0.052, z + 0.95), F(0.9, -0.052, z + 0.95), F(0.9, -0.052, z + 2.25), F(-0.9, -0.052, z + 2.25)], "paint#201c1a@0.1", F.way(0, -1)); r = F.way(1, 0); m.text("ENCINO", F(0, -0.053, z + 2.08), 0.12, CREAM, 0.002, right=r, fit=1.6)
    for i, (no, what) in enumerate((("101 102", "LECTURE HALLS"), ("104 106", "CLASSROOMS"), ("108", "TUTORING"), ("130", "LANGUAGE LAB"), ("201 226", "CLASSROOMS AND SEMINARS"), ("301", "READING ROOM"), ("310 319", "FACULTY OFFICES"), ("322", "COMPUTER ROOM"))): small(m, no, F(-0.82, -0.053, z + 1.94 - i * 0.115), 0.058, "paint#d9a94e@0.1", r, centre=False, fit=0.45); small(m, what, F(-0.32, -0.053, z + 1.94 - i * 0.115), 0.058, CREAM, r, centre=False, fit=1.2)
directory(-11.69, -16.6, "x+", 0); at_(0)(-12.5, -20.5).text("ENCINO HALL", (-11.7, -20.4, z + 2.35), 0.3, MAROON, 0.02, right=(0, -1, 0), fit=5.0)
for i, y in enumerate((-22.8, -20.4)): sofa(h, f"lob{i}", wall("x-", -25.13, y), 0, -0.45, z, 0)
vending(h, "vend0", wall("x-", -25.13, -18.1), 0, 0, z, 0, "snack"); vending(h, "vend1", wall("x-", -25.13, -17.0), 0, 0, z, 0, "drink"); round_table(Fr, m, -22.4, -21.4, z, 0.5, OAK, 0); plant(m, -24.4, -24.0, z, 1.7, 0.24, 3); plant(at_(0)(-12, -24), -12.3, -23.9, z, 1.5, 0.22, 4); clock(at_(0)(-12, -18.4), wall("x+", -11.69, -18.4), 0, 0, z)
for x in (-22, -18.4, -14.8):
    for y in (-22.4, -18.4): strip(kit, b, Fr, x - 0.9, x + 0.9, y, CEILING(0), "encino0", 1200, 9, 0.0, x == -18.4 or y > -20, 0.16)
office((-33.88, -24.32, -29.83, -15.28), 0, "y-", 4, hang=3.05); sign("y-", -15.12, -31.3, 0, 100, "OFFICE")
classroom((bay(9) + 0.08, N_, bay(7) - 0.08, -15.28), 0, "x-", 104, 4, 3, seed=1, down=True); classroom((bay(7) + 0.08, N_, bay(5) - 0.08, -15.28), 0, "x+", 105, 3, 3, seed=2); classroom((bay(5) + 0.08, N_, bay(3) - 0.08, -15.28), 0, "x-", 106, 4, 3, seed=3, down=True)
for x, n in ((-9.4, 104), (-0.3, 105), (8.6, 106), (18.2, 108)): sign("y-", -15.12, x, 0, n, "TUTORING" if n == 108 else None)
x0, x1 = bay(3) + 0.08, bay(1) - 0.08  # tutoring: round tables, computers along the wall, a wall of handouts
for i, (x, y) in enumerate(((17.6, -22.2), (20.8, -21.4), (18.2, -18.4), (21.6, -17.8))): round_table(Fr, at_(0)(x, y), x, y, z, 0.62, (OAK, LAMINATE)[i % 2], 4)
for i in range(4): desk(h, f"tutor{i}", wall("x+", x1, -22.9 + i * 1.7), 0, -0.4, z, 0, 1.5, 0.7, LAMINATE, seed=30 + i, on=i == 1)
books(h, "tutor.s", wall("x-", x0, -19.8), 0, 0, z, 2.3, 1.9, 0, seed=9); cork(x0, -22.8, z, (1, 0), 1.8, 1.1, 14); lines(Frame(20.1, N_, 0), 9.0, 9.0, 0, "encino0")
for i, y in enumerate((-23.6, -21.4)): solid(h, f"cust{i}", wall("x+", 28.8, y + 0.3), 0, -0.31, z, 1.9, 0.6, 1.95, 0, "metalSheet", draw=shelving(40 + i))
m = at_(0)(26, -20); m.lathe([(0.26, 0), (0.26, 0.2), (0.12, 0.3), (0.1, 0.5)], (25.6, -22.6, z), "paint#c9a13a@0.2", 14); m.beam((25.6, -22.6, z + 0.4), (25.3, -23.3, z + 1.15), 0.05, 0.05, STEELY); [m.beam((25.0 + i * 0.16, -24.1, z), (24.95 + i * 0.16, -24.28, z + 1.5), 0.03, 0.03, CRATE) for i in range(4)]; strip(kit, b, Fr, 26.0, 27.6, -19.8, CEILING(0), "encino0", 700, 7, 0.0, True, 0.16)

# Encino means live oak: the mural on the hall's wall, cut from sheet bronze, faces the tree in the court through the glass.
def oak(y0, y1, zz, tall):
    F = Frame(-0.085, (y0 + y1) / 2, -math.pi / 2); m = at_(0)(-0.6, (y0 + y1) / 2); r = random.Random(7); w = (y1 - y0) / 2; put = lambda u, v, o=0.0: F(u, -0.02 - o, zz + v); out = F.way(0, -1)
    F.box(m, (-w - 0.06, -0.012, zz - 0.06), (w + 0.06, 0.0, zz + tall + 0.06), "stucco#e6dcc6@0.15", "y+")
    def limb(u, v, a, l, t, n):
        for i in range(3):
            a += r.uniform(-0.32, 0.32) + (0.1 if a > math.pi / 2 else -0.1) * 0.6; q = (u + math.cos(a) * l / 3, v + math.sin(a) * l / 3); e = t * (1 - i * 0.16); s_ = (-math.sin(a), math.cos(a)); f = e * 0.84
            if 0 < q[1] < tall and abs(q[0]) < w: m.face([put(u + s_[0] * e, v + s_[1] * e), put(u - s_[0] * e, v - s_[1] * e), put(q[0] - s_[0] * f, q[1] - s_[1] * f), put(q[0] + s_[0] * f, q[1] + s_[1] * f)], "steel#6b4a2c@0.2", out); u, v = q
        if n:
            for d in (-0.5, 0.42) if n > 1 else (-0.6, 0.0, 0.55): limb(u, v, a + d + r.uniform(-0.15, 0.15), l * 0.74, t * 0.62, n - 1)
        else:
            for _ in range(5):
                c = (u + r.uniform(-0.32, 0.32), v + r.uniform(-0.2, 0.26)); k_ = r.uniform(0.07, 0.15)
                if 0.1 < c[1] < tall - 0.12 and abs(c[0]) < w - 0.12: g = r.uniform(0, 3); m.face([put(c[0] + k_ * math.cos(g + j * math.pi / 3) * (1.0 if j % 3 else 1.35), c[1] + k_ * math.sin(g + j * math.pi / 3) * 0.7, 0.012 + _ * 0.002) for j in range(6)], ("steel#8a7a3a@0.2", "steel#5f6b34@0.25", "steel#a88a48@0.15")[_ % 3], out)
    m.face([put(-w, 0.0), put(w, 0.0), put(w, 0.16), put(w * 0.3, 0.3), put(-w * 0.4, 0.26), put(-w, 0.14)], "steel#7d5a34@0.25", out)
    for a, l in ((math.pi * 0.5, 1.0), (math.pi * 0.84, 2.5), (math.pi * 0.15, 2.6), (math.pi * 0.66, 1.6), (math.pi * 0.33, 1.7)): limb(0.0, 0.62 if l > 1.2 else 0.2, a, l, 0.17 if l > 1.2 else 0.24, 3 if l > 1.2 else 1)
    m.text("ENCINO, THE LIVE OAK THAT WAS HERE BEFORE THE CAMPUS", put(0, -0.22), 0.075, "paint#4a3826@0.1", 0.004, right=F.way(1, 0), fit=5.6)
oak(-9.3, -1.6, z + 1.0, 2.75)
# The oak's growth rings run on from the court, under the glass and through the hall: bands of darker stone round the middle of the court.
RINGS = ((15.95, 0.1, 0), (16.9, 0.34, 0), (18.2, 0.1, 1), (19.1, 0.12, 0), (20.5, 0.5, 0), (22.0, 0.1, 0), (22.8, 0.26, 0), (24.1, 0.1, 1), (25.0, 0.42, 0), (26.5, 0.12, 0), (27.6, 0.3, 0), (28.7, 0.1, 0))
for rad, wide, bright in RINGS:
    for t in range(-55, 55, 5):
        piece = clip([polar(t, rad), polar(t, rad + wide), polar(t + 5, rad + wide), polar(t + 5, rad)], -13.5, -11.94, -0.1, 17.4)
        if len(piece) > 2: x, y = (sum(c) / len(piece) for c in zip(*piece)); at_(0)(x, y).face([(*c, z + 0.004) for c in piece], "steel#a98a4c@0.2" if bright else "granite#8d7c66@0.15", (0, 0, 1))
for x0_, y_ in ((-13.6, 17.4), (-11.6, -12.08)): m = at_(0)(-6.0, y_); Fr.box(m, (x0_, y_, z - 0.01), (-0.09, y_ + 0.14, z + 0.0045), "granite#8d7c66@0.15", "z- x- x+ y- y+")  # the rings end at a strip of the same stone
for rad, year in ((18.72, "1950"), (24.62, "2000")): x, y = polar(5, rad); c_ = math.radians(5); at_(0)(x, y).text(year, (x, y, z + 0.005), 0.26, "steel#a98a4c@0.2", 0.002, right=(-math.sin(c_), math.cos(c_), 0), up=(-math.cos(c_), -math.sin(c_), 0), fit=0.8)
# Mats inside the two glass doors.
for t in (-10, 40):
    ring_ = lambda r0, r1, w: [(polar(t, r_)[0] - math.sin(math.radians(t)) * o, polar(t, r_)[1] + math.cos(math.radians(t)) * o, 0) for r_, o in ((r0, -w), (r1, -w), (r1, w), (r0, w))]; m = at_(0)(*polar(t, R + 1.5))
    for (r0, r1, w), dz, mat in (((R + 0.5, R + 2.6, 1.0), 0.008, MAROON), ((R + 0.58, R + 2.52, 0.92), 0.011, "carpet#3c3835@0.4")): m.face([(x, y, z + dz) for x, y, _ in ring_(r0, r1, w)], mat, (0, 0, 1))
# Overhead, on all three storeys, ribs of oak run out from the same middle, and between every second pair hangs a bar of light.
def ray(t, k, off=0.0):
    """Where a line from the middle of the court enters and leaves the ceiling of the hall."""
    c_, s_ = math.cos(math.radians(t)), math.sin(math.radians(t)); r0 = VOID * c_ + math.sqrt(R * R - (VOID * s_) ** 2) + 0.25; r1 = min((-0.14 - CX) / c_, (17.3 - CY) / s_ if s_ > 0.01 else 99, (-11.85 - CY) / s_ if s_ < -0.01 else 99); return r0 + off, r1 - off
for k in range(3):
    zz = (LEVELS[k + 1] if k < 2 else ROOF) - 0.3
    for i, t in enumerate(range(-38, 43, 4)):
        r0, r1 = ray(t, k); Q = Frame(*polar(t, (r0 + r1) / 2), math.radians(t)); l = (r1 - r0) / 2; Q.box(b.above(*Q(0, 0), LEVELS[k]), (-l, -0.05, zz - 0.17), (l, 0.05, zz), OAK, "z+")
        if i % 2 or t > 38: continue
        r0, r1 = ray(t + 2, k, 0.4); Q = Frame(*polar(t + 2, (r0 + r1) / 2), math.radians(t + 2)); l = (r1 - r0) / 2; m = b.above(*Q(0, 0), LEVELS[k]); Q.box(m, (-l, -0.07, zz - 0.13), (l, 0.07, zz - 0.06), BRONZE); Q.box(m, (-l + 0.03, -0.055, zz - 0.136), (l - 0.03, 0.055, zz - 0.13), "paint#ffe6bd@0!0.75", "z+")
        for o in (-l * 0.7, l * 0.7): m.tube((*Q(o, 0), zz - 0.06), (*Q(o, 0), zz), 0.012, BRONZE, 3, caps=False)
        if i % 4 == 0: kit.light((*Q(0, 0), zz - 0.4), "#ffdca8", 1300, 10, "gallery")
# The long wall between the lifts and hall 102 is where the house pins up its news.
at_(0)(-0.5, 11).text("WHAT IS ON", (-0.085, 11.0, z + 2.62), 0.26, MAROON, 0.02, right=(0, -1, 0), fit=2.4)
cork(-0.08, 9.4, z, (-1, 0), 2.2, 1.15, 51); cork(-0.08, 12.6, z, (-1, 0), 2.2, 1.15, 52)
for y, title, words in ((7.55, ("CLUB NIGHT",), ("EVERY TUESDAY", "ROOM 104")), (11.0, ("FINAL", "EXAMS"), ("DEC 8 TO 14", "GOOD LUCK")), (14.45, ("THE OAK", "WALK"), ("MEET IN THE COURT", "FRIDAY AT NOON"))): notice(-0.08, y, z, (-1, 0), title, words)
for t in (-37, -27, 38): x, y = polar(t, R + 3.6); plant(at_(0)(x, y), x, y, z, 2.0, 0.34, t + 50)
for i, (x, y, a) in enumerate(((-3.6, -4.4, 0.35), (-4.0, -7.6, -0.2), (-3.2, 9.4, 0.1), (-4.6, 12.2, 0.6))): round_table(Frame(0, 0, 0), at_(0)(x, y), x, y, z, 0.55, OAK, 4)
for i, (x, y, a) in enumerate(((-9.4, -8.2, 2.5), (-7.4, -10.2, 2.3))): sofa(h, f"gal{i}", Frame(x, y, a), 0, 0, z, 0)
for k in range(3):
    for i, (x, y) in enumerate(((-9.0, -10.0), (-10.5, 16.4))):
        zz = LEVELS[k] + (4.0 if k < 2 else 4.0); m = b.above(x, y, LEVELS[k]); m.lathe([(0.2, 0.0), (0.2, 0.1)], (x, y, zz - 0.35), BRONZE, 12); m.tube((x, y, zz - 0.25), (x, y, zz), 0.012, BRONZE, 4, caps=False); m.face([(x + 0.18 * math.cos(-j * math.pi / 6), y + 0.18 * math.sin(-j * math.pi / 6), zz - 0.352) for j in range(12)], "paint#ffe6bd@0!0.7", (0, 0, -1)); kit.light((x, y, zz - 0.6), "#ffdca8", 1000, 9, "gallery")

# The east rooms: the language lab, copies and mail, a classroom.
for i in range(3):
    for j in range(2): desk(h, f"lang{i}{j}", Frame(23.2 + i * 1.9, -9.6 + j * 2.6, 0.0 if j else math.pi), 0, 0, z, 0, 1.6, 0.7, LAMINATE, seed=60 + i * 2 + j, papers=1)
cork(20.21, -7.4, z, (1, 0), 2.4, 1.2, 21); notice(24.0, -11.92, z, (0, 1), ("LISTEN", "AND REPEAT"), ("HEADSETS AT THE DESK",)); notice(26.2, -11.92, z, (0, 1), ("BUENOS DIAS",), ("GUTEN MORGEN", "BONJOUR", "OHAYO")); lines(Frame(24.5, -12, 0), 8.2, 9.6, 0, "encino0")
copier(h, "copy0", wall("x+", 28.76, 0.6), 0, 0, z, 0); copier(h, "copy1", wall("x+", 28.76, 2.4), 0, 0, z, 0)
def pigeon(m, w, d, t):
    m.box((-w / 2, -d / 2 + 0.01, -t / 2), (w / 2, d / 2, t / 2), OAK, "z-"); r = random.Random(4)
    for i in range(round(w / 0.32)):
        for j in range(8): x0, z0 = -w / 2 + 0.02 + i * 0.32, -t / 2 + 0.6 + j * 0.16; m.upright([(x0, z0), (x0 + 0.28, z0), (x0 + 0.28, z0 + 0.13), (x0, z0 + 0.13)], -d / 2 + 0.008, "paint#2b2018@0.2", -1); (m.box((x0 + 0.03, -d / 2, z0), (x0 + 0.24, -d / 2 + 0.006, z0 + r.uniform(0.02, 0.09)), "paint#e4dfd0@0.1", "z- y+") if r.random() < 0.7 else None)
solid(h, "pigeon", wall("x-", 20.21, 4.9), 0, -0.19, z, 3.2, 0.36, 2.0, 0, draw=pigeon); solid(h, "sorting", Frame(24.6, 3.0, 0.0), 0, 0, z, 2.6, 1.1, 0.92, 0, draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), LAMINATE), m.box((-w / 2 + 0.1, -d / 2 + 0.1, -t / 2), (w / 2 - 0.1, d / 2 - 0.1, t / 2 - 0.05), "paint#8d8779@0.1", "z- z+"), [m.box((x, y, t / 2), (x + 0.3, y + 0.22, t / 2 + e), "canvas#a98a5c@0.2", "z-") for x, y, e in ((-1.1, -0.3, 0.2), (-0.5, 0.1, 0.12), (0.3, -0.35, 0.25), (0.75, 0.05, 0.16))])); lines(Frame(24.5, -2.1, 0), 8.2, 9.6, 0, "encino0")
for i in range(5): Fr.box(at_(0)(28.3, 6.2), (27.6, 5.4 + i * 0.01, z + i * 0.24), (28.2, 5.8 + i * 0.01, z + 0.22 + i * 0.24), "canvas#d8d2c4@0.15", "z-")
classroom((20.21, 7.68, E_, Y55 - 0.08), 0, "y+", 132, 4, 2, seed=5); sign("x+", 20.05, -9.4, 0, 130, "LANGUAGE LAB"); sign("x+", 20.05, 0.4, 0, 131, "COPIES AND MAIL"); sign("x+", 20.05, 10.2, 0, 132)

# The commons at the lawn end: a coffee counter in the notch, booths by the windows, the notice pillar.
def cafe(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2 + 0.1), (w / 2, -d / 2 + 0.05, t / 2 - 0.05), "tileFloor#6b2a2c@0.1", "z-"); m.box((-w / 2, -d / 2 + 0.05, -t / 2), (w / 2, d / 2, t / 2 - 0.05), "paint#8d8779@0.1", "z-"); m.box((-w / 2 - 0.05, -d / 2 - 0.12, t / 2 - 0.05), (w / 2 + 0.05, d / 2, t / 2), "granite#4d4842@0.08"); e = t / 2
    m.box((-w / 2 + 0.3, -0.25, e), (-w / 2 + 1.3, 0.25, e + 0.42), "paint#d9d3c4@0.1", "z-"); m.upright([(-w / 2 + 0.34, e + 0.04), (-w / 2 + 1.26, e + 0.04), (-w / 2 + 1.26, e + 0.38), (-w / 2 + 0.34, e + 0.38)], -0.252, "paint#3a2c22@0!0.1", -1); [m.lathe([(0.05, 0), (0.06, 0.03), (0.0, 0.045)], (-w / 2 + 0.5 + i * 0.16, -0.2, e + 0.06 + (i % 2) * 0.16), "paint#b98444@0.2", 7) for i in range(5)]
    m.box((0.1, -0.1, e), (0.75, 0.28, e + 0.5), "steel#8d9092@0.1", "z-"); m.box((0.16, -0.22, e + 0.02), (0.7, -0.1, e + 0.06), IRON); [m.tube((0.28 + i * 0.28, -0.16, e + 0.3), (0.28 + i * 0.28, -0.16, e + 0.22), 0.03, IRON, 8) for i in range(2)]; m.box((w / 2 - 0.7, -0.15, e), (w / 2 - 0.35, 0.15, e + 0.1), IRON, "z-"); [m.lathe([(0.03, 0), (0.04, 0.1), (0.04, 0.11)], (w / 2 - 0.25 + 0.0, -0.12 + i * 0.1, e), "paint#efe9da@0.05", 8) for i in range(3)]
solid(h, "cafe", Frame(-18.3, 26.6, 0.0), 0, 0, z, 3.6, 0.75, 1.08, 0, draw=cafe); solid(h, "cafeback", wall("x+", -15.97, 28.9), 0, -0.3, z, 3.4, 0.55, 0.95, 0, draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.04), "paint#8d8779@0.1", "z-"), m.box((-w / 2, -d / 2 - 0.03, t / 2 - 0.04), (w / 2, d / 2, t / 2), "granite#4d4842@0.08"), [m.box((x, -0.18, t / 2), (x + 0.34, 0.2, t / 2 + e), c, "z-") for x, e, c in ((-1.5, 0.5, "steel#8d9092@0.1"), (-0.9, 0.35, "paint#26282b@0.1"), (0.2, 0.6, "steel#8d9092@0.1"), (1.0, 0.3, "paint#7c2d2a@0.1"))])); vending(h, "fridge", wall("y+", S_, -18.2), 0, 0, z, 0, "drink")
m = at_(0)(-18, 29); wall("x+", -15.97, 28.9).box(m, (-1.6, -0.05, z + 1.75), (1.6, 0, z + 2.75), "paint#211d1b@0.1", "y+"); [small(m, words, wall("x+", -15.97, 28.9)(0, -0.052, z + 2.55 - i * 0.16), 0.09 if i else 0.12, CREAM if i else "paint#d9a94e@0.1", (0, -1, 0), fit=2.9) for i, words in enumerate(("THE ACORN", "COFFEE 2.00   LATTE 3.50", "TACOS UNTIL TEN   2.75", "KOLACHE 2.25", "CLOSED DECEMBER 24 TO 28"))]
for i, (x, y) in enumerate(((-27.4, 14.0), (-24.4, 14.6), (-21.6, 14.4), (-22.6, 24.4), (-18.0, 23.8))): round_table(Fr, at_(0)(x, y), x, y, z, 0.55, (OAK, LAMINATE)[i % 2], 4)
sofa(h, "com0", wall("x-", -29.0, 14.0), 0, -0.45, z, 0, 2.2, "canvas#34454f@0.25"); [strip(kit, b, Fr, x - 0.9, x + 0.9, y, CEILING(0), "encino0", 1100, 9, 0.0, True, 0.16) for x, y in ((-24.5, 14.6), (-18.4, 24.4), (-22.6, 24.2), (-18.4, 28.4))]
plant(at_(0)(-28.4, 21.0), -28.5, 21.2, z, 1.8, 0.25, 8); solid(h, "pillar", Frame(-20.2, 20.6, 0.4), 0, 0, z + 0.7, 0.9, 0.9, 1.6, 0, supports=nearest(h, -20.2, 20.6, z).name, draw=lambda m, w, d, t: (m.lathe([(0.45, -t / 2), (0.45, t / 2)], (0, 0, 0), "paint#a98557@0.3", 14), m.lathe([(0.47, t / 2), (0.47, t / 2 + 0.05), (0.2, t / 2 + 0.05)], (0, 0, 0), BRONZE, 14), [m.face([(0.455 * math.cos(q + e * 0.18), 0.455 * math.sin(q + e * 0.18), v + g * 0.17) for e, g in ((-1, -1), (1, -1), (1, 1), (-1, 1))], ("paint#ece6d6@0.1", "paint#d8c07a@0.12", "paint#b9ccd0@0.1", "paint#d0a08e@0.12")[int(q * 3 + v * 5) % 4], (math.cos(q), math.sin(q), 0)) for q in [i * 0.52 for i in range(12)] for v in (-0.45, 0.0, 0.45)]))
classroom((-15.81, 21.88, -6.95, S_), 0, "x-", 120, 3, 3, seed=6); sign("y+", 21.72, -13.6, 0, 120)
desk(h, "advise0", Frame(-5.6, 27.6, 0.0), 0, 0, z, 0, seed=71); desk(h, "advise1", Frame(-3.7, 25.0, math.pi / 2), 0, 0, z, 0, seed=72); cabinet(h, "advise.c", wall("x+", -2.44, 28.4), 0, 0, z, 0, 3, 1.35); cork(-6.79, 25.0, z, (1, 0), 1.8, 1.1, 31); strip(kit, b, Fr, -5.4, -3.8, 26, CEILING(0), "encino0", 900, 8, 0.0, True, 0.16); [chair(at_(0)(-5, 23), Fr, -6.3 + i * 0.7, 22.4, z, math.pi) for i in range(3)]; sign("y+", 21.72, -3.9, 0, 121, "ADVISING")
Fr.box(at_(0)(-0.1, 29), (-1.6, 27.6, z), (1.4, 30.6, z + 0.012), "carpet#3c3835@0.4", "z-"); cork(-2.28, 25.4, z, (1, 0), 2.4, 1.2, 33); bench(Frame(1.75, 25.8, math.pi / 2), 0, 2.4); notice(2.07, 28.4, z, (-1, 0), ("COMANCHE", "STREET"), ("BRIDGE TO THE LEFT", "MIND THE BANK")); strip(kit, b, Fr, -1.0, 0.8, 26, CEILING(0), "encino0", 900, 8, 0.0, True, 0.16)
classroom((2.23, 21.88, 11.09, S_), 0, "x-", 122, 4, 3, seed=7, down=True); classroom((11.25, 21.88, 20.1, S_), 0, "x+", 124, 3, 3, seed=8); sign("y+", 21.72, 4.6, 0, 122); sign("y+", 21.72, 14.7, 0, 124)

# ---- Second floor.
z = U; office((-33.88, -24.32, -29.83, -15.28), 1, "y-", 12, hang=3.05); sign("y-", -15.12, -31.3, 1, 200)
def machines(box, k, front, n=3, per=4, seed=1, on_=()):
    """A room of computers in rows, back to back."""
    F, w, d = room(*box, front); z = LEVELS[k]; j = 0
    for r in range(n):
        for i in range(per): desk(h, tag("pc"), Frame(*F((i - (per - 1) / 2) * (w - 1.8) / per, 2.6 + r * (d - 3.8) / max(1, n - 1)), F.angle + math.pi), 0, 0, z, k, (w - 1.8) / per - 0.06, 0.68, LAMINATE, seed=seed + j, on=j in on_, papers=j % 3 // 2); j += 1
    whiteboard(F, at_(k)(*F(0, 1)), -2.2, 2.2, 0, z, 1); lines(F, w, d, k, f"encino{k}")
def seminar(box, k, front, seed=1):
    """One long table with chairs all round, a board, a cupboard."""
    F, w, d = room(*box, front); z = LEVELS[k]; long = d - 4.0; r = random.Random(seed)
    solid(h, tag("seminar"), Frame(*F(0, 2.0 + long / 2), F.angle + math.pi / 2), 0, 0, z, long, 1.4, 0.75, k, draw=lambda m, a, e, t: (m.box((-a / 2, -e / 2, t / 2 - 0.05), (a / 2, e / 2, t / 2), OAK), [m.box((x - 0.05, -e / 2 + 0.25, -t / 2), (x + 0.05, e / 2 - 0.25, t / 2 - 0.05), DARKOAK, "z- z+") for x in (-a / 2 + 0.5, 0, a / 2 - 0.5)]))
    for i in range(int(long / 0.85)):
        for o in (1, -1): swivel(at_(k)(*F(o, 3)), F, o * (1.05 + r.uniform(0, 0.3)), 2.4 + i * 0.85, z, -o * math.pi / 2 + r.uniform(-0.3, 0.3), "canvas#5b2f2f@0.2")
    whiteboard(F, at_(k)(*F(0, 1)), -min(1.8, w / 2 - 0.5), min(1.8, w / 2 - 0.5), 0, z, 1); lines(F, w, d, k, f"encino{k}", rows=1 if w < 6 else 2)
SAY = lambda at, x, k, n, words=None, side="y-": sign(side, at, x, k, n, words)
classroom((bay(12) + 0.08, N_, bay(10) - 0.08, -15.28), 1, "x-", 202, 4, 3, seed=9); classroom((bay(10) + 0.08, N_, bay(8) - 0.08, -15.28), 1, "x+", 204, 3, 3, seed=10, down=True); classroom((bay(8) + 0.08, N_, bay(6) - 0.08, -15.28), 1, "x-", 206, 4, 3, seed=11); classroom((bay(6) + 0.08, N_, bay(4) - 0.08, -15.28), 1, "x-", 208, 3, 3, seed=12)
machines((bay(4) + 0.08, N_, bay(2) - 0.08, -15.28), 1, "x-", 3, 4, 80, (5,)); seminar((bay(2) + 0.08, N_, E_, -15.28), 1, "x-", 3)
for x, n, w in ((-22.6, 202, None), (-13.4, 204, None), (-4.4, 206, None), (4.7, 208, None), (13.8, 210, "COMPUTERS"), (22.8, 212, "SEMINAR")): SAY(-15.12, x, 1, n, w)
classroom((20.21, -11.92, E_, -2.28), 1, "y-", 230, 4, 2, seed=13); seminar((20.21, -2.12, E_, 7.52), 1, "y+", 5); classroom((20.21, 7.68, E_, Y55 - 0.08), 1, "y+", 232, 4, 2, seed=14)
for y, n in ((-9.4, 230), (0.4, 231), (10.2, 232)): SAY(20.05, y, 1, n, side="x+")
classroom((-11.3, 21.88, -2.44, S_), 1, "x+", 222, 4, 3, seed=16); classroom((-2.28, 21.88, 6.58, S_), 1, "x-", 224, 3, 3, seed=17); classroom((6.74, 21.88, 15.6, S_), 1, "x+", 226, 4, 3, seed=18, down=True); office((15.76, 21.88, 20.1, S_), 1, "y+", 21, hang=2.6)
for x, n in ((-8.7, 222), (0.4, 224), (9.5, 226), (18.7, 227)): SAY(21.72, x, 1, n, side="y+")
for i in range(5): solid(h, f"study.t{i}", Frame(-19.0 + (i % 2) * 4.2 + (i // 4) * 2, 24.2 + (i // 2) * 2.6, 0.2 * (i % 3)), 0, 0, z, 1.6, 0.8, 0.74, 1, draw=lambda m, a, e, t: (m.box((-a / 2, -e / 2, t / 2 - 0.04), (a / 2, e / 2, t / 2), OAK), [m.box((x - 0.03, y - 0.03, -t / 2), (x + 0.03, y + 0.03, t / 2 - 0.04), DARKOAK, "z- z+") for x in (-a / 2 + 0.1, a / 2 - 0.1) for y in (-e / 2 + 0.1, e / 2 - 0.1)], m.box((-0.03, -0.03, t / 2), (0.03, 0.03, t / 2 + 0.32), BRONZE), m.box((-0.25, -0.08, t / 2 + 0.32), (0.25, 0.08, t / 2 + 0.4), "paint#3a5b3e@0.05"))); [chair(at_(1)(-19 + (i % 2) * 4.2, 24.2 + (i // 2) * 2.6), Frame(-19.0 + (i % 2) * 4.2 + (i // 4) * 2, 24.2 + (i // 2) * 2.6, 0.2 * (i % 3)), u, o * 0.75, z, 0 if o > 0 else math.pi) for u in (-0.4, 0.4) for o in (1, -1)]
for i, y in enumerate((24.4, 28.2)): books(h, f"study.s{i}", wall("x+", -11.46, y), 0, 0, z, 2.8, 2.1, 1, seed=50 + i)
for i, (x, y, a) in enumerate(((-27.6, 14.2, 0.0), (-23.4, 14.0, 0.0), (-27.4, 20.6, math.pi), (-22.6, 24.8, 0.0))): sofa(h, f"study{i}", Frame(x, y, a + math.pi), 0, 0, z, 1, 2.0, ("canvas#34454f@0.25", "canvas#6a3a33@0.25")[i % 2])
[strip(kit, b, Fr, x - 0.9, x + 0.9, y, CEILING(k), f"encino{k}", 1000, 9, 0.0, True, 0.16) for k in (1, 2) for x, y in ((-24.5, 14.6), (-18.4, 24.4), (-14.2, 26.6))]; SAY(21.72, -19.6, 1, 220, "QUIET STUDY", "y+")
round_table(Fr, at_(1)(-25.4, 16.4), -25.4, 16.4, z, 0.6, OAK, 0); plant(at_(1)(-28.4, 12.9), -28.5, 13.0, z, 1.5, 0.22, 18)

# ---- Third floor.
z = T; office((-33.88, -24.32, -29.83, -15.28), 2, "y-", 22, hang=3.05); SAY(-15.12, -31.3, 2, 300)
for j, i in enumerate((12, 11, 10, 9)): office((bay(i) + 0.08, N_, bay(i - 1) - 0.08, -15.28), 2, "y-", 25 + j, on_=j == 2)
for x, n in ((-23.2, 310), (-19.0, 311), (-14.1, 312), (-9.9, 313), (-5.0, 314)): SAY(-15.12, x, 2, n)
office((bay(8) + 0.08, N_, bay(7) - 0.08, -15.28), 2, "y-", 31)
for i, (x, y, a) in enumerate(((0.2, -20.6, 0.0), (4.4, -20.6, 0.0), (0.2, -17.4, math.pi), (8.6, -21.8, math.pi / 2))): desk(h, f"dept{i}", Frame(x, y, a), 0, 0, z, 2, seed=90 + i, on=i == 1, w=1.7)
solid(h, "deptdesk", Frame(8.0, -17.6, -math.pi / 2 * 0), 0, 0, z, 3.6, 0.7, 1.08, 2, draw=reception); cabinet(h, "dept.c", wall("x-", bay(7) + 0.08, -20.0), 0, 0, z, 2, 6, 1.35); copier(h, "dept.p", wall("x+", bay(4) - 0.08, -18.8), 0, 0, z, 2); lines(Frame(4.3, N_, 0), 13.4, 9.0, 2, "encino2", rows=3); cork(bay(4) - 0.08, -21.8, z, (-1, 0), 1.8, 1.1, 41); SAY(-15.12, 0.6, 2, 316, "DEPARTMENT"); [plant(at_(2)(x, -23.8), x, -23.8, z, 1.4, 0.2, x) for x in (-1.8, 6.4)]
machines((bay(4) + 0.08, N_, bay(1) - 0.08, -15.28), 2, "x-", 4, 4, 110, (3, 9)); SAY(-15.12, 13.9, 2, 322, "COMPUTERS"); solid(h, "server", wall("x+", E_, -19.4), 0, -0.45, z, 1.9, 0.85, 2.0, 2, "metalSheet", draw=lambda m, w, d, t: [(m.box((-w / 2 + i * 0.64, -d / 2, -t / 2), (-w / 2 + i * 0.64 + 0.6, d / 2, t / 2), "paint#1b1d20@0.15", "z-"), [m.box((-w / 2 + i * 0.64 + 0.05, -d / 2 - 0.01, -t / 2 + 0.15 + j * 0.13), (-w / 2 + i * 0.64 + 0.55, -d / 2, -t / 2 + 0.24 + j * 0.13), "paint#33363a@0.1", "y+") for j in range(13)], [m.box((-w / 2 + i * 0.64 + 0.48, -d / 2 - 0.013, -t / 2 + 0.19 + j * 0.13), (-w / 2 + i * 0.64 + 0.5, -d / 2 - 0.01, -t / 2 + 0.205 + j * 0.13), "paint#63d07a@0!0.8", "y+") for j in range(13) if (i + j) % 3]) for i in range(3)]); strip(kit, b, Fr, 26, 27.6, -20, CEILING(2), "encino2", 600, 7, 0.0, True, 0.16)
# Under the skylights: the reading room and the desks of the graduate students.
y0, y1 = HALLS["A"]
for i in range(4): x = 2.9 + i * 3.7; books(h, f"read.a{i}", wall("y-", y0 + 0.09, x), 0, 0, z, 2.6, 2.2, 2, seed=200 + i) if i != 2 else None; books(h, f"read.b{i}", wall("y+", y1 - 0.09, x), 0, 0, z, 2.6, 2.2, 2, seed=210 + i)
for i, x in enumerate((4.6, 11.4)):
    for j, y in enumerate((-8.6, -4.4)):
        solid(h, f"read.t{i}{j}", Frame(x, y, 0.0), 0, 0, z, 3.4, 1.2, 0.75, 2, draw=lambda m, a, e, t: (m.box((-a / 2, -e / 2, t / 2 - 0.05), (a / 2, e / 2, t / 2), DARKOAK), [m.box((x_ - 0.04, y_ - 0.04, -t / 2), (x_ + 0.04, y_ + 0.04, t / 2 - 0.05), DARKOAK, "z- z+") for x_ in (-a / 2 + 0.12, a / 2 - 0.12) for y_ in (-e / 2 + 0.12, e / 2 - 0.12)], [(m.box((x_ - 0.02, -0.02, t / 2), (x_ + 0.02, 0.02, t / 2 + 0.3), "steel#a88a48@0.1"), m.box((x_ - 0.22, -0.09, t / 2 + 0.3), (x_ + 0.22, 0.09, t / 2 + 0.39), "paint#2f5a3c@0.05")) for x_ in (-0.9, 0.9)], [m.box((x_, y_, t / 2), (x_ + 0.22, y_ + 0.3, t / 2 + 0.04), BOOK) for x_, y_, BOOK in ((-1.4, -0.5, "canvas#4a2b28@0.3"), (0.2, 0.15, "canvas#2e3a47@0.3"), (0.5, -0.45, "canvas#8f8671@0.3"))]))
        for u in (-1.1, 0, 1.1):
            for o in (1, -1): chair(at_(2)(x + u, y + o), Fr, x + u, y + o * 0.95, z, 0 if o > 0 else math.pi, "planks#6d4c31@0.12", "canvas#6a3a33@0.25")
y0, y1 = HALLS["B"]
for i in range(4):
    for j in range(3):
        x, y = 2.4 + i * 3.9, y0 + 2.2 + j * 3.3; desk(h, f"grad{i}{j}", Frame(x, y, 0.0 if (i + j) % 2 else math.pi), 0, 0, z, 2, 1.7, 0.75, LAMINATE, seed=130 + i * 3 + j, on=(i, j) == (2, 1), papers=4); solid(h, f"screen{i}{j}", Frame(x + 1.25, y, math.pi / 2), 0, 0, z, 2.2, 0.06, 1.4, 2, "drywall", draw=lambda m, a, e, t: (m.box((-a / 2, -e / 2, -t / 2 + 0.06), (a / 2, e / 2, t / 2 - 0.02), ("canvas#6f7f7c@0.2", "canvas#8a7a5c@0.2")[(i + j) % 2]), m.box((-a / 2, -e / 2 - 0.01, t / 2 - 0.02), (a / 2, e / 2 + 0.01, t / 2), STEELY)))
LIGHTS = [(4.4, -6.5), (8.6, -6.5), (12.8, -6.5), (4.4, 12.0), (8.6, 12.0), (12.8, 12.0)]
for i, (x, y) in enumerate(LIGHTS): kit.light((x, y, T + 3.6), "#ffe6c4", 900, 9, "encino2")
for tag_, at, n, w in (("A", -0.08, 301, "READING ROOM"), ("B", -0.08, 302, "GRADUATE DESKS")): y = {"A": -8.0, "B": 10.6}[tag_]; SAY(at, y, 2, n, w, "x+")
office((20.21, -11.92, E_, -2.28), 2, "x+", 41, hang=2.4); office((20.21, -2.12, E_, 7.52), 2, "x+", 42, hang=2.6); [desk(h, f"share{i}", Frame(x, y, a), 0, 0, T, 2, seed=300 + i, papers=5) for i, (x, y, a) in enumerate(((22.6, 5.0, 0.0), (22.6, 1.4, math.pi), (25.6, 5.4, 0.0)))]; books(h, "share.b", wall("y-", -2.04, 23.6), 0, 0, T, 2.8, 2.1, 2, seed=310); books(h, "share.c", wall("y+", -2.28, 22.4), 0, 0, T, 2.4, 2.1, 2, seed=311); seminar((20.21, 7.68, E_, Y55 - 0.08), 2, "y+", 9)
for y, n in ((-9.4, 330), (0.4, 331), (10.2, 332)): SAY(20.05, y, 2, n, side="x+")
for x0, x1, n in ((-11.38, -6.87, 340), (-6.87, -2.36, 341), (-2.36, 2.15, 342), (2.15, 6.66, 343)): office((x0 + 0.08, 21.88, x1 - 0.08, S_), 2, "y+", n - 300 + 3); SAY(21.72, x0 + (3.6 if n != 342 else 0.6), 2, n, side="y+")
classroom((6.74, 21.88, 15.6, S_), 2, "x+", 344, 3, 3, seed=19); office((15.76, 21.88, 20.1, S_), 2, "y+", 60); SAY(21.72, 9.5, 2, 344, side="y+")
for i, (x, y) in enumerate(((-18.0, 24.4), (-14.0, 24.4), (-16.0, 28.2))): round_table(Fr, at_(2)(x, y), x, y, z, 0.62, OAK, 4)
solid(h, "kitchen", wall("x+", -11.46, 28.0), 0, -0.3, z, 3.4, 0.6, 0.92, 2, draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2 + 0.02, -t / 2 + 0.08), (w / 2, d / 2, t / 2 - 0.04), "paint#c9c2b0@0.1", "z-"), m.box((-w / 2, -d / 2, t / 2 - 0.04), (w / 2, d / 2, t / 2), "granite#4d4842@0.08"), [m.box((-w / 2 + 0.05 + i * 0.68, -d / 2, -t / 2 + 0.12), (-w / 2 + 0.68 + i * 0.68, -d / 2 + 0.02, t / 2 - 0.08), "paint#d6cfbd@0.1", "y+") for i in range(5)], m.lathe([(0, 0.004), (0.2, 0.006), (0.22, 0.012)], (0.3, 0, t / 2), "steel#8d9092@0.1", 12), m.tube((0.3, 0.2, t / 2), (0.3, 0.05, t / 2 + 0.25), 0.014, STEELY, 6), m.box((-1.3, -0.1, t / 2), (-0.8, 0.22, t / 2 + 0.3), "paint#26282b@0.1", "z-"), m.box((1.0, -0.05, t / 2), (1.22, 0.18, t / 2 + 0.36), "paint#26282b@0.1", "z-"))); sofa(h, "staff0", Frame(-23.0, 14.2, math.pi), 0, 0, z, 2, 2.0); sofa(h, "staff1", Frame(-27.4, 14.2, math.pi), 0, 0, z, 2, 2.0, "canvas#34454f@0.25"); round_table(Fr, at_(2)(-25.2, 16.2), -25.2, 16.2, z, 0.6, OAK, 0); SAY(21.72, -19.6, 2, 345, "STAFF ROOM", "y+")

# ---- The army holds it: set `occupied`.
hold = "occupied"
def banner_at(name, f, u, k, wide, tall, z1, seed):
    p = f.point(u, 0.16); hang(kit, name, (*p[:2], z1), wide, tall, f.yaw, wall_at(f, k, u).name, k, seed=seed)
for i, u in enumerate((FRONT * 9, FRONT * 12)): banner_at(f"occ.front{i}", FACE["front"], u - 0.0, 2, 1.5, 6.4, 12.4, i)
banner_at("occ.end", FACE["end"], 14.2, 1, 1.8, 5.0, 12.2, 3); banner_at("occ.lawn", FACE["lawn"], 5.05, 1, 1.4, 5.4, 12.2, 4)
map_table(h, "occ.map", Frame(-6.0, 8.0, 0.35), 0, 0, G, 0); radio(h, "occ.radio", Frame(-8.4, 9.9, 1.2), 0, 0, G, 0); crates(h, "occ.c0", Frame(-1.2, 7.4, math.pi / 2), 0, 0, G, 0, 6, seed=2); crates(h, "occ.c1", Frame(-1.2, 12.6, math.pi / 2), 0, 0, G, 0, 4, seed=5); crates(h, "occ.c2", Frame(-24.4, -14.6, 0), 0, 0, G, 0, 5, seed=1)
kit.light((-6.0, 8.0, G + 1.9), "#ffb765", 420, 7, hold); at_(0)(-6, 8)
def bags(x, y, k, turn, long, rows=4, on_=None):
    z = LEVELS[k] if k < 3 else ROOF; p = sandbags(s, x, y, z, turn, long, rows)
    if k: p.center = (x, y, z + 0.27 * rows / 2); p.props["size"][1] = round(0.27 * rows, 4); p.props["storey"] = k; p.props["supports"] = nearest(h, x, y, z).name; p.meshes = {(tuple(p.center), False, ""): list(p.meshes.values())[0]}
    return p
bags(-18.4, -20.4, 0, 0.0, 2.6); bags(-3.4, -13.9, 0, math.pi / 2, 1.5, 4); bags(-26.4, 19.0, 0, math.pi / 2, 2.4); bags(27.0, 18.9, 0, math.pi / 2, 2.2); bags(-7.3, 0.6, 1, math.pi / 2 - 0.35, 2.2, 3); bags(-7.4, 9.0, 2, math.pi / 2 + 0.3, 2.2, 3)
for i, (x, y) in enumerate(((-33.0, -23.4), (-28.2, 13.4), (28.0, -23.5))): bags(x + (1.2 if i < 2 else -1.2), y, 3, 0.0, 2.8, 3); q = standard(kit, s, (x, y, ROOF), 3.6, hold, nearest(h, x, y, ROOF).name)
for i in range(6): cot(h, f"occ.cot{i}", Frame(23.2 + (i % 3) * 2.2, -4.9 + (i // 3) * 1.6, math.pi / 2), 0, 0, T, 2, seed=i, supports=nearest(h, 23.2 + (i % 3) * 2.2, -4.9 + (i // 3) * 1.6, T).name)
for n, p, note in (("Map table", (-7.6, 6.4, G), "in the gallery behind the glass, radio beside it"), ("Post in the lobby", (-18.4, -21.6, G), "sandbags facing the bus-loop doors"), ("Post at the lawn doors", (-27.6, 19.0, G), ""), ("Gallery post, second floor", (-5.8, 0.8, U), "looks down on the court and the stair"), ("Gallery post, third floor", (-5.6, 9.4, T), ""), ("Roof post over the bus loop", (-33.0, -22.4, ROOF), "standard and sandbags"), ("Roof post over the court", (-27.0, 14.4, ROOF), ""), ("Roof post, north-west corner", (26.8, -22.6, ROOF), "")): kit.place("Occupation: set `occupied`", n, p, note)
