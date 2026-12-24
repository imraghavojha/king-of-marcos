# Rooms and what stands in them. Runs inside model.py.
import rooms as R_

def by(F, u, v, way):
    """A frame at a point of F whose back is a wall: `way` is where it looks (u+, u-, v+, v-)."""
    return lab.Frame(*F(u, v), F.angle + {"u+": -math.pi / 2, "u-": math.pi / 2, "v+": 0.0, "v-": math.pi}[way])
def mesh(F, u, v, k): return b.on(*F(u, v), L[k])
G0 = lab.Frame()

# ---- Bedrooms. Most are stripped: a bare mattress, an empty desk, a poster nobody wanted.
def bedroom(F, ub, um, v0, v1, k, st, i, row):
    z = L[k]; sg = 1 if um > ub else -1; toward, back = ("u+", "u-") if sg > 0 else ("u-", "u+"); rnd = random.Random(i * 31 + 7); m = mesh(F, (ub + um) / 2, (v0 + v1) / 2, k); metal = i % 3 != 1; maple = i % 4 != 2; across = i % 5 == 3
    BedF = by(F, (ub + um) / 2 - 0.1 * sg, v1 - 0.02, "v-") if across else by(F, ub + 0.02 * sg, v1 - 1.1, toward); DeskF = by(F, um - 0.02 * sg, v1 - (1.95 if across else 0.95), back); DrF = by(F, ub + 0.02 * sg, v1 - 1.75, toward) if across else by(F, um - 0.02 * sg, v1 - 2.0, back)
    state = {"b": "slats" if i % 6 == 4 else "bare", "h": "messy" if i % 2 else "bare", "l": "made", "s": "bare"}[st]
    r.bed(m, BedF, z, state, metal, i); r.desk(m, DeskF, z, {"b": "", "h": "paper" if i % 2 else "", "l": "books laptop lamp mug", "s": "mug"}[st], maple, i); r.dresser(m, DrF, z, {"b": 0, "h": 2 + i % 2, "l": 0, "s": 0}[st], maple, i)
    cu, cv = DeskF(0.0, 1.12 if st != "l" else 0.95); C = lab.Frame(cu, cv, DeskF.angle + math.pi + rnd.uniform(-0.5, 0.5)); r.chair(m, C, z, R_.MAPLE if maple else "paint#5a5148@0.1", None if i % 3 else R_.NAVY)
    P = by(F, um, v1 - 1.3, back) if i % 2 else by(F, ub, v1 - 1.1, toward)
    if st == "b" and i % 3 == 0 or st == "h" or st == "l": r.poster(m, P, z + 1.35, seed=i)
    if st == "l": r.poster(m, by(F, ub, v1 - 2.6, toward), z + 1.3, 0.45, 0.6, seed=i + 3)
    s0, s1 = by(F, ub, v1, toward), by(F, um, v1, back)
    if st in "lh" or i % 4 == 0:
        a, c = F(ub + 0.05 * sg, v1 - 0.06, z + 2.5), F(um - 0.05 * sg, v1 - 0.06, z + 2.5); r.lightstring(m, a, c, 9, st == "l", seed=i, fallen=st == "h", out=F.way(0, -1))
    if st == "h":
        r.suitcase(m, lab.Frame(*F((ub + um) / 2 + 0.1 * sg, v0 + 1.75), F.angle + rnd.uniform(-0.6, 0.6)), z, True, i) if i % 2 == 0 else r.heap(m, lab.Frame(*F((ub + um) / 2 + 0.1 * sg, v0 + 1.6), F.angle), z, i, 3)
        r.carton(m, by(F, um - 0.05 * sg, v0 + 0.5, back), z, open_=True, fill=R_.CLOTHS[i % 6])
    if st == "l": a, c = sorted((um - 0.75 * sg, ub + 1.05 * sg)); r.flat(m, F, a, v1 - 2.2, c, v1 - 0.5, z + 0.012, ("carpet#6d4a3c@0.2", "carpet#3f5263@0.2")[i % 2]); r.bin(m, by(F, um - 0.03 * sg, v0 + 1.1, back), z); kit.light((*DeskF(0.35, 0.4), z + 1.35), "#ffd19a", 170, 4.0, "rooms")
    if st == "b" and i % 4 == 1: r.carton(m, by(F, um - 0.05 * sg, v0 + 0.55, back), z)
    if st == "h" or (st == "b" and i % 3 == 1): x, y = F((ub + um) / 2, (v0 + v1) / 2); a = b.above(x, y, z); a.lathe([(0.17, 0.0), (0.13, -0.09), (0.0, -0.12)], (x, y, HI[k]), "paint#fff1da@0!0.5", 8); kit.light((x, y, HI[k] - 0.5), "#ffe7c6", 300, 5.0, "rooms")
for q in ROOMS: bedroom(*q)
for F, ub, um, v0, v1, k, st, i, row in ROOMS:
    if k == 0: u0, u1 = sorted((ub, um)); r.flat(mesh(F, (ub + um) / 2, (v0 + v1) / 2, 0), F, u0, v0, u1, v1, L[0] + 0.004, PLANK)

# ---- Living rooms and washrooms.
def living(F, s_, hf, vb, k, ab, i, row, c):
    z = L[k]; U = lambda u: u * s_; out, inn = ("u-", "u+") if s_ > 0 else ("u+", "u-"); m = mesh(F, U(4.2), vb / 2, k); stay = "l" in ab; hurry = "h" in ab
    r.sofa(f"sofa{k}{row}{c:.0f}{s_}", by(F, U(hf - 0.09), vb / 2 + 0.15, out), z, k, 1.9)
    if hf > 5.6: r.lowtable(m, by(F, U(hf - 1.36), vb / 2 + 0.15, out), z, stuff=0 if not (stay or hurry) else i + 1)
    r.screen(m, by(F, U(2.5), 0.95, inn), z, 0.95 if stay else 0 if i % 3 else 0.8)
    if i % 2 == 0 or stay: r.poster(m, by(F, U(hf - 0.07), vb / 2 + 0.2, out), z + 1.45, 0.8, 0.58, seed=i + 1)
    if stay: a, e = F(U(hf - 0.1), 0.25, z + 2.45), F(U(hf - 0.1), vb - 0.25, z + 2.45); r.lightstring(m, a, e, 11, True, seed=i, out=F.way(-s_, 0)); r.fridge(m, by(F, U(2.75), vb - 0.09, "v-"), z)
    if hurry: r.bag(m, by(F, U(hf - 0.4), 0.12, "v+"), z, i); r.carton(m, by(F, U(hf - 0.95), vb - 0.5, "v+"), z, open_=i % 2 == 0)
    x, y = F(U(4.2), vb / 2); a = b.above(x, y, z); a.face([(x - 0.3, y - 0.3, HI[k] - 0.02), (x + 0.3, y - 0.3, HI[k] - 0.02), (x + 0.3, y + 0.3, HI[k] - 0.02), (x - 0.3, y + 0.3, HI[k] - 0.02)], "paint#fff1da@0!0.5", (0, 0, -1)); kit.light((x, y, HI[k] - 0.45), "#ffe7c6", 380 if stay or hurry else 240, 6.0, "rooms")
    m = mesh(F, U(1.2), 1.0, k); u0, u1 = sorted((U(0.07), U(2.42))); r.checker(m, F, u0, 0.07, u1, vb - 0.07, z); r.vanity(m, by(F, U(0.82), 1.97, "v+"), z, stuff=i if stay or hurry else 0); r.tub(m, by(F, U(0.075), 0.96, inn), z, curtain=(0, 0.35, 0.95)[i % 3], seed=i); r.toilet(m, by(F, U(1.27), 0.08, "v+"), z)
    x, y = F(U(1.2), 2.9); kit.light((x, y, z + 2.3), "#fff0dc", 170, 3.4, "rooms")
for q in LIVING: living(*q)
for F, s_, hf, vb, k, ab, i, row, c in LIVING:
    if k == 0: u0, u1 = sorted((2.45 * s_, (hf - 0.07) * s_)); r.flat(mesh(F, 4.2 * s_, 1.8, 0), F, u0, 0.07, u1, vb - 0.07, L[0] + 0.004, PLANK)

# ---- The walls that close the corners: stairs, stores, lounges. Everything else of the ground floor.
HIDE = dict(right=0)
for k in range(4):
    for g in (-1, 1):
        for e in (-1, 1):
            r.wall(f"core{k}{g}{e}", (g * SI, e * 10.9), (g * CORE, e * 10.9), L[k], HI[k], k, left=0, right=0, trim=False)
            if (g, e) != (-1, 1): r.wall(f"shaft{k}{g}{e}", (g * 32.78, e * (CI - 0.07)), (g * 32.78, e * 10.97), L[k], HI[k], k)
            y1 = 14.42 if e > 0 else -15.06; xo = (XS if e > 0 else XR) - T
            r.wall(f"lnga{k}{g}{e}", (g * 36.48, e * (CO + 0.07)), (g * 36.48, e * (YR - T)), L[k], HI[k], k); r.wall(f"lngb{k}{g}{e}", (g * (SO + 0.07), y1), (g * xo, y1), L[k], HI[k], k)
        if k == 0: r.wall(f"sidew{g}", (g * (SO + 0.07), 9.2), (g * (XS - T), 9.2), L[k], HI[k], k)
Z = L[0]
r.wall("offa", (-12.16, -20.07), (-12.16, -24.04), Z, HI[0], 0, [{"at": 1.2, **suitedoor("open", 0, 1)}]); r.wall("offb", (12.16, -20.07), (12.16, -24.04), Z, HI[0], 0, [{"at": 1.2, **suitedoor("open", 0, -1)}]); r.wall("offc", (-24.3, -20.07), (-24.3, -24.04), Z, HI[0], 0); r.wall("offd", (24.3, -20.07), (24.3, -24.04), Z, HI[0], 0)
r.wall("lau", (-HALL, -17.99), (-HALL, -10.76), Z, HI[0], 0, [gap(2.2, 1.5)]); r.wall("gam", (HALL, -17.99), (HALL, -10.76), Z, HI[0], 0, [gap(2.2, 1.5)]); r.wall("lau2", (-21.4, -17.99), (-21.4, -10.76), Z, HI[0], 0); r.wall("gam2", (21.4, -17.99), (21.4, -10.76), Z, HI[0], 0)
for g in (-1, 1):
    r.wall(f"np{g}", (g * 0.95, 20.07), (g * 0.95, YR - T), Z, HI[0], 0); r.wall(f"nh{g}", (g * 1.98, CORE - 28.7 + 10.4), (g * 1.98, 17.99), Z, HI[0], 0)
    for e in (-1, 1): r.wall(f"we{g}{e}", (g * (SI - 0.07), e * 10.72), (g * CORE, e * 10.72), Z, HI[0], 0)
STONEFACE = "ashlar#cdbb9c@0.15"
for i, x in enumerate((-9.0, -3.0, 3.0, 9.0)):
    for y in (-20.0, -18.06):
        if y > -19 and abs(x) > 8: continue
        p = kit.panel(f"lcol{i}{y:.0f}", "column", "concrete", (x, y, (Z + HI[0]) / 2), 0, 0, (0.44, HI[0] - Z, 0.44), 0); m = p.mesh((x, y, Z), True); hh = HI[0] - Z; m.box((-0.2, -0.2, 0), (0.2, 0.2, hh), WALL, "z- z+"); m.box((-0.23, -0.23, 0), (0.23, 0.23, 1.0), STONEFACE, "z-")

# ---- Corridors: a border in the carpet, lamps, signs, boards, the things people left on their doors.
for k in range(4):
    for (x0, y0, x1, y1) in [(-36.3, e * 19.03 + o, 36.3, e * 19.03 + o + 0.14) for e in (-1, 1) for o in (-0.86, 0.72)] + [(e * 37.33 + o, -18.0, e * 37.33 + o + 0.14, 18.0) for e in (-1, 1) for o in (-0.86, 0.72)]:
        n = 6 if x1 - x0 > 1 else 4
        for i in range(n):
            a, c = (x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n) if n == 6 else (x0, x1); e, f = (y0, y1) if n == 6 else (y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n); r.flat(b.on((a + c) / 2, (e + f) / 2, L[k]), G0, a, e, c, f, L[k] + 0.005, CARPETEDGE if k else "tileFloor#7c4a3f@0.1")
    for i in range(11): [lamp(-32.5 + 6.5 * i, e * 19.03, L[k], k, 1.2, 0.3, i % 2 == 0) for e in (-1, 1)]
    for i in range(6): [lamp(e * 37.33, -16 + 6.4 * i, L[k], k, 0.3, 1.2, i % 2 == 0) for e in (-1, 1)]
    for x, y, a in ((-34.55, -19.03, 0), (34.55, -19.03, 0), (34.55, 19.03, 0), (-10.4, 19.03, 0), (37.33, 0.9, math.pi / 2), (-37.33, 0.9, math.pi / 2)): r.exit(b.above(x, y, L[k]), lab.Frame(x, y, a + math.pi / 2), HI[k])
    for i, (row, u, title) in enumerate((("n", 5.7 if k else 17.43, "FLOOR NEWS"), ("s", 17.44, "BREAK HOURS" if k == 1 else None), ("w", 0.0, None), ("E", 9.6, None), ("N", 0.0 if k else 12.16, "RIDES HOME" if k == 2 else None))):
        if k == 0 and row == "s": continue
        F = ROW[row]; G = lab.Frame(*F(u, -0.07), F.angle + math.pi); r.cork(b.on(*G(0, 0.4), L[k]), G, L[k] + 1.15, 1.5, 1.0, seed=k * 7 + i, title=title, fit=1.3)
    rnd = random.Random(40 + k)
    for row in "SNWEsnwe":
        for c in S1[row]:
            for s_ in (-1, 1):
                F = ROW[row]; u = c * SIGN[row] + s_ * DOORAT; x, y = F(u, 0)
                if (row, c) in OPEN[k] or (k == 0 and (row in "Sswe" or (row == "n" and c == 0))) or (k == 1 and row == "S" and abs(x) < 12): continue
                G = lab.Frame(*F(u, -0.027), F.angle + math.pi); q = rnd.random(); m = b.on(*G(0, 0.5), L[k])
                if q < 0.2: r.wreath(m, G, L[k] + 1.62)
                elif q < 0.42: r.quadon(m, G, -0.16, L[k] + 1.45, 0.16, L[k] + 1.72, 0.012, "paint#eef0ee@0.05"); r.quadon(m, G, -0.11, L[k] + 1.58, 0.09, L[k] + 1.61, 0.015, "paint#4a5c8a@0.1"); r.quadon(m, G, -0.11, L[k] + 1.51, 0.02, L[k] + 1.54, 0.015, "paint#8a3a3a@0.1")
                elif q < 0.55: r.quadon(m, G, -0.2, L[k] + 1.5, -0.02, L[k] + 1.62, 0.012, R_.CLOTHS[int(q * 100) % 6]); r.quadon(m, G, 0.03, L[k] + 1.56, 0.2, L[k] + 1.68, 0.012, R_.CLOTHS[int(q * 90) % 6])
                elif q < 0.6: r.bag(b.on(*G(0.75, 0.1), L[k]), lab.Frame(*G(0.8, 0.05), G.angle), L[k], int(q * 1000))
for k in range(1, 4):  # the number of the floor, big, where the stairs arrive
    for F in CORES.values():
        x, y = F(0, 7.02); r_ = lab.Frame(x, y, F.angle + math.pi); m = b.on(x, y, L[k]); m.text(str(k + 1), r_(0, 0.02, L[k] + 1.0), 1.0, "paint#7b2e34@0.1", 0.004, right=r_.way(-1, 0), fit=2.0)
for F in CORES.values():
    for k in range(4): x, y = F(0, 0.8); kit.light((x, y, HI[k] - 0.4), "#fff0dc", 420, 7.5, f"hall-{k + 1}"); a = b.above(x, y, L[k]); a.face([(x - 0.5, y - 0.14, HI[k] - 0.02), (x + 0.5, y - 0.14, HI[k] - 0.02), (x + 0.5, y + 0.14, HI[k] - 0.02), (x - 0.5, y + 0.14, HI[k] - 0.02)], "paint#fff4e2@0!0.6", (0, 0, -1))

# ---- Lounges in the corners. C is a frame whose u runs away from the middle of the building and v toward its front or back.
def big(name, F, z, k, w, d, hh, top, body, build="woodDoor", surface=None):
    c = F(0, 0); p = kit.panel(name, "parapet", build, (*c, z + hh / 2), F.angle, 0, (w, hh, d), k, **({"surface": surface} if surface else {})); m = p.mesh((c[0], c[1], z), True); m.box((-w / 2, -d / 2, hh - 0.04), (w / 2, d / 2, hh), top); m.box((-w / 2 + 0.05, -d / 2 + 0.05, 0), (w / 2 - 0.05, d / 2 - 0.05, hh - 0.04), body, "z- z+"); return m
def lounge(k, gx, gy, style):
    z = L[k]; P = lambda x, y, a=0.0: lab.Frame(gx * x, gy * y, a); n = f"lg{k}{gx}{gy}"; west, up = gx < 0, gy > 0; m = b.on(gx * 42, gy * 22, z); toC = (math.pi / 2 if gx > 0 else -math.pi / 2); toY = math.pi if up else 0.0
    (a, a1), (c, c1) = sorted((gx * 38.4, gx * 45.0)), sorted((gy * 17.0, gy * 25.6)); r.flat(b.on(gx * 40, gy * 21, z), G0, a, c, a1, c1, z + 0.006, ("carpet#50606b@0.2", "carpet#6b5a48@0.2", "carpet#59403f@0.2", "tileFloor#a79a86@0.15")[{"study": 0, "tv": 2, "kitchen": 3}.get(style, 1)])
    for q in ((41.0, 21.5), (44.0, 21.5)): lamp(gx * q[0], gy * q[1], z, k, 0.6, 1.2, True, "rooms", 480, 8.5)
    if style == "tv":
        r.sofa(n + "a", lab.Frame(gx * 41.8, gy * 18.6, 0.0 if up else math.pi), z, k, 2.6); r.sofa(n + "b", lab.Frame(gx * 45.4, gy * 21.8, toC), z, k, 1.9, "canvas#7a3b3f@0.2", "canvas#b9898a@0.2"); r.lowtable(b.on(gx * 42.6, gy * 21.6, z), P(42.6, 21.6), z, 1.1, 0.7, stuff=k + 2); r.screen(b.on(gx * 40.2, gy * 26.9, z), lab.Frame(gx * 40.2, gy * 27.6, toY), z, 1.5); r.lightstring(b.on(gx * 45, gy * 20, z), (gx * 46.0, gy * 17, z + 2.6), (gx * 46.0, gy * 26, z + 2.6), 16, True, out=(-gx, 0, 0))
    elif style == "study":
        for i, (x, y) in enumerate(((40.6, 21.0), (43.9, 18.6), (43.9, 23.6))):
            c = b.on(gx * x, gy * y, z); F = lab.Frame(gx * x, gy * y, 0.3 * (i - 1)); F.box(c, (-0.8, -0.45, z + 0.71), (0.8, 0.45, z + 0.75), "planks#8d6a48@0.1"); [F.box(c, (u - 0.03, -0.38, z), (u + 0.03, 0.38, z + 0.71), R_.BLACKMETAL, "z- z+") for u in (-0.7, 0.7)]
            for j, (u, v, a) in enumerate(((-0.4, 0.95, math.pi), (0.4, 0.9, math.pi + 0.3), (-0.35, -0.92, 0.0), (0.45, -1.1, 0.6))): r.chair(c, lab.Frame(*F(u, v), F.angle + a), z, R_.MAPLE, "canvas#6d3438@0.15") if (i + j) % 4 else None
            if i == 1: r.flat(c, F, -0.5, -0.2, -0.2, 0.2, z + 0.755, R_.PAPER); F.box(c, (0.1, -0.1, z + 0.75), (0.34, 0.2, z + 0.84), R_.CLOTHS[k], "z-")
        r.cork(b.on(gx * 44, gy * 25.6, z), lab.Frame(gx * 44.5, gy * 26.12, toY), z + 1.0, 1.4, 1.0, seed=k + 30)
    elif style == "kitchen":
        m = big(n + "c", lab.Frame(gx * 40.4, gy * 27.28, 0), z, k, 3.9, 0.66, 0.92, "granite#8f867a@0.1", "planks#8a6a49@0.1"); [m.upright([(-1.9 + 0.65 * i + 0.02, 0.12), (-1.9 + 0.65 * (i + 1) - 0.02, 0.12), (-1.9 + 0.65 * (i + 1) - 0.02, 0.84), (-1.9 + 0.65 * i + 0.02, 0.84)], 0.285 * (-gy), "planks#9a7955@0.1", -gy) for i in range(6)]
        m.box((-1.1, -0.2, 0.921), (-0.4, 0.2, 0.93), "steel#8e9294@0.1", "z-"); [m.face([(x + 0.11 * math.cos(i * 1.047), y + 0.11 * math.sin(i * 1.047), 0.924) for i in range(6)], "paint#1b1c1e@0.05", (0, 0, 1)) for x in (0.6, 0.95) for y in (-0.13, 0.15)]
        F = lab.Frame(gx * 45.65, gy * 24.6, toC); p = kit.panel(n + "f", "parapet", "metalSheet", (gx * 45.65, gy * 24.6, z + 0.9), toC, 0, (0.86, 1.8, 0.74), k); q = p.mesh((gx * 45.65, gy * 24.6, z), True); q.box((-0.43, -0.37, 0), (0.43, 0.37, 1.8), R_.WHITE, "z-"); q.box((-0.4, 0.37, 1.2), (0.4, 0.375, 1.22), "paint#777a7c@0.1"); q.box((-0.36, 0.37, 0.7), (-0.32, 0.41, 1.7), R_.CHROME)
        c = b.on(gx * 42.6, gy * 21.2, z); F = P(42.6, 21.2); F.box(c, (-1.1, -0.45, z + 0.71), (1.1, 0.45, z + 0.75), "planks#a5835c@0.1"); [F.box(c, (u - 0.03, -0.38, z), (u + 0.03, 0.38, z + 0.71), R_.BLACKMETAL, "z- z+") for u in (-0.95, 0.95)]
        for u, v, a in ((-0.6, 1.0, math.pi), (0.5, 0.95, math.pi), (-0.5, -1.0, 0.0), (0.6, -1.15, 0.4)): r.chair(c, lab.Frame(*F(u, v), a), z)
        for i in range(4): c.lathe([(0.04, 0.0), (0.045, 0.1), (0.0, 0.09)], F(-0.6 + 0.35 * i, 0.1 * (i % 2), z + 0.75), R_.CLOTHS[(k + i) % 6], 6)
    else:  # what nobody could carry home
        rr = random.Random(k * 9 + gx)
        for i in range(9): x, y = 39.4 + (i % 5) * 1.35, 25.5 - (i // 5) * 1.3 + rr.uniform(-0.2, 0.2); c = b.on(gx * x, gy * y, z); F = P(x, y, rr.uniform(-0.6, 0.6)); (r.carton(c, F, z, open_=i % 3 == 0, fill=R_.CLOTHS[i % 6]) if i % 3 != 1 else r.suitcase(c, F, z, False, i)); (r.carton(c, lab.Frame(F.x + 0.04, F.y, F.angle + 0.2), z + 0.34, 0.4, 0.33, 0.28) if i % 3 == 2 else None)
        r.sofa(n + "s", lab.Frame(gx * 45.4, gy * 21.0, toC), z, k, 1.9, "canvas#6a6156@0.3", pattern=False); r.bed(b.on(gx * 42, gy * 19, z), lab.Frame(gx * 41.8, gy * 18.2, 0.0 if up else math.pi), z, "slats", True)
for k in range(4):
    for i, (gx, gy) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))): lounge(k, gx, gy, (("kitchen", "study", "tv", "left"), ("study", "kitchen", "left", "tv"), ("tv", "left", "kitchen", "study"), ("left", "tv", "study", "kitchen"))[k][i])

# ---- The laundry: two rows of white washers that look at each other, dryers two high at the end, tables under the windows.
r.flat(b.on(-15, -14.4, Z), G0, -21.3, -17.95, -8.8, -10.8, Z + 0.006, "tileFloor#cfd2cd@0.1")
def washers(name, x0, y, look, n, dark=()):
    F = lab.Frame(x0, y, 0.0 if look > 0 else math.pi)
    for i in range(0, n, 4):
        c = min(4, n - i); u = (i + c / 2 - 0.5) * 0.72 * look; q = F(u, 0.38); p = kit.panel(f"{name}.{i}", "parapet", "metalSheet", (*q, Z + 0.48), F.angle, 0, (0.72 * c, 0.96, 0.76), 0); m = p.mesh((q[0], q[1], Z), True)
        for j in range(c): r.washer(m, lab.Frame((j - (c - 1) / 2) * 0.72, -0.38), 0.0, open_=(i + j) in dark)
washers("washa", -17.7, -17.92, 1, 8, (2,)); washers("washb", -17.7, -13.4, -1, 8, (1, 6))
F = lab.Frame(-21.3, -14.2, -math.pi / 2); p = kit.panel("dryers", "parapet", "metalSheet", (*F(0, 0.38), Z + 0.98), F.angle, 0, (2.2, 1.96, 0.76), 0); m = p.mesh((*F(0, 0.38), Z), True)
for j in range(3): r.washer(m, lab.Frame((j - 1) * 0.72, -0.38), 0.0, dryer=True, open_=j == 1)
def table(name, x, y, w, d, hh, top="planks#a5835c@0.1", leg=R_.BLACKMETAL, a=0.0, k=0):
    c = b.on(x, y, L[k]); F = lab.Frame(x, y, a); z = L[k]; F.box(c, (-w / 2, -d / 2, z + hh - 0.04), (w / 2, d / 2, z + hh), top); [F.box(c, (u - 0.03, -d / 2 + 0.06, z), (u + 0.03, d / 2 - 0.06, z + hh - 0.04), leg, "z- z+") for u in (-w / 2 + 0.12, w / 2 - 0.12)]; return c, F, z + hh
c, F, z = table("fold", -16.2, -11.6, 2.4, 0.8, 0.9, "paint#e4e2da@0.05"); F.box(c, (-0.9, -0.2, z), (-0.5, 0.15, z + 0.22), R_.CLOTHS[1], "z-"); F.box(c, (-0.3, -0.22, z), (0.05, 0.12, z + 0.12), R_.CLOTHS[4], "z-"); r.poster(c, lab.Frame(-21.31, -16.6, -math.pi / 2), Z + 1.2, 0.8, 1.0, seed=4)
for x, y in ((-19.0, -12.4), (-10.0, -14.6)): m = b.on(x, y, Z); m.lathe([(0.24, 0.0), (0.3, 0.5), (0.27, 0.48), (0.0, 0.3)], (x, y, Z), "paint#b9c3c4@0.1", 7)
b.on(-18, -15, Z).text("SORT IT. WASH IT. TAKE IT HOME.", (-21.31, -13.2, Z + 2.6), 0.2, "paint#59262f@0.1", 0.004, right=(0, 1, 0), fit=5.6)
for x in (-18.5, -14.6, -10.8): lamp(x, -14.6, Z, 0, 0.3, 1.2, True, "rooms", 700, 8.0, "#f3f6ff")

# ---- The game room, on the other side of the hall.
r.flat(b.on(15, -14.4, Z), G0, 8.8, -17.95, 21.3, -10.8, Z + 0.006, "carpet#3e4652@0.25")
def pool(m):
    m.box((-1.3, -0.72, 0.72), (1.3, 0.72, 0.86), "planks#5b3a26@0.1", "z-"); m.face([(-1.18, -0.6, 0.865), (1.18, -0.6, 0.865), (1.18, 0.6, 0.865), (-1.18, 0.6, 0.865)], "carpet#7b2e34@0.1", (0, 0, 1)); [m.box((u - 0.08, v - 0.08, 0), (u + 0.08, v + 0.08, 0.72), "planks#4a2f20@0.1", "z- z+") for u in (-1.1, 1.1) for v in (-0.52, 0.52)]
    for i, (u, v) in enumerate(((-0.7, 0.1), (0.3, -0.2), (0.45, 0.3), (0.9, -0.42), (-0.2, 0.44), (0.62, 0.05))): m.lathe([(0.0, 0.0), (0.03, 0.03), (0.0, 0.06)], (u, v, 0.865), ("paint#ece8dc@0", "paint#c9a02f@0", "paint#8a2a2a@0", "paint#26406a@0", "paint#2b2b2d@0", "paint#3f6a48@0")[i], 6)
    m.beam((-0.5, -0.5, 0.89), (0.85, 0.1, 0.89), 0.02, 0.02, "planks#c9a878@0.05")
p = kit.panel("pool", "parapet", "woodPost", (12.6, -13.9, Z + 0.43), 0.12, 0, (2.6, 0.86, 1.44), 0); pool(p.mesh((12.6, -13.9, Z), True))
m = b.on(12.6, -13.9, Z); a = b.above(12.6, -13.9, Z); a.box((11.7, -14.05, HI[0] - 1.35), (13.5, -13.75, HI[0] - 1.15), "paint#5a242c@0.1"); a.face([(11.75, -14.0, HI[0] - 1.352), (13.45, -14.0, HI[0] - 1.352), (13.45, -13.8, HI[0] - 1.352), (11.75, -13.8, HI[0] - 1.352)], "paint#ffe2b0@0!0.7", (0, 0, -1)); [a.beam((x, -13.9, HI[0] - 1.15), (x, -13.9, HI[0]), 0.012, 0.012, R_.DARK, up=(1, 0, 0), caps=False) for x in (12.0, 13.2)]; kit.light((12.6, -13.9, HI[0] - 1.6), "#ffd9a0", 620, 6.5, "rooms")
r.sofa("games", lab.Frame(17.6, -17.85, 0), Z, 0, 2.6, "canvas#7a3b3f@0.2", "canvas#b9898a@0.2"); r.sofa("gameb", lab.Frame(21.2, -14.6, math.pi / 2), Z, 0, 2.6, "canvas#40587a@0.2"); r.lowtable(b.on(18, -15, Z), lab.Frame(18.2, -15.4), Z, 1.1, 0.6, stuff=3); r.screen(b.on(18, -11, Z), lab.Frame(18.2, -10.85, math.pi), Z, 1.5)
for i, col in enumerate(("paint#8b2b30@0.1", "paint#274a6b@0.1")):  # two machines, lit, half empty
    x = 9.6 + 0.0; y = -17.45; F = lab.Frame(9.6 + i * 1.0 + 3.4, -17.92, 0); p = kit.panel(f"vend{i}", "parapet", "metalSheet", (*F(0, 0.42), Z + 0.95), 0, 0, (0.94, 1.9, 0.84), 0); m = p.mesh((*F(0, 0.42), Z), True); m.box((-0.47, -0.42, 0), (0.47, 0.42, 1.9), col, "z- y-"); m.upright([(-0.4, 0.45), (0.22, 0.45), (0.22, 1.78), (-0.4, 1.78)], 0.424, "paint#cfe0e4@0!0.35")
    for j in range(4):
        for q in range(5):
            if (i * 7 + j * 5 + q * 3) % 4: m.upright([(-0.36 + 0.115 * q, 0.55 + 0.31 * j), (-0.28 + 0.115 * q, 0.55 + 0.31 * j), (-0.28 + 0.115 * q, 0.72 + 0.31 * j), (-0.36 + 0.115 * q, 0.72 + 0.31 * j)], 0.427, R_.CLOTHS[(i + j + q) % 6])
    kit.light((*F(0, 1.0), Z + 1.3), "#cfe6ff", 150, 3.2, "rooms")
for x in (16.0, 19.6): lamp(x, -14.4, Z, 0, 0.6, 0.6, True, "rooms", 420, 7.0)

# ---- Parcels on the left of the entrance, the hall office on the right.
rr = random.Random(12)
for j, y in enumerate((-22.2, -23.75)):
    for i in range(3):
        x = -22.2 + 3.2 * i; p = kit.panel(f"rack{j}{i}", "parapet", "steelDeck", (x, y, Z + 1.0), 0, 0, (2.4, 2.0, 0.5), 0); m = p.mesh((x, y, Z), True); [m.box((u - 0.03, v - 0.03, 0), (u + 0.03, v + 0.03, 2.0), "steel#70767a@0.2", "z- z+") for u in (-1.17, 1.17) for v in (-0.22, 0.22)]
        for zz in (0.15, 0.85, 1.5): m.face([(-1.2, -0.25, zz), (1.2, -0.25, zz), (1.2, 0.25, zz), (-1.2, 0.25, zz)], "steel#8d9396@0.2", (0, 0, 1))
        for zz in (0.15, 0.85, 1.5):
            u = -1.1
            while u < 0.75:
                w, hh = rr.uniform(0.28, 0.6), rr.uniform(0.16, 0.5)
                if rr.random() < 0.62: m.box((u, -0.2, zz), (u + w, 0.2, zz + hh), rr.choice((R_.CARD, "paint#b99468@0.15", "paint#c9c4b8@0.1")), "z-")
                u += w + rr.uniform(0.04, 0.3)
r.cork(b.on(-14, -21, Z), lab.Frame(-24.21, -21.6, -math.pi / 2), Z + 1.1, 1.5, 1.0, seed=3, title="PARCELS", fit=1.3); lamp(-18.2, -22.0, Z, 0, 1.2, 0.6, True, "rooms", 520, 8.0)
for i, (x, y, a) in enumerate(((15.2, -23.9, 0.0), (18.6, -23.9, 0.0), (22.4, -23.9, 0.0))):
    F = lab.Frame(x, y, a); m = b.on(x, y, Z); r.desk(m, F, Z, ("books paper lamp", "laptop paper mug", "paper")[i], True, i + 40); r.chair(m, lab.Frame(*F(0.05, 1.2), math.pi - 0.3 * (i - 1)), Z, "paint#4a4d52@0.1", R_.NAVY); r.dresser(m, lab.Frame(*F(1.35, 0.02), 0), Z, i % 2, True, i)
r.cork(b.on(20, -21, Z), lab.Frame(24.21, -21.6, math.pi / 2), Z + 1.1, 1.5, 1.0, seed=5, title="ON DUTY", fit=1.3); lamp(18.2, -22.0, Z, 0, 1.2, 0.6, True, "rooms", 520, 8.0)
for g, x, y, a in ((0, 14.4, -20.2, math.pi), (1, 19.0, -20.2, math.pi)): r.poster(b.on(x, -21, Z), lab.Frame(x, -20.09, math.pi), Z + 1.2, 0.8, 1.1, seed=g + 9)

# ---- The two long rooms on the short sides of the court: a study hall and the shared kitchen.
for x in (-32.7, 32.7): [lamp(x, y, Z, 0, 0.6, 1.2, True, "rooms", 620, 9.0) for y in (-7.2, 0.0, 7.2)]
r.flat(b.on(-32.7, 0, Z), G0, -36.2, -10.6, -29.15, 10.6, Z + 0.006, "carpet#4b5a5c@0.2")
for i, (x, y) in enumerate(((-33.0, -7.6), (-33.0, 0.0), (-33.0, 7.6))):
    big(f"study{i}", lab.Frame(x, y, math.pi / 2), Z, 0, 3.0, 1.1, 0.75, "planks#8d6a48@0.1", "planks#6f5238@0.1"); m = b.on(x, y, Z)
    for j in range(8):
        if (i * 5 + j * 3) % 7 < 5: s_ = 1 if j % 2 else -1; r.chair(m, lab.Frame(x + s_ * 1.15, y - 1.1 + 0.73 * (j // 2), (math.pi / 2 if s_ > 0 else -math.pi / 2) + 0.2 * (j % 3 - 1)), Z)
    for v in (-0.8, 0.8): m.tube((x, y + v, Z + 0.75), (x, y + v, Z + 1.05), 0.012, "steel#b08a3e@0.1", 4, caps=False); m.box((x - 0.07, y + v - 0.16, Z + 1.05), (x + 0.07, y + v + 0.16, Z + 1.13), "paint#3f6a52@0.05!0.12")
    r.flat(m, lab.Frame(x, y, 0.4), -0.2, -0.3, 0.05, 0.05, Z + 0.755, R_.PAPER); m.box((x - 0.3, y + 0.3, Z + 0.75), (x - 0.05, y + 0.5, Z + 0.9), R_.CLOTHS[i], "z-")
m = big("kitc", lab.Frame(35.92, -7.4, math.pi / 2), Z, 0, 5.4, 0.68, 0.92, "granite#8f867a@0.1", "planks#8a6a49@0.1")
[m.upright([(-2.7 + 0.675 * i + 0.02, 0.12), (-2.7 + 0.675 * (i + 1) - 0.02, 0.12), (-2.7 + 0.675 * (i + 1) - 0.02, 0.84), (-2.7 + 0.675 * i + 0.02, 0.84)], 0.295, "planks#9a7955@0.1") for i in range(8)]; m.box((-0.5, -0.24, 0.921), (0.5, 0.22, 0.93), "steel#8e9294@0.1", "z-"); [m.face([(x + 0.12 * math.cos(i * 1.047), y + 0.12 * math.sin(i * 1.047), 0.925) for i in range(6)], "paint#1b1c1e@0.05", (0, 0, 1)) for x in (1.4, 1.8, 2.2) for y in (-0.14, 0.16)]
m = b.on(35, -7.4, Z); m.box((35.9, -9.9, Z + 1.5), (36.28, -5.0, Z + 2.25), "planks#9a7955@0.1", "x+")
for i, y in enumerate((-4.1, -3.2)): p = kit.panel(f"kitf{i}", "parapet", "metalSheet", (35.9, y, Z + 0.92), math.pi / 2, 0, (0.86, 1.84, 0.74), 0); q = p.mesh((35.9, y, Z), True); q.box((-0.43, -0.37, 0), (0.43, 0.37, 1.84), R_.WHITE, "z- y-"); q.box((-0.4, 0.37, 1.2), (0.4, 0.375, 1.22), "paint#777a7c@0.1"); q.box((-0.36, 0.37, 0.7), (-0.32, 0.41, 1.7), R_.CHROME)
for i, (x, y) in enumerate(((31.6, -7.4), (32.6, 1.0), (32.6, 6.8))):
    big(f"dine{i}", lab.Frame(x, y, math.pi / 2), Z, 0, 2.6, 0.95, 0.75, "planks#b38f63@0.1", "planks#8a6a49@0.1"); m = b.on(x, y, Z)
    for j in range(6):
        if (i * 3 + j) % 5: s_ = 1 if j % 2 else -1; r.chair(m, lab.Frame(x + s_ * 1.05, y - 0.85 + 0.85 * (j // 2), (math.pi / 2 if s_ > 0 else -math.pi / 2) + 0.15 * (j % 3 - 1)), Z)
    for j in range(3): m.lathe([(0.11, 0.0), (0.13, 0.015), (0.0, 0.01)], (x + 0.15 * (-1) ** j, y - 0.7 + 0.65 * j, Z + 0.752), R_.WHITE, 7)
r.lightstring(b.on(32, 4, Z), (29.2, -2.0, Z + 3.1), (36.2, 9.0, Z + 3.1), 16, True, 0.2)

# ---- The hall. A tree that nobody took down, the luggage of those who could not carry it, and the board that says who is still here.
ZL = L[0]; tree_y = -3.2
star = [(1.9 if i % 2 == 0 else 0.75) for i in range(16)]; m = b.on(0, tree_y, ZL)
for i in range(16):
    a, c = math.pi * i / 8, math.pi * (i + 1) / 8; m.face([(0, tree_y, ZL + 0.006), (star[i] * math.cos(a), tree_y + star[i] * math.sin(a), ZL + 0.006), (star[(i + 1) % 16] * math.cos(c), tree_y + star[(i + 1) % 16] * math.sin(c), ZL + 0.006)], ("granite#6b2a31@0.05", "granite#d9c9a6@0.05")[i % 2], (0, 0, 1))
    for q0, q1, mt in ((2.2, 2.45, "granite#6b2a31@0.05"),): m.face([(q0 * math.cos(a), tree_y + q0 * math.sin(a), ZL + 0.006), (q1 * math.cos(a), tree_y + q1 * math.sin(a), ZL + 0.006), (q1 * math.cos(c), tree_y + q1 * math.sin(c), ZL + 0.006), (q0 * math.cos(c), tree_y + q0 * math.sin(c), ZL + 0.006)], mt, (0, 0, 1))
def tree():
    H_ = 5.9; p = kit.panel("tree", "column", "woodPost", (0, tree_y, ZL + 1.3), 0, 0, (0.7, 2.6, 0.7), 0, health=140); m = p.mesh((0, tree_y, ZL), True); m.lathe([(0.42, 0.0), (0.5, 0.5), (0.4, 0.46), (0.0, 0.4)], (0, 0, 0), "paint#7b2e34@0.1", 8); m.tube((0, 0, 0.3), (0, 0, 1.2), 0.09, "lumber#5a4532@0.3", 6, caps=False); rr = random.Random(4)
    tiers = 8
    for t in range(tiers):  # every tier is a ring of drooping boughs, dry at the tips
        z0, rad = 0.85 + (H_ - 1.35) * t / tiers, 1.75 * (1 - t / (tiers + 0.35)) ** 0.9; z1 = z0 + (H_ - 1.0) / tiers * 1.55; n = 11 if t < 5 else 8; off = rr.random() * 6
        ring = [((rad * (1.0 if i % 2 == 0 else 0.72) * rr.uniform(0.9, 1.08)), off + math.pi * i / n) for i in range(2 * n)]
        for i in range(2 * n):
            (r0, a0), (r1, a1) = ring[i], ring[(i + 1) % (2 * n)]; q = ((r0 * math.cos(a0), r0 * math.sin(a0), z0 + (0.0 if i % 2 == 0 else 0.13)), (r1 * math.cos(a1), r1 * math.sin(a1), z0 + (0.13 if i % 2 == 0 else 0.0)), (0, 0, z1)); c = ("paint#4c5f3c@0.3", "paint#5d6a41@0.3", "paint#6d6a42@0.3")[(i // 2 + t) % 3]
            m.face(list(q), c, (math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2), 0.5)); m.face([q[0], q[1], (0, 0, z0 + 0.32)], "paint#3d4a30@0.3", (0, 0, -1))
        for i in range(0, 2 * n, 2):
            r0, a0 = ring[i]; x, y, zz = r0 * 0.97 * math.cos(a0), r0 * 0.97 * math.sin(a0), z0 - 0.02; g = R_.BULB[(i // 2 + t) % 4]
            if (i // 2 + t) % 3 == 0:  # an ornament: a door key on a ribbon
                d = (-math.sin(a0), math.cos(a0)); m.face([(x, y, zz), (x - d[0] * 0.05, y - d[1] * 0.05, zz - 0.08), (x, y, zz - 0.2), (x + d[0] * 0.05, y + d[1] * 0.05, zz - 0.08)], "steel#c79f45@0.05!0.1", (math.cos(a0), math.sin(a0), 0))
            else: d = (-math.sin(a0), math.cos(a0)); m.face([(x * 1.01, y * 1.01, zz + 0.03), (x * 1.01 - d[0] * 0.03, y * 1.01 - d[1] * 0.03, zz - 0.02), (x * 1.01, y * 1.01, zz - 0.07), (x * 1.01 + d[0] * 0.03, y * 1.01 + d[1] * 0.03, zz - 0.02)], g, (math.cos(a0), math.sin(a0), 0))
    s5 = [(0.26 if i % 2 == 0 else 0.11, math.pi / 2 + math.pi * i / 5) for i in range(10)]
    for o in (1, -1): [m.face([(0, 0.03 * o, H_ - 0.02), (s5[i][0] * math.cos(s5[i][1]), 0, H_ - 0.02 + s5[i][0] * math.sin(s5[i][1])), (s5[(i + 1) % 10][0] * math.cos(s5[(i + 1) % 10][1]), 0, H_ - 0.02 + s5[(i + 1) % 10][0] * math.sin(s5[(i + 1) % 10][1]))], "paint#e9c15a@0!0.6", (0, o, 0)) for i in range(10)]
    for zz, cd in ((1.6, 380), (3.2, 420)): kit.light((0.0, tree_y - 2.1, ZL + zz), "#ffc78a", cd, 8.0, "tree"); kit.light((0.0, tree_y + 2.1, ZL + zz), "#ffc78a", cd * 0.7, 7.0, "tree")
tree()
rr = random.Random(21)
for i in range(17):  # left behind, with a paper label each
    a = 0.4 + i * 0.36; d = 2.05 + 0.5 * (i % 3 == 1) + rr.uniform(0, 0.25); x, y = d * math.cos(a), tree_y + d * math.sin(a); F = lab.Frame(x, y, a - math.pi / 2 + rr.uniform(-0.5, 0.5)); m = b.on(x, y, ZL)
    if i % 4 == 0: r.carton(m, F, ZL, rr.uniform(0.4, 0.6), 0.4, rr.uniform(0.3, 0.45), open_=i % 8 == 0, fill=R_.CLOTHS[i % 6])
    elif i % 4 == 3: r.bag(m, F, ZL, 1)
    else:
        hh = 0.62 if i % 2 else 0.5; F.box(m, (-0.22, 0, ZL + 0.04), (0.22, 0.27, ZL + hh), ("paint#31424e@0.15", "canvas#6c2f33@0.2", "paint#4a4d43@0.15", "canvas#7d6a3f@0.2")[i % 4], "z-"); [m.beam(F(u, 0.05, ZL + hh), F(u, 0.05, ZL + hh + 0.34), 0.018, 0.018, R_.CHROME, caps=False) for u in (-0.12, 0.12)]; m.beam(F(-0.13, 0.05, ZL + hh + 0.34), F(0.13, 0.05, ZL + hh + 0.34), 0.03, 0.03, R_.DARK); r.quadon(m, F, 0.02, ZL + 0.2, 0.14, ZL + 0.36, 0.275, R_.PAPER)

def board():
    """HERE and AWAY: every room has a brass tag, and whoever leaves for the break hangs it on the other side. Nine are still here."""
    p = next(q for q in kit.panels if q.name == "pw.0.0"); y0, y1 = -10.0, -5.55; m = b.on(-8.6, -7.5, ZL); F = lab.Frame(-8.7, (y0 + y1) / 2, -math.pi / 2); w = y1 - y0; z0, z1 = ZL + 0.85, ZL + 3.85
    F.box(m, (-w / 2, 0, z0), (w / 2, 0.06, z1), "planks#5d3f29@0.1", "y-"); r.quadon(m, F, -w / 2 + 0.09, z0 + 0.09, w / 2 - 0.09, z1 - 0.09, 0.062, "carpet#2f3f38@0.1"); F.box(m, (-0.035, 0.06, z0), (0.035, 0.08, z1), "planks#5d3f29@0.1", "y- z-")

    for sg, word in ((1, "HERE"), (-1, "AWAY")): m.text(word, F(sg * w / 4, 0.064, z1 - 0.5), 0.3, "steel#d2b15c@0.05", 0.004, right=F.way(-1, 0), fit=1.9)
    stay = {(3, 0, 4), (3, 1, 17), (2, 0, 9), (2, 1, 2), (2, 1, 20), (1, 0, 13), (1, 0, 14), (1, 1, 22), (0, 1, 7)}
    for fl in range(4):
        base = z0 + 0.22 + 0.53 * fl
        for sg in (1, -1):
            r.quadon(m, F, sg * w / 4 - 1.0, base + 0.44, sg * w / 4 + 1.0, base + 0.45, 0.066, "steel#8f7a45@0.1"); m.text(str(fl + 1), F(sg * (w / 4) + 1.0, 0.064, base + 0.12), 0.16, "steel#d2b15c@0.05", 0.003, right=F.way(-1, 0), fit=0.3)
            for ln in range(2):
                for c in range(24):
                    u = sg * w / 4 + 0.86 - 0.077 * c; zz = base + 0.225 * (1 - ln); here = (fl, ln, c) in stay
                    if here == (sg > 0): tilt = 0.006 * ((c * 7 + ln * 3 + fl) % 5 - 2); m.face([F(u - 0.026 + tilt, 0.075, zz), F(u + 0.026 + tilt, 0.075, zz), F(u + 0.02, 0.07, zz + 0.12), F(u, 0.066, zz + 0.145), F(u - 0.02, 0.07, zz + 0.12)], ("steel#c9a24c@0.05", "steel#bb9340@0.05", "steel#d3b063@0.05")[(c + fl) % 3] if not here else "steel#e8c878@0!0.12", F.way(0, 1))
                    else: r.quadon(m, F, u - 0.006, zz + 0.12, u + 0.006, zz + 0.15, 0.07, "steel#8f7a45@0.1")
    m.beam(F(-w / 2 + 0.3, 0.42, z1 + 0.12), F(w / 2 - 0.3, 0.42, z1 + 0.12), 0.06, 0.05, "steel#b08a3e@0.1"); [m.beam(F(u, 0.0, z1 + 0.05), F(u, 0.42, z1 + 0.12), 0.02, 0.02, "steel#b08a3e@0.1", caps=False) for u in (-1.4, 1.4)]
    kit.light((*F(-1.1, 0.95), z1 + 0.05), "#ffe0ad", 420, 5.5, "hall-1"); kit.light((*F(1.1, 0.95), z1 + 0.05), "#ffe0ad", 420, 5.5, "hall-1")
board()

def desk():
    """The long desk by the doors, with a stone front and the name of the house over it."""
    x0, x1, y = -11.4, -5.2, -21.6; w = x1 - x0; p = kit.panel("desk", "parapet", "woodFloor", ((x0 + x1) / 2, y, ZL + 0.55), 0, 0, (w, 1.1, 0.75), 0); m = p.mesh(((x0 + x1) / 2, y, ZL), True); m.box((-w / 2, -0.37, 1.04), (w / 2, 0.42, 1.1), "planks#7d5a3c@0.05"); m.box((-w / 2 + 0.06, -0.3, 0), (w / 2 - 0.06, 0.36, 1.04), "planks#8a6443@0.1", "z- z+")
    for i in range(6): u = -w / 2 + 0.1 + (w - 0.2) * i / 6; m.upright([(u + 0.06, 0.14), (u + (w - 0.2) / 6 - 0.06, 0.14), (u + (w - 0.2) / 6 - 0.06, 0.94), (u + 0.06, 0.94)], 0.365, "planks#9a7450@0.1")
    lab.monitor(lab.Frame(), m, -1.2, -0.05, 1.1, math.pi, on=False); lab.monitor(lab.Frame(), m, 1.3, -0.05, 1.1, math.pi, on=True); m.box((0.1, 0.0, 1.1), (0.4, 0.24, 1.14), R_.PAPER, "z-"); m.lathe([(0.07, 0.0), (0.05, 0.05), (0.0, 0.08)], (-0.3, 0.2, 1.1), "steel#d2b15c@0.05", 8)
    for u in (-1.6, 1.0): r.chair(b.on(-8, -23, ZL), lab.Frame((x0 + x1) / 2 + u, y - 1.3, 0.2), ZL, "paint#3b3d42@0.1", R_.NAVY)
    m = b.on(-8, -23, ZL); F = lab.Frame(-12.09, -22.6, -math.pi / 2); m = b.on(-11.5, -22.6, ZL)
    q = b.above(-8.3, -21.6, ZL); q.box((x0, y + 0.1, HI[0] - 0.75), (x1, y + 0.22, HI[0]), "paint#5a242c@0.05", "z+"); q.text("SAN JACINTO HALL", ((x0 + x1) / 2, y + 0.222, HI[0] - 0.52), 0.34, "steel#d2b15c@0.05", 0.012, right=(-1, 0, 0), fit=w, font="serif"); [lamp(x, y - 0.4, ZL, 0, 0.5, 0.5, x < -8, "hall-1", 480, 6.5) for x in (-10, -6.6)]
desk()
# Letter boxes on the other side, brass doors, a few with post sticking out.
F = lab.Frame(12.09, -22.55, math.pi / 2); m = b.on(11.5, -22.5, ZL); F.box(m, (-1.3, 0, ZL + 0.45), (1.3, 0.14, ZL + 2.1), "planks#5d3f29@0.1", "y-")
for i in range(13):
    for j in range(8):
        u, zz = -1.24 + 0.191 * i, ZL + 0.51 + 0.196 * j; r.quadon(m, F, u + 0.008, zz, u + 0.183, zz + 0.18, 0.145, ("steel#b9944a@0.08", "steel#a98440@0.08", "steel#c29f56@0.08")[(i * 5 + j * 3) % 3]); 
        if (i * 7 + j * 11) % 13 == 0: F.box(m, (u + 0.03, 0.14, zz + 0.05), (u + 0.15, 0.24, zz + 0.07), R_.PAPER, "y-")
r.sofa("lobby.a", lab.Frame(6.4, -23.9, 0), ZL, 0, 2.6, "canvas#40587a@0.2"); r.sofa("lobby.b", lab.Frame(4.6, tree_y + 5.2 - 0.0, math.pi - 0.25), ZL, 0, 2.4, "canvas#7a3b3f@0.2", "canvas#b9898a@0.2"); r.sofa("lobby.c", lab.Frame(-5.4, tree_y + 5.0, math.pi + 0.35), ZL, 0, 2.4, "canvas#40587a@0.2"); r.lowtable(b.on(6.4, -22.2, ZL), lab.Frame(6.4, -22.0), ZL, 1.2, 0.6, stuff=2)
for x in (-6, 0, 6): lamp(x, -14.2, ZL, 0, 1.2, 0.6, True, "hall-1", 520, 8.5); lamp(x, -22.3, ZL, 0, 1.2, 0.6, x == 0, "hall-1", 520, 8.0)

# The stair to the first gallery, along the wall opposite the board.
WOODRAIL = {"top": "planks#5a3a24@0.1", "bars": "paint#2d2b2a@0.1", "steel": True}
gx, gw = 7.62, 1.7; rise = (L[1] - ZL) / 2; run = 3.1; land_ = 1.15; ye = -CY - 0.02; zm = ZL + rise
posts = []
for i, (x, y) in enumerate(((gx - 0.7, ye + run + 0.15), (gx + 0.7, ye + run + 0.15), (gx - 0.7, ye + run + land_ - 0.15), (gx + 0.7, ye + run + land_ - 0.15))): q = kit.panel(f"grand.p{i}", "column", "woodPost", (x, y, ZL + (rise - 0.2) / 2), 0, 0, (0.14, rise - 0.2, 0.14), 0); q.mesh(None, True).box((-0.07, -0.07, -(rise - 0.2) / 2), (0.07, 0.07, (rise - 0.2) / 2), "planks#5a3a24@0.1", "z- z+"); posts.append(q.name)
gl = slab4(kit, b, "grand.land", [(gx - gw / 2, ye + run), (gx + gw / 2, ye + run), (gx + gw / 2, ye + run + land_), (gx - gw / 2, ye + run + land_)], zm, 0.2, "slab", 1, "planks#7d5a3c@0.1", "planks#5d3f29@0.1", "planks#5d3f29@0.1", supports=",".join(posts))
look_ = {"riser": "planks#5d3f29@0.1", "under": "planks#5d3f29@0.1", "build": "woodFloor", "rail": WOODRAIL}
b.stairs("grand.a", (gx, ye + run * 2 + land_, ZL), (gx, ye + run + land_, zm), gw, 0, "planks#7d5a3c@0.1", open_sides=(-1,), **look_); b.stairs("grand.b", (gx, ye + run, zm), (gx, ye, L[1]), gw, 1, "planks#7d5a3c@0.1", open_sides=(-1,), supports=gl.name, **look_)
b.rail("grand.r", (gx - gw / 2 + 0.05, ye + run), (gx - gw / 2 + 0.05, ye + run + land_), zm, 1, rail=WOODRAIL)
for x0, x1 in ((-8.5, -3.6), (-2.5, 2.5), (3.6, gx - gw / 2 - 0.05)): b.rail(f"gal{x0:.0f}", (x0, -CY - 0.2), (x1, -CY - 0.2), L[1], 1, rail=WOODRAIL)
for i, x in enumerate((-6.6, -3.2, 0.2, 3.6)): r.sofa(f"gal.s{i}", lab.Frame(x, -13.0, math.pi) if i % 2 else lab.Frame(x, -16.6, 0.0), L[1], 1, 1.1, ("canvas#40587a@0.2", "canvas#7a3b3f@0.2")[i % 2], ("canvas#8fa3b8@0.2", "canvas#b9898a@0.2")[i % 2])
for x in (-5, 1.5): r.lowtable(b.on(x, -14.8, L[1]), lab.Frame(x, -14.8), L[1], 0.9, 0.6, stuff=int(x) + 8); lamp(x, -14.5, L[1], 1, 0.6, 1.2, True, "hall-2", 460, 8.0)
r.wall("galw", (-HALL, -17.99), (-HALL, -10.76), L[1], HI[1], 1, right=1, left=0); r.wall("gale", (HALL, -17.99), (HALL, -10.76), L[1], HI[1], 1, left=1, right=0)
def trusses():
    """Open timber under the roof of the hall, with three iron rings of lamps."""
    ez, half = LV[2] - 0.05, HALL; top = lambda x: LV[2] + 0.1 - 0.25 + (PX + 0.5 - abs(x)) * SLOPE; W_ = "lumber#6b4a30@0.2"
    for i, y in enumerate((-8.2, -5.4 + 0.2, -2.2)):
        host = min(hall_roof, key=lambda p: math.dist(p.center[:2], (0.5, y))); g = host.mesh(None, True); q = lambda x, z_, yy=y: host.local((x, yy, z_)); up_ = tuple(a - c for a, c in zip(host.local((0, 0, 1)), host.local((0, 0, 0))))
        g.beam(q(-half, ez), q(half, ez), 0.22, 0.28, W_, up=up_, caps=False); g.beam(q(0, ez), q(0, top(0)), 0.2, 0.2, W_, up=tuple(a - c for a, c in zip(host.local((1, 0, 0)), host.local((0, 0, 0)))), caps=False)
        for s_ in (-1, 1): g.beam(q(s_ * half, ez + 0.1), q(0, top(0)), 0.18, 0.24, W_, up=up_, caps=False); g.beam(q(s_ * 0.3, ez + 0.2), q(s_ * half * 0.52, top(half * 0.52) - 0.05), 0.14, 0.16, W_, up=up_, caps=False)
        if i != 1:
            for s_ in (-1, 1):
                x = s_ * 4.6; zz = ez - 1.5; ring_ = [(x + 0.55 * math.cos(j * math.pi / 4), y + 0.55 * math.sin(j * math.pi / 4)) for j in range(8)]; g.beam(q(x, ez), q(x, zz + 0.4), 0.02, 0.02, R_.DARK, up=tuple(a - c for a, c in zip(host.local((1, 0, 0)), host.local((0, 0, 0)))), caps=False)
                for a, c in zip(ring_, ring_[1:] + ring_[:1]): g.beam(host.local((*a, zz)), host.local((*c, zz)), 0.05, 0.07, "steel#2f2d2b@0.2", up=up_, caps=False)
                for a in ring_[::2]: g.beam(host.local((*a, zz)), host.local((x, y, zz + 0.4)), 0.015, 0.015, R_.DARK, up=up_, caps=False); w3 = 0.06; [g.face([host.local((a[0] - w3 * dx, a[1] - w3 * dy, zz + 0.04)), host.local((a[0] + w3 * dx, a[1] + w3 * dy, zz + 0.04)), host.local((a[0] + w3 * 0.6 * dx, a[1] + w3 * 0.6 * dy, zz + 0.24)), host.local((a[0] - w3 * 0.6 * dx, a[1] - w3 * 0.6 * dy, zz + 0.24))], "paint#ffe0a8@0!0.8", tuple(v - w for v, w in zip(host.local((o_ * dy, -o_ * dx, 0)), host.local((0, 0, 0))))) for dx, dy in ((1, 0), (0, 1)) for o_ in (1, -1)]
                kit.light((x, y, zz + 0.1), "#ffd9a6", 900, 10.5, "hall-1")
trusses()
r.exit(b.above(0, -23.4, ZL), lab.Frame(0, -23.2, 0), HI[0]); r.exit(b.above(-6.0, -11.4, ZL), lab.Frame(-4.2, -11.2, 0), HI[0])
for g in (-1, 1): lamp(g * 41, 11.8, ZL, 0, 1.2, 0.3, True, "hall-1", 420, 7); r.exit(b.above(g * 42, 12.3, ZL), lab.Frame(g * 42.3, 12.3, math.pi / 2), HI[0])
for y in (13.0, 16.5, 22.0): lamp(0, y, ZL, 0, 0.3, 1.2, True, "hall-1", 380, 6.5)
lamp(0, 7.1, ZL, 0, 0.3, 1.2, True, "hall-1", 380, 6.5); r.exit(b.above(0, 23.4, ZL), lab.Frame(0, 23.2, 0), HI[0])
