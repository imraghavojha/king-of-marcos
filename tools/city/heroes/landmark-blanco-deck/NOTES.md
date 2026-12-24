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
