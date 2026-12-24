"""The shade house c30460, black cloth on poles over the nursery's trees, and c36008, the house that has only its hoops yet."""
from glass import *

CLOTH, CLOTH2 = "canvas#2a2f2e@0.45", "canvas#343a38@0.5"


def everything(): shade(); hoops()


def shade():
    """The poles stand on the slope, the cloth hangs level. Two sides are rolled up for the winter."""
    F = SHADE; top = 4.55; cols, rows = 4, 2; du, dv = SL / cols, SW / rows; post = {}
    for i in range(cols + 1):
        for j in range(rows + 1):
            u, v = min(max(du * i, 0.05), SL - 0.05), min(max(dv * j, 0.05), SW - 0.05); g = land(*F(u, v)); p = KIT.panel(f"s.post{i}{j}", "column", "woodPost", F(u, v, (LOW + top) / 2), 0.0, 0.0, (0.12, top - LOW, 0.12), 0); post[i, j] = p; m = p.mesh(F(u, v, 0)); m.tube((0, 0, g - 0.1), (0, 0, top - 0.02), 0.055, "planks#8d8671@0.5", 6)
            if i < cols: m.beam((0, 0, top - 0.05), (du, 0, top - 0.05), 0.012, 0.012, GALV, caps=False)
            if j < rows: m.beam((0, 0, top - 0.05), (0, dv, top - 0.05), 0.012, 0.012, GALV, caps=False)
    for i in range(cols):
        for j in range(rows):  # the cloth sags between the wires
            if (i, j) == (2, 0): continue  # torn off by the last storm
            p = KIT.panel(f"s.cloth{i}{j}", "roof", "metalSheet", F(du * (i + 0.5), dv * (j + 0.5), top), 0.0, 0.0, (du, dv, 0.04), 1, surface="wood", health=20, supports=",".join(post[a, b].name for a, b in ((i, j), (i + 1, j), (i, j + 1), (i + 1, j + 1))), need=0.5); m = p.mesh(); n = 4
            rows_ = [[(du * (a / n - 0.5), dv * (b / n - 0.5), -0.16 * math.sin(math.pi * a / n) * math.sin(math.pi * b / n) - 0.02 * roll(i, j, a, b)) for a in range(n + 1)] for b in range(n + 1)]; m.grid(rows_, CLOTH, (0, 0, 1)); m.grid([[(x, y, z - 0.012) for x, y, z in r] for r in rows_], CLOTH, (0, 0, -1))
    sides = [("w", (0, 0), (0, SW), 2), ("n", (0, SW), (SL, SW), 4), ("e", (SL, SW), (SL, 0), 2)]
    for tag, a, b, n in sides:
        f = Facade(KIT, "s", F(*a), F(*b))
        for k, (s0, s1) in enumerate(spread(0, f.length, f.length / n)):
            up = (tag, k) in (("n", 1), ("n", 2), ("e", 0)); g0, g1 = land(*f.point(s0)[:2]), land(*f.point(s1)[:2]); foot = top - 0.55 if up else min(g0, g1)
            p = f.panel(f"s.{tag}{k}", s0, s1, foot, top - 0.05, "metalSheet", 0.05, 1, kind="partition", out=0.025, surface="wood", health=20, supports=",".join(q.name for q in post.values() if any(math.dist(q.center[:2], f.point(s)[:2]) < 0.35 for s in (s0, s1)))); m = f.mesh(p)
            if up: m.tube((s0 + 0.05, 0.03, top - 0.3), (s1 - 0.05, 0.03, top - 0.34), 0.13, CLOTH2, 8)
            else:
                e = 7; line = [(s0 + (s1 - s0) * i / e, (g0 + (g1 - g0) * i / e) + 0.04 + 0.12 * roll(tag, k, i), 0.05 * math.sin(i * 2.2)) for i in range(e + 1)]
                for (x0, z0, o0), (x1, z1, o1) in zip(line, line[1:]):
                    for o, w in ((0.0, 1), (-0.012, -1)): m.face([(x0, o0 + o, z0), (x1, o1 + o, z1), (x1, o, top - 0.06), (x0, o, top - 0.06)], pick((CLOTH, CLOTH2), tag, k, x0), (0, w, 0))
    KIT.place("Outside", "Shade house", (*F(6, 2.9), land(*F(6, 2.9))), "black cloth on poles, two sides rolled up, trees in pots under it")


def hoops():
    """Seven hoops of steel pipe, base boards, the door frames of one end. The film lies rolled up beside it."""
    F = HOOP; n = 7; r = HW_ / 2; g = lambda u, v: land(*F(u, v)); base = max(g(0, 0), g(0, HW_)) * 0.5 + 0.35; top = HR
    for i in range(n):
        u = 0.05 + (HL - 0.1) * i / (n - 1)
        for s, v in ((1, 0.06), (-1, HW_ - 0.06)):
            gz = g(u, v); p = KIT.panel(f"t.hoop{i}{'a' if s > 0 else 'b'}", "column", "steelColumn", F(u, v, (LOW + 2.4) / 2), 0.0, 0.0, (0.08, 2.4 - LOW, 0.08), 0, health=160); m = p.mesh(F(u, v, 0)); pts = [(0, 0, gz - 0.1), (0, 0, 1.9)] + [(0, s * (r - 0.06) * (1 - math.cos(a)), 1.9 + (top - 1.9) * math.sin(a)) for a in (0.35, 0.7, 1.1, math.pi / 2)]
            for a, b in zip(pts, pts[1:]): m.tube(a, b, 0.03, GALV, 4, caps=False)
            if i < n - 1:
                d = (HL - 0.1) / (n - 1); z2 = g(u + d, v)
                if not (s > 0 and i == 3): m.beam((0, -s * 0.05, gz + 0.12), (d, -s * 0.05, z2 + 0.12), 0.04, 0.3, PINEWOOD)
                m.tube((0, 0, 1.9), (d, 0, 1.9), 0.02, GALV, 4, caps=False)
                if s > 0 and i != 4: m.tube((0, r - 0.06, top), (d, r - 0.06, top), 0.024, GALV, 5, caps=False)
    for k, v in enumerate((r - 0.75, r + 0.75)): p, m = planted(f"t.jamb{k}", F(HL - 0.05, v), g(HL, v), (0.09, 0.09, 2.3 + 0.8 - g(HL, v)), "woodPost", kind="column"); h = 3.1 - g(HL, v); m.box((-0.045, -0.045, 0), (0.045, 0.045, h), PINEWOOD, "z-"); (m.box((-0.045, 0, h - 0.6), (0.045, 1.5, h - 0.5), PINEWOOD) if k == 0 else None)
    # The film, still on its roll, and pipe left over.
    u, v = 6.0, -0.9; p, m = planted("t.film", F(u, v), g(u, v), (3.4, 0.42, 0.42), "metalSheet", turn=0.06); m.tube((-1.7, 0, 0.2), (1.7, 0, 0.2), 0.2, "paint#d5dcda@0.25", 10); [m.tube((s * 1.7, 0, 0.2), (s * 1.95, 0, 0.2), 0.05, "canvas#a98a5c@0.3", 6) for s in (-1, 1)]
    u, v = 9.7, -0.95; p, m = planted("t.pipes", F(u, v), g(u, v), (3.2, 0.5, 0.3), "metalSheet", turn=-0.04)
    for i in range(9): m.tube((-1.6 + 0.1 * roll("pp", i), -0.2 + 0.09 * (i % 5), 0.05 + 0.09 * (i // 5)), (1.5 + 0.12 * roll("pq", i), -0.2 + 0.09 * (i % 5), 0.05 + 0.09 * (i // 5)), 0.03, GALV, 5)
    for i, uu in enumerate((2.95, 6.5, 10.05)):  # beds dug already, covered with straw
        for s, vv in enumerate((1.35, 4.75)):
            if (i, s) == (2, 1): continue
            gz = g(uu, vv); p, m = planted(f"t.bed{i}{s}", F(uu, vv), gz - 0.05, (3.3, 1.2, 0.36), "woodDoor"); m.box((-1.65, -0.6, 0), (1.65, 0.6, 0.33), RAW, "z- z+"); m.grid([[(-1.6 + 3.2 * a / 5, -0.55 + 1.1 * b / 3, 0.3 + 0.07 * roll(i, s, a, b)) for a in range(6)] for b in range(4)], pick(("canvas#b39a63@0.5", SOIL), i, s, "straw"), (0, 0, 1), smooth=False)
    KIT.place("Outside", "The unfinished house", (*F(6, r), g(6, r)), "hoops without film: no cover from sight")
