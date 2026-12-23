"""1929 hotel, terraces and the spring exhibit."""

from pathlib import Path
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "strip-kit"))
from kit import *

g = Site(here)
D = g.add
sand = "paint#e4d29e@0.01"
lip = "clayTile#be5145@0.09"
cream = "paint#eadfbe@0.02"
rail = "paint#e3e2da@0.08"
recess = "plaster#9e8762"
F = 0.23


def balustrade(p, x, y, z, w):
    for t in [0.075, 0.71]:
        D(p, x, y, z + t, w, 0.23, 0.13, sand)
    for j in range(11):
        D(p, x + (j - 5) * w / 11, y, z + 0.38, 0.135, 0.19, 0.61, sand)


def railing(p, x, y, z, w):
    for h in [0.16, 0.97]:
        D(p, x, y, z + h, w, 0.047, 0.048, rail)
    for j in range(16):
        D(p, x + (j - 7.5) * w / 16, y, z + 0.55, 0.022, 0.026, 0.9, rail)


# A raised sill along the uphill wall conceals the grade change.
for s in [0, 1]:
    Z = F + 3.43 * s
    for i in range(19):
        l = -28.66 + i * 3.2
        r = l + 3.2
        x = l + 1.6
        front = 6.03 if i in [8, 9] else 3.82
        for u, v in [(-6.16, -2.9), (-2.9, 0.42), (0.42, front)]:
            g.rect(
                "hall floor",
                x,
                (u + v) / 2,
                Z,
                r - l,
                v - u,
                0.23 if s else 1.4,
                "woodFloor#a4724d" if s else "tileFloor#bdab8b",
                s=s,
            )
            if s:
                g.rect("roof", x, (u + v) / 2, Z + 3.43, r - l, v - u, 0.23, "gravelRoof#a37566", "roof", 2)
        door = not s and i in [1, 8, 9, 17]
        p = g.bay(
            "Terrace entry" if door else "Lake window",
            (l, front),
            (r, front),
            Z,
            3.2,
            sand,
            "door" if door else "window",
            s,
            rail,
            sill=0.48 if s else 0.77,
            top=2.89 if s else 2.62,
            bars=(2, 1),
            width=2.56,
        )
        D(p, x, front + 0.139, Z + 2.961, 3.16, 0.092, 0.097, cream)
        D(p, l, front + 0.135, Z + 1.58, 0.35, 0.31, 3.22, sand, bevel=0.024)
        D(p, l, front + 0.16, Z + 2.95, 0.54, 0.38, 0.14, cream)
        D(p, x, front + 0.22, Z + 3.17, 3.2, 0.68, 0.16, lip)
        if not door:
            D(p, x, front + 0.19, Z + (0.48 if s else 0.74), 2.78, 0.4, 0.106, rail)
            for q in [-1, 1]:
                D(p, x + q * 1.306, front + 0.156, Z + 1.7, 0.11, 0.16, 2.39 if s else 1.95, rail)
            for q in [-1, 0, 1]:
                u = x + q * 0.853
                D(
                    g.last_leaf,
                    u,
                    front + 0.064,
                    Z + 1.69,
                    0.803,
                    0.04,
                    2.31 if s else 1.78,
                    ["paint#6894b0@0.02!0.032", "paint#7b9faf@0.02!0.028", "paint#5d7890@0.02!0.02"][(q + i) % 3],
                )
                D(g.last_leaf, u, front + 0.101, Z + 2.29, 0.83, 0.082, 0.048, rail)
                D(g.last_leaf, u + 0.398, front + 0.073, Z + 1.68, 0.058, 0.13, 2.35 if s else 1.86, rail)
        if not s and 5 <= i <= 12:
            D(p, x, 5.27, Z + 3.021, 3.21, 3.71, 0.18, cream)
            D(p, x, 7.08, Z + 3.05, 3.21, 0.43, 0.27, lip)
            D(p, x, 7.29, Z + 3.16, 3.21, 0.07, 0.062, "paint#aa4e3f")
            D(p, x, 7.17, Z + 2.91, 3.21, 0.31, 0.107, rail)
            D(p, l, 6.49, Z + 1.46, 0.29, 0.32, 2.92, sand)
            for h, t in [(0.24, 0.46), (2.66, 0.45), (2.835, 0.59)]:
                D(p, l, 6.49, Z + h, t, t, 0.18, cream)
            for side in [-1, 1]:
                for k in range(5):
                    D(p, l + side * (0.23 + 0.071 * k), 6.49, Z + 2.6 + k * 0.057, 0.085, 0.32, 0.287 - k * 0.04, sand)
            if i % 2:
                D(p, x, 6.34, 3.08, 0.32, 0.32, 0.146, warm)
                g.light(x, 6.34, 2.92, "ffda9b", 105, 6, 0, p)
        if not s and i in [8, 9]:
            D(p, x, front + 0.17, Z + 2.801, 3.18, 0.27, 0.228, lip)
            D(p, x, front + 0.31, Z + 2.68, 3.21, 0.093, 0.067, cream)
            D(p, x, front + 0.17, Z + 2.435, 2.42, 0.13, 0.241, "paint#577582")
            for side in [-1, 1]:
                D(p, x + 0.89 * side, front + 0.197, Z + 2.49, 0.058, 0.13, 0.31, rail)
        if s or i % 4 == 1:
            for k in range(11):
                u = l + 0.14 + 0.289 * k
                g.rod(p, (u, front + 0.19, Z + 3.3), (u, front + 0.61, Z + 3.17), 0.083, lip, 5)
        if door:
            D(p, x, front + 0.77, Z + 2.87, 3.2, 1.71, 0.2, cream)
            g.light(x, front + 0.7, Z + 2.64, "ffb26b", 62, 6, 0.025, p)
        if i in [8, 9]:
            end = l if i == 8 else r
            wing = g.bay("Return", (end, 3.82), (end, 6.03), Z, 3.2, sand, "", s)
            D(wing, end, 4.91, Z + 1.63, 0.36, 1.45, 1.74, rail)
            D(wing, end, 4.91, Z + 1.63, 0.39, 1.36, 1.66, "paint#688391")
            D(wing, end, 4.91, Z + 1.63, 0.405, 0.057, 1.69, cream)
            D(wing, end, 4.91, Z + 2, 0.405, 1.38, 0.054, cream)
        if i in [1, 5, 12, 17]:
            D(p, x, front - 1.25, Z + 3.12, 1.42, 0.47, 0.069, warm)
            g.light(x, front - 1.25, Z + 2.98, "ffca8d", 92, 6, 0, p)
        back = g.bay(
            "Upper path" if s and i in [8, 9] else "Hill window",
            (r, -6.12),
            (l, -6.12),
            Z,
            3.2,
            sand,
            "door" if s and i in [8, 9] else "window" if s else "",
            s,
            rail,
            sill=1.02,
            top=2.64,
        )
        if not s:
            D(back, x, -4.39, 1.68, 3.2, 3.52, 3.33, "ashlar#9c895f")
        if s:
            cap = g.wall(
                "Coping", (l, front), (r, front), Z + 3.43, Z + 3.82, "brick", sand, cream, 0.38, 2, kind="parapet"
            )
            if i in [0, 1, 5, 6, 11, 12, 17, 18]:
                balustrade(cap, x, front, Z + 3.82, 3.2)
            else:
                D(cap, x, front, Z + 4.18, 3.2, 0.36, 0.74, sand)
            D(cap, x, front, Z + 4.6, 3.22, 0.48, 0.14, cream)
            D(cap, l, front, Z + 4.19, 0.39, 0.51, 1.18, cream)
            if i in [8, 9]:
                for k in range(3):
                    D(cap, x + (0.31 if i == 8 else -0.31) * k, front, 8.47 + k * 0.29, 3.21 - 0.59 * k, 0.49, 0.31, sand)
                if i == 8:
                    g.label(cap, "SPRING LOKE HALL", 0.14, front + 0.32, 8.42, 5.67, 0.39, navy, pi)
    for x0, x1, y0, y1, side in [(-34.11, -28.66, -2.39, 5.31, -1), (32.14, 34.56, -4.8, -2.08, 1)]:
        x = x0 if side == -1 else x1
        g.rect("wing", (x0 + x1) / 2, (y0 + y1) / 2, Z, x1 - x0, y1 - y0, 1.29 if not s else 0.23, tile, s=s)
        for a, b in [((x0, y1), (x1, y1)), ((x1, y0), (x0, y0)), ((x, y0), (x, y1))]:
            g.bay("End glass", a, b, Z, 3.23, sand, "window", s, rail, bars=(3, 1))
        for l, r in [(-6.16, y0), (y1, 3.82)]:
            if r > l:
                g.bay("Shear wall", (x1 if side < 0 else x0, l), (x1 if side < 0 else x0, r), Z, 3.22, sand, "", s)
        if s:
            g.rect("wing roof", (x0 + x1) / 2, (y0 + y1) / 2, Z + 3.43, x1 - x0, y1 - y0, 0.25, lip, "roof", 2)
    for x in [-20, 11, 23]:
        for l, r in [(-2.61, -1.14), (1.1, 3.8)]:
            p = g.wall("Exhibit divider", (x, l), (x, r), Z, Z + 3.2, "drywall", cream, cream, 0.14, s, kind="partition")
            p["inside"] = 1
# Stepped central roof head and flanking clay-tile eaves.
p = g.block("stair head", 0.71, 1.15, 7.09, 5.52, 3.74, 3.31, sand, "brick", "wall", 3)
D(p, 0.71, 1.15, 10.47, 5.91, 4.17, 0.2, lip)
for i in range(3):
    D(p, 0.71, 2.94, 10.69 + 0.32 * i, 5.41 - i * 1.22, 0.34, 0.35, cream)
for x in [4, 23]:
    for j in range(22):
        top = F - (j + 1) * 0.175
        y = 7.12 + 0.355 * j
        step = g.rect("limestone step", x, y, top, 3.08, 0.355, 4.9 - 0.175 * j, "ashlar#c9bea0", "stair")
        if j % 2 == 0:
            for side in [-1, 1]:
                u = x + side * 1.5
                D(step, u, y, top + 0.5, 0.056, 0.056, 0.98, rail)
                g.rod(step, (u, y, top + 1), (u, y + 0.71, top + 0.65), 0.043, rail)
    g.mark("Boat stair " + str(x), x, 7, F)
for l, r in span(-29, 32, 3.5):
    x = (l + r) / 2
    p = g.rect("retaining terrace", x, 5.41, F, r - l, 3.08, 5.5, "ashlar#c4b48f")
    D(p, x, 6.975, F - 0.16, r - l, 0.25, 0.31, sand)
    D(p, x, 6.985, F - 1.17, r - l, 0.23, 0.115, rail)
    D(p, l, 6.93, F - 1.28, 0.26, 0.27, 2.5, sand)
    if min(abs(x - 4), abs(x - 23)) > 3.1:
        railing(p, x, 6.91, F, r - l)
for l, r in span(-18, 29, 3.8):
    x = (l + r) / 2
    p = g.rect("landing", x, 16.11, -3.62, r - l, 2.73, 0.32, "planks#867564", b="woodFloor")
    D(p, x, 17.49, -3.86, r - l, 0.22, 0.39, "planks#544637")
    for side in [-1, 1]:
        D(p, x, 16.11 + side * 1.14, -5.44, 0.25, 0.25, 4.53, wood)
        D(p, x, 16.11 + side * 1.14, -3.17, 0.31, 0.31, 0.12, rail)
# The uphill grade breaks through the centre. Seat four broad treads on it.
for i in range(5):
    h = 0.455 + i * 0.192
    g.rect("lobby tier", 0, 1.18 - 0.81 * i, h, 10.8, 0.82, h, "ashlar#c4af92", "stair")
# Discovery gallery, eroded arch and divided aquarium lights.
for side in [-1, 1]:
    p = g.block(
        "karst pier", side * 2.01, -0.49, F, 1.37, 1.65, 3.17, "fieldstone#977042", "limestone", "partition", inside=1
    )
    from refine import oval

    for j in range(12):
        w = 1.62 + 0.21 * sin(j * 1.9) + max(0, j - 7) * 0.39
        D(
            p,
            side * (2.05 - max(0, j - 7) * 0.222),
            -0.47,
            0.39 + j * 0.256,
            w,
            1.98 + 0.2 * cos(j),
            0.34,
            ["ashlar#a77646", "fieldstone#b69459", "ledgestone#83603e"][j % 3],
            0.05 * sin(j),
            0.093,
        )
        for k in range(3):
            a = side * (1.5 + 0.48 * k - max(0, j - 7) * 0.27)
            oval(
                g,
                p,
                a,
                0.466 + 0.095 * sin(j * k),
                0.37 + j * 0.259,
                0.34 + 0.11 * cos(j + k),
                0.204 + 0.103 * sin(j),
                0.182 + 0.073 * cos(k * 4 + j),
                "fieldstone#a77e53",
                j * 0.07,
                True,
                8,
            )
    for j in range(3):
        x = side * (4.01 + 2.15 * j)
        tank = g.block("aquarium", x, -2.22, F, 2.08, 0.79, 2.69, navy, "metalSheet", "partition", inside=1)
        D(tank, x, -1.79, 1.67, 1.94, 0.08, 1.47, "paint#409eb8!0.06")
        for k in range(11):
            D(tank, x - 0.89 + 0.17 * k, -1.727, 1.04, 0.087, 0.053, 0.35 + 0.17 * sin(k), "paint#486543", 0.16 * k)
        D(tank, x, -1.35, 0.83, 1.34, 0.59, 1.12, black, bevel=0.035)
        D(tank, x, -1.35, 1.42, 1.28, 0.5, 0.045, cream)
        if j == 0:
            g.light(x, -0.94, 2.14, "55c9ff", 85, 4, 0.06, tank)
for s in [-1, 1]:
    out = g.block("central display", s * 0.84, -2.37, F, 1.64, 0.35, 2.97, black, "metalSheet", "partition", inside=1)
    D(out, s * 0.84, -2.17, 2.27, 1.56, 0.082, 1.59, "paint#38b4fe!0.86")
    g.light(s * 0.84, -1.76, 2.2, "49adff", 360, 4, 0.05, out)
    g.light(s * 2.2, 1.36, 2.94, "ffbb5c", 204, 4, 0.03, out)
for q in [-1, 1]:
    g.light(q * 1.75, 1.98, 2.15, "ff982e", 521, 4.1, 0.01, out)
g.mark("Lobby", 0, 2, F)
g.mark("Exhibit", 5, 1, F)
g.mark("Dock", 4, 16, -3.62)
g.route((0.98, 6.65, F), (0.98, 2, F), (0.25, 1.12, 0.455), (0.25, -1.57, 1.22))
g.route((23, 6.69, F), (23, 14.75, -3.62), (23, 16, -3.62))
# Survey c34991, separate annex on the uphill end.
for s in [0, 1]:
    Z = s * 2.91
    g.rect("annex floor", -41, 3.2, Z, 9.72, 5.34, 0.23 if s else 2.4, tile, s=s)
    corners = [(-45.86, 5.87), (-36.14, 5.87), (-36.14, 0.53), (-45.86, 0.53)]
    for j, (a, b) in enumerate(zip(corners, corners[1:] + corners[:1])):
        g.bay("Annex", a, b, Z, 2.73, sand, "door" if not s and j % 2 == 0 else "window", s, rail, width=2.4, top=2.41)
g.rect("annex roof", -41, 3.2, 5.85, 9.98, 5.68, 0.22, lip, "roof", 2)
g.notes = [
    "Lake-facing elevation follows TPW’s 2013 view. The uphill wall follows the steep survey grade. Interior, stair count, roof head, annex and dock are estimated. No amusement rides or theatre are restored."
]
g.far = [((-32, -6, 0), (32, 4, 8.18), sand), ((-2, -2, 8), (3, 3, 11.4), cream), ((-29, 4, -4.3), (32, 7, 0.24), stone)]
sys.path.insert(0, str(here))
from moored import boats

boats(g)
g.save()
