# What stands on the one floor of Centennial that can be entered. Runs at the end of model.py and only adds. Behind the lobby's three shut
# doors lay one empty hall of 50 by 20 m. Light walls divide it now; they carry nothing. y points north, side "s" (smaller y) looks to the Quad.
# West: the past (cream, brown, gold). East: the health professions (white, sea green).
from stock import *  # noqa: E402,F403
import stock as S  # noqa: E402

Z, TOP = 4.1, 7.9; R9 = math.pi / 2
def P(*args, cut=0.4):
    """A dividing wall that reaches the ceiling to the eye only. Its body ends 0.4 m lower: within 0.3 m of the slab above it would count among
    that slab's supports, and with more supports to lose (45 % must stand) the old floors would fall sooner than they did without it."""
    for p in b.partition(*args):
        w, high, t = p.props["size"]; p.props["size"] = [w, round(high - cut, 4), t]; x, y, z = p.center; p.center = (x, y, z - cut / 2)
        if "opening" in p.props: u, v, u1, v1 = p.props["opening"]; p.props["opening"] = [u, v + cut / 2, u1, v1 + cut / 2]
door = lambda at, leaf="open", **k: {"at": at, "wide": 1.1, "high": 2.3, "leaf": leaf, "panels": "slim", **k}; gap = lambda at, w=2.4, high=2.6: {"at": at, "wide": w, "high": high, "leaf": None}
P("r.school", (-9.9, -24.5), (-9.9, -14.9), Z, TOP, 0, [door(1.35)]); P("r.uniforms", (-3.0, -24.5), (-3.0, -14.9), Z, TOP, 0, [gap(1.35, 1.5)])
P("r.gallery", (-3.0, -24.5), (12.5, -24.5), Z, TOP, 0, [gap(7.75, 2.6)]); P("r.ward", (12.5, -24.5), (33.0, -24.5), Z, TOP, 0, [door(3.6), door(17.6)]); P("r.ward.w", (12.5, -34.9), (12.5, -24.5), Z, TOP, 0, [gap(5.0, 1.8)])
for i, x in enumerate((2.17, 7.33, 12.5)): P(f"r.age{i}", (x, -21.8), (x, -14.9), Z, TOP, 0)
P("r.south", (12.5, -21.8), (33.0, -21.8), Z, TOP, 0, [door(3.6), door(8.5), door(16.4)])
for i, (x, at) in enumerate(((19.3, 5.9), (27.0, 1.1))): P(f"r.south{i}", (x, -21.8), (x, -14.9), Z, TOP, 0, [door(at)])
S.begin(h, [Z], [TOP], [0], seed=1903); S.RAILS.clear(); S.RAILS.add(0); C = "centennial"
GRID_, WALL_, TILE_, FOOT_ = "ceilingTile#e4e1da@0.1", "paint#e6e1d4@0.12", "tileFloor#c9c2b2@0.25", "paint#3a3634@0.2"
CREAM_, BROWN, GOLD, SEA, MILK, BOARDS = "paint#e2d6ba@0.12", "planks#5f4129@0.15", "paint#b48a3c@0.15", "paint#5f9a90@0.1", "paint#e4ebe6@0.08", "woodFloor#8a6a48@0.3"
LINO, STEEL, SHEET, SKIN, KHAKI, INKY = "tileFloor#b9c4bd@0.2", "steel#a9adac@0.15", "canvas#eef0ea@0.08", "paint#d9b592@0.1", "canvas#8f8052@0.2", "paint#4a3a2a@0.1"
def floor_(x, y): return In(b.on(x, y, Z), Frame(x, y, 0), Z)
def seat(x, y, a=0.0, mat="canvas#6d3a30@0.15", draw=chair, **more):
    if free([(x - 0.25, y - 0.25), (x + 0.25, y - 0.25), (x + 0.25, y + 0.25), (x - 0.25, y + 0.25)], 0, -0.12): draw(In(b.on(x, y, Z), Frame(x, y, a), Z), 0, 0, 0, 0, mat, **more)
def plate(x, y, face, words, w=0.95, field=NAVY): sign(put(x, y, {"n": 0.0, "s": math.pi, "w": R9, "e": -R9}[face]), 0, words, w, 1.75, field, CREAM, 0.17, 0.085)
def drape(x0, y0, x1, y1, z0, z1, c, step=0.22, rail=CHROME):
    """Cloth one walks through."""
    a, l = math.atan2(y1 - y0, x1 - x0), math.hypot(x1 - x0, y1 - y0); m = In(b.on((x0 + x1) / 2, (y0 + y1) / 2, Z), Frame(x0, y0, a), Z); n = max(2, round(l / step)); m.beam((0, 0, z1), (l, 0, z1), 0.03, 0.03, rail)
    for i in range(n): u, v, e, f = l * i / n, l * (i + 1) / n, 0.05 * (i % 2 * 2 - 1), 0.05 * ((i + 1) % 2 * 2 - 1); [m.quad((u, e, z0), (v, f, z0), (v, f, z1), (u, e, z1), c, (0, o, 0)) for o in (-1, 1)]
def lines_(m, x0, x1, z0, z1, y, ink="paint#5a5852@0.1", step=0.05):
    z = z1 - 0.02
    while z > z0: e = x1 - rnd.uniform(0, 0.35) * (x1 - x0) * (rnd.random() < 0.4); flat(m, -e, -x0, z - 0.012, z, ink, y); z -= step
def words_(m, rows, x=0.0, z=2.0, size=0.12, ink=INKY, fit=2.0, y=0.012, lead=1.7): [m.text(t, (x, y, z - i * size * lead), size, ink, 0.002, right=(-1, 0, 0), fit=fit) for i, t in enumerate(rows)]
def disc(m, x, y, z, r, c, n=8, face=(0, 1, 0)): m.face([(x + r * math.cos(i * 2 * math.pi / n), y, z + r * math.sin(i * 2 * math.pi / n)) for i in range(n)], c, face)
def head(m, x, y, z, c=SKIN, r=0.105): m.lathe([(0, 0), (r * 0.7, 0.03), (r, 0.13), (r * 0.85, 0.22), (0, 0.27)], (x, y, z), c, 7)


# People of cloth and wood.
def figure(G, coat, legs, hat=None, skirt=False, cape=None, k=0):
    """Somebody who is only a uniform: a wooden head and hands, on a round foot."""
    m = solid(G, "uniform stand table", 0.6, 0.6, 1.85, k, "woodPost"); m.lathe([(0.28, 0), (0.26, 0.05), (0, 0.05)], (0, 0, 0), WALNUT, 8)
    if skirt: m.lathe([(0.27, 0.42), (0.21, 0.8), (0.14, 1.05)], (0, 0, 0), legs, 8); [m.tube((o * 0.07, 0, 0.05), (o * 0.07, 0, 0.45), 0.04, "canvas#e8e2d2@0.1", 5, caps=False) for o in (-1, 1)]
    else: [m.tube((o * 0.09, 0, 0.05), (o * 0.085, 0, 0.95), 0.075, legs, 6, caps=False) for o in (-1, 1)]
    m.lathe([(0.16, 0.88), (0.15, 1.05), (0.2, 1.36), (0.07, 1.48), (0.05, 1.54)], (0, 0, 0), coat, 8); [m.beam((o * 0.2, 0, 1.38), (o * 0.27, 0.03, 0.88), 0.09, 0.1, coat) or m.lathe([(0, 0), (0.04, 0.04), (0, 0.09)], (o * 0.275, 0.03, 0.8), SKIN, 5) for o in (-1, 1)]; head(m, 0, 0, 1.52)
    if cape: [m.face([(-0.12, -0.12, 1.46), (0.12, -0.12, 1.46), (0.34, -0.2, 0.75), (-0.34, -0.2, 0.75)], c, (0, o, 0)) for o, c in ((-1, cape), (1, "canvas#8a2a30@0.15"))]; [m.face([(o * 0.12, -0.12, 1.46), (o * 0.2, 0.06, 1.42), (o * 0.36, 0.08, 0.76), (o * 0.34, -0.2, 0.75)], cape, (o, 0, 0)) for o in (-1, 1)]
    if hat: hat(m)
    return m
def shako(m): m.lathe([(0.11, 1.7), (0.12, 1.92), (0, 1.93)], (0, 0, 0), WHITE, 8); m.beam((0, 0.1, 1.92), (0, 0.1, 2.12), 0.04, 0.04, RED); top_(m, -0.1, 0.05, 0.1, 0.2, 1.71, BLACK)
def slouch(m): m.lathe([(0.22, 1.71), (0.1, 1.73), (0.09, 1.86), (0, 1.88)], (0, 0, 0), KHAKI, 8)
def cap_(m): m.lathe([(0.1, 1.73), (0.12, 1.82), (0, 1.83)], (0, 0, 0), WHITE, 6); flat(m, -0.03, 0.03, 1.75, 1.77, RED, 0.12); flat(m, -0.01, 0.01, 1.73, 1.79, RED, 0.121)
def leather(m): m.lathe([(0.118, 1.62), (0.122, 1.75), (0.08, 1.83), (0, 1.85)], (0, -0.01, 0), "canvas#6b3f22@0.3", 7)
def mortar(m): m.lathe([(0.1, 1.72), (0.1, 1.8)], (0, 0, 0), BLACK, 6); m.box((-0.17, -0.17, 1.8), (0.17, 0.17, 1.82), BLACK); m.beam((0.05, 0, 1.83), (0.17, 0.1, 1.68), 0.012, 0.012, OCHRE)
def braid(m, c=BRASS): [m.beam((-0.12, 0.185 - i * 0.008, 1.32 - i * 0.09), (0.12, 0.185 - i * 0.008, 1.32 - i * 0.09), 0.02, 0.01, c, caps=False) for i in range(4)]


# ==== The lobby.
lob = Room(0, "lobby", -17.3, -35.8, -3.0, -24.5, CREAM_, BROWN, "tileFloor#b9a98f@0.15", GRID_, WALNUT, GOLD, dado_top=1.3)
def years(G, k):
    """The college in one line: a brass rail with a peg for every year that somebody thought worth a peg."""
    m = loose(G, k); m.beam((-2.1, 0.03, 1.75), (2.1, 0.03, 1.75), 0.05, 0.03, BRASS)
    for i, (y, t) in enumerate((("1899", "A HILL"), ("1903", "THE DOORS OPEN"), ("1919", "NURSES COME HOME"), ("1937", "THE BAND"), ("1964", "EVERYBODY"), ("1998", "THE FLOOD"), ("2026", "NOBODY"))):
        x = 1.89 - i * 0.63; disc(m, x, 0.05, 1.75, 0.07, RED if i == 6 else BRASS); o = 1 if i % 2 else -1; m.beam((x, 0.03, 1.75), (x, 0.03, 1.75 + o * 0.25), 0.015, 0.01, BRASS, up=(0, 1, 0), caps=False); m.text(y, (x, 0.012, 1.75 + (0.44 if o > 0 else -0.42)), 0.13, WALNUT, 0.002, right=(-1, 0, 0), fit=0.5); m.text(t, (x, 0.012, 1.75 + (0.3 if o > 0 else -0.56)), 0.07, INKY, 0.001, right=(-1, 0, 0), fit=1.15)
onthe = floor_(-7.5, -27.6); q = In(onthe, Frame(0, 0, math.pi), 1.1); screen(q, 0.9, 0.0, 0, 0.45); pile(q, -0.9, 0.05, 0, 4); q.lathe([(0.05, 0), (0.07, 0.02), (0.02, 0.07)], (0.0, 0.18, 0), BRASS, 6); [sheet(q, x, -0.1, 0) for x in (0.2, 0.3, -0.4)]
def founder(G, k): m = solid(turn(G, 0, 0.32), "founder pedestal table", 0.6, 0.6, 1.9, k, "woodPost"); m.box((-0.26, -0.26, 0), (0.26, 0.26, 1.15), "stucco#cfc3a8@0.2", "z-"); m.lathe([(0.12, 0), (0.09, 0.08), (0.24, 0.22), (0.2, 0.34), (0.07, 0.4), (0.09, 0.47), (0.12, 0.58), (0.08, 0.7), (0, 0.73)], (0, 0, 1.15), "paint#6d5a34@0.2", 8); m.face([(-0.09, 0.09, 1.66), (0.09, 0.09, 1.66), (0, 0.16, 1.5)], "paint#6d5a34@0.2", (0, 1, 0.1)); m.text("I PAID", (0, 0.265, 0.85), 0.07, BRASS, 0.002, right=(-1, 0, 0), fit=0.44)
item("founder", 0.7, 0.7, founder); stand(put(-15.7, -27.3, 0.6), 0, 0.6, 0.6, lambda G, k: figure(G, "canvas#8a2a30@0.15", "canvas#e8e2d2@0.1", lambda m: (shako(m), braid(m))), back=False)
lob.fill({"n": ["frames", "palm", "clock"], "w": ["low:settle", "none"], "e": ["none"], "s": ["none"]}); years(put(-3.08, -26.85, R9), 0); founder(put(-3.8, -33.6, 0.8), 0); rug(-12.9, -34.9, -9.5, -28.9, 0, "carpet#6b2f2a@0.2", "carpet#c2a878@0.2"); [lamp(x, y, 0, "globe", C, 1100, 9, True, 0.7) for x, y in ((-14.5, -26.5), (-5.6, -31.8), (-10.6, -33.2))]


# ==== The old school, 1903.
school = Room(0, "old school", -17.3, -24.5, -9.9, -14.9, "paint#d8c99e@0.2", "boardBatten#7a5a3a@0.25", "woodFloor#7a5836@0.45", "planks#c9b78e@0.2", "planks#4a3322@0.2", None, dado_top=1.2)
def bench(G, k):
    """A desk for two, bolted to the bench of the two behind it, with ink wells and somebody's initials."""
    m = solid(G, "school desk", 1.05, 0.95, 0.82, k); I_ = "paint#25282a@0.2"; W_ = "planks#6d4a2e@0.35"
    for x in (-0.42, 0.42): m.beam((x, 0.2, 0), (x, 0.32, 0.68), 0.05, 0.04, I_); m.beam((x, 0.05, 0.02), (x, 0.42, 0.02), 0.05, 0.04, I_); m.beam((x, -0.32, 0), (x, -0.32, 0.4), 0.05, 0.04, I_); m.beam((x, -0.32, 0.12), (x, 0.24, 0.25), 0.04, 0.03, I_)
    m.face([(-0.52, 0.02, 0.7), (0.52, 0.02, 0.7), (0.52, 0.42, 0.8), (-0.52, 0.42, 0.8)], W_, (0, -0.2, 1)); m.box((-0.5, 0.06, 0.58), (0.5, 0.42, 0.68), W_, "z+"); m.box((-0.5, -0.46, 0.4), (0.5, -0.16, 0.44), W_); m.box((-0.5, -0.5, 0.5), (0.5, -0.46, 0.78), W_)
    [m.lathe([(0.03, 0), (0.03, 0.02), (0, 0.021)], (x, 0.37, 0.785), c, 5) for x, c in ((-0.25, BLACK), (0.25, "paint#26364f@0.1"))]; r = rnd.random()
    if r < 0.6: m.face([(-0.36, 0.08, 0.722), (-0.12, 0.08, 0.722), (-0.12, 0.25, 0.764), (-0.36, 0.25, 0.764)], "slate#3a3f42@0.2", (0, -0.2, 1))
    if r > 0.4: m.face([(0.1, 0.07, 0.72), (0.34, 0.07, 0.72), (0.34, 0.24, 0.762), (0.1, 0.24, 0.762)], pick(PAPER, RED, GREEN), (0, -0.2, 1))
for y in (-22.0, -20.6, -19.2):
    for x in (-16.0, -13.6, -11.2):
        if (x, y) != (-13.6, -22.0): stand(put(x, y), 0, 1.05, 0.95, bench, back=False)
block_top = "woodFloor#8a6a48@0.4"; G = put(-13.7, -15.75); m = solid(G, "teacher step", 5.0, 1.6, 0.16, 0, "woodFloor"); m.box((-2.5, -0.8, 0), (2.5, 0.8, 0.16), "planks#5f4129@0.25", "z- z+"); top_(m, -2.5, -0.8, 2.5, 0.8, 0.16, block_top); take(rect(G, -2.5, -0.8, 2.5, 0.2), 0)
G = put(-12.4, -16.15); m = solid(G, "teacher desk", 1.3, 0.6, 0.78, 0, z=0.16); m.box((-0.65, -0.3, 0), (0.65, 0.3, 0.74), WALNUT, "z-"); top_(m, -0.65, -0.3, 0.65, 0.3, 0.745, "planks#6d4a2e@0.3"); m.lathe([(0.08, 0), (0.07, 0.05), (0.03, 0.11), (0.012, 0.13), (0.02, 0.2)], (-0.45, 0, 0.745), BRASS, 7); [m.lathe([(0, 0), (0.045, 0.02), (0.045, 0.06), (0, 0.08)], (0.35 + dx, dy, 0.745), "paint#a3292b@0.1", 6) for dx, dy in ((0, 0), (0.12, 0.08))]; pile(m, 0.0, 0.05, 0.745, 3); m.beam((-0.2, -0.15, 0.755), (0.3, -0.22, 0.755), 0.015, 0.015, OAK)
def slateboard(G, k):
    m = loose(G, k); m.box((-2.3, 0, 1.15), (2.3, 0.04, 2.75), "planks#4a3322@0.2", "y-"); flat(m, -2.24, 2.24, 1.2, 2.7, "slate#2f3436@0.35", 0.044); K_ = "paint#d8d8c8@0.1"
    for t, x, z, s_, f in (("DECEMBER 1903", 1.15, 2.45, 0.15, 1.9), ("7 X 8 IS 56", 1.2, 2.1, 0.13, 1.6), ("9 X 6 IS 54", 1.2, 1.87, 0.13, 1.6), ("THE RIVER RUNS", -1.0, 2.15, 0.14, 2.1), ("AND SO DO WE", -1.0, 1.92, 0.14, 2.0), ("JOE TALKED", -1.45, 1.35, 0.09, 1.0)): m.text(t, (x, 0.047, z), s_, K_, 0.001, right=(-1, 0, 0), fit=f)
    [m.beam((-1.75 + i * 0.1, 0.047, 1.27), (-1.75 + i * 0.1, 0.047, 1.32), 0.01, 0.002, K_, up=(0, 1, 0), caps=False) for i in range(6)]
def abc(G, k): m = loose(G, k); [(flat(m, x - 0.15, x + 0.15, 2.85, 3.2, PAPER, 0.01), m.text(c, (x, 0.012, 2.93), 0.2, BLACK if i % 5 else RED, 0.001, right=(-1, 0, 0), fit=0.24)) for i, c in enumerate("ABCDEFGHIJKLMNOPQRSTUVWXYZ") for x in (4.4 - i * 0.352,)]
item("slateboard", 4.7, 0, slateboard); abc(put(-9.98, -19.7, R9), 0)
def stove(G, k): m = solid(G, "iron stove cupboard", 0.8, 0.8, 1.35, k, "steelColumn"); I_ = "paint#1f2224@0.25"; [m.beam((0.24 * u, 0.24 * v, 0), (0.18 * u, 0.18 * v, 0.2), 0.05, 0.05, I_) for u in (-1, 1) for v in (-1, 1)]; m.lathe([(0.24, 0.18), (0.36, 0.42), (0.33, 0.8), (0.2, 1.05), (0.25, 1.12), (0, 1.16)], (0, 0, 0), I_, 9); m.tube((0, 0, 1.15), (0, 0, 3.75), 0.075, "steel#3a3d3f@0.3", 7, caps=False); flat(m, -0.12, 0.12, 0.42, 0.62, "paint#ff8a2a@0!0.9", 0.345); [flat(m, x - 0.01, x + 0.01, 0.42, 0.62, I_, 0.35) for x in (-0.06, 0, 0.06)]; m.lathe([(0.1, 0), (0.12, 0.1), (0.07, 0.18), (0.02, 0.2)], (0.08, 0.0, 1.14), "steel#6f7173@0.3", 7)
stand(put(-10.5, -15.55, 2.4), 0, 0.85, 0.85, stove, back=False); kit.light((-10.9, -16.1, Z + 0.8), "#ff9a4a", 500, 5, C)
def dunce(G, k): m = loose(turn(G, 0, 0.35), k); m.lathe([(0.17, 0.6), (0.17, 0.64), (0, 0.641)], (0, 0, 0), OAK, 8); [m.beam((0.16 * math.cos(a), 0.16 * math.sin(a), 0), (0.1 * math.cos(a), 0.1 * math.sin(a), 0.6), 0.03, 0.03, OAK, caps=False) for a in (0.5, 2.6, 4.7)]; m.lathe([(0.12, 0), (0, 0.42)], (0, 0, 0.64), PAPER, 9); m.text("D", (0, 0.1, 0.72), 0.12, RED, 0.002, right=(-1, 0, 0), fit=0.2)
item("dunce", 0.6, 0.6, dunce); school.fill({"n": ["slateboard"], "w": ["low:none", "none"], "e": ["map", "frames2", "coats"], "s": ["books", "clock", "flag"]}); stand(put(-16.7, -17.3, -R9), 0, 0.6, 0.6, lambda G, k: dunce(turn(G, 0, -0.35), k), back=False); school.lamps(2, 2, "shade", C, 900, 8, None, 0.9)


# ==== Uniforms.
wear = Room(0, "uniforms", -9.9, -24.5, -3.0, -14.9, "paint#cdbfa6@0.12", BROWN, "carpet#5a2a2c@0.2", GRID_, WALNUT, GOLD); NAVY_ = "canvas#26364f@0.15"; row = (
    (-8.6, -20.9, -R9, "canvas#8a2a30@0.15", "canvas#e8e2d2@0.1", lambda m: (shako(m), braid(m)), {}), (-8.6, -19.3, -R9, KHAKI, KHAKI, slouch, {}), (-8.6, -17.7, -R9, "canvas#dfe4e2@0.1", "canvas#dfe4e2@0.1", cap_, {"skirt": True, "cape": NAVY_}),
    (-4.3, -20.4, R9, NAVY_, NAVY_, None, {"skirt": True}), (-4.3, -18.8, R9, "canvas#5a1f26@0.25", "canvas#b9a67c@0.3", leather, {}), (-4.3, -17.2, R9, BLACK, BLACK, mortar, {"skirt": True}), (-6.4, -16.3, math.pi, "canvas#6f8f9a@0.15", "canvas#6f8f9a@0.15", None, {}))
for x, y, a, coat, legs, hat, more in row: stand(put(x, y, a), 0, 0.7, 0.7, lambda G, k: figure(G, coat, legs, hat, **more), back=False)
def hats(G, k): m = loose(G, k); [m.box((-1.3, 0, z), (1.3, 0.32, z + 0.03), WALNUT, "y-") for z in (1.45, 1.95)]; [(m.lathe([(0.17, 0), (0.09, 0.02), (0.085, 0.13), (0, 0.15)], (-1.1 + i * 0.44, 0.17, z), c, 7) if (i + j) % 2 else m.lathe([(0.1, 0), (0.12, 0.09), (0, 0.13)], (-1.1 + i * 0.44, 0.17, z), c, 7)) for j, z in enumerate((1.48, 1.98)) for i in range(6) for c in (pick(KHAKI, NAVY_, WHITE, RED, BLACK, "canvas#7a5a3a@0.2"),)]
def rail_(G, k): m = solid(turn(G, 0, 0.3), "clothes rack", 2.4, 0.6, 1.75, k, "metalSheet"); [m.beam((x, 0, 0), (x, 0, 1.7), 0.04, 0.04, IRON) for x in (-1.15, 1.15)]; m.beam((-1.15, 0, 1.7), (1.15, 0, 1.7), 0.035, 0.035, IRON); [[m.face([(x, 0.07, 1.68), (x + 0.02, 0.23, 1.52), (x + 0.04, 0.25, 0.65), (x, -0.23, 0.62), (x, -0.21, 1.52), (x, -0.07, 1.68)], c, (o, 0, 0)) for o in (-1, 1)] for i in range(11) for x, c in ((-1.02 + i * 0.2, pick("canvas#8a2a30@0.15", "canvas#8a2a30@0.15", NAVY_, KHAKI, "canvas#dfe4e2@0.1")),)]
item("hats", 2.7, 0.34, hats); item("rail", 2.5, 0.65, rail_)
def sewing(m, w, d, z): m.box((-0.2, -0.1, z), (0.25, 0.1, z + 0.05), BLACK, "z-"); m.box((0.13, -0.06, z + 0.05), (0.24, 0.06, z + 0.3), BLACK, "z-"); m.box((-0.18, -0.05, z + 0.24), (0.24, 0.05, z + 0.32), BLACK); m.beam((-0.13, 0, z + 0.05), (-0.13, 0, z + 0.24), 0.02, 0.02, CHROME); m.lathe([(0.07, -0.015), (0.07, 0.015)], (0.27, 0, z + 0.27), BRASS, 8); m.face([(-0.7, -0.3, z + 0.01), (-0.12, -0.25, z + 0.01), (-0.1, 0.2, z + 0.02), (-0.65, 0.3, z + 0.01)], "canvas#8a2a30@0.15", (0, 0, 1)); [m.lathe([(0.03, 0), (0.03, 0.06), (0, 0.06)], (0.45 + i * 0.09, 0.2, z), c, 5) for i, c in enumerate((RED, NAVY, OCHRE))]
stand(put(-6.4, -21.0), 0, 1.6, 0.8, table, 1.5, 0.75, 0.75, OAK, IRON, sewing, back=False); seat(-6.4, -21.8, math.pi, "canvas#6d4a2e@0.2")
wear.fill({"w": ["hats", "frames"], "e": ["hats", "frames2"], "n": ["rail", "rail"], "s": ["rail", "red"]}); wear.lamps(1, 3, "shade", C, 900, 7, None, 0.8)
for x, y, a, t in ((-9.8, -20.9, -R9, "THE BAND 1937"), (-9.8, -19.3, -R9, "HOME 1919"), (-9.8, -17.7, -R9, "WARD 3 1943"), (-3.1, -20.4, R9, "GYM 1924"), (-3.1, -18.8, R9, "14 TO 0 1912"), (-3.1, -17.2, R9, "THE FIRST 1906")): m = loose(put(x, y, a), 0); flat(m, -0.42, 0.42, 2.3, 2.5, WALNUT, 0.01); m.text(t, (0, 0.013, 2.36), 0.09, BRASS, 0.001, right=(-1, 0, 0), fit=0.76)


# ==== The museum of the college.
hall_ = Room(0, "museum", -3.0, -34.9, 12.5, -24.5, "paint#e6dcc4@0.1", "paint#5a2a30@0.15", "woodFloor#9a7048@0.25", GRID_, WALNUT, GOLD, dado_top=1.2)
def oldtown(G, k):
    """The hill in 1903 under glass: the college with its towers, the town below, the river, and the train that is always late."""
    m = solid(G, "model table", 3.4, 2.3, 1.55, k, "glass"); m.box((-1.7, -1.15, 0), (1.7, 1.15, 0.8), WALNUT, "z-"); [m.beam((x, y, 0.8), (x, y, 1.55), 0.025, 0.025, BRASS, caps=False) for x in (-1.68, 1.68) for y in (-1.13, 1.13)]; [m.beam((-1.68, y, 1.55), (1.68, y, 1.55), 0.025, 0.025, BRASS) for y in (-1.13, 1.13)]; [m.beam((x, -1.13, 1.55), (x, 1.13, 1.55), 0.025, 0.025, BRASS) for x in (-1.68, 1.68)]
    GR = "canvas#7a8a4c@0.3"; top_(m, -1.66, -1.11, 1.66, 1.11, 0.804, GR); m.lathe([(0.85, 0), (0.62, 0.12), (0.4, 0.2), (0, 0.22)], (0.45, 0.25, 0.8), "canvas#8a9456@0.3", 10); m.face([(-1.66, -0.75, 0.808), (-0.4, -0.95, 0.808), (0.6, -0.72, 0.808), (1.66, -0.9, 0.808), (1.66, -0.7, 0.808), (0.6, -0.52, 0.808), (-0.4, -0.75, 0.808), (-1.66, -0.55, 0.808)], "paint#5f8fa0@0.05", (0, 0, 1))
    R_, Y_ = "paint#a3483a@0.15", "paint#d8c08a@0.15"; q = In(m, Frame(0.45, 0.25, 0), 1.0); q.box((-0.26, -0.13, 0), (0.26, 0.13, 0.2), Y_, "z-"); [q.quad((-0.28, o * 0.15, 0.2), (0.28, o * 0.15, 0.2), (0.2, 0, 0.33), (-0.2, 0, 0.33), R_, (0, o, 1)) for o in (-1, 1)]; [q.face([(o * 0.28, -0.15, 0.2), (o * 0.28, 0.15, 0.2), (o * 0.2, 0, 0.33)], R_, (o, 0, 0.6)) for o in (-1, 1)]; [(q.box((x - 0.05, -0.18, 0), (x + 0.05, -0.08, 0.28), Y_, "z-"), q.lathe([(0.075, 0.28), (0, 0.46)], (x, -0.13, 0), R_, 4)) for x in (-0.2, 0.2)]
    for i in range(16):
        x, y = -1.45 + (i % 8) * 0.24 + rnd.uniform(-0.03, 0.03), -0.3 + (i // 8) * 0.28 + rnd.uniform(-0.03, 0.03)
        if x > -0.25: x, y = x - 0.1, y - 0.12 if i < 8 else 0.95
        m.box((x - 0.06, y - 0.045, 0.8), (x + 0.06, y + 0.045, 0.88), pick(WHITE, Y_, "paint#b9a58a@0.15", R_), "z- z+"); [m.quad((x - 0.07, y + o * 0.055, 0.88), (x + 0.07, y + o * 0.055, 0.88), (x + 0.07, y, 0.93), (x - 0.07, y, 0.93), pick(R_, "paint#4a4c4e@0.15"), (0, o, 1)) for o in (-1, 1)]
    [m.beam((-1.66, y, 0.815), (1.66, y, 0.815), 0.01, 0.01, IRON, caps=False) for y in (-0.42, -0.38)]; [(m.box((-1.2 + i * 0.17, -0.44, 0.82), (-1.06 + i * 0.17, -0.36, 0.9), c, "z-")) for i, c in enumerate((BLACK, RED, GREEN, GREEN))]; m.lathe([(0.015, 0), (0.02, 0.05)], (-1.17, -0.4, 0.9), BLACK, 5); [m.lathe([(0.05, 0), (0, 0.13)], (rnd.uniform(-1.55, 1.55), pick(-1.03, 1.02, 0.78), 0.8), GREEN, 5) for _ in range(12)]
    m.text("1903", (0, 1.153, 0.45), 0.2, BRASS, 0.003, right=(-1, 0, 0), fit=1.0); [In(m, Frame(0, 0, math.pi), 0).text("PLEASE DO NOT BREATHE ON THE TOWN", (0, 1.153, 0.5), 0.09, BRASS, 0.003, right=(-1, 0, 0), fit=2.8)]
stand(put(4.75, -30.2), 0, 3.5, 2.4, oldtown, back=False); lamp(4.75, -30.2, 0, "shade", C, 1700, 7, True, 0.9, w=0.6)
def bell(G, k):
    """The bell that called to class for eighty years. It has a crack and a rope; the rope is within reach."""
    m = solid(G, "bell frame table", 1.7, 1.3, 2.3, k, "woodPost"); T_ = "planks#4a3322@0.3"; [(m.beam((o * 0.75, -0.55, 0), (o * 0.75, 0, 2.2), 0.13, 0.13, T_), m.beam((o * 0.75, 0.55, 0), (o * 0.75, 0, 2.2), 0.13, 0.13, T_), m.beam((o * 0.75, -0.6, 0.08), (o * 0.75, 0.6, 0.08), 0.14, 0.14, T_)) for o in (-1, 1)]; m.beam((-0.85, 0, 2.2), (0.85, 0, 2.2), 0.16, 0.16, T_)
    BR = "paint#8a6a34@0.25"; m.lathe([(0.5, 0), (0.47, 0.06), (0.36, 0.3), (0.31, 0.62), (0.22, 0.78), (0, 0.82)], (0, 0, 1.25), BR, 12); m.lathe([(0.36, 0.3), (0.47, 0.05)], (0, 0, 1.25), "paint#3a2c18@0.3", 8); m.beam((0, 0, 1.2), (0, 0, 1.6), 0.05, 0.05, IRON); m.lathe([(0, 0), (0.07, 0.06), (0, 0.13)], (0, 0, 1.13), IRON, 6); [m.beam((0.2, 0.44, 1.32), (0.13, 0.41, 1.45), 0.018, 0.01, BLACK, up=(0, 1, 0), caps=False)]; m.beam((0.62, 0.05, 0.7), (0.62, 0.05, 2.15), 0.025, 0.025, LINEN_, caps=False); m.lathe([(0.03, 0), (0.05, 0.05), (0.02, 0.12)], (0.62, 0.05, 0.62), RED, 5)
LINEN_ = "canvas#d8cfb8@0.2"; stand(put(-0.6, -27.3, 0.5), 0, 1.8, 1.4, bell, back=False)
def spire(G, k):
    """The tip of the old tower. It came down one night in 1973 and has stood here since, still pointing up."""
    m = solid(G, "spire cupboard", 1.2, 1.2, 3.5, k, "metalSheet"); CO = "paint#5f8f7a@0.35"; m.box((-0.5, -0.5, 0), (0.5, 0.5, 0.25), WALNUT, "z-"); m.lathe([(0.46, 0.25), (0.4, 0.45), (0.44, 0.5), (0.05, 2.6), (0.05, 2.7)], (0, 0, 0), CO, 8); m.lathe([(0, 2.66), (0.11, 2.78), (0, 2.9)], (0, 0, 0), BRASS, 7); m.beam((0, 0, 2.88), (0, 0, 3.45), 0.025, 0.025, IRON); m.beam((-0.35, 0, 3.15), (0.32, 0, 3.15), 0.02, 0.02, IRON); [m.face([(-0.36, 0, 3.02), (-0.18, 0, 3.15), (-0.36, 0, 3.28)], IRON, (0, o, 0)) or m.face([(0.44, 0, 3.15), (0.28, 0, 3.07), (0.28, 0, 3.23)], IRON, (0, o, 0)) for o in (-1, 1)]
stand(put(10.9, -26.1), 0, 1.3, 1.3, spire, back=False)
def cup(m, x, y, z, s_=1.0, c=BRASS): m.box((x - 0.06 * s_, y - 0.06 * s_, z), (x + 0.06 * s_, y + 0.06 * s_, z + 0.06 * s_), BLACK, "z-"); m.lathe([(0.04 * s_, 0.06 * s_), (0.015 * s_, 0.1 * s_), (0.03 * s_, 0.15 * s_), (0.08 * s_, 0.32 * s_)], (x, y, z), c, 7); m.lathe([(0, 0.24 * s_), (0.075 * s_, 0.31 * s_)], (x, y, z), "paint#6d5a34@0.2", 6)
def relics(m, x0, x1, z, r_):
    x = x0 + 0.22; i = r_ * 3
    while x < x1 - 0.15:
        t = (i * 5 + r_) % 7; i += 1
        if t < 2: cup(m, x, 0.17, z, rnd.uniform(0.75, 1.0), pick(BRASS, CHROME))
        elif t == 2: pile(m, x, 0.16, z, 3)
        elif t == 3: m.box((x - 0.12, 0.08, z), (x + 0.12, 0.24, z + 0.14), "paint#1f2224@0.2", "z-"); m.tube((x, 0.24, z + 0.07), (x, 0.3, z + 0.07), 0.05, CHROME, 7)
        elif t == 4: m.box((x - 0.15, 0.06, z), (x + 0.15, 0.24, z + 0.2), "stucco#c4b79c@0.3", "z-"); m.text("1903", (x, 0.243, z + 0.06), 0.08, INKY, 0.001, right=(-1, 0, 0), fit=0.26)
        elif t == 5: m.lathe([(0.09, 0), (0.12, 0.09), (0.07, 0.2), (0.09, 0.22)], (x, 0.17, z), CLAY, 7)
        else: m.lathe([(0, 0), (0.1, 0.05), (0.1, 0.13), (0, 0.18)], (x, 0.17, z), "canvas#6b3f22@0.3", 7)
        x += 0.42
item("relics", 1.9, 0.38, lambda G, k: glasscase(G, k, 1.85, show=relics, d=0.36))
def founding(G, k): m = loose(G, k); words_(m, ("OUR COLLEGE", "HILL, HAMMER, HOPE"), 0, 2.75, 0.26, "paint#5a2a30@0.12", 4.6)
def spade(G, k): m = loose(G, k); m.box((-0.45, 0, 1.0), (0.45, 0.03, 2.4), WALNUT, "y-"); flat(m, -0.4, 0.4, 1.05, 2.35, "canvas#e0d6bc@0.1", 0.033); m.beam((0, 0.06, 1.55), (0, 0.06, 2.15), 0.03, 0.03, OAK); m.beam((-0.08, 0.06, 2.17), (0.08, 0.06, 2.17), 0.03, 0.03, OAK); m.face([(-0.1, 0.06, 1.58), (0.1, 0.06, 1.58), (0.09, 0.06, 1.33), (0, 0.06, 1.26), (-0.09, 0.06, 1.33)], "steel#8b8f90@0.3", (0, 1, 0)); m.text("THE FIRST HOLE", (0, 0.036, 1.12), 0.07, INKY, 0.001, right=(-1, 0, 0), fit=0.7)
def classes(G, k):
    """Class photographs, a row of heads each, more every ten years, and the last frame empty."""
    m = loose(G, k)
    for i, (y, n) in enumerate((("1906", 5), ("1926", 9), ("1956", 12), ("1986", 14), ("2026", 0))):
        x = 2.0 - i * 1.0; m.box((x - 0.44, 0, 1.45), (x + 0.44, 0.03, 2.15), BLACK, "y-"); flat(m, x - 0.4, x + 0.4, 1.49, 2.11, "paint#cfc2a0@0.2", 0.033); m.text(y, (x, 0.035, 1.52), 0.07, INKY, 0.001, right=(-1, 0, 0), fit=0.6)
        for j in range(n): u, z = x - 0.32 + 0.64 * (j % 7 + 0.5 * (j // 7)) / max(1, min(6.5, n - 1)), 1.72 + (j // 7) * 0.15; m.face([(u - 0.045, 0.035, z - 0.08), (u + 0.045, 0.035, z - 0.08), (u + 0.03, 0.035, z + 0.02), (u - 0.03, 0.035, z + 0.02)], pick("paint#4a3a2a@0.1", "paint#6d5a44@0.1", "paint#2f2a26@0.1"), (0, 1, 0)); disc(m, u, 0.037, z + 0.05, 0.03, pick("paint#a08468@0.1", "paint#7a5a44@0.1", "paint#c9b08c@0.1"), 6)
def island(G, k):
    """A case one can walk round."""
    m = solid(G, "show case table", 1.5, 0.75, 1.35, k, "glass"); m.box((-0.73, -0.35, 0), (0.73, 0.35, 0.8), WALNUT, "z-"); top_(m, -0.72, -0.34, 0.72, 0.34, 0.803, "canvas#e0d6bc@0.1"); [m.beam((x, y, 0.8), (x, y, 1.35), 0.02, 0.02, BRASS, caps=False) for x in (-0.72, 0.72) for y in (-0.34, 0.34)]; [m.beam((-0.72, y, 1.35), (0.72, y, 1.35), 0.02, 0.02, BRASS, caps=False) for y in (-0.34, 0.34)]; [m.beam((x, -0.34, 1.35), (x, 0.34, 1.35), 0.02, 0.02, BRASS, caps=False) for x in (-0.72, 0.72)]; relics(In(m, Frame(0, -0.17, 0), 0), -0.72, 0.72, 0.805, rnd.randrange(7))
def wheels(G, k):
    """The high bicycle on which the first postman came up the hill, and once down it."""
    m = solid(G, "bicycle stand table", 1.9, 0.6, 1.75, k, "metalSheet"); m.box((-0.95, -0.28, 0), (0.95, 0.28, 0.18), WALNUT, "z-"); I_ = "paint#25282a@0.15"
    for x, z, r, n in ((0.3, 0.88, 0.7, 14), (-0.72, 0.42, 0.24, 8)): at = lambda i, q=1.0: (x + r * q * math.cos(i * 2 * math.pi / n), 0, z + r * q * math.sin(i * 2 * math.pi / n)); [m.beam(at(i), at(i + 1), 0.035, 0.035, I_, caps=False) for i in range(n)]; [m.beam((x, 0, z), at(i), 0.008, 0.008, STEEL, caps=False) for i in range(0, n, 1 if n > 8 else 2)]
    m.beam((0.3, 0.06, 0.88), (0.22, 0.03, 1.68), 0.035, 0.03, I_); [m.beam(a, c, 0.04, 0.035, I_) for a, c in zip(((0.22, 0, 1.66), (-0.2, 0, 1.5), (-0.52, 0, 1.0)), ((-0.2, 0, 1.5), (-0.52, 0, 1.0), (-0.72, 0, 0.42)))]; m.beam((0.24, -0.26, 1.7), (0.24, 0.26, 1.7), 0.03, 0.03, I_); m.box((-0.18, -0.08, 1.58), (0.1, 0.08, 1.66), "canvas#6b3f22@0.3"); [m.beam((0.3, 0.12 * o, 0.88 - 0.14 * o), (0.3, 0.02 * o, 0.88), 0.03, 0.03, STEEL) for o in (-1, 1)]
stand(put(-6.6, -32.4, 0.25), 0, 2.0, 0.7, wheels, back=False); [stand(put(x, y, a), 0, 1.6, 0.85, island, back=False) for x, y, a in ((-14.9, -31.0, R9), (0.6, -32.6, 0.0), (8.6, -27.2, R9), (1.7, -26.6, 0.0))]
item("spade", 1.0, 0, spade); item("classes", 5.0, 0, classes)
hall_.fill({"w": ["spade", "relics", "founder"], "e": ["relics", "frames2", "bigpicture"], "n": ["classes", "relics", "relics", "clock"], "s": ["low:none", "none"]}); hall_.lamps(3, 1, "globe", C, 1300, 9, None, 0.8)
stand(put(9.6, -31.6, 0.4), 0, 0.8, 0.8, lambda G, k: figure(G, "canvas#5a1f26@0.25", "canvas#e8e2d2@0.1", leather), back=False)
founding(put(9.4, -24.42), 0); hang = loose(put(4.75, -24.6, math.pi), 0); hang.text("THREE ROOMS, THREE TIMES", (0, 0.02, 2.85), 0.2, "paint#5a2a30@0.12", 0.004, right=(-1, 0, 0), fit=3.6)


# ==== Three rooms, three times: how one lived here. What nobody else has.
gal = Room(0, "gallery", -3.0, -24.5, 12.5, -21.8, "paint#d8cdb4@0.1", "paint#5a2a30@0.15", "woodFloor#9a7048@0.25", GRID_, WALNUT, GOLD)
def rope_(x0, x1, y): m = floor_((x0 + x1) / 2, y); [m.lathe([(0.12, 0), (0.1, 0.03), (0.02, 0.05), (0.02, 0.85), (0.035, 0.88), (0, 0.93)], (x - (x0 + x1) / 2, 0, 0), BRASS, 6) for x in (x0, (x0 + x1) / 2 - 0.65, (x0 + x1) / 2 + 0.65, x1)]; [m.beam(a, c, 0.03, 0.03, WINE_, caps=False) for u0, u1 in ((x0 - (x0 + x1) / 2, -0.65), (0.65, x1 - (x0 + x1) / 2)) for a, c in (((u0, 0, 0.82), ((u0 + u1) / 2, 0, 0.62)), (((u0 + u1) / 2, 0, 0.62), (u1, 0, 0.82)))]
WINE_ = "canvas#7a2228@0.2"
def over_(x, y, t, w=2.6): m = loose(put(x, y, math.pi), 0, 0); m.box((-w / 2, -0.04, 2.75), (w / 2, 0.04, 3.15), WALNUT); m.text(t, (0, 0.043, 2.86), 0.18, BRASS, 0.003, right=(-1, 0, 0), fit=w - 0.3); [m.beam((o * (w / 2 - 0.2), 0, 3.15), (o * (w / 2 - 0.2), 0, 3.78), 0.02, 0.02, BRASS, caps=False) for o in (-1, 1)]
for x0, x1, t in ((-2.9, 2.1, "ROOM 12, 1911"), (2.25, 7.25, "ROOM 12, 1957"), (7.4, 12.4, "ROOM 12, 1985")): rope_(x0 + 0.25, x1 - 0.25, -21.45); over_((x0 + x1) / 2, -21.75, t)
def cot(G, k, frame, blanket, high=0.5, bars=True, name="iron bed couch"):
    m = solid(G, name, 1.0, 2.05, 0.6, k); m.box((-0.46, -1.0, high - 0.2), (0.46, 1.0, high), "canvas#e8e2d2@0.15"); m.box((-0.49, -0.95, high - 0.12), (0.49, 0.45, high + 0.03), blanket, "z-"); m.box((-0.32, 0.6, high), (0.32, 0.93, high + 0.11), WHITE, "z-")
    for y, t in ((-1.0, 0.85), (1.0, 1.1)):
        [m.tube((x, y, 0), (x, y, t), 0.022, frame, 5, caps=False) for x in (-0.47, 0.47)]; m.tube((-0.47, y, t), (0.47, y, t), 0.022, frame, 5, caps=False)
        if bars: [m.beam((x, y, high), (x, y, t), 0.012, 0.012, frame, caps=False) for x in (-0.28, -0.09, 0.09, 0.28)]
    return m
# 1911: iron, water in a jug, one lamp, one book.
a1 = Room(0, "", -3.0, -21.8, 2.17, -14.9, "paint#b9b08a@0.2", "planks#6d4a2e@0.2", "woodFloor#7a5836@0.35", GRID_, WALNUT); stand(put(-1.9, -16.4), 0, 1.0, 2.1, cot, IRON, "canvas#7a6a58@0.25", back=False); stand(put(1.0, -16.4), 0, 1.0, 2.1, cot, IRON, "canvas#5a6a7a@0.25", back=False)
def washstand(m, w, d, z): bowl(m, 0, 0.02, z, 0.17, WHITE); jug(m, 0.0, 0.02, z + 0.03) ; m.beam((-0.36, -0.2, z - 0.15), (-0.36, 0.2, z - 0.15), 0.02, 0.02, OAK)
stand(put(-0.45, -15.3, math.pi), 0, 0.85, 0.5, table, 0.8, 0.46, 0.78, OAK, OAK, washstand, back=False); stand(put(-0.5, -18.6), 0, 1.2, 0.7, table, 1.15, 0.65, 0.74, WALNUT, WALNUT, lambda m, w, d, z: (m.lathe([(0.07, 0), (0.07, 0.07), (0.03, 0.1)], (0.3, 0.1, z), BRASS, 7), m.lathe([(0.04, 0.1), (0.055, 0.17), (0.03, 0.32)], (0.3, 0.1, z), "paint#ffd890@0!0.6", 7), pile(m, -0.3, 0, z, 1), sheet(m, 0, -0.1, z)), back=False); seat(-0.5, -19.35, math.pi, "planks#6d4a2e@0.2", legs=WALNUT)
def trunk(G, k): m = solid(G, "trunk cupboard", 0.95, 0.55, 0.6, k); m.box((-0.45, -0.25, 0), (0.45, 0.25, 0.42), "planks#5a3f28@0.3", "z-"); [m.quad((-0.45, o * 0.25, 0.42), (0.45, o * 0.25, 0.42), (0.45, 0, 0.56), (-0.45, 0, 0.56), "planks#5a3f28@0.3", (0, o, 1)) for o in (-1, 1)]; [m.face([(o * 0.45, -0.25, 0.42), (o * 0.45, 0.25, 0.42), (o * 0.45, 0, 0.56)], "planks#5a3f28@0.3", (o, 0, 0)) for o in (-1, 1)]; [m.box((x - 0.03, -0.26, 0), (x + 0.03, 0.26, 0.43), BRASS, "z- z+") for x in (-0.3, 0.3)]
stand(put(-1.9, -18.1), 0, 1.0, 0.6, trunk, back=False); m = floor_(1.0, -17.8); [m.box((x - 0.05, -0.14, 0), (x + 0.05, 0.14, 0.09), BLACK, "z-") or m.box((x - 0.05, -0.14, 0.09), (x + 0.05, 0.0, 0.32), BLACK, "z-") for x in (-0.1, 0.09)]
def sampler(G, k): m = loose(G, k); picture(m, 0, 1.6, 0.9, 0.65, 0, WALNUT); flat(m, -0.4, 0.4, 1.65, 2.2, LINEN_, 0.04); words_(m, ("EARLY TO BED", "OR ELSE"), 0, 1.98, 0.09, RED, 0.72, 0.043)
item("sampler", 1.0, 0, sampler); a1.fill({"w": ["coats", "sampler"], "e": ["frames2"], "n": ["none"]}); lamp(-0.4, -17.6, 0, "globe", C, 600, 6, True, 1.4)
# 1957: pennants, a record player, everything in one colour.
a2 = Room(0, "", 2.17, -21.8, 7.33, -14.9, "paint#e0b7ae@0.1", None, "carpet#4f8a86@0.15", GRID_, WHITE); stand(put(3.3, -16.4), 0, 1.0, 2.1, cot, OAK, "canvas#4f8a86@0.15", 0.5, False, back=False); stand(put(6.2, -16.4), 0, 1.0, 2.1, cot, OAK, "canvas#e0c25a@0.15", 0.5, False, back=False)
def player_(m, w, d, z): m.box((-0.25, -0.2, z), (0.25, 0.2, z + 0.13), "paint#4f8a86@0.1", "z-"); m.lathe([(0.16, 0), (0.16, 0.012), (0, 0.013)], (-0.04, 0, z + 0.13), BLACK, 10); m.lathe([(0.05, 0), (0, 0.001)], (-0.04, 0, z + 0.145), RED, 7); m.beam((0.18, 0.13, z + 0.16), (0.03, 0.02, z + 0.15), 0.012, 0.012, CHROME); m.quad((-0.25, -0.2, z + 0.13), (0.25, -0.2, z + 0.13), (0.25, -0.32, z + 0.42), (-0.25, -0.32, z + 0.42), WHITE, (0, 1, 0.4)); [m.box((x, 0.05, z), (x + 0.2, 0.25, z + 0.01 + 0.004 * i), pick(RED, OCHRE, NAVY, GREEN), "z-") for i, x in enumerate((0.33, 0.36, 0.3))]
stand(put(4.75, -18.6), 0, 1.3, 0.65, table, 1.25, 0.6, 0.72, "paint#efe9dc@0.08", CHROME, player_, back=False); seat(4.75, -19.4, math.pi, "canvas#e0c25a@0.15")
def pennants(G, k): m = loose(G, k); [(m.face([(x + 0.32, 0.012, z + 0.14), (x + 0.32, 0.012, z - 0.14), (x - 0.4, 0.012, z + rnd.uniform(-0.05, 0.05))], c, (0, 1, 0)), m.text(t, (x + 0.12, 0.016, z - 0.05), 0.1, CREAM, 0.001, right=(-1, 0, 0), fit=0.36)) for x, z, c, t in ((0.55, 2.35, "paint#5a2a30@0.1", "TXSL"), (-0.4, 2.2, NAVY, "BAND"), (0.5, 1.9, GREEN, "CLUB"), (-0.45, 1.75, "paint#5a2a30@0.1", "CATS"))]
def dance(G, k): m = loose(G, k); flat(m, -0.45, 0.45, 1.3, 2.5, "paint#e0c25a@0.12", 0.012); words_(m, ("SOCK HOP", "FRIDAY", "SHOES OFF"), 0, 2.25, 0.13, "paint#5a2a30@0.1", 0.8, 0.015); [m.face([(x - 0.12, 0.015, 1.42), (x + 0.1, 0.015, 1.42), (x + 0.12, 0.015, 1.5), (x - 0.02, 0.015, 1.52), (x - 0.03, 0.015, 1.7), (x - 0.13, 0.015, 1.7)], c, (0, 1, 0)) for x, c in ((0.2, WHITE), (-0.15, RED))]
item("pennants", 1.8, 0, pennants); item("dance", 1.0, 0, dance)
def surf(G, k): m = loose(G, k); flat(m, -0.4, 0.4, 1.3, 2.4, "paint#4f8a86@0.1", 0.012); m.face([(x, 0.015, z) for x, z in ((-0.4, 1.3), (0.4, 1.3), (0.4, 1.6), (0.1, 1.72), (-0.15, 1.6), (-0.4, 1.66))], WHITE, (0, 1, 0)); disc(m, 0.15, 0.015, 2.12, 0.14, "paint#e0c25a@0.1"); words_(m, ("THE RIVER", "SWIMS ITSELF"), 0, 1.45, 0.07, "paint#5a2a30@0.1", 0.7, 0.018)
item("poster2", 0.9, 0, surf)
a2.fill({"w": ["pennants", "dance"], "e": ["frames2", "poster2"], "n": ["none"]}); lamp(4.75, -17.6, 0, "globe", C, 700, 6, True, 1.4); m = loose(put(4.75, -14.98, math.pi), 0); picture(m, 0, 1.5, 1.1, 0.8, 3, WHITE)
# 1985: bunk, tapes, a computer that knows two colours.
a3 = Room(0, "", 7.33, -21.8, 12.5, -14.9, "paint#8f86a8@0.1", None, "carpet#3a3a48@0.2", GRID_, BLACK)
def bunk(G, k): m = cot(G, k, "paint#a3292b@0.1", "canvas#3b3a5a@0.2", 0.45, False, "bunk bed couch"); [m.tube((x, y, 0.8), (x, y, 1.9), 0.022, "paint#a3292b@0.1", 5, caps=False) for x in (-0.47, 0.47) for y in (-1.0, 1.0)]; m.box((-0.47, -1.0, 1.35), (0.47, 1.0, 1.5), WHITE); m.box((-0.49, -0.95, 1.42), (0.49, 0.45, 1.53), "canvas#d9702e@0.15", "z-"); [m.beam((0.49, y, z), (0.49, y + 0.4, z), 0.03, 0.03, "paint#a3292b@0.1", caps=False) for y in (-0.95,) for z in (0.7, 1.0, 1.3)]
stand(put(8.4, -16.4), 0, 1.05, 2.1, bunk, back=False)
def micro(m, w, d, z): B_ = "paint#cfc6ae@0.1"; m.box((-0.24, -0.25, z), (0.24, 0.15, z + 0.12), B_, "z-"); m.box((-0.2, -0.2, z + 0.12), (0.2, 0.12, z + 0.45), B_, "z-"); flat(m, -0.15, 0.15, z + 0.18, z + 0.4, "paint#102a18@0!0.3", 0.123); m.text("READY", (0.05, 0.126, z + 0.32), 0.04, "paint#6aff8a@0!1", 0.001, right=(-1, 0, 0), fit=0.2); m.box((-0.24, 0.17, z), (0.24, 0.33, z + 0.04), B_, "z-"); [m.box((0.45, -0.2 + i * 0.02, z + i * 0.03), (0.62, -0.08 + i * 0.02, z + 0.028 + i * 0.03), pick(BLACK, RED, "paint#4f8a86@0.1", WHITE), "z-") for i in range(8)]
stand(put(10.7, -15.5, math.pi), 0, 1.5, 0.75, table, 1.45, 0.7, 0.72, WHITE, BLACK, micro, back=False); seat(10.7, -16.4, 0, "canvas#3b3a5a@0.2")
def neon(G, k): m = loose(G, k); [m.beam(a, c, 0.03, 0.02, i, up=(0, 1, 0)) for a, c, i in (((0.7, 0.03, 1.8), (0.0, 0.03, 2.6), "paint#ff4fa0@0!1"), ((0.0, 0.03, 2.6), (-0.7, 0.03, 1.8), "paint#ff4fa0@0!1"), ((-0.7, 0.03, 1.8), (0.7, 0.03, 1.8), "paint#ff4fa0@0!1"), ((0.9, 0.03, 2.1), (-0.9, 0.03, 2.1), "paint#4fe0ff@0!1"), ((0.8, 0.03, 2.2), (-0.8, 0.03, 2.2), "paint#4fe0ff@0!1"))]; kit.light((G.x, G.y - 0.5, Z + 2.2), "#ff8ac0", 250, 4, C)
def poster(G, k): m = loose(G, k); flat(m, -0.4, 0.4, 1.3, 2.4, BLACK, 0.012); [m.face([(-0.35 + i * 0.12, 0.015, 1.4), (-0.27 + i * 0.12, 0.015, 1.4), (-0.02 + i * 0.05, 0.015, 2.0), (-0.06 + i * 0.05, 0.015, 2.0)], c, (0, 1, 0)) for i, c in enumerate(("paint#d9502e@0.1", "paint#e5c23a@0.1", "paint#4a9a5a@0.1", "paint#2e7f8c@0.1", "paint#8a4a86@0.1"))]; words_(m, ("LOUD",), 0, 2.12, 0.2, WHITE, 0.7, 0.016)
def blaster(m, w, d, z): m.box((-0.35, -0.08, z), (0.35, 0.1, z + 0.26), "paint#2b2d30@0.1", "z-"); [disc(m, x, 0.103, z + 0.12, 0.09, "steel#8b8f90@0.2") for x in (-0.23, 0.23)]; flat(m, -0.1, 0.1, z + 0.05, z + 0.17, CHROME, 0.103); m.tube((-0.25, 0, z + 0.31), (0.25, 0, z + 0.31), 0.012, CHROME, 5)
stand(put(9.9, -18.8, 0.2), 0, 0.95, 0.5, table, 0.9, 0.45, 0.45, "paint#a3292b@0.1", BLACK, blaster, back=False); item("neon", 2.0, 0, neon); item("poster", 0.9, 0, poster); neon(put(10.6, -14.98, math.pi), 0); a3.fill({"e": ["books", "cloth"], "w": ["poster"], "n": ["none"]}); lamp(9.9, -17.6, 0, "globe", C, 500, 6, True, 1.4)
gal.fill({"n": ["none"], "s": ["frames", "settle", "red", "settle"], "w": ["none"], "e": ["none"]}); [lamp(x, -23.1, 0, "globe", C, 700, 7, x == 5.0, 0.8) for x in (-0.6, 5.0, 10.3)]


# ==== The health professions.
ward = Room(0, "ward", 12.5, -34.9, 33.0, -24.5, MILK, SEA, LINO, GRID_, STEEL, None, dado_top=1.35); GOWN = "canvas#a9c9c4@0.1"; CLOTH = "canvas#9fc4bb@0.1"
def bed(G, k, who=0):
    """A bed for practice, with somebody of rubber in it who has been ill since 1995."""
    m = solid(G, "ward bed couch", 0.98, 2.1, 0.75, k); [m.beam((x, y, 0), (x, y, 0.45), 0.05, 0.05, STEEL, caps=False) for x in (-0.42, 0.42) for y in (-0.9, 0.9)]; m.box((-0.45, -1.02, 0.42), (0.45, 1.02, 0.5), STEEL); m.box((-0.44, -1.0, 0.5), (0.44, 0.35, 0.63), SHEET, "z-"); m.face([(-0.44, 0.35, 0.63), (0.44, 0.35, 0.63), (0.44, 0.95, 0.88), (-0.44, 0.95, 0.88)], SHEET, (0, -0.4, 1)); [m.face([(o * 0.44, 0.35, 0.5), (o * 0.44, 0.95, 0.5), (o * 0.44, 0.95, 0.88), (o * 0.44, 0.35, 0.63)], SHEET, (o, 0, 0)) for o in (-1, 1)]; m.box((-0.45, 0.98, 0.3), (0.45, 1.03, 1.1), "paint#cfd8d2@0.1"); m.box((-0.45, -1.05, 0.3), (0.45, -1.0, 0.85), "paint#cfd8d2@0.1")
    if who: m.lathe([(0.0, 0), (0.09, 0.04), (0.1, 0.13), (0, 0.2)], (0, 0.72, 0.8), (SKIN, "paint#a87b58@0.1", "paint#8a5f44@0.1")[who % 3], 7); m.face([(-0.4, 0.42, 0.72), (-0.17, 0.42, 0.85), (-0.12, -0.8, 0.76), (-0.44, -0.9, 0.64)], CLOTH, (-0.5, 0, 1)); m.face([(-0.17, 0.42, 0.85), (0.17, 0.42, 0.85), (0.12, -0.8, 0.76), (-0.12, -0.8, 0.76)], CLOTH, (0, 0, 1)); m.face([(0.4, 0.42, 0.72), (0.17, 0.42, 0.85), (0.12, -0.8, 0.76), (0.44, -0.9, 0.64)], CLOTH, (0.5, 0, 1)); m.face([(-0.44, -0.9, 0.64), (-0.12, -0.8, 0.76), (0.12, -0.8, 0.76), (0.44, -0.9, 0.64)], CLOTH, (0, -1, 0.5))
    else: m.face([(-0.45, -0.9, 0.64), (0.45, -0.7, 0.66), (0.46, 0.1, 0.67), (0.0, -0.1, 0.72)], CLOTH, (0, 0, 1)); m.face([(0.45, -0.7, 0.66), (0.62, -0.6, 0.12), (0.62, 0.0, 0.1), (0.46, 0.1, 0.67)], CLOTH, (1, 0, 0.3)); m.box((-0.3, 0.6, 0.82), (0.3, 0.92, 0.95), WHITE, "z-")
    m.box((-0.12, -1.06, 0.45), (0.12, -1.052, 0.75), PAPER); return m
def monitor(G, k, live=True): m = loose(G, k, 0.2); m.lathe([(0.2, 0), (0.17, 0.04), (0.018, 0.06), (0.018, 1.35)], (0, 0, 0), STEEL, 5); m.box((-0.2, -0.05, 1.35), (0.2, 0.08, 1.66), "paint#cfd2cc@0.1"); flat(m, -0.17, 0.17, 1.4, 1.63, "paint#0f1f1a@0.05!0.2", 0.083); pts = [(-0.16, 1.5), (-0.08, 1.5), (-0.05, 1.59), (-0.02, 1.43), (0.01, 1.5), (0.16, 1.5)] if live else [(-0.16, 1.5), (0.16, 1.5)]; [m.beam((-a[0], 0.086, a[1]), (-c[0], 0.086, c[1]), 0.008, 0.002, "paint#6aff8a@0!1", up=(0, 1, 0), caps=False) for a, c in zip(pts, pts[1:])]
def drip(G, k): m = loose(G, k, 0.2); m.lathe([(0.18, 0), (0.15, 0.03), (0.012, 0.05), (0.012, 1.9)], (0, 0, 0), STEEL, 5); m.beam((-0.15, 0, 1.9), (0.15, 0, 1.9), 0.012, 0.012, STEEL); m.box((0.08, -0.02, 1.58), (0.2, 0.02, 1.86), "paint#d8e4e2@0.05"); m.beam((0.14, 0, 1.58), (0.25, 0.2, 0.8), 0.006, 0.006, WHITE, caps=False)
def night(G, k): m = solid(G, "bedside locker", 0.45, 0.42, 0.78, k); m.box((-0.21, -0.2, 0.05), (0.21, 0.2, 0.76), "paint#cfd8d2@0.1"); flat(m, -0.18, 0.18, 0.5, 0.52, STEEL, 0.202); mug(m, 0.08, 0.02, 0.76); m.box((-0.15, -0.1, 0.76), (0.02, 0.1, 0.79), pick(*SPINES), "z-")
n = 0
for side, y, a, xs in (("s", -33.75, math.pi, (14.6, 17.9, 21.2, 24.5)), ("n", -25.65, 0.0, (18.6, 21.4, 24.2))):
    for i, x in enumerate(xs):
        n += 1; who = 0 if n in (4, 6) else n; stand(put(x, y, a), 0, 1.0, 2.15, bed, who, back=False); o = 1 if side == "n" else -1; stand(put(x + 0.85, y + o * 0.8, a), 0, 0.5, 0.45, night, back=False, must=False); (monitor if n % 2 else drip)(put(x - 0.8, y + o * 0.6, a), 0)
        drape(x + (1.6 if side == "s" else 1.38), y + o * 1.0, x + (1.6 if side == "s" else 1.38), y - o * (0.2 if n % 3 else 1.1), 0.35, 2.3, CLOTH)
def station(G, k): m = solid(G, "nurses counter", 2.6, 0.7, 1.05, k); m.box((-1.3, -0.33, 0), (1.3, 0.33, 1.0), MILK, "z- z+"); flat(m, -1.3, 1.3, 0.7, 0.82, SEA, 0.334); m.box((-1.33, -0.36, 1.0), (1.33, 0.36, 1.05), "paint#cfd8d2@0.05"); screen(In(m, Frame(0.6, 0, math.pi), 1.05), 0, 0, 0, 0.45); [m.box((-1.0 + i * 0.09, -0.15, 1.05), (-0.94 + i * 0.09, 0.15, 1.33), pick(RED, OCHRE, GREEN, NAVY), "z-") for i in range(8)]; phone(m, 0.05, 0.05, 1.05); m.text("TODAY YOU ARE ALL NURSES", (0, 0.337, 0.45), 0.1, SEA, 0.002, right=(-1, 0, 0), fit=2.3)
stand(put(20.6, -29.6, R9), 0, 2.7, 0.8, station, back=False)
def cart_(G, k): m = solid(G, "medicine cart cabinet", 0.7, 0.5, 1.0, k, "metalSheet"); m.box((-0.33, -0.23, 0.12), (0.33, 0.23, 0.95), "paint#a3292b@0.1"); [flat(m, -0.3, 0.3, 0.2 + i * 0.18, 0.21 + i * 0.18, WHITE, 0.233) for i in range(4)]; [m.lathe([(0.03, 0), (0.03, 0.08), (0.015, 0.11)], (-0.2 + i * 0.12, 0, 0.95), pick("paint#8a5a2a@0.05", WHITE, "paint#5f8fa0@0.05"), 5) for i in range(4)]
stand(put(24.4, -29.4, 0.5), 0, 0.8, 0.6, cart_, back=False)
def eyes(G, k): m = loose(G, k); flat(m, -0.4, 0.4, 1.0, 2.5, PAPER, 0.012); [m.text(t, (0, 0.015, z), s_, BLACK, 0.001, right=(-1, 0, 0), fit=0.7) for t, z, s_ in (("E", 2.12, 0.28), ("N D", 1.86, 0.18), ("O F T", 1.66, 0.13), ("H E Y E A", 1.5, 0.09), ("R B R I N G B", 1.37, 0.07), ("L A N K E T S", 1.26, 0.055))]
def wash(G, k): m = solid(turn(G, 0, 0.26), "sink counter", 1.3, 0.5, 0.95, k); m.box((-0.62, -0.24, 0), (0.62, 0.22, 0.85), "paint#cfd8d2@0.1", "z- y-"); m.box((-0.65, -0.25, 0.85), (0.65, 0.25, 0.9), CHROME, "y-"); top_(m, -0.3, -0.15, 0.3, 0.17, 0.903, "steel#6f7173@0.2"); m.tube((0, -0.2, 0.9), (0, -0.2, 1.15), 0.015, CHROME, 5); m.tube((0, -0.2, 1.15), (0, 0.0, 1.12), 0.015, CHROME, 5); q = loose(G, k); q.box((0.3, 0.0, 1.3), (0.5, 0.12, 1.6), WHITE, "y-"); words_(q, ("WASH", "SING TWICE"), 0, 2.0, 0.13, SEA, 1.2)
def bones(G, k):
    """The bones of the hand, larger than a door."""
    m = loose(G, k); flat(m, -0.75, 0.75, 1.1, 2.75, "paint#26364f@0.1", 0.012); B_ = "paint#e4ddc6@0.1"; q = lambda x0, z0, x1, z1, w: m.beam((x0, 0.016, z0), (x1, 0.016, z1), w, 0.004, B_, up=(0, 1, 0), caps=False); [disc(m, x, 0.016, z, 0.055, B_, 6) for x, z in ((-0.15, 1.42), (-0.03, 1.4), (0.09, 1.41), (-0.12, 1.53), (0.0, 1.52), (0.12, 1.53))]; [q(x, 1.12, x * 0.9, 1.34, 0.09) for x in (-0.09, 0.07)]
    for x0, x1, z1 in ((-0.13, -0.3, 2.35), (-0.05, -0.11, 2.55), (0.04, 0.08, 2.5), (0.12, 0.26, 2.3)): [q(x0 + (x1 - x0) * a, 1.6 + (z1 - 1.6) * a, x0 + (x1 - x0) * c, 1.6 + (z1 - 1.6) * c, 0.05) for a, c in ((0.0, 0.36), (0.4, 0.64), (0.68, 0.84), (0.88, 1.0))]
    [q(*p, 0.055) for p in ((-0.2, 1.5, -0.38, 1.7), (-0.4, 1.73, -0.52, 1.92), (-0.54, 1.95, -0.6, 2.06))]
item("eyes", 0.9, 0, eyes); item("wash", 1.4, 0.55, wash); item("bones", 1.6, 0, bones)
ward.fill({"w": ["wash", "bones"], "n": ["wash", "clock"], "e": ["none"], "s": ["low:none", "none"]}); [lamp(x, y, 0, "panel", C, 1300, 8, x < 26, w=1.2, d=0.6) for x, y in ((15.5, -32.0), (15.5, -27.4), (21.4, -32.0), (21.4, -27.4), (25.6, -29.7))]
# The surprise: at the far end a curtain is drawn. The patients are not in their beds, they play cards, and the skeleton is winning.
drape(27.3, -34.8, 27.3, -24.6, 0.05, 2.6, CLOTH); m = loose(put(27.2, -29.7, R9), 0, 0); [In(m, Frame(0, 0.1 * o, 0 if o > 0 else math.pi), 0).text("REST HOUR", (0, 0, 1.75), 0.15, "paint#a3292b@0.1", 0.002, right=(-1, 0, 0), fit=1.2) for o in (1,)]; PX, PY = 30.3, -30.3
def cards_(m, w, d, z):
    m.lathe([(0.16, 0), (0.2, 0.0), (0, 0.001)], (0, 0, z + 0.001), "canvas#2f5a3e@0.1", 8)
    for a in (0.4, 1.97, 3.54, 5.11): [m.face([(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z + 0.006) for x, y in ((0.3 - 0.03, u - 0.028), (0.3 + 0.05, u - 0.028), (0.3 + 0.05, u + 0.028), (0.3 - 0.03, u + 0.028))], c, (0, 0, 1)) for u, c in ((-0.07, WHITE), (0.0, RED), (0.07, WHITE))]
    [m.lathe([(0.022, 0), (0.022, h_), (0, h_)], (x, y, z), c, 5) for x, y, h_, c in ((0.0, 0.05, 0.05, RED), (0.06, -0.02, 0.03, NAVY), (-0.06, 0.0, 0.04, WHITE), (0.36, 0.24, 0.16, RED), (0.41, 0.2, 0.13, NAVY), (0.31, 0.3, 0.15, WHITE), (0.43, 0.29, 0.1, OCHRE))]
    m.lathe([(0.05, 0), (0.05, 0.09), (0, 0.1)], (-0.3, 0.32, z), "paint#8a5a2a@0.05", 6)
stand(put(PX, PY), 0, 1.2, 1.2, table, 1.1, 1.1, 0.75, WALNUT, IRON, cards_, back=False)
def patient(m, c):
    """Sits at the table, a hand of cards held close."""
    m.lathe([(0.17, 0.44), (0.19, 0.62), (0.2, 0.92), (0.07, 1.06), (0.05, 1.12)], (0, 0, 0), GOWN, 7); head(m, 0, 0, 1.1, c); [(m.beam((o * 0.09, 0, 0.5), (o * 0.11, 0.4, 0.5), 0.13, 0.12, GOWN), m.beam((o * 0.11, 0.4, 0.48), (o * 0.11, 0.42, 0.04), 0.08, 0.08, c), m.beam((o * 0.2, 0.02, 0.98), (o * 0.24, 0.2, 0.78), 0.07, 0.07, GOWN), m.beam((o * 0.24, 0.2, 0.78), (o * 0.06, 0.4, 0.88), 0.05, 0.05, c)) for o in (-1, 1)]; [m.face([(u - 0.03 + 0.05 * u, 0.42, 0.86), (u + 0.03 + 0.05 * u, 0.42, 0.86), (u * 1.6 + 0.03, 0.44, 0.96), (u * 1.6 - 0.03, 0.44, 0.96)], w_, (0, e, 0)) for u in (-0.05, 0.0, 0.05) for e, w_ in ((1, "paint#26364f@0.1"), (-1, WHITE))]
def bones_(m):
    B_ = "paint#e4ddc6@0.1"; q = lambda *p, w=0.03: [m.beam(a, c, w, w, B_) for a, c in zip(p, p[1:])]; q((0, 0, 0.5), (0, -0.03, 0.8), (0, 0, 1.1), w=0.035); [m.beam((-0.14 + 0.01 * i, 0.06, 0.74 + i * 0.065), (0.14 - 0.01 * i, 0.06, 0.74 + i * 0.065), 0.022, 0.012, B_) or m.beam((-0.13 + 0.01 * i, -0.07, 0.76 + i * 0.065), (0.13 - 0.01 * i, -0.07, 0.76 + i * 0.065), 0.022, 0.012, B_) or [m.beam((o * (0.14 - 0.01 * i), 0.06, 0.74 + i * 0.065), (o * (0.13 - 0.01 * i), -0.07, 0.76 + i * 0.065), 0.012, 0.022, B_, caps=False) for o in (-1, 1)] for i in range(5)]; m.box((-0.13, -0.06, 0.46), (0.13, 0.06, 0.55), B_); skull(m, 0, 0.02, 1.1, 0.1, 0.0)
    [(q((o * 0.09, 0, 0.5), (o * 0.11, 0.42, 0.52), (o * 0.11, 0.44, 0.05), (o * 0.11, 0.56, 0.03)), q((0, 0, 1.06), (o * 0.19, 0, 1.03), (o * 0.27, 0.12, 0.8), (o * (0.05 if o < 0 else 0.42), 0.42, 0.9 if o < 0 else 0.8), w=0.025)) for o in (-1, 1)]; [m.face([(-0.08 + u, 0.44, 0.88), (-0.02 + u, 0.44, 0.88), (0.0 + u * 1.6, 0.46, 0.98), (-0.06 + u * 1.6, 0.46, 0.98)], w_, (0, e, 0)) for u in (-0.04, 0.0, 0.05) for e, w_ in ((1, "paint#26364f@0.1"), (-1, WHITE))]
for i, a in enumerate((0.4, 1.97, 3.54, 5.11)):
    x, y = PX + 0.98 * math.cos(a), PY + 0.98 * math.sin(a); G = put(x, y, a + R9); m = solid(G, "card player table", 0.55, 0.55, 1.35, 0, "woodPost"); chair(m, 0, -0.03, 0, math.pi, "canvas#5f9a90@0.15"); bones_(m) if i == 0 else patient(m, (SKIN, "paint#a87b58@0.1", "paint#8a5f44@0.1")[i % 3]); take(rect(G, -0.3, -0.3, 0.3, 0.4), 0)
stand(put(32.0, -25.7), 0, 1.0, 2.15, bed, 0, back=False); stand(put(28.6, -33.75, math.pi), 0, 1.0, 2.15, bed, 0, back=False); lamp(PX, PY, 0, "shade", C, 900, 6, True, 1.35, w=0.5)
# The passage between ward and teaching rooms.
cor = Room(0, "health corridor", 12.5, -24.5, 33.0, -21.8, MILK, SEA, LINO, GRID_, STEEL, None, dado_top=1.35)
def scale(G, k): m = solid(turn(G, 0, 0.3), "scales table", 0.5, 0.55, 1.6, k, "metalSheet"); m.box((-0.22, -0.2, 0), (0.22, 0.28, 0.1), IRON, "z-"); m.box((-0.05, -0.2, 0.1), (0.05, -0.1, 1.45), WHITE, "z-"); m.box((-0.3, -0.18, 1.4), (0.3, -0.12, 1.47), CHROME); m.box((0.08, -0.12, 1.36), (0.15, -0.08, 1.5), BLACK)
def wheel(G, k): m = solid(turn(G, 0, 0.45), "wheelchair", 0.7, 0.9, 0.95, k, "metalSheet"); C_ = "canvas#6b3f22@0.25"; m.box((-0.24, -0.2, 0.46), (0.24, 0.25, 0.5), C_); m.box((-0.24, -0.24, 0.5), (0.24, -0.2, 0.95), C_, "z-"); [[m.beam((o * 0.3, -0.05 + 0.29 * math.cos(a), 0.3 + 0.29 * math.sin(a)), (o * 0.3, -0.05 + 0.29 * math.cos(a + 0.7854), 0.3 + 0.29 * math.sin(a + 0.7854)), 0.02, 0.03, BLACK, caps=False) for a in [i * 0.7854 for i in range(8)]] or [m.beam((o * 0.3, -0.05 - 0.28 * math.cos(a), 0.3 - 0.28 * math.sin(a)), (o * 0.3, -0.05 + 0.28 * math.cos(a), 0.3 + 0.28 * math.sin(a)), 0.008, 0.008, CHROME, caps=False) for a in (0, 1.047, 2.094)] or m.beam((o * 0.26, -0.2, 0.68), (o * 0.26, 0.22, 0.68), 0.04, 0.04, OAK) or m.beam((o * 0.15, 0.25, 0.46), (o * 0.15, 0.42, 0.12), 0.03, 0.03, CHROME) for o in (-1, 1)]
item("scale", 0.6, 0.6, scale); item("wheel", 0.8, 0.9, wheel); cor.fill({"n": ["eyes", "wheel", "cork2", "scale", "settle", "red", "bins"], "s": ["bones", "scale", "lockers", "eyes", "wheel", "cork", "fountain"], "e": ["none"], "w": ["none"]}); [lamp(x, -23.1, 0, "panel", C, 900, 7, i % 2 == 0, w=1.2, d=0.35) for i, x in enumerate((14.6, 19.0, 23.4, 27.8, 31.6))]
# Remedies of a hundred years ago.
apo = Room(0, "apothecary", 12.5, -21.8, 19.3, -14.9, "paint#8a9a7a@0.12", "planks#4a3322@0.15", BOARDS, GRID_, WALNUT, GOLD, dado_top=1.3)
def jars(m, x0, x1, z, r_):
    x = x0 + 0.08
    while x < x1 - 0.06: hh = rnd.uniform(0.14, 0.24); m.lathe([(0.05, 0), (0.05, hh), (0.025, hh + 0.03), (0.03, hh + 0.06)], (x, 0.3, z), pick("paint#6b3a1a@0.05", "paint#3f6a52@0.05", "paint#4a5f8a@0.05", WHITE, WHITE, "paint#b0802a@0.05"), 5); flat(m, x - 0.03, x + 0.03, z + 0.05, z + 0.11, PAPER, 0.352); x += rnd.uniform(0.12, 0.17)
item("jars", 1.9, 0.45, lambda G, k: rack(G, k, 1.85, 0.4, 2.2, jars, WALNUT, 5))
def shop(G, k):
    m = solid(G, "remedy counter", 3.0, 0.7, 1.05, k); m.box((-1.5, -0.32, 0), (1.5, 0.32, 1.0), WALNUT, "z- z+"); m.box((-1.55, -0.36, 1.0), (1.55, 0.36, 1.05), "granite#8a857a@0.1"); [(flat(m, x - 0.17, x + 0.17, z, z + 0.2, "planks#6d4a2e@0.2", 0.324), flat(m, x - 0.03, x + 0.03, z + 0.08, z + 0.12, BRASS, 0.328)) for x in (-1.2, -0.8, -0.4, 0.0, 0.4, 0.8, 1.2) for z in (0.12, 0.4, 0.68)]
    m.lathe([(0.1, 0), (0.12, 0.02), (0.02, 0.05), (0.015, 0.42)], (0.8, 0, 1.05), BRASS, 6); m.beam((0.5, 0, 1.45), (1.1, 0, 1.49), 0.015, 0.015, BRASS); [(m.lathe([(0, 0), (0.09, 0.03)], (x, 0, z), BRASS, 7), m.beam((x, 0, z), (x, 0, z + 0.25), 0.004, 0.004, BRASS, caps=False)) for x, z in ((0.5, 1.2), (1.1, 1.24))]; m.lathe([(0.05, 0), (0.09, 0.12), (0.1, 0.13)], (-0.3, 0.02, 1.05), WHITE, 8); m.beam((-0.3, 0.02, 1.1), (-0.18, 0.06, 1.3), 0.03, 0.03, WHITE); pile(m, -1.1, 0, 1.05, 2); [m.lathe([(0.04, 0), (0.04, 0.12), (0.015, 0.15), (0.02, 0.18)], (0.15 + i * 0.11, -0.1, 1.05), c, 5) for i, c in enumerate(("paint#6b3a1a@0.05", "paint#3f6a52@0.05"))]
stand(put(15.9, -18.0), 0, 3.1, 0.75, shop, back=False)
m = floor_(15.9, -18.0); m.beam((-2.4, 0.9, 2.7), (2.4, 0.9, 2.7), 0.04, 0.04, OAK); [m.beam((x, 0.9, 2.7), (x, 0.9, 3.78), 0.01, 0.01, LINEN_, caps=False) for x in (-2.2, 2.2)]; [m.lathe([(0, 0), (0.12, 0.06), (0.03, 0.36)], (-2.1 + i * 0.47, 0.9, 2.32), pick("canvas#5f7a3a@0.25", "canvas#7a7a4a@0.25", "canvas#8a6a8a@0.25", "canvas#a08a4a@0.25"), 5) for i in range(10)]
def cures(G, k): m = loose(G, k); flat(m, -1.3, 1.3, 1.5, 2.7, "paint#4a3322@0.15", 0.012); flat(m, -1.25, 1.25, 1.55, 2.65, "paint#dccfa6@0.15", 0.015); words_(m, ("OLD PELL TONIC", "CURES COUGH, GOUT", "AND THE BLUES", "ONE SPOON. NOT TWO."), 0, 2.38, 0.16, "paint#5a2a30@0.1", 2.3, 0.018, 1.6)
item("cures", 2.7, 0, cures); apo.fill({"w": ["jars", "jars", "jars"], "e": ["jars", "cures"], "n": ["jars", "sideboard", "none"], "s": ["doors", "coats"]}); apo.lamps(2, 1, "shade", C, 1200, 8, None, 0.9)
# Who writes it down?
his = Room(0, "history", 19.3, -21.8, 27.0, -14.9, "paint#d3c8b2@0.1", "paint#3f5566@0.12", "carpet#4a4a4a@0.2", GRID_, WALNUT); stand(put(25.6, -18.2, R9), 0, 1.6, 0.8, desk, 1.5, OAK, WALNUT, "scholar", back=False)
for i in range(3):
    for j in range(4): seat(20.6 + i * 1.35 + rnd.uniform(-0.1, 0.1), -20.2 + j * 1.3 + rnd.uniform(-0.08, 0.08), -R9 + math.pi + rnd.uniform(-0.2, 0.2) + math.pi, "canvas#3f5566@0.15", tablet)
def whowrites(G, k): m = loose(G, k); m.box((-1.7, 0, 0.95), (1.7, 0.03, 2.35), OAK, "y-"); flat(m, -1.65, 1.65, 1.0, 2.3, "paint#2f4a3e@0.25", 0.033); words_(m, ("WHO WRITES IT DOWN", "DOES NOT WIN.", "HE IS ONLY LATE."), 0.0, 1.98, 0.17, "paint#d8d8c8@0.1", 3.0, 0.036, 1.7)
item("whowrites", 3.5, 0, whowrites); m = floor_(23.1, -18.3); m.beam((-3.7, -1.2, 3.0), (3.7, 1.2, 3.0), 0.008, 0.008, LINEN_, caps=False)
for i in range(12): x = -3.4 + i * 0.6; q = In(m, Frame(x, x * 0.324, 0.31), 2.68); [q.quad((-0.13, 0.002 * o, 0), (0.13, 0.002 * o, 0), (0.13, 0.002 * o, 0.32), (-0.13, 0.002 * o, 0.32), pick(PAPER, "paint#e0cf9a@0.1", "paint#c9d4d0@0.1") if o > 0 else PAPER, (0, o, 0)) for o in (-1, 1)]; [In(q, Frame(0, 0, a), 0).text(str(1700 + i * 28), (0, 0.004, 0.12), 0.08, RED if i == 11 else INKY, 0.001, right=(-1, 0, 0), fit=0.22) for a in (0, math.pi)]
his.fill({"e": ["whowrites"], "w": ["world"], "s": ["map", "frames2", "books"], "n": ["low:lowbooks", "none"]}); his.lamps(2, 1, "panel", C, 1500, 9)
# Breath.
lung = Room(0, "breath", 27.0, -21.8, 33.0, -14.9, "paint#d5e2e4@0.08", "paint#7f6f8f@0.12", LINO, GRID_, STEEL, None, dado_top=1.35)
def ironlung(G, k):
    """The iron lung: one lies in it up to the neck, and it breathes. The mirror shows whoever comes in."""
    m = solid(G, "iron lung cabinet", 2.6, 0.95, 1.5, k, "metalSheet"); Y_ = "paint#c9b87a@0.2"; m.tube((-1.1, 0, 0.95), (0.75, 0, 0.95), 0.42, Y_, 12); [m.tube((x, 0, 0.95), (x + 0.05, 0, 0.95), 0.45, STEEL, 12) for x in (-1.0, -0.2, 0.6)]; [m.beam((x, y, 0), (x, y * 0.8, 0.62), 0.05, 0.05, STEEL) for x in (-0.9, 0.55) for y in (-0.38, 0.38)]; [m.box((x - 0.14, 0.4, 0.95), (x + 0.14, 0.45, 1.15), "paint#8fb0b4@0.05", "y-") for x in (-0.65, 0.2)]; m.tube((-1.12, 0, 0.95), (-1.25, 0, 0.95), 0.3, "canvas#4a3a30@0.2", 9)
    m.box((0.75, -0.25, 0.86), (1.25, 0.25, 0.9), STEEL); m.box((0.88, -0.2, 0.9), (1.22, 0.2, 0.98), WHITE, "z-"); q = In(m, Frame(0.92, 0, 0), 0.98); q.lathe([(0.0, 0), (0.09, 0.04), (0.1, 0.13), (0, 0.2)], (0.1, 0, 0), SKIN, 7); m.beam((0.95, -0.24, 0.9), (0.95, -0.24, 1.5), 0.02, 0.02, STEEL); m.beam((0.95, 0.24, 0.9), (0.95, 0.24, 1.5), 0.02, 0.02, STEEL); m.quad((0.85, -0.24, 1.42), (0.85, 0.24, 1.42), (1.1, 0.24, 1.55), (1.1, -0.24, 1.55), "steel#cfd8dc@0.02", (0.5, 0, -1)); m.quad((0.85, -0.24, 1.43), (0.85, 0.24, 1.43), (1.1, 0.24, 1.56), (1.1, -0.24, 1.56), STEEL, (-0.5, 0, 1)); disc(m, 0.35, 0.44, 0.75, 0.08, WHITE); m.beam((0.35, 0.445, 0.75), (0.31, 0.445, 0.8), 0.012, 0.003, RED, up=(0, 1, 0), caps=False)
stand(put(29.9, -18.4, 0.15), 0, 2.7, 1.0, ironlung, back=False)
def cycle(G, k):
    """A bicycle that goes nowhere, with a hose to blow into and a needle that says how long one has."""
    m = solid(G, "test bench table", 1.2, 0.6, 1.45, k, "metalSheet"); [m.box((x - 0.04, -0.25, 0), (x + 0.04, 0.25, 0.06), STEEL, "z-") for x in (-0.5, 0.5)]; m.box((-0.5, -0.04, 0.03), (0.5, 0.04, 0.09), STEEL, "z-"); m.tube((0.3, -0.05, 0.38), (0.3, 0.05, 0.38), 0.27, "paint#cfd8d2@0.1", 12); m.beam((-0.2, 0, 0.09), (-0.3, 0, 0.95), 0.06, 0.05, SEA); m.box((-0.42, -0.1, 0.95), (-0.15, 0.1, 1.01), BLACK); m.beam((0.3, 0, 0.6), (0.38, 0, 1.15), 0.06, 0.05, SEA); m.beam((0.36, -0.24, 1.15), (0.36, 0.24, 1.15), 0.03, 0.03, BLACK); m.box((0.38, -0.12, 1.15), (0.46, 0.12, 1.42), WHITE); m.quad((0.378, -0.09, 1.2), (0.378, 0.09, 1.2), (0.378, 0.09, 1.38), (0.378, -0.09, 1.38), "paint#102a18@0!0.3", (-1, 0, 0)); [m.tube(a, c, 0.018, "paint#8fb0b4@0.05", 5, caps=False) for a, c in (((0.4, 0.1, 1.2), (0.2, 0.2, 1.05)), ((0.2, 0.2, 1.05), (-0.05, 0.1, 1.25)))]
stand(put(31.0, -16.2, 0.4), 0, 1.3, 0.7, cycle, back=False); seat(28.4, -16.4, 2.4, "canvas#7f6f8f@0.15"); drip(put(28.0, -17.6), 0)
def lungs(G, k):
    m = loose(G, k); flat(m, -1.1, 1.1, 1.1, 2.9, WHITE, 0.012); P_ = "paint#c9808a@0.12"
    for o in (-1, 1): m.face([(o * x, 0.016, z) for x, z in ((0.1, 2.2), (0.25, 2.5), (0.42, 2.5), (0.65, 2.1), (0.78, 1.6), (0.7, 1.4), (0.4, 1.5), (0.12, 1.65))], P_, (0, 1, 0)); [m.beam((o * a, 0.02, z0), (o * c, 0.02, z1), w, 0.003, "paint#7a2a38@0.1", up=(0, 1, 0), caps=False) for a, z0, c, z1, w in ((0.0, 2.35, 0.2, 2.15, 0.06), (0.2, 2.15, 0.45, 2.25, 0.035), (0.2, 2.15, 0.4, 1.8, 0.04), (0.4, 1.8, 0.62, 1.6, 0.025), (0.4, 1.8, 0.35, 1.58, 0.025), (0.45, 2.25, 0.52, 2.0, 0.02))]
    m.beam((0, 0.02, 2.35), (0, 0.02, 2.75), 0.09, 0.004, "paint#7a2a38@0.1", up=(0, 1, 0), caps=False); m.text("IN - OUT", (0, 0.016, 1.18), 0.14, SEA, 0.002, right=(-1, 0, 0), fit=1.4)
def bottles(G, k): m = solid(turn(G, 0, 0.25), "gas bottle rack", 1.5, 0.45, 1.5, k, "metalSheet"); [(m.lathe([(0.11, 0), (0.11, 1.15), (0.04, 1.3), (0.03, 1.4)], (-0.55 + i * 0.27, 0, 0), c, 7), m.box((-0.58 + i * 0.27, -0.04, 1.4), (-0.52 + i * 0.27, 0.04, 1.46), BRASS)) for i, c in enumerate(("paint#3f7a52@0.15", "paint#3f7a52@0.15", WHITE, "paint#3f7a52@0.15", "paint#3a4a6a@0.15"))]; [m.beam((-0.72, 0.13, z), (0.72, 0.13, z), 0.03, 0.02, STEEL) for z in (0.5, 0.95)]
item("lungs", 2.3, 0, lungs); item("bottles", 1.6, 0.5, bottles); lung.fill({"w": ["lungs", "bottles"], "e": ["low:none"], "n": ["low:none", "none"], "s": ["bottles", "eyes"]}); lung.lamps(2, 1, "panel", C, 1300, 8)

# Names at the doors.
for x, y, f, t, c, w in ((-11.6, -24.6, "s", "SCHOOL, 1903", BROWN, 1.3), (-6.0, -24.6, "s", "UNIFORMS", BROWN, 1.0), (17.3, -24.4, "n", "WARD", SEA, 0.7), (17.3, -21.9, "s", "REMEDIES", SEA, 0.95), (22.2, -21.9, "s", "HISTORY", SEA, 0.85), (30.1, -21.9, "s", "BREATH", SEA, 0.8)): plate(x, y, f, t, w, c)
plate(-3.1, -31.3, "w", "MUSEUM", 0.9, BROWN); m = loose(put(12.42, -31.5, R9), 0); m.text("HEALTH PROFESSIONS", (0, 0.02, 2.85), 0.16, "paint#3f7a70@0.1", 0.003, right=(-1, 0, 0), fit=2.6)
paint({WALL_}, {TILE_}, {GRID_}, {FOOT_}); print(f"  {trim()} triangles nobody could have seen are left out")
if MISSED: print("  things that found no wall:", ", ".join(f"{k} {n}" for k, n in MISSED if n != "none") or "none")
for n_, q_, note in (("Museum, model of 1903", (4.75, -28.4, Z), "behind the lobby's east door, which is shut and can be broken"), ("Old school", (-13.6, -23.3, Z), "behind the lobby's left north door"), ("Three rooms, three times", (4.75, -22.6, Z), "gallery with rooms of 1911, 1957 and 1985"), ("Ward", (22.8, -29.6, Z), "practice beds"), ("Card game", (28.4, -30.0, Z), "the surprise, behind the drawn curtain"), ("Iron lung", (29.9, -20.0, Z), "")):
    kit.place("Centennial, rooms", n_, q_, note)
