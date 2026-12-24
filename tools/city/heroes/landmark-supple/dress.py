# Which room is what, and what stands in it. Runs inside model.py after fit.py. The tables below are the building's plan:
# every room gets a trade, every wall is filled between its doors and windows, and the middle keeps its lanes free.
R9 = math.pi / 2
HOLES = {k: [] for k in range(4)}  # doors and windows, by floor: x, y, half width, is it a door
for p in kit.panels:
    o = p.props.get("opening")
    if not o or p.kind not in ("wall", "partition"): continue
    lo = p.center[2] + o[1]; k = max((i for i in range(4) if L[i] - 0.1 <= lo), default=0); c = (o[0] + o[2]) / 2
    if lo - L[k] < 3: HOLES[k].append((p.center[0] + c * math.cos(p.yaw), p.center[1] + c * math.sin(p.yaw), (o[2] - o[0]) / 2, lo - L[k] < 0.12))
for x, y, w, k in ((-6.4, -3.6, 1, 1), (-6.4, -6.1, 1, 1), (-6.4, -8.6, 1, 1), (22.2, -35.05, 1.2, 0), (15.3, -38.25, 1.8, 0)): HOLES[k].append((x, y, w, True))
POSTS = {k: [(p.center[0], p.center[1], 0.21 * (1.42 if ".w" in p.name else 1)) for p in kit.panels if p.kind == "column" and p.name.startswith(f"col{k}.")] for k in range(4)}
TAKEN = {k: [] for k in range(4)}


def rect(F, u0, v0, u1, v1): return [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)]
def far_from(ring, x, y):
    """How far a point is from a rectangle; 0 inside."""
    if within(ring, x, y): return 0.0
    best = 9e9
    for a, z in zip(ring, ring[1:] + ring[:1]): l = math.dist(a, z) ** 2 or 1; t = max(0, min(1, ((x - a[0]) * (z[0] - a[0]) + (y - a[1]) * (z[1] - a[1])) / l)); best = min(best, math.hypot(x - a[0] - t * (z[0] - a[0]), y - a[1] - t * (z[1] - a[1])))
    return best
def apart(p, q, gap):
    """Two convex rings with at least about `gap` between them."""
    for ring in (p, q):
        for a, z in zip(ring, ring[1:] + ring[:1]):
            l = math.dist(a, z) or 1; n = ((z[1] - a[1]) / l, -(z[0] - a[0]) / l); P1, Q1 = [n[0] * v[0] + n[1] * v[1] for v in p], [n[0] * v[0] + n[1] * v[1] for v in q]
            if min(P1) > max(Q1) + gap or min(Q1) > max(P1) + gap: return True
    return False
def free(ring, k, door_=1.3, poly=None, gap=0.02):
    if poly and not all(within(poly, *q) for q in ring): return False
    return all(far_from(ring, x, y) > door_ + max(0, w - 0.6) for x, y, w, d in HOLES[k] if d) and all(far_from(ring, x, y) > r + 0.03 for x, y, r in POSTS[k]) and all(apart(ring, q, gap) for q in TAKEN[k])
def take(ring, k): TAKEN[k].append(ring)


# Things for a wall: width, depth (0: flat), what draws it.
ITEMS = {
    "counter": (2.4, 0.66, lambda G, k: counter(G, k)), "sink": (2.2, 0.66, lambda G, k: counter(G, k, 2.2, sink=True)), "short": (1.5, 0.66, lambda G, k: counter(G, k, 1.5)), "hood": (1.8, 0.86, lambda G, k: hood(G, k)), "fridge": (0.8, 0.8, lambda G, k: fridge(G, k)), "freezer": (0.95, 0.8, lambda G, k: fridge(G, k, 0.95, True)),
    "doors": (1.0, 0.55, lambda G, k: cupboard(G, k)), "drawers": (1.1, 0.55, lambda G, k: cupboard(G, k, 1.1, 1.6, "drawers")), "tall": (1.1, 0.55, lambda G, k: cupboard(G, k, 1.1, 2.3, "drawers")), "books": (1.3, 0.55, lambda G, k: cupboard(G, k, 1.3, 2.1, "books")), "low": (1.3, 0.55, lambda G, k: cupboard(G, k, 1.3, 1.1, "books")),
    **{n: (1.9, 0.66, lambda G, k, n=n: rack(G, k, 1.9, n)) for n in ("cartons", "jars", "cages", "tanks", "plants", "bones", "glass", "boots")},
    **{f"case {n}": (w, 0.55, lambda G, k, n=n, w=w: case(G, k, w, n)) for n, w in (("jars", 1.7), ("birds", 1.9), ("bones", 1.8), ("fish", 1.9), ("cones", 1.5), ("wings", 1.5), ("beast", 1.8), ("tall", 1.0))},
    "lockers": (1.6, 0.52, lambda G, k: lockers(G, k)), "settle": (1.8, 0.55, lambda G, k: settle(G, k)), "snake": (1.4, 0.62, lambda G, k: terrarium(G, k, 1.4, 0)), "frogs": (1.4, 0.62, lambda G, k: terrarium(G, k, 1.4, 1)), "couch": (1.9, 0.95, lambda G, k: couch(G, k)), "pot": (0.6, 0.65, lambda G, k: pot(G, k)),
    "cork": (1.6, 0, lambda G, k: cork(G, k)), "cork2": (2.4, 0, lambda G, k: cork(G, k, 2.4)), "chart": (1.0, 0, lambda G, k: chart(G, k, next(CHARTS))), "charts": (2.2, 0, lambda G, k: [chart(G_(G, o * 0.55, 0), k, next(CHARTS)) for o in (-1, 1)]), "frames": (1.6, 0, lambda G, k: frames(G, k)), "board": (3.0, 0, lambda G, k: board(G, k)), "board2": (4.6, 0, lambda G, k: board(G, k, 4.6)),
    "red": (0.4, 0, lambda G, k: extinguisher(G, k)), "bins": (1.0, 0.45, lambda G, k: bins(G, k)), "wash": (0.7, 0.5, lambda G, k: eyewash(G, k)), "coats": (1.3, 0.2, lambda G, k: coats(G, k)), "deer": (0.9, 0, lambda G, k: shield(loose(G, k), 0, 2.15, 0.62, 3)),
}
from itertools import count  # noqa: E402
CHARTS = (i * 3 % 7 for i in count())


BACK = {k: [rect(lab.Frame(p.center[0], p.center[1], p.yaw), -p.props["size"][0] / 2, -0.4, p.props["size"][0] / 2, 0.4) for p in kit.panels if p.kind in ("wall", "partition") and p.center[2] - p.props["size"][1] / 2 < L[k] + 1.2 and p.center[2] + p.props["size"][1] / 2 > L[k] + 2.3] for k in range(4)}
def spans(G, long_, k, z_door=0.3):
    """The free stretches of a wall that starts at G and runs along its u."""
    cut = [(0.0, 0.06), (long_ - 0.06, long_)]; n = int(long_ / 0.2)
    cut += [(i * 0.2 - 0.12, i * 0.2 + 0.12) for i in range(1, n) if not any(within(q, *G(i * 0.2, -0.08)) for q in BACK[k])]  # no wall behind: the open side of the lobby
    for x, y, w, d in HOLES[k]:
        r = (x - G.x, y - G.y); u, v = r[0] * G.c + r[1] * G.s, -r[0] * G.s + r[1] * G.c
        if abs(v) < 0.75: cut.append((u - w - (z_door if d else 0.12), u + w + (z_door if d else 0.12)))
        elif d and 0 < v < 1.6: cut.append((u - w - 0.1, u + w + 0.1)) if v < 1.0 else None
    for x, y, q in POSTS[k]:
        r = (x - G.x, y - G.y); u, v = r[0] * G.c + r[1] * G.s, -r[0] * G.s + r[1] * G.c
        if -0.3 < v < 0.9: cut.append((u - q - 0.05, u + q + 0.05))
    out, s0 = [], 0.0
    for a, e_ in sorted(q for q in cut if q[1] > 0 and q[0] < long_):
        if a - s0 > 0.4: out.append((s0, a))
        s0 = max(s0, e_)
    return out
def fill(runs, k, names, poly=None):
    """Hangs or stands every named thing once, each where there is most room for it, evenly spaced; the rest of the wall stays quiet."""
    slots = [[G, a, e_, []] for G, long_ in runs for a, e_ in spans(G, long_, k)]; room = lambda q: q[2] - q[1] - sum(ITEMS[n][0] + 0.2 for n in q[3])
    for n in names:
        fit = [q for q in slots if room(q) > ITEMS[n][0] + 0.12]
        if fit: max(fit, key=lambda q: room(q) / (1 + 0.6 * len(q[3])))[3].append(n)
    for G, a, e_, row in slots:
        gap = (e_ - a - sum(ITEMS[n][0] for n in row)) / (len(row) + 1); u = a
        for n in row:
            w, d, draw = ITEMS[n]; u += gap
            for shift in (0, *(o * v * gap for v in (0.35, 0.7, 0.95) for o in (-1, 1))) if d else (0,):
                if d and not free(rect(G, u + shift, 0.03, u + shift + w, d), k, 0.62, poly): continue
                draw(G_(G, u + shift + w / 2, 0.055 if d else 0.0), k)
                if d: take(rect(G, u + shift, 0.03, u + shift + w, d), k)
                break
            u += w
def wall(G, long_, k, names, poly=None): fill([(G, long_)], k, names, poly)
SIDES = {"s": lambda F, u0, v0, u1, v1: (G_(F, u0, v0), u1 - u0), "e": lambda F, u0, v0, u1, v1: (G_(F, u1, v0, R9), v1 - v0), "n": lambda F, u0, v0, u1, v1: (G_(F, u1, v1, 2 * R9), u1 - u0), "w": lambda F, u0, v0, u1, v1: (G_(F, u0, v1, -R9), v1 - v0)}
def side(F, box, which): return SIDES[which](F, *box)
def walls(F, box, k, names, poly=None, only="senw"):
    """`names` for all sides together, or a dict by side: s is low v, e high u, n high v, w low u."""
    if isinstance(names, dict):
        for q in only.replace("*", ""):
            if q in names: fill([side(F, box, q)], k, names[q], poly)
        if "*" in names: fill([side(F, box, q) for q in only if q not in names], k, names["*"], poly)
    else: fill([side(F, box, q) for q in only], k, names, poly)
def lights(F, box, k, n=2, along=True, circuit=None, candela=1500, hang=0.0, color=None):
    u0, v0, u1, v1 = box; top = LV[k + 1] - 0.3; G, l, d = (F, u1 - u0, v1 - v0) if along else (None, v1 - v0, u1 - u0)
    G = lab.Frame(*F(u0, v0), F.angle) if along else lab.Frame(*F(u1, v0), F.angle + R9)
    for i in range(n): strip(kit, b, G, min(0.9, l * 0.15), l - min(0.9, l * 0.15), d * (i + 0.5) / n, top, circuit or f"level{k + 1}", candela, max(7, min(11, l)), hang=hang)
def islands(F, box, k, top="scopes", along=True, d=1.3, lane=1.45, edge=1.75, long_=3.0, poly=None, cross_=1.3, **more):
    """Rows of benches with a lane between them, leaving out whatever stands in the way of a door."""
    u0, v0, u1, v1 = box; G, w, h_ = (lab.Frame(*F(u0, v0), F.angle), u1 - u0, v1 - v0) if along else (lab.Frame(*F(u1, v0), F.angle + R9), v1 - v0, u1 - u0); n = max(1, int((h_ - 2 * edge + lane) / (d + lane))); c = max(1, int((w - 2 * edge + cross_) / (long_ * 0.72 + cross_))); wide = (w - 2 * edge - (c - 1) * cross_) / c
    slack = h_ - 2 * edge - d; best = []
    for rows_ in sorted({n, max(1, n - 1)}):
        for dv in (0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2):  # the column in the middle of a room decides which layout holds most
            if rows_ > 1 and dv or abs(dv) > slack / 2 + 0.25: continue
            got = []
            for r in range(rows_):
                for i in range(c):
                    v = h_ / 2 + dv + (r - (rows_ - 1) / 2) * (slack / max(1, rows_ - 1) if rows_ > 1 else 0); a, e_ = edge + i * (wide + cross_), edge + i * (wide + cross_) + wide
                    for cut in (0, 0.5, 1.0, 1.4, 1.8, 2.2, 2.6):  # shorter, if a door or a column is in the way
                        ends = [(x0, x1) for x0, x1 in ((a, e_ - cut), (a + cut, e_)) if x1 - x0 > 1.5 and free(rect(G, x0, v - d / 2, x1, v + d / 2), k, 1.15, poly, 0.7)]
                        if ends: got.append((*ends[0], v)); break
            if sum(x1 - x0 for x0, x1, v in got) > sum(x1 - x0 for x0, x1, v in best) + 0.6: best = got
    if not best: print("no bench in", k + 1, [round(q, 1) for q in box])
    for x0, x1, v in best: take(rect(G, x0, v - d / 2, x1, v + d / 2), k); island(G_(G, (x0 + x1) / 2, v), k, x1 - x0, top, d, **more)
def seats(F, box, k, face="s", rows=5, poly=None, wide=None):
    """Long tables in rows with grey chairs, all facing one wall."""
    G, w = side(F, box, face); deep = box[3] - box[1] if face in "sn" else box[2] - box[0]; n = max(1, round((w - 2.4) / 1.75))
    for r in range(rows):
        v = 2.7 + r * 1.75
        if v > deep - 1.2: break
        for i in range(n):
            t = (w - 2.4) / n; u = 1.2 + t * (i + 0.5) + (0.35 if i >= n / 2 else -0.35); ring = rect(G, u - t / 2 + 0.05, v - 0.35, u + t / 2 - 0.05, v + 0.9)
            if not free(ring, k, 1.05, poly): continue
            m = b.on(*G(u, v), L[k]); tables(G, m, u, v, L[k], t - 0.06); take(ring, k)
            for e_ in (-1, 1):
                if rnd.random() < 0.88: chair(G, m, u + e_ * t / 4, v + 0.52 + (0.25 if rnd.random() < 0.12 else 0), L[k], 0 if rnd.random() < 0.85 else rnd.uniform(-0.7, 0.7))
            if rnd.random() < 0.3: q = In(m, G, L[k]); papers(q, u + rnd.uniform(-0.4, 0.4), v, 0.74)
    ring = rect(G, w / 2 - 0.8, 0.75, w / 2 + 0.8, 1.4)
    if free(ring, k, 1.1, poly): take(ring, k); m = solid(G_(G, w / 2, 1.07), "lectern desk", 1.5, 0.6, 0.98, k); m.box((-0.75, -0.3, 0), (0.75, 0.3, 0.94), BODY[k], "z- z+"); m.box((-0.78, -0.33, 0.94), (0.78, 0.33, 0.98), OAK); monitor(lab.Frame(), m, 0.35, -0.1, 0.98, math.pi); papers(m, -0.3, 0, 0.98)
def desks_(F, spots, k, poly=None):
    for u, v, t in spots:
        G = G_(F, u, v, t); ring = rect(G, -0.8, -1.2, 0.8, 0.4)
        if free(ring, k, 0.95, poly): take(ring, k); desk(G, k)
def rounds(F, spots, k, r=0.6, n=4):
    for u, v in spots:
        ring = rect(F, u - r - 0.3, v - r - 0.3, u + r + 0.3, v + r + 0.3)
        if free(ring, k, 0.8): take(ring, k); roundtable(G_(F, u, v), k, r, n)


for k in range(4):  # nothing stands at the foot or head of a stair, nor on the narrow sides of the gallery
    take(rect(W, 32.3, -14.2, 35.9, -12.4), k); take(rect(E, 1.6, -15.5, 3.3, -10.7), k); take(rect(E, 13.6, -33.3, 16.3, -29.9), k)
    if k == 2: take(rect(E, -6.6, -10.3, -1.0, -8.9), k); take(rect(E, -6.6, -3.1, -1.0, -1.75), k)

# ---- The plan. Boxes are the clear insides of the rooms, wall face to wall face.
CA, CB, CC, CD = (1.59, -32.41, 10.61, -24.59), (1.59, -24.41, 10.61, -15.69), (1.59, -7.91, 10.61, -0.09), (1.59, 0.09, 10.61, 7.7)
CDP = [(1.59, 0.09), (10.61, 0.09), (10.61, 9.2), (1.59, 7.7)]
SA, SB, SC, SD = (13.59, -29.71, 21.7, -19.85), (13.59, -19.67, 21.7, -10.66), (13.59, -10.48, 21.7, -1.48), (13.59, -1.3, 21.7, 10.3)
WEST_ = (0.24, -40.9, 14.84, -35.01); GA, GB = (-9.42, -34.42, -1.39, -22.18), (-9.42, -22.0, -1.39, -13.59)
WA, WB, WC = (0.6, -14.11, 9.91, -6.69), (10.09, -14.11, 19.41, -6.69), (19.59, -14.11, 28.31, -6.69); WAP = [W(-0.6, -14.0), W(9.91, -14.11), W(9.91, -6.69), W(4.7, -6.69)]
PA, PB, PC = (-2.0, -24.0, 6.57, -17.09), (6.75, -24.0, 15.53, -17.09), (15.71, -24.0, 28.31, -17.09)
CR2, CR3, ER = (13.62, -3.91, 21.61, 3.36), (21.79, -3.91, 29.41, 3.36), (29.59, -3.91, 35.6, -0.05)

# A teaching laboratory: benches, hoods, sinks and bottles round the walls, charts between them.
def teaching(F, box, k, top="scopes", along=True, poly=None, extra=("chart",), **more):
    islands(F, box, k, top, along, poly=poly, **more); walls(F, box, k, ["counter", "hood", *extra, "wash", "sink", "doors"], poly); lights(F, box, k, 2, along)
def office(F, box, k, spots, poly=None, names=("books", "frames", "drawers", "coats", "low", "pot")): desks_(F, spots, k, poly); walls(F, box, k, list(names), poly); lights(F, box, k, 1 if min(box[2] - box[0], box[3] - box[1]) < 5 else 2, box[2] - box[0] >= box[3] - box[1])
def lecture(F, box, k, face="s", rows=5, poly=None, extra=("chart", "frames", "low")): seats(F, box, k, face, rows, poly); walls(F, box, k, {face: ["board2", "red"], "*": list(extra)}, poly); lights(F, box, k, 2, face in "ew")
def store(F, box, k, load, along=True, poly=None, lane=1.35, edge=1.75, most=2):
    """Shelves in the middle, back to back, and round the walls."""
    u0, v0, u1, v1 = box; G, w, h_ = (lab.Frame(*F(u0, v0), F.angle), u1 - u0, v1 - v0) if along else (lab.Frame(*F(u1, v0), F.angle + R9), v1 - v0, u1 - u0); n = max(1, int((h_ - 2 * edge + lane) / (1.24 + lane))); c = max(1, int((w - 2 * edge + 0.05) / 1.95))
    best = []
    for dv in (0, 0.45, -0.45, 0.9, -0.9):  # the column in the middle of the room decides which layout holds most
        for du in (0, 0.5, -0.5, 1.0, -1.0):
            spots = []
            for r in range(n):
                for i in range(c):
                    u, v = w / 2 + (i - (c - 1) / 2) * 1.95 + du, h_ / 2 + (r - (n - 1) / 2) * (1.24 + lane) + dv; ring = rect(G, u - 0.95, v - 0.6, u + 0.95, v + 0.6)
                    if edge - 0.3 <= v - 0.6 and v + 0.6 <= h_ - edge + 0.3 and 1.1 <= u - 0.95 and u + 0.95 <= w - 1.1 and free(ring, k, 1.2, poly, 0.0): spots.append((r, i, u, v, ring))
            if len(spots) > len(best): best = spots
    for r, i, u, v, ring in best[:most]: take(ring, k); [rack(G_(G, u, v, 0 if o > 0 else math.pi), k, 1.9, load[(r * 2 + i + (o > 0)) % len(load)]) for o in (-1, 1)]
def toilets(k):
    """Behind the bend: three stalls, basins under one long mirror. The same on every floor, like the pipes in the wall."""
    F, box = W, (5.2, -14.11, 9.91, -6.69); G, l = side(F, box, "s"); T_ = ("paint#6f8f92@0.2", "paint#a5673a@0.15", "paint#7f9a76@0.15")[k]; m = b.on(*W(8, -12), L[k])
    for i in range(4): x = 0.35 + i * 1.0; p_ = kit.panel(s.name("stall"), "partition", "drywall", (*G(x, 0.8), L[k] + 1.1), G.angle + R9, 0, (1.5, 1.8, 0.03), k); p_.mesh(None, True).box((-0.75, -0.015, -0.9), (0.75, 0.015, 0.9), T_)
    for i in range(3):
        x = 0.85 + i * 1.0; q = In(m, G_(G, x, 0), L[k]); q.lathe([(0.12, 0), (0.1, 0.2), (0.19, 0.38), (0.19, 0.42), (0, 0.42)], (0, 0.42, 0), "paint#e6e6e2@0.05", 9); q.box((-0.2, 0.02, 0.4), (0.2, 0.2, 0.8), "paint#e6e6e2@0.05", "y-"); q.tube((0.4, 0.05, 0.7), (0.4, 0.17, 0.7), 0.055, WHITE, 7)
        if i != 1: q.beam((-0.44, 1.55, 1.1), (-0.3 + i * 0.1, 2.05, 1.1), 0.03, 1.75, T_)
    take(rect(G, 0.3, 0, 3.4, 1.6), k); G, l = side(F, box, "n"); m = solid(G_(G, 2.4, 0.33), "washstand", 2.2, 0.55, 0.86, k); m.box((-1.1, -0.27, 0.8), (1.1, 0.27, 0.86), "granite#4a4b4a@0.1"); [m.box((x - 0.03, -0.25, 0), (x + 0.03, 0.2, 0.8), CHROME, "z- z+") for x in (-1.0, 1.0)]; [tapsink(m, x, -0.02, 0.86, 0.36, 0.28) for x in (-0.7, 0, 0.7)]; q = loose(G_(G, 2.4, 0.055), k); sheet(q, -1.1, 1.1, 1.15, 1.95, "steel#a7b4b6@0.02"); q.box((-1.13, -0.03, 1.12), (1.13, 0.008, 1.98), CHROME, "y-"); take(rect(G, 1.2, 0, 3.6, 0.7), k); lights(F, box, k, 1, False, candela=900)

# LEVEL 1: the works. Goods, machines, animals and water.
k = 0
for u, v, w, turn in ((1.6, -37.0, 1.2, 0.1), (6.4, -36.6, 1.1, -0.2), (7.7, -39.3, 1.2, 0.0), (12.6, -36.4, 1.0, 0.3)):  # crates on pallets
    G = G_(E, u, v, turn); ring = rect(G, -w / 2, -w / 2, w / 2, w / 2)
    if free(ring, k, 1.2): take(ring, k); hh = rnd.uniform(0.9, 1.35); m = solid(G, "crate", w, w, hh, k, "woodFloor"); [m.box((-w / 2, y - 0.05, 0), (w / 2, y + 0.05, 0.1), PINE, "z-") for y in (-w / 2 + 0.05, 0, w / 2 - 0.05)]; m.box((-w / 2, -w / 2, 0.1), (w / 2, w / 2, 0.14), PINE); m.box((-w / 2 + 0.05, -w / 2 + 0.05, 0.14), (w / 2 - 0.05, w / 2 - 0.05, hh), pick("canvas#9c7b50@0.25", "planks#a5835c@0.25"), "z-"); [m.box((x - 0.04, -w / 2 + 0.04, 0.14), (x + 0.04, w / 2 - 0.04, hh + 0.005), "paint#2a2c2e@0.2", "z-") for x in (-w / 4, w / 4)]
walls(E, WEST_, k, ["cartons", "red", "doors", "cork", "cartons", "bins", "chart", "lockers"]); lights(E, WEST_, k, 1)
for i, x in enumerate((9.2, 9.9)): m = solid(G_(E, x, -35.5), "nitrogen", 0.6, 0.6, 1.5, k, "steelColumn"); m.lathe([(0.27, 0.12), (0.29, 0.2), (0.29, 1.1), (0.18, 1.3), (0.07, 1.34), (0.07, 1.46), (0, 1.48)], (0, 0, 0), "steel#b3b9bb@0.15", 12); m.lathe([(0.3, 0), (0.3, 0.1), (0.2, 0.12)], (0, 0, 0), IRON, 10); m.upright([(-0.09, 0.7), (0.09, 0.7), (0.09, 0.95), (-0.09, 0.95)], 0.295, "paint#2f8a52@0.1"); m.beam((-0.07, 0, 1.42), (-0.22, 0, 1.5), 0.03, 0.03, BRASS)
# Boilers.
for i, y in enumerate((-27.2, -29.8)):
    G = G_(E, 5.4, y - 0.05); m = solid(G, "boiler", 3.0, 1.5, 2.0, k, "metalSheet"); m.tube((-1.4, 0, 1.05), (1.25, 0, 1.05), 0.72, "paint#4f6d8a@0.35", 14); m.box((-1.1, -0.5, 0), (-0.8, 0.5, 0.5), IRON, "z-"); m.box((0.7, -0.5, 0), (1.0, 0.5, 0.5), IRON, "z-"); m.box((1.25, -0.4, 0.55), (1.5, 0.4, 1.5), "paint#a3392b@0.3"); m.tube((-1.0, 0, 1.7), (-1.0, 0, LV[1] - 0.35 - L[0]), 0.2, CHROME, 9, caps=False); m.tube((0.3, 0, 1.7), (0.3, 0, LV[1] - 0.35 - L[0]), 0.09, "paint#c9c5b6@0.3", 7, caps=False); [m.box((x - 0.02, -0.735, 0.4), (x + 0.02, 0.735, 1.72), IRON, "z-") for x in (-0.6, 0.6)]; [m.lathe([(0.09, 0), (0.09, 0.02), (0, 0.02)], (1.42, y_, 1.5), WHITE, 9) for y_ in (-0.2, 0.2)]; take(rect(G, -1.5, -0.8, 1.55, 0.8), k)
walls(E, CA, k, {"w": ["doors", "red", "chart"], "e": ["cork", "cartons", "red"], "s": ["cartons", "bins"], "n": ["short", "red", "doors"]}); lights(E, CA, k, 1, candela=1100)
# The cold room: white panels over the walls, steel shelves, frost-blue light, a fan under the ceiling.
for q in "sw": G, l = side(E, CB, q); [sheet(loose(G, k, 0.3), a + 0.02, e_ - 0.02, 0.2, 3.7, "paint#d5dcdc@0.12", 0.058) for a, e_ in spans(G, l, k, 0.1)]
store(E, CB, k, ["cartons", "glass", "cartons", "jars"], False, edge=1.5); walls(E, CB, k, ["freezer", "freezer", "red", "cartons"], only="en"); lights(E, CB, k, 2, False, candela=0); [kit.light((x, -20.2, 3.2), "#cfe4ff", 1500, 9, "level1") for x in (3.8, 8.4)]
m = over(G_(E, 3.4, -23.9), k); m.z = 3.2 + L[0]; m.box((-0.7, -0.3, 0), (0.7, 0.4, 0.55), "paint#d9dcd9@0.15"); [m.upright([(x + 0.2 * math.cos(a * math.pi / 5), 0.27 + 0.2 * math.sin(a * math.pi / 5)) for a in range(10)], 0.404, "paint#24282a@0.1") for x in (-0.33, 0.33)]
# Washing up: autoclaves, sinks, racks of clean glass.
for i in range(2): G = G_(E, 10.61, -6.9 + i * 1.75, R9); m = solid(G_(G, 0, 0.62), "autoclave", 1.4, 1.1, 2.1, k, "metalSheet"); m.box((-0.7, -0.55, 0), (0.7, 0.5, 2.1), "steel#a3a8aa@0.15", "z- y-"); ring = [(0.42 * math.cos(a * math.pi / 8), 1.05 + 0.42 * math.sin(a * math.pi / 8)) for a in range(16)]; m.upright(ring, 0.56, "steel#8b9092@0.1"); [m.quad((a[0], 0.5, a[1]), (c[0], 0.5, c[1]), (c[0], 0.56, c[1]), (a[0], 0.56, a[1]), "steel#7a7f81@0.1", (a[0], 0, a[1] - 1.05)) for a, c in zip(ring, ring[1:] + ring[:1])]; [m.beam((0.3 * math.cos(a), 0.58, 1.05 + 0.3 * math.sin(a)), (-0.3 * math.cos(a), 0.58, 1.05 - 0.3 * math.sin(a)), 0.035, 0.035, IRON, up=(0, 1, 0)) for a in (0.5, 2.1)]; m.upright([(0.3, 1.68), (0.6, 1.68), (0.6, 1.9), (0.3, 1.9)], 0.502, "paint#7fd08a@0!0.3"); take(rect(G, -0.7, 0, 0.7, 1.2), k)
islands(E, CC, k, "wet", True, stools=False, gas=False); walls(E, CC, k, ["sink", "glass", "sink", "wash", "chart", "bins"]); lights(E, CC, k, 1)
# Bones: where skeletons are cleaned, wired and stored.
islands(E, CD, k, "bones", True, poly=CDP, gas=False, long_=2.6); walls(E, CD, k, ["bones", "sink", "chart", "hood", "bones"], CDP); lights(E, CD, k, 2)
# Animal house; growing rooms under violet lamps; field gear with a canoe; the wet collection.
store(E, SA, k, ["cages"], True, edge=1.9); walls(E, SA, k, ["sink", "cork", "doors", "chart", "bins"]); lights(E, SA, k, 2)
store(E, SB, k, ["plants"], True, edge=1.7); walls(E, SB, k, ["short", "chart", "doors", "bins"]); lights(E, SB, k, 1, candela=600); [kit.light((17.6, y, 1.9), "#d78bff", 900, 7, "level1") for y in (-17.6, -12.8)]
G = G_(E, 17.4, -4.0, 0.12); ring = rect(G, -2.4, -0.5, 2.4, 0.5)
if free(ring, k, 0.9):
    take(ring, k); m = solid(G, "canoe", 4.6, 0.85, 1.05, k, "woodPost"); rows = [[(x, w_ * math.cos(a), 0.98 - d_ * math.sin(a) + 0.12 * (abs(x) / 2.3) ** 3) for a in [math.pi * j / 6 for j in range(7)]] for x, w_, d_ in ((-2.3, 0.02, 0.1), (-1.7, 0.26, 0.34), (-0.8, 0.4, 0.4), (0.8, 0.4, 0.4), (1.7, 0.26, 0.34), (2.3, 0.02, 0.1))]; m.grid(rows, "paint#3f6a4a@0.3", (0, 0, -1)); m.grid(rows, "lumber#a5835c@0.2", (0, 0, 1)); [m.beam((x, -0.3, 0.97), (x, 0.3, 0.97), 0.18, 0.02, PINE) for x in (-1.2, 1.2)]
    for x in (-1.3, 1.3): m.beam((x, -0.45, 0.6), (x, 0.45, 0.6), 0.08, 0.08, PINE); [m.beam((x + o * 0.25, y_, 0), (x, y_, 0.6), 0.06, 0.06, PINE, up=(0, 1, 0)) for o in (-1, 1) for y_ in (-0.38, 0.38)]
walls(E, SC, k, ["boots", "cartons", "chart", "lockers", "doors"]); lights(E, SC, k, 1)
for i in range(4): m = loose(G_(E, 13.59, -5.6 + i * 0.35, -R9), k); m.beam((0, 0.06, 0.1), (0, 0.06, 1.95), 0.035, 0.035, PINE); m.lathe([(0.02, 0), (0.17, 0.22), (0.2, 0.25)], (0, 0.24, 1.75), "canvas#9fae8a@0.2", 7) if i % 2 else m.box((-0.08, 0.05, 1.55), (0.08, 0.07, 2.1), PINE)
store(E, SD, k, ["jars", "jars", "cartons"], True, edge=1.8, lane=1.5); walls(E, SD, k, ["sink", "red", "tall", "chart", "doors"]); lights(E, SD, k, 2, candela=1100)
toilets(0)
# The workshop, and the pumps that keep the aquarium alive.
for n_, u, v, t in (("lathe", 11.8, -13.4, math.pi), ("drill", 13.4, -13.5, math.pi), ("mill", 17.3, -13.3, math.pi), ("cart", 18.8, -11.0, R9)): machine(h, f"shop.{n_}", W, u, v, L[0], 0, n_, t); take(rect(G_(W, u, v, t), -1.1 if n_ == "lathe" else -0.5, -0.5, 1.1 if n_ == "lathe" else 0.5, 0.6), 0)
islands(W, (11.4, -12.6, 18.4, -7.6), k, "wet", True, stools=False, gas=False, sink=False, edge=1.4); walls(W, WB, k, ["cartons", "doors", "red", "short", "coats"]); lights(W, WB, k, 1)
for i in range(3):
    G = G_(W, 21.2 + i * 2.2, -13.0); ring = rect(G, -0.6, -0.6, 0.6, 0.6)
    if not free(ring, k, 1.2): continue
    take(ring, k); m = solid(G, "filter", 1.1, 1.1, 2.0, k, "metalSheet"); m.lathe([(0.5, 0), (0.52, 0.1), (0.52, 1.5), (0.35, 1.78), (0.12, 1.86), (0.12, 2.0), (0, 2.0)], (0, 0, 0), ("paint#3f7f8c@0.3", "paint#c9c5b6@0.3")[i % 2], 14); m.tube((0.5, 0.2, 0.3), (0.5, 0.2, 3.7), 0.06, "paint#4a7f8c@0.3", 7, caps=False)
islands(W, (19.59, -11.6, 28.31, -6.69), k, "trays", True, stools=True, gas=False, edge=1.5); walls(W, WC, k, ["tanks", "sink", "chart", "red", "doors"]); lights(W, WC, k, 2)
# Fish for the genetics people, in a hundred small lit tanks; algae in the room behind the aquarium.
store(W, PC, k, ["tanks"], True, edge=1.7); walls(W, PC, k, ["sink", "chart", "fridge", "doors"]); lights(W, PC, k, 1, candela=500); [kit.light((*W(u, -20.5), 2.0), "#8fe0e8", 800, 8, "level1") for u in (18.5, 25.0)]
walls(W, (11.28, -24.0, 15.53, -17.09), k, ["frames", "settle", "pot", "cork2"]); lights(W, (11.28, -24.0, 15.53, -17.09), k, 1, False, circuit="lobby")
# The aquarium hall: green light from the tanks and almost none from above.
AQ = "aquarium"; walls(W, PA[:2] + (11.1, -17.09), k, ["charts", "wash", "frames"], only="n")
for i, (u, w, st) in enumerate(((0.4, 3.0, "fish"), (4.4, 2.6, "fish"), (8.0, 2.6, "leeches"))):
    G = G_(W, u, -22.2); ring = rect(G, -w / 2, -0.6, w / 2, 0.6)
    if free(ring, k, 1.3): take(ring, k); tank(G_(G, 0, -0.45), k, w, 1.35, 0.7, 0.9, seed=i, back=False, stock=st)
for i, u in enumerate((-3.6, -1.0, 1.6, 4.2, 6.8, 9.2)):
    G = G_(W, u, -29.72 + 0.03); w = 2.4 if i < 5 else 1.9; ring = rect(G, -w / 2, 0, w / 2, 0.85)
    if free(ring, k, 1.2): take(ring, k); tank(G, k, w, 1.2, 0.7, 0.75, seed=10 + i, stock="fish" if i % 4 != 2 else "weed")
G = G_(W, 3.0, -26.4); m = solid(G, "touch basin", 3.4, 1.3, 0.78, k, "concrete"); m.box((-1.7, -0.65, 0), (1.7, 0.65, 0.62), "tileFloor#3f7f7c@0.2", "z- z+"); [m.box(a, e_, "concrete#c3bcab@0.3") for a, e_ in (((-1.75, -0.7, 0.62), (1.75, -0.5, 0.78)), ((-1.75, 0.5, 0.62), (1.75, 0.7, 0.78)), ((-1.75, -0.5, 0.62), (-1.55, 0.5, 0.78)), ((1.55, -0.5, 0.62), (1.75, 0.5, 0.78)))]; m.face([(-1.55, -0.5, 0.7), (1.55, -0.5, 0.7), (1.55, 0.5, 0.7), (-1.55, 0.5, 0.7)], "paint#4fae92@0!0.35", (0, 0, 1)); [rock(m, -1.3 + i * 0.5, (-0.25, 0.2, 0)[i % 3], 0.64, 0.15) for i in range(6)]; [m.face([(x + r_ * math.cos(a), y + r_ * math.sin(a), 0.715) for a, r_ in [(j * math.pi / 5 + x, 0.12 if j % 2 == 0 else 0.045) for j in range(10)]], c_, (0, 0, 1)) for x, y, c_ in ((-0.7, -0.2, "paint#c9603a@0.1"), (0.9, 0.25, "paint#a5486a@0.1"))]; take(rect(G, -1.75, -0.7, 1.75, 0.7), k)
for u in (-3.4, 0.4, 4.2, 8.0): kit.light((*W(u, -28.2), 1.9), "#58e0a4", 1300, 8, AQ)
for u in (0.6, 7.4): kit.light((*W(u, -21.0), 2.4), "#7be8c0", 1100, 9, AQ)
for u in (-2.0, 3.0, 8.0): m = over(G_(W, u, -20.0), k); m.z = 3.5 + L[0]; m.tube((0, 0, 0), (0, 0, 0.3), 0.08, IRON, 7); m.face([(0.07 * math.cos(a), 0.07 * math.sin(a), -0.002) for a in range(6)], "paint#a9ffe0@0!0.8", (0, 0, -1))
# Behind the end stair: mops, buckets, a sink.
walls(W, (32.33, -7.5, 35.7, -4.2), k, ["cartons", "short", "bins"]); lights(W, (32.33, -7.5, 35.7, -4.2), k, 1, candela=500)

# LEVEL 2: what the public sees and where first-year students sit.
k = 1
teaching(E, CA, k); lecture(E, CD, k, "s", 3, CDP); toilets(1)
walls(E, WEST_, k, ["cork", "low", "chart", "doors", "case cones", "counter"]); islands(E, WEST_, k, "trays", True, edge=1.7); lights(E, WEST_, k, 2)
take(rect(E, 2.4, -5.5, 5.4, -1.4), 1)  # the still of set `occupied`
walls(E, CC, k, ["counter", "doors", "sink", "books", "chart", "red", "fridge"]); lights(E, CC, k, 2, False)
lecture(E, CB, k, "w", 3); teaching(E, SA, k, "scopes", False); teaching(E, SB, k, "trays", True); teaching(E, SC, k, "wet", False); lecture(E, SD, k, "s", 4)
rounds(W, ((12.0, -12.4), (15.0, -12.6), (17.6, -12.2), (12.2, -8.4), (17.4, -8.6)), k); walls(W, WB, k, ["couch", "books", "cork2", "pot", "low"]); lights(W, WB, k, 2)
teaching(W, WC, k, "bones", True, extra=("bones",)); office(W, PA, k, ((0.4, -19.2, 0), (3.6, -19.0, 0), (1.0, -22.4, math.pi), (4.2, -22.0, math.pi)), [W(-1.6, -17.09), W(6.57, -17.09), W(6.57, -24), W(-6.2, -24)][::-1])
lecture(W, PB, k, "w", 3); teaching(W, PC, k, "scopes", True)
office(E, GA, k, ((-7.0, -32.0, R9), (-3.6, -32.2, -R9), (-7.4, -28.4, R9), (-3.4, -28.4, -R9), (-7.2, -24.6, R9), (-3.5, -25.0, -R9))); lecture(E, GB, k, "e", 3)
teaching(W, CR2, k, "trays", True); lecture(W, CR3, k, "w", 3); office(W, ER, k, ((32.0, -2.0, 0),), names=("short", "couch", "fridge", "cork", "pot"))
rounds(E, ((-6.6, 1.2), (-3.4, 0.6), (-4.4, 4.0)), k); rounds(W, ((8.2, 0.6), (11.4, -1.8), (11.2, 1.6)), k); walls(E, (-9.2, -1.61, -1.39, 6.6), k, ["case fish", "pot", "books", "frames"], only="se"); walls(W, (7.0, -3.91, 13.44, 3.36), k, ["books", "cork", "low", "chart"], only="se"); lights(W, (6.8, -3.91, 13.44, 3.36), k, 2); lights(E, (-8.4, -1.2, -1.6, 3.4), k, 1)

# LEVEL 3: collections and research.
k = 2
# The herbarium: rolling cabinets, one aisle open, a table with sheets under a lamp.
rolling(G_(E, 3.75, -28.5, R9), k, 5, 0.95, 2.9, gap_at=3); take(rect(G_(E, 3.75, -28.5, R9), -2.95, -1.5, 2.95, 1.5), k); rolling(G_(E, 8.35, -28.5, R9), k, 5, 0.95, 2.4, gap_at=2); take(rect(G_(E, 8.35, -28.5, R9), -2.95, -1.25, 2.95, 1.25), k); walls(E, CA, k, ["drawers", "chart", "red", "frames"], only="sn"); lights(E, CA, k, 2, False, candela=1200)
def sheets_(m, x, y, z):  # a pressed plant on its paper
    m.face([(x - 0.15, y - 0.21, z + 0.004), (x + 0.15, y - 0.21, z + 0.004), (x + 0.15, y + 0.21, z + 0.004), (x - 0.15, y + 0.21, z + 0.004)], CREAM, (0, 0, 1)); m.beam((x, y - 0.16, z + 0.007), (x + 0.02, y + 0.15, z + 0.007), 0.008, 0.002, "paint#6d6a3a@0.2", caps=False); [m.face([(x, y + a, z + 0.009), (x + o * 0.09, y + a + 0.05, z + 0.009), (x + o * 0.04, y + a + 0.08, z + 0.009)], "paint#6f7a45@0.2", (0, 0, 1)) for a in (-0.12, -0.04, 0.04) for o in (-1, 1)]
islands(E, CB, k, "papers", False, gas=False, sink=False)
for p in [q for q in kit.panels if q.name.startswith("labbench") and q.props["storey"] == 2]: m = p.mesh((p.center[0], p.center[1], L[2]), True); w = p.props["size"][0]; [sheets_(m, -w / 2 + 0.35 + i * 0.42, o * 0.35, 0.92) for i in range(int((w - 0.4) / 0.42)) for o in (-1, 1) if rnd.random() < 0.8]
walls(E, CB, k, ["tall", "chart", "books", "sink"]); lights(E, CB, k, 2, False); toilets(2)
teaching(E, CC, k, "wet", True, extra=("freezer",)); islands(E, CD, k, "scopes", True, poly=CDP, gas=False); walls(E, CD, k, ["short", "freezer", "books", "cork"], CDP); lights(E, CD, k, 1, candela=500)
take(rect(E, 14.7, -19.4, 21.6, -15.75), 2)  # where set `occupied` operates: an open floor for demonstrations
walls(E, SB, k, ["counter", "hood", "wash", "sink", "tall", "charts", "doors"]); islands(E, (13.59, -15.4, 21.7, -10.66), k, "trays", True, edge=1.5); lights(E, SB, k, 2)
teaching(E, SA, k, "trays", False); teaching(E, SC, k, "wet", True); teaching(E, SD, k, "wet", True, extra=("freezer",))
islands(W, WB, k, "wet", True); walls(W, WB, k, ["freezer", "hood", "counter", "wash", "fridge"]); lights(W, WB, k, 2); teaching(W, WC, k, "scopes", True, extra=("freezer",))
office(W, PA, k, ((0.4, -19.2, 0), (3.6, -19.0, 0), (1.0, -22.4, math.pi), (4.2, -22.0, math.pi)), [W(-1.6, -17.09), W(6.57, -17.09), W(6.57, -24), W(-6.2, -24)][::-1]); office(W, PB, k, ((8.6, -19.3, 0), (11.4, -19.3, 0), (13.9, -19.6, 0), (8.6, -22.3, math.pi), (11.6, -22.3, math.pi)))
teaching(W, PC, k, "wet", True)
# Birds and mammals of the collection: drawers to the ceiling, and a table where one is being stuffed.
walls(E, GA, k, ["tall", "case birds", "tall", "deer", "case beast", "tall"]); islands(E, GA, k, "bones", False, gas=False, sink=False); lights(E, GA, k, 2, False); walls(E, GB, k, ["counter", "deer", "tall", "chart", "sink"]); islands(E, GB, k, "trays", False, gas=False); lights(E, GB, k, 2, False)
walls(E, (-4.2, -1.61, -1.39, 6.6), k, ["books", "frames", "low"], only="se"); walls(W, (7.0, -3.91, 13.44, 3.36), k, ["case wings", "tall", "chart"], only="se"); islands(W, (6.4, -3.91, 13.44, 3.36), k, "scopes", True, gas=False, sink=False); lights(W, (6.8, -3.91, 13.44, 3.36), k, 2)
teaching(W, CR2, k, "wet", True); teaching(W, CR3, k, "wet", True, extra=("freezer",)); office(W, ER, k, (), names=("books", "board", "pot", "frames")); rounds(W, ((32.4, -2.0),), k, 1.1, 8)

# LEVEL 4: insects, the falconer's neighbours, the roof laboratory.
k = 3
walls(E, (-9.5, -22.0, -1.49, -16.49), k, ["tall", "case wings", "tall", "frogs", "tall", "case wings", "snake"]); islands(E, (-9.5, -22.0, -1.49, -16.49), k, "scopes", True, gas=False, sink=False); lights(E, (-9.5, -22.0, -1.49, -16.49), k, 2)
walls(E, (-9.5, -16.31, -1.49, -10.95), k, ["sink", "cages", "chart", "doors", "short"]); lights(E, (-9.5, -16.31, -1.49, -10.95), k, 1)
walls(E, (3.0, -22.0, 7.93, -15.69), k, ["counter", "chart", "sink", "fridge"]); lights(E, (3.0, -22.0, 7.93, -15.69), k, 1); walls(E, (-1.3, -22.0, 2.8, -10.95), k, ["frames", "cork", "pot"], only="sw"); lights(E, (-1.3, -22.0, 2.8, -15.7), k, 1, False)
for x0, y0, x1, y1, mat in ((-9.52, -22.05, -1.45, -10.95, "tileFloor#8d5a45@0.25"), (-1.45, -22.05, 2.95, -15.6, "tileFloor#8d5a45@0.25"), (2.95, -22.05, 7.95, -15.65, "tileFloor#8d5a45@0.25"), (0.95, -29.55, 7.45, -22.6, "concrete#8d8a80@0.4")): b.on((x0 + x1) / 2 + 0.3, (y0 + y1) / 2 + 0.3, L[3]).face([(x0, y0, L[3] + 0.008), (x1, y0, L[3] + 0.008), (x1, y1, L[3] + 0.008), (x0, y1, L[3] + 0.008)], mat, (0, 0, 1))  # quarry tiles over the roof's felt
for k_ in (1, 2, 3): b.on(18.9, -32.9, L[k_]).face([(16.15, -33.57, L[k_] - 0.002), (18.955, -33.57, L[k_] - 0.002), (18.955, -33.33, L[k_] - 0.002), (16.15, -33.33, L[k_] - 0.002)], WALLS[min(k_, 2)], (0, 0, -1))  # the foot of the wall that stands across the west stair's hole
# The glasshouse: trays on slatted tables, hanging baskets, a hose.
for i, (x, y0, y1) in enumerate(((1.75, -29.2, -26.9), (1.75, -26.6, -24.2), (6.65, -29.2, -26.9), (6.65, -26.6, -24.2))):
    m = solid(G_(E, x, (y0 + y1) / 2, R9), "potting table", y1 - y0, 0.95, 0.85, k, "woodPost"); H = (y1 - y0) / 2; m.box((-H, -0.47, 0.76), (H, 0.47, 0.82), PINE); [m.box((a - 0.03, e_ - 0.03, 0), (a + 0.03, e_ + 0.03, 0.76), PINE, "z- z+") for a in (-H + 0.1, H - 0.1) for e_ in (-0.4, 0.4)]
    for j in range(int(H * 2 / 0.34)):
        for o in (-1, 1): a, e_ = -H + 0.2 + j * 0.34, o * 0.23; m.box((a - 0.08, e_ - 0.08, 0.82), (a + 0.08, e_ + 0.08, 0.95), "paint#8a4a30@0.2", "z-"); hh = rnd.uniform(0.15, 0.5); C_ = pick("canvas#5a7f45@0.1", "canvas#6f8f4a@0.1", "canvas#4c6b50@0.1"); [m.face([(a, e_, 0.95), (a + 0.13 * math.cos(t + 0.35), e_ + 0.13 * math.sin(t + 0.35), 0.95 + hh * 0.6), (a + 0.2 * math.cos(t), e_ + 0.2 * math.sin(t), 0.95 + hh), (a + 0.13 * math.cos(t - 0.35), e_ + 0.13 * math.sin(t - 0.35), 0.95 + hh * 0.6)], C_, (n_ * math.cos(t), n_ * math.sin(t), -0.3 * n_)) for t in (j, j + 1.6, j + 3.1, j + 4.7) for n_ in (-1, 1)]
kit.light((4.2, -26.0, L[3] + 2.6), "#ffe6c4", 900, 8, "level4")

# ---- The lobby: a young whale hangs from the rafters, over a floor laid like a sea urchin.
RAIL = OAK
def openrail(a, z, k, name="void.rail", on=None):
    """Oak on dark posts, with five thin bars."""
    n = max(1, math.ceil(math.dist(a, z) / 2.4))
    for i in range(n):
        p0, p1 = [(a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t) for t in (i / n, (i + 1) / n)]; w = math.dist(p0, p1); p = kit.panel(s.name(name), "rail", "railing", ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, L[k] + 0.55), math.atan2(p1[1] - p0[1], p1[0] - p0[0]), 0, (w, 1.1, 0.07), k, supports=on); m = p.mesh(None, True); m.box((-w / 2, -0.04, 0.48), (w / 2, 0.04, 0.55), RAIL, "x- x+"); [m.box((x - 0.02, -0.02, -0.55), (x + 0.02, 0.02, 0.48), IRON, "z- z+") for x in (-w / 2 + 0.02, 0, w / 2 - 0.02)]; [m.beam((-w / 2, 0, z_), (w / 2, 0, z_), 0.016, 0.016, CHROME, caps=False) for z_ in (-0.4, -0.23, -0.06, 0.11, 0.28)]
x0, y0, x1, y1 = VOID; e_ = 0.06
for a, z in (((x0 - e_, y0 - e_), (x1 + e_, y0 - e_)), ((x1 + e_, y0 - e_), (x1 + e_, y1 + e_)), ((x1 + e_, y1 + e_), (x0 - e_, y1 + e_)), ((x0 - e_, y1 + e_), (x0 - e_, y0 - e_))): openrail(a, z, 2)
c = (-2.9, -6.02); m = In(b.on(*c, L[1]), lab.Frame(*c, 0), L[1])
for r0, r1, mat in ((1.9, 2.05, BRASS), (1.25, 1.9, "granite#6f5e4c@0.1"), (1.2, 1.25, BRASS)):
    for i in range(20): a, e_ = 2 * math.pi * i / 20, 2 * math.pi * (i + 1) / 20; m.face([(r * math.cos(t), r * math.sin(t), 0.004) for r, t in ((r0, a), (r1, a), (r1, e_), (r0, e_))], mat, (0, 0, 1))
for i in range(5): a = 2 * math.pi * i / 5 + R9; m.face([(0, 0, 0.005), (0.62 * math.cos(a - 0.3), 0.62 * math.sin(a - 0.3), 0.005), (1.15 * math.cos(a), 1.15 * math.sin(a), 0.005), (0.62 * math.cos(a + 0.3), 0.62 * math.sin(a + 0.3), 0.005)], "granite#4f6d6a@0.1", (0, 0, 1))
TIMBER = "lumber#a98a5c@0.2"  # wall plates close the joint between walls, ceiling and rafters
def box(m, a, z, mat):
    P_ = [(x, y, h) for h in (a[2], z[2]) for x, y in ((a[0], a[1]), (z[0], a[1]), (z[0], z[1]), (a[0], z[1]))]
    for ids, w in (((0, 1, 5, 4), (0, -1, 0)), ((1, 2, 6, 5), (1, 0, 0)), ((2, 3, 7, 6), (0, 1, 0)), ((3, 0, 4, 7), (-1, 0, 0)), ((0, 1, 2, 3), (0, 0, -1)), ((4, 5, 6, 7), (0, 0, 1))): m.face([P_[i] for i in ids], mat, w)
def onto(q, tag=""): return In(q.mesh((0, 0, 0), True, tag), lab.Frame(0, 0, -q.yaw), 0)  # draw in the building's axes, whichever way the panel is turned
for q in list(kit.panels):
    t = re.match(r"prism\.b\d$", q.name); a, d = q.center, q.props["size"][0] / 2
    if t: box(onto(q), (-1.68, a[1] - d, 12.32), (-1.36, a[1] + d, 12.8), TIMBER)
    if q.name == "i.n3.2.1": box(onto(q), (-9.2, -10.5, 12.3), (-1.4, -10.18, 13.0), TIMBER)
    if q.name == "i.n4.2.1": box(onto(q), (-9.2, -1.92, 12.3), (-1.4, -1.6, 13.0), TIMBER)
    if q.name == "i.n4.2.0": box(onto(q), (-4.7, -2.06, L[2]), (-4.28, -1.35, 12.4), WALLS[2])  # the corner between gallery and wing
    if re.match(r"n4\.[12]\.0$", q.name): k = q.props["storey"]; onto(q).face([(x, -10.5, z) for x, z in ((-9.66, L[k]), (-9.05, L[k]), (-9.05, L[k + 1] - 0.3), (-9.66, L[k + 1] - 0.3))], WALLS[k], (0, -1, 0))  # and the joints between porch, gable and rooms
    if q.name == "n6.1.0": onto(q).face([(-9.36, 3.62, L[1]), (-9.3, 4.08, L[1]), (-9.3, 4.08, 8.2), (-9.36, 3.62, 8.2)], WALLS[1], (1, 0, 0))
    if q.name in ("porch.s0", "porch.s1"):
        o = 1 if q.name[-1] == "0" else -1; y0, y1 = (-10.54, -10.2) if o > 0 else (-1.6, -1.94)
        for y, mat, w in ((y0, WALLS[1], -o), (y1, BUFF, o)): onto(q).face([(x, y, z) for x, z in ((-9.66, L[1]), (-9.15, L[1]), (-9.15, 8.2), (-9.66, 8.2))], mat, (0, w, 0))
        onto(q).face([(-6.4, y, z) for y, z in ((y0, L[1]), (y1, L[1]), (y1, 8.2), (y0, 8.2))], WALLS[1], (1, 0, 0))
RAFTERS = [q for q in kit.panels if q.name.startswith("prism.") and q.kind == "roof"]
def bones_(name, y0, y1, low, high):
    c = (-3.85, (y0 + y1) / 2, (low + high) / 2); near = sorted(RAFTERS, key=lambda q: math.dist(q.center[:2], c[:2]))[:3]; p = kit.panel(name, "rail", "woodPost", c, 0, 0, (2.2, high - low, y1 - y0), 2, supports=",".join(q.name for q in near)); return p.mesh((-3.85, -6.1, 11.75), True, "shell")
HEAD_, CHEST, LOIN, TAIL_ = bones_("whale.head", -4.2, -1.9, 10.6, 12.6), bones_("whale.chest", -6.6, -4.2, 10.6, 12.6), bones_("whale.loin", -8.8, -6.6, 11.0, 12.6), bones_("whale.tail", -10.3, -8.8, 11.2, 12.8)
part = lambda y: HEAD_ if y > 1.9 else CHEST if y > -0.5 else LOIN if y > -2.7 else TAIL_
rise = lambda y: 0.35 - 0.045 * (y - 0.3) ** 2 * (0.6 if y > 0 else 0.35) + (0.05 * (y + 2.4) ** 2 if y < -2.4 else 0)
for i in range(26):
    y = 1.95 - i * 0.235; r = 0.1 * (1 - i / 34); m = part(y); m.tube((0, y - 0.09, rise(y - 0.09)), (0, y + 0.09, rise(y + 0.09)), r, BONE, 6); m.beam((0, y, rise(y) + r), (0, y - 0.1, rise(y) + r + 0.2 * (1 - i / 30)), 0.03, 0.1, BONE, up=(0, 1, 0)); m.beam((-0.24 * (1 - i / 27), y, rise(y)), (0.24 * (1 - i / 27), y, rise(y)), 0.08, 0.03, BONE)
for i in range(11):
    y = 1.8 - i * 0.24; w_ = 0.62 * math.sin(0.75 + i * 0.17); dp = 1.0 * math.sin(0.9 + i * 0.14); m = part(y)
    for o in (-1, 1): pts = [(o * w_ * a, y - 0.1 * t, rise(y) - dp * e_) for a, e_, t in ((0.12, 0.0, 0), (0.75, 0.12, 0.5), (1.0, 0.5, 1.2), (0.72, 0.98, 2.2))]; [m.beam(a, e_, 0.035, 0.05, BONE, up=(0, 1, 0), caps=False) for a, e_ in zip(pts, pts[1:])]
m = HEAD_; m.lathe([(0.0, -0.3), (0.42, -0.16), (0.46, 0.1), (0.28, 0.3), (0, 0.34)], (0, 2.3, 0.1), BONE, 9)  # the skull: braincase, a long flat upper jaw, and the two great bows of the lower one
for o in (-1, 1):
    m.face([(0, 2.5, 0.3), (o * 0.42, 2.45, 0.05), (o * 0.24, 3.4, -0.08), (0, 4.1, -0.28)], BONE, (o * 0.4, 0, 1)); m.face([(0, 2.5, 0.0), (o * 0.42, 2.45, 0.0), (o * 0.24, 3.4, -0.14), (0, 4.1, -0.3)], "paint#b8a67e@0.35", (0, 0, -1)); pts = [(o * 0.46, 2.15, -0.2), (o * 0.66, 2.6, -0.32), (o * 0.7, 3.1, -0.42), (o * 0.52, 3.65, -0.5), (o * 0.2, 4.1, -0.54), (o * 0.03, 4.25, -0.55)]; [m.beam(a, e_, 0.1, 0.17 - i * 0.015, BONE, caps=i == 0) for i, (a, e_) in enumerate(zip(pts, pts[1:]))]
    m = CHEST; m.face([(o * 0.62, 1.5, 0.1), (o * 0.75, 1.0, -0.15), (o * 0.7, 1.55, -0.35)], BONE, (o, 0, 0)); m.face([(o * 0.62, 1.5, 0.1), (o * 0.75, 1.0, -0.15), (o * 0.7, 1.55, -0.35)], BONE, (-o, 0, 0)); m.beam((o * 0.72, 1.45, -0.35), (o * 0.95, 1.2, -0.65), 0.1, 0.1, BONE)
    for j in range(4): a = (o * 0.95, 1.2, -0.65); e_ = (o * (1.12 + j * 0.03), 0.75 - j * 0.12 + (j - 1.5) * 0.1, -0.95 + (j - 1.5) * 0.09); m.beam(a, e_, 0.03, 0.03, BONE, caps=False); m.beam(e_, (e_[0] + o * 0.05, e_[1] - 0.35, e_[2] - 0.12), 0.024, 0.024, BONE, caps=False)
    m = HEAD_
for y in (2.4, 0.9, -1.3, -3.4):
    m = part(y); y_ = -6.1 + y; top = SHOULDER + (APEX - SHOULDER) * (1 - abs(y_ - (A4[1] + G1[1]) / 2) / ((G1[1] - A4[1]) / 2)) - 0.2; [m.beam((0, y, rise(y) + 0.05), (o * 0.9, y, top - 11.75), 0.012, 0.012, IRON, caps=False) for o in (-1, 1)]
for x, y in ((-7.6, -3.6), (-7.6, -8.6), (-2.6, -6.1)): kit.light((x, y, 13.4), "#ffe0b2", 1900, 11, "lobby")
kit.light((-3.4, -6.1, 7.4), "#ffe6c4", 1700, 10, "lobby"); [b.lamp(x, y, L[2] - 0.3, 1.2, 0.3, "lobby", 900, 8) for x, y in ((-0.3, -8.4), (-0.3, -3.8))]
walls(E, (-6.2, -10.26, 1.4, -1.79), 1, {"s": ["case birds", "settle"], "n": ["case jars", "case tall"], "e": ["case beast"]}, only="sen"); walls(E, (-9.1, -10.26, 1.4, -1.79), 2, {"s": ["case jars", "case tall", "deer"], "n": ["case fish", "deer"], "e": ["case wings", "case birds"]}, only="sen")

# ---- Corridors: cases, boards, benches, lamps down the middle, a number beside every door.
CORR = [["lockers", "red", "cork", "settle", "chart", "case bones", "bins", "lockers", "doors"], ["case birds", "cork", "red", "case jars", "settle", "frames", "case beast", "bins", "case fish", "chart", "pot"], ["case jars", "chart", "red", "case cones", "cork", "settle", "case wings", "bins", "doors", "tall", "frames"]]
LANES = lambda k: [(E, (-1.21, -34.8, 1.41, 6.8), False), (E, (10.79, -32.4, 13.41, 9.8), False), (W, (5.0, -6.51, 28.3, -4.2 if k == 0 else -4.09), True), (W, (-1.2, -16.91, 28.3, -14.29), True), (E, (1.6, -34.8, 15.1, -32.6), True), (E, (1.6, -10.5, 10.6, -8.1), True), (W, (28.5, -17.9, 32.1, -4.2 if k == 0 else -4.09), False), (W, (32.3, -17.6, 35.7, -12.6), True)]
for k in range(3):
    for i, (F, box, along) in enumerate(LANES(k)):
        names = (CORR[k] * 3)[i * 3 % len(CORR[k]):]
        for j, q in enumerate(("s", "n") if along else ("w", "e")): G, l = side(F, box, q); wall(G, l, k, (names[j * 5:] + names[:j * 5])[:max(1, int(l / 6.2))])
        l = box[2] - box[0] if along else box[3] - box[1]; G = lab.Frame(*F(box[0], (box[1] + box[3]) / 2), F.angle) if along else lab.Frame(*F((box[0] + box[2]) / 2, box[1]), F.angle + R9); n = max(1, round(l / 5.2))
        for j in range(n): u = l * (j + 0.5) / n; strip(kit, b, G, u - min(1.3, l / 2 - 0.3), u + min(1.3, l / 2 - 0.3), 0, LV[k + 1] - 0.3, f"level{k + 1}", 900, 8.5, light=n < 4 or j % 2 == 0)
    if k == 0:  # pipes under the ceiling of the works
        for F, u0, u1, v in ((lab.Frame(0, 0, R9), -34.6, 6.4, 0.9), (lab.Frame(0, 0, R9), -34.6, 6.4, 0.62), (lab.Frame(0, 0, R9), -32.2, 9.0, -13.1), (W, 6.0, 28.0, -4.6), (W, 0.0, 28.0, -14.7)):
            n = max(1, round((u1 - u0) / 4)); C_ = pick("paint#c9c5b6@0.3", "paint#4a7f8c@0.3", "paint#a3392b@0.3", CHROME)
            for i in range(n): a, z = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n; b.above(*F((a + z) / 2, v), L[0]).tube((*F(a, v), 3.62), (*F(z, v), 3.62), 0.08 if v in (0.9, -14.7) else 0.055, C_, 7, caps=False)
    n = 0
    for p in list(kit.panels):  # room numbers
        t = re.match(rf"i\.(cn|cs|ss|cc|cd|wn|ws|wo|wn2|lf)\.{k}\.\d+$", p.name)
        if not t or not p.props.get("opening"): continue
        o = p.props["opening"]
        if o[2] - o[0] > 1.5: continue
        out = {"cn": 1, "cs": -1, "ss": 1, "cc": -1, "cd": -1, "wn": 1, "ws": -1, "wo": 1, "wn2": -1, "lf": 1}[t[1]]; n += 1; c_, s_ = math.cos(p.yaw), math.sin(p.yaw); x = o[2] + 0.24 if out < 0 else o[0] - 0.24
        plate(lab.Frame(p.center[0] + x * c_ - 0.092 * out * s_, p.center[1] + x * s_ + 0.092 * out * c_, p.yaw + (0 if out > 0 else math.pi)), k, f"{k + 1}{n:02d}")
for z in (L[0], L[1], L[2], L[3]): kit.light((5.5, -13.1, z + 3.4), "#fff0da", 700, 8, "stairs"); kit.light((*W(34.0, -10.1), z + 2.5), "#fff0da", 600, 8, "stairs"); kit.light((18.3, -31.6, z + 2.5), "#fff0da", 600, 8, "stairs")
kit.light((5.5, -13.1, ROOF4 + 2.0), "#fff0da", 500, 7, "stairs"); kit.light((19.8, -35.0, 2.9), "#fff0da", 700, 7, "lobby"); b.lamp(19.8, -35.0, PT - 0.18, 1.2, 0.3, "lobby", 0, 1, light=False)
# What the pointed window shows from the court must not wait for the rooms to load: the lobby's shell belongs to the outside mesh.
for p in kit.panels:
    x, y, z = p.center; near = p.name.split(".")[0] in ("void", "prism", "gab", "whale") or -9.7 < x < 1.6 and -10.6 < y < -1.5 and 4.2 < z < 18 and (p.kind in ("partition", "wall", "rail") or p.name.startswith("case")) or p.name.startswith("f2.") and -9.7 < x < 1.6 and -10.7 < y < -1.4
    near = near or z < 4.2 and (-0.3 < x < 15.4 and y < -34.9 or x > 15.0 and y < -29.6)  # and what stands behind the loading door and the car park door, which are always open
    if near: p.meshes = {(o, False, (tag or "shell") if i else tag): m for (o, i, tag), m in p.meshes.items()}
for p in [q for q in kit.panels if re.match(r"(case|cabinet|counter|rack|plant|bench|locker|fridge|hood|sofa|terrarium|labbench|desk|stand|crate)\.", q.name)]:
    if not any(within(corners_of(q), p.center[0], p.center[1]) for q in kit.panels if q.kind == "floor" and abs(q.center[2] + q.props["size"][2] / 2 - (p.center[2] - p.props["size"][1] / 2)) < 0.05): print("no floor under", p.name, [round(v, 2) for v in p.center])
