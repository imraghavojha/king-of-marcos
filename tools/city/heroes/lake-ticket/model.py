from pathlib import Path
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "strip-kit"))
from kit import *

g = Site(here)
for slab in g.slab(-4.72, -7.9, 4.62, 7.9, 0.12):
    w, d, h = slab["size"]
    slab["size"] = [w + 0.005, d + 0.005, h]
list(g.slab(-4.98, -8.17, 4.95, 8.17, 3.42, "clayTile#b96856", 1, "roof"))
for q in [-1, 1]:
    for j in range(5):
        a, b = -7.17 + 3.014 * j, -7.17 + 3.014 * (j + 1)
        p = g.bay(
            "Entrance" if j == 2 else "Exhibit",
            (4.62 * q, a),
            (4.62 * q, b),
            0.12,
            3.11,
            cream,
            "door" if j == 2 else "window",
            frame="paint#705043",
            sill=0.91,
            top=2.6,
        )
        if j == 2:
            g.rect("apron", 5.22 * q, 0.365, 0.12, 2.28, 2.78, 0.63, stone)
            g.add(p, 5.1 * q, 0, 2.96, 1.56, 4.03, 0.22, "clayTile#ac5447")
            g.add(p, 5.1 * q, 0, 2.81, 0.26, 1.39, 0.07, warm)
            g.light(5.1 * q, 0, 2.67, "ffbb83", 88, 5, 0.04, p)
    for u, v in span(-4.62, 4.62, 3.4):
        g.bay(
            "Return",
            (u, 7.9 if q > 0 else -7.17),
            (v, 7.9 if q > 0 else -7.17),
            0.12,
            3.11,
            cream,
            "window",
            sill=1.96,
            top=2.54,
        )
    p = g.block("counter", 0, q * 3.4, 0.12, 5.08, 0.76, 1, wood, "studSiding", "partition", inside=1)
    g.add(p, 0, q * 3.4, 1.13, 5.22, 0.89, 0.09, oak, bevel=0.035)
    g.add(p, 0, q * 3.4, 1.33, 0.51, 0.44, 0.34, black)
g.mark("Exhibition ticket desk", 0, 2.8, 0.12)
g.route((-6, 0.36, 0), (0, 0.36, 0.12), (6, 0.36, 0.03))
g.notes = [
    "The survey does not distinguish the two ticket/restroom buildings. This upper one is treated as the ticket counter."
]
g.far = [((-4.7, -8, 0), (4.7, 8, 3.44), cream)]
g.save()
