"""Frontage businesses. Shells follow survey rings, fitted interiors are invented."""

from kit import *
from mathutils.geometry import tessellate_polygon

shop = {
    "burger": ("IN-N-OUT BIRGER", "paint#dd352e!0.12", white, "ff4531", (-14, 17)),
    "chicken": ("Chick-fil-E", "paint#c62c35!0.1", "brickRed#934c3b", "f44338", (11, 21)),
    "coffee": ("SHIPLEY'S DONOTS", "paint#f36831!0.14", "brickTan#bd9376", "ff9831", (-11, 14)),
    "drive": ("SONIK", "paint#f6c64a!0.12", "seamMetal#ced2d1", "ffb934", (-9, 18)),
    "exxen": ("Exxen", "paint#e53432!0.11", cream, "ff6050", (-12, 19)),
    "stripes": ("7-ELevan".upper(), "paint#39a973!0.12", "brickTan#bf946e", "79ff9d", (-16, 19)),
}


def ring_slab(g, ring, z, t, m, k, s):
    # Triangular prisms retain the street corners and service projections.
    vs = [Vector((*pt, 0)) for pt in ring]
    for tri in tessellate_polygon([vs]):
        xy = [vs[i] if isinstance(i, int) else i for i in tri]
        if (xy[1] - xy[0]).cross(xy[2] - xy[0]).z < 0:
            xy.reverse()
        lo, hi = [[f(v[i] for v in xy) for i in range(2)] for f in (min, max)]
        cx, cy = [(l + h) / 2 for l, h in zip(lo, hi)]
        pts = [(v.x - cx, v.y - cy, h) for h in [-t / 2, t / 2] for v in xy]
        mesh = bpy.data.meshes.new("corner")
        mesh.from_pydata(pts, [], [(2, 1, 0), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)])
        mesh.materials.append(g.material(m))
        mesh.materials.append(g.material("ceilingTile#e1e1d3"))
        mesh.polygons[0].material_index = 1
        p = g._object(k, mesh, None)
        p.location = (cx, cy, z - t / 2)
        p["panel"] = k
        p["build"] = "slab" if not s else "steelDeck"
        p["storey"] = s
        p["size"] = [hi[0] - lo[0], hi[1] - lo[1], t]
        p["outline"] = [u for v in pts[:3] for u in v[:2]]


def canopy(g, ring, color, gas):
    center = tuple(sum(v[i] for v in ring) / 4 for i in range(2))
    i = max(range(4), key=lambda j: math.dist(ring[j], ring[(j + 1) % 4]))
    a, b = ring[i], ring[(i + 1) % 4]
    L = math.dist(a, b)
    w = math.dist(a, ring[i - 1])
    ang = atan2(b[1] - a[1], b[0] - a[0])

    def at(u, v):
        return (center[0] + u * cos(ang) - v * sin(ang), center[1] + u * sin(ang) + v * cos(ang))

    top = 4.9 if gas else 3.12
    for l, r in span(-L / 2, L / 2, 5.9):
        u = (l + r) / 2
        x, y = at(u, 0)
        p = g.block("island post", x, y, g.base - 0.4, 0.29, 0.29, top - g.base, white, "steelColumn", a=ang)
        cap = g.rect("pump canopy", x, y, top, r - l, w, 0.49, white, "roof", 1, "steelDeck", ang)
        for v in [-1, 1]:
            g.add(cap, *at(u, v * w / 2), top - 0.28, r - l, 0.063, 0.27, color, ang)
            g.add(cap, *at(u, v * w * 0.33), top - 0.52, 1.7, 0.29, 0.055, cool, ang)
            g.add(p, *at(u + v * 0.95, 0), 0.83, 0.84, 0.43, 1.65, red if gas else black, ang, 0.03)
            for s in [-1, 1]:
                g.add(p, *at(u + v * 0.95, s * 0.235), 1.16, 0.71, 0.037, 0.79, black, ang)
                g.add(p, *at(u + v * 0.95, s * 0.26), 1.34, 0.57, 0.02, 0.26, "paint#bbdabe!0.02", ang)
                for j in range(4):
                    g.add(p, *at(u + v * 0.95 + (j - 1.5) * 0.135, s * 0.27), 1, 0.11, 0.02, 0.075, brass, ang)
            if gas:
                for j in range(10):

                    def tube(i):
                        return (*at(u + v * (1.32 + 0.5 * sin(i * pi / 10)), 0), 1.27 - i * 0.08)

                    g.rod(p, tube(j), tube(j + 1), 0.027, black, 5)
        g.add(p, x, y, 0.04, 3.68, 1.11, 0.27, stone, ang, 0.07)
        g.light(x, y, top - 0.68, "d5edff", 355, 9, 0.02, cap)
    g.mark("Canopy " + str(len(g.places)), *center)


def build(folder):
    g = Site(folder)
    code = folder.name[6:]
    brand, color, mat, light, post = shop[code]
    gas = code in ("exxen", "stripes")
    ring = g.footprints[0]
    z = 0.144
    h = g.info["eave"]
    if code == "drive":
        ring = [(-3.25, 13.34), (3.14, 13.34), (3.14, -13.48), (-3.25, -13.48)]
        for x in [-5.53, 5.51]:
            canopy(g, [(x - 2.23, -17.4), (x + 2.23, -17.4), (x + 2.23, 17.4), (x - 2.23, 17.4)], color, False)
    if len(g.footprints) > 1 and code != "burger":
        canopy(g, g.footprints[1], color, gas)
    if sum(a[0] * b[1] - a[1] * b[0] for a, b in zip(ring, ring[1:] + ring[:1])) > 0:
        ring = ring[::-1]
    ring_slab(g, ring, z, z - g.base, tile, "floor", 0)
    ring_slab(g, ring, h + 0.2, 0.2, roof, "roof", 1)
    edges = list(zip(ring, ring[1:] + ring[:1]))
    door_edges = [max(range(len(edges)), key=lambda i: s * (edges[i][1][0] - edges[i][0][0])) for s in [1, -1]]
    for j, (A, B) in enumerate(edges):
        L = math.dist(A, B)
        a = atan2(B[1] - A[1], B[0] - A[0])
        count = max(1, round(L / 3.28))
        for i in range(count):
            P, Q = [tuple(u + (v - u) * k / count for u, v in zip(A, B)) for k in [i, i + 1]]
            x, y = [(u + v) / 2 for u, v in zip(P, Q)]
            door = j in door_edges and i == count // 2
            window = L / count > 1.3 and (cos(a) > 0.12 or abs(cos(a)) < 0.2 and i % 3 != 2)
            p = g.bay(
                "Entrance" if door else "bay",
                P,
                Q,
                z,
                h - z,
                mat,
                "door" if door else "window" if window else "",
                sill=0.58,
                top=h - 0.55,
            )
            for t, d, H, m in [
                (h - 0.2, 0.31, 0.28, color),
                (h + 0.15, 0.38, 0.37, white),
                (h + 0.39, 0.44, 0.13, black),
            ]:
                g.add(p, x, y, t, L / count, d, H, m, a)
            if door:
                g.rect("stoop", x - sin(a) * 0.84, y + cos(a) * 0.84, z, 2.6, 2, 0.59, stone, a=a)
                g.add(p, x - sin(a) * 0.87, y + cos(a) * 0.87, h - 0.34, 3.61, 2, 0.22, color, a, 0.04)
                g.light(x - sin(a) * 1.23, y + cos(a) * 1.23, h - 0.64, light, 188, 7, 0.065, p)
                if j == door_edges[0]:
                    g.add(p, x, y, h + 0.94, 5.88, 0.36, 1.43, navy, a, 0.06)
                    g.label(p, brand, x - sin(a) * 0.22, y + cos(a) * 0.22, h + 0.98, 5.39, 0.69, color, a + pi)
            if not door and i % 2 == 0 and window:
                g.add(
                    p,
                    x,
                    y,
                    0.43,
                    L / count,
                    0.31,
                    0.51,
                    "brickRed#9b4438" if code == "chicken" else "ledgestone#9a8469",
                    a,
                )
        g.far.append(
            (
                (min(A[0], B[0]) - 0.1, min(A[1], B[1]) - 0.1, 0),
                (max(A[0], B[0]) + 0.1, max(A[1], B[1]) + 0.1, h + 0.28),
                mat,
            )
        )
    for side in [-1, 1]:
        u, v = post[0] + side * 8.61, post[1] - 1.6
        pole = g.block("lamp", u, v, g.base - 0.25, 0.17, 0.17, 7.76, steel, "steelColumn")
        g.add(pole, u, v, 6.96, 0.57, 0.69, 0.095, cool)
        g.light(u, v, 6.78, "ffdfb3", 1380, 18, 0.03, pole)
    p = g.sign(
        *post,
        brand,
        color,
        12.9 if code == "burger" else 9.7,
        face=navy if code == "drive" else "paint#ffeeca!0.024",
        light=light,
    )
    x, y = post
    if gas:
        g.add(p, x, y, 7.29, 3.85, 0.46, 2.64, "paint#324774")
        for j in [0, 1]:
            g.label(
                p, ["2.89", "3.09"][j], x, y - 0.27, 7.81 - j, 2.86, 0.84, ["paint#ff5349!0.12", "paint#69ef88!0.12"][j]
            )
        for j in [0, 1]:
            g.label(
                p,
                ["2.89", "3.09"][j],
                x,
                y + 0.27,
                7.81 - j,
                2.86,
                0.84,
                ["paint#ff5349!0.12", "paint#69ef88!0.12"][j],
                pi,
            )
        for q in [-1, 1]:
            g.add(p, x + q * 1.93, y, 4.58, 0.14, 0.21, 9.6, white)
            g.add(p, x, y + q * 0.25, 8.56, 3.9, 0.11, 0.17, red)
    if code == "burger":
        for q in [-1, 1]:
            g.rod(p, (x - 3.1, y + 0.42 * q, 13.54), (x + 2.76, y + 0.42 * q, 14.15), 0.12, "paint#ffc83c!0.12")
            g.rod(p, (x + 1.74, y + 0.42 * q, 14.04), (x + 3.4, y + 0.42 * q, 14.23), 0.48, "paint#ffc83c!0.12", 6, 0.025)
    if code == "chicken":
        canopy(g, [(12, -7), (16, -7), (16, 10), (12, 10)], red, False)
    # Each shop has a pass behind its counter and a second way around the till.
    for j in range(3):
        x, y = [-1.91, j * 2.7 - 3] if code == "drive" else [-5.8 + j * 2.38, 0]
        w, d = (0.87, 2.59) if code == "drive" else (2.31, 0.87)
        p = g.block("till", x, y, z, w, d, 1.01, wood, "studSiding", "partition", inside=1)
        g.add(p, x, y, 1.2, w + 0.11, d + 0.11, 0.092, steel, bevel=0.03)
        g.add(p, x, y, 1.47, 0.53, 0.26, 0.44, black, bevel=0.022)
        g.add(p, x, y + 0.14, 1.5, 0.46, 0.04, 0.23, "paint#95d8de!0.025")
        if code == "coffee":
            for k in range(6):
                g.rod(
                    p,
                    (x - 0.87 + k * 0.29, y + 0.32, 1.24),
                    (x - 0.87 + k * 0.29, y + 0.32, 1.47),
                    0.068,
                    white,
                    10,
                    0.082,
                )
        if not gas and code != "drive":
            for k in [0, 1]:
                u, v = x + 8.25, y + 2.3 + 2.61 * k
                if code == "chicken" and u > 9:
                    continue
                t = g.block("table", u, v, z, 0.29, 0.29, 0.75, steel, "woodPost", "partition", inside=1)
                g.add(t, u, v, 0.93, 1.38, 0.9, 0.08, oak, bevel=0.03)
                for s in [-1, 1]:
                    g.add(t, u, v + 0.81 * s, 0.46, 1.4, 0.47, 0.61, navy, bevel=0.035)
                    g.add(t, u, v + 1.01 * s, 0.85, 1.4, 0.12, 0.79, red, bevel=0.04)
        if gas:
            u = 3.54
            p = g.block("cold case", u, j * 2.07 - 2, z, 1.07, 1.99, 1.86, black, "metalSheet", "partition", inside=1)
            for k in range(4):
                g.add(p, u - 0.51, j * 2.07 - 2, 0.51 + k * 0.4, 0.3, 1.94, 0.045, steel)
                for l in range(9):
                    g.add(
                        p,
                        u - 0.54,
                        j * 2.07 - 2.84 + l * 0.21,
                        0.69 + k * 0.4,
                        0.23,
                        0.18,
                        0.26,
                        [brass, red, white, navy][k],
                    )
    for j in [-1, 1]:
        t = g.block("extract", j * 1.8, 1, h + 0.2, 1.61, 1.82, 1.23, steel, "metalSheet", "column", 2)
        for k in range(9):
            g.add(t, j * 1.8, 1.94, h + 0.41 + k * 0.09, 1.39, 0.08, 0.04, black)
        g.add(t, j * 1.8, 1, h - 0.09, 1.39, 0.34, 0.066, cool, inside=True)
        for k in [-1, 1]:
            g.add(t, j * 1.86, 1 + k * 3.14, h - 0.076, 1.62, 0.32, 0.091, cool)
            g.light(j * 1.86, 1 + k * 3.14, h - 0.28, "ffdaac", 214, 7, 0.019, t)
    g.mark("Dining or sales floor", 1, 2, z)
    g.mark("Till", -1, 0, z)
    for j in door_edges:
        A, B = edges[j]
        n = max(1, round(math.dist(A, B) / 3.28))
        x, y = [u + (v - u) * (n // 2 + 0.5) / n for u, v in zip(A, B)]
        a = atan2(B[1] - A[1], B[0] - A[0])
        g.route((x - sin(a) * 1.32, y + cos(a) * 1.32, z), (x + sin(a) * 1.2, y - cos(a) * 1.2, z))
    g.notes = [
        "Survey footprint. Unseen elevations, interiors, sign height, lighting and equipment positions are estimated."
    ]
    if code == "coffee":
        g.notes += [
            "The mapped doughnut shop is used for coffee service. The adjacent therapy tenant is not partitioned."
        ]
    from lot import lot

    lot(g, code, color)
    g.save()
