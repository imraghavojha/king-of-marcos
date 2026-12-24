"""South Admissions from outside: porch and balcony, terrace, chimney, the skip under its chute, the fence round the site, the annex dock."""
import math

import pieces as P
from lab import *  # noqa: F401,F403
from roofs import downpipes

STONE, TRIM, CONC, PAVE = "concrete#c9bd9f@0.55", "paint#e6e2d6@0.4", "concrete#b9b1a2@0.5", "concrete#b3a890@0.6"
RAILW = {"top": "paint#e6e2d6@0.4", "bars": "paint#ddd8ca@0.45"}; IS = {"top": "steel#5a5e60@0.4", "bars": "steel#4c5052@0.4", "steel": True}
CARD = ("canvas#a5814f@0.25", "canvas#b08d5b@0.3", "canvas#967446@0.35"); SKIP, HP = "paint#b98a2c@0.55", math.pi / 2


def around(n, spots, most=4.7):
    """Bays round openings that stand where they stand: joints halfway between them, long blank ends cut off."""
    c = [q[0] for q in spots]; cuts = [0.0, *((p + q) / 2 for p, q in zip(c, c[1:])), n]; out = []
    for (at, o), a, z in zip(spots, cuts, cuts[1:]):
        half = o["w"] / 2 + 0.35; lo = a if at - a < most / 2 else at - max(half, 1.6); hi = z if z - at < most / 2 else at + max(half, 1.6)
        for u, v in ((a, lo),):
            k = math.ceil((v - u) / most - 0.02); out += [(u + (v - u) * i / k, u + (v - u) * (i + 1) / k, None) for i in range(k)] if v - u > 0.02 else []
        out.append((lo, hi, dict(o, at=at)))
        if z - hi > 0.02: k = math.ceil((z - hi) / most - 0.02); out += [(hi + (z - hi) * i / k, hi + (z - hi) * (i + 1) / k, None) for i in range(k)]
    return out


def bay(plain, f, k, i, s0, s1, lo, hi, o, *r):
    p = plain(f, k, i, s0, s1, lo, hi, o, *r); m = f.mesh(p); c = o.get("at", (s0 + s1) / 2) if o else 0; hole = o and (c - o["w"] / 2 - 0.13, lo + o.get("sill", 0) - 0.12, c + o["w"] / 2 + 0.13, lo + o.get("sill", 0) + o["h"] + 0.13)
    if f.name[0] in "ab":  # the annex: a band of concrete under the windows, a deep white edge to the roof
        m.box((s0, 0, hi - 0.5), (s1, 0.62, hi + 0.04), "paint#d9d6ca@0.45", "x- x+"); m.box((s0, 0, lo - 0.12), (s1, 0.04, lo + 0.06), "concrete#aaa394@0.55", "x- x+ y-")
        if hole and not o.get("door"):  # painted boards over and under each window, between two white posts
            a, c = hole[0] + 0.05, hole[2] - 0.05; [m.upright([(a, z0), (c, z0), (c, z1), (a, z1)], 0.02, tone) for z0, z1, tone in ((lo + 0.06, hole[1] - 0.02, "paint#58807c@0.5"), (hole[3] - 0.13, hi - 0.5, "paint#4d716e@0.5"))]; [m.box((u - 0.05, 0, lo + 0.06), (u + 0.05, 0.09, hi - 0.5), "paint#d9d6ca@0.45", "y- z- z+") for u in (a, c)]; [m.box((a + (c - a) * j / 3 - 0.02, 0, lo + 0.06), (a + (c - a) * j / 3 + 0.02, 0.04, hole[1] - 0.02), "paint#d9d6ca@0.45", "y- z- z+") for j in (1, 2)]
        P.drips(m, s0, s1, lo - 0.12, f"{f.name}{s0:.1f}", 0.7, ("concrete#8f8776@0.8",)); return p
    if lo < 2 and f.name != "gn":
        x, y, _ = f.point((s0 + s1) / 2, 0.3, 0); P.courses(m, f, s0, s1, max(lo - 1.6, LAND(x, y) - 0.2), hi - 0.05, hole, "concrete#a2967a@0.6")
        if hi > 4: m.box((s0, 0, hi - 0.1), (s1, 0.07, hi + 0.12), TRIM, "x- x+ y-")
        P.drips(m, s0, s1, hi - 0.12, f"{f.name}{s0:.1f}", 0.9, ("concrete#b3a684@0.9", "concrete#ab9d7c@0.9"), hole)
    elif 4 < lo < 5 and hi < 7.2:
        for u in ([0.0] if s0 < 0.01 else []) + ([f.length - 0.14] if s1 > f.length - 0.01 else []): m.box((u, 0, lo), (u + 0.14, 0.035, hi), TRIM, "y- z- z+")
        m.box((s0, 0, hi - 0.2), (s1, 0.04, hi), TRIM, "x- x+ y- z+")
        if o and o["w"] == 1.05 and o["h"] > 1.5:  # shutters, one or two of them gone
            for q in (-1, 1):
                if (int(s0 * 7) + q) % 5 == 0: continue
                u = c + q * (o["w"] / 2 + 0.34); m.box((u - 0.21, 0.0, lo + 0.76), (u + 0.21, 0.045, lo + 2.6), "paint#38493f@0.45", "y-"); [m.box((u - 0.17, 0.045, lo + 0.84 + j * 0.21), (u + 0.17, 0.06, lo + 0.98 + j * 0.21), "paint#46594d@0.45", "y- z-") for j in range(8)]
        P.drips(m, s0, s1, lo + 0.5, f"{f.name}{s0:.1f}", 0.5, ("lapSiding#c9c2ad@0.8", "lapSiding#bfb79f@0.8"), hole)
    return p


def outdoors(p): p.meshes = {(o, False, t): m for (o, _, t), m in p.meshes.items()}; return p


def carton(m, x, y, z, w=0.42, d=0.32, h=0.3, turn=0.0, k=0, open_=False):
    """A cardboard box: tape along the top and a label, or flaps standing open."""
    t = P.Turned(m, (x, y, z), turn); c = CARD[k % 3]; a, e = w / 2, d / 2; t.box((-a, -e, 0), (a, e, h), c, "z-" + (" z+" if open_ else ""))
    if open_:
        t.face([(-a, -e, h - 0.05), (a, -e, h - 0.05), (a, e, h - 0.05), (-a, e, h - 0.05)], ("paint#e9e4d4@0.1", "canvas#7b2a22@0.2", "canvas#4a3a2a@0.3")[k % 3], (0, 0, 1))
        for q in (-1, 1): [t.face([(q * a, -e, h), (q * a, e, h), (q * (a + 0.11), e * 0.96, h + 0.07), (q * (a + 0.11), -e * 0.96, h + 0.07)], c, (0, 0, n)) for n in (1, -1)]; [t.face([(-a, q * e, h), (a, q * e, h), (a * 0.96, q * (e + 0.09), h - 0.06), (-a * 0.96, q * (e + 0.09), h - 0.06)], c, (0, q * n, n)) for n in (1, -1)]
    else: t.face([(-a, -0.025, h + 0.003), (a, -0.025, h + 0.003), (a, 0.025, h + 0.003), (-a, 0.025, h + 0.003)], "paint#c9b27c@0.1", (0, 0, 1))
    if k % 2 == 0: t.face([(-0.09, -e - 0.004, h * 0.4), (0.09, -e - 0.004, h * 0.4), (0.09, -e - 0.004, h * 0.8), (-0.09, -e - 0.004, h * 0.8)], "paint#e9e4d4@0.1", (0, -1, 0))


def down(s, land, x, y, dx, dy, z, wide, tone=CONC, rails=0.0, deep=0.4):
    """Steps from the edge (x, y) of a level z to the ground that way, up or down, as many as it takes."""
    run = 0.6
    for _ in range(6): g = land(x + dx * run, y + dy * run); n = max(1, round(abs(z - g) / 0.16)); run = max(0.35, 0.33 * n)
    if abs(z - g) < 0.1: return
    foot, head = ((x + dx * run, y + dy * run, g), (x, y, z)) if g < z else ((x, y, z), (x + dx * run, y + dy * run, g)); s.steps(foot, head, wide, n + 1, tone, deep=deep)
    if rails: [s.pipe_rail((foot[0] - dy * o * rails, foot[1] + dx * o * rails, foot[2]), (head[0] - dy * o * rails, head[1] + dx * o * rails, head[2])) for o in (-1, 1)]


def chimney(g):
    kit = g["kit"]; E, U = g["E"], g["U"]; y = 3.95; x0, x1 = E - 0.02, E + 0.85; last = None; z0 = -1.2
    for i, (z1, w) in enumerate(((3.9, 1.8), (7.1, 1.5), (10.6, 1.1))):
        d = x1 - x0 if i < 2 else 0.8; cx = x0 + d / 2; p = kit.panel(f"chimney.{i}", "column", "limestone", (cx, y, (z0 + z1) / 2), HP, 0, (w, z1 - z0, d), i, supports=last); m = P.Held(p); m.box((x0, y - w / 2, z0), (x0 + d, y + w / 2, z1), STONE, "z- z+")
        for j in range(int((z1 - max(z0, -0.6)) / 0.44)): zz = max(z0, -0.6) + 0.3 + j * 0.44; m.box((x0, y - w / 2 - 0.004, zz - 0.009), (x0 + d + 0.004, y + w / 2 + 0.004, zz + 0.009), "concrete#a2967a@0.6", "z- z+ x-")
        m.box((x0 - (0 if i < 2 else 0.08), y - w / 2 - 0.08, z1 - 0.02), (x0 + d + 0.08, y + w / 2 + 0.08, z1 + 0.14), "concrete#b7aa8a@0.6"); last = p.name; z0 = z1
    m.box((x0 + 0.15, y - 0.35, 10.72), (x0 + 0.65, y + 0.35, 10.9), "clayTile#8a5a3f@0.6", "z- z+"); m.face([(x0 + 0.15, y - 0.35, 10.8), (x0 + 0.65, y - 0.35, 10.8), (x0 + 0.65, y + 0.35, 10.8), (x0 + 0.15, y + 0.35, 10.8)], P.SOOT, (0, 0, 1))


def build(g):
    kit, b, s, crew, land, raw = (g[k] for k in ("kit", "b", "s", "CREW", "land", "raw")); G, U, Q, N, S, E, W, X0, Y0 = (g[k] for k in ("G", "U", "Q", "N", "S", "E", "W", "X0", "Y0")); r = crew.rnd
    chimney(g); rail = lambda n, a, c, z, st=1, look=RAILW, **m: outdoors(b.rail(f"o.{n}", a, c, z, st, 1.0, look, **m))
    # The porch: a deck on stone piers and wooden posts, the balcony on top.
    x0, x1, y1, zb = 0.44, 5.8, 11.6, U; s.pad(x0, N, x1, y1, G, 1.6, "planks#8d8371@0.55", STONE)
    posts = []
    for i, (x, y) in enumerate(((x0 + 0.25, y1 - 0.25), (2.05, y1 - 0.25), (4.2, y1 - 0.25), (x1 - 0.25, y1 - 0.25), (x0 + 0.25, N + 1.9), (x1 - 0.25, N + 1.9))):
        p = kit.panel(f"porch.{i}", "column", "woodPost", (x, y, (G + zb - 0.25) / 2), 0, 0, (0.3, zb - 0.25 - G, 0.3), 0); m = p.mesh((x, y, 0)); m.box((-0.24, -0.24, G), (0.24, 0.24, G + 0.85), STONE, "z-"); m.box((-0.28, -0.28, G + 0.85), (0.28, 0.28, G + 0.93), "concrete#b7aa8a@0.6"); m.box((-0.12, -0.12, G + 0.93), (0.12, 0.12, zb - 0.45), TRIM, "z- z+"); m.box((-0.17, -0.17, zb - 0.45), (0.17, 0.17, zb - 0.25), TRIM); posts.append(p.name)
    xs, ys = (x0 - 0.15, (x0 + x1) / 2, x1 + 0.15), (N, 9.5, y1 + 0.15)
    for i in range(2):
        for j in range(2):
            sup = {(0, 0): "porch.0,porch.4,mn.0.2", (1, 0): "porch.3,porch.5,mn.0.2", (0, 1): "porch.0,porch.1,porch.4", (1, 1): "porch.2,porch.3,porch.5"}[i, j]; sup = ",".join(n for n in sup.split(",") if any(p.name == n for p in kit.panels)); p = kit.slab(f"balcony.{i}{j}", xs[i], ys[j], xs[i + 1], ys[j + 1], zb, 0.25, "woodFloor", 1, "planks#8d8371@0.55", "planks#cfd6cf@0.35", edge=TRIM, inside=False, supports=sup); b.floors.append((xs[i], ys[j], xs[i + 1], ys[j + 1], zb, p))
    for n, a, c, sup in (("b1", (x0, N + 0.02), (x0, y1), "balcony.00,balcony.01"), ("b2", (x0, y1), (3.12, y1), "balcony.01"), ("b3", (3.12, y1), (x1, y1), "balcony.11"), ("b4", (x1, y1), (x1, N + 0.02), "balcony.10,balcony.11")): rail(n, a, c, zb, supports=sup)
    for n, a, c in (("p1", (x0 + 0.02, N + 2.2), (x0 + 0.02, y1 - 0.5)), ("p2", (x1 - 0.02, y1 - 0.5), (x1 - 0.02, N + 0.1)), ("p3", (x0 + 0.5, y1 - 0.06), (1.8, y1 - 0.06)), ("p4", (4.45, y1 - 0.06), (x1 - 0.5, y1 - 0.06))): rail(n, a, c, G, 0)
    down(s, land, 3.1, y1, 0, 1, G, 2.1, STONE, 1.0)
    xr = -5.4; zr = land(xr, N + 1.1); s.ramp((xr, N + 1.0, zr), (x0, N + 1.0, G), 1.5, CONC); s.pipe_rail((xr, N + 1.7, zr), (x0 + 0.02, N + 1.7, G)); crew.lamp(3.1, 9.6, zb - 0.6, "#ffd9a0", 420, 8, "porch"); m = b.on(3.1, 9.6, G); m = P.Held(next(p for p in kit.panels if p.name == "balcony.01")); m.lathe([(0.0, -0.12), (0.13, -0.05), (0.15, 0.0)], (3.1, 9.6, zb - 0.27), "paint#fff0cf@0!0.7", 9)
    # What was carried out last night and waits on the porch.
    for i, (x, y, t) in enumerate(((1.1, 8.3, 0.1), (1.0, 8.95, -0.1), (5.2, 8.4, 0.05))): m = crew.thing("porchboxes", x, y, G, 0.55, 0.5, 0.95, 0, t, build="woodDoor", inside=False); [carton(m, 0.03 * ((j * 7 + i) % 3 - 1), 0, j * 0.31, 0.5, 0.42, 0.3, 0.12 * ((j + i) % 3 - 1), i + j, j == 2 and i == 1) for j in range(3)]
    # The terrace: flagstones, a low wall, steps to the lawn.
    s.pad(W + 0.06, -12.5, 5.8, S, G, 2.6, PAVE, STONE, cut=4.3); lo = min(land(W, -12.5), 0.2) - 0.4
    for a, c in (((W + 0.2, S - 0.05), (W + 0.2, -12.35)), ((W + 0.2, -12.35), (0.2, -12.35)), ((3.0, -12.35), (5.66, -12.35)), ((5.66, -12.35), (5.66, S - 0.05))): s.wall([a, c], lo, G + 0.55, 0.32, STONE, "concrete#b7aa8a@0.6", step=3.2)
    down(s, land, 1.6, -12.5, 0, -1, G, 2.6, STONE); s.bench(-1.2, -11.6, G, 0.0); s.pot(5.0, -9.2, G); s.pot(-1.9, -9.0, G)
    # Back doors: the kitchen to the east, the wing to the west.
    y = N - 12.6; s.pad(E, y - 1.0, E + 1.5, y + 1.0, G, 2.2, CONC, CONC); down(s, land, E + 1.5, y, 1, 0, G, 1.6, CONC, 0.75)
    y = Y0 + 6.4; s.pad(X0 - 1.6, y - 1.1, X0, y + 1.1, G, 1.4, CONC, CONC); down(s, land, X0 - 1.6, y, -1, 0, G, 2.0, CONC, deep=0.3)
    for y in (-2.6, 0.9): z = land(E + 1.3, y); P.cooler(crew, E + 1.6, y, z + 0.1, 0, HP); s.pad(E + 0.6, y - 1.4, E + 2.7, y + 1.4, z + 0.1, 0.5, CONC, CONC)
    clearing(g, rail); annex(g, rail)
    for name, at in (("me", [0.3, 15.4]), ("mw", [0.3]), ("ww", [0.2, 14.8])):
        f = next(q for sh in (g["main"], g["wing"]) for q in sh.facades if q.name == name)
        if name != "mw": [downpipes(f, [a], land(*f.point(a, 0.5)[:2]) - 0.1, 6.6 if name == "me" else 3.7, kit, TRIM) for a in at]


def junk(m, r, w, d, z, n=26):
    """What fills a skip: boards, doors, a chair, boxes, carpet, a drawer."""
    for i in range(n):
        u, v, t = r.uniform(-w / 2 + 0.5, w / 2 - 0.5), r.uniform(-d / 2 + 0.3, d / 2 - 0.3), r.uniform(0, 3.1); q = P.Turned(m, (u, v, z + r.uniform(-0.15, 0.25)), t); k = i % 7
        if k in (0, 1): q.beam((-0.9, 0, 0), (0.9, 0.1, r.uniform(0.0, 0.5)), 0.12, 0.03, r.choice(("lumber#a88658@0.4", "paint#dcd7c8@0.5", "planks#6d4a2f@0.4")))
        elif k == 2: q.beam((-0.5, 0, 0.1), (0.6, 0, 0.45), 0.7, 0.04, "paint#e0dccd@0.45")
        elif k == 3: carton(q, 0, 0, 0, 0.5, 0.4, 0.36, 0, i, True)
        elif k == 4: q.tube((-0.7, 0, 0.12), (0.7, 0, 0.2), 0.16, "carpet#5b2a2a@0.5", 7)
        elif k == 5: P.chair(q, 0, 0, 0.1, 0, "planks#6d4a2f@0.35", "canvas#7b2a22@0.4")
        else: q.box((-0.45, -0.3, 0), (0.45, 0.3, 0.22), "plaster#d9d3c2@0.7")


def skip(s, x, y, z, turn, long, wide, high, tone, r, words=None):
    def draw(m, w, d, h):
        b0 = -h / 2; pts = lambda zz, k: [(-w / 2 + k, -d / 2 + 0.06, zz), (w / 2 - k, -d / 2 + 0.06, zz), (w / 2 - k, d / 2 - 0.06, zz), (-w / 2 + k, d / 2 - 0.06, zz)]; lo, hi = pts(b0 + 0.12, 0.45), pts(h / 2, 0.0)
        for i in range(4): j = (i + 1) % 4; n = ((lo[i][0] + lo[j][0]), (lo[i][1] + lo[j][1]) * 2, 0); m.quad(lo[i], lo[j], hi[j], hi[i], tone, n); m.quad(lo[i], lo[j], hi[j], hi[i], tone, tuple(-v for v in n))
        for q in (-1, 1): m.box((-w / 2, q * (d / 2 - 0.03) - 0.06, h / 2 - 0.1), (w / 2, q * (d / 2 - 0.03) + 0.06, h / 2 + 0.02), tone); [m.box((u - 0.05, q * (d / 2 - 0.03) - 0.05, b0 + 0.12), (u + 0.05, q * (d / 2 - 0.03) + 0.05, h / 2 - 0.1), tone, "z- z+") for u in (-w * 0.3, -w * 0.1, w * 0.1, w * 0.3)]
        m.face([(-w / 2 + 0.2, -d / 2 + 0.1, h / 2 - 0.35), (w / 2 - 0.2, -d / 2 + 0.1, h / 2 - 0.35), (w / 2 - 0.2, d / 2 - 0.1, h / 2 - 0.35), (-w / 2 + 0.2, d / 2 - 0.1, h / 2 - 0.35)], "charred#4a443b@0.6", (0, 0, 1)); junk(m, r, w, d, h / 2 - 0.3)
        if words: [m.text(words, (0, q * (d / 2 + 0.075), -0.1), 0.34, "paint#e9e2cc@0.4", 0.004, right=(-q, 0, 0), fit=w * 0.5) for q in (-1, 1)]
    return s.block(x - long / 2, y - wide / 2, x + long / 2, y + wide / 2, z, z + high, tone, turn=turn, build="metalSheet", draw=draw)


def clearing(g, rail):
    kit, b, s, crew, land = (g[k] for k in ("kit", "b", "s", "CREW", "land")); G, U, N, W, X0 = (g[k] for k in ("G", "U", "N", "W", "X0")); r = crew.rnd
    # The skip under the window of the director's office, and the chute of bottomless tubs that feeds it.
    cx = W + 11.2; z = land(cx, 10.6); skip(s, cx + 0.5, 10.5, z, 0.04, 5.6, 2.3, 1.55, SKIP, r, "HILL HAUL"); sk = kit.panels[-1]
    top, foot = (cx, N + 0.42, U + 0.95), (cx + 0.1, 10.0, z + 1.75); n = 8; owner = next(p for p in kit.panels if p.kind == "wall" and p.name.startswith("mn.1.") and abs(p.center[0] - cx) < 1.4); p = kit.panel("chute", "column", "metalSheet", (cx, (top[1] + foot[1]) / 2, (top[2] + foot[2]) / 2), 0, 0, (0.7, top[2] - foot[2], 0.7), 1, supports=f"{owner.name},{sk.name}"); m = p.mesh((0, 0, 0))
    for i in range(n):
        a, c = [tuple(top[k] + (foot[k] - top[k]) * t + (0.35 * math.sin(t * math.pi) if k == 1 else 0) * -1 for k in range(3)) for t in (i / n, (i + 1.12) / n)]; m.tube(a, c, 0.36, "paint#c9672c@0.35", 10, 0.27, caps=False); m.beam((a[0] - 0.37, a[1], a[2]), (a[0] - 0.37, a[1], a[2] + 0.02), 0.03, 0.05, P.IRON)
    m.box((cx - 0.5, N + 0.02, U + 0.75), (cx + 0.5, N + 0.8, U + 0.82), "lumber#9c7a52@0.4"); [m.beam((cx + q * 0.45, N + 0.75, U + 0.76), (cx + q * 0.45, N + 0.03, U + 0.2), 0.06, 0.06, "lumber#9c7a52@0.4") for q in (-1, 1)]
    # Thrown out and not yet lifted in: sofa, filing cabinets, a door, boxes gone soft in the rain, brochures over the grass.
    for k, (x, y, w, d, h, t) in enumerate(((5.4, 14.0, 1.9, 0.85, 0.8, 0.3), (12.6, 13.2, 0.95, 0.65, 1.32, 1.1), (8.6, 13.0, 1.4, 0.8, 0.62, -0.2))):
        zz = land(x, y); m = crew.thing("curb", x, y, zz - 0.05, w, d, h, 0, t, build="woodDoor", inside=False)
        if k == 0: m.box((-0.95, -0.42, 0.1), (0.95, 0.42, 0.42), "canvas#7b3b34@0.55", "z-"); m.box((-0.95, -0.42, 0.42), (0.95, -0.2, 0.8), "canvas#7b3b34@0.55", "z-"); [m.box((min(q * 0.95, q * 0.75), -0.42, 0.42), (max(q * 0.95, q * 0.75), 0.42, 0.6), "canvas#6d322c@0.55", "z-") for q in (-1, 1)]; m.face([(-0.3, 0.1, 0.425), (0.3, 0.12, 0.425), (0.2, 0.38, 0.425), (-0.4, 0.3, 0.425)], "canvas#d9c9a0@0.4", (0, 0, 1))
        elif k == 1: [m.box((-0.47 + i * 0.48, -0.31, 0), (-0.03 + i * 0.48, 0.31, 1.32 - 0.02 * i), ("paint#8d918c@0.45", "paint#7a8078@0.45")[i], "z-") for i in range(2)]; [m.box((-0.44 + i * 0.48, 0.31, 0.06 + j * 0.31), (-0.06 + i * 0.48, 0.33 + (0.3 if (i, j) == (1, 2) else 0), 0.34 + j * 0.31), "paint#99a09a@0.4", "y-") for i in range(2) for j in range(4)]
        else: [carton(m, -0.45 + 0.45 * i, 0.1 * (i % 2), 0.31 * j, 0.44, 0.4, 0.3, 0.2 * i, i + j, (i + j) % 3 == 1) for i in range(3) for j in range(2 if i < 2 else 1)]
    pads = [p for p in kit.panels if p.name.startswith("pad.")]
    leaflets(P.Held(sk), r, [(r.gauss(cx - 0.5, 2.6), r.uniform(12.0, 15.6)) for _ in range(110)], lambda x, y: land(x, y) + 0.02)
    # A fence of loose panels on concrete feet along the car park, with a gap where the lorries go in; the notice; the old sign with a cloth over it.
    line = [(-15.5, 11.5), (-12.2, 13.6), (-8.9, 15.2), (-5.6, 16.4), (-2.3, 17.1), None, (6.6, 17.3), (9.9, 16.9), (13.2, 16.2), (16.0, 14.4), (17.6, 11.4), (18.0, 7.9)]
    for i, (a, c) in enumerate(zip(line, line[1:])):
        if not a or not c: continue
        l, t = math.dist(a, c), math.atan2(c[1] - a[1], c[0] - a[0]); x, y = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2; zz = land(x, y); p = kit.panel(f"site.{i}", "rail", "railing", (x, y, (min(zz, 0.4) + zz + 1.95) / 2), t, 0, (l - 0.08, zz + 1.95 - min(zz, 0.4), 0.06), 0); m = p.mesh((x, y, zz)); w = l / 2 - 0.06
        for u in (-w, w): m.tube((u, 0, -0.1), (u, 0, 1.95), 0.022, "steel#a3a7a5@0.3", 5); m.box((u - 0.32, -0.12, -0.08), (u + 0.32, 0.12, 0.12), "concrete#9c968a@0.5", "z-")
        [m.tube((-w, 0, v), (w, 0, v), 0.02, "steel#a3a7a5@0.3", 5, caps=False) for v in (0.18, 1.93)]; [m.box((-w + 2 * w * j / 22 - 0.004, -0.004, 0.18), (-w + 2 * w * j / 22 + 0.004, 0.004, 1.93), "steel#a3a7a5@0.3", "z- z+") for j in range(1, 22)]; [m.box((-w, -0.004, v), (w, 0.004, v + 0.01), "steel#a3a7a5@0.3", "x- x+") for v in (0.55, 0.95, 1.35)]
        if i in (3, 7): [m.box((-0.62, min(q * 0.03, q * 0.045), 0.75), (0.62, max(q * 0.03, q * 0.045), 1.7), "paint#d9b430@0.3") for q in (-1, 1)]; [m.text(tx, (0, q * 0.047, zt), hh, "paint#1b1b1c@0.1", 0.003, right=(-q, 0, 0), fit=1.1) for q in (-1, 1) for tx, zt, hh in (("DEMOLITION", 1.42, 0.17), ("KEEP OUT", 1.18, 0.15), ("GAS OFF  WATER OFF", 0.99, 0.08), ("ASBESTOS REMOVED", 0.84, 0.08))]
        if i in (1, 9): [m.quad((-w * 0.95, q * 0.03, 0.4), (w * 0.95, q * 0.03, 0.4), (w * 0.95, q * 0.03, 1.8), (-w * 0.95, q * 0.03, 1.8), "canvas#3d5a48@0.35", (0, q, 0)) for q in (-1, 1)]
    x, y = -3.8, 14.2; zz = land(x, y); m0 = s.block(x - 1.5, y - 0.22, x + 1.5, y + 0.22, zz, zz + 1.35, STONE, build="limestone", turn=0.12); m = m0.mesh((x, y, zz)); [m.text(tx, (0, q * 0.225, zt), hh, "paint#2a2521@0.1", 0.01, right=(-q, 0, 0), fit=2.7) for q in (-1, 1) for tx, zt, hh in (("UNDERGRADUATE", 0.72, 0.2), ("ADMISSIONS", 0.42, 0.2))]
    for q in (-1, 1): m.grid([[(-1.1 + 2.0 * i / 6, q * (0.24 + 0.02 * math.sin(i * 1.7 + j)), 1.37 - 0.09 * j - 0.03 * math.sin(i * 1.1) * j) for i in range(7)] for j in range(5)], "canvas#cfc6ae@0.35", (0, q, 0))
    m.box((-1.1, -0.25, 1.35), (0.9, 0.25, 1.38), "canvas#cfc6ae@0.35", "z-"); [m.text("WE HAVE MOVED", (-0.1, q * 0.275, 1.12), 0.13, "paint#7b1f22@0.2", 0.003, right=(-q, 0, 0), fit=1.7) for q in (-1, 1)]
    for x, y in ((-7.4, 11.0), (14.6, 9.4), (0.4, -17.2)): s.lamp(x, y, land(x, y), 1, 0, circuit="walk")
    # The lorry of the removal men, ramp down, at the west door.
    x, y, t = -17.6, 0.4, HP + 0.1; zz = land(x, y); tw = lambda u, v: (x + u * math.cos(t) - v * math.sin(t), y + u * math.sin(t) + v * math.cos(t)); W_, BL = "paint#e3e0d4@0.4", "paint#2d4f63@0.35"
    def van(m, w, d, h):
        b0 = -h / 2; a = w / 2; m.box((-a, -1.15, b0 + 0.85), (a - 2.1, 1.15, h / 2), W_, "z-"); m.box((-a, -1.05, b0 + 0.62), (a - 0.2, 1.05, b0 + 0.85), P.DARK); m.box((a - 2.0, -1.05, b0 + 0.6), (a - 0.75, 1.05, b0 + 2.35), BL, "z-"); m.box((a - 0.75, -1.05, b0 + 0.6), (a, 1.05, b0 + 1.4), BL, "z-")
        m.face([(a - 0.75, -1.0, b0 + 2.3), (a - 0.75, 1.0, b0 + 2.3), (a - 0.12, 1.0, b0 + 1.42), (a - 0.12, -1.0, b0 + 1.42)], "paint#1c2326@0.05", (1, 0, 0.7)); [m.face([(a - 0.75, q * 1.05, b0 + 1.4), (a - 0.75, q * 1.05, b0 + 2.35), (a - 0.05, q * 1.05, b0 + 1.4)], BL, (0, q, 0)) for q in (-1, 1)]; [m.box((a - 1.75, min(q * 1.05, q * 1.056), b0 + 1.45), (a - 0.85, max(q * 1.05, q * 1.056), b0 + 2.15), "paint#1c2326@0.05") for q in (-1, 1)]
        for u in (-a + 1.1, a - 1.1): [m.tube((u, q * 0.8, b0 + 0.44), (u, q * 1.1, b0 + 0.44), 0.44, "paint#1a1a1b@0.4", 14) or m.tube((u, q * 1.1, b0 + 0.44), (u, q * 1.115, b0 + 0.44), 0.2, "steel#9a9ea0@0.3", 8) for q in (-1, 1)]
        for q in (-1, 1): m.box((-a + 0.2, min(q * 1.15, q * 1.156), h / 2 - 1.25), (a - 2.3, max(q * 1.15, q * 1.156), h / 2 - 0.5), "paint#b5512c@0.35", "z- z+"); m.text("PACK MULE MOVERS", (-1.0, q * 1.16, h / 2 - 1.05), 0.36, "paint#f0ead8@0.2", 0.004, right=(-q, 0, 0), fit=w - 2.9)
        m.box((-a - 0.01, -1.08, b0 + 0.9), (-a + 0.01, 1.08, h / 2 - 0.08), "charred#2a2624@0.4"); [carton(m, -a + 0.12, -0.7 + 0.5 * i, b0 + 0.9 + 0.36 * j, 0.3, 0.46, 0.35, 0, i + j) for i in range(3) for j in range(3 if i else 2)]
    s.block(x - 3.2, y - 1.15, x + 3.2, y + 1.15, zz, zz + 3.1, W_, turn=t, build="metalSheet", draw=van); lorry = kit.panels[-1].name; a, c = tw(-3.25, 0), tw(-5.6, 0); s.ramp((*c, land(*c)), (*a, zz + 0.86), 1.1, "corrugated#9a9d9c@0.4", 0.12); kit.panels[-1].props["supports"] = lorry
    x, y = -14.6, -3.6; m = crew.thing("curb", x, y, land(x, y) - 0.05, 1.5, 0.7, 1.5, 0, 0.4, build="woodDoor", inside=False); m.box((-0.75, -0.35, 0), (0.75, 0.35, 0.75), "planks#6d4a2f@0.35", "z-"); m.box((-0.7, -0.32, 0.75), (-0.1, 0.3, 1.45), "planks#8a6240@0.35", "z-"); carton(m, 0.35, 0, 0.75, 0.5, 0.42, 0.36, 0.2, 1, True)


TONES = ("paint#7b1f2a@0.12", "paint#e9e1c8@0.1", "paint#3e6b7f@0.12", "paint#c79a3a@0.12", "paint#4f6f4a@0.12", "paint#ece7da@0.1", "paint#ece7da@0.1", "paint#a8542f@0.12")


def leaflets(m, r, spots, z, size=0.21):
    """Folded brochures on the ground, each two triangles, every one a little out of line."""
    for x, y in spots:
        t = r.uniform(0, 6.3); a, e = size / 2, size * 0.24 * r.choice((1, 1, 2.1)); c, k = math.cos(t), math.sin(t); zz = z(x, y) + r.uniform(0.004, 0.018); d = [r.uniform(0, 0.015) for _ in range(4)]
        m.face([(x + u * c - v * k, y + u * k + v * c, zz + q) for (u, v), q in zip(((-a, -e), (a, -e), (a, e), (-a, e)), d)], r.choice(TONES), (0, 0, 1))


def annex(g, rail):
    kit, b, s, crew, land, Q, R = (g[k] for k in ("kit", "b", "s", "CREW", "land", "Q", "R")); r = crew.rnd
    # North entrance: paving, the name on the edge of the roof, a banner that sends people elsewhere.
    s.pad(-59.6, -3.6, -51.0, -1.4, Q, 1.2, CONC, CONC); s.pad(-57.1, -5.0, -54.0, -3.6, Q, 1.2, CONC, CONC); down(s, land, -55.5, -1.4, 0, 1, Q, 3.2)
    s.wall([(-59.6, -1.3), (-57.4, -1.3)], 3.6, [land(-59.6, -0.8) + 0.25, land(-57.4, -0.8) + 0.25], 0.25, "concrete#aaa394@0.5"); s.wall([(-53.6, -1.3), (-51.0, -1.3)], 3.6, [max(Q + 0.3, land(-53.6, -0.8) + 0.2), max(Q + 0.3, land(-51, -0.8) + 0.2)], 0.25, "concrete#aaa394@0.5"); s.wall([(-59.7, -3.5), (-59.7, -1.2)], 3.6, land(-60.2, -2) + 0.25, 0.25, "concrete#aaa394@0.5")
    f = next(q for q in g["ann"].facades if q.name == "ao"); p = next(q for q in kit.panels if q.name == "ao.0.0" or q.name == "ao.0.1"); m = f.mesh(p); m.text("ADMISSIONS ANNEX", (3.1, 0.625, g["TOPA"] - 0.36), 0.26, "paint#3a3f42@0.2", 0.02, fit=4.6)
    # The dock toward the street: a platform, a striped edge, steps, pallets of brochures that nobody has fetched.
    x0, x1, y0, y1 = -63.4, -61.0, -38.3, -34.5; s.pad(x0, y0, x1, y1, Q, 2.0, CONC, CONC); dock = kit.panels[-1]; m = P.Held(dock); m.box((x0 - 0.02, y0, Q - 0.12), (x0 + 0.12, y1, Q + 0.006), "paint#c9a02a@0.5", "z-"); [m.box((x0 - 0.13, y - 0.13, Q - 0.6), (x0, y + 0.13, Q - 0.12), "paint#1c1c1c@0.4") for y in (-37.4, -35.4)]
    down(s, land, -62.2, y0, 0, -1, Q, 1.6, CONC, 0.75)
    kit.slab("dock.roof", x0 - 0.3, y0 + 0.2, x1, y1, Q + 3.35, 0.16, "steelDeck", 1, "corrugated#8f9390@0.5", "corrugated#a7aaa6@0.35", kind="roof", edge="steel#4c5052@0.4", inside=False, supports=next(q.name for q in kit.panels if q.name.startswith("bd.0.") and q.kind == "wall" and q.props.get("opening")))
    m = P.Held(kit.panels[-1]); [m.beam((x0, y, Q + 3.2), (x1 + 0.0, y, Q + 4.0), 0.03, 0.03, "steel#4c5052@0.4") for y in (y0 + 0.4, y1 - 0.2)]; crew.lamp(-62.2, -36.4, Q + 2.9, "#ffd9a0", 500, 9, "annex")
    from dress import skid
    skid(crew, -62.3, -37.7, Q, 0, 0.05, 5, 1, inside=False)
    # The other door: steel steps down into the trees.
    y = g["ANNEX"][14][1] - 2.0; x = -45.3; s.pad(x, y - 0.95, x + 1.5, y + 0.95, Q, 2.6, CONC, CONC); down(s, land, x + 1.5, y, 1, 0, Q, 1.5, CONC, 0.7); [s.pipe_rail((x, y + o * 0.9, Q), (x + 1.5, y + o * 0.9, Q)) for o in (-1, 1)]
    y = -4.2 - 14.2; x = -51.05; s.pad(x, y - 1.1, x + 1.6, y + 1.1, Q, 1.4, CONC, CONC); down(s, land, x + 1.6, y, 1, 0, Q, 2.0, CONC, deep=0.3)
    x, y = -66.4, -26.0; skip(s, x, y, land(x, y), HP - 0.03, 6.2, 2.4, 1.9, "paint#3f5f52@0.55", r, "HILL HAUL"); [P.cooler(crew, x, y, R, 1, t) for x, y, t in ((-57.0, -13.0, 0), (-55.0, -26.0, HP), (-50.5, -31.6, 0))]; [P.fan(crew, x, y, R, 1) for x, y in ((-60.2, -8.0), (-46.2, -28.6), (-57.4, -36.0))]; P.duct(crew, -57.0, -19.0, R, 4.6, 0.8, 0.7, 1, HP)
    for x, y in ((-51.6, 1.6), (-66.6, -12.0), (-65.8, -40.0)): s.lamp(x, y, land(x, y), 1, 0, circuit="walk")
