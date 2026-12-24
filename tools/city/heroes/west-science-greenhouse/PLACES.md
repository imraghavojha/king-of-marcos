# Science Greenhouse (SCIG): places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Exterior doors

| Place | x | y | z | Note |
|---|---|---|---|---|
| North door | -737.48 | 8.2 | 192.62 | from the path along the bollards |
| South door | -721.89 | 8.2 | 190.01 |  |
| West door, first bay | -734.46 | 7.55 | 203.3 |  |
| West door, second bay | -728.75 | 7.55 | 199.76 |  |
| South door, third bay | -721.43 | 7.55 | 194.69 |  |

## Level 1

| Place | x | y | z | Note |
|---|---|---|---|---|
| Potting hall | -735.11 | 8.2 | 192.28 |  |
| Wash room | -729.29 | 8.2 | 192.67 | between the three glass bays |
| Office | -735.78 | 8.2 | 187.53 |  |
| Growth room | -729.55 | 8.2 | 186.55 | violet light |
| Soil and boiler | -723.49 | 8.2 | 186.6 |  |
| First bay, the warm house | -734.04 | 7.55 | 201.22 | bananas, palms, a pool |
| Second bay, experiments | -726.97 | 7.55 | 197.7 |  |
| Third bay, desert and beans | -723.33 | 7.55 | 194.15 |  |

## Set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| The last tomato | -727.29 | 7.55 | 197.56 | on a cushion under a bell jar; nobody else has this |
| Beds under the bananas | -732.76 | 7.55 | 201.04 |  |
| Helmets as flower pots | -735.45 | 8.2 | 196.27 |  |

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| North path | -740.65 | 8.4 | 193.06 |  |
| West slope | -727.64 | 7.34 | 202.94 |  |
| South path | -717.93 | 7.75 | 189.45 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`boiler` 1, `glass` 3, `grow` 3, `headhouse` 5, `occupied` 2, `yard` 3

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
