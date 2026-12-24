"""The head house, c64503: the potting shed with its red roof, a boiler, a store, an office, and a loft full of pots."""
from glass import *
from house2 import gap_, sheet

SHED = House(KIT, METALWALL, TRIM, PLYWOOD, TRIM, "paint#4d6a5a@0.25"); SLOPE = (RH - EH) / (WH / 2)
under = lambda v: RH - SLOPE * abs(v - WH / 2)   # the roof's upper face
STAIR = (4.0, 5.3, 1.3, 5.3)                     # u0, u1, foot v, head v: up along the wall of the small rooms


def everything():
    z = FH; P = HEAD; w = SHED; r = lambda u0, v0, u1, v1: [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]
    for i in range(3):
        for j in range(3): u0, u1 = 0.09 + (LH - 0.18) * i / 3, 0.09 + (LH - 0.18) * (i + 1) / 3; v0, v1 = 0.09 + (WH - 0.18) * j / 3, 0.09 + (WH - 0.18) * (j + 1) / 3; sheet(f"h.floor{i}{j}", r(u0, v0, u1, v1), z, "concreteWorn#a39b8a@0.6", 0)
    ring = [P(LH, 0), P(0, 0), P(0, WH), P(LH, WH), P(LH, 0)]
    for i, (a, b) in enumerate(zip(ring, ring[1:])):
        f = Facade(KIT, "h.b", a, b)
        for k, (s0, s1) in enumerate(spread(0, f.length, 4.4)): p = f.panel(f"h.base{i}{k}", s0, s1, LOW, z - 0.1, "concrete", 0.2, 0, out=0.03); f.mesh(p).box((s0, -0.17, LOW), (s1, 0.03, z - 0.1), BLOCK, "z-")
    base = dict(foot=z - 0.1, build="metalSheet")
    w.run(Facade(KIT, "h.s", P(LH, 0), P(0, 0)), "h.s", z, EH, 1, [gap_(3.6, 2.8, 2.7), sash(7.2, 1.6, 1.1, 1.4, pairs=2), leaf(11.6, 1.2, 2.15, style="boards", inset="paint#3f5a4c@0.3")], **base)   # to the yard
    w.run(Facade(KIT, "h.n", P(0, WH), P(LH, WH)), "h.n", z, EH, 1, [sash(2.0, 1.6, 1.3, 1.0, pairs=2, cloth=("blind", "paint#d8d2c0@0.3", 0.35)), sash(5.6, 2.4, 1.25, 1.1, pairs=3), sash(8.4, 2.4, 1.25, 1.1, pairs=3), leaf(11.5, 1.3, 2.2, glazed=0.5, inset="paint#3f5a4c@0.3")], **base)
    fe, fw = Facade(KIT, "h.e", P(LH, WH), P(LH, 0)), Facade(KIT, "h.w", P(0, 0), P(0, WH))
    w.run(fe, "h.e", z, EH, 1, [sash(2.4, 1.8, 1.25, 1.1, pairs=2), gap_(WH / 2, 2.3, 2.6), sash(9.6, 1.8, 1.25, 1.1, pairs=2)], **base)   # to House 1
    w.run(fw, "h.w", z, EH, 1, [leaf(1.9, 1.2, 2.15, style="boards"), sash(7.4, 1.0, 1.2, 1.1), leaf(10.6, 1.15, 2.15, glazed=0.5, inset="paint#3f5a4c@0.3")], **base)
    for f, tag, hole in ((fe, "h.ge", True), (fw, "h.gw", True)):
        c, W = WH / 2, WH; sill, high = 4.25, 5.35; q = RH - 0.1; rise = lambda s: RH - SLOPE * abs(s - c) - 0.1
        for k, ringz in enumerate(([(0, EH), (c - 1.0, EH), (c - 1.0, rise(c - 1.0))], [(c + 1.0, EH), (W, EH), (c + 1.0, rise(c + 1.0))])):
            s0, s1, t0, t1 = min(p[0] for p in ringz), max(p[0] for p in ringz), EH, rise(c - 1.0); p = f.panel(f"{tag}{k}", s0, s1, t0, t1, "metalSheet", 0.14, 2, outline=[round(v, 4) for a in ringz for v in (a[0] - (s0 + s1) / 2, a[1] - (t0 + t1) / 2)]); f.mesh(p).upright(ringz, 0, METALWALL); f.mesh(p, True).upright(ringz, -0.14, PLYWOOD, -1); f.mesh(p, True).box((s0, -0.2, EH - 0.04), (s1, -0.12, EH + 0.05), RAW)
        a = Arch(c, 0.75, high, "flat"); p = f.panel(f"{tag}2", c - 1.0, c + 1.0, EH, rise(c - 1.0), "metalSheet", 0.14, 2, opening=(c - 0.75, sill, c + 0.75, high)); m, n = f.mesh(p), f.mesh(p, True)
        m.pierced(c - 1.0, c + 1.0, EH, rise(c - 1.0), 0, METALWALL, a, sill); n.pierced(c - 1.0, c + 1.0, EH, rise(c - 1.0), -0.14, PLYWOOD, a, sill, -1); m.upright([(c - 1.0, rise(c - 1.0)), (c + 1.0, rise(c - 1.0)), (c, q)], 0, METALWALL); n.upright([(c - 1.0, rise(c - 1.0)), (c + 1.0, rise(c - 1.0)), (c, q)], -0.14, PLYWOOD, -1)
        n.box((c - 1.0, -0.2, EH - 0.04), (c + 1.0, -0.12, EH + 0.05), RAW); m.reveal(a, sill, -0.14, 0, TRIM)  # an open louvre: whoever is in the loft looks out, and can be seen
        for k in range(4): zz = sill + 0.12 + 0.28 * k; m.beam((c - 0.75, -0.02, zz), (c + 0.75, -0.02, zz), 0.16, 0.015, "steel#b9bdb8@0.4", up=(0, 0.7, 0.7), caps=False)
    A = lambda u, v: (*P(u, v), under(v)); o = 0.45
    for tag, v in (("h.ra", -o), ("h.rb", WH + o)): KIT.slope(tag, [A(-o, WH / 2), A(LH + o, WH / 2), A(LH + o, v), A(-o, v)], "trussMetal", 3, REDROOF, step=(3.6, 3.5), thickness=0.12, back="paint#c9c4b4@0.4")
    frames_(P, z); rooms(P, z); loft(P, z)


def frames_(P, z):
    """Three steel frames carry the shed roof over the open room."""
    for k, u in enumerate((6.6, 9.9)):
        for s, v in ((1, 0.16), (-1, WH - 0.16)):
            p = KIT.panel(f"h.post{k}{'a' if s > 0 else 'b'}", "column", "steelColumn", P(u, v, (z + EH - 0.1) / 2), P.angle, 0.0, (0.14, EH - 0.1 - z, 0.14), 1); m = p.mesh(P(u, v, 0), True); half = WH / 2 - 0.16; red = "paint#8a4a38@0.4"
            m.box((-0.07, -0.07, z), (0.07, 0.07, EH - 0.12), red, "z-"); top = lambda t: under(0.16 + t) - 0.2
            m.beam((0, 0, top(0)), (0, s * half, top(half)), 0.08, 0.14, red, caps=False); m.beam((0, 0, EH - 0.25), (0, s * half, EH - 0.25), 0.06, 0.1, red, caps=False)
            for t in (0.33, 0.66, 1.0): m.beam((0, s * half * t, EH - 0.25), (0, s * half * t, top(half * t)), 0.045, 0.045, red, caps=False)


def rooms(P, z):
    """The strip along the drive: boiler, store, office. Block walls, a plank ceiling that is the loft's floor."""
    I = House(KIT, PLYWOOD, TRIM, BLOCK, door="paint#5b6a63@0.35", hood=False); top = MEZ - 0.14
    I.run(Facade(KIT, "h.i", P(WX, WH - 0.14), P(WX, 0.14)), "h.i", z, top, 1, [leaf(3.6, 1.15, 2.15, glazed=0.5, colour="paint#7a7f72@0.3", inset="paint#6c7164@0.3"), leaf(WH - 0.14 - 5.0, 1.15, 2.15, style="boards", colour="paint#8a7b4e@0.4"), leaf(WH - 0.14 - 0.85, 1.15, 2.15, inset="paint#4d5b55@0.3")], build="block", thick=0.15, skin=BLOCK, room=BLOCK, base=False)
    for i, v in enumerate((WB, WS)): I.run(Facade(KIT, f"h.j{i}", P(0.14, v), P(WX - 0.15, v)), f"h.j{i}", z, top, 1, [], build="block", thick=0.15, skin=BLOCK, room=BLOCK, base=False)


def loft(P, z):
    n = 3
    for i in range(n): a, b = 0.14 + (WH - 0.28) * i / n, 0.14 + (WH - 0.28) * (i + 1) / n; sheet(f"h.loft{i}", [P(0.14, a), P(WX + 0.02, a), P(WX + 0.02, b), P(0.14, b)], MEZ, PLYWOOD, 1, 0.14, "planks#a8977a@0.4", build="woodFloor")
    u0, u1, v0, v1 = STAIR; uc = (u0 + u1) / 2; steps = 13; rise, run = (MEZ - z) / steps, (v1 - v0) / steps; L = math.hypot(v1 - v0, MEZ - z); t = math.atan2(MEZ - z, v1 - v0)
    p = KIT.panel("h.stair", "stair", "woodFloor", P(uc, (v0 + v1) / 2, (z + MEZ) / 2 - 0.08), P.angle + math.pi, t, (u1 - u0, L, 0.16), 1); m = p.box_mesh(True) if False else None
    q = thing_mesh(p, P(uc, v0, z))
    for k in range(steps):
        y0, zz = (k + 0.0) * run, (k + 1) * rise; q((-0.63, y0 - 0.03, zz - 0.04), (0.63, y0 + run, zz), RAW)
    # a landing board at the head, level with the loft, reached sideways
    p = KIT.panel("h.landing", "floor", "woodFloor", P(uc, v1 + 0.6, MEZ - 0.07), P.angle, 0.0, (u1 - u0, 1.2, 0.14), 1); m = p.mesh(P(uc, v1 + 0.6, 0), True); m.box((-0.65, -0.6, MEZ - 0.14), (0.65, 0.6, MEZ), PLYWOOD); a = KIT.panel("h.landpost", "column", "woodPost", P(u1 - 0.06, v1 + 1.13, (z + MEZ - 0.14) / 2), P.angle, 0.0, (0.1, MEZ - 0.14 - z, 0.1), 1); a.mesh(None, True).box((-0.05, -0.05, -(MEZ - 0.14 - z) / 2), (0.05, 0.05, (MEZ - 0.14 - z) / 2), RAW)
    p.props["supports"] = "h.landpost,h.stair"
    for name, a, b in (("r0", (u1, v1 + 1.2), (u1, v1 + 0.05)), ("r1", (WX, v1 + 1.25), (WX, WH - 1.45)), ("r2", (WX, 1.45), (WX, v1 - 0.05)), ("r3", (WX + 0.1, v1 + 1.2), (u1, v1 + 1.2))):
        f = Facade(KIT, "h.rail", P(*a), P(*b))
        for k, (s0, s1) in enumerate(spread(0, f.length, 3.2)):
            p = f.panel(f"h.rail{name}{k}", s0, s1, MEZ, MEZ + 1.05, "railing", 0.06, 2, kind="rail", out=0.03); m = f.mesh(p, True)
            for zz in (MEZ + 0.5, MEZ + 1.0): m.beam((s0, 0, zz), (s1, 0, zz), 0.09, 0.04, RAW)
            for s in (s0 + 0.04, s1 - 0.04): m.box((s - 0.04, -0.03, MEZ), (s + 0.04, 0.03, MEZ + 1.03), RAW, "z-")


def thing_mesh(p, o):
    """Boxes in the head house's own directions hung on a turned and tilted panel."""
    m = p.mesh(None, True)
    def box(lo, hi, material):
        c = [[(o[0] + x * HEAD.c - y * HEAD.s, o[1] + x * HEAD.s + y * HEAD.c, o[2] + z) for x, y in ((lo[0], lo[1]), (hi[0], lo[1]), (hi[0], hi[1]), (lo[0], hi[1]))] for z in (lo[2], hi[2])]; a, b = [[p.local(q) for q in ring] for ring in c]
        way = lambda x, y, z: tuple(u - v for u, v in zip(p.local((p.center[0] + x * HEAD.c - y * HEAD.s, p.center[1] + x * HEAD.s + y * HEAD.c, p.center[2] + z)), (0, 0, 0)))
        m.face(b, material, way(0, 0, 1)); m.face(a, material, way(0, 0, -1))
        for i, w in enumerate(((0, -1), (1, 0), (0, 1), (-1, 0))): j = (i + 1) % 4; m.face([a[i], a[j], b[j], b[i]], material, way(*w, 0))
    return box
