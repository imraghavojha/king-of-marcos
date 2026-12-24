"""Elliott Hall A, 1963, once a hall of residence, now offices of the housing service. python3 tools/city/heroes/west-elliott-a/model.py

x points uphill to Elliott C, y along the house. What is surveyed and what is guessed stands in NOTES.md; the twin of this house and the
shared shell are in ../west-kit/elliott.py."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent / "west-kit"))
from elliott import *  # noqa: E402,F403

E = Elliott(HERE, 1, 21.855, [0.75, 4.05, 7.35], 10.65, "brickRed#94604a@0.4", "A", "paint#6b2a2c@0.25", "paint#c9b48c@0.15",
    cover=[("vvvccccccv", "vvvvvccccc"), ("cccccccccc", "cccvvcvvcc"), ("cccccccccc", "cccvvccccc")])  # c carpet, v tiles, bay by bay, gallery side and back
f, kit, s, h, G, Y = E.fit, E.kit, E.s, E.h, E.F[0], E.Y
office = lambda seed, **k: (lambda box, n: f.office(box, n, outer(E, box), seed, **k)); use = lambda fill, *a, **k: (lambda box, n: fill(E, box, n, *a, **k))


# ---- The room of 1963: what nobody else has. One bay is kept as the first students found it, behind a cord.
def sixty_three(box, k):
    lo, hi, d = ends(E, box); z = E.F[k]; F, w, dd = front(box, outer(E, box)); m = f.on(k, *F(0, 1)); BLANKET = ("canvas#8a3b2a@0.3", "canvas#c08a32@0.3", "canvas#3f5e63@0.3")
    def bed(cloth):
        def draw(q, a, e, t):
            for x in (-a / 2 + 0.03, a / 2 - 0.03): [q.box((x - 0.025, y - 0.025, -t / 2), (x + 0.025, y + 0.025, t / 2 + (0.35 if x < 0 else 0.1)), "steel#7d6f5a@0.3") for y in (-e / 2 + 0.03, e / 2 - 0.03)]
            q.box((-a / 2, -e / 2, t / 2 - 0.24), (a / 2, e / 2, t / 2 - 0.18), "steel#7d6f5a@0.3"); q.box((-a / 2 + 0.05, -e / 2 + 0.02, t / 2 - 0.18), (a / 2 - 0.05, e / 2 - 0.02, t / 2 - 0.02), "canvas#d8d0bd@0.2", "z-"); q.box((-a / 2 + 0.55, -e / 2, t / 2 - 0.2), (a / 2 - 0.04, e / 2, t / 2), cloth, "z-"); q.box((-a / 2 + 0.08, -0.28, t / 2 - 0.03), (-a / 2 + 0.48, 0.28, t / 2 + 0.08), "canvas#e6dfcf@0.15", "z-")
            for i in range(3): q.box((-a / 2 + 0.75 + i * 0.42, -e / 2 - 0.004, t / 2 - 0.2), (-a / 2 + 0.87 + i * 0.42, e / 2 + 0.004, t / 2 + 0.004), BLANKET[(i + 1) % 3], "z-")
        return draw
    for G_, c in ((lo, BLANKET[0]), (hi, BLANKET[1])): f.thing("bed", G_, 0.45 if G_ is lo else -0.45, -0.5, k, 1.95, 0.85, 0.55, bed(c), "woodPost")
    f.thing("desk", Frame(*F(0, 0.33), F.angle + math.pi), 0, 0, k, 1.25, 0.52, 0.75, lambda q, a, e, t: (plain_table()(q, a, e, t), q.box((-0.5, -0.1, t / 2), (-0.12, 0.2, t / 2 + 0.12), "paint#5f7f78@0.2", "z-"), q.lathe([(0.0, 0.125), (0.14, 0.125), (0.14, 0.13), (0, 0.13)], (-0.31, 0.05, t / 2), "paint#17181a@0.1", 14), q.lathe([(0.08, 0), (0.05, 0.1), (0.06, 0.16), (0.075, 0.2), (0.05, 0.36), (0.02, 0.4), (0, 0.4)], (0.42, 0.08, t / 2), "paint#e0703a@0!0.35", 10)))
    chair(m, F, 0.15, 0.95, z, 0.2, shell="planks#8f6a42@0.2", pad="planks#8f6a42@0.2"); F.box(m, (-0.95, 1.15, z), (0.95, 2.75, z + 0.012), "carpet#a4682f@0.35", "z-"); [F.box(m, (-0.95 + 0.2 * i, 1.15 + 0.2 * i, z + 0.012 + 0.002 * i), (0.95 - 0.2 * i, 2.75 - 0.2 * i, z + 0.014 + 0.002 * i), ("carpet#6b2a2c@0.35", "carpet#d2a552@0.35")[i % 2], "z-") for i in range(1, 4)]
    for a in (-0.75, 0.75): F.box(m, (a - 0.03, dd - 0.95, z), (a + 0.03, dd - 0.89, z + 0.95), "steel#a88a48@0.1", "z-")
    pts = [F(-0.75 + 0.25 * i, dd - 0.92, z + 0.88 - 0.16 * (1 - ((i - 3) / 3) ** 2)) for i in range(7)]; [m.tube(p, q, 0.016, "canvas#6b1f28@0.2", 5, caps=False) for p, q in zip(pts, pts[1:])]
    f.notice(lo, -1.2, k, ("THIS ROOM", "IN 1963"), ("TWO STUDENTS", "ONE TELEPHONE", "FOR THIRTY", "LIGHTS OUT", "AT ELEVEN")); f.notice(hi, 1.25, k, ("HOMECOMING", "1963"), ("PARADE AT TEN", "DANCE AT EIGHT"), field="paint#d9a94e@0.2", ink="paint#7a2a1e@0.15"); pennant = lambda G_, u: G_ and m.face([G_(u, -0.012, z + 1.95), G_(u, -0.012, z + 1.6), G_(u + 0.85, -0.012, z + 1.775)], "canvas#501214@0.2", G_.way(0, -1)); pennant(lo, 0.0); pennant(hi, -0.9)
    f.lines(F, w, dd, k, 500, rows=1, step=4, share=1)


def laundry(box, k):
    """Eight machines and a folding table; the only laundry still running on the hill."""
    lo, hi, d = ends(E, box); F, w, dd = front(box, outer(E, box)); z = E.F[k]
    def machine_(kind):
        def draw(q, a, e, t):
            body = "paint#e2e0d8@0.15"; q.box((-a / 2, -e / 2, -t / 2), (a / 2, e / 2, t / 2), body, "z-"); q.upright([(-a / 2 + 0.02, t / 2 - 0.16), (a / 2 - 0.02, t / 2 - 0.16), (a / 2 - 0.02, t / 2 - 0.03), (-a / 2 + 0.02, t / 2 - 0.03)], -e / 2 - 0.002, "paint#8f9496@0.1", -1)
            for r_, mat, o in ((0.22, "steel#a9acad@0.1", 0.004), (0.17, "paint#23282b@0.05", 0.008)): q.face([(r_ * math.cos(i * math.pi / 8), -e / 2 - o, -0.08 + r_ * math.sin(i * math.pi / 8)) for i in range(16)], mat, (0, -1, 0))
            q.box((a / 2 - 0.14, -e / 2 - 0.02, t / 2 - 0.12), (a / 2 - 0.06, -e / 2, t / 2 - 0.06), IRON, "y+"); (q.box((-a / 2 + 0.06, -e / 2 - 0.012, t / 2 - 0.12), (-a / 2 + 0.2, -e / 2, t / 2 - 0.06), "paint#c96a3a@0!0.4", "y+") if kind else None)
        return draw
    for G_, m_ in ((lo, 4), (hi, 4)):
        for i in range(m_): f.thing("washer", G_, (i - 1.5) * 0.72, -0.36, k, 0.68, 0.66, 0.95 if G_ is lo else 1.0, machine_((i + m_) % 3 == 0), "metalSheet")
    for i in range(4): hi_z = z + 1.02; q = f.on(k, *hi((i - 1.5) * 0.72, -0.9)); a = (i - 1.5) * 0.72; hi.box(q, (a - 0.34, -0.68, hi_z), (a + 0.34, -0.03, hi_z + 0.92), "paint#dcdad1@0.15"); q.face([hi(a + 0.24 * math.cos(j * math.pi / 8), -0.684, hi_z + 0.5 + 0.24 * math.sin(j * math.pi / 8)) for j in range(16)], "paint#23282b@0.05", hi.way(0, -1))
    f.thing("table", Frame(*F(0, dd / 2 + 0.1), F.angle), 0, 0, k, w - 4.4 if w > 6 else 1.8, 0.8, 0.9, lambda q, a, e, t: (plain_table(LAMINATE, STEELY)(q, a, e, t), [q.box((x, -0.18, t / 2), (x + 0.34, 0.16, t / 2 + 0.05 * (1 + i % 3)), ("canvas#d9d3c4@0.2", "canvas#6f8794@0.2", "canvas#8a3b3a@0.2")[i % 3], "z-") for i, x in enumerate((-a / 2 + 0.15, -0.2, a / 2 - 0.55))]))
    f.notice(lo, 1.85 if d > 4 else -1.6, k, ("LAUNDRY",), ("75 CENTS", "EMPTY YOUR POCKETS")) if d > 4 else None; f.lines(F, w, dd, k, 900, rows=2, share=1)


def mail(box, k):
    lo, hi, d = ends(E, box); F, w, dd = front(box, outer(E, box)); r = random.Random(5)
    def holes(m, a, e, t):
        m.box((-a / 2, -e / 2 + 0.01, -t / 2), (a / 2, e / 2, t / 2), "steel#a08a58@0.2", "z-"); n = round(a / 0.19)
        for i in range(n):
            for j in range(9): x, y = -a / 2 + (i + 0.5) * a / n, -t / 2 + 0.35 + j * (t - 0.4) / 9; m.upright([(x - 0.08, y), (x + 0.08, y), (x + 0.08, y + (t - 0.4) / 9 - 0.02), (x - 0.08, y + (t - 0.4) / 9 - 0.02)], -e / 2, "steel#b79d64@0.15" if r.random() > 0.05 else "paint#1d1814@0.2", -1); m.upright([(x - 0.012, y + 0.07), (x + 0.012, y + 0.07), (x + 0.012, y + 0.1), (x - 0.012, y + 0.1)], -e / 2 - 0.002, "paint#3a2f1c@0.2", -1)
    f.thing("letterboxes", lo, 0, -0.19, k, d - 1.2, 0.36, 2.0, holes, "metalSheet"); f.thing("counter", Frame(*hi(0.2, -1.3), hi.angle), 0, 0, k, d - 1.7, 0.6, 1.02, lambda m, a, e, t: (m.box((-a / 2, -e / 2, -t / 2), (a / 2, e / 2, t / 2 - 0.05), OAK, "z-"), m.box((-a / 2 - 0.03, -e / 2 - 0.05, t / 2 - 0.05), (a / 2 + 0.03, e / 2, t / 2), LAMINATE), m.box((-0.5, -0.1, t / 2), (-0.1, 0.2, t / 2 + 0.12), "steel#8d9092@0.1", "z-"))); f.thing("rack", hi, 0.2, -0.29, k, d - 1.4, 0.5, 1.8, shelving(77), "metalSheet"); f.lines(F, w, dd, k, 900, rows=1, share=1)


meet = lambda seed: (lambda box, k: f.meeting(box, k, "y-", seed))
E.rooms(0, [(1, 1, sixty_three, "101", "ROOM OF 1963"), (2, 3, mail, "102", "MAIL"), (4, 4, office(4), "104", None), (5, 5, use(lounge, 3), "105", "WAITING"), (6, 7, lambda box, k: f.office(box, k, outer(E, box), 7, people=3, visitors=2), "106", "HOUSING"), (8, 8, office(9), "108", None), (9, 9, office(10), "109", None), (10, 10, use(store, 2), "110", "STORE")],
        [(1, 2, laundry, "121", "LAUNDRY"), (3, 3, use(washroom("M")), "123", "MEN"), (4, 4, use(washroom("W")), "124", "WOMEN"), (5, 5, use(kitchenette), "125", "KITCHEN"), (6, 7, lambda box, k: f.office(box, k, outer(E, box), 14, people=3), "126", "KEYS AND REPAIRS"), (8, 9, meet(2), "128", "MEETING"), (10, 10, office(16), "130", None, "shut")])
E.rooms(1, [(1, 1, office(21), "201", None), (2, 2, office(22), "202", None), (3, 4, lambda box, k: f.office(box, k, outer(E, box), 23, people=3, visitors=2), "203", "ROOM CHANGES"), (5, 5, use(lounge, 6, "canvas#5a4a6a@0.25"), "205", "LOUNGE"), (6, 6, office(26), "206", None, "shut"), (7, 7, office(27), "207", None), (8, 8, office(28), "208", None), (9, 10, lambda box, k: f.office(box, k, outer(E, box), 29, people=2, visitors=2), "209", "ACCOUNTS")],
        [(1, 1, office(31), "221", None), (2, 3, meet(4), "222", "MEETING"), (4, 4, use(washroom("W")), "224", "WOMEN"), (5, 5, use(kitchenette), "225", "KITCHEN"), (6, 6, office(36), "226", None), (7, 8, use(store, 4), "227", "FILES"), (9, 9, office(39), "229", None, "shut"), (10, 10, office(40), "230", None)])
E.rooms(2, [(j, j, office(40 + j), f"3{j:02d}", None, "shut" if j == 4 else "open") for j in range(1, 6)] + [(6, 7, use(lounge, 9), "306", "READING"), (8, 8, office(48), "308", None), (9, 9, office(49), "309", None), (10, 10, office(50), "310", None)],
        [(1, 2, lambda box, k: f.office(box, k, outer(E, box), 51, people=3, visitors=0), "321", "PLANNING"), (3, 3, office(53), "323", None), (4, 4, use(washroom("M")), "324", "MEN"), (5, 5, use(store, 6), "325", "STORE"), (6, 6, office(56), "326", None), (7, 7, office(57), "327", None, "shut"), (8, 10, meet(8), "328", "TRAINING")])
E.rails([0, 5, 8, 11]); surrounds(E, "A")
for k in range(3):  # what hangs in the corridor
    for v, side_, y, kind in ((CORR0 + 0.08, "back", -3.2, 0), (CORR1 - 0.08, "gallery", 3.6, 1), (CORR0 + 0.08, "back", 10.45, 2), (CORR1 - 0.08, "gallery", -10.65, 0)):
        F = wall("x-" if side_ == "back" else "x+", E.x(v), y); f.cork(F, 0, k, 1.3, 0.9, k * 7 + kind + 3) if kind == 0 else f.notice(F, 0, k, (("QUIET HOURS",), ("MOVE OUT DAY",), ("FIRE DRILL",))[(k + kind) % 3], (("TEN TO SEVEN",), ("RETURN YOUR KEY", "BY DECEMBER 19"), ("MEET ON THE LAWN", "NOT ON THE STAIRS"))[(k + kind) % 3])

exec(compile((HERE / "outside.py").read_text(), "outside.py", "exec"))
