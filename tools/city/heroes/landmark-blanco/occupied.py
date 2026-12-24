# What the officers of the king's horse have brought: the set `occupied`, hidden unless a mission shows it.
import heraldry  # noqa: E402
WOODY, DARKW, IRON, STRAW, BRASS, LEATH = "lumber#7c6440@0.35", "lumber#5d4a2e@0.35", "steel#5a5c5e@0.3", "canvas#b59a56@0.35", "steel#b08a3c@0.2", "canvas#5b3a22@0.3"
WAX, RIBBON, CLOTH, FLAME = "paint#8c1f22@0.05", "canvas#7b2027@0.15", "canvas#d8cfb8@0.2", "paint#ffcf8a@0!0.8"
def flame(F, u, v, z, cd=170, rad=5.0): kit.light((*F(u, v), z), "#ffbf7a", cd, rad, "occupied", flicker=0.3)
def candle(m, G, u, v, z, hh=0.18): m.tube(G(u, v, z), G(u, v, z + hh), 0.018, CLOTH, 5); m.lathe([(0.006, 0), (0.014, 0.02), (0.0, 0.06)], G(u, v, z + hh), FLAME, 5)
def lantern(name, F, k, z=None, on=None):
    """A storm lantern on the floor or on a table."""
    def draw(m, G): m.lathe([(0.09, 0.0), (0.09, 0.05), (0.06, 0.07)], G(0, 0.1, 0), IRON, 8); m.lathe([(0.055, 0.07), (0.07, 0.15), (0.055, 0.24)], G(0, 0.1, 0), FLAME, 8); m.lathe([(0.07, 0.24), (0.03, 0.3), (0, 0.31)], G(0, 0.1, 0), IRON, 8)
    r.oc(name, F, L[k] if z is None else z, k, 0.2, 0.2, 0.32, draw, build="metalSheet", supports=on); flame(F, 0, 0.1, (L[k] if z is None else z) + 0.45)
def crate(name, F, k, w=0.7, d=0.55, hh=0.55, z=None):
    def draw(m, G):
        G.box(m, (-w / 2, 0, 0), (w / 2, d, hh), WOODY, "z-")
        for u in (-w / 2 + 0.06, w / 2 - 0.12): G.box(m, (u, -0.012, 0), (u + 0.06, d + 0.012, hh + 0.012), DARKW, "z-")
    return r.oc(name, F, L[k] if z is None else z, k, w, d, hh, draw)
def barrel(name, F, k, rad=0.3, hh=0.86):
    def draw(m, G): m.lathe([(rad * 0.82, 0), (rad, hh * 0.32), (rad, hh * 0.68), (rad * 0.82, hh), (0, hh - 0.02)], G(0, rad, 0), WOODY, 12); [m.lathe([(q * 1.015, z0), (q * 1.02, z0 + 0.05)], G(0, rad, 0), IRON, 12) for q, z0 in ((rad * 0.9, hh * 0.13), (rad, hh * 0.38), (rad, hh * 0.58), (rad * 0.9, hh * 0.8))]
    return r.oc(name, F, L[k], k, rad * 1.8, rad * 1.8, hh, draw)
def sacks(name, x, y, a, k, long_=2.4, rows=4, z=None):
    """A chest-high wall of sacks in bond, lighter than the one in heraldry.py."""
    z = L[k] if z is None else z; hh = 0.27 * rows
    def draw(m, G):
        for q in range(rows):
            n = round(long_ / 0.62); off = 0.5 * (q % 2)
            for i in range(n + (q % 2)):
                a_, e = max(-long_ / 2, -long_ / 2 + (i - off) * long_ / n), min(long_ / 2, -long_ / 2 + (i + 1 - off) * long_ / n); tone = ("canvas#9a8a68@0.45", "canvas#8b7c5d@0.5", "canvas#a5956f@0.45")[(i * 5 + q * 3) % 3]; c = 0.27 * (q + 0.5); d = 0.23 + 0.02 * ((i * 7 + q) % 2)
                rings = [[(u, 0.25 + v * d * w, c + zz * 0.145 * w) for v, zz in ((-1, -0.95), (-1, 0.6), (-0.7, 1), (0.7, 1), (1, 0.6), (1, -0.95))] for u, w in ((a_, 0.7), (a_ + 0.1, 1.0), (e - 0.1, 1.0), (e, 0.7))]
                for r0, r1 in zip(rings, rings[1:]):
                    for t in range(5): m.quad(G(*r0[t][:2], r0[t][2]), G(*r1[t][:2], r1[t][2]), G(*r1[t + 1][:2], r1[t + 1][2]), G(*r0[t + 1][:2], r0[t + 1][2]), tone, (*G.way(0, (-1, -1, 0, 1, 1)[t])[:2], (0, 1, 1, 1, 0)[t]))
                for g_, o in ((rings[0], -1), (rings[-1], 1)): m.face([G(*t[:2], t[2]) for t in g_], tone, G.way(o, 0))
    return r.oc(s.name("sacks"), turned(lab.Frame(x, y, a), 0, -0.25), z, k, long_, 0.5, hh, draw, build="concrete")
def pavise(name, F, k, z=None):
    """A tall shield on a prop: cover for one."""
    def draw(m, G):
        pts = [(-0.36, 0.05), (0.36, 0.05), (0.38, 0.9), (0.3, 1.25), (0, 1.35), (-0.3, 1.25), (-0.38, 0.9)]
        for o, v in ((1, 0.32), (-1, 0.28)): m.face([G(u, v - 0.12 * (q / 1.35), q) for u, q in pts], "planks#6f1a24@0.25" if o > 0 else WOODY, G.way(0, o))
        G.box(m, (-0.035, 0.31, 0.12), (0.035, 0.34, 0.5), BRASS); m.face([G(0.13 * math.cos(i * 0.785), 0.265, 0.82 + 0.13 * math.sin(i * 0.785)) for i in range(8)], heraldry.GOLD, G.way(0, 1)); m.beam(G(0, 0.05, 0), G(0, 0.2, 0.95), 0.05, 0.05, WOODY)
    return r.oc(name, F, L[k] if z is None else z, k, 0.76, 0.34, 1.35, draw, build="woodPost")
def pile(name, F, k, w=1.5, hh=1.15, seed=0):
    """A barricade of what the rooms had: a bed on its side, a mattress, a table top, chairs."""
    def draw(m, G):
        rr = random.Random(seed); G.box(m, (-w / 2, 0.08, 0.02), (w / 2, 0.24, hh - 0.12), NAVYB, ""); G.box(m, (-w / 2 + 0.06, 0.3, 0), (w / 2 - 0.03, 0.36, hh), R_.MAPLE, "z-")
        for u in (-w / 2 + 0.05, 0, w / 2 - 0.09): G.box(m, (u, 0.36, 0), (u + 0.05, 0.42, hh + 0.1), R_.BLACKMETAL, "z-")
        for i in range(3): a, e = rr.uniform(-w / 2, -0.1), rr.uniform(0.1, w / 2); m.beam(G(a, 0.5, rr.uniform(0.05, 0.4)), G(e, 0.46, rr.uniform(0.6, hh)), 0.05, 0.12, WOODY)
    return r.oc(name, F, L[k], k, w, 0.55, hh, draw)
def barred(name, F, k):
    """A fire door that is shut, with a beam across it. F stands in the middle of the doorway and looks at the defenders' side."""
    p = kit.panel(name, "door", "woodDoor", (*F(0, 0), L[k] + 1.09), F.angle, 0, (1.46, 2.18, 0.1), k, set="occupied", health=420); m = p.mesh((*F(0, 0), L[k]), True)
    for o in (1, -1): [r._face(m, lab.Frame(q * o, 0.04 * o, 0 if o > 0 else math.pi), 0.72, 2.17, "paint#7a5a42@0.1", {"panels": "slot", "knob": False}) for q in (-0.73, 0.01)]
    m.box((-0.72, 0.05, 1.0), (0.72, 0.14, 1.14), WOODY); [m.box((u, 0.05, 0.94), (u + 0.06, 0.17, 1.2), IRON) for u in (-0.6, 0.54)]; return p
def musketrack(name, F, k, n=6):
    def draw(m, G):
        for z0 in (0.3, 1.05): G.box(m, (-0.8, 0.02, z0), (0.8, 0.12, z0 + 0.07), WOODY)
        for u in (-0.8, 0.74): G.box(m, (u, 0, 0), (u + 0.06, 0.3, 1.2), DARKW, "z-")
        for i in range(n): u = -0.65 + 1.3 * i / (n - 1); r.musket(m, G(u, 0.26, 0.02), G(u, 0.08, 1.5))
    return r.oc(name, F, L[k], k, 1.6, 0.32, 1.25, draw)
def saddle(name, F, k, z=None, col="canvas#5a3420@0.3", stand=True, on=None):
    def draw(m, G):
        if stand:
            for u in (-0.3, 0.3): m.beam(G(u, 0.05, 0), G(u, 0.3, 0.75), 0.05, 0.05, WOODY); m.beam(G(u, 0.55, 0), G(u, 0.3, 0.75), 0.05, 0.05, WOODY)
            m.beam(G(-0.42, 0.3, 0.76), G(0.42, 0.3, 0.76), 0.08, 0.08, WOODY)
        b_ = 0.8 if stand else 0.02; pts = [[G(-0.3 + 0.12 * i, 0.3 + q, b_ + zz + 0.09 * abs(i - 2.5) / 2.5 * (1 if abs(q) < 0.1 else 0)) for i in range(6)] for q, zz in ((-0.34, -0.42), (-0.26, -0.12), (-0.1, 0.08), (0.0, 0.1), (0.1, 0.08), (0.26, -0.12), (0.34, -0.42))]; m.grid(pts, col, (0, 0, 1))
        for q in (-0.36, 0.36): m.beam(G(0.02, 0.3 + q, b_ - 0.4), G(0.02, 0.3 + q, b_ - 0.68), 0.03, 0.01, LEATH, caps=False); m.box(G(-0.04, 0.3 + q - 0.04, b_ - 0.76), G(0.08, 0.3 + q + 0.04, b_ - 0.7), IRON)
    return r.oc(name, F, L[k] if z is None else z, k, 0.84, 0.6, 1.0 if stand else 0.4, draw, supports=on)
def stool(m, G, u, v): m.lathe([(0.0, 0.42), (0.17, 0.42), (0.17, 0.46), (0.0, 0.46)], G(u, v, 0), WOODY, 8); [m.beam(G(u + 0.14 * math.cos(a), v + 0.14 * math.sin(a), 0), G(u + 0.08 * math.cos(a), v + 0.08 * math.sin(a), 0.42), 0.03, 0.03, DARKW, caps=False) for a in (0.3, 2.4, 4.5)]
def bottle(m, at_, col="paint#24382a@0.05"): m.lathe([(0.04, 0), (0.042, 0.17), (0.015, 0.22), (0.014, 0.29), (0, 0.29)], at_, col, 6)

# ---- The lobby: one horse, because its rider would not leave it, a rail to tie it to, and shields along the gallery.
def lobby_():
    z = L[2]; F = lab.Frame(-3.6, -4.3, 0.2); LOBBY_HORSE = F(0, 1.0)
    def rail(m, G):
        for u in (-1.2, 1.2): G.box(m, (u - 0.05, 0.05, 0), (u + 0.05, 0.15, 1.1), DARKW, "z-")
        m.tube(G(-1.4, 0.1, 1.02), G(1.4, 0.1, 1.02), 0.05, WOODY, 7); m.beam(G(0.3, 0.1, 1.0), G(0.3, 0.3, 0.5), 0.02, 0.02, LEATH)
        for i in range(60): a = i * 2.4; q = 0.25 * math.sqrt(i); u, v = 0.9 * q, 1.25 + 0.6 * q * math.sin(a); u *= math.cos(a); l = 0.18; m.face([G(u, v, 0.012), G(u + l * math.cos(i), v + l * math.sin(i), 0.02), G(u + l * math.cos(i + 0.3), v + l * math.sin(i + 0.3), 0.012)], (STRAW, "canvas#a3894a@0.35")[i % 2], (0, 0, 1))
        G.box(m, (-1.1, 0.25, 0), (-0.35, 0.65, 0.42), WOODY, "z- z+"); r.flat(m, G, -1.06, 0.29, -0.39, 0.61, 0.33, "paint#4e5f66@0"); m.lathe([(0.14, 0), (0.17, 0.28), (0.15, 0.28), (0, 0.26)], G(0.85, 0.45, 0), WOODY, 9)
    r.oc("hitch", F, z, 2, 2.6, 0.2, 1.1, rail); kit.place(FLOORS_[2], "horse in the lobby", (*F(0, 1.6), z), "stands on the straw, tied to the rail"); crate("hay0", lab.Frame(-5.4, -3.2, 0.2), 2, 0.95, 0.5, 0.45)
    for i, (x, y, a) in enumerate(((0.0, -7.4, 0.0), (5.6, -7.2, 0.25))): sacks("s", x, y, a, 2, 2.4 if i else 2.0)
    for i, (x, y, a) in enumerate(((-3.6, -8.6, 0.0), (-1.0, -8.6, 0.0), (3.7, -8.6, 0.05), (-6.55, -5.2, -math.pi / 2))): pavise(f"pav{i}", lab.Frame(x, y - 0.2, a), 3)
    heraldry.hang(kit, "lobbybanner", (0.0, -8.02, L[3] + 0.98), 1.9, 2.6, 0.0, "gallery1", 3); lantern("lan0", lab.Frame(2.4, -9.0), 2); lantern("lan1", lab.Frame(-6.8, -8.9), 3); crate("cr0", lab.Frame(5.2, -9.3, 0.1), 3); r.oc("muster", lab.Frame(1.8, -9.9, 0.1), L[3], 3, 0.5, 0.35, 0.5, lambda m, G: r.pack(m, G, 0))
lobby_()
# ---- The mess: two doors on trestles, the good cloth, silver from three churches and the end of a goose.
def mess():
    F = lab.Frame(-11.0, -8.2, math.radians(-15.5)); z = L[2]
    def draw(m, G):
        w, d, hh = 3.4, 0.95, 0.78; G.box(m, (-w / 2, 0, hh - 0.05), (w / 2, d, hh), WOODY)
        for u in (-1.3, 1.25): G.box(m, (u, 0.08, 0), (u + 0.06, 0.14, hh - 0.05), DARKW, "z- z+"); G.box(m, (u, d - 0.14, 0), (u + 0.06, d - 0.08, hh - 0.05), DARKW, "z- z+"); G.box(m, (u, 0.1, 0.35), (u + 0.05, d - 0.1, 0.42), DARKW)
        r.flat(m, G, -w / 2 - 0.02, -0.02, w / 2 + 0.02, d + 0.02, hh + 0.004, CLOTH)
        for v, o in ((-0.02, -1), (d + 0.02, 1)): m.face([G(-w / 2, v, hh), G(w / 2, v, hh), G(w / 2, v, hh - 0.24), G(-w / 2, v, hh - 0.24)], CLOTH, G.way(0, o))
        for i in range(8): u, v = -1.4 + 0.9 * (i % 4), 0.2 if i < 4 else d - 0.2; m.lathe([(0.0, 0.0), (0.12, 0.002), (0.13, 0.018)], G(u, v, hh + 0.005), "steel#c9ccd0@0.05", 10); m.lathe([(0.03, 0), (0.008, 0.02), (0.008, 0.08), (0.04, 0.12), (0.035, 0.18)], G(u + 0.2, v, hh + 0.005), BRASS, 7)
        for u in (-0.9, 0.95): m.lathe([(0.08, 0), (0.02, 0.04), (0.02, 0.24), (0.05, 0.26)], G(u, d / 2, hh), BRASS, 8); candle(m, G, u, d / 2, hh + 0.26, 0.2); [candle(m, G, u + o, d / 2, hh + 0.2, 0.16) for o in (-0.13, 0.13)]
        m.lathe([(0.3, 0), (0.33, 0.03), (0, 0.03)], G(0, d / 2, hh), "steel#c9ccd0@0.05", 12); m.lathe([(0.16, 0.03), (0.2, 0.1), (0.13, 0.19), (0, 0.22)], G(0, d / 2, hh), "paint#8a5226@0.2", 9); [bottle(m, G(u, v, hh)) for u, v in ((0.42, 0.5), (0.5, 0.42), (-0.5, 0.46))]
    r.oc("messtable", F, z, 2, 3.4, 0.95, 0.78, draw); flame(F, 0, 0.5, z + 1.5, 420, 8)
    def chairs(m, G):
        for i in range(3): r.chair(m, turned(G, -1.1 + 1.1 * i, 0.0, 0.0), 0.0, DARKW, RIBBON)
    r.oc("messchairs", turned(F, 0, -0.75), z, 2, 2.8, 0.5, 0.88, chairs); barrel("bar0", turned(F, 2.4, 0.1), 2); barrel("bar1", turned(F, -2.35, -0.3), 2, 0.26, 0.7); kit.place(FLOORS_[2], "officers' mess", (*F(0, -1.35), z), "table laid for eight"); musketrack("mrack", by(W.F, 46.2 + 0.09, 14.4, "u+"), 2, 5)
mess()

# ---- The map room over the lawn, at the east joint of the third floor.
def maproom():
    k = 3; z = L[k]; F = turned(J2, -4.0, 21.2, 0.12)
    def draw(m, G):
        w, d, hh = 2.6, 1.5, 0.8; G.box(m, (-w / 2, 0, hh - 0.05), (w / 2, d, hh), WOODY); [G.box(m, (u, v, 0), (u + 0.08, v + 0.08, hh - 0.05), DARKW, "z- z+") for u in (-w / 2 + 0.06, w / 2 - 0.14) for v in (0.06, d - 0.14)]
        r.flat(m, G, -1.15, 0.12, 1.1, d - 0.1, hh + 0.004, "paint#d9cba4@0.15")
        q = [(-1.0, 0.4), (-0.6, 0.62), (-0.2, 0.5), (0.2, 0.75), (0.6, 0.7), (1.0, 1.0)]; [m.face([G(a[0], a[1], hh + 0.008), G(e[0], e[1], hh + 0.008), G(e[0], e[1] + 0.06, hh + 0.008), G(a[0], a[1] + 0.06, hh + 0.008)], "paint#6b8a94@0.1", (0, 0, 1)) for a, e in zip(q, q[1:])]  # the river
        for i in range(9): u, v = -0.9 + 0.23 * i, 0.3 + (i * 37 % 10) / 10; G.box(m, (u, v, hh), (u + 0.07, v + 0.05, hh + 0.05), ("paint#7b2027@0.1", "paint#30465c@0.1")[i % 3 == 0], "z-")
        candle(m, G, -1.05, 1.25, hh); candle(m, G, 1.1, 0.2, hh); m.beam(G(0.4, 0.3, hh + 0.02), G(0.95, 0.55, hh + 0.02), 0.02, 0.012, BRASS)
    r.oc("maptable", F, z, k, 2.6, 1.5, 0.8, draw); flame(F, 0, 0.7, z + 1.5, 420, 8); kit.place(FLOORS_[k], "map room", (*F(0, 2.2), z), "the whole valley on one table, and the next three days in pins")
    def board(m, G): [m.beam(G(u, 0.3, 0), G(u * 0.8, 0.1, 1.9), 0.05, 0.05, WOODY) for u in (-0.7, 0.7)]; m.face([G(-0.85, 0.24, 0.7), G(0.85, 0.24, 0.7), G(0.8, 0.12, 1.85), G(-0.8, 0.12, 1.85)], "paint#d9cba4@0.15", G.way(0, 1)); m.face([G(-0.85, 0.22, 0.7), G(0.85, 0.22, 0.7), G(0.8, 0.10, 1.85), G(-0.8, 0.10, 1.85)], WOODY, G.way(0, -1)); [m.beam(G(-0.6 + 0.3 * i, 0.215, 0.95), G(-0.5 + 0.3 * i, 0.17, 1.35 + 0.1 * (i % 2)), 0.02, 0.01, "paint#7b2027@0.1") for i in range(5)]
    r.oc("mapboard", turned(J2, -7.6, 19.6, -0.9), z, k, 1.7, 0.34, 1.9, board); pavise("pavmap", turned(J2, -0.4, 19.6, math.pi), k); crate("mapchest", turned(J2, -8.4, 22.4, -1.2), k, 1.0, 0.5, 0.55)
maproom()

# ---- The sleeping hall of eight at the east end of the top floor: four bunk beds pushed together, boots in a row.
def eight():
    k = 4; z = L[k]
    for i in range(4):
        F = turned(E.F, 49.4 - 1.02 * (i % 2) if i < 2 else 45.6 - 1.02 * (i % 2), 13.4, math.pi / 2)
        def draw(m, G, i=i): bunk(m, G, 0.0, "messy" if i % 2 else "made", i)
        r.oc(f"eight{i}", F, z, k, 2.05, 1.0, 1.55, draw, build="woodPost")
    F = E.F
    def boots(m, G): [m.box(G(-1.6 + 0.42 * i + o, 0.02, 0), G(-1.6 + 0.42 * i + o + 0.09, 0.26, 0.32), LEATH, "z-") for i in range(8) for o in (0, 0.12)]
    r.oc("boots", turned(F, 47.4, 17.9, math.pi), z, k, 3.3, 0.28, 0.32, boots); crate("chest0", turned(F, 47.4, 13.6, math.pi / 2), k, 1.0, 0.5, 0.5); lantern("lan2", turned(F, 47.15, 13.6), k, z + 0.5, on="chest0"); musketrack("mrack4", by(F, 39.1 + 0.08, 13.2, "u+"), k); crate("chest1", turned(F, 41.6, 12.2), k); kit.place(FLOORS_[k], "sleeping hall of eight", (*F(47.4, 12.0), z), "eight beds, seven pairs of boots")
    for i, u in enumerate((41.4, 44.6)): r.oc(f"wash{i}", turned(F, u, 7.6), z, k, 1.6, 0.2, 1.7, lambda m, G: [m.beam(G(-0.8, 0.1, 1.6), G(0.8, 0.1, 1.6), 0.015, 0.015, WOODY)] + [m.quad(G(u_, 0.1, 1.0), G(u_ + 0.34, 0.1, 1.0), G(u_ + 0.34, 0.1, 1.6), G(u_, 0.1, 1.6), CLOTH, G.way(0, o)) for u_ in (-0.7, -0.25, 0.25) for o in (1, -1)], build="drywall")
eight()

# ---- The captain, top floor middle: one of the two rooms has a door that is not barred. The door between has a chair in it.
def captain():
    k = 4; G = modframe(M, "a", "b", 1); z = L[k]; F = turned(G, 1.65, 6.7, 0.1)
    def draw(m, Q): Q.box(m, (-0.7, 0, 0.72), (0.7, 0.75, 0.78), WOODY); [Q.box(m, (u, v, 0), (u + 0.07, v + 0.07, 0.72), DARKW, "z- z+") for u in (-0.66, 0.59) for v in (0.04, 0.64)]; r.flat(m, Q, -0.4, 0.2, -0.05, 0.6, 0.785, "paint#e8dfc6@0.1"); m.beam(Q(0.2, 0.2, 0.8), Q(0.62, 0.55, 0.8), 0.03, 0.02, IRON); candle(m, Q, 0.55, 0.15, 0.78); bottle(m, Q(-0.55, 0.6, 0.78))
    r.oc("captable", F, z, k, 1.4, 0.75, 0.78, draw); flame(F, 0.4, 0.2, z + 1.4, 260, 6)
    def stand(m, Q): m.tube(Q(0, 0.2, 0), Q(0, 0.2, 1.3), 0.04, WOODY, 6); m.lathe([(0.12, 0.72), (0.2, 0.85), (0.23, 1.15), (0.2, 1.38), (0.07, 1.46)], Q(0, 0.2, 0), "steel#9a9da0@0.15", 10); m.lathe([(0.12, 1.5), (0.13, 1.6), (0.1, 1.7), (0.0, 1.76)], Q(0, 0.2, 0), "steel#8e9194@0.15", 10); Q.box(m, (-0.25, 0.05, 0), (0.25, 0.35, 0.05), WOODY)
    r.oc("armour", turned(G, 5.9, 5.0, 1.2), z, k, 0.5, 0.42, 1.76, stand)
captain()

# ---- The armourer in the laundry. He uses the drying air.
def armourer():
    k = 0; z = L[k]; F = turned(J2, 11.8, 9.2, 0.1)
    def bench(m, G): G.box(m, (-1.2, 0, 0.8), (1.2, 0.8, 0.88), WOODY); [G.box(m, (u, v, 0), (u + 0.1, v + 0.1, 0.8), DARKW, "z- z+") for u in (-1.15, 1.05) for v in (0.03, 0.67)]; [r.musket(m, G(-0.9 + 0.5 * i, 0.15 + 0.1 * i, 0.9), G(-0.1 + 0.6 * i, 0.4 + 0.12 * i, 0.93)) for i in range(2)]; m.box(G(0.5, 0.1, 0.88), G(0.8, 0.3, 1.0), IRON); m.lathe([(0.14, 0), (0.12, 0.08), (0.05, 0.15), (0, 0.16)], G(-0.95, 0.6, 0.88), IRON, 8); candle(m, G, 1.0, 0.65, 0.88)
    r.oc("bench", F, z, k, 2.4, 0.8, 0.88, bench); flame(F, 0.9, 0.6, z + 1.4, 300, 6)
    def anvil(m, G): m.lathe([(0.26, 0), (0.24, 0.5), (0, 0.5)], G(0, 0.25, 0), WOODY, 9); G.box(m, (-0.13, 0.17, 0.5), (0.13, 0.33, 0.62), IRON); G.box(m, (-0.3, 0.15, 0.62), (0.22, 0.35, 0.74), "steel#77797c@0.15"); m.tube(G(0.22, 0.25, 0.69), G(0.42, 0.25, 0.72), 0.06, "steel#77797c@0.15", 7, 0.01)
    r.oc("anvil", turned(J2, 9.6, 12.4, 0.6), z, k, 0.6, 0.52, 0.75, anvil); musketrack("mrack0", turned(J2, 13.6, 11.6, -2.2), k); barrel("bar2", turned(J2, 9.3, 14.0), k); crate("cr1", turned(J2, 10.6, 14.6, 0.3), k); kit.place(FLOORS_[0], "armourer in the laundry", (*F(0, -1.0), z), "the chute ends beside the door")
armourer()

# ---- Saddles in the showers, bridles over the shower heads.
def saddles():
    z = L[0]
    for i, (u, v, a) in enumerate(((40.2, 3.4, 0.1), (41.8, 3.3, -0.1), (43.4, 3.5, 0.0), (47.2, 3.3, 0.15), (48.9, 3.4, -0.05), (50.6, 3.5, 0.1))): saddle(f"sad{i}", turned(E.F, u, v, a), 0, col=("canvas#5a3420@0.3", "canvas#3d2618@0.3", "canvas#6e4326@0.3")[i % 3])
    for i, u in enumerate((41.6, 42.7, 48.0, 49.2)): saddle(f"sadt{i}", turned(E.F, u, 5.3), 0, z + 1.86, stand=False, on=f"locker{i // 2}")
    lantern("lan3", turned(E.F, 45.6, 5.0), 0); kit.place(FLOORS_[0], "saddles in the showers", (*E.F(45.5, 4.0), z), "ten saddles, one still warm"); crate("cr2", turned(E.F, 46.6, 6.6), 0)
saddles()

# ---- The wounded man, garden floor east: the cleanest window of the house.
def wounded():
    k = 1; G = modframe(E, "a", "b", 1); z = L[k]; F = turned(G, 1.55, 7.9, math.pi / 2)
    def cot(m, Q): Q.box(m, (-1.0, 0, 0.3), (1.0, 0.8, 0.42), CLOTH); [Q.box(m, (u, v, 0), (u + 0.06, v + 0.06, 0.3), WOODY, "z- z+") for u in (-0.95, 0.89) for v in (0.04, 0.7)]; Q.box(m, (0.55, 0.12, 0.42), (0.95, 0.68, 0.54), "canvas#ece7da@0.05"); m.grid([[Q(-0.95 + 0.35 * i, v, 0.45 + 0.03 * math.sin(i * 2 + v * 5)) for i in range(5)] for v in (-0.05, 0.4, 0.85)], "canvas#7a6a4e@0.25", (0, 0, 1)); m.face([Q(-0.3 + 0.12 * math.cos(i), 0.42 + 0.1 * math.sin(i), 0.5) for i in range(6)], "canvas#7c2324@0.2", (0, 0, 1))
    r.oc("cot", F, z, k, 2.0, 0.8, 0.55, cot)
    def basin(m, Q): m.lathe([(0.15, 0.46), (0.2, 0.56), (0.18, 0.56), (0, 0.52)], Q(0, 0.2, 0), "steel#c9ccd0@0.05", 9); stool(m, Q, 0, 0.2); m.beam(Q(0.35, 0.1, 0), Q(0.42, 0.02, 1.25), 0.03, 0.04, WOODY); m.beam(Q(0.3, 0.02, 1.25), Q(0.54, 0.02, 1.25), 0.04, 0.04, WOODY); m.quad(Q(-0.35, 0.3, 0.012), Q(0.0, 0.42, 0.012), Q(0.05, 0.6, 0.012), Q(-0.3, 0.55, 0.012), CLOTH, (0, 0, 1))
    r.oc("basin", turned(G, 2.4, 6.0, 0.4), z, k, 0.5, 0.4, 0.56, basin); lantern("lan4", turned(G, 0.5, 5.2), k)
wounded()
# ---- The two students, garden floor middle: they have pushed a dresser across one door and written on the other.
def students():
    k = 1; G = modframe(M, "a", "b", 1); z = L[k]
    def dres(m, Q): r.dresser(m, Q, 0.0, 0, True, 3); r.carton(m, turned(Q, 0, 0.05), 0.76)
    r.oc("dresser", turned(G, 5.92, 0.3, math.pi / 2 + 0.0), z, k, 0.76, 0.5, 1.1, dres)
    def nest(m, Q): r.heap(m, Q, 0.0, 4, 3); [m.lathe([(0.045, 0), (0.055, 0.1), (0, 0.1)], Q(-0.5 + 0.13 * i, 0.1, 0), ("paint#e8e3d6@0.05", "paint#c8452f@0.1")[i % 2], 7) for i in range(6)]
    r.oc("nest", turned(G, 1.7, 5.3), z, k, 1.2, 0.5, 0.12, nest)
students()

# ---- Ways that the officers have closed or held, floor by floor. Every floor keeps a way past them.
def holds_():
    F3 = turned(W.F, 46.2, 11.0, math.pi / 2); barred("bar.west3", F3, 3)   # past it: the builders' stair, the balconies
    barred("bar.mid4", turned(M.F, 34.5, 9.6, -math.pi / 2), 4)  # past it: the east stair, the balconies
    pile("pile0", turned(M.F, 31.5, 11.0, math.pi / 2), 2, 1.7); pile("pile1", turned(E.F, 22.4, 11.3, math.pi / 2), 3, 1.6, seed=2)
    x, y = J1(-0.2, 11.6); sacks("s", x, y, 0.0, 3, 2.6); x, y = J2(0.3, 11.4); sacks("s", x, y, J2.angle, 4, 2.4); x, y = J1(1.4, 11.9); sacks("s", x, y, 0.1, 4, 2.0)
    for i, (g, u, v, k) in enumerate(((W, 24.0, 10.25, 2), (W, 37.0, 11.4, 3), (W, 20.5, 10.25, 4), (M, 9.0, 11.45, 3), (M, 22.0, 12.6, 4), (M, 44.0, 10.0, 3), (M, 50.0, 8.85, 4), (E, 8.0, 11.25, 2), (E, 14.0, 12.4, 4), (E, 33.0, 9.8, 3), (M, 17.0, 11.45, 0), (W, 30.0, 10.25, 1), (E, 6.0, 11.25, 1))): crate(f"way{i}", turned(g.F, u, v, 0.1 * (i % 3 - 1)), k, 0.6, 0.4, 0.5 + 0.12 * (i % 3)); lantern(f"wlan{i}", turned(g.F, u + 0.05, v + 0.1), k, L[k] + 0.5 + 0.12 * (i % 3), on=f"way{i}")
holds_()
# ---- Doors that stay shut have a reason: a chair under the handle, a seal of the king's horse, a number gone under paint.
def reasons():
    seen = {}
    for G, k, p, g, side, i in SHUT:
        if k == 0: continue
        key = (g.name, side, k); n = seen[key] = seen.get(key, 0) + 1; rr = random.Random(f"r{g.name}{side}{k}{n}"); q = rr.random(); name = f"why.{g.name}{side}{k}.{n}"
        if q < 0.16: r.oc(name, turned(G, 0.05, 0.02), L[k], k, 0.44, 0.5, 0.95, lambda m, Q: r.chair(m, turned(Q, 0, 0.44, math.pi - 0.05), 0.0, DARKW))
        elif q < 0.42:
            z = L[k] + 1.5; s_ = kit.panel(name, "rail", "drywall", (*G(0.44, 0.045), z), G.angle, 0, (0.3, 0.3, 0.03), k, set="occupied", supports=p.name, surface="cloth"); m = s_.mesh(None, True)
            m.beam((-0.14, 0, -0.02), (0.14, 0, 0.03), 0.004, 0.03, RIBBON); m.beam((-0.13, 0, 0.05), (0.13, 0, -0.06), 0.004, 0.03, RIBBON); m.face([((0.05 + 0.006 * (j % 2)) * math.cos(j * 0.628), 0.008, (0.05 + 0.006 * (j % 2)) * math.sin(j * 0.628)) for j in range(10)], WAX, (0, 1, 0))
        elif q < 0.58: s_ = kit.panel(name, "rail", "drywall", (*G(0.74, 0.03), L[k] + 1.53), G.angle, 0, (0.36, 0.3, 0.02), k, set="occupied", supports=p.name); s_.mesh(None, True).face([(0.17 * math.cos(j * 0.7) * (0.8 + 0.2 * (j % 2)), 0.0, 0.12 * math.sin(j * 0.7)) for j in range(9)], "paint#571a1c@0.2", (0, 1, 0))
        elif q < 0.72: r.oc(name, turned(G, 0.0, 0.06), L[k], k, 0.3, 0.3, 0.33, lambda m, Q: [m.box(Q(o, 0.02, 0), Q(o + 0.09, 0.28, 0.32), LEATH, "z-") for o in (-0.12, 0.03)])
reasons()

# ---- The roof: the war banner on its mast over the portals, seen from the whole lawn, and a watch that keeps warm.
def roof_():
    x, y = 0.0, -1.2; up = panel_at(x, y, TOP).name; hh = 7.2; p = kit.panel("mast", "column", "woodPost", (x, y, TOP + hh / 2), 0, 0, (0.2, hh, 0.2), 5, set="occupied", supports=up, health=2600); m = p.mesh((x, y, TOP)); m.tube((0, 0, 0), (0, 0, hh), 0.09, heraldry.POLE, 8, 0.06); m.lathe([(0.0, hh), (0.08, hh + 0.08), (0.14, hh + 0.2), (0.08, hh + 0.32), (0.0, hh + 0.5)], (0, 0, 0), "paint#c9a24a@0.2", 9); m.tube((-1.8, 0.1, hh - 0.35), (1.8, 0.1, hh - 0.35), 0.05, heraldry.POLE, 7)
    for u, v in ((-2.4, 0.6), (2.4, 0.6), (0, -3.0)): m.beam((u, v, 0.05), (0, 0, hh * 0.72), 0.02, 0.02, "canvas#a08e64@0.3", caps=False); m.box((u - 0.15, v - 0.15, 0), (u + 0.15, v + 0.15, 0.14), DARKW, "z-")
    heraldry.hang(kit, "warbanner", (x, y + 0.14, TOP + hh - 0.42), 3.3, 4.4, 0.0, "mast", 5); kit.place("roof", "war banner", (x, y - 1.2, TOP), "the mast stands on the roof over the middle portal; the cloth hangs from 1.9 to 6.8 m over the gravel")
    for x_, y_, a in ((-3.4, -2.6, 0.5), (3.4, -2.6, -0.5)): sacks("s", x_, y_, a, 5, 2.4, 4, TOP)
    def fire(m, G): m.lathe([(0.22, 0.35), (0.3, 0.7), (0.27, 0.7), (0.0, 0.5)], G(0, 0.3, 0), IRON, 10); [m.beam(G(0.24 * math.cos(a), 0.3 + 0.24 * math.sin(a), 0), G(0.18 * math.cos(a), 0.3 + 0.18 * math.sin(a), 0.4), 0.03, 0.03, IRON, caps=False) for a in (0.5, 2.6, 4.7)]; m.lathe([(0.2, 0.62), (0.13, 0.8), (0.0, 0.98)], G(0, 0.3, 0), "paint#ff9a3a@0!0.9", 7)
    F = lab.Frame(-1.6, -5.2); r.oc("brazier", F, TOP, 5, 0.6, 0.6, 0.75, fire); flame(F, 0, 0.3, TOP + 1.2, 700, 10); kit.place("roof", "watch fire", (-1.6, -6.2, TOP), "two men, one of them asleep")
    for i, hh_ in enumerate((0.95, 0.63, 0.31)): crate(f"rstep{i}", turned(M.F, 25.3, 1.47 + 0.45 * i), 5, 1.4, 0.45, hh_, z=TOP)  # down from the head of the siege stair that comes over from the garage (landmark-blanco-deck)
    crate("rcr0", lab.Frame(1.2, -5.6, 0.4), 5, z=TOP); pavise("rpav0", turned(W.F, 30.0, 9.0, math.pi / 2), 5, TOP); pavise("rpav1", turned(M.F, 26.0, 11.0, -math.pi / 2), 5, TOP); pavise("rpav2", turned(M.F, 44.0, 9.0, -math.pi / 2), 5, TOP)
roof_()
