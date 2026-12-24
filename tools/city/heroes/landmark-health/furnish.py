# Under the roof: warm wood and lamps instead of white and teal. The people who hide here sleep on the floor. Runs after dress.py.
WOODY, CREAM = "planks#7d5b3b@0.1", "canvas#e8dcbc@0.1"
VW, VE = lab.Frame(-20.12, 0, -q90), lab.Frame(8.72, 0, q90)  # the end walls: u along the wall, v into the room
def pic(F, u, v, k, out, w=1.1, hh=0.75, low=1.3, sky="paint#8fa9b8@0.05", hill="paint#6d7a4a@0.05", sun=True):
    """A framed landscape: sky, two hills, a river."""
    m = on(F, u, v + 0.5 * out, k); z = LV[k] + low; q = lambda pts, d, mat: m.face([F(u + a, v + d * out, z + c) for a, c in pts], mat, F.way(0, out)); q([(-w / 2 - 0.05, -0.05), (w / 2 + 0.05, -0.05), (w / 2 + 0.05, hh + 0.05), (-w / 2 - 0.05, hh + 0.05)], 0.012, WOODY); q([(-w / 2, 0), (w / 2, 0), (w / 2, hh), (-w / 2, hh)], 0.016, sky); q([(-w / 2, 0), (w / 2, 0), (w / 2, hh * 0.35), (w * 0.15, hh * 0.6), (-w * 0.2, hh * 0.38), (-w / 2, hh * 0.5)], 0.02, hill); q([(-w * 0.1, 0), (w * 0.22, 0), (w * 0.06, hh * 0.32), (w * 0.02, hh * 0.32)], 0.024, "paint#7fb0b8@0.05")
    if sun: q([(w * 0.25 + 0.06 * math.cos(i * 0.785), hh * 0.78 + 0.06 * math.sin(i * 0.785)) for i in range(8)], 0.02, "paint#f0d48a@0.05")

# ---- The gallery over the waiting hall.
light(-18.5, -15.5, -0.9, 1, "upstairs", 700); light(-8.2, -2.8, -0.9, 1, "upstairs", 700); light(3, 7, -0.9, 1, "upstairs", 700); m = b.on(-5.5, -1.6, UP); [seatrow(G_(x, 0.3, math.pi), m, -1.0, 1.0, 0, UP, 0.65, color="paint#c98a3e@0.1") for x in (-2.4,)]; plant(O, -9.0, -1.9, 1, 1.8); plant(O, -1.95, -1.9, 1, 1.8)
notice(O, -8.9, CS1 - 0.08, 1, -1, 1.7, 5); pic(O, -12.4, VY1 + 0.08, 1, 1); pic(O, 3.6, VY1 + 0.08, 1, 1, sky="paint#d9a77a@0.05", hill="paint#5a4a3a@0.05"); sign(-5.4, 0.55, 1, "LOUNGE", 0.0, 1.5, UP + 2.5); fire_(O, 3.4, CS1 - 0.08, 1, -1); papers(-3.4, -1.0, 1, 7, 1.0, 41)
for x, y, t in ((-18.6, -1.5, 0.1), (5.6, -1.7, 1.5)): mattress(f"g{int(x)}", x, y, 1, t + q90, int(x) % 4) if x < 0 else None

# ---- Group room: a ring of chairs on a rug, cushions, beds of those who hide under the low side of the roof.
rug(-17.6, -7.0, -12.0, -3.6, 1, "canvas#5a6f7a@0.1", "canvas#d8c394@0.1"); m = b.on(-14.8, -5.2, UP)
for i in range(9): a = i * 0.698 + 0.2; chair(O, m, -14.8 + 1.75 * math.cos(a), -5.2 + 1.35 * math.sin(a), UP, a - q90, ("paint#8a5a3a@0.1", "paint#3f8f84@0.1")[i % 2], CREAM) if i != 3 else None
m.box((-14.95, -5.35, UP + 0.016), (-14.65, -5.05, UP + 0.14), "paint#e9e6da@0.05", "z-"); m.face([(-14.87, -5.27, UP + 0.142), (-14.73, -5.27, UP + 0.142), (-14.78, -5.2, UP + 0.24), (-14.84, -5.2, UP + 0.24)], PAPER, (0, -1, 0.3))
for i, x in enumerate((-19.0, -17.4, -15.8, -14.2, -12.6, -11.0)): mattress(f"r{i}", x, -8.35, 1, 0.08 * (i % 3 - 1), i) if i != 3 else None
bookshelf(VW, "grp.b", 3.6, 0.19 + 0.0, 1, math.pi, 1.4, 60, 1.6); whiteboard(O, m, -17.4, -15.2, VY1 - 0.08, UP, -1); lamp_(-10.2, -3.0, 1, "upstairs"); lamp_(-19.6, -6.6, 1, "upstairs"); light(-17.5, -14.5, -4.8, 1, "upstairs", 600); [m.text(t, (-16.3, VY1 - 0.11, UP + 1.75 - i * 0.22), 0.13, "paint#2f4f86@0.1", 0.004, right=(1, 0, 0), fit=1.9) for i, t in enumerate(("WATCH 1  DORMER", "WATCH 2  BACK DOOR", "WATCH 3  SLEEP"))]
[m.lathe([(0.05, 0), (0.05, 0.2), (0.02, 0.26)], (-11.2 + 0.14 * (i % 4), -3.4 + 0.14 * (i // 4), UP), "paint#9fc4cf@0.05", 6) for i in range(10)]; [m.box((-10.9 + 0.4 * (i % 2), -4.6 + 0.35 * (i // 2), UP), (-10.55 + 0.4 * (i % 2), -4.3 + 0.35 * (i // 2), UP + 0.24), "planks#b89a6a@0.12", "z-") for i in range(4)]

# ---- The office: four desks, cabinets under the slope, a copier.
for i, (x, y, t) in enumerate(((0.6, -4.2, 0), (2.9, -4.2, 0), (0.6, -6.2, math.pi), (2.9, -6.2, math.pi), (7.6, -5.2, -q90))): desk(O, x, y, 1, t, 70 + i, True, WOODY)
for i in range(6): x = -0.6 + i * 0.95 + (0.6 if i > 2 else 0); m = fix(f"cab{i}", x, -8.9, 1, 0.9, 0.5, 1.05, math.pi, "metalSheet"); m.box((-0.44, -0.25, 0), (0.44, 0.25, 1.05), "paint#8a8f86@0.12", "z-"); [m.box((-0.42, -0.26, 0.05 + j * 0.33), (0.42, -0.25, 0.35 + j * 0.33), "paint#9ba096@0.1", "y+") for j in range(3)]; [m.box((-0.08, -0.28, 0.22 + j * 0.33), (0.08, -0.26, 0.24 + j * 0.33), STEEL_, "y+") for j in range(3)]; boxes(m, -0.4, 0.3, -0.2, 0.1, 1.05, random.Random(i), 0.22) if i % 2 else None
m = fix("copier", 5.6, -3.0, 1, 0.75, 0.7, 1.15, 0, "metalSheet"); m.box((-0.36, -0.33, 0.05), (0.36, 0.33, 0.9), "paint#d5d6cd@0.08"); m.box((-0.36, -0.2, 0.92), (0.36, 0.33, 1.1), "paint#5a5e60@0.1"); m.box((-0.6, -0.2, 0.62), (-0.36, 0.2, 0.65), PAPER); m.box((0.0, -0.34, 0.92), (0.34, -0.2, 1.0), "paint#2f6f8a@0!0.3"); light(0, 3.4, -5.2, 1, "upstairs", 800); light(5.4, 7.6, -5.2, 1, "upstairs", 700); bookshelf(VE, "off.b", -4.0 + 0.6, 0.19, 1, math.pi, 1.2, 64, 1.9); papers(4.9, -5.6, 1, 13, 1.3, 43); placard(O, 7.9 - 1.0, VY1 - 0.08, 1, -1, "BILLS", (1, 1), 0.7); pic(O, 1.9, VY1 - 0.08, 1, -1)

# ---- Two rooms for talking, each its own colour, and the director's.
wall_ = lambda y0, x0, x1, out, k, mat, hh=2.55: b.on((x0 + x1) / 2, y0 + 0.4 * out, LV[k]).face([(x0, y0 + 0.011 * out, LV[k] + 0.12), (x1, y0 + 0.011 * out, LV[k] + 0.12), (x1, y0 + 0.011 * out, LV[k] + hh), (x0, y0 + 0.011 * out, LV[k] + hh)], mat, (0, out, 0))
wall_(CN0 - 0.08, -13.1, -11.1, -1, 1, "paint#7f9a86@0.08"); wall_(CN0 - 0.08, -10.9, -6.7, -1, 1, "paint#b9785a@0.08"); wall_(CN0 - 0.08, -4.3, 0.6, -1, 1, "paint#4f6272@0.08")
rug(-14.6, 2.0, -12.0, 4.6, 1, "canvas#7f9a86@0.1", "canvas#e8dcbc@0.1"); sofa(O, -12.2, 5.6, 1, 0, 1.9, "canvas#5f7a66@0.1"); armchair(-14.6, 3.2, 1, q90, "canvas#c9b27a@0.1"); lamp_(-11.5, 4.6, 1, "upstairs"); plant(O, -14.9, 5.7, 1, 1.6); pic(O, -12.2, CN0 - 0.09, 1, -1, 1.4, 0.8, 1.35); m = b.on(-13.2, 3.3, UP); m.lathe([(0.35, 0.0), (0.04, 0.03), (0.04, 0.4), (0.38, 0.42), (0.38, 0.45), (0, 0.45)], (-13.2, 3.4, UP), WOODY, 12); m.box((-13.3, 3.3, UP + 0.45), (-13.1, 3.45, UP + 0.55), "paint#e9e6da@0.05", "z-"); light(-13.9, -12.5, 2.4, 1, "upstairs", 420, 6)
rug(-10.2, 1.8, -7.4, 4.4, 1, "canvas#b9785a@0.1", "canvas#ead9b4@0.1"); armchair(-9.8, 4.6, 1, 0.5, "canvas#a85a3c@0.1"); armchair(-7.8, 4.6, 1, -0.5, "canvas#a85a3c@0.1"); lamp_(-10.5, 5.7, 1, "upstairs"); m = fix("sand", -8.8, 2.4, 1, 1.0, 0.7, 0.75); m.box((-0.5, -0.35, 0.55), (0.5, 0.35, 0.75), WOODY, "z+"); m.box((-0.46, -0.31, 0.7), (0.46, 0.31, 0.71), "gravelRoof#d9c18e@0.1", "z- x- x+ y- y+"); [m.box((sx * 0.45 - 0.03, sy * 0.3 - 0.03, 0), (sx * 0.45 + 0.03, sy * 0.3 + 0.03, 0.55), WOODY, "z- z+") for sx in (-1, 1) for sy in (-1, 1)]; [m.lathe([(0.03, 0), (0.05, 0.04), (0, 0.09)], (-0.3 + i * 0.15, 0.1 * (i % 3 - 1), 0.71), ("paint#8a8f86@0.1", "paint#c9584a@0.1")[i % 2], 5) for i in range(5)]; light(-9.6, -8.2, 2.4, 1, "upstairs", 420, 6); bookshelf(O, "c2.b", -7.35, 5.94, 1, 0, 1.1, 66, 1.7)
desk(O, -1.2, 3.6, 1, 0, 80, True, WOODY); desk(O, 0.4, 3.6, 1, 0, 81, False, WOODY); [bookshelf(O, f"dir{i}", -3.6 + i * 1.25, 5.94, 1, 0, 1.2, 82 + i) for i in range(3)]; armchair(-3.0, 2.4, 1, -q90 + 0.2, "canvas#33506a@0.1"); armchair(-1.4, 1.7, 1, math.pi - 0.3, "canvas#33506a@0.1"); [pic(lab.Frame(4.52, 0, q90), 1.6 + i * 0.75, 0, 1, 1, 0.45, 0.35, 1.45 + 0.1 * (i % 2), PAPER, "paint#c9b98a@0.05", False) for i in range(5)]; plant(O, 3.9, 5.6, 1, 1.9); light(-2.4, 1.0, 3.0, 1, "upstairs", 700); rug(-3.4, 1.2, 1.8, 2.6, 1, "canvas#33506a@0.1", "canvas#d8c394@0.1"); m = fix("globe", 3.4, 1.6, 1, 0.6, 0.6, 1.1); m.lathe([(0.25, 0), (0.03, 0.05), (0.03, 0.6)], (0, 0, 0), WOODY, 10); ball(m, 0, 0, 0.85, 0.24, "paint#5f8fb8@0.05", 12)

# ---- The lounge of the staff: a kitchen under the slope, the long table, the tree nobody took down.
wallbench(O, "kitchen", -11.6, 9.4, -7.6, 10.05, 1, 0.0, False, 90, pantry, top="granite#5c5f58@0.05"); fridge("lounge", -7.0, 9.6, 1, 0, False); m = b.on(-9.6, 7.6, UP); tables(O, m, -10.0, 7.75, UP, 2.2, 0.8, 0.74, WOODY); [chair(O, m, -10.8 + i * 0.75, 7.75 + o * 0.72, UP, (0 if o > 0 else math.pi) + 0.2 * (i - 1), "paint#8a5a3a@0.1", CREAM) for i in range(3) for o in (-1, 1)]; [m.lathe([(0.12, 0), (0.13, 0.02), (0.02, 0.02)], (-10.7 + i * 0.7, 7.75, UP + 0.742), "paint#eeeee8@0.05", 9) for i in range(3)]; m.lathe([(0.03, 0), (0.03, 0.18)], (-10.3, 7.8, UP + 0.742), "paint#e6dcc0@0.1", 6); m.lathe([(0.012, 0.18), (0, 0.23)], (-10.3, 7.8, UP + 0.742), "paint#ffb04a@0!1.0", 4); kit.light((-10.3, 7.8, UP + 1.3), "#ffb466", 90, 4.5, "candles", flicker=0.2)
sofa(O, -4.6, 9.2, 1, 0, 2.0, "canvas#a85a3c@0.1"); armchair(-6.4 + 0.2, 8.4 + 0.0, 1, 0.9, "canvas#5f7a66@0.1") if False else None; rug(-6.0, 7.0, -3.4, 8.7, 1, "canvas#7a2b2b@0.1", "canvas#e8dcbc@0.1"); light(-10.8, -8.8, 7.2, 1, "upstairs", 600); light(-5.6, -3.6, 7.2, 1, "upstairs", 600); notice(O, -9.9, CN0 + 0.08, 1, 1, 2.2, 8)
m = fix("tree", -7.9, 6.95, 1, 0.9, 0.9, 2.3, 0, "woodPost"); m.tube((0, 0, 0), (0, 0, 0.5), 0.05, "lumber#6b4a2f@0.2", 6); m.lathe([(0.24, 0), (0.28, 0.28), (0.2, 0.26)], (0, 0, 0), "paint#8a2b32@0.1", 9); [m.lathe([(0.55 - i * 0.11, 0.42 + i * 0.36), (0.12, 0.95 + i * 0.36)], (0, 0, 0), ("canvas#2f5a3a@0.2", "canvas#376644@0.2")[i % 2], 9) for i in range(4)]; r_ = random.Random(12)
for i in range(16): t = r_.uniform(0, 1.35); a = i * 2.4; rr = (0.52 - 0.11 * int(t / 0.36)) * (1 - (t % 0.36) / 0.36 * 0.45); m.lathe([(0, -0.035), (0.035, 0), (0, 0.035)], (rr * math.cos(a), rr * math.sin(a), 0.47 + t), ("paint#e2c23a@0!0.5", "paint#c9382c@0.05", "paint#e9ece8@0!0.4")[i % 3], 5)
m.face([(0.09 * math.cos(q90 + i * 0.628) * (1 if i % 2 == 0 else 0.42), 0, 2.14 + 0.09 * math.sin(q90 + i * 0.628) * (1 if i % 2 == 0 else 0.42)) for i in range(10)], "paint#ffd45a@0!0.9", (0, -1, 0)); m.box((-0.5, -0.75, 0), (-0.2, -0.5, 0.2), "paint#c9382c@0.05", "z-"); m.box((-0.1, -0.7, 0), (0.25, -0.45, 0.14), "paint#3f8f84@0.05", "z-"); kit.light((-7.6, 7.4, UP + 1.3), "#ffd48a", 120, 4.5, "upstairs")

# ---- The night room and the files.
def bunk(name, x, y, k, turn, seed):
    m = fix(f"bunk.{name}", x, y, k, 0.95, 2.05, 1.7, turn, "woodPost"); [m.box((sx * 0.45 - 0.035, sy * 0.98 - 0.035, 0), (sx * 0.45 + 0.035, sy * 0.98 + 0.035, 1.7), WOODY, "z-") for sx in (-1, 1) for sy in (-1, 1)]
    for z in (0.35, 1.25): m.box((-0.45, -0.98, z - 0.08), (0.45, 0.98, z), WOODY); m.box((-0.43, -0.96, z), (0.43, 0.96, z + 0.14), SHEET, "z-"); m.box((-0.44, -0.97, z + 0.1), (0.44, 0.2, z + 0.17), CLOTHS[(seed + int(z)) % 4], "z-"); m.box((-0.27, 0.55, z + 0.14), (0.27, 0.9, z + 0.24), "canvas#f2f2ec@0.05", "z-")
bunk("a", -19.55, 7.5, 1, 0, 1); bunk("b", -18.0, 8.7 - 0.3, 1, 0, 2) if False else None; bunk("c", -16.6, 8.55, 1, q90, 3); lockers(O, "night.lock", -18.7 + 0.0, -16.6, CN0 + 0.08, 1, 1, "paint#7f9a86@0.1", 1.7) if False else None; mattress("n1", -14.3, 9.0, 1, q90, 2); desk(O, -13.4 + 0.1, 7.0, 1, -q90, 92, False, WOODY) if False else None; lamp_(-18.6, 9.3, 1, "upstairs", 200) if False else None; light(-17.5, -15.0, 7.1, 1, "upstairs", 500); bookshelf(lab.Frame(-12.58, 0, q90), "night.b", 9.35, 0.19 - 0.0, 1, math.pi, 0.8, 95, 1.3) if False else None; pic(O, -17.0, CN0 + 0.08, 1, 1, 1.0, 0.6, 1.35, "paint#26304a@0.05", "paint#1f2a26@0.05")
for i, x in enumerate((3.6, 5.2, 6.8)): bookshelf(lab.Frame(x, 0, q90), f"rec{i}", 8.55, 0.18, 1, math.pi, 1.9, 100 + i, 1.65); bookshelf(lab.Frame(x, 0, q90), f"rec{i}b", 8.55, -0.18, 1, 0, 1.9, 110 + i, 1.65)
[bookshelf(O, f"rec.n{i}", -0.6 + i * 1.45, 9.95 - 0.1, 1, 0, 1.4, 120 + i, 1.4) for i in range(3)]; m = b.on(0, 7.6, UP); tables(O, m, 0.7, 8.2, UP, 1.4, 0.7, 0.74, WOODY); chair(O, m, 0.7, 7.5, UP, math.pi, "paint#8a5a3a@0.1", CREAM); papers(-0.2, 8.5, 1, 9, 0.8, 47); light(-1, 1.5, 7.2, 1, "upstairs", 600); light(3.5, 7.5, 7.0, 1, "upstairs", 600)

# ---- Colour and what hangs on the walls: every room of the ground floor has a band of its own, broken where a door is.
def band(x0, y0, x1, y1, color, hh=1.0, rail=OAK, k=0, sides="nesw", low=0.13):
    """The room's faces: x0, y0, x1, y1. Doors are found from the openings of the walls."""
    z = LV[k]; m = b.on((x0 + x1) / 2, (y0 + y1) / 2, z)
    for side in sides:
        flat = side in "ns"; at_, a, c = {"n": (y1, x0, x1), "s": (y0, x0, x1), "e": (x1, y0, y1), "w": (x0, y0, y1)}[side]; o = -1 if side in "ne" else 1; cuts = []
        for p in kit.panels:
            q = p.props.get("opening")
            if not q or p.kind not in ("partition", "wall") or abs(p.center[1 if flat else 0] - at_) > 0.45 or abs(math.cos(p.yaw) if flat else math.sin(p.yaw)) < 0.9 or p.center[2] + q[1] > z + hh or p.center[2] > z + 4 or p.center[2] + q[3] < z: continue
            t = math.cos(p.yaw) if flat else math.sin(p.yaw); u, v = sorted(p.center[0 if flat else 1] + t * e for e in (q[0], q[2])); cuts.append((u - 0.09, v + 0.09))
        e = a
        for u, v in [*sorted(cuts), (c, c)]:
            u, v = max(a, min(u, c)), max(a, min(v, c))
            if u - e > 0.05:
                pt = lambda s_, d, zz: (s_, at_ + d * o, zz) if flat else (at_ + d * o, s_, zz); n = (0, o, 0) if flat else (o, 0, 0); m.quad(pt(e, 0.014, z + low), pt(u, 0.014, z + low), pt(u, 0.014, z + hh), pt(e, 0.014, z + hh), color, n)
                if rail: m.quad(pt(e, 0.03, z + hh), pt(u, 0.03, z + hh), pt(u, 0.03, z + hh + 0.06), pt(e, 0.03, z + hh + 0.06), rail, n); m.quad(pt(e, 0.014, z + hh + 0.06), pt(u, 0.014, z + hh + 0.06), pt(u, 0.03, z + hh + 0.06), pt(e, 0.03, z + hh + 0.06), rail, (0, 0, 1))
            e = max(e, v)
Y0, Y1 = CN1 + 0.08, 12.45
for (x0, x1), c in zip(((-24.94, -21.38), (-21.22, -17.78), (-17.62, -14.18), (-14.02, -10.48), (4.18, 7.72), (7.88, 11.32), (11.48, 14.92)), ("#c98f5a", "#7f9fbf", "#8fae7a", "#b98aa6", "#d3b45e", "#6fa39a", "#b9785a")): band(x0, Y0, x1, Y1, f"paint{c}@0.08", 1.0, "paint#e9e7dc@0.05")
band(15.08, Y0, XE, Y1, "paint#8fa9c4@0.08"); band(-10.32, Y0, -6.98, 12.4, "paint#d5d0bd@0.1", 1.3, None); band(-6.82, 10.0, 0.82, 15.2, OAK, 1.2, "planks#7d5b3b@0.1", sides="ne")
band(XW, 0.68, -19.13, 6.12, "tileFloor#dfe6e4@0.05", 1.5, "paint#5f8fb8@0.08"); band(-15.37, 0.68, -10.18, 6.12, "paint#c98f5a@0.08"); band(-10.02, 0.75, -0.98, 6.12, OAK, 1.1, "planks#7d5b3b@0.1", sides="new"); band(8.13, 0.68, 11.15, 6.12, "paint#3d5563@0.08", 2.6, None); band(17.75, 0.68, 21.92, 6.12, "paint#d3b45e@0.08")
band(22.08, -4.25, XE, 6.12, "paint#c9584a@0.08", 0.9, "paint#e9e7dc@0.05"); band(XW, -7.92, -15.43, CS0 - 0.08, "paint#d3b45e@0.08"); band(XW, -16.81, -15.47, -8.08, "paint#5f8fb8@0.08", 1.2, OAK); band(-15.27, -10.85, -12.83, CS0 - 0.08, "tileFloor#7fa6b8@0.05", 1.5, "paint#e9e7dc@0.05"); band(-12.67, -12.25, -10.18, CS0 - 0.08, "tileFloor#c08f86@0.05", 1.5, "paint#e9e7dc@0.05"); [band(1.58, a, 4.47, c, "tileFloor#8fae9a@0.05", 1.5, "paint#e9e7dc@0.05") for a, c in ((0.68, 3.32), (3.48, 6.12))]
band(HE + 0.08, -10.85, 5.17, CS0 - 0.08, "paint#7fae8f@0.08"); band(5.33, -15.15, 11.37, CS0 - 0.08, "paint#8b9aa3@0.1", 1.2, None); band(11.53, -6.42, 21.7, CS0 - 0.08, "paint#c79aa0@0.08"); band(11.53, -14.45, 21.7, -6.58, "paint#c98f5a@0.08", 1.1, OAK)
band(-10.02, -11.0, -9.9, CS0, OAK, 1.1, "planks#7d5b3b@0.1", sides="w"); band(-1.1, -11.0, HE - 0.08, CS0, OAK, 1.1, "planks#7d5b3b@0.1", sides="e")
VW0, VE0 = lab.Frame(-24.94, 0, -q90), lab.Frame(XE, 0, q90)
for F, u, v, out, w, hh, sky, hill in ((O, -6.5, 6.12, -1, 1.5, 0.8, "paint#d9a77a@0.05", "paint#5a4a3a@0.05"), (O, -13.2, -8.08, -1, 0.1, 0.1, WHITE, WHITE), (VE0, 11.9 - 0.4, 0.0, 1, 0.9, 0.6, "paint#8fa9b8@0.05", "paint#6d7a4a@0.05"), (O, 23.0, 8.28, 1, 1.4, 0.8, "paint#a9c4cc@0.05", "paint#7a8a5a@0.05"), (lab.Frame(-15.43, 0, q90), -6.4, 0, 1, 1.4, 0.8, "paint#8fa9b8@0.05", "paint#6d7a4a@0.05")):
    if w > 0.5: pic(F, u, v, 0, out, w, hh, 1.45, sky, hill)
for i, (x0, x1) in enumerate(((-24.94, -21.38), (-21.22, -17.78), (-17.62, -14.18), (-14.02, -10.48), (4.18, 7.72), (7.88, 11.32), (11.48, 14.92))): F = lab.Frame(x0, 0, -q90); pic(F, -9.6 if i in (0, 2, 3, 4, 6) else -11.9, 0, 0, 1, 0.01, 0.01) if False else None; notice(O, x0 + 0.62 + (0.35 if i else 0.0), CN1 + 0.08, 0, 1, 0.8, i) if i in (0, 3, 4, 6) else None
notice(lab.Frame(5.17, 0, q90), -1.9 - 0.2, 0, 0, 1, 0.01, 1) if False else None; notice(O, 3.2, CS0 - 0.08, 0, -1, 1.5, 2); placard(lab.Frame(11.37, 0, q90), -7.4, 0, 0, 1, "COUNT TWICE", (1,), 0.9, art=1); notice(lab.Frame(5.33, 0, -q90), 12.6, 0, 0, 1, 2.2, 5); placard(lab.Frame(5.33, 0, -q90), 5.6, 0, 0, 1, "KEEP COLD", (1,), 0.9, art=0)
notice(lab.Frame(-15.43, 0, q90), -11.4, 0, 0, 1, 2.0, 7) if False else placard(lab.Frame(-15.43, 0, q90), -10.6, 0, 0, 1, "LIFT WITH LEGS", (1, 1), 1.0, art=1); placard(lab.Frame(-19.13, 0, q90), 4.6, 0, 0, 1, "LABEL IT", (1,), 0.8, art=1); placard(O, -14.2 + 0.4, 6.0, 0, 1, "X", ()) if False else None
placard(lab.Frame(17.75, 0, -q90), -5.4, 0, 0, 1, "THE KNEE", (1,), 0.9, art=1); placard(VE0, 3.4 + 0.1, 0, 0, 1, "NO", (1,)) if False else None; notice(lab.Frame(XE, 0, q90), -3.4, 0, 0, 1, 1.4, 3); placard(O, 23.6, -4.25, 0, 1, "BREATHE", (1, 1), 0.8, art=0); placard(lab.Frame(22.08, 0, -q90), -5.6 + 0.0, 0, 0, 1, "WHO IS NEXT", (1,), 0.8, art=0) if False else None
# A roll-down screen with the last slide of the course, a table with a projector.
m = b.on(21, -11, FL); m.box((21.56, -12.9 + 0.0, FL + 2.45), (21.66, -9.9, FL + 2.55), "paint#26282a@0.1") if False else None; F = lab.Frame(11.53, 0, -q90); m = b.on(12, -9.6, FL); q = lambda a, c, lo, hi, d, mat: m.face([F(a, d, FL + lo), F(c, d, FL + lo), F(c, d, FL + hi), F(a, d, FL + hi)], mat, F.way(0, 1)); q(7.3, 10.2, 1.2, 2.9, 0.05, "paint#eef0ea@0!0.25"); q(7.25, 10.25, 2.9, 3.0, 0.055, "paint#26282a@0.1"); q(7.7, 9.8, 1.55, 1.62, 0.054, "paint#c9584a@0.05"); [q(8.0 + i * 0.4, 8.25 + i * 0.4, 1.62, 1.8 + 0.12 * i, 0.054, TEAL) for i in range(4)]; m.text("PRESS HARD  PRESS FAST", F(8.75, 0.054, FL + 2.5), 0.17, INK, 0.003, right=F.way(-1, 0), fit=2.4)
for i, (x, y) in enumerate(((9.4, -12.4), (9.4, -10.2))): pillrack(f"m{i}", x, y, 0, 0, 1.6, 30 + i, both=True, empty=0.2 * i) if i == 1 else None
m = b.on(8.6, -5.4, FL); tables(O, m, 8.4, -5.6, FL, 1.8, 0.8); [m.box((7.8 + i * 0.42, -5.85, FL + 0.74), (8.12 + i * 0.42, -5.45, FL + 0.95 + 0.06 * (i % 2)), ("planks#b89a6a@0.12", "paint#e9e7dc@0.05", "paint#6f9fc4@0.05")[i % 3], "z-") for i in range(3)]; chair(O, m, 8.5, -4.8, FL, 0.1)
[b.clock(x, y, FL, f_) for x, y, f_ in ()]
# Floors of their own, and the painted lines that lead a stranger through the house: red to Emergency, blue to the X-ray, green to the pharmacy.
def floor_(x0, y0, x1, y1, mat, border=None, k=0):
    m = b.on((x0 + x1) / 2, (y0 + y1) / 2, LV[k]); z = LV[k] + 0.003; m.quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), mat, (0, 0, 1))
    if border: [m.quad((a, c, z + 0.001), (d, c, z + 0.001), (d, e, z + 0.001), (a, e, z + 0.001), border, (0, 0, 1)) for a, c, d, e in ((x0, y0, x1, y0 + 0.2), (x0, y1 - 0.2, x1, y1), (x0, y0 + 0.2, x0 + 0.2, y1 - 0.2), (x1 - 0.2, y0 + 0.2, x1, y1 - 0.2))]
floor_(-24.94, -16.81, -15.47, -8.08, "woodFloor#b98d5c@0.1", "woodFloor#8a6239@0.1"); floor_(HE + 0.08, -10.85, 5.17, CS0 - 0.08, "tileFloor#b4c6b4@0.12"); floor_(5.33, -15.15, 11.37, CS0 - 0.08, "concrete#aeb2ac@0.2"); floor_(22.08, -4.25, XE, 6.12, "tileFloor#bcc7cb@0.12"); floor_(11.45, 0.75, 17.45, 6.05, "tileFloor#9fb0ae@0.15")
floor_(-10.02, 0.75, -0.98, 6.12, "carpet#7b8a84@0.15"); floor_(-6.82, CN1 + 0.1, 0.82, 15.2, "tileFloor#b3a98f@0.2", "tileFloor#7f7862@0.2"); floor_(XW, 0.68, -19.13, 6.12, "tileFloor#c2cfd0@0.1"); floor_(11.53, -14.45, 21.7, -6.58, "carpet#8a7a5f@0.15"); floor_(11.53, -6.42, 21.7, CS0 - 0.08, "tileFloor#d3c2be@0.1")
floor_(-9.4, -8.3, -1.6, -1.7, "tileFloor#a9b9ae@0.12", "tileFloor#6f8f83@0.12")
for y0, c, runs in ((-0.95, "paint#c9382c@0.25", [(-5.5, y0_, 22.4) for y0_ in (0,)]), (-0.8, "paint#2f6f9f@0.25", [(-5.5, 0, 14.4)]), (-0.65, "paint#3f8f5a@0.25", [(-5.5, 0, 3.0)])):
    for x0, _, x1 in runs:
        x = x0
        while x < x1 - 0.01: e = min(x + 4.0, x1); m = b.on((x + e) / 2, y0, FL); m.quad((x, y0 - 0.045, FL + 0.005), (e, y0 - 0.045, FL + 0.005), (e, y0 + 0.045, FL + 0.005), (x, y0 + 0.045, FL + 0.005), c, (0, 0, 1)); x = e
# A lath where the slope meets the flat ceiling.
for y, o in ((-6.62, 1), (8.67, -1)):
    for x0, x1 in (((-20.1, VX0 - 0.1), (VX1 + 0.1, 8.7)) if y < 0 else ((-20.1, -12.6), (-12.4, -2.1), (-1.9, 8.7))):
        n = max(1, round((x1 - x0) / 3.5))
        for i in range(n): a, c = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; b.above((a + c) / 2, y + 0.3 * o, FLAT - 2).box((a, y - 0.09, FLAT - 0.2), (c, y + 0.09, FLAT - 0.11), WOODY, "z+")

# The two stairs.
light(-17.9, -16.5, 3.4, 1, "stairs", 750); light(5.6, 7.0, 3.4, 1, "stairs", 750)
