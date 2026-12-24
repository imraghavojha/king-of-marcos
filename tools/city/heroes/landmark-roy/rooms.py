"""Entrance hall, lecture hall and the rooms of the four upper floors. Runs inside model.py."""
C1 = lambda k: LV[k + 1] - 0.3  # ceiling of a storey
CHALK, BOARD = "paint#e9ebe4@0.2", "paint#1f3029@0.25"

# ================================================================ Entrance hall
# The pendulum hangs three storeys through the well: wire and bob are pieces of their own, so the wire can be shot through.
PEN = (21.8, -21.8); hang = min((p for p in kit.panels if p.name.startswith("f4.")), key=lambda p: max(abs(p.center[0] - PEN[0]) - p.props["size"][0] / 2, 0) + max(abs(p.center[1] - PEN[1]) - p.props["size"][1] / 2, 0)).name
BOBZ, SWING = L[1] + 0.95, 0.0
m = b.above(*PEN, L[3]); m.lathe([(0.05, C1(3) - 0.3), (0.12, C1(3) - 0.12), (0.3, C1(3))], (*PEN, 0), "steel#b08a3c@0.15", 14)
wz0, wz1 = BOBZ + 0.36, C1(3) - 0.28
q = kit.panel("pendulum.wire", "rail", "railing", (*PEN, (wz0 + wz1) / 2), 0, 0, (0.06, wz1 - wz0, 0.06), 4, supports=hang, health=12, need=1.0); q.mesh((*PEN, 0), True).tube((0, 0, wz0), (0, 0, wz1), 0.009, "steel#c9cccd@0.1", 5, caps=False)
q = kit.panel("pendulum.bob", "rail", "steelColumn", (*PEN, BOBZ), 0, 0, (0.72, 0.8, 0.72), 5, supports="pendulum.wire", need=1.0); q.mesh((*PEN, BOBZ), True).lathe([(0.0, -0.56), (0.02, -0.4), (0.1, -0.34), *[(0.36 * math.cos(a * math.pi / 10), 0.36 * math.sin(a * math.pi / 10)) for a in range(-3, 5)], (0.05, 0.36), (0.03, 0.42)], (0, 0, 0), "steel#c59a45@0.1", 20)
RO, RI = 2.35, 2.05
for i in range(12):  # the ring of stone round it, with a brass scale of hours
    a0, a1 = 2 * math.pi * i / 12, 2 * math.pi * (i + 1) / 12; am = (a0 + a1) / 2; rm = (RO + RI) / 2; w = 2 * RO * math.sin((a1 - a0) / 2); c = (PEN[0] + rm * math.cos(am), PEN[1] + rm * math.sin(am)); q = kit.panel(f"ring.{i}", "parapet", "limestone", (*c, L[1] + 0.21), am + Q, 0, (w, 0.42, RO - RI), 1); m = q.mesh((*PEN, L[1]), True); u = lambda r_, a: (r_ * math.sin(am - a) * 1.0, -r_ * math.cos(am - a))
    for r_, o in ((RO, 1), (RI, -1)): p0, p1 = u(r_, a0), u(r_, a1); m.quad((*p0, 0), (*p1, 0), (*p1, 0.42), (*p0, 0.42), "granite#5b5750@0.08", (0, -o, 0))
    m.face([(*u(RI, a0), 0.42), (*u(RO, a0), 0.42), (*u(RO, a1), 0.42), (*u(RI, a1), 0.42)], "granite#77726a@0.06", (0, 0, 1)); p0, p1 = u(RI + 0.04, am), u(RO - 0.06, am); m.beam((*p0, 0.424), (*p1, 0.424), 0.02, 0.008, "steel#c59a45@0.1")
m = b.on(*PEN, L[1])
for i in range(24):
    a0, a1 = 2 * math.pi * i / 24, 2 * math.pi * (i + 1) / 24; at_ = lambda r_, a: (PEN[0] + r_ * math.cos(a), PEN[1] + r_ * math.sin(a), L[1] + 0.008); m.face([at_(0.0, 0), at_(RI, a0), at_(RI, a1)], "granite#3c4147@0.05" if i % 2 else "granite#cfc7b2@0.06", (0, 0, 1))
for i in range(36):  # pins that the bob knocks over, one after another; the first ten lie down
    a = 2 * math.pi * i / 36; r_ = 1.82; p = (PEN[0] + r_ * math.cos(a), PEN[1] + r_ * math.sin(a)); m.tube((*p, L[1] + 0.02), (*p, L[1] + 0.17), 0.014, "steel#c59a45@0.1", 4) if i >= 10 else m.tube((*p, L[1] + 0.022), (p[0] + 0.15 * math.cos(a + 0.4), p[1] + 0.15 * math.sin(a + 0.4), L[1] + 0.022), 0.014, "steel#c59a45@0.1", 5)
# Desk by the lift lobby, long benches, three cases with things to look at, the directory.
m = thing("counter", 17.6, -14.7, 3.6, 0.9, 1.1, 1, build="woodPost"); m.box((-1.8, -0.45, 0.08), (1.8, 0.1, 1.05), "planks#7b5c3e@0.12", "z-"); m.box((-1.85, -0.5, 1.05), (1.85, 0.12, 1.1), "granite#3c4147@0.05"); m.box((-1.8, 0.1, 0.7), (1.8, 0.45, 0.74), WOODT); [m.box((u, 0.1, 0), (u + 0.04, 0.45, 0.7), WOODT, "z-") for u in (-1.8, 1.76)]; monitor(lab.Frame(0, 0, math.pi), m, 0.6, -0.25, 0.74); m.box((-1.0, -0.2, 1.1), (-0.7, 0.05, 1.14), "paint#d8c07a@0.12", "z-")
seat_wall(24.2, -14.9, 27.2, -14.35, 1)
def case(x, y, w, d, k, what, turn=0.0):
    """A glass case on a wooden foot; `what` draws the thing inside round (0, 0, 0.9)."""
    m = thing("case", x, y, w, d, 1.9, k, turn, build="woodPost"); m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 0.85), "planks#6d5136@0.12", "z-"); [m.box((u - 0.015, v - 0.015, 0.85), (u + 0.015, v + 0.015, 1.86), BRONZE, "z- z+") for u in (-w / 2 + 0.015, w / 2 - 0.015) for v in (-d / 2 + 0.015, d / 2 - 0.015)]; m.box((-w / 2, -d / 2, 1.86), (w / 2, d / 2, 1.9), BRONZE); what(m)
def turbine(m):
    m.tube((0, -0.12, 1.33), (0, 0.12, 1.33), 0.12, STEEL, 12)
    for i in range(16): a = 2 * math.pi * i / 16; m.beam((0.11 * math.cos(a), -0.05, 1.33 + 0.11 * math.sin(a)), (0.38 * math.cos(a), 0.05, 1.33 + 0.38 * math.sin(a)), 0.07, 0.012, "steel#a9acae@0.15", up=(0, 1, 0.3))
def engine(m): m.box((-0.3, -0.15, 0.9), (0.3, 0.15, 1.15), IRONC); [m.tube((u, 0, 1.15), (u, 0, 1.45), 0.08, "steel#a5703c@0.3", 9) for u in (-0.2, 0, 0.2)]; m.tube((-0.42, 0, 1.0), (0.42, 0, 1.0), 0.03, STEEL, 6); m.tube((0.42, 0, 1.0), (0.46, 0, 1.0), 0.16, IRONC, 12)
def prism(m): m.face([(-0.2, -0.12, 0.95), (0.2, -0.12, 0.95), (0, -0.12, 1.3)], "paint#a9c4cc@0.02", (0, -1, 0)); m.quad((-0.2, -0.12, 0.95), (0, -0.12, 1.3), (0, 0.12, 1.3), (-0.2, 0.12, 0.95), "paint#c3d8dc@0.02", (-1, 0, 0.5)); m.quad((0.2, -0.12, 0.95), (0, -0.12, 1.3), (0, 0.12, 1.3), (0.2, 0.12, 0.95), "paint#93b0ba@0.02", (1, 0, 0.5)); [m.beam((0.1, -0.02 + i * 0.01, 1.12), (0.45, -0.02 + i * 0.03, 1.02 - 0.03 * i), 0.012, 0.004, c_ + "@0!0.5") for i, c_ in enumerate(("paint#d8433a", "paint#e0a23a", "paint#5fb35a", "paint#4a78c8"))]



for x, y, f in ((22.1, -26.6, engine), (20.6, -26.6, prism)): case(x, y, 1.0, 0.6, 1, f, math.pi)

m, at, r = b.hung(17.2, -13.77, L[1] + 1.25, (0, -1), 2.2, 1.5, BRONZE, "paint#22262a@0.05")
for i, w_ in enumerate(("1  HALL  LECTURE  MACHINES", "2  PRINTERS  CLEAN ROOM", "3  LASERS  LOW TEMPERATURE", "4  SEMINARS  READING ROOM", "-  FORGE  TESTING")): m.text(w_, at(-1.0, 1.22 - 0.26 * i, 0.032), 0.12, "paint#e8dfc6@0.1", 0.003, right=r, fit=2.1, centre=False)
for (x, y) in ((18.0, -25.4), (25.6, -25.4), (18.0, -19.6), (25.6, -19.6)): kit.light((x, y, C1(3) - 0.5), "#ffeccb", 2600, 17, "hall"); mm = b.above(x, y, L[3]); mm.tube((x, y, C1(3) - 0.25), (x, y, C1(3)), 0.16, BRONZE, 12, caps=False); mm.face([(x + 0.15 * math.cos(i * Q / 2), y + 0.15 * math.sin(i * Q / 2), C1(3) - 0.24) for i in range(8)], "paint#fff1d6@0!0.7", (0, 0, -1))
kit.light((*PEN, L[1] + 2.4), "#ffe2b0", 500, 7, "hall")

# ================================================================ Lecture hall: seats on fourteen steps, a wall of formulas
LX0, LY_ = -8.9, (Y0 + 0.4, -23.1, -20.9, -16.75)
for i in range(RN - 1):
    x0, z = RX0 + RD * i, L[1] + RH * (i + 1); tier = b.on(x0 + 0.4, -25.0, z)
    for j, (y0, y1) in enumerate(((LY_[0] + 0.05, LY_[1]), (LY_[2], LY_[3] - 0.05))):
        w = y1 - y0; q = kit.panel(f"seats.{i}.{j}", "parapet", "woodPost", (x0 + 0.17, (y0 + y1) / 2, z + 0.4), 0, 0, (0.3, 0.8, w), 1); m = q.mesh((x0, 0, z), True)
        m.box((0.02, y0, 0.0), (0.06, y1, 0.74), "planks#7b5c3e@0.12", "z-"); m.box((0.0, y0, 0.74), (0.34, y1, 0.78), WOODT); n = round(w / 0.62)
        for s_ in range(n): v = y0 + w * (s_ + 0.5) / n; m.box((0.5, v - 0.24, 0.41), (0.86, v + 0.24, 0.46), "canvas#7a2f2c@0.25", "z- y- y+"); m.box((0.86, v - 0.24, 0.5), (0.9, v + 0.24, 0.88), "canvas#7a2f2c@0.25", "z- y- y+")
        for v in (y0 + 0.02, (y0 + y1) / 2, y1 - 0.05): m.box((0.62, v, 0), (0.68, v + 0.04, 0.42), GRAPH, "z-")
# Signs a type case does not have, as strokes in a box one high. Every glyph: (width, [polylines]).
_c = lambda cx, cy, rx, ry, a0=0, a1=360, n=9: [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
GLYPH = {"=": (0.6, [[(0.05, 0.36), (0.55, 0.36)], [(0.05, 0.58), (0.55, 0.58)]]), "+": (0.6, [[(0.05, 0.47), (0.55, 0.47)], [(0.3, 0.22), (0.3, 0.72)]]), "-": (0.5, [[(0.05, 0.47), (0.45, 0.47)]]), "/": (0.5, [[(0.0, -0.08), (0.45, 1.05)]]), "(": (0.3, [_c(0.4, 0.47, 0.3, 0.6, 125, 235, 5)]), ")": (0.3, [_c(-0.1, 0.47, 0.3, 0.6, 55, -55, 5)]), ".": (0.25, [_c(0.12, 0.47, 0.04, 0.04, 0, 360, 4)]), " ": (0.35, []),
         "D": (0.8, [[(0.05, 0.95), (0.75, 0.95), (0.4, 0.05), (0.05, 0.95)]]), "d": (0.55, [_c(0.27, 0.28, 0.2, 0.26, 40, 400), [(0.44, 0.45), (0.42, 0.8), (0.28, 0.98), (0.12, 0.9)]]), "S": (0.55, [[(0.5, 1.12), (0.38, 1.18), (0.3, 1.0), (0.24, 0.0), (0.14, -0.2), (0.02, -0.12)]]), "Z": (0.75, [[(0.68, 0.8), (0.66, 0.96), (0.08, 0.96), (0.42, 0.5), (0.06, 0.02), (0.68, 0.02), (0.7, 0.2)]]),
         "r": (0.5, [[(0.06, -0.25), (0.1, 0.35)], _c(0.27, 0.34, 0.19, 0.24, 170, 530)]), "e": (0.5, [_c(0.3, 0.45, 0.24, 0.17, 40, 180, 5), _c(0.3, 0.16, 0.26, 0.15, 170, 330, 6)]), "p": (0.75, [[(0.02, 0.52), (0.72, 0.58)], [(0.2, 0.54), (0.16, 0.0)], [(0.52, 0.56), (0.52, 0.08), (0.64, 0.0)]]), "y": (0.7, [[(0.35, 1.0), (0.3, -0.22)], [(0.04, 0.6), (0.1, 0.2), (0.32, 0.04), (0.58, 0.22), (0.62, 0.62)]]), "l": (0.5, [[(0.08, 0.98), (0.18, 0.96), (0.46, 0.02)], [(0.27, 0.6), (0.02, 0.02)]]), "h": (0.55, [[(0.12, 1.0), (0.06, 0.02)], [(0.08, 0.4), (0.28, 0.58), (0.4, 0.46), (0.4, 0.02)], [(0.0, 0.76), (0.32, 0.88)]]), "i": (0.25, [[(0.12, 0.55), (0.12, 0.02)], [(0.12, 0.74), (0.13, 0.78)]]), "w": (0.65, [[(0.1, 0.55), (0.03, 0.25), (0.14, 0.03), (0.3, 0.12), (0.32, 0.35)], [(0.32, 0.35), (0.34, 0.12), (0.5, 0.03), (0.6, 0.25), (0.54, 0.55)]]), "V": (0.55, [[(0.0, 0.42), (0.12, 0.5), (0.26, 0.02), (0.6, 1.12)]])}
def chalk(m, words, x, y, z, size, right, out, mat=CHALK, thick=None):
    """Chalk on a board: drawn signs in {}, capitals and figures from the type case; `_` lowers and `^` raises the next sign."""
    i, u = 0, 0.0; thick = thick or 0.045 * size; P3 = lambda a, v: (x + right[0] * a + out[0] * 0.004, y + right[1] * a + out[1] * 0.004, z + v)
    while i < len(words):
        c_, s_, dz, drawn = words[i], size, 0.0, False
        if c_ in "_^": s_, dz = size * 0.6, (-0.18 if c_ == "_" else 0.62) * size; i += 1; c_ = words[i]
        if c_ == "~": drawn = True; i += 1; c_ = words[i]
        if drawn or c_ in "=+-/(). ":
            w, lines_ = GLYPH[c_]
            for line in lines_:
                for p0, p1 in zip(line, line[1:]):
                    d_ = (p1[0] - p0[0], p1[1] - p0[1]); l = math.hypot(*d_) or 1; nx, ny = -d_[1] / l * thick / 2, d_[0] / l * thick / 2; m.face([P3(u + p0[0] * s_ + nx, dz + p0[1] * s_ + ny), P3(u + p1[0] * s_ + nx, dz + p1[1] * s_ + ny), P3(u + p1[0] * s_ - nx, dz + p1[1] * s_ - ny), P3(u + p0[0] * s_ - nx, dz + p0[1] * s_ - ny)], mat, (*out, 0))
            u += (w + 0.1) * s_
        else: m.text(c_, P3(u + 0.27 * s_, dz), s_ * 0.92, mat, 0.004, right=(*right, 0), fit=s_ * 1.2); u += (0.62 if c_ not in "MW" else 0.8) * s_
        i += 1
    return u
bx = LX0 + 0.0; bm = b.on(-8.0, -21.0, L[1]); R_ = (0, 1); face_ = (1, 0)
# Three tall boards above each other two by two, a long strip of the great ones above them.
for y0, y1, z0, z1 in ((-24.6, -20.75, 0.9, 2.35), (-20.65, -16.85, 0.9, 2.35), (-24.6, -20.75, 2.45, 3.9), (-20.65, -16.85, 2.45, 3.9)): bm.box((bx, y0, L[1] + z0), (bx + 0.05, y1, L[1] + z1), "planks#6d5136@0.15", "x-"); bm.face([(bx + 0.052, y0 + 0.04, L[1] + z0 + 0.04), (bx + 0.052, y1 - 0.04, L[1] + z0 + 0.04), (bx + 0.052, y1 - 0.04, L[1] + z1 - 0.04), (bx + 0.052, y0 + 0.04, L[1] + z1 - 0.04)], BOARD, (1, 0, 0))
bx += 0.052
for words, y, z, s_ in (("T=2~p~V(~l/G)", -24.3, 3.15, 0.5), ("~D.E=~r/~e_0", -20.45, 3.2, 0.4), ("~D.B=0", -18.4, 3.2, 0.4), ("~i~h~d_T~y=H~y", -20.4, 2.62, 0.42), ("E=M C^2", -24.3, 2.6, 0.38), ("F=M A", -22.3, 2.6, 0.38), ("~S P~dV=N K T", -24.3, 1.75, 0.34), ("~l=~h/P", -22.2, 1.75, 0.34), ("~D(~r~w)=-~d_T~r", -20.4, 1.75, 0.34), ("~Z F=0", -24.3, 1.15, 0.34), ("~w=~V(G/~l)", -22.9, 1.15, 0.34), ("~w_P=~w-~w_0", -20.4, 1.15, 0.34)):
    try: chalk(bm, words, bx, y, L[1] + z, s_, R_, face_)
    except KeyError as e: raise SystemExit(f"no chalk for {e} in {words}")
INKB = "paint#2d4a63@0.1"  # and the two that matter here, painted over the whole wall
chalk(bm, "T=2~p~V(~l/G)", LX0, -26.0, L[2] + 2.55, 1.25, R_, face_, INKB); chalk(bm, "~i~h~d_T~y=H~y", LX0, -24.4, L[2] + 0.75, 1.25, R_, face_, INKB)
m = thing("desk", -6.6, -19.0, 3.2, 0.85, 0.95, 1, Q, build="woodPost"); m.box((-1.6, -0.42, 0.06), (1.6, 0.42, 0.9), "planks#7b5c3e@0.12", "z-"); m.box((-1.65, -0.45, 0.9), (1.65, 0.45, 0.95), "granite#3c4147@0.05"); m.tube((0.9, 0, 0.95), (0.9, 0, 1.35), 0.03, STEEL, 6); m.lathe([(0.0, 1.3), (0.14, 1.36), (0.17, 1.5), (0.1, 1.62), (0, 1.65)], (0.9, 0, 0), "steel#c9cccd@0.05", 12); m.box((-1.2, -0.2, 0.95), (-0.7, 0.1, 1.0), "paint#1b1c1e@0.1", "z-")
for x in (-7.0, -2.5, 2.0, 6.5, 11.0):
    zc = C1(2); [strip(kit, b, lab.Frame(0, 0, Q), y0, y1, -x, zc, "lecture", 1100, 10, 0.35, n == 0) for n, (y0, y1) in enumerate(((-26.6, -22.6), (-21.4, -17.2)))]
kit.light((-6.4, -20.8, L[1] + 5.2), "#fff1dc", 1200, 9, "lecture")
for y, o in ((Y0 + 0.42, 1), (-16.62, -1)):  # wooden slats on the side walls, in fields, for the sound
    for x0 in (-3.2, 1.4, 6.0): mm = b.on(x0 + 1.5, y + o * 0.4, L[1] + 2); [mm.box((x0 + 0.42 * i, min(y, y + 0.05 * o), L[2] + 0.35), (x0 + 0.42 * i + 0.2, max(y, y + 0.05 * o), L[2] + 2.9), "planks#8b6a47@0.12", "y-" if o > 0 else "y+") for i in range(8)]

# ================================================================ Rooms, floor by floor
NB = 13.9  # inner face of the yard wall
def corridor(k, colour):
    """Light, a clock, notice boards, extinguishers, seats. The long lines run along the corridors."""
    for x0, x1, y in ((-14.6, -1.0, 1.8), (-1.0, 13.0, 1.8), (-8.6, 6.0, -15.0), (6.0, 16.6, -15.0)): strip(kit, b, E, x0 + 0.6, x1 - 0.6, y, C1(k), CIRCUIT[k], 1000, 10)
    strip(kit, b, lab.Frame(0, 0, Q), -13.0, 0.0, 7.5, C1(k), CIRCUIT[k], 900, 9); strip(kit, b, lab.Frame(0, 0, Q), -13.0, 0.0, -15.5, C1(k), CIRCUIT[k], 900, 9); kit.light((19.2, -6.5, C1(k) - 0.4), "#fff1dc", 900, 9, CIRCUIT[k])
    mm = b.above(19.2, -6.5, L[k]); mm.box((18.7, -8.2, C1(k) - 0.05), (19.7, -4.8, C1(k)), "paint#fbf7ee@0!0.5", "z+")
    fluebox(16.0, 3.2, k, (0, -1)); fluebox(-1.0, -13.6, k, (0, -1)) if k != 2 else None; (b.clock(-7.5, 3.2, L[k], (0, -1)) if k % 2 else None)
    big(TX - 0.11, -4.7, k, (-1, 0), str(k), 1.3, 1.2, colour, 0.9)
for k, col in ((1, "paint#6b4a2c@0.1"), (2, "paint#c99a1f@0.1"), (3, "paint#7fa0c4@0.1"), (4, "paint#4c5534@0.1")): corridor(k, col)
# Lifts: two cars with steel doors, standing where they stopped.
for k in (1, 2, 3, 4):
    for i, y in enumerate((-6.88, -9.88)): mm = b.on(TX + 0.4, y, L[k]); [mm.quad((TX + 0.02, y + o * 0.01, L[k] + 0.02), (TX + 0.02, y + o * 0.62, L[k] + 0.02), (TX + 0.02, y + o * 0.62, L[k] + 2.28), (TX + 0.02, y + o * 0.01, L[k] + 2.28), "steel#a3a6a8@0.15", (-1, 0, 0)) for o in (-1, 1)]; mm.box((TX - 0.1, y + 0.95, L[k] + 1.05), (TX - 0.09, y + 1.07, L[k] + 1.25), "steel#c9cccd@0.1", "x+")

def lab_rows(x0, x1, ys, k, top, on=True, tint="paint#5df08a@0!0.8", what=None):
    """Long lab benches with instruments and stools on one side."""
    for j, y in enumerate(ys):
        w = x1 - x0; cx = (x0 + x1) / 2
        def stuff(m, w_, d, z, j=j):
            n = max(2, round(w_ / 1.6))
            for i in range(n):
                u = -w_ / 2 + w_ * (i + 0.5) / n
                if what: what(m, u, z, i + j)
                elif (i + j) % 3 == 2: m.box((u - 0.2, -0.05, z), (u + 0.18, 0.2, z + 0.1), GRAPH, "z-"); m.box((u - 0.1, -0.3, z), (u + 0.2, -0.12, z + 0.015), "paint#ece6d6@0.1", "z-")
                else: scope(m, u, 0.08, z, 0.0, tint)
        bench(cx, y, w, 0.85, k, top, stuff=stuff); stools([(x0 + w * (i + 0.5) / max(2, round(w / 1.6)), y - 0.75) for i in range(max(2, round(w / 1.6)))], k)

def office(x0, y0, x1, y1, k, n=2, face=1):
    """Desks at the window with a bookcase against the inner wall. `face` +1: the window is on the +y side."""
    for i in range(n): desk(x0 + (x1 - x0) * (i + 0.5) / n, (y1 - 1.35) if face > 0 else (y0 + 1.35), k, (0.0 if face > 0 else math.pi) + 0.0, on=(i + k) % 3 == 0)
    if int(x0 * 7) % 3: cupboard((x0 + x1) / 2, y0 + 0.23 if face > 0 else y1 - 0.23, 1.8, 0.45, 1.95, k, math.pi if face > 0 else 0, "planks#6d5136@0.12")
    else: y = y0 + 0.2 if face > 0 else y1 - 0.2; c = (x0 + x1) / 2; b.shelf(nm("books"), c - 0.7, y - 0.17, c + 0.7, y + 0.17, L[k], 1.95, k, face=(0, face), seed=k * 17 + int(x0 * 3) + 90)
    lines(x0, y0, x1, y1, k, 2, "x", 850, lit=1)

# ---------------------------------------------------------------- First floor: teaching
def track(m, u, z, i):
    m.box((u - 0.75, -0.06, z + 0.06), (u + 0.75, 0.04, z + 0.13), "steel#b3b6b8@0.1"); [m.box((u + s_, -0.1, z), (u + s_ + 0.04, 0.08, z + 0.06), GRAPH, "z-") for s_ in (-0.65, 0.6)]; m.box((u - 0.3 + 0.25 * (i % 3), -0.08, z + 0.13), (u - 0.16 + 0.25 * (i % 3), 0.06, z + 0.2), REDP, "z-")
lab_rows(-13.6, -9.0, (6.0, 8.6, 11.2), 1, "paint#2c2f31@0.15", what=track); lab_rows(-7.9, -5.0, (6.0, 8.6), 1, "paint#2c2f31@0.15", what=track); lines(-15.1, 3.5, -4.1, NB, 1, 2, "x", 1200); whiteboard(E, b.on(-12, 4, L[1]), -11.0, -7.6, 3.4, L[1], 1); cupboard(-4.4, 8.0, 1.8, 0.45, 2.0, 1, -Q)
lab_rows(-2.9, 1.0, (6.2, 8.8, 11.4), 1, "planks#b08a5c@0.15"); lab_rows(2.4, 5.4, (8.8, 11.4), 1, "planks#b08a5c@0.15"); lines(-3.9, 3.5, 6.9, NB, 1, 2, "x", 1200); b.poster(-0.6, 3.4, L[1], (0, 1), ("COLOUR CODE",), ("BLACK 0 RED 2", "YELLOW 4", "BLUE 6"), 0.8, 0.9)
# Store of demonstrations: shelves, a belt generator, a bell jar, a giant spring.
for x in (8.4, 11.3): mach("rack", x, 13.4, 1, 0.0)
m = thing("generator", 9.4, 10.6, 0.8, 0.8, 2.1, 1); m.box((-0.3, -0.3, 0), (0.3, 0.3, 0.35), REDP, "z-"); m.tube((0, 0, 0.35), (0, 0, 1.4), 0.09, "paint#d9d3bf@0.1", 10, caps=False); m.lathe([(0.0, 1.38), (0.2, 1.42), (0.36, 1.6), (0.38, 1.76), (0.28, 1.98), (0.0, 2.08)], (0, 0, 0), "steel#d0d3d5@0.03", 16)
bench(12.6, 8.0, 2.8, 1.0, 1, stuff=lambda m, w, d, z: (m.lathe([(0.22, 0), (0.22, 0.3), (0.16, 0.44), (0, 0.5)], (-0.8, 0, z), "paint#a8c0c4@0.02", 14), m.tube((-0.8, 0, z), (-0.8, 0, z + 0.02), 0.3, IRONC, 14), [m.beam((0.2 + 0.1 * i, 0, z + 0.02), (0.2 + 0.1 * i, 0, z + 0.3 + 0.03 * i), 0.02, 0.02, "steel#c59a45@0.2") for i in range(7)])); m = thing("wave", 15.2, 8.6, 0.6, 3.2, 1.25, 1); [m.beam((-0.25, -1.5 + 0.12 * i, 1.0 + 0.16 * math.sin(i * 0.5)), (0.25, -1.5 + 0.12 * i, 1.0 - 0.16 * math.sin(i * 0.5)), 0.02, 0.02, "steel#d0d3d5@0.1") for i in range(26)]; m.beam((0, -1.55, 1.0), (0, 1.55, 1.0), 0.03, 0.03, IRONC); [m.box((-0.03, v - 0.03, 0), (0.03, v + 0.03, 1.0), IRONC, "z-") for v in (-1.52, 1.52)]; lines(7.1, 3.5, 16.9, NB, 1, 2, "x", 900)
# Robot cell: an arm behind a fence.
m = thing("robot", 22.0, 9.8, 1.3, 1.3, 2.3, 1); OR = "paint#d9742a@0.15"; m.box((-0.5, -0.5, 0), (0.5, 0.5, 0.2), GRAPH, "z-"); m.tube((0, 0, 0.2), (0, 0, 0.75), 0.3, OR, 14); m.beam((0, 0.0, 0.75), (0.25, 0.1, 1.75), 0.26, 0.3, OR, up=(0, 1, 0)); m.tube((0.25, -0.12, 1.75), (0.25, 0.32, 1.75), 0.2, GRAPH, 12); m.beam((0.25, 0.1, 1.8), (-0.85, -0.1, 2.15), 0.2, 0.22, OR); m.tube((-0.85, -0.1, 2.15), (-0.95, -0.1, 1.8), 0.08, STEEL, 8); m.box((-1.03, -0.16, 1.62), (-0.87, -0.04, 1.8), GRAPH)
for i, (x0, y0, x1, y1) in enumerate(((19.4, 7.4, 21.6, 7.4), (22.9, 7.4, 24.8, 7.4), (24.8, 7.4, 24.8, 12.4), (19.4, 7.4, 19.4, 12.4))):
    l = math.dist((x0, y0), (x1, y1)); q = kit.panel(f"fence{i}", "rail", "railing", ((x0 + x1) / 2, (y0 + y1) / 2, L[1] + 0.95), math.atan2(y1 - y0, x1 - x0), 0, (l, 1.9, 0.06), 1); m = q.mesh(None, True); n = max(2, round(l / 0.2)); [m.box((-l / 2 + l * j / n - 0.008, -0.008, -0.8), (-l / 2 + l * j / n + 0.008, 0.008, 0.92), "paint#2a2b2d@0.2", "z- z+ y-") for j in range(1, n)]; [m.box((-l / 2, -0.02, v), (l / 2, 0.02, v + 0.04), YELLOWP) for v in (-0.85, 0.91)]; [m.box((s_ * (l / 2 - 0.03) - 0.03, -0.03, -0.95), (s_ * (l / 2 - 0.03) + 0.03, 0.03, 0.95), YELLOWP, "z-") for s_ in (-1, 1)]
desk(18.6, 5.0, 1, math.pi, on=True); desk(26.3, 5.6, 1, -Q); cupboard(27.3, 11.4, 1.6, 0.45, 2.0, 1, -Q); lines(17.1, 3.5, 27.6, NB, 1, 2, "x", 1200)

for x in (-17.6, -14.6): desk(x, -1.2, 1, 0.0, on=False)
b.shelf("books.w1", -19.5, -5.35, -17.4, -5.0, L[1], 2.0, 1, face=(0, 1), seed=5); lines(-19.6, -5.4, -9.1, 0.2, 1, 1, "x", 900)
round_table(E, b.on(-13.6, -11.2, L[1]), -13.6, -11.2, L[1]); lines(-19.6, -13.4, -9.1, -8.6, 1, 1, "x", 900); cupboard(-19.3, -11.2, 2.0, 0.45, 1.9, 1, Q)
# Preparation room behind the lecture hall.
bench(-13.6, -22.4, 3.6, 1.1, 1, "paint#2c2f31@0.15", stuff=lambda m, w, d, z: (scope(m, -1.2, 0.0, z), m.lathe([(0.05, 0), (0.12, 0.1), (0.05, 0.24), (0.04, 0.34)], (0.0, 0.1, z), "paint#a8c0c4@0.02", 10), m.lathe([(0.1, 0), (0.1, 0.22)], (0.5, -0.1, z), "paint#7fa0c4@0.05", 10), m.box((0.9, -0.2, z), (1.4, 0.2, z + 0.28), WOODT, "z-")))
for i in range(3): cupboard(-19.2, -26.2 + 1.5 * i, 1.4, 0.5, 2.0, 1, Q) if i < 2 else None
mach("cart", -10.4, -20.0, 1, 0.2); mach("tank", -9.6, -17.3, 1); mach("rack", -13.6, -26.7, 1, math.pi); lines(-19.6, -27.1, -9.1, -16.6, 1, 2, "x", 1000)
# Inner rooms: store of the workshop, washrooms, the electric car of the students.
mach("rack", -4.4, -12.9, 1, math.pi); mach("rack", -5.4, -3.2, 1, Q); bench(-0.6, -5.4, 3.0, 1.0, 1); mach("laser", 1.4, -11.6, 1, 0); lines(-6.0, -13.4, 3.0, 0.2, 1, 2, "x", 900)
for i in range(4):
    y0 = -12.9 + 1.5 * i; m = thing("stall", 5.0, y0, 1.8, 0.05, 1.95, 1, kind="partition", build="metalSheet"); m.box((-0.9, -0.02, 0.15), (0.9, 0.02, 1.95), "paint#7d8a72@0.15")
    if i < 3: mm = b.on(5.2, y0 + 0.75, L[1]); mm.lathe([(0.14, 0), (0.12, 0.2), (0.21, 0.4), (0.17, 0.4), (0.08, 0.25)], (5.2, y0 + 0.75, L[1]), "paint#eceae4@0.05", 10); mm.box((5.5, y0 + 0.55, L[1] + 0.35), (5.72, y0 + 0.95, L[1] + 0.8), "paint#eceae4@0.05", "z-")
mm = b.on(5.6, -3.5, L[1]); mm.box((5.4, -5.6, L[1] + 0.8), (5.9, -1.4, L[1] + 0.86), "granite#3c4147@0.05"); [mm.lathe([(0.05, 0.72), (0.17, 0.86), (0.19, 0.9), (0.15, 0.88), (0.0, 0.78)], (5.64, y, L[1]), "paint#eceae4@0.05", 10) for y in (-5.0, -3.5, -2.0)]; mm.face([(5.9, -5.6, L[1] + 1.1), (5.9, -1.4, L[1] + 1.1), (5.9, -1.4, L[1] + 2.0), (5.9, -5.6, L[1] + 2.0)], "steel#b9c0c2@0.02", (-1, 0, 0)); lines(3.1, -13.4, 5.9, 0.2, 1, 1, "y", 700)
m = thing("racecar", 10.0, -6.2, 1.5, 3.4, 1.15, 1); m.box((-0.36, -1.6, 0.18), (0.36, 1.1, 0.5), "paint#2d5f9a@0.1", "z-"); m.box((-0.2, 1.1, 0.2), (0.2, 1.65, 0.38), "paint#2d5f9a@0.1", "z-"); m.box((-0.3, -0.35, 0.5), (0.3, -0.2, 0.95), GRAPH); [m.tube((s_ * 0.55, v, 0.25), (s_ * 0.74, v, 0.25), 0.25, "paint#17181a@0.3", 12) for s_ in (-1, 1) for v in (-1.1, 1.0)]; [m.tube((s_ * 0.36, v, 0.26), (s_ * 0.6, v, 0.26), 0.02, STEEL, 5, caps=False) for s_ in (-1, 1) for v in (-1.1, 1.0)]; [m.tube((s_ * 0.25, -0.4, 0.5), (s_ * 0.18, -0.4, 1.1), 0.02, STEEL, 5) for s_ in (-1, 1)]; m.tube((-0.18, -0.4, 1.1), (0.18, -0.4, 1.1), 0.02, STEEL, 5); m.box((-0.65, 1.55, 0.1), (0.65, 1.7, 0.14), GRAPH); m.box((-0.5, -1.7, 0.85), (0.5, -1.45, 0.9), GRAPH)
bench(12.9, -5.6, 2.6, 0.8, 1, turn=Q); mach("cart", 7.6, -3.4, 1, 0.5); lines(6.1, -13.4, 13.9, 0.2, 1, 2, "x", 900); cupboard(8.2, -13.1, 2.0, 0.45, 1.9, 1, math.pi)

# ---------------------------------------------------------------- Second floor: making and measuring
for j, y in enumerate((-25.9, -23.4, -20.9)):  # the room full of printers: three rows back to back
    for i in range(6): mach("printer", -18.6 + 1.45 * i, y, 2, 0.0 if j != 1 else math.pi)
SPOOLS = ("paint#c9443a@0.1", "paint#e0a23a@0.1", "paint#4a8f5a@0.1", "paint#3f6fae@0.1", "paint#e6e2d6@0.1", "paint#2a2b2d@0.1")
m = thing("spools", -9.4, -19.4, 3.6, 0.35, 2.0, 2, -Q); m.box((-1.8, 0.13, 0), (1.8, 0.17, 2.0), WHITEP, "z-"); [m.box((-1.8, -0.17, 0.3 + 0.42 * j), (1.8, 0.13, 0.33 + 0.42 * j), WHITEP) for j in range(4)]; [m.tube((-1.6 + 0.4 * i, -0.13, 0.46 + 0.42 * j), (-1.6 + 0.4 * i, -0.03, 0.46 + 0.42 * j), 0.12, SPOOLS[(i * 5 + j * 2) % 6], 7) for j in range(4) for i in range(9) if (i * 7 + j * 3) % 8]
bench(-14.1, -17.6, 3.4, 0.9, 2, stuff=lambda m, w, d, z: ([m.lathe([(0.09, 0), (0.05, 0.1), (0.1, 0.2), (0.03, 0.3)], (-1.3 + 0.35 * i, 0.1 * (i % 2), z), SPOOLS[i % 5], 8) for i in range(6)], m.box((1.0, -0.2, z), (1.5, 0.2, z + 0.12), GRAPH, "z-"))); lines(-19.6, -27.1, -9.1, -16.6, 2, 3, "x", 1000)
# Clean room: yellow light, white benches, hoods, polished tanks. No flame may be lit here.
YEL = "paint#ffc93a@0!0.75"
for y in (-11.8, -9.3, -6.8, -4.3, -1.8): strip(kit, b, E, -5.4, 9.8, y, C1(2), "cleanroom", 0, 1, light=False, wide=0.3); mm = b.above(2.2, y, L[2]); mm.face([(-5.4, y - 0.15, C1(2) - 0.052), (9.8, y - 0.15, C1(2) - 0.052), (9.8, y + 0.15, C1(2) - 0.052), (-5.4, y + 0.15, C1(2) - 0.052)], YEL, (0, 0, -1))
for x in (-3.4, 1.2, 5.8):
    for y in (-10.4, -3.0): kit.light((x, y, C1(2) - 0.5), "#ffbf2e", 1000, 9, "cleanroom")
WH = "paint#e4e4de@0.08"
for i, (x, y) in enumerate(((-3.0, -10.9), (1.0, -10.9), (5.0, -10.9), (-2.0, -2.6), (3.0, -2.6))):
    m = thing("hood", x, y, 2.2, 1.0, 2.3, 2, 0.0 if y < -6 else math.pi); m.box((-1.1, -0.5, 0.05), (1.1, 0.5, 0.88), WH, "z-"); m.box((-1.1, 0.4, 0.88), (1.1, 0.5, 2.3), WH); m.box((-1.1, -0.45, 1.75), (1.1, 0.4, 2.3), WH); [m.box((s_ * 1.08 - 0.02, -0.45, 0.88), (s_ * 1.08 + 0.02, 0.4, 1.75), "steel#c9cccd@0.1") for s_ in (-1, 1)]; m.face([(-1.0, -0.3, 1.749), (1.0, -0.3, 1.749), (1.0, 0.3, 1.749), (-1.0, 0.3, 1.749)], YEL, (0, 0, -1)); [m.lathe([(0.06, 0), (0.06, 0.16)], (-0.6 + 0.3 * j, 0.0, 0.88), ("paint#a8c0c4@0.02", "steel#c9cccd@0.05")[j % 2], 8) for j in range(4)]
for i, x in enumerate((-3.6, -1.4, 8.9)): m = thing("still", x, -6.6, 1.0, 1.0, 1.9, 2); m.tube((0, 0, 0.6), (0, 0, 1.5), 0.42, "steel#d0d3d5@0.05", 14); m.lathe([(0.42, 1.5), (0.3, 1.75), (0.1, 1.9)], (0, 0, 0), "steel#d0d3d5@0.05", 14); [m.beam((0.36 * math.cos(v), 0.36 * math.sin(v), 0), (0.36 * math.cos(v), 0.36 * math.sin(v), 0.65), 0.05, 0.05, STEEL, up=(1, 0, 0)) for v in (0.7, 2.8, 4.9)]; m.tube((0.42, 0, 1.0), (0.5, 0, 1.0), 0.13, GRAPH, 10)
bench(3.2, -6.6, 3.6, 1.2, 2, WH, body=WH, stuff=lambda m, w, d, z: (m.lathe([(0.16, 0), (0.16, 0.06), (0.05, 0.1), (0.05, 0.4), (0.12, 0.46)], (-1.2, 0, z), WHITEP, 10), scope(m, 0.2, 0.2, z, 0, "paint#ffd76a@0!0.6"), m.box((0.9, -0.3, z), (1.5, 0.1, z + 0.05), "steel#c9cccd@0.05", "z-")))
cupboard(13.5, -5.2, 2.6, 0.5, 2.0, 2, -Q, WH, 6); seat_wall(11.5, -12.6, 12.1, -10.6, 2, WH); [strip(kit, b, E, 10.8, 13.6, y, C1(2), "level2", 700, 7) for y in (-10.0, -3.5)]
mm = b.on(12.6, -1.0, L[2])
for i in range(5): mm.box((13.62, -12.6 + 0.6 * i, L[2] + 0.75), (13.8, -12.2 + 0.6 * i, L[2] + 1.95), "canvas#eceae2@0.15"); mm.box((13.75, -12.45 + 0.6 * i, L[2] + 1.95), (13.8, -12.35 + 0.6 * i, L[2] + 2.05), STEEL)

# North side: computers, measuring, the electron microscope, a lounge.
for j, y in enumerate((5.6, 8.0, 10.4)):
    for x0 in (-13.2, -7.4): mm = b.on(x0, y, L[2]); tables(E, mm, x0, y, L[2], 3.2, 0.75); [monitor(E, mm, x0 + u, y + 0.12, L[2] + 0.74, on=(i + j) % 4 == 0) for i, u in enumerate((-1.0, 0.0, 1.0))]; [chair(E, mm, x0 + u, y - 0.65, L[2], math.pi) for u in (-1.0, 0.05, 1.0)]
lines(-15.1, 3.5, -4.1, NB, 2, 2, "x", 1000)
m = thing("cmm", 1.6, 8.6, 3.0, 2.0, 2.6, 2, build="limestone"); m.box((-1.5, -1.0, 0.6), (1.5, 1.0, 0.85), "granite#2f3236@0.03"); [m.box((u - 0.15, v - 0.15, 0), (u + 0.15, v + 0.15, 0.6), GRAPH, "z- z+") for u in (-1.2, 1.2) for v in (-0.7, 0.7)]; m.box((-0.2, -1.1, 0.85), (0.2, -0.85, 2.1), WHITEP); m.box((-0.2, 0.85, 0.85), (0.2, 1.1, 2.1), WHITEP); m.box((-0.25, -1.15, 2.1), (0.25, 1.15, 2.4), WHITEP); m.box((-0.12, -0.12, 1.4), (0.12, 0.12, 2.6), GRAPH); m.tube((0, 0, 1.1), (0, 0, 1.4), 0.02, STEEL, 6); m.lathe([(0, 1.07), (0.02, 1.09), (0, 1.11)], (0, 0, 0), REDP, 6); m.lathe([(0.25, 0.85), (0.25, 0.95), (0.12, 1.0), (0.12, 1.06)], (0.0, 0, 0), STEEL, 14)
desk(5.0, 11.8, 2, on=True); bench(-2.9, 9.2, 4.0, 0.8, 2, turn=Q); cupboard(5.4, 3.7, 2.2, 0.45, 2.0, 2, math.pi); lines(-3.9, 3.5, 6.9, NB, 2, 2, "x", 1000)
m = thing("microscope", 12.0, 9.8, 1.2, 1.2, 2.7, 2); m.box((-0.6, -0.6, 0), (0.6, 0.6, 0.7), WHITEP, "z-"); m.lathe([(0.32, 0.7), (0.32, 1.1), (0.22, 1.15), (0.22, 1.7), (0.28, 1.75), (0.28, 2.0), (0.16, 2.1), (0.16, 2.6), (0, 2.7)], (0, 0, 0), WHITEP, 16); [m.tube((0.2 * math.cos(v), 0.2 * math.sin(v), 1.3), (0.5 * math.cos(v), 0.5 * math.sin(v), 1.5), 0.06, STEEL, 8) for v in (0.6, 2.4, 4.2)]
desk(9.6, 9.8, 2, Q, 2.0, 0.9, on=True); m = thing("rackserver", 15.9, 9.0, 0.8, 1.0, 2.1, 2, Q); m.box((-0.4, -0.5, 0), (0.4, 0.5, 2.1), GRAPH, "z-"); [m.quad((-0.32, -0.505, 0.2 + 0.16 * i), (0.32, -0.505, 0.2 + 0.16 * i), (0.32, -0.505, 0.3 + 0.16 * i), (-0.32, -0.505, 0.3 + 0.16 * i), "paint#5b6065@0.1", (0, -1, 0)) for i in range(11)]; [m.quad((0.2, -0.508, 0.24 + 0.32 * i), (0.23, -0.508, 0.24 + 0.32 * i), (0.23, -0.508, 0.26 + 0.32 * i), (0.2, -0.508, 0.26 + 0.32 * i), "paint#5df08a@0!0.9", (0, -1, 0)) for i in range(5)]; lines(7.1, 3.5, 16.9, NB, 2, 2, "x", 900)
def sofa(x, y, k, turn=0.0, w=2.0, mat="canvas#b98f1f@0.3"): m = thing("sofa", x, y, w, 0.85, 0.8, k, turn, build="woodPost"); m.box((-w / 2, -0.42, 0.12), (w / 2, 0.42, 0.42), mat); m.box((-w / 2, 0.2, 0.42), (w / 2, 0.42, 0.8), mat, "z-"); [m.box((s_ * (w / 2 - 0.09) - 0.09, -0.42, 0.42), (s_ * (w / 2 - 0.09) + 0.09, 0.2, 0.58), mat, "z-") for s_ in (-1, 1)]
sofa(25.0, 13.3, 2); sofa(27.1, 10.4, 2, -Q); sofa(22.6, 10.4, 2, Q); b.table(24.9, 10.6, L[2], 1.2, 0.7, 0.45); round_table(E, b.on(19.6, 7.0, L[2]), 19.6, 7.0, L[2], 0.7, seats=4); cupboard(18.0, 13.6, 1.4, 0.5, 1.9, 2, 0, "paint#9d2b28@0.15", 1); lines(17.1, 3.5, 27.6, NB, 2, 2, "x", 900)
for x0, y0, y1, f in ((-19.5, -5.3, 0.1, 1), (-19.5, -13.4, -8.7, -1)):  # west rooms: laser cutters; drawings
    if f > 0: mach("laser", -17.6, -1.4, 2); mach("laser", -14.6, -1.4, 2); cupboard(-19.3, -3.6, 1.6, 0.45, 2.0, 2, Q)
    else: bench(-13.6, -11.0, 4.0, 1.3, 2, stuff=lambda m, w, d, z: [m.box((-1.7 + 0.9 * i, -0.45, z), (-0.95 + 0.9 * i, 0.4, z + 0.012), ("paint#b9ccd0@0.1", "paint#ece6d6@0.1")[i % 2], "z-") for i in range(4)])
    lines(-19.6, y0, -9.1, y1, 2, 1, "x", 900)
# The gallery round the hall, second floor: seats and a view down on the pendulum.
seat_wall(22.6, -14.3, 25.4, -13.8, 2); seat_wall(20.0, -14.3, 21.6, -13.8, 3)

# ---------------------------------------------------------------- Third floor: light and cold
def optical(x, y, w, d, beams, seed):
    """An optical table: a thick honeycomb slab on four air legs with mirrors, a laser head and its beams."""
    m = thing("optics", x, y, w, d, 1.15, 3, build="steelColumn"); m.box((-w / 2, -d / 2, 0.68), (w / 2, d / 2, 0.92), "paint#17191c@0.1"); m.face([(-w / 2 + 0.03, -d / 2 + 0.03, 0.921), (w / 2 - 0.03, -d / 2 + 0.03, 0.921), (w / 2 - 0.03, d / 2 - 0.03, 0.921), (-w / 2 + 0.03, d / 2 - 0.03, 0.921)], "steel#9b9ea1@0.1", (0, 0, 1)); [m.tube((u * (w / 2 - 0.35), v * (d / 2 - 0.3), 0), (u * (w / 2 - 0.35), v * (d / 2 - 0.3), 0.68), 0.13, "steel#6c6e70@0.2", 10, caps=False) for u in (-1, 1) for v in (-1, 1)]
    for pts, col in beams:
        for p, q in zip(pts, pts[1:]): m.beam((*p, 1.05), (*q, 1.05), 0.008, 0.008, col, caps=False)
        for i, p in enumerate(pts[1:-1]): t = seed + i * 1.3; m.tube((*p, 0.92), (*p, 1.0), 0.012, STEEL, 5); m.beam((p[0] - 0.04 * math.cos(t), p[1] - 0.04 * math.sin(t), 1.05), (p[0] + 0.04 * math.cos(t), p[1] + 0.04 * math.sin(t), 1.05), 0.012, 0.08, "paint#8fb3c9@0.02")
        p = pts[0]; m.box((p[0] - 0.42, p[1] - 0.07, 0.96), (p[0], p[1] + 0.07, 1.12), GRAPH); p = pts[-1]; m.box((p[0] - 0.04, p[1] - 0.05, 0.92), (p[0] + 0.06, p[1] + 0.05, 1.12), "paint#1b1c1e@0.1", "z-")
GREEN, RED_, BLUE_ = "paint#47ff6a@0!1.0", "paint#ff3a2e@0!1.0", "paint#4f8cff@0!1.0"
optical(-2.6, -10.0, 3.4, 1.6, [([(-1.1, -0.5), (1.3, -0.5), (1.3, 0.5), (-0.6, 0.5), (-0.6, 0.0), (0.8, 0.0)], GREEN)], 1); optical(-2.6, -4.4, 3.4, 1.6, [([(-1.1, 0.5), (0.9, 0.5), (0.9, -0.4), (-0.9, -0.4), (-0.9, 0.1), (0.4, 0.1)], RED_)], 2); optical(1.9, -4.6, 1.5, 3.4, [([(-0.2, -1.3), (0.5, -1.3), (0.5, 1.2), (-0.4, 1.2), (-0.4, -0.6)], BLUE_)], 3)
for y, col in ((-10.0, "#6dff8a"), (-4.4, "#ff5a4a")): kit.light((-2.6, y, L[3] + 1.6), col, 60, 5, "lasers")
desk(2.2, -10.4, 3, -Q, on=True); cupboard(-5.7, -2.2, 2.0, 0.45, 2.0, 3, Q, GRAPH); lines(-6.0, -13.4, 4.0, 0.2, 3, 2, "x", 700)
[b.above(-2.6, y, L[3]).box((-4.3, y - 0.8, C1(3) - 0.7), (-0.9, y + 0.8, C1(3) - 0.62), "steel#6c6e70@0.2") for y in (-10.0, -4.4)]
# Dark laboratory: a steel ball for plasma glows violet.
m = thing("plasma", 9.4, -6.4, 2.4, 2.4, 2.6, 3); ball = [(1.0 * math.cos(math.radians(a)), 1.4 + 1.0 * math.sin(math.radians(a))) for a in range(-75, 90, 15)]; m.lathe([(0.3, 0.0), (0.26, 0.45), *ball, (0.0, 2.4)], (0, 0, 0), "steel#b9bcbe@0.08", 20)
for v in range(6): a = v * math.pi / 3 + 0.3; c, s_ = math.cos(a), math.sin(a); m.tube((0.92 * c, 0.92 * s_, 1.4), (1.16 * c, 1.16 * s_, 1.4), 0.2, "steel#8d9093@0.15", 12); m.face([(1.165 * c - 0.13 * s_ * math.cos(t * math.pi / 4), 1.165 * s_ + 0.13 * c * math.cos(t * math.pi / 4), 1.4 + 0.13 * math.sin(t * math.pi / 4)) for t in range(8)], "paint#b26bff@0!1.0", (c, s_, 0))
kit.light((9.4, -8.2, L[3] + 1.5), "#b478ff", 220, 7, "lasers"); kit.light((8.0, -5.0, L[3] + 1.5), "#b478ff", 160, 6, "lasers"); desk(6.0, -2.0, 3, 0.0, on=True); desk(12.7, -2.6, 3, -Q, on=True); mach("tank", 13.3, -5.4, 3); lines(4.1, -13.4, 13.9, 0.2, 3, 1, "x", 500); cupboard(10.6, -13.1, 2.0, 0.45, 2.0, 3, math.pi, GRAPH)
# North rooms: prisms and lenses, X-rays behind lead, a room for sound with wedges on every wall, telescopes.
def lens(m, u, z, i): m.box((u - 0.7, -0.05, z), (u + 0.7, 0.05, z + 0.05), "paint#17191c@0.1", "z-"); [m.tube((u - 0.5 + 0.5 * j, -0.015, z + 0.2), (u - 0.5 + 0.5 * j, 0.015, z + 0.2), 0.09, ("paint#a8c8d4@0.02", GRAPH)[(i + j) % 2], 8) for j in range(3)]
lab_rows(-13.6, -9.0, (6.0, 8.6, 11.2), 3, "paint#17191c@0.12", what=lens); lab_rows(-7.9, -5.0, (6.0, 8.6), 3, "paint#17191c@0.12", what=lens); lines(-15.1, 3.5, -4.1, NB, 3, 2, "x", 800)
m = thing("xray", 1.6, 10.8, 2.4, 1.6, 2.2, 3); m.box((-1.2, -0.8, 0), (1.2, 0.8, 0.8), "paint#c9c6b8@0.2", "z-"); m.box((-1.2, -0.8, 0.8), (1.2, 0.8, 2.2), "paint#c9c6b8@0.2", "z-"); m.upright([(-0.9, 1.0), (0.9, 1.0), (0.9, 1.9), (-0.9, 1.9)], -0.805, "paint#d8a63a@0.02!0.25", -1); [m.box((u - 0.02, -0.84, 1.3), (u + 0.02, -0.8, 1.6), STEEL, "y+") for u in (-0.05, 0.05)]; m.box((0.95, -0.82, 1.2), (1.12, -0.8, 1.6), GRAPH, "y+"); desk(-2.2, 8.6, 3, Q, on=True); b.poster(0.6, 3.4, L[3], (0, 1), ("X-RAYS",), ("LAMP ON", "STAY OUT"), field="paint#d9b23a@0.1", ink="paint#2a2624@0.1"); lines(-3.9, 3.5, 6.9, NB, 3, 2, "x", 800); cupboard(6.5, 10.6, 2.0, 0.45, 2.0, 3, -Q, GRAPH)
WEDGE = "canvas#39434e@0.4"
def wedges(x0, y0, x1, y1, k, face, z0=0.1, z1=4.3, step=0.62):
    mm = b.on((x0 + x1) / 2 + face[0] * 0.5, (y0 + y1) / 2 + face[1] * 0.5, L[k]); l = math.dist((x0, y0), (x1, y1)); d = ((x1 - x0) / l, (y1 - y0) / l); n = max(1, round(l / step)); rows_ = round((z1 - z0) / step)
    for i in range(n):
        for j in range(rows_):
            u0, u1, v0, v1 = l * i / n, l * (i + 1) / n, L[k] + z0 + (z1 - z0) * j / rows_, L[k] + z0 + (z1 - z0) * (j + 1) / rows_; at = lambda u, v, o: (x0 + d[0] * u + face[0] * o, y0 + d[1] * u + face[1] * o, v)
            if (i + j) % 2: vm = (v0 + v1) / 2; mm.quad(at(u0, v0, 0.02), at(u1, v0, 0.02), at(u1, vm, 0.4), at(u0, vm, 0.4), WEDGE, (face[0], face[1], -0.8)); mm.quad(at(u0, v1, 0.02), at(u1, v1, 0.02), at(u1, vm, 0.4), at(u0, vm, 0.4), WEDGE, (face[0], face[1], 0.8))
            else: um = (u0 + u1) / 2; mm.quad(at(u0, v0, 0.02), at(u0, v1, 0.02), at(um, v1, 0.4), at(um, v0, 0.4), WEDGE, (face[0] - d[0] * 0.8, face[1] - d[1] * 0.8, 0)); mm.quad(at(u1, v0, 0.02), at(u1, v1, 0.02), at(um, v1, 0.4), at(um, v0, 0.4), WEDGE, (face[0] + d[0] * 0.8, face[1] + d[1] * 0.8, 0))
wedges(7.1, 7.0, 7.1, 13.9, 3, (1, 0)); wedges(16.9, 3.6, 16.9, 10.6, 3, (-1, 0)); wedges(10.2, 3.4, 13.4, 3.4, 3, (0, 1))
m = thing("speaker", 12.0, 9.0, 0.6, 0.6, 1.6, 3); m.box((-0.25, -0.25, 0.6), (0.25, 0.25, 1.6), GRAPH); m.tube((0, 0, 0), (0, 0, 0.6), 0.04, STEEL, 6); [m.tube((0, -0.26, v), (0, -0.25, v), r_, "paint#5b6065@0.1", 12) for v, r_ in ((0.85, 0.17), (1.25, 0.12), (1.47, 0.05))]; lines(7.1, 3.5, 16.9, NB, 3, 1, "x", 500)
m = thing("telescope", 22.4, 9.6, 1.4, 1.4, 2.3, 3); m.tube((0, 0, 0), (0, 0, 1.0), 0.16, WHITEP, 10); m.box((-0.2, -0.2, 1.0), (0.2, 0.2, 1.3), GRAPH); m.tube((-0.3, -0.55, 1.1), (0.4, 0.75, 2.1), 0.2, "paint#2d5f9a@0.1", 14); m.tube((0.4, 0.75, 2.1), (0.42, 0.79, 2.13), 0.21, GRAPH, 14); desk(19.0, 11.9, 3); desk(25.8, 11.9, 3); lab_rows(18.6, 21.4, (6.4,), 3, "paint#17191c@0.12", what=lens); cupboard(27.3, 7.6, 2.2, 0.45, 2.0, 3, -Q, GRAPH); lines(17.1, 3.5, 27.6, NB, 3, 2, "x", 900)
m, at, r = b.hung(22.4, 3.4, L[3] + 1.0, (0, 1), 2.6, 1.7, GRAPH, "paint#0e1a30@0.1")
for i in range(26): n = (i * 7919 + 31) % 997; u, v, e = -1.15 + 2.3 * (n % 97) / 97, 0.15 + 1.4 * (n % 61) / 61, 0.008 + 0.01 * (i % 3); m.face([at(u - e, v, 0.034), at(u, v - e, 0.034), at(u + e, v, 0.034), at(u, v + e, 0.034)], "paint#e8ecf4@0!0.4", (0, 1, 0))
# West rooms and south side: low temperature, vacuum, solar cells.
for i in range(3): m = thing("dewar", -18.2 + 1.3 * i, -1.2, 0.75, 0.75, 1.5, 3); m.lathe([(0.34, 0.12), (0.36, 0.2), (0.36, 1.0), (0.2, 1.25), (0.1, 1.3), (0.1, 1.45), (0, 1.5)], (0, 0, 0), "steel#c9cccd@0.05", 14); [m.tube((0.26 * math.cos(v), 0.26 * math.sin(v), 0), (0.26 * math.cos(v), 0.26 * math.sin(v), 0.14), 0.05, GRAPH, 6) for v in (0.5, 2.6, 4.7)]
bench(-12.8, -1.5, 3.0, 0.9, 3, "paint#17191c@0.12"); lines(-19.6, -5.4, -9.1, 0.2, 3, 1, "x", 900); office(-19.5, -13.4, -9.2, -8.7, 3, 2, face=-1)
m = thing("cryostat", -14.4, -22.4, 2.2, 2.2, 3.2, 3); [m.box((u - 0.07, v - 0.07, 0), (u + 0.07, v + 0.07, 2.9), "paint#2d5f9a@0.15", "z-") for u in (-1.0, 1.0) for v in (-1.0, 1.0)]; [m.box((-1.07, v - 0.07, 2.75), (1.07, v + 0.07, 2.9), "paint#2d5f9a@0.15") for v in (-1.0, 1.0)]; m.box((-1.0, -0.12, 2.75), (1.0, 0.12, 2.95), GRAPH); m.lathe([(0.0, 0.5), (0.4, 0.55), (0.42, 0.7), (0.42, 2.3), (0.55, 2.32), (0.55, 2.42), (0.3, 2.45), (0.3, 2.75)], (0, 0, 0), "steel#d0a04a@0.1", 18)
lab_rows(-18.6, -15.4, (-18.0,), 3, "paint#17191c@0.12"); mach("tank", -10.0, -25.6, 3); mach("tank", -10.9, -25.6, 3); desk(-18.3, -25.7, 3, math.pi, on=True); lines(-19.6, -27.1, -9.1, -16.6, 3, 2, "x", 900)
lab_rows(-7.4, 0.8, (-24.8, -21.6), 3, "paint#17191c@0.12", tint="paint#5fb0ff@0!0.8"); lines(-8.9, -27.1, 1.9, -16.6, 3, 2, "x", 900); cupboard(-8.6, -21.6, 2.4, 0.45, 2.0, 3, Q, GRAPH)
for i in range(3):  # solar cells on frames, turned to the south windows
    x = 4.2 + 3.0 * i; m = thing("solar", x, -23.6, 2.2, 1.2, 1.6, 3); [m.beam((u, 0.5, 0), (u, 0.45, 1.5), 0.05, 0.05, STEEL, up=(1, 0, 0)) for u in (-0.9, 0.9)]; m.quad((-1.1, -0.5, 0.45), (1.1, -0.5, 0.45), (1.1, 0.42, 1.55), (-1.1, 0.42, 1.55), "paint#16284a@0.03", (0, -1, 0.8)); m.quad((-1.1, -0.48, 0.44), (1.1, -0.48, 0.44), (1.1, 0.44, 1.54), (-1.1, 0.44, 1.54), WHITEP, (0, 1, -0.8)); [m.beam((-1.1 + 0.44 * j, -0.505, 0.452), (-1.1 + 0.44 * j, 0.415, 1.552), 0.012, 0.004, "steel#c9cccd@0.1", up=(0, -1, 0.8)) for j in range(1, 5)]
bench(6.6, -18.4, 4.2, 0.9, 3, "paint#17191c@0.12"); lines(2.1, -27.1, 12.9, -16.6, 3, 2, "x", 900)

# ---------------------------------------------------------------- Fourth floor: books and talk
for j, y in enumerate((-10.6, -8.2, -5.6, -3.2)): mm = b.on(-2.6, y, L[4]); tables(E, mm, -2.7, y, L[4], 3.0, 0.7, top="planks#8b6a47@0.12"); [chair(E, mm, -2.7 + u, y - 0.6, L[4], math.pi, "planks#6d5136@0.12", "canvas#6a7058@0.3") for u in (-0.95, 0.0, 0.95)]
whiteboard(E, b.on(-3, -0.6, L[4]), -5.2, -2.2, 0.2, L[4], -1); lines(-6.0, -13.4, 2.0, 0.2, 4, 2, "y", 900)
mach("rack", 5.6, -8.2, 4, -Q); [b.shelf(nm("books"), 5.5, y - 1.0, 5.85, y + 1.0, L[4], 2.1, 4, face=(-1, 0), seed=40 + int(-y)) for y in (-5.7, -3.2)]
lines(2.1, -13.4, 5.9, 0.2, 4, 1, "y", 600)
for i in range(3): x = 7.7 + 2.3 * i; b.shelf(nm("books"), x - 0.2, -12.6, x + 0.2, -9.6, L[4], 2.0, 4, "planks#6d5136@0.12", face=(-1, 0), seed=60 + i)
sofa(12.9, -3.0, 4, -Q, mat="canvas#5f6a48@0.3"); sofa(10.0, -5.6, 4, 0.0, mat="canvas#5f6a48@0.3"); b.table(9.8, -2.6, L[4], 1.6, 0.9, top="planks#6d5136@0.12"); [chair(E, b.on(9.8, -2.6, L[4]), 9.8 + u, -2.6 + v, L[4], t, "planks#6d5136@0.12") for u, v, t in ((-0.4, -0.75, math.pi), (0.4, -0.75, math.pi))]; lines(6.1, -13.4, 13.9, 0.2, 4, 2, "x", 800)
for x0, x1, n in ((-15.1, -4.1, 4), (-3.9, 6.9, 4), (7.1, 16.9, 3), (17.1, 27.6, 4)): office(x0 + 0.4, 3.5, x1 - 0.4, NB, 4, n)
for x0, x1, n in ((-19.5, -9.2, 3), (-8.8, 1.8, 3), (2.2, 12.8, 3)): office(x0 + 0.4, -27.0, x1 - 0.4, -16.7, 4, n, face=-1)
office(-19.5, -13.4, -9.2, -8.7, 4, 2, face=-1); round_table(E, b.on(-15.6, -2.6, L[4]), -15.6, -2.6, L[4], 0.8, "planks#6d5136@0.12", 4); cupboard(-10.4, -5.05, 2.0, 0.6, 1.1, 4, math.pi, "planks#6d5136@0.12"); lines(-19.6, -5.4, -9.1, 0.2, 4, 1, "x", 800)
# The room over the forecourt: a long table with a model of the hill, chairs with a view over the town.
m = thing("model", 20.6, -21.6, 5.2, 2.0, 1.0, 4, build="woodPost"); m.box((-2.6, -1.0, 0.7), (2.6, 1.0, 0.8), "planks#6d5136@0.12"); [m.box((u - 0.06, v - 0.06, 0), (u + 0.06, v + 0.06, 0.7), "planks#6d5136@0.12", "z- z+") for u in (-2.4, 2.4) for v in (-0.85, 0.85)]
for i in range(6):
    u0, u1 = -2.5 + 5.0 * i / 6, -2.5 + 5.0 * (i + 1) / 6; h_ = lambda u: 0.81 + 0.13 * math.exp(-((u + 0.6) / 1.1) ** 2); m.quad((u0, -0.92, h_(u0)), (u1, -0.92, h_(u1)), (u1, 0.92, h_(u1)), (u0, 0.92, h_(u0)), "canvas#8b8a5a@0.3", (0, 0, 1))
for u, v, w, d, hh in ((-0.9, -0.2, 0.5, 0.42, 0.16), (-0.65, 0.3, 0.32, 0.3, 0.07), (-1.5, -0.1, 0.5, 0.45, 0.12), (0.4, 0.5, 0.3, 0.22, 0.14), (1.2, -0.5, 0.6, 0.2, 0.08), (1.6, 0.2, 0.25, 0.45, 0.1), (0.5, -0.6, 0.3, 0.2, 0.1), (2.1, 0.6, 0.3, 0.3, 0.06), (-2.1, 0.5, 0.35, 0.25, 0.09)): m.box((u - w / 2, v - d / 2, 0.8), (u + w / 2, v + d / 2, 0.86 + hh), "paint#e6e0d0@0.1", "z-")
for u in (-1.6, 0.0, 1.6): chair(E, b.on(20.6, -23.2, L[4]), 20.6 + u, -23.25, L[4], math.pi, "planks#6d5136@0.12", "canvas#6a7058@0.3")
lines(13.2, -27.0, 27.6, -16.8, 4, 2, "x", 1000); sofa(26.9, -21.0, 4, -Q, mat="canvas#5f6a48@0.3")

# Corridor walls: notices where people wait, plates at the doors.
for k in (1, 2, 3, 4):
    for i, (x, n) in enumerate(((-12.2, 1), (-1.6, 3), (9.2, 5), (20.0, 7))): plate(x + 1.05, 3.2, k, (0, -1), f"{k}{n:02d}", 0.3)
    for x, n in ((-17.0, 11), (-6.4, 13), (4.4, 15)): (plate(x + 1.05, -16.4, k, (0, 1), f"{k}{n}", 0.3) if k > 2 else None)
    b.cork(1.6, 3.2, L[k], (0, -1), seed=k); (b.cork(-13.0, -16.4, L[k], (0, 1), 2.2, seed=k + 5) if k % 2 == 0 else None)
    b.poster(-8.9, -11.0, L[k], (1, 0), (("OPEN HOUSE",), ("PRINT IT",), ("LASER DAY",), ("READING WEEK",))[k - 1], (("SATURDAY", "THE PENDULUM", "AT NOON"), ("BRING A FILE", "ROOM 211"), ("COVER YOUR", "EYES"), ("TEA AT FOUR",))[k - 1], 0.9, 1.2, field=("paint#d8c07a@0.12", "paint#e6e2d6@0.1", "paint#9fb6cc@0.1", "paint#c9c3a2@0.12")[k - 1]); b.waste(-8.6, 0.0 - 6.2 + 3.0, L[k])
seat_wall(4.9 + 0.7, 2.6, 8.2, 3.05, 1); seat_wall(5.6, 2.6, 8.2, 3.05, 3); seat_wall(5.6, 2.6, 8.2, 3.05, 4)

# ================================================================ Link and common room
for k in (1, 2, 3, 4):
    z = LV[k + 1] - 0.3 if k < 4 else LTOP - 0.3
    for x in (-34.0, -28.0, -22.5): mm = b.above(x, -9.0, L[k]); mm.tube((x, -9.0, z - 0.06), (x, -9.0, z), 0.16, "paint#fbf7ee@0!0.5", 10); kit.light((x, -9.0, z - 0.4), "#fff1dc", 800, 9, "link")
    if k > 1: seat_wall(-33.4, -12.6, -30.6, -12.1, k); seat_wall(-27.4, -12.6, -24.6, -12.1, k)
for x, y in ((-29.0, -3.4), (-25.4, -3.4)): round_table(E, b.on(x, y, L[1]), x, y, L[1], 0.7, seats=4)
sofa(-40.4, -26.6 + 0.2, 1, math.pi, 2.4, "canvas#5a4a44@0.3"); sofa(-37.2, -26.4, 1, math.pi, 2.4, "canvas#5a4a44@0.3"); [round_table(E, b.on(x, y, L[1]), x, y, L[1], 0.7, seats=4) for x, y in ((-39.6, -22.6), (-35.6, -23.4), (-39.4, -18.0))]
m = thing("bar", -41.6 + 0.6, -14.6, 0.7, 2.4, 1.0, 1, build="woodPost"); m.box((-0.35, -1.2, 0), (0.35, 1.2, 0.95), "planks#7b5c3e@0.12", "z-"); m.box((-0.38, -1.22, 0.95), (0.38, 1.22, 1.0), "granite#3c4147@0.05"); m.box((-0.2, 0.3, 1.0), (0.2, 0.8, 1.45), "steel#a3a6a8@0.1", "z-"); [strip(kit, b, E, -41.6, -32.6, y, NROOF - 0.3, "level1", 900, 9) for y in (-24.0, -17.0)]
for i in range(3): m = thing("switch", -40.4 + 0.95 * i, 0.5, 0.9, 0.6, 2.1, 0, math.pi, z=YARD); m.box((-0.45, -0.3, 0), (0.45, 0.3, 2.1), "paint#8f9a92@0.25", "z-"); m.box((-0.3, -0.31, 1.3), (0.3, -0.3, 1.7), GRAPH, "y+"); m.quad((-0.2, -0.315, 1.4), (-0.12, -0.315, 1.4), (-0.12, -0.315, 1.48), (-0.2, -0.315, 1.48), "paint#5df08a@0!0.8", (0, -1, 0))
mm = b.above(-36.0, 6.0, YARD); mm.box((-36.6, 3.4, L[1] - 0.42), (-36.2, 9.0, L[1] - 0.35), "paint#fbf7ee@0!0.5"); kit.light((-36.4, 6.2, L[1] - 0.9), "#fff1dc", 700, 9, "works")
# Stairs keep one lamp a landing.
for k in range(1, 5): kit.light((23.6, -3.1, LV[k + 1] - 0.6), "#ffeccb", 500, 7, "stairs"); kit.light((-17.4, 12.6, LV[k + 1] - 0.6), "#ffeccb", 500, 7, "stairs"); [b.above(x, y, L[k]).box((x - 0.5, y - 0.12, LV[k + 1] - 0.36), (x + 0.5, y + 0.12, LV[k + 1] - 0.3), "paint#fbf7ee@0!0.5", "z+") for x, y in ((20.6, -3.1), (-17.4, 4.6))]
kit.light((-17.4, 12.6, L[1] - 0.6), "#ffeccb", 500, 7, "stairs")
