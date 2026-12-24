"""Elliott Hall B, 1963, the upper of the twins, now the languages and the help desk. python3 tools/city/heroes/west-elliott-b/model.py

x points uphill (east), y along the house; the gallery looks down on Elliott C at -x. What is surveyed and what is guessed stands in
NOTES.md; the twin of this house and the shared shell are in ../west-kit/elliott.py."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent / "west-kit"))
from elliott import *  # noqa: E402,F403

E = Elliott(HERE, -1, 21.73, [0.12, 3.42, 6.72], 9.9, "paint#5c7f7e@0.35", "B", "paint#2f5a5e@0.25", "paint#aebcae@0.15",
    cover=[("cccvvccccc", "vvvvccvccc"), ("ccccccvccc", "ccccvvvvcc"), ("cccccccccc", "cvvvvccccc")], tones=("paint#b9c9c4@0.12", "paint#d8c08c@0.12", "paint#c4c0cc@0.12", "paint#a9b99a@0.12"))
f, kit, s, h, G, Y = E.fit, E.kit, E.s, E.h, E.F[0], E.Y
office = lambda seed, **k: (lambda box, n: f.office(box, n, outer(E, box), seed, **k)); use = lambda fill, *a, **k: (lambda box, n: fill(E, box, n, *a, **k)); meet = lambda seed, side="y-": (lambda box, k: f.meeting(box, k, side, seed))

# ---- The languages: seven clocks and the map of the world with a thread for every student who is away.
LANDS = [  # rough coasts, degrees east and north
    [(-165, 62), (-155, 71), (-125, 70), (-95, 72), (-80, 63), (-94, 58), (-80, 52), (-65, 60), (-55, 51), (-70, 43), (-81, 31), (-81, 25), (-90, 30), (-97, 26), (-94, 17), (-83, 9), (-105, 20), (-117, 33), (-124, 47), (-140, 59)],
    [(-78, 9), (-61, 10), (-50, 0), (-35, -7), (-41, -22), (-58, -38), (-68, -54), (-74, -45), (-70, -18), (-81, -5)], [(-52, 60), (-42, 60), (-22, 70), (-30, 83), (-60, 82), (-68, 76)],
    [(-10, 36), (-9, 43), (-1, 48), (8, 54), (6, 60), (14, 68), (28, 71), (60, 69), (72, 73), (105, 78), (140, 73), (180, 69), (163, 60), (156, 52), (140, 58), (136, 45), (127, 38), (120, 30), (108, 20), (105, 9), (98, 16), (90, 22), (80, 14), (77, 8), (72, 20), (57, 26), (56, 18), (44, 13), (34, 29), (36, 36), (27, 37), (22, 38), (13, 44), (3, 42)],
    [(-17, 15), (-6, 35), (10, 37), (32, 31), (43, 11), (51, 12), (40, -5), (35, -20), (20, -35), (13, -18), (9, 3), (-8, 5)], [(114, -22), (131, -12), (142, -11), (153, -27), (147, -39), (137, -34), (116, -34)], [(131, 33), (141, 37), (143, 44), (136, 36)], [(96, 5), (106, -6), (118, -9), (118, 2), (109, 2)], [(-6, 50), (2, 52), (-3, 58), (-6, 56)], [(44, -24), (50, -15), (47, -25)]]


def world(F, k, u, w):
    m, z, high = f.on(k, *F(u, -0.4)), E.F[k] + 0.95, w * 0.47; at = lambda e, n: (u + e / 360 * w, z + (n + 57) / 143 * high); F.box(m, (u - w / 2 - 0.05, -0.03, z - 0.05), (u + w / 2 + 0.05, 0, z + high + 0.05), DARKOAK, "y+"); patch(m, F, u - w / 2, z, u + w / 2, z + high, -0.031, "paint#7fa3b3@0.1")
    for i, land_ in enumerate(LANDS): flat(m, F, [at(*q) for q in land_], -0.033 - i * 0.0004, ("paint#d8c48c@0.1", "paint#a9b77c@0.1", "paint#e3ddd0@0.1", "paint#cfa978@0.1", "paint#c98f6a@0.1", "paint#c7a15a@0.1")[i % 6])
    home = at(-98, 30); r = random.Random(1963)
    for i, (e, n) in enumerate(((-0.1, 51.5), (-0.2, 5.6), (77, 28.6), (127, 37.5), (151, -34), (-77, -12), (2, 48), (13, 42), (139, 35), (-70, -33), (36, -1), (31, 30), (-99, 19), (10, 60), (106, 11))):
        q = at(e, n); m.tube(F(home[0], -0.05, home[1]), F(q[0], -0.05, q[1]), 0.0025, ("canvas#a5232a@0", "canvas#e9e4d6@0", "canvas#2f5a5e@0")[i % 3], 3, caps=False); m.lathe([(0, -0.012), (0.012, 0), (0, 0.012)], F(q[0], -0.05, q[1]), ("paint#a5232a@0", "paint#e0b13c@0")[i % 2], 6)
    small(m, "WHERE OUR STUDENTS ARE", F(u, -0.035, z + 0.05), 0.09, "paint#1f3b3f@0.1", F.way(1, 0), fit=w * 0.6)


def abroad(box, k):
    lo, hi, d = ends(E, box); F, w, dd = front(box, outer(E, box)); z = E.F[k]; inner = Frame(*F(0, dd), F.angle)
    side_ = 1 if (inner(1, 0)[1] - inner(0, 0)[1]) < 0 else -1; world(inner, k, side_ * 1.1, 3.6); m = f.on(k, *hi(0, -0.5))
    for i, (name, hour) in enumerate((("HOME", 10), ("LIMA", 11), ("LONDON", 4), ("ACCRA", 4), ("DELHI", 9.5), ("SEOUL", 1), ("SYDNEY", 3))):
        u = (i - 3) * 0.44; c = z + 2.1; ring = [hi(u + 0.16 * math.cos(j * math.pi / 8), -0.03, c + 0.16 * math.sin(j * math.pi / 8)) for j in range(16)]; hi.box(m, (u - 0.17, -0.028, c - 0.17), (u + 0.17, 0, c + 0.17), "paint#2f5a5e@0.2" if i else "paint#6b2a2c@0.2", "y+"); m.face(ring, "paint#efece2@0.05", hi.way(0, -1))
        for a, l, t in ((hour / 12, 0.085, 0.012), ((hour % 1) + 12 / 60, 0.13, 0.008)): a = math.pi / 2 - a * 2 * math.pi; flat(m, hi, [(u + math.cos(a) * l * e + math.sin(a) * t * o, c + math.sin(a) * l * e - math.cos(a) * t * o) for e, o in ((-0.15, 1), (1, 0.4), (1, -0.4), (-0.15, -1))], -0.034, "paint#1c1d1f@0")
        small(m, name, hi(u, -0.005, c - 0.3), 0.075, "paint#1f3b3f@0.1", hi.way(1, 0), fit=0.38)
    for i, u in enumerate((-w / 2 + 2.0, 0.2)): f.desk(Frame(*F(u, 1.55), F.angle), 0, 0, k, w=1.5, seed=60 + i, papers=4); f.chair(F, u - 0.35, 2.6, k, math.pi, pad="canvas#2f5a5e@0.2")
    f.thing("leaflets", hi, 0.0, -0.2, k, 2.6, 0.36, 1.25, leaflets, "woodFloor"); f.sofa(lo, -0.2, -0.5, k, 1.9, "canvas#b0803a@0.25"); f.plant(*lo(d / 2 - 0.45, -0.4), k, 1.7, 0.2, 5); f.lines(F, w, dd, k, 800, rows=3, step=3.4, share=1)


def leaflets(m, w, d, t):
    r = random.Random(4); m.box((-w / 2, d / 2 - 0.03, -t / 2), (w / 2, d / 2, t / 2), OAK); [m.box((x - 0.015, -d / 2, -t / 2), (x + 0.015, d / 2 - 0.03, t / 2), OAK) for x in (-w / 2 + 0.015, 0, w / 2 - 0.015)]
    for j in range(4):
        y = -d / 2 + j * 0.075; b = -t / 2 + 0.1 + j * 0.28; m.box((-w / 2 + 0.03, y, b - 0.02), (w / 2 - 0.03, d / 2 - 0.03, b), OAK, "x- x+")
        for i in range(9): x = -w / 2 + 0.17 + i * (w - 0.34) / 8; m.quad((x - 0.1, y + 0.02, b), (x + 0.1, y + 0.02, b), (x + 0.1, y + 0.06, b + 0.25), (x - 0.1, y + 0.06, b + 0.25), r.choice(("paint#c96a3a@0.1", "paint#3f7f8a@0.1", "paint#d9b44a@0.1", "paint#efe9da@0.1", "paint#7a3a52@0.1", "paint#5f8a55@0.1")), (0, -1, 0.1))


# ---- The help desk: rows of small booths, headsets, a board that counts who waits.
def helpdesk(box, k):
    lo, hi, d = ends(E, box); F, w, dd = front(box, outer(E, box)); z = E.F[k]; n = int((w - 1.6) / 1.35)
    def booth(m, a, e, t):
        m.box((-a / 2, -e / 2, 0.05), (a / 2, e / 2, 0.09), LAMINATE); [m.box((x - 0.02, -e / 2, -t / 2), (x + 0.02, e / 2, t / 2), "canvas#4d7472@0.3", "z-") for x in (-a / 2 + 0.02, a / 2 - 0.02)]; m.box((-a / 2, e / 2 - 0.03, -t / 2), (a / 2, e / 2, t / 2), "canvas#4d7472@0.3", "z-"); m.box((-0.3, 0.12, 0.2), (0.3, 0.15, 0.53), "paint#17191c@0.1"); m.quad((-0.28, 0.119, 0.22), (0.28, 0.119, 0.22), (0.28, 0.119, 0.51), (-0.28, 0.119, 0.51), "paint#3b6b7a@0!0.35", (0, -1, 0)); m.box((-0.04, 0.14, 0.09), (0.04, 0.2, 0.3), IRON); m.box((-0.22, -0.12, 0.09), (0.18, 0.02, 0.11), IRON, "z-")
        pts = [(0.42 + 0.09 * math.cos(i * math.pi / 5), -0.05, 0.12 + 0.1 * math.sin(i * math.pi / 5)) for i in range(6)]; [m.tube(p, q, 0.009, IRON, 4, caps=False) for p, q in zip(pts, pts[1:])]; [m.box((x - 0.02, -0.08, 0.09), (x + 0.02, -0.02, 0.15), IRON) for x in (0.33, 0.51)]; m.quad((-a / 2 + 0.12, e / 2 - 0.032, 0.3), (-a / 2 + 0.3, e / 2 - 0.032, 0.3), (-a / 2 + 0.3, e / 2 - 0.032, 0.52), (-a / 2 + 0.12, e / 2 - 0.032, 0.52), "paint#e9d98a@0.1", (0, -1, 0))
    for i in range(n):
        u = -w / 2 + 0.9 + 1.35 * (i + 0.5)
        for v, a in ((1.05, math.pi), (1.85, 0.0)): f.thing("booth", Frame(*F(u, v), F.angle + a), 0, 0, k, 1.3, 0.75, 1.3, booth); f.swivel(F, u, v + (0.75 if a == 0 else -0.62), k, a if a == 0 else math.pi, cloth="canvas#2f3f44@0.2") if a == 0 or i % 2 else None
    m = f.on(k, *hi(0, -0.5)); hi.box(m, (-0.9, -0.08, z + 1.85), (0.9, 0, z + 2.45), "paint#141618@0.1", "y+"); small(m, "WAITING", hi(-0.35, -0.085, z + 2.1), 0.13, "paint#ffb040@0!0.8", hi.way(1, 0), fit=0.85); small(m, "00", hi(0.55, -0.085, z + 2.04), 0.26, "paint#ff5030@0!0.9", hi.way(1, 0)); inner = Frame(*F(0, dd), F.angle); [f.notice(inner, -w / 2 + 2.6 + i * 2.6, k, t_, l_, field=c_, w=0.6, high=0.84) for i, (t_, l_, c_) in enumerate(((("TURN IT OFF", "AND ON"), ("THEN CALL US",), "paint#2f5a5e@0.2"), (("SMILE",), ("THEY CAN HEAR IT",), "paint#a8662c@0.2"), (("LOCK YOUR", "SCREEN"), ("EVERY TIME",), "paint#6b2a2c@0.2"), (("BACK IT UP",), ("TODAY",), "paint#3f4a45@0.2")))]; f.cork(lo, 0.2, k, 1.6, 1.0, 44); f.cabinet(lo, -1.6, k, 1, 1.0); f.lines(F, w, dd, k, 900, rows=3, step=4.0, share=1)


# ---- The darkroom: the old shower room without windows' light, red lamps, baths, prints on a line.
def darkroom(box, k):
    lo, hi, d = ends(E, box); F, w, dd = front(box, outer(E, box)); z = E.F[k]; m = f.on(k, *F(0, 1.5)); r = random.Random(12)
    for o in (-1, 1):
        for j in (0, 1): u = o * w / 4 + (j - 0.5) * E.bay * 0.5; (F.box(m, (u - 0.72, 0.02, z + 0.8), (u + 0.72, 0.05, z + 2.35), "canvas#1b1a1a@0.2") if abs(u) < w / 2 else None)
    def baths(q, a, e, t):
        q.box((-a / 2, -e / 2, t / 2 - 0.16), (a / 2, e / 2, t / 2 - 0.1), "steel#9ea2a2@0.2"); q.box((-a / 2, -e / 2, t / 2 - 0.1), (a / 2, -e / 2 + 0.03, t / 2), "steel#9ea2a2@0.2"); q.box((-a / 2, e / 2 - 0.03, t / 2 - 0.1), (a / 2, e / 2, t / 2 + 0.25), "steel#9ea2a2@0.2"); [q.box((x - 0.025, y - 0.025, -t / 2), (x + 0.025, y + 0.025, t / 2 - 0.16), STEELY, "z- z+") for x in (-a / 2 + 0.06, a / 2 - 0.06) for y in (-e / 2 + 0.06, e / 2 - 0.06)]
        for i, tone in enumerate(("paint#c23b2e@0.1", "paint#e3e0d6@0.1", "paint#4c6f86@0.1", "paint#e3e0d6@0.1")): x = -a / 2 + 0.4 + i * (a - 0.8) / 3; q.box((x - 0.26, -0.2, t / 2 - 0.09), (x + 0.26, 0.2, t / 2 - 0.02), tone, "z-"); q.quad((x - 0.23, -0.17, t / 2 - 0.018), (x + 0.23, -0.17, t / 2 - 0.018), (x + 0.23, 0.17, t / 2 - 0.018), (x - 0.23, 0.17, t / 2 - 0.018), "paint#5a2320@0.05", (0, 0, 1))
        q.box((-0.6, -e / 2 + 0.05, -t / 2 + 0.15), (0.6, e / 2 - 0.05, -t / 2 + 0.19), STEELY)
    f.thing("baths", lo, -0.2, -0.36, k, min(3.0, d - 1.2), 0.62, 0.92, baths, "metalSheet")
    def enlarger(q, a, e, t):
        q.box((-a / 2, -e / 2, -0.5), (a / 2, e / 2, -0.45), LAMINATE); [q.box((x - 0.03, -e / 2, -t / 2), (x + 0.03, e / 2, -0.5), OAK, "z- z+") for x in (-a / 2 + 0.03, a / 2 - 0.03)]
        for x in (-a / 4, a / 4): q.box((x - 0.22, -0.2, -0.45), (x + 0.22, 0.22, -0.41), "paint#d8d6cd@0.1"); q.beam((x, 0.17, -0.41), (x, 0.05, 0.55), 0.05, 0.05, STEELY); q.lathe([(0.03, -0.02), (0.09, 0.1), (0.1, 0.3), (0.06, 0.42), (0, 0.43)], (x, -0.02, 0.05), IRON, 10); q.box((x - 0.05, -0.02, 0.1), (x + 0.05, 0.12, 0.16), IRON); q.box((x + 0.24, 0.05, -0.45), (x + 0.36, 0.15, -0.35), "paint#2a2c2e@0.1", "z-")
    f.thing("enlargers", hi, -0.1, -0.36, k, min(2.4, d - 1.2), 0.6, 1.9, enlarger, "woodFloor")
    a, c = F(-w / 2 + 0.05, dd * 0.45, z + 2.2), F(w / 2 - 0.05, dd * 0.45, z + 2.2); m.tube(a, c, 0.004, "canvas#d8d2c0@0", 3, caps=False)
    for i in range(int(w / 0.36)): u = -w / 2 + 0.35 + i * 0.36; F.box(m, (u - 0.1, dd * 0.45 - 0.003, z + 1.9), (u + 0.1, dd * 0.45 + 0.003, z + 2.19), "paint#ddd9cc@0.05", "x- x+ z- z+"); tone = r.choice(("paint#4d4a48@0.2", "paint#8a8782@0.2", "paint#2f2d2c@0.2")); patch(m, F, u - 0.08, z + 1.93, u + 0.08, z + 2.15, dd * 0.45 - 0.006, tone); patch(m, Frame(*F(0, dd * 0.45), F.angle + math.pi), -u - 0.08, z + 1.93, -u + 0.08, z + 2.15, -0.006, tone)
    inner = Frame(*F(0, dd), F.angle)
    f.thing("chemicals", inner, 0.3, -0.2, k, 2.6, 0.36, 1.9, shelving(29), "metalSheet"); f.thing("drying", inner, 2.55, -0.32, k, 0.9, 0.55, 1.5, lambda q, a, e, t: ([q.box((x - 0.02, y - 0.02, -t / 2), (x + 0.02, y + 0.02, t / 2), STEELY, "z-") for x in (-a / 2 + 0.02, a / 2 - 0.02) for y in (-e / 2 + 0.02, e / 2 - 0.02)], [q.box((-a / 2, -e / 2, -t / 2 + 0.12 + i * 0.13), (a / 2, e / 2, -t / 2 + 0.13 + i * 0.13), "canvas#c9c4b4@0.3") for i in range(11)]), "metalSheet")
    f.thing("table", Frame(*F(0.2, dd * 0.5), F.angle), 0, 0, k, 2.4, 0.9, 0.88, lambda q, a, e, t: (plain_table(LAMINATE, STEELY)(q, a, e, t), q.box((-0.9, -0.25, t / 2), (-0.4, 0.25, t / 2 + 0.03), "paint#4f6a58@0.15", "z-"), q.beam((-0.9, -0.25, t / 2 + 0.05), (-0.9, 0.3, t / 2 + 0.2), 0.03, 0.03, IRON), [q.box((0.1 + i * 0.16, -0.12 + 0.05 * (i % 2), t / 2 + i * 0.004), (0.34 + i * 0.16, 0.18 + 0.05 * (i % 2), t / 2 + 0.006 + i * 0.004), ("paint#ddd9cc@0.05", "paint#8a8782@0.2")[i % 2], "z-") for i in range(5)])); f.swivel(F, -1.4, dd * 0.5 - 0.1, k, 1.2); f.notice(hi, -1.55, k, ("RED LIGHT ON",), ("KNOCK FIRST", "CLOSE THE DOOR"), field="paint#8a1f1a@0.2")
    q = f.b.above(*F(0, dd * 0.55), z); c = f.ceilings[k]; x, y = F(0, dd * 0.55)[:2]; q.box((x - 0.14, y - 0.1, c - 0.16), (x + 0.14, y + 0.1, c), IRON); q.box((x - 0.12, y - 0.08, c - 0.19), (x + 0.12, y + 0.08, c - 0.16), "paint#ff2a18@0!1.2", "z+"); kit.light((x, y, c - 0.35), "#ff2a18", 260, 6, "darkroom")


E.rooms(0, [(1, 3, abroad, "101", "STUDY ABROAD"), (4, 4, use(lounge, 13, "canvas#8a6a2a@0.25"), "104", "CONVERSATION"), (5, 5, use(kitchenette), "105", "KITCHEN"), (6, 6, office(6), "106", None), (7, 7, office(8), "107", "SPANISH"), (8, 8, office(9), "108", "GERMAN"), (9, 9, office(12), "109", None), (10, 10, office(11), "110", "FRENCH")],
        [(1, 2, darkroom, "121", "DARKROOM"), (3, 3, use(washroom("M")), "123", "MEN"), (4, 4, use(washroom("W")), "124", "WOMEN"), (5, 6, meet(12), "125", "SEMINAR"), (7, 7, use(store, 7), "127", "STORE"), (8, 10, lambda box, k: f.office(box, k, outer(E, box), 17, people=4, visitors=2), "128", "TUTORS")])
E.rooms(1, [(1, 1, office(24), "201", None), (2, 3, meet(15), "202", "SEMINAR"), (4, 4, office(25), "204", None, "shut"), (5, 5, office(27), "205", None), (6, 6, office(28), "206", None), (7, 7, use(kitchenette), "207", "KITCHEN"), (8, 8, office(30), "208", None), (9, 10, lambda box, k: f.office(box, k, outer(E, box), 32, people=2, visitors=2), "209", "MANAGER")],
        [(1, 4, helpdesk, "221", "HELP DESK"), (5, 5, use(washroom("M")), "225", "MEN"), (6, 6, use(washroom("W")), "226", "WOMEN"), (7, 8, use(store, 9), "227", "SPARE PARTS"), (9, 10, meet(19), "229", "TEAM ROOM")])
E.rooms(2, [(j, j, office(60 + j), f"3{j:02d}", None, "shut" if j == 7 else "open") for j in range(1, 7)] + [(7, 8, use(lounge, 19, "canvas#3f5a52@0.25"), "307", "READING"), (9, 9, office(71), "309", None), (10, 10, office(72), "310", None)],
        [(1, 1, office(73), "321", None), (2, 3, use(store, 12), "322", "ARCHIVE"), (4, 4, use(washroom("W")), "324", "WOMEN"), (5, 5, use(washroom("M")), "325", "MEN"), (6, 8, meet(21), "326", "SENATE"), (9, 9, office(76), "329", None), (10, 10, office(77), "330", None, "shut")])
E.rails([0, 4, 7, 11]); surrounds(E, "B")
for k in range(3):  # what hangs in the corridor
    for v, side_, y, kind in ((CORR0 + 0.08, "back", 7.1, 0), (CORR1 - 0.08, "gallery", -3.65, 1), (CORR0 + 0.08, "back", -0.45, 2), (CORR1 - 0.08, "gallery", 11.6, 0)):
        F = wall("x+" if side_ == "back" else "x-", E.x(v), y); f.cork(F, 0, k, 1.3, 0.9, k * 5 + kind + 31) if kind == 0 else f.notice(F, 0, k, (("SAY IT AGAIN",), ("PASSPORT DAY",), ("NIGHT OF FILMS",))[(k + kind) % 3], (("FREE TUTORS", "ROOM 128"), ("PHOTOGRAPHS", "ROOM 121"), ("SUBTITLED", "FRIDAYS AT EIGHT"))[(k + kind) % 3], field="paint#2f5a5e@0.2")

exec(compile((HERE / "outside.py").read_text(), "outside.py", "exec"))
