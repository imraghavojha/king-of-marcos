# The rooms of the tower from the ground up, and the set `occupied`. Runs inside model.py.
rn = random.Random(23); SET = "occupied"
def along(n, a, e): return [a + (e - a) * (i + 0.5) / n for i in range(n)]
def barrel(m, x, y, z, r, hh, mat, top_=None):
    loft(m, (x, y, z), [(0, r * 0.9, r * 0.9), (hh / 2, r, r), (hh, r * 0.9, r * 0.9)], mat, 10); m.face([(x + r * 0.84 * math.cos(i * 0.628), y + r * 0.84 * math.sin(i * 0.628), z + hh - 0.03) for i in range(10)], top_ or mat, (0, 0, 1)); m.lathe([(r * 0.9, hh), (r * 0.84, hh), (r * 0.84, hh - 0.03)], (x, y, z), mat, 10)
def sacks(m, w, d, hh):
    """Dry clay and grog in paper sacks, cross-laid."""
    n = round(hh / 0.15)
    for i in range(n):
        for j in range(3): o = rn.uniform(-0.03, 0.03); a = -d / 2 + d * j / 3; m.box((-w / 2 + o + 0.03, a + 0.015, -hh / 2 + i * hh / n), (w / 2 + o - 0.03, a + d / 3 - 0.015, -hh / 2 + (i + 1) * hh / n - 0.012), (KRAFT, PAPER)[(i + j) % 4 == 0], "z-")

# ==== Level 1, ochre: clay and glaze. Wet, heavy, near the kilns.
def pug(m, w, d, hh):
    """The pug mill: clay goes in at the top and comes out of the snout as a square bar."""
    t = -hh / 2; [m.box((x - 0.05, -0.22, t), (x + 0.05, 0.22, t + 0.7), IRON, "z- z+") for x in (-0.6, 0.35)]; m.tube((-0.8, 0, t + 0.92), (0.55, 0, t + 0.92), 0.23, ENAMEL, 12); m.tube((0.55, 0, t + 0.92), (0.78, 0, t + 0.92), 0.23, ENAMEL, 12, 0.11)
    m.face([(-0.45, -0.26, hh / 2), (0.05, -0.26, hh / 2), (-0.05, -0.12, t + 1.1), (-0.35, -0.12, t + 1.1)], ENAMEL, (0, -1, 0.3)); m.face([(-0.45, 0.26, hh / 2), (0.05, 0.26, hh / 2), (-0.05, 0.12, t + 1.1), (-0.35, 0.12, t + 1.1)], ENAMEL, (0, 1, 0.3)); [m.face([(x, -0.26, hh / 2), (x, 0.26, hh / 2), (x1, 0.12, t + 1.1), (x1, -0.12, t + 1.1)], ENAMEL, (o, 0, 0.3)) for x, x1, o in ((-0.45, -0.35, -1), (0.05, -0.05, 1))]; m.box((-0.4, -0.2, hh / 2 - 0.1), (0.0, 0.2, hh / 2 - 0.04), CLAYW, "z-")
    m.box((0.78, -0.08, t + 0.84), (1.05, 0.08, t + 1.0), CLAYW); m.box((0.6, -0.2, t + 0.76), (1.1, 0.2, t + 0.82), PLY); [m.beam((0.85, o * 0.17, t), (0.85, o * 0.17, t + 0.76), 0.04, 0.04, IRON, caps=False) for o in (-1, 1)]; m.box((-1.1, -0.16, t + 0.72), (-0.8, 0.16, t + 1.12), IRON)
ob("pug", E, 0.25, 2.75, 0, 2.2, 0.6, 1.5, pug, math.pi / 2, build="metalSheet")
rack(E, 3.98, 3.1, 0, "u-", 1.7, 0.5, 2.2, 5, "jars"); rack(E, 3.98, -3.1, 0, "u-", 1.6, 0.5, 2.2, 5, "pots")
ob("sacks", E, 1.7, 1.6, 0, 0.8, 1.2, 0.9, sacks, 0.04, build="concrete"); ob("sacks", E, 1.62, -3.62, 0, 0.8, 1.2, 0.6, sacks, math.pi / 2, build="concrete")
def buckets(m, w, d, hh):  # glaze buckets, lids off, one stirring stick
    for i in range(5): x, y = -w / 2 + 0.2 + i * 0.36, (0.09 if i % 2 else -0.09); barrel(m, x, y, -hh / 2, 0.155, hh, "paint#d5d6d2@0.35", (HUES[2], HUES[0], PAPER, HUES[3], HUES[5])[i])
    m.beam((-0.4, -0.1, -hh / 2 + 0.1), (-0.52, 0.02, hh / 2 + 0.3), 0.025, 0.012, MAPLE)
ob("buckets", E, -0.56, 0.6, 0, 1.85, 0.5, 0.38, buckets, -math.pi / 2, build="metalSheet"); ob("wedge", E, 1.7, -0.2, 0, 0.9, 1.7, 0.85, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, hh / 2 - 0.14), (w / 2, d / 2, hh / 2), "plaster#d9d3c4@0.4"), [m.box((x - 0.06, y - 0.06, -hh / 2), (x + 0.06, y + 0.06, hh / 2 - 0.14), TIMBERY, "z- z+") for x in (-0.33, 0.33) for y in (-0.72, 0.72)], clutter(m, w, d, hh / 2, "pots", n=4), m.beam((-0.4, 0.8, hh / 2), (-0.4, 0.8, hh / 2 + 0.55), 0.03, 0.03, ZINC), m.beam((-0.4, 0.8, hh / 2 + 0.5), (0.3, 0.2, hh / 2 + 0.02), 0.006, 0.006, ZINC, caps=False)))
rack(E, -3.97, -3.35, 0, "u+", 1.3, 0.45, 2.1, 5, "pots") if N > 1 else None; splats(E, -0.6, -3.8, 3.6, 3.6, 0, 16, (CLAYW, CLAYR, HUES[4]))
lines(E, 0.6, -3.4, 3.4, 3.4, 0, rows=3, candela=700, radius=8)

if N > 1:
    # ==== Level 2, brick red: the archive of drawings. Quiet, dry, everything flat in drawers.
    k = 1
    for v in (-2.9, 2.9): cabinet(E, 3.95, v, k, "u-", 1.5, 0.6, 1.05, "paint#5b6a63@0.25", 9)
    for v in (-1.35, 0.35): cabinet(E, 1.42, v, k, "u-", 1.45, 0.75, 1.05, "paint#6d5a45@0.3", 9); cabinet(E, 2.2, v, k, "u+", 1.45, 0.75, 1.05, "paint#6d5a45@0.3", 9)
    rack(E, -0.62, 1.4, k, "u+", 1.9, 0.45, 2.3, 6, "paper"); rack(E, -3.97, -3.35, k, "u+", 1.3, 0.45, 2.3, 6, "paper"); table(E, 1.9, 2.9, k, 1.8, 0.9, "paper", chairs=2)
    m = b.above(1.8, -0.5, L[k])  # one big sheet left out under two lead weights
    m.box((1.2, -1.2, L[k] + 1.052), (2.4, 0.2, L[k] + 1.056), PAPER, "z-"); [m.beam((1.35 + i * 0.13, -1.1, L[k] + 1.058), (1.35 + i * 0.13 + 0.05 * (i % 3), 0.1, L[k] + 1.058), 0.012, 0.004, HUES[5]) for i in range(8)]; [m.box((x, y, L[k] + 1.056), (x + 0.1, y + 0.06, L[k] + 1.1), IRON, "z-") for x, y in ((1.22, -1.18), (2.26, 0.1))]
    wall_art(E, 4.26, 0.0, "u-", k, 1.0, 1.3, 61); wall_art(E, -2.4, -4.12, "v+", k, 1.1, 0.8, 62); lines(E, 0.6, -3.4, 3.4, 3.4, k, rows=3, candela=650, radius=8)
    # ==== Level 3, blue-green: the hoist loft. Whatever is too big for the stair comes in through the loading door.
    k = 2
    def crate(m, w, d, hh, mat=STACK):
        m.box((-w / 2 + 0.02, -d / 2 + 0.02, -hh / 2), (w / 2 - 0.02, d / 2 - 0.02, hh / 2), mat, "z-"); [m.box((x - 0.05, o * d / 2 - 0.02, -hh / 2), (x + 0.05, o * d / 2 + 0.02, hh / 2), TIMBERY, "z-") for x in (-w / 2 + 0.05, 0, w / 2 - 0.05) for o in (-1, 1)]; [m.box((o * w / 2 - 0.02, y - 0.05, -hh / 2), (o * w / 2 + 0.02, y + 0.05, hh / 2), TIMBERY, "z-") for y in (-d / 2 + 0.07, d / 2 - 0.07) for o in (-1, 1)]
    for x, y, w, d, hh, t in ((3.4, 3.2, 1.4, 0.9, 1.3, 0.0), (1.9, 3.4, 1.0, 1.0, 0.9, 0.1), (3.5, -2.9, 1.0, 1.2, 1.2, 0.0), (2.3, -3.5, 1.1, 0.8, 0.7, -0.06), (-1.6, -3.6, 1.6, 0.6, 1.9, 0.0)): ob("crate", E, x, y, k, w, d, hh, crate, t)
    rack(E, -3.93, -3.2, k, "u+", 1.6, 0.6, 2.2, 2, "canvases")
    m = b.above(3.4, HY, L[k]); m.beam((1.2, HY, LV[k + 1] - 0.42), (4.2, HY, LV[k + 1] - 0.42), 0.12, 0.2, "paint#c2902f@0.35"); m.box((2.9, HY - 0.12, LV[k + 1] - 0.62), (3.25, HY + 0.12, LV[k + 1] - 0.5), IRON); m.tube((3.07, HY, LV[k + 1] - 0.62), (3.07, HY, L[k] + 2.05), 0.012, ZINC, 5, caps=False); m.tube((3.07, HY, L[k] + 2.05), (3.07, HY, L[k] + 1.95), 0.05, IRON, 6)
    m = on(E, 3.2, HY, k); [m.face([(2.6 + i * 0.3, HY - 0.95, L[k] + 0.006), (2.75 + i * 0.3, HY - 0.95, L[k] + 0.006), (2.75 + i * 0.3, HY - 0.82, L[k] + 0.006), (2.6 + i * 0.3, HY - 0.82, L[k] + 0.006)], "paint#d2a62f@0.4", (0, 0, 1)) for i in range(5)]
    lines(E, 0.6, -3.4, 3.4, 3.4, k, rows=2, candela=650, radius=8)
    # ==== Level 4, moss green: the drawing room at the top, light from four sides.
    k = 3
    for x, y, t, sd in ((0.9, -2.9, 0.5, 71), (2.7, -3.0, -0.4, 72), (-0.5, -3.3, 0.9, 73)): easel(E, x, y, k, t, sd)
    table(E, 3.65, -0.9, k, 0.9, 1.5, "cans", chairs=0); bench(E, -2.9, -3.5, k, 2.0, 0.8, "cans"); splats(E, -3.6, -3.6, 3.6, 1.0, k, 20); wall_art(E, 1.05, -4.12, "v+", k, 0.7, 0.9, 64)
    for x, y in ((0.4, -2.0), (3.2, -2.0)): strip(kit, b, E, x - 0.9, x + 0.9, y, TOP - 0.06, "level4", 700, 8, 0.5, True)
    for k in range(N): kit.light((-2.66, 3.2, min(L[k] + 3.4, TOP - 0.4)), "#fff0d8", 420, 7, "stairs")  # over each half landing

    # ==== The set. Below: pigment by the barrel. The archive: a roll of arms. The loft: a plank bridge to the low roof. The top: the pigeons.
    ob("pigment", E, -2.4, 3.65, 0, 0.7, 0.7, 0.95, lambda m, w, d, hh: barrel(m, 0, 0, -hh / 2, 0.33, hh, TIMBERY, "paint#7d2430@0.05"), set_=SET, force=True); ob("pigment", E, -1.55, 3.6, 0, 0.7, 0.7, 0.95, lambda m, w, d, hh: barrel(m, 0, 0, -hh / 2, 0.33, hh, TIMBERY, "paint#c99a33@0.05"), set_=SET, force=True)
    def roll(m, w, d, hh):
        """The roll of arms: every company of the army on one long sheet. The last fields are empty."""
        t = hh / 2; m.box((-w / 2, -d / 2, t - 0.05), (w / 2, d / 2, t), PLY); [m.box((x - 0.04, -d / 2 + 0.05, -t), (x + 0.04, d / 2 - 0.05, t - 0.05), PLY, "z- z+") for x in (-w / 2 + 0.2, w / 2 - 0.2)]; m.box((-w / 2 + 0.05, -0.28, t), (w / 2 - 0.05, 0.28, t + 0.004), PAPER, "z-"); [m.tube((x, -0.3, t + 0.05), (x, 0.3, t + 0.05), 0.05, PAPER, 8) for x in (-w / 2 + 0.05, w / 2 - 0.05)]
        for i, x in enumerate(along(9, -w / 2 + 0.12, w / 2 - 0.12)):
            for j, y in enumerate((-0.14, 0.14)):
                n = i * 2 + j; a, c = (HUES[(n * 3) % 10], (GOLD, HUES[5], HUES[4])[n % 3]) if n < 15 else ("paint#ddd3ba@0.1",) * 2; q = [(x - 0.06, y + 0.09), (x - 0.06, y - 0.02), (x, y - 0.1), (x + 0.06, y - 0.02), (x + 0.06, y + 0.09)]; m.face([(*v, t + 0.006) for v in q], a, (0, 0, 1)); f = {0: [q[0], q[1], q[2], (x, y + 0.09)], 1: [q[0], q[4], (x + 0.06, y + 0.03), (x - 0.06, y + 0.03)], 2: [(x - 0.06, y + 0.09), (x - 0.02, y + 0.09), (x + 0.06, y - 0.02), (x + 0.02, y - 0.06)]}[(n // 3) % 3]; m.face([(*v, t + 0.008) for v in f], c, (0, 0, 1))
    ob("roll", E, 1.75, -3.65, 1, 2.6, 0.75, 0.82, roll, 0.0, SET); kit.light((1.7, -3.3, L[1] + 2.0), "#ffbe72", 380, 6, "occupied")
    # The bridge: three planks laid from the loading door over a trestle to the parapet of the west block.
    BR = [(4.72, L[2]), (10.0, 9.7), (15.5, 10.37)]; zt = land(10.0, HY); posts = []
    for o in (-1, 1): hh = BR[1][1] - 0.32 - zt; q = kit.panel(f"trestle.{o}", "column", "woodPost", (10.0, HY + o * 0.75, zt + hh / 2 - 0.1), 0, 0, (0.16, hh + 0.2, 0.16), 0, set=SET); q.mesh(None).box((-0.08, -0.08, -hh / 2), (0.08, 0.08, hh / 2 + 0.1), TIMBERY, "z-"); posts.append(q.name)
    q = kit.panel("trestle.x", "wall", "woodPost", (10.0, HY, BR[1][1] - 0.22), math.pi / 2, 0, (1.9, 0.2, 0.18), 1, set=SET, supports=",".join(posts)); m = q.mesh((10.0, HY, 0)); m.box((-0.95, -0.09, BR[1][1] - 0.32), (0.95, 0.09, BR[1][1] - 0.13), TIMBERY)
    for zz in (zt + 0.4, zt + 3.4, zt + 6.4): [m.beam((o * 0.75, 0.1, zz), (-o * 0.75, 0.1, zz + 2.6), 0.03, 0.12, STACK, caps=True) for o in (-1, 1)]
    for i, ((x0, z0), (x1, z1)) in enumerate(zip(BR, BR[1:])):
        l = math.hypot(x1 - x0, z1 - z0); q = kit.panel(f"planks.{i}", "floor", "woodFloor", ((x0 + x1) / 2, HY, (z0 + z1) / 2 - 0.06), math.pi / 2, math.atan2(z1 - z0, x1 - x0), (1.5, l, 0.12), 2, set=SET, supports="trestle.x" if i else "trestle.x,f2.0"); m = q.mesh(((x0 + x1) / 2, HY, (z0 + z1) / 2)); BRIDGEM = m
        for j, v in enumerate((-0.6, -0.2, 0.2, 0.6)): k_ = (-0.12, 0.05, 0.14, -0.04)[j]; m.box((v - 0.18, -l / 2, -0.07), (v + 0.18, l / 2, 0.0), (STACK, TIMBERY)[j % 2])
        for v in range(int(l / 1.1)): m.box((-0.75, -l / 2 + 0.5 + v * 1.1, -0.12), (0.75, -l / 2 + 0.62 + v * 1.1, -0.07), TIMBERY)
    for i, (x, t) in enumerate(((15.7, 0.93), (16.1, 0.62), (16.5, 0.31))): q = kit.panel(f"tread.{i}", "parapet", "woodFloor", (x, HY, 9.12 + t / 2), 0, 0, (0.42, t, 1.4), 2, set=SET, supports="planks.1"); q.mesh(None).box((-0.21, -0.7, -t / 2), (0.21, 0.7, t / 2), (STACK, TIMBERY, STACK)[i], "z-")
    for o in (-1, 1):  # a rope on posts
        for x in (5.2, 7.6, 10.0, 12.4, 14.8): z = L[2] + (x - 4.72) * 0.6 / 5.28 if x < 10 else 9.7 + (x - 10) * 0.67 / 5.5; q = kit.panel(s.name("ropepost"), "rail", "woodPost", (x, HY + o * 0.72, z + 0.5), 0, 0, (0.07, 1.0, 0.07), 2, set=SET, supports="planks.0" if x < 10 else "planks.1"); m = q.mesh(None); m.box((-0.035, -0.035, -0.5), (0.035, 0.035, 0.5), TIMBERY, "z-"); x < 14 and [m.beam((2.4 * i / 4, 0, 0.42 + 0.257 * i / 4 - 0.12 * math.sin(math.pi * i / 4)), (2.4 * (i + 1) / 4, 0, 0.42 + 0.257 * (i + 1) / 4 - 0.12 * math.sin(math.pi * (i + 1) / 4)), 0.025, 0.025, "canvas#a08a5e@0.3", caps=False) for i in range(4)]
    from heraldry import hang as royal_hang  # noqa: E402
    royal_hang(kit, "i.great", (-3.42, -4.62, L[3] + 0.5), 1.8, 5.6, math.pi, "s.3.4", 3, SET, 5)

    # The pigeon post. Fourteen were sent out with orders. All of them live here, so that is where they flew.
    GREY = ("paint#8b9097@0.2", "paint#6f757d@0.2", "paint#c9c6be@0.2", "paint#7a5a4c@0.2")
    def pigeon(m, x, y, z, t, mat, paper=True, size=1.0):
        f = lab.Frame(x, y, t); q = lambda u, v, w: (*f(u * size, v * size), z + w * size); ring = lambda v, w, r, n=6: [q(r * math.cos(i * 6.283 / n), v, w + r * 1.05 * math.sin(i * 6.283 / n)) for i in range(n)]
        rs = [ring(-0.2, 0.13, 0.015), ring(-0.1, 0.13, 0.055), ring(0.02, 0.14, 0.075), ring(0.1, 0.18, 0.05), ring(0.13, 0.24, 0.034), ring(0.16, 0.265, 0.03), ring(0.19, 0.26, 0.004)]
        for i, (a, e) in enumerate(zip(rs, rs[1:])):
            c = [sum(p[k_] for p in a + e) / 12 for k_ in range(3)]
            for j in range(6): g = [a[j], a[(j + 1) % 6], e[(j + 1) % 6], e[j]]; m.face(g, ("paint#3f5a50@0.1" if i in (3, 4) else mat), tuple(sum(p[k_] for p in g) / 4 - c[k_] for k_ in range(3)))
        m.face([q(-0.035, -0.32, 0.12), q(0.035, -0.32, 0.12), q(0.03, -0.12, 0.17), q(-0.03, -0.12, 0.17)], mat, (0, 0, 1)); [m.beam(q(o * 0.025, 0.0, 0.08), q(o * 0.025, 0.01, 0.0), 0.01, 0.01, "paint#b0543f@0.1", caps=False) for o in (-1, 1)]
        if paper: m.tube(q(-0.03, -0.005, 0.03), q(-0.03, -0.005, 0.065), 0.014, PAPER, 6)
    def nests(m, w, d, hh):
        """Fifteen nest boxes. One is empty: it has no name on it yet."""
        nx, ny = 5, 3; m.upright([(-w / 2, -hh / 2), (w / 2, -hh / 2), (w / 2, hh / 2), (-w / 2, hh / 2)], -d / 2 + 0.02, TIMBERY, 1); m.upright([(-w / 2, -hh / 2), (w / 2, -hh / 2), (w / 2, hh / 2), (-w / 2, hh / 2)], -d / 2, TIMBERY, -1); [m.box((-w / 2 + w * i / nx - 0.012, -d / 2, -hh / 2), (-w / 2 + w * i / nx + 0.012, d / 2, hh / 2), STACK, "z- y-") for i in range(nx + 1)]; [m.box((-w / 2, -d / 2, -hh / 2 + (hh - 0.03) * j / ny), (w / 2, d / 2, -hh / 2 + (hh - 0.03) * j / ny + 0.025), STACK, "y-") for j in range(ny + 1)]
        for n in range(15):
            i, j = n % nx, n // nx; x, z = -w / 2 + w * (i + 0.5) / nx, -hh / 2 + (hh - 0.03) * j / ny + 0.025; m.box((x - w / nx / 2 + 0.012, d / 2 - 0.02, z), (x + w / nx / 2 - 0.012, d / 2, z + 0.07), TIMBERY, "z- x- x+"); m.box((x - 0.12, -0.1, z), (x + 0.12, 0.1, z + 0.03), "canvas#b99b5f@0.4", "z-")
            if n != 11 and n % 4 != 3: pigeon(m, x + rn.uniform(-0.03, 0.03), 0.0, z + 0.03, rn.uniform(-0.9, 0.9), GREY[n % 4])
    k = 3; ob("nests", E, 4.0, 2.75, k, 2.4, 0.45, 1.5, nests, math.pi / 2, SET, z=L[k] + 0.55, supports="e.3.4")
    def wire(name, a, e, hh=2.2, gate=None):
        l = math.dist(a, e); t = math.atan2(e[1] - a[1], e[0] - a[0]); p = kit.panel(name, "rail", "railing", ((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, L[k] + hh / 2), t, 0, (l, hh, 0.05), k, set=SET, health=60); m = p.mesh(None, True); w = l / 2; [m.box((x - 0.02, -0.02, -hh / 2), (x + 0.02, 0.02, hh / 2), TIMBERY, "z-") for x in (-w + 0.02, w - 0.02)]; [m.box((-w, -0.02, z), (w, 0.02, z + 0.05), TIMBERY) for z in (-hh / 2, -0.03, hh / 2 - 0.05)]
        n = round(l / 0.16); [m.beam((-w + l * i / n, 0, -hh / 2), (-w + l * i / n, 0, hh / 2), 0.006, 0.006, ZINC, caps=False) for i in range(1, n)]; [m.beam((-w, 0, -hh / 2 + 0.2 * i), (w, 0, -hh / 2 + 0.2 * i), 0.006, 0.006, ZINC, caps=False) for i in range(1, 11)]
    wire("coop.0", (0.3, 1.35), (2.35, 1.35)); wire("coop.1", (3.55, 1.35), (4.24, 1.35)); wire("coop.2", (0.3, 1.35), (0.3, 4.1)); mark(E, 2.95, 1.35, 1.2, 2.0, k)
    perch = kit.panel("perch", "rail", "woodPost", (1.9, 3.55, L[k] + 0.62), 0, 0, (2.6, 1.24, 0.06), k, set=SET, health=40); m = perch.mesh((1.9, 3.55, L[k]), True); m.tube((-1.3, 0, 1.2), (1.3, 0, 1.2), 0.022, TIMBERY, 6); [m.beam((x, 0, 0), (x, 0, 1.2), 0.04, 0.04, TIMBERY, caps=False) for x in (-1.2, 1.2)]
    for i, (x, t) in enumerate(((-1.0, 0.1), (-0.72, 3.2), (-0.1, -0.1), (0.95, 0.2))): pigeon(m, x, 0, 1.222, t, GREY[(i + 1) % 4])
    m = on(E, 1.6, 2.4, k); [pigeon(m, x, y, L[k], t, GREY[i % 4], i == 0) for i, (x, y, t) in enumerate(((1.3, 2.4, 0.7), (1.75, 2.15, 2.6)))]; [m.face([(x + 0.012, y, L[k] + 0.005), (x, y + 0.012, L[k] + 0.005), (x - 0.012, y, L[k] + 0.005), (x, y - 0.012, L[k] + 0.005)], "paint#d3b36a@0.2", (0, 0, 1)) for x, y in [(rn.uniform(0.9, 2.2), rn.uniform(1.8, 2.8)) for _ in range(40)]]
    ob("grain", E, 0.75, 3.6, k, 0.6, 0.5, 0.62, lambda m, w, d, hh: (loft(m, (0, 0, -hh / 2), [(0, 0.24, 0.2), (0.25, 0.28, 0.23), (0.5, 0.22, 0.19), (0.62, 0.24, 0.2)], "canvas#b6a276@0.3", 9), m.face([(0.2 * math.cos(i * 0.8976), 0.17 * math.sin(i * 0.8976), hh / 2 - 0.05) for i in range(7)], "paint#d3b36a@0.2", (0, 0, 1))), set_=SET)
    def tally(m, w, d, hh):
        """The clerk's table: strips of thin paper, a rack of quills, and the board with the result."""
        t = -hh / 2 + 0.78; m.box((-w / 2, -d / 2, t - 0.05), (w / 2, d / 2 - 0.06, t), PLY); [m.box((x - 0.035, y - 0.035, -hh / 2), (x + 0.035, y + 0.035, t - 0.05), PLY, "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1) for y in (-d / 2 + 0.08, d / 2 - 0.14)]
        m.box((-w / 2 + 0.05, d / 2 - 0.06, -hh / 2 + 0.4), (w / 2 - 0.05, d / 2 - 0.02, hh / 2), "paint#23332b@0.3"); y = d / 2 - 0.064
        for i, (a, e) in enumerate((("SENT", "14"), ("BACK", "14"), ("ANSWERS", "0"))): z = hh / 2 - 0.27 - i * 0.24; m.text(a, (-w / 2 + 0.5, y, z), 0.13, PAPER, 0.003, right=(1, 0, 0), fit=0.8); m.text(e, (w / 2 - 0.28, y, z), 0.13, PAPER, 0.003, right=(1, 0, 0), fit=0.36)
        for i in range(9): x, q = rn.uniform(-w / 2 + 0.1, w / 2 - 0.2), rn.uniform(-d / 2 + 0.08, d / 2 - 0.2); m.box((x, q, t), (x + 0.12, q + 0.03, t + 0.003), PAPER, "z-")
        for i in range(6): m.tube((-0.4 + i * 0.05, 0.05, t + 0.012), (-0.4 + i * 0.05, 0.1, t + 0.012), 0.012, GOLD, 6)
    ob("tally", E, 1.15, 0.93, k, 1.6, 0.7, 1.85, tally, 0.0, SET); kit.light((2.2, 2.6, L[k] + 2.4), "#ffd08a", 420, 6, "occupied")
