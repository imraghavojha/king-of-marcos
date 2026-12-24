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
