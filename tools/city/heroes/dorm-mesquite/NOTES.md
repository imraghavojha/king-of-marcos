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
