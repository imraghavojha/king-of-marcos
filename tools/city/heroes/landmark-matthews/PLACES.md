# Matthews Garage: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Traces

| Place | x | y | z | Note |
|---|---|---|---|---|
| Sleeping place | -513.79 | 4.46 | -167.44 | in the corner behind the last bays, where the hill keeps the wind off |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Horses | -488.08 | 0.51 | -185.22 | four, in the dead end of the lowest deck, where it is dry |
| Lookout | -469.19 | 17.86 | -143.82 | on the roof over Matthews Street: it sees the street, the campus slope and the way in |
| Lookout | -459.03 | 17.86 | -222.18 | second post, over Elm Street and Buckner Street |

## Stairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| sw | -427.79 | 0.51 | -184.35 | level 1 to 6, door on each |
| nw | -476.69 | 4.46 | -138.4 | level 2 to 6, door on each |
| ne | -513.22 | 8.51 | -167.03 | level 3 to 6, door on each |

## Lifts

| Place | x | y | z | Note |
|---|---|---|---|---|
| ne 1 | -515.55 | 8.51 | -174.01 | does not run; stopped between two floors, doors open on level 4 |
| ne 2 | -513.97 | 8.51 | -175.68 | does not run |

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| Matthews Street, level 1 | -452.39 | 0.51 | -153.52 | height bar 2.2 m, ticket machine, one arm up and one broken off |
| Student Center Drive, level 3 | -500.56 | 8.51 | -145.21 | height bar 2.2 m, ticket machine, one arm up and one broken off |

## Ramps

| Place | x | y | z | Note |
|---|---|---|---|---|
| level 1 to 2 | -451.04 | 0.51 | -197.78 | 7.2 %, 18 m wide |
| level 2 to 3 | -451.04 | 4.46 | -197.78 | 7.4 %, 18 m wide |
| level 3 to 4 | -451.04 | 8.51 | -197.78 | 5.7 %, 18 m wide |
| level 4 to 5 | -451.04 | 11.63 | -197.78 | 5.7 %, 18 m wide |
| level 5 to 6 | -451.04 | 14.75 | -197.78 | 5.7 %, 18 m wide |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`l0` 8, `l1` 14, `l2` 14, `l3` 14, `l4` 12, `occupied` 8, `roof` 4, `stairs` 13

# Matthews Street Garage (c38942)

Build: `python3 tools/city/heroes/landmark-matthews/model.py`, then `hero.ts build landmark-matthews`.

This folder also holds `deck/`, the shared parts of all five car parks (`landmark-woods`, `landmark-tower-deck`, `landmark-pleasant`, `landmark-gary` import it).

## Checks (all in `deck/`, run in the staged game folder)
- `drive.ts <slug> [--kind pickup] [--cruise 14]`: the game's own vehicle with a player at the wheel, real inputs and ticks, every line in `drives.json` there and back. Fails on a wheel without floor (12 cm off the plane of the other three), a body in or over the floor (15 cm), a knock, less than 1.95 m of free height, a wrong level, a car that stops.
- `holes.ts <slug>`: asks the world for the floor every 23 cm on every deck and ramp.
- A route with `chase` in `drives.json` runs one way and shoots columns away behind the truck; it fails when too few floors come down or anything touches the truck. `helix.py` (round ramp, used by `landmark-gary`) writes that list.
- `fall.ts <slug>`: takes columns away (`falls.json`) and counts what comes down.
- `reach.ts <slug> x,y,z [--without occupied]`: what somebody on foot can reach. `clash.py <slug>`: things and parked cars standing in each other, in doors or in a lane. `near.py`: what stands at a point.

## Known
- Outline, place, turn, eave and tower heights, ground around it: the survey. The ground falls 12 m from the north-east to the south-west corner.
- Three bays along the long side, the middle one sloping; stair houses with clay roofs in the north-west, south-west and north-east: the aerial photograph.
- The ways in from Matthews Street and from Student Center Drive: the aerial photograph and the roads in the survey. Their heights are the streets' heights, and they decide the levels: deck 1 lies at Matthews Street, deck 3 at Student Center Drive.

## Guessed
- The number of decks (six, from the height of the eave), the column grid, which decks stop short of the hill, everything painted, hung or left inside, the lifts in the north-east house.
- That each storey has one straight ramp in the middle bay (6 to 7 %), all on top of each other. It makes the stack that can fall in from below.

## How it falls
Every piece of deck (about 6 by 4 m) hangs on the four columns round it and falls when two of them are gone. A column that goes takes the columns above it along. So one column costs the corners of a few bays, and columns shot one row after the other bring all ramps down row by row, from the lowest up, behind whoever drives ahead.

## Circuits
`l0` to `l4` the lamps under each deck (some tubes are dead), `stairs`, `roof` the four masts on top, `occupied` the army's lanterns and fires.

## Parked cars
`cars.json` lists places with height, turn, model and flags for the game's own parked cars. They need a height per car (see STATUS.md).

## Sources
None outside the repository. All shapes and words are made here.
