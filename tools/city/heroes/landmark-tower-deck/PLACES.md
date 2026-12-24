# Tower Garage (106): places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Traces

| Place | x | y | z | Note |
|---|---|---|---|---|
| Sleeping place | -369.79 | -13.07 | 285.16 | in the corner of level 2 that lies in the slope |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Horses | -372.88 | -16.07 | 255.05 | five, on the lowest level against the slope, where it is dry |
| Lookout | -342.76 | -7.07 | 230.4 | over North Guadalupe Street and the corner of West Woods Street |
| Guard over the way in to level 3 | -371.52 | -7.07 | 275.11 | sacks and a fire on the top deck, over the cut lane |

## Stairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| stair | -346.75 | -16.07 | 252.7 | level 1 to 4, door on each |

## Lifts

| Place | x | y | z | Note |
|---|---|---|---|---|
| stair 1 | -341.21 | -16.07 | 252.43 | does not run |

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| North Guadalupe Street, in, level 1 | -332.67 | -16.07 | 257.84 | height bar 2.2 m, ticket machine, one arm up and one broken off |
| North Guadalupe Street, out, level 1 | -335.57 | -16.07 | 240.99 | height bar 2.2 m, ticket machine, one arm up and one broken off |
| Lane behind Tower Hall, level 3 | -375.91 | -10.07 | 274.34 | height bar 2.2 m, ticket machine, one arm up and one broken off |
| Lane behind Tower Hall, top | -382.35 | -7.12 | 237.4 | height bar 2.2 m, ticket machine, one arm up and one broken off |

## Ramps

| Place | x | y | z | Note |
|---|---|---|---|---|
| level 1 to 2 | -351.96 | -16.07 | 241.27 | 14.3 %, 6 m wide |
| level 1 to 2 | -368.92 | -16.07 | 266.6 | 14.3 %, 6 m wide |
| level 2 to 3 | -351.96 | -13.07 | 241.27 | 14.3 %, 6 m wide |
| level 2 to 3 | -368.92 | -13.07 | 266.6 | 14.3 %, 6 m wide |
| level 3 to 4 | -351.96 | -10.07 | 241.27 | 14.3 %, 6 m wide |
| level 3 to 4 | -368.92 | -10.07 | 266.6 | 14.3 %, 6 m wide |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`l0` 10, `l1` 9, `l2` 9, `occupied` 6, `roof` 5, `stairs` 3

# Tower Garage (c39366)

Build: `python3 tools/city/heroes/landmark-tower-deck/model.py`, then `hero.ts build landmark-tower-deck`. It imports `landmark-matthews/deck`, where the checks are described too.

x runs from West Woods Street (-33) to the parking lot in the east (32), y from the lane behind Tower Hall (-20) to North Guadalupe Street (21).

## Known
- Outline and place: the survey. The aerial photograph: two bays that stick out to the north with trees between them, two long slots in the top deck where ramps go down, cars along the walls and beside the slots, the top level with the lane in the south, a cut lane that goes down in the south-east, two drives from North Guadalupe Street.
- The ground: the top deck lies at 2.4 in the survey's own heights, the lane beside it at 2.2, North Guadalupe Street at -5.7 to -7.2.

## Guessed
- The survey's `eave` of 11.64 is an estimate, no laser point fell on this building. Four decks of 3.0 m from the street to the lane fit the ground, so the top wall ends at 3.47 and the stair house at 6. `hero.ts` therefore notes a difference in height.
- The survey smears the top deck into the ground around it. The ground at the walls is made from heights a few metres farther out.
- Two shafts with one ramp per level, 14 % (18.8 % at the steepest). The stair house between the trees. The concrete skin. Everything painted or left inside.

## How it falls
As at Matthews: each piece of deck needs three of its four columns, the ramps hang on the columns of their shaft.

## Circuits
`l0`, `l1`, `l2` under the decks, `stairs`, `roof` the five masts, `occupied`.

## Sources
None outside the repository.
