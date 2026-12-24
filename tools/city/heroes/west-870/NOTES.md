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
