# Inside the long hall, from north to south: workshop, switch room, control room, four chillers, pumps, stores, the way under the yard.
z = F0; on = lambda x, y: b.on(x, y, F0); CE = R - 0.3; SK = Looks("paint#c9cbbf@0.2", None, None, "paint#3a3634@0.2", OAK, "paint#2f4a46@0.2")
def thing(m, w, d, t, seed): q = random.Random(seed); [m.box((x, -0.12, t), (x + q.uniform(0.12, 0.35), 0.15, t + q.uniform(0.06, 0.26)), q.choice(("paint#a8281e@0.25", CHAR, STEEL, COLD, "canvas#8b6b43@0.3")), "z-") for x in (-w / 2 + 0.3, -0.25, 0.4)]
P("p.shop", (-4.7, 25.1), (4.7, 25.1), z, CE, 0, [door(1.9, wide=1.15, panels="half"), door(8.55, wide=1.4, panels="half")], looks=SK); P("p.sw", (-0.9, 23.0), (-0.9, 25.0), z, CE, 0, [], looks=SK) 
P("p.ctl", (-4.7, 17.9), (4.7, 17.9), z, CE, 0, [door(1.9, wide=1.15), glass(6.6, 3.6, 0.95, 1.4)], looks=SK); P("p.ctl2", (-0.9, 18.0), (-0.9, 23.0), z, CE, 0, [door(2.0, wide=1.15), glass(3.9, 1.8, 0.95, 1.4)], looks=SK)
P("p.end", (-4.7, -23.0), (4.7, -23.0), z, CE, 0, [gap(2.0, 2.0, 2.5), door(7.2, wide=1.3)], looks=SK)
# ---- Workshop: valves opened on the bench, a motor on the hoist.
lab.workbench(h, "w.b0", N, -3.9, 32.0, -0.8, 32.85, z, 0, stuff=lambda m, w, d, t: thing(m, w, d, t, 3)); lab.workbench(h, "w.b1", N, -0.2, 28.4, 2.4, 29.3, z, 0, stuff=lambda m, w, d, t: thing(m, w, d, t, 5)); tools(on(-2, 32), N, -2.4, 33.0, z, 2.6, 1.2, 4); rack(h, "w.r", W_, *sgn(W_, -4.35, 28.6), z, 0, 3.2, 0.55, 2.2, "parts", 3); pump(h, "w.p", N, 1.4, 26.3, z, 0, HOT); board(on(-4, 26), W_, *sgn(W_, -4.68, 26.0), z, 1.2, 0.8, ["PUMP 3:", "SHAFT FROM", "DAL AS, JAN 4"], WHITE, BLACK, 0.11, 1.5)
m = on(3.4, 31); [drum(m, x, y, z, c) for x, y, c in ((4.3, 32.6, COLD), (3.6, 32.6, "paint#a8281e@0.3"))]; coil(m, 2.4, 32.4, z, 0.3)
# ---- Switch room: a wall of grey cabinets that hum, one open.
def switches(m, w, d, t):
    n = round(w / 0.8)
    for i in range(n):
        x = -w / 2 + i * 0.8; m.box((x + 0.01, -d / 2, -t / 2), (x + 0.79, d / 2, t / 2), ("paint#a3a79c@0.2", "paint#9ba095@0.25")[i % 2], "z-"); m.box((x + 0.1, -d / 2 - 0.015, 0.25), (x + 0.7, -d / 2, 0.7), CHAR, "y+"); m.box((x + 0.62, -d / 2 - 0.05, -0.2), (x + 0.68, -d / 2, 0.1), BLACK, "y+")
        for k in range(3): m.box((x + 0.18 + 0.17 * k, -d / 2 - 0.022, 0.8), (x + 0.24 + 0.17 * k, -d / 2 - 0.015, 0.86), ("paint#7be08a@0!0.9", "paint#d8402a@0!0.7", "paint#4a3a30@0.1")[(i + k) % 3], "y+")
solid(h, "e.s0", N, -1.45, 24.6, z, 0.8, 0.7, 2.1, 0, "metalSheet", draw=switches); solid(h, "e.s1", W_, *sgn(W_, -4.3, 21.3), z, 5.6, 0.7, 2.1, 0, "metalSheet", draw=switches); m = on(-2, 21); m.box((-3.7, 19.0, z), (-3.0, 22.9, z + 0.012), BLACK, "z-"); poster(m, E_, *sgn(E_, -0.99, 22.3), z, ("DANGER", "11 KV"), ("ONE HAND IN", "YOUR POCKET"), 0.5, 0.7, "paint#d9b13a@0.15", BLACK)
# ---- Control room: a desk before the window to the hall, the wall diagram with its lamps.
def mimic(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#c4c7b4@0.15"); line = lambda x0, y0, x1, y1, c: m.box((x0, -d / 2 - (0.02 if "!" in c else 0.016 if "2f4a46" in c else 0.012), y0), (x1, -d / 2, y1), c, "y+")
    for i in range(4): x = -w / 2 + 0.3 + i * 0.9; line(x, -0.3, x + 0.6, 0.05, "paint#2f4a46@0.1"); line(x + 0.1, 0.05, x + 0.14, 0.6, COLD); line(x + 0.46, 0.05, x + 0.5, 0.45, HOT); line(x + 0.25, -0.17, x + 0.33, -0.09, ("paint#7be08a@0!1", "paint#d8402a@0!0.8", "paint#d8402a@0!0.8", "paint#5a4a40@0.1")[i])
    line(-w / 2 + 0.3, 0.58, w / 2 - 0.3, 0.63, COLD); line(-w / 2 + 0.3, 0.43, w / 2 - 0.3, 0.48, HOT); [line(-w / 2 + 0.7 + i * 1.9, 0.72, -w / 2 + 1.7 + i * 1.9, 0.95, "paint#8aa0a0@0.1") for i in range(2)]; [gauge(m, (-w / 2 + 0.6 + i * 0.55, -d / 2, -0.7), (0, -1, 0), 0.13) for i in range(6)]
solid(h, "c.mim", N, 1.05, 24.88, z, 3.9, 0.25, 2.2, 0, "metalSheet", draw=mimic); desk(h, "c.d0", S_, *sgn(S_, 1.0, 18.7), z, 0, 1.9, 0.8, on=True, seed=3); desk(h, "c.d1", S_, *sgn(S_, 3.2, 18.7), z, 0, 1.9, 0.8, on=True, seed=4); chair(on(1, 20.9), N, 0.2, 21.6, z, 2.0); sofa(h, "c.sofa", W_, *sgn(W_, -0.35, 23.6), z, 0, 1.6, "canvas#4a5a58@0.4"); pins(on(4, 19), E_, *sgn(E_, 4.66, 23.6), z, 1.4, 0.9, 3)
# ---- Four chillers: the first runs, the second waits, the third is open to its tubes, the fourth is a gap with bolts.
def chiller(colour, open_=False, on_=False):
    def draw(m, w, d, t):
        e = -t / 2
        for x, c, zz, r in ((-0.48, HOT, e + 0.72, 0.42), (0.42, colour, e + 0.66, 0.5)):
            m.tube((x, -d / 2 + 0.25, zz), (x, d / 2 - 0.25, zz), r, colour, 14, caps=False)
            for o in (-1, 1): a, c_ = o * (d / 2 - 0.25), o * (d / 2 - (0.0 if not (open_ and o < 0) else 0.2)); m.tube((x, a, zz), (x, c_, zz), r + 0.07, CHAR if not (open_ and o < 0) else colour, 14)
            if open_:
                for i in range(19): k, g = r * 0.82 * math.sqrt(i / 19), i * 2.4; m.tube((x + k * math.cos(g), -d / 2 + 0.05, zz + k * math.sin(g)), (x + k * math.cos(g), -d / 2 - 0.08, zz + k * math.sin(g)), 0.035, "steel#b0683e@0.15", 5)
        [m.box((-w / 2 + 0.05, y - 0.1, e), (w / 2 - 0.05, y + 0.1, e + 0.35), CHAR, "z-") for y in (-d / 3, d / 3)]; m.tube((-0.05, -0.9, t / 2 - 0.38), (-0.05, 0.3, t / 2 - 0.38), 0.36, colour, 12); m.tube((-0.05, 0.3, t / 2 - 0.38), (-0.05, 1.1, t / 2 - 0.38), 0.27, "paint#5f6d72@0.25", 12); m.tube((-0.05, -0.9, t / 2 - 0.38), (0.42, -1.3, e + 1.0), 0.16, colour, 8)
        m.box((w / 2 - 0.12, 0.9, e + 0.7), (w / 2 + 0.06, 1.7, e + 1.6), "paint#d9d9cf@0.15"); m.box((w / 2 + 0.06, 1.05, e + 1.1), (w / 2 + 0.07, 1.55, e + 1.45), "paint#7be08a@0!0.7" if on_ else BLACK, "x-")
    return draw
CH = (("paint#3f6f8c@0.25", False, True), ("paint#3f6f8c@0.25", False, False), ("paint#5b7f6a@0.3", True, False))
for i, y in enumerate((13.2, 6.0, -1.2)): solid(h, f"m.ch{i}", N, -2.75, y, z, 1.9, 5.0, 2.1, 0, "metalSheet", draw=chiller(*CH[i])); m = on(-2, y); m.box((-3.8, y - 2.6, z), (-1.7, y + 2.6, z + 0.08), CONC, "z-")
m = on(-2.7, -8.4); m.box((-3.8, -11.0, z), (-1.7, -5.8, z + 0.08), CONC, "z-"); [m.tube((x, y, z + 0.08), (x, y, z + 0.22), 0.03, STEEL, 5) for x in (-3.5, -2.0) for y in (-10.4, -8.4, -6.4)]; board(m, W_, *sgn(W_, -4.68, -8.4), z, 1.7, 0.8, ["CHILLER 4", "SOLD, AS THEY SAID"], WHITE, "paint#a8281e@0.1", 0.14, 1.5); solid(h, "m.cr", N, -2.9, -9.6, z, 1.4, 1.2, 1.1, 0, draw=lambda m, w, d, t: [m.box((-w / 2, -d / 2, -t / 2 + k * 0.28), (w / 2, d / 2, -t / 2 + k * 0.28 + 0.24), TIMBER) for k in range(4)])
# Mains on brackets along both walls and over the machines; the pumps in a row on the east side.
for y0, y1 in ((17.6, 9), (9, 0), (0, -9), (-9, -22.7)):
    m = b.above(0, (y0 + y1) / 2, 1.2); [m.tube((x, y0, e), (x, y1, e), r, c, 12, caps=False) for x, e, r, c in ((-4.15, 1.15, 0.3, COLD), (-4.15, 0.42, 0.3, HOT), (3.9, 1.3, 0.26, PIPEW))]; [m.box((x - 0.4, (y0 + y1) / 2 - 0.05, 0.02), (x + 0.4, (y0 + y1) / 2 + 0.05, 0.1), CHAR) for x in (-4.3,)]
for i, y in enumerate((13.2, 6.0, -1.2)): m = b.on(-3, y, F0); [pipe(m, [(-4.15, y + o * 1.6, e), (-3.23 if o > 0 else -2.33, y + o * 1.6, e), (-3.23 if o > 0 else -2.33, y + o * 1.6, z + 1.1)], 0.15, c) for o, e, c in ((1, 0.42, HOT), (-1, 1.15, COLD))]; wheel(m, (-3.7, y + 1.6, 0.57), (0, 0, 1), 0.18); gauge(m, (-1.72, y - 0.6, z + 1.1), (1, 0, 0), 0.09)
for i, y in enumerate((11.6, 9.2, 1.2, -1.2, -9.3, -11.7)): pump(h, f"m.p{i}", W_ if i % 2 else E_, *sgn(W_ if i % 2 else E_, 3.5, y), z, 0, (COLD, HOT)[i % 2]); m = on(3.6, y); pipe(m, [(3.9, y, z + 0.9), (3.9, y, 1.3)], 0.1, (COLD, HOT)[i % 2]); wheel(m, (3.9, y, z + 1.5), (-1, 0, 0), 0.14)
# The catwalk between the machines, under the two hatches in the roof.
for i, y in enumerate((10.9, 6.6, 2.2, -2.2, -6.6, -10.9)): [post(h, f"k.p{i}{t}", x, y, F0, U - 0.1, 0, 0.05) for t, x in (("a", -0.62), ("b", 0.62))]
ks = (11.2, 6.6, 2.2, -2.2, -6.6, -11.2)
for i, (c, a) in enumerate(zip(ks, ks[1:])): grate(h, f"k.g{i}", -0.7, a, 0.7, c, U, 1, [f"k.p{k}{t}" for k in (i, i + 1) for t in "ab"], step=6.0); [fence(h, f"k.r{i}{o}", (o * 0.68, a, U), (o * 0.68, c, U), 1, supports=f"k.g{i}.0") for o in (-1, 1) if (i, o) != (3, 1)]
stair_to(h, "k.s0", (0, 14.4, F0), (0, 11.2, U), 1.15, 0); stair_to(h, "k.s1", (0, -14.4, F0), (0, -11.2, U), 1.15, 0)
# ---- South end of the hall: water treatment, heat exchangers, and the door that hums.
vessel(h, "m.v0", -3.4, -14.2, z, 0.65, 2.6, 0, "paint#d9d9cf@0.25", words="SALT"); vessel(h, "m.v1", -3.4, -16.0, z, 0.65, 2.6, 0, "paint#d9d9cf@0.25", words="SOFT")
def plates(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (-w / 2 + 0.08, d / 2, t / 2), COLD, "z-"); m.box((w / 2 - 0.08, -d / 2, -t / 2), (w / 2, d / 2, t / 2), COLD, "z-"); [m.box((-w / 2 + 0.12 + i * 0.09, -d / 2 + 0.08, -t / 2 + 0.15), (-w / 2 + 0.17 + i * 0.09, d / 2 - 0.08, t / 2 - 0.12), STEEL) for i in range(int((w - 0.3) / 0.09))]; [m.tube((-w / 2 - 0.05, y, e), (w / 2 + 0.05, y, e), 0.025, STEEL, 5) for y in (-d / 2 + 0.03, d / 2 - 0.03) for e in (-0.5, 0.5)]
solid(h, "m.hx0", N, 0.3, -18.6, z, 1.7, 0.75, 1.8, 0, "metalSheet", draw=plates); solid(h, "m.hx1", N, 0.3, -20.6, z, 1.7, 0.75, 1.8, 0, "metalSheet", draw=plates); m = on(0, -19); poster(m, S_, *sgn(S_, 0.6, -22.9), z, ("EAR", "PROTECTION"), ("BEYOND THIS DOOR", "NOBODY HEARS YOU"), 0.6, 0.85, "paint#d9b13a@0.15", BLACK); extinguisher(on(4.6, -17.6), E_, *sgn(E_, 4.66, -17.8), z)
# ---- Behind the last wall: spare motors, a compressor for the valves, filters; the pit door to the way under the yard.
rack(h, "x.r0", E_, *sgn(E_, 4.35, -27.9), z, 0, 1.6, 0.55, 2.2, "stores", 8) ; compressor(h, "x.c", N, 1.6, -32.6, z); lockers(h, "x.l", N, -0.9, 0.6, -23.35, z, 0, open_=(1,), seed=3)
def filters(m, w, d, t): [m.box((-w / 2 + 0.03 + (i % 3) * w / 3, -d / 2, -t / 2 + (i // 3) * 0.62), (-w / 2 - 0.03 + (i % 3 + 1) * w / 3, d / 2 - 0.03 * (i % 2), -t / 2 + (i // 3) * 0.62 + 0.58), ("canvas#d8d2bd@0.3", "canvas#c9c0a5@0.35")[i % 2], "z-") for i in range(9)]
solid(h, "x.f", N, -3.6, -25.2, z, 1.9, 0.6, 1.86, 0, draw=filters); m = on(-4, -29); board(m, W_, *sgn(W_, -4.68, -28.6), z, 1.7, 0.5, ["TO THE TOWERS"], "paint#2f4a46@0.1", CREAM, 0.17, 1.7)
# ---- The niche in the hill: steam mains behind bars. Once one could walk to the old college from here.
NY = -10.2
iwall(h, "n.a", (-7.3, NY - 1.35), (-5.0, NY - 1.35), [(F0, 1.2, 0)], [], [(F0, 1.2, "brickOld#8d6450@0.5")], [(F0, 1.2, CONC)], 0.25, "brick", base=None); iwall(h, "n.b", (-5.0, NY + 1.35), (-7.3, NY + 1.35), [(F0, 1.2, 0)], [], [(F0, 1.2, "brickOld#8d6450@0.5")], [(F0, 1.2, CONC)], 0.25, "brick", base=None); iwall(h, "n.c", (-7.3, NY + 1.45), (-7.3, NY - 1.45), [(F0, 1.2, 0)], [], [(F0, 1.2, "charred#1c1816@0.6")], [(F0, 1.2, CONC)], 0.25, "brick", base=None)
plate(h, "n.f", [(-7.4, NY - 1.4, -5.0, NY + 1.4)], F0, 0.3, "slab", 0, OLDC, None, step=6); plate(h, "n.r", [(-7.4, NY - 1.4, -5.0, NY + 1.4)], 1.2, 0.2, "concrete", 1, CONC, CONC, step=6, kind="roof"); m = on(-6.2, NY); [m.tube((-4.9, NY + y, F0 + e), (-7.2, NY + y, F0 + e), r, "canvas#b9b2a0@0.4", 10, caps=False) for y, e, r in ((0.9, 1.9, 0.22), (0.9, 1.3, 0.22), (-0.95, 2.1, 0.14))]
p = kit.panel("n.bars", "rail", "railing", (-6.3, NY, F0 + 1.2), math.pi / 2, 0, (2.4, 2.4, 0.08), 0); mm = p.mesh(None, True); [mm.box((-1.2 + i * 0.15 - 0.012, -0.012, -1.2), (-1.2 + i * 0.15 + 0.012, 0.012, 1.2), RUST, "z- z+") for i in range(17)]; [mm.box((-1.2, -0.02, e), (1.2, 0.02, e + 0.05), RUST) for e in (-0.9, 0.0, 0.9)]; small(mm, "TUNNEL 4", (0, -0.03, 0.3), 0.18, CREAM, (1, 0, 0), fit=1.2)
# ---- Lamps.
for i, y in enumerate((14.0, 8.0, 2.0, -4.0, -10.0, -16.0, -20.6)): tube_lamp(h, 2.0, y, CE, "hall", along="y", candela=560, radius=9, hang=0.5, light=i not in (2, 5)); tube_lamp(h, -3.0, y - 3, CE, "hall", along="y", candela=300, radius=7, hang=0.3, light=i in (1, 4))
for x, y, c in ((-2.4, 29.4, "shop"), (2.4, 29.4, "shop"), (2.0, 21.4, "control"), (-2.6, 21.2, "switches"), (-2.6, -27.6, "stores"), (2.6, -28.6, "stores")): tube_lamp(h, x, y, CE, c, candela=460, radius=8)
kit.light((-6.8, NY, -0.6), "#ff9a4a", 120, 5, "tunnel")
# From the catwalk to the roof: a stair through the south hatch, a chest under the north one.
[post(h, f"k.q{i}", x, y, F0, U - 0.1, 0, 0.05) for i, (x, y) in enumerate(((0.85, -5.85), (1.85, -5.85), (0.85, -4.45), (1.85, -4.45)))]; grate(h, "k.side", 0.7, -5.95, 1.95, -4.35, U, 1, ["k.q0", "k.q1", "k.q2", "k.q3"]); fence(h, "k.sr0", (1.92, -5.95, U), (1.92, -4.35, U), 1, supports="k.side.0"); fence(h, "k.sr1", (0.7, -4.38, U), (1.95, -4.38, U), 1, supports="k.side.0"); fence(h, "k.sr2", (0.68, -4.35, U), (0.68, -2.2, U), 1, supports="k.g3.0"); fence(h, "k.sr3", (0.68, -6.6, U), (0.68, -5.95, U), 1, supports="k.g3.0")
stair_to(h, "k.s2", (1.32, -5.95, U), (1.32, -9.6, R), 1.05, 1, rails=()); solid(h, "k.box", E_, *sgn(E_, 0.42, 8.5), U, 1.3, 0.5, 0.9, 1, "metalSheet", draw=lambda m, w, d, t: [m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#a8281e@0.35", "z-"), m.box((-w / 2 - 0.02, -d / 2 - 0.02, t / 2 - 0.12), (w / 2 + 0.02, d / 2, t / 2 + 0.0), "paint#8f1f18@0.35")])
