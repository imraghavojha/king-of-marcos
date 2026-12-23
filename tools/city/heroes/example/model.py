"""A small limestone gatehouse that uses every part of the hero contract. It never ships.

/Applications/Blender.app/Contents/MacOS/Blender -b --python tools/city/heroes/example/model.py
"""

import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "buildings"))
from hero_kit import Hero  # noqa: E402

hero = Hero(HERE)
STONE, TRIM, ROOF, WOOD = "ashlar#c9b896", "concrete#d8d0bc", "clayTile#a4553a", "paint#4a3222"
W, D, H, T = 4.5, 3.0, 3.2, 0.4
BASE = hero.info["groundMin"] - hero.info["origin"][1] - 0.3

# Ground floor slab, cut into two panels. It runs down to the lowest ground, so no gap shows on a slope.
for i, x in enumerate((-W / 2, W / 2)):
    hero.flat(f"slab{i}", (x - W / 2, -D), (x + W / 2, D), 0.0, "slab", "tileFloor#b9a88c", "concrete#9a968c", thickness=-BASE)

# Walls run clockwise seen from above, so outdoors is on the left. The front faces +y.
corners = [(-W, D), (W, D), (W, -D), (-W, -D)]
for side, (a, b) in enumerate(zip(corners, corners[1:] + corners[:1])):
    bays = 3 if side % 2 == 0 else 2
    for i in range(bays):
        p, q = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in (i / bays, (i + 1) / bays)]
        door = side == 0 and i == 1
        hole = (-0.6, 0.0, 0.6, 2.3) if door else (-0.55, 0.9, 0.55, 2.4)
        wall = hero.wall(f"wall{side}{i}", p, q, 0, H, "limestone", STONE, "plaster#cfc4ae", thickness=T, opening=hole)
        # Trim is a child of the wall, so it falls with it.
        x0, z0, x1, z1 = hole[0], hole[1] - H / 2, hole[2], hole[3] - H / 2
        hero.boxes(f"trim{side}{i}", [((x0 - 0.12, T / 2, z1), (x1 + 0.12, T / 2 + 0.05, z1 + 0.22), TRIM),
                                      ((x0 - 0.1, T / 2, z0 - 0.12), (x1 + 0.1, T / 2 + 0.08, z0), TRIM)], wall)
        if door:
            hero.fill(f"door{i}", wall, "woodDoor", "door", frame=WOOD, pane="planks#5b3d26", depth=0.1, bars=(0, 2))
        else:
            hero.fill(f"window{side}{i}", wall, bars=(1, 1))
        if side == 2 and i == 1:
            # Furniture hangs on the panel it leans on. `inside` keeps it unloaded until someone can see it.
            hero.boxes("bench", [((-0.8, -0.75, -1.15), (0.8, -0.3, -1.1), "planks#8a6a48"), ((-0.75, -0.7, -1.6), (-0.65, -0.35, -1.15), "steel#3a3a3c"),
                                 ((0.65, -0.7, -1.6), (0.75, -0.35, -1.15), "steel#3a3a3c")], wall, inside=1)

# Hip-free gable: two slopes of three panels each, and a gable wall on each end. storey=1 puts them above the walls.
rise, over = 1.7, 0.45
slope = math.atan2(rise, D)
run = (D + over) / math.cos(slope)
for back in (0, 1):
    for i in range(3):
        x = (i - 1) * (2 * W + 0.8) / 3
        roof = hero.flat(f"roof{back}{i}", (x - (W + 0.4) / 3, -run / 2), (x + (W + 0.4) / 3, run / 2), 0, "trussTile", ROOF, "lumber#b98f5e",
                         thickness=0.16, storey=1, kind="roof", tilt=slope, turn=math.pi * back)
        mid = (D + over) / 2 * (-1 if back else 1)
        roof.location = (x, mid, H + rise - abs(mid) * math.tan(slope) + 0.02)
for end, turn in ((-1, math.pi / 2), (1, -math.pi / 2)):
    # Any mesh can be a panel. This one is a triangle, so it says so with an outline.
    outline = [-D, -rise / 2, D, -rise / 2, 0, rise / 2]
    import bpy

    mesh = bpy.data.meshes.new("gable")
    points = [(outline[i], y, outline[i + 1]) for y in (T / 2, -T / 2) for i in (0, 2, 4)]
    mesh.from_pydata(points, [], [(2, 1, 0), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)])
    mesh.materials.append(hero.material(STONE))
    mesh.validate()
    gable = bpy.data.objects.new(f"gable{end}", mesh)
    bpy.context.scene.collection.objects.link(gable)
    gable.location, gable.rotation_euler.z = (end * (W - T / 2), 0, H + rise / 2), turn
    gable["panel"], gable["build"], gable["storey"] = "wall", "limestone", 1
    gable["size"], gable["outline"] = [2 * D, rise, T], outline

hero.save()
