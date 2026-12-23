"""Sewell's two bridges, coping, seating, stage and temporary army works."""

from kit import *
from business import ring_slab


def landscape(g):
    def pos(x, z, y):
        return g.local(x, z, y)

    def add(p, x, z, y, w, d, t, m, a=0, bevel=0):
        g.add(p, *pos(x, z, y), w, d, t, m, a - g.info["yaw"], bevel)

    def deck(n, x, z, y, w, d, t, m=stone, k="floor", a=0, **kw):
        return g.rect(n, *pos(x, z, y), w, d, t, m, k, a=a - g.info["yaw"], **kw)

    def line(n, A, B, height, width, m=stone, kind="wall", build="concrete", **kw):
        x, z, h = A
        u, v, j = B
        return g.block(
            n,
            *pos((x + u) / 2, (z + v) / 2, (h + j) / 2),
            hypot(u - x, v - z),
            width,
            height,
            m,
            build,
            kind,
            a=atan2(z - v, u - x) - g.info["yaw"],
            **kw,
        )

    data = lambda key: json.loads((ROOT / "data/geo" / key).read_text())
    roads = data("roads.json")["roads"]
    for road in roads:
        if road["id"] not in ["w30881899", "w30881904"]:
            continue
        pts = road["points"]
        g.mark("Bridge " + road["id"], *pos(pts[0][0], pts[0][2], pts[0][1]))
        g.route(*(pos(x, z, h) for x, h, z in pts))
        for i, ((x, y, z), (u, h, v)) in enumerate(zip(pts, pts[1:])):
            a = atan2(z - v, u - x)
            L = hypot(u - x, v - z)
            for q in [-1, 1]:
                cosA, sinA = cos(a), sin(a)

                def pt(t, dy, r=1.14):
                    return (x + (u - x) * t + q * r * sinA, z + (v - z) * t + q * r * cosA, y + (h - y) * t + dy)

                rail = "paint#855446@0.12"
                p = line("bridge pickets", pt(0, 0), pt(1, 0), 1.09, 0.059, rail, "rail", "railing")
                p.data.clear_geometry()
                for k in range(4):
                    t = k / 4
                    add(p, *pt(t, 0.55), 0.023, 0.026, 1.128, rail, a)
                for ht, r, w, m in [
                    (0.98, 1.14, 0.038, rail),
                    (0.74, 1.055, 0.039, steel),
                    (-0.17, 1.06, 0.18, stone),
                ]:
                    g.rod(p, pos(*pt(-0.021, ht, r)), pos(*pt(1.021, ht, r)), w, m, 4, capped=False)
                if i in [4, len(pts) - 6] and q == 1:
                    for side in [-1]:
                        mount = 1.24 if side == 1 else 0.802
                        add(p, *pt(0.5, 0.65, mount), 1.07, 0.066, 0.573, "paint#7c303a", a)
                        for j, text in enumerate(["PLEASE", "NO JUMPING", "FROM BRIDGE"]):
                            g.label(
                                p,
                                text,
                                *pos(*pt(0.5, 0.812 - j * 0.167, mount + 0.044 * side)),
                                0.517 if j == 0 else 0.916,
                                0.112,
                                white,
                                a - g.info["yaw"] + (pi if side == -1 else 0),
                            )
    # Catch rails on the gravel approach at the ends of the poured flights.
    for x, z, angle in [(440.7, 120.6, -0.85), (422.4, 186.31, -0.05)]:
        for q in [-1, 1]:
            u, v = x + q * 1.16 * sin(angle), z + q * 1.16 * cos(angle)
            y = -40.78 if z < 150 else -40.12
            p = g.block("return post", *pos(u, v, y - 0.38), 0.14, 0.14, 1.54, "paint#714941", "railing", "rail")
            add(p, u, v, y + 1.14, 0.18, 0.18, 0.089, steel, angle, 0.012)
            g.rod(
                p, pos(u, v, y + 0.96), pos(u + 1.29 * cos(angle), v - 1.29 * sin(angle), y + 1.02), 0.052, "paint#774945"
            )
    # Low park identification at the dry approach.
    board = line("park sign", (433, 116, -41.19), (435.9, 116, -41.19), 1.59, 0.12, "paint#692934", "wall", "woodPost")
    for x in [433, 435.9]:
        add(board, x, 116, -40.31, 0.19, 0.22, 2.09, wood)
    for q in [-1, 1]:
        g.label(
            board,
            "SEWELL PARK",
            *pos(434.45, 116 + q * 0.09, -40.23),
            2.48,
            0.32,
            cream,
            -g.info["yaw"] + (pi if q < 0 else 0),
        )
    # Survey bank polygon. The edge follows the slotted concrete, including the abrupt elbow.
    ring = next(p for p in data("water.json")["polygons"] if p["id"] == "r5423170")["polygon"][0]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        if any(not (390 < x < 490 and 80 < z < 222) for x, z in (a, b)):
            continue
        if math.dist(a, b) > 34:
            continue
        for l, r in span(0, 1, 4.45 / math.dist(a, b)):
            x, z = [u + (v - u) * (l + r) / 2 for u, v in zip(a, b)]
            angle = atan2(a[1] - b[1], b[0] - a[0])
            L = math.dist(a, b) * (r - l)
            p = g.block(
                "bank",
                *pos(x, z, -44.21),
                L + 0.026,
                1.21,
                2.65,
                "concreteWorn#c3b9a3",
                "concrete",
                "wall",
                a=angle - g.info["yaw"],
            )
            add(p, x, z, -42.23, L, 1.24, 0.24, "concreteWorn#737451", angle)
            add(p, x, z, -41.6, L, 1.29, 0.13, "ashlar#d1bea1", angle)
    for x, z, a, count in [
        (434.55, 164.4, -1.201, 5),
        (444.6, 142.94, 0.461 - pi, 6),
        (420.84, 163.55, 1.963, 4),
        (462.15, 109.14, 1.39, 4),
    ]:
        for j in range(count):
            # step toward water
            u = x + sin(a) * (0.57 * j)
            v = z + cos(a) * (0.57 * j)
            p = deck("river step", u, v, -41.34 - 0.163 * j, 7.83, 0.59, 1.53, "ashlar#cfbea4", "stair", a)
        for side in [-1, 1]:

            def hand(j, h):
                return pos(
                    x + side * 3.51 * cos(a) + sin(a) * j * 0.57,
                    z - side * 3.51 * sin(a) + cos(a) * j * 0.57,
                    h - 0.163 * j,
                )

            for j in [-1, count - 1]:
                g.rod(p, hand(j, -41.77), hand(j, -40.42), 0.037, steel)
            g.rod(p, hand(-1, -40.42), hand(count - 1, -40.42), 0.048, steel)
        g.mark("Steps " + str(z), *pos(x, z, -41.34))
    # Apron and stage on the mapped pink plaza. Omit slivers under the bridge approaches.
    plaza = next(p for p in data("landuse.json") if p["id"] == "w1441552073")
    ring_slab(
        g,
        [pos(x, z, -41.42)[:2] for x, z in plaza["polygon"][0]],
        -41.42 - g.info["origin"][1],
        0.67,
        "tileFloor#bc8074",
        "floor",
        0,
    )
    for j in range(4):
        x = 452 + j * 2.36
        p = deck("platform", x, 169, -40.82, 2.36, 5.76, 0.66, "planks#91654e", b="woodFloor")
        add(p, x, 171.74, -41.13, 2.34, 0.18, 0.59, wood)
        if j in [0, 3]:
            for v in [166.32, 171.67]:
                add(p, x, v, -39.45, 0.12, 0.12, 3.78, steel)
                add(p, x, v, -37.54, 0.41, 0.39, 0.16, warm)
                g.light(*pos(x, v, -37.75), "ffdaa0", 182, 8, 0.02, p)
        add(p, x, 169, -37.61, 2.36, 5.95, 0.14, "canvas#c3b399")
        add(p, x, 166, -37.71, 2.36, 0.09, 0.32, "canvas#7e4641")
        add(p, x, 171.68, -37.84, 2.36, 0.11, 0.19, black)
        if j in [0, 3]:
            add(p, x, 171.26, -39.91, 0.74, 0.59, 1.8, black, bevel=0.047)
            for h in [-40.35, -39.76, -39.3]:
                g.rod(p, pos(x, 170.93, h), pos(x, 170.98, h), 0.236, "paint#49444a", 12)
        for q in [-1, 1]:
            add(p, x + q * 0.58, 166.47, -37.98, 0.16, 0.16, 0.38, black)
            add(p, x + q * 0.58, 166.47, -38.19, 0.19, 0.19, 0.047, warm)
    for v in [165.41, 172.59]:
        for j in [-1, 0, 1]:
            deck("stage step", 455.54 + 3.12 * j, v, -41.12, 3.12, 1.46, 0.61, stone, "stair")
    g.mark("Stage", *pos(455.54, 169, -40.82))
    g.route(pos(455.54, 163.8, -41.42), pos(455.54, 169, -40.82), pos(455.54, 174.1, -41.42))
    for j, (x, z, h) in enumerate(
        [
            (446, 106, -41.21),
            (439, 101, -41.16),
            (489, 128, -41.165),
            (480, 140, -41.19),
            (467, 163, -41.42),
            (411, 151, -40.11),
            (410, 147, -39.95),
        ]
    ):
        p = line("picnic table", (x - 0.98, z, h), (x + 0.98, z, h), 0.78, 0.73, wood, "partition", "woodPost")
        p.data.clear_geometry()
        for q in [-1, 1]:
            add(p, x, z + 0.78 * q, h + 0.48, 2.09, 0.29, 0.095, wood, bevel=0.018)
            for s in [-1, 1]:
                g.rod(
                    p,
                    pos(x + 0.68 * s, z + q * 0.68, h - 0.12),
                    pos(x + 0.68 * s, z - q * 0.27, h + 0.73),
                    0.064,
                    steel,
                    5,
                    capped=False,
                )
        for k in [-1, 0, 1]:
            add(p, x, z + k * 0.24, h + 0.78, 2.15, 0.227, 0.1, wood, bevel=0.015)
        if j % 2 == 0:
            add(p, x + 2.17, z, h + 0.32, 0.11, 0.11, 1.15, steel)
            add(p, x + 2.17, z, h + 0.92, 0.75, 0.54, 0.32, black)
            for t in range(12):
                add(p, x + 1.85 + t * 0.057, z, h + 1.09, 0.022, 0.53, 0.034, steel)
        g.mark("Tables " + str(j + 1), *pos(x, z, h))
    from refine import patch

    # Two adjacent sand courts on w1441552069.
    for q in [-1, 1]:
        a = -0.306
        x = 380 + 6.95 * q * cos(a)
        z = 157.45 - 6.95 * q * sin(a)

        def point(u, v, h):
            return x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a), h

        for l, r in span(-6.98, 6.98, 4):
            for low, high in span(-9.69, 9.69, 4):
                p = deck(
                    "sand court",
                    *point((l + r) / 2, (low + high) / 2, -39.29),
                    r - l,
                    high - low,
                    0.67,
                    "concreteWorn#d2bb8b",
                    a=a,
                )
        for side in [-1, 1]:
            add(p, *point(4.49 * side, 0, -39.27), 0.069, 17.98, 0.027, white, a)
            add(p, *point(0, 8.99 * side, -39.27), 9, 0.072, 0.027, white, a)
            g.rod(p, pos(*point(5 * side, 0, -39.77)), pos(*point(5 * side, 0, -36.58)), 0.073, navy)
        # The woven mesh has no visible edges. Batch the two-sided tapes in a single plane.
        add(p, *point(0, 0, -36.92), 9.95, 0.023, 0.049, white, a)
        vertices, faces = [], []

        def tape(u, h, w, t):
            n = len(vertices)
            vertices.extend(pos(*point(u + i * w / 2, 0, h + j * t / 2)) for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)])
            faces.extend([(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 1, n)])

        for i in range(1, 10):
            tape(0, -36.92 - 0.098 * i, 9.95, 0.016)
        for i in range(84):
            tape((i - 41.5) * 0.118, -37.36, 0.014, 0.94)
        patch(g, p, vertices, faces, black)
        g.mark("Court " + str(q), *pos(x, z, -39.29))
    # Three independent crib sections. Each severed stringer frees the dock and steel sheet above it.
    for j in range(3):
        x = 420.3 + 4.6 * j
        anchor = line(
            "bleacher crib",
            (x - 2.29, 155.63, -43.73),
            (x + 2.29, 155.63, -43.73),
            2.42,
            0.42,
            "rust#80624c",
            "column",
            "steelColumn",
        )
        g.groups["Stage " + str(j + 1)] = [anchor.name]
        anchor["set"] = "span-" + str(j + 1)
        for q in [-1, 1]:
            g.rod(anchor, pos(x + q * 2.05, 154.04, -41.22), pos(x + q * 1.34, 154.04, -42.57), 0.075, "rust#92613e")
            g.rod(anchor, pos(x + q * 1.91, 154.04, -41.86), pos(x + q * 1.88, 156.12, -41.16), 0.066, black)
        for row in range(6):
            add(anchor, x, 155.44 - 0.23 * row, -42.91 + 0.312 * row, 4.58, 0.55, 0.145, steel)
            for q in [-1, 1]:
                g.rod(anchor, pos(x + q * 1.79, 155.66, -43.51), pos(x + q * 1.79, 154.13, -41.28), 0.095, black)
        for t in [-1, 1]:
            X = x + t * 1.15
            plate = line(
                "road plate",
                (X - 1.13, 155.93, -43.87),
                (X + 1.13, 155.93, -43.87),
                2.52,
                0.17,
                "rust#694539",
                "wall",
                "metalSheet",
                supports=anchor.name,
            )
            plate["set"] = anchor["set"]
            for dx in [-0.94, 0, 0.94]:
                add(plate, X + dx, 156.04, -42.54, 0.061, 0.12, 2.69, steel)
            for k in range(4):
                add(plate, X, 155.99, -43.22 + k * 0.54, 2.23, 0.16, 0.092, black)
            raft = deck(
                "salvaged dock", X, 158.39, -41.43, 2.30, 4.21, 0.29, "planks#856b52", b="woodFloor", supports=plate.name
            )
            raft["set"] = anchor["set"]
            for u in [-0.84, 0.84]:
                g.rod(raft, pos(X + u, 156.38, -42), pos(X + u, 160.36, -42), 0.37, "paint#426271", 12)
                for k in [157.11, 159.64]:
                    g.rod(raft, pos(X + u, k, -42), pos(X + u, k + 0.114, -42), 0.399, steel, 12)
            for u in [-0.9, 0.9]:
                add(raft, X + u, 158.39, -41.416, 0.075, 4.2, 0.035, steel)
            for k in [-1.83, 1.83]:
                add(raft, X, 158.39 + k, -41.39, 2.19, 0.095, 0.062, brass)
        g.mark("Crib " + str(j + 1), *pos(x, 155.63, -41.53))
    for x in [416.89, 433.15]:
        deck("ramp", x, 158.39, -41.42, 2.35, 4.21, 0.42, steel, b="steelDeck", set="ramps")
    for side in [-1, 1]:
        x = 424.9 + side * 6.31
        p = deck("revetment", x, 156.65, -41.32, 0.68, 1.17, 0.53, wood, set="ramps")
        add(p, x, 156.4, -40.06, 0.137, 0.137, 3.33, wood)
        add(p, x, 156.59, -39.16, 1.01, 0.095, 1.34, "canvas#773835")
        add(p, x, 156.52, -39.16, 0.14, 0.065, 1.15, cream)
        add(p, x, 156.52, -39, 0.77, 0.066, 0.14, cream)
        for j in range(3):
            add(p, x, 156.25 + j * 0.52, -41.22, 0.68, 0.61, 0.53, "canvas#907653", 0.09 * j, 0.095)
    g.mark("Pontoon", *pos(425, 158.39, -41.43))
    g.route(pos(416.21, 158.39, -41.42), pos(433.89, 158.39, -41.42))
    g.notes += [
        "The bridge chords and coping follow the map. Stage, furniture and pontoon are staged. Damage the three crib panels independently. Each supports the two steel plates and two floats above it. Water drawdown remains a mission and terrain event."
    ]
