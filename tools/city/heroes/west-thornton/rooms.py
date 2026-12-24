"""Inside Thornton House: walls, doors, lamps, and the furniture of a home that became an office."""
from plan import *
from things import *
from hill import books, cabinet, chair, clock, copier, desk, leafed, pins, poster, sofa, swivel

Z = G
LOOK = Looks(PLASTER, None, None, TRIM, "planks#5a3a24@0.15", TRIM)
S = lambda name, F, u, v, z, w, d, h, storey, draw, build="woodDoor", **k: hill.solid(HALL, name, F, u, v, z, w, d, h, storey, build, draw=draw, **k)


def wall(name, a, b, z0, z1, storey, doors=(), left=PLASTER, right=PLASTER, dado=(None, None), stripes=(None, None), thick=0.16, kind="wall", build="drywall", step=3.4, supports=None, picture=True, cap=None):
    """An inner wall with its own colour on each side, a skirting, a picture rail, and wallpaper stripes where they have survived."""
    length = math.dist(a, b); d = ((b[0] - a[0]) / length, (b[1] - a[1]) / length); yaw = math.atan2(d[1], d[0]); t = thick / 2; s, cells_ = 0.0, []
    for q in sorted(doors, key=lambda q: q["at"]): lo, hi = max(q["at"] - q["wide"] / 2 - 0.3, s), min(q["at"] + q["wide"] / 2 + 0.3, length); cells_ += [(s, lo, None)] * (lo - s > 0.02) + [(lo, hi, q)]; s = hi
    if length - s > 0.02: cells_.append((s, length, None))
    split = [(lo + (hi - lo) * i / n, lo + (hi - lo) * (i + 1) / n, q) for lo, hi, q in cells_ for n in [1 if q else max(1, math.ceil((hi - lo) / step - 0.05))] for i in range(n)]; made = []
    for i, (lo, hi, q) in enumerate(split):
        mid, hh = (lo + hi) / 2, (z0 + z1) / 2; w2 = q["wide"] / 2 if q else 0; c = (a[0] + d[0] * mid, a[1] + d[1] * mid)
        p = KIT.panel(f"{name}.{i}", kind, build, (*c, hh), yaw, 0.0, (hi - lo, z1 - z0, thick), storey, opening=[q["at"] - w2 - mid, z0 - hh, q["at"] + w2 - mid, z0 + q["high"] - hh] if q else None, supports=supports); m = p.mesh((a[0], a[1], 0.0), True); made.append(p)
        for k, out in ((0, 1), (1, -1)):
            y, skin = t * out, (left, right)[k]; runs = [(lo, hi)] if not q else [(lo, q["at"] - w2), (q["at"] + w2, hi)]
            if q: m.upright([(q["at"] - w2, z0 + q["high"]), (q["at"] + w2, z0 + q["high"]), (q["at"] + w2, z1), (q["at"] - w2, z1)], y, skin, out)
            for u, v in runs:
                if v - u < 1e-3: continue
                foot = z0 + (1.0 if dado[k] else 0.0); m.upright([(u, foot), (v, foot), (v, z1), (u, z1)], y, skin, out)
                if dado[k]:
                    m.upright([(u, z0 + 0.2), (v, z0 + 0.2), (v, foot), (u, foot)], y + 0.02 * out, dado[k], out); m.box((u, min(y, y + 0.05 * out), foot - 0.03), (v, max(y, y + 0.05 * out), foot + 0.03), dado[k], "x- x+ " + ("y-" if out > 0 else "y+"))
                    for j in range(math.ceil(u / 0.14), math.floor(v / 0.14) + 1): m.upright([(j * 0.14 - 0.004, z0 + 0.2), (j * 0.14 + 0.004, z0 + 0.2), (j * 0.14 + 0.004, foot - 0.03), (j * 0.14 - 0.004, foot - 0.03)], y + 0.023 * out, "paint#6b6252@0.4", out)
                m.upright([(u, z0), (v, z0), (v, z0 + 0.2), (u, z0 + 0.2)], y + 0.03 * out, TRIM, out); m.quad((u, y, z0 + 0.2), (v, y, z0 + 0.2), (v, y + 0.03 * out, z0 + 0.2), (u, y + 0.03 * out, z0 + 0.2), TRIM, (0, 0, 1))
                if stripes[k]:
                    for j in range(math.ceil(u / 0.24), math.floor((v - 0.05) / 0.24) + 1):
                        if roll(name, k, j) < 0.94: m.upright([(j * 0.24, foot + 0.03), (j * 0.24 + 0.05, foot + 0.03), (j * 0.24 + 0.05, z1 - 0.42), (j * 0.24, z1 - 0.42)], y + 0.003 * out, stripes[k], out)
                if picture: m.box((u, min(y, y + 0.03 * out), z1 - 0.42), (v, max(y, y + 0.03 * out), z1 - 0.36), TRIM, "x- x+ " + ("y-" if out > 0 else "y+"))
        if q: leafed(KIT, p, m, q, z0, t, LOOK, storey, f"{name}.{i}d", (a[0] + d[0] * q["at"], a[1] + d[1] * q["at"]))
        for s_, n_ in ((lo, -1), (hi, 1)):
            if s_ in (0.0, length): m.quad((s_, -t, z0), (s_, t, z0), (s_, t, z1), (s_, -t, z1), cap or left, (n_, 0, 0))
    return made


door = lambda at, state="open", wide=1.12, panels="six", **k: hill.door(at, state, wide, panels, **k)
wide = lambda at, w=2.0, h=2.45: hill.gap(at, w, h)


def walls():
    e, f = X0 + 0.18, Y1 - 0.18; wains = "planks#7a5334@0.15"; c = CEIL
    wall("n.photo", (HW, FRONT), (HW, f), Z, c, 1, [], READ, ENTRY, step=3.2)
    wall("n.stairs", (HE, BACK + 0.08), (HE, f), Z, c, 1, [door(-0.55 - BACK - 0.08, swing=-1)], ENTRY, STUDY, (None, None))
    wall("n.front", (e, FRONT), (HW + 0.08, FRONT), Z, c, 1, [door(-7.4 - e, swing=1), door(-1.9 - e, None, 1.4)], MEET, ENTRY, (wains, None), cap=ENTRY)
    wall("n.back", (e, BACK), (HE + 0.08, BACK), Z, c, 1, [door(-9.2 - e, swing=-1), door(-4.0 - e, swing=-1), door(-1.6 - e, swing=-1), wide(2.35 - e, 1.7)], ENTRY, RECORDS)
    wall("n.kitchen", (HE + 0.08, BACK), (X2 - 0.18, BACK), Z, c, 1, [door(9.6 - HE - 0.08, None, 1.2)], STUDY, KITCHEN)
    b = Y0 + 0.18
    wall("n.wm", (WM, b), (WM, BACK - 0.08), Z, c, 1, [], WEST, MIDDLE, stripes=("plaster#b98a7c@0.25", None)); wall("n.me", (WE, b), (WE, BACK - 0.08), Z, c, 1, [], MIDDLE, RECORDS)
    wall("n.eh", (HW, b), (HW, BACK - 0.08), Z, c, 1, [], RECORDS, ENTRY); wall("n.hk", (HE, b), (HE, BACK - 0.08), Z, c, 1, [door(-5.55 - b, swing=-1), door(-2.4 - b, None, 1.12)], ENTRY, WASH, (None, None))
    wall("n.wash", (HE + 0.08, YW), (XK - 0.08, YW), Z, c, 1, [], KITCHEN, WASH, (None, BEAD)); wall("n.pantry", (XK, b), (XK, BACK - 0.08), Z, c, 1, [door(-2.6 - b, None, 1.12)], WASH, KITCHEN, (BEAD, None))
    paper = "plaster#8d9a80@0.25"; wall("n.slide", (XM, FRONT + 0.08), (XM, 3.9), Z, c, 1, [wide(1.62, 2.0, 2.5)], MEET, READ, (wains, None), (paper, None)); wall("n.slide2", (XM, 5.5), (XM, f), Z, c, 1, [], MEET, READ, (wains, None), (paper, None))
    m = next(p for p in KIT.panels if p.name == "n.slide.1").mesh((XM, 0, Z), True)  # one leaf of the sliding doors stands a hand's breadth out of its pocket
    m.box((-0.03, 0.9, 0.0), (0.03, 1.28, 2.44), "planks#5a3a24@0.15"); m.box((-0.036, 1.18, 1.0), (0.036, 1.24, 1.2), "steel#8a7242@0.25")
    # Under the attic stairs: panelling toward the hall, and the door to the cellar.
    x, y0, y1 = STAIR[0] - 0.03, STAIR[1], STAIR[3]; k = (ATTIC - G) / (y1 - y0); under = lambda y: ATTIC - k * (y - y0) - 0.12; ye = y1 - 0.24; pts = [(y0, Z), (ye, Z), (ye, under(ye)), (y0 + 0.17, c), (y0 - 0.45, c)]; pts[0] = (y0 - 0.45, Z); cy, cz = (y0 - 0.45 + ye) / 2, (Z + c) / 2
    p = KIT.panel("n.spandrel", "partition", "drywall", (x, cy, cz), math.pi / 2, 0, (ye - y0 + 0.45, c - Z, 0.06), 1, outline=[round(v, 4) for q in pts for v in (q[0] - cy, q[1] - cz)]); m = p.mesh((x, 0, 0), True)
    for o in (1, -1): m.upright(pts, 0.03 * o, "paint#e4dfd0@0.3" if o > 0 else RAW, o)
    for i in range(5): a, b_ = y0 + 0.12 + 0.7 * i, y0 + 0.72 + 0.7 * i; m.upright([(a, Z + 0.25), (b_, Z + 0.25), (b_, max(Z + 0.3, under(b_) - 0.12)), (a, min(c - 0.1, under(a) - 0.12))], 0.033, "paint#d3cdbb@0.35", 1) if under(b_) - 0.12 > Z + 0.35 else None
    wall("n.cellar", (x, y0 - 0.45), (HE - 0.08, y0 - 0.45), Z, c, 1, [door((HE - 0.08 - x) / 2, None, 1.1)], "lumber#8b6a48@0.5", ENTRY, thick=0.1, picture=False)
    a, b_, d, e2 = STAIR[0], STAIR[1], STAIR[2], 3.85; rail = {"top": WALNUT, "bars": "paint#e4dfd0@0.3"}
    ROOM.rail("a.well0", (a - 0.04, b_ + 0.1), (a - 0.04, e2 + 0.04), ATTIC, 2, 1.0, rail); ROOM.rail("a.well1", (a, e2 + 0.04), (d + 0.06, e2 + 0.04), ATTIC, 2, 1.0, rail); ROOM.rail("a.well2", (d + 0.06, e2), (d + 0.06, b_ + 0.1), ATTIC, 2, 1.0, rail)
    m = ROOM.on(2.0, 5.4, Z); [ROOM.newel(m, (xx, STAIR[3] + 0.06, Z), 1.2, WALNUT) for xx in (STAIR[0] + 0.03,)]


def on(x, y): return ROOM.on(x, y, Z)


def rug(x0, y0, x1, y1, z, colour, edge="canvas#c9b58a@0.35"):
    m = ROOM.on((x0 + x1) / 2, (y0 + y1) / 2, z); e = 0.12
    for g, h, mat in ((0, 0.008, edge), (e, 0.011, colour)): m.face([(x0 + g, y0 + g, z + h), (x1 - g, y0 + g, z + h), (x1 - g, y1 - g, z + h), (x0 + g, y1 - g, z + h)], mat, (0, 0, 1))


def gallery():
    """The wall of photographs. Forty-odd frames, a hundred and seventeen years, and nobody left with a face."""
    F = facing(HW + 0.08, 0, "x+"); m = lambda y: next(p for p in KIT.panels if p.name.startswith("n.photo") and abs(p.center[1] - y) <= p.props["size"][0] / 2 + 1e-6).mesh((HW, FRONT, 0), True)
    class Local:
        """A wall's mesh lies along the wall; the frames are given in the house's axes."""
        def __init__(self, m): self.m = m
        def face(self, pts, mat, n): self.m.face([(y - FRONT, HW - x, z) for x, y, z in pts], mat, (n[1], -n[0], n[2]))
        def quad(self, a, b, c, d, mat, n): self.face([a, b, c, d], mat, n)
    rows = [(1.02, 0.36), (1.45, 0.46), (1.98, 0.38), (2.42, 0.28)]; n = 0
    for r, (low, tall) in enumerate(rows):
        u = 0.34 + 0.1 * roll("start", r)
        while u < 5.05:
            k = roll("photo", r, n); w = (0.24, 0.3, 0.36, 0.44, 0.62)[int(k * 5)]; h = tall * (0.78 + 0.22 * roll("h", n)); kind = "many" if w > 0.5 else pick(("one", "one", "one", "two", "many", "house", "gone"), "what", n)
            if w < 0.35 and kind in ("many", "house"): kind = "one"
            if u + w > 5.12: break
            photo(Local(m(u + w / 2)), F, u + w / 2, Z + low + (tall - h) * roll("v", n), w, h, kind, n, (roll("tilt", n) - 0.5) * (0.05 if roll("bad", n) < 0.8 else 0.3)); u += w + 0.045 + 0.03 * roll("gap", n); n += 1
    photo(Local(m(5.5)), F, 5.62, Z + 1.3, 0.72, 0.95, "one", "founder"); poster(on(1.3, 5.6), F, 5.62, 0, Z, ("THE PEOPLE", "OF THIS HOUSE"), (), 0.42, 0.26, low=0.95)
    return n


def hall():
    rug(1.15, 0.4, 2.2, 5.9, Z, RUG); glass_lamp(1.7, 4.6, CEIL, 0.7, 520, 3, "house"); glass_lamp(1.7, 1.4, CEIL, 0.45, 360, 0, "house")
    F = facing(HE - 0.08, 5.9, "x-"); m = on(3.4, 5.9); m.lathe([(0.12, 0), (0.14, 0.5), (0.12, 0.5), (0.1, 0.04)], (3.5, 6.1, Z), "steel#8a7242@0.35", 10)
    for i in range(3): m.beam((3.46 + 0.04 * i, 6.08, Z + 0.05), (3.42 + 0.08 * i, 6.12, Z + 0.88), 0.02, 0.02, ("paint#1c1d20@0.2", "paint#5a2a26@0.2", "planks#5a3a24@0.2")[i])
    # The corridor: a runner, smaller frames, plates beside the doors.
    rug(-10.4, -1.0, 0.6, -0.1, Z, "carpet#5d2a2a@0.4"); [glass_lamp(x, -0.55, CEIL, 0.4, 340, 0, "house") for x in (-9.0, -5.2, -0.6)]; glass_lamp(2.35, -0.6, CEIL, 0.4, 300, 0, "house")
    south, north = facing(0, FRONT - 0.08, "y-"), facing(0, BACK + 0.08, "y+")
    for x, w, h, kind, s in ((-10.3, 0.36, 0.44, "one", "c1"), (-9.7, 0.3, 0.38, "two", "c2"), (-5.9, 0.62, 0.44, "many", "c3"), (-5.1, 0.3, 0.38, "one", "c4"), (-4.6, 0.3, 0.38, "gone", "c5"), (-4.0, 0.44, 0.36, "house", "c6"), (-0.2, 0.36, 0.44, "one", "c7"), (0.3, 0.3, 0.36, "one", "c8")): photo(on(x, -0.5), south, x, Z + 1.45, w, h, kind, s, (roll(s) - 0.5) * 0.06)
    for x, w, h, kind, s in ((-7.2, 0.62, 0.44, "many", "d1"), (-6.4, 0.3, 0.38, "one", "d2"), (-2.8, 0.36, 0.44, "one", "d3")): photo(on(x, -0.5), north, -x, Z + 1.45, w, h, kind, s, (roll(s) - 0.5) * 0.06)
    for x, words, number, F, sg in ((-6.55, "MEETING", 1, south, 1), (-0.95, "DIRECTOR", 2, south, 1), (-8.35, "GRANTS", 4, north, -1), (-3.15, "OUTREACH", 5, north, -1), (-0.75, "RECORDS", 6, north, -1)): hill.room_sign(on(x, -0.5), F, x * sg, 0, Z, number, words)
    hill.room_sign(on(3.4, -0.9), facing(HE - 0.08, 0.35, "x-"), 0, 0, Z, 3, "STAFF")
    def cooler(m, w, d, t): b = -t / 2; m.box((-0.15, -0.15, b), (0.15, 0.15, b + 0.95), "paint#dcdad2@0.2", "z-"); m.box((-0.1, -0.17, b + 0.62), (0.1, -0.15, b + 0.82), "paint#4a5054@0.2"); m.lathe([(0.06, 0.95), (0.13, 1.03), (0.13, 1.33), (0.0, 1.36)], (0, 0, b), "paint#a9c3cc@0.05", 12)
    S("h.cooler", facing(X0 + 0.18, -1.02, "x+"), 0, -0.2, Z, 0.32, 0.32, 1.36, 1, cooler, "metalSheet")
    # The back hall: coats, keys, the board with the rota.
    hook = facing(HW + 0.08, 0, "x+"); m = on(1.4, -4.2); hook.box(m, (-5.6, -0.03, Z + 1.62), (-3.4, 0, Z + 1.74), "planks#5a3a24@0.2", "y+")
    for i in range(7):
        u = -5.45 + 0.33 * i; hook.box(m, (u - 0.01, -0.09, Z + 1.66), (u + 0.01, -0.03, Z + 1.68), "steel#8a7242@0.3")
        if i in (0, 2, 3, 6): c = ("canvas#3a4a42@0.35", 0, "canvas#6a3a2c@0.35", "canvas#2c313a@0.35", 0, 0, "canvas#c9a33a@0.3")[i]; m.grid([[hook(u + a * k, -0.05 - 0.05 * (1 + (j % 2)) * k, z) for j, a in enumerate((-0.2, -0.1, 0, 0.1, 0.2))] for k, z in ((0.25, Z + 1.7), (1.0, Z + 1.5), (0.95, Z + 1.1), (1.1, Z + 0.72 + 0.1 * (i % 2)))], c, hook.way(0, -1), smooth=True)
    for i in range(4): y = -5.4 + 0.3 * i; [m.box((1.05, y + o, Z), (1.3, y + o + 0.09, Z + 0.09 + 0.18 * (i % 2)), ("canvas#3b2a1e@0.4", "paint#33463c@0.3")[i % 2], "z-") for o in (0, 0.12)]
    pins(on(3.3, -3.8), facing(HE - 0.08, -3.8, "x-"), 0, 0, Z, 1.2, 1.0, 8); glass_lamp(2.35, -4.6, CEIL, 0.4, 340, 0, "house"); m.box((1.7, -7.15, Z), (3.0, -6.4, Z + 0.015), "canvas#5d5140@0.6", "z-")
    hill.exit_sign(ROOM.above(2.35, -6.9, Z + 1), 2.35, -7.1, Z + 2.6); hill.exit_sign(ROOM.above(1.72, 6.1, Z + 1), 1.72, 6.2, Z + 2.65)


def oak_chair(x, y, turn, pad="canvas#5b2230@0.3", z=Z):
    """A dining chair with a slat back, one of the eight that came with the table."""
    m = ROOM.on(x, y, z); H = Frame(x, y, turn); w = "planks#6a4327@0.2"; H.box(m, (-0.22, -0.21, z + 0.43), (0.22, 0.21, z + 0.48), pad)
    for u in (-0.2, 0.2):
        for v, h in ((-0.19, 0.43), (0.19, 1.0)): H.box(m, (u - 0.02, v - 0.02, z), (u + 0.02, v + 0.02, z + h), w, "z-")
    for e in (0.62, 0.78, 0.94): H.box(m, (-0.18, 0.18, z + e), (0.18, 0.2, z + e + 0.07), w, "x- x+")


def meeting():
    c = (-8.1, 3.1); rug(-10.2, 1.3, -6.0, 4.9, Z, "carpet#39493f@0.35"); glass_lamp(*c, CEIL, 0.95, 620, 5, "house")
    def table(m, w, d, t):  # the family's dining table; somebody has drilled a hole in it for the cables
        ring = [(math.copysign(abs(math.cos(a)) ** 0.7, math.cos(a)) * w / 2, math.copysign(abs(math.sin(a)) ** 0.7, math.sin(a)) * d / 2) for a in [2 * math.pi * i / 20 for i in range(20)]]; m.face([(*p, t / 2) for p in ring], "planks#5f3a22@0.12", (0, 0, 1)); m.face([(*p, t / 2 - 0.05) for p in ring], "planks#4a2d1b@0.2", (0, 0, -1))
        for p, q in zip(ring, ring[1:] + ring[:1]): m.quad((*p, t / 2 - 0.05), (*q, t / 2 - 0.05), (*q, t / 2), (*p, t / 2), "planks#4a2d1b@0.15", (p[0] + q[0], p[1] + q[1], 0))
        for x in (-w * 0.3, w * 0.3): m.lathe([(0.16, 0.12), (0.09, 0.18), (0.14, 0.3), (0.07, 0.42), (0.12, t - 0.06)], (x, 0, -t / 2), "planks#4a2d1b@0.15", 10); [m.beam((x, 0, -t / 2 + 0.16), (x + 0.34 * math.cos(a), 0.34 * math.sin(a), -t / 2 + 0.03), 0.06, 0.08, "planks#4a2d1b@0.15") for a in (0.8, 2.35, 3.95, 5.5)]
        m.lathe([(0.05, 0), (0.05, 0.004), (0, 0.004)], (0, 0, t / 2), "paint#17181a@0.1", 10); m.box((0.1, -0.12, t / 2), (0.36, 0.12, t / 2 + 0.05), "paint#24262a@0.1", "z-"); [m.beam((0.05 * i, 0.02 * i, t / 2 + 0.01), (0.4 + 0.1 * i, 0.3 + 0.03 * i, t / 2 + 0.01), 0.012, 0.012, "paint#17181a@0.1") for i in range(2)]
        for i in range(9): x, y, k = (roll("tx", i) - 0.5) * w * 0.8, (roll("ty", i) - 0.5) * d * 0.7, roll("tr", i) - 0.5; e, s = math.cos(k), math.sin(k); m.face([(x + a * e - o * s, y + a * s + o * e, t / 2 + 0.003 + i * 0.0015) for a, o in ((-0.105, -0.145), (0.105, -0.145), (0.105, 0.145), (-0.105, 0.145))], ("paint#ece7da@0.08", "paint#d9c98c@0.1", "paint#e2dccb@0.1")[i % 3], (0, 0, 1))
    S("m.table", Frame(*c), 0, 0, Z, 3.0, 1.2, 0.76, 1, table)
    for i, (x, y, t) in enumerate(((-9.2, 2.25, 0), (-8.1, 2.15, 0.1), (-7.0, 2.3, -0.1), (-9.1, 3.95, math.pi), (-7.95, 4.2, 2.8), (-7.0, 3.95, 3.2), (-6.2, 3.2, 1.7), (-10.2, 2.7, -1.2))): oak_chair(x, y, t + math.pi if i < 6 else t + math.pi)
    fireplace("m.fire", facing(-5.15, 4.7, "x-"), 0, 0, Z, 1); photo(on(-5.6, 4.7), facing(-5.15, 4.7, "x-"), 0, Z + 1.5, 0.9, 0.7, "house", "over")
    F = facing(X0 + 0.18, 3.35, "x+"); m = on(-10.6, 3.35); F.box(m, (-0.72, -0.03, Z + 0.95), (0.72, 0, Z + 2.05), "paint#8a8c8e@0.1", "y+"); F.box(m, (-0.69, -0.036, Z + 0.98), (0.69, -0.03, Z + 2.02), "paint#f0f1ee@0.05", "y+")
    for i, (a, e, w) in enumerate(((-0.6, 1.85, 0.7), (-0.6, 1.7, 0.95), (-0.5, 1.55, 0.6), (-0.6, 1.32, 0.85), (0.35, 1.2, 0.25))): F.box(m, (a, -0.038, Z + e), (a + w, -0.036, Z + e + 0.02), ("paint#2c4a7a@0.1", "paint#a3282a@0.1")[i == 3], "y+")
    def sideboard(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2 + 0.08), (w / 2, d / 2, t / 2), "planks#4f3423@0.15"); [m.box((x - 0.21, -d / 2 - 0.012, -t / 2 + 0.14), (x + 0.21, -d / 2, t / 2 - 0.08), "planks#5f3f2a@0.15", "y+") for x in (-0.56, 0, 0.56)]; [m.box((-w / 2 + 0.06 + k * (w - 0.18), -d / 2, -t / 2), (-w / 2 + 0.12 + k * (w - 0.18), -d / 2 + 0.06, -t / 2 + 0.08), "planks#4f3423@0.15") for k in (0, 1)]; m.box((-0.6, -0.14, t / 2), (-0.32, 0.14, t / 2 + 0.36), "paint#1d1e20@0.15"); [m.lathe([(0.032, 0), (0.038, 0.09), (0, 0.03)], (-0.1 + 0.11 * i, -0.05 + 0.07 * (i % 2), t / 2), "paint#e4dfd2@0.1", 7) for i in range(6)]
    S("m.sideboard", facing(-9.6, FRONT + 0.08, "y+"), 0, -0.26, Z, 1.7, 0.48, 0.92, 1, sideboard); hill.plant(on(-10.5, 5.8), -10.6, 5.85, Z, 1.5, 0.22, 3)


def reading():
    glass_lamp(-1.9, 3.2, CEIL, 0.75, 560, 3, "house"); rug(-3.6, 3.2, -1.3, 5.9, Z, "carpet#5a3f2a@0.4"); fireplace("r.fire", facing(-4.05, 4.7, "x+"), 0, 0, Z, 1, tile="tileFloor#6b3e35@0.2")
    F = facing(HW - 0.08, 0, "x-"); books(HALL, "r.books0", F, -4.6, 0, Z, 1.9, 2.3, 1, seed=11, wood=WALNUT); books(HALL, "r.books1", F, -2.65, 0, Z, 1.9, 2.3, 1, seed=12, wood=WALNUT)
    desk(HALL, "r.desk", facing(-0.95, 3.55, "x+"), 0, 0, Z, 1, 1.7, 0.85, WALNUT, WALNUT, seed=9)
    sofa(HALL, "r.sofa", Frame(-2.87, 5.55, 0.0), 0, 0.2, Z, 1, 1.3, "canvas#4f5a49@0.35"); sofa(HALL, "r.arm", Frame(-3.0, 3.35, math.pi - 0.25), 0, 0, Z, 1, 0.95, "canvas#6a3a33@0.35")
    def piano(m, w, d, t):
        b = -t / 2; wood = "planks#3a2518@0.12"; m.box((-w / 2, -0.02, b), (w / 2, d / 2, t / 2), wood, "z-"); m.box((-w / 2, -d / 2, b + 0.62), (w / 2, 0, b + 0.72), wood); m.box((-w / 2, -d / 2, b), (-w / 2 + 0.08, 0, b + 0.62), wood, "z- z+"); m.box((w / 2 - 0.08, -d / 2, b), (w / 2, 0, b + 0.62), wood, "z- z+"); m.box((-w / 2 + 0.06, -d / 2 + 0.03, b + 0.72), (w / 2 - 0.06, -d / 2 + 0.17, b + 0.735), "paint#e9e2cf@0.15", "z-")
        for i in range(36):
            x = -w / 2 + 0.08 + i * (w - 0.16) / 36; m.face([(x - 0.001, -d / 2 + 0.03, b + 0.7355), (x + 0.001, -d / 2 + 0.03, b + 0.7355), (x + 0.001, -d / 2 + 0.17, b + 0.7355), (x - 0.001, -d / 2 + 0.17, b + 0.7355)], "paint#3a332a@0.2", (0, 0, 1))
            if i % 7 not in (0, 3): m.box((x - 0.009, -d / 2 + 0.08, b + 0.735), (x + 0.009, -d / 2 + 0.17, b + 0.747), "paint#15110f@0.05", "z- y+")
        m.box((-0.3, -0.08, b + 0.84), (0.3, -0.05, b + 1.1), wood); [m.face([(x, -0.085, b + 0.88), (x + 0.2, -0.085, b + 0.88), (x + 0.2, -0.085, b + 1.12), (x, -0.085, b + 1.12)], "paint#e6dfcb@0.2", (0, -1, 0)) for x in (-0.21, 0.01)]
    S("r.piano", facing(-0.35, FRONT + 0.08, "y+"), 0, -0.31, Z, 1.5, 0.6, 1.28, 1, piano); m = on(-0.35, 1.2); m.lathe([(0.17, 0.45), (0.17, 0.5), (0, 0.51)], (-0.35, 1.25, Z), "canvas#3a2320@0.3", 12); m.tube((-0.35, 1.25, Z), (-0.35, 1.25, Z + 0.46), 0.03, "planks#3a2518@0.12", 6)
    photo(on(-0.4, 0.6), facing(-0.35, FRONT + 0.08, "y+"), -0.3, Z + 1.62, 0.36, 0.46, "one", "piano"); photo(on(-0.4, 0.6), facing(-0.35, FRONT + 0.08, "y+"), 0.25, Z + 1.62, 0.36, 0.46, "two", "piano2"); photo(on(-3.6, 4.7), facing(-4.05, 4.7, "x+"), 0, Z + 1.5, 0.6, 0.78, "one", "director")
    m = on(-3.5, 2.6); hill.plant(m, -4.1, 3.4, Z, 1.2, 0.18, 6)


def staff():
    """Four desks in what was the dining room. The copier stands in front of the fireplace, because that is where the socket is."""
    for x in (5.7, 9.4): [KIT.light((x, y, CEIL - 0.7), "#ffe0b4", 460, 7.5, "house") for y in (1.3, 4.4)]; [glass_light(x, y) for y in (1.3, 4.4)]
    for i, y in enumerate((1.65, 4.3)):
        hill.column(HALL, f"s.post{i}", 7.55, y, Z, CEIL - 0.2, 1, 0.1, TRIM, True, "woodPost")
    m = ROOM.above(7.55, 2.5, Z + 1); m.box((7.43, BACK + 0.08, CEIL - 0.2), (7.67, Y1 - 0.18, CEIL), TRIM, "z+ y- y+")
    for i, (x, y, w) in enumerate(((6.1, 2.5, "x-"), (6.1, 4.8, "x-"), (9.0, 2.4, "x+"), (9.0, 4.9, "x+"))): desk(HALL, f"s.desk{i}", facing(x, y, w), 0, 0, Z, 1, 1.5, 0.75, "planks#9c7446@0.12", "paint#8d8779@0.1", seed=20 + i)
    cabinet(HALL, "s.files", facing(HE + 0.08, 0, "x+"), 4.35, 0, Z, 1, 4, 1.35, "paint#7d8075@0.25"); cabinet(HALL, "s.files2", facing(HE + 0.08, 0, "x+"), 1.6, 0, Z, 1, 3, 1.35, "paint#8b8a80@0.3")
    fireplace("s.fire", facing(7.6, -0.75, "y+"), 0, 0, Z, 1, 1.4, "tileFloor#7d7a68@0.2"); copier(HALL, "s.copier", facing(7.75, -0.42, "y+"), 0, 0, Z, 1); clock(on(7.6, -0.2), facing(7.6, -0.75, "y+"), 0, 0, Z, 2.35)
    pins(on(5.4, -0.8), facing(5.4, BACK + 0.08, "y+"), 0, 0, Z, 1.8, 1.1, 21); poster(on(11, -0.6), facing(X2 - 0.18, -0.55, "x-"), 0, 0, Z, ("WE CLOSE", "DEC 23"), ("BACK ON JAN 5", "LEAVE THE LAMP ON", "FOR THE CAT"), low=1.2)
    hill.plant(on(10.9, 6.2), 10.9, 6.3, Z, 1.6, 0.22, 4); hill.plant(on(8.6, 6.1), 8.65, 6.25, Z, 0.9, 0.16, 5); hill.basket(on(6.8, 3.6), 6.85, 3.6, Z); hill.basket(on(8.2, 3.6), 8.2, 3.5, Z)
    stack("s.boxes", facing(10.95, 3.05, "x-"), 0, 0.1, Z, 1, 2, 2, 41)


def glass_light(x, y):
    m = ROOM.above(x, y, CEIL - 1.45); m.lathe([(0.0, -0.09), (0.16, -0.06), (0.2, 0.0)], (x, y, CEIL - 0.42), "paint#fff1d6@0!0.55", 12); m.tube((x, y, CEIL - 0.42), (x, y, CEIL), 0.012, "steel#8a7242@0.25", 5, caps=False); m.lathe([(0.0, -0.05), (0.08, 0.0)], (x, y, CEIL - 0.002), "steel#8a7242@0.25", 8)


def back():
    """Three bedrooms that are offices now."""
    glass_lamp(-9.1, -4.3, CEIL, 0.5, 460, 0, "house"); desk(HALL, "w.desk", facing(-9.0, -5.6, "y-"), 0, 0, Z, 1, 1.6, 0.8, OAK, seed=31); books(HALL, "w.books", facing(WM - 0.08, -4.0, "x-"), 0, 0, Z, 1.6, 2.0, 1, seed=31, wood=OAK); cabinet(HALL, "w.files", facing(X0 + 0.18, -6.3, "x+"), 0, 0, Z, 1, 2, 1.0, "paint#6f6a5c@0.25"); rug(-10.2, -4.4, -7.9, -2.2, Z, "carpet#6c3b3b@0.4")
    def wardrobe(m, w, d, t): b = -t / 2; o = "planks#6a4327@0.18"; m.box((-w / 2, -d / 2, b), (w / 2, d / 2, t / 2 - 0.08), o, "z-"); m.box((-w / 2 - 0.04, -d / 2 - 0.04, t / 2 - 0.08), (w / 2 + 0.04, d / 2, t / 2), o); m.upright([(-w / 2 + 0.06, b + 0.4), (-0.02, b + 0.4), (-0.02, t / 2 - 0.16), (-w / 2 + 0.06, t / 2 - 0.16)], -d / 2 - 0.004, "steel#b9c4c6@0", -1); m.upright([(0.02, b + 0.4), (w / 2 - 0.06, b + 0.4), (w / 2 - 0.06, t / 2 - 0.16), (0.02, t / 2 - 0.16)], -d / 2 - 0.004, "planks#7c5130@0.18", -1); m.box((-w / 2 + 0.04, -d / 2 - 0.015, b + 0.08), (w / 2 - 0.04, -d / 2, b + 0.34), "planks#7c5130@0.18", "y+")
    S("w.robe", facing(X0 + 0.18, -2.35, "x+"), 0, -0.3, Z, 1.2, 0.56, 2.05, 1, wardrobe); photo(on(-7.6, -5.9), facing(WM - 0.08, -5.7, "x-"), 0, Z + 1.4, 0.36, 0.46, "one", "w1")
    glass_lamp(-5.1, -4.3, CEIL, 0.5, 460, 0, "house"); [desk(HALL, f"o.desk{i}", facing(x, y, w), 0, 0, Z, 1, 1.4, 0.7, "planks#9c7446@0.12", seed=35 + i) for i, (x, y, w) in enumerate(((-6.5, -3.4, "x+"), (-3.75, -5.4, "x-")))]; cabinet(HALL, "o.files", facing(WE - 0.08, -3.0, "x-"), 0, 0, Z, 1, 2, 1.35, "paint#8b8a80@0.3"); pins(on(-6.6, -5.6), facing(WM + 0.08, -5.5, "x+"), 0, 0, Z, 1.6, 1.1, 36); hill.plant(on(-6.5, -6.7), -6.6, -6.8, Z, 1.1, 0.18, 9); hill.basket(on(-4.2, -6.4), -4.3, -6.5, Z)
    F = facing(WE + 0.08, 0, "x+"); glass_lamp(-1.1, -4.4, CEIL, 0.4, 420, 0, "house")
    for i, y in enumerate((-6.1, -4.1)): rack(f"e.rack{i}", F, y, 0, Z, 1.9, 2.2, 1, 50 + i, 0.92)
    F = facing(HW - 0.08, 0, "x-")
    for i, y in enumerate((-6.1, -4.1, -2.2)): rack(f"e.rackb{i}", F, -y, 0, Z, 1.9 if i < 2 else 1.5, 2.2, 1, 55 + i, 0.92)
    def table(m, w, d, t): m.box((-w / 2, -d / 2, t / 2 - 0.04), (w / 2, d / 2, t / 2), OAK); [m.box((x - 0.03, y - 0.03, -t / 2), (x + 0.03, y + 0.03, t / 2 - 0.04), OAK, "z- z+") for x in (-w / 2 + 0.06, w / 2 - 0.06) for y in (-d / 2 + 0.06, d / 2 - 0.06)]; carton(m, Frame(), -0.25, 0.0, t / 2, seed="t"); [m.face([(0.05 + 0.03 * i, -0.2 + 0.02 * i, t / 2 + 0.003 + 0.002 * i), (0.26 + 0.03 * i, -0.2 + 0.02 * i, t / 2 + 0.003 + 0.002 * i), (0.26 + 0.03 * i, 0.09 + 0.02 * i, t / 2 + 0.003 + 0.002 * i), (0.05 + 0.03 * i, 0.09 + 0.02 * i, t / 2 + 0.003 + 0.002 * i)], ("paint#d9c98c@0.1", "paint#ece7da@0.08")[i % 2], (0, 0, 1)) for i in range(5)]
    S("e.table", Frame(-1.1, -5.6), 0, 0, Z, 1.1, 0.7, 0.76, 1, table)


def wash():
    """The bathroom kept its tub. It holds thirty years of tax files."""
    KIT.light((5.0, -5.6, CEIL - 0.5), "#fff0d8", 320, 5.5, "house"); m = ROOM.above(5.0, -5.6, Z + 1); m.lathe([(0.0, -0.14), (0.13, -0.08), (0.12, 0.0)], (5.0, -5.6, CEIL - 0.02), "paint#fff1d6@0!0.55", 12)
    def tub(m, w, d, t):
        b = -t / 2; white = "paint#e6e2d6@0.25"; ring = lambda k, z, dx=0.0: [((w / 2 * k) * math.copysign(abs(math.cos(a)) ** 0.75, math.cos(a)) + dx, (d / 2 * k) * math.sin(a), z) for a in [2 * math.pi * i / 16 for i in range(16)]]
        rows = [ring(0.72, b + 0.14), ring(0.9, b + 0.3), ring(0.96, t / 2 - 0.03), ring(1.0, t / 2), ring(0.92, t / 2), ring(0.86, b + 0.36)]
        for p, q in zip(rows, rows[1:]):
            for i in range(16): j = (i + 1) % 16; inner = p is rows[4]; mid = [(p[i][k] + p[j][k]) / 2 for k in range(3)]; m.quad(p[i], p[j], q[j], q[i], white, (-mid[0], -mid[1], 0.1) if inner else (mid[0], mid[1], 0.1) if p is not rows[3] else (0, 0, 1))
        for x in (-w * 0.32, w * 0.32): [m.lathe([(0.035, 0), (0.02, 0.05), (0.045, 0.16)], (x, y, b), "steel#8a7242@0.4", 7) for y in (-d * 0.3, d * 0.3)]
        G = Frame(0, 0, math.pi / 2)
        for i in range(4): [carton(m, G, -0.16 + 0.33 * k, 0.62 - 0.42 * i + 0.02 * k, b + 0.36 + (0.26 if (i + k) % 3 == 0 else 0), seed=f"tub{i}{k}") for k in range(2)]; carton(m, G, 0.0, 0.62 - 0.42 * i, b + 0.12, h=0.25, seed=f"low{i}", label=False)
        [m.tube((w / 2 - 0.1, y, t / 2 - 0.05), (w / 2 - 0.1, y, t / 2 + 0.16), 0.014, "steel#9a9c9b@0.2", 6) for y in (-0.06, 0.06)]
    S("t.tub", Frame(4.75, YW - 0.55, 0.0), 0, 0, Z, 1.62, 0.78, 0.62, 1, tub, "limestone")
    F = facing(XK - 0.08, -6.3, "x-"); m = on(5.7, -6.3); x, y = F(0, -0.42); m.lathe([(0.11, 0), (0.2, 0.38), (0.2, 0.42), (0.13, 0.42), (0.1, 0.34)], (x, y, Z), "paint#e9e7e0@0.1", 10); F.box(m, (-0.2, -0.18, Z + 0.4), (0.2, -0.01, Z + 0.8), "paint#e9e7e0@0.1", "y+ z-")
    def basin(m, w, d, t): m.lathe([(0.14, 0), (0.08, 0.1), (0.07, 0.6), (0.12, 0.7)], (0, 0.03, -t / 2), "paint#e9e7e0@0.1", 10); m.box((-w / 2, -d / 2, t / 2 - 0.14), (w / 2, d / 2, t / 2), "paint#e9e7e0@0.1"); m.lathe([(0.16, 0.002), (0.0, 0.003)], (0, -0.04, t / 2), "paint#c9c5b8@0.2", 12); [m.tube((x, 0.14, t / 2), (x, 0.14, t / 2 + 0.1), 0.014, "steel#9a9c9b@0.2", 6) for x in (-0.12, 0.12)]
    H = facing(4.75, Y0 + 0.18, "y+"); S("t.basin", facing(4.35, Y0 + 0.18, "y+"), 0, -0.26, Z, 0.56, 0.44, 0.84, 1, basin, "limestone"); facing(4.35, Y0 + 0.18, "y+").box(on(4.4, -6.9), (-0.22, -0.03, Z + 1.2), (0.22, 0, Z + 1.75), "steel#c7d0d1@0", "y+")
    # The pantry: paper, toner and coffee on the old shelves.
    F = facing(4.95, YW + 0.08, "y+"); rack("p.rack", F, 0, 0, Z, 1.9, 2.2, 1, 60, 0.95); KIT.light((5.0, -2.6, CEIL - 0.5), "#ffe6bf", 260, 5, "house"); m = ROOM.above(5.0, -2.6, Z + 1); m.lathe([(0.0, -0.12), (0.12, -0.07), (0.11, 0.0)], (5.0, -2.6, CEIL - 0.02), "paint#fff1d6@0!0.55", 12)
    F = facing(5.0, BACK - 0.08, "y-"); m = on(5.0, -1.8)
    for k in range(3):
        F.box(m, (-0.95, -0.28, Z + 1.1 + 0.42 * k), (0.95, 0, Z + 1.13 + 0.42 * k), BEAD, "y+")
        for i in range(9):
            u = -0.85 + 0.2 * i
            if roll("jar", k, i) < 0.8: m.lathe([(0.055, 0), (0.06, 0.14 + 0.05 * roll("jh", i, k)), (0.045, 0.2), (0, 0.21)], F(u, -0.15, Z + 1.13 + 0.42 * k), pick(("paint#7a2f22@0.1", "paint#b98a2f@0.1", "paint#5d6b3a@0.1", "paint#e4dfd2@0.15", "paint#3f2a20@0.1"), "jc", k, i), 8)
    stack("p.paper", F, 0.4, -0.27, Z, 1, 3, 2, 62)


def kitchen():
    KIT.light((8.6, -4.6, CEIL - 0.65), "#ffe2b8", 520, 7, "house"); glass_light(8.6, -4.6); white = "paint#e4dfd0@0.3"
    def counter(m, w, d, t):
        b = -t / 2; m.box((-w / 2, -d / 2 + 0.02, b + 0.1), (w / 2, d / 2, t / 2 - 0.04), white, "z-"); m.box((-w / 2, -d / 2, t / 2 - 0.04), (w / 2, d / 2, t / 2), "planks#a8865c@0.3"); n = round(w / 0.55)
        for i in range(n): x0, x1 = -w / 2 + w * i / n + 0.02, -w / 2 + w * (i + 1) / n - 0.02; m.box((x0, -d / 2 + 0.005, b + 0.14), (x1, -d / 2 + 0.02, t / 2 - 0.2), "paint#dcd6c4@0.3", "y+"); m.box((x0, -d / 2 + 0.005, t / 2 - 0.18), (x1, -d / 2 + 0.02, t / 2 - 0.06), "paint#dcd6c4@0.3", "y+"); m.lathe([(0.015, 0), (0.015, 0.02)], ((x0 + x1) / 2, -d / 2 - 0.01, t / 2 - 0.13), "steel#8a7242@0.2", 6)
        m.box((-0.42, -d / 2 + 0.06, t / 2 - 0.001), (0.42, d / 2 - 0.08, t / 2 + 0.012), "paint#e9e7e0@0.12", "z-"); m.face([(-0.38, -d / 2 + 0.1, t / 2 + 0.013), (0.38, -d / 2 + 0.1, t / 2 + 0.013), (0.38, d / 2 - 0.12, t / 2 + 0.013), (-0.38, d / 2 - 0.12, t / 2 + 0.013)], "paint#b7b2a4@0.3", (0, 0, 1)); m.tube((0, d / 2 - 0.05, t / 2), (0, d / 2 - 0.05, t / 2 + 0.24), 0.014, "steel#9a9c9b@0.2", 6); m.tube((0, d / 2 - 0.05, t / 2 + 0.24), (0, 0.0, t / 2 + 0.2), 0.012, "steel#9a9c9b@0.2", 6)
        m.box((w / 2 - 0.55, -0.15, t / 2), (w / 2 - 0.12, 0.2, t / 2 + 0.26), "paint#26282b@0.15"); m.box((-w / 2 + 0.15, -0.1, t / 2), (-w / 2 + 0.36, 0.16, t / 2 + 0.32), "paint#1d1e20@0.15"); [m.lathe([(0.034, 0), (0.04, 0.09), (0, 0.03)], (-w / 2 + 0.5 + 0.1 * i, 0.1 - 0.06 * (i % 2), t / 2), pick(("paint#7c2d2a@0.1", "paint#e4dfd2@0.1", "paint#2e5266@0.1"), "mug", i), 7) for i in range(4)]
    S("k.counter", facing(8.4, Y0 + 0.18, "y+"), 0, -0.31, Z, 3.2, 0.6, 0.92, 1, counter)
    def range_(m, w, d, t): b = -t / 2; iron = "steel#24211f@0.4"; m.box((-w / 2, -d / 2, b + 0.16), (w / 2, d / 2, b + 0.86), iron); m.box((-w / 2 - 0.03, -d / 2 - 0.03, b + 0.86), (w / 2 + 0.03, d / 2, b + 0.9), "steel#383431@0.4"); [m.box((x - 0.03, y - 0.03, b), (x + 0.03, y + 0.03, b + 0.16), iron, "z- z+") for x in (-w / 2 + 0.06, w / 2 - 0.06) for y in (-d / 2 + 0.06, d / 2 - 0.06)]; m.box((-w / 2 + 0.06, -d / 2 - 0.012, b + 0.3), (0.05, -d / 2, b + 0.74), "steel#383431@0.4", "y+"); m.box((0.12, -d / 2 - 0.012, b + 0.45), (w / 2 - 0.06, -d / 2, b + 0.74), "steel#383431@0.4", "y+"); m.box((-w / 2, d / 2 - 0.05, b + 0.9), (w / 2, d / 2, b + 1.45), iron); m.box((-w / 2, d / 2 - 0.25, b + 1.4), (w / 2, d / 2, b + 1.45), iron); [m.lathe([(0.1, 0.0), (0.1, 0.006), (0, 0.006)], (x, y, b + 0.9), "steel#4b4642@0.4", 10) for x in (-0.28, 0.05, 0.36) for y in (-0.16, 0.12)]; m.lathe([(0.09, 0), (0.11, 0.1), (0.06, 0.17), (0.0, 0.18)], (-0.28, -0.16, b + 0.906), "paint#33566a@0.2", 10)
    S("k.range", facing(7.6, -1.85, "y-"), 0, -0.34, Z, 1.15, 0.64, 1.45, 1, range_, "metalSheet")
    def fridge(m, w, d, t): b = -t / 2; m.box((-w / 2, -d / 2, b + 0.05), (w / 2, d / 2, t / 2), "paint#dcd8cb@0.2", "z-"); m.box((-w / 2, -d / 2 - 0.005, t / 2 - 0.5), (w / 2, -d / 2, t / 2 - 0.49), IRON); [m.box((w / 2 - 0.09, -d / 2 - 0.04, z0), (w / 2 - 0.06, -d / 2, z1), "steel#9a9c9b@0.2") for z0, z1 in ((b + 0.7, b + 1.1), (t / 2 - 0.42, t / 2 - 0.15))]; [m.face([(-0.25 + 0.17 * (i % 3), -d / 2 - 0.004, b + 0.8 + 0.27 * (i // 3)), (-0.12 + 0.17 * (i % 3), -d / 2 - 0.004, b + 0.79 + 0.27 * (i // 3)), (-0.12 + 0.17 * (i % 3), -d / 2 - 0.004, b + 0.98 + 0.27 * (i // 3)), (-0.25 + 0.17 * (i % 3), -d / 2 - 0.004, b + 0.99 + 0.27 * (i // 3))], pick(("paint#e8e2d2@0.1", "paint#d8c07a@0.1", "paint#b9ccd0@0.1", "paint#d0a08e@0.1"), "note", i), (0, -1, 0)) for i in range(5)]
    S("k.fridge", facing(XK + 0.08, -6.2, "x+"), 0, -0.36, Z, 0.75, 0.68, 1.75, 1, fridge, "metalSheet")
    c = (9.3, -3.7); m = on(*c); hill.round_table(Frame(), m, *c, Z, 0.55, "planks#a8865c@0.3", 0); [oak_chair(c[0] + 0.85 * math.cos(t), c[1] + 0.85 * math.sin(t), t - math.pi / 2, "planks#8a6238@0.2") for t in (0.4, 2.6)]; m.lathe([(0.06, 0), (0.14, 0.07), (0.12, 0.07), (0, 0.02)], (*c, Z + 0.74), "paint#4a6a78@0.15", 12); [m.lathe([(0.0, 0.0), (0.035, 0.03), (0.0, 0.07)], (c[0] + 0.05 * math.cos(i * 2.1), c[1] + 0.05 * math.sin(i * 2.1), Z + 0.77), "paint#c8742a@0.15", 6) for i in range(3)]
    # Six children were measured against this door frame. The last mark is from 1931.
    m = on(6.4, -2.2)
    for i in range(17): h = 0.82 + 0.053 * i + 0.02 * roll("h", i); m.face([(XK + 0.112, -2.03, Z + h), (XK + 0.112, -1.99 + 0.02 * (i % 3), Z + h), (XK + 0.112, -1.99 + 0.02 * (i % 3), Z + h + 0.005), (XK + 0.112, -2.03, Z + h + 0.005)], ("paint#2b2724@0.1", "paint#2c4a7a@0.1", "paint#8a2f2a@0.1")[i % 3], (1, 0, 0))
    hill.exit_sign(ROOM.above(10.3, -5.6, Z + 1), 10.5, -5.6, Z + 2.55, math.pi / 2); poster(on(10.2, -4.6), facing(X1 - 0.18, -4.62, "x-"), 0, 0, Z, ("PLEASE",), ("WASH YOUR", "OWN CUP"), 0.4, 0.42, low=1.3)


def cellar():
    z = CELLAR; x0, y0, x1, y1 = CROOM; y1 = Y1 - 0.36
    def furnace(m, w, d, t):
        b = -t / 2; iron = "steel#4a4038@0.6"; m.lathe([(0.55, 0), (0.6, 0.15), (0.6, 1.25), (0.35, 1.55)], (0, 0, b), iron, 14); m.box((-0.2, -0.68, b + 0.35), (0.2, -0.55, b + 0.7), "steel#2f2a26@0.5", "y+"); m.box((-0.24, -0.66, b + 0.05), (0.24, -0.55, b + 0.24), "steel#2f2a26@0.5", "y+")
        for i in range(5): t_ = 0.5 + i * 1.25; m.tube((0.3 * math.cos(t_), 0.3 * math.sin(t_), b + 1.35), (0.95 * math.cos(t_), 0.95 * math.sin(t_), t / 2 - 0.12), 0.13, "steel#8b8983@0.5", 8)
    S("c.furnace", Frame(0.6, 3.0), 0, 0, z, 1.3, 1.3, 2.35, 0, furnace, "metalSheet")
    def boiler(m, w, d, t): b = -t / 2; m.lathe([(0.28, 0.12), (0.28, 1.45), (0.1, 1.55), (0.06, 1.56)], (0, 0, b), "paint#d8d4c8@0.35", 14); [m.box((x - 0.02, y - 0.02, b), (x + 0.02, y + 0.02, b + 0.14), IRON) for x in (-0.18, 0.18) for y in (-0.18, 0.18)]; m.tube((-0.12, 0, b + 1.5), (-0.12, 0, t / 2), 0.02, "clayTile#a45f3a@0.2", 6); m.tube((0.12, 0, b + 1.5), (0.12, 0, t / 2), 0.02, "clayTile#a45f3a@0.2", 6); m.box((-0.12, -0.3, b + 0.3), (0.12, -0.26, b + 0.5), "paint#30343a@0.2", "y+")
    S("c.boiler", Frame(-1.6, 1.3), 0, 0, z, 0.58, 0.58, 2.35, 0, boiler, "metalSheet")
    def bin_(m, w, d, t):
        [m.box((-w / 2, y - 0.03, -t / 2), (w / 2, y + 0.03, t / 2), RAW, "z-") for y in (-d / 2 + 0.03,)]; [m.box((x - 0.03, -d / 2, -t / 2), (x + 0.03, d / 2, t / 2), RAW, "z-") for x in (-w / 2 + 0.03, w / 2 - 0.03)]
        m.grid([[(-w / 2 + 0.06 + (w - 0.12) * i / 6, -d / 2 + 0.06 + (d - 0.06) * j / 4, -t / 2 + 0.15 + 0.55 * t * (j / 4) + 0.08 * (roll("coal", i, j) - 0.5)) for i in range(7)] for j in range(5)], "charred#1f1d1c@0.6", (0, 0, 1), smooth=False)
    S("c.coal", facing(-1.3, y1, "y-"), 0, -0.55, z, 1.7, 1.1, 0.95, 0, bin_)
    F = facing(0, y0, "y+"); rack("c.shelf0", F, -5.2, 0, z, 1.9, 2.0, 0, 70, 0.7); rack("c.shelf1", F, -7.2, 0, z, 1.9, 2.0, 0, 71, 0.7)
    def bench(m, w, d, t): m.box((-w / 2, -d / 2, t / 2 - 0.06), (w / 2, d / 2, t / 2), "planks#6b4f33@0.5"); [m.box((x - 0.04, y - 0.04, -t / 2), (x + 0.04, y + 0.04, t / 2 - 0.06), RAW, "z- z+") for x in (-w / 2 + 0.08, w / 2 - 0.08) for y in (-d / 2 + 0.08, d / 2 - 0.08)]; m.box((-w / 2 + 0.1, -d / 2 + 0.1, -t / 2 + 0.25), (w / 2 - 0.1, d / 2, -t / 2 + 0.28), RAW); [m.lathe([(0.05, 0), (0.055, 0.15), (0.03, 0.19), (0, 0.2)], (-w / 2 + 0.2 + 0.17 * i, 0.12 * (i % 2), t / 2), pick(("paint#6f8f7a@0.1", "paint#8f6a3a@0.1", "paint#b9c4c0@0.1"), "jar", i), 8) for i in range(8)]; [m.box((-w / 2 + 0.2 + 0.5 * i, -0.15, -t / 2 + 0.28), (-w / 2 + 0.55 + 0.5 * i, 0.15, -t / 2 + 0.5), pick(CARD, "cb", i), "z-") for i in range(3)]
    S("c.bench", facing(x1, 3.6, "x-"), 0, -0.36, z, 1.9, 0.68, 0.9, 0, bench); stack("c.boxes", facing(7.6, y1, "y-"), 0, -0.3, z, 0, 3, 2, 72)
    for x, y in ((0.2, 1.6), (5.8, 3.4), (3.4, 5.6)): bulb(x, y, G - 0.26, 0.3, 230, "house", "#ffc27a", None, 6)
    m = ROOM.above(4.0, 3.4, z + 1); m.box((x0, 3.25, 1.38), (x1, 3.45, 1.6), RAW, "x- x+ z+"); [m.tube((0.6 + 1.0, y, 1.28), (x1 - 0.4, y, 1.28), 0.14, "steel#8b8983@0.5", 8) for y in (2.55,)]
    m = ROOM.on(3.1, 5.4, z); [m.face([(x + r * (1 + 0.2 * math.sin(3 * t)) * math.cos(t), y + 0.7 * r * math.sin(t), z + 0.004) for t in [2 * math.pi * i / 12 for i in range(12)]], "concreteWorn#5f574a@0.7", (0, 0, 1)) for x, y, r in ((3.9, 5.6, 0.5), (6.6, 2.2, 0.4))]


def attic():
    z = ATTIC
    for i, x in enumerate((-7.6, -2.2, 5.4, 9.4)):  # king posts under the ridge
        top = RIDGE - 0.32; hill.column(HALL, f"a.post{i}", x, YR, z, top, 2, 0.07, RAW, True, "woodPost"); m = ROOM.on(x, YR, z)
        for s in (-1, 1): m.beam((x + 0.05 * s, YR, top - 1.0), (x + 0.9 * s, YR, top - 0.12), 0.07, 0.09, RAW, up=(0, 1, 0))
        for s in (-1, 1): m.beam((x, YR + 1.75 * s, main(YR + 1.75) - 0.22), (x, YR, main(YR + 1.75) - 0.22), 0.05, 0.12, RAW, up=(0, 0, 1))
    m = ROOM.on(1.5, YR - 0.4, z); m.box((X0 + 0.2, YR - 0.05, RIDGE - 0.36), (X2 - 0.2, YR + 0.05, RIDGE - 0.14), RAW, "z+")
    for x, y in ((-8.4, -0.45), (-3.6, 0.2), (1.4, -1.6), (7.6, -0.4), (2.73, 5.6)): bulb(x, y, (main(y) if y < 1 else gable(x)) - 0.3, 0.6 if y < 1 else 0.9, 300, "house", "#ffc27a", None, 8)
    # Along the eaves, from west to east.
    F, B = facing(0, 4.6, "y-"), facing(0, -5.5, "y+")
    trunk("a.trunk0", F, -9.6, -0.3, z, 2, 1); trunk("a.trunk1", F, -8.3, -0.1, z, 2, 2, 0.85); stack("a.box0", F, -6.6, 0, z, 2, 4, 2, 80); stack("a.box1", F, -2.8, 0, z, 2, 4, 3, 81); rack("a.rack0", facing(-3.9, 3.0, "y-"), 0, 0, z, 1.8, 1.5, 2, 82, 0.8)
    stack("a.box2", B, 9.4, 0, z, 2, 3, 2, 83); rack("a.rack1", facing(-6.6, -4.4, "y+"), 0, 0, z, 1.9, 1.5, 2, 84, 0.8); stack("a.box3", B, -7.5, 0, z, 2, 5, 3, 85); trunk("a.trunk2", B, -10.0, -0.2, z, 2, 3)
    def form(m, w, d, t): b = -t / 2; m.lathe([(0.17, 0.78), (0.19, 0.86), (0.13, 1.08), (0.18, 1.3), (0.16, 1.42), (0.06, 1.48), (0.05, 1.56), (0.0, 1.57)], (0, 0, b), "canvas#b59a72@0.4", 12); m.tube((0, 0, b), (0, 0, b + 0.8), 0.02, "planks#4f3423@0.2", 6); [m.beam((0, 0, b + 0.2), (0.24 * math.cos(a), 0.24 * math.sin(a), b), 0.03, 0.03, "planks#4f3423@0.2") for a in (0.5, 2.6, 4.7)]
    S("a.form", Frame(-6.9, 1.9), 0, 0, z, 0.42, 0.42, 1.57, 2, form, "woodPost")
    def horse(m, w, d, t):
        b = -t / 2; c = "paint#a9977a@0.4"; [m.beam((-0.45 + 0.225 * i, y, b + 0.05 + 0.02 * (i - 2) ** 2), (-0.225 + 0.225 * i, y, b + 0.05 + 0.02 * (i - 1) ** 2), 0.03, 0.05, "paint#7c2d2a@0.4", caps=False) for i in range(4) for y in (-0.14, 0.14)]; m.beam((-0.3, 0, b + 0.52), (0.26, 0, b + 0.55), 0.18, 0.2, c); m.beam((0.24, 0, b + 0.58), (0.42, 0, b + 0.86), 0.1, 0.16, c); m.beam((0.38, 0, b + 0.86), (0.58, 0, b + 0.78), 0.09, 0.12, c); [m.beam((x, 0.07 * s, b + 0.48), (x * 1.35, 0.14 * s, b + 0.1), 0.045, 0.05, c) for x in (-0.24, 0.22) for s in (-1, 1)]; m.box((-0.12, -0.1, b + 0.62), (0.12, 0.1, b + 0.66), "canvas#6a2f2a@0.3"); m.beam((-0.32, 0, b + 0.6), (-0.46, 0, b + 0.35), 0.05, 0.05, "canvas#3a2c20@0.4")
    S("a.horse", Frame(-9.2, -3.2, 0.6), 0, 0, z, 1.0, 0.34, 0.9, 2, horse)
    # Christmas, half unpacked: they were going to do the porch this year.
    m = ROOM.on(6.6, 2.4, z); c = (6.7, 2.6)
    for k in range(4): m.lathe([(0.46 - 0.1 * k, 0.32 + 0.33 * k), (0.06, 0.78 + 0.33 * k)], (*c, z), "canvas#33513a@0.4", 9)
    m.tube((*c, z), (*c, z + 0.4), 0.035, "planks#5a3a24@0.3", 6); [m.beam((c[0], c[1], z + 0.1), (c[0] + 0.28 * math.cos(a), c[1] + 0.28 * math.sin(a), z + 0.01), 0.03, 0.03, "paint#33513a@0.3") for a in (0.4, 2.5, 4.6)]
    for i in range(16): t, k = i * 2.4, (i % 8) / 8; r = 0.42 * (1 - k) + 0.05; m.lathe([(0.0, -0.035), (0.035, 0.0), (0.0, 0.035)], (c[0] + r * math.cos(t), c[1] + r * math.sin(t), z + 0.42 + 1.1 * k), ("paint#b3282a@0.05", "paint#c99a33@0.05", "paint#dcd8cf@0.05")[i % 3], 6)
    stack("a.xmas", Frame(7.6, 2.9, -0.3), 0, 0, z, 2, 2, 2, 87); H = facing(X2 - 0.16, 3.0, "x-"); m = ROOM.on(11, 3.0, z); q = [H(0.34 * math.cos(a), -0.06, z + 1.4 + 0.34 * math.sin(a)) for a in [2 * math.pi * i / 14 for i in range(14)]]; [m.tube(p, r, 0.07, "canvas#3a5a40@0.4", 5, caps=False) for p, r in zip(q, q[1:] + q[:1])]; m.box(H(-0.1, -0.16, z + 1.0), H(0.1, -0.12, z + 1.12), "canvas#a3282a@0.2")
    # Under the leak: a bucket, and the stain that made somebody put it there.
    m = ROOM.on(8.9, -2.6, z); m.face([(8.9 + 0.55 * (1 + 0.2 * math.sin(3 * t)) * math.cos(t), -2.6 + 0.42 * math.sin(t), z + 0.004) for t in [2 * math.pi * i / 14 for i in range(14)]], "planks#5c4630@0.7", (0, 0, 1)); m.lathe([(0.12, 0), (0.16, 0.28), (0.145, 0.28), (0.12, 0.2)], (8.9, -2.6, z), "seamMetal#8f9694@0.5", 12); m.face([(8.9 + 0.12 * math.cos(2 * math.pi * i / 10), -2.6 + 0.12 * math.sin(2 * math.pi * i / 10), z + 0.2) for i in range(10)], "paint#4d5a5c@0.1", (0, 0, 1))
    # The room over the porch: the seamstress' table, the scissors, the jar of paper ovals.
    def table(m, w, d, t):
        e = t / 2; m.box((-w / 2, -d / 2, e - 0.04), (w / 2, d / 2, e), "planks#7b5734@0.25"); [m.box((x - 0.03, y - 0.03, -e), (x + 0.03, y + 0.03, e - 0.04), "planks#5a3a24@0.25", "z- z+") for x in (-w / 2 + 0.06, w / 2 - 0.06) for y in (-d / 2 + 0.06, d / 2 - 0.06)]
        m.lathe([(0.065, 0), (0.07, 0.17), (0.05, 0.2), (0.05, 0.22)], (0.38, 0.12, e), "paint#b9c4c0@0.05", 10); [m.lathe([(0.02, 0.0), (0.026, 0.002), (0, 0.004)], (0.38 + 0.03 * math.cos(i * 2.4), 0.12 + 0.03 * math.sin(i * 2.4), e + 0.02 + 0.016 * i), "canvas#d6c39c@0.2", 7) for i in range(9)]
        for i in range(14): x, y = -0.35 + 0.6 * roll("ox", i), -0.2 + 0.35 * roll("oy", i); m.face([(x + 0.02 * math.cos(2 * math.pi * k / 8), y + 0.027 * math.sin(2 * math.pi * k / 8), e + 0.003 + 0.001 * i) for k in range(8)], "canvas#d6c39c@0.2", (0, 0, 1))
        for s in (-1, 1): m.beam((-0.5, 0.02 * s, e + 0.008), (-0.34, -0.012 * s, e + 0.008), 0.014, 0.004, "steel#9a9c9b@0.1"); m.lathe([(0.022, 0.0), (0.03, 0.006), (0.022, 0.012)], (-0.53, 0.032 * s, e), "paint#1c1d20@0.1", 8)
        photo(Flat(m, e), Frame(0, 0, 0), 0.02, 0, 0.3, 0.38, "one", "last")
    S("a.table", Frame(4.3, 7.4, math.pi / 2), 0, 0, z, 1.3, 0.65, 0.76, 2, table); ROOM.chair(3.65, 7.3, z, -1.4, "planks#7b5734@0.3", "planks#5c4025@0.3")
    G_ = Frame(1.0, 7.2, math.pi / 2 - 0.05); m = ROOM.on(1.2, 7.2, z)  # empty frames leaning in a row
    for i in range(5): w, h = 0.5 + 0.12 * roll("lw", i), 0.6 + 0.16 * roll("lh", i); H = facing(0.3 + 0.07 * i, 7.0 + 0.05 * i, "x+"); photo(m, H, 0, z, w, h, "gone", f"lean{i}")
    stack("a.box4", Frame(5.3, 5.2, 1.2), 0, 0, z, 2, 2, 2, 88); sofa(HALL, "a.sofa", Frame(0.6, 5.0, math.pi / 2 + 0.15), 0, 0, z, 2, 1.5, "canvas#7a6a52@0.5")
    # Boards that have worked loose. They are a shade paler where feet have worn them.
    for i, (x, y, zz) in enumerate(CREAKS):
        m = ROOM.on(x, y, zz); m.box((x - 0.55, y - 0.07, zz), (x + 0.55, y + 0.07, zz + 0.006), "planks#b08c5e@0.45" if zz > 3 else "woodFloor#c08c50@0.35", "z-"); KIT.place("Creaking boards", f"Board {i + 1}", (x, y, zz), "loose; a step here should be heard through the whole house")


class Flat:
    """Draws what hangs on a wall lying on a table instead."""
    def __init__(self, m, z): self.m, self.z = m, z
    def face(self, pts, mat, n): self.m.face([(x, z - 0.19, self.z + 0.004 - y) for x, y, z in pts], mat, (n[0], n[2], -n[1]))
    def quad(self, a, b, c, d, mat, n): self.face([a, b, c, d], mat, n)


CREAKS = [(1.7, 3.4, G), (1.7, 0.7, G), (-3.0, -0.55, G), (-7.0, -0.55, G), (2.35, -2.6, G), (0.6, -0.9, ATTIC), (-5.0, -0.5, ATTIC), (2.9, 4.9, ATTIC)]


def everything(): walls(); gallery(); hall(); meeting(); reading(); staff(); back(); wash(); kitchen(); cellar(); attic()
