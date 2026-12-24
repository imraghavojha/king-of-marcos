"""The porch over the slope and its steps, the iron stair to the attic, the deck at the kitchen door, the back step."""
from plan import *
from hill import small

POSTS = [XP + 0.14, -0.55, 0.95, 3.25, 5.65, XB - 0.14]
YC = YP - 0.14                       # the line of the posts
STEP = (2.1, 2.1)                    # middle and width of the front steps, on the path that is really there
IRONWORK = {"top": "paint#3c4347@0.35", "bars": "paint#3c4347@0.35", "steel": True, "high": 1.0}


def turned(m, z0, z1):
    """A lathe-turned post between square blocks."""
    m.box((-0.07, -0.07, z0), (0.07, 0.07, z0 + 0.95), TRIM, "z-"); m.box((-0.07, -0.07, z1 - 0.62), (0.07, 0.07, z1), TRIM, "z+")
    h = z1 - 0.62 - z0 - 0.95; m.lathe([(0.066, 0), (0.045, 0.05), (0.07, 0.1), (0.07, 0.16), (0.04, 0.22), (0.062, h * 0.45), (0.042, h - 0.2), (0.07, h - 0.12), (0.045, h - 0.06), (0.066, h)], (0, 0, z0 + 0.95), TRIM, 8)


def deck():
    y0, n = Y1 + 0.02, 0
    for i, (a, b) in enumerate(zip([XP, -0.55, 0.95, 3.25, 5.65], [-0.55, 0.95, 3.25, 5.65, XB])):
        p = KIT.slab(f"porch.{i}", a, y0, b, YP, PORCH, 0.2, "woodFloor", 1, PORCHFLOOR, "lumber#6e573e@0.6", edge=None, inside=False); m = p.box_mesh(); ROOM.floors.append((a, y0, b, YP, PORCH, p))
        m.box((a, YP, PORCH - 0.24), (b, YP + 0.03, PORCH + 0.0), TRIM, "x- x+ y-")
        for k in range(1, round((b - a) / 0.14)): x = a + 0.14 * k; m.face([(x - 0.004, y0, PORCH + 0.002), (x + 0.004, y0, PORCH + 0.002), (x + 0.004, YP, PORCH + 0.002), (x - 0.004, YP, PORCH + 0.002)], "paint#3f4548@0.5", (0, 0, 1))
        if i == 0: m.box((a - 0.03, y0, PORCH - 0.24), (a, YP, PORCH), TRIM, "x+")
        if i == 4: m.box((b, y0, PORCH - 0.24), (b + 0.03, YP, PORCH), TRIM, "x-")
    for i, x in enumerate(POSTS):  # brick piers below, turned posts above, a beam across
        lo = min(land(x, YC) - 0.3, -0.9); p = KIT.panel(f"porch.pier{i}", "column", "brick", (x, YC, (lo + PORCH - 0.2) / 2), 0, 0, (0.42, PORCH - 0.2 - lo, 0.42), 0); p.mesh((x, YC, 0)).box((-0.21, -0.21, lo), (0.21, 0.21, PORCH - 0.2), BRICK, "z- z+")
        p = KIT.panel(f"porch.post{i}", "column", "woodPost", (x, YC, (PORCH + 4.5) / 2), 0, 0, (0.15, 4.5 - PORCH, 0.15), 1, supports=f"porch.pier{i},porch.{min(i, 4)}"); turned(p.mesh((x, YC, 0)), PORCH, 4.5)
    for i, x in enumerate((XP + 0.2, XB - 0.2)):  # half posts where the porch meets the wall
        p = KIT.panel(f"porch.half{i}", "column", "woodPost", (x, Y1 + 0.08, (PORCH + 4.5) / 2), 0, 0, (0.15, 4.5 - PORCH, 0.12), 1); turned(p.mesh((x, Y1 + 0.08, 0)), PORCH, 4.5)
    for i, (a, b) in enumerate(zip(POSTS, POSTS[1:])):
        lo, hi = XP if i == 0 else a, XB if i == 4 else b; p = KIT.panel(f"porch.beam{i}", "wall", "woodPost", ((lo + hi) / 2, YC, (4.5 + ATTIC) / 2), 0, 0, (hi - lo, ATTIC - 4.5, 0.24), 1, supports=f"porch.post{i},porch.post{i + 1}"); m = p.mesh((0, YC, 0))
        ends = ("" if i == 0 else " x-") + ("" if i == 4 else " x+"); m.box((lo, -0.1, 4.5), (hi, 0.1, CEIL), TRIM, "y+ z+" + ends); m.box((lo, 0.1, 4.5), (hi, 0.14, ATTIC), TRIM, "y- z+" + ends); m.box((lo, 0.14, 4.92), (hi, 0.2, 5.0), TRIM, "y-" + ("" if i == 0 else " x-") + ("" if i == 4 else " x+"))
        frill(m, a + 0.07, b - 0.07, lambda s, o, z: (s, o, z), (1, 0, 0))
    for i, x in enumerate((XP, XB)):
        s = -1 if i == 0 else 1; f = Facade(KIT, f"porch.end{i}", *(((XP, Y1), (XP, YP)) if i == 0 else ((XB, YP), (XB, Y1)))); p = f.panel(f"porch.end{i}", 0, f.length, 4.5, ATTIC, "woodPost", 0.24, 1, supports=f"porch.post{0 if i == 0 else 5},porch.half{i}"); m = f.mesh(p)
        m.box((0, -0.24, 4.5), (f.length, -0.04, CEIL), TRIM, "y+ z+ x- x+"); m.box((0, -0.04, 4.5), (f.length, 0, ATTIC + 0.12), RAW, "x- x+"); m.box((0, 0, 4.92), (f.length, 0.06, 5.0), TRIM, "y-"); frill(m, 0.2, f.length - 0.2, lambda q, o, z: (q, -0.12 + o, z), (1, 0, 0))


def frill(m, a, b, at, along):
    """A row of spindles under the beam and a sawn bracket at each post."""
    n = max(2, round((b - a) / 0.15)); m.box(at(a, -0.02, 4.16), at(b, 0.02, 4.2), TRIM, "x- x+")
    for i in range(1, n): s = a + (b - a) * i / n; m.tube(at(s, 0, 4.2), at(s, 0, 4.5), 0.016, TRIM, 5, caps=False); m.lathe([(0.012, 0), (0.03, 0.03), (0.012, 0.06)], at(s, 0, 4.32), TRIM, 5)
    for s, k in ((a, 1), (b, -1)):
        arc = [(0.46 * (1 - math.sin(t)), 0.46 * (1 - math.cos(t))) for t in [math.pi / 2 * i / 5 for i in range(6)]]
        for (u0, v0), (u1, v1) in zip(arc, arc[1:]): m.beam(at(s + k * u0, 0, 4.16 - v0), at(s + k * u1, 0, 4.16 - v1), 0.035, 0.05, TRIM, up=(0, 1, 0), caps=False)
        m.tube(at(s + k * 0.13, -0.017, 4.03), at(s + k * 0.13, 0.017, 4.03), 0.055, TRIM, 8)


def balusters(name, a, b, z0, z1, storey, supports, gaps=0.13, build="railing"):
    """A wooden balustrade, level or following steps: turned pickets under a moulded rail."""
    l = math.dist(a, b); yaw = math.atan2(b[1] - a[1], b[0] - a[0]); lo, hi = min(z0, z1), max(z0, z1) + 0.95; c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    p = KIT.panel(name, "rail", "woodDoor", (*c, (lo + hi) / 2), yaw, 0, (l, hi - lo, 0.08), storey, supports=supports, health=120, outline=None if abs(z0 - z1) < 1e-6 else [round(v, 4) for q in ((-l / 2, z0 - (lo + hi) / 2), (l / 2, z1 - (lo + hi) / 2), (l / 2, z1 + 0.95 - (lo + hi) / 2), (-l / 2, z0 + 0.95 - (lo + hi) / 2)) for v in q]); m = p.mesh((*c, 0)); at = lambda s, h: (s, 0, z0 + (z1 - z0) * (s / l + 0.5) + h)
    m.beam(at(-l / 2, 0.92), at(l / 2, 0.92), 0.09, 0.06, TRIM, caps=False); m.beam(at(-l / 2, 0.12), at(l / 2, 0.12), 0.05, 0.05, TRIM, caps=False); n = max(2, round(l / gaps))
    for i in range(n): s = -l / 2 + l * (i + 0.5) / n; m.tube(at(s, 0.14), at(s, 0.34), 0.019, TRIM, 4, caps=False); m.tube(at(s, 0.34), at(s, 0.72), 0.014, TRIM, 4, 0.024, caps=False); m.tube(at(s, 0.72), at(s, 0.9), 0.019, TRIM, 4, caps=False)
    return p


def flight(name, foot, head, wide, n, storey, supports, tread=PORCHFLOOR, riser="paint#d9d5c8@0.5"):
    """Wooden steps on sawn strings, in the open."""
    p = ROOM.stairs(name, foot, head, wide, storey, tread, riser, None, (), n, "woodFloor", supports=supports, stringer=TRIM); key = next(iter(p.meshes)); p.meshes[(key[0], False, key[2])] = p.meshes.pop(key); return p


def steps():
    c, w = STEP; y1, z1 = YP + 9 * 0.29, 0.02; y2 = y1 + 1.4
    flight("front.a", (c, y1, z1), (c, YP, PORCH), w, 10, 1, "porch.1,porch.2")
    ground = min(land(c, y2 + 2.6), land(c, y2 + 2.4)); n = 9; foot = ground - 0.02
    lo = min(land(c - w / 2, y1), land(c - w / 2, y2)) - 0.5; p = KIT.panel("front.rest", "floor", "concrete", (c, (y1 + y2) / 2, (lo + z1) / 2), 0, 0, (w + 0.7, 1.4, z1 - lo), 0); m = p.mesh((c, (y1 + y2) / 2, 0)); m.box((-w / 2 - 0.35, -0.7, lo), (w / 2 + 0.35, 0.7, z1), STONE, "z-"); m.box((-w / 2 - 0.38, -0.7, z1 - 0.07), (w / 2 + 0.38, 0.72, z1 + 0.004), "concrete#b9b1a0@0.5", "z-"); ROOM.floors.append((c - w / 2, y1, c + w / 2, y2, z1, p))
    STREET.steps((c, y2 + 2.65, foot), (c, y2, z1), w, n, "concrete#b5ac9b@0.5", cheeks=STONE)
    for i, s in enumerate((-1, 1)):
        x = c + s * (w / 2 - 0.02); balusters(f"front.rail{i}", (x, y1 + 0.05), (x, YP + 0.05), z1 + 0.08, PORCH + 0.02, 1, "front.a", 0.17)
        q = c + s * (w / 2 + 0.2); p = KIT.panel(f"front.newel{i}", "column", "brick", (q, y1 + 0.2, (lo + 1.15) / 2), 0, 0, (0.4, 1.15 - lo, 0.4), 0); m = p.mesh((q, y1 + 0.2, 0)); m.box((-0.2, -0.2, lo), (0.2, 0.2, 1.05), BRICK, "z- z+"); m.box((-0.25, -0.25, 1.05), (0.25, 0.25, 1.15), "concrete#c4bcab@0.5"); m.lathe([(0.1, 0), (0.17, 0.05), (0.2, 0.3), (0.17, 0.34), (0.12, 0.3)], (0, 0, 1.15), "clayTile#a35c40@0.5", 9)
        for k in range(7): t = 0.9 * k + s; m.face([(0.02, 0, 1.44), (0, 0.02, 1.44), (0.24 * math.cos(t), 0.24 * math.sin(t), 1.5 + 0.02 * (k % 3))], "canvas#7d6a42@0.4", (0, 0, 1)); m.face([(0, 0.02, 1.44), (0.02, 0, 1.44), (0.24 * math.cos(t), 0.24 * math.sin(t), 1.5 + 0.02 * (k % 3))], "canvas#7d6a42@0.4", (0, 0, -1))  # last summer's geraniums


def under():
    """Lattice between the piers, one bay of it swung open at the east end: the way into the cellar."""
    edges = [((POSTS[i], YP - 0.05), (POSTS[i + 1], YP - 0.05)) for i in range(5)] + [((XP + 0.05, Y1), (XP + 0.05, YP - 0.3))]
    for i, (a, b) in enumerate(edges):
        l = math.dist(a, b); lo = min(land(*a), land(*b)) - 0.05; hi = PORCH - 0.24; f = Facade(KIT, f"lattice{i}", a, b); p = f.panel(f"lattice.{i}", 0.2 if i < 5 else 0, l - 0.2 if i < 5 else l, lo, hi, "woodDoor", 0.05, 1, kind="rail", supports=f"porch.{min(i, 4) if i < 5 else 0}"); m = f.mesh(p); a0, b0, h = 0.2 if i < 5 else 0, l - 0.2 if i < 5 else l, hi - lo
        for d in (1, -1):
            k = -h
            while k < b0 - a0:
                s0, s1 = max(k, 0), min(k + h, b0 - a0)
                if s1 - s0 > 0.05: z = (lambda s: lo + (s - k)) if d > 0 else (lambda s: hi - (s - k)); m.face([(a0 + s0, 0.004 * d, z(s0) - 0.024), (a0 + s1, 0.004 * d, z(s1) - 0.024), (a0 + s1, 0.004 * d, z(s1) + 0.024), (a0 + s0, 0.004 * d, z(s0) + 0.024)], LATTICE, (0, 1, 0)); m.face([(a0 + s0, 0.004 * d - 0.001, z(s0) - 0.024), (a0 + s1, 0.004 * d - 0.001, z(s1) - 0.024), (a0 + s1, 0.004 * d - 0.001, z(s1) + 0.024), (a0 + s0, 0.004 * d - 0.001, z(s0) + 0.024)], "paint#6f6b60@0.5", (0, -1, 0))
                k += 0.24
        for z in (lo, hi - 0.09): m.box((a0, -0.02, z), (b0, 0.025, z + 0.09), LATTICE, "x- x+")
    m = STREET.block(9.05, 8.0, 9.12, 9.7, land(9, 8.8) - 0.05, land(9, 8.8) + 1.85, LATTICE, build="woodDoor", kind="rail", name="lattice.loose", turn=-1.42, draw=lambda m, w, d, h: ([m.beam((0, -d / 2 + 0.02 + k * 0.24, -h / 2), (0, min(d / 2, -d / 2 + 0.02 + k * 0.24 + h), -h / 2 + min(h, d - 0.02 - k * 0.24)), 0.048, 0.012, LATTICE, up=(1, 0, 0), caps=False) for k in range(7)], [m.beam((0.012, d / 2 - 0.02 - k * 0.24, -h / 2), (0.012, max(-d / 2, d / 2 - 0.02 - k * 0.24 - h), -h / 2 + min(h, d - 0.02 - k * 0.24)), 0.048, 0.012, LATTICE, up=(1, 0, 0), caps=False) for k in range(7)], [m.box((-0.02, -d / 2, z), (0.03, d / 2, z + 0.08), LATTICE) for z in (-h / 2, h / 2 - 0.08)]))


def rails():
    for i, (a, b) in enumerate(zip(POSTS, POSTS[1:])):
        if i == 2: continue  # the steps
        balusters(f"porch.rail{i}", (a + 0.08, YC), (b - 0.08, YC), PORCH, PORCH, 1, f"porch.{i}")
    x0, x1 = POSTS[2] + 0.07, STEP[0] - STEP[1] / 2
    for i, x in enumerate((XP + 0.14, XB - 0.14)): balusters(f"porch.side{i}", (x, Y1 + 0.16), (x, YC - 0.08), PORCH, PORCH, 1, f"porch.{0 if i == 0 else 4}")


def iron_stair():
    """The second way out of the attic, which the fire marshal asked for when the house became offices. It runs down the west gable."""
    x0, x1, y0, y1 = X0 - 1.3, X0 - 0.02, -1.05, 0.55; grate = "steel#4d5458@0.4"; posts = []
    for i, (x, y) in enumerate(((x0 + 0.06, y0 + 0.06), (x0 + 0.06, y1 - 0.06), (x1 - 0.06, y0 + 0.06), (x1 - 0.06, y1 - 0.06))):
        lo = min(land(x, y) - 0.4, -0.75); p = KIT.panel(f"iron.post{i}", "column", "steelColumn", (x, y, (lo + ATTIC - 0.12) / 2), 0, 0, (0.1, ATTIC - 0.12 - lo, 0.1), 0); p.mesh((x, y, 0)).box((-0.05, -0.05, lo), (0.05, 0.05, ATTIC - 0.12), "paint#3c4347@0.35", "z- z+"); posts.append(p.name)
    p = KIT.slab("iron.landing", x0, y0, x1, y1, ATTIC, 0.12, "steelDeck", 2, grate, grate, edge="paint#3c4347@0.35", inside=False, supports=",".join(posts)); ROOM.floors.append((x0, y0, x1, y1, ATTIC, p)); m = p.box_mesh()
    for k in range(1, 13): x = x0 + (x1 - x0) * k / 13; m.box((x - 0.008, y0, ATTIC), (x + 0.008, y1, ATTIC + 0.012), "paint#23282b@0.3", "z- y- y+")
    c = X0 - 0.68; run = 5.1; foot = land(c, y0 - run, False) + 0.0; n = 22
    q = flight_iron("iron.stair", (c, y0 - run, foot), (c, y0, ATTIC), 1.16, n); pad = KIT.panel("iron.pad", "floor", "concrete", (c, y0 - run - 0.45, (foot - 0.8) / 2), 0, 0, (1.5, 1.3, foot + 0.8), 0); pad.mesh((c, y0 - run - 0.45, foot)).box((-0.75, -0.65, -0.4), (0.75, 0.65, 0.01), "concrete#aea594@0.5", "z-")
    guard("iron.rail0", (x0 + 0.04, y0 + 0.05), (x0 + 0.04, y1), ATTIC); guard("iron.rail1", (x0, y1 - 0.04), (x1, y1 - 0.04), ATTIC)


def guard(name, a, b, z, supports=None):
    p = ROOM.rail(name, a, b, z, 2, 1.05, IRONWORK, supports=supports or "iron.landing"); key = next(iter(p.meshes)); p.meshes[(key[0], False, key[2])] = p.meshes.pop(key); return p


def flight_iron(name, foot, head, wide, n):
    p = ROOM.stairs(name, foot, head, wide, 1, "steel#4d5458@0.4", "steel#3f4649@0.4", "steel#3f4649@0.4", (1, -1), n, "steelDeck", rail=IRONWORK, stringer="paint#3c4347@0.35", supports="iron.landing"); key = next(iter(p.meshes)); p.meshes[(key[0], False, key[2])] = p.meshes.pop(key); return p


def side_deck():
    """The kitchen's deck of grey boards, three steps to the drive."""
    x0, x1, y0, y1 = X1 + 0.02, X1 + 1.75, Y0 + 0.35, YB - 0.05; z = G - 0.12
    p = KIT.slab("deck", x0, y0, x1, y1, z, 0.16, "woodFloor", 1, "planks#8d8a80@0.5", "lumber#6e573e@0.6", edge="lumber#847d6e@0.5", inside=False, supports="deck.post0,deck.post1,base.eb.0"); m = p.box_mesh(); ROOM.floors.append((x0, y0, x1, y1, z, p))
    for k in range(1, 22): y = y0 + (y1 - y0) * k / 22; m.face([(x0, y - 0.005, z + 0.002), (x1, y - 0.005, z + 0.002), (x1, y + 0.005, z + 0.002), (x0, y + 0.005, z + 0.002)], "paint#37342e@0.5", (0, 0, 1))
    for i, y in enumerate((y0 + 0.1, y1 - 0.1)): q = KIT.panel(f"deck.post{i}", "column", "woodPost", (x1 - 0.1, y, (-0.75 + z - 0.16) / 2), 0, 0, (0.12, z - 0.16 + 0.75, 0.12), 0); q.mesh((x1 - 0.1, y, 0)).box((-0.06, -0.06, -0.75), (0.06, 0.06, z - 0.16), "lumber#847d6e@0.5", "z- z+")
    c = (x0 + x1) / 2; g = land(c, y0 - 0.9, False); n = max(3, round((z - g) / 0.17)); flight("deck.steps", (c, y0 - 0.29 * (n - 1), g), (c, y0, z), 1.3, n, 1, "deck", "planks#8d8a80@0.5", "lumber#847d6e@0.5")
    balusters("deck.rail0", (x1 - 0.06, y0), (x1 - 0.06, y1), z, z, 1, "deck", 0.15); balusters("deck.rail1", (x1, y1 - 0.06), (x0 + 0.72, y1 - 0.06), z, z, 1, "deck", 0.15)
    x = 2.35; g = min(land(x, Y0 - 0.75, False), land(x, Y0 - 0.95, False))  # the back step: one long block of limestone and a half one
    for i, (top, out) in enumerate(((G - 0.17, 0.42), (G - 0.34, 0.8))):
        q = KIT.panel(f"back.step{i}", "floor", "limestone", (x, Y0 - out / 2, (top - 0.9) / 2), 0, 0, (1.9 + 0.3 * i, out, top + 0.9), 0); q.mesh((x, Y0 - out / 2, 0)).box((-0.95 - 0.15 * i, -out / 2, -0.4), (0.95 + 0.15 * i, out / 2, top), "ashlar#b9ab90@0.5", "z-")
    f = Facade(KIT, "hoodb", (X1, Y0), (X0, Y0)); host = next(p for p in KIT.panels if p.name.startswith("b.") and p.props.get("opening") and abs(p.center[0] - x) < 0.5 and p.kind == "wall"); m = f.mesh(host); s = X1 - x  # a little tin hood on two brackets
    for d in (-0.78, 0.78): m.beam((s + d, 0.02, G + 2.2), (s + d, 0.62, G + 2.52), 0.05, 0.06, TRIM); m.beam((s + d, 0.02, G + 2.55), (s + d, 0.7, G + 2.55), 0.05, 0.05, TRIM)
    m.face([(s - 0.95, 0, G + 2.86), (s + 0.95, 0, G + 2.86), (s + 0.95, 0.85, G + 2.56), (s - 0.95, 0.85, G + 2.56)], ROOFING, (0, 0.3, 1)); m.face([(s - 0.95, 0, G + 2.84), (s + 0.95, 0, G + 2.84), (s + 0.95, 0.85, G + 2.54), (s - 0.95, 0.85, G + 2.54)], BEAD, (0, -0.3, -1)); m.box((s - 0.95, 0.83, G + 2.5), (s + 0.95, 0.86, G + 2.57), TRIM)


def life():
    """What stands on the porch: a swing, two rockers, the office's sign."""
    z = PORCH
    p, m = solid(KIT, "swing", (6.75, 7.75), z + 0.35, (1.55, 0.55, 0.6), storey=1, inside=False, supports="porch.4", build="woodDoor")
    for k in range(5): m.box((-0.75, -0.22 + 0.09 * k, 0.08), (0.75, -0.15 + 0.09 * k, 0.1), "planks#7c8f86@0.4")
    for k in range(4): m.beam((-0.75, 0.24 + 0.03 * k, 0.2 + 0.11 * k), (0.75, 0.24 + 0.03 * k, 0.2 + 0.11 * k), 0.02, 0.08, "planks#7c8f86@0.4")
    for s in (-0.72, 0.72): m.box((s - 0.025, -0.25, 0.3), (s + 0.025, 0.27, 0.34), "planks#7c8f86@0.4"); m.box((s - 0.025, -0.24, 0.08), (s + 0.025, -0.19, 0.3), "planks#7c8f86@0.4"); m.tube((s, -0.2, 0.34), (s * 1.02, 0.0, CEIL - z - 0.36), 0.008, IRON, 4, caps=False); m.tube((s, 0.25, 0.34), (s * 1.02, 0.0, CEIL - z - 0.36), 0.008, IRON, 4, caps=False)
    for i, (x, y, t) in enumerate(((-2.05, 7.95, 0.25), (4.3, 7.1, 0.15))): rocker(f"rocker{i}", x, y, z, t)
    m = next(q for q in KIT.panels if q.name == "porch.0").box_mesh(); m.lathe([(0.2, 0.44), (0.24, 0.46), (0.0, 0.47)], (-1.1, 8.0, z), "paint#6e7f74@0.4", 10); m.tube((-1.1, 8.0, z), (-1.1, 8.0, z + 0.45), 0.025, "paint#6e7f74@0.4", 6); m.lathe([(0.04, 0), (0.045, 0.1), (0.0, 0.02)], (-1.04, 8.05, z + 0.47), "paint#e4dfd2@0.1", 7)
    m.box((-2.75, 6.55, z), (-2.35, 6.9, z + 0.02), "canvas#8a7a5c@0.5", "z-")
    wall = next(q for q in KIT.panels if q.name.startswith("p.") and q.kind == "wall" and q.props.get("opening") and abs(q.center[0] - 1.72) < 0.35); f = Facade(KIT, "x", (XP, Y1), (XB, Y1)); m = f.mesh(wall); s = 1.72 - XP
    m.text("1907", (s, 0.04, G + 2.36), 0.13, "steel#8a7242@0.2", 0.012, right=(-1, 0, 0), fit=0.9)
    m = next(q for q in KIT.panels if q.name == "porch.1").box_mesh(); m.box((1.15, 6.75, z), (2.3, 7.3, z + 0.015), "canvas#6b5438@0.6", "z-")
    for x, hook in ((-1.9, 0), (4.3, 1), (7.4, 0)):  # hanging baskets and the lamps between them
        host = next(q for q in KIT.panels if q.name.startswith("attic.") and abs(q.center[0] - x) < q.props["size"][0] / 2 + 0.01 and q.center[1] > Y1); g = host.mesh((0, 0, 0)); g.tube((x, 8.2, CEIL - 0.5), (x, 8.2, CEIL - 0.01), 0.006, IRON, 4, caps=False); g.lathe([(0.02, -0.2), (0.15, -0.12), (0.17, 0.0), (0.02, 0.0)], (x, 8.2, CEIL - 0.5), "canvas#6b5a3e@0.5", 8)
        for k in range(12): t = 2.4 * k; e = 0.28 + 0.05 * (k % 4); a, b = (x, 8.2, CEIL - 0.5), (x + e * math.cos(t), 8.2 + e * math.sin(t), CEIL - 0.62 - 0.05 * (k % 3)); [g.face([a, (b[0] - 0.03 * math.sin(t) * o, b[1] + 0.03 * math.cos(t) * o, b[2]), (b[0] + 0.03 * math.sin(t) * o, b[1] - 0.03 * math.cos(t) * o, b[2])], "canvas#7f7a48@0.4", (0, 0, o)) for o in (1, -1)]
    for x in (-0.6, 2.75, 6.0):
        host = next(q for q in KIT.panels if q.name.startswith("attic.") and abs(q.center[0] - x) < q.props["size"][0] / 2 + 0.01 and q.center[1] > Y1); g = host.mesh((0, 0, 0)); g.tube((x, 7.6, CEIL - 0.12), (x, 7.6, CEIL - 0.01), 0.07, IRON, 8); g.lathe([(0.05, -0.34), (0.13, -0.28), (0.15, -0.16), (0.08, -0.02)], (x, 7.6, CEIL - 0.1), "paint#fff0cf@0!0.6", 8)
        KIT.light((x, 7.6, CEIL - 0.45), "#ffd6a0", 380, 8, "porch")


def rocker(name, x, y, z, turn):
    p, m = solid(KIT, name, (x, y), z, (0.62, 0.75, 1.05), storey=1, turn=turn, inside=False, supports="porch.0"); c = "paint#e2ddcf@0.4"
    for s in (-0.27, 0.27):
        for (a, b), (d, e) in zip([(-0.42, 0.08), (-0.2, 0.02), (0.1, 0.02), (0.36, 0.1)], [(-0.2, 0.02), (0.1, 0.02), (0.36, 0.1)]): m.beam((s, a, b), (s, d, e), 0.035, 0.05, c, caps=False)
        m.beam((s, -0.24, 0.03), (s, -0.24, 0.62), 0.035, 0.035, c, up=(1, 0, 0), caps=False); m.beam((s, 0.2, 0.03), (s, 0.38, 1.08), 0.035, 0.045, c, up=(1, 0, 0), caps=False); m.box((s - 0.04, -0.3, 0.62), (s + 0.04, 0.26, 0.65), c)
    for k in range(5): m.box((-0.25, -0.26 + 0.1 * k, 0.4), (0.25, -0.18 + 0.1 * k, 0.42), c)
    for k in range(4): u = -0.18 + 0.12 * k; m.beam((u, 0.24, 0.45), (u, 0.365, 1.02), 0.07, 0.015, c, up=(0, 1, 0), caps=False)
    m.beam((-0.27, 0.375, 1.04), (0.27, 0.375, 1.04), 0.03, 0.12, c)


def everything(): deck(); rails(); steps(); under(); iron_stair(); side_deck(); life()
