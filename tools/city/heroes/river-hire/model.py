from pathlib import Path
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "strip-kit"))
from kit import *

g = Site(here)
list(g.slab(-4, -6.74, 4, 6.74, 0.19))
for q in [-1, 1]:
    for l, r in span(-4, 4, 3.1):
        g.bay(
            "Rental door" if l < 0 < r else "End vent",
            (l, 6.71 * q),
            (r, 6.71 * q),
            0.19,
            3.57,
            "brickTan#ad8663",
            "door" if l < 0 < r else "window",
            sill=1.63,
        )
    g.rect("Apron", 0, 7.34 * q, 0.19, 2.8, 1.56, 0.71, stone)
    for l, r in span(-6.7, 6.7, 3.5):
        p = g.bay("Equipment", (4 * q, l), (4 * q, r), 0.19, 3.57, "brickTan#ad8663")
        for k in range(6):
            y = l + 0.35 + 0.53 * k
            if q < 0:
                g.add(p, 3.72 * q, y, 1.5, 0.06, 0.055, 2.2, oak, inside=True)
                g.add(p, 3.72 * q, y, 0.74, 0.07, 0.28, 0.72, brass, bevel=0.032, inside=True)
            else:
                for s in [-1, 1]:
                    g.add(p, 3.71, y + 0.111 * s, 1.53, 0.24, 0.205, 0.74, red, bevel=0.05, inside=True)
                for h in [1.35, 1.57]:
                    g.add(p, 3.57, y, h, 0.04, 0.46, 0.05, black, inside=True)
        cap = g.rect(
            "pitch",
            q * 2.21,
            (l + r) / 2,
            4.56,
            r - l,
            4.79,
            0.21,
            "clayTile#bb7060",
            "roof",
            1,
            "trussTile",
            -q * pi / 2,
            tilt=0.386,
        )
        if q > 0:
            g.add(cap, 0, (l + r) / 2, 3.54, 0.36, 1.52, 0.08, cool)
            g.light(0, (l + r) / 2, 3.46, "ffe7c8", 102, 5, 0.02, cap)
    # Gable infill.
    for j in range(16):
        x = -3.75 + 0.5 * j
        h = 1.61 - 0.396 * abs(x)
        g.add(p, x, q * 6.72, 3.71 + h / 2, 0.51, 0.22, h + 0.08, cream)
g.mark("Paddles", -3, 0, 0.19)
g.mark("Lifejackets", 3, 0, 0.19)
g.route((0, -7.91, 0.19), (0, 7.91, 0.19))
g.far = [((-4, -6.74, 0), (4, 6.74, 4.39), cream)]
g.notes = ["Building 980 is separate. The equipment hire function and all elevations are guessed."]
g.save()
