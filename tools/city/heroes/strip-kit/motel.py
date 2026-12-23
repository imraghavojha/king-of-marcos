"""Motel galleries, breezeways and stairs. The survey supplies the wing limits."""

from kit import *
from lodgers import curtains, sleeper, ice


def build(folder):
    g = Site(folder)
    brand = g.info["name"]
    D = g.add
    z = 0.16
    name = folder.name.split("-")[1]
    wings, post, accent = {
        "quinta": (
            [
                (-43.1, -6.18, 48.58, 14.19),
                (-43.1, -18.15, -29.1, -6.18),
                (-53.55, -9, -43.1, 0.1),
                (31.2, -9, 48.58, -6.18),
            ],
            (-39, 21),
            "paint#d39f47",
        ),
        "quality": ([(-39.7, -10.85, 35.37, 10.69), (35.37, -5.4, 45.96, 3.49)], (39, 15), "paint#40746b"),
        "university": (
            [
                (-35.8, 16.9, 0.8, 41.65),
                (14.4, -29.45, 33.3, 31.36),
                (-23.3, -48.08, 33.3, -29.45),
                (2.1, 38.9, 13.5, 51.9),
            ],
            (17, 43),
            "paint#586379",
        ),
    }[name]
    h = g.info["eave"] / g.info["storeys"]
    for index, (l, b, r, f) in enumerate(wings):
        main = index == 0 or (name == "university" and index < 3)
        n = max(2, round((r - l) / 3.92))
        w = (r - l) / n
        floors = g.info["storeys"] if main else 1
        inset = 2.07 if main else 0
        for s in range(floors):
            Z = z + s * h
            list(g.slab(l, b, r, f, Z, "carpet#8c735b" if s else tile, s, step=5))
            for side in [-1, 1]:
                y = f - inset if side > 0 else b + inset
                for j in range(n):
                    x = l + (j + 0.5) * w
                    openBay = j % 4 == 1 or j == n - 1
                    a, c = x - w * 0.5 * side, x + w * 0.5 * side
                    p = g.bay(
                        "Gallery door" if openBay else "Room",
                        (a, y),
                        (c, y),
                        Z,
                        h - 0.14,
                        cream,
                        "door" if openBay else "window",
                        s,
                        frame=white,
                        sill=0.78,
                        top=2.27,
                        width=1.87 if openBay else 2.05,
                    )
                    if openBay:
                        for u in [-0.91, 0.91]:
                            D(p, x + u, y, Z + 1.12, 0.093, 0.297, 2.24, wood)
                        D(p, x + 0.83, y - 0.43 * side, Z + 1.115, 0.094, 0.89, 2.23, accent)
                        D(p, x + 0.767, y - 0.77 * side, Z + 1.07, 0.056, 0.196, 0.08, steel)
                    if not openBay:
                        curtains(g, p, x, y, Z, side, j % 4 == 2, accent)
                        if j % 4 == 2 and main:
                            D(p, x, y - 1.34 * side, Z + h - 0.24, 0.71, 0.48, 0.094, warm)
                            g.light(x, y - 1.27 * side, Z + h - 0.49, "ffd6a3", 133, 5, 0, p)
                        D(p, x + w * 0.37, y + 0.167 * side, Z + 1.82, 0.31, 0.052, 0.172, black)
                        D(p, x + w * 0.37, y + 0.139 * side, Z + 2.06, 0.88, 0.12, 0.096, white)
                        D(p, x + w * 0.26, y + 0.208 * side, Z + 1.04, 0.148, 0.063, 0.29, black)
                        D(p, x + w * 0.37, y + side * 0.13, Z + 1.03, 1.01, 0.07, 2.07, accent)
                        D(p, x + w * 0.29, y + side * 0.18, Z + 1, 0.073, 0.041, 0.19, steel)
                        D(p, x - 0.21, y + side * 0.19, Z + 0.39, 1.17, 0.36, 0.59, white)
                        for k in range(3):
                            D(p, x - 0.21, y + side * 0.38, Z + 0.24 + 0.13 * k, 1.02, 0.035, 0.051, black)
                    if main:
                        Y = y + inset * side
                        D(p, x, Y, Z + h - 0.13, w, 0.25, 0.39, accent)
                        D(p, x, Y, Z + h - 0.3, w, 0.28, 0.047, white)
                        if j % 2 == 0:
                            g.block("pier", a, Y, Z, 0.18, 0.18, h - 0.13, cream, "concrete", "column", s)
                            D(p, x, y + side * 0.26, Z + 2.29, 0.18, 0.27, 0.36, "paint#ffdda1!0.05")
                            for dh in [-0.188, 0.188]:
                                D(p, x, y + 0.26 * side, Z + 2.29 + dh, 0.24, 0.287, 0.052, black)
                            g.light(x, y + 0.56 * side, Z + 2.24, "ffcd91", 54 if j % 6 else 83, 6, 0.031, p)
                        if s and j not in [0, n - 1]:
                            rail = g.block("gallery rail", x, Y, Z, w, 0.049, 1.06, black, "railing", "rail", s)
                            # Thin collision rail, open pickets instead of a solid sheet.
                            rail.data.clear_geometry()
                            for v in [0.15, 0.97]:
                                D(rail, x, Y, Z + v, w, 0.065, 0.063, white)
                            if j % 8 == 6 and side > 0:
                                D(rail, x, Y + 0.043, Z + 0.76, 1.41, 0.061, 0.68, "canvas#842f35")
                                D(rail, x, Y + 0.08, Z + 0.76, 0.109, 0.02, 0.62, cream)
                                D(rail, x, Y + 0.08, Z + 0.82, 0.56, 0.02, 0.115, cream)
                            for k in range(11):
                                D(rail, x - w / 2 + (k + 0.5) * w / 11, Y, Z + 0.57, 0.028, 0.033, 0.92, white)
                    if main and not openBay and j % 2 == 0 and f - b > 9:
                        bed = g.block(
                            "bed", x, y - 3.35 * side, Z, 1.61, 2.05, 0.36, wood, "woodPost", "partition", s, inside=1
                        )
                        if j % 8 == 6 and side > 0:
                            sleeper(g, bed, x, y - 3.35 * side, Z, side, accent)
                        D(bed, x, y - 3.35 * side, Z + 0.48, 1.65, 2.1, 0.26, white, bevel=0.055)
                        D(bed, x, y - 3.73 * side, Z + 0.63, 1.66, 1.38, 0.062, accent)
                        D(bed, x, y - 2.68 * side, Z + 0.68, 1.12, 0.48, 0.14, white, bevel=0.06)
            for side in [-1, 1]:
                X = l if side < 0 else r
                for v, t in span(b + inset, f - inset, 4):
                    g.bay(
                        "gable end",
                        (X, v),
                        (X, t),
                        Z,
                        h - 0.14,
                        cream,
                        "door" if abs((v + t - b - f) / 2) < 1.6 else "",
                        s,
                        top=2.32,
                    )
            if main and f - b > 8:
                for j in range(3, n, 4):
                    x = l + j * w
                    for a, c in [(b + inset, (b + f) / 2 - 1.51), ((b + f) / 2 + 1.51, f - inset)]:
                        wall = g.wall(
                            "suite divider",
                            (x, a),
                            (x, c),
                            Z,
                            Z + h - 0.14,
                            "drywall",
                            "drywall#e8d3ad",
                            thickness=0.14,
                            storey=s,
                            kind="partition",
                        )
                        wall["inside"] = 1
                g.mark("Breezeway " + str(index) + " floor " + str(s + 1), (l + r) / 2, (b + f) / 2, Z)
        top = z + floors * h
        list(g.slab(l, b, r, f, top, roof, floors, "roof", 5))
        if main:
            for side in [-1, 1]:
                y = f if side > 0 else b
                for a, c in span(l, r, 5):
                    p = g.rect(
                        "red tile brow",
                        (a + c) / 2,
                        y - side * 1.27,
                        top + 0.48,
                        c - a,
                        3.77,
                        0.16,
                        "clayTile#985640",
                        "roof",
                        floors + 1,
                        "trussTile",
                        0 if side == 1 else pi,
                        tilt=0.25,
                    )
            if floors > 1:
                for sign in [-1, 1]:
                    x = l + 1.36 if sign < 0 else r - 1.36
                    g.mark("Stair " + str(sign), x, f + 5.77, z)
                    g.route((x, f + 5.4, z + h / 17), (x, f + 0.12, z + h), (x, f - 0.82, z + h))
                    pier = g.block("stair bearing", x, f + 0.23, z, 1.82, 0.4, h - 0.19, stone, "concrete")
                    for j in range(17):
                        y = f + 0.165 + 0.33 * j
                        p = g.rect(
                            "tread",
                            x,
                            y,
                            z + h * (17 - j) / 17,
                            1.94,
                            0.33,
                            h * (17 - j) / 17 + 0.2,
                            stone,
                            "stair",
                            supports=pier.name,
                        )
                        D(p, x, y + 0.165, z + h * (17 - j) / 17 - 0.025, 1.93, 0.041, 0.047, white)
                        if j % 2 == 0:
                            for side in [-1, 1]:
                                D(p, x + side * 0.95, y, z + h * (17 - j) / 17 + 0.5, 0.05, 0.05, 1, black)
                                g.rod(
                                    p,
                                    (x + side * 0.95, y, z + h * (17 - j) / 17 + 1),
                                    (x + side * 0.95, y + 0.66, z + h * (15 - j) / 17 + 1),
                                    0.036,
                                    black,
                                )
        g.far.append(((l, b, 0), (r, f, top), cream))
    for x in [-18, 9] if name != "university" else [-9]:
        y = wings[0][3] + 9
        pole = g.block("parking lamp", x, y, g.base, 0.16, 0.16, 7.71, steel, "steelColumn")
        D(pole, x, y, 7.11, 0.69, 0.54, 0.15, cool)
        g.light(x, y, 6.93, "ffdea9", 1120, 18, 0.025, pole)
    ice(g, wings[0][0] + 6.73, wings[0][3] + 0.82, z - 0.11)
    g.sign(*post, brand, "paint#ffdc87!0.16", 11.3, pi, accent)
    l, b, r, f = wings[0]
    x = l + 1.5 * (r - l) / round((r - l) / 3.92)
    g.route((x, f - 0.74, z), (x, b + 0.74, z))
    g.notes = [
        "Survey wing extents with squared minor offsets. Exterior gallery room rhythms, room furnishings, brow pitch and signs are estimates. Open bays connect to the opposite gallery."
    ]
    g.save()
