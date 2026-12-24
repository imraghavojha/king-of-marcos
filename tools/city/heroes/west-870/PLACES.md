# Building 870: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Exterior doors

| Place | x | y | z | Note |
|---|---|---|---|---|
| Roller door | -777.55 | 12.38 | -1.46 | to the service yard, 2.5 wide |
| Yard door | -774.39 | 12.38 | 1.6 |  |
| Hill door | -774.4 | 12.38 | -1.39 | to North Comanche Street |
| Switch room, end door | -770.69 | 12.38 | 3.93 |  |

## Level 1

| Place | x | y | z | Note |
|---|---|---|---|---|
| Equipment room | -775.19 | 12.38 | -0.06 | mower, tools, bench |
| Switch room | -771.11 | 12.38 | 3.36 | board and transformer |

## Set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| The four bicycles | -775.74 | 12.38 | -1.47 | the squires pedal for the light of the workshops; nobody else has this |

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| In front, on the yard | -777.75 | 12.06 | 2.19 |  |
| Behind, on the hill | -769.95 | 12.8 | -0.16 | the roof is within reach from here |
| On the roof | -774.05 | 15.02 | -0.33 | up the pallets behind the house |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`occupied` 3, `room` 3, `yard` 3

## What is documented

- **Outline and height:** city survey c36234, 12.3 by 3.7 m, eave about 2.4 m over the floor, ridge about 3 m.
- The brief: a small plain equipment house.

## What is inferred

- Everything else. In the 2024 aerial there is bare gravel where the survey has this building, and a small brown roof of about 7 by 5 m stands some 10 m to the west. It may have been replaced. This model follows the survey.
- Walls of painted block, roof of dark metal falling to the hill, four doors, a switch room, a room for the grounds crew.

## How it is built

- `model.py` walls, roof, partition; `dress.py` contents, set, ground, places, far model. Doors, floors, furniture and the bicycle come from `../landmark-joann/common.py` and `things.py`.
- `hero.json` cuts the hill under the floor and in front of the hill door.

## For mission 14

- Ways in: roller door and yard door to the south, end door to the east, hill door to the north. Pallets behind the house lead onto the roof.
- Set `occupied`: the diesel tank is empty, so **four bicycles** drive car alternators, with a row of batteries in the switch room, bulbs on a wire and the rules on the wall.
- Lamps: circuits `room`, `occupied`, `yard`.
