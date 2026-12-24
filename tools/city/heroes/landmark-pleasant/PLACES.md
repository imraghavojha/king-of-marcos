# Pleasant Street Parking Garage: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Traces

| Place | x | y | z | Note |
|---|---|---|---|---|
| Sleeping place | -204.38 | -16.75 | -79.87 | in the corner of level 1 that lies deepest in the slope |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Horses | -179.77 | -16.75 | -55.73 | five, in the bays along the slope on the lowest level, where it is dry |
| Lookout | -196.5 | -10.35 | -101.84 | over the crossing of Lyndon B Johnson Drive and Pleasant Street |
| Guard over LBJ Drive | -198.3 | -10.35 | -55.71 | sacks and a fire on the top deck |

## Stairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| south-east | -144.34 | -16.75 | -70.87 | level 1 to 3, door on each |
| south-west | -190.76 | -16.75 | -50.2 | level 1 to 3, door on each |

## Lifts

| Place | x | y | z | Note |
|---|---|---|---|---|
| south-east 1 | -143.49 | -16.75 | -65.55 | does not run; stopped between two floors, doors open on level 2 |

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| Pleasant Street, level 1 | -186.36 | -16.39 | -109.58 | height bar 2.2 m, ticket machine, one arm up and one broken off |
| LBJ Drive, level 2 | -203.0 | -13.25 | -52.89 | height bar 2.2 m, ticket machine, one arm up and one broken off |
| The corner at the crossing, level 2 | -203.03 | -12.85 | -94.22 | height bar 2.2 m, ticket machine, one arm up and one broken off |

## Ramps

| Place | x | y | z | Note |
|---|---|---|---|---|
| level 1 to 2 | -152.49 | -16.75 | -74.02 | 14.3 %, 7 m wide |
| level 2 to 3 | -152.49 | -13.5 | -74.02 | 13.8 %, 7 m wide |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`l0` 14, `l1` 15, `occupied` 6, `roof` 6, `stairs` 5

# Pleasant Street Garage (c22732)

Build: `python3 tools/city/heroes/landmark-pleasant/model.py`, then `hero.ts build landmark-pleasant`. It imports `landmark-matthews/deck`, where the checks are described too.

x runs from Lyndon B Johnson Drive (-34.5) to Centennial Hall (29.3), y from the back of Comal (-27) to Pleasant Street (28.6).

## Known
- Outline, place, ground, three storeys, the top wall at about 5.2: the survey. It also names the drive from LBJ Drive "Garage Levels 2 & 3" and shows a second drive to the cut-out corner and one from Pleasant Street.
- The aerial photograph: the rows of cars along x, a strip without cars in the east, small clay roofs in the south-west and south-east corners, the cut-out corner toward the crossing.

## Guessed
- The ramp: one shaft in the strip without cars, two lanes, one ramp per level, 16 %. The photograph shows the strip, not the ramp.
- Level 2 lies at 0.95, half a metre to a metre below the two drives in the west; both slope down to it.
- The stair houses, the column grid, the stucco, everything painted or left inside. `hero.ts` notes 11.0 m instead of 9.5 m: the roofs of the stair houses are higher than the survey's highest point.

## How it falls
As at Matthews: each piece of deck needs three of its four columns.

## Circuits
`l0`, `l1` under the decks, `stairs`, `roof` the six masts, `occupied`.

## Sources
None outside the repository.
