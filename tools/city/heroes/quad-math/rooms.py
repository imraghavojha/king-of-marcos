"""Mathematics and computing, storey by storey. Runs inside model.py after everything older, so that the old panels keep their numbers.

Ground floor: the machine room behind glass, and the proof that somebody left in the middle of a line. A strip of paper runs from one to the other.
Second floor: closed since October. Third: pure mathematics. Fourth: computing. Fifth: professors. The stairs were taken out in October (STAIRS below)."""
from pieces import *  # noqa: F403
from halls import switchback  # noqa: E402

TOPS = [z - 0.3 for z in (*L[1:], ROOF)]; X = Pieces(h, L, TOPS); N = Plan(X, Looks(WHITEWALL, None, None, "paint#c0622f@0.15", "paint#c0622f@0.15", "paint#3a3634@0.2")); T = lambda k: f"math{k}"; X.low = 0.18
X0, X1, Y0, Y1, CS, CN = -13.8, 14.3, -14.2, 13.1, -2.0, 0.95; G = N.gap
CREAM, ORANGE, BROWN, TEAL, MINT, PLUM, SAND, INK, BRICKY, MOSS = ("plaster#ddd0ae@0.2", "plaster#c87f45@0.2", "plaster#76543c@0.2", "plaster#4f7a7c@0.2", "plaster#a5bca4@0.2", "plaster#6e4b5c@0.2", "plaster#cbb489@0.2", "plaster#3e4a5e@0.2", "plaster#b2664c@0.2", "plaster#737c56@0.2")
LAMPS = ("paint#ffb23c@0!1.3", "paint#7fe08a@0!1.0", "paint#ff5a3c@0!1.2", "paint#4a3a22@0.1", "paint#26332c@0.1"); TINT = ("paint#a33d30@0.15", "paint#3f6a96@0.15", "paint#c99537@0.15", "paint#d9d5c8@0.15")


# ---------------------------------------------------------------- Things only this house has
def flat(m, x0, x1, z0, z1, y, mat, o=-1): m.quad((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), mat, (0, o, 0))


def lamps(m, x0, x1, z0, z1, y, nx, nz, seed):
    r = random.Random(seed); a, c = (x1 - x0) / nx, (z1 - z0) / nz
    for i in range(nx):
        for j in range(nz): flat(m, x0 + a * (i + 0.2), x0 + a * (i + 0.75), z0 + c * (j + 0.2), z0 + c * (j + 0.75), y, r.choice(LAMPS))


def cabinet(what, x, y, k, turn, tone=0, seed=1):
    """One of the old machines: `tape`, `cpu`, `open` (somebody was inside with a screwdriver) or `disk` with its cake of plates."""
    w, d, hh = {"tape": (0.76, 0.8, 1.85), "cpu": (1.1, 0.8, 1.8), "open": (1.1, 0.8, 1.8), "disk": (0.8, 0.8, 0.98)}[what]
    m = X.thing(what, x, y, w, d, hh, k, turn, "metalSheet"); m.box((-w / 2, -d / 2, 0.06), (w / 2, d / 2, hh), "paint#cfcabb@0.2", "z-"); front = -d / 2 - 0.004
    if what == "disk": flat(m, -0.36, 0.36, 0.66, 0.9, front, TINT[tone]); m.lathe([(0.3, 0.98), (0.3, 1.16), (0.2, 1.24), (0.0, 1.24)], (0, 0, 0), "paint#7fa0a8@0.05", 9); return m
    flat(m, -w / 2 + 0.03, w / 2 - 0.03, hh - 0.26, hh - 0.04, front, TINT[tone])
    if what == "tape":
        flat(m, -0.33, 0.33, 0.8, 1.55, front, DARK)
        for u, rr in ((-0.17, 0.155), (0.17, 0.12)): m.face([(u + rr * math.cos(a), front - 0.01, 1.32 + rr * math.sin(a)) for a in (2 * math.pi * i / 10 for i in range(10))], "paint#8a5b3a@0.1", (0, -1, 0)); m.face([(u + 0.05 * math.cos(a), front - 0.014, 1.32 + 0.05 * math.sin(a)) for a in (2 * math.pi * i / 6 for i in range(6))], "paint#e2ded0@0.1", (0, -1, 0))
        flat(m, -0.06, 0.06, 0.86, 1.02, front - 0.006, "steel#9a9c9c@0.15"); lamps(m, -0.3, 0.3, 1.61, 1.69, front, 5, 1, seed)
    elif what == "cpu": flat(m, -0.5, 0.5, 0.95, 1.5, front, "paint#2a2c2e@0.1"); lamps(m, -0.48, 0.48, 0.98, 1.47, front - 0.004, 9, 4, seed)
    else:
        flat(m, -0.5, 0.5, 0.15, 1.5, front, DARK); r = random.Random(seed)
        for i in range(8): u = -0.42 + 0.11 * i; flat(m, u, u + 0.07, 0.75, 1.42, front - 0.006, ("paint#3f6b4c@0.15", "paint#8a6a34@0.15")[i % 2])
        for i in range(7): a, e, z0, z1 = r.uniform(-0.45, 0.45), r.uniform(-0.3, 0.3), r.uniform(0.7, 1.4), r.uniform(0.02, 0.4); m.beam((a, front - 0.02, z0), (e, front - 0.12 - 0.05 * i, z1), 0.018, 0.018, (RED, YELLOW, BLUE, GREEN, WHITE)[i % 5], caps=False)
        m.box((-0.55, front - 0.75, 0.06), (-0.51, front, 1.52), "paint#cfcabb@0.2")
    return m


def solidface(m, c, r, kind, mat, turn=0.0):
    """One of the regular bodies about the point c."""
    g = (1 + 5 ** 0.5) / 2; V = {"four": [(1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)], "eight": [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], "twenty": [(0, a, b * g) for a in (1, -1) for b in (1, -1)] + [(a, b * g, 0) for a in (1, -1) for b in (1, -1)] + [(b * g, 0, a) for a in (1, -1) for b in (1, -1)]}[kind]
    ln = math.sqrt(sum(q * q for q in V[0])); V = [tuple(q / ln * r for q in v) for v in V]; co, si = math.cos(turn), math.sin(turn); V = [(x * co - y * si, x * si + y * co, z) for x, y, z in V]; edge = min(math.dist(V[0], v) for v in V[1:]) * 1.01
    for i in range(len(V)):
        for j in range(i):
            for n in range(j):
                if max(math.dist(V[i], V[j]), math.dist(V[j], V[n]), math.dist(V[i], V[n])) < edge: m.face([tuple(c[q] + v[q] for q in range(3)) for v in (V[i], V[j], V[n])], mat, tuple(V[i][q] + V[j][q] + V[n][q] for q in range(3)))


def hanging(x, y, k, kind, r, mat, drop, turn=0.3): m = X.b.above(x, y, L[k]); z = TOPS[k] - drop; m.beam((x, y, z), (x, y, TOPS[k]), 0.008, 0.008, DARK, up=(1, 0, 0), caps=False); solidface(m, (x, y, z), r, kind, mat, turn)


def sheeted(x, y, k, w, d, hh, turn=0.0):
    """Furniture under a dust sheet: one sees what it was."""
    m = X.thing("sheet", x, y, w, d, hh, k, turn); e = 0.07; top = [(-w / 2, -d / 2, hh), (w / 2, -d / 2, hh), (w / 2, d / 2, hh), (-w / 2, d / 2, hh)]; low = [(-w / 2 - e, -d / 2 - e, 0.1), (w / 2 + e, -d / 2 - e, 0.16), (w / 2 + e, d / 2 + e, 0.08), (-w / 2 - e, d / 2 + e, 0.18)]; m.face(top, "canvas#d9d4c6@0.4", (0, 0, 1))
    for i in range(4): j = (i + 1) % 4; mid = lambda p, q, t: tuple(a + (b_ - a) * t for a, b_ in zip(p, q)); c = mid(low[i], low[j], 0.5); c = (c[0] * 0.94, c[1] * 0.94, 0.12); n = (low[i][0] + low[j][0], low[i][1] + low[j][1], 0.2); [m.face(q, t, n) for q, t in (([low[i], c, mid(top[i], top[j], 0.5), top[i]], "canvas#cbc5b5@0.4"), ([c, low[j], top[j], mid(top[i], top[j], 0.5)], "canvas#d9d4c6@0.4"))]


def stack(x, y, k, n=6, turn=0.0, seat=CLOTHS["blue"]):
    m = X.thing("stack", x, y, 0.5, 0.5, 0.5 + 0.13 * n, k, turn); [m.box((u - 0.012, v - 0.012, 0), (u + 0.012, v + 0.012, 0.45), STEEL, "z- z+") for u in (-0.2, 0.2) for v in (-0.2, 0.2)]
    for i in range(n): z = 0.42 + 0.13 * i; m.box((-0.21, -0.21, z), (0.21, 0.2, z + 0.04), seat, "z-"); m.face([(-0.2, 0.21, z), (0.2, 0.21, z), (0.18, 0.27, z + 0.42), (-0.18, 0.27, z + 0.42)], seat, (0, -1, 0)); m.face([(-0.2, 0.215, z), (0.2, 0.215, z), (0.18, 0.275, z + 0.42), (-0.18, 0.275, z + 0.42)], seat, (0, 1, 0))


def tape(m, pts, z, mat="paint#e3bd3a@0.1"): [m.beam((*a, z), (*c, z - 0.0), 0.006, 0.07, mat, caps=False) for a, c in zip(pts, pts[1:])]


def note(x, y, k, side, lines, w=0.42, h=0.55, low=1.2, ink=DARK, paper=PAPER):
    m, at, f, u = X.sheet(x, y, k, side, w, h, low, paper, paper, 0.008); [X.pen(m, at, t, 0, h - 0.13 - (h - 0.1) / len(lines) * i, min(0.075, 0.6 * h / len(lines)), ink, f, w - 0.05) for i, t in enumerate(lines)]


def clock(x, y, k, side, low=2.2): X.b.clock(x, y, L[k], FACE[side], low)


def cork(r, side, c, seed, w=1.8): x, y = r.at(side, c, 0.0); X.b.cork(x, y, L[r.k], FACE[side], w, 1.1, seed)


def stripe(k, side, line, runs, tones):
    """Broad stripes along a corridor, as the seventies liked them: they run up and down once between two doors."""
    f = FACE[side]
    for a, z in runs:
        n = max(3, round((z - a) / 1.1)); wave = lambda u: 1.0 + 0.42 * (0.5 - 0.5 * math.cos(2 * math.pi * (u - a) / (z - a))) if z - a > 3 else 1.0
        for i in range(n):
            u, v = a + (z - a) * i / n, a + (z - a) * (i + 1) / n; at = (lambda t, q: (t, line + f[1] * 0.005, L[k] + q)) if f[0] == 0 else (lambda t, q: (line + f[0] * 0.005, t, L[k] + q)); m = X.on((u + v) / 2 if f[0] == 0 else line + f[0] * 0.4, line + f[1] * 0.4 if f[0] == 0 else (u + v) / 2, k)
            for j, t in enumerate(tones): m.face([at(u, wave(u) + 0.2 * j), at(v, wave(v) + 0.2 * j), at(v, wave(v) + 0.2 * j + 0.2), at(u, wave(u) + 0.2 * j + 0.2)], t, (*f, 0))


def stairhall(k):
    """Where the stairs were until October. With STAIRS they stand again; without, boards, and the reason why the house lives on one floor."""
    r = Room(X, k, X0, CN + 0.08, -9.68, Y1, (ORANGE, BRICKY, TEAL, PLUM, MOSS)[k]); X.line(-12.0, 3.0, -10.4, 3.0, k, T(k), 380, 7); r.hang("big", "w", 6.4, f"{k + 1}", 1.3, 1.1, "paint#e6e1d4@0.1")
    if STAIRS:
        if k == 0: stairwell()
        return
    if k == 0:
        for i in range(3): m = X.thing("flight", -12.9 + 0.62 * i, 10.4, 0.5, 3.6, 0.5, k, 0.06 * i, "steelDeck"); [m.beam((o * 0.22, -1.8, 0.24), (o * 0.22, 1.8, 0.24), 0.05, 0.3, "steel#4a4c50@0.25") for o in (-1, 1)]; [m.box((-0.2, -1.6 + 0.42 * j, 0.1), (0.2, -1.3 + 0.42 * j, 0.14), "steel#6e7074@0.25", "x- x+") for j in range(8)]
        m = X.thing("fence", -11.8, 5.4, 3.4, 0.08, 1.1, k); [m.box((-1.7, -0.03, z), (1.7, 0.03, z + 0.14), (RED, WHITE, RED)[i]) for i, z in enumerate((0.2, 0.55, 0.9))]; [m.box((u - 0.04, -0.2, 0), (u + 0.04, 0.2, 0.06), DARK) for u in (-1.4, 1.4)]
        r.hang("big", "n", -11.7, "STAIRS OUT", 0.32, 2.3, "paint#e6e1d4@0.1"); note(-9.683, 3.0, 0, "e", ("STAIRS", "TAKEN OUT", "5 OCT", "BACK IN", "MARCH"), 0.6, 0.8); X.boxes(-10.6, 7.6, k, -Q, 3)
        m = X.thing("ladder", -13.45, 8.2, 0.4, 0.4, 2.6, k); [m.beam((-0.15, v, 0), (0.12 - 0.25, v, 2.6), 0.03, 0.06, PINE, caps=False) for v in (-0.18, 0.18)]; [m.beam((-0.14, -0.18, 0.3 * i), (-0.14, 0.18, 0.3 * i), 0.025, 0.025, PINE, caps=False) for i in range(1, 9)]
    else:
        m = X.on(-11.7, 6.0, k); z = L[k] + 0.006; m.face([(-13.7, 5.6, z), (-10.5, 5.6, z), (-10.5, 9.9, z), (-13.7, 9.9, z)], "concrete#a49e92@0.35", (0, 0, 1)); posts = [(-13.6, 5.5), (-10.3, 5.5), (-10.3, 10.0), (-13.6, 10.0)]  # a new slab where the well was
        for x, y in posts: q = X.thing("post", x, y, 0.16, 0.16, 1.0, k); q.beam((0, 0, 0), (0, 0, 1.0), 0.05, 0.05, YELLOW, up=(1, 0, 0)); q.box((-0.08, -0.08, 0), (0.08, 0.08, 0.05), DARK, "z-")
        tape(m, posts + posts[:1], L[k] + 0.93); X.seat(-12.2, 12.75, k, 0, 1.8)


def stairwell():
    """STAIRS = True: a well through four floors and the flights in it. Two old tiles a floor keep name, number and size, but only a strip of
    each is left (`outline`, convex as the game wants it); three new strips close the gaps beside the well."""
    x0, x1, y1, w, e = -13.75, -10.55, 9.84, -14.2, -10.0714; by = {p.name: p for p in kit.panels}; FLOOR, CEIL, EDGE = "tileFloor#c9c2b2@0.25", "ceilingTile#e4e1da@0.1", "paint#6e6a62@0.2"
    def body(p, a, b, c, d, z): m = p.box_mesh(True); m.quad((a, b, z), (c, b, z), (c, d, z), (a, d, z), FLOOR, (0, 0, 1)); m.quad((a, b, z - 0.3), (c, b, z - 0.3), (c, d, z - 0.3), (a, d, z - 0.3), CEIL, (0, 0, -1)); m.box((a, b, z - 0.299), (c, d, z - 0.001), EDGE, "z- z+")
    for k in range(1, 5):
        for i, (a, b, c, d) in ((35, (w, 5.4714, x0, 9.4857)), (42, (w, y1, e, 13.5))):
            p = by[f"A.f{k}.{i}"]; cx, cy = p.center[:2]; p.props["outline"] = [round(v, 4) for q in ((a, b), (c, b), (c, d), (a, d)) for v in (q[0] - cx, q[1] - cy)]; p.meshes.clear(); body(p, a, b, c, d, L[k])
            X.b.floors[:] = [f for f in X.b.floors if f[5] is not p]; X.b.floors.append((a, b, c, d, L[k], p))
        for n, (a, b, c, d) in enumerate(((x1, 5.4714, e, 9.4857), (w, 9.4857, x0, y1), (x1, 9.4857, e, y1))): p = kit.slab(f"in.well{k}.{n}", a, b, c, d, L[k], 0.3, "slab", k); p.meshes.clear(); body(p, a, b, c, d, L[k]); X.b.floors.append((a, b, c, d, L[k], p))
        IR = {"top": "steel#4a4c50@0.2", "bars": "steel#4a4c50@0.2", "steel": True}; [X.b.rail(f"in.rail{k}.{n}", a, z, L[k], k, 1.0, IR) for n, (a, z) in enumerate((((x1 + 0.05, 5.5), (x1 + 0.05, y1 + 0.05)), ((x0, y1 + 0.05), (x1, y1 + 0.05))))]
    for k in range(4): switchback(h, f"in.stair{k}", (x0 + x1) / 2, 5.4714, L[k], L[k + 1], k, (0, 1), slope=33.5)


# ---------------------------------------------------------------- Ground floor
def ground():
    k, c = 0, T(0)
    N.wall(k, (X0, CS), (-1.3, CS), [3.6, 10.0]); N.wall(k, (1.85, CS), (X1, CS), [2.5, 11.35]); N.wall(k, (X0, CN), (-9.6, CN), [G(2.1)]); N.wall(k, (9.6, CN), (X1, CN), [2.6]); glass = N.glass(k, (-9.6, CN), (9.6, CN), (1, 5), top=2.75)
    N.wall(k, (-9.6, CN), (-9.6, Y1)); N.wall(k, (9.6, CN), (9.6, Y1), [8.6]); N.wall(k, (9.6, 5.9), (X1, 5.9), [1.2]); N.wall(k, (-6.4, Y0), (-6.4, CS)); N.wall(k, (-1.3, Y0), (-1.3, CS), [8.0]); N.wall(k, (1.85, Y0), (1.85, CS), [3.6]); N.wall(k, (1.85, -7.0), (6.9, -7.0), [1.4]); N.wall(k, (6.9, Y0), (6.9, CS))
    kit.slab("in.sill", -0.8, -15.7, 1.3, -14.6, L[0], 0.3, "slab", 0, "concrete#a89c88@0.5", edge="concrete#a89c88@0.5", inside=False)  # the sill of the south door stood 7 cm above the ground, and nobody got over it
    stairhall(k)
    # The machine room. Whoever comes in sees it at the end of the hall: glass from wall to wall, and behind it everything blinks
    r = Room(X, k, -9.52, CN + 0.08, 9.52, Y1, INK, "new"); m = X.on(0, 7, k); z = L[k]; m.face([(-9.5, 1.05, z + 0.006), (9.5, 1.05, z + 0.006), (9.5, 13.08, z + 0.006), (-9.5, 13.08, z + 0.006)], "tileFloor#aeb4b2@0.2", (0, 0, 1))
    for i in range(1, 12): m.quad((-9.5, 1.05 + i, z + 0.009), (9.5, 1.05 + i, z + 0.009), (9.5, 1.07 + i, z + 0.009), (-9.5, 1.07 + i, z + 0.009), "paint#6f7674@0.1", (0, 0, 1))
    for i in range(1, 19): m.quad((-9.5 + i, 1.05, z + 0.009), (-9.48 + i, 1.05, z + 0.009), (-9.48 + i, 13.05, z + 0.009), (-9.5 + i, 13.05, z + 0.009), "paint#6f7674@0.1", (0, 0, 1))
    for i in range(11): cabinet("tape", -8.9 + 0.8 * i, 12.62, k, 0, i // 4, i)
    for i, t in enumerate((0, 0, 1, 1, 2, 2)): cabinet("open" if i == 4 else "cpu", -5.4 + 1.12 * i, 8.7, k, 0, t, 40 + i)
    for i in range(5): cabinet("disk", -8.95, 3.4 + 1.0 * i, k, Q, i % 3, i)
    for i, y in enumerate((6.0, 7.2, 10.8, 12.0)): cabinet("cpu", 8.95, y, k, -Q, 3, 60 + i)
    m = X.thing("console", -1.6, 5.2, 2.8, 0.9, 0.78, k, 0, "metalSheet"); m.box((-1.4, -0.45, 0.7), (1.4, 0.45, 0.78), "paint#d8d3c4@0.15"); [m.box((u - 0.25, -0.4, 0), (u + 0.25, 0.4, 0.7), TINT[1], "z- z+") for u in (-1.1, 1.1)]; m.box((-1.35, 0.1, 0.78), (0.3, 0.45, 1.32), "paint#cfcabb@0.2", "z-"); flat(m, -1.3, 0.25, 0.84, 1.27, 0.096, "paint#2a2c2e@0.1"); lamps(m, -1.28, 0.23, 0.86, 1.25, 0.092, 12, 4, 7); m.box((0.55, -0.2, 0.78), (1.1, 0.25, 0.98), GRAPH, "z-"); m.quad((0.62, 0.0, 0.985), (1.03, 0.0, 0.985), (1.03, 0.1, 1.2), (0.62, 0.1, 1.2), PAPER, (0, -1, 0.3)); X.chair(-1.9, 4.4, k, math.pi, seat=CLOTHS["ochre"]); X.chair(-0.5, 4.2, k, 2.4, seat=CLOTHS["ochre"])
    m = X.thing("printer", 5.3, 4.9, 1.4, 0.8, 1.15, k, 0, "metalSheet"); m.box((-0.7, -0.4, 0.3), (0.7, 0.4, 1.15), "paint#cfcabb@0.2"); flat(m, -0.66, 0.66, 0.9, 1.1, -0.404, TINT[1]); [m.box((u - 0.04, -0.35, 0), (u + 0.04, 0.35, 0.3), GRAPH, "z- z+") for u in (-0.6, 0.6)]
    m = X.thing("reader", 2.6, 5.0, 1.2, 0.7, 1.1, k, 0, "metalSheet"); m.box((-0.6, -0.35, 0.1), (0.6, 0.35, 0.95), "paint#cfcabb@0.2", "z-"); flat(m, -0.56, 0.56, 0.74, 0.92, -0.354, TINT[2]); m.box((-0.45, -0.12, 0.95), (-0.2, 0.12, 1.1), "paint#d8c89a@0.2", "z-"); m.box((0.1, -0.12, 0.95), (0.45, 0.12, 1.0), "paint#d8c89a@0.2", "z-")
    for x, y in ((3.4, 9.8), (-6.8, 6.4)):  # two tiles of the false floor are up: cables below
        m = X.on(x, y, k); m.face([(x - 0.5, y - 0.5, z + 0.012), (x + 0.5, y - 0.5, z + 0.012), (x + 0.5, y + 0.5, z + 0.012), (x - 0.5, y + 0.5, z + 0.012)], DARK, (0, 0, 1)); [m.beam((x - 0.5, y - 0.4 + 0.16 * i, z + 0.02), (x + 0.5, y - 0.3 + 0.13 * i, z + 0.02), 0.05, 0.02, (RED, YELLOW, BLUE, GREY, GREEN, WHITE)[i], caps=False) for i in range(6)]; m.box((x + 0.62, y - 0.45, z), (x + 0.68, y + 0.45, z + 0.9), "tileFloor#aeb4b2@0.2", "z-")
    m = X.table(3.4, 11.4, k, 1.3, 0.7, 0, "steel#8d9092@0.15"); m.box((-0.5, -0.15, 0.74), (0.0, 0.25, 1.1), "paint#4a5a52@0.15", "z-"); m.quad((-0.45, -0.155, 0.82), (-0.12, -0.155, 0.82), (-0.12, -0.155, 1.05), (-0.45, -0.155, 1.05), "paint#6fe08a@0!0.8", (0, -1, 0)); X.papers(m, 0.35, -0.1, 0.742, 3, 0.3, 0.3, 2)
    m, at, f, u = X.sheet(4.6, Y1 - 0.003, k, "n", 4.4, 1.3, 1.75, DARK, GREY); X.pen(m, at, "JOB 117  LONELY NUMBERS", 0, 0.98, 0.17, "paint#ffb23c@0!1.0", f, 4.1); X.pen(m, at, "TRIED 2 147 483 629", 0, 0.62, 0.17, "paint#ffb23c@0!1.0", f, 4.1); X.pen(m, at, "RUNNING 412 DAYS", -0.7, 0.2, 0.15, "paint#4a3a22@0.1", f, 2.4); X.pen(m, at, "FOUND", 1.4, 0.18, 0.2, "paint#ff5a3c@0!1.4", f, 1.2)
    r.hang("big", "w", 10.6, "NO COFFEE", 0.26, 2.0, "paint#e6e1d4@0.1")
    for i, x in enumerate((-6.4, 0.0, 6.4)): X.line(x - 2.2, 4.0, x + 2.2, 4.0, k, "machine", 700, 9, "#e8f2ff"); X.line(x - 2.2, 10.4, x + 2.2, 10.4, k, "machine", 700, 9, "#e8f2ff", light=i != 1)
    kit.light((-2.6, 7.6, z + 1.3), "#ffb23c", 60, 4, "machine"); kit.light((4.6, 12.4, z + 2.3), "#ff8a4c", 80, 5, "machine")
    # The paper: out of the printer, through the open door, along the corridor, into the room with the proof
    way = [(5.3, 4.45, 0.9), (5.3, 4.2, 0.1), (5.42, 2.6, 0), (5.5, 0.95, 0), (5.9, -0.3, 0), (7.4, -0.75, 0), (9.6, -0.55, 0), (11.8, -0.8, 0), (12.95, -1.5, 0), (13.15, -2.0, 0), (12.9, -3.0, 0), (12.0, -3.4, 0), (11.4, -2.75, 0)]
    for i, (a, e) in enumerate(zip(way, way[1:])):
        n = max(1, round(math.dist(a, e) / 0.9)); d = math.dist(a[:2], e[:2]); s_ = (-(e[1] - a[1]) / d * 0.19, (e[0] - a[0]) / d * 0.19)
        for j in range(n):
            p, q = (tuple(a[t] + (e[t] - a[t]) * v / n for t in range(3)) for v in (j, j + 1)); m = X.on(p[0], p[1], k); o = 0.013 + 0.001 * (i % 3); m.face([(p[0] + s_[0], p[1] + s_[1], z + p[2] + o), (p[0] - s_[0], p[1] - s_[1], z + p[2] + o), (q[0] - s_[0], q[1] - s_[1], z + q[2] + o), (q[0] + s_[0], q[1] + s_[1], z + q[2] + o)], (PAPER, "paint#cfdccd@0.1")[(i + j) % 2], (0, 0, 1))
    m = X.on(5.4, 3.9, k); [m.face([(5.1 + 0.01 * i, 3.75 + 0.03 * (i % 2), z + 0.02 + 0.025 * i), (5.5, 3.72, z + 0.02 + 0.025 * i), (5.52, 4.1, z + 0.02 + 0.025 * i), (5.12, 4.13, z + 0.02 + 0.025 * i)], (PAPER, "paint#cfdccd@0.1")[i % 2], (0, 0, 1)) for i in range(5)]
    # The proof. It starts beside the south windows, runs along two walls and stops one word before the end, next to the door
    r = Room(X, k, 6.98, Y0, X1, CS - 0.08, CREAM); X.pen(X.on(7.4, -8.2, k), lambda u, v, o: (6.984 + o, -8.2 + u, z + v), "NOBODY WIPES THIS", 0, 2.55, 0.22, RED, (1, 0, 0), 4.0)
    lines = (("THEOREM.", "NO NUMBER IS LONELY.", "(LONELY MEANS: NO OTHER", "NUMBER SHARES ITS SUM.)"), ("SUPPOSE THERE IS ONE.", "LET N BE THE LEAST.", "N IS ODD, OR ELSE N/2", "WOULD DO, AND N/2 < N."), ("SO N = P * Q, P < Q.", "LET M = N - P. M < N,", "SO M HAS A FRIEND F.", "F AND M SHARE A SUM."), ("CASE 1. P = 3. EASY.", "CASE 2. P = 5. SEE BACK.", "CASE 3. P > 5.", "(THIS TOOK ME A YEAR)"), ("THE MACHINE HAS TRIED", "ALL N < 2 000 000 000.", "SO LET N BE LARGER.", "N + 1 IS EVEN, AND"), ("ITS SUM IS AT LEAST", "N + 1 + (N+1)/2.", "HENCE F = N, UNLESS", "N ="))
    for i, t in enumerate(lines):
        x, y, side, w = (6.983, -12.75 + 2.9 * i, "w", 2.75) if i < 4 else (8.4 + 2.55 * (i - 4), CS - 0.083, "n", 2.45); m, at, f, u = X.board(x, y, k, side, w, 1.45, 0.8, None, t, 5 * i, True)
    X.strokes(m, at, [(0, [(0.24, 0.24), (0.36, 0.2), (0.44, 0.02)])], w, 1.45, f, (CHALK,), 0.02); note(11.55, CS - 0.09, 0, "n", ("JOB 117", "3 OCT 04.12", "N = 2147483629", "IS LONELY", "JOB ENDED"), 0.5, 0.62, 1.0, RED)
    q = X.on(11.4, -2.7, k); [q.box((x, y, z), (x + 0.07, y + 0.016, z + 0.016), CHALK, "z-") for x, y in ((11.1, -2.5), (11.25, -2.66), (10.8, -2.42))]
    m = X.thing("fallen", 10.6, -3.6, 0.9, 0.5, 0.45, k, 0.5); m.box((-0.42, -0.2, 0.18), (-0.38, 0.2, 0.62), CLOTHS["blue"]); m.box((-0.4, -0.2, 0.18), (0.0, 0.2, 0.22), CLOTHS["blue"]); [m.beam((-0.36, v, 0.2), (0.45, v, 0.03), 0.02, 0.02, STEEL, caps=False) for v in (-0.18, 0.18)]  # his chair, as it fell
    for j in range(3):
        for i in range(3): X.desk(8.6 + 1.75 * i, -6.4 - 2.1 * j, k, math.pi, 1.3, 0.6, seed=i + 3 * j, screen=False, chair=(i, j) not in ((1, 0),), seat=CLOTHS["blue"])
    m = X.table(9.6, -12.9, k, 1.8, 0.7, 0, OAK); X.papers(m, 0, 0, 0.742, 8, 1.4, 0.4, 3); m.lathe([(0.04, 0.0), (0.045, 0.1), (0.035, 0.1)], (0.6, 0.1, 0.742), RED, 6); X.coats(X1 - 0.003, -7.0, k, "e", 4, 1.4); X.plant(13.8, -13.7, k, 4, 1.1); [X.line(8.0 + 2.6 * i, -12.6, 8.0 + 2.6 * i, -3.6, k, c, 520, 8, light=i != 1) for i in range(3)]; clock(10.6, CS - 0.08, k, "n", 2.55)
    # Whose proof it is, and who sits before the door
    r = Room(X, k, 1.93, -6.92, 6.82, CS - 0.08, MOSS); X.rug(4.3, -4.6, k, 3.0, 2.4); X.desk(4.4, -5.0, k, math.pi, 1.8, 0.85, seed=5, top=WALNUT, seat=CLOTHS["green"], screen=False); r.put("books", "e", -4.5, 0.17, w=4.2, high=2.4); X.armchair(2.6, -3.0, k, Q * 0.6, "brown"); X.lamp(2.35, -2.5, k, c); r.hang("board", "s", 5.2, 2.4, 1.1, 1.0, None, ("IF NOT N, THEN WHAT", "ASK THE MACHINE", "BUY MILK"), 3); X.shade(4.4, -5.0, k, c); r.hang("picture", "n", 6.0, "pythagoras", 0.9, 0.9, 1.2)
    r = Room(X, k, 1.93, Y0, 6.82, -7.08, SAND); m = X.counter(4.4, -10.6, k, math.pi, 2.8, 0.7, 1.05, WALNUT); X.papers(m, 0, 0, 1.052, 4, 2.0, 0.4, 1); X.desk(4.0, -12.4, k, 0, 1.6, 0.75, on=0, seed=8); r.put("files", "e", -8.6, 0.3, 4); r.put("copier", "e", -13.0, 0.36); X.plant(6.4, -11.9, k, 6, 1.3); X.chairs([(2.4, -8.0, -Q)], k); cork(r, "e", -10.6, 31, 1.6); X.line(3.0, -10.4, 5.8, -10.4, k, c, 500, 7); note(6.817, -7.5, k, "e", ("BACK IN", "5 MINUTES", "3 OCT"), 0.4, 0.45)
    # The entrance: trophies of forty years of competitions, and the great clock that counts the machine's days
    r = Room(X, k, -1.22, Y0, 1.77, CS + 0.08); stripe(k, "w", -1.22, ((-13.6, -7.3), (-5.6, -2.2)), (BROWN, ORANGE, SAND)); stripe(k, "e", 1.77, ((-13.6, -11.4), (-9.8, -2.2)), (BROWN, ORANGE, SAND)); m = X.counter(-0.96, -10.6, k, Q, 3.0, 0.42, 1.0, WALNUT, "paint#a9c0c4@0.05"); [m.lathe([(0.06, 0), (0.02, 0.05), (0.02, 0.12), (0.08, 0.2 + 0.03 * (i % 3)), (0.07, 0.2 + 0.03 * (i % 3))], (-1.3 + 0.43 * i, 0.0, 1.0), "steel#c9a95c@0.15", 7) for i in range(7)]; X.seat(1.45, -4.0, k, -Q, 2.0); X.line(0.28, -12.6, 0.28, -9.4, k, c, 620, 8); X.line(0.28, -6.8, 0.28, -3.6, k, c, 620, 8, light=True)
    # Forty places for beginners; the last one left his game on
    r = Room(X, k, X0, Y0, -6.48, CS - 0.08, TEAL)
    for j in range(4):
        y = -12.4 + 2.35 * j
        for x in (-12.0, -8.9): m = X.table(x, y, k, 2.6, 0.7, 0, "paint#d9d5c8@0.15"); [X.screen(m, -0.86 + 0.86 * i, 0.12, 0.74, 0, 1 if (x, i, j) == (-8.9, 2, 1) else None if (i + j) % 3 else 0, 0.5) for i in range(3)]; X.chairs([(x - 0.86 + 0.86 * i, y - 0.72, math.pi) for i in range(3) if (i * 3 + j) % 5], k, seat=CLOTHS["ochre"])
    r.hang("board", "e", -8.0, 3.4, 1.3, 0.9, "graph", ("10 PRINT HELLO", "20 GOTO 10", "NOW STOP IT"), 2, False); r.hang("big", "e", -8.0, "10 PRINT HELLO", 0.3, 2.5, "paint#e6e1d4@0.1"); r.put("lockers", "e", -12.6, 0.21, 6, "paint#c87f45@0.2"); r.lines(3, "x", c, 760, (0, 2), color="#eaf3ff")
    # The help room: whoever fails comes here, whoever passed sits on the other side
    r = Room(X, k, -6.32, Y0, -1.38, CS - 0.08, BRICKY); X.round(-4.6, -12.2, k, 0.6, 4); X.round(-3.4, -9.2, k, 0.6, 3, seat=CLOTHS["ochre"]); X.round(-5.0, -8.0, k, 0.6, 4, seat=CLOTHS["red"]); r.hang("board", "w", -11.0, 3.0, 1.25, 0.9, "axes", 3, 4); r.hang("board", "w", -6.4, 3.0, 1.25, 0.9, "circle", 3, 7); X.sofa(-5.85, -3.6, k, Q, "ochre"); m = X.drinks(-1.85, -3.4, k, -Q); [X.shade(x, y, k, c, 1.0, 0.3, "paint#c0622f@0.15") for x, y in ((-4.6, -12.2), (-3.4, -9.2), (-5.0, -8.0))]; r.hang("big", "e", -10.6, "ASK. EVERYBODY DID.", 0.26, 1.9, "paint#e6e1d4@0.1", 5.0); X.plant(-1.8, -13.7, k, 8, 1.3)
    # The night shift: somebody has to change the tapes at four in the morning
    r = Room(X, k, 9.68, CN + 0.08, X1, 5.82, PLUM); X.bed(12.9, 5.3, k, 0); X.armchair(10.35, 2.4, k, Q, "green"); m = r.put("counter", "e", 2.7, 0.33, 1.9, 0.6, 0.92, "paint#c87f45@0.2", sink=True); m.lathe([(0.09, 0), (0.1, 0.15), (0.04, 0.2)], (0.7, 0, 0.92), RED, 7); X.round(12.2, 3.6, k, 0.45, 2, seat=CLOTHS["ochre"]); X.shade(12.2, 3.6, k, c, 1.0, 0.24, "paint#c0622f@0.15"); r.hang("board", "w", 2.6, 1.6, 1.0, 1.0, None, ("TAPE 4 SINGS", "DO NOT TOUCH 7", "HE KNOWS"), 6); clock(12.0, 5.82, k, "n", 2.3)
    # Tapes, ten thousand of them, and one shelf empty
    r = Room(X, k, 9.68, 5.98, X1, Y1, SAND); [X.books(x, 9.6, k, Q, 5.0, 2.4, 0.3, GREY, "boxes", True) for x in (11.6, 13.1)]; r.put("books", "n", 11.4, 0.17, w=3.0, high=2.4, wood=GREY, fill="jars"); r.lines(2, "y", c, 420)
    # The corridor
    [X.line(x - 1.4, -0.52, x + 1.4, -0.52, k, c, 560, 8, light=True) for x in (-10.6, -5.2, 5.6, 11.0)]; stripe(k, "s", CS + 0.08, ((-13.6, -10.9), (-9.5, -4.5), (-3.1, -1.5), (5.1, 12.4)), (BROWN, ORANGE, SAND)); X.seat(-7.0, CS + 0.36, k, math.pi, 2.4); X.lockers(8.6, CS + 0.31, k, math.pi, 8, "paint#76543c@0.2", 0.95); m = X.on(0, 0.4, k); m.text("MACHINE ROOM", (0.0, CN - 0.084, z + 2.84), 0.26, "paint#c0622f@0.15", 0.006, fit=2.6)
    # Behind the east door: a porch without a way in, and what people leave in it
    m = X.on(15.9, -5.6, k); X.drinks(15.65, -2.75, k, 0, "paint#2f5a6a@0.15"); note(14.703, -6.6, 0, "w", ("USE THE", "SOUTH DOOR"), 0.8, 0.5, 1.4); m = X.thing("bike", 15.05, -7.2, 0.3, 1.7, 1.0, k); [m.tube((0, v, 0.33), (0.03, v, 0.33), 0.33, DARK, 12) for v in (-0.52, 0.52)]; [m.beam(a, e, 0.03, 0.03, RED, up=(1, 0, 0), caps=False) for a, e in (((0, -0.52, 0.33), (0, -0.2, 0.8)), ((0, -0.2, 0.8), (0, 0.35, 0.82)), ((0, 0.52, 0.33), (0, 0.35, 0.95)), ((0, -0.2, 0.8), (0, 0.0, 0.33)), ((0, 0.0, 0.33), (0, 0.35, 0.82)))]; X.line(15.8, -7.4, 15.8, -4.4, k, c, 300, 6)


# ---------------------------------------------------------------- Second floor: closed since October
def closed():
    k, c = 1, T(1); z = L[k]
    N.wall(k, (X0, CS), (X1, CS), [3.4, 13.0, 24.0]); N.wall(k, (X0, CN), (X1, CN), [G(2.1), 9.4, 20.4]); N.wall(k, (-9.6, CN), (-9.6, Y1)); N.wall(k, (0.25, CN), (0.25, Y1), [10.9]); N.wall(k, (-6.4, Y0), (-6.4, CS), [2.4]); N.wall(k, (6.9, Y0), (6.9, CS)); stairhall(k)
    m = X.on(-8, -0.5, k); tape(m, [(-9.2, CS + 0.09), (-9.0, CN - 0.09)], z + 1.0); tape(m, [(-9.1, CS + 0.09), (-9.3, CN - 0.09)], z + 0.7); X.big(-7.2, CN - 0.084, k, "n", "CLOSED SINCE OCTOBER", 0.24, 1.7, RED, 4.0); note(-3.2, CN - 0.084, k, "n", ("WATER PIPE", "BACK IN", "MARCH"), 0.6, 0.6)
    # A classroom put to bed
    Room(X, k, X0, Y0, -6.48, CS - 0.08, MINT); [stack(-13.2 + 0.7 * (i % 5), -13.4 + 0.75 * (i // 5), k, 5 + (i * 3) % 4, 0.1 * (i % 3)) for i in range(9)]; [sheeted(-12.2 + 2.3 * i, -7.4 - 2.2 * j, k, 1.8, 0.8, 0.78, 0.05 * (i - j)) for i in range(3) for j in range(2)]; X.board(-6.483, -7.0, k, "e", 3.4, 1.3, 0.9, "axes", 3, 9, stop=0.5); m = X.on(-9.0, -4.0, k); [m.face([(x, y, z + 0.012), (x + 0.55, y + 0.1, z + 0.012), (x + 0.5, y + 0.6, z + 0.03), (x - 0.05, y + 0.5, z + 0.012)], "paint#e4e1da@0.1", (0, 0, 1)) for x, y in ((-9.4, -4.4), (-8.7, -3.7), (-10.2, -3.5), (-8.2, -4.9))]; X.line(-12, -8, -8.4, -8, k, c, 260, 7)
    # The robots, switched off under plastic. One has not been told
    r = Room(X, k, -6.32, Y0, 6.82, CS - 0.08, INK)
    for i in range(8):
        x, y = -4.6 + 1.5 * (i % 4), -12.6 + 1.7 * (i // 4); m = X.thing("robot", x, y, 0.6, 0.6, 1.25, k, 0.15 * (i % 3), "metalSheet"); m.box((-0.26, -0.24, 0.08), (0.26, 0.24, 0.5), ("paint#d9d5c8@0.15", "paint#c99537@0.15")[i % 2], "z-"); m.tube((0, 0, 0.5), (0, 0, 0.9), 0.06, STEEL, 6, caps=False); m.box((-0.17, -0.13, 0.9), (0.17, 0.13, 1.16), "paint#d9d5c8@0.15"); live = i == 6; [m.quad((u - 0.04, -0.134, 1.0), (u + 0.04, -0.134, 1.0), (u + 0.04, -0.134, 1.08), (u - 0.04, -0.134, 1.08), "paint#6fe08a@0!1.6" if live else DARK, (0, -1, 0)) for u in (-0.08, 0.08)]
        if live: kit.light((x, y - 0.4, z + 1.05), "#7fff9a", 60, 4, c)
    sheeted(3.6, -11.8, k, 2.8, 1.4, 0.95); X.table(3.4, -6.0, k, 3.4, 1.2, 0, PINE); X.papers(X.on(3.4, -6.0, k), 3.4, -6.0, z + 0.745, 7, 2.6, 0.8, 5); r.put("books", "e", -5.2, 0.17, w=3.0, fill="boxes", wood=GREY); r.put("drawers", "w", -8.9, 0.4, 2.0, 0.7, 1.0, 5, GREY); r.hang("picture", "w", -7.2, "maze", 1.6, 1.2, 1.0, True); X.line(-3.5, -4.4, 2.5, -4.4, k, c, 300, 7); m = X.on(-1.5, -5.6, k); tape(m, [(-3.4, -7.4), (0.6, -7.4), (0.6, -4.4), (-3.4, -4.4), (-3.4, -7.4)], z + 0.01, WHITE)
    # Nobody lives here
    r = Room(X, k, 6.98, Y0, X1, CS - 0.08, BRICKY); X.bed(13.4, -11.6, k, Q, "red"); X.desk(9.0, -13.2, k, math.pi, 1.7, 0.75, on=0, seed=12); X.lamp(12.4, -13.4, k, c); X.rug(11.2, -9.6, k, 3.2, 2.4); X.armchair(9.4, -9.4, k, Q, "wine"); r.put("books", "w", -6.0, 0.17, w=3.0); m = r.put("counter", "e", -5.8, 0.33, 1.6, 0.6, 0.92, PINE); m.lathe([(0.1, 0), (0.11, 0.16), (0.04, 0.2)], (0.3, 0, 0.92), "steel#9a9c9c@0.1", 7); m = X.on(10, -8, k); m.beam((7.0, -8.2, z + 2.2), (14.28, -8.0, z + 2.1), 0.012, 0.012, WHITE, caps=False); [m.face([(8.0 + 0.8 * i, -8.17, z + 2.16), (8.5 + 0.8 * i, -8.15, z + 2.15), (8.48 + 0.8 * i, -8.12, z + 1.5), (8.02 + 0.8 * i, -8.14, z + 1.52)], list(CLOTHS.values())[i], (0, o, 0)) for i in (0, 1, 3, 4) for o in (1, -1)]; note(9.3, CS + 0.084, k, "s", ("NOBODY", "LIVES HERE"), 0.5, 0.35, 1.35); X.shade(9.0, -12.9, k, c)
    # Where the pipe burst
    r = Room(X, k, -9.52, CN + 0.08, 0.17, Y1, MINT); m = X.on(-5.0, 7.0, k); m.face([(-5.0 + (3.2 + 0.5 * math.sin(3 * a)) * math.cos(a), 7.4 + (2.4 + 0.4 * math.cos(2 * a)) * math.sin(a), z + 0.01) for a in (2 * math.pi * i / 14 for i in range(14))], "paint#5b6a6c@0.02", (0, 0, 1)); m = X.b.above(-5.0, 7.4, L[k]); m.face([(-6.4, 6.2, TOPS[k] - 0.006), (-3.4, 6.2, TOPS[k] - 0.006), (-3.4, 8.6, TOPS[k] - 0.006), (-6.4, 8.6, TOPS[k] - 0.006)], DARK, (0, 0, -1)); m.tube((-6.4, 7.6, TOPS[k] - 0.12), (-5.1, 7.6, TOPS[k] - 0.12), 0.07, "steel#9a6a4a@0.2", 7); m.tube((-4.8, 7.55, TOPS[k] - 0.2), (-3.4, 7.6, TOPS[k] - 0.12), 0.07, "steel#9a6a4a@0.2", 7)
    for i, (x, y) in enumerate(((-6.2, 6.4), (-4.2, 8.2), (-5.2, 5.4), (-3.4, 6.6))): m = X.on(x, y, k); m.lathe([(0.13, 0.0), (0.17, 0.32), (0.15, 0.32), (0.12, 0.2), (0.0, 0.2)], (x, y, z), ("paint#3d6a9a@0.1", "paint#a8382e@0.1", "paint#d0a63c@0.1")[i % 3], 8)
    m = X.thing("pump", -7.6, 9.4, 0.9, 0.6, 0.8, k, 0.3, "metalSheet"); m.box((-0.45, -0.3, 0.1), (0.45, 0.3, 0.7), YELLOW); m.tube((0.45, 0, 0.3), (1.6, -0.5, 0.06), 0.05, DARK, 6, caps=False); [sheeted(x, y, k, w, 0.8, hh) for x, y, w, hh in ((-1.0, 4.4, 1.6, 1.3), (-1.2, 9.6, 1.8, 0.8), (-8.4, 4.0, 1.6, 0.8))]; X.line(-8.4, 3.2, -4.6, 3.2, k, c, 300, 7); m = X.on(-4.6, 7.4, k); m.box((-5.2, 7.0, z), (-4.0, 7.9, z + 0.1), "paint#d8d4c8@0.3", "z-"); m.box((-4.9, 7.2, z + 0.1), (-4.2, 7.7, z + 0.2), "paint#cfcabb@0.3", "z-")
    # Every chair of the floor in one room, and somebody made a castle of them
    r = Room(X, k, 0.33, CN + 0.08, X1, Y1, ORANGE)
    for i, (x, y) in enumerate([(6.0 + 0.62 * i, 6.0) for i in range(8) if i not in (3, 4)] + [(6.0 + 0.62 * i, 10.6) for i in range(8)] + [(6.0, 6.62 + 0.66 * i) for i in range(6)] + [(10.34, 6.62 + 0.66 * i) for i in range(6)]): stack(x, y, k, 4 + (i * 5) % 3 * 2, seat=list(CLOTHS.values())[i % 3])
    m = X.on(8.2, 8.4, k); m.beam((8.2, 8.4, z), (8.2, 8.4, z + 2.7), 0.03, 0.03, PINE, up=(1, 0, 0), caps=False); [m.face([(8.2, 8.4, z + 2.65), (8.2, 8.4, z + 2.15), (9.1, 8.4, z + 2.4)], RED, (0, o, 0)) for o in (1, -1)]; X.armchair(8.2, 9.4, k, 0, "wine"); [sheeted(2.2, 5.0 + 2.4 * i, k, 2.2, 1.2, (0.8, 1.3, 0.8)[i]) for i in range(3)]; X.line(4, 3.0, 10, 3.0, k, c, 300, 8)
    [X.line(x - 1.2, -0.52, x + 1.2, -0.52, k, c, 260, 6, light=i != 1) for i, x in enumerate((-10.0, -3.4, 3.4, 10.0))]; stripe(k, "s", CS + 0.08, ((-13.6, -11.2), (-9.5, -1.6), (0.0, 7.0)), (INK, TEAL, MINT)); sheeted(4.4, CS + 0.5, k, 2.0, 0.6, 0.9)


# ---------------------------------------------------------------- Third floor: pure mathematics
def pure():
    k, c = 2, T(2); z = L[k]
    N.wall(k, (X0, CS), (X1, CS), [3.6, 10.6, 17.2, 24.4]); N.wall(k, (X0, CN), (X1, CN), [G(2.1), 11.6, 23.6]); N.wall(k, (-9.6, CN), (-9.6, Y1)); N.wall(k, (6.9, CN), (6.9, Y1), [9.8]); [N.wall(k, (x, Y0), (x, CS), d) for x, d in ((-6.4, [9.0]), (0.25, []), (6.9, [2.6]))]; stairhall(k)
    # Bodies: all that is regular hangs from the ceiling
    r = Room(X, k, X0, Y0, -6.48, CS - 0.08, SAND); [hanging(-13.0 + 1.35 * i, -12.8 + 2.3 * j, k, ("four", "eight", "twenty")[(i + j) % 3], 0.24 + 0.07 * ((i * 2 + j) % 3), (RED, BLUE, YELLOW, WHITE, GREEN)[(i * 2 + j) % 5], 0.7 + 0.35 * ((i + 2 * j) % 3), 0.4 * i) for i in range(5) for j in range(4)]; m = X.table(-10.2, -8.6, k, 3.6, 1.4, 0, PINE); solidface(m, (-0.9, 0, 1.12), 0.4, "twenty", ORANGE); X.papers(m, 0.7, 0, 0.742, 6, 1.4, 0.9, 4); X.chairs([(-11.4 + 1.2 * i, -9.9, math.pi) for i in range(3)] + [(-11.0 + 1.3 * i, -7.4, 0) for i in range(2)], k, seat=CLOTHS["blue"]); r.put("books", "e", -10.6, 0.17, w=2.6, fill="jars", wood=PINE); r.hang("board", "n", -7.9, 2.4, 1.2, 0.9, "pythagoras", 3, 3); r.lines(2, "y", c, 620, hang=0.1)
    # Knots: everybody may try, nobody has untied the red one
    r = Room(X, k, -6.32, Y0, 0.17, CS - 0.08, TEAL); X.round(-3.2, -10.4, k, 0.8, 5, seat=CLOTHS["red"])
    for i, tone in enumerate((RED, YELLOW, WHITE)):
        x, y, zz = -5.2 + 2.0 * i, -6.2, z + 1.75; m = X.b.above(x, y, L[k]); P = [((math.sin(t) + 2 * math.sin(2 * t)) * 0.17, math.sin(3 * t) * 0.12, (math.cos(t) - 2 * math.cos(2 * t)) * 0.17) for t in (2 * math.pi * j / 20 for j in range(21))]; [m.beam((x + a[0], y + a[1], zz + a[2]), (x + e[0], y + e[1], zz + e[2]), 0.06, 0.06, tone, up=(0, 1, 0.01), caps=False) for a, e in zip(P, P[1:])]; m.beam((x, y, zz + 0.5), (x, y, TOPS[k]), 0.01, 0.01, DARK, up=(1, 0, 0), caps=False)
    r.hang("picture", "e", -11.0, "maze", 1.8, 1.4, 1.0); r.hang("board", "w", -9.4, 2.8, 1.25, 0.9, "circle", ("INSIDE = OUTSIDE", "SO WHERE IS THE CAT", ), 2); r.put("drawers", "e", -7.6, 0.4, 2.2, 0.8, 1.0, 5, WALNUT, 3); X.sofa(-5.8, -12.7, k, Q, "ochre"); X.shade(-3.2, -10.4, k, c, 0.9, 0.34, "paint#c0622f@0.15", 460); X.line(-5.0, -4.6, -1.4, -4.6, k, c, 460, 7); X.plant(-0.5, -13.6, k, 3, 1.4)
    # Chance: a wall of nails and ten thousand balls
    r = Room(X, k, 0.33, Y0, 6.82, CS - 0.08, PLUM); m, at, f, u = X.sheet(0.333, -8.4, k, "w", 4.2, 2.3, 0.4, "paint#e6dcc0@0.1", WALNUT, 0.1)
    for j in range(8): [m.quad(*[at(-1.8 + 0.4 * i + 0.2 * (j % 2) + a, 2.1 - 0.13 * j + e, 0.02) for a, e in ((-0.02, 0), (0, -0.02), (0.02, 0), (0, 0.02))], DARK, f) for i in range(10)]
    for i in range(16): q = 0.95 * math.exp(-((i - 7.5) / 3.6) ** 2); u0 = -2.0 + 0.25 * i; m.quad(at(u0 + 0.02, 0.04, 0.01), at(u0 + 0.23, 0.04, 0.01), at(u0 + 0.23, 0.04 + q, 0.01), at(u0 + 0.02, 0.04 + q, 0.01), (RED, ORANGE)[i % 2], f)
    for i, (x, y) in enumerate(((3.0, -11.8), (4.6, -9.0), (3.2, -5.6))): m = X.table(x, y, k, 1.5, 1.0, 0.2 * (i - 1), "canvas#2f5a46@0.3"); X.papers(m, 0, 0, 0.742, 6, 1.1, 0.7, i); [m.box((-0.4 + 0.2 * j, 0.1 * (j % 2), 0.742), (-0.34 + 0.2 * j, 0.06 + 0.1 * (j % 2), 0.802), (WHITE, RED)[j % 2], "z-") for j in range(4)]; X.chairs([(x - 0.4, y - 0.95, math.pi), (x + 0.4, y + 0.95, 0)], k, seat=CLOTHS["green"]); X.shade(x, y, k, c, 1.0, 0.28)
    r.put("books", "e", -9.0, 0.17, w=2.4); r.hang("board", "e", -5.8, 2.6, 1.2, 0.95, None, ("P(RAIN) = 1/3", "P(RAIN, NO COAT) = 1", "WHY"), 6)
    # The seminar that has met every Tuesday since 1979 at one round table
    r = Room(X, k, 6.98, Y0, X1, CS - 0.08, MOSS); m = X.thing("ring", 10.6, -8.2, 2.9, 2.9, 0.76, k, 0, "woodDoor"); [m.face([(q * math.cos(a) if q else 0, q * math.sin(a) if q else 0, 0.76) for q, a in ((1.8, t), (1.8, t + math.pi / 8), (1.1, t + math.pi / 8), (1.1, t))], WALNUT, (0, 0, 1)) for t in (math.pi * i / 8 for i in range(16))]; [m.face([(q * math.cos(t), q * math.sin(t), 0.76), (q * math.cos(t + math.pi / 8), q * math.sin(t + math.pi / 8), 0.76), (q * math.cos(t + math.pi / 8), q * math.sin(t + math.pi / 8), g_), (q * math.cos(t), q * math.sin(t), g_)], WALNUT if q < 1.75 else "planks#4a3426@0.12", (o * math.cos(t + 0.2), o * math.sin(t + 0.2), 0)) for q, g_, o in ((1.8, 0.1, 1), (1.1, 0.1, -1)) for t in (math.pi * i / 8 for i in range(16))]
    X.chairs([(10.6 + 2.3 * math.cos(a), -8.2 + 2.3 * math.sin(a), a - Q) for a in (0.3 + 2 * math.pi * i / 11 for i in range(11)) if abs(a - 1.4) > 0.4], k, seat=CLOTHS["wine"]); r.hang("board", "w", -8.4, 4.4, 1.3, 0.9, None, ("TUESDAY 2451", "WHERE WERE WE", "2 + 2 = 4, BUT WHY"), 8); r.hang("board", "n", 12.7, 2.6, 1.3, 0.9, "graph", 3, 1, stop=0.4); [X.shade(10.6 + 1.4 * math.cos(a), -8.2 + 1.4 * math.sin(a), k, c, 1.1, 0.26) for a in (0.5, 2.6, 4.7)]; X.coats(X1 - 0.003, -7.0, k, "e", 5, 1.8)
    # The library, and the ladder nobody may climb
    r = Room(X, k, -9.52, CN + 0.08, 6.82, Y1, BROWN, "ew"); [X.books(-7.6 + 2.6 * i, 8.6, k, Q, 5.0, 2.4, 0.32, (WALNUT, OAK)[i % 2], back=True) for i in range(5)]; r.put("books", "w", 4.4, 0.17, w=4.6, high=2.6); r.put("books", "e", 5.6, 0.17, w=4.6, high=2.6)
    for x in (-5.4, -0.2, 4.0): m = X.table(x, 3.6, k, 2.6, 1.1, 0, WALNUT); X.papers(m, 0, 0, 0.742, 5, 2.0, 0.6, int(x)); [m.lathe([(0.08, 0), (0.015, 0.02), (0.015, 0.3)], (u, 0, 0.742), "steel#a8905a@0.15", 6) for u in (-0.7, 0.7)]; [m.box((u - 0.18, -0.07, 1.04), (u + 0.18, 0.07, 1.12), "paint#2f6a4a@0!0.25") for u in (-0.7, 0.7)]; kit.light((x, 3.6, z + 1.3), "#ffe2ac", 200, 5, c); X.chairs([(x - 0.7, 2.6, math.pi), (x + 0.6, 2.6, math.pi), (x + 0.2, 4.6, 0)], k, seat=CLOTHS["green"])
    [X.line(-6.3 + 2.6 * i, 6.4, -6.3 + 2.6 * i, 11.8, k, c, 420, 7, light=i % 2 == 0) for i in range(5)]
    # The journal: four hundred theorems a year arrive by post, one is printed
    r = Room(X, k, 6.98, CN + 0.08, X1, Y1, CREAM); [X.boxes(13.4 - 1.3 * i, 12.55, k, 0, 10 + i) for i in range(4)]; X.boxes(13.75, 10.9, k, -Q, 15); X.desk(9.4, 7.0, k, 0, 1.8, 0.85, on=0, seed=4, top=WALNUT); m = X.table(11.6, 4.0, k, 3.0, 1.2, 0, OAK); X.papers(m, 0, 0, 0.742, 12, 2.6, 0.8, 7); X.chairs([(10.8, 2.9, math.pi), (12.4, 5.2, 0)], k); r.hang("big", "w", 6.6, "NO", 0.7, 1.5, RED); note(6.983, 8.6, k, "w", ("YES", "1 IN 400"), 0.4, 0.35); r.put("files", "e", 6.0, 0.3, 4); X.line(8.4, 5.4, 12.8, 5.4, k, c, 620, 9); X.shade(9.4, 7.0, k, c)
    [X.line(x - 1.4, -0.52, x + 1.4, -0.52, k, c, 520, 8, light=i % 2 == 0) for i, x in enumerate((-10.6, -5.2, 0.2, 5.6, 11.0))]; stripe(k, "s", CS + 0.08, ((-9.5, -4.0), (-2.4, 2.6), (4.2, 9.8), (11.4, 14.1)), (TEAL, MINT, CREAM)); r = Room(X, k, X0, CS + 0.08, X1, CN - 0.08); X.seat(-7.0, CS + 0.36, k, math.pi, 2.2); X.seat(7.0, CN - 0.36, k, 0, 2.2); X.pen(X.on(2.8, 0.4, k), lambda u, v, o: (2.8 + u, CN - 0.086 - o, z + v), "3.14159265358979323846264338327950", 0, 1.75, 0.3, INK, (0, -1, 0), 8.0); cork(r, "n", -4.6, 41)


# ---------------------------------------------------------------- Fourth floor: computing
def computing():
    k, c = 3, T(3); z = L[k]
    N.wall(k, (X0, CS), (X1, CS), [4.0, 10.6, 17.0, 25.0]); N.wall(k, (X0, CN), (X1, CN), [G(2.1), 9.0, 17.2, 24.6]); N.wall(k, (-9.6, CN), (-9.6, Y1)); N.wall(k, (0.25, CN), (0.25, Y1), [9.6]); N.wall(k, (6.9, CN), (6.9, Y1)); N.wall(k, (0.25, Y0), (0.25, CS)); stairhall(k)
    # The arcade that students wrote and built; the high score is from 1994
    r = Room(X, k, X0, Y0, 0.17, CS - 0.08, INK); m = X.on(-6, -8, k); m.face([(X0 + 0.02, Y0 + 0.02, z + 0.006), (0.15, Y0 + 0.02, z + 0.006), (0.15, CS - 0.1, z + 0.006), (X0 + 0.02, CS - 0.1, z + 0.006)], "carpet#33304a@0.4", (0, 0, 1))
    glow = ("paint#ff6ad0@0!1.2", "paint#5ad8ff@0!1.2", "paint#ffd84a@0!1.2", "paint#7dff8a@0!1.2")
    for i in range(12):
        x, y, t = (-11.9 + 1.5 * (i % 6), -9.3 if i < 6 else -7.5, 0 if i < 6 else math.pi); m = X.thing("game", x, y, 0.75, 0.85, 1.8, k, t, "woodDoor"); tone = (RED, BLUE, YELLOW, GREEN)[i % 4]
        for u in (-0.37, 0.33): m.face([(u + 0.02, -0.42, 0), (u + 0.02, 0.42, 0), (u + 0.02, 0.42, 1.8), (u + 0.02, -0.1, 1.8), (u + 0.02, -0.02, 1.35), (u + 0.02, -0.4, 1.0)], tone, (-1 if u < 0 else 1, 0, 0))
        m.quad((-0.35, -0.38, 0), (0.35, -0.38, 0), (0.35, -0.38, 0.98), (-0.35, -0.38, 0.98), DARK, (0, -1, 0)); m.quad((-0.35, -0.4, 1.0), (0.35, -0.4, 1.0), (0.35, -0.02, 1.08), (-0.35, -0.02, 1.08), GRAPH, (0, 0, 1)); m.quad((-0.28, -0.03, 1.12), (0.28, -0.03, 1.12), (0.28, 0.08, 1.52), (-0.28, 0.08, 1.52), DARK if i == 7 else glow[(i * 3) % 4], (0, -1, 0.2)); m.quad((-0.35, -0.1, 1.58), (0.35, -0.1, 1.58), (0.35, -0.1, 1.78), (-0.35, -0.1, 1.78), glow[(i + 1) % 4], (0, -1, 0)); m.quad((-0.35, 0.42, 0), (0.35, 0.42, 0), (0.35, 0.42, 1.8), (-0.35, 0.42, 1.8), DARK, (0, 1, 0)); m.quad((-0.35, -0.1, 1.8), (0.35, -0.1, 1.8), (0.35, 0.42, 1.8), (-0.35, 0.42, 1.8), DARK, (0, 0, 1))
        if i % 3 == 1: kit.light((x, y - 0.7 * math.cos(t), z + 1.4), ("#ff8ae0", "#7ae0ff", "#ffe07a", "#9dffa8")[i // 3], 120, 4, c)
    X.pen(X.on(-7, CS - 0.5, k), lambda u, v, o: (-6.6 + u, CS - 0.086 - o, z + v), "HIGH SCORE 999 999  ELENA 1994", 0, 2.3, 0.2, "paint#ffd84a@0!0.8", (0, -1, 0), 4.6); r.put("sofa", "e", -11.4, 0.43, "wine", 2.2); r.put("drinks", "e", -8.6, 0.4); X.table(-6.4, -13.7, k, 2.4, 0.8); X.line(-12, -4.2, -8, -4.2, k, c, 200, 6, "#c0b0ff"); X.round(-2.6, -4.6, k, 0.5, 3, seat=CLOTHS["blue"])
    # Compilers: five rows, one screen lit, and he sleeps under the table
    r = Room(X, k, 0.33, Y0, X1, CS - 0.08, MINT)
    for j in range(4):
        y = -12.6 + 2.35 * j
        for x in (4.2, 9.6): m = X.table(x, y, k, 4.2, 0.72, 0, "paint#d9d5c8@0.15"); [X.screen(m, -1.6 + 1.06 * i, 0.12, 0.74, 0, 0 if (x > 5, j, i) == (True, 2, 1) else None, 0.5) for i in range(4)]; X.chairs([(x - 1.6 + 1.06 * i, y - 0.74, math.pi) for i in range(4) if (i * 5 + j * 3 + int(x)) % 4], k, seat=CLOTHS["grey"])
    m = X.on(9.2, -7.9, k); m.box((8.2, -8.1, z), (10.0, -7.6, z + 0.14), CLOTHS["green"], "z-"); r.hang("board", "w", -8.0, 4.0, 1.35, 0.85, "tree", ("IT WORKS", "NOBODY KNOWS WHY", "DO NOT TOUCH LINE 40"), 2, False); r.put("copier", "w", -12.6, 0.36); r.lines(3, "x", c, 760, (0, 2), color="#eaf3ff"); X.plant(13.8, -2.7, k, 7, 1.4)
    # The robots' race: a maze on the floor, a stand of boxes for the public
    r = Room(X, k, -9.52, CN + 0.08, 0.17, Y1, SAND); random_ = random.Random(12); m = X.on(-5, 7.5, k); m.face([(-8.2, 4.8, z + 0.008), (-2.2, 4.8, z + 0.008), (-2.2, 10.8, z + 0.008), (-8.2, 10.8, z + 0.008)], "paint#2a2c2e@0.2", (0, 0, 1))
    for i in range(6):
        for j in range(6):
            x, y = -8.2 + i, 4.8 + j
            if random_.random() < 0.5: m.box((x, y - 0.03, z), (x + 1.0, y + 0.03, z + 0.22), WHITE, "z-")
            else: m.box((x - 0.03, y, z), (x + 0.03, y + 1.0, z + 0.22), WHITE, "z-")
    [(m.box((x - 0.14, y - 0.18, z + 0.04), (x + 0.14, y + 0.18, z + 0.18), t, "z-"), m.box((x - 0.05, y - 0.2, z + 0.18), (x + 0.05, y - 0.1, z + 0.26), DARK, "z-")) for x, y, t in ((-7.7, 5.3, RED), (-4.7, 7.3, YELLOW), (-2.7, 10.3, BLUE))]; [X.tier(-9.45, 3.4, -9.0, 11.8, k, 0.45, "e")]; r.put("counter", "e", 4.0, 0.33, 3.0, 0.65, 0.92, PINE); r.hang("big", "e", 7.2, "START HERE", 0.3, 2.2, RED); r.lines(2, "y", c, 640)
    # The cage: racks that hum, and the only door in the house that is locked for a reason
    r = Room(X, k, 0.33, CN + 0.08, 6.82, Y1, GRAPH.replace("paint", "plaster"))
    for j in range(3):
        for i in range(5): x, y = 1.9 + 0.95 * i, 4.6 + 3.0 * j; m = X.thing("rack", x, y, 0.75, 0.95, 2.05, k, 0, "metalSheet"); m.box((-0.37, -0.47, 0), (0.37, 0.47, 2.05), DARK, "z-"); [flat(m, -0.32, 0.32, 0.2 + 0.36 * q, 0.48 + 0.36 * q, -0.474, "paint#3a4046@0.1") for q in range(5)]; lamps(m, -0.3, 0.0, 0.25, 1.95, -0.478, 3, 5, i + 7 * j)
    [kit.light((3.8, 3.6 + 3.0 * j, z + 1.4), "#7ab8ff", 110, 4.5, c) for j in range(3)]; X.line(1.2, 12.2, 5.8, 12.2, k, c, 260, 6, "#cfe2ff")
    # Kitchen of the fourth floor, with a wall of cups that have equations on them
    r = Room(X, k, 6.98, CN + 0.08, X1, Y1, BRICKY); r.put("counter", "e", 6.0, 0.33, 3.0, 0.65, 0.92, "paint#d9d5c8@0.15", sink=True); X.sofa(8.0, 8.0, k, Q, "red", 2.4); X.sofa(10.4, 11.4, k, 0, "ochre", 2.4); X.armchair(12.0, 8.6, k, -Q, "green"); X.rug(10.0, 8.8, k, 3.0, 2.6); X.table(10.0, 8.8, k, 1.3, 0.7, 0, WALNUT, 0.4); X.round(11.0, 3.8, k, 0.6, 4, seat=CLOTHS["blue"]); X.shade(11.0, 3.8, k, c); X.lamp(7.6, 10.2, k, c); m = X.on(7.4, 4.5, k); [m.box((6.99, 3.1 + 0.4 * i, z + 1.3 + 0.35 * j), (7.12, 3.28 + 0.4 * i, z + 1.45 + 0.35 * j), (RED, BLUE, YELLOW, WHITE, GREEN)[(i * 2 + j) % 5], "x-") for i in range(6) for j in range(3)]; X.line(8.6, 6.4, 12.6, 6.4, k, c, 460, 8)
    [X.line(x - 1.4, -0.52, x + 1.4, -0.52, k, c, 520, 8, light=i % 2 == 1) for i, x in enumerate((-10.6, -5.2, 0.2, 5.6, 11.0))]; stripe(k, "s", CS + 0.08, ((-13.6, -10.6), (-9.0, -4.0), (-2.4, 2.4), (4.0, 10.4)), (PLUM, BRICKY, ORANGE)); X.lockers(6.6, CS + 0.31, k, math.pi, 9, "paint#6e4b5c@0.2"); X.seat(-6.6, CS + 0.36, k, math.pi, 2.2); r = Room(X, k, X0, CS + 0.08, X1, CN - 0.08); cork(r, "n", 6.0, 51, 2.2)


# ---------------------------------------------------------------- Fifth floor: professors
def professors():
    k, c = 4, T(4); z = L[k]
    N.wall(k, (X0, CS), (X1, CS), [3.6, 10.4, 17.2, 24.4]); N.wall(k, (X0, CN), (X1, CN), [G(2.1), 10.0, 20.6]); N.wall(k, (-9.6, CN), (-9.6, Y1)); N.wall(k, (0.25, CN), (0.25, Y1), [9.0]); [N.wall(k, (x, Y0), (x, CS)) for x in (-6.4, 0.25, 6.9)]; stairhall(k)
    # The card house: she has not left the room since the 9th, and it stands
    r = Room(X, k, X0, Y0, -6.48, CS - 0.08, PLUM); m = X.table(-10.0, -8.8, k, 2.6, 1.4, 0, WALNUT)
    for j in range(8):
        n = 9 - j; zz = 0.745 + 0.2 * j
        for i in range(n):
            u = (i - (n - 1) / 2) * 0.22
            for o in (-1, 1): [m.face([(u + o * 0.1, -0.08, zz), (u + o * 0.1, 0.08, zz), (u, 0.08, zz + 0.19), (u, -0.08, zz + 0.19)], (WHITE, RED)[(i + j) % 3 == 0], (o * v, 0, 0.3)) for v in (1, -1)]
            if i < n - 1: m.quad((u, -0.08, zz + 0.193), (u + 0.22, -0.08, zz + 0.193), (u + 0.22, 0.08, zz + 0.193), (u, 0.08, zz + 0.193), WHITE, (0, 0, 1))
    X.chair(-10.0, -10.0, k, math.pi, seat=CLOTHS["wine"]); X.bed(-13.2, -4.4, k, Q); r.put("books", "e", -9.4, 0.17, w=3.0); r.hang("big", "e", -4.8, "DO NOT BREATHE", 0.24, 1.5, "paint#e6e1d4@0.1", 3.4); X.shade(-10.0, -8.8, k, c, 0.35, 0.3); X.lamp(-7.1, -13.4, k, c); X.line(-12, -4, -8, -4, k, c, 260, 6)
    # He counts. Nobody dares to ask what
    r = Room(X, k, -6.32, Y0, 0.17, CS - 0.08, CREAM); m = X.on(-5.9, -8, k); rr = random.Random(5)
    for j in range(5):
        for i in range(15):
            y, v = -13.0 + 0.68 * i, z + 0.75 + 0.42 * j; [m.quad((-6.313, y + 0.09 * q, v), (-6.313, y + 0.09 * q + 0.018, v), (-6.313, y + 0.09 * q + 0.018 + rr.uniform(-0.01, 0.01), v + 0.28), (-6.313, y + 0.09 * q, v + 0.28), DARK, (1, 0, 0)) for q in range(4)]; m.quad((-6.312, y - 0.05, v + 0.05), (-6.312, y - 0.04, v + 0.03), (-6.312, y + 0.35, v + 0.22), (-6.312, y + 0.34, v + 0.24), DARK, (1, 0, 0))
    X.desk(-2.6, -9.6, k, -Q, 1.8, 0.85, seed=3, top=WALNUT, screen=False); X.armchair(-1.0, -12.6, k, -Q * 0.7, "grey"); r.put("files", "e", -6.0, 0.3, 5); X.shade(-2.6, -9.6, k, c); X.line(-4.6, -5.0, -1.6, -5.0, k, c, 420, 7); X.plant(-5.8, -2.7, k, 9, 0.8)
    # Slide rules, the longest one as long as a man
    r = Room(X, k, 0.33, Y0, 6.82, CS - 0.08, SAND); m, at, f, u = X.sheet(0.333, -8.2, k, "w", 4.6, 0.42, 1.5, "paint#efe6c8@0.05", OAK, 0.06); [m.quad(at(-2.2 + 4.4 * math.log10(1 + 0.25 * i), 0.0 + (0.0 if i % 4 else 0.0), 0.004), at(-2.185 + 4.4 * math.log10(1 + 0.25 * i), 0.0, 0.004), at(-2.185 + 4.4 * math.log10(1 + 0.25 * i), 0.24 if i % 4 == 0 else 0.13, 0.004), at(-2.2 + 4.4 * math.log10(1 + 0.25 * i), 0.24 if i % 4 == 0 else 0.13, 0.004), DARK, f) for i in range(37)]; m.box(*[tuple(map(fn, zip(at(0.55, -0.05, 0.0), at(0.95, 0.47, 0.03)))) for fn in (min, max)], "paint#9ab4b8@0.05")
    for i in range(3): m = X.counter(4.6, -12.2 + 2.6 * i, k, 0, 2.6, 0.7, 0.95, WALNUT, "paint#a9c0c4@0.05"); [m.box((-1.1 + 0.55 * j, -0.2, 0.95), (-0.7 + 0.55 * j, -0.12, 0.98), "paint#efe6c8@0.05", "z-") for j in range(4)]; [m.box((-1.0 + 0.8 * j, 0.0, 0.95), (-0.6 + 0.8 * j, 0.28, 1.15), GRAPH, "z-") for j in range(3) if i == 1]
    X.desk(4.4, -4.0, k, 0, 1.7, 0.8, seed=7, top=WALNUT, seat=CLOTHS["ochre"], screen=False); X.shade(4.4, -4.0, k, c); r.lines(1, "y", c, 560)
    # The one who gardens; the theorem about leaves is on the window sill
    r = Room(X, k, 6.98, Y0, X1, CS - 0.08, MOSS); [X.plant(7.5 + 1.25 * (i % 6), -13.6 + 0.9 * (i // 6) + 0.2 * (i % 2), k, i, 0.8 + 0.25 * (i % 4)) for i in range(9)]; X.island(10.4, -8.6, k, 0, 3.2, 4); X.desk(12.6, -5.0, k, 0, 1.7, 0.8, on=2, seed=2); r.hang("board", "w", -8.4, 3.2, 1.3, 0.9, "tree", ("1 1 2 3 5 8 13", "LEAVES CAN COUNT",), 5); X.shade(10.4, -8.6, k, c, 0.9, 0.3, "paint#b08ad0@0.15", 420, 7, "#e6c8ff"); X.line(8.4, -4.4, 11.6, -4.4, k, c, 360, 7)
    # Table tennis: the championship of the faculty has been undecided since 2011
    r = Room(X, k, -9.52, CN + 0.08, 0.17, Y1, TEAL); m = X.table(-4.7, 7.0, k, 2.74, 1.52, 0, "paint#2f6a4a@0.15", 0.76); m.box((-0.01, -0.8, 0.76), (0.01, 0.8, 0.91), WHITE, "z-"); [m.quad((-1.37, v, 0.763), (1.37, v, 0.763), (1.37, v + 0.02, 0.763), (-1.37, v + 0.02, 0.763), WHITE, (0, 0, 1)) for v in (-0.76, -0.01, 0.74)]; r.hang("board", "e", 4.4, 3.4, 1.3, 0.9, None, ("ALGEBRA 6 104", "GEOMETRY 6 104", "NEXT POINT WINS"), 3); r.put("seat", "w", 7.0, 0.27, 2.6); r.put("counter", "n", -6.4, 0.33, 2.6, 0.65, 0.9, WALNUT); X.round(-2.0, 11.2, k, 0.5, 3); X.sofa(-8.9, 11.0, k, Q, "wine"); X.line(-6.6, 7.0, -2.8, 7.0, k, c, 900, 9); X.line(-6.6, 3.0, -2.8, 3.0, k, c, 460, 7, light=False)
    # Exams since 1903. Question 4 has never changed
    r = Room(X, k, 0.33, CN + 0.08, X1, Y1, BROWN); [X.books(3.0 + 2.0 * i, 8.8, k, Q, 5.4, 2.4, 0.32, GREY, "boxes", True) for i in range(5)]; m = X.table(4.2, 3.6, k, 3.0, 1.1, 0, OAK); X.papers(m, 0, 0, 0.742, 12, 2.6, 0.8, 9); X.chairs([(3.4, 2.6, math.pi), (5.0, 4.6, 0)], k); r.hang("board", "w", 6.0, 2.8, 1.2, 1.0, None, ("QUESTION 4.", "A TRAIN LEAVES AUSTIN", "WHY"), 1); X.shade(4.2, 3.6, k, c, 1.0, 0.3); [X.line(4.0 + 4.0 * i, 6.4, 4.0 + 4.0 * i, 11.6, k, c, 420, 7) for i in range(3)]; X.armchair(12.6, 3.0, k, -Q, "brown"); X.lamp(13.6, 4.2, k, c)
    [X.line(x - 1.4, -0.52, x + 1.4, -0.52, k, c, 520, 8, light=i % 2 == 0) for i, x in enumerate((-10.6, -5.2, 0.2, 5.6, 11.0))]; stripe(k, "s", CS + 0.08, ((-9.4, -4.2), (-2.6, 2.6), (4.2, 9.8), (11.4, 14.1)), (MOSS, SAND, CREAM)); r = Room(X, k, X0, CS + 0.08, X1, CN - 0.08); [X.picture(x, CN - 0.084, k, "n", d, 0.8, 1.1, 1.1) for x, d in ((-7.6, "face"), (-6.4, "circle"), (1.6, "face"), (2.8, "pythagoras"), (4.0, "tree"))]; X.seat(-5.6, CS + 0.36, k, math.pi, 2.2); X.books(9.8, CN - 0.26, k, 0, 2.2, 1.1)


def more():
    """Second helping: floors that differ from room to room, and whatever gathers in a room that somebody has used for thirty years."""
    W, P_, C1, C2, C3, LINO = "planks#8a6844@0.15", "planks#a88a62@0.15", "carpet#5a4a40@0.35", "carpet#4c5a50@0.35", "carpet#46506a@0.35", "tileFloor#a99f8a@0.2"; R_ = lambda k, *b: Room(X, k, *b); SW, SM, SE_ = (X0, Y0, -6.48, CS - 0.08), (-6.32, Y0, 0.17, CS - 0.08), (6.98, Y0, X1, CS - 0.08); SC = (0.33, Y0, 6.82, CS - 0.08)
    for k, b, mat, g_ in ((0, SE_, W, 0), (0, SW, C3, 0.4), (0, (1.93, -6.92, 6.82, CS - 0.08), P_, 0), (0, (-6.32, Y0, -1.38, CS - 0.08), LINO, 0), (0, (9.68, CN + 0.08, X1, 5.82), C1, 0), (1, SE_, C1, 0), (1, (-6.32, Y0, 6.82, CS - 0.08), "tileFloor#8f9694@0.2", 0), (2, SW, P_, 0), (2, SM, C2, 0.5), (2, SC, C1, 0), (2, SE_, W, 0), (2, (-9.52, CN + 0.08, 6.82, Y1), C2, 0), (2, (6.98, CN + 0.08, X1, Y1), LINO, 0), (3, (6.98, CN + 0.08, X1, Y1), P_, 0), (3, (0.33, Y0, X1, CS - 0.08), "tileFloor#9aa3a0@0.2", 0), (4, SW, W, 0), (4, SM, C1, 0), (4, SC, P_, 0), (4, SE_, LINO, 0), (4, (-9.52, CN + 0.08, 0.17, Y1), W, 0), (4, (0.33, CN + 0.08, X1, Y1), LINO, 0)): R_(k, *b).floor(mat, g_)
    # Second floor
    r = R_(1, *SE_); X.boxes(8.0, -4.0, 1, Q, 41); X.boxes(13.7, -3.4, 1, -Q, 42); X.round(8.8, -6.2, 1, 0.45, 2, seat=CLOTHS["ochre"]); r.hang("board", "w", -10.6, 2.6, 1.2, 0.95, None, ("DAY 80", "STILL NOBODY ASKED", "SOUP IS OUT"), 4); X.plant(7.5, -13.7, 1, 5, 1.4)
    X.table(-3.6, -8.8, 1, 0.1, 0.1) if False else None
    r = R_(1, -6.32, Y0, 6.82, CS - 0.08); m = X.table(3.6, -9.0, 1, 2.6, 1.0, 0, PINE); [m.box((-1.0 + 0.5 * i, -0.2, 0.74), (-0.75 + 0.5 * i, 0.1, 0.9), (YELLOW, GREY, RED, GREY)[i], "z-") for i in range(4)]; X.chairs([(3.0, -10.0, math.pi), (4.4, -8.1, 0)], 1); r.put("lockers", "e", -12.6, 0.21, 6, "paint#4f7a7c@0.2")
    r = R_(1, 0.33, CN + 0.08, X1, Y1); [X.boxes(13.7, 3.0 + 1.35 * i, 1, -Q, 50 + i) for i in range(4)]; sheeted(12.2, 12.2, 1, 2.4, 1.0, 1.7); sheeted(4.4, 2.0, 1, 2.0, 0.9, 0.8)
    # Third
    r = R_(2, *SW); m = X.table(-12.4, -4.2, 2, 1.8, 0.9, 0.3, PINE); [solidface(m, (-0.6 + 0.4 * i, 0.05 * (-1) ** i, 0.9), 0.16, ("four", "eight", "twenty", "eight")[i], (RED, YELLOW, BLUE, WHITE)[i], i) for i in range(4)]; X.rug(-10.2, -8.6, 2, 5.0, 4.4, "carpet#4a5a6a@0.3"); X.armchair(-7.4, -13.4, 2, -0.5, "ochre"); X.lamp(-8.4, -13.6, 2, T(2)); X.boxes(-13.2, -13.6, 2, 0, 61)
    r = R_(2, *SM); X.armchair(-0.7, -4.0, 2, -Q, "green"); m = X.on(-3, -4, 2); z = L[2]; [m.beam((-4.2 + 0.5 * i, -7.8 + 0.3 * math.sin(i), z + 0.03), (-3.7 + 0.5 * i, -7.8 + 0.3 * math.sin(i + 1), z + 0.03), 0.05, 0.05, RED, caps=False) for i in range(7)]
    r = R_(2, *SC); X.armchair(1.0, -13.4, 2, Q * 0.7, "wine"); X.desk(5.4, -13.2, 2, math.pi, 1.6, 0.75, on=2, seed=21); X.plant(6.4, -2.7, 2, 17, 1.3)
    r = R_(2, *SE_); X.books(13.95, -10.4, 2, -Q, 2.0, 1.05); m = X.counter(8.2, -13.7, 2, math.pi, 2.4, 0.6, 0.9, WALNUT); m.lathe([(0.1, 0), (0.11, 0.2), (0.05, 0.26)], (0.4, 0, 0.9), "steel#9a9c9c@0.1", 8); [m.lathe([(0.035, 0), (0.04, 0.09)], (-0.2 - 0.14 * i, 0.05, 0.9), (RED, WHITE, BLUE, YELLOW)[i], 6) for i in range(4)]; X.plant(13.8, -2.6, 2, 13, 1.4)
    r = R_(2, 6.98, CN + 0.08, X1, Y1); X.desk(9.4, 9.8, 2, 0, 1.8, 0.85, seed=14, top=WALNUT, screen=False); r.put("books", "w", 4.2, 0.17, w=2.4); X.rug(11.6, 4.0, 2, 4.2, 2.8); X.armchair(13.6, 2.0, 2, -Q, "brown"); X.boxes(10.4, 11.55, 2, 0.4, 16)
    m = X.thing("steps", 4.2, 6.0, 0.5, 0.5, 1.5, 2, 0.4); [m.box((-0.22, -0.2 + 0.1 * i, 0.28 + 0.3 * i), (0.22, 0.0 + 0.1 * i, 0.32 + 0.3 * i), PINE) for i in range(4)]; [m.beam((u, -0.24, 0), (u, 0.16, 1.4), 0.03, 0.05, PINE, caps=False) for u in (-0.22, 0.22)]
    # Fourth
    r = R_(3, X0, Y0, 0.17, CS - 0.08); m = X.thing("bench", -9.6, -12.6, 2.4, 1.0, 0.9, 3, 0, "woodDoor"); m.box((-1.2, -0.5, 0.82), (1.2, 0.5, 0.9), PINE); [m.box((u - 0.05, -0.45, 0), (u + 0.05, 0.45, 0.82), GRAPH, "z- z+") for u in (-1.0, 1.0)]; m.box((-0.7, -0.3, 0.9), (0.0, 0.2, 1.3), DARK, "z-"); [m.beam((0.2 + 0.1 * i, -0.3, 0.92), (0.4 + 0.1 * i, 0.3, 0.92), 0.02, 0.02, (RED, YELLOW, BLUE, GREEN)[i], caps=False) for i in range(4)]; X.armchair(-1.0, -13.4, 3, -Q * 0.6, "blue"); X.rug(-2.6, -4.6, 3, 3.0, 3.0, "carpet#6a3a5a@0.3"); r.hang("picture", "n", -11.6, "face", 1.0, 1.0, 1.1, True); X.shade(-9.6, -12.6, 3, T(3)); [X.chair(-13.0, -12.6 + 1.0 * i, 3, Q) for i in range(3)]
    r = R_(3, -9.52, CN + 0.08, 0.17, Y1); m = X.table(-6.4, 12.4, 3, 3.4, 0.8, 0, PINE); [(m.box((-1.4 + 0.7 * i, -0.15, 0.78), (-1.1 + 0.7 * i, 0.2, 0.92), (GREEN, WHITE, RED, GREY, YELLOW)[i], "z-")) for i in range(5)]; X.chairs([(-7.2, 11.6, math.pi), (-5.6, 11.6, math.pi)], 3); X.boxes(-1.0, 12.5, 3, 0, 71)
    r = R_(3, 6.98, CN + 0.08, X1, Y1); X.rug(11.0, 3.8, 3, 2.8, 2.8, "carpet#4a5a6a@0.3"); X.plant(13.8, 12.6, 3, 9, 1.5); X.plant(7.5, 12.6, 3, 10, 1.2)
    # Fifth
    r = R_(4, *SW); X.round(-12.4, -12.4, 4, 0.5, 2); m = X.on(-9, -6, 4); rr = random.Random(9); [m.face([(x, y, L[4] + 0.012), (x + 0.16, y + 0.04, L[4] + 0.012), (x + 0.1, y + 0.24, L[4] + 0.012), (x - 0.06, y + 0.2, L[4] + 0.012)], (WHITE, RED)[i % 3 == 0], (0, 0, 1)) for i in range(22) for x, y in ((rr.uniform(-12.0, -8.2), rr.uniform(-7.6, -5.0)),)]
    r = R_(4, *SM); X.rug(-2.8, -9.6, 4, 3.0, 3.2); [X.boxes(-5.4 + 1.4 * i, -13.6, 4, 0, 83 + i) for i in range(2)]; X.round(-3.6, -5.4, 4, 0.5, 2, seat=CLOTHS["grey"]); r.put("books", "e", -3.4, 0.17, w=2.0)
    r = R_(4, *SC); X.armchair(1.1, -3.2, 4, Q * 0.7, "ochre"); r.put("books", "e", -8.4, 0.17, w=3.0); X.lamp(1.0, -4.3, 4, T(4)); X.rug(3.4, -4.6, 4, 3.0, 2.2)
    r = R_(4, *SE_); r.put("books", "w", -4.6, 0.17, w=2.0); X.counter(13.9, -9.0, 4, -Q, 3.0, 0.6, 0.85, PINE, "paint#d9d5c8@0.15", True); m = X.table(8.6, -11.0, 4, 1.8, 0.8, 0, PINE); [m.lathe([(0.07, 0), (0.09, 0.14)], (-0.7 + 0.28 * i, 0, 0.742), "paint#8a4f38@0.25", 6) for i in range(6)]; [X.bush(m, -0.7 + 0.28 * i, 0, 0.88, 0.22 + 0.05 * (i % 3), i, 4) for i in range(6)]
    r = R_(4, -9.52, CN + 0.08, 0.17, Y1); X.rug(-4.7, 7.0, 4, 6.0, 4.0, "carpet#6a3a34@0.3", "carpet#6a3a34@0.3"); [X.chair(-9.0, 2.6 + 0.8 * i, 4, Q, seat=CLOTHS["ochre"]) for i in range(3)]; m = X.thing("cup", -0.35, 7.6, 0.5, 0.5, 1.0, 4); m.box((-0.22, -0.22, 0), (0.22, 0.22, 1.0), WALNUT, "z-"); m.lathe([(0.12, 1.0), (0.04, 1.06), (0.04, 1.2), (0.16, 1.5), (0.14, 1.5)], (0, 0, 0), "steel#c9a95c@0.12", 9)


for storey in (ground, closed, pure, computing, professors, more): storey()
lighten(X, (1, 2, 3, 4))
kit.place("Math, ground floor", "Machine room", (0.5, 3.0, L[0]), "behind glass; the consoles are at (-1.6, 5.2) in the building's axes"); kit.place("Math, ground floor", "The proof", (12.4, -4.4, L[0]), "it stops beside the door"); kit.place("Math, ground floor", "Entrance hall", (0.25, -8.0, L[0]), "from the south door"); kit.place("Math, ground floor", "Night shift", (11.0, 1.9, L[0]), "bed, sink"); kit.place("Math, ground floor", "Stair hall", (-11.7, 2.4, L[0]), "the stairs are out since October")
if STAIRS:
    for k_, n_ in ((1, "Second floor, closed"), (2, "Third floor, pure mathematics"), (3, "Fourth floor, computing"), (4, "Fifth floor, professors")): kit.place("Math, upper floors", n_, (3.0, -0.5, L[k_]), "corridor")
wrong_ = X.check(); print(f"  {len(wrong_)} things stand wrong"); [print("   ", w) for w in wrong_]
