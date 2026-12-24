# The outer stair, the ladder, rails and gear on the roof, the valve room, the ground, the occupation. Runs inside model.py.
A0, A1, SEGS = -20.0, 304.0, 36; OUT, MID = 7.05, 6.43; stairz = lambda a: D + (TOP - D) * (a - A0) / (A1 - A0)
top_of = lambda name_: next(p for p in kit.panels if p.name == name_)
def rail_piece(name_, a, c, storey, supports, high=1.05, mat=YELLOW, bars=2, posts=2, set_=None, kick=True):
    """A pipe rail between two points in space, with the mesh in the panel's own axes."""
    l = math.dist(a[:2], c[:2]); lo, hi = min(a[2], c[2]), max(a[2], c[2]); p = kit.panel(name_, "rail", "railing", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2] + high) / 2), math.atan2(c[1] - a[1], c[0] - a[0]), 0, (l, high, 0.05), storey, supports=supports, set=set_); m = p.mesh(); q = lambda t, z: p.local(tuple(a[i] + (c[i] - a[i]) * t + (z if i == 2 else 0) for i in range(3)))
    for j in range(bars): m.tube(q(0, high * (j + 1) / bars), q(1, high * (j + 1) / bars), 0.022 if j == bars - 1 else 0.014, mat, 6, caps=False)
    for j in range(posts): m.tube(q((j + 0.5) / posts, -0.08), q((j + 0.5) / posts, high), 0.018, mat, 5, caps=False)
    if kick: m.quad(q(0, 0), q(1, 0), q(1, 0.1), q(0, 0.1), mat, (0, 1, 0)); m.quad(q(0, 0), q(1, 0), q(1, 0.1), q(0, 0.1), mat, (0, -1, 0))
    return p
da = (A1 - A0) / SEGS
for i in range(SEGS):  # the winding stair: a sloping plate to walk on, three grated treads drawn on each
    a0, a1 = A0 + da * i, A0 + da * (i + 1); am = (a0 + a1) / 2; lo, hi = polar(MID, a0, stairz(a0)), polar(MID, a1, stairz(a1)); rise, run = hi[2] - lo[2], math.dist(lo[:2], hi[:2]) * 1.06; e = (-math.sin(rad(am)), math.cos(rad(am))); long = math.hypot(run, rise); nrm = (-e[0] * rise / long, -e[1] * rise / long, run / long); z = stairz(am); k = 0 if z < DECK else min(4, 1 + sum(z > v for v in RINGS[1:4])); sup = f"base.{int((am % 360) // 15)}" if z < DECK else wall_at(k - 1, am); storey = k
    c = tuple((lo[j] + hi[j]) / 2 - nrm[j] * 0.06 for j in range(3)); p = kit.panel(f"outer{i}", "stair", "steelDeck", c, math.atan2(-e[1], -e[0]) - math.pi / 2, math.atan2(rise, run), (1.22, long, 0.12), storey, supports=sup); m = p.mesh(); L = p.local
    for j in range(3):
        u0, u1 = a0 + da * j / 3, a0 + da * (j + 1) / 3; z1 = stairz(u1); q = [polar(5.8, u0 - 0.6), polar(OUT, u0 - 0.6), polar(OUT, u1), polar(5.8, u1)]; m.face([L((*v, z1)) for v in q], GRATE, L((c[0], c[1], c[2] + 1))); m.face([L((*v, z1 - 0.04)) for v in q], GRATE, L((c[0], c[1], c[2] - 1))); m.quad(*[L((*v, w)) for v, w in ((q[0], z1 - 0.04), (q[1], z1 - 0.04), (q[1], z1), (q[0], z1))], YELLOW, L((c[0] - e[0], c[1] - e[1], c[2])))
    for r_ in (5.82, OUT): m.beam(L(polar(r_, a0, stairz(a0) - 0.02)), L(polar(r_, a1, stairz(a1) - 0.02)), 0.02, 0.24, GREY)
    if i % 2: m.beam(L(polar(OUT, am, z - 0.1)), L(polar(R, am, z - 1.0)), 0.06, 0.06, GREY); m.beam(L(polar(OUT, am, z - 0.12)), L(polar(R, am, z - 0.12)), 0.06, 0.06, GREY)
    if i > 0: rail_piece(f"orail{i}", polar(OUT + 0.02, a0, stairz(a0) + 0.1), polar(OUT + 0.02, a1, stairz(a1) + 0.1), storey, p.name, posts=1, kick=False)
    if i % 6 == 3: q = polar(R + 0.09, am, z + 2.1); m.box(tuple(v - 0.09 for v in L(q)), tuple(v + 0.09 for v in L(q)), "paint#ffe9c4@0!0.7"); kit.light(polar(R + 0.3, am, z + 2.0), "#ffdca8", 220, 6, "stair")
# The landing at the roof's edge, where the stair arrives.
for i, (a0, a1) in enumerate(((304, 315), (315, 326))):
    q = [polar(5.72, a0), polar(7.15, a0), polar(7.15, a1), polar(5.72, a1)]; xs, ys = [v[0] for v in q], [v[1] for v in q]; p = kit.slab(f"landing{i}", min(xs), min(ys), max(xs), max(ys), TOP, 0.12, "steelDeck", 5, GRATE, GRATE, outline=q, inside=False, supports=wall_at(3, (a0 + a1) / 2)); m = p.mesh((0, 0, 0)); m.beam(polar(7.1, a0, TOP - 0.1), polar(7.1, a1, TOP - 0.1), 0.05, 0.2, GREY); m.beam(polar(6.9, (a0 + a1) / 2, TOP - 0.15), polar(R, (a0 + a1) / 2, TOP - 1.2), 0.07, 0.07, GREY); rail_piece(f"lrail{i}", polar(7.12, a0, TOP), polar(7.12, a1, TOP), 5, p.name, posts=1)
rail_piece("lrail2", polar(5.95, 326, TOP), polar(7.12, 326, TOP), 5, "landing1", posts=1)
# The rail round the roof, open at the landing and at the ladder.
LAD = 335.0
for i in range(N):
    a0, a1 = 15 * i, 15 * (i + 1)
    if i == 20: a0, a1 = 300, 304
    elif i == 21: a0, a1 = 326, 332.6
    elif i == 22: a0, a1 = 337.4, 345
    rail_piece(f"rrail{i}", polar(5.82, a0, roofz(5.82)), polar(5.82, a1, roofz(5.82)), 6, f"roof.{i}.0.0", posts=1 if a1 - a0 < 10 else 2)
for i, (a0, a1) in enumerate([(START + 0 + j * 45, START + 45 + j * 45) for j in range(8)]):  # round the hatch, open where the shaft's stair arrives
    end = (START + (STEPS - 1) * 360 / TURN) % 360
    if min(abs(((a0 + a1) / 2 - end - 22.5 + 180) % 360 - 180), 99) < 23: continue
    rail_piece(f"hrail{i}", polar(1.72, a0, roofz(1.72)), polar(1.72, a1, roofz(1.72)), 6, f"roof.{int((((a0 + a1) / 2) % 360) // 15)}.0.0", posts=1)
# The caged ladder, straight up to its gap in the rail. `foot` and height for the missions stand in NOTES.md.
F = Frame(*polar(R + 0.16, LAD), rad(LAD) + math.pi / 2); LT = roofz(5.85) + 1.05
for k in range(5):
    z0, z1 = [D, *RINGS][k], [D, *RINGS][k + 1] if k < 4 else LT; q = top_of(f"base.{int(LAD // 15)}" if k == 0 else wall_at(k - 1, LAD)); m = q.mesh(); L = q.local; at_ = lambda u, v, z: L((*(lambda p_: (p_[0], p_[1]))((polar(R + 0.16 + v, LAD)[0] - math.sin(rad(LAD)) * u, polar(R + 0.16 + v, LAD)[1] + math.cos(rad(LAD)) * u)), z))
    for u in (-0.22, 0.22): m.beam(at_(u, 0, z0), at_(u, 0, z1), 0.05, 0.02, STEELY, caps=False); m.beam(at_(u, 0, (z0 + z1) / 2), at_(u, -0.16, (z0 + z1) / 2), 0.04, 0.02, STEELY, caps=False)
    n0 = math.ceil((z0 - D) / 0.3)
    for j in range(n0, int((min(z1, roofz(5.85)) - D) / 0.3) + 1):
        if D + 0.3 * j < z1 - 0.001 and j: m.tube(at_(-0.22, 0, D + 0.3 * j), at_(0.22, 0, D + 0.3 * j), 0.012, STEELY, 5, caps=False)
    ring_ = [(0.37 * math.sin(t), 0.33 - 0.42 * math.cos(t)) for t in [rad(v) for v in (38, 80, 120, 160, 200, 240, 280, 322)]]
    for j in range(20):
        z = D + 2.5 + j * 0.95
        if z0 <= z < z1: [m.beam(at_(*v, z), at_(*w, z), 0.012, 0.05, STEELY, caps=False) for v, w in zip(ring_, ring_[1:])]
    if z1 > D + 2.5: [m.beam(at_(*v, max(z0, D + 2.5)), at_(*v, min(z1, LT)), 0.035, 0.012, STEELY, caps=False) for v in ring_[1:-1]]
m = top_of(f"base.{int(LAD // 15)}").mesh(); L = top_of(f"base.{int(LAD // 15)}").local; q = lambda u, v, z: L((polar(R + v, LAD)[0] - math.sin(rad(LAD)) * u, polar(R + v, LAD)[1] + math.cos(rad(LAD)) * u, z)); [m.quad(q(0.3, 0.2, 0.5), q(0.62, 0.62, 0.5), q(0.62, 0.62, 2.6), q(0.3, 0.2, 2.6), "paint#d8a628@0.3", o) for o in ((1, 0, 0), (-1, 0, 0))]  # the plate that closes the lower rungs, forced open
# The level board with its pointer beside the ladder: full at the top, now near the bottom.
q = top_of(wall_at(0, 345.5))
for k in range(4):
    p = top_of(wall_at(k, 345.5)); m = p.mesh(); L = p.local; a = 345.0 + 1.6; t = (-math.sin(rad(a)), math.cos(rad(a))); g = lambda u, z, o=0.05: L((polar(R + o, a)[0] + t[0] * u, polar(R + o, a)[1] + t[1] * u, z)); out = L((p.center[0] + math.cos(rad(a)), p.center[1] + math.sin(rad(a)), p.center[2])); right = L((p.center[0] + t[0], p.center[1] + t[1], p.center[2])); z0, z1 = RINGS[k] + (0.15 if not k else 0), RINGS[k + 1] - (0.3 if k == 3 else 0)
    m.face([g(-0.3, z0), g(0.3, z0), g(0.3, z1), g(-0.3, z1)], "paint#ece9dc@0.25", out)
    for j in range(1, 15):
        z = DECK + j
        if z0 < z < z1: m.face([g(0.05, z - 0.02, 0.055), g(0.28, z - 0.02, 0.055), g(0.28, z + 0.02, 0.055), g(0.05, z + 0.02, 0.055)], IRON, out); m.text(str(j), g(-0.12, z - 0.12, 0.052), 0.26, IRON, right=right, centre=True, fit=0.6)
    if k == 0: m.face([g(-0.34, WATER, 0.09), g(0.32, WATER - 0.16, 0.09), g(0.32, WATER + 0.16, 0.09)], "paint#c2332b@0.2", out); [m.beam(g(u, WATER, 0.07), g(u, z1, 0.07), 0.01, 0.01, IRON) for u in (0.36,)]
# Spray paint beside the stair, half way up.
a = 122.0; p = top_of(wall_at(1, a)); t = (-math.sin(rad(a)), math.cos(rad(a))); right = p.local((p.center[0] + t[0], p.center[1] + t[1], p.center[2]))
for i, (w, c) in enumerate((("DANA", "paint#2f6f8f@0.4"), ("SAID YES", "paint#2f6f8f@0.4"))): small(p.mesh(), w, p.local(polar(R + 0.02, a, stairz(a) + 1.35 - 0.32 * i)), 0.24, c, right, fit=1.3)
# ---- On the roof: aerials, the red lamp, a vent, the lid of the hatch.
def mast(name_, a, r_, high, draw, set_=None): x, y = polar(r_, a); p = kit.panel(name_, "column", "steelColumn", (x, y, roofz(r_) + high / 2), rad(a - 90), 0, (0.12, high, 0.12), 6, supports=f"roof.{int((a % 360) // 15)}.0.0", set=set_); draw(p.mesh((x, y, roofz(r_)))); return p
def cell(m): m.tube((0, 0, 0), (0, 0, 2.4), 0.04, GALV, 7); m.box((-0.15, 0.06, 0.9), (0.15, 0.2, 2.3), "paint#dddcd4@0.2"); m.tube((-0.08, 0.12, 0.9), (0.0, 0.0, 0.4), 0.015, IRON, 4, caps=False)
for i, a in enumerate((67, 187, 247)): mast(f"aerial{i}", a, 5.55, 2.4, cell)
mast("whip", 97, 5.5, 3.6, lambda m: (m.tube((0, 0, 0), (0, 0, 1.2), 0.03, GALV, 6), m.tube((0, 0, 1.2), (0, 0, 3.6), 0.008, IRON, 4)))
m = top_of("pole5").mesh((0, 0, 0), True); m.lathe([(0.1, 0), (0.12, 0.04), (0.1, 0.26), (0, 0.3)], (0, 0, roofz(0) + 0.9), "paint#ff3a2a@0!1.0", 10); kit.light((0, 0, roofz(0) + 1.5), "#ff4030", 160, 14, "warning")
x, y = polar(3.9, 40); p = kit.panel("vent", "parapet", "metalSheet", (x, y, roofz(3.9) + 0.35), 0, 0, (0.6, 0.8, 0.6), 6, supports="roof.2.0.0"); p.mesh((x, y, roofz(3.9))).lathe([(0.25, -0.1), (0.25, 0.4), (0.42, 0.42), (0.36, 0.62), (0, 0.72)], (0, 0, 0), SEAM, 14)
a = START + 180; x, y = polar(1.95, a); p = kit.panel("lid", "parapet", "metalSheet", (*polar(2.05, a), roofz(2.05) + 0.75), rad(a - 90), 0, (2.4, 1.5, 0.08), 6, supports=f"roof.{int((a % 360) // 15)}.0.0"); m = p.mesh(); m.box((-1.2, -0.04, -0.85), (1.2, 0.04, 0.75), SHELL); [m.box((u - 0.04, 0.04, -0.8), (u + 0.04, 0.09, 0.7), SEAM) for u in (-0.8, 0, 0.8)]

# ---- The valve room: the rising main, the fall pipe, their valves, the board with the gauges, a bench.
def wheel(m, c, n, r_=0.26, mat="paint#b33327@0.25"):
    u = (-n[1], n[0], 0) if abs(n[2]) < 0.9 else (1, 0, 0); v = (0, 0, 1) if abs(n[2]) < 0.9 else (0, 1, 0); q = [tuple(c[i] + r_ * (u[i] * math.cos(t * math.pi / 6) + v[i] * math.sin(t * math.pi / 6)) for i in range(3)) for t in range(12)]; [m.beam(a, c_, 0.03, 0.03, mat, caps=False) for a, c_ in zip(q, q[1:] + q[:1])]; [m.beam(q[i], q[i + 6], 0.025, 0.02, mat, caps=False) for i in (0, 3)]; m.tube(c, tuple(c[i] - n[i] * 0.3 for i in range(3)), 0.025, STEELY, 6)
def pipe(name_, a, r_, thick, mat, set_z, label):
    x, y = polar(r_, a); p = kit.panel(name_, "column", "metalDoor", (x, y, (G + DECK - 0.45) / 2), rad(a - 90), 0, (2 * thick, DECK - 0.45 - G, 2 * thick), 0); m = p.mesh((x, y, 0), True); m.tube((0, 0, G), (0, 0, DECK - 0.45), thick, mat, 14, caps=False)
    for z in (G + 0.35, set_z - 0.28, set_z + 0.28, DECK - 0.8): m.lathe([(thick, -0.04), (thick + 0.08, -0.04), (thick + 0.08, 0.04), (thick, 0.04)], (0, 0, z), mat, 14); [m.box((c_[0] - 0.02, c_[1] - 0.02, z - 0.06), (c_[0] + 0.02, c_[1] + 0.02, z + 0.06), STEELY) for c_ in [polar(thick + 0.05, 45 * j) for j in range(8)]]
    m.box((-0.12, -thick - 0.18, set_z - 0.14), (0.12, -thick, set_z + 0.14), mat, "y+"); wheel(m, (0, -thick - 0.42, set_z), (0, -1, 0)); m.box((-0.2, -thick - 0.004, set_z + 0.42), (0.2, -thick + 0.05, set_z + 0.56), "paint#e9e2d0@0.1"); small(m, label, (0, -thick - 0.006, set_z + 0.45), 0.07, IRON, (1, 0, 0), fit=0.4)
pipe("main", 70, 4.55, 0.24, "paint#3f6f9a@0.25", G + 1.15, "RISING MAIN"); pipe("fall", 87, 4.6, 0.24, "paint#3f6f9a@0.25", G + 1.15, "TO CAMPUS"); pipe("over", 118, 4.75, 0.13, "paint#8b8f8a@0.3", G + 1.3, "OVERFLOW")
m = b.on(*polar(3.6, 75), G)
for a_, z in ((70, 0.62), (87, 0.62)): q0, q1 = polar(4.55, a_, z), polar(5.42, a_, z); m.tube(q0, q1, 0.2, "paint#3f6f9a@0.25", 12, caps=False)
p = kit.panel("tie", "parapet", "metalDoor", ((polar(4.5, 70)[0] + polar(4.5, 87)[0]) / 2, (polar(4.5, 70)[1] + polar(4.5, 87)[1]) / 2, G + 0.4), math.atan2(polar(4.5, 87)[1] - polar(4.5, 70)[1], polar(4.5, 87)[0] - polar(4.5, 70)[0]), 0, (1.3, 0.6, 0.4), 0); m = p.mesh(None, True); m.tube((-0.65, 0, 0.0), (0.65, 0, 0.0), 0.17, "paint#3f6f9a@0.25", 12, caps=False); m.box((-0.18, -0.25, -0.2), (0.18, 0.25, 0.25), "paint#3f6f9a@0.25"); wheel(m, (0, 0, 0.62), (0, 0, 1), 0.2)
def on_wall(a, r_=R * math.cos(half) - 0.3): return Frame(*polar(r_, a), rad(a - 90))
F = on_wall(202.5)  # the board: a dial for the level, a chart recorder, switches, the main breaker
p = solid(h, "board", F, 0, -0.16, G, 1.9, 0.3, 2.1, 0, build="metalSheet", draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#6f8a80@0.2", "z- y+"), [m.box((u - 0.006, -d / 2 - 0.004, -t / 2 + 0.1), (u + 0.006, -d / 2, t / 2 - 0.05), "paint#4e635b@0.2", "y+") for u in (-0.32, 0.32)],
    [m.face([(u + q_ * math.cos(-j * math.pi / 10), -d / 2 - o, v + q_ * math.sin(-j * math.pi / 10)) for j in range(20)], c_, (0, -1, 0)) for u, v, q_, o, c_ in ((0, 0.45, 0.26, 0.012, IRON), (0, 0.45, 0.235, 0.016, "paint#efeadb@0.1"), (-0.63, 0.5, 0.13, 0.012, IRON), (-0.63, 0.5, 0.115, 0.016, "paint#efeadb@0.1"), (-0.63, 0.15, 0.13, 0.012, IRON), (-0.63, 0.15, 0.115, 0.016, "paint#efeadb@0.1"))],
    [m.beam((0.18 * math.cos(v), -d / 2 - 0.02, 0.45 + 0.18 * math.sin(v)), (0.22 * math.cos(v), -d / 2 - 0.02, 0.45 + 0.22 * math.sin(v)), 0.01, 0.004, IRON) for v in [rad(225 - 27 * j) for j in range(11)]], m.beam((0, -d / 2 - 0.024, 0.45), (0.19 * math.cos(rad(172)), -d / 2 - 0.024, 0.45 + 0.19 * math.sin(rad(172))), 0.016, 0.004, "paint#c2332b@0.2"), small(m, "LEVEL", (0, -d / 2 - 0.02, 0.27), 0.05, IRON, (1, 0, 0), fit=0.3),
    [(m.box((0.42 + 0.2 * (j % 2), -d / 2 - 0.03, 0.55 - 0.22 * (j // 2)), (0.5 + 0.2 * (j % 2), -d / 2, 0.63 - 0.22 * (j // 2)), ("paint#3fbf5a@0!0.5", "paint#c2332b@0.2", "paint#c2332b@0!0.6", "paint#33383a@0.2")[j % 4], "y+")) for j in range(8)], m.box((-0.25, -d / 2 - 0.05, -0.45), (0.25, -d / 2, 0.0), "paint#5a7067@0.2", "y+"), m.box((0.32 + 0.18, -d / 2 - 0.09, -0.6), (0.32 + 0.26, -d / 2, -0.2), "paint#b33327@0.25", "y+")))
F = on_wall(247.5); f.thing("bench", F, 0, -0.36, 0, 1.5, 0.6, 0.86, lambda m, w, d, t: (m.box((-w / 2, -d / 2, t / 2 - 0.06), (w / 2, d / 2, t / 2), DARKOAK), [m.box((u - 0.03, v - 0.03, -t / 2), (u + 0.03, v + 0.03, t / 2 - 0.06), GREY, "z- z+") for u in (-w / 2 + 0.06, w / 2 - 0.06) for v in (-d / 2 + 0.06, d / 2 - 0.06)], m.box((0.35, -0.1, t / 2), (0.55, 0.1, t / 2 + 0.16), "paint#3f6f9a@0.3"), m.box((0.25, -0.03, t / 2 + 0.16), (0.65, 0.03, t / 2 + 0.2), STEELY), m.box((-0.55, -0.2, t / 2), (-0.15, 0.1, t / 2 + 0.04), "paint#e9e2d0@0.1"), m.beam((-0.05, -0.15, t / 2 + 0.02), (0.22, 0.1, t / 2 + 0.02), 0.04, 0.02, STEELY)))
F = on_wall(247.5); poster(b.on(*F(0, -0.4), G), F, 0.0, 0, G, ("READ THE", "LEVEL"), ("EVERY MORNING", "WRITE IT DOWN"), low=1.35)
F = on_wall(337.5); f.thing("rack", F, 0, -0.27, 0, 1.4, 0.45, 2.0, shelving(77), "metalSheet"); F = on_wall(7.5); poster(b.on(*F(0, -0.4), G), F, 0, 0, G, ("DRY SHAFT",), ("96 STEPS TO THE ROOF", "HOLD THE RAIL"), low=1.3, field=YELLOW, ink=IRON)
for a in (180, 0, 90, 270): x, y = polar(2.9, a); m = b.above(x, y, G); m.box((x - 0.14, y - 0.14, DECK - 0.53), (x + 0.14, y + 0.14, DECK - 0.45), "paint#ffe9c4@0!0.75", "z+"); kit.light((x, y, DECK - 0.7), "#ffe2b5", 420, 6, "tank0")
# ---- The ground: a ring of concrete round the foot, a pad where doors and stairs are, a path to the road, a ditch for the overflow.
cuts = [cut_ring(kit, [polar(R + 0.1, 15 * i) for i in range(24)], G - 0.55)]
def sector(name_, a0, a1, r0, r1, z, over): q = [polar(r0, a0), polar(r1, a0), polar(r1, (a0 + a1) / 2), polar(r1, a1), polar(r0, a1), polar(r0, (a0 + a1) / 2)]; q = [polar(r0, a0), polar(r1, a0), polar(r1, a1), polar(r0, a1)]; level_slab(h, name_, q, z, over, land, 0.35); cuts.append(cut_ring(kit, q, z - 0.3))
for i, a in enumerate(range(262, 360, 14)): sector(f"pad{i}", a, a + 14, R - 0.02, 8.1, D, PAVE if i % 2 else "concrete#bcb19c@0.45")
for i, a in enumerate(range(0, 262, 15)): a1 = min(a + 15, 262); q = [polar(R - 0.02, a), polar(6.1, a), polar(6.1, a1), polar(R - 0.02, a1)]; p = kit.panel(f"kerb{i}", "floor", "concrete", (*polar(5.93, (a + a1) / 2), 0.0), rad((a + a1) / 2 - 90), 0, (2 * 6.1 * math.sin(rad((a1 - a) / 2)), 0.34, 0.6), 0); m = p.mesh((0, 0, 0)); L = lambda r_, v, z: P_(rad(v - (a + a1) / 2), r_, z); m.face([L(R - 0.02, a, 0.3), L(6.1, a, 0.3), L(6.1, a1, 0.3), L(R - 0.02, a1, 0.3)], BASE, (0, 0, 1)); m.face([L(6.1, a, -0.8), L(6.1, a1, -0.8), L(6.1, a1, 0.3), L(6.1, a, 0.3)], BASE, (0, 1, 0))
q = [polar(5.7, 149), polar(7.2, 151), polar(7.2, 164), polar(5.7, 166)]; level_slab(h, "back", q, D, PAVE, land, 0.35); way_down(s, land, polar(7.15, 157.5), polar(1, 157.5), 1.6, D, always="steps", over=PAVE, cheeks=STONE)
footpath(s, land, [polar(8.0, 353), (14.6, 0.4), (22.6, 1.2)], 1.8, (PAVE, "concrete#bcb19c@0.45"), cuts=cuts, ends={polar(8.0, 353): D})
x, y = polar(6.75, 118); g = land(x, y); 
s.block(x - 0.45, y - 0.45, x + 0.45, y + 0.45, g, g + 0.3, CONC, draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2 - 0.3), (w / 2, d / 2, t / 2), CONC, "z- z+"), m.box((-w / 2, -d / 2, t / 2 - 0.01), (w / 2, d / 2, t / 2), IRON, "z-"), [m.box((-w / 2 + 0.05 + j * 0.1, -d / 2 + 0.05, t / 2), (-w / 2 + 0.08 + j * 0.1, d / 2 - 0.05, t / 2 + 0.02), GALV) for j in range(9)]))
m = top_of("base.7").mesh(); L = top_of("base.7").local; m.tube(L(polar(R - 0.05, 117, 1.2)), L(polar(R + 0.35, 117, 1.2)), 0.13, "paint#8b8f8a@0.3", 12, caps=False); m.tube(L(polar(R + 0.35, 117, 1.33)), L(polar(R + 0.45, 117.4, 0.05)), 0.13, "paint#8b8f8a@0.3", 12)
s.totem(9.4, -2.4, land(9.4, -2.4), math.pi / 2, "WATER TANK", ("STANDPIPE OF JACKSON", "NO ENTRY  NO DIVING"))
for a, r_ in ((300, 9.0), (8, 9.6), (165, 10.2)): x, y = polar(r_, a); s.lamp(x, y, land(x, y))
s.bollard(*polar(8.6, 338), land(*polar(8.6, 338))); s.bollard(*polar(8.6, 318), land(*polar(8.6, 318)))

# ---- The army holds it: a lookout and a beacon. Set `occupied`.
hold = "occupied"; rs = lambda a: f"roof.{int((a % 360) // 15)}.0.0"
x, y = polar(4.0, 150); z = roofz(4.0); p = kit.panel("occ.beacon", "column", "steelColumn", (x, y, z + 0.8), 0, 0, (0.9, 1.6, 0.9), 6, set=hold, supports=rs(150)); m = p.mesh((x, y, z))
[m.beam((0.55 * math.cos(t), 0.55 * math.sin(t), -0.05), (0.3 * math.cos(t), 0.3 * math.sin(t), 0.95), 0.05, 0.05, IRON) for t in (0.5, 2.6, 4.7)]
for t in range(10): c0, c1 = math.cos(t * math.pi / 5), math.sin(t * math.pi / 5); m.beam((0.3 * c0, 0.3 * c1, 0.9), (0.5 * c0, 0.5 * c1, 1.55), 0.03, 0.03, IRON)
m.lathe([(0.0, 0.9), (0.31, 0.9), (0.33, 0.95)], (0, 0, 0), IRON, 10); [m.beam((0.5 * math.cos(t * math.pi / 5), 0.5 * math.sin(t * math.pi / 5), 1.5), (0.5 * math.cos((t + 1) * math.pi / 5), 0.5 * math.sin((t + 1) * math.pi / 5), 1.5), 0.03, 0.04, IRON) for t in range(10)]; r = random.Random(9)
for t in range(7): m.tube((0.25 * math.cos(t), 0.25 * math.sin(t), 0.98), (0.2 * math.cos(t + 2.4), 0.2 * math.sin(t + 2.4), 1.5), 0.05, "charred#3a2a20@0.4", 6)
for t in range(14): a, w, l = t * 2.4, r.uniform(0.08, 0.16), r.uniform(0.7, 1.5); c0, c1 = 0.24 * math.cos(a) * (t % 3) / 2, 0.24 * math.sin(a) * (t % 3) / 2; [m.face([(c0 - w * math.sin(a), c1 + w * math.cos(a), 1.3), (c0 + w * math.sin(a), c1 - w * math.cos(a), 1.3), (c0 * 0.3, c1 * 0.3, 1.3 + l)], ("paint#ff8a2a@0!1.3", "paint#ffc04a@0!1.5", "paint#ffe08a@0!1.6")[t % 3], (math.cos(a) * o, math.sin(a) * o, 0.1)) for o in (1, -1)]
kit.light((x, y, z + 2.3), "#ff9a3c", 5200, 34, hold)
def logs(m, w, d, t): [m.tube((-w / 2, -d / 2 + 0.1 + 0.19 * i + 0.095 * (j % 2), -t / 2 + 0.1 + 0.165 * j), (w / 2, -d / 2 + 0.1 + 0.19 * i + 0.095 * (j % 2), -t / 2 + 0.1 + 0.165 * j), 0.092, ("planks#6b4a30@0.4", "planks#7d5a3a@0.4")[(i + j) % 2], 7) for j in range(4) for i in range(4 - (j % 2))]
solid(h, "occ.logs", Frame(*polar(4.2, 118), rad(28)), 0, 0, roofz(4.2) - 0.04, 1.1, 0.8, 0.72, 6, build="woodPost", set_=hold, draw=logs, supports=rs(118))
for i, a in enumerate((20, 80, 215, 262)): x, y = polar(5.2, a); p = bags(h, x, y, roofz(5.2) - 0.05, 6, rad(a + 90), 1.9, 4); p.props["supports"] = rs(a)
posts = []
F = Frame(*polar(3.9, 285), rad(285 - 90)); base_ = roofz(3.9)  # the watch: a canvas roof on four poles, a cot, a glass on a tripod
for j, (u, v, t) in enumerate(((-1.1, -0.85, 2.05), (1.1, -0.85, 2.05), (-1.1, 0.85, 2.3), (1.1, 0.85, 2.3))): x, y = F(u, v); q = kit.panel(f"occ.watch{j}", "column", "woodPost", (x, y, base_ + t / 2 - 0.1), 0, 0, (0.08, t, 0.08), 6, set=hold, supports=rs(285)); posts.append(q.name); q.mesh((x, y, base_)).tube((0, 0, -0.2), (0, 0, t - 0.1), 0.035, "lumber#7b6340@0.3", 6)
c = [(*F(u, v), base_ + z_) for u, v, z_ in ((-1.35, -1.1, 1.88), (1.35, -1.1, 1.88), (1.35, 1.1, 2.24), (-1.35, 1.1, 2.24))]; q = kit.slope("occ.canvas", c, "trussMetal", 7, CANVAS, under=CANVAS, step=(3, 3), thickness=0.05, back=CANVAS)
for p in kit.panels:
    if p.name.startswith("occ.canvas"): p.props.update(set=hold, supports=",".join(posts), surface="cloth", health=60)
cot(h, "occ.cot", F, 0.0, -0.35, base_ - 0.02, 6, seed=4, supports=rs(285))
x, y = polar(5.05, 345); p = kit.panel("occ.glass", "rail", "railing", (x, y, roofz(5.05) + 0.65), rad(345 - 90), 0, (0.4, 1.3, 0.4), 6, set=hold, supports=rs(345)); m = p.mesh((x, y, roofz(5.05))); [m.beam((0.35 * math.cos(t), 0.35 * math.sin(t), -0.05), (0, 0, 1.15), 0.03, 0.03, "lumber#7b6340@0.3") for t in (0.5, 2.6, 4.7)]; m.tube((0, -0.3, 1.2), (0, 0.35, 1.26), 0.04, "steel#b89d5b@0.3", 10); m.tube((0, 0.35, 1.26), (0, 0.6, 1.283), 0.055, "steel#b89d5b@0.3", 10)
standard(kit, s, polar(5.3, 135, roofz(5.3)), 4.0, hold, support=rs(135))
hang(kit, "occ.banner", polar(R + 0.2, 112.5, 18.3), 2.3, 6.4, rad(112.5 - 90), wall_at(3, 112.5), 4, seed=5); hang(kit, "occ.banner2", polar(R + 0.2, 37.5, 18.3), 2.0, 6.0, rad(37.5 - 90), wall_at(3, 37.5), 4, seed=8)
x, y = polar(8.9, 285); bags(h, x, y, land(x, y), 0, rad(285 - 90), 2.6, 4); crates(h, "occ.c0", on_wall(127.5 + 50), 0, -0.5, G, 0, 4, seed=2); radio(h, "occ.radio", Frame(*polar(4.6, 270), rad(180)), 0, 0, G, 0)

ladder = polar(R + 0.16 + 0.32, LAD, D); print("ladder foot", kit.world(ladder), "height", round(roofz(5.85) - D, 2))
save_info(kit, cuts=cuts, clear=[[[round(v, 2) for v in polar(9.4, 15 * i)] for i in range(24)], [[7.5, -2.6], [22.6, -0.2], [22.6, 2.6], [7.5, 1.2]]])
for g_, n_, p, note in (("Outside", "Foot of the winding stair", polar(7.3, 336, D), "east side, on the pad"), ("Outside", "Ladder", polar(6.9, 333, D), "caged, needs a ladder declared by the mission"), ("Outside", "Front door", polar(6.9, 292.5, D), ""), ("Outside", "Back door", polar(6.5, 157.5, D), "steps down to the yard of the pumps"), ("Ground floor", "Valve room", polar(3.0, 270, G), "eight legs carry the tank"), ("Ground floor", "Gauges", polar(3.9, 202.5, G), ""), ("Ground floor", "Foot of the dry shaft", polar(2.1, START - 22, G), "96 steps"),
    ("Outside, stair", "Half way, north-west", polar(MID, 142, stairz(142)), "no cover but the shell"), ("Outside, roof", "Landing", polar(6.4, 315, TOP), "stair and ladder arrive here"), ("Outside, roof", "Lookout", polar(5.0, 0, roofz(5.0)), "sees the whole campus"), ("Outside, roof", "Hatch", polar(2.3, (START + (STEPS - 1) * 360 / TURN + 22.5) % 360, roofz(2.3)), "the dry shaft arrives here"), ("Outside, roof", "Beacon", polar(3.1, 150, roofz(3.1)), "with `occupied`")): kit.place(g_, n_, p, note)
def far(m):
    m.lathe([(R, -0.6), (R, TOP), (5.95, TOP), (0, 19.87)], (0, 0, 0), SHELL, 24)
    for z in (11.4, 13.55): m.lathe([(R + 0.05, z), (R + 0.05, z + 0.3)], (0, 0, 0), BAND, 24)
    for i in range(0, SEGS, 2): a0, a1 = A0 + da * i, A0 + da * (i + 2); [m.quad(polar(OUT, a0, stairz(a0) - 0.15), polar(OUT, a1, stairz(a1) - 0.15), polar(OUT, a1, stairz(a1) + 0.9), polar(OUT, a0, stairz(a0) + 0.9), GREY, (*polar(o, (a0 + a1) / 2), 0)) for o in (1, -1)]
kit.far.append(far); kit.write()
