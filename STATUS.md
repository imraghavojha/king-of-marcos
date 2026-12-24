state: ready
step: 1 of 5, frame, floors, corridors, stairs, ways in, roof. Going on with 2 (outside).

## Take over
- `tools/city/heroes/landmark-blanco/`: new frame in `hero.json` (turned to the portal front, y toward the lawn), `model.py` with `frame.py`, `plan.py`, `places.py`, `routes.py`. It replaces the shell. The walls are plain, the rooms empty.
- `hero.json` now cuts the hill in two levels. Two of five floors look out at the back only.

## Tested
- `try.sh landmark-blanco`: compiles, nothing floats.
- `quad-kit/walk.ts landmark-blanco`: 11 of 11 ways, up and down three stairs from the cellar to the roof, all five corridors from end to end.
- `science-kit/walk.sh`, doors open from the lawn: all 100 named places. Doors shut, from the lobby: everything indoors and the roof; the balconies and the outdoors lie behind glass doors.
- `landmark-blanco/moves.ts` (new, with jumps, falls and lines of sight): three stacks of balconies climbed from the lawn to the top floor, the laundry chute from the top floor to the laundry, longest view in a corridor 37 m.
- `supports.ts`: one missing wall or column costs at most 9 panels. With the lowest storey gone 1,926 panels fall; what stays stands on the hill.
- Setup ended NOT READY because of faults that were there before: three type errors and 5 of 592 sim tests, all in missions 11 and 12.

## Pictures, please
None yet.

## Needs from others
- Mission 15: `heroSets: {'landmark-blanco': {occupied: true}}` once the set exists (step 4). Its area `blanco` ends at world height 27, below the two upper floors (26.5 and 29.4) and the roof (32.3).

## Open
Steps 2 to 5.
