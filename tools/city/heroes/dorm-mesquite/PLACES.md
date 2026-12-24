# Mesquite Hall: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Mesquite Hall: ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| Brown door | -179.09 | -11.1 | 132.49 | head of the outside stair, second floor |
| North door | -168.66 | -14.3 | 99.71 | level with the slope |
| East door | -158.97 | -14.3 | 115.37 | steps |
| Lower door, east | -156.42 | -17.65 | 132.68 | to the laundry |
| Lower door, south | -162.72 | -17.65 | 139.98 | steps |

## Outside, under cover

| Place | x | y | z | Note |
|---|---|---|---|---|
| Arcade | -178.15 | -14.3 | 121.74 | five arches, three double doors to the hall |
| Gallery | -178.15 | -11.1 | 121.74 | over the arches, open to the west |

## Mesquite Hall: first floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Spanish hall | -172.82 | -14.3 | 121.56 | 7 by 17.4 m, 5.5 m high |
| Foyer | -168.06 | -14.3 | 120.25 | post boxes |
| Office | -168.9 | -14.3 | 114.51 | keys |
| Music room | -166.98 | -14.3 | 135.05 |  |
| Mail room | -175.33 | -14.3 | 131.93 | one way in |
| Room 102 | -164.26 | -14.3 | 105.53 | somebody lives here |
| Room 106 | -162.22 | -14.3 | 119.38 | quarters in the set |
| Hall kitchen | -161.26 | -14.3 | 125.91 | no window: the Commons stand against the wall |

## Mesquite Hall: second floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Balcony | -167.37 | -11.1 | 124.19 | over the hall |
| Reading nook | -177.98 | -11.1 | 111.2 | gallery to north-west corridor |
| Sitting room | -167.58 | -11.1 | 135.14 |  |
| Rooms 203 and 204 | -163.49 | -11.1 | 110.78 | a door between them |

## Mesquite Hall: third floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Study | -169.62 | -8.5 | 115.83 | two doors |
| Top sitting room | -168.96 | -8.5 | 124.42 | two doors |
| Middle passage | -169.54 | -8.5 | 120.47 | joins both corridors |

## Mesquite Hall: lower floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Laundry | -169.07 | -17.65 | 123.63 | two rows of washers |
| Boilers | -161.64 | -17.65 | 123.34 |  |
| Bicycle store | -160.53 | -17.65 | 129.45 |  |
| Table tennis | -167.84 | -17.65 | 133.35 | stores in the set |
| Workshop | -159.71 | -17.65 | 136.4 |  |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Council | -173.31 | -14.3 | 118.24 | plan on the long table, banners on the balcony |
| Hall fire | -172.58 | -14.3 | 123.14 | brazier |
| Terrace post | -181.02 | -14.34 | 124.89 | sandbags, fire, two standards |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`main` 56, `occupied` 7, `room` 21, `stay` 6, `walk` 12

# Mesquite Hall

**Documented.** Outline, eaves (9.5 m), ridge (11.7 m), hipped roof and its colour come from the survey (`data/geo/buildings.json`). The brief gives the front: five heavy round arches, an open gallery with columns over them, a band of red tile, a stair to a brown door, rafters under the eaves; and inside the Spanish hall with maroon beams, iron rings with candle bulbs, a dado of blue and gold tile, red doors, arched niches and patterned floor tiles.

**Guessed.** On which side the arches stand: west, because the mapped footpath ends there in the middle of the wall. Every room, the levels, the lower floor, the doors on the other three sides. Names on posters and signs are invented.

**What nobody else has.** The hall, 7 by 17.4 m and two storeys high, with a balcony of sawn boards on its east side, and the red skirt of tile under the gallery outside.

**Ways in:** three double doors under the arches, the outside stair to the brown door on the second floor, north door, east door, two doors to the lower floor (east, south). **Ways through:** two stairs from bottom to top (the north one starts on the first floor), both corridors meet at each end; the gallery joins the two halves of the west corridor on the second floor; the balcony has two doors; rooms 203 and 204 are joined.

**Rooms.** 46 bedrooms, 16 of them open: stripped, half packed, lived in, or with soldiers. The others have a breakable door and plain furniture behind it that is drawn but not solid.

**Levels** over the origin: lower floor -2.30, first 1.05, second 4.25, third 6.85, wall top 9.40. The hill falls 5 m from the north-west to the south-east corner. In front of the arches it is cut to 1.03 m behind a low wall; along the north-west rooms the bank is cut down to below their sills. The Commons touch the east wall between y 3.8 and 8.5: it has no windows there.

**Set `occupied`:** council in the hall (plan on the long table, brazier, three banners on the balcony, shields, spears), soldiers in rooms 106, 204, 305 and 326, spears and a chest in the top sitting room, sacks and jars beside the laundry, sandbags, fire, standards and two banners in front of the arches. Circuit `stay` lights the rooms of those who stayed.

**Check notes.** The stager says that most of the house stands with the ground storey gone: the first floor lies on the hill, a slab the test keeps. With walls, partitions and columns gone no ceiling or roof stays. The inside has 127,000 triangles, 7,000 over the guide.

`dorm.py` holds what the four halls share: rows of rooms, their furniture, washrooms, corridors, doors and roofs. `spanish.py` holds the pieces of this hall alone.

**Walls.** Inner walls and ceilings are calm paint with little dirt (`paint#...`, 0.06 to 0.1). The peeling layer `plaster` is kept for one patch of about a square metre, drawn by `damp()` in `quad-boiler/modern.py`: in the boiler room, over a bucket, where the old pipe goes into the wall.
