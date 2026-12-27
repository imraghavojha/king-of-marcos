# The machine hall of Ingram as it is used: real machines, worn floor, a ceiling full of services, and the army's forge in the middle.
# Runs inside model.py at the end of dress.py. It adds no panel and changes none: the machines are drawn on the bodies that stand there already.
sys.path.insert(0, str(HERE / "shop"))
from shop import PLACES, noise, poster, quad, stamp, wear  # noqa: E402
from heraldry import banner as cloth  # noqa: E402

rm = random.Random(1402)
BY = {p.name: p for p in kit.panels}
HALL = (6.09, 9.28, 40.51, 23.6)  # inside faces of the four walls
FLOOR, TAN, HWALL, CEILING, CONC = (
    "granite#9b9482@0.35",
    "paint#93815f@0.35",
    "paint#cfc7b4@0.35",
    "paint#2b2927@0.3",
    "concrete#aaa69a@0.45",
)
FORGE = (24.6, 16.9)
JOINTS = [8.7 + 4.9 * i for i in range(7)]


def gear(name, what, turn=0.0, clear=True, lift=0.0, **more):
    """Draws a model on the body of a panel, foot on the floor."""
    p = BY[name]
    if clear:
        p.meshes.clear()
    stamp(p.mesh(None, True), what, (0, 0, -p.props["size"][1] / 2 + lift), turn, **more)
    return p


# ---- Floor, walls and ceiling: joints, damp corners, the lanes people walk, soot.
machines = [p for p in kit.panels if p.name.startswith("ms.") and p.kind == "parapet"]


def inside(x, y, e=0.05):
    return HALL[0] - e < x < HALL[2] + e and HALL[1] - e < y < HALL[3] + 0.25


def to_wall(x, y):
    return min(x - HALL[0], HALL[2] - x, y - HALL[1], HALL[3] - y)


def floor_shade(x, y):
    if not inside(x, y):
        return (1.0, -1.0, 1.0)
    lane = math.exp(-(((y - 14.9 + 1.6 * noise(x * 0.12, 3)) / 2.0) ** 2))
    mud = max(math.exp(-((math.hypot(x - u, (y - 23.6) * 0.45) / 2.3) ** 2)) for u in (12.14, 29.94))
    g = (
        0.80
        + 0.26 * noise(x * 0.45, y * 0.45, 1)
        + 0.10 * noise(x * 1.7, y * 1.7, 2)
        + 0.05 * lane
        - 0.32 * mud * (0.5 + 0.5 * noise(x * 1.3, y * 1.3, 4))
    )
    d = max(0, to_wall(x, y))
    return (
        0.55 + 0.45 * min(1, d / 0.8),
        min(1, 0.3 + 0.5 * mud + 0.3 * noise(x * 0.8, y * 0.8, 5)),
        g * (0.72 + 0.28 * min(1, d / 0.6)),
    )


def hall_look(p, n, mat):
    x, y, z = p
    if abs(n[2]) > 0.9:
        if not inside(x, y):
            return None
        if n[2] > 0 and z < 0.3 and mat.startswith("granite"):
            return (*floor_shade(x, y), FLOOR)
        if n[2] < 0 and mat.startswith("paint#33312e"):
            return (0.5 + 0.4 * min(1, max(0, to_wall(x, y))), 0.3, 0.7 + 0.5 * noise(x * 0.7, y * 0.7, 7), CEILING)
        return None
    if not (inside(x, y, 0.3) and 0 < z < 5) or not (mat.startswith("paint#ddd6c6") or mat.startswith("concrete#b7b3a8")):
        return None
    column = mat.startswith("concrete")
    if not column and (n[0] * ((HALL[0] + HALL[2]) / 2 - x) + n[1] * (16.4 - y)) < 0 and not 33 < x < 40.4:
        return None  # the other side belongs to the corridor, the lobby or the street
    a, foot, top = (x + y), max(0, 1 - (z - 0.1) / 0.55), max(0, 1 - (4.9 - z) / 0.7)
    hand = math.exp(-(((z - 1.15) / 0.4) ** 2)) * noise(a * 0.9, 2, 11)
    warm = math.exp(-((math.hypot(x - FORGE[0], y - FORGE[1]) / 6.5) ** 2))
    g = (
        (0.86 + 0.2 * noise(a * 0.5, z * 0.35, 12) + 0.08 * noise(a * 2.3, z * 1.9, 13))
        * (1 - 0.33 * foot * (0.6 + 0.6 * noise(a * 1.4, 0, 14)))
        * (1 - 0.16 * hand)
        * (1 - 0.35 * warm * min(1, z / 4))
    )
    return (
        1 - 0.45 * foot**2 - 0.4 * top**1.5,
        min(1, 0.3 + 0.5 * foot + 0.35 * hand),
        g,
        CONC if column else TAN if abs(y - 9.2) < 0.2 or abs(y - 16.6) < 0.2 else HWALL,
    )


for p in kit.panels:
    x, y, z = p.center
    w = max(p.props["size"]) / 2 + 0.1
    if p.props.get("set") or x + w < HALL[0] or x - w > HALL[2] + 0.2 or y + w < HALL[1] or y - w > HALL[3] + 0.3:
        continue
    if p.kind == "floor" and (-0.6 < z < 0.2 or 4.8 < z < 5.3):
        wear(p, 0.95, hall_look)
    elif p.name.startswith(("ms.", "ef0.0.", "e6.0.", "c0e.", "col0.")) and p.kind in ("partition", "wall", "column") and z < 3:
        wear(p, 0.95 if p.kind != "column" else 0.6, hall_look)


def spot(m, x, y, rx, ry, dark, z=Z, turn=0.0, mat=FLOOR, look=floor_shade, up=1, core=0.35, seed=0):
    """A stain without an edge: the floor again, two millimetres up, darker to the middle. Its outline is not round."""
    n = 14
    f = lambda i: 0.72 + 0.5 * noise(math.cos(2 * math.pi * i / n) * 1.6 + x * 3, math.sin(2 * math.pi * i / n) * 1.6 + y * 3, seed)

    def at(i, r):
        a = 2 * math.pi * (i % n) / n
        u, v = math.cos(a) * rx * f(i % n) * r, math.sin(a) * ry * f(i % n) * r
        return (
            round(x + u * math.cos(turn) - v * math.sin(turn), 4),
            round(y + u * math.sin(turn) + v * math.cos(turn), 4),
            z + 0.002 * up,
        )

    def tone(p, k):
        s = look(p[0], p[1])
        return (s[0], s[1], s[2] * (1 - (1 - dark) * k))

    for i in range(n):
        for (r0, k0), (r1, k1) in zip(((0.0, 1.0), (core, 1.0), (0.7, 0.45)), ((core, 1.0), (0.7, 0.45), (1.0, 0.0))):
            pts = [at(i, r1), at(i + 1, r1), at(i + 1, r0), at(i, r0)] if r0 else [at(i, r1), at(i + 1, r1), at(0, 0)]
            quad(m, pts, mat, (0, 0, up), [tone(q, k) for q, k in zip(pts, (k1, k1, k0, k0))])


def grounded(p, dark=0.34, out=0.25, surface=None, look=floor_shade):
    """The dark a heavy thing has round its foot."""
    # A single fan with a filled centre. Keep it in the owning panel so it disappears
    # with the machine. UVs stay aligned to the slab even on a rotated panel.
    x, y, _ = p.center
    surface = surface or (FLOOR if inside(x, y) else POLISHED)
    w, _, d = p.props["size"]
    c, s = math.cos(p.yaw), math.sin(p.yaw)
    m = p.mesh((x, y, Z), True, "contact")
    W, D = w / 2 - 0.065, d / 2 - 0.065

    def ring(e):
        return [(u * (W + e), v * (D + e), 0.003) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

    inner, outer = ring(0), ring(out)

    def face(points, weights):
        pos = m._part(surface)[0]
        start, shades = len(pos), []
        for (u, v, _), weight in zip(points, weights):
            a, b = x + u * c - v * s, y + u * s + v * c
            sky, grit, gain = look(a, b)
            shades.append((sky * (1 - 0.56 * weight), grit, gain * (1 - weight * (1 - dark))))
            m.spots.setdefault(surface, {})[start + len(shades) - 1] = (a, b)
        quad(m, points, surface, (0, 0, 1), shades)

    for i in range(4):
        j = (i + 1) % 4
        face([outer[i], outer[j], inner[j], inner[i]], (0, 0, 1, 1))
    face(inner, (1, 1, 1, 1))


ground = lambda x, y: b.on(x, y, Z)
for x, y, rx, ry, k in (
    (14.9, 12.3, 0.8, 0.45, 0.5),
    (18.2, 12.4, 0.5, 0.35, 0.42),
    (23.1, 12.2, 0.9, 0.4, 0.5),
    (27.3, 12.6, 0.6, 0.45, 0.45),
    (27.4, 17.1, 0.9, 0.35, 0.45),
    (28.6, 19.3, 0.7, 0.3, 0.4),
    (30.7, 17.4, 0.45, 0.5, 0.5),
    (21.0, 17.4, 1.1, 0.4, 0.6),
    (13.2, 16.2, 0.5, 0.7, 0.62),
    (17.0, 13.2, 0.35, 0.3, 0.5),
    (34.8, 12.0, 0.5, 0.4, 0.6),
    (31.9, 12.2, 0.4, 0.3, 0.5),
    (8.6, 18.6, 0.6, 0.45, 0.65),
    (12.1, 21.9, 0.8, 0.6, 0.55),
    (29.9, 22.2, 1.1, 0.8, 0.5),
    (19.3, 16.0, 0.4, 0.3, 0.55),
):
    spot(ground(x, y), x, y, rx, ry, k, turn=x, seed=int(x))
for y in (13.7, 16.55, 19.7):  # saw cuts, dark with old polish, with a chip here and there
    for i in range(24):
        x0 = HALL[0] + i * 1.434
        x1 = x0 + 1.434
        ground((x0 + x1) / 2, y).box(
            (x0, y - 0.004 - 0.003 * noise(x0 * 3, y), Z + 0.0025),
            (x1, y + 0.004, Z + 0.004),
            "granite#35322b@0.4",
            "z- x- x+ y- y+",
        )
for x in JOINTS:
    for i in range(8):
        y0 = HALL[1] + i * 1.79
        ground(x, y0 + 0.9).box(
            (x - 0.004, y0, Z + 0.0025), (x + 0.004, y0 + 1.79, Z + 0.004), "granite#35322b@0.4", "z- x- x+ y- y+"
        )
for y in (12.45, 17.35):  # the yellow line of the safe way, walked thin
    x = 8.0
    while x < 32.6:
        w = 0.42
        k = noise(x * 0.8, y, 31)
        mid = (x + w / 2, y)
        if k > 0.2 and not any(
            abs(mid[0] - p.center[0]) < p.props["size"][0] / 2 + w / 2 and abs(y - p.center[1]) < p.props["size"][2] / 2 + 0.04
            for p in machines
        ):
            a, c = 0.04 * min(1, 0.5 + k), 0.55 + 0.5 * k
            pts = [
                (x, y - a, Z + 0.005),
                (x + w - 0.004 - 0.1 * (k < 0.35), y - a, Z + 0.005),
                (x + w - 0.004 - 0.05 * (k < 0.35), y + a, Z + 0.005),
                (x, y + a, Z + 0.005),
            ]
            quad(
                ground(*mid),
                pts,
                "paint#c39f2c@0.6",
                (0, 0, 1),
                [(1, 0.7, c * (0.8 + 0.3 * noise(q[0] * 5, q[1] * 9, 33))) for q in pts],
            )
        x += w

# ---- Machines on their bodies. One model each, turned, mirrored and painted differently.
WHITE, CHAR, GREEN = "paint#c9cac5@0.35", "paint#34383b@0.35", "paint#5b7067@0.4"
gear("ms.cnc.15.11", "cnc")
gear("ms.cnc.19.11", "cnc", swap={WHITE: "paint#bfc4c4@0.45", CHAR: "paint#2c3a4a@0.4"}, gain=0.96)
gear("ms.cnc.23.11", "cnc", dirt=0.15, gain=0.92)
gear("ms.cnc.27.11", "cnc", swap={WHITE: "paint#cdc8b8@0.5"}, dirt=0.1)
gear("ms.small-cnc.10.22", "small_cnc", math.pi)
gear("ms.small-cnc.13.22", "small_cnc", math.pi, dirt=0.15, gain=0.93)
gear("ms.router.22.19", "router")
gear("ms.laser.16.19", "laser")
gear("ms.laser.14.19", "laser", mirror=True, gain=0.94)
gear("ms.lathe.28.18", "lathe")
gear("ms.lathe.28.20", "lathe", swap={GREEN: "paint#6d7274@0.45"}, dirt=0.1)
gear("ms.mill.31.18", "mill")
gear("ms.mill.31.21", "mill", swap={GREEN: "paint#7a8078@0.45"}, dirt=0.12)
gear("ms.drill.33.11", "drill")
gear("ms.drill.32.11", "bandsaw", math.pi)  # controls face the aisle
gear("ms.saw.25.21", "saw")
gear("ms.tank.40.11", "tank")
for i, n in enumerate(("7.15", "7.16", "7.17", "7.20", "7.21", "7.22")):
    gear(f"ms.printer.{n}", f"printer{(0, 1, 0, 2, 0, 1)[i]}", math.pi, mirror=i in (2, 5), gain=(1, 0.95, 1.05, 1, 0.92, 1)[i])
gear("ms.rack.36.23", "rack0", math.pi)
gear("ms.rack.38.23", "rack1", math.pi)
for i in range(4):
    gear(
        f"ms.bench{i}",
        "bench",
        0 if i % 2 else math.pi,
        swap={} if i < 2 else {"planks#b58d5c@0.35": "planks#a27a4c@0.45"},
        gain=(1, 0.94, 0.97, 0.9)[i],
    )
    gear(f"ms.bench{i}", f"things{i}", clear=False, lift=0.92)


# gear() replaces a panel's old meshes. Attach floor contact only after the
# replacement, in the same panel, so it also goes away when the machine breaks.
for p in machines:
    grounded(p, dark=0.62 if "bench" in p.name else 0.36, out=0.145 if "printer" in p.name else 0.25)


# ---- What hangs from the ceiling. Nothing comes lower than two metres where people walk.
def over(x, y):
    return b.above(x, y, Z)


for i in range(7):  # lines of light on wires; a few tubes are dead
    x = 9.4 + i * 3.7
    for j in range(11):
        y = 10.6 + j * 1.2
        m = over(x, y)
        stamp(m, "light1" if rm.random() < 0.13 else "light0", (x, y, CZ - 0.98), math.pi / 2)
        m.beam((x, y, CZ - 0.88), (x, y, CZ), 0.006, 0.006, STEEL, up=(1, 0, 0), caps=False)
for y in (18.0, 19.2, 20.4, 21.6):
    stamp(over(37.0, y), "light0", (37.0, y, CZ - 0.98), math.pi / 2)
    over(37.0, y).beam((37.0, y, CZ - 0.88), (37.0, y, CZ), 0.006, 0.006, STEEL, up=(1, 0, 0), caps=False)
for k, x in enumerate((11.25, 18.75, 26.3)):  # white service beams across the hall
    for j in range(5):
        stamp(over(x, 11.9 + j * 2.5), "tray", (x, 11.9 + j * 2.5, CZ - 0.78), math.pi / 2, mirror=(j + k) % 2 == 1, gain=0.96)
for x in range(8, 40, 4):  # black joists and a black duct, seen only against the light
    for y0, y1 in ((9.3, 13.0), (13.0, 16.6), (16.6, 20.2), (20.2, 23.6)):
        over(x, (y0 + y1) / 2).box((x - 0.05, y0, CZ - 0.26), (x + 0.05, y1, CZ), "paint#242321@0.4", "z+ y- y+")
        over(x, (y0 + y1) / 2).box((x - 0.11, y0, CZ - 0.28), (x + 0.11, y1, CZ - 0.26), "paint#2e2c2a@0.4", "y- y+")
for x in range(7, 39, 2):
    m = over(x + 1, 15.0)
    m.box((x + 0.01, 14.65, CZ - 0.52), (x + 1.99, 15.35, CZ - 0.27), "steel#2c2b2a@0.5", "x- x+")
    m.box((x - 0.02, 14.62, CZ - 0.55), (x + 0.02, 15.38, CZ - 0.24), "steel#383633@0.5")
    if x % 4 == 1:
        m.box((x + 0.7, 14.8, CZ - 0.535), (x + 1.3, 15.2, CZ - 0.52), "paint#8f8d86@0.4")
        [
            m.box((x + 0.74, 14.84 + q * 0.065, CZ - 0.538), (x + 1.26, 14.865 + q * 0.065, CZ - 0.534), "paint#1b1a19@0.3", "z+")
            for q in range(6)
        ]
EXH = "steel#a9acae@0.3"
for y, r, mat, sides in (
    (12.75, 0.15, EXH, 14),
    (19.45, 0.12, EXH, 14),
    (16.2, 0.05, "paint#9c2a24@0.35", 9),
    (16.42, 0.035, "paint#38618a@0.35", 8),
    (13.6, 0.016, STEEL, 6),
    (13.66, 0.016, STEEL, 6),
    (13.72, 0.016, STEEL, 6),
    (21.9, 0.02, STEEL, 6),
    (22.0, 0.02, STEEL, 6),
):  # pipes, clear of the columns
    z = CZ - 0.36 - (0.12 if r > 0.1 else 0)
    for x in range(6, 41, 2):
        a, c = max(x, 6.1), min(x + 2, 40.4)
        m = over((a + c) / 2, y)
        m.tube((a, y, z), (c, y, z), r, mat, sides, caps=False)
        if x % 4 == 0 and x < 40:
            (
                stamp(m, "clamp", (x + 0.6, y, z), size=r / 0.17)
                if r > 0.03
                else m.box((x + 0.58, y - 0.03, z - 0.02), (x + 0.61, y + 0.03, z + 0.02), STEEL)
            )
            m.beam(
                (x + 0.6, y, z + r * 1.9), (x + 0.6, y, CZ), 0.012, 0.012, STEEL, up=(1, 0, 0), caps=False
            ) if r > 0.03 else m.beam((x + 0.595, y, z + 0.02), (x + 0.595, y, CZ), 0.007, 0.007, STEEL, up=(1, 0, 0), caps=False)
        if r > 0.1 and x % 6 == 0:
            m.tube((x + 0.02, y, z), (x + 0.05, y, z), r + 0.022, EXH, sides)
            poster(m, "exhaust", (x + 1.4, y - r, z), 0.62, (1, 0, 0), out=0.003)
        if r == 0.05 and x % 4 == 2:
            stamp(m, "sprinkler", (x + 1.4, y, z), 0.0)
        if r == 0.035 and x % 8 == 2:
            poster(m, "air", (x + 1.0, y - r, z), 0.34, (1, 0, 0), out=0.003)
for x, y, t in ((12.6, 13.3, 0), (20.0, 13.3, math.pi), (28.4, 13.3, 0), (16.6, 19.3, 0), (24.4, 19.3, math.pi), (29.8, 21.4, 0)):
    m = over(x, y)
    m.tube((x, y, CZ - 0.66), (x, y, CZ), 0.042, "steel#9ea1a3@0.25", 12, caps=False)
    stamp(m, "arm", (x, y, CZ - 0.66), t + 0.12 * (x % 3 - 1))
for x, y in ((11.25, 14.2), (18.75, 16.0), (26.3, 13.9), (18.75, 22.0), (26.3, 18.9)):
    stamp(over(x, y), "hose", (x, y, CZ - 0.78), x)
# The hoist on its beam, over the lathes.
for a, c in ((26.9, 29.4), (29.4, 31.9)):
    m = over((a + c) / 2, 18.95)
    m.box((a, 18.88, CZ - 0.46), (c, 19.02, CZ - 0.448), "paint#c79a22@0.4")
    m.box((a, 18.944, CZ - 0.448), (c, 18.956, CZ - 0.3), "paint#c79a22@0.4", "z- z+")
    m.box((a, 18.88, CZ - 0.3), (c, 19.02, CZ - 0.288), "paint#c79a22@0.4")
for x in (27.2, 29.4, 31.6):
    m = over(x, 18.95)
    m.box((x - 0.04, 18.87, CZ - 0.29), (x + 0.04, 19.03, CZ - 0.27), STEEL)
    [m.beam((x, 18.95 + s, CZ - 0.28), (x, 18.95 + s, CZ), 0.02, 0.02, STEEL, up=(1, 0, 0), caps=False) for s in (-0.06, 0.06)]
stamp(over(29.0, 18.95), "hoist", (29.0, 18.95, CZ - 0.45), 0.0)


# ---- On walls and columns.
def face_of(name, side):
    """Mesh of a panel in the building's axes turned to one of its sides, and how to put things on it: at(along, out, z)."""
    p = BY[name]
    w = {"y": p.props["size"][2] / 2, "x": p.props["size"][0] / 2}[side[0]]
    s = 1 if side[1] == "+" else -1
    a = p.yaw + {"y+": math.pi, "y-": 0, "x+": math.pi / 2, "x-": -math.pi / 2}[side]
    o = (p.center[0] + math.sin(a) * w, p.center[1] - math.cos(a) * w)
    return p.mesh((0, 0, 0), True) if abs(p.yaw) < 1e-6 else p.mesh((*o, 0), True), a, o, p


def fix(name, side, what, along, z, size=1.0, **more):
    m, a, o, p = face_of(name, side)
    at = (o[0] + math.cos(a) * along, o[1] + math.sin(a) * along)
    if abs(p.yaw) > 1e-6:
        d = (at[0] - o[0], at[1] - o[1])
        c, s = math.cos(-p.yaw), math.sin(-p.yaw)
        at = (d[0] * c - d[1] * s, d[0] * s + d[1] * c)
        a -= p.yaw
    if what in PLACES:
        poster(m, what, (*at, z), size, (math.cos(a), math.sin(a), 0), **more)
    else:
        stamp(m, what, (*at, z), a, size=size, **more)


C = {(x, y): f"col0.{x:.0f}.{y:.0f}.e" for x in (10.5, 18.0, 25.5) for y in (12.0, 20.6)}
for (x, y), side in (((10.5, 12.0), "y+"), ((25.5, 12.0), "y+"), ((18.0, 20.6), "y-")):
    fix(C[x, y], side, "reel", 0.0, 3.55)
for (x, y), side, along in (
    ((10.5, 12.0), "x+", 0.1),
    ((18.0, 12.0), "x-", -0.1),
    ((25.5, 12.0), "x-", 0.1),
    ((10.5, 20.6), "x+", 0.0),
    ((18.0, 20.6), "x+", 0.1),
    ((25.5, 20.6), "y-", 0.17),
):
    fix(C[x, y], side, "socket", along, 1.15)
fix(C[18.0, 12.0], "y+", "extinguisher", 0.0, 2.2, 0.17)
fix(C[25.5, 20.6], "y-", "nofire", -0.04, 1.75, 0.34)
fix(C[25.5, 12.0], "y+", "eyes", -0.03, 1.8, 0.3)
fix(C[10.5, 20.6], "y-", "caution", 0.0, 1.8, 0.4)
fix(C[18.0, 20.6], "y-", "warn", 0.02, 1.7, 0.3)
fix(C[10.5, 12.0], "y+", "sheet", 0.03, 1.6, 0.21)
for n in C.values():  # marks of the shuttering, a band of tape where carts turn
    p = BY[n]
    m = p.mesh((0, 0, 0), True)
    for side in ("y+", "y-", "x+", "x-"):
        _, a, o, _ = face_of(n, side)
        r_, f_ = (math.cos(a), math.sin(a)), (math.sin(a), -math.cos(a))
        pt = lambda u, z, d=0.0015: (o[0] + r_[0] * u + f_[0] * d, o[1] + r_[1] * u + f_[1] * d, z)
        for z in (0.75, 1.95, 3.15, 4.35):
            [
                m.face(
                    [pt(u + 0.013 * math.cos(q * math.pi / 3), z + 0.013 * math.sin(q * math.pi / 3)) for q in range(6)],
                    "concrete#4a4740@0.6",
                    (*f_, 0),
                )
                for u in (-0.15, 0.15)
            ]
        for z in (1.32, 2.55, 3.78):
            m.face([pt(-0.25, z), pt(0.25, z), pt(0.25, z + 0.006), pt(-0.25, z + 0.006)], "concrete#7f7b70@0.6", (*f_, 0))
        poster(m, "hazard", pt(0, 0.42, 0), 0.5, (*r_, 0), h=0.09, gain=0.8)
# Lobby end: opening with its lit sign, clock, whiteboard, notices, cork, and the king's colours nailed over them.
W1, W2, W3, W0, W5 = "ms.w.1", "ms.w.2", "ms.w.3", "ms.w.0", "ms.w.5"


def onwall(name, y, z, what, size=1.0, **more):
    fix(name, "y-", what, y - BY[name].center[1], z, size, **more)


onwall(W1, 13.2, 2.78, "exit", 0.42)
onwall(W1, 13.2, 3.55, "clock", 0.42)
onwall(W0, 10.6, 1.75, "cork", 1.6)
onwall(W0, 11.65, 1.7, "rules", 0.42)
onwall(W2, 14.95, 1.95, "rules", 0.5)
onwall(W2, 15.6, 2.15, "eyes", 0.42)
onwall(W2, 16.45, 1.95, "caution", 0.62)
onwall(W2, 15.62, 1.62, "first", 0.42)
onwall(W3, 18.4, 1.75, "board", 2.1)
onwall("ms.w.4", 20.6, 2.6, "exit", 0.36)
onwall(W5, 22.5, 1.9, "danger", 0.4)
onwall(W5, 23.1, 1.15, "socket")
m, a, o, p = face_of(W3, "y-")
c, s = math.cos(p.yaw), math.sin(p.yaw)
for (y0, z0), (y1, z1) in (
    ((17.33, 1.24), (19.47, 1.262)),
    ((17.33, 2.238), (19.47, 2.26)),
    ((17.33, 1.24), (17.352, 2.26)),
    ((19.448, 1.24), (19.47, 2.26)),
    ((17.4, 1.215), (19.4, 1.24)),
):
    u0, u1 = y0 - o[1], y1 - o[1]
    d = 0.09 if z1 == 1.24 else 0.018
    lo, hi = sorted((u0 * s, u1 * s))
    m.box((lo, 0.0, z0), (hi, -d, z1), "steel#a9acae@0.3")
m, a, o, p = face_of(W2, "y-")
cloth(m, ((15.9 - o[1]) * math.sin(p.yaw), -0.074, 4.36), 1.35, 2.35, (1, 0, 0), (0, -1, 0), rows=10, seed=4)
m.tube(
    ((15.1 - o[1]) * math.sin(p.yaw), -0.074, 4.37), ((16.7 - o[1]) * math.sin(p.yaw), -0.074, 4.37), 0.02, "planks#6b5136@0.4", 7
)
for y in (15.2, 16.6):
    u = (y - o[1]) * math.sin(p.yaw)
    m.box((u - 0.025, -0.09, 4.345), (u + 0.025, 0.0, 4.405), IRON)


# Far wall, tool crib and the street side: switchgear, outlets, conduit, notices.
def rail_of(name, side, z, a0, a1):
    m, a, o, p = face_of(name, side)
    q = a - p.yaw if abs(p.yaw) > 1e-6 else a
    base = (0, 0) if abs(p.yaw) > 1e-6 else o
    r_, f_ = (math.cos(q), math.sin(q)), (math.sin(q), -math.cos(q))
    e = lambda u, zz: (base[0] + r_[0] * u + f_[0] * 0.02, base[1] + r_[1] * u + f_[1] * 0.02, zz)
    for k in (0, 0.045):
        m.tube(e(a0, z + k), e(a1, z + k), 0.012, STEEL, 6, caps=False)


for i in range(1, 9):
    n = f"ef0.0.{i}"
    w = BY[n].props["size"][0] / 2
    rail_of(n, "y-", 3.75, -w, w)
    half = {2: 2.45, 6: 2.45, 4: 2.55}.get(i, 1.3)
    if i not in (2, 6):
        fix(n, "y-", "socket", half, 1.1)
fix("ef0.0.5", "y-", "sheet", -1.32, 1.6, 0.22)
fix("ef0.0.3", "y-", "warn", -1.32, 1.65, 0.28)
fix("ef0.0.4", "y-", "eyes", -2.55, 1.75, 0.3)
for n in ("c0e.2", "c0e.3", "c0e.4"):
    rail_of(n, "y+" if face_of(n, "y+")[2][0] < 40.6 else "y-", 3.4, -1.46, 1.46)
E_ = "y+" if face_of("c0e.3", "y+")[2][0] < 40.6 else "y-"
fix("c0e.3", E_, "switchgear", 0.0, 1.75)
fix("c0e.2", E_, "plan", 0.2, 1.75, 0.9)
fix("c0e.4", E_, "rules", 0.6, 1.8, 0.5)
fix("ms.crib.2", "y-", "switchgear", 0.02, 1.8, 0.8)
fix("ms.crib.4", "y-", "danger", 0.1, 1.9, 0.4)
fix("ms.crib2.0", "y+", "cork", 0.0, 1.75, 1.3)
fix("ms.crib2.1", "y+", "caution", -0.1, 1.8, 0.6)
for k, x in enumerate((13.4, 17.0, 24.6, 29.0, 34.6)):  # hazard hatch before the boxes and the big doors of the mills
    m = ground(x, 12.0)
    y = 11.86 if x < 25 else 12.12
    poster(m, "hazard", (x, y, Z + 0.004), 0.9, (1, 0, 0), up=(0, 1, 0), h=0.07, out=0.0, gain=0.75) if not any(
        abs(x - q[0]) < 0.7 and q[1] < 13 for q in C
    ) else None


# Cables and hoses along the floor, from the feet of machines to the columns.
def cable(pts, r=0.008, mat="paint#161718@0.3"):
    pts = [(*q, Z + r + 0.001) for q in pts]
    out = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for k in range(5):
            t = k / 5
            out.append(
                tuple(
                    0.5
                    * (
                        2 * p1[j]
                        + (p2[j] - p0[j]) * t
                        + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t
                        + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t**3
                    )
                    for j in range(3)
                )
            )
    out.append(pts[-1])
    for a, c in zip(out, out[1:]):
        ground((a[0] + c[0]) / 2, (a[1] + c[1]) / 2).tube(a, c, r, mat, 5, caps=False)


cable([(16.2, 11.7), (16.5, 12.3), (17.0, 12.9), (16.6, 13.3), (16.2, 12.9), (16.7, 12.5), (17.4, 12.4), (17.74, 12.1)])
cable([(24.4, 11.6), (24.9, 12.5), (25.0, 12.9), (25.4, 12.6), (25.5, 12.27)])
cable([(20.2, 18.2), (19.6, 18.8), (18.9, 19.4), (18.8, 20.2), (18.27, 20.5)])
cable([(10.3, 21.0), (10.8, 21.4), (11.2, 21.1), (11.0, 20.7), (10.77, 20.6)])
cable([(29.0, 18.4), (29.4, 18.9), (29.9, 18.7), (30.3, 18.9)], 0.011, "paint#8f2a22@0.3")
cable([(15.2, 18.0), (15.4, 17.3), (16.4, 17.0), (17.2, 17.5), (17.6, 18.6), (17.9, 19.6), (17.95, 20.3)])

# ---- The army's forge. Everything that belongs to it hangs on its own panels and goes away with the set `workshop`.
f_ = gear("ws.forge", "forge")
m = f_.mesh((0, 0, 0), True, "ground")
spot(m, FORGE[0], FORGE[1] - 0.2, 3.3, 2.5, 0.32, z=Z - 0.001, core=0.5, seed=3)
grounded(f_, dark=0.2)
roof = lambda x, y: (lambda s: (s[0], s[1], s[2]))(hall_look((x, y, CZ), (0, 0, -1), "paint#33312e@0.2") or (1, 0.3, 1))
spot(m, FORGE[0], FORGE[1] + 0.3, 2.9, 2.6, 0.3, z=CZ, mat=CEILING, look=roof, up=-1, core=0.45, seed=5)
m.tube((FORGE[0], FORGE[1] + 0.26, Z + 2.28), (FORGE[0], FORGE[1] + 0.26, CZ), 0.165, "steel#55524e@0.8", 14, caps=False)
m.tube((FORGE[0], FORGE[1] + 0.26, Z + 3.3), (FORGE[0], FORGE[1] + 0.26, Z + 3.34), 0.185, IRON, 14)
# Charred leather nozzle faces the fire. Bridge the small gap with an iron tuyere.
m.tube((25.78, 17, Z + 0.58), (26.18, 17, Z + 0.58), 0.042, IRON, 10)
for x in (25.81, 26.14):
    m.tube((x, 17, Z + 0.58), (x + 0.028, 17, Z + 0.58), 0.055, IRON, 10)
for k in range(26):  # coal and clinker trodden about, thicker toward the hearth
    a, q = rm.random() * 2 * math.pi, 0.2 + rm.random() ** 2 * 1.3
    x, y = FORGE[0] + math.cos(a) * (1.3 + q), FORGE[1] + math.sin(a) * (0.85 + q)
    s = rm.uniform(0.01, 0.022)
    m.box((x - s, y - s, Z), (x + s, y + s * 0.8, Z + s * 1.2), "charred#1f1c1a@0.4", "z-")
for x, y, t, k in (
    (23.2, 19.0, 0.4, 0),
    (26.2, 14.9, 1.8, 1),
    (21.0, 16.4, 2.9, 0),
    (28.6, 16.0, 0.9, 1),
    (13.6, 15.9, 1.2, 0),
    (31.0, 15.0, 2.2, 1),
):
    stamp(m, f"straw{k}", (x, y, Z), t)
for name, what in (
    ("bellows", "bellows"),
    ("anvil", "anvil"),
    ("trough", "trough"),
    ("parts0", "parts0"),
    ("parts1", "parts2"),
    ("parts2", "parts1"),
    ("arms1", "armsrack"),
    ("arms2", "armsrack"),
    ("arms3", "armsrack"),
    ("arms4", "armsrack"),
    ("stack0", "stack0"),
    ("stack1", "stack1"),
    ("stack2", "stack0"),
    ("stack3", "stack0"),
    ("stack4", "stack1"),
    *((f"fire{i}", "basket") for i in range(7)),
):
    p = gear(f"ws.{name}", what, math.pi if name in ("stack2", "bellows") else 0.0, mirror=name in ("arms4", "stack3", "arms2"))
    k = min(range(5), key=lambda q: abs(L[q] - (p.center[2] - p.props["size"][1] / 2)))
    if k == 0 and inside(*p.center[:2]):
        grounded(p, dark=0.4, out=0.22)
for i in range(5):
    gear(f"crate{i}", "crate", math.pi * (i % 2), gain=(1, 0.92, 0.97, 0.88, 1)[i])
kit.place("Rooms", "Makerspace, forge", (24.6, 14.6, Z), "bricks, coals, hood; all on set `workshop`")

exec(compile((HERE / "receiving.py").read_text(), str(HERE / "receiving.py"), "exec"), dict(globals()))
