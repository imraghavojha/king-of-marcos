# Thornton House: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Creaking boards

| Place | x | y | z | Note |
|---|---|---|---|---|
| Board 1 | -733.13 | 3.66 | 251.99 | loose; a step here should be heard through the whole house |
| Board 2 | -734.38 | 3.66 | 249.59 | loose; a step here should be heard through the whole house |
| Board 3 | -730.78 | 3.66 | 246.32 | loose; a step here should be heard through the whole house |
| Board 4 | -727.23 | 3.66 | 244.48 | loose; a step here should be heard through the whole house |
| Board 5 | -736.47 | 3.66 | 246.96 | loose; a step here should be heard through the whole house |
| Board 6 | -734.14 | 6.91 | 247.67 | loose; a step here should be heard through the whole house |
| Board 7 | -728.98 | 6.91 | 245.44 | loose; a step here should be heard through the whole house |
| Board 8 | -733.51 | 6.91 | 253.87 | loose; a step here should be heard through the whole house |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lookout over the porch | -732.18 | 6.91 | 256.0 | sees the greenhouses, West Woods Street and Sima Hall's gate |
| Beds in the attic | -728.39 | 6.91 | 246.15 | four cots |
| Plan of the campus | -725.22 | 3.66 | 245.97 | on the dining table in the meeting room |
| Fire on the drive | -751.31 | 3.03 | 244.97 | between the house and the garage; it flickers |
| Porch breastwork | -731.55 | 3.51 | 256.13 | sacks on both sides of the steps |
| Watch at the crossing | -747.38 | -3.32 | 280.78 | sacks behind the street wall; sees Sima Hall's street gate and the greenhouses' forecourt |
| Kettle on the lawn | -742.06 | -1.92 | 277.57 | a small fire; coats dry on a line behind it |

## Between

| Place | x | y | z | Note |
|---|---|---|---|---|
| Gap in the street wall | -754.15 | -2.58 | 273.81 | stones lead from here across the lawn to the porch |
| Shuttle stop | -753.04 | -3.0 | 279.21 | a roof, a bench, no bus before January |
| Lawn below the house | -743.49 | -1.46 | 271.78 | three tables, a big tree, a wall to kneel behind; otherwise open |

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| Front steps | -727.69 | -0.1 | 263.36 | from West Woods Street up to the porch |
| Front door | -731.36 | 3.51 | 255.46 | stands open |
| Garden door of the reading room | -728.63 | 3.51 | 254.05 | stands open |
| Back door | -739.23 | 3.18 | 241.64 | toward the drive |
| Kitchen door | -746.11 | 3.54 | 248.58 | over the small deck |
| Cellar door | -737.99 | 0.78 | 259.35 | under the porch, past the loose lattice |
| Iron stair, foot | -726.03 | 3.16 | 235.92 | west side, up to the attic |
| Garage, open bay | -757.02 | 3.05 | 243.11 |  |
| Garage, workshop door | -755.39 | 2.91 | 246.6 |  |
| Garage, outside stair | -761.0 | 3.55 | 236.9 | uphill end, to the loft |

## Rooms

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hall with the photographs | -733.32 | 3.66 | 251.64 | about forty frames; every face is cut out in a neat oval |
| Meeting room | -726.07 | 3.66 | 245.85 | the old front parlour, with the family's dining table |
| Director's reading room | -730.58 | 3.66 | 249.09 | piano, fireplace, books |
| Staff room | -737.84 | 3.66 | 254.43 | four desks in the old dining room |
| Records | -733.78 | 3.66 | 244.44 | steel racks on both sides |
| Washroom | -740.16 | 3.66 | 245.38 | the tub is full of tax files |
| Kitchen | -744.02 | 3.66 | 247.72 | children's heights on the frame of the pantry door |
| Attic | -733.6 | 6.91 | 247.39 |  |
| Table with the cut-out faces | -733.16 | 6.91 | 256.06 | scissors, a jar of paper ovals, one photograph half done |
| Cellar | -734.98 | 0.81 | 254.3 | furnace, coal bin, stores |
| Garage bays | -760.44 | 3.06 | 244.76 | a car under a dust sheet, the grounds cart |
| Workshop | -760.07 | 3.06 | 248.87 | a sign with half a name on trestles |
| Garage loft | -759.41 | 5.96 | 246.7 | somebody lived here once |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`garage` 6, `house` 27, `occupied` 7, `porch` 3, `walk` 3

# Thornton House and its garage (c23881, c32966)

Build: `python3 tools/city/heroes/west-thornton/model.py`, then `hero.ts build west-thornton`. Checks: `python3 clash.py`, `quad-kit/walk.ts west-thornton`, `science-kit/walk.sh west-thornton 2.1,20,-2.8` (with and without `--without occupied`).

## Known
- Outlines, place, turn, the heights of eaves and ridges and the ground around: the survey (`hero.json`, `land.json`).
- Roof colours, the gable over the porch, the shape of the porch in the outline, the path from West Woods Street, the paved drive: the aerial photograph and the survey's surfaces.
- A wooden house of 1907 with a porch, now offices, with a garage behind: the brief.

## Guessed
- Everything indoors, all windows and doors, the colours of the walls (chalky white with a grey-green gable), both chimneys, the dormer toward the hill, the lattice, the cellar.
- The iron stair on the west gable. A house whose attic is used by an office needs a second way out, so somebody would have asked for one.
- The garage as two bays with a workshop, a room above that once housed a worker, now files.
- What the office does ("Community Offices" on the sign, plates "Grants", "Outreach", "Records") is invented, and so is every sentence below.

## The story in the rooms
The house was somebody's home first. The dining table is the conference table now, with a hole drilled for the cables. The tub holds tax files. The copier stands in front of the fireplace because the socket is there. Children were measured against the pantry door until 1931. About forty photographs hang in the hall and nobody in them has a face: each was cut out in a neat oval. In the attic, under the triple window, are the scissors, a jar full of paper ovals and one photograph half done. The notes give no reason. A mission may.

## How it is built
- `plan.py` levels, room borders, colours; `shell.py` foundation, floors, walls, roof; `porch.py` porch and all outside stairs; `garage.py`; `rooms.py`; `things.py` furniture both houses share; `grounds.py` only what stands close to the walls; `camp.py` the set `occupied`; `far.py`; `walks.py` routes and places.
- `common.py` is also used by `west-greenhouses`.
- A wall panel with a door starts at the level of the floor OUTSIDE it (`foot=`). The game stops a player at a panel's lower edge, so a door over a porch 15 cm lower was shut to everybody.
- `clear` in `hero.json` keeps the survey's trees out of the house, the steps and the garage.
- Four wall and floor panels at the back still stand when the ground storey is gone. They rest on the stone foundation, which at the back is higher than the lowest ground. That is right for this slope.
- The height check says 12.0 m against 10.5 m: the chimneys. The ridge is at 10.52 m.

## Circuits
`porch` the porch lamps, `house` all rooms, `garage` garage and loft, `walk` one lamp at the path, `occupied` lanterns and the fire on the drive.

## Sources
Only the project's own survey data. No photographs, drawings or texts from outside were used.

## The lawn and the street (step 8, `between.py`)
Known: the slope, the sidewalks, the big trees. Guessed: the low street wall with its gap, the stones across the lawn, three tables, the washer boxes, the shuttle stop ("Stop 4", an invented line), the cast plate. The set `occupied` adds a watch behind the wall at the crossing, two spiked beams beside the street, a kettle and a line of drying coats. The road itself stays free, for the cars. South of the street it goes on in `west-greenhouses/between.py`.
