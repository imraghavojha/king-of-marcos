"""How a building asks for plants. It says what grows where, and the vegetation draws it: real leaves, wind, damage, levels of detail.

    from planting import Bed
    bed = Bed(ORIGIN, YAW)                     # the same origin and yaw as in hero.json
    bed.put("myrtle", x, y, z, size=1.7)       # model axes: x right, y ahead, z up. z is the height of the soil there
    bed.hedge((x0, y0), (x1, y1), z, width=0.7, height=0.85)
    bed.save(Path(__file__).parent)            # writes plants.json next to model.py

Then `node tools/models/vegetation/planted.mjs` puts every plants.json into assets/built/vegetation. It takes two seconds and can be run
again at any time: it first takes out what it put in the last time.

Names: myrtle, liveoak, elm, sapling (trees), hedge, box, yaupon, nandina, rosemary, shrub, palmetto, border (monkey grass), bunchgrass,
weed, ivy, pear, agave, pansy, drift (blown leaves), mulch, soil. `size` 1 is the natural size of the plant, `tall` stretches the height only.
"""
import json
import math
import random
from pathlib import Path

NAMES = {"myrtle", "liveoak", "elm", "sapling", "hedge", "box", "yaupon", "nandina", "rosemary", "shrub", "palmetto", "border",
         "bunchgrass", "weed", "ivy", "pear", "agave", "pansy", "drift", "mulch", "soil"}


class Bed:
    def __init__(self, origin, yaw, seed=1):
        self.origin, self.yaw, self.rows, self.random = tuple(origin), yaw, [], random.Random(seed)

    def put(self, name, x, y, z, turn=None, size=1.0, tall=1.0, pick=None):
        """`turn` in radians counter-clockwise, chance if left out. `pick` chooses the variant, chance if left out."""
        if name not in NAMES:
            raise ValueError(f"No plant called {name}. There are: {', '.join(sorted(NAMES))}")
        r = self.random
        turn, pick, seed = r.uniform(0, math.tau) if turn is None else turn, r.randrange(1 << 16) if pick is None else pick, r.random()
        c, s = math.cos(self.yaw), math.sin(self.yaw)
        ox, oy, oz = self.origin
        self.rows.append([name, round(ox + x * c - y * s, 3), round(oy + z, 3), round(oz - x * s - y * c, 3), round((turn + self.yaw) % math.tau, 3),
                          round(size, 3), round(size * tall, 3), round(seed, 4), pick])

    def hedge(self, a, b, z, width=0.7, height=0.85, gaps=0.04):
        """A clipped hedge from a to b. One piece per 0.8 m, no two alike; `gaps` is the share of pieces that died."""
        length, r = math.dist(a, b), self.random
        n, along = max(1, round(length / 0.8)), math.atan2(b[1] - a[1], b[0] - a[0])
        for i in range(n):
            t = (i + 0.5) / n
            if n > 3 and r.random() < gaps:
                continue
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            h = z(x, y) if callable(z) else z
            self.put("hedge", x, y, h, along + (math.pi if r.random() < 0.5 else 0), width / 0.7, height / 0.85 * 0.7 / width * r.uniform(0.94, 1.06))
            if i % 2 == 0:
                side = r.choice((-1, 1))
                self.put("drift", x - math.sin(along) * side * width * 0.55, y + math.cos(along) * side * width * 0.55, h, along, r.uniform(0.6, 0.9))

    def save(self, folder):
        (Path(folder) / "plants.json").write_text("[\n" + ",\n".join(json.dumps(r) for r in self.rows) + "\n]\n")
        return len(self.rows)
