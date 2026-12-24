## What is documented

- **Outline and height:** city survey c20641, 19 by 21 m, eave 3.9 m over the ground, highest point 6.5 m.
- From the 2024 aerial: a flat reddish roof over the eastern part, and three separate glass bays with ridges west of it, each about 5 by 6 m, stepping to the south-east. A paved court to the south, a bed to the east, paths to the north and the south.

## What is inferred

- The inside, all doors and windows, the direction of the ridges (north to south), tan brick for the head house. The line between glass and head house is read from the aerial, good to about half a metre.
- The hill falls about 1.3 m under the building, so the glass bays lie 0.65 m lower than the head house, with two steps at each of their doors.

## How it is built

- `model.py`: head house, partitions, `glasshouse()` for one bay (posts, rafters, purlins, a low block wall, panes that break one by one). `dress.py`: plants, furniture, set, ground, lamps, places, far model. Common pieces come from `../landmark-joann/common.py` and `things.py`.
- The bays and everything in them are in the outside mesh, because one sees through the glass from the hill.
- Leaves are drawn from both sides and bend at the glass and the walls.
- The panes of the bays are open: only frames, a line of algae along the lower edge, and a few sheets still white with last summer's lime. A drawn pane would show the game's painted room instead of the plants. The windows of the head house get off-white blinds or nothing (`../landmark-joann/panes.py`).
- `hero.json` lowers the hill under the floors, and keeps trees off the glass and the doors (`clear`).

## For mission 14

- Five ways in: north and south doors of the head house, one door from the slope into each of the first two bays, one from the south into the third. The bays connect with each other and each with the head house.
- Set `occupied`: **the last tomato**, on a cushion under a wire bell, between two standards. Nobody else has it. Also beds under the bananas, helmets as flower pots, herbs drying, a still, a banner by the north door.
- Lamps: circuits `glass`, `grow` (violet), `boiler`, `headhouse`, `occupied`, `yard`.
