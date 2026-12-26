"""Arba building 4. The generator is ../arba/block.py. python3 tools/city/heroes/arba-four/model.py"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "arba"))
import fronts  # noqa: E402
import ways  # noqa: E402
from block import Block, plain, snap  # noqa: E402

ring = snap(plain((30.2, 24.2, 21.0, 11.1)))  # The city drew this block without its bays
NORTH, SOUTH = (3.4, 10.05), (-10.05, -3.4)
b = Block(HERE, ring, 4, 2, (NORTH, SOUTH))
b.bands = {
    -1: [((-31.0, -18.3), -21.3), ((-18.3, -5.6), -13.0), ((-5.6, NORTH[0]), -2.0), (NORTH, 0), ((NORTH[1], 18.3), 14.0), ((18.3, 31.0), 21.3)],
    1: [((-31.0, -18.3), -21.3), ((-18.3, SOUTH[0]), -13.0), (SOUTH, 0), ((SOUTH[1], 5.0), 0.8), ((5.0, 18.3), 11.0), ((18.3, 31.0), 21.3)],
}
b.mouths = (-1,)  # Mission 1 hangs a roller shutter there, 6.4 m wide
b.open = {(0, -1, 1), (0, -1, 4), (0, 1, 1), (0, 1, 4), (1, -1, 2), (1, 1, 3)}

def carports():
    import grounds as g
    for i, (p, q) in enumerate([((3603.4, -357.6), (3617.2, -345.0))]):
        a, c = b.local(*p), b.local(*q)
        g.carport(b, f"carport{i}", a, c)
        b.mark("Outside", f"Carport {i + 1} of building {b.info['name'][-1]}, middle", (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, b.ground((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), "open roof on steel posts")


b.run(b.shell, b.skirts, b.floors, b.well, b.corridors, b.stairs, b.ramps, b.roof, b.corridor_lamps, b.furnish, lambda: ways.corridors(b), lambda: ways.stair_halls(b), lambda: ways.dress_ways(b), lambda: fronts.build(b), carports, b.finish)
