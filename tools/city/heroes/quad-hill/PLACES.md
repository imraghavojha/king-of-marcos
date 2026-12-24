# Hill House: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Hill House: ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| West door | 80.56 | -17.9 | -33.52 | under the porch, steps up to the walk |
| Court door | 95.73 | -17.9 | -26.22 | into the model room |
| Court door, east | 98.8 | -17.9 | -27.23 | into the meeting room |
| Lower door, north | 100.29 | -21.25 | -44.77 | 2.8 m wide level strip |
| Lower door, east | 106.81 | -21.25 | -39.95 | on the slope |

## Hill House: main floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hall | 84.94 | -17.9 | -33.1 | fireplace, counter |
| Model room | 84.17 | -17.9 | -23.93 | the hill in white card |
| Office | 85.0 | -17.9 | -38.91 |  |
| Print room | 88.88 | -17.9 | -41.67 |  |
| Survey room | 92.75 | -17.9 | -39.43 |  |
| Drawing office | 102.53 | -17.9 | -35.62 | drawing boards along the windows |
| Meeting room | 101.56 | -17.9 | -24.88 |  |

## Hill House: upstairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| Stair, head | 91.93 | -14.75 | -29.46 |  |
| Planning | 86.19 | -14.75 | -33.82 |  |
| Planning, north | 86.52 | -14.75 | -42.42 |  |
| Staff room | 92.86 | -14.75 | -37.92 | terrace door |
| Terrace door, outside | 98.34 | -14.78 | -35.87 | over the whole slope to the east |
| Terrace door, south end | 102.15 | -14.78 | -25.85 | over the court |

## Hill House: lower floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Archive | 102.99 | -21.25 | -36.67 | three rows of racks |
| Furnace room | 105.42 | -21.25 | -25.93 | dead end |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Map table | 90.38 | -17.9 | -23.94 | candles beside the model |
| Beacon | 102.96 | -14.78 | -34.29 | big fire on the terrace; four mantlets at the rail |
| West post | 80.95 | -17.5 | -39.76 | sandbags |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`lower` 4, `main` 14, `occupied` 2, `upper` 8, `walk` 4

## Notes

**Documented.** The outline, the eaves (3.3 m over the origin), the ridge (8.1 m), the flat red roof and the ground come from the survey (`data/geo/buildings.json`, c26407, and the height grid). The brief gives the year 1956, the offices, buff brick, ribbon windows, flat roofs with deep eaves and the porch on thin steel posts.

**Guessed.** All fronts and every room; no photo was at hand. The survey calls it one storey with eaves at 3.3 m and a highest point at 8.1 m. A flat roof cannot be both, so the north-west block carries a second storey (roof at 7.0 m) and a chimney that reaches 8.1 m, while the south room, the link and the slanted wing stop at 3.8 m. The ground falls 3 m from west to east, so the wing has another floor below, open to the north and east. The porch has four posts because the middle one of three would stand in the steps.

**What nobody else has.** The model room: the whole hill in white card, 5.4 m long, with a wooden block for each of 36 buildings and Hill House in red. It is made from the same survey as the game (`campus.ts` writes `campus.json`; run it again if the survey changes). And the roof of the wing is a terrace that looks over the whole slope to the east.

**Levels** (building axes, x east, y north, z over the origin at -18.5 m): archive and furnace -2.75, main floor and both courts 0.6, planning and terrace 3.75, roof 7.0.

**Ways in:** west porch into the hall; two doors on the south court (model room, meeting room); two doors at the bottom of the slope (north and east) into the archive. **Ways through:** porch, hall, drawing office, stair, archive, slope; court, model room, hall, stair, planning, terrace.

**The slope.** The porch is cut 0.6 m into the hill and seven steps go up to the walk from the Quad. The court is level with its doors and has three steps down to the grass. The strips at the lower doors lie at the sill, -2.75. The south end of the wing has no lower floor: the hill stays whole there. `hillside.py` in quad-boiler lowers the ground points under the floors.

**Set `occupied`:** the staff of the army. Candles and orders beside the model, a beacon with a big fire on the terrace, four wooden mantlets at its rail, two banners, two standards, four sandbag walls. The fires are on the circuit `occupied`.

**Check note.** The stager says that `stair.a` still stands with the ground storey gone: it lies on the ground floor slab, which the test keeps.

**Files.** `model.py` shell, floors, roofs, chimney; `rooms.py` rooms, surroundings, occupation, places; `campus.ts` and `campus.json` the measures of the card model; `nodes.json` the untouched ground. Shared parts come from `../quad-boiler`: `shell.py`, `hillside.py`, `plant.py` and `modern.py` (ribbon windows, flat roofs, office and kitchen furniture).

**Walls.** Inner walls and ceilings are calm paint with little dirt (`paint#...`, 0.06 to 0.1). The peeling layer `plaster` is kept for one patch of about a square metre, drawn by `damp()` in `quad-boiler/modern.py`: on the uphill wall of the furnace room, where the hill presses its water in.
