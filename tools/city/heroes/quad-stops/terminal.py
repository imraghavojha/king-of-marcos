"""The big stop beside the garage: one tile roof over two floors, broad steps to sit on between them, the shuttle desk and the clock."""
import math

import modern
import plant as pl
import signs
from heraldry import hang, sandbags, standard
from modern import PANE, cabinet, fridge, leaves
from plant import BLACK, BRASS, GREEN, GREY, IRON, PAPER, RED, STEEL, WHITE, YELLOW
from shell import Front, rnd
from shops import monitor, mug, papers
from stop import BEAM, CAP, KERB, OAK, PAVE, SIGN, STONE, apron, cart, hoops, jars, newsbox, pole, rucksack, sacks, slats

PI = math.pi; LOW = -1.9; SET = "occupied"; CREAM = "plaster#d6cdb6@0.2"
KU0, KU1, KV0, KV1, KH = 4.5, 8.5, -1.7, 1.9, 2.6  # the desk


def ground(o): return o.dig(-9.1, 0.9, 9.6, 4.2, -0.02) + o.dig(-9.1, -4.2, 9.1, 0.9, LOW - 0.02) + o.dig(4.5, -1.7, 8.6, 1.9, LOW)


def clock(m, at, n, r, size, hour=11, minute=52):
    """A white dial with bars for hours; `at(u, v, o)` from its middle."""
    ring = lambda k, o: [at(k * math.cos(i * PI / 12), k * math.sin(i * PI / 12), o) for i in range(24)]
    m.face(ring(size, 0.004), BLACK, n); m.face(ring(size * 0.92, 0.008), "paint#f3ecd8@0.05!0.35", n); hand = lambda t, a, b, w, o: m.beam(at(a * math.sin(t), a * math.cos(t), o), at(b * math.sin(t), b * math.cos(t), o), w, 0.006, BLACK, up=n)
    [hand(i * PI / 6, size * (0.66 if i % 3 == 0 else 0.74), size * 0.86, size * (0.09 if i % 3 == 0 else 0.05), 0.011) for i in range(12)]; hand((hour + minute / 60) * PI / 6, -size * 0.12, size * 0.5, size * 0.09, 0.016); hand(minute * PI / 30, -size * 0.15, size * 0.78, size * 0.06, 0.022); m.face([at(size * 0.07 * math.cos(i * PI / 4), size * 0.07 * math.sin(i * PI / 4), 0.027) for i in range(8)], RED, n)


def shell(o):
    """Floors, steps, posts, beams, the roof with its clock."""
    kit, s = o.kit, o.street
    o.pad(-9.1, 0.9, KU0, 4.2, deep=0.7, cut=3.5); o.pad(KU0, KV1, 9.6, 4.2, deep=0.7, cut=3.0); o.pad(KU1, 0.3, 9.6, KV1, deep=0.7, cut=3.0); o.pad(-9.1, -4.2, 9.1, KV0, LOW, 0.6, "concrete#a79f90@0.5", cut=3.1)
    for k in range(5):  # seats, with boards on every other one
        top = LOW * (k + 1) / 6; v1 = 0.9 - 0.52 * k; v0 = v1 - 0.52
        for i, (a, b) in enumerate(((-8.8, -5.05), (-5.05, -1.3), (1.3, KU0))):
            def draw(m, a=a, b=b, top=top, v0=v0, v1=v1, k=k):
                m.box((a, v0, LOW - 0.4), (b, v1, top), STONE, "z- y+"); m.box((a, v0 - 0.02, top - 0.05), (b, v0 + 0.02, top + 0.001), CAP, "y+")
                if k % 2: [m.box((a + 0.25, v0 + 0.06 + j * 0.13, top), (b - 0.25, v0 + 0.17 + j * 0.13, top + 0.035), OAK, "z-") for j in range(3)]
            o.solid(f"seat{k}.{i}", a, v0, b, v1, LOW - 0.4, top, draw, "floor", "limestone")
    for u0, u1 in ((-9.1, -8.8),):
        for j, (v0, v1, z) in enumerate(((-1.7, -0.4, -0.85), (-0.4, 0.9, 0.1))): o.solid(f"cheek{j}", u0, v0, u1, v1, LOW - 0.4, z, lambda m, v0=v0, v1=v1, z=z: (m.box((u0, v0, LOW - 0.4), (u1, v1, z), STONE, "z-"), m.box((u0 - 0.03, v0 - 0.02, z), (u1 + 0.03, v1 + 0.02, z + 0.08), CAP, "z-")))
    s.steps(o.P(0, KV0, LOW), o.P(0, 0.9, 0), 2.6, 11, CAP, KERB); s.pipe_rail(o.P(1.24, -1.75, LOW), o.P(1.24, 0.95, 0), high=0.95)
    posts = {}
    for i, u in enumerate((-8.3, -2.9, 2.9, 8.75)):
        for j, v in enumerate((-3.75, 3.75)):
            z = LOW if j == 0 else 0.0
            def draw(m, u=u, v=v, z=z): m.box((u - 0.36, v - 0.36, z - 0.4), (u + 0.36, v + 0.36, z + 0.7), STONE, "z-"); m.box((u - 0.4, v - 0.4, z + 0.7), (u + 0.4, v + 0.4, z + 0.8), CAP); m.box((u - 0.25, v - 0.25, z + 0.8), (u + 0.25, v + 0.25, 2.7), STONE, "z- z+"); m.box((u - 0.31, v - 0.31, 2.7), (u + 0.31, v + 0.31, 2.85), CAP)
            o.solid(f"pier{i}{j}", u - 0.36, v - 0.36, u + 0.36, v + 0.36, z - 0.4, 2.85, draw, "column", "limestone"); posts[i, j] = f"{o.tag}.pier{i}{j}"
    fall = 1.9 / 4.45; under = lambda v: 5.05 - abs(v) * fall - 0.27; all_ = lambda *k: ",".join(posts[p] for p in k)
    for j, v in enumerate((-3.75, 3.75)):
        def beam(m, v=v, sg=(-1, 1)[j]):
            m.box((-9.1, v - 0.13, 2.85), (9.1, v + 0.13, 3.13), BEAM)
            for i in range(19): u = -9 + i; t = min(1, max(0, (9.6 - abs(u)) / 4.5)); top = 4.45 * (1 - t); m.beam((u, sg * 4.42, under(4.42)), (u, sg * max(0.02, top), under(max(0.02, top))), 0.08, 0.15, BEAM)
            for u in (-8.3, -2.9, 2.9, 8.75): [m.beam((u, v, 2.3), (u + q * 0.55, v, 2.86), 0.12, 0.12, BEAM) for q in (-1, 1) if abs(u + q * 0.55) < 9.1]
        o.solid(f"beam{j}", -9.1, v - 0.13, 9.1, v + 0.13, 2.85, 3.13, beam, "rail", "woodPost", supports=all_(*((i, j) for i in range(4))))
    for i, u in enumerate((-2.9, 2.9), 1):
        def truss(m, u=u):
            m.box((u - 0.11, -3.75, 2.86), (u + 0.11, 3.75, 3.12), BEAM); m.beam((u, 0, 3.1), (u, 0, 4.75), 0.16, 0.16, BEAM, up=(1, 0, 0)); m.box((u - 0.15, -0.14, 2.78), (u + 0.15, 0.14, 2.86), IRON)
            for g in (-1, 1): m.beam((u, g * 0.05, 3.2), (u, g * 2.1, under(2.1) - 0.1), 0.12, 0.12, BEAM); m.beam((u, g * 3.75, 3.1), (u, 0, 4.72), 0.16, 0.2, BEAM)
        o.solid(f"truss{i}", u - 0.11, -3.75, u + 0.11, 3.75, 2.86, 3.12, truss, "rail", "woodPost", supports=all_((i, 0), (i, 1)))
    made = o.hip("roof", -9.6, -4.45, 9.6, 4.45, 3.15, 5.05, 4.5, (all_((1, 0), (2, 0)), all_((1, 1), (2, 1)), all_((0, 0), (0, 1)), all_((3, 0), (3, 1))))
    def lantern(m):
        m.box((-0.75, -0.75, 4.55), (0.75, 0.75, 6.25), "planks#8c6844@0.35", "z-"); m.box((-0.85, -0.85, 5.0), (0.85, 0.85, 5.1), BEAM); m.box((-0.9, -0.9, 6.25), (0.9, 0.9, 6.33), BEAM); tip = (0, 0, 7.15); q = [(-1.02, -1.02, 6.33), (1.02, -1.02, 6.33), (1.02, 1.02, 6.33), (-1.02, 1.02, 6.33)]
        for a, b in zip(q, q[1:] + q[:1]): m.face([a, b, tip], "clayTile#bf6f46@0.35", ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1.0)); m.tube(a, tip, 0.05, "clayTile#a4573a@0.45", 6)
        m.face(q, BEAM, (0, 0, -1)); m.tube((0, 0, 7.1), (0, 0, 8.0), 0.02, IRON, 6); pl.ball(m, (0, 0, 7.3), 0.09, BRASS, 10, 5); m.beam((-0.45, 0, 7.75), (0.5, 0, 7.75), 0.012, 0.03, IRON); m.face([(0.5, 0.004, 7.65), (0.72, 0.004, 7.77), (0.5, 0.004, 7.88)], IRON, (0, 1, 0)); m.face([(0.5, -0.004, 7.65), (0.72, -0.004, 7.77), (0.5, -0.004, 7.88)], IRON, (0, -1, 0))
        for w, h_ in ((((-0.45, 0.05), (-0.2, 0.05), (-0.18, 0.12), (0.02, 0.12), (0.04, 0.05), (0.12, 0.05), (0.12, 0.2), (0.2, 0.28), (0.18, 0.4), (0.13, 0.35), (0.06, 0.35), (0.02, 0.4), (0.0, 0.26), (-0.36, 0.25), (-0.42, 0.33)), 1),): [m.face([(a, g * 0.006, 7.75 + b * h_) for a, b in w], IRON, (0, g, 0)) for g in (-1, 1)]  # a cat with a short tail
        for f in ((1, 0), (-1, 0), (0, 1), (0, -1)): r = (-f[1], f[0]); clock(m, lambda u, v, k, f=f, r=r: (f[0] * (0.75 + k) + r[0] * u, f[1] * (0.75 + k) + r[1] * u, 5.68 + v), (*f, 0), r, 0.48)
    o.solid("lantern", -0.75, -0.75, 0.75, 0.75, 4.55, 6.3, lantern, "rail", "woodPost", supports=made[0][len(made[0]) // 2].name)
    for u in (-5.6, 0.0, 5.9):  # shades under the ridge
        for v, z in ((2.6, 2.75), (-2.9, 2.2)):
            if u == 0.0 and v < 0: continue
            m = o.on(next(p for p in kit.panels if p.name == f"{o.tag}.beam{int(v > 0)}")); m.tube((u, v, z + 0.18), (u, v, under(v)), 0.012, BLACK, 5, caps=False); m.lathe([(0.3, 0.0), (0.25, 0.1), (0.08, 0.2), (0.0, 0.24)], (u, v, z), "paint#3f5b4c@0.3", 14); m.lathe([(0.0, 0.19), (0.08, 0.18), (0.24, 0.09), (0.295, 0.0)], (u, v, z), WHITE, 14); pl.ball(m, (u, v, z + 0.07), 0.06, "paint#fff0cf@0!0.9", 8, 4); o.light(u, v, z - 0.1, 2300, 13)


def desk(h, o):
    """The shuttle desk: a room of four metres by three and a half with two doors and a hatch over the steps."""
    kit = h.kit; z0 = o.z; FR = "paint#4b3527@0.3"
    def glass(cols):
        def fill(front, p, arch, box, storey):
            q = front.f.panel(f"{p.name}w", box[0], box[2], box[1], box[3], "glass", 0.06, storey, kind="window", out=-0.08); m = front.f.mesh(q); x0, a, x1, c = box; m.box((x0, -0.115, a), (x1, -0.105, c), PANE, "x- x+ z- z+")
            for i in range(cols + 1): u = x0 + (x1 - x0) * i / cols; u = min(max(u, x0 + 0.03), x1 - 0.03); m.box((u - 0.03, -0.14, a), (u + 0.03, -0.08, c), FR)
            for k in (a, c - 0.06): m.box((x0, -0.14, k), (x1, -0.08, k + 0.06), FR)
        return fill
    def hatch(front, p, arch, box, storey): m = front.f.mesh(p); m.box((box[0] - 0.1, -0.2, box[1] - 0.05), (box[2] + 0.1, 0.24, box[1]), OAK); m.box((box[0], -0.16, box[3] - 0.22), (box[2], -0.02, box[3]), STEEL, "z+"); [m.box((box[0], -0.165, box[3] - 0.2 + i * 0.05), (box[2], -0.015, box[3] - 0.19 + i * 0.05), IRON) for i in range(4)]
    win = lambda at, w, cols=2: dict(at=at, w=w, sill=z0 + 1.0, h=1.3, fill=glass(cols), ledge=CAP); door = lambda at: dict(at=at, w=1.0, sill=z0 + 0.005, h=2.15, door=True, fill=leaves(1, None, FR, deep=0.1), ledge=KERB)
    wall = lambda name, a, c, cuts, holes: Front(kit, f"{o.tag}.{name}", o.T(*a), o.T(*c), [z0 + LOW - 0.4, z0, z0 + KH], [0, 0], cuts, thick=0.2, out=STONE, into=CREAM, holes=holes, mitre=(1, 1))
    w, d = KU1 - KU0, KV1 - KV0
    f = {"road": wall("road", (KU0, KV1), (KU1, KV1), [0, 1.6, w], [door(0.85), win(2.8, 1.9)]), "end": wall("end", (KU1, KV1), (KU1, KV0), [0, 1.75, d], [door(1.0), win(2.65, 1.2, 1)]), "low": wall("low", (KU1, KV0), (KU0, KV0), [0, w / 2, w], [win(1.05, 1.5), win(2.95, 1.5)]), "hatch": wall("hatch", (KU0, KV0), (KU0, KV1), [0, 2.3, d], [dict(at=1.2, w=1.5, sill=z0 + 1.05, h=1.15, fill=hatch, ledge=OAK, ledge_out=False)])}
    o.solid("floor", KU0 + 0.05, KV0 + 0.05, KU1 - 0.05, KV1 - 0.05, -0.25, 0.005, lambda m: m.face([(KU0 + 0.19, KV0 + 0.19, 0.005), (KU1 - 0.19, KV0 + 0.19, 0.005), (KU1 - 0.19, KV1 - 0.19, 0.005), (KU0 + 0.19, KV1 - 0.19, 0.005)], "tileFloor#8d8f82@0.35", (0, 0, 1)), "floor", "slab", True, supports=f"{o.tag}.low.0.0")
    m = o.solid("lid", KU0 - 0.06, KV0 - 0.06, KU1 + 0.06, KV1 + 0.06, KH, KH + 0.14, lambda m: m.box((KU0 - 0.06, KV0 - 0.06, KH), (KU1 + 0.06, KV1 + 0.06, KH + 0.14), BEAM), "roof", "drywall", supports=f"{o.tag}.low.1.0,{o.tag}.road.1.1"); o.on(kit.panels[-1], True).face([(KU0 + 0.19, KV0 + 0.19, KH - 0.002), (KU1 - 0.19, KV0 + 0.19, KH - 0.002), (KU1 - 0.19, KV1 - 0.19, KH - 0.002), (KU0 + 0.19, KV1 - 0.19, KH - 0.002)], "planks#c2a473@0.2", (0, 0, -1))
    for u in (5.6, 7.4): q = o.on(kit.panels[-1], True); q.box((u - 0.5, 0.0, KH - 0.07), (u + 0.5, 0.2, KH - 0.004), WHITE, "z+"); q.face([(u - 0.46, 0.03, KH - 0.072), (u + 0.46, 0.03, KH - 0.072), (u + 0.46, 0.17, KH - 0.072), (u - 0.46, 0.17, KH - 0.072)], "paint#fff6e2@0!1.2", (0, 0, -1)); o.light(u, 0.1, KH - 0.25, 750, 6, "room", "#fff0d6")
    m = f["road"].at(2.8); at, n, r = signs.frame(m, 2.8, 0.0, z0 + 2.3 + 0.04, (0, 1), 2.0, 0.26, BEAM, SIGN, 0.04, 0.02); m.text("SHUTTLE DESK", at(0, 0.07, 0.003), 0.12, PAPER, 0.006, right=(-1, 0, 0), fit=1.8)
    I = lambda name, *a, **k: o.put(name, *a, **{"outside": False, "build": "woodDoor", **k})
    # The counter under the hatch.
    def counter(m, w, d, hh): q = -hh / 2; m.box((-w / 2, -d / 2 + 0.04, q), (w / 2, d / 2, hh / 2 - 0.04), "planks#8a6840@0.3", "z- z+"); m.box((-w / 2 - 0.02, -d / 2, hh / 2 - 0.04), (w / 2 + 0.02, d / 2, hh / 2), OAK); [m.box((-w / 2 + 0.06 + i * (w - 0.08) / 4, -d / 2 + 0.02, q + 0.1), (-w / 2 + 0.02 + (i + 1) * (w - 0.08) / 4, -d / 2 + 0.04, hh / 2 - 0.1), "planks#9c7748@0.3") for i in range(4)]; t = hh / 2; papers(m, 0.35, 0.02, t, 4, 5); mug(m, -0.1, -0.1, t, SIGN); m.box((0.62, -0.12, t), (0.88, 0.1, t + 0.07), BLACK, "z-"); m.box((0.65, -0.1, t + 0.07), (0.85, 0.0, t + 0.2), BLACK); m.box((0.67, -0.103, t + 0.1), (0.83, -0.1, t + 0.18), "paint#6f9a7a@0!0.5"); [m.box((-0.95 + i * 0.12, 0.05, t + 0.01), (-0.86 + i * 0.12, 0.08, t + 0.2), ("paint#7d9a5a@0.1", "paint#c9a24a@0.1", SIGN, "paint#5d7f9a@0.1")[i]) for i in range(4)]
    I("counter", 4.95, -0.5, 2.1, 0.44, 0.005, 1.0, (1, 0), counter)
    def table(m, w, d, hh):
        t = hh / 2; m.box((-w / 2, -d / 2, t - 0.04), (w / 2, d / 2, t), OAK); [m.box((u, -d / 2 + 0.05, -t), (u + 0.04, d / 2 - 0.03, t - 0.04), GREY, "z- z+") for u in (-w / 2 + 0.03, w / 2 - 0.07)]; m.box((-w / 2 + 0.07, d / 2 - 0.06, -0.1), (w / 2 - 0.07, d / 2 - 0.04, t - 0.04), GREY); monitor(m, -0.55, 0.1, t, 0.2, True); monitor(m, 0.05, 0.14, t, -0.1, True); m.box((-0.45, -0.22, t), (0.0, -0.07, t + 0.02), BLACK, "z-"); mug(m, 0.32, -0.12, t, "paint#c9a24a@0.2"); papers(m, 0.65, -0.05, t, 9, 5)
        m.box((0.45, 0.13, t), (0.75, 0.3, t + 0.13), "paint#2b2f33@0.2", "z-"); m.tube((0.7, 0.24, t + 0.13), (0.7, 0.24, t + 0.5), 0.004, BLACK, 4); m.tube((0.52, 0.12, t + 0.03), (0.52, 0.05, t + 0.03), 0.02, BLACK, 7); m.lathe([(0.06, 0), (0.05, 0.02), (0.012, 0.05), (0.012, 0.2), (0.035, 0.22), (0.035, 0.27), (0, 0.29)], (0.35, 0.15, t), BLACK, 10)
    I("table", 6.7, -1.14, 1.9, 0.7, 0.005, 0.76, (0, 1), table); modern.office_chair(o.floor("floor"), 6.35, -0.3, 0.005, PI + 0.4, "canvas#5b2230@0.35")
    I("files", 7.0, 1.44, 1.35, 0.45, 0.005, 1.0, (0, -1), cabinet(3, 3)); I("fridge", 8.0, 1.42, 0.55, 0.5, 0.005, 0.86, (0, -1), fridge())
    m = o.on(next(p for p in kit.panels if p.name.endswith(".fridge")), True); m.box((7.82, 1.3, 0.87), (8.05, 1.55, 1.2), BLACK); m.lathe([(0.05, 0), (0.07, 0.05), (0.06, 0.13), (0.05, 0.13)], (7.94, 1.22, 0.9), "paint#5a3a26@0.1", 9); [mug(m, 8.16, 1.3 + i * 0.12, 0.87, (WHITE, RED, GREEN)[i]) for i in range(3)]
    # On the walls: keys of the buses, the map, the round of the drivers, coats, what was left on the seats.
    q = o.solid("keys", 8.22, -1.42, 8.3, -1.12, 1.3, 1.98, None, "rail", "woodDoor", True, supports=f"{o.tag}.end.1.1")
    q.box((8.24, -1.42, 1.3), (8.3, -1.12, 1.98), "planks#5b3f2a@0.25")
    for j in range(5):
        for i in range(2): v, z = -1.34 + i * 0.14, 1.9 - j * 0.125; q.tube((8.24, v, z), (8.21, v, z), 0.004, BRASS, 5); (i * 2 + j) % 5 and (q.box((8.212, v - 0.012, z - 0.06), (8.218, v + 0.012, z), BRASS), q.box((8.21, v - 0.022, z - 0.1), (8.22, v + 0.022, z - 0.055), (RED, YELLOW, GREEN, WHITE)[(i + j) % 4]))
    q = o.solid("rota", 4.7, 0.8, 4.76, 1.6, 1.15, 2.2, None, "rail", "woodDoor", True, supports=f"{o.tag}.hatch.1.1"); at, n, r = signs.frame(q, 4.7, 1.2, 1.15, (1, 0), 0.8, 1.05); signs.timetable(q, at, n, r, 0.8, 1.05, "DRIVERS", "LAST WEEK OF THE YEAR", 5, 4, "ALL BUSES IN THE GARAGE")
    def lost(m, w, d, hh):
        for z in (-hh / 2 + 0.05, 0.02): m.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.025), GREY)
        [m.box((a, c, -hh / 2), (a + 0.03, c + 0.03, hh / 2), GREY, "z-") for a in (-w / 2, w / 2 - 0.03) for c in (-d / 2, d / 2 - 0.03)]; t = 0.045; m.lathe([(0.11, 0), (0.12, 0.05), (0.09, 0.13), (0, 0.15)], (-0.18, 0, t), RED, 10); m.lathe([(0.035, 0), (0.035, 0.18), (0.02, 0.21), (0.02, 0.24), (0, 0.24)], (0.03, 0.02, t), "paint#4f8f9a@0.2", 9); m.box((0.1, -0.12, t), (0.24, 0.1, t + 0.05), "canvas#c9a24a@0.3", "z-"); [m.tube((-0.2 + i * 0.07, -0.1 + 0.03 * i, -hh / 2 + 0.1), (-0.16 + i * 0.09, 0.1, hh / 2 + 0.05), 0.022, ("canvas#2b3f5a@0.2", "canvas#7a2a30@0.2", BLACK)[i], 6) for i in range(3)]; rucksack_ = -hh / 2 + 0.24; m.lathe([(0, -0.16), (0.11, -0.16), (0.12, 0), (0.05, 0.16), (0, 0.16)], (0.14, 0, rucksack_), "canvas#6a7a3f@0.4", 8); at, n, r = signs.frame(m, 0, -d / 2, hh / 2 - 0.1, (0, -1), 0.46, 0.13, STEEL, PAPER, 0.01, 0.01); m.text("LOST AND FOUND", at(0, 0.04, 0.003), 0.045, "paint#2e2a28@0.1", 0.001, right=r, fit=0.42)
    I("lost", 8.12, -0.55, 0.62, 0.32, 0.005, 1.0, (-1, 0), lost)
    return f


def furniture(h, o):
    kit, s = h.kit, h.street
    def board(m):  # hangs from the truss, to be read from both ends
        [m.tube((-2.9, v, 2.55), (-2.9, v, 2.9), 0.014, IRON, 5) for v in (0.9, 2.9)]; m.box((-2.98, 0.6, 1.98), (-2.82, 3.2, 2.62), BLACK)
        for f in (-1, 1):
            at, n, r = signs.frame(m, -2.9 + f * 0.08, 1.9, 1.99, (f, 0), 2.56, 0.62, BLACK, "paint#1d2420@0.1", 0.01, 0.02); m.text("LINE", at(-1.0, 0.48, 0.003), 0.07, YELLOW, 0.002, right=r, fit=0.4); m.text("TO", at(-0.35, 0.48, 0.003), 0.07, YELLOW, 0.002, right=r, fit=0.4); m.text("LEAVES", at(0.85, 0.48, 0.003), 0.07, YELLOW, 0.002, right=r, fit=0.6)
            for j, (a, b, c) in enumerate((("10", "THE SQUARE", "NO BUS"), ("21", "POST ROAD", "NO BUS"), ("41", "ONLY UPHILL", "ON FOOT"))): z = 0.34 - j * 0.13; [m.text(t, at(u, z, 0.003), 0.075, "paint#f0a13a@0!0.9", 0.002, right=r, fit=w) for t, u, w in ((a, -1.0, 0.3), (b, -0.15, 1.1), (c, 0.85, 0.65))]
    o.solid("board", -2.98, 0.6, -2.82, 3.2, 1.98, 2.62, board, "rail", "metalSheet", supports=f"{o.tag}.truss1")
    for i, (u, v, f, w) in enumerate(((-6.0, 3.35, (0, -1), 2.4), (6.9, 3.45, (0, -1), 2.4), (5.9, -3.62, (0, 1), 2.2))): o.put(f"slats{i}", u, v, w, 0.46, LOW if v < 0 else 0, 0.85, f, slats)
    def case(m, w, d, hh): q = -hh / 2; [m.box((u - 0.05, -0.05, q - 0.1), (u + 0.05, 0.05, hh / 2), BEAM, "z-") for u in (-w / 2 + 0.05, w / 2 - 0.05)]; m.beam((-w / 2 - 0.1, 0, hh / 2 + 0.03), (w / 2 + 0.1, 0, hh / 2 + 0.03), 0.34, 0.05, BEAM); wx, _, wz = kit.world(o.P(-4.2, 2.8)); at, n, r = signs.frame(m, 0, -0.03, q + 0.8, (0, -1), w - 0.1, 1.15); signs.campus_map(m, at, n, r, w - 0.1, 1.15, (wx, wz)); at, n, r = signs.frame(m, -0.42, 0.03, q + 0.8, (0, 1), 0.78, 1.15); signs.timetable(m, at, n, r, 0.78, 1.15, "BOBCAD SHUTTLE", "NORTH LBJ GARAGE", 5, 5); at, n, r = signs.frame(m, 0.42, 0.03, q + 0.8, (0, 1), 0.78, 1.15, BEAM, SIGN); [m.text(t, at(0, 0.88 - i * 0.17, 0.003), k, c, 0.002, right=r, fit=0.66) for i, (t, k, c) in enumerate((("LINE 10", 0.13, YELLOW), ("THE SQUARE", 0.07, PAPER), ("LINE 21", 0.13, YELLOW), ("POST ROAD", 0.07, PAPER), ("LINE 41", 0.13, YELLOW)))]
    o.put("case", -4.2, 2.8, 1.75, 0.16, 0, 2.05, (-1, 0), case); s.bin(*o.T(-7.6, 3.3), o.z); s.bin(*o.T(4.0, 3.3), o.z); s.pot(*o.T(-8.3, 1.4), o.z, 0.4); s.pot(*o.T(4.02, 1.4), o.z, 0.36)
    o.put("news", 1.75, 3.45, 0.5, 0.42, 0, 1.15, (0, -1), newsbox("paint#7a2a30@0.35")); o.put("news2", 2.3, 3.45, 0.42, 0.42, 0, 1.1, (0, -1), newsbox("paint#2f5a6a@0.35")); o.put("pole", -7.0, 4.05, 0.1, 0.1, 0, 2.9, (0, -1), pole("LBJ GARAGE", "10 21 41"), build="steelColumn", kind="column")
    def vending(tone, title, glass):
        def draw(m, w, d, hh):
            q = -hh / 2; m.box((-w / 2, -d / 2, q + 0.05), (w / 2, d / 2, hh / 2), tone, "z-"); y = -d / 2; m.box((w / 2 - 0.2, y - 0.012, 0.0), (w / 2 - 0.06, y, 0.45), BLACK, "y+"); m.box((w / 2 - 0.17, y - 0.016, 0.3), (w / 2 - 0.09, y - 0.012, 0.36), "paint#7fd08a@0!0.8"); m.box((-w / 2 + 0.08, y - 0.01, q + 0.15), (w / 2 - 0.25, y, q + 0.36), BLACK, "y+")
            if glass:
                m.box((-w / 2 + 0.06, y - 0.006, q + 0.48), (w / 2 - 0.25, y, hh / 2 - 0.28), "paint#26302e@0.1", "y+"); r = rnd(4)
                for j in range(5):
                    m.box((-w / 2 + 0.06, y - 0.03, q + 0.52 + j * 0.21), (w / 2 - 0.25, y - 0.006, q + 0.53 + j * 0.21), STEEL)
                    for i in range(6):
                        if next(r) < 0.35: continue
                        u = -w / 2 + 0.11 + i * (w - 0.4) / 5.4; m.box((u - 0.035, y - 0.026, q + 0.53 + j * 0.21), (u + 0.035, y - 0.008, q + 0.67 + j * 0.21), (RED, YELLOW, "paint#3f7a9a@0.1", GREEN, "paint#d58a2c@0.1")[(i + j * 2) % 5], "y+")
            else: m.lathe([(0.03, 0), (0.11, 0.03), (0.12, 0.35), (0.05, 0.5), (0.045, 0.58), (0, 0.58)], (-0.1, y + 0.07, -0.25), "paint#f3ecd8@0.05", 14)
            m.text(title, (-0.0, y - 0.002, hh / 2 - 0.2), 0.12, PAPER, 0.004, fit=w - 0.16)
        return draw
    o.put("snacks", 5.4, -2.12, 0.95, 0.74, LOW, 1.85, (0, -1), vending("paint#33424a@0.3", "SNACKS", True), build="metalSheet"); o.put("drinks", 6.45, -2.12, 0.95, 0.74, LOW, 1.85, (0, -1), vending("paint#8a2a26@0.3", "COLD MILK", False), build="metalSheet")
    o.light(5.9, -2.8, LOW + 1.2, 260, 4, "walk", "#e8f0ff"); o.put("bikes", -5.9, -3.38, 3.2, 1.5, LOW, 0.85, (0, -1), hoops(4, ((-1.05, "paint#2f6a7a@0.3", 0.1), (0.95, "paint#b5482f@0.3", -0.08))), build="railing", kind="rail")
    def repair(m, w, d, hh): q = -hh / 2; m.box((-0.12, -0.08, q), (0.12, 0.08, hh / 2), "paint#c96a2c@0.3", "z-"); m.tube((0, -0.05, hh / 2 - 0.18), (0, -0.45, hh / 2 - 0.12), 0.03, BLACK, 8); m.box((-0.05, -0.5, hh / 2 - 0.2), (0.05, -0.42, hh / 2 - 0.04), BLACK); m.text("FIX IT", (0, -0.081, 0.15), 0.07, PAPER, 0.002, fit=0.2); [(m.tube((-0.09 + i * 0.045, -0.085, 0.05), (-0.09 + i * 0.045, -0.095, -0.35), 0.003, STEEL, 4), m.tube((-0.09 + i * 0.045, -0.095, -0.35), (-0.09 + i * 0.045, -0.095, -0.52), 0.011, (RED, STEEL, BLACK, YELLOW, STEEL)[i], 5)) for i in range(5)]; m.tube((0.3, 0, q), (0.3, 0, q + 0.62), 0.028, STEEL, 8); m.tube((0.16, 0, q + 0.64), (0.44, 0, q + 0.64), 0.018, BLACK, 7)
    o.put("repair", -8.6, -1.98, 0.5, 0.4, LOW, 1.45, (1, 0), repair, build="steelColumn")
    # Left on the steps by those who waited for the last bus.
    z = LOW * 2 / 6 + 0.035; m = o.on(next(p for p in kit.panels if p.name == f"{o.tag}.seat1.0")); [m.box((-6.9 + 0.01 * k, 0.05 + 0.01 * k, z + k * 0.04), (-6.65 + 0.01 * k, 0.24, z + 0.036 + k * 0.04), (SIGN, "paint#2f5a6a@0.2", "paint#c9a24a@0.2")[k], "z-") for k in range(3)]; [m.lathe([(0.03, 0), (0.042, 0.1), (0.038, 0.1), (0, 0.02)], (u, 0.1, z), PAPER, 9) for u in (-7.4, -7.25)]
    o.put("bag", 3.4, -0.42, 0.36, 0.34, LOW * 3 / 6, 0.5, (0, -1), rucksack, build="woodDoor")
    def guitar(m, w, d, hh): m.lathe([(0, -0.05), (0.2, -0.05), (0.21, 0.05), (0, 0.05)], (-0.35, 0, 0), BLACK, 14); m.lathe([(0, -0.05), (0.15, -0.05), (0.16, 0.05), (0, 0.05)], (-0.08, 0, 0), BLACK, 14); m.box((0.0, -0.07, -0.045), (0.62, 0.07, 0.045), BLACK); m.box((-0.2, -0.21, -0.02), (-0.12, -0.17, 0.02), BRASS)
    o.put("guitar", -3.4, -0.94, 1.2, 0.42, LOW * 4 / 6 + 0.035, 0.1, (0, -1), guitar, supports=f"{o.tag}.seat3.1")
    # Where the ground falls away along the road: a low wall with grasses. Ramps at the far end, for both floors.
    def box(m):
        m.box((2.3, 4.2, -1.4), (9.6, 4.6, 0.42), STONE, "z-"); m.box((2.26, 4.16, 0.42), (9.64, 4.64, 0.5), CAP); r = rnd(8)
        for i in range(90): u, a, l = 2.5 + 6.9 * next(r), 6.28 * next(r), 0.3 + 0.35 * next(r); v = 4.4 + 0.1 * (next(r) - 0.5); m.face([(u - 0.012, v, 0.5), (u + 0.012, v, 0.5), (u + 0.18 * math.cos(a), v + 0.12 * math.sin(a), 0.5 + l)], ("canvas#8d9a55@0.3", "canvas#b8a45c@0.3", "canvas#6f8347@0.3")[i % 3], (math.sin(i), math.cos(i), 0.3)); m.face([(u + 0.012, v, 0.5), (u - 0.012, v, 0.5), (u + 0.18 * math.cos(a), v + 0.12 * math.sin(a), 0.5 + l)], "canvas#7f8c4c@0.3", (-math.sin(i), -math.cos(i), 0.3))
    o.solid("box", 2.3, 4.2, 9.6, 4.6, -1.4, 0.5, box)
    apron(o, "road", (-9.1, 4.2), (2.2, 4.2), 1.8); apron(o, "north", (-9.1, 0.9), (-9.1, 4.2), 1.8); apron(o, "low", (9.1, -4.2), (-9.1, -4.2), 1.5, "concrete#a79f90@0.5", LOW); apron(o, "lowend", (-9.1, -4.2), (-9.1, -1.7), 1.5, "concrete#a79f90@0.5", LOW)
    s.ramp(o.P(9.6, 2.7, 0), o.P(15.6, 2.7, o.g(15.6, 2.7) + 0.05), 2.4, PAVE, 1.2); s.ramp(o.P(9.1, -2.95, LOW), o.P(13.4, -2.95, o.g(13.4, -2.95) + 0.05), 2.4, "concrete#a79f90@0.5", 0.9)
    [s.pipe_rail(o.P(9.7, v, 0), o.P(15.4, v, o.g(15.6, 2.7) + 0.08), high=0.95, set_=None) for v in (1.45,)]; s.pipe_rail(o.P(9.55, 0.35), o.P(9.55, 1.4), high=0.95); s.pipe_rail(o.P(8.6, 0.35), o.P(9.5, 0.35), high=0.95)


def halt(h, o):
    """The army's carters rest here, and what the toll takes in kind is sorted."""
    kit, s = h.kit, h.street; own = lambda name, *a, **k: o.put(f"occ.{name}", *a, **{"set_": SET, "build": "woodDoor", **k})
    own("cart", -1.2, -3.35, 4.2, 1.5, LOW, 1.5, (0, -1), cart); own("jars", 3.0, -2.05, 1.6, 0.42, LOW, 1.0, (0, -1), jars); own("sacks0", -2.4, 3.4, 1.5, 0.6, 0, 0.8, (0, -1), sacks, build="concrete"); own("sacks1", -6.0, 1.32, 1.4, 0.55, 0, 0.8, (0, 1), sacks, build="concrete"); x, y, z = o.P(-11.2, 5.2, o.g(-11.2, 5.2)); sandbags(s, x, y, z, o.turn + PI / 2, 2.2); x, y, z = o.P(-4.6, -5.6, o.g(-4.6, -5.6)); sandbags(s, x, y, z, o.turn, 2.8); standard(kit, s, o.P(-9.6, -4.9, o.g(-9.6, -4.9)), 3.8, SET, ground=True)
    for u in (-5.6, 0.0): hang(kit, f"{o.tag}.occ.banner{u:.0f}", o.P(u, -3.9, 2.95), 1.0, 1.9, o.turn + PI, f"{o.tag}.beam0", 0, SET, int(u) % 7)
    def fire(m, w, d, hh): m.lathe([(0.24, hh / 2 - 0.3), (0.36, hh / 2 - 0.05), (0.38, hh / 2), (0.33, hh / 2), (0.3, hh / 2 - 0.1), (0, hh / 2 - 0.12)], (0, 0, 0), IRON, 12); [m.tube((0.3 * math.cos(a), 0.3 * math.sin(a), hh / 2 - 0.2), (0.38 * math.cos(a), 0.38 * math.sin(a), -hh / 2), 0.02, IRON, 5) for a in (0.5, 2.6, 4.7)]; [m.lathe([(0.05, 0), (0.07, 0.08), (0.0, 0.32 + 0.05 * (i % 3))], (0.17 * math.cos(i * 1.3), 0.17 * math.sin(i * 1.3), hh / 2 - 0.12), ("paint#ff8a2a@0!1.6", "paint#ffc04a@0!1.6")[i % 2], 6) for i in range(5)]
    own("fire", -3.75, -3.45, 0.76, 0.76, LOW, 0.9, (0, -1), fire, build="metalSheet"); o.light(-3.75, -3.45, LOW + 1.35, 2400, 12, SET, "#ff8a3c")


def build(h, o):
    shell(o); desk(h, o); furniture(h, o); halt(h, o); p = o.place
    p("Outside", "Big stop, upper floor", -2, 2, 0, "from the road; board and map"); p("Outside", "Big stop, lower floor", 0, -3, LOW, "beside the garage; vending machines"); p("Outside", "Big stop, broad steps", -4, 0.2, LOW / 3, "to sit on, and cover"); p("Shuttle desk", "Shuttle desk", 6.4, 0.5, 0.01, "two doors and a hatch over the steps"); p("Outside", "Clock over the ridge", 0, 0, 5.7, "four dials, stopped at 11.52"); p("Occupation: set `occupied`", "Carters' halt", 0, -3.6, LOW, "cart, jars, sacks, fire")
