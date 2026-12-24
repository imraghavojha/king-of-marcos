"""Derrick's rooms: whose they are and what lies about in them. Runs inside model.py after everything older, so that the old panels keep their numbers.

Below: the mathematics lab, foreign languages, and the office of the building site behind the house. Second floor: three lecture halls, the town in relief,
maps. Third floor: languages. Fourth floor: whoever wanted to be left alone."""
import json

from pieces import *  # noqa: F403

R = json.loads((HERE / "relief.json").read_text()); TOPS = [z - 0.3 for z in (*L[1:], ROOF)]; X = Pieces(h, L, TOPS); T = lambda k: f"derrick{k}"; X.about = "earth"
CLAY, SAGE, SKY, SAND, ROSE, MOSS, NIGHT, STRAW, BONE = ("plaster#b98467@0.2", "plaster#93a086@0.2", "plaster#8ea3ad@0.2", "plaster#cbb489@0.2", "plaster#b88f88@0.2", "plaster#69775c@0.2", "plaster#46566a@0.2", "plaster#d0ac5c@0.2", "plaster#d8cfbd@0.2")


def boxed(m, x, y, z, w, d, hh, mat, skip="z-"): m.box((x - w / 2, y - d / 2, z), (x + w / 2, y + d / 2, z + hh), mat, skip)


def tripod(x, y, k, turn=0.0):
    """A surveyor's level on its three legs."""
    m = X.on(x, y, k); z = L[k]
    for i in range(3): a = turn + i * 2.1; m.beam((x + 0.38 * math.cos(a), y + 0.38 * math.sin(a), z), (x + 0.05 * math.cos(a), y + 0.05 * math.sin(a), z + 1.3), 0.035, 0.035, PINE, caps=False)
    m.box((x - 0.09, y - 0.07, z + 1.3), (x + 0.09, y + 0.07, z + 1.48), YELLOW); c, s = math.cos(turn), math.sin(turn); m.tube((x - 0.14 * c, y - 0.14 * s, z + 1.52), (x + 0.16 * c, y + 0.16 * s, z + 1.52), 0.035, DARK, 6)


def relief(x, y, k, w, d, name, turn=0.0, rise=0.3, high=0.72, title=None, tint=None):
    """A relief model on a heavy table, high enough to hide behind."""
    m = X.thing("relief", x, y, w + 0.2, d + 0.2, high + 0.14, k, turn, "woodDoor"); m.box((-w / 2 - 0.1, -d / 2 - 0.1, 0.1), (w / 2 + 0.1, d / 2 + 0.1, high), WALNUT, "z- z+"); m.box((-w / 2 - 0.04, -d / 2 - 0.04, 0), (w / 2 + 0.04, d / 2 + 0.04, 0.1), DARK, "z- z+")
    for (a, b, c, e) in ((-w / 2 - 0.1, -d / 2 - 0.1, w / 2 + 0.1, -d / 2), (-w / 2 - 0.1, d / 2, w / 2 + 0.1, d / 2 + 0.1), (-w / 2 - 0.1, -d / 2, -w / 2, d / 2), (w / 2, -d / 2, w / 2 + 0.1, d / 2)): m.quad((a, b, high), (c, b, high), (c, e, high), (a, e, high), WALNUT, (0, 0, 1))
    spot = X.ground(m, lambda u, v, z: (u, v, high + z), R, w, d, rise, 0.0, tint, name, coarse=3)
    if title: m.text(title, (0, -d / 2 - 0.1, high - 0.32), 0.16, "steel#c9a95c@0.15", 0.006, fit=w)
    return m, spot


def rods(m, x, y, z, n=5, long=1.6, seed=1):
    """Rolled maps standing in a crate."""
    r = random.Random(seed); boxed(m, x, y, z, 0.5, 0.5, 0.55, PINE)
    for i in range(n): u, v = r.uniform(-0.17, 0.17), r.uniform(-0.17, 0.17); m.tube((x + u, y + v, z + 0.1), (x + u * 1.5, y + v * 1.5, z + r.uniform(0.75, long)), 0.04, r.choice((PAPER, "paint#d8c89a@0.1", "paint#b9c6c4@0.1")), 4)


def crate(x, y, k, seed=1): m = X.thing("rolls", x, y, 0.55, 0.55, 0.9, k); rods(m, 0, 0, 0, 5, 1.5, seed)


def hall(k, x0, y0, x1, y1, front, cloth, floor, gaps, rows=(4, 5), seats=10, up=0.12, pitch=1.06, first=4.0, number=""):
    """A large lecture hall: two banks of folding seats, an aisle between them, broad steps at both ends of the rows. `front` w or e."""
    s = 1 if front == "w" else -1; at = (lambda v: x0 + v) if s > 0 else (lambda v: x1 - v); cy = (y0 + y1) / 2; half = seats * 0.28 + 0.95; turn = -s * Q; v, z, n = first, 0.0, 0; long = 0.0
    def step(v0, v1, z, a=-half, b=half): xa, xb = sorted((at(v0), at(v1))); return X.tier(xa, cy + a, xb, cy + b, k, z, front, floor)
    for bank, count in enumerate(rows):
        for i in range(count):
            p = step(v, v + pitch, z) if z else None
            X.row(at(v + 0.68), cy, k, turn, seats, z, cloth=cloth, gone=gaps.get(n, ()), on=p.name if p else None); v += pitch; z += up; n += 1
        if bank == 0:
            step(v, v + 1.7, z); long = v; v += 1.7
            for o in (-1, 1): a, b = sorted((o * half, o * (half + 0.32))); step(long, v, z / 2, a, b)
            z += up
    e = at(v) + s * 0.004; X.pen(p.mesh((0, 0, 0), True), lambda a, b, o: (e, cy + s * a, L[k] + b), number, 0, 0.14, z - up - 0.24, YELLOW, (s, 0, 0), 5.0)  # the number of the hall on the back of the last step
    return at, cy, half, z


# ------------------------------------------------------------------ The lower floor
def below():
    k, c = 0, T(0)
    r = Room(X, k, -23.0, -35.6, -16.08, -26.08, SAGE)  # the mathematics lab: students help students
    for i, (x, y) in enumerate(((-21.4, -31.2), (-18.4, -31.4), (-21.3, -28.3))): m = X.table(x, y, k, 1.5, 1.1, 0.1 * (i - 1), PINE); X.papers(m, 0, 0, 0.744, 5, 1.0, 0.7, i); X.chairs([(x - 0.4, y - 0.95, math.pi), (x + 0.45, y - 0.95, math.pi), (x - 0.4, y + 0.95, 0), (x + 0.4, y + 0.95, 0)][:4 - i % 2], k, seat=CLOTHS["green"])
    r.hang("board", "s", -19.6, 1.9, 1.3, 0.85, "circle", 4, 3, about="math"); r.hang("board", "e", -33.4, 2.6, 1.25, 0.9, "pythagoras", 6, 7, dark=False, about="math"); r.hang("picture", "n", -22.1, "axes", 1.1, 0.9); r.hang("board", "n", -17.6, 2.2, 1.2, 0.9, "graph", 5, 9, about="math")
    r.put("books", "e", -27.6, 0.17, w=1.6); r.put("files", "e", -28.9, 0.3, 1); X.plant(-22.6, -35.1, k, 3); r.lines(2, "x", c); X.plate(-15.92, -29.7, k, "w", "MATH LAB", "paint#a8822a@0.1"); X.big(-15.92, -33.0, k, "w", "MATH LAB", 0.34, 1.7, "paint#6b4a2c@0.1")
    r = Room(X, k, -23.0, -25.92, -16.08, -17.28, ROSE)  # Spanish, with paper flags from wall to wall
    for j in range(3):
        for i in range(2): x, y = -21.1 + 2.9 * i, -22.3 + 1.5 * j; X.table(x, y, k, 2.0, 0.5, 0, PINE); X.chairs([(x - 0.5, y + 0.6, 0), (x + 0.5, y + 0.6, 0)], k, seat=CLOTHS["red"])
    r.hang("board", "s", -17.7, 3.0, 1.25, 0.9, None, ("YO HABLO", "TU HABLAS", "EL HABLA", "NOSOTROS HABLAMOS"), 4, words="BUENOS DIAS"); r.hang("map", "e", -24.1, 2.4); r.hang("picture", "n", -17.6, "blot", 0.8, 0.6, 1.5)
    r.put("books", "n", -21.9, 0.17, w=1.6, high=1.2)
    m = X.b.above(-19.5, -21.6, L[k])
    for j in range(4):
        y = -24.6 + 2.1 * j
        for i in range(13): x = -22.9 + 0.53 * i; dip = lambda q: TOPS[k] - 0.22 - 0.35 * (1 - ((q + 19.5) / 3.45) ** 2); a, b = x, x + 0.4; [m.face([(a, y, dip(a)), (b, y, dip(b)), ((a + b) / 2, y, dip((a + b) / 2) - 0.32)], (RED, YELLOW, BLUE, GREEN, "paint#c46a9a@0.1")[(i + j) % 5], (0, o, 0)) for o in (1, -1)]
    r.lines(2, "y", c); X.plate(-15.92, -20.8, k, "w", "SPANISH")
    # The office of the building site on Pickard Street: what came out of the hole lies here, metre by metre.
    r = Room(X, k, -23.0, -17.12, -16.08, -9.6, BONE)
    for i in range(3):
        x = -21.9 + 1.35 * i; m = X.table(x, -13.4, k, 0.62, 4.2, 0, PINE, 0.82)
        for j in range(3):
            y = -1.38 + 1.38 * j; boxed(m, 0, y, 0.82, 0.56, 1.3, 0.06, PINE)
            for e in range(4):
                u = -0.2 + 0.133 * e; deep = i * 12 + j * 4 + e; mat = ("granite#6e563f@0.4", "granite#a08a62@0.4", "granite#c7bda2@0.35", "granite#d9d2bd@0.35", "granite#b3a88f@0.35", "granite#7d8a8c@0.3")[min(5, deep // 6)]
                if deep in (29, 30, 31): m.quad((u - 0.05, y - 0.6, 0.884), (u + 0.05, y - 0.6, 0.884), (u + 0.05, y + 0.6, 0.884), (u - 0.05, y + 0.6, 0.884), "paint#3f86a8@0.03", (0, 0, 1)); continue  # nothing came up here but water
                y0 = y - 0.62
                for cut in range(2): ln = (0.7, 0.5)[(cut + e) % 2]; m.beam((u, y0, 0.91), (u, y0 + ln, 0.91), 0.09, 0.07, mat); y0 += ln + 0.03
    r.hang("board", "e", -10.6, 1.7, 1.3, 0.9, "layers", 0, 2, dark=False); X.big(-16.08, -15.6, k, "e", "WATER AT 11 M", 0.17, 1.75, RED); r.hang("picture", "s", -21.9, "water", 1.3, 0.95, 1.1); r.put("lockers", "s", -17.7, 0.21, 4, CLAY.replace("plaster", "paint"))
    r = Room(X, k, -20.5, -9.55, -16.08, -2.8, BONE, "we")
    m = X.table(-18.9, -6.2, k, 1.6, 3.2, 0, OAK, 0.9); X.papers(m, 0, 0.9, 0.905, 6, 1.0, 0.8, 5); m.quad((-0.7, -1.4, 0.906), (0.6, -1.4, 0.906), (0.6, 0.2, 0.906), (-0.7, 0.2, 0.906), "paint#c7d6df@0.05", (0, 0, 1)); X.strokes(m, lambda u, v, o: (-0.05 + u, -1.35 + v, 0.908), DRAWN["layers"] + DRAWN["water"], 1.2, 1.5, (0, 0, 1), INKS["light"], 0.014)
    r.hang("coats", "e", -4.2, 5, 2.0); X.big(-20.5, -6.2, k, "w", "31 DAYS WITHOUT WORK", 0.2, 1.9, RED)
    m = X.on(-17, -8.4, k)
    for i in range(4): x, y = -16.4, -8.9 + 0.32 * i; [m.box((x - 0.14, y + o, L[k]), (x + 0.13, y + o + 0.1, L[k] + (0.1 if i % 2 else 0.12)), DARK, "z-") for o in (0, 0.13)]; [m.box((x + 0.02, y + o, L[k] + 0.1), (x + 0.13, y + o + 0.1, L[k] + 0.36), YELLOW if i % 2 else GREEN, "z-") for o in (0, 0.13)]  # boots
    m = X.thing("helmets", -20.2, -3.6, 0.5, 1.6, 1.0, k); boxed(m, 0, 0, 0, 0.5, 1.6, 0.9, GREY); [m.lathe([(0.15, 0.0), (0.12, 0.09), (0.0, 0.14)], (0, -0.6 + 0.4 * i, 0.9), (YELLOW, "paint#e9e6dc@0.1", "paint#d9702c@0.1", YELLOW)[i], 8) for i in range(4)]
    r = Room(X, k, -23.2, -2.7, -16.08, 2.92, BONE); m = X.desk(-21.9, 0.6, k, Q, 1.9, 0.85, 0, 8); r.put("files", "n", -18.0, 0.3, 4); r.hang("map", "e", -0.6, 2.6, title="PICKARD STREET", field="paint#d9d2ba@0.1", land=("paint#b9b49a@0.1", "paint#a4ab90@0.1", "paint#c9a98a@0.1")); X.armchair(-19.4, -1.4, k, 0.4, "brown"); r.put("boxes", "n", -20.6, 0.4)
    for q in ((-19.5, -15.9, -19.5, -10.4), (-18.4, -8.4, -18.4, -3.6), (-19.6, -1.8, -19.6, 2.2)): X.line(*q, k, c)
    X.plate(-15.92, -11.8, k, "w", "SITE OFFICE", "paint#6b4a2c@0.1", 0.46)
    r = Room(X, k, -13.12, -35.6, -6.7, -26.08, SKY)  # listening and repeating after the tape
    for j in range(3):
        x = -11.7 + 1.95 * j
        for i in range(3 if j else 2):
            y = -34.0 + 1.5 * i + (0.2 if j == 1 else 0); m = X.thing("booth", x, y, 1.0, 1.4, 1.35, k); [m.box((-0.5, o * 0.69 - 0.015, 0), (0.5, o * 0.69 + 0.015, 1.35), PINE, "z-") for o in (-1, 1)]; m.box((0.47, -0.69, 0), (0.5, 0.69, 1.35), PINE, "z-"); m.box((-0.2, -0.68, 0.7), (0.47, 0.68, 0.74), OAK); X.screen(m, 0.25, 0.1, 0.74, -Q, 1 if (i + j) % 4 == 0 else None, 0.45); m.box((-0.12, -0.5, 0.74), (0.12, -0.25, 0.82), DARK, "z-"); X.chair(x - 0.55, y, k, Q, CLOTHS["blue"])
    r.hang("board", "n", -7.7, 1.7, 1.2, 0.9, "face", 0, 2, dark=False); r.hang("picture", "w", -33.5, "blot", 1.0, 0.8); r.put("counter", "n", -12.2, 0.32, w=1.6, stuff=lambda m, z: [boxed(m, -0.5 + 0.34 * i, 0, z, 0.28, 0.4, 0.12 + 0.05 * (i % 2), DARK) for i in range(4)])
    r.lines(2, "y", c, lit=(0,)); X.plate(-13.28, -29.8, k, "e", "LISTENING", w=0.42)
    r = Room(X, k, -13.12, -25.92, -6.7, -17.28, NIGHT)  # French: a cafe made of tables that nobody else wanted
    for i, (x, y) in enumerate(((-11.6, -23.3), (-8.4, -22.0), (-11.4, -19.2), (-8.2, -18.9))): X.round(x, y, k, 0.45, 2 + i % 2, "granite#d9d5cb@0.1", CLOTHS["ochre"]); X.shade(x, y, k, c, 1.45, 0.2, "paint#7d3330@0.15", 200, 5)
    r.hang("board", "s", -12.0, 2.1, 1.25, 0.9, None, ("JE PARLE, DONC JE SUIS", "UN CAFE = 5 MOTS", "SUBJONCTIF = + 1 GATEAU"), 11, words="CAFE CRITIQUE"); r.hang("picture", "n", -12.2, "face", 0.8, 1.0, 1.1, True); r.hang("picture", "w", -24.3, "wind", 1.2, 0.9); r.hang("picture", "w", -18.9, "cave", 1.2, 0.8, 1.2); X.plant(-7.2, -25.3, k, 5, 1.2); X.plate(-13.28, -20.7, k, "e", "FRENCH")
    X.seat(-11.8, -16.8, k, math.pi, 1.5); X.plant(-12.7, -16.7, k, 2, 1.1); X.plant(-12.7, -9.6, k, 7, 1.3); Room(X, k, -13.12, -17.12, -6.7, -9.08, STRAW, "nsw"); X.b.cork(-12.2, -17.12, L[k], (0, 1), 1.4, 1.1, 4)
    r = Room(X, k, -13.12, -2.7, -0.88, 3.02, STRAW)  # English for newcomers, with its reading corner in the bay
    for j in range(4):
        x = -8.6 + 1.75 * j; m = X.table(x, -0.1 if j < 3 else -0.7, k, 0.55, 3.2 if j < 3 else 2.0, 0, PINE); X.papers(m, 0, 0, 0.744, 3, 0.2, 2.6 if j < 3 else 1.5, j); X.chairs([(x + 0.62, -0.1 + o, -Q + 2 * Q * 0) for o in (-1.1, 0, 1.1)][: 3 - j % 2], k, seat=CLOTHS["ochre"])
    r.hang("board", "w", -0.6, 3.4, 1.25, 0.9, None, ("GOOD, THANK YOU", "NOT SO GOOD", "ASK ME TOMORROW"), 6, words="HOW WAS YOUR DAY"); r.hang("map", "n", -4.7, 2.2); X.big(-8.0, 3.02, k, "n", "ASK TWICE", 0.24, 1.7, "paint#4a5a6a@0.1")
    r = Room(X, k, -13.12, -8.92, -8.1, -3.1, STRAW, "wes"); r.put("sofa", "e", -6.4, 0.42, "green", 2.1); r.put("books", "w", -7.0, 0.17, w=2.2); X.rug(-10.2, -6.2, k, 2.4, 2.6); X.armchair(-12.5, -5.0, k, Q, "ochre"); X.lamp(-8.5, -4.7, k, c); X.plant(-8.5, -8.4, k, 9)
    r.p.line(-6.6, 0.2, -1.8, 0.2, k, c); X.plate(-9.2, 3.18, k, "s", "ENGLISH")
    r = Room(X, k, -0.72, -2.7, 8.32, 3.02, CLAY)  # coffee
    r.put("drinks", "n", 7.6, 0.4); r.put("drinks", "n", 6.4, 0.4, tone="paint#2f5a7a@0.15"); r.put("counter", "n", 3.6, 0.32, w=3.0, sink=True, stuff=lambda m, z: (boxed(m, 1.1, 0.05, z, 0.45, 0.4, 0.36, STEEL), boxed(m, -1.0, 0.05, z, 0.5, 0.36, 0.3, DARK), [m.tube((0.55 + 0.09 * i, -0.1, z), (0.55 + 0.09 * i, -0.1, z + 0.1), 0.035, (PAPER, RED, BLUE)[i], 6) for i in range(3)]))
    for x, y, n in ((1.7, -1.1, 3), (4.4, -1.3, 4), (6.7, -0.9, 2)): X.round(x, y, k, 0.5, n, "planks#d9c9a4@0.1", CLOTHS["red"]); X.shade(x, y, k, c, 1.3, 0.24, "paint#b05a2c@0.15", 300)
    r.hang("board", "n", 0.7, 1.5, 1.1, 1.0, None, ("LENTIL", "TOMATO", "WHAT IS LEFT"), 3, words="SOUP TODAY"); X.plant(-0.3, -2.2, k, 4)
    r = Room(X, k, 8.48, -2.7, 11.52, 3.02, BONE, "ew"); X.rug(10.0, -1.1, k, 2.2, 1.7, "carpet#3c3a36@0.4", "carpet#5a544a@0.4"); X.plant(8.9, -2.2, k, 6, 1.5); X.plant(11.1, -2.2, k, 8, 1.4)
    m, at, f, u = X.sheet(8.48, 2.0, k, "w", 1.5, 1.6, 0.8, DARK, WALNUT); [X.pen(m, at, w, -0.66, 1.4 - 0.16 * i, 0.08 if i else 0.1, CHALK if i else YELLOW, f, 1.36, False) for i, w in enumerate(("DERRICK HALL", "1  LANGUAGES, MATH LAB", "1  SITE OFFICE", "2  LECTURE HALLS", "2  THE TOWN IN RELIEF", "2  MAPS, WEATHER, RIVER", "3  LANGUAGE LIBRARY", "3  SURVEYING, EXAMS", "4  CAVES, SKY, DRONES"))]
    r = Room(X, k, 11.68, -2.7, 27.5, 3.02, MOSS)  # a lecture room for sixty, rising to the west
    for i, x in enumerate((22.6, 21.6)): X.row(x, -0.05, k, -Q, 7, cloth=CLOTHS["ochre"], gone=(2,) if i else ())
    for i in range(5):
        x, z = 18.2 - 1.0 * i, 0.16 * i; p = X.tier(x - 0.62, -1.9, x + 0.38, 1.85, k, z, "e") if i else None; X.row(x - 0.1, -0.05, k, -Q, 6, z, cloth=CLOTHS["ochre"], gone=(1, 4) if i == 2 else (), on=p.name if p else None)
    r.hang("board", "e", -0.9, 1.0, 1.2, 0.95, None, 4, 2); r.hang("board", "n", 24.6, 3.6, 1.3, 0.85, "layers", 7, 21, stop=0.5); r.hang("picture", "n", 16.2, "wind", 1.4, 1.0); r.hang("map", "n", 13.4, 2.4); r.lines(2, "x", c, lit=(1,)); X.line(24.5, 0.1, 26.9, 0.1, k, c); X.plate(18.9, 3.18, k, "s", "ROOM 105")
    r = Room(X, k, -18.6, 5.98, -9.08, 11.82, CLAY)  # earth and sieves; no window, and nobody minds
    r.put("counter", "n", -16.4, 0.36, w=3.6, sink=True, stuff=lambda m, z: [m.lathe([(0.14, 0), (0.14, 0.09), (0.12, 0.09), (0.12, 0.03), (0, 0.03)], (0.6 + 0.35 * i, 0, z), "steel#a8905a@0.2", 9) for i in range(3)]); r.put("counter", "n", -11.6, 0.36, w=3.0, stuff=lambda m, z: [boxed(m, -1.2 + 0.4 * i, 0, z, 0.3, 0.35, 0.05 + 0.03 * i, SPINES[i % 6]) for i in range(6)])
    r.put("books", "w", 8.2, 0.2, w=2.6, d=0.4, wood=GREY, fill="rocks"); r.put("books", "s", -11.4, 0.17, w=2.6, fill="jars", wood=PINE); m = X.table(-13.4, 8.7, k, 2.6, 1.1, 0, "steel#8d9092@0.15", 0.9); X.books(-18.75, 10.95, k, Q, 1.6, 2.1, fill="boxes", wood=PINE)
    for i in range(5): m.lathe([(0.0, 0), (0.2, 0), (0.04, 0.1 + 0.03 * i), (0, 0.11 + 0.03 * i)][1:], (-1.0 + 0.5 * i, 0.1 * (-1) ** i, 0.9), ("granite#5b4634@0.5", "granite#8a5a38@0.5", "granite#a9865a@0.5", "granite#c9b48c@0.5", "granite#6b6a5c@0.5")[i], 8)
    r.hang("picture", "n", -14.0, "layers", 1.4, 1.1, 1.05); X.shade(-13.4, 8.7, k, c, 1.2, 0.3, GRAPH, 420, 7); X.plate(-15.7, 5.82, k, "n", "SOIL ROOM", w=0.42)
    r = Room(X, k, -8.92, 5.98, 2.72, 11.82, NIGHT)  # maps are printed here, and hang up to dry
    m = X.thing("press", -3.2, 9.3, 3.4, 1.4, 1.25, k, 0, "metalSheet"); boxed(m, 0, 0, 0, 3.4, 1.2, 0.8, "paint#3f5a52@0.2"); [m.tube((-1.1 + 0.75 * i, -0.68, 0.95), (-1.1 + 0.75 * i, 0.68, 0.95), 0.24, (STEEL, DARK, STEEL, "steel#4e6e8a@0.1")[i], 10) for i in range(4)]; m.box((1.4, -0.6, 0.86), (1.7, 0.6, 0.9), PAPER)
    r.put("drawers", "n", -7.6, 0.5, top=3); r.put("drawers", "n", -6.1, 0.5, wood=GREY, top=2); r.put("counter", "e", 8.6, 0.32, w=3.0, stuff=lambda m, z: m.quad((-1.1, -0.25, z + 0.004), (0.3, -0.25, z + 0.004), (0.3, 0.22, z + 0.004), (-1.1, 0.22, z + 0.004), "paint#f4f0e0@0!0.5", (0, 0, 1))); r.put("books", "s", -3.6, 0.17, w=2.8, fill="boxes", wood=GREY)
    m = X.b.above(-3, 7.6, L[k]); zz = TOPS[k] - 0.55
    for y in (7.3, 11.1):
        m.beam((-8.7, y, zz), (2.5, y, zz), 0.01, 0.01, STEEL, caps=False)
        for i in range(8): a = -8.2 + 1.33 * i; [m.face([(a, y + 0.006 * o, zz - 0.8), (a + 1.0, y + 0.006 * o, zz - 0.8), (a + 1.0, y + 0.006 * o, zz), (a, y + 0.006 * o, zz)], ("paint#e3d9b8@0.1", "paint#c8d3c4@0.1", "paint#d9c2a4@0.1")[(i + int(y)) % 3], (0, o, 0)) for o in (1, -1)]
    X.line(-7.6, 9.2, -4.6, 9.2, k, c, 700); X.line(-2.4, 9.2, 1.6, 9.2, k, c, 700); X.plate(-7.7, 5.82, k, "n", "MAP PRESS", w=0.42)
    r = Room(X, k, 8.08, 5.98, 15.92, 11.82, SAND)  # the caretaker, who has not gone home for a week
    r.put("bed", "n", 10.0, 0.4, "red"); r.put("armchair", "n", 12.6, 0.42, "green"); X.lamp(11.6, 11.3, k, c); r.put("counter", "w", 9.0, 0.32, w=1.9, sink=True, stuff=lambda m, z: boxed(m, -0.7, 0, z, 0.35, 0.35, 0.3, RED)); r.put("lockers", "s", 13.6, 0.21, 5); X.round(13.4, 9.0, k, 0.42, 1); X.rug(12.0, 9.6, k, 2.4, 1.8); r.hang("coats", "n", 14.6, 6, 1.8)
    m = X.on(14, 7, k); [m.beam((8.09, 6.35 + 0.22 * i, L[k] + 0.05), (8.12, 6.35 + 0.22 * i, L[k] + 1.6), 0.03, 0.03, PINE, up=(1, 0, 0)) for i in range(4)]; X.b.hung(15.92, 7.0, L[k] + 1.2, (-1, 0), 1.4, 0.9, WALNUT, "paint#7a6a50@0.2"); m = X.on(15.5, 7, k)
    for i in range(24): u, v = 6.45 + 0.155 * (i % 8), L[k] + 1.35 + 0.25 * (i // 8); m.quad((15.86, u, v), (15.86, u + 0.05, v), (15.86, u + 0.05, v + 0.14), (15.86, u, v + 0.14), "steel#b8a268@0.1", (-1, 0, 0))  # keys
    X.shade(13.4, 9.0, k, c, 1.2, 0.22); X.plate(12.2, 5.82, k, "n", "CARETAKER", w=0.42)
    r = Room(X, k, 16.08, 5.98, 22.8, 11.82, SAGE)  # what goes along on an excursion
    m = X.thing("canoe", 19.2, 11.2, 4.6, 0.8, 1.5, k); [m.box((u - 0.03, -0.3, 0), (u + 0.03, 0.3, 1.5), PINE, "z-") for u in (-1.6, 1.6)]
    for lvl, col in ((0.35, "paint#b5432e@0.15"), (1.0, "paint#3f6f5a@0.15")):
        m.box((-1.7, -0.36, lvl - 0.06), (1.7, 0.36, lvl), PINE); ring = [(2.2 * math.cos(a), 0.38 * math.sin(a) * (0.6 + 0.4 * abs(math.sin(a)))) for a in (2 * math.pi * i / 14 for i in range(14))]; prof = lambda q: 0.36 + 0.14 * (abs(q[0]) / 2.2) ** 3
        for a, b in zip(ring, ring[1:] + ring[:1]): n = (a[0] + b[0], (a[1] + b[1]) * 6, -1.0); w = [(a[0] * 0.86, a[1] * 0.35, lvl + 0.01), (b[0] * 0.86, b[1] * 0.35, lvl + 0.01), (*b, lvl + prof(b)), (*a, lvl + prof(a))]; m.face(w, col, n); m.face(w, PINE, mul(n, -1))
    r.put("books", "w", 7.2, 0.25, w=1.9, d=0.5, wood=GREY, fill="boxes"); r.hang("coats", "s", 18.4, 7, 2.6); [tripod(x, y, k, x) for x, y in ((17.2, 9.9), (18.3, 8.9), (21.9, 8.2))]; X.boxes(25.2, 10.7, k, 0.1, 2); X.boxes(26.7, 10.9, k, Q, 1); X.boxes(25.2, 6.42, k, 0, 3)
    X.line(17.0, 9.0, 22.0, 9.0, k, c); X.line(23.8, 10.7, 27.0, 10.7, k, c, light=False); X.plate(20.3, 5.82, k, "n", "EXCURSIONS", w=0.44)


# ------------------------------------------------------------------ The second floor: lecture halls, the town, maps
def middle():
    k, c = 1, T(1)
    r = Room(X, k, -23.2, 15.08, -1.48, 25.12, NIGHT)  # the sky, seen from below
    at, cy, half, z = hall(k, r.x0, r.y0, r.x1, r.y1, "w", CLOTHS["blue"], "carpet#3d4a55@0.3", {1: (7,), 4: (2, 3)}, number="201")
    r.hang("board", "n", -20.9, 3.6, 1.35, 0.85, "wind", 7, 12, stop=0.4); r.hang("board", "s", -20.9, 3.6, 1.35, 0.85, "water", 7, 13); r.hang("map", "n", -15.6, 3.4, 1.15, title="WINDS AND CURRENTS", field="paint#5f8aa0@0.1"); r.hang("picture", "s", -15.4, "axes", 1.5, 1.05, 1.15); r.hang("map", "n", -6.4, 3.4, 1.2, title=None, field="paint#3f5f73@0.1", land=("paint#d8cfa8@0.1",)); r.hang("picture", "s", -6.0, "layers", 2.0, 1.2, 1.1); r.hang("coats", "s", -3.2, 7, 1.8)
    m = X.b.above(-12, 20, L[k])  # stars on the ceiling, and Orion among them
    for i, (u, v) in enumerate([(X.rnd.uniform(-20, -3), X.rnd.uniform(16.2, 24)) for _ in range(46)] + [(-13.0, 21.6), (-12.8, 20.4), (-12.4, 20.9), (-12.1, 20.9), (-11.8, 20.95), (-11.3, 21.9), (-11.4, 20.1)]): s = 0.045 if i > 45 else 0.02 + 0.012 * (i % 3); m.face([(u + s, v, TOPS[k] - 0.012), (u, v + s, TOPS[k] - 0.012), (u - s, v, TOPS[k] - 0.012), (u, v - s, TOPS[k] - 0.012)], "paint#f6f2dc@0!0.9", (0, 0, -1))
    for v, on in ((2.4, True), (7.0, True), (12.4, False), (16.8, True)): X.line(at(v), cy - 3.4, at(v), cy + 3.4, k, c, 800, 9, "#dfe8ff", light=on)
    X.plate(-1.32, 13.7, k, "w", "HALL 201"); X.big(-1.32, 19.6, k, "w", "THE SKY", 0.4, 1.7, "paint#46566a@0.1")
    r = Room(X, k, -23.2, 25.28, -1.48, 35.0, SAND)  # two sides that must listen to each other: a model parliament of the nations
    for i in range(3):
        for o in (-1, 1):
            y = 30.35 + o * (1.95 + 1.05 * i); z = 0.18 * i; b = 6.6 if o < 0 else 8.0; ends = ((-19.0, -12.6), (-9.8, -3.4)) if o < 0 else ((-19.0, -11.5), (-10.4, -3.4))
            for j, (xa, xb) in enumerate(ends):
                n = int((xb - xa - 0.7) / 0.56); y0, y1 = sorted((y - o * 0.42, y + o * 0.63)); p = X.tier(xa, y0, xb, y1, k, z, "s" if o < 0 else "n", "carpet#6a4a38@0.3") if z else None; X.row((xa + xb) / 2, y + o * 0.2, k, 0.0 if o > 0 else math.pi, n, z, cloth=CLOTHS["wine" if o < 0 else "green"], gone=((i * 3 + j) % 9,), on=p.name if p else None)
    m = X.table(-11.2, 30.35, k, 6.4, 1.1, 0, WALNUT, 0.76); X.papers(m, 0, 0, 0.765, 9, 5.6, 0.7, 4)
    for i in range(9): u = -2.8 + 0.7 * i; a, b = (RED, BLUE, GREEN, YELLOW, PAPER)[i % 5], (PAPER, YELLOW, RED, GREEN, BLUE)[(i * 2) % 5]; m.beam((u, 0, 0.76), (u, 0, 1.08), 0.012, 0.012, STEEL, up=(1, 0, 0), caps=False); [(m.quad((u, 0.004 * o, 0.98), (u + 0.17, 0.004 * o, 0.98), (u + 0.17, 0.004 * o, 1.03), (u, 0.004 * o, 1.03), a, (0, o, 0)), m.quad((u, 0.004 * o, 1.03), (u + 0.17, 0.004 * o, 1.03), (u + 0.17, 0.004 * o, 1.08), (u, 0.004 * o, 1.08), b, (0, o, 0))) for o in (1, -1)]
    r.hang("map", "s", -20.6, 3.6, 1.0, title="PEOPLES AND LANGUAGES"); r.hang("map", "e", 31.4, 4.0, 1.0, field="paint#c9c0a4@0.1", land=("paint#8a5a48@0.1", "paint#5f7a6a@0.1", "paint#a8894a@0.1")); r.hang("picture", "s", -6.2, "tree", 1.6, 1.1, 1.3)
    for x, on in ((-20.6, True), (-15.0, True), (-9.4, False), (-4.2, True)): X.line(x, 27.0, x, 33.6, k, c, 850, light=on)
    X.plate(-1.32, 24.6, k, "w", "HALL 203"); X.big(-1.32, 31.0, k, "w", "THE PEOPLES", 0.4, 1.7, "paint#8a5a48@0.1")
    r = Room(X, k, 1.48, 25.28, 27.5, 35.0, MOSS)  # mountains: the largest hall of the house
    at, cy, half, z = hall(k, r.x0, r.y0, r.x1, r.y1, "e", CLOTHS["wine"], "carpet#4c4a3c@0.3", {0: (1,), 3: (8, 9), 6: (4,)}, rows=(5, 5), seats=11, first=7.2, number="202")
    r.hang("board", "s", 21.0, 3.6, 1.35, 0.85, "layers", 7, 15, stop=0.6)
    relief(25.6, 28.0, k, 2.6, 1.6, "hills", Q, 0.45, 0.8, "THE HILLS")
    for x, w in ((16.4, 2.8), (6.6, 2.6)): m, a_, f, u = X.sheet(x, r.y0 + 0.003, k, "s", w, 1.5, 1.05, "paint#9db4b8@0.1", WALNUT, 0.05); X.ground(m, lambda a, b, zz: a_(a, 0.75 + b, zz), R, w - 0.12, 1.38, 0.2, 0.0, None, "hills" if x > 10 else "town", coarse=3)
    for v, on in ((2.2, True), (6.4, True), (11.6, True), (16.6, True), (22.6, False)): X.line(at(v), cy - 3.4, at(v), cy + 3.4, k, c, 850, light=on)
    X.plate(1.32, 28.2, k, "e", "HALL 202"); X.big(1.32, 32.0, k, "e", "THE EARTH", 0.4, 1.7, "paint#5f6a48@0.1")
    # The town itself, ten paces long: the thing that only Derrick has. A red lamp stands where you stand.
    r = Room(X, k, 1.48, 15.08, 27.5, 25.12, BONE, "wsn"); w, d = 8.4, 5.4
    for i in range(2):
        for j in range(2): X.kit.panel(X.name("town"), "parapet", "woodDoor", (10.0 + (i - 0.5) * (w / 2 + 0.1), 21.3 + (j - 0.5) * (d / 2 + 0.1), L[k] + 0.29), 0, 0, (w / 2 + 0.1, 0.58, d / 2 + 0.1), k)
    m = X.kit.panels[-4].mesh((10.0, 21.3, L[k]), True); g = lambda n: X.kit.panels[n].mesh((10.0, 21.3, L[k]), True); m.box((-w / 2 - 0.1, -d / 2 - 0.1, 0), (w / 2 + 0.1, d / 2 + 0.1, 0.5), WALNUT, "z- z+")
    for (a, b, c_, e) in ((-w / 2 - 0.1, -d / 2 - 0.1, w / 2 + 0.1, -d / 2), (-w / 2 - 0.1, d / 2, w / 2 + 0.1, d / 2 + 0.1), (-w / 2 - 0.1, -d / 2, -w / 2, d / 2), (w / 2, -d / 2, w / 2 + 0.1, d / 2)): m.quad((a, b, 0.5), (c_, b, 0.5), (c_, e, 0.5), (a, e, 0.5), WALNUT, (0, 0, 1))
    spot = X.ground(m, lambda u, v, z: (u, v, 0.45 + z), R, w, d, 0.6, 0.0, coarse=1); m.text("SAN MARCOS, ONE STEP IS FIVE STREETS", (0, -d / 2 - 0.1, 0.2), 0.16, "steel#c9a95c@0.15", 0.006, fit=w)
    towns(m, spot); q = spot(-315, 0); m.tube(q, (q[0], q[1], q[2] + 0.22), 0.008, STEEL, 4); m.lathe([(0.0, -0.035), (0.035, 0.0), (0.0, 0.035)], (q[0], q[1], q[2] + 0.24), "paint#ff4a30@0!1.6", 8); X.kit.light((10.0 + q[0], 21.3 + q[1], L[k] + q[2] + 0.5), "#ff6a4a", 25, 2.5, c)
    for u in (-2.8, 0, 2.8): X.shade(10.0 + u, 21.3, k, c, 0.75, 0.32, GRAPH, 420, 6)
    X.globe(20.4, 22.6, k, 0.95, 1.35, 1.9); X.shade(20.4, 22.6, k, c, 0.35, 0.26, GRAPH, 260, 5); relief(19.6, 16.7, k, 2.4, 1.5, "hills", math.pi, 0.4, 0.75, "THE HILLS"); r.hang("map", "s", 6.0, 3.2, 1.0, title="THE WORLD"); r.hang("picture", "s", 15.0, "water", 1.8, 1.2, 1.1); r.hang("picture", "n", 6.4, "layers", 2.6, 1.3, 1.1); r.hang("picture", "w", 22.6, "wind", 1.8, 1.2, 1.1)
    X.seat(15.6, 15.5, k, math.pi, 2.4); X.plant(23.6, 24.4 - 2.8, k, 5, 1.5); X.plant(2.0, 24.6, k, 3, 1.4); X.plate(1.32, 17.2, k, "e", "THE TOWN"); X.big(1.32, 21.4, k, "e", "THE TOWN IN RELIEF", 0.3, 1.8, "paint#7a4a30@0.1"); X.line(24.9, 16.0, 24.9, 21.6, k, c); X.line(3.0, 17.4, 3.0, 24.0, k, c, 500)
    r = Room(X, k, 8.08, 5.98, 22.8, 14.92, SAGE)  # the office of geography, stones in every window
    r.put("counter", "w", 9.4, 0.35, w=3.4, high=1.1, stuff=lambda m, z: (X.screen(m, 0.6, 0.1, z, 0.0, 0), X.papers(m, -0.7, 0, z + 0.003, 4, 1.2, 0.3, 6))); X.desk(12.2, 9.2, k, Q, on=1, seed=5); X.desk(15.0, 9.2, k, -Q, seed=6); r.put("files", "s", 14.6, 0.3, 5); r.put("books", "s", 18.0, 0.17, w=2.6, fill="rocks"); r.put("books", "n", 16.4, 0.17, w=3.0); r.hang("map", "n", 19.9, 2.6); r.hang("picture", "e", 8.5, "layers", 1.2, 0.9)
    X.round(18.6, 9.8, k, 0.6, 4, OAK, CLOTHS["ochre"]); X.rug(18.6, 9.8, k, 3.4, 3.0, "carpet#566a58@0.3"); r.lines(2, "x", c, lit=(0,)); X.shade(18.6, 9.8, k, c); X.sofa(25.4, 10.6, k, math.pi, "brown"); X.plant(24.0, 10.3, k, 6); X.copier(9.9, 14.3, k); r.put("drawers", "n", 13.6, 0.5, top=2); X.lamp(26.8, 10.4, k, c)
    r2 = Room(X, k, 1.48, 5.98, 2.72, 12.1, SAGE, "w"); X.boxes(2.1, 11.3, k, Q, 3); X.plate(10.3, 5.82, k, "n", "GEOGRAPHY", w=0.42)
    r = Room(X, k, -18.6, 5.98, -1.48, 14.92, STRAW)  # the map room: flat drawers up to the hip
    for i in range(3):
        for o in (-1, 1): X.drawers(-15.6 + 3.3 * i, 10.0 + 0.5 * o, k, 0 if o < 0 else math.pi, 1.5, 0.95, 1.0, 9, (OAK, WALNUT, OAK)[i], 2)
    m = X.table(-5.0, 10.4, k, 2.6, 1.5, 0, OAK, 0.92); m.quad((-1.1, -0.6, 0.925), (1.0, -0.6, 0.925), (1.0, 0.55, 0.925), (-1.1, 0.55, 0.925), "paint#d6c9a0@0.1", (0, 0, 1)); X.strokes(m, lambda u, v, o: (-0.05 + u, -0.55 + v, 0.928), DRAWN["graph"] + DRAWN["water"], 2.0, 1.05, (0, 0, 1), INKS["light"], 0.012); X.shade(-5.0, 10.4, k, c, 1.2, 0.34)
    r.hang("map", "n", -16.0, 3.4, 1.0, title="THE WORLD IN 1890", field="paint#c9b98a@0.15", land=("paint#a88a58@0.15", "paint#8f7a4c@0.15")); r.hang("map", "n", -6.6, 3.6); r.hang("map", "s", -11.3, 2.6, field="paint#dcd6c4@0.1", land=("paint#7d6a4a@0.1",), title="WHERE IT RAINS"); r.hang("picture", "e", 9.6, "layers", 2.4, 1.3, 1.0); [crate(x, y, k, i) for i, (x, y) in enumerate(((-2.0, 6.6), (-2.7, 6.6), (-17.9, 6.6)))]; X.boxes(-22.0, 11.0, k, 0, 2); X.books(-21.4, 14.7, k, 0, 2.6, 1.2, fill="boxes")
    r.lines(2, "x", c, lit=(0,)); X.line(-22.4, 12.4, -19.4, 12.4, k, c, 400); X.plate(-6.9, 5.82, k, "n", "MAP ROOM")
    r = Room(X, k, -23.0, -35.6, -16.08, -26.08, SAND)  # cities: one of cardboard, thirty blocks long
    m = X.table(-19.8, -31.2, k, 2.6, 3.8, 0, PINE, 0.8); rr = random.Random(4)
    for i in range(6):
        for j in range(9):
            if (i + 2 * j) % 7 == 3: continue
            u, v = -1.08 + 0.42 * i, -1.65 + 0.41 * j; boxed(m, u, v, 0.8, 0.28, 0.27, 0.05 + 0.5 * rr.random() ** 3 + (0.35 if (i, j) == (3, 5) else 0), rr.choice(("paint#d9c7a0@0.2", "paint#cbb288@0.2", "paint#e6dcc6@0.2")))
    X.chairs([(-21.6, -32.4, Q), (-21.6, -30.0, Q), (-18.0, -32.8, -Q), (-18.1, -29.4, -Q - 0.4)], k); r.hang("board", "e", -33.6, 2.6, 1.25, 0.9, "graph", 5, 31); r.hang("picture", "n", -17.7, "maze", 1.4, 1.0); r.put("books", "n", -22.0, 0.17, w=1.6); X.shade(-19.8, -32.2, k, c); X.shade(-19.8, -30.2, k, c); r.put("files", "e", -28.4, 0.3, 3); X.plate(-15.92, -29.7, k, "w", "CITIES")
    r = Room(X, k, -23.0, -25.92, -16.08, -17.28, ROSE)  # the head of the department
    X.rug(-19.2, -21.6, k, 3.4, 4.2); m = X.desk(-20.9, -21.8, k, Q, 2.1, 0.95, 0, 9, WALNUT); X.chairs([(-19.4, -22.4, -Q), (-19.4, -21.1, -Q)], k, seat=CLOTHS["green"]); r.put("books", "s", -17.7, 0.17, w=2.8); r.put("books", "n", -17.6, 0.17, w=2.8); r.put("armchair", "s", -22.2, 0.42, "wine"); X.globe(-22.4, -18.0, k, 0.32, 1.0); r.hang("map", "e", -24.2, 2.4, field="paint#c9b98a@0.15", land=("paint#8a6a42@0.15",), title=None); X.lamp(-22.5, -24.6, k, c); X.line(-19.6, -24.0, -19.6, -19.2, k, c, 700); X.plate(-15.92, -20.8, k, "w", "THE HEAD")
    # The reading room, the whole west side: lamps on the tables, armchairs where the house grows narrow.
    r = Room(X, k, -23.0, -17.12, -16.08, -9.6, MOSS); [(X.table(x, -13.2, k, 1.0, 4.6, 0, WALNUT), X.chairs([(x + o * 0.75, -14.7 + 1.5 * i, o * -Q) for i in range(3) for o in (-1, 1) if (i, o, n) not in ((0, 1, 0), (2, -1, 1))], k, seat=CLOTHS["green"]), [X.shade(x, -14.4 + 2.4 * i, k, c, 1.5, 0.2, "paint#2f5a42@0.1", 230) for i in range(2)]) for n, x in enumerate((-21.3, -18.5))]; r.put("books", "s", -17.7, 0.17, w=2.6); r.put("books", "s", -22.0, 0.17, w=1.6)
    r = Room(X, k, -20.5, -9.55, -16.08, -2.8, MOSS, "we"); r.put("books", "e", -7.8, 0.17, w=2.8); r.put("books", "e", -4.8, 0.17, w=2.8); X.armchair(-19.6, -8.2, k, Q, "wine"); X.armchair(-19.6, -5.4, k, Q, "ochre"); X.lamp(-20.1, -6.8, k, c); X.lamp(-20.1, -4.0, k, c); X.rug(-19.0, -6.6, k, 1.8, 3.8, "carpet#566a58@0.3")
    r = Room(X, k, -23.2, -2.7, -16.08, 7.0, MOSS); X.books(-19.6, 0.0, k, Q, 3.0, 1.5, back=True); X.books(-21.4, 4.0, k, Q, 2.6, 1.5, back=True); X.round(-18.0, 3.8, k, 0.6, 3); X.shade(-18.0, 3.8, k, c); r.put("books", "e", -0.6, 0.17, w=3.0); X.line(-20.9, -2.0, -20.9, 1.6, k, c); X.line(-19.6, 5.6, -22.4, 5.6, k, c, 500); X.plate(-15.92, -11.8, k, "w", "READING", w=0.36)
    r = Room(X, k, -13.12, -35.6, -6.7, -26.08, NIGHT)  # tomorrow's weather
    for i, y in enumerate((-33.9, -31.3)): m = X.table(-9.3, y, k, 3.2, 0.8, 0, GREY); [X.screen(m, -1.1 + 0.73 * j, 0.1, 0.74, 0, j + i if (j + i) % 3 else None, 0.6) for j in range(4)]; X.chairs([(-10.2, y - 0.75, math.pi), (-8.7, y - 0.8, math.pi)], k, seat=CLOTHS["blue"])
    m, at, f, u = X.sheet(-9.0 + 0.7, -26.083, k, "n", 2.6, 1.35, 0.9, "paint#24465a@0!0.35", DARK); X.strokes(m, at, DRAWN["wind"], 1.8, 1.3, f, INKS["dark"], 0.02); r.hang("picture", "w", -33.4, "axes", 1.4, 1.0); r.hang("board", "w", -28.0, 2.2, 1.2, 0.9, None, ("MON 0", "TUE 3 MM", "WED 14 MM", "THU ?"), 41, False, words="RAIN BY NIGHT"); r.put("counter", "n", -12.3, 0.3, w=1.2, stuff=lambda m, z: (m.tube((0, 0, z), (0, 0, z + 0.5), 0.05, "steel#a8905a@0.1", 8), boxed(m, 0.35, 0, z, 0.3, 0.3, 0.3, PINE))); r.lines(1, "x", c, 700); X.plate(-13.28, -29.8, k, "e", "WEATHER", w=0.36)
    r = Room(X, k, -13.12, -25.92, -6.7, -17.28, SKY)  # a river in a glass box, that still runs
    m = X.thing("flume", -9.2, -21.6, 1.1, 5.4, 1.3, k, 0, "woodDoor"); m.box((-0.5, -2.7, 0.62), (0.5, 2.7, 0.72), GREY); [m.box((o * 0.46 - 0.04, v - 0.04, 0), (o * 0.46 + 0.04, v + 0.04, 0.62), GRAPH, "z- z+") for o in (-1, 1) for v in (-2.5, 0, 2.5)]; bed = lambda i: 0.78 + 0.13 * math.sin(i * 0.9) + 0.012 * i
    for i in range(12):
        a, b = -2.65 + 5.3 * i / 12, -2.65 + 5.3 * (i + 1) / 12; m.face([(-0.48, a, bed(i)), (0.48, a, bed(i)), (0.48, b, bed(i + 1)), (-0.48, b, bed(i + 1))], "granite#c2a878@0.4", (0, 0, 1)); [m.face([(o * 0.485, a, 0.72), (o * 0.485, b, 0.72), (o * 0.485, b, bed(i + 1)), (o * 0.485, a, bed(i))], "granite#a88e60@0.4", (o, 0, 0)) for o in (-1, 1)]; [m.face([(o * 0.49, a, bed(i)), (o * 0.49, b, bed(i + 1)), (o * 0.49, b, 1.12), (o * 0.49, a, 1.12)], "paint#5f9cb0@0.02", (o, 0, 0)) for o in (-1, 1)]
    [m.face([(-0.48, o * 2.655, 0.72), (0.48, o * 2.655, 0.72), (0.48, o * 2.655, 1.12), (-0.48, o * 2.655, 1.12)], "paint#5f9cb0@0.02", (0, o, 0)) for o in (-1, 1)]; m.face([(-0.48, -2.65, 1.12), (0.48, -2.65, 1.12), (0.48, 2.65, 1.12), (-0.48, 2.65, 1.12)], "paint#4f93ac@0.01", (0, 0, 1)); [m.beam((o * 0.5, -2.7, 1.28), (o * 0.5, 2.7, 1.28), 0.04, 0.04, STEEL) for o in (-1, 1)]; [m.beam((o * 0.5, v, 0.7), (o * 0.5, v, 1.28), 0.04, 0.04, STEEL, up=(1, 0, 0), caps=False) for o in (-1, 1) for v in (-2.7, 0, 2.7)]; X.kit.light((-9.2, -21.6, L[k] + 1.9), "#bfe6ff", 260, 5, c)
    r.put("counter", "s", -8.4, 0.32, w=2.6, sink=True); r.hang("board", "w", -24.3, 2.4, 1.25, 0.9, "water", 5, 42); r.put("books", "w", -18.6, 0.17, w=2.0, fill="jars"); r.lines(1, "x", c, 600, lit=()); X.plate(-13.28, -20.7, k, "e", "RIVERS")
    X.seat(-11.8, -16.8, k, math.pi, 1.5); X.plant(-12.7, -16.7, k, 5, 1.2); X.plant(-12.6, -9.7, k, 8, 1.3); Room(X, k, -13.12, -17.12, -6.7, -9.08, SAGE, "nsw")
    r = Room(X, k, -13.12, -2.7, -0.88, 3.02, CLAY)  # four doctoral students behind their own walls
    for i in range(4): x = -7.6 + 1.9 * i; m = X.desk(x, -1.75, k, math.pi, 1.5, 0.7, (0, None, 2, None)[i], 20 + i, seat=list(CLOTHS.values())[i]); m = X.thing("screenwall", x + 0.95, -1.85, 0.06, 1.5, 1.25, k); m.box((-0.03, -0.75, 0), (0.03, 0.75, 1.25), CLOTHS[("red", "blue", "green", "ochre")[i]], "z-"); X.plant(x - 0.6, -0.4, k, i, 0.5) if i % 2 else None
    r.put("books", "n", -5.6, 0.17, w=3.2); r.hang("board", "n", -8.0, 1.4, 1.0, 1.0, "axes", 0, 3, False); r.put("files", "w", 1.9, 0.3, 3); r.put("copier", "w", 0.2, 0.36); X.line(-9.5, 0.6, -2.2, 0.6, k, c); r = Room(X, k, -13.12, -8.92, -8.1, -3.1, CLAY, "wes"); X.round(-10.3, -5.9, k, 0.6, 4, PINE); r.hang("picture", "e", -5.8, "maze", 1.6, 1.2, 1.0); X.shade(-10.3, -5.9, k, c); r.put("counter", "w", -7.2, 0.32, w=2.0, stuff=lambda m, z: boxed(m, 0.5, 0, z, 0.4, 0.3, 0.32, DARK)); X.plate(-9.2, 3.18, k, "s", "DOCTORS TO BE", w=0.44)
    r = Room(X, k, -0.72, -2.7, 8.32, 3.02, SKY)  # slides: ten thousand landscapes, and a lamp to see them by
    r.put("drawers", "n", 1.6, 0.35, 1.8, 0.6, 1.35, 12, GREY); r.put("drawers", "n", 3.6, 0.35, 1.8, 0.6, 1.35, 12, GREY); r.put("drawers", "n", 5.6, 0.35, 1.8, 0.6, 1.35, 12, OAK); m = X.table(3.6, -0.7, k, 3.0, 1.1, 0, PINE); m.quad((-1.3, -0.45, 0.745), (0.6, -0.45, 0.745), (0.6, 0.4, 0.745), (-1.3, 0.4, 0.745), "paint#f6f0dc@0!0.55", (0, 0, 1)); [m.quad((-1.2 + 0.17 * (i % 10), -0.36 + 0.18 * (i // 10), 0.748), (-1.1 + 0.17 * (i % 10), -0.36 + 0.18 * (i // 10), 0.748), (-1.1 + 0.17 * (i % 10), -0.26 + 0.18 * (i // 10), 0.748), (-1.2 + 0.17 * (i % 10), -0.26 + 0.18 * (i // 10), 0.748), (RED, BLUE, GREEN, YELLOW, DARK)[(i * 3) % 5], (0, 0, 1)) for i in range(34)]; X.kit.light((3.3, -0.7, L[k] + 1.3), "#fff0cc", 200, 4, c); X.chairs([(2.8, -1.7, math.pi), (4.4, 0.35, 0.2)], k); r.hang("picture", "e", -1.6, "cave", 1.2, 0.9); r.hang("picture", "w", 1.8, "layers", 1.2, 0.9); X.line(6.6, -2.0, 6.6, 2.2, k, c, 400)
    r = Room(X, k, 8.48, -2.7, 27.5, 3.02, SAND)  # the long table
    m = X.table(14.6, -0.4, k, 6.2, 1.4, 0, WALNUT); X.papers(m, 0, 0, 0.744, 9, 5.4, 0.9, 2); X.chairs([(12.1 + 1.1 * i, -1.5, math.pi) for i in range(5) if i != 3] + [(12.6 + 1.1 * i, 0.7, 0) for i in range(4)], k, seat=CLOTHS["brown"]); r.hang("map", "n", 14.4, 3.4); r.hang("board", "w", -1.7, 1.4, 1.1, 0.95, None, 5, 5); X.line(12, -0.4, 17.2, -0.4, k, c)
    X.sofa(23.6, 2.5, k, 0, "green", 2.2); X.armchair(25.6, 0.9, k, -Q, "ochre"); X.armchair(21.8, 0.4, k, Q + 0.3, "ochre"); X.rug(23.6, 0.7, k, 3.0, 2.4); X.round(23.6, 0.6, k, 0.45, 0, WALNUT); X.lamp(25.4, 2.5, k, c); r.hang("picture", "n", 23.6, "cave", 1.8, 1.1, 1.2); X.plant(27.0, -2.2, k, 2, 1.5); X.b.cork(17.4, 3.018, L[k], (0, -1), 1.8, 1.1, 9); X.plate(10.8, 3.18, k, "s", "SEMINAR"); X.plate(20.9, 3.18, k, "s", "COMMON ROOM", w=0.44)


def towns(m, spot):
    """The houses of the university on the relief, as sugar cubes. Only the footprints of the great ones, as the survey has them."""
    seen = json.loads((HERE / "houses.json").read_text())
    for x, z, w, d, hh, a in seen:
        if max(w, d) < 36: continue
        c, s = math.cos(a), math.sin(a); k = 8.4 / 2800; q = spot(x, z); w, d, hh = max(w * k, 0.035), max(d * k, 0.035), 0.012 + hh * k * 1.6; P = lambda u, v, o: (q[0] + u * c - v * s, q[1] + u * s + v * c, q[2] - 0.03 * (o == 0) + hh * o)
        for u0, v0, u1, v1, n in ((-w / 2, -d / 2, w / 2, -d / 2, (s, -c, 0)), (w / 2, d / 2, -w / 2, d / 2, (-s, c, 0)), (-w / 2, d / 2, -w / 2, -d / 2, (-c, -s, 0)), (w / 2, -d / 2, w / 2, d / 2, (c, s, 0))): m.face([P(u0, v0, 0), P(u1, v1, 0), P(u1, v1, 1), P(u0, v0, 1)], "paint#e9e0cc@0.1", n)
        m.face([P(-w / 2, -d / 2, 1), P(w / 2, -d / 2, 1), P(w / 2, d / 2, 1), P(-w / 2, d / 2, 1)], "paint#f3ecdc@0.1", (0, 0, 1))


# ------------------------------------------------------------------ The third floor: languages
def upper():
    k, c = 2, T(2)
    r = Room(X, k, -23.2, 15.08, -1.48, 25.12, BONE)  # the library of languages: seven rows of shelves, each with its country
    for i in range(7):
        x = -20.4 + 2.55 * i
        for y in (17.9, 22.4): X.books(x, y, k, Q, 3.4, 2.15, 0.32, (WALNUT, OAK)[i % 2], back=True)
        m = X.on(x, 20, k); boxed(m, x, 20.15, L[k] + 2.05, 0.05, 0.9, 0.22, (RED, BLUE, GREEN, YELLOW, GRAPH, CLOTHS["wine"], "paint#4a7a80@0.1")[i], ""); [X.pen(m, lambda u, v, o_: (x + 0.027 * o, 20.15 + o * u, v), ("LATIN", "FRENCH", "GERMAN", "SPANISH", "RUSSIAN", "ARABIC", "JAPANESE")[i], 0, L[k] + 2.11, 0.12, PAPER, (o, 0, 0), 0.86) for o in (1, -1)]
    for i in range(6): X.line(-19.1 + 2.55 * i, 16.6, -19.1 + 2.55 * i, 23.8, k, c, 500, 7, light=i % 2 == 0)
    X.seat(-6.4 + 0.2, 24.7, k, 0, 1.8); X.plate(-1.32, 13.7, k, "w", "LANGUAGES", w=0.42)
    r = Room(X, k, -23.2, 25.28, -1.48, 35.0, STRAW)  # translators: islands of four, a lamp for each pair
    for i, (x, y) in enumerate(((-19.6, 32.2), (-14.2, 31.6), (-8.6, 32.2), (-18.6, 28.0), (-5.6, 28.4))):
        for j, (u, v, t) in enumerate(((-0.82, -0.4, 0), (0.82, -0.4, 0), (-0.82, 0.4, math.pi), (0.82, 0.4, math.pi))): X.desk(x + u, y + v, k, t, 1.6, 0.76, (i + j) % 3 if (i * 4 + j) % 5 == 0 else None, i * 4 + j, (OAK, PINE, WALNUT)[i % 3], CLOTHS[("red", "blue", "green", "ochre", "grey")[i]], screen=(i + j) % 2 == 0)
        X.shade(x, y, k, c, 1.4, 0.26, ("paint#7d3330@0.15", "paint#3f5670@0.15", "paint#3f5a42@0.15")[i % 3], 330)
    X.sofa(-2.05, 31.4, k, -Q, "brown", 2.2); X.plant(-2.0, 33.4, k, 3, 1.4); r.hang("board", "s", -16.2, 3.2, 1.25, 0.95, "tree", 6, 51); r.hang("map", "s", -6.4, 3.4); r.put("books", "s", -21.4, 0.17, w=2.8); r.hang("picture", "e", 29.2, "blot", 1.4, 1.1); X.plate(-1.32, 24.6, k, "w", "TRANSLATORS", w=0.44)
    r = Room(X, k, 1.48, 25.28, 27.5, 35.0, SAGE)  # surveying: sloping drawing tables in two lines
    for i in range(6):
        for j in range(2):
            x, y = 5.6 + 3.2 * i, 28.8 + 3.4 * j; m = X.thing("drawing", x, y, 1.6, 0.9, 1.1, k, 0.0); [m.box((o * 0.7 - 0.03, -0.3, 0), (o * 0.7 + 0.03, 0.3, 0.85), GREY, "z- z+") for o in (-1, 1)]; m.face([(-0.8, -0.45, 0.82), (0.8, -0.45, 0.82), (0.8, 0.45, 1.1), (-0.8, 0.45, 1.1)], PINE, (0, -0.3, 1)); m.face([(-0.8, -0.45, 0.78), (0.8, -0.45, 0.78), (0.8, 0.45, 1.06), (-0.8, 0.45, 1.06)], WALNUT, (0, 0.3, -1)); m.face([(-0.8, 0.45, 1.06), (0.8, 0.45, 1.06), (0.8, 0.45, 1.1), (-0.8, 0.45, 1.1)], PINE, (0, 1, 0))
            if (i * 2 + j) % 5 != 4: slope = lambda u, v: (u, -0.4 + v * 0.955, 0.838 + v * 0.297); m.face([slope(-0.6, 0.02), slope(0.6, 0.02), slope(0.6, 0.8), slope(-0.6, 0.8)], PAPER, (0, -0.3, 1)); X.strokes(m, lambda u, v, o: tuple(a + b for a, b in zip(slope(u, 0.05 + v), (0, -0.002, 0.005))), DRAWN[("layers", "graph", "water", "maze", "axes")[(i + 2 * j) % 5]], 1.1, 0.7, (0, -0.3, 1), INKS["light"], 0.009)
            X.chair(x + 0.1, y - 0.75, k, math.pi, CLOTHS["grey"])
    [tripod(x, y, k, x) for x, y in ((24.6, 33.6), (26.2, 30.4), (25.4, 27.0))]; r.put("drawers", "s", 20.6, 0.5, top=3); r.put("drawers", "s", 18.9, 0.5, wood=WALNUT, top=2); r.hang("board", "s", 6.4, 3.4, 1.25, 0.9, "graph", 6, 53, stop=0.7); r.hang("picture", "s", 15.6, "layers", 2.2, 1.2, 1.1); r.lines(3, "x", c, lit=(0, 2)); X.plate(1.32, 28.2, k, "e", "SURVEYING", w=0.42)
    r = Room(X, k, 1.48, 15.08, 27.5, 25.12, BONE, "wsn")  # the examination that nobody came back to finish
    for i in range(8):
        for j in range(5):
            x, y = 5.0 + 1.95 * i, 16.6 + 1.72 * j
            if i in (3, 4) and j in (0, 4) or (i, j) in ((7, 3), (1, 2)): continue
            m = X.thing("exam", x, y, 0.62, 0.5, 0.74, k, -Q, "woodPost") if (i + j) % 2 == 0 else X.on(x, y, k)
            z = 0 if (i + j) % 2 == 0 else L[k]; ox, oy = (0, 0) if z == 0 else (x, y); wd = (0.31, 0.25) if z == 0 else (0.25, 0.31); m.box((ox - wd[0], oy - wd[1], z + 0.7), (ox + wd[0], oy + wd[1], z + 0.74), PINE); [m.face([(ox - 0.2, oy + a * (wd[1] - 0.03), z), (ox + 0.2, oy + a * (wd[1] - 0.03), z), (ox + 0.24, oy + a * (wd[1] - 0.03), z + 0.7), (ox - 0.24, oy + a * (wd[1] - 0.03), z + 0.7)], GREY, (0, e, 0)) for a in (-1, 1) for e in (-1, 1)]; X.papers(m, ox, oy, z + 0.744, 1, 0.1, 0.1, i * 5 + j); X.chair(x - 0.62 + 0.08 * ((i + j) % 3), y, k, Q, CLOTHS["grey"])
    X.desk(22.4 - 0.9, 23.4, k, Q, 1.6, 0.8, None, 60, screen=False, seat=CLOTHS["red"]); m, at, f, u = X.sheet(2.0 + 4.2, 25.12, k, "n", 2.8, 1.3, 0.95, SLATE, WALNUT); m.text("TIME LEFT 0.10", at(0, 0.75), 0.24, CHALK, 0.004, right=u, fit=2.6); m.text("PENS DOWN PLEASE", at(0, 0.3), 0.15, INKS["dark"][4], 0.004, right=u, fit=2.6); r.lines(3, "x", c, 1000, lit=(1,)); r.hang("coats", "s", 6.0, 9, 3.0); r.hang("coats", "s", 16.0, 9, 3.0); X.plate(1.32, 17.2, k, "e", "EXAMS", w=0.36)
    r = Room(X, k, 8.08, 5.98, 22.8, 14.92, ROSE)  # the old languages, with plaster columns
    for x, hh in ((10.2, 2.7), (14.4, 1.3), (17.4, 2.7), (21.6, 0.8)):
        m = X.thing("column", x, 12.6, 0.7, 0.7, hh, k, build="concrete"); m.box((-0.35, -0.35, 0), (0.35, 0.35, 0.14), "plaster#e3ddcd@0.2", "z-"); m.tube((0, 0, 0.14), (0, 0, hh - 0.12), 0.27, "plaster#e9e3d4@0.2", 10, 0.23); (m.box((-0.36, -0.36, hh - 0.14), (0.36, 0.36, hh), "plaster#e3ddcd@0.2") if hh > 2 else None)
    X.round(12.4, 9.0, k, 0.75, 5, WALNUT, CLOTHS["wine"]); X.shade(12.4, 9.0, k, c); r.put("books", "s", 15.4, 0.17, w=3.2); r.hang("board", "n", 15.0, 3.0, 1.25, 0.95, None, ("AMAMUS AMATIS", "SUM ES EST", "ERRARE HUMANUM"), 61, words="AMO AMAS AMAT", stop=0.4); r.hang("picture", "n", 19.6, "maze", 1.6, 1.2, 1.1); X.desk(19.4, 8.8, k, -Q, seed=62, screen=False, seat=CLOTHS["wine"])
    r.put("books", "w", 9.6, 0.2, w=2.6, d=0.4, fill="jars", wood=PINE); X.line(12, 13.6, 21, 13.6, k, c, 700); X.sofa(25.4, 10.6, k, math.pi, "wine"); X.lamp(26.8, 10.4, k, c); X.plant(24.0, 10.3, k, 9); X.boxes(2.1, 11.3, k, Q, 5); X.plate(10.3, 5.82, k, "n", "LATIN, GREEK", w=0.44)
    r = Room(X, k, -18.6, 5.98, -1.48, 14.92, NIGHT)  # the stage of the language clubs, one play in four tongues
    p = X.tier(-7.4, 6.6, -2.7, 13.6, k, 0.32, "w", "woodFloor#8a6a48@0.2"); m = p.mesh((0, 0, 0), True); zz = L[k] + 0.32
    for y0, y1 in ((6.6, 8.3), (11.9, 13.6)):  # the red curtain, drawn half open: the only one in the house
        n = 8
        for i in range(n): a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; u, v = -7.2 + 0.07 * (i % 2), -7.2 + 0.07 * ((i + 1) % 2); [m.face([(u, a, zz), (v, b, zz), (v, b, TOPS[k] - 0.05), (u, a, TOPS[k] - 0.05)], "canvas#6d1f26@0.3", (o, 0, 0)) for o in (-1, 1)]
    m.beam((-7.2, 6.6, TOPS[k] - 0.05), (-7.2, 13.6, TOPS[k] - 0.05), 0.05, 0.05, STEEL)
    for y, hh, col in ((8.6, 2.1, "paint#5d7a8a@0.2"), (10.1, 1.7, "paint#7a8a5d@0.2"), (11.7, 2.2, "paint#8a6d5d@0.2")): q = X.thing("scenery", -3.4, y, 0.08, 1.3, hh, k, z=0.32, supports=p.name); q.box((-0.04, -0.65, 0), (0.04, 0.65, hh), col, "z-"); [q.quad((-0.045, v - 0.18, 1.0), (-0.045, v + 0.18, 1.0), (-0.045, v + 0.18, 1.5), (-0.045, v - 0.18, 1.5), "paint#e8cf8a@0!0.4", (-1, 0, 0)) for v in (-0.3, 0.3)]
    for i in range(4): X.row(-9.4 - 1.05 * i, 10.1, k, Q * -1, (8, 9, 9, 7)[i], cloth=CLOTHS["wine"], gone=((3,), (), (0, 8), (2, 5))[i])
    for x in (-16.0, -14.2): m = X.thing("rack", x, 13.9, 1.6, 0.6, 1.7, k); [m.beam((o * 0.75, 0, 0), (o * 0.75, 0, 1.7), 0.04, 0.04, STEEL, up=(0, 1, 0)) for o in (-1, 1)]; m.beam((-0.75, 0, 1.68), (0.75, 0, 1.68), 0.04, 0.04, STEEL); [m.box((-0.68 + 0.17 * i, -0.24, 0.5 + 0.12 * ((i * 3) % 4)), (-0.6 + 0.17 * i, 0.24, 1.62), list(CLOTHS.values())[(i + int(-x)) % 7], "z-") for i in range(8)]
    X.kit.light((-6.0, 10.1, TOPS[k] - 0.4), "#ffd9a0", 700, 8, c); X.line(-15.6, 7.0, -15.6, 12.8, k, c, 500); r.hang("picture", "s", -11.2, "face", 1.0, 1.3, 1.1); r.hang("picture", "n", -8.6, "cave", 1.6, 1.2, 1.1); X.boxes(-22.0, 11.0, k, 0, 6); X.boxes(-20.4, 14.4, k, 0, 7); X.plate(-6.9, 5.82, k, "n", "THE STAGE", w=0.42)
    r = Room(X, k, -23.0, -35.6, -16.08, -26.08, CLAY)  # two lecturers who have shared a room for thirty years and drew a line on the floor
    m = X.on(-19.5, -31, k); m.quad((-22.9, -30.86, L[k] + 0.006), (-17.2, -30.86, L[k] + 0.006), (-17.2, -30.76, L[k] + 0.006), (-22.9, -30.76, L[k] + 0.006), "paint#e9e6dc@0.1", (0, 0, 1)); X.desk(-21.0, -33.4, k, Q, 1.9, 0.85, None, 70, WALNUT, CLOTHS["wine"], False); X.desk(-21.0, -28.2, k, Q, 1.7, 0.75, 1, 71, PINE, CLOTHS["blue"]); r.put("books", "e", -33.6, 0.17, w=3.0); X.rug(-20.0, -33.2, k, 3.6, 2.8); r.put("files", "e", -28.2, 0.3, 4, "paint#d8d4c8@0.15"); r.put("armchair", "n", -22.2, 0.42, "blue"); r.hang("picture", "n", -17.4, "axes", 1.2, 0.9); X.lamp(-22.5, -32.0, k, c); X.line(-19.5, -30.4, -19.5, -27.0, k, c); X.plate(-15.92, -29.7, k, "w", "2 LECTURERS", w=0.42)
    r = Room(X, k, -23.0, -25.92, -16.08, -17.28, BONE)  # Japanese: mats, low tables, shoes at the door
    for i in range(2):
        for j in range(3): X.rug(-20.9 + 2.1 * i, -23.6 + 2.0 * j, k, 2.0, 1.9, "carpet#b9ab78@0.35", "carpet#3f4a3a@0.35")
    for x, y in ((-20.9, -22.6), (-18.9, -20.6)):
        m = X.on(x, y, k); z = L[k]; m.box((x - 0.6, y - 0.4, z + 0.3), (x + 0.6, y + 0.4, z + 0.35), WALNUT); [m.box((x + a * 0.5 - 0.04, y + b * 0.3 - 0.04, z), (x + a * 0.5 + 0.04, y + b * 0.3 + 0.04, z + 0.3), WALNUT, "z- z+") for a in (-1, 1) for b in (-1, 1)]; X.papers(m, x, y, z + 0.354, 3, 0.7, 0.4, int(-x)); [m.box((x + a - 0.25, y + b - 0.25, z + 0.02), (x + a + 0.25, y + b + 0.25, z + 0.1), CLOTHS[q], "z-") for a, b, q in ((-0.95, 0, "blue"), (0.95, 0.05, "red"), (0.1, -0.75, "ochre"))]
    for i, u in enumerate((-24.9, -24.0, -18.6)):
        m, at, f, w_ = X.sheet(-16.08, u, k, "e", 0.6, 1.7, 0.8, PAPER, WALNUT, 0.012); X.strokes(m, at, [(0, [(0.3, 0.8), (0.7, 0.84)]), (0, [(0.5, 0.92), (0.48, 0.6), (0.3, 0.5)]), (0, [(0.5, 0.72), (0.74, 0.52)]), (i % 2, [(0.3, 0.34), (0.7, 0.36), (0.66, 0.14), (0.34, 0.14), (0.3, 0.34)]), (0, [(0.5, 0.4), (0.5, 0.1)])], 0.6, 1.7, f, INKS["light"], 0.035)
    for x, y in ((-20.9, -19.0), (-18.8, -24.0)): X.shade(x, y, k, c, 1.0, 0.3, "paint#f1e6c8@0!0.3", 260)
    r.put("books", "s", -17.7, 0.17, w=2.4, high=1.1); X.plant(-22.6, -25.4, k, 6, 1.6); X.plate(-15.92, -20.8, k, "w", "JAPANESE", w=0.4)
    r = Room(X, k, -23.0, -17.12, -16.08, -9.6, CLAY)  # voices that nobody speaks with any more, on tape
    for i, x in enumerate((-21.8, -19.4)):
        m = X.books(x, -12.4, k, Q, 4.0, 2.1, 0.36, GREY, "boxes", True)
    r.put("counter", "s", -17.6, 0.36, w=2.6, stuff=lambda m, z: [(m.box((-1.0 + 1.0 * i, -0.2, z), (-0.35 + 1.0 * i, 0.25, z + 0.3), GRAPH, "z-"), [m.tube((-0.84 + 1.0 * i + 0.33 * j, -0.2, z + 0.16), (-0.84 + 1.0 * i + 0.33 * j, -0.24, z + 0.16), 0.13, "steel#b9bcbd@0.1", 10) for j in (0, 1)]) for i in range(2)]); X.chairs([(-18.1, -15.8, 0.2), (-17.0, -15.8, -0.1)], k); r.hang("board", "e", -15.4, 1.8, 1.1, 0.95, "face", 0, 1, False); X.line(-20.6, -15.6, -20.6, -10.2, k, c, 500); X.line(-17.6, -14.8, -17.6, -10.2, k, c, 700)
    r = Room(X, k, -20.5, -9.55, -16.08, -2.8, CLAY, "we"); r.put("books", "w", -7.6, 0.2, w=3.2, d=0.4, fill="boxes", wood=GREY); r.put("books", "w", -4.3, 0.2, w=2.2, d=0.4, fill="boxes", wood=GREY); r.hang("picture", "e", -7.8, "face", 1.0, 1.3, 1.0); r.hang("picture", "e", -6.2, "blot", 1.0, 1.3, 1.0); r.hang("picture", "e", -4.6, "tree", 1.0, 1.3, 1.0); X.line(-18.2, -8.6, -18.2, -3.6, k, c, 500, light=False)
    r = Room(X, k, -23.2, -2.7, -16.08, 7.0, CLAY); X.armchair(-21.6, -0.6, k, Q, "wine"); X.armchair(-21.6, 1.4, k, Q, "wine"); X.armchair(-19.0, 0.4, k, -Q, "ochre"); X.round(-20.3, 0.5, k, 0.4, 0, WALNUT); X.rug(-20.4, 0.4, k, 4.2, 3.4); X.lamp(-21.9, 2.6, k, c); r.put("books", "e", 1.6, 0.2, w=3.2, d=0.4, fill="boxes", wood=GREY); m = X.thing("gramophone", -18.4, 3.8, 0.7, 0.6, 0.9, k, 0.6); boxed(m, 0, 0, 0, 0.7, 0.6, 0.8, WALNUT); m.tube((0, 0.1, 0.8), (0, 0.0, 1.15), 0.04, "steel#b8953f@0.1", 6, 0.34, False); X.plant(-22.6, 6.3, k, 4, 1.5); X.big(-16.08, -1.6, k, "e", "LISTEN", 0.3, 1.8, "paint#6b3a2c@0.1"); X.plate(-15.92, -11.8, k, "w", "VOICES", w=0.36)
    r = Room(X, k, -13.12, -35.6, -6.7, -26.08, STRAW)  # German: the long table of the regulars
    m = X.table(-9.9, -31.0, k, 1.2, 4.6, 0, WALNUT); X.chairs([(-9.0, -32.6 + 1.05 * i, -Q) for i in range(4)] + [(-10.8, -32.3 + 1.05 * i, Q) for i in range(4) if i != 1], k, seat=CLOTHS["green"]); [m.tube((0.2 * (-1) ** i, -1.7 + 0.8 * i, 0.74), (0.2 * (-1) ** i, -1.7 + 0.8 * i, 0.9), 0.05, ("paint#8a8f96@0.1", "paint#6a7f9a@0.1")[i % 2], 7) for i in range(5)]; r.hang("board", "n", -8.2, 2.4, 1.25, 0.9, None, ("DER TISCH", "DIE LAMPE", "DAS MESSER?", "FRAG NICHT WARUM"), 77, words="DER DIE DAS"); r.hang("map", "w", -33.5, 2.6); r.put("books", "w", -28.0, 0.17, w=2.6); X.shade(-9.9, -32.2, k, c); X.shade(-9.9, -29.9, k, c); X.plate(-13.28, -29.8, k, "e", "GERMAN", w=0.36)
    r = Room(X, k, -13.12, -25.92, -6.7, -17.28, SKY)  # Arabic: the writing desks stand slanted, the ink is still open
    for i in range(3):
        for j in range(2):
            x, y = -10.9 + 2.6 * j, -24.0 + 2.1 * i; m = X.thing("writing", x, y, 1.4, 0.7, 0.8, k); m.box((-0.7, -0.35, 0.02), (0.7, 0.35, 0.66), WALNUT, "z- z+ y-"); m.face([(-0.7, -0.35, 0.66), (0.7, -0.35, 0.66), (0.7, 0.35, 0.8), (-0.7, 0.35, 0.8)], OAK, (0, -0.2, 1)); s = lambda u, v, o: (u, -0.3 + v, 0.674 + 0.2 * v + 0.004); m.face([s(-0.45, 0.02, 0), s(0.45, 0.02, 0), s(0.45, 0.55, 0), s(-0.45, 0.55, 0)], PAPER, (0, -0.2, 1)); X.strokes(m, lambda u, v, o: (u, -0.28 + v, 0.684 + 0.2 * v), [(0, arc(0.3, 0.6, 0.18, 0.2, 3.3, 6.2, 8)), (0, arc(0.68, 0.6, 0.2, 0.26, 3.2, 6.4, 8)), (0, [(0.5, 0.9), (0.5, 0.3)]), (1, [(0.28, 0.24), (0.32, 0.24)])], 0.8, 0.5, (0, -0.2, 1), INKS["light"], 0.02); X.chair(x, y - 0.6, k, math.pi, CLOTHS["blue"])
    m, at, f, u = X.sheet(-13.12, -24.0, k, "w", 2.6, 1.2, 1.0, "paint#23415a@0.1", "steel#b8953f@0.1"); X.strokes(m, at, [(0, arc(0.22, 0.5, 0.14, 0.3, 3.0, 6.3, 12)), (0, arc(0.52, 0.52, 0.12, 0.28, 3.0, 6.3, 12)), (0, arc(0.78, 0.5, 0.12, 0.3, 2.6, 6.3, 12)), (0, [(0.66, 0.9), (0.65, 0.4)]), (4, [(0.5, 0.1), (0.54, 0.1)]), (0, [(0.1, 0.86), (0.36, 0.8)])], 2.4, 1.1, f, INKS["dark"], 0.07); r.hang("picture", "n", -7.6, "maze", 1.1, 1.1, 1.0); r.put("books", "w", -18.7, 0.17, w=2.0); r.lines(2, "y", c, 700, lit=(1,)); X.plate(-13.28, -20.7, k, "e", "ARABIC", w=0.36)
    X.seat(-11.8, -16.8, k, math.pi, 1.5); X.plant(-12.7, -9.6, k, 5, 1.2); Room(X, k, -13.12, -17.12, -6.7, -9.08, CLAY, "nsw"); X.b.cork(-12.2, -17.12, L[k], (0, 1), 1.4, 1.1, 14)
    r = Room(X, k, -13.12, -2.7, -0.88, 3.02, MOSS)  # Russian: tea is always on
    r.put("counter", "w", 0.6, 0.35, w=3.0, stuff=lambda m, z: (m.lathe([(0.1, 0), (0.17, 0.1), (0.19, 0.34), (0.1, 0.42), (0.06, 0.5), (0, 0.52)], (0, 0, z), "steel#c39a3c@0.1", 10), [m.tube((0.45 + 0.14 * i, -0.1, z), (0.45 + 0.14 * i, -0.1, z + 0.1), 0.035, PAPER, 6) for i in range(4)])); m = X.table(-6.0, -0.6, k, 4.4, 1.1, 0, OAK); X.papers(m, 0, 0, 0.744, 7, 3.8, 0.7, 80); X.chairs([(-7.6 + 1.1 * i, -1.55, math.pi) for i in range(4)] + [(-7.2 + 1.2 * i, 0.4, 0) for i in range(3)], k, seat=CLOTHS["red"]); r.hang("map", "n", -4.8, 3.6, 0.95); r.put("books", "n", -8.0, 0.17, w=1.8); X.shade(-7.0, -0.6, k, c); X.shade(-5.0, -0.6, k, c)
    r = Room(X, k, -13.12, -8.92, -8.1, -3.1, MOSS, "wes"); X.table(-10.4, -5.8, k, 0.9, 0.9, 0.3, WALNUT); X.chairs([(-10.6, -6.7, math.pi), (-10.2, -4.95, 0)], k, seat=CLOTHS["wine"]); X.shade(-10.4, -5.8, k, c); r.put("books", "e", -6.0, 0.17, w=3.0); r.put("sofa", "w", -7.4, 0.42, "wine", 2.0); X.plate(-9.2, 3.18, k, "s", "RUSSIAN", w=0.36)
    m = X.on(-10.4, -5.8, k); zz = L[k] + 0.744  # a game of chess in the middle of its end
    for i in range(8):
        for j in range(8):
            if (i + j) % 2: u, v = -10.4 - 0.28 + 0.07 * i, -5.8 - 0.28 + 0.07 * j; m.quad((u, v, zz), (u + 0.07, v, zz), (u + 0.07, v + 0.07, zz), (u, v + 0.07, zz), DARK, (0, 0, 1))
    for i, j, w_ in ((1, 1, 0), (4, 2, 0), (6, 6, 1), (5, 7, 1), (3, 5, 0), (6, 1, 0), (2, 6, 1)): u, v = -10.4 - 0.245 + 0.07 * i, -5.8 - 0.245 + 0.07 * j; m.tube((u, v, zz), (u, v, zz + 0.09 + 0.03 * ((i + j) % 2)), 0.02, WALNUT if w_ else PAPER, 6, 0.012)
    r = Room(X, k, -0.72, -2.7, 8.32, 3.02, CLAY)  # the kitchen, with recipes in nine languages
    r.put("counter", "n", 5.4, 0.32, w=4.8, sink=True, stuff=lambda m, z: (boxed(m, 1.4, 0.05, z, 0.5, 0.36, 0.3, STEEL), boxed(m, 2.0, 0.05, z, 0.3, 0.3, 0.36, RED), [m.tube((-1.9 + 0.28 * i, 0.05, z), (-1.9 + 0.28 * i, 0.05, z + 0.16), 0.1, ("steel#a85a3a@0.1", STEEL, GREEN)[i % 3], 8) for i in range(4)])); m = X.thing("fridge", 0.9, 2.6, 0.75, 0.7, 1.8, k, 0, "metalSheet"); boxed(m, 0, 0, 0, 0.75, 0.7, 1.8, "paint#d9d8cf@0.1"); [m.quad((-0.25 + 0.2 * i, -0.355, 1.1 + 0.14 * (i % 2)), (-0.12 + 0.2 * i, -0.355, 1.1 + 0.14 * (i % 2)), (-0.12 + 0.2 * i, -0.355, 1.28 + 0.14 * (i % 2)), (-0.25 + 0.2 * i, -0.355, 1.28 + 0.14 * (i % 2)), (YELLOW, BLUE, RED)[i], (0, -1, 0)) for i in range(3)]; m = X.table(4.0, -0.9, k, 3.4, 1.0, 0, PINE); X.chairs([(2.9 + 1.1 * i, -1.8, math.pi) for i in range(3)] + [(3.2, 0.0, 0), (5.0, 0.0, 0.3)], k, seat=CLOTHS["ochre"]); X.shade(3.1, -0.9, k, c); X.shade(4.9, -0.9, k, c); [r.hang("picture", "w", y, d, 0.6, 0.8, 1.2) for y, d in ((-2.0, "blot"), (1.4, "maze"))]; X.plant(7.9, -2.2, k, 3)
    r = Room(X, k, 8.48, -2.7, 27.5, 3.02, SKY)  # assistants: a row of desks under the windows, all of them marking the same exam
    for i in range(6): x = 10.6 + 2.45 * i; X.desk(x, -1.95, k, math.pi, 1.7, 0.75, i % 3 if i in (1, 4) else None, 90 + i, (OAK, PINE)[i % 2], list(CLOTHS.values())[i % 7], i % 3 != 2)
    for x in (13.0, 15.2, 17.4): r.put("books", "n", x, 0.17, w=2.0, wood=(OAK, WALNUT, PINE)[int(x) % 3])
    r.hang("board", "n", 24.0, 3.4, 1.25, 0.9, None, ("ROW 1 - 4  DONE", "ROW 5  ASLEEP", "PIZZA AT 7"), 97, False, words="313 EXAMS TO GO"); X.boxes(26.8, 2.5, k, 0, 8); X.boxes(11.2, 2.3, k, Q, 9); X.line(10, 0.6, 16.4, 0.6, k, c); X.line(19.0, 0.6, 26, 0.6, k, c, light=False); X.plate(10.8, 3.18, k, "s", "ASSISTANTS", w=0.44); X.plate(20.9, 3.18, k, "s", "ASSISTANTS", w=0.44)


# ------------------------------------------------------------------ The fourth floor: whoever wanted to be left alone
def attic():
    k, c = 3, T(3)
    r = Room(X, k, -23.2, 15.08, -1.48, 25.12, CLAY)  # where the old relief models go
    for x, y, w, d, n, t in ((-19.6, 18.4, 3.0, 2.1, "hills", 0), (-14.6, 21.8, 2.6, 1.8, "town", Q), (-8.4, 18.8, 3.0, 2.1, "town", math.pi)): relief(x, y, k, w, d, n, t, 0.42, 0.62, None, ("paint#a49a86@0.3", "paint#b0a590@0.3", "paint#bdb29c@0.3", "paint#c8bea8@0.3", "paint#d3cab6@0.3") if n == "hills" else None)
    [crate(x, y, k, i + 10) for i, (x, y) in enumerate(((-22.6, 21.6), (-22.6, 22.4), (-21.9, 21.7), (-4.0, 23.9), (-4.8, 24.2)))]; r.put("books", "n", -17.4, 0.25, w=3.6, d=0.5, fill="boxes", wood=GREY); r.put("books", "n", -7.0, 0.25, w=3.0, d=0.5, fill="boxes", wood=GREY); r.put("books", "s", -5.4, 0.25, w=3.6, d=0.5, fill="rocks", wood=GREY); r.hang("map", "s", -15.6, 3.6, 0.9, title="1931", field="paint#c9b98a@0.2", land=("paint#9a7c4c@0.2",)); X.boxes(-10.6, 22.4, k, 0.3, 11); X.boxes(-17.6, 22.9, k, 1.2, 12); X.line(-19.6, 16.2, -19.6, 23.6, k, c, 700); X.line(-8.4, 16.2, -8.4, 23.6, k, c, light=False); X.plate(-1.32, 13.7, k, "w", "OLD RELIEFS", w=0.44)
    r = Room(X, k, -23.2, 25.28, -1.48, 35.0, SKY)  # small aircraft that map the river from above
    for i, (x, y) in enumerate(((-19.4, 30.4), (-13.8, 31.0), (-8.0, 30.4))):
        m = X.table(x, y, k, 3.4, 1.4, 0, "planks#b99a6c@0.2", 0.92)
        for j in range(2):
            u, v, z = -0.85 + 1.7 * j, 0.05 * (-1) ** (i + j), 0.92 + 0.1; boxed(m, u, v, z, 0.3, 0.2, 0.09, (DARK, "paint#d9d6cc@0.1", "paint#d9702c@0.1")[(i + j) % 3], "")
            for a in range(4): t = math.pi / 4 + a * Q; e = (u + 0.42 * math.cos(t), v + 0.42 * math.sin(t), z + 0.06); m.beam((u, v, z + 0.05), e, 0.03, 0.02, DARK, caps=False); m.tube((e[0], e[1], z - 0.1), (e[0], e[1], z + 0.07), 0.018, STEEL, 4, caps=False); m.face([(e[0] + 0.2 * math.cos(math.pi * q / 5), e[1] + 0.2 * math.sin(math.pi * q / 5), z + 0.075) for q in range(10)], "paint#565b60@0.2", (0, 0, 1))
        X.chairs([(x - 0.8, y - 1.05, math.pi), (x + 0.9, y + 1.05, 0)], k, seat=CLOTHS["grey"])
    m = X.b.above(-12, 28, L[k]); boxed(m, -11.2, 28.0, TOPS[k] - 0.75, 2.4, 0.3, 0.12, "paint#d9702c@0.1", ""); m.box((-11.4, 26.2, TOPS[k] - 0.62), (-10.9, 29.8, TOPS[k] - 0.59), "paint#e8e4d8@0.1"); [m.beam((x, 28.0, TOPS[k] - 0.6), (x, 28.0, TOPS[k]), 0.01, 0.01, STEEL, up=(1, 0, 0), caps=False) for x in (-12.0, -10.4)]
    r.put("counter", "s", -17.4, 0.36, w=4.0, body=GREY, stuff=lambda m, z: [boxed(m, -1.6 + 0.62 * i, 0.05, z, 0.36, 0.3, 0.12 + 0.07 * (i % 3), (RED, DARK, YELLOW, GREY, BLUE, DARK)[i]) for i in range(6)]); r.hang("picture", "s", -6.4, "water", 2.0, 1.3, 1.0); r.put("books", "s", -21.6, 0.2, w=2.2, d=0.4, fill="boxes", wood=GREY); r.hang("board", "e", 30.6, 3.2, 1.25, 0.9, "wind", 5, 101, False); r.lines(3, "x", c, 900, lit=(1,)); X.plate(-1.32, 24.6, k, "w", "DRONES", w=0.36)
    r = Room(X, k, 1.48, 25.28, 27.5, 35.0, MOSS)  # caves: the club that found the hole behind the house first
    m, at, f, u = X.sheet(15.4 + 1.2, 25.283, k, "s", 6.0, 1.9, 0.75, "paint#d8cba4@0.2", WALNUT)
    X.strokes(m, at, [(0, [(0.02, 0.86), (0.2, 0.84), (0.3, 0.88), (0.52, 0.85), (0.6, 0.85), (0.98, 0.82)]), (0, [(0.52, 0.85), (0.53, 0.6), (0.44, 0.5), (0.3, 0.47), (0.16, 0.36), (0.1, 0.22), (0.24, 0.12), (0.5, 0.1), (0.76, 0.16), (0.9, 0.3), (0.8, 0.42), (0.66, 0.46), (0.585, 0.6), (0.6, 0.85)]), (2, [(0.13, 0.26), (0.88, 0.26)]), (2, [(0.17, 0.22), (0.82, 0.22)]), (2, [(0.24, 0.18), (0.76, 0.18)]), (1, [(0.55, 1.0), (0.56, 0.3)]), (1, arc(0.56, 0.32, 0.012, 0.03, n=6)), (0, [(0.3, 0.86), (0.3, 0.97), (0.44, 0.97), (0.44, 0.86)])], 5.8, 1.8, f, INKS["light"], 0.02); m.text("PICKARD STREET", at(1.5, 1.62), 0.11, RED, 0.004, right=u, fit=2.4); m.text("DERRICK HALL", at(-0.75, 1.66), 0.07, WALNUT, 0.004, right=u, fit=0.8); m.text("WATER. HOW DEEP", at(0.4, 0.3), 0.1, BLUE, 0.004, right=u, fit=2.4)
    m = X.on(16, 26, k)
    for i in range(6): x = 4.4 + 0.75 * i; a = X.on(x, 34, k)  # ropes in coils on the floor, and helmets with lamps
    for i in range(5): x, y = 20.2 + 0.72 * i, 26.0; m = X.on(x, y, k); [m.lathe([(0.24 - 0.02 * j, 0.05 * j), (0.27 - 0.02 * j, 0.05 * j + 0.03), (0.22 - 0.02 * j, 0.05 * j + 0.05)], (x, y, L[k]), ("paint#c9542e@0.3", "paint#3f6f9a@0.3", "paint#d8c24a@0.3")[i % 3], 10) for j in range(3)]
    r.put("lockers", "w", 32.2, 0.21, 8, "paint#5b6b52@0.2"); m = X.table(9.0, 30.6, k, 4.8, 1.6, 0, PINE, 0.78); X.papers(m, 0.4, 0, 0.784, 8, 3.8, 1.0, 105); [(m.lathe([(0.15, 0.0), (0.12, 0.09), (0.0, 0.14)], (-1.9 + 0.55 * i, 0.45, 0.78), (RED, YELLOW, "paint#e9e6dc@0.1")[i], 8), boxed(m, -1.9 + 0.55 * i, 0.3, 0.83, 0.07, 0.05, 0.05, "paint#fff2c8@0!0.6" if i == 1 else GREY, "")) for i in range(3)]; X.chairs([(7.4 + 1.3 * i, 29.4, math.pi) for i in range(3)] + [(8.0, 31.8, 0), (10.4, 31.8, 0.2)], k, seat=CLOTHS["green"]); relief(17.6, 31.0, k, 2.8, 2.1, "hills", 0, 0.5, 0.7); r.put("bed", "e", 32.4, 0.4, "red"); X.boxes(26.6, 28.6, k, Q, 13); X.sofa(22.6, 33.6, k, 0.2, "ochre", 2.2); X.shade(8.0, 30.6, k, c, 1.2, 0.3); X.shade(10.2, 30.6, k, c, 1.2, 0.3); X.line(14.0, 27.0, 19.2, 27.0, k, c, 800); X.shade(17.6, 31.0, k, c, 0.9, 0.3); X.lamp(24.2, 33.8, k, c); X.plate(1.32, 28.2, k, "e", "THE CAVE CLUB", w=0.46)
    r = Room(X, k, 1.48, 15.08, 27.5, 25.12, STRAW, "wsn")  # seedlings in long beds under lilac light: which plant wants which soil
    for i in range(4):
        for j in range(2):
            x, y = 6.2 + 4.1 * i, 18.0 + 4.0 * j; m = X.thing("bed", x, y, 3.0, 1.3, 1.0, k, 0, "concrete"); m.box((-1.5, -0.65, 0.35), (1.5, 0.65, 0.8), PINE, "z- z+"); [m.box((a * 1.4 - 0.05, b * 0.55 - 0.05, 0), (a * 1.4 + 0.05, b * 0.55 + 0.05, 0.35), PINE, "z- z+") for a in (-1, 1) for b in (-1, 1)]; m.quad((-1.46, -0.61, 0.76), (1.46, -0.61, 0.76), (1.46, 0.61, 0.76), (-1.46, 0.61, 0.76), ("granite#5b4634@0.5", "granite#8a5a38@0.5", "granite#a9865a@0.5", "granite#6b6a5c@0.5")[i], (0, 0, 1))
            for q in range(6): X.bush(m, -1.2 + 0.48 * q, 0.28 * (-1) ** q, 0.74, 0.14 + 0.09 * ((i * 2 + j + q) % 5), q + i * 8, 3)
            lamp = (i + j) % 2 == 0; z = TOPS[k] - 1.0; a = X.b.above(x, y, L[k]); a.box((x - 1.3, y - 0.08, z), (x + 1.3, y + 0.08, z + 0.06), "paint#e6b8ff@0!0.9" if lamp else "paint#8a8490@0.1"); [a.beam((x + o, y, z), (x + o, y, TOPS[k]), 0.01, 0.01, STEEL, up=(1, 0, 0), caps=False) for o in (-1.1, 1.1)]
            if lamp: X.kit.light((x, y, z - 0.25), "#e0a8ff", 420, 6, c)
    r.put("counter", "n", 16.0, 0.36, w=4.0, sink=True, stuff=lambda m, z: [m.lathe([(0.07, 0), (0.1, 0.16), (0.08, 0.16), (0, 0.14)], (-1.6 + 0.25 * i, 0.05, z), "paint#9a5a40@0.3", 7) for i in range(4)]); r.put("books", "s", 15.6, 0.25, w=3.4, d=0.5, fill="jars", wood=GREY); r.hang("board", "s", 6.2, 3.2, 1.25, 0.9, None, ("CLAY  12 CM", "CHALK  4 CM", "SAND  DEAD", "PEAT  TOO TALL"), 107, words="DAY 41  DO NOT WATER"); r.hang("picture", "n", 6.2, "layers", 2.2, 1.2); X.boxes(26.6, 21.6, k, Q, 14); X.line(24.9, 15.9, 24.9, 21.6, k, c, light=False); X.plate(1.32, 17.2, k, "e", "SEEDLINGS", w=0.42)
    r = Room(X, k, 8.08, 5.98, 22.8, 14.92, NIGHT)  # stones, by age: the floor of the room is a calendar
    for i in range(5):
        m = X.thing("case", 10.4 + 2.6 * i, 11.6, 1.9, 0.75, 1.05, k, 0, "woodDoor"); m.box((-0.95, -0.37, 0), (0.95, 0.37, 0.8), WALNUT, "z-"); [m.quad((-0.95, o * 0.375, 0.8), (0.95, o * 0.375, 0.8), (0.95, o * 0.375, 1.05), (-0.95, o * 0.375, 1.05), "paint#9fb8bc@0.02", (0, o, 0)) for o in (-1, 1)]
        m.box((-0.95, -0.37, 1.03), (0.95, 0.37, 1.05), "paint#a9c0c2@0.02", "z-"); m.text(("GRANITE", "SLATE", "CORAL", "CHALK", "GRAVEL")[i], (0, -0.375, 0.5), 0.12, "steel#c9a95c@0.15", 0.006, fit=1.7)
        X.kit.light((10.4 + 2.6 * i, 11.4, L[k] + 1.9), "#ffe2b8", 130, 3.5, c) if i % 2 == 0 else None
    r.put("books", "s", 15.8, 0.2, w=3.4, d=0.4, fill="rocks"); r.put("books", "s", 19.0, 0.2, w=2.4, d=0.4, fill="rocks", wood=OAK); r.put("books", "w", 8.4, 0.2, w=3.2, d=0.4, fill="rocks"); r.hang("picture", "n", 15.0, "layers", 3.0, 1.4, 1.0); X.table(17.4, 8.4, k, 2.0, 0.9, 0, OAK, 0.9); X.shade(17.4, 8.4, k, c); X.boxes(25.2, 10.55, k, 0, 15); X.boxes(26.75, 10.9, k, Q, 16); X.boxes(2.1, 11.3, k, Q, 17); X.plate(10.3, 5.82, k, "n", "STONES", w=0.36)
    r = Room(X, k, -18.6, 5.98, -1.48, 14.92, SAGE)  # people who still draw maps by hand
    for i, (x, y, t) in enumerate(((-15.8, 10.4, 0.0), (-11.6, 12.0, 0.0), (-7.4, 10.4, 0.0), (-3.7, 12.0, 0.0))):
        m = X.table(x, y, k, 2.4, 1.3, t, OAK, 0.9); m.quad((-1.0, -0.5, 0.905), (0.9, -0.5, 0.905), (0.9, 0.5, 0.905), (-1.0, 0.5, 0.905), PAPER, (0, 0, 1)); X.strokes(m, lambda u, v, o: (-0.05 + u, -0.48 + v, 0.908), DRAWN[("water", "graph", "layers", "wind")[i]] + (DRAWN["layers"] if i % 2 else []), 1.8, 0.95, (0, 0, 1), INKS["light"], 0.011); X.shade(x - 0.4, y, k, c, 1.25, 0.24, ("paint#3f5a42@0.15", "paint#a87f35@0.15")[i % 2], 300); X.chair(x + 0.2, y - 1.0, k, math.pi, CLOTHS["brown"])
    r.hang("map", "s", -11.3, 3.0, title="DRAWN BY HAND"); r.hang("picture", "e", 9.4, "water", 2.4, 1.4, 0.95); r.put("drawers", "n", -17.0, 0.5, top=2); r.put("drawers", "n", -15.3, 0.5, wood=WALNUT, top=2); r.hang("map", "n", -6.0, 2.6); X.books(-21.4, 14.7, k, 0, 2.6, 1.2, fill="boxes"); X.boxes(-22.0, 11.0, k, 0, 18); X.plate(-6.9, 5.82, k, "n", "DRAWN BY HAND", w=0.46)
    r = Room(X, k, -23.0, -35.6, -16.08, -26.08, BONE)  # the town a hundred years ago, collected by the retired
    m = X.table(-19.6, -30.6, k, 2.6, 1.4, 0, WALNUT); X.papers(m, 0, 0, 0.744, 9, 2.2, 1.0, 120); X.chairs([(-20.3, -31.7, math.pi), (-18.9, -31.7, math.pi), (-19.6, -29.4, 0)], k, seat=CLOTHS["wine"]); X.shade(-19.6, -30.6, k, c); r.put("files", "e", -33.4, 0.3, 6, "paint#7a6a52@0.25"); r.put("drawers", "e", -28.2, 0.5, wood=WALNUT, top=2); [r.hang("picture", "n", x, d, 0.7, 0.9, 1.1) for x, d in ((-22.4, "face"), (-21.5, "maze"), (-18.4, "face"), (-17.4, "water"))]; X.boxes(-22.3, -27.0, k, 0, 19); X.plate(-15.92, -29.7, k, "w", "OLD TOWN", w=0.4)
    r = Room(X, k, -23.0, -25.92, -16.08, -17.28, SAND)  # chess, all afternoon
    for i, (x, y) in enumerate(((-21.4, -23.6), (-18.2, -23.2), (-21.2, -20.6), (-18.2, -19.4))):
        m = X.table(x, y, k, 0.9, 0.9, 0.12 * (i - 1), OAK); [m.quad((-0.28 + 0.07 * a, -0.28 + 0.07 * b, 0.744), (-0.21 + 0.07 * a, -0.28 + 0.07 * b, 0.744), (-0.21 + 0.07 * a, -0.21 + 0.07 * b, 0.744), (-0.28 + 0.07 * a, -0.21 + 0.07 * b, 0.744), DARK, (0, 0, 1)) for a in range(8) for b in range(8) if (a + b) % 2]
        for q in range(7): a, b = (q * 3 + i * 2) % 8, (q * 5 + i) % 8; m.tube((-0.245 + 0.07 * a, -0.245 + 0.07 * b, 0.744), (-0.245 + 0.07 * a, -0.245 + 0.07 * b, 0.84), 0.02, WALNUT if q % 2 else PAPER, 5, 0.012)
        X.chairs([(x, y - 0.8, math.pi), (x, y + 0.8, 0)], k, seat=CLOTHS[("red", "green", "blue", "ochre")[i]]); X.shade(x, y, k, c, 1.3, 0.2, "paint#33373b@0.2", 200) if i != 2 else None
    r.hang("board", "e", -24.3, 2.2, 1.2, 0.9, None, ("E4 E5", "NF3 NC6", "BB5 A6", "BXC6 ?"), 121, words="KNIGHT TAKES"); r.hang("picture", "e", -18.8, "tree", 1.4, 1.0); X.plate(-15.92, -20.8, k, "w", "CHESS", w=0.36)
    r = Room(X, k, -23.0, -17.12, -16.08, -9.6, NIGHT)  # the storm room: whoever counts lightning needs a bed
    r.put("bed", "s", -17.5, 0.4, "blue"); m = X.table(-20.6, -13.2, k, 1.0, 3.4, 0, GREY); [X.screen(m, 0.2, -1.2 + 0.8 * i, 0.74, -Q, i if i < 3 else None, 0.6) for i in range(4)]; X.chairs([(-21.5, -14.0, Q), (-21.5, -12.2, Q)], k, seat=CLOTHS["blue"]); r.hang("board", "e", -15.2, 2.2, 1.2, 0.9, None, ("MON 211", "TUE 48", "WED 3", "COUNT TEN, / 3 = KM"), 131, words="LAST FLASH  3.12"); X.kit.light((-20.2, -13.2, L[k] + 1.5), "#a8d0ff", 180, 5, c); X.line(-18.0, -15.6, -18.0, -10.4, k, c, 500)
    r = Room(X, k, -20.5, -9.55, -16.08, -2.8, NIGHT, "we"); r.hang("map", "e", -6.2, 4.0, 0.8, title=None, field="paint#22384a@0.1", land=("paint#4f6a72@0.1",)); r.put("files", "w", -6.2, 0.3, 6); X.line(-18.4, -8.6, -18.4, -3.6, k, c, light=False)
    r = Room(X, k, -23.2, -2.7, -16.08, 7.0, NIGHT); X.sofa(-21.9, 0.6, k, Q, "blue", 2.2); X.round(-20.2, 0.6, k, 0.42, 1); X.lamp(-22.3, 2.4, k, c); X.rug(-20.6, 0.6, k, 3.6, 3.0, "carpet#33475a@0.3"); r.put("books", "e", 0.6, 0.17, w=3.2); X.books(-20.0, 4.6, k, 0, 2.6, 1.4, back=True); X.plant(-22.6, 6.3, k, 8, 1.3); X.plate(-15.92, -11.8, k, "w", "STORMS", w=0.36)
    r = Room(X, k, -13.12, -35.6, -6.7, -26.08, MOSS)  # retired nine years ago, comes in every morning
    m = X.desk(-9.8, -33.0, k, 0, 2.2, 1.0, None, 140, WALNUT, CLOTHS["brown"], False); X.papers(m, -0.3, 0.1, 0.745, 9, 1.5, 0.7, 141); [X.books(-12.92, y, k, Q, 2.6, 2.2) for y in (-33.6, -28.0)]; r.put("books", "n", -12.0 + 3.6, 0.17, w=2.6); X.armchair(-7.6, -29.2, k, -0.7, "brown"); X.lamp(-7.2, -28.0, k, c); X.rug(-9.8, -32.2, k, 3.4, 4.0); X.shade(-9.8, -33.0, k, c, 1.3)
    rr = random.Random(9); m = X.on(-10, -29, k)
    for i in range(10): x, y = rr.uniform(-12.0, -7.4), rr.uniform(-34.8, -27.0) if i % 3 else -34.9; hh = rr.uniform(0.15, 0.6); q = (abs(y + 30.6) < 1.1 and x < -11.4) or (abs(x + 9.8) < 1.3 and -34.3 < y < -32.2) or (y > -27.4 and x < -9.4); None if q else [m.box((x - 0.15 + 0.02 * (j % 2), y - 0.11, L[k] + hh * j / 3), (x + 0.15 + 0.02 * (j % 2), y + 0.11, L[k] + hh * (j + 1) / 3), SPINES[(i + j) % 6], "z-") for j in range(3)]  # books in piles
    X.plate(-13.28, -29.8, k, "e", "EMERITUS", w=0.4)
    r = Room(X, k, -13.12, -25.92, -6.7, -17.28, SAND)  # soil in tall glasses; each stripe a flood
    for i in range(4):
        for j in range(2):
            x, y = -10.9 + 2.6 * j, -24.4 + 1.8 * i; m = X.table(x, y, k, 1.6, 0.6, 0, GREY, 0.84)
            for q in range(3):
                z = 0.84
                for s in range(3): hh = 0.12 + 0.05 * ((q + s + i) % 3); m.tube((-0.5 + 0.5 * q, 0, z), (-0.5 + 0.5 * q, 0, z + hh), 0.09, ("granite#6e563f@0.3", "granite#c7a26a@0.3", "granite#8a8f8c@0.3", "granite#b9693f@0.3")[(s + q + j) % 4], 6, caps=False); z += hh
                m.lathe([(0.09, 0), (0.0, 0.004)], (-0.5 + 0.5 * q, 0, z), "paint#7fa3a8@0.03", 7)
    r.hang("board", "w", -24.2, 2.6, 1.25, 0.9, "layers", 5, 151); r.hang("picture", "w", -18.7, "layers", 1.8, 1.1); r.lines(2, "y", c, 700, lit=(0,)); X.plate(-13.28, -20.7, k, "e", "FLOODS", w=0.36)
    X.plant(-12.7, -16.7, k, 7, 1.4); Room(X, k, -13.12, -17.12, -6.7, -9.08, SKY, "nsw"); X.seat(-11.8, -16.8, k, math.pi, 1.5)
    r = Room(X, k, -13.12, -2.7, -0.88, 3.02, ROSE)  # the student paper on the environment, two days before print
    for i, x in enumerate((-10.2, -6.6, -3.4)): m = X.table(x, -1.2, k, 2.0, 1.0, 0, PINE); X.screen(m, -0.4, 0.2, 0.74, 0, i, 0.6); X.papers(m, 0.4, 0, 0.744, 4, 0.8, 0.6, 160 + i); X.chair(x - 0.3, -0.35, k, 0, CLOTHS["red"])
    m, at, f, u = X.sheet(-5.6, 3.02, k, "n", 5.0, 1.6, 0.85, "canvas#b08a58@0.3", OAK)
    for i in range(14): a, b = -2.2 + 0.68 * (i % 7), 0.08 + 0.76 * (i // 7); m.quad(at(a - 0.22, b, 0.003), at(a + 0.22, b, 0.003), at(a + 0.22, b + 0.66, 0.003), at(a - 0.22, b + 0.66, 0.003), PAPER, f); m.quad(at(a - 0.18, b + 0.3, 0.005), at(a + 0.18, b + 0.3, 0.005), at(a + 0.18, b + 0.52, 0.005), at(a - 0.18, b + 0.52, 0.005), (BLUE, GREEN, RED, GREY, YELLOW)[(i * 3) % 5], f); [m.quad(at(a - 0.18, b + 0.06 + 0.06 * j, 0.005), at(a + 0.16, b + 0.06 + 0.06 * j, 0.005), at(a + 0.16, b + 0.08 + 0.06 * j, 0.005), at(a - 0.18, b + 0.08 + 0.06 * j, 0.005), GREY, f) for j in range(3)]
    X.line(-11.0, 0.8, -2.0, 0.8, k, c); r = Room(X, k, -13.12, -8.92, -8.1, -3.1, ROSE, "wes"); r.put("sofa", "e", -6.0, 0.42, "red", 2.4); r.put("copier", "w", -7.8, 0.36); r.put("boxes", "w", -6.0, 0.4); r.hang("board", "w", -6.0, 1.8, 0.9, 1.35, None, 3, 163, False); X.lamp(-8.5, -4.3, k, c); X.plate(-9.2, 3.18, k, "s", "THE PAPER", w=0.42)
    r = Room(X, k, -0.72, -2.7, 8.32, 3.02, SKY)  # a kitchen for one, and a very large kettle
    r.put("counter", "n", 5.0, 0.32, w=3.2, sink=True, stuff=lambda m, z: m.lathe([(0.17, 0), (0.2, 0.1), (0.12, 0.26), (0.03, 0.3), (0, 0.33)], (1.0, 0, z), "steel#b0633a@0.1", 10)); X.round(2.2, -0.8, k, 0.5, 2, PINE, CLOTHS["blue"]); X.shade(2.2, -0.8, k, c); X.sofa(5.6, -2.1, k, math.pi, "blue", 1.8); r.hang("picture", "n", 1.6, "cave", 1.4, 1.0); X.plant(-0.2, -2.2, k, 9, 1.3); r.put("lockers", "e", -1.6, 0.21, 4)
    r = Room(X, k, 8.48, -2.7, 27.5, 3.02, NIGHT)  # the southern sky, over the stallions
    m = X.thing("telescope", 14.4, -1.3, 0.8, 0.8, 1.5, k); [m.beam((0.42 * math.cos(a), 0.42 * math.sin(a), 0), (0, 0, 1.2), 0.05, 0.05, WALNUT, caps=False) for a in (0.4, 2.5, 4.6)]; m.tube((0.1, 0.5, 1.05), (-0.15, -0.75, 1.6), 0.1, "paint#e6e2d6@0.05", 10, 0.13); m.tube((0.12, 0.62, 1.0), (0.1, 0.5, 1.05), 0.045, DARK, 8)
    X.armchair(16.4, -0.6, k, 0.6 + math.pi, "blue"); X.armchair(12.6, -0.4, k, math.pi - 0.6, "blue"); X.table(20.8, -1.5, k, 3.2, 1.0, 0, WALNUT); X.chairs([(20.0, -0.65, 0), (21.6, -0.65, 0)], k); r.hang("board", "n", 14.4, 3.6, 1.25, 0.9, None, 7, 171, stop=0.2); m, at, f, u = X.sheet(24.2, 3.02, k, "n", 3.0, 1.5, 0.9, "paint#1a2436@0.1", WALNUT)
    pts = [(rr.uniform(-1.4, 1.4), rr.uniform(0.1, 1.4)) for _ in range(60)]
    for i, (a, b) in enumerate(pts): s = 0.008 + 0.012 * rr.random() ** 3; m.quad(at(a - s, b, 0.002), at(a, b - s, 0.002), at(a + s, b, 0.002), at(a, b + s, 0.002), CHALK, f)
    for a, b in zip(pts[::4], pts[1::4]):
        if math.dist(a, b) < 1.0: X.strokes(m, lambda u_, v, o: at(u_, v, o), [(4, [(a[0] + 0.5, a[1]), (b[0] + 0.5, b[1])])], 1, 1, f, INKS["dark"], 0.006)
    X.globe(25.8, -1.4, k, 0.5, 1.15, 0.6, "paint#2a3a58@0.05"); r.put("books", "n", 17.8, 0.17, w=2.2); X.rug(14.4, -0.8, k, 4.6, 2.8, "carpet#33475a@0.3", "carpet#a89868@0.3"); X.shade(20.8, -1.5, k, c); X.line(10.0, 0.8, 11.8, 0.8, k, c, 300); X.line(23.0, 0.8, 26.6, 0.8, k, c, light=False); X.plate(10.8, 3.18, k, "s", "THE SKY", w=0.36); X.plate(20.9, 3.18, k, "s", "THE SKY", w=0.36)


def corridors():
    """Every storey says on its corridor walls what it is about, and nobody walks a corridor without something to lean on or to hide behind."""
    N, S, W, E = 5.82, 3.18, -15.92, -13.28  # faces of the walls
    def seat(x, y, k, side, w=1.8): f = FACE[side]; X.seat(x + f[0] * 0.3, y + f[1] * 0.3, k, TURN[side], w)
    def locker(x, y, k, side, n, mat): f = FACE[side]; X.lockers(x + f[0] * 0.25, y + f[1] * 0.25, k, TURN[side], n, mat)
    # Below: lockers in two greens, lost things, and the way to the site
    k = 0; locker(-3.4, N, k, "n", 7, "paint#5f7a68@0.25"); locker(13.6, N, k, "n", 9, "paint#7f9684@0.25"); locker(15.2, S, k, "s", 6, "paint#5f7a68@0.25"); locker(W, -26.4, k, "w", 7, "paint#7f9684@0.25"); seat(4.0, S, k, "s"); X.b.cork(-6.2, S, L[k], (0, 1), 2.0, 1.1, 21); X.b.cork(E, -26.2, L[k], (-1, 0), 2.0, 1.1, 22); X.plant(26.9, 5.3, k, 11, 1.4); X.big(24.2, S, k, "s", "PLAY WITH NUMBERS", 0.26, 1.6, "paint#5f7a68@0.1")
    X.coats(E, -8.2, k, "e", 6, 2.2); m = X.on(-14, -8, k); [m.box((E - 0.3, -9.0 + 0.55 * i, L[k]), (E - 0.04, -8.7 + 0.55 * i, L[k] + 0.2 + 0.08 * (i % 2)), (CLOTHS["red"], CLOTHS["blue"], CLOTHS["ochre"], CLOTHS["green"])[i], "z-") for i in range(4)]
    f = (1, 0, 0); m = X.on(-15.5, -17, k); X.pen(m, lambda u, v, o: (W + 0.004 + o, -16.6 + u, L[k] + v), "TO THE HOLE", 0, 1.75, 0.2, RED, f, 3.0); [m.face([(W + 0.006, y + d, L[k] + 1.5 + e) for d, e in ((-0.25, 0.1), (0.15, 0.1), (0.15, 0.17), (0.35, 0.05), (0.15, -0.07), (0.15, 0.0), (-0.25, 0.0))], RED, f) for y in (-16.8,)]
    # Second floor: the river runs along the wall, from the spring at the south door to the relief of the town
    k = 1; blue = "paint#3f86a8@0.05"
    def river(m, at, out, a, b, seed):
        n = max(2, round((b - a) / 1.15)); z = lambda u: 1.35 + 0.16 * math.sin(u * 1.1 + seed) + 0.07 * math.sin(u * 2.7); w = 0.11
        for i in range(n): u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; m.face([at(u, z(u) - w), at(v, z(v) - w), at(v, z(v) + w), at(u, z(u) + w)], blue, out)
    for a, b, name in ((-35.4, -31.4, "THE SPRING"), (-29.8, -22.4, "SPRING LAKE"), (-20.8, -13.4, "SEWELL PARK"), (-11.8, 5.6, "RIO VISTA")):
        for u in range(int(a) - 1, int(b) + 1, 4):
            u0, u1 = max(a, u), min(b, u + 4)
            if u1 - u0 > 0.3: river(X.on(W + 0.4, (u0 + u1) / 2, k), lambda y, z: (W + 0.005, y, L[k] + z), (1, 0, 0), u0, u1, 0)
        X.pen(X.on(W + 0.4, (a + b) / 2, k), lambda u, v, o: (W + 0.004 + o, (a + b) / 2 + u, L[k] + v), name, 0, 1.72, 0.13, "paint#2f5f78@0.1", (1, 0, 0), 3.0)
    for a, b in ((-14.0, -8.6), (-7.0, -1.6)): river(X.on((a + b) / 2, N - 0.4, k), lambda x, z: (x, N - 0.005, L[k] + z), (0, -1, 0), a, b, 1)
    for a, b in ((6.0, 11.4), (12.0, 17.2)): river(X.on(1.8 - 0.8, (a + b) / 2, k), lambda y, z: (1.315, y, L[k] + z), (-1, 0, 0), a, b, 2)
    seat(3.4, S, k, "s"); seat(15.4, N, k, "n", 2.4); X.b.cork(24.4, S, L[k], (0, 1), 2.2, 1.1, 23); X.plant(-0.9, 34.4, k, 13, 1.3); seat(-1.32, 21.6, k, "w", 2.0); X.coats(1.32, 24.0, k, "e", 6, 2.0); seat(1.32, 32.2, k, "e", 1.8); X.map(15.4, S, k, "s", 3.4, 0.9); X.b.cork(-1.32, 28.6, L[k], (1, 0), 1.8, 1.1, 24)
    X.picture(E, -26.2, k, "e", "water", 1.6, 1.1, 1.1); X.picture(E, -8.0, k, "e", "layers", 1.8, 1.1, 1.1)
    # Third floor: good day in ten languages, each in its colour
    k = 2; words = (("HELLO", RED), ("HOLA", YELLOW), ("BONJOUR", BLUE), ("GUTEN TAG", GREEN), ("CIAO", "paint#c46a9a@0.1"), ("SALVE", WALNUT), ("AHOJ", BLUE), ("HEJ", YELLOW), ("MERHABA", RED), ("JAMBO", GREEN), ("SALAAM", "paint#4a7a80@0.1"), ("PRIVET", RED))
    spots = [("s", -5.6, S), ("n", -4.6, N), ("s", 3.2, S), ("n", 16.2, N), ("s", 14.6, S), ("n", 24.6, N), ("w", -26.2, W), ("e", -26.0, E), ("w", -17.0, W), ("w", 20.4, -1.32), ("e", 12.0, 1.32), ("e", 23.4, 1.32)]
    for i, ((word, ink), (side, u, face)) in enumerate(zip(words, spots)): x, y = (u, face) if side in "ns" else (face, u); g = FACE[side]; r = (-g[1], g[0]); X.pen(X.on(x + g[0] * 0.4, y + g[1] * 0.4, k), lambda a, b, o: (x + r[0] * a + g[0] * (0.004 + o), y + r[1] * a + g[1] * (0.004 + o), L[k] + b), word, 0, 1.45 + 0.1 * (i % 3), 0.5 + 0.1 * (i % 2), ink, (*g, 0), 3.8)
    seat(-5.6, S, k, "s"); seat(16.2, N, k, "n", 2.2); X.books(6.4, S + 0.22, k, math.pi, 1.4, 1.0); seat(E, -8.4, k, "e", 1.8); X.plant(26.9, 5.3, k, 14, 1.4); X.b.cork(E, -18.4, L[k], (-1, 0), 1.8, 1.1, 25)
    # Fourth floor: what did not fit into the rooms
    k = 3; locker(-4.8, N, k, "n", 4, "paint#6d5a48@0.3");  X.books(3.4, S + 0.22, k, math.pi, 2.4, 2.0, fill="boxes", wood=GREY); [X.picture(x, S, k, "s", d, 0.9, 1.2, 1.0) for x, d in ((12.6, "face"), (14.0, "cave"), (15.4, "tree"), (16.8, "blot"))]; X.boxes(W + 0.42, -26.0, k, Q, 23); crate(26.8, 5.2, k, 31); crate(26.1, 5.3, k, 32); X.picture(W, -17.2, k, "w", "maze", 1.6, 1.3, 1.0); seat(1.32, 23.0, k, "e", 2.0); m = X.on(-0.9, 32, k)
    for y0 in (31.6, 32.0): m.beam((-1.27, y0, L[k]), (-1.27 + 0.02, y0, L[k] + 2.6), 0.03, 0.06, YELLOW, up=(1, 0, 0), caps=False)  # a ladder that leans where the hatch should be
    for i in range(7): m.beam((-1.26, 31.6, L[k] + 0.3 + 0.33 * i), (-1.26, 32.0, L[k] + 0.3 + 0.33 * i), 0.03, 0.03, YELLOW, up=(1, 0, 0), caps=False)


for part in (below, middle, upper, attic, corridors): part()
for k in range(4):  # the shell had open seams in its inner corners: one saw the sky from the seminar rooms
    for x, o, far_, tone in ((-7.7, -1, -7.2, (STRAW, CLAY, MOSS, ROSE)[k]), (-20.9, 1, -21.4, (BONE, MOSS, CLAY, NIGHT)[k])):
        w = "e" if o < 0 else "w"; plaster(X, k, (x, -2.7), (far_, -2.7), "s", tone); plaster(X, k, (x, -3.1), (x, -2.7), w, tone); plaster(X, k, (x, -3.1), (x + 0.4 * o, -3.1), "s", tone); plaster(X, k, (x + 0.4 * o, -3.1), (x + 0.4 * o, -3.6), w, tone)
    if k: plaster(X, k, (27.5, 11.9), (27.5, 12.9), "e"); plaster(X, k, (-23.2, 11.9), (-23.2, 12.9), "w")
lighten(X, (0, 2, 3))
wrong = X.check()
if wrong: print(f"  {len(wrong)} things stand wrong:", *wrong, sep="\n  ")
