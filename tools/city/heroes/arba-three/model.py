"""Arba building 3. The generator is ../arba/block.py. python3 tools/city/heroes/arba-three/model.py"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "arba"))
import fronts  # noqa: E402
import ways  # noqa: E402
from block import Block, plain, snap  # noqa: E402

ring = snap([tuple(p) for p in json.loads((HERE / "hero.json").read_text())["footprints"][0]])
NORTH, SOUTH = (3.79, 10.8), (-10.63, -3.95)
b = Block(HERE, ring, 4, 2, (NORTH, SOUTH))
b.bands = {
    -1: [((-31.4, -18.3), -21.3), ((-18.3, -5.6), -13.0), ((-5.6, NORTH[0]), -2.0), (NORTH, 0), ((NORTH[1], 18.3), 14.0), ((18.3, 31.4), 21.3)],
    1: [((-31.4, -18.3), -21.3), ((-18.3, SOUTH[0]), -13.0), (SOUTH, 0), ((SOUTH[1], 5.0), 0.8), ((5.0, 18.3), 11.0), ((18.3, 31.4), 21.3)],
}
# Mission 1 runs through the court from the west garden door to the wall in the middle of the far side, which is knocked open: nothing may stand on that line.
# Where the stones hit and the wing burns: x, y, z, how far it reaches
b.damage = ((-3.85, 21.0, 5.0, 27.0), (10.0, 13.0, 8.0, 20.0))
b.dim = (0,)
b.garden_lamp = "west"
b.garden_trees = ((-4.4, -4.6), (4.4, -4.6))
b.garden_beds = ((6.6, -5.4, ("yaupon", "box", "box", "nandina", "yaupon")), (6.8, 4.6, ("nandina", "nandina", "box")), (-6.6, -5.4, ("box", "yaupon", "nandina")))
b.open = {(0, -1, 1), (0, -1, 4), (0, 1, 1), (0, 1, 4), (1, -1, 2), (1, 1, 3)}

def carports():
    import grounds as g
    for i, (p, q) in enumerate([((3590.6, -338.6), (3617.0, -311.4))]):
        a, c = b.local(*p), b.local(*q)
        g.carport(b, f"carport{i}", a, c)
        b.mark("Outside", f"Carport {i + 1} of building {b.info['name'][-1]}, middle", (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, b.ground((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), "open roof on steel posts")


b.run(b.shell, b.skirts, b.floors, b.well, b.corridors, b.stairs, b.ramps, b.roof, b.corridor_lamps, b.furnish, lambda: ways.corridors(b), lambda: ways.stair_halls(b), lambda: ways.dress_ways(b), lambda: fronts.build(b), lambda: fronts.wreck(b), carports, b.finish)
