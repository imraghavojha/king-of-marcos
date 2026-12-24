# South Chill Plant: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| west drive | -144.87 | -26.79 | 386.13 | lift gate toward N LBJ Drive |
| yard | -133.99 | -26.84 | 384.52 | between hall and towers |
| transformers | -119.49 | -26.84 | 381.37 | inside the cage |
| north alley | -132.52 | -27.19 | 367.12 |  |
| street corner | -112.6 | -28.09 | 408.85 | University Drive |

## Ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| machine hall west | -142.31 | -26.84 | 372.0 | big door |
| machine hall | -133.43 | -26.84 | 377.36 | between the chillers and the gallery |
| pump bay | -122.48 | -26.84 | 369.37 | under the control room |
| north stair | -117.27 | -26.84 | 373.15 |  |
| workshop | -116.38 | -26.84 | 380.5 |  |
| water treatment | -114.72 | -26.84 | 390.37 | tanks |
| south stair | -113.55 | -26.84 | 398.28 |  |
| tower alley | -117.16 | -26.84 | 395.78 | between the towers and the wing |
| south tower | -118.97 | -26.84 | 401.3 | water to the ankles |
| stripped tower | -120.27 | -26.84 | 396.64 | under the hole where the fan was |
| north tower | -120.9 | -26.84 | 388.25 | water to the ankles |

## Gallery level

| Place | x | y | z | Note |
|---|---|---|---|---|
| gallery | -129.8 | -22.84 | 378.65 | over the machines |
| control room | -122.6 | -22.84 | 369.9 |  |
| lockers | -117.44 | -22.84 | 373.38 |  |
| break room | -116.62 | -22.84 | 378.92 |  |
| office | -114.91 | -22.84 | 387.76 |  |
| south landing | -113.55 | -22.84 | 398.28 |  |

## Loft

| Place | x | y | z | Note |
|---|---|---|---|---|
| loft west | -142.67 | -18.84 | 372.26 | heat exchangers |
| loft at the hoist | -132.57 | -18.84 | 370.87 | well over the machines |
| switch room | -116.65 | -18.84 | 378.72 |  |
| battery room | -115.3 | -18.84 | 387.82 |  |
| fan deck | -117.57 | -18.84 | 393.01 | three fans |
| fan deck south | -116.6 | -18.84 | 399.54 |  |

## Look-out

| Place | x | y | z | Note |
|---|---|---|---|---|
| look-out | -113.84 | -14.89 | 397.72 | windows to all sides |
| wing roof | -115.11 | -14.89 | 386.38 |  |
| hall roof | -131.96 | -14.89 | 370.88 | skylight |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`alley` 6, `control` 3, `hall` 10, `loft` 5, `look-out` 1, `occupied` 5, `outside` 1, `walk` 3, `wing gallery` 4, `wing ground` 4, `wing loft` 4, `yard` 4

# South Chill Plant: what is known and what is guessed

Buildings c29478 (hall and wing) and c40160 (tower court and south pavilion). Local axes: x east, y north, z up from the origin in `hero.json`. The ridge there is the higher of the two surveys, 17.84 m.

Known: outlines, ground and heights (survey); from the aerial picture the long hall with a red flat roof, pale parapet and skylights, two pavilions with hipped roofs of terracotta tiles at the north-east and south-east corners, the flat pale roof between them against the garage, the walled court open to the sky with round fans, the drive from N LBJ Drive into a paved yard; from the brief louvred walls, three cooling towers, pipes with blue and red bands, a fenced yard and a transformer.

Guessed: everything seen from the street (buff brick with stone bands and piers, the pattern of louvres and windows, stone for the court, after the garage beside it), the whole inside, the pipes over the yard, how many chillers. The east wall is blank because the garage stands against it.

## Inside

The hall is open over two floors: four chillers (their maker YOLK differs from a real one by one letter), mains with blue rings for cold water and red for warm, a gallery, and over the pumps the control room looking down the hall. Chiller 2 is taken apart: its compressor hangs on the hoist in the shaft of light under the skylight. The loft holds heat exchangers, an expansion tank and air handlers. The wing: workshop, water treatment, lockers, break room, foreman's office, switch room, batteries. The south pavilion ends in a look-out with windows to all sides.

Behind the wall of the towers it rains: in two of the three one wades through the pool under the packing. The middle one is stripped, its fan lies on trestles and the sky looks in through the hole.

## The army (`occupied`)

The king's larder. The valves were turned the wrong way and the hall froze: sheets of ice in the lanes, icicles on mains and gallery, snow on the compressors. Sides of beef hang from the pipes, sawn ice waits on a sledge, and in one block a bronze cat is frozen in the middle of a leap. Lamps of the circuit `occupied` are cold blue there, warm at the tables. The ice does not make anybody slip: that would be the game's part.

## Ways

Every place has two ways in, with and without the set. The roofs are reached from the look-out and by a steel stair from the fan deck, where the parapet of the wing is left out.
