"""Outdoor Center and riverside public works."""

from pathlib import Path
import sys

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here.parent / "strip-kit"), str(here)]
from kit import *

g = Site(here)
D = g.add
brick = "brickTan#ac8764"
clay = "clayTile#9b5149"
list(g.slab(-14.17, -10.61, 14.17, 10.61, 0.16, "tileFloor#c48e7c"))
for j in range(8):
    l = -14.16 + j * 3.54
    x = l + 1.77
    if j != 6:
        p = g.bay(
            "Service door" if j in [1, 5] else "Rental window",
            (l, 6.8),
            (l + 3.54, 6.8),
            0.16,
            2.96,
            brick,
            "door" if j in [1, 5] else "pass" if j in [2, 3] else "window",
            sill=1.05,
            top=2.23,
            width=2.48,
        )
        if j in [2, 3]:
            D(p, x, 6.89, 1.19, 2.89, 0.8, 0.12, stone, bevel=0.025)
        if j == 4:
            D(p, x, 6.948, 2.605, 3.36, 0.065, 0.47, cream)
            g.label(p, "OUTDOOR CENTER", x, 7.01, 2.605, 3.15, 0.29, black, pi)
    p = g.block("arcade", l, 10.26, 0.16, 0.48, 0.48, 3.02, brick, "brick")
    D(p, l, 10.26, 3, 0.59, 0.59, 0.24, cream)
    D(p, x, 10.26, 3.06, 3.54, 0.41, 0.24, cream)
    if j % 2 == 0:
        D(p, x, 8.45, 3.03, 0.37, 0.37, 0.11, warm)
        g.light(x, 8.45, 2.88, "ffcf9b", 82, 6, 0.03, p)
    if j == 7:
        end = g.block("grille post", 14.16, 10.26, 0.16, 0.48, 0.48, 3.02, brick, "brick")
        for k in range(22):
            D(end, l + 0.25 + k * 0.144, 10.21, 1.59, 0.016, 0.025, 2.75, steel)
            D(end, x, 10.21, 0.29 + k * 0.124, 3.1, 0.025, 0.016, steel)
    g.bay(
        "Yard gate" if j in [1, 6] else "Yard vent",
        (l + 3.54, -10.5),
        (l, -10.5),
        0.16,
        2.97,
        brick,
        "door" if j in [1, 6] else "window",
        sill=1.84,
        top=2.45,
    )
    if j in [1, 5, 6]:
        g.rect("porch", x, -11.15, 0.16, 3, 1.62, 0.67, stone)
    if j in [0, 3, 4, 7]:
        p = g.block("canoe rack", x, -3.2, 0.16, 1.08, 6.24, 0.29, wood, "woodPost", "partition", inside=1)
        for q in [-1, 1]:
            D(p, x, -3.2 + 2.47 * q, 1.57, 0.16, 0.16, 2.67, steel)
            for k in range(3):
                D(p, x, -3.2 + 2.47 * q, 0.56 + k * 0.79, 1.55, 0.15, 0.12, steel)
        for k in range(3):
            for t in range(-5, 6):
                D(
                    p,
                    x,
                    -3.2 + t * 0.52,
                    0.77 + k * 0.79 + 0.0025 * t * t,
                    1.1 - 0.029 * t * t,
                    0.54,
                    0.36,
                    [red, brass, navy][k],
                    bevel=0.098,
                )
for q in [-1, 1]:
    for a, b in span(-10.52, 6.8, 3.6):
        g.bay("Return", (q * 14.12, a), (q * 14.12, b), 0.16, 2.94, brick, "door" if a < 0 < b else "")
# Mitred planes on a horizontal soffit. Each pitch is clipped to the ridge.
for p in g.slab(-14.91, -11.34, 14.91, 11.34, 3.34, cream, 1, "roof", 4.5):
    x, y, _ = p.location
    # drive the hips from the same ridge function so adjacent tiles share edges
    w, d, t = p["size"]
    shape = [(x + i * w / 2, y + j * d / 2) for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    for K in range(4):
        pts = shape[:]

        def plane(k, a, b):
            return [14.91 - a, 14.91 + a, 11.34 - b, 11.34 + b][k]

        for k in range(4):
            if k == K:
                continue
            new = []
            for A, B in zip(pts, pts[1:] + pts[:1]):
                m, n = [plane(K, *v) - plane(k, *v) for v in [A, B]]
                if m <= 0:
                    new.append(A)
                if (m < 0 < n) or (n < 0 < m):
                    new.append(tuple(u + (v - u) * m / (m - n) for u, v in zip(A, B)))
            pts = new
        if len(pts) < 3:
            continue
        vs = [(u - x, v - y, 0.125 + 0.318 * plane(K, u, v)) for u, v in pts]
        mesh = bpy.data.meshes.new("hip")
        mesh.from_pydata(vs, [], [list(range(len(vs)))])
        mesh.materials.append(g.material(clay))
        g._object("tiles", mesh, p)
for x0, x1 in span(-15, 15, 4):
    D(p, (x0 + x1) / 2, 11.34, 3.29, x1 - x0, 0.24, 0.21, clay)
for a, b in span(-14.19, 14.19, 4.4):
    g.rect("paved apron", (a + b) / 2, 12.57, 0.145, b - a, 3.94, 0.48, "tileFloor#c79175")
g.mark("Breezeway", 8.84, 7.4, 0.16)
g.mark("Paddle hire", -3.4, 4.7, 0.16)
g.route((-8.85, 12, 0), (-8.85, 8, 0.16), (-8.85, -11, 0.16))
g.far = [
    ((-14, -10, 0), (14, 10, 3.3), brick),
    ((-14, -10, 3.3), (14, 10, 4.6), clay),
    ((-8, -5, 4.6), (8, 5, 6.32), clay),
]
g.notes = [
    "Buff piers, the hipped roof, grilles and recessed service counter follow the public view. The service elevation bearing, rental equipment, interiors and stage position are estimates."
]
from park import landscape

landscape(g)
g.save()
