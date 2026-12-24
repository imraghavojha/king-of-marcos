# The ground round the three houses: the paved yard, two cooling towers, the pipe bridge, the fence, the stair to the roof, the occupation. Runs inside model.py.
cuts, PAVE, PAVE2 = [cut_ring(kit, MR, -1.2), cut_ring(kit, FR, -1.2), cut_ring(kit, WR[:4] + [(24.2, 8.92)], -1.8), cut_ring(kit, WR[4:7] + [(17.4, 9.46)], -1.8)], "concrete#b3ab9a@0.45", "concrete#aaa291@0.45"; GALVA = "steel#9a9d9b@0.35"
def wall_at(B, e, u):  # the facade and the wall panel at u metres along edge e, in its lowest row
    f_ = B.facades[e]; return f_, f_.mesh(min((p for p in kit.panels if p.name.startswith(f"{f_.name}.{0}.") and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], f_.point(u)[:2])))
    return f_, f_.mesh(min((p for p in kit.panels if p.kind == "wall" and p.name.startswith(f"{B.name}.e{e}.")), key=lambda p: math.dist(p.center[:2], q)))
def pad(name, x0, y0, x1, y1, z, over=PAVE, deep=0.35): r = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; level_slab(h, name, r, z, over, land, deep); cuts.append(cut_ring(kit, r, z - 0.3))
def bulkhead(B, e, u, z, circuit="yard", candela=520):
    f_, m = wall_at(B, e, u); m.box((u - 0.16, 0, z - 0.09), (u + 0.16, 0.1, z + 0.09), IRON); m.box((u - 0.13, 0.1, z - 0.065), (u + 0.13, 0.15, z + 0.065), "paint#ffe9c4@0!0.9"); a, c = B.ring[e], B.ring[(e + 1) % len(B.ring)]; l = math.dist(a, c); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(B.ring, B.ring[1:] + B.ring[:1])); o = (d[1], -d[0]) if area > 0 else (-d[1], d[0]); kit.light((a[0] + d[0] * u + o[0] * 0.5, a[1] + d[1] * u + o[1] * 0.5, z - 0.1), "#ffe6bd", candela, 10, circuit)
# Paving: the yard falls with the hill from the plant to the gate on the north.
zy = {y: max(land(x, y) for x in (6.2, 8, 10, 12)) + 0.05 for y in (1.5, 5, 9, 12.5, 16, 20, 23)}; zy[1.5] = 0.0; line = [(9.3, -2.5, 0.38)] + [(9.3, y, round(z, 3)) for y, z in zy.items()]
for r, low_ in way(h, "yard", land, line, 7.0, (PAVE, PAVE2)): cuts.append(cut_ring(kit, r, low_ - 0.08))
yz = lambda y: next(a[2] + (c[2] - a[2]) * (y - a[1]) / (c[1] - a[1]) for a, c in zip(line, line[1:]) if a[1] - 1e-6 <= y <= c[1] + 1e-6)
pad("apron", 3.6, -3.34, 14.3, -2.5, 0.42); pad("firepad", 3.6, -2.5, 5.8, 1.3, 0.04); pad("firepad2", -5.7, -1.2, -3.6, 1.2, 0.04); pad("skirt", 3.6, 1.3, 5.8, 2.94, -0.12, "gravelRoof#a39a88@0.8"); pad("alley", -5.0, -3.34, 3.6, -2.12, 0.2, "gravelRoof#a39a88@0.8"); pad("plantpad", -6.3, -9.5, -4.92, -7.4, 0.42)
footpath(s, land, [(-9.4, 3.9), (-4.0, 3.9), (1.0, 3.9), (5.8, 3.9)], 1.9, (PAVE, PAVE2), cuts=cuts, ends={(5.8, 3.9): yz(3.9)}); footpath(s, land, [(12.8, 3.7), (16.6, 3.7), (21.4, 3.7)], 1.7, (PAVE, PAVE2), cuts=cuts, ends={(12.8, 3.7): yz(3.7)}); footpath(s, land, [(-5.0, 1.2), (-5.0, 2.9)], 1.2, (PAVE2,), cuts=cuts)
pad("wellpad", 21.2, 4.5, 23.4, 5.74, W0 + 0.0 - 0.02); s.ramp((22.3, 2.9, land(22.3, 2.9) + 0.03), (22.3, 4.5, W0 - 0.02), 2.0, PAVE); cuts.append(cut_box(kit, 21.2, 2.9, 23.4, 4.5, W0 - 0.35)); pad("chlorpad", 27.1, 6.5, 28.7, 8.5, W0 - 0.02); pad("welldoor", 12.85, 10.4, 13.52, 13.0, W0 - 0.01); s.ramp((11.0, 11.7, yz(11.7) + 0.01), (12.86, 11.7, W0 - 0.01), 2.6, PAVE2)
pad("eastpad", 14.29, -13.0, 15.7, -10.8, 0.42); s.ramp((18.0, -11.9, land(18.0, -11.9) + 0.03), (15.7, -11.9, 0.42), 2.0, PAVE); cuts.append(cut_box(kit, 15.7, -13.0, 17.9, -10.8, 0.02))
for y in (-13.06, -10.74): s.wall([(14.32, y), (16.0, y), (17.9, y)], -0.1, [1.3, 1.3, 1.25], 0.16, CONC, build="concrete")

# The stair to the roof of the plant, along its south wall, and the two flues of the boilers.
lz = land(9.0, -14.75) + 0.04; pad("stairpad", 8.1, -15.55, 9.8, -14.15, lz, PAVE, 1.3); lt = MT + 0.2; posts = []
for i, (x, y) in enumerate(((2.55, -15.35), (3.8, -15.35), (2.55, -13.85), (3.8, -13.85))): q = kit.panel(f"land.post{i}", "column", "steelColumn", (x, y, (0.6 + lt - 0.1) / 2), 0, 0, (0.1, lt - 0.7, 0.1), 0); q.mesh((x, y, 0)).box((-0.05, -0.05, 0.5), (0.05, 0.05, lt - 0.1), GREY, "z+"); posts.append(q.name)
q = kit.slab("landing", 2.45, -15.45, 3.9, -13.66, lt, 0.1, "steelDeck", 1, "steel#8b8e90@0.4", "steel#7b7e80@0.4", edge=GREY, inside=False, supports=",".join(posts)); b.stairs("roofstair", (8.15, -14.8, lz), (3.88, -14.8, lt), 1.3, 1, "steel#8b8e90@0.4", under="steel#7b7e80@0.4", build="steelDeck", stringer=GREY, supports="landing")
def slope_rail(name, a, c, sup):  # a pipe rail between two points at foot height
    l = math.dist(a[:2], c[:2]); lo, hi = min(a[2], c[2]), max(a[2], c[2]); p = kit.panel(name, "rail", "railing", tuple((a[i] + c[i]) / 2 + (0.5 if i == 2 else 0) for i in range(3)), math.atan2(c[1] - a[1], c[0] - a[0]), 0, (l, 1.0 + hi - lo, 0.05), 1, supports=sup, outline=[v for u, z in ((-l / 2, a[2] - (lo + hi) / 2 - 0.5), (l / 2, c[2] - (lo + hi) / 2 - 0.5), (l / 2, c[2] - (lo + hi) / 2 + 0.5), (-l / 2, a[2] - (lo + hi) / 2 + 0.5)) for v in (round(u, 3), round(z, 3))]); m = p.mesh(); L = p.local
    for o in (0.55, 1.0): m.tube(L((a[0], a[1], a[2] + o)), L((c[0], c[1], c[2] + o)), 0.024, YELLOW, 6)
    n = max(1, round(l / 1.2)); [m.tube(L(tuple(a[k] + (c[k] - a[k]) * i / n for k in range(3))), L(tuple(a[k] + (c[k] - a[k]) * i / n + (1.0 if k == 2 else 0) for k in range(3))), 0.02, YELLOW, 6) for i in range(n + 1)]
slope_rail("rail.s0", (8.0, -15.42, lz + 0.1), (3.9, -15.42, lt), "roofstair"); slope_rail("rail.s1", (8.0, -14.18, lz + 0.1), (3.9, -14.18, lt), "roofstair"); slope_rail("rail.l0", (3.9, -15.42, lt), (2.48, -15.42, lt), "landing"); slope_rail("rail.l1", (2.48, -15.4, lt), (2.48, -13.75, lt), "landing")
roof_of = lambda x, y: min((p for p in kit.panels if p.name.startswith("M.") and p.kind == "roof"), key=lambda p: math.dist(p.center[:2], (x, y))).name
RT = max(p.center[2] + min(p.props["size"]) / 2 for p in kit.panels if p.name.startswith("M.") and p.kind == "roof")
def roofbox(name, x, y, w, d, t, draw, build="metalSheet", turn=0.0, set_=None): p = kit.panel(name, "parapet", build, (x, y, RT + t / 2), turn, 0, (w, t, d), 1, supports=roof_of(x, y), set=set_); draw(p.mesh((x, y, RT)), w, d, t); return p
roofbox("roofstep", 3.2, -12.95, 1.2, 0.6, 0.24, lambda m, w, d, t: m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, t), "steel#8b8e90@0.4", "z-"))
roofbox("unit0", -1.6, -6.4, 2.4, 1.6, 1.5, vent_unit); roofbox("unit1", 11.4, -10.6, 2.0, 1.5, 1.35, vent_unit); [roofbox(f"fan{i}", x, -9.4, 0.9, 0.9, 0.7, lambda m, w, d, t: (m.box((-0.36, -0.36, 0), (0.36, 0.36, 0.3), GALVA, "z-"), m.lathe([(0.3, 0.3), (0.3, 0.42), (0.45, 0.44), (0.42, 0.6), (0.2, 0.7), (0, 0.7)], (0, 0, 0), GALVA, 12))) for i, x in enumerate((2.6, 6.4))]
for i, x in enumerate((0.32, 5.92)):
    p = kit.panel(f"flue{i}", "column", "metalSheet", (x, -13.95, 5.35), 0, 0, (0.36, 4.1, 0.36), 1, supports=min((q for q in kit.panels if q.name.startswith("M.e3") and q.kind == "wall"), key=lambda q: math.dist(q.center[:2], (x, -13.65))).name); m = p.mesh((x, -13.95, 0)); m.tube((0, 0, 3.32), (0, 0, 7.1), 0.18, "steel#b4b7b4@0.2", 14); m.tube((0, 0.3, 3.5), (0, 0, 3.5), 0.17, "steel#b4b7b4@0.2", 12, caps=False); [ring(m, (0, 0, z), (0, 0, 1), 0.2, 0.06, "steel#7d8082@0.3", 14) for z in (4.4, 5.6, 6.6)]; m.lathe([(0.3, 7.25), (0.05, 7.42), (0, 7.42)], (0, 0, 0), "steel#7d8082@0.3", 14); m.lathe([(0, 7.24), (0.3, 7.25)], (0, 0, 0), "steel#7d8082@0.3", 14); [m.beam((0.15 * math.cos(a), 0.15 * math.sin(a), 7.05), (0.15 * math.cos(a), 0.15 * math.sin(a), 7.26), 0.02, 0.02, IRON) for a in (0, 2.1, 4.2)]; [m.beam((-0.2, 0, z), (-0.2, 0.3, z), 0.04, 0.04, IRON) for z in (3.7, 4.2)]; m.beam((0.2, 0, 4.2), (0.2, 0.3, 4.2), 0.04, 0.04, IRON)

# Two cooling towers on the terrace north of the fire pump house: they are the two pale boxes on the aerial picture.
CASE, SLAT = "paint#d9dbd2@0.35", "paint#a9c0c4@0.35"
def tower(name, x, y, w, d, fans, tag):
    g0, g1 = [f(land(x + a * w / 2, y + c * d / 2) for a in (-1, 1) for c in (-1, 1)) for f in (min, max)]; z = g1 + 0.12; r = [(x - w / 2 - 0.4, y - d / 2 - 0.4), (x + w / 2 + 0.4, y - d / 2 - 0.4), (x + w / 2 + 0.4, y + d / 2 + 0.4), (x - w / 2 - 0.4, y + d / 2 + 0.4)]; level_slab(h, f"{name}.base", r, z, "concrete#a9a698@0.4", land, 0.4); cuts.append(cut_ring(kit, r, z - 0.35))
    for i in range(fans):
        cw = w / fans; cx = x - w / 2 + (i + 0.5) * cw
        def draw(m, W, D, t, i=i):
            b0 = -t / 2; m.box((-W / 2 + 0.12, -D / 2 + 0.22, b0 + 0.55), (W / 2 - 0.12, D / 2 - 0.22, t / 2 - 0.7), "paint#5c6a6c@0.6", "z- z+"); m.box((-W / 2, -D / 2, b0), (W / 2, D / 2, b0 + 0.55), CASE, "z-"); m.box((-W / 2, -D / 2, t / 2 - 0.7), (W / 2, D / 2, t / 2), CASE)
            for o in (-1, 1):
                m.box((o * W / 2 - (0.06 if o > 0 else 0), -D / 2, b0 + 0.55), (o * W / 2 + (0 if o > 0 else 0.06), D / 2, t / 2 - 0.7), CASE, "z- z+")
                n = int((t - 1.25) / 0.19)
                for j in range(n): zz = b0 + 0.6 + j * (t - 1.3) / n; m.quad((-W / 2 + 0.06, o * D / 2, zz), (W / 2 - 0.06, o * D / 2, zz), (W / 2 - 0.06, o * (D / 2 - 0.2), zz + 0.16), (-W / 2 + 0.06, o * (D / 2 - 0.2), zz + 0.16), SLAT, (0, o, 0.8)); m.quad((-W / 2 + 0.06, o * D / 2, zz - 0.002), (W / 2 - 0.06, o * D / 2, zz - 0.002), (W / 2 - 0.06, o * (D / 2 - 0.2), zz + 0.158), (-W / 2 + 0.06, o * (D / 2 - 0.2), zz + 0.158), SLAT, (0, -o, -0.8))
            q = min(W, D) * 0.4; m.lathe([(q * 1.08, t / 2), (q, t / 2 + 0.2), (q * 1.04, t / 2 + 0.62), (q * 0.97, t / 2 + 0.62), (q * 0.94, t / 2 + 0.2), (0, t / 2 + 0.16)], (0, 0, 0), CASE, 20); m.box((-0.18, -0.18, t / 2 + 0.16), (0.18, 0.18, t / 2 + 0.5), GREY, "z-"); [m.beam((0.15 * math.cos(a), 0.15 * math.sin(a), t / 2 + 0.44), (q * 0.9 * math.cos(a), q * 0.9 * math.sin(a), t / 2 + 0.44), 0.16, 0.02, "paint#6f8f9c@0.3") for a in [k * math.tau / 6 + i for k in range(6)]]; [m.beam((-q, o, t / 2 + 0.6), (q, o, t / 2 + 0.6), 0.03, 0.03, IRON, caps=False) for o in (-0.3, 0.3)]
        s.block(cx - cw / 2, y - d / 2, cx + cw / 2, y + d / 2, z, z + 3.0, CASE, build="metalSheet", name=f"{name}.{i}", draw=draw)
    p = next(q for q in kit.panels if q.name == f"{name}.0"); m = p.mesh(); X = -(w / fans) / 2; m.text(tag, (X - 0.004, 0, 0.9), 0.42, BLUE, 0.006, right=(0, -1, 0), fit=1.6); [m.beam((X - 0.12, o, -1.5), (X - 0.12, o, 2.1), 0.03, 0.04, GREY) for o in (d * 0.3, d * 0.3 + 0.4)]; [m.beam((X - 0.12, d * 0.3, -1.3 + i * 0.3), (X - 0.12, d * 0.3 + 0.4, -1.3 + i * 0.3), 0.022, 0.022, GREY, caps=False) for i in range(11)]
    return z
zb = tower("cool0", 0.0, 7.6, 4.4, 4.2, 1, "CT 1"); za = tower("cool1", -0.4, 12.9, 6.2, 3.0, 2, "CT 2")
# The pipe bridge: green water overhead from the plant to the towers, on three frames.
BZ = 3.15; frames = []
for i, y in enumerate((-1.9, 2.6, 7.4, 12.4)):
    ps = []
    for x in (4.45, 5.55): g = land(x, y); q = kit.panel(f"bridge.post{i}.{x}", "column", "steelColumn", (x, y, (min(g, 0.2) - 0.2 + BZ) / 2), 0, 0, (0.14, BZ - min(g, 0.2) + 0.2, 0.14), 0); q.mesh((x, y, 0)).box((-0.06, -0.06, g - 0.4), (0.06, 0.06, BZ), GREY, "z- z+"); q.mesh((x, y, 0)).box((-0.16, -0.16, g - 0.3), (0.16, 0.16, g + 0.14), CONC, "z-"); ps.append(q.name)
    q = kit.panel(f"bridge.beam{i}", "roof", "steelColumn", (5.0, y, BZ + 0.06), 0, 0, (1.4, 0.12, 0.14), 1, supports=",".join(ps)); q.mesh((0, 0, 0)).box((4.3, y - 0.07, BZ), (5.7, y + 0.07, BZ + 0.12), GREY); frames.append(q.name)
for i, (y0, y1) in enumerate(((-3.3, 0.35), (0.35, 5.0), (5.0, 9.9), (9.9, 12.9))):
    p = kit.panel(f"bridge.pipes{i}", "rail", "railing", (5.0, (y0 + y1) / 2, BZ + 0.3), math.pi / 2, 0, (y1 - y0, 0.4, 0.9), 1, supports=",".join(frames[max(0, i - 1):i + 1] if i else frames[:1]), surface="metal", health=400); m = p.mesh(); L = p.local
    for x, c_, end in ((4.72, GREEN, 12.9), (5.28, "paint#6aa07c@0.25", 7.6)):
        if y0 < end: m.tube(L((x, y0, BZ + 0.28)), L((x, min(y1, end), BZ + 0.28)), 0.16, c_, 12); [ring(m, L((x, yy, BZ + 0.28)), (1, 0, 0), 0.23, 0.07, c_) for yy in (y0 + 0.12,)]
        if y0 < end <= y1 + 0.01:
            tx, lo, wallx = (3.05, 1.2, 2.6) if end > 10 else (2.55, 1.6, 2.1); bend = lambda q: m.lathe([(0, -0.16), (0.13, -0.09), (0.16, 0), (0.13, 0.09), (0, 0.16)], L(q), c_, 12)
            m.tube(L((x, end, BZ + 0.28)), L((tx, end, BZ + 0.28)), 0.16, c_, 12); m.tube(L((tx, end, BZ + 0.28)), L((tx, end, lo)), 0.16, c_, 12); m.tube(L((tx, end, lo)), L((wallx, end, lo)), 0.16, c_, 12); [bend(q) for q in ((x, end, BZ + 0.28), (tx, end, BZ + 0.28), (tx, end, lo))]; ring(m, L((wallx + 0.13, end, lo)), (0, 1, 0), 0.24, 0.06, c_)
for i, t in ((0, "CHILLED WATER"), (2, "TO CT 2")): m = next(p for p in kit.panels if p.name == f"bridge.pipes{i}"); L = m.local; m = m.mesh(); yy = (-1.0, 8.6)[i // 2]; m.text(t, L((4.555, yy, BZ + 0.2)), 0.15, CREAM, 0.004, right=(-1, 0, 0), fit=2.2)
# The blue main from the wells to the foot of the tank.
q = kit.panel("main", "rail", "railing", (18.7, 3.4, 2.1), math.pi / 2, 0, (4.75, 0.5, 0.5), 1, surface="metal", health=500, supports=min((p for p in kit.panels if p.name.startswith("W.e5") and p.kind == "wall"), key=lambda p: abs(p.center[0] - 18.7)).name); m = q.mesh(); L = q.local; m.tube(L((18.7, 5.8, 2.1)), L((18.7, 1.05, 2.1)), 0.2, BLUE, 14); [ring(m, L((18.7, y, 2.1)), (1, 0, 0), 0.29, 0.07, BLUE, 14) for y in (5.6, 3.4, 1.3)]; m.text("WELL WATER", L((18.495, 4.4, 2.03)), 0.17, CREAM, 0.004, right=(-1, 0, 0), fit=1.6); m.text("WELL WATER", L((18.905, 2.4, 2.03)), 0.17, CREAM, 0.004, right=(1, 0, 0), fit=1.6)

# Doors, signs, meters on the walls.
for B, e, u, z in ((MB, 1, 8.9, 3.65), (MB, 1, 13.4, 3.65), (MB, 0, 5.2, 3.05), (MB, 2, 8.6, 3.1), (MB, 3, 12.6, 3.3), (FB, 0, 2.15, 2.42), (FB, 2, 2.15, 2.42), (WB, 0, 4.6, 2.2), (WB, 4, 1.95, 2.2), (WB, 5, 4.88, 2.2)): bulkhead(B, e, u, z)
def board(B, e, u, z, w, t, words, field, ink, sub=()):  # an enamel board on a facade, read from outside
    f_, m = wall_at(B, e, u); m.box((u - w / 2, 0, z), (u + w / 2, 0.03, z + t), field); side = (1, 0, 0) if READ > 0 else (-1, 0, 0); top_ = z + t - (0.62 * t if not sub else 0.17); m.text(words, (u, 0.034, z + t * 0.28 if not sub else z + t - 0.17), t * 0.46 if not sub else 0.11, ink, 0.004, right=side, fit=w)
    for i, l in enumerate(sub): small(m, l, (u, 0.034, z + t - 0.31 - i * 0.12), 0.07, ink, side, fit=w * 0.92)
READ = 1 if sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(MR, MR[1:] + MR[:1])) > 0 else -1
board(MB, 1, 11.23, 3.62, 3.2, 0.42, "CENTRAL PLANT", MAROON, CREAM); board(MB, 0, 6.6, 1.5, 0.7, 0.62, "DANGER", YELLOW, IRON, ("HOT SURFACES", "HEARING PROTECTION", "PAST THIS DOOR")); board(MB, 2, 9.7, 1.5, 0.66, 0.6, "DANGER", YELLOW, IRON, ("HIGH VOLTAGE", "KEEP OUT"))
board(FB, 2, 2.15, 2.55, 1.7, 0.3, "FIRE PUMP", CREAM, RED); board(FB, 0, 2.15, 2.55, 1.7, 0.3, "FIRE PUMP", CREAM, RED); board(WB, 4, 0.85, 0.85, 0.72, 0.8, "CHLORINE", YELLOW, IRON, ("POISON GAS", "FAN SWITCH OUTSIDE", "TWO MEN  TWO MASKS", "LOOK AT THE WIND SOCK")); board(WB, 5, 3.5, 0.8, 0.66, 0.6, "NO FLAME", CREAM, RED, ("CHLORINE STORE", "BEHIND THIS WALL")); board(WB, 0, 0.75, 0.9, 0.9, 0.42, "WELLS", BLUE, CREAM)
def header(m, w, d, t):  # four hose valves in a row: here the fire men test the pump
    m.tube((-w / 2, 0, 0.1), (w / 2, 0, 0.1), 0.12, RED, 12); [(m.tube((x, 0, 0.1), (x, -0.22, 0.1), 0.05, RED, 8), m.tube((x, -0.22, 0.1), (x, -0.34, 0.04), 0.045, "steel#b89d5b@0.25", 8), wheel(m, (x, -0.13, 0.32), (0, 0, 1), 0.09)) for x in (-0.45, -0.15, 0.15, 0.45)]; [m.box((x - 0.04, -0.04, -t / 2 - 0.3), (x + 0.04, 0.04, 0.0), IRON, "z- z+") for x in (-w / 2 + 0.15, w / 2 - 0.15)]
g = land(-4.2, 1.75); solid(h, "header", Frame(-3.98, 1.62, -math.pi / 2), 0, 0, g, 1.15, 0.5, 1.2, 0, build="metalDoor", draw=header)
def meter(m, w, d, t): m.tube((-w / 2 + 0.1, 0, -t / 2 - 0.3), (-w / 2 + 0.1, 0, 0.25), 0.045, YELLOW, 8); m.tube((-w / 2 + 0.1, 0, 0.25), (w / 2 - 0.1, 0, 0.25), 0.045, YELLOW, 8); m.box((-0.22, -0.14, -0.05), (0.22, 0.14, 0.4), "paint#8d9092@0.3"); m.box((-0.1, -0.15, 0.14), (0.1, -0.14, 0.3), IRON, "y+"); m.lathe([(0, -0.05), (0.17, -0.03), (0.17, 0.03), (0, 0.05)], (0.42, 0, 0.25), "paint#8d9092@0.3", 12); m.tube((w / 2 - 0.1, 0, 0.25), (w / 2 - 0.1, 0, t / 2 + 0.6), 0.045, YELLOW, 8)
solid(h, "gasmeter", Frame(-5.25, -5.4, -math.pi / 2), 0, 0, land(-5.25, -5.4), 1.3, 0.35, 1.1, 0, build="metalDoor", draw=meter); [s.bollard(x, y, land(x, y)) for x, y in ((-6.1, -4.7), (-6.1, -6.1),  (12.95, 9.9), (12.95, 13.6))]
def trafo(m, w, d, t): m.box((-w / 2 - 0.12, -d / 2 - 0.12, -t / 2 - 0.4), (w / 2 + 0.12, d / 2 + 0.12, -t / 2 + 0.12), CONC, "z-"); m.box((-w / 2, -d / 2, -t / 2 + 0.12), (w / 2, d / 2, t / 2), "paint#5d6f5c@0.3", "z-"); [m.box((-w / 2 + 0.1 + i * 0.14, d / 2, -t / 2 + 0.3), (-w / 2 + 0.14 + i * 0.14, d / 2 + 0.14, t / 2 - 0.2), "paint#5d6f5c@0.3", "y-") for i in range(int((w - 0.1) / 0.14))]; m.box((-0.01, -d / 2 - 0.01, -t / 2 + 0.2), (0.01, -d / 2, t / 2 - 0.1), IRON); m.box((-0.62, -d / 2 - 0.012, 0.0), (-0.22, -d / 2, 0.36), YELLOW, "y+"); small(m, "DANGER", (-0.42, -d / 2 - 0.014, 0.2), 0.09, IRON, (1, 0, 0), fit=0.36)
g = land(-6.6, -12.0); solid(h, "trafo", Frame(-6.7, -12.2, -math.pi / 2), 0, 0, g, 1.8, 1.3, 1.6, 0, build="metalSheet", draw=trafo)
g = land(24.6, 4.6); solid(h, "eyewash", Frame(24.6, 4.8, 0), 0, 0, g, 0.7, 0.7, 2.2, 0, build="metalDoor", draw=lambda m, w, d, t: (m.tube((0, 0.2, -t / 2 - 0.3), (0, 0.2, t / 2 - 0.1), 0.03, YELLOW, 8), m.tube((0, 0.2, t / 2 - 0.1), (0, -0.15, t / 2 - 0.1), 0.025, YELLOW, 8), m.lathe([(0.02, 0.1), (0.13, 0.0)], (0, -0.15, t / 2 - 0.2), GREEN, 10), m.lathe([(0.0, 0.0), (0.12, 0.02), (0.17, 0.08), (0.15, 0.08), (0, 0.04)], (0, 0, -0.1), "steel#b9bcbc@0.2", 12), m.tube((0, 0.2, -0.08), (0, 0, -0.08), 0.02, YELLOW, 6), m.box((-0.2, 0.225, 0.3), (0.2, 0.24, 0.65), GREEN), small(m, "SHOWER", (0, 0.222, 0.42), 0.08, CREAM, (1, 0, 0), fit=0.36)))
x, y = 29.2, 10.4; g = land(x, y); q = kit.panel("windsock", "column", "steelColumn", (x, y, (g + 4.6) / 2 - 0.2), 0, 0, (0.1, 4.6 - g + 0.4, 0.1), 0); m = q.mesh((x, y, 0)); m.tube((0, 0, g - 0.4), (0, 0, 4.7), 0.045, CREAM, 8); m.tube((0, 0, 4.55), (0.3, 0, 4.55), 0.015, IRON, 5)
rs_ = [(0.2, 0.3, 4.55), (0.18, 0.8, 4.5), (0.15, 1.3, 4.38), (0.11, 1.75, 4.2)]
for i, (a, c) in enumerate(zip(rs_, rs_[1:])):
    for t in range(10): u0, u1 = t * math.tau / 10, (t + 1) * math.tau / 10; pt = lambda k, u: (k[1], k[0] * math.cos(u), k[2] + k[0] * math.sin(u)); [m.quad(pt(a, u0), pt(a, u1), pt(c, u1), pt(c, u0), ("canvas#e0702a@0.3", "canvas#ece7da@0.3")[i % 2], (0, o * math.cos((u0 + u1) / 2), o * math.sin((u0 + u1) / 2))) for o in (1, -1)]
s.totem(-9.6, 5.6, land(-9.6, 5.6), -math.pi / 2, "PUMP HOUSE", ("FIRE WATER AND WELLS", "CENTRAL PLANT")); s.lamp(13.9, 5.2, land(13.9, 5.2)); s.lamp(-6.2, 6.4, land(-6.2, 6.4)); s.lamp(6.0, 17.6, land(6.0, 17.6)); s.bin(4.0, 4.9 + 0.35, land(4.0, 5.25))

s.bollard(13.6, -2.8, 0.42); s.bollard(4.0, -2.8, 0.42)
# The fence of galvanised wire with its two gates, both open.
def wire(m, w, t, skew=0.0):
    z0, z1 = -t / 2 + 0.06, t / 2 - 0.05; [m.tube((x, 0, -t / 2 - 0.35), (x, 0, t / 2 + 0.05), 0.03, GALVA, 6) for x in (-w / 2, w / 2)]; [m.tube((-w / 2, 0, z), (w / 2, 0, z), 0.018, GALVA, 5, caps=False) for z in (z0, z1)]; H = z1 - z0; k = 0.3
    for o in (1, -1):
        j = -w / 2 - H + 0.1
        while j < w / 2 - 0.05:
            a, c = max(j, -w / 2), min(j + H, w / 2); p0, p1 = [(u, 0, (z0 + (u - j)) if o > 0 else (z1 - (u - j))) for u in (a, c)]; d_ = 0.005 / math.sqrt(2)
            if c - a > 0.03: [m.quad((p0[0] - d_, 0, p0[2] + o * d_), (p0[0] + d_, 0, p0[2] - o * d_), (p1[0] + d_, 0, p1[2] - o * d_), (p1[0] - d_, 0, p1[2] + o * d_), GALVA, (0, e, 0)) for e in (1, -1)]
            j += k
def fence(name, pts, high=2.1):
    n = 0
    for a, c in zip(pts, pts[1:]):
        k = max(1, round(math.dist(a, c) / 2.9))
        for i in range(k): p0, p1 = [tuple(a[j] + (c[j] - a[j]) * t for j in (0, 1)) for t in (i / k, (i + 1) / k)]; g = min(land(*p0), land(*p1)); q = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2); l = math.dist(p0, p1); p = kit.panel(f"{name}.{n}", "rail", "railing", (*q, g + high / 2 + 0.05), math.atan2(p1[1] - p0[1], p1[0] - p0[0]), 0, (l, high, 0.06), 0); wire(p.mesh(), l, high); n += 1
fence("fence.w", [(-5.0, -3.9), (-8.0, -3.9), (-8.0, 2.8)]); fence("fence.n", [(-8.0, 5.0), (-8.0, 16.4), (6.4, 16.4)]); fence("fence.e", [(12.2, 16.4), (13.6, 16.4), (13.6, 14.7)])
for name, hinge, a, w in (("gate.w", (-8.0, 5.0), 200, 1.9), ("gate.n0", (6.5, 16.4), 100, 2.7), ("gate.n1", (12.1, 16.4), 80, 2.7)): a = math.radians(a); q = (hinge[0] + math.cos(a) * w / 2, hinge[1] + math.sin(a) * w / 2); g = max(land(*hinge), land(hinge[0] + math.cos(a) * w, hinge[1] + math.sin(a) * w)); p = kit.panel(name, "rail", "railing", (*q, g + 1.13), a, 0, (w, 2.0, 0.06), 0); wire(p.mesh(), w, 2.0); board_ = p.mesh(); [board_.box((-0.3, min(0.02 * o, 0.035 * o), 0.1), (0.3, max(0.02 * o, 0.035 * o), 0.55), YELLOW) for o in (1, -1)]; [small(board_, t, (0, 0.037 * o, z), 0.09, IRON, (-o, 0, 0), fit=0.5) for o in (1, -1) for t, z in (("NO ENTRY", 0.38), ("WORKS ONLY", 0.2))]

# ---- The army holds it. They guard the pumps, sleep beside the warm boilers and leave the chlorine alone. Set `occupied`.
hold = "occupied"
for i, (x, y, t, l) in enumerate(((7.9, 13.8, 0.12, 2.4), (11.0, 13.4, -0.15, 2.4), (-6.6, 1.7, math.pi / 2, 1.9))): bags(h, x, y, yz(y) if x > 5.8 else land(x, y), 0, t, l, 4)
for i, (x, y, t) in enumerate(((1.0, -3.95, 0.0), (9.8, -3.95, 0.0), (13.6, -6.6, math.pi / 2))): p = bags(h, x, y, RT, 1, t, 2.2, 3); p.props["supports"] = roof_of(x, y)
bags(h, 28.95, 7.5, land(28.9, 7.5), 0, math.pi / 2, 2.2, 5)
cot(h, "occ.cot0", Frame(1.75, -11.9, math.pi / 2), 0, 0, M0, 0, seed=2)
map_table(h, "occ.map", Frame(12.95, -6.0, math.pi / 2), 0, 0, M0, 0, w=1.6, d=0.9); radio(h, "occ.radio", wall("x+", X1, -4.3), 0, -0.35, M0, 0); crates(h, "occ.c0", Frame(5.4, -4.3, 0.1), -3.0, 0.3, M0, 0, 5, seed=3); crates(h, "occ.c1", Frame(12.0, 7.4, 0.3), 0, 0, yz(7.4), 0, 4, seed=5)
def genset(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2 + 0.1), (w / 2, d / 2, t / 2), ARMYGREEN, "z-"); [m.box((x - 0.05, -d / 2, -t / 2), (x + 0.05, d / 2, -t / 2 + 0.1), IRON) for x in (-w / 2 + 0.2, w / 2 - 0.2)]; [m.box((-w / 2 + 0.15, -d / 2 - 0.012, -0.2 + i * 0.1), (0.1, -d / 2, -0.15 + i * 0.1), IRON, "y+") for i in range(5)]; m.box((0.3, -d / 2 - 0.012, 0.0), (0.7, -d / 2, 0.3), "paint#1b1e18@0.1", "y+"); m.box((0.36, -d / 2 - 0.016, 0.14), (0.42, -d / 2 - 0.012, 0.2), "paint#4fd06a@0!0.8", "y+"); m.tube((-0.5, 0.2, t / 2), (-0.5, 0.2, t / 2 + 0.35), 0.04, "rust#7a4a30@0.6", 8)
solid(h, "occ.genset", Frame(6.7, 5.7, math.pi / 2), 0, 0, yz(5.7), 1.7, 0.85, 1.05, 0, build="metalSheet", set_=hold, draw=genset)
standard(kit, s, (13.5, -4.1, RT), 3.2, hold, support=roof_of(13.5, -4.1))
hoop(4.6, -9.9, 2.6, C, hold, 300); kit.light((9.4, 13.0, 1.6), "#ffb060", 420, 9, hold)

save_info(kit, cuts=cuts, clear=[[[-8.6, -4.6], [5.4, -4.6], [5.4, 17.0], [-8.6, 17.0]], [[5.0, -3.4], [14.0, -3.4], [14.0, 23.4], [5.0, 23.4]], [[13.0, 2.4], [30.0, 2.4], [30.0, 6.4], [13.0, 6.4]], [[-7.8, -14.0], [-4.8, -14.0], [-4.8, -4.6], [-7.8, -4.6]], [[1.8, -16.0], [10.4, -16.0], [10.4, -13.4], [1.8, -13.4]], [[14.2, -13.6], [18.6, -13.6], [18.6, -10.2], [14.2, -10.2]], [[27.0, 5.6], [30.6, 5.6], [30.6, 11.2], [27.0, 11.2]]])
for g_, n_, p, note in (("Outside", "North gate", (9.3, 16.6, yz(16.6)), "wide enough for a truck"), ("Outside", "West gate", (-7.6, 3.9, land(-7.6, 3.9) + 0.05), "for people"), ("Outside", "Yard", (9.0, 6.4, yz(6.4)), "under the pipe bridge"), ("Outside", "Lane to the tank", (16.5, 3.7, land(16.5, 3.7) + 0.05), "under the blue main"), ("Outside", "Chlorine door", (28.2, 6.9, W0 - 0.02), "by the wind sock"), ("Outside, roof", "Roof of the plant", (8.0, -5.2, RT), "stair at the south wall, knee-high edge"),
    ("Ground floor", "Plant", (6.2, -5.0, M0), "boilers, pumps, hot and cold pipes"), ("Ground floor", "Between the boilers", (1.75, -10.4, M0), ""), ("Ground floor", "Control room", (11.6, -4.6, M0), "wall plan of the works"), ("Ground floor", "Switch room", (11.6, -10.4, M0), "way out to the tank"), ("Ground floor", "Fire pump", (2.6, -0.2, F0), "the red engine"), ("Ground floor", "Well room", (21.9, 11.9, W0), "two well heads"), ("Ground floor", "Dosing room", (21.4, 7.6, W0), ""), ("Ground floor", "Chlorine store", (25.4, 7.4, W0), "eleven yellow bottles, one door")): kit.place(g_, n_, p, note)
def far(m):
    for x0, x1, y0, y1, z0, yr, zr, c_ in ((-4.15, 4.15, -2.72, 2.72, 1.98, 0, 3.75, RIBF), (13.1, 24.6, 8.5, 14.95, 2.35, 11.7, 3.62, RIB), (17.0, 27.55, 5.25, 9.9, 2.35, 7.58, 3.27, RIB)): m.quad((x0, y0, z0), (x1, y0, z0), (x1, yr, zr), (x0, yr, zr), c_, (0, -1, 1)); m.quad((x0, y1, z0), (x1, y1, z0), (x1, yr, zr), (x0, yr, zr), c_, (0, 1, 1))
    m.box((-2.2, 5.5, zb - 1), (2.2, 9.7, zb + 3.0), CASE, "z-"); m.box((-3.5, 11.4, za - 1), (2.7, 14.4, za + 3.0), CASE, "z-"); [m.box((x - 0.18, -14.1, 3.3), (x + 0.18, -13.77, 7.2), "steel#b4b7b4@0.2", "z-") for x in (0.32, 5.92)]; m.box((4.5, -3.3, BZ), (5.5, 12.9, BZ + 0.45), GREEN)
kit.far.append(far); h.finish()
