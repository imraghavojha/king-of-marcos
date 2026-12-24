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
