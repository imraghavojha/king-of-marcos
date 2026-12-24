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
