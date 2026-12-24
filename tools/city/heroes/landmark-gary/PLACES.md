# Edward Gary Street Garage: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Traces

| Place | x | y | z | Note |
|---|---|---|---|---|
| Sleeping place | -102.81 | -27.66 | 401.24 | behind the round ramp on level 2, where no car can come |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Horses | -70.85 | -30.89 | 364.46 | five, in the bays along the south wall on the lowest level, where it is dry |
| Lookout | -69.65 | -14.74 | 397.14 | over University Drive, toward the Square and the hill |
| Guard over Edward Gary Street | -50.67 | -14.74 | 371.07 | sacks and a fire on the roof, over the way in |

## Stairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| tower | -51.86 | -30.89 | 386.21 | level 1 to 6, door on each |
| east | -99.95 | -30.89 | 366.64 | level 1 to 6, door on each |

## Lifts

| Place | x | y | z | Note |
|---|---|---|---|---|
| tower 1 | -51.23 | -30.89 | 392.69 | does not run |
| tower 2 | -53.41 | -30.89 | 393.01 | does not run; stopped between two floors, doors open on level 3 |

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| North Edward Gary Street, level 1 | -38.39 | -30.89 | 363.19 | height bar 2.2 m, ticket machine, one arm up and one broken off |

## Round ramp

| Place | x | y | z | Note |
|---|---|---|---|---|
| level 1 | -85.26 | -30.89 | 381.86 | level for eight metres, up to the north, down to the south |
| level 2 | -85.26 | -27.66 | 381.86 | level for eight metres, up to the north, down to the south |
| level 3 | -85.26 | -24.43 | 381.86 | level for eight metres, up to the north, down to the south |
| level 4 | -85.26 | -21.2 | 381.86 | level for eight metres, up to the north, down to the south |
| level 5 | -85.26 | -17.97 | 381.86 | level for eight metres, up to the north, down to the south |
| level 6 | -85.26 | -14.74 | 381.86 | level for eight metres, up to the north, down to the south |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`l0` 8, `l1` 7, `l2` 7, `l3` 5, `l4` 7, `occupied` 6, `roof` 6, `spiral` 10, `stairs` 11

# Edward Gary Street Garage (c40541)

Build: `python3 tools/city/heroes/landmark-gary/model.py`, then `hero.ts build landmark-gary`. It imports `landmark-matthews/deck`, where the checks are described too; the round ramp is `deck/helix.py`.

x runs from North Edward Gary Street (-36) to the chill plant (36), y from the path beside Sterry Hall (-20) to University Drive (20).

## Known
- Outline, place, ground, six storeys, the eave at 15.6: the survey. Its map has the drive from Edward Gary Street at y -8 to -9.
- The aerial photograph: the tower with a clay roof in the north-west, a low front of open cells along Edward Gary Street, rows of cars along x.

## Guessed
- **The round ramp.** The photograph shows a long line along x between the two bays, more like a level change than a ramp. I put a round ramp in the east half instead, because mission 11 wants one and none of the five garages shows one. Levels are 3.23 m apart, one turn climbs one level at 8 % in the middle of the road.
- Levels 1 and 2 stop at the hill in the east (x 32.7), the four above reach over it.
- The low front ends at level 4 and carries light wells and fans; the second stair house, the column grid, the brick red, everything painted or left inside.
- `hero.ts` notes 24.6 m instead of 26.0 m.

## The round ramp, for mission 11
- Centre (20.4, 0) in the model's axes, road from radius 5.5 to 11.5, level with every deck between -36 and 36 degrees (0 is west, where the decks are). Up runs clockwise seen from above.
- It is 180 pieces on two rings of round columns, `h0` to `h5`. Beside the decks the outer ring is the decks' own columns.
- `drives.json`, "Down the round ramp while it falls in behind": the list `chase.columns` holds every column in the order in which it should go, with the point of the road above it. Shot away 4 m behind the truck, 176 pieces come down, the nearest 8.3 m from the truck at its own height, and no piece of the decks. The four that stay lie almost on the ground.
- At 10.7 m/s that is about half of the mission's 70 km/h: the truck cannot take a bend of 8.9 m faster.

## How it falls elsewhere
As at Matthews: each piece of deck needs three of its four columns.

## Circuits
`l0` to `l4` under the decks, `spiral` on the ramp's columns, `stairs`, `roof` the six masts, `occupied`.

## Sources
None outside the repository.
