"""Level 1. Beyond the glass wall of the shop, through the wide opening to the loading dock.
Keep the turn to the side door and the roll door clear. All work belongs to the existing breakable panels.
"""

# The camera passes the brick return of the loading door at arm's length.
# Cut the bedding back into the jamb and leave the finished faces exactly on
# the existing opening. The frame is a separate panel and can be blown out.
def dock_jamb(p):
    left, sill, right, head = p.props["opening"]
    depth = p.props["size"][2] / 2
    mortar = "concreteWorn#8a8273@0.62"
    recess = 0.006
    for mesh in p.meshes.values():
        if mortar not in mesh.parts:
            continue
        positions, normals, _ = mesh.parts[mortar]
        for i, (x, y, z) in enumerate(positions):
            # The soffit and sill stay level. Recess only the two uprights.
            if abs(normals[i][0]) > 0.99:
                positions[i] = (x - normals[i][0] * recess, y, z)

    m = p.mesh(None, False, "dock-jamb")
    # Bricks053 repeats every 1.3 metres with eighteen alternating header
    # and stretcher courses. Match the vertical UV origin used by hero.ts.
    pitch = 1.3 / 18
    base = 128 + p.center[2]
    first = math.floor((base + sill) / pitch)
    end = math.ceil((base + head) / pitch)
    rng = random.Random(14071)
    clays = ("c0ac8b", "bda887", "cbb599", "c4ae8d", "bda681", "c5b295")
    bed = 0.004
    for x, sign in ((left, 1), (right, -1)):
        normal = (sign, 0, 0)
        back = x - sign * recess
        # The existing inside and street faces already reach the opening.
        # A strip between x and back here would lie on top of those faces.
        for row in range(first, end):
            z0 = max(sill, row * pitch - base + bed)
            z1 = min(head, (row + 1) * pitch - base - bed)
            if z1 - z0 < 0.012:
                continue
            # The frame covers the middle 90 mm. A cut brick remains behind it.
            split = depth - (0.13 if row % 2 == 0 else 0.26)
            for a, b in ((-depth, split - bed), (split + bed, depth)):
                mat = "concreteWorn#" + rng.choice(clays) + "@0.38"
                chip = rng.uniform(0.002, 0.006)
                outer = [(back, a, z0), (back, b, z0), (back, b, z1), (back, a, z1)]
                face = [(x, a + chip, z0 + chip), (x, b - 0.002, z0 + 0.002),
                        (x, b - chip, z1 - chip), (x, a + 0.002, z1 - 0.002)]
                m.face(face, mat, normal)
                for i in range(4):
                    j = (i + 1) % 4
                    m.face([outer[i], outer[j], face[j], face[i]], mat, normal)


dock_jamb(BY["e10.0.1"])


# Visible from the shop through the south glass and from receiving looking back.
for index in range(2, 15):
    name = f"c0s.{index}"
    half = BY[name].props["size"][0] / 2
    rail_of(name, "y+", 3.48, -half, half)
for index, sign_, width in (
    (3, "board", 1.9),
    (5, "rules", 0.38),
    (7, "eyes", 0.35),
    (8, "cork", 1.3),
    (10, "plan", 0.8),
    (11, "danger", 0.3),
    (12, "cork", 1.6),
    (14, "first", 0.46),
):
    fix(f"c0s.{index}", "y+", sign_, 0, 1.74, width)

def exit_case(p):
    """Wall-mounted case in panel space. The lettering stays with the lintel when it breaks."""
    left, _, right, head = p.props["opening"]
    x, y, z = (left + right) / 2, -p.props["size"][2] / 2, head + 0.24
    m = p.mesh(None, True)
    m.box((x - 0.28, y - 0.072, z - 0.118), (x + 0.28, y, z + 0.118), "paint#dbd9ce@0.22", skip="y+")
    m.box((x - 0.264, y - 0.078, z - 0.102), (x + 0.264, y - 0.072, z + 0.102), "paint#272725@0.12", skip="y+")

    # 160 mm red strokes on a dark insert. Split the crossing so it never draws twice.
    def stroke(points):
        m.upright([(x + u / 1000, z + v / 1000) for u, v in points], y - 0.080, "paint#ff2818@0!0.95", -1)

    def bar(l, b, r, t):
        stroke([(l, b), (r, b), (r, t), (l, t)])

    bar(-232, -80, -205, 80)
    for b, r in ((-80, -125), (-12, -139), (56, -125)):
        bar(-205, b, r, b + 24)
    for sign in (-1, 1):
        for edge in (-1, 1):
            stroke([(-38 + sign * u, edge * v) for u, v in ((0, 22), (31, 80), (64, 80), (17, 0))])
    stroke([(-55, 0), (-38, -22), (-21, 0), (-38, 22)])
    bar(53, -80, 81, 80)
    bar(113, 55, 233, 80)
    bar(159, -80, 187, 55)


exit_case(BY["c0s.13"])
exit_case(BY["e10.0.1"])

# The four wall faces that frame the turn. Heights are measured from the finished slab.
for name, side, along, height, sign_, width in (
    ("c0s.12", "y-", 0.26, 1.7, "cork", 1.48),
    ("c0s.12", "y-", 1.24, 1.65, "sheet", 0.26),
    ("c0s.11", "y-", -0.4, 1.7, "switchgear", 1),
    ("c0s.14", "y-", -0.32, 1.76, "nofire", 0.48),
    ("c0s.14", "y-", 0.39, 1.42, "socket", 1),
    ("e10.0.0", "y-", -0.15, 1.6, "plan", 1.04),
    ("e10.0.1", "y-", 0.95, 1.68, "caution", 0.52),
    ("e10.0.2", "y-", -2.56, 1.4, "socket", 1),
    ("e10.0.2", "y-", 2.58, 1.78, "warn", 0.38),
    ("e10.0.3", "y-", 0, 1.7, "switchgear", 1),
    ("l0c.8", "y-", -0.3, 1.72, "cork", 1.5),
    ("l0c.9", "y-", 0.22, 1.65, "switchgear", 1),
    ("l0c.10", "y-", 0, 1.8, "danger", 0.36),
):
    fix(name, side, sign_, along, height, width)
for index in range(5):
    name = f"e10.0.{index}"
    half = BY[name].props["size"][0] / 2
    rail_of(name, "y-", 4.23, -half, half)
for index in range(4, 11):
    name = f"l0c.{index}"
    half = BY[name].props["size"][0] / 2
    rail_of(name, "y-", 3.39, -half, half)

# Enamel kick plates and a dark green stripe, in separate runs on the jambs.
for name in ("c0s.11", "c0s.12", "c0s.13", "c0s.14", "e10.0.0", "e10.0.1", "e10.0.2", "e10.0.3", "e10.0.4"):
    p = BY[name]
    w, _, d = p.props["size"]
    opening = p.props.get("opening")
    spans = [(-w / 2, w / 2)] if not opening else [(-w / 2, opening[0] - 0.055), (opening[2] + 0.055, w / 2)]
    m = p.mesh(None, True)
    for a, b_ in spans:
        for lo, hi, mat in (
            (0.18, 0.30, "steel#737675@0.55"),
            (0.98, 1.12, "paint#355952@0.45"),
            (1.14, 1.155, "paint#577876@0.3"),
        ):
            m.upright(
                [(a, lo - p.center[2]), (b_, lo - p.center[2]), (b_, hi - p.center[2]), (a, hi - p.center[2])],
                -d / 2 - 0.004,
                mat,
                -1,
            )

# Unpowered fittings on folded channel. These bays have no matching light pools.
for x, ys in (
    (12, [7.8]),
    (19, [7.8]),
    (26, [7.8]),
    (33, [7.8]),
    (38, [7.8]),
    (30, [-10, -5, 0, 4.5]),
    (34, [-10, -5, 0, 4.5]),
    (38, [-10, -5, 0, 4.5]),
):
    for y in ys:
        for offset in (-0.6, 0.6):
            u = x + offset
            m = over(u, y)
            stamp(m, "light1", (u, y, CZ - 0.68))
            m.beam((u, y, CZ - 0.58), (u, y, CZ), 0.011, 0.011, STEEL, up=(1, 0, 0), caps=False)

# The dock apron continues indoors as brushed concrete. Keep the shade on
# the slab itself so the existing moving foot shadows can still fall on it.
DOCK_FLOOR = "concreteWorn#797972@0.6"


def dock_shade(x, y):
    edge = max(0, min(x - 27.4, 40.7 - x, 6.4 - y, y + 14.6))
    grit = noise(0.63 * x, 0.63 * y, 42)
    lane = math.exp(-((y + 2.6) ** 2) / 2.1)
    return 0.58 + 0.38 * min(edge, 1), 0.38 + 0.35 * grit, 0.77 + 0.23 * grit - 0.11 * lane


def dock_look(point, normal, mat):
    x, y, z = point
    if mat == POLISHED and normal[2] > 0.99 and abs(z - Z) < 0.01 and 27.4 <= x <= 40.7 and -14.6 <= y <= 6.4:
        return (*dock_shade(x, y), DOCK_FLOOR)


def divide_dock(p):
    # Slabs span the partition. Split just their polished top faces at the
    # wall centre lines, so the new finish cannot run diagonally into the hall.
    for (origin, *_), mesh in p.meshes.items():
        if POLISHED not in mesh.parts or origin != (0, 0, 0) or p.yaw:
            continue
        pos, _, indices = mesh.parts[POLISHED]
        keep, cuts = [], []
        for i in range(0, len(indices), 3):
            tri = indices[i:i + 3]
            ring = [pos[j] for j in tri]
            if any(abs(q[2] - Z) > 0.001 for q in ring):
                keep.extend(tri)
                continue
            outside = []
            for axis, at, sign in ((0, 27.4, 1), (0, 40.7, -1), (1, -14.6, 1), (1, 6.4, -1)):
                inside_, off = [], []
                for a, b_ in zip(ring, ring[1:] + ring[:1]):
                    u, v = sign * (a[axis] - at), sign * (b_[axis] - at)
                    if u >= 0:
                        inside_.append(a)
                    if u <= 0:
                        off.append(a)
                    if u * v < 0:
                        point = tuple(a[j] + (b_[j] - a[j]) * u / (u - v) for j in range(3))
                        inside_.append(point)
                        off.append(point)
                ring = inside_
                if len(off) >= 3:
                    outside.append(off)
            if len(ring) < 3:
                keep.extend(tri)
            else:
                cuts.extend(outside)
                cuts.append(ring)
        indices[:] = keep
        for polygon in cuts:
            mesh.face(polygon, POLISHED, (0, 0, 1))


for p in kit.panels:
    x, y, z = p.center
    if p.name.startswith("f0.") and p.kind == "floor" and -0.6 < z < 0.2 and 24 < x < 44 and -17 < y < 9:
        divide_dock(p)
        wear(p, 1.0, dock_look)


def rolling_mark(path, width, lift, mat, shade):
    # Continuous strip, one pair of vertices at each station. Fading the
    # ends and varying the centre keeps the scuffs uneven on the old slab.
    last = None
    for i, (x, y) in enumerate(path):
        x0, y0 = path[max(i - 1, 0)]
        x1, y1 = path[min(i + 1, len(path) - 1)]
        k = width / (2 * math.hypot(x1 - x0, y1 - y0))
        pair = [(x + s * k * (y1 - y0), y - s * k * (x1 - x0), Z + lift) for s in (-1, 1)]
        if last:
            pts = last + pair[::-1]
            quad(ground((x + x0) / 2, (y + y0) / 2), pts, mat, (0, 0, 1), [shade(j, *p[:2]) for j, p in zip((i - 1, i - 1, i, i), pts)])
        last = pair


def joint(i, x, y):
    return 0.7, 0.52, 0.74 + 0.21 * noise(x, y, 83)


def rubber(i, x, y):
    sky, dirt, gain = dock_shade(x, y)
    depth = min(1, i / 3, (16 - i) / 3) * (0.18 + 0.4 * noise(x * 2.1, y * 1.6, 90))
    return sky, dirt, gain * (1 - depth)


for x in (29.4, 32.8, 36.2, 39.6):
    rolling_mark([(x, -14.4 + i * 1.15) for i in range(19)], 0.015, 0.0015, "concrete#47453f@0.55", joint)
for y in (-12.4, -8.4, -4.4, -0.4, 3.6):
    rolling_mark([(27.5 + i, y) for i in range(14)], 0.014, 0.002, "concrete#47453f@0.55", joint)
for side in (-1, 1):
    # Tyres curving in from the roll door, then a narrow pair of pallet jack tracks.
    rolling_mark([(40.47 - 0.50 * i, -2.6 + 0.53 * side + 0.018 * max(0, i - 6) ** 2) for i in range(17)],
                 0.131, 0.0035, DOCK_FLOOR, rubber)
    rolling_mark([(36.68 + side * 0.21 - 0.013 * i * i, 5.98 - 0.365 * i) for i in range(17)],
                 0.061, 0.004, DOCK_FLOOR, rubber)

grounded(BY["col0.36.-4.e"], dark=0.18, out=0.38, surface=DOCK_FLOOR, look=dock_shade)

# Receiving bays marked around each existing pallet. Paint sits on the floor, shade goes with the load.
for i in range(5):
    p = BY[f"crate{i}"]
    x, y = p.center[:2]
    grounded(p, dark=0.23, out=0.31, surface=DOCK_FLOOR, look=dock_shade)
    for s in (-1, 1):
        for t in (-1, 1):
            u, v = x + 1.05 * s, y + 1.05 * t
            m = ground(u, v)
            for du, start, dv in ((0.35, 0, 0.055), (0.055, 0.055, 0.35)):
                m.face(
                    [
                        (u, v - t * start, Z + 0.005),
                        (u - s * du, v - t * start, Z + 0.005),
                        (u - s * du, v - t * dv, Z + 0.005),
                        (u, v - t * dv, Z + 0.005),
                    ],
                    "paint#b48f32@0.7",
                    (0, 0, 1),
                )
for i in range(3):
    gear(f"rec.rack{i}", f"rack{i % 2}", math.pi)
for i in range(2):
    gear(f"rec.rackb{i}", f"rack{1 - i}")
