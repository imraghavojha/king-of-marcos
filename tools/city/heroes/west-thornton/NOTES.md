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
