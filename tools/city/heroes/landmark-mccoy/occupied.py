# The set `occupied`: the army's paymasters. The house that taught money now counts it.
# Everything here carries set="occupied" and holds up nothing that stays when the set is taken away.
import heraldry as her

OC = "occupied"; IRON, BRASS, GOLD, SILV, WOOD_, CLOTH_ = "steel#3a3b3d@0.5", "steel#b08a3e@0.25", "paint#d9ad42@0.08", "paint#c3c7c9@0.08", "planks#5b432c@0.4", "carpet#2f5a44@0.15"
GOLDLIT, BLUE_, EMBER = "paint#d9ad42@0.05!0.08", "paint#a9d4ff@0!1.1", "paint#ff7a2a@0!1.0"
def thing(name, x, y, z, w, d, hh, draw, turn=0.0, st=1, kind="parapet", build="woodPost", inside=True, **more):
    p = kit.panel(f"oc.{name}", kind, build, (x, y, z + hh / 2), turn, 0, (w, hh, d), st, set=OC, **more); m = p.mesh((x, y, z), inside); draw(m); return p
def lit(x, y, z, color, cd, r, flicker=0.0): kit.light((x, y, z), color, cd, r, "occupied", **({"flicker": flicker} if flicker else {}))
def stack(m, x, y, z, high, r=0.035, mat=GOLD): q = [(x + r * math.cos(i * 1.2566), y + r * math.sin(i * 1.2566)) for i in range(5)]; [m.quad((*a, z), (*c, z), (*c, z + high), (*a, z + high), mat, (a[0] + c[0] - 2 * x, a[1] + c[1] - 2 * y, 0)) for a, c in zip(q, q[1:] + q[:1])]; m.face([(*a, z + high) for a in q], mat, (0, 0, 1))
def heap(m, x, y, z, w, d, high, mat=GOLDLIT, n=7):
    """A loose pile of coins: a low cone with a broken rim and a few coins that lie about."""
    ring = [(x + w / 2 * math.cos(t) * (0.82 + 0.18 * ((i * 5) % 3) / 2), y + d / 2 * math.sin(t) * (0.82 + 0.18 * ((i * 7) % 4) / 3)) for i, t in enumerate(2 * math.pi * j / n for j in range(n))]; top = [(x + (a - x) * 0.4, y + (c - y) * 0.4) for a, c in ring]
    for i in range(n): j = (i + 1) % n; m.quad((*ring[i], z), (*ring[j], z), (*top[j], z + high * 0.75), (*top[i], z + high * 0.75), mat, (ring[i][0] - x, ring[i][1] - y, 0.3)); m.face([(*top[i], z + high * 0.75), (*top[j], z + high * 0.75), (x, y, z + high)], mat, (0, 0, 1))
def chest(name, x, y, z, turn=0.0, st=1, open_=False, w=1.0, d=0.6, hh=0.62):
    def draw(m):
        b_ = 0.42; m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, b_), WOOD_, "z-" + (" z+" if open_ else "")); [m.box((u - 0.03, -d / 2 - 0.012, 0), (u + 0.03, d / 2 + 0.012, b_), IRON, "z- z+") for u in (-w / 2 + 0.12, w / 2 - 0.12)]; m.box((-0.07, -d / 2 - 0.03, b_ - 0.14), (0.07, -d / 2, b_ + 0.02), BRASS, "y+")
        lid = [(-d / 2, 0.0), (-d / 2 * 0.7, 0.13), (0, 0.19), (d / 2 * 0.7, 0.13), (d / 2, 0.0)]
        if open_:
            heap(m, 0, 0, b_ - 0.1, w - 0.06, d - 0.06, 0.2, GOLDLIT if int(x * 3) % 3 else SILV); m.box((-w / 2, d / 2, b_), (w / 2, d / 2 + 0.05, b_ + d * 0.95), WOOD_); [m.box((u - 0.03, d / 2 - 0.012, b_), (u + 0.03, d / 2 + 0.062, b_ + d * 0.95 + 0.012), IRON, "z-") for u in (-w / 2 + 0.12, w / 2 - 0.12)]
        else:
            for (y0, z0), (y1, z1) in zip(lid, lid[1:]): m.quad((-w / 2, y0, b_ + z0), (w / 2, y0, b_ + z0), (w / 2, y1, b_ + z1), (-w / 2, y1, b_ + z1), WOOD_, (0, (y0 + y1), z0 + z1 + 0.05)); [m.quad((u - 0.03, y0 * 1.03, b_ + z0 + 0.012), (u + 0.03, y0 * 1.03, b_ + z0 + 0.012), (u + 0.03, y1 * 1.03, b_ + z1 + 0.012), (u - 0.03, y1 * 1.03, b_ + z1 + 0.012), IRON, (0, (y0 + y1), z0 + z1 + 0.05)) for u in (-w / 2 + 0.12, w / 2 - 0.12)]
            for o in (-1, 1): m.face([(o * w / 2, y_, b_ + z_) for y_, z_ in lid], WOOD_, (o, 0, 0))
    thing(name, x, y, z, w, d + 0.06, hh if not open_ else 0.6, draw, turn, st, build="woodFloor")
def sacks(name, x, y, z, st, n=5, turn=0.0):
    """Coin bags, tied and stamped, in a heap."""
    def draw(m):
        for i in range(n): u, v, zz = (-0.5 + (i % 3) * 0.5, -0.1 + (i % 2) * 0.24, 0.0) if i < 3 else (-0.26 + (i - 3) * 0.5, 0.04, 0.36); m.lathe([(0.2, 0.0), (0.25, 0.14), (0.05, 0.4), (0.1, 0.48)], (u, v, zz), ("canvas#a08c62@0.4", "canvas#8f7a52@0.4")[i % 2], 6); m.tube((u, v, zz + 0.38), (u, v, zz + 0.42), 0.065, "paint#6a1a22@0.1", 5, caps=False)
    thing(name, x, y, z, 1.4, 0.6, 0.8, draw, turn, st, build="woodFloor")
def lantern(name, x, y, z, st, color=BLUE_):
    """A lamp from the laboratory on an iron stand: white-blue, cold, without a flame."""
    def draw(m): m.tube((0, 0, 0), (0, 0, 1.75), 0.025, IRON, 5, caps=False); [m.beam((0, 0, 0.35), (0.3 * math.cos(a), 0.3 * math.sin(a), 0.0), 0.025, 0.025, IRON) for a in (0.3, 2.4, 4.5)]; m.lathe([(0.09, 1.72), (0.13, 1.8), (0.13, 1.84), (0.0, 1.84)], (0, 0, 0), IRON, 8); m.lathe([(0.09, 1.84), (0.12, 1.96), (0.09, 2.08), (0.0, 2.1)], (0, 0, 0), color, 8); m.lathe([(0.14, 2.1), (0.0, 2.2)], (0, 0, 0), IRON, 8)
    thing(name, x, y, z, 0.3, 0.3, 2.2, draw, 0, st, "column", "steelColumn", health=40); lit(x, y, z + 2.0, "#a9cfff", 700, 9)
def countertable(name, x, y, z, turn=0.0, st=1, w=2.6, seed=0, scales=True):
    """A trestle under green cloth: coins in rows of ten, a book of names, a small balance."""
    def draw(m):
        r = random.Random(seed); d = 0.95; m.box((-w / 2, -d / 2, 0.7), (w / 2, d / 2, 0.76), CLOTH_, "z-"); m.face([(-w / 2, -d / 2, 0.7), (w / 2, -d / 2, 0.7), (w / 2, d / 2, 0.7), (-w / 2, d / 2, 0.7)], WOOD_, (0, 0, -1)); [m.quad((-w / 2, d / 2 * o, 0.3), (w / 2, d / 2 * o, 0.3), (w / 2, d / 2 * o, 0.7), (-w / 2, d / 2 * o, 0.7), CLOTH_, (0, o * q_, 0)) for o in (1,) for q_ in (1, -1)]
        for u in (-w / 2 + 0.3, w / 2 - 0.3): [m.beam((u, o * 0.36, 0.0), (u, o * 0.05, 0.7), 0.06, 0.05, WOOD_, up=(1, 0, 0), caps=False) for o in (-1, 1)]
        for i in range(7):
            for j in range(3):
                if r.random() < 0.7: stack(m, -w / 2 + 0.16 + i * 0.12, -0.3 + j * 0.13, 0.76, r.choice((0.1, 0.1, 0.1, 0.05, 0.14)), 0.04, GOLD if j else SILV)
        heap(m, w / 2 - 0.85, 0.2, 0.76, 0.5, 0.4, 0.13); m.box((w / 2 - 0.62, -0.38, 0.76), (w / 2 - 0.1, -0.04, 0.79), "paint#6a1a22@0.1", "z-"); m.face([(w / 2 - 0.6, -0.36, 0.796), (w / 2 - 0.12, -0.36, 0.796), (w / 2 - 0.12, -0.06, 0.796), (w / 2 - 0.6, -0.06, 0.796)], "paint#ebe2cb@0.1", (0, 0, 1)); [m.face([(w / 2 - 0.57 + c * 0.24, -0.34 + l * 0.05, 0.799), (w / 2 - 0.4 + c * 0.24, -0.34 + l * 0.05, 0.799), (w / 2 - 0.4 + c * 0.24, -0.325 + l * 0.05, 0.799), (w / 2 - 0.57 + c * 0.24, -0.325 + l * 0.05, 0.799)], "paint#4a3a2c@0.1", (0, 0, 1)) for c in range(2) for l in range(5)]
        if scales: u = 0.12; m.lathe([(0.09, 0.0), (0.02, 0.03), (0.015, 0.4)], (u, 0.18, 0.76), BRASS, 6); m.beam((u - 0.22, 0.18, 1.12), (u + 0.22, 0.18, 1.15), 0.015, 0.02, BRASS); [(m.lathe([(0.03, 0.0), (0.09, 0.03)], (u + o * 0.22, 0.18, 0.9 + o * 0.02), BRASS, 7), m.beam((u + o * 0.22, 0.18, 0.92), (u + o * 0.22, 0.18, 1.13), 0.006, 0.006, BRASS, caps=False)) for o in (-1, 1)]
    thing(name, x, y, z, w, 0.95, 0.76, draw, turn, st)


# ---- The trading room. Z is its floor; the desks keep to the uphill side, the paymasters have the rest, under the wall of screens.
Z = L[1]
def sorter(m):
    """The coin machine: a chain of cups lifts the takings into a hopper, a slanting drum with holes that grow turns and lets each size fall into its own bin.
    Nobody else in town has one. Its long side looks to -y."""
    m.box((-1.7, -0.55, 0), (1.7, 0.55, 0.12), IRON, "z-"); [m.box((u - 0.05, v - 0.05, 0.12), (u + 0.05, v + 0.05, 1.5), IRON, "z- z+") for u in (-1.35, 1.3) for v in (-0.45, 0.45)]; [m.box((-1.4, v - 0.05, 1.18), (1.35, v + 0.05, 1.28), IRON) for v in (-0.45, 0.45)]
    A, B, N = (-1.35, 0.0, 1.86), (1.3, 0.0, 1.6), 14; m.tube(A, B, 0.4, BRASS, N, caps=False)
    at_ = lambda s, a, r: (A[0] + (B[0] - A[0]) * s, r * math.sin(a), A[2] + (B[2] - A[2]) * s + r * math.cos(a))
    for i in range(6): s = i / 5; m.tube(at_(s - 0.012, 0, 0), at_(s + 0.012, 0, 0), 0.435, IRON, N)
    for zone in range(5):  # rows of holes; one size to a bay, and the fire inside shows through
        c = 0.018 + zone * 0.009; per = 4 if zone < 2 else 3
        for q in range(per):
            for a in range(4):
                t = math.pi * 2 * (a * 2 + 8.5) / N - 0.0; s = (zone + (q + 0.7) / (per + 0.4)) / 5; P0 = at_(s, t, 0.403); e = (0, math.cos(t), -math.sin(t)); m.face([(P0[0] - c, *(P0[j] - e[j] * c for j in (1, 2))), (P0[0] + c, *(P0[j] - e[j] * c for j in (1, 2))), (P0[0] + c, *(P0[j] + e[j] * c for j in (1, 2))), (P0[0] - c, *(P0[j] + e[j] * c for j in (1, 2)))], EMBER, (0, math.sin(t), math.cos(t)))
    m.lathe([(0.16, 2.02), (0.18, 2.2), (0.48, 2.62), (0.5, 2.62)], (-1.35, 0, 0), IRON, 10); m.lathe([(0.47, 2.61), (0.17, 2.2)], (-1.35, 0, 0), "steel#5a5b5d@0.4", 10); heap(m, -1.35, 0, 2.48, 0.7, 0.7, 0.2, GOLD)
    m.beam((-2.05, 0, 0.16), (-1.62, 0, 2.72), 0.34, 0.12, IRON, up=(1, 0, 0)); [m.box((-2.05 + 0.43 * s_ - 0.2, -0.13, 0.16 + 2.56 * s_ - 0.04), (-2.05 + 0.43 * s_ - 0.06, 0.13, 0.16 + 2.56 * s_ + 0.06), BRASS, "x+") for s_ in [q / 9 + 0.05 for q in range(9)]]; m.box((-2.45, -0.35, 0), (-1.95, 0.35, 0.3), WOOD_, "z- z+"); heap(m, -2.2, 0, 0.22, 0.46, 0.64, 0.2)
    m.quad((-1.3, -0.4, 1.32), (1.3, -0.4, 1.1), (1.3, 0.42, 1.36), (-1.3, 0.42, 1.5), IRON, (0, -0.3, 1)); m.quad((-1.3, -0.4, 1.31), (1.3, -0.4, 1.09), (1.3, 0.42, 1.35), (-1.3, 0.42, 1.49), IRON, (0, 0.3, -1))
    for i in range(5):  # chutes and bins
        u = -1.06 + i * 0.53; mat = (SILV, GOLD, "paint#b0733c@0.08", SILV, GOLD)[i]; z1 = 1.28 - i * 0.045
        m.quad((u - 0.12, -0.4, z1), (u + 0.12, -0.4, z1), (u + 0.12, -0.78, 0.8), (u - 0.12, -0.78, 0.8), BRASS, (0, -0.5, 1)); m.quad((u - 0.12, -0.4, z1 - 0.01), (u + 0.12, -0.4, z1 - 0.01), (u + 0.12, -0.78, 0.79), (u - 0.12, -0.78, 0.79), IRON, (0, 0.5, -1)); [m.quad((u + o * 0.12, -0.4, z1), (u + o * 0.12, -0.78, 0.8), (u + o * 0.12, -0.78, 0.88), (u + o * 0.12, -0.4, z1 + 0.08), BRASS, (o * q_, 0, 0)) for o in (-1, 1) for q_ in (-1, 1)]
        m.box((u - 0.2, -1.05, 0.0), (u + 0.2, -0.62, 0.55), WOOD_, "z- z+"); m.box((u - 0.21, -1.06, 0.42), (u + 0.21, -0.61, 0.47), IRON, "z- z+"); heap(m, u, -0.835, 0.46, 0.38, 0.41, 0.1 + 0.05 * ((i * 2) % 3), mat, 6); [m.face([(u - 0.1 + 0.07 * j, -1.064, 0.2), (u - 0.06 + 0.07 * j, -1.064, 0.2), (u - 0.06 + 0.07 * j, -1.064, 0.3), (u - 0.1 + 0.07 * j, -1.064, 0.3)], "paint#ebe2cb@0.1", (0, -1, 0)) for j in range(min(i + 1, 4))]
    for r_, w_ in ((0.62, 0.05),):  # flywheel, spokes, belt and motor
        ring = [(1.62, r_ * math.sin(t), 1.0 + r_ * math.cos(t)) for t in [2 * math.pi * q / 16 for q in range(16)]]; [m.beam(p0, p1, 0.07, 0.07, "paint#8a2a22@0.3", up=(1, 0, 0), caps=False) for p0, p1 in zip(ring, ring[1:] + ring[:1])]; [m.beam((1.62, r_ * math.sin(t), 1.0 + r_ * math.cos(t)), (1.62, -r_ * math.sin(t), 1.0 - r_ * math.cos(t)), 0.05, 0.035, "paint#8a2a22@0.3", up=(1, 0, 0), caps=False) for t in (0.2, 1.25, 2.3)]
    m.tube((1.3, 0, 1.0), (1.72, 0, 1.0), 0.06, IRON, 8); m.box((1.2, 0.1, 0.12), (1.6, 0.5, 0.5), "paint#33506a@0.3", "z-"); [m.beam((1.45, 0.3 + o * 0.06, 0.45), (1.45, o * 0.34, 1.68), 0.05, 0.012, "canvas#3a2a20@0.3", up=(1, 0, 0), caps=False) for o in (-1, 1)]
    m.box((-0.5, 0.52, 1.0), (0.5, 0.56, 1.3), "paint#c9a24a@0.2"); m.text("COUNTED TWICE", (0, 0.562, 1.12), 0.09, "paint#3a2a18@0.1", 0.003, right=(-1, 0, 0), fit=0.9)
thing("sorter", -5.4, 12.6, Z, 3.4, 1.15, 2.1, sorter, HP, build="steelColumn", health=900)
lit(-4.6, 12.6, Z + 1.35, "#ff8a3c", 520, 9, 0.35); lit(-6.6, 12.4, Z + 2.9, "#ffa65c", 380, 8)
countertable("count.a", -3.4, 9.5, Z, 0.0, 1, 2.6, 1); countertable("count.b", 0.1, 9.5, Z, 0.0, 1, 2.4, 2); countertable("count.c", 8.9, 13.0, Z, HP, 1, 2.6, 3)
for x, y, t, o in ((-8.1, 11.2, -HP, True), (-8.1, 12.4, -HP, False), (-8.1, 13.6, -HP, True), (-3.6, 16.75, math.pi * 0 + 0.05, False), (-5.0, 16.7, -0.08, True), (9.6, 16.6, 0.3, False)): chest(f"chest.{x:.0f}.{y:.0f}", x, y, Z, t, 1, o)
sacks("sacks.a", -6.7, 16.6, Z, 1, 5); sacks("sacks.b", 9.7, 9.0, Z, 1, 5, HP)
def balance(m):
    """The great scale: a man's weight of coin against lead."""
    m.box((-0.45, -0.3, 0), (0.45, 0.3, 0.12), WOOD_, "z-"); m.lathe([(0.09, 0.12), (0.06, 0.3), (0.05, 2.0), (0.09, 2.05), (0.0, 2.2)], (0, 0, 0), BRASS, 8); m.beam((-0.85, 0, 1.84), (0.85, 0, 2.0), 0.05, 0.08, BRASS)
    for o, zz, zb in ((-1, 1.84, 0.62), (1, 2.0, 0.78)):
        m.lathe([(0.02, zb), (0.3, zb + 0.03), (0.36, zb + 0.1)], (o * 0.85, 0, 0), BRASS, 10); m.lathe([(0.35, zb + 0.095), (0.0, zb + 0.04)], (o * 0.85, 0, 0), BRASS, 10); [m.beam((o * 0.85 + 0.33 * math.cos(a), 0.33 * math.sin(a), zb + 0.09), (o * 0.85, 0, zz), 0.01, 0.01, IRON, caps=False) for a in (0.5, 2.6, 4.7)]
        if o < 0: heap(m, -0.85, 0, zb + 0.06, 0.6, 0.6, 0.24)
        else: [m.tube((0.85 + u, v, zb + 0.06), (0.85 + u, v, zb + 0.06 + q), 0.08, "steel#55585a@0.3", 7) for u, v, q in ((-0.1, 0.05, 0.2), (0.1, 0.08, 0.14), (0.02, -0.12, 0.17))]
thing("balance", -7.0, 10.2, Z, 1.9, 0.6, 2.1, balance, 0.0, build="steelColumn")
lantern("lamp.a", -8.2, 9.0, Z, 1); lantern("lamp.b", 9.9, 14.9, Z, 1); lantern("lamp.c", -3.4, 14.4, Z, 1)
# Loose coins where the bags were dragged.
m = thing("trail", 4.2, 9.5, Z, 5.0, 1.0, 0.02, lambda m: [m.face([(-2.3 + i * 0.27 + 0.035 * math.cos(q * 1.2566), ((i * 7) % 9 - 4) * 0.08 + 0.035 * math.sin(q * 1.2566), 0.012) for q in range(5)], GOLD if i % 3 else SILV, (0, 0, 1)) for i in range(18)], 0, 1, "rail", "railing", health=1, supports=under(4.2, 9.5, Z).name)

# ---- Atrium and lobby: where the soldiers queue for their pay.
def payflag(m, w, h_, seed):
    """The paymasters' flag: the army's cloth with one great coin and two swallow tails."""
    e = 0.09; pos = lambda u, v, d: (u, 0.05 + 0.05 * math.sin(v / h_ * 5 + seed) * v / h_ + 0.025 * math.sin(u * 6 + seed) + d, -v)
    for o in (1, -1):
        for u0, u1, mat in ((-w / 2, -w / 2 + e, her.EDGE), (-w / 2 + e, 0, her.FIELD), (0, w / 2 - e, her.FIELD), (w / 2 - e, w / 2, her.EDGE)):
            foot = lambda u: h_ - 0.35 * (1 - abs(u) / (w / 2)); [m.quad(pos(u0, foot(u0) * i / 5, 0.004 * o), pos(u1, foot(u1) * i / 5, 0.004 * o), pos(u1, foot(u1) * (i + 1) / 5, 0.004 * o), pos(u0, foot(u0) * (i + 1) / 5, 0.004 * o), mat, (0, o, 0)) for i in range(5)]
        for r_, d, mat in ((0.36, 0.05, GOLD), (0.29, 0.054, her.FIELD), (0.24, 0.058, GOLD)): m.face([(r_ * math.cos(t), pos(0, 1.1, 0)[1] + d * o, -1.1 + r_ * math.sin(t)) for t in [math.pi * q / 6 for q in range(12)]], mat, (0, o, 0))
def cloth(name, x, y, ztop, wide, tall, turn, holder, st, seed, inside=True): thing_ = kit.panel(f"oc.{name}", "rail", "railing", (x, y, ztop - tall / 2), turn, 0, (wide, tall, 0.05), st, set=OC, supports=holder, surface="cloth", health=50); m = thing_.mesh((x, y, ztop), inside); m.tube((-wide / 2 - 0.1, 0.02, 0.03), (wide / 2 + 0.1, 0.02, 0.03), 0.025, her.POLE, 5); payflag(m, wide, tall, seed)
def rim(y, x, k):
    """The gallery floor whose edge is nearest to this point."""
    return min((f for f in b.floors if abs(f[4] - L[k]) < 0.02), key=lambda f: max(f[0] - x, 0, x - f[2]) + max(f[1] - y, 0, y - f[3]))[5].name
for i, (x, k) in enumerate(((-7.6, 3), (-2.4, 4), (7.4, 3))): cloth(f"banner.{i}", x, 5.5, L[k] - 0.02, 1.3, 3.4, math.pi, rim(5.75, x, k), k, i)
for i, (x, k) in enumerate(((5.4, 4), (13.4, 3))): cloth(f"banner.s{i}", x, -3.5, L[k] - 0.02, 1.3, 3.4, 0.0, rim(-3.75, x, k), k, i + 5)
countertable("pay.a", 10.6, -1.8, Z, 0.0, 1, 2.6, 7); countertable("pay.b", 13.2, 1.0, Z, HP, 1, 2.6, 8, False); chest("pay.chest", 12.4, -2.4, Z, 0.15, 1, True); lantern("lamp.pay", 12.2, -1.2, Z, 1); lantern("lamp.pay2", 9.0, 0.6, Z, 1)
def rope(m):
    for i in range(4): m.lathe([(0.14, 0.0), (0.03, 0.05), (0.025, 0.95), (0.05, 1.0), (0.0, 1.04)], (-2.1 + i * 1.4, 0, 0), BRASS, 6)
    for i in range(3): u = -2.1 + i * 1.4; q = [(u + 1.4 * t, 0, 0.94 - 0.8 * t * (1 - t)) for t in (0, 0.25, 0.5, 0.75, 1)]; [m.beam(a, c, 0.03, 0.03, "canvas#6a1a22@0.2", caps=False) for a, c in zip(q, q[1:])]
thing("rope.a", 10.6, 0.3, Z, 4.3, 0.12, 1.0, rope, 0.0, build="railing", kind="rail", health=30, supports=under(10.6, 0.3, Z).name)
chest("lobby.chest", 28.9, 7.4, Z, 0.4, 1); sacks("lobby.sacks", 24.4, 9.2, Z, 1, 5, 0.1)
def barricade(m, w=3.0):  # tables on their sides, tops to the door
    for i in range(2): u = -w / 4 + i * w / 2; m.box((u - w / 4 + 0.02, -0.04, 0.0), (u + w / 4 - 0.02, 0.0, 0.76 + 0.05 * i), OAKTOP); [m.beam((u + o * 0.5, -0.04, 0.4), (u + o * 0.5, -0.62, 0.02), 0.04, 0.04, IRON, caps=False) for o in (-1, 1)]
    [m.lathe([(0.2, 0.0), (0.24, 0.12), (0.15, 0.3), (0.04, 0.34)], (-1.2 + i * 0.5, -0.32, 0.0), ("canvas#a08c62@0.4", "canvas#8f7a52@0.4")[i % 2], 6) for i in range(6)]
thing("barricade.a", 22.6, 10.0, Z, 3.0, 0.5, 0.82, barricade, 0.12); thing("barricade.b", 28.8, 10.6, Z, 3.0, 0.5, 0.82, barricade, -0.15); thing("barricade.c", 1.4, -2.9, Z, 3.0, 0.5, 0.82, barricade, HP + 0.2)
lantern("lamp.door", 25.6, 9.6, Z, 1); lantern("lamp.door2", 20.4, 9.0, Z, 1)

# ---- Level 1: the strong room under the trading room.
Z = L[0]
for i, (x, y, o) in enumerate(((5.6, 16.6, False), (6.9, 16.6, True), (8.2, 16.6, False), (9.5, 16.5, False), (5.6, 14.6, False), (7.0, 14.5, False))): chest(f"vault.{i}", x, y, Z, 0.04 * (i % 3 - 1), 0, o)
sacks("vault.sacks", 8.8, 14.6, Z, 0, 5, 0.2); sacks("vault.sacks2", 5.4, 10.6, Z, 0, 5, HP)
def ingots(m): m.box((-0.6, -0.45, 0), (0.6, 0.45, 0.12), "lumber#a88658@0.3", "z-"); [m.box((-0.5 + i * 0.26, -0.36 + 0.0, 0.12 + j * 0.09), (-0.5 + i * 0.26 + 0.22, 0.36, 0.12 + j * 0.09 + 0.08), GOLDLIT if j == 3 else GOLD, "z-") for j in range(4) for i in range(4 - j // 2)]
thing("bars", 7.6, 11.6, Z, 1.2, 0.9, 0.5, ingots, 0.1, 0); countertable("vault.table", 6.4, 9.2 + 0.4, Z, 0.0, 0, 2.4, 12); lantern("lamp.vault", 9.8, 13.4, Z, 0); lit(7.4, 14.0, Z + 2.6, "#ffa65c", 420, 8)
chest("dock.chest", -24.6 - 3.6, -20.6, Z, 0.1, 0)

# ---- Higher up: a place to shoot from over the trading room, the chief paymaster at the board's table, a post on the canopy.
def bags(name, x, y, z, st, long, turn=0.0, inside=True, rows=3, supports=None):
    def draw(m):
        n = round(long / 0.6); t = 0.21
        for r in range(rows):
            sh_ = 0.5 if r % 2 else 0.0
            for i in range(n + (1 if sh_ else 0)): u0, u1 = max(-long / 2, -long / 2 + (i - sh_) * long / n), min(long / 2, -long / 2 + (i + 1 - sh_) * long / n); tone = ("canvas#9a8a68@0.45", "canvas#8b7c5d@0.5", "canvas#a5956f@0.45")[(i * 5 + r * 3) % 3]; j = 0.015 * ((i * 7 + r) % 3); sec = [(-0.2 - j, 0.05), (-0.13, 0.2), (0.13, 0.2), (0.2 + j, 0.05), (0.14, 0.0), (-0.14, 0.0)]; ring = [[(u + e_ * 0.03, v, r * t + w_) for v, w_ in sec] for u, e_ in ((u0, 1), (u1, -1))]; [m.quad(ring[0][q], ring[1][q], ring[1][(q + 1) % 6], ring[0][(q + 1) % 6], tone, (0, sec[q][0] + sec[(q + 1) % 6][0], sec[q][1] + sec[(q + 1) % 6][1] - 0.2)) for q in range(5) if q != 4]; [m.face(g, tone, (o, 0, 0)) for g, o in ((ring[0], -1), (ring[1], 1))]
    thing(name, x, y, z, long, 0.42, rows * 0.21, draw, turn, st, build="sandbags" if "sandbags" in getattr(kit, "builds", ()) else "limestone", inside=inside, supports=supports)
bags("nest.a", 15.3, 6.6, L[2], 2, 2.4, 0.0); bags("nest.b", -11.4, 3.6, L[3], 3, 2.4, HP); bags("nest.c", 24.4, 4.9, L[2], 2, 2.4, 0.0)
countertable("board", -3.8, 13.6 + 0.05, L[4], 0.0, 4, 2.4, 21); chest("board.chest", -7.9, 10.9 + 0.9, L[4], HP, 4, True); chest("board.chest2", 3.9, 9.2, L[4], 0.0, 4); lantern("lamp.board", 2.6, 13.7, L[4], 4)
lantern("lamp.gal3", 9.2, 6.7, L[2], 2); lantern("lamp.gal4", -11.6, -4.9, L[3], 3); lantern("lamp.gal5", 11.2, -5.2, L[4], 4)
def roll(m): m.box((-0.9, -0.02, 0.9), (0.9, 0.02, 2.4), "planks#7a5a3c@0.3"); [m.box((o * 0.8 - 0.04, -0.3 if o else 0, 0), (o * 0.8 + 0.04, 0.3, 0.06), WOOD_, "z-") for o in (-1, 1)]; [m.box((o * 0.8 - 0.04, -0.04, 0), (o * 0.8 + 0.04, 0.04, 2.4), WOOD_, "z-") for o in (-1, 1)]; [(m.face([(u - 0.36, 0.024, 1.0), (u + 0.36, 0.024, 1.0), (u + 0.36, 0.024, 2.3), (u - 0.36, 0.024, 2.3)], "paint#e9dfc6@0.1", (0, 1, 0)), [m.face([(u - 0.3, 0.027, 2.05 - q * 0.11), (u - 0.3 + 0.4 + 0.18 * ((q * 5) % 3) / 2, 0.027, 2.05 - q * 0.11), (u - 0.3 + 0.4 + 0.18 * ((q * 5) % 3) / 2, 0.027, 2.09 - q * 0.11), (u - 0.3, 0.027, 2.09 - q * 0.11)], "paint#4a3a2c@0.1", (0, 1, 0)) for q in range(9)]) for u in (-0.4, 0.4)]; m.text("PAY DAY", (0, 0.026, 2.18), 0.1, "paint#6a1a22@0.1", 0.003, right=(-1, 0, 0), fit=1.4, font="serif")
thing("payroll", 8.2, 2.6, L[1], 1.8, 0.5, 2.4, roll, -HP * 0.6)
# Outside: two banners in the recess of the entrance and sacks on the canopy, over the steps.
def on_canopy(x, y): return min((p for p in kit.panels if p.name.startswith("canopy.")), key=lambda p: math.dist(p.center[:2], (x, y))).name
bags("canopy.a", 24.9, 22.6, KZ, 2, 2.4, 0.1, False, 3, on_canopy(24.9, 22.6)); bags("canopy.b", 28.3, 22.5, KZ, 2, 2.4, -0.12, False, 3, on_canopy(28.3, 22.5))
for i, j in enumerate((2, 3)): cloth(f"pier.{i}", PIERS[j][0], PIERS[j][1] + 0.44, KZ - 0.75, 0.74, 2.7, 0.0, f"pier{j}", 1, 9 + i, False)
