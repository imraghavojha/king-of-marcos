# Brazos: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Post at the head of the court stairs | -81.51 | -25.36 | 169.02 | sandbags, a standard, a banner on the gable |

## Brazos

| Place | x | y | z | Note |
|---|---|---|---|---|
| Court | -81.76 | -25.36 | 168.65 | 2 m above the walk |
| Old front door | -85.59 | -24.31 | 168.68 | up the last steps of the court |
| Hall | -89.21 | -24.31 | 169.49 |  |
| Library, north wing | -87.59 | -24.31 | 160.17 |  |
| Music room, south wing | -79.75 | -24.31 | 177.25 |  |
| Balcony, south-east gable | -77.43 | -24.31 | 177.94 | stairs at its north end |
| Corridor | -92.74 | -24.31 | 176.04 |  |
| West door | -101.36 | -24.31 | 169.97 | from the service yard |
| Archive, lower floor | -80.69 | -27.81 | 177.79 | double doors under the balcony |
| Stair, foot | -97.11 | -27.81 | 184.52 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`brazos0` 9, `brazos1` 29, `occupied` 4, `walk` 1

## Confirmed and guessed

Confirmed: outline, eaves and ridges (survey), limestone walls, the south-east gable with its balcony, stair, doors and windows, the court with its stairs and the dark door behind them, the names on the sign (photos of November 2021).

Guessed: the balcony of the north gable (half seen behind trees), the west, south and north fronts, all rooms.

A real live oak stands in the court. Ours is wider than the court and grew through the walls, so the court has only its beds.

## Rooms, all guessed

Main floor: hall with a Christmas tree, a map of the Southwest and a saddle; library with lamps, map case and record stacks; music room with stage, drum kit, guitars and mixing desk; offices, class room, west entrance with pigeonholes. Below: the archive with its stacks and the boiler. A stone threshold closes a slot 40 cm wide between the archive's double door and the ground cut.

Dressed by `rooms.py` with the toolkit `landmark-commons/furnish.py`, called last in `model.py`: nothing that stood before moved or changed its name. `places.test.ts` holds that against `keep.json` (recorded before the dressing): places, panels, doors, both sides of every opening, light circuits, routes.

Walked with the game's own movement (`quad-kit/walk.ts`, routes in `walks.json`): walk, court, hall, west door, balcony stair, stair down to the archive and out below the balcony. The court door and the archive door stand open.

Set `occupied`: a banner on the gable, sandbags and a standard at the head of the court stairs; war drums and horns in the music room, banners, and what the drummers took in the archive.
