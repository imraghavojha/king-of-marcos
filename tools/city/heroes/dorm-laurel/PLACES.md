# Laurel Hall: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Laurel Hall: ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| Porch door | -176.06 | -16.39 | 162.48 | two double doors to the lobby |
| Porch door, north | -177.04 | -16.39 | 155.15 |  |
| North door | -169.85 | -16.39 | 147.54 | steps |
| Court door | -158.92 | -19.69 | 171.56 | level with the court |
| South wing door, court | -147.24 | -22.99 | 178.23 | level |
| Street door | -156.14 | -22.99 | 194.85 | steps |

## Laurel Hall: lowest floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Canteen | -155.17 | -22.99 | 183.12 | kitchen; cooks in the set |
| Corridor below | -150.69 | -22.99 | 186.46 |  |

## Laurel Hall: court floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Laundry | -168.11 | -19.69 | 174.54 | two rows of washers |
| Table tennis | -169.99 | -19.69 | 182.46 |  |
| Boilers | -170.76 | -19.69 | 164.4 | one way in |
| Round corner, court floor | -164.46 | -19.69 | 188.38 | drinks and snacks |

## Laurel Hall: porch floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lobby | -168.38 | -16.39 | 158.64 | copper hood, orange globes |
| Hearth | -164.48 | -16.39 | 159.33 | opening to the top floor over it |
| Office | -171.51 | -16.39 | 151.19 |  |
| Round corner | -164.46 | -16.39 | 188.38 | both corridors meet here |

## Laurel Hall: top floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lookout | -168.03 | -12.74 | 161.42 | over the hearth |
| Round corner, top | -164.46 | -12.74 | 188.38 | telescope |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hearth camp | -164.58 | -16.39 | 158.54 | mats, cauldron, spears |
| Porch post | -179.82 | -16.79 | 161.57 | sandbags, fire, standard |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`main` 46, `occupied` 7, `room` 19, `stay` 8, `walk` 9

# Laurel Hall

**Documented.** Outline, eaves (10.65 m), ridge (13.2 m) and the colour of the tiles come from the survey; the aerial picture shows two tiled ridges that meet at a round corner, a flat strip along the court and another at the east end. The brief gives pale stone, two floors toward the street, a long porch with square stone posts and a lean-to of red tile, red wooden doors, brick steps, black rails; and a lobby with tall slot windows, a brick wall, a copper hood in stepped cones, small orange globe lamps, terrazzo and grey carpet.

**Guessed.** That the porch is the part of the outline that stands out to the west, toward the walk along North LBJ. All rooms, the levels, the doors on the other sides, the lookout from the top floor, the silver tree. Words on signs are invented.

**What nobody else has.** The copper hood: four cones, one in the other, over an open hearth, through the ceiling into the top floor, where the corridor looks down on it over a rail. And the round corner, a room of windows on three floors: vending machines below, a table on the porch floor, a telescope on top.

**Ways in:** two double doors under the porch, north door, court door, a door from the court to the south wing, street door. **Ways through:** three stairs (the middle and the east one go from the lowest floor to the top, the north one from the court floor up); the two corridors meet in the round corner on three floors.

**Rooms.** 76 bedrooms, 23 of them open. Canteen on the lowest floor; laundry, table tennis, bicycles, trunks, boilers, workshop and music room on the hill side of the court floor, where there are no windows.

**Levels** over the origin: lowest floor -3.30 (south wing only), court floor 0.00, porch floor 3.30, top floor 6.95, wall top 10.55. The hill falls 10 m from the north-west corner to the south-east one, so there are two floors toward North LBJ and four toward the street. The lowest floor ends before the round corner. The cone over the corner ends at 13.7 m, half a metre above the surveyed ridge.

**Where the ground was cut:** beside the court door and in front of the south wing's court door, which lies in a small cutting between two low walls with steps up to the lawn. The other steps end on the slope as it is.

**Set `occupied`:** mats and a cauldron at the hearth, spears, shields, a plan with a sword on the table, a banner from the lookout, cooks in the canteen, sandbags on the porch and in front of it, a fire basket and a standard. Soldiers sleep in rooms 202, 325, 361 and 244. Circuit `stay` lights the hearth and the rooms of those who stayed.

**Check notes.** The stager says that 673 panels still stand with the ground storey gone: the porch floor and the court floor lie on the hill. With walls, partitions and columns gone no ceiling or roof stays. The inside has 127,000 triangles, 7,000 over the guide.

**Walls.** Inner walls and ceilings are calm paint with little dirt (`paint#...`, 0.06 to 0.1). The peeling layer `plaster` is kept for one patch of about a square metre, drawn by `damp()` in `quad-boiler/modern.py`: in the boiler room, over a bucket, where the old pipe goes into the wall.
