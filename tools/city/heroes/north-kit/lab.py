"""Laboratory pieces: benches, sinks, jars, microscopes. Same frame as rooms.py."""
import rooms as R
from north import *  # noqa: F401,F403

def jar(q, x, y, z, tone, r=0.05, high=0.17): q.lathe([(r, 0), (r, high * 0.8)], tone, (x, y, z), 6); q.lathe([(r * 0.8, high * 0.8), (r * 0.8, high), (0, high)], "steel#a9a48f@0.3", (x, y, z), 6)


SEEDS = ("paint#b98a3e@0.3", "paint#7a4a2c@0.3", "paint#d3c08d@0.3", "paint#4e3a2a@0.3", "paint#9a5b34@0.3", "paint#c9a765@0.3", "paint#6d6a48@0.3")


def scope(q, x, y, z, turn=0.0):
    p = R.sub(q, x, y, z, turn); p.box((-0.08, -0.12, 0), (0.08, 0.1, 0.03), DARK); p.beam((0, 0.07, 0.03), (0, 0.05, 0.3), 0.05, 0.06, "paint#d9d6c9@0.1", up=(0, 1, 0)); p.box((-0.07, -0.1, 0.12), (0.07, 0.04, 0.135), DARK); p.tube((0, -0.05, 0.16), (0, -0.02, 0.28), 0.022, "steel#a5a7a6@0.1", 6); p.tube((0, 0.0, 0.3), (0, -0.14, 0.4), 0.024, "paint#d9d6c9@0.1", 6)


def benchtop(q, w, d, high=0.9, tone="paint#3a3b38@0.15", body="planks#94734a@0.15", seed=1):
    """A laboratory bench with cupboards under a black top."""
    q.box((-w / 2, -d / 2, high - 0.04), (w / 2, d / 2, high), tone); q.box((-w / 2 + 0.03, -d / 2 + 0.06, 0.08), (w / 2 - 0.03, d / 2 - 0.04, high - 0.04), body, "z- z+"); n = max(1, round(w / 0.6))
    for i in range(n): u = -w / 2 + 0.05 + (w - 0.1) * i / n; a = (w - 0.1) / n; q.box((u + 0.02, -d / 2 + 0.045, 0.12), (u + a - 0.02, -d / 2 + 0.06, high - 0.24), "planks#a5835c@0.15", "y+ z-"); q.box((u + 0.02, -d / 2 + 0.045, high - 0.21), (u + a - 0.02, -d / 2 + 0.06, high - 0.07), "planks#a5835c@0.15", "y+ z-"); q.box((u + a / 2 - 0.05, -d / 2 + 0.02, high - 0.15), (u + a / 2 + 0.05, -d / 2 + 0.045, high - 0.13), STEEL)


def sink(q, x, y, z): q.quad((x - 0.22, y - 0.17, z + 0.002), (x + 0.22, y - 0.17, z + 0.002), (x + 0.22, y + 0.17, z + 0.002), (x - 0.22, y + 0.17, z + 0.002), "steel#6f7473@0.2", (0, 0, 1)); q.tube((x, y + 0.2, z), (x, y + 0.2, z + 0.28), 0.014, STEEL, 6); q.tube((x, y + 0.2, z + 0.28), (x, y + 0.04, z + 0.25), 0.014, STEEL, 6)
