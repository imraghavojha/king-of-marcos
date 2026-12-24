# Freeman Aquatic Biology: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Front door | 321.36 | -36.86 | -56.92 | from the car park |
| East door | 338.49 | -36.86 | -37.36 | to the corridor |
| Boat door | 329.7 | -36.86 | -23.98 | ramp from the river side |
| Terrace | 315.63 | -36.86 | -24.39 | over the ponds |
| Wet hall, roller door | 298.26 | -38.06 | -28.05 | in a cutting |
| Wet hall, north door | 294.74 | -38.06 | -51.5 |  |
| Court of the ruin | 274.7 | -36.86 | -35.34 |  |
| Water office door | 282.45 | -36.86 | -59.34 |  |
| Hatching hall, west door | 260.29 | -36.86 | -53.34 | sunk court |
| Hatching hall, north door | 269.44 | -36.86 | -63.25 |  |
| Hatching hall, garden door | 269.85 | -36.86 | -41.47 | to the ruin |
| Raceways, head | 275.52 | -39.73 | -22.67 |  |
| Raceways, tail | 254.96 | -39.73 | -8.83 |  |
| Large pond, jetty | 280.4 | -39.5 | -9.12 |  |

## Ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lobby | 320.47 | -36.86 | -50.79 | the sturgeon hangs here |
| Collection | 313.69 | -36.86 | -49.85 | jars, eyes, fish |
| Collection, back | 308.8 | -36.86 | -54.12 | under the north wall |
| Teaching laboratory | 329.82 | -36.86 | -46.75 |  |
| Keeper's room | 336.25 | -36.86 | -41.89 |  |
| River data | 331.24 | -36.86 | -42.13 |  |
| Washroom | 325.09 | -36.86 | -42.93 |  |
| Corridor | 311.53 | -36.86 | -40.96 | wet hall to the east door |
| Aquarium room | 305.9 | -36.86 | -34.12 | dark, lit by the tanks |
| Research laboratory | 314.24 | -36.86 | -33.85 | door to the terrace |
| Preparators | 321.7 | -36.86 | -33.89 | casts and glass eyes |
| Boat room | 328.23 | -36.86 | -29.82 |  |
| Foot of the tower | 308.48 | -36.86 | -43.87 | stair to catwalk, tank and roof |
| Wet hall, aisle | 293.14 | -38.06 | -42.23 | eight tanks |
| Wet hall, pumps | 290.12 | -38.06 | -32.94 |  |
| Wet hall, gallery | 279.53 | -36.86 | -44.6 |  |
| Water office | 282.01 | -36.86 | -54.36 | valves |
| Hatching hall | 270.54 | -36.86 | -48.38 | jars under the timbers |
| River grass | 266.81 | -36.86 | -56.93 | violet lamps |
| Divers' room | 275.37 | -36.86 | -57.64 |  |

## Catwalks

| Place | x | y | z | Note |
|---|---|---|---|---|
| Catwalk, north | 292.49 | -34.38 | -49.67 |  |
| Catwalk, bridge | 287.01 | -34.38 | -36.97 | over tank six |
| Catwalk, south | 294.13 | -34.38 | -31.21 |  |

## Roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| Roof of the laboratories | 320.61 | -31.91 | -33.22 |  |
| Roof of the wet hall | 293.1 | -31.91 | -38.81 |  |
| Roof of the hatching hall | 269.46 | -31.91 | -50.94 |  |
| Head tank | 307.83 | -31.91 | -43.55 | door to the roof |
| Lookout in the tower | 308.31 | -29.76 | -45.71 | sees river, stadium and the plant |

## Hatchery and ponds

| Place | x | y | z | Note |
|---|---|---|---|---|
| Old hatchery, under the roof | 267.63 | -36.86 | -34.65 |  |
| Old hatchery, open end | 259.66 | -36.86 | -30.01 |  |
| Stair on the bank | 265.42 | -36.86 | -25.57 | down to the raceways |
| Grates over the raceways | 262.35 | -38.68 | -13.72 |  |
| Small pond | 271.39 | -39.83 | -0.48 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`aquaria` 4, `collection` 6, `corridor` 5, `gear` 2, `grow` 3, `hatching` 6, `lobby` 2, `offices` 2, `outside` 13, `prep` 3, `research` 4, `teaching` 6, `tower` 3, `walk` 4, `wc` 1, `wethall` 12

# Freeman Aquatic Biology (`c30591`, `c61302`)

The water laboratory between Aquarena Springs Drive and the headwaters. The sign reads FREEMEN. Three houses under one roof, each to be told from the others at a glance:

- **Brick laboratories** in the east: a lobby with a sturgeon of 3.1 m under the ceiling, the collection (hundreds of jars, a shelf of glass
  eyes), a teaching laboratory, two rooms, washroom; south of the corridor the dark aquarium room, the research laboratory, the
  preparators' workshop with casts and more glass eyes, the boat room.
- **Wet hall** in the middle, sunk by 1.2 m: eight round tanks on gravel, mains overhead, filters and pumps, catwalks on three sides and a
  bridge across, a gallery on the old level, the water office in the pointed corner.
- **Hatching hall** in the west, limestone and timber: batteries of hatching jars with running water, river grass under violet lamps, the
  divers' room.

The water tower between them holds the head tank and a lookout. South-west stand the walls of the first hatchery under half a roof; below
them four concrete raceways under a green roof, with grates to walk on, and two ponds.

`model.py` holds shell, floors and thick walls; `stair.py` tower, posts and beams; `water.py` wet hall and hatching hall; `rooms.py` the
laboratories; `outside.py` everything outdoors and the roofs; `army.py` the occupation, the places and the cuts; `fish.py` fish, jars,
tanks and boats for all of them.

## Documented
- Outlines of both footprints, eaves 5.5 m, highest point 10.7 m, one storey, dark red-brown flat roof, the lie of the ground (`data/geo`).
- The aerial picture shows the long green cover exactly where the raceways are built here, a dark pond south-east of it, a pale paved
  apron at the south-east corner (the boat door), and pale stone lines round the second footprint.
- Fish ponds, raceways, laboratories, wet halls, limestone walls, the glass eyes and the sturgeon are the brief's.

## Guessed
- That the highest point is a water tower, that the wet hall is sunk, and which part is brick, sheet or stone.
- All rooms, doors and windows. The second footprint has no height in the survey; it is taken for the ruin of the old hatchery.
- The year 1893 and everything on posters and signs; the second, small pond.

## Ways through
- In: front door, east door, terrace door, boat door (ramp), roller door of the wet hall (a cutting with a ramp), corner door from the
  court, north door of the wet hall, office door, and three doors of the hatching hall. No threshold is higher than 0.16 m.
- Up: the tower stair (catwalk halfway, then roof and lookout), the steel stair in the wet hall, the steel stair outside from the terrace.
- Across: corridor or room to room in the laboratories; aisle, gallery or catwalks in the wet hall; three doors and two gaps between the
  batteries in the hatching hall.
- `walks.json` holds eighteen routes, two of them through the ponds and over the raceways.

## Standing and falling
- Four steel posts carry the wet hall, three oak posts the hatching hall, eight concrete posts the laboratories. One lost changes nothing,
  a row lost brings its roof down (`falls.json`). The raceway roof and the head tank go with their posts.

## Sets and lamps
- `occupied`: banners, standards, sandbags at the front door, terrace, boat door and court, cots in the research laboratory, map table in the
  teaching laboratory, a radio between the jars, crates, a rack of smoked fish in the ruin, two watch posts on the roof.
- Circuits: `lobby collection aquaria research prep gear teaching offices wc corridor tower wethall hatching grow outside walk`.

## Checks
- Washroom and divers' room have one door on purpose. The place `Small pond` lies outside the field of the flood test and is proved by a walk.
- 14 rays of 140,000 find the sky, all below the floor of the gallery at the pointed corner; nothing can be seen there while standing.
