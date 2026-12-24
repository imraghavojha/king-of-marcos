# Woods Street Garage (WSG): places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Traces

| Place | x | y | z | Note |
|---|---|---|---|---|
| Sleeping place | -535.84 | -2.27 | 189.26 | in the last bay of the lowest level, against the slope |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Horses | -523.38 | -2.27 | 210.76 | four, at the dead end under the upper level, heads to the wall that closes the ramp |
| Lookout | -532.82 | 4.33 | 213.28 | over North Comanche Street and the corner of West Woods Street |
| Guard over the way in | -443.85 | 4.33 | 186.96 | sacks and a fire on the top deck, over Talbot Street |

## Stairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| core | -493.71 | -2.27 | 180.42 | level 1 to 3, door on each |
| nw | -445.88 | -2.27 | 200.95 | level 1 to 3, door on each |
| sw | -448.82 | -2.27 | 180.56 | level 1 to 3, door on each |
| ne | -525.53 | -2.27 | 220.57 | level 1 to 3, door on each |

## Lifts

| Place | x | y | z | Note |
|---|---|---|---|---|
| core 1 | -491.91 | -2.27 | 174.56 | does not run |
| core 2 | -489.74 | -2.27 | 174.22 | does not run; stopped between two floors, doors open on level 2 |

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| Talbot Street, level 1 | -437.95 | -2.27 | 192.91 | height bar 2.2 m, ticket machine, one arm up and one broken off |

## Ramps

| Place | x | y | z | Note |
|---|---|---|---|---|
| level 1 to 2 | -454.93 | -2.27 | 201.46 | 5.1 %, 19 m wide |
| level 2 to 3 | -454.93 | 1.03 | 201.46 | 5.1 %, 19 m wide |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`l0` 8, `l1` 6, `occupied` 6, `roof` 4, `stairs` 9

# Woods Street Garage (c36879)

Build: `python3 tools/city/heroes/landmark-woods/model.py`, then `hero.ts build landmark-woods`. It imports `landmark-matthews/deck`, where the checks are described too.

The axes are turned a quarter against the survey (`turned` in `hero.json`): y runs from Talbot Street (west) to North Comanche Street (east), x from West Woods Street (north) to the slope behind (south).

## Known
- Outline, place, heights, ground: the survey. Three storeys, top deck at 6.8 m above the lowest.
- The aerial photograph: a flat bay along the south, a second bay along West Woods Street without a deck over its western end (a dark drop at its foot), so its cars stand on a slope open to the sky; flat strips at both ends; the big stair and lift house in the south with clay roofs; small clay roofs in the north-west, south-west and north-east; the paved way in from Talbot Street.

## Guessed
- The slope as 5.1 % over 65 m, one storey each. The column grid, the brick of the outer walls, everything painted or left inside.
- The north-east stair stands inside the outline. In the photograph its roof lies some 2 m outside; the sidewalk there is narrow, and the survey's outline leaves it out.

## How it falls
As at Matthews: each piece of deck needs three of its four columns. The upper ramp hangs on short columns that end under it.

## Circuits
`l0`, `l1` under the decks, `stairs`, `roof` the four masts, `occupied`.

## Sources
None outside the repository.
