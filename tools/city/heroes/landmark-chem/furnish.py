# The other rooms: research above, the lobby and its commons, the lecture hall, the street level, the dock; then the army. Runs after dress.py.
from heraldry import banner  # noqa: E402
SEAT, CUSH = "paint#3b5f73@0.1", "canvas#8a4b32@0.15"


def ledge(m, G, u0, v0, u1, v1, z0, z1, mat, skip="z-"): G.box(m, (u0, v0, z0), (u1, v1, z1), mat, skip)
def desk(F, u, v, k, turn=0.0, seed=0, screen_=True, top="planks#a58560@0.1"):
    """A desk somebody left yesterday. The sitter is on its -v side."""
    G = lab.Frame(*F(u, v), F.angle + turn); z = LV[k]; m = b.on(*G(0, 0), z); r_ = random.Random(seed * 7 + k); G.box(m, (-0.75, -0.37, z + 0.7), (0.75, 0.37, z + 0.74), top); G.box(m, (0.32, -0.34, z), (0.72, 0.34, z + 0.7), "paint#6d7375@0.1", "z- z+"); G.box(m, (-0.72, 0.3, z), (-0.68, 0.34, z + 0.7), "paint#6d7375@0.1", "z- z+"); G.box(m, (-0.72, -0.34, z), (-0.68, -0.3, z + 0.7), "paint#6d7375@0.1", "z- z+")
    if screen_: monitor(G, m, -0.1, 0.12, z + 0.74, 0.0); m.face([G(-0.3, -0.24, z + 0.745), G(0.12, -0.24, z + 0.745), G(0.12, -0.1, z + 0.75), G(-0.3, -0.1, z + 0.75)], "paint#26282a@0.1", (0, 0, 1))
    for i in range(r_.randint(1, 3)): x = r_.uniform(0.2, 0.55); y = r_.uniform(-0.2, 0.15); G.box(m, (x - 0.1, y - 0.14, z + 0.74 + i * 0.03), (x + 0.1, y + 0.14, z + 0.77 + i * 0.03), r_.choice((PAPER, "canvas#7a2b2b@0.1", "canvas#33506a@0.1", "paint#c9b98a@0.1")), "z-")
    m.lathe([(0.04, 0), (0.045, 0.1)], G(-0.55, -0.1, z + 0.74), r_.choice(("paint#501214@0.1", "paint#e8e4d8@0.1", "paint#3d6f8f@0.1")), 5); chair(G, m, r_.uniform(-0.15, 0.15), -0.75, z, math.pi + r_.uniform(-0.5, 0.5), "paint#2b2d30@0.1", "canvas#2b2d30@0.1")
def bookshelf(F, name, u, v, k, turn=0.0, w=1.2, seed=0, high=2.0):
    G = lab.Frame(*F(u, v), F.angle + turn); p = kit.panel(name, "parapet", "woodFloor", (*G(0, 0), LV[k] + high / 2), G.angle, 0, (w, high, 0.34), k); m = p.mesh((*G(0, 0), LV[k]), True); r_ = random.Random(seed + k); C_ = "planks#8a6a49@0.1"; m.box((-w / 2, 0.14, 0), (w / 2, 0.17, high), C_, "z-"); [m.box((s_ * w / 2 - 0.015, -0.17, 0), (s_ * w / 2 + 0.015, 0.17, high), C_, "z-") for s_ in (-1, 1)]
    for i in range(6):
        zz = 0.06 + i * 0.37; m.box((-w / 2, -0.17, zz), (w / 2, 0.14, zz + 0.025), C_, "x- x+ y+"); x = -w / 2 + 0.05
        if i == 5: break
        while x < w / 2 - 0.08:
            g_ = r_.uniform(0.07, 0.17); t_ = r_.uniform(0.2, 0.31)
            if r_.random() < 0.75: m.box((x, -0.12, zz + 0.025), (x + g_, 0.12, zz + t_), r_.choice(("canvas#7a2b2b@0.1", "canvas#33506a@0.1", "canvas#4f6a4a@0.1", "paint#d9d4c4@0.1", "canvas#8a7340@0.1", "paint#26282a@0.1")), "z- y+ x- x+")
            x += g_ + 0.006
def sofa(F, u, v, k, turn=0.0, w=1.9, cloth=CUSH):
    G = lab.Frame(*F(u, v), F.angle + turn); p = kit.panel(f"sofa.{k}.{u:.0f}.{v:.0f}", "parapet", "woodPost", (*G(0, 0), LV[k] + 0.42), G.angle, 0, (w, 0.84, 0.85), k); m = p.mesh(None, True); m.box((-w / 2, -0.42, -0.3), (w / 2, 0.42, 0.0), cloth); m.box((-w / 2, 0.2, 0.0), (w / 2, 0.42, 0.42), cloth, "z-"); [m.box((s_ * w / 2 - 0.08 * s_, -0.42, 0.0), (s_ * w / 2, 0.2, 0.18), cloth, "z-") for s_ in (-1, 1)]; [m.box((x - 0.03, -0.36, -0.42), (x + 0.03, 0.36, -0.3), "paint#3b3e41@0.1", "z- z+") for x in (-w / 2 + 0.15, w / 2 - 0.15)]
def plant(F, u, v, k, high=1.5):
    p = kit.panel(f"plant.{k}.{u:.0f}.{v:.0f}", "parapet", "woodPost", (*F(u, v), LV[k] + 0.6), 0, 0, (0.46, 1.2, 0.46), k); m = p.mesh((*F(u, v), LV[k]), True); m.lathe([(0.17, 0), (0.24, 0.45), (0.2, 0.42)], (0, 0, 0), "paint#d6cfbf@0.15", 9)
    for i in range(13): a, e = i * 2.4, 0.5 + (i * 5 % 7) * 0.13; t_ = (0.5 * math.cos(a) * math.cos(e), 0.5 * math.sin(a) * math.cos(e), 0.45 + (high - 0.45) * math.sin(e)); w_ = (-0.06 * math.sin(a), 0.06 * math.cos(a)); [m.face([(-w_[0], -w_[1], 0.4), (w_[0], w_[1], 0.4), t_], "canvas#4c6040@0.1", (o * math.cos(a), o * math.sin(a), 0.2)) for o in (1, -1)]
def lockers(F, name, u0, u1, v, k, out, color, high=1.8):
    """Tall lockers along a wall: doors with vents, one left open."""
    w = u1 - u0; n = max(2, round(w / 0.38)); G = lab.Frame(*F((u0 + u1) / 2, v + 0.22 * out), F.angle + (math.pi if out > 0 else 0.0)); p = kit.panel(name, "parapet", "metalSheet", (*G(0, 0), LV[k] + high / 2), G.angle, 0, (w, high, 0.44), k); m = p.mesh((*G(0, 0), LV[k]), True); m.box((-w / 2, -0.22, 0), (w / 2, 0.22, high), color, "z- y+")
    for i in range(n):
        x = -w / 2 + w * (i + 0.5) / n; h_ = w / n / 2; m.upright([(x + h_ - 0.012, 0.04), (x + h_, 0.04), (x + h_, high - 0.03), (x + h_ - 0.012, high - 0.03)], -0.223, "paint#23262a@0.1", -1); m.box((x + h_ - 0.09, -0.235, 0.95), (x + h_ - 0.05, -0.22, 1.08), SS, "y+")
        for zz in (1.55, 1.62): m.upright([(x - h_ * 0.5, zz), (x + h_ * 0.4, zz), (x + h_ * 0.4, zz + 0.03), (x - h_ * 0.5, zz + 0.03)], -0.223, "paint#23262a@0.1", -1)
def notice(F, u, v, k, out, w=2.2, seed=0):
    m = on(F, u, v + 0.5 * out, k); z = LV[k]; q = lambda a, c, lo, hi, d, mat: m.face([F(a, v + d * out, lo), F(c, v + d * out, lo), F(c, v + d * out, hi), F(a, v + d * out, hi)], mat, F.way(0, out)); q(u - w / 2, u + w / 2, z + 0.95, z + 2.05, 0.02, "canvas#a07c4f@0.2")
    for i in range(int(w / 0.36)): a = u - w / 2 + 0.1 + i * 0.36; c = z + 1.05 + ((i + seed) * 5 % 3) * 0.2; q(a, a + 0.25, c, c + 0.34, 0.026 + (i % 2) * 0.004, ("paint#e9e6da@0.05", "paint#d4c04a@0.05", "paint#7fa7bd@0.05", "paint#501214@0.05", "paint#e9e6da@0.05")[(i + seed) % 5])
def placard(F, u, v, k, out, title, rows=(), w=0.9, hh=1.25, low=1.0, field="paint#e6dfcc@0.1", ink=INK, art=0):
    """A conference poster: a title, a figure, blocks of text."""
    m = on(F, u, v + 0.5 * out, k); z = LV[k] + low; q = lambda a, c, lo, hi, d, mat: m.face([F(u + a, v + d * out, z + lo), F(u + c, v + d * out, z + lo), F(u + c, v + d * out, z + hi), F(u + a, v + d * out, z + hi)], mat, F.way(0, out)); q(-w / 2, w / 2, 0, hh, 0.012, field); q(-w / 2, w / 2, hh - 0.24, hh, 0.015, ink); m.text(title, F(u, v + 0.012 * out, z + hh - 0.17), 0.1, PAPER, 0.008, right=F.way(-out, 0), fit=w)
    for i in range(5): q(-w / 2 + 0.06, -0.04 - (i % 3) * 0.05, 0.12 + i * 0.06, 0.14 + i * 0.06, 0.015, "paint#8a867a@0.05"); q(0.04, w / 2 - 0.06 - (i % 2) * 0.08, 0.52 + i * 0.06, 0.54 + i * 0.06, 0.015, "paint#8a867a@0.05")
    if art == 0: [q(0.04 + i * 0.07, 0.09 + i * 0.07, 0.1, 0.16 + (i * 5 % 4) * 0.08, 0.015, ("paint#5f8fb8@0.05", "paint#c9584a@0.05")[i % 2]) for i in range(5)]
    else:
        c = (-w / 4, hh * 0.58)
        for i in range(6): a0, a1 = i * math.pi / 3, (i + 1) * math.pi / 3; m.face([F(u + c[0] + r_ * math.cos(a), v + 0.015 * out, z + c[1] + r_ * math.sin(a)) for r_, a in ((0.13, a0), (0.16, a0), (0.16, a1), (0.13, a1))], ink, F.way(0, out))
    for i in range(len(rows)): q(-w / 2 + 0.08, w / 2 - 0.2, hh - 0.34 - i * 0.08, hh - 0.31 - i * 0.08, 0.015, ink)
def fire_(F, u, v, k, out): m = on(F, u, v + 0.3 * out, k); m.lathe([(0.075, 0.6), (0.075, 1.0), (0.03, 1.08), (0.03, 1.16)], F(u, v + 0.12 * out, LV[k]), "paint#b3201c@0.1", 8); m.face([F(u - 0.1, v + 0.012 * out, LV[k] + 1.5), F(u + 0.1, v + 0.012 * out, LV[k] + 1.5), F(u + 0.1, v + 0.012 * out, LV[k] + 1.72), F(u - 0.1, v + 0.012 * out, LV[k] + 1.72)], "paint#b3201c@0.05", F.way(0, out))
def binpair(F, u, v, k, out): m = on(F, u, v + 0.3 * out, k); [F.box(m, (u + i * 0.5 - 0.22, min(v + 0.03 * out, v + 0.43 * out), LV[k]), (u + i * 0.5 + 0.22, max(v + 0.03 * out, v + 0.43 * out), LV[k] + 0.9), c_, "z-") for i, c_ in enumerate(("paint#3f4245@0.2", "paint#2f5f86@0.2"))]
def seatrow(F, m, u0, u1, v, z, step=0.55, turn=0.0, color=SEAT):
    """Fixed seats along u; they look toward +v."""
    n = max(1, int((u1 - u0) / step))
    for i in range(n): u = u0 + (u1 - u0) * (i + 0.5) / n; F.box(m, (u - 0.22, v - 0.2, z + 0.4), (u + 0.22, v + 0.2, z + 0.45), color); m.face([F(u - 0.22, v - 0.22, z + 0.45), F(u + 0.22, v - 0.22, z + 0.45), F(u + 0.22, v - 0.3, z + 0.9), F(u - 0.22, v - 0.3, z + 0.9)], color, F.way(0, 1)); m.face([F(u - 0.22, v - 0.23, z + 0.45), F(u + 0.22, v - 0.23, z + 0.45), F(u + 0.22, v - 0.31, z + 0.9), F(u - 0.22, v - 0.31, z + 0.9)], "planks#8b6944@0.08", F.way(0, -1)); F.box(m, (u - 0.03, v - 0.05, z), (u + 0.03, v + 0.05, z + 0.4), "paint#3b3e41@0.1", "z- z+")


# ---- Research on the top level: lighter rooms, deep green walls, fewer benches with more on them, desks at the windows.
teaching("r1", E, 14.3, 0.62, 25.3, 8.8, 4, [(18.2, 1.5, 7.3), (21.6, 1.5, 7.3)], (4.4, 6.2), (2.2, 4.0), "", 81)
teaching("r2", E, 0.5, 11.8, 14.1, 20.5, 4, [(4.6, 13.2, 18.6), (8.6, 13.2, 18.6)], (13.4, 15.2, 17.0), (12.9, 18.9), "", 85)
teaching("r3", E, 16.7, 11.8, 30.4, 20.5, 4, [(21.0, 13.2, 18.8), (25.4, 13.2, 18.8)], (15.9, 18.0), (13.0, 14.8), "", 89)
shower(E, 21.4, 8.8, 4, 0.0); shower(E, 24.0, 11.82, 4, math.pi); shower(E, 4.6, 11.82, 4, math.pi)
for i, u in enumerate((26.8, 29.0)): desk(E, u, 1.3, 4, math.pi, 3 + i)
bookshelf(E, "pi.books", 26.2, 8.55, 4, 0, 1.2, 5); bookshelf(E, "pi.books2", 30.1, 5.0, 4, -q90, 1.4, 6); table_m = on(E, 28, 5.6, 4); tables(E, table_m, 27.8, 5.6, LV[4], 1.6, 0.8); [chair(E, table_m, 27.8 + x, 5.6 + y, LV[4], t) for x, y, t in ((-0.4, -0.75, math.pi), (0.4, -0.75, math.pi), (0.0, 0.75, 0))]; bulbs(E, 26.0, 30.0, 4.4, 4, "level4", 900, 8)
# The lounge under the big table of elements: samples behind little doors, a tea kettle on a hot plate.
m = on(E, 7, 8, 4); periodic(m, lambda u, z, o: E(7.35 - u, 8.82 - o, LV[4] + 0.85 + z) if False else E(7.35 + u, 8.82 - o, LV[4] + 0.75 + z), 4.4, E.way(0, -1), letters=False)
for i, (u, v, t) in enumerate(((3.0, 1.6, math.pi), (6.2, 1.6, math.pi), (11.6, 4.0, -q90), (9.6, 1.6, math.pi))): sofa(E, u, v, 4, t, cloth=("canvas#5b6468@0.1", CUSH)[i % 2])
round_table(E, on(E, 6.2, 5.4, 4), 6.2, 5.4, LV[4], 0.75, "planks#a5835c@0.1", 5); round_table(E, on(E, 2.8, 5.2, 4), 2.8, 5.2, LV[4], 0.6, "planks#a5835c@0.1", 4); plant(E, 13.4, 1.4, 4); plant(E, 1.2, 1.2, 4)
def pantry(m, w, d, t): m.lathe([(0.1, 0), (0.12, 0.14), (0.05, 0.22)], (-0.7, 0, t + 0.05), "steel#b9bcbd@0.1", 10); m.box((-0.85, -0.15, t), (-0.55, 0.15, t + 0.05), "paint#e5e3da@0.1", "z-"); [flask(lab.Frame(), m, 0.1 + i * 0.16, 0.05, t, 0.06, "paint#7a4a22@0.05") for i in range(4)]
wallbench(E, "tea", 13.35, 3.0, 14.05, 5.8, 4, -q90, seed=91, stuff_=pantry); bulbs(E, 1.4, 12.8, 3.0, 4, "level4", 1100, 10); bulbs(E, 1.4, 12.8, 6.6, 4, "level4", 1100, 10)
# Instruments behind: a row of cream cabinets with a green eye, a laser table under curtains; students' desks along the windows.
for i in range(4): u = 19.0 + i * 2.6; p = kit.panel(f"spec.{i}", "parapet", "metalSheet", (*E(u, 22.2), LV[4] + 0.75), E.angle, 0, (1.7, 1.5, 0.95), 4); m = p.mesh(None, True); m.box((-0.85, -0.47, -0.75), (0.85, 0.47, 0.35), ("paint#d9dad4@0.1", "paint#c5cdd0@0.1")[i % 2], "z-"); m.box((-0.5, -0.3, 0.35), (0.6, 0.4, 0.75), "paint#4d565b@0.1", "z-"); m.box((-0.8, -0.48, 0.0), (-0.5, -0.47, 0.2), "paint#6fd08a@0!0.6", "y+"); m.tube((0.7, 0.1, 0.35), (0.7, 0.1, 1.6), 0.05, "steel#b9bcbd@0.1", 7)
p = kit.panel("laser", "parapet", "steelColumn", (*E(23.4, 25.0), LV[4] + 0.45), E.angle, 0, (3.4, 0.9, 1.4), 4); m = p.mesh((*E(23.4, 25.0), LV[4]), True); m.box((-1.7, -0.7, 0.62), (1.7, 0.7, 0.9), "paint#1e2022@0.1"); [m.box((x - 0.12, y - 0.12, 0), (x + 0.12, y + 0.12, 0.62), "paint#3b3e41@0.1", "z- z+") for x in (-1.4, 1.4) for y in (-0.5, 0.5)]; [m.box((-1.4 + i * 0.4, -0.4 + (i * 3 % 5) * 0.17, 0.9), (-1.34 + i * 0.4, -0.34 + (i * 3 % 5) * 0.17, 1.06), SS, "z-") for i in range(8)]; m.box((-1.5, 0.35, 0.9), (-0.5, 0.6, 1.15), "paint#d9dad4@0.1", "z-"); m.box((-0.5, 0.47, 1.0), (1.4, 0.475, 1.005), "paint#5fff7a@0!1.0")
for u0, u1, v in ((18.4, 26.0, 23.4), (18.4, 26.0, 26.4)): bulbs(E, u0, u1, v, 4, "level4", 1100, 9)
for i in range(5): desk(E, 1.35, 22.3 + i * 1.75, 4, q90 if False else -q90 + math.pi, 11 + i)
for i in range(3): desk(E, 6.6 + (i % 2) * 0.02, 23.0 + i * 2.2, 4, math.pi * (i % 2), 21 + i); desk(E, 10.4, 23.4 + i * 2.2, 4, math.pi * ((i + 1) % 2), 31 + i)
for v in (23.0, 27.5): bulbs(E, 2.0, 12.6, v, 4, "level4", 1100, 9.5)
for i, (x0, x1) in enumerate(((-22.2, -15.7), (-8.9, -2.5))): wallbench(O, f"cold.{i}", x0 + 0.1, 11.0, x0 + 0.75, 15.4, 4, q90, seed=93 + i); island(O, f"cold.i{i}", x0 + 2.0, 13.0, x1 - 0.8, 14.3, 4, 95 + i, shelf_=i == 0); bulbs(O, x0 + 0.6, x1 - 0.6, 12.6, 4, "level4", 1100, 9)
for x0, x1, s_ in ((-15.5, -9.1, 41), (-2.3, 4.1, 45), (4.3, 9.8, 49)):
    for i in range(2): desk(O, x0 + 1.5 + i * (x1 - x0 - 3.0), 14.9, 4, 0, s_ + i)
    bookshelf(O, f"of.{s_}", x0 + 0.3, 12.0, 4, q90, 1.6, s_); bulbs(O, x0 + 0.8, x1 - 0.8, 12.8, 4, "level4", 900, 8)
for i, x in enumerate((-20.6, -17.6)): desk(O, x, 1.3, 4, math.pi, 51 + i)
for i, x in enumerate((-10.6, -7.6)): desk(O, x, 1.3, 4, math.pi, 55 + i)
bookshelf(O, "of.s", -21.9, 4.4, 4, q90, 1.6, 57); bulbs(O, -21.6, -16.8, 3.2, 4, "level4", 900, 8); bulbs(O, -12.2, -6.6, 3.2, 4, "level4", 900, 8); round_table(O, on(O, -0.6, 3.4, 4), -0.6, 3.4, LV[4], 0.8, seats=5); bulbs(O, -4.8, 4.0, 3.4, 4, "level4", 900, 9)
for i, y in enumerate((11.0, 13.4)): desk(O, 5.6 + i * 2.2, 14.8, 3, 0, 61 + i)
wallbench(O, "scope", 4.35, 10.2, 5.0, 13.8, 3, q90, uppers=False, seed=99); bulbs(O, 5.0, 9.4, 12.6, 3, "level3", 900, 8)

# ---- The lobby: a cafe under a hanging molecule, sofas, a tree of flasks for the winter break.
def cafe(m, w, d, t):
    m.box((-w / 2 + 0.2, -0.1, t), (-w / 2 + 1.0, 0.25, t + 0.46), "steel#c3c6c7@0.05", "z-"); [m.box((-w / 2 + 0.3 + i * 0.2, -0.17, t + 0.2), (-w / 2 + 0.36 + i * 0.2, -0.1, t + 0.26), "paint#17181a@0.1") for i in range(3)]; m.box((0.1, -0.25, t), (1.2, 0.2, t + 0.38), "paint#aebdbb@0.03", "z-"); [m.lathe([(0.05, 0), (0.05, 0.02), (0.03, 0.05), (0, 0.06)], (0.25 + (i % 5) * 0.2, -0.265 + 0.1 * (i // 5), t + 0.38), "paint#a8743c@0.1", 6) for i in range(8)]
    for i in range(9): m.lathe([(0.035, 0), (0.045, 0.11)], (-0.55 + (i % 5) * 0.1, 0.05 + (i // 5) * 0.12, t), "paint#e8e4d8@0.05", 6)
workbench(h, "cafe", E, 24.6, 7.9, 28.6, 8.6, B_, 2, top="granite#cfc8b8@0.05", h=1.08, body="planks#7d5b3b@0.1", stuff=cafe); wallbench(E, "cafe.b", 24.8, 9.36, 28.0, 9.95, 2, 0.0, seed=71, top="planks#7d5b3b@0.1")
m = on(E, 28, 9.4, 2); m.text("THE CATALYST", E(26.4, 9.93, B_ + 2.75), 0.24, "paint#c9a24a@0.05", 0.03, right=E.way(1, 0), fit=3.4)
for u, v in ((20.6, 6.3), (23.2, 6.2), (26.4, 6.1), (29.2, 6.6)): round_table(E, on(E, u, v, 2), u, v, B_, 0.42, "paint#2f3133@0.1", 3)
sofa(E, 9.5, 5.5, 2, math.pi); sofa(E, 5.5, 6.0, 2, math.pi); sofa(E, 2.6, 6.0, 2, math.pi); plant(E, 7.6, 5.4, 2); plant(E, 10.9, 9.5, 2); plant(E, 29.9, 5.3, 2); plant(E, 14.6, 9.5, 2)
ceil = min((p for p in kit.panels if p.name.startswith("f3e.")), key=lambda p: math.dist(p.center[:2], E(16.4, 7.2))); m = ceil.mesh((*E(16.4, 7.2), 0), False, "molecule"); MZ = C_ - 1.35
AT = [("n", 0, 0, 0), ("c", 0.42, 0.12, 0.2), ("n", 0.8, 0.0, -0.08), ("c", 0.66, -0.1, -0.5), ("c", 0.2, -0.08, -0.48), ("c", -0.15, -0.05, -0.85), ("n", 0.05, 0.05, -1.22) if False else ("n", -0.6, 0.05, -0.72), ("c", -0.66, 0.1, -0.28), ("o", -0.98, 0.18, 0.02), ("o", 0.02, -0.12, -1.18), ("c", -0.12, 0.1, 0.42), ("c", 1.22, 0.1, 0.02), ("c", -0.95, 0.0, -1.05)]
def ball(m, x, y, z, r, mat, n=9): m.lathe([(0.001, -r), (r * 0.7, -r * 0.7), (r, 0), (r * 0.7, r * 0.7), (0.001, r)], (x, y, z), mat, n)
for t, x, y, z in AT: ball(m, x * 1.6, y * 1.6, MZ + z * 0.72 + 0.1, 0.19 if t != "o" else 0.21, {"c": "paint#2b2d30@0.05", "n": "paint#2f5f9a@0.05", "o": "paint#b8322a@0.05"}[t]); m.beam((x * 1.6, y * 1.6, MZ + z * 0.72), (x * 1.6, y * 1.6, C_ - 0.4), 0.006, 0.006, SS, up=(1, 0, 0), caps=False)
for a, c in ((0, 1), (1, 2), (2, 3), (3, 4), (4, 0), (4, 5), (5, 6), (6, 7), (7, 0), (7, 8), (5, 9), (0, 10), (2, 11), (6, 12)): A, C = AT[a], AT[c]; m.beam((A[1] * 1.6, A[2] * 1.6, MZ + A[3] * 0.72 + 0.1), (C[1] * 1.6, C[2] * 1.6, MZ + C[3] * 0.72 + 0.1), 0.06, 0.06, "paint#d8d5ca@0.05", up=(0, 0, 1) if abs(A[1] - C[1]) > 0.05 else (1, 0, 0), caps=False)
for u in (3.2, 8.6, 13.4, 18.8, 23.8, 28.6): bulbs(E, u - 1.0, u + 1.0, 7.4, 2, "lobby", 1500, 10)
tx, ty = E(12.8, 5.7); tree = kit.panel("tree", "parapet", "woodPost", (tx, ty, B_ + 1.2), 0, 0, (1.1, 2.4, 1.1), 2); m = tree.mesh((tx, ty, B_), True); L_ = lab.Frame()
for i in range(5):  # rings on a pole, green flasks on the rings
    r = 0.55 - i * 0.1; zz = 0.25 + i * 0.4; [m.beam((r * math.cos(a), r * math.sin(a), zz), (r * math.cos(a + math.pi / 5), r * math.sin(a + math.pi / 5), zz), 0.02, 0.02, SS, caps=False) for a in [t * math.pi / 5 for t in range(10)]]; n = max(4, int(r * 16)); [flask(L_, m, r * 0.86 * math.cos(a), r * 0.86 * math.sin(a), zz + 0.01, 0.075, ("paint#2f7a48@0.05!0.12", "paint#2f7a48@0.05!0.12", "paint#b3302a@0.05!0.12")[j % 3], "round") for j, a in enumerate([2 * math.pi * t / n + i for t in range(n)])]
m.tube((0, 0, 0), (0, 0, 2.2), 0.02, SS, 6); m.box((-0.09, -0.09, 2.2), (0.09, 0.09, 2.38), "paint#ffd98a@0!0.9"); kit.light((tx, ty, B_ + 2.0), "#ffd08a", 220, 5, "lobby")
# Study commons: the giant table of elements on the back wall, long tables, a wall of samples.
m = on(E, 8, 19.6, 2); H_ = periodic(m, lambda u, z, o: E(7.4 + u, 19.92 - o, B_ + 0.72 + z), 5.5, E.way(0, -1))
for u, v in ((3.4, 13.0), (3.4, 16.4), (7.8, 13.0), (7.8, 16.4)):
    m = on(E, u, v, 2); tables(E, m, u, v, B_, 2.8, 1.0, top="planks#a5835c@0.1"); r_ = random.Random(int(u * 10 + v))
    for i in range(3):
        for o in (-1, 1):
            if r_.random() < 0.82: chair(E, m, u - 0.95 + i * 0.95 + r_.uniform(-0.1, 0.1), v + o * 0.85, B_, (math.pi if o < 0 else 0) + r_.uniform(-0.4, 0.4))
    for i in range(3): x = u + r_.uniform(-1.2, 1.2); y = v + r_.uniform(-0.3, 0.3); E.box(m, (x - 0.12, y - 0.16, B_ + 0.74), (x + 0.12, y + 0.16, B_ + 0.74 + r_.uniform(0.01, 0.12)), r_.choice((PAPER, "canvas#7a2b2b@0.1", "canvas#33506a@0.1")), "z-")
    E.box(m, (u - 0.4, v - 0.03, B_ + 1.12), (u + 0.4, v + 0.03, B_ + 1.16), "paint#2f6f5a@0.05"); E.box(m, (u - 0.38, v - 0.025, B_ + 1.11), (u + 0.38, v + 0.025, B_ + 1.12), "paint#fff0d0@0!0.7", "z+"); E.box(m, (u - 0.015, v - 0.015, B_ + 0.74), (u + 0.015, v + 0.015, B_ + 1.12), "paint#c9a24a@0.1", "z- z+")
for v in (13.0, 16.4): bulbs(E, 1.4, 10.4, v, 2, "level2", 1200, 10)
for i in range(2): bookshelf(E, f"study.b{i}", 0.75, 13.0 + i * 4.4, 2, q90, 2.0, 70 + i)
E.box(on(E, 5, 10.8, 2), (1.0, 10.32, B_ + 0.9), (4.2, 10.5, B_ + 2.3), "planks#5a4030@0.1"); [E.box(on(E, 5, 10.8, 2), (1.1 + (i % 9) * 0.34, 10.5, B_ + 1.0 + (i // 9) * 0.42), (1.38 + (i % 9) * 0.34, 10.505, B_ + 1.34 + (i // 9) * 0.42), "paint#1c1e20@0.05!0.0" if i % 4 else "paint#c9b98a@0.05", "y-") for i in range(27)]; [ball(on(E, 5, 10.8, 2), *E(1.24 + (i % 9) * 0.34, 10.53, B_ + 1.12 + (i // 9) * 0.42), 0.055, ("steel#c9cccd@0.05", "paint#c9a24a@0.05", "paint#8a4b32@0.05", "paint#3d6f8f@0.05", "paint#d9d45a@0.05")[(i * 7) % 5], 5) for i in range(27) if i % 5]
# Seminar room behind the commons, offices along the bar.
for i in range(3):
    u = 4.0 + i * 3.4
    for v in (23.6, 26.4): m = on(E, u, v, 2); tables(E, m, u, v, B_, 2.6, 0.7); [chair(E, m, u - 0.65 + j * 1.3, v + 0.62, B_, 0) for j in range(2)]
m = on(E, 6, 20.6, 2); whiteboard(E, m, 5.2, 9.8, 20.08, B_, 1); lines(E, m, 7.5, 20.08, B_ + 1.95, 1, ("FINAL REVIEW", "CHAPTERS 9 TO 14", "SEE YOU IN JANUARY"), 0.13, fit=3.6)
for v in (22.6, 27.0): bulbs(E, 2.0, 12.0, v, 2, "level2", 1100, 10)
for i, (x0, x1) in enumerate(((-22.2, -15.7), (-15.5, -9.1), (-8.9, -2.5), (-2.3, 4.1), (4.3, 9.8))):
    desk(O, x0 + 1.5, 14.6, 2, 0, 101 + i); desk(O, x1 - 1.6, 13.0, 2, q90, 111 + i) if i % 2 else None; bookshelf(O, f"off.{i}", x0 + 0.3, 11.6, 2, q90, 1.5, 121 + i); bulbs(O, x0 + 1.4, x1 - 1.4, 12.8, 2, "level2", 850, 8)
for i, (x, y, t) in enumerate(((-20.4, 1.3, math.pi), (-17.8, 1.3, math.pi), (-11.0, 1.3, math.pi), (-8.2, 1.3, math.pi), (-5.2, 1.3, math.pi), (-2.4, 1.3, math.pi))): desk(O, x, y, 2, t, 131 + i)
for x0, x1 in ((-21.4, -17.0), (-12.0, -7.6), (-6.0, -1.6)): bulbs(O, x0, x1, 3.2, 2, "level2", 850, 8)
m = on(O, 2.6, 3.0, 2); tables(O, m, 2.6, 3.2, B_, 3.0, 1.1, top="planks#7d5b3b@0.1"); [chair(O, m, 1.6 + j * 1.0, 3.2 + o * 0.85, B_, math.pi if o < 0 else 0) for j in range(3) for o in (-1, 1)]; bulbs(O, 0.6, 4.8, 3.2, 2, "level2", 850, 8)
for i in range(3): machine(h, f"mail.{i}", O, 13.0 + i * 1.6, 15.2, B_, 2, "rack", math.pi) if False else lockers(O, f"mail.{i}", 11.2 + i * 2.2, 13.2 + i * 2.2, 16.0, 2, -1, "paint#7a5a39@0.1", 1.5)
bulbs(O, 11.0, 16.0, 13.4, 2, "level2", 900, 9); sofa(O, 13.0, 12.6, 2, 0.4)

# ---- The lecture hall: ten rows of seats with a writing ledge, a demonstration bench with a gas flame, two sliding boards, the table of elements.
for i in range(ROWS - 1):
    z = B_ - DZ * (i + 1); v0 = HA + DV * i; host = next(p for p in kit.panels if p.name == f"tier.{i}"); m = host.mesh((0, 0, 0), True, "seats"); seatrow(E, m, S0 + 0.15, S1 - 0.15, v0 + 0.4, z, 0.6); lab.Frame.box(E, m, (S0 + 0.1, v0 + DV - 0.27, z + 0.66), (S1 - 0.1, v0 + DV - 0.03, z + 0.7), "planks#a5835c@0.1"); lab.Frame.box(E, m, (S0 + 0.1, v0 + DV - 0.05, z), (S1 - 0.1, v0 + DV - 0.03, z + 0.66), "planks#8b6944@0.08", "z- z+")
    for u in (S0, S1): E.box(m, (u - 0.03, v0 + 0.3, z + 0.12), (u + 0.03, v0 + 0.5, z + 0.18), "paint#ffd9a0@0!0.6")
def demo(m, w, d, t):
    L_ = lab.Frame(); m.box((-w / 2 + 0.3, -0.25, t + 0.001), (-w / 2 + 0.9, 0.2, t + 0.004), "steel#6f7476@0.1", "z-"); m.tube((-w / 2 + 0.6, 0.25, t), (-w / 2 + 0.6, 0.25, t + 0.42), 0.016, SS, 6); m.beam((-w / 2 + 0.6, 0.25, t + 0.42), (-w / 2 + 0.6, 0.0, t + 0.38), 0.025, 0.025, SS)
    m.tube((0.2, 0, t), (0.2, 0, t + 0.62), 0.01, SS, 5); m.box((0.05, -0.12, t), (0.35, 0.12, t + 0.02), "steel#3b3e41@0.1"); flask(L_, m, 0.2, 0.0, t + 0.3, 0.13, "paint#2f6f9a@0.05", "round"); m.tube((0.2, 0, t + 0.02), (0.2, 0, t + 0.2), 0.014, "steel#8a7a4a@0.1", 6); m.lathe([(0.02, 0.2), (0.026, 0.24), (0, 0.31)], (0.2, 0, t), "paint#5fa8ff@0!0.9", 6)
    for i in range(6): flask(L_, m, 0.8 + i * 0.24, 0.05 + (i % 2) * 0.1, t, 0.08, ("paint#b3302a@0.05", "paint#d9822b@0.05", "paint#d8c23a@0.05", "paint#3f8f4a@0.05", "paint#2f6f9a@0.05", "paint#6b3f8a@0.05")[i])
    m.box((-1.1, -0.2, t), (-0.6, 0.15, t + 0.03), PAPER, "z-"); m.box((w / 2 - 0.45, -0.2, t), (w / 2 - 0.1, 0.2, t + 0.3), "paint#26282a@0.1", "z-")
workbench(h, "demo", E, 21.2, 23.7, 26.6, 24.6, A_, 0, top=BLACK_, h=0.94, body="planks#7d5b3b@0.1", stuff=demo); m = on(E, 23.9, 26, 1)
for u0, z0, y in ((20.4, A_ + 0.95, 0.05), (24.1, A_ + 0.95, 0.05), (20.4, A_ + 2.3, 0.1)): c = lambda u, z, d=y: E(u, HV1 - 0.17 - d, z); m.face([c(u0, z0), c(u0 + 3.5 - 0.1, z0), c(u0 + 3.4, z0 + 1.25), c(u0, z0 + 1.25)], "paint#23382f@0.25", E.way(0, -1)); m.text(("DELTA G", "ACID MEETS BASE", "GOOD LUCK")[int(z0 > 1) if u0 < 21 else 2], c(u0 + 1.7, z0 + 0.8), 0.2, "paint#dfe3da@0.2", 0.004, right=E.way(1, 0), fit=3.0); [E.box(m, (u0 + 0.4, HV1 - 0.17 - y - 0.004, z0 + 0.2 + j * 0.16), (u0 + 0.4 + 0.9 + (j * 7 % 3) * 0.6, HV1 - 0.17 - y, z0 + 0.22 + j * 0.16), "paint#cfd3ca@0.3", "y+ x- x+ z- z+") for j in range(3)]
hn = min((p for p in kit.panels if p.name.startswith("hall.n1")), key=lambda p: math.dist(p.center[:2], E(24, HV1))); m = hn.mesh((0, 0, 0), True, "table"); periodic(m, lambda u, z, o: E(24.6 + u, HV1 - 0.17 - o, A_ + 3.75 + z), 7.8, E.way(0, -1), letters=False)
for i in range(5):
    v = 11.4 + i * 3.1; bulbs(E, 18.2, 29.6, v, 2, "hall", 900, 11, False); [kit.light((*E(u, v), HC - 0.9), "#ffe6c0", 1400, 11, "hall") for u in (21.0, 27.0)]
for v in (12.6, 15.6, 18.6, 21.6):  # felt baffles
    m = min((p for p in kit.panels if p.name.startswith("f3e.")), key=lambda p: math.dist(p.center[:2], E(24, v))).mesh((0, 0, 0), False, "baffle"); [E.box(m, (18.4 + i * 1.6, v - 1.0, HC - 0.75), (18.46 + i * 1.6, v + 1.0, HC - 0.02), "canvas#7c6a58@0.05", "z+") for i in range(8)]
kit.light((*E(23.9, 23.2), A_ + 3.2), "#fff0dc", 1500, 9, "hall"); kit.light((*E(24.1, 23.6), A_ + 1.5), "#6fb0ff", 60, 3, "hall")

# ---- The street level: glass blowing, the magnet, lockers, the store of solvents, a foyer.
def lathe_(m, w, d, t): m.box((-1.0, -0.2, t), (1.0, 0.15, t + 0.12), "paint#4f6f62@0.2", "z-"); [m.lathe([(0.12, 0), (0.12, 0.2)], (x, 0, t + 0.12), SS, 9) for x in (-0.7, 0.7)]; m.beam((-0.7, 0, t + 0.3), (0.7, 0, t + 0.3), 0.06, 0.06, "paint#d5e2df@0.03"); m.lathe([(0.0, 0.0), (0.03, 0.05), (0, 0.16)], (0.1, -0.05, t + 0.22), "paint#ffb040@0!0.9", 6)
wallbench(O, "glass.0", -21.9, 15.3, -18.9, 16.0, 1, 0, uppers=False, stuff_=lathe_, top="paint#77797a@0.2"); workbench(h, "glass.1", O, -17.6, 11.2, -14.4, 12.4, A_, 1, top="charred#6a625a@0.3", body="block#a9a499@0.2", stuff=lathe_); [bottlerack(O, f"glass.r{i}", -21.95, 10.8 + i * 2.4, 1, 2.2, q90, 141 + i) for i in range(2)]
for i in range(9): m = on(O, -12.0, 15.4, 1); m.tube((-13.6 + i * 0.3, 15.8, A_ + 0.02), (-13.6 + i * 0.3, 15.96, A_ + 1.9), 0.02 + (i % 3) * 0.012, "paint#cfe0dc@0.03", 6)
wallbench(O, "glass.2", -13.0, 15.3, -9.4, 16.0, 1, 0, uppers=False, seed=145); [bulbs(O, -21.6, -9.6, y, 1, "level1", 1200, 9.5) for y in (11.4, 14.4)]; gasrow(O, "gas.shop", -9.3, 11.4, 1, 5, -q90)
# The magnet: a steel vessel on three legs inside a red line, liquid helium boiling off.
c_ = O(-3.6, 13.0); p = kit.panel("magnet", "column", "metalSheet", (*c_, A_ + 1.4), 0, 0, (1.3, 2.8, 1.3), 1); m = p.mesh((*c_, A_), True); m.lathe([(0.35, 0.75), (0.62, 0.85), (0.64, 1.0), (0.64, 2.2), (0.5, 2.42), (0.2, 2.48), (0.0, 2.48)], (0, 0, 0), "steel#cdd0d1@0.05", 20); [m.tube((0.55 * math.cos(a), 0.55 * math.sin(a), 0), (0.45 * math.cos(a), 0.45 * math.sin(a), 0.9), 0.06, "paint#d9dad4@0.1", 8) for a in (0.5, 2.6, 4.7)]; [m.tube((x, 0.1, 2.4), (x, 0.1, 2.8), 0.05, SS, 8) for x in (-0.25, 0.25)]; m.text("600", (0, -0.645, 1.6), 0.24, "paint#2f5f9a@0.05", 0.01, fit=0.7)
m = on(O, -3.6, 13.0, 1)
for i in range(20): a, a2 = 2 * math.pi * i / 20, 2 * math.pi * (i + 1) / 20; m.face([(c_[0] + r * math.cos(t), c_[1] + r * math.sin(t), A_ + 0.004) for r, t in ((2.0, a), (2.1, a), (2.1, a2), (2.0, a2))], "paint#b3302a@0.3", (0, 0, 1))
wallbench(O, "nmr", -8.9, 10.4, -8.25, 14.8, 1, q90, seed=151, uppers=False); [desk(O, x, 14.9, 1, 0, 153 + i) for i, x in enumerate((-0.6,))]; [bulbs(O, -8.0, 1.2, y, 1, "level1", 1100, 9.5) for y in (11.4, 14.6)]
placard(O, -7.0, CN + 0.08, 1, 1, "MAGNET ALWAYS ON", ("NO STEEL PAST THE LINE", "NO SWORDS"), 1.0, 1.0, field="paint#d8c23a@0.1", ink="paint#b3302a@0.1") if False else placard(O, -5.4, CN + 0.08, 1, 1, "MAGNET ALWAYS ON", ("KEEP STEEL BEHIND THE LINE",), 1.0, 1.1, ink="paint#a33a2a@0.1", art=1)
lockers(O, "lock.0", -21.9, -16.6, 0.35, 1, 1, "paint#a8623a@0.15"); lockers(O, "lock.1", -21.9, -17.6, 6.5, 1, -1, "paint#a8623a@0.15"); m = on(O, -19, 3.4, 1); O.box(m, (-20.6, 3.2, A_ + 0.42), (-17.6, 3.55, A_ + 0.47), "planks#a5835c@0.1"); [O.box(m, (x - 0.03, 3.25, A_), (x + 0.03, 3.5, A_ + 0.42), "paint#3b3e41@0.1", "z- z+") for x in (-20.2, -18.0)]; bulbs(O, -21.4, -17.0, 3.4, 1, "level1", 900, 8)
for i in range(2): desk(O, -7.8 + i * 3.2, 1.3, 1, math.pi, 161 + i)
bookshelf(O, "a.books", -8.9, 4.6, 1, q90, 1.6, 163); bulbs(O, -8.4, -2.4, 3.2, 1, "level1", 900, 9)
# The store of solvents: brown bottles by the hundred behind a grille of flat bars, a cage door ajar.
SX0, SX1 = 0.7, 12.2
for i in range(4): bottlerack(E, f"solv.{i}", 2.2 + i * 2.6, 20.6, 1, 2.4, math.pi, 171 + i); (bottlerack(E, f"solv.a{i}", 2.4 + i * 2.6, 23.6, 1, 2.4, 0, 181 + i, both=True) if i == 1 else None)
cage("solvcage", 0.6, 26.0, 13.8, 26.02, A_, 2.55, "a", 1, E, True)
for v in (22.0, 25.0): bulbs(E, 1.4, 12.6, v, 1, "level1", 900, 9)
bulbs(E, 3.0, 9.0, 28.4, 1, "level1", 900, 9); [m.lathe([(0.28, 0), (0.29, 0.3), (0.28, 0.6), (0.29, 0.88), (0.0, 0.88)], E(1.3 + (i % 3) * 0.7, 27.0 + (i // 3) * 0.7, A_), ("paint#2f5f86@0.3", "paint#b3302a@0.3", "paint#d8d9d3@0.3")[i % 3], 10) for m in (on(E, 2, 28, 1),) for i in range(6)]
gasrow(E, "gas.solv", 12.9, 23.2, 1, 6, -q90); kit.place("Chemicals", "Solvent store", E(6, 22.2, A_), "hundreds of brown bottles behind a cage of flat bars, cage door open at its west end; burns well")
kit.place("Chemicals", "Stockroom", E(22, 22.6, C_), "shelves of brown bottles behind the grille window")
# Foyer to the street, hall's prep room.
sofa(O, 11.6, 13.6, 1, q90); sofa(O, 11.6, 11.4, 1, q90) if False else None; plant(O, 10.6, 15.4, 1); placard(O, 17.42 if False else 12.4, 15.98, 1, -1, "CHEM CLUB", ("LIQUID NITROGEN ICE CREAM", "FRIDAY"), 0.9, 1.2, art=1); bulbs(O, 10.8, 16.8, 12.6, 1, "level1", 1200, 10)
[machine(h, f"foyer.v{i}", O, 17.0, 11.0 + i * 1.05, A_, 1, "rack", -q90) for i in range(0)]
for i in range(2):
    p = kit.panel(f"vending.{i}", "parapet", "metalSheet", (12.4 + i * 1.05, 9.95, A_ + 0.95), math.pi, 0, (0.95, 1.9, 0.8), 1); m = p.mesh(None, True); m.box((-0.47, -0.4, -0.95), (0.47, 0.4, 0.95), ("paint#7a1f22@0.1", "paint#274f86@0.1")[i], "z-"); m.upright([(-0.4, -0.5), (0.22, -0.5), (0.22, 0.82), (-0.4, 0.82)], -0.405, "paint#dfe9ee@0!0.35", -1); [m.box((-0.36 + (j % 4) * 0.14, -0.41, -0.42 + (j // 4) * 0.24), (-0.27 + (j % 4) * 0.14, -0.405, -0.26 + (j // 4) * 0.24), ("paint#a33a2a@0.1", "paint#d2a636@0.1", "paint#3d6f8f@0.1")[j % 3], "y+") for j in range(20)]
wallbench(E, "prep.0", 23.0, 27.0, 28.0, 27.0 + 0.65, 1, math.pi, seed=191) if False else None
bottlerack(E, "prep.r", 19.4, 26.95, 1, 2.0, math.pi, 193) if False else None

# ---- The dock: cages of gas bottles, drums of waste, pallets, a fork of the elevator nobody finished.
gasrow(O, "gas.dock0", -22.9, 9.4, 0, 6, math.pi); gasrow(O, "gas.dock1", -22.9, 11.0, 0, 6, 0.0); cage("gascage", -23.7, 8.2, -21.3, 12.0, G_, 2.5, "b", 0, O, True)
gasrow(O, "gas.dock2", -19.0, 7.75, 0, 7, math.pi)
for i, (x, y) in enumerate([(-23.0 + (i % 4) * 0.72, 1.0 + (i // 4) * 0.75) for i in range(10)] + [(-15.2, 14.6), (-15.9, 14.9)]): p = kit.panel(f"drum.{i}", "column", "metalSheet", (x, y, G_ + 0.45), 0, 0, (0.6, 0.9, 0.6), 0); m = p.mesh((x, y, G_), True); m.lathe([(0.29, 0), (0.3, 0.3), (0.285, 0.32), (0.3, 0.6), (0.285, 0.62), (0.29, 0.9), (0, 0.88)], (0, 0, 0), ("paint#2f5f86@0.35", "paint#c9a13d@0.35", "paint#2b2d30@0.35")[i % 3], 11); m.face([(0.1, -0.292, 0.36), (-0.1, -0.292, 0.36), (-0.1, -0.292, 0.56), (0.1, -0.292, 0.56)], "paint#d9822b@0.1", (0, -1, 0))
for i, (x, y, r_) in enumerate(((-17.4, 12.6, 0.1), (-17.0, 10.6, -0.2), (-20.4, 13.6, 0.0))): p = kit.panel(f"pallet.{i}", "parapet", "woodFloor", (x, y, G_ + 0.55), r_, 0, (1.2, 1.1, 1.0), 0); m = p.mesh((x, y, G_), True); m.box((-0.6, -0.5, 0.0), (0.6, 0.5, 0.13), "lumber#a88658@0.3", "z-"); [m.box((-0.55 + (j % 3) * 0.37, -0.45 + (j // 3 % 2) * 0.46, 0.13 + (j // 6) * 0.36), (-0.2 + (j % 3) * 0.37, -0.02 + (j // 3 % 2) * 0.46, 0.47 + (j // 6) * 0.36), "canvas#9c7b50@0.2", "z-") for j in range(12 - i * 2)]
bottlerack(O, "dock.r0", -21.0, 5.9 + 1.1, 0, 2.2, 0, 201); bottlerack(O, "dock.r1", -18.4, 5.9 + 1.1, 0, 2.2, 0, 203)
for x0, x1, y in ((-22.6, -17.0, 12.4), (-22.6, -17.6, 3.6)): bulbs(O, x0, x1, y, 0, "dock", 1100, 9.5)
kit.light((-15.0, 12.0, G_ + 2.9), "#fff1dc", 800, 8, "dock"); m = on(O, -16, 7.9, 0); lines(O, m, -20.0, 7.52, G_ + 2.6, 1, ("GAS   STAY CHAINED",), 0.2, "paint#b3302a@0.2", fit=3.5)
kit.place("Chemicals", "Gas cage on the dock", (-22.6, 10.2, G_), "two rows behind bars, gate open to the east; `gas.dock0`, `gas.dock1`")

# ---- Corridors: lines of light, plates, posters, lockers, extinguishers; every level in its own colour.
for k in range(1, 5):
    for i, x in enumerate((-20, -14.5, -9, -3.5, 2)): bulbs(O, x, x + 3.6, 8.0, k, LEVEL[k], 900, 8.5, i % 2 == 0)
    if k > 2: [bulbs(lab.Frame(*E((UW + UE) / 2, 0), E.angle + q90), v, v + 3.4, 0, k, LEVEL[k], 900, 8.5, i % 2 == 0) for i, v in enumerate((9.2, 14.4, 19.6, 24.8))]; [bulbs(E, u, u + 3.6, 10.3, k, LEVEL[k], 900, 8.5, u in (1.5, 20.5)) for u in (1.5, 7.0, 20.5, 26.0)]
    fire_(O, -13.6, CN + -0.08, k, -1); binpair(O, -3.4, CN - 0.08, k, -1); notice(O, -16.0, CN - 0.08, k, -1, 2.2, k); placard(O, -8.0 - k * 0.2, CS + 0.08, k, 1, ("", "GREEN GLASS", "TINY MAGNETS", "SUGAR CLOCKS", "SLOW LIGHT")[k], ("TEAM OF NINE",), art=k % 2)
    kit.light((WX, 5.6, LV[k] + 3.0), "#eaf0ff", 700, 8, "stairs"); kit.light((*E(-3.9, 5.6), LV[k] + 3.0), "#eaf0ff", 700, 8, "stairs") if k > 1 else None
kit.light((WX, 5.6, G_ + 3.0), "#eaf0ff", 700, 8, "stairs"); kit.light((WX, 5.0, TOP + 2.4), "#eaf0ff", 500, 7, "stairs"); kit.light((*E(-3.9, 5.6), TOP + 2.6), "#eaf0ff", 500, 7, "stairs")
for k in (3, 4):
    lockers(E, f"hl{k}.0", 4.6, 7.6, 8.98, k, 1, ("paint#3f6a6a@0.12", "paint#5a4a6a@0.12")[k - 3]); lockers(E, f"hl{k}.1", 18.0, 21.8, 8.98, k, 1, ("paint#3f6a6a@0.12", "paint#5a4a6a@0.12")[k - 3]); notice(E, 7.6, 11.62, k, -1, 2.0, k + 2); placard(E, 26.6, 11.62, k, -1, "HOT AND COLD", ("PROJECT 14",), art=k % 2); placard(E, 24.6, 11.62, k, -1, "ODD CRYSTALS", ("GROWN IN THE DARK",), art=1 - k % 2); fire_(E, 13.0, 8.98, k, 1)
    n0 = k * 100
    for u, v, o, t, nm in ((1.9, 8.98, 1, 1, "LAB" if k == 3 else "LOUNGE"), (15.2, 8.98, 1, 3, "LAB" if k == 3 else "RESEARCH"), (29.9, 8.98, 1, 5, "BALANCES" if k == 3 else "OFFICE"), (1.6, 11.62, -1, 2, "LAB" if k == 3 else "RESEARCH"), (20.0, 11.62, -1, 4, "LAB" if k == 3 else "RESEARCH")): plate(E, u, v, k, o, str(n0 + t), nm)
for k, base in ((1, 110), (2, 210), (3, 310), (4, 410)):
    for i, x in enumerate({1: (-19.6, -13.1, -4.5, 4.5), 2: (-20.1, -12.1, -8.5, -0.5, 4.5), 3: (-21.1, -12.1, -8.1, 1.1, 5.4), 4: (-20.5, -13.1, -6.5, -0.5, 5.4)}[k]): plate(O, x, CN - 0.08, k, -1, str(base + i))
fire_(E, 16.0, 9.9, 2, -1); notice(E, 26 - 6.0, 9.9, 2, -1, 1.8, 3) if False else None
m = on(E, 18.4, 9.6, 2); m.text("LECTURE HALL 114", E(18.8, 9.92, B_ + 2.72), 0.17, INK, 0.02, right=E.way(1, 0), fit=2.6)
