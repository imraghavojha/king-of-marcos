"""Step one: slabs, columns, stair cores, lift shafts, ramps and the scaffold. Everything that carries a player or a floor."""
import math

from plan import *
from plan import _node  # noqa: F401
from lab import Frame, switchback, well

XS = [-28.0, -19.2, -11.4, -3.6, 3.6, 11.3, 19.0, 27.1, 33.4]
YS = [-26.5, -21.3, -16.05, -11.6, -7.6, -3.6, 0.4, 4.6, 8.9, 13.2, 17.4, 21.0, 24.0, 27.1]

NORTH_CORE, SOUTH_CORE, OPEN = Frame(-30.7, -5.6, -math.pi), Frame(21.2, -19.4, -math.pi), Frame(0.0, 2.6, -math.pi)  # v climbs toward the west
LIFTS = [(11.0, -20.0, 13.8, -17.0), (14.3, -20.0, 17.1, -17.0)]
RISER = (-11.0, -7.0, -8.4, -4.4)  # the hole for pipes, now full of scaffold boards
DROP = (19.4, 1.6, 25.0, 6.2)  # the hole for the big machines, over the plant room
HOIST = (30.6, -21.0)


def wellhole(F, k0, k1, z1=None):
    u0, v0, u1, v1 = well(0, 0, Z[k0], z1 or Z[k1]); a, b = F(u0, v0), F(u1, v1)
    return (min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1]))


def pieces(ring, holes):
    """The floor cut along the half bays, then round its corners and holes, always convex."""
    xs, ys = sorted(p[0] for p in ring), sorted(p[1] for p in ring)
    for y0, y1 in zip(YS, YS[1:]):
        for x0, x1 in zip([-33.4] + XS, XS + [33.5]):
            if x1 <= xs[0] or x0 >= xs[-1] or y1 <= ys[0] or y0 >= ys[-1] or x1 - x0 < 0.01: continue
            part = clip(clip(clip(clip(ring, -1, 0, -x0), 1, 0, x1), 0, -1, -y0), 0, 1, y1)
            if len(part) < 3 or abs(area2(part)) < 0.02: continue
            near = [h for h in holes if h[0] < x1 and h[2] > x0 and h[1] < y1 and h[3] > y0]; turns = [(q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) for p, q, r in zip(part, part[1:] + part[:1], part[2:] + part[:2])]
            if not near and min(turns) > -1e-6: yield part; continue
            row = [part] if min(turns) > -1e-6 else cells(part, 9)
            for h in near: row = [q for p in row for q in without(p, [(h[0], h[1]), (h[2], h[1]), (h[2], h[3]), (h[0], h[3])])]
            yield from row


def tidy(ring):
    out = []
    for p in ring:
        if not out or math.dist(p, out[-1]) > 0.02: out.append((round(p[0], 4), round(p[1], 4)))
    if math.dist(out[0], out[-1]) < 0.02: out.pop()
    n = len(out); keep = [out[i] for i in range(n) if abs((out[i][0] - out[i - 1][0]) * (out[(i + 1) % n][1] - out[i][1]) - (out[i][1] - out[i - 1][1]) * (out[(i + 1) % n][0] - out[i][0])) > 1e-5]
    return keep if area2(keep) > 0 else keep[::-1]


def slab(k, tag, ring, holes=(), z=None, over=CONC, under=RAW, kind="floor", build="slab", need=0.6, below=None):
    """A level of floor. Each piece hangs on the four columns round it: it stays when one goes and falls when a line of them does."""
    z = Z[k] if z is None else z
    for i, r in enumerate(pieces(ring, holes)):
        r = tidy(r)
        if len(r) < 3 or abs(area2(r)) < 0.02: continue
        xs, ys = [p[0] for p in r], [p[1] for p in r]; c = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)
        if max(xs) - min(xs) < 0.03 or max(ys) - min(ys) < 0.03: continue
        near = sorted((math.dist(c, q[:2]), q[2]) for q in COLUMNS[k - 1]) if k else []; near = [n for d, n in near if d < 7.6][:4]
        grade = k == 0 or (k == 1 and not inside(PLANT, *c)); more = {"supports": ",".join(near), "need": need} if len(near) > 1 and not grade else {}
        square = len(r) == 4 and abs(abs(area2(r)) - (max(xs) - min(xs)) * (max(ys) - min(ys))) < 1e-3
        p = KIT.slab(f"f{k}{tag}.{i}", min(xs), min(ys), max(xs), max(ys), z, SLAB, build, 0 if grade else k, over, None if grade else under, kind=kind, outline=None if square else r, inside=False, **more)
        FLOORS[k].append((r, p)); ROOM.floors.append((min(xs), min(ys), max(xs), max(ys), z, p)); m = p.mesh((0, 0, 0))
        for a, b in zip(r, r[1:] + r[:1]):  # raw edges where the floor stops: outline and holes
            mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); n = (b[1] - a[1], a[0] - b[0]); l = math.hypot(*n) or 1; q = (mid[0] + n[0] / l * 0.05, mid[1] + n[1] / l * 0.05)
            if not inside(ring, *q) or any(h[0] < q[0] < h[2] and h[1] < q[1] < h[3] for h in holes): m.quad((*a, z - SLAB), (*b, z - SLAB), (*b, z), (*a, z), CONC, (*n, 0))


def column(k, x, y, r, top=None, foot=None, storey=None, square=False, name=None):
    z0, z1 = Z[k] if foot is None else foot, (Z[k + 1] if top is None else top) - SLAB; h = z1 - z0; name = name or f"c{k}.{len(COLUMNS[k])}"
    grade = storey == 0 or k == 0 or (k == 1 and not inside(PIT, x, y)); under = [n for a, b, n in COLUMNS[k - 1] if math.dist((a, b), (x, y)) < 0.4] if k else []
    p = KIT.panel(name, "column", "concrete", (x, y, z0 + h / 2), 0, 0, (r * 2, h, r * 2), 0 if grade else k, supports=under[0] if under and not grade else None); m = p.mesh((x, y, z0))
    if square: m.box((-r, -r, 0), (r, r, h), CONC, "z- z+")
    else: m.tube((0, 0, 0), (0, 0, h), r, CONC, 12 if r > 0.35 else 10, caps=False)
    COLUMNS[k].append((x, y, name)); return p


def columns():
    for k in range(8):
        ring = grow([PLANT, CELLAR, UPPER, TOWER, TOWER, TOWER, TOWER, TOWER][k], -0.15); low = k == 7
        for x in GX:
            for y in GY:
                if inside(ring, x, y): column(k, x, y, 0.3 if k < 3 else 0.27, LOW if low and x < -19.3 else None, square=k > 2)
        for x, y in BUMP if k else [(23.1, -26.0)]: column(k, x, y, 0.27, square=True)
        for x, y in ((-32.9, -12.4), (-32.9, -1.2)): column(k, x, y, 0.25, LOW if low else None, square=True)
        if k == 1:
            for x, y in HALLWAY: column(1, x, y, 0.45, Z[3], name=f"hall{len(COLUMNS[1])}"); COLUMNS[2].append(COLUMNS[1][-1])
            for x, y in NORTH: column(1, x, y, 0.3, foot=-4.4, storey=0)
        if k in (1, 2):
            for x, y in PROW + (NORTH if k == 2 else []): column(k, x, y, 0.3)
            if k == 2: column(2, 33.0, -12.8, 0.25, square=True); column(2, 30.05, 2.35, 0.25, square=True)
            else: column(1, 33.0, -12.8, 0.25, square=True); column(1, 30.05, 2.35, 0.25, square=True)


def holes(k):
    out = []
    if k: out += [wellhole(NORTH_CORE, k - 1, k, LOW if k == 8 else None), wellhole(SOUTH_CORE, k - 1, k)]
    if 2 <= k <= 7: out.append(wellhole(OPEN, k - 1, k))
    if 2 <= k <= 7: out += LIFTS
    if 4 <= k <= 7: out.append(RISER)
    if k == 1: out.append(DROP)
    return out


def core(name, F, k0, k1, z1=None):
    """Concrete stairs with a yellow rail made of tube, as builders leave them."""
    rail = {"top": YELLOW, "bars": YELLOW, "steel": True}
    for k in range(k0, k1): switchback(HALL, f"{name}{k}", F, 0, 0, Z[k], z1 if z1 and k == k1 - 1 else Z[k + 1], 0 if k == 1 and not inside(PLANT, *F(0, 0)) else k, slope=34.0 if not (z1 and k == k1 - 1) else 25.0, tread=CONC, side=RAW, rail=rail)


def ramp(name, a, b, wide, storey, over, build="woodFloor", thick=0.14, posts=(), under=None, **props):
    """A sloping deck from a to b, the middles of its ends."""
    l = math.dist(a[:2], b[:2]); n = (-(b[1] - a[1]) / l * wide / 2, (b[0] - a[0]) / l * wide / 2)
    c = [(a[0] + n[0], a[1] + n[1], a[2]), (a[0] - n[0], a[1] - n[1], a[2]), (b[0] - n[0], b[1] - n[1], b[2]), (b[0] + n[0], b[1] + n[1], b[2])]
    p = tilted(name, c, thick, build, storey, "stair", **props); m = into(p, False); m.face(c, over, (0, 0, 1)); low = [(x, y, z - thick) for x, y, z in c]
    m.face(low, under or over, (0, 0, -1))
    for i in range(4):
        j = (i + 1) % 4; o = (c[i][0] + c[j][0] - a[0] - b[0], c[i][1] + c[j][1] - a[1] - b[1], 0); m.face([c[i], c[j], low[j], low[i]], under or over, o)
    return p, m, c


def rail(name, a, b, z, storey, supports=None, posts=1.9, set_=None, shown=True):
    """The builders' guard: yellow posts, two rails and a toe board."""
    l = math.dist(a, b); p = KIT.panel(name, "rail", "railing", ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + 0.55), math.atan2(b[1] - a[1], b[0] - a[0]), 0, (l, 1.1, 0.06), storey, supports=supports, set=set_); m = p.mesh(None, not shown); n = max(1, round(l / posts))
    for i in range(n + 1): x = min(max(-l / 2 + l * i / n, -l / 2 + 0.03), l / 2 - 0.03); m.box((x - 0.025, -0.025, -0.55), (x + 0.025, 0.025, 0.55), YELLOW, "z-")
    for z0, z1 in ((0.44, 0.49), (-0.06, -0.01)): m.box((-l / 2, -0.02, z0), (l / 2, 0.02, z1), YELLOW, "x- x+")
    m.box((-l / 2, -0.012, -0.55), (l / 2, 0.012, -0.4), LUMBER, "x- x+ z-")
    return p


def shafts():
    """Two lift shafts in raw concrete, open at every door. There is no lift yet, only the drop."""
    for k in range(1, 8):
        top = Z[k + 1] - SLAB
        for i, (x0, y0, x1, y1) in enumerate(LIFTS):
            c = (x0 + x1) / 2
            f = Facade(KIT, f"lift{i}.{k}", (x0 - 0.2 if i == 0 else x0 - 0.35, y1 + 0.2), (x1 + 0.2, y1 + 0.2)); s = c - f.a[0]; o = (s - 0.65, Z[k], s + 0.65, Z[k] + 2.3); arch = lab.Arch(s, 0.65, Z[k] + 2.3, "flat")
            m = f.mesh(f.panel(f"lift{i}.{k}.front", 0, f.length, Z[k], top, "concrete", 0.2, k if k > 1 else 0, opening=o, supports=carriers(k, [(c, y1 + 0.4)])), True); m.pierced(0, f.length, Z[k], top, 0, CONC, arch, Z[k]); m.pierced(0, f.length, Z[k], top, -0.2, CONC, arch, Z[k], -1); m.reveal(arch, Z[k], -0.2, 0, WET)
            for e, d in ((0, -1), (f.length, 1)): m.quad((e, -0.2, Z[k]), (e, 0, Z[k]), (e, 0, top), (e, -0.2, top), CONC, (d, 0, 0))
            if k > 1: rail(f"lift{i}.{k}.bar", (c + 0.62, y1 + 0.05), (c - 0.62, y1 + 0.05), Z[k], k, carriers(k, [(c, y1 + 0.4)]), shown=False)
        for tag, a, b in (("w", (10.8, -20.1), (17.3, -20.1)), ("n", (10.9, -17.0), (10.9, -20.0)), ("m", (14.05, -20.0), (14.05, -17.0)), ("s", (17.2, -20.0), (17.2, -17.0))):
            ROOM.partition(f"lift.{k}.{tag}", a, b, Z[k], top, k if k > 1 else 0, thick=0.2, build="concrete", kind="wall", looks=ROUGH, step=7, supports=carriers(k, [((a[0] + b[0]) / 2 + (0.5 if tag == "s" else -0.5 if tag == "n" else 0), (a[1] + b[1]) / 2 - (0.5 if tag == "w" else 0))]) if tag != "m" else carriers(k, [(14.05, -16.6)]))


from inside import Looks  # noqa: E402
ROUGH = Looks(CONC)
PIT = grow(PLANT, -0.15)


def cores():
    """Walls round both stairs, with a wide doorway on each floor. The north one has a second way out."""
    for k in range(8):
        top = (LOW if k == 7 else Z[k + 1]) - SLAB; s = 0 if k == 0 else k
        side = [{"at": 8.6, "wide": 1.4, "high": 2.3}]
        ROOM.partition(f"nc{k}.s", (-28.0, -12.6), (-28.0, -0.9), Z[k], top, s, side, thick=0.2, build="concrete", kind="wall", looks=ROUGH, step=4.2, supports=carriers(k, [(-27.6, -10), (-27.6, -6), (-27.6, -2), (-28.4, -2)]))
        top = Z[k + 1] - SLAB
        ROOM.partition(f"sc{k}.n", (19.2, -26.3), (19.2, -16.4), Z[k], top, 0 if k == 1 else s, [{"at": 8.6, "wide": 1.4, "high": 2.3}] if k else [], thick=0.2, build="concrete", kind="wall", looks=ROUGH, step=4.5, supports=carriers(k, [(18.8, -24), (18.8, -16.6), (19.5, -17), (19.4, -26.2)]) if k > 1 else None)


def stairheads():
    """The two huts on the roof over the stairs."""
    for name, z, (x0, y0, x1, y1), door in (("ns", LOW, (-33.0, -12.0, -28.4, -4.0), 4.4), ("ss", Z[8], (18.9, -26.1, 23.4, -17.6), 3.0)):
        top = z + 2.5; f = []
        for i, (a, b) in enumerate((((x1, y1), (x1, y0)), ((x1, y0), (x0, y0)), ((x0, y0), (x0, y1)), ((x0, y1), (x1, y1)))):
            w = Facade(KIT, f"{name}{i}", a, b); L = w.length; o = (L / 2 - 0.65, z, L / 2 + 0.65, z + 2.15) if i == 3 or (i == 0 and name == "ns") else None
            if o and i == 0: o = (0.35, z, 1.65, z + 2.15)
            p = w.panel(f"{name}.w{i}", 0, L, z, top, "block", 0.2, 8, opening=o, supports=carriers(8, [w.point(s, -0.1)[:2] for s in (0.4, L / 2, L - 0.4)])); f.append(p.name); m = w.mesh(p); arch = lab.Arch((o[0] + o[2]) / 2, 0.65, o[3], "flat") if o else None
            m.pierced(0, L, z, top, 0, "block#a7a298@0.2", arch, o and z); m.pierced(0, L, z, top, -0.2, "block#a7a298@0.2", arch, o and z, -1)
            if o: m.reveal(arch, z, -0.2, 0, STUD)
        p = KIT.slab(f"{name}.roof", x0 - 0.15, y0 - 0.15, x1 + 0.15, y1 + 0.15, top + 0.2, 0.2, "steelDeck", 9, "membrane#cfcabd@0.3", GALV, kind="roof", edge=DARK, inside=False, supports=",".join(f), need=0.4)


SCAFFOLD = (-27.2, -21.2, -16.3, -18.3)  # x of both ends, y of the wall side and of the outer side


def scaffold():
    """The tall stair at the north-west corner: tube frames, board decks, an orange net, a way in at every floor."""
    x0, x1, y0, y1 = SCAFFOLD; land_, mid = 1.2, (y0 + y1) / 2; stops = Z[3:8] + [LOW]; below = {"s": None, "n": None}
    def frames(tag, x, z0, z1, k, sup, ground=False):
        """Two uprights at the edge people cross, a braced frame at the far one. On the ground both ends stay open."""
        names = []; h = z1 - z0; low = max(z0, 2.0)
        for i, a in enumerate(x):
            if i == (0 if tag == "s" else 1) and not ground:
                p = KIT.panel(f"sf.{tag}{k}.{i}", "column", "steelColumn", (a, (y0 + y1) / 2, z0 + h / 2), math.pi / 2, 0, (y0 - y1, h, 0.07), k if sup else 0, supports=sup[i] if sup else None, health=220); m = p.mesh((a, 0, 0)); names.append(p.name)
                for y in (y0 - 0.04, y1 + 0.04): m.tube(m_(y, low), m_(y, z1), 0.03, GALV, 5, caps=False)
                for z in [low + 0.3 + 1.1 * j for j in range(int((z1 - low - 0.2) / 1.1) + 1)]: m.beam(m_(y0 - 0.04, z), m_(y1 + 0.04, z), 0.035, 0.035, GALV, caps=False)
                m.beam(m_(y0 - 0.04, low + 0.3), m_(y1 + 0.04, z1 - 0.3), 0.03, 0.03, GALV, caps=False); continue
            pair = []
            for j, y in enumerate((y0 - 0.04, y1 + 0.04)):
                p = KIT.panel(f"sf.{tag}{k}.{i}{'ab'[j]}", "column", "steelColumn", (a, y, (z0 + z1) / 2), 0, 0, (0.07, h, 0.07), k if sup else 0, supports=sup[i] if sup else None, health=220); pair.append(p.name); p.mesh((a, y, 0)).tube((0, 0, low), (0, 0, z1), 0.03, GALV, 5, caps=False)
            m = p.mesh((a, 0, 0)); m.beam((0, y0, z1 - 0.1), (0, y1, z1 - 0.1), 0.035, 0.035, GALV, caps=False); names.append(",".join(pair))
        return names
    m_ = lambda y, z: (y, 0, z)  # along the turned panel, whose x is the building's y
    def deck(name, a, b, z, k, sup):
        p = KIT.slab(name, a, y1, b, y0, z, 0.1, "woodFloor", k, None, None, inside=False, supports=",".join(sup), need=0.5); m = p.mesh((0, 0, 0)); n = 7
        for i in range(n): v = y1 + (y0 - y1) * i / n; m.box((a, v + 0.01, z - 0.05), (b, v + (y0 - y1) / n - 0.01, z), PLY if (i + k) % 3 else LUMBER)
        m.box((a, y1, z - 0.1), (b, y1 + 0.06, z - 0.05), GALV); m.box((a, y0 - 0.06, z - 0.1), (b, y0, z - 0.05), GALV)
        return p
    def flight(name, foot, head, k, sup, out):
        p, m, c = ramp(name, foot, head, 0.92, k, "steel#8e9396@0.25", "steelDeck", 0.08, supports=sup, need=0.5); n = max(6, round((head[2] - foot[2]) / 0.2))
        for i in range(n):
            t = (i + 0.5) / n; q = [foot[j] + (head[j] - foot[j]) * t for j in range(3)]; m.beam((q[0], q[1] - 0.44, q[2] + 0.045), (q[0], q[1] + 0.44, q[2] + 0.045), 0.24, 0.03, GALV)
        e = 0.44 * out
        for h in (0.55, 1.05): m.beam((foot[0], foot[1] + e, foot[2] + h), (head[0], head[1] + e, head[2] + h), 0.04, 0.04, YELLOW)
        for t in (0.0, 0.5, 1.0): q = [foot[j] + (head[j] - foot[j]) * t for j in range(3)]; m.beam((q[0], q[1] + e, q[2]), (q[0], q[1] + e, q[2] + 1.07), 0.04, 0.04, YELLOW, up=(1, 0, 0))
    lane = (y1 + 0.5, y0 - 0.5); g = land(x1 - land_ - 3.6, lane[0]) + 0.05
    south, north = (x1 - 0.06, x1 - land_ + 0.06), (x0 + land_ - 0.06, x0 + 0.06)
    s = frames("s", south, 0.3, stops[0] - 0.1, 3, None); d = deck("sd3", x1 - land_, x1, stops[0], 3, s); below = d.name
    flight("sg", (x1 - land_ - 3.6, lane[1], g), (x1 - land_, lane[1], stops[0]), 3, below, 1); n = None
    rail("sr3.e", (x1 - 0.03, y1), (x1 - 0.03, y0), stops[0], 3, below); rail("sr3.w", (x1 - land_, y1 + 0.03), (x1, y1 + 0.03), stops[0], 3, below)
    for i, (a, b) in enumerate(zip(stops, stops[1:])):
        k = 4 + i; h = (a + b) / 2; n = frames("n", north, 0.3 if i == 0 else last - 0.1, h - 0.1, k - 1, n, i == 0); last = h
        e = deck(f"sm{k}", x0, x0 + land_, h, k, n); s = frames("s", south, a - 0.1, b - 0.1, k, s); d2 = deck(f"sd{k}", x1 - land_, x1, b, k, s)
        flight(f"sa{k}", (x1 - land_, lane[0], a), (x0 + land_, lane[0], h), k, below, -1); flight(f"sb{k}", (x0 + land_, lane[1], h), (x1 - land_, lane[1], b), k, e.name, 1)
        rail(f"sm{k}.e", (x0 + 0.03, y1), (x0 + 0.03, y0), h, k, e.name); rail(f"sm{k}.w", (x0, y1 + 0.03), (x0 + land_, y1 + 0.03), h, k, e.name)
        rail(f"sr{k}.e", (x1 - 0.03, y1), (x1 - 0.03, y0), b, k, d2.name)
        rail(f"sr{k}.w", (x1 - land_, y1 + 0.03), (x1, y1 + 0.03), b, k, d2.name)
        if k == 8: rail(f"sr{k}.n", (x1 - land_ + 0.03, y1), (x1 - land_ + 0.03, mid), b, k, d2.name)
        below = d2.name


def riser():
    """Boards on tubes in the pipe hole: four short climbs per floor for anyone with hands."""
    x0, y0, x1, y1 = RISER
    for k in range(3, 7):
        sup = carriers(k, [(x0 - 0.4, y0 - 0.4), (x1 + 0.4, y1 + 0.4)] if k > 3 else [(x0 + 0.3, y0 + 0.3), (x1 - 0.3, y1 - 0.3)])
        for i, (a, b, h) in enumerate(((x0 + 0.03, x0 + 1.28, 1.47), (x1 - 1.28, x1 - 0.03, 2.94))):
            legs = []
            for j, y in enumerate((y0 + 0.12, y1 - 0.12)):
                p = KIT.panel(f"rs{k}.{i}.{j}", "column", "steelColumn", ((a + b) / 2, y, Z[k] + (h - 0.08) / 2), 0, 0, (b - a, h - 0.08, 0.06), k, supports=sup, health=160); m = p.mesh(((a + b) / 2, y, Z[k]), True); w = (b - a) / 2 - 0.05; legs.append(p.name)
                for x in (-w, w): m.tube((x, 0, 0), (x, 0, h - 0.08), 0.028, GALV, 5, caps=False)
                for z in (0.15, h - 0.25): m.beam((-w, 0, z), (w, 0, z), 0.035, 0.035, GALV, caps=False)
                m.beam((-w, 0, 0.15), (w, 0, h - 0.25), 0.03, 0.03, GALV, caps=False)
            p = KIT.slab(f"rs{k}.{i}.deck", a, y0 + 0.05, b, y1 - 0.05, Z[k] + h, 0.08, "woodFloor", k + 1, None, None, inside=True, supports=",".join(legs), need=0.5); m = p.mesh((0, 0, 0), True); n = 5
            for q in range(n): u = a + (b - a) * q / n; m.box((u + 0.01, y0 + 0.05, Z[k] + h - 0.05), (u + (b - a) / n - 0.01, y1 - 0.05, Z[k] + h), PLY if q % 2 else LUMBER)


def edges():
    """Yellow rails along every raw edge people could fall from."""
    for k in range(4, 9):
        for i, (a, b) in enumerate((((3.5, 4.52), (0.05, 4.52)), ((-0.05, 4.52), (-3.5, 4.52)), ((-3.5, -14.77), (-0.05, -14.77)), ((0.05, -14.77), (3.5, -14.77)))):
            if i == 1 and k in (5, 7): continue  # on 5 taken out for a delivery and not put back, on 7 the loading deck begins
            c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); rail(f"slot{k}.{i}", a, b, Z[k], k, carriers(k, [c]))
    x0, y0, x1, y1 = wellhole(OPEN, 1, 2)
    for k in range(2, 8):
        for i, (a, b) in enumerate((((x0 - 0.06, y0), (x0 - 0.06, y1 - 1.3)), ((x1 + 0.06, y1 - 1.3), (x1 + 0.06, y0)), ((x1, y0 - 0.06), (x0, y0 - 0.06)))): rail(f"open{k}.{i}", a, b, Z[k], k, carriers(k, [((a[0] + b[0]) / 2 + (-0.4, 0.4, 0)[i], (a[1] + b[1]) / 2 - (0, 0, 0.4)[i])]), shown=False)
    pts = [(33.3, -13.2), (33.0, -5.4), (32.9, 2.0), *CURVE[1:], (1.6, 26.95), (-6.5, 21.4), (-14.5, 16.0), (-16.7, 18.15), (-22.4, 14.2), (-27.9, 10.25), (-27.9, 9.0)]
    n = 0
    for a, b in zip(pts, pts[1:]):
        l = math.dist(a, b); m = max(1, math.ceil(l / 4.6))
        for i in range(m):
            p, q = [tuple(a[j] + (b[j] - a[j]) * t for j in (0, 1)) for t in (i / m, (i + 1) / m)]; d = ((q[0] - p[0]), (q[1] - p[1])); e = math.hypot(*d); o = (-d[1] / e * 0.1, d[0] / e * 0.1); p, q = (p[0] + o[0], p[1] + o[1]), (q[0] + o[0], q[1] + o[1])
            rail(f"terrace.{n}", p, q, Z[3], 3, carriers(3, [((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)])); n += 1
    x0, y0, x1, y1 = DROP
    for i, (a, b) in enumerate((((x0, y0 - 0.06), (x1, y0 - 0.06)), ((x1 + 0.06, y1), (x1 + 0.06, 3.6)), ((x1, y1 + 0.06), (x0, y1 + 0.06)), ((x0 - 0.06, y0), (x0 - 0.06, y1)))): rail(f"drop.{i}", a, b, Z[1], 1, carriers(1, [((a[0] + b[0]) / 2 + (0, 0.4, 0, -0.4)[i], (a[1] + b[1]) / 2 + (-0.4, 0, 0.4, 0)[i])]), shown=False)
    for k in range(4, 8):
        x0, y0, x1, y1 = RISER; rail(f"riser{k}", (x0 - 0.06, y1), (x0 - 0.06, y0), Z[k], k, carriers(k, [(x0 - 0.4, (y0 + y1) / 2)]), shown=False)


def ways():
    """The slopes: barrow ramp to the terrace, hall ramp to the gallery, the steel stair into the plant room, sills to the ground."""
    # Terrace, from the west: four lengths of scaffold board on frames.
    a, b = (30.0, -26.6), (30.0, -13.25); g = land(*a) + 0.06; n = 4
    pts = [(a[0], a[1] + (b[1] - a[1]) * i / n, g + (Z[3] - g) * i / n) for i in range(n + 1)]; legs = None
    for i, (p, q) in enumerate(zip(pts, pts[1:])):
        top = q[2] - 0.16
        if i < n - 1:
            c = KIT.panel(f"barrow.l{i}", "column", "steelColumn", (q[0], q[1], (0.2 + top) / 2 - 0.3), 0, 0, (2.3, top - 0.2 + 0.6, 0.08), 0, health=260); m = c.mesh((q[0], q[1], 0)); lo = land(q[0], q[1]) - 0.1
            for x in (-1.1, 0, 1.1): m.tube((x, 0, lo), (x, 0, top), 0.03, GALV, 5, caps=False)
            for z in (lo + 0.4, top - 0.15): m.beam((-1.1, 0, z), (1.1, 0, z), 0.035, 0.035, GALV, caps=False)
            m.beam((-1.1, 0, lo + 0.4), (1.1, 0, top - 0.15), 0.03, 0.03, GALV, caps=False)
        sup = [s for s in (legs, c.name if i < n - 1 else carriers(3, [(30.0, -13.0)])) if s]; r, m, _ = ramp(f"barrow.{i}", p, q, 2.3, i + 1, PLY, supports=",".join(sup), need=0.6); legs = c.name
        for j in range(6): t = (j + 0.5) / 6; s = [p[k] + (q[k] - p[k]) * t for k in range(3)]; m.beam((s[0] - 1.1, s[1], s[2] + 0.015), (s[0] + 1.1, s[1], s[2] + 0.015), 0.05, 0.03, LUMBER)
        for e in (-1.12, 1.12):
            for h in (0.55, 1.05): m.beam((p[0] + e, p[1], p[2] + h), (q[0] + e, q[1], q[2] + h), 0.04, 0.04, YELLOW)
            for t in (0.02, 0.5): s = [p[k] + (q[k] - p[k]) * t for k in range(3)]; m.beam((s[0] + e, s[1], s[2]), (s[0] + e, s[1], s[2] + 1.07), 0.04, 0.04, YELLOW, up=(0, 1, 0))
    # The hall: a wide timber ramp up to the gallery along the lime green wall.
    a, m1, b = (25.6, 10.2, Z[1]), (18.6, 10.2, (Z[1] + Z[2]) / 2), (11.6, 10.2, Z[2])
    for i, (p, q) in enumerate(((a, m1), (m1, b))):
        sup = [carriers(1, [p[:2]])] if i == 0 else [f"hallramp.l1"]
        for j, x in enumerate((q[0] + 0.1,) if i == 0 else (15.1,)):
            z = q[2] if i == 0 else (p[2] + q[2]) / 2; c = KIT.panel(f"hallramp.l{1 if i == 0 else 2}", "wall", "studSiding", (x, 10.2, (Z[1] + z - 0.15) / 2), math.pi / 2, 0, (2.4, z - 0.15 - Z[1], 0.12), 0, supports=None); m = c.mesh((x, 10.2, Z[1])); h = z - 0.15 - Z[1]; sup.append(c.name)
            for u in (-1.1, -0.4, 0.4, 1.1): m.box((u - 0.045, -0.045, 0), (u + 0.045, 0.045, h), LUMBER, "z-")
            m.box((-1.15, -0.05, h - 0.12), (1.15, 0.05, h), LUMBER); m.beam((-1.1, 0.05, 0.2), (1.1, 0.05, h - 0.2), 0.03, 0.09, LUMBER, up=(0, 0, 1)); m.beam((-1.1, -0.05, h - 0.2), (1.1, -0.05, 0.2), 0.03, 0.09, LUMBER, up=(0, 0, 1))
        r, m, _ = ramp(f"hallramp.{i}", p, q, 2.4, 1 + i, PLY, supports=",".join(s for s in sup if s), need=0.5)
        for j in range(9): t = (j + 0.5) / 9; s = [p[k] + (q[k] - p[k]) * t for k in range(3)]; m.beam((s[0], s[1] - 1.15, s[2] + 0.015), (s[0], s[1] + 1.15, s[2] + 0.015), 0.05, 0.03, LUMBER)
        for h in (0.55, 1.05): m.beam((p[0], p[1] + 1.17, p[2] + h), (q[0], q[1] + 1.17, q[2] + h), 0.04, 0.09, LUMBER)
        for t in (0.03, 0.35, 0.68, 0.97): s = [p[k] + (q[k] - p[k]) * t for k in range(3)]; m.beam((s[0], s[1] + 1.17, s[2]), (s[0], s[1] + 1.17, s[2] + 1.07), 0.05, 0.09, LUMBER, up=(1, 0, 0))
    # The plant room, through the hole the machines went in by.
    foot, head = (19.3, 2.5, Z[0]), (25.0, 2.5, Z[1])
    ROOM.stairs("dropstair", foot, head, 1.5, 0, "steel#8e9396@0.25", under=DARK, open_sides=(1,), build="steelDeck", stringer=DARK, rail={"top": YELLOW, "bars": YELLOW, "steel": True}, steps=23)
    # Boards from the slabs down to the gravel, where the ground is not quite there.
    for name, a, b, wide in (("sill.w", (-10.1, -20.4), (-10.1, -16.0), 2.4), ("sill.s", (25.4, -17.6), (25.4, -13.25), 1.8), ("sill.n", (-29.6, 13.7), (-26.5, 11.45), 1.6)):
        p, m, _ = ramp(name, (*a, land(*a) + 0.03), (*b, Z[2]), wide, 0 if name != "sill.w" else 0, PLY, thick=0.12, need=0)


def backfill():
    """Gravel put back over the trench round the lowest storeys. What you see is the ground as it was; what you stand on is this."""
    n = 0
    for x0, y0, x1, y1 in ((-28.2, -21.8, 3.7, -16.1), (-3.55, -16.1, 3.55, -14.9), (3.4, -32.0, 23.6, -26.6), (-2.6, -32.0, 3.4, -21.8), (23.6, -32.0, 29.2, -21.0), (23.6, -21.0, 37.6, -17.2), (23.6, -17.2, 37.6, -13.4), (-39.0, -21.8, -33.4, 5.0), (-33.4, -21.8, -28.2, -12.9), (-33.4, -0.7, -28.1, 5.0), (-34.0, 5.0, -28.1, 13.6), (-13.6, 17.2, -3.4, 25.6), (37.6, -17.0, 42.4, 14.5)):
        nx, ny = max(1, round((x1 - x0) / 5.4)), max(1, round((y1 - y0) / 4.0))
        for i in range(nx):
            for j in range(ny):
                q = [(x0 + (x1 - x0) * u / nx, y0 + (y1 - y0) * v / ny) for u, v in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
                spots = [(q[0][0] + (q[2][0] - q[0][0]) * u / 4, q[0][1] + (q[2][1] - q[0][1]) * v / 4) for u in range(5) for v in range(5)]
                if max(land(*s) - land(*s, AFTER) for s in spots) < 0.08: continue
                for part in [q] if not any(inside(BASE, *s) for s in q) else [r for r in outside(q)]:
                    if abs(area2(part)) < 0.3: continue
                    # The plane that fits the old ground best over this piece.
                    pts = [(*s, land(*s)) for s in spots if gap(part, *s) < 0.4] or [(*s, land(*s)) for s in part]; mx, my, mz = (sum(p[a] for p in pts) / len(pts) for a in range(3)); sxx = sum((p[0] - mx) ** 2 for p in pts) + 1e-6; syy = sum((p[1] - my) ** 2 for p in pts) + 1e-6; sxy = sum((p[0] - mx) * (p[1] - my) for p in pts); sxz = sum((p[0] - mx) * (p[2] - mz) for p in pts); syz = sum((p[1] - my) * (p[2] - mz) for p in pts); det = sxx * syy - sxy * sxy
                    gx, gy = ((sxz * syy - syz * sxy) / det, (syz * sxx - sxz * sxy) / det) if det > 0.5 else (0, 0); at = lambda x, y: mz + gx * (x - mx) + gy * (y - my) + 0.04
                    c = (sum(p[0] for p in part) / len(part), sum(p[1] for p in part) / len(part)); top = at(*c) - 0.5; foot = min(0.3, top - 0.5)
                    KIT.panel(f"pier{n}", "column", "concrete", (*c, (foot + top) / 2), 0, 0, (0.8, top - foot, 0.8), 0, health=65535); FILL.append((part, tilted(f"fill{n}", [(*p, at(*p)) for p in part], 0.45, "slab", 0, supports=f"pier{n}", need=0.4, health=65535))); n += 1
    bare = [(x, y) for x in range(-44, 45) for y in range(-36, 34) if land(x, y) - land(x, y, AFTER) > 0.35 and not inside(BASE, x, y) and not inside(COURT, x, y) and not any(gap(r, x, y) < 0.05 for r, _ in FILL)]
    if bare: raise ValueError(f"no backfill over the trench at {bare}")


FILL = []
COURT = [(23.0, -13.0), (38.0, -13.0), (38.0, 13.0), (31.0, 24.0), (20.0, 26.0)]  # the sunken yard in the south-east stays open
_HULL = cells(grow(BASE, -0.02), 60)


def outside(poly):
    """What is left of a piece of ground outside the building."""
    row = [poly]
    for h in _HULL: row = [q for p in row for q in without(p, h)]
    return row


def everything():
    """Bottom up, because each level looks for the columns under it."""
    KIT.info.update(name="Sima Hall", eave=27.4, ridge=30.1, storeys=8, cuts=[{"outline": [list(p) for p in ring], "top": round(top + 2, 2)} for ring, top in CUTS])
    plans = [PLANT, CELLAR, UPPER, BASE, TOWER, TOWER, TOWER, TOWER]
    columns()
    for k, ring in enumerate(plans): slab(k, "", ring, holes(k))
    slab(8, "", clip(TOWER, -1, 0, 19.2), holes(8)[1:], over="membrane#b9b4a6@0.4", kind="floor"); slab(8, "l", clip(TOWER, 1, 0, -19.2), holes(8)[:1], z=LOW, over="membrane#b9b4a6@0.4")
    core("ns", NORTH_CORE, 0, 8, LOW); core("ss", SOUTH_CORE, 0, 8); core("os", OPEN, 1, 7)
    shafts(); cores(); stairheads(); scaffold(); riser(); edges(); ways(); backfill()
