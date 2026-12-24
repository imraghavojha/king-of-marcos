"""The garage up the drive: two bays and a workshop below, a loft above that was once somebody's room and now holds the files."""
from plan import *
from things import *
from hill import cabinet, partitions, plate
from porch import balusters, flight
from street import Street

V1 = 9.45  # between the bays and the workshop
WELL = (6.1, 9.6, 7.27, 12.9)
CEIL1 = GU - 0.24
DRIVE = "concreteWorn#a39d90@0.55"


def wall(name, a, b): return Facade(KIT, name, GA(*a), GA(*b), 0, 0)


def shell():
    G = GARAGE; ring = {"w": ((0, 0), (0, GL)), "n": ((0, GL), (GW, GL)), "e": ((GW, GL), (GW, 0)), "s": ((GW, 0), (0, 0))}; stone = House(KIT, "concreteWorn#a9a294@0.55", TRIM, "concreteWorn#8f897b@0.6")
    for tag, (a, b) in ring.items():
        lo = {"w": 0.1, "n": -1.8, "e": -1.8, "s": 0.0}[tag]; stone.run(wall(f"g.b{tag}", a, b), f"g.base.{tag}", lo - 0.3, GF - 0.2, 0, build="concrete", thick=0.3, base=False, step=3.6)
    v = lambda x: x
    front = [dict(at=3.35, w=2.6, h=2.35, sill=0.0, kind="shut", leaves=2, style="boards", glazed=0.0, colour="paint#41574c@0.4", inset="paint#4d665a@0.4", casing=0.13), dict(at=6.75, w=2.6, h=2.35, sill=0.0, kind="gap", casing=0.13), leaf(10.6, 1.1, 2.1, glazed=0.45, colour="paint#41574c@0.4"), sash(12.8, 0.95, 1.25, 1.0)]
    low = GF - 0.26
    G.run(wall("g.w", *ring["w"]), "g.w", GF, GU, 1, front, foot=GF - 0.06, low=low, base=False); G.run(wall("g.n", *ring["n"]), "g.n", GF, GU, 1, [sash(2.0, 0.95, 1.25, 1.0), sash(5.2, 0.95, 1.25, 1.0)], low=low, base=False)
    G.run(wall("g.e", *ring["e"]), "g.e", GF, GU, 1, [sash(2.6, 0.95, 1.1, 1.15), sash(7.2, 0.95, 1.1, 1.15), sash(10.8, 0.95, 1.1, 1.15)], low=low, base=False); G.run(wall("g.s", *ring["s"]), "g.s", GF, GU, 1, [], low=low, base=False)
    room = "plaster#c8b98f@0.3"; blind = ("blind", "canvas#cfc3a4@0.35", 0.3)
    G.run(wall("g.W", *ring["w"]), "g.W", GU, GP, 2, [sash(2.2, 0.95, 1.55, 0.7), sash(5.4, 0.95, 1.55, 0.7, cloth=blind), sash(8.7, 0.95, 1.55, 0.7), sash(12.0, 0.95, 1.55, 0.7)], room=room); G.run(wall("g.N", *ring["n"]), "g.N", GU, GP, 2, [sash(2.4, 0.95, 1.55, 0.7), sash(5.0, 0.95, 1.55, 0.7)], room=room)
    G.run(wall("g.E", *ring["e"]), "g.E", GU, GP, 2, [sash(2.4, 0.95, 1.55, 0.7), sash(6.2, 0.95, 1.55, 0.7, cloth=blind), sash(9.4, 0.95, 1.55, 0.7), sash(12.2, 0.95, 1.55, 0.7)], room=room); G.run(wall("g.S", *ring["s"]), "g.S", GU, GP, 2, [leaf(GW - 4.85, 1.1, 2.1, glazed=0.45, colour="paint#41574c@0.4"), sash(5.8, 0.95, 1.55, 0.7)], room=room, foot=GU - 0.06)
    for tag, (a, b) in ring.items():  # belt course, corner boards, frieze
        f = wall(f"g.t{tag}", a, b)
        for lvl, z0, z1 in ((tag, GF, GU), (tag.upper(), GU, GP)):
            row = [p for p in KIT.panels if p.name.startswith(f"g.{lvl}.") and p.name.count(".") == 2 and p.kind == "wall"]; s = 0.0
            for i, p in enumerate(row):
                w = p.props["size"][0]; m = f.mesh(p); lo, hi = (z1 - 0.12, z1 + 0.02) if lvl == tag else (z1 - 0.22, z1); m.box((s, 0, lo), (s + w, 0.045, hi), G.trim, "x- x+ y-")
                if i == 0: m.box((0, 0, z0 - 0.2), (0.12, 0.03, lo), G.trim, "y- z- z+ x-")
                if i == len(row) - 1: m.box((f.length - 0.12, 0, z0 - 0.2), (f.length, 0.03, lo), G.trim, "y- z- z+ x+")
                s += w


def turned_plate(name, parts, z, thick, build, storey, over, under, holes=(), edge=None):
    """`plate` works along the axes; the garage stands a hair askew, so its floors are cut in its own frame."""
    made = []
    for u0, v0, u1, v1 in parts:
        nu, nv = max(1, math.ceil((u1 - u0) / 3.2)), max(1, math.ceil((v1 - v0) / 3.2))
        us, vs = sorted({u0 + (u1 - u0) * i / nu for i in range(nu + 1)}), sorted({v0 + (v1 - v0) * i / nv for i in range(nv + 1)})
        for a, b in zip(us, us[1:]):
            for c, d in zip(vs, vs[1:]):
                x, y = GA((a + b) / 2, (c + d) / 2); p = KIT.panel(f"{name}.{len(made)}", "floor", build, (x, y, z - thick / 2), GA.angle, 0, (b - a, d - c, thick), storey); m = p.mesh((x, y, 0), True); w, h = (b - a) / 2, (d - c) / 2
                m.face([(-w, -h, z), (w, -h, z), (w, h, z), (-w, h, z)], over, (0, 0, 1)); made.append(p); ROOM.floors.append((x - w, y - h, x + w, y + h, z, p))
                if under: m.face([(-w, -h, z - thick), (w, -h, z - thick), (w, h, z - thick), (-w, h, z - thick)], under, (0, 0, -1))
    return made


def floors():
    u0, u1, v0, v1 = 0.17, GW - 0.17, 0.17, GL - 0.17; slab = "concreteWorn#8d877b@0.6"
    turned_plate("g.floor", [(u0, v0, u1, V1), (u0, V1, u1, v1)], GF, 0.2, "slab", 1, slab, None)
    for a, b in ((0.17, 2.65), (4.9, 4.6), (2.53, 4.6), (4.9, 9.45), (2.53, 9.45), (4.9, 11.7), (2.53, 11.7), (4.9, 1.6), (2.53, 1.6)):
        x, y = GA(a, b); lo = min(land(x, y), land(x + 0.4, y), land(x, y + 0.4), 0.6) - 0.6; p = KIT.panel(f"g.pier{a}{b}", "column", "block", (x, y, (lo + GF - 0.2) / 2), 0, 0, (0.4, GF - 0.2 - lo, 0.4), 0); p.mesh((x, y, 0), True).box((-0.2, -0.2, GF - 0.3), (0.2, 0.2, GF - 0.21), "concrete#8d877b@0.6", "z- z+")
    a, b, c, d = WELL; loft = "planks#8d7049@0.55"; under = "planks#b9a684@0.45"
    turned_plate("g.loft", [(u0, v0, u1, b), (u0, b, a, d), (c, b, u1, d), (u0, d, u1, v1)] if c < u1 - 0.05 else [(u0, v0, u1, b), (u0, b, a, d), (u0, d, u1, v1)], GU, 0.22, "woodFloor", 2, loft, under)
    P = partitions(HALL); look = Looks("planks#a8906c@0.4", None, None, "paint#ddd8c9@0.4", "paint#41574c@0.3", "planks#7a6547@0.4")
    P("g.mid", GA(0.18, V1), GA(GW - 0.18, V1), GF, GU - 0.22, 1, [hill.door(1.2, "open", 1.15, panels="half", swing=1)], 0.14, (False, False), "studSiding", kind="wall", looks=look)
    look = Looks("plaster#c8b98f@0.3", None, None, "paint#d8d0be@0.3", "paint#8a8f7f@0.3", "paint#d8d0be@0.3")
    P("g.loftwall", GA(0.16, 7.05), GA(GW - 0.16, 7.05), GU, GP + 0.05, 2, [hill.door(1.6, None, 1.15)], 0.12, (False, False), looks=look)
    for i, (a, b) in enumerate(((3.7, 4.72), (3.7, 8.75), (3.7, 11.8))): x, y = GA(a, b); hill.column(HALL, f"g.post{i}", x, y, GF, GU - 0.22, 1, 0.075, "lumber#8b6a48@0.5", True, "woodPost"); m = ROOM.above(x, y, GF + 1); GA.box(m, (a - 0.08, max(b - 1.3, 0.2), GU - 0.42), (a + 0.08, b + (0.62 if i == 1 else 1.3), GU - 0.22), "lumber#8b6a48@0.5", "z+")


def roof():
    o, half = 0.5, GW / 2; k = (GR - GP - 0.12) / half; e = GP + 0.12 - k * o; q = lambda u, v, z: GA(u, v, z); r0, r1 = q(half, half, GR), q(half, GL - half, GR); a, b, c, d = q(-o, -o, e), q(GW + o, -o, e), q(GW + o, GL + o, e), q(-o, GL + o, e); wood = "lumber#8b6a48@0.5"
    def rafters(p, cell):
        O, x, y, n = p.frame; m, g = p.mesh(O, True), p.mesh(O); u0, u1, low = min(t[0] for t in cell), max(t[0] for t in cell), max(t[1] for t in cell)
        for i in range(math.ceil(u0 / 0.61 + 0.01), math.floor(u1 / 0.61 - 0.01) + 1):
            u = i * 0.61; cross = sorted(s[1] + (t[1] - s[1]) * (u - s[0]) / (t[0] - s[0]) for s, t in zip(cell, cell[1:] + cell[:1]) if abs(t[0] - s[0]) > 1e-6 and min(s[0], t[0]) <= u <= max(s[0], t[0]))
            if len(cross) > 1 and cross[-1] - cross[0] > 0.3: m.box((u - 0.022, cross[0], -0.15), (u + 0.022, cross[-1], -0.02), RAW, "z+ y- y+")
        if O[2] + x[2] * u0 + y[2] * low < e + 0.05: s = [t[0] for t in cell if abs(t[1] - low) < 1e-3]; g.box((min(s), low - 0.02, -0.15), (max(s), low + 0.02, 0.0), GARAGE.trim, "x- x+ z+"); g.box((min(s), low + 0.02, -0.12), (max(s), low + 0.12, -0.03), "seamMetal#aeb3b0@0.4", "x- x+ y-"); g.face([(min(s), low - o, -0.03), (max(s), low - o, -0.03), (max(s), low, -0.03), (min(s), low, -0.03)], "planks#d3ccb9@0.4", (0, 0, -1))
    for tag, pts in (("w", [r0, r1, d, a]), ("e", [r1, r0, b, c]), ("s", [r0, a, b]), ("n", [r1, c, d])): KIT.slope(f"roof.g{tag}", pts, "trussMetal", 3, "seamMetal#aab0ae@0.45", back=wood, each=rafters, thickness=0.16, step=(3.4, 4.8))
    p = KIT.panel("roof.gcap", "roof", "trussMetal", (*GA(half, GL / 2), GR), GA.angle + math.pi / 2, 0, (GL - 2 * half, 0.1, 0.3), 3); m = p.mesh((*GA(half, GL / 2), GR)); l = (GL - 2 * half) / 2 + 0.1
    for s in (1, -1): m.face([(-l, 0, 0.05), (l, 0, 0.05), (l, 0.17 * s, -0.05), (-l, 0.17 * s, -0.05)], "seamMetal#9ca2a0@0.4", (0, s, 2))
    m.lathe([(0.2, 0.0), (0.2, 0.25), (0.28, 0.27), (0.0, 0.42)], (0, 0, 0.03), "seamMetal#8f9694@0.4", 10)


def stairs():
    ROOM.stairs("g.stair", GA(6.68, 13.42, GF), GA(6.68, 9.62, GU), 1.12, 1, RAW, "lumber#7f6241@0.5", None, (-1,), rail={"top": RAW, "bars": RAW, "high": 0.92}, build="woodFloor", stringer=RAW)
    a, b, c, d = WELL; ROOM.rail("g.wellrail", GA(a - 0.05, b + 0.3), GA(a - 0.05, d), GU, 2, 1.0, {"top": RAW, "bars": RAW}, supports=None); ROOM.rail("g.wellend", GA(a, d + 0.05), GA(c, d + 0.05), GU, 2, 1.0, {"top": RAW, "bars": RAW})
    # Outside, along the uphill end.
    u0, u1, w = 4.1, 5.6, 1.2; foot = land(*GA(0.2, -0.65), False); top = GU - 0.04
    x, y = GA((u0 + u1) / 2, -w / 2 - 0.03); p = KIT.panel("g.land", "floor", "woodFloor", (x, y, top - 0.08), GA.angle, 0, (u1 - u0, w, 0.16), 2, supports="g.lp0,g.lp1"); m = p.mesh((x, y, 0)); m.box((-(u1 - u0) / 2, -w / 2, top - 0.16), ((u1 - u0) / 2, w / 2, top), "planks#8d8a80@0.5"); ROOM.floors.append((x - 0.75, y - 0.6, x + 0.75, y + 0.6, top, p))
    for i, (a, b) in enumerate(((u0 + 0.08, -w + 0.05), (u1 - 0.08, -w + 0.05))): x, y = GA(a, b); q = KIT.panel(f"g.lp{i}", "column", "woodPost", (x, y, (-0.1 + top - 0.16) / 2), GA.angle, 0, (0.13, top - 0.16 + 0.1, 0.13), 0); q.mesh((x, y, 0)).box((-0.065, -0.065, -0.1), (0.065, 0.065, top - 0.16), "lumber#847d6e@0.5", "z- z+")
    n = math.ceil((top - foot) / 0.182); flight("g.steps", GA(u0 - 0.262 * (n - 1), -w / 2 - 0.03, foot), GA(u0, -w / 2 - 0.03, top), w - 0.05, n, 1, "g.land,g.lp0", "planks#8d8a80@0.5", "lumber#847d6e@0.5")
    r = u0 - 0.262 * (n - 1); balusters("g.rail0", GA(r + 0.1, -w + 0.02), GA(u0, -w + 0.02), foot + 0.1, top, 2, "g.steps,g.land", 0.2); balusters("g.rail1", GA(u0, -w + 0.02), GA(u1, -w + 0.02), top, top, 2, "g.land", 0.2); balusters("g.rail2", GA(u1 - 0.04, -w + 0.06), GA(u1 - 0.04, -0.06), top, top, 2, "g.land", 0.2)
    host = KIT.panel("g.apron", "parapet", "slab", (*GA(-0.85, 5.05), 0.6), GA.angle, 0, (1.66, 1.2, 6.1), 0); m = host.mesh((*GA(-0.85, 5.05), 0)); lo = lambda v: min(GF - 0.02, max(land(*GA(-1.7, v)), 0.9) + 0.02)
    for i in range(6): v0, v1 = 2.0 + 6.1 * i / 6, 2.0 + 6.1 * (i + 1) / 6; m.face([(0.82, v0 - 5.05, GF - 0.01), (0.82, v1 - 5.05, GF - 0.01), (-0.85, v1 - 5.05, lo(v1)), (-0.85, v0 - 5.05, lo(v0))], DRIVE, (0, 0, 1))


def below():
    z = GF; F = GA; S = lambda name, G, u, v, w, d, h, draw, build="woodDoor", **k: hill.solid(HALL, name, G, u, v, z, w, d, h, 1, build, draw=draw, **k)
    def car(m, w, d, t): G = m; draped(shifted(m, -t / 2), w, d, t, "canvas#b8b09c@0.45", [(0, 0.42), (0.04, 0.55), (0.26, 0.64), (0.4, 0.98), (0.68, 1.0), (0.86, 0.66), (0.97, 0.6), (1, 0.4)]); [m.tube((x, s * (d / 2 - 0.12), -t / 2 + 0.3), (x, s * (d / 2 + 0.03), -t / 2 + 0.3), 0.3, "paint#141414@0.5", 12) for x in (-1.35, 1.35) for s in (-1, 1)]
    S("g.car", F, 4.0, 2.75, 4.5, 1.7, 1.42, car, "metalSheet")
    def cart(m, w, d, t):
        b = -t / 2; green, dark = "paint#6b2a2c@0.25", "paint#1a1b1c@0.3"; m.box((-w / 2, -d / 2, b + 0.28), (w / 2, d / 2, b + 0.42), dark); m.box((w / 2 - 0.55, -d / 2 + 0.04, b + 0.42), (w / 2, d / 2 - 0.04, b + 0.85), green); m.box((-w / 2, -d / 2, b + 0.42), (-0.1, d / 2, b + 0.52), "planks#8c7a5c@0.4"); m.box((0.0, -d / 2 + 0.05, b + 0.42), (0.45, d / 2 - 0.05, b + 0.72), "canvas#d2c8b0@0.25"); m.box((-0.06, -d / 2 + 0.05, b + 0.72), (0.06, d / 2 - 0.05, b + 1.12), "canvas#d2c8b0@0.25"); m.box((-0.12, -d / 2 - 0.02, t / 2 - 0.05), (w / 2 - 0.15, d / 2 + 0.02, t / 2), "paint#d8d3c6@0.3")
        for x in (-0.08, w / 2 - 0.25):
            for s in (-1, 1): m.tube((x, s * (d / 2 - 0.03), b + 0.5), (x, s * (d / 2 - 0.03), t / 2 - 0.04), 0.016, dark, 5, caps=False)
        for x in (-w / 2 + 0.35, w / 2 - 0.38):
            for s in (-1, 1): m.tube((x, s * (d / 2 - 0.16), b + 0.23), (x, s * d / 2, b + 0.23), 0.23, "paint#141414@0.4", 12); m.tube((x, s * d / 2, b + 0.23), (x, s * (d / 2 + 0.01), b + 0.23), 0.11, "steel#8f9496@0.3", 8)
        m.beam((0.72, -0.25, b + 0.8), (0.5, -0.25, b + 1.08), 0.03, 0.03, dark); m.lathe([(0.17, 0.0), (0.185, 0.015), (0.17, 0.03)], (0.5, -0.25, b + 1.08), dark, 12); [m.tube((w / 2, y, b + 0.68), (w / 2 + 0.015, y, b + 0.68), 0.07, "paint#e8e4d2@0.1", 9) for y in (-0.38, 0.38)]
        for i in range(3): m.lathe([(0.17, 0), (0.2, 0.32), (0.18, 0.32), (0.0, 0.26)], (-w / 2 + 0.3 + 0.28 * i, -0.28 + 0.3 * (i % 2), b + 0.52), "clayTile#a35c40@0.4", 9)
    S("g.cart", Frame(*GA(5.0, 7.7), GA.angle + math.pi), 0, 0, 2.6, 1.15, 1.75, cart, "metalSheet")
    wallw = Frame(*GA(GW - 0.18, 0), GA.angle - math.pi / 2)  # the east wall, seen from the bays: u runs toward -v
    rack("g.rackA", Frame(*GA(1.5, 0.2), GA.angle + math.pi), 0, 0, z, 1.7, 1.9, 1, 3); rack("g.rackB", Frame(*GA(3.6, 0.2), GA.angle + math.pi), 0, 0, z, 1.9, 1.9, 1, 4)
    def mower(m, w, d, t): b = -t / 2; m.box((-0.28, -0.3, b + 0.08), (0.28, 0.4, b + 0.26), "paint#9a2f25@0.4"); m.lathe([(0.15, 0), (0.15, 0.18), (0.05, 0.22)], (0, 0.05, b + 0.26), "paint#1a1b1c@0.3", 9); [m.tube((x, y, b + 0.1), (x + 0.05 * (1 if x > 0 else -1), y, b + 0.1), 0.1, "paint#141414@0.4", 8) for x in (-0.28, 0.28) for y in (-0.25, 0.35)]; [m.beam((x, 0.35, b + 0.2), (x, d / 2, t / 2), 0.02, 0.02, IRON) for x in (-0.22, 0.22)]; m.beam((-0.22, d / 2, t / 2), (0.22, d / 2, t / 2), 0.025, 0.025, IRON)
    S("g.mower", Frame(*GA(6.7, 5.0), GA.angle), 0, 0, 0.6, 1.3, 1.0, mower, "metalSheet")
    m = ROOM.on(*GA(0.6, 5.0), z)
    for i in range(5): GA.box(m, (0.22 + 0.02 * i, 8.55 + 0.04 * i, z), (0.26 + 0.02 * i, 8.6 + 0.04 * i, z + 2.2 + 0.1 * (i % 3)), "lumber#a8865c@0.3", "z-")  # boards leaning
    for k, (u, v, r) in enumerate(((1.6, 6.2, 0.35), (2.1, 5.6, 0.22), (3.1, 7.6, 0.28))): x, y = GA(u, v); m = ROOM.on(x, y, z); m.face([(x + r * (1 + 0.2 * math.sin(3 * t + k)) * math.cos(t), y + r * 0.8 * math.sin(t), z + 0.004) for t in [2 * math.pi * i / 12 for i in range(12)]], "paint#2b2723@0.3", (0, 0, 1))
    # The workshop.
    east = Frame(*GA(GW - 0.18, 11.3), GA.angle - math.pi / 2); north = Frame(*GA(3.6, GL - 0.18), GA.angle)
    def bench(m, w, d, t):
        m.box((-w / 2, -d / 2, t / 2 - 0.07), (w / 2, d / 2, t / 2), "planks#7a5a38@0.4"); m.box((-w / 2 + 0.1, -d / 2 + 0.1, -t / 2 + 0.2), (w / 2 - 0.1, d / 2, -t / 2 + 0.24), RAW)
        for x in (-w / 2 + 0.06, 0, w / 2 - 0.06): [m.box((x - 0.05, y - 0.05, -t / 2), (x + 0.05, y + 0.05, t / 2 - 0.07), RAW, "z- z+") for y in (-d / 2 + 0.06, d / 2 - 0.06)]
        m.box((-w / 2 + 0.2, -d / 2 - 0.05, t / 2), (-w / 2 + 0.36, -d / 2 + 0.16, t / 2 + 0.14), "steel#3d5a6a@0.4"); m.box((-w / 2 + 0.2, -d / 2 - 0.16, t / 2 + 0.02), (-w / 2 + 0.36, -d / 2 - 0.09, t / 2 + 0.14), "steel#3d5a6a@0.4"); m.tube((-w / 2 + 0.28, -d / 2 - 0.3, t / 2 + 0.06), (-w / 2 + 0.28, -d / 2 - 0.16, t / 2 + 0.06), 0.015, IRON, 6)
        for i in range(7): x = -w / 2 + 0.6 + 0.3 * i; m.lathe([(0.045 + 0.02 * (i % 3), 0), (0.045 + 0.02 * (i % 3), 0.11 + 0.03 * (i % 2)), (0, 0.11 + 0.03 * (i % 2))], (x, 0.18, t / 2), pick(("steel#8f9496@0.3", "paint#8a3b2a@0.3", "paint#c8b254@0.3", "paint#3c5c55@0.3"), i), 9)
        for i in range(4): m.box((-w / 2 + 0.25 + 0.55 * i, -0.1, -t / 2 + 0.24), (-w / 2 + 0.62 + 0.55 * i, 0.2, -t / 2 + 0.42 + 0.04 * (i % 2)), pick(CARD, "b", i), "z-")
    S("g.bench", north, 0, -0.38, 3.0, 0.7, 0.92, bench); m = ROOM.on(*GA(3.6, 12.5), z)
    north.box(m, (-1.35, -0.03, z + 1.75), (1.35, 0, z + 2.55), "planks#b79a6a@0.3", "y+")
    for i in range(11):  # tools on their nails, two of them only an outline
        a = -1.2 + 0.24 * i; n = north.way(0, -1); q = lambda x, e, o=0.034: north(a + x, -o, z + 2.42 - e); mat = "paint#8d3326@0.2" if i in (3, 8) else ("steel#4b4f52@0.4", "planks#7b5734@0.3", "paint#8a3b2a@0.3")[i % 3]
        m.face([q(-0.018, 0.5 - 0.04 * (i % 4)), q(0.018, 0.5 - 0.04 * (i % 4)), q(0.018, 0.0), q(-0.018, 0.0)], mat, n)
        if i % 3 != 1: m.face([q(-0.07, 0.12, 0.036), q(0.07, 0.12, 0.036), q(0.06, 0.02, 0.036), q(-0.06, 0.02, 0.036)], mat if i in (3, 8) else "steel#6d7275@0.4", n)
    def press(m, w, d, t): b = -t / 2; m.box((-0.22, -0.25, b), (0.22, 0.25, b + 0.06), "steel#3f5a52@0.4", "z-"); m.tube((0, 0.12, b + 0.06), (0, 0.12, t / 2 - 0.1), 0.045, "steel#8f9496@0.3", 8); m.box((-0.17, -0.3, t / 2 - 0.35), (0.17, 0.3, t / 2), "steel#3f5a52@0.4"); m.tube((0, -0.2, t / 2 - 0.62), (0, -0.2, t / 2 - 0.35), 0.03, "steel#8f9496@0.3", 7); m.box((-0.18, -0.36, b + 0.95), (0.18, 0.06, b + 1.0), "steel#8f9496@0.3")
    S("g.press", Frame(*GA(1.3, 13.5), GA.angle), 0, 0, 0.45, 0.6, 1.7, press, "metalSheet")
    def trestle(m, w, d, t):  # a sign half painted: the office was about to get a new name
        for x in (-w / 2 + 0.25, w / 2 - 0.25): m.beam((x, -0.3, t / 2 - 0.09), (x, 0.3, t / 2 - 0.09), 0.09, 0.08, RAW); [m.beam((x, y * 0.6, t / 2 - 0.12), (x, y, -t / 2), 0.05, 0.05, RAW, up=(1, 0, 0)) for y in (-0.3, 0.3)]
        m.box((-w / 2, -0.36, t / 2 - 0.05), (w / 2, 0.36, t / 2), "paint#5a1c22@0.15"); small(m, "THORNTON HOUSE", (0, 0.12, t / 2 + 0.002), 0.13, "paint#e6dcc0@0.1", (1, 0, 0), up=(0, 1, 0), fit=w - 0.2); small(m, "OFFICE OF", (-0.35, -0.12, t / 2 + 0.002), 0.09, "paint#e6dcc0@0.1", (1, 0, 0), up=(0, 1, 0), fit=0.8); m.lathe([(0.07, 0), (0.07, 0.13), (0.06, 0.12), (0, 0.1)], (w / 2 - 0.25, -0.22, t / 2), "paint#e6dcc0@0.2", 9); m.beam((w / 2 - 0.5, -0.27, t / 2 + 0.01), (w / 2 - 0.35, -0.2, t / 2 + 0.01), 0.02, 0.012, "planks#a8865c@0.2")
    S("g.trestle", Frame(*GA(2.6, 11.4), GA.angle + 0.12), 0, 0, 1.9, 0.72, 0.82, trestle)
    cabinet(HALL, "g.tins", Frame(*GA(5.2, V1 + 0.08), GA.angle + math.pi), 0, 0, z, 1, 2, 1.35, "paint#7d6b45@0.45")
    for u, v, c in ((2.3, 3.6, 340), (2.3, 7.0, 340), (5.8, 5.0, 240), (2.6, 11.6, 420)): bulb(*GA(u, v), GU - 0.22, 0.4, c, "garage", "#ffd29a", "paint#2f4a3f@0.3", 7.5)


def shifted(m, dz):
    """The same mesh, drawn from another floor."""
    class Down:
        def grid(self, rows, *a, **k): return m.grid([[(x, y, z + dz) for x, y, z in r] for r in rows], *a, **k)
        def face(self, pts, *a, **k): return m.face([(x, y, z + dz) for x, y, z in pts], *a, **k)
    return Down()


def loft():
    """Racks of files in both rooms. In the front one the stove, the sink and the wallpaper of whoever lived here."""
    z = GU; back = lambda u, v, a: Frame(*GA(u, v), GA.angle + a)
    for i, (u, v, a, w) in enumerate(((0.18, 3.8, math.pi / 2, 1.9), (GW - 0.18, 2.05, -math.pi / 2, 2.0), (GW - 0.18, 5.4, -math.pi / 2, 1.8), (4.6, 6.98, 0, 2.3))): rack(f"g.files{i}", back(u, v, a), 0, 0, z, w, 2.1, 2, 20 + i)
    rack("g.isle", back(3.75, 3.4, 0), 0, 0, z, 2.2, 1.8, 2, 30, 0.7)
    stack("g.boxes0", back(1.0, 0.7, 2.9), 0, 0, z, 2, 2, 3); stack("g.boxes1", back(6.3, 6.4, 0.2), 0, 0, z, 2, 2, 2, 5); stack("g.boxes2", back(1.3, 9.6, 0.4), 0, 0, z, 2, 3, 2, 6)
    def stove(m, w, d, t): b = -t / 2; m.lathe([(0.24, 0.12), (0.27, 0.2), (0.23, 0.55), (0.27, 0.72), (0.1, 0.76)], (0, 0, b), "steel#24211f@0.5", 12); [m.beam((0.18 * math.cos(k), 0.18 * math.sin(k), b + 0.15), (0.27 * math.cos(k), 0.27 * math.sin(k), b), 0.03, 0.03, "steel#24211f@0.5") for k in (0.8, 2.36, 3.9, 5.5)]; m.tube((0, 0, b + 0.74), (0, 0, t / 2), 0.07, "steel#2f2c2a@0.5", 8, caps=False); m.box((-0.1, -0.29, b + 0.3), (0.1, -0.24, b + 0.48), "steel#383431@0.5", "y+")
    hill.solid(HALL, "g.stove", back(4.3, 13.4, 0), 0, 0, z, 0.55, 0.55, 2.75, 2, "metalSheet", draw=stove)
    def sink(m, w, d, t): b = t / 2; m.box((-w / 2, -d / 2, b - 0.2), (w / 2, d / 2, b), "paint#e2ddd0@0.3", "z+"); m.face([(-w / 2 + 0.05, -d / 2 + 0.05, b - 0.14), (w / 2 - 0.05, -d / 2 + 0.05, b - 0.14), (w / 2 - 0.05, d / 2 - 0.05, b - 0.14), (-w / 2 + 0.05, d / 2 - 0.05, b - 0.14)], "paint#cfc6b2@0.5", (0, 0, 1)); m.box((-w / 2, d / 2 - 0.03, b), (w / 2, d / 2, b + 0.3), "paint#e2ddd0@0.3"); [m.box((x - 0.03, -d / 2 + 0.02, -b), (x + 0.03, -d / 2 + 0.08, b - 0.2), RAW, "z- z+") for x in (-w / 2 + 0.05, w / 2 - 0.05)]; [m.tube((x, d / 2 - 0.03, b + 0.2), (x, 0.05, b + 0.16), 0.012, "steel#9a9c9b@0.3", 5) for x in (-0.1, 0.1)]
    hill.solid(HALL, "g.sink", back(0.18, 10.5, math.pi / 2), 0, -0.25, z, 0.7, 0.45, 0.85, 2, draw=sink)
    def bed(m, w, d, t):
        b = -t / 2; iron = "paint#d6cdb8@0.45"; m.box((-w / 2 + 0.05, -d / 2 + 0.03, b + 0.38), (w / 2 - 0.05, d / 2 - 0.03, b + 0.52), "canvas#a79a7d@0.45"); [m.face([(-w / 2 + 0.05 + 0.24 * i, s * (d / 2 - 0.029), b + 0.38), (-w / 2 + 0.1 + 0.24 * i, s * (d / 2 - 0.029), b + 0.38), (-w / 2 + 0.1 + 0.24 * i, s * (d / 2 - 0.029), b + 0.52), (-w / 2 + 0.05 + 0.24 * i, s * (d / 2 - 0.029), b + 0.52)], "canvas#5d6a78@0.4", (0, s, 0)) for i in range(7) for s in (1, -1)]
        for x, h in ((-w / 2, t), (w / 2, t * 0.75)): [m.tube((x, y, b), (x, y, b + h), 0.018, iron, 6) for y in (-d / 2, d / 2)]; [m.beam((x, -d / 2, b + h * k), (x, d / 2, b + h * k), 0.02, 0.02, iron) for k in (0.55, 0.97)]; [m.tube((x, -d / 2 + d * j / 5, b + h * 0.55), (x, -d / 2 + d * j / 5, b + h * 0.97), 0.009, iron, 4, caps=False) for j in range(1, 5)]
    hill.solid(HALL, "g.bed", back(2.3, 13.3, 0), 0, 0, z, 1.9, 0.85, 1.05, 2, "woodPost", draw=bed)
    m = ROOM.on(*GA(3.4, 11), z); photo(m, back(0.165, 8.0, math.pi / 2), 0, z + 1.5, 0.3, 0.38, "one", "loft"); photo(m, back(0.165, 11.4, math.pi / 2), 0.0, z + 1.6, 0.24, 0.3, "gone", "loft2", 0.06)
    ROOM.chair(*GA(4.6, 10.2), z, 2.0, "planks#7b5734@0.3", "planks#5c4025@0.3"); trunk("g.trunk", back(1.0, 12.2, math.pi / 2), 0, 0, z, 2, 5)
    for v in (2.8, 5.6, 9.2, 11.6):  # tie beams carry the bulbs
        host = min((p for p in KIT.panels if p.name.startswith("g.W.")), key=lambda p: math.dist(p.center[:2], GA(0, v))); m = host.mesh((0, 0, 0), True); c, s = math.cos(host.yaw), math.sin(host.yaw); m.beam(*[(x * c + y * s, y * c - x * s, GP - 0.06) for x, y in (GA(0.05, v), GA(GW - 0.05, v))], 0.12, 0.12, RAW, caps=False)
    for i, (u, v) in enumerate(((3.7, 2.8), (3.7, 9.2))): x, y = GA(u, v); m = ROOM.on(x, y, GU); m.tube((x, y, GP - 0.55), (x, y, GP - 0.1), 0.006, IRON, 4, caps=False); m.lathe([(0.0, -0.09), (0.032, -0.05), (0.02, 0.0)], (x, y, GP - 0.55), "paint#fff0cf@0!0.7", 6); m.lathe([(0.03, 0.03), (0.17, -0.05), (0.16, -0.06)], (x, y, GP - 0.55), "paint#2f4a3f@0.3", 10); KIT.light((x, y, GP - 0.75), "#ffd29a", 340, 8, "garage")


def everything(): shell(); floors(); roof(); stairs(); below(); loft()
