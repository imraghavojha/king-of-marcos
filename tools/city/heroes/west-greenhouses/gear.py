"""What keeps a greenhouse alive in December: heaters, air ducts, violet lamps, fans, pumps. And the rooms where people work."""
from glass import *
from hill import small, desk, cabinet, books, sinks, poster
from lab import workbench, whiteboard
import growing
import house1
import house2

WARMC, WHITEC = "#ffd2a0", "#eef2ff"
FACE = "paint#cfc9ba@0.35"


def hung(posts, F, u, side=0, inside=False):
    """A mesh in the house's own axes on the post nearest to u: what hangs there falls with its truss."""
    p = min((q[side] for q in posts), key=lambda q: abs((q.center[0] - F.x) * F.c + (q.center[1] - F.y) * F.s - u)); return p.mesh(F(0, 0, 0), inside)


def floor_mesh(prefix, F, u, v):
    p = min((q for q in KIT.panels if q.name.startswith(prefix)), key=lambda q: math.dist(q.center[:2], F(u, v))); return p.mesh(F(0, 0, 0), True)


def duct(posts, F, L, v, z, r, bays, skip=()):
    """The long polythene tube that spreads the warm air, with its two rows of holes, sagging a little between its hangers."""
    d = L / bays
    for k in range(bays):
        if k in skip: continue
        m, n = hung(posts, F, d * k, k % 2), hung(posts, F, d * k, k % 2, True); a, b = d * k + 0.12 * (k == 0), d * (k + 1); mid = (a + b) / 2; film = "paint#dfe3df@0.3"
        for p, q in (((a, v, z), (mid, v, z - 0.07)), ((mid, v, z - 0.07), (b, v, z))): m.tube(p, q, r, film, 7, caps=False)
        for u in (a + 0.02, mid): m.tube((u, v, z + r - 0.04), (u, v, z + r + 0.55), 0.008, GALV, 4, caps=False)
        for i in range(4): u = a + (b - a) * (i + 0.5) / 4; [n.face([(u - 0.04, v + s * r * 0.86, z - 0.14 - r * 0.45), (u + 0.04, v + s * r * 0.86, z - 0.14 - r * 0.45), (u + 0.04, v + s * (r * 0.98 + 0.01), z - 0.07 - r * 0.2), (u - 0.04, v + s * (r * 0.98 + 0.01), z - 0.07 - r * 0.2)], "paint#5b625f@0.2", (0, s, -0.4)) for s in (-1, 1)]


def heater(posts, F, u, v, z, way, side, eave_z):
    """A gas unit heater under the truss, its flue through the roof, a blue and orange light in the grille."""
    m = hung(posts, F, u, side); m.box((u - 0.32, v - 0.38, z), (u + 0.32, v + 0.38, z + 0.72), "paint#8f3b2c@0.35"); s = u + way * 0.325; m.quad((s, v - 0.32, z + 0.1), (s, v + 0.32, z + 0.1), (s, v + 0.32, z + 0.62), (s, v - 0.32, z + 0.62), "paint#2b2422@0.3", (way, 0, 0))
    for i in range(4): zz = z + 0.16 + 0.12 * i; m.beam((s + way * 0.012, v - 0.32, zz), (s + way * 0.012, v + 0.32, zz), 0.02, 0.05, "paint#a14a38@0.3", caps=False)
    m.quad((s + way * 0.002, v - 0.28, z + 0.11), (s + way * 0.002, v + 0.28, z + 0.11), (s + way * 0.002, v + 0.28, z + 0.15), (s + way * 0.002, v - 0.28, z + 0.15), "paint#ff9a3a@0!0.8", (way, 0, 0))
    m.tube((u - way * 0.15, v, z + 0.72), (u - way * 0.15, v, eave_z), 0.075, GALV, 7, caps=False); m.lathe([(0.17, 0), (0.0, 0.14)], (u - way * 0.15, v, eave_z), GALV, 7)
    for a in (-0.3, 0.3): m.tube((u, v + a, z + 0.72), (u, v + a, z + 1.35), 0.012, GALV, 4, caps=False)
    KIT.light((*F(u + way * 0.7, v), z + 0.3), "#ff9a4a", 150, 5, "heat")


def bars(posts, F, u0, u1, v, z, side, up, candela=520, lamp=True, circuit="grow", radius=7.5):
    """One line of LED grow lamps over a bench."""
    m = hung(posts, F, (u0 + u1) / 2, side); m.box((u0, v - 0.045, z), (u1, v + 0.045, z + 0.06), "paint#d5d8d8@0.15", "z-"); m.quad((u0, v - 0.045, z), (u1, v - 0.045, z), (u1, v + 0.045, z), (u0, v + 0.045, z), "paint#b867ff@0!0.95", (0, 0, -1))
    for u in (u0 + 0.35, u1 - 0.35): m.tube((u, v, z + 0.06), (u, v, up), 0.007, GALV, 4, caps=False)
    if lamp: KIT.light((*F((u0 + u1) / 2, v), z - 0.25), VIOLET, candela, radius, circuit)


def globes(posts, F, L, v, z, spots, candela=420, circuit="house"):
    for u in spots: m = hung(posts, F, u, 0); m.lathe([(0.1, 0.12), (0.2, 0.0), (0.18, -0.02)], (u, v, z), "paint#e6e8e4@0.2", 9); m.lathe([(0.07, -0.05), (0.09, 0.0)], (u, v, z), "paint#fff3dc@0!0.6", 7); m.tube((u, v, z + 0.12), (u, v, z + 0.75), 0.01, GALV, 4, caps=False); KIT.light((*F(u, v), z - 0.2), "#fff0d8", candela, 9, circuit)


def fan(host, F, u, v, z, r=0.55):
    """A round exhaust fan in a square housing on an end wall, facing out along -u."""
    m = alike(host, F).mesh(F(0, 0, 0)); a = r + 0.08
    for y0, y1, z0, z1 in ((-a, a, r, a), (-a, a, -a, -r), (-a, -r, -r, r), (r, a, -r, r)): m.box((u - 0.3, v + y0, z + z0), (u + 0.02, v + y1, z + z1), GALV)
    m.tube((u - 0.16, v, z), (u - 0.06, v, z), 0.09, IRON, 7)
    for i in range(5): t = i * 1.2566 + 0.3; c, s = math.cos(t), math.sin(t); q = [(u - 0.13, v + 0.08 * c - 0.05 * s, z + 0.08 * s + 0.05 * c), (u - 0.09, v + 0.08 * c + 0.05 * s, z + 0.08 * s - 0.05 * c), (u - 0.08, v + (r - 0.03) * c + 0.14 * s, z + (r - 0.03) * s - 0.14 * c), (u - 0.15, v + (r - 0.03) * c - 0.1 * s, z + (r - 0.03) * s + 0.1 * c)]; m.face(q, "paint#5a6164@0.3", (-1, 0, 0)); m.face(q[::-1], "paint#5a6164@0.3", (1, 0, 0))
    for i in range(6): zz = z - r + (2 * r) * (i + 0.5) / 6; m.beam((u - 0.31, v - r, zz), (u - 0.31, v + r, zz), 0.02, 0.012, IRON, caps=False)


def pipes(F, L, v, z, walls, side):
    """Two hot water pipes low on the long block walls."""
    for p in walls:
        a, b = sorted(((q[0] - F.x) * F.c + (q[1] - F.y) * F.s for q in (corner(p, -1), corner(p, 1)))); m = alike(p, F).mesh(F(0, 0, 0), True)
        for zz in (z + 0.18, z + 0.36): m.tube((a, v, zz), (b, v, zz), 0.035, "paint#b7b9b2@0.4", 6, caps=False)


def alike(p, F):
    """The panel itself when it lies in the frame's axes, else the nearest post, which always does."""
    if abs(math.remainder(p.yaw - F.angle, 2 * math.pi)) < 0.01: return p
    return min((q for q in KIT.panels if ".post" in q.name and q.kind == "column" and abs(math.remainder(q.yaw - F.angle, 2 * math.pi)) < 0.01), key=lambda q: math.dist(q.center[:2], p.center[:2]))


def corner(p, s): w = p.props["size"][0] / 2 * s; return (p.center[0] + w * math.cos(p.yaw), p.center[1] + w * math.sin(p.yaw))


def tag(p, F, u, v, z, words, high, way, field="paint#efece0@0.15", ink="paint#2b2a28@0.1", wide=0.7, lines=1):
    """A board with a few words, turned toward -v (way -1) or +v (way 1)."""
    m = p.mesh(F(0, 0, 0)); h = high * 1.8 * len(words); m.box((u - wide / 2, v - 0.01, z), (u + wide / 2, v + 0.01, z + h), field)
    for i, t in enumerate(words): small(m, t, (u, v + 0.012 * way, z + h - high * (1.6 + 1.75 * i)), high, ink, (-way, 0, 0), fit=wide - 0.06)


def by(name): return next(p for p in KIT.panels if p.name == name)


def first_house():
    P, F, z = house1.POSTS, H1, F1; duct(P, F, L1, W1 / 2, 3.35, 0.24, 8)
    for i, (u, way) in enumerate(((0.75, 1), (8.1, 1), (21.2, -1), (22.75, 1))): heater(P, F, u, 8.3 if i % 2 else 1.5, 3.02, way, 1 if i % 2 else 0, E1 + (R1 - E1) * (1 - abs(2 * (8.3 if i % 2 else 1.5) / W1 - 1)) + 0.45)
    for t, u, v, w, d in growing.spots(1):
        rows = (-0.36, 0.36) if d > 1.2 else (0.0,)
        for k, o in enumerate(rows): bars(P, F, u - w / 2 + 0.1, u + w / 2 - 0.1, v + o, 1.98, 1 if v > 4.8 else 0, 3.7, lamp=False)
        for s in ((-1, 1) if w > 5 else (0,)): KIT.light((*F(u + s * w / 4, v), 1.7), VIOLET, 620, 8, "grow")
    globes(P, F, L1, 3.4, 3.1, (3.6, 18.2, 25.6), 380)
    # Mist line over the cuttings, its nozzles pointing down.
    for t, u, v, w, d in growing.spots(0)[:2]:
        m = hung(P, F, u, 1); m.tube((u - w / 2, v, 1.9), (u + w / 2, v, 1.9), 0.018, WHITEPOT, 5, caps=False)
        for k in range(6): x = u - w / 2 + w * (k + 0.5) / 6; m.tube((x, v, 1.9), (x, v, 1.78), 0.008, IRON, 4)
        for x in (u - w / 2 + 0.3, u + w / 2 - 0.3): m.tube((x, v, 1.9), (x, v, 3.9), 0.006, GALV, 4, caps=False)
    for name, u, words, way in (("g.bs1", 9.0, ("ROOM 2", "WEAR YELLOW GLASSES"), 1), ("g.cn1", 16.4, ("TRIAL 14  DAY 61", "DO NOT WATER"), -1), ("g.cs1", 16.2, ("TRIAL 14  CONTROL", "WATER MON WED FRI"), 1), ("g.an1", 1.6, ("ROOM 1  SOWN NOV 30", "TAGS STAY IN TRAYS"), -1)):
        p = by(name); v = (p.center[1] - H1.y) + way * (p.props["size"][2] / 2 + 0.015); tag(p, F, u, v, 0.5, words, 0.06, way)
    p, m = thing("w.scale", F, 20.9, 2.1, z, (0.7, 0.55, 1.05), "metalSheet", inside=True); m.box((-0.33, -0.25, 0.75), (0.33, 0.25, 0.79), GALV); [m.box((x - 0.02, y - 0.02, 0), (x + 0.02, y + 0.02, 0.75), GALV, "z- z+") for x in (-0.3, 0.3) for y in (-0.22, 0.22)]; m.box((-0.18, -0.15, 0.79), (0.18, 0.18, 0.86), "paint#e3e3de@0.15"); m.box((-0.1, -0.2, 0.8), (0.1, -0.15, 0.9), IRON); growing.pot(m, 0, 0.02, 0.86, 0.11, 0.18, BLACKPOT); growing.bush(m, 0, 0.02, 1.02, 0.3, 0.2, 5, "sc", growing.DRY, 0.4, 0.05)
    p, m = thing("w.seat", F, 27.75, 6.0 - 0.35, z, (1.3, 0.42, 0.46), "woodDoor"); m.box((-0.65, -0.21, 0.4), (0.65, 0.21, 0.46), RAW); [m.box((x - 0.05, -0.17, 0), (x + 0.05, 0.17, 0.4), RAW, "z- z+") for x in (-0.5, 0.5)]
    pipes(F, L1, W1 - 0.18, z, [p for p in KIT.panels if p.name.startswith("a.n.k")], 1); pipes(F, L1, 0.18, z, [p for p in KIT.panels if p.name.startswith("a.s.k")], 0)


def second_house():
    P, F, z = house2.POSTS, H2, F2; duct(P, F, L2, 5.4, 4.25, 0.3, 8)
    top = lambda v: E2 + (R2 - E2) * (1 - abs(2 * v / W2 - 1)) + 0.45
    for u, v, way, s in ((1.2, 3.2, 1, 0), (1.2, 9.8, 1, 1), (28.4, 3.4, -1, 0)): heater(P, F, u, v, 3.3, way, s, top(v))
    for u0, u1, v in ((16.0, 19.4, 2.0), (21.4, 28.6, 2.0), (21.4, 28.6, 3.9), (16.0, 23.1, 9.15), (16.0, 23.1, 10.95), (25.1, 28.6, 9.15)): bars(P, F, u0, u1, v, 2.75, 0 if v < 6 else 1, 4.4, lamp=False)
    for u, v in ((17.7, 2.6), (23.4, 2.9), (26.9, 2.9), (18.0, 10.0), (21.6, 10.0), (26.9, 10.0)): KIT.light((*F(u, v), 2.4), VIOLET, 700, 8.5, "grow")
    globes(P, F, L2, 6.5, 3.6, (3.7, 11.1, 18.6, 26.0), 460)
    ends = [p for p in KIT.panels if p.name.startswith("b.w.k")]
    for v in (2.6, 4.3, 8.9, 10.7): host = min(ends, key=lambda p: math.dist(p.center[:2], F(0, v))); fan(host, F, -0.08, v, 1.5 + 0.55, 0.5)
    for name, u, words, way in (("g.r0", 4.0, ("TEXAS WILD RICE", "SAN MARCOS RIVER STOCK", "HANDS OUT OF THE WATER"), 1), ("g.r3", 8.0, ("TEXAS WILD RICE", "TANK 4  SEED PLANTS"), -1)):
        p = by(name); c = (p.center[0] - F.x) * -F.s + (p.center[1] - F.y) * F.c; tag(p, F, u, c + way * (p.props["size"][2] / 2 + 0.035), 0.3, words, 0.065, way, "paint#2f5a63@0.15", "paint#eef0e6@0.1", 1.05)
    p, m = thing("w.cart", F, 17.6, 7.5, z, (1.3, 0.6, 1.0), "metalSheet", 0.2); 
    for zz in (0.3, 0.85): m.box((-0.62, -0.28, zz), (0.62, 0.28, zz + 0.03), GALV)
    for x in (-0.6, 0.6): [m.box((x - 0.015, y - 0.015, 0.1), (x + 0.015, y + 0.015, 1.0), GALV, "z- z+") for y in (-0.27, 0.27)]
    for i in range(4): m.box((-0.58 + 0.3 * i, -0.24, 0.33), (-0.32 + 0.3 * i, 0.24, 0.52), pick(("paint#3a6ea0@0.3", "paint#b9b34a@0.3"), i, "cr"), "z- z+")
    for i in range(14): a, b = -0.5 + 0.075 * i, -0.15 + 0.3 * roll("tm", i); m.lathe([(0, 0), (0.045, 0.04), (0, 0.08)], (a, b, 0.88), pick(("paint#c23a26@0.05", "paint#c8702c@0.05"), i, "t"), 5)


def stool(m, u, v, z, seat="paint#33373b@0.2"):
    m.lathe([(0.17, 0.0), (0.17, 0.05), (0.0, 0.06)], (u, v, z + 0.6), seat, 9); m.tube((u, v, z + 0.05), (u, v, z + 0.6), 0.025, GALV, 5, caps=False)
    for i in range(4): t = i * 1.571 + u; m.beam((u, v, z + 0.07), (u + 0.24 * math.cos(t), v + 0.24 * math.sin(t), z + 0.03), 0.035, 0.03, IRON)


def sacks_of_soil(name, F, u, v, z, n=4, turn=0.0, label="paint#7a4f2a@0.3"):
    """Bags of potting mix on a pallet."""
    h = 0.14 + 0.15 * n; p, m = thing(name, F, u, v, z, (1.15, 1.0, h), "concrete", turn, inside=True)
    for y in (-0.42, 0, 0.42): m.box((-0.57, y - 0.05, 0), (0.57, y + 0.05, 0.1), RAW, "z-")
    m.box((-0.57, -0.5, 0.1), (0.57, 0.5, 0.13), RAW)
    for k in range(n):
        for i in range(2):
            x0, y0, x1, y1 = (-0.55, -0.49 + 0.49 * i, 0.55, -0.01 + 0.49 * i) if k % 2 else (-0.55 + 0.55 * i, -0.49, -0.01 + 0.55 * i, 0.49); zz = 0.13 + 0.15 * k; j = 0.03 * roll(name, k, i); m.box((x0 + j, y0 + j, zz), (x1 - 0.03 + j, y1 - 0.03 + j, zz + 0.145), pick(("canvas#e2dccb@0.35", "canvas#2f5a3c@0.35"), name), "z-")
            if k == n - 1: m.quad((x0 + 0.12, y0 + 0.12, zz + 0.147), (x1 - 0.15, y0 + 0.12, zz + 0.147), (x1 - 0.15, y1 - 0.15, zz + 0.147), (x0 + 0.12, y1 - 0.15, zz + 0.147), label, (0, 0, 1))


def pots_stack(m, x, y, z, r, n, material=POT):
    m.lathe([(r * 0.72, 0), (r, 0.9 * r * 1.6), (r, 1.6 * r)], (x, y, z), material, 8)
    for k in range(1, n): zz = z + 1.6 * r + 0.045 * (k - 1); m.lathe([(r * 0.93, 0), (r * 1.02, 0.02), (r * 1.02, 0.045)], (x, y, zz), material, 8)
    m.lathe([(r * 0.95, 0), (0, -r * 0.6)], (x, y, z + 1.6 * r + 0.045 * (n - 1)), "paint#4a2a1c@0.4", 8)


def potting_shed():
    F, z = HEAD, FH
    def top(m, w, d, h, seed):
        G = Frame(); m.box((-w / 2, d / 2 - 0.03, h), (w / 2, d / 2, h + 0.18), RAW, "z-"); x = -w / 2 + 0.3
        m.grid([[(x + 0.75 * (a / 4 - 0.5) * (1 - 0.3 * abs(b - 1.5)), d * 0.25 * (b - 1.5) * 0.55, h + (0.16 * math.sin(math.pi * a / 4) * math.sin(math.pi * b / 3) + 0.004)) for a in range(5)] for b in range(4)], SOIL, (0, 0, 1))
        for i in range(4): pots_stack(m, x + 0.62 + 0.27 * i, 0.12 * (i % 2) + 0.03, h, 0.1 + 0.015 * (i % 3), 2 + int(5 * roll(seed, i)), (POT, BLACKPOT)[int(roll(seed, i, "c") * 1.6)])
        n = int((w - 2.2) / 0.33)
        for i in range(n): a = w / 2 - 0.35 - 0.33 * i; m.box((a - 0.14, -0.2, h), (a + 0.14, 0.32, h + 0.055), BLACKPOT, "z- z+"); m.quad((a - 0.14, -0.2, h + 0.05), (a + 0.14, -0.2, h + 0.05), (a + 0.14, 0.32, h + 0.05), (a - 0.14, 0.32, h + 0.05), SOIL, (0, 0, 1))
        m.beam((w / 2 - 0.5, -0.33, h + 0.012), (w / 2 - 0.25, -0.3, h + 0.012), 0.07, 0.01, GALV); m.tube((w / 2 - 0.25, -0.3, h + 0.015), (w / 2 - 0.12, -0.285, h + 0.015), 0.016, "planks#8a4a2a@0.2", 6)
    for i, (u0, u1) in enumerate(((4.4, 7.0), (7.1, 9.7))): workbench(HALL, f"w.pot{i}", F, u0, WH - 1.02, u1, WH - 0.27, z, 1, PLYWOOD, 0.9, RAW, lambda m, w, d, h, i=i: top(m, w, d, h, f"b{i}"), build="woodDoor")
    workbench(HALL, "w.pot2", F, 7.1, 6.8, 9.6, 8.0, z, 1, "steel#a9aeac@0.4", 0.9, RAW, lambda m, w, d, h: top(m, w, d, h, "c"))
    for i, (u, colour) in enumerate(((11.46, "steel#8c9291@0.4"), (12.45, "steel#8c9291@0.4"))):  # soil bins with sloping lids, one open
        p, m = thing(f"w.bin{i}", F, u, 0.75, z, (0.96, 0.9, 1.0), "metalSheet", inside=True); m.box((-0.5, -0.45, 0), (0.5, 0.45, 0.85), colour, "z- z+")
        if i: m.quad((-0.5, 0.45, 0.85), (0.5, 0.45, 0.85), (0.5, -0.45, 1.0), (-0.5, -0.45, 1.0), colour, (0, 0.2, 1)); [m.face([(s * 0.5, 0.45, 0.85), (s * 0.5, -0.45, 0.85), (s * 0.5, -0.45, 1.0)], colour, (s, 0, 0)) for s in (-1, 1)]; m.quad((-0.5, -0.45, 0.85), (0.5, -0.45, 0.85), (0.5, -0.45, 1), (-0.5, -0.45, 1), colour, (0, -1, 0))
        else: m.grid([[(-0.48 + 0.24 * a, -0.43 + 0.29 * b, 0.62 + 0.14 * roll("so", a, b)) for a in range(5)] for b in range(4)], SOIL, (0, 0, 1)); m.quad((-0.5, -0.44, 0.85), (0.5, -0.44, 0.85), (0.5, -0.35, 1.7), (-0.5, -0.35, 1.7), colour, (0, 1, 0))
    sacks_of_soil("w.soil0", F, 12.2, 2.2, z, 5); sacks_of_soil("w.soil1", F, 12.25, 3.35, z, 3, 0.04)
    p, m = thing("w.mixer", F, 5.95, 7.6, z, (1.1, 1.0, 1.5), "metalSheet", 0.3, inside=True)  # a drum mixer for soil
    m.lathe([(0.2, 0.0), (0.44, 0.22), (0.44, 0.55), (0.24, 0.85), (0.22, 0.86), (0.0, 0.5)], (0, 0, 0.6), "paint#c97a2c@0.45", 11); [m.beam((x, y, 0.62), (x * 1.6, y * 1.6, 0), 0.06, 0.06, "paint#3f4446@0.4") for x in (-0.3, 0.3) for y in (-0.28, 0.28)]; m.box((0.4, -0.15, 0.7), (0.62, 0.15, 1.05), "paint#3f4446@0.4")
    p, m = thing("w.barrow", F, 12.35, 7.95, z, (0.75, 1.4, 0.65), "metalSheet", -0.1, inside=True); lo, hi = [(-0.2, -0.25), (0.2, -0.25), (0.2, 0.25), (-0.2, 0.25)], [(-0.33, -0.55), (0.33, -0.55), (0.33, 0.4), (-0.33, 0.4)]
    for j in range(4): a, b = j, (j + 1) % 4; q = [(*lo[a], 0.3), (*lo[b], 0.3), (*hi[b], 0.62), (*hi[a], 0.62)]; m.face(q, "paint#3d6a48@0.45", (lo[a][0] + lo[b][0], lo[a][1] + lo[b][1], 0)); m.face(q[::-1], "paint#3d6a48@0.45", (-lo[a][0] - lo[b][0], -lo[a][1] - lo[b][1], 0.2))
    m.face([(x, y, 0.5) for x, y in ((-0.28, -0.43), (0.28, -0.43), (0.28, 0.33), (-0.28, 0.33))], SOIL, (0, 0, 1)); [m.tube((s * 0.18, -0.62, 0.2), (s * 0.28, 0.85, 0.6), 0.02, RAW, 5) for s in (-1, 1)]; m.tube((-0.05, -0.68, 0.19), (0.05, -0.68, 0.19), 0.19, "paint#1c1c1b@0.5", 10)
    for i, (u, v, t) in enumerate(((7.9, 3.9, 0.15), (8.9, 5.0, -0.1))):  # trolleys with trays going out to House 1
        p, m = thing(f"w.trolley{i}", F, u, v, z, (1.3, 0.58, 1.6), "metalSheet", t, inside=True); [m.box((x - 0.018, y - 0.018, 0.1), (x + 0.018, y + 0.018, 1.6), GALV, "z-") for x in (-0.62, 0.62) for y in (-0.27, 0.27)]; [m.lathe([(0.05, 0), (0.05, 0.1), (0, 0.1)], (x, y, 0), IRON, 6) for x in (-0.6, 0.6) for y in (-0.25, 0.25)]
        for k in range(3):
            zz = 0.22 + 0.47 * k; m.box((-0.62, -0.27, zz - 0.025), (0.62, 0.27, zz), GALV)
            for j in range(4):
                if roll("tro", i, k, j) < 0.2: continue
                x = -0.46 + 0.31 * j; m.box((x - 0.14, -0.26, zz), (x + 0.14, 0.26, zz + 0.055), BLACKPOT, "z- z+"); m.quad((x - 0.14, -0.26, zz + 0.05), (x + 0.14, -0.26, zz + 0.05), (x + 0.14, 0.26, zz + 0.05), (x - 0.14, 0.26, zz + 0.05), pick((SOIL, *growing.TOPS), i, k, j), (0, 0, 1))
    # Tools hang on the wall of the small rooms, under the stair a row of cans.
    host = next(p for p in KIT.panels if p.name.startswith("h.i.") and p.kind == "wall" and not p.props.get("opening") and p.props["size"][0] > 1.6) if any(p.name.startswith("h.i.") and not p.props.get("opening") and p.props["size"][0] > 1.6 for p in KIT.panels) else None
    if host:
        c = (host.center[0] - F.x) * -F.s + (host.center[1] - F.y) * F.c; m = host.mesh(F(WX, c, z), True)  # the wall runs along -v: its x is -v, its y is u
        m.box((-0.75, 0.02, 1.95), (0.75, 0.05, 2.03), RAW)
        for i in range(6):
            x = 0.62 - 0.25 * i; m.tube((x, 0.07, 0.62), (x, 0.07, 1.98), 0.015, RAW, 5); k = i % 3
            if k == 0: m.box((x - 0.1, 0.06, 0.32), (x + 0.1, 0.08, 0.64), GALV)
            elif k == 1: m.box((x - 0.18, 0.06, 0.58), (x + 0.18, 0.08, 0.62), IRON); [m.box((x - 0.17 + 0.055 * t, 0.065, 0.5), (x - 0.16 + 0.055 * t, 0.075, 0.6), IRON) for t in range(7)]
            else: m.box((x - 0.13, 0.05, 0.42), (x + 0.13, 0.09, 0.62), "canvas#b08c4a@0.4")
    m = floor_mesh("h.floor", F, 4.6, 7.4)
    for i in range(3): u, v = 4.25, 7.0 + 0.36 * i; m.lathe([(0.12, 0), (0.12, 0.26), (0.05, 0.3), (0, 0.3)], (u, v, z), ("paint#4d7f86@0.3", GALV, "paint#a8432f@0.3")[i], 8); m.tube((u + 0.1, v, z + 0.05), (u + 0.33, v, z + 0.33), 0.018, GALV, 5); m.tube((u - 0.1, v, z + 0.24), (u + 0.05, v, z + 0.4), 0.012, GALV, 4)
    m.tube((5.4, 10.2, z + 0.03), (5.4, 10.2, z + 0.07), 0.05, IRON, 6)
    for i in range(3): r = 0.32 - 0.05 * i; c = [(12.3 + r * math.cos(k * 0.6283), 6.9 + 1.6 + r * math.sin(k * 0.6283), z + 0.03 + 0.035 * i) for k in range(11)]; [m.tube(a, b, 0.017, "paint#3f7a4a@0.3", 4, caps=False) for a, b in zip(c, c[1:])]
    small_rooms(F, z); pot_loft(F)
    posts = [p for p in KIT.panels if p.name.startswith("h.post")]
    for i, (u, v, side) in enumerate(((6.6, 4.2, 0), (9.9, 4.2, 1), (6.6, 9.3, 2), (9.9, 9.3, 3))):
        p = posts[(0, 2, 1, 3)[side]]; m = p.mesh(F(0, 0, 0), True); m.box((u - 0.08, v - 0.65, EH - 0.42), (u + 0.08, v + 0.65, EH - 0.36), "paint#dcdcd8@0.15"); m.quad((u - 0.06, v - 0.6, EH - 0.421), (u + 0.06, v - 0.6, EH - 0.421), (u + 0.06, v + 0.6, EH - 0.421), (u - 0.06, v + 0.6, EH - 0.421), "paint#fbf6e8@0!0.75", (0, 0, -1)); KIT.light((*F(u, v), EH - 0.7), WHITEC, 520, 8.5, "house")


def small_rooms(F, z):
    W = Frame(*F(0, 0), F.angle); wall_ = lambda u, v, t: Frame(*F(u, v), F.angle + t)
    p, m = thing("w.boiler", F, 3.12, 3.3, z, (1.1, 1.0, 1.85), "metalSheet", math.pi, inside=True)  # an old boiler, still the only warm place in the shed
    m.box((-0.5, -0.45, 0.12), (0.5, 0.45, 1.7), "paint#5f7a86@0.45", "z-"); m.box((-0.55, -0.5, 0), (0.55, 0.5, 0.12), "concrete#aaa595@0.5"); m.box((-0.3, 0.45, 0.35), (0.3, 0.5, 0.75), IRON); m.quad((-0.2, 0.503, 0.45), (0.2, 0.503, 0.45), (0.2, 0.503, 0.6), (-0.2, 0.503, 0.6), "paint#ff8a34@0!0.85", (0, 1, 0)); m.lathe([(0.07, 0), (0.07, 0.03), (0, 0.03)], (0.25, 0.46, 1.3), "paint#e8e6dc@0.1", 8); m.tube((0.0, 0, 1.7), (0.0, 0, 2.55), 0.13, GALV, 8, caps=False)
    for s in (-0.3, 0.3): m.tube((s, 0.2, 1.7), (s, 0.2, 2.35), 0.04, "paint#8a3a2c@0.3", 6); m.tube((s, 0.2, 2.35), (s + 1.9, 0.2, 2.35), 0.04, "paint#8a3a2c@0.3", 6)
    KIT.light((*F(3.1, 2.3), z + 0.7), "#ff9a4a", 170, 4.5, "heat"); KIT.light((*F(1.9, 2.2), z + 2.2), WARMC, 240, 5, "house")
    p, m = thing("w.pump", F, 0.65, 3.3, z, (0.8, 0.7, 1.4), "metalSheet", inside=True); m.lathe([(0.0, 0.1), (0.3, 0.2), (0.32, 0.7), (0.3, 1.15), (0.0, 1.3)], (0, 0, 0), "paint#3d6f9a@0.35", 10); [m.box((x - 0.03, y - 0.03, 0), (x + 0.03, y + 0.03, 0.25), IRON, "z-") for x in (-0.2, 0.2) for y in (-0.18, 0.18)]
    # The store: what may not lie about.
    def cans(m, w, d, h):
        for x in (-w / 2, w / 2 - 0.03): m.box((x, -d / 2, -h / 2), (x + 0.03, d / 2, h / 2), "paint#c9a336@0.35", "z-")
        m.box((-w / 2, d / 2 - 0.02, -h / 2), (w / 2, d / 2, h / 2), "paint#c9a336@0.35", "z-")
        for k in range(4):
            zz = -h / 2 + 0.1 + 0.45 * k; m.box((-w / 2, -d / 2, zz - 0.03), (w / 2, d / 2, zz), "paint#c9a336@0.35")
            for i in range(int(w / 0.24)):
                q = roll("can", k, i, round(w, 2)); x = -w / 2 + 0.14 + 0.24 * i
                if q < 0.2: continue
                c = pick(("paint#e8e6dc@0.25", "paint#3a6a9a@0.3", "paint#a8432f@0.3", "paint#2f5a3c@0.3"), k, i, "cc")
                if q < 0.6: m.box((x - 0.08, -0.09, zz), (x + 0.08, 0.1, zz + 0.26), c, "z-"); m.box((x - 0.03, -0.03, zz + 0.26), (x + 0.03, 0.03, zz + 0.3), IRON, "z-")
                else: m.lathe([(0.09, 0), (0.09, 0.2), (0.0, 0.21)], (x, 0, zz), c, 7)
    from hill import solid as solid_
    solid_(HALL, "w.cans0", wall_(0.2, (WB + WS) / 2, math.pi / 2), 0, -0.25, z, 2.0, 0.45, 1.9, 1, "metalSheet", draw=cans)
    solid_(HALL, "w.cans1", wall_(2.0, WB + 0.12, math.pi), 0, -0.25, z, 1.7, 0.45, 1.9, 1, "metalSheet", draw=cans); KIT.light((*F(1.9, 5.3), z + 2.2), WHITEC, 200, 4.5, "house")
    # The office of the greenhouse manager.
    desk(HALL, "w.desk", wall_(0.2, 7.75, math.pi / 2), 0, -0.45, z, 1, chair=False, seed=4); cabinet(HALL, "w.files", wall_(2.0, WS + 0.12, math.pi), -0.45, -0.02, z, 1, 3); books(HALL, "w.books", wall_(WX - 0.18, 10.3, -math.pi / 2), -0.0, -0.02, z, 1.5, 1.9, 1, seed=5)
    KIT.light((*F(1.9, 9.2), z + 2.2), WARMC, 300, 6, "house"); m = floor_mesh("h.floor", F, 1.5, 8); stool(m, 1.35, 7.8, z)
    p = min((q for q in KIT.panels if q.name.startswith("h.j1")), key=lambda q: math.dist(q.center[:2], F(1.2, WS))); poster(p.mesh(F(0, 0, 0), True), Frame(1.0, WS + 0.012, math.pi), 0, 0, z, "FROST", ("WATCH THE HEATERS", "CALL BEFORE 5 AM", "NIGHTS UNDER 28 F"))


def pot_loft(F):
    z = MEZ; k = 0
    for u, v, n in ((0.75, 3.0, 9), (0.75, 4.2, 8)):
        p, m = thing(f"w.lpots{k}", F, u, v, z, (0.95, 0.95, 0.85), "woodDoor", inside=True); k += 1; p.props["storey"] = 2
        for i in range(3):
            for j in range(3):
                if roll(k, i, j) < 0.15: continue
                pots_stack(m, -0.3 + 0.3 * i, -0.3 + 0.3 * j, 0, 0.13, 3 + int(n * roll(k, i, j, "h")), (POT, BLACKPOT)[int(roll(k, "m") * 2)])
    for i, (u, v, t) in enumerate(((2.5, 2.2, 0.1), (0.95, 10.4, -0.1), (2.55, 9.6, 0.05))):
        p, m = thing(f"w.lbox{i}", F, u, v, z, (1.1, 0.75, 0.6), "woodDoor", t, inside=True); p.props["storey"] = 2; m.box((-0.55, -0.37, 0), (0.55, 0.37, 0.56), "paint#a9824f@0.35", "z-")
        for j in range(5): m.box((-0.5 + 0.2 * j, -0.3, 0.56), (-0.36 + 0.2 * j, 0.3, 0.6), BLACKPOT, "z-")
    p = by("h.ra.0.0") if any(q.name == "h.ra.0.0" for q in KIT.panels) else None
    KIT.light((*F(2.0, 6.0), z + 2.4), WARMC, 260, 6, "house")


def teaching_lab():
    F, z = H2, F2; U0, U1 = L2, LAB[3]
    def scopes(m, w, d, h, seed):
        for i in range(int(w / 1.0)):
            x = -w / 2 + 0.5 + i; y = -0.1
            if roll(seed, i) < 0.25: m.box((x - 0.2, y - 0.14, h), (x + 0.2, y + 0.14, h + 0.02), "paint#e9e5d6@0.15", "z-"); [blade(m, (x - 0.14 + 0.1 * q, y - 0.1, h + 0.025), (0.1, 1, 0), 0.2, 0.05, growing.DRY[q % 3], 0) for q in range(3)]; continue
            m.box((x - 0.09, y - 0.12, h), (x + 0.09, y + 0.12, h + 0.04), IRON, "z-"); m.box((x - 0.035, y + 0.05, h + 0.04), (x + 0.035, y + 0.11, h + 0.32), "paint#dcdcd4@0.15"); m.box((x - 0.08, y - 0.1, h + 0.13), (x + 0.08, y + 0.08, h + 0.15), IRON); m.tube((x, y - 0.02, h + 0.2), (x, y - 0.02, h + 0.34), 0.028, IRON, 7); m.tube((x, y - 0.02, h + 0.34), (x, y - 0.14, h + 0.42), 0.02, IRON, 6)
    for i, u in enumerate((31.6, 34.2)):  # two long benches across the room
        G = Frame(*F(u, 0), F.angle + math.pi / 2); workbench(HALL, f"w.lab{i}", G, 7.1, -0.45, 12.0, 0.45, z, 1, "paint#2f3335@0.1", 0.92, "planks#a88a5e@0.2", lambda m, w, d, h, i=i: scopes(m, w, d, h, f"l{i}"))
        m = floor_mesh("c.floor", F, u, 9.5); [stool(m, u + s * 0.85, 7.7 + 1.0 * k, z) for s in (-1, 1) for k in range(5) if roll("st", i, s, k) > 0.25 and not (s < 0 and i == 0 and k > 9)]
    host = min((p for p in KIT.panels if p.name.startswith("c.wm") and p.kind == "wall" and not p.props.get("opening")), key=lambda p: math.dist(p.center[:2], F(L2, 8.3))); m = host.mesh(F(0, 0, 0), True)
    n = min((p for p in KIT.panels if p.name.startswith("c.n") and p.kind == "wall" and not p.props.get("opening")), key=lambda p: math.dist(p.center[:2], F(32.5, LAB[1]))); m = n.mesh(F(0, 0, 0), True); whiteboard(Frame(0, 0), m, 31.95 - 0.25, 33.3, LAB[1] - 0.2, z, -1)
    p, m = thing("w.press", F, 30.28, 12.1, z, (0.75, 0.6, 1.0), "woodDoor", inside=True); m.box((-0.35, -0.28, 0), (0.35, 0.28, 0.6), "planks#a88a5e@0.3", "z-"); [m.box((-0.27, -0.2, 0.62 + 0.045 * i), (0.27, 0.2, 0.655 + 0.045 * i), ("planks#8a6238@0.2", "paint#d8cfb8@0.2")[i % 2]) for i in range(6)]; m.tube((0, 0, 0.88), (0, 0, 1.0), 0.02, IRON, 6)
    KIT.light((*F(32.0, 9.5), z + 2.9), WHITEC, 620, 8, "house"); KIT.light((*F(35.0, 9.5), z + 2.9), WHITEC, 620, 8, "house"); KIT.light((*F(33.2, 2.3), z + 2.7), WHITEC, 460, 7, "house")
    for i, (u, v, c) in enumerate(((30.6, 1.0, "paint#e4e6de@0.3"), (31.9, 1.0, "paint#e4e6de@0.3"), (30.6, 2.4, "paint#38607c@0.35"))):  # nutrient tanks A, B and acid
        p, m = thing(f"w.tank{i}", F, u, v, z, (1.05, 1.05, 1.6), "metalSheet", inside=True); m.lathe([(0.5, 0), (0.52, 0.05), (0.52, 1.35), (0.42, 1.5), (0.16, 1.52), (0.16, 1.58), (0.0, 1.6)], (0, 0, 0), c, 14); small(m, ("A", "B", "ACID")[i], (0, 0.528, 0.85), 0.2 if i < 2 else 0.13, "paint#26282b@0.1", (-1, 0, 0)); m.tube((0.2, 0.3, 1.5), (0.2, 0.3, 2.3), 0.025, WHITEPOT, 5)
    p, m = thing("w.dose", F, 34.6, 0.0 - 0.3 + 0.1, z, (1.5, 0.5, 1.7), "metalSheet", inside=True); m.box((-0.7, -0.2, 0.7), (0.7, -0.12, 1.65), "paint#dfe0d8@0.2")
    for i in range(4): m.tube((-0.5 + 0.33 * i, 0.02, 0.75), (-0.5 + 0.33 * i, 0.02, 1.3), 0.05, ("paint#3a6a9a@0.2", "paint#4d8a5a@0.2", "paint#a8432f@0.2", "paint#c9a336@0.2")[i], 7); m.tube((-0.5 + 0.33 * i, 0.02, 0.0), (-0.5 + 0.33 * i, 0.02, 0.75), 0.02, WHITEPOT, 5)
    m.box((0.1, -0.12, 1.38), (0.6, -0.05, 1.62), IRON); m.quad((0.15, -0.048, 1.43), (0.45, -0.048, 1.43), (0.45, -0.048, 1.58), (0.15, -0.048, 1.58), "paint#7fd09a@0!0.4", (0, 1, 0))


def everything(): first_house(); second_house(); potting_shed(); teaching_lab()
