# Blanco Garage (303): places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Foot of the siege stair | -1329.01 | 22.2 | 263.16 | upper deck; three flights of planks over the service road, 37 degrees |
| Head of the siege stair | -1317.67 | 33.52 | 246.75 | one step over the parapet of Blanco Hall, 1.3 m above its roof; shoot a trestle and what stands on it comes down |
| Lookout | -1314.35 | 22.2 | 288.98 | over the slope south of the garage |
| Horses | -1341.56 | 17.95 | 267.5 | four, on the ground deck, dry and out of the wind |
| Guard at the siege stair | -1330.09 | 22.2 | 264.73 | two walls of sacks and a fire |

## Stairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| stair | -1277.51 | 17.95 | 299.0 | level 1 to 2, door on each |

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| Service road behind Blanco Hall | -1287.6 | 17.95 | 283.16 | height bar 2.2 m, ticket machine, one arm up and one broken off |
| West end, from the service road | -1388.57 | 17.95 | 162.74 | height bar 2.2 m, ticket machine, one arm up and one broken off |

## Ramps

| Place | x | y | z | Note |
|---|---|---|---|---|
| level 1 to 2 | -1285.43 | 17.95 | 299.97 | 14.0 %, 6 m wide |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`l0` 22, `occupied` 6, `roof` 6, `stairs` 1

# Blanco Garage (303, survey c38110)

Build: `python3 tools/city/heroes/landmark-blanco-deck/model.py`. It imports `landmark-matthews/deck`, where the checks are described too. `frame.py` is what stands, `life.py` what lies in it and what the army built.

A ground deck level with the service road behind Blanco Hall and one deck above it, in two legs with a bend of 31 degrees. x runs from the wall toward the hall (0) to the wall over the slope (20), y from the bend (-13) to the stair house in the east (93). `leg(s, t)` gives points of the turned leg. The kit only knows right angles, so the turned leg is made of pieces with four free corners (`Cell`), each a centimetre over its neighbours.

## Known
- Outline and place: the survey. The ground: level at 17.9 along the service road, 3 m lower on the south side. The survey's top at 23.2 is the parapet of the upper deck.
- Two levels: survey and brief.

## Guessed
- Everything else: column grid, the one ramp (14 %, 15 % at its steepest), both ways in from the service road, stair house, concrete, the green, what is painted and left inside. The brief has no words about this building and I had no picture of it.
- The stair house ends at 25.5, about 2 m above the survey's highest point.

## The siege stair
Set `occupied`. The hall's roof lies 10 m above the upper deck and its wall 14.7 m from the garage, both sides run parallel. The officers' carpenters laid three flights of planks in one line over the service road (37 degrees), on trestles that stand in the road. It ends one step over the parapet; three plank steps on the hall's side (`rstep0-2` in `landmark-blanco/occupied.py`) lead down to the gravel. Both buildings must show their set. A trestle has two legs with 420 health each. Shoot one of them away and its landing comes down with the flight below and the flight above it (tried on all three). The middle trestle stands on the line of the service road: while the set is shown no car gets through there.

## Checks
In the stage, with both buildings: `walk.ts` 5 of 5, `drive.ts` a pickup from the west end to the top and back, `holes.ts` (it asks in rectangles, so for the turned leg only points inside a piece count), `fall.ts`, `clash.py` (what it says about `o.trestle`, `o.landing`, `o.flight` "beside the deck" is the stair over the road). `flood.ts` over both buildings, doors shut: from the garage every indoor place of the hall, from the lobby the garage; with the set hidden there is no way across.

## Circuits
`l0` under the deck, `stairs`, `roof` six masts, `occupied`.

## Sources
None outside the repository.
