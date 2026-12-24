"""The house itself: foundation, floors, outer walls, chimneys, roof. Rooms and furniture stand in rooms.py."""
from plan import *
from hill import partitions, plate

T = 0.18
BLIND = ("blind", "canvas#cfc3a4@0.25", 0.35)
LACE, DRAPE = ("curtain", "canvas#d9d3c3@0.25", 0.3), ("curtain", "canvas#5b3a34@0.3", 0.32)
floors, walls = {}, {}


def facade(name, a, b, m0=0, m1=0): return Facade(KIT, name, a, b, m0, m1)


def foundation():
    """Coursed stone, a storey tall in front and one step high behind."""
    names = ["w", "f", "fj", "fr", "e", "ej", "eb", "b"]
    ring = [(X0, Y0), (X0, Y1), (XB, Y1), (XB, Y2), (X2, Y2), (X2, YB), (X1, YB), (X1, Y0)]
    for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        f = facade(f"base.{names[i]}", a, b); ops = []
        if names[i] == "f":  # the cellar door and its two windows look out under the porch
            ops = [dict(at=17.0, w=1.2, h=2.1, sill=0.5, kind="door", style="boards", colour="paint#4f5f55@0.5", casing=0.1, hood=False), dict(at=11.6, w=1.0, h=0.5, sill=1.9, kind="sash", single=True, casing=0, hood=False), dict(at=14.6, w=1.0, h=0.5, sill=1.9, kind="sash", single=True, casing=0, hood=False)]
        stone = House(KIT, STONE, "paint#d5cfbd@0.45", "ledgestone#8f8676@0.5", "paint#77776b@0.4")
        lo = -1.5 if names[i] in ("f", "fj", "fr", "e") else -0.9
        stone.run(f, f"base.{names[i]}", lo, G - 0.25, 0, ops, "studStone", 0.35, base=False, step=3.4)
    for i, (x0, y0, x1, y1) in enumerate([(CROOM[0] - 0.3, CROOM[1] - 0.3, CROOM[2] + 0.3, CROOM[1]), (CROOM[0] - 0.3, CROOM[1], CROOM[0], CROOM[3]), (CROOM[2], CROOM[1], CROOM[2] + 0.3, CROOM[3])]):
        along = x1 - x0 > y1 - y0; a, b = ((x1, (y0 + y1) / 2), (x0, (y0 + y1) / 2)) if along else (((x0 + x1) / 2, y0), ((x0 + x1) / 2, y1))
        if i == 1: a, b = b, a
        f = facade(f"vault{i}", a, b)
        for j, (s0, s1, _) in enumerate(cut(f.length, [], 3.0)):
            p = f.panel(f"vault{i}.{j}", s0, s1, CELLAR - 0.3, G - 0.25, "limestone", 0.3, 0, out=0.15); f.mesh(p, True).upright([(s0, CELLAR), (s1, CELLAR), (s1, G - 0.25), (s0, G - 0.25)], 0.152, "ledgestone#a39a88@0.55")
            f.mesh(p, True).upright([(s0, CELLAR), (s1, CELLAR), (s1, G - 0.25), (s0, G - 0.25)], -0.152, "ledgestone#a39a88@0.55", -1)
    for i, (x, y) in enumerate([(-9.2, BACK), (-5.6, BACK), (-9.2, FRONT), (-5.9, FRONT), (-7.1, -4.6), (-3.1, -4.6), (-1.2, -1.3), (0.9, -4.6), (3.8, -4.6), (6.1, -4.6), (9.4, -1.6), (3.8, -1.4), (-8.0, 3.4), (-3.4, 3.4), (-4.6, 1.2), (10.4, 3.4), (1.6, -1.4)]):
        lo = min(land(x, y), land(x + 0.5, y), land(x, y + 0.5), land(x - 0.5, y), -0.75) - 0.15
        if G - 0.25 - lo > 0.12: p = KIT.panel(f"pier{i}", "column", "block", (x, y, (lo + G - 0.25) / 2), 0, 0, (0.4, G - 0.25 - lo, 0.4), 0); p.mesh((x, y, 0), True).box((-0.2, -0.2, lo), (0.2, 0.2, G - 0.25), "brickOld#7f5a49@0.6", "z- z+")
    x0, y0, x1, y1 = CROOM
    for i, x in enumerate((-0.4, 1.7, 4.6, 7.4)):  # the beam down the middle of the cellar
        p = KIT.panel(f"post{i}", "column", "woodPost", (x, 3.35, (CELLAR + 1.38) / 2), 0, 0, (0.2, 1.38 - CELLAR, 0.2), 0); p.mesh((x, 3.35, 0), True).box((-0.1, -0.1, CELLAR), (0.1, 0.1, 1.38), RAW, "z- z+")


def flooring():
    x0, y0, x1, y1 = CROOM; dirt = "concreteWorn#8f8574@0.6"
    floors["cellar"] = plate(HALL, "cellar", [(x0, y0, x1, y1), (4.96, y1, 6.36, 6.5)], CELLAR, 0.22, "slab", 0, dirt, None, step=4.0)
    hole = (STAIR[0], 0.92, STAIR[2] + 0.02, 3.85)
    def over(x, y):
        if 3.8 < x < 10.7 and y < -1.3: return LINO if x > 6.1 or y < -4 else PINE2
        return PINE2 if x < HW and y < BACK else PINE
    under = "lumber#8b6a48@0.5"
    xs = [X0 + 0.05, WE, HW, HE, XK]; parts = [(a, c, b, d) for c, d, last in ((Y0 + 0.05, YB, X1 - 0.05), (YB, BACK, X2 - 0.05)) for a, b in zip(xs, xs[1:] + [last])] + [(X0 + 0.05, BACK, X2 - 0.05, FRONT), (X0 + 0.05, FRONT, HW, Y1 - 0.05), (HW, FRONT, HE, Y1 - 0.05), (HE, FRONT, XB, Y1 - 0.05), (XB, FRONT, X2 - 0.05, Y2 - 0.05)]
    floors["ground"] = plate(HALL, "floor", parts, G, 0.25, "woodFloor", 1, over, under, [hole], step=3.0)
    hole = (STAIR[0], STAIR[1], STAIR[2] + 0.02, 3.85); cols = [(a, b) for a, b in ((X0, -7.1), (-7.1, -3.1), (-3.1, HW), (HW, HE), (HE, XB), (XB, X2))]
    stacks = [(-5.15, 3.9, -4.05, 5.5), (6.9, -1.85, 8.3, -0.75)]
    parts = [(X0 + 0.05, Y0 + 0.05, X1 - 0.05, YB), (X0 + 0.05, YB, X2 - 0.05, BACK), (X0 + 0.05, BACK, X2 - 0.05, FRONT), (X0 + 0.05, FRONT, HW, Y1 - 0.05), (HW, FRONT, HE, Y1 - 0.05), (HE, FRONT, XB, Y1 - 0.05), (XB, FRONT, X2 - 0.05, Y1 - 0.05), (XP + 0.05, Y1 - 0.05, XB, YP - 0.05)]
    floors["attic"] = plate(HALL, "attic", parts, ATTIC, 0.25, "woodFloor", 2, "planks#9b7b52@0.55", CEILING, [hole, *stacks], step=3.2)
    fascia = [q for q in floors["attic"] if q.center[1] > Y1]
    for q in fascia: w, d, _ = q.props["size"]; q.mesh((0, 0, 0)).face([(q.center[0] + a * w / 2, q.center[1] + b * d / 2, CEIL - 0.01) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], HAINT, (0, 0, -1))


def outer():
    """The ground storey. Openings are measured along each wall, clockwise round the house."""
    W, S = WOOD, sash; z0, z1, low = G, ATTIC, G - 0.3
    f = facade("w", (X0, Y0), (X0, Y1)); y = lambda v: v - Y0
    walls["w"] = W.run(f, "w", z0, z1, 1, [S(y(-4.3), cloth=BLIND, room=BLUE), S(y(-0.55), 0.8, 1.6, 0.9), S(y(2.0), cloth=DRAPE), S(y(4.7), cloth=DRAPE)], room=lambda s: tone(X0 + 0.5, s + Y0), breaks=[y(BACK), y(FRONT)], low=low)
    f = facade("f", (X0, Y1), (XP, Y1)); x = lambda v: v - X0
    walls["f"] = W.run(f, "f", z0, z1, 1, [S(x(-9.3), cloth=DRAPE), S(x(-6.6), cloth=DRAPE), S(x(-3.7), 0.8, cloth=BLIND)], room=lambda s: tone(s + X0, 5), breaks=[x(XM)], low=low)
    f = facade("p", (XP, Y1), (XB, Y1)); x = lambda v: v - XP
    walls["p"] = W.run(f, "p", z0, z1, 1, foot=PORCH - 0.02, ops= [leaf(x(-1.35), 1.3, 2.3, leaves=2, glazed=0.72, colour="paint#dcd6c6@0.25", style="plain"), S(x(0.2), 0.9, cloth=BLIND), leaf(x(1.72), 1.15, 2.2, glazed=0.5), S(x(2.95), 0.42, 1.6, 0.62, single=True, hood=False), S(x(5.0), cloth=LACE), S(x(6.9), cloth=LACE)], room=lambda s: tone(s + XP, 5), breaks=[x(HW), x(HE)], low=low, skin="lapSiding#e6e3d6@0.3")
    f = facade("j", (XB, Y1), (XB, Y2)); walls["j"] = W.run(f, "j", z0, CEIL, 1, room=STUDY, breaks=[], low=low)
    f = facade("r", (XB, Y2), (X2, Y2)); walls["r"] = W.run(f, "r", z0, CEIL, 1, [S(1.62, 1.8, pairs=2, cloth=LACE)], room=STUDY, breaks=[], low=low)
    f = facade("e", (X2, Y2), (X2, YB)); y = lambda v: Y2 - v
    walls["e"] = W.run(f, "e", z0, z1, 1, [S(y(4.7), cloth=LACE), S(y(1.4), cloth=LACE), S(y(-2.6), 1.0, 1.35, 1.15)], room=lambda s: tone(X2 - 0.5, Y2 - s), breaks=[y(BACK)], low=low)
    f = facade("k", (X2, YB), (X1, YB)); walls["k"] = W.run(f, "k", z0, z1, 1, room=KITCHEN, breaks=[], low=low)
    f = facade("s", (X1, YB), (X1, Y0)); walls["s"] = W.run(f, "s", z0, z1, 1, foot=G - 0.15, ops= [leaf(YB + 5.6, 1.1, 2.1, glazed=0.45, colour="paint#cdc6b2@0.35", hinge=1)], room=KITCHEN, breaks=[], low=low)
    f = facade("b", (X1, Y0), (X0, Y0)); x = lambda v: X1 - v
    walls["b"] = W.run(f, "b", z0, z1, 1, foot=G - 0.2, ops= [S(x(8.4), 1.5, 1.2, 1.15, pairs=2), S(x(5.0), 0.6, 0.8, 1.55, cloth=("blind", "paint#d6dbd6@0.1", 1.0)), leaf(x(2.35), 1.15, 2.15, glazed=0.45, colour="paint#6e7f74@0.35"), S(x(-1.1), cloth=BLIND), S(x(-5.1), cloth=BLIND), S(x(-9.2), cloth=BLIND)], room=lambda s: tone(X1 - s, Y0 + 0.5), breaks=[x(v) for v in (XK, HE, HW, WE, WM)], low=low)
    dress()


def dress():
    """Corner boards, the water table, the frieze under the eaves."""
    for tag, f in (("w", facade("dw", (X0, Y0), (X0, Y1))), ("f", facade("df", (X0, Y1), (XP, Y1))), ("p", facade("dp", (XP, Y1), (XB, Y1))), ("r", facade("dr", (XB, Y2), (X2, Y2))), ("e", facade("de", (X2, Y2), (X2, YB))), ("s", facade("ds", (X1, YB), (X1, Y0))), ("b", facade("db", (X1, Y0), (X0, Y0)))):
        row = walls[tag]; s = 0.0
        for i, p in enumerate(row):
            w = p.props["size"][0]; m = f.mesh(p); top = CEIL if tag == "r" else ATTIC; o = p.props.get("opening"); door = o and o[1] < -p.props["size"][1] / 2 + 0.05
            m.box((s, 0, G - 0.3), (s + w, 0.035, G - 0.12), TRIM, "x- x+ y-")
            m.box((s, 0, top - 0.32), (s + w, 0.04, top - 0.02), TRIM, "x- x+ y-")
            if tag in ("f", "b"): m.box((s, -0.12, top - 0.02), (s + w, 0, top + 0.13), RAW, "x- x+")  # closes the eaves
            if i == 0 and tag != "p": m.box((0, 0, G - 0.12), (0.13, 0.03, top - 0.32), TRIM, "y- z- z+ x-")
            if i == len(row) - 1 and tag not in ("f", "p"): m.box((f.length - 0.13, 0, G - 0.12), (f.length, 0.03, top - 0.32), TRIM, "y- z- z+ x+")
            s += w


def end_wall(name, f, z0, zr, ops, storey=2, step=3.0, bands=True, build="studSiding", kind="wall", skin=FISH, vent=None, room="lumber#8f7150@0.45", set_=None, thick=0.16):
    """A gable: a row of wall up to where the roof cuts it, and what is left above. `zr(s)` is the roof's underside along the wall."""
    marks, tops = [], []
    for s0, s1, o in cut(f.length, ops, step): marks.append((s0, s1, o))
    for i, (s0, s1, o) in enumerate(marks):
        peak = [s for s in f.breaks if s0 + 0.02 < s < s1 - 0.02]; line = [(s0, zr(s0)), *[(s, zr(s)) for s in peak], (s1, zr(s1))]; low = min(z for _, z in line)
        if o:
            hi = z0 + o["sill"] + o["h"] + 0.16
            if hi > low + 1e-6: raise ValueError(f"{name}.{i}: the opening does not fit under the roof: {hi:.2f} over {low:.2f}")
            House(KIT, skin, TRIM, room, "paint#e9e5d8@0.35").run(cutout(f, s0, s1), f"{name}.{i}", z0, hi, storey, [dict(o, at=o["at"] - s0)], build, thick, base=False); foot = hi
        else: foot = z0
        xs = [p[0] for p in line]; pts = [(s0, foot), (s1, foot), *line[::-1]]; pts = [p for j, p in enumerate(pts) if math.dist(p, pts[j - 1]) > 0.02]
        if len(pts) < 3 or abs(area2(pts)) < 0.02: continue
        top = max(z for _, z in line); c, h = (s0 + s1) / 2, (foot + top) / 2
        p = f.panel(f"{name}.{i}t" if o else f"{name}.{i}", s0, s1, foot, top, build, thick, storey, kind=kind, outline=[round(v, 4) for q in pts for v in (q[0] - c, q[1] - h)]); m = f.mesh(p)
        m.upright(pts, 0, skin); f.mesh(p, True).upright(pts, -thick, room, -1)


def cutout(f, s0, s1):
    """The same wall, between two marks, as a facade of its own."""
    a, b = f.point(s0), f.point(s1); return facade(f"{f.name}.{s0:.2f}", a[:2], b[:2])


def gables():
    under = 0.27
    f = facade("gw", (X0, Y0), (X0, Y1)); f.breaks = [YR - Y0]; y = lambda v: v - Y0
    end_wall("gw", f, ATTIC, lambda s: main(s + Y0) - under, [sash(y(-3.0), 0.9, 1.5, 0.75, hood=False), leaf(y(-0.3), 1.1, 2.05, glazed=0.4, colour="paint#6e7f74@0.35", hood=False, inward=True), sash(y(2.3), 0.9, 1.5, 0.75, hood=False)])
    f = facade("ge", (X2, Y1), (X2, YB)); f.breaks = [Y1 - YR]; y = lambda v: Y1 - v
    end_wall("ge", f, ATTIC, lambda s: main(Y1 - s) - under, [sash(y(1.4), 0.9, 1.5, 0.75, hood=False), sash(y(-1.9), 0.9, 1.5, 0.75, hood=False)])
    f = facade("gb", (X1, YB), (X1, Y0)); f.breaks = []; end_wall("gb", f, ATTIC, lambda s: main(YB - s) - under, [])
    f = facade("gj", (X2, YB), (X1, YB)); f.breaks = []; end_wall("gj", f, ATTIC, lambda s: main(YB) - under, [])
    f = facade("gf", (XP, YP), (XB, YP)); f.breaks = [XC - XP]; x = lambda v: v - XP
    end_wall("gf", f, ATTIC, lambda s: gable(s + XP) - under, [sash(x(XC - 1.25), 0.95, 1.7, 0.7, hood=False), sash(x(XC), 0.95, 1.7, 0.7, hood=False), sash(x(XC + 1.25), 0.95, 1.7, 0.7, hood=False)])
    for tag, a, b, peak, zp, along in (("gf", (XP, YP), (XB, YP), XC, RC, 0), ("gw", (X0, Y0), (X0, Y1), YR, RIDGE, 1)):  # a turned sunburst in the peak
        f = facade(tag, a, b); s = (XC - XP) if tag == "gf" else YR - Y0; panel = next(p for p in KIT.panels if p.name.startswith(tag + ".") and p.props.get("outline") and abs((p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1] - s) < 1.6 and p.center[2] > ATTIC + 2); m = f.mesh(panel); z = zp - 1.55
        for i in range(9): t = math.pi * (i + 0.5) / 9; m.beam((s + 0.16 * math.cos(t), 0.03, z + 0.16 * math.sin(t)), (s + 0.72 * math.cos(t), 0.03, z + 0.72 * math.sin(t)), 0.03, 0.05, TRIM, up=(0, 1, 0), caps=False)
        m.box((s - 0.95, 0, z - 0.1), (s + 0.95, 0.06, z), TRIM, "y-"); m.tube((s, 0, z), (s, 0.05, z), 0.16, "paint#a4483a@0.3", 12)


DORMER = (-4.4, -6.4, -0.4, -3.07, 7.9)  # west, front, east, where its roof meets the slope, height of its wall


def roof():
    xl, xr, yb, yf = X0 - BARGE, X2 + BARGE, Y0 - OVER, Y1 + OVER; at = lambda x, y: (x, y, main(y)); g = lambda x, y: (x, y, gable(x)); vy = YR + (RIDGE - RC) / FALL; dx0, dy0, dx1, dy1, dz = DORMER
    wood = "lumber#8b6a48@0.5"
    def rafters(p, cell):
        """Rafters on the underside, a gutter and tails at the eaves, a board along the verge."""
        o, x, y, n = p.frame; m = p.mesh(o, True); u0, u1, v0, v1 = min(q[0] for q in cell), max(q[0] for q in cell), min(q[1] for q in cell), max(q[1] for q in cell)
        for i in range(math.ceil(u0 / 0.61 + 0.01), math.floor(u1 / 0.61 - 0.01) + 1):
            u = i * 0.61; cross = sorted(a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]) for a, b in zip(cell, cell[1:] + cell[:1]) if abs(b[0] - a[0]) > 1e-6 and min(a[0], b[0]) <= u <= max(a[0], b[0]))
            if len(cross) > 1 and cross[-1] - cross[0] > 0.3: m.box((u - 0.022, cross[0], -0.17), (u + 0.022, cross[-1], -0.02), RAW, "z+ y- y+")
        k = p.mesh(o)
        for a, b in zip(cell, cell[1:] + cell[:1]):
            pa, pb = [tuple(o[i] + x[i] * q[0] + y[i] * q[1] for i in range(3)) for q in (a, b)]
            eave = abs(pa[2] - pb[2]) < 1e-3 and min(abs(pa[1] - v) for v in (yb, yf)) < 0.02 or abs(pa[2] - pb[2]) < 1e-3 and min(abs(pa[0] - v) for v in (XP - OVER, XB + OVER)) < 0.02
            verge = abs(pa[0] - pb[0]) < 1e-3 and min(abs(pa[0] - v) for v in (xl, xr)) < 0.02 or abs(pa[1] - pb[1]) < 1e-3 and abs(pa[1] - YP - BARGE) < 0.02
            if eave:
                s0, s1 = sorted((a[0], b[0])); v = a[1]; k.box((s0, v - 0.02, -0.17), (s1, v + 0.015, 0.0), TRIM, "x- x+ z+"); k.box((s0, v + 0.015, -0.12), (s1, v + 0.12, -0.03), "seamMetal#b8bdbb@0.35", "x- x+ y-")
                k.face([(s0, v - OVER / math.cos(p.tilt), -0.03), (s1, v - OVER / math.cos(p.tilt), -0.03), (s1, v, -0.03), (s0, v, -0.03)], "planks#d3ccb9@0.35", (0, 0, -1))
            elif verge:
                s = a[0]; r = 1 if (abs(pa[0] - xr) < 0.02 if abs(pa[0] - pb[0]) < 1e-3 else s > sum(q[0] for q in cell) / len(cell)) else -1; w0, w1 = sorted((a[1], b[1])); lo, hi = sorted((s, s + 0.03 * r)); k.box((lo, w0, -0.24), (hi, w1, 0.012), TRIM, "y- y+"); lo, hi = sorted((s - BARGE * r, s)); k.face([(lo, w0, -0.03), (hi, w0, -0.03), (hi, w1, -0.03), (lo, w1, -0.03)], "planks#d3ccb9@0.35", (0, 0, -1))
    each = dict(back=wood, each=rafters, thickness=0.18, step=(3.2, 3.0))
    slope = lambda tag, pts, **k: KIT.slope(f"roof.{tag}", pts, "trussMetal", 3, ROOFING, **{**each, **k})
    slope("f0", [at(xl, YR), at(xr, YR), at(xr, vy), at(xl, vy)])
    slope("f1", [at(xl, vy), at(XC, vy), (XP - OVER, yf, main(yf)), at(xl, yf)]); slope("f2", [at(XC, vy), at(xr, vy), at(xr, yf), (XB + OVER, yf, main(yf))])
    ye = YP + BARGE; slope("g1", [(XC, vy, RC), (XC, ye, RC), g(XP - OVER, ye), g(XP - OVER, yf)]); slope("g2", [(XC, vy, RC), (XC, ye, RC), g(XB + OVER, ye), g(XB + OVER, yf)])
    slope("b0", [at(xl, dy1), at(xr, dy1), at(xr, YR), at(xl, YR)]); slope("b1", [at(xl, yb), at(dx0, yb), at(dx0, dy1), at(xl, dy1)]); slope("b2", [at(dx1, yb), at(xr, yb), at(xr, dy1), at(dx1, dy1)]); slope("b3", [at(dx0, yb), at(dx1, yb), at(dx1, dy0), at(dx0, dy0)])
    for a, b, w in (((xl, YR, RIDGE), (xr, YR, RIDGE), 5), ((XC, vy, RC), (XC, ye, RC), 3)):  # ridge caps, each on the panel below it
        n = w; tag = "roof.f0" if w == 5 else "roof.g1"; hosts = [p for p in KIT.panels if p.name.startswith(tag)]
        for i in range(n):
            p, q = [tuple(a[k] + (b[k] - a[k]) * t for k in range(3)) for t in (i / n, (i + 1) / n)]; mid = tuple((p[k] + q[k]) / 2 for k in range(3)); host = min(hosts, key=lambda h: math.dist(h.center, mid)); m = host.mesh((0, 0, 0), False, "cap")
            m = ridge(host, p, q)
    # The dormer that looks up the hill.
    f = facade("dorm", (dx1, dy0), (dx0, dy0)); lo = main(dy0) - 0.1
    House(KIT, SIDING, TRIM, "lumber#8f7150@0.45", "paint#e9e5d8@0.35").run(f, "dorm", ATTIC, dz, 2, [sash(1.35, 0.95, 1.35, 1.2, hood=False), sash(2.65, 0.95, 1.35, 1.2, hood=False)], thick=0.15, low=lo, base=False)
    for tag, x, d in (("dw", dx0, -1), ("de", dx1, 1)):
        a, b = ((x, dy1), (x, dy0))[::d], None; f = facade(tag, a[0], a[1]); far = f.length; s = (lambda y: abs(y - a[0][1])); pts = [(s(dy0), main(dy0) - 0.15), (s(dy0), dz), (s(dy1), main(dy1) - 0.02), (s(dy1), main(dy1) - 0.2)]
        if area2(pts) < 0: pts = pts[::-1]
        lo_, hi_ = min(q[1] for q in pts), max(q[1] for q in pts); p = f.panel(f"dorm.{tag}", 0, far, lo_, hi_, "studSiding", 0.12, 2, supports="dorm.0,dorm.1", outline=[round(v, 4) for q in pts for v in (q[0] - far / 2, q[1] - (lo_ + hi_) / 2)]); f.mesh(p).upright(pts, 0, SIDING); f.mesh(p, True).upright(pts, -0.12, "lumber#8f7150@0.45", -1)
    k = (main(dy1) - dz) / (dy1 - dy0); top = lambda x, y: (x, y, dz + 0.12 + k * (y - dy0)); KIT.slope("roof.d", [top(dx0 - 0.3, dy1), top(dx1 + 0.3, dy1), top(dx1 + 0.3, dy0 - 0.35), top(dx0 - 0.3, dy0 - 0.35)], "trussMetal", 3, ROOFING, back=wood, thickness=0.14, step=(2.4, 4), each=lambda p, c: p.mesh(p.frame[0]).box((min(q[0] for q in c), max(q[1] for q in c) - 0.02, -0.14), (max(q[0] for q in c), max(q[1] for q in c) + 0.03, 0.01), TRIM, "x- x+"))


def ridge(host, p, q):
    """A folded metal cap, drawn in the host's own frame."""
    m = host.mesh(None); loc = host.local; d = (q[0] - p[0], q[1] - p[1]); l = math.hypot(*d); s = (-d[1] / l * 0.16, d[0] / l * 0.16); drop = 0.16 * FALL - 0.02
    for k in (1, -1):
        pts = [loc((*p[:2], p[2] + 0.03)), loc((*q[:2], q[2] + 0.03)), loc((q[0] + s[0] * k, q[1] + s[1] * k, q[2] - drop)), loc((p[0] + s[0] * k, p[1] + s[1] * k, p[2] - drop))]
        o = loc((p[0], p[1], p[2] - 1)); m.face(pts, "seamMetal#b0b8b6@0.3", tuple(pts[0][i] - o[i] for i in range(3)))
    return m


def chimneys():
    """Two brick stacks, from their own footings in the crawl space through both floors and the roof."""
    for tag, x0, y0, x1, y1, top, faces in (("a", -5.15, 3.9, -4.05, 5.5, 11.35, "x"), ("b", 6.9, -1.85, 8.3, -0.75, 11.55, "y")):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; lo = min(land(cx, cy) - 0.5, -0.9); prev = None
        for k, (a, b, st) in enumerate(((lo, G, 0), (G, ATTIC, 1), (ATTIC, 7.9 if tag == "a" else 9.4, 2), (7.9 if tag == "a" else 9.4, top, 3))):
            w, d = (x1 - x0, y1 - y0) if k < 2 else (0.62, 0.95); p = KIT.panel(f"stack.{tag}{k}", "column", "brick", (cx, cy, (a + b) / 2), 0, 0, (w, b - a, d), st, supports=prev, health=1500); prev = p.name; m = p.mesh((cx, cy, 0), k < 3)
            if k == 1: m.box((-w / 2, -d / 2, a), (w / 2, d / 2, b), "plaster#d3c8b0@0.35", "z- z+")
            else: m.box((-w / 2, -d / 2, a), (w / 2, d / 2, b), BRICK, "z-")
            if k == 2:  # the shoulder, where the stack narrows on the attic floor
                for i, z in enumerate((0.0, 0.12, 0.24)): e = i * 0.2; hx, hy = [max(q / 2 - e * (q / 2 - r / 2) / 0.45, r / 2 + 0.02) for q, r in ((x1 - x0, w), (y1 - y0, d))]; m.box((-hx, -hy, a + z - (0.26 if i == 0 else 0)), (hx, hy, a + z + 0.12), BRICK)
            if k == 3:
                for z, e in ((top - 0.42, 0.05), (top - 0.28, 0.1)): m.box((-w / 2 - e, -d / 2 - e, z), (w / 2 + e, d / 2 + e, z + 0.14), BRICK)
                for v in (-0.22, 0.22): m.tube((0, v, top), (0, v, top + 0.4), 0.13, "clayTile#a4573a@0.4", 10, 0.11)
                a_, b_ = w / 2 + 0.05, d / 2 + 0.05; foot = lambda y_: main(cy + y_) - 0.1; up = [(-a_, -b_), (a_, -b_), (a_, b_), (-a_, b_)]  # lead round the foot, cut to the slope
                for (ax, ay), (bx, by) in zip(up, up[1:] + up[:1]): m.face([(ax, ay, foot(ay)), (bx, by, foot(by)), (bx, by, foot(by) + 0.32), (ax, ay, foot(ay) + 0.32)], "seamMetal#9ea6a5@0.4", (by - ay, ax - bx, 0))


def stairs():
    look = dict(build="woodFloor", under="lumber#8b6a48@0.5")
    ROOM.stairs("stair.attic", (STAIR_X, STAIR[3], G), (STAIR_X, STAIR[1], ATTIC), 1.2, 1, "planks#7b5434@0.3", "paint#e4dfd0@0.35", open_sides=(1,), rail={"top": WALNUT, "bars": "paint#e4dfd0@0.3", "high": 0.92}, stringer="paint#e4dfd0@0.35", **look)
    ROOM.stairs("stair.cellar", (STAIR_X, 4.65, CELLAR), (STAIR_X, 0.95, G), 1.1, 0, RAW, "lumber#7f6241@0.5", **look)


def everything():
    foundation(); flooring(); outer(); gables(); roof(); chimneys(); stairs()
